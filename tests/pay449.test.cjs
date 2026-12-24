'use strict';
// Exercise the documented defaults, explicit region overrides and mutated return values.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const name='chrome/cf.js';
function load(src){
  const ctx={};vm.runInNewContext(src,ctx);
  const f=ctx.PCF,original=f.rewardAt;
  f.calls=0;f.rewardAt=(...args)=>{f.calls++;return original(...args)};
  return f;
}
const old=load(require('child_process').execFileSync('git',['show','b85c40c:'+name],{encoding:'utf8'}));
const next=load(fs.readFileSync(name,'utf8'));
const data=Array.from({length:1000},(_,i)=>({
  floors:Array.from({length:[12,32,256][i%3]},(_,k)=>Math.max(0,(i*89)%154+k%12-6)),
  rx:i%13?undefined:[1,1.25,1.35][i%3]
}));
function exercise(f,{floors,rx}){
  const trash=f.predictRewards(floors[0]);trash['rare-candy']=-100;
  const receipts=floors.map(x=>f.predictRewards(x));
  const result=f.settle314([],{floors,receipts},floors.length);
  const pay=f.predictRewards(floors[0],{rx});
  receipts.at(-1)['exp-candy-big']++;
  assert.equal(f.settle314([],{floors,receipts},floors.length),null);
  return JSON.stringify([result,pay]);
}
for(const x of data)assert.equal(exercise(next,x),exercise(old,x));
console.log('1000 matched, reward steps',old.calls,next.calls);
assert(next.calls<old.calls*.2);
for(const rx of [1,1.25,1.35,1]){
  old.REGION_XP=next.REGION_XP=rx;
  for(const floor of [0,-1,4,5,10,50,95,120,256,300,301.2])
    assert.equal(JSON.stringify(next.predictRewards(floor)),JSON.stringify(old.predictRewards(floor)));
}
console.log('PASS region, boundary, cap, mutation, invalid receipt');