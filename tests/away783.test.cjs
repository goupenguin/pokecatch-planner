'use strict';
// Offline synthetic reproduction & regression suite for AWAY783:
// multi-tab ownership loss, background offline->reconnect, cross-device conflict,
// same-tab cloud save replacement, and wasted recomputation counts.
// Never touches network, real accounts, or writes gachamon-save-v1.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const ROOT=path.resolve(__dirname,'..');
const read=rel=>fs.readFileSync(path.join(ROOT,rel),'utf8').replace(/\r\n/g,'\n');
const reportOnly=process.argv.includes('--report');

function slice(src,start,end,includeEnd=false){
  const i=src.indexOf(start);
  assert(i>=0,'missing start: '+start);
  const j=src.indexOf(end,i+start.length);
  assert(j>i,'missing end: '+end);
  return src.slice(i,includeEnd?j+end.length:j);
}

function testActionOwnerPeer(){
  let parses=0,now=10000,value=null,checks=[];
  const store={getItem:()=>value,setItem:(_,v)=>{value=v},removeItem:()=>{value=null}};
  const scope={PCP:{},JSON:{stringify:JSON.stringify,parse:x=>{parses++;return JSON.parse(x)}}};
  vm.runInNewContext(read('chrome/game-control.js'),scope);
  const {createOwner}=scope.PCP.gameControl;
  const a=createOwner({id:'tab-a',hidden:()=>false,paused:()=>false,dead:()=>false,busy:()=>false,
    notify(){},store:()=>store,now:()=>now,defer:fn=>checks.push(fn)});
  let hiddenB=true;
  const b=createOwner({id:'tab-b',hidden:()=>hiddenB,paused:()=>false,dead:()=>false,busy:()=>false,
    notify(){},store:()=>store,now:()=>now,defer:fn=>checks.push(fn)});
  a.tick();for(const fn of checks.splice(0))fn();
  assert(a.tick(),'tab A owns lease');
  const hasOther=typeof b.other==='function';
  if(!hasOther)return {ok:false,reason:'actionOwner missing other() peer check for hidden tabs',parses:0};
  const hiddenBlocked=b.blocked;
  const peerWhileA=b.other();
  const baseParses=parses;
  for(let i=0;i<500;i++)assert.equal(b.other(),true);
  const extraParses=parses-baseParses;
  a.leave();
  const peerAfterLeave=b.other();
  for(const end of [now-1,now,now+15001,'20000',null]){
    value=JSON.stringify({id:'peer',end});
    assert.equal(b.other(),false,'ignore invalid or expired lease');
  }
  value=JSON.stringify({id:'peer',end:now+15000});
  assert.equal(b.other(),true);
  value='{';
  assert.equal(b.other(),true,'defer work while storage is unreadable');
  value=null;assert.equal(b.other(),false);
  store.getItem=()=>{throw Error('unavailable')};
  assert.equal(b.other(),true);
  const ok=!hiddenBlocked&&peerWhileA===true&&extraParses===0&&peerAfterLeave===false;
  return {ok,hiddenBlocked,peerWhileA,extraParses,peerAfterLeave};
}

function testLeaseEvents(gameSrc){
  let onStorage,reads=0,claims=0,pauses=0,unavailable=false;
  const store={};
  const ctx={onWin:(type,fn)=>{assert.equal(type,'storage');onStorage=fn},paused:false,
    setPaused:()=>pauses++,tabOwner:{key:'pcp.actions.1',changed:()=>claims++},swallow588(){}};
  Object.defineProperty(ctx,'localStorage',{get(){reads++;if(unavailable)throw Error('blocked');return store}});
  vm.runInNewContext(slice(gameSrc,"onWin('storage',e=>{","onGlobal588(window,'pcp-owner'"),ctx);
  onStorage({key:'gachamon-save-v1',storageArea:store});
  assert.equal(reads,0,'unrelated save changes should not access storage');
  onStorage({key:'pcp.actions.1',storageArea:{}});
  assert.equal(claims,0,'session storage must not renew a lease');
  onStorage({key:'pcp.actions.1',storageArea:store});
  onStorage({key:null,storageArea:store});
  onStorage({key:'pcpPaused',newValue:'1',storageArea:store});
  unavailable=true;
  onStorage({key:'pcp.actions.1',storageArea:store});
  assert.equal(claims,2);assert.equal(pauses,1);
}

