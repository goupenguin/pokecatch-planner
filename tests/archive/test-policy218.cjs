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
// One circular exchange that no one- or two-party descent can discover.
for(let n=4;n<=6;n++){
 const weights=Array.from({length:n},(_,i)=>Array.from({length:n},(_,j)=>i===j?10:j===(i+1)%n?11:null));
 const opt=PCJ.assign218(weights);
 assert.equal(opt.value,n*11);
 assert.equal(new Set(opt.order).size,n);
 weights[0].fill(null);assert.equal(PCJ.assign218(weights),undefined);
}
snap.bossNight=true;
// The current four-bay solver has already taken the whole gain for n=5.
// Keep it as the zero-gain case. The next sequence exercises a profitable swap.
const flat=PCJ.run(job,structuredClone(snap),'policy218').search.policy;
assert.equal(flat.gain,0);
assert(flat.choices.every(c=>c.after===c.base));
snap.under.seq=6;
const before=JSON.stringify(snap);
for(const fixed252 of [true,false]){
 const result=PCJ.run({...job,fixed252},snap,'policy218');
 const search=result.search,p=search.policy;
 assert(p&&p.choices.length>1&&search.blocks>=1);
 assert.equal(result.route.length,10);
 assert(PCP.ugRoster(snap).matches({tag:'ugday',res:result},'ugday'));
 assert.equal(result.income,result.route.reduce((v,x)=>v+x.value,0));
 assert(Math.abs(p.choices.reduce((s,c)=>s+c.probability,0)-1)<1e-8);
 assert.equal(PCP.ugBranch218(result,{},String).length,p.choices.length+2);
 for(const c of p.choices){
   assert(c.after>=c.base&&c.swap>=p.index);
   assert.equal(c.probability,result.route[p.index].odds[c.b]);
   assert.deepEqual(c.team,result.route[c.swap].team);
   const rows=result.route.map(r=>({...r}));
   [rows[c.swap].team,rows[p.index].team]=[rows[p.index].team,rows[c.swap].team];
   const roster=PCP.ugRoster(snap);
   assert.equal(new Set(rows.flatMap(r=>r.team)).size,30);
   for(const r of rows)assert(roster.valid(r.team,r.bay));
 }
 if(fixed252)assert(p.gain>0);
 console.log(search.model,'blocks',search.blocks,'gain',p.gain);
}
assert.equal(before,JSON.stringify(snap));
const small=structuredClone(snap);
small.under.sent=9;small.mons=small.mons.slice(0,5);small.ugSearch='max';
const max=PCJ.run(job,small,'policy218');
assert(max.search.ceiling>=max.income&&max.search.enumerated>0);
small.ugSearch='standard';
for(const m of small.mons)m.l=80;
const trials=[],picks=small.mons.slice(0,3).map(m=>({u:m.u,kind:'level'}));
PCStrategy.jointTrials(small,null,picks,t=>trials.push(t));
assert.equal(trials.filter(t=>t.group).length,4);
assert(trials.every(t=>Number.isFinite(t.after)));assert(small.mons.every(m=>m.l===80));
clock=Date.parse('2026-12-18T22:55:00Z');
const rush=PCJ.run(job,snap,'policy218');
assert(rush.search.reset.miss>0&&rush.search.reset.scheduled<=rush.income);
assert(!rush.search.policy);assert(rush.search.reset.occupied.length);
const a=PCP.ugAudit218([{done:false,fixedDelta:99},{done:true,unverifiedOrder:true,fixedDelta:30},
 {done:true,fixedDelta:-2,timeDelta218:10,geoDelta218:[0,0,0,0,0]},
 {done:true,fixedDelta:4,timeDelta218:-30,geoDelta218:[0,1,0,0,0]}]);
assert.deepEqual(a,{n:2,floor:3,seconds:20,timed:2,drops:2,matched:1});
console.log('PASS joint funding, reset, audit and model ceiling');
