'use strict';
const a=require('node:assert/strict');
require('./training140');
global.PCC={shinyCtx:()=>({})};global.PCF={maxDexFromSnap:()=>721};global.PCB={};
const mons=[1,2,3,4,5,6].map(u=>({u,i:u,r:3,l:95})),snap={mons};
const job={kind:'tower',snap,arg:'2026-12-14'};
let calls=0;
global.PCT={pool:s=>s.mons,trainingOrder:()=>mons,steps:()=>[],bpOf:f=>f===199?200:1,
 run(s,w,i){
   calls++;
   const k=s.mons.filter(m=>m.l===100).map(m=>m.u).join('');
   return {floor:({1:198,2:196,3:186,4:190,5:185,6:197,16:195,12:201}[k]||190)+(i===1?1:0)};
 }};
const base=PCInvest.calculate(job,Infinity);
a.deepEqual(base.rows.map(m=>m.u),[1,2]);
const more=PCInvest.calculate({...job,resume:base.resume},Infinity);
a.equal(calls,35);
a.deepEqual(more.rows.map(m=>m.u),[1,6,2]);
const stopped=PCInvest.calculate({...job,route174:more},0);
a.equal(stopped.next174,1);
const path=PCInvest.calculate({...job,route174:stopped},Infinity);
a.deepEqual(path.path174.map(m=>m.u),[1,2]);
a.equal(path.path174[1].gain,3);
a.equal(path.path174[1].hits,5);
a.equal(calls,45);
a(mons.every(m=>m.l===95&&m.r===3));
console.log('PASS tower floor ranking, non-additive route, resume and 200');
