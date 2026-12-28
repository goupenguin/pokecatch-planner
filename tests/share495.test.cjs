'use strict';
const assert=require('node:assert/strict');
const {FakeEl,makeStorage,makeClock,createEnv,makeSnap,makeStubWorkerFactory,newCounters,DATA,DAY,TYPE}=require('./candy493.fixture.cjs');
const prior=['u2','u3','u4','u5','u6','u9'],info={candy:{day:DAY,type:TYPE}};
async function main(){
  const clock=makeClock(),store=makeStorage(),env=createEnv(store,clock),c=newCounters();
  const {makeWorker}=makeStubWorkerFactory(env,c);
  const s=makeSnap({eventTeams:{candy:prior}});
  const {PCP:P,PCGraduateView:V,PCInvestView:I}=env;
  const request=t=>I.request('candy',t,info);
  const idle=t=>V.precompute416(request(t),{plans:{},store,makeWorker,url:'data/',signal:new AbortController().signal,valid:()=>true,resume:{}});
  const check=(t,p)=>P.checkedTeam403(t,'candy',TYPE,null,p);
  const panel=()=>I.controller(makeWorker,'data/',i=>DATA.species.sp[i]?.n||'#'+i);
  assert.equal(await idle(s),true);
  const proof=store.data.pcpChecked403_candy;
  assert(check(s,proof));assert.notDeepEqual(proof.team,prior);
  const after=makeSnap({eventTeams:{candy:proof.team.slice()}});
  const base={...c};
  const match=!!check(after,proof);
  assert.notEqual(P.eventSignature(after,'candy'),P.eventSignature(s,'candy'),'manual seeds still distinct');
  store.resetStats();
  const view=panel(),host=new FakeEl('main');
  view.mount(host,'candy',after,info,{});
  await clock.advance(300);
  const extra={search:c.evtJobs-base.evtJobs,teams:c.candyPosts-base.candyPosts,trials:c.candyTrials-base.candyTrials};
  console.log('precomputed',base.evtJobs,base.candyPosts,base.candyTrials,'picker hit',match,'reopen',extra);
  assert(match);assert.deepEqual(extra,{search:0,teams:0,trials:0});
  // Since PLAN642 a first visible comparison also publishes its paid
  // choices for the daily queue. No replay or proof may be written again.
  const queue='pcpQueueProof642_'+P.ugOwner(after)+'_candy';
  assert.deepEqual({...store.stats.keySets},{[queue]:1});
  assert.equal(store.stats.sets,1);
  assert.equal(store.data[queue].day,DAY);
  assert.ok(store.data[queue].plans.length>0);
  store.resetStats();
  view.mount(host,'candy',after,info,{});await clock.advance(300);
  assert.equal(store.stats.sets,0);
  assert.deepEqual({search:c.evtJobs-base.evtJobs,teams:c.candyPosts-base.candyPosts,trials:c.candyTrials-base.candyTrials},extra);
  assert.equal(await idle(after),'hit');assert.equal(c.evtJobs,base.evtJobs);assert.equal(store.stats.sets,0);
  assert.equal(await idle(s),'hit');
  view.stop();
  const reversed={...after,eventTeams:{candy:proof.team.slice().reverse()}};
  const inPlace=structuredClone(s);
  assert(check(inPlace,proof));inPlace.eventTeams.candy.splice(0,6,...proof.team);assert(check(inPlace,proof));
  inPlace.eventTeams.candy.reverse();assert(!check(inPlace,proof));
  // The prediction assumes auto-switch on. Only the reminder follows the
  // real game setting, so both states share this same verified team.
  for(const autoSwitch of [true,false])assert(check({...after,autoSwitch},proof));
  for(const changed of [
    reversed,{...after,eventTeams:{candy:proof.team.slice(1)}},{...after,candy:{...s.candy,run:{}}},
    {...after,seed:{...s.seed,id:33}},{...after,lockOnly:true},{...after,candy:{...s.candy,runs:1}},
    {...after,program8:{...s.program8,mega:71501},elite:{71501:{}},eventTeams:{...after.eventTeams,'zone:71501':['u14']}},
    {...after,mons:after.mons.map((m,i)=>i?m:{...m,l:99})}
  ])assert(!check(changed,proof));
  assert(!check(after,{...proof,receipts:[]}));assert(!check(after,{...proof,key414:null}));
  assert(!check(after,{...proof,score:proof.score+1}));
  assert(!check(after,{...proof,team:proof.team.slice().reverse()}));
  const same=panel(),sameHost=new FakeEl('main');
  same.mount(sameHost,'candy',s,info,{});await clock.advance(200);
  same.mount(sameHost,'candy',after,info,{});await clock.advance(200);
  assert.equal(c.evtJobs,base.evtJobs);assert(!sameHost.querySelector('[data-refresh448]'));
  same.stop();
  const manual=panel(),manualHost=new FakeEl('main');
  manual.mount(manualHost,'candy',reversed,info,{});await clock.advance(300);
  assert(c.evtJobs>base.evtJobs,'manual ordering must be reconsidered');
  manual.stop();
  console.log('PASS original, saved recommendation, visible panel, manual reorder, stage, release, owner, trials and receipts');
}
main().catch(e=>{console.error(e.stack);process.exitCode=1});
