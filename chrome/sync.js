/* 存档同步（配对后按设置启用，没有配对信息不上传）。
   自动同步只在游戏页开着时执行，每 30 分钟或空闲预计算结束时，把规划器快照里的白名单字段上传到已配对的私有同步端。
   第一次和对不上时传完整快照，平时只传变了的部分。只读扩展自己的快照；不碰游戏、不写游戏存档或线上存档；
   绝不上传登录信息、cookie、令牌、邮箱、设备名、训练家名字。0.2.9.13 起白名单含 seed（since/id，仅用于 fixedRoll 进度）和 pace；不含任何登录凭证。口令只存在本机扩展存储里。 */
(function(){
const B=globalThis.browser||globalThis.chrome,targets=globalThis.PCP_SYNC_TARGETS;
const API='https://api.github.com/repos/';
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
// Storage can also fail between the server acknowledgement and the upload.
// Keep that failure out of the remote retry counter.
class StorageError700 extends Error{}
function localError700(cause){throw new StorageError700('local storage',{cause})}
const P=k=>local655('get',k).then(o=>o||{},localError700);
const S=o=>local655('set',o).catch(localError700);
const syncError655=e=>{try{globalThis.PCPD?.swallow?.('sync.local',e)}catch{}};
// 白名单：只有这些键会离开本机
const KEYS=['v','readAt','money','lastTick','mons','dexShiny','dexCaught','mega','battles','items','team','teamSets','buddy','buffs','eggs','under','badges','cur','elite','belue','tradeExp','seed','pace','wildN','legTries','perfLog','snipeTrace'];
const MONK=['u','i','l','x','s','r','c','w','taste','fav','tries'];
const BAD=/token|auth|session|cookie|passw|secret|email|mail|credential|bearer|jwt|refresh|access/i;
// Local roster keys remain usable. A loan can occur in a team, slot, and
// the keyed "used" set, so all references in a snapshot share one alias.
const PRIVATE_FIELD=/^(?:trainer|name|nickname|nick|notes?|label|memo|url|href|player|chat|contact|message|text|__proto__|prototype|constructor)$/i;
const PRIVATE_VALUE=/^(?:ey[A-Za-z0-9_-]{10,}\.|gh[pousr]_|github_pat_|bearer\s)|https?:\/\/|\S+@\S+\.\S+|\bf:[^:\s]+:[^\s]+/i;
function pick(snap){
  const roster=new Set(),loans=new Map();
  for(const m of Array.isArray(snap.mons)?snap.mons:[]){
    if(typeof m?.u==='string'||Number.isSafeInteger(m?.u))roster.add(String(m.u));
  }
  let nextLoan=0;
  const alias=u=>{
    if(!loans.has(u)){
      let key;
      do{key='loan~'+(++nextLoan)}while(roster.has(key));
      loans.set(u,key);
    }
    return loans.get(u);
  };
  function scrub(v,depth=0){
    if(v==null)return v;
    if(depth>24)return null;
    if(typeof v==='string'){
      if(v.startsWith('f:'))return alias(v);
      return v.length>400||PRIVATE_VALUE.test(v)?null:v;
    }
    if(Array.isArray(v))return v.map(x=>scrub(x,depth+1));
    if(typeof v!=='object')return v;
    const o={};
    for(const [k,x] of Object.entries(v)){
      const loan=k.startsWith('f:');
      if(!loan&&(BAD.test(k)||PRIVATE_FIELD.test(k)||PRIVATE_VALUE.test(k)))continue;
      o[loan?alias(k):k]=scrub(x,depth+1);
    }
    return o;
  }
  const fields=(v,list)=>Object.fromEntries(list.filter(k=>Object.hasOwn(v,k)).map(k=>[k,v[k]]));
  function member(m){
    if(!m||typeof m!=='object'||m.u==null)return null;
    const row={};
    for(const k of MONK)if(Object.hasOwn(m,k))row[k]=scrub(m[k],1);
    return row;
  }
  const teamMember=u=>(Number.isSafeInteger(u)||typeof u==='string')&&
    (roster.has(String(u))||String(u).startsWith('f:'))?scrub(u):null;
  const out={};
  for(const k of KEYS){
    if(!Object.hasOwn(snap,k))continue;
    const value=snap[k];
    if(k==='snipeTrace')out[k]=traceRows(value);
    else if(k==='mons')out[k]=Array.isArray(value)?value.map(member):[];
    else if(k==='perfLog'){
      out[k]=(Array.isArray(value)?value:[]).slice(-20).filter(r=>r&&typeof r==='object').map(r=>{
        const row=fields(r,['at','ms','moduleMs','fps','reason','module']);
        for(const field of Object.keys(row)){
          if(field==='reason'||field==='module'){
            if(typeof row[field]!=='string'||!/^[-.a-z0-9_]{1,64}$/i.test(row[field]))delete row[field];
          }else if(!Number.isFinite(row[field]))delete row[field];
        }
        return scrub(row);
      });
    }else if(k==='team'&&Array.isArray(value))out[k]=value.map(teamMember);
    else if(k==='teamSets'){
      if(!Array.isArray(value?.list))continue;
      const list=value.list.map(team=>Array.isArray(team)?team.map(teamMember):[]);
      out[k]={list,...(Number.isInteger(value.on)?{on:value.on}:{})};
    }else if(k==='seed'&&value&&typeof value==='object')out[k]=scrub(fields(value,['id','since']));
    else out[k]=scrub(value);
  }
  return out;
}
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
const fnv=s=>{let h=2166136261;for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),16777619);return (h>>>0).toString(36)};
const hashOf=o=>fnv(JSON.stringify(o));
function diff(a,b){const set={},del=[];for(const k of KEYS){if(k==='mons')continue;const x=JSON.stringify(a[k]),y=JSON.stringify(b[k]);if(x!==y){if(k in b)set[k]=b[k];else del.push(k)}}
  const am=new Map((a.mons||[]).map(m=>[m.u,JSON.stringify(m)])),bm=new Map((b.mons||[]).map(m=>[m.u,m]));const mset=[],mdel=[];
  for(const [u,m] of bm)if(am.get(u)!==JSON.stringify(m))mset.push(m);for(const u of am.keys())if(!bm.has(u))mdel.push(u);
  return {set,del,mset,mdel,n:Object.keys(set).length+del.length+mset.length+mdel.length}}