function testLegacyAwayChainRemoved(){
  return !fs.existsSync(path.join(ROOT,'chrome','away310.js'));
}

function testOnlineOrderAndNonOwner(gameSrc,coreSrc){
  const pcpCtx={Date,Math,Number,String,Array,Object,Set,Map,JSON,Intl,RegExp,Error,
    localStorage:{getItem:()=>null},navigator:{userAgent:'Synth/1'}};
  pcpCtx.globalThis=pcpCtx.self=pcpCtx.window=pcpCtx;
  vm.runInNewContext(coreSrc,pcpCtx);
  const PCP=pcpCtx.PCP;

  const makeBus=()=>{
    const wCap=new Map(),wBub=new Map(),dCap=new Map(),dBub=new Map();
    const add=(m,t,f)=>{if(!m.has(t))m.set(t,new Set());m.get(t).add(f)};
    const del=(m,t,f)=>m.get(t)?.delete(f);
    const fire=(m,e)=>{for(const f of [...(m.get(e.type)||[])])f(e)};
    const doc={hidden:false,documentElement:{hasAttribute:()=>false},querySelector:()=>null,
      addEventListener:(t,f,o)=>add(o===true||o?.capture?dCap:dBub,t,f),
      removeEventListener:(t,f,o)=>del(o===true||o?.capture?dCap:dBub,t,f),
      dispatchEvent:e=>{const ev=typeof e==='string'?{type:e}:e;fire(wCap,ev);fire(dCap,ev);fire(dBub,ev);fire(wBub,ev)}};
    const win={document:doc,
      addEventListener:(t,f,o)=>add(o===true||o?.capture?wCap:wBub,t,f),
      removeEventListener:(t,f,o)=>del(o===true||o?.capture?wCap:wBub,t,f),
      dispatchEvent:e=>{const ev=typeof e==='string'?{type:e}:e;fire(wCap,ev);fire(wBub,ev)}};
    return {win,doc};
  };

  // Part 1: Background offline across hour boundary -> online reconnect:
  // recheck220 must NOT run tickPilot on stale snapshot before routeSession108.wake('online') forces refresh.
  const bus=makeBus();
  let now=Date.parse('2026-12-30T10:15:00+08:00');
  const saveObj={trainer:{id:11,since:22},updatedAt:now,money:100,wildN:10,stats:{battles:5,wins:5},
    adv:{unlocked:101,chapter:1,node:0,speed:1,nodes:[{name:'Route 1',type:'wild'}]},team:['u0'],
    items:{},mons:[{uid:'u0',id:25,level:50,rank:1,xp:100}],dex:{},mega:{g:{},s:{},n:{},q:{},r:{},dry:{}}};
  let raw=JSON.stringify(saveObj);
  let workerPosts=0,stalePilotTicks=0,freshPilotTicks=0,autoFinish=false,pending=[];
  const visHub=slice(gameSrc,'const onWin=','// One visible tab drives');
  const saveSlice=slice(gameSrc,'let saveWorker=null','function snapshot20(');
  const recheckSlice=slice(gameSrc,'function recheck220(fromVis=false){','\nfunction pilotLive7(){');
  const routeSlice=slice(gameSrc,'function routeSession108(){','\n// One small numeric receipt');
  const fastSlice=slice(gameSrc,'function wildFresh(){','\nfunction readRawWildLive(){');
  const vis1959=slice(gameSrc,"document.addEventListener('visibilitychange',()=>{\n  syncWatch();",'\nsyncWatch();');
  const fakeWorker={
    onmessage:null,terminate(){},
    postMessage(job){
      workerPosts++;
      const finish=()=>{
        const s=JSON.parse(job.raw),snap=PCP.slim(s,{pageHour221:job.pageHour221});
        snap.readAt=now;
        this.onmessage?.({data:{type:'result',id:job.id,why:job.why,save:{adv:s.adv,trainer:s.trainer,stats:s.stats,buffs:s.buffs},
          snapshot:snap,signature:'sig'+job.id,calcSignature:'csig'+job.id}});
      };
      if(autoFinish)finish();else pending.push(finish);
    }
  };
  let blockedTab=false,conflict=false;
  const ctx={
    Date:class extends Date{constructor(...a){super(...(a.length?a:[now]))}static now(){return now}},
    Math,Number,String,Array,Object,Set,Map,JSON,Promise,Infinity,Error,console:{warn(){},error(){},log(){}},
    Event:function(t){this.type=t},CustomEvent:function(t,o){this.type=t;this.detail=o?.detail},
    window:bus.win,document:bus.doc,navigator:{onLine:true,userAgent:'Synth/1'},
    localStorage:{getItem:k=>k==='gachamon-save-v1'?raw:null},
    sessionStorage:{getItem:()=>null,setItem(){}},
    setTimeout:()=>1,clearTimeout(){},cleanup588(){return()=>{}},
    browser:{storage:{local:{set(){}}},runtime:{getURL:x=>x}},
    PCP,dead:()=>false,paused:false,pureAFK:false,economy110:false,deepIdleActive583:false,panelActive:false,
    queueReady:true,conflict103:()=>conflict,
    tabOwner:{tick:()=>!blockedTab,get blocked(){return blockedTab}},
    AUTO:{who:'',serial:0,until:0},pending105:null,wildLock:null,wildLockRec:null,wildFastTimer:0,
    hunt:null,roamJob222:null,wlLastTickSig:'',wlHandoffSig:'',
    pilot7:{on:true,owner:PCP.ugOwner({seed:saveObj.trainer})},pilotBusy7:false,pilotLast7:0,
    pilotReady7:()=>ctx.wildFresh(),
    tickPilot(){
      const st=ctx.getState();
      if(st.saveSnapshot?.readAt<now-1800000)stalePilotTicks++;
      else freshPilotTicks++;
    },
    watchPeriod:1000,syncWatch(){},startScheduler(){},stopScheduler(){},cancelRoute106(){},home105(){},
    automation212:{start:()=>1,stop(){}},wildLockTick(){},idleQueue416:{changed(){}},control20:{note(){}},
    createPCPWorker:()=>({then(f){f(fakeWorker);return{catch(){}}}}),
    swallow588(){},eggSource422:x=>x,undergroundSnap106:x=>x,reserve429:0,feedBusy576:false,
    traceRequest499:false,boxRevision522:0,deferredSaveReady680:false,program8:()=>({day:PCP.ugDate(now)}),
    nightStats:null,deferredWatch200:false
  };
  ctx.globalThis=ctx;
  vm.runInNewContext([visHub,saveSlice,fastSlice,vis1959,recheckSlice,routeSlice,
    'this.offerSave=offerSave;this.wildFresh=wildFresh;this.getState=()=>({saveSnapshot,saveApplied,saveSequence,saveBusy});'].join('\n'),ctx);
  autoFinish=true;ctx.offerSave('startup',false);autoFinish=false;
  assert.equal(ctx.getState().saveApplied,ctx.getState().saveSequence);
  // Go offline, advance 2 hours (weather/daytime rollover), reconnect online
  ctx.navigator.onLine=false;bus.win.dispatchEvent('offline');
  now+=2*3600000;
  ctx.navigator.onLine=true;bus.win.dispatchEvent('online');
  const staleTicksOnOnline=stalePilotTicks;
  const pendingOnResume=pending.length;
  while(pending.length)pending.shift()();
  bus.win.dispatchEvent('pcp-save-ready');
  const freshOnResume=freshPilotTicks;
  // A delayed completion cannot resume a different pilot, a tab that yielded
  // the lease, or a page that has already gone offline again.
  for(const change of ['replace','yield','offline','conflict']){
    ctx.navigator.onLine=false;bus.win.dispatchEvent('offline');now+=3600000;
    ctx.navigator.onLine=true;bus.win.dispatchEvent('online');
    assert.equal(pending.length,1,'expected pending read for '+change);
    if(change==='replace')ctx.pilot7={...ctx.pilot7};
    if(change==='yield')blockedTab=true;
    if(change==='conflict')conflict=true;
    if(change==='offline'){ctx.navigator.onLine=false;bus.win.dispatchEvent('offline')}
    while(pending.length)pending.shift()();
    blockedTab=conflict=false;ctx.navigator.onLine=true;
    bus.win.dispatchEvent('pcp-save-ready');
    assert.equal(freshPilotTicks,freshOnResume,'stale reconnect resumed after '+change);
  }
  // Part 2: Non-owner tab (tabOwner.blocked=true) receiving online/visibilitychange/pageshow
  blockedTab=true;
  const beforeNonOwner=workerPosts;
  now+=2*3600000; // cross-hour while non-owner
  bus.win.dispatchEvent('online');
  bus.doc.hidden=true;bus.doc.dispatchEvent('visibilitychange');
  bus.doc.hidden=false;bus.doc.dispatchEvent('visibilitychange');
  bus.win.dispatchEvent({type:'pageshow',persisted:true});
  const nonOwnerPosts=workerPosts-beforeNonOwner;
  while(pending.length)pending.shift()();
  // Part 3: Conflict modal open with changed save during visibilitychange -> visible
  blockedTab=false;conflict=true;
  raw=JSON.stringify({...saveObj,wildN:11});
  const beforeConflict=workerPosts;
  bus.doc.hidden=true;bus.doc.dispatchEvent('visibilitychange');
  bus.doc.hidden=false;bus.doc.dispatchEvent('visibilitychange');
  const conflictVisPosts=workerPosts-beforeConflict;
  return {staleTicksOnOnline,freshPilotTicks,nonOwnerPosts,conflictVisPosts,pendingOnResume,freshOnResume};
}

