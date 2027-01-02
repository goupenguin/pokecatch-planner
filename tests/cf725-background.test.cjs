'use strict';
// Exercise verify314 itself with a fixed shortlist. Only the worker transport
// is simulated. Checkpoint keys, receipts, rankings and save guards are real.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const {makeSnap,createEnv,makeStorage,makeClock,DAY,TYPE}=require('./candy493.fixture.cjs');
const source=fs.readFileSync('chrome/bg.js','utf8');
const code=new vm.Script('let active314=null;'+source.slice(source.indexOf('function verify314('),source.indexOf('async function applyDeep314(')));
const snap=makeSnap(),ids=snap.eventTeams.candy;
const teams=[ids,ids.slice().reverse(),[...ids.slice(1),ids[0]]];
async function check(mode,n=12){
  const store=makeStorage(),clock=makeClock(),env=createEnv(store,clock),F=env.PCF,P=env.PCP;
  const completed=new Map(),jobs=new Set(),listeners=new Set();
  const signature=P.eventSignature(snap,'candy');
  const entry={at:100,res:{kind:'candy',pending314:true,type:TYPE,eventSignature:signature,team:ids,deep314:n===32}};
  const state=store.data;
  state.pcpSnap=snap;state.pcpEvtPlan={k:entry,['last|candy|'+TYPE]:{key:'k'}};
  const counts={workers:0,posts:0,trials:0,terminated:0,settled:0,reads:0};
  const trial=(i,k)=>{
    const floors=Array(k).fill(80+i*5);
    return {floors,receipts:floors.map(f=>F.predictRewards(f))};
  };
  for(const [i,team] of teams.entries()){
    const members=team.map(u=>snap.mons.find(m=>m.u===u));
    const cp=F.replay404(snap,members,DAY,TYPE,n);
    assert(cp);
    if(mode==='memory'){
      completed.set(JSON.stringify([signature,DAY,TYPE,team,n]),F.settle314(team,trial(i,n),n));
    }else if(mode!=='cold'){
      const size=mode==='long'?256:mode==='mixed'&&i===1?4:n;
      const row=state[cp.name]={key:cp.key,...trial(i,size)};
      if(mode==='corrupt'&&i===1)row.receipts[size-1]['rare-candy']=999;
      if(mode==='wrong'&&i===0)row.key='stale';
    }
  }
  const settle=F.settle314;
  F.settle314=(...a)=>{counts.settled++;return settle(...a)};
  F.shortlist314=()=>teams;
  F.graduation654=()=>({team:ids});
  let problem;
  Object.assign(env,{BG_WORKERS:jobs,BG_PAUSED:false,completed315:completed,calcData:async()=>{},
    endgameData874:async()=>require("../chrome/data/endgame565.json"),
    bgSwallow588:(tag,e)=>{problem=e||tag},
    fetch:async()=>({json:()=>({})}),B:{runtime:{getURL:()=>''},storage:{local:store,onChanged:{
      addListener:f=>listeners.add(f),removeListener:f=>listeners.delete(f)}}},
    P:async keys=>{
      if(keys.some(k=>k.startsWith('pcpCandyReplay404_'))){
        counts.reads++;
        if(mode==='cancel')for(const f of listeners)f({pcpSnap:{newValue:null}},'local');
      }
      return store.get(keys);
    },
    candyWorker412(){
      counts.workers++;
      if(mode==='no-port')throw Error('No active replay tab');
      return {terminate(){counts.terminated++},postMessage({experiment:q}){
        const i=teams.findIndex(t=>F.same654(t,q.team));
        assert(i>=0);counts.posts++;counts.trials+=n-(q.prefix404?.floors.length||0);
        queueMicrotask(()=>this.onmessage({data:trial(i,n)}));
      }};
    }
  });
  code.runInContext(env);
  env.verify314('k',entry,snap,1);
  await clock.flush(5);
  assert.equal(jobs.size+listeners.size+clock.count(),0);
  assert.equal(counts.reads,['memory'].includes(mode)?0:1);
  assert.equal(counts.terminated,counts.workers-Number(!!problem&&mode==='no-port'));
  const result=state.pcpEvtPlan.k.res;
  if(mode==='cancel'){
    assert.equal(store.stats.sets,0);assert.equal(counts.workers,0);return;
  }
  console.log(mode,n,JSON.stringify({...counts,progress:store.stats.keySets.pcpCandyProgress||0}));
  assert.ifError(problem);
  assert.equal(store.stats.keySets.pcpEvtPlan,1);
  assert.deepEqual(result.team,teams[2]);assert.equal(result.trials314,n);
  assert.deepEqual(result.rows314.map(r=>r.floors),[2,1,0].map(i=>trial(i,n).floors));
  assert.deepEqual(P.ugDate(),DAY);
  assert.deepEqual(F.daily654(snap,TYPE,state.pcpEvtPlan,null).team,teams[2]);
  const runs=mode==='cold'?3*n:mode==='mixed'?n-4:['corrupt','wrong'].includes(mode)?n:0;
  assert.equal(counts.trials,runs);
  assert.equal(counts.workers,Number(runs>0));
  if(mode==='disk')assert.equal(counts.settled,teams.length);
  if(!runs)assert.equal(store.stats.sets,1);
}
(async()=>{
  for(const n of [12,32])for(const mode of ['cold','mixed','corrupt','wrong','cancel','disk','long','memory','no-port'])await check(mode,n);
  console.log('PASS CF725 cached and partial batches, missing port, ordered results, receipt validation and cancellation');
})().catch(e=>{console.error(e);process.exitCode=1});
