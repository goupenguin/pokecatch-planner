'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
global.self=global;require('../chrome/core.js');
const code=fs.readFileSync('chrome/game.js','utf8');
const start=code.indexOf('  function sliceEnd636('),end=code.indexOf('  function fastReceipt576(',start);
assert.ok(start>0&&end>start);
const {feedReader891,feedMember891}=vm.runInNewContext(code.slice(start,end)+';({feedReader891,feedMember891})',{PCP});
const id=384,stock={note:'}]\\{"',x:[{n:4}],y:{s:1}};
function reader(save,index){
  const read=feedReader891({raw:JSON.stringify(save),save,index});
  return (raw,m)=>{
    let s;
    try{s=read(raw)}catch{return null}
    if(!s)return null;
    assert.equal(JSON.stringify(s.items),JSON.stringify(stock));
    return feedMember891(s,m);
  };
}
for(const u of [2,'2','a"b\\c{🍬}']){
  const m={u,i:id,r:4,s:true};
  const row={id,rank:4,shiny:true,level:61,xp:2,details:{a:[1,{name:'quote" and braces } { [ ] \\'}]},uid:u};
  const save={mons:[{...row,uid:22},row],items:stock};
  const read=reader(save,1);
  for(const x of [9,100,300000]){
    const raw=JSON.stringify({...save,mons:[save.mons[0],{...row,xp:x}]});
    const p=read(raw,m);
    assert.equal(p.level,61);assert.equal(p.xp,x);
    for(const wrong of [{r:3},{s:false},{i:id+1},{u:22}])assert.equal(read(raw,{...m,...wrong}),null);
    assert.equal(read(raw.slice(0,raw.indexOf(JSON.stringify(u))+4),m),null);
    assert.equal(read(raw.slice(0,-1),m),null);
  }
  for(const inTail of [false,true]){
    const pack=(r=4,shiny=true)=>({fmt:2,items:stock,mz:{r:['kanto'],w:['box'],
      m:[[inTail?null:u,id,81,555,0,0,0,{...(inTail?{uid:u}:{}),rank:r,shiny,nested:[']',{}]}]]}});
    const packed=reader(pack(),0);
    const p=packed(JSON.stringify(pack()),m);
    assert.equal(p.xp,555);assert.equal(p.where,'box');assert.equal(p.reg,'kanto');
    assert.equal(packed(JSON.stringify(pack(3)),m),null);
    assert.equal(packed(JSON.stringify(pack(4,false)),m),null);
    assert.equal(packed(JSON.stringify(pack()).slice(0,-6),m),null);
  }
  // Unrelated changes require a full read. Never use nested or duplicate boxes.
  assert.equal(read(JSON.stringify({...save,mons:[{...save.mons[0],xp:1},row]}),m),null);
  assert.equal(read(JSON.stringify({raid:save,mons:[{...row,uid:3}],items:stock}),m),null);
  assert.equal(read(JSON.stringify(save).replace('{"mons":','{"mons":[],"mons":'),m),null);
  assert.equal(read(JSON.stringify(save).replace('{"mons":','{"m\\u006fns":[],"mons":'),m),null);
  assert.equal(read('{"items":{"n":5',m),null);
}
console.log('PASS VX636 nested objects, escapes, numeric prefixes, packed UID columns, rank, shiny, truncation and invalidated boxes');