function testWatchTickAndRunReady200(gameSrc){
  const code=slice(gameSrc,'let deferredWatch200=false;','onGlobal588(window,\'pcp-afk\',syncWatch);');
  let rawReads=0,offerCalls=0,driverCalls=0,backups=0;
  let blocked=true,conflict=false,raw='save-0',saveRaw='save-0',saveApplied=1,saveSequence=1;
  const ctx={
    Date:{now:()=>1000000},Math,Object,Infinity,localStorage:{getItem:()=>null},
    paused:false,pureAFK:false,panelActive:false,feedBusy576:false,watchPeriod:1000,afkCheck:2000000,
    AUTO:{who:'',serial:0,until:0},saveSnapshot:{seed:{id:1,since:2}},saveObject:{adv:{}},
    saveBusy:false,saveHour:Math.floor(1000000/3600000),saveBuffUntil:Infinity,
    window:{
      __pcpWildLockPulse(){driverCalls++},
      __pcpFlow108:{pulse(){driverCalls++}},
      __pcpWildLockOn:()=>false
    },
    document:{hidden:false},navigator:{onLine:true},
    dead:()=>false,conflict103:()=>conflict,saving110:()=>false,
    tabOwner:{tick:()=>!blocked,get blocked(){return blocked}},
    syncWatch(){},smooth74:{tick(){}},checkGameUpdate(){},sampleNight(){},tickClockAFK(){},
    backupTick(){backups++},stopWildFastTimer(){},invalidateSave(){},boundary200(){},
    qs588:()=>null,worldCache736(){},tickPilot(){driverCalls++},mapActions:{idleTick(){driverCalls++}},
    snapshot20:()=>ctx.saveSnapshot,
    rawSave(){rawReads++;return raw},
    offerSave(_w,_f,r){offerCalls++;saveRaw=r;ctx.saveRaw=r;return true},
    get saveRaw(){return saveRaw},set saveRaw(v){saveRaw=v},
    get saveApplied(){return saveApplied},set saveApplied(v){saveApplied=v},
    get saveSequence(){return saveSequence},set saveSequence(v){saveSequence=v},
  };
  let ownerChanged;
  ctx.onWin=(name,fn)=>{if(name==='pcp-owner')ownerChanged=fn};
  ctx.window.__pcpFlow108.wake=()=>{};
  const ownerHandler=slice(gameSrc,"onWin('pcp-owner',e=>{","// An acknowledgement or a native dialog");
  vm.runInNewContext(code+';this.watchTick=watchTick;this.runReady200=runReady200;'+ownerHandler,ctx);
  // 20 save updates from Tab A while Tab B is non-owner (panel closed, initial snapshot present)
  for(let i=1;i<=20;i++){
    raw='save-'+i;
    ctx.watchTick();
    ctx.runReady200();
  }
  const nonOwner={rawReads,offerCalls,driverCalls,backups};
  // Repeated missed watches coalesce. A UI refresh and a lost grant may
  // neither read the save nor spend the pending watch.
  ownerChanged({});ownerChanged({detail:false});
  assert.deepEqual({rawReads,offerCalls,driverCalls,backups},nonOwner);
  blocked=false;
  ownerChanged({detail:true});ownerChanged({detail:true});
  const caughtUp={rawReads,offerCalls,driverCalls,backups,saveRaw};
  // 10 ticks while owner, but cross-device conflict modal is open
  blocked=false;conflict=true;
  rawReads=offerCalls=driverCalls=0;
  for(let i=21;i<=30;i++){
    raw='save-'+i;
    ctx.watchTick();
    ctx.runReady200();
  }
  const duringConflict={rawReads,offerCalls,driverCalls};
  return {nonOwner,duringConflict,caughtUp};
}

