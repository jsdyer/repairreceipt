"""Check manually chosen appliance categories in memory. Persist only operational status."""
from datetime import datetime, timezone, timedelta
import json
import os
from pathlib import Path
import re
from urllib.error import HTTPError
from urllib.request import build_opener, HTTPRedirectHandler, Request

ROOT = Path(__file__).resolve().parents[1]
KEY = 'IFIXIT_API_KEY'
API = 'https://www.ifixit.com/api/2.0/wikis/CATEGORY/'
LIMIT = 2_000_000
STATUS = {'missing', 'rejected', 'quota', 'upstream', 'invalid', 'ok'}


def require(condition):
    if not condition:
        raise ValueError('Invalid iFixit check')


def topics(path):
    items = json.loads(path.read_bytes())
    require(isinstance(items, list) and 0 < len(items) <= 20)
    ids, devices = {'custom'}, set()
    for item in items:
        require(set(item) == {'id', 'label', 'device', 'issues'})
        key, device = item['id'], item['device']
        require(re.fullmatch(r'[a-z][a-z0-9-]{0,40}', key) and key not in ids)
        require(re.fullmatch(r'[A-Za-z0-9]+(?:_[A-Za-z0-9]+)*', device) and device not in devices)
        require(isinstance(item['issues'], list) and 1 <= len(item['issues']) <= 6)
        require(all(isinstance(s, str) and 0 < len(s.strip()) <= 60
                    for s in [item['label'], *item['issues']]))
        ids.add(key)
        devices.add(device)
    return items


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, *args):
        return None


def probe(device, token, opener):
    # Reads are confined to public category records. Reject redirects before
    # they can forward the account-scoped Authorization header.
    request = Request(API + device, headers={
        'Accept': 'application/json', 'Authorization': 'Bearer ' + token,
        'User-Agent': 'CoolCode Repair Receipt/1.0 (+https://coolcode.ca/repairreceipt/)',
        'Cache-Control': 'no-store'})
    with opener.open(request, timeout=12) as response:
        require(response.status == 200 and response.headers.get_content_type() == 'application/json')
        body = response.read(LIMIT + 1)
        require(len(body) <= LIMIT)
        wiki = json.loads(body)
        require(wiki['namespace'] == 'CATEGORY' and wiki['title'].replace(' ', '_') == device)
        require(type(wiki['wikiid']) is int and wiki['wikiid'] > 0)


def verify(doc):
    require(set(doc) == {'status', 'checkedAt', 'lastSuccessAt'})
    require(doc['status'] in STATUS)
    for name in ('checkedAt', 'lastSuccessAt'):
        if name == 'lastSuccessAt' and doc[name] is None:
            continue
        require(re.fullmatch(r'\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ', doc[name]))
        datetime.fromisoformat(doc[name])
    last = doc['lastSuccessAt']
    require(last is None or last <= doc['checkedAt'])
    require((doc['status'] == 'ok') == (last == doc['checkedAt']))


def collect(items, token, now, previous=None, opener=None):
    checked = now.astimezone(timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')
    if previous:
        verify(previous)
        require(previous['checkedAt'] < checked)
    status = 'missing'
    if token:
        status = 'ok'
        try:
            if not token.isascii() or any(c.isspace() or not c.isprintable() for c in token):
                status = 'rejected'
            else:
                client = opener or build_opener(NoRedirect())
                for item in items:
                    probe(item['device'], token, client)
        except HTTPError as error:
            status = {401:'rejected', 403:'rejected', 429:'quota', 404:'invalid', 410:'invalid'}.get(
                error.code, 'upstream' if error.code >= 500 or error.code == 408 else 'invalid')
            error.close()
        except OSError:
            status = 'upstream'
        except Exception:
            # Never emit upstream bodies, exception details or request headers.
            status = 'invalid'
    last = checked if status == 'ok' else (previous or {}).get('lastSuccessAt')
    result = dict(status=status, checkedAt=checked, lastSuccessAt=last)
    verify(result)
    return result


def build_health(stage):
    topics(stage / 'guide-topics.json')
    path = stage / 'guide-check.json'
    if path.exists():
        result = json.loads(path.read_bytes())
        verify(result)
    else:
        result = dict(status='pending', checkedAt=None, lastSuccessAt=None)
        path.write_text(json.dumps(result) + '\n')
    (stage / 'api-health.json').write_text(json.dumps([dict(key=KEY, **result)]) + '\n')


def refresh():
    web = ROOT / 'web'
    path = web / 'guide-check.json'
    old = json.loads(path.read_bytes()) if path.exists() else None
    if old:
        verify(old)
    now = datetime.now(timezone.utc)
    if (old and old['status'] == 'ok' and os.getenv('GITHUB_EVENT_NAME') == 'push'
            and timedelta() <= now - datetime.fromisoformat(old['checkedAt']) < timedelta(hours=24)):
        return old
    doc = collect(topics(web / 'guide-topics.json'), os.environ.get(KEY, '').strip(), now, old)
    temp = path.with_suffix('.tmp')
    temp.write_text(json.dumps(doc) + '\n')
    temp.replace(path)
    return doc


if __name__ == '__main__':
    result = refresh()
    print('iFixit appliance check', result['status'])
    if result['status'] != 'ok':
        if not os.getenv('GITHUB_OUTPUT'):
            raise SystemExit(1)
        with open(os.environ['GITHUB_OUTPUT'], 'a') as output:
            print('failed=true', file=output)
