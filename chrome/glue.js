/* 扩展里的规划器页面：从扩展存储拿快照；大小/面板宽度设置存在扩展存储里。 */
(function(){
const B=globalThis.browser||globalThis.chrome;const REMOTE=(window.PCP_REMOTE||'').replace(/\/?$/,'/');
window.PCP_HOWTO='打开 Poke\'Catch 游戏页面，点右下角「规划」按钮，就会读取这台设备上的存档。';
window.PCP_DATA_BASE='data/';
const PCP_TK=new URLSearchParams(location.search).get('tk')||'';window.PCP_TK=PCP_TK;
/* 0.4.23：面板里的「— 缩小」「关闭」走两条路：postMessage 给游戏页 + 扩展消息（后台转发、直接发本标签页），任何一条到了都生效，同一次点击只执行一次 */
window.PCP_PANEL_CMD=kind=>{if(window.parent===window)return;const id=Date.now().toString(36)+Math.random().toString(36).slice(2,8);
  if(!window.__pcpTestNoPost)try{window.parent.postMessage({pcp:kind,tk:PCP_TK,id},'*')}catch(e){}
  const m={pcp:kind==='close'?'panel-close':'panel-collapse',id};
  try{const p=B.runtime.sendMessage(m);if(p&&p.catch)p.catch(()=>{})}catch(e){}
  try{const q=B.tabs&&B.tabs.getCurrent&&B.tabs.getCurrent();if(q&&q.then)q.then(t=>{if(t&&t.id!=null){const r=B.tabs.sendMessage(t.id,m,{frameId:0});if(r&&r.catch)r.catch(()=>{})}}).catch(()=>{})}catch(e){}};

const get=(k,cb)=>{try{const r=globalThis.browser?B.storage.local.get(k):B.storage.local.get(k,cb);if(r&&r.then)r.then(cb,()=>cb({}))}catch(e){cb({})}};
window.PCP_REFRESH=()=>{if(window.parent!==window)window.parent.postMessage({pcp:'refresh'},'*');else {try{B.runtime.sendMessage({pcp:'refresh-game'})}catch(e){}get('pcpSnap',o=>o.pcpSnap&&PCP_APP.setSnap(o.pcpSnap))}};
window.PCP_PREF_SAVE=pref=>{try{B.storage.local.set({pcpPref:pref})}catch(e){}if(window.parent!==window)window.parent.postMessage({pcp:'pref',pref},'*')};
window.PCP_REM=PCR.norm(null);
// Synchronize the optional planner in place. Rebuilding the page here
// would reset expanded sections, scroll position and keyboard focus.
let remRevision216=0;
function remSync216(value){
  remRevision216++;
  const r=window.PCP_REM=PCR.norm(value);
  const counter=document.getElementById('rem-count');
  if(!counter)return;
  // Firefox scroll anchoring may move a scrolled settings pane when
  // the count or select changes its line height. Only guard this sync.
  const offsets=[];
  for(let n=counter.parentElement;n;n=n.parentElement)if(n.scrollTop)offsets.push([n,n.scrollTop]);
  for(const [id,key] of Object.entries({notify:'notify',banner:'banner',ring:'ring',mark:'mark',bosstip:'bossTip'})){
    const el=document.getElementById('r-'+id);
    if(el)el.checked=!!r[key];
  }
  const lead=document.getElementById('leadmin');
  if(lead)lead.value=String(r.leadMin);
  for(const el of document.querySelectorAll('input[data-rk]'))el.checked=!!r.on[el.dataset.rk];
  const text=PCR.KINDS.filter(([k])=>r.on[k]).length+' / '+PCR.KINDS.length;
  if(counter.textContent!==text)counter.textContent=text;
  for(const [n,top] of offsets)if(n.scrollTop!==top)n.scrollTop=top;
}
try{window.PCP_VERSION=B.runtime.getManifest().version}catch(e){}
// 「更新」：先记一笔「更新后要重新打开」，再让扩展从电脑上的文件夹重新载入（文件夹里要先放好新版本）
if(B?.runtime?.getManifest?.().manifest_version===3)window.PCP_UPDATE=()=>{try{B.storage.local.set({pcpReopen:Date.now()},()=>{try{B.runtime.reload()}catch(e){}})}catch(e){try{B.runtime.reload()}catch(e2){}}};
window.PCP_REM_SAVE=r=>{remSync216(r);try{B.storage.local.set({pcpRem:window.PCP_REM})}catch(e){}};
window.PCP_MEGAQ=[];window.PCP_MEGAQ_SAVE=q=>{window.PCP_MEGAQ=q||[];try{B.storage.local.set({pcpMegaQ:window.PCP_MEGAQ})}catch(e){}};

window.PCP_TEST_NOTIFY=()=>{try{B.runtime.sendMessage({pcp:'test'})}catch(e){}};
window.PCP_RAID_RATES={};
window.PCP_ONREADY=()=>{const revision=remRevision216;get(null,o=>{o=o||{};window.PCP_XPLOG=o.pcpXpLog||null;window.PCP_LVPACE=o.pcpLvPace||null;window.PCP_GAINLOG=o.pcpGainLog||null;if(revision===remRevision216)remSync216(o.pcpRem);
  for(const [k,v] of Object.entries(o))if(k.startsWith('pcpRaidCycleV2:'))window.PCP_RAID_RATES[k.slice(15)]=v;
  if(o.pcpPref&&window.PCP_APPLY_PREF)PCP_APPLY_PREF(o.pcpPref);if(o.pcpSnap)PCP_APP.setSnap(o.pcpSnap,o.pcpSnap.src);window.PCP_MEGAQ=Array.isArray(o.pcpMegaQ)?o.pcpMegaQ:[];try{localStorage.setItem('pcp-mega-q',JSON.stringify(window.PCP_MEGAQ))}catch(e){}})};
try{B.storage.onChanged.addListener((c,a)=>{if(a!=='local')return;if(c.pcpXpLog&&c.pcpXpLog.newValue)window.PCP_XPLOG=c.pcpXpLog.newValue;if(c.pcpLvPace&&c.pcpLvPace.newValue)window.PCP_LVPACE=c.pcpLvPace.newValue;if(c.pcpGainLog&&c.pcpGainLog.newValue)window.PCP_GAINLOG=c.pcpGainLog.newValue;if(c.pcpTradeAnno)window.PCP_TRADE_SYNC216?.(c.pcpTradeAnno.newValue);if(c.pcpRem)remSync216(c.pcpRem.newValue);if(c.pcpSnap&&c.pcpSnap.newValue)PCP_APP.setSnap(c.pcpSnap.newValue);if(c.pcpPref&&c.pcpPref.newValue&&window.PCP_APPLY_PREF)PCP_APPLY_PREF(c.pcpPref.newValue);if(c.pcpMegaQ){window.PCP_MEGAQ=Array.isArray(c.pcpMegaQ.newValue)?c.pcpMegaQ.newValue:[];try{localStorage.setItem('pcp-mega-q',JSON.stringify(window.PCP_MEGAQ))}catch(e){}}
  for(const [k,v] of Object.entries(c))if(k.startsWith('pcpRaidCycleV2:'))window.PCP_RAID_RATES[k.slice(15)]=v.newValue})}catch(e){}
if(REMOTE.length>1){const ctl=new AbortController();setTimeout(()=>ctl.abort(),3000);
  window.PCP_DATA_PROBE=fetch(REMOTE+'meta.json',{signal:ctl.signal,cache:'no-cache'}).then(r=>{if(r.ok)window.PCP_DATA_BASE=REMOTE}).catch(()=>{})}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('#open-tab');if(!b)return;try{const p=B.tabs.create({url:B.runtime.getURL('planner.html')});if(p&&p.catch)p.catch(()=>{});window.PCP_PANEL_CMD('close')}catch(err){console.warn('Unable to open planner tab',err)}});
