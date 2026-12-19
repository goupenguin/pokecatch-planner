'use strict';
const a=require('node:assert/strict');
require('./training140');
global.PCC={shinyCtx:()=>({})};global.PCF={maxDexFromSnap:()=>721};global.PCB={};
const mons=[1,2,3,4,5,6].map(u=>({u,i:u,r:3,l:95})),snap={mons};
const job={kind:'tower',snap,arg:'2026-12-14'};
let calls=0;
global.PCT={group184:i=>i,pool:s=>s.mons,trainingOrder:()=>mons,steps:()=>[],bpOf:f=>f===199?200:1,
 run(s,w,i){
   calls++;
   const k=s.mons.filter(m=>m.l===100).map(m=>m.u).join('');
   return {roster:mons.map(m=>m.u),entered:mons.map(m=>[m.u,1]),floor:({1:198,2:196,3:186,4:190,5:185,6:197,16:195,12:201}[k]||190)+(i===1?1:0)};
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
// One rival is displaced, one never fights, two contend for a single place.
const prevRun=PCT.run;
PCT.group184=id=>id===2?1:id;
PCT.run=(s,w,i)=>{
 const roster=[1,2,4,5,6],entered=[[1,1],[2,2],[5,3],[6,4]];
 const k=s.mons.filter(m=>m.l===100).map(m=>m.u).join('');
 return {floor:k?195+(+k||0):190,roster,entered};
};
const filtered=PCInvest.calculate(job,Infinity);
a.deepEqual(filtered.rows.map(r=>r.u),[5,2]);
const flagged=PCInvest.calculate({...job,snap:{mons,tower:{bestWeek:job.arg,bestFloor:194}}},Infinity);
a(flagged.uncalibrated184);a.equal(flagged.rows.length,0);
PCT.run=()=>({floor:210,roster:[2],entered:[[2,1]]});
const conflict=PCInvest.calculate({...job,route174:{base:{values:[190]},rows:[{u:1,hits:0,mean:191},{u:2,hits:0,mean:192}]}},Infinity);
a.deepEqual(conflict.path174.map(m=>m.u),[1]);
PCT.run=prevRun;
console.log('PASS excluded, unused, duplicate, displaced and record guards');
PCT.group184=i=>i;
const direct=PCInvest.calculate({...job,goalFirst215:true},Infinity);
a.deepEqual(direct.path174.map(x=>x.u),[1,2]);
a.equal(direct.path174.at(-1).hits,direct.base.values.length);
console.log('PASS goal-first automatically verifies a combined route in the same worker');
