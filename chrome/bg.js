/* 后台：工具栏图标打开规划器；到点提醒（chrome.alarms + 系统通知 = Windows 右下角弹窗）。
   只读扩展自己存的快照和提醒设置；不碰游戏、不点、不吃树果。 */
const B=globalThis.browser||globalThis.chrome;
try{importScripts('reminders.js')}catch(e){}
try{if(typeof PCJ==='undefined')importScripts('core.js','calc.js','compute.js')}catch(e){}
try{if(typeof PCF==='undefined'||typeof PCB==='undefined')importScripts('bloc.js','cf.js')}catch(e){}
try{if(typeof PCP_SYNC==='undefined'&&typeof importScripts==='function')importScripts('sync.js')}catch(e){}
(B.browserAction||B.action).onClicked.addListener(()=>B.tabs.create({url:B.runtime.getURL('planner.html')}));
const P=k=>new Promise(r=>{try{const q=B.storage.local.get(k,o=>r(o||{}));if(q&&q.then)q.then(o=>r(o||{}))}catch(e){r({})}});
// Start conservatively until the persisted pause state is known. Changes received
// while the initial read is pending take precedence over that stale result.
let BG_PAUSED=true,BG_REV=0,RQ=0;const BG_TIMERS=new Set(),BG_WORKERS=new Set();
const bgTimer=(fn,ms)=>{if(BG_PAUSED)return 0;const id=setTimeout(()=>{BG_TIMERS.delete(id);if(!BG_PAUSED)fn()},ms);BG_TIMERS.add(id);return id};
const cancelBgTimer=id=>{clearTimeout(id);BG_TIMERS.delete(id)};
async function clearPlannerAlarms(){if(!B.alarms)return;const rev=BG_REV;try{const all=await B.alarms.getAll();if(!BG_PAUSED||rev!==BG_REV)return;for(const a of all)if(BG_PAUSED&&rev===BG_REV&&(a.name==='pcp-upd'||a.name==='pcp-pubver'||a.name.startsWith('pcp|')))await B.alarms.clear(a.name)}catch(_){}}
function startBackground(){if(BG_PAUSED)return;try{if(B.alarms){B.alarms.create('pcp-upd',{periodInMinutes:5});B.alarms.create('pcp-pubver',{periodInMinutes:30})}}catch(_){}reschedule();bgTimer(checkDisk,5000);bgTimer(checkPublic,8000)}
function applyBackgroundPause(value){BG_PAUSED=!!value;BG_REV++;if(BG_PAUSED){for(const id of BG_TIMERS)clearTimeout(id);BG_TIMERS.clear();RQ=0;for(const cancel of [...BG_WORKERS])cancel();clearPlannerAlarms()}else startBackground()}
try{B.storage.onChanged.addListener((c,a)=>{if(a==='local'&&c.pcpPaused)applyBackgroundPause(!!c.pcpPaused.newValue)})}catch(_){}
const pauseAtBoot=BG_REV;const BG_READY=P('pcpPaused').then(o=>{if(BG_REV===pauseAtBoot)applyBackgroundPause(!!o.pcpPaused)});
async function bgActive(){await BG_READY;return !BG_PAUSED}


