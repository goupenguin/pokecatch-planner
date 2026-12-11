/* 后台：工具栏图标打开规划器；到点提醒（chrome.alarms + 系统通知 = Windows 右下角弹窗）。
   只读扩展自己存的快照和提醒设置；不碰游戏、不点、不吃树果。 */
const B=globalThis.browser||globalThis.chrome;
try{importScripts('reminders.js')}catch(e){}
try{if(typeof PCJ==='undefined')importScripts('core.js','calc.js','compute.js')}catch(e){}
try{if(typeof PCP_SYNC==='undefined'&&typeof importScripts==='function')importScripts('sync.js')}catch(e){}
(B.browserAction||B.action).onClicked.addListener(()=>B.tabs.create({url:B.runtime.getURL('planner.html')}));
const P=k=>new Promise(r=>{try{const q=B.storage.local.get(k,o=>r(o||{}));if(q&&q.then)q.then(o=>r(o||{}))}catch(e){r({})}});
let MEGA=null;async function megaData(){if(MEGA)return MEGA;try{const r=await fetch(B.runtime.getURL('data/mega.json'));const m=await r.json();let sp=null;try{const r2=await fetch(B.runtime.getURL('data/species.json'));const j=await r2.json();sp={sp:Object.fromEntries(Object.entries(j.sp||{}).map(([k,v])=>[k,{n:v&&v.n}]))}}catch(e){}MEGA={mega:m,species:sp}}catch(e){MEGA=null}return MEGA}
// 0.2.9.6：快照和提醒设置读一次放内存，之后只靠变化通知更新（以前每分钟都从存储里整包取一次）
let BMEM=null;try{B.storage.onChanged.addListener((c,a)=>{if(a!=='local'||!BMEM)return;if(c.pcpSnap)BMEM.pcpSnap=c.pcpSnap.newValue;if(c.pcpRem)BMEM.pcpRem=c.pcpRem.newValue})}catch(e){}
async function load(){if(!BMEM){const o=await P(['pcpSnap','pcpRem']);if(!BMEM)BMEM={pcpSnap:o.pcpSnap,pcpRem:o.pcpRem}}return {snap:BMEM.pcpSnap,prefs:PCR.norm(BMEM.pcpRem),data:await megaData()}}
// 0.2.9.6：存档快照变了但提醒时刻没变，就不再把几百个闹钟全删了重建
let RSIG=null;async function reschedule(){if(!B.alarms)return;const {snap,prefs,data}=await load();const now=Date.now();
  const want=prefs.notify?PCR.events(snap,prefs,data,now).slice(0,200).filter(e=>e.at>now&&e.at<now+7*864e5):[];
  const sig=want.map(e=>e.key+'@'+e.at).join(',');const all=await B.alarms.getAll();const hasTick=all.some(a=>a.name==='pcp|tick');
  if(sig===RSIG&&hasTick)return;RSIG=sig;
  const keep=new Set(want.map(e=>'pcp|ev|'+e.key));for(const a of all)if(a.name.startsWith('pcp|ev|')&&!keep.has(a.name))await B.alarms.clear(a.name);
  if(!hasTick)B.alarms.create('pcp|tick',{periodInMinutes:1});
  const have=new Map(all.map(a=>[a.name,a.scheduledTime]));for(const e of want){const n='pcp|ev|'+e.key;if(have.get(n)!==e.at)B.alarms.create(n,{when:e.at})}}
async function fire(){const {snap,prefs,data}=await load();if(!prefs.notify||!snap)return;const now=Date.now();
  const o=await P('pcpSent');const sent=o.pcpSent||{};let ch=false;
  for(const e of PCR.due(PCR.events(snap,prefs,data,now),now)){if(sent[e.key])continue;if(now-e.at>20*60000)continue;sent[e.key]=now;ch=true;
    try{B.notifications.create('pcp-'+e.key,{type:'basic',iconUrl:B.runtime.getURL('icon-96.png'),title:e.title,message:e.body,priority:e.urgent?2:0,requireInteraction:!!e.urgent})}catch(x){}}
  for(const k of Object.keys(sent))if(now-sent[k]>3*864e5){delete sent[k];ch=true}
  if(ch)B.storage.local.set({pcpSent:sent})}
