// Headless state-machine tests. Pass a path to a patched game.js to test before merging.
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
global.self=global;require('./core.js');
const src=fs.readFileSync(process.argv[2]||__dirname+'/game.js','utf8');
function section(start,end){
  const a=src.indexOf(start),b=src.indexOf(end,a+start.length);
  assert(a>=0&&b>a,start);
  return src.slice(a,b);
}
const weather=section('  const windows107=new Map();', '  window.__pcpStoneCondition=')+
  section('  let lastGuard;', '  async function runSpotTrip(')+
  'window.__pcpStoneCondition=stoneCondition;this.ended=()=>lastGuard.ended;';
const program=section('function wildDomGuard207','// Shared by foreground actions')+section('let pending105=', 'mapActions={idleTick:')+
  section('  function arStop(why,','  ar.addEventListener(\'click\'')+
  section('  function arCheckHandoff(', '  // ---- 0.4.22')+
  section('  async function arTick(){','    if(AR.trip&&AR.trip.key===AR.x?.tag)')+'}\n'+
  section('  window.__pcpStoneTravel105=', '  window.__pcpArMetrics=')+
  section('  const cnt=(S,g,sh)=>','  let QCACHE=[];')+
  'Object.assign(mapActions,{cancel:cancel105,home:home105,canYield:autoMayYield106,takeStone:takeStone106,routeFree:routeFree106});';
