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
snap.under.seq=3;snap.under.sent=9;
snap.under.slots=[0,1].map((bay,i)=>({bay,theme:['volcanic','galleries'][i],mons:[],end:clock+(i+1)*600000}));
for(const seq of [3,4,5,6]){
 snap.under.seq=seq;
 const r=PCJ.run(job,structuredClone(snap),'day226'),d=r.fixedPlan252.day226;
 console.log(seq,d.path,d.tailBays,d.exec,d.wait,d.layers,d.mega);
 assert.deepEqual([...d.tailBays].sort(),[0,1,2,3]);
 assert.equal(r.route.length,1);
 if(seq===4){assert.equal(d.wait,600);assert(d.layers>=124);
   const row=r.route[0],team=row.team.map(u=>snap.mons.find(m=>m.u===u));
   const check=PCC.ugFixed252(row.b,team,{...PCC.shinyCtx(snap),ugLimit:721,ugXp123:PCC.candyRules(snap)},row.start,snap.seed,seq);
   assert.equal(d.layers,check.floor-row.start+1);
   assert.equal(PCJ.run(job,{...structuredClone(snap),ugSearch:'fast'},'day226').fixedPlan252.day226.layers,124);assert.deepEqual(d.exec,[])}
 if(seq===5){
   const fast=PCJ.run(job,{...structuredClone(snap),ugSearch:'fast'},'day226').fixedPlan252.day226;
   assert.deepEqual(fast.exec,[3]);assert.equal(d.exec.length,1);
   assert(d.mega>=fast.mega&&d.layers>=fast.layers);
 }
 assert(d.exec.every(b=>b>=2));
}
snap.under.sent=7;snap.under.slots=[];
const z=PCJ.run(job,structuredClone(snap),'day226');
assert.equal(z.route.length,3);
assert.equal(new Set(z.route.flatMap(r=>r.team)).size,9);
assert.deepEqual([...z.fixedPlan252.day226.tailBays].sort(),[0,1,2,3]);
console.log('three runs',z.fixedPlan252.day226.path);