document.addEventListener('click',e=>{const m=e.target.closest&&e.target.closest('#minpanel');if(m&&window.parent!==window){e.preventDefault();window.PCP_PANEL_CMD('collapse');return}});
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('#closepanel');if(!b)return;window.PCP_PANEL_CMD('close')});
if(window.parent===window){const c=document.getElementById('closepanel');if(c)c.hidden=true}
// 0.4.18：嵌在游戏里时，面板左上角的黄色「— 缩小」一直显示，作为面板内部的缩回入口（不依赖外面标题栏的事件）
if(window.parent!==window){const m=document.getElementById('minpanel');if(m)m.hidden=false}
})();
// 手机悬浮小窗 / 铺满模式：上面那条标题栏已经有 ✕ 可以关，规划器里面那个「关闭」就重复了，藏起来。电脑侧边模式没有标题栏，照旧显示。
window.addEventListener('message',e=>{if(e.source!==window.parent||!e.data||typeof e.data!=='object'||e.data.pcp!=='chrome')return;const c=document.getElementById('closepanel');if(c&&window.parent!==window)c.hidden=!!e.data.floatBar;const m=document.getElementById('minpanel');if(m&&window.parent!==window)m.hidden=!!e.data.floatBar;document.body.classList.toggle('embedded-card',!!e.data.floatBar)});

