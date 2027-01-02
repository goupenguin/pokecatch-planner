// The active game tab supplies a single queue of read-only, abortable jobs.
(function(G){
'use strict';
// VX590: route a swallowed error into diag569's zero-PII telemetry (best-effort).
function swallow416(tag,err){try{globalThis.PCPD?.swallow?.(tag,err)}catch{return}}
// The initial wait follows the last real input. Keep the existing retry
// interval independent so a failure cannot cost another full idle period.
const AFTER=10*60*1000,RECHECK=60000,RETRY=5*RECHECK;
// Give the game 19 parts of rest per measured part of overnight work.
// Keep the previous speed inside the last scheduled 90-minute review.
function restRatio843(end,at){return Number.isFinite(end)&&end-at>90*RECHECK?19:9}
function create({now=Date.now,schedule=setTimeout,clear=clearTimeout,allow,snapshot,jobs,notify=()=>{},limited=()=>false,idle=null,notBefore=null}){
  let last=now(),timer=null,running=null,stopped=false,cycle='',ready=false;
  const completed=new Map(),retry=new Map(),checked=new Set(),attempts=new Map();
  const overnight=jobs.filter(j=>j.overnight),turn=j=>attempts.get(j.kind)||0;
  let batch,idleId=null,resting=false;
  const same=(a,b)=>a?.cycle===b.cycle&&a.snap===b.snap&&a.info===b.info&&
    a.program===b.program&&a.selection===b.selection&&a.nightReady===b.nightReady&&a.towerReady===b.towerReady&&a.nightOnly===b.nightOnly;
  function arm(ms){
    if(stopped||timer!==null||idleId!==null)return;
    // The host can finish a whole game day of work. A single wall-clock
    // deadline replaces minute retries until activity invalidates that pass.
    const until=notBefore?.(),wait=until?until-now():0;
    if(wait>0&&Number.isFinite(wait)){ms=wait;resting=true}
    timer=schedule(()=>{
      timer=null;resting=false;
      if(idle&&limited()&&now()-last>=AFTER&&allow(now()-last)){
        idleId=idle.request(()=>{idleId=null;tick()});
      }else tick();
    },Math.max(1,ms));
  }
  function halt(){
    if(resting){clear(timer);timer=null;resting=false}
    if(idleId!==null){idle.cancel(idleId);idleId=null}
    batch=null;checked.clear();
    const r=running;
    running=null;
    if(r){clear(r.deadline);r.abort.abort()}
  }
  // Input can arrive at pointer frequency. Keep one timer and check the
  // remaining time when it fires instead of rescheduling on every move.
  function input(age=0){
    if(stopped)return;
    const time=now();
    // A delayed frame notification cannot undo a more recent game input.
    last=Number.isFinite(age)&&age>0&&time>=last?Math.max(last,time-Math.min(1000,age)):time;
    if(!running&&!batch&&!ready&&!resting&&timer!==null)return;
    halt();
    attempts.clear();
    if(ready){ready=false;notify('active')}
    arm(AFTER);
  }
  function changed(){
    if(stopped)return;
    if(idleId!==null&&!allow(now()-last)){halt();ready=false;arm(RECHECK);return}
    if(running&&!running.valid()){
      halt();ready=false;notify('stop');arm(RECHECK);
    }
  }
  // Move the existing wake-up after a completed pass. Do not interrupt
  // workers, reset the input clock or poll the save while the tab sleeps.
  function reschedule(){
    if(!resting||stopped)return;
    clear(timer);timer=null;resting=false;
    arm(1);
  }
  function suspend(){
    halt();attempts.clear();ready=false;notify('stop');
    if(timer!==null)clear(timer);
    timer=null;
  }
  function stop(){stopped=true;suspend()}
  async function tick(){
    if(stopped||running)return;
    const idle=now()-last;
    if(idle<0){last=now();arm(AFTER);return}
    if(idle<AFTER){arm(AFTER-idle);return}
    if(!allow(idle)){batch=null;arm(RECHECK);return}
    const state=snapshot(idle);
    if(!state?.cycle){batch=null;arm(RECHECK);return}
    // Only skip a completed prefix within this pass over one immutable save.
    // A new pass rechecks even settings that live outside the save.
    if(!same(batch,state)){checked.clear();batch=state}
    if(state.cycle!==cycle){cycle=state.cycle;completed.clear();retry.clear();attempts.clear()}
    ready=true;
    let revisit=Infinity;
    // A level-up can invalidate the route while it is running. Give every
    // other overnight job a first turn before spending time on any retry.
    const order=state.nightOnly?overnight.slice().sort((a,b)=>turn(a)-turn(b)):jobs;
    for(const job of order){
      if(checked.has(job.kind))continue;
      const due=retry.get(job.kind);
      if(due&&turn(job)>=2)continue;
      if(due>now()){
        revisit=Math.min(revisit,due);
        continue;
      }
      let item;
      try{item=job.prepare(state)}catch{
        retry.set(job.kind,now()+RECHECK);
        attempts.set(job.kind,turn(job)+1);
        if(turn(job)<2)revisit=Math.min(revisit,retry.get(job.kind));
        continue;
      }
      if(!item?.key){checked.add(job.kind);retry.delete(job.kind);completed.delete(job.kind);continue}
      if(completed.get(job.kind)===item.key){checked.add(job.kind);continue}
      completed.delete(job.kind);retry.delete(job.kind);
      if(job.overnight){
        if(turn(job)>=2){retry.set(job.kind,now()+RECHECK);continue}
        attempts.set(job.kind,turn(job)+1);
      }
      const stamp=now(),abort=new AbortController();
      const r=running={cycle,abort,kind:job.kind};
      let previous=state;
      const valid=r.valid=()=>{
        if(running!==r||abort.signal.aborted||!allow(now()-last))return false;
        const live=snapshot(now()-last);
        if(live?.cycle!==state.cycle||live.nightOnly&&!job.overnight)return false;
        if(!same(previous,live)){
          try{
            const next=job.prepare(live);
            // Overnight cards are individually versioned. Finish the current
            // card, pass the new roster to the next one, then check gaps.
            if(job.overnight&&item.nightScope689){
              if(next?.nightScope689!==item.nightScope689)return false;
              if(next.key!==item.key)valid.recheck=true;
            }else if(next?.key!==item.key&&(!item.basis||next?.basis!==item.basis))return false;
            valid.item=next;
          }catch{return false}
          previous=live;
        }
        return true;
      };
      const defer=ms=>{
        retry.set(job.kind,now()+ms);
        if(!job.overnight)attempts.set(job.kind,turn(job)+1);
      };
      // A long factory comparison can keep making verified progress for
      // minutes. Time out a silent worker, not a productive sequence of
      // short batches. Do not reallocate a timer on every returned lineup.
      const timeout=()=>{
        if(running!==r)return;
        const left=(r.until||0)-now();
        if(left>0){r.deadline=schedule(timeout,left);return}
        defer(RETRY);
        halt();notify('deferred',job.kind);arm(limited()?60000:900);
      };
      if(job.paced||job.overnight){
        // An unresponsive tab or lost message must not block every other
        // mode until morning. Credit completed work and deliberate pauses
        // only. Neither can extend the actual event deadline.
        const interval=job.overnight?5*RECHECK:19500;
        const end=job.overnight?item.reset:Infinity;
        valid.progress=(sleep=0)=>{r.until=Math.min(end,now()+interval+sleep)};
        valid.progress();
        valid.rest=nightPace689(abort.signal,now,schedule,clear,G.document,valid.progress,()=>restRatio843(end,now()));
      }
      r.deadline=schedule(timeout,r.until?Math.max(1,r.until-now()):19500);
      let cached=false;
      try{
        notify('start',job.kind);
        const result=await job.run(item,abort.signal,valid);
        if(!valid())return;
        if(valid.recheck){
          retry.set(job.kind,now()+RECHECK);notify('deferred',job.kind);
        }else if(result){
          completed.set(job.kind,valid.item?.key||item.key);retry.delete(job.kind);checked.add(job.kind);
          cached=result==='hit';notify(cached?'hit':'done',job.kind);
        }else defer(RECHECK);
      }catch{
        if(running===r){defer(RETRY);notify('deferred',job.kind)}
      }finally{
        if(running===r){
          clear(r.deadline);running=null;abort.abort();
          // Card and tower work already includes its timed rests. Short
          // daylight jobs yield for nine times the elapsed work.
          const delay=!cached&&!job.overnight&&!job.paced?9*(now()-stamp):0;
          arm(cached?1:Math.max(900,delay));
        }
      }
      return;
    }
    batch=null;
    // One retry per unattended stretch, then let the host sleep until reset.
    if(Number.isFinite(revisit)){arm(revisit-now());return}
    attempts.clear();notify('idle','',idle);arm(5*RECHECK);
  }
  arm(AFTER);
  return {input,changed,reschedule,suspend,stop,state:()=>({away:ready,running:running?.kind||'',finished:[...completed.keys()],
    pending:[...retry.keys()].filter(k=>!completed.has(k))})};
}
// Aborting during script loading also terminates the late worker.
function execute(makeWorker,file,message,signal,progress,reuse=false){
  return new Promise((resolve,reject)=>{
    let w,done=false;
    function finish(value,error){
      if(done)return;
      done=true;signal.removeEventListener('abort',cancel);
      if(reuse&&w&&!error)w.onmessage=w.onmessageerror=w.onerror=null;
      else w?.terminate();
      if(error)reject(error);else resolve(value);
    }
    const cancel=()=>finish(null,new Error('interrupted'));
    if(signal.aborted)return cancel();
    signal.addEventListener('abort',cancel,{once:true});
    Promise.resolve().then(()=>done?null:makeWorker(file)).then(worker=>{
      if(done){worker?.terminate();return}
      w=worker;w.onerror=w.onmessageerror=cancel;
      w.onmessage=({data})=>{
        if(data?.t==='progress'||data?.t==='prog'){
          if(!done&&progress)try{progress(data)}catch{return cancel()}
          return;
        }
        if(data?.err||data?.t==='fail')return cancel();
        finish(data);
      };
      w.postMessage(message);
    }).catch(cancel);
  });
}
// Measure complete work slices, including the worker's runtime. Never accrue
// unused credits during a long Android suspension. Input cancels the wait.
function nightPace689(signal,clock=()=>performance.now(),timer=setTimeout,clear=clearTimeout,page=G.document,progress,ratio=()=>9){
  let since=clock(),frozen;
  // The tab can freeze between posting a job and receiving its result.
  // Deduct only a suspension reported by the browser, never a slow battle.
  if(page?.addEventListener&&!signal.aborted){
    page.addEventListener('freeze',()=>{frozen??=clock()},{signal});
    page.addEventListener('resume',()=>{
      if(frozen==null)return;
      since+=Math.max(0,clock()-Math.max(frozen,since));frozen=null;
    },{signal});
  }
  return async function rest(force=false){
    const busy=Math.max(0,(frozen??clock())-since);
    if(signal.aborted)throw Error('interrupted');
    const wait=force||busy>=125?Math.ceil(busy*ratio()):0;
    progress?.(wait);
    if(!force&&busy<125)return;
    if(wait>0)await new Promise((ok,no)=>{
      const id=timer(()=>{signal.removeEventListener('abort',cancel);ok()},wait);
      function cancel(){clear(id);no(Error('interrupted'))}
      signal.addEventListener('abort',cancel,{once:true});
    });
    since=clock();
  };
}
// Rehearse only a real saved selection. A stronger replacement with the
// same species and colour is a different training target.
function blocPicks441(job,target,rows){
  const picks=target?.picked;
  if(!Array.isArray(picks)||picks.length<2||picks.length>10)return [];
  // Retain the original eligibility filter and last-UID-wins behaviour.
  const byId=new Map();
  for(const x of picks)if(x?.u)byId.set(x.u,null);
  for(const m of G.PCB.pool(job.snap.mons)){
    const id=String(m.u);
    if(byId.has(id))byId.set(id,m);
  }
  const team=[];
  for(const x of picks){
    const m=x?.u&&byId.get(x.u);
    if(!m||G.PCGraduate.key(m)!==x.key||G.PCGraduate.qualified(m,x.plus))return [];
    if(rows&&!rows.some(r=>r.can&&r.key===x.key&&String(r.now?.u)===x.u&&
      r.plus===x.plus&&r.minus===x.minus))return [];
    team.push(m);
  }
  return G.PCB.legal(team)?picks.map(x=>x.key):[];
}
// Use the same request and acceptance checks in the foreground and at rest.
// An idle route can fill the route panel, never the dispatch ticket.
function route418(snap,roster,search,fixed,ver){
  if(!roster?.current||!roster.runs||!Number.isInteger(+snap.under?.sent)||
    snap.under.sent==null||+snap.under.sent<0||snap.lockOnly)return;
  const day=roster.day,owner=G.PCP.ugOwner(snap);
  if(!owner)return;
  const mode=fixed&&snap.under.seqKnown252!==false&&Number.isSafeInteger(snap.under.seq);
  const key=[ver,day,owner,search,mode?'sequence|'+roster.fixedStamp646(true):'sample',roster.stamp()].join('|');
  // Let the running solver finish when only XP moved. Acceptance still
  // checks every simulated actor against the latest snapshot.
  const basis=mode?[ver,day,owner,search,'sequence',roster.stamp()].join('|'):key;
  return {key,basis,snap,roster,search,fixed:mode,ver,day,owner};
}
function nextRoute689(snap,search,fixed,ver,now=Date.now()){
  const P=G.PCP,u=snap?.under;
  if(!u||u.day!==P.ugDate(now)||!u.used||!snap.mons?.length||snap.lockOnly||snap.linkSide==='to')return;
  const reset=P.resetAt479(now),day=P.ugDate(reset);
  // Underground.today() resets only the daily allowance. A trip already in
  // flight, its members, the next sequence and the visible caves all survive.
  const copy={...snap,under:{...u,day,sent:0,used:{}}};
  const item=route418(copy,P.ugRoster(copy,day),search,fixed,ver);
  if(item)return {...item,reset};
}
function request418(item,base,deadline=item.reset||Date.now()+19500){
  const {snap,ver,search:ugSearch,fixed}=item;
  return {t:'run',id:1,gen:1,base,deadline,ver,snap:{...snap,ugSearch},...(item.reset?{background:true,nightRest843:restRatio843(item.reset,Date.now())}:{}),
    jobs:[{tag:'ugday',job:{k:'ugday',routeOnly:true,fixed252:fixed,...(item.reset?{planAt689:item.reset}:{})}}]};
}
function usable418(item,entry){
  const r=entry?.res;
  if(!item||!r||r.over||r.budgetLimited||r.none||!Array.isArray(r.route)||
     (r.search?.mode||'standard')!==item.search||!!r.fixedPlan252!==item.fixed||
     r.route.length!==item.roster.runs||!r.route.every(row=>Array.isArray(row?.team)))return false;
  try{return item.roster.matches(entry,'ugday')}catch{return false}
}
function record418(item,entry){
  return {version:item.ver,day:item.day,owner:item.owner,key:item.key,basis:item.basis,entry};
}
function savedRoute689(item,record){
  if(item&&record&&record.day===item.day&&record.version===item.ver&&record.owner===item.owner&&
    (record.key===item.key||item.basis&&record.basis===item.basis)&&usable418(item,record.entry))return record.entry;
}
async function prepareRoute418(item,{store,makeWorker,url,valid,signal,cached,accept}){
  const check=()=>{
    if(signal.aborted||!valid()||(item.reset?item.reset!==G.PCP.resetAt479(Date.now()):item.day!==G.PCP.ugDate()))throw Error('地下条件已变化');
    return valid.item||item;
  };
  const slot=item.reset?'pcpMorningUg026':'pcpRoute176v026';
  let live=check();
  for(const candidate of Array.isArray(cached)?cached:[cached]){
    if(usable418(live,candidate)){accept(candidate,live);return 'hit'}
  }
  let previous;
  try{previous=await store.get(item.reset?slot:[slot,'pcpMorningUg026'])}catch(err){swallow416('idle.route.read',err)}
  live=check();
  const hit=savedRoute689(live,previous?.[slot])||(!item.reset&&savedRoute689(live,previous?.pcpMorningUg026));
  if(hit){accept(hit,live);return 'hit'}
  const request=request418(live,url);
  const data=await execute(makeWorker,'worker.js',request,signal,()=>valid.progress?.());
  live=check();
  const entry={tag:'ugday',res:data?.res};
  if(!usable418(live,entry))throw Error('地下路线未算完');
  if(item.reset)await store.set({[slot]:record418(live,entry)});
  else try{await store.set({[slot]:record418(live,entry)})}catch(err){swallow416('idle.route.store',err)}
  if(item.reset&&Number.isFinite(data.waited689)){
    // Some Android workers cannot use shared memory. Account for any
    // outstanding rest before the scheduler starts another simulation.
    const remaining=Math.ceil((data.elapsed-data.waited689)*request.nightRest843-data.waited689);
    valid.progress?.(Math.max(0,remaining));
    if(remaining>0)await new Promise((resolve,reject)=>{
      const done=()=>{signal.removeEventListener('abort',cancel);resolve()};
      const id=setTimeout(done,remaining);
      function cancel(){clearTimeout(id);reject(Error('interrupted'))}
      signal.addEventListener('abort',cancel,{once:true});
    });
  }
  const latest=check();
  if(latest!==live&&!usable418(latest,entry))throw Error('地下成员已变化');
  accept(entry,latest);
  return true;
}
function tower418(snap,ver,reset){
  const T=G.PCT;
  if(!snap?.mons?.length||!snap.tower||snap.lockOnly||!G.PCP.ugOwner(snap)||!T?.key418)return;
  const week=T.weekKey(snap.lastTick||Date.now());
  if(week!==T.weekKey(reset))return;
  const sig=T.signature(snap);
  return {snap,week,ver,key:T.key418(snap,week,ver,2.5,sig),sig};
}
// Tower weeks start at 00:00 UTC. Paris midnight belongs to a different
// clock, especially during the hour changes in March and October.
function nextTower689(snap,ver,now=Date.now()){
  if(!snap?.tower||snap.linkSide==='to')return;
  const reset=(Math.floor(now/86400000)+1)*86400000;
  const item=tower418({...snap,lastTick:reset},ver,reset);
  if(item)return {...item,reset};
}
async function prepareTower418(item,{store,makeWorker,url,valid,signal,plans,idle,accept,rest}){
  const {snap,week,ver,key}=item,T=G.PCT;
  const check=()=>{if(signal.aborted||!valid()||week!==T.weekKey(item.reset)||
    item.reset&&Date.now()>=item.reset)throw Error('塔的队伍或周次已变化')};
  check();
  // The queue prepares and checks the same immutable snapshot synchronously.
  // After the worker yields, complete418 must compute a fresh signature.
  const hit=T.report418(snap,week,ver,plans,idle,2.5,item.sig);
  if(hit?.samples===11)return 'hit';
  const request={t:'run',kind:'tower',arg:week,pace:2.5,snap,base:url,deadline:item.reset||Date.now()+19300};
  let data;
  if(item.reset){
    rest??=valid.rest||nightPace689(signal);
    // Transfer the box once. Further turns ask for one more completed trial.
    const worker=await makeWorker('evtworker.js');
    try{
      for(let samples=1;samples<=11;samples++){
        check();
        const message=samples===1?{...request,nightTower689:true}:{t:'towerStep689'};
        data=await execute(()=>worker,'evtworker.js',message,signal,null,true);
        check();
        if((samples===11?data?.res?.samples:data?.completed)!==samples)throw Error('塔的战报未算完');
        await rest(samples===11);
      }
    }finally{worker.terminate()}
  }else data=await execute(makeWorker,'evtworker.js',request,signal);
  check();
  if(!T.complete418(data?.res,snap,week))throw Error('塔的战报未算完');
  let report={key,res:data.res};
  if(item.reset){
    const live=idle?.next?.reset<=Date.now()?idle.next:idle;
    report={...(live?.key?{key:live.key,res:live.res}:{}),next:{...report,reset:item.reset}};
    await store.set({pcpTower418:report});
  }else{
    if(idle?.next?.reset>Date.now())report.next=idle.next;
    try{await store.set({pcpTower418:report})}catch(err){swallow416('idle.tower.store',err)}
  }
  check();accept(report);
  return true;
}
// VX575/VX579: Idle precomputation for active legendary zone + top pending Elite/Chroma bosses.
const BOSS_PRIORITY579=[72001,720,721,719,718,717,716,649,648,647,646,645,644,643,491,488,487,486,485,484,483,386,384,383,382,250,249,150];
function bossIdleKey579(tag,snap,ver,mode575){
  const C=G.PCC,P=G.PCP;
  if(!C||!P||!snap||!tag)return '';
  const owner=P.ugOwner(snap),day=P.ugDate();
  if(!owner)return '';
  const bid=+String(tag).split('|')[1]||0;
  const stage=C.bossStage(tag,snap)||'';
  const mKey=mode575&&Number.isInteger(mode575.tier)?mode575.tier+':'+(mode575.chroma?1:0):'';
  const wx=snap.bossWeather?.[bid]||'';
  const ni=snap.bossNight&&C.bossUsesClockNight559?.(bid,mode575?.tier??tag.endsWith('|e'))?1:0;
  return [ver,day,owner,tag,stage,mKey,C.bossModel677?.(snap),C.roster91(snap),wx,ni,C.bossOwnStamp647?.(snap,bid)||'',C.bossSideStamp671?.(snap,bid)||'',C.battleStamp736?.(snap,bid)||''].join('|');
}
function bossTargets579(snap,ver,limit=3){
  const C=G.PCC,P=G.PCP;
  if(!snap?.mons?.length||snap.lockOnly||!C||!P?.ugOwner(snap))return [];
  const owner=P.ugOwner(snap),day=P.ugDate();
  const caught=new Set((snap.dexCaught||[]).map(Number));
  const out=[],seen=new Set();
  const push=(bid,elite,mode575)=>{
    if(!bid||seen.has(bid)||out.length>=limit)return;
    seen.add(bid);
    const tag='boss|'+bid+'|6'+(elite?'|e':'');
    const key=bossIdleKey579(tag,snap,ver,mode575);
    if(key)out.push({key,snap,bid,elite,mode575,tag,ver,day,owner});
  };
  const curFoe=+(snap.cur?.foe||0);
  if(curFoe>0&&C.bossIdx(curFoe)>=0){
    const curE=+(snap.cur?.elite||0),curC=!!snap.cur?.chroma;
    const elite=curE>0||curC;
    const mode575=curE>0?{tier:Math.min(5,curE),chroma:curC}:null;
    push(curFoe,elite,mode575);
  }
  for(const id of BOSS_PRIORITY579){
    if(out.length>=limit)break;
    const z=C.bossZone(id);
    if(!caught.has(id)&&!caught.has(z))continue;
    const e=snap.elite?.[z]||snap.elite?.[String(z)];
    if(e?.cx?.caught)continue;
    const best=+((e?.r&&e.r.t!=null)?e.r.t:e?.t)||0;
    push(id,true,{tier:Math.min(5,best+1),chroma:best>=5});
  }
  return out;
}
function boss575(snap,ver){
  return bossTargets579(snap,ver,1)[0]||null;
}
function matchBossCache579(cacheObj,idleObj,tag,snap,ver,mode575){
  const C=G.PCC;
  if(!C||!snap||!tag)return null;
  const expected=bossIdleKey579(tag,snap,ver,mode575);
  if(!expected)return null;
  const cand=cacheObj?.entries?.[tag]?.key===expected?cacheObj.entries[tag]
    :(idleObj?.key===expected?idleObj:null);
  if(!cand?.res||cand.res.err||cand.res.none||!Array.isArray(cand.res.team)||cand.res.team.length!==6)return null;
  if(typeof C.bossMatches==='function'&&!C.bossMatches(tag,snap,cand.res))return null;
  return cand;
}
async function prepareBoss575(item,{store,makeWorker,url,valid,signal,accept,mirrorPrimary=true}){
  const check=()=>{if(signal.aborted||!valid()||item.day!==G.PCP.ugDate())throw Error('首领条件已变化')};
  check();
  let prevCache=null,prevSingle=null;
  try{
    const got=await store.get(['pcpBossCache579','pcpBossIdle575']);
    prevCache=got?.pcpBossCache579||null;
    prevSingle=got?.pcpBossIdle575||null;
  }catch(err){swallow416('idle.boss.read',err)}
  check();
  const hit=prevCache?.entries?.[item.tag]?.key===item.key&&prevCache.entries[item.tag]?.res?.team?.length===6
    ?prevCache.entries[item.tag]
    :(prevSingle?.key===item.key&&prevSingle.res?.team?.length===6?prevSingle:null);
  if(hit){accept?.(hit);return 'hit'}
  const rule=item.elite?G.PCC.BOSSRULE.elite:G.PCC.BOSSRULE.legend;
  const job={k:'boss',bid:item.bid,size:6,rule,...(item.elite?{elite:1}:{}),...(item.mode575?{mode575:item.mode575}:{}),noUps:1};
  const data=await execute(makeWorker,'worker.js',{t:'run',id:1,gen:1,base:url,deadline:Date.now()+19300,
    ver:item.ver,snap:item.snap,jobs:[{tag:item.tag,job}]},signal);
  check();
  const res=data?.res;
  if(!res||res.err||res.none||!Array.isArray(res.team)||res.team.length!==6)throw Error('首领预热未完成');
  const entry={key:item.key,bid:item.bid,tag:item.tag,mode575:item.mode575,res,at:Date.now()};
  accept?.(entry);
  const sameScope=prevCache&&prevCache.version===item.ver&&prevCache.day===item.day&&prevCache.owner===item.owner;
  const entries=sameScope?{...prevCache.entries}:{};
  entries[item.tag]=entry;
  const ks=Object.keys(entries);
  if(ks.length>8){
    ks.sort((a,b)=>(+(entries[b]?.at||0))-(+(entries[a]?.at||0)));
    for(const k of ks.slice(8))delete entries[k];
  }
  const payload={pcpBossCache579:{version:item.ver,day:item.day,owner:item.owner,entries}};
  if(mirrorPrimary)payload.pcpBossIdle575=entry;
  try{await store.set(payload)}catch(err){swallow416('idle.boss.store',err)}
  return true;
}
function towerInvest577(snap,ver){
  const T=G.PCT,V=G.PCInvestView;
  if(!snap?.mons?.length||snap.lockOnly||!G.PCP.ugOwner(snap)||!T?.key418||!V?.request||!V?.towerKey577)return;
  const job=V.request('tower',snap);
  if(!job||typeof job==='string')return;
  const week=job.arg;
  if(week!==T.weekKey())return;
  return {snap,job,week,ver,key:V.towerKey577(snap,job),sig:T.signature(snap)};
}
async function prepareTowerInvest577(item,{store,makeWorker,url,valid,signal,plans,idle}){
  const {snap,job,week,ver,key,sig}=item,T=G.PCT;
  const check=()=>{if(signal.aborted||!valid()||week!==T.weekKey())throw Error('塔的队伍或周次已变化')};
  check();
  const slot='pcpInvest150_tower';
  let saved;
  try{saved=(await store.get(slot))?.[slot]}catch(err){swallow416('idle.invest.read',err)}
  check();
  if(saved?.key===key&&saved.res?.signature===sig&&saved.res?.at)return 'hit';
  const msg={...job,base:url,deadline:Date.now()+19000};
  const report=T.report418?.(snap,week,ver,plans,idle);
  if(report?.samples===11&&report.first418?.floor===report.floors[0]&&report.first418?.seed===1){
    msg.baseline418={first:report.first418,values:report.floors.slice(0,5)};
  }
  const data=await execute(makeWorker,'evtworker.js',msg,signal);
  check();
  if(!data?.res||!Array.isArray(data.res.rows))throw Error('塔的培养方案未算完');
  // Keep the cost comparison in the same idle result.  Only complete fixed
  // team replays can populate the 6/8/10 slots.  Existing single-member rows
  // remain useful for the old panel, but are deliberately reported as
  // unavailable for a team-size conclusion instead of being combined by a
  // per-sample maximum.
  let costPlans642=data.res.costPlans642||null;
  if(!costPlans642){
    try{
      const baselineValues=data.res.base?.values||data.res.values||data.res.floors;
      const currentFloor=Number.isFinite(+snap.tower?.bestFloor)?+snap.tower.bestFloor:
        Number.isFinite(+data.res.record)?+data.res.record:
        Number.isFinite(+data.res.next?.f)?+data.res.next.f-10:null;
      const supplied=Array.isArray(data.res.costCandidates)?data.res.costCandidates:
        Array.isArray(data.res.teamPlans)?data.res.teamPlans:[];
      const candidates=supplied.length?supplied:(data.res.rows||[]).map(row=>({
        ...row, members:row.members||row.team||[row.u], values:row.values
      }));
      costPlans642=T.costPlans642?.({baselineValues,target:currentFloor,candidates,snap});
    }catch(err){
      costPlans642={status:'waiting',targets:[],guaranteed:false,evidence:'fixed-seed-replay',reason:'成本方案数据无效'};
    }
  }
  const ids=new Set([...(data.res.rotation?.roster||[]),...data.res.rows.map(x=>x.u),...(data.res.path174||[]).map(x=>x.u)].map(String));
  const members=[];
  snap.mons.forEach(({u,i,l,r,w,s},index172)=>{
    if(ids.has(String(u)))members.push({u,i,l,r,w,s:!!s,index172,t304:JSON.stringify(snap.mons[index172].taste||null)});
  });
  const res={...data.res,costPlans642,members,signature:sig,at:Date.now()};
  try{await store.set({[slot]:{key,res}})}catch(err){swallow416('idle.invest.store',err)}
  return true;
}
function marketIdle577(snap,raw,stamp,now=Date.now()){
  const owner=G.PCP.ugOwner(snap);
  if(!owner||!raw||!stamp||snap.lockOnly||snap.linkSide)return;
  const hour=Math.floor(now/3600000);
  return {owner,raw,stamp,hour,now:hour*3600000,key:owner+'|'+hour+'|'+stamp,
    client640:snap.client640===true,client641:snap.client641===true,market354:G.PCP.clientCompat558?.()?.version==='0.6.354'};
}
async function prepareMarketIdle577(item,{store,makeWorker,valid,signal}){
  const check=()=>{if(signal.aborted||!valid()||Math.floor(Date.now()/3600000)!==item.hour)throw Error('时段或存档已变化')};
  check();
  const slot='pcpMarket221Idle';
  let saved;
  try{saved=(await store.get(slot))?.[slot]}catch(err){swallow416('idle.market.read',err)}
  check();
  const H=3600000,until=item.now+4*H,old=saved?.data;
  let keep=[];
  if(saved?.owner===item.owner&&saved.stamp===item.stamp&&Number.isInteger(saved.hour)&&saved.hour<=item.hour&&saved.hour>item.hour-4){
    const start=saved.hour*H;
    if(G.PCP.marketBlocks718(old,start,start+4*H)&&G.PCP.shinyLast563(start)===G.PCP.shinyLast563(item.now)){
      if(saved.hour===item.hour&&saved.key===item.key)return 'hit';
      if(saved.hour<item.hour)keep=old.blocks.slice(item.hour-saved.hour);
    }else if(saved.key===item.key&&Array.isArray(old?.rows))return 'hit';
  }
  const request=keep.length?{now:item.now+keep.length*H,minutes:(4-keep.length)*60}:{now:item.now,minutes:240};
  const next=await execute(makeWorker,'market221.js',{raw:item.raw,...request,compact718:true,scoreAt:item.now,
    client640:item.client640,client641:item.client641,market354:item.market354},signal);
  check();
  const data=Array.isArray(next?.rows)&&!keep.length?next:
    G.PCP.marketBlocks718(next,request.now,until)?{now:item.now,until,blocks:keep.concat(next.blocks)}:null;
  if(!data)throw Error(next?.error||'NPC 上架预告未算完');
  try{await store.set({[slot]:{key:item.key,hour:item.hour,owner:item.owner,stamp:item.stamp,at:Date.now(),data}})}catch(err){swallow416('idle.market.store',err)}
  return true;
}
G.PCPIdle416={create,execute,nightPace689,AFTER,blocPicks441,route418,nextRoute689,savedRoute689,request418,usable418,record418,prepareRoute418,tower418,nextTower689,prepareTower418,boss575,bossTargets579,prepareBoss575,bossIdleKey579,matchBossCache579,towerInvest577,prepareTowerInvest577,marketIdle577,prepareMarketIdle577};
})(globalThis);