const b64=s=>{const u=new TextEncoder().encode(s);let t='';for(let i=0;i<u.length;i+=0x8000)t+=String.fromCharCode.apply(null,u.subarray(i,i+0x8000));return btoa(t)};
const NAME=/^[\p{L}\p{N}_-]{1,24}$/u;
let paused=true,syncAbort=null,startupTimer=null,sawPauseChange=false,resumeRequested=false;
async function gh(cfg,method,path,body,signal){
  const r=await fetch(API+cfg.repo+path,{method,headers:{Authorization:'Bearer '+cfg.token,
    Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28'},body:body?JSON.stringify(body):undefined,
    cache:'no-store',credentials:'omit',redirect:'error',signal});
  if(r.status===404&&method==='GET'&&path.endsWith('/ack.json'))return null;
  if(!r.ok)throw Error('github '+r.status);
  return r.json();
}
async function checkRepository884(cfg,signal){
  if(!targets?.repo(cfg.repo)||!targets.token(cfg.token))throw Error('github 403');
  if(B.permissions?.contains&&!await B.permissions.contains({origins:['https://api.github.com/*']}))throw Error('github 403');
  const r=await gh(cfg,'GET','',null,signal);
  if(r?.private!==true||r.visibility&&r.visibility!=='private'||r.permissions?.push===false||r.full_name?.toLowerCase()!==cfg.repo.toLowerCase()||
    !Number.isSafeInteger(r.id)||r.id<=0||cfg.repoId&&cfg.repoId!==r.id)throw Error('github 403');
  return r.id;
}
async function rl(code,method,path,body,signal){
  if(!targets?.relay||!targets.code(code))throw Error('relay 403');
  const r=await fetch(targets.relay+path,{method,headers:{'X-PCP-Key':code,...(body?{'Content-Type':'application/json'}:{})},
    body:body?JSON.stringify(body):undefined,cache:'no-store',credentials:'omit',redirect:'error',signal});
  if(!r.ok)throw Error('relay '+r.status);
  const j=await r.json();
  if(!j||typeof j!=='object'||Array.isArray(j)||j.ok===false||j.error||j.err||
    (method==='POST'?j.ok!==true:j.ok!==true&&typeof j.needFull!=='boolean'&&!NAME.test(j.player||'')))
    throw Error('relay receipt');
  return j;
}
function isSyncCfgOn(cfg){return !!(targets?.linked(cfg)&&cfg.on!==false)}
let syncEnabled=false,settingsUnavailable655=false;
// The worker can be woken by the very alarm it must handle. Do not mistake
// an unread preference for "paused", or postpone that alarm on every wake.
let boot700,configRevision700=0,inputRevision700=0,active700;
const sameOwner700=(a,b)=>a?.seed?.since===b?.seed?.since&&a?.seed?.id===b?.seed?.id;
const hasRoster700=s=>Array.isArray(s?.mons)&&s.mons.length>0;
async function run(force){
  if(boot700)await boot700;
  if(settingsUnavailable655){
    if(!await readSyncSettings655(false))return settingsUnavailable655?'local':paused?'paused':'off';
  }
  if(paused)return 'paused';
  if(active700){
    // One pending demand, never a queue of old snapshots. A manual request
    // can still pass the automatic tab/backoff checks while they are pending.
    if(force)active700.manual=true;
    if(active700.read!==inputRevision700){
      if(force)active700.next='manual';
      else if(!active700.next)active700.next='auto';
    }
    return 'busy';
  }
  if(globalThis.navigator&&navigator.onLine===false)return 'offline';
  const job=active700={read:inputRevision700,manual:!!force,next:'',ok:false};
  const controller=syncAbort=new AbortController();
  const cancelled=()=>paused||controller.signal.aborted;try{
  // P-13：先单独读轻量配置 pcpSync；未开同步直接返回，绝不反序列化 400KB pcpSnap/pcpSyncState
  const c0=await P(['pcpSync']);if(cancelled())return;const cfg=c0.pcpSync;
  if(!isSyncCfgOn(cfg)){syncEnabled=false;stopSync();return 'off'}
  syncEnabled=true;
  const RL=!!cfg.relay,cname=RL?'relay':cfg.repoId+'/'+cfg.name;
  if(!job.manual){
    const tabs=await B.tabs.query({url:'https://pokecatch-online.app/*'}).catch(()=>[]);
    if(cancelled()||!tabs.length&&!job.manual)return;
  }
  job.read=inputRevision700;job.next='';
  let o=await P(['pcpSyncState','pcpSnap','pcpPerfLog']);if(cancelled())return;
  const st=o.pcpSyncState||{},now=Date.now();
  if(!job.manual&&(st.blocked||st.retryAt&&now<st.retryAt))return;
  if(!hasRoster700(o.pcpSnap))return 'empty';
  const request=new AbortController(),abort=()=>request.abort();
  controller.signal.addEventListener('abort',abort,{once:true});
  const timeout=setTimeout(abort,15000);
  const dir=RL?'':'players/'+encodeURIComponent(cfg.name)+'/';
  // Never calculate deletions against an older, unredacted snapshot.
  try{let full=st.projection!==2||!hasRoster700(st.base)||!st.baseHash||st.name!==cname||(now-(st.fullAt||0))>24*3600e3;
    // 盒子那边对不上时会写 ack.json 的 needFull，下次就传完整快照
    if(RL){
      const a=await rl(cfg.relay,'GET','ack',null,request.signal);
      if(cancelled())return;
      if(a.needFull&&(a.at||0)>(st.fullAt||0))full=true;
      if(typeof a.player==='string'&&NAME.test(a.player)&&a.player!==cfg.name){cfg.name=a.player;await S({pcpSync:cfg})}
    }else{
      // A repository can become public, be renamed or be re-created after pairing.
      await checkRepository884(cfg,request.signal);
      if(cancelled())return;
      const ack=await gh(cfg,'GET','/contents/'+dir+'ack.json',null,request.signal);
      if(cancelled())return;
      if(ack?.content)try{
        const a=JSON.parse(decodeURIComponent(escape(atob(ack.content.replace(/\n/g,'')))));
        if(a.needFull&&(a.at||0)>(st.fullAt||0))full=true;
      }catch(e){}
    }
    if(cancelled())return;
    // The acknowledgement does not depend on the roster. If a save arrived
    // in the meantime, build exactly one payload from the latest local data.
    if(job.read!==inputRevision700){
      job.read=inputRevision700;job.next='';
      const fresh=await P(['pcpSnap','pcpPerfLog']);
      if(cancelled()||!sameOwner700(o.pcpSnap,fresh.pcpSnap))return;
      o=fresh;
    }
    const snap=o.pcpSnap;
    if(!hasRoster700(snap))return 'empty';
    const owner=globalThis.PCP?.ugOwner?.(snap),consent='pcpTrace_'+owner,log='pcpSnipeLog_'+owner;
    const allowed=owner&&(await P(consent))[consent]===true;
    const diag=allowed?(await P(log))[log]:null;
    if(cancelled())return;
    const cur=pick({...snap,perfLog:o.pcpPerfLog,snipeTrace:diag});
    if(cur.mons.includes(null))return 'empty';
    if(!allowed||!cur.snipeTrace.length)delete cur.snipeTrace;
    if(!sameOwner700(st.base,cur))full=true;
    const h=hashOf(cur);
    if(!full&&h===st.baseHash){
      await S({pcpSyncState:{...st,okAt:now,err:'',errAt:0,fail:0,blocked:false,retryAt:0,last:'nochange'}});
      if(cancelled())return;
      job.ok=true;return 'unchanged';
    }
    let body;if(full)body={kind:'full',ver:1,player:cfg.name,at:now,hash:h,snap:cur};else{const d=diff(st.base,cur);body={kind:'diff',ver:1,player:cfg.name,at:now,base:st.baseHash,hash:h,...d}}
    const name=dir+'inbox/'+new Date(now).toISOString().replace(/[:.]/g,'-')+'-'+(full?'full':'diff')+'.json';
    if(cur.snipeTrace&&(await P(consent))[consent]!==true)return;
    if(cancelled())return;
    if(RL)await rl(cfg.relay,'POST','push',body,request.signal);
    else {
      const receipt=await gh(cfg,'PUT','/contents/'+name,{message:(full?'full ':'diff ')+cfg.name,content:b64(JSON.stringify(body))},request.signal);
      if(!receipt?.content?.sha||!receipt?.commit?.sha)throw Error('github receipt');
    }
    if(cancelled())return;
    await S({...(cur.snipeTrace?{['pcpTraceLast_'+owner]:now}:{}),pcpSyncState:{projection:2,name:cname,base:cur,baseHash:h,fullAt:full?now:st.fullAt,okAt:now,fail:0,retryAt:0,last:full?'full':'diff'}});
    if(cancelled())return;
    job.ok=true;return 'done';
  }catch(e){
    if(cancelled())return;
    if(e instanceof StorageError700)throw e;
    const fail=(st.fail||0)+1;
    // Never persist a response body, account label or private URL in the error.
    const err=/^(relay|github) [1-5][0-9]{2}$/.test(e?.message)?e.message:'sync failed';
    const blocked=fail>=5||/ (401|403|404)$/.test(err);
    await S({pcpSyncState:{...st,fail,blocked,retryAt:now+Math.min(60,5*2**Math.min(4,fail-1))*60e3,err,errAt:now}});
    return 'failed';
  }finally{clearTimeout(timeout);controller.signal.removeEventListener('abort',abort)}
}catch(e){syncError655(e);return 'local'}finally{
  syncAbort=null;active700=null;
  if(job.ok)clearStartup700();
  const resume=resumeRequested;resumeRequested=false;
  if(!paused&&syncEnabled){
    if(resume)run(false);
    else if(job.ok&&job.next&&!cancelled())run(job.next==='manual');
  }
}}
async function scheduleSync(){
  if(!syncEnabled||paused||!B.alarms)return;
  if(B.alarms.get)try{
    if((await B.alarms.get('pcp-sync'))?.periodInMinutes===30)return;
  }catch(e){syncError655(e)}
  if(!syncEnabled||paused)return;
  try{await B.alarms.create('pcp-sync',{periodInMinutes:30})}catch(e){syncError655(e)}
}
function clearStartup700(){if(startupTimer!==null){clearTimeout(startupTimer);startupTimer=null}}
const probes=new Set();
function stopSync(){for(const request of probes)request.abort();clearStartup700();try{B.alarms&&B.alarms.clear('pcp-sync')?.catch?.(syncError655)}catch(e){}if(syncAbort)syncAbort.abort()}
try{B.alarms.onAlarm.addListener(a=>{if(a.name==='pcp-sync')run(false)})}catch(e){}
try{B.storage.onChanged.addListener((c,area)=>{if(area!=='local')return;
  if(c.pcpSnap||c.pcpPerfLog)inputRevision700++;
  const snap=c.pcpSnap;
  if(syncAbort&&snap?.oldValue&&(!snap.newValue||!sameOwner700(snap.oldValue,snap.newValue))){
    resumeRequested=false;
    syncAbort.abort();
  }
  if(c.pcpSync){
    configRevision700++;
    const {oldValue:old,newValue:next}=c.pcpSync;
    syncEnabled=isSyncCfgOn(next);
    if(!syncEnabled){resumeRequested=false;stopSync()}
    else if(!paused){
      // Pairing writes replace the config and reset the baseline together.
      // A relay merely confirming its label does not change the destination.
      const changed=old&&(old.relay!==next.relay||old.pairedAt!==next.pairedAt||
        (!next.relay&&(old.name!==next.name||old.token!==next.token||old.repoId!==next.repoId||old.repo!==next.repo)));
      if(active700&&(changed||syncAbort?.signal.aborted)){resumeRequested=true;syncAbort?.abort()}
      scheduleSync();
      if(!active700)run(false);
    }
  }
  if(c.pcpPaused){
    sawPauseChange=true;paused=!!c.pcpPaused.newValue;
    if(paused){resumeRequested=false;stopSync()}
    else if(syncEnabled){scheduleSync();if(active700)resumeRequested=true;else run(false)}
    return;
  }
  // One notification for the completed idle pass, never one per job.
  const idle=c.pcpIdleStatus575;
  if(!c.pcpSync&&idle?.newValue?.status==='idle'&&idle.newValue.at!==idle.oldValue?.at&&
    (syncEnabled||boot700||settingsUnavailable655))run(false);
})}catch(e){}
async function checkPair884(m,sender){
  if(!B.runtime.id||sender?.id!==B.runtime.id)return {status:'unavailable'};
  if(boot700)await boot700;
  if(settingsUnavailable655)return {status:'unavailable'};
  if(paused)return {status:'paused'};
  const url=sender.url?.split(/[?#]/,1)[0]||'';
  const rev=configRevision700,controller=new AbortController();
  probes.add(controller);
  const timer=setTimeout(()=>controller.abort(),15000);
  try{
    if(m.pcp==='checkRepo884'){
      if(url!==B.runtime.getURL('planner.html')||!targets?.token(m.token))
        return {status:'unavailable'};
      const repoId=await checkRepository884({repo:m.repo,token:m.token},controller.signal);
      return controller.signal.aborted||rev!==configRevision700?{status:'failed'}:{status:'verified',repoId};
    }
    if(!url.startsWith('https://pokecatch-online.app/')||!targets?.relay||!targets.code(m.code))return {status:'unavailable'};
    const ack=await rl(m.code,'GET','ack',null,controller.signal);
    if(!NAME.test(ack.player||'')||typeof ack.player!=='string'||controller.signal.aborted||rev!==configRevision700)return {status:'failed'};
    await S({pcpSync:{on:true,relay:m.code,name:ack.player,pairedAt:Date.now()},pcpSyncState:{}});
    return {status:'paired'};
  }catch(e){return {status:'failed'}}
  finally{probes.delete(controller);clearTimeout(timer)}
}
try{B.runtime.onMessage.addListener((m,sender,send)=>{
  if(m?.pcp==='pairSync884'||m?.pcp==='checkRepo884'){
    checkPair884(m,sender).then(send,()=>send({status:'failed'})).catch(syncError655);
    return true;
  }
  if(m?.pcp!=='syncnow')return;
  const task=run(true);
  if(m.receipt664!==true||typeof send!=='function')return;
  task.then(code=>send({sync664:code||'cancelled'}),()=>send({sync664:'local'})).catch(syncError655);
  return true;
})}catch(e){}
async function readSyncSettings655(start){
  try{
    const rev=configRevision700;
    const o=await P(['pcpPaused','pcpSync']);
    settingsUnavailable655=false;
    if(!sawPauseChange)paused=!!o.pcpPaused;
    if(rev===configRevision700)syncEnabled=isSyncCfgOn(o.pcpSync);
    if(paused||!syncEnabled){stopSync();return false}
    scheduleSync();
    if(start&&!sawPauseChange)startupTimer=setTimeout(()=>{startupTimer=null;run(false)},30000);
    return true;
  }catch(e){settingsUnavailable655=true;syncError655(e);return false}
}
boot700=readSyncSettings655(true).finally(()=>{boot700=null});
self.PCP_SYNC={pick,diff,hashOf,run};
})();
