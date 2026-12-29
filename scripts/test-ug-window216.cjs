'use strict';
const assert=require('node:assert/strict');
global.self=global;require('../chrome/combat-core569.js');require('../chrome/core.js');
const now=Date.parse('2026-12-19T22:00:00Z'),minute=60000;
const s={seed:{since:12,id:24},team:[1,2,3,4,5,6],under:{day:PCP.ugDate(now),sent:6,extra:3,used:{},
  slots:[{bay:2,end:now+minute*25,mons:[20,21,22]}]}};
const p={on:true,saved216:['xp'],owner:PCP.ugOwner(s),end:now+minute*45};
const result={goal:'legend',fixedPlan252:{day226:{plannedAt:now}},route:[
 {wave:0,bay:0,team:[7,8,9],seconds:25*60,value:5},
 {wave:0,bay:1,team:[10,11,12],seconds:15*60,value:7},
 {wave:1,bay:2,team:[13,14,15],seconds:20*60,value:10,delay226:1500},
 {wave:1,bay:0,team:[16,17,18],seconds:15*60,value:8,delay226:1500}
]};
const check=(snap=s,shift=p,r=result,t=now)=>PCP.ugWindow216(snap,shift,r,t);
const before=JSON.stringify([s,p,result]),a=check();
assert.deepEqual(a.immediate,{count:3,value:20,after:10,road:1,miss:0,unknown:0});
assert.deepEqual(a.delayed,{count:1,value:7,after:15,road:2,miss:1,unknown:0});
assert.equal(a.waitUntil,s.under.slots[0].end);
assert.equal(JSON.stringify([s,p,result]),before);
for(const wrong of [{on:false},{end:now},{owner:'old'},{saved216:null}])assert.equal(check(s,{...p,...wrong}),null);
for(const edit of [{team:[7,2,3,4,5,6]},{zoneTeam218:['10']},{candy:{run:{mons:[12]}}},
  ...[{sent:7},{day:'old'},{used:{7:true}},{slots:[{bay:1}]}].map(x=>({under:{...s.under,...x}}))]){
  assert.equal(check({...s,...edit}),null);
}
const loose=check(s,p,{...result,fixedPlan252:null});
assert.equal(loose.immediate.unknown,2);assert.equal(loose.immediate.value,12);
const dup=structuredClone(result);dup.route[1].team[1]='7';assert.equal(check(s,p,dup),null);
const end=Date.parse('2026-12-19T23:00:00Z');
const last=check(s,{...p,end:end+minute*30},result,end-9000);
assert.equal(last.immediate.count,1);assert.equal(last.immediate.miss,3);
assert.equal(check(s,{...p,end:end+minute*30},result,end),null);
console.log('PASS UG concurrent bays, delayed dispatch loss, held seats, unpriced waves, deadline and Paris day rollover');
// Ten real solver calls are not needed per display. Compare two entire-day
// plans off the same synthetic box and sequence, retaining the front six.
{
 require('../chrome/calc');require('../chrome/compute');
 const data={};
 for(const k of ['species','bloc','boss','xp','evo','live','moves','taste','ug','farm','story','mega','wild','guides','rewards'])data[k]=require('../chrome/data/'+k+'.json');
 PCJ.setData(data);PCJ.setLate();
 const clock=Date.parse('2026-12-18T03:59:00Z'),wallClock=Date.now;
 try{
   Date.now=()=>clock;
   const ids=[445,149,373,248,376,289,143,462,468,350,130,466,467,464,282,475,208,212,214,230,242,365,
     306,330,392,395,389,448,461,473,442,429,405,407,460,65,94,59,68,76,181,196,197,227,229,232,257,260,254];
   const snap=PCP.slim({trainer:{id:29,since:12345678},under:{n:5,extra:3,sent:0,day:PCP.ugDate(),used:{},
     next:['flooded','ancient','crystal','dark'],best:150,slots:[]},
     adv:{chapter:101,unlocked:101,badges:['Maître Kalos']},travel:{to:['kanto','johto','hoenn','sinnoh','unova','kalos']},
     team:ids.slice(0,6),mons:ids.map(id=>({id,uid:id,level:100,rank:5,shiny:false}))});
   snap.ugGoal='legend';snap.under.regionBlocked=[];
   const shift={owner:PCP.ugOwner(snap),on:true,saved216:['home'],end:clock+28800000};
   const solve=box=>PCJ.run({k:'ugday',routeOnly:true,fixed252:true},structuredClone(box),'day216');
   const base=solve(snap),reserved=solve({...snap,nightTeam216:snap.team});
   for(const r of [base,reserved]){
     assert.equal(r.route.length,10);
     assert(r.fixedPlan252.day226&&r.route.every(x=>x.team.length===3&&x.seconds>0));
     assert.equal(new Set(r.route.flatMap(x=>x.team)).size,30);
     assert(Math.abs(r.income-r.route.reduce((sum,x)=>sum+x.value,0))<1e-6);
   }
   assert(!reserved.route.some(row=>row.team.some(id=>snap.team.includes(id))));
   assert(base.route.some(row=>row.team.some(id=>snap.team.includes(id))));
   assert.equal(PCP.ugWindow216(snap,shift,base),null);
   const f=PCP.ugWindow216(snap,shift,reserved);
   assert(f&&f.immediate.count+f.immediate.road+f.immediate.miss===10);
   assert.equal(f.immediate.unknown,0);
   require('./overnight-replay216.cjs')(snap,reserved,shift);
   console.log(JSON.stringify({goal:reserved.goal,unreserved:base.income,substitutes:reserved.income,
     slots:reserved.fixedPlan252.day226.path,forecast:f.immediate}));
 }finally{Date.now=wallClock}
}
