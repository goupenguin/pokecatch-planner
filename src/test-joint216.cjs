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
require('./strategy');
snap.bossNight=true;
const original=JSON.stringify(snap);
for(const fixed252 of [true,false]){
 let prior=-1;
 for(const mode of ['fast','standard','deep','max']){
  const state={...snap,ugSearch:mode};
  const plan=PCJ.run({...job,fixed252},state,'joint216');
  assert.equal(plan.search.mode,mode);
  assert(PCP.ugRoster(state).matches({tag:'ugday',res:plan},'ugday'));
  assert.equal(plan.route.length,10);assert.equal(new Set(plan.route.flatMap(x=>x.team)).size,30);
  assert(!plan.over);assert(plan.income>=prior-1e-6);prior=plan.income;
  assert.equal(plan.income,plan.search.after);
  if(mode!=='fast')assert(plan.search.tested>0);
  console.log(fixed252,mode,plan.income,plan.search.tested,plan.search.states);
 }
}
const small=structuredClone(snap);
small.under.sent=9;small.mons=small.mons.slice(0,5);small.ugSearch='deep';
const one=PCJ.run(job,small,'joint216');
assert(one.search.enumerated>0);
const trials=[];
small.mons[0].l=70;
PCStrategy.jointTrials(small,{legend:2,money:1,rare:1},[{u:small.mons[0].u,kind:'level'}],t=>trials.push(t));
assert.equal(trials.length,2);
assert(Number.isFinite(trials[0].points)&&trials[0].points>0);
assert(Number.isFinite(trials[1].after));assert.equal(small.mons[0].l,70);
assert.equal(JSON.stringify(snap),original);
console.log('PASS model enumeration, weights, isolated full-day training');
