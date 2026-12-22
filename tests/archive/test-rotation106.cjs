const assert=require('node:assert/strict'),fs=require('fs');
global.self=global;let dir=process.argv[2]||'.';
for(const p of ['core','pichu','calc','compute'])require('./'+dir+'/'+p);
const D={};for(const f of ['species','bloc','boss','xp','evo','live','moves','taste','ug','farm','story','mega','wild','guides'])D[f]=require('./'+dir+'/data/'+f+'.json');
PCC.setData(D);PCJ.setData(D);PCJ.setLate();
const start=Date.now(),nativeNow=Date.now;
Date.now=()=>Date.parse('2026-12-15T17:00Z')+nativeNow()-start;
const raw={trainer:{since:1700000000000,id:1302},adv:{unlocked:101,chapter:1},mons:[376,530,385,483,6,9,3,151,150,383,384,382,94,249,250,373,376,25,70061,6,445,143,130,65,448,248,68,658,212,149].map((id,j)=>({id,uid:j+1,level:90,rank:4,shiny:j===16})),mega:{},elite:{}};
const s=PCP.slim(raw,{});Object.assign(s,{ugGoal:'direct',under:{...s.under,extra:3,sent:6,slots:[],day:PCP.ugDate(),next:['flooded','volcanic','dark','crystal'],best:150,used:{1:1},regionBlocked:['2']}});s.mons[2].w='pension';s.mons[3].w='candy';
s.program8={day:PCP.ugDate(),mega:73821,bosses:{}};
s.eventTeams={'zone:73821':[9,10,11,12,13,14]};
s.travelTo=['kanto','johto','kalos'];s.items={'rare-candy':40,'exp-candy-big':900};
const t=performance.now();const r=PCJ.run({k:'ugday',routeOnly:false},s,'test');const ids=r.route.flatMap(x=>x.team).map(String);
console.log(dir,performance.now()-t,r.route.map(x=>[x.bay,x.start,x.team,x.value]),r.totals);
assert.equal(new Set(ids).size,12);assert.equal(ids.length,12);assert(!ids.some(x=>+x<=4));
for(const row of r.route)assert(PCP.ugRoster(s).valid(row.team,row.bay));
assert(r.investments.length>0);
assert.equal(r.totals.direct,r.route.reduce((t,x)=>t+x.direct,0));
for(const x of r.investments){
 assert(ids.includes(String(x.u)));
 const baseline=r.plan.find(p=>p.team.includes(x.u));
 assert(Math.abs(x.before.direct-baseline.direct)<1e-7);
 assert(Math.abs(x.before.legend-baseline.legend)<1e-7);
 assert.equal(x.before.floor,baseline.floor);
 for(const v of [x.before,x.after]){
  assert.equal(v.n,128);
  assert(v.direct>=0&&v.legend>=v.direct-1e-8&&v.mega>=0);
 }
}
assert(!ids.some(x=>+x>=9&&+x<=14));
assert(r.investments.every(x=>Number.isInteger(x.bay)));
assert(PCP.ugRoster(s).matches({tag:'ugday',res:r},'ugday'));
const budget=PCC.ugBudget106(s,r.investments,r.goal,5,D);
assert(budget.left.rare>=5);
assert(budget.picks.every(p=>ids.includes(String(p.u))));
if(process.env.TEST_FIXTURE_PATH)fs.writeFileSync(process.env.TEST_FIXTURE_PATH,JSON.stringify({s,r}));
console.log('PASS rotation simulation',r.investments.length,'comparisons',budget.picks.length,'affordable upgrades');
