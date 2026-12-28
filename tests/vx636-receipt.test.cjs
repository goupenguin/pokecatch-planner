'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
global.self=global;require('../chrome/core.js');
const code=fs.readFileSync('chrome/game.js','utf8');
const start=code.indexOf('  function sliceEnd636('),end=code.indexOf('  function fastReceipt576(',start);
assert.ok(start>0&&end>start);
const {extractMon576:read,jsonSlice576:object}=vm.runInNewContext(code.slice(start,end)+';({extractMon576,jsonSlice576})',{PCP});
const id=384;
for(const u of [2,'2','a"b\\c{🍬}']){
  const m={u,i:id,r:4,s:true};
  const job={uidTok:JSON.stringify(u)};
  for(const x of [9,100,300000]){
    const row={id,rank:4,shiny:true,level:61,xp:x,details:{a:[1,{name:'quote" and braces } { [ ] \\'}]},uid:u};
    const raw=JSON.stringify({mons:[{...row,uid:22},row],items:{'exp-candy-s':6}});
    const p=read(raw,job,m);
    assert.equal(p.l,61);assert.equal(p.x,x);job.monOff=p.off;
    assert.equal(read(raw,job,{...m,r:3}),null);
    assert.equal(read(raw,job,{...m,s:false}),null);
    assert.equal(read(raw,job,{...m,i:id+1}),null);
    assert.equal(read(raw.slice(0,p.off+4),job,m),null);
  }
  const pack=(r=4,shiny=true)=>JSON.stringify({fmt:2,mz:{m:[[u,id,81,555,0,0,0,{rank:r,shiny,nested:[']',{}]}]]}});
  job.fmt2=true;
  assert.equal(read(pack(),job,m).x,555);
  assert.equal(read(pack(3),job,m),null);
  assert.equal(read(pack(4,false),job,m),null);
  assert.equal(read(pack().slice(0,-6),job,m),null);
}
const stock={note:'}]\\{"',x:[{n:4}],y:{s:1}};
assert.deepEqual(JSON.parse(object(JSON.stringify({items:stock}),'"items":').text),stock);
assert.equal(object('{"items":{"n":5','"items":'),null);
console.log('PASS VX636 nested objects, escapes, numeric prefixes, packed rows, rank, shiny and truncation');
