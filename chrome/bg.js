/* 后台：工具栏图标打开规划器；到点提醒（chrome.alarms + 系统通知 = Windows 右下角弹窗）。
   只读扩展自己存的快照和提醒设置；不碰游戏、不点、不吃树果。 */
const B=globalThis.browser||globalThis.chrome;
if(typeof importScripts==='function')try{importScripts('reminders.js')}catch(e){bgSwallow588('import.reminders',e)}
if(typeof importScripts==='function'&&typeof document==='undefined')try{importScripts('drive-auto.js','vault.js')}catch(e){bgSwallow588('import.vault',e)}
if(typeof importScripts==='function')try{if(typeof PCJ==='undefined')importScripts('combat-core569.js','core.js','calc.js','compute.js')}catch(e){bgSwallow588('import.calc',e)}
if(typeof importScripts==='function')try{if(typeof PCF==='undefined'||typeof PCB==='undefined')importScripts('bloc.js','cf.js')}catch(e){bgSwallow588('import.candy',e)}
if(typeof importScripts==='function')try{if(typeof PCT==='undefined')importScripts('engine-data570.js','tower-engine.js','tower.js')}catch(e){bgSwallow588('import.tower',e)}
try{if(typeof PCP_SYNC==='undefined'&&typeof importScripts==='function')importScripts('sync-targets.js','sync.js')}catch(e){bgSwallow588('import.sync',e)}
(B.browserAction||B.action).onClicked.addListener(()=>B.tabs.create({url:B.runtime.getURL('planner.html')}));
const P=k=>new Promise(resolve=>{
  const fail=e=>{bgSwallow588('storage.get',e);resolve({})};
  try{
    const cb=o=>{const e=B.runtime.lastError;if(e)fail(e);else resolve(o||{})};
    const q=globalThis.browser?B.storage.local.get(k):B.storage.local.get(k,cb);
    if(q?.then)q.then(o=>resolve(o||{}),fail);
  }catch(e){fail(e)}
});
const script431=B.runtime.id==='pcplanner-userscript';
const diskBuild431=!script431&&B.runtime.getManifest().manifest_version!==2;
const validVersion431=v=>typeof v==='string'&&/^\d{1,5}(?:\.\d{1,5}){1,3}$/.test(v);
let publicCheckedAt=-Infinity,publicBusy211=false,pubState211=null,publicResult211="idle";
let fetchingNotes=false,notesAttempt211=-Infinity;
// Start conservatively until the persisted pause state is known. Changes received
// while the initial read is pending take precedence over that stale result.
let BG_PAUSED=true,BG_REV=0,RQ=0;const BG_TIMERS=new Set(),BG_WORKERS=new Set();
const bgTimer=(fn,ms)=>{if(BG_PAUSED)return 0;const id=setTimeout(()=>{BG_TIMERS.delete(id);if(!BG_PAUSED)fn()},ms);BG_TIMERS.add(id);return id};
async function clearPlannerAlarms(){if(!B.alarms)return;const rev=BG_REV;try{const all=await B.alarms.getAll();if(!BG_PAUSED||rev!==BG_REV)return;for(const a of all)if(BG_PAUSED&&rev===BG_REV&&(a.name==='pcp-upd'||a.name==='pcp-pubver'||a.name.startsWith('pcp|')))await B.alarms.clear(a.name)}catch(e){bgSwallow588('alarms.clear',e)}}
async function startBackground(){
  if(BG_PAUSED)return;
  const rev=BG_REV;
  if(diskBuild431)bgTimer(checkDisk,5000);
  if(script431||!B.alarms){bgTimer(pollPublic,8000);return}
  const alarms=await B.alarms.getAll();
  if(BG_PAUSED||rev!==BG_REV)return;
  if(diskBuild431&&!alarms.some(alarm=>alarm.name==='pcp-upd'))bgWatch588('alarms.disk.create',()=>B.alarms.create('pcp-upd',{periodInMinutes:5}));
  if(!alarms.some(alarm=>alarm.name==='pcp-pubver'&&alarm.periodInMinutes===5))bgWatch588('alarms.public.create',()=>B.alarms.create('pcp-pubver',{periodInMinutes:5}));
  bgTimer(checkPublic,8000);
  await reschedule();
  refreshPad();
}
function pollPublic(){bgTimer(pollPublic,5*60*1000);checkPublic()}
function applyBackgroundPause(value){if(BG_REV&&BG_PAUSED===!!value)return;BG_PAUSED=!!value;BG_REV++;if(BG_PAUSED){for(const req of [...simRequests])req.stop('paused');for(const id of BG_TIMERS)clearTimeout(id);BG_TIMERS.clear();RQ=0;for(const cancel of [...BG_WORKERS])cancel();if(typeof killBgWorkers==='function')killBgWorkers();clearPlannerAlarms();refreshPad()}else startBackground().catch(e=>bgSwallow588('alarms.start',e))}
try{B.storage.onChanged.addListener((c,a)=>{if(a==='local'&&c.pcpPaused)applyBackgroundPause(!!c.pcpPaused.newValue);if(a==='local'&&pubState211)for(const k of ['pcpPubUpdate','pcpPubError'])if(c[k])pubState211[k]=c[k].newValue})}catch(e){bgSwallow588('storage.pause',e)}
const pauseAtBoot=BG_REV;const BG_READY=P('pcpPaused').then(o=>{if(BG_REV===pauseAtBoot)applyBackgroundPause(!!o.pcpPaused)});
async function bgActive(){await BG_READY;return !BG_PAUSED}


let MEGA=null;
async function megaData(){
  if(MEGA)return MEGA;
  const json=async name=>{
    try{return await (await fetch(B.runtime.getURL('data/'+name+'.json'))).json()}
    catch(e){bgSwallow588('data.'+name,e);return null}
  };
  const [mega,route,wx,species]=await Promise.all(['mega','route','wx','species'].map(json));
  if(!mega)return null;
  const sp=species&&Object.fromEntries(Object.entries(species.sp||{}).map(([k,v])=>[k,{n:v?.n}]));
  const data={mega,route,wx,species:sp?{sp}:null};
  if(route&&wx)MEGA=data;
  return data;
}
// Read the initial snapshot once. Storage events own subsequent updates.
const BMEM={},remKeys705=['pcpSnap','pcpRem'];
let remBoot705,remData705;
try{B.storage.onChanged.addListener((c,a)=>{
  if(a==='local')for(const k of remKeys705)if(c[k])BMEM[k]=c[k].newValue;
})}catch(e){bgSwallow588('storage.reminders',e)}
async function load(){
  // The alarm and startup may both be the first reader. Preserve any
  // notification that reached us before the initial storage read completed.
  await (remBoot705??=P(remKeys705).then(o=>{
    for(const k of remKeys705)if(!(k in BMEM))BMEM[k]=o[k];
  }));
  const data=await (remData705??=megaData().finally(()=>{remData705=null}));
  return {snap:BMEM.pcpSnap,prefs:PCR.norm(BMEM.pcpRem),data};
}
// 0.2.9.6：存档快照变了但提醒时刻没变，就不再把几百个闹钟全删了重建
// P-14：删除 1 分钟轮询 pcp|tick（省下每天 1,440 次无意义后台唤醒），事件本身已按精确时刻 pcp|ev| 调度。
let RSIG=null,RDEP=null,remRevision884=0,notifyIssue884='';
async function notifyAccess884(){
  if(!B.notifications?.create||!B.alarms||B.runtime?.id==='pcplanner-userscript')return 'unavailable';
  if(B.notifications.getPermissionLevel)try{
    if(await B.notifications.getPermissionLevel()!=='granted')return 'denied';
  }catch(e){bgSwallow588('notify.permission',e);return 'unavailable'}
  return '';
}
async function reschedule(){
  try{await scheduleAlarms588()}catch(e){RDEP=RSIG=null;notifyIssue884='schedule';bgSwallow588('alarms.schedule',e)}
}
async function scheduleAlarms588(){if(!B.alarms||!await bgActive())return;const rev=BG_REV;const {snap,prefs,data}=await load();if(BG_PAUSED||rev!==BG_REV)return;const now=Date.now();
  // Only inputs used by PCR.events affect an alarm. A battle or an
  // underground dispatch never changes a timer by itself.
  const dep=JSON.stringify([rev,PCR.eventInputs(snap,prefs,true),!!data?.mega,Math.floor(now/3600000)]);
  if(dep===RDEP&&RSIG!==null)return;
  const revision=++remRevision884,stale=()=>BG_PAUSED||rev!==BG_REV||revision!==remRevision884;
  const access=prefs.notify?await notifyAccess884():'off';
  if(stale())return;
  // One wakeup serves every event at that instant. An October week in
  // Paris can last 169 hours, so include that next Tuesday as well.
  const want=[];
  if(!access)for(const e of PCR.events(snap,prefs,data,now)){
    if(!(e.at>now)||e.at>now+169*3600000||want.at(-1)?.at===e.at)continue;
    want.push(e);if(want.length===200)break;
  }
  const sig=rev+'|'+want.map(e=>e.key+'@'+e.at).join(',');const all=await B.alarms.getAll();if(stale())return;
  if(all.some(a=>a.name==='pcp|tick'))await B.alarms.clear('pcp|tick');
  const keep=new Set(want.map(e=>'pcp|ev|'+e.key));
  for(const a of all)if(!stale()&&a.name.startsWith('pcp|ev|')&&!keep.has(a.name))await B.alarms.clear(a.name);
  if(stale())return;
  const have=new Map(all.map(a=>[a.name,a.scheduledTime])),pending=[];
  for(const e of want){const name='pcp|ev|'+e.key;if(have.get(name)!==e.at)pending.push(B.alarms.create(name,{when:e.at}))}
  if(pending.length)await Promise.all(pending);
  if(stale())return;
  RDEP=dep;RSIG=sig;
  if(notifyIssue884==='schedule')notifyIssue884='';
}
// A ball count is a live observation, not a clock alarm. Only the first
// observation of a target enters the serialized pcpSent transaction.
let padKey='',padRetryAt=0,shownPad=null,notifyRevision=0;
function currentPad(){
  if(BG_PAUSED||script431||!BMEM.pcpSnap?.rst?.padDay)return;
  const p=PCR.norm(BMEM.pcpRem);
  return p.notify?PCR.padEvent(BMEM.pcpSnap,p):undefined;
}
function clearPad(id=shownPad?.id){
  if(!id)return;
  if(shownPad?.id===id){
    clearTimeout(shownPad.timer);BG_TIMERS.delete(shownPad.timer);shownPad=null;
  }
  if(B.notifications?.clear)bgWatch588('notify.clear',()=>B.notifications.clear(id));
}
function refreshPad(){
  const e=currentPad(),key=e?.key||'';
  if(shownPad&&(shownPad.key!==key||shownPad.n!==BMEM.pcpSnap?.bossN))clearPad();
  if(key===padKey&&(!padRetryAt||Date.now()<padRetryAt))return;
  padKey=key;padRetryAt=0;
  if(key)fire().catch(err=>{if(padKey===key)padRetryAt=Date.now()+5000;bgSwallow588('alarms.fire',err)});
}
function padReceipt(e,snap,ok,valid,job){
  const id='pcp-'+e.key;
  if(!valid||currentPad()?.key!==e.key||Date.now()>=e.endMs){
    if(ok)clearPad(id);
    return false;
  }
  if(BMEM.pcpSnap.bossN!==snap.bossN){
    if(ok)clearPad(id);
    job.again=true;
    return false;
  }
  if(!ok){padRetryAt=Date.now()+5000;return false}
  padRetryAt=0;
  shownPad={id,key:e.key,n:snap.bossN,timer:bgTimer(()=>clearPad(id),Math.max(0,e.endMs-Date.now()))};
  return true;
}
async function bgNotify(id,opts,valid,snap,kind){
  // Firefox may reject requireInteraction. Keep the same notification id
  // on fallback, and never save a receipt for a rejected request.
  try{return await B.notifications.create(id,opts)===id}
  catch(e){bgSwallow588('notify.create',e)}
  try{
    const current=await load();
    if(!valid()||!current.prefs.notify||!current.prefs.on[kind]||!current.snap||
      current.snap.seed?.id!==snap.seed?.id||current.snap.seed?.since!==snap.seed?.since)return false;
    if(kind==='pad'&&(current.snap.bossN!==snap.bossN||'pcp-'+currentPad()?.key!==id))return false;
    const fallback={...opts};delete fallback.requireInteraction;
    return await B.notifications.create(id,fallback)===id;
  }catch(e){bgSwallow588('notify.retry',e);return false}
}
// Alarms created by older builds can still arrive together. Serialize the
// read and write of pcpSent, then arm tomorrow even without a new save.
let firing705=null;
async function fire(){
  if(firing705){firing705.again=true;return}
  const job=firing705={};
  try{
    do{
      job.again=false;
      try{await fireDue705(job)}finally{if(!BG_PAUSED)await reschedule()}
    }while(job.again);
  }finally{firing705=null}
}
async function fireDue705(job){
  if(!await bgActive())return;
  const rev=BG_REV,permission=notifyRevision,o=await P('pcpSent');
  const valid=()=>!BG_PAUSED&&rev===BG_REV&&permission===notifyRevision;
  if(!valid())return;
  const {data}=await load();
  if(!valid()||!BMEM.pcpSnap||!PCR.norm(BMEM.pcpRem).notify||await notifyAccess884())return;
  // A permission prompt can outlive a toggle, a throw, or an account.
  const snap=BMEM.pcpSnap,prefs=PCR.norm(BMEM.pcpRem);
  if(!valid()||!prefs.notify||!snap)return;
  const sent=o.pcpSent||{},pending=[];let ch=false;
  const now=Date.now();job.again=false;
  for(const e of PCR.due(PCR.events(snap,prefs,data,now),now)){
    if(sent[e.key]||(e.legacyKey&&sent[e.legacyKey])||now-e.at>20*60000)continue;
    const opts={type:'basic',iconUrl:B.runtime.getURL('icon-96.png'),title:e.title,message:e.body,priority:e.urgent?2:0,requireInteraction:!!e.urgent&&e.kind!=='pad'};
    pending.push(bgNotify('pcp-'+e.key,opts,valid,snap,e.kind).then(ok=>{
      if(e.kind==='pad')ok=padReceipt(e,snap,ok,valid(),job);
      if(ok){sent[e.key]=now;ch=true}
      return ok;
    }));
  }
  if(pending.length){const results=await Promise.all(pending);if(valid())notifyIssue884=results.every(Boolean)?'':'failed'}
  for(const k of Object.keys(sent))if(now-sent[k]>3*864e5){delete sent[k];ch=true}
  if(ch)await B.storage.local.set({pcpSent:sent})}
