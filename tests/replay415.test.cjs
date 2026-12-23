'use strict';
global.self=global;
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const read=file=>fs.readFileSync(path.join(__dirname,'../chrome',file),'utf8');
require('../chrome/core.js');require('../chrome/cf.js');
const F=global.PCF,P=global.PCP;
function engine(){
  const e=vm.createContext(vm.constants.DONT_CONTEXTIFY);
  Object.assign(e,{self:e,onmessage:null,postMessage(){},CustomEvent,structuredClone,performance,console,
    importScripts:(...files)=>files.forEach(f=>vm.runInContext(read(f),e,{filename:f}))});
  vm.runInContext(read('candy-worker.js'),e,{filename:'candy-worker.js'});
  return e;
}
const slow=engine(),fast=engine();
const mons=[483,483,716,132,382,471].map((i,j)=>({u:'mock-'+j,i,l:96,r:4,s:j%2,w:'box',
  taste:{up:{spa:j+2},h:'atk'},b:[]}));
const day=P.ugDate(),type='dragon',snap={seed:{id:7,since:1},mons,autoSwitch:true,
  story:{chapter:100,unlocked:101,badges:['Maître Hoenn','Maître Kalos']},dexCaught:[483],dexShiny:[483],items:{}};
const input=(t=mons,k=type,s=snap,n=12,prefix)=>F.experiment414(s,t,day,k,n,prefix);
const rows=x=>structuredClone([x.floors,x.receipts]);
let total=0;
function check(q){
  const a=slow.replayTeam({...q,fast415:false,fast405:false});
  const b=fast.replayTeam(q);
  assert.deepEqual(rows(b),rows(a));assert.equal(b.doubles,a.doubles);
  assert(F.settle314(q.mons,b,b.n));total+=b.n;
  return b;
}
const base=check(input()),ban=mons.map((m,i)=>i?m:{...m,b:['roar-of-time']});
assert(F.legal(mons));assert(!F.legal([mons[0],{...mons[1],s:0}]));
check(input(mons.slice().reverse()));check(input(ban));check(input());
check(input(ban,'electric'));check(input(mons,'water',{...snap,autoSwitch:false}));
check(input(mons,'fairy',{...snap,dexShiny:[]}));
const deep=check(input(mons,type,snap,32));
let partial=0;
fast.postMessage=r=>{assert(r.n>12);partial++};
const resumed=fast.replayTeam(input(mons,type,snap,32,base));
assert(partial>0);assert.deepEqual(rows(resumed),rows(deep));
const key=t=>F.replay404(snap,t,day,type,12).key;
assert.notEqual(key(mons),key(ban));assert.notEqual(key(mons),key(mons.slice().reverse()));
assert.notEqual(key(mons),F.replay404({...snap,dexCaught:[1]},mons,day,type,12).key);
const score=F.settle314(mons,base,12),proof={kind:'candy',day,used:0,at:Date.now(),arg:type,
  n:12,team:mons.map(m=>m.u),sig:P.eventSignature(snap,'candy'),floors:base.floors,receipts:base.receipts,
  score:score.avg,lo:score.lo,hi:score.hi,key414:key(mons)};
const verify=(delta,s=snap)=>P.checkedTeam403(s,'candy',type,undefined,{...proof,...delta});
assert.deepEqual(verify({}).team,proof.team);
for(const delta of [{team:proof.team.slice().reverse()},{key414:''},{score:999},{used:1},{day:'2020-01-01'},
  {receipts:base.receipts.slice(1)},{n:32},{lo:-1}])assert.equal(verify(delta),null);
assert.equal(verify({},{...snap,mons:ban}),null);
assert.equal(verify({},{...snap,seed:{id:8,since:2}}),null);
const example=F.forecast414([88,88,88,90,95]);
assert.equal(example.typical,88);assert.equal(example.at90,2);assert.equal(example.at95,1);
assert.equal(F.forecast414([87,89]).typical,null);
assert.equal(F.forecast414([NaN]),null);assert.equal(F.forecast414([]),null);
assert.throws(()=>input(mons,type,snap,11));
console.log('PASS replay415 / '+total+' battles / receipts, switches, paired forms, transformed moves, bans, controls and ordered proof');