async function testIdleQueueMultiTab(gameSrc,coreSrc,idleSrc,remSrc){
  const i=gameSrc.indexOf('  if(globalThis.PCPIdle416&&');
  const j=gameSrc.indexOf('\n})();',i);
  const min=60000,flush=()=>new Promise(r=>setImmediate(r));
  async function runIdleCase(initPeer,initApplied,initSeq){
    let t=Date.parse('2026-12-30T23:10:00+08:00'),seq=0,peerActive=initPeer,applied=initApplied,sequence=initSeq;
    const pending=new Map(),runs=[],events={};
    const dom={addEventListener:(k,f)=>{events[k]=f},removeEventListener:k=>{delete events[k]}};
    const ctx=vm.createContext({AbortController,Intl,Date:class extends Date{static now(){return t}},
      setTimeout(fn,ms){pending.set(++seq,{fn,at:t+ms});return seq},clearTimeout:id=>pending.delete(id),
      ...dom,__pcpOnCh:()=>{},document:{...dom,hidden:true,documentElement:{dataset:{}},querySelector:()=>null},
      B:{runtime:{getURL:x=>x},storage:{local:{set(){}}}},
      PLAN:{},CompressionStream,DecompressionStream,PCF:{TYPES:['fire']},readToday689(){},
      smooth74:{limited:()=>false,noPrecompute:()=>false},loadDataOnce:async()=>({bosses:{}}),
      PCInvestView:{request:(kind,s)=>({kind,id:s.seed.id})},
      PCGraduateView:{signature:j=>j.kind+'|'+j.id,precompute416:j=>{runs.push(j.kind);return true},
        nightItem689:s=>({key:'next'+s.seed.id,jobs:{bloc:true},reset:ctx.PCP.resetAt479(t)}),
        warmNight689:item=>{runs.push(item.key);return true}},
      readBattery220:()=>({level:.9,charging:true,addEventListener(){},removeEventListener(){}}),
      pendingBattery489:false,dayL:()=>ctx.PCP.ugDate(),program8:()=>0,DAY:null,
      dead:()=>false,paused:false,saving110:()=>false,
      tabOwner:{blocked:false,other:()=>peerActive},
      get saveApplied(){return applied},get saveSequence(){return sequence},
      panelActive:false,towerBusy:false,roamBusy222:false,wildFastTimer:0,AUTO:{},conflict103:()=>false,
      saveSnapshot:{seed:{since:8,id:1},mons:[{u:1,i:4,l:30}],money:7}});
    ctx.window=ctx.self=ctx;
    for(const src of [coreSrc,idleSrc,remSrc])vm.runInContext(src,ctx);
    vm.runInNewContext(gameSrc.slice(i,j),ctx);
    const advance=async ms=>{
      const end=t+ms;
      for(let n=0;n<300;n++){
        const row=[...pending.entries()].sort((a,b)=>a[1].at-b[1].at)[0];
        if(!row||row[1].at>end){t=end;return}
        pending.delete(row[0]);t=row[1].at;row[1].fn();await flush();
      }
    };
    await advance(15*min);
    const first=runs.length;
    peerActive=false;applied=sequence;
    await advance(5*min);
    const after=runs.length-first;
    ctx.idleQueue416.stop();
    return {first,after};
  }
  const peerCase=await runIdleCase(true,1,1);
  const inFlightCase=await runIdleCase(false,1,2);
  return {hiddenWhilePeerOwns:peerCase.first,afterPeerLeftAndSynced:peerCase.after,
    whileSaveInFlight:inFlightCase.first,afterSaveSynced:inFlightCase.after};
}