// 版本变了：清掉本页 localStorage 里可能残留的旧界面状态（保留存档快照和用户设置），避免更新后新旧界面混在一起
try{const B=globalThis.browser||globalThis.chrome;const V=B.runtime.getManifest().version;const old=localStorage.getItem('pcp-ui-ver');if(old!==V){const keep=/^pcp-(snap|pref|goal|boxf|boxsort|bopen|daily-open|bmode|bfilt|dexf|gain|mega-q|wild-lock-queue|wild-lock-notice|wild-lock|wild-filt)/;const del=[];for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k&&/^pcp/.test(k)&&!keep.test(k)&&k!=='pcp-ui-ver'&&k!=='pcp-snap')del.push(k)}del.forEach(k=>localStorage.removeItem(k));localStorage.setItem('pcp-ui-ver',V)}}catch(e){}
// 0.2.9.5：同步入口重新打开（默认关闭，要配对后才会传）
// ---- 存档同步配对（藏起来的设置）：连点右上角版本号 5 下，或在规划器网址后面加 #pair 打开。默认关闭。----
(function(){const B=globalThis.browser||globalThis.chrome;const get=k=>new Promise(r=>{try{const q=globalThis.browser?B.storage.local.get(k):B.storage.local.get(k,o=>r(o||{}));if(q&&q.then)q.then(o=>r(o||{}))}catch(e){r({})}});
const set=o=>{try{B.storage.local.set(o)}catch(e){}};const hm=t=>{const d=new Date(t);return String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0')};
function badge(){get(['pcpSync','pcpSyncState']).then(o=>{let el=document.getElementById('syncst');const on=o.pcpSync&&o.pcpSync.on&&(o.pcpSync.token||o.pcpSync.relay);const st=o.pcpSyncState||{};
  if(!on){if(el)el.remove();return}const v=document.getElementById('ver');if(!el){el=document.createElement('span');el.id='syncst';el.className='syncst';(v&&v.parentNode||document.body).insertBefore(el,v?v.nextSibling:null)}
  el.textContent=st.errAt>(st.okAt||0)?'同步没成功，稍后再试':st.okAt?'已同步 '+hm(st.okAt):'等待第一次同步';el.title=st.err||''})}
function panel(){if(document.getElementById('pairbox'))return;get(['pcpSync','pcpSyncState']).then(o=>{const c=o.pcpSync||{};const st=o.pcpSyncState||{};if(c.relay){const d=document.createElement('div');d.id='pairbox';d.className='pairbox';
  d.innerHTML=`<div class="pairin"><b>🔗 存档同步</b><p class="sub">已经用配对链接配好了${c.name?'（'+c.name+'）':''}。游戏页开着时每 5 分钟把规划器读到的存档传给小咪。不传登录信息和训练家资料，不改游戏，也不改存档。</p>
  <label class="chk"><input id="rlon" type="checkbox" ${c.on?'checked':''}> 打开同步</label>
  <div class="pairbtns"><button id="pairnow" class="chip on">马上同步一次</button> <button id="pairclose" class="chip">关闭</button></div>
  <p class="sub" id="pairmsg">${st.okAt?'上次同步：'+hm(st.okAt):''}${st.err?'　上次出错：'+st.err:''}</p></div>`;document.body.appendChild(d);
  d.addEventListener('click',e=>{const id=e.target.id;const msg=d.querySelector('#pairmsg');if(id==='pairclose'||e.target===d)d.remove();
    if(id==='rlon'){c.on=e.target.checked;set({pcpSync:c});msg.textContent=c.on?'同步已打开。':'同步已关闭。';badge()}
    if(id==='pairnow'){try{B.runtime.sendMessage({pcp:'syncnow'})}catch(_){}msg.textContent='正在同步……';setTimeout(()=>get('pcpSyncState').then(x=>{const s=x.pcpSyncState||{};msg.textContent=s.okAt&&Date.now()-s.okAt<60000?'已同步 '+hm(s.okAt):(s.err?'没成功：'+s.err:'还在等，稍后再看');badge()}),6000)}});return}
const d=document.createElement('div');d.id='pairbox';d.className='pairbox';
  d.innerHTML=`<div class="pairin"><b>🔗 同步存档给小咪</b><p class="sub">只给主人和他认识的玩家用。打开后，游戏页开着时每 5 分钟把规划器读到的存档（宝可梦、等级、阶、异色、道具、地下、培育屋、蛋、钱、进度）传到主人的私有仓库。不传登录信息，不改游戏，也不改存档。</p>
  <label>玩家名（字母、数字或中文，例如 owner、brother、云叶）<input id="pairname" maxlength="24" value=""></label>
  <label>同步口令（主人发给你的 github_pat_ 开头的一串）<input id="pairtok" type="password" autocomplete="off" placeholder="${c.token?'已保存，留空就不改':''}"></label>
  <label class="chk"><input id="pairon" type="checkbox" ${c.on?'checked':''}> 打开同步</label>
  <div class="pairbtns"><button id="pairsave" class="chip on">保存</button> <button id="pairnow" class="chip">马上同步一次</button> <button id="pairclose" class="chip">关闭</button></div>
  <p class="sub" id="pairmsg">${st.okAt?'上次同步：'+hm(st.okAt):''}${st.err?'　上次出错：'+st.err:''}</p></div>`;
  document.body.appendChild(d);d.querySelector('#pairname').value=c.name||'';
  d.addEventListener('click',e=>{const id=e.target.id;const msg=d.querySelector('#pairmsg');
    if(id==='pairclose'||e.target===d)d.remove();
    if(id==='pairsave'){const name=d.querySelector('#pairname').value.trim(),tok=d.querySelector('#pairtok').value.trim(),on=d.querySelector('#pairon').checked;
      if(on&&!/^[\p{L}\p{N}_-]{1,24}$/u.test(name)){msg.textContent='玩家名只能用字母、数字、中文、- 或 _，最多 24 个字';return}
      if(tok&&!/^(github_pat_|ghp_)[A-Za-z0-9_]{20,}$/.test(tok)){msg.textContent='口令格式不对，应该是 github_pat_ 开头的一串';return}
      const n={on,name,token:tok||c.token||''};if(on&&!n.token){msg.textContent='还没填同步口令';return}
      // 换了玩家名就从完整快照重新开始
      set({pcpSync:n,...(name!==c.name?{pcpSyncState:{}}:{})});c.token=n.token;c.name=name;msg.textContent=on?'已保存，会在 5 分钟内同步。':'已保存，同步已关闭。';badge()}
    if(id==='pairnow'){try{B.runtime.sendMessage({pcp:'syncnow'})}catch(_){}msg.textContent='正在同步……';setTimeout(()=>get('pcpSyncState').then(x=>{const s=x.pcpSyncState||{};msg.textContent=s.okAt&&Date.now()-s.okAt<60000?'已同步 '+hm(s.okAt):(s.err?'没成功：'+s.err:'还在等，稍后看右上角');badge()}),6000)}})})}
let taps=0,tt=0;document.addEventListener('click',e=>{if(e.target&&e.target.id==='ver'){taps++;clearTimeout(tt);tt=setTimeout(()=>taps=0,2000);if(taps>=5){taps=0;panel()}}});
if(/pair/.test(location.hash))setTimeout(panel,500);
try{B.storage.onChanged.addListener((ch,a)=>{if(a==='local'&&(ch.pcpSync||ch.pcpSyncState))badge()})}catch(e){}
setTimeout(badge,800);})();

// （文件结束）
