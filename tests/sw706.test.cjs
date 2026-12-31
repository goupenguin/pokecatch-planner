'use strict';
const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
global.self=global;
for(const f of ['core','tower-engine','tower','cf'])require('../chrome/'+f+'.js');
const read=f=>fs.readFileSync('chrome/'+f,'utf8'),src=read('game.js');
const gain=new Function(src.slice(src.indexOf('  function gain706'),src.indexOf('  let pending706'))+'return gain706')();
const week='2026-12-28',day='2026-12-30',rows=(v,n=12)=>Array(n).fill(v);
const s={seed:{id:7,since:1},autoSwitch:false,lastTick:Date.parse(day+'T12:00:00Z'),tower:{bestFloor:55,bestWeek:week,paid:{[week]:55}},dexShiny:[],story:{unlocked:101,badges:[]}};
assert(gain('candy',rows(80),rows(70)));
assert(!gain('candy',rows(79),rows(75)));
assert(!gain('candy',[69,...rows(80,11)],rows(70)));
assert(!gain('candy',rows(80,11),rows(70)));
assert(!gain('candy',[...rows(80,6),...rows(70,6)],rows(70)));
assert(!gain('tower',rows(53,11),rows(50,11),s,week));
assert(gain('tower',rows(56,11),rows(50,11),s,week));
assert(!gain('tower',rows(56,11),rows(50,11),s,'invalid'));
const e=vm.createContext(vm.constants.DONT_CONTEXTIFY);
Object.assign(e,{self:e,onmessage:null,postMessage(){},CustomEvent,structuredClone,performance,console,importScripts:(...files)=>files.forEach(f=>vm.runInContext(read(f),e,{filename:f}))});
vm.runInContext(read('candy-worker.js'),e);
s.mons=[10,13,150,384,382,383].map((i,j)=>({u:j+1,i,l:100,r:5,s:j%2,w:'box',x:0,taste:{up:{spa:12},h:'atk'}}));
const input=PCF.experiment414(s,s.mons,day,'dragon');
const replay=autoSwitch=>e.replayTeam({...input,autoSwitch});
const on=replay(true),off=replay(false);
for(const r of [on,off])assert(PCF.settle314(s.mons,r,12));
assert(gain('candy',on.floors,off.floors));
console.log('candy',on.floors.join(),off.floors.join(),gain('candy',on.floors,off.floors));
// Both native clients, replayed on V8 with the same generated roster and
// paired draws. On 0.6.354, seed 4 loses one floor; 0.6.40 gains on every pair.
for(const [client640,expected] of [
  [false,[[59,61,69,72,66,72,66,69,70,62,66],[82,79,81,71,75,76,78,75,78,75,84]]],
  [true, [[65,66,67,63,65,61,64,69,66,59,64],[75,70,79,72,76,69,72,79,74,75,75]]]
]){
  const snapshot={...s,client640},pair=PCT.compare184(snapshot,week,null,Infinity,null,null,true);
  assert.equal(pair.n,11);assert.equal(pair.mixedN,0);assert.equal(pair.auto,false);
  assert.deepEqual(pair.pairedFloors,expected);
  assert.equal(gain('tower',pair.pairedFloors[1],pair.pairedFloors[0],snapshot,week),client640);
  assert.deepEqual(pair.pairedFloors,PCT.compare184(snapshot,week,null).pairedFloors);
  console.log('tower',client640?'0.6.40':'0.6.354',pair.pairedFloors.map(a=>a.join()));
}
