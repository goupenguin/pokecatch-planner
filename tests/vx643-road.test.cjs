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
  const host=new FakeEl('main'),sent=[],held=[],created=[];
  const create=file=>{
    const w=makeWorker(file),post=w.postMessage.bind(w);
    created.push(w);
    if(file==='evtworker.js')w.postMessage=msg=>{
      sent.push(msg);
      if(hold==='road'&&msg.road441||hold==='start'&&!msg.road441)held.push(()=>post(msg));else post(msg);
    };
    if(file==='candy-worker.js'&&hold==='replay'&&sent.some(m=>m.road441)){
      w.postMessage=msg=>held.push(()=>post(msg));
    }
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
  return {mount,clock,controller,counts,sent,held,storage,baseline,created};
}
function released(f){
  assert.equal(f.counts.workers,f.counts.terminates,'all lanes released exactly once');
  assert(f.created.every(w=>w.dead));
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
  const before={...f.counts.byFile};
  toggle(road,true);await f.clock.advance(150);
  result(road);
  assert.equal(f.counts.byFile['evtworker.js']-before['evtworker.js'],1);
  if(kind==='candy')assert.equal(f.counts.byFile['candy-worker.js']-before['candy-worker.js'],1);
  released(f);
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
  released(f);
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
  released(f);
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
  released(f);
  f.controller.stop();
  console.log('PASS stalled worker still times out, no late result');
 }
 {
  const f=fixture('candy','replay'),box=f.mount();await f.clock.advance(300);
  const road=box.querySelector('[data-road441]');
  toggle(road,true);await f.clock.flush(160);
  assert.equal(f.held.length,1);
  const stale=f.held.shift(),old=f.created.slice();
  toggle(road,false);await f.clock.flush();released(f);
  toggle(road,true);await f.clock.flush(160);
  assert.equal(f.held.length,1);
  assert(f.created.length>old.length&&old.every(w=>w.dead));
  stale();await f.clock.flush();assert(!road.querySelector('[data-round441]'));
  for(let i=0;f.held.length&&i<120;i++){f.held.shift()();await f.clock.flush()}
  result(road);released(f);f.controller.stop();
  console.log('PASS close during replay discards old workers and reopens with a new set');
 }
 {
  const f=fixture('candy','road'),box=f.mount();await f.clock.advance(300);
  const road=box.querySelector('[data-road441]');
  toggle(road,true);await f.clock.flush();
  f.held.shift()();await f.clock.flush(200);
  assert.equal(f.held.length,1);
  const current=f.created.find(w=>!w.dead&&w.onmessage);
  current.onmessageerror();await f.clock.flush();
  assert.match(text(road),/重试/);released(f);
  f.held.shift()();await f.clock.flush();assert(!road.querySelector('[data-round441]'));
  f.controller.stop();
  console.log('PASS second-round worker error releases search and replay lanes');
 }
 {
  const fetched=[],messages=[];
  let offline=true;
  const ctx={
    importScripts(){},PCP:{ugDate:()=>DAY},PCC:{validateCombat(){},setData(){}},
    PCB:{set(){},setMoves(){}},PCF:{set(){}},
    PCGraduate:{candy:(job,tables)=>[job.snap.owner,tables.shortlist403.url,tables.moves.url]},
    fetch:async url=>{
      fetched.push(url);
      return {ok:!(offline&&url.endsWith('/taste.json')),json:async()=>({url})};
    },
    postMessage:m=>messages.push(m)
  };
  const vm=require('node:vm');
  vm.runInNewContext('this.self=this;'+require('node:fs').readFileSync('chrome/evtworker.js','utf8'),ctx);
  const send=(base,owner)=>ctx.onmessage({data:{t:'run',kind:'candy',day:DAY,graduate403:true,
    road441:{},base,snap:{mons:[],owner}}});
  await send('a/',1);assert.equal(messages.pop().t,'fail');assert.equal(fetched.length,9);
  offline=false;
  await send('a/',1);assert.deepEqual(messages.pop().res,[1,'a/shortlist403.json','a/moves.json']);
  assert.equal(fetched.length,14,'only retry the five additional inputs after an error');
  await send('a/',2);assert.deepEqual(messages.pop().res,[2,'a/shortlist403.json','a/moves.json']);
  assert.equal(fetched.length,14,'static tables only, no prior roster or results');
  await send('b/',3);assert.deepEqual(messages.pop().res,[3,'b/shortlist403.json','b/moves.json']);
  assert.equal(fetched.length,23,'refresh all nine inputs on base change');
  console.log('PASS road table reuse, failed fetch retry, fresh roster and asset base isolation');
 }
})().catch(err=>{console.error(err);process.exitCode=1});
