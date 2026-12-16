const assert=require('node:assert/strict');
global.self=global;
require('./core.js');require('./calc.js');require('./compute.js');require('./save-worker.js');
const D=Object.fromEntries(['species','live','bloc','moves','ug','evo','xp','taste','boss'].map(name=>[name,require('./data/'+name+'.json')]));
PCC.validateCombat(D);PCJ.setData(D);
for(const [id,[stats]] of Object.entries(D.bloc.sp))assert.equal(D.species.statTotal[id],stats.reduce((x,y)=>x+y,0));
assert.throws(()=>PCC.validateCombat({...D,moves:null}));
assert.throws(()=>PCC.validateCombat({...D,moves:{...D.moves,learn:{...D.moves.learn,643:[]}}}));
const raw={dex:{},adv:{unlocked:83,chapter:1,badges:[],nodes:[]},travel:{to:[]},items:{'exp-candy-big':50,'rare-candy':22},
  mons:[643,644,646].map((id,i)=>({id,uid:'t'+i,shiny:true,rank:4,level:35+i,xp:0})),team:['t0']};
const snap=PCP.slim(structuredClone(raw)),job={k:'cur',theme:'flooded',start:150,uids:snap.mons.map(m=>m.u)};
const light={live:D.live,species:D.species},feed=PCC.smartCandyCache();
let last=feed(snap,light);
for(let i=0;i<100;i++){
  snap.mons[0].x=i;snap.money=i;snap.battles=i;
  const result=feed(snap,light);assert.equal(result,last);
  assert.deepEqual(result,PCC.candyPlan(snap,D));
}
for(const mutate of [()=>snap.mons[0].l=92,()=>snap.mons[0].x++,()=>snap.mons[1].fav=1,()=>snap.items['rare-candy']++,()=>snap.team.push('t1'),()=>snap.mons[0].r++,()=>snap.under={gems:{'fire:3':10}}]){
  mutate();const updated=feed(snap,light);assert.notEqual(updated,last);last=updated;
  assert.deepEqual(last,PCC.candyPlan(snap,D));
}
const key=s=>PCJ.keyOf(job,s,PCC.shinyCtx(s),'test');
const changed=structuredClone(snap);changed.mons[0].b=['blue-flare'];assert.notEqual(key(changed),key(snap));
assert.equal(PCP.ugDexLimit(snap.story),649);
changed.story.unlocked=100;changed.story.badges=['Maître Kalos'];assert.equal(PCP.ugDexLimit(changed.story),721);
assert.notEqual(PCP.ugRoster(snap).stamp(),PCP.ugRoster(changed).stamp());
assert.deepEqual(PCJ.run({...job,uids:['unknown']},snap,'test'),{none:1});
const sh=PCC.shinyCtx(snap);
function sim(ms){
  const floors=[],meta={};
  const avg=PCC.ugDepth('flooded',ms,sh,150,72,5,floors,meta);
  assert.equal(floors.length,72);assert.equal(meta.n,72);
  return {avg,meta,floors};
}
PCC.resetUgStats();const expected=sim(snap.mons);
assert.deepEqual(sim(snap.mons),expected);assert.equal(PCC.ugStats.hits,1);
sim([...snap.mons].reverse());assert.equal(PCC.ugStats.simulations,2);
sim(changed.mons);assert.equal(PCC.ugStats.simulations,3);
for(const [name,r] of Object.entries(D.species.regions)){
  const dex=Object.fromEntries(r.ids.map(i=>[i,{caught:1}]));
  const done=s=>PCP.wildRegionDone(r,PCP.wildRegistered(D.species,s));
  assert(!done(PCP.slim({dex})),name);
  for(let i=r.lo;i<=r.hi;i++)dex[i]={caught:0};
  assert(done(PCP.slim({dex})));assert(done(PCP.lockSnapshot({dex})));
  if(name==='johto'){delete dex[201];assert(!done(PCP.slim({dex})));
    // As of 0.6.251 Johto registration counts a letter, while the form stays distinct.
    dex[20101]={caught:1};assert(done(PCP.slim({dex})));assert(done(PCP.lockSnapshot({dex})))}
  if(name==='kalos'){delete dex[710];dex[71001]={caught:1};assert(done(PCP.slim({dex})))}
}
console.log('PASS: candy cache, regional dex, simulation order, full samples and input validation');
async function worker(){
  const reads=[];let result;
  global.fetch=async file=>{reads.push(file);return {ok:true,json:async()=>require('./'+file)}};
  const run=__pcpCreateSaveProcessor({PCP,PCC,postMessage:m=>result=m});
  const source={...raw,trainer:{since:1,id:'fixture'},wildN:50,stats:{battles:1}};
  let calls=0;const plan=PCC.candyPlan;
  PCC.candyPlan=(...args)=>{calls++;return plan(...args)};
  for(let i=0;i<50;i++){
    source.mons[0].xp=i;source.stats.battles++;
    await run({data:{type:'save',raw:JSON.stringify(source),active:true}});
    assert.equal(result.type,'result',result.message);assert.equal(result.lv.list.length,1);
    assert.equal(result.snapshot.mons[0].x,i);
  }
  assert.equal(calls,1);assert(!reads.includes('data/bloc.json'));
  console.log('PASS: 50 live XP updates, one candy allocation, no battle table');
}
worker().catch(error=>{console.error(error);process.exitCode=1});
