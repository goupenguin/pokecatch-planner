/* 计算缓存：按输入指纹存结果；Worker 后台慢慢算；页面立刻显示旧结果 + 进度条。
   只读存档副本，绝不写游戏。存储：chrome.storage.local（扩展）或 localStorage（网站）。 */
(function(G){
'use strict';
const STORE_KEY='pcpCalcCache026';
const BIOME=PCP_NAMES.biome;
const nav=G.navigator||{};const phone=/Android|iPhone|iPad|iPod|Mobile/i.test(nav.userAgent||'')||((nav.maxTouchPoints||0)>0&&Math.min(G.screen?.width||Infinity,G.screen?.height||Infinity)<=900);
const PROFILE=phone?'phone':'desktop', WORKERS=phone?1:Math.min  (3,Math.max(2,(nav.hardwareConcurrency||4)-1));
const LABEL=job=>{
  if(job.k==='ug')return '地下 · '+(BIOME[job.b]||job.b);
  if(job.k==='cur')return '当前队伍 · '+(BIOME[job.theme]||job.theme||'?');
  if(job.k==='boss')return '首领 · #'+job.bid;
  if(job.k==='bossUps')return '首领升级建议 · #'+job.bid;
  if(job.k==='bossAlt')return '首领替补队 · #'+job.bid;
  if(job.k==='ugday')return '今天地下全天计划';
  if(job.k==='ugult')return '地下终极队';
  if(job.k==='story')return '主线推荐队伍'+(job.label?' · '+job.label:'');
  if(job.k==='lv')return '练级队列';
  if(job.k==='theo')return job.scope==='ug'?'理论最强队 · 地下':'理论最强队 · 首领';
  return job.k};
const Cache={v:2,byKey:{},byTag:{},prog:{total:0,done:0,label:'',running:false},listeners:new Set(),worker:null,qid:0,queue:[],busy:false};
// 输入指纹会随着队伍成长不断变化；保留近期结果并同步清理标签，避免存储和内存无限增长。
const MAX_RESULTS=256;
function trimResults(){const keys=Object.keys(Cache.byKey);if(keys.length<=MAX_RESULTS)return;keys.reverse();
  keys.sort((a,b)=>(+(Cache.byKey[b]||{}).at||0)-(+(Cache.byKey[a]||{}).at||0));
  for(const k of keys.slice(MAX_RESULTS)){delete Cache.byKey[k];delete pending884.byKey[k]}
  for(const [tag,key] of Object.entries(Cache.byTag))if(!Cache.byKey[key]){delete Cache.byTag[tag];delete pending884.byTag[tag];Cache.rev=(Cache.rev||0)+1}}

let morningRoute689=null,nativeRoute176=null,idleBossCache579=null,idleBossSingle579=null;
let epoch884=0,seen884=0,writing884=null;
const batch884=()=>({epoch:epoch884,byKey:{},byTag:{}});
let pending884=batch884();
function adopt884(c){
  if(c?.v!==Cache.v||!c.byKey)return;
  const epoch=c.epoch||0;
  if(epoch!==epoch884){
    if(pending884.reset||writing884?.reset)return;
    epoch884=epoch;pending884=batch884();saveDirty=false;
    if(Cache.busy){Cache.gen++;terminateWorkers();Cache.queue=[];Cache.prog.running=false}
  }
  const rows={...c.byKey},tags={...c.byTag};
  for(const changes of [writing884,pending884]){
    if(!changes||changes.epoch!==epoch)continue;
    for(const [key,value] of Object.entries(changes.byKey))
      if(!rows[key]||rows[key].at<=value.at)rows[key]=value;
    Object.assign(tags,changes.byTag);
  }
  Cache.byKey=rows;Cache.byTag=tags;trimResults();Cache.rev=(Cache.rev||0)+1;
}
function bossIdleKey579(tag,snap,codeVer,mode575){
  if(G.PCPIdle416?.bossIdleKey579)return G.PCPIdle416.bossIdleKey579(tag,snap,codeVer,mode575);
  const C=G.PCC,P=G.PCP;if(!C||!P||!snap||!tag)return '';
  const owner=P.ugOwner(snap),day=P.ugDate();if(!owner)return '';
  const bid=+String(tag).split('|')[1]||0;
  const stage=C.bossStage(tag,snap)||'';
  const mKey=mode575&&Number.isInteger(mode575.tier)?mode575.tier+':'+(mode575.chroma?1:0):'';
  const ni=snap.bossNight&&C.bossUsesClockNight559?.(bid,mode575?.tier??tag.endsWith('|e'))?1:0;
  return [codeVer,day,owner,tag,stage,mKey,C.bossModel677?.(snap),C.roster91(snap),snap.bossWeather?.[bid]||'',ni,C.bossOwnStamp647?.(snap,bid)||'',C.bossSideStamp671?.(snap,bid)||'',C.battleStamp736?.(snap,bid)||''].join('|');
}
function matchIdleBoss579(tag,snap,codeVer,mode575){
  if(G.PCPIdle416?.matchBossCache579)return G.PCPIdle416.matchBossCache579(idleBossCache579,idleBossSingle579,tag,snap,codeVer,mode575);
  const expected=bossIdleKey579(tag,snap,codeVer,mode575);
  if(!expected)return null;
  const cand=idleBossCache579?.entries?.[tag]?.key===expected?idleBossCache579.entries[tag]
    :(idleBossSingle579?.key===expected?idleBossSingle579:null);
  if(!cand?.res||cand.res.err||cand.res.none||!Array.isArray(cand.res.team)||cand.res.team.length!==6)return null;
  if(typeof G.PCC?.bossMatches==='function'&&!G.PCC.bossMatches(tag,snap,cand.res))return null;
  return cand;
}
try{
  (G.browser||G.chrome)?.storage?.onChanged?.addListener((changes,area)=>{
    if(area==='local'&&changes[STORE_KEY]){
      seen884++;
      adopt884(changes[STORE_KEY].newValue);
    }
    if(area==='local'&&changes.pcpRoute176v026)nativeRoute176=changes.pcpRoute176v026.newValue||null;
    if(area==='local'&&changes.pcpMorningUg026)morningRoute689=changes.pcpMorningUg026.newValue||null;
    if(area==='local'&&changes.pcpBossCache579)idleBossCache579=changes.pcpBossCache579.newValue||null;
    if(area==='local'&&changes.pcpBossIdle575)idleBossSingle579=changes.pcpBossIdle575.newValue||null;
  });
}catch{}
function loadStore(){const seen=seen884;return new Promise(res=>{
  try{const B=G.browser||G.chrome;if(B&&B.storage&&B.storage.local){let dn=false;const cbk=o=>{if(dn)return;dn=true;const warm=o?.pcpMorningUg026;nativeRoute176??=o?.pcpRoute176v026;idleBossCache579??=o?.pcpBossCache579||null;idleBossSingle579??=o?.pcpBossIdle575||null;
  morningRoute689??=warm||null;
  if(seen===seen884)adopt884(o?.[STORE_KEY]);res()};const keys=[STORE_KEY,'pcpMorningUg026','pcpRoute176v026','pcpBossCache579','pcpBossIdle575'];const q=G.browser?B.storage.local.get(keys):B.storage.local.get(keys,cbk);if(q&&q.then)q.then(cbk,()=>cbk({}));setTimeout(()=>cbk({}),4000);return}}catch(e){}
  try{adopt884(JSON.parse(localStorage.getItem(STORE_KEY)))}catch(e){}
  res()})}
let saveTimer=0,saveDirty=false,lastSaveAt=0;
async function flushStore(){
  clearTimeout(saveTimer);saveTimer=0;if(!saveDirty||writing884)return;
  saveDirty=false;lastSaveAt=Date.now();
  const batch=writing884=pending884;pending884=batch884();
  for(const k of Object.keys(batch.byKey))if(!Cache.byKey[k])delete batch.byKey[k];
  for(const [tag,k] of Object.entries(batch.byTag))if(!Cache.byKey[k])delete batch.byTag[tag];
  let retry=false;
  try{
    const B=G.browser||G.chrome;
    if(B?.storage?.local){
      const result=await B.runtime.sendMessage({pcp:'calcWrite884',delta:batch});
      if(result?.stale){await loadStore();return}
      if(!result?.ok)throw Error('Cache write was not confirmed');
    }else{
      const persist=()=>{
        if(!batch.reset)adopt884(JSON.parse(localStorage.getItem(STORE_KEY)));
        if(batch.epoch!==epoch884)return;
        localStorage.setItem(STORE_KEY,JSON.stringify({v:Cache.v,byKey:Cache.byKey,byTag:Cache.byTag,epoch:epoch884,at:lastSaveAt}));
      };
      if(nav.locks?.request)await nav.locks.request(STORE_KEY,persist);else persist();
    }
    Cache.storeError=false;
  }catch(e){
    Cache.storeError=true;G.PCPD?.swallow?.('cache.write',e);
    // Never clear a newer calculation or restore a batch from before reset.
    if(batch.epoch===epoch884&&!pending884.reset){
      retry=true;saveDirty=true;
      pending884={epoch:epoch884,reset:batch.reset,byKey:{...batch.byKey,...pending884.byKey},byTag:{...batch.byTag,...pending884.byTag}};
    }
  }finally{
    writing884=null;
    if(!retry&&saveDirty&&!saveTimer)saveTimer=setTimeout(flushStore,400);
  }
}
function saveStore(immediate,key,tag){
  if(key&&Cache.byKey[key])pending884.byKey[key]=Cache.byKey[key];
  if(tag&&Cache.byTag[tag])pending884.byTag[tag]=Cache.byTag[tag];
  if(!key&&!tag&&!pending884.reset&&!saveDirty)return;
  saveDirty=true;
  if(immediate){clearTimeout(saveTimer);saveTimer=setTimeout(flushStore,400);return}
  if(saveTimer)return;
  const wait=Math.max(400,3000-(Date.now()-lastSaveAt));
  saveTimer=setTimeout(flushStore,wait);
}
try{if(G.addEventListener){G.addEventListener('pagehide',flushStore);if(G.document)G.document.addEventListener('visibilitychange',()=>{if(G.document.hidden)flushStore()})}}catch(e){}

function emit(){for(const fn of Cache.listeners){try{fn(Cache.prog)}catch(e){}}}
Cache.on=fn=>{Cache.listeners.add(fn);return ()=>Cache.listeners.delete(fn)};
Cache.progress=()=>({...Cache.prog});
// 按任务种类看进度：每个页面只显示和它有关的那几类（首领页只看首领，地下页只看地下）
Cache.progressFor=(kinds)=>{const P=Cache.prog;const J=P.jobs||[];const matches=job=>kinds.includes(job.k)||kinds.includes(job.tag);const mine=J.filter(matches);
  if(!P.running||!mine.length||mine.every(j=>j.done))return {running:false,done:mine.length,total:mine.length};
  const done=mine.filter(j=>j.done).length,total=mine.length;
  const wAll=mine.reduce((a,j)=>a+j.w,0),wDone=mine.reduce((a,j)=>a+(j.done?j.w:(j.w*(j.fraction||0))),0);
  const pct=Math.max(0,Math.min(99.9,Math.floor(1000*wDone/(wAll||1))/10));
  let last=-1;J.forEach((j,i)=>{if(matches(j)&&!j.done)last=i});
  // A partial job reports work units, not seconds. Never extrapolate from its
  // fraction, queue wait, data loading or time spent in another tab.
  const waiting=Cache.pendingArgs?'存档有变化，等待更新':P.retrying?'计算中断，正在重试':'';
  const eta=waiting?null:estimateQueue(J,last,matches);
  return {running:true,done,total,pct,eta,waiting}};
function estimateQueue(jobs,last,matches){
  const samples=new Map(),cost=new Map();
  for(const j of jobs)if(j.done&&j.ms>0){
    if(!samples.has(j.k))samples.set(j.k,[]);
    samples.get(j.k).push(j.ms);
  }
  for(const [kind,times] of samples){
    if(times.length<3)continue;
    times.sort((a,b)=>a-b);
    const trim=Math.max(1,Math.floor(times.length/8)),mid=times.slice(trim,-trim);
    cost.set(kind,mid.reduce((sum,x)=>sum+x,0)/mid.length);
  }
  // Include work that blocks the requested page, even after reprioritization.
  const lanes=Array(WORKERS).fill(0);
  let end=0;
  const remaining=jobs.filter((j,i)=>!j.done&&(j.active||i<=last));
  remaining.sort((a,b)=>Number(!!b.active)-Number(!!a.active));
  for(const j of remaining){
    if(!cost.has(j.k))return null;
    const lane=lanes.indexOf(Math.min(...lanes)),expected=cost.get(j.k);
    lanes[lane]+=Math.max(expected*.1,expected-(j.elapsed||0));
    if(matches(j))end=Math.max(end,lanes[lane]);
  }
  return end>0?Math.ceil(end/1000):null;
}
function markDone(tag,ms){
  const p=Cache.prog,j=p.jobs?.find(x=>x.tag===tag&&!x.done);
  if(!j)return;
  j.done=true;j.active=false;
  if(Number.isFinite(ms)&&ms>0)j.ms=ms;
  p.wDone=(p.wDone||0)+j.w;
  p.pct=Math.min(100,Math.round(100*p.wDone/(p.wTotal||1)));
}
Cache.get=key=>Cache.byKey[key];
Cache.getTag=(tag,roster)=>{const key=Cache.byTag[tag],entry=key&&Cache.byKey[key];
  if(/^ugday$|^ug\||^lv\|ug:/.test(tag)&&(!roster?.current||!roster.matches(entry,tag)))return null;
  return entry||null};

const slots=[];const IDLE_TTL=180000;
function disarmIdle(slot){if(slot&&slot.idleTimer){clearTimeout(slot.idleTimer);slot.idleTimer=0}}
function armIdle(slot){if(!slot||!slot.worker||slot.busy)return;disarmIdle(slot);
  slot.idleTimer=setTimeout(()=>{slot.idleTimer=0;if(slot.busy||Cache.queue.length)return;
    clearTimeout(slot.wd);const oldW=slot.worker;try{if(oldW)oldW.terminate()}catch(e){}
    slot.worker=null;slot.gen=null;
    const idx=slots.indexOf(slot);if(idx>=0)slots.splice(idx,1);
    if(Cache.worker===oldW)Cache.worker=(slots[0]&&slots[0].worker)||null;
  },IDLE_TTL)}
function ensureWorker(slot){disarmIdle(slot);if(slot.worker)return slot.worker;
  try{const B=G.browser||G.chrome;const url=B&&B.runtime&&B.runtime.getURL?B.runtime.getURL('worker.js'):'worker.js';
    const w=slot.worker=new Worker(url);if(!Cache.worker)Cache.worker=w;
    w.onmessage=e=>{if(slot.worker===w)onMsg(e,slot)};w.onerror=w.onmessageerror=()=>{if(slot.worker===w)giveUp('Worker error')};return w}catch(e){slot.worker=null;return null}}
function terminateWorkers(){for(const slot of slots){clearTimeout(slot.wd);disarmIdle(slot);try{if(slot.worker)slot.worker.terminate()}catch(e){}slot.worker=null;}slots.length=0;Cache.worker=null;Cache.busy=false}
function softCancelWorkers(gen){for(const slot of slots){if(slot.worker&&slot.busy){try{slot.worker.postMessage({t:'cancel',gen})}catch(e){}}}}
// Progress messages do not extend the wall-clock budget. A completed result
// stays reusable even when the rest of a large batch needs another pass.
function watchdog(slot){
  clearTimeout(slot.wd);
  const run=Cache.prog;
  slot.wd=setTimeout(()=>{
    if(run!==Cache.prog||!run.running)return;
    saveStore(true);giveUp('本轮已到时间，已保留完成项',true);
  },Math.max(0,run.deadline-Date.now()));
}

let te=0;function tickEmit(){const n=Date.now();if(n-te>=35){te=n;emit()}}
let EXP={ug:300,ugday:1200,ugult:600,story:20,boss:300,bossUps:120,bossAlt:250,lv:500};try{Object.assign(EXP,JSON.parse(localStorage.getItem('pcp-ugexp')||'{}'))}catch(e){}
function onMsg(e,slot={}){const m=e.data;if(!m)return;
  if(m.gen!=null&&m.gen!==(Cache.gen||0)){
    if(m.t==='idle'||m.t==='fail'){clearTimeout(slot.wd);slot.busy=false;Cache.busy=slots.some(s=>s.busy);if(Cache.queue.length)pump();else armIdle(slot)}
    return;
  }
  if(m.t==='storyPreview'){
    Cache.storyPreview={...m.preview,tag:m.tag,gen:m.gen};
    G.dispatchEvent?.(new Event('pcp-story-preview'));return;
  }
  if(m.t==='prog'){watchdog(slot);const job=Cache.prog.jobs?.find(job=>job.tag===m.tag&&!job.done);
    if(job){job.fraction=Math.max(job.fraction||0,m.fraction||0);job.calls=m.calls;job.elapsed=m.elapsed;tickEmit()}return}
  if(m.t==='done'){const k1=(m.tag||'').split('|')[0];if(m.calls>20){EXP[k1]=Math.round((EXP[k1]||m.calls)*.3+m.calls*.7);try{localStorage.setItem('pcp-ugexp',JSON.stringify(EXP))}catch(x){}}Cache.frac=0}
  if(m.t==='done'&&m.res?.err){
    watchdog(slot);
    Cache.lastErr=Cache.lastErr||{};
    if(m.tag)Cache.lastErr[m.tag]={err:String(m.res.err),at:Date.now()};
    Cache.prog.done++;markDone(m.tag);
    console.warn('[PC规划器] 单项任务出错（已保留上次有效结果并继续其余队列）：',m.tag,m.res.err);
    tickEmit();return;
  }
  if(m.t==='done'){watchdog(slot);Cache.rev=(Cache.rev||0)+1;if(Cache.lastErr&&m.tag)delete Cache.lastErr[m.tag];Cache.byKey[m.key]={res:m.res,at:Date.now(),tag:m.tag};if(m.tag)Cache.byTag[m.tag]=m.key;trimResults();
    Cache.prog.done++;markDone(m.tag,m.elapsed);const lab=(m.tag||'').startsWith('ug|')?'地下 · '+(BIOME[m.tag.slice(3)]||m.tag):m.tag;Cache.prog.label=lab;saveStore(false,m.key,m.tag);if(m.tag==='ugday'||m.tag?.startsWith('ug|'))emit();else tickEmit()}
  if(m.t==='idle'||m.t==='fail'){clearTimeout(slot.wd);if(m.t==='fail'){giveUp(m.err||'计算出错');return}Cache.failCount=0;Cache.failed=false;slot.busy=false;Cache.busy=slots.some(s=>s.busy);pump();if(!Cache.queue.length&&!Cache.busy){Cache.prog.running=false;Cache.prog.label='';saveStore(true);emit();for(const s of slots)armIdle(s)}else if(!slot.busy)armIdle(slot)}}

let retryTimer=0;
Cache.failCount=0;Cache.failed=false;Cache.lastArgs=null;
function giveUp(why,limit=false){terminateWorkers();
  const args=Cache.lastArgs,attempt=args?.opts.attempt||0;
  if(!limit&&args&&attempt<2&&!G.document?.hidden&&Cache.prog.deadline>Date.now()+4500){
    Cache.busy=false;Cache.queue=[];Cache.gen=(Cache.gen||0)+1;
    Cache.prog.retrying=true;Cache.prog.label='计算中断，正在自动重试';
    clearTimeout(retryTimer);
    retryTimer=setTimeout(()=>{
      if(Cache.lastArgs===args&&!G.document?.hidden)Cache.schedule(args.snap,args.guides,args.meta,args.codeVer,{...args.opts,deadline:Cache.prog.deadline,force:1,attempt:attempt+1});
    },[1200,4000][attempt]);
    emit();return;
  }
  const onlyUg=(Cache.prog.jobs||[]).length>0&&(Cache.prog.jobs||[]).every(j=>/^ugday$|^ug\||^cur/.test(j.tag||''));
  Cache.busy=false;Cache.queue=[];Cache.failCount++;Cache.failed=true;Cache.prog.running=false;Cache.prog.label=onlyUg?'地下没算完':'部分后台计算未完成';Cache.prog.limited=limit;Cache.prog.err=why;emit();console.warn('[PC规划器] 后台计算停止：'+why)}
Cache.stop=()=>{clearTimeout(retryTimer);clearTimeout(Cache.deb);Cache.pendingArgs=null;Cache.gen=(Cache.gen||0)+1;terminateWorkers();Cache.busy=false;Cache.queue=[];Cache.frac=0;Cache.prog.running=false;Cache.prog.label='已停止';Cache.failCount=0;Cache.failed=true;Cache.prog.err='你点了停止';emit()};
// P-07：切页/换目标/隐藏时的软取消——停掉待跑队列并通知 Worker 早停，保留常驻 Worker 60s 复用，不标用户停止错误
Cache.cancel=(immediate=false)=>{clearTimeout(retryTimer);clearTimeout(Cache.deb);Cache.pendingArgs=null;Cache.gen=(Cache.gen||0)+1;if((immediate||G.document?.hidden)&&Cache.busy)terminateWorkers();else softCancelWorkers(Cache.gen);Cache.queue=[];Cache.frac=0;Cache.prog.running=false;Cache.prog.label='';for(const s of slots)if(!s.busy)armIdle(s);emit()};
Cache.retry=()=>{Cache.failCount=0;Cache.failed=false;const a=Cache.lastArgs;if(a)Cache.schedule(a.snap,a.guides,a.meta,a.codeVer,{...a.opts,deadline:0,attempt:0,force:1})};
function pump(){
  while(Cache.queue.length){let slot=slots.find(s=>!s.busy);if(!slot&&slots.length<WORKERS){slot={worker:null,busy:false,gen:null,idleTimer:0};slots.push(slot)}if(!slot)break;
    const batch=Cache.queue.shift(),w=ensureWorker(slot);if(!w){giveUp('计算线程启动失败');return}
    const active=Cache.prog.jobs?.find(j=>!j.done&&!j.active&&j.tag===batch.jobs[0].tag);
    if(active)active.active=true;
    slot.busy=true;Cache.busy=true;watchdog(slot);
    const msg={t:'run',id:++Cache.qid,gen:Cache.gen||0,base:batch.base,ver:batch.ver,jobs:batch.jobs,profile:PROFILE};
    msg.deadline=Cache.prog.deadline;msg.remaining=Cache.queue.length+1;if(slot.gen!==msg.gen){msg.snap=batch.snap;slot.gen=msg.gen}try{w.postMessage(msg)}catch(_){giveUp('计算任务发送失败');return}
  }
}

Cache.invalidateAll=()=>{
  nativeRoute176=null;idleBossCache579=null;idleBossSingle579=null;
  try{(G.browser||G.chrome)?.storage?.local?.remove?.(['pcpRoute176v026','pcpMorningUg026','pcpBossCache579','pcpBossIdle575'])?.catch?.(()=>{})}catch{}
  morningRoute689=null;
  clearTimeout(retryTimer);clearTimeout(Cache.deb);Cache.pendingArgs=null;
  Cache.gen++;terminateWorkers();Cache.queue=[];Cache.lastArgs=null;
  Cache.byKey={};Cache.byTag={};Cache.rev=(Cache.rev||0)+1;
  epoch884=Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);
  pending884={...batch884(),reset:true};seen884++;
  Cache.failed=false;Cache.failCount=0;saveStore(true);
};
Cache.gen=0;Cache.deb=0;Cache.pendingArgs=null;
// 存档变了：如果后台正在算，先停掉旧的（不让两个计算同时跑），短暂合并相邻的存档更新
const schedule0=(snap,guides,meta,codeVer,opts={},prepared=null)=>{
  if(!snap||!G.PCJ)return {need:0,cached:0};
  clearTimeout(retryTimer);Cache.lastArgs={snap,guides,meta,codeVer,opts:{...opts,force:0}};if((Cache.failCount>=2||Cache.prog.limited&&Cache.runSig===Cache.nextSig)&&!opts.force)return {need:0,cached:0,stopped:1};
  const ver=PCJ.verOf(meta,codeVer);PCJ._ver=ver;Cache.runSig=Cache.nextSig||sigOf(snap,meta,codeVer);
  const jobs=opts.jobs||PCJ.allJobs(snap,guides);
  // Only the synchronous call below supplies prepared keys. Debounce, retry
  // and subsequent snapshots always recompute from their own current inputs.
  if(prepared&&(prepared.ver!==ver||prepared.day!==G.PCP?.ugDate?.()))prepared=null;
  const need=[],SH=prepared?null:PCC.shinyCtx(snap);
  const roster=prepared?prepared.roster:jobs.some(PCJ.usesUgRoster)?PCP.ugRoster(snap):null;
  const batch={};
  for(const [i,job] of jobs.entries()){
    if(roster&&!roster.current&&PCJ.usesUgRoster(job))continue;
    const [tag,key]=prepared?prepared.pairs[i]:[PCJ.tagOf(job),PCJ.keyOf(job,snap,SH,ver,roster,batch)];
    const sameRoute=e=>e&&(!e.res?.route||
      (e.res.search?.mode||'standard')===(snap.ugSearch||'standard')&&
      !!e.res.fixedPlan252===!!(job.fixed252&&snap.under?.seqKnown252!==false&&Number.isSafeInteger(snap.under?.seq)));
    const morningEntry=tag==='ugday'&&roster&&!Cache.byKey[key]&&[nativeRoute176,morningRoute689].find(r=>
      r&&r.version===codeVer&&r.day===roster?.day&&r.owner&&r.owner===PCP.ugOwner(snap)&&
      !r.entry?.res?.budgetLimited&&!r.entry?.res?.over&&!r.entry?.res?.none&&Array.isArray(r.entry?.res?.route)&&
      r.entry.res.route.length===roster.runs&&sameRoute(r.entry)&&roster.matches(r.entry,tag))?.entry;
    if(morningEntry){
      // A morning route can seed a full plan, but lacks training and alternate zones.
      if(job.routeOnly||morningEntry.res.train)Cache.byKey[key]={...morningEntry,at:Date.now()};
      else if(morningEntry.res.route){
        Cache.byKey[key]={...morningEntry,at:Date.now(),partial:true};
        Cache.byTag[tag]=key;Cache.rev=(Cache.rev||0)+1;
      }
    }
    if(job.k==='boss'&&job.noUps&&!Cache.byKey[key]){
      const idleBoss=matchIdleBoss579(tag,snap,codeVer,job.mode575||null);
      if(idleBoss){
        Cache.byKey[key]={res:idleBoss.res,at:idleBoss.at||Date.now(),tag,idle579:1};
        Cache.byTag[tag]=key;Cache.rev=(Cache.rev||0)+1;saveStore(false,key,tag);
      }
    }
    const hit=Cache.byKey[key];if(hit&&!hit.partial&&hit.res&&!hit.res.err&&PCC.bossMatches(tag,snap,hit.res)&&
      PCC.bossCached674(job,snap,hit.res)&&(!PCJ.usesUgRoster(job)||roster.matches(hit,tag))){
      if(Cache.byTag[tag]!==key||hit.stale){
        if(hit.stale)delete hit.stale;
        Cache.rev=(Cache.rev||0)+1;Cache.byTag[tag]=key;saveStore(false,key,tag);
      }
      continue}
    // 存档变了：旧结果先留着给页面立刻显示（标 stale），后台只重算有变化的部分
    const oldK=Cache.byTag[tag];const old=oldK&&Cache.byKey[oldK];
    if(old&&old.res&&!old.res.err&&!(old.partial&&oldK===key)){Cache.byKey[oldK]={...old,stale:1,at:old.at};if(PCJ.usesUgRoster(job))saveStore(false,oldK)}
    const warm=tag==='ugday'&&hit?.partial&&roster?.matches(hit,tag);
    need.push({job:warm?{...job,warm:hit.res}:job,key,tag,label:LABEL(job)})}
  if(!need.length){
    Cache.failed=false;Cache.failCount=0;
    if(Cache.busy||Cache.queue.length){Cache.gen++;softCancelWorkers(Cache.gen);Cache.queue=[]}
    Cache.prog={total:0,done:0,label:'',running:false};emit();return {need:0,cached:jobs.length}}
  const JP={bossCur:0,cur:0,story:0,bossUps:1,bossAlt:1,ugday:2,ugult:3,ug:3,boss:4,lv:5,theo:6};need.sort((a,b)=>(JP[a.job.k]??5)-(JP[b.job.k]??5));
  Cache.failed=false;
  Cache.prog={deadline:opts.deadline||Date.now()+29000,total:need.length,done:0,label:need[0].label,running:true,t0:Date.now(),wDone:0,wTotal:need.reduce((a,j)=>a+jobW(j.tag),0),jobs:need.map(j=>({tag:j.tag,k:j.job.k,w:jobW(j.tag),done:false}))};emit();
  const B=G.browser||G.chrome;const base=B&&B.runtime&&B.runtime.getURL?B.runtime.getURL('data/'):(G.PCP_DATA_BASE||'data/');
  // shinyCtx uses capture date and trade origin when reconstructing legacy
  // shiny dex entries; preserve them in the worker snapshot too.
  // Reuse the same account-scoped key in the worker and in the foreground.
  const withOwner=need.some(({job})=>job.k==='story'||job.k.startsWith('boss')||job.goal?.startsWith('boss:')||job.scope==='boss');
  const slim={...(withOwner?{seed:snap.seed}:{}),ugGoal:snap.ugGoal,...(snap.ugGem745?{ugGem745:snap.ugGem745}:{}),...(snap.ugStart!=null?{ugStart:snap.ugStart}:{}),travelTo:snap.travelTo,linkSide:snap.linkSide,towerInput:snap.towerInput,bossWeather:snap.bossWeather,bossNight:!!snap.bossNight,mons:snap.mons.map(m=>({towerRegion:m.towerRegion??m.reg,u:m.u,i:m.i,l:m.l,r:m.r,s:m.s,c:m.c,o:m.o,x:m.x||0,b:m.b||null,taste:m.taste||null,fav:m.fav?1:0,w:m.w||'box',
    ...(m.sb!=null?{sb:m.sb}:{}),...(m._o?{_o:m._o}:{}),...(m.statMult!=null?{statMult:m.statMult}:{}),
    ...(snap.client640&&m.god736!=null?{god736:m.god736,...(m.godAway736?{godAway736:true}:{})}:{}),
    ...(m.borrowed?{borrowed:true}:{}),...(m.lent?{lent:true}:{}),...(m.link89?{link89:true}:{})})),dexShiny:snap.dexShiny||[],dexCaught:snap.dexCaught||[],elite:snap.elite||null,cur:snap.cur||null,under:snap.under,story:snap.story||null,training:snap.training||null,team:snap.team,buddy:snap.buddy,mega:snap.mega};
  if(snap.client640){
    slim.client640=true;
    if(snap.client641)slim.client641=true;
    if(snap.god736)slim.god736=snap.god736;
    if(snap.world736&&need.some(({job})=>PCJ.usesWorld736(job)))slim.world736=snap.world736;
  }else if(snap.legacyBoss677)slim.legacyBoss677=true;
  if(roster){
    // The foreground and the worker must reserve the identical six members.
    slim.seed=snap.seed;
    if(snap.ugSearch)slim.ugSearch=snap.ugSearch;
    slim.release106=snap.release106;slim.zoneTeam218=snap.zoneTeam218;
    slim.program8=snap.program8?{day:snap.program8.day,mega:snap.program8.mega}:null;
    if(snap.megaPick640)slim.megaPick640=snap.megaPick640;
    const weekly=snap.client640?PCP.megaEvent417(snap.program8,snap.program8?.day,snap)?.id:slim.program8?.mega;
    slim.eventTeams=Object.fromEntries(Object.entries(snap.eventTeams||{}).filter(([key])=>key.startsWith('under:')||key==='zone:'+weekly));
    slim.candy={run:{mons:snap.candy?.run?.mons||[]}};
  }
  // Preserve only requested zone presets. Without this the worker compares
  // the main party, then the page rejects its result for a different lineup.
  for(const {job} of need){
    if(!job.k.startsWith('boss')||!job.bid)continue;
    const bid=+job.bid,active=+snap.cur?.foe===bid;
    const key=active&&snap.cur.zone!=null?'zone:'+snap.cur.zone:PCC.bossPresetKey646(bid);
    if(snap.eventTeams?.[key]?.length)(slim.eventTeams??={})[key]=snap.eventTeams[key];
    if(active&&snap.zoneRoad?.length)slim.zoneRoad=snap.zoneRoad;
    if(snap.candy?.run?.mons?.length)slim.candy={run:{mons:snap.candy.run.mons}};
    const loan=PCC.raidIds417(snap,bid)?.find(u=>String(u).startsWith('f:'));
    if(loan||PCJ.MEGA_RAID_IDS?.includes(bid))slim.seed=snap.seed;
    if(loan&&snap.zoneCopies507){
      const id=PCP.inputHash(loan),copy=snap.zoneCopies507.copies?.[id];
      if(copy)(slim.zoneCopies507??={day:snap.zoneCopies507.day,copies:{}}).copies[id]=copy;
    }
  }
  Cache.gen=(Cache.gen||0)+1;softCancelWorkers(Cache.gen);Cache.queue=[];for(let i=0;i<need.length;i++)Cache.queue.push({base,snap:slim,ver,jobs:[{...need[i],expected:EXP[need[i].job.k]}]});
  pump();return {need:need.length,cached:jobs.length-need.length}};

const sigOf=(snap,meta,codeVer)=>{try{const ver=PCJ.verOf(meta,codeVer);const st602=PCP.ugStart?.(snap)||0;if(snap&&snap._calcSig)return snap._calcSig+'|'+ver+'|'+PCP.ugDate()+'|'+PCP.ugGoal(snap)+'|'+PCP.gemKey745(snap)+(st602?'|s'+st602:'')+'|'+PCP.programKey106(snap.program8)+'|'+(snap.release106||'');return PCJ.keyOf({k:'lv',goal:'sig'},snap,PCC.shinyCtx(snap),ver)+'|'+PCP.ugRoster(snap).stamp()}catch(e){return null}};
Cache.schedule=(snap,guides,meta,codeVer,opts={})=>{
  if(!snap||!G.PCJ)return {need:0,cached:0};
  const previous=Cache.lastArgs?.snap;
  if(previous&&opts.jobs?.some(job=>{const tag=PCJ.tagOf(job);return PCC.bossStage(tag,snap)!==PCC.bossStage(tag,previous)}))opts={...opts,force:1};
  // On the boss page, incidental snapshot changes (XP, wild counter) should
  // leave a running batch alone when every simulation input is identical.
  const bosses=opts.jobs?.length&&opts.jobs.every(j=>j.k.startsWith('boss'));
  let sg,prepared;
  if(opts.jobs?.length){
    const day=G.PCP?.ugDate?.();
    const roster=opts.jobs.some(PCJ.usesUgRoster)?PCP.ugRoster(snap):null;
    const sh=PCC.shinyCtx(snap),v=PCJ.verOf(meta,codeVer),batch={};
    const pairs=opts.jobs.map(j=>[PCJ.tagOf(j),PCJ.keyOf(j,snap,sh,v,roster,batch)]);
    sg=JSON.stringify(pairs);
    // Theoretical jobs also set battle tiers as a side effect of keyOf.
    if(!opts.jobs.some(j=>j.k==='theo'))prepared={day,ver:v,roster,pairs};
  }else sg=sigOf(snap,meta,codeVer);
  if(Cache.busy&&Cache.prog.running&&!Cache.pendingArgs&&!opts.debounced&&sg&&sg===Cache.runSig&&(!opts.force||bosses||opts.jobs?.every(j=>j.k==='story')))return {need:0,cached:0,same:1};
  Cache.nextSig=sg;
  // A running synchronous worker cannot process a cancel message until it
  // finishes. Stop obsolete simulations immediately on a chapter change.
  if(opts.jobs?.length===1&&opts.jobs[0].k==='story'&&(opts.force||sg!==Cache.runSig)){
    if(Cache.busy&&sg!==Cache.runSig)terminateWorkers();
    opts={...opts,force:1};
  }
  if(!opts.force&&Cache.pendingArgs&&!opts.debounced){
    Cache.pendingArgs=[snap,guides,meta,codeVer,opts];
    return {need:0,cached:0,debounced:1};
  }
  // P-07: 软取消正在跑的旧批次，不销毁常驻 Worker（保留 4MB JSON 与 passMemo），闲置 60s 再回收。
  // A matching underground signature is already handled by the fast path above.
  // Do not force-cancel and restart the worker for every incidental save pulse.
  if(opts.jobs?.some(job=>job.k==='ugday')&&!opts.debounced&&sg!==Cache.runSig)opts={...opts,force:1};
  if(opts.force){clearTimeout(Cache.deb);Cache.pendingArgs=null}
  if(Cache.busy&&!opts.debounced&&!Cache.failed&&!opts.force){Cache.gen=(Cache.gen||0)+1;softCancelWorkers(Cache.gen);Cache.queue=[];
    Cache.pendingArgs=[snap,guides,meta,codeVer,opts];clearTimeout(Cache.deb);Cache.prog.label='存档变了，等一会儿重新算';emit();
    Cache.deb=setTimeout(()=>{const a=Cache.pendingArgs;Cache.pendingArgs=null;if(a)schedule0(a[0],a[1],a[2],a[3],{...(a[4]||{}),debounced:1})},320);
    return {need:0,cached:0,debounced:1}}
  return schedule0(snap,guides,meta,codeVer,opts,prepared)};
// 你正在看的那只首领：把它的后台任务挪到队伍最前面，下一个就算它
Cache.prioritize=tag=>{const i=Cache.queue.findIndex(b=>b.jobs&&b.jobs.some(j=>j.tag===tag));if(i>0){const [x]=Cache.queue.splice(i,1);Cache.queue.unshift(x);const J=Cache.prog.jobs||[];const k=J.findIndex(j=>j.tag===tag&&!j.done);if(k>0){const [y]=J.splice(k,1);J.unshift(y)}}return i>=0};
// 换到哪一页，就先算那一页要的（首领页先算首领，地下页先算地下）；正在算的那一个不打断
Cache.prioritizeKind=kinds=>{const pre=t=>kinds.some(k=>(t||'').split('|')[0]===k);const a=[],b=[];for(const x of Cache.queue)(x.jobs&&x.jobs.some(j=>pre(j.tag))?a:b).push(x);Cache.queue=a.concat(b);
  const J=Cache.prog.jobs||[];const ja=J.filter(j=>pre(j.tag)),jb=J.filter(j=>!pre(j.tag));Cache.prog.jobs=ja.concat(jb)};
Cache.profile=PROFILE;Cache.ready=loadStore;
Cache.BIOME=BIOME;Cache.LABEL=LABEL;
// Fixed relative weights are only for the bar. ETA uses this run's samples.
const JWDEF={ug:1.2,ugday:6,ugult:1.5,story:0.15,boss:1,bossUps:0.2,bossAlt:0.8,cur:1,lv:2};
function jobW(tag){return JWDEF[(tag||'').split('|')[0]]||1}
G.PCP_CACHE=Cache;
})(typeof window!=='undefined'?window:globalThis);
