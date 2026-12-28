/* 存档同步（配对后按设置启用，没有配对信息不上传）。
   每 30 分钟、只在游戏页开着时，把规划器自己读出的快照里「白名单里的字段」上传到私有仓库 example/private-backup 的 players/<玩家名>/ 下：
   第一次和对不上时传完整快照，平时只传变了的部分。只读扩展自己的快照；不碰游戏、不写游戏存档或线上存档；
   绝不上传登录信息、cookie、令牌、邮箱、设备名、训练家名字。0.2.9.13 起白名单含 seed（since/id，仅用于 fixedRoll 进度）和 pace；不含任何登录凭证。口令只存在本机扩展存储里。 */
(function(){
const B=globalThis.browser||globalThis.chrome;const REPO='example/private-backup',API='https://api.github.com/repos/'+REPO+'/contents/';
// A rejected read is not an empty configuration. Always settle so the next
// manual request or scheduled check can proceed after a transient failure.
function local655(method,arg){
  if(globalThis.browser)return Promise.resolve().then(()=>B.storage.local[method](arg));
  return new Promise((resolve,reject)=>{
    const result=B.storage.local[method](arg,value=>{
      const err=B.runtime.lastError;
      if(err)reject(err);else resolve(value);
    });
    result?.then?.(resolve,reject);
  });
}
const P=k=>local655('get',k).then(o=>o||{});
const S=o=>local655('set',o);
const syncError655=e=>{try{globalThis.PCPD?.swallow?.('sync.local',e)}catch{}};
// 白名单：只有这些键会离开本机
const KEYS=['v','readAt','money','lastTick','mons','dexShiny','dexCaught','mega','battles','items','team','teamSets','buddy','buffs','eggs','under','badges','cur','elite','belue','tradeExp','seed','pace','wildN','legTries','perfLog','snipeTrace'];
const MONK=['u','i','l','x','s','r','c','w','taste','fav','tries'];
const BAD=/token|auth|session|cookie|passw|secret|email|mail|credential|bearer|jwt|refresh|access/i;
function scrub(v,d=0){if(v==null)return v;if(d>24)return null;if(Array.isArray(v))return v.map(x=>scrub(x,d+1));if(typeof v==='object'){const o={};for(const [k,x] of Object.entries(v)){if(BAD.test(k)||k==='__proto__')continue;o[k]=scrub(x,d+1)}return o}if(typeof v==='string'&&(v.length>400||/^(ey[A-Za-z0-9_-]{10,}\.|gh[pousr]_|github_pat_)/.test(v)))return null;return v}
// Only fixed event codes and numeric fields. Never forward free text, DOM or raw saves.
function traceRows(log){
  const nums=(row,keys)=>Object.fromEntries(keys.filter(k=>Number.isSafeInteger(row[k])).map(k=>[k,row[k]]));
  const codes=['near','try','click','arrived','unconfirmed','changed','busy','blocked','yield','drift','battle','guard','drift_pause','handoff','encountered','hold'];
  return (Array.isArray(log)?log:[]).filter(r=>r?.report&&Number.isSafeInteger(r.at)).slice(0,10).map(r=>{
    const d=r.report;
    return {...nums(r,['at','id','when','part']),...nums(d,['target','actualId','encounterCh','encounterNode']),
      version:typeof d.version==='string'&&/^\d{1,3}\.\d{1,3}\.\d{1,4}$/.test(d.version)?d.version:null,
      status:['caught','missed','pending','escaped','converted','disabled','landed','registered'].includes(r.status)?r.status:'pending',
      steps:(Array.isArray(d.steps)?d.steps:[]).filter(Boolean).slice(-24).map(x=>({
        ...nums(x,['when','n','ch','node','enemy','battle','predicted']),
        event:codes.includes(x.event)?x.event:'state',phase:['night','day','morning'].includes(x.phase)?x.phase:null,
        shiny:!!x.shiny,reset:!!x.reset,hidden:!!x.hidden}))};
  });
}
function pick(snap){const o={};for(const k of KEYS)if(k in snap)o[k]=k==='snipeTrace'?traceRows(snap[k]):k==='mons'?(snap.mons||[]).map(m=>{if(!m||typeof m!=='object'||m.u==null)return null;const x={};for(const f of MONK)if(f in m)x[f]=m[f];return scrub(x)}):k==='perfLog'?scrub(Array.isArray(snap[k])?snap[k].slice(-20):[]):scrub(snap[k]);return o}
const fnv=s=>{let h=2166136261;for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),16777619);return (h>>>0).toString(36)};
const hashOf=o=>fnv(JSON.stringify(o));
function diff(a,b){const set={},del=[];for(const k of KEYS){if(k==='mons')continue;const x=JSON.stringify(a[k]),y=JSON.stringify(b[k]);if(x!==y){if(k in b)set[k]=b[k];else del.push(k)}}
  const am=new Map((a.mons||[]).map(m=>[m.u,JSON.stringify(m)])),bm=new Map((b.mons||[]).map(m=>[m.u,m]));const mset=[],mdel=[];
  for(const [u,m] of bm)if(am.get(u)!==JSON.stringify(m))mset.push(m);for(const u of am.keys())if(!bm.has(u))mdel.push(u);
  return {set,del,mset,mdel,n:Object.keys(set).length+del.length+mset.length+mdel.length}}