if(B.alarms)B.alarms.onAlarm.addListener(a=>{if(a.name&&a.name.startsWith('pcp|'))fire()});
let RQ=0;try{B.storage.onChanged.addListener((c,a)=>{if(a==='local'&&(c.pcpSnap||c.pcpRem)){clearTimeout(RQ);RQ=setTimeout(reschedule,2000)}})}catch(e){}
// 扩展刚装上/重新载入后：把新版本脚本注入已经打开的游戏页（不刷新游戏页）；如果是点「更新」触发的，再让页面把规划器打开
// 更新或重新载入后，已经开着的游戏页里还是旧脚本（连不上扩展了）。这里先问一声「你还在吗」，没人应答才把脚本重新放进去；
// 刚更新完会隔几秒再查两次，之后切回游戏页、每 5 分钟也会顺手查一次，所以不用重启浏览器、也不用刷新游戏页。
const GFILES=['reminders.js','core.js','game.js'];
async function alive(id){try{const r=await B.tabs.sendMessage(id,{pcp:'ping'});return !!(r&&r.v===B.runtime.getManifest().version)}catch(e){return false}}
async function ensureTab(t){if(!t||t.id==null||t.discarded||t.status==='loading'||!/^https:\/\/pokecatch-online\.app\//.test(t.url||''))return false;if(await alive(t.id))return true;
  try{if(B.scripting&&B.scripting.executeScript)await B.scripting.executeScript({target:{tabId:t.id},files:GFILES});else for(const f of GFILES)await B.tabs.executeScript(t.id,{file:f})}catch(e){return false}return alive(t.id)}
async function ensureAll(){try{const tabs=await B.tabs.query({url:'https://pokecatch-online.app/*'});for(const t of tabs)await ensureTab(t)}catch(e){}}
async function reinject(){try{const o=await P('pcpReopen');const fresh=o.pcpReopen&&Date.now()-o.pcpReopen<2*60000;
  if(o.pcpReopen)B.storage.local.remove('pcpReopen');
  const tabs=await B.tabs.query({url:'https://pokecatch-online.app/*'});if(!tabs.length)return;if(fresh)B.storage.local.set({pcpOpenOnLoad:Date.now()});
  await ensureAll();setTimeout(ensureAll,4000);setTimeout(ensureAll,15000)}catch(e){}}
try{B.tabs.onActivated.addListener(i=>{B.tabs.get(i.tabId).then(ensureTab).catch(()=>{})})}catch(e){}
try{B.runtime.onInstalled.addListener(()=>{reinject()})}catch(e){}
try{B.runtime.onInstalled.addListener(reschedule);B.runtime.onStartup&&B.runtime.onStartup.addListener(reschedule)}catch(e){}
// 规划器里点「发一条测试通知」才会发（用户点的）
try{B.runtime.onMessage.addListener(m=>{if(m&&m.pcp==='test'){B.notifications.create('pcp-test-'+Date.now(),{type:'basic',iconUrl:B.runtime.getURL('icon-96.png'),title:'规划器提醒测试',message:'能看到这条，说明 Windows 右下角通知是通的。',priority:2})}})}catch(e){}
reschedule();

// ---- 自动更新（无需确认）----
// 电脑上有个小脚本（定时任务）把新版本文件放进扩展所在的文件夹；这里每 5 分钟读一次文件夹里的 manifest.json，
// 版本号比正在运行的新，就记一笔「更新后重新打开规划器」，然后让扩展自己重新载入。
async function checkDisk(){try{const r=await fetch(B.runtime.getURL('manifest.json')+'?t='+Date.now(),{cache:'no-store'});const j=await r.json();
  const cur=B.runtime.getManifest().version;if(j&&j.version&&j.version!==cur){const o=await P('pcpLastReload');if(o.pcpLastReload&&Date.now()-o.pcpLastReload<60000)return;
    await B.storage.local.set({pcpReopen:Date.now(),pcpLastReload:Date.now()});B.runtime.reload()}}catch(e){}}
try{B.alarms&&B.alarms.create('pcp-upd',{periodInMinutes:5})}catch(e){}
try{B.alarms&&B.alarms.onAlarm.addListener(a=>{if(a.name==='pcp-upd'){checkDisk();ensureAll()}})}catch(e){}
try{B.runtime.onMessage.addListener(m=>{if(m&&m.pcp==='checkupdate')checkDisk()})}catch(e){}
setTimeout(checkDisk,5000);

// ---- 公开仓库版本检查（不用令牌）----
// 大约每 30 分钟读一次 goupenguin/pokecatch-planner/version.json；比正在运行的新，就通知规划器显示横幅。
const PUB_VER='https://raw.githubusercontent.com/goupenguin/pokecatch-planner/main/version.json';
const PUB_ZIP='https://raw.githubusercontent.com/goupenguin/pokecatch-planner/main/pcplanner-chrome.zip';
async function checkPublic(){if(globalThis.navigator&&navigator.onLine===false)return;try{
  const r=await fetch(PUB_VER+'?t='+Date.now(),{cache:'no-store'});if(!r.ok)return;
  const j=await r.json();const cur=B.runtime.getManifest().version;if(!j||!j.version)return;
  if(compareVer(j.version,cur)<=0){B.storage.local.remove('pcpPubUpdate');return}
  // 磁盘版本还没变（本地 updater 还没跑到）才提示下载
  let disk=cur;try{const r2=await fetch(B.runtime.getURL('manifest.json')+'?t='+Date.now(),{cache:'no-store'});disk=(await r2.json()).version}catch(e){}
  if(disk===j.version){B.storage.local.remove('pcpPubUpdate');return}
  await B.storage.local.set({pcpPubUpdate:{version:j.version,zip:PUB_ZIP,at:Date.now()}})
}catch(e){}}
function compareVer(a,b){const x=a.split('.').map(n=>+n||0),y=b.split('.').map(n=>+n||0);for(let i=0;i<Math.max(x.length,y.length);i++){const d=(x[i]||0)-(y[i]||0);if(d)return d}return 0}
try{B.alarms&&B.alarms.create('pcp-pubver',{periodInMinutes:30})}catch(e){}
try{B.alarms&&B.alarms.onAlarm.addListener(a=>{if(a.name==='pcp-pubver')checkPublic()})}catch(e){}
setTimeout(checkPublic,8000);

// ---- 首领选队提示：游戏页发来「现在队里是哪几只」，这里在后台把这队模拟一遍，算出胜率（只读存档快照，不碰游戏）----
let CALCD=null;async function calcData(){if(CALCD)return CALCD;const f=['species','ug','boss','xp','taste','evo'];const D={};
  const got=await Promise.all(f.map(n=>fetch(B.runtime.getURL('data/'+n+'.json')).then(r=>r.json())));f.forEach((n,i)=>D[n]=got[i]);PCJ.setData(D);CALCD=D;return D}
async function bossEval(m){if(typeof PCJ==='undefined'||typeof PCC==='undefined')return {err:'nocalc'};await calcData();
  const o=await P('pcpSnap');const snap=o.pcpSnap;if(!snap||!Array.isArray(snap.mons))return {err:'nosnap'};
  const SH=PCC.shinyCtx(snap);try{PCC.setTiers(snap)}catch(e){}const team=(m.uids||[]).map(u=>snap.mons.find(x=>String(x.u)===String(u))).filter(Boolean);
  if(!team.length)return {win:0,dealt:0,n:0};const r=PCC.bossWin(+m.bid,team,SH,800);return {win:r.win,dealt:r.dealt,n:team.length}}
try{B.runtime.onMessage.addListener((m,s,send)=>{if(m&&m.pcp==='bossEval'){bossEval(m).then(send,e=>send({err:String(e&&e.message||e)}));return true}})}catch(e){}

// ---- 游戏里打开选队框时，如果这一场还没算过（比如超级团体战），后台现算一次，存进缓存（只读存档快照）----
async function bossPlan(m){if(typeof PCJ==='undefined')return {err:'nocalc'};await calcData();
  const o=await P(['pcpSnap','pcpCalcCache']);const snap=o.pcpSnap;if(!snap||!Array.isArray(snap.mons))return {err:'nosnap'};
  let guides=null;try{guides=await (await fetch(B.runtime.getURL('data/guides.json'))).json()}catch(e){}
  const job={k:'boss',bid:+m.bid,size:+m.size||6,rule:m.mega?PCC.BOSSRULE.mega:(m.elite?PCC.BOSSRULE.elite:PCC.BOSSRULE.legend),...(m.elite?{elite:1}:{})};
  const SH=PCC.shinyCtx(snap);const ver=PCJ.verOf?PCJ.verOf({},'ondemand'):'ondemand';
  const tag=PCJ.tagOf(job);const key=PCJ.keyOf(job,snap,SH,ver);
  const C0=o.pcpCalcCache&&typeof o.pcpCalcCache==='object'?o.pcpCalcCache:{};
  C0.byKey=C0.byKey||{};C0.byTag=C0.byTag||{};
  const old=C0.byKey[key];if(old&&old.res)return {ok:1,cached:1};
  const t0=Date.now();const res=PCJ.run(job,snap,ver);if(!res)return {err:'nores'};
  const o2=await P('pcpCalcCache');const C1=o2.pcpCalcCache&&typeof o2.pcpCalcCache==='object'?o2.pcpCalcCache:{};
  C1.byKey=C1.byKey||{};C1.byTag=C1.byTag||{};
  C1.byKey[key]={tag,res,at:Date.now(),ms:Date.now()-t0,onDemand:1};C1.byTag[tag]=key;
  await B.storage.local.set({pcpCalcCache:C1});return {ok:1,ms:Date.now()-t0}}
try{B.runtime.onMessage.addListener((m,s,send)=>{if(m&&m.pcp==='bossPlan'){bossPlan(m).then(send,e=>send({err:String(e&&e.message||e)}));return true}})}catch(e){}
