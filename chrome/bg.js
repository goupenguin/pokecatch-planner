/* 后台：工具栏图标打开规划器；到点提醒（chrome.alarms + 系统通知 = Windows 右下角弹窗）。
   只读扩展自己存的快照和提醒设置；不碰游戏、不点、不吃树果。 */
const B=globalThis.browser||globalThis.chrome;
try{importScripts('reminders.js')}catch(e){}
(B.browserAction||B.action).onClicked.addListener(()=>B.tabs.create({url:B.runtime.getURL('planner.html')}));
const P=k=>new Promise(r=>{try{const q=B.storage.local.get(k,o=>r(o||{}));if(q&&q.then)q.then(o=>r(o||{}))}catch(e){r({})}});
let MEGA=null;async function megaData(){if(MEGA)return MEGA;try{const r=await fetch(B.runtime.getURL('data/mega.json'));MEGA={mega:await r.json()}}catch(e){MEGA=null}return MEGA}
async function load(){const o=await P(['pcpSnap','pcpRem']);return {snap:o.pcpSnap,prefs:PCR.norm(o.pcpRem),data:await megaData()}}
async function reschedule(){if(!B.alarms)return;const {snap,prefs,data}=await load();
  const all=await B.alarms.getAll();for(const a of all)if(a.name.startsWith('pcp|'))await B.alarms.clear(a.name);
  B.alarms.create('pcp|tick',{periodInMinutes:1});
  if(!prefs.notify)return;const now=Date.now();
  for(const e of PCR.events(snap,prefs,data,now).slice(0,200)){if(e.at>now&&e.at<now+7*864e5)B.alarms.create('pcp|ev|'+e.key,{when:e.at})}}
async function fire(){const {snap,prefs,data}=await load();if(!prefs.notify||!snap)return;const now=Date.now();
  const o=await P('pcpSent');const sent=o.pcpSent||{};let ch=false;
  for(const e of PCR.due(PCR.events(snap,prefs,data,now),now)){if(sent[e.key])continue;if(now-e.at>20*60000)continue;sent[e.key]=now;ch=true;
    try{B.notifications.create('pcp-'+e.key,{type:'basic',iconUrl:B.runtime.getURL('icon-96.png'),title:e.title,message:e.body,priority:e.urgent?2:0,requireInteraction:!!e.urgent})}catch(x){}}
  for(const k of Object.keys(sent))if(now-sent[k]>3*864e5){delete sent[k];ch=true}
  if(ch)B.storage.local.set({pcpSent:sent})}
if(B.alarms)B.alarms.onAlarm.addListener(a=>{if(a.name&&a.name.startsWith('pcp|'))fire()});
try{B.storage.onChanged.addListener((c,a)=>{if(a==='local'&&(c.pcpSnap||c.pcpRem))reschedule()})}catch(e){}
// 扩展刚装上/重新载入后：把新版本脚本注入已经打开的游戏页（不刷新游戏页）；如果是点「更新」触发的，再让页面把规划器打开
async function reinject(){try{const o=await P('pcpReopen');const fresh=o.pcpReopen&&Date.now()-o.pcpReopen<2*60000;
  if(o.pcpReopen)B.storage.local.remove('pcpReopen');
  const tabs=await B.tabs.query({url:'https://pokecatch-online.app/*'});if(!tabs.length)return;if(fresh)B.storage.local.set({pcpOpenOnLoad:Date.now()});
  const files=['reminders.js','core.js','game.js'];
  for(const t of tabs){try{if(B.scripting&&B.scripting.executeScript)await B.scripting.executeScript({target:{tabId:t.id},files});else for(const f of files)await B.tabs.executeScript(t.id,{file:f})}catch(e){}}}catch(e){}}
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
try{B.alarms&&B.alarms.onAlarm.addListener(a=>{if(a.name==='pcp-upd')checkDisk()})}catch(e){}
try{B.runtime.onMessage.addListener(m=>{if(m&&m.pcp==='checkupdate')checkDisk()})}catch(e){}
setTimeout(checkDisk,5000);
