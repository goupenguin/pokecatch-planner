global.self=global;
const load=n=>require(__dirname+'/'+n);
load('core.js');load('calc.js');load('compute.js');
const data=Object.fromEntries(['species','ug','boss','xp','taste','evo','live','bloc','moves'].map(name=>[name,load('data/'+name+'.json')]));
PCJ.setData(data);PCJ.setLate();
const ids=Object.keys(data.ug.biomes.flooded.cand).map(Number).filter(id=>id<=721&&data.species.sp[id]).sort((a,b)=>Math.sin(a)-Math.sin(b)).slice(0,60);
const s={trainer:{id:1,since:1},adv:{unlocked:101,badges:['Maître Kalos']},team:[],mons:ids.map((id,i)=>({uid:'u'+i,id,level:100,rank:i%3+3,shiny:true})),under:{best:300,extra:3,day:PCP.ugDate(),sent:0,slots:[],used:{u0:1},next:['flooded','volcanic','crystal','dark']}};
const snap=PCP.slim(s);console.log(ids.length,PCP.ugRoster(snap).runs,snap.under.best,snap.under.next);
const assert=require('node:assert/strict'),box=PCP.ugRoster(snap).byUid;
assert.equal(PCP.ugGoal(snap),'legend');
assert.equal(PCC.ugLootEV(99).geode3,0);
assert(PCC.ugLootEV(100).geode3>0);
assert.equal(PCC.ugLootEV(149).geode4,0);
assert(PCC.ugLootEV(150).geode4>0);
const stamps=new Set(),scores={};
for(const ugGoal of ['legend','value','mega','depth']){
 const input={...snap,ugGoal},r=PCJ.run({k:'ugday',routeOnly:true},input,'50');
 stamps.add(PCP.ugRoster(input).stamp());
 assert.equal(r.goal,ugGoal);assert.equal(r.checks.length,2);
 const all=r.route.flatMap(x=>x.team);
 assert.equal(all.length,30);assert.equal(new Set(all).size,30);assert(!all.includes('u0'));
 assert(r.totals.legend>r.totals.direct);
 if(['legend','mega'].includes(ugGoal))assert(Math.abs(r.income-r.totals[ugGoal])<1e-7);
 scores[ugGoal]=[61,89].map(seed=>{
   let total=0;
   for(const row of r.route)for(const [b,w] of Object.entries(row.odds)){
     const samples=[];
     PCC.ugDepth(b,row.team.map(u=>box.get(String(u))),PCC.shinyCtx(snap),row.start,64,seed,samples,{});
     assert.equal(samples.length,64);
     for(const f of samples){
       const ev=PCC.ugLootEV(f,row.start);
       total+=w*(ev.geode3+.03*ev.geode2+.0018*ev.geode1+.00018*ev.geode0)/64;
     }
   }
   return total;
 });
 console.log(ugGoal,r.totals,scores[ugGoal],r.over);
}
assert.equal(stamps.size,4);
for(const k of ['value','mega','depth'])assert(scores.legend.every((x,i)=>x>scores[k][i]));
