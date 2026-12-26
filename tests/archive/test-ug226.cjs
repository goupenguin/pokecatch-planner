'use strict';
const assert=require('node:assert/strict'),fs=require('fs');
global.self=global;require('./core');require('./calc');require('./compute');
const D={};for(const k of ['species','bloc','boss','xp','evo','live','moves','taste','ug','farm','story','mega','wild','guides','rewards'])D[k]=require('./data/'+k+'.json');PCJ.setData(D);PCJ.setLate();
const seed={id:29,since:12345678};
let clock=Date.parse('2026-12-18T03:59:00Z');Date.now=()=>clock;
const ids=[445,149,373,248,376,289,143,462,468,350,130,466,467,464,282,475,208,212,214,230,242,365,306,330,392,395,389,448,461,473,442,429,405,407,460,466,65,94,59,68,76,181,196,197,227,229,232,257,260,254].filter((x,i,a)=>a.indexOf(x)===i);
const snap=PCP.slim({trainer:seed,under:{n:5,extra:3,sent:0,day:PCP.ugDate(),used:{},next:['flooded','ancient','crystal','dark'],best:150,slots:[]},adv:{chapter:101,unlocked:101,badges:['Maître Kalos']},travel:{to:['kanto','johto','hoenn','sinnoh','unova','kalos']},team:[],mons:ids.map(id=>({id,uid:id,level:100,rank:5,shiny:false}))});
snap.ugGoal='mega';snap.under.regionBlocked=[];
const job={k:'ugday',routeOnly:true,fixed252:true};
snap.under.sent=7;snap.under.slots=[1,2,3].map((bay,i)=>({bay,theme:['crystal','dark','galleries'][i],mons:[],end:clock+(i+1)*600000}));
snap.under.next=['flooded','ancient','volcanic','volcanic'];
function run(seq){
 snap.under.seq=seq;
 const r=PCJ.run(job,structuredClone(snap),'day226');
 const d=r.fixedPlan252.day226;
 assert(d&&d.full&&d.examined>100);
 assert.equal(r.route.length,3);
 assert.equal(new Set(r.route.flatMap(x=>x.team)).size,9);
 assert.deepEqual(d.exec,r.plan.map(x=>x.bay));
 assert(PCP.ugRoster(snap).matches({tag:'ugday',res:r},'ugday'));
 for(const [i,row] of r.route.entries()){
  assert.equal(row.conditional252.seq,seq+i);
  assert(Math.abs(Object.values(row.odds).reduce((x,y)=>x+y,0)-1)<1e-6);
  assert(Math.abs(d.after-r.income)<1e-6);
  if(row.wave)assert(!r.plan.includes(row));
  for(const earlier of r.route.slice(0,i))if(earlier.bay===row.bay)assert(row.delay226>=earlier.delay226+earlier.seconds);
 }
 return d
}
const hold=run(17);console.log('hold',hold.path,hold.exec,hold.after);
assert(hold.wait>0&&hold.skipped.includes(0)&&!hold.exec.length);
assert(new Set(hold.path).size<3&&hold.after>hold.before);
assert.deepEqual(run(2).exec,[0]);
clock=Date.parse('2026-12-18T22:55:00Z');
snap.under.slots.forEach((s,i)=>s.end=clock+(i+1)*600000);
const urgent=run(1);
assert.deepEqual(urgent.exec,[0]);assert.equal(urgent.miss,2);
console.log('PASS deliberate wait, reuse, immediate dispatch, reset, disjoint and legal teams');
