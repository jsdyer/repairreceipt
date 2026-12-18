import test from 'node:test';
import assert from 'node:assert/strict';
import {defaults, presets, limits} from '../web/config.mjs';
import {readInputs, example, compare, alternatives, importedModels} from '../web/model.mjs';

const fridge = example('fridge', presets);
const blank = {...defaults,quote:0,price:0,years:1,lifespan:10};

test('equal service, cash outlay and the repair limit use the same four-year period',()=>{
  const r = compare(fridge);
  assert.deepEqual([r.quote,r.price,r.used,r.credit],[24000,120000,48000,72000]);
  assert.deepEqual([r.oldRun,r.newRun,r.repair,r.replace,r.cashCost],[36000,24000,60000,72000,144000]);
  assert.deepEqual([r.saved,r.threshold,r.months],[12000,36000,32]);
  assert.equal(compare({...fridge,quote:360}).saved,0);
  assert.equal(compare({...fridge,quote:360.01}).saved,-1);
  assert.equal(compare({...fridge,quote:359.99}).saved,1);
  assert.equal(compare({...fridge,quote:400}).months,54);
  assert.equal(compare({...fridge,quote:400,years:5}).saved,5000);
});

test('negative annual advantage, equal annual cost, free repair and free replacement',()=>{
  assert.equal(compare(blank).months,0);
  assert.equal(compare({...blank,quote:1}).months,null);
  const oldExpensive = compare({...blank, oldOther:100});
  assert.equal(oldExpensive.threshold,-10000);
  assert.equal(oldExpensive.months,null);
  assert.equal(compare({...blank,price:10,quote:10}).months,120);
  assert.equal(compare({...blank,price:10,oldOther:1,quote:1}).months,null);
  assert.equal(compare({...blank,newOther:50,quote:20}).months,5);
});

test('whole purchase count handles multiple replacements and residual value',()=>{
  const r = compare({...blank, years:14, lifespan:6, price:550, rebate:100, extras:150});
  assert.deepEqual([r.units,r.used,r.credit,r.cashCost],[3,140000,40000,180000]);
  assert.equal(compare({...blank,years:12,lifespan:6}).units,2);
  assert.equal(compare({...blank,years:.3,lifespan:.1}).units,3);
  assert.equal(compare({...blank,price:.01,years:.5,lifespan:1}).used,1);
});

test('combine usage, upkeep, credits and costs, then round each total once',()=>{
  const r = compare({...blank,quote:300,price:950,extras:150,rebate:100,years:3,
    oldKwh:200,newKwh:100,electricity:.2,water:3,oldWater:20,newWater:10,oldOther:5,newOther:10});
  assert.deepEqual([r.price,r.used,r.oldRun,r.newRun,r.months],[100000,30000,31500,18000,66]);
  assert.equal(compare({...blank,oldWater:.001,water:5}).oldRun,1);
  assert.equal(compare({...blank,years:2,oldKwh:.1,electricity:.025}).oldRun,1);
  assert.equal(compare({...blank,years:2,oldKwh:.1,electricity:.024999}).oldRun,0);
  assert.equal(compare({...blank,price:.1,extras:.2,rebate:.3}).price,0);
});

test('presets are editable and extendible, including appliances with no utility cost',()=>{
  for (const {id} of presets) assert.equal(typeof compare(example(id,presets)).saved,'number');
  const extended = [...presets, {id:'mixer',name:'Mixer',quote:50,price:300,years:3,lifespan:9}];
  assert.equal(compare(example('mixer',extended)).saved,5000);
  assert.throws(()=>example('mixer',presets),RangeError);
  assert.throws(()=>example('bad',[{id:'bad',years:0}]),RangeError);
});

test('alternative service lives are bounded, deduplicated and each recomputed',()=>{
  assert.deepEqual(alternatives(fridge).map(x=>[x.years,x.saved]),[[2,-6000],[4,12000],[6,30000]]);
  for (const years of [.01,limits.life]) {
    const samples=alternatives({...fridge,years}).map(x=>x.years);
    assert.ok(samples.every(y=>y>0 && y<=limits.life) && samples.includes(years));
    assert.equal(new Set(samples).size,samples.length);
  }
});

test('bad inputs fail closed and zero is an explicit valid cost',()=>{
  assert.deepEqual(readInputs(blank).errors,{});
  for (const [key,v] of [['quote',''],['years',0],['years',101],['lifespan',-1],
    ['oldWater',NaN],['price','1e2'],['newKwh',Infinity],['electricity','0.0000001'],
    ['rebate',101],['oldOther','2.501'],['newWater','3.0221'],['oldKwh',1000001]]) {
    assert.ok(readInputs({...blank,[key]:v}).errors[key],key+' '+v);
  }
  assert.equal(readInputs({...blank,quote:'.25'}).values.quote,.25);
});

test('Appliance Plate handoff is narrow and cannot choose the backlink host',()=>{
  const valid='#a=2359704&b=4005825&oldKwh=552&newKwh=389.25';
  assert.deepEqual(importedModels(valid),{a:'2359704',b:'4005825',oldKwh:552,newKwh:389.25,
    link:'https://coolcode.ca/applianceplate/#a=2359704&b=4005825&similar=0'});
  assert.equal(importedModels(valid.replace('552','1000000')).oldKwh,1000000);
  for (const invalid of ['', '#a=1', valid+'&', valid+'&quote=3', valid+'&newKwh=1',
    valid.replace('a=2359704','a=4005825'),valid.replace('a=2359704','a=other'),
    valid.replace('4005825','1234567891234567'),valid.replace('552','1000001'),
    valid.replace('552','javascript:alert(1)'),valid.replace('552','0'),valid.replace('552','-8'),
    valid.replace('552','1e3'),valid.replace('552','2.0051'),valid.replace('552','1'.repeat(200))]) {
    assert.equal(importedModels(invalid),null);
  }
});

test('cash minus unused life always reconciles at each displayed price',()=>{
  for (const a of presets) for (const years of [.01,.25,1,2.5,6,10,20.25,45,100]) {
    const x={...example(a.id,presets),years}, r=compare(x);
    assert.equal(r.cashCost-r.credit,r.replace);
    assert.equal(r.threshold-r.quote,r.saved);
    assert.ok(r.credit>=0 && r.credit<=r.price);
    if (r.threshold>=0) assert.equal(compare({...x,quote:r.threshold/100}).saved,0);
  }
});
