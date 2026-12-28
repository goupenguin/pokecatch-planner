'use strict';
const assert=require('node:assert/strict');
const {FakeEl,makeStorage,makeClock,createEnv,makeSnap,makeStubWorkerFactory,newCounters,DATA,DAY,TYPE}=require('./candy493.fixture.cjs');
const text=node=>[node.textContent,...node.children.map(text)].join(' ');
const toggle=(node,open)=>{
  node.open=open;
  for(const fn of node._listeners.get('toggle:0')||[])fn({currentTarget:node});
};
function fixture(kind='candy',hold=false){
  const clock=makeClock(),storage=makeStorage(),env=createEnv(storage,clock),counts=newCounters();
  const {makeWorker}=makeStubWorkerFactory(env,counts);
  const host=new FakeEl('main'),sent=[],held=[];
  const create=file=>{
    const w=makeWorker(file),post=w.postMessage.bind(w);
    if(file==='evtworker.js')w.postMessage=msg=>{
      sent.push(msg);
      if(hold==='road'&&msg.road441||hold==='start'&&!msg.road441)held.push(()=>post(msg));else post(msg);
    };
    return w;
  };
  const controller=env.PCInvestView.controller(create,'data/',i=>DATA.species.sp[i]?.n||'#'+i);
  const baseline=makeSnap({autoSwitch:false});
  const info={candy:{day:DAY,type:TYPE},bloc:{day:DAY,boss:71,taste:'all'}};
  if(kind==='bloc'){
    baseline.mons.push({u:'u15',i:38601,l:84,r:3,s:1,w:'box',taste:null,b:[]});
    baseline.bloc={played:DAY,runs:0,run:null,last:null};
    baseline.eventTeams.bloc=baseline.mons.slice(0,10).map(x=>x.u);
    baseline.program8.bloc={boss:71,taste:'all'};
  }
  function mount(bench=18,main=100,overrides={}){
    const snap={...baseline,mons:baseline.mons.map(m=>m.u==='u13'?{...m,l:bench}:m.u==='u2'?{...m,l:main}:m),
      readAt:clock.now(),savedAt435:clock.now(),...overrides};
    controller.mount(host,kind,snap,info,{});
    return host.children.find(x=>x.dataset.pcp==='training140');
  }
  return {mount,clock,controller,counts,sent,held,storage,baseline};
}
function result(node){
  const message=text(node);
  assert.doesNotMatch(message,/重试|队伍有变化|已停止|正在算|正在筛选|等当前计算/,message.slice(-190));
  assert.match(message,/第 1 轮|这批组合没有多拿奖励|暂时没有可上场的培养对象/);
  return message;
}
(async()=>{
 for(const kind of ['candy','bloc']){
  const f=fixture(kind),box=f.mount();await f.clock.advance(300);
  assert.equal(box.dataset.stage440,'done');
  const road=box.querySelector('[data-road441]'),flashes=box._flashes;
  assert(road);
  f.mount(19);
  assert(box.querySelector('[data-reserve493]'));
  toggle(road,true);await f.clock.advance(150);
  result(road);
  assert(f.sent.some(msg=>msg.road441),'real joint search dispatched');
  assert.equal(f.sent.filter(msg=>!msg.road441).length,1,'no restart of the main comparison');
  assert.equal(box._flashes,flashes);
  const jobs=f.counts.evtJobs,posts=f.counts.candyPosts;
  toggle(road,false);f.mount(20);toggle(road,true);await f.clock.advance(150);
  result(road);assert.equal(f.counts.evtJobs,jobs);assert.equal(f.counts.candyPosts,posts);
  f.mount(20,99);assert(box.querySelector('[data-refresh448]'),'a changed starter still freezes this result');
  f.controller.stop();
  console.log('PASS',kind,'reserve before opening, cached reopen, real lineup guard',jobs,posts);
 }
 {
  const f=fixture('candy','road'),box=f.mount();await f.clock.advance(300);
  const road=box.querySelector('[data-road441]');
  toggle(road,true);await f.clock.flush();assert.equal(f.held.length,1);
  const flashes=box._flashes;
  f.mount(19);await f.clock.advance(11000);
  assert(box.querySelector('[data-reserve493]'));assert(!box.querySelector('[data-refresh448]'));
  for(let i=0;f.held.length&&i<4;i++){
    f.held.shift()();await f.clock.flush(200);
    if(f.held.length){f.mount(20);await f.clock.advance(11000)}
  }
  result(road);
  assert.equal(box._flashes,flashes);
  assert(f.sent.filter(x=>x.road441).every(x=>x.snap.mons.find(m=>m.u==='u13').l===18),'single coherent roster');
  assert(f.sent.filter(x=>x.road441).length>=2,'progress across multiple rounds');
  assert(f.clock.now()-f.baseline.readAt>19500);
  f.controller.stop();
  console.log('PASS level-up during search, no interrupted rounds or mixed rosters');
 }
 {
  const f=fixture('candy','road'),box=f.mount();await f.clock.advance(300);
  const road=box.querySelector('[data-road441]');
  toggle(road,true);await f.clock.flush();
  f.mount(19,99);await f.clock.flush();
  f.held.shift()();await f.clock.flush();
  assert(box.querySelector('[data-refresh448]'));
  assert(!road.querySelector('[data-round441]'));
  assert.doesNotMatch(text(road),/重试/);
  f.controller.stop();
  console.log('PASS real starter changed in flight, stale reply discarded');
 }
 {
  const f=fixture('candy','start'),box=f.mount();await f.clock.advance(300);
  f.mount(18,99);f.held.shift()();await f.clock.advance(300);
  assert(box.querySelector('[data-refresh448]'),'show the refresh action if the lineup changed during the initial comparison');
  assert(!f.storage.data.pcpChecked403_candy);
  f.controller.stop();
  console.log('PASS starter changed before first results, no stale proof');
 }
 {
  const f=fixture('candy','road'),box=f.mount();await f.clock.advance(300);
  const road=box.querySelector('[data-road441]');
  toggle(road,true);await f.clock.advance(19600);
  assert.match(text(road),/重试/);assert(!road.querySelector('[data-round441]'));
  f.held.shift()();await f.clock.flush();assert(!road.querySelector('[data-round441]'));
  f.controller.stop();
  console.log('PASS stalled worker still times out, no late result');
 }
})().catch(err=>{console.error(err);process.exitCode=1});
