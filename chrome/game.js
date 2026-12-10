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
function logGain(s){stGet('pcpGainLog').then(o=>{const L=PCR.gainPush(o.pcpGainLog,s);if(L)stSet({pcpGainLog:L})}).catch(()=>{})}
function read(why){try{const s=PCP.readLocalSave();if(!s)return null;s.src='本机游戏存档（'+why+'）';stSet({pcpSnap:s});logXp(s);logGain(s);return s}catch(e){console.warn('[PC规划器] 读取失败',e);return null}}
read('打开游戏时');setInterval(()=>read('每5分钟自动'),5*60*1000);

/* 游戏页关掉双击放大：只动触控手势，不碰存档、不点任何按钮 */
(function(){const s=document.createElement('style');s.setAttribute('data-pcp','nozoom');s.textContent='html,body{touch-action:manipulation}';document.documentElement.appendChild(s);
  const stop=e=>e.preventDefault();
  ['gesturestart','gesturechange','gestureend'].forEach(ev=>document.addEventListener(ev,stop,{passive:false,capture:true}));
  s.textContent='html,body,*{touch-action:manipulation}';
  function fixVp(){const h=document.head||document.documentElement;let m=document.querySelector('meta[name=viewport]');
    if(!m){m=document.createElement('meta');m.name='viewport';m.content='width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no';h.appendChild(m);return}
    const c=m.getAttribute('content')||'';const parts=c.split(',').map(x=>x.trim()).filter(x=>x&&!/^(maximum-scale|user-scalable)\s*=/i.test(x));parts.push('maximum-scale=1','user-scalable=no');
    const nc=parts.join(', ');if(nc!==c)m.setAttribute('content',nc)}
  if(/Android|iPhone|iPad|Mobile/i.test(navigator.userAgent)||('ontouchstart' in window&&navigator.maxTouchPoints>0)){fixVp();if(document.head)new MutationObserver(fixVp).observe(document.head,{childList:true,subtree:true,attributes:true,attributeFilter:['content']})}
})();


const btn=document.createElement('button');btn.textContent='规划';btn.setAttribute('data-pcp','btn');
Object.assign(btn.style,{position:'fixed',right:'10px',bottom:'90px',zIndex:2147483647,padding:'10px 14px',borderRadius:'22px',border:'0',background:'#6ab0ff',color:'#081020',font:'bold 16px sans-serif',boxShadow:'0 2px 8px #0008',opacity:'.9',overflow:'visible'});
const badge=document.createElement('span');Object.assign(badge.style,{position:'absolute',top:'-6px',right:'-6px',minWidth:'20px',height:'20px',borderRadius:'10px',background:'#ff5a5a',color:'#fff',font:'bold 12px/20px sans-serif',textAlign:'center',display:'none'});btn.appendChild(badge);

let fr=null,handle=null,col=false,tb=null,gl=null,gr=null,PREF={widthPct:42,mode:'side',float:true}; // widthPct = 规划器占窗口百分比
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

function tellChrome(){try{fr&&fr.contentWindow&&fr.contentWindow.postMessage({pcp:'chrome',floatBar:!!tb},'*')}catch(e){}}
function layout(){if(!fr)return;const {w}=view();const wide=w>=900;
  if(!wide||PREF.mode==='below'){
    floatLayout();
    if(handle)handle.style.display='none';sty.textContent='';restoreMQ();nudge();banner(1);placeBtn(false);tellChrome();return}
  dropFloatUI();col=false;fr.style.display='block';fr.style.borderRadius='0';fr.style.boxShadow='none';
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
  applyMQ(gw);nudge();banner(gw/w);placeBtn(true);fr.dataset.layout='side';tellChrome()}

const TB=38;
function clampN(v,a,b){return Math.max(a,Math.min(b,v))}
function btnMk(t,title,fn){const b=document.createElement('button');b.textContent=t;b.title=title;
  Object.assign(b.style,{minWidth:'38px',height:'30px',border:'0',borderRadius:'8px',background:'#243566',color:'#e8ecff',font:'bold 14px sans-serif',padding:'0 8px',cursor:'pointer',touchAction:'manipulation'});
  b.addEventListener('pointerdown',e=>e.stopPropagation());b.addEventListener('click',e=>{e.stopPropagation();fn()});return b}