if(B.alarms)B.alarms.onAlarm.addListener(a=>{if(a.name&&a.name.startsWith('pcp|'))fire().catch(e=>bgSwallow588('alarms.fire',e))});
// A stream of saves must not keep moving the first update into the future.
try{B.storage.onChanged.addListener((c,a)=>{
  if(a==='local'&&(c.pcpSnap||c.pcpRem))refreshPad();
  if(!BG_PAUSED&&!RQ&&a==='local'&&(c.pcpSnap||c.pcpRem))
    RQ=bgTimer(()=>{RQ=0;return reschedule()},2000);
})}catch(e){bgSwallow588('storage.reschedule',e)}
// 扩展刚装上/重新载入后：把新版本脚本注入已经打开的游戏页（不刷新游戏页）；如果是点「更新」触发的，再让页面把规划器打开
// 更新或重新载入后，已经开着的游戏页里还是旧脚本（连不上扩展了）。这里先问一声「你还在吗」，没人应答才把脚本重新放进去；
// 刚更新完会隔几秒再查两次，之后切回游戏页、每 5 分钟也会顺手查一次，所以不用重启浏览器、也不用刷新游戏页。
// The installed manifest is the single source of truth for both loading paths.
function gameFiles200(manifest){
  return manifest.content_scripts?.find(x=>x.matches?.includes('https://pokecatch-online.app/*'))?.js||[];
}
const pendingTabs200=new Map(),injected709=new Map();
const injectionKey709=id=>'pcpInject709.'+id;
async function alive(id){
  let timer;
  try{
    // A stalled tab is not evidence that its content script is missing.
    const timeout=new Promise(r=>{timer=setTimeout(()=>r(null),1800)});
    return await Promise.race([timeout,Promise.resolve(B.tabs.sendMessage(id,{pcp:'ping'}))
      .then(r=>!!r&&r.v===B.runtime.getManifest().version)]);
  }catch(e){bgSwallow588('tabs.ping',e);return false}
  finally{clearTimeout(timer)}
}
async function lastInjection709(id){
  if(injected709.has(id))return injected709.get(id);
  const key=injectionKey709(id);
  try{return (await B.storage?.session?.get(key))?.[key]}
  catch(e){bgSwallow588('tabs.stamp',e);return null}
}
function forgetInjection709(id){
  pendingTabs200.delete(id);injected709.delete(id);
  if(B.storage?.session)bgWatch588('tabs.forget',()=>B.storage.session.remove(injectionKey709(id)));
}
B.tabs?.onRemoved?.addListener(forgetInjection709);
B.tabs?.onUpdated?.addListener((id,info,tab)=>{
  if(info.status==='loading'&&(pendingTabs200.has(id)||injected709.has(id)||tab?.url?.startsWith('https://pokecatch-online.app/')))
    forgetInjection709(id);
});
async function ensureTab(t){
  if(!t||t.id==null||t.discarded||t.status==='loading'||!/^https:\/\/pokecatch-online\.app\//.test(t.url||''))return false;
  if(pendingTabs200.has(t.id))return pendingTabs200.get(t.id);
  const rev=BG_REV,current=()=>rev===BG_REV&&!BG_PAUSED&&pendingTabs200.get(t.id)===job;
  const job=(async()=>{
    if(!await bgActive()||!current())return false;
    const status=await alive(t.id);
    if(status!==false||!current())return status===true&&current();
    const manifest=B.runtime.getManifest(),files=gameFiles200(manifest);
    const stamp=await lastInjection709(t.id);
    if(!current()||!files.length||stamp?.v===manifest.version&&Date.now()-stamp.at<300000)return false;
    if(B.scripting?.executeScript)await B.scripting.executeScript({target:{tabId:t.id},files});
    else for(const file of files){
      if(!current())return false;
      await B.tabs.executeScript(t.id,{file});
    }
    if(!current())return false;
    const next={at:Date.now(),v:manifest.version};
    injected709.set(t.id,next);
    if(B.storage?.session)bgWatch588('tabs.remember',()=>B.storage.session.set({[injectionKey709(t.id)]:next}));
    return await alive(t.id)===true&&current();
  })().catch(e=>{bgSwallow588('tabs.inject',e);return false});
  pendingTabs200.set(t.id,job);
  try{return await job}finally{if(pendingTabs200.get(t.id)===job)pendingTabs200.delete(t.id)}
}
async function ensureAll(){if(!await bgActive())return;try{const tabs=await B.tabs.query({url:'https://pokecatch-online.app/*'});for(const t of tabs)await ensureTab(t)}catch(e){bgSwallow588('tabs.ensure',e)}}
async function reinject(){if(!await bgActive())return;try{const o=await P('pcpReopen');const fresh=o.pcpReopen&&Date.now()-o.pcpReopen<2*60000;
  if(o.pcpReopen)bgWatch588('storage.reopen',()=>B.storage.local.remove('pcpReopen'));
  const tabs=await B.tabs.query({url:'https://pokecatch-online.app/*'});if(!tabs.length)return;if(fresh)bgWatch588('storage.open',()=>B.storage.local.set({pcpOpenOnLoad:Date.now()}));
  await ensureAll();bgTimer(ensureAll,4000);bgTimer(ensureAll,15000)}catch(e){bgSwallow588('tabs.reinject',e)}}
try{B.tabs.onActivated.addListener(i=>{if(BG_PAUSED)return;B.tabs.get(i.tabId).then(ensureTab).catch(e=>bgSwallow588('tabs.get',e))})}catch(e){bgSwallow588('tabs.activate',e)}
try{B.runtime.onInstalled.addListener(()=>{reinject()})}catch(e){bgSwallow588('install.reinject',e)}
function resetReminders884(){
  RDEP=RSIG=null;remRevision884++;notifyRevision++;
  clearPad();padKey='';refreshPad();return reschedule();
}
try{
  B.runtime.onInstalled.addListener(resetReminders884);
  B.runtime.onStartup?.addListener(resetReminders884);
  B.notifications?.onPermissionLevelChanged?.addListener(resetReminders884);
  for(const ev of [B.permissions?.onAdded,B.permissions?.onRemoved])
    ev?.addListener(change=>{if(change?.permissions?.includes('notifications'))resetReminders884()});
}catch(e){bgSwallow588('install.alarms',e)}
async function notifyTest884(m){
  if(!await bgActive())return 'paused';
  const rev=BG_REV,access=await notifyAccess884();
  if(access)return access;
  const {prefs}=await load();
  if(BG_PAUSED||rev!==BG_REV)return 'paused';
  if(!prefs.notify)return 'off';
  if(m.pcp==='test'&&B.notifications?.create){
    const id='pcp-test-'+Date.now();
    try{
      const ack=await B.notifications.create(id,{type:'basic',iconUrl:B.runtime.getURL('icon-96.png'),title:'规划器提醒测试',message:'你可以收到规划器的系统通知了。'});
      if(ack===id){if(notifyIssue884==='failed')notifyIssue884='';return 'accepted'}
    }catch(e){bgSwallow588('notify.test',e)}
    notifyIssue884='failed';
  }
  return notifyIssue884||'ready';
}
try{B.runtime.onMessage.addListener((m,s,send)=>{
  if((m?.pcp!=='test'&&m?.pcp!=='notify-status')||s?.id!==B.runtime.id||
    s?.url?.split(/[?#]/,1)[0]!==B.runtime.getURL('planner.html'))return;
  notifyTest884(m).then(status=>send({status}),e=>{bgSwallow588('notify.status',e);send({status:'failed'})});
  return true;
})}catch(e){bgSwallow588('notify.test',e)}
// Initial scheduling occurs after BG_READY.

// 解压版只能重新载入已替换的本地目录。磁盘版本和当前运行版分开核对。
let diskJob431=null;
async function diskVersion431(){
  if(diskBuild431)try{
    const r=await fetch(B.runtime.getURL('manifest.json')+'?t='+Date.now(),{cache:'no-store'});
    if(r.ok===false)return '';
    const d=await r.json();
    if(d?.manifest_version===3&&validVersion431(d.version))return d.version;
  }catch(e){bgSwallow588('update.manifest',e)}
  return '';
}
function checkDisk(){
  if(!diskBuild431)return Promise.resolve('unsupported');
  if(diskJob431)return diskJob431;
  diskJob431=(async()=>{
    if(!await bgActive())return 'paused';
    const rev=BG_REV,cur=B.runtime.getManifest().version,v=await diskVersion431();
    if(!validVersion431(cur))return 'unchanged';
    const o=await P(['pcpLastReload','pcpReloadTarget709']),now=Date.now();
    if(BG_PAUSED||rev!==BG_REV)return 'paused';
    if(validVersion431(o.pcpReloadTarget709)&&compareVer(cur,o.pcpReloadTarget709)>=0)
      await B.storage.local.remove('pcpReloadTarget709');
    if(!v||compareVer(v,cur)<=0)return 'unchanged';
    if(o.pcpLastReload&&now-o.pcpLastReload<60000)return 'cooldown';
    if(o.pcpReloadTarget709===v)return 'attempted';
    await B.storage.local.set({pcpReopen:now,pcpLastReload:now,pcpReloadTarget709:v});
    if(BG_PAUSED||rev!==BG_REV)return 'paused';
    B.runtime.reload();return 'loading';
  })().catch(e=>{bgSwallow588('update.disk',e);return 'error'}).finally(()=>{diskJob431=null});
  return diskJob431;
}
try{B.alarms&&B.alarms.onAlarm.addListener(a=>{if(a.name==='pcp-upd'){checkDisk();ensureAll()}})}catch(e){bgSwallow588('alarms.disk',e)}
try{B.runtime.onMessage.addListener((m,s,send)=>{
  if(m?.pcp!=='checkupdate'||s?.id!==B.runtime.id)return;
  checkDisk().then(send);return true;
})}catch(e){bgSwallow588('update.listen',e)}

// ---- 公开仓库版本检查（不用令牌）----
const PUB_VER='https://raw.githubusercontent.com/goupenguin/pokecatch-planner/main/version.json';

async function gameNotes(force=false){
  if(!await bgActive()||fetchingNotes||globalThis.navigator?.onLine===false||Date.now()-notesAttempt211<(force?60000:1800000))return;
  notesAttempt211=Date.now();
  const rev=BG_REV;
  fetchingNotes=true;
  try{
    const now=Date.now(),state=await P('pcpNotesAt');
    if(BG_PAUSED||rev!==BG_REV||now-(state.pcpNotesAt||0)<(force?60000:1800000))return;
    const response=await fetch(PUB_VER.replace('version.json','news-zh.json'),{cache:'no-cache',redirect:'error',credentials:'omit',signal:AbortSignal.timeout(15000)});
    if(!response.ok||Number(response.headers?.get('content-length'))>196608)return;
    const text=await response.text();
    if(text.length>196608)return;
    const data=JSON.parse(text);
    if(!Array.isArray(data)||!data.length||data.length>120||!data.every(r=>r&&typeof r.title==='string'&&r.title.length<160&&typeof r.version==='string'&&/^\d+(?:\.\d+){1,4}$/.test(r.version)&&typeof r.date==='string'&&/^\d{4}-\d\d-\d\d$/.test(r.date)&&Array.isArray(r.lines)&&r.lines.length&&r.lines.every(l=>typeof l==='string'&&l.length<2000)))return;
    const rows=data.map(({date,title,version,lines})=>({date,title,version,lines}));
    const prev=(await P('pcpGameNews')).pcpGameNews;
    if(BG_PAUSED||rev!==BG_REV||prev?.[0]?.date>rows[0].date)return;
    const patch={pcpNotesAt:now};
    if(JSON.stringify(prev)!==JSON.stringify(rows))patch.pcpGameNews=rows;
    await B.storage.local.set(patch);
  }catch(e){bgSwallow588('update.notes',e)}finally{fetchingNotes=false}
}
B.runtime.onMessage.addListener((m,s,send)=>{
  if(m?.pcp!=='game-news'||s?.id!==B.runtime.id)return;
  gameNotes(m.afterReload===true).then(()=>send(true),()=>send(false));return true;
});
let publicErrReason568='';
async function updateState211(latest,error,rev,reason=''){
  if(BG_PAUSED||rev!==BG_REV)return;
  if(!pubState211)pubState211=await P(['pcpPubUpdate','pcpPubError','pcpPubErrorReason']);
  if(BG_PAUSED||rev!==BG_REV)return;
  // Only write on changes, not every five minutes. A failed request never hides
  // a previously verified update.
  if(error){
    const nextReason=typeof reason==='string'?reason:'';
    if(!pubState211.pcpPubError||pubState211.pcpPubErrorReason!==nextReason){
      const patch={pcpPubError:true};
      if(nextReason)patch.pcpPubErrorReason=nextReason;
      await B.storage.local.set(patch);
      pubState211.pcpPubError=true;
      if(nextReason)pubState211.pcpPubErrorReason=nextReason;
    }
    return;
  }
  const old=pubState211.pcpPubUpdate;
  if(latest&&['version','revision','summary','disk','hash'].some(k=>latest[k]!==old?.[k])){await B.storage.local.set({pcpPubUpdate:latest});pubState211.pcpPubUpdate=latest;}
  else if(!latest&&old!==undefined){await B.storage.local.remove('pcpPubUpdate');delete pubState211.pcpPubUpdate;}
  if(pubState211.pcpPubError){await B.storage.local.remove('pcpPubError');delete pubState211.pcpPubError;}
  if(pubState211.pcpPubErrorReason!==undefined){await B.storage.local.remove('pcpPubErrorReason');delete pubState211.pcpPubErrorReason;}
}
function classifyPubErr568(e){
  const msg=String(e?.message||'');
  if(msg==='offline')return 'offline';
  if(msg==='release in progress')return 'sync';
  if(msg==='stale feed')return 'stale';
  if(e?.name==='TimeoutError'||e?.name==='AbortError'||/timeout|aborted/i.test(msg))return 'timeout';
  if(/^http \d{3}$/.test(msg))return msg;
  if(e instanceof TypeError||/fetch|network|redirect/i.test(msg))return 'network';
  return 'invalid';
}
async function checkPublic(force=false){
  if(!await bgActive())return 'paused';
  if(publicBusy211)return 'busy';
  // Five-minute alarms and opening UI share one request; a manual refresh may
  // retry after one minute. Allow 5s scheduling jitter on five-minute alarms,
  // and recover in 1 min when Firefox detects a transient CDN sync window.
  const minGap=force===true?(publicResult211==='error'?5000:60000):(publicResult211==='error'&&publicErrReason568==='sync'?55000:295000);
  if(Date.now()-publicCheckedAt<minGap)return publicResult211;
  const rev=BG_REV;publicBusy211=true;publicCheckedAt=Date.now();gameNotes();
  try{
    if(globalThis.navigator?.onLine===false)throw Error('offline');
    const manifest=B.runtime.getManifest(),cur=manifest.version,gecko=manifest.browser_specific_settings?.gecko;
    if(!validVersion431(cur))throw Error('invalid local version');
    const signal=AbortSignal.timeout(20000);
    async function readFeed(url,retry=false){
      const r=await fetch(url+'?t='+Date.now()+(retry?'&retry=1':''),{cache:'no-cache',credentials:'omit',redirect:'error',signal});
      const limit=262144;
      if(!r.ok)throw Error(r.status?'http '+r.status:'invalid feed');
      if(Number(r.headers?.get('content-length'))>limit)throw Error('invalid feed');
      // Count decoded response bytes too. Compressed and chunked responses may
      // have a small or missing Content-Length.
      if(!r.body)return r.json();
      const reader=r.body.getReader(),decoder=new TextDecoder('utf-8',{fatal:true});
      let bytes=0,text='';
      try{
        for(;;){
          const {done,value}=await reader.read();
          if(done)break;
          if((bytes+=value.byteLength)>limit){await reader.cancel();throw Error('oversize feed')}
          text+=decoder.decode(value,{stream:true});
        }
        return JSON.parse(text+decoder.decode());
      }finally{reader.releaseLock()}
    }
    if(!pubState211)pubState211=await P(['pcpPubUpdate','pcpPubError','pcpPubErrorReason']);
    if(BG_PAUSED||rev!==BG_REV)return 'paused';
    const old=pubState211.pcpPubUpdate;
    // Unpinned historical notices can still be withdrawn. A pinned newer
    // release survives out-of-order CDN responses, even after worker restart.
    const pending=validVersion431(old?.version)&&compareVer(old.version,cur)>0&&
      typeof old.revision==='string'&&/^[a-f0-9]{40}$/.test(old.revision);
    const source=gecko?gecko.update_url||PUB_VER.replace('version.json','updates.json'):PUB_VER;
    async function readLatest(retry=false){
      const data=await readFeed(source,retry);
      if(!gecko)return data;
      const updates=data?.addons?.[gecko.id]?.updates;
      if(!Array.isArray(updates))throw Error('invalid update feed');
      const xpi=PUB_VER.replace('version.json','pcplanner-firefox-android-nightly.xpi');
      let entry=null;
      for(const e of updates)if(e?.update_link===xpi&&validVersion431(e.version)&&(!entry||compareVer(e.version,entry.version)>0))entry=e;
      if(!entry)throw Error('missing update version');
      return entry;
    }
    let data=await readLatest(),latest,hash;
    if(BG_PAUSED||rev!==BG_REV)return 'paused';
    if(pending&&validVersion431(data?.version)&&compareVer(data.version,old.version)<0){
      data=await readLatest(true);
      if(BG_PAUSED||rev!==BG_REV)return 'paused';
      if(!validVersion431(data?.version)||compareVer(data.version,old.version)<0)throw Error('stale feed');
    }
    if(gecko){
      const entry=data;
      data={version:entry.version};
      // The Firefox feed stays compatible with older clients. Read the release
      // details only for a newer XPI, and require the two manifests to agree.
      if(compareVer(entry.version,cur)>0&&compareVer(entry.version,'4.0.31')>=0){
        hash=entry.update_hash;
        if(typeof hash!=='string'||!/^sha256:[a-f0-9]{64}$/.test(hash))throw Error('invalid update hash');
        if(force!==true&&pending&&old.version===entry.version&&old.hash===hash)data=old;
        else{
          data=await readFeed(PUB_VER);
          if(data?.version!==entry.version||'sha256:'+data.firefoxSha256!==hash)throw Error('release in progress');
        }
      }
    }
    if(!validVersion431(data?.version))throw Error('missing update version');
    if(compareVer(data.version,cur)>0){
      const revision=data.revision;
      if((compareVer(data.version,'4.0.31')>=0||revision!==undefined)&&
        (typeof revision!=='string'||!/^[a-f0-9]{40}$/.test(revision)))throw Error('invalid revision');
      // Old Android clients only understand summary. Current builds can use
      // the full notes without showing one-time migration advice again.
      const note=typeof data.releaseNotes==='string'?data.releaseNotes:data.summary;
      const summary=typeof note==='string'?note.replace(/\s+/g,' ').trim().slice(0,112):'';
      latest={version:data.version,summary,at:Date.now()};
      if(hash)latest.hash=hash;
      if(revision)latest.revision=revision;
      const disk=await diskVersion431();
      if(disk&&compareVer(disk,cur)>0)latest.disk=disk;
    }
    if(BG_PAUSED||rev!==BG_REV)return 'paused';
    await updateState211(latest,false,rev);
    publicErrReason568='';
    return publicResult211=latest?.disk&&compareVer(latest.disk,latest.version)>=0?'reload':latest?'update':'current';
  }catch(e){
    bgSwallow588('update.check',e);
    const reason568=classifyPubErr568(e);
    publicErrReason568=reason568;
    if(!BG_PAUSED&&rev===BG_REV)try{await updateState211(null,true,rev,reason568)}catch(e){bgSwallow588('update.state',e)}
    return publicResult211='error';
  }finally{publicBusy211=false}
}
function compareVer(a,b){const x=a.split('.').map(n=>+n||0),y=b.split('.').map(n=>+n||0);for(let i=0;i<Math.max(x.length,y.length);i++){const d=(x[i]||0)-(y[i]||0);if(d)return d}return 0}

try{B.alarms&&B.alarms.onAlarm.addListener(a=>{if(a.name==='pcp-pubver')checkPublic()})}catch(e){bgSwallow588('alarms.public',e)}
try{B.runtime.onMessage.addListener((m,sender,send)=>{
  if(m?.pcp!=='checkPublicVersion'||sender?.id!==B.runtime.id)return;
  checkPublic(m.force===true).then(send,()=>send('error'));return true;
})}catch(e){bgSwallow588('update.public',e)}


// ---- 首领选队提示：游戏页发来「现在队里是哪几只」，这里在后台把这队模拟一遍，算出胜率（只读存档快照，不碰游戏）----
// Run at most one on-demand background calculation at a time.
// A queued operation rechecks pause when it begins.
let BG_COMPUTE_TAIL=Promise.resolve();
// Stop just the requesting game's queue. Other tabs, reminders, backups
// and update checks have independent lifetimes.
const simRequests=new Set();
async function queueBackgroundCompute(run,sender,until){
  // Queueing, loading and any automatic retry share one wall-clock budget.
  const deadline=Math.min(Date.now()+28700,Number.isFinite(until)?until:Infinity);
  const req={tab:sender?.tab?.id,stopped:false,deadline},rev=BG_REV;
  simRequests.add(req);
  let timer;
  const timeout=new Promise(resolve=>{
    req.stop=reason=>{
      if(req.stopped)return;
      req.stopped=true;
      if(reason==='timeout')bgSwallow588('compute.timeout',Error(reason));
      resolve({err:reason});
      if(req.active)req.cancelWorker?.();
    };
    timer=setTimeout(()=>req.stop('timeout'),Math.max(0,deadline-Date.now()));
  });
  try{
    const invoke=async()=>{
      await BG_READY;
      if(req.stopped||Date.now()>=deadline)return {err:'timeout'};
      if(BG_PAUSED||rev!==BG_REV)return {err:'paused'};
      req.active=true;
      try{
        const value=await run(req);
        return Date.now()>=deadline?{err:'timeout'}:value;
      }finally{req.active=false}
    };
    // Only release a timed-out job once its queue position is reached.
    const bounded=()=>req.stopped?{err:'timeout'}:Promise.race([invoke(),timeout]);
    const result=BG_COMPUTE_TAIL.then(bounded,bounded);
    BG_COMPUTE_TAIL=result.catch(e=>bgSwallow588('compute.queue',e));
    return await Promise.race([result,timeout]);
  }finally{clearTimeout(timer);simRequests.delete(req)}
}
B.runtime.onMessage.addListener((m,s)=>{
  if(m?.pcp!=='stop-tab-simulations'||!Number.isInteger(s?.tab?.id))return;
  for(const req of simRequests)if(req.tab===s.tab.id){
    req.stop('paused');
  }
  if(!BG_WORKERS.size)killBgWorkers();
});
let CALCD=null;async function calcData(){if(CALCD)return CALCD;const f=['species','ug','boss','xp','taste','evo','live','bloc','moves','obtainable','ug-ult','farm','story'];const opt=new Set(['obtainable','ug-ult']);const D={};
  const got=await Promise.all(f.map(n=>(async()=>{
    for(let i=0;i<2;i++)try{
      const r=await fetch(B.runtime.getURL('data/'+n+'.json'));
      if(!r.ok)throw Error('加载失败 · '+n);
      return await r.json();
    }catch(err){if(i){if(opt.has(n))return null;throw err}}
  })()));f.forEach((n,i)=>{if(got[i]!=null){if(n==='ug-ult')D.ugUlt=got[i];else D[n]=got[i]}});PCC.validateCombat(D);PCJ.setData(D);if(D.bloc&&typeof PCB!=='undefined'){PCB.set(D.bloc);if(D.moves&&PCB.setMoves)PCB.setMoves(D.moves)}if(D.bloc&&D.moves&&D.species&&D.evo){if(typeof PCF!=='undefined')PCF.set(D.bloc,D.moves,D.species,D.evo);if(typeof PCT!=='undefined')PCT.set(D.bloc,D.moves,D.species,D.evo)}CALCD=D;return D}
// P-08：闲置 60s 回收的常驻单例 Worker，免每次重复加载 2.2~3.5MB JSON；暂停或报错时立刻销毁
const BG_W_IDLE=60000;
function makeBgPool(file){
  let w=null,idleT=0;
  const drop=()=>{clearTimeout(idleT);idleT=0;if(w){try{w.terminate()}catch(e){bgSwallow588('pool.terminate',e)}w=null}};
  const arm=()=>{clearTimeout(idleT);idleT=setTimeout(drop,BG_W_IDLE)};
  const acquire=()=>{clearTimeout(idleT);idleT=0;if(!w){if(typeof Worker!=='function')throw Error('Worker unavailable');w=new Worker(B.runtime.getURL(file))}return w};
  return {acquire,arm,drop};
}
const BG_W_CALC=makeBgPool('worker.js'),BG_W_EVT=makeBgPool('evtworker.js');
function killBgWorkers(){BG_W_CALC.drop();BG_W_EVT.drop()}
function towerWeekKey(ms){const d=new Date(Number.isFinite(+ms)?+ms:Date.now());const wd=(d.getUTCDay()+6)%7;return new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),d.getUTCDate()-wd)).toISOString().slice(0,10)}
async function bossEval(m,req){if(!await bgActive())return {err:'paused'};const rev=BG_REV;
  const o=await P('pcpSnap');if(req?.stopped||BG_PAUSED||rev!==BG_REV)return {err:'paused'};const snap=o.pcpSnap;if(!snap||!Array.isArray(snap.mons))return {err:'nosnap'};
  if(m.owner&&PCP.ugOwner(snap)!==m.owner)return {err:'owner'};
  if(typeof Worker!=='function'){
    await calcData();
    if(req?.stopped||BG_PAUSED||rev!==BG_REV)return {err:'paused'};
    return PCC.bossEval671(snap,m.bid,m.uids,m.mode);
  }
  return runWorker588(BG_W_CALC,req,{t:'bossEval',base:B.runtime.getURL('data/'),snap,bid:+m.bid,uids:m.uids||[],mode:m.mode||null},'evalDone')}
try{B.runtime.onMessage.addListener((m,s,send)=>{if(m&&m.pcp==='bossEval'){queueBackgroundCompute(req=>bossEval(m,req),s,m.deadline).then(send,e=>send({err:String(e&&e.message||e)}));return true}})}catch(e){bgSwallow588('boss.eval.listen',e)}

// Single-bay recovery must also work when Worker creation itself is blocked.
B.runtime.onMessage.addListener((m,s,send)=>{
  if(m?.pcp!=='ugRecover612'||s?.id!==B.runtime.id||!s.tab||!s.url?.startsWith('https://pokecatch-online.app/'))return;
  const {snap,owner,job,deadline}=m;
  if(!owner||!snap||PCP.ugOwner(snap)!==owner||job?.k!=='ugPicker'||!Number.isInteger(job.bay)||
     !Array.isArray(job.locked)||!Number.isFinite(deadline)){send({err:'invalid'});return}
  const {bay,b,start,locked}=job;
  queueBackgroundCompute(async req=>{
    const rev=BG_REV;
    await calcData();
    if(req.stopped||BG_PAUSED||rev!==BG_REV||Date.now()>=req.deadline)return {err:'paused'};
    PCJ.setDeadline(req.deadline);
    try{return PCJ.run({k:'ugPicker',bay,b,start,locked},snap,B.runtime.getManifest().version)}
    finally{PCJ.setDeadline(0)}
  },s,deadline).then(send,()=>send({err:'compute'}));
  return true;
});

// Single writer for the derived results shared by planner tabs and on-demand
// boss jobs. A batch only carries the keys this producer actually changed.
const calcKey884='pcpCalcCache026';
let calcQueue884=Promise.resolve();
function mergeCalc884(current,delta,compact=false){
  const old=current?.v===2||current?.v==null?current:null;
  if(!delta.reset&&(delta.epoch||0)!==(old?.epoch||0))return null;
  const byKey=Object.assign(Object.create(null),!delta.reset&&old?.byKey);
  const byTag=Object.assign(Object.create(null),!delta.reset&&old?.byTag);
  for(const [key,row] of Object.entries(delta.byKey||{})){
    const prior=byKey[key];
    if(!row?.res||row.res.err||prior&&(prior.at>row.at||!prior.partial&&row.partial))continue;
    byKey[key]=row;
  }
  for(const [tag,key] of Object.entries(delta.byTag||{})){
    if(typeof key!=='string'||!byKey[key])continue;
    const oldRow=byKey[byTag[tag]];
    if(!oldRow||!delta.byKey?.[key]||oldRow.at<=byKey[key].at)byTag[tag]=key;
  }
  const keys=Object.keys(byKey),limit=compact?Math.max(1,Math.floor(keys.length/2)):256;
  if(keys.length>limit){
    keys.reverse().sort((a,b)=>(+byKey[b].at||0)-(+byKey[a].at||0));
    for(const k of keys.slice(Math.min(256,limit)))delete byKey[k];
  }
  for(const [tag,k] of Object.entries(byTag))if(!byKey[k])delete byTag[tag];
  return {v:2,byKey,byTag,at:Date.now(),epoch:delta.epoch||0};
}
function calcIO884(method,arg){
  const local=B.storage.local;
  if(globalThis.browser)return local[method](arg);
  return new Promise((resolve,reject)=>{
    const r=local[method](arg,v=>B.runtime.lastError?reject(B.runtime.lastError):resolve(v));
    r?.then?.(resolve,reject);
  });
}
function writeCalc884(delta,active=()=>true){
  const task=async()=>{
    const commit=async compact=>{
      const update=prev=>active()?mergeCalc884(prev,delta,compact):null;
      const local=B.storage.local;
      // The userscript has a separate background realm per tab. Its IndexedDB
      // transaction reads and merges the latest value while holding the write lock.
      if(local.updateCalc884)return local.updateCalc884(update);
      const previous=await calcIO884('get',calcKey884);
      const value=update(previous?.[calcKey884]);
      if(!value)return false;
      await calcIO884('set',{[calcKey884]:value});
      return true;
    };
    try{return await commit(false)}
    catch(e){
      if(!/quota/i.test((e?.name||'')+' '+(e?.message||'')))throw e;
      return commit(true);
    }
  };
  const result=calcQueue884.then(task);
  calcQueue884=result.catch(e=>bgSwallow588('cache.write',e));
  return result;
}
B.runtime.onMessage.addListener((m,s,send)=>{
  if(m?.pcp!=='calcWrite884'||!B.runtime.id||s?.id!==B.runtime.id||
    s.url?.split(/[?#]/,1)[0]!==B.runtime.getURL('planner.html')||!m.delta)return;
  writeCalc884(m.delta).then(ok=>send({ok,stale:!ok}),()=>send({ok:false})).catch(e=>bgSwallow588('cache.receipt',e));
  return true;
});

// ---- 游戏里打开选队框时，如果这一场还没算过（比如超级团体战），后台现算一次，存进缓存（只读存档快照）----
async function bossPlan(m,req){if(!await bgActive())return {err:'paused'};const rev=BG_REV;if(typeof PCJ==='undefined')return {err:'nocalc'};await calcData();if(req?.stopped||BG_PAUSED||rev!==BG_REV)return {err:'paused'};
  const direct36=m.available88&&m.size===6&&m.picker36&&m.owner&&PCP.ugOwner(m.picker36)===m.owner;
  const o=direct36?{pcpSnap:m.picker36}:await P(['pcpSnap','pcpCalcCache026']);if(req?.stopped||BG_PAUSED||rev!==BG_REV)return {err:'paused'};let snap=o.pcpSnap;if(!snap||!Array.isArray(snap.mons))return {err:'nosnap'};
  if(m.available88){
    if(!m.owner||PCP.ugOwner(snap)!==m.owner)return {err:'owner'};
    const zone=m.size===6&&PCC.isZoneBoss671(m.bid);
    const busy=zone?null:PCJ.busyOf(snap);
    const pool=zone?PCC.bossRoster670(snap,m.bid).pool:snap.mons.filter(x=>!busy.has(String(x.u)));
    snap=PCC.availableBoss496(snap,pool,m.bid);
    if(snap.mons.length<6)return {err:'roster'};
  }
  const reply88=res=>res.quick?{err:'incomplete'}:{ok:1,team:res.team,win:res.win,dealt:res.dealt,trial:res.trial,tempo647:res.tempo647,owner:PCP.ugOwner(snap)};
  const job={k:'boss',bid:+m.bid,size:+m.size||6,rule:m.mega?(PCJ.MEGA_RAID_IDS.includes(+m.bid)?PCC.BOSSRULE.mega:PCC.BOSSRULE.plain):(m.elite?PCC.BOSSRULE.elite:PCC.BOSSRULE.legend),...(m.elite?{elite:1}:{}),...(m.mode575&&Number.isInteger(m.mode575.tier)?{mode575:m.mode575}:{})};
  if(req?.stopped||BG_PAUSED||rev!==BG_REV)return {err:'paused'};const SH=PCC.shinyCtx(snap);
  let meta={};try{meta=await (await fetch(B.runtime.getURL('data/meta.json'))).json()}catch(e){bgSwallow588('data.meta',e)}
  if(req?.stopped||BG_PAUSED||rev!==BG_REV)return {err:"paused"};
  const codeVer=(B.runtime&&B.runtime.getManifest&&B.runtime.getManifest().version)||'ondemand';
  const ver=PCJ.verOf?PCJ.verOf(meta,codeVer):codeVer;
  const tag=PCJ.tagOf(job);const key=PCJ.keyOf(job,snap,SH,ver);
  const C0=o.pcpCalcCache026&&typeof o.pcpCalcCache026==='object'?o.pcpCalcCache026:{};
  C0.byKey=C0.byKey||{};C0.byTag=C0.byTag||{};
  const old=C0.byKey[key];if(old&&old.res&&(!m.available88||!old.res.quick)&&!old.res.err&&!old.res.none&&PCC.bossMatches(tag,snap,old.res)){if(m.available88)return reply88(old.res);
    if(C0.byTag[tag]!==key&&!await writeCalc884({epoch:C0.epoch,byTag:{[tag]:key}},()=>!req?.stopped&&!BG_PAUSED&&rev===BG_REV))return {err:'stale'};
    return {ok:1,cached:1}}
  if(m.available88)job.noUps=1;
  const t0=Date.now();
  // Firefox MV2 后台页运行在浏览器主线程，必须用独立常驻 Worker；Chrome MV3 Service Worker 本身已在独立线程且无 Worker 构造器，直接运行。
  let res;
  if(typeof Worker!=='function'){
    PCJ.setDeadline?.((req?.deadline||Date.now()+28700)-500);
    try{res=PCJ.run(job,snap,ver)}finally{PCJ.setDeadline?.(0)}
  }
  else res=await runWorker588(BG_W_CALC,req,{t:'run',base:B.runtime.getURL('data/'),jobs:[{job,key,tag}],snap,ver,deadline:req?.deadline});
  if(req?.stopped||BG_PAUSED||rev!==BG_REV)return {err:'paused'};if(!res||res.err||res.none)return {err:res&&res.err||'nores'};
  const o2=direct36?{pcpSnap:m.picker36}:await P(['pcpSnap']);if(!o2.pcpSnap||PCP.ugOwner(o2.pcpSnap)!==PCP.ugOwner(snap))return {err:'owner'};if(!PCC.bossMatches(tag,o2.pcpSnap,res))return {err:'stage-changed'};if(req?.stopped||BG_PAUSED||rev!==BG_REV)return {err:'paused'};
  if(m.available88)return reply88(res);
  const entry={tag,res,at:Date.now(),ms:Date.now()-t0,onDemand:1};
  if(!await writeCalc884({epoch:C0.epoch,byKey:{[key]:entry},byTag:{[tag]:key}},()=>!req?.stopped&&!BG_PAUSED&&rev===BG_REV))return {err:'stale'};
  return {ok:1,ms:Date.now()-t0}}
try{B.runtime.onMessage.addListener((m,s,send)=>{if(m&&m.pcp==='bossPlan'){queueBackgroundCompute(req=>bossPlan(m,req),s,m.deadline).then(send,e=>send({err:String(e&&e.message||e)}));return true}})}catch(e){bgSwallow588('boss.plan.listen',e)}

// ---- 0.4.1/0.4.25：糖果工厂、宝可方块首领与对战塔（P-10 L2 每周按 weekKey 自动重置）----
const evtHash=t=>{let h=0x811c9dc5;for(let i=0;i<t.length;i++){h^=t.charCodeAt(i);h=Math.imul(h,16777619)>>>0}return h.toString(36)};
const EVT_BUSY={};
// Share the packaged table between candy and bloc. Keep it out of workers
// that never ask for training results. Failed reads aren't cached.
let endgameTable874;
function endgameData874(){
  return endgameTable874??=fetch(B.runtime.getURL('data/endgame565.json')).then(r=>{
    if(r.ok===false)throw Error('HTTP '+r.status);
    return r.json();
  }).then(eg=>{
    if(!eg?.candy||!eg?.bloc)throw Error('Incomplete training table');
    return eg;
  }).catch(e=>{endgameTable874=null;throw e});
}
async function blocRefs846(boss){
  return PCB.references846(await endgameData874().catch(e=>{bgSwallow588('bloc.references',e);return null}),boss);
}
// Fire-and-forget API calls may throw synchronously or return a rejected promise.
function bgWatch588(tag,run){
  try{run()?.catch?.(e=>bgSwallow588(tag,e))}catch(e){bgSwallow588(tag,e)}
}
// The compute queue serializes pool use. Every exit (including clone errors)
// releases its cancellation hook and only successful requests keep the worker.
function runWorker588(pool,req,message,reply='done',progress){
  return new Promise((resolve,reject)=>{
    let w,timer,done=false;
    const cancel=()=>finish(Error('paused'));
    function finish(err,value){
      if(done)return;
      done=true;clearTimeout(timer);BG_WORKERS.delete(cancel);
      if(req?.cancelWorker===cancel)req.cancelWorker=null;
      if(w)w.onmessage=w.onerror=w.onmessageerror=null;
      if(err){
        if(err.message!=='paused')bgSwallow588('worker.'+message.t,err);
        pool.drop();reject(err);
      }else{pool.arm();resolve(value)}
    }
    try{
      w=pool.acquire();
      BG_WORKERS.add(cancel);if(req)req.cancelWorker=cancel;
      timer=setTimeout(()=>finish(Error('timeout')),29000);
      const fallback=message.kind?'Worker failed':'Worker 失败';
      w.onerror=w.onmessageerror=e=>finish(Error(e?.message||fallback));
      w.onmessage=e=>{
        if(done)return;
        const x=e.data||{};
        if(x.t===reply)finish(null,x.res);
        else if(x.t==='fail')finish(Error(x.err||fallback));
        else if(x.t==='progress')progress?.(x);
      };
      w.postMessage(message);
    }catch(e){finish(e||Error('Worker failed'))}
  });
}
async function runEvtInline(kind,arg,snap,pace,deadline=Date.now()+28000,taste="atk",refs846){
  if(kind==='tower'){
    if(typeof PCT==='undefined')throw new Error('noPCT');
    const week=/^\d{4}-\d{2}-\d{2}$/.test(arg)?arg:PCT.weekKey(snap.lastTick||Date.now());
    const p=+pace||PCT.RULES.SPEED_PACE;
    return PCT.plan(snap,week,p,11,null,deadline);
  }
  await calcData();
  globalThis.PCB?.useClient736?.(snap);globalThis.PCF?.useClient736?.(snap);
  const SH=PCC.shinyCtx(snap),shb=x=>SH.bonus(x)||0,t0=Date.now();
  const today=PCF.today(),attempt=snap.bloc?.played===today?Math.min(2,(snap.bloc.runs??1)+1):1;
  const roster=kind==='candy'?PCF.candyPool494(snap):snap.mons;
  const box=kind==='bloc'&&PCB.pool?PCB.pool(roster):roster.filter(PCF.available141);
  const maxDex=kind==='candy'?((PCF.maxDexFromSnap&&PCF.maxDexFromSnap(snap))||721):721;
  let res;
  if(kind==='candy'){
    const r=PCF.best(box,arg,shb,{maxDex,deadline,today:PCF.today(),last:snap.candy?.last,owner:snap.seed&&[snap.seed.id,snap.seed.since]});if(!r)throw new Error('nores');
    const cal=PCF.CAL||1,predF=Math.round(r.avg*cal);
    const rew=PCF.predictRewardsAvg&&Array.isArray(r.floors)&&r.floors.length?PCF.predictRewardsAvg(r.floors.map(x=>x*cal)):(PCF.predictRewards?PCF.predictRewards(predF):null);
    let time=null;try{if(PCF.estimateTime){const last=snap.candy&&snap.candy.last,spd=(snap.training&&+snap.training.speed)||1;const byU=new Map(snap.mons.map(x=>[String(x.u),x]));const lt=last&&Array.isArray(last.team)?last.team.map(u=>byU.get(String(u))).filter(Boolean):[];const p0=last?.type===arg&&PCF.paceFromLast?PCF.paceFromLast(last,lt.map(x=>PCF._ally(x,shb)),{maxDex}):null;const recU=r.team.map(u=>byU.get(String(u))).filter(Boolean).map(x=>PCF._ally(x,shb));time=PCF.estimateTime(recU,PCF.today(),arg,predF,{maxDex,pace:p0,speed:spd});if(time&&p0)time.last={floor:p0.floor,ms:p0.ms,gameMin:p0.ms/60000,min:p0.ms/(time.speedPace||1)/60000,day:p0.day,type:p0.type}}}catch(e){bgSwallow588('candy.estimate',e);time=null}
    const taste=PCF.tasteGain?PCF.tasteGain(r.team.map(u=>box.find(m=>String(m.u)===String(u))).filter(Boolean),arg,shb,{maxDex,today:PCF.today()}):null;
    res={kind,type:arg,top314:r.top.map(x=>x.u),specialists678:r.specialists678,wall679:r.wall679,team:r.team,avg:r.avg,lo:r.lo,hi:r.hi,cal:PCF.CAL,edge:r.edge,payout:r.payout,gaps:r.gaps,wave:r.wave,orders:r.orders,coverage:r.coverage,poolSize:r.poolSize,maxDex,rewards:rew,taste,time,floors:r.floors};
  }else{
    const r=PCB.best(+arg,taste,box,shb,{days:4,cand:14,deadline,today,attempt,refs846,owner:PCP.ugOwner(snap)});if(!r)throw new Error('nores');
    res={kind,bid:+arg,taste,attempt,team:r.team.map(x=>x.u),step:PCB.stepName(r.res.medStep,taste),dmg:r.res.dmg,got:r.res.got,rb:r.res.rb,dur:r.res.dur,tastes:{}};
    for(const k of [taste]){const s=r.res;if(s)res.tastes[k]={step:PCB.stepName(s.medStep,k),got:s.got,rb:s.rb,dur:s.dur,dmg:s.dmg}}
  }
  const all=PCF.returning453(roster,box);
  if(all){
    if(kind==='candy'){const ideal=PCF.best(all,arg,shb,{maxDex,deadline,today:PCF.today(),last:snap.candy?.last,owner:snap.seed&&[snap.seed.id,snap.seed.since]});if(ideal&&ideal.payout.mean>res.payout.mean&&ideal.team.some(u=>!box.some(mon=>String(mon.u)===String(u))))res.full={team:ideal.team,avg:ideal.avg}}
    else{const ideal=PCB.best(+arg,taste,all,shb,{days:4,cand:14,deadline,today,attempt,refs846,owner:PCP.ugOwner(snap)});if(ideal&&ideal.team.some(u=>!box.some(mon=>String(mon.u)===String(u))))res.full={team:ideal.team.map(x=>x.u),step:PCB.stepName(ideal.res.medStep,taste)}}
  }
  res.ms=Date.now()-t0;res.at=Date.now();return res;
}
// One dedicated replay at a time. Never hold the 29-second shared queue while replaying.
let active314=null;
const completed315=new Map();
// In a Manifest V3 service worker Worker is absent. Keep the same protected
// shortlist and settlement pipeline, with the worker in the requesting game tab.
function candyWorker412(tab){
  if(typeof Worker==='function')return new Worker(B.runtime.getURL('candy-worker.js'));
  if(!Number.isInteger(tab)||!B.tabs?.connect)throw Error('no replay tab');
  const port=B.tabs.connect(tab,{frameId:0,name:'pcp-candy-replay-412'});
  let closed=false;
  const proxy={
    postMessage(msg){if(!closed)port.postMessage(msg)},
    terminate(){if(closed)return;closed=true;try{port.disconnect()}catch(e){bgSwallow588('candy.disconnect',e)}}
  };
  port.onMessage.addListener(data=>{if(!closed)proxy.onmessage?.({data})});
  port.onDisconnect.addListener(()=>{
    void B.runtime.lastError;
    if(!closed){closed=true;proxy.onerror?.()}
  });
  return proxy;
}

function verify314(key,entry,snap,tab){
  if(active314?.entry===entry)return;
  const trials=entry?.res?.deep314?PCF.DEEP314||32:PCF.LIGHT314||12;
  const doneKey=JSON.stringify([key,entry?.res?.eventSignature,entry?.res?.team,entry?.res?.rows314,trials]);
  if(entry?.res?.trials314>=trials&&completed315.has('done|'+doneKey)){
    const stamp=PCP.candyStamp150(snap,entry.res.team);
    if(stamp&&entry.res.stamp150===stamp)return;
  }
  if(active314?.key===key&&active314?.trials===trials)return;
  active314?.stop();
  const base=entry.res,day=PCP.ugDate(),type=base.type,signature=base.eventSignature;
  const job=active314={key,entry,tab,trials,stop:interrupt};
  const rows=[];
  let w,timer,teams,deadline,resume404,reference654,packets654,saved654;
  const byUid654=new Map(snap.mons.map(m=>[String(m.u),m]));
  const memoKey=t=>JSON.stringify([signature,day,type,t,trials]);
  function remember(k,value){
    if(!completed315.has(k)&&completed315.size>=24)completed315.delete(completed315.keys().next().value);
    completed315.set(k,value);
  }
  function interrupt(){
    if(job!==active314||job.ended)return;
    finish(false).catch(e=>bgSwallow588('candy.interrupt',e));
  }
  // Only coalesce display updates. Replay records and watchdogs still run per message.
  let lastDisplay462=-Infinity,pendingDisplay462;
  function progress(done,force=false){
    const total=teams.length*trials;
    const now=Date.now();
    if(!force&&done<total&&now>=lastDisplay462&&now-lastDisplay462<250){
      pendingDisplay462=done;
      return;
    }
    pendingDisplay462=undefined;
    lastDisplay462=now;
    B.storage.local.set({pcpCandyProgress:{kind:'candy',type,key,at:entry.at,done,total,label:(trials>=32?'深度复核 ':'轻量复核 ')+done+' / '+total+' 趟'}})?.catch?.(e=>bgSwallow588('candy.progress',e));
  }
  function arm(){
    clearTimeout(timer);timer=setTimeout(fail,45000);
  }
  function release(){
    const current=w;w=null;
    try{current?.terminate()}catch(e){bgSwallow588('candy.terminate',e)}
  }
  function stop(){
    clearTimeout(timer);clearTimeout(deadline);release();BG_WORKERS.delete(interrupt);
    B.storage.onChanged.removeListener(changed);
    if(active314===job)active314=null;
  }
  function valid(s){return s&&!s.candy?.run&&PCP.eventSignature(s,'candy')===signature&&day===PCP.ugDate()}
  let live=snap;
  function changed(c,area){
    if(area!=='local'||!(c.pcpSnap||c.pcpRaidRelease106||c.pcpEvtDay))return;
    const latest=c.pcpSnap?c.pcpSnap.newValue:live;
    const token=c.pcpRaidRelease106?c.pcpRaidRelease106.newValue:live?.release106;
    live=candySnapshot494(latest,token,c.pcpEvtDay?.newValue,type);
    if(!valid(live))stop();
  }
  BG_WORKERS.add(interrupt);B.storage.onChanged.addListener(changed);
  async function finish(ok){
    if(job!==active314||job.ended)return;
    job.ended=true;clearTimeout(timer);release();
    if(pendingDisplay462!==undefined){try{progress(pendingDisplay462,true)}catch(e){bgSwallow588('candy.progress',e)}}
    try{
      const {pcpEvtPlan:cache,pcpSnap:s}=await readCandy494(type);
      if(job!==active314||(ok&&BG_PAUSED)||!valid(s)||cache?.['last|candy|'+type]?.key!==key||
         cache[key]?.at!==entry.at||!cache[key]?.res?.pending314)return;
      const result=ok?PCF.final314(base,rows,reference654,byUid654):{...base,pending314:false,failed314:true};
      if(result.trials314)result.before495=snap.eventTeams?.candy??null;
      result.stamp150=PCP.candyStamp150(s,result.team);
      if(!result.stamp150&&ok)return;
      result.deep314=!!base.deep314;
      result.light314=trials<32;
      cache[key]={at:Date.now(),res:result};
      if(ok)remember('done|'+JSON.stringify([key,result.eventSignature,result.team,result.rows314,trials]),true);
      await B.storage.local.set({pcpEvtPlan:cache});
    }finally{stop()}
  }
  const fail=e=>{
    if(e)bgSwallow588('candy.worker',e);
    return finish(false).catch(err=>bgSwallow588('candy.finish',err));
  };
  function receive({data:r}){
    if(job!==active314||job.ended)return;
    try{
      if(r.partial){
        resume404?.record(r);arm();progress(rows.length*trials+r.n);
        return;
      }
      const row=PCF.settle314(teams[rows.length],r,trials);
      if(!row)return fail();
      resume404?.record(r);
      remember(memoKey(row.team),row);
      rows.push(row);run();
    }catch(e){fail(e)}
  }
  function run(){
    // A restored batch can finish without opening a tab port or a worker.
    // Advance in shortlist order, preserving the progress offset on a miss.
    while(rows.length<teams.length){
      const {cached,mons,checkpoint}=packets654[rows.length];
      if(cached){rows.push(cached);continue}
      const count=checkpoint?.load(saved654)||0;
      if(count===trials){
        const team=teams[rows.length];
        const row=checkpoint.settled?{...checkpoint.settled,team}:PCF.settle314(team,checkpoint.prefix,trials);
        if(!row)return fail();
        remember(memoKey(team),row);rows.push(row);continue;
      }
      if(!w){
        w=candyWorker412(tab);
        w.onerror=w.onmessageerror=fail;
        w.onmessage=receive;
      }
      arm();resume404=checkpoint;
      progress(rows.length*trials+count,true);
      w.postMessage({experiment:PCF.experiment414(snap,mons,day,type,trials,checkpoint?.prefix)});
      return;
    }
    finish(true).catch(e=>bgSwallow588('candy.finish',e));
  }
  timer=setTimeout(fail,30000);deadline=setTimeout(fail,180000);
  (async()=>{
    const [,tables,eg,proof]=await Promise.all([calcData(),fetch(B.runtime.getURL('data/candy-best.json')).then(r=>r.json()),
      endgameData874(),P(['pcpChecked403_candy']).catch(()=>null)]);
    if(job!==active314||job.ended)return;
    const held=PCP.raidGuard106?.(snap)?.held||[];
    reference654=PCF.graduation654?.(snap.mons,eg,type,held);
    if(PCF.graduation654&&!reference654)return fail();
    const trained=proof?.pcpChecked403_candy&&PCF.daily654(snap,type,null,proof.pcpChecked403_candy);
    teams=PCF.shortlist314(snap,base,tables[base.maxDex]?.[type]?.obtainable,day,reference654,held,trained?.team);
    if(reference654?.team&&!teams.some(t=>PCF.same654(t,reference654.team)))return fail();
    if(!teams.length)return fail();
    // One bounded read for the same-day shortlist. Each checkpoint still
    // validates its own ordered team, trial count and individual receipts.
    packets654=teams.map(team=>{
      const cached=completed315.get(memoKey(team));
      if(cached)return {cached};
      const mons=team.map(u=>byUid654.get(String(u)));
      return {mons,checkpoint:PCF.replay404(snap,mons,day,type,trials,B.storage.local)};
    });
    const names=packets654.map(x=>x?.checkpoint?.name).filter(Boolean);
    if(names.length&&B.storage.local.get)saved654=await P(names).catch(()=>null);
    if(job!==active314||job.ended)return;
    run();
  })().catch(fail);
}
// The release control is stored separately. Removing it restores the
// reservation even if the last published snapshot still contains the token.
function candySnapshot494(s,release,info,type){
  if(!s)return null;
  const day=PCP.ugDate(),seen=info?.candy;
  if(type&&((seen?.day===day&&seen.type&&seen.type!==type)||
    (s.program8?.day===day&&s.program8.candy&&s.program8.candy!==type)))return null;
  const token=release||'';
  return s.release106===token?s:{...s,release106:token};
}
async function readCandy494(type){
  const o=await P(['pcpSnap','pcpEvtPlan','pcpEvtDay','pcpRaidRelease106']);
  return {...o,pcpSnap:candySnapshot494(o.pcpSnap,o.pcpRaidRelease106,o.pcpEvtDay,type)};
}
async function applyDeep314(m){
  if(!await bgActive()||m.day!==PCP.ugDate()||!Array.isArray(m.rows)||!m.rows.length||m.rows.length>320)return false;
  await calcData();
  const {pcpSnap:s,pcpEvtPlan:cache}=await readCandy494(m.type);
  const key=cache?.['last|candy|'+m.type]?.key,entry=cache?.[key],res=entry?.res;
  // A replay includes the entire verified slate plus up to ten explicit
  // panel comparisons. The old fixed 32-row limit dropped legitimate slates.
  if(BG_PAUSED||!s||s.candy?.run||!res?.trials314||!Array.isArray(res.rows314)||
     m.rows.length>res.rows314.length+10||res.type!==m.type||m.key!==key||
     res.eventSignature!==m.signature||m.signature!==PCP.eventSignature(s,'candy'))return false;
  const by=new Map(PCF.candyPool494(s).filter(PCF.available141).map(x=>[String(x.u),x]));
  const rows=[],seen=new Set();
  for(const row of m.rows){
    if(!Array.isArray(row?.team)||row.team.length!==6)return false;
    const team=row.team.map(u=>by.get(String(u)));
    if(team.length!==6||!team.every(Boolean)||!PCF.legal(team))return false;
    const id=JSON.stringify(team.map(m=>String(m.u)));
    if(seen.has(id))return false;
    seen.add(id);
    const result=PCF.settle314(team.map(x=>x.u),row,256);
    if(!result)return false;
    rows.push(result);
  }
  if(!res.rows314.every(old=>seen.has(JSON.stringify(old.team.map(String)))))return false;
  const next=PCF.final314(res,rows,res.graduation654,by);
  next.stamp150=PCP.candyStamp150(s,next.team);
  if(!next.stamp150)return false;
  cache[key]={at:Date.now(),res:next};
  await B.storage.local.set({pcpEvtPlan:cache});return true;
}
B.runtime.onMessage.addListener((m,s,send)=>{
  if(m?.pcp==='stop-tab-simulations'&&Number.isInteger(active314?.tab)&&active314.tab===s.tab?.id)active314.stop();
  if(m?.pcp==='retry315'&&s.id===B.runtime.id){
    (async()=>{
      const o=await readCandy494(),cache=o.pcpEvtPlan,row=cache?.[m.key],r=row?.res;
      const snap=candySnapshot494(o.pcpSnap,o.pcpRaidRelease106,o.pcpEvtDay,r?.type);
      if(!snap)return;
      if(active314?.key===m.key||!r||!(r.failed314||r.pending314)||row.at!==m.at||snap?.candy?.run||
         cache['last|candy|'+r.type]?.key!==m.key||r.eventSignature!==PCP.eventSignature(snap,'candy')||!await bgActive())return;
      const entry={at:Date.now(),res:{...r,failed314:false,pending314:true}};
      cache[m.key]=entry;
      await B.storage.local.set({pcpEvtPlan:cache});
      if(!BG_PAUSED)verify314(m.key,entry,snap,s.tab?.id);
    })().catch(e=>bgSwallow588('candy.retry',e));
  }
  if(m?.pcp==='deep314'&&s.id===B.runtime.id&&s.url?.startsWith(B.runtime.getURL('planner.html'))){
    applyDeep314(m).then(send,()=>send(false));return true;
  }
  if(m?.pcp==='resume314'&&s.id===B.runtime.id&&m.key!==active314?.key){
    (async()=>{
      const o=await readCandy494(),cache=o.pcpEvtPlan,entry=cache?.[m.key];
      const snap=candySnapshot494(o.pcpSnap,o.pcpRaidRelease106,o.pcpEvtDay,entry?.res?.type);
      if(!snap)return;
      if(entry?.res?.pending314&&!snap?.candy?.run&&await bgActive()&&m.key!==active314?.key&&
         cache?.['last|candy|'+entry.res.type]?.key===m.key&&entry.res.eventSignature===PCP.eventSignature(snap,'candy'))
        verify314(m.key,entry,snap,s.tab?.id);
    })().catch(e=>bgSwallow588('candy.resume',e));
  }
  if(m?.pcp==='deepVerify313'&&s.id===B.runtime.id){
    (async()=>{
      const {pcpSnap:snap,pcpEvtPlan:cache}=await readCandy494(m.type);
      if(!snap)return;
      const key=cache?.['last|candy|'+m.type]?.key,entry=cache?.[key],r=entry?.res;
      if(!r||snap?.candy?.run||r.eventSignature!==PCP.eventSignature(snap,'candy')||!await bgActive())return;
      if(r.trials314>=32&&!r.pending314||active314?.key===key&&active314.trials>=32)return;
      const next={at:Date.now(),res:{...r,deep314:true,pending314:true,failed314:false}};
      cache[key]=next;
      await B.storage.local.set({pcpEvtPlan:cache});
      if(!BG_PAUSED)verify314(key,next,snap,s.tab?.id);
    })().catch(e=>bgSwallow588('candy.deep',e));
  }
});
async function evtPlan(m,req){if(!await bgActive())return {err:'paused'};const rev=BG_REV;
  const kind=m.kind==='bloc'?'bloc':m.kind==='tower'?'tower':'candy';
  if(kind!=='tower'&&(typeof PCF==='undefined'||typeof PCB==='undefined'||typeof PCC==='undefined'))return {err:'nocalc'};
  const type494=m.preview314?null:m.type;
  const o=kind==='candy'?await readCandy494(type494):
    await P(kind==='tower'?['pcpSnap','pcpEvtPlan','pcpTower418']:['pcpSnap','pcpEvtPlan','pcpEvtDay']);
  if(req?.stopped||BG_PAUSED||rev!==BG_REV)return {err:'paused'};
  const snap=o.pcpSnap;if(!snap||!Array.isArray(snap.mons))return {err:'nosnap'};
  const arg=kind==='bloc'?String(+m.bid||''):kind==='tower'?((m.week&&/^\d{4}-\d{2}-\d{2}$/.test(m.week))?m.week:towerWeekKey(snap.lastTick||Date.now())):String(m.type||'');
  if(kind==='candy'&&(!arg||!PCF.TYPES.includes(arg)))return {err:'noarg'};
  if(kind==='bloc'&&!arg)return {err:'noarg'};
  const ver=B.runtime.getManifest().version;
  // tower 按游戏真实规则包含箱子+地下通道全员（排除培育屋），且 arg 必带每周周一 weekKey，换周自动重算
  const signature=kind==='tower'?null:globalThis.PCP?.eventSignature?.(snap,kind);
  const stamp=kind==='tower'?null:signature||evtHash(JSON.stringify(snap));
  const taste=kind==='bloc'?PCP.blocTaste81(snap,arg,m.day===PCP.ugDate()&&m.taste?{boss:+arg,day:m.day,taste:m.taste}:o.pcpEvtDay?.bloc):null;
  const towerSig721=kind==='tower'?PCT.signature(snap):null;
  const key=kind==='tower'?PCT.key418(snap,arg,ver,+m.pace||2.5,towerSig721):kind+'|'+arg+'|'+ver+'|'+stamp+(taste?'|'+taste:'');
  const C0=o.pcpEvtPlan&&typeof o.pcpEvtPlan==='object'?o.pcpEvtPlan:{};
  if(kind==='tower'&&!m.force){
    const res=PCT.report418(snap,arg,ver,C0,o.pcpTower418,+m.pace||2.5,towerSig721);
    if(res?.samples===11)return {ok:1,cached:1,key,res};
    if(C0[key])m={...m,force:true};
  }
  const held=kind==='candy'?PCP.raidGuard106(snap).held:undefined;
  if(held?.length&&C0[key]?.res?.team?.some(u=>held.includes(String(u))))delete C0[key];
  const live314=kind==='candy'&&!m.preview314&&snap.seed&&!snap.candy?.run&&(typeof Worker==='function'||Number.isInteger(req?.tab)&&B.tabs?.connect);
  if(live314&&C0[key]?.res?.pending314&&active314?.key===key){
    return {ok:1,cached:1,key,res:C0[key].res,at:C0[key].at};
  }
  if(live314&&C0[key]&&!m.force){
    const cached=C0[key].res;
    if(cached.pending314){
      if(active314?.key!==key)verify314(key,C0[key],snap,req?.tab);
    }else if(cached.trials314||cached.failed314){
      /* keep completed light/deep results; money and XP ticks must not restart */
    }else m={...m,force:true};
  }
  if(kind==='candy'&&C0[key]&&!m.force&&C0[key].res&&!C0[key].res.preview314&&!C0[key].res.pending314){
    const cached=C0[key].res,stamp=PCP.candyStamp150(snap,cached.team);
    if(!cached.stamp150||!stamp||cached.stamp150!==stamp)m={...m,force:true};
  }
  if(C0[key]&&!m.force){
    const last='last|'+kind+'|'+arg;
    if(C0[last]?.key!==key){C0[last]={key,at:Date.now()};await B.storage.local.set({pcpEvtPlan:C0})}
    return {ok:1,cached:1,key,res:C0[key].res};
  }
  if(EVT_BUSY[key])return EVT_BUSY[key];
  return EVT_BUSY[key]=(async()=>{try{
    let res;
    const refs846=kind==='bloc'?await blocRefs846(arg):undefined;
    if(req?.stopped||BG_PAUSED||rev!==BG_REV)return {err:'paused'};
    if(typeof Worker!=='function'){res=await runEvtInline(kind,arg,snap,m.pace,req?.deadline,taste,refs846)}
    else try{
      res=await runWorker588(BG_W_EVT,req,{t:'run',base:B.runtime.getURL('data/'),kind,arg,snap,held,taste,refs846,pace:m.pace,deadline:req?.deadline},'done',x=>{
        if(kind==='candy'||kind==='tower')bgWatch588('event.progress',()=>B.storage.local.set({pcpCandyProgress:{kind,type:arg,label:x.label}}));
      });
    }catch(workerErr){
      if(kind!=='tower'||req?.stopped||BG_PAUSED||rev!==BG_REV)throw workerErr;
      res=await runEvtInline(kind,arg,snap,m.pace,req?.deadline,taste);
    }
    if(req?.stopped||BG_PAUSED||rev!==BG_REV)return {err:'paused'};
    const o2=kind==='candy'?await readCandy494(type494):await P(['pcpEvtPlan','pcpSnap']);
    if(req?.stopped||BG_PAUSED||rev!==BG_REV)return {err:'paused'};
    if(held?.length&&res?.team?.some(u=>held.includes(String(u))))return {err:'reserved'};
    if(!o2.pcpSnap||PCP.ugOwner(o2.pcpSnap)!==PCP.ugOwner(snap))return {err:'owner'};
    if(signature&&signature!==PCP.eventSignature(o2.pcpSnap,kind))return {err:'stage-changed'};
    if(kind==='tower'&&towerSig721!==PCT.signature(o2.pcpSnap))return {err:'stage-changed'};
    const C1=o2.pcpEvtPlan&&typeof o2.pcpEvtPlan==='object'?o2.pcpEvtPlan:{};
    const ks=Object.keys(C1).filter(k=>k.startsWith(kind+'|')).sort((a,b)=>(C1[a].at||0)-(C1[b].at||0));const limit=kind==='candy'?18:kind==='tower'?4:12;while(ks.length>=limit)delete C1[ks.shift()];
    if(signature)res.eventSignature=signature;
    if(kind==='candy')res.stamp150=PCP.candyStamp150(snap,res.team);
    if(live314&&res.team?.length===6)res.pending314=true;
    else if(kind==='candy'&&m.preview314)res.preview314=true;
    C1[key]={res,at:Date.now()};C1['last|'+kind+'|'+arg]={key,at:Date.now()};await B.storage.local.set({pcpEvtPlan:C1});
    if(res.pending314)verify314(key,C1[key],snap,req?.tab);
    return {ok:1,key,res}}
  catch(e){return {err:String(e&&e.message||e)}}finally{delete EVT_BUSY[key]}})()}
try{B.runtime.onMessage.addListener((m,s,send)=>{if(m&&m.pcp==='evtPlan'){queueBackgroundCompute(req=>evtPlan(m,req),s,m.kind==='tower'?Math.min(Date.now()+19500,m.deadline||Infinity):m.deadline).then(send,e=>send({err:String(e&&e.message||e)}));return true}})}catch(e){bgSwallow588('event.listen',e)}

// 0.4.23：面板里的「— 缩小」「关闭」双保险——面板发来的扩展消息，原样转给它所在标签页的游戏页脚本
try{B.runtime.onMessage.addListener((m,s)=>{if(!m||(m.pcp!=='panel-collapse'&&m.pcp!=='panel-close'))return;const id=s&&s.tab&&s.tab.id;if(id==null)return;bgWatch588('panel.send',()=>B.tabs.sendMessage(id,m,{frameId:0}))})}catch(e){bgSwallow588('panel.listen',e)}

B.runtime.onMessage.addListener((m,s,send)=>{
  if(m?.pcp!=='readFriends570'||!s.tab?.id||!s.url?.startsWith('https://pokecatch-online.app/'))return;
  if(s.id&&s.id!==B.runtime.id||!m.owner||!B.scripting?.executeScript){send({ok:false});return}
  // Only the sending content script may receive the unredacted local list.
  Promise.resolve().then(()=>B.scripting.executeScript({
    target:{tabId:s.tab.id,frameIds:[0]},world:'MAIN',func:PCP.friendPage662,args:[m.owner,'local']
  })).then(res=>{
    const data=res?.[0]?.result;
    send(data?.ok&&data.owner===m.owner&&Array.isArray(data.list)?data:data?.status==='loading'?{ok:false,status:'loading'}:{ok:false});
  },e=>{bgSwallow588('friends570.inject',e);send({ok:false})});
  return true;
});

// Only the settings pane receives display names. Battle cards contain no names
// or raw identifiers. An empty loaded list is final, even with other tabs open.
B.runtime.onMessage.addListener((m,s,send)=>{
  if(m?.pcp!=='readFriendDirectory633')return;
  return readMatchingFriends662(m,s,send,'directory');
});

B.runtime.onMessage.addListener((m,s,send)=>{
  if(m?.pcp!=='readFriendsAnyTab584')return;
  return readMatchingFriends662(m,s,send,'cards');
});
// The game tab owns its live offers and the worker that scores them. No
// private lending data is written to extension storage or sent to a server.
B.runtime.onMessage.addListener((m,s,send)=>{
  if(m?.pcp!=='readSupport689')return;
  if(s?.id!==B.runtime.id||!s.url?.startsWith(B.runtime.getURL('planner.html'))||
     !/^[a-z0-9]{1,14}$/.test(m.owner||'')||!Array.isArray(m.rows)||m.rows.length>4){send({ok:false});return}
  (async()=>{
    const tabs=await B.tabs.query({url:'https://pokecatch-online.app/*'});
    for(const tab of (tabs||[]).slice().sort((a,b)=>Number(!!b.active)-Number(!!a.active))){
      if(!tab?.id)continue;
      try{
        const result=await B.tabs.sendMessage(tab.id,{...m,pcp:'pageSupport689'},{frameId:0});
        if(result?.ok&&result.owner===m.owner&&result.stamp===m.stamp)return result;
      }catch(err){bgSwallow588('support689.tab',err)}
    }
    return {ok:false};
  })().then(send,err=>{bgSwallow588('support689.read',err);send({ok:false})});
  return true;
});
// PLAN678/PLAN679: Route explicit user-approved pension withdrawal / return from Planner panel to active game tab.
B.runtime.onMessage.addListener((m,s,send)=>{
  if(m?.pcp!=='pensionWithdraw678'&&m?.pcp!=='pensionReturn679')return;
  // The userscript already delivers this message to the game listener in
  // the same document. Forwarding through its tabs shim calls us again.
  if(script431)return;
  const native=s?.tab?.id&&s.frameId===0&&s.url?.startsWith('https://pokecatch-online.app/');
  if(s?.id!==B.runtime.id||!native&&!s.url?.startsWith(B.runtime.getURL('planner.html'))){send({ok:false,message:'权限校验未通过'});return}
  const uids=Array.isArray(m.uids)?m.uids.map(String).filter(Boolean).slice(0,4):[];
  if(!uids.length){send({ok:false,message:'未指定目标宝可梦'});return}
  const pull=m.pcp==='pensionWithdraw678';
  if(pull&&(!m.owner||!m.day||m.uids.length!==uids.length||m.members?.length!==uids.length)){
    send({ok:false,message:'请刷新队伍后重新确认'});return;
  }
  (async()=>{
    const tabs=native?[s.tab]:await B.tabs.query({url:'https://pokecatch-online.app/*'});
    const preferred=tab=>tab.id===s.tab?.id?2:Number(!!tab.active);
    for(const tab of (tabs||[]).slice().sort((a,b)=>preferred(b)-preferred(a))){
      if(!tab?.id)continue;
      try{
        const r=await B.tabs.sendMessage(tab.id,{pcp:m.pcp,owner:m.owner,uids,target:m.target||'candy',
          ...(pull?{day:m.day,members:m.members}:{})},{frameId:0});
        if(r&&typeof r==='object')return r;
      }catch(e){bgSwallow588('pension678.forward',e)}
      // A closed message channel does not prove that the first tab did nothing.
      if(pull)return {ok:false,message:'未收到游戏页回执，请先查看培育屋'};
    }
    return {ok:false,message:'未找到已打开的游戏标签页'};
  })().then(send,e=>{bgSwallow588('pension678.route',e);send({ok:false,message:'通信失败，请重试'})});
  return true;
});
function readMatchingFriends662(m,s,send,kind){
  const field=kind==='directory'?'friends':'cards',offline={ok:false,[field]:[]};
  const owner=m.owner;
  if(s?.id&&s.id!==B.runtime.id||typeof owner!=='string'||!/^[a-z0-9]{1,14}$/.test(owner)){
    send(offline);return;
  }
  (async()=>{
    const here=s?.tab?.id&&s.url?.startsWith('https://pokecatch-online.app/');
    const tabs=here?[s.tab]:await B.tabs.query({url:'https://pokecatch-online.app/*'});
    for(const tab of (tabs||[]).slice().sort((a,b)=>Number(!!b.active)-Number(!!a.active))){
      if(!tab?.id)continue;
      try{
        let result;
        if(B.tabs?.sendMessage){
          try{result=await B.tabs.sendMessage(tab.id,{pcp:'pageFriends662',owner,kind},{frameId:0})}
          catch(err){bgSwallow588('friends584.content',err)}
        }
        if(!result?.ok&&B.scripting?.executeScript){
          result=(await B.scripting.executeScript({target:{tabId:tab.id,frameIds:[0]},world:'MAIN',
            func:PCP.friendPage662,args:[owner,kind]}))?.[0]?.result;
        }
        if(result?.ok&&result.owner===owner&&Array.isArray(result[field]))return result;
      }catch(e){bgSwallow588('friends584.read',e)}
    }
    return offline;
  })().then(send,e=>{bgSwallow588('friends584.read',e);send(offline)});
  return true;
}

// VX567: Native moz-extension:// worker proxy for Firefox MV2 / Firefox Android Nightly.
// Content-script blob:https:// workers in Gecko cannot reliably importScripts/fetch
// moz-extension:// scripts/JSONs and can race synchronous URL.revokeObjectURL.
const BG_PORT_FILES567=new Set(['worker.js','evtworker.js','candy-worker.js','save-worker.js','farm-worker.js','market221.js','giant-worker.js']);
// Keep only fixed call-site tags and error classes, never payloads or URLs.
// Lazily allocated so early import failures can be recorded too.
function bgSwallow588(tag,err){
  const ring=bgSwallow588.ring??=[],at=Date.now();
  if(ring.some(x=>x.tag===tag&&at>=x.at&&at-x.at<30000))return;
  const name=err?.name;
  const type=['TypeError','RangeError','SyntaxError','AbortError','DataCloneError','QuotaExceededError','SecurityError'].includes(name)?name:'Error';
  const i=bgSwallow588.next||0;
  ring[i]={tag,at,type};bgSwallow588.next=(i+1)%64;
}
const bgPorts588=new Set();
if(typeof Worker==='function'&&B.runtime?.onConnect?.addListener){
  B.runtime.onConnect.addListener(port=>{
    if(port.name!=='pcp-worker567'||port.sender?.id!==B.runtime.id)return;
    let w=null,dead=false,queue=[],generation=0,url=null,revokeTimer,initTimer;
    const revoke=()=>{
      clearTimeout(revokeTimer);
      if(url)try{URL.revokeObjectURL(url)}catch(e){bgSwallow588('port.revoke',e)}
      url=null;
    };
    const release=()=>{
      generation++;clearTimeout(initTimer);
      const old=w;w=null;
      if(old){
        old.onmessage=old.onerror=old.onmessageerror=null;
        try{old.terminate()}catch(e){bgSwallow588('port.terminate',e)}
      }
      revoke();
    };
    const cleanup=()=>{
      if(dead)return;
      dead=true;queue.length=0;bgPorts588.delete(cleanup);release();
    };
    const send=obj=>{if(!dead)try{port.postMessage(obj)}catch(e){bgSwallow588('port.send',e);cleanup()}};
    const fail=e=>{
      bgSwallow588('port.worker',e);
      send({t:'err567',message:String(e?.message||e||'Worker error')});cleanup();
    };
    bgPorts588.add(cleanup);
    port.onDisconnect.addListener(cleanup);
    const bind=worker=>{
      clearTimeout(initTimer);w=worker;
      w.onmessage=e=>{if(w===worker)send({t:'msg567',data:e.data})};
      w.onerror=e=>{if(w===worker)fail(Error(e?.message||'Worker error'))};
      w.onmessageerror=()=>{if(w===worker)fail(Error('Worker message error'))};
      const pending=queue;queue=[];
      for(const item of pending)if(w===worker)worker.postMessage(item);
    };
    const start=async(file,candy313,gen)=>{
      if(!BG_PORT_FILES567.has(file))throw Error('Unsupported worker: '+file);
      // Gecko can load the bundled capture worker and its local imports
      // directly. A blob worker can lose access to moz-extension: imports.
      if(file!=='giant-worker.js'){
        bind(new Worker(B.runtime.getURL(file)));
        return;
      }
      initTimer=setTimeout(()=>{if(gen===generation)fail(Error('Worker init timeout'))},30000);
      const base=B.runtime.getURL('');
      const r1=await fetch(B.runtime.getURL(file));if(!r1.ok)throw Error('worker '+file);
      let source=await r1.text();if(gen!==generation)return;
      const [r0,r2]=await Promise.all([fetch(B.runtime.getURL('engine-data570.js')),fetch(B.runtime.getURL(candy313?'candy-engine.js':'giant-engine.js'))]);if(!r0.ok||!r2.ok)throw Error('engine');
      let code=(await r0.text())+'\n'+(await r2.text());
      if(gen!==generation)return;
      source=source.replace("importScripts('giant-engine.js');",()=>code);
      url=URL.createObjectURL(new Blob(['self.__PCP_BASE='+JSON.stringify(base)+';\n',source],{type:'text/javascript'}));
      revokeTimer=setTimeout(revoke,15000);
      bind(new Worker(url));
    };
    port.onMessage.addListener(m=>{
      if(dead||!m)return;
      if(m.t==='init567'){
        if(generation)queue.length=0;
        release();
        const gen=generation;
        start(m.file,!!m.candy313,gen).catch(e=>{if(gen===generation)fail(e)});
      }else if(m.t==='post567'){
        if(!w)queue.push(m.data);
        else try{w.postMessage(m.data)}catch(e){fail(e)}
      }
    });
  });
}
function shutdownWorkers588(){
  for(const req of [...simRequests])req.stop('paused');
  for(const cancel of [...BG_WORKERS])cancel();
  killBgWorkers();
  for(const cleanup of [...bgPorts588])cleanup();
}
B.runtime.onSuspend?.addListener(shutdownWorkers588);
globalThis.addEventListener?.('pagehide',shutdownWorkers588);
