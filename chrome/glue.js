/* 扩展里的规划器页面：从扩展存储拿快照；大小/面板宽度设置存在扩展存储里。 */
(function(){
const B=globalThis.browser||globalThis.chrome;const REMOTE=(window.PCP_REMOTE||'').replace(/\/?$/,'/');
window.PCP_HOWTO='打开 Poke\'Catch 游戏页面，点右下角「规划」按钮，就会读取这台设备上的存档。';
window.PCP_DATA_BASE='data/';
const get=(k,cb)=>{try{const r=B.storage.local.get(k,cb);if(r&&r.then)r.then(cb)}catch(e){cb({})}};
window.PCP_REFRESH=()=>{if(window.parent!==window)window.parent.postMessage({pcp:'refresh'},'*');else get('pcpSnap',o=>o.pcpSnap&&PCP_APP.setSnap(o.pcpSnap))};
window.PCP_PREF_SAVE=pref=>{try{B.storage.local.set({pcpPref:pref})}catch(e){}if(window.parent!==window)window.parent.postMessage({pcp:'pref',pref},'*')};
window.PCP_REM=PCR.norm(null);
try{window.PCP_VERSION=B.runtime.getManifest().version}catch(e){}
// 「更新」：先记一笔「更新后要重新打开」，再让扩展从电脑上的文件夹重新载入（文件夹里要先放好新版本）
window.PCP_UPDATE=()=>{try{B.storage.local.set({pcpReopen:Date.now()},()=>{try{B.runtime.reload()}catch(e){}})}catch(e){try{B.runtime.reload()}catch(e2){}}};
window.PCP_REM_SAVE=r=>{window.PCP_REM=PCR.norm(r);try{B.storage.local.set({pcpRem:window.PCP_REM})}catch(e){}};
window.PCP_TEST_NOTIFY=()=>{try{B.runtime.sendMessage({pcp:'test'})}catch(e){}};
window.PCP_ONREADY=()=>{get(null,o=>{window.PCP_XPLOG=o.pcpXpLog||null;window.PCP_GAINLOG=o.pcpGainLog||null;window.PCP_REM=PCR.norm(o.pcpRem);if(o.pcpPref&&window.PCP_APPLY_PREF)PCP_APPLY_PREF(o.pcpPref);if(o.pcpSnap)PCP_APP.setSnap(o.pcpSnap,o.pcpSnap.src)})};
try{B.storage.onChanged.addListener((c,a)=>{if(a!=='local')return;if(c.pcpXpLog&&c.pcpXpLog.newValue)window.PCP_XPLOG=c.pcpXpLog.newValue;if(c.pcpGainLog&&c.pcpGainLog.newValue)window.PCP_GAINLOG=c.pcpGainLog.newValue;if(c.pcpRem&&c.pcpRem.newValue)window.PCP_REM=PCR.norm(c.pcpRem.newValue);if(c.pcpSnap&&c.pcpSnap.newValue)PCP_APP.setSnap(c.pcpSnap.newValue);if(c.pcpPref&&c.pcpPref.newValue&&window.PCP_APPLY_PREF)PCP_APPLY_PREF(c.pcpPref.newValue)})}catch(e){}
setInterval(()=>get(null,o=>{window.PCP_XPLOG=o.pcpXpLog||null;window.PCP_GAINLOG=o.pcpGainLog||null;o.pcpSnap&&PCP_APP.setSnap(o.pcpSnap)}),5*60*1000);
if(REMOTE.length>1){const ctl=new AbortController();setTimeout(()=>ctl.abort(),3000);
  window.PCP_DATA_PROBE=fetch(REMOTE+'meta.json',{signal:ctl.signal,cache:'no-cache'}).then(r=>{if(r.ok)window.PCP_DATA_BASE=REMOTE}).catch(()=>{})}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('#closepanel');if(!b)return;if(window.parent!==window)window.parent.postMessage({pcp:'close'},'*')});
if(window.parent===window){const c=document.getElementById('closepanel');if(c)c.hidden=true}
})();
// 手机悬浮小窗 / 铺满模式：上面那条标题栏已经有 ✕ 可以关，规划器里面那个「关闭」就重复了，藏起来。电脑侧边模式没有标题栏，照旧显示。
window.addEventListener('message',e=>{if(e.source!==window.parent||!e.data||typeof e.data!=='object'||e.data.pcp!=='chrome')return;const c=document.getElementById('closepanel');if(c&&window.parent!==window)c.hidden=!!e.data.floatBar});

// 版本变了：清掉本页 localStorage 里可能残留的旧界面状态（保留存档快照和用户设置），避免更新后新旧界面混在一起
try{const V=B.runtime.getManifest().version;const old=localStorage.getItem('pcp-ui-ver');if(old!==V){const keep=/^pcp-(snap|pref|goal|boxf|boxsort|bopen|daily-open|bmode|bfilt|dexf|gain)/;const del=[];for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k&&/^pcp/.test(k)&&!keep.test(k)&&k!=='pcp-ui-ver'&&k!=='pcp-snap')del.push(k)}del.forEach(k=>localStorage.removeItem(k));localStorage.setItem('pcp-ui-ver',V)}}catch(e){}
