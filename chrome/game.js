/* 游戏页里的只读桥：只读 localStorage 里的存档键 gachamon-save-v1，绝不写、不点、不读登录信息。
   ①「规划」按钮 ②可拖分隔条 + 游戏按实际宽度重排 ③读档记录 ④顶部横幅。 */
(function(){
'use strict';
const B=globalThis.browser||globalThis.chrome;
document.querySelectorAll('[data-pcp]').forEach(e=>e.remove());
const stGet=k=>new Promise(r=>{try{const p=B.storage.local.get(k,o=>r(o||{}));if(p&&p.then)p.then(o=>r(o||{}))}catch(e){r({})}});
const stSet=o=>{try{B.storage.local.set(o)}catch(e){}};
function logXp(s){stGet('pcpXpLog').then(o=>{const L=o.pcpXpLog&&Array.isArray(o.pcpXpLog.s)?o.pcpXpLog:{v:1,s:[]};const last=L.s[L.s.length-1];if(last&&s.readAt-last.t<4*60000)return;
  const m={};for(const x of s.mons)if(x.l<100)m[x.u]=[x.l,Math.round(x.x),x.r];let c=0;for(const [k,v] of Object.entries(s.items||{}))if(/candy/i.test(k))c+=+v||0;
  L.s.push({t:s.readAt,c,m});const cut=s.readAt-14*3600e3;L.s=L.s.filter(e=>e.t>=cut).slice(-170);stSet({pcpXpLog:L})})}
function read(why){try{const s=PCP.readLocalSave();if(!s)return null;s.src='本机游戏存档（'+why+'）';stSet({pcpSnap:s});logXp(s);return s}catch(e){console.warn('[PC规划器] 读取失败',e);return null}}
read('打开游戏时');setInterval(()=>read('每5分钟自动'),5*60*1000);

const btn=document.createElement('button');btn.textContent='规划';btn.setAttribute('data-pcp','btn');
Object.assign(btn.style,{position:'fixed',right:'10px',bottom:'90px',zIndex:2147483647,padding:'10px 14px',borderRadius:'22px',border:'0',background:'#6ab0ff',color:'#081020',font:'bold 16px sans-serif',boxShadow:'0 2px 8px #0008',opacity:'.9',overflow:'visible'});
const badge=document.createElement('span');Object.assign(badge.style,{position:'absolute',top:'-6px',right:'-6px',minWidth:'20px',height:'20px',borderRadius:'10px',background:'#ff5a5a',color:'#fff',font:'bold 12px/20px sans-serif',textAlign:'center',display:'none'});btn.appendChild(badge);

let fr=null,handle=null,PREF={widthPct:42,mode:'side'}; // widthPct = 规划器占窗口百分比
const MIN_PANEL=280, MIN_GAME=520;
const sty=document.createElement('style');sty.setAttribute('data-pcp','style');document.documentElement.appendChild(sty);

function view(){const vv=window.visualViewport;return {w:(vv&&vv.width)||innerWidth,h:(vv&&vv.height)||innerHeight}}
function clampPct(p){const {w}=view();const maxP=Math.max(0.18,1-MIN_GAME/w);const minP=Math.min(0.7,MIN_PANEL/w);return Math.max(minP,Math.min(maxP,p))}
/* 让游戏按「左边实际宽度」排版：把游戏样式表里按窗口宽度写的媒体查询，临时换成按游戏这一栏宽度判断；收起时逐条还原。
   只改显示用的样式，不碰游戏数据、不点任何东西。 */
const ORIG=new Map(); // CSSMediaRule -> 原始 mediaText
function evalQ(q,gw){return q.replace(/\(\s*(min|max)-width\s*:\s*([0-9.]+)(px|em|rem)\s*\)/gi,(_,m,n,u)=>{let px=+n;if(u!=='px')px=n*16;const ok=m.toLowerCase()==='max'?gw<=px:gw>=px;return ok?'(min-width: 0px)':'(max-width: 0px)'})}
function walk(rules,fn){for(const r of rules){if(r.type===4)fn(r);if(r.cssRules)try{walk(r.cssRules,fn)}catch(e){}}}
function applyMQ(gw){for(const sh of document.styleSheets){let rules;try{rules=sh.cssRules}catch(e){continue}if(!rules)continue;
    walk(rules,r=>{const orig=ORIG.has(r)?ORIG.get(r):r.media.mediaText;if(!/(min|max)-width/i.test(orig))return;if(!ORIG.has(r))ORIG.set(r,orig);const nt=evalQ(orig,gw);if(r.media.mediaText!==nt)try{r.media.mediaText=nt}catch(e){}})}}
function restoreMQ(){for(const [r,orig] of ORIG){try{if(r.media.mediaText!==orig)r.media.mediaText=orig}catch(e){}}ORIG.clear()}
const sheetObs=new MutationObserver(()=>{if(fr&&PREF.mode!=='below'&&view().w>=900)applyMQ(gameW())});
function gameW(){const {w}=view();if(!fr)return w;return Math.round(w*(1-clampPct(PREF.widthPct/100)))}
function nudge(){try{window.dispatchEvent(new Event('resize'))}catch(e){}}

function layout(){if(!fr)return;const {w}=view();const wide=w>=900;
  if(!wide||PREF.mode==='below'){
    Object.assign(fr.style,{position:'fixed',top:'0',right:'0',left:'0',width:'100%',height:'100%',borderLeft:'0'});
    if(handle)handle.style.display='none';sty.textContent='';restoreMQ();nudge();banner(1);placeBtn(false);return}
  const pct=clampPct((PREF.widthPct||42)/100);const pw=Math.round(w*pct);const gw=w-pw;
  Object.assign(fr.style,{position:'fixed',top:'0',right:'0',left:'auto',width:pw+'px',height:'100%',borderLeft:'0',zIndex:2147483646,border:'0',background:'#12141c'});
  if(handle){Object.assign(handle.style,{display:'block',left:(gw-5)+'px',width:'10px',height:'100%',top:'0'});}
  // 游戏列：限制 html 宽度；并强制常见容器别溢出
  sty.textContent=`html{width:${gw}px !important;max-width:${gw}px !important;overflow-x:hidden !important}
/* transform 让游戏里 position:fixed 的按钮（比如右下角重置）跟着游戏这一栏走，不会钻到规划器下面 */
body{width:${gw}px !important;max-width:${gw}px !important;min-height:100vh !important;height:100vh !important;overflow-x:hidden !important;overflow-y:auto !important;transform:translateZ(0);contain:layout paint;position:relative}
[data-pcp=handle]{position:fixed;top:0;z-index:2147483647;cursor:col-resize;background:transparent}
[data-pcp=handle]::after{content:"";position:absolute;left:3px;top:0;bottom:0;width:4px;border-radius:4px;background:linear-gradient(#6ab0ff,#3b6fe0);box-shadow:0 0 10px #6ab0ff88;opacity:.85}
[data-pcp=handle]:hover::after,[data-pcp=handle].drag::after{opacity:1;width:5px;left:2.5px}
[data-pcp=handle] .pcp-knob{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:18px;height:48px;border-radius:10px;background:#1c2a52;border:2px solid #6ab0ff;box-shadow:0 2px 8px #000a;pointer-events:none}
[data-pcp=handle] .pcp-knob::before{content:"";position:absolute;left:5px;top:12px;width:2px;height:20px;background:#6ab0ff88;box-shadow:4px 0 #6ab0ff88,8px 0 #6ab0ff88}`;
  applyMQ(gw);nudge();banner(gw/w);placeBtn(true);fr.dataset.layout='side'}

function banner(f){if(!window.__pcpBar)return;const b=window.__pcpBar;b.style.left=(f*50)+'%';b.style.maxWidth='min(560px,'+(f*94)+'vw)'}
let raf=0;const relayout=()=>{cancelAnimationFrame(raf);raf=requestAnimationFrame(layout)};
window.addEventListener('resize',()=>{relayout()});window.addEventListener('orientationchange',relayout);
if(window.visualViewport)window.visualViewport.addEventListener('resize',relayout);
try{screen.orientation&&screen.orientation.addEventListener('change',relayout)}catch(e){}

const setLabel=t=>{btn.firstChild.nodeType===3?btn.firstChild.nodeValue=t:btn.insertBefore(document.createTextNode(t),btn.firstChild)};

function mkHandle(){if(handle)return;handle=document.createElement('div');handle.setAttribute('data-pcp','handle');handle.title='拖动调宽度；双击恢复默认';
  const knob=document.createElement('div');knob.className='pcp-knob';handle.appendChild(knob);
  let drag=false;
  const onMove=e=>{if(!drag)return;const {w}=view();const x=(e.touches?e.touches[0].clientX:e.clientX);PREF.widthPct=clampPct(1-x/w)*100;layout();e.preventDefault()};
  const onUp=()=>{if(!drag)return;drag=false;handle.classList.remove('drag');document.body.style.cursor='';document.body.style.userSelect='';
    stSet({pcpPref:{...PREF}});try{fr&&fr.contentWindow&&fr.contentWindow.postMessage({pcp:'pref-ack',pref:PREF},'*')}catch(e){}};
  handle.addEventListener('pointerdown',e=>{drag=true;handle.classList.add('drag');handle.setPointerCapture(e.pointerId);document.body.style.cursor='col-resize';document.body.style.userSelect='none';e.preventDefault()});
  handle.addEventListener('pointermove',onMove);handle.addEventListener('pointerup',onUp);handle.addEventListener('pointercancel',onUp);
  handle.addEventListener('dblclick',()=>{PREF.widthPct=42;layout();stSet({pcpPref:{...PREF}})});
  document.documentElement.appendChild(handle)}

function open(){if(fr)return;read('点了规划');fr=document.createElement('iframe');fr.setAttribute('data-pcp','panel');fr.src=B.runtime.getURL('planner.html')+'?embed=1';
  Object.assign(fr.style,{position:'fixed',top:'0',right:'0',height:'100%',zIndex:2147483646,border:'0',background:'#12141c'});
  document.documentElement.appendChild(fr);mkHandle();setLabel('关闭');try{sheetObs.observe(document.head||document.documentElement,{childList:true,subtree:true})}catch(e){}layout()}
function close(){if(fr){fr.remove();fr=null}if(handle){handle.remove();handle=null}sty.textContent='';restoreMQ();try{sheetObs.disconnect()}catch(e){}setLabel('规划');banner(1);placeBtn(false);nudge()}
btn.addEventListener('click',()=>{fr?close():open()});
function placeBtn(side){btn.style.right='10px';btn.style.left='auto';btn.style.display=fr?'none':'block'}
document.documentElement.appendChild(btn);

stGet('pcpPref').then(o=>{if(o.pcpPref){PREF={...PREF,...o.pcpPref};if(o.pcpPref.width&&!o.pcpPref.widthPct){const map={40:40,50:50,60:60,100:100};PREF.widthPct=map[String(o.pcpPref.width)]||42}if(PREF.widthPct>=99)PREF.mode='below'}layout()});
try{B.storage.onChanged.addListener((c,a)=>{if(a==='local'&&c.pcpPref&&c.pcpPref.newValue){PREF={...PREF,...c.pcpPref.newValue};layout()}})}catch(e){}

const ORIGIN=new URL(B.runtime.getURL('')).origin;
window.addEventListener('message',e=>{if(e.origin!==ORIGIN||!e.data||typeof e.data!=='object')return;
  if(e.data.pcp==='refresh')read('点了刷新');
  if(e.data.pcp==='close')close();
  if(e.data.pcp==='pref'&&e.data.pref&&typeof e.data.pref==='object'){const p=e.data.pref;
    if(p.widthPct!=null)PREF.widthPct=+p.widthPct;if(p.mode)PREF.mode=p.mode;
    if(['40','50','60','100'].includes(String(p.width))){PREF.widthPct=+p.width;if(+p.width>=100)PREF.mode='below'}
    stSet({pcpPref:{...PREF}});layout()}
});

let MEGA=null;Promise.all([fetch(B.runtime.getURL('data/mega.json')).then(r=>r.json()),fetch(B.runtime.getURL('data/species.json')).then(r=>r.json()).catch(()=>null)]).then(([j,sj])=>{MEGA={mega:j,species:sj?{sp:Object.fromEntries(Object.entries(sj.sp||{}).map(([k,v])=>[k,{n:v&&v.n}]))}:null}}).catch(()=>{});
const bar=document.createElement('div');bar.setAttribute('data-pcp','banner');
Object.assign(bar.style,{position:'fixed',top:'6px',left:'50%',transform:'translateX(-50%)',zIndex:2147483645,display:'flex',flexDirection:'column',gap:'6px',maxWidth:'min(560px,94vw)',pointerEvents:'none'});
document.documentElement.appendChild(bar);window.__pcpBar=bar;layout();
let DIS={};stGet('pcpDismiss').then(o=>{DIS=o.pcpDismiss||{}});
async function tick(){const o=await stGet(['pcpSnap','pcpRem']);const P=PCR.norm(o.pcpRem);const now=Date.now();
  const ev=PCR.events(o.pcpSnap,P,MEGA,now);const due=PCR.due(ev,now).filter(e=>!DIS[e.key]);
  bar.textContent='';
  if(P.banner)for(const e of due.slice(0,3)){const d=document.createElement('div');
    Object.assign(d.style,{pointerEvents:'auto',background:e.urgent?'#7a3b12':'#1c2a52',color:'#fff',border:'1px solid '+(e.urgent?'#ffb84d':'#6ab0ff'),borderRadius:'12px',padding:'8px 36px 8px 12px',font:'15px/1.4 sans-serif',boxShadow:'0 4px 14px #000a',position:'relative'});
    const t=document.createElement('b');t.textContent=e.title;const br=document.createElement('div');br.textContent=e.body;br.style.fontSize='13px';br.style.opacity='.9';d.append(t,br);
    const x=document.createElement('button');x.textContent='✕';x.title='关掉这条提醒（不影响游戏）';Object.assign(x.style,{position:'absolute',top:'4px',right:'6px',border:'0',background:'transparent',color:'#fff',font:'bold 16px sans-serif',cursor:'pointer',padding:'4px 8px'});
    x.addEventListener('click',ev2=>{ev2.stopPropagation();DIS[e.key]=now;const ks=Object.keys(DIS);if(ks.length>200)for(const k of ks.slice(0,ks.length-200))delete DIS[k];stSet({pcpDismiss:DIS});d.remove()});d.appendChild(x);bar.appendChild(d)}
  badge.style.display=due.length?'block':'none';badge.textContent=due.length;
  const next=ev.filter(e=>e.at>now).sort((a,b)=>a.at-b.at)[0];let fill=0;if(P.ring&&next&&next.at-now<60*60000)fill=Math.round((1-(next.at-now)/(60*60000))*100);
  btn.style.background=fill>0?`linear-gradient(to top,#ffb84d ${fill}%,#6ab0ff ${fill}%)`:'#6ab0ff';btn.title=next?`最近一条提醒：${next.title}（北京时间 ${PCR.HM(next.at)}）`:'';}
setInterval(()=>tick().catch(()=>{}),20000);setTimeout(()=>tick().catch(()=>{}),1500);
try{B.storage.onChanged.addListener((c,a)=>{if(a==='local'&&(c.pcpRem||c.pcpSnap))tick().catch(()=>{})})}catch(e){}
stGet('pcpOpenOnLoad').then(o=>{if(o.pcpOpenOnLoad&&Date.now()-o.pcpOpenOnLoad<2*60000){try{B.storage.local.remove('pcpOpenOnLoad')}catch(e){}if(!fr)open()}});
})();
