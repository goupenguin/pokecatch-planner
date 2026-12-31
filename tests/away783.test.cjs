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

function testActionOwnerPeer(gameSrc){
  let parses=0,now=10000,value=null,checks=[];
  const store={getItem:()=>value,setItem:(_,v)=>{value=v},removeItem:()=>{value=null}};
  const scope={JSON:{stringify:JSON.stringify,parse:x=>{parses++;return JSON.parse(x)}}};
  vm.runInNewContext(slice(gameSrc,'function actionOwner(','const tabOwner='),scope);
  const a=scope.actionOwner({id:'tab-a',hidden:()=>false,paused:()=>false,dead:()=>false,busy:()=>false,
    notify(){},store:()=>store,now:()=>now,defer:fn=>checks.push(fn)});
  let hiddenB=true;
  const b=scope.actionOwner({id:'tab-b',hidden:()=>hiddenB,paused:()=>false,dead:()=>false,busy:()=>false,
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
  const ok=!hiddenBlocked&&peerWhileA===true&&extraParses===0&&peerAfterLeave===false;
  return {ok,hiddenBlocked,peerWhileA,extraParses,peerAfterLeave};
}

async function exerciseResume685(gameSrc,scenario){
  const i=gameSrc.indexOf('  function receipt685(');
  const j=gameSrc.indexOf('    const saved=sessionStorage.getItem(carry685);',i);
  const k=gameSrc.lastIndexOf('\n  try{',j);
  const manual=gameSrc.indexOf('  function manual692(');
  const code=(manual<0?'':gameSrc.slice(manual,gameSrc.indexOf('  async function settleStart686(',manual)))+
    gameSrc.slice(i,k)+'\n;dockReceipt686=()=>{};';
  const script=new vm.Script(code);
  const tick=1800000000000;
  const job={id:150,shiny:false,at:tick+800,min:tick,until:tick+600000,previous:0,owner:1,mode:'5',round:1,rows:[],once:true};
  const original={owner:1,lastTick:tick,stats:{awayMs:200},team:[1],mons:[],legTries:{150:2}};
  const replaced={owner:1,lastTick:tick+4000,stats:{awayMs:200},team:[1],mons:[],legTries:{150:2}};
  let now=job.at,title=true,clicked=0,next=0,reads=0,delays=0,freed=0,terminated=0,conflict=false,blocked=false,paused=false;
  let currentRaw=JSON.stringify(original),goReady=scenario!=='pausedBeforeRaw',pendingWorker=null,workerDone=false;
  const listeners=new Map();
  const fire=(ev,detail)=>{const fn=listeners.get(ev);if(fn)fn(detail||{type:ev})};
  const ui={box:{isConnected:true,contains:()=>false,remove(){}},end:{hidden:true,remove(){}},
    history:{},status:{},hint:{},button:{},mask:{remove(){}}};
  const button={textContent:'继续',getClientRects:()=>[1],click(){title=false;clicked++}};
  let triggered=false;
  const context={
    window:{},
    document:{hidden:false,body:{classList:{contains:()=>title}},
      querySelector:s=>conflict&&/cl-saves|cl-warn|ti-taken/.test(s)?{}:null,
      querySelectorAll:()=>goReady?[button]:[]},
    getComputedStyle:()=>({visibility:'visible'}),
    Date:class extends Date{static now(){return now}},
    pane685:()=>ui,run685:job,
    autoTake:()=>blocked||conflict?false:{id:1,start:now},
    autoFree:()=>freed++,
    legName:()=>'Fixture',
    onGlobal588(_,event,f){listeners.set(event,f);return ()=>listeners.delete(event)},
    check685(){if(conflict||blocked||paused)throw Error('blocked')},
    conflict103:()=>conflict,
    paused:false,
    tabOwner:{tick:()=>!blocked,get blocked(){return blocked}},
    known677:()=>true,
    control20:{valid:()=>!conflict&&!blocked&&!paused},
    owner685:s=>s.owner,
    match685(j,s){if(s.team[0]!==1)throw Error('changed team')},
    async createPCPWorker(){
      return {
        postMessage(input){
          const startTick=JSON.parse(input.raw).lastTick;
          if(scenario==='workerConflict'){
            pendingWorker=this;
            conflict=true;
            fire('pcp-interrupt200');
            if(!terminated){workerDone=true;this.onmessage({data:{start:startTick,target:150,balls:1,elapsed:42000}})}
            return;
          }
          this.onmessage({data:{start:startTick,target:150,balls:1,elapsed:42000}});
        },
        terminate(){terminated++}
      };
    },
    rawTimer588(fn,ms){
      if(ms===12000)return 1;
      delays++;
      if(scenario==='pausedBeforeRaw'&&!triggered){
        triggered=true;
        // User pauses while hidden/offline before raw is read, then cross-device conflict + new cloud save arrive
        context.document.hidden=true;fire('visibilitychange');
        context.document.hidden=false;goReady=true;
        conflict=true;fire('pcp-interrupt200');
        // Conflict dialog closes with cloud save selected (same-tab write -> pcp-save-ready, no storage event)
        conflict=false;currentRaw=JSON.stringify(replaced);fire('pcp-save-ready');
        // User taps button: if resume685 finished, button is '关闭'; if still paused, tapping resumes!
        if(ui.button.textContent==='恢复自动捕获')ui.button.onclick({isTrusted:true});
        fn();return 2;
      }
      if(!triggered&&ms===1000){
        triggered=true;
        if(scenario==='countdownConflict'){
          conflict=true;fire('pcp-interrupt200');
          // Transient conflict modal closes before countdown ends
          conflict=false;
        }else if(scenario==='countdownSameTabSave'){
          currentRaw=JSON.stringify(replaced);fire('pcp-save-ready');
        }else if(scenario==='countdownOwnerLost'){
          blocked=true;fire('pcp-owner');
        }
      }
      if(delays>60)throw Error('countdown loop did not stop');
      now+=ms||1000;
      fn();return 2;
    },
    cancelRaw588(){},
    replayInput685:raw=>({raw}),replaySave677:raw=>raw,sameAway677:(a,b)=>a===b,
    rawSave(){reads++;return currentRaw},
    launch685(){next++},
    dockReceipt686(){}
  };
  script.runInNewContext(context);
  await context.resume685(job);
  return {scenario,clicked,next,delays,reads,terminated,workerDone,listenersLeft:listeners.size,
    status:ui.status.textContent,button:ui.button.textContent};
}

async function testSettleStart686(gameSrc){
  const code=slice(gameSrc,'let stopped588=false','function rawFrame588(')+
    slice(gameSrc,'  const carry685=','  function pane685(')+
    'this.left=()=>cleanups588.size;';
  const results=[];
  for(const kind of ['conflict','ownerLost']){
    const t=100000,game={trainer:{id:1,since:11},link:{side:'to'},team:['u'],lastTick:t,adv:{zone:{id:150},speed:4}};
    const job={cancel312(){}},select={value:'5',isConnected:true},zone={zid:'150',foe:'150',c2:false},info={};
    const hooks=new Map(),clock=new Map(),carry=new Map();
    let blocked=false;
    const c={
      now:t,Date:{now:()=>c.now},performance:{now:()=>c.now},document:{body:{classList:{contains:()=>false}},querySelector:()=>null},
      window:{setTimeout(fn,ms){const id=++c.timers;clock.set(id,{fn,ms});return id},clearTimeout:id=>clock.delete(id)},
      navigator:{onLine:true},PCP:{inputHash:x=>x,megaIds417:[]},legName:()=>'',known677:()=>true,paused:false,
      dead:()=>false,saving110:()=>false,conflict103:()=>false,
      tabOwner:{tick:()=>!blocked,get blocked(){return blocked}},
      sessionStorage:{setItem:(k,v)=>carry.set(k,v),getItem:k=>carry.get(k),removeItem:k=>carry.delete(k)},
      location:{reload(){c.reloads++}},AUTO:{},search310:null,away306:job,
      saveObject:{trainer:{...game.trainer},linkSide308:'to'},saveSequence:2,saveApplied:1,saveRaw:'older',
      raw:JSON.stringify(game),rawSave(){return c.raw},
      offerSave(_w,_f,raw){c.saveRaw=raw;c.saveSequence++;return true},timers:0,reloads:0
    };
    for(const target of [c.window,c.document]){
      target.addEventListener=(ev,fn)=>{const set=hooks.get(ev)||new Set();set.add(fn);hooks.set(ev,set)};
      target.removeEventListener=(ev,fn)=>hooks.get(ev)?.delete(fn);
    }
    const dispatch=ev=>{for(const fn of [...(hooks.get(ev)||[])])fn({type:ev})};
    vm.runInNewContext(code,c);
    const pending=c.start685({isTrusted:true,stopPropagation(){}},job,select,info,zone);
    if(kind==='conflict')dispatch('pcp-interrupt200');
    else{blocked=true;dispatch('pcp-owner')}
    // Did settleStart686 wake immediately BEFORE pcp-save-ready / 2500ms timeout?
    await Promise.resolve();await Promise.resolve();
    const immediateStop=!job.starting686;
    if(!immediateStop){c.saveApplied=c.saveSequence;dispatch('pcp-save-ready');await pending}
    else await pending;
    results.push({kind,immediateStop,reloads:c.reloads,leaked:[...hooks.values()].reduce((n,s)=>n+s.size,0)});
  }
  return results;
}

async function testAway310Offline(awaySrc){
  let now=1000000,standbyTicks=0,confirms=0,finishes=0,stopped=0;
  const nodes=Object.fromEntries(['h1','strong','#info','button','a','small'].map(k=>[k,{}]));
  const doc={hidden:false,querySelector:k=>nodes[k],addEventListener(){}};
  const listeners=new Map();
  const view={document:doc,navigator:{onLine:true},
    addEventListener(ev,fn){listeners.set(ev,fn)},
    removeEventListener(ev,fn){if(listeners.get(ev)===fn)listeners.delete(ev)}};
  const c={Date:class extends Date{static now(){return now}},setTimeout(fn,ms){
    now+=ms;
    if(ms===1000){
      standbyTicks++;
      if(standbyTicks===1){
        view.navigator.onLine=false;
        listeners.get('offline')?.();
      }
    }
    fn();
  },clearTimeout(){}};
  vm.runInNewContext(awaySrc.slice(0,awaySrc.indexOf('async function extensionAway677')),c);
  await c.runAway677({view,token:'0'.repeat(36),limit:5,first:false,
    async guard(){},
    async send(m){
      if(m.op==='stop'){stopped++;return {ok:true}}
      if(m.op==='sample')return {ok:true,elapsed:40000,balls:1};
      if(m.op==='confirm'){confirms++;return {error:'请联网后再筛选'}}
      return {ok:true};
    },
    activate(){},finish(){finishes++},back(){}
  });
  return {standbyTicks,confirms,finishes,stopped,listenersLeft:listeners.size};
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
    nightStats:null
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
  while(pending.length)pending.shift()();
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
  return {staleTicksOnOnline,freshPilotTicks,nonOwnerPosts,conflictVisPosts};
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
  vm.runInNewContext(code+';this.watchTick=watchTick;this.runReady200=runReady200;',ctx);
  // 20 save updates from Tab A while Tab B is non-owner (panel closed, initial snapshot present)
  for(let i=1;i<=20;i++){
    raw='save-'+i;
    ctx.watchTick();
    ctx.runReady200();
  }
  const nonOwner={rawReads,offerCalls,driverCalls,backups};
  // 10 ticks while owner, but cross-device conflict modal is open
  blocked=false;conflict=true;
  rawReads=offerCalls=driverCalls=0;
  for(let i=21;i<=30;i++){
    raw='save-'+i;
    ctx.watchTick();
    ctx.runReady200();
  }
  const duringConflict={rawReads,offerCalls,driverCalls};
  return {nonOwner,duringConflict};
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
  const gameSrc=read('chrome/game.js'),awaySrc=read('chrome/away310.js'),
    coreSrc=read('chrome/core.js'),idleSrc=read('chrome/idle416.js'),remSrc=read('chrome/reminders.js');
  const owner=testActionOwnerPeer(gameSrc);
  const resume={};
  for(const sc of ['countdownConflict','countdownSameTabSave','countdownOwnerLost','pausedBeforeRaw','workerConflict']){
    resume[sc]=await exerciseResume685(gameSrc,sc);
  }
  const settle=await testSettleStart686(gameSrc);
  const away310=await testAway310Offline(awaySrc);
  const online=testOnlineOrderAndNonOwner(gameSrc,coreSrc);
  const watch=testWatchTickAndRunReady200(gameSrc);
  const idle=await testIdleQueueMultiTab(gameSrc,coreSrc,idleSrc,remSrc);
  const summary={owner,resume,settle,away310,online,watch,idle};
  console.log('AWAY783_METRICS',JSON.stringify(summary));
  if(reportOnly)return;
  assert.equal(owner.ok,true,'actionOwner.other() must detect peer lease without extra parses: '+JSON.stringify(owner));
  for(const [sc,r] of Object.entries(resume)){
    assert.equal(r.clicked,0,sc+' clicked Continue');
    assert.equal(r.next,0,sc+' relaunched');
    assert.equal(r.listenersLeft,0,sc+' leaked listeners');
    if(sc.startsWith('countdown'))assert(r.delays<=2,sc+' kept ticking countdown: '+r.delays);
    if(sc==='pausedBeforeRaw')assert.equal(r.button,'关闭',sc+' stayed resumable after conflict+new save');
    if(sc==='workerConflict'){assert(r.terminated>=1,sc+' did not terminate worker');assert.equal(r.workerDone,false,sc+' completed worker after conflict')}
  }
  for(const r of settle){
    assert.equal(r.immediateStop,true,'settleStart686 did not stop immediately on '+r.kind);
    assert.equal(r.reloads,0);assert.equal(r.leaked,0);
  }
  assert(away310.standbyTicks<=1,'away310 spun standby ticks while offline: '+away310.standbyTicks);
  assert.equal(away310.confirms,0,'away310 sent confirm while offline');
  assert.equal(away310.finishes,0);assert.equal(away310.stopped,1);assert.equal(away310.listenersLeft,0);
  assert.equal(online.staleTicksOnOnline,0,'recheck220 ran tickPilot on stale snapshot before online wake');
  assert.equal(online.nonOwnerPosts,0,'non-owner tab triggered wasted save parses on wake/online');
  assert.equal(online.conflictVisPosts,0,'conflict modal tab triggered wasted save parse on visible');
  assert.equal(watch.nonOwner.rawReads,0,'non-owner watchTick read localStorage');
  assert.equal(watch.nonOwner.offerCalls,0,'non-owner watchTick called offerSave');
  assert.equal(watch.nonOwner.driverCalls,0,'non-owner runReady200 called drivers');
  assert.equal(watch.duringConflict.rawReads,0,'conflict watchTick read localStorage');
  assert.equal(watch.duringConflict.offerCalls,0,'conflict watchTick called offerSave');
  assert.equal(watch.duringConflict.driverCalls,0,'conflict runReady200 called drivers');
  assert.equal(idle.hiddenWhilePeerOwns,0,'hidden secondary tab ran overnight idle while peer owned tab');
  assert.equal(idle.whileSaveInFlight,0,'idleQueue416 ran while save parse was in flight');
  assert.equal(idle.afterPeerLeftAndSynced,1,'idleQueue416 failed to resume after peer left and save synced');
  console.log('PASS AWAY783 unit/vm ownership, offline-reconnect, cross-device conflict, and zero wasted recomputation');
})().catch(e=>{console.error(e.stack||e);process.exitCode=1});