let MEGA=null;async function megaData(){if(MEGA)return MEGA;try{const r=await fetch(B.runtime.getURL('data/mega.json'));const m=await r.json();let sp=null;try{const r2=await fetch(B.runtime.getURL('data/species.json'));const j=await r2.json();sp={sp:Object.fromEntries(Object.entries(j.sp||{}).map(([k,v])=>[k,{n:v&&v.n}]))}}catch(e){}MEGA={mega:m,species:sp}}catch(e){MEGA=null}return MEGA}
// 0.2.9.6：快照和提醒设置读一次放内存，之后只靠变化通知更新（以前每分钟都从存储里整包取一次）
let BMEM=null;try{B.storage.onChanged.addListener((c,a)=>{if(a!=='local'||!BMEM)return;if(c.pcpSnap)BMEM.pcpSnap=c.pcpSnap.newValue;if(c.pcpRem)BMEM.pcpRem=c.pcpRem.newValue})}catch(e){}
async function load(){if(!BMEM){const o=await P(['pcpSnap','pcpRem']);if(!BMEM)BMEM={pcpSnap:o.pcpSnap,pcpRem:o.pcpRem}}return {snap:BMEM.pcpSnap,prefs:PCR.norm(BMEM.pcpRem),data:await megaData()}}
// 0.2.9.6：存档快照变了但提醒时刻没变，就不再把几百个闹钟全删了重建
let RSIG=null;async function reschedule(){if(!B.alarms||!await bgActive())return;const rev=BG_REV;const {snap,prefs,data}=await load();if(BG_PAUSED||rev!==BG_REV)return;const now=Date.now();
  const want=prefs.notify?PCR.events(snap,prefs,data,now).slice(0,200).filter(e=>e.at>now&&e.at<now+7*864e5):[];
  const sig=want.map(e=>e.key+'@'+e.at).join(',');const all=await B.alarms.getAll();if(BG_PAUSED||rev!==BG_REV)return;const hasTick=all.some(a=>a.name==='pcp|tick');
  if(sig===RSIG&&hasTick)return;RSIG=sig;
  const keep=new Set(want.map(e=>'pcp|ev|'+e.key));for(const a of all)if(!BG_PAUSED&&rev===BG_REV&&a.name.startsWith('pcp|ev|')&&!keep.has(a.name))await B.alarms.clear(a.name);
  if(BG_PAUSED||rev!==BG_REV)return;if(!hasTick)B.alarms.create('pcp|tick',{periodInMinutes:1});
  const have=new Map(all.map(a=>[a.name,a.scheduledTime]));for(const e of want){const n='pcp|ev|'+e.key;if(have.get(n)!==e.at)B.alarms.create(n,{when:e.at})}}
async function fire(){if(!await bgActive())return;const rev=BG_REV;const {snap,prefs,data}=await load();if(BG_PAUSED||rev!==BG_REV)return;if(!prefs.notify||!snap)return;const now=Date.now();
  const o=await P('pcpSent');if(BG_PAUSED||rev!==BG_REV)return;const sent=o.pcpSent||{};let ch=false;
  for(const e of PCR.due(PCR.events(snap,prefs,data,now),now)){if(sent[e.key])continue;if(now-e.at>20*60000)continue;sent[e.key]=now;ch=true;
    try{B.notifications.create('pcp-'+e.key,{type:'basic',iconUrl:B.runtime.getURL('icon-96.png'),title:e.title,message:e.body,priority:e.urgent?2:0,requireInteraction:!!e.urgent})}catch(x){}}
  for(const k of Object.keys(sent))if(now-sent[k]>3*864e5){delete sent[k];ch=true}
  if(ch)B.storage.local.set({pcpSent:sent})}
