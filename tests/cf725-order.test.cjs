'use strict';
const assert=require('node:assert/strict');
const {makeSnap,makeClock,makeStorage,createEnv,makeStubWorkerFactory,newCounters,TYPE,DAY}=require('./candy493.fixture.cjs');
const clock=makeClock(),store=makeStorage(),env=createEnv(store,clock),snap=makeSnap();
const {PCF:F,PCP:P,PCGraduateView:V,PCInvestView:I}=env;
const proof='pcpChecked403_candy',slot='pcpGraduate403_candy',c=newCounters();
const worker=makeStubWorkerFactory(env,c),late=makeStubWorkerFactory(env,c,{asyncEvt:true});
const job=()=>I.request('candy',snap,{candy:{day:DAY,type:TYPE}});
const idle=(deep=false,src=worker)=>V[deep?'precomputeDeep679':'precompute416'](job(),{
  plans:{},store,makeWorker:src.makeWorker,url:'data/',signal:new AbortController().signal,valid:()=>true,resume:{}
});
function rival(score,n){
  const team=snap.eventTeams.candy,mons=team.map(u=>snap.mons.find(m=>m.u===u));
  const p={...store.data[proof],n,team,score,lo:score,hi:score,key414:F.replay404(snap,mons,DAY,TYPE,n).key,
    floors:Array(n).fill(score),receipts:Array.from({length:n},()=>F.predictRewards(score))};
  assert(P.checkedTeam403(snap,'candy',TYPE,null,p));
  return p;
}
(async()=>{
  const pending=idle(false,late);
  await clock.flush(4);
  assert.equal(late.pendingEvt.length,1);
  assert.equal(await idle(true),true);
  const high=structuredClone(store.data[proof]),card=structuredClone(store.data[slot]);
  assert.equal(high.n,32);assert.equal(card.exact.n,32);
  const count=c.candyTrials;
  late.pendingEvt.shift()();await pending;
  console.log('late 12 after 32, proof and card',store.data[proof].n,store.data[slot].exact.n,'extra runs',c.candyTrials-count);
  assert.deepEqual(store.data[proof],high);
  assert.deepEqual(store.data[slot],card,'late light pass replaced the deep card');
  for(const deep of [false,true]){
    for(const [score,n,keep] of [[80,32,false],[100,12,false],[110,32,true],[80,256,true]]){
      const other=rival(score,n);
      store.data[proof]=other;store.resetStats();
      const before={...c};
      assert.equal(await idle(deep),'hit');
      const picked=store.data[proof];
      assert.deepEqual(picked.team,keep?other.team:high.team);
      assert.equal(picked.n,keep?n:high.n);
      assert.equal(store.stats.keySets[proof]||0,keep?0:1);
      assert.equal(store.stats.keySets[slot]||0,0);
      assert.equal(c.candyTrials,before.candyTrials);assert.equal(c.workers,before.workers);
      assert.equal(await idle(deep),'hit');assert.equal(store.stats.keySets[proof]||0,keep?0:1);
    }
  }
  console.log('PASS CF725 delayed idle, stronger card, stronger proof, equal, shallow and deep hits');
})().catch(e=>{console.error(e.stack);process.exitCode=1});
