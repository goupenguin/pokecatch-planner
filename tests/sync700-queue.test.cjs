'use strict';
// All storage, alarms and remote responses are simulated. No network or profile access.
// SYNC700_BASE points at an older sync.js to run the same probes against a release.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const old=process.env.SYNC700_BASE;
const dir=process.env.SYNC700_DIR||'chrome';
const source=(old?'':fs.readFileSync(dir+'/sync-targets.js','utf8')+'\n')+fs.readFileSync(old||dir+'/sync.js','utf8');
const flush=async()=>{for(let n=0;n<3;n++)await new Promise(ok=>setImmediate(ok))};
function gate(){
  let open;
  const promise=new Promise(ok=>open=ok);
  return {open,promise};
}
function fixture(callbacks=false,options={}){
  const events={},listen=k=>({addListener(fn){events[k]=fn}});
  const cfg={on:true,relay:'q'.repeat(24)};
  const mons=Array.from({length:1544},(_,i)=>({u:i+1,i:1+i%80,l:55,r:i%6,x:9,s:!!(i%2),nick:'hidden'}));
  const db={pcpSync:cfg,pcpSnap:{readAt:20,seed:{since:17,id:1},mons,team:[1,2,3],trainer:{name:'hidden'}}};
  const io={db,tabs:1,fullReads:0,snapReads:0,stateReads:0,storageBytes:0,writes:[],acks:0,attempts:0,blocked:null,
    fail:false,clock:0,period:options.period||null,schedules:0};
  const change=(k,v)=>{
    const prior=db[k];db[k]=v;
    events.changed({[k]:{oldValue:prior,newValue:v}},'local');
  };
  io.change=change;
  io.setLevel=(l,id=1)=>{
    const s=db.pcpSnap;
    change('pcpSnap',{...s,seed:{...s.seed,id},mons:[{...s.mons[0],l},...s.mons.slice(1)]});
  };
  io.tick=()=>events.alarm({name:'pcp-sync'});
  io.idle=(status='idle')=>change('pcpIdleStatus575',{at:++io.clock,status});
  io.run=()=>io.api.run(true);
  io.freeze=op=>{const g=gate();io.blocked={op,g};return g};
  async function wait(op){
    if(io.blocked?.op!==op)return;
    const {g}=io.blocked;io.blocked=null;await g.promise;
  }
  const local=io.store={
    async get(keys){
      keys=[].concat(keys);
      if(keys.includes(io.failRead))throw Error('hidden');
      const copy=structuredClone(Object.fromEntries(keys.map(k=>[k,db[k]])));
      if(keys.includes('pcpSnap'))io.snapReads++;
      if(keys.includes('pcpSyncState'))io.stateReads++;
      if(keys.includes('pcpSnap')||keys.includes('pcpSyncState'))io.fullReads++;
      io.storageBytes+=Buffer.byteLength(JSON.stringify(copy));
      if(keys.includes('pcpPaused')&&options.start)await options.start.promise;
      if(keys.includes('pcpSnap'))await wait('storage');
      if(keys.includes('pcpSnipeLog_1'))await wait('log');
      return copy;
    },
    async set(patch){
      if(io.failWrite)throw Error('hidden');
      for(const [k,v] of Object.entries(structuredClone(patch)))change(k,v)
    }
  };
  const browser={storage:{onChanged:listen('changed'),local:callbacks?Object.fromEntries(Object.entries(local).map(([k,fn])=>[k,(arg,cb)=>{
    fn(arg).then(cb,e=>{browser.runtime.lastError=e;cb();delete browser.runtime.lastError});
  }])):local},
    runtime:{getManifest:()=>({permissions:['https://fixture.test/pcp-sync/v1/*']}),onMessage:listen('message')},tabs:{query:async()=>io.tabs?[{}]:[]},
    alarms:{onAlarm:listen('alarm'),create:(k,r)=>{io.schedules++;io.period=r.periodInMinutes},
      get:async()=>io.period?{periodInMinutes:io.period}:null,clear:()=>{io.period=null}}};
  const fetch=async(url,o)=>{
    if(o.method==='GET')io.acks++;else io.attempts++;
    await wait(o.method);
    if(o.signal?.aborted)throw Error('aborted');
    if(io.fail)return {ok:false,status:503,json:async()=>({err:'hidden'})};
    if(o.method==='POST')io.writes.push(JSON.parse(o.body));
    if(o.method==='PUT')io.writes.push(JSON.parse(Buffer.from(JSON.parse(o.body).content,'base64').toString()));
    if(url.endsWith('/repos/fixture/backup'))return {ok:true,json:async()=>({id:234,private:true,full_name:'fixture/backup'})};
    if(o.method==='PUT')return {ok:true,json:async()=>({commit:{sha:'new'},content:{sha:'saved'}})};
    return {ok:true,json:async()=>o.method==='GET'&&io.reply||{ok:true}};
  };
  const timers=new Map();let timerId=0;
  io.wake=async()=>{
    for(const [k,v] of [...timers])if(v.ms===30000){timers.delete(k);v.fn();await flush()}
  };
  const ctx={self:{},navigator:{onLine:true},AbortController,fetch,TextEncoder,btoa,atob,
    setTimeout:(fn,ms)=>{timers.set(++timerId,{fn,ms});return timerId},clearTimeout:id=>timers.delete(id),
    PCP:{ugOwner:s=>String(s.seed.id)},[callbacks?'chrome':'browser']:browser};
  vm.runInNewContext(source,ctx);
  io.api=ctx.self.PCP_SYNC;
  return io;
}
const level=m=>m?.snap?.mons[0].l??m?.mset?.[0]?.l;
const summary=x=>[x.acks,x.attempts,x.writes.map(level),x.snapReads,x.stateReads];
function check(actual,want,why){if(!old)assert.deepEqual(actual,want,why)}
async function main(cb){
  const init=async opts=>{const a=fixture(cb,opts);await flush();return a};
  const a=await init();
  a.idle('start');a.idle('done');a.idle('hit');await flush();
  check(summary(a),[0,0,[],0,0],'only completed idle passes');
  a.idle();await flush();console.log('idle only',summary(a));
  check(summary(a),[1,1,[55],1,1],'completed idle pass');
  const b=await init(),gb=b.freeze('GET');
  b.tick();await flush();b.setLevel(56);b.idle();b.setLevel(57);
  check(await b.run(),'busy','existing manual receipt');gb.open();await flush();
  console.log('latest while GET',summary(b));
  check(summary(b),[1,1,[57],2,1],'one send, refresh only snapshot after slow ack');
  const c=await init(),gc=c.freeze('POST');
  c.tick();await flush();c.setLevel(56);c.tick();c.setLevel(57);c.idle();
  for(let n=0;n<5;n++)check(await c.run(),'busy','coalesce');
  gc.open();await flush();console.log('latest while POST',summary(c));
  check(summary(c),[2,2,[55,57],2,2],'follow up once after a write already started');
  check(c.writes[1]?.base,c.writes[0]?.hash,'use the acknowledged baseline');
  check(c.writes[1]?.mset?.length,1,'only one changed row');
  const d=await init();d.tabs=0;
  for(let n=0;n<7;n++){d.tick();await flush()}
  console.log('no tab',d.fullReads,d.storageBytes);
  check(d.fullReads,0,'no roster reads without open tabs');
  const e=await init(),ge=e.freeze('POST');
  e.tick();e.idle();await flush();e.tick();check(await e.run(),'busy','same data');
  ge.open();await flush();console.log('unchanged collision',summary(e));
  check(summary(e),[1,1,[55],1,1],'no duplicate GET, POST, snapshot or baseline reads');
  const boot=gate(),f=await init({start:boot,period:30});
  f.tick();boot.open();await flush();console.log('cold alarm',summary(f),f.schedules);
  check(summary(f),[1,1,[55],1,1],'cold service worker alarm must wait for settings');
  check(f.schedules,0,'existing 30 minute alarm must not be reset by worker startup');
  await f.wake();
  check(f.acks,1,'successful alarm covers the delayed startup check');
  const g=await init();await g.run();g.setLevel(60,2);await g.run();
  console.log('changed account',g.writes.map(x=>x.kind));
  check(g.writes.map(x=>x.kind),['full','full'],'no diffs against another owner');
  const h=await init(),gh=h.freeze('POST');h.tick();await flush();h.setLevel(58);h.tick();
  h.change('pcpSync',{...h.db.pcpSync,on:false});gh.open();await flush();
  h.idle();h.tick();await flush();
  check(h.writes.length,0,'disable cancels current and queued work');
  check(h.period,null,'timer stopped');
  const i=await init();i.fail=true;i.tick();await flush();
  const failCount=i.attempts;
  i.setLevel(56);i.idle();i.tick();await flush();
  check(i.attempts,failCount,'automatic retry observes backoff');
  i.setLevel(62);i.fail=false;check(await i.run(),'done','manual retry');
  check(i.writes.map(level),[62],'no stale queued snapshot on retry');
  const j=await init(),gj=j.freeze('GET');j.tick();await flush();
  j.setLevel(60);j.idle();j.change('pcpPaused',true);gj.open();await flush();
  check(j.writes.length,0,'pause while waiting for ack');
  j.setLevel(64);j.change('pcpPaused',false);await flush();
  check(j.writes.map(level),[64],'resume reads latest once');
  const k=await init(),gk=k.freeze('POST');k.tick();await flush();
  k.setLevel(62);k.tick();k.setLevel(63,2);gk.open();await flush();
  check(k.writes.length,0,'owner change cancels the old request and its queued retry');
  check(k.db.pcpSyncState,undefined,'no late success written for a different account');
  check(await k.run(),'done','next explicit request uses current player');
  check(k.writes.map(level),[63],'only the new request');
  const l=await init(),gl=l.freeze('GET');l.tick();await flush();
  const on=l.db.pcpSync;l.change('pcpSync',{...on,on:false});
  l.setLevel(67);l.change('pcpSync',on);gl.open();await flush();
  check(l.writes.map(level),[67],'re-enable during old cancellation');
  const m=await init(),gm=m.freeze('GET');
  m.tick();await flush();m.setLevel(76);gm.open();await flush();
  check(m.writes.map(level),[76],'latest at acknowledgement even without a second request');
  m.reply={needFull:true,at:Date.now()+1000};m.idle();await flush();
  check(m.writes.map(x=>x.kind),['full','full'],'remote requests a full replacement');
  const startup=gate(),n=await init({start:startup});
  n.tick();n.change('pcpSync',{...n.db.pcpSync,on:false});startup.open();await flush();
  check([n.period,n.acks,n.fullReads],[null,0,0],'disabled while a cold settings read is in flight');
  const p=await init();await p.wake();check(p.writes.map(level),[55],'startup still works by itself');
  const q=await init(),gq=q.freeze('POST');q.tick();await flush();
  q.setLevel(81);q.tick();q.tabs=0;gq.open();await flush();
  check(q.writes.map(level),[55],'automatic follow-up rechecks game tab');
  const r=await init(),gr=r.freeze('POST');const first=r.run();await flush();
  r.setLevel(84);r.idle();r.tabs=0;gr.open();await first;await flush();
  check(r.writes.map(level),[55],'a later automatic update does not inherit a manual override');
  const s=await init(),gs=s.freeze('POST');s.tick();await flush();
  s.setLevel(65);s.tabs=0;await s.run();s.tick();gs.open();await flush();
  check(s.writes.map(level),[55,65],'manual request wins over colliding alarms');
  const t=await init();t.change('pcpSync',{});t.tick();t.idle();await flush();
  check(await t.run(),'off','unpaired manual');
  check(summary(t),[0,0,[],0,0],'no large reads or requests when unpaired');
  const u=await init();
  for(const mons of [[],[null],[{}],[{u:null}],'corrupt']){
    u.change('pcpSnap',{...u.db.pcpSnap,mons});
    check(await u.run(),'empty','invalid snapshot');
  }
  check(u.attempts,0,'malformed or empty roster must not replace remote data');
  const v=await init();v.failRead='pcpTrace_1';
  check(await v.run(),'local','consent read failure is local');
  check(v.db.pcpSyncState,undefined,'local errors do not trigger network backoff');
  v.failRead=null;v.failWrite=true;
  check(await v.run(),'local','local success receipt not persisted');
  v.failWrite=false;check(await v.run(),'done','retry after a storage failure');
  const w=await init();w.db.pcpTrace_1=true;
  w.db.pcpSnipeLog_1=[{at:5,report:{target:1,label:'hidden'}}];
  const gw=w.freeze('log'),ww=w.run();await flush();
  w.change('pcpTrace_1',false);gw.open();await ww;
  check(w.attempts,0,'trace consent revoked before upload');
  await w.run();check(w.writes.at(-1)?.snap?.snipeTrace,undefined,'no revoked diagnostics');
  const x=await init();x.change('pcpSync',{token:'github_pat_'+'q'.repeat(24),name:'test',repo:'fixture/backup',repoId:234,on:true});await flush();
  x.setLevel(73);x.tick();await flush();
  check(x.writes.map(level),[55,73],'private repository uses the same full and diff flow');
  const y=await init(),gy=y.freeze('POST');y.tick();await flush();
  y.change('pcpSnap',null);gy.open();await flush();
  check(y.writes.length,0,'deleted snapshot invalidates the active request');
  for(const row of [a,b,c,d,e,f,g,h,i,j,k,l,m,n,p,q,r,s,t,u,v,w,x,y]){
    assert.ok(!JSON.stringify(row.writes).includes('hidden'),'private field leaked');
  }
  console.log(old?'BASE':'PASS','SYNC700',cb?'callback':'promise');
}
// Exercise the real game.js allow/notify and idle queue, with a virtual clock
// and two cheap synthetic jobs. No direct injection of idle status here.
async function idlePass(){
  const io=fixture(),events={},timers=new Map(),trace=[];
  const bat={charging:false,level:.18,addEventListener:(k,f)=>{events[k]=f}};
  let time=1,id=0;
  const advance=async ms=>{
    const end=time+ms;
    for(let n=0;n<200;n++){
      const head=[...timers].sort((a,b)=>a[1].due-b[1].due)[0];
      if(!head||head[1].due>end){time=end;await flush();return}
      timers.delete(head[0]);time=head[1].due;head[1].fn();await flush();
    }
    throw Error('timer loop');
  };
  const ctx=vm.createContext({AbortController,Date:{now:()=>time},
    setTimeout:(fn,ms)=>{timers.set(++id,{fn,due:time+ms});return id},clearTimeout:k=>timers.delete(k),
    window:{addEventListener:(k,f)=>{events[k]=f}},document:{hidden:false,documentElement:{dataset:{}},
      querySelector:()=>null,addEventListener:(k,f)=>{events[k]=f}},
    B:{runtime:{getURL:x=>x},storage:{local:io.store}},PCP:{ugOwner:()=>'test'},PLAN:{},
    PCInvestView:{request:kind=>({kind})},PCGraduateView:{
      signature:job=>job.kind,precompute416:job=>{trace.push(job.kind);return job.kind==='bloc'?'hit':true}},
    readBattery220:()=>bat,pendingBattery489:false,dayL:()=>1,program8:()=>0,DAY:null,dead:()=>false,
    paused:false,saving110:()=>false,tabOwner:{blocked:false},panelActive:false,towerBusy:false,
    roamBusy222:false,wildFastTimer:0,AUTO:{},conflict103:()=>false,saveSnapshot:io.db.pcpSnap});
  vm.runInContext(fs.readFileSync(dir+'/idle416.js','utf8'),ctx);
  const src=fs.readFileSync(dir+'/game.js','utf8');
  const start=src.indexOf('  if(globalThis.PCPIdle416&&'),end=src.indexOf('\n})();',start);
  assert(start>0&&end>start);
  vm.runInContext(src.slice(start,end),ctx);
  const after=ctx.PCPIdle416.AFTER;
  await advance(after+60000);assert.equal(io.acks,0);assert.deepEqual(trace,[]);
  bat.charging=true;events.chargingchange();events.touchstart({isTrusted:true});
  await advance(after-1);assert.equal(io.acks,0);
  await advance(2);assert.deepEqual(trace,['bloc','candy']);assert.equal(io.acks,0,'no per-job upload');
  await advance(900);assert.equal(io.db.pcpIdleStatus575.status,'idle');
  assert.deepEqual(summary(io),[1,1,[55],1,1]);
  await advance(30*60000);assert.equal(io.acks,1,'uninterrupted idle only once');
  events.touchstart({isTrusted:true});io.tabs=0;
  await advance(after+1000);assert.equal(io.acks,1,'closed tab');
  events.pagehide();assert.equal(timers.size,0);
  console.log('PASS real idle queue + game notification, battery, touch, idle completion, no tabs');
}
(async()=>{for(const cb of [false,true])await main(cb);if(!old)await idlePass()})().catch(e=>{console.error(e);process.exitCode=1});
