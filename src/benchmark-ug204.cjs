'use strict';
const assert=require('node:assert/strict');global.self=global;require('./core.js');
const day=PCP.ugDate(),snap={ugGoal:'mega',seed:{id:1,since:1},story:{unlocked:101},under:{day,extra:3,used:{},regionBlocked:[],sent:0,slots:[]},
 mons:Array.from({length:721},(_,j)=>({u:j+1,i:j+1,l:100,r:5,w:'box'})),eventTeams:{}};
const teams=Array.from({length:4},(_,b)=>[b*3+1,b*3+2,b*3+3]);
const times=[[],[]];
for(let pass=0;pass<10;pass++)for(const reuse of [pass%2,1-pass%2]){
 const t=process.cpuUsage();
 for(let k=0;k<40;k++){
  const s={...snap,eventTeams:{}};
  const initial=PCP.ugRoster(s,day);
  const stamp=(reuse?initial:PCP.ugRoster(s,day)).stamp();
  assert(stamp);
  for(let i=0;i<4;i++){
   const r=reuse&&i===0?initial:PCP.ugRoster(s,day);
   assert(r.valid(teams[i],i));
   const box=(reuse?r:PCP.ugRoster(s,day)).byUid;
   assert.deepEqual(teams[i].map(u=>box.get(String(u)).i),teams[i]);
   s.eventTeams['under:'+i]=teams[i];
  }
  const final=PCP.ugRoster(s,day);
  assert(teams.every((t,i)=>final.valid(t,i)));
 }
 const d=process.cpuUsage(t);if(pass>=2)times[reuse].push((d.user+d.system)/1000);
}
console.log('CPU ms per 40 simulated sets of roster checks',times.map(row=>row.sort((a,b)=>a-b)));