function dropFloatUI(){for(const x of [tb,gl,gr])if(x)x.remove();tb=gl=gr=null}
function ensureFloatUI(){if(tb)return;
  tb=document.createElement('div');tb.setAttribute('data-pcp','fbar');
  Object.assign(tb.style,{position:'fixed',zIndex:2147483647,height:TB+'px',display:'flex',alignItems:'center',gap:'6px',padding:'0 6px 0 12px',boxSizing:'border-box',
    background:'linear-gradient(90deg,#1b2548,#2a3a70)',color:'#e8ecff',font:'bold 14px sans-serif',borderRadius:'14px 14px 0 0',border:'1px solid #3d5aa8',borderBottom:'0',touchAction:'none',userSelect:'none',cursor:'move'});
  const t=document.createElement('span');t.textContent='⠿ PC规划器';t.style.flex='1';t.style.whiteSpace='nowrap';
  tb.append(t,btnMk('▭','窗口 / 铺满切换',()=>{if(PREF.float!==false&&PREF.mode!=='below'){PREF.float=false}else{PREF.float=true;PREF.mode='side'}stSet({pcpPref:{...PREF}});layout()}),
    btnMk('—','收起，只留底部细栏',()=>collapse()),btnMk('✕','关闭',()=>close()));
  const grip=(side)=>{const d=document.createElement('div');d.setAttribute('data-pcp','grip-'+side);
    Object.assign(d.style,{position:'fixed',zIndex:2147483647,width:'34px',height:'34px',touchAction:'none',cursor:side==='r'?'nwse-resize':'nesw-resize'});
    const a=document.createElement('i');Object.assign(a.style,{position:'absolute',bottom:'3px',width:'16px',height:'16px',pointerEvents:'none',borderBottom:'4px solid #6ab0ff',borderRadius:side==='r'?'0 0 12px 0':'0 0 0 12px'});
    a.style[side==='r'?'right':'left']='3px';a.style[side==='r'?'borderRight':'borderLeft']='4px solid #6ab0ff';d.appendChild(a);return d};
  gr=grip('r');gl=grip('l');
  const drag=(el,kind)=>{let st=null;
    el.addEventListener('pointerdown',e=>{if(PREF.float===false||PREF.mode==='below')return;st={x:e.clientX,y:e.clientY,fx:PREF.fx,fy:PREF.fy,fw:PREF.fw,fh:PREF.fh};try{el.setPointerCapture(e.pointerId)}catch(x){}e.preventDefault()});
    el.addEventListener('pointermove',e=>{if(!st)return;const dx=e.clientX-st.x,dy=e.clientY-st.y;
      if(kind==='move'){PREF.fx=st.fx+dx;PREF.fy=st.fy+dy}
      else if(kind==='br'){PREF.fw=st.fw+dx;PREF.fh=st.fh+dy}
      else{const nw=st.fw-dx;PREF.fw=nw;PREF.fx=st.fx+dx;PREF.fh=st.fh+dy;if(nw<MINW){PREF.fx=st.fx+st.fw-MINW}}
      layout();e.preventDefault()});
    const up=()=>{if(!st)return;st=null;stSet({pcpPref:{...PREF}})};el.addEventListener('pointerup',up);el.addEventListener('pointercancel',up)};
  drag(tb,'move');drag(gr,'br');drag(gl,'bl');
  document.documentElement.append(tb,gl,gr)}
