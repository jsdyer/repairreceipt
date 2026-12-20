from datetime import datetime, timedelta, timezone
from email.message import Message
from io import BytesIO
import json
from pathlib import Path
import sys
import tempfile
import unittest
from unittest.mock import patch
from urllib.error import HTTPError

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'scripts'))
import guide_check as g

NOW = datetime(2026,12,19,9,17,0,tzinfo=timezone.utc)
ITEMS = g.topics(g.ROOT / 'web/guide-topics.json')


class MockClient:
    def __init__(self, failure=None, alter=None):
        self.calls = []
        self.failure = failure
        self.alter = alter or {}

    def open(self, request, timeout):
        self.calls.append(request)
        if self.failure:
            raise self.failure
        title = request.full_url.split('/')[-1].replace('_',' ')
        wiki = {'namespace':'CATEGORY','wikiid':101,'title':title,
                'private':'OMIT_ME','echo':request.get_header('Authorization'),**self.alter}
        data = BytesIO(json.dumps(wiki).encode())
        data.headers = Message()
        data.headers['Content-Type'] = 'application/json'
        data.status = 200
        return data


class GuideTests(unittest.TestCase):
    def setUp(self):
        self.doc = g.collect(ITEMS,'mock-credential',NOW,opener=MockClient())

    def test_only_selected_public_categories_and_operational_result(self):
        client = MockClient()
        doc = g.collect(ITEMS,'mock-credential',NOW,opener=client)
        self.assertEqual(doc,dict(status='ok',checkedAt='2026-12-19T09:17:00Z',
                                  lastSuccessAt='2026-12-19T09:17:00Z'))
        self.assertEqual([req.full_url for req in client.calls],[g.API+i['device'] for i in ITEMS])
        for req in client.calls:
            self.assertEqual(req.get_method(),'GET')
            self.assertEqual(req.get_header('Authorization'),'Bearer mock-credential')
            self.assertNotIn('mock-credential',req.full_url)
        self.assertIsNone(g.NoRedirect().redirect_request(client.calls[0],None,302,'',{},'https://other.invalid/'))

    def test_errors_stop_early_and_keep_last_success(self):
        for code,state in ((302,'invalid'),(401,'rejected'),(403,'rejected'),(404,'invalid'),
                           (429,'quota'),(503,'upstream'),(None,'upstream')):
            failure = HTTPError(g.API,code,'OMIT_ME',{},None) if code else TimeoutError('OMIT_ME')
            client = MockClient(failure)
            doc = g.collect(ITEMS,'mock-credential',NOW+timedelta(days=1),self.doc,client)
            self.assertEqual(len(client.calls),1)
            self.assertEqual(doc,dict(status=state,checkedAt='2026-12-20T09:17:00Z',
                                      lastSuccessAt=self.doc['lastSuccessAt']))
        for change in ({'title':'Wrong device'},{'wikiid':True},{'namespace':'USER'}):
            self.assertEqual(g.collect(ITEMS,'mock',NOW,opener=MockClient(alter=change))['status'],'invalid')

    def test_missing_key_and_invalid_header_never_send(self):
        client = MockClient()
        for val,status in (('', 'missing'),('Bearer mock', 'rejected'),('a\nb','rejected')):
            self.assertEqual(g.collect(ITEMS,val,NOW,opener=client)['status'],status)
        self.assertFalse(client.calls)

    def test_extra_category_and_config_failures(self):
        with tempfile.TemporaryDirectory() as temp:
            path = Path(temp) / 'guide-topics.json'
            extra = dict(id='vacuum',label='Vacuum',device='Vacuum_Cleaner',issues=['hose'])
            path.write_text(json.dumps([*ITEMS,extra]))
            client = MockClient()
            g.collect(g.topics(path),'mock',NOW,opener=client)
            self.assertEqual(client.calls[-1].full_url, g.API+'Vacuum_Cleaner')
            for item in (ITEMS[0],dict(extra,device='../USER'),dict(extra,id='custom'),dict(extra,issues=[])):
                path.write_text(json.dumps([*ITEMS,item]))
                with self.assertRaises(ValueError):
                    g.topics(path)

    def test_offline_build_and_strict_status_allowlist(self):
        with tempfile.TemporaryDirectory() as temp:
            stage = Path(temp)
            (stage/'guide-topics.json').write_text(json.dumps(ITEMS))
            g.build_health(stage)
            self.assertEqual(json.loads((stage/'api-health.json').read_bytes())[0]['status'],'pending')
            (stage/'guide-check.json').write_text(json.dumps(self.doc))
            g.build_health(stage)
            self.assertEqual(json.loads((stage/'api-health.json').read_bytes()),[dict(key=g.KEY,**self.doc)])
            for bad in (dict(self.doc,content='x'),dict(self.doc,status='unknown'),
                        dict(self.doc,lastSuccessAt=None),dict(self.doc,checkedAt='not a timestamp')):
                (stage/'guide-check.json').write_text(json.dumps(bad))
                with self.assertRaises(ValueError):
                    g.build_health(stage)

    def test_recent_push_reuses_check_and_dispatch_refreshes(self):
        with tempfile.TemporaryDirectory() as temp,patch.object(g,'ROOT',Path(temp)):
            web = Path(temp)/'web'
            web.mkdir()
            (web/'guide-topics.json').write_text(json.dumps(ITEMS))
            good = g.collect(ITEMS,'mock',datetime.now(timezone.utc)-timedelta(hours=2),opener=MockClient())
            (web/'guide-check.json').write_text(json.dumps(good))
            with patch.dict(g.os.environ,{'GITHUB_EVENT_NAME':'push',g.KEY:''}):
                self.assertEqual(g.refresh(),good)
            with patch.dict(g.os.environ,{'GITHUB_EVENT_NAME':'workflow_dispatch',g.KEY:''}):
                self.assertEqual(g.refresh()['status'],'missing')
