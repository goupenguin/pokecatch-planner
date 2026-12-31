'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
global.self=global;
require('../chrome/core.js');
require('../chrome/grad-view403.js');
const src=fs.readFileSync('chrome/game.js','utf8');
const rate=src.slice(src.indexOf('function lvRateFromHist('),src.indexOf('const hmTxt=',src.indexOf('function lvRateFromHist(')));
let calls=0;
function run(LVH,legacy){
  calls=0;
  const fn=vm.runInNewContext('('+ (legacy?rate.replace('prevIndex===i-1?prevRem:',''):rate)+')',{LVH,saveLv:{mult:1},window:{PCC:{xpTo:({l,x})=>{calls++;return (100-l)*1000-x}}}});
  return [fn(1),calls];
}
(async()=>{
for(let split=-1;split<12;split++){
 const list=Array.from({length:12},(_,i)=>({t:i*180000,cf:i===split?'change':'',m:{1:[i+5,3,i===split?2:1]}}));
 const a=run(list,true),b=run(list,false);
 assert.equal(a[0],b[0]);assert.ok(b[1]<=a[1]);
 if(split<0)assert.deepEqual([a[1],b[1]],[22,12]);
}
let scans=0;
const mons=Array.from({length:500},(_,u)=>({u,i:u+1,l:5,r:1}));
const j={kind:'candy',arg:'dragon',day:PCP.ugDate(),snap:{seed:{since:1,id:1},mons,story:{}}};
const sign=PCGraduateView.signature(j),slot='pcpGraduate403_candy';
mons.filter=function(...args){scans++;return Array.prototype.filter.apply(this,args)};
const opts={store:{get:async()=>({[slot]:{key:sign+'|',res:{kind:'candy'},exact:{n:32}}})},valid:()=>true};
for(const reuse of [false,true]){
 scans=0;const preparedSig=PCGraduateView.signature(j);
 assert.equal(await PCGraduateView.precompute416(j,{...opts,preparedSig:reuse?preparedSig:undefined}),'hit');
 // NIGHT689-Z now builds the reservation list with one direct pass. The
 // verified-card hit must not call Array.filter at all, whether its signature
 // is supplied by the caller or recomputed here.
 assert.equal(scans,0);
}
assert.notEqual(sign,PCGraduateView.signature({...j,day:'other'}));
console.log('PASS same ETA, 22 -> 12 XP calls, zero extra roster filter scans, day change invalidates');
})().catch(e=>{console.error(e);process.exitCode=1});