const MINW=260,MINH=220;
function floatLayout(){ensureFloatUI();const {w:vw,h:vh}=view();const fl=PREF.float!==false&&PREF.mode!=='below';
  if(col){fr.style.display='none';tb.style.display=gl.style.display=gr.style.display='none';return}
  fr.style.display='block';tb.style.display='flex';
  if(!fl){gl.style.display=gr.style.display='none';tb.style.cursor='default';
    Object.assign(tb.style,{left:'0',top:'0',width:'100%',borderRadius:'0',border:'0'});
    Object.assign(fr.style,{position:'fixed',left:'0',right:'auto',top:TB+'px',width:'100%',height:`calc(100% - ${TB}px)`,borderRadius:'0',boxShadow:'none',border:'0'});return}
  tb.style.cursor='move';gl.style.display=gr.style.display='block';tb.style.borderRadius='14px 14px 0 0';tb.style.border='1px solid #3d5aa8';tb.style.borderBottom='0';
  const w=clampN(PREF.fw||vw-16,Math.min(MINW,vw),vw),h=clampN(PREF.fh||Math.round(vh*.6),Math.min(MINH,vh-TB),Math.max(MINH,vh-TB));
  const x=clampN(PREF.fx!=null?PREF.fx:Math.round((vw-w)/2),0,Math.max(0,vw-w)),y=clampN(PREF.fy!=null?PREF.fy:Math.round(vh*.12),0,Math.max(0,vh-TB-Math.min(h,vh-TB)));
  const hh=Math.min(h,vh-TB-y);PREF.fw=w;PREF.fh=Math.max(Math.min(MINH,vh-TB),hh);PREF.fx=x;PREF.fy=y;
  Object.assign(tb.style,{left:x+'px',top:y+'px',width:w+'px'});
  Object.assign(fr.style,{position:'fixed',left:x+'px',right:'auto',top:(y+TB)+'px',width:w+'px',height:PREF.fh+'px',borderRadius:'0 0 14px 14px',border:'1px solid #3d5aa8',borderTop:'0',boxShadow:'0 8px 28px #000c',boxSizing:'border-box'});
  const gy=(y+TB+PREF.fh-34)+'px';gr.style.left=(x+w-34)+'px';gr.style.top=gy;gl.style.left=x+'px';gl.style.top=gy}
function collapse(){if(!fr)return;col=true;layout();placeBtn(false);setLabel('规划');try{window.__pcpBarRefresh&&window.__pcpBarRefresh()}catch(e){}}
function expand(){col=false;layout();placeBtn(false);setLabel('关闭');try{window.__pcpBarRefresh&&window.__pcpBarRefresh()}catch(e){}}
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

function open(){if(fr){if(col)expand();return}col=false;read('点了规划');fr=document.createElement('iframe');fr.setAttribute('data-pcp','panel');fr.src=B.runtime.getURL('planner.html')+'?embed=1';
  Object.assign(fr.style,{position:'fixed',top:'0',right:'0',height:'100%',zIndex:2147483646,border:'0',background:'#12141c'});
  fr.addEventListener('load',tellChrome);document.documentElement.appendChild(fr);mkHandle();setLabel('关闭');try{sheetObs.observe(document.head||document.documentElement,{childList:true,subtree:true})}catch(e){}layout()}
function close(){col=false;dropFloatUI();if(fr){fr.remove();fr=null}if(handle){handle.remove();handle=null}sty.textContent='';restoreMQ();try{sheetObs.disconnect()}catch(e){}setLabel('规划');banner(1);placeBtn(false);nudge();try{window.__pcpBarRefresh&&window.__pcpBarRefresh()}catch(e){}}
btn.addEventListener('click',()=>{if(fr&&col)expand();else fr?close():open()});
function placeBtn(side){btn.style.right='10px';btn.style.left='auto';btn.style.display=(fr&&!col)?'none':'block'}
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

let XPT=null;fetch(B.runtime.getURL('data/xp.json')).then(r=>r.json()).then(j=>{XPT=j;window.__pcpXPT=j}).catch(()=>{});
let MEGA=null;Promise.all([fetch(B.runtime.getURL('data/mega.json')).then(r=>r.json()),fetch(B.runtime.getURL('data/species.json')).then(r=>r.json()).catch(()=>null)]).then(([j,sj])=>{MEGA={mega:j,species:sj?{sp:Object.fromEntries(Object.entries(sj.sp||{}).map(([k,v])=>[k,{n:v&&v.n}]))}:null};window.__pcpMEGA=MEGA}).catch(()=>{});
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
window.__pcpOpen=()=>open();
window.__pcpIsOpen=()=>!!fr&&!col;
stGet('pcpOpenOnLoad').then(o=>{if(o.pcpOpenOnLoad&&Date.now()-o.pcpOpenOnLoad<2*60000){try{B.storage.local.remove('pcpOpenOnLoad')}catch(e){}if(!fr)open()}});
})();

