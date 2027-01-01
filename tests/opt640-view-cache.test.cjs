'use strict';
// The foreground investment cache must distinguish old and 0.6.40 rules even
// when the roster and event counters are unchanged.
const assert=require('node:assert/strict');
const {FakeEl,makeStorage,makeClock,createEnv,makeSnap,makeStubWorkerFactory,newCounters,DAY,TYPE}=require('./candy493.fixture.cjs');
(async()=>{
  const storage=makeStorage(),clock=makeClock(),env=createEnv(storage,clock),c=newCounters();
  const {makeWorker}=makeStubWorkerFactory(env,c);
  const view=env.PCInvestView.controller(makeWorker,'data/',id=>String(id));
  const host=new FakeEl('div'),anchor=new FakeEl('div');host.append(anchor);
  const info={candy:{day:DAY,type:TYPE}};
  const legacy=makeSnap({client640:false});
  view.mount(host,'candy',legacy,info,{},null,anchor);
  const fold=host.children.find(x=>x.dataset.pcp==='training-fold');fold.open=true;fold.ontoggle({currentTarget:fold});
  await clock.advance(350);
  const first=c.candyPosts;
  assert(first>0);
  const modern=makeSnap({client640:true});
  view.mount(host,'candy',modern,info,{},null,anchor);
  await clock.advance(350);
  assert(c.candyPosts>first,'client switch must start a fresh foreground calculation');
  const second=c.candyPosts;
  view.mount(host,'candy',makeSnap({client640:true,money:1}),info,{},null,anchor);
  await clock.advance(350);
  assert.equal(c.candyPosts,second,'unchanged roster and rules reuse the same card');
  view.mount(host,'candy',makeSnap({client640:true,god736:{bonus:1}}),info,{},null,anchor);
  await clock.advance(350);
  assert(c.candyPosts>second,'a changed battle bonus must refresh the comparison');
  console.log('PASS view140 cache isolation across legacy and 0.6.40 clients');
})().catch(e=>{console.error(e.stack||e);process.exitCode=1});