const b64=s=>{const u=new TextEncoder().encode(s);let t='';for(let i=0;i<u.length;i+=0x8000)t+=String.fromCharCode.apply(null,u.subarray(i,i+0x8000));return btoa(t)};
const NAME=/^[\p{L}\p{N}_-]{1,24}$/u;
let paused=true,syncAbort=null,startupTimer=null,sawPauseChange=false,resumeRequested=false;
async function gh(tok,method,path,body){const r=await fetch(API+path,{method,headers:{Authorization:'Bearer '+tok,Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28'},body:body?JSON.stringify(body):undefined,cache:'no-store',signal:syncAbort&&syncAbort.signal});
  if(r.status===404&&method==='GET')return null;if(!r.ok)throw new Error('github '+r.status);return r.json()}
// 0.2.9.8 免令牌同步：一次性配对链接 https://pokecatch-online.app/#pcp-pair=<配对码> 打开后，配对码只存在本机扩展存储里；
// 上传到自行配置的服务器 relay.invalid/pcp-sync（只收白名单字段，含 seed/pace；不收训练家名字和登录信息），盒子定时取走。不用 GitHub 令牌。
const RELAY='https://relay.invalid/pcp-sync/v1/';
async function rl(code,method,path,body){const r=await fetch(RELAY+path,{method,headers:{'X-PCP-Key':code,...(body?{'Content-Type':'application/json'}:{})},body:body?JSON.stringify(body):undefined,cache:'no-store',credentials:'omit',signal:syncAbort&&syncAbort.signal});
  const j=await r.json().catch(()=>({}));if(!r.ok)throw new Error('relay '+r.status);return j}
function isSyncCfgOn(cfg){const RL=!!(cfg&&cfg.relay&&/^[A-Za-z0-9_-]{24,80}$/.test(cfg.relay));return !!(cfg&&cfg.on!==false&&(RL||(cfg.token&&NAME.test(cfg.name||''))))}
let busy=false,syncEnabled=false;
let settingsUnavailable655=false;
async function run(force){
  if(settingsUnavailable655){
    if(!await readSyncSettings655(false))return settingsUnavailable655?'local':paused?'paused':'off';
  }
  if(paused)return 'paused';
  if(busy)return 'busy';
  if(globalThis.navigator&&navigator.onLine===false)return 'offline';
  busy=true;syncAbort=new AbortController();const cancelled=()=>paused||syncAbort.signal.aborted;try{
  // P-13：先单独读轻量配置 pcpSync；未开同步直接返回，绝不反序列化 400KB pcpSnap/pcpSyncState
  const c0=await P(['pcpSync']);if(cancelled())return;const cfg=c0.pcpSync;
  if(!isSyncCfgOn(cfg)){syncEnabled=false;stopSync();return 'off'}
  syncEnabled=true;
  const RL=!!(cfg.relay&&/^[A-Za-z0-9_-]{24,80}$/.test(cfg.relay));const cname=RL?'relay':cfg.name;
  const o=await P(['pcpSyncState','pcpSnap','pcpPerfLog']);if(cancelled())return;
  const st=o.pcpSyncState||{};const now=Date.now();if(!force&&st.retryAt&&now<st.retryAt)return;
  if(!force){const tabs=await B.tabs.query({url:'https://pokecatch-online.app/*'}).catch(()=>[]);if(cancelled()||!tabs.length)return}
  const snap=o.pcpSnap;if(!snap||!Array.isArray(snap.mons))return 'empty';const owner=globalThis.PCP?.ugOwner?.(snap),consent='pcpTrace_'+owner,log='pcpSnipeLog_'+owner;
  const allowed=owner&&(await P(consent))[consent]===true;
  const diag=allowed?(await P(log))[log]:null;
  if(cancelled())return;
  const cur=pick({...snap,perfLog:o.pcpPerfLog,snipeTrace:diag});
  if(cur.mons.includes(null))return 'empty';
  if(!allowed||!cur.snipeTrace.length)delete cur.snipeTrace;
  const h=hashOf(cur);const dir=RL?'':'players/'+encodeURIComponent(cfg.name)+'/';
  try{let full=!st.base||!st.baseHash||st.name!==cname||(now-(st.fullAt||0))>24*3600e3;
    // 盒子那边对不上时会写 ack.json 的 needFull，下次就传完整快照
    if(RL){const a=await rl(cfg.relay,'GET','ack');if(cancelled())return;if(a&&a.needFull&&(a.at||0)>(st.fullAt||0))full=true;if(typeof a?.player==='string'&&NAME.test(a.player)&&a.player!==cfg.name){cfg.name=a.player;await S({pcpSync:cfg})}}else{const ack=await gh(cfg.token,'GET',dir+'ack.json');if(cancelled())return;if(ack&&ack.content){try{const a=JSON.parse(decodeURIComponent(escape(atob(ack.content.replace(/\n/g,'')))));if(a.needFull&&(a.at||0)>(st.fullAt||0))full=true}catch(e){}}}
    if(cancelled())return;if(!full&&h===st.baseHash){await S({pcpSyncState:{...st,okAt:now,err:'',errAt:0,fail:0,retryAt:0,last:'nochange'}});return 'unchanged'}
    let body;if(full)body={kind:'full',ver:1,player:cfg.name,at:now,hash:h,snap:cur};else{const d=diff(st.base,cur);body={kind:'diff',ver:1,player:cfg.name,at:now,base:st.baseHash,hash:h,...d}}
    const name=dir+'inbox/'+new Date(now).toISOString().replace(/[:.]/g,'-')+'-'+(full?'full':'diff')+'.json';
    if(cancelled()||cur.snipeTrace&&(await P(consent))[consent]!==true)return;
    if(RL)await rl(cfg.relay,'POST','push',body);else await gh(cfg.token,'PUT',name,{message:(full?'full ':'diff ')+cfg.name,content:b64(JSON.stringify(body))});
    if(cancelled())return;
    await S({...(cur.snipeTrace?{['pcpTraceLast_'+owner]:now}:{}),pcpSyncState:{name:cname,base:cur,baseHash:h,fullAt:full?now:st.fullAt,okAt:now,fail:0,retryAt:0,last:full?'full':'diff'}});
    return 'done';
  }catch(e){
    if(cancelled())return;
    const fail=(st.fail||0)+1;
    // Never persist a response body, account label or private URL in the error.
    const err=/^(relay|github) [1-5][0-9]{2}$/.test(e?.message)?e.message:'sync failed';
    await S({pcpSyncState:{...st,fail,retryAt:now+Math.min(60,5*2**Math.min(4,fail-1))*60e3,err,errAt:now}});
    return 'failed';
  }
}catch(e){syncError655(e);return 'local'}finally{busy=false;syncAbort=null;if(resumeRequested&&!paused&&syncEnabled){resumeRequested=false;run(false)}}}
function scheduleSync(){if(!syncEnabled||paused)return;try{B.alarms&&B.alarms.create('pcp-sync',{periodInMinutes:30})?.catch?.(syncError655)}catch(e){}}
function stopSync(){if(startupTimer!==null){clearTimeout(startupTimer);startupTimer=null}try{B.alarms&&B.alarms.clear('pcp-sync')?.catch?.(syncError655)}catch(e){}if(syncAbort)syncAbort.abort()}
try{B.alarms.onAlarm.addListener(a=>{if(a.name==='pcp-sync')run(false)})}catch(e){}
try{B.storage.onChanged.addListener((c,area)=>{if(area!=='local')return;
  if(c.pcpSync){
    const {oldValue:old,newValue:next}=c.pcpSync;
    syncEnabled=isSyncCfgOn(next);
    if(!syncEnabled){resumeRequested=false;stopSync()}
    else if(!paused){
      // Pairing writes replace the config and reset the baseline together.
      // A relay merely confirming its label does not change the destination.
      const changed=old&&(old.relay!==next.relay||old.pairedAt!==next.pairedAt||
        (!next.relay&&(old.name!==next.name||old.token!==next.token)));
      if(changed&&busy){resumeRequested=true;syncAbort?.abort()}
      scheduleSync();
      if(!busy)run(false);
    }
  }
  if(!c.pcpPaused)return;sawPauseChange=true;paused=!!c.pcpPaused.newValue;if(paused){resumeRequested=false;stopSync()}else if(syncEnabled){scheduleSync();if(busy)resumeRequested=true;else run(false)}})}catch(e){}
try{B.runtime.onMessage.addListener((m,sender,send)=>{
  if(m?.pcp!=='syncnow')return;
  const task=run(true);
  if(m.receipt664!==true||typeof send!=='function')return;
  task.then(code=>send({sync664:code||'cancelled'}),()=>send({sync664:'local'})).catch(syncError655);
  return true;
})}catch(e){}
async function readSyncSettings655(start){
  try{
    const o=await P(['pcpPaused','pcpSync']);
    settingsUnavailable655=false;
    if(!sawPauseChange)paused=!!o.pcpPaused;
    syncEnabled=isSyncCfgOn(o.pcpSync);
    if(paused||!syncEnabled){stopSync();return false}
    scheduleSync();
    if(start&&!sawPauseChange)startupTimer=setTimeout(()=>{startupTimer=null;run(false)},30000);
    return true;
  }catch(e){settingsUnavailable655=true;syncError655(e);return false}
}
readSyncSettings655(true);
self.PCP_SYNC={pick,diff,hashOf,run};
})();
