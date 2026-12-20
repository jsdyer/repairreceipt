import test from 'node:test';
import assert from 'node:assert/strict';
import {destination, checkNotice} from '../web/guide-model.mjs';

test('constrain searches to the term field and the chosen official device path',()=>{
  const topic={label:'Washing machine',device:'Washing_Machine'};
  const r=destination(topic,' A&B  #4 ','leak?key=value');
  assert.equal(r.terms,'Washing machine A&B #4 leak?key=value');
  assert.equal(r.browse,'https://www.ifixit.com/Device/Washing_Machine');
  const url=new URL(r.search);
  assert.equal(url.origin,'https://www.ifixit.com');
  assert.equal(url.pathname,'/Search');
  assert.deepEqual(Array.from(url.searchParams),[['query',r.terms]]);
  assert.equal(destination(null,' ','').search,null);
  assert.equal(destination(null,'mixer', 'whisk').terms,'mixer whisk');
  assert.throws(()=>destination({device:'https://untrusted.invalid'},'',''));
});

test('operational status includes failed and overdue checks',()=>{
  const at='2026-12-19T12:30:00Z', now=Date.parse(at);
  const doc={status:'ok',checkedAt:at,lastSuccessAt:at};
  assert.equal(checkNotice(doc,now+42*3600000).alert,false);
  assert.equal(checkNotice(doc,now+42*3600000+1).alert,true);
  for(const status of ['upstream','rejected','missing','invalid','quota']){
    const r=checkNotice({...doc,checkedAt:'2026-12-19T12:31:00Z',status},now+60000);
    assert.equal(r.alert,true);
    assert.match(r.text,/Last passed 2026-12-19 12:30 UTC/);
  }
  assert.throws(()=>checkNotice({...doc,lastSuccessAt:null},now));
  assert.throws(()=>checkNotice({...doc,status:'other'},now));
  assert.throws(()=>checkNotice(doc,now-600000));
});