if(B.alarms)B.alarms.onAlarm.addListener(a=>{if(a.name&&a.name.startsWith('pcp|'))fire()});
try{B.storage.onChanged.addListener((c,a)=>{if(!BG_PAUSED&&a==='local'&&(c.pcpSnap||c.pcpRem)){cancelBgTimer(RQ);RQ=bgTimer(reschedule,2000)}})}catch(e){}
// 扩展刚装上/重新载入后：把新版本脚本注入已经打开的游戏页（不刷新游戏页）；如果是点「更新」触发的，再让页面把规划器打开
// 更新或重新载入后，已经开着的游戏页里还是旧脚本（连不上扩展了）。这里先问一声「你还在吗」，没人应答才把脚本重新放进去；
// 刚更新完会隔几秒再查两次，之后切回游戏页、每 5 分钟也会顺手查一次，所以不用重启浏览器、也不用刷新游戏页。
const GFILES=['reminders.js','core.js','save-worker.js','game.js','wake-lock.js','hud-perf.js'];
async function alive(id){try{const r=await B.tabs.sendMessage(id,{pcp:'ping'});return !!(r&&r.v===B.runtime.getManifest().version)}catch(e){return false}}
async function ensureTab(t){if(!await bgActive())return false;if(!t||t.id==null||t.discarded||t.status==='loading'||!/^https:\/\/pokecatch-online\.app\//.test(t.url||''))return false;if(await alive(t.id))return true;if(BG_PAUSED)return false;
  try{if(B.scripting&&B.scripting.executeScript)await B.scripting.executeScript({target:{tabId:t.id},files:GFILES});else for(const f of GFILES)await B.tabs.executeScript(t.id,{file:f})}catch(e){return false}return alive(t.id)}
async function ensureAll(){if(!await bgActive())return;try{const tabs=await B.tabs.query({url:'https://pokecatch-online.app/*'});for(const t of tabs)await ensureTab(t)}catch(e){}}
async function reinject(){if(!await bgActive())return;try{const o=await P('pcpReopen');const fresh=o.pcpReopen&&Date.now()-o.pcpReopen<2*60000;
  if(o.pcpReopen)B.storage.local.remove('pcpReopen');
  const tabs=await B.tabs.query({url:'https://pokecatch-online.app/*'});if(!tabs.length)return;if(fresh)B.storage.local.set({pcpOpenOnLoad:Date.now()});
  await ensureAll();bgTimer(ensureAll,4000);bgTimer(ensureAll,15000)}catch(e){}}
try{B.tabs.onActivated.addListener(i=>{if(BG_PAUSED)return;B.tabs.get(i.tabId).then(ensureTab).catch(()=>{})})}catch(e){}
try{B.runtime.onInstalled.addListener(()=>{reinject()})}catch(e){}
try{B.runtime.onInstalled.addListener(reschedule);B.runtime.onStartup&&B.runtime.onStartup.addListener(reschedule)}catch(e){}
// 规划器里点「发一条测试通知」才会发（用户点的）
try{B.runtime.onMessage.addListener(m=>{if(m&&m.pcp==='test'){B.notifications.create('pcp-test-'+Date.now(),{type:'basic',iconUrl:B.runtime.getURL('icon-96.png'),title:'规划器提醒测试',message:'能看到这条，说明 Windows 右下角通知是通的。',priority:2})}})}catch(e){}
// Initial scheduling occurs after BG_READY.

// ---- 自动更新（无需确认）----
// 电脑上有个小脚本（定时任务）把新版本文件放进扩展所在的文件夹；这里每 5 分钟读一次文件夹里的 manifest.json，
// 版本号比正在运行的新，就记一笔「更新后重新打开规划器」，然后让扩展自己重新载入。
async function checkDisk(){if(!await bgActive())return;const rev=BG_REV;try{const r=await fetch(B.runtime.getURL('manifest.json')+'?t='+Date.now(),{cache:'no-store'});const j=await r.json();
  if(BG_PAUSED||rev!==BG_REV)return;const cur=B.runtime.getManifest().version;if(j&&j.version&&j.version!==cur){const o=await P('pcpLastReload');if(o.pcpLastReload&&Date.now()-o.pcpLastReload<60000)return;
    if(BG_PAUSED||rev!==BG_REV)return;await B.storage.local.set({pcpReopen:Date.now(),pcpLastReload:Date.now()});if(!BG_PAUSED&&rev===BG_REV)B.runtime.reload()}}catch(e){}}

try{B.alarms&&B.alarms.onAlarm.addListener(a=>{if(a.name==='pcp-upd'){checkDisk();ensureAll()}})}catch(e){}
try{B.runtime.onMessage.addListener(m=>{if(m&&m.pcp==='checkupdate')checkDisk()})}catch(e){}


// ---- 公开仓库版本检查（不用令牌）----
// 大约每 30 分钟读一次 goupenguin/pokecatch-planner/version.json；比正在运行的新，就通知规划器显示横幅。
const PUB_VER='https://raw.githubusercontent.com/goupenguin/pokecatch-planner/main/version.json';
const PUB_ZIP='https://raw.githubusercontent.com/goupenguin/pokecatch-planner/main/pcplanner-chrome.zip';
async function checkPublic(){if(!await bgActive())return;const rev=BG_REV;if(globalThis.navigator&&navigator.onLine===false)return;try{
  const r=await fetch(PUB_VER+'?t='+Date.now(),{cache:'no-store'});if(!r.ok)return;
  const j=await r.json();if(BG_PAUSED||rev!==BG_REV)return;const cur=B.runtime.getManifest().version;if(!j||!j.version)return;
  if(compareVer(j.version,cur)<=0){B.storage.local.remove('pcpPubUpdate');return}
  // 磁盘版本还没变（本地 updater 还没跑到）才提示下载
  let disk=cur;try{const r2=await fetch(B.runtime.getURL('manifest.json')+'?t='+Date.now(),{cache:'no-store'});disk=(await r2.json()).version}catch(e){}
  if(BG_PAUSED||rev!==BG_REV)return;if(disk===j.version){B.storage.local.remove('pcpPubUpdate');return}
  await B.storage.local.set({pcpPubUpdate:{version:j.version,zip:PUB_ZIP,at:Date.now()}})
}catch(e){}}
function compareVer(a,b){const x=a.split('.').map(n=>+n||0),y=b.split('.').map(n=>+n||0);for(let i=0;i<Math.max(x.length,y.length);i++){const d=(x[i]||0)-(y[i]||0);if(d)return d}return 0}

try{B.alarms&&B.alarms.onAlarm.addListener(a=>{if(a.name==='pcp-pubver')checkPublic()})}catch(e){}


// ---- 首领选队提示：游戏页发来「现在队里是哪几只」，这里在后台把这队模拟一遍，算出胜率（只读存档快照，不碰游戏）----
// Run at most one on-demand background calculation at a time.
// A queued operation rechecks pause when it begins.
let BG_COMPUTE_TAIL=Promise.resolve();
async function queueBackgroundCompute(run){await BG_READY;const rev=BG_REV;if(BG_PAUSED)return {err:'paused'};const invoke=()=>BG_PAUSED||rev!==BG_REV?{err:'paused'}:run();const result=BG_COMPUTE_TAIL.then(invoke,invoke);BG_COMPUTE_TAIL=result.catch(()=>{});return result}
let CALCD=null;async function calcData(){if(CALCD)return CALCD;const f=['species','ug','boss','xp','taste','evo','bloc','moves'];const D={};
  const got=await Promise.all(f.map(n=>fetch(B.runtime.getURL('data/'+n+'.json')).then(r=>r.json()).catch(err=>{if(n==='bloc'||n==='moves')return null;throw err})));f.forEach((n,i)=>{if(got[i]!=null)D[n]=got[i]});PCJ.setData(D);CALCD=D;return D}
async function bossEval(m){if(!await bgActive())return {err:'paused'};const rev=BG_REV;if(typeof PCJ==='undefined'||typeof PCC==='undefined')return {err:'nocalc'};await calcData();if(BG_PAUSED||rev!==BG_REV)return {err:'paused'};
  const o=await P('pcpSnap');if(BG_PAUSED||rev!==BG_REV)return {err:'paused'};const snap=o.pcpSnap;if(!snap||!Array.isArray(snap.mons))return {err:'nosnap'};
  return new Promise((resolve,reject)=>{let w;try{w=new Worker(B.runtime.getURL('worker.js'))}catch(e){reject(e);return}
    let done=false;const finish=(err,value)=>{if(done)return;done=true;BG_WORKERS.delete(cancel);clearTimeout(timer);w.terminate();err?reject(err):resolve(value)};
    const cancel=()=>finish(new Error('paused'));BG_WORKERS.add(cancel);const timer=setTimeout(()=>finish(new Error('timeout')),120000);
    w.onerror=e=>finish(new Error(e.message||'Worker 失败'));w.onmessage=e=>{const x=e.data||{};if(x.t==='evalDone')finish(null,x.res);else if(x.t==='fail')finish(new Error(x.err||'Worker 失败'))};
    w.postMessage({t:'bossEval',base:B.runtime.getURL('data/'),snap,bid:+m.bid,uids:m.uids||[]})})}
try{B.runtime.onMessage.addListener((m,s,send)=>{if(m&&m.pcp==='bossEval'){queueBackgroundCompute(()=>bossEval(m)).then(send,e=>send({err:String(e&&e.message||e)}));return true}})}catch(e){}

// ---- 游戏里打开选队框时，如果这一场还没算过（比如超级团体战），后台现算一次，存进缓存（只读存档快照）----
async function bossPlan(m){if(!await bgActive())return {err:'paused'};const rev=BG_REV;if(typeof PCJ==='undefined')return {err:'nocalc'};await calcData();if(BG_PAUSED||rev!==BG_REV)return {err:'paused'};
  const o=await P(['pcpSnap','pcpCalcCache']);if(BG_PAUSED||rev!==BG_REV)return {err:'paused'};const snap=o.pcpSnap;if(!snap||!Array.isArray(snap.mons))return {err:'nosnap'};
  let guides=null;try{guides=await (await fetch(B.runtime.getURL('data/guides.json'))).json()}catch(e){}
  const job={k:'boss',bid:+m.bid,size:+m.size||6,rule:m.mega?(PCJ.MEGA_RAID_IDS.includes(+m.bid)?PCC.BOSSRULE.mega:PCC.BOSSRULE.plain):(m.elite?PCC.BOSSRULE.elite:PCC.BOSSRULE.legend),...(m.elite?{elite:1}:{})};
  if(BG_PAUSED||rev!==BG_REV)return {err:'paused'};const SH=PCC.shinyCtx(snap);const ver=PCJ.verOf?PCJ.verOf({},'ondemand'):'ondemand';
  const tag=PCJ.tagOf(job);const key=PCJ.keyOf(job,snap,SH,ver);
  const C0=o.pcpCalcCache&&typeof o.pcpCalcCache==='object'?o.pcpCalcCache:{};
  C0.byKey=C0.byKey||{};C0.byTag=C0.byTag||{};
  const old=C0.byKey[key];if(old&&old.res&&!old.res.err&&!old.res.none){C0.byTag[tag]=key;await B.storage.local.set({pcpCalcCache:C0});return {ok:1,cached:1}}
  const t0=Date.now();
  // 扩展后台页也运行在浏览器主线程上；重计算必须交给独立 Worker。
  const res=await new Promise((resolve,reject)=>{let w;try{w=new Worker(B.runtime.getURL('worker.js'))}catch(e){reject(e);return}
    let done=false;const timer=setTimeout(()=>finish(new Error('timeout')),120000);
    const cancel=()=>finish(new Error('paused'));BG_WORKERS.add(cancel);
    const finish=(err,value)=>{if(done)return;done=true;BG_WORKERS.delete(cancel);clearTimeout(timer);w.terminate();err?reject(err):resolve(value)};
    w.onerror=e=>finish(new Error(e.message||'Worker 失败'));
    w.onmessage=e=>{const x=e.data||{};if(x.t==='done')finish(null,x.res);else if(x.t==='fail')finish(new Error(x.err||'Worker 失败'))};
    w.postMessage({t:'run',base:B.runtime.getURL('data/'),jobs:[{job,key,tag}],snap,ver})});
  if(BG_PAUSED||rev!==BG_REV)return {err:'paused'};if(!res||res.err||res.none)return {err:res&&res.err||'nores'};
  const o2=await P('pcpCalcCache');if(BG_PAUSED||rev!==BG_REV)return {err:'paused'};const C1=o2.pcpCalcCache&&typeof o2.pcpCalcCache==='object'?o2.pcpCalcCache:{};
  C1.byKey=C1.byKey||{};C1.byTag=C1.byTag||{};
  C1.byKey[key]={tag,res,at:Date.now(),ms:Date.now()-t0,onDemand:1};C1.byTag[tag]=key;
  await B.storage.local.set({pcpCalcCache:C1});return {ok:1,ms:Date.now()-t0}}
try{B.runtime.onMessage.addListener((m,s,send)=>{if(m&&m.pcp==='bossPlan'){queueBackgroundCompute(()=>bossPlan(m)).then(send,e=>send({err:String(e&&e.message||e)}));return true}})}catch(e){}

// ---- 0.4.1：糖果工厂（今日属性）和宝可方块首领（10 只）的最优队伍。游戏页打开选队框时来问；按「存档里会影响结果的部分 + 属性/首领」记住，存档没变不重算 ----
let EVTD=null;async function evtData(){if(EVTD)return EVTD;await calcData();const g=n=>fetch(B.runtime.getURL('data/'+n+'.json')).then(r=>r.json());
  const [bloc,moves]=await Promise.all([g('bloc'),g('moves')]);PCB.set(bloc);PCB.setMoves(moves);PCF.set(bloc,moves,CALCD.species,CALCD.evo);EVTD={bloc,moves};return EVTD}
const evtHash=t=>{let h=0x811c9dc5;for(let i=0;i<t.length;i++){h^=t.charCodeAt(i);h=Math.imul(h,16777619)>>>0}return h.toString(36)};
const EVT_BUSY={};
async function evtPlan(m){if(!await bgActive())return {err:'paused'};const rev=BG_REV;if(typeof PCF==='undefined'||typeof PCB==='undefined'||typeof PCC==='undefined')return {err:'nocalc'};
  const kind=m.kind==='bloc'?'bloc':'candy';const arg=kind==='bloc'?String(+m.bid||''):String(m.type||'');if(!arg||(kind==='candy'&&!PCF.TYPES.includes(arg)))return {err:'noarg'};
  const o=await P(['pcpSnap','pcpEvtPlan']);if(BG_PAUSED||rev!==BG_REV)return {err:'paused'};const snap=o.pcpSnap;if(!snap||!Array.isArray(snap.mons))return {err:'nosnap'};
  const box=snap.mons.filter(x=>!x.w||x.w==='box');const ver=B.runtime.getManifest().version;
  const key=kind+'|'+arg+'|'+ver+'|'+evtHash(JSON.stringify(snap.mons.map(x=>[x.u,x.i,x.l,x.r,x.s,x.taste,x.b||0,x.w||'box']))+'|'+JSON.stringify((snap.dexShiny||[]).slice().sort((a,b)=>a-b))+(kind==='candy'?'|'+JSON.stringify((snap.candy&&snap.candy.last)||null)+'|'+((snap.training&&+snap.training.speed)||1):''));
  const C0=o.pcpEvtPlan&&typeof o.pcpEvtPlan==='object'?o.pcpEvtPlan:{};
  if(C0[key]&&!m.force)return {ok:1,cached:1,key,res:C0[key].res};
  if(EVT_BUSY[key])return EVT_BUSY[key];
  return EVT_BUSY[key]=(async()=>{try{
    const res=await new Promise((resolve,reject)=>{let w;try{w=new Worker(B.runtime.getURL('evtworker.js'))}catch(e){reject(e);return}
      let done=false;const timer=setTimeout(()=>finish(new Error('timeout')),120000);
      const cancel=()=>finish(new Error('paused'));BG_WORKERS.add(cancel);
      const finish=(err,value)=>{if(done)return;done=true;BG_WORKERS.delete(cancel);clearTimeout(timer);w.terminate();err?reject(err):resolve(value)};
      w.onerror=e=>finish(new Error(e.message||'Worker failed'));
      w.onmessage=e=>{const x=e.data||{};if(x.t==='progress'&&kind==='candy')B.storage.local.set({pcpCandyProgress:{type:arg,label:x.label}});if(x.t==='done')finish(null,x.res);else if(x.t==='fail')finish(new Error(x.err||'Worker failed'))};
      w.postMessage({t:'run',base:B.runtime.getURL('data/'),kind,arg,snap})});
    if(BG_PAUSED||rev!==BG_REV)return {err:'paused'};
    const o2=await P('pcpEvtPlan');if(BG_PAUSED||rev!==BG_REV)return {err:'paused'};const C1=o2.pcpEvtPlan&&typeof o2.pcpEvtPlan==='object'?o2.pcpEvtPlan:{};
    const ks=Object.keys(C1).filter(k=>k.startsWith(kind+'|')).sort((a,b)=>(C1[a].at||0)-(C1[b].at||0));const limit=kind==='candy'?18:12;while(ks.length>=limit)delete C1[ks.shift()];
    C1[key]={res,at:Date.now()};C1['last|'+kind+'|'+arg]={key,at:Date.now()};await B.storage.local.set({pcpEvtPlan:C1});return {ok:1,key,res}}
  catch(e){return {err:String(e&&e.message||e)}}finally{delete EVT_BUSY[key]}})()}
try{B.runtime.onMessage.addListener((m,s,send)=>{if(m&&m.pcp==='evtPlan'){queueBackgroundCompute(()=>evtPlan(m)).then(send,e=>send({err:String(e&&e.message||e)}));return true}})}catch(e){}

// 0.4.23：面板里的「— 缩小」「关闭」双保险——面板发来的扩展消息，原样转给它所在标签页的游戏页脚本
try{B.runtime.onMessage.addListener((m,s)=>{if(!m||(m.pcp!=='panel-collapse'&&m.pcp!=='panel-close'))return;const id=s&&s.tab&&s.tab.id;if(id==null)return;try{const r=B.tabs.sendMessage(id,m,{frameId:0});if(r&&r.catch)r.catch(()=>{})}catch(e){}})}catch(e){}