(async()=>{
  const gameSrc=read('chrome/game.js'),
    coreSrc=read('chrome/core.js'),idleSrc=read('chrome/idle416.js'),remSrc=read('chrome/reminders.js');
  if(!reportOnly)testLeaseEvents(gameSrc);
  const owner=testActionOwnerPeer();
  const legacyAwayRemoved=testLegacyAwayChainRemoved();
  const online=testOnlineOrderAndNonOwner(gameSrc,coreSrc);
  const watch=testWatchTickAndRunReady200(gameSrc);
  const idle=await testIdleQueueMultiTab(gameSrc,coreSrc,idleSrc,remSrc);
  const summary={owner,legacyAwayRemoved,online,watch,idle};
  console.log('AWAY783_METRICS',JSON.stringify(summary));
  if(reportOnly)return;
  assert.equal(owner.ok,true,'actionOwner.other() must detect peer lease without extra parses: '+JSON.stringify(owner));
  assert.equal(legacyAwayRemoved,true,'legacy offline capture chain remains removed');
  assert.equal(online.staleTicksOnOnline,0,'recheck220 ran tickPilot on stale snapshot before online wake');
  assert.equal(online.pendingOnResume,1,'exactly one refresh on stale reconnect');
  assert.equal(online.freshOnResume,1,'one pilot pass after the new save, even with duplicate events');
  assert.equal(online.nonOwnerPosts,0,'non-owner tab triggered wasted save parses on wake/online');
  assert.equal(online.conflictVisPosts,0,'conflict modal tab triggered wasted save parse on visible');
  assert.equal(watch.nonOwner.rawReads,0,'non-owner watchTick read localStorage');
  assert.equal(watch.nonOwner.offerCalls,0,'non-owner watchTick called offerSave');
  assert.equal(watch.nonOwner.driverCalls,0,'non-owner runReady200 called drivers');
  assert.deepEqual(watch.caughtUp,{rawReads:1,offerCalls:1,driverCalls:0,backups:1,saveRaw:'save-20'},
    'a confirmed grant must refresh once from the newest save without running stale actions');
  assert.equal(watch.duringConflict.rawReads,0,'conflict watchTick read localStorage');
  assert.equal(watch.duringConflict.offerCalls,0,'conflict watchTick called offerSave');
  assert.equal(watch.duringConflict.driverCalls,0,'conflict runReady200 called drivers');
  assert.equal(idle.hiddenWhilePeerOwns,0,'hidden secondary tab ran overnight idle while peer owned tab');
  assert.equal(idle.whileSaveInFlight,0,'idleQueue416 ran while save parse was in flight');
  assert.equal(idle.afterSaveSynced,1,'idleQueue416 failed to resume after save sync');
  assert.equal(idle.afterPeerLeftAndSynced,1,'idleQueue416 failed to resume after peer left and save synced');
  console.log('PASS AWAY783 unit/vm ownership, offline-reconnect, cross-device conflict, and zero wasted recomputation');
})().catch(e=>{console.error(e.stack||e);process.exitCode=1});
