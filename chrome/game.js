/* 游戏页里的只读桥：只读 localStorage 里的存档键 gachamon-save-v1，绝不写、不点、不读登录信息。
   这里做四件事：①放「规划」按钮（带到点提醒的小徽章）②按窗口大小摆放面板 ③记录读档（给「实测速度」用）④到点提醒的顶部横幅（可关掉、不挡游戏、不点任何东西）。 */
(function(){
'use strict';
const B=globalThis.browser||globalThis.chrome;
// 重新载入扩展后，旧版本留下的按钮/面板/横幅先清掉，避免重复
document.querySelectorAll('[data-pcp]').forEach(e=>e.remove());
const stGet=k=>new Promise(r=>{try{const p=B.storage.local.get(k,o=>r(o||{}));if(p&&p.then)p.then(o=>r(o||{}))}catch(e){r({})}});
const stSet=o=>{try{B.storage.local.set(o)}catch(e){}};
// ---- ① 读存档（只读） + ③ 读档记录 ----
function logXp(s){stGet('pcpXpLog').then(o=>{const L=o.pcpXpLog&&Array.isArray(o.pcpXpLog.s)?o.pcpXpLog:{v:1,s:[]};const last=L.s[L.s.length-1];if(last&&s.readAt-last.t<4*60000)return;
  const m={};for(const x of s.mons)if(x.l<100)m[x.u]=[x.l,Math.round(x.x),x.r];let c=0;for(const [k,v] of Object.entries(s.items||{}))if(/candy/i.test(k))c+=+v||0;
  L.s.push({t:s.readAt,c,m});const cut=s.readAt-14*3600e3;L.s=L.s.filter(e=>e.t>=cut).slice(-170);stSet({pcpXpLog:L})})}
function read(why){try{const s=PCP.readLocalSave();if(!s)return null;s.src='本机游戏存档（'+why+'）';stSet({pcpSnap:s});logXp(s);return s}catch(e){console.warn('[PC规划器] 读取失败',e);return null}}
read('打开游戏时');setInterval(()=>read('每5分钟自动'),5*60*1000);
// ---- 按钮 ----
const btn=document.createElement('button');btn.textContent='规划';btn.setAttribute('data-pcp','btn');
Object.assign(btn.style,{position:'fixed',right:'10px',bottom:'90px',zIndex:2147483647,padding:'10px 14px',borderRadius:'22px',border:'0',background:'#6ab0ff',color:'#081020',font:'bold 16px sans-serif',boxShadow:'0 2px 8px #0008',opacity:'.9',overflow:'visible'});
const badge=document.createElement('span');Object.assign(badge.style,{position:'absolute',top:'-6px',right:'-6px',minWidth:'20px',height:'20px',borderRadius:'10px',background:'#ff5a5a',color:'#fff',font:'bold 12px/20px sans-serif',textAlign:'center',display:'none'});btn.appendChild(badge);
let fr=null,PREF={width:'40',scale:'100'};
const sty=document.createElement('style');sty.setAttribute('data-pcp','style');document.documentElement.appendChild(sty);
const WIDTHS={40:.40,50:.50,60:.60,100:1};
function view(){const vv=window.visualViewport;return {w:(vv&&vv.width)||innerWidth,h:(vv&&vv.height)||innerHeight}}
function layout(){if(!fr)return;const {w}=view();const wide=w>=900;const pct=wide?(WIDTHS[PREF.width]||.5):1;
  Object.assign(fr.style,{width:(pct*100)+'%',borderLeft:pct<1?'2px solid #6ab0ff':'0'});
  /* 宽屏：只改排版——让游戏页面缩到剩下的左边，不压住游戏；关掉面板就恢复。不碰游戏的状态。 */
  sty.textContent=pct<1?'html{width:'+((1-pct)*100)+'% !important;overflow-x:hidden !important}':'';fr.dataset.layout=wide?(pct<1?'side':'full'):'full';banner(pct<1?1-pct:1);placeBtn(pct<1);}
function banner(f){if(!window.__pcpBar)return;const b=window.__pcpBar;b.style.left=(f*50)+'%';b.style.maxWidth='min(560px,'+(f*94)+'vw)'}
let raf=0;const relayout=()=>{cancelAnimationFrame(raf);raf=requestAnimationFrame(layout)};
window.addEventListener('resize',relayout);window.addEventListener('orientationchange',relayout);
if(window.visualViewport){window.visualViewport.addEventListener('resize',relayout)}
try{screen.orientation&&screen.orientation.addEventListener('change',relayout)}catch(e){}
const setLabel=t=>{btn.firstChild.nodeType===3?btn.firstChild.nodeValue=t:btn.insertBefore(document.createTextNode(t),btn.firstChild)};
function open(){if(fr)return;read('点了规划');fr=document.createElement('iframe');fr.setAttribute('data-pcp','panel');fr.src=B.runtime.getURL('planner.html')+'?embed=1';
  Object.assign(fr.style,{position:'fixed',top:'0',right:'0',height:'100%',zIndex:2147483646,border:'0',background:'#12141c'});
  document.documentElement.appendChild(fr);setLabel('关闭');layout();}
function close(){if(fr){fr.remove();fr=null}sty.textContent='';setLabel('规划');banner(1);placeBtn(false)}
btn.addEventListener('click',()=>{fr?close():open()});
function placeBtn(side){btn.style.right='10px';btn.style.left='auto';btn.style.display=fr?'none':'block'}
document.documentElement.appendChild(btn);
stGet('pcpPref').then(o=>{if(o.pcpPref)PREF={...PREF,...o.pcpPref};layout()});
try{B.storage.onChanged.addListener((c,a)=>{if(a==='local'&&c.pcpPref&&c.pcpPref.newValue){PREF={...PREF,...c.pcpPref.newValue};layout()}})}catch(e){}
const ORIGIN=new URL(B.runtime.getURL('')).origin;
window.addEventListener('message',e=>{if(e.origin!==ORIGIN||!e.data||typeof e.data!=='object')return;
  if(e.data.pcp==='refresh')read('点了刷新');
  if(e.data.pcp==='close')close();
  if(e.data.pcp==='pref'&&e.data.pref&&typeof e.data.pref==='object'){const p=e.data.pref;if(['40','50','60','100'].includes(String(p.width)))PREF.width=String(p.width);if(['80','100','120','150'].includes(String(p.scale)))PREF.scale=String(p.scale);stSet({pcpPref:{...PREF}});layout()}
});
// ---- ④ 到点提醒横幅（只显示，点 ✕ 只是关掉横幅） ----
let MEGA=null;fetch(B.runtime.getURL('data/mega.json')).then(r=>r.json()).then(j=>{MEGA={mega:j}}).catch(()=>{});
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
  // 按钮：红色徽章 = 有到点的提醒；底部填充 = 最近一条（60 分钟内）快到点的程度
  badge.style.display=due.length?'block':'none';badge.textContent=due.length;
  const next=ev.filter(e=>e.at>now).sort((a,b)=>a.at-b.at)[0];let fill=0;if(P.ring&&next&&next.at-now<60*60000)fill=Math.round((1-(next.at-now)/(60*60000))*100);
  btn.style.background=fill>0?`linear-gradient(to top,#ffb84d ${fill}%,#6ab0ff ${fill}%)`:'#6ab0ff';btn.title=next?`最近一条提醒：${next.title}（北京时间 ${PCR.HM(next.at)}）`:'';}
setInterval(()=>tick().catch(()=>{}),20000);setTimeout(()=>tick().catch(()=>{}),1500);
try{B.storage.onChanged.addListener((c,a)=>{if(a==='local'&&(c.pcpRem||c.pcpSnap))tick().catch(()=>{})})}catch(e){}
// 点了「更新」重新载入扩展后：自动把规划器再打开
stGet('pcpOpenOnLoad').then(o=>{if(o.pcpOpenOnLoad&&Date.now()-o.pcpOpenOnLoad<2*60000){try{B.storage.local.remove('pcpOpenOnLoad')}catch(e){}if(!fr)open()}});
})();
