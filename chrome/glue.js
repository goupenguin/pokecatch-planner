/* 扩展里的规划器页面：从扩展存储拿快照；大小/面板宽度设置存在扩展存储里。 */
(function(){
const B=globalThis.browser||globalThis.chrome;
window.PCP_HOWTO='打开 Poke\'Catch 游戏页面，点右下角「规划」按钮，就会读取这台设备上的存档。';
const PCP_TK=new URLSearchParams(window.pcpQuery403||location.search).get('tk')||'';window.PCP_TK=PCP_TK;
// A load event also fires for browser error pages. Only the bundled planner
// can confirm that its UI has started, for this particular load of the frame.
if(window.parent!==window&&PCP_TK){
  const host='https://pokecatch-online.app';
  const reply=id=>{if(window.PCP_APP&&B.runtime?.id)
    window.parent.postMessage({pcp:'panel-ready517',id,tk:PCP_TK,version:B.runtime.getManifest().version},host)};
  window.addEventListener('message',e=>{
    if(e.source===parent&&e.origin===host&&e.data?.pcp==='panel-check517')reply(e.data.id);
  });
  window.addEventListener('DOMContentLoaded',()=>reply(0),{once:true});
  // Input inside the embedded planner does not bubble to the game window.
  // Stop work on the first event. Coalesce a burst into one final signal
  // with its age, so the ten-minute wait starts at the last real input.
  let lastInput=-Infinity,pendingInput=null,latestInput=0;
  function sendInput707(age){
    window.parent.postMessage({pcp:'panel-input707',tk:PCP_TK,age},host);
  }
  function input707(e){
    if(!e.isTrusted||document.hidden)return;
    const now=performance.now();
    if(now-lastInput>=1000){
      if(pendingInput!==null){clearTimeout(pendingInput);pendingInput=null}
      lastInput=now;sendInput707(0);return;
    }
    latestInput=now;
    if(pendingInput===null)pendingInput=setTimeout(()=>{
      pendingInput=null;
      if(!document.hidden){lastInput=performance.now();sendInput707(lastInput-latestInput)}
    },Math.ceil(1000-(now-lastInput)));
  }
  for(const type of ['pointerdown','pointermove','touchstart','touchmove','keydown','wheel','click'])
    window.addEventListener(type,input707,{capture:true,passive:true});
}
// srcdoc resolves bare fragments relative to the game URL. Keep them local.
document.addEventListener('click',e=>{
  const link=e.target.closest?.('a[href^="#"]');
  if(!link)return;
  e.preventDefault();
  const id=link.getAttribute('href').slice(1);
  if(id)document.getElementById(id)?.scrollIntoView({block:'start'});
});
/* 0.4.23：面板里的「— 缩小」「关闭」走两条路：postMessage 给游戏页 + 扩展消息（后台转发、直接发本标签页），任何一条到了都生效，同一次点击只执行一次 */
window.PCP_PANEL_CMD=kind=>{if(window.parent===window)return;const id=Date.now().toString(36)+Math.random().toString(36).slice(2,8);
  if(!window.__pcpTestNoPost)try{window.parent.postMessage({pcp:kind,tk:PCP_TK,id},'*')}catch(e){}
  const m={pcp:kind==='close'?'panel-close':'panel-collapse',id};
  try{const p=B.runtime.sendMessage(m);if(p&&p.catch)p.catch(()=>{})}catch(e){}
  try{const q=B.tabs&&B.tabs.getCurrent&&B.tabs.getCurrent();if(q&&q.then)q.then(t=>{if(t&&t.id!=null){const r=B.tabs.sendMessage(t.id,m,{frameId:0});if(r&&r.catch)r.catch(()=>{})}}).catch(()=>{})}catch(e){}};

const get=(k,cb)=>{try{const r=globalThis.browser?B.storage.local.get(k):B.storage.local.get(k,cb);if(r&&r.then)r.then(cb,()=>cb({}))}catch(e){cb({})}};
// Extension APIs may reject asynchronously when the other end reloads.
function notify652(tag,send){
  const failed=e=>globalThis.PCPD?.swallow?.(tag,e);
  try{send()?.catch?.(failed)}catch(e){failed(e)}
}
// The visible standalone page calls ONREADY and REFRESH in the same turn.
// Keep the actual refresh request. Its first storage read can be shared.
let opening704=null,read704=0,applied704=0;
function showSnap704(s,id,source){
  if(id!==read704||id<=applied704)return;
  applied704=id;
  if(s)window.PCP_APP?.setSnap(s,source||s.src);
}
function manual704(id){
  get('pcpSnap',o=>{if(o?.pcpSnap)showSnap704(o.pcpSnap,id,'manual')});
}
window.PCP_REFRESH=()=>{
  if(window.parent!==window){window.parent.postMessage({pcp:'refresh'},'*');return}
  notify652('panel.refresh',()=>B.runtime.sendMessage({pcp:'refresh-game'}));
  if(opening704&&!opening704.started){opening704.refresh=true;return}
  manual704(++read704);
};
window.PCP_PREF_SAVE=pref=>{notify652('panel.pref',()=>B.storage.local.set({pcpPref:pref}));if(window.parent!==window)window.parent.postMessage({pcp:'pref',pref},'*')};
window.PCP_REM=PCR.norm(null);
try{window.PCP_VERSION=B.runtime.getManifest().version}catch(e){}
window.PCP_REM_SAVE=r=>{window.PCP_REM=PCR.norm(r);notify652('panel.rem',()=>B.storage.local.set({pcpRem:window.PCP_REM}));};
window.PCP_MEGAQ=[];window.PCP_MEGAQ_SAVE=q=>{window.PCP_MEGAQ=q||[];notify652('panel.mega',()=>B.storage.local.set({pcpMegaQ:window.PCP_MEGAQ}));};

window.PCP_SYSTEM_NOTIFICATIONS=B.runtime?.id!=='pcplanner-userscript';
window.PCP_TEST_NOTIFY=async(test=true)=>{
  if(!window.PCP_SYSTEM_NOTIFICATIONS)return 'script';
  try{
    const r=await B.runtime.sendMessage({pcp:test?'test':'notify-status'});
    return r?.status||'offline';
  }catch(e){globalThis.PCPD?.swallow?.('panel.test',e);return 'offline'}
};
window.PCP_RAID_RATES={};
// The only variable names in the initial panel data are raid timers. New
// storage APIs can list keys without cloning unrelated simulations and sync
// configuration. Older browsers keep the original single-read fallback.
const fields704=['pcpXpLog','pcpLvPace','pcpGainLog','pcpRem','pcpPref','pcpMegaQ','pcpSnap','pcpSaveClock435'];
function loadPanel704(cb){
  // A standalone preview or a reloading extension may have no storage API.
  // Finish this opening so a later refresh can read the restored storage.
  let local;
  try{local=B?.storage?.local}catch(e){cb({});return}
  if(!local){cb({});return}
  if(typeof local.getKeys!=='function'){get(null,cb);return}
  let settled=false;
  function pick(keys){
    if(settled)return;
    settled=true;
    get(Array.isArray(keys)?fields704.concat(keys.filter(k=>k.startsWith('pcpRaidCycleV2:'))):null,cb);
  }
  try{
    const p=globalThis.browser?local.getKeys():local.getKeys(keys=>pick(B.runtime.lastError?null:keys));
    p?.then?.(pick,()=>pick(null));
  }catch(e){pick(null)}
}
function applyPanel704(o,id,source){
  if('pcpXpLog' in o)window.PCP_XPLOG=o.pcpXpLog||null;
  if('pcpLvPace' in o)window.PCP_LVPACE=o.pcpLvPace||null;
  if('pcpGainLog' in o)window.PCP_GAINLOG=o.pcpGainLog||null;
  if('pcpRem' in o)window.PCP_REM=PCR.norm(o.pcpRem);
  if(o.pcpPref&&window.PCP_APPLY_PREF)PCP_APPLY_PREF(o.pcpPref);
  if('pcpMegaQ' in o){
    window.PCP_MEGAQ=Array.isArray(o.pcpMegaQ)?o.pcpMegaQ:[];
    try{localStorage.setItem('pcp-mega-q',JSON.stringify(window.PCP_MEGAQ))}catch(e){}
  }
  if('pcpSnap' in o)showSnap704(o.pcpSnap,id,source);
  if(o.pcpSaveClock435)window.PCP_APP?.saveTime435(o.pcpSaveClock435);
}
// Query storage while the panel scripts load. Defer publication until the
// application is ready. Any live notification supersedes just its own fields.
function openPanel704(){
  const job=opening704={id:++read704,changed:new Set(),early:{}};
  loadPanel704(data=>{
    if(opening704!==job)return;
    job.data=data||{};
    if(job.started)finishPanel704(job);
  });
  return job;
}
function finishPanel704(job){
  const {data,changed}=job,o={};
  opening704=null;
  for(const k of fields704)if(!changed.has(k)&&k!=='pcpSnap')o[k]=data[k];
  for(const k of Object.keys(data))if(k.startsWith('pcpRaidCycleV2:')&&!changed.has(k))window.PCP_RAID_RATES[k.slice(15)]=data[k];
  if(data.pcpSnap&&!changed.has('pcpSnap'))o.pcpSnap=data.pcpSnap;
  applyPanel704(o,job.id,job.refresh?'manual':null);
  if(job.refresh&&!o.pcpSnap&&job.id===read704&&job.id>applied704)manual704(job.id);
}
window.PCP_ONREADY=()=>{
  const job=opening704||openPanel704();
  if(job.ready)return;
  job.ready=true;
  applyPanel704(job.early,job.liveId,'live572');
  job.early=null;
  // Coalesce the standalone refresh made in the same turn.
  queueMicrotask(()=>{
    job.started=true;
    if(job.data)finishPanel704(job);
  });
};
try{B.storage.onChanged.addListener((c,a)=>{
  if(a!=='local')return;
  const o={};
  for(const k of Object.keys(c)){
    if(k.startsWith('pcpRaidCycleV2:'))window.PCP_RAID_RATES[k.slice(15)]=c[k].newValue;
    else if(fields704.includes(k))o[k]=c[k].newValue;
    else continue;
    opening704?.changed.add(k);
  }
  const liveId='pcpSnap' in o?++read704:0;
  if(opening704?.early){
    Object.assign(opening704.early,o);
    if(liveId)opening704.liveId=liveId;
  }else applyPanel704(o,liveId,'live572');
})}catch(e){}
if(window.PCPPanelData)openPanel704();
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('#open-tab');if(!b)return;try{const p=B.tabs.create({url:B.runtime.getURL('planner.html')});if(p&&p.catch)p.catch(()=>{});window.PCP_PANEL_CMD('close')}catch(err){console.warn('Unable to open planner tab',err)}});
document.addEventListener('click',e=>{const m=e.target.closest&&e.target.closest('#minpanel');if(m&&window.parent!==window){e.preventDefault();window.PCP_PANEL_CMD('collapse');return}});
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('#closepanel');if(!b)return;window.PCP_PANEL_CMD('close')});
if(window.parent===window){const c=document.getElementById('closepanel');if(c)c.hidden=true}
if(B?.runtime?.id==='pcplanner-userscript'){const ot=document.getElementById('open-tab');if(ot)ot.hidden=true}
// 0.4.18：嵌在游戏里时，面板左上角的黄色「— 缩小」一直显示，作为面板内部的缩回入口（不依赖外面标题栏的事件）
if(window.parent!==window){const m=document.getElementById('minpanel');if(m)m.hidden=false}
})();
// 手机悬浮小窗 / 铺满模式：上面那条标题栏已经有 ✕ 可以关，规划器里面那个「关闭」就重复了，藏起来。电脑侧边模式没有标题栏，照旧显示。
window.addEventListener('message',e=>{if(e.source!==window.parent||!e.data||typeof e.data!=='object'||e.data.pcp!=='chrome')return;const c=document.getElementById('closepanel');if(c&&window.parent!==window)c.hidden=!!e.data.floatBar;const m=document.getElementById('minpanel');if(m&&window.parent!==window)m.hidden=!!e.data.floatBar;document.body.classList.toggle('embedded-card',!!e.data.floatBar)});