/* ===== 收起时底部一条细栏（只读，不写存档，不触发重算，只用已经算好的缓存）===== */
(function(){
  const B=globalThis.browser||globalThis.chrome;
  const stGet=k=>new Promise(r=>{try{const p=B.storage.local.get(k,o=>r(o||{}));if(p&&p.then)p.then(o=>r(o||{}))}catch(e){r({})}});
  const line=document.createElement('div');line.setAttribute('data-pcp','minbar');
  Object.assign(line.style,{position:'fixed',left:'50%',bottom:'4px',transform:'translateX(-50%)',zIndex:2147483644,display:'none',alignItems:'center',gap:'8px',
    maxWidth:'min(1100px,98vw)',padding:'4px 12px',borderRadius:'999px',background:'linear-gradient(90deg,rgba(18,22,40,.92),rgba(28,36,64,.92))',border:'1px solid #3d5aa8',color:'#e8ecff',
    font:'13px/1.5 sans-serif',boxShadow:'0 2px 12px #000a',cursor:'pointer',whiteSpace:'nowrap',overflow:'hidden',backdropFilter:'blur(6px)'});
  line.title='点一下打开规划器';
  line.addEventListener('click',()=>{try{window.__pcpOpen&&window.__pcpOpen()}catch(e){}});
  document.documentElement.appendChild(line);
  const clock=document.createElement('span');clock.setAttribute('data-pcp','clock');
  Object.assign(clock.style,{fontVariantNumeric:'tabular-nums',fontWeight:'700',color:'#9ec1ff',letterSpacing:'.02em',minWidth:'3.2em'});
  const body=document.createElement('span');body.style.display='inline-flex';body.style.alignItems='center';body.style.gap='8px';body.style.minWidth='0';body.style.overflow='hidden';
  // 手机窄屏：底栏改成「时钟 + 最多三行」，每条信息单独一行，不再被右边截掉；电脑宽屏保持原来的一行
  const mcss=document.createElement('style');mcss.setAttribute('data-pcp','minbar-style');
  mcss.textContent=`[data-pcp=minbar] .pcp-ml{display:contents}
@media (max-width:699px){
[data-pcp=minbar]{align-items:flex-start!important;gap:8px!important;padding:5px 12px!important;border-radius:16px!important;left:4px!important;right:4px!important;transform:none!important;max-width:none!important;width:auto!important;box-sizing:border-box!important;white-space:normal!important;overflow:visible!important;font-size:13px!important;line-height:1.45!important}
[data-pcp=minbar] [data-pcp=clock]{line-height:1.45}
[data-pcp=minbar] .pcp-mb-body{display:flex!important;flex-direction:column;align-items:flex-start!important;gap:1px;flex:1 1 auto;overflow:visible!important;white-space:normal!important}
[data-pcp=minbar]{text-align:left!important}
[data-pcp=minbar] .pcp-ml{display:block;white-space:normal;overflow-wrap:break-word;word-break:normal;max-width:100%}
[data-pcp=minbar] .pcp-sep,[data-pcp=minbar] .pcp-go{display:none}
}`;
  document.documentElement.appendChild(mcss);
  body.classList.add('pcp-mb-body');
  line.append(clock,body);
  const bjHM=t=>new Date(t).toLocaleTimeString('zh-CN',{timeZone:'Asia/Shanghai',hour12:false,hour:'2-digit',minute:'2-digit'});
  const bjMD=t=>new Date(t).toLocaleString('zh-CN',{timeZone:'Asia/Shanghai',hour12:false,month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit'});
  const esc=x=>String(x??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const tickClock=()=>{clock.textContent=bjHM(Date.now())};
  tickClock();setInterval(tickClock,1000);
  const shortPlace=x=>{const t=String(x||'');const m=t.match(/(关都|城都|丰缘|神奥|合众|卡洛斯)第\d+章「[^」]+」/);return m?m[0]:t};
  let rot=[],rotI=0,parts=[],dead=[],paint=()=>{};
  setInterval(()=>{rotI++;try{paint()}catch(e){}},6000);
  setInterval(()=>{try{paint()}catch(e){}},30000);
  async function refresh(){
    if(window.__pcpIsOpen&&window.__pcpIsOpen()){line.style.display='none';return}
    const o=await stGet(['pcpSnap','pcpRem','pcpCalcCache','pcpGainLog']);const snap=o.pcpSnap;const now=Date.now();
    if(!snap){line.style.display='none';return}
    parts=[];dead=[];
    let ev=[];try{ev=PCR.events(snap,PCR.norm(o.pcpRem),window.__pcpMEGA||null,now)}catch(e){}
    const due=ev.filter(e=>e.at<=now&&now<=e.at+(e.span||30*60000));
    const nx=ev.filter(e=>e.at>now).sort((a,b)=>a.at-b.at)[0];
    try{dead=PCR.deadlines(snap,window.__pcpMEGA||null,now)}catch(e){dead=[]}
    let todo=due.length?'👉 '+due[0].title:'👉 照常挂机练级';
    parts.push(`<span class="pcp-ml">${esc(todo)}</span>`);
    const soon=dead.filter(d=>d.at>now).sort((a,b)=>a.at-b.at)[0];
    if(soon){const left=PCR.leftTxt(soon.at,now);parts.push(`<span class="pcp-ml">⏳ ${esc(soon.title)} · 北京时间 ${esc(bjHM(soon.at))} · ${esc(left)}</span>`)}
    else if(nx){const when=bjMD(nx.at);let extra=nx.title;if(nx.kind==='mega'){const pl=shortPlace(nx.body||'');if(pl!==(nx.body||''))extra=pl+' 的超级石时段开始'}
      parts.push(`<span class="pcp-ml">⏰ 下一件：北京时间 ${esc(when)} ${esc(extra)}</span>`)}
    try{const cc=o.pcpCalcCache;const k=cc&&cc.byTag&&cc.byTag.ugday;const res=k&&cc.byKey&&cc.byKey[k]&&cc.byKey[k].res;
      const ups=((res&&res.ups)||[]).filter(u=>u.d>0.3).sort((a,b)=>b.d-a.d);
      if(ups.length){const u=ups[0];parts.push(`<span class="pcp-ml">⛰️ 地下先：${esc(u.txt)}（全天 +${(+u.d).toFixed(1)} 层）</span>`)}}catch(e){}
    rot=[];try{const gx=PCR.gains(o.pcpGainLog,now,window.__pcpXPT||null,60);if(gx){const w=gx.full?'近1小时':'近'+Math.round(gx.mins)+'分钟';
      rot.push(`📈 ${w}：经验 ${Math.round(gx.expH).toLocaleString('en-US')}/小时`+(gx.goldH==null?'':` · 金币 ${gx.goldH>=0?'+':''}${Math.round(gx.goldH).toLocaleString('en-US')}/小时`));
      const sp=gx.caught.filter(c=>c.s||c.newSp);if(gx.caught.length)rot.push(`🎯 新抓 ${gx.caught.length} 只`+(sp.length?`，其中 ${sp.filter(c=>c.s).length?'✨异色 '+sp.filter(c=>c.s).length+' 只 ':''}${sp.filter(c=>c.newSp).length?'🆕新种类 '+sp.filter(c=>c.newSp).length+' 种':''}`:''));
      if(gx.megas.length)rot.push(`💎 新到手的超级石 ${gx.megas.length} 颗`);
      else if(gx.items.length)rot.push(`🎁 新增物品 ${gx.items.length} 种`)}}catch(e){}
    paint=()=>{const extra=rot.length?`<span class="pcp-sep" style="opacity:.5">·</span><span class="pcp-ml">${esc(rot[rotI%rot.length])}</span>`:'';
      body.innerHTML=parts.join('<span class="pcp-sep" style="opacity:.5">·</span>')+extra+'<span class="pcp-go" style="opacity:.7">›</span>'};
    paint();line.style.display='flex'}
  window.__pcpBarRefresh=()=>refresh().catch(()=>{});
  setInterval(()=>refresh().catch(()=>{}),20000);setTimeout(()=>refresh().catch(()=>{}),2500);
  try{B.storage.onChanged.addListener((c,a)=>{if(a==='local'&&(c.pcpSnap||c.pcpCalcCache||c.pcpGainLog))refresh().catch(()=>{})})}catch(e){}
})();