const noop=()=>{},off=()=>false,yes=()=>true;
const local=k=>({k,v:'m:'+k,x:{gems:[k],kind:'drop'},kind:'drop',ci:44});
function make(){
  const events={},moves=[],s={adv:{chapter:44},story:{chapter:44,unlocked:101},wildN:80,seed:{id:88},mega:{g:{},s:{}}};
  const c={pilot7:null,idleReceipt164:()=>null,PCFarm150:{home164:()=>({ci:101,until:c.now+60000,day:1,h:12})},s,now:100000,moves,events,choice:[local('stone')],AR:{tgt:'m:stone'},QCACHE:[],AUTO:{},arBusy:false,
    saveSnapshot:s,saveObject:s,saveSequence:1,saveApplied:1,PCP:{wildShinyEnemy:PCP.wildShinyEnemy,ugDate:()=>1,ugOwner:x=>x.seed.id,wildPhaseAt:()=> 'day'},
    window:{__pcpWX:{},__pcpMegaD:{},__pcpFarmNow:()=>({F:{ci:s.adv.chapter},LIVE:{routes105:{}}}),__pcpFarmLabel:k=>k},
    navigator:{onLine:true},document:{hidden:false,querySelector:q=>q==='#screen-adventure.active'},
    Date:{now:()=>c.now},onWin:(name,fn)=>events[name]=fn,tabOwner:{tick:yes},
    arReadSave:()=>s,parsedSave:()=>s,blockWhy:off,dead:off,wildFresh:yes,conflict103:off,
    pilotLive7:off,travelling:false,hunt:null,huntCache:{},huntBusy:false,wildNav:false,wildLock:null,wildLockQueue:{wishes:[]},
    pilotBusy7:false,pureAFK:false,paused:false,tgts:()=>c.choice,
    huntStop:(text,keep)=>{assert(keep);c.hunt=null},domNodeNow:()=>1,isShinyBattleNow:()=>!!s.rst?.battleShiny,
    arObsOn:noop,arIvOn:noop,arObsOff:noop,arIvOff:noop,arPaint:noop,arFastCheck:noop,disarmMap:noop,offerSave:noop,
    mapActions:{wait:async()=>{},yieldReset:noop},travelToChapter:async (id,valid)=>{if(valid())moves.push(id);return true}};
  c.mapActions.travel=c.travelToChapter;
  vm.runInNewContext(program,c);
  c.step=()=>{c.now+=5000;c.idleTick105()};
  return c;
}
async function run(){
  const w=make();w.arStart();w.AR.x.when='rain';w.AR.x.idx=[0];w.s.adv.nodes=[{name:'A'}];
  w.PCP.stoneCheck=()=>({});w.pcpLiveInfo=()=>({idx:[0]});w.PCP.stoneSky=()=>null;
  w.Date=Date;vm.runInNewContext(weather,w);
  assert(w.resetBlock(w.s));assert.equal(w.ended(),false,'unknown weather is not end of task');
  w.AR.epoch++;w.PCP.stoneSky=()=> 'sun';assert(w.resetBlock(w.s));assert(w.ended());
  w.AR.epoch++;w.PCP.stoneSky=()=> 'rain';assert.equal(w.resetBlock(w.s),'');assert(!w.ended());
  const c=make(),job={owner:'A',id:4,created:12};
  c.hunt=job;c.wildLockQueue.wishes=[job];assert(!c.autoMayYield106());
  c.wildLockQueue.wishes=[{...job,auto:true}];
  c.huntCache.hit={at:92};assert(!c.autoMayYield106());
  c.huntCache.hit.at=900;job.pending={};assert(!c.autoMayYield106());
  delete job.pending;c.arStart();assert(c.AR.on);assert(!c.hunt);assert.equal(c.wildLockQueue.wishes.length,1);
  c.window.__pcpPauseARForWildLock('预约临点');assert(!c.AR.on);assert(c.stoneBusy106());
  c.home105('闪光已捕获');c.wildLock={};c.wildLockRec={status:'near'};c.step();assert(!c.AR.on);
  c.wildLock=null;c.saveApplied=0;c.step();assert(c.stoneBusy106());
  c.saveApplied=1;c.pilotLive7=yes;c.step();assert(c.AR.on);assert.deepEqual(c.moves,[]);
  c.s.adv.chapter=52;c.s.adv.loops=[52];await c.arTick();assert(!c.AR.on);assert(c.stoneBusy106());
  c.s.adv.chapter=44;c.step();assert(c.AR.on);
  c.now+=100000;c.s.adv.chapter=52;await c.arTick();assert(!c.AR.on);assert(!c.stoneBusy106());
  for(const e of ['pagehide','pcp-pause','pcp-afk','visibilitychange','pointerdown']){
    const f=make();f.arStart();f.window.__pcpPauseARForWildLock('临点');assert(f.stoneBusy106());
    f.document.hidden=e==='visibilitychange';
    f.events[e]({detail:true,isTrusted:true,target:{closest:q=>q.includes(".mp-restart")}});f.document.hidden=false;
    f.step();assert(!f.stoneBusy106(),e);assert.deepEqual(f.moves,[]);
  }
  const d=make();d.home105('done','stone');d.choice=[];for(let i=0;i<11;i++)d.step();
  assert(!d.stoneBusy106());assert.deepEqual(d.moves,[]);
  const h=make();h.home105('done');h.s.rst={battleShiny:true};h.step();assert.deepEqual(h.moves,[]);
  h.s.rst={};h.step();h.step();assert.deepEqual(h.moves,[101]);
  const a=make();a.home105('done','stone');a.s.seed.id++;a.step();assert(!a.stoneBusy106());assert.deepEqual(a.moves,[]);
  const q=make();q.arStart();q.AR.tgt='q:stone';q.s.mega.g.stone=1;q.QCACHE=[{k:'next'}];
  q.advanceQueue=()=>({next:q.QCACHE[0]});q.choice=[{k:'next',kind:'drop',ci:31,v:'go:31:next'}];
  await q.arTick();q.step();assert.deepEqual(q.moves,[31]);assert(q.AR.moving);
  q.events.pagehide();assert(!q.stoneBusy106());await new Promise(r=>setImmediate(r));assert(!q.AR.on);
  const x=make();x.arStart();x.s.mega.g.stone=1;await x.arTick();x.step();assert.deepEqual(x.moves,[93]);
  const b=make();b.arStart();b.s.adv.zone={mch:'raid'};await b.arTick();
  assert(!b.AR.on&&b.stoneBusy106());b.home105('团战结束');b.step();assert(!b.AR.on);
  b.home105('团战结束');b.step();assert.deepEqual(b.moves,[]);
  delete b.s.adv.zone;b.step();assert(b.AR.on);assert.equal(b.AR.key105,'stone');
  b.window.__pcpPauseStone176(88);b.s.mega.g.stone=1;b.step();assert.deepEqual(b.moves,[93]);
  const m=make();m.arStart();m.window.__pcpPauseStone176(88);m.s.adv.chapter=51;
  m.choice=[{k:'stone',ci:44,kind:'drop',v:'go:44:stone'}];
  m.tgts=pin=>{assert.equal(pin.ci,44);assert.equal(pin.key,'stone');return m.choice};
  m.mapActions.travel=async(ci,valid)=>{assert(valid());m.moves.push(ci);m.s.adv.chapter=ci;m.choice=[local('stone')];return true};
  m.step();await new Promise(r=>setImmediate(r));assert(m.AR.on);assert.deepEqual(m.moves,[44]);
  m.s.mega.g.stone=1;await m.arTick();m.step();assert.deepEqual(m.moves,[44,93]);
  const late=make();late.choice=[{k:'stone',ci:44,kind:'drop',v:'go:44:stone'}];
  late.s.adv.chapter=51;late.AR.tgt='go:44:stone';
  late.mapActions.travel=async ci=>{late.s.adv.chapter=ci;late.saveSequence++;return true};
  let syncs=0;
  late.mapActions.wait=async hit=>{
    assert(!hit());late.saveApplied=late.saveSequence;late.choice=[];assert(!hit());
    late.choice=[local('stone')];assert(hit());syncs++;
  };
  late.arStart();await new Promise(r=>setImmediate(r));
  assert.equal(syncs,1);assert(late.AR.on);assert.equal(late.AR.key105,'stone');
  const z=make();z.arStart();z.window.__pcpPauseStone176(88);z.window.__pcpStopReset();z.step();assert.deepEqual(z.moves,[]);assert(!z.AR.on);
  console.log('PASS manual/automatic arbitration, encounter guard, resume, loop breaker, cancellation, cross-map queue and idle return');
}
run().catch(e=>{console.error(e);process.exitCode=1});
