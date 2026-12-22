'use strict';
// Compare only route receipt verification. Never count the rest of the solver as saved.
const assert=require('node:assert/strict');
global.self=global;require('./core.js');
const day=PCP.ugDate(),snap={ugGoal:'mega',seed:{id:1,since:1},story:{unlocked:101},under:{day,extra:3,used:{},regionBlocked:[],sent:0,slots:[]},
 mons:Array.from({length:721},(_,j)=>({u:j+1,i:j+1,l:100,r:5,w:'box'}))};
const roster=PCP.ugRoster(snap,day);
const route=Array.from({length:10},(_,k)=>({bay:k%4,team:[3*k+1,3*k+2,3*k+3]}));
const entry={tag:'ugday',res:{ugSig:roster.stamp(),route,plan:route.slice(0,4)}};
const repeat={tag:'ugday',res:{...entry.res,route:[...route.slice(0,9),route[0]]}};
const jobs=[entry,repeat,{...entry,stale:true},{tag:'ugday',res:{...entry.res,ugSig:'other'}}];
const times=[[],[]];
for(let pass=0;pass<10;pass++)for(const reuse of [pass%2,1-pass%2]){
 const t=process.cpuUsage();
 for(let k=0;k<120;k++){
  const r=reuse?roster:PCP.ugRoster(snap,day);
  assert.equal(r.matches(jobs[k%4],'ugday'),k%4===0);
 }
 const d=process.cpuUsage(t);if(pass>=2)times[reuse].push((d.user+d.system)/1000);
}
console.log('CPU ms per 120 receipts',times.map(row=>row.sort((a,b)=>a-b)));
