'use strict';
const assert=require('node:assert/strict');
global.self=global;
require('../chrome/core.js');require('../chrome/calc.js');require('../chrome/cf.js');require('../chrome/grad-view403.js');require('../chrome/save-worker.js');
const P=global.PCP,F=global.PCF,V=global.PCGraduateView;
const tick=Date.parse('2026-12-23T14:46:40Z'),at=Date.parse('2026-12-23T22:05:36Z'),read=at+5*60000;
const source={lastTick:tick,updatedAt:at,trainer:{id:2,since:42},adv:{chapter:1},eventTeams:{},
  mons:[483,716,25,144,94,130].map((id,j)=>({id,uid:'test'+j,rank:3,level:88})),items:{},team:['test0','test1']};
const s=P.slim(source,{});
assert.equal(s.lastTick,tick);assert.equal(s.savedAt435,at);
assert.match(P.saveLabel435(s),/^存档更新 12\/24 06:05 北京时间$/);
assert.match(P.saveLabel435({lastTick:tick,readAt:read}),/^游戏运行 12\/23 22:46 北京时间$/);
assert.match(P.saveLabel435({readAt:read}),/^读取 12\/24 06:10 北京时间$/);
assert.equal(P.saveLabel435({lastTick:NaN,savedAt435:Infinity}),'');
assert.match(P.saveLabel435({savedAt435:Date.parse('2026-12-23T16:00:00Z')}),/12\/24 00:00/);
const q={kind:'candy',snap:s,arg:'normal',held:[],day:'2026-12-24',used:0,left:2};
const sig=V.signature(q),changed={...s,savedAt435:at+60000,readAt:read};
assert.equal(sig,V.signature({...q,snap:changed}));
assert.equal(F.replay404(s,s.mons,q.day,q.arg,12).key,F.replay404(changed,s.mons,q.day,q.arg,12).key);
const node={dataset:{saveTime435:P.ugOwner(s)},textContent:''};
const parent={querySelector:()=>node};
V.updateClock435(parent,s);assert.equal(node.textContent,P.saveLabel435(s));
V.updateClock435(parent,changed);assert.equal(node.textContent,P.saveLabel435(changed));
V.updateClock435(parent,{...s,seed:{id:3,since:43}});assert.equal(node.textContent,P.saveLabel435(changed));
const clock=P.saveClock435({...changed,_sig:'input'});
for(const wrong of [{_sig:'alt'},{seed:{id:1,since:1}},{readAt:read+1}]){
  const box={...s,readAt:read-1,_sig:'input',...wrong};
  assert(!P.applyClock435(box,clock));
  assert.equal(box.savedAt435,at);
}
const live={...s,readAt:read-1,_sig:'input'};
assert(P.applyClock435(live,clock));assert.equal(live.savedAt435,at+60000);assert.equal(live.lastTick,tick);
async function main(){
  const replies=[],ctx={PCP:P,PCC:global.PCC,postMessage:x=>replies.push(structuredClone(x))};
  const worker=global.__pcpCreateSaveProcessor(ctx);
  let id=0;
  const parse=async(raw,opts={})=>{
    await worker({data:{type:'save',id:++id,raw:typeof raw==='string'?raw:JSON.stringify(raw),...opts}});
    const response=replies.pop();
    assert.equal(response?.type,'result',response?.message);return response;
  };
  const one=await parse(source);
  for(const delta of [1000,90000,600000,600000]){
    const latest=await parse({...source,updatedAt:at+delta});
    assert.equal(latest.snapshot.savedAt435,at+delta);
    assert.equal(latest.snapshot.lastTick,tick);
    assert.equal(latest.signature,one.signature);
    assert.equal(latest.calcSignature,one.calcSignature);
    assert.equal(ctx.__pcpSnapSig(latest.snapshot),ctx.__pcpSnapSig(one.snapshot));
    assert.equal(ctx.__pcpCalcSig(latest.snapshot),ctx.__pcpCalcSig(one.snapshot));
  }
  const other=structuredClone(source);other.mons[0].rank++;
  assert.notEqual((await parse(other)).calcSignature,one.calcSignature);
  const dt=at+120000;
  const duplicate=JSON.stringify(source).replace('"updatedAt":'+at,'"updatedAt":'+dt+',"updatedAt":'+at);
  await parse(duplicate);
  assert.equal((await parse(duplicate.replace(String(dt),String(dt+1)))).snapshot.savedAt435,at);
  const nested={...source,inside:{updatedAt:dt}};
  assert.equal((await parse(nested)).snapshot.savedAt435,at);
  assert.equal((await parse({...nested,updatedAt:dt})).snapshot.savedAt435,dt);
  const latest=await parse({...source,updatedAt:dt},{quiet110:true,patch123:true});
  const next=await parse({...source,updatedAt:dt+999},{quiet110:true,patch123:true,ack123:latest.id});
  assert.equal(next.snapshot.savedAt435,dt+999);assert.deepEqual(next.delta.changes,[]);
  console.log('PASS 435 / Beijing time, earlier tick, repeated save, nested and duplicate fields, delta, owner, unchanged planner and replay');
}
main().catch(e=>{console.error(e);process.exitCode=1});
