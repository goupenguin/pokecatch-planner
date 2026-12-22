'use strict';
const assert=require('node:assert/strict'),fs=require('fs');
global.self=global;require('./core');require('./calc');require('./compute');
const D={};for(const k of ['species','bloc','boss','xp','evo','live','moves','taste','ug','farm','story','mega','wild','guides','rewards'])D[k]=require('./data/'+k+'.json');PCJ.setData(D);PCJ.setLate();
const seed={id:29,since:12345678};
// Compare the official route generator in isolation, not the game UI or save.
if(process.argv[2]){
 const app=fs.readFileSync(process.argv[2],'utf8'),current=app.includes('function re(za,bt,xt=1,Ft=Math.random)'),a=app.indexOf(current?'function re(za,bt,xt=1,Ft=Math.random)':'function Ce(Ba,vt,jt=1,Ft=Math.random)'),z=app.indexOf('\n',a);
 const end=app.indexOf('function ',a+10),code=app.slice(a,end);assert(a>0&&code.endsWith('}'));
 const R=D.ug.rules,rule={...R,FLOORS:1000,PLACE:'',SCENE:''};
 const fn=new Function(...(current?['l','je','pe','ue']:['i','ue','Re','ee']),code+(current?';return re':';return Ce'))(()=>rule,f=>{if(f<R.FOE_RANKS.FROM)return null;const x=(f-R.FOE_RANKS.FROM)/R.FOE_RANKS.EVERY;return x>=R.RANK_MAX?{low:R.RANK_MAX,high:R.RANK_MAX,p:1}:{low:Math.floor(x),high:Math.floor(x)+1,p:x%1}},()=>1,(id,f,r)=>[id,f,r]);
 let floors=0;
 for(const b of PCC.ugBiomes())for(const limit of [151,386,721])for(const st of [1,25,50,75,100,150])for(const seq of [0,9]){
  const p=PCC.ugPlan252(b,limit,st,seed,seq),ref=fn(null,{wild:PCC.ugWild(b,limit),guard:PCC.ugGuards(b)},st,PCP.ugDice252(seed,seq,'plan'));
  for(let f=st;f<=1000;f++){
   const r=p[f-st],foes=[ref.foes[f-1],ref.ranks[f]||0,...(ref.extra[f]||[]).flatMap(v=>[v[0],v[1]||0])];
   assert.deepEqual(r.foes,foes,[b,limit,st,seq,f].join('/'));assert.equal(r.camp,ref.camps.includes(f));assert.equal(r.guard,ref.gfoes[f]??null);if(r.guard)assert.equal(r.guardRank,ref.granks[f]||0);floors++;
  }
 } console.log('official route rows matched:',floors);
}
const ids=[445,149,373,248,376,289,143,462,468,350,130,466,467,464,282,475,208,212,214,230,242,365,306,330,392,395,389,448,461,473,442,429,405,407,460,466,65,94,59,68,76,181,196,197,227,229,232,257,260,254].filter((x,i,a)=>a.indexOf(x)===i);
const snap=PCP.slim({trainer:seed,under:{n:5,extra:3,sent:0,day:PCP.ugDate(),used:{},next:['flooded','ancient','crystal','dark'],best:150,slots:[]},adv:{chapter:101,unlocked:101,badges:['Maître Kalos']},travel:{to:['kanto','johto','hoenn','sinnoh','unova','kalos']},team:[],mons:ids.map(id=>({id,uid:id,level:100,rank:5,shiny:false}))});
snap.ugGoal='mega';snap.under.regionBlocked=[];
const job={k:'ugday',routeOnly:true,fixed252:true};
const t=process.hrtime.bigint(),r=PCJ.run(job,snap,'local252-qa');console.log('route ms',Number(process.hrtime.bigint()-t)/1e6,'over',r.over,'fixed',r.fixedPlan252, 'samples',PCC.ugStats);
assert.equal(r.route.length,10);assert.equal(new Set(r.route.flatMap(row=>row.team)).size,30);assert(PCP.ugRoster(snap).matches({tag:'ugday',res:r},'ugday'));
assert(r.fixedPlan252&&r.fixedPlan252.count===10);for(let i=0;i<10;i++){const row=r.route[i];assert.equal(row.conditional252.seq,5+i);assert(row.team.length===3);assert.equal(PCC.teamLegal(row.team.map(uid=>snap.mons.find(m=>m.u===uid)),PCC.BOSSRULE.ug),true);assert(Math.abs(Object.values(row.odds).reduce((a,b)=>a+b,0)-1)<1e-8);}
assert(r.route.some(row=>!row.b));assert.equal(JSON.stringify(r),JSON.stringify(PCJ.run(job,structuredClone(snap),'local252-qa')));console.log('PASS ten disjoint teams, conditional future caves, sequence order, cache and legal dispatch.');

assert.equal(r.income,r.fixedPlan252.value);
for(const row of r.route){assert.equal(row.floor,row.conditional252.floor);assert.equal(row.value,row.conditional252.value);assert.equal(row.seconds,row.conditional252.seconds);}
const changed=structuredClone(snap);changed.bossNight=!snap.bossNight;
assert.notEqual(PCP.ugRoster(changed).stamp(),PCP.ugRoster(snap).stamp());
assert(!PCP.ugRoster(changed).matches({tag:'ugday',res:r},'ugday'));
console.log('PASS fixed conditional totals, and day/night change invalidates the prior route');
const opt=r.fixedPlan252.order224;
assert.equal(opt.checked,24);
assert.deepEqual(r.plan.map(x=>x.bay),opt.bays);
assert(opt.after+1e-8>=opt.before);
const sh={...PCC.shinyCtx(snap),ugLimit:721,ugXp123:PCC.candyRules(snap)};
for(const [i,x] of r.plan.entries()){
 const team=x.team.map(uid=>snap.mons.find(m=>m.u===uid));
 const v=PCC.ugFixed252(x.b,team,sh,x.start,snap.seed,snap.under.seq+i,true);
 assert.equal(x.floor,v.floor);assert.equal(x.fixed252.reach,v.reach);
 assert.deepEqual(x.fixed252.trace,v.trace);assert.equal(x.fixed252.trace.length,v.floor-x.start+1)
}
console.log('PASS 24 orders, non-regression, all selected sequence replays');