// Upgrade only invalidates known calculation caches. The userscript shares
// storage with the game. A new preference must never require a migration here.
try{
  const B=globalThis.browser||globalThis.chrome,V=B.runtime.getManifest().version;
  if(V&&localStorage.getItem('pcp-ui-ver')!==V){
    for(const key of ['pcp-bloc','pcp-giant-solo-032','pcp-ugexp','pcp-replays-33','pcp-finished94','pcpWildRareIndex_v2','pcp-skill-audit-v2'])
      localStorage.removeItem(key);
    localStorage.setItem('pcp-ui-ver',V);
  }
}catch(e){globalThis.PCPD?.swallow?.('panel.upgrade',e)}

// 存档同步。设置菜单、旧的五连点和 #pair 共用一个入口。
(function(){const B=globalThis.browser||globalThis.chrome;
const targets=globalThis.PCP_SYNC_TARGETS;
const available=!!targets&&B.runtime?.id!=='pcplanner-userscript';
const sameConfig=(a,b)=>['on','relay','pairedAt','repo','repoId','name','token'].every(k=>a?.[k]===b?.[k]);
const get=k=>new Promise(r=>{
  const fail=e=>{r(null);globalThis.PCPD?.swallow?.('pair.read',e)};
  try{
    const q=globalThis.browser?B.storage.local.get(k):B.storage.local.get(k,o=>B.runtime.lastError?fail(B.runtime.lastError):r(o||{}));
    if(q&&q.then)q.then(o=>r(o||{}),fail);
  }catch(e){fail(e)}
});
const set=async o=>{
  try{
    if(globalThis.browser)await B.storage.local.set(o);
    else await new Promise((resolve,reject)=>{
      const q=B.storage.local.set(o,()=>{
        const e=B.runtime.lastError;
        if(e)reject(e);else resolve();
      });
      q?.then?.(resolve,reject);
    });
    return true;
  }
  catch(e){globalThis.PCPD?.swallow?.('pair.write',e);return false}
};
const hm=t=>{const d=new Date(t);return String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0')};
const time664=n=>Number.isFinite(n)&&n>0&&n<=8640000000000000?n:0;
function status664(st){
  const ok=time664(st?.okAt),failed=time664(st?.errAt)>ok||(!ok&&!!st?.err);
  const code=typeof st?.err==='string'&&/^(?:relay|github) ([1-5][0-9]{2})(?:\s|$)/.exec(st.err)?.[1];
  const reason=st?.blocked?'自动重试已暂停，请检查设置后手动同步':code==='401'||code==='403'?'请检查配对设置':code==='429'?'请求太频繁，稍后再试':code&&+code>=500?'服务器暂时不可用':'检查网络或配对设置';
  const error=failed?'同步没成功，'+reason+(code?'（'+code+'）':''):'';
  return {ok,error};
}
const summary664=({ok,error})=>[ok?'上次同步 '+hm(ok):'',error].filter(Boolean).join('。');
function describe664(d,c,st){
  const name=d.querySelector('#pairlabel');
  if(name&&typeof c.name==='string'&&c.name&&c.name!==c.relay&&c.name!==c.token)
    name.textContent='（'+[...c.name.slice(0,64)].slice(0,24).join('')+'）';
  const msg=d.querySelector('#pairmsg');
  msg.textContent=summary664(status664(st));
  msg.setAttribute('role','status');
}
// A change notification already includes the new value. Keep just the badge
// fields, never the snapshot, pairing code or a raw response in this cache.
let enabled664,receipt664,revision664=0;
function apply664(c,st,hasConfig=true,hasStatus=true){
  if(hasConfig)enabled664=!!(available&&targets.linked(c)&&c.on!==false);
  if(hasStatus){
    receipt664=status664(st);
    const msg=document.getElementById('pairmsg');
    if(msg&&enabled664&&!msg.closest('#pairbox')?.querySelector('#pairnow')?.disabled)
      msg.textContent=summary664(receipt664);
  }
  let el=document.getElementById('syncst');
  if(!enabled664){el?.remove();return}
  if(!el){
    const v=document.getElementById('ver');
    el=document.createElement('span');el.id='syncst';el.className='syncst';
    (v?.parentNode||document.body).insertBefore(el,v?v.nextSibling:null);
  }
  const {ok,error}=receipt664||{};
  el.textContent=error?'同步没成功，稍后再试':ok?'已同步 '+hm(ok):'等待第一次同步';
  el.title=error||'';
}
async function badge(){
  const ticket=++revision664;
  const o=await get(['pcpSync','pcpSyncState']);
  if(ticket!==revision664)return;
  if(!o){
    const el=document.getElementById('syncst');
    if(el){el.textContent='同步状态暂时读不到';el.title=''}
    return;
  }
  apply664(o.pcpSync,o.pcpSyncState);
}
const savedPair664=new WeakMap();
const answers664=new Map(Object.entries({
  done:'本次同步成功。',unchanged:'已核对，存档没有变化。',busy:'已有一次同步进行中。',
  paused:'插件已暂停，恢复后再试。',off:'请先完成配对并打开同步。',offline:'当前没有网络，联网后再试。',
  empty:'还没读到存档，请先打开游戏。',local:'本机数据暂时无法读写，请稍后重试。',
  failed:'同步没成功，请检查网络和配对设置。',cancelled:'本次同步已取消。'
}));
function stopWaiting664(d){
  const btn=d.querySelector('#pairnow');
  if(!btn)return;
  if(btn._wait664!=null)clearTimeout(btn._wait664);
  btn._wait664=null;btn.disabled=false;
}
function syncNow655(msg){
  const d=msg.closest('#pairbox'),btn=d?.querySelector('#pairnow');
  if(!btn||btn.disabled)return;
  if(B.runtime?.id==='pcplanner-userscript'){
    msg.textContent='用户脚本没有后台同步，请在浏览器扩展里同步。';return;
  }
  const finish=text=>{
    if(btn._wait664!==timer)return;
    stopWaiting664(d);
    if(msg.isConnected)msg.textContent=text;
  };
  const fail=e=>{globalThis.PCPD?.swallow?.('pair.now',e);finish('没能开始同步，请稍后重试。')};
  const unknown='还没收到同步结果，请看版本号旁的状态。';
  btn.disabled=true;msg.textContent='正在同步……';
  const timer=btn._wait664=setTimeout(()=>finish(unknown),20000);
  try{
    Promise.resolve(B.runtime.sendMessage({pcp:'syncnow',receipt664:true})).then(
      reply=>finish(answers664.get(reply?.sync664)||unknown),fail);
  }catch(e){fail(e)}
}
function panel(){
  if(document.getElementById('pairbox'))return;
  if(!available){
    const d=document.createElement('div');d.id='pairbox';d.className='pairbox';
    d.innerHTML='<div class="pairin"><b>存档同步未启用</b><p>此版本没有后台同步功能。请使用浏览器扩展配置存档同步。</p><button id="pairclose" class="chip">关闭</button></div>';
    document.body.appendChild(d);
    d.onclick=e=>{if(e.target===d||e.target.id==='pairclose')d.remove()};
    return;
  }
  get(['pcpSync','pcpSyncState']).then(o=>{
    if(document.getElementById('pairbox'))return;
    const c=o?.pcpSync||{},st=o?.pcpSyncState||{},linked=targets.linked(c);
    const d=document.createElement('div');d.id='pairbox';d.className='pairbox';
    d.setAttribute('role','dialog');d.setAttribute('aria-label','存档同步');
    if(!o){
      d.innerHTML='<div class="pairin">暂时读不到同步设置，请关闭后重试。<button id="pairclose" class="chip">关闭</button></div>';
      d.onclick=e=>{if(e.target===d||e.target.id==='pairclose')d.remove()};
      document.body.appendChild(d);return;
    }
    if(linked&&c.relay){
  d.innerHTML=`<div class="pairin"><b>🔗 存档同步</b><p class="sub">已用链接配对<span id="pairlabel"></span>。游戏页开着时每 30 分钟检查一次，空闲计算结束后也会检查。平时只传变化的部分，不传登录信息和训练家名字，不改存档。</p>
  <label class="chk"><input id="rlon" type="checkbox" ${c.on!==false?'checked':''}> 打开同步</label>
  <div class="pairbtns"><button id="pairnow" class="chip on">马上同步一次</button> <button id="pairclose" class="chip">关闭</button></div>
  <p class="sub" id="pairmsg"></p></div>`;describe664(d,c,st);document.body.appendChild(d);
  d.addEventListener('click',e=>{const id=e.target.id;const msg=d.querySelector('#pairmsg');if(id==='pairclose'||e.target===d){stopWaiting664(d);d.remove();return}
    if(id==='rlon'){
      stopWaiting664(d);const box=e.target,on=box.checked;box.disabled=true;
      set({pcpSync:{...c,on}}).then(ok=>{
        box.disabled=false;
        if(!ok){box.checked=c.on!==false;msg.textContent='设置没保存，请稍后重试。';return}
        c.on=on;msg.textContent=on?'同步已打开。':'同步已关闭。';badge();
      });
    }
    if(id==='pairnow'&&!d.querySelector('#rlon').disabled)syncNow655(msg)});return}
    d.innerHTML=`<div class="pairin"><b>存档同步 · GitHub 私有仓库</b>
      <p class="sub">只同步规划器进度，不能用来恢复游戏存档。游戏页开着时每 30 分钟检查一次，空闲计算结束后也会检查。不传登录信息和训练家名字。</p>
      <label>自己的私有仓库<input id="pairrepo" maxlength="140" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="所有者/仓库名"></label>
      <label>同步用的别名<input id="pairname" maxlength="24" autocomplete="off" placeholder="字母、数字或中文"></label>
      <label>GitHub 令牌（仅给这个仓库内容读写权限）<input id="pairtok" type="password" autocomplete="off" maxlength="255" placeholder="${linked?'已保存，原仓库可留空':'令牌只保存在本机扩展中'}"></label>
      <label class="chk"><input id="pairon" type="checkbox" ${linked&&c.on!==false?'checked':''}> 开启自动同步</label>
      <div class="pairbtns"><button id="pairsave" class="chip on">保存</button> <button id="pairnow" class="chip">马上同步一次</button> <button id="pairclose" class="chip">关闭</button></div>
      <p class="sub" id="pairmsg" role="status"></p></div>`;
    const el=id=>d.querySelector('#'+id),msg=el('pairmsg'),now=el('pairnow'),save=el('pairsave');
    const repoBox=el('pairrepo'),nameBox=el('pairname'),secret=el('pairtok'),enable=el('pairon');
    const fields=[repoBox,nameBox,secret,enable];
    if(linked){repoBox.value=c.repo;nameBox.value=c.name;describe664(d,c,st)}
    if(!linked)msg.textContent=(c.relay?'此版本未启用链接配对。':c.token?'旧设置缺少已验证的私有仓库。':'')+'同步未启用。请填好设置，勾选开启并保存。';
    else if(c.on===false)msg.textContent='同步已关闭。';
    now.disabled=!linked||c.on===false;
    document.body.appendChild(d);
    d.addEventListener('input',()=>{
      stopWaiting664(d);now.disabled=true;msg.textContent='尚未保存。请先保存设置。';
    });
    d.addEventListener('click',async e=>{
      const id=e.target.id;
      if(id==='pairclose'||e.target===d){stopWaiting664(d);secret.value='';d.remove();return}
      if(id==='pairnow'&&!save.disabled){syncNow655(msg);return}
      if(id!=='pairsave'||save.disabled)return;
      const name=nameBox.value.trim(),repo=repoBox.value.trim(),on=enable.checked;
      const token=secret.value.trim()||(targets.linked(c)&&repo===c.repo?c.token:'');
      if(on){
        if(!targets.repo(repo)){msg.textContent='请填写自己的 GitHub 私有仓库，格式为 所有者/仓库名。';return}
        if(!/^[\p{L}\p{N}_-]{1,24}$/u.test(name)){msg.textContent='别名可用字母、数字、中文、- 或 _，最多 24 个字。';return}
        if(!targets.token(token)){msg.textContent='请填写有效的 GitHub 令牌。更换仓库时需要重新填写。';return}
      }
      stopWaiting664(d);now.disabled=true;
      for(const f of [save,...fields])f.disabled=true;
      let timer;
      try{
        let n={...c,on:false};
        if(on){
          msg.textContent='正在核对仓库和访问权限……';
          const granted=await B.permissions?.request?.({origins:['https://api.github.com/*']});
          if(!d.isConnected)return;
          if(!granted){msg.textContent='未获准访问 GitHub，原设置不变。';return}
          const reply=await Promise.race([B.runtime.sendMessage({pcp:'checkRepo884',repo,token}),
            new Promise(r=>timer=setTimeout(()=>r(null),18000))]);
          if(!d.isConnected)return;
          if(reply?.status!=='verified'||!Number.isSafeInteger(reply.repoId)||reply.repoId<=0){
            msg.textContent='无法确认私有仓库，请检查仓库名、令牌和网络。原设置不变。';return;
          }
          n={on:true,repo,repoId:reply.repoId,name,token};
        }
        const current=await get('pcpSync');
        if(!d.isConnected)return;
        if(!current||!sameConfig(c,current.pcpSync)){msg.textContent='同步设置已变化或无法读取，请关闭后重试。';return}
        const reset=on&&(!targets.linked(c)||n.name!==c.name||n.repoId!==c.repoId||n.token!==c.token);
        savedPair664.set(d,n);
        const ok=await set({pcpSync:n,...(reset?{pcpSyncState:{}}:{})});
        if(!ok){savedPair664.delete(d);msg.textContent='设置没保存，请稍后重试。';return}
        for(const k of Object.keys(c))delete c[k];
        Object.assign(c,n);secret.value='';
        repoBox.value=targets.linked(c)?c.repo:'';nameBox.value=targets.linked(c)?c.name:'';
        secret.placeholder=targets.linked(c)?'已保存，原仓库可留空':'令牌只保存在本机扩展中';
        msg.textContent=on?'已验证私有仓库并开启同步。首次上传结果请看同步状态。':'同步已关闭。';
        now.disabled=!on;badge();
      }catch{msg.textContent='无法验证或保存设置，原设置不变。'}
      finally{clearTimeout(timer);for(const f of [save,...fields])f.disabled=false}
    });
  });
}
document.getElementById('open-sync884')?.addEventListener('click',()=>{
  document.getElementById('tools')?.removeAttribute('open');panel();
});
let taps=0,tt=0;document.addEventListener('click',e=>{if(e.target&&e.target.id==='ver'){taps++;clearTimeout(tt);tt=setTimeout(()=>taps=0,2000);if(taps>=5){taps=0;panel()}}});
if(/pair/.test(location.hash))setTimeout(panel,500);
try{B.storage.onChanged.addListener((ch,a)=>{
  if(a!=='local'||!ch.pcpSync&&!ch.pcpSyncState)return;
  revision664++;
  const cfg=ch.pcpSync,d=document.getElementById('pairbox');
  if(d&&cfg){
    const {oldValue:a,newValue:b}=cfg;
    const mine=savedPair664.get(d);
    if(mine&&sameConfig(mine,b))savedPair664.delete(d);
    else if(!b||!sameConfig(a,b)&&(!b.relay||a?.relay!==b.relay||a?.pairedAt!==b.pairedAt)){
      stopWaiting664(d);d.remove();savedPair664.delete(d);
    }else if(b.relay){
      const box=d.querySelector('#rlon');
      if(box)box.checked=b.on!==false;
      if(b.on===false)stopWaiting664(d);
    }
  }
  if(enabled664===undefined&&!ch.pcpSync){badge();return}
  apply664(ch.pcpSync?.newValue,ch.pcpSyncState?.newValue,!!ch.pcpSync,!!ch.pcpSyncState);
})}catch(e){}
setTimeout(()=>{if(enabled664===undefined)badge()},800);})();

// （文件结束）
