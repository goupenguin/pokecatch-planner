/* 页面：读快照 → 算 → 显示。全程只读。 */
let swallowed600=0;
function report588(tag,e){
  swallowed600++;
  try{globalThis.PCPD?.swallow?.(tag,e)}catch{ return }
}

// Capture and bubble are distinct DOM phases (notably for clicks and folds).
// The passive flag is uniform within each target/type/phase in this app.
const pcpAppBus588=(()=>{
  const roots=new Map();
  let paused=false,closed=false;
  function on(target,type,fn,options=false){
    if(closed)return;
    const capture=options===true||!!options.capture;
    const key=(target===document?'doc:':'win:')+type+(capture?':capture':'');
    let group=roots.get(key);
    if(!group){
      const handlers=[];
      function dispatch(event){
        // Native dispatch snapshots the length, and stopPropagation still
        // allows other listeners on the same target to run.
        for(let i=0,n=handlers.length;i<n&&!paused;i++){
          try{
            const result=handlers[i].call(target,event);
            if(result?.then)result.catch(e=>report588(key,e));
          }catch(e){report588(key,e)}
        }
      }
      group={target,type,handlers,dispatch,options,capture};
      roots.set(key,group);
      if(!paused)target.addEventListener(type,dispatch,options);
    }
    if(!group.handlers.includes(fn))group.handlers.push(fn);
  }
  function stop(persisted=false){
    if(!paused)for(const g of roots.values())g.target.removeEventListener(g.type,g.dispatch,g.capture);
    paused=true;
    if(!persisted){closed=true;roots.clear()}
  }
  function resume(){
    if(closed||!paused)return;
    paused=false;
    for(const g of roots.values())g.target.addEventListener(g.type,g.dispatch,g.options);
  }
  return {on,stop,resume,get paused(){return paused},get listeners(){return paused?0:roots.size},
    document:{addEventListener:(...args)=>on(document,...args)}};
})();

// One clock drives visible-page recurring work.
const pcpPeriodicJobs=[];
let pcpPageTimer=0,pcpDeadline442=0;
function pcpWakePage(painted){
  if(pcpAppBus588.paused)return;
  const now=Date.now();
  let at=Infinity;
  if(!document.hidden)for(const j of pcpPeriodicJobs){
    if(j.active&&!j.active())continue;
    if(j.fn===painted)j.next=now-now%j.period+j.period;
    at=Math.min(at,now+j.period<j.next?now:j.next);
  }
  if(pcpPageTimer&&at===pcpDeadline442)return;
  clearTimeout(pcpPageTimer);pcpPageTimer=0;
  if(!Number.isFinite(at))return;
  pcpDeadline442=at;
  pcpPageTimer=setTimeout(pcpRunPage,Math.max(1,at-now));
}
function pcpRunPage(){
  pcpPageTimer=0;
  if(document.hidden||pcpAppBus588.paused)return;
  const now=Date.now();
  for(const j of pcpPeriodicJobs)if(now>=j.next||now+j.period<j.next){
    j.next=now-now%j.period+j.period;
    try{if(!j.active||j.active())j.fn()}catch(e){console.warn(e)}
  }
  pcpWakePage();
}
function pcpEvery(fn,period,active){
  const now=Date.now();
  const job={fn,period,active,next:now-now%period+period};
  pcpPeriodicJobs.push(job);
  pcpWakePage();
  return job;
}
pcpAppBus588.on(document,'visibilitychange',pcpWakePage);
(function(){
'use strict';
const C=window.PCC,$=s=>document.querySelector(s);
const BJ=t=>t?PCR.BJ(t):'—';
const esc0=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]);
// 攻略站数据里的巴黎时间说法一律换成北京时间（冬令时差 7 小时，夏令时差 6 小时）
const BJTXT=t=>String(t??'').replace(/巴黎时间的?周二全天/g,'北京时间周二 07:00 到周三 07:00').replace(/每周二巴黎时间/g,'每周北京时间周二 07:00').replace(/巴黎时间每周五 ?18:00/g,'北京时间每周六 01:00').replace(/按巴黎时间换日/g,'按北京时间 07:00 换日').replace(/巴黎时间/g,'北京时间（冬令时晚7小时）');
const esc=x=>esc0(BJTXT(x));
let D={},SNAP=null,SH=null,TAB='home';
// Optional display indexes stay encoded until the first synchronous read.
function lazyIndex590(key,text){
  function publish(value){
    Object.defineProperty(D,key,{value,writable:true,configurable:true,enumerable:true});
    return value;
  }
  Object.defineProperty(D,key,{configurable:true,enumerable:true,set:publish,get(){
    try{return publish(JSON.parse(text))}
    catch(e){report588('index.decode',e);return publish(null)}
  }});
}
async function loadData(){
  const {data,indexes}=await window.PCPPanelData.take();
  Object.assign(D,data);
  C.validateCombat(D);
  const casino=D.mega?.stones?.find(stone=>stone.k==='alakazite');
  if(casino&&window.PCP?.casinoStone)casino.src=casino.srcS=[PCP.casinoStone];
  if(D.legplaces)LEGPL=D.legplaces;
  // PCJ shares this object and calls C.setData itself. Install getters after
  // the calculator's Object.assign so it doesn't force both parses.
  if(window.PCJ)PCJ.setData(D);else C.setData(D);
  for(const [key,raw] of Object.entries(indexes)){
    if(typeof raw==='string')lazyIndex590(key,raw);else D[key]=raw;
  }
  try{
    window.PCB&&PCB.set(D.bloc);
    if(D.moves&&PCB.setMoves)PCB.setMoves(D.moves);
    if(window.PCT&&D.bloc&&D.moves)PCT.set(D.bloc,D.moves,D.species,D.evo);
  }catch(e){report588('bloc.init',e)}
}
const nm=id=>(D.species.sp[id]&&D.species.sp[id].n)||('#'+id);
// 宝可方块首领：照游戏 BlocBoss.plan() 逐行算（bloc.js），10 只、150 秒，看打到第几档和打掉多少血；每天的随机种子不同，所以给 24 天的中位数
const BLOC_TASTE=[['atk','攻击'],['def','防御'],['spa','特攻'],['spd','特防'],['spe','速度'],['all','全口味']];let BLOCC={};
// The standalone bloc controller also runs with a plain EventTarget.
const blocEvents588=typeof pcpAppBus588==='undefined'?{document}:pcpAppBus588;
// The investment view owns several concurrent candy replay lanes. Other
// tasks are single-flight by purpose, never by shared worker script URL.
const pcpWorkerPool588=new Map();
function spawnWorker588(url,tag,parallel=false){
  if(blocEvents588.paused)throw new Error('Planner inactive');
  if(!parallel)terminateWorkers588(tag);
  const worker=new Worker(url),terminate=worker.terminate.bind(worker);
  worker.terminate=()=>{
    if(!pcpWorkerPool588.delete(worker))return;
    worker.onmessage=worker.onerror=worker.onmessageerror=()=>{};
    try{terminate()}catch(e){report588('worker.stop',e)}
  };
  pcpWorkerPool588.set(worker,tag);
  return worker;
}
function terminateWorkers588(tag){
  for(const [worker,kind] of pcpWorkerPool588)if(tag===undefined||kind===tag)worker.terminate();
}

const hashStr=t=>{let h=0x811c9dc5;for(let i=0;i<t.length;i++){h^=t.charCodeAt(i);h=Math.imul(h,16777619)>>>0}return h.toString(36)};
const PCP_VERSION_SAFE=()=>String(window.PCP_VERSION||'0');
let BLOCW=null,BLOCBUSY='',BLOCPROG='\u6392\u961f\u4e2d',BLOC_IDLE_T=0;
function blocDrop(){clearTimeout(BLOC_IDLE_T);BLOC_IDLE_T=0;if(BLOCW){try{BLOCW.terminate()}catch(e){report588('bloc.stop',e)}BLOCW=null}}
function blocArmIdle(){clearTimeout(BLOC_IDLE_T);BLOC_IDLE_T=setTimeout(()=>{if(!BLOCBUSY)blocDrop()},180000)}
let blocRetryKey='',blocUntil=0;
let blocManual=false,blocBid=null;
function stopBlocAuto(){
  if(!BLOCBUSY||blocManual)return;
  if(!document.hidden&&TAB==='bloc'&&BOPEN===String(blocBid))return;
  blocDrop();
  BLOCBUSY=blocRetryKey='';blocUntil=0;blocBid=null;BLOCPROG='排队中';
}
function blocFailure(key,err){
  if(BLOCBUSY!==key)return;
  blocDrop();
  if(blocRetryKey===key||Date.now()+1800>=blocUntil){
    blocRetryKey='';BLOCBUSY='';BLOCC={[key]:{err}};
    if(!document.hidden)render();
    return;
  }
  blocRetryKey=key;
  BLOC_IDLE_T=setTimeout(()=>{
    if(BLOCBUSY!==key)return;
    BLOCBUSY='';
    if(blocManual&&SNAP&&blocKey462(blocBid)===key)blocRun(blocBid,key,true);
    else if(!document.hidden)render();
  },1500);
}
// The two visible summaries may be the first consumers after a rollover,
// including in a detached planner. Join an outstanding read and revalidate
// the observed event before letting a cold calculation start.
const panelReads689=new Map();
function waitNight689(kind,arg,onMiss){
  const V=globalThis.PCGraduateView,I=globalThis.PCInvestView,store=(globalThis.browser||globalThis.chrome)?.storage?.local;
  if(!V?.adoptNight689||!I?.request||!store?.get||!SNAP?.mons||SNAP.lockOnly)return false;
  const job=I.request(kind,SNAP,CFST.day);
  if(!job?.left||job.used||String(job.arg)!==String(arg))return false;
  const key=V.signature(job),old=panelReads689.get(kind);
  if(old?.key===key)return old.pending;
  const row={key,pending:true};
  panelReads689.set(kind,row);
  const valid=()=>{
    if(panelReads689.get(kind)!==row||!SNAP?.mons||SNAP.lockOnly||blocEvents588.paused)return false;
    const live=I.request(kind,SNAP,CFST.day);
    return !!live?.left&&V.signature(live)===key;
  };
  (async()=>{
    try{
      const hit=await V.adoptNight689(job,store,valid);
      if(!hit||!valid())return;
      if(kind==='bloc'){
        const r=hit.summary689,by=new Map(SNAP.mons.map(x=>[x.u,x]));
        if(!r||r.rows?.length!==BLOC_TASTE.length||!r.rows.every((x,i)=>x.k===BLOC_TASTE[i][0])||
           r.team?.length!==10||!PCB.legal(r.team.map(u=>by.get(u)).filter(Boolean))||
           !r.team.every(u=>by.has(u)&&PCB.available453(by.get(u))))return;
        BLOCC={[blocKey462(arg,job.taste)]:{...r,rows:r.rows.map((x,i)=>({...x,zh:BLOC_TASTE[i][1]}))}};
      }else{
        const proof=(await store.get('pcpChecked403_candy'))?.pcpChecked403_candy;
        if(!valid()||!PCF.daily654(SNAP,arg,null,proof))return;
        CFST.proof654=proof;
      }
      row.hit=true;
    }catch(e){report588('event.warm.read',e)}
    finally{
      row.pending=false;
      if(valid()&&!document.hidden){
        if(!row.hit)onMiss();
        else if(TAB===kind)render();
        else if(kind==='candy')renderEndgame654();
      }
    }
  })();
  return true;
}
function blocRun(bid,key,manual=false){
  if(!manual&&(document.hidden||TAB!=='bloc'||BOPEN!==String(bid)))return;
  if(BLOCBUSY===key){if(manual)blocManual=true;return}
  if(BLOCBUSY&&blocManual&&!manual)return;
  if(!manual&&waitNight689('bloc',bid,()=>{if(blocKey462(bid)===key)blocRun(bid,key)}))return;
  if(BLOCBUSY)blocDrop();
  blocManual=manual;blocBid=bid;
  if(blocRetryKey!==key)blocUntil=Date.now()+29000;BLOCBUSY=key;clearTimeout(BLOC_IDLE_T);BLOC_IDLE_T=0;try{if(!BLOCW){BLOCW=spawnWorker588('evtworker.js?v='+encodeURIComponent(PCP_VERSION_SAFE()),'bloc');BLOCW.postMessage({t:'data',bloc:D.bloc,moves:D.moves||null});
    const worker=BLOCW;
    BLOCW.onerror=BLOCW.onmessageerror=()=>{if(worker===BLOCW)blocFailure(BLOCBUSY,'后台线程中断')};
    BLOCW.onmessage=e=>{if(worker!==BLOCW)return;const m=e.data;if(!m)return;if(m.t==='progress'){if(m.key===BLOCBUSY){BLOCPROG=m.label;const el=document.querySelector('[data-bloc-progress]');if(el&&!document.hidden)el.textContent=BLOCPROG}return}if(m.t!=='done'||m.key!==BLOCBUSY)return;if(m.err||!m.r||m.r.err)return blocFailure(m.key,m.err||m.r?.err||'没有结果');BLOCBUSY='';blocRetryKey='';blocArmIdle();const r=m.r;BLOCC={[m.key]:r};try{localStorage.setItem('pcp-bloc',JSON.stringify({key:m.key,r}))}catch(e){report588('bloc.cache.write',e)}if(!document.hidden)try{render()}catch(e){report588('bloc.render',e)}}}
  BLOC_IDLE_T=setTimeout(()=>{if(BLOCBUSY===key){blocRetryKey=key;blocFailure(key,'本轮未算完，请重试')}},Math.max(0,blocUntil-Date.now()));
  const bonus={};for(const m of SNAP.mons||[])bonus[m.u]=SH.bonus(m)||0;BLOCW.postMessage({t:'blocSummary581',client640:SNAP.client640===true,key,bid,refs846:PCB.references846(D.endgame565,bid),owner:PCP.ugOwner(SNAP),today:PCP.ugDate(),attempt:Math.min(2,PCP.eventDaily(SNAP,'bloc').used+1),taste:PCP.blocTaste81(SNAP,bid,CFST.day?.bloc),mons:PCB.pool?PCB.pool(SNAP.mons):SNAP.mons,bonus,tastes:BLOC_TASTE})}catch(e){blocFailure(key,'后台线程开不了：'+e.message)}}
function banCard(r,byU){
  const head=`<h4 class="bh">🚫 技能禁用建议（仅方块）</h4>`;
  const note=`<details class="why"><summary>换玩法前要恢复吗？</summary><p class="sub">这里比较这只宝可梦面对各个方块首领的平均相对伤害。方块选招会看威力、命中、属性和种族值，实际伤害还受口味和对手防御影响。打首领可在「通用技能」里点「单场对比」。请在游戏里手动调整。</p></details>`;
  if(!Array.isArray(r.adv))return head+'<p class="sub">这次没算出禁招建议。</p>'+note;
  const inTeam=new Set(r.team.map(m=>m.u));
  const list=r.adv.filter(x=>byU[x.u]&&byU[x.u].i===x.i).sort((a,b)=>(inTeam.has(b.u)-inTeam.has(a.u))||((b.best-b.now)-(a.best-a.now)));
  if(!list.length)return head+'<p class="sub">已评估的成员里，暂未找到能明显提高方块伤害的改法。</p>'+note;
  const rows=list.map(x=>{const m=byU[x.u];return `<tr><td data-l="宝可梦">${chip302(m)}${inTeam.has(x.u)?' <span class="gchip">推荐队里</span>':''}<small>${m.l} 级 · ${m.r} 阶</small></td><td data-l="建议禁用"><b class="hl">${x.add.map(esc).join('、')||'—'}</b>${x.drop.length?`<small>可以解除：${x.drop.map(esc).join('、')}</small>`:''}</td><td data-l="它自己的伤害">${Math.round(x.now*100)}% → <b>${Math.round(x.best*100)}%</b></td></tr>`}).join('');
  return head+`<table class="tbl"><thead><tr><th>宝可梦</th><th>建议禁用</th><th>它自己的伤害</th></tr></thead><tbody>${rows}</tbody></table>`+note}
function blocKey462(bid,taste=PCP.blocTaste81(SNAP,bid,CFST.day?.bloc)){
  return bid+'|'+taste+'|'+PCP_VERSION_SAFE()+'|'+PCP.eventSignature(SNAP,'bloc');
}
function blocCard(b,manual=false){if(!window.PCB||!PCB.ready()||!SNAP)return `<div class="hero-mini"><div class="hm-t">🍬 宝可方块首领</div><p class="sub">数据还没读到。</p></div>`;
  // 0.2.9.5：放到后台线程算（手机上要好几秒，不能卡界面）；结果按「存档里会影响结果的部分」记住，下次直接用
  const taste=PCP.blocTaste81(SNAP,b.bid,CFST.day?.bloc);
  const key=blocKey462(b.bid,taste);
  let r=BLOCC[key];if(!r){try{const c=JSON.parse(localStorage.getItem('pcp-bloc')||'null');if(c&&c.key===key&&!c.r?.err){r=c.r;BLOCC={[key]:r}}}catch(e){report588('bloc.cache.read',e)}}
  if(!r){blocRun(b.bid,key,manual);return `<div class="hero-mini"><div class="hm-t">🍬 宝可方块首领</div><p class="sub"><span data-bloc-progress>${esc(BLOCPROG)}</span><progress style="display:block;width:100%"></progress></p></div>`}
  if(r.err)return `<div class="hero-mini"><div class="hm-t">🍬 宝可方块首领</div><p class="sub">这次没算出来：${esc(r.err)} <button data-bloc-retry>重新计算</button></p></div>`;
  const byU=Object.fromEntries((SNAP.mons||[]).map(m=>[m.u,m]));r={...r,team:(r.team||[]).map(u=>byU[u]).filter(Boolean)};if(!r.team.length)return '';
  const fmt=n=>n>=10000?(Math.round(n/1000)/10)+' 万':String(n);
  const rows=r.rows.map(x=>`<tr><td data-l="当天口味">${x.zh}${x.k==='all'?'日':''}</td><td data-l="打到">${PCB.stepName(x.s.medStep,x.k)}${x.s.loStep!==x.s.hiStep?`<small>（${PCB.stepName(x.s.loStep,x.k)}～${PCB.stepName(x.s.hiStep,x.k)}）</small>`:''}</td><td data-l="打掉的血">${fmt(x.s.dmg)}</td><td data-l="能拿宝可方块">${x.s.got} 个${esc(PCB.ITEM&&PCB.ITEM[x.k]||'')}${x.s.rb?`<small>＋${x.s.rb} 个彩虹宝可方块</small>`:''}</td><td data-l="一场用时">${x.s.dur!=null?Math.round(x.s.dur)+' 秒':'—'}</td></tr>`).join('');
  const zoneWarn=SNAP.cur&&SNAP.cur.zone?`<p class="sub">⚠️ 你现在在传说区域里：游戏这时会按区域的等级上限算能力，血量也不加 1.1 倍，打出来会比下表低，建议先离开区域再点「攻击」。</p>`:'';
  return `<div class="hero-mini"><div class="hm-t">🍬 宝可方块首领 · ${BLOC_TASTE.find(x=>x[0]===taste)[1]}口味 · 推荐 ${r.team.length}/10 只</div>${team6(r.team,{slots:r.team.length})}
  <table class="tbl"><thead><tr><th>当天口味</th><th>打到</th><th>打掉的血</th><th>能拿宝可方块</th><th>一场用时</th></tr></thead><tbody>${rows}</tbody></table>
  <p class="sub">${PCP.eventDaily(SNAP,'bloc').text}</p>${zoneWarn}
  ${banCard(r,byU)}
  <details class="why"><summary>规则与算法</summary><p class="sub">按当天日期、口味与 10 只出场顺序模拟 150 秒输出，排除培育屋与地下在途队员；通关卡洛斯后每日 2 次。</p></details></div>`+bossTeamActions(b,r)}
const BIOME=PCP_NAMES.biome;
const TYPEZ=PCP.TYPE_ZH||{normal:'一般',fire:'火',water:'水',grass:'草',electric:'电',ice:'冰',fighting:'格斗',poison:'毒',ground:'地面',flying:'飞行',psychic:'超能力',bug:'虫',rock:'岩石',ghost:'幽灵',dragon:'龙',dark:'恶',steel:'钢',fairy:'妖精'};
const GAME='https://pokecatch-online.app/assets/';
const sprUrl=(id,sh)=>GAME+'pokemon/'+(sh?'shiny/':'')+id+'.png';
const itemUrl=k=>GAME+'items/'+k+'.png';
const fittedSprites=new Map();
function fitSprite(img){
  const width=img.naturalWidth,height=img.naturalHeight;
  if(!width||!height||width>256||height>256)return img.src;
  const canvas=document.createElement('canvas');
  canvas.width=width;canvas.height=height;
  const ctx=canvas.getContext('2d',{willReadFrequently:true});
  ctx.drawImage(img,0,0);
  const pixels=ctx.getImageData(0,0,width,height).data;
  let left=width,top=height,right=-1,bottom=-1;
  for(let row=0;row<height;row++)for(let col=0;col<width;col++){
    if(!pixels[(row*width+col)*4+3])continue;
    left=Math.min(left,col);right=Math.max(right,col);
    top=Math.min(top,row);bottom=row;
  }
  if(right<0)return img.src;
  const visibleWidth=right-left+1,visibleHeight=bottom-top+1;
  canvas.width=visibleWidth+2;canvas.height=visibleHeight+2;
  ctx.drawImage(img,left,top,visibleWidth,visibleHeight,1,1,visibleWidth,visibleHeight);
  return canvas.toDataURL();
}
pcpAppBus588.on(document,'load',event=>{
  const img=event.target;
  if(img.tagName!=='IMG'||!img.classList.contains('spr')||!img.src.startsWith(GAME+'pokemon/'))return;
  const url=img.src;
  if(!fittedSprites.has(url)){
    try{fittedSprites.set(url,fitSprite(img))}catch{fittedSprites.set(url,url)}
  }
  const fitted=fittedSprites.get(url);
  if(fitted!==url)updatePanelImage638(img,false,()=>{img.src=fitted});
},true);
function sprImg(id,sh,cls){
  const url=sprUrl(id,sh);
  return `<img class="spr${cls?' '+cls:''}" crossorigin="anonymous" src="${fittedSprites.get(url)||url}" alt="" loading="lazy" decoding="async">`;
}
// 图片加载失败：异色图没有就退回普通图，有原种图则退回原种图，还不行就隐藏（不影响布局；遵守 CSP 不使用内联 onerror）
pcpAppBus588.on(document,'error',e=>{
  const t=e.target;
  if(!t||t.tagName!=='IMG')return;
  t._request638??=t.outerHTML;
  updatePanelImage638(t,true,()=>{
    if(t.crossOrigin&&t.classList.contains('spr')){t.removeAttribute('crossorigin');t.src=t.src;return}
    if(t.src.includes('/shiny/')&&!t.dataset.fb){t.dataset.fb=1;t.src=t.src.replace('/shiny/','/')}
    else if(t.dataset.fbBase&&!t.dataset.fb2){t.dataset.fb2=1;t.src=t.dataset.fbBase}
    else t.classList.add('x');
  });
  t._fallback638=t.outerHTML;
},true);
function member302(m){
  return m?.u!=null&&!m.theo?'role="button" tabindex="0" data-ug-member="'+esc0(m.u)+'" data-form="'+(+m.i)+'" data-sh="'+Number(!!m.s)+'"':'';
}
function chip302(m){
  return '<button type="button" class="ug302 inline302" '+member302(m)+'>'+sprImg(m.i,m.s,'face302')+esc((m.s?'✨ ':'普通 ')+nm(m.i))+'</button>';
}
pcpAppBus588.on(document,'keydown',e=>{
  if(['Enter',' '].includes(e.key)&&e.target.matches?.('[data-ug-member]:not(button)')){e.preventDefault();e.target.click()}
});
pcpAppBus588.on(document,'click',e=>{
  const go=e.target.closest?.('[data-action302]');
  if(go){lastJumpAt=0;pcpJumpTo(go.dataset.action302)}
});
function monTag(m,extra=''){if(!m)return '';const ex=String(extra||'').replace(/^\s*·\s*/,'');const fav=m.fav?'<i class="ch fav" title="收藏">★</i>':'';
  return `<span ${member302(m)} class="mon${m.s?' shiny':''}${m.fav?' fav':''}">${sprImg(m.i,m.s)}<span class="mt"><b class="mn">${esc(nm(m.i))}</b><span class="chips">${fav}<i class="ch lv">${m.l} 级</i><i class="ch rk r${m.r}">${m.r} 阶</i>${m.s?'<i class="ch sh">异色</i>':''}${ex?`<i class="ch ex">${esc(ex)}</i>`:''}</span></span></span>`}
function ownedBest(){const o={};const full=new Map();for(const m of SNAP.mons)if((m.l||0)>=100)full.set(m.i,Math.max(full.get(m.i)??-1,m.r||0));for(const m of SNAP.mons){if(full.has(m.i)&&(m.l||0)<100&&(m.r||0)<=full.get(m.i))continue;const k=m.i;const s=C.statMult(m,SH);if(!o[k]||s>o[k]._s){m._s=s;o[k]=m}}return o}


const ago=min=>min<2?'刚刚':min<90?min+' 分钟前':min<60*48?Math.round(min/60)+' 小时前':Math.round(min/1440)+' 天前';
const cd=ms=>{if(ms<=0)return '正在进行';const m=Math.round(ms/60000);return m<60?`还有 ${m} 分钟`:`还有 ${Math.floor(m/60)} 小时 ${m%60} 分`};
function dailyTable(){const H=readDaily652().history;const ks=Object.keys(H).sort().slice(-7).reverse();if(!ks.length)return '';
  return `<section class="card"><h3>📅 每天进度（只存在这台设备上）</h3><table><tr><th>日期</th><th>宝可梦</th><th>异色</th><th>5阶</th><th>满级</th><th>超级石</th><th>图鉴</th><th>异色图鉴</th></tr>${ks.map(k=>{const x=H[k];return `<tr><td>${k.slice(5)}</td><td>${x.mons}</td><td>${x.shiny}</td><td>${x.r5}</td><td>${x.lv100}</td><td>${x.mega}</td><td>${x.dex}</td><td>${x.dexS}</td></tr>`}).join('')}</table></section>`}
// ---------- 图标小件：地区图标、时段/天气小标签、窄屏变卡片的表格 ----------
const REGIC={'关都':'🔴','城都':'🌙','丰缘':'🌋','神奥':'❄️','合众':'🏙️','卡洛斯':'🗼'};
const WHEN={'白天':['☀️','白天'],'夜晚':['🌙','夜晚'],'下雨':['🌧️','下雨'],'雷暴':['⛈️','雷暴'],'大晴天':['🌞','大晴天'],'火山灰':['🌋','火山灰'],'起雾':['🌫️','起雾'],'下雪':['❄️','下雪'],'暴风雪':['🌨️','暴风雪'],'沙暴':['🏜️','沙暴'],'spring':['🌸','春'],'summer':['🌻','夏'],'autumn':['🍂','秋'],'winter':['⛄','冬']};
function whenChips(w){const a=(w||[]).filter(Boolean);if(!a.length)return '<span class="wchip all"><i>🕒</i>全天</span>';return a.map(x=>{const t=WHEN[x]||['🕒',x];return `<span class="wchip"><i>${t[0]}</i>${esc(t[1])}</span>`}).join('')}
function placeCell(x){const t=place(x),mm=/^(关都|城都|丰缘|神奥|合众|卡洛斯)(.*)$/.exec(t);if(!mm)return `<span class="pl">${esc(t)}</span>`;return `<span class="pl"><i class="rgi">${REGIC[mm[1]]}</i><b>${mm[1]}</b>${esc(mm[2])}</span>`}
const pctBar=p=>`<span class="pbar"><i style="width:${Math.max(3,Math.min(100,p*100*3))}%"></i><b>${(p*100).toFixed(1)}%</b></span>`;
// 所有表格窄屏时自动变成一张张小卡片：每格前面带上表头名字（P-20：在 render 后直接调用，不再常驻 #main MutationObserver）
function rtify(root){if(!root)return;root.querySelectorAll('table:not(.rt):not([data-rta])').forEach(t=>{t.dataset.rta='1';const rows=[...t.rows];if(rows.length<2)return;
  const h=rows[0];if(![...h.cells].every(c=>c.tagName==='TH'))return;if([...t.querySelectorAll('[rowspan],[colspan]')].length)return;
  const labs=[...h.cells].map(c=>c.textContent.trim());h.classList.add('rta-h');t.classList.add('rta');
  for(let i=1;i<rows.length;i++){[...rows[i].cells].forEach((c,j)=>{if(labs[j])c.dataset.l=labs[j]})}})}
// ---------- 总览 ----------
// 总览最上面：今天还没做的事（只读存档能核对的）
function meter(value,max,label){
  return Number.isFinite(value)&&max>0?`<progress class="pc-meter" aria-label="${esc(label)}" max="${max}" value="${Math.min(max,Math.max(0,value))}"></progress>`:'';
}
function pilotUntil441(now){
  if(!host7?.on||!hostKey7||hostKey7!==owner7())return 0;
  return Number.isSafeInteger(host7.end)?host7.end>now?host7.end:0:Infinity;
}
function todoData441(now){
  return {mega:D.mega,route:D.route,wx:D.wx,species:D.species,pilotUntil441:pilotUntil441(now),
    canSend441(bay){
      // Reuse the existing home agenda for empty bays. If all bays are
      // occupied, stop as soon as three eligible reserves are found.
      if(bay==null)return dayAgenda123(now).canSend;
      return ugView().canFill(bay);
    }};
}
function dailyDone441(now){
  const rows=[],day=PCP.ugDate(now),u=SNAP.under;
  const add=(tab,label,n,unit='次')=>rows.push(`<button class="chip" data-t="${tab}">${label} · ${n} ${unit}</button>`);
  if(u?.day===day&&Number.isInteger(u.extra)&&u.extra>=0&&u.extra<=3&&u.sent===8+Math.min(2,u.extra))add('ug','地下派遣',u.sent);
  for(const [k,label] of [['bloc','方块首领'],['candy','糖果工厂']]){
    const ev=SNAP[k];
    if(ev?.played!==day||ev.run||!Number.isInteger(ev.runs))continue;
    const e=PCP.eventDaily(SNAP,k,now,day);
    if(e.max>0&&ev.runs>=e.max&&e.left===0&&e.unlocked!==false)add(k,label,ev.runs);
  }
  const raid=PCP.raidStatus488(SNAP,day);
  if(raid.open&&raid.count)add('raids','异色团战',raid.count,'区');
  return completed441('daily','今日 '+rows.length+' 项',rows.join(''));
}
function todoCard(){const now=Date.now();let L=[],known=true;try{L=PCR.todo(SNAP,todoData441(now),now)}catch(e){known=false}
  const act=L.filter(x=>!x.info),info=L.filter(x=>x.info);
  const row=x=>`<li class="td-i${x.info?' tdinfo':''}"><span class="td-ic">${x.icon}</span><span class="td-b"><b>${esc(x.txt)}</b>${x.sub?`<small>${esc(x.sub)}</small>`:''}${x.progress?meter(...x.progress,'今日派遣次数'):''}${x.portraits?`<button class="egg-peek" data-t="breed">${x.portraits.filter(Boolean).map(id=>sprImg(id,false,'ag-face')).join('')} 培育屋 ›</button>`:''}${x.stones?stoneChips(x.stones):''}</span></li>`;
  return `<section class="card todo-card"><h3>今日待办</h3>${act.length?`<ul class="todo">${act.map(row).join('')}</ul>`:`<p class="td-ok">${known?'暂无到期提醒':'待同步'}</p>`}${dailyDone441(now)}${info.length?`<ul class="todo">${info.map(row).join('')}</ul>`:''}</section>`}
// 0.2.9.4：一键「重置当前关卡」——规划器开在游戏页里时，让游戏页替你点游戏自己的「进度」→「重新开始」
let RESETMSG=null;
function resetCard(){
  const reason=SNAP?.rst?.why;
  const note=RESETMSG&&Date.now()-RESETMSG.t<8000?RESETMSG.m:reason?'正在'+reason+'里，游戏不让重新开始':'';
  return `<section class="card resetc">
    <div class="reset-actions"><button type="button" id="pcpreset" class="resetbtn" ${reason?'disabled aria-disabled="true"':''}>重置当前关卡</button>
    <button type="button" id="pcp-auto-settings" aria-label="打开悬浮条的自动重置设置">自动重置 ›</button></div>
    <p class="sub" id="pcpresetmsg">${esc(note)}</p></section>`;
}
pcpAppBus588.on(document,'click',e=>{
  if(e.target.closest?.('#pcp-auto-settings')&&window.parent!==window)
    window.parent.postMessage({pcp:'show-autoreset',tk:window.PCP_TK},'*');
});
if(!window.__pcpResetHooked){window.__pcpResetHooked=1;pcpAppBus588.on(document,'click',e=>{const b=e.target.closest&&e.target.closest('#pcpreset');if(!b||b.disabled||b.getAttribute('aria-disabled')==='true')return;const m=document.getElementById('pcpresetmsg');if(window.parent===window){if(m)m.textContent='在游戏页里打开规划器才能用。';return}RESETMSG={t:Date.now(),m:'正在点游戏的「进度」…'};if(m)m.textContent=RESETMSG.m;try{window.parent.postMessage({pcp:'reset'},'*')}catch(e){report588('bridge.reset',e)}const t0=RESETMSG.t;setTimeout(()=>{if(RESETMSG&&RESETMSG.t===t0){RESETMSG={t:Date.now(),m:'⚠️ 15 秒没收到游戏页的回应，已经停下。请刷新游戏页后再点一次。'};const mm=document.getElementById('pcpresetmsg');if(mm)mm.textContent=RESETMSG.m}},15000)});
  pcpAppBus588.on(window,'message',e=>{if(e.source!==window.parent||!e.data||e.data.pcp!=='resetst')return;const m=document.getElementById('pcpresetmsg');RESETMSG={t:Date.now(),m:(e.data.ok?'✅ ':'⚠️ ')+e.data.msg};if(m)m.textContent=RESETMSG.m})}
const plannerNotes=[
  ['6.6.4','地下派出稳定性修复、XP 安全区间缓存与弹珠台合帧'],
  ['6.6.0','地下首轮好友合排、碎片重抽只读规划、次数待同步保护与垫层预测修复。'],
  ['6.5.108','修复地下首轮好友合排、换主题成本提示和同签名 worker 重启。保留宝可方块、异色图鉴、0.6.421 地下兼容与原生操作保护。'],
  ['6.5.106','首领选队会对比已借入的队员。计算更新时，展开的详情保持原位。喂糖核对本次库存和等级，默认沿用游戏里的神奇糖果设置。同种捕获合并提醒，普通和异色分开。'],
  ['6.5.105','超级石按实时天气和团战时段预报。未选好友有变化时，重新比较地下队伍。保护云端弹窗，暂停或失去控制权时停止写入共享快照。私有同步隐藏借宠标识和队名。'],
  ['6.5.104','首领按实际投球数预报捕获，垫球接近目标时提醒。换队可随时接管，商店逐件选择出售并保护经验糖。合并同队胜率试算，修复多页缓存互相覆盖。'],
  ['6.5.103','首领团战新增「垫层」，比较可打对手和队伍，预测未来 20 期用球与耗时。可给目标留最后一球，也可抓到就换。闪光攻略改为后台计算，修复地下替补闪空和巨人榜续算，规划器同步会核对私有目标。'],
  ['6.5.102','首领团战新增精英收益，可查五阶奖励、异色战并带队试算。阿尔宙斯可查本期公开进度。普通狙击首屏可达，闪光预约和交换分组更清楚。地下十队与培养同步，饲育屋可比较异色百变怪。扩展补充通知权限，关闭游戏装饰需手动选择。'],
  ['6.5.101','团战页可直接试算阿尔宙斯。普通捕获能提前配队，当期三种属性揭晓后可比较精英 I 到 V 和异色捕获的胜率，点选任一档，带着原队调整。每球捕获率单列。'],
  ['6.5.100','普通狙击改词即撤下旧目标，停下自动查找，预约前核对地点和概率。闪光狙击等中文组词结束再查。相同预约不重复刷新，浮窗缩放角不再挡住预约按钮。'],
  ['6.5.99','阿尔宙斯团战可预排队伍、看双盾进度和当期推荐。地下通道与规划器能查接下来 10 个晶洞的属性，估算 18 属性各攒 1～3 颗要几天。商店全卖会忽略勾选和保留数，已补醒目提示和钱包核对。闪光搜索保留可抓的进化前身，重复回车不重算。'],
  ['6.5.98','闪光狙击战报按需展开，收到新记录不打断查看。商店设置改为逐项留数，新增全卖勾选，修复钱包与存档短暂不同步时无法出售的问题。'],
  ['6.5.97','闪光狙击选晚出发或切换比较时，小浮窗自动露出第一条路线。首领计算器跳过未算完或胜负记录不符的队伍，减少重复刷新。'],
  ['6.5.96','饲育屋可追踪 50 种互动彩蛋，查看在场可补项、逐项攻略和动画开关。集齐解锁「开心果」头像框。闪光狙击晚出发预览的数量随搜索结果更新。'],
  ['6.5.95','闪光狙击可对比晚出发会新增或错过哪些目标。跨日标明日期，未测速不猜到达时间。NPC 预报可直接选未来 48 小时内的时段，失败时收起旧报价，保留筛选。'],
  ['6.5.94','闪光狙击直接显示已预约目标的剩余距离、预计时间和路段。修复长时间闲置后漏读进度、快速切回页面时等待过久的问题。缩小三端安装包。'],
  ['6.5.93','闪光狙击及时更新距离，狙击、图鉴和盒子刷新时保留搜索输入。喂糖先核对存档经验和库存，补够后可重新点按。首领配队减少重复计算。顶部直达常用功能。'],
  ['6.5.92','一键喂糖先核对当前红线、橙线或黄线能否用现有经验糖到达。库存不够时按钮直接禁用，首颗糖扣除前再检查，不再把整包资源吃光。'],
  ['6.5.91','地下派遣逐队核对，修复好友撤回、经验变化和跨版本计算。更新毕业配队，支持接着预约下一期闪光，修复游戏城按住时刷新。'],
  ['6.5.90','闲置 10 分钟自动计算，夜间提前准备方块、对战塔、地下和糖厂，关页重开可续算。首领栏显示预计多久抓到和剩余球数，收起也能看。交换页按挂单列出进度和手续费。地下按本批收益选队，同收益少借好友。'],
  ['6.5.89','闪光狙击先补稀有形态和图鉴，最后才留 +1。搜名字或编号可查最近能抓的目标和前身。列表标明能否抓到，取消换图转糖。改选保留期数，切回前台先核对进度。'],
  ['6.5.88','适配 0.6.41 的产蛋位、帮手、每日许愿和首领战斗。今日直达饲育屋，设置保留刚选的开关。地下复用好友配队结果，确认前提示暂留位置。收起面板后可立即操作。'],
  ['6.5.87','闪光狙击先看下一只、进章地点和时间，一键预约或自己挑。切换训练家后隔离捕获提示。培育屋操作前置，夜间先算方块，糖厂中断后接着算。'],
  ['6.5.86','地下整批收益门禁：先算全自有基线，好友方案只有严格提高目标产出、层数或掉落才会借用。'],
  ['6.5.85','移除无效的睡前值守、8 小时和 24 小时长期挂机及旧离线首领入口。首领 HUD 显示剩余场次和基于实测战斗速度的预计完成时间，规划页列出所有队伍耗时并标记最快队。保留手动练级、闪光预约、刷石排队、首领规划和自动老虎机。'],
  ['6.5.84','首页导航和培育屋信息层级优化，安卓小窗更新提示收紧。'],
  ['6.5.83','地图和规划页显示传说首领还需几球、几胜和预计用时。自动和手选异色优先培育屋帮手。地下派完补车头，临近换日减少派队。减少地下、次日方块和盒子重复计算。修复活动菜单被关、计时连点和推币机按钮遮挡。'],
  ['6.5.80','地下按换日前收益排队，错过出发时间会重排，无关经验变化不重算。夜间准备次日糖厂、方块、地下和对战塔。修复升阶按钮移位、连续切页、首领换队、石板计数和推币机结算。'],
  ['6.5.79','地下可看逐层对手和派遣收益，按目标属性攒至尊晶洞。修复重复计算、换队和交换心愿追踪。适配阿尔宙斯与饲育屋帮手，普通首领新增星标好友备选队。'],
  ['6.5.78','闲置时提前算好次日糖厂和方块，换日核对后再用。饲育屋分开辅助位与亲本，支持双蛋。交换只标记普通和异色心愿，悬浮条避开按钮。安卓旧版补充迁移指引。'],
  ['6.5.77','图鉴分清异色记录与活体缺口。寄养标明配对和产蛋，核对每只放入回执。地下十趟不再因无关成员涨经验反复重算。'],
  ['6.5.76','今日待办优先限时机会和本人预约，返回时恢复筛选与位置。糖厂列出可用替补，培育屋领回前防误交换，逐只确认回盒。'],
  ['6.5.75','糖厂保留已测更好阵容和深度复核结果，口味试算复用相同对局。合练共用背包，双属性升阶提示手选宝石，方块调整后备只复算受影响的阵容。'],
  ['6.5.74','大箱子开关口味标时只更新可见格和上场队员。快筛保留键盘焦点，切页换号后清掉旧名单。修复面板暂时读不到扩展存储时的报错。'],
  ['6.5.73','省电时遇到异色或首领会提前复查。存档或标签页冲突会撤销之前等待的操作。超级石提醒只核对近期时段需要的库存。'],
  ['6.5.72','闪光狙击改选保留能赶上的目标，按图鉴号和出现率查找，标明跨区共用预约。对战塔区分可上场与后备，可按目标试算接下来两周。'],
  ['6.5.71','闪光狙击直接看七期，点空期排序选宠，在我的队列里按顺序改选或取消。NPC 预报移到行情下，重开保留筛选，跨小时只补新增时段。'],
  ['6.5.70','闪光狙击横滑看七期，直接看天气和投球门槛，点图标选路线。推币中断及时停发，分开核对钱包与本局回币'],
  ['6.5.69','禁招详情保留当前页签，换号立即清除旧结果'],
  ['6.5.68','拖动时保留队伍位置，取消、换人和切页不再按旧落点换位。喂糖被打断后手动续喂，只核对当前成员和剩余用量。'],
  ['6.5.67','首领和地下等好友名单读完再配队，比较超时会重试。先选任一地下队再配四队，保留已选成员和起层。培育屋换亲本或库存变化后需重新确认。连续刷新可随时停止，同一更新只自动重载一次。'],
  ['6.5.66','培育屋加速前提醒靛莓果异色机会，练级优先有阶高等级。地下接着配四队保留已选成员。糖厂和对战塔按新增奖励开自动替换，喂糖满级后更快显示升阶入口。'],
  ['6.5.65','地下四队一起配时，会比较借宠后把主力调给另一队的总收益。确认派出前能看到队员调到了哪一队。'],
  ['6.5.64','在规划器里触摸或按键，后台预计算就会暂停。当天算完后等到换日，切换账号后重新计时。'],
  ['6.5.63','精简自动换队计算，切换地区后清除旧的六人队试算，修正周二换日和同刻提醒。'],
  ['6.5.62','糖果工厂和对战塔开战前对比自动替换。多数模拟多拿奖励、其余没有损失时才自动开启，手动关回后本次不再干预。'],
  ['6.5.61','地下四队借到好友后，腾出的成员能补到另一队。能确定出发序号时，比较入围替补的六种站位，减少重复战斗计算。'],
  ['6.5.60','总览、培养、图鉴、超级石、交换和首领团战先看目标与缺口，更多选项点开查。交换优先推荐补图鉴或进毕业队的同档异色。打开面板和换队时减少重复读档，换号不沿用旧名单。'],
  ['6.5.59','地下四队按剩余石板和好友次数选人。拿到最后一块后继续派出。快速重开配队时不采用上次的结果。'],
  ['6.5.58','换号后重读名单，地下派遣和团战帮手减少整箱解包'],
  ['6.5.57','主队换人时提前查找下一只，混编好友少切页。手动接管、换号或遇见野生异色时停止。'],
  ['6.5.56','修复箱子开关口味时的重复布局和安卓 Firefox 捕获首领时首次切页误停。地下四队争用同一只替补时，一起比较好友支援与出发顺序。'],
  ['6.5.55','队伍喂糖卡顿或遇到结算就停，满级后找回升阶按钮，由你确认。同步保留最新进度，首领捕获复核切页时机，优化换队和地下计算。'],
  ['6.5.54','箱子换位只更新变化的评分和口味，搜索后自动补齐。双人活动、糖厂和方块减少重复换队计算。'],
  ['6.5.53','地下四队按实际出发序号比较好友支援，确认页显示派出顺序。'],
  ['6.5.52','联盟和能量方块按实际队员复用已核实的战斗，地下好友支援保留逐个站位复核。'],
  ['6.5.51','快筛记住手输搜索，同组多只异色显示等级。换队按实际回执继续，减少重复计算'],
  ['6.5.50','闪光狙击先看一只主推和两只备选。全自动先补图鉴，再按毕业队、Mega、种族值、多形态和交换热度挑能多留的异色。换经验糖只手动预约。'],
  ['6.5.49','首领战可不刷新捕获，按实际入包确认。队伍页时钟让出快筛和换位，点时间展开'],
  ['6.5.48','地下四队一起比较好友支援，按自己的地区图鉴计算异色借宠。可核实出发顺序时预读战斗，确认前再查可用次数和队员。'],
  ['6.5.47','糖果工厂和方块进场只换必要成员，借宠少切页。游戏没确认时先暂停，继续只补剩下的格子。收藏后立即移出多余闪，切换快筛少扫箱子。'],
  ['6.5.46','离线捕获点空白不中断，暂停后继续倒数，可恢复。刷新前可选单次或连续，也可只计时。另修复满级升阶和换位、地下四队补车头，交换可优先补图鉴。'],
  ['6.5.45','首领自动离线捕获能等刚保存的进度读完再启动。筛选更快，结果显示实际用时、核实过的普通传说投球数，保留游戏报告。'],
  ['6.5.44','糖果工厂和方块换队会保留要上场的队员，减少来回换人。手动调整后不会自动填回，开战仍由你确认。'],
  ['6.5.43','普通传说和异色首领可自动离线捕获。保持本页打开并联网，插件会等待、返回游戏并核对入包。自动操作有账号风险，预测可能落空。'],
  ['6.5.42','普通传说首领可筛选离线第一球、5 分钟或 10 分钟内捕获的起点，联网返回后核对入包。自动操作有风险，预测不能保证抓到。'],
  ['6.5.41','旧版升级指路：请点上方链接下载新版；安卓 Firefox 已换独立扩展 ID，装完新版后卸载旧版即可'],
  ['6.5.40','修复喂糖卡顿与中断、满级升阶按钮与原生入口、喂糖后拖队重排，补全双端全量前端E2E自检'],
  ['6.5.39','糖果工厂六格逐位补查同形态高阶异色，奖励并列优先保留高阶异色；深度复核取消32支上限按本次名单校验完整性。'],
  ['6.5.38','公开仓库与历史全量脱敏，改用独立 Firefox 扩展 ID 并接入构建隐私门禁'],
  ['6.5.37','彩虹糖口味预览支持将减速度与双攻路线放在同一串抽卡里比较，按方块、糖厂、对战塔、首领和地下实际试算收益与糖果成本；已抽到减速度的个体直接保留，不再催洗。'],
  ['6.5.36','首领借宠五只补位4000场复测与不重排，超时保留原队可续换，难关首领初筛补查高伤'],
  ['6.5.35','慢设备换队提速减卡，修复缺宠全箱滚动与好友切页'],
  ['6.5.34','首领没有预设队伍时，先和实际出战的冒险队比胜率。原始固拉多等首领换队少切换好友页，找不到指定个体时不再滚完整个箱子。'],
  ['6.5.33','新增后期活体闪光仓管指导（每形态留 1 只 / 双份与超级位塞满留 2 只）联动闪光狙击与多余重复闪反向查 120 分钟必成交换；宝可梦详情卡新增像素风特训工坊折叠栏（升级 · 进化 · 升阶 · 口味）；队伍电脑页新增胚子快筛与可选口味角标；图鉴与盒子支持按招式名反查及进化家族归拢。'],
  ['6.5.32','糖果工厂按高层拦路怪定向破关并升级 32 趟实机毕业表；5 阶未满级按现有糖果算反超临界点。借出主力打完糖厂提示一键放回培育屋，新增一键配缺闪亲本与闲置 32 趟预热。'],
  ['6.5.31','糖果工厂补齐克制与双属性专精配队并重算 18 系毕业表。地下主力提示等待，培育屋主力先问允许再取出返回选队。培育屋新增一键放百变怪与一键放升级怪。'],
  ['6.5.30','按游戏 0.6.354 重算首领怒气和胜率。全胜时多比较几只借宠，两轮都更快才换。修复借宠调位时队伍缺人、首领试算多算好友加成。'],
  ['6.5.29','每日闪光团战不再因已借用的卡片反复报错。换队按钮固定在推荐卡底部，名单只列一次。零阶、一阶选红线时也能手动喂糖。'],
  ['6.5.28','首领按能上场的队伍推荐，模拟全胜时优先显示用时短的，输一场也写清胜场。借宠时点头像下的名字就能优先选这位好友。'],
  ['6.5.27','适配游戏 0.6.353，恢复塔蛋、晶洞和化石预览。地下只在选队或核对路线时查箱子，派遣、换号和途中升级照常核对。'],
  ['6.5.26','自动重置会核对刚拿到的道具和最新天气。已抓到的洛托姆从目标里移除，孵蛋和断牙进度及时更新。条件没变时，悬浮条少算一次。'],
  ['6.5.25','首领推荐、培养和进场换队都按这场能上场的队员算。换地区或派去地下后，不再沿用旧名单。超级蒂安希攻略分开列出当前胜率、练满后的胜率和材料缺口。'],
  ['6.5.24','首领胜率计算器按本场能上场的队员筛选。地区连通、地下派遣或返回后，推荐、预设和手选列表一起更新。糖厂的原队员也能选。'],
  ['6.5.23','出错时，点规划器右上角齿轮 → 复制报错信息。可看到哪个页面、哪一步出了问题。复制受限时可以长按文字。不会自动发送。'],
  ['6.5.22','屏幕常亮不可用时，原因显示在保存按钮左边。游戏顶栏加载较慢时也会自动让开图标。'],
  ['6.5.21','平板队伍页展开悬浮条时避开搜索框和侧栏，减少隐藏倒计时的重复定位。'],
  ['6.5.20','首领胜率计算器可比较 4、5、6 只，显示两轮全胜后能省多少时间。队员升级会更新试算。'],
  ['6.5.19','八只传说超级团战的普通捕获按实际难度计算，切换难度后重新核对推荐队和借宠。'],
  ['6.5.18','6.5.18：喂糖时核对当前经验条，数字更新慢时等这颗确认，不重复点击。经验条换了位置也能继续核对。'],
  ['6.5.17','地下同一队可比较六个起点，分别看单趟和每小时收益。修复通关卡洛斯前无法选择至尊晶洞的问题。'],
  ['6.5.16','6.5.16：减少后台查找和悬浮条重复定位。自动摆放时避让补车头、排序和页面顶层按钮。'],
  ['6.5.15','同步成功后清除旧报错，手动同步显示本次结果。重新配对时停止旧请求，减少重复读档。'],
  ['6.5.14','地下毕业队按现有成员列出先练的 30 只。重复地图一起试排十趟，比较再补 3 只或 6 只多挖几层。'],
  ['6.5.13','首领试算只比较本号当前列表，支持锁定好友。换号、断线或好友撤回后清除旧排名，保留手动试算队。'],
  ['6.5.12','6.5.12：队员涨经验、升级或进出战斗时，只重新读取有变化的那组成员，减少反复处理整个盒子的开销。'],
  ['6.5.11','修复首领计算器改口味时报错。借宠按所选场次复测，全胜再比速度。喂糖时核对数量，转用神奇糖前重查预留和开关。'],
  ['6.5.10','6.5.10：糖果工厂会把练好的毕业队和其他可用队伍放在一起模拟。同分优先用毕业队，换人时显示收益差，还能查看每层对手。'],
  ['6.5.9','首领详情和悬浮条统一估算还要打多少场。输掉的场次不算投球，算上当前莓果加成和连续 250 球未中的保底。'],
  ['6.5.8','队伍页上方倒计时条和详情表同步支持黄线、红线两档，在宝可梦详情卡或展开表头切换后两边立即同步，不扣糖不改档。'],
  ['6.5.7','修复首领胜率算完后统计消失、多开游戏和旧南瓜精任务报错。异色目标临近时恢复每秒检查。'],
  ['6.5.6','只换一只时直接拖进目标位置，保留其余队员。修复浏览器拒绝保存时连续报错、重新打开仍读到旧快照和同步开关误提示。'],
  ['6.5.5','一键喂糖时，扣糖和经验确认后就继续。连续喂糖只在结束时检查页面动画，未确认会停下，仍可随时取消。'],
  ['6.5.4','适配游戏 0.6.351。塔蛋优先补从没拿到过的异色家族，连续领蛋时会重新排。恢复已核对版本的地下奖励预演。'],
  ['6.5.3','推币机等余额和按钮出现后再更新。重复存档时少查游戏厅和首领页，离开游戏后停止监听目标层数和培养队列。'],
  ['6.5.2','升级保留培养队列、挂机设置和地下起层。旧快照不完整、每日记录损坏或本机空间不足时，首页仍能读取游戏数据。'],
  ['6.5.1','每轮最多练两只时，连续几轮共用已加载的资料。收起或停止就释放计算线程，重新展开已算完的结果无需等待。'],
  ['6.5.0','地下普通派遣不再因经验和糖果变化反复重算。精算会核对途中升级，首领按本区预设队比较用时。'],
  ['6.4.9','一键喂糖时减少经验条、属性表和库存的重复刷新检查。每颗仍核对扣糖和经验，可随时取消。'],
  ['6.4.8','首领模拟全胜后继续找更快的队伍。显示每场预计省几秒，优先好友也要保住全胜。'],
  ['6.4.7','后备小幅升级时，糖厂和方块可以按本次阵容继续合练。主力变动会提示按新阵容重算。合练仍有进展时不再中途暂停。'],
  ['6.4.6','培养队列可优先安排挂机乘客。保留首位和未到换人等级的成员，今天跳过的成员不再补位。默认关闭。'],
  ['6.4.5','糖厂培养推荐会跳过确定能过的楼层。仅调整站位时，先核对首发和换人顺序，再沿用不受影响的成绩。每队仍比较 12 趟。'],
  ['6.4.4','培养队列优先展示本日复核过的糖厂、方块和对战塔收益。合练使用同队试算，塔目标保留现有口味。换日、换号、次数或目标改变会重新核对。'],
  ['6.4.3','对战塔换目标时，只补算没试过的组合。已验证的队员直接按新目标重新排，显示过层次数、奖励和要用的糖。'],
  ['6.4.2','挂机涨经验时，读档只检查变化的那几组队员。图鉴没变就沿用上次已确认的记录，换号、换队或同步中断时重新核对。'],
  ['6.4.1','培养页可排每天一两只，按置顶顺序共用神奇糖、经验糖、宝石和方块。支持按玩法优先、今天跳过和暂停，首页直达同一条队列。'],
  ['6.4.0','选队时直接写明换第几位、谁换谁，队员相同就只提示调顺序。首领可看换前和换后模拟胜率，借宠显示优先好友占几位。换队中逐位显示进度。'],
  ['6.3.9','金币和经验变化后，图鉴和盒子可以直接再打开。图鉴按组加载，保留搜索、翻页和培养详情。设置页也减少了重复排版。'],
  ['6.3.8','培养推荐和喂糖共用库存算法，扣掉预留的神奇糖，算清还缺多少经验、升阶宝石和口味方块。材料不够或队员还没回来时，不再提示能立刻练满。'],
  ['6.3.7','糖果工厂的培养推荐算得更快了。每队仍测 12 趟，遇到单打、双打或换人方式不同时分开算，营地回满血后再合并。逐趟成绩、奖励和培养消耗不变。'],
  ['6.3.6','一键喂糖减少中途停顿。修好部分存档每颗糖都重读全盒的问题，逐颗核对扣糖和经验。确认慢时显示已喂数量，按下取消立即停。保留红黄线、神奇糖预留和 S、M 糖出售保护。'],
  ['6.3.5','对战塔默认用上次纪录加 10 层，也能自选目标，按达标次数列出练谁、要多少糖和宝石。对战塔和糖果工厂按自动换人开启估算，没开会提醒。S、M 经验糖锁定出售，仍能喂。'],
  ['6.3.4','修好结冰洛托姆自动重置一直停在第 1 步。进度页开着时，这一轮已经刷出结冰洛托姆就先关掉进度页，让冒险自己往下走；这一轮没有刷出就继续点游戏自己的「重新开始」，不会被进度页吞掉。真暴风雪的夜里，大约四轮里有一轮才会出现，没出现仍会重开。通关卡洛斯之后的假暴风雪仍按上一版等待，不会拿下雪当暴风雪空转。'],
  ['6.3.3','三大实操刚需一次修透：① 每日闪光团体战与全游戏 12 处换队全量修复（修好背后活动页刷新导致自动换队悄悄中断、每日团战 6 格与 2 自有成员对不上号导致不换队也不出「一键换队」按钮、离线保底换自有 2 只及超时重试），双浏览器 12 场景全矩阵实测全过；② 新增「💖 锁定优先好友（刷好友度）」：在游戏选队窗的「好友借出的」页点卡片角落 ☆/💖 就能一键锁定该好友，也可在「设置」页读取好友列表查看友好度等级和差几点升级，支持「优先刷这几位（默认）」和「只借这几位（严格锁定）」两档，覆盖每日团战、地下、首领和联盟，数据仅留本机绝不上传；③ 修复结冰洛托姆（217 号道路）无限重置 Bug：同步官方 0.6.35 暴雪王超级团战对自然暴风雪的降级规则，非真暴风雪时段自动等待并预告下一次真暴风雪夜间时间，另加静态事件连续重开 25 次未出现自动停下的保险丝。'],
  ['6.3.2','换队模块深度加固与真机卡顿根治：① 彻底修好先开过地下/团战再打精英首领（如精英 V 代欧奇希斯）、糖果工厂、方块首领或世界首领时，游戏隐藏的旧标签栏残留选中状态导致必卡「换队暂停 · 借用标签已变化」以及自动换队被静默跳过的坑；② 支持从地下通道手机版「记录（Carnet）」页签自动切回「我的电脑」换完再还原；③ 手机弹窗滚动找怪补齐外层弹窗/页面滚动容器适配与 70 毫秒异步虚表等待，主线队伍页自动清掉「收藏」筛选，点「继续换队」不再受触摸防抖拖慢 500 毫秒，并修复自有队员被借宠保护连带错拦及合法原位替换误报中断。'],
  ['6.3.1','地下通道 12 主题毕业阵容重做：不再让 12 个主题反复共用同一只原始固拉多或原始盖欧卡，改为 12 区联合排班产出 36 只完全不重复的专属主力（普通、异色、本体、Mega 严格分开算，覆盖每天 10 趟不抢人），每个主题另配同区连出用的第 2、3 替补队和前 15 名强力替补池，并在「终极培养 → 地下通道」与地下页直观展示 36 只总毕业进度。'],
  ['6.3.0','四大重点升级：① 换队模块从头重写（活动选队优先用游戏原生单击上下场，不再被手机滚动和 16 像素误判删怪坑到，修好 0.6.35 队员去地下/培育屋变灰报「队伍尚未同步」的问题，主线换队保留加固拖动与存档核对）；② 地下通道全部 12 个主题（含繁茂/工业/冰封/骸骨/巢穴/陨石）统一补齐含传说与无传说新毕业队；③ 首领与团战页新增「🔥 传说超级闪光攻略」，按你的真实存档算出 8 只传说超级最后一档闪光最省材料的过线步骤、缺的传说宝石去打哪个未拿过的精英首通以及地下/推币/方块补缺路线，并支持一键带队跳胜率计算器；④ 全插件界面文案通刷一遍「说人话」，砍掉晦涩黑话。'],
  ['6.2.1','补齐官方 0.6.35 剩余三项：终极培养正式纳入新出的 6 个地下主题（繁茂/工业/冰封/骸骨/巢穴/陨石，共 12 个地下主题，双档 92 支合法队）；同步登记官网刚换上的 0.6.35 脚本构建（消除「未登记版本」误提示）；对战塔异色蛋预演对齐 0.6.35 新规，把已有的南瓜精大小、花蓓蓓颜色、彩粉蝶花纹等异形态正确计入家族判定，优先给出还没有异色成员的家族。'],
  ['6.2.0','完整同步官方 0.6.35 地下通道大改版：补齐全部 12 个地下主题（原 6 主题 + 新增繁茂/工业/冰封/骸骨/巢穴/陨石 6 主题，含百变怪巢穴与野怪/守护者真引擎表）、同步挖墙计时提速（基础 30 秒、按起点 25/50/75/100/150 层递减至 10 秒、≥250 层 5 秒）、12 主题未来派遣改用精确边际概率避免多槽爆内存并降耗 96.6%、游戏原生界面适配 12 主题多语言识别、选队窗占用灰格防误拖与内置起点下拉联动，并正式登记线上构建 cd5ebdd3b7（0.6.35）。'],
  ['6.1.7','根治「正在合排 / 自动组队」卡住与误停问题：补齐好友借宠实时桥强制刷新、跨页签活跃优先回退与超时零监听泄漏；自动化配队异常必关 #evt-pick 防止残留弹窗堵死锁租约（手动选队窗异常时无条件还原搜索词与标签页）；地下单槽 solve161 等待态新增 8 秒看门狗自动转超时重试（兼容手机省电模式）；查看/滚动界面不再误中止地下自动组队与后台合排（仅响应取消按钮、Escape、关闭钮与切屏）；修复 reqId582 误破好友合排缓存并通过 WeakMap 预序列化减算 81.2%。'],
  ['6.1.6','补齐官方 0.6.342 资讯交接闭环：登记线上构建 9cd34683c1（#56 消除未知版本降级提示）、规划页隐藏事件补齐玛纳霏首颗/第二颗任务蛋进度追踪并在培育屋标明玛纳霏任务蛋固定颜色无需异色树果，以及地下通道区分 0.6.34 重置后新纪录与历史最高层基线。'],
  ['6.1.5','宝可梦详情卡顶部可点按切换黄线和红线，按训练家记住。默认黄线，红线 0、1 阶练到满级不用糖。切换不会触发喂糖。'],
  ['6.1.4','对战塔同日同一时段不再随战斗存盘重复计算。首领复核胜率接近的队伍，每日团战借宠接近时加算，能量方块复用已算出的结果。'],
  ['6.1.3','对战塔重打预测默认全程自动换人。每趟从第 1 层独立模拟，不再沿用第一趟的血量和阵亡情况。正在挑战的队伍仍按存档续算。'],
  ['6.1.2','地下自动换队遇到资料加载失败或线程中断时自动改用内置计算，核对队伍、起始层和可用成员后再填入。'],
  ['6.1.1','同步官方 0.6.34–0.6.342 全部核心机制（8 只传说超级团体战「异色捕获战」血量×0.8与威力倍率更新含 12 月 29 日原始固拉多、修复地下归零迁移 under.top 防止 25–150 起点被误锁、补齐玛纳霏第二颗任务蛋进度追踪、异色心愿取消普通图鉴前置限制并展示挂单实付撤单损失），并彻底根治扩展重载 --stale-replacement 元素级监听与 DOM 节点泄漏'],
  ['6.1.0','终极毕业双档 Mega 全面补齐（已开放终极 125 核心含即将登场的原始固拉多 + 含全传说 Mega 128 核心覆盖全部 50 只 Mega，严格将未 Mega 本体与 Mega 形态按两只完全不同的宝可梦独立计算与追踪，新增 MEGA 徽章并修复旧地下火山队盖欧卡与原始盖欧卡同队非法项）＋ 规划面板与游戏原生注入卡全局深靛紫暗夜视觉统一翻新（全端 320/390/820/1280px 零溢出）'],
  ['6.0.2','地下通道新增「全局固定起始层」设置（原生地下页顶栏与规划面板地下页同步，可选自动起点或长期固定 1/25/50/75/100/150 层起）：持久化写入 storage.local 与偏好导入导出、跨日/重启长期有效；全天排班、一键配队与派出严格按固定起点执行并自动切换原生起点下拉'],
  ['6.0.1','每日闪光团体战（原生页 + 规划面板）按官方 0.6.332 家族留位规则精准标注六区哪些可 +1 多拿一只（区分留超级 / 箱 0 只 / 可进化 / 余位）、哪些已满拿不了会变糖，并在六区底部汇总「可+1（X/6）」；闪光图鉴已齐时重抽建议自动优先推荐可 +1 而非变糖'],
  ['6.0.0','6.0 里程碑大版本：真实 Chromium 72 小时 CDP 长跑压测全绿（零内存泄漏/零监听漂移/零异常）、根治 game.js 两处潜伏 ReferenceError（启动渲染模式同步 + 幽灵 btn）、单所有权原生插槽注册表与空 catch 清扫（198→4）、规划页重复切页 -53.1% / 全会话 -31.5%、求解器编排 -48.5%、油猴单文件瘦身 876 KB（-11.1%，无 eval 严守 CSP）、跨玩法 Top 3 ROI 引擎与 18 队互斥备战沙盘'],
  ['5.9.0','修复73好友借宠预筛漏强克制Bug（找回g111胜率6.84%→15.04%）、三引擎12759步逐比特提速56%、规划页冷启-24.6%~-29.2%与四视口打磨、地下碎片回收/交易承诺/静默异常健康胶囊界面直出、辅助模块空catch清零(35→0)与全门禁脱钩旧src/'],
  ['5.8.0','根治长挂事件与Worker泄漏（面板监听141→6/点击-54.8%、游戏离页246→0/混合DOM查询-91.7%、后台与读档缓存减算-46%~-60%）、补齐油猴实时匿名借宠桥与0.6.332地下碎片回收/交换需求/联盟首胜三项P1'],
  ['5.7.2','推币机胡地最省币零折扣极限提速(×1双连中线2.3×/41.3%与三连3.3×/38.8%)+投前漂移拦截'],
  ['5.7.1','八大战斗模拟器算法偷懒与全链路降算至 25%（-75% 冷态负载）：地下快引擎初筛/策略评估、首领 16 场早停与低胜率收口、对战塔无头批步与安全检查点分叉及 bossPoolHash 域名去重'],
  ['5.7.0','规划页新增首领与好友借宠交互式胜率计算器：6槽自有与借宠自由调参、自动排最强借宠(两阶段减算超55%)及实时95%置信区间'],
  ['5.6.2','VX585夜间与常规挂机运算负载降至~10%(单调时钟深休眠35-40s轮询+12项实时安全护栏、隐藏/深休眠零野生预演与活跃态1步滑动窗口、单轮闲时预热止抖及HUD/桌面自动极简全链路降频)，并集成补车头23只车头榜任意阶数/等级/异色择优与giant.js流式减算(-37.9%)'],
  ['5.6.1','推币机零偏边锁中线保橙超+实帧拦截(兼保留智能变速)与全场景换队提速及73好友防卡死'],
  ['5.6.0','VX583推币机统一智能自适应变速(×1/×5/×10提速4–10倍)、中口防漏/台面密度/推板相位/1帧提前量四项优化及求解器减算64.8%'],
  ['5.5.1','战斗模拟器全链路100%逐比特无损减算与后台闲时预热：地下通道（单刷检查点跳过/直连个体花费缓存/零颠簸pairsArr579/单入口紧凑fightStat3）、首领团战（含光环配置缓存/通用raidPrefix440截断续算）与对战塔（整数相克矩阵/learn579/noWx579/Ut稳定性快跳/昼夜跨次缓存复用）冷态减算超20%且结果逐比特零差异；闲时自动预热扩展至前3位未捕传说/精英首领并直通规划器与原生选队窗0ms命中，活跃页签Worker热驻留延长至180秒（切后台仍立即释放）'],
  ['5.5.0','架构大收敛瘦身：糖厂/巨人/对战塔三引擎14个重复数据模块与HABITATS/CHAPTERS合一减重474KB且清零死SaveWire；combat-core569单源统一活动编队/哈希/PRNG/口味曲线并接入全部Worker；3路PerformanceObserver长任务监控合一、hud-perf并入hud-health、方块Worker并入evtworker、移除死文件与游戏页冗余脚本注入；设置/终局培养/首页/图鉴交换/收益/对战塔/原生野闪重复卡片全面合一去重'],
  ['5.4.1','全面根治14处原生/规划器界面闪烁与折叠自动收起（读档异步空窗保留7类原生叠加层、首页5项速检局部补丁、盒子详情不再合上、野生网格节点复用、糖厂/方块/塔/图鉴/饲育屋/老虎机免白屏与折叠保持）；并修复Firefox Android 10处2参回调崩溃、地下培养对比TypeError、首领爆发招式跨系剪枝、推币校准误投、Chrome MV3借宠桥、闲时NPC预告缓存命中、首页体检4项字段与宝石冒号键等全量审计Bug'],
  ['5.4.0','新增游戏原生渲染提帧降载引擎（大列表虚拟化、战斗重排隔离、精灵图异步解码与原生后台装饰零空转协同），修复设置页渲染模式即时生效'],
  ['5.3.0','根治精英✦/精英V难度错配(解决99.7%估胜却9胜4负)并上线Wilson 95%置信区间与实测偏离预警、闲时5分钟自动后台预热补齐首领任务与设置状态卡、宝可方块/糖厂/首领/对战塔100%位级无损减算(-50.5%)、合并诊断模块并清理22KB死代码'],
  ['5.2.2','NPC 异色交换推算全面对齐 0.6.332（预告补齐 SHINY_NEW 15%/身价带 1.8×/要给谁与可换筛选、挂单前新增 6 小时最佳行情时机对比、挂单推荐 Top 5 改用真实异色身价）；对战塔清除低战力杂鱼并自动算目标层合练路线、收起调试文字；空闲 5–10 分钟静默预热塔培养与 NPC 预告'],
  ['5.2.1','一键喂糖提速7–13倍：改用轻量切片回执与MessageChannel零钳位节拍，彻底清除喂糖中每颗糖整档JSON解析(-99.1%)、多余界面重绘(-99.2%)与后台读档风暴，满100级即时切「升阶」并完整保留全部安全守卫'],
  ['5.2.0','推币机精简为「一键投完所有」并新增实时耗时/预计回币/空投实收/折现₽/胡地石触发预测，根治iPad/WebGL未对准中途停投；同步完成糖果工厂(-24.7%)、对战塔(-43.9%)与巨人洞窟三引擎100%无损减算'],
  ['5.1.2','重计算规划页5分钟后台重算节流、宝可方块/糖厂免打断稳定保护与非基本面存档零重绘跳过（解决看页反复卡顿）'],
  ['5.1.1','首领/精英/超级团战战斗模拟引擎无损减算38%：bossOptions571招式Pareto支配剪枝、accU32整数命中阈值、compileAlly紧凑懒编译、burstPool同属性预剪枝、紧凑零闭包bossRunTrials571与小样本检查点零重算命中（逐比特0差异）'],
  ['5.1.0','5.1大升级：三引擎去重减重1.72MB、推币机币钱统一终极标准、仅留橙/超级晶洞、Chrome免掀窗好友桥、今日5项驾驶舱与实机诊断'],
  ['5.0.0','5.0架构升级：单源战斗内核(-58.8%)、官方自动对拍、全局资源优化器、零隐私诊断包与糖厂方块排版大瘦身'],
  ['4.2.4','地下战斗与排班引擎无损减算31.4%：ugOptions招式Pareto剪枝、ugFinisher常驻l0缓存、全局对手池跨区跨起始层复用、单态零闭包fightStat3与ugRoute规范队键（逐比特0差异）'],
  ['4.2.3','地下推荐页进页免掀窗自动合入好友与四区派队零重算同源对齐、手动开槽friendLane472/solveLend440直通复用、单槽极速内存合排、关窗出发按钮竞态修复及synthGrid/ugSupports冷态减算33.4%'],
  ['4.2.2','推币机算回币净花/投光预算控制、地下推荐与四区自动配队同源对齐及更新失败原因细化'],
  ['4.2.1','3槽交换提醒、0.6.332对战塔与糖厂双打全对齐、野闪诊断、slim降耗64.5%及390px手机UI重排'],
  ['4.2.0','紧急修复手机版Firefox自动换队报「配队资料加载失败」（改走后台页原生moz-extension线程代理并取消同步释放Blob竞态、补Xray安全读取）；同步完成全界面3大组页签合并精简：今日8栏→6栏（团体战/传说首领/联盟合入「首领团战」）、培养直达「🏆 终极毕业」且7子页→3主栏（终极毕业/喂糖与宝石/进阶明细）、冒险5栏→2栏（挂机收益/巨人一拖五/最近收获合入「挂机练级」，游戏城并入总览挂机卡）'],
  ['4.1.1','地下自动换队极速版：用户脚本与Firefox免掀窗直读内存好友名册（Pass 1/2及派出前复核0次开窗）、Chrome隔离环境1窗共享探测并原地复用填队、已对齐槽位0开窗跳过、双Worker并行与预热合排、借宠置末格单次切栏且关闭前免清空搜索重绘，4队换队与复配提速2.2×–3.7×（开窗8–9次→1–4次）'],
  ['4.1.0','0.6.332黑鲁加石室内夜间/交换3异色槽与721物种衰减/精英V重战不借宠、招式审计防噪、全界面文案大瘦身与390px手机排版优化'],
  ['4.0.91','新增「培养 → 🏆 终极毕业」总表（18系糖厂/16方块/6地下最终最强队与125只全玩法核心进度），详情页/糖厂/方块统一唯一口味并保护已满原口味不重洗，卡片直出缺项（缺吃哪色方块/彩虹/经验糖/升阶）与终极核心标记，并优化方块与口味计算速度'],
  ['4.0.90','修复地下自动换队与0.6.332虚拟列表/隔离环境/后台存盘中断，同步0.6.332天气超级团战、达克莱伊与死号转糖'],
  ['4.0.89','统一规划面板与原生选队首领推荐引擎（同源4000次双流评估与章节超级团战多传说规则），修复地下及全活动自动配队与78+好友借宠合排、0.6.332虚拟列表选队、每3秒刷新与放入首推怪变队，恢复轻量模式5分钟空闲预计算'],
  ['4.0.88','0.6.33适配：传说与超级团战重调、专属招式加强、夜晚与借宠异色sb修正、群战五连判石、雾莲果2h团战、推币宝石重抽与传说250球保底'],
  ['4.0.87','地下石板串算与未知屏障、六玩法对账与分域错位保护、七日预告、0.6.32自检回退及前十取舍'],
  ['4.0.86','三页排版与悬浮条减负、全体开放形态培养初筛、主动重算及毒瓦斯55%对齐'],
  ['4.0.85','修复战斗中详情页一键喂糖经验未同步与动态补糖；原生冒险页与闪光狙击新增4摇投球门槛原理、星桃果到期跳号、等天气与死号预约提醒。'],
  ['4.0.84','升级统一六阶黄线（98/91/85/79/73/67级），一键提示神奇糖与预留。修闪光团战好友合排与首领借宠缺员误报。接入13项传说及一次性道具自动重置，优化推币边缘纠偏与实收提示。'],
  ['4.0.83','一键喂糖按目标经验从大到小，最后用小糖补差。低阶可临时用黄线，跨页关闭神奇糖就停。减少插件反复读取盒子的计算。'],
  ['4.0.82','地下换出旧借宠前跨队核实，联盟全胜先比整轮用时。首页列三项安排，移动端减少重复刷新和洞穴特效。'],
  ['4.0.81','地下多队按总收益分好友名额，派出前复核借宠。野闪空期比较换图、用果和等待时间，悬浮条倒数减少重绘'],
  ['4.0.80','每日六区团体战从自有位和好友头像都能合排换队，核对名额和保存顺序。培育屋显示满级带练、刺刺耳两色持有及连续 24 颗无闪后的机会'],
  ['4.0.79','游戏城和地下减少无效重算，首页可核对野闪、孵蛋、地下和 NPC 预报，修正借宠后预报与起始层提示'],
  ['4.0.78','刷新遇到 503 时安全重连，修复地下借宠、喂糖和游戏城文字，补充孵蛋提示、野闪建议和首领用时，减少挂机重算'],
  ['4.0.77','好友全卡合排与换队复核，野闪捕获筛选、普通开图、喂糖升阶和一键补车头'],
  ['4.0.76','地下按领取顺序预演化石与晶洞，按队核对召回和石板'],
  ['4.0.75','切回游戏时复用有效存档，离开选队与团战页面后停掉空转'],
  ['4.0.74','推币机加大侧边纠偏，缩小落点搜索，分段显示胡地两颗进化石'],
  ['4.0.73','好友与每日团战客席技能保护，统一卡带异色选队和在战复核'],
  ['4.0.72','糖厂自动填队后沿用复核结果，合练不再重复计算参考榜'],
  ['4.0.71','糖厂选队排除团战留队，放行后重新比较，过期复核立即停止'],
  ['4.0.70','糖厂详情保留计算进度和首次点选，跨章节续算并保护较长复核'],
  ['4.0.69','减少界面空转，低电量和野闪优先让路，修复挂机常亮恢复'],
  ['4.0.68','推币道具靠边时跟随偏移调整投点，减少重复计算'],
  ['4.0.67','原生借队保留原队也查存档，合计核对同一好友的可借名额'],
  ['4.0.66','首页合并重复入口，团战按实际抽区收起，展开待办刷新时保留焦点'],
  ['4.0.65','对战塔区分待领和补发，按顺序逐颗预演奖励蛋'],
  ['4.0.64','弹珠保留展开预报，分清免费、在途、兑换和购球回执'],
  ['4.0.63','修复连续保存误报、旧回执覆盖和双页同时操作'],
  ['4.0.62','老虎机逐把核对扣款和到账，按倍率估时，减少重复试算'],
  ['4.0.61','地下探险首页只计换日前预计能出发的队伍，区分整条路线、跨日占位和等待领回，更新时复用原队伍。'],
  ['4.0.60','NPC 上架按 3 小时分段预览未来 48 小时，切段保留筛选。首领天气和离线预测清除过期结果，悬浮条避开捕获按钮。'],
  ['4.0.59','糖厂快算补齐已持有成员的合法换位，复用同队结果，分开显示逐位和合练进度。南瓜怪人的持有统计排除借用个体。'],
  ['4.0.58','野生异色战报分开记录实出、单球估算和捕获回执，转糖缺记录不判失败。撤战清理旧目击，当期已齐优先找下一期可补的形态。'],
  ['4.0.57','修复地下自动选队只填一格、借好友时关窗和切标签点空。后台保存时保留路线和队伍位置，手动接管、换号或遇到野生异色即停。'],
  ['4.0.56','对战塔按本周已领进度算奖励，预告下周主题，纠正后备上场次序。方块与糖厂用完次数后仍可查看勾选目标和实际队伍。'],
  ['4.0.55','同步官方 v0.6.32 圣诞皮卡丘（90125，电/冰双属性，无异色）种族值、招式表与第 25 天圣诞礼物数据，补充中文更新说明。'],
  ['4.0.54','推币简化落点评分，胡地石掉失回台时继续停投，跨轮先核实回币。补地下多队提醒和五档晶洞对账，修正孵蛋形态提示和培养等待计时。'],
  ['4.0.53','原生选队按可借名单比较并自动配队，核对保存后停下。推币默认追踪道具，按库存比例选预算，显示胡地普通和异色进化石进度。'],
  ['4.0.52','手机自动模式错开空闲模拟，收起、隐藏和换页时减少无用计算。复用大箱子和图鉴，首领只生成当前需要的任务。首领当前六格与存档一致时也显示确认。'],
  ['4.0.51','补位不喂糖也显示到满级还需多久。区分账号与队位测速。减少糖厂进度写入和空闲队列重复检查。'],
  ['4.0.50','团战显示本队、可用和图鉴排名，比较单练或换人的胜率增幅。长按喂糖合并刷新。修复糖厂运行时老虎机启动后停在零把。'],
  ['4.0.49','糖果工厂满队换人、跨超级进化并核对六格保存。隔离旧版选队提示，手动接管即停。刺刺耳皮丘合排自然闪和用果可闪。'],
  ['4.0.48','糖果、方块优先显示今天练谁、剩余奖励和合练过档。修复推荐缓存未交给选队、好友副本误入、逐位漏选与中断恢复。'],
  ['4.0.47','进页换队只取可用阵容，地图和超级团战满队先比较，优势不足保留原队。糖厂结算和洛托姆天气预报减少重复计算。'],
  ['4.0.46','修复洛托姆形态漏筛和禁用重置。换队更快确认保存。糖厂可逐位比较并复核到 256 趟，阅读时保留结果，前台空闲 5 分钟再预算。'],
  ['4.0.45','点进方块、糖厂自动配队保存，不自动开战。修复慢帧卡住换队和遇野生异色仍换人。育种可查未来 24 颗蛋，减少空闲计算。'],
  ['4.0.44','交换提示区分成交均时和 NPC 接单，培养优先看奖励，糖厂标出实收差值，修正化石预演，减少推币重算。'],
  ['4.0.43','换多位乘客时减少排序，首领列表共用图鉴进度，悬浮条和队伍页少做重复刷新。'],
  ['4.0.42','合并重复统计，减少超级石页计算和界面重绘。保留红黄喂糖，移除旧绿线计算。'],
  ['4.0.41','喂糖可切红线和黄线，默认红线省糖。减少重复计算。备份绑定查重，双页推币互斥，地下详情新增升档率和剩余石板。'],
  ['4.0.40','游戏厅一键自动推币。地下更快换队，新增好友借宠对比。团战六档统一选队，方块和糖厂可逐轮查看培养收益。'],
  ['4.0.39','糖果工厂加快配队与合练，保留逐趟结算和原来的模拟次数。'],
  ['4.0.38','游戏厅商店显示兑换后余量或差额。本场推币有净收益时，按每枚实际净赚估算还要投几枚。'],
  ['4.0.37','推币机的奖励、开始和停止放到同一行。逐枚投一开始就切为 ×1，空格或回车手动发射时停止自动投币。'],
  ['4.0.36','推币机先等上一枚落下，再对准中线投下一枚。暂停、继续或重开一轮也不会连发。'],
  ['4.0.35','糖果工厂和宝可方块显示存档更新时间。只更新时间时，保留已选成员和模拟进度。'],
  ['4.0.34','糖果工厂首算、加算和合练更快，复用上一批算完的队伍。'],
  ['4.0.33','方块队伍能看改哪招、还剩几场、合计多拿多少。展开对比当前、全开和通用设置。'],
  ['4.0.32','方块、糖厂和详情页统一招式表，修正 35 种形态的招式和学习等级。'],
  ['4.0.31','点规划里的检查更新，查看当前版本和新版改动。下载入口会匹配正在用的浏览器或脚本。'],
  ['4.0.30','口味页看接下来三颗彩虹和还缺的方块。主攻已满时提示保留。'],
  ['4.0.29','队伍上方看五只的喂糖时间。扣掉预留后一起分，长按喂糖显示还要喂几颗。'],
  ['4.0.28','交换发布前就能看成交概率和等待时间。两种选择顺序都能看，发布后按实际订单倒计时。'],
  ['4.0.27','推币机逐枚择时，等投币口靠中间再投。保留实扣确认、暂停和停止，读不到位置时继续按单枚投。'],
  ['4.0.26','推币机预告下一次空投。点“奖励”区分台上道具和实际收入，及时核对每枚进度。'],
  ['4.0.25','推币机能按预算一枚一枚投。每次确认扣款才投下一枚，暂停、停止和切换页面都能中断。'],
  ['4.0.24','老虎机只显示一份预算和收益，倍率与模拟本金按需展开。弹珠台和推币机各看自己的进度。'],
  ['4.0.23','一键老虎机不再被排队中的捕捉挡住，挂机收入不扩大预算。结算后留在游戏厅，保留野生异色优先。'],
  ['4.0.22','孵化屋新增补图鉴亲本图标。轻点搜索，长按看名字和能孵出的宝可梦，搜索不改变寄放。'],
  ['4.0.21','修复手动保存传旧档、自动备份错过半小时和重复上传，分开显示游戏与云端时间。'],
  ['4.0.20','喂糖时收起换队胜率窗。回到同一场只恢复胜率，不再动队员。关掉推荐描边也能看首领战胜率。'],
  ['4.0.19','方块和糖厂默认只列有提升的前十。其他候选可以展开比较，仍可勾选多人一起算。'],
  ['4.0.18','地下和对战塔加入空闲预计算。进页复用当天路线和本周战报。'],
  ['4.0.17','团体战预告下方点开六档胜率，看队伍、奖励和练完能提高多少。'],
  ['4.0.16','闲置 15 分钟，提前算方块和糖厂。活动页收起挂机面板，换队时关闭键不再跳动。'],
  ['4.0.15','糖果工厂显示本队最常到几层、多少次到 90 层。点换人沿用培养表实算过的当前队伍。'],
  ['4.0.14','喂糖时隐藏选队胜率窗。返回同一场选队时恢复提示，不再换一次队。'],
  ['4.0.13','换队胜率窗随原生页面显示，转屏重新定位。喂糖后即时更新等级和剩余用量。'],
  ['4.0.12','方块和糖果工厂换队提速，点换人后自动排好，核对完成后由你确认。'],
  ['4.0.11','恢复点「换人」才配队。进入方块和糖厂不弹窗，换完保留队伍给你确认。'],
  ['4.0.10','糖果工厂和宝可方块进场自动选队，页面恢复和短暂占用后也会核对队员。'],
  ['4.0.9','交换页直接看六小时行情。我的挂单显示预计接单时间或到期前无人接单，跨整点自动计算。'],
  ['4.0.8','糖果工厂和宝可方块各留一张表。默认只看已经开放的形态，点一行看换人、投入和每场结果。底部只保留一条悬浮栏。'],
  ['4.0.7','修复点时钟弹出自动重置。进入糖果工厂或方块后自动选队，选好即停。'],
  ['4.0.6','方块和糖厂按练满后的奖励选人。显示投入、换下谁、每场过档和合练冲突。'],
  ['4.0.5','糖果工厂逐只算平均层数和糖果。宝可方块和糖厂在「今日」并排，能少算的战斗直接复用。'],
  ['4.0.4','方块与糖厂各留一份规划。糖厂每队先核对 12 趟，可续到 32 趟，切页和中断后接着算。'],
  ['4.0.3','今日可勾选方块和糖厂的合练组合。单列不培养的队伍、升档收益、材料缺口和分轮参考。'],
  ['3.0.15','糖厂选队可直接使用初筛队，复核显示进度，中断后可重试并复用已完成的队伍。'],
  ['3.0.14','糖厂自动复核首发替换、当前队和参考队，按逐趟实际发糖排名，复核完成前暂停自动换队。'],
  ['3.0.13','方块首领保留原方案再扩大搜索。糖厂比较当天收益后，可按同一批随机序列逐回合复核现有队伍。'],
  ['3.0.12','闪光狙击在原卡片切换出发时间，按新增、会错过筛选。糖厂按 30 个样本日比较整队，新增保留五只的收益对照。'],
  ['3.0.11','糖果工厂按糖果折算经验统一选队、阵容参考和培养比较，新增满练换人对照。闪光狙击可比较晚一、两小时出发的机会。普通传说自动预测，点筛选即开始，命中复核后关页。'],
  ['3.0.10','首领短时自动筛选与离线关页复核，默认关闭。'],
  ['1.6.25','修复切章重置与雨天刷石菜单。宝可梦详情和口味页在连续战斗时也能读取存档。'],
  ['1.6.24','双循环点名取消兼容手机章节入口，按住时保留按钮。'],
  ['1.6.23','对战塔从本轮血量和战斗进度续算，对比自动换人开关。冲塔培养核对去重、上场和增层。'],
  ['1.6.22','刺刺耳皮丘显示槽内闪色，列出后续三次形态和三次闪光机会，分别估算产蛋和孵化用时。'],
  ['1.6.21','等闪光时可一键摇老虎机，临近切图或重开时优先接管，保留原有预算与结算核对。'],
  ['1.6.20','刷石到达后按当前地图核对地点，本章直接开刷，隐藏已集齐石头。补上闪光替补的训练家核对。'],
  ['1.6.19','刷石换区直接前往所选章节。战斗计数更新不再拦住换区，抵达后核对目标并启动重置。'],
  ['1.6.18','长耳兔石补查可刷章节。手机支持从顶部进度按钮换图，黑鲁加石到达后继续重置。'],
  ['1.6.17','修复自动重置误报目标变化。同步中点一次即可，切图后重新核对原石头。'],
  ['1.6.16','团战结束先继续原来的 Mega 石自动重置，刷完回闪焰队。地下、对战塔、糖工和主线复用相同计算。'],
  ['1.6.15','刷石时间按本章遇敌概率和剩余判定估算，金色问号按重判间隔计时。复用图鉴和天气计算。'],
  ['1.6.14','地区异色加成与图鉴同步，推币机改为 50 枚空投。地下页展开晶洞、额外超级石和化石闪光。对战塔看奖励层异色候选和冲 200 层合练。糖工 18 属性按日期排列。'],
  ['1.6.13','糖工按日期保留试算结果，七日和单日共用计算。饲育屋先看最近闪光，展开再加载蛋序。'],
  ['1.6.12','原生糖工页过滤无效培养，先试免费换人，核算用糖和升阶宝石。'],
  ['1.6.11','原生饲育屋直接显示在槽蛋和后续 24 颗闪光预测，抓到刺刺耳后仍保留。'],
  ['1.6.10','糖工先算不花糖阵容，再比较普通、闪光、Mega 和其他形态。无提升不推荐。'],
  ['1.6.9','游戏内九页快捷入口，摇老虎机前自动核对余额，神奇糖果挂机单独启动。'],
  ['1.6.8','糖果工厂新增七日预告、优先培养前三名和逐只练满收益比较。'],
  ['1.6.7','饲育屋显示在槽蛋和后续 24 颗的本地异色推算。分时挂机复用可用名单和班次方案。'],
  ['1.6.6','老虎机页新增一键摇老虎机。糖工按所选属性预演未来两天，修正一般系多边兽。神奇糖果专用入口按新增库存出售，用新增现金摇老虎机打弹珠并复投。手动接管即停。'],
  ['1.6.5','乘客按潜力和培养分轮换。分时按实际班长和切换秒数选整分钟。刺刺耳区分产蛋与孵化，回查机会蛋序。'],
  ['1.6.4','空闲回卡洛斯，按可用名单递补车头。新增神奇糖果优先和空闲摇老虎机。地下最后两次自动推荐，修复未知图腾与存档确认保护。'],
  ['1.6.3','一键智能挂机按实际可用的五阶车头安排地图与时长，换好首位再切图。展开计划看每段排名与替补。'],
  ['1.6.2','挂机按一拖五练满效率选图，支持卡洛斯轮换、分时和推币实收。巨人洞窟并入挂机收益，收获与设置各归一处。'],
  ['1.6.1','直接打开地下编队即可单独配三只，按队号避开占用和锁定。地下培养可切换各队查看每趟收益、层数与五阶成本。'],
  ['1.6.0','刷钱刷糖按一阶到五阶 100 级比较，支持记录推币实收、两图分时、好友狩猎区 18 属性。修复切后台时刷石任务中断，省电模式等重置判定再行动。'],
  ['1.5.0','原页面培养建议保留一小时。工厂比较两只合练、替补与跨档，地下看换人与培养。塔内按整趟轮换，修正异色加成。刷钱刷糖增加一拖五与推币复投对照。'],
  ['1.4.0','工厂、对战塔和方块共用五阶培养榜，比较多拿的奖励和关键档达标次数。异色交换增加今日计划、稀有提醒和核对记录。'],
  ['1.3.0','省电时只传变化成员。主线复用招式计算，实选地下队计入途中升级。团战可按各档用时试算。练级对比多人时间，图鉴能追查来源，三份备份可分别试恢复。'],
  ['1.2.2','先开重置或轮班再点省电值守，任务继续，减少日志读取和刷石重算。地下对比新增本期团战试算，分别看留队、下矿、替补和单只培养。修复过期排程占用，单列最近 12 趟预测误差。'],
  ['1.2.1','地下候选不足时从可用成员中补位，复核旧表遗漏的对手。'],
  ['1.2.0','修正远古坑道、百变怪和首战失败预测，分版本看误差。地下可对比留队、起点与培养。统一黑鲁加石路线，挂机新增切图记录，工厂核对实收。'],
  ['1.1.0','地下默认按传说宝石总收益配队，直掉明细单列。首页显示行动顺序，团战主力可留队。修复刷石中断，同一批糖果和宝石统一分配。'],
  ['1.0.0','闪光默认跨区补图鉴，同次换目标，稀有形态优先。首页直达常用功能，手动刷石优先于挂机换图。'],
  ['0.8.24','重置菜单只留整章循环和当前可刷的缺石，区分普通、异色和团战。首次事件在条件满足时自动接入闪光队列。'],
  ['0.8.23','闪光队列常显，标注时段与天气。精简重置刷新、复核地下站位。修正章节普通石递增掉率，分开显示可用石与已用石。增加两份存档暂停保护、传说进度、蒂安希候选试算与工厂实收。'],
  ['0.8.22','闪光狙击来不及时，同一期从可达路线补新。先补家族首闪，再补缺失形态，同档稀有优先。'],
  ['0.8.21','通用方案加入攻击招筛选。备用和随意招式不再提示反复开关。'],
  ['0.8.20','游戏城按页计算，六档独立续算。地下掉落、孵蛋窗口和首领培养复用已有结果。'],
  ['0.8.19','固定通用技能方案，换首领、打塔不换招。专项对比仅供参考，不再改写提示。'],
  ['0.8.18','内置全图鉴通用技能方案。打开详情直接看待关、待开，指定对手方案优先。'],
  ['0.8.17','选队计算防重复排队、超时可重试，缓存队员被占用时复核可用队伍。'],
  ['0.8.16','自主轮班增加操作说明、排班预览、下一班与跳过原因。按需计算路线，区分默认与自定义启动。'],
  ['0.8.15','队员详情提示待关和待开数量，招式页用红、黄、绿圈逐项核对，可定位待改招式。'],
  ['0.8.14','团战、首领和盒子顶部新增技能方案。选队时直达。每只保存一份技能方案，复用已完成的战斗模拟。'],
  ['0.8.13','在首领详情中按需优化出战队或推荐队的变化技。展开成员技能查看禁用、恢复建议，到游戏队伍里手动调整。'],
  ['0.8.12','异色传说捕捉按本队已结算战斗统计，进行中单列。换队重新统计，累计投球独立显示。'],
  ['0.8.11','传说超级团战增加五阶克制候选，独立复测胜率。满队时先对比，推荐优势不稳定就保留原队。异色捕捉保留满队，可手动换队。新增归队时间、当前替补和五阶练级对照。手机首页先看超级石日程，精简各页说明和重复标签。'],
  ['0.8.10','正在开放的章节团战可一键配队开战，核对首领与六个队位后直接挑战。未开放可预配队。'],
  ['0.8.9','战斗新增联盟精英。按六地区、五档难度计算整轮阵容、逐场胜率，可一键放入对应地区联盟队。地下路线默认收起，展开才算。首领和团体战点开单个目标才配队。'],
  ['0.8.8','章节团战先计算当前可上场的推荐队，换队并核对六个位置后才开战。悬浮条可直达排班，拖动和点击分开。'],
  ['0.8.7','挂机管家按勾选顺序进入开放的章节团战，野外补石优先清单。修复游戏悬浮提示漏算章节团战和金色问号保底的问题。团战按胜场统计，普通石和异色石分别计算。'],
  ['0.8.6','调整全部 18 页手机布局。首页优先显示挂机状态与超级石日程，战斗优先显示可打目标，地下队伍归来时间、培养收益和图鉴搜索更容易找到。'],
  ['0.8.5','首页时间表只显示超级石。按北京时间查看正在开放和未来 24 小时的野外掉落与团体战。'],
  ['0.8.4','超级石按北京时间排班。手机减少重复说明，闪光临近时地下派队让行。'],
  ['0.8.3','地下逐队确认并等待界面恢复。挂机管家可按顺序补石、补图鉴、练级、刷金币，异色优先，刷新后继续轮班。'],
  ['0.8.2','传说超级团体战一起挑选传说和 Mega 席位。主队与可用替补都按当前阶段复测，胜率相同且全胜时优先更快的队伍。'],
  ['0.8.1','地下逐只复核同形态与异色加成。每日团战只配自己的两只，糖果工厂按奖励选队，方块首领适配今日口味。'],
  ['0.8.0','糖果工厂按当日出怪与双属性选队，六区团战预览与重抽建议，地下通道按规划配队和选层，确认后派出。新增挂机目标、收益排行、战斗悬浮条和主线首发复核。'],
  ['0.7.5.1','老虎机按现金预算比较六档组合，弹珠现金、道具与保留糖果分开估值。重算超级石与糖果工厂，新增产蛋和地下掉落试算。'],
  ['0.7.5','精简交换页。普通和我的报价交给游戏显示，异色页保留难抓高亮、候选预测和心愿补位。'],
  ['0.7.4','新增自动降载、卡顿记录、同步状态和规则变化摘要。点首页状态栏即可切换显示模式。'],
  ['0.7.3','交换按已开放地区和新版分档预测，列表只标难抓异色。首页和悬浮条用图标显示每日待办，进入工厂选队自动配队。'],
  ['0.7.2','游戏内交换页只高亮狙击难找的缺失异色。新增一小时候选报价、心愿补位、重复异色筛选和交换预选。最后成交由你确认。'],
  ['0.7.1','首页一键开启 8 小时。补排稀有异色、狙击后返图、保留首位并按喂糖等级换人，狙击用果最多尝试 3 次。'],
  ['0.7.0','主线逐场推演，三档胜率和首发复核。异色跨地区排 20 期。新增前台挂机管家、同图补石、喂糖预留、孵蛋补缺和手机配色缩放。'],
  ['0.6.8','特殊目标和三种结草儿解锁后自动补闪，首只异色入账即停。天气变化先查同一期可抓的队列目标。首页隐藏已拿的超级石和已完成的潮汐收集。'],
  ['0.6.7','主线增加胜率仪表、出战顺序与换入标记。临界阵容加强复核，达到等级上限后再试换位和换人。'],
  ['0.6.6','主线过 80% 后继续比较目标均级，保留可直接挑战的队伍。换队时复核成员和顺序。'],
  ['0.6.5','主线先显示候选队伍，复核通过再开放换队。手机支持五个百分点微调。首领选人等待格子加载，换队时核对冲突和顺序。'],
  ['0.6.4','右上角可选自动适配、紧凑或大字。主线先复核可上场队伍，单独补级按需计算。仪表盘显示实测遇怪速度与预约进度。地下派遣页可直接切换资源。图鉴增加收集清单，培养建议移至盒子。'],
  ['0.6.3','闪光页先看目标和时间，点名字展开概率和进章条件。重复切换期数时复用预测，保留每一次随机判定。'],
  ['0.6.2','按期和按目标选怪共用闪光队列。空闲期可直接加入，需解锁、等天气或用树果的任务可先预约。首页、培育屋和提醒按当前进度整理，多卡片页面可在底部调整顺序。'],
  ['0.6.1','闪光狙击按预计到达时的昼夜、天气、甜甜蜜和树果有效期预测。期数表可直接筛特殊目标和多形态，已排队的目标单独核对。'],
  ['0.6.0','点开宝可梦查看升阶缺口、彩虹方块预测和禁招建议。减少配队、糖果工厂、宝可方块、地下和主线的重复模拟。修复练级建议沿用旧天气或禁招、地下缺少培养建议、石头缺队员提示不醒目等问题。'],
  ['0.5.53','修复首领配队刚开始就预估数百分钟。按地区和类别安排计算，完成同类任务后再估时。'],
  ['0.5.52','修复整点前三分钟提前放弃锁闪和自动重置交接异常。战报新增接管经过、实际遭遇和可选诊断同步。'],
  ['0.5.51','修复 HUD 点循环名称没有反应。关闭后核对开关，受狙击或弹窗影响时提示原因。修复自动往返切图中断。'],
  ['0.5.50','地下默认优先传说宝石。按剩余场次比较分队与起始层，分开显示直掉和开晶洞升级的贡献。游戏选队跟随目标。'],
  ['0.5.49','正在进行新增甜甜蜜、丰缘丑丑鱼和好友狩猎区。点目标可查看狙击设置，按账号隐藏已点亮的异色。修复同一时段多颗石头漏报。'],
  ['0.5.48','总览「接下来」先显示正在开放的超级石和稀有窗口，附剩余时间。到点自动更新，点石头可查路线。'],
  ['0.5.47','闪光战后核对捕获记录。双循环提醒点名字可单独关闭。锁闪时保留刷石进度和预计时间，修复队员误判。'],
  ['0.5.46','预约闪光优先。自动重置提前 6 只让路，普通刷石战不再拖延切图。错过时会说明继续走和从头重开各差多少。'],
  ['0.5.45','疑难闪光新增甜甜蜜、丑丑鱼和后院目标。图鉴可查特殊刷新。超级石提示缺少的队员，地下通道打开编队后可自动选好三只。'],
  ['0.5.42','锁闪时保留超级石进度。点进度直达对应石头，战报、孵蛋与地下派遣可从浮窗直达。'],
  ['0.5.41','特殊闪光专题扩充到 35 个目标，按进化家族排序，培育屋新增异色补图和分支路线。超级石地点可直接前往。'],
  ['0.5.40','点队列头像或期数直接修改。按地区核对期数，换目标只替换同一个野生序号。'],
  ['0.5.39','悬浮狙击面板并列显示当前和下一只的异色头像、剩余时间与预计到达时刻。'],
  ['0.5.38','锁闪显示预计接管时间和遇闪时间。各期队列按近期野生进度估算，并新增特殊事件线索。'],
  ['0.5.37','闪光狙击新增战报，按训练家保留最近 50 条。区分已捕获、待确认和错过。时钟短暂显示最近结果。'],
  ['0.5.36','最小悬浮条改成精灵球时钟，优先显示距闪只数、接管、领蛋和归队。轻点时钟展开。'],
  ['0.5.35','跨区培养核算共享库存，比较增层、时间和缺口。地下单列召回和换队，闪光表可筛本期目标。'],
  ['0.5.34','巨人洞窟对照群遇、反击与经验变化。跨区培养列出宝石和练级时间。地下对照每小时晶洞收益。'],
  ['0.5.33','值守支持跨页防重、离线与后台记录。地下新增补闪层数对比。首领与糖果工厂可对比自动换人。图鉴补齐形态，支持同路筛选和备份分享。'],
  ['0.5.32','巨人洞窟新增一拖五经验榜，可对照榴石果前后的经验和通关次数。修正个人模拟的地区解锁和树果状态。'],
  ['0.5.31','培育屋同时预估喂糖和 100 级时间。评分可横滑筛选 18 属性。首页新增未来 6、12、24 小时日历。闪光表比较进化、道具与狙击机会。改进自动换队和浮窗避让。'],
  ['0.5.30','闪光狙击按主线筛图，新增分形态的闪光难度表。'],
  ['0.5.29','团体战和地下新增技能开关对比，条件不变可复用。章节超级团体战显示平均回合和常用招式，高胜率时再试换人，同胜率优先更快的组合。'],
  ['0.5.28','首页直达地下推进、战力培养和两色图鉴。地下可计入换队时间，回看倒下楼层和晶洞。主线增加候补复核。挂机省电改名为省电值守，新增值守报告。'],
  ['0.5.27','地下新增每小时收益、楼层和耗时偏差，养成可比较喂满口味后的层数。首领显示模拟场次，图鉴可查稀有路线，备份可一键校验。'],
  ['0.5.26','总览新增需求清单，可查看待开发和待实测的项目。点项目名称可前往对应页面。'],
  ['0.5.25','总览新增游戏资讯，点标题看近 10 天的中文更新。规划器自己的改动收在这里。'],
  ['0.5.24','疑难狙击可先解锁洛托姆、花岩怪，再自动狙击。自动重置新增双问号选项，固定超级石会等够战斗次数。'],
  ['0.5.23','进度页可选本章超级石和稀有目标。补齐严酷山的加热洛托姆，队伍时间表加上等级和喂糖说明。'],
  ['0.5.22','队伍页显示到喂糖和满级的时间。自动重置和挂机省电移入悬浮条，游戏更新后尝试自动继续。'],
  ['0.5.21','主线按培养潜力和 80% 目标胜率配队。地下路线标出还缺的异色。'],
  ['0.5.20','自动换队会复核异色成员，存档刷新后可继续配队。'],
  ['0.5.19','加入本地轮换备份、文件夹同步和按需战斗模拟。'],
  ['0.5.18','主线按地区推荐队伍，优化悬浮条操作。']
];
// Review this list alongside plannerNotes at release time. The statuses
// describe the shipped build, never imply a particular user's save is backed up.
const roadmap=[
  ['本版可用',[
    ['地下派遣','ug','对本轮已知区域复核候选换人，比较起始层和每小时收益，保留实测误差。'],
    ['跨区培养','lv','分别比较只做 1、3、5 项时的收益，保留每区前置步骤。'],
    ['先补哪只','lv','地下分区模拟可逐只对比补闪后多过几层。分区对照，不重复累加。'],
    ['首领复算','bosses','同一阵容分别开关自动换人，各复算 96 场。保留技能开关单项复核。'],
    ['糖果工厂','candy','两种换人设置各跑 16 趟，显示平均通过层数。'],
    ['两色图鉴','dex','全国编号与特殊形态分开核对。地下目标按确切形态查缺。'],
    ['同路收集','wild','合并同一闪点同地点的候选，点地点筛选，手动锁定。'],
    ['跨页防重','rem','可见页面竞争操作权，后台页让出。等候页不执行自动任务。'],
    ['值守报告','home','区分浏览器离线、页面后台和无记录空档。重复存档跳过图鉴扫描。'],
    ['培养预算','lv','比较增层、练级时间及共享宝石和口味糖缺口。'],
    ['三份备份','rem','支持逐份校验、同步目录和系统分享（取决于浏览器支持）。']
  ]],
  ['本版新增与验证范围',[
    ['限时团战','ug','实测分档用时，样本不足处用假设。错过 8 周和集齐时间仅为情景推演。'],
    ['闪光预约','wild','切图前重验昼夜与天气。已出现的首次事件优先保留。'],
    ['地下校准','ug','实选队伍按途中升级复算，分开记录预测误差。'],
    ['挂机性能','rem','主线按同队复用招式，省电时合并面板同步，等待手机长测。'],
    ['行动建议','home','各页展开今日优先可看同一份顺序，游戏操作仍按已开启任务执行。'],
    ['云端直连','rem','Chrome 可选 Google Drive 授权与回读。需要配置客户端，尚未实传。'],
    ['特殊来源','dex','按形态合并特殊表、首次事件和狙击路线，未知概率留空。'],
    ['并行练级','lv','培养的路线页按喂糖和 100 级分别比较全队用时。']
  ]],
  ['待实测',[
    ['省电值守','rem','验证重置、轮班和锁闪交接。对比同一手机 24 小时耗电、内存和负载，重复计算目标减少 90%。'],
    ['双设备','rem','断线、切回与更新后不重复执行。冲突出现时须暂停，保留两份存档。'],
    ['交换','dex','核对退回和跨日时的报价额度，只给提示。'],
    ['地下预测','ug','逐趟对照预计与实际楼层、耗时，重点复核中途倒下的队伍。'],
    ['主线配队','story','逐代核对可用名单和 80% 胜率目标，比较平均等级与总练级量。'],
    ['自动换队','bosses','复查普通与异色同种混用、切换队员及卡在 4/6 的情况。'],
    ['闪光狙击','wild','核对天气切换、首次解锁、停步和自动重置的交接。'],
    ['超级石','farm','核对时间、天气提示和拾取间隔，确认有目标时先拾取。'],
    ['培养时间','breed','复核多孵蛋器、家族加成和喂糖后的剩余时间。'],
    ['糖果工厂','candy','对照自动换人后的产量和耗时。'],
    ['对战塔','tower','从第 1 层核对模拟层数与整趟用时。'],
    ['手机悬浮条','rem','复核分屏缩放、贴边和最小化后点开。'],
    ['备份恢复','rem','已支持独立恢复演练。仍需在目标手机验证，保留原存档。']
  ]]
];
let prevSnap558=null,lastSelfCheck558='';
function currentGuard558(){
  const r=hostKey7===owner7()?status74:null;
  return PCP.guardMismatch558?PCP.guardMismatch558(SNAP,prevSnap558,r?.compat558||null):null;
}
function selfCheckLine558(){
  const r=hostKey7===owner7()?status74:null;
  const sc=PCP.selfCheck558?PCP.selfCheck558(D,SNAP,r):null;
  if(!sc)return '';
  return `<div class="sub" data-selfcheck-status558="1">${esc0(sc.line)} · ${esc0(sc.fallback)}${lastSelfCheck558?' · '+esc0(lastSelfCheck558):''} <button type="button" class="chip" data-selfcheck558="1">立即自检</button></div>`;
}
function roadmapCard(){
  const total=roadmap.reduce((n,[,items])=>n+items.length,0);
  return `<details class="pcp-roadmap" data-fold="roadmap"><summary>📋 功能进度 · ${total} 组</summary><p class="sub">共 94 条反馈，按玩法整理。离线测试、安卓实测和游戏确认结果分开列出。</p>${roadmap.map(([group,items])=>
    `<h4>${group} · ${items.length}</h4>${items.map(([title,tab,desc])=>
      `<div>${tab&&SNAP?`<button type="button" data-t="${tab}">${title} ›</button>`:`<b>${title}</b>`}<span>${desc}</span></div>`).join('')}`).join('')}</details>`;
}
function releaseCard(){
  const [current,...old]=plannerNotes;
  return `<section class="card pcp-notes"><b>📮 规划器更新 · v${current[0]}</b><p>${esc0(current[1])}</p>${selfCheckLine558()}<div class="pcp-log-links">${roadmapCard()}<details data-fold="planner-notes"><summary>历史版本</summary>
    ${old.map(([v,t])=>`<p><b>v${v}</b> ${esc0(t)}</p>`).join('')}</details></div></section>`;
}
const seedNews=[{"version":"0.6.251","date":"2026-12-16","title":"推币机奖励加快，冬日蛋扩充，修复离线计时和图鉴","lines":["推币机｜展示柜里的道具现在更频繁地掉到台面上。","推币机｜能让你收回硬币和赢得奖品的两个绿色格子都加宽了。","冒险｜火箭队、海洋队、熔岩队、银河队、等离子团、闪焰队的手下，以及卡洛斯的坏男孩和坏女孩，改用他们在原作游戏中使用的宝可梦，不再从当地宝可梦中选队。对手等级和野生宝可梦不变。","对战塔和糖果工厂｜训练家的外观现在与队伍相符，钓鱼人不会再带一队火属性宝可梦。","对战塔和糖果工厂｜两处都加入了卡洛斯的训练家，糖果工厂还加入了合众的训练家。","圣诞礼物｜与卡洛斯完成连接后，冬日异色蛋有机会孵出冰雪龙家族或冰宝家族的宝可梦。","活动｜修复了巴黎时间午夜刚过几分钟内打开「活动」标签页会导致游戏卡死的问题。","离线时间｜手机让仍显示在屏幕上的游戏页面停止运行，或刚打开游戏就因更新而重新加载时，原本可能漏算离线时间。现在这段时间也会计入。","图鉴｜以前只有未知图腾 A 才计入城都图鉴完成度。现在任意字母形态都能登记未知图腾这一种。","交换｜修复菜单提示有报价、点进去却是空列表的问题。旧报价不再计入提示数量，打开时会直接显示有新报价的标签页。","交换｜大幅减少交换页面的计算量，尤其是电脑里存放了很多宝可梦时。","边框｜打开页面时不再卡住几秒，现在可以立即显示。","超级石｜「异色」视图会用正确的异色配色显示传说级超级进化宝可梦，并展示你的捕获情况。","精英区域和超级团体战｜卡片现在显示实际出战队伍，最多一只传说宝可梦。此前卡片可能显示两只，但第二只并没有参战。","推币机｜修正了帮助里指向中间格的错误说明。能获奖的是左右两个绿色格子。","🛡 反作弊与插件规则｜北京时间 12 月 16 日 08:44 核对官网更新日志，0.6.251 已上线，具体时刻未公布。对比 0.6.25，交换界面和离线挂机计时已变，自动选队、自动换图、闪光预测、交换与心愿、离线挂机、存档同步均未见新反作弊条款。官网 0.6.0 已将工具代玩、预读抽取结果、修改游戏或存档列为作弊。确认作弊首次清档，第二次或被清除的存档重新出现则永久封禁。仅有疑点时相关宝可梦不能交换。建议暂停代操作和预读预测，只保留不预读的提示，待官方明确许可再恢复。本版未公布新申诉途径。","🔍 细节变化｜对照官网两版代码，推币机每投一次花 10 代币。展示柜原来每投 100 次掉一件道具，现在每 50 次掉一件。从零开始投 100 次，台面会多掉一件。每个绿格的宽度从 66 增至 80，两格合计占槽口总宽的比例从 48.5% 增至 58.8%。实际能拿到多少还取决于落点和碰撞。","⏱ 挂机影响｜胡地进化石仍需累计 3,300 次符合条件的投币。触发展示柜掉落的那一投不计入这项进度。假设两个计数都从零开始，且其他投币均符合条件，攒满进度需要的投币次数从 3,333 增至 3,367，多投 34 次，不计回收时多花 340 代币。进化石落到台面后仍要推入绿格。","🧩 插件影响｜规划器 1.4.0「游戏城」的推币机空投预告仍按 100 次计算。比如本轮已投 30 次，游戏再投 20 次就掉道具，插件会显示还差 70 次。倒计时公式需要改为 50 次，更新前请看游戏进度条。","🔍 细节变化｜冬日蛋新增家族以公告为准。官网两版的抽取规则相同，优先选本次圣诞礼物没送过的种类，再优先选尚未持有异色的家族，同等优先级随机抽取。候选名单由当天活动数据提供，两家族的实际概率未核实。","🔍 细节变化｜官网代码把未知图腾的其余形态归入同一物种，列表也包含感叹号和问号。只抓到其中一种就能计入物种进度，收齐所有形态仍需逐个收集。","⏱ 挂机影响｜12 月巴黎零点对应北京时间早上 7 点。此次修复了这个时段打开活动页卡死的问题。官方没有承诺补发更新前已经漏算的离线收益。","🧩 插件影响｜规划器 1.4.0 的精英和超级团体战配队已设传说上限为 1。主线模拟若仍按当地出没名单生成上述训练家的队伍，胜率可能失准，相关对手数据待核对。官方明确野生宝可梦不变，无需因这项换队调整重排野生闪光队列。"]},{"version":"0.6.25","date":"2026-12-15","title":"再次修复单台设备误报两个存档的问题","lines":["在线存档｜更新到 0.6.249 后，只用一台设备仍可能弹出「找到两个存档」。官方表示，本次已修复导致误报的问题。两台设备确实各有一份不同进度时，仍会弹窗让你选择。","🛡 反作弊与插件规则｜北京时间 12 月 16 日 00:43 核对官网更新日志，0.6.25 已上线，具体上线时刻未公布。对比 0.6.249，已确认修复存档同步误报。自动选队、自动换图、闪光预测、交换与心愿、离线挂机及处罚和申诉规则均未见公开变动。按官网 0.6.0 公告，建议继续暂停工具代玩和预读抽取结果，仅保留不预读的提示，待官方明确允许再恢复。","🔍 细节变化｜对照官网两版代码，0.6.249 用存档内容摘要辨认本机上传的进度。0.6.25 为每次上传新增标识，并结合存档更新时间、上次游戏进度记录时间和累计游玩时长核对。仍只记录同一同步起点下最近最多 4 次上传，不能当作 4 份可恢复的备份。","⏱ 挂机影响｜单机断网重连或手机后台标签页重开后，误弹窗导致的中断应会减少。若仍弹窗，主屏幕应用和浏览器可能各存了一份进度。先对照时间、徽章、图鉴和最近捕获的宝可梦，再选择保留哪份。","🧩 插件影响｜核对规划器 1.1.0 源码，检测到存档选择窗口后，自动换图和自动重置等操作会暂停，更新恢复功能不会代选存档。如果选了另一份进度，请按新进度核对野生序号和闪光队列。仅此次同步修复没有要求重算全部队列。"]},{"version":"0.6.249","date":"2026-12-15","title":"修复单台设备误报两个存档的问题","lines":["在线存档修复｜只用一台设备时，手机在后台关闭游戏标签页或网络中断等情况，曾让「找到两个存档」窗口弹出，要你在同一份进度和它的副本之间二选一。现在这种情况不会再弹窗。两台设备确实各有不同进度时，仍会让你选择。","🛡 反作弊与插件规则｜北京时间 12 月 15 日 22:43 核对官网更新日志，0.6.249 已上线，具体上线时刻未公布。相比 0.6.248，已确认变动仅涉及存档同步误报。自动选队、自动换图、闪光预测、交换与心愿、离线挂机及处罚和申诉规则未见公开变动。此次修复不代表允许代玩或预读结果，建议继续暂停这些功能，待官方明确许可。","🔍 细节变化｜对照官网两版代码，新版会为同一账号、同一同步起点记下最近最多 4 次不同上传内容的摘要。重新连接时，若云端内容能与本机这批上传记录匹配，就按同一份进度继续同步。这些摘要不能用来恢复 4 份存档。","⏱ 挂机影响｜断网重连后，因同一份进度被误认成两份而卡住的情况应会减少。如果仍出现选择窗口，请核对时间、徽章、图鉴和宝可梦差异。主屏幕应用与浏览器可能各有一份进度，选「保留进度较少的那个」前要看清会失去哪些内容。","🧩 插件影响｜核对规划器 0.8.22，插件点击更新窗口的「重新加载」后，只在接下来 5 分钟内尝试点「继续」。遇到存档选择窗口时会等待，不会替你选。处理完弹窗若已超过 5 分钟，请手动点「继续」。"]},{"version":"0.6.248","date":"2026-12-15","title":"异色报价看图鉴进度，普通超级石掉率提升放缓","lines":["和世界各地的训练家交换时，你能接受的异色报价会随异色图鉴完成度变化。图鉴越完整，能接的报价就越多。","章节超级团体战连续赢了 30 场仍没掉超级石后，从第 31 胜起，每胜一场掉率提高 0.5 个百分点，与金色关卡的增幅一致。","「在线」训练家人数原先显示得比实际多，现在已修正。","向世界各地的训练家指定想要的彩粉蝶花纹时，现在会收到指定花纹。","自从交换改为与世界各地的训练家进行后，报价板的「好友」筛选一直没有结果。这次移除了该筛选项。","🛡 反作弊与插件规则｜北京时间 12 月 15 日 18:43 核对官网更新日志，0.6.248 已上线，具体上线时刻未公布。与 0.6.247 相比，交换报价和花纹交付已变，心愿、自动选队、自动换图、闪光预测、离线挂机和存档同步未见新规。未见新增处罚或申诉办法。官网 0.6.0 将工具代玩和预读抽取结果列为作弊，建议暂停相关操作，仅保留不预读的提示，待官方明确允许再恢复。","🔍 细节变化｜官网两版代码对比，新增的异色报价匹配机会按稀有度分档计算。每档用可交换池中已登记异色的种类数除以该档总种类数，再乘 15%。同种的多个花纹或形态不会重复增加分子。","🔍 细节变化｜例如某档收集了一半，生成该档异色报价时有 7.5% 的机会尝试匹配可提供的异色，集齐则为 15%。这不是最终可成交率，还要看手里有没有合适的个体和当天剩余额度。两版的每日上限和心愿额外触发率未变。","🔍 细节变化｜之前指定彩粉蝶时，成交仍可能重新选花纹。现在指定交换直接交付所选花纹。神秘异色没有指定花纹，不能靠这次修复保证拿到缺的那一种。","🔍 细节变化｜官网代码显示，这次只调低了章节普通超级石的增幅，固定掉率的关卡除外。基础掉率仍为 3%。连续未掉时，普通第 31 胜从 4% 降至 3.5%，第 40 胜从 13% 降至 8%。异色仍单独计数，前 5 胜为 3%，之后每胜增加 1 个百分点。","⏱ 挂机影响｜如果同一颗普通超级石已经连续 30 胜没掉，按每次独立判定估算，接下来平均还要赢约 12.9 场普通首领战，旧版约 9.8 场，多约 3 场。异色首领战和败场不算在内。","🧩 插件影响｜规划器 0.8.21 的超级石详情仍按普通每胜增加 1 个百分点计算，超过 30 胜后可能高估掉率、低估剩余场次。请先看游戏内掉率。修正公式后应按当前连续未掉次数重算普通石计划，无需因此重排野生闪光队列。","🧩 插件影响｜交换页「异色助手」的预报尚未按各档异色图鉴完成度匹配。预计可换时间和对方要的宝可梦可能不准，建议先点「停止预选」，在游戏报价板核对双方宝可梦、花纹和手续费。更新匹配公式后再刷新旧报价。"]},{"version":"0.6.247","date":"2026-12-15","title":"传说超级团体战重载后继续捕获，异色挂单立即占用名额","lines":["传说超级团体战中，游戏更新或手机在后台关闭标签页等原因会导致页面重新加载。此前重载后，无论在线还是离线，捕获过程都可能把你送回章节，尤其容易发生在刚投完球时。现在重载后可以继续捕获，直到团体战结束。","与世界训练家交换时，自己发布的异色报价一挂出就占用当天的异色交换名额。修复前已挂出、超出限额的报价会退回宝可梦，不会成交。","🛡 反作弊与插件规则｜北京时间 12 月 15 日 13:43 核对官网更新日志，0.6.247 已上线，未公布具体上线时刻。对比 0.6.246，交换与心愿中的异色挂单计数、离线挂机中的捕获续接已变更。自动选队、自动换图、闪光预测、心愿单和存档同步未见公开变动。未见新增处罚或申诉规则，旧版代玩和预读限制未见解除，建议继续暂停这类操作，待官方明确许可。","🔍 细节变化｜对照两版官网代码，原先只扣当天已成交次数，现在还要扣同稀有度的异色挂单。发布新报价和接受别人的报价都查这个余额。成交时转为已用次数，不会扣两次。到期未成交退回后，预留名额会释放。","🔍 细节变化｜每日异色交换基础上限仍为常见 2 次、少见 2 次、稀有 1 次。城都、神奥、卡洛斯的联盟冠军徽章各给常见档加 1 次。比如今天还没交换过稀有异色，挂出 1 只就用满该档，其他两档不受影响。","⏱ 挂机影响｜0.6.246 已支持离线普通捕获，这次修复的是重载后中断。两版普通捕获每球仍为 1%。手机切回游戏后，先看是否仍在捕获或已经抓到，避免误以为中断而手动切回章节。","🧩 插件影响｜规划器 0.8.9 的「接下来」和交换到期提醒仍从旧字段 tradeOut 读取截止时间，可能漏掉 worldOuts 里的多笔挂单。提醒需逐单读取，剩余次数需按稀有度扣除挂单。暂时请在游戏「我的交换」核对未成交报价和退回情况。","🧩 插件影响｜本次挂单修复没有改变心愿报价的额外触发概率。两版官网代码均为每个符合条件的普通心愿每分钟 3.2%、异色 0.64%，只代表尝试生成报价。无需因这次额度调整重算心愿报价时间。"]},{"version":"0.6.246","date":"2026-12-15","title":"心愿分开计数，修复离线捕获和培育屋经验","lines":["心愿单可分别指定 5 种普通宝可梦和 5 种异色宝可梦。12 月 14 日前置顶的彩粉蝶花纹心愿会重新出现在「我的心愿单」，现在可以移除了。","12 月 12 日调整过配色的异色宝可梦恢复正确颜色，包括霸道熊猫、独剑鞘、好啦鱿、乌贼王、飘浮泡泡及其天气形态、南瓜精及其各尺寸形态。","传说超级团体战的普通捕获现在和异色捕获一样，离线期间也会继续。","原始盖欧卡的升阶宝石曾被错误返还，最多发出 15 颗水属性至尊宝石。此次只退还Ⅰ阶的 1 颗，收回多发部分。留在培育屋的原始盖欧卡也会被移除，并返还其升阶宝石。","超级进化后的宝可梦又能从培育屋里的同家族成员获得经验。","🛡 反作弊与插件规则｜北京时间 12 月 15 日 08:57 核对官网更新日志，0.6.246 已上线，未注明上线时刻。与 0.6.245 相比，自动选队、自动换图、闪光预测、交换与心愿、离线挂机、存档同步均未见新规。本次开放的是游戏自带的离线捕获，不代表允许插件代玩。","🛡 反作弊与插件规则｜官网 0.6.0「反作弊与处罚」明列修改游戏或存档（含道具、金钱、代币、宝石、进度）、用工具代玩或提前读取抽取结果均属作弊。建议暂停自动选队、换图、交换和预读闪光结果，只保留不预读结果的提示，待官方明确允许对应功能再恢复。","🛡 反作弊与插件规则｜按 0.6.0 公告，首次确认作弊清空进度、保留账号，再犯或已清空的进度重新出现会永久封禁。仅有疑点或交换收到异常宝可梦，保留该宝可梦但禁止转出，主动拿它交换算作弊。","🛡 反作弊与插件规则｜0.6.0 还规定，证据确凿的真钱卖家直接封禁，其他玩家从该卖家换到的宝可梦会被移除。在社交平台或官方社群炫耀作弊会同时遭游戏和社群封禁。","🛡 反作弊与插件规则｜0.6.0 公布的申诉渠道为官方 Discord 的 ⚖️-appeals，每个账号只能提交一次。被清空的进度会保留备份，误判可恢复。交换改为单机后，旧处罚及申诉流程的现行适用范围待确认。","🔍 细节变化｜对照官网 0.6.241 和 0.6.246，心愿从普通与异色合计 5 个改为各 5 个，最多共 10 个。增加的是心愿位，不等于增加每日异色交换次数。","⏱ 挂机影响｜官网代码已把传说超级团体战的首次捕获纳入离线结算。离线前先确认已进入捕获阶段，回到游戏后以实际投球和捕获进度为准。","🧩 插件影响｜原始盖欧卡移除可能影响活动队伍。请重新读取队伍和宝石余额，再做配队和升阶规划。超级进化成员的经验来源已恢复，队伍页的喂糖和满级时间应按新经验增速重估，旧估时是否自动刷新待验证。"]},{"version":"0.6.245","date":"2026-12-15","title":"传说超级团体战先捕获再打精英，修复跨日加载","lines":["传说超级团体战改为先捕获普通宝可梦。和异色捕获一样，每胜一场投 1 球，每球捕获率 1%。抓到后依次开放精英Ⅰ至Ⅴ，再开放异色捕获。精英Ⅰ现在奖励 1 颗至尊宝石。","此前通过Ⅰ阶时不用投球就能获得原始盖欧卡。官方移除了当时所有的普通和异色原始盖欧卡，重置其团体战进度，保留已获得的宝石和边框。","刚过午夜时，团体战、超级团体战、糖果工厂、宝可方块首领和圣诞礼物会提示「今天的内容几分钟后就到。」内容就绪后自动加载，不再报错。","传说超级团体战未开放的日子，活动横幅改用新背景。","🛡 反作弊与插件规则｜北京时间 12 月 15 日 08:57 核对官网更新日志，0.6.245 已上线，未注明上线时刻。与 0.6.244 相比，自动选队、自动换图、闪光预测、交换与心愿、离线挂机、存档同步均未见新规。原始盖欧卡回收属于官方修复，公告未将其列为作弊处罚。旧版代玩与预读禁令未见解除。","🔍 细节变化｜0.6.245 所说的保留宝石，后续由 0.6.246 补充修正了多退的升阶宝石。边框仍按原公告保留。","⏱ 挂机影响｜假设各球独立且没有其他加成或保底，前 69 胜至少抓到一次的概率约 50%，100 胜约 63.4%。普通和异色分两段捕获，中间还要打完精英Ⅴ。","🧩 插件影响｜规划器已单独判断普通捕获进度，并兼容旧版Ⅰ阶捕获记录。重置后请按游戏当前阶段重新配队，别沿用旧的精英或异色进度。离线普通捕获另见 0.6.246。"]},{"version":"0.6.244","date":"2026-12-15","title":"交换、天气和手机头像框修复","lines":["世界训练家交换中，先选送出的异色宝可梦，或请求神秘异色，不再导致窗口关闭。","章节天气仅在该宝可梦实际所在地点满足条件时显示「现在」。例如湖区的暴风雪不再让 217 号道路的结冰洛托姆被误标为当前可遇。","修复手机屏幕顶部裁切头像框的问题。"]},{"version":"0.6.243","date":"2026-12-14","title":"心愿单、糖果工厂优化选队与金色脚印","lines":["心愿单内的宝可梦会得到稍多报价，减少短时间大量出现同一种报价的情况。","糖果工厂选队新增「优化」，按当日属性挑选你最强的克制队员。","金色脚印经过多次仍未出超级石时，后续掉率和超级团体战一样逐步提高。","交换的「想要的宝可梦」不再列出野外无法获得的彩粉蝶花纹。","今日还有攻击次数时，宝可方块首领不再提示明天才有新首领。","游戏城解锁提示中的地区名称改为当前语言。"]},{"version":"0.6.242","date":"2026-12-14","title":"糖果工厂奖励调整与超级石掉率修复","lines":["糖果工厂第 10、20、30 层各得 5 颗神奇糖果，之后每 20 层再得 5 颗（50、70、90 层等）。","修复章节超级团体战连续获胜没掉石时概率涨得过快的问题。异色石受影响尤其明显，现已按预期速度增长。"]},{"version":"0.6.241","date":"2026-12-14","title":"交换报价保留更久，手机菜单恢复文字","lines":["世界训练家的报价数量更稳定，每条报价保留时间更长。","世界训练家的求购和神秘异色报价也做同样调整。","异色交换每日上限不变。","手机端收藏和活动菜单重新显示各标签名称。","🔍 细节变化｜代码显示，世界训练家的报价保留约 1～90 分钟，按当前公式估算平均约 29.5 分钟。自己发布的报价另算，最长 60 分钟，未成交到期退回。未核实调整前的时长。","🔍 细节变化｜代码核对，异色交换每日按常见、少见、稀有分为 2、2、1 次。拿到城都、神奥、卡洛斯的联盟冠军徽章，每枚再加 1 次常见，最多 5、2、1 次。按巴黎零点重置，12 月为北京时间早上 7 点。"]},{"version":"0.6.24","date":"2026-12-14","title":"真人交换改为单机，章节超级石多次未掉会提高掉率","lines":["与世界训练家交换不需要登录。系统会不断刷新已到达地区的宝可梦报价。好友、团体战伙伴、对战塔好友视图和阿尔宙斯的护盾保留。","普通与异色合计最多同时挂 3 单。需求分为需求高、有需求、需求低、没人想要。需求越高，训练家越快接单。","新增「我的交换」，显示当前挂单、需求、剩余时间，支持撤回。","心愿单最多放 5 种宝可梦。入选后出现频率提高，有新报价时标签页会提醒。","异色可指定种类、换任意尚未拥有的异色，或请求神秘异色。","支持彩粉蝶全部 18 种花纹，以及同种宝可梦不同形态互换。","鬼盆栽、洛托姆及其形态、燃烧虫、火神蛾和牙牙家族要先捕获才能交换。未捕获时相应选项锁定并提示完成任务。","增加地区筛选。异色标签页增加「图鉴未收集」筛选。","保留按稀有度显示当天已交换异色数量的功能。","电脑、图鉴、选队和交换均可按进化家族搜索，例如搜小火龙也能找到火恐龙和喷火龙。","团体战和传说区域的「最多人选」改为「推荐宝可梦」，从已到达地区推荐 6 只对该首领有优势的宝可梦。传说区域移除队伍页。","动态只显示好友。","推荐团体战伙伴不再有能力惩罚，阶级为Ⅰ至Ⅲ，队伍属性由训练家职业决定，例如泳裤小伙带水系、登山男带岩石系和地面系。","离开游戏后，团体战、传说区域、超级团体战、精英异色团体战和对战塔至少按 3 倍档推进。","约每 2 小时、离开或隐藏标签页时，以及手动点击「立即保存」时，会保存到云端。","「活动」整合培育屋、交换、游戏城、地下通道。限时活动和好友各有独立标签页。","「收藏」先列图鉴和成就，卡洛斯之后再列外观、头像框、超级石和过场动画。","更新活动、收藏、限时活动、超级石和交换的图标。手机底栏只显示图标。","超级石菜单显示上次访问后新获得的数量，每颗新石头标记 NEW。","移除「取回超级石」，因为误操作补救功能有时造成更大损失。放生超级进化宝可梦仍返还石头。","章节超级团体战多次获胜未掉石时概率上升，并有上升提示。「在此发现」列出两种石头和各自概率。","获得普通石后，该超级团体战首领固定为异色。","同一种超级石每种颜色一颗。已有普通石且缺少异色石时，第二颗普通石转为异色石。","超级团体战地点只在团战期间出现雷暴或暴风雪。其他时间分别变成雨或雪。","超级呆壳兽在登场和游戏内恢复正常尺寸及呼吸动画。","超级团体战奖励的至尊宝石恢复珠光。","代欧奇希斯通过精英Ⅴ后，每周开启当周形态的异色团体战。","捕获异色盖诺赛克特和对应卡带形态后，解锁该卡带形态的异色团体战。","神奥甜甜蜜树在大晴天可遇到晴天形态樱花儿。","糖果工厂取消每日神奇糖果上限。","通过卡洛斯联盟后，糖果工厂每天多挑战一次，宝可方块首领每天多攻击一次。","已有两只有阶级的暴鲤龙时，一键进化会暂停鲤鱼王的进化，避免误转为经验。","异色图鉴加成在对战塔和糖果工厂生效。","图鉴的初始礼物显示自己实际选择的初始宝可梦。","离线跨周时，对战塔停止在本次到达的楼层，并在回归提示中告知。","精英改版前已经领过奖励的阶段显示绿色对勾。","训练家卡的图鉴完成率和胜率向下取整，真正达到 100% 才显示满值。","🔍 细节变化｜对照 0.6.233，常规章节超级石原本固定 3%，现在按首领和颜色分别累计未掉落的胜场。普通前 30 胜仍为 3%，第 31 胜起每胜加 2 个百分点。异色前 5 胜为 3%，第 6 胜起每胜加 10 个百分点。连续未掉时分别到第 79、15 胜必出，单独指定掉率的首领除外。","🔍 细节变化｜代码显示，旧档首次建立计数时，普通用该首领历史总胜场，异色用总胜场的 10% 向下取整。常规首领原本每场有 10% 的概率为异色，已有普通石后变为 100%，不必再等随机异色场。","⏱ 挂机影响｜公告的 3 倍是游戏档位。核对离线战斗循环，原先选 1 倍时每步 2.8 秒，现在为 1.12 秒。假设持续作战且没有弹窗中断，同样步数少用约 60% 时间。原先已开快档的每步时长不变，不能据此把野外经验乘 3。","🧩 插件影响｜核对规划器 0.7.1，超级石预测和悬浮窗仍按固定掉率与旧首领颜色计算，未读取分色计数 mega.dry。剩余胜场可能偏多，先看游戏内掉率和实际掉落，更新公式后再重算。","🧩 插件影响｜0.7.1 的神奥甜甜蜜树数据缺少晴天形态樱花儿，部分超级团体战地点的天气也要重新核对。涉及这些地点的闪光狙击队列可能选错目标，先核实天气和出没列表再切图，更新地图池和天气规则后重算相关队列。","🧩 插件影响｜新挂单保存在 worldOuts，0.7.1 的到期提醒仍只看旧字段 tradeOut，可能漏报。请到「我的交换」核对各单。公告未说明旧真人挂单是否全部自动退回。"]},{"version":"0.6.233","date":"2026-12-13","title":"好友狩猎区雷暴、地下派遣次数","lines":["好友狩猎区每种当日属性现在都有白天和夜间的雷暴宝可梦。补齐冰、火、幽灵、钢、龙、妖精、格斗、岩石日。","太阳珊瑚、拉鲁拉丝、幕下力士、铁掌力士、呆火驼、飘飘球、金属怪、地幔岩、种子铁球、烛光灵、喷嚏熊、冻原熊、花蓓蓓、黏美儿和嗡蝠从雨天改为雷暴出没。","章节卡只有在该宝可梦栖息路线天气符合时才显示「现在」。此前好友狩猎区遇雷暴时，同章城镇下雨也会误标雨天可遇。","页面提前刷新或设备未保存等原因造成地下派遣丢失时，不再扣除当日次数。","消耗品说明修正了持续时间。同种树果重复使用可累计至 8 小时，旧说明写成 4 小时。","平板的对战塔商店、好友列表等面板现在可像手机一样滚动。反馈问题可到 Discord 的 bugs 频道，或在手机进入选项 → 社区 → 报告问题。"]},{"version":"0.6.232","date":"2026-12-13","title":"防止云档被覆盖、补发圣诞蛋","lines":["新设备读不到云档时持续重试，避免上传新游戏覆盖原存档。修复团体战重复问题。","卡片、电脑、配队和黑市统一显示实际等级与阶数的能力值，精英战规则不变。","圣诞礼物的金钱、代币、道具和蛋发往联通地区。显示已领却没收到的蛋会在下次领礼物时补发。","对战塔抽蛋会识别同家族的超级异色。异色图鉴中不参与统计的形态也会变暗。","修复 iPhone 关闭章节卡后无法滚动、安卓弹珠台缺钉和推币机黑屏、部分语言商店标签裁切及指南按钮遮挡。","实时消息拥堵时，约每两分钟检查一次交换和好友申请。"]},{"version":"0.6.231","date":"2026-12-12","title":"地下选队、异色形态与图鉴","lines":["只持有其他形态也计入异色翻倍进度、训练家图鉴及地图传说统计。修正各路线等级和实际出没名单。","最新捕获会显示交换来的异色。修复乌贼王、好啦鱿、流氓熊猫、独剑鞘、南瓜精和飘浮泡泡的异色动画。","神秘异色会排除已拥有超级异色的家族。传说区域条件计数不再多加其他项目。","地下自动配队不再只凭免疫少数招式排第一，改善水淹区域推荐。手机点选下队允许手指轻微滑动。"]},{"version":"0.6.23","date":"2026-12-11","title":"离线经验与掉落","lines":["离线经验与在线一致，保留全部道具掉落。取消单次离线升级上限，仍受下一位训练家的等级限制。离线按 3 倍速结算，最多 8 小时。"]},{"version":"0.6.221","date":"2026-12-11","title":"异色进化记录与团体战面板","lines":["团体战子面板可独立滚动，返回时保留位置。传说区域条件统计各形态，最新捕获去重，代欧奇希斯显示本周精英形态。","捕获异色不再自动登记其进化前形态，旧记录保留。双分支进化按钮写明去向，树果提示不再越界。"]},{"version":"0.6.22","date":"2026-12-10","title":"超级进化指南与章节封面","lines":["修复超级呆壳兽外观和 iPhone 卡片滚动。指南更正地下每天按槽位可派遣 8 至 10 趟，新增卡洛斯超级进化解锁、石头获取、取回与升阶说明。无道馆章节展示首领或末站背景。"]},{"version":"0.6.21","date":"2026-12-09","title":"超级团体战离线推进、卡洛斯御三家","lines":["离线继续超级团体战，天气结束后回进入前章节。超级形态在原地区图鉴紧跟本体，不占图鉴总数，异色加成归本体地区。","差不多娃娃单独与百变怪寄放可产蛋。精英和传说超级团体战推荐中，未持有的变灰，未遇见的显示剪影。补充保留等级和阶数的提示。","地下柜台暂停出售至高宝石，晶洞仍可开出。修复超级形态派遣时丢阶和误报返还宝石。","胡地、耿鬼、暴鲤龙、电龙、大钢蛇、黑鲁加、波士可多拉改为稀有，勾魂眼和大嘴娃改为少见。电击兽、电击魔兽、迷唇姐和巨翅飞鱼改为稀有，相关野外遭遇率降至 5% 以下。升阶和交换同步调整。","刺刺耳皮丘不可交换，只保留最强一只，其余和重复孵出的蛋转为家族经验。","卡洛斯御三家野外概率约 2%–3%。白天 2 号道路有哈力栗，大晴天白檀森林有火狐狸，雨天 3 号道路有呱呱泡蛙。12 月 10 日起卡洛斯团体战跟随每日主题，部分首领降低难度。","修正训练家球数、城镇特殊遭遇误出群战、离线传说区和卡比兽败场统计。进入对战塔页面就能开阶段蛋。","最新捕获排除进化和超级进化，异色单列。加快电脑与培育屋搜索、喂糖和列表显示。","顶部软盘每小时可手动云存一次。修复 iPhone 切后台存档和页面跳动、安卓战斗抖动、手机无法滚动和选队面板过宽。"]},{"version":"0.6.2","date":"2026-12-09","title":"超级进化保阶、至高宝石与形态统计","lines":["有阶宝可梦也能超级进化并保留阶数。非传说超级形态取回石头时也保阶。超级形态按本体稀有度升阶，最低少见，部分最低稀有。","超级超梦 X/Y、超级拉帝亚斯、超级拉帝欧斯、超级烈空坐、超级蒂安希、原始盖欧卡和原始固拉多为至高，专用至高宝石。其他超级形态已用的至高宝石退回，阶数重置，保留等级。","超级石稍难获得。差不多娃娃看护 25 次出生即可得石，已达标切换页面补发。石盒展示出生、塔记录和五阶进度，调整徽章光效。","欧泊和超级晶洞改名至高宝石和至高晶洞。只保留超能力、格斗、龙、飞行、水、地面、火、岩石和妖精九种属性，其他属性随机换成其中一种。暂停传说宝石合成，柜台按已有至高形态提供宝石。","修复地下归队丢失和跨设备重复扣次数。粉蝶蛹、小狮狮优先演化成未持有形态，集齐后暂停。除超级形态外任一形态计入地区图鉴，最新捕获纳入重复捕获。","达摩狒狒达摩模式改为特攻招式。多丽米亚造型更改立即同步电脑。","卡洛斯联盟经验从 1.5 倍升至 2 倍。殿堂居中，标明等级上限来源，联盟切屏按离线推进，结算横幅至少显示 1.6 秒。标记已领精英奖励，传说区投球不计入异色逃跑数。","独立地区背包仅供本地区使用。修正异色传说大图、不可交换倒计时、连续喂糖、手机首领换人按钮、弹层滚动和 iPhone 键盘收起后的标签栏。"]},{"version":"0.6.1","date":"2026-12-08","title":"新雌性形态、好友狩猎区轮换","lines":["高傲雉鸡、轻飘飘、胖嘟嘟和火炎狮新增独立雌性形态，野外、孵化和进化各有一半机会。雌性轻飘飘进化后仍为雌性。","好友狩猎区按 18 属性每日轮换，昼夜和天气决定当日遭遇，章节卡显示今日属性。卡洛斯超级大嘴娃和超级班基拉斯战败不再提前放行，败北后场景恢复颜色。","卡片可取回超级石，已升阶或在培育屋、地下及交换中的暂不可取回。从石盒进化也遵守每队一只限制，修正超级呆壳兽图像。","地下柜台每批可用 5,000 碎片换一个已持有超级形态对应属性的欧泊。派遣保留异色图鉴加成，跨设备剩余次数与服务器一致。","哲尔尼亚斯愤怒招式换为月亮之力，重调难度并重置常用配队统计。传说区日志写明招式免疫及替换。","修复短时游戏跨设备同步，显示最近云存时间。iPhone 被系统关闭也可补结算离线收益。","属性提示按攻击、防守分别显示，家族栏左右滑动不再切换宝可梦，手机首领攻击按钮固定在底部。"]},{"version":"0.6.01","date":"2026-12-07","title":"超级石返还、低等级经验和推币机","lines":["重复进入研究所不再多送喷火龙石，回收误发且未使用的重复石。放生超级形态返还石头，过去漏返的下次读档补发。","卡洛斯联盟通关前，地区石头仅能给对应的本地区宝可梦。解锁超级进化后可用三颗同属性传说宝石合成欧泊。石盒未解锁时显示锁，修复超级形态大小和家族招式继承。","野外进化型不低于进化等级，最终形态不再群聚。2 级野怪给 3 倍经验，加成逐步降至 10 级。抓到哲尔尼亚斯和伊裴尔塔尔后才掉基格尔德细胞。","家族满员时新捕获转经验，仍登记图鉴。旧版误归关都的卡洛斯宝可梦读档后返还，需重新入队。花蓓蓓一家在 36、46、54 级分别学习终极吸取、月亮之力、能量球。","卡洛斯联盟通关后解锁推币机。恢复存档软盘和属性提示，家族栏支持横滑，树果用完仍显示剩余时间。异色交换计数单独成行，修复外观同步和形态解锁条件。"]},{"version":"0.6.0","date":"2026-12-07","title":"卡洛斯开放、超级进化、地下千层","lines":["第六地区卡洛斯在合众联盟之后解锁，新增 72 只宝可梦、8 座道馆、联盟及通关后章节。对战塔加入卡洛斯宝可梦。","42 种超级形态共 84 颗普通和异色石，颜色须匹配。每队限一只，不能交换，家族容量加一。初版要求零阶进化，使用欧泊升阶，后续版本已调整。图鉴下方新增收藏入口，冒险能拿 4 颗，其余通关后收集。","旧地区在特定天气有超级团体战，首领不能抓，有机会掉石。12 月 15 日起每周二开放传说超级团体战，分级奖励含捕获、宝石、动态边框和最终异色捕获。","到达卡洛斯后全地区可遇 5 只同种群战，逐只捕获，榴石果让概率翻倍。彩粉蝶花纹取决于设备时区，其余花纹可交换。多丽米亚可变造型，南瓜精有四种大小，好啦鱿需倒转进化。形态沿用本体稀有度及交换规则。","新增传说和幻之宝可梦独立区域、条件和过场。各区精英从一阶重开，旧奖励保留，每阶只领一次。一至四阶各给传说宝石，三阶给第二属性，五阶给边框。之后挑战异色，每球 1%，不能用树果，没有进度条，每种限抓一只。","超过关卡的阶数每阶只计一成。点推荐可加入最强个体，精英联盟每队限一只传说，不能自动优化。传说反击和愤怒必命中，重调 16 个传说区域捕获战。","团体战改名活动，入口改用侧栏，卡洛斯通关后加入每日异色抽取，已拥有会标记。第五枚徽章开放游戏城，弹珠台新增第五档，加入推币机。","地下需登录，每天最多从 12 趟调至 10 趟，单趟收益乘 1.2。上限从 500 层升到 1,000 层。100 层起逐渐加入阶数，350 层达五阶，之后继续增强。250 层起野战增加，400 层起每层最多 3 场。通关后深处出现超级晶洞。","樱子果只遇普通，墨莓果让少见概率翻倍，塔柜台各 40 BP。蕉香果让稀有概率翻倍，蔓莓果不再掉落，库存保留。","按难度和强度重分稀有度，同步影响异色交换。每天可换稀有 1、少见 2、普通 2。每通关两个联盟多换一只普通，最多 5 只。满额只暂停该类，仍可浏览，报价有效 6 小时，成交后及时更新。分区交换随送出方归属。","地区异色图鉴每 10% 加 2% 能力，最高 20%，传说、幻之和任务宝可梦不计入。","新增地区外观、边框、徽章、每周塔首脑和四个头像。普通酋雷姆可与莱希拉姆、捷克罗姆同队，融合形态仍受限。队伍卡改为方形。","支持长按喂糖、点进化链、查看属性克制、培育屋经验条、商店输入或全部出售。地下宝石固定排序。手机冒险全宽、云存状态、固定标题及地区通关引导更新。","修复徽章译名、阿尔宙斯选形态、升阶动画、游戏城统计与弹珠、联盟黑屏、团体战抽取、打开电脑卡死、礼物补发、异色图鉴性能、离线剧情礼物、批量开晶洞、形态跨周、安卓天气和地图解锁提示。","表情征集作品加入社区。修改存档、工具代玩、提前读取抽取结果都算作弊。首次确认重置进度，再犯或恢复被重置的进度将永久封禁。存疑或交换收到的异常个体不可再交换。真钱交易会封禁，相关交易个体会被移除。公开炫耀作弊也会封禁，新增举报和申诉渠道，每账号一次申诉。"]},{"version":"0.5.221","date":"2026-12-07","title":"圣诞礼物跨设备补领","lines":["礼物打开后立即同步服务器。切设备或断网导致奖励丢失时，再次打开礼物横幅即可补领。"]}];
let gameNews=seedNews,newsDay='',newsMarkup='';
const dateCN=ms=>new Date(ms+28800000).toISOString().slice(0,10);
let status74=null;
function health74(){
  const r=hostKey7===owner7()?status74:null;
  if(!r)return '';
  const pages={'screen-trade':'交换','screen-raid':'团战','screen-team':'队伍','screen-adventure':'冒险','screen-pension':'饲育屋','screen-map':'地图'};
  const compat=r.compat558;
  const issue=!r.online?'离线':compat?.driftBlock?'客户端改版保护':r.paused?'已暂停':r.waiting?'其他标签页操作中':!r.synced?'同步中':'已同步';
  const boostTxt=r.boost===false?'':' · 🚀 游戏加速';
  return `<details class="pcp-health" data-fold="health74"><summary><b>${issue==='已同步'?'●':'◷'} ${issue}</b><span>${r.lite?'⚡ 轻量':r.limited?'手机节能':'标准显示'}${boostTxt} · ${r.peak?esc(pages[r.screen]||'页面')+' '+Number(r.peak)+' ms':'未见明显卡顿'}</span></summary>
    <p>近一分钟${esc(r.timing)} ≥100 ms 共 ${Number(r.count)} 次，最多保留 24 次。<button data-mode74="status">刷新</button></p>
    ${r.nativePerfRestartHint?'<p>已调整游戏画面设置。刷新游戏后，天气和闪光等装饰会关闭。</p>':''}
    ${r.nativePerfNote?'<p>'+esc(r.nativePerfNote)+'</p>':''}
    ${window.parent!==window&&window.PCP_TK&&r.boost&&r.mode!=='full'&&!r.paused?
      '<p><button type="button" data-native-decor884="'+(r.nativePerfSynced?'0':'1')+'">'+(r.nativePerfSynced?'恢复游戏装饰':'同时关闭游戏装饰')+'</button> 会修改游戏里的天气、闪光、背景、玻璃和横幅设置。暂停或关闭加速时恢复，保留手动更改。</p>':''}
    ${selfCheckLine558()}
    <small>在「显示与性能」里调整渲染模式与游戏加速。已处理 ${+r.lazyImgs||0} 张图、已作用域化 ${+r.scopedRules||0} 条样式、已跳过 ${+r.hud||0} 次重复绘制。锁闪和队伍校验照常运行，绝不修改存档或游戏时钟。</small></details>`;
}
pcpAppBus588.on(document,'click',e=>{
  const decor=e.target.closest?.('[data-native-decor884]');
  if(decor&&window.parent!==window&&window.PCP_TK&&SNAP){
    window.parent.postMessage({pcp:'pilot7',tk:window.PCP_TK,action:'decor884',on:decor.dataset.nativeDecor884==='1',owner:owner7()},'https://pokecatch-online.app');
    return;
  }
  if(e.target.closest?.('[data-selfcheck558]')){
    lastSelfCheck558='复核于 '+PCR.HM(Date.now());
    if(window.parent!==window&&window.PCP_TK&&SNAP)
      window.parent.postMessage({pcp:'pilot7',tk:window.PCP_TK,action:'status',mode:'status',owner:owner7()},'*');
    for(const el of document.querySelectorAll('[data-selfcheck-status558]'))el.outerHTML=selfCheckLine558();
    render();
    return;
  }
  const boostBtn=e.target.closest?.('[data-boost579]');
  if(boostBtn&&window.parent!==window&&window.PCP_TK){
    const on=boostBtn.dataset.boost579==='1';
    try{localStorage.setItem('pcp-game-boost579',on?'1':'0')}catch(e){report588('boost.write',e)}
    if(status74)status74={...status74,boost:on};
    window.parent.postMessage({pcp:'pilot7',tk:window.PCP_TK,action:'boost',on,owner:owner7()},'*');
    render();return;
  }
  const mode=e.target.closest?.('[data-mode74]')?.dataset.mode74;
  if(!mode||!SNAP||window.parent===window||!window.PCP_TK)return;
  window.parent.postMessage({pcp:'pilot7',tk:window.PCP_TK,action:mode==='status'?'status':'display',mode,owner:owner7()},'*');
});
function rules74(rows){
  const notes=rows.flatMap(r=>r.lines.filter(t=>/🛡|反作弊|外挂|封禁|插件规则|误封|申诉/.test(t)).map(t=>[r,t]));
  if(!notes.length)return '';
  return `<details class="pcp-health" data-fold="rules74"><summary><b>🛡 规则变化</b><span>v${esc0(notes[0][0].version)} · ${notes.length} 条</span></summary>
    ${notes.map(([r,t])=>`<p><b>${esc0(r.date)} · v${esc0(r.version)}</b><br>${esc0(t)}</p>`).join('')}</details>`;
}
function newsCard(){
  const now=Date.now(),day=dateCN(now);
  if(day===newsDay&&newsMarkup)return newsMarkup;
  const from=dateCN(now-9*86400000);
  const rows=gameNews.filter(x=>x.date>=from&&x.date<=day);
  newsDay=day;
  const body=rows.map(x=>`<details data-fold="gn-${x.version}"><summary>${x.date.slice(5)} · v${x.version}　${esc0(x.title)}</summary>${x.lines.map(t=>`<p>${esc0(t)}</p>`).join('')}</details>`).join('');
  newsMarkup=rules74(rows)+`<details class="card pcp-notes game-news" data-fold="game-news"><summary><b>游戏资讯</b> · 近 10 天 ${rows.length} 版<span>${rows.length?esc0(rows[0].title):'暂无新译文'}</span></summary>${body||'重新联网后将同步已发布的译文。'}</details>`;
  return newsMarkup;
}
function syncNews(rows){
  if(!Array.isArray(rows)||!rows.length||rows.length>120)return;
  if(!rows.every(r=>r&&typeof r.version==='string'&&/^\d+(?:\.\d+){1,4}$/.test(r.version)&&typeof r.date==='string'&&/^\d{4}-\d\d-\d\d$/.test(r.date)&&typeof r.title==='string'&&r.title.length<160&&Array.isArray(r.lines)&&r.lines.length&&r.lines.every(t=>typeof t==='string'&&t.length<2000)))return;
  if(rows[0].date<gameNews[0].date||JSON.stringify(rows)===JSON.stringify(gameNews))return;
  gameNews=rows;newsMarkup='';
  if(TAB==='home'&&$('.game-news'))render();
}
try{
  const api=window.browser||window.chrome;
  api.storage.local.get('pcpGameNews').then(o=>syncNews(o.pcpGameNews)).catch(e=>report588('news.read',e));
  api.storage.onChanged.addListener((c,a)=>{if(a==='local'&&c.pcpGameNews)syncNews(c.pcpGameNews.newValue)});
  api.runtime.sendMessage({pcp:'game-news'} )?.catch?.(e=>report588('news.request',e));
}catch(e){report588('news.sync',e)}
pcpEvery(()=>{if(TAB==='home'&&newsDay&&newsDay!==dateCN(Date.now()))render()},60000);
// National numbers track species. A form is not a second species or proof of the other colour.
// One obtainable roster for collection, training and underground. No live dispatch changes.
const ugPoolMemo=new WeakMap();
function ugPool301(data){
  if(!data)return null;
  // The same immutable trios often survive a new battle snapshot.
  const key=data.eg||data,cached=ugPoolMemo.get(key);
  if(cached&&(!data.eg||cached.trips.every((t,i)=>data.trips[i]===t)))return cached;
  const trips=data.trips||data.allocation||[],main=new Set(),reserve=new Map(),entries=[];
  for(const t of trips){
    if(!t.b||t.ids?.length!==3||t.ids.some(i=>!Number.isInteger(i)))return null;
    for(const id of t.ids){if(main.has(id))return null;main.add(id)}
    entries.push([t.b,t]);
  }
  if(!main.size)return null;
  for(const [b,z] of Object.entries(data.zone||{})){
    if(data.eg&&trips.includes(z))continue;
    entries.push([b,z]);
    for(const id of z.ids)if(!main.has(id))reserve.set(id,b);
  }
  const pool={trips,main,reserve,entries,eg:data.eg,samples:data.samples};
  ugPoolMemo.set(key,pool);return pool;
}
function ugMode874(s=SNAP){
  if(s?.client640||s?.under?.rules640)
    return D.endgame565?.allMega&&window.PCEndgameView565?.activeScope()==='allMega'?'all':'obtainable';
  return UGMODE;
}
function ugSource301(s=SNAP){
  if(s?.client640||s?.under?.rules640)return PCJ.ugStudy874(s,ugMode874(s));
  return D.ugUlt?.obtainable_eng||D.ugUlt?.obtainable;
}
function ugScope874(mode){
  const modern=SNAP?.client640||SNAP?.under?.rules640;
  return '<div class="chips-row" style="position:static"><button type="button" class="chip '+(mode==='obtainable'?'on':'')+'" data-ugmode="obtainable" aria-pressed="'+(mode==='obtainable')+'">当前可得</button> <button type="button" class="chip '+(mode==='all'?'on':'')+'" data-ugmode="all" aria-pressed="'+(mode==='all')+'">'+(modern?'含全传说 Mega':'全图鉴')+'</button></div>';
}
const ugSummary302=new WeakMap();
function ugList301(){
  const pool=ugPool301(ugSource301());if(!pool)return SNAP?.client640||SNAP?.under?.rules640?'<p>地下培养表未能读取，请刷新。今日派遣仍按当前队伍计算。</p>':'';
  const prev=ugSummary302.get(SNAP);
  if(prev?.pool===pool)return prev.html;
  const held=PCP.trainingIndex874(SNAP);
  const owned=[...pool.main].filter(i=>held.has(i+':1')).length;
  const bench=[...pool.reserve].map(([id,b])=>esc(BIOME[b]||b)+' · '+esc(nm(id))).join('、');
  const html='<details class="card" data-fold="ug-pool301" data-ug-scope="'+ugMode874()+'"><summary title="'+bench+'">我的地下十队 · 参考目标已持有闪光 '+owned+'/'+pool.main.size+'</summary><div data-ug302>正在读取盒子…</div></details>';
  ugSummary302.set(SNAP,{pool,html});return html;
}
let ugRanks302;
function ugBuild302(s,pool,day){
  const roster=PCP.ugRoster(s,day),sh=C.shinyCtx(s),sp=D.species.sp;
  const index=new Map(),eligible=[],ranks=new Map(),used=new Set(),forms=new Set();
  for(const [k,hit] of PCP.trainingIndex874(s))index.set(k,hit.m);
  const key=m=>+m.i+':'+(+!!m.s),available=new Map();
  const blocked=(m,bay)=>roster.current?roster.reason(m.u,bay):m.w!=='box';
  for(const m of roster.byUid.values()){
    if(!sp[m.i]||!PCP.trainingOwn874(m))continue;
    const k=key(m);
    if(m.w==='box'){
      eligible.push(m);
      if(!available.has(k))available.set(k,[]);
      available.get(k).push(m);
    }
  }
  const teams=pool.trips.map(t=>({b:t.b,team:[],ids:t.ids}));
  const daily=m=>(s.client640||s.under?.rules640)&&PCP.isGod736(m.i)?roster.dailyKey(m):key(m);
  const use=(row,m)=>{
    if(!m||used.has(String(m.u))||forms.has(daily(m))||blocked(m,roster.bayOf(row.b))||!C.canAdd(row.team,m,C.BOSSRULE.ug))return false;
    row.team.push(m);used.add(String(m.u));forms.add(daily(m));return true;
  };
  // Protect matching slots across all trips before using substitutes.
  const match=(row,k)=>use(row,index.get(k))||available.get(k)?.some(m=>use(row,m));
  for(const row of teams)for(const id of row.ids)
    if(!match(row,id+':1'))match(row,id+':0');
  for(const row of teams){
    if(row.team.length===3)continue;
    const b=row.b,bay=roster.bayOf(b);
    if(!ranks.has(b)){
      const list=eligible.filter(m=>!used.has(String(m.u))&&!blocked(m,bay));
      ranks.set(b,C.ugPool(b,list,sh,list.length));
    }
    for(const m of ranks.get(b)){
      use(row,m);
      if(row.team.length===3)break;
    }
  }
  return {teams,index,roster,used};
}
function ugCare302(m,s){
  if(m.pickType735)return ['先选属性'];
  const todo=[];
  if(m.l<100)todo.push(m.l+'→100级');
  if(m.r<5)todo.push(m.r+'→5阶');
  const v=PCP.careStatus95(m,s,D,null);
  if(!v.full&&!v.goal.idle&&!PCP.trainingFull874(m))todo.push('🌈 '+PCP.careTaste(m,s,v.goal,D,false).tip);
  return todo;
}
function ugStamp302(s,day){
  // A save tick changes counters and the snapshot object even while every
  // member, slot and training cost is unchanged. Compare the inputs used by
  // ugBuild302 / ugCare302, not the object identity or elapsed battle time.
  const u=s.under,stock=s.items||{};
  // The expanded list also depends on the current obtainable/all-Mega scope.
  // Include it here so switching scope cannot reuse the previous HTML.
  return JSON.stringify([PCP.ugOwner(s),!!s.client640,ugMode874(s),day,s.release106,s.program8,s.ugGoal,PCP.ugStart?.(s)||0,s.story?.unlocked,s.story?.badges,PCP.ugRuleStamp736(s),
    s.travelTo,s.linkSide,s.bossNight,s.dexShiny,s.dexCaught,s.mega?.ready,s.elite,s.zoneTeam218,s.eventTeams,
    !!PCP.stoneCheck(null,'',s).block,s.candy?.run?.mons,u?.day,u?.used,u?.sent,u?.extra,u?.regionBlocked,
    u?.slots?.map(x=>[x.bay,x.theme,x.mons]),u?.next,u?.gems,u?.geodes,
    ['mystery-candy','taste-spicy','taste-sour','taste-dry','taste-bitter','taste-sweet'].map(k=>stock[k]),
    s.mons.map(m=>[m.u,m.i,m.l,m.r,m.s,m.c,m.w,m.o,m.taste,m.td,m.b,m._o,m.pickType735,m.borrowed,m.lent])]);
}
function ugBody302(s){
  const pool=ugPool301(ugSource301(s)),day=PCP.ugDate();
  if(!pool)return '<p>地下培养表暂未加载，请刷新。</p>';
  if(ugRanks302?.pool===pool&&ugRanks302.snap===s&&ugRanks302.day===day&&s._calcSig)return ugRanks302.html;
  const stamp=ugStamp302(s,day);
  if(ugRanks302?.pool===pool&&ugRanks302.stamp===stamp){ugRanks302.snap=s;return ugRanks302.html}
  const {teams,index,roster,used}=ugBuild302(s,pool,day);
  const stock=s.under?.gems,free={...stock},geo=s.under?.geodes;
  const colors=['灰','绿','蓝','紫','金'],tier=i=>GEODES_ZH[i]?colors[i]+'色'+GEODES_ZH[i]:'晶洞档位待核对';
  const list=[],events=[],seen=new Set(),notes=new Map();
  const keys=id=>C.gemKeys(id,D,s),sum=(id,g)=>keys(id).reduce((a,k)=>a+(+g?.[k]||0),0);
  const have=(id)=>tier(C.gemTier(id,s))+' · '+keys(id).map(k=>(TYPEZ[k.split(':')[0]]||k)+(stock?'×'+(+stock[k]||0):'待同步')).join(' / ');
  const link=m=>chip302(m);
  const target=(id,msg)=>'<button class="ug302" data-ug-target="'+id+'">'+sprImg(id,true,'face302')+esc('✨ '+nm(id)+' · '+msg)+' ›</button>';
  function plan(m){
    if(!m||seen.has(String(m.u)))return;
    seen.add(String(m.u));
    const todo=ugCare302(m,s);
    notes.set(m,todo.join(' · ')||'已练满');
    if(!todo.length||!m.s||m.pickType735)return;
    const cost=m.r<5?m.r+1:0,ready=!cost||sum(m.i,stock)>=cost;
    list.push({m,cost,ready,main:pool.main.has(+m.i)&&m===index.get(m.i+':1'),busy:m.w!=='box'});
  }
  for(const id of pool.main)plan(index.get(id+':1'));
  for(const row of teams)for(const m of row.team)plan(m);
  const raid=PCP.raidPriority105(s,day),event=PCP.megaEvent417(s.program8,day,s);
  if(raid.id&&typeof C.bossZone==='function')Object.assign(raid,PCP.raidPriority105(s,day,C.bossZone(raid.id)));
  for(const r of D.guides.megaRaids||[]){
    const m=index.get(r.foe+':1');
    if(m)plan(m);
    else events.push(target(r.foe,raid.id===+r.foe?raid.stage:event?.ids?.includes(+r.foe)?(event.slot===day?'本期可选':event.slot.slice(5)+' 预告'):s.program8?.day!==day?'等活动 · 本期未同步':'等轮换')+'<small>'+esc(have(r.foe))+'</small>');
  }
  const extra=[];
  for(const id of new Set([...pool.reserve.keys(),...[...pool.main].map(i=>megaOf(i)?.base).filter(Boolean),...D.guides.megaRaids.map(x=>x.foe)])){
    for(const sh of [1,0]){
      const m=index.get(id+':'+sh);
      if(m&&!used.has(String(m.u))&&!pool.main.has(id)){plan(m);extra.push(m)}
    }
  }
  // The queue reserves only the next promotion, on a separate inventory.
  const steps=[],later=[];
  list.sort((a,b)=>a.busy-b.busy||b.main-a.main||b.ready-a.ready||b.m.l-a.m.l||b.m.r-a.m.r);
  for(const {m,cost,busy,main} of list){
    const n=sum(m.i,free),gap=Math.max(0,cost-n),wait=busy||(!!gap&&m.l>=100)||!main;
    let note=busy?'外出中':!main?'替补 · 暂不预留':cost&&!stock?'库存待同步':gap?'下一阶还缺 '+gap:cost?'预留 '+cost+' 颗':'已满阶';
    if(!wait&&cost&&!gap){
      let left=cost;
      const pay=[];
      for(const k of keys(m.i).sort((a,b)=>(free[b]||0)-(free[a]||0))){
        const take=Math.min(left,free[k]||0);
        if(take){free[k]-=take;left-=take;pay.push(TYPEZ[k.split(':')[0]]+'×'+take)}
      }
      note=(m.l<100?'先练级，':'可升阶，')+'预留 '+pay.join(' + ');
    }
    if(!wait&&gap)note='先练级 · '+note;
    const dst=wait?later:steps;
    dst.push('<div class="ug302row">'+(wait?'':(steps.length+1)+'. ')+link(m)+'<small>'+esc(notes.get(m))+'</small><small>'+esc(have(m.i)+' · '+note)+'</small></div>');
  }
  const missing=id=>{
    const st=megaOf(id),count=st&&PCP.stone103(s,st,true);
    return target(id,st?(!index.has(st.base+':1')?'先补闪光'+nm(st.base)+' · ':'')+(count==null?'闪光石待同步':count?'有石，进化会消耗原形':'缺闪光石'):'缺闪光');
  };
  const row=(m,id)=>'<div class="ug302row">'+(m?link(m)+'<small>'+esc(notes.get(m)+(m.s?'':' · 过渡，不预留宝石'))+'</small>':missing(id))+'<small>'+esc(have(id))+'</small></div>';
  const lines=final=>teams.map(({b,team,ids},i)=>'<section'+(final?' data-ug-team="'+b+'"':'')+'><b>'+(i+1)+' · '+esc(BIOME[b]||b)+(final&&pool.samples?' · 约 '+pool.trips[i].floor.toFixed(1)+' 层':'')+'</b>'+ (final?ids.map(id=>row(index.get(id+':1'),id)):team.map(m=>row(m,m.i))).join('')+(!final&&team.length<3?'<small>还缺 '+(3-team.length)+' 只</small>':'')+'</section>').join('');
  const group=(title,body,open=false)=>body?'<details data-fold="ug302-'+title+'"'+(open?' open':'')+'><summary>'+title+'</summary>'+body+'</details>':'';
  const inventory=[3,4].map(i=>'<div>'+(i===3?'🟠 橙色晶洞（传说）':'💎 超级晶洞（至尊）')+' · '+(geo?geo[i]||0:'待同步')+' 个<br><small>'+esc(stock?Object.entries(stock).filter(([k,n])=>k.endsWith(':'+i)&&n>0).map(([k,n])=>(TYPEZ[k.split(':')[0]]||k)+'×'+n).join(' · ')||'暂无宝石':'宝石待同步')+'</small></div>').join('');
  const html=(steps.length?'':'<p>当前没有可直接投入的闪光主力，查看缺口或替补。</p>')+'<p>核心晶洞库存 · '+(geo?'🟠 橙色 ×'+(+geo[3]||0)+'　💎 超级 ×'+(+geo[4]||0):'待同步')+'<br>升级只看橙色与超级晶洞，其余道具统一折算成钱；升阶只算已开出的属性宝石。</p>'+
    group('优先培养 · '+steps.length,steps.slice(0,3).join('')+group('其余可练',steps.slice(3).join('')),true)+group('过渡版 · 现有 '+used.size+' 只',roster.current?'<p>剩 '+roster.runs+' 趟。同形态先用闪光，再用普通，空位按分区战力补。只作培养参考，出发以下方派遣计划为准。</p>'+lines(false):'<p>只看盒子。今日出发和留队状态待同步，不能据此直接派遣。</p>'+lines(false))+
    group('最终版 · 全闪光 10 队',(pool.eg?ugScope874(ugMode874(s))+'<p class="sub">与终极培养的「先练 30 只」相同。优先选缺得少、快练完的队，再看 12 种地图的平均层数。每队从第 1 层模拟 '+pool.samples+' 趟，今天能派谁看派遣计划。</p><button type="button" class="chip" data-jump="ug631">看全部 12 队，按地图试排</button>':'')+lines(true))+group('缺材料、外出或替补 · '+later.length,later.join(''))+group('等神兽 Mega 活动',events.join(''))+group('查看全部属性宝石',inventory)+group('其他形态与替补',extra.map(m=>row(m,m.i)).join('')+[...pool.reserve.keys()].filter(id=>!index.has(id+':1')).map(id=>row(null,id)).join(''));
  ugRanks302={pool,stamp,html,snap:s,day};return html;
}
const collectionCache=new WeakMap();
const regions727=new WeakMap();
function regionalRows727(species){
  let rows=regions727.get(species);
  if(rows)return rows;
  rows=[];
  for(const [key,r] of Object.entries(species.regions))
    for(let id=r.lo;id<=r.hi;id++)if(species.sp[id])rows.push({id,key,region:r.zh});
  regions727.set(species,rows);
  return rows;
}
function shinyComplete727(snap){
  const saved=collectionCache.get(snap);
  if(saved&&saved.species===D.species)return saved.all.length>0&&saved.counts.shiny===saved.all.length;
  // Opening the agenda on a different tab must not build the full living collection.
  if(!snap.dexShiny?.length||!D.species?.regions)return false;
  const rows=regionalRows727(D.species);
  if(!rows.length||snap.dexShiny.length<rows.length)return false;
  const ids=new Set(snap.dexShiny.map(i=>+(D.species.sp[i]?.b||i)));
  return rows.every(x=>ids.has(x.id));
}
function collection(snap){
  const cached=collectionCache.get(snap),source=ugSource301(snap);
  if(cached&&cached.species===D.species&&cached.source===source)return cached;
  const base=i=>+(D.species.sp[i]?.b||i);
  const held=new Set(),spark=new Set(),both=new Set(),registered=new Set((snap.dexCaught||[]).map(base));
  const shiny=new Set((snap.dexShiny||[]).map(base));
  const priority=new Map(),need=new Map(),exact={held:new Set(),spark:new Set(),both:new Set()};
  for(const {m} of PCP.trainingIndex874(snap).values()){
    const id=+m.i;
    (m.s?spark:held).add(base(id));
    (m.s?exact.spark:exact.held).add(id);
  }
  for(const id of held)if(spark.has(id))both.add(id);
  for(const id of exact.held)if(exact.spark.has(id))exact.both.add(id);
  for(const [b,z] of (ugPool301(source)?.entries||Object.entries(source?.zone||{})))
    for(const id of z.ids||[]){
      const label=PCP_NAMES.biome[b]||b;
      priority.set(base(id),label);
      if(!need.has(+id))need.set(+id,new Set());
      need.get(+id).add(label);
    }
  const all=regionalRows727(D.species).map(({id,key,region})=>({id,key,region,zone:priority.get(id)}));
  const sets={normal:registered,shiny,held,spark,both};
  const counts=Object.fromEntries(Object.entries(sets).map(([name,set])=>[name,all.filter(x=>set.has(x.id)).length]));
  const regions=new Map(all.map(x=>[x.id,x]));
  const goals=[...need].map(([id,z])=>({...regions.get(base(id)),id,zone:[...z].join('、')}));
  const result={sets,counts,all,exact,goals,species:D.species,source};collectionCache.set(snap,result);return result;
}
function completed441(key,label,body){
  return body?`<details class="done441" data-fold="done441-${key}"><summary>已完成 · ${label}</summary>${body}</details>`:'';
}
function goalsCard(){
  const {counts,all,exact,goals}=collection(SNAP);
  const missing=goals.filter(x=>!exact.spark.has(x.id));
  const metric=(key,label)=>`<button data-t="dex" data-collection="${key}">${label}<strong>${counts[key]}<small> / ${all.length}</small></strong>${meter(counts[key],all.length,label)}</button>`;
  return `<section class="card pcp-goals" data-order="收集与地下进度">
    ${(()=>{const pending=[],done=[];
      for(const [k,label] of [['held','普通持有'],['spark','异色持有'],['both','两色齐全']])
        (all.length&&counts[k]===all.length?done:pending).push(metric(k,label));
      const grid=rows=>rows.length?'<div class="pcp-counts">'+rows.join('')+'</div>':'';
      return grid(pending)+completed441('held','持有 '+done.length+' 项',grid(done))})()}
    ${missing.length?`<button data-t="dex" data-collection="spark" data-priority="1"><b>地下优先 ›</b><span>缺异色 ${missing.length} 种</span></button>`:''}
  </section>`;
}
// Time is stored as an instant. Game phases use the device clock, resets use Paris.
let homeStoneCache,homeStoneView='need';
function stoneSchedule(now=Date.now()){return PCP.stoneCalendar(D,SNAP,now)}
function stoneChips(stones){
  if(!stones?.length)return '';
  return '<span class="agenda-gems">'+stones.map(s=>{
    const m=missCol(s.k),label=m.n&&m.s?'缺普通和异色':m.s?'缺异色':m.n?'缺普通':'已集齐';
    return `<button type="button" data-st-jump="${esc(s.k)}" aria-label="${esc(s.zh)} · ${label}，查看路线"><span class="gem-pair">${sprImg(s.mega||s.base,!m.n&&m.s)}<img loading="lazy" alt="" src="${esc(itemUrl(s.k))}"></span><span>${esc(s.zh)}<small>${label} ›</small></span></button>`;
  }).join('')+'</span>';
}
const stoneClock=t=>{const d=new Date(t+8*3600e3);const z=n=>String(n).padStart(2,'0');return `${z(d.getUTCMonth()+1)}-${z(d.getUTCDate())} ${z(d.getUTCHours())}:${z(d.getUTCMinutes())}`};
function stoneGate(reason){
  return '<section class="schedule84 focus699"><div class="stone-route699"><strong>'+esc(reason)+'</strong><button class="chip" data-t="story">去主线</button></div></section>';
}
function homeStones(){
  const gate=PCP.stoneCheck(null,'',SNAP).block;
  if(gate)return stoneGate(gate);
  const now=Date.now(),minute=Math.floor(now/60000);
  const hot=homeStoneCache,calendar=stoneSchedule(now);
  const reusable=hot?.calendar===calendar&&now>=hot?.at&&now<hot?.until;
  const rare=SNAP.buffs?.rare?.until>now,dex=SNAP.buffs?.dex?.until>now;
  if(reusable&&hot.snap===SNAP&&hot.view===homeStoneView&&hot.data===D.mega&&hot.minute===minute&&hot.rare===rare&&hot.dex===dex)return hot.html;
  const key=JSON.stringify([minute,homeStoneView,SNAP.story?.chapter,SNAP.stonePace108,SNAP.linkSide,SNAP.buffs?.rare?.until>now,SNAP.buffs?.dex?.until>now?SNAP.dexHere:null,SNAP.seed,SNAP.roam,SNAP.buffs,SNAP.wildGifts,SNAP.mega?.n,SNAP.mega?.q,SNAP.mega?.r,SNAP.story?.unlocked,SNAP.mega?.g,SNAP.mega?.s]);
  if(reusable&&hot.key===key&&hot.data===D.mega)return hot.html;
  const stones=(D.mega?.stones||[]).map(s=>{
    const g=!!PCP.ownCnt(SNAP.mega,s.k,false),sh=!!PCP.ownCnt(SNAP.mega,s.k,true);
    return {s,g,sh,done:g&&sh};
  });
  const more=new Map(),html=timetable84(stones,now,stoneClock,homeStoneView,more,undefined,calendar);
  let until=(minute+1)*60000;
  for(const v of Object.values(SNAP.roam?.at||{}))if(v?.until>now)until=Math.min(until,+v.until);
  homeStoneCache={key,minute,rare,dex,html,calendar,until,data:D.mega,more,at:now,snap:SNAP,view:homeStoneView};
  return html;
}
function forecastCard(){
  const stones=D.mega?.stones||[],{normal,shiny}=stoneCounts163(stones);
  return '<div id="pc-agenda"><details data-fold="schedule300" class="card"><summary>'+(stones.length&&!normal&&!shiny?'已完成 · 双色超级石':'超级石 · 未来 24 小时')+'</summary></details></div>';
}
function refreshHomeStones(){
  const el=document.getElementById('pc-agenda');
  if(!el||TAB!=='home'||!SNAP)return;
  const host=el.querySelector('[data-fold=schedule300]');
  if(!host?.open)return;
  const opened=new Set([...host.querySelectorAll('details[open]')].map(d=>d.dataset.fold));
  const agenda=homeStones();
  const previous=host.querySelector('section');
  if(previous&&previous.__homeStones===agenda)return;
  previous?.remove();
  host.insertAdjacentHTML('beforeend',agenda);
  const section=host.querySelector('section');
  if(section)section.__homeStones=agenda;
  for(const d of host.querySelectorAll('details'))d.open=opened.has(d.dataset.fold);
}
pcpEvery(()=>{
  if(TAB==='home'&&SNAP&&!document.hidden&&homeStoneCache?.minute!==Math.floor(Date.now()/60000))refreshHomeStones();
},60000);

function homeFlight(){
  const d=PCP.instruments(SNAP,WLOCK,Date.now());
  const id=WLOCK?.formId||WLOCK?.id;
  const task=(WQUEUE.wishes||[]).find(w=>w.owner===JSON.stringify(SNAP.seed));
  const target=d?.left!=null&&id?id:task?.id;
  const earnings=gainsNow(60);
  const current=target?(d?.left>0?'还差 '+d.left+' 只'+(d.eta?' · 预计 '+d.eta.clock:''):d?.left!=null?'等待结算':'按目标狙击'):'选择闪光目标';
  return `<div class="cockpit ${target||earnings?'':'quiet86'}">
    <button data-t="wild">${target?sprImg(target,true):'✦'} <span>${target?esc(nm(target))+' · ':''}${current}</span> ›</button>
    ${d&&target?PCP.instrumentHTML(d):''}
    <button data-t="gain">${earnings?'近 '+Math.round(earnings.mins)+' 分钟 · 经验 '+fN(earnings.exp)+(earnings.gold==null?'':' · 金币 '+fN(earnings.gold)):'收益记录'} ›</button>
  </div>`;
}
let sampleAt7=0,host7=null,hostKey7='',requested7=0;
let sharedSchedule216='';
function shareSchedule216(owner,c){
  const store=(globalThis.browser||globalThis.chrome)?.storage?.local;
  if(!owner||!store)return;
  const schedule=PCP.schedule83([c.task0??'mega',c.task1??'dex',c.task2??'xp',c.task3??'resources'],c.minutes);
  const prefs={rotate:c.rotate!==false,flash:c.flash!==false,back:c.back!==false,
    cap:Math.min(99,Math.max(0,Math.floor(Number(c.cap)||0))),mega:c.mega!==false,
    objective:c.objective,mode:c.earnMode,lines:c.line!==false&&c.rotate!==false&&D.xp&&SNAP?currentCandy().lines:null};
  const stamp=owner+JSON.stringify([schedule,prefs]);
  if(stamp===sharedSchedule216)return;
  sharedSchedule216=stamp;
  const failed=()=>{if(sharedSchedule216===stamp)sharedSchedule216=''};
  try{store.set({['pcp.schedule216.'+owner]:schedule,['pcp.settings454.'+owner]:prefs})?.catch(failed)}catch(_){failed()}
}
const config7=()=>{try{return JSON.parse(localStorage.getItem('pcp7-'+owner7()))||{}}catch{return {}}};
function style7(){
  const d=document.documentElement;
  d.dataset.skin=localStorage.getItem('pcp7skin')||'native';
  if(window.PCP_APPLY_PREF)window.PCP_APPLY_PREF({});
}
style7();
let waiting71=null,warning71='';
function currentQueue645(){
  return window.PCP_UI570?.passengerQueue645?.(SNAP,D,CFST.day,reserve172())||null;
}
// A preference update never starts the pilot or calls the team editor.
let lastOrder645='',desired645=null;
function updateOrder645(order){
  if(window.parent===window||!window.PCP_TK||!SNAP||SNAP.lockOnly)return;
  desired645={owner:owner7(),order};
  if(hostKey7!==owner7()||!host7?.on||!host7.rotate)return;
  const stamp=JSON.stringify([owner7(),host7.start,order]);
  if(stamp===lastOrder645)return;
  // A second tap can arrive before the first reply. Always send the final
  // preference in that case, even if it matches the older host status.
  if(!lastOrder645&&JSON.stringify(host7.order645||null)===JSON.stringify(order))return;
  lastOrder645=stamp;
  window.parent.postMessage({pcp:'pilot7',tk:window.PCP_TK,action:'queue645',owner:owner7(),start:host7.start,order645:order},'*');
}
function talk7(action){
  if(window.parent===window||!window.PCP_TK)return;
  // The long-running controller was removed. Keep a tiny stop/status bridge so
  // an older open panel can release its stale state without starting anything.
  const safe=action==='status'?'status':'stop';
  window.parent.postMessage({pcp:'pilot7',tk:window.PCP_TK,action:safe,owner:owner7()},'*');
}
pcpAppBus588.on(window,'message',e=>{
  const m=e.data;
  if(!SNAP||window.parent===window||e.source!==window.parent||!window.PCP_TK||m?.tk!==window.PCP_TK||m.pcp!=='pilot-state'||m.owner!==owner7())return;
  host7=m.state;hostKey7=m.owner;status74=m.health||null;
  if(m.reply==='queue645'){
    if(lastOrder645===JSON.stringify([m.owner,host7?.start,host7?.order645||null]))lastOrder645='';
    return;
  }
  if(!host7?.on||!host7.rotate)lastOrder645='';
  else if(desired645?.owner===m.owner&&TAB==='lv'&&trainingView==='endgame')updateOrder645(desired645.order);
  if(waiting71?.owner===m.owner&&(m.reply===waiting71.action||!!host7?.on===(waiting71.action==='start'))){
    warning71=m.error||'';waiting71=null;
  }else if(host7?.on)warning71='';
  if(TAB==='home'||TAB==='mega'||TAB==='rem')render();
});
pcpAppBus588.on(document,'change',e=>{
  const k=e.target.dataset?.pref7;if(!k||!SNAP)return;
  const value=e.target.type==='checkbox'?e.target.checked:e.target.value;
  if(k==='zoom'){applyPref({fit:'manual',scale:String(Math.round(+value*100))});savePref();return}
  if(['skin'].includes(k)){localStorage.setItem('pcp7'+k,value);style7();return}
  const prefs={...config7(),[k]:value};
  if(k==='objective'&&value!=='custom'){
    const [,flash,mega,rotate]=PCP.presets8[value];
    Object.assign(prefs,{flash,mega,rotate,back:true,line:rotate,hours:value==='sleep'?8:prefs.hours});
  }
  if(prefs.objective!=='auto'&&['flash','mega','rotate','back','line'].includes(k))prefs.objective='custom';
  localStorage.setItem('pcp7-'+owner7(),JSON.stringify(prefs));
  shareSchedule216(owner7(),prefs);
  if(k==='reserve')shareReserve429();
  if(['nightSlots301','slotIdle164','earnMode','reserve','both','objective','flash','mega','rotate','back','line','task0','task1','task2','task3','minutes'].includes(k))render();
});
function auditRecord7(event){
  if(!SNAP||!owner7()||SNAP.lockOnly)return;
  const key='pcp7-history-'+owner7();
  try{
    const old=localStorage.getItem(key),now=Date.now(),log=PCP.audit7(SNAP,JSON.parse(old),now);
    if(event&&!log.events.some(x=>x.id===event.id&&now-x.t<86400000))log.events.push({...event,t:now});
    const data=JSON.stringify(log);if(old!==data)localStorage.setItem(key,data);
    return log;
  }catch{return null}
}
pcpAppBus588.on(document,'click',e=>{
  const b=e.target.closest?.('[data-pilot7]');if(!b||!SNAP)return;
  if(b.dataset.pilot7==='tower'){
    const base=SNAP.tower?.bestFloor||0;
    auditRecord7({id:'tower'+base,kind:'tower',base});render();return;
  }
  if(waiting71?.owner===owner7())return;
  talk7(b.dataset.pilot7);render();
});
function history7(){
  const h=auditRecord7();if(!h)return '';
  const cur=PCP.sessionStats(SNAP),list=h.samples;
  return `<section class="v7-panel"><strong>训练记录 · 本机</strong>${[1,8,24].map(hours=>{
    const from=list.find(x=>x.time>=Date.now()-hours*3600000-300000);
    if(!from)return '';
    const mins=Math.floor((Date.now()-from.time)/60000);
    if(mins<5)return '';
    return '<p>近 '+mins+' 分 · 野怪 '+(cur.wild-from.wild)+' · 异色形态变化 '+(cur.shiny-from.shiny)+' · 石 '+(cur.stones-from.stones)+' · 产蛋 '+(cur.eggs-from.eggs)+'</p>';
  }).filter((x,i,a)=>a.indexOf(x)===i).join('')||'<p>首次记录后约 5 分钟可以比较。</p>'}
  ${h.events.slice(-5).reverse().map(x=>'<p>'+PCR.HM(x.t)+' · '+esc(x.kind==='tower'?'对战塔原纪录 '+x.base:x.kind==='story'?x.label:'糖果工厂预计 '+x.expected+' 层')+' · '+({expired:'未确认',cleared:'已通过',record:'新纪录 '+Number(x.actual),result:'实战 '+Number(x.actual)+' 层'}[x.closed]||'等待存档确认')+'</p>').join('')}
  <small>仅记录观察到的变化。通关不代表推荐队伍的实测胜率。</small></section>`;
}
function select7(key,values,sel,label){
  return `<label>${label} <select data-pref7="${key}">${Object.entries(values).map(([v,t])=>'<option value="'+v+'" '+(String(sel)===v?'selected':'')+'>'+t+'</option>').join('')}</select></label>`;
}
const check7=(k,t,on)=>'<label><input type="checkbox" data-pref7="'+k+'" '+(on?'checked':'')+'> '+t+'</label>';
const guide96=[
  ['怎么用','手动练级页按当前存档比较地图和队伍，结果只供参考。需要实际开始时，请回到游戏页面手动操作。'],
  ['闪光预约','先在闪光页设置目标，预约会保留。重要目标会在 HUD 和首页提示。'],
  ['刷石排队','规划页列出缺石目标、预计路线和队伍。进入游戏后请手动切图、选队和开战。'],
  ['首领规划','悬浮条显示还需多少场和预计耗时。首领页列出胜率和所有已算队伍的秒数，标出最快队伍。切图、选队和开战请在游戏里确认。']
];
function manual96(){return '<details class="more-home" data-fold="guide96"><summary>手动练级与规划说明</summary></details>'}
function guideBody163(){
  return guide96.map(([title,...lines],i)=>
    '<details data-fold="guide96-'+i+'"><summary>'+esc(title)+'</summary>'+lines.map(t=>'<p>'+esc(t)+'</p>').join('')+'</details>').join('');
}
function shift83(c){
  if(c.objective!=='auto')return '';
  const defaults=['mega','dex','xp','resources'],chosen=defaults.map((k,i)=>c['task'+i]??k);
  const {tasks,minutes}=PCP.schedule83(chosen,c.minutes);
  return '<div class="v7-bar">'+chosen.map((k,i)=>select7('task'+i,{'':'跳过',...PCP.tasks83},k,'第 '+(i+1)+' 项')).join('')+
    select7('minutes',{15:'15 分钟',30:'30 分钟',60:'1 小时',120:'2 小时'},minutes,'每项')+'</div><p style="color:var(--mint)">'+
    (chosen.some(Boolean)?'循环':'全空，使用默认')+' · '+tasks.map(k=>PCP.tasks83[k]).join(' → ')+'</p>';
}

function pilotLeft105(ms){
  const n=Math.max(0,Math.ceil(ms/60000));
  return n>=60?Math.floor(n/60)+' 小时'+(n%60?' '+(n%60)+' 分':''):n+' 分钟';
}
function cockpitPlan105(p,now){
  const host=p.state105||{},auto=p.objective==='auto',mode=p.objective;
  const {tasks,minutes}=PCP.schedule83(p.tasks,p.minutes),span=minutes*60000;
  const slot=Math.max(0,Math.floor((now-p.start)/span));
  const next=p.start+(slot+1)*span,plan=auto&&p.plan?.slot===slot||!auto&&p.earn162&&p.plan?.until>now?p.plan:null;
  const label=k=>PCP.tasks83[k]||PCP.presets8[k]?.[0]||'当前训练';
  const chapter=id=>D.wild?.ch?.find(c=>c.i===id)?.label||PCFarm150.chapter162(id)?.label||'';
  const here=host.chapter??SNAP.story?.chapter;
  const where=chapter(here);
  const target=auto?label(plan?.task||tasks[slot%tasks.length]):label(mode);
  const hint={mega:'优先清单里的缺石，再看同图收益',dex:'选择能补普通图鉴的地图',xp:'按实测经验挑选练级图',home:'留在原图继续训练',resources:'按实测金币净增选图',
    mixed:'预约闪光优先，空档补石和练级',sleep:'等待闪光窗口，空档轮换练级队员',flash:'检查可补的稀有异色',story:'在已解锁的地图练级备战',custom:[p.mega?'补石':'',p.flash?'补闪':'',p.rotate?'轮换队员':''].filter(Boolean).join('、')||'保持当前队伍和地图'};
  const skipped=(plan?.skipped||[]).map(x=>x.why).filter(Boolean);
  let doing=auto&&!plan?'正在选图':target;
  let why=plan?.reason||hint[plan?.task||mode]||'按所选顺序检查可执行的任务';
  if(skipped.length)why=skipped.join('，')+'，转为'+label(plan.task)+(plan.reason?' · '+plan.reason:'');
  if(plan&&plan.ci!==here)doing='计划前往 '+(chapter(plan.ci)||target);
  const note=String(p.note||'');
  const raid=/最佳出战队|核对推荐队伍|进入团战|正在打 ·|未开战|未确认进入/.test(note);
  let wait=false;
  if(p.wait96){
    wait=true;doing='暂缓切图';why=p.wait96;
  }else if(host.hunt){
    doing='闪光狙击 · '+nm(host.hunt);why='保护当前目标，结算后再检查挂机计划';
  }else if(host.reset){
    const gem=D.live?.gz?.[host.reset];doing=gem?'刷取 '+gem:'自动重置中';why='先完成手动任务，管家不切图';
  }else if(host.idle){
    doing=host.idle;why='等待下一项可用任务';
  }else if(raid){
    doing=note;why='清单团战优先';
  }else if(/暂停|等待结算|未确认|暂缓|无战斗进度|未完成/.test(note)){
    wait=true;doing='等待复查';why=note;
  }else if(!auto&&note&&!/管家已开启|监测中/.test(note)){
    doing=note;
  }
  const pending=auto&&next<p.end;
  const follow=p.night301?(plan?.task==='mega'?PCR.HM(plan.until)+' 前回巨人洞窟':'有闪先狙击，空闲时补 Mega 石'):plan?.carry&&plan.until<Math.min(auto?next:p.end,p.end)?PCR.HM(plan.until)+' 复查练级图':pending?PCR.HM(next)+' 检查 '+label(tasks[(slot+1)%tasks.length]):PCR.HM(p.end)+' 结束，保留预约';
  const row=(name,value)=>'<div><dt>'+name+'</dt><dd>'+esc(value)+'</dd></div>';
  const progress=100*Math.max(0,Math.min(1,(now-p.start)/Math.max(1,p.end-p.start)));
  return `<div class="pilotProgress105" aria-hidden="true"><i style="width:${progress.toFixed(1)}%"></i></div>
    <dl class="pilotRows105${wait?' hold105':''}">${row('当前',doing)}${where?row('地图',where):''}${row('原因',why)}${row('接着',follow)}</dl>
    ${p.raidLock96?'<small>已有闪光预约，暂不进入清单团战</small>':''}`;
}
// The shared timer updates the small countdown in place. Only ask for a
// new snapshot on a visible active dashboard, never rerun route search here.
pcpEvery(()=>{
  if(TAB!=='home'||!SNAP||!host7?.on||hostKey7!==owner7())return;
  const el=document.querySelector('[data-remaining105]');if(!el)return;
  const now=Date.now(),value='还剩 '+pilotLeft105(host7.end-now);
  if(el.textContent!==value)el.textContent=value;
  if(now-requested7>=30000){requested7=now;talk7('status')}
},10000);
function routeReceipts108(owner){
  const rows=hostKey7===owner&&status74?.routes108;
  const runtime=hostKey7===owner&&status74?.runtime20;
  let trace='';
  if(runtime&&Array.isArray(runtime.events)){
    const actors={wild:'闪光狙击',travel:'切图',reset:'自动重置',hunt:'指定狙击',loops:'取消循环',
      'ug-dispatch':'地下派遣','set-team':'换队',manualRaid90:'手动团战',mega87:'团战',slots164:'老虎机',cycle166:'游戏城',trade72:'交换'};
    const sync=runtime.busy?'正在读档':runtime.readError||(runtime.applied===runtime.requested&&runtime.applied?'存档已同步':'等待读档');
    const mode=({economy:'省电挂机',watch:'仅锁闪',normal:'普通'})[runtime.mode]||'';
    trace='<details data-fold="runtime20"><summary>操作记录 · '+esc(mode+' · '+sync)+'</summary><div class="pilotLog105">'+
      '<p>'+esc((runtime.task||'')+' 读档进度 '+runtime.applied+'/'+runtime.requested+(runtime.fallback?' · 备用读档':'')+(runtime.recoveries?' · 已切换备用 '+runtime.recoveries+' 次':''))+'</p>'+
      (runtime.session?.lastStop?'<p>'+esc('上次中断 · '+runtime.session.lastStop)+'</p>':'')+
      (runtime.queued?'<p>有更新的存档等待读取</p>':'')+
      runtime.events.map(e=>'<p>'+esc(PCR.HM(e.at)+' #'+e.serial+' '+(actors[e.who]||e.who)+' · '+e.reason)+'</p>').join('')+'</div></details>';
  }
  if(!Array.isArray(rows)||!rows.length)return trace;
  const label=ci=>D.wild?.ch?.find(c=>c.i===ci)?.label||PCFarm150.chapter162(ci)?.label||(Number.isInteger(ci)?'章节 '+ci:'—');
  return trace+'<details data-fold="pilot-routes108"><summary>最近切图 · '+esc(rows[0].outcome)+'</summary><div class="pilotLog105">'+rows.map(r=>
    '<p><b>'+esc(dateCN(r.at).slice(5)+' '+PCR.HM(r.at)+' · '+r.reason)+'</b><br>'+esc(label(r.from)+' → '+label(r.to)+(r.kind==='restart'?' · 重开':'')+' · '+r.outcome)+'</p>').join('')+'</div></details>';
}
// Static UI only. A new save, clock second or change in local reservations
// invalidates the preview. Live routing still checks every UID independently.
let trainingView165;
function training162(active,p,c,now){
  if(active&&!p.earn162)return '';
  const inputs=active?p.earn162:PCFarm150.read162(owner7(),c.earnMode);
  const period=active&&p.objective==='auto'?p.minutes||30:60;
  // Keep the time-sensitive berry calculation live. Only reuse the displayed forecast
  // for the current planner snapshot, never in the actual game scheduler.
  const preview=inputs.mode==='smart'&&SNAP.items&&SNAP.story?.unlocked>=101;
  const day=preview?PCP.ugDate(now):null;
  const phase=preview&&PCP.wildPhaseAt(now)==='night'?22:12;
  const stock=preview?PCFarm150.berryChoice208(SNAP,now,day,phase):null;
  const stamp=JSON.stringify([preview?[day,phase,stock?.ci,stock?.counts,stock?.target,stock?.net,PCP.raidGuard106(SNAP,day).held]:Math.floor(now/1000),
    period,!!active,inputs,SNAP.release106,SNAP.team,SNAP.under?.slots?.map(x=>x?.mons),SNAP.candy?.run?.mons]);
  if(trainingView165?.s===SNAP&&trainingView165.stamp===stamp)return trainingView165.html;
  const menu=active?'<b>'+esc(PCFarm150.modes162[inputs.mode]||'练级')+'</b>':select7('earnMode',PCFarm150.modes162,inputs.mode,'练级选图');
  const html='<div class="earn162">'+menu+(active?'':'<details data-fold="earn-preview699"><summary>地图收益与树果缺口</summary>')+
    PCFarm150.preview162(SNAP,inputs,now,period)+'<button type="button" data-t="farm">比较地图收益，记录推币收入 ›</button>'+(active?'':'</details>')+'</div>';
  trainingView165={s:SNAP,stamp,html};return html;
}
function dashboard7(day){
  const owner=owner7(),legacy=owner&&owner===hostKey7?host7:null;
  if(owner&&Date.now()-requested7>30000){requested7=Date.now();talk7('status')}
  const stale=legacy?.on||legacy?.interrupted||legacy?.cycle166||legacy?.slots164;
  const shown=new Set(day.actions.slice(0,3).map(a=>a.tab));
  const links=[['farm','手动练级'],['bosses','传说首领']];
  if(window.PCP_UI570?.dailyCockpit&&!day.eggs)links.unshift(['breed','饲育屋']);
  return `<section class="v7-panel cockpit7 plannerHome782" aria-label="常用功能直达">
    ${stale?'<span class="pill warn">旧挂机状态已停用</span>':''}
    ${warning71?'<p role="alert">'+esc(warning71)+'</p>':''}
    <div class="plannerHome782-actions">${links.filter(([tab])=>!shown.has(tab)).map(([tab,label])=>
      '<button type="button" class="chip" data-t="'+tab+'">'+label+'</button>').join('')}<button type="button" class="chip" data-game2111>游戏城</button></div>
    ${manual96()}
  </section>`;
}
function megaRoad7(complete=false){
  if(!D.wild||!D.live)return '';
  const both=config7().both,r=complete?[]:(rock105().combos||[]).filter(x=>both||x.keys.every(k=>missCol(k).n&&missCol(k).s));
  return `<section class="v7-panel"><div class="v7-line"><strong>同图补石</strong>${check7('both','普通和异色都补',both)}</div>
  <small>按当前条件估算首小时缺石收益，含沿途训练家。没有速度时按百场比较。</small>
  ${r.slice(0,5).map(x=>'<div class="v7-line"><span>'+esc(x.label)+' · '+x.keys.length+' 种 <b>≈ '+stoneRate108(x)+'</b></span>'+travelButton(x.ci)+'</div>').join('')||'<p>当前无可刷缺石。</p>'}</section>`;
}
function breedPlan107(s,F,windows){
  const team=new Set((s.team||[]).map(String)),reserved=new Set((PCP.raidGuard106?.(s)?.held||[]).map(String));
  const mons=s.mons||[],pen=mons.filter(m=>m.w==='pension'&&!m.penSupport);
  const available=m=>m.w==='pension'||m.w==='box'&&!team.has(String(m.u))&&!reserved.has(String(m.u))&&
    !(s.linkSide&&typeof m.link89==='boolean'&&m.link89!==(s.linkSide==='to'));
  const ditto=s.pen734?PCP.pickPensionDitto678(s).mon:pen.find(m=>+m.i===132)||mons.find(m=>+m.i===132&&available(m));
  const slots=s.penSlots107;
  if(!slots)return ['同步饲育屋','读取已开放的寄养位后再排亲本。'];
  if(s.pen734&&!s.client641&&!ditto&&s.pen734.aid.length>=s.pen734.open)return ['辅助位已满','等辅助宝可梦可以领回后，再把百变怪放进辅助位。'];
  if(!s.pen734&&slots<2)return ['还需开放第二个寄养位','百变怪和产蛋亲本各占一个位置。'];
  if(!ditto)return [mons.some(m=>+m.i===132)?'先让百变怪空闲':'还缺百变怪',s.client641?'普通百变怪放产蛋位，异色百变怪放辅助位才有加成。':s.pen734?'百变怪放辅助位，产蛋亲本放寄养位。':'百变怪要和产蛋亲本一起寄养。'];
  if((s.eggs||[]).length>=(s.incubators||1))return ['先腾出一个孵化位','满槽时暂停产蛋。'];
  const rows=[],layers=new Set(),first=PCP.pichu.firstEggs749(s,windows,D.wild?.key);
  for(const f of F.families.values()){
    for(const m of f.parents)if(m.w==='pension')layers.add(String(m.u));
    if(F.seen.has(f.base))continue;
    for(const m of f.parents){
      if(!available(m))continue;
      const n=first[m.s?1:0];
      rows.push({m,id:f.base,n,known:f.known,change:+(m.w!=='pension')});
    }
  }
  if(!rows.length)return ['暂无空闲亲本能直接补基础异色','下方家族列表还可查进化分支。'];
  rows.sort((a,b)=>(a.n||Infinity)-(b.n||Infinity)||Number(a.known)-Number(b.known)||
    +!!b.m.s-+!!a.m.s||a.change-b.change||a.id-b.id);
  const {m,id,n,change}=rows[0],need=Math.max(0,pen.length+change+ +(!s.pen734&&ditto.w!=='pension')-slots);
  layers.delete(String(m.u));
  const hints=[nm(id)+'蛋'+(n?' · 预计第 '+n+' 枚新蛋出异色':' · '+(m.s?'异色':'普通')+'亲本')];
  if(need)hints.push('先腾出 '+need+' 个寄养位');
  if(layers.size)hints.push('另有 '+layers.size+' 只候选，指定目标时只留这一只产蛋');
  if([25,26].includes(+m.i))hints.push('有机会改出刺刺耳皮丘');
  return [(change||ditto.w!=='pension'?'配对':'保持配对')+' · 百变怪 ＋ '+(m.s?'✨ ':'')+nm(m.i),hints.join('。')];
}
function breed7(){
  if(D.breed?.shiny&&D.species)advise105(...breedPlan107(SNAP,familyIndex(),PCP.eggWindows(SNAP)));
  return '';
}
function trip7(result){
  const waves=new Map();
  for(const r of result?.route||[])if(r.team?.length===3&&r.seconds>0){
    const w=waves.get(r.wave)||{n:0,seconds:0};w.seconds=Math.max(w.seconds,r.seconds);w.n++;waves.set(r.wave,w);
  }
  if(!waves.size)return '';
  return '<p>从空闲开始，按轮并行、立即续派 · '+[8,24].map(h=>{
    let rem=h*3600,n=0;for(const w of waves.values()){rem-=w.seconds;if(rem<0)break;n+=w.n}
    return h+' 小时内预计完成 '+n+' 场';
  }).join(' · ')+'</p>';
}
function coach7(){
  const c=config7(),p=hostKey7===owner7()&&host7?.on?host7:null;
  const lines=(p?p.lines:c.line)?C.YELLOW:null;
  const order=p?C.passengerOrder645(SNAP,p.order645):currentQueue645();
  const change=C.pilotPassengers162(SNAP,lines,t=>C.teamLegal(t,C.BOSSRULE.plain),false,order);
  return `<section class="v7-panel"><strong>自动换人预览 · 保留首位</strong><small>${order?'先带培养队列里符合条件的成员，再按收藏和评分补位。':'收藏优先，同组按潜力 70% ＋ 培养 30% 排。'}跳过占用及保留成员。</small><p>${change?change.changes.map(r=>'第 '+(r.j+1)+' 位 · '+esc(nm(r.from))+' → '+(r.queued?(r.shiny?'异色 ':'普通 '):'')+esc(nm(r.to))+(r.queued?' · 培养队列':r.priority==null?' · 暂无评分':' · 潜力 '+r.base.toFixed(1)+' / 培养 '+r.training.toFixed(1)+' / 综合 '+r.priority.toFixed(1))).join('<br>'):'暂无符合条件的替换'}</p>
  ${select7('reserve',{0:'不保留',5:'5 颗',10:'10 颗',20:'20 颗',50:'50 颗'},c.reserve||0,'喂糖方案保留神奇糖果')}</section>`;
}

function storyFarm8(){
 const farm=C.storyBestFarm(SNAP,D.farm,D.live)[0];
 return farm?D.wild.ch.find(x=>x.label===farm.place&&x.i<=SNAP.story.unlocked)?.i:null;
}
function week8(){
  const days=hostKey7===owner7()?status74?.days||[]:[];
  if(!days.length)return '<p>在游戏前台连续停留约一分钟后开始记录。</p>';
  const daily=new Map();
  for(const d of days){
    const a=daily.get(d.day)||{xp:0,ms:0,gold:0,n:0,stones:0,shiny:0};
    for(const k in a)a[k]+=d[k];
    daily.set(d.day,a);
  }
  const peak=Math.max(1,...[...daily.values()].map(x=>x.xp));
  return [...daily].reverse().map(([day,x])=>`<div class="line8"><b>${esc(day.slice(5))} · ${Math.round(x.ms/60000)} 分</b>　经验 ${fN(x.xp)}<progress max="${peak}" value="${x.xp}"></progress>金币 ${fN(x.gold)} · 持有 ${x.n>=0?'+':''}${x.n} · 异色 ${x.shiny} · 石 ${x.stones}</div>`).join('')+
   ['xp','gold'].map(k=>'<h4>'+ (k==='xp'?'队伍经验':'金币净增')+' / 小时</h4>'+PCP.rank8(days,k).slice(0,3).map(r=>'<p>'+esc(D.wild.ch.find(c=>c.i===r.ci)?.label||'未知')+' · '+fN(Math.round(r.rate))+' <small>'+Math.round(r.ms/60000)+' 分'+(r.ms<600000||r.wild<20?' · 样本少':'')+'</small>'+travelButton(r.ci)+'</p>').join('')).join('')+
   '<small>按游戏日汇总最近七天。仅计连续同章采样，经验含喂糖，金币含买卖，持有量为净变化。</small>';
}
let cache8;
function routes8(){
  const now=Date.now(),key=[owner7(),SNAP.story.unlocked,SNAP.dexCaught?.join(),SNAP.dexShiny?.join(),Math.floor(now/60000),SNAP.wildPace?.ms].join('|');
  if(cache8?.key!==key)cache8={key,data:PCP.atlas8(SNAP,D,now)};
  return cache8.data;
}
function map8(){
  const {maps,best}=routes8();
  const rare=[...best].filter(([id,r])=>r.p<.001&&!SNAP.dexShiny?.includes(id)).sort((a,b)=>a[1].p-b[1].p);
  return '<h4>当前天气 · 每百遇预计新增图鉴</h4>'+maps.filter(x=>x.count).slice(0,3).map(x=>'<p>'+esc(x.label)+' · '+x.expected.toFixed(2)+' 种 '+travelButton(x.ci)+'</p>').join('')+
    '<h4>当前可遇 · 最佳章节仍低于千分之一</h4>'+(rare.slice(0,12).map(([id,r])=>'<p>'+sprImg(id,true)+esc(nm(id))+' · 约 1/'+Math.round(1/r.p)+(r.shiny?' · 普通 '+r.normal.grade+' / 异色 '+r.shiny.grade:'')+travelButton(r.ci)+'</p>').join('')||'暂无缺失目标')+
    '<p>按路线野怪数加权，假设当前条件不变、单球捕获。按自然捕获平均耗时分级，C 到 SSS 分界为 1、3、10、30、100 小时。未测速时不分级。特殊解锁和实际捕获设置需另核对。</p>';
}
function focus8(){
 const ch=D.wild.ch.find(x=>x.i===SNAP.story?.chapter),g=gainsNow(60);
 if(!ch)return '';
 const r=ch.routes.find(x=>x.wild&&PCP.wildRouteActive(x,Date.now()));
 const sky=r&&PCP.wildSky(ch.i,r.nm,r.indoor,Date.now(),SNAP.roam,D.wx);
 const tile=PCP.dailyTiles(SNAP,Date.now())[0];
 const task=WLOCK?['wild','查看狙击']:tile?[tile.tab,tile.icon+' '+tile.name+(tile.max?' 余'+tile.value:' '+tile.value)]:['story','主线备战'];
 return `<div class="focus8"><div class="v7-line"><b>${esc(ch.label)} ${({rain:'🌧',storm:'⛈',sun:'☀️',snow:'❄️',breeze:'🍃',gale:'🌪'})[sky]||''}</b><button data-t="${task[0]}">${esc(task[1])} ›</button></div>
 ${g?'<div class="metrics7">'+[['经验',g.expH],['净金币',g.goldH],['入盒',g.caught.length*60/g.mins],['石',g.megas.length*60/g.mins]].map(([k,v])=>'<span>'+k+'/时<b>'+ (v==null?'—':fN(Math.round(v)))+'</b></span>').join('')+'</div>':''}</div>`;
}
function lineup95(expanded=false){
  if(!D?.taste?.rules||!D.bloc?.sp)return '';
  const active=SNAP.cur&&SNAP.zoneRoad?.length;
  const team=(active?SNAP.zoneRoad:SNAP.team||[]).slice(0,6).map(monBy).filter(Boolean);
  if(!team.length)return '';
  const stats=D.taste.rules.stats;
  const rows=team.map(m=>{
    const plan=PCP.plan98(m,!!SNAP?.client640),v=PCP.careStatus95(m,SNAP,D,plan);
    if(!expanded)return {v};
    const flavor=v.goal.idle?'暂时保留口味':v.full?'主攻已满 · 保留口味':v.flavor||v.minus?'保留口味 · 补'+stats[v.goal.plus]:('加'+stats[v.goal.plus]+'、减'+stats[v.goal.minus]);
    const moves=v.clean?'技能 ✓':!v.known?'技能未评估':v.left?'待调 '+v.left+' 招':'技能有变化';
    return {v,html:'<div style="padding:5px 0;border-top:1px solid #ffffff1c"><b>'+esc(nm(m.i))+'</b> · '+flavor+' · '+moves+(v.known?'<br><small>技能方案 · '+esc(plan.boss)+'</small>':'')+'</div>'};
  });
  const n=rows.filter(x=>x.v.ready).length;
  return '<details class="card" data-fold="lineup95"><summary style="color:'+(n===team.length?'#78eacb':'#c9def7')+'">'+(active?'出战队':'主队')+' · 彩虹糖与技能 '+(n===team.length?'✓ 全部达标':n+'/'+team.length+' 达标')+'</summary>'+
    (expanded?rows.map(x=>x.html).join('')+'<small>彩虹看加减方向，喂满另标。首领和对战塔共用一套技能。</small>':'')+'</details>';
}
const budget106=PCDecisions.makeBudget(C.ugBudget106);
function price106(result){return budget106(SNAP,result,Number(config7().reserve)||0,D)}
function name106(x){
  const m=monBy(x.u);
  return m?(m.s?'✨ ':'')+nm(m.i)+(x.kind==='rank'?' · 升 '+(m.r+1)+' 阶再练满':' · 练到 100 级'):x.txt;
}
const size106=n=>n>0&&n<.005?'<0.01':n.toFixed(2);
function route106(day,extras){
  const {guard,latest,raidBack,back,dueOnly,best,wild,candy,eggs,goal,end,raid}=day;
  const target=wild.first||wild.wanted;
  const pay=goal==='direct'?'传说晶洞':PCP.ugGoals[goal];
  const battle=raid?(raid.assigned?'原队':'自有候选')+(raid.win===1?'模拟全胜':'模拟胜率 '+(raid.win>.999?'>99.9':raid.win>0&&raid.win<.001?'<0.1':+(raid.win*100).toFixed(1))+'%')+
    (raid.steps?' · 平均 '+raid.steps.toFixed(1)+' 次行动':'')+(/捕获/.test(guard.stage)?' · 捕捉另算':''):'';
  const timing=latest>=end&&latest?'主力赶不上，查看替补':latest?'主力约 '+BJ(latest)+' 归队':
    guard.held.length?'已留 '+guard.held.length+' 只':guard.released?'允许主力下矿':'先确认出战队';
  const names={
    catch:[SNAP.rst?.battleShiny?'先完成当前异色战':target?'先守 '+wildName(target.formId||target.id):'守住本期异色',
      !SNAP.rst?.battleShiny&&wild.left>0?'还差 '+wild.left+' 只 · 结算后继续下一项':'等游戏保存捕获结果'],
    return:[(dueOnly?'查看到时的 ':'领回 ')+back+' 支地下队',dueOnly?'有 '+dueOnly+' 队到时，奖励以实际领取为准':raidBack?'团战成员已归来，领回后再配队':'领回后再分配空闲队员'],
    raid:[nm(guard.id)+' · '+guard.stage, timing+' · '+BJ(end)+' 截止'+(battle?'。'+battle:'')],
    daily:['闪光团体战'+(day.dailyId?' · '+nm(day.dailyId):''),'今天还能捕获 1 只，先看队伍和好友支援'],
    running:['继续糖果工厂','按实收奖励更新今天的培养预算'],
    dispatch:[best?'先看 '+(BIOME[best.b]||best.b)+' · '+best.start+' 层起':'比较地下队 · 今日余 '+ugView().runs+' 趟',best?(day.ordered?'按当前顺序估算，':'')+'自有队预计 '+pay+' '+PCP.ugAmount(goal,best.value)+(Number.isFinite(best.seconds)&&best.seconds>0?' · 约 '+fmtDur(best.seconds):'')+'。选队时再核对好友名额':'按'+pay+'比较收益，选队时再核对好友名额'],
    factory:['糖果工厂 · 剩 '+candy.left+' 次','查看今日属性和推荐出场顺序'],
    bloc:[SNAP.bloc?.run?'继续宝可方块':'宝可方块 · 剩 '+(day.bloc?.left||0)+' 次','查看今天的首领、口味和队伍'],
    egg:['领取 '+eggs+' 枚蛋','腾出位置继续生蛋'],
    book:['查看闪光队列',target?wildName(target.formId||target.id):'选择未收集目标'],
    stone:['刷缺少的超级石','查看当前限时与兼刷路线'],
    sync:['打开地下探险','先同步今日区域、次数和已用成员'],
    dex:['查看异色图鉴缺口','优先补还没有异色的家族']
  };
  const list=day.actions.slice(0,3);
  if(!list.length)return '<div class="route106"><small>暂时没有优先待办</small></div>';
  return '<div class="route106">'+list.map(({kind,tab},i)=>{
    const [title,hint]=names[kind],tag=kind==='raid'?'data-live105':'data-t="'+tab+'"';
    const urgent=i&&kind==='raid'?BJ(end)+' 截止':i&&kind==='return'&&raidBack?'领回后可配团战队':'';
    return `<button type="button" ${tag} data-todo727="${kind}" class="${i?'after106':'focus105'}"><span class="index106">${['现在','随后','再做'][i]}</span><span><b>${esc(title)}</b>${!i||urgent?'<small>'+esc(urgent||hint)+'</small>':''}${extras?.has(tab)?'<small class="merged2113">'+esc(extras.get(tab))+'</small>':''}</span><span aria-hidden="true">›</span></button>`;
  }).join('')+'</div>';
}
function teamNotes542(day){
  const {best,goal,training,raid,guard}=day;
  if(!best&&!raid)return '';
  const members=ids=>ids.map(monBy).filter(Boolean).map(m=>(m.s?'✨':'')+nm(m.i)).join('、');
  const row=(label,line)=>'<div><b>'+esc(label)+'</b><small>'+esc(line)+'</small></div>';
  const amount=n=>(goal==='direct'?'传说晶洞':PCP.ugGoals[goal])+' '+PCP.ugAmount(goal,n);
  let body='';
  if(raid){
    const result=raid.win===1?'4,000 场模拟全胜'+(raid.steps?'，平均 '+raid.steps.toFixed(1)+' 次行动':''):
      '4,000 场模拟赢 '+Math.round(raid.win*4000)+' 场';
    body+=row(nm(guard.id)+' · '+(raid.assigned?'当前队伍':'自有候选'),members(raid.team)+'。'+result+(/捕获/.test(guard.stage)?'。战斗胜率不代表捕捉率':''));
  }
  if(best){
    const depth=Number.isFinite(best.floor)?'，预计到 '+best.floor.toFixed(1)+' 层':'';
    body+=row((BIOME[best.b]||best.b)+' · 自有队',members(best.team)+'。从 '+best.start+' 层起'+depth+(day.ordered?'，按当前顺序估算':'，预计')+amount(best.value)+
      (Number.isFinite(best.seconds)&&best.seconds>0?'，约 '+fmtDur(best.seconds):'')+'。选队时再核对可借好友和剩余次数。');
    if(training)body+=row('培养预估',name106(training)+'，本趟预计多得'+amount(training.gain)+'。'+(training.cost?training.cost+'。':'')+(guard.active?'团战主力优先，':'')+'未用糖。');
  }
  return '<details class="basis542" data-fold="basis542"><summary>队员与收益'+(training?' · 有培养建议':'')+'</summary>'+body+'</details>';
}
function guardCard106(g){
  if(!g.active)return '';
  const names=g.ids.map(id=>ugView().byUid.get(id)).filter(Boolean).map(m=>nm(m.i));
  const title=g.held.length?'已为 '+nm(g.id)+' 留 '+g.held.length+' 只':g.released?'本阶段可下矿或进糖厂':'还没选定本期团战队';
  const info=g.ids.length?names.join('、'):'先在团战页把队伍放入游戏，才会留队。';
  return `<div class="hold106"><b>${esc(title)}</b><small>${esc(info)}</small><div><button class="chip" data-live105>查看团战</button>
    ${g.token?`<button class="chip" data-release106="${esc(g.token)}">${g.released?'恢复留队':'本阶段允许下矿和进糖厂'}</button>`:''}</div></div>`;
}
function investment106(result,goal){
  const budget=price106(result);if(!budget)return '';
  const {picks,pending,gain,stock,left,reserve,truncated}=budget;
  const label=goal==='direct'?'直掉晶洞':PCP.ugGoals[goal],total=result.totals?.[goal];
  const candyUsed=Object.entries({big:'特大',xl:'XL',m:'M',s:'S',rare:'神奇糖果'}).filter(([k])=>stock[k]>left[k]).map(([k,v])=>v+' × '+(stock[k]-left[k])).join(' · ');
  const hint=activeRaid105().active?'本期团战未完成，先核对主力用糖。以下按可用库存预演。':'每队最多选一项，固定队友和起点。';
  const extra=pending.find(x=>!picks.some(p=>p.u===x.u&&p.gain>=x.gain));
  const farm=extra?.shortXp>0&&D.farm&&D.live?C.storyBestFarm(SNAP,D.farm,D.live)[0]:null;
  const wait=farm?.xpPerHour>0?' · 单独按现有库存补经验约 '+Math.ceil(extra.shortXp*60/farm.xpPerHour)+' 分钟（'+farm.place+'，不含外派、补宝石和切图）':'';
  return `<div class="invest106"><div class="invHead106"><b>${picks.length?'先练这 '+picks.length+' 只':'先留资源'}</b>${gain>0?`<strong>${esc(label)} +${esc(size106(gain))}</strong>`:''}</div>
    ${picks.length&&Number.isFinite(total)?`<p>剩余计划预计 ${esc(size106(total))} → <b>${esc(size106(total+gain))}</b></p>`:''}
    ${picks.map((x,i)=>`<div class="investLine106"><b>${i+1}. ${esc(name106(x))}</b><span>+${esc(size106(x.gain))}</span><small>${esc(BIOME[x.b]||x.b)} · ${esc(x.cost)}</small></div>`).join('')}
    ${picks.length?`<small>合计用糖 · ${esc(candyUsed)}<br>神奇糖果余 ${left.rare} 颗${reserve?'，含预留 '+reserve+' 颗':''}</small>`:'<small>现有资源下，未找到可直接练满并增加收益的方案。</small>'}
    ${extra?`<p class="short106">下一目标 · ${esc(name106(extra))}<br>${esc(extra.cost+wait)}${!picks.length&&PCP.eventDaily(SNAP,'candy').left&&/糖|经验/.test(extra.cost)?' <button class="chip" data-t="candy">去工厂 ›</button>':''}</p>`:''}
    <small>${hint} 按同一组 128 条路径比较，未花费资源。${truncated?'已到搜索上限，显示已找到的组合。':''}</small></div>`;
}

let renderAgenda123;
function dayAgenda123(now){
  if(renderAgenda123)return renderAgenda123;
  const {normal,shiny}=stoneCounts163(D.mega?.stones||[]);
  return renderAgenda123=PCDecisions.agenda(SNAP,{now,queue:WQUEUE,lock:WLOCK,roster:ugView(),read:cacheGet,
    missingStones:normal+shiny,dexComplete:shinyComplete727(SNAP),
    budget:(result,s)=>budget106(s,result,Number(config7().reserve)||0,D,true)});
}
// The daily order is rendered on demand. Keep time-critical encounters visible.
let today2112=null;
function paintToday2112(opening=false){
  if(!today2112||!opening&&!today2112.open)return;
  if(!SNAP||SNAP.lockOnly||today2112.owner!==owner7()){today2112.close();return}
  renderAgenda123=null;
  const body=today2112.querySelector('[data-today-list]');
  const html=route106(dayAgenda123(Date.now()));
  if(body._html!==html){body.innerHTML=html;body._html=html}
}
function nextRoute123(){
  if(TAB==='home'||!SNAP||SNAP.lockOnly)return '';
  const wild=PCDecisions.nextWild(SNAP,WQUEUE,WLOCK);
  if(SNAP.rst?.battleShiny||wild.left>0&&wild.left<=20){
    const plan=dayAgenda123(Date.now());
    return '<aside class="urgent2112">'+route106({...plan,actions:[{kind:'catch',tab:'wild'}]})+'</aside>';
  }
  return '';
}
function sheet2112(label){
  const d=document.createElement('dialog');
  d.className='task2111';d.setAttribute('aria-label',label);
  d.innerHTML='<div class="sheetTop2112"><strong></strong><button type="button" data-dismiss2112>关闭</button></div>';
  d.querySelector('strong').textContent=label;
  d.querySelector('button').onclick=()=>d.close();
  d.addEventListener('close',()=>{if(today2112===d)today2112=null;d.remove()},{once:true});
  document.body.append(d);return d;
}
pcpAppBus588.on(document,'click',e=>{
  if(!e.target.closest?.('[data-today2112]')||today2112?.open)return;
  const d=today2112=sheet2112('今日安排');
  d.owner=owner7();
  if(innerWidth<=640&&readPoint727?.page===TAB&&performance.now()-readPoint727.at<10000)
    d.previous727=readPoint727;
  d.insertAdjacentHTML('beforeend','<div data-today-list></div>');
  d.addEventListener('click',event=>{
    if(event.target.closest('[data-t],[data-live105]'))d.close();
  });
  if(!SNAP||SNAP.lockOnly)d.lastElementChild.textContent='等待完整存档同步后查看。';
  else paintToday2112(true);
  // Let native focus and sizing see the final contents on the first layout.
  d.showModal();
});
let counts163;
function stoneCounts163(stones){
  if(counts163?.snap===SNAP&&counts163.stones===stones&&counts163.size===stones.length)return counts163;
  let normal=0,shiny=0;
  const missing=[];
  for(const x of stones){
    const g=PCP.ownCnt(SNAP.mega,x.k,false)>0,s=PCP.ownCnt(SNAP.mega,x.k,true)>0;
    if(!g)normal++;
    if(!s)shiny++;
    if(!g||!s)missing.push([x,g?'缺异色':s?'缺普通':'两色都缺']);
  }
  return counts163={normal,shiny,missing,snap:SNAP,stones,size:stones.length};
}
function homeQuick105(now){
  const {counts,all}=collection(SNAP);
  const stones=D.mega?.stones||[];
  const {normal,shiny}=stoneCounts163(stones);
  const stoneText=!stones.length?'查看掉落路线':normal+shiny?'缺普通 '+normal+' · 异色 '+shiny:'两色已集齐';
  const dayPlan=dayAgenda123(now);
  const hasCockpit=!!window.PCP_UI570?.dailyCockpit;
  const ch=D.wild.ch.find(x=>x.i===SNAP.story?.chapter)||PCFarm150.chapter162(SNAP.story?.chapter);
  const r=ch?.routes?.find(r=>r.nm===SNAP.rst?.nodeName);
  const sky=r&&PCP.wildSky(ch.i,r.nm,r.indoor,now,SNAP.roam,D.wx);
  const phase=PCP.wildPhaseAt(now);
  const weather=({rain:'雨',storm:'雷暴',sun:'大晴天',snow:'雪',fog:'雾',gale:'大风',ash:'火山灰',sand:'沙暴',blizzard:'暴风雪',clear:'晴'})[sky];
  const items=[
    ['mega','超级石',stoneText,'M2 9l5-6h10l5 6-10 12z M2 9h20M8 9l4 12 4-12'],
  ];
  if(!hasCockpit){
    const roster=ugView(),{first,wanted,left}=dayPlan.wild;
    const huntText=first?wildName(first.formId||first.id)+(left>0?' · 余 '+left+' 只':' · 待结算'):wanted?'待排 · '+wildName(wanted.id):'选择要追的宝可梦';
    const eggs=SNAP.eggs||[],ready=dayPlan.eggs,back=dayPlan.back;
    const underText=back?'可领取 '+back+' 队':roster.current?'今日剩 '+roster.runs+' 趟':'查看派遣队伍';
    items.push(
      ['wild','闪光狙击',huntText,'M10 4l2.4 6L19 12l-6.6 2.2L10 21l-2.3-6.8L2 12l5.7-2z M19 2v5m-2.5-2.5h5'],
      ['ug','地下配队',underText,'M3 6l9-4 9 4-9 4z M3 11l9 4 9-4M3 16l9 5 9-5'],
      ['breed','饲育屋',ready?'可领取 '+ready+' 枚蛋':eggs.length?'孵化中 '+eggs.length+' 枚':PCP.pichu.eggAdvice300(SNAP,D.wild?.key),'M12 2C7 2 4 12 4 15a8 7 0 0 0 16 0C20 12 17 2 12 2Z']);
  }
  const primary=new Set(dayPlan.actions.slice(0,3).map(a=>a.tab));
  const extras=new Map(items.filter(([k])=>primary.has(k)&&k==='mega').map(([k,title,sub])=>[k,sub]));
  const next=[];
  if(!hasCockpit)for(const t of PCP.dailyTiles(SNAP,now)){
    if(['ug','egg'].includes(t.key)||primary.has(t.tab))continue;
    const prev=next.find(x=>x.tab===t.tab);
    if(prev){prev.label+='/'+t.name;prev.detail+='；'+t.detail}
    else next.push({tab:t.tab,label:t.tab==='bloc'?'宝可方块':t.name,max:t.max,value:t.value,detail:t.detail});
  }
  const shownTiles=items.filter(([k])=>!primary.has(k)&&(k!=='mega'||normal+shiny>0||!stones.length));
  const progress=`<div class="progress106"><span>异色图鉴</span><strong>${counts.shiny} / ${all.length}</strong><div><i style="width:${Math.min(100,counts.shiny*100/Math.max(1,all.length))}%"></i></div></div>`;
  const shortcut=hasCockpit&&!primary.has('wild')&&!WLOCK?.id;
  return `<section class="home105" aria-label="常用功能">
    <div class="home-top699"><div class="where105"><b>${esc(ch?.label||'冒险进度')}</b><span>${phase==='night'?'🌙 夜间':phase==='morning'?'🌅 清晨':'☀️ 白天'}${weather&&!r.indoor?' · '+weather:''}</span></div>
    ${all.length&&counts.shiny===all.length?completed441('shiny','异色图鉴',progress):progress}
    ${shortcut?'<button type="button" class="chip" data-t="wild">闪光狙击 ›</button>':''}</div>
    ${route106(dayPlan,extras)}${teamNotes542(dayPlan)}
    ${hasCockpit?'':`<div class="quick302"><button data-action302="ug:roster">地下先练谁</button><button data-action302="tower:train">冲塔培养</button><button data-action302="candy:train">工厂培养</button><button data-action302="bloc:train">方块培养</button></div>`}
    ${shownTiles.length?`<div class="tiles105">${shownTiles.map(([key,title,sub,path])=>`<button type="button" data-t="${key}"><svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="${path}"/></svg><b>${title}</b><small>${esc(sub)}</small></button>`).join('')}</div>`:''}

    ${!hasCockpit&&next.length?`<div class="daily105"><span>今日</span>${next.map(t=>`<button data-t="${t.tab}" title="${esc(t.detail)}">${esc(t.label)} ${t.max?'还剩 ':''}${esc(String(t.value))}</button>`).join('')}</div>`:''}
  </section>`;
}
// A burst of state and progress events often shares a snapshot. Only cache
// read-only cards. Re-evaluate owner, locks, order, route and buttons live.
let staticHome163;
function todoSummary164(now=Date.now()){
  let items,stamp='';
  try{
    const rows=PCR.todo(SNAP,todoData441(now),now);
    const daily=rows.find(x=>x.close441||x.info);
    if(daily)stamp=(daily.close441?daily.txt:'')+daily.sub;
    items=rows.filter(x=>!x.info);
  }catch(e){report588('todo.render',e)}
  const berries=berryStates(SNAP,now);
  const closing=items?.find(x=>x.close441);
  const brief=closing&&closing===items[0]?' · 今日收尾 '+closing.close441+' 项':
    items?.length?' '+items.length+' 项 · '+esc(items[0].txt):items?' · 暂无':' · 待同步';
  return '<details data-fold="todo164" data-close441="'+esc(stamp)+'"><summary>到期提醒'+brief+(berries.length?' · 树果 '+berries.length:'')+'</summary></details>';
}
// The summary only changes at a countdown boundary or a real task boundary.
// Keep arbitrary-second save timestamps in the key so a hatch/return/expiry is
// never delayed until the next wall-clock bucket.
function todoTimers220(){
  const out=[],add=(value,...offsets)=>{const at=+value;if(Number.isFinite(at))for(const offset of offsets)out.push(at+offset)};
  for(const slot of SNAP.under?.slots||[])add(slot?.end,0);
  if(SNAP.program8?.candyReset)add(SNAP.program8.candyReset,0);
  for(const buff of Object.values(SNAP.buffs||{}))add(buff?.until,-60*60000,0,30*60000,36*3600000);
  for(const egg of SNAP.eggs||[])add(egg?.hatchAt,-12*3600000,0);
  for(const at of SNAP.tradeDeadlines214??[SNAP.tradeExp,...(SNAP.trade107?.offers||[]).map(o=>o?.expires)])add(at,-12*3600000,0);
  return out.sort((a,b)=>a-b);
}
function todoClock220(now,timers){
  // The next Paris midnight is invariant within the same Paris day.
  // Clock changes and DST boundaries force a fresh conversion.
  let reset=timers.reset210||0;
  if(!reset||now>=reset||now<timers.checked210){
    try{reset=+PCR.nextParis(null,0,0,now)||0}catch(_){reset=0}
    timers.reset210=reset;timers.checked210=now;
  }
  const marks=timers.map(at=>(now>=at?1:0)+':'+Math.round((at-now)/60000));
  if(reset){
    marks.push('r:'+Math.round((reset-now)/60000));
    if(reset-now<=3*3600000){
      const end=pilotUntil441(now),left=reset-Math.max(now,end);
      marks.push('c:'+end+':'+(end&&Math.round((end-now)/60000))+':'+(left>=60000)+':'+Math.min(2,Math.floor((left-1)/150000)));
    }
  }
  // Scheduled weather/stone windows and Paris reset use minute precision.
  return Math.floor(now/30000)+'|'+marks.join(',');
}
function staticCards163(now){
  const old=staticHome163;
  const stable=old?.snap===SNAP&&old.data===D&&old.ug===ugPreference&&old.ugSt===ugStartPref602&&old.release===SNAP.release106;
  if(stable){
    const todoKey=todoClock220(now,old.todoTimers);
    if(todoKey!==old.todoKey){old.todoKey=todoKey;old.token={};old.todo=todoSummary164(now)}
    return old;
  }
  const todoTimers=todoTimers220(),todoKey=todoClock220(now,todoTimers);
  return staticHome163={snap:SNAP,data:D,token:{},ug:ugPreference,ugSt:ugStartPref602,release:SNAP.release106,todoTimers,todoKey,
    team:lineup95(),goals:'<details data-order="收集与地下进度" data-fold="goals164" class="card"><summary>持有进度与地下培养 · 最佳 '+PCP.ugPeak611(SNAP.under)+' 层</summary></details>',todo:todoSummary164(now)};
}
function drawForecast558(host){
  if(!host||!SNAP||!PCP.weekForecast558)return;
  const f=PCP.weekForecast558(SNAP,D,week166,Date.now());
  const dayRows=f.days.map(d=>`<div style="padding:5px 0;border-top:1px solid #ffffff1a" data-day-row558="${esc(d.date)}"><b>${esc(d.tag)} · ${esc(d.date.slice(5))}（${esc(d.wdLabel)}）</b><div style="color:#8cebd0;font-size:12px">已确认：${d.confirmed.map(esc).join(' · ')}</div><div class="sub">待公布 / 服务端：${d.unknown.map(esc).join(' · ')}</div></div>`).join('');
  host.innerHTML=`<p class="sub">${esc(f.weatherHint)}<br>${esc(f.towerTheme)}<br><span style="color:#ffda88">${esc(f.arceusNote)}</span></p><p style="color:#9ef2d2">${esc(f.trainLine)}</p><p style="color:#ffe09a">${esc(f.giftLine)}</p>${dayRows}`;
}
PCP.outcomes520?.bindView(()=>PCP.ugOwner(SNAP),undefined,()=>({audit:auditRecord7(),guard:currentGuard558()}));
function home(){
  const now=Date.now(),age=saveAge435(SNAP,now);
  const blocks=staticCards163(now);
  const agenda=dayAgenda123(now);
  if(blocks.agenda!==agenda||blocks.queue!==WQUEUE||blocks.lock!==WLOCK){
    blocks.agenda=agenda;blocks.queue=WQUEUE;blocks.lock=WLOCK;blocks.quick=homeQuick105(now);
  }
  const cockpit=`
    ${age>30?`<div class="warn" data-save-age435>上次更新于 ${ago(age)}，请检查同步</div>`:''}
    ${dashboard7(agenda)}`;
  const agendaHtml=forecastCard();
  const cockpit570=window.PCP_UI570?.dailyCockpit?.(SNAP,D,{now,name:nm,ugCurrent:ugView().current,actions:agenda.actions,lock:WLOCK,reserve:reserve172(),info:CFST.day,onQueue:updateOrder645,todayCandy:CFST.day?.candy?.type,todayBloc:CFST.day?.bloc?.boss})||'';
  homeParts212={token:blocks.token,cockpit570,quick:blocks.quick,cockpit,agendaHtml,todo:blocks.todo,owner:owner7(),day:PCP.ugDate(now),snap:SNAP};
  return `${blocks.quick}${cockpit570}<section class="card dashboard" data-order="常用入口">${cockpit}</section>
    ${agendaHtml}
    ${blocks.team}
    <div class="drawer-stack">
    <div class="card card-group" data-order="待办与树果">${blocks.todo}</div>
    <details class="card" data-fold="forecast558"><summary>未来七天预告</summary><div data-forecast558></div></details>
    ${blocks.goals}
    <details class="card" data-fold="checks520"><summary>预测与实际结果</summary><div data-checks520></div></details>
    <details class="card" data-fold="latest311"><summary>规划器更新 · v${plannerNotes[0][0]}</summary><p>${esc0(plannerNotes[0][1])}</p><p>v${plannerNotes[1][0]} · ${esc0(plannerNotes[1][1])}</p></details>
    <details class="card" data-fold="more300"><summary>游戏资讯、地区加成与数据来源</summary></details>
    </div>${window.parent!==window?resetCard():''}`;
}
function moreHome300(node){
  if(node?.dataset?.fold==='more300'&&node.childElementCount===1){
    node.insertAdjacentHTML('beforeend',`<details class="card more-home" data-fold="home-news"><summary>游戏资讯与版本记录</summary></details>
    <details class="card more-home" data-fold="regions"><summary>地区异色加成</summary></details>
    <details class="card more-home" data-fold="sources"><summary>数据来源与更新</summary></details>`);return;
  }
}
// Keep regional scans and change tables out of the initial paint.
pcpAppBus588.on(document,'toggle',e=>{
  const node=e.target;
  if(node?.dataset?.fold==='forecast558'){
    if(!node.open)node.querySelector('[data-forecast558]')?.replaceChildren();
    else if(node.isConnected)drawForecast558(node.querySelector('[data-forecast558]'));
    return;
  }
  if(!node.open||!node.isConnected)return;
  if(node.dataset?.fold==='more300'){moreHome300(node);return}
  if(node.dataset?.fold==='schedule300'){refreshHomeStones();return}
  if(node.dataset?.fold==='lineup95'&&node.childElementCount===1){
    const full=lineup95(true);
    if(full)node.insertAdjacentHTML('beforeend',full.split('</summary>')[1].replace('</details>',''));
    return;
  }
  if(node.dataset?.fold==='goals164'||node.dataset?.fold==='todo164'){fillDrawer488(node);return}
  if(node.childElementCount>1)return;
  if(node.closest?.('#pc-agenda')&&node.dataset.fold?.startsWith('more84-')){
    const build=homeStoneCache?.more?.get(node.dataset.fold);
    if(build)node.insertAdjacentHTML('beforeend',build());
    return;
  }
  if(!node.matches?.('.more-home'))return;
  const section=document.createElement('div');
  section.innerHTML=node.dataset.fold==='guide96'?guideBody163():node.dataset.fold==='home-news'?releaseCard()+newsCard():node.dataset.fold==='home-level'?teamLvCard()+levelStrip():node.dataset.fold==='map8'?map8():node.dataset.fold==='week8'?week8():node.dataset.fold==='regions'?regionProgress():sourceInfo();
  rtify(section);node.append(section);
},true);
function regionProgress(){
  const active=[],done=[];
  for(const r of Object.values(SH.reg)){
    if(!(r.all>0&&Number.isInteger(r.n)&&r.n>=0&&r.n<=r.all)){
      active.push(`<tr><td>${esc(r.zh)}</td><td>待同步</td><td>—</td><td>—</td></tr>`);continue;
    }
    (r.n===r.all?done:active).push(`<tr><td><span class="rgi">${REGIC[r.zh]||'📍'}</span><b>${r.zh}</b></td><td><span class="pbar"><i style="width:${Math.round(r.n/r.all*100)}%"></i><b>${r.n}/${r.all}</b></span></td><td><span class="gchip">+${Math.round(r.bonus*100)}%</span></td><td>${r.need?`再收 <b class="hl">${r.need}</b> 种 → <span class="gchip up">+${Math.round((r.step+1)*2)}%</span>`:r.n===r.all?'<span class="gchip up">已满 20% ✓</span>':'待同步'}</td></tr>`);
  }
  const table=rows=>rows.length?'<table><tr><th>地区</th><th>异色图鉴</th><th>加成</th><th>下一档</th></tr>'+rows.join('')+'</table>':'';
  const nextSh=[];for(const [k,r] of Object.entries(SH.reg)){if(!r.need)continue;const miss2=D.species.regions[k].ids.filter(id=>!SH.registered(id));
    const picks=miss2.map(id=>{const lc=(D.dex.loc[id]||[])[0];return {id,ch:lc?lc[0]:'',p:lc?lc[1]:0,w:lc?lc[2]:[]}}).sort((a,b)=>b.p-a.p).slice(0,r.need);
    const rows=picks.map(x=>`<tr><td data-l="宝可梦"><span class="mini">${sprImg(x.id,false,'sm')}<b>${esc(nm(x.id))}</b></span></td><td data-l="地点">${x.ch?placeCell(x.ch):'<span class="sub">没有野生出处</span>'}</td><td data-l="时段/天气">${x.ch?whenChips(x.w):'—'}</td><td data-l="概率">${x.ch?pctBar(x.p):'—'}</td></tr>`).join('');
    nextSh.push(`<div class="nxreg"><div class="nxh"><span class="rgi big">${REGIC[r.zh]||'📍'}</span><b>${esc(r.zh)}</b><span class="nxneed">再收 <em>${r.need}</em> 种到下一档</span><span class="nxto">→ 异色加成 +${Math.round((r.step+1)*2)}%</span></div><table class="rt"><thead><tr><th>宝可梦</th><th>地点</th><th>时段/天气</th><th>概率</th></tr></thead><tbody>${rows}</tbody></table></div>`)}
  return `<p class="sub">按游戏图鉴已登记的异色计数，每满 10% 提升 2%，上限 20%。同一种的指定形态合并，未知图腾字母不会单独补登基础种。</p>${table(active)}${nextSh.join('')}${completed441('regions',done.length+' 个地区',table(done))}`;
}
function sourceInfo(){
  const M=D.meta;
  const ch=(M.changes||[]).slice(0,5).map(c=>`<li><span class="wchip">🕒 ${esc(c.at)}</span> ${c.items.map(x=>'<span class="chg">'+esc(String(x).replace(/游戏源码/g,'游戏程序'))+'</span>').join('')}</li>`).join('')||'<li>暂无</li>';
  const src=M.sources.map(s=>`<tr><td>${esc(String(s.name||'').replace(/游戏源码/g,'游戏程序').replace(/（本机脚本按游戏源码算）/,'').replace(/（本机）/,''))}</td><td>${esc(s.ver||'')}</td><td>${esc(s.at||'—')}</td><td>${esc(s.use)}</td></tr>`).join('');
  return `<p>游戏 v${esc(M.game.version)} · ${esc(PCP.saveLabel435(SNAP))} ${esc(SNAP.src||'')}</p><ul>${ch}</ul>
    <table><tr><th>来源</th><th>版本</th><th>更新</th><th>用途</th></tr>${src}</table>`;
}

// ---------- 共用小工具：地点写法、队伍卡（固定 6 格一排）、缓存 ----------
const REGCH={'关都':14,'城都':17,'丰缘':17,'神奥':18,'合众':18,'卡洛斯':18};
let CHNAME=null;
function chNames(){if(CHNAME)return CHNAME;CHNAME={};for(const fn of ['dex','mega','farm']){try{const txt=JSON.stringify(D[fn]||{});for(const m of txt.matchAll(/(关都|城都|丰缘|神奥|合众|卡洛斯)第(\d+)章「([^」]+)」/g))CHNAME[m[1]+'|'+m[2]]=m[3]}catch(e){report588('name.read',e)}}return CHNAME}
// 攻略站的「#76 合众·传说徽章」是全游戏连着数的章节号；换成地区自己的第几章：合众第10章「传说徽章」
function place(x){let t=String(x??'');
  t=t.replace(/#(\d+)\s*(关都|城都|丰缘|神奥|合众|卡洛斯)[·\s]*/g,(all,n,rg)=>{let g=+n;for(const r of ['关都','城都','丰缘','神奥','合众','卡洛斯']){if(r===rg)break;g-=REGCH[r]}const nm=chNames()[rg+'|'+g];return nm?`${rg}第${g}章「${nm}」`:rg});
  t=t.replace(/((关都|城都|丰缘|神奥|合众|卡洛斯)第(\d+)章「([^」]+)」)\s*\4/g,'$1');
  return t}
let rosterSnap=null,rosterView=null;
function ugView(){
  const day=PCP.ugDate();
  if(rosterSnap!==SNAP||!rosterView||rosterView.day!==day){rosterSnap=SNAP;rosterView=PCP.ugRoster(SNAP,day)}
  return rosterView;
}
const cacheGet=tag=>{try{const e=window.PCP_CACHE&&PCP_CACHE.getTag(tag,/^ugday$|^ug\||^lv\|ug:/.test(tag)?ugView():null);return e&&(!C.bossMatches(tag,SNAP,e.res)||e.res?.roster91&&e.res.roster91!==C.roster91(SNAP))?null:e}catch(e){return null}};
let indexedMons,monIndex;
function monBy(uid){
  if(indexedMons!==SNAP.mons){
    indexedMons=SNAP.mons;monIndex=new Map();
    for(const mon of indexedMons)if(mon?.u!=null){const k=String(mon.u);if(!monIndex.has(k))monIndex.set(k,mon)}
  }
  return uid==null?undefined:monIndex.get(String(uid));
}
const pct=w=>!Number.isFinite(w)?'待复核':w>0&&w<.00005||w<1&&w>=.99995?PCP.simPct575(w):(Math.round(w*10000)/100).toFixed(2)+'%';
function monCard(m,i,opt={}){if(!m)return `<span class="slot empty"></span>`;
  return `<span ${member302(m)} class="slot ok${opt.cls?' '+opt.cls:''}">${i!=null?`<b>${i+1}</b>`:''}${sprImg(m.i,m.s)}<span class="sn">${esc(nm(m.i))}</span><small>${m.l} 级 · ${m.r} 阶${m.s?' · 异色':''}</small>${!opt.training&&m.l<100?'<small class="lowlv">⚠️ 没满级</small>':''}${opt.note?`<small class="why">${opt.note}</small>`:''}</span>`}
// 固定一排 6 格（面板窄时自动 3+3），不够 6 只就补空格，卡片不会错位
function team6(list,opt={}){const arr=(list||[]).slice();const n=opt.slots||6;while(arr.length<n)arr.push(null);
  return `<div class="gteam six${n===3?' n3':''}">${arr.map((x,i)=>monCard(x&&(x.m||x),opt.nonum?null:i,opt.note?{note:opt.note(x)}:{})).join('')}</div>`}
const ICON={rank:'💎',level:'📈',shiny:'✨',shinyWish:'✨',taste:'🍬',swap:'🔁'};
// ---------- 首领 / 团体战 ----------
// 首领页和团体战页的筛选：地区、类别、「我还打不过的」可以一起用
const BFILT={};
function bfilt(mode){if(BFILT[mode])return BFILT[mode];let f;try{f=JSON.parse(localStorage.getItem('pcp-bf-'+mode)||'null')}catch(e){report588('filter.read',e)}
  if(!f){const old=localStorage.getItem(mode==='raid'?'pcp-rgen':'pcp-bgen')||'all';f={gen:old==='cant'?'all':old,cat:'all',cant:old==='cant'}}
  return BFILT[mode]={gen:f.gen||'all',cat:f.cat||'all',cant:!!f.cant}}
function bfiltSave(mode){try{localStorage.setItem('pcp-bf-'+mode,JSON.stringify(BFILT[mode]))}catch(e){report588('filter.write',e)}}
let BOPEN='';
let BOSS_LAST_REC=null,BOSS_SETMSG=null,BOSS_SETTIMER=0;
const GENZ=[['kanto','关都'],['johto','城都'],['hoenn','丰缘'],['sinnoh','神奥'],['unova','合众'],['kalos','卡洛斯']];
const FORMBASE=()=>{const o={};for(const [f,b] of (D.species.forms||[]))o[f]=b;return o};
function genOf(id){const fb=FORMBASE();let x=+id;for(let k=0;k<4&&fb[x];k++)x=fb[x];
  for(const [k,r] of Object.entries(D.species.regions))if(x>=r.lo&&x<=r.hi)return k;
  for(const [k,r] of Object.entries(D.species.regions))if(+id>=r.lo&&+id<=r.hi)return k;return 'other'}
function bossRule(kind,normal){const B=C.BOSSRULE;return kind==='mega'?B.mega:kind==='legend'||kind==='elite'?(normal?B.legend:B.elite):B.plain} // 传说首领默认按精英算（每队最多 1 只传说），normal=true 才是普通捕捉战
const QUICK=new Map();let QPOOL=null;
// 0.4.21：最好的队里有在忙的、后台又还没算出替补队时，不再返回空（以前会显示 0% 胜率）：用现在空着的宝可梦按同一套规则先凑一队、少量模拟估胜率，同时让后台优先重算
const FBK=new Map();
function fallbackAlt(bid,size,rule,B,tag){const k=tag+'|'+(window.PCJ?[...B.keys()].join(','):'');const h=FBK.get(k);if(h&&h.s===SNAP)return h.v;let v=null;
  try{C.setTiers(rule&&rule.elite?SNAP:null,undefined,SNAP);const pool=size===6&&C.isZoneBoss671(bid)?C.bossRoster670(SNAP,bid).pool:SNAP.mons.filter(m=>!B.has(String(m.u)));
    const q=C.bossTeam(bid,pool,SH,size,[],rule||{});const t=q&&q.team?q.team.map(x=>x.m||x):[];if(t.length){const w=C.bossWin(bid,t,SH,400);v={team:t.map(m=>m.u),win:w.win,dealt:w.dealt,quick:1}}}catch(e){v=null}finally{C.setTiers(SNAP)}
  if(FBK.size>200)FBK.clear();FBK.set(k,{s:SNAP,v});return v}
function bossPlanFor(bid,size,rule,elite,row=null,listPreview=false){
  if(+bid===493&&SNAP.client640&&C.worldBattle736(SNAP).issue)return null;
  const suf=bid+'|'+size+(elite?'|e':''),tag='boss|'+suf,hit=cacheGet(tag);
  const res=hit?.res;
  if(!Array.isArray(res?.team)||!res.team.length||res.err||res.invalid||res.cut)return null;
  const zone671=size===6&&C.isZoneBoss671(bid),B=zone671?bossBusy671():busyMap();
  const live=zone671&&C.bossRoster670(SNAP,bid).byUid;
  const missing=u=>live?!live.has(String(u)):B.has(String(u))||!monBy(u);
  const valid=a=>Array.isArray(a?.team)&&a.team.length>0&&!a.err&&!a.invalid&&!a.cut&&
    !a.team.some(missing)&&new Set(a.team.map(String)).size===a.team.length;
  const ideal=res.team,anyBusy=ideal.some(u=>B.has(String(u)));
  let alt=anyBusy?res.alt:null,altQuick=false;
  if(anyBusy&&(!valid(alt)||bossNote674(alt))){
    const other=cacheGet('bossAlt|'+suf);
    if(valid(other?.res)&&(!valid(alt)||!other.stale&&!other.partial&&!bossNote674(other.res)))
      alt={...other.res,partial:!!(other.partial||other.res.partial),stale:!!(other.stale||other.res.stale)};
  }
  if(anyBusy&&!valid(alt)){
    if(!listPreview){
      if((TAB!=='raids'&&TAB!=='bosses')||String(bid)!==BOPEN){
        if(row)row.needsAlt674=true;
        return null;
      }
      window.PCP_CACHE?.prioritize?.('bossAlt|'+suf);
    }
    alt=fallbackAlt(bid,size,rule,B,tag);altQuick=true;
    if(!valid(alt))return null;
  }
  if(!anyBusy&&!valid(res)){window.PCP_CACHE?.prioritize?.(tag);return null}
  const team=ideal.map(monBy);
  if(team.some(m=>!m)||new Set(ideal.map(String)).size!==team.length)return null;
  let ups=res.ups??null;
  if(ups==null){
    const uh=cacheGet('bossUps|'+suf);
    if(Array.isArray(uh?.res?.ups))ups=uh.res.ups;
  }
  const stale=!!(hit.stale||res.stale);
  const quick=!!(hit.partial||res.quick||res.partial||res.first);
  const sub=alt?{team:alt.team.map(u=>live?live.get(String(u)):monBy(u)),win:alt.win,dealt:alt.dealt,
    trial:alt.trial,tempo647:alt.tempo647,quick:!!(alt.quick||alt.partial||alt.first||altQuick),
    stale:!!(alt.stale||stale)}:null;
  // Only unfinished reserves need a follow-up. The normal completed result
  // above wins over an old embedded preview, ending the follow-up cycle.
  altQuick=!!(anyBusy&&bossNote674(alt));
  return {team,zone671,alt:sub,win:res.win,dealt:res.dealt,trial:res.trial,tempo647:res.tempo647,
    prior647:res.prior647,savedBest:res.savedBest,swapApplied560:!!res.swapApplied560,cached:1,
    cand:(res.cand||[]).map(monBy).filter(Boolean),ups,anyBusy,altQuick,quick,stale};
}

// The main result can include somebody away. Keep the team and its own
// trials together everywhere that answers “what can I use right now?”.
function availableBoss674(plan){return plan?.anyBusy?plan.alt:plan}
const bossTrial674=p=>C.bossTrial674(p);
function bossNote674(p){
  if(!p||p.invalid||p.cut||p.err||!Number.isFinite(p.win)||p.win<0||p.win>1)return '待复核';
  if(p.stale)return '上次';
  if(p.quick||p.first||p.partial)return '初算';
  if((p.trial||p.win===1)&&!bossTrial674(p))return '待复核';
  return '';
}
function bossTime674(p){
  if(bossNote674(p)||p.win!==1||p.trial.n<2000||!C.bossPerfect514?.(p))return null;
  return C.bossTime514(p,4);
}
function bossLabel674(p){
  const note=bossNote674(p);
  if(note==='待复核')return note;
  const time=bossTime674(p),rate=PCP.simPct575(p.win,p.trial?.n);
  if(time!=null)return '模拟全胜 · 4×约 '+(time/1000).toFixed(1)+'\u00a0秒';
  const t=bossTrial674(p);
  if(note)return p.win===1?(p.stale?'上次结果，待复核':'初算，待复核'):note+' '+rate;
  if(t&&t.wins>0&&t.wins<t.n&&(p.win>=.995||p.win<.01))return t.wins+'/'+t.n+' 胜';
  return '胜率 '+rate;
}
function bossOrder674(a,b){
  const x=a.use,y=b.use;
  const pending=Number(!!bossNote674(x))-Number(!!bossNote674(y));
  if(pending)return pending;
  const rate=(y?.win??-1)-(x?.win??-1);
  if(rate)return rate;
  if(x?.win===1){
    const tx=bossTime674(x),ty=bossTime674(y);
    if(tx!==ty)return (tx??Infinity)-(ty??Infinity);
  }
  return (b.st?.n||0)-(a.st?.n||0)||a.b.bid-b.b.bid;
}
function readyBoss674(list){
  return list.map(b=>({b,use:availableBoss674(b.plan)}))
    .filter(({use})=>!bossNote674(use)&&use.win>=.8).sort(bossOrder674);
}
function bossSpeedTable782(list){
  const rows=[];
  for(const b of list){
    const p=b.plan;
    const choices=p?.anyBusy?[p.alt&&{label:'当前替补',p:p.alt},{label:'主力归队',p}].filter(Boolean):[{label:'当前队',p}];
    if(!choices.length)choices.push({label:'当前队',p:null});
    for(const choice of choices){
      const q=choice.p,t=bossTrial674(q),sample=t?.n||0;
      const ready=!!q&&!bossNote674(q)&&!q.quick&&!q.partial&&!q.stale&&sample>=2000;
      const seconds=ready?C.bossDuration782(q,1,4):null;
      const team=Array.isArray(q?.team)?q.team:[];
      rows.push({b,label:choice.label,p:q,t,sample,seconds,team});
    }
  }
  if(!rows.length)return '';
  rows.sort((a,b)=>(a.seconds??Infinity)-(b.seconds??Infinity)||b.sample-a.sample||String(a.b.title).localeCompare(String(b.b.title),'zh-CN'));
  const fastest=rows.find(x=>x.seconds!=null)?.seconds;
  const fmt=x=>x.seconds!=null?'4×约 '+Math.round(x.seconds)+' 秒':x.sample?'测速中 · '+x.sample+'/2000 场':'测速中';
  const team=x=>x.team.length?x.team.slice(0,6).map(m=>sprImg(m.i,m.s,'xs')).join(''):'—';
  const names=x=>x.team.length?x.team.slice(0,6).map(m=>esc(nm(m.i))+(m.borrowed?'（好友）':'')).join('、'):'尚未算出队伍';
  const body=rows.map((x,i)=>`<tr data-speed782="${esc(String(x.b.bid))}"><td>${i+1}</td><td>${sprImg(x.b.bid,false,'xs')}<b>${esc(x.b.title)}</b><small>${esc(x.label)} · ${esc(x.b.cat||'首领')}</small></td><td>${team(x)}<small>${names(x)}</small></td><td><b>${fmt(x)}${x.seconds!=null&&x.seconds===fastest?' · 最快':''}</b><small>${x.p&&Number.isFinite(x.p.win)?'胜率 '+pct(x.p.win):'等待配队'}</small></td></tr>`).join('');
  return `<details class="card boss-speed782" data-boss-speed782 open><summary>所有已算队伍 · 按 4×每场用时排序（${rows.length} 队）</summary><p class="sub">只显示已经完成同口径样本的秒数。样本不足或正在重算的队伍标为“测速中”。</p><div class="boss-speed-scroll"><table><thead><tr><th>#</th><th>首领</th><th>队伍</th><th>每场</th></tr></thead><tbody>${body}</tbody></table></div></details>`;
}
function winText(p){
  if(!p)return '';
  const note=bossNote674(p);
  if(note)return bossLabel674(p);
  const t=bossTrial674(p),ms=bossTime674(p);
  if(p.win===1&&t)return t.n+' 场模拟全胜'+(ms!=null?' · 4×约 '+(ms/1000).toFixed(1)+' 秒':'');
  if(p.win===0)return '模拟场次一次都没赢'+(Number.isFinite(p.dealt)?'（平均打掉首领 '+Math.round(p.dealt*100)+'% 的血）':'');
  return '模拟胜率 <b>'+pct(p.win)+'</b>'+(t?' · '+t.wins+'/'+t.n+' 胜':'');
}

const BOSSRUN=()=>!!(window.PCP_CACHE&&PCP_CACHE.progressFor&&(PCP_CACHE.progressFor(['boss','bossCur']).running||PCP_CACHE.pendingArgs));
// 组队的传说数量限制，按游戏源码：传说区域普通捕捉战不限传说；精英、联盟、传说超级团体战每队最多 1 只传说或幻兽
function ruleTxt(R){R=R||{};const leg=R.maxLeg!=null?`每队最多 ${R.maxLeg} 只传说或幻兽${R.elite?'（游戏里精英难度的规定）':''}`:'传说数量不限（只有精英难度、联盟和传说超级团体战才限 1 只）';const mg=`最多 ${R.maxMega!=null?R.maxMega:1} 只超级进化`;return `${leg}，${mg}${R.legNoShiny?'，传说不能是异色':''}`}
// 正在忙的宝可梦：在培育屋、或者正在地下通道（游戏里这两种都编不进队伍）
let BUSYC={s:null,b:null};function busyMap(){if(!(window.PCJ&&PCJ.busyOf))return new Map();if(BUSYC.s!==SNAP)BUSYC={s:SNAP,b:PCJ.busyOf(SNAP)};return BUSYC.b}
function bossBusy671(){
  const busy=busyMap();
  if(BUSYC.zone)return BUSYC.zone;
  const zone=new Map(busy);
  for(const [uid,task] of busy)if(task.where==='candy')zone.delete(uid);
  for(const slot of SNAP.under?.slots||[])for(const uid of slot?.mons||[])zone.set(String(uid),{where:'under',back:slot.end||null});
  return BUSYC.zone=zone;
}
// 同一种里最强的那只在忙时，换成同种里现在空着的那只


const pcW=w=>Number.isFinite(w)?PCP.simPct575(w):'待复核';
const wOrD=p=>p.win>0?`胜率 ${pcW(p.win)}`:`胜率 0%（平均打掉首领 ${Math.round((p.dealt||0)*100)}% 的血）`;
// 最好的队里有正在忙的（地下通道 / 培育屋）时：先给现在就能上的替补队，再说等忙的回来能涨多少
function standIn(p){if(!p||!p.alt||!p.alt.team||!p.alt.team.length)return null;const B=p.zone671?bossBusy671():busyMap();const busy=p.team.filter(m=>m&&B.has(String(m.u)));if(!busy.length)return null;
  const A=new Set(p.team.map(m=>String(m.u)));const subs=p.alt.team.filter(m=>!A.has(String(m.u)));return {busy,subs,B}}
function backTxt(m,B){const b=B.get(String(m.u));if(!b)return nm(m.i);if(b.where==='candy')return `${nm(m.i)}（糖果工厂）`;if(b.where!=='under'&&b.where!=='pension')return `${nm(m.i)}（外出中）`;if(b.where==='pension')return `${nm(m.i)}（在培育屋，要你领回来）`;return `${nm(m.i)}${b.back?` ${hhmm(b.back)}`:''}`}
function planTwo(p){const S=standIn(p);if(!S)return '';
  const names=S.busy.map(m=>esc(backTxt(m,S.B))).join('、');
  return `<div class="plan2">${S.subs.length?`<div class="p2-sub">替补：${S.subs.map(m=>`${sprImg(m.i,m.s)}<b>${esc(nm(m.i))}</b>`).join(' ')}</div>`:''}
  <div class="p2-h">等 ${names} 回来 · ${bossNote674(p.alt)?bossLabel674(p.alt):wOrD(p.alt)} → <b>${esc(bossLabel674(p))}</b>${p.win<=0&&p.alt.win<=0?`（平均打掉的血 ${Math.round((p.alt.dealt||0)*100)}% → ${Math.round((p.dealt||0)*100)}%）`:''}</div></div>`}
function bossFormatCopy(rec){
  if(!rec||!rec.team||!rec.team.length)return '';
  const head='首领推荐队伍（'+(rec.title||'')+'）：';
  const lines=rec.team.map((m,i)=>(i+1)+'. '+nm(m.i)+'（'+m.l+'级 · '+(m.r||0)+'阶'+(m.s?' · 异色':'')+'）');
  return head+'\n'+lines.join('\n');
}
// Keep copying independent of the pending team-change receipt. Mobile
// iframe clipboard permissions can reject even when the API exists.
const teamCopyState223={};
function teamCopyKey223(rec){return rec?JSON.stringify([PCP.ugOwner(SNAP),rec.fp||rec.tid,rec.uids]):''}
function teamCopyHtml223(kind,rec){
  const r=teamCopyState223[kind],show=r?.key===teamCopyKey223(rec);
  return '<div id="pcp-'+kind+'-copyout223" aria-live="polite">'+(show&&r.msg?'<p class="sub">'+esc(r.msg)+'</p>':'')+(show&&r.manual?'<textarea readonly aria-label="队伍名单，长按复制" style="width:100%;box-sizing:border-box;min-height:136px;font-size:14px;user-select:text" rows="7">'+esc(r.txt)+'</textarea>':'')+'</div>';
}
function teamCopy223(kind,rec,txt,getRec){
  if(!rec||!txt)return;
  const key=teamCopyKey223(rec),state={key,txt,msg:'正在复制…',manual:false};
  teamCopyState223[kind]=state;
  const paint=()=>{if(teamCopyState223[kind]!==state||teamCopyKey223(getRec())!==key)return false;const el=document.getElementById('pcp-'+kind+'-copyout223');if(el){const tmp=document.createElement('div');tmp.innerHTML=teamCopyHtml223(kind,rec);el.replaceWith(tmp.firstElementChild)}return true};
  const finish=ok=>{state.msg=ok?'✅ 已复制队伍名单（按出战顺序）。':'浏览器限制复制：长按下方完整名单即可复制。';state.manual=!ok;paint()};
  const legacy=()=>{let ta;const active=document.activeElement;try{ta=document.createElement('textarea');ta.value=txt;ta.readOnly=true;ta.style.cssText='position:fixed;top:0;left:0;width:1px;height:1px;opacity:0';document.body.appendChild(ta);ta.focus({preventScroll:true});ta.select();ta.setSelectionRange(0,txt.length);return document.execCommand('copy')===true}catch(_){return false}finally{ta?.remove();try{active?.focus({preventScroll:true})}catch(e){report588('copy.focus',e)}}};
  paint();
  // Try synchronous native clipboard first in embedded Firefox, while the
  // click still carries user activation. Never claim success on a rejection.
  if(legacy()){finish(true);return}
  try{if(navigator.clipboard?.writeText){Promise.resolve(navigator.clipboard.writeText(txt)).then(()=>finish(true),()=>finish(false));return}}catch(e){report588('clipboard.write',e)}
  finish(false);
}
function armBossSetTimer(t0){
  clearTimeout(BOSS_SETTIMER);
  BOSS_SETTIMER=setTimeout(()=>{
    if(BOSS_SETMSG&&BOSS_SETMSG.t===t0&&!BOSS_SETMSG.done){
      BOSS_SETMSG={fp:BOSS_LAST_REC?.fp,t:Date.now(),done:true,ok:false,m:'⚠️ 15 秒没收到游戏页的回应。请刷新游戏页后再打开这个首领，或点「复制队伍名单」对照手动换。'};
      const mm=document.getElementById('pcp-boss-setmsg');if(mm)mm.textContent=BOSS_SETMSG.m;
    }
  },15000);
}
function bossRecFromPlan(b,p,finTeam,applied,SI){
  if(!b||!p||!p.team?.length)return null;
  const {bid,title,cat}=b;
  let teamKey;
  if(cat==='宝可方块首领')teamKey='bloc';
  else if(cat==='传说首领'||cat==='传说超级团体战')teamKey=cat==='传说首领'&&PCP.roamTarget222(SNAP,bid)?'roam:'+bid:'zone:'+C.bossZone(bid);
  else if(cat==='章节超级团体战')teamKey='zone:'+(9000000+Number(bid));
  else return null;
  const teamTarget=teamKey.startsWith('roam:')?'roam':'event',size=teamKey==='bloc'?10:6;
  const chosen=SI&&p.alt?.team?.length?p.alt.team:applied?.size&&finTeam?.length?finTeam:p.team;
  const team=chosen.slice(0,size).map(m=>m?.u!=null?m:monBy(m));
  if(team.length!==size||team.some(m=>m?.u==null)||!C.teamLegal(team,cat==='传说超级团体战'||b.tier?.elite?C.BOSSRULE.elite:C.BOSSRULE.plain))return null;
  const uids=team.map(m=>String(m.u));
  if(teamKey.startsWith('zone:')&&C.isZoneBoss671(bid)){
    const live=C.bossRoster670(SNAP,bid).byUid;
    if(uids.some(uid=>!live.has(uid)))return null;
  }
  return {bid,title,cat:teamTarget==='roam'?'游走传说':cat,teamKey,teamTarget,size,team,uids,ids:team.map(m=>m.i),names:team.map(m=>nm(m.i)),fp:[teamKey||teamTarget,bid,uids.join(',')].join('|')};
}
function bossSetActionsHtml(rec){
  if(!rec)return '';
  const inGame=window.parent!==window;
  const roaming=rec.teamTarget==='roam';
  const msg=BOSS_SETMSG?.m||(roaming?'游走战使用冒险主队，不是固定传说区域队伍。':'点击后替换本场出战队伍，不会开战。');
  return '<div class="story-actions boss-actions"><button type="button" id="pcp-boss-setteam" data-boss-id="'+rec.bid+'" class="story-setbtn" '+(!inGame?'aria-disabled="true"':'')+'>'+(roaming?'⚡ 放入冒险主队':'⚡ 放入本场出战队伍')+'</button><button type="button" id="pcp-boss-copy" class="story-copybtn">复制队伍名单</button><button type="button" class="story-copybtn" data-open-bosscalc584="'+rec.bid+'">🧮 胜率计算器调队</button></div><p class="sub" id="pcp-boss-setmsg">'+esc(msg)+'</p>'+teamCopyHtml223("boss",rec)+(roaming?'<div class="story-actions"><button type="button" id="pcp-roam-follow222" class="story-setbtn">换队并追踪游走（持续）</button></div><label><input type="checkbox" id="roam-auto224" '+(roamAuto224?'checked':'')+'> 追踪时自动换回推荐队</label><br><label><input type="checkbox" id="pcp-roam-berry222" '+(roamBerryPref222?'checked':'')+'> 自动使用游走树果（每次效果到期后才补）</label><p class="sub">未捕获时自动重开或跟图，抓到或手动停止为止。自动操作有游戏账号风险。</p>':'');
}
function bossSendSetTeam(rec,follow=false){
  const m=document.getElementById('pcp-boss-setmsg');
  if(!rec||!rec.uids||!rec.uids.length){if(m)m.textContent='⚠️ 还没有生成首领推荐队伍。';return false}
  if(window.parent===window){
    BOSS_SETMSG={fp:BOSS_LAST_REC?.fp,t:Date.now(),done:true,ok:false,m:'⚠️ 在游戏页里打开规划器才能放队；可先点「复制队伍名单」对照手动换。'};
    if(m)m.textContent=BOSS_SETMSG.m;return false;
  }
  const t0=Date.now();
  BOSS_SETMSG={fp:BOSS_LAST_REC?.fp,t:t0,done:false,ok:false,m:'⏳ 正在把推荐队放进这场战斗实际上场的队伍（不会替你点开战）…'};
  if(m)m.textContent=BOSS_SETMSG.m;
  const {bid,title,cat,teamKey,teamTarget,size,fp}=rec;
  const ctx={from:'boss',owner219:PCP.ugOwner(SNAP),bid,title,auto:false,force:false,cat,teamKey,teamTarget,size,fp,region:LEGPL?.[bid]?.region,follow222:follow===true,autoTeam224:follow===true&&document.getElementById('roam-auto224')?.checked===true,berry222:follow===true&&document.getElementById('pcp-roam-berry222')?.checked===true};
  try{window.parent.postMessage({pcp:'set-team',tk:window.PCP_TK||'',uids:rec.uids,ids:rec.ids,names:rec.names,ctx},'*')}catch(e){report588('bridge.team',e)}
  armBossSetTimer(t0);return true;
}
function bossTeamActions(b,p,finTeam,applied,SI,upsPending){
  if(!p||p.quick||p.stale||p.alt?.stale||upsPending||(SI&&(p.altQuick||p.alt?.quick)))return '';
  if(b.cat!=='宝可方块首领'&&bossNote674(SI?p.alt:p))return '';
  const rec=bossRecFromPlan(b,p,finTeam,applied,SI);
  if(BOSS_SETMSG&&BOSS_SETMSG.fp!==rec?.fp){clearTimeout(BOSS_SETTIMER);BOSS_SETMSG=null}
  BOSS_LAST_REC=rec;
  return bossSetActionsHtml(rec);
}

const replayStore='pcp-replays-33',replayInputs=new Map();
const replayCache=(()=>{try{
  return new Map(JSON.parse(localStorage.getItem(replayStore)||'[]').slice(-12).filter(([,r])=>r&&!r.err&&[16,96].includes(r.n)&&Number.isFinite(r.sum)));
}catch(_){return new Map()}})();
// One bounded store. Keys include the hashed profile and rule versions.
const skillSpecs=new Map(),skillStore='pcp-skill-audit-v2';
let skillJob=null,skillFailed='';
const skillResults=(()=>{try{return new Map(JSON.parse(localStorage.getItem(skillStore)||'[]').slice(-60))}catch(_){return new Map()}})();
function readSkill123(key,spec){
  const r=skillResults.get(key);
  if(PCDecisions.skillValid(spec,r))return r;
  skillResults.delete(key);
}
function stopSkill(){
  if(!skillJob)return;
  clearTimeout(skillJob.timer);skillJob.worker.terminate();skillJob=null;
}
// Keep one selected plan per owned Pokémon. The simulation itself remains matchup-specific.
let picked94=null;
const GUEST_UID93=/^(f:|f-|rl-|npc\d*:)/;
const skillGuest93=C.skillGuest93;
function skillMember93(m,i){
  const rawUid=String(m.u??''),gp=GUEST_UID93.exec(rawUid);
  const row={u:gp?gp[1]+i:String(i),i:+m.i,l:+m.l,r:m.r||0,s:!!m.s,taste:m.taste||null,
    b:[...new Set((Array.isArray(m.b)?m.b:[]).filter(k=>typeof k==='string'))].sort(),
    bonus:m.s?SH.bonus(m):0};
  if(m.npc||/^npc\d*:/.test(rawUid))row.npc=true;
  if(m.borrowed)row.borrowed=true;
  if(m.lent)row.lent=true;
  if(m.bot)row.bot=true;
  if(Number.isFinite(m.statMult)&&m.statMult>=1)row.statMult=m.statMult;
  if(SNAP?.client640&&PCP.isGod736(+m.i)&&!skillGuest93(m,i,false)){
    row.god736=m.god736??PCP.colourGod422(SNAP.god736,m)?.bonus??0;
    if(m.link89)row.link89=true;
    if(m.godAway736||(SNAP.god736?.away&(m.s?2:1)))row.godAway736=true;
  }
  return row;
}
// Keep the worker payload anonymous. Arceus can only borrow its owner's
// other available forms of the same colour, preserving native roster order.
function skillContext736(members,team,bid){
  if(!SNAP?.client640)return SNAP?.legacyBoss677?{legacyBoss677:true}:{};
  const fields={client640:true,client641:!!SNAP.client641};
  if(bid===493){
    const w=SNAP.world736;
    if(!Number.isSafeInteger(w?.n)||w.n<=0||!(w.captureEnd>Date.now()))return null;
    const {n,type,types,hpx,live,phase,second,ready,caught,two,stage,captureEnd,stale}=w;
    fields.world736={n,type,types,hpx,live,phase,second,ready,caught,two,stage,captureEnd,stale};
    if(team.some(m=>PCP.isGod736(m.i)))return null;
  }
  if(team.some(m=>m.godAway736))return null;
  const slot=team.findIndex(m=>m.god736!=null);
  if(slot>=0){
    const owner=members[slot],faces=[];
    for(const m of SNAP.god736?.faces||[]){
      if(!!m.s!==!!owner.s||!!m.link89!==!!owner.link89||m.godAway736||
          !PCP.isGod736(+m.i)||skillGuest93(m,0,false))continue;
      faces.push(String(m.u)===String(owner.u)?team[slot]:skillMember93(m,'g'+faces.length));
    }
    fields.god736={bonus:team[slot].god736,faces};
  }
  return fields;
}
function parseSkillMode93(raw){
  if(!raw||typeof raw!=='object'||Array.isArray(raw))return null;
  const hasTier=raw.tier!=null,tier=hasTier?raw.tier:0;
  if(typeof tier!=='number'||!Number.isInteger(tier)||tier<0||tier>5)return null;
  const rc=raw.chroma;
  if(rc!=null&&typeof rc!=='boolean'&&!(typeof rc==='number'&&Number.isInteger(rc)&&rc>=0&&rc<=2))return null;
  const chroma=!!rc;
  if(chroma&&tier!==5)return null;
  return {tier,chroma};
}
function skillTarget93(rawBid,opts){
  if(!(typeof rawBid==='number'||typeof rawBid==='string'&&/^\s*\d+\s*$/.test(rawBid)))return null;
  const bid=+rawBid;
  if(!Number.isInteger(bid)||bid<=0)return null;
  if(D.bloc?.sp&&!D.bloc.sp[bid])return null;
  const isMega=!!D.guides?.megaRaids?.some(x=>+x.foe===bid);
  const isChapter=!!D.live?.raids?.some(x=>+x.mega===bid);
  const isWorld=D.guides?.world?.boss!=null&&+D.guides.world.boss===bid;
  const isDrive=C.isDrive93(bid);
  const isLegend=!!D.guides?.legends?.[bid]&&!isDrive;
  const isLzt=isMega||isChapter||isWorld||isDrive||isLegend;
  const wantDaily=!!opts?.daily472;
  const isDaily=!isLzt&&C.dailyBoss93(bid,wantDaily);
  if(wantDaily&&!isDaily||!isLzt&&!isDaily)return null;
  let unlocked=null;
  if(isWorld&&SNAP?.client640){
    const battle=C.worldBattle736(SNAP);
    if(battle.issue)return null;
    unlocked={tier:battle.tier,chroma:battle.chroma};
  }else if(isDaily||isChapter||isWorld){
    unlocked={tier:0,chroma:false};
  }else if(isDrive){
    const st=C.driveStage496(bid,SNAP);
    unlocked=st==='normal'?{tier:0,chroma:false}:st==='capture'?{tier:5,chroma:true}:null;
  }else if(isMega){
    const e=SNAP?.elite?.[C.bossZone(bid)]||SNAP?.elite?.[bid]||null;
    const best=Math.max(0,Math.min(5,+(e?.r?.t??e?.t)||0));
    unlocked=e?.cx?.caught?null:!e?.mcCaught&&!best?{tier:1,chroma:false}:best<5?{tier:best+1,chroma:false}:{tier:5,chroma:true};
  }else if(isLegend){
    const zone=C.bossZone(bid),caught=new Set((SNAP?.dexCaught||[]).map(Number));
    if(!caught.has(bid)&&!caught.has(zone))unlocked={tier:0,chroma:false};
    else{
      const e=SNAP?.elite?.[zone]||SNAP?.elite?.[bid]||null;
      const best=Math.max(0,Math.min(5,+(e?.r?.t??e?.t)||0));
      unlocked=best<5?{tier:best+1,chroma:false}:e?.cx?.caught?null:{tier:5,chroma:true};
    }
  }
  const hasLive=opts?.live!==undefined&&opts?.live!==null;
  let chosen,active93=false;
  if(hasLive){
    chosen=parseSkillMode93(opts.live);
    if(!chosen)return null;
    if(isMega){if(chosen.tier===0)return null}
    else if(isDrive){if(chosen.tier>0&&!(chosen.tier===5&&chosen.chroma))return null}
    else if(isDaily||isChapter||isWorld&&!SNAP?.client640){if(chosen.tier>0||chosen.chroma)return null}
    // The route in progress may still be fighting a different tier from
    // the next unlocked challenge. A preview cannot claim to be that route.
    active93=!opts?.preview&&!isDaily&&+SNAP?.cur?.foe===bid&&
      chosen.tier===(SNAP.cur.elite||0)&&chosen.chroma===!!SNAP.cur.chroma;
    if(!active93&&!(opts?.preview&&isMega)&&
      (!unlocked||chosen.tier!==unlocked.tier||chosen.chroma!==unlocked.chroma))return null;
  }else{
    if(!unlocked)return null;
    chosen=unlocked;
  }
  const mode=chosen.tier?{tier:chosen.tier,chroma:chosen.chroma}:null;
  const rule=isDaily?C.BOSSRULE.daily:isMega||mode?C.BOSSRULE.elite:C.BOSSRULE.plain;
  return {bid,daily:isDaily,mode,rule,isDrive,active93};
}
function panelMoves736(snap=SNAP){
  return window.PCPCombatCore569?.moveData736?.(D.moves,!!snap?.client640)??D.moves;
}
function skillChangesValid93(team,changes,daily){
  if(!Array.isArray(changes))return false;
  const seen=new Set(),bySlot=new Map();
  for(const x of changes){
    if(!x||!Number.isInteger(x.i)||x.i<0||x.i>=team.length)return false;
    const m=team[x.i];
    if(skillGuest93(m,x.i,daily)||m.i===132)return false;
    if(typeof x.key!=='string'||!x.key||typeof x.name!=='string'||!x.name||typeof x.enable!=='boolean')return false;
    if(m.b.includes(x.key)!==x.enable)return false;
    const tag=x.i+':'+x.key;
    if(seen.has(tag))return false;
    seen.add(tag);
    const plan=PCP.plan98?.(m,!!SNAP?.client640);
    if(plan&&!plan.moves.some(mv=>mv.key===x.key&&mv.name===x.name))return false;
    (bySlot.get(x.i)||bySlot.set(x.i,[]).get(x.i)).push(x);
  }
  const moves=panelMoves736();
  if(moves?.learn&&moves?.mv){
    for(const [i,list] of bySlot){
      const m=team[i],lv=Math.max(1,Math.min(100,+m.l||1)),ban=new Set(m.b);
      for(const x of list)if(x.enable)ban.delete(x.key);else ban.add(x.key);
      const learn=moves.learn[m.i]||[];
      let hasHit=false;
      for(let j=1;j<learn.length;j+=2){
        const mv=moves.mv[learn[j]];
        if(learn[j-1]<=lv&&mv&&mv[3]>0&&!mv[5]&&!ban.has(mv[0])){hasHit=true;break}
      }
      if(!hasHit)return false;
    }
  }
  return true;
}
function stored94(m){
  if(skillGuest93(m,0,false))return '';
  const p=PCP.plan98(m,!!SNAP?.client640);if(!p)return '';
  const rows=p.moves.filter(x=>x.optional||!x.enable||m.b?.includes(x.key)).map(x=>{
    if(x.optional)return '<span style="color:#a6ceed">'+x.optional+' '+esc(x.name)+'</span>';
    const ok=!!m.b?.includes(x.key)!==x.enable;
    return '<span style="color:'+(ok?'#75e9c5':'#ffdf91')+'">'+(ok?'✓ ':'')+(x.enable?'恢复':'禁用')+esc(x.name)+'</span>';
  });
  return '<div class="saved94"><b>'+esc(nm(m.i))+'</b> · '+(rows.join('、')||'无需调整')+'</div>';
}
// A shortcut and the full shelf must audit the same saved/active roster.
// Both use the existing skill key and only the button starts a worker.
function skillMatch742(bid,pick){
  const live=+SNAP.cur?.foe===bid,zone=C.bossZone(bid);
  const fixed=pick?.ids,actual=live&&SNAP.zoneRoad?.length?SNAP.zoneRoad:null;
  const preset=SNAP.eventTeams?.['zone:'+zone]||SNAP.eventTeams?.['zone:'+(9000000+bid)];
  const sourceIds=fixed||actual||(preset?.length?preset:SNAP.team)||[];
  const pickedMode=bid===493&&pick?.world736;
  const liveMode=pickedMode|| (live?{tier:SNAP.cur.elite||0,chroma:SNAP.cur.chroma||0}:null);
  const target=skillTarget93(bid,{live:liveMode});
  const mons=C.zoneTeam164(SNAP,sourceIds,bid,live?SNAP.cur.elite:(target?.mode?.tier||0));
  const ids=mons.map(m=>m.u);
  const source=fixed?'选队窗口':actual?'出战队':sourceIds===preset?'已存阵容':'当前主队';
  const okTeam=bid&&mons.length>0&&mons.length<=6&&mons.every(Boolean)&&new Set(ids.map(String)).size===mons.length;
  const stalePick=pickedMode&&pickedMode.n!==SNAP.world736?.n;
  const card=okTeam&&!stalePick?skill93(mons,{bid,label:source,live:liveMode,shelf:true}):'';
  const issue=stalePick?'本期已变化，请重新选队。':bid===493&&SNAP.client640?C.worldBattle736(SNAP).issue:'';
  const filtered=ids.length<sourceIds.length?'<p class="sub">按出战限制与占用筛选，实际可用 '+ids.length+' 只。</p>':'';
  const body=okTeam?
    filtered+'<div class="names94">'+mons.map(m=>esc(nm(m.i))).join(' · ')+'</div>'+(card||'<p class="sub">'+esc(issue||'当前首领未解锁可复核的合法档位或队伍不合规。')+'</p>'):
    '<p>请在游戏选齐 6 只，或打开首领详情优化推荐队。</p>';
  return {mons,body,card};
}
function shelf94(){
  const title='通用技能 · 首领与对战塔共用';
  if((TAB==='raids'||TAB==='bosses')&&!pendingJump?.revealSkill&&!panelOpen699('skills94'))
    return '<details id="skills94" class="card" data-fold="skills94" data-panel-load699><summary>'+title+'</summary></details>';
  const pick=picked94?.owner===PCP.ugOwner(SNAP)?picked94:null;
  const opts=[...(D.guides?.megaRaids||[]).map(x=>+x.foe),...(D.live?.raids||[]).map(x=>+x.mega),...Object.keys(D.guides?.legends||{}).map(Number)];
  if(SNAP.client640&&D.guides?.world?.boss)opts.push(+D.guides.world.boss);
  const bid=+(pick?.bid||SNAP.cur?.foe||BOPEN||opts[0]);
  const {mons,body}=skillMatch742(bid,pick);
  const choices=[...new Set([bid,...opts])].filter(x=>x&&D.species.sp[x]);
  return '<details id="skills94" class="card" data-fold="skills94"><summary>'+title+'</summary>'+
    '<p class="sub">红关、黄开、绿✓。「备」在少数对局有用，建议保留。「随」在这批样本中没用到。换首领可做单场对比。对战塔和糖厂开局时会记下当时的禁招，途中改动要等下一轮才生效。</p>'+
    mons.filter(Boolean).map(stored94).join('')+
    '<details data-fold="compare99"><summary>单场对比 · 不改变通用方案</summary><label>对手 <select id="foe94">'+choices.map(x=>'<option value="'+x+'" '+(x===bid?'selected':'')+'>'+esc(nm(x))+'</option>').join('')+'</select></label> <button type="button" class="chip" data-reset94>跟随游戏</button>'+body+'</details></details>';
}
pcpAppBus588.on(document,'change',e=>{if(e.target.id==='foe94'){picked94={owner:PCP.ugOwner(SNAP),bid:+e.target.value,ids:picked94?.owner===PCP.ugOwner(SNAP)?picked94.ids:null};render()}});
pcpAppBus588.on(document,'click',e=>{
  const b=e.target.closest?.('[data-reset94],[data-redo94]');
  if(!b)return;
  if(b.hasAttribute('data-reset94')){picked94=null;render();return}
  const k=b.dataset.redo94;
  skillResults.delete(k);
  try{localStorage.setItem(skillStore,JSON.stringify([...skillResults]))}catch(e){report588('skill.clear',e)}
  render();
});

function skillTeam496(members,ug){
  if(!SH||!Array.isArray(members)||!members.length||members.length>(ug?3:6))return null;
  const seen=new Set(),team=[];
  for(const m of members){
    if(!m||typeof m!=='object'||!Number.isInteger(+m.i)||+m.i<=0||!Number.isFinite(+m.l)||+m.l<=0||
      m.r!=null&&(!Number.isInteger(+m.r)||+m.r<0||+m.r>5)||D.bloc?.sp&&!D.bloc.sp[+m.i])return null;
    if(m.u!=null){
      const u=String(m.u);
      if(seen.has(u))return null;
      seen.add(u);
    }
    team.push(skillMember93(m,team.length));
  }
  return team;
}
function skill93(members,opts){
  const team=skillTeam496(members,false);
  if(!team)return '';
  const targetInfo=skillTarget93(opts?.bid,opts);
  if(!targetInfo)return '';
  const {bid,daily,mode,rule}=targetInfo;
  if(!C.teamLegal(daily?team.filter(m=>!m.npc):team,rule))return '';
  const context=skillContext736(members,team,bid);
  if(!context)return '';
  const spec={...context,status93:true,moves440:true,bid,team,night:!!SH.night,weather:SH.weather?.[bid]||null,mode,
    ...(targetInfo.active93?{active93:true}:{}),...(daily?{daily472:true}:{})};
  const key=PCDecisions.skillKey(SNAP,D,PCP_VERSION_SAFE(),93,spec);
  const r=readSkill123(key,spec);
  const tools94='<div class="tools94"><button class="chip" data-redo94="'+key+'">重新评估</button></div>';
  if(skillSpecs.size>=48)skillSpecs.delete(skillSpecs.keys().next().value);
  skillSpecs.set(key,spec);
  const label=esc(opts.label||(opts.live?'出战队':opts.saved?'已存阵容':'推荐队'));
  const rows=['current','open','general','search','best'];
  const hasGuest=team.some((m,i)=>skillGuest93(m,i,daily));
  const valid=!!(r&&rows.every(k=>r[k]?.n===4000&&Number.isFinite(r[k].win)&&r[k].win>=0&&r[k].win<=1)&&
    skillChangesValid93(team,r.changes,daily)&&
    (r.changes.length?r.best.win-r.current.win>=0.02-1e-12&&
      (!Array.isArray(r.best.streams)||!Array.isArray(r.current.streams)||
        r.best.streams.length===r.current.streams.length&&r.best.streams.every((v,k)=>v>r.current.streams[k])):
      Math.abs(r.best.win-r.current.win)<1e-12));
  if(r&&!valid)skillResults.delete(key);
  if(!valid)return '<button class="chip opt93" data-skill="'+key+'">'+(skillJob?.key===key?'对比中 · 点此停止':skillFailed===key?'重新对比招式':label+' · 对比禁招')+'</button>';
  const rate=x=>esc(pcW(x));
  const target=esc(nm(bid))+(spec.world736?' · 第 '+spec.world736.n+' 期 · '+
    (mode?.chroma?'异色捕获':mode?.tier?'精英 '+mode.tier+' 档':'普通捕获'):
    spec.daily472?' · 每日团战':spec.mode?.chroma?' · 闪光档':spec.mode?.tier?' · '+spec.mode.tier+' 档':'');
  const action=r.changes.length?'改 '+r.changes.length+' 招 · 胜率 '+rate(r.current.win)+' → '+rate(r.best.win):'保留当前招式 · 胜率 '+rate(r.current.win);
  const summary='<b>'+label+' · '+action+'</b><div>'+target+' · 同队模拟</div>';
  const values='<div class="sub">当前 '+rate(r.current.win)+' · 全开 '+rate(r.open.win)+' · 通用 '+rate(r.general.win)+' · 搜索 '+rate(r.search.win)+'</div>';
  const who=[...new Set(r.changes.map(x=>x.i))];
  const steps=who.map(i=>{
    const m=team[i],names=on=>r.changes.filter(x=>x.i===i&&x.enable===on).map(x=>esc(x.name)).join('、');
    const on=names(true),off=names(false);
    const line=[on?(off?'先开 ':'开 ')+on:'',off?(on?'再关 ':'关 ')+off:''].filter(Boolean).join('，');
    return '<div>'+(i+1)+'. '+(m.s?'异色':'普通')+esc(nm(m.i))+' · <strong>'+line+'</strong></div>';
  }).join('');
  return '<section class="opt93" data-tip93="'+key+'">'+summary+steps+values+
    '<small>各 2 组，每组 2000 场。两组都提高且平均至少多 2 个百分点才建议改。只供本场参考，不自动改招。'+(hasGuest?'客席/盟友仅参与模拟，不改其招式。':'')+'</small>'+tools94+'</section>';
}
pcpAppBus588.on(document,'toggle',e=>{
  if(e.target.id==='skills94'&&!e.target.open&&skillJob&&e.target.querySelector('[data-skill="'+skillJob.key+'"]')){stopSkill();render()}
},true);
function skillCard(members,opts){
  const ug=!!opts?.biome,team=skillTeam496(members,ug);
  if(!team)return '';
  const target=ug?null:skillTarget93(opts?.bid,opts);
  if(!ug&&!target)return '';
  const daily=!!target?.daily;
  if(ug&&(!SH.ugLimit||!C.canEngUg(opts.biome,team)||opts.mode!=null&&(typeof opts.mode!=='object'||opts.mode.tier||opts.mode.chroma)))return '';
  if(ug?!C.teamLegal(team,C.BOSSRULE.ug):!C.teamLegal(daily?team.filter(m=>!m.npc):team,target.rule))return '';
  const bid=ug?+opts.bid:target.bid;
  const context=skillContext736(members,team,ug?null:bid);
  if(!context)return '';
  const spec=ug?{...opts,...context,team,limit:SH.ugLimit}:{...opts,...context,team,bid,night:!!SH.night,weather:SH.weather?.[bid]||null,
    mode:target.mode,...(target.active93?{active93:true}:{}),...(daily?{daily472:true}:{})};
  const key=PCDecisions.skillKey(SNAP,D,PCP_VERSION_SAFE(),2,spec);
  if(skillSpecs.size>=48)skillSpecs.delete(skillSpecs.keys().next().value);
  skillSpecs.set(key,spec);
  const r0=readSkill123(key,spec);
  const r=r0&&r0.changes.every(x=>Number.isInteger(x.i)&&x.i>=0&&x.i<team.length&&!skillGuest93(team[x.i],x.i,daily)&&team[x.i].i!==132)?r0:null;
  if(r0&&!r)skillResults.delete(key);
  if(!r)return `<button class="chip" data-skill="${key}">${skillJob?.key===key?'计算中 · 点此停止':skillFailed===key?'重试技能对比':'对比技能开关'}</button>`;
  const fmt=v=>ug?'平均通过至 '+v.floor.toFixed(1)+' 层':(100*v.win).toFixed(2)+'% · '+v.turns.toFixed(2)+' 回合';
  const describe=x=>esc(nm(team[x.i].i))+' · '+(x.enable?'开启':'关闭')+esc(x.name);
  return `<details class="why" data-fold="skill-${key}"><summary>技能 · ${r.changes.length?describe(r.changes[0]):r.count?'暂不建议调整':'没有可比较的开关'}</summary>
    <p>当前 ${fmt(r.base)}</p>${r.changes.map(x=>'<p>'+describe(x)+' → '+fmt(x.result)+'</p>').join('')}
    <p class="sub">单项初筛 ${r.count} 项 · 复核 ${r.checked} 项，每项 ${ug?'128 趟，至少多 2 层':'2000 场，胜率提高至少 1 个百分点，或胜率不降且达到 80% 并快至少 0.1 回合'}。效果不叠加。</p></details>`;
}
pcpAppBus588.on(document,'visibilitychange',()=>{if(document.hidden)stopSkill()});
pcpAppBus588.on(window,'pagehide',stopSkill);
pcpAppBus588.on(document,'click',e=>{
  const btn=e.target.closest?.('[data-skill]'),key=btn?.dataset.skill,spec=skillSpecs.get(key);
  if(!spec||document.hidden)return;
  const same=skillJob?.key===key;stopSkill();if(same){render();return}
  let worker;
  try{worker=spawnWorker588('worker.js','skill')}catch(e){report588('skill.spawn',e);skillFailed=key;render();return}
  const job=skillJob={worker,key,tab:TAB};
  const finish=r=>{
    if(skillJob!==job)return;
    stopSkill();skillFailed=r?'':key;
    if(r){
      skillResults.set(key,r);
      while(skillResults.size>60)skillResults.delete(skillResults.keys().next().value);
      try{localStorage.setItem(skillStore,JSON.stringify([...skillResults]))}catch(e){report588('skill.write',e)}
    }
    if(!document.hidden&&TAB===job.tab){
      render();

    }
  };
  job.timer=setTimeout(()=>finish(null),29000);
  worker.onerror=worker.onmessageerror=()=>finish(null);
  worker.onmessage=({data})=>{if(data.t==='skillResult')finish(data.res);else if(data.t==='fail')finish(null)};
  try{worker.postMessage({t:'skillAudit',spec,base:window.PCP_DATA_BASE||'data/'})}catch(e){report588('skill.send',e);finish(null);return}
  render();
});
let replayJob=null;
function stopReplay(){
  if(!replayJob)return;
  clearTimeout(replayJob.timer);replayJob.worker.terminate();replayJob=null;
}
function replayCard(team,opts){
  if(!team?.length||!SNAP?.seed)return '';
  const mons=team.slice(0,6).map(row=>monBy(row.u)||row).map(({u,i,l,r,s,taste,b})=>({u,i,l,r,s,taste,b,x:0}));
  if(mons.some(m=>!m.u||!m.i||!m.l))return '';
  const candy=opts.mode==='candy',story=SNAP.story||{};
  const spec={...opts,mons,client640:SNAP.client640===true,client641:!!SNAP.client641,god736:SNAP.god736?.bonus,faces736:candy?undefined:SNAP.god736?.faces,seed:SNAP.seed,night:!!SNAP.bossNight,weather:SNAP.bossWeather?.[opts.bid],
    chapter:story.chapter||0,unlocked:story.unlocked||0,badges:story.badges||[],autoSwitch:candy||SNAP.autoSwitch!==false,
    dexCaught:SNAP.dexCaught||[],dexShiny:SNAP.dexShiny||[],buddy:SNAP.buddy};
  const key=PCP.inputHash(JSON.stringify([apiBuildId(),D.meta?.game?.bundle,spec])),r=replayCache.get(key);
  function apiBuildId(){return (window.browser||window.chrome)?.runtime?.getManifest?.()?.version||'dev'}
  if(replayInputs.size>=6)replayInputs.clear();
  replayInputs.set(key,spec);
  if(r&&!r.err){
    const label=candy?'从第 1 层跑 '+r.n+' 趟 · 平均通过 '+(r.sum/r.n).toFixed(1)+' 层（'+r.low+'–'+r.high+'） · 双打 '+r.doubles+' 场':
      '满血进入首领战 · '+r.sum+'/'+r.n+' 胜 · 光环 ×'+Number(r.aura).toFixed(3);
    const diff=r.other?.n===r.n?(r.sum-r.other.sum)/r.n:null;
    const compare=diff==null?'':'<br>自动换人'+(spec.autoSwitch?'开':'关')+' · 对照组'+(spec.autoSwitch?'关':'开')+' '+(candy?(r.other.sum/r.n).toFixed(1)+' 层':r.other.sum+'/'+r.n+' 胜')+' · '+(Math.abs(diff)<(candy?1:.05)?'样本差距小':(diff>0?'当前设置领先':'对照设置领先')+(candy?Math.abs(diff).toFixed(1)+' 层':(100*Math.abs(diff)).toFixed(1)+' 个百分点'));
    return '<p class="sub" data-replayed>'+label+compare+'</p>';
  }
  const active=replayJob?.key===key;
  return '<button type="button" class="chip" data-replay="'+key+'" '+(active?'disabled':'')+'>'+
    (active?'复算中…':r?.err?'重试复算':candy?'换人开关各算 16 趟':'换人开关各算 96 场')+'</button>';
}
pcpAppBus588.on(document,'visibilitychange',()=>{if(document.hidden)stopReplay()});
pcpAppBus588.on(document,'click',e=>{
  const btn=e.target.closest?.('[data-replay]'),key=btn?.dataset.replay;
  if(!key||!replayInputs.has(key)||document.hidden)return;
  stopReplay();
  const spec=replayInputs.get(key);
  const experiment={...spec,team:spec.mons.map(m=>m.u),items:{},wildN:0,buffs:{},roam:{at:{},caught:[]}};
  let worker;
  try{worker=spawnWorker588(spec.mode==='candy'?'candy-worker.js':'giant-worker.js','replay')}catch(e){report588('replay.spawn',e);btn.textContent='当前无法启动复算';return}
  const job=replayJob={worker,key,tab:TAB};
  function finish(r){
    if(replayJob!==job)return;
    stopReplay();
    if(replayCache.size>=12)replayCache.delete(replayCache.keys().next().value);
    replayCache.set(key,r);
    if(!r.err)try{localStorage.setItem(replayStore,JSON.stringify([...replayCache].filter(([,v])=>v&&!v.err)))}catch(e){report588('replay.write',e)}
    if(!document.hidden&&TAB===job.tab)render();
  }
  worker.onmessage=e=>finish(e.data);
  worker.onerror=worker.onmessageerror=()=>finish({err:true});
  job.timer=setTimeout(()=>finish({err:true}),29000);
  btn.disabled=true;btn.textContent='复算中…';
  worker.postMessage({experiment,compareSwitch:true});
});

// Only share results inside the same immutable snapshot and combat context.
const swapCache=new WeakMap();
// Bound numerical history separately from the player's selected skill plans.
const memo94=(()=>{
  const slot='pcp-finished94';
  let rows=new Map(),timer;
  try{rows=new Map(JSON.parse(localStorage.getItem(slot)||'[]'))}catch(e){report588('memo.read',e)}
  function flush(){if(!timer)return;clearTimeout(timer);timer=null;
    try{localStorage.setItem(slot,JSON.stringify([...rows]))}catch(e){report588('memo.write',e)}
  }
  pcpAppBus588.on(window,'pagehide',flush);
  pcpAppBus588.on(document,'visibilitychange',()=>{if(document.hidden)flush()});
  return {
    key:(kind,args)=>kind+PCP.inputHash(JSON.stringify([D.meta?.game?.bundle,PCP.ugOwner(SNAP),args])),
    get:key=>rows.get(key),
    clear(){rows.clear();try{localStorage.removeItem(slot)}catch(e){report588('memo.clear',e)}},
    put(key,r){if(!r||r.err||r.invalid||r.partial)return;
      rows.set(key,r);while(rows.size>60)rows.delete(rows.keys().next().value);
      if(!timer)timer=setTimeout(flush,350);
    }
  };
})();
function swapTrial(id,team){
  let memo=swapCache.get(SNAP);
  if(!memo||memo.context!==SH){memo={context:SH,results:new Map()};swapCache.set(SNAP,memo)}
  const key=JSON.stringify([id,team]);
  if(memo.results.has(key))return memo.results.get(key);
  const stamp=memo94.key('swap',[id,C.zoneInfo(id),SH.night,SH.weather?.[id],team.map(m=>[m.i,m.l,m.r,m.s,m.b,m.taste,m._o,m.s?SH.bonus(m):0])]);
  const prior=memo94.get(stamp),result=prior||C.bossWin(id,team,SH,10000);
  if(!prior&&result.trial?.n)memo94.put(stamp,result);
  if(memo.results.size>=48)memo.results.delete(memo.results.keys().next().value);
  memo.results.set(key,result);
  return result;
}
function bossDetail(b){const p=b.plan;if(p&&p.quick&&window.PCP_CACHE&&PCP_CACHE.prioritize)try{PCP_CACHE.prioritize('boss|'+b.bid+'|'+b.size+(b.isLeg&&b.tier&&b.tier.elite?'|e':''))}catch(e){report588('boss.priority',e)}if(!p&&window.PCP_CACHE?.failed&&!PCP_CACHE.progress().running)return '<p role="status">配队中断 · '+esc(PCP_CACHE.prog?.err||'未完成')+'</p><button class="chip" data-retryboss97>重新配队</button>';
  if(!p)return (window.PCP_CACHE&&PCP_CACHE.progressFor(['boss','bossAlt']).running)?`${progFor(['boss','bossAlt'],'正在算这只首领的队伍')}<p class="sub">算好了这里会自动显示。</p>`:`<p class="sub">暂无可用队伍，请检查队员占用。</p><button class="chip" data-retryboss97>重新配队</button>`;
  const size=b.size;const SI=b.cat==='宝可方块首领'?null:standIn(p);let h;
  if(SI){h=`<!--HERO--><div class="hero-mini"><div class="hm-t">现在用替补 · ${winText(p.alt)}</div>${team6(p.alt.team.slice(0,6),{slots:6})}</div>`+planTwo(p)+`<details class="p2-full" data-fold="boss-main"><summary>主力归队后的完整队伍</summary>${team6(p.team.slice(0,6),{slots:6})}</details><!--/HERO-->`}
  else{h=`<!--HERO--><div class="hero-mini"><div class="hm-t">${p.quick?'⏳ 先给你一队能用的（还在找更好的）':!p.stale&&C.bossPerfect514?.(p)&&p.tempo647?'全胜队里优先选快的':'🏆 用你的宝可梦排的最好队伍'}：${winText(p)}</div>${team6(p.team.slice(0,6),{slots:6})}</div>`;
  if(size>6)h+=`<div class="gteam six">${p.team.slice(6).map((m,i)=>monCard(m,i+6)).join('')}</div>`;h+='<!--/HERO-->'}
  const ready647=SI?p.alt:p;
  if(!p.stale&&!p.quick&&!p.altQuick&&!ready647?.quick&&bossTime674(ready647)!=null&&ready647.tempo647){
    const race=ready647.tempo647;
    const note=race.limited?'只比完了部分候选，先用这队。':race.chosen<race.initial?
      '这队又测了两轮，每轮 2,000 场全胜。':race.tested?'这次没找到能稳定提速的全胜替补。':'没有其他合适的替补。';
    h=h.replace('<!--/HERO-->','<p class="sub" data-tempo647>'+note+' 时间按战斗行动估算，不含进场和结算。</p><!--/HERO-->');
  }
  if(p.prior647&&!p.stale&&!p.quick&&!SI){
    const race=C.bossRace647?.(p.prior647,p);
    if(race)h='<p class="stale-note" data-boss-race647>当前队 → 推荐队 · '+esc(race)+'</p>'+h;
  }
  if(p.savedBest&&!p.quick&&!p.stale)h='<p class="stale-note">建议保留好友预设 · 模拟胜率 '+pcW(p.savedBest.win)+C.bossPace514(p.savedBest)+'。下方为自有队和培养建议。</p>'+h;
  if(b.isLeg&&b.bid!==493&&!p.stale&&!p.quick&&!b.tier?.elite)
    h+=replayCard(SI?p.alt.team:p.team,{mode:'legend',bid:+b.bid});
  if(b.isLeg&&!p.stale&&String(SNAP.cur?.foe)!==String(b.bid)){
    const activeOwn560=SI?p.alt:p;
    const saved=C.savedZoneEstimate(b.bid,SNAP,SH,activeOwn560.team,b.tier?.elite);
    if(saved){
      const hasLoan560=saved.team.some(m=>m?.borrowed);
      const race=!p.quick&&!p.altQuick&&!activeOwn560.quick&&C.bossRace647?.(saved,activeOwn560);
      if(race){
        h='<p class="stale-note" data-boss-race647>'+(saved.fallback?'主队':'预设队')+' → 推荐队 · '+esc(race)+'</p>'+h;
      }else if(hasLoan560&&saved.win>=(+activeOwn560.win||0)-1e-9&&!(saved.win===1&&activeOwn560.win===1)){
        h=`<p class="stale-note">🏆 已同步自动选队最优阵容（5 自有＋1 好友借宠）：${saved.team.map(mon=>esc(nm(mon.i))).join('、')}，满血模拟胜率 <b>${pcW(saved.win)}</b>${C.bossPace514(saved)}。下方为纯自有队与培养建议。</p>`+h;
      }else{
        h+=`<p class="stale-note">${saved.fallback?'这个区域没设可用队伍，会用主队。主队':'这个区域的预设队'}和推荐队不同。直接进场会用：${saved.team.map(mon=>esc(nm(mon.i))).join('、')}（${saved.team.length} 只），满血模拟胜率 ${pcW(saved.win)}${C.bossPace514(saved)}。开启选人标记后，打开首领选人窗口可自动放入推荐队，不会开战。</p>`;
      }
    }
  }
  if(p.quick||p.alt?.quick)h+=`<p class="stale-note">这是初算结果，后台还在复核。</p>`;
  if(p.stale||p.alt?.stale)h+=`<p class="stale-note">上次的结果，正在重新核对。</p>`;
  const stable=p.win>=0.9995;
  // P-05：展开首领卡片时才由后台 Worker 算 bossUps，绝不在主线程同步跑升级模拟；胜率 >99.5% 无需算
  const upsPending=!stable&&p.win<=0.995&&p.ups==null;
  const ups=upsPending?[]:(p.ups||[]);
  const real=ups.filter(u=>!u.hypo);
  const seen=new Set();const steps=[];
  for(const u of ups.filter(u=>!u.hypo).concat(ups.filter(u=>u.hypo))){const key=(u.kind||'')+'|'+(monBy(u.u)||{}).i+'|'+(u.out||'');if(seen.has(key))continue;seen.add(key);
    const helps=!stable&&(u.w1-u.w0>=0.005||(u.w0<0.02&&u.w1<0.02&&(u.d1||0)-(u.d0||0)>=0.02));if(!helps)continue;steps.push(u);if(steps.length>=3)break}
  // 换人步骤直接套到上面的队伍格子里：从推荐队伍出发，按步骤顺序逐个试着套用换人，每次都重新模拟，
  // 只保留让结果更好、又不违反组队规则的换人；同一个位置被两条换人抢时，只留先列的、更好的那条。
  const swapSteps=steps.filter(u=>u.kind==='swap');let finTeam=p.team.slice(),finWin=p.win,finDealt=p.dealt;let applied=new Set(),trial=SI?p.alt.trial:p.trial;
  if(!SI&&!p.swapApplied560&&swapSteps.length){
    // 所有换人步骤的每一种组合都试一遍（最多 3 步 = 7 种），不同位置才能叠加，同一位置只能二选一；
    // 每种组合都重新模拟，并要符合组队规则，最后挑最好的那一种
    const n=swapSteps.length;let best={win:p.win,dealt:p.dealt,set:null,team:null};
    for(let mask=1;mask<(1<<n);mask++){const set=swapSteps.filter((_,i)=>mask>>i&1);const slots=new Set(),us=new Set();let ok=true;const t=p.team.slice();
      for(const u of set){const c=monBy(u.u);if(!c||u.slot==null||slots.has(u.slot)||us.has(c.u)||p.team.some(x=>x.u===c.u)){ok=false;break}slots.add(u.slot);us.add(c.u);t[u.slot]=c}
      if(!ok||!C.teamLegal(t,b.rule||{}))continue;
      const r=swapTrial(b.bid,t);const better=r.win>best.win+1e-9||(Math.abs(r.win-best.win)<=1e-9&&r.dealt>best.dealt*1.01);
      if(better)best={win:r.win,dealt:r.dealt,set,team:t,trial:r.trial}}
    if(best.set){trial=best.trial;finTeam=best.team;finWin=best.win;finDealt=best.dealt;applied=new Set(best.set);
      const inU=new Set(finTeam.map(m=>m.u));const baseU=new Set(p.team.map(m=>m.u));
      const note=x=>{const m=x&&(x.m||x);return m&&inU.has(m.u)&&!baseU.has(m.u)?'🔁 换入':''};
      let hero=`<div class="hero-mini"><div class="hm-t">🏆 把下面的换人都套上以后的队伍（照这个摆）：${winText({win:finWin,dealt:finDealt,trial})}</div>${team6(finTeam.slice(0,6),{slots:6,note})}</div>`;
      if(size>6)hero+=`<div class="gteam six">${finTeam.slice(6).map((m,i)=>monCard(m,i+6,{note:note(m)})).join('')}</div>`;
      const i0=h.indexOf('<!--HERO-->'),i1=h.indexOf('<!--/HERO-->');if(i0>=0&&i1>i0)h=h.slice(0,i0)+hero+h.slice(i1);
      const unused=swapSteps.filter(u=>!applied.has(u));
      if(unused.length)h+=`<p class="sub">其余候选与已换入方案互斥或未提升。</p>`}}
  const steps2=steps.filter(u=>!applied.has(u));
  const ord=['接下来第 1 步','接下来第 2 步','接下来第 3 步'];
  const stepGain=u=>{const dmg=(u.dd!=null?u.dd:u.dp)||0;return u.w1>u.w0+1e-9?`胜率从 ${pct(u.w0)} 升到 <b>${pct(u.w1)}</b>${dmg>0.005?`，平均打掉首领的血多 <b>${(dmg*100).toFixed(2)}%</b>`:''}`:(dmg>=0.005?`胜率都是 ${pct(u.w0)}，但平均打掉首领的血多 <b>${(dmg*100).toFixed(2)}%</b>`:`胜率都是 ${pct(u.w0)}，这一步只是让它更稳一点点`)};
  const train218=steps2.find(u=>!u.hypo&&u.kind!=='swap'&&monBy(u.u)&&u.w1>u.w0);
  if(train218&&!p.stale)h='<div class="next-card ok"><b>先练谁 · '+esc(train218.txt)+'</b><br>'+stepGain(train218)+'</div>'+h;
  if(upsPending){h+=progFor(['bossUps'],'正在后台分析升级建议')||`<p class="sub">⏳ 正在后台分析针对这只首领的升级建议，算好会自动显示…</p>`}
  else if(!steps2.length){if(!stable)h+=`<div class="next-card ok"><span class="nc-ic">✅</span><div class="nc-b"><div class="nc-t">当前盒子暂无更高胜率的单步升级或换人。</div></div></div>`}
  else{h+=`<div class="steps"><div class="steps-h">${applied.size?'换队后优先培养':'优先提升顺序'}</div><ol class="steplist">${steps2.map((u,i)=>{const m=monBy(u.u);return `<li class="step ${u.hypo?'hypo':''}"><span class="step-n">${i+1}</span>${m?sprImg(m.i,m.s):''}<span class="step-t"><b>${ord[i]}：</b>${esc(u.txt)}${u.hypo?'（假设）':''}<br><span class="step-g">${stepGain(u)}</span></span></li>`}).join('')}</ol></div>`}
  if(!p.stale&&!p.quick&&!p.altQuick&&size<=6){
    const team=(SI?p.alt.team:finTeam).map(m=>monBy(m.u)||m);
    const elite=!!(b.rule?.elite||b.tier?.elite||b.cat==='传说超级团体战');
    const card=skill93(team,{bid:b.bid});
    h=h.replace('<!--/HERO-->',()=>card+'<!--/HERO-->');
    const single93=trial?skillCard(team,{bid:+b.bid,elite}):'';
    if(single93)h+='<details class="why" data-fold="single-'+b.bid+'"><summary>单项技能对比</summary>'+single93+'</details>';
  }
  if(Number.isFinite(trial?.turns)&&trial.turns>0&&Array.isArray(trial.moves)&&!p.stale){
    const nameByMove=panelMoveNames736();
    const matchup=+b.bid===71301?' · 水／恶 · 雷暴':'';
    const lines=trial.moves.filter(m=>m?.id!=null&&m.key!=null&&Number.isFinite(m.eff)).map(m=>esc(nm(m.id))+' · '+esc(nameByMove.get(m.key)||m.key)+' ×'+m.eff);
    h+=`<details class="why" data-fold="boss-turns"><summary>平均 ${trial.turns.toFixed(2)} 回合${matchup}</summary>
      ${+b.bid===71301?'<p>电和格斗都克制它，雷暴再提升电招 10%。</p>':''}
      <p class="sub">常规攻击 · 不含天气和本系加成</p>${lines.join('<br>')}</details>`;
  }
  const stats=!bossNote674(ready647)&&bossTrial674({trial,win:SI?p.alt.win:finWin})?
    '逐回合模拟 '+trial.wins+'/'+trial.n+' 胜'+(Number.isFinite(trial.aura)?' · 光环 ×'+trial.aura.toFixed(3):'')+
    (Number.isFinite(trial.hp)?' · 首领 HP '+trial.hp:'')+'。':'当前仅有估计值。';
  h+=`<details class="why" data-fold="boss-rules"><summary>看详情</summary><p class="sub">${stats}组队限制按游戏里的规则：同一种可带普通和异色各 1 只。莱希拉姆和焰白酋雷姆、捷克罗姆和暗黑酋雷姆不能同队。${ruleTxt(b.rule)}</p></details>`;
  h=h.replace('<!--/HERO-->',`<p class="rule-chip">📜 组队限制：${ruleTxt(b.rule)}</p><!--/HERO-->`);
  return h+bossTeamActions(b,p,finTeam,applied,SI,upsPending)}
// 传说首领：游戏里每只传说给每个人一条递增的难度线（存档 elite[区域].t = 已经打过的最高档，下一次打 t+1 档，最多 5 档；
// 5 档打完后是「捕捉 ✨」那一场，也按精英 5 打）。所以这里不让你选模式，直接读存档里你现在要打的那一档。
// 游戏源码（variants/live.js）：LegendZones.eliteBest = S.elite[id].r.t（或 .t）；eliteCan(id,tier) 要 tier === eliteBest+1；chromaStage：5 档打完、捕捉 ✨ 没赢/没抓 = 1/2，抓到 = 3；
// 精英战每队最多 1 只传说或幻兽（CONFIG.ELITE.LEGENDS = 1）。还没抓到的传说，打的是普通捕捉战，传说数量不限。
function bossTier(bid,caught=new Set((SNAP?.dexCaught||[]).map(Number)),drives){
  if(+bid===493&&SNAP?.client640){
    const w=C.worldBattle736(SNAP),best=w.chroma||w.stage==='done'?5:Math.max(0,w.tier-1);
    return {elite:w.tier,best,done:w.stage==='done',chroma:w.chroma,txt:w.issue||(w.chroma?'异色捕获':w.elite?'精英 '+w.tier:'普通捕获')};
  }
  if(C.isDrive93(+bid)){
    const st=C.driveStage496(+bid,SNAP,drives);
    if(st==='normal')return {elite:0,drive:st,txt:'卡带无精英档：现在打的是普通捕捉战，队伍里传说数量不限'};
    if(st==='locked')return {elite:0,drive:st,txt:'卡带无精英档：普通形态已捕获，需先捕获本体盖诺赛克特异色才解锁异色捕捉'};
    if(st==='capture')return {elite:5,best:5,chroma:1,drive:'chroma',txt:'卡带无精英档：本体异色已捕获且卡带区域已完成，现在是「捕捉 ✨」那一场（按本体异色倍率与精英 V 规则），每队最多 1 只传说或幻兽'};
    return {elite:5,best:5,done:1,drive:st,txt:'卡带无精英档：普通与「捕捉 ✨」都已捕获'};
  }
  const base=(D.species.sp[bid]&&D.species.sp[bid].b)||bid;
  if(!caught.has(+bid)&&!caught.has(+base))return {elite:0,txt:'你还没抓到它：现在打的是捕捉战，队伍里传说数量不限'};
  const E=(SNAP&&SNAP.elite)||null;const e=E&&(E[C.bossZone(bid)]||E[bid]||E[base]);const best=e?(e.r&&e.r.t!=null?+e.r.t:+e.t)||0:0;
  if(best<5)return {elite:best+1,best,txt:`你现在打的是第 ${best+1} 档（精英 ${['I','II','III','IV','V'][best]}）${best?`，前 ${best} 档已经打过了`:''}，每队最多 1 只传说或幻兽`};
  const cx=e&&e.cx;if(cx&&cx.caught)return {elite:5,best,done:1,txt:'5 档和「捕捉 ✨」都打完了；再打还是按精英 V 的规则，每队最多 1 只传说或幻兽'};
  return {elite:5,best,txt:'5 档都打过了，现在是「捕捉 ✨」那一场（按精英 V 打），每队最多 1 只传说或幻兽'}}
// 读取存档中的传说捕获尝试次数。
function legEta758(b,p=availableBoss674(b.plan)){
  const t=b.tier;
  if(!b.isLeg||!t||b.cleared||t.done||t.drive==='locked'||t.elite&&!(t.best>=5))return '';
  return C.legendEta758?.(SNAP,b.bid,!!t.elite,p)||'';
}
function legendCaptureInfo(b,T){
  if(SNAP?.client640&&PCP.megaIds417?.includes(+b.bid)){
    const normal=PCP.megaCapture640(SNAP,b.bid);
    return '<p class="sub">'+megaOdds640(b.bid,normal.caught)+' · 两阶段分别计数，树果不加成。</p>';
  }
  if(T.drive==='locked')return '<p class="sub">卡带无精英档：需先捕获本体盖诺赛克特异色后才解锁卡带异色捕捉。</p>';
  if(T.elite){const E=(SNAP&&SNAP.elite)||{};const zone=C.bossZone(b.bid)??b.bid;const e=E[zone]||E[b.bid]||{};const cx=e.cx||{};const ct=SNAP?.cxTries?.[zone]||SNAP?.cxTries?.[b.bid];const n=Math.max(0,Math.floor(+((ct&&ct.tries)??cx.tries)||0));
    let owned=0,shiny=false;
    for(const m of SNAP?.mons||[])if(+m.i===+b.bid){owned++;if(m.s)shiny=true}
    const box=owned?' · 箱中 '+esc(nm(b.bid))+' '+owned+' 只'+(shiny?'（含异色）':''):'';
    const state=T.best<5?'精英战不投球':cx.caught||ct?.caught?'异色已捕获':
      '异色已投 '+n+' 球 · 固定 1%，树果无效'+fixedBall736();
    return '<p class="sub">'+state+box+'</p>';
  }
  const count=PCP.legendThrows(SNAP,b.bid);
  if(count==null)return '<p class="sub">投球次数待同步</p>';
  const buff=PCP.huntActive(SNAP,'capture',Date.now());
  const mult=buff?(buff.key==='golden-razz-berry'?1.5:buff.key==='razz-berry'?1.25:1):1;
  const isWb=+b.bid===493,isMega=Array.isArray(PCP.megaIds417)&&PCP.megaIds417.includes(+b.bid);
  if(isWb)return '<p class="sub">已投 '+count+' 球 · 固定 1%，树果无效，无保底'+fixedBall736()+'</p>';
  const lc=PCP.legendCatch559?PCP.legendCatch559(count,mult,{wb:isWb,mega:isMega,elite:!!T.elite}):null;
  const rate=lc?lc.rate:capRate(b.bid,mult);
  if(rate==null)return '';
  const pityNote=lc?.eligible?(lc.pity>0?`（含保底 +${+(lc.pity*100).toFixed(1)}%）`:'（满 250 次未中后每次 +0.1% 保底）'):'';
  const forecast=legEta758(b);
  const text=forecast||PCP.ballHint736(PCP.bossForecast736(SNAP,{mode:lc?.eligible?'legend':'fixed',tries:count,mult,rate}));
  return '<p class="sub">已投 '+count+' 球 · 单次 '+capTxt(rate)+(mult>1?'（含树果）':'')+pityNote+
    ' · '+esc(text)+(forecast?' · 连续挑战，仅计战斗时间':'')+' · 其他首领投球也占序号</p>';
}

// 精英 V 后进入异色捕获，保留已有阶段编号。
const LSTG={}; let LEGPL=null; function legPlaceOf(bid){if(!LEGPL&&D.legplaces)LEGPL=D.legplaces;if(!LEGPL){LEGPL={}; fetch((window.PCP_DATA_BASE||'data/')+'legplaces.json').then(r=>r.json()).then(j=>{LEGPL=j;D.legplaces=j; try{if(TAB==='bosses')render()}catch(e){report588('boss.render',e)}}).catch(e=>report588('boss.load',e)); return '';} const x=LEGPL[bid]||LEGPL[String(bid)]; return x&&x.place?x.place:'';}

function legStage(bid,tier){
  if(+bid===493&&SNAP?.client640){
    const w=SNAP.world736,b=C.worldBattle736(SNAP);
    if(!w?.n||w.stale||w.first&&!PCP.worldCalendar866(w)?.valid)return {n:0,lab:'本期待同步',tip:b.issue};
    if(w.stage==='shield')return {n:0,lab:'第一面护盾',tip:'击破护盾后开放普通捕获'};
    if(w.stage!=='capture'||w.captureEnd<=Date.now())return {n:0,lab:'本期已结束',tip:b.issue};
    if(w.two&&w.ready)return {n:0,lab:'第二面护盾',tip:b.issue};
    if(b.stage==='done')return {n:8,lab:'已通关',tip:b.issue};
    if(b.issue)return {n:0,lab:w.second?'属性待揭晓':'等待第二面护盾',tip:b.issue};
    if(!b.elite)return {n:0,lab:'普通捕获',tip:'每胜投球一次，固定 1%，树果无效'};
  }
  if(SNAP?.client640&&PCP.megaIds417.includes(+bid)){
    const e=SNAP.elite?.[bid];
    if(e?.cx?.caught)return {n:8,lab:'已通关',tip:'异色已经抓到'};
    if(e?.mcCaught&&e.t<5)return {n:e.t+1,lab:'精英 '+(e.t+1),tip:'通过精英 V 后进入异色捕获'};
    const shiny=!!e?.mcCaught,c=PCP.megaCapture640(SNAP,bid,shiny);
    return {n:shiny?7:0,lab:(shiny?'异色':'普通')+'捕获 · '+Math.round(c.rate*1000)/10+'%',tip:megaOdds640(bid,shiny)+'，树果不加成'};
  }
  const T=tier||bossTier(bid);const k=(T.drive||C.bossStage('boss|'+bid+'|6|e',SNAP))+'|'+(SNAP&&SNAP.readAt)+'|'+(T.elite||0)+'|'+(T.best||0)+'|'+(T.done||0);if(LSTG[bid]&&LSTG[bid].k===k)return LSTG[bid].v;let v;
  if(T.drive==='locked')v={n:6,lab:'待本体异色',tip:'卡带无精英档：需先捕获本体盖诺赛克特异色才解锁异色捕获'};
  else if(!T.elite)v={n:0,lab:'普通捕捉',tip:T.drive?'卡带无精英档：打普通捕捉战':'还没抓到：打普通捕捉战'};
  else if(T.best<5)v={n:T.best+1,lab:'精英 '+(T.best+1),tip:'精英 '+(T.best+1)+' 档（通过 V 后进入异色捕获）'};
  else{const E=(SNAP&&SNAP.elite)||{};const e=E[C.bossZone(bid)]||{};const cx=e.cx||{};
  v=T.done||bid!==493&&cx.caught?{n:8,lab:'已通关',tip:'异色已经抓到'}:{n:7,lab:'异色捕获 · 1%',tip:'每胜投球一次，固定 1%，不吃莓果加成'}}
  LSTG[bid]={k,v};return v}
function legStageTag(bid,tier){const s=legStage(bid,tier);return ' <span class="lstg" title="'+esc(s.tip)+'">'+esc(s.lab)+'</span>'}
let LEGORD=null;
function legOrderCard(L,filtered=false){
  const ex=localStorage.getItem('pcp-legex')!=='0';
  const legs=L.filter(b=>b.isLeg&&b.bid!==493&&!b.cleared&&!b.roaming222&&b.tier?.drive!=='locked');
  // bossList creates new row objects when an owner, selection or cached
  // result changes. Equal percentages alone do not identify a lineup.
  if(!SNAP?.buffs?.capture&&LEGORD&&LEGORD.snap===SNAP&&LEGORD.places===LEGPL&&LEGORD.ex===ex&&LEGORD.filtered===filtered&&
      LEGORD.legs.length===legs.length&&legs.every((b,i)=>LEGORD.legs[i]===b))return LEGORD.html;
  const B=bossBusy671(),rows=[];
  for(const b of legs){
    const st=legStage(b.bid,b.tier);
    if(st.n===8)continue;
    // Keep the previous on-demand, 400-round preview for a missing reserve.
    // Do not look up or simulate a second team when an actual result exists.
    const full=b.plan||(b.needsAlt674&&bossPlanFor(b.bid,6,b.rule,!!b.tier?.elite,null,true));
    if(!full)continue;
    const rest=availableBoss674(full),use=ex?rest:full;
    if(!use?.team?.length)continue;
    rows.push({b,st,full,rest,use});
  }
  rows.sort(bossOrder674);
  const GZ=Object.fromEntries(GENZ);
  const li=rows.slice(0,12).map(({b,full,rest,use},i)=>{
    const eta=legEta758(b,use),where=legPlaceOf(b.bid)||GZ[b.gen]||'';
    const sub=full.anyBusy,preview=!ex&&sub;
    const waiting=sub&&bossNote674(full)===''&&bossNote674(rest)===''&&full.win>rest.win+.05;
    const team=use.team.slice(0,6).map(m=>sprImg(m.i,m.s,'sm')).join('');
    const title=preview?'全员归队后':sub?'替补':'现在';
    const compare=sub&&!bossNote674(use)?(preview?'现在用替补 '+bossLabel674(rest):'归队后 '+bossLabel674(full)):'';
    const meterHtml=Number.isFinite(use.win)&&!bossNote674(use)?meter(Math.round(10000*use.win),10000,'推荐队伍胜率'):'';
    return '<li class="lo-row'+(waiting?' lo-wait':'')+'" data-lo="'+b.bid+'"><span class="lo-n">'+(i+1)+'</span>'+
      sprImg(b.bid,false)+'<span class="lo-t"><b>'+esc(b.title)+'</b>'+legStageTag(b.bid,b.tier)+
      '<span class="lo-result">'+title+' · <b>'+esc(bossLabel674(use))+'</b></span>'+
      (eta?'<small class="lo-compare">'+esc(eta)+'</small>':'')+
      (compare?'<small class="lo-compare">'+esc(compare)+'</small>':'')+
      '<span class="lo-team">'+team+'</span>'+meterHtml+
      (where?'<small class="lo-where">'+esc(where)+'</small>':'')+
      '<button type="button" class="lo-open" data-bo="'+b.bid+'">查看条件与配队 ›</button></span></li>';
  }).join('');
  let html='<section class="card legord"><h3>'+(filtered?'筛选结果':'传说首领')+' · '+(ex?'推荐顺序':'全员归队后')+'</h3>';
  if(B.size||!ex){
    let under=0,pen=0;
    for(const t of B.values()){if(t.where==='under')under++;if(t.where==='pension')pen++}
    const away=[under?'地下 '+under+' 只':'',pen?'培育屋 '+pen+' 只':''].filter(Boolean).join(' · ');
    html+='<button type="button" class="chip '+(ex?'on':'')+'" data-legex="'+(ex?'0':'1')+'">'+
      (ex?(away?away+' · ':'')+'看全员':'只看现在能上场的')+'</button>';
  }
  html+='<details class="why"><summary>推荐依据</summary>先看模拟胜率。全胜时，按 4 倍速下的预计战斗时间从短到长排，不含进场和结算。初算和旧结果放在后面。精英 V 后每次打赢有 1% 的机会捕获。</details>';
  html+=rows.length?'<ol class="lo-list">'+li+'</ol>'+(rows.length>12?'<p class="sub">这里只列前 12 个，其他 '+(rows.length-12)+' 个在下面的地区列表里。</p>':''):'<p class="sub">点开首领计算配队，算完就会排在这里。</p>';
  html+='</section>';
  LEGORD={snap:SNAP,places:LEGPL,ex,filtered,legs,html};
  return html;
}
if(!window.__pcpLegExHooked){window.__pcpLegExHooked=1;pcpAppBus588.on(document,'click',e=>{const b=e.target.closest&&e.target.closest('[data-legex]');if(!b)return;e.stopPropagation();localStorage.setItem('pcp-legex',b.dataset.legex);LEGORD=null;render()})}
if(!window.__pcpBossTeamHooked){
  window.__pcpBossTeamHooked=1;
  pcpAppBus588.on(document,'click',e=>{
    const cpb=e.target.closest&&e.target.closest('#pcp-boss-copy');
    if(cpb){
      teamCopy223('boss',BOSS_LAST_REC,bossFormatCopy(BOSS_LAST_REC),()=>BOSS_LAST_REC);
      return;
    }
    const stb=e.target.closest&&e.target.closest('#pcp-boss-setteam,#pcp-roam-follow222');
    if(stb?.closest('#actions440')&&(!panel417?.result||panel417.day!==PCP.ugDate()||
       panel417.key!==PCMega417.signature(SNAP,panel417.id,panel417.day)||BOSS_LAST_REC?.bid!==panel417.id)){
      render();return;
    }
    if(stb&&BOSS_LAST_REC&&(!BOSS_SETMSG||BOSS_SETMSG.done))bossSendSetTeam(BOSS_LAST_REC,stb.id==='pcp-roam-follow222')
  });
  pcpAppBus588.on(window,'message',e=>{
    if(e.source!==window.parent||!e.data||e.data.pcp!=='set-team-st')return;
    const d=e.data,m=document.getElementById('pcp-boss-setmsg');
    if(d.ctx?.from!=='boss'||d.ctx.fp!==BOSS_LAST_REC?.fp)return;
    if(!m&&!(BOSS_SETMSG&&!BOSS_SETMSG.done))return;
    if(d.done){
      if(BOSS_SETMSG&&!BOSS_SETMSG.done){
        clearTimeout(BOSS_SETTIMER);
        BOSS_SETMSG={fp:BOSS_LAST_REC?.fp,t:Date.now(),done:true,ok:!!d.ok,m:(d.ok?'✅ ':'⚠️ ')+(d.msg||(d.ok?'已放进出战队伍':'未能放进出战队伍'))};
        if(m)m.textContent=BOSS_SETMSG.m;
      }
    }else if(BOSS_SETMSG&&!BOSS_SETMSG.done){
      const t0=Date.now();
      BOSS_SETMSG={fp:BOSS_LAST_REC?.fp,t:t0,done:false,ok:false,m:'⏳ '+(d.msg||'换队中…')};
      if(m)m.textContent=BOSS_SETMSG.m;
      armBossSetTimer(t0);
    }
  });
}

// 0.4.20：阿尔宙斯现场诊断（全部读当前玩家自己的存档；按存档快照缓存，只在点开阿尔宙斯时算）
const WB_CANDY_COST=96000;
const WB_BAN=['自爆','大爆炸','食梦','地裂','断头钳','角钻','反击','打鼾','破釜沉舟','真气拳','击掌奇袭','打嗝','同步干扰','上手击'];
const WB_FIGHT=[68,297,534,214,448,475,620];
let WBST=null,WBSTP=null,ARC=null;
function wbStats(){if(WBST)return WBST;if(!WBSTP)WBSTP=fetch((window.PCP_DATA_BASE||'data/')+'wbstats.json').then(r=>r.json()).then(j=>{WBST=j;ARC=null;try{if(TAB==='bosses')render()}catch(e){report588('world.render',e)}}).catch(()=>{WBSTP=null});return null}
function wbCalc(S,ST,preview=false){
  const sp=D.species.sp,result=C.worldShield736(S,ST,sp,D.bloc?.tc,{preview});
  if(S.client640)return result;
  const {power}=result;
  const isT=(m,t)=>((sp[m.i]&&sp[m.i].t)||[]).includes(t);
  const ace=(S.mons||[]).filter(m=>m.s&&!isT(m,'Ghost')&&(m.r||0)>=2&&(m.l||0)>=90).sort((a,b)=>((b.r||0)-(a.r||0))||(b.l-a.l)||(power(b)-power(a))).slice(0,8);
  const fightIds=new Set(WB_FIGHT);const fight=(S.mons||[]).filter(m=>isT(m,'Fighting')&&!isT(m,'Ghost')).sort((a,b)=>(fightIds.has(+b.i)-fightIds.has(+a.i))||((b.s||0)-(a.s||0))||((b.r||0)-(a.r||0))||(b.l-a.l)).filter((m,i,arr)=>arr.findIndex(x=>x.i===m.i)===i).slice(0,8);
  const near=[...ace,...fight].filter((m,i,arr)=>arr.indexOf(m)===i&&(m.l||0)<100&&(m.l||0)>=80).slice(0,6).map(m=>({m,n:C.bigToMax(m,C.candyRules(S,D))})).filter(entry=>entry.n!=null);
  return {...result,ace,fight,near}}
function shield304(run,result){
  const rules=C.candyRules(SNAP,D);
  if(!run.team.length||rules?.cap!==100)return '';
  const dmg=t=>result.estimate(t).dmg;
  const base=run.team.map(x=>x.m);
  const rows=base.flatMap((m,j)=>{
    const goals=[m.r,...new Set([Math.min(5,m.r+1),5])];
    return [...new Set(goals)].map(r=>{
      const up={...m,r,l:100,x:0},gain=dmg(base.with(j,up))-run.dmg;
      return {m,j,up,gain,...C.expense304(m,r,100,rules)};
    });
  }).filter(x=>x.gain>0);
  const chosen=new Set();
  return [['低',1,0],['中',3,1],['高',6,5]].map(([label,n,cap])=>{
    const list=[],t=base.slice();
    for(const x of rows.filter(x=>x.up.r-x.m.r<=cap).sort((a,b)=>cap===5?b.gain-a.gain:b.gain/Math.max(1,b.big)-a.gain/Math.max(1,a.big))){
      if(t[x.j]!==x.m)continue;
      t[x.j]=x.up;list.push(x);if(list.length>=n)break;
    }
    const gain=dmg(t)-run.dmg;
    if(!gain||chosen.has(gain))return '';chosen.add(gain);
    return '<details><summary>'+label+'配 · 首队伤害 +'+gain+' · 宝石 '+list.reduce((a,x)=>a+x.gems,0)+' · 约特大糖 '+list.reduce((a,x)=>a+x.big,0)+'</summary>'+list.map(x=>sprImg(x.m.i,x.m.s,'sm')+esc(nm(x.m.i))+' '+x.m.r+'阶'+x.m.l+'级 → '+x.up.r+'阶100级').join('<br>')+'</details>';
  }).join('');
}
function fixedBall736(){
  return ' · '+PCP.ballHint736(PCP.bossForecast736(SNAP,{mode:'fixed'}))+' · 首领投球共用顺序';
}
function worldView866(now=Date.now()){
  const w=SNAP.world736,ev=D.eventRules569?.upcomingEvents?.find(e=>e.id==='world-boss-arceus-rotating-2027');
  const cal=PCP.worldCalendar866(w,ev,now);
  const ended=w?.stage==='over'||w?.stage==='gone';
  const current=!!w?.n&&!w.stale&&(!w.first||(cal?.pending?PCP.worldCalendar866(w,null,now):cal)?.valid);
  const launch=cal?.pending&&(!w?.n||ended);
  const preview=!!(launch||current&&ended);
  const at=launch?cal.launch:preview?PCR.nextParis(5,18,0,now):0;
  const n=launch?cal.n:preview?w.n+1:current?w.n:cal?.n;
  const label=preview?PCR.bjWhen(at,now)+' 北京时间':!current?'本期待同步':legStage(493).lab;
  return {preview,current,n,at,label};
}
function worldPanel866(w){
  let html='';
  if(w.shield?.hp>0){
    const {hp,left,bars,barsLeft}=w.shield;
    const pct=left/hp*100;
    html+='<div class="arc-progress866"><b>全服护盾还剩 '+(pct>0&&pct<.1?'不足 0.1':pct.toFixed(1))+'%</b> · '+barsLeft+'/'+bars+' 段'+
      '<progress aria-label="全服剩余护盾" value="'+left+'" max="'+hp+'"></progress>'+
      '<small>'+left.toLocaleString('zh-CN')+' / '+hp.toLocaleString('zh-CN')+' 点 · 以游戏最近同步为准</small></div>';
  }
  if(w.stage==='shield')return html+'<p class="sub">破盾后可捕获 24 小时。全服第一人捕获后开启第二面护盾。</p>';
  if(w.stage!=='capture')return html;
  if(w.two&&w.type){
    const strong=Object.entries(D.bloc?.tc||{}).filter(([,chart])=>chart[w.type]>1).map(([t])=>TYPEZ[t]).filter(Boolean);
    if(strong.length)html+='<p>当前'+TYPEZ[w.type]+'属性 · '+strong.join('、')+'系成员伤害 ×1.5</p>';
  }
  const ids=PCP.worldTips866(w,D);
  if(ids.length){
    const group=(name,list)=>list.length?'<b>'+name+'</b><div class="arc-tips866">'+list.map(i=>
      '<span class="mini">'+sprImg(i,0,'sm')+'<small>'+esc(nm(i))+'</small></span>').join('')+'</div>':'';
    html+='<details data-fold="arcTips866-'+w.n+'"><summary>官方推荐 · 本期 '+ids.length+' 只</summary>'+
      group('首发',ids.slice(0,6))+group('替补',ids.slice(6))+'<p class="sub">按官方名单列出，实际配队另看你能上场的成员。</p></details>';
  }
  return html+'<p class="sub">'+(w.second?'破盾成功，捕获已延长 24 小时。':'在首次捕获窗口结束前击破第二面护盾，可再延长 24 小时。')+
    '解锁地下后，精英 I 至 IV 每档可任选 1 颗当期属性的至尊宝石。通过 V 可捕获异色，每期最多 1 只。</p>';
}
function worldCard736(result,chips,view){
  const w=SNAP.world736,g=SNAP.god736,b=C.worldBattle736(SNAP);
  const name=t=>TYPEZ[t]||'待揭晓',types=w?.live||w?.types;
  const active=view.current&&!view.preview,phase=view.preview?'第一面护盾预排':!active?'本期待同步':w.stage==='shield'?'第一面护盾':
    w.stage==='capture'?(w.two?'第二面护盾':w.second?'第二面护盾已破':'普通捕获'):'本期已结束';
  let h='<div class="arc" id="arcdiag"><h4>阿尔宙斯 · '+(view.n?'第 '+view.n+' 期 · ':'')+phase+'</h4>';
  if(view.preview)h+='<p><b>'+view.label+' 开放</b> · 用当前可用成员预排，不计追赶加成。开场后打开游戏世界首领页核对进度。</p><p class="sub">通关神奥联盟后可挑战。第二面护盾的三种属性尚未公布，揭晓后显示当期推荐。</p>';
  if(active)h+=worldPanel866(w);
  if(g?.colours)h+='<p>'+g.colours.map((x,i)=>(i?'异色':'普通')+'五阶 '+x.count+'/18 · 属性 +'+Math.round(x.bonus*100)+'%').join('　')+'</p>';
  else h+='<p>普通形态 '+(g?.normal||0)+'/18 · 五阶形态 '+(g?.count||0)+'/18 · 我方阿尔宙斯战斗属性 +'+Math.round((g?.bonus||0)*100)+'%</p>';
  if(active&&types?.length)h+='<p>'+(w.live?'本场顺序 · '+types.map(name).join(' → ')+' · 当前第 '+(w.phase+1)+' 段':
    '本期属性 · '+types.map(name).join('、')+(w.second?' · 试算覆盖六种出场顺序':''))+'</p>';
  if(active&&w.stage==='capture')h+='<p>捕获截止 '+new Date(w.captureEnd).toLocaleString('zh-CN',{timeZone:'Asia/Shanghai',hour12:false})+'（北京时间）</p>';
  if(view.preview||active&&(w.stage==='shield'||w.two)){
    if(result.issue)h+='<p>'+result.issue+'</p>';
    else{
      const runs=result.runs;
      if(!view.preview)h+='<p>今天还可打 '+w.left+' 次 · 已排除本面出战成员'+(w.two?'':' · 追赶倍率 ×'+result.boost)+'</p>';
      if(!runs.length)h+='<p>没有可用队员。</p>';
      else{
        h+='<p>'+runs.length+' 队预计合计 <b>'+runs.reduce((a,x)=>a+x.dmg,0).toLocaleString()+'</b> 点伤害。按当前属性估算，每次有 ±10% 波动。</p>';
        for(const [i,r] of runs.entries()){
          const label='第 '+(i+1)+' 队 · '+r.team.length+' 只 · '+r.dur.toFixed(1)+' 秒 · 约 '+r.dmg.toLocaleString()+' 点';
          h+='<details'+(i?'':' open')+'><summary>'+label+'</summary><div class="arc-team">'+chips(r.team.map(x=>x.m))+'</div></details>';
        }
        h+=shield304(runs[0],result);
      }
    }
  }
  if(!view.preview&&!active)h+='<p class="sub">请先打开世界首领页同步本期进度。</p>';
  if(active&&b.issue&&w.stage!=='shield')h+='<p class="sub">'+b.issue+'</p>';
  else if(active&&!b.issue){
    if(b.chroma||!b.elite)h+='<p>'+(b.chroma?'异色':'普通')+'捕获 · 每胜一球，固定 1%，树果无效，无保底'+fixedBall736()+'</p>';
    else h+='<p>精英 '+b.tier+' 档 · 每队最多一只传说或幻兽，通关五档后可挑战异色捕获战。</p>';
  }
  h+='<button type="button" class="chip" data-open-bosscalc584="493">试算阿尔宙斯战斗</button>';
  if(active&&!b.issue){
    const pick=picked94?.bid===493&&picked94.owner===PCP.ugOwner(SNAP)?picked94:null;
    const match=skillMatch742(493,pick);
    if(match.card)h+=match.body;
  }
  return h+'</div>';
}
function arceusCard(){
  const ST=wbStats();
  if(!ST)return '<p class="sub">正在读取阿尔宙斯诊断数据…</p>';
  const view=SNAP.client640&&worldView866();
  if(!ARC||ARC.snap!==SNAP||ARC.tc!==D.bloc?.tc||ARC.preview!==view.preview)ARC={snap:SNAP,tc:D.bloc?.tc,preview:view.preview,r:wbCalc(SNAP,ST,view.preview)};
  const R=ARC.r;
  const nm2=m=>esc(nm(m.i))+(m.s?'✨':'')+' '+m.l+'级'+(m.r||0)+'阶';const chips=list=>list.map(m=>'<span class="mini">'+sprImg(m.i,m.s,'sm')+'<small>'+nm2(m)+'</small></span>').join(' ');
  if(SNAP.client640)return worldCard736(R,chips,view);
  const r0=R.runs[0]||{dmg:0,dur:0,team:[]},day=R.runs.reduce((a,x)=>a+x.dmg,0);const money=+((SNAP&&SNAP.money)||0);const totalCandy=R.near.reduce((a,x)=>a+x.n,0);
  let h='<div class="arc" id="arcdiag"><p>点游戏里的「更换」自动填队。护盾战排除当天已出战成员。捕获战另选六只，按攻值和属性估排，不自动开战。</p><h4>🛡️ 第 1 阶段：全服一起打护盾</h4><p class="sub">每天 3 次、每次 6 只、同一天每只只能上 1 次。按游戏公式（每只取物攻、特攻里高的那项，异色 ×1.1，每升 1 阶 ×1.15；时长 = 60 秒 × √(总和 ÷ 1300)，限 20~80 秒）：</p>';
  h+='<p>最强 6 只单次约 <b>'+r0.dmg.toLocaleString()+'</b> 点伤害（'+r0.dur.toFixed(1)+' 秒），今天 3 次不重复 18 只合计约 <b>'+day.toLocaleString()+'</b> 点（不含当天的追赶加成）。</p><div class="arc-team">'+chips(r0.team.map(x=>x.m))+'</div>';
  h+=shield304(r0,R);
  h+='<h4>⚔️ 第 2 阶段：护盾打破后 24 小时内的捕获战</h4><p class="sub">阿尔宙斯 100 级、纯一般属性，只怕格斗，幽灵系招式对它完全无效；打赢后每次固定 1% 抓到，树果没用。光环陷阱：非异色宝可梦升阶会抬高它的光环，血量跟着光环涨、攻击按光环的平方涨，所以给非异色升阶几乎没用；异色宝可梦不算额外光环，异色加高阶最划算。</p>';
  h+='<p>你手里现成最值得上的异色高阶主力（2 阶以上、90 级以上、不含幽灵系）：'+(R.ace.length?'':'<span class="sub">暂时没有</span>')+'</p><div class="arc-team">'+chips(R.ace)+'</div>';
  const FIGHT_WHERE={66:'关都第5章「粉红徽章」一带',296:'丰缘第2章「拳头徽章」一带',532:'合众第2章「基础徽章」一带',214:'城都第2章「昆虫徽章」一带',447:'神奥第5章「湿地徽章」一带',280:'城都第6章「钢铁徽章」一带',619:'合众第5章「伏特徽章」一带'};
  const fightHint=!R.fight.length?'<span class="sub">箱子里还没有格斗系，可以去抓：腕力（'+esc(FIGHT_WHERE[66])+'）、幕下力士（'+esc(FIGHT_WHERE[296])+'）、搬运小匠（'+esc(FIGHT_WHERE[532])+'）、赫拉克罗斯（'+esc(FIGHT_WHERE[214])+'）、利欧路（'+esc(FIGHT_WHERE[447])+'）、拉鲁拉丝（'+esc(FIGHT_WHERE[280])+'）、功夫鼬（'+esc(FIGHT_WHERE[619])+'）</span>':'';
  h+='<p>现成的格斗系候选：'+(R.fight.length?'':fightHint)+'</p><div class="arc-team">'+chips(R.fight)+'</div>';
  h+='<h4>🍬 单用特大补到 100 级（独立对照，不与智能批次叠加）</h4>'+(R.near.length?'<p>本地区每颗 '+C.candyRules(SNAP,D).amount.big+' 经验，8 枚本地徽章解锁，每颗 96000 金币：'+R.near.map(x=>nm2(x.m)+' '+x.n+' 颗').join('，')+'。合计 '+totalCandy+' 颗，若全部购买需 '+(totalCandy*WB_CANDY_COST).toLocaleString()+' 金币；现有 '+money.toLocaleString()+' 金币。</p>':'<p class="sub">没有可确认能补到满级的 80 级以上候选。</p>');
  h+='<p class="warn">🚫 游戏禁用的 14 个技能（带了也不会出手）：'+WB_BAN.join('、')+'。</p></div>';return h}
// Use only the result for this exact snapshot; never present an old team as current.
function currentJobResult(job){try{if(!window.PCP_CACHE||!window.PCJ||!SNAP)return null;const ver=PCJ.verOf(D.meta,(window.PCP_VERSION||'0')+'|calc-stage4-start1');const hit=PCP_CACHE.get(PCJ.keyOf(job,SNAP,SH,ver));return hit&&hit.res&&!hit.res.err?hit.res:null}catch(_){return null}}
function currentBossTeamInfo(b){
  if(!SNAP)return '';
  if(String(SNAP.cur?.foe)!==String(b.bid)){
    if(b.size!==6||!b.model)return '';
    const zid=b.raidKey?9000000+Number(b.bid):C.bossZone(b.bid);
    const ids=SNAP.eventTeams?.['zone:'+zid];
    if(ids?.length!==6||new Set(ids.map(String)).size!==6)return '';
    const team=C.zoneTeam164(SNAP,ids,b.bid,b.tier?.elite||0);
    if(team.length!==6)return ids.some(u=>String(u).startsWith('f:'))?'<p class="sub">预设借宠或队员未核实，暂不估算这支队伍。</p>':'';
    if(team.some(m=>!m)||!C.teamLegal(team,b.rule||{}))return '';
    if(b.plan?.team?.length===6&&b.plan.team.every((m,i)=>String(m.u)===String(ids[i]))&&!b.plan.quick&&!b.plan.stale&&!b.plan.alt)return '';
    const savedLoan560=(b.raidKey||b.isLeg)&&team.some(m=>m.borrowed)&&C.savedZoneEstimate(b.bid,SNAP,SH,[],b.tier?.elite||0);
    return (savedLoan560&&b.raidKey?'<p class="sub">章节已配阵容（含好友借宠） · 满血模拟胜率 '+pcW(savedLoan560.win)+C.bossPace514(savedLoan560)+'</p>':'')+skill93(team,{bid:b.bid,saved:true});
  }
  const team=C.zoneTeam164(SNAP),ids=team.map(m=>m.u);
  if(!Array.isArray(ids)||!ids.length)return '<p class="sub">\u5f53\u524d\u4e0a\u573a\u961f\u4f0d\u6682\u65f6\u65e0\u6cd5\u8bfb\u53d6\u3002</p>';
  const moves='<p class="sub">本场出战 '+team.length+' 只 · '+team.map(m=>esc(nm(m.i))).join('、')+'</p>'+skill93(team,{bid:b.bid,live:{tier:SNAP.cur.elite||0,chroma:SNAP.cur.chroma||0}});
  try{const r=currentJobResult({k:'bossCur',bid:+b.bid,uids:ids,mode:{elite:SNAP.cur.elite||0,chroma:SNAP.cur.chroma||0}});
    return (Number.isFinite(r?.win)?'<p class="sub">本场满血重打 · 模拟 '+pct(r.win)+'</p>':'<p class="sub">当前队伍模拟中</p>')+moves;
  }catch(e){return moves}
}
// Raid window: only use the opened encounter and its current phase.
function raidClock84(p,B,now,end){
  const away=p.team.map(m=>B.get(String(m.u))).filter(Boolean);
  const manual=away.some(x=>x.where!=='under'||!(x.back>0));
  const back=Math.max(0,...away.filter(x=>x.where==='under').map(x=>+x.back||0));
  const alt=p.alt;
  const available=away.length?alt:p;
  const ready=available&&!available.quick&&!p.altQuick&&available.team?.length===6&&
    available.team.every(m=>!B.has(String(m.u)))&&available.win>0;
  const status=!away.length?'ready':manual?'manual':back<=now?'collect':back>=end?'late':'wait';
  return {status,back,available:ready?available:null,minutes:Math.floor((end-Math.max(now,back))/60000)};
}
function raidText107(task){
  if(!task.report)return task.text;
  const reserve=Number(config7().reserve)||0;
  const sign=JSON.stringify([!!SNAP.client640,SNAP.under?.gems,SNAP.story?.unlocked,SNAP.story?.badges,SNAP.linkSide,SNAP.travelTo,reserve,
    ['rare-candy','exp-candy-big','exp-candy-xl','exp-candy-m','exp-candy-s'].map(k=>SNAP.items?.[k]),
    task.report.rows.map(x=>{const m=monBy(x.u);return [m?.x,m?.w]})]);
  if(task.priced===sign)return task.text;
  const {floor,pick,short}=PCDecisions.raidAdvice(SNAP,task.report,C,D,reserve);
  const intro='当前阵容 '+pct(floor)+'。';
  const title=x=>(x.shiny?'✨':'')+nm(x.i)+(x.kind==='rank'?' 升至 '+x.rank+' 阶再练满':' '+x.from+' → '+x.level+' 级');
  task.text=intro+(floor>=.8?'两轮都达到 80%，建议先挑战，留糖。':
    pick?'先练 '+title(pick)+'，模拟胜率到 '+pct(pick.win)+'。'+pick.cost:
    short?'先留资源。若要'+title(short)+'，'+short.cost+'。':'单项培养没测到稳定胜率提升，先看替补。');
  task.priced=sign;
  return task.text;
}
let raidTask84=null;
function raidWindow84(b,step){
  const p=b.plan;
  if(!step||step==='done'||!p||p.quick||p.stale||p.team.length!==6)return '';
  const now=Date.now(),day=PCP.ugDate(now),live=PCP.raidPriority105(SNAP,day,C.bossZone(b.bid));
  if(!live.active||live.id!==+b.bid)return '';
  const end=PCR.nextParis(null,0,0,now),B=bossBusy671();
  if(!end)return '';
  if(SNAP.readAt&&PCR.nextParis(null,0,0,SNAP.readAt)<=now)return '<p>已跨过轮换时间，请同步新存档。</p>';
  const q=raidClock84(p,B,now,end),back=BJ(q.back);
  const action={
    ready:'主力已齐。',manual:'有队员需手动领回或归队时间未知，请先核对。',
    collect:'地下已到归队时间，先领取再重算。',
    late:'主力赶不上本轮，别等归队。',
    wait:'主力预计 '+back+' 到齐，领取后约剩 '+Math.floor(q.minutes/60)+' 小时 '+q.minutes%60+' 分钟。'
  }[q.status];
  const available=q.available?(q.status==='ready'?'主力':'当前替补')+'模拟胜率 '+pcW(q.available.win)+'。'+
    (q.status==='wait'?'若可连续挑战，先用替补，主力回来再比较。':''):'暂无已验证能赢的空闲队。';
  const key=JSON.stringify([b.bid,step,C.zoneInfo(b.bid),SNAP.seed,SNAP.bossNight,SNAP.bossWeather?.[b.bid],p.win,
    p.team.map(m=>[m.u,m.i,m.r,m.l,m.s,m.taste,m.b,m._o,B.has(String(m.u)),m.s?SH.bonus(m):0])]);
  const train=q.status!=='late'&&p.win<1;
  if(!train)raidTask84=null;
  if(train&&raidTask84?.key!==key){
    const task=raidTask84={key,text:'正在比较主队成员升 5 级、练满和升一阶再练满…'};
    const stamp=typeof memo94==='undefined'?null:memo94.key('training107',key);
    const prior=stamp&&memo94.get(stamp);
    if(prior?.report)task.report=prior.report;
    else {
      const gen=PCDecisions.raidTrials(p.team.map(m=>B.has(String(m.u))?{...m,w:"away"}:m),(team,trialSeed)=>C.bossWin(b.bid,team,SH,400,{trialSeed}));
      const tick=()=>{
        if(task!==raidTask84)return;
        const el=document.querySelector('[data-train84="'+b.bid+'"]');
        if(!el||document.hidden||Date.now()>=end||!SNAP){raidTask84=null;return}
        try{
          const r=gen.next();
          if(!r.done){setTimeout(tick,80);return}
          task.report=r.value;
          if(!task.report)task.text='当前阶段缺少战斗数据，先保留资源。';
          else {if(stamp)memo94.put(stamp,{report:task.report});raidText107(task)}
        }catch{task.text='暂时无法复测，请先保留资源。'}
        el.textContent=task.text;
      };
      setTimeout(tick,80);
    }
  }
  return '<div class="plan2" data-clock84="'+b.bid+'"><b>本轮攻坚 · 北京时间 '+BJ(end)+' 截止</b>'+
    '<p>仅适用于游戏当前开放的首领。'+action+available+'</p>'+
    (train?'<div data-train84="'+b.bid+'">'+esc(raidText107(raidTask84))+'</div><small>固定六人队，两轮各 400 场，显示较低胜率。用糖和宝石只作预演。</small>':'')+
    (q.status==='wait'?'<p class="sub">地下冲 150 层时，避免再次派走这批主力。</p>':'')+'</div>';
}
pcpEvery(()=>{
  const el=document.querySelector('[data-clock84]');
  if(!el)return;
  const b=bossList().find(x=>String(x.bid)===el.dataset.clock84);
  if(b&&!el.closest('#actions440'))el.outerHTML=raidWindow84(b,C.bossStage('boss|'+b.bid+'|6',SNAP)?.split(':')[1]);
},30000);
// End raid window

function roamingBoss222(b,t){
  const roster=roamRoster223(),owner=PCP.ugOwner(SNAP),id=b.bid;
  const key=JSON.stringify([owner,id,roster.scope]);
  if(roamBossCache222?.key!==key)roamBossCache222={key,team:roster.valid?C.roamTeam219(roster.pool,id,C.shinyCtx(SNAP)):[]};
  const team=roamBossCache222.team,teamKey='roam:'+id,uids=team.map(m=>String(m.u));
  const ch=t.ch===null?'等待游戏公布当前位置':('当前章节 '+(D.live?.ch?.[t.ch]?.[1]||t.ch));
  if(team.length===6)BOSS_LAST_REC={bid:id,title:b.title,cat:'游走传说',teamKey,teamTarget:'roam',size:6,team,uids,ids:team.map(m=>m.i),names:team.map(m=>nm(m.i)),fp:[teamKey,id,uids.join(',')].join('|')};
  if(BOSS_SETMSG&&BOSS_SETMSG.fp!==BOSS_LAST_REC?.fp){clearTimeout(BOSS_SETTIMER);BOSS_SETMSG=null}
  return '<section class="card"><h3>游走 · '+esc(b.title)+'</h3><p>'+esc(ch)+'</p><p class="sub">按 100 级、4 倍体力、0.6 倍威力估算；不是捕获后的固定区域战。</p>'+team6(team,{slots:6})+(BOSS_LAST_REC?bossSetActionsHtml(BOSS_LAST_REC):'<p>可用队员不足六只，请检查地下及饲育屋占用。</p>')+'</section>';
}
let roamBossCache222,roamRosterMemo223;
function roamRoster223(){if(roamRosterMemo223?.snap!==SNAP)roamRosterMemo223={snap:SNAP,roster:C.storyRoster(SNAP)};return roamRosterMemo223.roster}
let roamBerryPref222=true,roamAuto224=true;
pcpAppBus588.on(document,"change",e=>{if(e.target.id==="roam-auto224")roamAuto224=e.target.checked});
pcpAppBus588.on(document,'change',e=>{if(e.target.id==='pcp-roam-berry222')roamBerryPref222=e.target.checked});
function megaJump630(bid){
  return '<button type="button" class="chip" data-t="megashiny630" data-mega630="'+Number(bid)+'">🔥 传说超级闪光攻略</button>';
}
function bossDetailMode(b){BOSS_LAST_REC=null;const roaming=b.cat==='传说首领'&&PCP.roamTarget222(SNAP,b.bid);if(roaming)return roamingBoss222(b,roaming)+theoBossSection(b);if(b.cat==='宝可方块首领')return blocCard(b);if(b.cat==='世界首领')return arceusCard()+(b.model&&(!SNAP.client640||!C.worldBattle736(SNAP).issue)?currentBossTeamInfo(b)+bossDetail(b):'');if(b.cat==='传说超级团体战'){
    const step=C.bossStage('boss|'+b.bid+'|6',SNAP)?.split(':')[1];
    const phase=step==='initial'?'普通捕获 · 每胜一球':step==='done'?'已完成':step==='capture'?'异色捕获 · 每胜一球':step?'精英 '+step:'请核对游戏内阶段';
    return '<div class="hero-mini">'+phase+(SNAP.client640&&(step==='initial'||step==='capture')?' · '+megaOdds640(b.bid,step==='capture'):'')+'</div>'+megaJump630(b.bid)+raidWindow84(b,step)+currentBossTeamInfo(b)+bossDetail(b)+theoBossSection(b);
  }
  if(!b.isLeg)return (b.raidKey&&raidWinInfo(b.raidKey).live?raidButton90(b.raidKey):'')+currentBossTeamInfo(b)+bossDetail(b)+theoBossSection(b);const T=b.tier||bossTier(b.bid);const ST0=legStage(b.bid);
  if(T.drive==='locked')return '<p class="tier-chip">'+esc(ST0.lab)+'</p>'+legendCaptureInfo(b,T);
  return currentBossTeamInfo(b)+`<p class="tier-chip">🎚️ ${esc(ST0.lab)}：${esc(ST0.tip)} · ${esc(T.txt)}</p>`+legendCaptureInfo(b,T)+bossDetail(b)+theoBossSection(b)}
// 0.4.21：首领清单（含每个首领的阶段和队伍）按「快照 + 后台结果版本」缓存，切回首领页、重绘都直接复用
let BLC=null;function bossList(){const rev=window.PCP_CACHE?PCP_CACHE.rev||0:0;const lex=[localStorage.getItem('pcp-legex'),TAB,BOPEN].join('|');if(BLC&&BLC.s===SNAP&&BLC.rev===rev&&BLC.d===D&&BLC.lex===lex){(window.__pcpBLStat=window.__pcpBLStat||{hit:0,miss:0}).hit++;return BLC.L}(window.__pcpBLStat=window.__pcpBLStat||{hit:0,miss:0}).miss++;const L=bossList0();BLC={s:SNAP,rev,d:D,lex,L};return L}
function bossList0(){const G=D.guides,L=[];
  for(const id of Object.keys(G.legends))L.push({bid:+id,title:nm(+id),cat:'传说首领',size:6,rule:bossRule('legend'),ruleN:bossRule('legend',1),isLeg:1});
  for(const b of G.megaRaids)L.push({bid:+b.foe,title:b.zh,cat:'传说超级团体战',size:6,rule:bossRule('mega')});
  // 0.2.9.13：10 只常规章节超级团体战（暴鲤龙等）也进首领配队
  const seen=new Set(L.map(x=>+x.bid));
  const REG2GEN={kanto:'I',johto:'II',hoenn:'III',sinnoh:'IV',unova:'V',kalos:'VI'};
  for(const r of (D.live&&D.live.raids)||[]){const bid=+r.mega;if(!bid||seen.has(bid))continue;seen.add(bid);
    const st=(D.mega.stones||[]).find(s=>s.k===r.key);const title=(st&&st.megaZh)||('超级'+((D.live.gz&&D.live.gz[r.key])||r.key));
    L.push({bid,title,cat:'章节超级团体战',size:6,rule:bossRule('plain'),raidKey:r.key,gen:REG2GEN[r.reg]||''})}
  for(const b of G.bloc.bosses)L.push({bid:+b.id,title:b.zh,cat:'宝可方块首领',size:10,rule:bossRule('plain')});
  if(G.world&&G.world.boss!=null)L.push({bid:+G.world.boss,title:'阿尔宙斯（世界首领）',cat:'世界首领',size:6,...(SNAP?.client640?{isLeg:1,rule:bossRule('legend'),ruleN:bossRule('legend',1)}:{rule:bossRule('plain')})});
  const EL=SNAP?.elite||{},caught=new Set((SNAP?.dexCaught||[]).map(Number)),drives=C.driveMask496(SNAP);
  for(const b of L){const e=EL[C.bossZone(b.bid)];const cx=e&&e.cx;
    if(b.cat==='传说超级团体战')b.cleared=!!(cx&&cx.caught);
    else if(b.isLeg){
      b.tier=bossTier(b.bid,caught,drives);
      if(b.tier.elite)b.cleared=!!(b.tier.done||b.bid!==493&&e&&((e.r&&e.r.t!=null?+e.r.t:+e.t)||0)>=5&&cx&&cx.caught);
    }
  }
  for(const b of L){b.gen=genOf(b.bid);b.roaming222=b.cat==='传说首领'&&!!PCP.roamTarget222(SNAP,b.bid);if(b.roaming222){b.tier={elite:0,txt:'游走捕获 · 使用冒险主队'};b.rule=C.BOSSRULE.plain;b.plan=null;b.model=true;continue}if(b.isLeg){if(b.tier.drive==='locked'){b.rule=b.ruleN;b.plan=null}else if(!b.tier.elite){b.rule=b.ruleN;b.plan=bossPlanFor(b.bid,b.size,b.ruleN,0,b)}else b.plan=b.cleared?null:bossPlanFor(b.bid,b.size,b.rule,1,b)}else b.plan=b.cleared?null:bossPlanFor(b.bid,b.size,b.rule,0,b);b.model=C.canBossModel?C.canBossModel(b.bid):C.bossIdx(b.bid)>=0}
  return L}
const RAIDCATS=['传说超级团体战','宝可方块首领','章节超级团体战'];
function bossScope(list,isRaid,F){
  // A low win rate is itself a simulation result. Always include unscored
  // entries within the selected region and category when filtering by wins.
  return list.filter(b=>!b.cleared&&b.model&&b.cat!=='宝可方块首领'&&
    (!isRaid||RAIDCATS.includes(b.cat))&&(F.gen==='all'||b.gen===F.gen)&&(F.cat==='all'||b.cat===F.cat));
}
// The official schedule, in-game card and planner use one six-tier replay.
let panel417=null;
function event304(s,day){return PCP.megaEvent417(s?.program8,day,s)}
function megaOdds640(id,shiny=false){
  const c=PCP.megaCapture640(SNAP,id,shiny);
  const name=shiny?'异色':'普通';
  if(c.caught)return name+'已捕获';
  const odds=name+'已投 '+c.tries+' 球，下一球 '+(Math.round(c.rate*1000)/10)+'%';
  if(c.rate>=1||!SNAP?.client640)return odds;
  const hint=PCP.ballHint736(PCP.bossForecast736(SNAP,{mode:'mega',tries:c.tries}));
  return odds+' · '+hint;
}
function megaSchedule640(event,day){
  if(!SNAP?.client640||!event?.ids)return '';
  const live=event.slot===day;
  const title=live?'本期首领':'下期预告 · '+event.slot.slice(5);
  const list=event.ids.map(id=>{
    const e=SNAP.elite?.[id];
    const stage=!event.ready.includes(id)?'需先持有基础形态':e?.cx?.caught?'已完成':
      !e?.mcCaught?megaOdds640(id):e.t>=5?megaOdds640(id,true):'精英 '+['I','II','III','IV','V'][e.t||0];
    return '<div style="margin:4px 0;overflow-wrap:anywhere">'+(live&&event.id===id&&event.left.includes(id)?'当前 · ':'')+esc(nm(id))+' · '+stage+'</div>';
  }).join('');
  const prompt=live&&!event.id&&event.left.length>1?'请在游戏里选一只。下方试算不会更改游戏选择。':
    event.ids.length>1?'各首领进度独立，可以切换。':'';
  return '<div data-mega640><b>'+title+'</b>'+list+(prompt?'<small>'+prompt+'</small>':'')+'</div>';
}
// The personal raid picker is independent of the game's weekly Mega choice.
let choice440=null,ordinary440=false,lastTier440;
function selected440(){
  const day=PCP.ugDate(),owner=PCP.ugOwner(SNAP);
  if(choice440&&(choice440.day!==day||choice440.owner!==owner||choice440.id===493&&!SNAP.client640)){
    if(MEGA_RAID_L.includes(+BOPEN))BOPEN='';
    choice440=null;ordinary440=false;
  }
  if(ordinary440&&(+BOPEN!==choice440?.id||!C.bossStage('boss|'+BOPEN+'|6',SNAP)?.endsWith(':initial')))ordinary440=false;
  return MEGA_RAID_L.includes(+BOPEN)?+BOPEN:choice440?.id||event304(SNAP,day)?.id;
}
function arcMode873(stage){
  return stage==='capture'||stage==='done'?'chroma':/^[1-5]$/.test(stage)?'elite'+stage:'normal';
}
// Only these two preview pages use public data. Native team switching and
// personal rewards keep the unmodified snapshot supplied by the game.
const raidSnap878=(id=493)=>id===493?PCMega417.arc878.snapshot(SNAP):SNAP;
function checkArc878(force=false){
  const reader=PCMega417.arc878;
  if(!SNAP?.client641||document.hidden||reader.busy||!force&&!C.arcRaid873(raidSnap878()).issue)return;
  const read=reader.read(force);
  if(!read)return;
  const status=()=>{
    for(const el of document.querySelectorAll('[data-arc878-status]'))el.textContent=reader.status(raidSnap878());
    for(const el of document.querySelectorAll('[data-arc878-read]'))el.disabled=reader.busy;
  };
  status();
  read.then(()=>{
    if(!SNAP?.client641)return;
    status();
    const bc=window.PCBossCalc584;
    if(bc?._state?.bid===493){
      const root=TAB==='bosscalc'&&document.getElementById('bc584-root');
      bc.refreshSnapshot667?.(root?bossCalcCtx584():null,root);
    }
    if(TAB==='raids'&&!document.hidden)render();
  });
}
function arcEntry873(raid,selected){
  if(!raid)return '';
  const mode=arcMode873(raid.stage),label=window.PCBossCalc584?.MODE_LABELS?.[mode]||'普通捕获';
  const info=raid.issue?'普通捕获可试算 · '+raid.issue:
    (raid.stage==='done'?'本期异色已捕获，可复盘':'当前 '+label)+' · '+worldTypes873();
  return '<div class="arc873" data-arc873><div>'+sprImg(493,false)+'<div><b>阿尔宙斯 · 团战</b><small>'+esc(info)+'</small></div></div>'+
    (SNAP.client641?'<button type="button" class="chip" data-arc878-read>查本期属性</button>':'')+
    '<button type="button" class="chip" data-open-bosscalc584="493" data-arc873-mode="'+mode+'">试算胜率</button>'+
    (!raid.issue&&!selected?'<button type="button" class="chip" data-arc873-six>比较六档</button>':'')+
    '<small data-arc878-status role="status">'+esc(PCMega417.arc878.status(raidSnap878()))+'</small></div>';
}
function worldTypes873(){
  const w=raidSnap878().world736,types=w.live||w.types||[w.type],zh=window.PCPCombatCore569?.TYPE_ZH||PCP.TYPE_ZH||{};
  return types.map(t=>zh[t]||t).join(w.live?' → ':'、')+(w.live?'（本场顺序）':'');
}
function prep304(daily='',choices=D.guides.megaRaids.map(x=>({bid:+x.foe,title:x.zh}))){
  const day=PCP.ugDate(),event=event304(SNAP,day),at=PCR.nextParis(5,18,0,Date.now());
  const chosen=selected440(),live=activeRaid105(),raid=SNAP.client640&&C.arcRaid873(raidSnap878()),arc=raid&&chosen===493;
  const available=arc||choices.some(b=>b.bid===chosen);
  const options=choices.map(b=>'<option value="'+b.bid+'"'+(b.bid===chosen?' selected':'')+'>'+esc(b.title)+(b.cleared?' · 已完成':(event?.ids||[event?.id]).includes(b.bid)?' · '+(event.slot===day?'今天':event.slot.slice(5)):'')+'</option>').join('')+
    (raid?'<option value="493"'+(arc?' selected':'')+'>阿尔宙斯 · 团战</option>':'');
  const ordinary=available&&C.bossStage('boss|'+chosen+'|6',SNAP)?.endsWith(':initial');
  const current=ordinary&&ordinary440&&+BOPEN===chosen?choices.find(b=>b.bid===chosen):null;
  const phase=current?'<div id="bdetail"><b>普通捕获</b>'+bossDetailMode(current)+'</div>':'';
  const currentEvent=live.active&&+live.id===chosen;
  const note=currentEvent?esc(live.stage)+' · 北京时间 '+BJ(PCR.nextParis(null,0,0,Date.now()))+' 截止':'';
  const selector=options?`<div class="raid-picker699">${arc?'':megaSchedule640(event,day)}
    ${available&&!arc?'<div class="raid-title699"><b>传说超级团战</b><small>'+note+'</small></div>':''}
    <div class="raid-choose699"><select aria-label="试算首领" id="foe304">${available?'':'<option value="">选择团战首领 · 比较六档</option>'}${options}</select>
    <button type="button" class="chip" data-prep304${available&&!(arc&&raid.issue)?'':' hidden'}>比较六档</button>
    ${arc?'<button type="button" class="chip" data-open-bosscalc584="493" data-arc873-mode="normal">普通捕获</button>':''}
    ${ordinary?'<button type="button" class="chip" data-ordinary440>'+(current?'收起普通捕获':'普通捕获')+'</button>':''}</div>
    <div id="result304" aria-live="polite"></div><div id="actions440"></div>${phase}
  </div>`:'';
  const rules=arc?panelFold699('arcRules873','阿尔宙斯团战规则与奖励',()=>
    '<p>普通和异色捕获每胜一球，每球捕获率 1%。精英 I 到 IV 每档可得一颗当期属性的至尊宝石，需先解锁地下。精英 V 解锁异色捕获，每期可捕获一只异色。</p><p>阿尔宙斯所有形态都不能上阵。精英和异色最多带一只传说或幻之宝可梦。各档最多带一只超级进化。</p>',''):panelFold699('raidRules86','捕获规则、奖励与官方备选',()=>
    '<p>普通捕获 → 精英 I 至 V → 异色捕获。'+(SNAP.client640?'两个捕获阶段分开计数，每胜一球，基础 1%。连续 250 球未中，下一球起每球再加 0.1 个百分点。树果不加成。':'每胜一球，每球 1%。')+'第 3 档拿边框，其余精英档拿至尊宝石。</p>'+legend103(),'');
  const view=SNAP.client640&&worldView866();
  const shield='<button class="chip shield699" data-jump="bosses" data-bo="493">阿尔宙斯 · '+
    (view?.n?'第 '+view.n+' 期 · ':'')+esc(view?view.label:PCR.bjWhen(at)+' 北京时间')+' · '+(view?.preview?'预排护盾队':view?'查看进度和配队':'查看护盾队')+' ›</button>';
  return '<section class="card" id="raid440" data-order="今日团体战">'+arcEntry873(raid,arc)+
    (arc?selector+rules+megaSchedule640(event,day)+daily:(event?.ids||currentEvent||current||MEGA_RAID_L.includes(+BOPEN)?selector+daily:daily+selector)+rules)+
    shelf94().replace('class="card"','')+shield+'</section>';
}
function end417(){
  const job=panel417;panel417=null;
  if(job){
    if(Number.isInteger(job.stage))lastTier440={day:job.day,owner:PCP.ugOwner(job.live),id:job.id,stage:job.stage,key:job.key};
    job.abort.abort();clearTimeout(job.timer);
  }
}
function pick440(id,mode=''){
  end417();choice440={id,day:PCP.ugDate(),owner:PCP.ugOwner(SNAP),six:mode==='six'};
  ordinary440=mode==='ordinary';BOPEN=mode&&id!==493?String(id):'';
  BOSS_LAST_REC=null;BOSS_SETMSG=null;clearTimeout(BOSS_SETTIMER);
  if(ordinary440)scheduleVisible(true);
  render();
}
function actions440(job,r){
  const area=$('#actions440');
  if(!area||panel417!==job||!r)return;
  if(job.id===493){
    const mode=job.stage===5?'chroma':'elite'+(job.stage+1);
    const html='<button type="button" class="chip" data-open-bosscalc584="493" data-arc873-mode="'+mode+'" data-arc873-team>用这队试算'+esc(r.stage)+' ›</button>';
    if(!area.childElementCount||area._html440!==html){area.innerHTML=html;area._html440=html}
    return;
  }
  const b={bid:job.id,title:nm(job.id),cat:'传说超级团体战',size:6,rule:bossRule('mega')};
  const team=r.roster.map(m=>monBy(m.u)||m);
  const p={team,win:r.base.win,dealt:r.base.dealt,trial:r.base.trial};
  const step=C.bossStage('boss|'+b.bid+'|6',SNAP)?.split(':')[1];
  const live=step===(job.stage===5?'capture':String(job.stage+1));
  const actions=bossTeamActions(b,p);
  const variant={tier:Math.min(5,job.stage+1),chroma:job.stage===5};
  const advanced='<details data-fold="raid-skill440"><summary>队伍技能与对战详情</summary>'+
    skill93(team,{bid:b.bid,live:variant,label:'第 '+(job.stage+1)+' 档',preview:true})+
    (live?skillCard(team,{bid:b.bid,elite:true})+currentBossTeamInfo({...b,plan:p}):'')+
    '<p class="sub">'+esc(ruleTxt(b.rule))+'</p></details>'+
    (live?'<details data-fold="raid-review440"><summary>当前阶段的培养复核与理论队伍</summary><div data-extra440></div></details>':'');
  const html=actions+advanced;
  if(area.childElementCount&&area._html440===html)return;
  const expanded=[...area.querySelectorAll('details[data-fold][open]')].map(d=>d.dataset.fold);
  area.innerHTML=html;area._html440=html;
  const extra=area.querySelector('[data-extra440]');
  if(extra)extra.parentElement.ontoggle=()=>{
    if(!extra.parentElement.open||extra.childElementCount||panel417!==job||!extra.isConnected)return;
    extra.innerHTML=raidWindow84({...b,plan:p},step)+theoBossSection(b);
  };
  for(const d of area.querySelectorAll('details[data-fold]'))if(expanded.includes(d.dataset.fold))d.open=true;
}
function refresh417(){
  const field=$('#foe304'),out=$('#result304'),button=$('[data-prep304]');
  let job=panel417;
  const snap=raidSnap878(job?.id||+field?.value);
  const wanted=MEGA_RAID_L.includes(+BOPEN)?+BOPEN:choice440?.id===493&&choice440.six&&snap.client640&&!C.arcRaid873(snap).issue?493:0;
  if(job&&(!out||!button||!field||+field.value!==job.id||document.hidden||PCP.ugDate()!==job.day||wanted!==job.id||ordinary440||
    job.live!==snap&&PCMega417.signature(snap,job.id,job.day)!==job.key)){
    end417();job=null;
    if(out)out.replaceChildren();if(button)button.textContent='比较六档';
    $('#actions440')?.replaceChildren();
  }
  if(!out||!button||!field||document.hidden||ordinary440)return;
  if(!job){
    if(wanted&&+field.value===wanted)run304(button);
    return;
  }
  field.value=String(job.id);
  if(!job.result){
    if(out.textContent!=='正在复核六档胜率…')out.textContent='正在复核六档胜率…';
    if(button.textContent!=='停止比较')button.textContent='停止比较';
    return;
  }
  if(button.textContent!=='收起六档')button.textContent='收起六档';
  const id=job.id;
  if(job.live!==snap||!job.rows){
    job.live=snap;
    const rows=PCMega417.price(job.result.rows,job.result.rules,snap);
    const cost=PCMega417.costKey(rows)+'|'+(SNAP.elite?.[id]?.mcTries||0)+'|'+(SNAP.elite?.[id]?.cx?.tries||0);
    if(job.cost!==cost){job.cost=cost;job.rows=rows;job.output=null}
  }
  if(job.output!==out){
    job.output=out;
    PCMega417.paint(out,job.rows,{id,snap,name:nm,stage:job.stage,teamHTML:team=>team6(team,id===493?{note:m=>m.borrowed?'好友借宠':''}:{}),
      onSelect:(i,r)=>{job.stage=i;actions440(job,r)},asset:m=>sprUrl(m.i,m.s)});
    if(id!==493&&event304(SNAP,job.day)?.id!==id){
      const label=document.createElement('strong');label.textContent=nm(id)+' · 手选模拟';out.prepend(label);
    }
  }else actions440(job,job.rows[job.stage]);
}
async function run304(button){
  const out=$('#result304'),id=+$('#foe304').value,snap=raidSnap878(id),day=PCP.ugDate();
  if(panel417){pick440(id);out.replaceChildren();$('#actions440')?.replaceChildren();button.textContent='比较六档';return}
  if(id===493?C.arcRaid873(snap).issue:!MEGA_RAID_L.includes(id)){out.textContent=id===493?C.arcRaid873(snap).issue:'请选择试算首领';return}
  const key=PCMega417.signature(snap,id,day);
  if(!key){out.textContent='等存档同步';return}
  if(id===493?choice440?.id!==493||!choice440.six:+BOPEN!==id||ordinary440)pick440(id,'six');
  const stage=lastTier440?.id===id&&lastTier440.day===day&&lastTier440.owner===PCP.ugOwner(snap)&&(id!==493||lastTier440.key===key)?lastTier440.stage:undefined;
  const job=panel417={id,day,key,live:snap,stage,abort:new AbortController()};
  job.timer=setTimeout(()=>job.abort.abort(),19500);refresh417();
  try{
    const api=globalThis.browser||globalThis.chrome;
    const valid=()=>panel417===job&&!document.hidden&&!!$('#result304')&&+$('#foe304')?.value===id&&PCMega417.signature(raidSnap878(id),id,day)===key;
    const result=await PCMega417.load({id,day,key,snap},{store:api?.storage?.local,makeWorker:f=>spawnWorker588(f,'raid'),url:'data/',signal:job.abort.signal,valid});
    if(valid()){job.result=result;refresh417()}
  }catch{
    if(panel417===job){
      end417();BOPEN='';if(choice440)choice440.six=false;
      const el=$('#result304'),b=$('[data-prep304]');if(el)el.textContent='没算完，点比较六档重试';if(b)b.textContent='比较六档';
    }
  }finally{clearTimeout(job.timer)}
}
pcpAppBus588.on(document,'change',e=>{if(e.target.id==='foe304'){
  const id=+e.target.value,follow=!!panel417&&!!id&&(id!==493||!C.arcRaid873(raidSnap878()).issue);
  pick440(id,follow?'six':'');
  if(id===493)checkArc878();
  $('#result304').replaceChildren();$('#actions440')?.replaceChildren();$('[data-prep304]').textContent='比较六档';
}});
pcpAppBus588.on(document,'click',e=>{
  if(e.target.closest?.('[data-arc878-read]')){checkArc878(true);return}
  if(e.target.closest?.('[data-arc873-six]')&&SNAP?.client640){pick440(493,'six');return}
  if(e.target.closest?.('[data-ordinary440]')){pick440(+$('#foe304').value,ordinary440?'':'ordinary');return}
  const b=e.target.closest?.('[data-prep304]');if(b)run304(b);
});
pcpAppBus588.on(document,'visibilitychange',()=>{if(document.hidden&&panel417&&!panel417.result)refresh417()});
function legend103(){
  const id=event304(SNAP,PCP.ugDate())?.id;
  return `
    <details data-fold="raidTips026"><summary>官方推荐 · 每位首领 12 只</summary>
    <small>活动页决定本期首领。推荐名单供备选，实际仍上阵 6 只。</small>
    ${Object.entries(D.boss?.officialTips026||{}).sort(([a],[b])=>Number(+b===+id)-Number(+a===+id)).map(([boss,ids])=>`<p><b>${esc(nm(+boss))}</b> · ${ids.map(i=>esc(nm(i))).join('、')}</p>`).join('')}</details>
    <details data-fold="diancie108"><summary>超级蒂安希 · 六人队与八首领对比</summary>
      <p class="sub">挑两只练到 5 阶 100 级，看看能多打赢哪些首领。每场再配四只现在能上场的队友，练前练后用同一队。</p>
      <button type="button" class="chip" data-diancie103>${trialState108()?.running?'取消试算':'比较六人队'}</button>
      <div data-result108 aria-live="polite">${trial108?.html||''}</div></details>`;
}
// R05. Prices share one inventory inside a pair. Spend exclusive types first,
// then split the overlap. For two demand sets this maximizes funded ranks.
function price108(pair,s){
  const stock={...s.under?.gems},rules=C.candyRules(s,D);
  const list=pair.map(({m,i})=>{
    if(m)m=s.mons.find(v=>v.u===m.u)||m;
    const r=m?.r||0,need=15-r*(r+1)/2;
    const keys=C.gemKeys(i,D,s);
    let xp=null,big=null;
    if(m&&rules?.cap===100){
      xp=0;big=0;
      for(let rank=r;rank<=5;rank++){
        const need=C.candyXpTo(rank===r?m:{l:5,x:0,r:rank},100,rules);
        xp+=need;big+=Math.ceil(need/rules.amount.big);
      }
    }
    return {i,keys,need,gap:need,paid:{},xp,big};
  });
  for(const shared of [false,true])for(const [idx,x] of list.entries())for(const key of x.keys){
    if(list[1-idx].keys.includes(key)!==shared)continue;
    const n=Math.min(x.gap,Math.max(0,Math.floor(+stock[key]||0)));
    if(n){stock[key]-=n;x.gap-=n;x.paid[key]=n}
  }
  return {list,need:list[0].need+list[1].need,gap:s.under?.gems?list[0].gap+list[1].gap:null,
    xp:list.some(x=>x.xp==null)?null:list[0].xp+list[1].xp,cap:rules?.cap,big:list.some(x=>x.big==null)?null:list[0].big+list[1].big};
}
function* candidates103(s,sh){
  const ids=[376,530,385,483],rule=C.BOSSRULE.mega;
  // All eight of these encounters use the Kalos box. Only the two
  // hypothetical trainees may be missing or temporarily unavailable.
  const roster=C.bossRoster670(s,77191);
  const pool=roster.pool.filter(m=>D.bloc.sp[m.i]);
  const free=m=>roster.byUid.has(String(m.u));
  const best=new Map();
  for(const m of roster.ideal){
    if(!ids.includes(m.i))continue;
    const prev=best.get(m.i);
    if(!prev||(free(m)!==free(prev)?free(m):C.statMult(m,sh)>C.statMult(prev,sh)))best.set(m.i,m);
  }
  const to=s.league89?.link||s.towerInput?.to;
  const choices=ids.map(i=>{
    const m=best.get(i);
    const otherSide=!m&&!!to&&s.mons.some(x=>x.i===i&&!x.borrowed&&!x.lent&&!/^(c:|f:|lend440-)/.test(x.u)&&!!x.link89!==(to==='kalos'));
    const full={...(m||{u:'future108-'+i,i,s:0}),l:100,r:5,x:0,w:'box'};
    return {i,m,full,ready:!!m&&free(m),otherSide};
  });
  const rows=[];
  for(const [j,a] of choices.entries())for(const b of choices.slice(j+1)){
    if(C.teamLegal([a.full,b.full],rule))rows.push({pair:[a,b],results:[]});
  }
  const bosses=[77191,...MEGA_RAID_L.filter(i=>i!==77191)];
  for(const bid of bosses){
    // Scope the hypothetical capture stage to a single synchronous slice.
    // Never leave the shared battle model in preview mode across a yield.
    function preview(fn){
      try{return C.setBattleMode(bid,5,true)?fn():null}
      finally{C.setTiers(SNAP)}
    }
    function* fight(team){
      if(team.length!==6||!C.teamLegal(team,rule))return null;
      const samples=[];
      for(const seed of [10801,10802]){
        const r=preview(()=>C.bossWin(bid,team,sh,128,{trialSeed:seed}));
        yield bid;
        if(!r||r.invalid||r.cut||r.trial?.n!==128||!(r.win>=0&&r.win<=1))return null;
        samples.push(r);
      }
      return {win:Math.min(...samples.map(r=>r.win)),dealt:(samples[0].dealt+samples[1].dealt)/2};
    }
    for(const row of rows){
      const full=row.pair.map(x=>x.full);
      const rest={...rule,maxLeg:rule.maxLeg-full.filter(m=>C.isLegend(m.i)).length};
      const support=preview(()=>C.bossTeam(bid,pool.filter(m=>C.canAdd(full,m,rule)),sh,4,[],rest)?.team.map(x=>x.m))||[];
      yield bid;
      const team=[...full,...support],current=[...row.pair.map(x=>x.m),...support];
      const now=row.pair.every(x=>x.ready)?yield* fight(current):null;
      const after=yield* fight(team);
      row.results.push({bid,support,now,after});
    }
  }
  return {choices,rows};
}
function results108(report,s){
  const name=m=>(m.s?'✨':'')+nm(m.i);
  const pct=r=>r?pcW(r.win)+(r.win===0&&Number.isFinite(r.dealt)?'（打掉 '+Math.round(100*r.dealt)+'%）':''):'—';
  const stock=x=>x.gap==null?'库存未同步':x.gap?'还差 '+x.gap+' 颗':'宝石够用';
  const describe=x=>esc(name(x.full))+' · '+(x.m?(x.ready?'':'外出 · ')+x.m.r+' 阶 '+x.m.l+' 级':x.otherSide?'在另一地区，这里按另抓一只普通的估算':'待获取 · 假定普通形态');
  const header=report.choices.map(describe).join('<br>');
  const options=report.rows.map(row=>{
    const hits=row.results.filter(r=>r.after?.win>=.8).length;
    const count=row.results.filter(r=>r.after).length;
    const damage=count?row.results.reduce((v,r)=>v+(r.after?.dealt||0),0)/count:0;
    const goal=row.results[0],score=goal.after?.win??-1;
    return {...row,hits,count,goal,score,damage,price:price108(row.pair,s),ready:row.pair.every(x=>x.ready)};
  });
  if(!options.some(x=>x.count))return header+'<p>没有可核对的六人队结果。请确认至少有四名可配队的空闲队友，且战斗数据已加载。</p>';
  options.sort((a,b)=>Number(b.ready)-Number(a.ready)||b.score-a.score||b.hits-a.hits||(a.score===0?(b.goal.after.dealt-a.goal.after.dealt||b.damage-a.damage):0)||a.price.gap-b.price.gap||a.price.need-b.price.need);
  const passed=options.filter(o=>o.goal.now?.win>=.8).sort((a,b)=>b.goal.now.win-a.goal.now.win)[0];
  const advice=passed?'<p>可以先省下材料。<b>'+passed.pair.map(x=>esc(name(x.full))).join('＋')+'</b> 配上下面的四只队友，打超级蒂安希的模拟胜率已有 '+pct(passed.goal.now)+'。</p>':
    options.some(x=>x.ready&&x.score>=.8)?'':options.some(x=>x.goal.after)?
      '<p>先别花材料。能上场的组合里，还没找到练满后打超级蒂安希能达到 80% 模拟胜率的队。</p>':
      '<p>这次没算出超级蒂安希的胜率，先别按这份结果花材料。</p>';
  const versus=r=>!r.after?'没算出结果':r.now?'现在 '+pct(r.now)+' → 练满 '+pct(r.after):'练满后预计 '+pct(r.after);
  const cards=options.map(({pair,goal,price,results,hits,count,ready,damage})=>{
    const pairName=pair.map(x=>esc(name(x.full))).join('＋');
    const label=ready?'':pair.some(x=>x.otherSide)?'跨地区，暂时不能用 · ':pair.some(x=>!x.m)?'待获取 · ':'待归队 · ';
    const cost=price.list.map(x=>{
      const keys=x.keys.map(k=>TYPEZ[k.split(':')[0]]+'系').join('或')+GT[C.gemTier(x.i,s)]+'宝石';
      return esc(nm(x.i))+' · '+keys+' × '+x.need+(price.gap!=null&&x.gap?'（缺 '+x.gap+'）':'');
    }).join('<br>');
    const xp=price.xp!=null?'含升阶后从 5 级重练，共需 '+price.xp.toLocaleString('zh-CN')+' 经验':
      pair.some(x=>!x.m)?'待获取按零阶计算，经验待获取后核对':price.cap?'当前等级上限 '+price.cap+'，暂不能练满':'培养规则待同步';
    const big=price.big==null?'':'<br>只用特大经验糖需 '+price.big+' 颗'+(s.items?' · 还差 '+Math.max(0,price.big-(+s.items['exp-candy-big']||0))+' 颗':'');
    const matrix=results.map(r=>'<p><b>'+esc(nm(r.bid))+'</b>　'+versus(r)+'<br><small>'+
      (r.support.length===4?'队友 · '+r.support.map(m=>esc(name(m))).join('、'):'缺少合法队友')+'</small></p>').join('');
    const tested=results.filter(r=>r.after);
    const before=ready&&tested.every(r=>r.now)?'现在 '+tested.filter(r=>r.now.win>=.8).length+' 只，':'';
    const reach=count?'胜率达到 80% 的首领 · '+before+'练满后 '+hits+' 只'+(count<8?'（另有 '+(8-count)+' 只未测出）':''):'这组没算出六人队的结果';
    return `<section><b>${label}${pairName}</b>
      <p>超级蒂安希　${versus(goal)}<br>${reach}<br>宝石共需 ${price.need} 颗 · ${stock(price)}</p>
      <details data-fold="cost108-${pair.map(x=>x.i).join('-')}"><summary>展开队友、胜率与培养成本</summary><p>${cost}<br>${xp}${big}</p>${count?'<p>练后平均打掉 '+Math.round(damage*100)+'% 血量</p>':''}${matrix}</details></section>`;
  });
  return advice+'<p class="sub">按异色捕获难度模拟两轮，每轮 128 场，取较低胜率。能上场的排在前面，先看蒂安希胜率，再看有几只首领达到 80%。每组都单独算材料。</p>'+header+'<hr>'+cards.join('<hr>');
}
let trial108=null;
function trialKey108(s){
  return JSON.stringify([PCP.ugOwner(s),C.roster91(s),C.bossSideStamp671(s,77191),s.bossNight,s.bossWeather,
    s.under?.slots?.map(slot=>slot?.mons),s.mons.filter(m=>m.w&&m.w!=='box'&&m.w!=='candy').map(m=>m.u)]);
}
function trialState108(){
  const job=trial108;
  if(job&&job.snapshot!==SNAP){
    if(job.key!==trialKey108(SNAP)){
      // Progress and results are painted directly after the page renders.
      // The template may still be identical to its initial empty state.
      trial108=null;
      const result=document.querySelector('#raid440 [data-result108]');
      if(result){
        result.replaceChildren();
        const button=result.previousElementSibling;
        if(button?.matches('[data-diancie103]'))button.textContent='比较六人队';
      }
      return null;
    }
    job.snapshot=SNAP;
    if(job.report)job.html=results108(job.report,SNAP);
  }
  return trial108;
}
function start108(){
  const btn=document.querySelector('[data-diancie103]');
  if(!btn)return;
  const paint=(job,html)=>{
    job.html=html;
    const button=document.querySelector('[data-diancie103]');
    if(!button)return;
    button.textContent=job.running?'取消试算':'重新比较';
    button.nextElementSibling.innerHTML=html;
  };
  if(trialState108()?.running){
    trial108.running=false;paint(trial108,'已取消试算。');return;
  }
  const job=trial108={snapshot:SNAP,key:trialKey108(SNAP),running:true};
  const gen=candidates103(SNAP,SH);
  paint(job,'正在准备六人队…');
  const step=()=>{
    if(job!==trial108||!job.running)return;
    if(document.hidden||TAB!=='raids'||!document.querySelector('[data-diancie103]')?.closest('details')?.open){
      job.running=false;paint(job,'已停止试算。');return;
    }
    if(trialState108()!==job){job.running=false;paint(job,'队伍已变化，请重新比较。');return}
    try{
      const r=gen.next();
      if(!r.done){
        if(r.value!==job.bid){job.bid=r.value;paint(job,'正在比较 '+esc(nm(job.bid))+'…')}
        setTimeout(step,8);return;
      }
      job.running=false;job.report=r.value;paint(job,results108(r.value,SNAP));
    }catch{job.running=false;paint(job,'战斗数据尚未就绪，请稍后再试。')}
  };
  setTimeout(step,0);
}
pcpAppBus588.on(document,'click',e=>{if(e.target.closest?.('[data-diancie103]'))start108()});
let dailyFold486=null;
function dailyRaidKey486(report){
  if(!report)return '';
  const day=SNAP?.program8?.day||PCP.ugDate();
  const dailyId=report.rows?.find(x=>x.k===report.current)?.id||'';
  return [PCP.ugOwner(SNAP),day,report.current||'',dailyId,Number(!!report.finished)].join('|');
}
// A current lineup must use the available members' result, including reserves.
function bossFocus699(shown,isRaid){
  const available=b=>availableBoss674(b.plan);
  const strong=use=>!bossNote674(use)&&use.win>=.8;
  const line=({b,use,w,need},index)=>{
    const phase=b.isLeg?legStage(b.bid,b.tier).lab:'';
    const name=[esc(b.title),phase?esc(phase):''].filter(Boolean).join(' · ');
    const time=w?(w.live?'至 '+stoneClock(w.key).slice(6):stoneClock(w.key)):'';
    const drop=need&&index===0?raidDrop699(b.raidKey):null;
    const progress=drop?(drop.sh?'异色石':'普通石')+'预计再赢 '+drop.left+' 场':need?'缺进化石':w?'石头已齐':'';
    const rate=use?(b.plan.anyBusy?'替补 · ':'')+bossLabel674(use):'查看配队';
    const team=use&&!bossNote674(use)&&use.team?.length?'<span class="lineup699">'+
      use.team.map(m=>sprImg(m.i,m.s,'sm')).join('')+'</span>':'';
    return `<button type="button" data-bo="${b.bid}" aria-expanded="${BOPEN===String(b.bid)}">
      ${sprImg(b.bid,false,'sm')}<b>${name}</b><small>${esc([time,progress,rate].filter(Boolean).join(' · '))} ›</small>${team}
    </button>${w?.live?raidButton90(b.raidKey):''}`;
  };
  let label,picks;
  if(isRaid){
    const timed=[];
    for(const b of shown){
      if(!b.raidKey)continue;
      const w=raidWinInfo(b.raidKey);
      if(!Number.isFinite(w.key))continue;
      const missing=missCol(b.raidKey),raid=D.live.raids.find(x=>x.key===b.raidKey);
      timed.push({b,use:available(b),w,need:missing.s||(!raid?.shiny&&missing.n)});
    }
    if(!timed.length)return '';
    const gate=PCP.stoneCheck(null,'',SNAP).block;
    if(gate)return '<p class="sub">章节超级团战 · '+esc(gate)+'</p>';
    timed.sort((a,b)=>Number(b.w.live)-Number(a.w.live)||Number(b.need)-Number(a.need)||
      Number(strong(b.use))-Number(strong(a.use))||a.w.key-b.w.key||bossOrder674(a,b));
    const live=timed.filter(x=>x.w.live);
    picks=live.length?live.slice(0,3):timed.slice(0,1);
    label=live.length?'正在开放':'下次可刷';
  }else{
    // Upcoming chapter raids and the weekly legendary rotation have their own
    // times in 团战. A preview for either is not an available story boss.
    const legends=shown.filter(b=>b.isLeg&&b.model&&!b.roaming222&&b.tier?.drive!=='locked');
    const ready=readyBoss674(legends);
    const gap=b=>!b.tier?.elite||b.tier.best>=5;
    ready.sort((a,b)=>Number(gap(b.b))-Number(gap(a.b)));
    if(ready.length){
      label='可用队伍 · 模拟胜率 ≥ 80%';
      picks=ready.slice(0,3);
    }else{
      const b=legends.find(b=>gap(b)&&!available(b))||legends.find(gap)||legends[0];
      if(!b)return '';
      label=gap(b)?'图鉴未齐 · 查看挑战条件':'下一档挑战';
      picks=[{b,use:available(b)}];
    }
  }
  return '<section class="best86 boss-focus699"><strong>'+label+(isRaid?'<small>北京时间</small>':'')+'</strong>'+picks.map(line).join('')+'</section>';
}
function bossDetail699(b){
  const stage=C.bossStage('boss|'+b.bid+'|'+b.size+(b.isLeg&&b.tier?.elite?'|e':''),SNAP);
  const key=[b.bid,b.size,stage,b.cat,PCP.ugDate()].join('|');
  return `<div class="bdetail card" id="bdetail" data-battle896="${esc(key)}"><div class="dhead"><h3>${sprImg(b.bid,false)} ${esc(b.title)} <small class="bc">${esc(b.cat)}</small></h3><button class="dclose" data-dclose="boss" title="收起这个详情">✕ 关闭</button></div>${bossDetailMode(b)}</div>`;
}
function bosses(mode){const G=D.guides;const isBloc=mode==='bloc',isRaid=mode==='raid'||isBloc;const report=isRaid&&!isBloc?PCMega417.daily(SNAP,SNAP.program8,D):null;
  const dailyId=report?.rows.find(x=>x.k===report.current)?.id;
  const pair=dailyId&&!report.finished?C.dailyPair(SNAP,dailyId):null;
  const RZ=Object.fromEntries(GENZ);
  const dailyKey=dailyRaidKey486(report);
  // Only a confirmed, unlocked draw has a daily catch to spend. Fights can repeat.
  const remaining=report&&!report.finished&&dailyId&&PCP.dailyTarget727(SNAP)===+dailyId?'今日还能捕获 1 只 · ':'';
  const dailyOpen486=report?(dailyFold486?.key===dailyKey?dailyFold486.open:!report.finished):false;
  const dailyLoans555=report?.current?(SNAP?.eventTeams?.['raid:'+report.current]||[]).filter(u=>String(u).startsWith('f:')).length:0;
  const dailyAlly555=dailyLoans555?'已借入 '+dailyLoans555+'/4 只好友（进闪光团体战自动合排）':'进闪光团体战自动合排最多 4 只好友';
  const dailyKeep601=report?.rows?.filter(x=>x.id&&x.canKeep!==null)||[];
  const dailyKeepOk601=dailyKeep601.filter(x=>x.canKeep===true);
  const dailyKeepTag601=x=>!x.has?'(缺)':x.keepTag==='mega'?'(留超级)':x.keepTag==='copy'?'(箱0只)':x.keepTag==='evo'?'(可进化)':x.keepTag==='spare'?'(余位)':'';
  const dailyKeepSum601=dailyKeep601.length?(dailyKeepOk601.length?`可+1（${dailyKeepOk601.length}/${dailyKeep601.length}）：${dailyKeepOk601.map(x=>esc(x.region+' '+nm(x.id)+dailyKeepTag601(x))).join('、')}`:'今日六区均已满，抓到均会变糖'):'';
  const dailySub601=x=>!x.id?'':!x.has?(x.missing.length?'家族缺 '+x.missing.map(i=>esc(nm(i))).join('、'):'家族已齐'):
    x.missing.length?'家族缺 '+x.missing.map(i=>esc(nm(i))).join('、')+(x.canKeep===true?' · 可+1':x.canKeep===false?' · 变糖':''):
    x.canKeep===true?esc(x.keepLabel):x.canKeep===false?'拿不了·变糖':'家族已齐';
  let h=report?`<details id="dailydet" data-fold="daily86" data-daily-key="${esc(dailyKey)}"${report.finished?' class="done441"':''}${dailyOpen486?' open':''} style="margin-top:9px;border-top:1px solid #42506a;padding-top:5px"><summary>✨ ${remaining}${esc(report.text)} · ${esc(report.action)}</summary>
    ${pair?`<p class="daily-pair699">自选 2 只 · ${pair.ids.map(i=>sprImg(i,false,'sm')+esc(nm(i))).join(' ＋ ')}<small>${dailyAlly555}</small></p>`:''}
    <details data-fold="regions86"><summary>六区名单与缺口</summary><div class="dgrid">${report.rows.map(x=>`<span class="dmini">${x.id?sprImg(x.id,true):''}<small>${x.region}${x.k===report.current?' · 本次':x.k===report.next?' · 重抽':x.eligible?'':' · 未入池'}</small><b>${x.id?esc(nm(x.id))+(x.has?' ✓':' 缺'):'待同步'}</b><small${x.has&&x.canKeep===true?' style="color:#75f4d4"':x.has&&x.canKeep===false?' style="color:#f3b097"':''}>${dailySub601(x)}</small></span>`).join('')}</div>${dailyKeepSum601?`<p class="sub" style="margin:5px 0 0;color:${dailyKeepOk601.length?'#75f4d4':'#f3b097'}">${dailyKeepSum601}</p>`:''}</details></details>`:'<p class="sub">今日名单待游戏同步</p>';
  if(!isRaid||isBloc)h='';
  const L=bossList().filter(b=>isBloc?b.cat==='宝可方块首领':isRaid?RAIDCATS.includes(b.cat)&&b.cat!=='宝可方块首领':b.cat!=='宝可方块首领');
  const F=bfilt(isBloc?'bloc':isRaid?'raid':'boss');
  const cant=b=>{const p=availableBoss674(b.plan);return !bossNote674(p)&&p.win<.5};
  const CATS=isBloc?['宝可方块首领']:isRaid?RAIDCATS.filter(c=>c!=='宝可方块首领'):['传说首领','传说超级团体战','章节超级团体战','世界首领'];const CATZ={'传说超级团体战':'⚔️ 传说超级团体战','章节超级团体战':'⚔️ 章节超级团体战','宝可方块首领':'🍬 宝可方块首领','传说首领':'👑 传说首领','世界首领':'🌍 世界首领'};
  // 每个小标签上的数字，是「点它之后会剩下几个」：和另外两种筛选一起算
  const okG=b=>F.gen==='all'||b.gen===F.gen,okC=b=>F.cat==='all'||b.cat===F.cat,okX=b=>!F.cant||cant(b);
  const cnt={cat:c=>L.filter(b=>b.cat===c&&okG(b)&&okX(b)).length,gen:g=>L.filter(b=>b.gen===g&&okC(b)&&okX(b)).length,cant:L.filter(b=>cant(b)&&okG(b)&&okC(b)).length};
  const chip=(attr,k,on,label,n)=>`<button class="chip ${on?'on':''}" ${attr}="${k}">${label}${n!=null?` <small>${n}</small>`:''}</button>`;
  const filters=`<details class="bf86" data-fold="filter86-${mode||'boss'}"><summary>筛选 · ${F.gen==='all'?'全部地区':esc(RZ[F.gen]||F.gen)}${F.cat!=='all'?' · '+esc(F.cat):''}${F.cant?' · 难以击败':''}</summary><div class="chips-row">${chip('data-bg','all',F.gen==='all'&&F.cat==='all'&&!F.cant,'全部')}${CATS.map(c=>chip('data-bc',c,F.cat===c,CATZ[c],cnt.cat(c))).join('')}${GENZ.map(([k,z])=>chip('data-bg',k,F.gen===k,z,cnt.gen(k))).join('')}${chip('data-bx','1',F.cant,'😣 我还打不过的',cnt.cant)}</div></details>`;
  if(isBloc)h+=filters;
  h+=progFor(['boss','bossCur'],isRaid?'正在后台算团体战配队':'正在后台算首领配队');
  if(window.PCP_CACHE&&PCP_CACHE.pendingArgs&&!progFor(['boss','bossCur'],'x'))h+=progBar((isRaid?'团体战':'首领')+'配队：存档刚变了，排队等着重算',0,1,{pct:0},['boss','bossCur']);
  const doneL=L.filter(b=>b.cleared&&okG(b)&&okC(b));
  const shown=L.filter(b=>!b.cleared&&okG(b)&&okC(b)&&okX(b)),secs=[];
  if(!isBloc){
    const focus=bossFocus699(shown,isRaid);
    if(isRaid){
      const choices=shown.concat(doneL).filter(b=>b.cat==='传说超级团体战');
      h=prep304(focus+h,choices);
    }else{
      h=focus+h;
      const order=shown.filter(b=>b.isLeg);
      if(order.length)h+=panelFold699('boss-order699','传说首领 · 完整推荐顺序',()=>legOrderCard(order,F.gen!=='all'||F.cant));
    }
    h+=filters;
    h+=bossSpeedTable782(shown);
  }
  if(isRaid){for(const c of RAIDCATS){if(!isBloc&&c==='传说超级团体战')continue;const sub=shown.filter(b=>b.cat===c);if(sub.length)secs.push([CATZ[c],sub])}}
  else for(const [gk,gz] of GENZ){const list=shown.filter(b=>b.gen===gk);if(list.length)secs.push([gz,list])}
  if(!secs.length&&(!isRaid||isBloc||!shown.length&&!doneL.length))h+=`<section class="card"><p class="sub">这个组合下没有首领，点「全部」可以清掉筛选。</p></section>`;
  const rows=()=>{
    let html='';
    for(const [gz,list] of secs){
    html+=`<section class="card bgen"><h3>${gz}</h3><div class="bgrid2">`+list.map(b=>{const p=availableBoss674(b.plan);
      const badge=!p?(b.cat==='世界首领'?'<span class="pill">点开看现场诊断</span>':!b.model?'<span class="pill">缺少可靠对战数据，暂不能配队</span>':String(b.bid)!==BOPEN?'<span class="pill">点开配队</span>':BOSSRUN()?'<span class="pill">配队中</span>':'<span class="pill">暂时没有可用配队</span>'):b.cat==='宝可方块首领'?'<span class="pill ok">口味档</span>':`<span class="pill ${bossNote674(p)?'':p.win<.5?'bad':'ok'}">${b.plan.anyBusy?'替补 ':''}${esc(bossLabel674(p))}</span>`;
      const eta=legEta758(b,p);
      return `<button class="bmini ${BOPEN===String(b.bid)?'sel':''} ${cant(b)?'weak':''}" data-bo="${b.bid}">${sprImg(b.bid,false)}<span class="bn">${esc(b.title)}${b.isLeg?legStageTag(b.bid,b.tier):''}</span><small class="bc">${esc(b.cat)}</small>${badge}${eta?'<small style="grid-column:1/-1;white-space:normal;line-height:1.4">'+esc(eta)+'</small>':''}</button>`}).join('');
    const ob=list.find(b=>String(b.bid)===BOPEN);if(ob)html+=bossDetail699(ob);
    html+='</div></section>';
    }
    return html;
  };
  if(isBloc)h+=rows();
  else if(secs.length){
    const key=isRaid?'chapter699':'boss-grid699';
    const list=secs.flatMap(([,items])=>items),selected=list.find(b=>String(b.bid)===BOPEN);
    if(selected&&!panelOpen699(key))h+=bossDetail699(selected);
    h+=panelFold699(key,(isRaid?'全部章节团战':'按地区查看首领')+' · '+list.length+' 个',rows);
  }
  if(doneL.length&&(!isRaid||isBloc))h+=`<details class="card done-boss" data-fold="boss-finished"><summary>✅ 已打完 ${doneL.length} 个（点开看）</summary><div class="done-list">${doneL.map(b=>`<span class="dmini">${sprImg(b.bid,false)}<b>${esc(b.title)}</b></span>`).join('')}</div></details>`;
  return h}
// ---------- 地下 ----------
let ugCache=null,ugPreference='mega',ugGem745='',ugStartPref602=0,release106='',releaseRev106=0;
function applyRelease106(token){
  if(release106===(token||''))return;
  release106=token||'';
  if(!SNAP)return;
  SNAP={...SNAP,release106};ugCache=null;
  if(TAB==='ug'&&!fullRun)window.PCP_CACHE?.cancel?.(true);
  render();
}
pcpAppBus588.on(document,'click',async e=>{
  const button=e.target.closest?.('[data-release106]');if(!button||!SNAP)return;
  const g=PCP.raidGuard106(SNAP);
  if(!g.token||g.token!==button.dataset.release106){render();return}
  const token=g.released?'':g.token;
  button.disabled=true;
  const revision=++releaseRev106;
  try{
    const api=globalThis.browser||globalThis.chrome;
    if(!api?.storage?.local)throw Error();
    await api.storage.local.set({pcpRaidRelease106:token});
    if(releaseRev106===revision)applyRelease106(token);
  }catch{button.textContent='未保存，点此重试';button.disabled=false}
});
let chooseGoal201=value=>setUgGoal(value);
function setUgGoal(value){
  const goal=PCP.ugGoal({ugGoal:value});
  if(goal===ugPreference)return;
  ugPreference=goal;
  if(!SNAP)return;
  SNAP={...SNAP,ugGoal:goal};ugCache=null;
  if(TAB==='ug'||TAB==='home')render();
}
let chooseGem745=value=>setUgGem745(value);
function setUgGem745(value){
  if(ugGem745===value)return;
  ugGem745=value;
  if(!SNAP)return;
  SNAP={...SNAP,ugGem745};ugCache=null;
  if(ugPreference==='mega'&&(TAB==='ug'||TAB==='home'))render();
}
let chooseStart602=value=>setUgStart602(value);
function setUgStart602(value){
  const st=PCP.ugStartPref602(value);
  if(st===ugStartPref602)return;
  ugStartPref602=st;
  if(!SNAP)return;
  SNAP={...SNAP,ugStart:st};ugCache=null;
  if(TAB==='ug'||TAB==='home')render();
}
try{
  const api=globalThis.browser||globalThis.chrome;
  const read=o=>{if(!releaseRev106)applyRelease106(o?.pcpRaidRelease106)};
  if(globalThis.browser)api.storage.local.get('pcpRaidRelease106').then(read).catch(e=>report588('bridge.raid',e));
  else api.storage.local.get('pcpRaidRelease106',read);
  api.storage.onChanged.addListener((c,a)=>{if(a==='local'&&c.pcpRaidRelease106){releaseRev106++;applyRelease106(c.pcpRaidRelease106.newValue)}});
  chooseGoal201=PCP.ugSelection201(api,setUgGoal,f=>api.storage.onChanged.addListener(f),false,'mega');
  chooseGem745=PCP.ugSelection201(api,setUgGem745,f=>api.storage.onChanged.addListener(f),true);
  chooseStart602=PCP.ugStartSelection602(api,setUgStart602,f=>api.storage.onChanged.addListener(f));
}catch(e){report588('bridge.raid',e)}
pcpAppBus588.on(document,'click',e=>{
  const button=e.target.closest?.('[data-ug-goal]');
  if(!button||button.disabled)return;
  ugDemand89=true;
  if(ugPreference===button.dataset.ugGoal)render();else chooseGoal201(button.dataset.ugGoal);
});
function ugOptions(s){
  const rawGoal=PCP.ugGoal(s),empty=s?.under?.plateRemaining252===0;
  const visGoals=PCP.ugVisibleGoals570||PCP.ugGoals;
  const goal=Object.hasOwn(visGoals,rawGoal)?rawGoal:'legend';
  return Object.entries(visGoals).map(([k,name])=>{
    const done=k==='plate'&&empty;
    return `<option value="${k}" ${k===goal?'selected':''} ${done?'disabled':''}>${name}${done?'（已齐或待领）':''}</option>`;
  }).join('');
}
function ugStartOptions602(s){
  const best=PCP.ugPeak611(s?.under);
  const cur=ugStartPref602>0?PCP.ugStart(s):0;
  return PCP.ugStartFloors602.map(f=>{
    const locked=f>1&&best<f;
    const label=f===0?'自动起点（按收益选）':`固定 ${f} 层起${locked?'（未解锁）':''}`;
    return `<option value="${f}" ${f===cur?'selected':''} ${locked?'disabled':''}>${label}</option>`;
  }).join('');
}
for(const name of ['input','change'])pcpAppBus588.on(document,name,e=>{
  const el=e.target;
  if(!el?.isConnected||el.selectedOptions?.[0]?.disabled)return;
  if(el.id==='ug-resource'){
    if(el.value===ugPreference)return;
    ugDemand89=true;chooseGoal201(el.value);
  }else if(el.id==='ug-gem745'){
    if(el.value!==ugGem745){ugDemand89=true;chooseGem745(el.value)}
  }else if(el.id==='ug-start602'){
    const st=PCP.ugStartPref602(el.value);
    if(st===ugStartPref602)return;
    ugDemand89=true;chooseStart602(st);
  }
});
// Only an explicit comparison starts work. Never write alternatives into
// the dispatch cache or touch the selection in the game.
let compare108=null,lastScores665=null;
function stopCompare108(){
  const c=compare108;if(!c?.worker)return;
  c.worker.terminate();clearTimeout(c.timer);c.worker=null;c.notice='已停止试算';
}
pcpAppBus588.on(document,'visibilitychange',()=>{if(document.hidden)stopCompare108()});
function comparisonKey108(result){
  const g=ugView().guard;
  return JSON.stringify([PCP.ugOwner(SNAP),ugView().stamp(),result.ugXp646,result.goal,PCP.ugStart(SNAP),g.token,g.released,ugDelay(),
    (price106(result)?.picks||[]).map(x=>[x.u,x.kind]),
    g.active&&g.ids.length===6?[g.ids,g.stage,SNAP.bossNight,SNAP.bossWeather?.[g.id],SNAP.linkSide,SNAP.travelTo,SNAP.story?.badges,
      !!SNAP.client640,SNAP.under.gems,Number(config7().reserve)||0,SNAP.mons.filter(m=>g.ids.includes(String(m.u))).map(m=>m.x),
      ['rare-candy','exp-candy-big','exp-candy-xl','exp-candy-m','exp-candy-s'].map(k=>SNAP.items?.[k])]:null,
    SNAP.under.slots.map(s=>[s.bay,s.end,s.rc]),result.route.map(x=>[x.bay,x.b,x.wave,x.team,x.start,x.value,x.seconds])]);
}
function raidComparison110(c,g,end){
  if(!g.active||g.ids.length!==6)return '';
  if(c.unavailable)return '<small>请核对本期六人队的成员、占用和阶段，团战试算暂不可用。</small>';
  if(!c.raid||c.end!==end)return '';
  const cycle=c.cycle||60,timed=cycle===-1;
  if(SNAP.client640){
    const counters={0:PCP.megaCapture640(SNAP,g.id).tries,6:PCP.megaCapture640(SNAP,g.id,true).tries};
    const last=c.raid.counters640;
    if(!last||last[0]!==counters[0]||last[6]!==counters[6]){
      c.raid={...c.raid,counters640:counters};c.byCycle=null;
    }
  }
  const saved=c.byCycle||=new Map(),delays=c.timing?.map(v=>v?.[0]||60);
  if(!saved.has(cycle))saved.set(cycle,timed?PCDecisions.timedWindow(c.raid,(end-c.now)/1000,delays):PCDecisions.raidWindow(c.raid,(end-c.now)/1000,cycle));
  const rows=saved.get(cycle);
  if(!rows.length)return '';
  const rate=v=>v<=0?'0%':v<.001?'&lt;0.1%':v>.999?'&gt;99.9%':(v*100).toFixed(1)+'%';
  const names={held:'主力留队',released:'下矿后再打',backup:'替补先打',trained:'留队并培养'};
  const member=u=>{const m=monBy(u);return m?(m.s?'✨':'')+esc(nm(m.i)):'待同步'};
  const main=rows.find(r=>r.kind==='held'),mine=rows.find(r=>r.kind==='released');
  const backup=rows.find(r=>r.kind==='backup'),pick=rows.find(r=>r.pick)?.pick;
  let text='<div class="raid110"><strong>'+esc(nm(g.id))+' · '+esc(g.stage)+'</strong>'+
    '<small>北京时间 '+BJ(c.now)+' 试算 · '+BJ(end)+' 截止。假设每场含结算用时</small>'+
    (delays?[30,60,120,-1]:[30,60,120]).map(x=>'<button type="button" class="chip '+(cycle===x?'on':'')+'" data-cycle110="'+x+'" aria-pressed="'+(cycle===x)+'">'+(x===-1?'分档实测':x+' 秒')+'</button>').join('')+
    (delays?'<small>'+c.timing.map((v,i)=>(['普通','Ⅰ','Ⅱ','Ⅲ','Ⅳ','Ⅴ','异色'][i])+' '+(v?v[0]+' 秒（'+v[1]+' 场）':'缺样本')).join(' · ')+'。同队前台场次间隔中位数，至少 3 场。缺样本按 60 秒，替补和培养沿用主队用时。</small>':'')+
    '<div class="grid110"><span>安排</span><span>'+(timed?'预计打':'可打')+'</span><span>抓到异色</span><span>传说宝石</span>'+
    rows.map(r=>'<span>'+names[r.kind]+'</span><span>'+r.fights+'</span><b>'+rate(r.shiny)+'</b><span>'+r.legend.toFixed(2)+'</span>').join('')+'</div>';
  text+='<details data-fold="forecast123"><summary>假设错过要等 8 周，会多等多久？</summary><small>假设下一次一定抓到，等待按本期落空概率乘 56 天。返场时间未确认。'+
    (c.trend?'按近 '+c.trend.hours.toFixed(1)+' 小时新增 '+c.trend.gain+' 个异色登记外推其余缺口，假设其他目标可同时收集。':'连续观察至少 6 小时且有新增登记后再估算全图鉴。')+'</small>'+
    rows.map(r=>{
      const h=PCDecisions.horizon123(r.shiny,c.missing,c.trend);
      return '<p>'+names[r.kind]+' · 预计多等 '+h.delay.toFixed(1)+' 天'+(h.days!=null?' · 预计补齐约 '+h.days.toFixed(1)+' 天':'')+'</p>';
    }).join('')+'<small>按本期目标计一个缺口。越接近集齐，剩余目标通常越难，结果仅用于比较方案。</small></details>';
  if(main&&mine&&!timed){
    const diff=(main.shiny-mine.shiny)*100;
    text+='<small>等主力下矿回来再打，少打 '+Math.max(0,main.fights-mine.fights)+' 场，'+
      (diff>=.1?'抓到异色的概率低约 '+diff.toFixed(1)+' 个百分点。':'异色概率相差不到 0.1 个百分点。')+'</small>';
  }
  if(backup){
    const ids=c.raid.routes.find(x=>x.kind==='released').members;
    text+='<p>归队前替补预计打 '+backup.before+' 场。'+ids.map(member).join('、')+'。</p>';
  }
  if(pick)text+='<p>单独培养方案 · '+member(pick.u)+(pick.kind==='rank'?' 升到 '+pick.rank+' 阶再练满':' 练到 100 级')+'。'+esc(pick.cost)+'</p>';
  return text+'<details data-fold="raid110"><summary>怎么算的</summary><small>从当前进度起算。普通和异色捕获每胜一球，'+(SNAP.client640?'分别计算保底，连续 250 球未中后每次增加 0.1 个百分点。':'每球独立 1%。')+'各精英档按胜一次过关。普通捕获沿用精英 I 战斗参数。各档用两轮各 128 场的较低胜率，0% 表示模拟未测到成功。假设天气不变、到点领回、立即换队和完成培养。替补只挑一队，排除所有计划下矿成员。宝石只计尚未出发的计划收益。各方案独立，不自动派遣或用糖。实际耗时和返场日期未知。</small></details></div>';
}
pcpAppBus588.on(document,'click',e=>{
  const b=e.target.closest?.('[data-cycle110]');
  if(!b||!compare108?.raid||TAB!=='ug')return;
  compare108.cycle=Number(b.dataset.cycle110);render();
});
function startComparison665(groups,goal){
  if(!Array.isArray(groups)||!groups.length)return '';
  const minutes=seconds=>{
    if(!(seconds>0))return '待确认';
    if(seconds<60)return Math.max(1,Math.round(seconds))+' 秒';
    const n=Math.round(seconds/60);
    return n<60?n+' 分':Math.floor(n/60)+' 小时'+(n%60?' '+n%60+' 分':'');
  };
  const amount=n=>esc(size106(n)),unit=n=>esc(PCP.ugAmount(goal,n));
  const score=goal==='depth'?'冲层':goal==='direct'?'直掉传说晶洞':PCP.ugGoals[goal];
  const rows=groups.map(g=>{
    const options=g.options.filter(r=>[r.value,r.seconds,r.passed,r.floor,r.direct,r.legend,r.mega].every(Number.isFinite));
    if(!options.length)return '';
    const best=options.find(r=>r.start===g.best);
    const quick=options.find(r=>r.start===g.quick);
    let note='这次模拟没拿到'+esc(score);
    if(options.every(r=>r.passed===0))note='模拟中各起点都没过首层，建议先换队';
    if(best){
      note=goal==='depth'?'从 '+best.start+' 层出发，平均到第 '+unit(best.floor):
        '单趟选 '+best.start+' 层，约 '+unit(best.value);
      if(quick&&quick!==best)note+='<br>按时间选 '+quick.start+' 层，每小时约 '+unit(quick.value*3600/quick.seconds);
      else if(quick)note+=' · 每小时约 '+unit(quick.value*3600/quick.seconds);
    }
    const member=g.team.map(u=>{
      const m=monBy(u);
      return m?'<span>'+sprImg(m.i,!!m.s)+(m.s?'异色 ':'普通 ')+esc(nm(m.i))+'</span>':'待同步';
    }).join('');
    return '<details class="ug665" data-fold="starts665-'+g.bay+'"><summary>'+esc(BIOME[g.b]||g.b)+' · '+(g.bay+1)+' 号位 · 计划从 '+g.planned+' 层起'+
      '<small>'+note+'</small></summary><div class="ug665-team">'+member+'</div>'+
      options.map(r=>{
        const bad=r.failed?' · '+r.failed+'/128 趟没过首层':'';
        const gains=['legend','direct','mega','depth'].includes(goal)?'':'<span>'+esc(score)+' '+unit(r.value)+'</span>';
        return '<div class="ug665-row'+(r===best?' ug665-best':'')+'" data-start665="'+r.start+'">'+
          '<strong>'+r.start+' 层起'+(r.start===g.planned?' · 原计划':'')+'</strong><span>占用 '+minutes(r.seconds)+'</span>'+
          '<span class="ug665-full">平均过 '+r.passed.toFixed(1)+' 层'+(r.passed>0?' · 到第 '+r.floor.toFixed(1)+' 层':'')+bad+'</span>'+
          '<span>传说宝石 '+amount(r.legend)+'</span><span>直掉传说晶洞 '+amount(r.direct)+'</span>'+
          '<span>至尊晶洞 '+amount(r.mega)+'</span>'+gains+
          (goal!=='depth'&&r.seconds>0?'<span>每小时'+esc(score)+' '+unit(r.value*3600/r.seconds)+'</span>':'')+'</div>';
      }).join('')+'</details>';
  }).join('');
  return rows?'<div class="ug665-compare"><h4>从哪层出发？按'+esc(score)+'比较</h4><small>同一队在每个起点模拟 128 趟，跳过的楼层不算掉落。传说宝石已含直掉和升档。每小时按占用时间折算，同一队一天只派一次。只看本趟，不改固定起点。</small>'+rows+'</div>':'';
}
function comparison108(result){
  if(!result?.route?.length||!result.route.some(x=>x.team.length===3)){
    if(compare108){stopCompare108();compare108=null}
    return '';
  }
  const key=compare108&&comparisonKey108(result);
  if(compare108&&compare108.key!==key){stopCompare108();compare108=null}
  const c=compare108;
  const label=c?.worker?'停止对比':c?.done?'收起对比':'比较配队和起点';
  let html='<div class="strat108"><button type="button" class="chip" data-compare108>'+label+'</button>';
  if(!c)return html+'<details data-ug-weights><summary>自定义收益权重（仅试算）</summary><p>每单位计多少分？全部为零时沿用原目标。填好后点上方比较。</p>'+Object.entries({legend:'传说宝石',mega:'至尊晶洞',rare:'神奇糖果',money:'每万金币'}).map(([k,name])=>'<label style="display:inline-block;margin:4px">'+name+' <input data-ug-weight="'+k+'" type="number" min="0" max="100000" step="any" value="0" style="width:5em"></label>').join('')+'</details></div>';
  const now=c.now,end=c.end,goal=result.goal,g=ugView().guard;
  if(Date.now()>=end)return html+'<small>已跨日，请同步今天的计划。</small></div>';
  html+='<small>按北京时间 '+BJ(now)+' 的剩余时间估算。收起再展开可更新。</small>';
  if(c.notice)html+='<small>'+esc(c.notice)+'</small>';
  if(c.starts665)html+=(c.startsHTML665??=startComparison665(c.starts665,goal));
  if(c.weighted){
    const w=c.weighted;
    html+='<details><summary>自定义收益 · 预计 '+esc(size106(w.points))+' 分</summary><p>传说 × '+w.weights.legend+'，至尊 × '+w.weights.mega+'，神奇糖果 × '+w.weights.rare+'，每万金币 × '+w.weights.money+'</p>'+
      w.route.map((r,i)=>'<p>'+(i+1)+' · '+(r.bay+1)+' 号位 · '+esc(BIOME[r.b]||'待揭晓')+' · '+r.start+' 层起<br>'+r.team.map(u=>esc(nm(monBy(u)?.i)||'待同步')).join('、')+'</p>').join('')+'</details>';
  }
  if(c.groups?.length){
    const sorted=c.groups.slice().sort((a,b)=>b.after-a.after||a.group.length-b.group.length);
    const best=sorted[0],single=Math.max(best.before,...(c.singles||[]).map(x=>x.after));
    html+='<details><summary>联合培养 · 已比较 '+sorted.length+' 组 · '+(best.after>single?'最高 '+esc(PCP.ugAmount(goal,best.after)):'暂未优于单项或原计划')+'</summary>'+
      sorted.map(t=>'<p>'+t.group.map(x=>esc(name106(x))).join(' + ')+'<br>'+esc(PCP.ugAmount(goal,t.before))+' → '+esc(PCP.ugAmount(goal,t.after))+'</p>').join('')+
      '<small>仅试算预算已覆盖的组合，每组独立重排全天。未动用库存。</small></details>';
  }
  if(c.singles?.length)html+='<h4>单独培养后重排全天 · '+esc(PCP.ugGoals[goal])+'</h4>'+c.singles.slice().sort((a,b)=>b.after-a.after).map(x=>'<p>'+esc(name106(x.pick))+' · '+esc(PCP.ugAmount(goal,x.before))+' → '+esc(PCP.ugAmount(goal,x.after))+'</p>').join('')+'<small>按预算中的单项分别模拟，假设立即完成。收益变化不能直接相加。</small>';
  const rows=c.rows.map(x=>PCDecisions.summarize(x,now,end));
  if(!rows.length)return html+'</div>';
  const names={current:'推荐组合',held:'主力留队',released:'允许主力下矿',focus:'单洞优先',byBay665:'本轮各队分别选起点',start150:'本轮全从 150 层起',balanced:'均衡分队',trained:'按建议培养后重排'};
  const valid=rows.filter(x=>x.valid&&!x.late&&!x.risk&&x.kind!=='trained'&&x.kind!=='released').sort((a,b)=>b.value-a.value||a.elapsed-b.elapsed);
  const best=valid[0],close=best&&valid.filter(x=>PCP.ugAmount(goal,x.value)===PCP.ugAmount(goal,best.value));
  if(c.done&&best){
    const fastest=close.slice().sort((a,b)=>a.elapsed-b.elapsed)[0];
    html+='<p>'+(close.length>1?'前 '+close.length+' 种预计收益相近，较快的是':'按'+esc(PCP.ugGoals[goal])+'比较，优先看')+'<b>'+names[fastest.kind]+'</b>。</p>';
  }
  for(const [i,x] of rows.entries()){
    const note=!x.valid?'耗时待确认':x.risk?'团战可能来不及':x.late?x.late+' 趟来不及出发':x.used?'占用主力 '+x.used+' 只，约 '+BJ(now+x.ready*1000)+' 可领回':'';
    const value=PCP.ugAmount(goal,x.value);
    const desc=x.trips.filter(t=>!t.wave&&t.b).map(t=>'<p>'+esc(BIOME[t.b]||t.b)+' · '+t.start+' 层起 · 预计到 '+Math.round(t.floor)+' 层<br>'+t.team.map(u=>{const m=monBy(u);return m?esc(nm(m.i))+(m.s?'✨':''):'待同步'}).join('、')+'</p>').join('');
    html+='<details data-fold="trial108-'+x.kind+'"><summary>'+names[x.kind]+(i===0?' · 当前':'')+'<b>'+esc(value)+'</b></summary>'+
      (desc||'等待区域揭晓')+(x.kind==='trained'?'<small>按下方预算整组培养后再分队，假设立即完成，不动用库存。</small>':'')+'</details>'+
      '<small>'+x.count+' 趟'+(x.valid?' · 约 '+fmtDur(x.elapsed):'')+(note?' · '+note:'')+'</small>';
  }
  if(g.active&&g.ids.length){
    html+=raidComparison110(c,g,end);
    const freed=rows.find(x=>x.kind==='released');
    const held=rows.find(x=>x.kind==='held');
    if(freed&&held&&freed.valid&&held.valid){
      const delta=freed.legend-held.legend;
      html+='<p>让主力下矿，传说宝石预计'+(delta>0?'多 '+esc(size106(delta))+' 颗':delta<0?'少 '+esc(size106(-delta))+' 颗':'不变')+'。'+
        (freed.risk?'先保团战，查看替补。':freed.used?'主力预计占用 '+fmtDur(freed.ready)+'。若有可用替补，可先挑战。':'本计划无需动用主力。')+'</p>';
    }
    if(g.stage.includes('捕获'))html+='<small>'+megaOdds640(g.id,g.stage==='异色捕获')+'。返场日期待确认。</small>';
  }
  return html+'<small>按剩余趟数和占用时间比较。起点和分队只改本轮，之后沿用原排程。点开看队员，不会自动派遣。</small></div>';
}
pcpAppBus588.on(document,'click',e=>{
  if(!e.target.closest?.('[data-compare108]')||TAB!=='ug'||!SNAP)return;
  if(compare108?.worker||compare108?.done){stopCompare108();compare108=null;render();return}
  const result=cacheGet('ugday')?.res;
  if(!result?.route||!ugView().matches({tag:'ugday',res:result},'ugday')){render();return}
  const now=Date.now(),end=PCR.nextParis(null,0,0,now);
  const {counts,all}=collection(SNAP);
  const c=compare108={now,end,timing:SNAP.cycles123,trend:SNAP.collection123,missing:Math.max(1,all.length-counts.shiny),key:comparisonKey108(result),rows:[],notice:'正在复算起点与阵容…'};
  function finish(text){
    if(compare108!==c)return;
    stopCompare108();c.notice=text;c.done=!text;render();
  }
  try{
    const w=c.worker=spawnWorker588('strategy.js','compare');
    c.timer=setTimeout(()=>finish('已停止，保留已算完的方案'),28500);
    w.onmessage=({data})=>{
      if(c!==compare108||c.worker!==w)return;
      if(data.error)return finish('模拟中断，请更新计划后重试');
      if(data.done){
        lastScores665=data.memo665?{key:c.key,memo:data.memo665}:null;
        return finish('');
      }
      if(data.trial){
        if(data.trial.weights)c.weighted=data.trial;
        else if(data.trial.group)(c.groups??=[]).push(data.trial);
        else (c.singles??=[]).push(data.trial);
        render();return;
      }
      if(data.starts665){c.starts665=data.starts665;c.startsHTML665=null;render();return}
      if(data.raid||data.unavailable){c.raid=data.raid;c.unavailable=data.unavailable}
      if(data.row){c.rows.push(data.row);render()}
    };
    w.onerror=()=>finish('未能载入对比，请重试');
    const picks=(price106(result)?.picks||[]).map(x=>({u:x.u,kind:x.kind}));
    const weights=Object.fromEntries([...document.querySelectorAll('[data-ug-weight]')].filter(x=>!x.disabled&&x.validity.valid&&x.valueAsNumber>0).map(x=>[x.dataset.ugWeight,x.valueAsNumber]));
    if(lastScores665?.key!==c.key)lastScores665=null;
    w.postMessage({s:SNAP,memo665:lastScores665?.memo,weights:Object.keys(weights).length?weights:null,result:{goal:result.goal,route:result.route,plan:result.plan,ugSig:result.ugSig,ugXp646:result.ugXp646,fixedPlan252:!!result.fixedPlan252},now,end,reserve:Number(config7().reserve)||0,delay:ugDelay()*60,picks});
  }catch{finish('无法启动试算')}
  render();
});
// Match only the actors that participated in the completed search. A panel
// receipt may arrive for every fight. Cache their positions while order is stable.
let xpView739;
function updateRouteNotice739(s,changed){
  const notice=document.querySelector('[data-ug-previous739]');
  if(!notice?.hidden)return;
  const c=window.PCP_CACHE,plan=c?.byKey?.[c?.byTag?.ugday]?.res;
  if(!plan?.route)return;
  if(!changed){
    if(!plan.fixedPlan252)return;
    const actors=plan.search?.checkedXp689;
    if(Array.isArray(actors)){
      if(!actors.length)return;
      if(xpView739?.actors!==actors){
        const at=new Map(s.mons.map((m,i)=>[m.u,i]));
        xpView739={actors,indices:actors.map(([uid])=>at.get(uid))};
      }
      if(actors.every(([uid,x],i)=>{
        const m=s.mons[xpView739.indices[i]];
        return m?.u===uid&&(m.x??0)===x;
      }))return;
    }
  }
  if(ugView().matches({tag:'ugday',res:plan},'ugday'))return;
  notice.hidden=false;
  for(const el of document.querySelectorAll('[data-ug-support689],[data-ug-floor745],[data-ug-fresh739]'))el.hidden=true;
  if(support689){clearTimeout(support689.timer);support689=null}
}
function ugGoalCard(result,previous,display){
  const visible=display.day||result;
  const goal=PCP.ugGoal(SNAP),reset=result?.goal===goal&&PCP.ugReset479(visible,SNAP.under,Date.now(),ugDelay());
  const t=result?.goal===goal&&result.totals&&(display.day||reset?.miss?reset?.totals:result.totals);
  const showTotals=!display.day||display.plan.every(p=>Number.isFinite(p.legend)&&Number.isFinite(p.mega)&&Number.isFinite(p.direct));
  if(!t&&compare108){stopCompare108();compare108=null}
  const needsLeague=PCP.stoneCheck(null,'',SNAP).block;
  const labels={legend:'🟠 传说宝石',mega:'💎 至尊晶洞'};
  const main=Object.hasOwn(labels,goal)||goal==='direct',k=main?goal:'legend',name=labels[k]||'直掉的传说晶洞';
  const guard=ugView().guard;
  const rows=(!display.plan&&t&&result.plan||[]).filter(p=>p.team?.length===3&&Number.isFinite(p[k])).slice().sort((a,b)=>b[k]-a[k]);
  const training=main&&t?investment106(result,goal):'';
  const fixedSt602=PCP.ugStart(SNAP);
  return `<section class="card goal86" data-order="地下派遣目标">
    ${guardCard106(guard)}
    ${previous||result?.route?.length?'<div data-ug-previous739 role="status"'+(previous?'':' hidden')+'>等级或经验已变化，以下是上次路线。 <button type="button" class="chip" data-ug-recheck739>重新核对</button></div>':''}
    <div class="ug-goals">${Object.entries(labels).map(([key,title])=>`<button class="chip" data-ug-goal="${key}" aria-pressed="${key===goal}">${title}</button>`).join('')}</div>
    ${goal==='mega'&&SNAP.client640?`<label class="ug-gem745">优先属性 <select id="ug-gem745">${PCP.gemOptions745(ugGem745)}</select></label>${ugGem745?'<p class="sub" data-ug-fresh739 data-ug-gem-note745>'+esc(display.gem||PCP.gemNote745(SNAP,result))+'</p>':''}`:''}
    <label class="ug-start-row602" style="display:flex;align-items:center;gap:6px;margin:6px 0 4px;flex-wrap:wrap"><span>全局固定起点</span><select id="ug-start602" aria-label="地下全局固定起始层" style="min-height:38px;padding:4px 8px;border-radius:8px">${ugStartOptions602(SNAP)}</select>${fixedSt602?`<small style="color:#ffd97d">已长期固定 ${fixedSt602} 层起</small>`:'<small class="sub">当前按目标自动择优</small>'}${Number(SNAP.under?.top)>0&&Number(SNAP.under?.best||0)<Number(SNAP.under.top)?`<small class="sub">· 新纪录 ${Number(SNAP.under?.best)||0} 层（0.6.34 前历史最高 ${Number(SNAP.under.top)} 层 · 已保留起点）</small>`:''}</label>
    ${t?`<div data-ug-fresh739><p>${esc(PCP.ugDayLabel483(visible,reset))}</p>${showTotals?`<div class="ug-goals">${Object.entries(labels).map(([key,title])=>`<b>${title} ${esc(size106(t[key]))}</b>`).join('')}</div>
    <small>其中直掉传说晶洞约 ${esc(size106(t.direct))} 个，其余传说收益来自低档晶洞升档。</small>`:''}
    ${result.search?.tested?`<p>全天联合搜索 · 比较 ${result.search.tested} 种调整，采纳 ${result.search.accepted} 种。当前最佳估算，未证明全局最优。</p>`:''}
    ${reset?.miss?'<p>以下完整路线比较含预计来不及的场次，未计入今日可派收益。</p>':''}
    ${rows.length?`<h3>本轮各队 · ${name}</h3>`+rows.map(p=>`<p><b>${esc(BIOME[p.b]||p.b)} · ≈ ${p[k].toFixed(2)}</b>　${p.start} → ${Math.round(p.floor)} 层 · ${hmZ(p.seconds/3600)}<br>${p.team.map(monBy).filter(Boolean).map(m=>esc(nm(m.i))+(m.s?'✨':'')).join('、')}</p>`).join(''):''}
    ${PCP.ugBranch218(result,BIOME,u=>{const m=monBy(u);return m?(m.s?'✨':'')+nm(m.i):'待同步'},reset).map(line=>'<p>'+esc(line)+'</p>').join('')}
    ${comparison108(result)}${training}</div>`:''}
    <details data-fold="goal86"><summary>其他资源与用时${Object.hasOwn(labels,goal)?'':' · '+esc(PCP.ugGoals[goal])}</summary>
    <label>全部资源 <select id="ug-resource" aria-label="优先刷什么">${ugOptions(SNAP)}</select></label>
    ${t?trip7(visible):''}<p>未揭晓区域按概率估算。起点越高，可能少打一些掉落层。已知区域按模拟结果比较起点。</p>
    ${needsLeague?'<p>第 150 层起有机会掉至尊晶洞。要额外拿超级石，还得通关卡洛斯联盟。</p>':''}</details></section>`;
}
const UG_ICON={flooded:'🌊',volcanic:'🌋',crystal:'💎',dark:'🌑',ancient:'🏛️',galleries:'🖼️',lush:'🌿',industrial:'⚡',frozen:'❄️',ossuary:'🦴',hideout:'🕳️',meteor:'☄️'};
const MOBILE=/Android/i.test(navigator.userAgent),UGHEAVY=['ug','ugday','cur','lv'];
function previousRoute739(roster){
  const c=window.PCP_CACHE,entry=c?.byKey?.[c?.byTag?.ugday];
  if(!entry?.res?.route||entry.partial)return null;
  const fixed=SNAP.localUnder689&&!SNAP.eggServer&&SNAP.under?.seqKnown252!==false&&Number.isSafeInteger(SNAP.under?.seq);
  return roster.review739(entry,fixed,SNAP.ugSearch)?entry:null;
}
function ugEnsure(recheck=false){if(!ugDemand89||document.hidden||fullRun||TAB!=='ug')return;try{const C0=window.PCP_CACHE;if(!C0||!window.PCJ||!SNAP||C0.failed||!ugView().current)return;PCJ.setData(D);const ver=(window.PCP_VERSION||'0')+'|calc-stage4-start1';
  // A complete dispatch route supersedes independent zone searches.
  const remaining=ugView().runs,prior=cacheGet('ugday')?.res;
  const previous=!recheck&&remaining&&previousRoute739(ugView());
  const jobs=PCJ.allJobs(SNAP,D.guides).filter(j=>j.k==='cur'||remaining&&(j.k==='ugday'&&!previous||j.k==='ug'&&prior&&!prior.route));
  if(!jobs.length)return;
  if(C0.progress().running)return;const v2=PCJ.verOf(D.meta,ver),SH0=C.shinyCtx(SNAP),roster=ugView();
  if(jobs.every(job=>{const key=PCJ.keyOf(job,SNAP,SH0,v2,roster),hit=C0.get(key),tag=PCJ.tagOf(job);
    return PCJ.usesUgRoster(job)?C0.byTag[tag]===key&&roster.matches(hit,tag):hit?.res&&!hit.res.err}))return;
  C0.schedule(SNAP,D.guides,D.meta,ver,{jobs})}catch(e){console.warn(e)}}
function ugFailBox(){const C0=window.PCP_CACHE;if(!C0||!C0.failed)return '';const byUser=C0.prog.err==='你点了停止';
  return `<section class="card"><h3>${byUser?'⏸️ 地下没算完（你点了停止）':'⏳ 地下没算完'}</h3><p class="sub">${byUser?'已经算好的区都留着，点下面只补没算完的。':`后台计算自动重试后仍未完成（${esc(C0.prog.err||'超时')}）。为了不卡住页面，已经停下了。`}</p><button class="chip on" data-retry-ug="1">${byUser?'继续计算':'重试'}</button></section>`}
function loadLocalSummary(main){
  const host=main.querySelector('[data-local-summary]');
  if(!host)return;
  const key=host.dataset.localSummary,owner=PCP.ugOwner(SNAP);
  const show=data=>{
    const record=data?.[key];
    if(!record||!host.isConnected)return;
    {
      if(!owner||record.owner!==owner||!Array.isArray(record.items))return;
      const excluded=Array.isArray(record.excluded)?record.excluded:[];
      if(!record.items.length&&!excluded.length)return;
      const {rows,legacy,recent,growth}=PCDecisions.audit(record.items),summary=document.createElement('summary');
      const error=Math.round(rows.reduce((n,r)=>n+Math.abs(r.delta),0)/Math.max(1,rows.length));
      summary.textContent='新版 '+rows.length+' 趟 · 区间内 '+rows.filter(r=>r.inside).length+' 趟 · 平均误差 '+error+' 层';
      if(!rows.length)summary.textContent='新版等待首趟结果'+(legacy?' · 旧版 '+legacy.n+' 趟':'');
      if(excluded.length)summary.textContent+=' · 另有 '+excluded.length+' 趟未计入';
      host.replaceChildren(summary);
      if(growth){
        const p=document.createElement('p');
        p.textContent='计入途中升级 · '+growth.n+' 趟，区间内 '+growth.inside+' 趟，平均误差 '+growth.mae.toFixed(1)+' 层。按战斗经验、当前等级上限和最后出战者加成估算，不计临时经验加成。';
        host.append(p);
      }
      if(recent){
        const line=document.createElement('p');line.className='sub';
        line.textContent='新版最近 '+recent.n+' 趟 · 区间内 '+recent.inside+' 趟 · 平均误差 '+recent.mae.toFixed(1)+' 层。'+
          (recent.n<12?'还差 '+(12-recent.n)+' 趟凑满 12 趟。':Math.abs(recent.bias)<.5?'平均偏差不足 1 层。':(recent.bias<0?'平均高估 ':'平均低估 ')+Math.abs(recent.bias).toFixed(1)+' 层。');
        host.append(line);
      }
      if(legacy){
        const old=document.createElement('p');old.className='sub';
        old.textContent='旧版 '+legacy.n+' 趟 · 区间内 '+legacy.inside+' 趟 · 平均误差 '+legacy.mae.toFixed(1)+' 层。已单独统计。';
        host.append(old);
      }
      const model=document.createElement('p');model.className='sub';
      model.textContent='从 1.2 起按修正后的对手池统计。预测区间取模拟的第 10 至 90 百分位。';
      host.append(model);
      if(excluded.length){
        const box=document.createElement('details'),title=document.createElement('summary');
        const names={recall:'召回',swap:'换队或调序',stats:'队伍或属性变化'};
        title.textContent='未计入误差 · '+Object.entries(names).map(([k,v])=>v+' '+excluded.filter(x=>x.reason===k).length).join(' / ');
        box.append(title);
        for(const x of excluded){
          const line=document.createElement('div');
          line.textContent=dateCN(x.start).slice(5)+' '+PCR.HM(x.start)+' · '+(BIOME[x.b]||x.b)+' · '+x.from+' 层起 · '+(names[x.reason]||'未知');
          box.append(line);
        }
        host.append(box);
      }
      const groups=new Map();
      for(const [label,flag] of [['中途倒下',false],['完成千层',true]]){
        const cohort=rows.filter(r=>r.complete===flag);
        if(!cohort.length)continue;
        const line=document.createElement('p');line.className='sub';
        const diff=cohort.reduce((a,r)=>a+r.delta,0)/cohort.length;
        line.textContent=label+' '+cohort.length+' 趟 · '+(cohort.length<3?'样本不足 3 趟':Math.abs(diff)<.5?'平均偏差不足 1 层':(diff<0?'平均高估 ':'平均低估 ')+Math.abs(diff).toFixed(1)+' 层');
        host.append(line);
      }
      for(const row of rows){
        const key=(BIOME[row.b]||row.b)+' · '+row.from+' 层起';
        if(!groups.has(key))groups.set(key,[]);
        groups.get(key).push(row);
      }
      for(const [key,group] of groups){
        if(group.length<3)continue;
        const bias=group.reduce((sum,r)=>sum+r.estimate-r.reach,0)/group.length;
        const timed=group.filter(r=>r.actualSeconds>0&&r.expectedSeconds>0);
        const p=document.createElement('p');p.className='sub';
        p.textContent=key+' · '+group.length+' 趟 · '+(Math.abs(bias)<.5?'平均偏差不足 1 层':'平均'+(bias>0?'高估':'低估')+Math.abs(bias).toFixed(1)+' 层');
        if(timed.length>=3)p.textContent+=' · 耗时平均相差 '+Math.round(timed.reduce((sum,r)=>sum+Math.abs(r.expectedSeconds-r.actualSeconds),0)/60/timed.length)+' 分';
        const paid=timed.filter(r=>Number.isFinite(r.expectedGeodes)&&Number.isFinite(r.actualGeodes));
        if(paid.length>=3){
          const rate=(g,t)=>(3600*paid.reduce((v,r)=>v+r[g],0)/paid.reduce((v,r)=>v+r[t],0)).toFixed(2);
          p.textContent+=' · '+paid.length+' 趟晶洞/小时，预计 '+rate('expectedGeodes','expectedSeconds')+'，实际 '+rate('actualGeodes','actualSeconds');
        }
        host.append(p);
      }
      for(const r of rows.slice(0,30)){
        const line=document.createElement('div');
        line.textContent=PCR.HM(r.end)+' '+(BIOME[r.b]||'')+' '+r.from+' 层起 · 预估 '+r.estimate+'（'+r.range.join('–')+'）'+(r.complete?' · 通关 1000 层':r.complete===false?' · 倒在 '+r.reach+' 层，过 '+r.passed+' 层':' · 实到 '+r.reach)+(r.actualGeodes!=null?' · 晶洞预计 '+r.expectedGeodes+' / 实得 '+r.actualGeodes+'（不含石板折算）':'')+(r.actualSeconds?' · 预计 '+Math.round(r.expectedSeconds/60)+' 分 / 实际 '+Math.round(r.actualSeconds/60)+' 分':'');
        host.append(line);
      }
    }
    host.hidden=false;
  };
  try{
    const api=window.browser||window.chrome;
    if(window.browser)api.storage.local.get(key).then(show).catch(e=>report588('bridge.summary',e));
    else api.storage.local.get(key,show);
  }catch(e){report588('bridge.summary',e)}
}
const ugDelay=()=>Math.min(60,Math.max(0,Number(localStorage.getItem('pcp-wave-delay'))||0));
pcpAppBus588.on(document,'change',e=>{
  if(e.target.id!=='ug-delay')return;
  localStorage.setItem('pcp-wave-delay',String(Math.round(+e.target.value||0)));
  render();
});
let support689=null;
function supportCard689(plan,roster,display){
  if(!ugDemand89||!roster.current||!roster.runs||!plan||!Array.isArray(plan.plan))return '';
  const owned=plan.plan.filter(r=>!r.wave&&Number.isInteger(r.bay)&&roster.canPick(r.b,r.bay)&&roster.valid(r.team,r.bay))
    .slice(0,Math.min(4,roster.runs));
  const rows=owned.map(r=>({bay:r.bay,b:r.b,start:r.start||1,team:r.team}));
  const owner=PCP.ugOwner(SNAP),goal=PCP.ugGoal(SNAP),day=roster.day,stamp=roster.stamp();
  if(!owner||!rows.length)return '';
  const xp689=SNAP.localUnder689?roster.fixedStamp646():null;
  const key=JSON.stringify([stamp,plan.ugXp646,rows]);
  if((support689?.key!==key||Date.now()-support689.at>30000)&&!document.hidden){
    const state=support689={key,at:Date.now(),pending:true};
    const finish=result=>{
      if(state!==support689||!state.pending)return;
      clearTimeout(state.timer);
      state.pending=false;
      state.at=Date.now();
      if(TAB!=='ug'||!ugDemand89||!SNAP||PCP.ugOwner(SNAP)!==owner||ugView().stamp()!==stamp||
         xp689!=null&&ugView().fixedStamp646()!==xp689)return;
      const ordered=Number.isSafeInteger(result?.sequence)&&SNAP.localUnder689&&SNAP.under?.seqKnown252!==false&&
        result.sequence===SNAP.under.seq&&rows.length>1&&result.checked689===[0,1,2,6,24][rows.length];
      if(result?.ok&&result.owner===owner&&result.stamp===stamp&&
         (result.empty||Array.isArray(result.rows)&&result.rows.length===rows.length&&
          new Set(result.rows.map(r=>r?.bay)).size===rows.length&&result.rows.every((r,i)=>{
            const source=ordered?rows.find(o=>o.bay===r?.bay):rows[i];
            return PCP.ugPickMatches(source,r,SNAP)&&r.mons?.length===3&&r.mons.every(m=>Number.isInteger(m.i));
          })))state.result=result;
      if(!document.hidden)render();
    };
    state.timer=setTimeout(()=>finish(null),18000);
    try{
      const runtime=(window.browser||window.chrome).runtime;
      Promise.resolve(runtime.sendMessage({pcp:'readSupport689',owner,day,stamp,xp689,goal,rows})).then(finish,()=>finish(null));
    }catch(e){report588('ug.support',e);Promise.resolve().then(()=>finish(null))}
  }
  if(support689?.key!==key)return '';
  const {pending,result:response}=support689;
  const header='<section class="card" data-ug-support689><h3>本轮推荐队伍</h3>';
  const refresh='<button class="chip" data-refresh-support689>重新核对好友</button></section>';
  if(pending)return header+'<p role="status">正在比较这批队伍可以借到的成员…</p></section>';
  const fallback=!response||response.empty;
  const result=fallback?{borrow:0,rows:owned.map(r=>({...r,unchanged:true,mons:r.team.map(monBy)}))}:response;
  const status=fallback?'<p>'+(response?'好友列表里没有可用的支援。':'没能核实当前好友列表，暂列自有队。请保持同一账号的游戏页面打开。')+'</p>':'';
  const gem=goal==='mega'&&plan.gem745&&Number.isSafeInteger(result.sequence)&&
    result.rows.every(r=>Number.isSafeInteger(r.value))?PCP.gemNote745(SNAP,plan,result.rows.reduce((n,r)=>n+r.value,0)):'';
  // The panel only needs the validated order, start and last floor.
  // Never expose a loan ID or turn these display rows into a dispatch ticket.
  const ordered=SNAP.localUnder689&&Number.isSafeInteger(result.sequence)&&result.sequence===SNAP.under.seq;
  const batch=result.rows.map((r,i)=>({...r,team:r.mons,...(ordered?{fixed252:{seq:result.sequence+i,floor:r.floor,start:r.start}}:{})}));
  display.plan=support689.floorPlan=batch;
  display.gem=gem;
  if(plan.route?.length&&batch.every(r=>Number.isFinite(r.value)&&r.seconds>0)){
    const route=PCP.ugDisplay535(plan.route,batch);
    if(route!==plan.route)display.day={...plan,route,income:route.reduce((n,r)=>n+r.value,0)};
  }
  const total=batch.every(r=>Number.isFinite(r.value))?PCP.ugAmount(goal,batch.reduce((n,r)=>n+r.value,0)):'待核对';
  const print=m=>'<div style="min-width:0;text-align:center">'+sprImg(m.i,!!m.s,'ti')+
    '<div>'+esc(nm(m.i))+(m.s?'✨':'')+'</div>'+
    (m.borrowed?'<b style="color:#ffdf90">借入'+(m.bonus?' · 亲密度加成 +'+Number(m.bonus)+'%':'')+'</b>':'')+
    (m.s?'<div>图鉴 +'+Math.round(C.ugShinyBonus689(m,SH)*100)+'%</div>':'')+'</div>';
  return header+status+'<p>本轮 '+rows.length+' 队，'+(result.borrow?'借 '+Number(result.borrow)+' 只':'建议用自有队')+
    '。'+esc(PCP.ugGoals[goal])+'预计 '+esc(total)+'。</p>'+
    (result.transferNote689?'<p data-transfer689>'+esc(result.transferNote689)+'</p>':'')+
    (fallback?'':'<p class="sub">'+(Number.isSafeInteger(result.sequence)?(result.checked689?'已比较 '+Number(result.checked689)+' 种出发顺序。按 '+result.rows.map(r=>(r.bay+1)+' 号').join(' → ')+' 派出。':'按下方顺序预读了这批队伍的战斗。')+'换顺序后需要重算。':'未核实本地出发序列，按平均收益比较。')+'</p>')+
    result.rows.map((r,i)=>'<div class="remz" data-ug-current535="'+r.bay+'" style="overflow-wrap:anywhere"><b>'+(r.bay+1)+' 号 · '+esc(BIOME[r.b]||r.b)+
      ' · 第 '+r.start+' 层出发</b>'+(Number.isFinite(r.floor)?'，预计通过第 '+(Number.isInteger(r.floor)?r.floor:r.floor.toFixed(1))+' 层':'')+
      '<div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px;margin-top:4px">'+r.mons.map(print).join('')+'</div>'+
      (Number.isFinite(r.value)?'<div>'+esc(PCP.ugGoals[goal])+' '+esc(PCP.ugAmount(goal,r.value))+(r.seconds>0?' · 约 '+hmZ(r.seconds/3600):'')+'</div>':'')+
      PCP.ugFloors745.entry(SNAP,batch,i)+'</div>').join('')+
    '<p class="sub">目标收益相同时少借好友。异色加成按各自图鉴计算，亲密度只加金币、碎片和道具。出发前会再核实可借成员。</p>'+refresh;
}
pcpAppBus588.on(document,'click',e=>{
  if(TAB==='ug'&&e.target.closest?.('[data-refresh-support689]')){support689=null;render()}
  if(TAB==='ug'&&e.target.closest?.('[data-ug-recheck739]')){
    flushDeferred572(true);ugEnsure(true);render();
  }
});
pcpAppBus588.on(document,'click',e=>{
  const btn=e.target.closest?.('[data-ug-page745]');
  if(!btn||TAB!=='ug'||!ugDemand89||!btn.isConnected)return;
  const route=cacheGet('ugday');
  const ready=route?.res?.plan&&ugView().matches(route,'ugday');
  const plan=btn.closest('[data-ug-support689]')?support689?.floorPlan:route?.res?.plan;
  PCP.ugFloors745.show(btn,ready?SNAP:null,plan,nm,esc);
});
let ugGeodes867=false,geodePane867;
function showGeodes867(){
  const host=document.querySelector('#main [data-pcp-geodes867]');
  if(!host||!ugGeodes867||TAB!=='ug')return;
  const roster=ugView(),plan=ugDemand89&&roster.current?cacheGet('ugday')?.res:null;
  const display={};
  if(plan)supportCard689(plan,roster,display);
  geodePane867??=PCInvestView.geodeView867();
  geodePane867.mount(host,SNAP,display.day||plan,async()=>{
    const r=await fetch((window.PCP_DATA_BASE||'data/')+'rewards.json',{cache:'no-cache'});
    if(!r.ok)throw Error('rewards');
    return r.json();
  },ugDelay());
}
pcpAppBus588.on(document,'click',e=>{
  const btn=e.target.closest?.('#main [data-geo-page867]');
  if(TAB!=='ug'||!btn||!btn.isConnected)return;
  const open=btn.dataset.geoPage867==='1';
  if(open===ugGeodes867)return;
  ugGeodes867=open;
  if(open)ugDemand89=true;else geodePane867?.close();
  render();
});
function underground(){const all=SNAP.mons,roster=ugView();ugEnsure();
  const tabs=PCInvestView.geodeTabs867(ugGeodes867);
  if(ugGeodes867)return tabs+'<section data-pcp-geodes867></section>';
  const prog=window.PCP_CACHE?PCP_CACHE.progress():{running:false};
  ugCache={};for(const b of C.ugBiomes()){const result=cacheGet('ug|'+b)?.res;
    ugCache[b]={r100:result?.team?{team:result.team.map(monBy),floor:result.floor}:null}}
  const exact=ugDemand89?cacheGet('ugday'):null;
  const previous=ugDemand89&&!exact&&previousRoute739(roster);
  const day=previous||exact;
  const slots=(SNAP.under&&SNAP.under.slots||[]).map(s=>({theme:s.theme,uids:s.mons||[],mons:(s.mons||[]).map(monBy).filter(Boolean),trip:s.trip,floor:s.floor,from:s.from||1,loot:s.loot||null,end:s.end||null,recalled:s.rc!=null,bay:s.bay}));
  const todayKeys=new Set();try{JSON.stringify([SNAP.under&&SNAP.under.next,SNAP.under&&SNAP.under.shown,(SNAP.under&&SNAP.under.slots||[]).map(s=>s&&s.theme)]).replace(/"(flooded|volcanic|crystal|dark|ancient|galleries|lush|industrial|frozen|ossuary|hideout|meteor)"/g,(_,k)=>todayKeys.add(k))}catch(e){report588('underground.read',e)}
  const active86=slots.filter(t=>!t.recalled&&t.end).sort((a,b)=>a.end-b.end);
  const first86=active86[0];
  const status86=roster.current?'<div class="status86"><b>今日可派 '+roster.runs+' 趟</b><span>'+(first86?(BIOME[first86.theme]||'地下')+' · '+ugTripStatus(first86):'暂无归来时间')+'</span></div>':'';
  const display={},support=supportCard689(exact?.res,roster,display);
  let h=status86+ugList301()+ugGoalCard(exact?.res,previous,display)+support+(roster.current?`<button type="button" class="chip" data-ug-demand aria-expanded="${ugDemand89}">${ugDemand89?'收起规划':roster.runs?'展开计算地下路线':'展开计算在途预测'}</button>`:'')+`<details class="card ug-audit" data-local-summary="pcpUgAudit" data-fold="audit" hidden></details><button class="chip" data-jump="lv" data-goal="ug:all">地下培养路线</button>`+ugFailBox()+progFor(['ug','cur'],'正在算地下各区');let hDay='';
  const monTagS=m=>`${esc(nm(m.i))}（${m.l} 级 · ${m.r} 阶${m.s?' · 异色':''}）`;
  if(day?.res.route?.length){
    const plan=day.res.plan||[];
    const floors745=previous||display.plan?'':plan.map((row,i)=>PCP.ugFloors745.entry(SNAP,plan,i,
      '第 '+(+row.number||i+1)+' 场 · '+(+row.bay+1)+' 号位 · '+esc(BIOME[row.b]||row.b)+' ')).join('');
    hDay+=`<section class='card hero-card' style='white-space:pre-line'><p class="sub" style="margin:0 0 6px">全天路线 · 后续批次在派遣前重新核对可借成员</p><label>每轮换队 <input id="ug-delay" type="number" min="0" max="60" inputmode="numeric" style="width:4em" value="${ugDelay()}"> 分钟</label><br>${esc(roster.itinerary(display.day||day.res,BIOME,mon=>nm(mon.i)+(mon.s?'✨':''),ugDelay()))}${floors745}</section>`}
  else if(day&&day.res&&day.res.plan&&day.res.plan.length){const P=day.res.plan;const tot=P.reduce((a,p)=>a+(p.floor||0),0);
    const ztxt=(day.res.zones||P.map(p=>p.b)).map(b=>BIOME[b]||b).join('、');
    hDay+=`<section class="card hero-card"><h3>🗓️ 今天地下全天计划</h3>
    <p class="sub">全天自有队参考（本轮借入另列）· ${day.res.zonesKnown?`今日可选：${esc(ztxt)}`:`按全部 ${(day.res.zones||[]).length} 区排`} · 每日每宠 1 次 · ${day.res.joint?`联合优化 +<b>${Math.max(0,day.res.total-day.res.greedyTotal).toFixed(0)}</b> 层`:'逐区贪心'}</p>
    <table class="uptab"><tr><th>区</th><th>平均到</th><th>自有队</th></tr>${P.map(p=>{const ms=p.team.map(monBy).filter(Boolean);return `<tr><td>${UG_ICON[p.b]||''} <b>${BIOME[p.b]||p.b}</b></td><td>第 <b>${p.floor.toFixed(0)}</b> 层</td><td>${ms.map(m=>esc(nm(m.i))+(m.s?'✨':'')).join('、')}</td></tr>`}).join('')}</table>
    <div class="daytot">全天合计：平均 <b>${tot.toFixed(0)}</b> 层</div>
    <p class="sub">今天还能派 ${day.res.runs} 趟（每天 ${day.res.perDay} 趟，已经派了 ${(SNAP.under&&SNAP.under.sent)||0} 趟）。</p>`;
    const ups=(day.res.ups||[]).filter(u=>u.d>0.3);
    if(ups.length){hDay+=`<details class="why"><summary>想让全天更多层，先做这些（点开看）</summary><table class="uptab"><tr><th>顺序</th><th>做什么</th><th>全天合计</th><th>多打</th></tr>${ups.map((u,i)=>{const m=monBy(u.u);return `<tr><td>${i+1}</td><td>${ICON[u.kind]||''} ${m?sprImg(m.i,m.s,'ti'):''}${esc(u.txt)}</td><td>${u.before.toFixed(1)} → <b>${u.after.toFixed(1)}</b> 层</td><td><b>+${u.d.toFixed(1)}</b> 层</td></tr>`}).join('')}</table><p class="sub">升阶要到 100 级才能升，升完会回到 5 级，要重新练满，上面的提升才算数。</p></details>`}
    else hDay+=`<p class="sub">现在手里的宝可梦，升阶、练级、换异色、喂口味糖，都不会让全天合计明显变多。</p>`;
    hDay+=`</section>`}
  else if(prog.running) hDay+=`<section class="card"><h3>🗓️ 今天地下全天计划</h3>${progFor(['ugday'],'正在算今天的全天计划')}</section>`;
  // The first dispatch in each bay is a separate condition, never a timetable.
  const ugHeader=h;h='';
  if(!roster.current)h+=`<section class="card">请在游戏里打开一次地下通道，同步今日次数和可派队伍。</section>`;
  else if(!roster.runs)h+=`<section class="card">今天的地下出发次数已用完，${PCR.resetNote()}重置。</section>`;
  else if(ugDemand89){const U=SNAP.under||{};const dayP=day&&day.res?day.res:null;
   const {perDay,runs:runsLeft}=roster;
   const fc=C.ugThemeForecast(U,SNAP);
   const knownThemes=[...new Set((fc.known||[]).map(x=>x.theme).filter(Boolean))];
   const shownOnly=[...todayKeys].filter(b=>!knownThemes.includes(b));
   const missingData=[...todayKeys].some(b=>!D.ug.biomes[b]);
   const ugFloorTxt=(f,start=1)=>{const cf=Math.round(+f||0),ko=Math.min(1000,cf+1),passed=Math.max(0,cf-start+1);
     if(cf>=1000)return `预计打通 <b>1000</b> 层（通过 ${passed} 层）`;
     return `预计第 <b>${ko}</b> 层倒下（通过至第 ${cf} 层${start>1?`，通过 ${passed} 层`:''}）`};
   const teamOf=(b,bay=roster.bayOf(b))=>{
     const rRow=dayP?.route?.find(x=>!x.wave&&x.b===b&&(bay==null||x.bay===bay)&&x.team?.length);
     if(dayP?.route&&!rRow)return null;
     const shown=bay!=null&&display.plan?.find(p=>p.b===b&&p.bay===bay);
     if(shown)return {current535:true,skills:shown.unchanged&&rRow?skillCard(rRow.team.map(monBy),{biome:b,start:rRow.start}):''};
     const zone=dayP?.zoneExcl?.[b],single=ugCache[b]?.r100;
     const team=rRow?.team||zone?.team||single?.team.map(mon=>mon.u);
     if(!roster.valid(team,bay))return null;
     return {team:team.map(monBy),peakText:PCP.ugPeak308(rRow||zone),range:rRow?.range||zone?.range,floor:rRow?rRow.floor:(zone?zone.floor:single.floor),start:rRow?rRow.start:1,seconds:rRow?rRow.seconds:0,train:zone?dayP.train?.[b]:null};
   };
   const card=(b,tag,tt)=>{const t=tt===undefined?teamOf(b):tt;
     let c=`<div class="remz"><div class="remz-h">${UG_ICON[b]||''} <b>${esc(BIOME[b]||b)}</b> ${tag||''}</div>`;
     if(t?.current535)return c+'<p class="sub">见上方本轮推荐。</p>'+t.skills+'</div>';
     if(!t&&tt===null&&dayP?.route)return c+'<p>未安排在当前批次，按全天规划等待下一轮。</p></div>';
     if(!t)return c+`${progFor(['ugday','ug|'+b],'正在算这一区的最好队伍')||'<p class="sub">暂无可派的三只组合。</p>'}</div>`;
     const st=t.start||1;
     const wall=PCP.ugWallSeconds620(st,t.floor,C.UG_WALL),transition=Math.max(0,t.floor-st+1)*.83*2.8;
     const durHtml=t.seconds>0?`<small>从第 ${st} 层出发 · 模拟总耗时约 ${hmZ(t.seconds/3600)}（含战斗与挖墙）</small>`:`<small>从第 ${st} 层出发，挖墙和过层约 ${hmZ((wall+transition)/3600)}～${hmZ((wall*(C.UG_WALL?.WALL_SLOW?.[1]??1.8)+transition)/3600)}（不含战斗）</small>`;
     c+=`<div class="hm-t">${dayP?.plan?.some(x=>x.b===b)?'本轮建议':'参考队伍'} · ${t.range?'约 '+t.range.join('–')+' 层（80%）'+(t.peakText||''):ugFloorTxt(t.floor,st)}</div>${durHtml}${team6(t.team,{slots:3})}`+(tt?(tt.train?trainOne(tt.train):""):trainLine(b,dayP));
     if(t.team?.length===3)c+=skillCard(t.team,{biome:b,start:st});
     if(t.floor>=st&&roster.runs>0){
       const loot=SNAP.localUnder689===true&&!SNAP.eggServer?PCP.ugPreview(SNAP,st,t.floor):null;
       if(loot)c+=`<details><summary>下一趟试算 · 传说晶洞 ${loot.geo[3]} · 至尊 ${loot.geo[4]} · 神奇糖果 ${loot.candy}</summary>
       <p>假设下一趟从 ${st} 层打完第 ${Math.floor(t.floor)} 层。只算直接掉落，同一派遣序号的不同方案不可相加。</p>
       <p>${loot.rare.map(([f,k])=>f+' 层 '+(k===4?'至尊':'传说')).join('、')||'范围内未预计到高阶晶洞'}</p>
       <p class="sub">按石板池${loot.plateOpen?'开放':'关闭'}估算。石板是否集齐、实际过关层数或出发顺序变化均可能影响结果。</p></details>`;
     }
     return c+`</div>`};
   let r=`<section class="card hero-card remsec"><h3>🚪 地图与后续批次</h3>`;
   r+=`<p class="sub">今天还可派 <b>${runsLeft}</b>/${perDay} 趟（已派 ${+U.sent||0} 趟）</p>`;
   if(shownOnly.length)r+=`<p>当前展示：${shownOnly.map(b=>UG_ICON[b]+' '+BIOME[b]).join('、')}</p>`;
   // Theme rerolls are a read-only decision aid. The native client owns the
   // irreversible spend and the planner never mutates the save.
   const shardHave=Number.isFinite(+SNAP.items?.['event-shard'])?Math.max(0,Math.floor(+SNAP.items['event-shard'])):null;
   const idleBays=(fc.bays||[]).filter(b=>!b.active).map(b=>b.bay);
   const futureTheme=new Map();
   for(const f of dayP?.future||[])for(const [theme,z] of Object.entries(f.teams||{})){
     if(!z||futureTheme.has(theme))continue;
     const loot=SNAP.localUnder689===true&&!SNAP.eggServer&&z.floor>0?PCP.ugPreview(SNAP,z.start||1,z.floor):null;
      const score=ugPreference==='mega'?loot?.geo?.[4]:ugPreference==='legend'?loot?.geo?.[3]:z.floor;
      // A missing fixed local preview is unknown. Do not replace an unknown
      // Supreme-geode value with floor depth and accidentally recommend a
      // spend on the wrong objective.
      if(Number.isFinite(score))futureTheme.set(theme,score);
   }
   const rerollPlan=PCP.ugRerollPlan?PCP.ugRerollPlan(U,SNAP,{balance:shardHave,score:theme=>futureTheme.has(theme)?futureTheme.get(theme):NaN}):null;
   const rerollCount=rerollPlan?.count??Math.max(0,Math.floor(+U.rr||0));
   const rerollCost=rerollPlan?.cost??20*(rerollCount+1);
   if(SNAP.client640){
     const canPay=shardHave==null?null:shardHave>=rerollCost;
      const payLabel=shardHave==null?'碎片余额待同步':rerollPlan?.costKnown===false?`${shardHave} 碎片 · 次数待同步（首刷参考 ${rerollCost}）`:`${shardHave} 碎片 · 本次 ${rerollCost}`;
     const payColor=canPay===false?'#ffadad':canPay===true?'#9beada':'#b8c9ee';
      const rrText=rerollPlan?.recommendation==='reroll'?'建议刷新':rerollPlan?.recommendation==='keep'?'建议保留':rerollPlan?.recommendation==='unknown'?(rerollPlan?.costKnown===false?'次数或候选数据不足':'候选数据不足'):'无需刷新';
      const rrGain=rerollPlan&&Number.isFinite(rerollPlan.gain)?` · 预计目标收益差 ${rerollPlan.gain>=0?'+':''}${rerollPlan.gain.toFixed(3)}`:'';
     const jointText=rerollPlan?.joint&&Number.isFinite(rerollPlan.joint.outcomes)
       ?`联合估计 ${rerollPlan.joint.slots} 个空位 · ${rerollPlan.joint.outcomes} 种候选组合 · 期望 ${Number(rerollPlan.joint.expectedGain||0).toFixed(3)}（范围 ${Number(rerollPlan.joint.worstCaseGain||0).toFixed(3)}～${Number(rerollPlan.joint.bestCaseGain||0).toFixed(3)}）`
       :'';
     r+=`<div data-ug-reroll-summary style="margin:7px 0;padding:8px 10px;border:1px solid #8aa8ff35;border-radius:9px;background:#10182bd9;line-height:1.6">`+
        `<div style="display:flex;flex-wrap:wrap;gap:5px 12px;align-items:baseline"><b>碎片重抽建议</b><span style="color:${payColor}">${payLabel}</span><span>今日已换 ${rerollCount} 次</span></div>`+
        `<div class="sub">${idleBays.length} 个空闲位置${idleBays.length?`（${idleBays.map(b=>b+1).join('、')} 号）`:''} · 下一次 ${rerollPlan?.nextCost??20*(rerollCount+2)} 碎片 · ${rrText}${rrGain}</div>`+
        `<div class="sub" style="color:#aebbd1">${jointText}</div>`+
        `<div class="sub" style="color:#aebbd1">主题由游戏随机抽取，当前存档不能预读下一次结果；这里比较的是候选池的期望收益，不是保证值。</div>`+
        `<div class="sub">一次刷新会同时更换全部空闲位置，空位数量不改变单次价格。费用按游戏日重置，当前冬令时为北京时间 07:00。这里按候选池的期望收益计算，不能提前确定具体地图。实际消耗请在游戏原生页面确认，刷新后重新同步并生成一键派遣。</div></div>`;
   }else{
     r+=`<div data-ug-reroll-summary class="sub" style="margin:7px 0;padding:7px 9px;border:1px solid #8aa8ff25;border-radius:9px">当前客户端版本未核实，暂不建议消耗碎片。先同步游戏页面，再按实际候选池计算。</div>`;
   }
   if(missingData)r+='<p class="sub">部分主题缺少对战数据，暂不预测后续路线。</p>';
   if(fc.note==='unknown-client')r+='<p data-ug-theme-state745="unknown">客户端版本尚未核实，只列已知地图。</p>';
   else if(!missingData&&fc.future.length){
     const groups=new Map();
     for(const f of fc.future){
       const key=f.pool.join('|');
       if(!groups.has(key))groups.set(key,[]);
       groups.get(key).push(f);
     }
     r+='<div class="ugq" data-ug-theme-state745="'+(fc.note==='server'?'server':'random')+'"><div class="ugq-h">下次会抽到哪张地图</div>'+
       '<p class="sub">每行单独看，假设其他槽不变。地图随机抽，派出后按新地图更新。'+
       (fc.note==='server'?'服务器决定战斗和掉落，这里只算地图。':'')+'</p>';
     for(const group of groups.values()){
       const {pool,prob}=group[0],rate=Number((prob*100).toFixed(2));
       r+='<div data-ug-theme-pool745 style="margin:6px 0;padding:8px;border-radius:8px;background:#879dc114;line-height:1.65;overflow-wrap:anywhere">';
       for(const f of group){
         const when=f.waiting?'先领回 '+(f.bay+1)+' 号位，再':'';
         const label=f.after?(when||'若先')+'派'+(f.waiting?'':' '+(f.bay+1)+' 号位')+'「'+esc(BIOME[f.after]||f.after)+'」后抽下一张':
           (when||((f.bay+1)+' 号位 · '))+(f.reroll?'重抽重复地图':'抽当前地图（尚未揭晓）');
         r+='<div data-ug-theme745="'+f.bay+'">'+label+'</div>';
       }
       r+='<div><b>每张 1/'+pool.length+'（'+rate+'%）</b> · '+pool.map(b=>esc(BIOME[b]||b)).join('、')+'</div></div>';
     }
     r+='</div>';
   }
   if(!(fc.known||[]).length){
     r+=`<p class="sub">暂无在途与已抽主题，先按 ${C.ugBiomes().length} 区分别展示：</p>`;
     const others=C.ugBiomes();
     r+=`<div class="remgrid">${others.map(b=>card(b,'<span class="pill guess">待抽</span>')).join('')}</div>`;
   }else{
     const nowL=fc.known.filter(x=>x.kind==='now');
     const nxL=fc.known.filter(x=>x.kind==='next');
     r+=`<div class="ugq"><div class="ugq-h">📦 已确定 ${fc.known.length} 张（在途 ${nowL.length}${nxL.length?' · 下一张 '+nxL.length:''}）</div>`;
     // 按当日规划展示。
     const order=dayP?.route?[]:[...new Set(fc.known.map(x=>x.theme))].map(b=>{const t=teamOf(b);return {b,floor:t?+t.floor:0}}).sort((a,b)=>b.floor-a.floor);
     if(order.length&&!dayP?.route){r+=`<p>✅ <b>建议优先顺序</b>：${order.map((o,i)=>`${i+1}. ${UG_ICON[o.b]||''}${BIOME[o.b]||o.b}${o.floor?`（约 ${o.floor.toFixed(0)} 层）`:''}`).join(' → ')}</p>`}
     r+=`<div class="remgrid">`;
     for(const x of nowL){r+=card(x.theme,`<span class="pill ok">正在跑 · 第 ${x.bay+1} 队</span>`,teamOf(x.theme,x.bay))}
     for(const x of nxL){r+=card(x.theme,`<span class="pill next">${x.waiting?'下一张已定':'当前已知'} · ${x.bay+1} 号位</span>`,teamOf(x.theme,x.bay))}
     r+=`</div></div>`;
     // A candidate may belong to all four branches. Build its team card once.
     if(!missingData&&fc.future.length){
       const options=new Map();
       for(const f of fc.future){
         const ft=dayP?.future?.find(x=>x.step===f.step&&x.bay===f.bay&&x.after===f.after);
         for(const b of f.pool){
           if(options.has(b))continue;
           const z=ft?.teams?.[b],t=z?{team:z.team.map(monBy),floor:z.floor,train:z.train}:teamOf(b,null);
           options.set(b,{b,t,floor:t?+t.floor:0});
         }
       }
       const ranked=[...options.values()].sort((a,b)=>b.floor-a.floor);
       r+='<details class="ugq"><summary style="cursor:pointer;line-height:40px">候选地图配队参考 · '+ranked.length+' 张</summary>'+
         '<p class="sub">同一张地图只列一次。各槽先派的情况互斥，队员可能重复，抽到后按实际可用队伍重算。</p><div class="remgrid">';
       for(const o of ranked)r+=card(o.b,'<span class="pill guess">待抽</span>',o.t);
       r+='</div></details>';
     }
     // 其它未出现的区
     const rest=C.ugBiomes().filter(b=>!knownThemes.includes(b)&&!(fc.future||[]).some(f=>(f.pool||[]).includes(b)));
     if(!missingData&&fc.note!=='unknown-client'&&rest.length){r+=`<h4>其它主题（这一轮还没排到）</h4><p class="sub">换图后可能进入候选。队伍是单独算的，仅供参考。</p><div class="remgrid">${rest.map(b=>card(b,'<span class="pill">未排到</span>')).join('')}</div>`}
   }
   h+=hDay+r+`</section>`}
  const plans=h;h=ugHeader;
  // 顶部结论：你现在的地下队伍
  if(slots.length){h+=`<section class="card hero-card"><h3>⛏️ 你现在的地下队伍</h3>`+slots.map(tt=>{const r=!tt.trip&&!tt.recalled&&tt.mons.length?currentJobResult({k:'cur',theme:tt.theme,uids:tt.uids,...(tt.from&&tt.from>1?{start:+tt.from}:{})}):null;const d=r?r.d:null;
      const fromF=tt.from||1,cf=d!=null?Math.round(d):null,koF=cf!=null?Math.min(1000,cf+1):null,passedF=cf!=null?Math.max(0,cf-fromF+1):null;
      const lo=tt.loot;let lootHtml='';
      if(lo&&Array.isArray(lo.geodes)){const rows=lo.geodes.map((n,i)=>n?`<div class="geo-row t${i}"><span class="geo-glow t${i}"></span><b>${GEODES_ZH[i]}</b><span>×${n}</span></div>`:'').filter(Boolean).join('');
        lootHtml=`<div class="ug-loot"><div class="ug-loot-h">🎁 这一趟奖励（整趟，不会中途召回）</div>${rows||'<p class="sub">这一趟没有晶洞</p>'}<div class="ug-shards">💎 碎片 <b>${lo.shards||0}</b></div><p class="sub">金币、道具不算。已有同种石板会在领取时变成同档晶洞，已算进上表。</p></div>`}
      else lootHtml=`<p class="sub">派出队伍后，奖励会随存档更新。</p>`;
      const predTxt=tt.recalled?'已提前召回，不显示原定终点':tt.trip?
        `从第 ${fromF} 层出发，按本趟记录${tt.end>Date.now()?'预计':''}${tt.trip.complete?'打通 <b>1000</b> 层':'在第 <b>'+tt.trip.reach+'</b> 层倒下'}（通过 ${tt.trip.passed} 层）`:
        cf==null?'暂无可用预测':r.range?'模拟中间 80% 到达 <b>'+r.range.join('–')+'</b> 层'+PCP.ugPeak308(r):(cf>=1000?`从第 ${fromF} 层出发，模拟平均打通 <b>1000</b> 层（通过 ${passedF} 层）`:`从第 ${fromF} 层出发，模拟平均第 <b>${koF}</b> 层倒下（通过至第 ${cf} 层，共通过 ${passedF} 层）`);
      return `<div class="cur-ug"><div class="cur-h">${ugTripStatus(tt)}${UG_ICON[tt.theme]||''} <b>${BIOME[tt.theme]||tt.theme||'?'}</b>　${predTxt}</div>${team6(tt.mons,{slots:3})}${lootHtml}</div>`}).join('')+`</section>`}
  else if(ugDemand89&&roster.runs)h+=`<section class="card hero-card"><h3>⛏️ 你现在没有派出去的地下队伍</h3><p>下方会列出本轮建议和培养顺序。</p></section>`;
  // 今天的派出计划
  h+=plans+resourceCard();
  if(ugDemand89&&roster.runs)for(const b of C.ugBiomes()){const R=ugCache[b].r100,B=D.ug.biomes[b];
    const typ=B.types.map(t=>TYPEZ[String(t).toLowerCase()]||t).join('/');
    const mine=slots.find(t=>t.theme===b);const mineResult=mine&&mine.mons.length?currentJobResult({k:'cur',theme:b,uids:mine.uids,...(mine.from&&mine.from>1?{start:+mine.from}:{})}):null;const mineD=mineResult?mineResult.d:null;
    // 全天计划已经把一些宝可梦派给别的区（一天一只只能去一次），单独看这区时不能再用它们
    const dayP=day&&day.res&&day.res.plan?day.res:null;
    if(dayP?.route){
      // The route above is definitive. Keep only training details for this batch.
      if(dayP.plan.some(x=>x.b===b)&&dayP.train?.[b])h+='<details class="card"><summary>'+esc(BIOME[b]||b)+' · 本轮培养建议</summary>'+trainLine(b,dayP)+'</details>';
      continue;
    }
    if(dayP&&dayP.zoneExcl&&dayP.zoneExcl[b]){const ex=dayP.zoneExcl[b];const et=ex.team.map(monBy).filter(Boolean);
      const exKo=Math.min(1000,Math.round(ex.floor)+1);
      const forecast=ex.range?`${ex.start||1} 层起 · 约 ${ex.range.join('–')} 层（80%）`:`预计到第 <b>${exKo}</b> 层`;
      const other=[...new Set(dayP.plan.filter(p=>p.b!==b).flatMap(p=>p.team.map(String)))];
      const clash=R&&R.team.some(m=>other.includes(String(m.u)));
      {const inPlan=dayP.plan.find(p=>p.b===b);
        h+=`<details class="card" ${todayKeys.has(b)||mine?'open':''}><summary>${UG_ICON[b]||''} <b>${BIOME[b]}（${typ}）</b>${todayKeys.has(b)?' <span class="pill ok">今天可选</span>':''} → 不算派去别的区的，${forecast}</summary>`;
        h+=`<div class="hero-mini"><div class="hm-t">🏆 ${inPlan?'全天计划里这一区派这三只':'这区最好的队伍（不算全天计划里已经派给别的区的宝可梦）'}：${forecast}</div>${team6(et,{slots:3})}</div>`;
        h+=trainLine(b,day.res)+`<p class="sub">每只宝可梦一天只能去一次，各区一起排，这一队不会和别的区重复，能让它更深的换人已经全部换好了。</p>`;
        h+=`</details>`;continue}}
    if(todayKeys.has(b)&&!dayP){h+=`<details class="card"><summary>${UG_ICON[b]||''} <b>${BIOME[b]}（${typ}）</b> <span class="pill ok">今天可选</span> → 等全天计划算好再显示</summary><p class="sub">每只宝可梦一天只能去一次，所以这一区的队伍要等「今天地下全天计划」算好，按全天来分，避免和别的区重复。</p></details>`;continue}
    const rKo=R?Math.min(1000,Math.round(R.floor)+1):0;
    h+=`<details class="card" ${todayKeys.has(b)||mine?'open':''}><summary>${UG_ICON[b]||''} <b>${BIOME[b]}（${typ}）</b>${todayKeys.has(b)?' <span class="pill ok">今天可选</span>':(todayKeys.size?' <span class="pill">今天不开，单独算</span>':'')} ${R?`→ 最好队伍预计第 <b>${rKo}</b> 层倒下（通关至第 ${R.floor.toFixed(0)} 层）`:''}</summary>`;
    if(R){
      // 比较基准：这一区你现在派的队伍；没有就用最好队伍本身
      const baseTeam=mine?mine.mons:R.team;const base=mine?mineD:R.floor;
      const gain=R.floor-base;
      if(mine&&mineD==null){h+=`<p class="sub">当前地下队伍对比正在后台计算。</p>`}
      else if(!mine||gain>0.5){h+=`<div class="hero-mini"><div class="hm-t">🏆 ${mine?'比你现在这一区的队伍更好的':'用你的宝可梦能排的最好队伍'}${mine?`：<b>比你现在多打 +${gain.toFixed(0)} 层</b>`:`：预计第 <b>${rKo}</b> 层倒下（通关至第 ${R.floor.toFixed(0)} 层）`}</div>${team6(R.team,{slots:3})}</div>`}
      else h+=`<div class="hero-mini ok"><div class="hm-t">✅ 你现在这一区的队伍已经是最好的，不用动</div></div>`;
      // 这里只有全天计划还没算好时才会显示：先给单独算的队伍，换人建议不再列（全天计划算好后会直接换好）
      h+=`<p class="sub">⏳ 各区一起排的结果还在算，算好后这里会换成不和别的区重复的那一队。</p>`;
    }
    h+=`<details class="why"><summary>看详情</summary><p class="sub">层数按游戏真实战斗引擎逐回合模拟你存档里宝可梦的真实等级、阶数、异色、口味糖与禁用招式。规则：100 层起对手满级，每 50 层多 1 阶（最高 5 阶），350 层后每层再 +1% 能力；每 10 层守护者固定取高一档等阶且能力 ×2（战前有营地，战后无额外营地）；250～400 层逐层增加额外野生战；异常状态跨战保留至营地恢复。倒下层号 = 最高通过层 + 1，通过层数 = 最高通过层 - 起点 + 1。</p></details>`;
    h+='</details>'}
  if(ugDemand89)h+='<details data-fold="theory84" class="card"><summary>地下毕业配队 · '+C.ugBiomes().length+' 个主题，点开看各区能打到哪层</summary><div data-ug-compare301></div></details>';
  return tabs+h}
// 队伍下面最多一行培养建议：和队伍、层数出自同一次计算（今天地下全天计划），只在练他自己的宝可梦真的能多打时才写
function trainLine(b,res){const d=res||((cacheGet('ugday')||{}).res);return trainOne(d&&d.train&&d.train[b])}
function trainOne(t){if(!t||!(t.d>0.5))return '';const m=monBy(t.u);
  return `<p class="train1">${ICON[t.kind]||'⬆️'} ${m?sprImg(m.i,m.s,'ti'):''}${esc(t.txt)}，这一区还能多打约 <b>${Math.round(t.d)}</b> 层</p>`}

// ================= 理论最强队 =================
// 「理论最强队」：图鉴里每只能拿到的宝可梦都按满级、5 阶、异色、口味糖喂满来排（和存档无关，后台每个版本只算一次）；
// 「要到这一步，先练什么」：拿理论队和他存档里真有的比，只读存档，按每一步能带来的提升排。
// 传说超级团体战周二开放，按服务端发布的组别列出当期首领。
const FOSSIL_IDS=[138,140,142,345,347,408,410,564,566,696,698];
const MEGA_RAID_L=PCP.megaIds417;
let THEO_IDS=null,THEO_OK=null;const theoOk=()=>THEO_OK||(THEO_OK=new Set(theoIds()));
function theoIds(){if(THEO_IDS)return THEO_IDS;const sp=D.species.sp;const ok=new Set();const G=D.guides||{};
  for(const id of Object.keys(sp))if(bestWild(id))ok.add(+id);
  for(const id of Object.keys(G.legends||{}))ok.add(+id);for(const id of Object.keys(ROAM))ok.add(+id);
  for(const s of (D.mega&&D.mega.stones)||[]){if(s.mega)ok.add(+s.mega)}
  const dr=G.dailyRaids;if(dr)for(const d of Object.values(dr.days||{}))for(const v of Object.values(d||{}))ok.add(+v);
  for(const b of G.megaRaids||[])if(b&&b.foe)ok.add(+b.foe);for(const x of MEGA_RAID_L)ok.add(x);
  for(const x of FOSSIL_IDS)ok.add(x); // 游戏源码 UNDERGROUND.FOSSILS：地下通道挖出来的化石（复活成第一阶段）
  const F=(D.evo&&D.evo.from)||{};let ch=true;while(ch){ch=false;for(const [id,arr] of Object.entries(F)){if(!ok.has(+id)&&(arr||[]).some(r=>ok.has(+r.from))){ok.add(+id);ch=true}
    if(ok.has(+id))for(const r of arr||[])if(!ok.has(+r.from)){ok.add(+r.from);ch=true}}} // 往前一阶：培育屋生蛋孵出来的是第一阶段
  for(const [id,b] of D.species.forms||[])if(ok.has(+b))ok.add(+id);
  THEO_IDS=[...ok].filter(i=>sp[i]).sort((a,b)=>a-b);return THEO_IDS}
// 去哪儿拿：地区 + 这个地区第几章 + 徽章名（不写道路号）
function whereShort(id){const w=bestWild(id);if(w)return place(w[0]);const sp=D.species.sp;
  const sx=specialSource(id);if(sx)return sx.replace(/[。.].*$/,'');
  const F=(D.evo&&D.evo.from)||{};let cur=+id,guard=0;while(F[cur]&&guard++<4){cur=+F[cur][0].from;const w2=bestWild(cur);if(w2)return `先在 ${place(w2[0])} 捉 ${nm(cur)}，再进化`}
  const fb=(D.species.forms||[]).find(f=>+f[0]===+id);if(fb){const w3=bestWild(fb[1]);return `${nm(fb[1])}变换形态${w3?'（'+place(w3[0])+' 能捉）':''}`}
  return '图鉴页里看怎么拿'}
const sameSp=(a,b)=>{const sp=D.species.sp;return +a===+b};
let ownedLookup;
function ownBest0(i){
  if(ownedLookup?.mons!==SNAP.mons||ownedLookup?.sh!==SH){
    const bySpecies=new Map();
    for(const m of SNAP.mons){
      if(!PCP.trainingOwn874(m))continue;
      if(!bySpecies.has(m.i))bySpecies.set(m.i,[]);
      bySpecies.get(m.i).push(m);
    }
    ownedLookup={mons:SNAP.mons,sh:SH,bySpecies,best:new Map()};
  }
  const id=+i,{bySpecies,best}=ownedLookup;
  if(!best.has(id)){
    let pick=null,score=-1;
    for(const m of bySpecies.get(id)||[]){
      const v=C.statMult(m,SH);
      if(v>score){score=v;pick=m}
    }
    best.set(id,pick);
  }
  return best.get(id);
}
// 超级进化：超级石的资料（在哪拿、有没有这块石头）
const megaOf=i=>((D.mega&&D.mega.stones)||[]).find(s=>+s.mega===+i)||null;
function formPanel103(st){
  return [false,true].map(sh=>{
    const show=id=>{const m=PCP.form103(SNAP,id,sh);
      return !m?'未持有':m.r+'阶 '+m.l+'级'+(m.w!=='box'?'（占用）':'')};
    const n=PCP.stone103(SNAP,st,sh);
    return '<div class="mrow">'+(sh?'✨ 异色':'普通')+' · 原形 '+show(st.base)+' · Mega '+show(st.mega)+' · 可用石 '+(n??'待同步')+'</div>';
  }).join('')+'<small>进化会消耗同色石并改变原个体。要保留原形或另一分支，需另备个体。</small>';
}
// 游戏源码：超级进化后的宝可梦在存档里是单独一只（id 就是超级进化的编号，自己的阶数和异色），
// 所以「有没有超级X」只看存档里那一只，不能拿原本那只的等级、阶数、异色来顶（0.2.8 的错就在这里）
function ownBest(i){return ownBest0(i)}
const THEO_MAX=()=>({taste:1+C.tasteGain(25)});
function theoMon(i){return {u:'T'+i,i:+i,l:100,r:5,s:true,_o:THEO_MAX(),theo:1}}
let THEO_SH=null;const theoSH=()=>THEO_SH||(THEO_SH=C.shinyCtx({dexShiny:Object.keys(D.species.sp).map(Number)}));
function theoCards(ids,slots){const arr=ids.map(i=>{const o=ownBest(i);const note=o?`你有：${o.l} 级 · ${o.r} 阶${o.s?' · 异色':''}`:'你还没有';
  return `<span class="slot ok theo tap${o?'':' dim'}${(o?.s||trainingOpen874(i))?'':' closed'}" ${jumpOf(i,o?'own':'catch')}>${sprImg(i,!!(o&&o.s))}<span class="sn">${esc(nm(i))}</span><small>理论：满级 · 5 阶 · 异色 · 糖满</small><small class="why">${(o?.s||trainingOpen874(i))?note:'游戏里还没开放'}</small></span>`});
  while(arr.length<slots)arr.push('<span class="slot empty"></span>');return `<div class="gteam six">${arr.join('')}</div>`}
let JCTX='';
function jumpOf(i,kind,stone){const G=D.guides||{};const base=(D.species.sp[i]||{}).b||i;
  if(kind==='mega'||((kind==='catch'||kind==='shiny')&&megaOf(i)&&!MEGA_RAID_L.includes(+i))){const st=megaOf(i);return `data-jump="mega" data-focus="${esc(st?st.zh:nm(i))}"`}
  if(kind==='rank'||kind==='level'||kind==='taste'||kind==='own')return `data-jump="lv" data-focus="${esc(nm(i))}"${JCTX?` data-goal="${esc(JCTX)}"`:''}`;
  if(G.legends&&(G.legends[i]||G.legends[base]))return `data-jump="bosses" data-bo="${G.legends[i]?i:base}"`;
  if(MEGA_RAID_L.includes(+i))return `data-jump="raids" data-focus="${esc(nm(i))}"`;
  return `data-jump="dex" data-focus="${esc(nm(i))}"`}
function stepLi(st,unit,member=ownBest){return `<li class="tap ${st.own?'':'dim'}" ${jumpOf(st.i,st.kind)}><span class="u-ic">${st.icon}</span>${sprImg(st.i,st.kind==='shiny'||(st.kind==='mega'&&st.icon==='\u2728')?true:!!(st.own&&member(st.i)&&member(st.i).s))}<span class="u-t">${esc(st.txt)}</span><span class="u-g">${unit(st.d)}</span></li>`}
// 一步一步的候选（四种：去捉、升到 5 阶、换异色、喂满口味糖）；cur 是他现在拿得出来的那一版
function theoStepOpts(ids,withTaste,member=ownBest){
  const out=[],reserved=new Set(ids.map(member).filter(Boolean).map(m=>String(m.u)));
  for(const i of ids){const o=member(i);
  if(!o){const st=megaOf(i);if(st&&!MEGA_RAID_L.includes(+i)){
      const candidates=[false,true].map(sh=>({sh,base:PCP.form103(SNAP,st.base,sh,reserved),n:PCP.stone103(SNAP,st,sh)}));
      const cost=x=>Number(!x.n)+Number(!x.base)*2+Number(x.base&&x.base.w!=='box'||false)*4;
      const {sh,base,n}=candidates.sort((a,b)=>cost(a)-cost(b))[0];
      const color=sh?'异色':'普通';
      const need=[!base?'获取'+color+nm(st.base):base.w!=='box'?'等原形归队':'',!n?(n==null?'核对':'获取')+color+st.zh:''].filter(Boolean);
      if(base&&n)reserved.add(String(base.u));
      if(!base&&PCP.form103(SNAP,st.base,sh))need[0]='另备一只'+color+nm(st.base);
      out.push({kind:'mega',i,own:need.length?0:1,icon:'💎',stone:st.k,
        txt:[...need,'消耗一颗同色石将'+color+nm(st.base)+'进化为'+nm(i)].join('，'),
        mk:()=>base?{...base,i:+i}:{u:'C'+i,i:+i,l:100,r:0,s:sh}});continue}
    if(MEGA_RAID_L.includes(+i)){out.push({kind:'catch',i,own:0,icon:'🎯',legend:1,txt:`等传说超级团体战开放 ${nm(i)} 时去打，捕获阶段每胜一球，${megaOdds640(i)}`,mk:()=>({u:'C'+i,i:+i,l:100,r:0,s:false})});continue}
    out.push({kind:'catch',i,own:0,icon:'🎯',txt:`去捉 ${nm(i)}（${whereShort(i)}），练到 100 级`,mk:()=>({u:'C'+i,i:+i,l:100,r:0,s:false})});continue}
  if(o.r<5)out.push({kind:'rank',lv:1,i,own:1,icon:'💎',txt:`把 ${nm(i)} 升到 5 阶（现在 ${o.r} 阶${o.l<100?'、'+o.l+' 级':''}）`,mk:()=>({...o,_o:{...(o._o||{}),rank:5,level:100}})});
  else if(o.l<100)out.push({kind:'level',i,own:1,icon:'📈',txt:`把 ${nm(i)} 练到 100 级`,mk:()=>({...o,_o:{...(o._o||{}),level:100}})});
  if(!o.s){const st=megaOf(i);out.push({kind:st?'mega':'shiny',i,own:1,icon:'✨',txt:st?`换成异色的 ${nm(i)}（要异色的 ${nm(st.base)} 加异色的「${st.zh}」）`:`换成 ${nm(i)} 的异色（${whereShort(i)}）`,mk:()=>PCP.form103(SNAP,i,true)||{u:"S"+i,i:+i,l:100,r:0,s:true}})}
  if(withTaste){const t=C.tasteOf(o);if(t&&t.left>0&&t.ratio>1.002)out.push({kind:'taste',i,own:1,icon:'🍬',txt:`给 ${nm(i)} 喂满口味糖（${C.tasteTxt(o,t)}）`,mk:()=>({...o,_o:{...(o._o||{}),taste:t.ratio}})})}}
  return out}
// 首领
const THEOQ=new Map();
function theoBossPlan(b){const tag='theo|boss|'+b.bid+'|'+b.size+(b.isLeg&&b.tier&&b.tier.elite?'|e':'');const hit=cacheGet(tag);
  if(hit&&hit.res&&hit.res.ids)return {...hit.res,done:1,tag};
  if(hit&&hit.res&&hit.res.none)return null;
  if(THEOQ.has(tag))return THEOQ.get(tag);let q=null;
  try{const SHT=theoSH();const sc=m=>C.bossPower(b.bid,[m],SHT);const seen={};const pool=C.theoBossIds(b.bid,theoIds()).map(theoMon).map(m=>({m,v:sc(m)})).sort((x,y)=>y.v-x.v).filter(x=>{const sp=D.species.sp[x.m.i]||{};if(!sp.L)return true;const f=sp.b||x.m.i;if(seen[f])return false;seen[f]=1;return true}).slice(0,40).map(x=>x.m);
    const g=C.bossTeam(b.bid,pool,SHT,b.size,[],b.rule||{});if(g&&g.team.length){const t=g.team.map(x=>x.m||x);const w=C.bossWin(b.bid,t,SHT,400);q={ids:t.map(m=>m.i),win:w.win,dealt:w.dealt,quick:1,tag}}}catch(e){q=null}
  THEOQ.set(tag,q);return q}
// 一套方案现在能不能用：还没开放 / 现在就能用 / 要去捉或练（说是谁）
// Use the same acquisition check as the full-training table. A raid drop
// or a plate form need not exist in the old list of wild encounters.
function trainingOpen874(i){
  if((SNAP?.client640||SNAP?.under?.rules640)&&D.whole403?.mons&&globalThis.PCGraduate?.open408)
    return PCGraduate.open408({i:+i,s:1},D.whole403,false,{client640:true});
  return theoOk().has(+i);
}
function targetMember874(i){
  const index=PCP.trainingIndex874(SNAP);
  return index.get(i+':1')?.m||index.get(i+':0')?.m||null;
}
// Never reuse another account's trials or retain previous save generations.
// section600 scopes this map by account, battle inputs, data and day.
function theoryCache874(){
  return section600('theory874',[SNAP._calcSig||SNAP,SH,C.compat],()=>new Map());
}
function feas(ids,member){
  const closed=ids.filter(i=>!member(i)?.s&&!trainingOpen874(i));
  if(closed.length)return {k:3,txt:'仅作参考，当前不可得的有 '+closed.map(nm).join('、')};
  const miss=ids.filter(i=>!member(i));
  if(miss.length)return {k:2,txt:'还缺 '+miss.map(nm).join('、')};
  const team=ids.map(member),plain=team.filter(m=>!m.s),weak=team.filter(m=>m.s&&(m.r<5||m.l<100||m.pickType735||!PCP.trainingFull874(m)));
  const note=['已持有这几种'];
  if(plain.length)note.push('普通替位 '+plain.map(m=>nm(m.i)).join('、'));
  if(weak.length)note.push('待练 '+weak.map(m=>nm(m.i)).join('、'));
  return {k:1,txt:note.join(' · ')};
}
function altList(alts,res,kind,id){
  if(!alts||alts.length<2)return '';
  const member=kind==='ug'?targetMember874:ownBest;
  const rows=alts.map((a,n)=>({a,n,f:feas(a.ids,member)})).sort((x,y)=>(x.f.k===3)-(y.f.k===3)||x.n-y.n);
  return `<details class="why top10"${kind==='boss'?' data-fold="boss-alternatives"':''} data-alt874="${kind}" data-match874="${esc(id)}"><summary>📋 前 10 套方案（点开看）</summary><ol class="t10">${rows.map(({a,f})=>`<li class="${f.k===3?'dim':''}"><div class="t10-m">${a.ids.map(i=>`<span class="t10-s tap" ${jumpOf(i,member(i)?'own':'catch')}>${sprImg(i,!!(member(i)&&member(i).s))}<small>${esc(nm(i))}</small></span>`).join('')}</div><div class="t10-r"><b>全闪光毕业队 · ${res(a)}</b> · <span class="fz f${f.k}">${esc(f.txt)}</span>${f.k===1?`<small data-team874="${esc(a.ids.join(','))}"></small>`:''}</div></li>`).join('')}</ol></details>`}
// Scope and account are already isolated by theoryCache874. Zone boss fights
// are slot-order invariant unless multiple Arceus forms compete for bossFace736.
function altKey874(kind,id,ids){
  const parts=kind==='boss'?String(ids).split(',').map(Number):null;
  const list=parts&&C.isZoneBoss671(+id)&&parts.filter(PCP.isGod736).length<=1?parts.slice().sort((a,b)=>a-b).join(','):ids;
  const mode=kind==='boss'?C.zoneInfo(+id):null;
  return kind+'|'+id+(mode?'|'+mode.tier+':'+(mode.chroma?1:0):'')+'|'+list;
}
function bossTrialText874(result){
  if(!result||result.invalid)return result?.reason==='missing-combat-data'?'对战资料不全，暂时无法试算':result?.reason||'这队暂不可用';
  return '你现在这几只，胜率 '+pcW(result.win);
}
// On expansion only run comparisons without a matching training result.
function fillAlternatives874(d){
  const kind=d.dataset.alt874;
  if(!kind||!d.open||!SNAP)return;
  const id=d.dataset.match874,ug=kind==='ug',cache=theoryCache874();
  for(const cell of d.querySelectorAll('[data-team874]')){
    const k=altKey874(kind,id,cell.dataset.team874);
    if(!cache.has(k)){
      const team=cell.dataset.team874.split(',').map(Number).map(ug?targetMember874:ownBest);
      if(!team.every(Boolean)){cell.textContent='';continue}
      const result=ug?'你现在这几只，平均第 '+C.ugDepth(id,team,SH,1,80,5).toFixed(1)+' 层':bossTrialText874(C.bossWin(+id,team,SH,600));
      cache.set(k,result);
    }
    if(cell.textContent!==cache.get(k))cell.textContent=cache.get(k);
  }
}
pcpAppBus588.on(document,'toggle',e=>{
  if(e.target?.dataset?.alt874&&e.target.isConnected)fillAlternatives874(e.target);
},true);
function trainingTrial100(id,team){
  const actor=m=>[m.i,m.u,m.l,m.r,m.s,m.taste,m.b,m._o,m.s?SH.bonus(m):0,m.godAway736,m.god736,m.statMult,m.link89];
  const faces=team.some(m=>PCP.isGod736(m.i))?[PCP.godStamp422(SH.god736)||0,SH.god736?.faces?.map(actor)]:null;
  const key=memo94.key('theory103',[id,C.zoneInfo(id),C.bossModel677(SNAP),C.battleStamp736(SNAP,id),
    SH.night,SH.weather?.[id],team.map(actor),faces]);
  const hit=memo94.get(key);if(hit)return hit;
  const result=C.bossWin(id,team,SH,1000);
  if(result.trial?.n===1000&&!result.invalid)memo94.put(key,{win:result.win,dealt:result.dealt});
  return result;
}
function theoBossSteps(b,T){const curT=T.ids.map(ownBest).filter(Boolean);const base=curT.length?trainingTrial100(b.bid,curT):{win:0,dealt:0};const st=[];
  if(!base.invalid&&base.win<0.9995)for(const o of theoStepOpts(T.ids,true)){const nt=T.ids.map(i=>o.i===i?o.mk():ownBest(i)).filter(Boolean);const r=trainingTrial100(b.bid,nt);
    if(r.invalid)continue;
    const dw=r.win-base.win,dd=r.dealt-base.dealt;if(dw>=0.005||(base.win<0.02&&r.win<0.02&&dd>=0.02))st.push({...o,d:dw>=0.005?{w:dw}:{dd}})}
  st.sort((x,y)=>((y.d.w||0)-(x.d.w||0))||((y.d.dd||0)-(x.d.dd||0)));return {base,st}}
function theoBossSection(b){if(!b||!b.size||b.size>6)return '';const T=theoBossPlan(b);
  if(T&&T.quick&&window.PCP_CACHE&&PCP_CACHE.prioritize)try{PCP_CACHE.prioritize(T.tag)}catch(e){report588('theory.priority',e)}
  let h=`<section class="theo-sec"><h4>🌟 理论最强队</h4>`;
  if(!T)return h+`<p class="sub">这只首领还没有能用的数据。</p></section>`;
  h+=`<p class="sub">假设图鉴里能拿到的每只都练满（100 级、5 阶、异色、口味糖喂满），${ruleTxt(b.rule)}。${T.quick?'⏳ 先按最快的办法排了一队，还在找更好的。':''}</p>`;
  JCTX='boss:'+b.bid;const wr=x=>'胜率 '+pcW(x.win);
  h+=theoCards(T.ids,6)+`<p class="theo-res">${wr(T)}${T.win<1?`（平均打掉首领 ${(T.dealt*100).toFixed(0)}% 的血）`:''}</p>`;
  const OKT=(T.ok&&T.ok.ids.join()!==T.ids.join())?T.ok:null;
  if(OKT)h+=`<div class="okbest"><div class="p2-h">⭐ 能拿到的最强队：${wr(OKT)}</div>${theoCards(OKT.ids,6)}</div>`;
  h+=altList(T.alts,wr,'boss',b.bid);
  const TT=OKT?{...T,ids:OKT.ids}:T;
  // 先练什么：拿他现在拿得出来的那一版理论队来比
  const mk='steps|'+T.tag+'|'+TT.ids.join(','),cache=theoryCache874();
  if(!cache.has(mk))cache.set(mk,theoBossSteps(b,TT));
  const {base,st}=cache.get(mk);
  // A complete matching row already has the 1,000-battle training result.
  // Never project a partial party's win rate onto a six-member alternative.
  const full=TT.ids.every(ownBest),current=bossTrialText874(base);
  if(T.alts?.length>1&&full)cache.set(altKey874('boss',b.bid,TT.ids.join(',')),current);
  h+=`<h4>要到这一步，先练什么</h4>`;
  if(base.invalid)return h+'<p class="sub">'+esc(current)+'</p></section>';
  if(base.win>=0.9995){return h+`<p class="sub">✅ ${esc(current)}。不用为它专门去练。</p></section>`}
  const unit=d=>d.w!=null?`胜率 <b>+${(d.w*100).toFixed(1)}%</b>`:`多打掉 <b>${(d.dd*100).toFixed(0)}%</b> 的血`;
  h+=st.length?`<p class="sub">${esc(current)}。按每一步能多赢多少排（亮的是你已经有的，灰的是还没有的）：</p><ol class="up ups theo-steps">${st.slice(0,6).map(x=>stepLi(x,unit)).join('')}</ol>`:`<p class="sub">${full?esc(current)+'。':''}单做哪一步都不会让这队明显更好，要几步一起做。</p>`;
  return h+`</section>`}
// 地下：各区一起排，同一只不会出现在两个区
const THEO_OPEN=new Set();
function theoUgPlan(){
  if(SNAP?.client640||SNAP?.under?.rules640){
    const study=ugSource301();
    return study&&{zone:study.zone,alts:study.eg.ugAlts,study,done:1};
  }
  const themes=C.ugBiomes(),hit=cacheGet('theo|ug');
  if(themes.every(b=>hit?.res?.zone?.[b]))return {...hit.res,done:1};
  if(THEOQ.has('ug'))return THEOQ.get('ug');let q=null;
  try{const SHT=theoSH();
    // ugPool synthesizes matchups for new themes using the same shortlist.
    const candidates=themes.map(b=>D.ug.biomes[b].cand).filter(c=>c&&Object.keys(c).length);
    const mons=theoIds().filter(i=>candidates.length?candidates.some(c=>c[i]):D.bloc?.sp?.[i]).map(theoMon);const used=new Set();const zone={};
    const fam=m=>{const x=D.species.sp[m.i]||{};return x.L?'L'+(x.b||m.i):'S'+m.i};
    for(const b of themes){
      const available=mons.filter(m=>!used.has(fam(m))),t=[];
      const legal=p=>!t.some(x=>fam(x)===fam(p))&&C.canAdd(t,p,C.BOSSRULE.ug);
      for(const p of C.ugPool(b,available,SHT,12)){
        if(legal(p))t.push(p);
        if(t.length===3)break;
      }
      // A Mega-heavy shortlist can leave slots empty. Rank only legal replacements.
      while(t.length<3){
        const next=C.ugPool(b,available.filter(legal),SHT,1)[0];
        if(!next)break;
        t.push(next);
      }
      if(t.length===3){t.forEach(m=>used.add(fam(m)));zone[b]={ids:t.map(m=>m.i),floor:C.ugDepth(b,t,SHT,1,60,5)}}}
    q={zone,quick:1}}catch(e){q=null}
  THEOQ.set('ug',q);return q}
function theoUgSteps(b,ids){
  const key='ugSteps|'+b+'|'+ids.join(','),cache=theoryCache874();
  if(cache.has(key))return cache.get(key);
  const member=targetMember874,team=ids.map(member).filter(Boolean);
  const dep=t=>t.length?C.ugDepth(b,t,SH,1,120,5):0;
  const base=dep(team),st=[];
  if(team.length)for(const o of theoStepOpts(ids,false,member)){
    const nt=ids.map(i=>o.i===i?o.mk():member(i)).filter(Boolean),d=dep(nt)-base;
    if(d>=.5)st.push({...o,d});
  }
  st.sort((x,y)=>y.d-x.d);
  const result={base,st,empty:!team.length};
  cache.set(key,result);return result;
}
function theoUgBody(b,z){JCTX='ug:'+b;const T=theoUgPlan();const zo=T&&T.ok&&T.ok[b]&&T.ok[b].ids.join()!==z.ids.join()?T.ok[b]:null;const S=theoUgSteps(b,(zo||z).ids);
  const fl=a=>`平均第 ${a.floor.toFixed(1)} 层`;
  const eg=T?.study?.eg||D.endgame565;
  const roster=eg?.ugWaves?.[b]||eg?.ugBench?.[b]||window.PCEndgameView565?.exclusiveUg(eg);
  return (roster?'<div data-roster631></div>'+(T?.study?'':'<h4>分区模拟 · 按当前条件另算</h4>'):'')+(roster&&T?.study?'':theoCards(z.ids,3))+(zo?`<div class="okbest"><div class="p2-h">⭐ 可获得阵容：${fl(zo)}</div>${theoCards(zo.ids,3)}</div>`:'')
  +altList(T?.alts?.[b],fl,'ug',b)+`<h4>要到这一步，先练什么</h4>`+(S.empty?'<p class="sub">还没有这队的成员，拿到后再比较培养收益。</p>':S.st.length?`<p class="sub">用你现有的队员，平均能到第 ${S.base.toFixed(0)} 层。按每一步多打的层数排（亮的是你已经有的，灰的是还没有的）：</p><ol class="up ups theo-steps">${S.st.slice(0,6).map(x=>stepLi(x,d=>`多打 <b>+${d.toFixed(0)}</b> 层`,targetMember874)).join('')}</ol>`:`<p class="sub">只换或只练一只，层数没明显变化。想看先抓谁、再练谁，去<a href="#" data-jump="lv" data-goal="ug:${b}">养成页「🌟 地下培养明细」→「怎么一步步变强」</a>看每一步能多打几层。</p>`)}
function currentDepth874(day,b){
  const floor=day?.zoneExcl?.[b]?.floor;
  return Number.isFinite(floor)?'（你现在第 '+floor.toFixed(0)+' 层）':'';
}
function refreshUgComparison874(d){
  if(!d?.open)return;
  const body=d.querySelector('[data-ug-compare301]');
  if(!body)return;
  const day=cacheGet('ugday')?.res,mode=ugMode874(),owner=PCP.ugOwner(SNAP),stamp=SNAP._calcSig||SNAP;
  const old=body._comparison874;
  // A dispatch report can arrive after the user has opened the substitutes.
  // It only supplies the current depths, never a new training roster.
  if(old?.stamp===stamp&&old.mode===mode&&old.owner===owner){
    if(old.day!==day){
      for(const n of body.querySelectorAll('[data-current874]')){
        const value=currentDepth874(day,n.dataset.current874);
        if(n.textContent!==value)n.textContent=value;
      }
      old.day=day;
    }
    return;
  }
  const expanded=new Set([...body.querySelectorAll('[data-fold631][open]')].map(el=>el.dataset.fold631));
  for(const list of body.querySelectorAll('[data-alt874][open]'))expanded.add('alt:'+list.dataset.match874);
  const fresh=document.createElement('div');
  fresh.innerHTML=theoUgSection(day)||'<p>暂无分区模拟结果</p>';
  for(const row of fresh.querySelectorAll('[data-theo-ug][open]'))paintUgZone874(row,expanded);
  keepImages503(body,fresh);
  body.replaceChildren(...fresh.childNodes);
  body._comparison874={stamp,mode,owner,day};
}
pcpAppBus588.on(document,'toggle',e=>{
  if(e.target?.dataset?.fold==='theory84')refreshUgComparison874(e.target);
},true);
function theoUgSection(dayRes){const T=theoUgPlan();if(!T||!T.zone)return '';
  let h=`<section class="card theo-sec"><h3>地下毕业配队 · ${C.ugBiomes().length} 个主题</h3><p class="sub">${T.study?(T.study.eg===D.endgame565?'当前可得':'含全传说 Mega')+' · 从第 1 层出发，每队每图 '+T.study.samples+' 趟。':'按能拿到的宝可梦都练满来算。'}各区不重复用同一只。${T.quick?'⏳ 还在找更好的。':''}</p>`;
  if(window.PCEndgameView565?.exclusiveUg(D.endgame565)){
    h+='<div class="eg631-summary"><strong>⛏️ 36 只不撞车主力</strong><p>'+(D.endgame565.ugTrips?'先练 30 只，就能试排 10 趟。地图重复也不会把同一只派两次。':'12 个主题各有 3 只主力。')+''+(D.endgame565.ugWaves&&D.endgame565.ugBench?'同区连出时，点开看第 2、3 队和前 15 名替补。':'')+'</p><button type="button" data-jump="ug631">'+(D.endgame565.ugTrips?'看先练哪 30 只，试排十趟':'查看终极培养 → 地下通道')+'</button></div>';
  }
  for(const b of C.ugBiomes()){const z=T.zone[b];if(!z){h+=`<p>${esc(BIOME[b]||b)} · 暂时凑不齐三只</p>`;continue}const open=THEO_OPEN.has(b);
    h+=`<details class="theo-ug" data-theo-ug="${b}"${open?' open':''}><summary>${UG_ICON[b]||''} <b>${esc(BIOME[b]||b)}</b> → 模拟平均到 <b>第 ${z.floor.toFixed(1)} 层</b><span data-current874="${b}">${currentDepth874(dayRes,b)}</span></summary><div class="theo-body"><p class="sub">正在算……</p></div></details>`}
  return h+`</section>`}
function paintUgZone874(d,expanded){
  const b=d.dataset.theoUg,body=d.querySelector('.theo-body'),z=theoUgPlan()?.zone?.[b];
  if(!body||!z)return;
  body.innerHTML=theoUgBody(b,z);
  const roster=body.querySelector('[data-roster631]');
  if(roster)window.PCEndgameView565?.mountUg(roster,SNAP,D,nm,b,expanded);
  const alt=body.querySelector('[data-alt874]');
  if(alt&&expanded?.has('alt:'+b)){
    alt.open=true;
    fillAlternatives874(alt);
  }
  d._ready874=true;
}
pcpAppBus588.on(document,'toggle',e=>{
  const d=e.target;
  if(!d?.matches?.('details[data-theo-ug]')||!d.isConnected)return;
  const b=d.dataset.theoUg;
  if(!d.open){THEO_OPEN.delete(b);return}
  THEO_OPEN.add(b);
  if(!d._ready874)setTimeout(()=>{
    if(d.open&&d.isConnected&&!d._ready874)paintUgZone874(d);
  },0);
},true);
// 点「先练什么」或队伍里的卡片：跳到对应的页和位置（超级石 / 练级·升阶 / 传说首领 / 图鉴）
pcpAppBus588.on(document,'click',e=>{const j=e.target.closest&&e.target.closest('[data-jump]');if(!j)return;e.preventDefault();e.stopPropagation();
  if(j.dataset.jump==='ug631')return window.PCEndgameView565.openUg();
  TAB=j.dataset.jump;if(TAB==='lv')trainingView='plan';if(j.dataset.bo){BOPEN=String(j.dataset.bo);localStorage.setItem('pcp-bopen',BOPEN)}
  if(j.dataset.goal&&TAB==='lv'){GOAL=j.dataset.goal;saveGoal()}
  render();window.scrollTo(0,0);const f=j.dataset.focus||'';if(!f&&!j.dataset.bo)return;
  const find=()=>{if(j.dataset.bo)return document.getElementById('bdetail');
    // 找名字正好是这只的那张卡（名字标签完全相同），再退一步找包含这个名字的最小一块
    const exact=[...document.querySelectorAll('#main .mnm,#main .nm,#main .mn,#main b,#main .dex-n,#main h4,#main strong,#main td,#main .snm')].filter(x=>(x.textContent||'').trim()===f);
    let el=exact.length?(exact[0].closest('.bcard,.mcard,.lvc,.card,tr,li,.slot,.stc,.dex-row,details,section')||exact[0]):null;
    if(!el){const C2=[...document.querySelectorAll('#main tr,#main li,#main .slot,#main .bcard,#main .mcard,#main .lvc,#main .stc,#main .dex-row,#main .card')].filter(x=>!x.querySelector('select')&&(x.textContent||'').includes(f));C2.sort((a,b)=>a.textContent.length-b.textContent.length);el=C2[0]||null}
    return el};
  let tries=0;const go=()=>{const el=find();if(el){const d=el.closest('details');if(d&&!d.open)d.open=true;el.scrollIntoView({block:'center'});el.classList.add('jumpflash');setTimeout(()=>el.classList.remove('jumpflash'),4200);return}
    const lim=(TAB==='lv'&&!/正在算|计算中/.test((document.getElementById('main')||{}).textContent||''))?2:15;if(++tries<lim){setTimeout(go,300);return}
    if(TAB==='lv'&&f){TAB='box';render();window.scrollTo(0,0);tries=0;setTimeout(go,150)}}; // 练级页这个目标下没有它时，去「我的」里找
  setTimeout(go,120)},true);
// ---------- 给谁用：手里能花的资源（晶洞、传说属性宝石）----------
const GEODES_ZH=['普通晶洞','少见晶洞','稀有晶洞','传说晶洞','至尊晶洞'];
const gemTierOf=id=>C.gemTier(id,SNAP);
const fl1=x=>(Math.round(x*10)/10).toString();
function resourceCard(){
  const U=SNAP.under||{},geo=U.geodes||[],gems=Object.entries(U.gems||{}).filter(([k,v])=>/:[34]$/.test(k)&&v>0);
  if(!gems.length&&!geo.some(Boolean))return '';
  return `<details class="card rescard"><summary>手里的晶洞与高阶宝石</summary>
    <p>${geo.map((n,i)=>n?(GEODES_ZH[i]||'晶洞')+' × '+n:'').filter(Boolean).join(' · ')||'暂无晶洞'}</p>
    <p>${gems.map(([k,n])=>{const [ty,r]=k.split(':');return esc((TYPEZ[ty]||ty)+GT[r]+' × '+n)}).join(' · ')||'暂无传说或至尊宝石'}</p></details>`;
}
const GT=['普通','少见','稀有','传说','至尊'];


// ---------- 练级 ----------
let GOAL=localStorage.getItem('pcp-goal')||'ug:all';
function shareTasteGoal(){try{(globalThis.browser||globalThis.chrome).storage.local.set({pcpTasteGoal:GOAL})?.catch?.(e=>report588('taste.write',e))}catch(e){report588('taste.write',e)}}
function saveGoal(){localStorage.setItem('pcp-goal',GOAL);shareTasteGoal()}
shareTasteGoal();
let LVMETA=null;
function lvData(goal){const hit=cacheGet('lv|'+goal);if(hit&&hit.res&&hit.res.c){LVMETA=hit.res.meta||null;return hit.res.c}
  // Calculations run in the background; wait for the cached result.
  return null}
// 升阶要的宝石：颗数 = 目标阶数，属性和稀有度要和这只一样（游戏的升阶规则）
function rankGem(m){const sp=D.species.sp[m.i]||{};const tier=gemTierOf(m.i);const keys=C.gemKeys(m.i,D,SNAP);const have=keys.reduce((sum,key)=>sum+(Number(SNAP.under?.gems?.[key])||0),0);const need=m.r+1;
  const ty=(sp.t||[]).map(t=>TYPEZ[String(t).toLowerCase()]||t).join('或');const relv=C.hours(C.xpTo({l:5,x:0,r:m.r+1},100),false);
  return {need,have,ty,tier:GT[tier]||'',relv,enough:have>=need}}
function lvGain(x,goal,o){if(!o)return null;
  if(goal.startsWith('ug:'))return o.g>0.0005?`地下平均多打 <b>${o.g.toFixed(1)} 层</b>${o.why?`（${esc(o.why)}）`:''}`:null;
  const tgt=nm(+goal.slice(5));if(o.dw>0.005)return `打${esc(tgt)}的胜率 <b>+${(o.dw*100).toFixed(0)}%</b>`;
  const d=Math.max(o.dp||0,0);return d>=0.01?`打${esc(tgt)}胜率不变，平均多打掉首领 <b>${(d*100).toFixed(1)}%</b> 的血`:null}
// 一只宝可梦的两种做法：练级、升阶，各写要什么、涨多少
function lvBoth(x,goal,T=levelTimes(x.m)){const m=x.m;let h='';
  if(m.l<100){const f=T.t.f;const g=lvGain(x,goal,x.lv);
    h+=`<div class="lvopt ${g?'':'no'}">📈 <b>练级</b>：练到 100 级${f&&!f.done&&!f.blocked?`，要 ${f.hm!=null?fh(f.hm):fh(f.hs)}`:''}。${g?'提升：'+g+'。':'对这个目标没有提升。'}</div>`}
  if(m.pickType735)return h+'<div class="lvopt no">升阶前请先选属性。</div>';
  if(m.r<5){const gi=rankGem(m);const g=lvGain(x,goal,x.rk);
    h+=`<div class="lvopt ${g?'':'no'}">💎 <b>升阶</b>：升到 5 阶；下一阶需要 <b>${gi.need}</b> 颗${esc(gi.ty)}·${gi.tier}宝石（你有 ${gi.have} 颗）。每次升阶后回到 5 级，须重新练到 100 级。${g?'全部升完并练满以后的提升：'+g+'。':'全部升完并练满以后没有测到明显提升。'}</div>`}
  return h}
function lvWhyNone(goal,meta){const nameOf=o=>o&&o.i?esc(nm(o.i))+(o.mode==='rank'?' 升阶':' 练级'):'';
  if(!meta)return '单只培养的计算尚未完成。';
  if(!meta.n)return '你的宝可梦已经全部是 100 级、5 阶，没有还能练的。';
  let s='';
  if(goal.startsWith('ug:')){const z=(meta.zones||[]).map(z=>`${esc(BIOME[z.b]||z.b)}约 ${z.floor.toFixed(0)} 层`).join('、');
    s=`当前模型队伍平均能打到：${z||'（还没算出来）'}。我把 ${meta.nLv} 只没满级的「练到 100 级」和 ${meta.nRk} 只没满 5 阶的「升到 5 阶、再练回 100 级」分别代进队伍模拟（共 ${meta.tried} 种做法），`;
    s+=meta.best?`加起来最多只多打 ${meta.best.v.toFixed(2)} 层（${nameOf(meta.best)}），不到 0.3 层，不值得专门去练，所以没列出来。`:'没有一种做法能挤进队伍里让层数变多。'}
  else{const w=meta.win!=null?`你现在最好的队伍打${esc(nm(+goal.slice(5)))}${meta.elite?'（精英难度，每队最多 1 只传说）':''}模拟胜率 ${esc(pcW(meta.win))}`:'这只首领你还凑不出队伍';
    s=`${w}。我把 ${meta.nLv} 只没满级的「练到 100 级」和 ${meta.nRk} 只没满 5 阶的「升到 5 阶、再练回 100 级」分别代进去模拟（共 ${meta.tried} 种做法）`;
    s+=meta.best&&meta.best.v>0?`，最好的一种（${nameOf(meta.best)}）胜率也只涨不到 0.5%，每回合多打掉的血也不到 1%，所以没列出来。`:`，没有一种能让胜率或每回合打掉的血变多。`}
  return s}

function lvSentence(x,goal,T=levelTimes(x.m)){const m=x.m;const f=T.t.f;const time=f&&!f.done&&!f.blocked?`，要 ${f.hm!=null?fh(f.hm):fh(f.hs)}`:'';
  const act=x.mode==='rank'?(m.l<100?`先练满它，再升到 ${x.to} 阶（升完回到 5 级，再练回 100 级）`:`给它升到 ${x.to} 阶（升完回到 5 级，再练回 100 级）`):'练满它';
  if(goal.startsWith('ug:'))return `${act}，地下平均多打 <b>${x.g.toFixed(1)} 层</b>${x.why?`（${esc(x.why)}）`:''}${time}。`;
  const tgt=nm(+goal.slice(5));
  if(x.dw>0.005)return `${act}，打${esc(tgt)}的胜率 <b>+${(x.dw*100).toFixed(0)}%</b>${time}。`;
  return `${act}，打${esc(tgt)}胜率不变，但平均打掉首领的血多 <b>${(Math.max(x.dd||0,x.dp||0)*100).toFixed(1)}%</b>${time}。`}

// Render only results already prepared by the background calculation.
let UGMODE=localStorage.getItem('pcp-ug-mode')==='all'?'all':'obtainable';
let scoreJob=null,scorePage=0,scoreSort='base',scoreType='';
const compactPanel=()=>window.matchMedia('(max-width: 640px), (pointer: coarse)').matches;
const scoreIndex=C.scoreIndex(window.PCGIANT_GLOBAL);
function trainingScores(){
  if(scoreJob?.snap===SNAP)return scoreJob.scores;
  const {scores,computed}=scoreIndex(SNAP.mons,SH);
  scoreJob={snap:SNAP,scores};
  window.PCP_SCORE_STATS={computed,reused:scores.size-computed};
  return scores;
}
function scoreLabel(row){
  return row?'基础分 '+row.base.toFixed(1)+' · 培养分 '+row.training.toFixed(1):'暂无评分';
}
function trainingScoreText(mon){
  return `<small class="train-score" data-score-uid="${esc(mon.u)}">${scoreLabel(trainingScores().get(mon.u))}</small>`;
}
function scoreCost(mon){
  if(mon.pickType735)return '请先选属性';
  const parts=[];
  if(mon.w!=='box')parts.push('先取回');
  if(mon.l<100)parts.push('先练到 100 级');
  if(mon.r<5){
    const info=rankGem(mon),total=15-mon.r*(mon.r+1)/2;
    const stock=C.gemKeys(mon.i,D,SNAP).map(key=>`${TYPEZ[key.split(':')[0]]} ${SNAP.under?.gems?.[key]||0}`).join('、');
    parts.push(`${info.tier}宝石下阶 ${info.need}，到 5 阶共 ${total}（库存 ${stock}，缺 ${Math.max(0,total-info.have)}）`);
  }
  return parts.join(' · ')||'等级和阶数已满';
}
function scoreList(){
  const size=compactPanel()?10:20;
  const rows=[...trainingScores().values()].filter(row=>!scoreType||
    D.species.sp[SNAP.mons[row.index].i]?.t?.some(t=>t.toLowerCase()===scoreType));
  const val=r=>scoreSort==='gap'?r.after-r.now:r[scoreSort];
  rows.sort((a,b)=>val(b)-val(a)||b.base-a.base||b.training-a.training||a.index-b.index);
  const pages=Math.max(1,Math.ceil(rows.length/size));
  scorePage=Math.min(Math.max(0,scorePage),pages-1);
  const items=rows.slice(scorePage*size,(scorePage+1)*size).map(row=>{
    const mon=SNAP.mons[row.index];
    return `<details class="score-person"><summary>${sprImg(mon.i,!!mon.s,'xs')}<b>${esc(nm(mon.i))}${mon.s?' ✨':''}</b><span>${row.base.toFixed(1)}</span><strong>${scoreSort==='gap'?(val(row)>=0?'+':'')+val(row).toFixed(1):row.training.toFixed(1)}</strong></summary><small>#${row.index+1} · Lv.${mon.l} · ${mon.r} 阶 · ${scoreCost(mon)}</small></details>`;
  });
  return `<div class="score-cols"><span>成员 · ${rows.length}</span><span>基础分</span><span>${scoreSort==='gap'?'提升':'培养分'}</span></div>${items.join('')||'<p>暂无成员</p>'}<div class="score-pages"><button data-score-prev ${scorePage?'':'disabled'}>上一页</button> ${scorePage+1} / ${pages} <button data-score-next ${scorePage+1<pages?'':'disabled'}>下一页</button></div>`;
}
function mountScores(card){
  card.innerHTML=`<div class="score-filter"><h3>培养榜</h3>    <select id="score-sort" aria-label="排序"><option value="base">基础分</option><option value="training">培养分</option><option value="gap">练级升阶收益</option></select></div>
    <div id="score-type" role="group" aria-label="按属性筛选">${['',...TYPE_ORDER].map(t=>'<button type="button" data-score-type="'+t+'" aria-pressed="'+(t===scoreType)+'">'+(TYPEZ[t]||'全部')+'</button>').join('')}</div>
    <div id="score-list">${scoreList()}</div>
    <details class="why" data-fold="score-rule"><summary>评分规则</summary><p>基础分按种族值比较生命、较高的攻击、双防和速度，最强形态为 100 分。培养分用当前能力与同形态满级、5 阶、满图鉴异色、主攻和速度满糖时的能力相比。两项均为参考分，不代表胜率。</p></details>`;
  const type=card.querySelector('#score-type'),sort=card.querySelector('#score-sort');
  sort.value=scoreSort;
  function redraw(){scorePage=0;card.querySelector('#score-list').innerHTML=scoreList()}
  function reveal(b){if(b)type.scrollLeft=b.offsetLeft-(type.clientWidth-b.offsetWidth)/2}
  type.onclick=e=>{
    const b=e.target.closest('[data-score-type]');if(!b)return;
    scoreType=b.dataset.scoreType;
    for(const other of type.children)other.setAttribute('aria-pressed',String(other===b));
    const label=type.closest('.compact91')?.querySelector('summary');
    if(label)label.textContent='筛选属性 · '+b.textContent;
    reveal(b);redraw();
  };
  if(scoreType)reveal(type.querySelector('[aria-pressed=true]'));
  sort.oninput=sort.onchange=()=>{if(!sort.isConnected||scoreSort===sort.value)return;scoreSort=sort.value;redraw()};
  card._job=scoreJob;card._snapshot=SNAP;
}
pcpAppBus588.on(document,'click',event=>{
  const button=event.target.closest?.('[data-score-next],[data-score-prev]');
  if(!button||!scoreJob)return;
  scorePage+=button.hasAttribute('data-score-next')?1:-1;
  $('#score-list').innerHTML=scoreList();
});
function trainingMember(id,mon){
  const done=mon?.s&&mon.l>=100&&mon.r>=5&&!mon.pickType735&&PCP.trainingFull874(mon);
  const body=`<span class="train-ring">${sprImg(id,!!mon?.s)}</span><strong>${esc(nm(id))}${mon?.s?' ✨':''}</strong>`;
  if(!mon)return `<button class="train-member absent" ${jumpOf(id,'catch')}>${body}<small>去获得 ↗</small></button>`;
  if(!mon.s)return `<button class="train-member missing-shiny" ${jumpOf(id,'shiny')}>${body}<small>Lv.${mon.l} · ${mon.r||0} 阶</small><small>缺异色 ↗</small></button>`;
  return `<div class="train-member ${done?'graduate':'growing'}">${body}<small>Lv.${mon.l} · ${mon.r||0} 阶</small>${trainingScoreText(mon)}</div>`;
}
function dailyTraining(result,targets){
  const gems={...SNAP.under?.gems},items={...SNAP.items};
  const trips=result.allocation||[];
  const total=trips.reduce((sum,trip)=>sum+trip.loot.value,0);
  const modern=SNAP.client640||SNAP.under?.rules640;
  const available=modern?null:new Set(PCJ.ultimateIds('obtainable',D.guides._theo));
  const actions=id=>{
    const owned=targets.get(id),mon=owned?.s?owned:null,stone=megaOf(id),todo=[];
    if(!mon&&!(modern?trainingOpen874(id):available.has(id)))return `<b>${esc(nm(id))}</b>：仅作图鉴对照，当前不可得`;
    if(!mon){
      const source=stone?`${whereShort(stone.base)}；${stone.zh}：${(stone.spots||[]).map(spot=>place(spot.ch)).join('、')||place(stone.src?.[0]||'见超级石页')}`:whereShort(id);
      todo.push('取得异色（'+source+'）');
    }
    if(mon&&mon.w!=='box')todo.push('先取回');
    if(!mon||mon.l<100)todo.push('练到 100 级');
    if(mon?.pickType735)todo.push('请先选属性');
    else if(!mon||mon.r<5){
      const target=mon||{i:id,r:0},info=rankGem(target);
      const {paid,remaining,missing}=C.reserveRanks(target,gems,D,SNAP);
      const split=Object.entries(paid).map(([key,count])=>TYPEZ[key.split(':')[0]]+' '+count).join('、');
      todo.push(`${mon?'':'假设从 0 阶起，'}升至 5 阶共需 ${15-target.r*(target.r+1)/2} 颗${info.ty}·${info.tier}宝石，已预留 ${split||'0'}${remaining?`，尚需 ${remaining}（此时缺 ${missing}）`:''}，每阶回 5 级重练到 100 级`);
    }
    if(mon&&D.taste&&!PCP.trainingFull874(mon)){
      const goal=PCP.careDefault(mon,SNAP,D),plan=PCP.careTaste(mon,{seed:SNAP.seed,items},goal,D,false);
      if(!goal.idle&&plan.route?.fill!==0){
        todo.push(plan.tip);
        if(plan.route){
          const key=TASTE_ITEM[goal.plus];
          items['mystery-candy']=Math.max(0,(items['mystery-candy']||0)-plan.route.n);
          items[key]=Math.max(0,(items[key]||0)-plan.route.fill);
        }
      }
    }
    return `${mon?chip302(mon):'<button class="ug302 inline302" data-ug-target="'+id+'">'+sprImg(id,true,'face302')+esc(nm(id))+'</button>'}：${esc(todo.join(' → ')||'已达目标')}`;
  };
  const rows=(result.route||[]).map(({index,baseline,gain})=>{
    const trip=trips[index];
    const delta=baseline?`现有同阵容 ${baseline.toFixed(1)} 层`:'成员未齐，按该队未出发计';
    return `<li>第 ${index+1} 趟 · ${esc(BIOME[trip.b])} · ${trip.floor.toFixed(1)} 层<br><small>${delta}，目标差额约 ${Math.round(gain).toLocaleString()}</small><ul>${trip.ids.map(id=>`<li>${actions(id)}</li>`).join('')}</ul></li>`;
  }).join('');
  return `<details data-fold="daily-route"><summary>每日 ${trips.length} 趟培养路线 · 可计价合计约 ${Math.round(total).toLocaleString()}</summary><p>按收益差额排序，按下列顺序共用库存，逐阶优先扣数量多的属性，不足一阶不扣。口味材料须解锁合众后使用。未齐队伍不扣除替补收益，不代表立即能多拿这么多。每只传说仅取一个形态。按第 1 层起跑、满培养和平均层数估算；主题刷新、解锁、库存和随机掉落会影响实收。仅比较候选方案，不保证全局最优。</p><ol>${rows}</ol></details>`;
}
// Prefix choices preserve the team's dependency order within each zone.
// The objective is the sum of simulated floor gains, not daily dispatch income.
function trainingChoices(steps,limit){
  const paths=new Map(),catchFirst=new Set();
  for(const s of steps){
    const k=s.b+'/'+s.id;
    if(s.kind==='catch'){catchFirst.add(k);continue}
    if(!(s.after>s.before)||!Number.isFinite(s.after-s.before))continue;
    if(!paths.has(s.b))paths.set(s.b,[]);
    paths.get(s.b).push({...s,catchFirst:catchFirst.delete(k)});
  }
  let dp=[{gain:0,items:[]}];
  for(const path of paths.values()){
    const next=dp.slice();
    for(let used=0;used<dp.length;used++){
      if(!dp[used])continue;
      let gain=dp[used].gain;
      for(let n=1;n<=path.length&&n+used<=limit;n++){
        gain+=path[n-1].after-path[n-1].before;
        if(gain>(next[used+n]?.gain??-1))next[used+n]={gain,items:dp[used].items.concat(path.slice(0,n))};
      }
    }
    dp=next;
  }
  return dp.at(-1).items;
}
function trainingCost(s,targets){
  if(s.kind==='taste')return s.n>0?(s.label||'')+'口味糖 × '+s.n:'口味糖数量待核算';
  const m=s.catchFirst?{i:s.id,l:5,x:0,r:0}:targets.get(s.id);
  if(!m||!!m.s!==!!s.ownShiny&&!s.catchFirst||!Number.isInteger(m.r)||m.r<0||m.r>5||!(m.l>=1&&m.l<=100))return '个体待确认';
  if(m.pickType735)return '请先选属性';
  let xp=C.xpTo(m,100),gems=0;
  for(let r=m.r+1;r<=5;r++){gems+=r;xp+=C.xpTo({l:5,x:0,r},100)}
  const gem=gems?rankGem(m):null;
  const hours=C.hours(xp,false);
  return [gem?gem.tier+gem.ty+'宝石 × '+gems+'（持有 '+gem.have+'）':'无需升阶',!xp?'无需练级':Number.isFinite(hours)&&D.xp?.rate_base>0?'单只约 '+Math.ceil(hours*60)+' 分钟':'时长待核算'].join(' · ');
}
// Allocate each gem once. A dual-type request can move to its other type
// when a later single-type request needs the same inventory.
function gemGap(requests,stock){
  const bins=new Map();
  function assign(keys,seen){
    for(const key of keys){
      if(seen.has(key))continue;
      seen.add(key);
      if(!bins.has(key))bins.set(key,[]);
      const bin=bins.get(key);
      if(bin.length<(stock[key]||0)){bin.push(keys);return true}
      for(let j=0;j<bin.length;j++)if(assign(bin[j],seen)){bin[j]=keys;return true}
    }
    return false;
  }
  let gap=0;
  for(const {n,keys} of requests)for(let i=0;i<n;i++)if(!assign(keys,new Set()))gap++;
  return gap;
}
function planBudgets(steps,targets){
  const paths=new Map(),pending=new Set(),costs=new Map();
  for(const s of steps){
    const key=s.b+'/'+s.id;
    if(s.kind==='catch'){pending.add(key);continue}
    if(!(s.after>s.before)||!Number.isFinite(s.after-s.before))continue;
    if(!paths.has(s.b))paths.set(s.b,[]);
    const path=paths.get(s.b);
    if(path.length===5)continue;
    const item={...s,catchFirst:pending.delete(key)};
    path.push(item);
    if(item.kind==='taste'){
      const flavor=({辣:'spicy',酸:'sour',涩:'dry',苦:'bitter',甜:'sweet'})[s.label];
      if(flavor&&s.n>0)costs.set(item,{minutes:0,candy:s.n,flavor:'taste-'+flavor});
      continue;
    }
    const m=item.catchFirst?{i:s.id,l:5,r:0,x:0}:targets.get(s.id);
    if(!m||(!item.catchFirst&&!!m.s!==!!s.ownShiny)||!Number.isInteger(m.r)||m.r<0||m.r>5||!(m.l>=1&&m.l<=100))continue;
    if(m.pickType735)continue;
    let xp=C.xpTo(m,100),n=0;
    for(let r=m.r+1;r<=5;r++){n+=r;xp+=C.xpTo({l:5,x:0,r},100)}
    const keys=C.gemKeys(m.i,D,SNAP),minutes=xp?60*C.hours(xp,false):0;
    if((!n||keys.length)&&Number.isFinite(minutes)&&(!xp||D.xp?.rate_base>0))costs.set(item,{minutes,n,keys});
  }
  const best=new Map(),zones=[...paths.values()];
  function visit(index,items){
    if(index<zones.length&&items.length<5){
      const group=zones[index];
      for(let i=0;i<=Math.min(group.length,5-items.length);i++)visit(index+1,items.concat(group.slice(0,i)));
      return;
    }
    const count=items.length;
    if(!count)return;
    const used=new Map(),gems=[],candies={};
    let gain=0,minutes=0,total=0,known=true;
    for(const s of items){
      if(used.has(s.id)&&used.get(s.id)!==s.b)return;
      used.set(s.id,s.b);
      gain+=s.after-s.before;
      const c=costs.get(s);
      if(!c){known=false;continue}
      minutes+=c.minutes;
      if(c.n){gems.push(c);total+=c.n}
      if(c.candy){candies[c.flavor]=(candies[c.flavor]||0)+c.candy;total+=c.candy}
    }
    const missing=Object.entries(candies).reduce((n,[k,v])=>n+Math.max(0,v-(SNAP.items?.[k]||0)),0);
    const gap=gemGap(gems,SNAP.under?.gems||{});
    const plan={items,gain,minutes,total,known,gap,missing};
    if(!best.has(count))best.set(count,{});
    const top=best.get(count);
    if(!top.gain||gain>top.gain.gain)top.gain=plan;
    if(!known||items.some(s=>s.catchFirst))return;
    if(!top.cheap||gap+missing<top.cheap.gap+top.cheap.missing||
      gap+missing===top.cheap.gap+top.cheap.missing&&(total<top.cheap.total||total===top.cheap.total&&gain>top.cheap.gain))top.cheap=plan;
    if(!gap&&!missing&&(!top.fast||minutes<top.fast.minutes||minutes===top.fast.minutes&&gain>top.fast.gain))top.fast=plan;
  }
  visit(0,[]);
  return best;
}
const budgetCache=new WeakMap();
function trainingChoicesCard(steps,targets){
  if(!steps?.length)return '';
  const labels={taste:'补口味糖',replace:'培养并换入',rank:'升阶练满'};
  const panels=[];
  let plans=budgetCache.get(SNAP);
  if(!plans||plans.steps!==steps||plans.data!==D){
    plans={steps,data:D,choices:planBudgets(steps,targets)};
    budgetCache.set(SNAP,plans);
  }
  plans=plans.choices;
  const largest=Math.max(0,...plans.keys());
  for(const limit of new Set([1,3,5,largest])){
    const top=plans.get(limit);if(!top)continue;
    const unique=new Map();
    for(const [key,title] of [['gain','增层最多'],['fast','库存足够时练级最快'],['cheap','缺口最小']]){
      const p=top[key];if(!p)continue;
      if(!unique.has(p))unique.set(p,[]);
      unique.get(p).push(title);
    }
    const rows=[];
    for(const [p,titles] of unique){
      const list=p.items.map(s=>`<li>${esc(BIOME[s.b]||s.b)} · ${esc(nm(s.id))} · ${s.catchFirst?'先补异色，':''}${labels[s.kind]||'培养'}<br><small>${s.before.toFixed(1)} → ${s.after.toFixed(1)} 层<br>${esc(trainingCost(s,targets))}</small></li>`).join('');
      rows.push(`<h4>${titles.join(' / ')} · +${p.gain.toFixed(1)} 层</h4><p>${p.known?'累计练级约 '+Math.ceil(p.minutes)+' 分钟 · 缺宝石 '+p.gap+' 颗 · 缺口味糖 '+p.missing+' 颗':'部分成本未知，未计入速度与缺口排名'}</p><ol>${list}</ol>`);
    }
    panels.push(`<details><summary>做 ${limit} 项 · 最多增加 ${top.gain.gain.toFixed(1)} 层</summary>${rows.join('')}${top.fast?'':'<p>暂无材料齐全且无需补闪的已知方案。</p>'}</details>`);
  }
  return panels.length?`<details data-fold="ug-choices"><summary>🎒 跨区培养 · 先做哪几项</summary><p class="sub">方案独立，按区保留前置步骤，跨区不重复使用同种队员。宝石共享，口味糖按对应口味扣减。练级按单只串行估计，不含捕捉和刷材料。缺口按缺少总颗数比较，同分优先消耗少的方案。</p>${panels.join('')}</details>`:'';
}
function upgradeGuide(r,biomes,targets){
  const zones=[],bonus={};
  for(const b of biomes){
    const ids=(r.zone[b]?.ids||[]).filter(i=>!targets.get(i)?.s);
    if(!ids.length||!r.current?.[b]?.uids)continue;
    const mons=r.current[b].uids.map(monBy);
    if(mons.length!==3||mons.some(m=>!m))continue;
    const team=mons.map(({i,l,s,r,b,taste},j)=>({u:String(j),i,l,s,r,b,taste}));
    for(const i of [...ids,...team.map(m=>m.i)])bonus[i]=SH.bonus({i,s:true});
    zones.push({b,team,ids});
  }
  if(!zones.length)return '';
  zones.sort((a,b)=>a.b.localeCompare(b.b));
  const spec={compareMissing:true,biome:true,zones,bonus,limit:SH.ugLimit};
  const key='fill-'+PCDecisions.skillKey(SNAP,D,PCP_VERSION_SAFE(),1,spec);
  if(skillSpecs.size>=48)skillSpecs.delete(skillSpecs.keys().next().value);
  skillSpecs.set(key,spec);
  const results=readSkill123(key,spec);
  if(!results)return `<button class="chip" data-skill="${key}">${skillJob?.key===key?'比较中 · 点此停止':skillFailed===key?'重试补闪对比':'比较补齐异色能多过几层'}</button>`;
  const grouped=new Map();
  for(const b of biomes)for(const row of results[b]?.missing||[]){
    if(!grouped.has(row.id))grouped.set(row.id,[]);
    grouped.get(row.id).push({...row,b});
  }
  const top=[...grouped.values()].map(g=>g.sort((x,y)=>y.delta-x.delta)).sort((a,b)=>b[0].delta-a[0].delta);
  if(!top.length)return '<small>暂无符合上场条件的替换组合</small>';
  return `<details data-fold="ug-fill"><summary>先补哪只异色 · ${top.length} 只</summary>
    <p class="sub">逐只替换当前推荐队员，按 100 级 5 阶、不额外喂口味糖，从第 1 层各对照 96 趟。各区独立，增幅不能相加。</p>
    ${top.map(list=>`<p><b>${esc(nm(list[0].id))} ✨</b>${list.map(m=>`<br>${esc(BIOME[m.b]||m.b)} · 替换${esc(nm(m.replace))} · ${m.before.toFixed(1)} → ${m.after.toFixed(1)} 层 · ${m.delta>0?'+':''}${m.delta.toFixed(1)}`).join('')}</p>`).join('')}</details>`;
}
function ugUltimateCard(goal){
  const UGMODE=ugMode874(),hit=cacheGet('ugult|'+UGMODE),toggle=ugScope874(UGMODE);
  const study=PCJ.ugStudy874(SNAP,UGMODE);
  if(!study&&(SNAP.client640||SNAP.under?.rules640))return '<p class="card">地下培养表未能读取，请刷新后重试。</p>';
  if(hit?.res?.err&&!hit.stale)return '<section class="card">地下培养明细暂不可用，请点击刷新重试。</section>';
  const r=hit?.res&&(!study||!hit.stale&&hit.res.ugSamples===study.samples&&hit.res.allocation?.length===study.trips.length&&
    study.trips.every(({b,ids,floor},j)=>hit.res.allocation[j]?.b===b&&hit.res.allocation[j].floor===floor&&hit.res.allocation[j].ids?.join()===ids.join()))?hit.res:null;
  if(!r||!r.zone)return `<section class="card"><h3>🌟 地下培养明细</h3>${toggle}${progFor(['ugult|'+UGMODE],'正在计算培养明细')||'<p class="sub">后台正在计算，请稍候。</p>'}</section>`;
  const names={money:'金钱',shards:'碎片',rare:'神奇糖果',exp:'经验糖果',geode0:'普通晶洞',geode1:'少见晶洞',geode2:'稀有晶洞',geode3:'传说晶洞',geode4:'至尊晶洞',fossil:'化石',plate:'石板',berry:'树果',evo:'进化道具'};
  const pickB=goal&&goal.startsWith('ug:')&&goal!=='ug:all'?goal.slice(3):null;
  const order=study?study.order.map(j=>study.keys[j]):C.ugBiomes();
  const biomes=pickB?[pickB,...order.filter(b=>b!==pickB)]:order;
  const targets=PCJ.undergroundTargets(SNAP.mons,SH,SNAP);
  const rows=biomes.map(b=>{
    const zone=r.zone[b],current=r.current?.[b];if(!zone)return '';
    return `<article class="train-zone ${pickB===b?'ug-hi':''}" data-ug-zone="${b}"><div class="train-head"><b>${UG_ICON[b]||''} ${esc(BIOME[b]||b)}</b><span>${current?current.floor.toFixed(1):'—'} → <b>${zone.floor.toFixed(1)} 层</b></span></div>${Number.isFinite(current?.fed)?`<small>现队已知口味喂满后约 ${current.fed.toFixed(0)} 层（${current.fed>=current.floor?'+':''}${(current.fed-current.floor).toFixed(1)}）</small>`:''}<div class="train-team">${zone.ids.map(id=>trainingMember(id,targets.get(id))).join('')}</div></article>`;
  }).join('');
  const lead=pickB&&r.zone[pickB]?{b:pickB,loot:C.ugLootEV(r.zone[pickB].floor,1,SNAP.under)}:r.allocation?.[0],loot=lead?.loot;
  const rawSteps=pickB?(r.steps||[]).filter(x=>x.b===pickB).concat((r.steps||[]).filter(x=>x.b!==pickB)):(r.steps||[]);
  const step=rawSteps.map(x=>{const name=nm(x.id),st=megaOf(x.id);let action=x.kind==='catch'?`获得异色${name}：${st?`${whereShort(st.base)}；${st.zh}：${(st.spots||[]).map(p=>place(p.ch)).join('、')||((st.src||[])[0]?place(st.src[0]):'超级石页查询')}`:(whereShort(x.id)||specialSource(x.id)||'图鉴页里看怎么拿')}`:x.kind==='taste'?`给${name}喂${x.n?x.n+' 颗'+x.label+'味糖':'满推荐口味糖'}`:x.kind==='replace'?`将异色${name}培养到 100 级 5 阶，加入${BIOME[x.b]||x.b}队`:`将${name}升到 5 阶并练到 100 级（每次升阶回到 5 级）`;return `<li>${esc(action)}<br><small>${esc(BIOME[x.b]||x.b)} ${x.before.toFixed(1)} → ${x.after.toFixed(1)} 层；每趟可计价收益约 +${Math.max(0,x.gain).toFixed(0)}</small></li>`}).join('');
  return `<section class="card"><h3>🌟 地下培养明细</h3>${toggle}${dailyTraining(r,targets)}<details data-fold="ug-zone301"><summary>分区培养与升阶对比</summary><p class="sub">左侧按自有队伍估算，暂不计今天已用的次数和借宠。右侧为全闪光毕业目标。今天可派的人选和好友加成见派遣计划。</p>${trainingChoicesCard(r.steps,targets)}${upgradeGuide(r,biomes,targets)}<p class="sub">100 级、5 阶、异色、口味糖满；每只每天限出发一次，主题随出发刷新。</p><h4>各区毕业队 · ${study?'含先练的 10 队和另 2 队':'分区参考'}</h4><p class="sub">🟢 异色 100 级 5 阶且口味已满 · 🟡 缺异色 · 🟠 在培养 · 🔴 未获得</p><div class="train-grid">${rows}</div></details><details data-fold="loot"><summary>单趟战利品期望</summary><p class="sub">以${lead?esc(BIOME[lead.b]||lead.b):''}参考队、从第 1 层出发估算；平均层数代入，解锁与石板数量会影响结果。</p><table class="uptab"><thead><tr><th>战利品</th><th>单趟期望</th></tr></thead><tbody>${loot?Object.entries(names).map(([k,n])=>`<tr><td>${n}</td><td>${(loot[k]||0).toFixed(k==='money'?0:2)}</td></tr>`).join(''):''}</tbody></table></details><details data-fold="runs"><summary>每趟预估层数 · ${r.allocation.length} 趟</summary><p>${(r.allocation||[]).map((x,i)=>`${i+1}. ${esc(BIOME[x.b]||x.b)} ${x.floor.toFixed(1)} 层（${x.ids.map(nm).map(esc).join('、')}）`).join('；')}</p><p class="sub">上面是不同成员的十趟候选顺序；每日可出发 ${r.runs} 次。实际可选主题会刷新，需按游戏提供的主题调整。</p></details><details data-fold="steps"><summary>怎么一步步变强 · ${rawSteps.length} 步</summary><ol>${step||'<li>先按上面终极队名单取得异色成员，再按升阶、练级、喂口味糖的顺序培养。</li>'}</ol><p class="sub">捕捉是后续培养的前置步骤；可计价收益按金钱及商店实际售价（25% 回收价）估算，其他物品见上表。</p></details></section>`}
pcpAppBus588.on(document,'click',e=>{const b=e.target.closest&&e.target.closest('[data-ugmode]');if(!b)return;
  const mode=b.dataset.ugmode==='all'?'all':'obtainable';
  if(mode===ugMode874())return;
  if(SNAP?.client640||SNAP?.under?.rules640)window.PCEndgameView565.setScope(mode==='all'?'allMega':'open');
  else{UGMODE=mode;localStorage.setItem('pcp-ug-mode',UGMODE)}
  // Keep the open daily list mounted. Its scope attribute makes the change
  // visible to the existing incremental renderer even with identical counts.
  if(TAB==='lv')scheduleVisible(true);
  render();
});
pcpAppBus588.on(document,'toggle',e=>{
  const node=e.target;
  if(!node.isConnected||!node.open||!node.dataset?.theory441||node.childElementCount!==1)return;
  node.insertAdjacentHTML('beforeend',trainingTheory(node.dataset.theory441,true));
},true);
function trainingTheory(goal,expanded=false){if(goal.startsWith('ug:'))return ugUltimateCard(goal);let rows=[];
  if(goal.startsWith('boss:')){
    const bid=+goal.slice(5),isLeg=!!D.guides.legends?.[bid],elite=isLeg&&bossTier(bid).elite;
    const tag='boss|'+bid+'|6'+(elite?'|e':'');
    const th=cacheGet('theo|'+tag),t=th?.res;
    if(!t?.ids)return '<section class="card"><h3>🌟 满培养参考队</h3><p>后台尚未算出这只首领的参考队。</p></section>';
    const plan=bossPlanFor(bid,6,bossRule(isLeg?'legend':MEGA_RAID_L.includes(bid)?'mega':'plain',!elite),elite);
    const current=availableBoss674(plan),trial=bossTrial674(current);
    const confirmed=!bossNote674(current)&&!!current?.team?.length;
    if(!expanded&&confirmed&&trial&&trial.wins===trial.n)
      return `<details class="card done441" data-fold="done441-win-${bid}" data-theory441="boss:${bid}"><summary>已完成 · ${esc(nm(bid))} 模拟全胜</summary></details>`;
    const estimated=th.stale||t.stale||t.quick||t.partial||t.invalid||t.cut;
    let result=(th.stale||t.stale?'上次':estimated?'初算':'')+'参考胜率 '+pcW(t.win);
    if(confirmed){
      result+=' · '+(plan.anyBusy?'当前替补':'当前')+' '+pcW(current.win)+(trial?'（'+trial.wins+'/'+trial.n+' 胜）':'');
      if(!estimated&&Number.isFinite(t.win)){
        const delta=(t.win-current.win)*100,amount=Math.abs(delta);
        const points=amount<.001?'不到 0.001':String(Math.round(amount*1000)/1000);
        result+=delta===0?' · 两队模拟胜率相同':' · '+(delta>0?'参考队':'当前队')+'高'+(amount<.001?'':' ')+points+' 个百分点';
      }
    }else result+=current?.stale?' · 上次结果，等重新核对':' · 当前队伍仍在计算';
    rows.push({ids:t.ids,label:nm(bid),result});
  }
  if(!rows.length)return '';
  const ids=[...new Set(rows.flatMap(r=>r.ids))],actions=[];
  const owned=PCP.trainingIndex874(SNAP);
  for(const i of ids){const name=nm(i),st=megaOf(i);
    // The target is shiny. A strong normal copy does not transfer its rank or
    // level to a separate shiny copy, and must not hide one already owned.
    const o=owned.get(i+':1')?.m;
    if(!o&&!trainingOpen874(i)){actions.push(`${name} 尚未确认可获取；先核对图鉴来源`);continue}
    if(!o){if(st&&!MEGA_RAID_L.includes(+i)){const base=owned.get(st.base+':1')?.m;const stones=SNAP.mega?.ready?.s||{};
        if(!base)actions.push(`获取异色 ${nm(st.base)}（${whereShort(st.base)}）`);
        if(!stones[st.k])actions.push(`获取异色「${st.zh}」`);
        actions.push(`将异色 ${nm(st.base)} 超级进化成 ${name}，再检查它自己的等级和阶数`)}
      else if(MEGA_RAID_L.includes(+i))actions.push(`等待传说超级团体战轮到 ${name}，挑战并获取异色 ${name}`);
      else actions.push(`获取异色 ${name}（${whereShort(i)}）`)}
    const rank=o?o.r:0;
    if(o?.pickType735)actions.push('请先选属性，再核对升阶宝石');
    else if(rank<5){const g=rankGem({i:+i,r:rank});const total=(5*6-rank*(rank+1))/2;
      actions.push(`将异色 ${name} 从 ${o?rank+' 阶':'获得后的实际阶数'} 升至 5 阶；假设从 ${rank} 阶起共需 ${total} 个${g.ty}${g.tier}宝石（当前同类合计 ${g.have} 个，其他成员也会使用）；每次升阶后回到 5 级，需重新练到 100 级`)}
    else if(o.l<100)actions.push(`将异色 ${name} 练至 100 级`);
    if(o&&D.taste){
      const goal=PCP.careDefault(o,SNAP,D),plan=PCP.careTaste(o,SNAP,goal,D,false);
      if(!goal.idle&&plan.route?.fill!==0)actions.push('异色 '+name+' · '+plan.tip);
    }
  }
  return `<section class="card"><h3>🌟 满培养参考队</h3><p class="sub">参考队按异色、100 级、5 阶和满口味糖计算。仅比较符合条件的候选队，实战结果可能不同。</p>${rows.map(r=>`<p><b>${esc(r.label)}</b>：${esc(r.result)}<br>${r.ids.map(i=>esc(nm(i))).join('、')}</p>`).join('')}<h4>培养步骤</h4><ol>${actions.map(x=>`<li>${esc(x)}</li>`).join('')||'<li>参考队成员已完成所列培养；可直接拿去打。</li>'}</ol></section>`}
// ---------- 0.4.19 养成页：全能首领 / 分属性 / 石头（宝石）用法指南 ----------
// 名称按游戏官方简中 zh.js：Gemme commune/peu commune/rare/légendaire/suprême = 普通/少见/稀有/传说/至尊宝石；
// 规则按游戏源码 Under：宝石键 = 属性:档位，档位 = 物种稀有度（5→4，其余夹到 0..3）；升到 r+1 阶要 r+1 颗，任一自身属性同档宝石可混用，要 100 级，升完回 5 级。
const GEMZ=['普通宝石','少见宝石','稀有宝石','传说宝石','至尊宝石'];
const TYPE_ORDER=['normal','fire','water','grass','electric','ice','fighting','poison','ground','flying','psychic','bug','rock','ghost','dragon','dark','steel','fairy'];
const TRM={};
// 物种打首领的底子：每个首领用所有物种里的最高值归一（攻 × √防，来自 boss.json 的真实战斗系数），再对全部首领取平均。只按数据算一次。
function speciesBossVal(){if(TRM.valD===D.boss&&TRM.val)return TRM.val;const cand=(D.boss&&D.boss.cand)||{};const nB=((D.boss&&D.boss.bosses)||[]).length;const mx=new Array(nB).fill(0);
  for(const id in cand){const r=cand[id];for(let b=0;b<nB;b++){const x=r[b];if(!x)continue;const v=x[0]*Math.sqrt(x[1]);if(v>mx[b])mx[b]=v}}
  const val={};for(const id in cand){const r=cand[id];let s=0;for(let b=0;b<nB;b++){const x=r[b];if(x&&mx[b]>0)s+=x[0]*Math.sqrt(x[1])/mx[b]}val[id]=nB?s/nB:0}
  TRM.val=val;TRM.valD=D.boss;return val}
const pw=(id,m,o)=>{const v=speciesBossVal()[id]||0;const s=C.statMult(m,SH,o||{});return v*s*s};
// 全能：直接用首领页同一份后台配队结果（同一个战斗模型），数每只宝可梦进了几个首领的推荐队、其中几个能打赢（胜率 ≥ 50%）
function allroundData(){const L=bossList();const open=L.filter(b=>!b.cleared&&b.model);const per=new Map();let done=0;
  for(const b of open){const p=availableBoss674(b.plan);if(!p?.team?.length||bossNote674(p))continue;done++;const win=p.win;
    for(const m of p.team.slice(0,b.size)){if(!m)continue;let e=per.get(m.u);if(!e){e={m,win:[],lose:[]};per.set(m.u,e)}(win>=0.5?e.win:e.lose).push({b,win})}}
  const list=[...per.values()].map(e=>({...e,n:e.win.length,p:pw(e.m.i,e.m)})).sort((a,b)=>b.n-a.n||b.lose.length-a.lose.length||b.p-a.p);
  return {list,done,total:open.length}}
// 分属性：每个物种取你手里最强的那只；主推按练满（100 级、5 阶）后的打首领能力排，同时给出现在最能打的和图鉴里更强但还没有的
// Only suppress redundant shopping/training prompts. Preserve actual battle
// results, stronger variants, other type coverage and the complete score list.
function megaCoverage(){
  if(TRM.coverageSnap===SNAP)return TRM.coverage;
  const map=new Map(),sp=D.species.sp;
  for(const m of SNAP.mons){
    const form=sp[m.i];
    if(!form?.m||!form.b||m.w==='pension')continue;
    const key=+form.b;
    if(!map.has(key))map.set(key,[]);
    map.get(key).push({shiny:m.s,types:form.t,pot:pw(m.i,m,{level:100,rank:5})});
  }
  TRM.coverageSnap=SNAP;TRM.coverage=map;
  return map;
}
function coveredBase(id,mon,type){
  const upgrades=megaCoverage().get(+id);
  if(!upgrades)return false;
  const types=type?[type]:D.species.sp[id]?.t||[];
  const pot=mon?pw(id,mon,{level:100,rank:5}):speciesBossVal()[id];
  return !!pot&&upgrades.some(up=>up.pot>=pot&&(!mon?.s||up.shiny)&&
    types.every(t=>up.types.some(u=>u.toLowerCase()===t.toLowerCase())));
}
function typeData(){if(TRM.typSnap===SNAP&&TRM.typ)return TRM.typ;const val=speciesBossVal();const sp=D.species.sp;const best={};
  for(const m of SNAP.mons){const s=C.statMult(m,SH);if(!best[m.i]||s>best[m.i].s)best[m.i]={m,s}}
  if(TRM.species!==sp){
    TRM.byType=new Map(TYPE_ORDER.map(type=>[type,[]]));
    for(const id in sp)for(const type of new Set(sp[id].t||[]))TRM.byType.get(type.toLowerCase())?.push(id);
    TRM.species=sp;
  }
  const out=TYPE_ORDER.map(t=>{const own=[],ids=TRM.byType.get(t);for(const k of ids){if(!best[k])continue;const v=val[k]||0;if(!(v>0))continue;const {m,s}=best[k];own.push({m,v,now:v*s*s,pot:pw(k,m,{level:100,rank:5})})}
    own.sort((a,b)=>b.pot-a.pot||b.now-a.now);const nowBest=own.reduce((bestNow,row)=>!bestNow||row.now>bestNow.now?row:bestNow,null);
    const topV=own.length?own[0].v:0;let dex=null;for(const k of ids){const s=sp[k];if(best[k]||s.m||coveredBase(k,null,t))continue;const v=val[k]||0;if(v>topV*1.08&&(!dex||v>dex.v))dex={i:+k,v,L:!!s.L}}
    const picks=own.filter(({m})=>(m.l<100||m.r<5)&&!coveredBase(m.i,m,t)).slice(0,3);
    return {t,z:TYPEZ[t],own,picks,top:own[0]||null,alt:own.slice(1,3),nowBest,dex,n:own.length}});
  TRM.typ=out;TRM.typSnap=SNAP;return out}
// 石头（宝石）用法：5 档各一块，按你手里该档宝石颗数从多到少排（同数再看未敲开的同档晶洞）
function gemGuide(ar){const U=SNAP.under||{};const gems=U.gems||{};const geo=U.geodes||[];const sp=D.species.sp;const inAll=new Map(((ar&&ar.list)||[]).map(e=>[e.m.u,e.n]));
  const tiers=Array.from({length:5},()=>[]);
  for(const mon of SNAP.mons)if(mon.w!=='pension'&&mon.r<5&&!mon.pickType735&&!coveredBase(mon.i,mon))tiers[gemTierOf(mon.i)]?.push(mon);
  const blocks=[0,1,2,3,4].map(t=>{const byType={};let n=0;for(const [k,v] of Object.entries(gems)){const p=String(k).split(':');if(+p[1]!==t||!(+v>0))continue;byType[p[0]]=(byType[p[0]]||0)+(+v);n+=+v}
    const by={};for(const m of tiers[t]){const ts=[...new Set(((sp[m.i]||{}).t||[]).map(x=>String(x).toLowerCase()))];const have=ts.reduce((a,ty)=>a+(+gems[ty+':'+t]||0),0);const need=m.r+1;
      const c={m,ts,have,need,ready:m.l>=100&&have>=need,enough:have>=need,boss:inAll.get(m.u)||0,v:pw(m.i,m,{level:100,rank:m.r+1})};const o=by[m.i];
      if(!o||(c.ready&&!o.ready)||(!(o.ready-c.ready)&&(c.boss>o.boss||c.boss===o.boss&&c.v>o.v)))by[m.i]=c}
    const cands=Object.values(by).sort((a,b)=>(b.ready-a.ready)||(b.boss-a.boss)||(b.enough-a.enough)||(b.v-a.v));
    return {t,name:GEMZ[t],n,g:+geo[t]||0,byType,cands,top:cands.slice(0,3)}});
  return blocks.sort((a,b)=>b.n-a.n||b.g-a.g||b.t-a.t)}
function allroundCard(ar){const top=ar.list.filter(e=>e.n>0).slice(0,10);
  const prog=ar.done<ar.total?(progFor(['boss'],'正在后台算首领配队')||'')+'<p class="sub">已统计 '+ar.done+' / '+ar.total+' 个首领 <button data-score-boss>补算配队</button></p>':'';
  const row=(e,i)=>{const names=e.win.map(x=>x.b.title);const sh=names.slice(0,8).map(x=>'<i class="arb">'+esc(x)+'</i>').join('')+(names.length>8?'<i class="arb more">+'+(names.length-8)+'</i>':'');
    return '<div class="ar-row"><span class="ar-n">'+(i+1)+'</span><div class="ar-b">'+monTag(e.m)+'<div class="ar-c"><b>能胜任 '+e.n+' 个首领</b>'+(e.lose.length?'<small>（另有 '+e.lose.length+' 个也在推荐队里但还打不过）</small>':'')+'</div><div class="arbs">'+sh+'</div></div></div>'};
  return '<section class="card ar-card" id="pcp-allround"><h3>🛡️ 多个首领都能用的成员</h3>'+prog+(top.length? '<div class="ar-list">'+top.slice(0,3).map(row).join('')+'</div>'+(top.length>3?'<details data-fold="boss-list"><summary>其余 '+(top.length-3)+' 只</summary>'+top.slice(3).map((entry,index)=>row(entry,index+3)).join('')+'</details>':''):'<p class="sub">'+(ar.done?'你现在的推荐队里还没有能稳定打赢首领的宝可梦，先按上面「先培养谁」练。':'首领配队还没算出来。')+'</p>')+
  '<details class="why"><summary>怎么算的</summary><p class="sub">直接用「战斗 › 首领 / 团体战 / 宝可方块」页面同一份后台配队结果（同一个战斗模型），统计每只宝可梦出现在几个还没打完的首领的推荐队里，胜率 50% 以上才算「能胜任」。越靠前的越值得优先练满，不用每个首领单独练一队。</p></details></section>'}
pcpAppBus588.on(document,'toggle',event=>{
    const element=event.target;
    if(!element.isConnected||!element.matches?.('details.ty-c[data-fold]'))return;
    const body=element.querySelector('.type-body');
    if(!body||body.childElementCount||!element.open)return;
    const group=typeData().find(entry=>'type-'+entry.t===element.dataset.fold);
    if(!group)return;
    const picks=group.picks;
    const rows=picks.map(({m,now,pot})=>`<div class="train-pick">${monTag(m)}<small>首领能力 ${now.toFixed(3)} → <b>${pot.toFixed(3)}</b> · ${m.l<100?`再练 ${100-m.l} 级`:`升至 ${m.r+1} 阶`}</small>${trainingScoreText(m)}</div>`);
    const missing=group.dex?`<button class="chip" ${jumpOf(group.dex.i,'catch')}>去获得 ${esc(nm(group.dex.i))} ↗</button>`:'';
    body.innerHTML=`${rows.join('')}${group.nowBest?`<p class="sub">当前最强：${esc(nm(group.nowBest.m.i))} · ${group.nowBest.now.toFixed(3)}</p>`:''}${missing}`;
},true);
function typeCard(td){
  const cell=group=>{
    const pick=group.picks[0];
    return `<details class="ty-c" data-fold="type-${group.t}"><summary><b>${esc(group.z)}</b> · ${pick?esc(nm(pick.m.i))+' → '+pick.pot.toFixed(3):group.n?'暂无优先项':'暂无持有'}</summary><div class="type-body"></div></details>`;
  };
  return `<section class="card ty-card" id="pcp-bytype"><h3>属性推荐</h3><p class="sub">按 100 级 5 阶的首领能力排序</p><div class="ty-grid">${td.map(cell).join('')}</div><details class="why"><summary>首领能力怎么算？</summary>每位首领分别按攻击 × √防御系数与最高值比较，再取平均并计入个体倍率。与巨人洞窟实力分分开计算。</details></section>`;
}
function gemCard(blocks){const blk=x=>{const types=Object.entries(x.byType).sort((a,b)=>b[1]-a[1]);const tl=types.slice(0,5).map(([k,v])=>esc(TYPEZ[k]||k)+' '+v).join('、')+(types.length>5?' 等 '+types.length+' 种属性':'');
    const scope=x.t===4?'只用于至尊级（超级进化最高档）宝可梦':'用于稀有度为「'+GT[x.t]+'」的宝可梦';
    const fuse=x.t<2?'同属性 3 颗'+GEMZ[x.t]+'可以合成 1 颗'+GEMZ[x.t+1]+'。':'';
    const who=x.top.length?'<ol class="gem-who">'+x.top.map(c=>{const tz=c.ts.map(t=>TYPEZ[t]||t).join('或');const relv=C.hours(C.xpTo({l:5,x:0,r:c.need},100),false);
      const st=c.ready?'<b class="ok">现在就能升</b>':c.m.l<100?'先练到 100 级（现在 '+c.m.l+' 级）':'还差 '+(c.need-c.have)+' 颗';
      return '<li>'+monTag(c.m)+'<div class="gem-why">升到 '+c.need+' 阶要 '+c.need+' 颗'+esc(tz)+'·'+x.name+'（你有 '+c.have+' 颗）· '+st+(c.boss?' · 在 '+c.boss+' 个首领的推荐队里':'')+'<br><small>升阶能力 ×1.15，回到 5 级后重练满约 '+relv.toFixed(0)+' 小时</small></div></li>'}).join('')+'</ol>':'<p class="sub">你手里没有需要'+x.name+'、还没到 5 阶的宝可梦。'+(x.n?'这些宝石先留着'+(fuse?'，或者合成上一档':'')+'。':'')+'</p>';
    return '<details data-fold="gem-'+x.t+'" class="gem-blk t'+x.t+'"><summary class="gem-h"><b>'+x.name+'</b><span class="gem-n">'+x.n+' 颗</span>'+(x.g?'<small>另有 '+GEODES_ZH[x.t]+' '+x.g+' 个没敲开</small>':'')+'</summary><p class="gem-s">'+(x.n?'按属性：'+tl+'。':'现在一颗也没有。')+scope+'，属性要和宝可梦自己的任一属性相同。'+fuse+'</p>'+who+'</details>'};
  return '<section class="card gem-card" id="pcp-gems"><h3>宝石分配</h3>'+blocks.map(blk).join('')+'<details class="why"><summary>规则</summary><p class="sub">按游戏源码：宝可梦 100 级才能升阶，从 r 阶升到 r+1 阶要 r+1 颗和它稀有度同档、属性相同的宝石（双属性两种可以混用），最高 5 阶，每阶能力 ×1.15，升完回到 5 级。晶洞敲开会得到同档或更高档的宝石，属性随机。库存只计已开出的宝石，不含晶洞。优先顺序：现在就能升的 → 在更多首领推荐队里的 → 宝石已经够的 → 升阶后更强的。</p></details></section>'}
function trainPlus(){const t0=performance.now();let ar={list:[],done:0,total:0};try{ar=allroundData()}catch(e){console.warn(e)}
  const td=typeData(),gb=gemGuide(ar);window.PCP_TRAIN_LAST={ms:performance.now()-t0,ar:{done:ar.done,total:ar.total,top:ar.list.slice(0,10).map(e=>({u:e.m.u,i:e.m.i,n:e.n,bosses:e.win.map(x=>x.b.bid)}))},types:td.map(x=>({t:x.t,z:x.z,top:x.top&&x.top.m.i,n:x.n})),gems:gb.map(x=>({t:x.t,name:x.name,n:x.n,g:x.g,top:x.top.map(c=>c.m.i)}))};
  return {ar,td,gb,html:allroundCard(ar)+typeCard(td)+gemCard(gb)}}
pcpAppBus588.on(document,'click',event=>{
  if(!event.target.closest?.('[data-score-boss]')||!SNAP||!window.PCP_CACHE||document.hidden)return;
  const jobs=PCJ.allJobs(SNAP,D.guides).filter(j=>j.k==='boss'&&j.size!==10).map(j=>({...j,noUps:1,splitAlt:1}));
  PCP_CACHE.schedule(SNAP,D.guides,D.meta,(window.PCP_VERSION||'0')+'|calc-stage4-start1',{jobs});
});
window.PCP_TRAIN={speciesBossVal,allroundData,typeData,gemGuide,trainPlus};

let trainingView='endgame';
const trainingMain567={endgame:'🏆 终极毕业',resources:'🍬 喂糖与宝石',advanced:'📊 进阶明细'};
const trainingAdv567={scores:'评分',plan:'路线',types:'属性',boss:'通用'};
const trainingViews={...trainingMain567,...trainingAdv567,feed:'喂糖与宝石',gems:'宝石'};
if(window.PCEndgameView565)PCEndgameView565.openFromPlanner=()=>{TAB='lv';trainingView='endgame';MAINHTML=null;render();window.scrollTo(0,0)};
pcpAppBus588.on(document,'click',e=>{
  const btn=e.target.closest?.('[data-training]');
  if(!btn||TAB!=='lv')return;
  const next=btn.dataset.training==='advanced'?(trainingAdv567[trainingView]?trainingView:'scores'):btn.dataset.training;
  if(next===trainingView)return;
  trainingView=next;
  if(!fullRun&&window.PCP_CACHE&&(PCP_CACHE.busy||PCP_CACHE.pendingArgs))(PCP_CACHE.cancel||PCP_CACHE.stop)();
  scheduleVisible(true);render();window.scrollTo(0,0);
});
function leveling(){
  const isRes=trainingView==='resources'||trainingView==='gems'||trainingView==='feed';
  const isAdv=!!trainingAdv567[trainingView];
  const tabs=`<div class="train-nav" role="group" aria-label="培养建议">${Object.entries(trainingMain567).map(([id,label])=>{
    const on=id==='resources'?isRes:id==='advanced'?isAdv:id===trainingView;
    return `<button data-training="${id}" aria-pressed="${on}">${label}</button>`;
  }).join('')}</div>`+(isAdv?`<div class="train-sub567" role="group" aria-label="进阶明细">${Object.entries(trainingAdv567).map(([id,label])=>
    `<button data-training="${id}" aria-pressed="${id===trainingView}">${label}</button>`).join('')}</div>`:'');
  switch(trainingView){
    case 'endgame':return tabs+'<section class="card" id="endgame565-card"></section>'+(window.PCPStore569?PCPStore569.renderGlobalCard(SNAP,D,{ugRuns:ugView().runs,ugCurrent:ugView().current}):'');
    case 'resources':
    case 'feed':return tabs+teamLvCard()+gemCard(gemGuide(allroundData()));
    case 'scores':return tabs+'<section class="card" id="score-card"></section>';
    case 'types':return tabs+typeCard(typeData());
    case 'gems':return tabs+gemCard(gemGuide(allroundData()));
    case 'boss':return tabs+allroundCard(allroundData());
    default:return tabs+trainingPlan();
  }
}
function trainingPlan(){const zones=C.ugBiomes();let opts=`<option value="ug:all">地下（全部${zones.length}个区）</option>`+zones.map(b=>`<option value="ug:${b}">地下：${BIOME[b]}</option>`).join('');
  const day=SNAP?.program8?.day===PCP.ugDate()?SNAP.program8.bosses:{};
  opts+=Object.values(day).map(id=>`<option value="boss:${id}">今日团体战：${esc(nm(id))}</option>`).join('')+D.guides.megaRaids.map(b=>`<option value="boss:${b.foe}">超级团体战：${esc(b.zh)}</option>`).join('')+Object.keys(D.guides.legends).filter(id=>C.bossIdx(+id)>=0).map(id=>`<option value="boss:${id}">传说：${esc(nm(id))}</option>`).join('');
  opts=opts.replace(`value="${GOAL}"`,`value="${GOAL}" selected`);
  const prog=window.PCP_CACHE?PCP_CACHE.progress():{running:false};
  const waitingForDay=GOAL.startsWith('ug:')&&!ugView().current;
  let data=waitingForDay?null:lvData(GOAL);
  if(!waitingForDay&&!data&&window.PCP_CACHE&&!PCP_CACHE.progress().running&&!PCP_CACHE.failed){scheduleVisible()}
  const list=(data||[]).map(x=>({...x,m:monBy(x.u)})).filter(x=>x.m);
  const good=list.filter(x=>x.g>0.0005).sort((a,b)=>b.g-a.g);
  const priority=[];
  for(const x of good)if(GOAL.startsWith("ug:")||!coveredBase(x.m.i,x.m)){
    priority.push(x);
    if(priority.length===3)break;
  }
  const top=priority[0];
  const joint=GOAL==='ug:all'&&!waitingForDay?cacheGet('ugday')?.res:null;
  const budget=joint&&investment106(joint,PCP.ugGoal(SNAP));
  if(top&&!budget)advise105(nm(top.m.i)+' · '+(top.mode==='rank'?'优先升阶':'优先练级'),'按当前培养目标比较可提升的收益。');
  let h=`<section class="card first-card" id="pcp-first"><h3>📈 先培养谁</h3><label>先为哪件事培养：<select id="goal">${opts}</select></label>`;
  if(budget)h+=budget;
  else if(waitingForDay)h+='<p class="sub">在游戏里打开地下通道，读到今天的记录后再算个人建议。下方十趟培养路线不是今天的派遣计划。</p>';
  else if(!data)h+=(progFor(['lv'],'正在算练级帮助')||'<p class="sub">正在算练级和升阶帮助…</p>');
  else if(top)h+=`<div class="next-card"><span class="nc-ic">${top.mode==='rank'?'💎':'📈'}</span><div class="nc-b"><div class="nc-t">${chip302(top.m)} · ${lvSentence(top,GOAL)}</div>${priority.length>1?`<div class="nc-s">接着：${priority.slice(1,3).map(x=>chip302(x.m)).join('、')}</div>`:''}</div></div>`;
  else if(good.length)h+='<p>已持有相应的超级形态。普通形态的实测收益见全部培养建议。</p>';
  else h+=`<div class="next-card"><span class="nc-ic">📋</span><div class="nc-b"><div class="nc-t">现有单只宝可梦的练级或升阶没有测到明显提升。${GOAL.startsWith('ug:')?'需要先捕捉、或连续几步培养才见效的路线，看本页下方「🌟 地下培养明细」里的「怎么一步步变强」（已把捕捉和多步培养逐步代进模拟）。':'需要先捕捉或培养新成员的方向，看本页下方「🌟 满培养参考队」里的「培养步骤」。'}</div><div class="nc-s">${lvWhyNone(GOAL,LVMETA)}</div></div></div>`;
  h+=`</section>`;
  if(GOAL.startsWith('ug:'))h+=ugList301();
  h+=trainingTheory(GOAL);
  if(!data)return h;
  if(trainingSuggestions.length!==good.length||trainingSuggestions.some((x,i)=>x.m!==good[i].m||x.g!==good[i].g||x.mode!==good[i].mode)){
    if(document.querySelector('[data-fold="suggestions"][open]'))MAINHTML=null;
  }
  trainingSuggestions=good;
  if(good.length)h+=`<details class="card" data-fold="suggestions"><summary>全部培养建议 · ${good.length} 只</summary><div class="lvlist"></div></details>`;
  h+=`<details class="card why"><summary>看详情</summary><p class="sub">每只宝可梦同时列两种做法：练到 100 级，和升到 5 阶后再练满。每次升阶都需要宝石并回到 5 级。排序按单只培养后的提升；不同宝可梦同时培养的效果不在这个列表内。地下看平均多打几层；首领看模拟胜率。时间分游戏规则估算和最近经验记录实测。</p></details>`;
  return h}
let trainingSuggestions=[];
function fillSuggestions(list,count=12){
  if(!list?.isConnected)return;
  const start=Number(list.dataset.shown||0);
  const group=trainingSuggestions.slice(start,start+count);
  const rows=group.map(x=>{
    const T=levelTimes(x.m);
    return levelRow(x.m,`<span class="lead">${lvSentence(x,GOAL,T)}</span>${lvBoth(x,GOAL,T)}`,T);
  });
  const end=start+group.length;
  list.dataset.shown=end;
  list.querySelector('[data-more-lv]')?.remove();
  if(end<trainingSuggestions.length)rows.push(`<button data-more-lv>更多建议 · 还剩 ${trainingSuggestions.length-end} 只</button>`);
  list.insertAdjacentHTML('beforeend',rows.join(''));
}
pcpAppBus588.on(document,'toggle',e=>{
  if(e.target.open&&e.target.dataset?.fold==='suggestions'){
    const list=e.target.querySelector('.lvlist');
    if(list&&!list.dataset.shown)fillSuggestions(list);
  }
},true);
pcpAppBus588.on(document,'click',e=>{
  const button=e.target.closest?.('[data-more-lv]');
  if(button)fillSuggestions(button.closest('.lvlist'));
});
const SLOTZ=['领队','第 2 位','第 3 位','后排','后排','后排'];
function slotOf(m){const t=SNAP.team||[];const i=t.indexOf(m.u);return {slot:i,buddy:SNAP.buddy===m.u}}
const fh=h=>h<0.05?'不到 3 分钟':h<1?Math.round(h*60)+' 分钟':h<48?h.toFixed(1)+' 小时':(h/24).toFixed(1)+' 天';
let candySnapshot,candyBatch,smartFeed,lastReserveOwner429;
function shareReserve429(){
  candySnapshot=null;
  const owner=owner7();
  if(!owner)return;
  const value=Number(config7().reserve)||0;
  try{
    const storage=(globalThis.browser||globalThis.chrome)?.storage?.local;
    storage?.set({['pcpReserve429-'+owner]:value,['pcpCandyMode441-'+owner]:'yellow'})?.catch?.(e=>report588('reserve.write',e));
    lastReserveOwner429=owner;
  }catch(e){report588('reserve.write',e)}
}
function currentCandy(){
  if(candySnapshot!==SNAP){
    const reserve=Number(config7().reserve)||0;
    smartFeed??=C.smartCandyCache();
    candyBatch=smartFeed(SNAP,D,reserve);
    candyBatch.byUid=new Map(candyBatch.rows.map(row=>[row.uid,row]));
    candySnapshot=SNAP;
  }
  return candyBatch;
}
function candyPlanCard(){
  const reserve=Number(config7().reserve)||0;
  const plan=currentCandy(),{stock,left,lines,rows,promote}=plan;
  const ready=rows.filter(row=>row.ready),later=rows.filter(row=>!row.ready);
  const farm8=ready.length?C.storyBestFarm(SNAP,D.farm,D.live)[0]:null;
  if(TAB==='lv'&&!advice105&&ready.length&&!plan.blocked&&plan.rules.cap>=100)advise105('先看 '+nm(ready[0].id)+' 的用糖方案','已到起喂等级，核对升阶需求再投入。');
  const saving8=ready.map(row=>{
    const m=monBy(row.uid);
    const xp=m&&C.candyXpTo(m,100,plan.rules);
    return xp>0?{xp,id:row.id}:null;
  }).filter(Boolean).sort((a,b)=>b.xp-a.xp);
  const list=entries=>entries.map(row=>`<li><b>${esc(nm(row.id))}${row.shiny?' ✨':''}</b> · ${row.prep?`先用 3 石升 3 阶，回 5 级练到 ${row.prep.start} 级：${C.candyText(row.prep)} → 100 级；`:''}${row.before?'先用 4 石升 4 阶，回 5 级再练 → ':''}${row.rank} 阶 ${row.start} 级起：${C.candyText(row)} → 100 级${row.pay?' → 用 5 石升 5 阶（5 级，经验归零）':row.rank===4?'（尚缺升阶宝石）':''}</li>`).join('');
  const names=entries=>entries.map(entry=>esc(nm(entry.id))).join('、');
  const first=names(promote.filter(entry=>entry.ready)),wait=names(promote.filter(entry=>!entry.ready));
  return `<section class="card candy-plan" data-line="${plan.mode}"><h3>喂糖 · 黄线 · ${ready.length} 只可喂</h3>
    <div class="candy-tiers" aria-label="起喂等级">${lines.map((level,rank)=>`<span>${rank} 阶<b>${level==null?'不喂':level+' 级'}</b></span>`).join('')}</div>
    <div class="stock-line">特大 ${stock.big} · XL ${stock.xl} · 神奇糖果 ${stock.rare}${reserve?'（另留 '+plan.reserve+' 颗）':''} · M ${stock.m} · S ${stock.s}</div>
    ${plan.blocked?'<p>跨区或资料不全，只显示参考线，不分糖。存档过旧时请重新读档。</p>':plan.rules.cap<100?`<p>当前剧情上限 ${plan.rules.cap} 级，暂不分配冲满级用糖。</p>`:`
    ${first?`<p>先升 5 阶，不用糖：${first}（各用 5 颗宝石，升后回到 5 级）。</p>`:''}
    ${wait?`<p class="sub">待补升阶宝石 · ${wait}</p>`:''}
    ${ready.length?'<p class="sub">全队方案优先省神奇糖。详情页一键喂糖只算当前这只，到黄线后按勾选使用神奇糖。</p>':''}
    ${saving8.length&&farm8?.xpPerHour?'<details><summary>喂糖能省多少练级时间</summary><p>按 '+esc(farm8.place)+' 的单只经验估算，不含升阶重练。多人同练时长不可相加。</p>'+saving8.slice(0,6).map(x=>'<p>'+esc(nm(x.id))+' · '+storyFh(x.xp/farm8.xpPerHour)+'</p>').join('')+'</details>':''}
    ${ready.length?`<ol>${list(ready)}</ol>`:''}
    <details data-fold="candy-later"><summary>后续分配 · ${later.length} 只</summary>
    <p class="sub">预案按练到线时经验为零计算，使用前请核对游戏内等级。优先已到线、接近升阶和高种族值的宝可梦。未分配糖果时，建议等级仅供参考。</p>
    <ol>${list(later)}</ol><p>整批后剩余：特大 ${left.big}、XL ${left.xl}、神奇糖果 ${left.rare}、M ${left.m}、S ${left.s}。</p></details>`}</section>`;
}
function currentLog889(log){
  return log?.owner&&log.owner===PCP.ugOwner(SNAP)?log:null;
}
function levelTimes(m){const {slot,buddy}=slotOf(m),batch=currentCandy(),dose=batch.byUid.get(m.u);
  const sim=C.simRate(slot,buddy,batch.rules?.region);const lg=currentLog889(window.PCP_XPLOG);const me=lg?C.measure(lg,m.u,Date.now(),6,batch.rules?.mult):{ok:false};
  const tg=[['g',C.candyLine429(batch,m)],['f',100]];const out={slot,buddy,sim,me,dose,t:{}};
  for(const [k,L] of tg){if(L==null){out.t[k]=null;continue}if(m.l>=L){out.t[k]={done:1,L};continue}const xp=C.candyXpTo(m,L,batch.rules);out.t[k]=xp==null?{L,blocked:true}:{L,xp,hs:xp/sim,hm:me.ok&&me.rate>0?xp/me.rate:null}}return out}
function levelRow(m,why,T=levelTimes(m)){const cs=(k,which)=>{const v=T.t[k];if(v==null)return '<span class="na">不喂</span>';if(v.blocked)return `<span class="na">${v.L} 级暂不可估</span>`;if(v.done)return '<span class="done">已到</span>';const h=which==='s'?v.hs:v.hm;
    if(which==='m'){if(!T.me.ok)return '<span class="na">数据不够</span>';if(!(T.me.rate>0))return '<span class="na">最近没涨经验</span>'}
    return `${fh(h)}<small>到 ${v.L} 级</small>`};
  const pos=(T.slot>=0?SLOTZ[Math.min(T.slot,5)]:'不在队里')+(T.buddy?' · 拍档':'');
  const rate=T.me.ok&&T.me.rate>0?` · 实测 ${(T.me.rate/1e6).toFixed(2)}M/小时`:'';
  const line=(k,nameZ)=>`<div class="lvc-z">${nameZ}</div><div class="lvc-s">${cs(k,'s')}</div><div class="lvc-m">${cs(k,'m')}</div>`;
  return `<div class="lvc"><div class="lvc-h">${monTag(m)}</div>
  <div class="lvc-p">${pos} · 模拟 ${(T.sim/1e6).toFixed(2)}M/小时${rate}${why?'<br>'+why:''}</div>
  <div class="lvg"><div></div><div class="lvg-s">模拟速度<br><small>（规则算的）</small></div><div class="lvg-m">实测速度<br><small>（你真实的进度）</small></div>
  ${line('g','喂糖')}${line('f','到 100 级')}</div>${T.dose?`<p>${T.dose.start} 级起：${C.candyText(T.dose)} → 100 级</p>`:''}</div>`}
function lvPaceOf(m){const P=window.PCP_LVPACE;const x=P&&P.r&&P.r[m.u];if(x&&!x.est&&x.rate>0&&Date.now()-(P.at||0)<30*60000)return {rate:x.rate,src:'recent'};
  const lg=currentLog889(window.PCP_XPLOG);const me=lg?C.measure(lg,m.u,Date.now(),6,currentCandy().rules?.mult):{ok:false};if(me.ok&&me.rate>0)return {rate:me.rate,src:'log'};return null}
const hmZ=h=>{const mm=Math.max(0,Math.round(h*60));if(mm<1)return '不到 1 分';const hh=Math.floor(mm/60),m2=mm%60;return hh?`${hh} 小时${m2?' '+m2+' 分':''}`:`${m2} 分`};
let giantUntil=0,giantOffset=0,giantJob=null,giantRetryKey='',giantViewMode='carry',giantScope='all';
function giantCatchHint(id){
  const sp=D.species?.sp?.[id],base=sp?.b||id;
  const lp=D.legplaces?.[id]||D.legplaces?.[base];
  if(lp&&typeof lp==='string')return lp;
  if(lp?.place)return lp.place;
  const wCh=(D.wild?.ch||[]).find(ch=>(ch.routes||[]).some(r=>Array.isArray(r.sp)&&r.sp.some(x=>+x===id||+x===base)));
  if(wCh)return wCh.label;
  if(sp?.m)return '需对应超级进化石';
  return '';
}
function cancelGiant884(){
  if(!giantJob)return;
  clearTimeout(giantJob.timer);
  giantJob.worker?.terminate();
  giantJob=null;
}
function currentGiantRank(mons,team,force=false){
  const {key,start,group,signature,capture}=window.PCGIANT.soloInput884(SNAP,mons,team,PCP.berryVisible510);
  const same=giantJob?.key===key;
  const resume=same&&giantJob.resume&&giantJob.rank?.partial&&!giantJob.worker?giantJob:null;
  if(!force&&!resume&&same){
    const rank=giantJob.rank;
    return rank&&giantJob.start!==start?{...rank,progressChanged:true}:rank;
  }
  const sameRoster=giantJob?.group===group;
  if(sameRoster&&giantJob.worker&&!force){
    giantJob.queued=true;
    return giantJob.rank&&{...giantJob.rank,queued:true};
  }
  const previous=sameRoster&&giantJob.queued&&!giantJob.rank?.failed?giantJob.rank:null;
  cancelGiant884();
  if(!sameRoster)giantOffset=0;
  if(giantRetryKey!==key||force||resume)giantUntil=Date.now()+29000;
  const job=giantJob={key,group,start:resume?.start??start},cacheKey='pcp-giant-solo-032';
  if(!force&&!resume)try{
    const cached=JSON.parse(localStorage.getItem(cacheKey));
    if(cached?.key===key&&cached.start===start&&cached.rank?.signature===signature&&cached.rank.rows&&!cached.rank.partial)return job.rank=cached.rank;
  }catch(e){report588('giant.read',e)}
  const fail=()=>{
    if(job!==giantJob)return;
    clearTimeout(job.timer);
    job.worker?.terminate();
    job.worker=null;
    if(giantRetryKey!==key&&Date.now()+1800<giantUntil&&(TAB==='giant'||TAB==='lv')&&!document.hidden){
      giantRetryKey=key;
      job.timer=setTimeout(()=>{
        if(giantJob!==job)return;
        giantJob=null;
        if((TAB==='giant'||TAB==='lv')&&!document.hidden)render();
      },1500);
      return;
    }
    job.rank={...job.rank,failed:true};
    if(TAB==='giant'||TAB==='lv')render();
  };
  try{
    const worker=job.worker=spawnWorker588('giant-worker.js','giant');
    const timer=job.timer=setTimeout(()=>{if(job===giantJob&&job.worker){giantRetryKey=key;fail()}},Math.max(0,giantUntil-Date.now()));
    worker.onerror=worker.onmessageerror=fail;
    worker.onmessage=({data})=>{
      if(job!==giantJob||job.worker!==worker||data.signature!==signature)return;
      if(data.pending&&job.rank&&(job.rank.resuming||!data.rows)){
        job.rank.completed=Math.max(job.rank.completed||0,data.completed||0);
      }else job.rank=data.pending&&previous?{...previous,refreshing:true,completed:data.completed||0}:data;
      if(!data.pending){
        worker.terminate();
        job.worker=null;
        clearTimeout(timer);giantRetryKey='';if(!data.partial)try{localStorage.setItem(cacheKey,JSON.stringify({key,start:job.start,rank:data}))}catch(e){report588('giant.write',e)}
      }
      if(document.hidden)return;
      if(TAB==='giant'&&data.pending&&data.completed){
        const progress=document.querySelector('[data-giant-progress]');
        if(progress){progress.textContent=String(job.rank.completed);return}
      }
      if(TAB==='giant'||(TAB==='lv'&&(!data.pending||!data.completed)))render();
    };
    if(resume)job.rank={...resume.rank,pending:true,partial:false,resuming:true};
    else if(previous)job.rank={...previous,refreshing:true};
    job.input=resume?.input||capture();
    worker.postMessage({...job.input,budget:Math.max(1,giantUntil-Date.now()-900),completedRows:resume?[...resume.rank.rows,...resume.rank.adjusted].filter(r=>r.clean!=null):[]});
  }catch{fail()}
  return job.rank;
}
pcpAppBus588.on(document,'click',event=>{
  const vm=event.target.closest?.('[data-giant-mode]');
  if(vm){if(vm.dataset.giantMode!=='box')cancelGiant884();giantViewMode=vm.dataset.giantMode;giantOffset=0;render();return}
  const sc=event.target.closest?.('[data-giant-scope]');
  if(sc){giantScope=sc.dataset.giantScope;giantOffset=0;render();return}
  if(event.target.closest?.('[data-giant-resume]')&&giantJob?.rank?.partial){giantJob.resume=true;render();return}
  if(event.target.closest?.('[data-giant-retry],[data-giant-refresh]')){cancelGiant884();render();return}
  const button=event.target.closest?.('[data-giant-offset]');
  if(button){giantOffset=Number(button.dataset.giantOffset);render()}
});
// scripts/giant-carry.cjs, precomputed to keep the phone idle.
// form, per-passenger XP/h without and with Pomeg, clears without and with.
const carryResults=window.PCGIANT.carryResults;
let carryFruit=false;
pcpAppBus588.on(document,'click',e=>{
  const b=e.target.closest?.('[data-carry-fruit]');
  if(b){carryFruit=b.dataset.carryFruit==='1';render()}
});
function carryTable(){
  const k=carryFruit?2:1;
  const pick=window.PCGIANT?.bestCarry585?.(SNAP,carryFruit);
  if(pick){
    const lead=pick.lead;
    const sub=pick.full?'满培养参考 · 每位学员约 '+(pick.rate/10000).toFixed(1)+' 万经验/小时。':
      '当前可用 '+lead.l+'级'+lead.r+'阶'+(lead.s?'异色':'普通')+' · 满培养参考约 '+(pick.rate/10000).toFixed(1)+' 万经验/小时。';
    advise105('一拖五候选 · '+nm(pick.carry),sub);
  }
  const list=carryResults.slice().sort((a,b)=>b[k]-a[k]).slice(0,10);
  const cell=(r,j)=>`<td style="text-align:right;${j===k?'color:#8ae4c6;font-weight:700':''}">${(r[j]/1e4).toFixed(1)}<br><small>${r[j+2]}/160</small></td>`;
  return `<p>每只学员经验（万/小时） · 通关趟数</p>
    <div class="chips-row">${['不吃果','吃榴石果'].map((v,i)=>`<button class="chip ${k===i+1?'on':''}" aria-pressed="${k===i+1}" data-carry-fruit="${i}">${v}排名</button>`).join('')}</div>
    <table data-rta="1" class="carry86" style="width:100%;font-variant-numeric:tabular-nums"><thead><tr><th>车头</th><th style="text-align:right">不吃果</th><th style="text-align:right">榴石果</th></tr></thead>
    <tbody>${list.map((r,i)=>`<tr><td><details><summary>${i+1} · ${esc(nm(r[0]))}<br><small>吃果 ${r[2]>=r[1]?'+':''}${((r[2]/r[1]-1)*100).toFixed(2)}%</small></summary>不吃 → 吃果<br>群遇 ${r[5]} → ${r[6]}<br>群怪击倒事件 ${r[7]} → ${r[8]}<br>单步多杀 ${r[9]} → ${r[10]}<br>反击 ${r[11]} → ${r[12]}</details></td>${cell(r,1)}${cell(r,2)}</tr>`).join('')}</tbody></table>
    <details><summary>模拟条件与限制</summary><p>23 个候选，每组 160 趟。车头为异色 100 级 5 阶，主攻和速度满糖，满异色图鉴。五只学员每趟从 5 级 5 阶开始。晴天白昼、4 倍速、关闭自动换人，已解锁卡洛斯。按五只学员获得的总经验除以五和总耗时，含失败趟。使用 0.6.232 模拟引擎，计入群怪逐只结算和反击。单步多杀只统计同一步出现多次群怪击倒事件，不能据此判断技能是否造成群体伤害。仅比较 23 个候选，微小差距可能来自随机波动。</p></details>`;
}
function giantPage(){
  let title='<h3>巨人洞窟 · 异色单车头</h3>';
  const globalData=window.PCGIANT_GLOBAL;
  const modeBar=`<div class="chips-row"><button class="chip ${giantViewMode==='carry'?'on':''}" data-giant-mode="carry">一拖五</button><button class="chip ${giantViewMode==='global'?'on':''}" data-giant-mode="global">满培养榜</button><button class="chip ${giantViewMode==='box'?'on':''}" data-giant-mode="box">模拟我的异色</button></div>`;
  if(giantViewMode==='carry')return `<section class="card"><h3>巨人洞窟 · 练级前十</h3>${modeBar}${carryTable()}</section>`;
  if(giantViewMode==='global'&&globalData?.rows?.length){
    const scopeBar=`<div class="chips-row"><button class="chip ${giantScope==='obt'?'on':''}" data-giant-scope="obt">当前游戏可得</button><button class="chip ${giantScope==='all'?'on':''}" data-giant-scope="all">全部形态</button></div>`;
    const allRows=giantScope==='all'?globalData.rows:globalData.rows.filter(r=>r.obtainable);
    const size=30;
    if(giantOffset>=allRows.length)giantOffset=0;
    const bestOwned=new Map();
    for(const m of mons){
      const prev=bestOwned.get(m.i);
      const score=(m.s?1e6:0)+(m.r||0)*1e4+(m.l||0)*10;
      if(!prev||score>prev.score)bestOwned.set(m.i,{m,score});
    }
    const list=allRows.slice(giantOffset,giantOffset+size).map((row,pos)=>{
      const own=bestOwned.get(row.id)?.m||null;
      const hint=own?'已持有 · Lv.'+own.l+' · '+own.r+' 阶':!row.obtainable?'暂未开放':giantCatchHint(row.id)||'未持有';
      const time=row.seconds==null?'未存活通关':row.seconds.toFixed(2)+' 秒';
      return `<div class='giant-row'><span class='giant-l'><b>${giantOffset+pos+1}.</b>${sprImg(row.id,true,'xs')}<span>${esc(nm(row.id))}<br><small>基础分 ${row.base.toFixed(1)} · ${row.atkStat==='atk'?'物攻':'特攻'} + 速度<br>${esc(hint)}</small></span></span><span class='giant-r'>${time}<br><small>存活通关 ${row.clean}/${globalData.trials}</small></span></div>`;
    }).join('');
    const controls=allRows.length?`<p><button data-giant-offset='${giantOffset-size}' ${giantOffset===0?'disabled':''}>上一页</button> ${giantOffset+1}–${Math.min(giantOffset+size,allRows.length)} / ${allRows.length} <button data-giant-offset='${giantOffset+size}' ${giantOffset+size>=allRows.length?'disabled':''}>下一页</button></p>`:'';
    return `<section class='card'>${title}${modeBar}${scopeBar}<p class='sub'>Lv.100 · 5 阶 · 满异色图鉴 · 双满糖 · 其余 5 格空<br>晴天白昼 · 4 倍速 · 各 ${globalData.trials} 趟 · v${esc(globalData.gameVersion)}</p>${controls}<div class='dex-list'>${list}</div>${controls}</section>`;
  }
  const mons=SNAP?.mons?.filter(mon=>mon.s&&!mon.godAway736&&(mon.w==='box'||mon.w==='candy'))||[];
  if(!mons.length){cancelGiant884();return `<section class='card'>${title}${modeBar}<p>暂无可用异色。</p></section>`}
  const team=[],rank=currentGiantRank(mons,team);
  const retry=`模拟中断。<button data-giant-retry>重试</button>`;
  if(!rank?.rows)return `<section class='card'>${title}${modeBar}<p>${rank?.failed?retry:'正在按当前存档筛选车头…'}</p></section>`;
  const {total,minimum,trials,rows,adjusted=[]}=rank,size=30,trainMinimum=rank.trainMinimum??70;
  if(rank.partial)title+=`<p>已复算 ${rank.completed}/${rows.length+adjusted.length} 只，暂按已完成的排名。<button data-giant-resume>继续剩余候选</button></p>`;
  if(rank.refreshing)title+=`<p>${rank.failed?retry:`正在按当前存档重算（<span data-giant-progress>${rank.completed||0}</span>/${rows.length+adjusted.length}），暂显上次同阵容结果。`}</p>`;
  if(rank.queued)title+='<p>存档有变化，本轮结束后自动更新。</p>';
  if(rank.progressChanged)title+='<p>野生进度或经验已变化，榜单沿用本轮开始时的存档。<button data-giant-refresh>按当前进度重算</button></p>';
  const result=row=>row.clean==null?'待模拟':row.clean?`均时 ${row.seconds.toFixed(2)} 秒`:'无全程存活通关样本';
  const stats=row=>row.clean==null?'':`<br><small>存活通关 ${row.clean}/${trials} · 车头倒下 ${row.down} 次<br>全队通关 ${row.wins}/${trials}</small>`;
  const list=rows.slice(giantOffset,giantOffset+size).map((row,position)=>{
    const mon=mons[row.index];
    const label=`${esc(row.name)}${mon.s?' ✨异色':' · 普通'}${mon.u===team[0]?' · 当前车头':''}`;
    return `<div class='giant-row'><span class='giant-l'><b>${giantOffset+position+1}.</b>${sprImg(mon.i,!!mon.s,'xs')}<span>${label}<br><small>存档 #${row.index+1} · Lv.${mon.l} · ${mon.r} 阶<br>实力分 ${row.power.toFixed(2)} · 培养分 ${row.training?.toFixed(2)??'—'}%</small></span></span><span class='giant-r'>${result(row)}${stats(row)}</span></div>`;
  }).join('');
  const controls=rows.length?`<p><button data-giant-offset='${giantOffset-size}' ${giantOffset===0?'disabled':''}>上一页</button> ${giantOffset+1}–${Math.min(giantOffset+size,rows.length)} / ${rows.length} <button data-giant-offset='${giantOffset+size}' ${giantOffset+size>=rows.length?'disabled':''}>下一页</button></p>`:``;
  return `<section class='card'>${title}${modeBar}<p>${rank.pending?rank.failed?retry:'已模拟 <span data-giant-progress>'+(rank.completed||0)+'</span>/'+rows.length:'入选 '+rows.length+' / '+total+' 只'} · 当前培养 · 晴天白昼 · 4 倍速</p>${controls}<div class='dex-list'>${list}</div>${controls}</section>`;
}
function teamLvCard(){const list=(SNAP.team||[]).slice(1).map(monBy).filter(Boolean);if(!list.length)return coach7()+candyPlanCard();
  const full=list.filter(m=>m.l===100),pending=list.filter(m=>m.l!==100);
  const finished=completed441('levels',full.length+' 只满级',full.map(m=>`<div>${sprImg(m.i,m.s,'sm')}${esc(nm(m.i))}${m.s?' ✨':''} · 100 级 · ${m.r} 阶</div>`).join(''));
  if(!pending.length)return coach7()+candyPlanCard()+finished;
  const batch123=[];let anyEst=false;const rows=pending.map(m=>{const T=levelTimes(m);const pc=lvPaceOf(m);const rate=pc?pc.rate:T.sim;const est=!pc;if(est)anyEst=true;batch123.push({t:T.t,rate});
    const cell=(k,c)=>{const v=T.t[k];if(v==null)return `<td class="tl ${c} na">不喂</td>`;if(v.blocked)return `<td class="tl ${c} na">${currentCandy().rules?.cap<v.L?'上限 '+currentCandy().rules.cap+' 级':'待同步'}</td>`;if(v.done)return `<td class="tl ${c} ok">${k==='f'?'已满级':'已达标'}</td>`;return `<td class="tl ${c}"><b>${rate>0&&Number.isFinite(rate)?hmZ(v.xp/rate):'待测速'}</b><small>到 ${v.L} 级</small></td>`};
    return `<tr><td class="tl-m"><div class="tlm">${sprImg(m.i,m.s,'sm')}<span><b>${esc(nm(m.i))}</b><small>${m.l} 级 · ${m.r} 阶${T.buddy?' · 拍档':''}</small><small>${T.dose?'已分糖':'仅参考'}</small></span></div></td>${cell('g','g')}${cell('f','f')}<td class="tl-src">${est?'<span class="est">按规则估</span>':pc.src==='recent'?'最近几场':'最近几小时'}</td></tr>`}).join('');
  const together=['g','f'].map(k=>{
    const group=k==='g'?batch123.filter(r=>r.t.g!=null):batch123;
    if(!group.length)return '<p>黄线 · 暂无可用的乘客等级</p>';
    const x=PCDecisions.trainingHours(group,k);
    const label=k==='g'?'喂糖':'100 级';
    if(!x.n)return '<p>'+label+' · '+(x.blocked?x.blocked+' 只待确认上限、门槛或速度':k==='g'?'适用的乘客都已到线':'全队已达到')+'</p>';
    return '<p><b>'+label+' · '+x.n+' 只</b>　同时练 '+hmZ(x.parallel)+'，逐只练 '+hmZ(x.sum)+
      (x.n>1?'，约省 '+hmZ(x.sum-x.parallel):'')+(x.blocked?'。另有 '+x.blocked+' 只数据不足，未计入':'')+'</p>';
  }).join('');
  return coach7()+candyPlanCard()+`<section class="card tlv" data-line="${currentCandy().mode}"><h3>队伍练级</h3>${together}<p class="sub">按当前站位、拍档和各自速度不变比较，同时练取最慢一只，逐只练累加。喂糖算到建议等级。实测速率包含期间捕捉和停顿，规则估算不另计捕捉、换队或找怪时间。</p><div class="candy-scroll"><table class="tlt"><thead><tr><th></th><th><i class="dot g"></i>黄线</th><th>满级</th><th>速度</th></tr></thead><tbody>${rows}</tbody></table></div>
  ${anyEst?'<details data-fold="speed"><summary>估算条件</summary>关动画、开凰梨果、在线、不跳过阿戴克、关自动换人。</details>':''}${finished}</section>`}
// 总览上的「快到线了」小条：队伍里（或最近实测在涨经验）的宝可梦，下一个要到的线
function levelStrip(){
  const data=lvData(GOAL);
  if(!data)return '<section class="card strip"><h3>培养进度</h3><p class="sub">计算中…</p></section>';
  const gain=new Map(data.filter(x=>x.g>0.0005).map(x=>[x.u,x]));
  const candidates=SNAP.mons.filter(m=>m.l<100&&gain.has(m.u)).sort((a,b)=>gain.get(b.u).g-gain.get(a.u).g);
  const rows=[];
  for(const m of candidates){
    if(coveredBase(m.i,m))continue;
    const T=levelTimes(m);
    const v=T.dose&&T.t.g&&!T.t.g.done&&!T.t.g.blocked?T.t.g:T.t.f;
    if(!v||v.done||v.blocked)continue;
    const gx=gain.get(m.u);
    rows.push(`<div class="strip-i">${monTag(m)}<div class="strip-t">
      <b>${m.l} → ${v.L} 级 · ${v.hm!=null?fh(v.hm):'预计 '+fh(v.hs)}</b>
      ${meter(m.l,v.L,'当前等级与目标等级')}
      <details data-fold="gain-${esc(m.u)}"><summary>培养收益</summary>${lvSentence({...gx,m},GOAL,T)}</details>
    </div></div>`);
    if(rows.length===5)break;
  }
  return `<section class="card strip"><h3>培养进度 · ${esc(goalName(GOAL))}</h3>${rows.join('')||'<p class="sub">暂无推荐</p>'}</section>`;
}
function goalName(g){if(g==='ug:all')return `地下全部 ${C.ugBiomes().length} 个区`;if(g.startsWith('ug:'))return '地下'+(BIOME[g.slice(3)]||'');if(g.startsWith('boss:'))return nm(+g.slice(5));return g}

// ---------- 超级石（图鉴格子）----------
let MSEL=null;
/* 白天/夜晚：游戏源码 DAYTIME（bundle）——早上从 8 点、白天从 10 点、夜晚从 20 点；野生判定里早上算作白天。
   这里的钟点按北京时间（与 weather-7d.json 的 bj/hour 一致）。只按白天/夜晚拼连续时段；有天气要求的石头另看推荐路线。 */
const DAYRULE={morning:8,day:10,night:20,src:'游戏源码 DAYTIME + weather-7d.json（北京时间 hour）'};
function phaseAt(h){h=((h%24)+24)%24;return (h>=DAYRULE.night||h<DAYRULE.morning)?'night':(h>=DAYRULE.day?'day':'morning')}
function wildPhase(h){const p=phaseAt(h);return p==='morning'?'day':p}
function tagsOfStone(s){
  // A species can appear in additional weather without dropping its stone.
  if(s.when)return new Set([s.when]);
  const spots=D.route?.r?.[s.k]?.filter(r=>r.kind==='spot');
  if(spots?.length&&spots.every(r=>r.when))return new Set(spots.map(r=>r.when));
  const t=new Set();for(const sp of s.spots||[])for(const f of sp.f||[])for(const w of (f.w||[])||[])t.add(w);return t}
// 把一天里能刷的小时并成连续段；跨午夜的夜晚（20:00 到第二天 08:00）并成一段，不再从 00:00 起写成两段
function todRanges(on,want){const night=want.has('night')&&!want.has('day'),day=want.has('day')&&!want.has('night');
  const z=h=>String(h%24).padStart(2,'0')+':00';
  if(night)return [{a:20,b:32,label:'每晚 20:00 到第二天早上 08:00'}];
  if(day)return [{a:8,b:20,label:'每天 白天 08:00–20:00'}];
  const ranges=[];let i=0;while(i<24){if(!on[i]){i++;continue}let j=i;while(j<24&&on[j])j++;ranges.push({a:i,b:j,label:`每天 ${z(i)}–${z(j)}`});i=j}return ranges}
function availRanges(s,hour){const tags=tagsOfStone(s);const times=[...tags].filter(x=>x==='day'||x==='night');
  const weather=[...tags].filter(x=>x!=='day'&&x!=='night');
  if(s.cat?.includes('chapter_raid')&&!s.spots?.length)return {kind:'raid',ranges:[],weather,note:'只靠团体战掉落'};
  // 有的地点不看天气（夜里就行，或者任何时候都行）时，不算“要等天气”
  const freeSpot=!s.when&&(s.spots||[]).some(sp=>(sp.f||[]).some(f=>{const w=f.w||[];return !w.some(x=>x!=='day'&&x!=='night')}));
  if(weather.length&&freeSpot){const times2=times.length?times:['day','night'];
    const want2=new Set(times2.map(x=>x==='morning'?'day':x));const on2=Array.from({length:24},(_,h)=>want2.has(wildPhase(h)));
    const ranges2=todRanges(on2,want2);
    if(want2.size===2)return {kind:'always',ranges:[{label:'全天都可以刷（不限白天夜晚）',live:true}],weather:[]};
    return {kind:'tod',ranges:ranges2,weather:[],live:on2[hour],hour}}
  if(weather.length)return {kind:'weather',ranges:[],weather,note:'要特定天气，请看下面「推荐路线」'};
  if(!times.length)return {kind:'always',ranges:[{label:'全天都可以刷（不限白天夜晚）',live:true}],weather};
  const want=new Set(times.map(x=>x==='morning'?'day':x));
  // 合并一天里满足的小时为连续段
  const on=Array.from({length:24},(_,h)=>want.has(wildPhase(h)));
  const ranges=todRanges(on,want);
  return {kind:'tod',ranges,weather,live:on[hour],hour}}
function stoneForecast(key,now=Date.now(),calendar=stoneSchedule(now)){return calendar?.byKey.get(key)||[]}
// 超级石刷取进度（只读存档里的次数）。n=打倒对应家族的次数，q=地点拾取的次数。


// 超级石判定次数：游戏里家族掉石的计数按「组」记（喷火龙 X/Y 共用 charizardite），拾取点的计数记在 mega.q
const MEGA_TAG={'charizardite-x':'charizardite','charizardite-y':'charizardite'};
const MEGA_GROUP={'charizardite':['charizardite-x','charizardite-y']};
const MEGA_SPOTS=new Set(['gengarite','ampharosite','medichamite','cameruptite','banettite','galladite']);
const SHINY_SPLIT=0.1,SPOT_RATE=0.01,SPOT_GAP=15;
function megaCount(s0){const M=(SNAP&&SNAP.mega)||{};const tag=MEGA_TAG[s0.k]||s0.k;
  const N=M.n||{},Q=M.q||{};
  if(MEGA_SPOTS.has(s0.k))return {n:+(Q[s0.k]||N[s0.k]||0),kind:'spot'};
  return {n:+(N[tag]||N[s0.k]||0),kind:'wild'}}
// 一组里还没集齐（普通、异色至少缺一个）的候选石头数：命中后在这些候选里均分
function megaGroupOpen(s0){const tag=MEGA_TAG[s0.k]||s0.k;const g=MEGA_GROUP[tag]||[s0.k];const M=(SNAP&&SNAP.mega)||{};
  return Math.max(1,g.filter(k=>!(PCP.ownCnt(M,k,false)&&PCP.ownCnt(M,k,true))).length)}
// 再判定 k 次里拿到「某一个颜色」的概率：都没有时命中后 90% 普通 / 10% 异色；已有一个颜色时，命中必给另一个颜色

function megaEMore(p,hasThis,hasOther){if(hasThis)return 0;return (hasOther?1:(1+SHINY_SPLIT))/p}
const fmtB=x=>x>=100?Math.round(x).toLocaleString('zh-CN'):(Math.round(x*10)/10).toLocaleString('zh-CN');
const pctS=p=>p>=0.1?(p*100).toFixed(0)+'%':p>=0.01?(p*100).toFixed(1)+'%':(p*100).toFixed(2)+'%';
function megaSeed(){const s=SNAP&&SNAP.seed;return s&&(s.since!=null||s.id!=null)?s:null}
function megaRoll(){const L=D.live,s=megaSeed();if(!L||!L.key||!s||!window.PCP||!PCP.mkRoll)return null;return PCP.mkRoll(L.key,s.since,s.id)}
function megaPace(){const P=SNAP&&SNAP.pace;if(!P||!P.b||!P.ms)return null;const sec=P.ms/1000/P.b;return (sec>2&&sec<600)?sec:null}
function megaEta(left,perBattle){const sec=megaPace();if(!sec||!left)return '';const t=left*(perBattle||1)*sec;const per10=600/sec;return ` · 按现在速度约 ${fmtDur(t)}（约每 10 分钟 ${Math.round(per10)} 场）`}
// 0.2.9.12 卡片上的「再几次掉」：和详情里的进度条同一套固定序号（只在本机算）；算不出就不写数字
const MCD=new Map();
function spotCard2111(key){
  const L=D.live,S=SNAP;
  if(!L?.spots||!S)return {title:'正在读取地图进度'};
  const check=PCP.stoneCheck(L,key,S);
  const plan=PCP.spotForecast2111(L,key,S,check,S,S.story?.chapter);
  return {...plan,block:check.block};
}
function spotBar2111(plan){
  const bar=plan.progress==null?'':'<div class="mq-bar"><i style="width:'+plan.progress+'%"></i></div>';
  return '<div class="mq-mini">'+bar+'<span>'+esc(plan.title)+'</span></div>';
}
function megaNextOf(s0){if(MEGA_SPOTS.has(s0.k))return null;const R=megaRoll();if(!R)return null;const M=(SNAP&&SNAP.mega)||{};const L=D.live||{};const cnt=megaCount(s0);
  const dk=M.dry?.[s0.k],rn=M.r?.[s0.k]??0,dryKey=Array.isArray(dk)?'invalid':dk&&typeof dk==='object'?typeof dk.n+':'+dk.n+','+typeof dk.s+':'+dk.s:typeof dk+':'+dk;
  const key=[R._seedTag,s0.k,cnt.n,M.nd?.[MEGA_TAG[s0.k]||s0.k],M.qd?.[s0.k],dryKey,typeof rn,rn,L.raidGem,L.raidShiny,!!(M.g||{})[s0.k],!!(M.s||{})[s0.k],JSON.stringify(M.g||{}),JSON.stringify(M.s||{})].join('|');if(MCD.has(key))return MCD.get(key);
  let out=null;try{
  if(+s0.rate){const tag=MEGA_TAG[s0.k]||s0.k;const p=PCP.predictGem(R,'gem:',tag,MEGA_GROUP[tag]||[s0.k],+s0.rate,cnt.n,M,L.shinyFirst||0.1,2,(MEGA_GROUP[tag]||[s0.k]).length*2);const h=p&&(p.hits||[]).find(x=>x.g===s0.k);if(h)out={left:h.left,sh:h.sh,u:'wild'}}
  if(!out){const raid=(L.raids||[]).find(r=>r.key===s0.k);if(raid){const pr=PCP.predictRaid(R,s0.k,rn,raid.gem??L.raidGem??0.03,L.raidShiny??0.1,M,!!raid.shiny,raid.gem!=null);if(pr&&pr.stone)out={left:pr.stone.left,sh:pr.stone.sh,u:'raid'}}}
  }catch(e){out=null}
  if(MCD.size>300)MCD.clear();MCD.set(key,out);return out}
function megaCardCd(r){if(r.done)return '';
  if(MEGA_SPOTS.has(r.s.k))return '<span class="mcd">'+esc(spotCard2111(r.s.k).title)+'</span>';
  const x=megaNextOf(r.s);if(!x)return '';const col=x.sh?'异色':'普通';
  const t=x.u==='raid'?`再赢 ${x.left} 把团体战掉${col}`:`再 ${x.left} 次掉${col}`;
  return `<span class="mcd${x.sh?' sh':''}">⏳ ${t}</span>`}
function megaBarHTML(p){if(!p||!p.next)return '';
  const n=p.dry??p.n,left=p.next.left,total=n+left,pct=Math.min(100,Math.round(n/Math.max(1,total)*100));
  const col=p.next.sh?'✨ 异色':'⚪ 普通';
  const zh=(D.live&&D.live.gz&&D.live.gz[p.next.g])||(D.mega.stones.find(s=>s.k===p.next.g)||{}).zh||p.next.g;
  let after='';if(p.after){after=`<div class="mq-next2">再下一颗：再 ${p.after.left} 次 → ${p.after.sh?'✨ 异色':'⚪ 普通'}</div>`}
  return `<div class="mq-prog"><div class="mq-prog-h"><img class="stn xs" src="${itemUrl(p.next.g)}" alt=""><b>${esc(zh.replace(/进化石$/,'石'))}</b><span class="wchip">${col}</span></div>
    <div class="mq-bar"><i style="width:${pct}%"></i></div>
    <div class="mq-prog-m">${p.dry!=null?'连续未掉':'已判定'} <b>${n}</b> / <b>${total}</b> · 预计再 <b class="hl">${left}</b> 次有效判定掉落</div>${after}</div>`}
function raidPlaceOf(s0,raid){if(s0&&s0.raidCh)return place(s0.raidCh);const src=[...(s0&&s0.src||[]),...(s0&&s0.srcS||[])].join(' ');
  const m=String(src).match(/(关都|城都|丰缘|神奥|合众|卡洛斯)第\d+章「[^」]+」/);if(m)return place(m[0]);
  return '地点暂未确认'}
function raidEta(left,key){if(!(left>0))return {txt:'',est:0};const q=window.PCP_RAID_RATES&&window.PCP_RAID_RATES[key];return q&&q.ms>0?{txt:` · 按最近完整循环约 ${fmtDur(left*q.ms/1000)}`,est:0}:{txt:' · 完整循环时间统计中',est:0}}
function megaRaidBars(s0,raid,R,M,L){
  const odds=PCP.chapterOdds441(raid,M,L);
  if(!odds)return '<p class="sub">团战进度待同步</p>';
  const rn=odds.attempts,rate=raid.gem??L.raidGem??.03;
  const hasN=!!PCP.ownCnt(M,s0.k,false),hasS=!!PCP.ownCnt(M,s0.k,true);const where=raidPlaceOf(s0,raid);
  let h=`<div class="mq-prog raid"><div class="mq-prog-h"><img class="stn xs" src="${itemUrl(s0.k)}" alt="">${esc(s0.zh)} · ${esc(where)}</div><div class="mq-prog-m">已打 <b>${rn}</b> 场（含战败） · 首领异色率 ${+(odds.shiny*100).toFixed(2)}%</div>`;
  for(const sh of [false,true]){
    const next=sh?odds.s:odds.n;
    if(!next)continue;
    const dry=next.dry;
    const pct=n=>+(PCP.raidChance(rate,n,sh,raid.gem!=null)*100).toFixed(3)+'%';
    const progress=next.legacy?'折算 '+dry+' 胜未掉':dry+' 胜未掉'+(dry?' · 上次 '+pct(dry-1):'');
    h+='<div class="mq-next2">'+(sh?'异色':'普通')+'首领 · '+(raid.gem!=null?'胜后固定 ':progress+' · 下次同色胜后 ')+(+(next.rate*100).toFixed(3))+'%</div>';
  }
  if(!R)return h+'</div>';
  const pr=PCP.predictRaid(R,s0.k,rn,rate,L.raidShiny??0.1,M,!!raid.shiny,raid.gem!=null);if(!pr)return h+'</div>';
  const row=(lab,cls,hit,owned)=>{if(owned)return `<div class="mq-raid-row ${cls} got"><div class="mq-prog-h">${lab}</div><div class="mq-prog-m"><span class="gchip up">已经有了 ✓</span></div></div>`;
    if(!hit)return `<div class="mq-raid-row ${cls}"><div class="mq-prog-h">${lab}</div><div class="mq-prog-m">往后 5 万把还没判中（极少见）</div></div>`;
    const pct=Math.min(100,Math.round(rn/Math.max(1,rn+hit.left)*100));const eta=raidEta(hit.left,s0.k);
    return `<div class="mq-raid-row ${cls}"><div class="mq-prog-h">${lab}</div><div class="mq-bar"><i style="width:${pct}%"></i></div>
      <div class="mq-prog-m">预计再赢 <b class="hl">${hit.left}</b> 场掉落${eta.txt}${eta.est?' <span class="sub">（暂无独立计时样本）</span>':''}</div></div>`};
  if(!raid.shiny||hasN)h+=row('⚪ 普通石','mn',pr.nextN,hasN);
  h+=row('✨ 异色石','ms',pr.nextS||(raid.shiny?pr.stone:null),hasS);
  if(hasN&&!hasS)h+=`<div class="mq-next2">已有普通石，后续首领固定异色。异色石有独立未掉落计数，固定掉率关卡除外。</div>`;
  if(pr.stone){const eta=raidEta(pr.stone.left,s0.k);h+=`<div class="mq-next2">按连胜估算 · 再 <b>${pr.stone.left}</b> 场 → ${pr.stone.sh?'✨ 异色':'⚪ 普通'}石${eta.txt} · 输后重算</div>`}
  if(pr.shinyBoss&&!raid.shiny&&!hasN&&!hasS)h+=`<div class="mq-next2">按连续获胜推算，下一场异色首领：再 ${pr.shinyBoss.left} 把</div>`;
  return h+'</div>'}
function megaFarmLine(s0,spotU){const cnt=megaCount(s0);const n=cnt.n;const M=(SNAP&&SNAP.mega)||{};
  const hasN=!!PCP.ownCnt(M,s0.k,false),hasS=!!PCP.ownCnt(M,s0.k,true);
  const isSpot=cnt.kind==='spot';
  const L=D.live||{};const R=megaRoll();
  if(isSpot&&Object.hasOwn(M.wait||{},s0.k))return '<b>💎 '+(M.wait[s0.k]?'异色':'普通')+'石已生成，去拾取点领取。</b>';
  const ic=`<img class="stn xs" src="${itemUrl(s0.k)}" alt="">`;
  // 团体战进度条：只要 live.raids 里有这颗石头就显示（不依赖 raidCh）
  const raid=(L.raids||[]).find(r=>r.key===s0.k);
  let raidHtml='';
  if(raid){raidHtml=megaRaidBars(s0,raid,R,M,L)}
  const wildDrop=(L.drops||[]).some(d=>[].concat(d.gem||[]).includes(s0.k));
  if(raid&&!isSpot&&!wildDrop)return `<div class="mfx"><div class="mfx-h">${ic}<b>掉落进度</b></div>${raidHtml}</div>`;

  if(!isSpot && !(+s0.rate||0) && !raid){return `<div class="mfx"><div class="mfx-h">${ic}<b>掉落进度</b></div><p class="sub">这颗石头不是靠打倒野生宝可梦掉的，没有「打多少次出一颗」的算法，来源看下面的说明。</p>${raidHtml}</div>`}

  let pred=null;
  if(isSpot){
    const plan=spotCard2111(s0.k);
    const note=plan.block||plan.detail||'';
    return '<div class="mfx"><div class="mfx-h">'+ic+'<b>下一颗石头</b></div>'+
      (hasN&&hasS?'两种颜色已齐':spotBar2111(plan)+'<p class="sub">'+esc(note)+'</p><p class="sub">按连续未出次数和递增概率估计。标注「含重进」时计入实测往返，等待天气与拾取另计。</p>')+raidHtml+'</div>';
  }
  if(R){const tag=MEGA_TAG[s0.k]||s0.k;const gems=MEGA_GROUP[tag]||[s0.k];pred=PCP.predictGem(R,'gem:',tag,gems,+s0.rate||0,n,M,L.shinyFirst||0.1,2)}
  let h=`<div class="mfx"><div class="mfx-h">${ic}<b>掉落进度</b><span class="wchip">${isSpot?'📍 拾取点':'⚔️ 打倒野生'}</span></div>`;
  if(!isSpot&&+s0.rate){
    const tag=MEGA_TAG[s0.k]||s0.k,gems=MEGA_GROUP[tag]||[s0.k],dry=PCP.wildGemDry(M,tag,gems,n);
    const stat=PCP.wildGemStats(+s0.rate,dry);
    if(stat)h+=`<div class="mq-next2">连续未掉 ${dry} 次 · 下次有效击败 ${+(stat.chance*100).toFixed(2)}% · 平均再 ${fmtB(stat.mean)} 次 · 90% 在 ${stat.q90} 次内${gems.length>1?'（X/Y 共用组，下一个任意未集齐石）':''}</div>`;
  }
  if(pred&&pred.next){h+=megaBarHTML(pred);h+=`<p class="sub">按本机存档和当前规则预测；掉石后连续未掉计数归零。实际须符合家族、地图、天气和时间条件。</p>`}
  else if(!R)h+='<p class="sub">尚未读取可用存档序号，以上为下一颗任意缺失颜色的概率估计。</p>';
  else h+='<p class="sub">未获得有效预测，或已经集齐。</p>';
  if(raidHtml)h+=raidHtml;
  if(!n&&!isSpot)h+=`<p class="sub">存档里还没有这颗石头的判定次数。只有打倒过对应家族后，游戏才会开始记。</p>`;
  return h+'</div>'}
function megaQueueLoad(){try{return JSON.parse(localStorage.getItem('pcp-mega-q')||'[]')||[]}catch(e){return []}}
function megaQueueSave(q){try{localStorage.setItem('pcp-mega-q',JSON.stringify(q))}catch(e){report588('mega.write',e)}
  try{
    if(window.PCP_MEGAQ_SAVE)window.PCP_MEGAQ_SAVE(q);
    else (globalThis.browser||globalThis.chrome)?.storage?.local?.set({pcpMegaQ:q})?.catch?.(e=>report588('mega.sync',e));
  }catch(e){report588('mega.bridge',e)}}
function windows90(key,now=Date.now(),calendar){
  return stoneForecast(key,now,calendar).filter(x=>x.raid&&x.e>now);
}
function raidButton90(key,slot=windows90(key)[0]?.s){
  const now=Date.now(),end=slot!=null?(PCP.raidEnd445?.(key,slot,SNAP)||slot+3600000):0;
  if(!(slot<=now&&now<end))return '<button type="button" class="pcp-go" data-raid84="'+esc(key)+'">预配队</button>';
  return '<button type="button" class="pcp-go" data-raid90="'+esc(key)+'" data-slot90="'+slot+'">配队开战</button>';
}
pcpAppBus588.on(document,'click',e=>{
  const b=e.target.closest?.('[data-raid90]');if(!b)return;
  e.preventDefault();e.stopPropagation();
  if(pendingTravel)return travelNotice('正在处理上一次操作');
  if(window.parent===window||!window.PCP_TK)return travelNotice('请从游戏内的规划面板开战');
  const key=b.dataset.raid90,slot=Number(b.dataset.slot90),now90=Date.now();
  const end90=Number.isSafeInteger(slot)?(PCP.raidEnd445?.(key,slot,SNAP)||slot+3600000):0;
  if(!Number.isSafeInteger(slot)||now90<slot||now90>=end90||!PCP.raidHour445(key,now90,SNAP))return travelNotice('该场已结束，请刷新日程');
  pendingTravel=setTimeout(()=>{pendingTravel=null;travelNotice('未确认团战结果，请查看游戏')},66000);
  travelNotice('正在核对开放时间和首领…',true);
  window.parent.postMessage({pcp:'raid-go90',key,slot,owner:PCP.ugOwner(SNAP),tk:window.PCP_TK},'*');
},true);
function raidDrop699(key){
  const r=D.live?.raids?.find(r=>r.key===key),M=SNAP.mega,R=megaRoll();
  if(!r||!M||!R)return null;
  return PCP.predictRaid(R,key,M.r?.[key]??0,r.gem??D.live.raidGem??.03,D.live.raidShiny??.1,M,r.shiny,r.gem!=null)?.stone;
}
function raidWinInfo(key,now=Date.now(),calendar){
  const ws=windows90(key,now,calendar);
  const live=ws[0]?.s<=now?ws[0]:null,next=ws.find(w=>w.s>now);
  const bj=stoneClock;
  if(live)return {live:true,key:live.e,txt:`🟢 正在开放 · 到${bj(live.e).slice(6)} 结束`};
  if(next)return {live:false,key:next.s,txt:`🕒 下次开放：${bj(next.s)}`};
  return {live:false,key:Infinity,txt:'时间表里暂时没有接下来的开放时间'}}
function megaRaidOverview(){const L=D.live||{},M=(SNAP&&SNAP.mega)||{},R=megaRoll();const raids=L.raids||[];
  if(!raids.length)return '';
  const now=Date.now(),calendar=stoneSchedule(now);
  const list=raids.filter(r=>(!r.shiny&&!PCP.ownCnt(M,r.key,false))||!PCP.ownCnt(M,r.key,true)).map(raid=>({raid,w:raidWinInfo(raid.key,now,calendar)}));
  if(!list.length)return '';
  for(const x of list){
    const r=x.raid;
    x.left=R?PCP.predictRaid(R,r.key,M.r?.[r.key]??0,r.gem??L.raidGem??.03,L.raidShiny??.1,M,r.shiny,r.gem!=null)?.stone?.left??Infinity:Infinity;
  }
  list.sort((a,b)=>(b.w.live-a.w.live)||(a.w.key-b.w.key)||(a.left-b.left));
  const card=x=>{const raid=x.raid;const s0=stoneOf(raid.key)||{k:raid.key,zh:(L.gz&&L.gz[raid.key])||raid.key,megaZh:''};
    return `<div class="mraid-card${x.w.live&&!x.done?' live':''}"><div class="mraid-when${x.w.live?' now':' soon'}">${x.w.txt} ${raidButton90(raid.key)}</div>${megaRaidBars(s0,raid,R,M,L)}</div>`};
  return `<section class="card"><h3>⚔️ 章节超级团体战进度</h3><p class="sub">只列还缺的石头，按开放时间排序。时间按实测完整循环间隔估算。</p><div class="mraid-grid">${list.map(card).join('')}</div></section>`}
function megaQueuePanel(ranks){
  const M=SNAP.mega||{},L=D.live||{},R=ranks&&megaRoll();
  const miss=(D.mega.stones||[]).filter(s=>{const n=!!PCP.ownCnt(M,s.k,false),sh=!!PCP.ownCnt(M,s.k,true);return !(n&&sh)&&((s.cat||[]).some(c=>/wild|spot|chapter_raid|story/.test(c))||s.rate||s.raidCh||(s.spots||[]).length)});
  const q=megaQueueLoad().filter(x=>miss.some(s=>s.k===x.k));
  const inQ=new Set(q.map(x=>x.k));
  const placeOf=s=>{
    if(ranks?.has(s.k))return ranks.get(s.k)[0]?.label||'当前无可刷路线';
    const sp=(s.spots||[])[0];if(sp&&sp.ch)return place(sp.ch);if(s.raidCh)return '⚔️ '+place(s.raidCh);const src=(s.src||[])[0]||'';const m=String(src).match(/(关都|城都|丰缘|神奥|合众|卡洛斯)第\d+章「[^」]+」/);return m?m[1]:'看详情'};
  const can=s=>{const n=!!PCP.ownCnt(M,s.k,false),sh=!!PCP.ownCnt(M,s.k,true);return n?'只会掉异色':sh?'只会掉普通':'普通和异色都能掉'};
  const destination=s=>{
    const label=placeOf(s);
    if(!ranks)return esc(label);
    const link=L.raids?.some(x=>x.key===s.k)?raidButton90(s.k):travelButton(label);
    return esc(label)+' '+link+' · '+can(s);
  };
  const progress=s=>{
    if(!ranks)return '';
    const cnt=megaCount(s),spot=MEGA_SPOTS.has(s.k);let pred=null;if(R){if(!spot&&+s.rate){const tag=MEGA_TAG[s.k]||s.k;pred=PCP.predictGem(R,'gem:',tag,MEGA_GROUP[tag]||[s.k],+s.rate,cnt.n,M,L.shinyFirst||0.1,2)}}
    const raid=L.raids?.find(r=>r.key===s.k),hit=raid&&megaNextOf(s);
    return spot?spotBar2111(spotCard2111(s.k)):raid?'<small>'+esc(raidWinInfo(s.k).txt)+(hit?' · 再赢 '+hit.left+' 场 · '+(hit.sh?'异色':'普通'):'')+'</small>':pred&&pred.next?`<div class="mq-mini"><div class="mq-bar"><i style="width:${Math.min(100,Math.round((pred.dry??cnt.n)/Math.max(1,(pred.dry??cnt.n)+pred.next.left)*100))}%"></i></div><span>预计再 ${pred.next.left} 次·${pred.next.g!==s.k?esc(D.live?.gz?.[pred.next.g]||pred.next.g)+' ':''}${pred.next.sh?'异色':'普通'}</span></div>`:`<span class="sub">已判定 ${cnt.n}</span>`;
  };
  const rows=q.map((x,i)=>{
    const s=miss.find(t=>t.k===x.k);
    return `<div class="mq-row${i===0?' cur':''}" data-qk="${esc(s.k)}"><img class="stn xs" src="${itemUrl(s.k)}" alt="">
      <div class="mq-main"><b>${esc(s.zh.replace(/进化石$/,'石'))}</b><small>${destination(s)}</small>${progress(s)}</div>
      <div class="mq-ops"><button type="button" data-mq="up" data-i="${i}" ${i?'' :'disabled'}>↑</button><button type="button" data-mq="dn" data-i="${i}" ${i<q.length-1?'':'disabled'}>↓</button><button type="button" data-mq="rm" data-i="${i}">✕</button></div></div>`}).join('');
  const picks=()=>miss.filter(s=>!inQ.has(s.k)).sort((a,b)=>Number(b.cat?.includes('chapter_raid'))-Number(a.cat?.includes('chapter_raid'))).map(s=>`<label class="mq-pick"><input type="checkbox" data-mqadd="${esc(s.k)}"><img class="stn xs" src="${itemUrl(s.k)}" alt=""><span>${esc(s.zh.replace(/进化石$/,'石'))}<small>${destination(s)}</small></span></label>`).join('');
  const more=miss.length-inQ.size;
  const choices=more?panelFold699('mq-add',(q.length?'＋ 添加目标':'刷石排队 · 选择目标')+'（'+more+'）',
    ()=>'<small>'+(ranks?'按队列查看缺石路线。进入游戏后请手动切图、选队和开战。':'可先排队，通关后查看路线。')+'</small><div class="mq-picks">'+picks()+'</div>','mq-add'):'';
  if(!q.length)return '<section class="card mq-card" data-order="刷石排队">'+(choices||'没有尚待排队的目标')+'</section>';
  return `<section class="card mq-card" data-order="刷石排队"><div class="mg-top"><h3 style="margin:0">刷石排队 · ${q.length}</h3><span class="sub">${ranks?'手动路线 · 只读预测':'通关后查看路线'}</span></div>
    <div class="mq-list">${rows}</div>${choices}</section>`}
// 刷取路线（0.2.9）：按游戏源码导出的章节步骤算。在哪一章按地图上的「重新开始」、第几个地点、大约第几场、每轮几成
function paceSec(){const P=SNAP&&SNAP.pace;if(!P||!P.b)return null;const v=P.ms/1000/P.b;return v>2&&v<600?v:null}
function fmtDur(sec){if(sec<3600)return Math.max(1,Math.round(sec/60))+' 分钟';const h=sec/3600;return h<48?(h<10?h.toFixed(1):Math.round(h))+' 小时':(h/24).toFixed(1)+' 天'}
// ===== 0.2.9.2：刷石效率、顺便还能掉、顺路补多颗 =====
const WZH2={rain:'下雨',fog:'起雾',sun:'大晴天',storm:'雷雨',snow:'下雪',gale:'刮大风',blizzard:'暴风雪',sand:'沙暴',ash:'火山灰'};
function condAt(when,ci,name,time,indoor){
  return PCP.stoneMatches(when,ci,name,indoor,time,SNAP.roam,D.wx);
}
function teamIds(){return (SNAP.team||[]).map(monBy).filter(Boolean).map(m=>D.species?.sp?.[m.i]?.b||+m.i)}
function stoneOf(k){return (D.mega.stones||[]).find(s=>s.k===k)}
function missCol(k){const M=(SNAP&&SNAP.mega)||{};return {n:!PCP.ownCnt(M,k,false),s:!PCP.ownCnt(M,k,true)}}
function colTxt(k){const m=missCol(k);return m.n&&m.s?'普通或异色':m.n?'普通':m.s?'异色':''}
// 一条路线在指定时刻、按当前这一轮能打到的范围，期望掉出几颗这颗石头（只算还缺的颜色；团体战不算在同一轮里）
function rock105(t=Date.now()){return PCP.stoneRanks105(SNAP,D.wild,D.live,D.wx,D.route,t)}
function routeP(o,time){if(o.kind==='raid')return 0;const last=o.nodes[o.nodes.length-1];
  if(o.kind==='spot'){const team=teamIds();
    if(!o.team.every(id=>team.includes(+id)))return 0;
    if(o.shadow){
      const first=D.route.r[o.shadow]?.[0],missing=missCol(o.shadow);
      if(first&&(missing.n||missing.s)&&!Object.hasOwn(SNAP.mega?.wait||{},o.shadow)&&first.team.every(id=>team.includes(+id))&&condAt(first.when,o.ci,last.nm,time,last.indoor))return 0;
    }
    if(!condAt(o.when,o.ci,last.nm,time,last.indoor))return 0;
    return D.route.spotRate||.01;
  }
  return PCP.stoneRouteChance(o,time,SNAP.roam,D.wx)}
// 某一章在指定时刻，同一轮里能掉的、还缺颜色的石头（野生 + 拾取；团体战不算）
let routeIndex;
function chapterRoutes(){
  const source=D.route?.r;
  if(routeIndex&&routeIndex.source===source)return routeIndex.rows;
  const rows=new Map();
  for(const [k,arr] of Object.entries(source||{}))for(const o of arr){
    if(o.kind==='raid')continue;
    if(!rows.has(o.ci))rows.set(o.ci,new Map());
    const group=rows.get(o.ci);
    if(!group.has(k))group.set(k,[]);
    group.get(k).push(o);
  }
  routeIndex={source,rows};return rows;
}
function chapterDrops(ci,time,upto){const out=[];
  for(const [k,arr] of chapterRoutes().get(ci)||[]){const mc=missCol(k);if(!mc.n&&!mc.s)continue;
    for(const o of arr){if(o.ci!==ci||o.kind==='raid')continue;if(upto!=null&&o.nodes[o.nodes.length-1].pos>upto)continue;const p=routeP(o,time);if(p>0){out.push({k,o,p});break}}}
  return out}
function extraTxt(ci,time,upto,except){const xs=chapterDrops(ci,time,upto).filter(x=>x.k!==except);if(!xs.length)return '';
  return `<div class="rt-x">顺便还能掉：${xs.map(x=>esc((stoneOf(x.k)||{}).megaZh||x.k)+'（'+colTxt(x.k)+'）').join('、')}</div>`}
function stoneRate108(r){
  if(!r)return '';
  const v=Number(r.score.toPrecision(3));
  if(!r.ms)return '当前掉率粗估 '+v+' 颗 / 百场 · 暂无速度';
  const source=r.observed?'本章近 '+r.observed+' 场':'同队均速估算';
  const cost=r.travel==null?' · 切图未计':r.travel?' · 切图约 '+(r.travel/1000).toFixed(1)+' 秒':'';
  return '当前掉率粗估 '+v+' 颗 / 首小时 · '+source+' '+(r.ms/1000).toFixed(1)+' 秒/场'+cost;
}
function stoneTime108(r,battles){
  return r?.ms?fmtDur((battles*r.ms+(r.travel||0))/1000):'暂无耗时估算';
}
function leftTxt(h){return h<=0?'不到 1 小时':h+' 小时'}
// 顺路补多颗：现在这一小时，每一章同一轮能掉的缺石，按每场期望新石头排前 3
function comboCard(){
  const top=(rock105().joint||[]).slice(0,3);
  if(!top.length)return '';
  return `<section class="card combo"><div class="mfx-h">🔁 <b>顺路补多颗</b><small>野外 · 各家族合计</small></div><ol class="cb-list">${top.map((r,ix)=>`<li class="tap" data-st-jump="${esc(r.ds[0].k)}"><div class="rt-h">${ix+1}. ${esc(r.ch)} ${travelButton(r.ci)} ${ix===0?'<span class="pill ok">效率最高</span>':''}</div>
    <div class="rt-b">${r.ds.map(x=>{const s=stoneOf(x.k),n=s&&megaNextOf(s);if(!n)return `<div data-st-jump="${esc(x.k)}">${esc(s&&s.megaZh||x.k)}：暂无存档预测</div>`;const cnt=megaCount(s),tag=MEGA_TAG[s.k]||s.k,count=PCP.wildGemDry(SNAP.mega,tag,MEGA_GROUP[tag]||[s.k],cnt.n),total=count+n.left,pct=Math.max(0,Math.min(100,100*count/Math.max(1,total)));const perLoop=x.o.kind==='wild'&&x.o.rate?x.p/(x.chance||x.o.rate):1;const eta=stoneTime108(r,Math.ceil(n.left/perLoop)*r.B);return `<div data-st-jump="${esc(x.k)}">${esc(s.megaZh||x.k)}：还差 ${n.left} ${n.u==='wild'?'只':'次'}，下一颗${n.sh?'异色':'普通'} · 预计 ${eta}<progress max="100" value="${pct}" style="display:block;width:100%"></progress></div>`}).join('')}</div>
    <div class="rt-b">≈ ${stoneRate108(r)}<br>打到第 ${r.upto} 个地点后按「重新开始」 · 每轮约 ${r.B} 场 · 按当前掉率估计每百场 <b>${fmtB(r.eff*100)}</b> 颗（掉率会变化）</div></li>`).join('')}</ol><small class="sub">团战、金色问号单独计算。点一条看那颗石头的刷取路线。</small></section>`}
const todZh=t=>String(t).replace(/晚上|夜晚/g,'晚上 20:00–08:00').replace(/白天/g,'白天 08:00–20:00');
function travelButton(value){
  const ch=D.wild?.ch.find(x=>typeof value==='number'?x.i===value:x.label===value);
  if(!ch)return '';
  if(!Number.isInteger(SNAP?.story?.unlocked)||ch.i>SNAP.story.unlocked)return '<small> · 未解锁</small>';
  return `<button type="button" class="pcp-go" data-travel="${ch.i}" aria-label="前往${esc(ch.label)}">📍 前往</button>`;
}
let pendingTravel=null;
function travelNotice(text,persist=false){
  let el=document.getElementById('travel-note');
  if(!el){el=document.createElement('div');el.id='travel-note';el.setAttribute('role','status');document.body.appendChild(el)}
  el.textContent=text;
  clearTimeout(el.hide);if(!persist)el.hide=setTimeout(()=>el.remove(),4000);
}
pcpAppBus588.on(document,'click',e=>{
  const b=e.target.closest('[data-travel]');if(!b||pendingTravel)return;
  if(window.parent===window||!window.PCP_TK)return travelNotice('请从游戏内的规划面板前往');
  pendingTravel=setTimeout(()=>{pendingTravel=null;travelNotice('未收到切图结果，请查看游戏当前章节')},15000);
  travelNotice('正在检查章节和战斗状态…');
  window.parent.postMessage({pcp:'chapter-go',ci:+b.dataset.travel,tk:window.PCP_TK},'*');
});
pcpAppBus588.on(window,'message',e=>{
  if(e.source!==window.parent||e.data?.tk!==window.PCP_TK||e.data.pcp!=='chapter-result')return;
  if(e.data.progress)return travelNotice(e.data.msg,true);
  clearTimeout(pendingTravel);pendingTravel=null;travelNotice(e.data.msg);
});
function routeBlock(s0){const R0=(D.route&&D.route.r&&D.route.r[s0.k])||[];if(!R0.length)return '';const M=(SNAP&&SNAP.mega)||{};const hasN=!!PCP.ownCnt(M,s0.k,false),hasS=!!PCP.ownCnt(M,s0.k,true);
  const m=megaGroupOpen(s0);const ps=paceSec();const time=Date.now();
  const colour=R0.some(x=>x.kind==='raid')?'石头颜色跟首领相同':hasN?'下一颗一定是异色':hasS?'下一颗一定是普通':'掉出来 9 成普通、1 成异色';
  const loopTxt=(p,B)=>{const pp=p/m;return `按当前掉率每轮期望 <b>${+pp.toFixed(3)} 颗</b>（${B} 场），掉率随后随未掉次数变化`};
  const where=n=>`第 ${n.pos} 个地点${n.zh?'「'+esc(n.zh)+'」':''}（这一章第 ${n.from}${n.to>n.from?'–'+n.to:''} 场${n.tr?`，其中 ${n.tr} 场训练家随机插在中间`:''}）`;
  // 效率 = 每场期望掉出这颗石头的数量；同效率时优先可兼刷的路线
  const exact=megaNextOf(s0);const exactText=o=>{if(!exact||exact.u!==o.kind)return '';const p=active105?.find(x=>x.ci===o.ci)?.expected??(active105?0:routeP(o,time));const per=o.kind==='wild'&&o.rate?p/(active105?.find(x=>x.ci===o.ci)?.chance||o.rate):o.kind==='spot'?1/Math.ceil((D.route.spotGap||15)/Math.max(1,o.loopB)):0;if(!(per>0))return '<br><b>当前条件下无法估算</b>';const rounds=Math.ceil(exact.left/per), battles=rounds*Math.max(1,active105?.find(r=>r.ci===o.ci)?.cost||o.loopB);return `<br><b>按当前存档预计 ${fmtB(rounds)} 轮，约 ${fmtB(battles)} 场，${stoneTime108(active105?.find(r=>r.ci===o.ci),battles)}；还需 ${exact.left} 次判定掉${exact.sh?'异色':'普通'}石。</b><small>按当前条件与自动重置路线估算。</small>`};
  const active105=rock105().get(s0.k);
  const loops=R0.filter(o=>o.kind!=='raid').map(o=>{
    const rate=active105?.find(x=>x.ci===o.ci);
    const eff=active105?(rate?.score||0):routeP(o,time)/m/Math.max(1,o.loopB);
    return {o,eff,order:rate?active105.indexOf(rate):Infinity};
  }).sort((a,b)=>a.order-b.order||b.eff-a.eff||a.o.ci-b.o.ci);
  const raids=R0.filter(o=>o.kind==='raid');
  const rows=loops.map(({o,eff})=>{
    const plan=active105?.find(r=>r.ci===o.ci),last=o.nodes.find(x=>x.pos===plan?.upto)||o.nodes.at(-1);const tag=eff>0?(plan===active105?.[0]?'<span class="pill ok">单刷首选</span>':'可刷'):'当前不可刷';const extra=plan?(plan.extra.length?'<div class="rt-x">顺带补 '+plan.extra.map(k=>esc(D.live.gz[k]||k)).join('、')+'</div>':''):extraTxt(o.ci,time,last.pos,s0.k);
    if(o.kind==='spot'){
      const check=PCP.stoneCheck(D.live,s0.k,SNAP);
      const timing=condAt(o.when,o.ci,last.nm,time,last.indoor);
      const req=o.team.map(id=>sprImg(id,false,'ag-face')+esc(nm(id))).join(' 和 ');
      const wait=check.waiting?'':check.left?'距下次判定还需打 '+check.left+' 场'+(ps?'，约 '+fmtDur(check.left*ps):'')+'。':'';
      const estimate=!check.block&&!check.waiting&&timing?'刷到下一颗石头，'+esc(spotCard2111(s0.k).title)+'。':'';
      return `<li><div class="rt-h">📍 ${esc(o.ch)} · ${esc(wildLocation(last)||last.nm)} ${travelButton(o.ci)}</div>
        <div class="rt-b"><b>${req}${o.team.length>1?'必须同时上场':'必须在出战队'}</b>。先通关卡洛斯联盟。${o.whenZh?'仅限'+esc(todZh(o.whenZh))+'。':''}
        <br>${check.waiting?'💎 金色问号已出现，先捡石头。':check.block?'⚠️ '+esc(check.block):!timing?'⚠️ 当前时段或天气不符合要求。':'✅ 队伍已齐。'+wait}
        <br>生成路线时基础 1%，连续未出后概率递增。看见就走到问号处捡石头。没出现可去别的地图打满 15 场再回来，不用打指定宝可梦。只重开地图不算战斗。可在悬浮条选择「巨人洞窟练级往返」。${estimate}
        ${o.shadow?'同一地点也满足恰雷姆的条件时，优先判定恰雷姆。':''}</div></li>`;
    }
    const cond=plan?(['night','day'].includes(plan.when)?plan.when==='night'?'夜晚':'白天':WZH2[plan.when]||''):[o.time,o.weather].filter(Boolean).join('、');
    return `<li><div class="rt-h">⚔️ 打野生 · ${esc(o.ch)} ${travelButton(o.ci)} ${tag}</div><div class="rt-b">通关卡洛斯联盟后，击败野生的 <b>${o.fam.map(i=>esc(nm(i))).join('、')}</b> 才计数。打完${where(last)}${(plan?plan.names.length>1:o.nodes.indexOf(last)>0)?`（前面${o.nodes.slice(0,o.nodes.indexOf(last)).filter(v=>!plan||plan.names.includes(v.nm)).map(where).join('、')}也算）`:''}后按地图上的「重新开始」。<br>${cond?`要 <b>${esc(todZh(cond))}</b> · `:''}${plan?'≈ '+stoneRate108(plan)+'<br>'+loopTxt(plan.expected,plan.cost):'当前暂无可刷路线'}${exactText(o)}</div>${extra}
      <details class="why"><summary>规则</summary><small>通关卡洛斯联盟后才会掉落。每打倒一只${o.fam.map(i=>esc(nm(i))).join('/')}判一次，基础 ${pctS(o.rate)}，当前 ${+(PCP.wildGemChance(o.rate,PCP.wildGemDry(M,MEGA_TAG[s0.k]||s0.k,MEGA_GROUP[MEGA_TAG[s0.k]||s0.k]||[s0.k],megaCount(s0).n))*100).toFixed(2)}%，连续未掉时递增${m>1?`，还没集齐的 ${m} 颗平分`:''}。${o.nodes.some(n=>n.indoor)&&cond?'室内不看时间和天气，要条件的掉落在室内不出。':''}</small></details></li>`}).join('')
   +raids.map(o=>`<li><div class="rt-h">⚔️ 章节团体战 · ${esc(o.ch)} ${raidButton90(s0.k)}${o.whenZh?' · '+esc(o.whenZh)+'时开':''}</div><div class="rt-b">${o.shinyOnly?'首领一定是异色，打赢必掉异色石；有了异色石后就不再出现。':`打赢一次 ${pctS(o.gem)} 掉石头，颜色跟首领一样（首领 1 成是异色），平均赢 ${fmtB(1/o.gem)} 次出一颗。`}</div><small>团体战是单独的活动，不能和别的石头一起刷。</small></li>`).join('');
  return `<div class="mrow route"><div class="mfx-h">🔁 <b>刷取路线</b><span class="wchip">${hasN||hasS?(hasN?'已有普通 ✓ · ':'已有异色 ✓ · '):''}${colour}</span></div><ol class="rt-list">${rows}</ol>${ps&&!active105?`<small class="sub">时间按你平均每场约 ${ps.toFixed(0)} 秒算。</small>`:''}</div>`}

// ---------- 0.2.9.15 / 0.4.26 / 0.4.27 野生异色：当前图 + 6 地区换图预告表 + 持久锁 + 多期队列 + 三色状态筛选 ----------
const WFILT_LS='pcp-wild-filt';
const WFILT_OPTS=[['all','全部状态'],['miss','未收集'],['gone','曾有'],['unowned','未持有'],['keep2','能再留一只'],['have','已有']];
const normWFilt=v=>(window.PCP&&PCP.wildFilterNorm)?PCP.wildFilterNorm(v):(['all','miss','gone','unowned','keep2','have'].includes(v)?v:'all');
const WPERIOD_COUNT=7;
let WMAP='';let WCH=null;let WREG='all';let WFILT='miss';let WPERIOD=0;
let WCATCH505=true,wildSuggest690=true;
let WQUEUE={v:1,updatedAt:0,items:[]},WLOCK=null,WLOCK_NOTICE=null,WLOCK_MSG='',WLOCK_TOAST='',WCHOICES=[];
const WL_LS='pcp-wild-lock',WL_QUEUE_LS='pcp-wild-lock-queue',WL_NOTICE_LS='pcp-wild-lock-notice';
try{
  let l0=null,q0=null;
  const s0=localStorage.getItem(WL_LS);if(s0){const p=JSON.parse(s0);if(p&&Number.isInteger(+p.ci)&&Number.isInteger(+p.at)&&typeof p.nm==='string')l0=p}
  const sq0=localStorage.getItem(WL_QUEUE_LS);if(sq0){const p=JSON.parse(sq0);if(p&&(Array.isArray(p)||Array.isArray(p.items)))q0=p}
  WQUEUE=(window.PCP&&PCP.wildLockQueueNormalize)?PCP.wildLockQueueNormalize(q0,null,null,l0):{v:1,updatedAt:0,items:l0?[l0]:[]};
  WLOCK=(window.PCP&&PCP.wildLockQueueActive)?PCP.wildLockQueueActive(WQUEUE):(WQUEUE.items[0]||null);
}catch(e){report588('lock.read',e)}
try{const n0=localStorage.getItem(WL_NOTICE_LS);if(n0){const p=JSON.parse(n0);if(p&&p.msg)WLOCK_NOTICE=p}}catch(e){report588('notice.read',e)}
function saveWildFilt(v){wildSuggest690=v==='smart';WFILT=wildSuggest690?'miss':v==='goal'?'goal':normWFilt(v)}
function normQueueUi(rawQ,fallbackLock){
  return (window.PCP&&PCP.wildLockQueueNormalize)?PCP.wildLockQueueNormalize(rawQ,typeof D!=='undefined'&&D&&D.wild,typeof SNAP!=='undefined'?SNAP:null,fallbackLock):{v:1,updatedAt:0,items:fallbackLock?[fallbackLock]:[]};
}
function activeOfQueueUi(q){
  return (window.PCP&&PCP.wildLockQueueActive)?PCP.wildLockQueueActive(q):(q&&Array.isArray(q.items)&&q.items[0]||null);
}
// Storage and the game can report the same queue in either order. Keep
// the identity used by in-flight searches when the normalized data matches.
function mirrorWildUi(key,value){
  try{
    if(localStorage.getItem(key)===value)return;
    if(value===null)localStorage.removeItem(key);else localStorage.setItem(key,value);
  }catch(e){report588('lock.mirror',e)}
}
function applyWildUi(queue,notice,persist){
  const q=JSON.stringify(queue),n=notice?JSON.stringify(notice):null;
  const changed=queue!==WQUEUE&&q!==JSON.stringify(WQUEUE);
  const notify=notice!==WLOCK_NOTICE&&n!==(WLOCK_NOTICE?JSON.stringify(WLOCK_NOTICE):null);
  if(changed){
    WQUEUE=queue;
    WLOCK=activeOfQueueUi(queue);
  }
  if(notify)WLOCK_NOTICE=notice;
  // A status can arrive before the durable update. Check each mirror even
  // if memory already matches, including after an interrupted write.
  if(persist){
    mirrorWildUi(WL_QUEUE_LS,q);
    mirrorWildUi(WL_LS,WLOCK?JSON.stringify(WLOCK):null);
    mirrorWildUi(WL_NOTICE_LS,n);
  }
  if((changed||notify)&&typeof TAB!=='undefined'&&(TAB==='wild'||changed&&TAB==='home'))render();
}
(function initWildLockSync(){
  try{
    const B0=globalThis.browser||globalThis.chrome;
    const apply=(q,n)=>applyWildUi(q===WQUEUE?normQueueUi(q,null):q,n?.msg?PCP.captureNotice(n,SNAP):null,true);
    if(B0&&B0.storage&&B0.storage.local){
      const onGot=o=>{o=o||{};const hasQ=Object.prototype.hasOwnProperty.call(o,'pcpWildLockQueue')&&o.pcpWildLockQueue&&typeof o.pcpWildLockQueue==='object';const hasL=Object.prototype.hasOwnProperty.call(o,'pcpWildLock');const hasN=Object.prototype.hasOwnProperty.call(o,'pcpWildLockNotice');
        const sl=o.pcpWildLock&&Number.isInteger(+o.pcpWildLock.ci)&&Number.isInteger(+o.pcpWildLock.at)&&typeof o.pcpWildLock.nm==='string'?o.pcpWildLock:null;
        const stQ=hasQ?normQueueUi(o.pcpWildLockQueue,sl):(hasL?(sl?normQueueUi(null,sl):{v:1,updatedAt:0,items:[]}):null);
        const lsHas=!!(WQUEUE&&(WQUEUE.updatedAt>0||WQUEUE.items.length>0));
        let chosenQ=WQUEUE;
        if(stQ&&(!lsHas||PCP.wildQueueOrder31(stQ,WQUEUE)>=0)){chosenQ=stQ}
        else if(lsHas&&(!stQ||PCP.wildQueueOrder31(WQUEUE,stQ)>0)){try{B0.storage.local.set({pcpWildLockQueue:WQUEUE,pcpWildLock:WLOCK})?.catch?.(e=>report588('lock.sync',e))}catch(e){report588('lock.sync',e)}}
        const sn=o.pcpWildLockNotice&&o.pcpWildLockNotice.msg?o.pcpWildLockNotice:null;
        const chosenN=stQ&&chosenQ!==stQ?WLOCK_NOTICE:hasN?((sn&&(!WLOCK_NOTICE||(+sn.at||0)>=(+WLOCK_NOTICE.at||0)))?sn:(!sn?null:WLOCK_NOTICE)):WLOCK_NOTICE;
        apply(chosenQ,chosenN)};
      const q=globalThis.browser?B0.storage.local.get(['pcpWildLockQueue','pcpWildLock','pcpWildLockNotice']):B0.storage.local.get(['pcpWildLockQueue','pcpWildLock','pcpWildLockNotice'],onGot);if(q&&q.then)q.then(onGot,()=>{});
      B0.storage.onChanged&&B0.storage.onChanged.addListener((c,a)=>{if(a!=='local')return;
        if(!c.pcpWildLockQueue&&!c.pcpWildLock&&!c.pcpWildLockNotice)return;
        let nextQ=WQUEUE;
        if(c.pcpWildLockQueue){
          const rawQ=c.pcpWildLockQueue.newValue;
          if(rawQ&&typeof rawQ==='object'){
            const cand=normQueueUi(rawQ,null);
            if(PCP.wildQueueOrder31(cand,WQUEUE)<0)return;nextQ=cand;
          }
        }else if(c.pcpWildLock&&!WQUEUE.updatedAt&&!WQUEUE.items.length){
          const nl=c.pcpWildLock.newValue;
          if(nl&&Number.isInteger(+nl.ci)&&Number.isInteger(+nl.at)&&typeof nl.nm==='string'){
            nextQ=(window.PCP&&PCP.wildLockQueueAdd)?PCP.wildLockQueueAdd(WQUEUE,nl,D&&D.wild,SNAP,{now:+nl.updatedAt||Date.now()}).queue:normQueueUi(null,nl);
          }else if(!nl&&WQUEUE.items.length<=1){nextQ={v:1,updatedAt:Date.now(),items:[]}}
        }
        apply(nextQ,c.pcpWildLockNotice?c.pcpWildLockNotice.newValue:WLOCK_NOTICE)});
    }
  }catch(e){report588('lock.listen',e)}
  if(window.parent!==window){try{window.parent.postMessage({pcp:'wild-lock-req',tk:window.PCP_TK||''},'*')}catch(e){report588('lock.request',e)}}
})();
function commitWildLockQueue(nextQueue,opts){
  opts=opts||{};
  const normQ=normQueueUi(nextQueue,null);
  const ts=Math.max(Date.now(),(WQUEUE&&WQUEUE.updatedAt||0)+1);
  normQ.updatedAt=ts;
  normQ.edit31=Math.max(ts,(WQUEUE?.edit31||0)+1);
  const active=activeOfQueueUi(normQ);
  if(active)active.updatedAt=ts;
  WQUEUE=normQ;
  WLOCK=active;
  if(opts.clearNotice)WLOCK_NOTICE=null;
  WLOCK_MSG=opts.msg!=null?opts.msg:(active?'自动锁定已开启（自由行动中，临点强行接管）':'');
  WLOCK_TOAST=opts.toast||'';
  try{
    localStorage.setItem(WL_QUEUE_LS,JSON.stringify(WQUEUE));
    if(active)localStorage.setItem(WL_LS,JSON.stringify(active));else localStorage.removeItem(WL_LS);
    if(opts.clearNotice)localStorage.removeItem(WL_NOTICE_LS);
  }catch(e){report588('lock.write',e)}
  const bag={pcpWildLockQueue:WQUEUE,pcpWildLock:active};
  if(opts.clearNotice)bag.pcpWildLockNotice=null;
  try{const B0=globalThis.browser||globalThis.chrome;if(B0&&B0.storage&&B0.storage.local)B0.storage.local.set(bag)?.catch?.(e=>report588('lock.commit',e))}catch(e){report588('lock.commit',e)}
  if(window.parent!==window){try{window.parent.postMessage({pcp:'wild-lock-queue',tk:window.PCP_TK||'',queue:WQUEUE,lock:active,clearNotice:!!opts.clearNotice,msg:opts.msg||''},'*')}catch(e){report588('lock.bridge',e)}}
}
function commitWildBooking842(res,msg,fromFollow=false){
  // The active card already confirms this booking. Keep the receipt for
  // replacements and later targets that may not be on screen.
  const shown=!res.replaced&&(fromFollow||res.active?.uid===res.item.uid);
  commitWildLockQueue(res.queue,{clearNotice:true,toast:shown?'':msg,msg});
}
// During a touch scroll the visible button can outlive an unrelated save.
// Reuse it only while its encounter, catch rules and time window still match.
function wildChoiceCurrent(view){
  if(!wildOwnerOk479(view))return false;
  const prior=view.snap690;
  if(prior===SNAP)return true;
  const now=Date.now();
  return !!prior&&view.now<=now&&now<wildSearchUntil(prior,view.now)&&
    sameWildInputs850(prior,SNAP)&&prior.patternZone===SNAP.patternZone&&
    JSON.stringify(prior.roam?.at)===JSON.stringify(SNAP.roam?.at)&&
    JSON.stringify(prior.items)===JSON.stringify(SNAP.items);
}
function addWildLockQueueItem(v,fromFollow=false){
  if(!v)return;
  if(!wildChoiceCurrent(wildView)){WLOCK_TOAST='进度已更新，请重新选择目标';return}
  const current=WQUEUE.items.find(x=>x.at===v.at);
  if(wildEdit&&current?.uid!==wildEdit){WLOCK_TOAST='预约已更新，请重新选择';return}
  if((current?.uid||null)!==(v.expectedUid||null)||v.at<SNAP.wildN){
    WLOCK_TOAST='队列已变化，请重新选择目标';return;
  }
  const res=PCP.wildLockQueueAdd(WQUEUE,v,D.wild,SNAP);
  if(res.duplicate){WLOCK_TOAST='ℹ️ '+res.reason;return}
  if(res.added){
    const who=wildName(res.item.formId??res.item.id);
    const toast='第 '+(v.period+1)+' 期'+(res.replaced?'已换成 ':'已排 ')+who;
    const back=wildEdit&&wildNav719.fromQueue;
    if(huntByPeriod||wildEdit){
      defaultWild105();wildNav719.queue=!!back;
      requestAnimationFrame(()=>document.querySelector('[data-wq-panel]')?.scrollIntoView({block:'start'}));
    }
    WPERIOD=v.period;wildEdit=null;
    commitWildBooking842(res,toast,fromFollow);
  }
}
function removeWildLockQueueItem(uid){
  if(!uid)return;
  const res=(window.PCP&&PCP.wildLockQueueRemove)?PCP.wildLockQueueRemove(WQUEUE,uid,D&&D.wild,SNAP):null;
  if(!res||!res.removed)return;
  const rmName=wildName(res.removed.formId??res.removed.id);
  const toast='已取消 '+rmName+(res.activeChanged&&res.active?'，接下来是 '+wildName(res.active.formId??res.active.id):'');
  wildNav719.clear=null;
  if(!res.active&&huntByPeriod)wildNav719.list=false;
  commitWildLockQueue(res.queue,{clearNotice:!res.active,toast,msg:toast});
}
function clearWildLockQueue(){
  const q=(window.PCP&&PCP.wildLockQueueClear)?PCP.wildLockQueueClear():{v:1,updatedAt:Date.now(),items:[]};
  const other=(WQUEUE.wishes||[]).filter(w=>w.owner!==JSON.stringify(SNAP.seed));
  if(other.length)q.wishes=other;
  commitWildLockQueue(PCP.setAutoPref({...q,prefs:WQUEUE.prefs},SNAP,{off:true}),{clearNotice:true,toast:'已清空队列并关闭自动补闪',msg:''});
}
function saveWildLock(v){
  if(v){addWildLockQueueItem(v);return}
  if(WLOCK)removeWildLockQueueItem(WLOCK.uid);
  else clearWildLockQueue();
}
function dismissWildLockNotice(){
  WLOCK_NOTICE=null;WLOCK_TOAST='';
  try{localStorage.removeItem(WL_NOTICE_LS)}catch(e){report588('notice.clear',e)}
  try{const B0=globalThis.browser||globalThis.chrome;if(B0&&B0.storage&&B0.storage.local)B0.storage.local.set({pcpWildLockNotice:null})?.catch?.(e=>report588('notice.sync',e))}catch(e){report588('notice.sync',e)}
  if(window.parent!==window){try{window.parent.postMessage({pcp:'wild-lock-notice-dismiss',tk:window.PCP_TK||''},'*')}catch(e){report588('notice.bridge',e)}}
}
pcpAppBus588.on(window,'message',e=>{
  if(!e.data||typeof e.data!=='object')return;
  const fromHost=(e.source===window.parent)||(window.PCP_TK&&e.data.tk===window.PCP_TK);
  if(!fromHost)return;
  if(e.data.pcp!=='wild-lock-sync'&&e.data.pcp!=='wild-lock-status')return;
  if(e.data.queue?PCP.wildQueueOrder31(e.data.queue,WQUEUE)<0:WQUEUE.edit31)return;
  const incoming=e.data.notice?.msg?PCP.captureNotice(e.data.notice,SNAP):null;
  const message=e.data.notice?.msg&&!incoming?'':e.data.msg||'';
  const sync=e.data.pcp==='wild-lock-sync';
  const lock=e.data.lock,hasQueue=e.data.queue&&typeof e.data.queue==='object';
  let queue=WQUEUE;
  if(sync||hasQueue){
    const fallback=sync&&lock&&Number.isInteger(+lock.ci)&&Number.isInteger(+lock.at)&&typeof lock.nm==='string'?lock:null;
    queue=normQueueUi(hasQueue?e.data.queue:null,fallback);
  }else if(e.data.done)queue={v:1,updatedAt:Date.now(),items:[]};
  WLOCK_MSG=message;
  applyWildUi(queue,sync||e.data.done&&incoming?incoming:WLOCK_NOTICE,sync);
  const el=document.querySelector('[data-wlock-status]');
  if(el&&el.textContent!==message)el.textContent=message;
});
function wildLockText(g){switch(g.state){
  case 'done':return '异色已出现，请留在本章；引导已解除。';
  case 'passed':return '目标序号已经过去；若没有看到异色，请重新选择。';
  case 'missed':return '现在进入目标区域已来不及，请重新选择。';
  case 'activity':return '先离开当前活动，回到普通章节再按提示操作。';
  case 'roamer':return '前方有游走宝可梦，可能不计入野生序号；请等它出现后再看提示。';
  case 'wait':return g.here?`先在本章继续打 ${g.wait} 只野生，再重开本章。`:`先在别处再打 ${g.wait} 只野生，再从目标章节开头进入。`+(g.extra?`（最多可以多打 ${g.extra} 只）`:'（这一段只有 1 只宽，多打 1 只就会错过，建议开着自动锁定让插件来切）')+(g.inBattle?' 正在打的这一只已经算进去了。':'');
  case 'switch':return '现在就从目标章节开头进入。'+(g.inBattle?' 正在打的这只野生会被游戏退回不算，已经算好了，不用等它打完。':'')+(g.slack?'':' 这一刻是唯一的机会，再多打 1 只就会错过。');
  case 'restart':return '现在重新开始本章。'+(g.inBattle?' 正在打的这只野生会被游戏退回不算，已经算好了。':'');
  case 'continue':return `留在本章继续前进，目标前还有 ${g.left-1} 只野生宝可梦。`;
  case 'continueToEnd':return '继续走到目标区域末尾；仍未出现时重新开始本章。';
  default:return '正在等待游戏同步章节进度。';}}
const WREGZ=[['kanto','关都'],['johto','城都'],['hoenn','丰缘'],['sinnoh','神奥'],['unova','合众'],['kalos','卡洛斯']];
function wildPhaseAt(t=Date.now()){return PCP.wildPhaseAt(t,SNAP?.story?.unlocked)}
// 野生捕获率（照游戏源码 Fn()）：普通=捕获值×CAPTURE_BONUS(0.6)/255，传说/幻兽=固定 3/255；再乘树果倍率；上限 CAPTURE_MAX(0.6)×倍率。
// 精灵球种类只是外观（源码里按稀有度换球图，不改概率）；等级、是不是异色也不影响。金色蔓莓果倍率 1.5（BUFF_BERRIES.golden-razz-berry.mult）。
const GOLD_RAZZ=1.5,CAP_BONUS=0.6,CAP_MAX=0.6;
function capRate(id,mult){const C=D.capture||{},sp=(D.species&&D.species.sp)||{};const e=C[id]||C[(sp[id]&&sp[id].b)||id];if(!e)return null;
  const je=e[1]?3/255:e[0]*CAP_BONUS/255;return Math.min(CAP_MAX*mult,je*mult)}
function capTxt(p){if(p==null)return '';const v=p*100;return v>=10?Math.round(v)+'%':v>=1?v.toFixed(1)+'%':v.toFixed(2)+'%'}
function stageTxt(m){const st=(m&&m.stages)||[];if(st.length<2)return '';return `<br><span class="stg">可能是 ${st.map(x=>esc(nm(x.id))+' '+Math.round(x.p*100)+'%').join('、')}</span>`}
const wildSpecialNames=PCP.wildSpecialNames;
function wildName(id){return wildSpecialNames.get(+id)||nm(id)}
let wildRareCache={index:new Map()};
function ensureWildRareIndex(){
  const W=D.wild,CAP=D.capture,SP=D.species&&D.species.sp;
  if(!W||!CAP)return wildRareCache.index;
  const frontier=SNAP?.story?.unlocked??-1;
  const version=D.gameVersion+'|'+frontier;
  if(wildRareCache.W===W&&wildRareCache.CAP===CAP&&wildRareCache.SP===SP&&wildRareCache.version===version)return wildRareCache.index;
  const key="41family|"+String(W.key||'')+'|'+String(version||'')+'|'+String(Object.keys(SP||{}).length);
  try{const saved=JSON.parse(localStorage.getItem('pcpWildRareIndex_v2')||'null');if(saved&&saved.key===key&&Array.isArray(saved.rows)){
    const index=new Map(saved.rows);wildRareCache={W,CAP,SP,version,index,best:new Map(saved.best)};PCP.setWildRareIndex?.(index);return index}}
  catch(e){report588('rare.read',e)}
  const best=new Map();
  for(const chapter of W.ch||[])if(chapter.i<=frontier)for(const route of chapter.routes||[]){
    const pools=route.pools||((route.pool&&route.pool.length)?[route.pool]:[]);
    for(const pool of pools){const total=pool.reduce((sum,row)=>sum+(+row[1]||0),0);if(!total)continue;
      const weights=new Map();
      for(const row of pool)weights.set(+row[0],(weights.get(+row[0])||0)+(+row[1]||0));
      for(const [id,weight] of weights){
        const chance=weight/total;if(!(chance>0))continue;

        if(chance>(best.get(id)?.chance||0))best.set(id,{chance,chapter:chapter.label,route:wildLocation(route)||route.nm});
      }}
  }
  // An obtainable ancestor also supplies its evolution. Never merge sibling forms by name.
  const {up}=familyIndex();
  for(const id of up.keys()){
    for(let v=id;up.has(v);){
      v=+up.get(v).from;
      if((best.get(v)?.chance||0)>(best.get(id)?.chance||0))best.set(id,{...best.get(v),via:v});
    }
  }
  const index=new Map();
  for(const [id,{chance}] of best){if(id===235||chance>=.01)continue;const base=+(SP&&SP[id]&&SP[id].b)||id,cap=CAP[id]||CAP[base];
    if(!cap||!(+cap[0]>0)||+cap[0]>45)continue;
    const score=Math.round(-10*Math.log10(Math.max(chance,1e-6))+Math.max(0,(45-(+cap[0]))/3));
    index.set(id,{chance,capture:+cap[0],score,best:best.get(id)});
  }
  wildRareCache={W,CAP,SP,version,index,best};PCP.setWildRareIndex?.(index);
  try{localStorage.setItem('pcpWildRareIndex_v2',JSON.stringify({key,rows:[...index],best:[...best]}))}catch(e){report588('rare.write',e)}
  return index;
}
function wildBadge(id,myth=false){
  if(familyIndex().byId.get(+id)?.held.size)return '<span class="wild-special">家族已有异色</span>';
  const rare=ensureWildRareIndex().get(+id);
  return PCP.wildPriority(id,myth)?`<span class="wild-special"${rare?` title="开放章节基础占比低于 1%，捕获参数 ${rare.capture}/255"`:''}>★ 重点异色${rare?` · 稀有指数 ${rare.score}`:''}</span>`:'';
}
const WILD_PAGE_SIZE=12;
let wildView=null,wildQuery='',wildPage=0;
// The worker key covers roster, dex and trainer. Encounter and capture
// settings may change independently, even when no monster changed level.
function sameWildInputs850(a,s){
  return a===s||!!(s?._calcSig&&a?._calcSig===s._calcSig&&a.wildN===s.wildN&&
    a.huntCapture===s.huntCapture&&a.story?.unlocked===s.story?.unlocked&&PCP.ugOwner(a)===PCP.ugOwner(s)&&
    ['capture505','rst','buffs','wildPace'].every(k=>a[k]===s[k]||JSON.stringify(a[k])===JSON.stringify(s[k])));
}
let nearest842=null;
function wildSearchUntil(s,now){
  const expires=[...Object.values(s.buffs||{}),...Object.values(s.roam?.at||{})].map(b=>b?.until);
  if(s.wildPace)expires.push(s.wildPace.at+90001,s.wildPace.at+s.wildPace.ms*100);
  return Math.min(now+60000,(Math.floor(now/3600000)+1)*3600000,...expires.filter(t=>t>now));
}
function stopFind842(){
  clearTimeout(nearest842?.timer);nearest842?.worker?.terminate();nearest842=null;
}
function findText842(){
  const v=nearest842;
  if(!v||v.query!==wildQuery.trim()||v.owner!==PCP.ugOwner(SNAP)||wildEdit||delay312)return '';
  if(!v.id)return v.matches.length?'<div class="ws-links">选目标查最近可抓 '+v.matches.map(id=>`<button data-find842="${id}">${esc(wildName(id))}</button>`).join('')+'</div>':'';
  const target=wildName(v.id),title='最近可抓 · '+target;
  if(v.explicit)return `<div class="ws-links"><button data-find842="${v.id}">跨期查找${esc(target)}和前身</button></div>`;
  if(!v.result)return '<small role="status">正在跨期查找 '+esc(target)+' 和可进化的前身…</small>';
  const now=Date.now(),first=v.result.rows?.[0];
  // A battle can advance while the player is reading the result. Recheck
  // just this encounter, never the entire horizon on a passive update.
  if(v.snapshot!==SNAP&&sameWildInputs850(v.snapshot,SNAP))v.snapshot=SNAP;
  if(first&&v.until>now&&(v.snapshot!==SNAP||v.queue!==WQUEUE)&&
     (v.checked!==SNAP||v.checkedQueue!==WQUEUE)&&SNAP.wildN>=v.snapshot.wildN){
    v.checked=SNAP;v.checkedQueue=WQUEUE;
    const live=PCP.wildFind842(SNAP,D.wild,D.species,D.wx,D.capture,D.evo,WQUEUE,{id:v.id,only:first,now});
    if(live.rows[0]){
      v.result=live;v.snapshot=SNAP;v.queue=WQUEUE;v.rechecked=true;
    }
  }
  const {rows,why,timed,scanned,uncertain}=v.result;
  const row=rows?.[0],stale=v.snapshot!==SNAP||v.queue!==WQUEUE||v.until<=now;
  const retry=`<button type="button" data-find842="${v.id}">重新查找</button>`;
  if(stale)return `<div class="ws-links">${esc(title)} · 进度已变化 ${retry}</div>`;
  const note=uncertain?`<small>更早的第 ${uncertain.at} 只只有 ${capTxt(uncertain.prob)} 机会遇到可抓的目标形态，已跳过。</small>`:'';
  if(!row){
    const more=scanned&&scanned<4000000?`<button data-find842="${v.id}" data-extend842>扩大到 400 万只</button>`:retry;
    return `<div class="ws-match842" role="status"><b>${esc(title)}</b>${note}<span>${scanned?'往后 '+scanned.toLocaleString('zh-CN')+' 只里没找到。':''}${esc(why)}</span>${more}</div>`;
  }
  const eta=timed&&PCP.wildEta(SNAP.wildPace,row.left,Date.now());
  const choices=row.stages.map(x=>wildName(x.id)),direct=row.stages.length===1&&row.formId===v.id;
  const what=direct?'直接捕获':choices.join(' / ')+(row.stages.length>1?' · 所有结果都能抓，前身需进化':' → 进化成 '+target);
  const when=eta?'预计北京时间 '+eta.clock:'测速中，暂按当前环境估算';
  const btn=row.stages.length===1?`<button type="button" data-book842="${row.at}">预约${esc(choices[0])}</button>`:'';
  return `<div class="ws-match842" role="status" data-result842="${row.formId}">
    <div class="ws-target842">${row.stages.length===1?wildFace(row.formId,true,'sm'):''}
      <div><b>${v.rechecked?'已复核':'最近可抓'} · ${direct?esc(target)+' · ':''}${esc(what)}</b>
      <span>${esc(when)} · 还差 ${row.left.toLocaleString('zh-CN')} 只</span></div></div>
    <span>${esc(row.label)} · 第 ${row.part} 段 · ${esc(wildConditions(row.phase,row.wx,row.indoor))}</span>
    <div class="ws-links">${btn}${retry}</div>
    <small>${row.stages.length>1?'最低单球':'单球'} ${capTxt(Math.min(...row.stages.map(x=>x.odds)))} ＞ 门槛 ${(row.need*100).toFixed(1)}%。换图、变速或使用树果后需复核。${direct?'':'进化条件和材料另计。'}</small>
    ${note}</div>`;
}
function paintFind842(){
  const box=document.getElementById('wild-nearest842');
  if(box)box.innerHTML=findText842();
}
// Only static species names are shared. Routes and catches belong to one
// trainer, queue and forecast window and are always checked before booking.
let names842;
function target842(query,sp,matches){
  const norm=t=>String(t||'').normalize('NFKC').toLowerCase().replace(/[\s#]/g,'').replace(/^(异色|闪光)/,'').replace('多利米亚','多丽米亚').replace('彩粉虫','粉蝶虫').replace('感叹号','!').replace('问号','?');
  const key=norm(query);
  if(!key)return 0;
  if(/^\d+$/.test(key))return Object.hasOwn(sp,key)?+key:0;
  if(names842?.source!==sp)names842={source:sp,ids:Object.keys(sp).map(Number),rows:[]};
  const {ids,rows}=names842;
  for(let i=0;i<ids.length;i++){
    const id=ids[i];
    if(!rows[i]){
      const n=sp[id].n,form=wildSpecialNames.get(id);
      rows[i]=[norm(n),form&&form!==n?norm(form):''];
    }
    const [name,alias]=rows[i];
    if(name===key||alias===key)return id;
    if(matches.length<5&&(name.includes(key)||alias.includes(key)))matches.push(id);
  }
  return matches.length===1?matches[0]:0;
}
function searchWild842(id=0,extend=false,wait=0){
  const query=wildQuery.trim(),s=SNAP,owner=PCP.ugOwner(s),prev=nearest842;
  if(!owner||!query||wildEdit||delay312||TAB!=='wild'||!D.species?.sp){
    stopFind842();return paintFind842();
  }
  if(!id&&!extend&&prev?.query===query&&prev.owner===owner&&!prev.explicit&&prev.snapshot===s&&
     prev.queue===WQUEUE&&prev.until>Date.now()&&(prev.worker||prev.result?.scanned))return;
  stopFind842();
  const matches=[];
  if(!id)id=target842(query,D.species.sp,matches);
  // Collection-goal filters deliberately hide extra copies. Do not replace
  // their result with an unsolicited recommendation for another copy.
  const explicit=wait>0&&(WFILT==='goal'||WFILT==='keep2');
  const v=nearest842={query,id,matches,owner,snapshot:s,queue:WQUEUE,explicit};
  paintFind842();
  if(explicit||!id||!D.species.sp[id])return;
  v.timer=setTimeout(()=>{
    if(v!==nearest842||TAB!=='wild'||v.owner!==PCP.ugOwner(SNAP)||v.query!==wildQuery.trim())return;
    const current=v.snapshot=SNAP;
    v.queue=WQUEUE;
    const now=Date.now();
    v.until=wildSearchUntil(current,now);
    const done=result=>{
      if(v!==nearest842)return;
      v.worker?.terminate();v.worker=null;
      if(TAB!=='wild'||owner!==PCP.ugOwner(SNAP)){stopFind842();return}
      v.result=result;paintFind842();
    };
    try{
      const worker=v.worker=spawnWorker588('worker.js','wild-find');
      worker.onmessage=e=>done(e.data);
      worker.onmessageerror=worker.onerror=()=>done({why:'查找中断，请重试'});
      worker.postMessage({t:'wildFind842',snap:PCP.wildWorkerSnapshot(current),
        queue:{items:WQUEUE.items},options:{id,now,limit:extend?4000000:200000}});
    }catch(_){done({why:'查找未启动，请重试'})}
  },wait);
}
pcpAppBus588.on(document,'keydown',e=>{
  if(e.target.id!=='wild-search'||e.key!=='Enter'||e.isComposing||wildEdit)return;
  e.preventDefault();if(!e.repeat)searchWild842();
});
pcpAppBus588.on(document,'click',e=>{
  const b=e.target.closest?.('[data-find842],[data-book842]');
  if(!b||TAB!=='wild'||wildEdit||delay312||!nearest842)return;
  if(b.dataset.find842)return searchWild842(+b.dataset.find842,b.hasAttribute('data-extend842'));
  const v=nearest842,row=v.result?.rows?.[0],now=Date.now();
  if(!row||v.query!==wildQuery.trim()||row.at!==+b.dataset.book842||v.owner!==PCP.ugOwner(SNAP))return;
  const checked=PCP.wildFind842(SNAP,D.wild,D.species,D.wx,D.capture,D.evo,WQUEUE,{id:v.id,only:row,now}).rows[0];
  if(v.snapshot!==SNAP||v.queue!==WQUEUE||v.until<=now||!checked||checked.stages.length!==1||
     checked.time!==row.time&&v.result.timed||SNAP.rst?.battleShiny||wildView?.snap690!==SNAP)return searchWild842(v.id);
  const added=PCP.wildLockQueueAdd(WQUEUE,checked,D.wild,SNAP);
  if(!added.added||added.replaced){WLOCK_TOAST=added.reason||'原预约已保留';render();return}
  const msg='已预约 '+wildName(row.formId)+' · 还差 '+row.left+' 只';
  defaultWild105();commitWildBooking842(added,msg);render();
});
function wildLocation(m){
  const span=/^Routes (\d+)-(\d+)$/.exec(m.nm);
  if(span)return span[1]+'–'+span[2]+'号道路';
  const road=/^Route (\d+)(?: \((sud|nord|est|ouest)\))?$/.exec(m.nm);
  if(road)return road[1]+'号道路'+({sud:'南段',nord:'北段',est:'东段',ouest:'西段'}[road[2]]||'');
  return m.zh||({'Route Victoire':'冠军之路','Parc Naturel':'自然公园','Routes 19-20':'19–20号道路','Manoir Pokémon':'宝可梦屋','Bois aux Chênes':'桐树林','Mont Couronné enneigé':'天冠山雪地','Parc Safari':'狩猎地带','Chenal 223':'223号水路','Désert Délassant':'荒野名胜区','Chutes Météore':'流星瀑布','Antre du Dragon':'龙穴','Pré de Floraville':'花苑花田'}[m.nm]||'');
}
let familyMemo,familyShape;
function familyIndex(){
  if(familyMemo?.snap===SNAP&&familyMemo.data===D.species&&familyMemo.evo===D.evo)return familyMemo;
  const sp=D.species.sp,families=new Map(),byId=new Map();
  if(!familyShape||familyShape.sp!==sp||familyShape.evo!==D.evo){
    const ids=Object.keys(sp).map(Number),up=new Map(),empty=new Map(),roots=new Map();
    for(const id of ids){
      const rule=D.evo&&atlasRules(id,empty).find(r=>r.from&&!r.trim);
      if(rule)up.set(id,rule);
    }
    for(const id of ids){
      let base=id;
      for(let j=0;j<8&&up.has(base);j++)base=+up.get(base).from;
      roots.set(id,base);
    }
    const quests=new Map();
    for(const r of PCP.huntRoutes)if(r.key&&!quests.has(r.id))quests.set(r.id,r);
    familyShape={sp,evo:D.evo,ids,up,roots,quests};
  }
  const {ids,up,roots,quests}=familyShape,root=id=>roots.get(id)??id;
  const seen=new Set((SNAP.dexShiny||[]).map(Number));
  for(const id of ids){
    const base=root(id);
    if(!families.has(base))families.set(base,{base,ids:[],held:new Set(),parents:[],known:false});
    const f=families.get(base);f.ids.push(id);byId.set(id,f);if(seen.has(id))f.known=true;
  }
  const noEgg=new Set([132,137,556,707,17201]);
  for(const m of SNAP.mons||[]){
    const id=+m.i,f=byId.get(id);if(!f)continue;
    if(m.s){seen.add(id);f.known=true;f.held.add(id)}
    // XP uses the family root. Ownership and the selected parent's shiny flag stay on the actual individual.
    const rootId=root(+sp[id]?.b||id);
    if(m.penSupport||m.noEgg||noEgg.has(f.base)||noEgg.has(rootId))continue;
    const quest=quests.get(id);
    if(quest&&[442,479,47901,47902,47903,47904,47905].includes(id)&&
      (!SNAP.wildGifts?.[quest.key]||id>=47901&&!SNAP.wildGifts?.['rotom-tv']))continue;
    if((sp[rootId]?.y>=3||sp[rootId]?.L)&&![489,490].includes(id))continue;
    const egg=id===490?489:id>=58601&&id<=58603?id-100:
      [41201,41202,41301,41302,47901,47902,47903,47904,47905,58501,58502,58503].includes(id)?f.base:root(+sp[id]?.b||id);
    if(!byId.has(egg))continue;
    byId.get(egg).parents.push(m);
  }
  return familyMemo={snap:SNAP,data:D.species,evo:D.evo,byId,seen,up,families};
}
function familyStatus(id){
  const f=familyIndex().byId.get(+id);
  if(!f||f.ids.length<2)return '';
  if(!f.held.size)return f.known?'家族曾点亮':'全家族缺闪';
  const names=[...f.held].slice(0,2).map(wildName).join('、');
  return '家族已有 ✨'+names+(f.held.size>2?' 等 '+f.held.size+' 种':'');
}
function familyBook(){
  const eggs=PCP.eggWindows(SNAP);
  const F=familyIndex(),team=new Set((SNAP.mons||[]).filter(m=>SNAP.team?.includes(m.u)).map(m=>+m.i));
  const groups=[];
  for(const f of F.families.values()){
    if(!f.parents.length)continue;
    const missing=f.ids.filter(id=>!F.seen.has(id));if(!missing.length)continue;
    const shiny=f.parents.some(m=>m.s);
    const names=[...new Set(f.parents.filter(m=>!!m.s===shiny).map(m=>+m.i))];
    const links=missing.map(id=>{
      const steps=[];
      for(let x=id;F.up.has(x);){
        const rule=F.up.get(x);
        steps.unshift(wildName(x)+'（'+atlasStep(x,rule,team,true).text+'）');x=+rule.from;
      }
      return `<div class="egg-link">${sprImg(id,true)}<span>${esc(steps.length?steps.join(' → '):'孵出异色'+wildName(id)+'即可点亮')}</span></div>`;
    });
    groups.push({shiny,count:missing.length,id:f.base,html:`<details class="egg-line" data-fold="egg-family-${f.base}"><summary>${sprImg(f.base,true)}<b>${esc(wildName(f.base))}家族</b> · 可补 ${missing.length} 种</summary>已点亮 ${f.ids.length-missing.length} / ${f.ids.length}${meter(f.ids.length-missing.length,f.ids.length,"家族异色进度")}
      <p>持有亲本（含在队和外出） · ${shiny?'✨ ':''}${esc(names.map(wildName).join('、'))} → ${esc(wildName(f.base))}蛋</p>
      ${links.join('')}${PCP.huntIds.includes(f.base)?huntLink(f.base):''}</details>`});
  }
  groups.sort((a,b)=>b.count-a.count||a.id-b.id);
  const first=groups.filter(x=>x.shiny),other=groups.filter(x=>!x.shiny);
  return `<section class="card"><h3>🥚 孵蛋补异色 · ${first.length} 个异色亲本家族</h3>
    <div style="max-height:9em;overflow:auto">${groups.filter(x=>x.shiny&&!F.seen.has(x.id)).map(x=>'<div>✨ '+esc([...new Set(F.families.get(x.id)?.parents.filter(m=>m.s).map(m=>wildName(+m.i))||[])].join('、'))+' → '+esc(wildName(x.id))+'（缺异色）</div>').join('')||'暂无可用异色亲本直接补的基础形态'}</div>
    ${eggs.length?'<p>从下一枚新产蛋起 · 预计首个异色</p><div class="ug-goals">'+eggs.map((n,i)=>'<b>'+['普通','普通＋靛莓','异色','异色＋靛莓'][i]+' '+(n?'第 '+n+' 枚':'超过 8192 枚')+'</b>').join('')+'</div><details class="ex86" data-fold="egg86"><summary>序号与靛莓条件</summary><p class="sub">新产的蛋共用序号，已产出的蛋不计入。每列假设本枚满足对应条件，靛莓需在目标蛋产出时有效。</p></details>':''}
    <details class="ex86" data-fold="parent86"><summary>全部可补图鉴的亲本 · 含未推荐和外出成员</summary><p class="sub">下表列持有的亲本，页首只推荐可调配的组合。多个亲本同时寄养时，每窝随机选一个。异色亲本的基础异色率 1/16，靛莓果生效时 1/8。${SNAP.pen734?'当前辅助倍率 ×'+SNAP.pen734.mult+'。':''}每个分支需单独一只，进化不会复制原宝可梦。特殊形态、寄放限制以游戏为准。</p></details>
    ${first.map(x=>x.html).join('')||'暂时没有异色亲本能补的新图鉴。'}
    <details data-fold="egg-normal"><summary>普通亲本也能尝试 · ${other.length} 个家族 · 基础 1/512</summary>${other.map(x=>x.html).join('')}</details></section>`;
}
let wildMode='all',wildEdit=null,guide105=false;
// View state only. The queue itself always belongs to the existing lock manager.
const wildNav719={list:false,queue:false,sort:'smart',routes:false,fromQueue:false,clear:null};
function defaultWild105(){
  stopFind842();stopOrdinary506();
  Object.assign(wildNav719,{list:false,queue:false,routes:false,fromQueue:false,clear:null});
  if(typeof wildView!=='undefined'&&wildView)wildView.more690=false;
  WREG='all';saveWildFilt('smart');WMAP='';WCH=null;WPERIOD=0;
  wildMode='all';wildEdit=null;wildPage=0;wildQuery='';guide105=false;
  WCATCH505=true;delay312=0;change312='all';
  huntByPeriod=true;huntOpen=true;WLOCK_TOAST='';
}
function condition103(ch,it,phase,wx,t){
  const r=ch?.routes?.[(it.part||1)-1];
  if(!r||r.nm!==it.nm||it.myth)return '';
  return PCP.wildRestriction(r,it.id,phase,wx,t,D.wild,true);
}
function wildConditions(phase,wx,indoor){
  return ({night:'夜间',morning:'清晨',day:'白天'}[phase]||'')+' · '+(indoor?'室内':WZH2[wx]||'无特殊天气');
}
function wildLabels(entry,id,known){
  const base=entry.id;
  const rule=PCP.huntRoutes.find(r=>r.chapter===entry.ci&&r.route===entry.nm&&(r.id===base||r.id===id));
  const honey=rule?.spot===2;
  const dog=base===676||id===676||id>=67601&&id<=67609;
  const butterfly=[664,665,666].includes(base)||id>=66601&&id<=66619;
  const forms=dog?Array.from({length:9},(_,i)=>67601+i):butterfly?(PCP.vivGroups[SNAP.patternZone]?.flat()||[]):[];
  const missing=forms.filter(x=>!known.has(x));
  const group=dog?'多丽米亚':butterfly?'彩粉蝶':'';
  const label=dog?'✂️ 造型还缺 '+missing.length:
    butterfly?'🦋 彩粉蝶 · '+(forms.length?'本区花纹还缺 '+missing.length:'花纹按地区分配'):
    honey?'🍯 甜甜蜜':rule?'✨ '+rule.hint:entry.myth?'幻兽':entry.restriction||'';
  const hint=dog?'捕获后靠口味改造型':butterfly?'直接遇见彩粉蝶时按野生序号分配。捕获幼虫后进化，花纹另按个体编号分配。':'';
  return {label,group,special:!!rule||!!entry.myth||!!entry.restriction,honey,boost:missing.length>0||butterfly&&!forms.length,missing,hint,
    search:[label,group,dog?'多利米亚':'',rule&&PCP.huntNames.get(rule.id),...missing.map(x=>nm(x))].join(' ')};
}
function rowCanKeep679(row){
  if(!row)return false;
  if(row.shot?.why)return row.shot.ok===true&&row.shot.why==='hit';
  const liv=typeof SNAP!=='undefined'&&SNAP&&window.PCP?.livingShiny679?PCP.livingShiny679(SNAP,D):null;
  const ev=liv?.evalId(row.id,row.region?.reg);
  return ev?!!ev.canAdd:(row.state!=='have');
}
function wildFree729(row,view){
  return !view.qByAtMap?.has(row.region?.next?.at)&&wildReachable479(row,view.rewind,view.unlocked);
}
function wildMatcher729(filter,view){
  if(filter!=='goal')return r=>PCP.wildFilterMatch(r.state,filter,filter==='keep2'?rowCanKeep679(r):undefined);
  const goal=window.PCP_UI570.readShinyGoal679(SNAP).goalMode,liv=PCP.livingShiny679(SNAP,D);
  return r=>liv?.missing(r.id,goal)&&wildFree729(r,view)&&(!view.onlyHits||
    r.shot?.ok===true&&r.shot.why==='hit'&&liv.evalId(r.id,r.region.reg)?.canAdd);
}
function livingCard729(view){
  return window.PCP_UI570.livingShinyCard679(SNAP,D,view.sourceRows().filter(r=>wildFree729(r,view)),sprImg,!view.onlyHits);
}
function wildCounts(rows){
  const counts={all:rows.length,miss:0,gone:0,unowned:0,keep2:0,have:0};
  for(const row of rows){
    counts[row.state]++;
    if(rowCanKeep679(row))counts.keep2++;
  }
  counts.unowned=counts.miss+counts.gone;
  return counts;
}
function wildTabs(){
  return '<div class="wild-tabs">'+[['all','本期'],['special','✨ 特殊'],['honey','🍯 甜甜蜜'],['forms','🦋 多形态']].map(([k,v])=>
    '<button type="button" data-wmode="'+k+'" aria-pressed="'+(wildMode===k)+'">'+v+'</button>').join('')+'</div>';
}
function wildFallback(q){
  if(!q&&wildMode!=='honey'&&wildMode!=='special')return '';
  const ids=PCP.huntIds.filter(id=>{
    const rule=PCP.huntRoutes.find(r=>r.id===id);
    return (wildMode!=='honey'||rule?.spot===2)&&(!q||[PCP.huntNames.get(id),id,rule?.hint].join(' ').includes(q))&&
      PCP.wildFilterMatch(PCP.wildShinyState(id,wildView.shIdx),WFILT);
  });
  if(!ids.length)return '';
  return '<p class="sub">所选范围没有命中。可查看下面目标的出现条件和其他时段。</p><div class="wild-tabs">'+ids.map(id=>'<button type="button" data-special-jump="'+id+'">'+esc(PCP.huntNames.get(id))+' ›</button>').join('')+'</div>';
}
function wildOrder(regions,onlySpecial=false,shot,fallbackTime){
  const known=PCP.shinyOwned(SNAP);
  const root=PCP.wildFamily102(D.wild,D.species,D.evo),families=new Set(Array.from(known,root));
  const index=ensureWildRareIndex(),rows=[];
  const unlocked=SNAP.story?.unlocked??-1;
  for(const region of regions){
    if(!region.next)continue;
    for(const entry of region.maps){
      const id=entry.formId||entry.id,part=entry.part;
      const tags=wildLabels(entry,id,known);
      if(onlySpecial&&!tags.group&&!tags.special)continue;
      const rare=index.get(id),special=PCP.wildPriority(id,entry.myth);
      const f=familyIndex().byId.get(+id),covered=families.has(root(id)),viaEgg=f?.parents.some(m=>m.s);
      const score=id===235||covered||viaEgg?0:entry.myth?1000:rare?.score??(special?100:0);
      const state=entry.shinyState||(entry.own?'have':'miss');
      if(entry.ci>unlocked)continue;
      const source=entry.myth?null:wildRareCache.best?.get(id);
      const best=source?.chance;
      const tier=entry.myth?'幻兽':!best?'':best<.01?'极稀有':best<.05?'稀有':best<.15?'少见':'常见';
      const result=shot?.(id,region.next.at,region.next.time??fallbackTime??Date.now(),region.reg,true,undefined,entry);
      const support753=result?.ok&&result.why==='hit'&&wildReachable479({entry,region},+(SNAP.rst?.battleKind==='wild'&&SNAP.rst?.battleWk===SNAP.wildN-1),unlocked)?PCP.wildSupport753(SNAP,id):'';
      rows.push({region,entry,id,part,state,shot:result,locked:false,score,rare,best,tier,covered,viaEgg,tags,via:source?.via,support753});
    }
  }
  // Preserve the regional order for ties. Within each group missing forms
  // and low encounter/capture rates have priority.
  const rank=r=>r.state==='miss'?PCP.shinyTier105(r.id,r.covered):r.state==='gone'?3:4;
  return rows.sort((a,b)=>rank(a)-rank(b)||b.score-a.score||(a.best??1)-(b.best??1)||a.region.next.left-b.region.next.left);
}
function wildOwnerOk479(view){
  if(!view)return false;
  const cur=typeof SNAP!=='undefined'&&SNAP&&window.PCP?.ugOwner?PCP.ugOwner(SNAP):null;
  if(Object.prototype.hasOwnProperty.call(view,'owner'))return !!view.owner&&view.owner===cur;
  return true;
}
function wildReachable479(row,rewind=0,unlocked=null){
  if(!row||row.locked)return false;
  const m=row.entry,next=row.region?.next;
  if(!m||!next||!Number.isFinite(+next.left)||+next.left<=0)return false;
  if(m.wildCount===0)return false;
  if(Number.isInteger(unlocked)&&Number.isInteger(m.ci)&&m.ci>unlocked)return false;
  if(m.wildCount&&(+next.left+(+rewind||0))<=(+m.wildBefore||0))return false;
  return true;
}
function wildRowForms479(row){
  const st=row?.entry?.stages;
  if(Array.isArray(st)&&st.length){
    const out=[];
    for(const x of st){
      const id=+(x?.id);
      if(id>0&&Number(x?.p)>0)out.push({id,p:+x.p});
    }
    return out;
  }
  const id=+(row?.id||row?.entry?.formId||row?.entry?.id);
  return id>0?[{id,p:1}]:[];
}
function wildFormState479(id,row,shIdx,patternZone){
  const fid=+id;
  if(!(fid>0))return 'miss';
  if(fid===666&&patternZone!==undefined&&!window.PCP?.vivGroups?.[patternZone])return 'unknown';
  if(shIdx&&window.PCP?.wildShinyState)return PCP.wildShinyState(fid,shIdx);
  if(fid===+(row?.id||row?.entry?.formId||row?.entry?.id)&&row?.state)return row.state;
  if(typeof SNAP!=='undefined'&&SNAP&&window.PCP?.wildShinyState)return PCP.wildShinyState(fid,SNAP);
  return 'miss';
}
function wildAnalyzeRows479(rows,shIdx,patternZone){
  const missRows=[],goneRows=[],haveRows=[],unknownRows=[];
  for(const row of rows){
    const forms=wildRowForms479(row);
    if(!forms.length)continue;
    const miss=[],gone=[];
    let unknown=false;
    for(const f of forms){
      const st=wildFormState479(f.id,row,shIdx,patternZone);
      if(st==='miss')miss.push(f);
      else if(st==='gone')gone.push(f);
      else if(st==='unknown')unknown=true;
    }
    if(miss.length){
      miss.sort((a,b)=>b.p-a.p);
      missRows.push({row,forms:miss});
    }else if(unknown){
      unknownRows.push({row,forms});
    }else if(gone.length){
      gone.sort((a,b)=>b.p-a.p);
      goneRows.push({row,forms:gone});
    }else{
      haveRows.push(row);
    }
  }
  return {missRows,goneRows,haveRows,unknownRows};
}
function wildDex722(id){return +D.species.sp[id]?.b||id}
function wildFace(id,shiny=true,size){
  return `<span class="ws-face" data-number="#${wildDex722(id)}" aria-hidden="true">${sprImg(id,shiny,size)}</span>`;
}
function wildChance722(row){
  return row.best>0?row.best:row.entry?.share>0?row.entry.share:1;
}
function wildOwnedRarity479(row){
  const m=row?.entry||{};
  const rareScore=Number.isFinite(row?.rare?.score)?row.rare.score:0;
  const special=window.PCP?.wildPriority?PCP.wildPriority(row.id,m.myth):0;
  const score=m.myth?1000:(rareScore||(special?100:0));
  const chance=wildChance722(row);
  return {score,chance};
}
function wildRankOwned479(rows,view){
  const byAt=view?.qByAtMap,exactMap=view?.qExactMap,rewind=+view?.rewind||0;
  const booked=r=>{
    const at=r.region?.next?.at,m=r.entry;
    if(!byAt||at==null||!byAt.has(at))return 0;
    const prior=exactMap?.get(m.ci+'|'+m.nm+'|'+r.part+'|'+at);
    return prior&&prior.item.id===m.id&&(prior.item.formId??prior.item.id)===r.id?1:2;
  };
  const slack=r=>{
    const m=r.entry,left=+r.region.next.left+rewind;
    return m?.wildCount?Math.max(0,left-((+m.wildBefore||0)+1)):left;
  };
  return rows.slice().sort((a,b)=>{
    const ba=booked(a),bb=booked(b);
    if((ba===2)!==(bb===2))return ba===2?1:-1;
    const ra=wildOwnedRarity479(a),rb=wildOwnedRarity479(b);
    return (rb.score-ra.score)||(ra.chance-rb.chance)||(a.region.next.left-b.region.next.left)||(slack(b)-slack(a))||((a.entry?.ci??0)-(b.entry?.ci??0))||((a.part??0)-(b.part??0))||(a.id-b.id);
  });
}
function wildOwnedBasis479(row,rewind=0){
  const m=row.entry||{},left=row.region.next.left;
  const parts=['可达'];
  if(m.wildCount){
    const margin=left+(+rewind||0)-((+m.wildBefore||0)+1);
    parts[0]=margin>0?'可达（进章余量 '+margin+' 只）':'可达（需卡点进章）';
  }
  const {score,chance}=wildOwnedRarity479(row);
  if(m.myth)parts.push('稀有度 幻兽');
  else if(row.tier)parts.push('稀有度 '+row.tier+(row.rare?' · 指数 '+row.rare.score:''));
  else if(row.rare)parts.push('稀有指数 '+row.rare.score);
  else if(score>=100)parts.push('特殊目标');
  else if(chance<1)parts.push('出现率 '+capTxt(chance));
  parts.push('还差 '+left+' 只');
  return parts.join(' · ');
}
function findNextWildGap479(period,count,rowsOf,shIdx,rewind=0,unlocked=null,patternZone){
  const start=Math.max(0,Number(period)||0)+1;
  const end=Math.min(20,Math.max(start,Number(count)||0));
  let firstGone=null;
  for(let i=start;i<end;i++){
    const list=rowsOf(i);
    if(!Array.isArray(list)||!list.length)continue;
    const reachable=list.filter(r=>wildReachable479(r,rewind,unlocked));
    if(!reachable.length)continue;
    const info=wildAnalyzeRows479(reachable,shIdx,patternZone);
    if(info.missRows.length){
      const top=info.missRows[0],form=top.forms[0];
      return {period:i,kind:'miss',count:info.missRows.length,row:top.row,formId:form.id,prob:form.p,random:top.row.state!=='miss',left:top.row.region.next.left};
    }
    if(!firstGone&&info.goneRows.length){
      const top=info.goneRows[0],form=top.forms[0];
      firstGone={period:i,kind:'gone',count:info.goneRows.length,row:top.row,formId:form.id,prob:form.p,random:top.row.state!=='gone',left:top.row.region.next.left};
    }
  }
  return firstGone;
}
function wildPeriodEmpty479(rows,view,q){
  if(!view||WFILT!=='miss'||wildMode!=='all'||(typeof WREG!=='undefined'&&WREG!=='all')||(view.reg!=null&&view.reg!=='all')||q||wildEdit||(typeof delay312!=='undefined'&&delay312)||view.preview)return '';
  if(!wildOwnerOk479(view)||view.complete===false)return '';
  if(!Array.isArray(view.regions)||!view.regions.length||view.regions.some(r=>!r||!r.next||!Number.isFinite(+r.next.left)||+r.next.left<=0))return '';
  if(!Array.isArray(rows)||!rows.length)return '';
  const rewind=+view.rewind||0;
  const unlocked=Number.isInteger(view.unlocked)?view.unlocked:(typeof SNAP!=='undefined'&&Number.isInteger(SNAP?.story?.unlocked)?SNAP.story.unlocked:null);
  const shIdx=view.shIdx||(typeof SNAP!=='undefined'&&SNAP&&window.PCP?.wildShinyIndex?PCP.wildShinyIndex(SNAP):null);
  const patternZone=Object.prototype.hasOwnProperty.call(view,'patternZone')?view.patternZone:(typeof SNAP!=='undefined'?SNAP?.patternZone:undefined);
  const reachable=rows.filter(r=>wildReachable479(r,rewind,unlocked));
  if(!reachable.length)return '';
  const {missRows,goneRows,haveRows,unknownRows}=wildAnalyzeRows479(reachable,shIdx,patternZone);
  const period=Number(view.period)||0;
  const safeView={qExactMap:view.qExactMap||new Map(),qByAtMap:view.qByAtMap||new Map(),chByIdx:view.chByIdx||new Map(),arrival:view.arrival||(()=>Date.now()),clock:view.clock||(()=>''),rewind,...view,noReplace:true};
  const renderCard=(row,note)=>{
    const normRow=row.tags?row:{...row,tags:{label:'',hint:'',missing:[]}};
    return `<div class="wild-empty-item">${note?`<small class="sub">${esc(note)}</small>`:''}${wildRow(normRow,safeView)}</div>`;
  };
  if(missRows.length){
    const cards=missRows.slice(0,5).map(({row,forms})=>renderCard(row,'随机形态未收集：'+forms.map(x=>wildName(x.id)+' '+Math.round(x.p*100)+'%').join('、')));
    return `<div class="wild-empty-rec" data-wempty="random-miss"><p class="sub">第 ${period+1} 期仍有 ${missRows.length} 处可遇到未收集的随机形态，预约地点无法指定形态。</p><div class="wild-grid">${cards.join('')}</div></div>`;
  }
  if(unknownRows.length){
    return `<div class="wild-empty-rec" data-wempty="unknown"><p class="sub">第 ${period+1} 期存在未确定花纹或形态的可达候选，暂不判定为本期已齐。</p><div class="wild-tabs"><button type="button" data-wfilt="all">查看本期全部候选</button></div></div>`;
  }
  if(goneRows.length){
    const primaryGone=goneRows.filter(x=>x.row.state==='gone').length;
    const cards=goneRows.slice(0,5).map(({row,forms})=>renderCard(row,(row.state==='gone'?'曾有可补持有：':'随机形态曾有可补持有：')+forms.map(x=>wildName(x.id)+(x.p<1?' '+Math.round(x.p*100)+'%':'')).join('、')));
    return `<div class="wild-empty-rec" data-wempty="gone"><p class="sub">第 ${period+1} 期有 ${goneRows.length} 处曾有形态可补持有，图鉴已亮，当前未持有。</p>${primaryGone?`<div class="wild-tabs"><button type="button" data-wfilt="gone">查看曾有候选（${primaryGone} 处）</button></div>`:''}<div class="wild-grid">${cards.join('')}</div></div>`;
  }
  if(!haveRows.length)return '';
  const scopeNote=view.allUnlocked===false?'（仅计当前已解锁可达地点）':'';
  const next=typeof view.nextGap==='function'?view.nextGap():null;
  if(next&&Number.isInteger(next.period)&&next.period>period){
    const detail=next.kind==='miss'
      ?`第 ${next.period+1} 期有 ${next.count} 处可补图鉴${next.random?'，随机形态 '+Math.round(next.prob*100)+'%':''}。`
      :`第 ${next.period+1} 期有 ${next.count} 处可补回曾持有的形态。`;
    const btnText=next.kind==='miss'
      ?`跳到第 ${next.period+1} 期 · ${wildName(next.formId)}（还差 ${next.left} 只）`
      :`跳到第 ${next.period+1} 期 · 补持有 ${wildName(next.formId)}（还差 ${next.left} 只）`;
    return `<div class="wild-empty-rec" data-wempty="next-gap"><p class="sub"><b>本期可达候选已齐</b>${esc(scopeNote)}。${esc(detail)}</p><div class="wild-tabs"><button type="button" data-wperiod="${next.period}">${esc(btnText)}</button><button type="button" data-wfilt="have">查看本期已有候选（${haveRows.length} 处）</button></div></div>`;
  }
  const species=new Set();
  const ranked=wildRankOwned479(haveRows,safeView).filter(row=>!species.has(row.id)&&species.add(row.id));
  const cards=ranked.slice(0,5).map(row=>renderCard(row,'依据：'+wildOwnedBasis479(row,rewind)));
  return `<div class="wild-empty-rec" data-wempty="owned"><p class="sub"><b>本期可达候选已齐</b>${esc(scopeNote)}。当前范围内可选的已有目标按可达性、稀有度和剩余步数排序。仅供手选，保留原预约。</p><div class="wild-tabs"><button type="button" data-wfilt="have">查看已有候选（${haveRows.length} 处）</button></div><div class="wild-grid">${cards.join('')}</div></div>`;
}
function wildHighlights(ordered,period){
  if(!Array.isArray(ordered)||!ordered.length)return '';
  if(typeof wildView!=='undefined'&&wildView&&!wildOwnerOk479(wildView))return '';
  const rewind=+(typeof wildView!=='undefined'?wildView?.rewind:0)||0;
  const unlocked=typeof wildView!=='undefined'&&Number.isInteger(wildView?.unlocked)?wildView.unlocked:(typeof SNAP!=='undefined'&&Number.isInteger(SNAP?.story?.unlocked)?SNAP.story.unlocked:null);
  const shIdx=(typeof wildView!=='undefined'?wildView?.shIdx:null)||(typeof SNAP!=='undefined'&&SNAP&&window.PCP?.wildShinyIndex?PCP.wildShinyIndex(SNAP):null);
  const patternZone=typeof wildView!=='undefined'&&wildView&&Object.prototype.hasOwnProperty.call(wildView,'patternZone')?wildView.patternZone:(typeof SNAP!=='undefined'?SNAP?.patternZone:undefined);
  const reachable=ordered.filter(row=>wildReachable479(row,rewind,unlocked));
  if(!reachable.length)return '';
  const {missRows,goneRows,haveRows,unknownRows}=wildAnalyzeRows479(reachable,shIdx,patternZone);
  if(missRows.length){
    const {row,forms}=missRows[0],fid=forms[0].id;
    return `<div class="wild-pick" title="第 ${period+1} 期 · 再打 ${row.region.next.left} 只"><b>优先 · ${esc(wildName(fid))}</b>${row.rare?' · 稀有 '+row.rare.score:''}</div>`;
  }
  if(goneRows.length){
    const {row,forms}=goneRows[0],fid=forms[0].id;
    return `<div class="wild-pick" title="第 ${period+1} 期 · 再打 ${row.region.next.left} 只"><b>可补持有 · ${esc(wildName(fid))}</b>${row.rare?' · 稀有 '+row.rare.score:''}</div>`;
  }
  if(unknownRows.length||!haveRows.length)return '';
  const best=wildRankOwned479(haveRows,typeof wildView!=='undefined'?wildView:null)[0];
  return `<div class="wild-pick" title="第 ${period+1} 期 · 再打 ${best.region.next.left} 只"><b>本期可达候选已齐 · 可选 ${esc(wildName(best.id))}</b> · 还差 ${best.region.next.left} 只${best.rare?' · 稀有 '+best.rare.score:''}</div>`;
}
function wildTags842(row,view,limits){
  const m=row.entry,order=view.order842?.();
  if(!order)return '';
  const {info,cap}=order.goal(row.id),best=order.best.get(m.id)??m.share;
  const tags=[];
  if(m.myth)tags.push('幻兽');
  else if(best>0&&best<.05)tags.push((best<.01?'极稀有':'稀有')+' · 最高出现率 '+capTxt(best));
  if(cap>0&&cap<.15)tags.push('低捕获率');
  if(limits||m.restriction)tags.push(limits||m.restriction);
  if(info.mega)tags.push('可进化为 Mega');
  if(info.grad)tags.push(info.teams.join('、')+'毕业队');
  return tags.length?'<span class="ws-tags842">'+tags.map(t=>'<small>'+esc(t)+'</small>').join('')+'</span>':'';
}
function wildRow(row,view){
  const {entry:m,id,part,state,region:rr,score,rare,locked}=row;
  const {qExactMap,qByAtMap,qLen,rewind}=view,period=row.period??view.period;
  const at=rr.next.at;
  const prior=qExactMap.get(m.ci+'|'+m.nm+'|'+part+'|'+at),same=qByAtMap.get(at);
  const exact=prior&&prior.item.id===m.id&&(prior.item.formId??prior.item.id)===id?prior:null;
  const ord556=view?.R&&window.PCP?.wildOrdinalInfo556?PCP.wildOrdinalInfo556(view.R,at):null;
  const choice={ci:m.ci,reg:rr.reg,label:m.label,nm:m.nm,id:m.id,formId:id,at,part,rate:rr.rate,period,expectedUid:same?.item.uid||null,requireCatch505:true};
  let action='';
  const preview=view.preview,lost=preview&&change312==='lost',fresh=preview&&!preview.prior.has(id);
  if(preview)action=lost?'<button type="button" data-hour312="0">回现在</button>':
    '<small class="time312">'+(fresh?'新增<br>':preview.timed?'预计<br>':'')+(preview.timed?view.clock(rr.next.left).replace(' ','<br>'):'待测速')+'</small>';
  else if(exact)action=view.noReplace?'<small>队列中已预约 #'+(exact.idx+1)+'</small>':'<small>已预约</small>';
  else if(m.wildCount&&rr.next.left+rewind<=m.wildBefore)action='<small>来不及进章</small>';
  else if(locked)action='<small>未解锁</small>';
  else if(view.stop)action='<small>狙击暂停</small>';
  else if(!row.shot?.ok||row.shot.why!=='hit')action='<small>'+(row.shot?.why==='unknown'||!row.shot?'待核对':'抓不到')+'</small>';
  else if(same&&view.noReplace)action='<small>同次已有预约 #'+(same.idx+1)+'</small>';
  else if(same&&!wildEdit)action='<small>已排 '+esc(wildName(same.item.formId??same.item.id))+'</small>';
  else{
    const idx=WCHOICES.push(choice)-1;
    const text=same?'换成这只':row.lead690?'预约'+esc(wildName(id)):'预约';
    action=`<button type="button" data-wlock="${idx}" data-wq-add="${idx}" aria-label="${row.lead690?text:text+' '+esc(wildName(id))}">${text}</button>`;
  }
  const route=esc(m.label)+' · 第 '+part+' 段';
  if(row.follow849){
    const when=view.timed?' · 预计 '+view.clock(rr.next.left):'';
    const why=state==='have'?'可留 +1':row.reason;
    return `<div class="ws-follow" data-ws-follow="${at}" data-wid="${id}" data-hit-period="${period}">
      ${wildFace(id,true,'sm')}<div><b>第 ${period+1} 期可约${esc(when)}</b>
      <small>${esc(why)} · 还差 ${rr.next.left} 只</small><small>${route}</small></div>${action}
      <button type="button" data-wperiod="${period}" aria-label="第 ${period+1} 期自选">自选</button></div>`;
  }
  const left=rr.next.left+rewind;
  const win={min:m.wildBefore+1,max:m.wildBefore+m.wildCount};
  win.wait=Math.max(0,left-win.max);
  win.missed=left<win.min;
  const entry=m.wildCount?wildEntryText(win,rewind):'';
  const livEv679=!row.info&&state==='have'&&rowCanKeep679(row)&&typeof SNAP!=='undefined'&&SNAP&&window.PCP?.livingShiny679?PCP.livingShiny679(SNAP,D)?.evalId(id,rr.reg):null;
  const label=state==='have'&&livEv679?.canAdd?('已有·'+(livEv679.keep?.keepLabel||'可+1')):{miss:'未收集',gone:'曾有',have:'已有'}[state];
  const place=wildLocation(m);
  const odds=capTxt(capRate(id,GOLD_RAZZ));
  const ordCmp556=ord556&&row.shot?.shakes!=null?' '+(row.shot.ok?'>':'≤')+' 门槛 '+(ord556.need*100).toFixed(1)+'%':'';
  const shake556=row.shot?.why==='escape'&&Number.isInteger(row.shot.shakes)?'（第 '+(row.shot.shakes+1)+' 摇开）':'';
  const verdict=row.shot?(row.shot.why==='candy'?'重复个体无法入包':PCP.wildReason505(row.shot.why)+shake556+(Number.isFinite(row.shot.odds)&&row.shot.shakes!=null?' · 单球 '+capTxt(row.shot.odds)+ordCmp556:'')):'捕获条件待核实';
  const limits=condition103(view.chByIdx.get(m.ci),{...m,part},m.phase,m.wx,view.arrival(rr.next.left));
  const tags842=wildTags842(row,view,limits);
  const reason842=view.order842?.().goal(id).reason;
  if(row.info){
    const lead=row.lead690,info=row.info,prob=row.prob,uncertain=prob<.999999;
    const reasons=info.reasons.filter(t=>!t.includes('Mega')&&!t.includes('毕业队')).slice(0,lead?2:1);
    const name=wildName(id),when=view.clock(rr.next.left);
    const timing=when&&when!=='当前环境'?' · 预计 '+when:'';
    const warning=uncertain?'此形态约 '+Math.round(prob*100)+'%'+(row.safe<.999999?'，其他形态可能抓不到或换成经验糖':''):'';
    return `<article class="wild-row ws-pick${lead?' ws-lead':''}" data-wid="${id}" data-wstate="${state}" data-hit-period="${period}" data-ws-pick="${lead?'first':'alt'}">
      ${wildFace(id)}<details data-fold="wp-${m.ci}-${part}-${at}">
      <summary><span class="wild-title"><b>${esc(name)}</b><small class="${state}">${esc(state==='have'?'可留 +1':row.reason)}</small></span>
        <span class="ws-context842">${tags842}<span class="ws-sky">${esc(wildConditions(m.phase,m.wx,m.indoor))}</span></span>${reasons.length?'<span class="ws-reason">'+esc(reasons.join(' · '))+'</span>':''}
        <span class="wild-place">${route}</span>
        <span class="ws-time">还差 ${rr.next.left} 只野生${esc(timing)}</span>
        <span class="ws-odds" data-catch505="hit">${m.stages?.length>1?'若出此形态，':''}${esc(verdict)}</span>
        ${warning?'<span class="ws-risk">'+esc(warning)+'</span>':''}</summary>
      <div>${esc(info.reasons.filter(t=>!reasons.includes(t)).join(' · '))}${info.reasons.length>reasons.length?'<br>':''}
        ${esc([place,limits,entry].filter(Boolean).join(' · '))}${stageTxt(m)}
        ${info.heat>=2?'<br>交换热度参考异色行情，实际交换还要看个体和对方需求。':''}
        ${esc(familyStatus(id))} ${travelButton(m.ci)} ${PCP.huntIds.includes(id)?huntLink(id):''}</div>
      </details><div class="wild-act">${action}${lead?'<button type="button" data-ws-more="'+period+'" aria-expanded="false">本期自选</button>':''}</div></article>`;
  }
  const sort=view.preview||wildMode!=='all'?'':wildNav719.sort;
  const metric=sort==='number'?'#'+wildDex722(id):sort==='rare'?
    (m.myth?'幻兽':row.best?'最高出现率 '+capTxt(row.best):m.share>0?'本段出现率 '+capTxt(m.share):'出现率未知'):'';
  return `<article class="wild-row${fresh?' new312':lost?' lost312':''}${exact?' queued':''}" data-wstate="${state}" data-wid="${id}" data-hit-period="${period}">
    ${sprImg(id,true)}
    <details data-fold="wr-${m.ci}-${part}-${at}">
      <summary><span class="wild-title"><b>${esc(wildName(id))}</b>${metric?'<small class="ws-metric">'+metric+'</small>':''}<small class="${state}">${esc(state==='have'?label:reason842||label)}</small></span>
      ${tags842}${row.support753?'<span class="ws-reason" data-ws-helper>培育屋 · '+esc(row.support753)+'</span>':''}
      ${row.tags.label&&!limits?'<span class="wild-tag">'+esc(row.tags.label)+'</span>':''}
      ${verdict?`<span class="wild-meta" data-catch505="${row.shot?.why||'unknown'}">${m.stages?.length>1?'若出此形态，':''}${esc(verdict)}</span>`:''}
      <span class="wild-meta">${period+1}期 · 还差 ${rr.next.left} 只 · ${esc(wildConditions(m.phase,m.wx,m.indoor))}</span>${!tags842&&limits?`<small class="condition103">${esc(limits)}</small>`:""}
      <span class="wild-place">${esc(m.label)} · 第${part}段${row.tier?' · '+row.tier:''}${row.via?'（可从'+esc(wildName(row.via))+'进化）':''}</span>
      </summary>
      <div>      <span class="wild-meta">${esc(familyStatus(id))}${row.viaEgg?' · 可用异色亲本孵蛋':''}</span>
      <span class="wild-meta">${view.clock(rr.next.left)}${rr.done?' · 翻倍':''}${odds?' · 金果 '+odds:''}${m.myth?' · 幻兽':m.stages?.length>1?' · 可进化':''}</span>${row.tags.hint?esc(row.tags.hint)+'<br>':''}${row.tags.missing.length?'还缺 '+esc(row.tags.missing.map(x=>nm(x)).join('、'))+'<br>':''}${place?esc(place)+'<br>':''}${esc(entry)}${stageTxt(m)}${m.share>0?'<br>本段出现率 '+capTxt(m.share):''}${row.best&&!m.myth?' · 含进化前形态，最高 '+capTxt(row.best):''}${rare?'<br>稀有指数 '+rare.score:''} ${preview?'':travelButton(m.ci)} ${!preview&&PCP.huntIds.includes(id)?huntLink(id):''} ${row.viaEgg?'<button type="button" class="chip" data-t="breed">🥚 查看培育补图</button>':''}</div>
    </details><div class="wild-act">${action}</div></article>`;
}
function wildRoutes(rows){
  const grouped=new Map();
  for(const {entry:m,id,region,state} of rows){
    if(state==='have'||m.ci>SNAP.story.unlocked||!region.next||m.wildCount&&region.next.left<=m.wildBefore)continue;
    const key=JSON.stringify([m.ci,m.nm,region.next.at]);
    if(!grouped.has(key))grouped.set(key,{m,ids:new Set(),left:region.next.left});
    const g=grouped.get(key);
    g.ids.add(id);
    for(const stage of m.stages||[])if(stage.p>0&&!SNAP.dexShiny?.includes(+stage.id))g.ids.add(+stage.id);
  }
  const groups=[...grouped.values()].filter(g=>g.ids.size>=2).sort((a,b)=>b.ids.size-a.ids.size||a.left-b.left);
  if(!groups.length)return '';
  return `<details class="why" data-fold="wild-routes"><summary>同路可选 · ${groups.length} 处</summary>
    <p class="sub">同一闪点的不同分段或随机结果，每期只能选一个。点地点筛选。</p>
    ${groups.slice(0,8).map(g=>`<p><button class="chip" data-route-name="${esc(wildLocation(g.m))}">${esc(g.m.label)} · ${esc(wildLocation(g.m))}</button> 还差 ${g.left} 只<br>${[...g.ids].map(id=>esc(wildName(id))).join('、')}</p>`).join('')}</details>`;
}
function wildRescueMarkup516(view,srcRows){
  if(!view||!PCP.wildRescue516||!D.wild||!D.species||!D.capture||!SNAP?.seed)return '';
  const info=view.rescue516?.(srcRows,WFILT);
  if(!info)return '';
  const needTxt=Number.isFinite(info.minNeed)?(info.impossibleAt?'这次的单球捕获率要超过 '+(info.minNeed*100).toFixed(1)+'%，金果最高只有 90%。':'本期最低门槛 '+(info.minNeed*100).toFixed(1)+'%，单球捕获率要高于这个数。'):'';
  if(view.stop)return needTxt?'<p class="sub" data-wrescue516>'+esc(needTxt)+'</p>':'';
  const fmtList=list=>(list||[]).map(x=>esc(x.name)+'（'+esc(x.label)+(x.count&&info.timed?' · 需 '+x.count+' 颗':'')+'）').join('、');
  const qw=info.queuedWarn;
  const qAlert=qw?`<p class="sub" data-wqueue-warn556 style="color:#fca5a5"><b>⚠️ 预约 #${qw.idx+1} 必逃</b> · ${esc(qw.name)}（#${qw.at} 门槛 ${(qw.need*100).toFixed(1)}% · 当前 ${capTxt(qw.odds)}，第 ${(qw.shakes??0)+1} 摇脱${qw.impossible?' · 超90%上限':''}） <button type="button" class="chip" data-wq-del="${esc(qw.uid)}">移出</button></p>`:'';
  const lines=[];
  for(const o of info.options){
    if(o.kind==='off'||o.kind==='full')lines.push(`<li>${esc(o.text)}</li>`);
    else if(o.kind==='berry')lines.push(`<li><b>吃${esc(o.label)}</b>（背包 ${o.bag}） · 预计可抓 ${o.total} 处${o.miss?'（含未收集 '+o.miss+'）':''} · 如 ${fmtList(o.samples)}</li>`);
    else if(o.kind==='region')lines.push(`<li><b>换其他已解锁地区</b> · 预计可抓 ${o.total} 处${o.miss?'（含未收集 '+o.miss+'）':''} · 如 ${fmtList(o.samples)} <button type="button" class="chip" data-wreg516="all">看全部地区</button></li>`);
    else if(o.kind==='filter')lines.push(`<li><b>改看已有或曾有的目标</b> · 预计可抓 ${o.total} 处 · 如 ${fmtList(o.samples)} <button type="button" class="chip" data-wfilt="all">看全部状态</button></li>`);
    else if(o.kind==='pool')lines.push(`<li><b>吃${esc(o.label)}换出怪池</b>（背包 ${o.bag}） · 同序号预计可抓 ${o.total} 处${o.miss?'（含未收集 '+o.miss+'）':''} · 如 ${fmtList(o.samples)}</li>`);
    else if(o.kind==='starf')lines.push(`<li><b>吃${esc(o.label)}</b>（背包 ${o.bag}） · 新闪点还差 ${o.left} 只，预计可抓 ${o.total} 处${o.miss?'（含未收集 '+o.miss+'）':''} · 如 ${fmtList(o.samples)}</li>`);
    else if(o.kind==='starf_expire')lines.push(`<li><b>停刷，等星桃果到期后再找下一只</b>（约 ${o.waitMin} 分钟后回 ×1 倍率） · 闪点移至 #${o.at}${Number.isFinite(o.need)?'（门槛 '+(o.need*100).toFixed(1)+'%）':''}，还差 ${o.left} 只${o.berryLabel?'，配'+esc(o.berryLabel):''}预计可抓 ${o.total} 处${o.miss?'（含未收集 '+o.miss+'）':''} · 如 ${fmtList(o.samples)}</li>`);
    else if(o.kind==='wait_sky')lines.push(`<li><b>停刷等 ${o.hours} 小时换天气或昼夜</b>${o.berryLabel?'（并配'+esc(o.berryLabel)+'）':''} · 同序号 #${o.at} 预计可抓 ${o.total} 处${o.miss?'（含未收集 '+o.miss+'）':''} · 如 ${fmtList(o.samples)}${o.hours<=2?` <button type="button" class="chip" data-hour312="${o.hours}">预览晚 ${o.hours} 小时</button>`:''}</li>`);
  }
  const near=info.later;
  if(near)lines.push('<li>现在用果会提前到期。距离 '+esc(near.place)+' 的 '+esc(near.name)+' 还有 '+near.left+' 只，预计到达前一小时内用 1 颗'+esc(near.label)+'，届时再核对。</li>');
  const nc=info.nextCatchable;
  if(nc)lines.push(`<li><b>下一期可抓的异色</b> · 第 ${nc.period+1} 期 #${nc.at}${Number.isFinite(nc.need)?'（门槛 '+(nc.need*100).toFixed(1)+'%）':''}，还差 ${nc.left} 只${nc.berryLabel?'，配'+esc(nc.berryLabel):''}预计可抓 ${nc.total} 处${nc.miss?'（含未收集 '+nc.miss+'）':''} · 如 ${fmtList(nc.samples)} <button type="button" class="chip" data-wperiod="${nc.period}">跳到第 ${nc.period+1} 期</button></li>`);
  if(!lines.length&&!needTxt&&!qAlert)return '';
  const advice=lines.length?'<details class="ws-note" data-fold="ws-rescue"><summary>其他办法和下一期机会</summary><ul>'+lines.join('')+'</ul></details>':'';
  return `<div class="wild-empty-rec" data-wrescue516>${qAlert}${needTxt?'<p class="sub">'+esc(needTxt)+'</p>':''}${advice}</div>`;
}
function quickWildFilters(){
  if(wildEdit||delay312)return '';
  return `<div class="ws-quick">
    <button data-wcatch505="${WCATCH505?'all':'hit'}">${WCATCH505?'含抓不到':'只看可抓'}</button>
    ${[['miss','未收集'],['keep2','可 +1']].map(([k,label])=>{
      const on=!wildSuggest690&&WFILT===k;
      return `<button data-wfilt="${on?'smart':k}" aria-pressed="${on}">${label}</button>`;
    }).join('')}
    <button data-wmode="${wildMode==='special'?'all':'special'}" aria-pressed="${wildMode==='special'}">特殊</button>
    <button data-ws-filters>更多筛选</button></div>`;
}
function wildSort719(list,view){
  // The full list uses the same top choices as the cards. Never sort the
  // shared route cache in place, or subsequent filters inherit this order.
  const sort=wildNav719.sort;
  const order=sort==='smart'&&view.order842?.(),ranks=new Map();
  if(order)for(const r of list)ranks.set(r,order.rank(r.id,r.entry,r.entry.stages?.find(st=>st.id===r.id)?.p??1));
  const rank=r=>r.state==='miss'?0:r.state==='gone'?1:2;
  const by={
    smart:(a,b)=>order?PCP.compareWild842(ranks.get(a),ranks.get(b))||a.region.next.left-b.region.next.left||
      Number(b.entry.ci===SNAP.rst?.ch)-Number(a.entry.ci===SNAP.rst?.ch)||a.entry.wildBefore-b.entry.wildBefore||
      a.entry.ci-b.entry.ci||a.part-b.part||a.id-b.id:0,
    missing:(a,b)=>rank(a)-rank(b),
    odds:(a,b)=>(b.shot?.odds??-1)-(a.shot?.odds??-1),
    rare:(a,b)=>Number(!!b.entry.myth)-Number(!!a.entry.myth)||wildChance722(a)-wildChance722(b),
    time:(a,b)=>a.region.next.left-b.region.next.left,
    number:(a,b)=>wildDex722(a.id)-wildDex722(b.id)||a.id-b.id
  };
  const available=r=>r.shot?.why==='hit'&&wildReachable479(r,view.rewind,view.unlocked);
  const compare=(a,b)=>(sort==='smart'&&Number(available(b))-Number(available(a)))||by[sort](a,b);
  if(wildNav719.routes||view.species717)return list.slice().sort(compare);
  // Collapse only equal forms at the same encounter. In the all-routes
  // view a late arrival must not mask a usable route to the same form.
  const best=new Map(),alreadyChecked=view.onlyHits&&(wildNav719.list||wildEdit);
  for(const r of list){
    const key=r.id+'|'+r.region.next.at,old=best.get(key);
    if(!old){best.set(key,r);continue}
    const access=alreadyChecked?0:Number(available(r))-Number(available(old))||
      Number(wildReachable479(r,view.rewind,view.unlocked))-Number(wildReachable479(old,view.rewind,view.unlocked));
    if(access>0||!access&&compare(r,old)<0)best.set(key,r);
  }
  return [...best.values()].sort(compare);
}
function wildSortBar719(view){
  const choices=[['smart','推荐顺序'],['missing','未收集优先'],['odds','单球率从高到低'],['rare','稀有度从高到低'],['time','最快遇到'],['number','图鉴编号']];
  return '<div class="ws-sort"><select id="ws-sort" aria-label="候选排序">'+choices.map(([k,t])=>'<option value="'+k+'" '+(wildNav719.sort===k?'selected':'')+'>'+t+'</option>').join('')+'</select>'+
    (view.species717?'<button data-ws-all>清除 · '+esc(wildName(view.species717))+' ×</button>':'<button data-ws-routes aria-pressed="'+wildNav719.routes+'">'+(wildNav719.routes?'合并同种':'展开同种路线')+'</button>')+'</div>';
}
function wildQueryMatch312(view,filter){
  const q=wildQuery.trim().toLowerCase().normalize('NFKC').replace('甜甜秘','甜甜蜜');
  const number=/^#?\d+$/.test(q)?Number(q.replace('#','')):null;
  const matchesQuery=q&&(row=>{
    const {entry:m,id,part}=row;
    if(number!=null)return id===number||filter!=='goal'&&wildDex722(id)===number;
    if(!row.search)row.search=[wildName(id),row.tags?.search,row.support753?'培育屋 孵化屋 饲育屋 辅助 '+row.support753:'',id,m.label,wildLocation(m),'第'+part+'段',...(m.stages||[]).map(st=>wildName(st.id))].join(' ').toLowerCase().normalize('NFKC');
    return row.search.includes(q);
  });
  return {q,matchesQuery,matchesFilter:wildMatcher729(filter,view)};
}
// One filtered view of the current forecast. Rows keep their original order.
// A new departure, trainer, period or filter creates a new frame.
function waitSelection312(view,f){
  if(f.selection?.query===wildQuery)return f.selection;
  const criteria=wildQueryMatch312(view,WFILT);
  const keep=r=>(!criteria.q||criteria.matchesQuery(r))&&criteria.matchesFilter(r)&&
    (!view.onlyHits||!wildNav719.list||wildReachable479(r,view.rewind,view.unlocked));
  const paused=view.onlyHits&&view.stop;
  const all=paused?[]:f.all.filter(keep),lost=paused?[]:f.lost.filter(keep);
  const add=all.filter(r=>!f.prior.has(r.id));
  const size=list=>new Set(list.map(r=>r.id)).size;
  const counts={all:size(all),add:size(add),lost:size(lost)};
  return f.selection={query:wildQuery,criteria,all,add,lost,counts};
}
function wildResults(front){
  // Refresh both results without replacing the search field or period controls.
  const present=(first,rest)=>{
    if(!front)return first+rest;
    front.html=first;
    return rest;
  };
  WCHOICES=[];
  const {period}=wildView;
  const enabled=!wildEdit&&wildMode==='all'&&wildView.frame;
  const f=enabled&&delay312?wildView.frame(delay312):null;
  const view=f?{...wildView,preview:f,...(change312==='lost'?{}:{arrival:n=>f.forecast.timeOf(n),clock:f.clock})}:wildView;
  const rawList=wildView.sourceRows?wildView.sourceRows():[];
  const rows=wildView.filtered();
  const smart=wildSuggest690&&WFILT==='miss'&&!wildEdit&&wildMode==='all'&&!f;
  const searching=wildQuery.trim();
  const species=smart&&!searching&&wildView.species717;
  const filter=smart&&(searching||species||wildView.more690||!WCATCH505)||wildEdit&&WFILT==='goal'?'all':WFILT;
  const selection=f&&waitSelection312(view,f);
  const {q,matchesFilter,matchesQuery}=selection?.criteria||wildQueryMatch312(view,filter);
  let found=selection?selection[change312]:rows.filter(r=>{
    if(q&&!matchesQuery(r))return false;
    if(species&&r.id!==species)return false;
    if(wildNav719.list&&!wildEdit&&wildMode==='all'&&wildView.qByAtMap?.has(r.region.next.at))return false;
    if((wildNav719.list||wildEdit)&&WCATCH505&&!wildReachable479(r,view.rewind,view.unlocked))return false;
    if(!matchesFilter(r))return false;
    if(!wildEdit)return true;
    const m=r.entry;
    const exact=wildView.qExactMap.get(m.ci+'|'+m.nm+'|'+r.part+'|'+r.region.next.at)?.item;
    return !(exact?.uid===wildEdit&&exact.id===m.id&&(exact.formId??exact.id)===r.id);
  });
  let explain556='',overview='',blocked690=false,hiddenN=0;
  if(!wildEdit&&wildMode==='all'&&wildView.R&&window.PCP?.wildOrdinalInfo556){
    const seenAt=new Set(),ords=[];
    for(const rg of (f?.rows?.map(r=>r.region)||wildView.regions||[])){
      const at=rg?.next?.at;
      if(Number.isSafeInteger(at)&&!seenAt.has(at)){seenAt.add(at);const inf=PCP.wildOrdinalInfo556(wildView.R,at);if(inf)ords.push(inf)}
    }
    if(ords.length){
      const minNeed=Math.min(...ords.map(x=>x.need)),deadAll=ords.every(x=>x.impossible);
      const threshold=ords.length===1?'本期门槛 '+(minNeed*100).toFixed(1)+'%':'各区门槛 '+ords.map(x=>(x.need*100).toFixed(1)+'%').join(' / ');
      const count=smart&&!q&&!species&&wildView.onlyHits&&!found.length&&!wildView.more690?rows.length:found.length;
      overview='<div class="ws-overview">'+esc(threshold)+' · '+(deadAll?'金果也抓不到':count+(wildView.onlyHits?(q?' 处匹配且预计可抓':' 处预计可抓'):' 处匹配路线'))+'</div>';
      // Only rejected routes can contribute to the hidden count.
      if(wildView.onlyHits&&rawList.length>rows.length){
        for(const r of rawList){
          if(r.shot?.ok||species&&r.id!==species||q&&!matchesQuery(r))continue;
          if(matchesFilter(r))hiddenN++;
        }
      }
      const ordSummary=ords.map(x=>'#'+x.at+' 门槛 '+(x.need*100).toFixed(1)+'%').join(' / ');
      blocked690=deadAll;
      const hideNote=hiddenN>0?' · 已隐藏 '+hiddenN+' 处抓不到或无法入包的路线':'';
      const capSummary=deadAll?'这次用金果也抓不到':minNeed>=.75?'至少需要金色蔓莓果':minNeed>=.6?'至少需要蔓莓果':'要看目标的捕获率';
      const wxExplain=deadAll
        ?'天气能换掉遇到的种类，但同一野生序号的门槛不变。换地区或星桃果到期后，如果异色出现的序号变了，才有机会抓到。'
        :'等天气、换地区，可能遇到更容易抓的种类。树果要在遇到时仍有效。';
      explain556=`<details class="why ws-note" data-fold="wild-principle556" data-wild-explain556><summary>怎么看投球结果</summary>
        <p>${esc(ordSummary)} · ${esc(capSummary+hideNote)}</p>
        <p>游戏按野生序号决定 4 次摇球结果。单球捕获率要高于这次的门槛。无果上限 60%，蔓莓果 75%，金色蔓莓果 90%。${wxExplain}</p>
        <p>不同地区的第 ${period+1} 期可能出现在不同序号。时间按北京时间估算，换图、变速或树果到期后会重新核对。</p></details>`;
    }
  }
  const focus=smart&&!q&&wildView.onlyHits&&wildView.picks690&&wildOwnerOk479(view);
  const picks=focus?wildView.picks690():[];
  const showAll=focus&&wildView.more690;
  const booked=wildView.booked719||[];
  const showBooked=booked.length&&!wildEdit&&!f&&wildMode==='all'&&!q;
  const visibleBooked=showBooked?booked.filter(it=>wildNav719.list||it.uid!==view.active690?.uid):[];
  const bookedHtml=visibleBooked.length?'<div data-ws-booked role="status">'+visibleBooked.map(it=>{
    const other=view.sharedPeriod722(it,period);
    const note=other?'<small>与第 '+other+' 期是同一次遇怪</small>':'';
    return '<div class="ws-booked">'+wildFace(it.formId||it.id,!it.normal506)+'<div class="wq-main"><b>已排 '+esc(wildName(it.formId||it.id))+'</b>'+view.bookingInfo(it)+note+'</div>'+view.periodButton719(it)+'</div>';
  }).join('')+'</div>':'';
  const nextFree=()=>{const i=wildView.nextFree719?.();return i>=0?'<button data-wperiod="'+i+'">'+(i<period?'前面可排':'下个可排')+' · 第 '+(i+1)+' 期</button>':''};
  if(showBooked&&view.allBooked719&&!blocked690&&(!wildNav719.list||!found.length)){
    PCP.stopWild521?.();
    const follow=focus&&!showAll&&view.follow849;
    return present(bookedHtml+(follow?wildRow(follow,view):'<div class="ws-links">'+nextFree()+'</div>'),explain556);
  }
  if(focus&&!showAll&&picks.length){
    PCP.stopWild521?.();
    const top=picks[0],fresh=top.miss;
    const candidates=fresh?picks.filter(r=>r.miss):picks;
    const main=wildRow({...top,lead690:true},view);
    const options=candidates.slice(1,3).map(r=>wildRow(r,view)).join('');
    const next=!fresh&&wildView.findGap690&&wildView.nextGap?.();
    const later=!fresh&&view.reg==='all'&&period+1<view.count?
      (next?.kind==='miss'&&Number.isInteger(next.period)?'<button data-wperiod="'+next.period+'">第 '+(next.period+1)+' 期 · '+esc(wildName(next.formId))+'</button>':
       wildView.findGap690?'<small role="status">后续 '+(view.count-period-1)+' 期暂未发现新异色</small>':'<button data-ws-gap>找下一只新异色</button>'):'';
    const note=wildView.auto690&&view.skip690.includes(top.region.next.at)?'已取消本次自动预约，仍可手动选择。':wildView.auto690&&top.safe<.999999?'其他形态可能无法入包，全自动会另选安全路线。':!view.timed?'正在测速，暂按当前天气和时段估算。':Number.isFinite(view.cut)?'已计入星桃果到期时间。':'';
    const caption=fresh?'优先补图鉴':top.state==='gone'?'推荐补回曾有的异色':'推荐多留一只';
    const seen=new Set(candidates.map(r=>r.id));
    for(const r of fresh?found:rows){
      if(seen.size>=10)break;
      if(r.shot?.why==='hit'&&wildReachable479(r,view.rewind,view.unlocked))seen.add(r.id);
    }
    const icons=[...seen].map(id=>`<button type="button" data-ws-species="${id}">${sprImg(id,true)}<span>${esc(wildName(id))}</span></button>`);
    const more=!fresh?'<button data-wfilt="have">查看已有异色</button>':'';
    return present(`<section class="ws-suggestions"${fresh?'':' data-wempty="owned"'}>
      ${bookedHtml}<div class="ws-kicker"><b>第 ${period+1} 期 · ${caption}</b>${overview}</div>${main}
      ${note?'<small class="ws-context">'+note+'</small>':''}</section>`,
      `      ${options?'<div class="ws-subhead">也可以选</div><div class="ws-alt">'+options+'</div>':''}
      <div class="ws-subhead">自己挑 · 点图标看路线</div>
      ${quickWildFilters()}
      <div class="ws-icons">${icons.join('')}</div>
      ${more||later?'<div class="ws-links">'+more+later+'</div>':''}${explain556}`);
  }
  const combo=filter!=='goal'&&!found.length&&!view.stop&&!q&&!f&&!wildEdit&&wildMode==='all'&&wildView.onlyHits?wildView.combo521?.()||'':'';
  if(!combo)PCP.stopWild521?.();
  const sortable=!f&&wildMode==='all'&&found.length>0;
  if(sortable)found=wildSort719(found,view);
  const pages=Math.max(1,Math.ceil(found.length/WILD_PAGE_SIZE));
  wildPage=Math.max(0,Math.min(pages-1,wildPage));
  const start=wildPage*WILD_PAGE_SIZE;
  const summary=wildEdit?'同次可替换':'';
  const nav=`<div class="wild-pages"><span>${found.length}${sortable&&!wildNav719.routes&&!species?' 项':' 处'}</span>${pages>1?`<button data-wpage="-1" ${wildPage?'':'disabled'} aria-label="上一页">‹</button><span>${wildPage+1} / ${pages}</span><button data-wpage="1" ${wildPage+1<pages?'':'disabled'} aria-label="下一页">›</button>`:''}</div>`;
  if(!found.length&&filter==='goal'){
    const why=view.stop||(!wildView.onlyHits?'当前范围没有符合收藏目标的路线。':'当前范围没有能直接补上收藏缺口的路线。');
    return bookedHtml+overview+'<div class="ws-empty">'+why+'<div class="ws-links"><button data-wfilt="keep2">查看能再留一只的目标</button></div></div>'+explain556;
  }
  if(!found.length&&q&&!f&&!wildEdit&&wildMode==='all'&&!view.stop){
    // The cross-period result can be a pre-evolution absent from this period.
    // Offer blocked routes only when they match the current query.
    const hint=hiddenN?'<div class="ws-links"><button data-wcatch505="all">查看第 '+(period+1)+' 期 '+hiddenN+' 处抓不到的原因</button></div>':
      '<p class="wild-none" data-empty842>第 '+(period+1)+' 期未找到匹配路线。试试完整名称、编号或地点。</p>';
    return present(hint,(view.onlyHits||wildNav719.list?'':quickWildFilters())+wildFallback(q)+explain556);
  }
  if(!found.length&&!f&&wildView.onlyHits&&(view.stop||!q&&blocked690||rawList.some(r=>!r.shot?.ok&&matchesFilter(r)))){
    const why=view.stop||(q?'第 '+(period+1)+' 期没有能直接抓到的匹配目标。':blocked690?'这次用金果也抓不到。':'本期暂无符合条件且能抓到的目标。');
    const rescue=!q&&!wildEdit&&wildMode==='all'?wildRescueMarkup516(wildView,rawList):'';
    const jump=!view.stop&&!q&&!wildEdit&&wildMode==='all'?nextFree():'';
    return present(bookedHtml+'<div class="ws-empty"><b>'+why+(wildEdit?'原预约保留。':'')+'</b>'+
      (blocked690&&!q&&!view.stop?'<p>换天气也不会降低这次的捕获门槛。'+(view.unlocked>=83?'留在巨人洞窟继续练级，等下一次。':'留在当前地图继续练级。')+'</p>':'')+
      '<div class="ws-links">'+jump+'<button data-wcatch505="all">查看全部及原因</button></div></div>',
      overview+rescue+(combo?'<details data-fold="wild-combo690" class="ws-note"><summary>比较等待和树果组合</summary>'+combo+'</details>':'')+explain556);
  }
  if(!found.length&&f)return explain556+'<p class="wild-none">这个时段没有符合筛选的地点</p>';
  const unavailable=wildNav719.list&&!wildEdit&&!wildView.onlyHits&&!q&&!f&&found.length&&
    !found.some(r=>r.shot?.why==='hit'&&wildReachable479(r,view.rewind,view.unlocked));
  const notice=unavailable||view.stop?'<div class="ws-empty">'+(view.stop||'本期所列路线暂无可抓目标。'+(view.unlocked>=83?'留在巨人洞窟继续练级。':'留在当前地图继续练级。'))+'</div>':'';
  const tools=bookedHtml+(f?'':overview)+notice+(sortable?wildSortBar719(view):'')+(wildNav719.list?'':quickWildFilters());
  if(!found.length)return tools+explain556+combo+(wildEdit?'<p class="wild-none">此范围没有同次候选，原预约保留。</p>':wildFallback(q)||wildPeriodEmpty479(rows,view,q)||'<p class="wild-none">当前条件没有匹配地点</p>');
  return tools+(showAll&&!wildNav719.list?'<div class="ws-links"><button data-ws-more aria-expanded="true">返回推荐</button></div>':'')+`<div class="wild-result-head">${wildMode!=='all'?'未来 '+wildView.count+' 期':summary||'第 '+(period+1)+' 期'}${f?overview:''}${nav}</div>
    <div class="wild-grid">${found.slice(start,start+WILD_PAGE_SIZE).map(r=>wildRow(r,view)).join('')}</div>${pages>1?nav:''}${explain556}`;
}
function updateWildResults(){
  const box=document.getElementById('wild-results');
  if(!box||!wildView)return;
  // Scrolling can defer a new snapshot's paint past a tap. Keep the user's
  // selection and rebuild with the new snapshot before projecting route rows.
  if(wildView.snap690!==SNAP){render();return}
  const folds=new Set(Array.from(box.querySelectorAll?.('details[data-fold][open]')||[],node=>node.dataset.fold));
  const first=box.querySelector?.('[data-ws-first]'),items=box.querySelector?.('[data-ws-items]');
  if(first&&items){
    const front={html:''};
    items.innerHTML=wildResults(front);
    if(first.firstChild||front.html)first.innerHTML=front.html;
    box.classList.toggle('ws-browsing',!!(wildQuery.trim()||wildView.more690));
  }else box.innerHTML=wildResults();
  if(delay312&&!wildEdit&&wildMode==='all'){
    const {counts}=waitSelection312(wildView,wildView.frame(delay312));
    for(const button of document.querySelectorAll('#hunt-periods [data-diff312]')){
      const number=button.firstElementChild,value=String(counts[button.dataset.diff312]);
      if(number&&number.textContent!==value)number.textContent=value;
    }
  }
  if(folds.size)for(const node of box.querySelectorAll('details[data-fold]'))if(folds.has(node.dataset.fold))node.open=true;
  MAINHTML=null;
}

function rotomWindows(chapters,phase,weatherOf,caught){
  if(!SNAP.wildGifts)return '';
  const alerts=[];
  for(const rule of PCP.rotomRoutes){
    if(SNAP.dexShiny?.includes(rule.id)||SNAP.wildGifts[rule.key]||(rule.id!==479&&!caught.has(479)))continue;
    const chapter=chapters.find(ch=>ch.reg==='sinnoh'&&ch.routes.some(route=>route.nm===rule.route));
    if(!chapter||(SNAP.story&&chapter.i>SNAP.story.unlocked))continue;
    if(!PCP.rotomActive(rule,phase,weatherOf(chapter.i,rule.route,false)))continue;
    alerts.push(`<div><b>${esc(wildName(rule.id))}</b> · ${esc(chapter.label)} ${rule.place}（${rule.hint}）</div>`);
  }
  return alerts.length?`<details class="wild-events" data-fold="rot-events"><summary>可解锁洛托姆 · ${alerts.length} 处</summary>${alerts.join('')}<small>首次事件不出闪</small></details>`:'';
}
function wildEntryText(win,rewind){
  if(!win)return '';
  if(win.missed)return '从本章开头进入已来不及';
  if(!win.wait)return rewind?'现在从目标章开头进入，当前野生战会回退，不要等结算':'现在就从本章开头进入';
  const count=win.max>win.min?`${win.wait} 到 ${win.wait+win.max-win.min}`:`正好 ${win.wait}`;
  const current=rewind?'（含正在打的这只）':'';
  return `在别处再打完 ${count} 只普通野生${current}后，从本章开头进入`+(win.max===win.min?'，多打 1 只就会错过，建议用自动锁定':'');
}
let rotomOpen=false;
let huntChoice=479,huntPanelState={},huntOpen=true,huntByPeriod=true;
function questProgress(s){
  const f=s.items?.['axew-fang'],cells=s.items?.['zygarde-cell'];
  const counter=(v,goal)=>Number.isFinite(v)?v+' / '+goal+' · 还缺 '+Math.max(0,goal-v):'等待读取新存档';
  const badge=s.story?.badges?.includes('Maître Unys');
  const full=(s.eggs||[]).length>=Math.max(1,s.incubators||1);
  const rows=[],names=[];
  const got=id=>s.dexCaught?.includes(id)||s.dexShiny?.includes(id)||s.mons?.some(m=>+m.i===id);
  function add(id,name,detail,guide,bar=''){
    names.push(name);
    rows.push(`<div class="pcp-result">${sprImg(id,false,'ag-face')}<b>${name} · ${detail}</b>${bar}<br>${guide}</div>`);
  }
  if(!s.wildGifts?.['axew-nest']&&!got(610))add(610,'牙牙',counter(f,10),
    '合众第7章「喷射徽章」 · 吹寄洞穴 '+huntLink(610)+'<br>不足 10 个时，每次生成路段有 10% 概率出现断牙拾取点。集齐后找巢穴。',meter(f,10,'牙牙断牙'));
  if(!got(636))add(636,'燃烧虫',s.eggs?.some(e=>+e.id===636)?'正在孵化':s.wildGifts?.['egg:636']?'已发现 · 请核对饲育屋':!badge?'需合众冠军徽章':full?'满槽也可在大晴天触发':'等大晴天',
    '合众第4章「古代城」 · 荒野名胜区 '+huntLink(636)+'<br>取得合众冠军徽章后，在当地大晴天首次前往可获得任务蛋。满槽时蛋会等待空位，无需再等天气。');
  const sinnohBadge=s.story?.badges?.includes('Maître Sinnoh'),mq=s.manaphy616||null;
  const manaphyEgg=s.eggs?.find(e=>+e.id===490),manaphyInTeam=(s.team||[]).some(uid=>s.mons?.some(m=>String(m.u)===String(uid)&&+m.i===490));
  if(!got(490)){
    const d1=mq&&mq.hatched!=null&&mq.q1!=null?Math.max(0,mq.hatched-mq.q1):null;
    add(490,'玛纳霏（首颗蛋）',manaphyEgg?'正在孵化':s.wildGifts?.['egg:490']?'已发现 · 请核对饲育屋':!sinnohBadge?'需神奥冠军徽章':d1!=null?(d1>=20?'已满 20 蛋 · 去神奥水路领蛋':counter(d1,20)):'冠军后孵满 20 蛋可领',
      '神奥 220 / 223 / 226 号水道<br>成为神奥冠军后再孵满 20 颗蛋，首次前往三处水路之一必得任务蛋。首颗蛋锁非闪，无需异色树果；满槽时会排队待空位。',d1!=null&&!s.wildGifts?.['egg:490']?meter(d1,20,'玛纳霏首蛋进度'):'');
  }else if(!s.wildGifts?.['egg:490:shiny']||manaphyEgg){
    const d2=mq&&mq.hatched!=null&&mq.q2!=null?Math.max(0,mq.hatched-mq.q2):null;
    const allShiny=s.mons?.filter(m=>+m.i===490).length>0&&s.mons.filter(m=>+m.i===490).every(m=>m.s);
    const st2=s.wildGifts?.['egg:490:shiny']&&manaphyEgg?'正在孵化':!sinnohBadge?'需神奥冠军徽章':d2!=null&&d2<100?counter(d2,100):!manaphyInTeam?'请先把玛纳霏放进出战队伍':d2!=null?'条件已齐 · 携玛纳霏去神奥水路领蛋':'孵出玛纳霏后再孵满 100 蛋可领';
    add(490,'玛纳霏第二颗蛋',st2,
      '神奥 220 / 223 / 226 号水道<br>孵出玛纳霏后再孵满 100 颗蛋、把玛纳霏带进队伍前往神奥水路必得第二颗任务蛋（'+(allShiny?'当前全异色则出普通':'必出异色')+'，固定颜色无需消耗异色树果）。',d2!=null&&!s.wildGifts?.['egg:490:shiny']?meter(d2,100,'玛纳霏二蛋进度'):'');
  }
  if(!got(718))add(718,'基格尔德',counter(cells,100),
    '同时持有哲尔尼亚斯和伊裴尔塔尔后，在卡洛斯打符合条件的普通野生战，每次判定 5%。进度含跨区暂存。收集后查看卡洛斯第18章「打败联盟后」 · 终结洞窟。',meter(cells,100,'基格尔德细胞'));
  return rows.length?`<details data-fold="quest-tracker" class="pcp-book"><summary>🧩 隐藏事件 · ${names.join('、')}</summary>${rows.join('')}</details>`:'';

}
const huntGroups=[
 ['特殊条件',[479,47901,47902,47903,47904,47905,442,20126,20127,71003,71002,71001,636,610,570]],
 ['御三家',[1,4,7,152,155,158,252,255,258,387,390,393,495,498,501,650,653,656]],
 ['其他',[113,235]],
 ['🍯 甜甜蜜',[446,412,41201,41202,415,420,190,214,265]],
 ['轮换与后院',[349,352,311,312]]
];
function huntLink(id){
  return `<button type="button" class="chip" data-special-jump="${id}">✨ 去狙击${esc(PCP.huntNames.get(id))}</button>`;
}
function eggHints(){
  const caught=new Set([...(SNAP.dexCaught||[]),...(SNAP.dexShiny||[]),...(SNAP.mons||[]).map(m=>+m.i)]);
  const rows=[];
  const add=(ids,txt)=>{const left=ids.filter(i=>!caught.has(i));if(left.length)rows.push('<div>'+left.map(i=>sprImg(i,false,'ag-face')).join(' ')+txt+'</div>')};
  add(PCP.rotomRoutes.map(r=>r.id),'洛托姆 · 先抓普通形态，再找对应电器事件。');
  const soul=Number(SNAP.items?.soul)||0;
  if(!caught.has(442))add([442],'花岩怪 · 首次需指定幽灵图鉴和灵魂 '+soul+'/108'+meter(soul,108,'灵魂收集'));
  add([20126,20127],'未知图腾 ! 和 ? · 阿露福遗迹需雷暴，随意遗迹需夜间雷暴。');
  add([71003,71103],'特大南瓜精 · 16号道路夜间，联系绳进化成特大南瓜怪人。');
  if(!caught.has(17201))add([17201],'刺刺耳皮丘 · '+esc(PCP.pichu.plan(SNAP,D.wild?.key).headline)+' <button class="chip" data-t="breed">培育屋 ›</button>');
  add([90225],'插画家皮卡丘 · 无异色');
  return rows.length?'<details data-fold="rare-eggs"><summary>🧩 彩蛋与特殊获取 · 缺 '+rows.length+' 组</summary>'+rows.join('')+'</details>':'';
}
function huntCards(id){
  const active=huntByPeriod?-1:huntGroups.findIndex(([,ids])=>ids.includes(id));
  const helper=x=>PCP.wildSupport753(SNAP,x);
  const priority=x=>wildView?.order842?.().goal(x).tier??(SNAP.dexShiny?.includes(x)?7:1);
  const sorted=ids=>ids.slice().sort((a,b)=>priority(a)-priority(b));
  const first=ids=>sorted(ids)[0];
  return `<div class="hunt-tabs">${huntGroups.map(([title,ids],i)=>`<button type="button" data-special="${first(ids)}" aria-pressed="${active===i}">${title} ${ids.length}</button>`).join('')}</div>
  ${huntByPeriod?'':`<div class="hunt-cards">${sorted(huntGroups[active]?.[1]||[id]).map(x=>{
    const limits=[...new Set(PCP.huntRoutes.filter(r=>r.id===x).map(r=>r.hint).filter(Boolean))].join(' / ');
    const hint=[helper(x)?'培育屋 · '+helper(x):'',familyIndex().seen.has(x)?'图鉴已亮':PCP.unlockRule(SNAP,x)?'先解锁':'',limits].filter(Boolean).join(' · ');
    return `<button type="button" data-special="${x}" aria-pressed="${id===x}">${sprImg(x,true)}<b>${esc(PCP.huntNames.get(x))}</b><small>${esc(hint)}</small></button>`;
  }).join('')}</div>`}`;
}
pcpAppBus588.on(document,'click',e=>{
  if(e.target.closest('[data-pick-period]')){
    // Switching views must not move a player from a later period back to #1.
    if(!huntByPeriod||guide105){guide105=false;huntByPeriod=huntOpen=true}
    else if(wildNav719.list){const i=WPERIOD;defaultWild105();WPERIOD=i}
    else return;
    render();return;
  }
  const b=e.target.closest('[data-special],[data-special-jump]');
  if(!b)return;
  const id=Number(b.dataset.special||b.dataset.specialJump);
  if(!PCP.huntIds.includes(id))return;
  wildNav719.queue=false;wildNav719.clear=null;
  guide105=false;wildEdit=null;WREG='all';wildMode='all';wildPage=0;huntByPeriod=false;huntChoice=id;
  huntOpen=true;
  TAB='wild';render();
  requestAnimationFrame(()=>document.getElementById('hunt-special')?.scrollIntoView({block:'start'}));
});
function spotInfo(id){
  const now=Date.now(),front=SNAP.story?.unlocked??-1;
  const rows=PCP.spotWindows(D.wild,id,now);
  const next=PCP.spotWindows(D.wild,id,now,front,1)[0];
  if(next&&!rows.some(x=>x.start===next.start&&x.rule===next.rule))rows.push(next);
  const when=t=>dateCN(t).slice(5)+' '+PCR.HM(t);
  const note=id===349?'🐟 丰缘每天轮换，神奥天冠山固定。':
    '🍯 每天一处蜜点。'+([412,41201,41202].includes(id)?'206、211 号道路出砂土蓑衣，互动广场出垃圾蓑衣，其余出草木蓑衣。':'蜜点额外加入 7 种宝可梦，小卡比兽占蜜池的 2%。');
  return '<div>'+note+'</div>'+rows.map(({rule:r,start,end})=>{
    const ch=D.wild.ch.find(c=>c.i===r.chapter),locked=r.chapter>front;
    const timing=r.spot===1?'固定地点':(start===now?'当前开放，还剩 '+hmZ((end-now)/3600000):when(start)+' 开始，约 '+hmZ((start-now)/3600000)+' 后')+' · 至 '+when(end);
    return '<div>'+esc(ch?.label||'')+' · '+esc(r.place)+' '+(locked?'未解锁':travelButton(r.chapter))+'<br>🕒 '+timing+'</div>';
  }).join('')+'<small>北京时间 · 轮换按巴黎零点。临近换点会重新计算。部分目标可能随机进化，以实际捕获为准。</small>';
}
function huntMarkup(){
  const state=huntPanelState;
  const owner=JSON.stringify(SNAP.seed);
  const wishes=(WQUEUE.wishes||[]).filter(w=>w.owner===owner);
  const running=state.id===huntChoice&&!WQUEUE.items.length;
  if(!running&&!huntOpen&&SNAP.dexShiny?.includes(huntChoice))huntChoice=PCP.huntIds.find(x=>!SNAP.dexShiny.includes(x))||huntChoice;
  const id=huntChoice;
  const open=huntOpen,targets=PCP.huntIds;
  const missing=targets.filter(x=>!SNAP.dexShiny?.includes(x));
  const pref=PCP.autoPref(WQUEUE,SNAP);
  const top=`<div class="switch105" role="group" aria-label="狙击方式与记录"><button data-pick-period aria-pressed="${huntByPeriod&&!guide105}">按期预约</button><button data-special="${id}" aria-pressed="${!huntByPeriod}">特殊目标</button><button data-guide105 aria-pressed="${guide105}">记录与攻略</button></div>`;
  if(huntByPeriod)return top;
  const cards=huntCards(id);
  const block=PCP.huntGate(SNAP,id),unlock=PCP.unlockRule(SNAP,id);
  const daily=PCP.huntRoutes.find(r=>r.id===id&&r.spot!=null);
  const info=running?'':daily?spotInfo(id):PCP.huntRoutes.filter(r=>r.id===id).map(r=>{
    const ch=D.wild.ch.find(c=>c.i===r.chapter);
    const now=Date.now(),locked=SNAP.story?.unlocked<r.chapter;
    const win=!locked&&(r.phase||r.skies)?PCP.rotomSlots(r,now,SNAP.roam,72,false,1,SNAP)[0]:null;
    const when=t=>dateCN(t).slice(5)+' '+PCR.HM(t);
    const timing=locked?'':win?(win.start===now?'当前符合时段':'下次 '+when(win.start))+' · 至 '+when(win.end):r.phase||r.skies?'未来 72 小时未找到匹配时段':'全天';
    return `<div>${esc(ch?.label||'')} · ${r.place} ${travelButton(r.chapter)} <em>${locked?'未解锁':r.hint}</em>${timing&&timing!=='全天'?'<br>🕒 '+timing+'（北京时间）':''}</div>`;
  }).join('');
  const berries=(state.keys||[]).map(k=>BERRY.names[k]).filter(Boolean).join('、');
  const note=unlock&&id===610?'断牙 '+(SNAP.items?.['axew-fang']||0)+'/10，先留断牙格，集齐后等巢穴。':unlock&&id===636?'取得合众冠军徽章后等大晴天，保留荒野名胜区物品格。':id===71003?'特大南瓜怪人需要用联系绳进化。':'';
  const queued=wishes.some(w=>w.id===id);
  const status=running?[state.msg,state.detail,berries||''].filter(Boolean):[block,note].filter(Boolean);
  const slots=block||unlock||running?[]:wildView?.slots?.(id)||[];
  const choices=slots.map(({region,entry,period})=>`<button type="button" data-direct-at="${region.next.at}" data-direct-ci="${entry.ci}" data-direct-part="${entry.part}" data-direct-id="${id}">加入第 ${period+1} 期 · ${esc(wildLocation(entry)||entry.label)} · ${wildView.clock(region.next.left)}</button>`).join('');

  return top+`<div class="hunt-box">
    <small>已收集 ${targets.length-missing.length} / ${targets.length}</small>${meter(targets.length-missing.length,targets.length,'疑难闪光已点亮')}
    <div class="hunt-focus">${sprImg(id,true)}<b>${esc(PCP.huntNames.get(id))} · ${familyIndex().seen.has(id)?'已点亮':'缺异色'}</b> ${esc(familyStatus(id))}</div>
    <div class="hunt-actions">
    <button id="hunt-act" type="button" ${queued||running||block?'disabled':''}>${queued||running?'已在队列':unlock?'排队解锁':'加入队列'}</button></div>
    ${choices?'<div class="wild-tabs">'+choices+'</div>':''}
    <small>${choices?'点指定期数只尝试一次。':''}${pref.autoPriority441?'临近时先补稀有和图鉴缺口，最后才留 +1。':'优先完成预约。'}等天气、用背包树果，抓到后继续。</small>
    ${running?'':'<div class="rules105">'+info+'</div>'}
    ${cards}
    ${!running&&id===442?'<div>灵魂 '+Number(SNAP.items?.soul||0)+'/108 · 缺少 '+([92,93,94,200,429,302,353,354,355,356,477,292,425,426,478,479].filter(x=>!(SNAP.dexCaught||[]).includes(x)&&!(SNAP.dexLost||[]).includes(x)).map(x=>esc(nm(x))).join('、')||'无')+'</div>':''}

    <div role="status">${status.map(x=>esc(x)).join('<br>')}</div>
  </div>`;
}
function huntRedraw(){
  const box=document.getElementById('hunt-special');
  if(box){
    box.innerHTML=huntMarkup();
    const periods=document.getElementById('hunt-periods');
    if(periods){
      periods.hidden=!huntOpen||!huntByPeriod||guide105;
      if(!periods.hidden&&!document.getElementById('wild-results')?.firstChild)updateWildResults();
    }
  }
  const status=document.querySelector('[data-hunt-live]');
  if(status)status.textContent=[huntPanelState.msg,huntPanelState.detail].filter(Boolean).join(' · ');
}
pcpAppBus588.on(window,'message',e=>{
  if(e.source!==window.parent||e.data?.pcp!=='hunt-state'||e.data.tk!==window.PCP_TK)return;
  const state=e.data.state;
  if(!state||state.id&&!PCP.huntIds.includes(state.id))return;
  const changed=state.id!==huntPanelState.id;
  huntPanelState=state;
  if(changed&&TAB==='wild')render();
  else if(!huntByPeriod&&state.id===huntChoice)huntRedraw();
  else {const el=document.querySelector('[data-hunt-live]');if(el)el.textContent=[state.msg,state.detail].filter(Boolean).join(' · ')}
});
pcpAppBus588.on(document,'click',e=>{
  const toggle=e.target.closest?.('[data-ws-toggle]');
  if(toggle){
    if(toggle.dataset.wsToggle==='ws-queue'){
      wildNav719.queue=!wildNav719.queue;wildNav719.clear=null;
      if(wildNav719.queue&&wildEdit){defaultWild105();wildNav719.queue=true}
      WLOCK_TOAST='';render();return;
    }
    const tray=document.getElementById(toggle.dataset.wsToggle);
    if(tray){tray.hidden=!tray.hidden;toggle.setAttribute('aria-expanded',String(!tray.hidden))}
    return;
  }
  if(e.target.closest?.('[data-ws-home]')){
    const period=WPERIOD;defaultWild105();WPERIOD=period;render();
    document.querySelector('[data-wq-panel]')?.scrollIntoView({block:'start'});return;
  }
  if(e.target.closest?.('[data-ws-routes],[data-ws-all]')&&wildView){
    if(e.target.closest('[data-ws-all]'))wildView.species717=null;
    else wildNav719.routes=!wildNav719.routes;
    wildPage=0;updateWildResults();return;
  }
  if(e.target.closest?.('[data-wq-clear],[data-wq-clear-confirm],[data-wq-clear-back]')){
    if(!wildNav719.queue||!wildOwnerOk479(wildView)||wildView.snap690!==SNAP)return;
    if(e.target.closest('[data-wq-clear-confirm]')&&wildNav719.clear===WQUEUE)clearWildLockQueue();
    wildNav719.clear=e.target.closest('[data-wq-clear]')?WQUEUE:null;
    render();return;
  }
  if(e.target.closest?.('[data-ws-reset]')){
    const period=WPERIOD;defaultWild105();WPERIOD=period;render();return;
  }
  if(e.target.closest?.('[data-ws-filters]')){
    const toggle=document.querySelector('[data-ws-toggle="ws-filter"]');
    if(toggle?.getAttribute('aria-expanded')==='false')toggle.click();
    toggle?.scrollIntoView({block:'center'});return;
  }
  const species=e.target.closest?.('[data-ws-species]');
  if(species&&wildView&&wildOwnerOk479(wildView)&&wildView.snap690===SNAP){
    wildView.more690=true;wildView.species717=Number(species.dataset.wsSpecies);
    wildPage=0;updateWildResults();
    document.getElementById('wild-results')?.scrollIntoView({block:'start'});return;
  }
  if(e.target.closest?.('[data-ws-gap]')&&wildView&&wildOwnerOk479(wildView)){
    wildView.findGap690=true;updateWildResults();return;
  }
  if(e.target.closest?.('[data-ws-more][aria-expanded=true]')&&wildView){
    wildView.species717=null;wildView.more690=false;wildPage=0;updateWildResults();
    document.getElementById('wild-results')?.scrollIntoView({block:'start'});return;
  }
  const priority=e.target.closest?.('[data-hunt-priority]');
  if(priority&&SNAP?.seed){
    const autoPriority441=priority.dataset.huntPriority==='auto';
    if(!!PCP.autoPref(WQUEUE,SNAP).autoPriority441===autoPriority441)return;
    const next=PCP.setAutoPref(WQUEUE,SNAP,autoPriority441?{autoPriority441,off:false}:{autoPriority441});
    commitWildLockQueue(PCP.syncAuto(next,SNAP,D.wild),{toast:''});
    render();return;
  }
  if(e.target.closest?.('[data-auto-hunt],[data-restore-hunt]')){
    const pref=PCP.autoPref(WQUEUE,SNAP);
    const patch=e.target.closest('[data-auto-hunt]')?{off:!pref.off}:{off:false,skip:[]};
    const next=PCP.setAutoPref(WQUEUE,SNAP,patch);
    commitWildLockQueue(PCP.syncAuto(next,SNAP,D.wild),{toast:patch.off?'已关闭自动补闪':'已开启自动补闪'});
    render();return;
  }
  if(e.target.closest?.('[data-guide105]')){huntByPeriod=true;guide105=true;render();return}
  const first=e.target.closest?.('[data-first105]');
  if(first){
    const w=WQUEUE.wishes?.find(w=>!w.auto&&w.owner===JSON.stringify(SNAP.seed)&&w.created===+first.dataset.first105);
    if(w)commitWildLockQueue({...WQUEUE,wishes:[w,...WQUEUE.wishes.filter(x=>x!==w)]},{toast:'已置顶，当前任务完成后优先追踪'});
    render();return;
  }
  const direct=e.target.closest?.('[data-direct-at]')?.dataset;
  const remove=e.target.closest?.('[data-wish-remove]')?.dataset.wishRemove;
  if(remove){
    const wishes=(WQUEUE.wishes||[]).filter(w=>w.created!==+remove||w.owner!==JSON.stringify(SNAP.seed));
    if(wishes.length!==WQUEUE.wishes?.length){
      const removed=WQUEUE.wishes.find(x=>!wishes.includes(x)),pref=PCP.autoPref(WQUEUE,SNAP);
      const q=PCP.autoTargets.includes(removed.id)?PCP.setAutoPref(WQUEUE,SNAP,{skip:[...pref.skip,removed.id]}):WQUEUE;
      commitWildLockQueue({...q,wishes},{toast:'已移出队列'});
    }
    render();return;
  }
  if(direct){
    const id=+direct.directId;
    const pick=wildView.slots(id).find(x=>x.region.next.at===+direct.directAt&&x.entry.ci===+direct.directCi&&x.entry.part===+direct.directPart);
    if(!pick){WLOCK_TOAST='这一期已变化，请重新选择';render();return}
    const {entry:m,region,period}=pick;
    addWildLockQueueItem({ci:m.ci,reg:region.reg,label:m.label,nm:m.nm,id:m.id,formId:id,at:region.next.at,part:m.part,rate:region.rate,period,expectedUid:null,requireCatch505:pick.shot?.ok===true});
    render();return;
  }
  if(e.target.closest?.('#hunt-toggle')){
    huntOpen=!huntOpen;huntRedraw();
  }else if(e.target.closest?.('#hunt-act')){
    const res=PCP.huntWish(WQUEUE,SNAP,huntChoice);
    if(res.error)WLOCK_TOAST=res.error;
    else commitWildLockQueue(res.queue,{toast:PCP.huntNames.get(huntChoice)+' 已加入队列',clearNotice:true});
    render();
  }
});


pcpAppBus588.on(document,'click',event=>{
  if(!event.target.closest?.('#rotom-toggle'))return;
  rotomOpen=!rotomOpen;render();
});
function rotomPreview(R,W,now){
  if(PCP.rotomRoutes.every(r=>SNAP.dexShiny?.includes(r.id)))return '';
  const toggle=`<button type="button" id="rotom-toggle" aria-expanded="${rotomOpen}">洛托姆闪光预演 <span>${rotomOpen?'收起':'查步数与天气'}</span></button>`;
  if(!rotomOpen)return toggle;
  const rows=PCP.rotomForecast(R,W,SNAP,D.species,now);
  if(!rows)return toggle+'<p>请从游戏页刷新野生计数和任务进度。</p>';
  const stamp=ms=>new Date(ms+28800000).toISOString().slice(5,16).replace('T',' ');
  const range=slot=>{
    const a=stamp(slot.start),b=stamp(slot.end);
    return (slot.start<=now?'现在':a)+'–'+(a.slice(0,5)===b.slice(0,5)?b.slice(6):b);
  };
  const sky={clear:'无天气',storm:'雷暴',rain:'雨',blizzard:'暴风雪',ash:'火山灰',sun:'大晴天',snow:'雪',gale:'大风',breeze:'微风'};
  const berries=berryStates(SNAP,now).filter(b=>b.left>0&&['shiny','rare','dex'].includes(b.fam));
  const active=berries.map(b=>b.name+' 至 '+stamp(b.until)).join(' · ');
  const card=({rule,chapter,status,slots,hits})=>{
    const first=slots[0],time=first?range(first):'14 天内暂无时段';
    const title=esc(wildName(rule.id));
    const place=esc(chapter?.label||'神奥')+' · '+rule.place;
    let msg='';
    if(status==='unknown')msg='缺少地图数据';
    else if(status==='chapter')msg='章节未解锁';
    else if(status==='quest')msg=rule.id===479?'先完成电视事件':!(SNAP.dexCaught||[]).includes(479)&&!(SNAP.dexLost||[]).includes(479)?'先抓普通洛托姆':'先完成形态事件';
    else if(!hits.length)msg='本轮未命中';
    // Surface distinct steps first. Keep all matching weather/berry options.
    const byStep=new Map();
    for(const hit of hits){
      if(!byStep.has(hit.at))byStep.set(hit.at,[]);
      byStep.get(hit.at).push(hit);
    }
    const entries=[];
    for(const [at,options] of byStep){
      const hit=options[0];
      const left=hit.at-SNAP.wildN+1,slot=hit.windows[0];
      const win=PCP.wildEntryWindow(chapter.routes,rule.route,left,slot.start);
      const plan=!win?'进章后复核野生格':win.missed?'从章首已赶不上，检查当前所在格':win.wait?'先在别处打完 '+win.wait+'–'+(left-win.min)+' 只普通野生，再从章首进入':'从章首进入即可';
      const alternatives=options.map(variant=>{
        const keys=variant.keys.map(k=>BERRY.names[k]);
        if(variant.star)keys.push('星桃果');
        const activeOther=berries.some(b=>b.fam!=='shiny'&&!variant.keys.includes(b.key)&&b.until>Math.max(variant.windows[0].start,now));
        const wx=variant.windows[0].sky;
        return `<div class="rot-option"><strong>${sky[wx]||esc(wx)} · ${keys.length?keys.join(' + '):'无需树果'}</strong>${activeOther?' · 有额外改池树果，需重核':''}
          <div>${variant.windows.slice(0,3).map(range).join(' / ')}</div></div>`;
      });
      const meter=SNAP.wildPace;
      const eta=meter?.n===SNAP.wildN&&meter?.owner===PCP.ugOwner(SNAP)?PCP.wildEta(meter,left,now):null;
      const align=eta?options.some(v=>v.windows.some(w=>w.start<=meter.at+meter.ms*left&&meter.at+meter.ms*left<w.end)):false;
      entries.push(`<div class="rot-plan"><b>第 ${left} 只野生${eta?' · '+eta.text:''}</b>${eta&&!align?'<div>⚠️ 按当前速度到达时，预计不在列出的时段内。</div>':''}<div>${plan}</div>
        ${alternatives.shift()}${alternatives.length?`<details data-fold="alternate-${rule.id}-${at}"><summary>其他时段与搭配 · ${alternatives.length}</summary>${alternatives.join('')}</details>`:''}</div>`);
    }
    const subtitle=entries.length?'第 '+(hits[0].at-SNAP.wildN+1)+' 只 · '+range(hits[0].windows[0]):msg;
    return `<details data-fold="rot-${rule.id}" class="rot-form"><summary>${sprImg(rule.id,true,"ag-face")}<b>${title}</b> <small>${rule.hint}</small><span>${subtitle}</span></summary>
      <div class="sub">${place}</div>${entries.join('')||`<div>条件时段 · ${time}</div>`}</details>`;
  };
  return toggle+`<div class="rot-preview">
    <div class="sub">未来 14 天 · 按星桃果生效时的前 20 个闪点筛选。第 1 只指下一场普通野生。</div>
    ${SNAP.rst?.battleKind==='wild'?'<div class="rot-buffs">当前野生战已计数，请在结算后切图。</div>':''}
    ${active?`<div class="rot-buffs">当前 ${esc(active)}</div>`:''}
    ${rows.map(card).join('')}
    <p class="sub">首次电器事件每次符合条件进章有 25% 机会触发，不出闪。解锁后，目标开战时按所列树果搭配，不叠其他改池树果。游走、图鉴和天气变化后重新核对。仅预演，不会自动用果或切图。</p>
  </div>`;
}
// Base encounter fractions, independent of the trainer's RNG, berries or inventory.
let atlasCache=null;
function atlasPools(W){
  if(atlasCache?.W===W)return atlasCache.list;
  if(D.atlas?.key===String(W.key)&&D.atlas?.version===D.meta?.game?.version&&Array.isArray(D.atlas.rows)){
    atlasCache={W,list:D.atlas.rows};return atlasCache.list;
  }
  const list=[],memo=new Map();
  for(const ch of W.ch)for(const route of ch.routes){
    const seen=new Set();
    const test=(pool,when)=>{
      if(!pool?.length||seen.has(pool))return;
      seen.add(pool);
      const total=pool.reduce((sum,row)=>sum+Number(row[1]),0),weights=new Map();
      if(!total)return;
      for(const [base,w,min,max] of pool){
        if(!(min>=0&&max>=min))continue;
        const key=[ch.reg,base,min,max].join('|');
        let stage=memo.get(key);
        if(!stage){
          stage=new Map();
          for(let l=min;l<=max;l++)for(const {id,p} of PCP.wildStages(W,base,l,ch.reg)){
            const female=W.female?.[id];
            for(const form of female?[id,female]:[id])stage.set(+form,(stage.get(+form)||0)+p/((max-min+1)*(female?2:1)));
          }
          memo.set(key,stage);
        }
        for(const [id,p] of stage)weights.set(id,(weights.get(id)||0)+p*w/total);
      }
      for(const [id,p] of weights)if(p>0)list.push({id,p,ci:ch.i,place:ch.label+' '+(wildLocation(route)||route.nm),when});
    };
    for(const rule of PCP.rotomRoutes)if(rule.chapter===ch.i&&route.nm===rule.route&&rule.band){
      for(const sky of rule.skies||['clear'])for(const phase of rule.phase?[rule.phase]:['morning','day','night']){
        const pool=PCP.wildPoolOf(route,phase,sky,ch.reg,0,null,{[rule.key]:true});
        const w=pool.find(v=>v.id===rule.id)?.w;
        if(w)list.push({id:rule.id,p:w/pool.reduce((n,x)=>n+x.w,0),ci:ch.i,place:ch.label+' '+rule.place,when:rule.hint});
      }
    }
    for(const [i,pool] of (route.pools||[]).entries()){
      const variants=[route.cb,...Object.values(route.cbs||{})];
      const keys=new Set(variants.flatMap(cb=>Object.keys(cb||{}).filter(k=>cb[k]===i)));
      const conditions=[route.night?'夜晚':route.day?'白天':'',route.tide?'潮汐':'',route.spz?.[2]&&Object.values(route.cbs['d2:1']).includes(i)?'甜甜蜜当日':route.spz?.[1]?'固定地点':route.spz?.[0]&&Object.values(route.cbs['d0:1']).includes(i)?'丑丑鱼轮换日':route.cbs?'轮换池':''];
      const phases=new Set(),skies=new Set();
      for(const key of keys){const [ph,sky]=key.split('|');phases.add(ph);skies.add(sky)}
      if(phases.size===1)conditions.push(({day:'白天',night:'夜晚',morning:'清晨'})[[...phases][0]]);
      if(skies.size===1&&!route.indoor)conditions.push(({clear:'晴',rain:'雨',storm:'雷暴',snow:'雪',sun:'大晴天',gale:'烈风',blizzard:'暴风雪',ash:'火山灰',fog:'雾',sand:'沙暴'})[[...skies][0]]);
      test(pool,[...new Set(conditions.filter(Boolean))].join(' · '));
    }
  }
  const winners=new Map();
  for(const x of list){
    const key=x.id+'|'+x.ci;
    if((winners.get(key)?.p||0)<x.p)winners.set(key,x);
  }
  atlasCache={W,list:[...winners.values()]};return atlasCache.list;
}
// Explicit progression gates. Resource effort is an ordinal planning weight,
// never added to a probability or presented as an expected number of catches.
const dayEvos=new Set([196,113,448,315,413,41301,41302,697]);
const nightEvos=new Set([197,461,472,358,414,699,675]);
const patternGroups=PCP.vivGroups;
const trims=['','速度↑ 攻击或特防↓','防御↑ 速度或特攻↓','特攻↑ 攻击或特防↓，或防御↑ 攻击或特防↓','速度↑ 防御或特攻↓','特防↑ 速度或攻击↓','攻击↑ 防御或特攻↓','特防↑ 防御或特攻↓','攻击↑ 速度或特防↓','特攻↑ 速度或防御↓'];
function atlasRules(id,mega){
  const rules=[...(D.evo.from[id]||[])];
  if(id>=71101&&id<=71103)rules.push({from:id-100,item:'link-cable'});
  if(id===41301||id===41302)rules.push({from:id-100,level:20});
  if(id>=67001&&id<=67004)rules.push({from:id-100,level:19});
  if(id>=67101&&id<=67104)rules.push({from:id-100,item:'shiny-stone'});
  if(id>=58601&&id<=58603)rules.push({from:id-100,level:34});
  if(id===68101)rules.push({from:680,item:'dawn-stone'});
  if(id===67801)rules.push({from:677,level:25});
  if(id===59301)rules.push({from:59201,level:40});
  if(id===66801||id===52101)rules.push({from:id===66801?667:520,level:id===66801?35:32});
  if(id>=67601&&id<=67609)rules.push({from:676,trim:trims[id-67600]});
  if(mega.has(id))rules.push({from:mega.get(id).base,stone:mega.get(id)});
  return rules;
}
function patternInfo(id){
  for(const [zone,groups] of Object.entries(patternGroups)){
    const t=groups.findIndex(g=>g.includes(id));
    if(t>=0)return {zone,p:[.6,.3,.1][t]/groups[t].length,name:({cn:'中国大陆',east:'东亚',am:'美洲',sea:'东南亚及大洋洲',eu:'其他地区'})[zone]};
  }
  return null;
}
function atlasStep(id,r,team,local){
  const text=[],needs=[];
  let weight=0;
  const gate=(label,lack,points)=>{text.push(label);if(lack)needs.push(label);weight+=lack||!local?points:0};
  if(r.level){text.push('Lv.'+r.level);weight+=r.level>=40?2:1}
  if(r.item)gate(D.evo.items[r.item]||r.item,!(SNAP.items?.[r.item]>0),3);
  if(r.party)gate('同队 '+wildName(r.party),!team.has(+r.party),2);
  if(r.weather)gate('雨、雷暴或雾',true,3);
  if(dayEvos.has(id))gate('日间',new Date().getHours()<8||new Date().getHours()>=20,1);
  if(nightEvos.has(id))gate('夜间',new Date().getHours()>=8&&new Date().getHours()<20,1);
  if(id===687)gate('倒置设备进化',true,1);
  if(r.trim)gate('口味 '+r.trim,true,3);
  if(r.stone)gate('异色'+r.stone.zh,!SNAP.mega?.s?.[r.stone.k],8);
  let fraction=1;
  if([521,52101,668,66801].includes(id)){fraction=.5;text.push('性别分流 50%')}
  return {text:text.join(' · '),needs,weight,fraction};
}
function atlasDifficulty(cost,weight){
  if(!cost)return '未定';
  const i=cost>=1000?0:cost>=300?1:cost>=100?2:cost>=30?3:4;
  return atlasBands[Math.max(0,i-(weight>=8?2:weight>=3?1:0))];
}
function atlasOpportunities(regions){
  const hits=new Map();
  for(const reg of regions)if(reg.next)for(const m of reg.maps||[]){
    if(m.ci>SNAP.story.unlocked||m.wildCount&&reg.next.left<=m.wildBefore)continue;
    for(const st of m.stages?.length?m.stages:[{id:m.formId||m.id,p:1}]){
      const p=st.p*capRate(st.id,GOLD_RAZZ);
      if(p>0&&p>(hits.get(+st.id)?.p||0))hits.set(+st.id,{p,left:reg.next.left,label:m.label,part:m.part,id:+st.id});
    }
  }
  return hits;
}

const atlasBands=['极难','很难','较难','一般','较易'];
function atlasRows(unlocked,onlyOpen){
  const W=D.wild,sp=D.species.sp,paths=new Map(),all=new Map();
  const registered=PCP.wildRegistered(D.species,SNAP);
  const gates=new Map(PCP.huntRoutes.map(r=>[r.id,r.key]));
  for(const [id,key] of [[610,'axew-nest'],[611,'axew-nest'],[636,'egg:636']])gates.set(id,key);
  const eligible=x=>x.ci<=unlocked&&(!gates.get(x.id)||SNAP.wildGifts?.[gates.get(x.id)]);
  for(const x of atlasPools(W)){
    if(x.p>(all.get(x.id)?.p||0))all.set(x.id,x);
    if((!onlyOpen||eligible(x))&&x.p>(paths.get(x.id)?.p||0))paths.set(x.id,x);
  }
  const mega=new Map(D.mega.stones.map(m=>[+m.mega,m]));
  const team=new Set((SNAP.mons||[]).filter(m=>SNAP.team?.includes(m.u)).map(m=>+m.i));
  const owned=new Map();
  for(const m of SNAP.mons||[])if(m.s&&(!owned.has(+m.i)||m.l>owned.get(+m.i).l))owned.set(+m.i,m);
  const memo=new Map(),parents=new Map(),alternates=new Map();
  function route(id){
    if(memo.has(id))return memo.get(id);
    memo.set(id,null);
    const direct=paths.get(id),cap=capRate(id,1);
    const options=[];
    if(direct&&cap>0&&id!==666)options.push({...direct,cost:1/(direct.p*cap),cap,via:[],needs:[],weight:direct.when?1:0,chain:[id],fraction:1});
    const rules=atlasRules(id,mega);
    const pattern=patternInfo(id);
    if(pattern){
      rules.length=0;
      if(!onlyOpen||SNAP.patternZone===pattern.zone)rules.push({from:665,level:12,pattern});
    }
    for(const rule of rules){
      const parent=+rule.from,pre=route(parent);
      const step=atlasStep(id,rule,team,onlyOpen);
      if(rule.pattern){
        step.fraction=pattern.p;step.text+=' · '+pattern.name+' '+capTxt(pattern.p);step.weight+=2;
      }
      const own=owned.get(parent);
      if(own||parents.has(parent)){
        const prior=own?{start:parent,via:[],needs:[]}:parents.get(parent);
        const levels=own&&rule.level>own.l?['还需 '+(rule.level-own.l)+' 级']:[];
        const candidate={start:prior.start,via:[...prior.via,step.text],needs:[...prior.needs,...levels,...step.needs]};
        if(!parents.has(id)||candidate.needs.length<parents.get(id).needs.length)parents.set(id,candidate);
      }
      if(!pre)continue;
      options.push({...pre,via:[...pre.via,step.text],chain:[...pre.chain,id],cost:pre.cost/step.fraction,
        fraction:pre.fraction*step.fraction,weight:pre.weight+step.weight,needs:[...pre.needs,...step.needs]});
    }
    // Local recommendations favor immediately usable paths. Keep both estimates visible.
    options.sort((a,b)=>(onlyOpen?Number(!!a.needs.length)-Number(!!b.needs.length):0)||a.cost-b.cost||a.weight-b.weight);
    if(options[1])alternates.set(id,options[1]);
    const best=options[0]||null;
    memo.set(id,best);return best;
  }
  function rulesForHint(id){return [41301,41302,59301,67801,68101].includes(id)&&atlasRules(id,mega)[0]}
  const fallback=onlyOpen?new Map(atlasRows(unlocked,false).map(row=>[row.id,row])):null;
  const rows=[],have=new Set((SNAP.dexShiny||[]).map(Number));
  for(const [key,s] of Object.entries(sp)){
    const id=+key;
    if(s.L&&(D.legplaces?.[id]||D.legplaces?.[s.b]||MEGA_RAID_L.includes(id)))continue;
    const r=route(id),hunt=id!==235&&PCP.huntRoutes.find(h=>h.id===id);
    let kind=mega.has(id)?'超级进化':r?.via.length?'进化':hunt?'限定条件':r?'野外':FOSSIL_IDS.includes(id)?'化石':s.b===666?'花纹':s.b!==id?'特殊形态':'待核实';
    const cost=r?.cost,weight=r?.weight||0,band=atlasDifficulty(cost,weight);
    const src=r||all.get(id);
    const hint=PCP.huntRoutes.find(h=>h.id===src?.id&&h.chapter===src?.ci);
    const blocked=src&&!eligible(src)?(src.ci>unlocked?'主线未到':'需确认前置事件'):'';
    let detail=src?[blocked,src.place,hint?.hint||src.when].filter(Boolean).join(' · '):'';
    if(r?.via.length)detail+=' · '+wildName(r.id)+' → '+r.via.join(' → ');
    if(!detail&&id===90025)detail='特殊皮卡丘 · 获取方式待核实';
    if(!detail&&hunt)detail=hunt.place+' · '+hunt.hint+' · 特殊池权重待核实';
    if(!detail&&FOSSIL_IDS.includes(id))detail='地下化石复活 · 异色概率待核实';
    if(!detail&&mega.has(id))detail=wildName(mega.get(id).base)+' · '+mega.get(id).zh;
    if(!detail&&s.b===666)detail='花纹分配概率待核实';
    if(!detail&&D.evo.from[id]?.length)detail='由 '+D.evo.from[id].map(x=>wildName(x.from)).join(' / ')+' 进化 · 前置难度待核实';
    if(!detail)detail='缺少可靠的形态或来源概率';
    if(!r&&fallback?.get(id)?.cost){
      const future=fallback.get(id);
      kind=future.kind;detail='当前前置条件未满足 · '+future.detail;
    }
    const pattern=patternInfo(id),alt=alternates.get(id),ready=parents.get(id);
    if(pattern){
      kind='花纹';
      if(!r)detail=pattern.name+'花纹 · 区内 '+capTxt(pattern.p)+(SNAP.patternZone?' · 存档地区不同':' · 地区待确认');
    }
    if(id===66604||id===66613){
      kind='团体战';detail='异色团体战候选 · 等待当期轮换';
      if(SNAP.clientVersion==='0.6.422')detail+=id===66613?
        ' · 普通球球花纹：通过卡洛斯联盟后，好友礼物每份 0.5%，所有好友合计第 300 份保底':
        ' · 普通幻彩花纹：收集其他 18 种花纹后查看图鉴';
    }
    if(id>=67601&&id<=67609)kind='口味造型';
    if(r?.needs.length&&onlyOpen)detail+=' · 待满足 '+r.needs.join('、');
    if(ready)detail+=' · 已有异色'+wildName(ready.start)+' → '+ready.via.join(' → ')+(ready.needs.length?'（待满足 '+ready.needs.join('、')+'）':'');
    if(alt)detail+=' · 另选 '+wildName(alt.id)+' '+alt.place+'（约 '+Math.ceil(alt.cost)+' 闪点）';
    if(mega.has(id))detail+=' · '+(mega.get(id).srcS?.[0]||'需同色超级石');
    const fossil=FOSSIL_IDS.includes(id)?id:D.evo.from[id]?.find(x=>FOSSIL_IDS.includes(x.from))?.from;
    if(fossil){
      const reg=fossil<=142?'kanto':fossil<=347?'hoenn':fossil<=410?'sinnoh':fossil<=566?'unova':'kalos';
      const doubled=PCP.wildRegionDone(D.species.regions?.[reg],registered);
      const source=SNAP.client640&&reg!=='kalos'?'城镇兑换与地下共用顺序':'地下化石';
      kind='化石';detail=wildName(fossil)+' · '+source+' · 异色 1/'+(doubled?1024:2048)+(id!==fossil?' → Lv.'+D.evo.from[id][0].level+(dayEvos.has(id)?' 日间':nightEvos.has(id)?' 夜间':''):'');
    }
    if([172,173,174,175,236,238,239,240,298,360,406,433,438,439,440,447,458].includes(id)){
      kind='孵蛋';detail='已产出目标蛋时，基础 1/512，异色亲本 1/16，靛莓果再翻倍'+(SNAP.pen734?'，辅助倍率 ×'+SNAP.pen734.mult:'');
    }
    if([351,35101,35102,35103].includes(id)){kind='孵蛋';detail='飘浮泡泡出壳 · '+({351:'其他天气',35101:'大晴天',35102:'雨或雷暴',35103:'雪'})[id]+'（培育屋天气）'}
    if(!r&&!fossil&&rulesForHint(id)){
      const rule=rulesForHint(id);
      detail=wildName(rule.from)+' → '+atlasStep(id,rule,team,onlyOpen).text+' · 前置来源待核实';
    }
    rows.push({weight,root:r?.id,fraction:r?.fraction,ready:!!ready,via:r?.via,chain:r?.chain,id,name:id===90025?'皮卡丘（特殊编号）':wildName(id),kind,band,detail,cost,have:have.has(id),p:r?.p,cap:r?.cap,blocked});
  }
  return rows.sort((a,b)=>(atlasBands.indexOf(a.band)+6)%6-((atlasBands.indexOf(b.band)+6)%6)||(b.cost||0)-(a.cost||0)||a.id-b.id);
}
let atlasMode='natural',atlasHits=new Map();
function atlasCompare(row){
  const region=patternInfo(row.id);
  const targets=region&&SNAP.patternZone!==region.zone?[row.id]:row.chain||[row.id];
  let hit=null;
  for(const id of targets){
    const h=atlasHits.get(id);if(!h)continue;
    const chance=h.p*(id===row.id?1:row.fraction||1);
    if(!hit||chance>hit.chance)hit={...h,chance};
  }
  const family=familyIndex().byId.get(row.id),breedable=family?.parents.some(m=>m.s);
  const rank=row.have?0:row.ready||breedable?1:hit?5:row.blocked?2:row.cost?4:3;
  if(rank===1&&!row.ready)return {hit,rank,label:'可孵蛋补图'};
  return {hit,rank,label:['已收集','可从已有进化','待解锁','特殊来源','待狙击','本期可选'][rank]};
}
let lastAtlasKey='',lastAtlasSource=null;
let atlasQuery='',atlasBand='',atlasKind='',atlasNow=false,atlasMissing=false,atlasOpen=false,atlasPage=0,atlasData=[];
function atlasList(){
  const q=atlasQuery.trim().normalize('NFKC').toLowerCase();
  let rows=atlasData.filter(r=>(!atlasMissing||!r.have)&&(!atlasKind||r.kind===atlasKind)&&(!atlasBand||r.band===atlasBand)&&
    (!q||[r.name,r.id,r.detail].join(' ').normalize('NFKC').toLowerCase().includes(q)));
  if(atlasNow||atlasMode!=='natural'){
    for(const r of rows)r.live=atlasCompare(r);
    if(atlasNow)rows=rows.filter(r=>r.live.hit&&!r.blocked&&!r.have);
    if(atlasMode!=='natural')rows.sort((a,b)=>atlasMode==='pick'?b.live.rank-a.live.rank:(b.live.hit?.chance||0)-(a.live.hit?.chance||0));
  }
  const pages=Math.max(1,Math.ceil(rows.length/20));
  atlasPage=Math.max(0,Math.min(atlasPage,pages-1));
  return '<div class="wild-pages">'+rows.length+' / '+atlasData.length+' 种与形态 <button data-ap="-1" '+(!atlasPage?'disabled':'')+'>上一页</button> '+(atlasPage+1)+' / '+pages+' <button data-ap="1" '+(atlasPage+1>=pages?'disabled':'')+'>下一页</button></div>'+
    '<table style="width:100%;white-space:normal"><thead><tr><th>目标 / 路线</th><th>难度</th><th>'+(atlasMode==='natural'?'约需闪点':atlasMode==='pick'?'收集建议':'金果单次')+'</th></tr></thead><tbody>'+
    rows.slice(atlasPage*20,atlasPage*20+20).map(r=>'<tr><td style="white-space:normal"><details><summary>'+esc(r.name)+(r.have?' ✓':'')+' · '+r.kind+'</summary>'+esc(familyStatus(r.id))+' #'+r.id+' '+esc(r.detail)+(PCP.huntIds.includes(r.id)?huntLink(r.id):'')+(familyIndex().byId.get(r.id)?.parents.some(m=>m.s)?'<button class="chip" data-t="breed">🥚 培育补图</button>':'')+((atlasNow||atlasMode!=='natural')&&r.live?.hit?'<br>本期 '+esc(r.live.hit.label)+' 第'+r.live.hit.part+'段 · '+esc(wildName(r.live.hit.id))+' · 余 '+r.live.hit.left+' 只':'')+(r.p?'<br>路线目标占比 '+capTxt(r.p)+' · 普通捕获 '+capTxt(r.cap):'')+'</details></td><td>'+r.band+'</td><td>'+(atlasMode==='pick'?r.live.label:atlasMode==='snipe'?capTxt(r.live.hit?.chance)||'—':r.cost?Math.ceil(r.cost).toLocaleString('zh-CN'):'—')+'</td></tr>').join('')+'</tbody></table>';
}
function mountAtlas(el,forceControls=false){
  if(!el?.open)return;
  atlasHits=atlasOpportunities(wildView?.regions||[]);
  const key=JSON.stringify([atlasOpen,SNAP.story.unlocked,SNAP.wildGifts,SNAP.dexShiny,SNAP.items,SNAP.patternZone,SNAP.team,SNAP.mega?.s,PCP.wildPhaseAt(),SNAP.mons.filter(m=>m.s).map(m=>[m.i,m.l])]);
  const dataChanged=lastAtlasSource!==D.wild||lastAtlasKey!==key;
  if(dataChanged){
    atlasData=atlasRows(SNAP.story.unlocked,atlasOpen);
    lastAtlasKey=key;lastAtlasSource=D.wild;
  }
  const body=el.querySelector('.atlas-body');
  if(!body)return;
  if(!forceControls&&body.querySelector('#atlas-q')&&!dataChanged){
    const rowsEl=body.querySelector('#atlas-rows');
    if(rowsEl){
      const nextHtml=atlasList();
      if(rowsEl._html578!==nextHtml){
        const open578=new Set([...rowsEl.querySelectorAll('details[open]')].map(d=>d.querySelector('summary')?.textContent?.trim()).filter(Boolean));
        rowsEl.innerHTML=nextHtml;rowsEl._html578=nextHtml;
        if(open578.size)for(const d of rowsEl.querySelectorAll('details'))if(open578.has(d.querySelector('summary')?.textContent?.trim()))d.open=true;
      }
    }
    return;
  }
  const select=(id,label,items,val)=>'<select aria-label="'+label+'" id="'+id+'"><option value="">'+label+'</option>'+items.map(x=>'<option '+(val===x?'selected':'')+'>'+x+'</option>').join('')+'</select>';
  const nextRows=atlasList();
  body.innerHTML='<div class="wild-filter" style="display:flex;flex-wrap:wrap"><input id="atlas-q" type="search" placeholder="名称、编号、地点" aria-label="搜索闪光难度表">'+
    '<select id="atlas-mode" aria-label="评估方式">'+[['natural','自然获取'],['snipe','本期狙击'],['pick','收藏优先']].map(([k,v])=>'<option value="'+k+'" '+(atlasMode===k?'selected':'')+'>'+v+'</option>').join('')+'</select>'+
    select('atlas-band','全部难度',[...atlasBands,'未定'],atlasBand)+select('atlas-kind','全部来源',[...new Set(atlasData.map(r=>r.kind))],atlasKind)+
    '<label><input id="atlas-now" type="checkbox" '+(atlasNow?'checked':'')+'>仅本期可狙击的缺闪</label><label><input id="atlas-missing" type="checkbox" '+(atlasMissing?'checked':'')+'>缺闪</label><label><input id="atlas-open" type="checkbox" '+(atlasOpen?'checked':'')+'>按当前进度估算</label></div>'+
    '<p class="sub">闪点按最佳池占比、进化分流和普通捕获率估算。难度另计等级、材料、时段和同队要求。狙击按所选地区和期数，假定到达目标且使用金果，未计等天气和消耗道具的时间。</p><div id="atlas-rows">'+nextRows+'</div>';
  const rowsEl=body.querySelector('#atlas-rows');if(rowsEl)rowsEl._html578=nextRows;
  el.querySelector('#atlas-q').value=atlasQuery;
}

pcpAppBus588.on(document,'toggle',e=>{
  if(e.target.id==='shine-atlas'&&e.target.open&&!e.target.querySelector('#atlas-q'))mountAtlas(e.target);
},true);
pcpAppBus588.on(document,'input',e=>{
  const t=e.target;
  if(t.id==='atlas-q')atlasQuery=t.value;
  else if(t.id==='atlas-mode')atlasMode=t.value;
  else if(t.id==='atlas-kind')atlasKind=t.value;
  else if(t.id==='atlas-band')atlasBand=t.value;
  else if(t.id==='atlas-now')atlasNow=t.checked;
  else if(t.id==='atlas-missing')atlasMissing=t.checked;
  else if(t.id==='atlas-open'){atlasOpen=t.checked;atlasKind='';atlasPage=0;mountAtlas(t.closest('details'),true);return}
  else return;
  atlasPage=0;document.getElementById('atlas-rows').innerHTML=atlasList();
});
pcpAppBus588.on(document,'click',e=>{
  const btn=e.target.closest?.('[data-ap]');if(!btn)return;
  atlasPage+=Number(btn.dataset.ap);document.getElementById('atlas-rows').innerHTML=atlasList();
});
pcpAppBus588.on(document,'click',e=>{
  const b=e.target.closest?.('[data-route-name]'),input=document.getElementById('wild-search');
  if(!b||!input)return;
  wildQuery=input.value=b.dataset.routeName;wildPage=0;updateWildResults();
  input.scrollIntoView({block:'nearest'});
});
let snipeRead=0,snipeWrite=0,traceKey='',traceLast='';
async function readSnipeSync(){
  const owner=PCP.ugOwner(SNAP),api=globalThis.browser||globalThis.chrome;
  const host=TAB==='wild'&&document.querySelector('#main [data-fold="snipe-book"][open] [data-snipe-sync]');
  if(!host||!owner||snipeKey!=='pcpSnipeLog_'+owner||!api?.storage)return;
  const key=traceKey,lastKey=traceLast,rev=++snipeRead;
  const show=html=>{
    if(rev!==snipeRead||TAB!=='wild'||!host.isConnected||owner!==PCP.ugOwner(SNAP))return;
    if(host._sync!==html){host.innerHTML=BJTXT(html);host._sync=html}
  };
  try{
    const keys=['pcpSync','pcpPaused',key,lastKey];
    const o=globalThis.browser?await api.storage.local.get(keys):await new Promise(res=>api.storage.local.get(keys,res));
    const c=o.pcpSync,paired=api.runtime.id!=='pcplanner-userscript'&&globalThis.PCP_SYNC_TARGETS?.linked(c)&&c.on!==false,last=o[lastKey];
    show(paired?`<label><input type="checkbox" data-trace-sync ${o[key]===true?'checked':''}> 随本账号存档同步最近 10 场狙击诊断</label>
      <div>发往 ${c.relay?'已配对的同步端':'已配置的私有仓库'}，包含时间、章节、步数、野生序号、物种和自动操作状态。${o.pcpPaused?'插件已暂停。':o[key]!==true?'诊断只存在本机。':last?'上次发送成功 '+esc(dateCN(last))+' '+PCR.HM(last):'等待首次发送。'}</div>`:'诊断只存在本机。存档同步未开启，可在设置里查看存档同步。');
  }catch(e){report588('snipe.sync',e);show('无法读取同步状态。<button class="chip" data-retry-snipe>重试</button>')}
}
pcpAppBus588.on(document,'change',async e=>{
  if(!e.target.matches?.('[data-trace-sync]')||!e.isTrusted)return;
  const owner=PCP.ugOwner(SNAP),api=globalThis.browser||globalThis.chrome;
  if(!owner||snipeKey!=='pcpSnipeLog_'+owner)return;
  const box=e.target,checked=box.checked,rev=++snipeRead,write=++snipeWrite;
  try{
    await api.storage.local.set({[traceKey]:checked});
  }catch(error){
    report588('snipe.consent',error);
    if(write===snipeWrite&&box.isConnected&&owner===PCP.ugOwner(SNAP)){
      box.checked=!checked;
      const host=box.closest('[data-snipe-sync]');
      host._sync=null;
      host.lastElementChild.textContent='未能保存。请再试一次。';
    }
    return;
  }
  if(write!==snipeWrite||owner!==PCP.ugOwner(SNAP))return;
  if(rev===snipeRead)readSnipeSync();
  if(checked)try{await api.runtime.sendMessage({pcp:'syncnow'})}catch(e){report588('bridge.sync',e)}
});
pcpAppBus588.on(document,'click',async e=>{
  const btn=e.target.closest?.('[data-copy-snipe]');
  if(!btn||!e.isTrusted)return;
  const text=btn.parentElement.querySelector('pre').textContent;
  try{await navigator.clipboard.writeText(text);btn.textContent='已复制本场诊断'}
  catch(_){const range=document.createRange();range.selectNodeContents(btn.parentElement.querySelector('pre'));const sel=getSelection();sel.removeAllRanges();sel.addRange(range);btn.textContent='已选中，可长按复制'}
});
let snipeKey='',snipeLog=[],snipeRevision=0;
function syncSnipeLog(){
  const owner=PCP.ugOwner(SNAP),key=owner?'pcpSnipeLog_'+owner:'';
  if(snipeKey===key)return;
  snipeKey=key;snipeLog=[];snipeRead++;snipeWrite++;
  traceKey='pcpTrace_'+owner;traceLast='pcpTraceLast_'+owner;
  const api=globalThis.browser||globalThis.chrome,rev=++snipeRevision;
  if(!key||!api?.storage)return;
  const accept=data=>{
    if(rev!==snipeRevision||key!==snipeKey||!Array.isArray(data?.[key]))return;
    snipeLog=data[key];
    refreshSnipeBook();
  };
  try{
    if(globalThis.browser)api.storage.local.get(key).then(accept).catch(e=>report588('snipe.read',e));
    else api.storage.local.get(key,accept);
  }catch(e){report588('snipe.read',e)}
}
try{(globalThis.browser||globalThis.chrome).storage.onChanged.addListener((changes,area)=>{
  if(area==='local'&&changes.pcpIdleStatus575?.newValue){
    const idle575=window.__pcpIdleStatus575=changes.pcpIdleStatus575.newValue;
    if(TAB==='rem'&&settingsRead837){
      settingsRead837.idleChanged=true;
      window.PCP_UI570?.refreshQuick837?.($('[data-settings570]'),{idle575});
    }
  }
  if(area==='local'&&changes.pcpPriorityFriends633){
    priorityUI633.changed(changes.pcpPriorityFriends633.newValue);
    if(TAB==='bosscalc')window.PCBossCalc584?.reloadFriends?.(bossCalcCtx584(),document.getElementById('bc584-root'));
  }
  if(area!=='local'||!snipeKey)return;
  if(changes[snipeKey]){
    snipeRevision++;
    const rows=changes[snipeKey].newValue;
    snipeLog=Array.isArray(rows)?rows:[];
    refreshSnipeBook();
  }
  if(TAB==='wild'&&(changes.pcpSync||changes.pcpPaused||changes[traceKey]||changes[traceLast]))readSnipeSync();
})}catch(e){report588('snipe.listen',e)}

// Keep asynchronous receipts inside the book. Never rebuild the routes or
// replace the search field when only the log or its sync status has changed.
function refreshSnipeBook(expand=false){
  const slot=TAB==='wild'&&document.querySelector('#main [data-snipe-slot]');
  if(!slot||!SNAP)return;
  const owner=PCP.ugOwner(SNAP);
  if(snipeKey!==(owner?'pcpSnipeLog_'+owner:''))return;
  const book=slot.querySelector('details');
  if(slot._snap&&slot._owner!==owner){book.open=false;book.replaceChildren()}
  slot._owner=owner;
  const open=book.open||expand,body=book.querySelector('[data-snipe-sync]');
  if(slot._snap===SNAP&&slot._rows===snipeLog&&(!open||body))return;
  const t=document.createElement('template');
  t.innerHTML=BJTXT(snipeBook(SNAP,snipeLog,open));
  const fresh=t.content.querySelector('details'),extra=fresh.previousElementSibling;
  const old=book.previousElementSibling;
  if(!extra)old?.remove();
  else if(!old)slot.prepend(extra);
  else if(!old.isEqualNode(extra))old.replaceWith(extra);
  // The original summary must survive its click. Preserve an open report
  // when a new result is inserted above it, even if its position changes.
  const key=(node,i)=>node.dataset.snipeRow||node.dataset.fold||i;
  const kept=new Map(Array.from(book.children,(n,i)=>[key(n,i),n]));
  let cursor=book.firstElementChild;
  for(const [i,node] of Array.from(fresh.children).entries()){
    const prev=kept.get(key(node,i));
    if(node.tagName==='SUMMARY'&&prev&&prev.textContent!==node.textContent)prev.textContent=node.textContent;
    if(node.dataset.fold&&prev)node.open=prev.open;
    if(node.dataset.snipeRow&&prev?.querySelector('details[open]')){
      const details=node.querySelector('details');
      if(details){
        details.open=true;
        if(details.querySelector('pre').textContent===prev.querySelector('pre').textContent)
          details.lastElementChild.textContent=prev.querySelector('[data-copy-snipe]').textContent;
      }
    }
    const use=prev&&(node.hasAttribute('data-snipe-sync')||samePanelNode638(prev,node))?prev:node;
    if(prev&&prev!==use){
      if(prev===cursor)cursor=use;
      prev.replaceWith(use);
    }
    if(use!==cursor)book.insertBefore(use,cursor);
    cursor=use.nextElementSibling;
  }
  while(cursor){const next=cursor.nextElementSibling;cursor.remove();cursor=next}
  slot._snap=SNAP;slot._rows=snipeLog;
  if(book.open&&!body)readSnipeSync();
}
pcpAppBus588.on(document,'click',e=>{
  if(e.target.closest?.('[data-retry-snipe]'))readSnipeSync();
  if(e.target.closest?.('[data-fold="snipe-book"]:not([open]) > summary'))refreshSnipeBook(true);
});
pcpAppBus588.on(document,'toggle',e=>{
  const book=e.target;
  if(book.dataset?.fold!=='snipe-book'||!book.isConnected||TAB!=='wild')return;
  if(!book.open){snipeRead++;return}
  if(book.querySelector('[data-snipe-sync]'))readSnipeSync();
  else refreshSnipeBook();
},true);
function snipeBook(snap,log,expanded=true){
  const valid=log.filter(r=>r&&Number.isInteger(r.id)&&Number.isInteger(r.at)&&Number.isFinite(r.when)&&r.when>0&&r.when<8640000000000000).slice(0,50);
  const known=new Map(valid.filter(r=>!r.normal506).map(r=>[r.at+'/'+r.id,false]));
  const past=[];
  let recent;
  for(const m of snap.mons||[]){
    if(!m?.s||m.o||m.ot||!Number.isInteger(m.wk)||m.wk<0)continue;
    const key=m.wk+'/'+m.i;
    if(known.has(key)){known.set(key,true);continue}
    if(!recent||m.wk>recent.wk)recent=m;
    if(expanded)past.push(m);
  }
  const rows=(expanded?valid:valid.slice(0,1))
    .map(r=>(r.normal506?PCP.ordinaryRecord506(snap,r.at)?.i===r.id:known.get(r.at+'/'+r.id))?{...r,status:'caught',reason:r.normal506&&r.status==='caught'?r.reason:''}:r.status==='uncaught'?{...r,status:'pending',reason:'旧记录缺少捕获结果，重复异色可能已换成经验糖。'}:r);
  const status={caught:'✅ 已捕获',registered:'已收录',escaped:'未抓到',converted:'已换经验糖，未入包',landed:'已抓到，入箱待核',disabled:'捕捉关闭，未投球',pending:'🔎 记录不足',missed:'⚠️ 错过或解除'};
  const count=k=>rows.filter(r=>r.status===k).length;
  const stamp=t=>dateCN(t).slice(5)+' '+PCR.HM(t);
  function detail(r){
    const d=r.report;if(!d)return '';
    const label=ch=>Number.isInteger(ch)?(typeof D!=='undefined'&&D.wild?.ch?.find(c=>c.i===ch)?.label||'章节 #'+ch):'未记录章节';
    const observed=Number.isInteger(d.encounterCh)?label(d.encounterCh)+(d.encounterNodeName?' '+d.encounterNodeName:'')+(Number.isInteger(d.encounterNode)?' 第 '+(d.encounterNode+1)+' 步':''):'未记录到战斗地点';
    const actual=d.actualId?'实出 '+nm(d.actualId)+(d.actualId===r.id?'（目标一致）':'（与目标不同）'):'物种未确认';
    const odds=Number.isFinite(d.odds)&&d.odds>=0&&d.odds<=1?'目击时单球估算 '+(Math.round(d.odds*1000)/10)+'%':'';
    const cond566=[d.phase&&({day:'昼',night:'夜',morning:'晨'})[d.phase],Array.isArray(d.buffs)&&d.buffs.length?'树果 '+d.buffs.join('+'):''].filter(Boolean).join(' · ');
    const lines=[stamp(r.when)+' · v'+(d.version||'?')+' · #'+r.at+' '+nm(r.id)+' · '+status[r.status],
      '目标 '+r.place+(d.targetRoute?' ('+d.targetRoute+')':'')+' 第 '+r.part+' 段',actual+' · '+observed+(cond566?' · '+cond566:'')];
    if(d.off)lines.push('目击时捕捉开关关闭。');
    if(Number.isInteger(d.shakes)&&!d.off)lines.push(d.shakes===4?'按目击时条件预判，若投球能抓到。':'按目击时条件预判，若投球会挣脱。');
    if(['escaped','converted','disabled','landed'].includes(r.status))lines.push(r.reason);
    if(odds)lines.push(odds+'，按当时的树果加成计算。换经验糖时不会投球。出手前加成也可能变化。');
    if(r.status==='pending')lines.push(r.reason||'未确认投球或收取结果。');
    if(r.status==='caught')lines.push(r.normal506?'普通个体入箱记录与本次野生序号相符。':'同一训练家、野生序号及异色形态的捕获记录相符。');
    for(const x of d.steps||[]){
      lines.push(new Date(x.when+28800000).toISOString().slice(11,19)+' #'+x.n+' '+label(x.ch)+' 第 '+(x.node+1)+' 步'+(x.hidden?' · 后台':'')+(x.reset?' · 自动重置开':'')+(x.predicted?' · 预测 '+nm(x.predicted):'')+' · '+x.text);
    }
    return `<details><summary>${esc(actual)} · ${esc(observed)}${odds?' · '+odds:''} · 查看经过</summary><pre style="white-space:pre-wrap;overflow-wrap:anywhere;font:inherit;user-select:text">${esc(lines.join('\n'))}</pre><button class="chip" data-copy-snipe>复制本场诊断</button></details>`;
  }
  const one=r=>`<div class="pcp-result" data-snipe-row="${r.normal506?'n':'s'}/${r.at}/${r.id}">${sprImg(r.id,!r.normal506,"ag-face")}<b>${r.normal506?'普通 · ':''}${status[r.status]||'待确认'} · ${esc(nm(r.id))}</b> ${!r.normal506&&PCP.huntIds.includes(+r.id)?huntLink(+r.id):''} <small>${stamp(r.when)}</small><div class="sub">第 ${r.at} 只 · ${esc(r.place||'野生狙击')}${r.part?' · 第 '+Number(r.part)+' 段':''}</div>${(r.status!=='caught'||r.normal506)&&r.reason?`<small>${esc(r.reason)}</small>`:''}${detail(r)}</div>`;
  const extra=recent?`<div class="sub">✨ 预约记录外的野生异色 · ${esc(nm(recent.i))} · #${recent.wk}（按野生序号）</div>`:'';
  const head=`${extra}<details class="pcp-book" data-fold="snipe-book"><summary>📒 狙击战报 · ${rows.length?status[rows[0].status]+' '+esc(nm(rows[0].id)):'等待首次记录'}</summary>`;
  if(!expanded)return head+'</details>';
  past.sort((a,b)=>b.wk-a.wk);
  if(past.length>20)past.length=20;
  return `${head}
  <p>最近 ${rows.length} 条 · 捕获 ${count('caught')+count('landed')} · 未抓到 ${count('escaped')} · 换经验糖 ${count('converted')} · 未投球 ${count('disabled')} · 记录不足 ${count('pending')} · 错过或解除 ${count('missed')}</p>
  <p class="sub">北京时间，按记录时间排列。按同一野生序号与形态核对，普通和异色分开记。每位训练家在本机保留最近 50 条。</p>
  <div class="sub" data-snipe-sync>正在检查同步状态…</div>
  ${rows.map(one).join('')}
  ${past.length?`<details data-fold="snipe-past"><summary>✨ 存档中的其他野生异色 · ${past.length} 只</summary><p class="sub">按野生序号倒序，最多 20 只。仅能确认当前持有，无法追溯是否来自狙击。</p>${past.map(m=>`<div class="pcp-result">${esc(nm(m.i))} · 第 ${m.wk} 只</div>`).join('')}</details>`:''}</details>`;
}
// Only planner previews are shared. Live handoff and capture always read the latest save.
let previewMemo;
function previewFor(s,now,pace,timed,shIdx){
  const active=obj=>Object.values(obj||{}).map(v=>+(v?.until>now)).join('');
  const owner=window.PCP?.ugOwner?PCP.ugOwner(s):null;
  const stamp=[owner,shIdx?.sig||'',s.wildN,s.story?.unlocked,Math.floor(now/60000),new Date(now).getTimezoneOffset(),
    timed,pace?.at,pace?.ms,active(s.buffs),active(s.roam?.at),s.patternZone].join('|');
  const m=previewMemo;
  if(m?.stamp===stamp&&m.w===D.wild&&m.sp===D.species&&m.wx===D.wx&&m.evo===D.evo&&m.capture===D.capture&&m.teams===D.endgame565){
    const a=m.s;
    if(sameWildInputs850(a,s)){
      if(m.rescue516&&a.items!==s.items&&JSON.stringify(a.items)!==JSON.stringify(s.items))m.rescue516.clear();
      m.s=s;
      return m;
    }
  }
  return previewMemo={s,stamp,owner,shIdx,w:D.wild,sp:D.species,wx:D.wx,evo:D.evo,capture:D.capture,teams:D.endgame565,byPeriod:new Map(),ordered:new WeakMap(),nextGap:new Map()};
}
let delay312=0,change312='all',owner312=null;
// A comparison only changes the subset of the displayed departure. Rebuild
// when the snapshot, minute, pace or a time-limited effect changed.
function canCompare312(view,now){
  const from=view.now;
  if(SNAP!==view.snap690||!delay312||now<from||Math.floor(now/60000)!==Math.floor(from/60000)||
     document.querySelector('[data-pcp="living-shiny679"][open]'))return false;
  if(view.timed&&!PCP.wildEta(SNAP.wildPace,100,now))return false;
  const expires=until=>until>from&&until<=now;
  const shift=delay312*3600000;
  return ![...Object.values(SNAP.buffs||{}),...Object.values(SNAP.roam?.at||{})].some(x=>
    x&&(expires(x.until)||expires(x.until-shift)));
}
// On a deliberate change of departure, reveal just the first route in the
// planner. Never scroll the surrounding game or follow subsequent typing.
function revealWait312(){
  const row=document.querySelector('#wild-results :is(.wild-grid .wild-row summary,.wild-none,.ws-empty)');
  revealWildChoice(row,document.querySelector('#hunt-periods [data-hour312]'));
}
function revealWildChoice(row,control){
  if(!row||!control)return;
  const inset=parseFloat(getComputedStyle(document.documentElement).scrollPaddingBottom)||0;
  const below=Math.ceil(row.getBoundingClientRect().bottom+inset-innerHeight);
  if(below<=0)return;
  const tabs=document.getElementById('tabs');
  const top=tabs&&getComputedStyle(tabs).position==='sticky'?tabs.getBoundingClientRect().bottom:0;
  // Leave the controls in reach, even at large text sizes.
  const move=Math.min(below,Math.floor(control.getBoundingClientRect().top-top));
  if(move>0)window.scrollBy({top:move,behavior:'instant'});
}
function waitClock312(t,now){
  const day=Math.floor((t+28800000)/86400000)-Math.floor((now+28800000)/86400000);
  const d=new Date(t+28800000).toISOString();
  return (day===0?'':day===1?'明天 ':d.slice(5,10)+' ')+d.slice(11,16);
}
function waitTabs312(view){
  const h=delay312;
  let html='<div class="wild-tabs hours312" role="group" aria-label="出发时间">'+[0,1,2].map(i=>
    '<button type="button" data-hour312="'+i+'" aria-pressed="'+(i===h)+'">'+(i?'晚 '+i+' 小时':'现在')+'<small>'+waitClock312(view.now+i*3600000,view.now)+'</small></button>').join('')+'</div>';
  if(!h)return html;
  const f=view.frame(h);
  const names=[['all','全部'],['add','新增'],['lost','会错过']];
  const {counts}=waitSelection312(view,f);
  const queue=f.queue.map((label,i)=>'<div class="queue312">'+sprImg(f.items[i].formId||f.items[i].id,true)+'<span>'+esc(label)+'</span></div>').join('');
  return html+'<div class="wild-tabs hours312" role="group" aria-label="与现在出发相比">'+names.map(([k,v])=>'<button type="button" data-diff312="'+k+'" aria-pressed="'+(k===change312)+'">'+v+' <span>'+counts[k]+'</span> 种</button>').join('')+'</div>'+
    '<small class="hint312">北京时间 · 等待期间不刷野 · '+(f.timed?'按当前速度估算到达时间':'未测速，仅按出发时的天气推算')+'</small>'+
    (queue?'<details><summary>原预约 · '+f.queue.length+' 只</summary>'+queue+'</details>':'');
}

function waitWild311({hour=1,shot,onlyHits=false,baseRows,snap,W,R,n0,now,pace,period,regs,unlocked,registered,shIdx,bctx,wxFn,qItems,chByIdx}){
  const rewind=Number(snap.rst?.battleKind==='wild'&&snap.rst.battleWk===n0-1);
  const frames=[0,hour].map(h=>{
    const delay=h*3600000,start=now+delay;
    const forecast=PCP.wildForecast(R,n0,W,snap,pace&&{...pace,at:pace.at+delay},start);
    const buff=PCP.wildShinyBuff(snap,start);
    const results=!h&&baseRows?null:PCP.predictWildRegions(R,n0,W,{unlocked,buff,phase:wildPhaseAt(start),registered,shiny:snap.dexShiny||[],shinyState:shIdx,regions:D.species.regions||{},regs,enterAt:start,period,wxOf:wxFn,forecast,phaseOf:wildPhaseAt,patternZone:snap.patternZone,buffOf:bctx});
    const rows=(results?wildOrder(results,false,shot,start):baseRows).filter(r=>(!onlyHits||r.shot?.ok)&&(!r.entry.wildCount||r.region.next.left+rewind>r.entry.wildBefore));
    if(!h)return {rows};
    const queue=qItems.map((it,i)=>{
      const ch=chByIdx.get(it.ci),rt=ch?.routes[it.part-1],left=it.at-n0+1;
      const label='#'+(i+1)+' '+wildName(it.formId||it.id);
      if(!rt||rt.nm!==it.nm||left<=0)return label+' · 待核对';
      const t=forecast.timeOf(left),phase=wildPhaseAt(t),sky=wxFn(it.ci,it.nm,rt.indoor,t);
      const rate=PCP.wildRate(W.shinyRate||1/2048,PCP.wildRegionDone(D.species.regions?.[ch.reg],registered),PCP.wildShinyBuff(snap,t));
      if(R('wild',it.at)>=rate)return label+' → 闪光条件失效';
      const win=PCP.wildForecastEntry(ch.routes,it.part-1,left,forecast);
      if(!win||win.min>left+rewind)return label+' → 路段不可达';
      const sp=PCP.wildLockTargetSpecies(R,W,ch,it,phase,sky,t,snap.patternZone,bctx(t));
      const id=sp?.stages?.[0]?.id??sp?.id;
      return label+(id==null?' → 待核对':id===(it.formId||it.id)?' · 保留':' → '+wildName(id))+' · '+wildConditions(phase,sky,rt.indoor);
    });
    return {h,start,rows,queue,items:qItems,timed:forecast.timed,forecast,clock:n=>forecast.timed?waitClock312(forecast.timeOf(n),now):'未测速，按出发时的天气推算'};
  });
  const [current,future]=frames,prior=new Set(current.rows.map(r=>r.id)),next=new Set(future.rows.map(r=>r.id));
  const add=future.rows.filter(r=>!prior.has(r.id)),lost=current.rows.filter(r=>!next.has(r.id));
  return {...future,all:future.rows,add,lost,prior};
}
// This panel runs only on demand. Closing it, changing trainers or leaving
// the page discards the worker and the candidates without touching a queue.
let ordinary506=null,closed506=null;
function stopOrdinary506(){
  clearTimeout(ordinary506?.timer);ordinary506?.worker?.terminate();
  ordinary506=closed506=null;
}
function ordinaryPanel506(owner,inline){
  if(ordinary506&&ordinary506.owner!==owner)stopOrdinary506();
  const v=ordinary506;
  const label=inline?(v?'‹ 返回异色':'普通狙击'):(v?'收起普通狙击':'普通狙击 · 开图鉴 / 数量 +1');
  const toggle='<button type="button" class="ws-toggle" data-normal506="open" aria-expanded="'+!!v+'">'+label+'</button>';
  let h='<div id="ordinary506">'+(inline?'':'<div class="wild-tabs">'+toggle+'</div>');
  if(!v)return h+(inline?toggle:'')+'</div>';
  h+='<div class="wild-tabs" role="group" aria-label="普通目标">'+(inline?toggle:'')+'<button data-normal506="new" aria-pressed="'+(v.mode==='new')+'">首次收录</button><button data-normal506="add" aria-pressed="'+(v.mode==='add')+'">数量 +1</button></div>'+
    '<form id="search506" class="wild-tabs"><input id="query506" aria-label="普通目标" type="search" maxlength="40" enterkeyhint="search" placeholder="名字或编号，留空查全部" value="'+esc0(v.draft)+'"><button type="submit">查找</button></form>'+
    '<small class="sub">普通捕捉看单球概率。'+(v.mode==='add'?'转成经验糖不算新增。':'已有的选「数量 +1」。')+'异色、活动和原预约优先。</small>';
  if(v.pending||v.worker)return h+'<p class="ordinary-wait" role="status">'+(v.pending?'输入完成后自动查找':'正在核对地点和捕捉条件…')+'</p></div>';
  let rows='',count=0;
  for(const [i,r] of v.rows.entries()){
    if(r.at<SNAP.wildN)continue;
    const id=r.formId,clash=WQUEUE.items.find(it=>PCP.ordinaryOverlap506(r,it,D.wild));
    const selected=clash?.normal506&&clash.at===r.at&&clash.formId===id;
    count++;
    rows+='<article class="wild-row" data-normal-id="'+id+'">'+wildFace(id,false,'sm')+'<div><b>'+esc(wildName(id))+'</b>'+
      '<span class="wild-meta">还差 '+(r.at-SNAP.wildN+1)+' 只 · 单球 '+capTxt(r.odds)+'</span>'+
      '<span class="wild-place">'+esc(r.label)+' · 第'+r.part+'段</span>'+
      (r.stage<1?'<small>出现此形态约 '+Math.round(r.stage*100)+'%</small>':'')+
      '</div><div class="wild-act"><button data-normal506="book" data-row506="'+i+'" '+(clash?'disabled':'')+'>'+(selected?'已预约':clash?'有预约':'预约')+'</button></div></article>';
  }
  if(v.changed)h+='<p role="status">进度或条件已变化，请确认新的结果。</p>';
  if(!count)return h+'<p class="wild-none" role="status">'+esc(v.why||'已错过这批目标，请重新查找。')+'</p></div>';
  return h+'<p class="sub" role="status">'+(v.timed?'按当前速度':'尚未测速，按当前环境')+' · '+count+' 个目标 · 每个序号只可选一个</p><div class="wild-grid">'+rows+'</div></div>';
}
// Leave the shiny forecast, report and queue attached while typing or waiting.
function paintOrdinary506(){
  const host=document.getElementById('ordinary506');
  if(!host||TAB!=='wild')return;
  const t=document.createElement('template');
  t.innerHTML=ordinaryPanel506(PCP.ugOwner(SNAP),host.parentElement.classList.contains('ws-tools'));
  const fresh=t.content.firstElementChild;
  if(!keepSearch850(host,fresh,host.querySelector('#query506')))host.replaceWith(fresh);
}
function showOrdinary506(reveal){
  paintOrdinary506();
  if(reveal===window.scrollY&&!document.hidden)revealWildChoice(
    document.querySelector('#ordinary506 :is(.wild-row,.wild-none)'),document.querySelector('[data-normal506=open]'));
}
function searchOrdinary506(mode,raw,wait=0,changed=false){
  const s=SNAP,owner=PCP.ugOwner(s),prev=ordinary506||closed506,now=Date.now();
  if(!owner||!D.wild||!D.species||TAB!=='wild'||wildEdit)return stopOrdinary506();
  const draft=String(raw||'').slice(0,40),query=draft.trim();
  const reveal=ordinary506?.mode!==mode?window.scrollY:null;
  if(!changed&&prev?.owner===owner&&prev.mode===mode&&prev.query===query&&prev.queue===WQUEUE&&
     now>=prev.started&&now<prev.until&&(prev.worker||prev.finished)&&sameWildInputs850(prev.snapshot,s)&&
     (!closed506||!PCP.manualHunt506(WQUEUE,s,now))){
    prev.snapshot=s;prev.draft=draft;
    if(closed506){ordinary506=prev;closed506=null;showOrdinary506(reveal)}
    return;
  }
  stopOrdinary506();
  const v=ordinary506={owner,mode,query,draft,rows:[],changed};
  if(wait){
    v.pending=true;v.composing=wait<0;
    if(wait>0)v.timer=setTimeout(()=>{
      if(v!==ordinary506||owner!==PCP.ugOwner(SNAP)||document.getElementById('query506')?.value!==draft)return;
      if(document.hidden){v.pending=false;v.why='查找已暂停。点「查找」继续。';paintOrdinary506();return}
      searchOrdinary506(mode,draft);
    },wait);
    if(!prev?.pending)paintOrdinary506();
    return;
  }
  v.snapshot=s;v.queue=WQUEUE;v.started=now;v.until=wildSearchUntil(s,now);
  const done=result=>{
    if(v!==ordinary506)return;
    v.worker?.terminate();v.worker=null;
    if(TAB!=='wild'||owner!==PCP.ugOwner(SNAP)){stopOrdinary506();return}
    const at=Date.now();
    if(v.queue!==WQUEUE||at<v.started||at>=v.until||!sameWildInputs850(v.snapshot,SNAP))v.why='进度已变化，请重新查找。';
    else{
      v.snapshot=SNAP;
      v.rows=result?.rows||[];v.why=result?.why;v.timed=result?.timed;
      v.finished=Number.isInteger(result?.scanned);
    }
    showOrdinary506(reveal);
  };
  try{
    if(PCP.manualHunt506(WQUEUE,s,now))return done({why:'已指定异色目标，完成后可再预约普通个体。'});
    const worker=v.worker=spawnWorker588('worker.js','ordinary');
    worker.onmessage=e=>done(e.data);
    worker.onmessageerror=worker.onerror=()=>done({why:'普通预测未完成，请重试'});
    worker.postMessage({t:'ordinary506',snap:PCP.wildWorkerSnapshot(s,true),
      queue:{items:WQUEUE.items},options:{mode,query,limit:query?1000:160,now}});
    paintOrdinary506();
  }catch(_){done({why:'普通预测未启动，请重试'})}
}
function editOrdinary506(e){
  if(e.target.id==='query506'&&ordinary506)searchOrdinary506(ordinary506.mode,e.target.value,e.isComposing?-1:280);
}
pcpAppBus588.on(document,'input',editOrdinary506);
pcpAppBus588.on(document,'compositionend',editOrdinary506);
pcpAppBus588.on(document,'submit',e=>{
  if(e.target.id!=='search506')return;
  e.preventDefault();
  if(ordinary506&&!ordinary506.composing)searchOrdinary506(ordinary506.mode,document.getElementById('query506')?.value);
});
pcpAppBus588.on(document,'click',e=>{
  const el=e.target.closest?.('[data-normal506]');
  if(!el||TAB!=='wild'||!SNAP)return;
  const cmd=el.dataset.normal506,v=ordinary506;
  if(cmd==='open'){
    if(!v)return searchOrdinary506('new','');
    stopOrdinary506();
    // Only the completed default list can be reopened. Never retain a running job.
    if(v.finished&&!v.changed&&v.mode==='new'&&!v.query&&v.rows.length)closed506=v;
    paintOrdinary506();
    return;
  }
  if(!v||v.owner!==PCP.ugOwner(SNAP))return;
  const raw=document.getElementById('query506')?.value;
  if(cmd==='add'||cmd==='new'){searchOrdinary506(cmd,raw);return}
  if(cmd!=='book'||el.disabled||v.pending||v.worker||wildEdit||raw?.trim()!==v.query)return;
  const row=v.rows[+el.dataset.row506],now=Date.now();
  if(!row||row.formId!==+el.closest('[data-normal-id]')?.dataset.normalId)return;
  const live=PCP.ordinaryPlan506(SNAP,D.wild,D.species,D.wx,D.capture,WQUEUE,{mode:v.mode,only:row,now}).rows[0];
  if(!live||live.id!==row.id||live.stage!==row.stage||live.odds!==row.odds||live.wx!==row.wx||live.phase!==row.phase||
     PCP.wildPreflight505(live,SNAP,D.wild,D.species,D.capture,now)){
    searchOrdinary506(v.mode,raw,0,true);return;
  }
  const res=PCP.wildLockQueueAdd(WQUEUE,live,D.wild,SNAP,{now});
  if(res.added)commitWildLockQueue(res.queue,{toast:'已预约普通 '+wildName(live.formId)+' · 第 '+live.at+' 只'});
  else WLOCK_TOAST=res.reason;
  render();
});
function wildPanel(){
  const bookSlot='<div data-snipe-slot><details class="pcp-book" data-fold="snipe-book"></details></div>';
  const W=D.wild;if(!W||!SNAP)return '';const seed=megaSeed();const R=seed&&W.key&&window.PCP?PCP.mkRoll(W.key,seed.since,seed.id):null;
  if(!R)return `<section class="card wild-card" id="wildcard"><h3>✨ 下一只野生异色去哪刷</h3><p class="sub">打开游戏页，同步训练家进度。</p></section>`;
  const pace=SNAP.wildPace?.owner===PCP.ugOwner(SNAP)&&SNAP.wildPace?.n===SNAP.wildN?SNAP.wildPace:null;
  const estimates=new Map();
  const etaFor=n=>{
    if(!estimates.has(n))estimates.set(n,PCP.wildEta(pace,n,now));
    return estimates.get(n);
  };
  const etaLabel=n=>etaFor(n)?.text||'测速中';
  const prior=SNAP._calcSig&&previewMemo?.s._calcSig===SNAP._calcSig&&
    previewMemo.owner===PCP.ugOwner(SNAP)&&previewMemo.sp===D.species?previewMemo:null;
  const shIdx=prior?.shIdx??PCP.wildShinyIndex?.(SNAP);
  const now=Date.now(),buff=PCP.wildShinyBuff(SNAP,now);
  const n0=SNAP.wildN;
  if(!Number.isSafeInteger(n0)||n0<0){
    wildView=null;WCHOICES=[];
    return '<section class="card wild-card" id="wildcard"><h3>野生异色</h3><p class="sub">等待野生序号同步，已有预约保留。</p>'+bookSlot+'</section>';
  }
  const ph=wildPhaseAt(now);const tierOf=id=>{const s=D.species&&D.species.sp&&D.species.sp[id];return s?(+s.y||0):0};const bctx=t=>PCP.wildBuffCtx?PCP.wildBuffCtx({buffs:SNAP.buffs||{},dexHere:SNAP.dexHere||{},tierOf,now:t,linkSide:SNAP.linkSide,W}):null;const WB=bctx(now);if(PCP.setWildBuff)PCP.setWildBuff(WB);if(PCP.setWildMeta)PCP.setWildMeta(W,SNAP.wildGifts);
  const unlocked=SNAP.story?.unlocked;
  if(!Number.isInteger(unlocked))return '<section class="card wild-card">等待主线进度同步</section>';
  const chList=(W.ch||[]).filter(c=>c.i<=unlocked);
  const openRegions=WREGZ.filter(([reg])=>chList.some(c=>c.reg===reg));
  if(!openRegions.some(([reg])=>reg===WREG))WREG='all';
  const chByIdx=new Map(chList.map(c=>[c.i,c]));const curCh=SNAP.rst?SNAP.rst.ch:0;let C=chByIdx.get(curCh)||chList[0];
  if(WMAP){const hit=chList.find(x=>(WCH==null||x.i===WCH)&&(x.label===WMAP||x.routes.some(r=>r.nm===WMAP)));if(hit)C=hit}
  // P-11：选定单个地区时只算必要地区（当前筛选区 + 玩家当前章），已锁目标按需 O(1) 单独计算，不依赖列表范围
  const wantRegs=new Set(WREG==='all'?openRegions.map(x=>x[0]):[WREG]);
  if(C&&C.reg)wantRegs.add(C.reg);
  const wxFn=(ci,nm,indoor,t=now)=>PCP.wildSky(ci,nm,indoor,t,SNAP.roam,D.wx);
  const forecast=PCP.wildForecast(R,n0,W,SNAP,pace,now);
  const memo=previewFor(SNAP,now,pace,forecast.timed,shIdx);
  const registered=memo.registered=prior?.registered??PCP.wildRegistered(D.species,SNAP);
  const regRate=reg=>PCP.wildRate(W.shinyRate||1/2048,PCP.wildRegionDone(D.species.regions?.[reg],registered),buff);
  const viewQ=normQueueUi(WQUEUE,WLOCK),queueOwner=SNAP.seed.since+':'+SNAP.seed.id;
  const qItems=viewQ.items=viewQ.items.filter(it=>!it.seed||it.seed===queueOwner);
  const editing=qItems.find(it=>it.uid===wildEdit);
  if(editing){
    const i=forecast.hits(regRate(editing.reg),20).findIndex(hit=>hit.at===editing.at);
    if(i>=0)WPERIOD=i;
    else WPERIOD=0;
  }else wildEdit=null;
  const buffCache=new Map();
  const shot=memo.shot??=PCP.wildCatcher505(SNAP,W,D.species,D.capture,{R});
  // The game can still throw under its normal rules when shiny priority is off.
  // Sniping requires both switches, including when an older snapshot lacks huntCapture.
  const stop=SNAP.capture505?.on===false?'游戏已关闭捕捉，请先在冒险页开启。':
    SNAP.huntCapture===false||SNAP.capture505?.shiny===false?'狙击已暂停，请在冒险页开启异色捕捉优先。':
    SNAP.capture505?.full?'PC 仓库已满，请先腾出一个空位。':'';
  const visible505=list=>WCATCH505?(stop?[]:list.filter(r=>r.shot?.ok)):list;
  const predict=(period,regs)=>{
    const key=period+'|'+regs.join(',');
    if(memo.byPeriod.has(key))return memo.byPeriod.get(key);
    const result=PCP.predictWildRegions(R,n0,W,{unlocked,buff,phase:ph,registered,shiny:SNAP.dexShiny||[],shinyState:shIdx,regions:D.species.regions||{},regs,enterAt:now,period,wxOf:wxFn,forecast,phaseOf:wildPhaseAt,patternZone:SNAP.patternZone,
    buffOf:t=>{if(!buffCache.has(t))buffCache.set(t,bctx(t));return buffCache.get(t)}});
    if(memo.byPeriod.size>=48)memo.byPeriod.clear();
    memo.byPeriod.set(key,result);
    return result;
  };
  const ordered=(list,special)=>{
    let record=memo.ordered.get(list);
    if(!record){record=new Map();memo.ordered.set(list,record)}
    const key=WREG+'|'+special;
    if(!record.has(key))record.set(key,wildOrder(list.filter(r=>WREG==='all'||r.reg===WREG),special,shot));
    return record.get(key);
  };
  const periods=new Map();
  let periodCount=Math.max(WPERIOD_COUNT,WPERIOD+1);
  function hitsFor(reg,extend=false){
    const done=PCP.wildRegionDone(D.species.regions?.[reg],registered);
    const rate=PCP.wildRate(W.shinyRate||1/2048,done,buff);
    const count=extend?20:periodCount;
    if(!periods.has(rate)||periods.get(rate).length<count)periods.set(rate,forecast.hits(rate,count));
    return periods.get(rate);
  }
  const byUid=new Map();
  const queueHint=it=>{
    const left=it.at-n0+1;
    if(left<=0)return '';
    const t=forecast.timeOf(left),ch=chByIdx.get(it.ci),rt=ch?.routes[it.part-1];
    if(!rt||rt.nm!==it.nm)return '⚠️ 请核对章节和路线';
    const phase=wildPhaseAt(t),sky=wxFn(it.ci,it.nm,rt.indoor,t);
    const line=[(forecast.timed?'预计 ':'当前 ')+wildConditions(phase,sky,rt.indoor),condition103(ch,it,phase,sky,t)].filter(Boolean);
    if(forecast.timed&&Math.abs(t-Math.round(t/3600000)*3600000)<120000)line.push('接近整点，留意换天气');
    if(!it.normal506&&R('wild',it.at)>=regRate(it.reg)/(it.at>=forecast.cut?2:1))line.push('⚠️ 预计到时缺少闪光加成，请检查星桃果');
    if(!PCP.wildForecastEntry(ch.routes,it.part-1,left,forecast))line.push('⚠️ 时段或潮汐可能关闭路段');
    const pool=PCP.wildPoolOf(rt,phase,sky,ch.reg,t,bctx(t),SNAP.wildGifts,W);
    const sp=PCP.pickWildAt(R,it.at,pool,ch.myth||W.myth?.[it.reg],W.mew||3e-4);
    if(sp&&sp.id!==it.id)line.push('⚠️ 预计会出 '+wildName(sp.id)+'，原预约保留');
    const prediction=shot(it.formId||it.id,it.at,t,it.reg,!it.normal506,undefined,it);
    line.push((prediction.ok?'':'⚠️ ')+PCP.wildReason505(prediction.why)+(prediction.shakes!=null||prediction.why==='random'?' · 单球 '+capTxt(prediction.odds):''));
    if(Number.isInteger(it.period)&&it.period!==byUid.get(it.uid))line.push('排入时第 '+(it.period+1)+' 期');
    return line.join(' · ');
  };
  for(const it of qItems){
    if(it.normal506||!openRegions.some(([reg])=>reg===it.reg))continue;
    let list=hitsFor(it.reg);
    if(it.at>list.at(-1)?.at)list=hitsFor(it.reg,true);
    const index=list.findIndex(point=>point.at===it.at);
    if(index>=0){byUid.set(it.uid,index);periodCount=Math.max(periodCount,index+1)}
  }
  function bookingStripHtml883(){
    const bookingStrip=PCP.wildBookingStrip883?.(qItems,{n0,now,forecast,periodOf:it=>byUid.get(it.uid)})||[];
    const bookingCards=bookingStrip.map(it=>{
      const period=Number.isInteger(it.period)?'第 '+(it.period+1)+' 期':'预约';
      const eta=it.unknown?'测速后显示':(etaFor(it.left)?.clock||'待同步');
      const status=it.uid===activeLock?.uid?'当前执行':'已预约';
      const target=wildName(it.formId||it.id);
      const button=Number.isInteger(it.period)?'<button type="button" data-wperiod="'+it.period+'" aria-label="跳到'+esc(period)+' '+esc(target)+'">':'<span>';
      const end=Number.isInteger(it.period)?'</button>':'</span>';
      return button+'<b>'+esc(period)+'</b><strong>'+esc(target)+'</strong><small>'+esc(eta)+' · '+esc(status)+'</small>'+end;
    }).join('');
    return '<div class="ws-bookings883" data-ws-bookings883><div class="ws-bookings-head"><b>'+(forecast.timed?'未来 48 小时预约':'闪光预约 · 待测速')+'</b><small>'+(forecast.timed?'按实测到达时间筛选':'测速后只列未来 48 小时')+'</small></div>'+ (bookingCards||'<span class="ws-bookings-empty">暂无符合条件的预约</span>')+'</div>';
  }
  // Keep the period row reachable while the queue is open or the detailed
  // encounter panel is collapsed. The detailed board below may be hidden in
  // those states, but the seven fixed entry points and the real 48-hour
  // bookings must stay visible without opening another drawer.
  const alwaysPeriodHtml883=()=>{
    if(editing||!huntByPeriod||guide105)return '';
    const count=Math.max(WPERIOD_COUNT,periodCount);
    const bookedPeriods=new Set(byUid.values());
    const buttons=Array.from({length:count},(_,i)=>{
      const active=WPERIOD===i, booked=bookedPeriods.has(i);
      return `<button type="button" data-wperiod="${i}" aria-label="第 ${i+1} 期" aria-pressed="${active}">${i+1}${booked?' ✓':''}</button>`;
    }).join('');
    return '<div class="ws-period ws-compact ws-period-always883" role="group" aria-label="预测期数" data-ws-period-always883>'+buttons+'</div>'+bookingStripHtml883();
  };
  function periodButton(it){
    if(it.normal506)return '<small>普通 · '+(it.normal506==='add'?'数量 +1':'首次收录')+'</small>';
    const i=byUid.get(it.uid);
    return i==null?'<button type="button" class="wq-go" data-wq-open="0" data-edit-uid="'+esc(it.uid)+'">换目标</button>':`<button type="button" class="wq-go" data-wq-open="${i}" data-edit-uid="${esc(it.uid)}" data-region="${esc(it.reg)}">换目标 · 第 ${i+1} 期</button>`;
  }
  const qLen=qItems.length;
  const activeLock=activeOfQueueUi(viewQ);
  const qExactMap=new Map(),qByAtMap=new Map();
  for(let qi=0;qi<qItems.length;qi++){const it=qItems[qi];qExactMap.set(it.ci+'|'+it.nm+'|'+(it.part||1)+'|'+it.at,{idx:qi,item:it});qByAtMap.set(it.at,{idx:qi,item:it});}
  let h=`<section class="card wild-card" id="wildcard">
    <div data-order="当前目标与队列">`;
  WCHOICES=[];
  if(WLOCK_NOTICE)WLOCK_NOTICE=PCP.captureNotice(WLOCK_NOTICE,SNAP);
  if(WLOCK_NOTICE?.msg){
    const nTitle=WLOCK_NOTICE.kind==='rescue'?'✨ 同期补闪':WLOCK_NOTICE.kind==='result'?'本期捕获结果':WLOCK_NOTICE.kind==='settled'?(activeLock?'🎉 队列已推进':'🎉 野生异色锁定已完成'):(activeLock?'⚠️ 已跳过错过期并切到下一期':'⚠️ 野生异色锁定已解除');
    h+=`<div class="wild-now-b wq-notice" data-wlock-notice style="border-color:${['settled','rescue'].includes(WLOCK_NOTICE.kind)?'#4ade80':'#f59e0b'}"><div><b>${nTitle}</b><br>${esc(WLOCK_NOTICE.msg)} <button type="button" data-wlock-notice-x>知道了</button></div></div>`;
  }
  if(WLOCK_TOAST){
    h+=`<div class="wq-toast" role="status" data-wq-toast>${esc(WLOCK_TOAST)}</div>`;
  }
  const wishes=(viewQ.wishes||[]).filter(w=>w.owner===JSON.stringify(SNAP.seed));
  
  const manual105=wishes.filter(w=>!w.auto),auto105=wishes.filter(w=>w.auto);
  const pref=PCP.autoPref(viewQ,SNAP);
  const queueOpen=wildNav719.queue&&!editing;
  const uses690=PCP.wildUses690(D,now,SNAP);
  const actions690=`<div class="queueOpts105 ws-modes" role="group" aria-label="狙击模式">
    <button type="button" data-hunt-priority="manual" aria-pressed="${!pref.autoPriority441}">预约优先</button>
    <button type="button" data-hunt-priority="auto" aria-pressed="${!!pref.autoPriority441}">全自动</button>
  </div>`;
  let queue690='',activeRow719='';
  const total=qLen+wishes.length;
  let activeRec=null,activeHint103='',status690='';
  if(activeLock){
    const lc=chByIdx.get(activeLock.ci)||(activeLock.reg&&activeLock.label?chList.find(x=>x.reg===activeLock.reg&&x.label===activeLock.label):null);
    const rec=PCP.wildLockReconcile?PCP.wildLockReconcile(activeLock,SNAP,W,D.species,{now,margin:6,nameOf:nm,capture:D.capture,next506:qItems[1],manual506:!!activeLock.normal506&&PCP.manualHunt506(WQUEUE,SNAP,now)}):null;
    activeRec=rec;
    const guide=(rec&&rec.guide)||PCP.wildLockGuide(activeLock,SNAP,lc,now);
    const live=guide.state!=='done'&&guide.state!=='passed';
    // 按需单独为已锁目标计算物种，不依赖预测列表显示范围 / 地区筛选 / rg.next 是否仍等于 activeLock.at
    let lockSpId=null;
    if(live&&lc&&PCP.wildLockTargetSpecies){
      const routes=lc.routes||[];
      const lrt=(Number.isInteger(activeLock.part)&&activeLock.part>=1&&routes[activeLock.part-1]&&routes[activeLock.part-1].nm===activeLock.nm)?routes[activeLock.part-1]:routes.find(r=>r.nm===activeLock.nm);
      const lwx=lrt?wxFn(lc.i,lrt.nm,lrt.indoor,now):null;
      const lsp=PCP.wildLockTargetSpecies(R,W,lc,activeLock,ph,lwx,now);
      if(lsp)lockSpId=lsp.id;
    }
    const spChanged=live&&lockSpId!=null&&activeLock.id!=null&&+lockSpId!==+activeLock.id;
    const risk=activeHint103=live&&lc?queueHint(activeLock):'';
    const baseBody=(rec&&rec.panelText)||wildLockText(guide);
    const bodyMsg=spChanged&&(!forecast.timed||rec?.status!=='free')?(rec&&rec.status==='free'?('当前天气/时段/树果下这一格暂出 '+nm(lockSpId)+'（原锁 '+nm(activeLock.id)+'），'+baseBody):('树果或天气变了，这一格现在会出 '+nm(lockSpId)+'，不再是 '+nm(activeLock.id)+'，已暂停切入，请确认或取消后重新选择。')):baseBody;
    const statusLine=rec?.hudText||WLOCK_MSG||'已锁定';
    const urgent=spChanged&&(!forecast.timed||rec?.status!=='free')||!rec||!['free','guard','takeover','handoff'].includes(rec.status);
    status690=`<div class="status103" data-wlock-card>
      ${!qLen?esc(wildName(activeLock.formId||activeLock.id))+' · '+esc(risk):''}
      ${urgent?'<div class="warn">'+esc(bodyMsg)+'</div>':''}
      <small>${rec?.status==='free'&&rec.wait>0?'再遇 '+rec.wait+' 只后准备进章 · '+etaLabel(rec.wait):esc(({guard:'已到目标附近',handoff:'准备切图',takeover:'正在切图',encountered:'等待捕获结果',drift_pause:'已暂停，请核对目标'})[rec?.status]||'等待同步')}</small>
      <details class="ws-note" data-fold="lock-status690"><summary>执行状态</summary><small data-wlock-status>${esc(statusLine)}</small></details>
    </div>`;
  }
  if(!qLen&&wishes.length){
    const running=wishes.find(w=>w.id===huntPanelState.id);
    const current=running||manual105[0];
    if(current)h+=`<div class="ws-tracking">${sprImg(current.id,true)}<div><b>${running?'正在追踪':'已指定'} · ${esc(PCP.huntNames.get(current.id))}</b><small data-hunt-live>${esc(running?[huntPanelState.msg,huntPanelState.detail].filter(Boolean).join(' · '):'等路线和时段合适再出发')}</small></div><button class="chip" data-wish-remove="${current.created}">移出</button></div>`;
    else h+='<small data-hunt-live class="ws-live">'+esc(huntPanelState.msg||'正在核对特殊目标的出现条件')+'</small>';
  }
  function bookingInfo(it,ch=chByIdx.get(it.ci)){
    const left=it.at-n0+1;
    const place=(ch?.label||it.label||'目标章节')+' · 第'+(it.part||1)+'段';
    const when=left>0?'还差 '+left+' 只 · '+etaLabel(left):it.uid!==activeLock?.uid?'已走过':
      ({free:'已预约',handoff:'准备切图',takeover:'切图中',guard:'守候中',encountered:'结算中',drift_pause:'待核对',hold:'同步中'})[activeRec?.status]||'已锁定';
    return '<span class="wq-left">'+esc(when)+'</span><small class="wq-loc">'+esc(place)+'</small>';
  }
  if(total){
    queue690=`<div class="wq-list">`;
    for(let qi=0;qi<qItems.length&&(queueOpen||qi===0);qi++){
      const it=qItems[qi];
      const itCh=chByIdx.get(it.ci),hint=it===activeLock&&activeHint103?activeHint103:queueHint(it);
      const itFid=it.formId!=null?it.formId:it.id;
      const isAct=qi===0;
      const itIsMyth=!!((itCh?.myth&&+itCh.myth.id===+itFid)||(W?.myth?.[itCh?.reg||it.reg]?.id===+itFid));
      const use=it.smart690?uses690(itFid):null;
      const support=!it.normal506&&PCP.wildSupport753(SNAP,itFid);
      const type=it.normal506?'普通':it.smart690?'全自动':isAct?'下一只':'已预约';
      const row=`<div class="wq-row${isAct?' active':''}" data-wq-uid="${esc(it.uid)}" data-wq-at="${it.at}">
        ${wildFace(itFid||25,!it.normal506)}
        <div class="wq-main"><div class="wq-top"${isAct?' role="status"':''}><b>${esc(wildName(itFid))}</b><small class="ws-tag">${byUid.has(it.uid)?'第 '+(byUid.get(it.uid)+1)+' 期 · ':''}${type}</small>${it.normal506?'':wildBadge(itFid,itIsMyth)}</div>
        ${bookingInfo(it,itCh)}
        ${support?'<small class="ws-reason">培育屋 · '+esc(support)+'</small>':use?.reasons.length?'<small class="ws-reason">'+esc(use.reasons.slice(0,2).join(' · '))+'</small>':''}
        ${isAct?status690:''}
        ${hint?hint.includes('⚠️')?'<small class="condition103">'+esc(hint)+'</small>':'<details class="ws-note" data-fold="queue-'+esc(it.uid)+'"><summary>路线与捕获条件</summary><small>'+esc(hint)+'</small></details>':''}
        </div><div class="ws-edit">${periodButton(it)}<button type="button" class="wq-del" data-wq-del="${esc(it.uid)}" aria-label="取消预约 ${esc(wildName(itFid))}">取消预约</button></div></div>`;
      if(isAct)activeRow719=row;
      queue690+=row;
    }
    if(queueOpen)for(const [i,w] of manual105.entries()){
      const why=PCP.huntGate(SNAP,w.id);
      const hints=[...new Set(PCP.huntRoutes.filter(r=>r.id===w.id).map(r=>{
        const skies=r.skies||[];
        return r.hint||(Array.isArray(skies)?skies:[]).map(x=>WZH2[x]||x).join(' / ');
      }))].join(' / ');
      queue690+=`<div class="wq-row"><span class="wq-ord">#${qLen+i+1}</span>${sprImg(w.id,true)}<div class="wq-main"><button class="wishName105" data-special="${w.id}">${esc(PCP.huntNames.get(w.id))}</button><small class="condition103">${esc([w.id===huntPanelState.id?'追踪中':why,hints].filter(Boolean).join(' · '))}</small></div>${i&&w.id!==huntPanelState.id?'<button class="wq-go" data-first105="'+w.created+'">置顶</button>':''}<button class="wq-del" data-wish-remove="${w.created}">移出</button></div>`;
    }
    queue690+='</div>';
    if(queueOpen&&auto105.length)queue690+='<div class="autoLabel105">自动候选 · 稀有形态优先</div><div class="auto105" role="group" aria-label="自动候选">'+auto105.sort((a,b)=>Number(b.id===huntPanelState.id)-Number(a.id===huntPanelState.id)).map(w=>{
      const limits=[...new Set(PCP.huntRoutes.filter(r=>r.id===w.id&&r.chapter<=unlocked).map(r=>r.hint))].join(' / ');
      return `<span><button data-special="${w.id}">${huntPanelState.id===w.id?'▶ ':''}${esc(PCP.huntNames.get(w.id))}<small>${esc(limits)}</small></button><button aria-label="移出${esc(PCP.huntNames.get(w.id))}" data-wish-remove="${w.created}">×</button></span>`;
    }).join('')+'</div>';
  }
  const modeHint=pref.off?'自动补闪已关，只执行你的预约。':pref.autoPriority441?'先补稀有和新图鉴，再补回曾有的异色，最后才留 +1。':'按预约走，空闲时补特殊异色。';
  const previous=typeof document!=='undefined'&&(!wildView||wildOwnerOk479(wildView))?document.getElementById('wildcard'):null;
  const expanded=id=>previous?.querySelector?.('[aria-controls="'+id+'"]')?.getAttribute('aria-expanded')==='true';
  const clearOpen=queueOpen&&wildNav719.clear===WQUEUE;
  // syncAuto can populate the special-target list without a manual request.
  // Its presence must not conceal what switching modes does to a booking.
  const modeNote=!pref.autoPriority441?(qLen||manual105.length?'':modeHint):
    manual105.length?'有手动指定的目标，暂不自动加排。':
    !qLen?modeHint:activeLock?.smart690?'这是自动加排的目标，手动预约仍保留。':
    activeLock?.at-SNAP.wildN<32?'预约已临近，全自动也会优先保留这次预约。':
    '全自动可先抓更早出现的异色，保留你的预约。';
  const queueHtml=h+`<section data-wq-panel class="ws-head">
    <div class="ws-bar">${actions690}<button type="button" class="ws-toggle" data-ws-toggle="ws-queue" aria-controls="ws-queue" aria-expanded="${queueOpen}">${queueOpen?'收起队列':'我的队列'} <span data-wq-count>${qLen+manual105.length}</span></button></div>
    <div id="ws-queue" class="ws-tray" ${queueOpen?'':'hidden'}>
      ${queueOpen?`<div class="ws-queue-title">${qLen?'按遇怪顺序执行 · '+qLen+' 只':'还没预约，点未排的期数选一只'}${manual105.length?' · 指定 '+manual105.length+' 只':''}</div>${queue690}
      <small>${modeHint} 手动取消后，本次不会再自动预约。</small>
      <div class="ws-settings"><button type="button" data-auto-hunt aria-pressed="${!pref.off}">自动补闪 · ${pref.off?'关':'开'}</button>${pref.skip.length?'<button data-restore-hunt>恢复移出项</button>':''}
      ${total?(clearOpen?'<span role="alert">清空所有预约、指定目标并关闭自动补闪？</span><button data-wq-clear-back>保留队列</button><button data-wq-clear-confirm>确认清空</button>':'<button data-wq-clear>清空并关闭自动</button>'):''}</div>`:''}
    </div>
    ${!queueOpen&&!editing&&!wildNav719.list?activeRow719:activeRec&&!queueOpen&&status690.includes('class="warn"')?status690:''}
    ${!queueOpen&&!editing&&!wildNav719.list&&modeNote?'<small class="ws-mode-note">'+modeNote+'</small>':''}
    ${!qLen?status690:''}
  </section>`;
  const owner=PCP.ugOwner(SNAP);
  if(queueOpen){
    // The queue has its own live checks. Don't filter, sort or mount an
    // invisible candidate list. Keep only enough state to resume browsing.
    const last=wildView?.owner===owner?wildView:null;
    wildView={owner,snap690:SNAP,period:WPERIOD,reg:WREG,more690:last?.more690,species717:last?.species717};
    PCP.stopWild521?.();
    return queueHtml+alwaysPeriodHtml883()+'</div></section>';
  }
  const regs=predict(WPERIOD,[...wantRegs]);
  const shown=WREG==='all'?openRegions.map(([reg])=>reg):[WREG];
  const visibleHits=[...new Set(shown.map(reg=>hitsFor(reg)))];
  const selecting=wildNav719.list&&!editing;
  h='<div id="hunt-periods" '+(huntByPeriod&&huntOpen?'':'hidden')+'>';
  if(editing)h+='<div class="edit105"><b>改选 · '+esc(wildName(editing.formId||editing.id))+' · 同一次遇怪</b><button data-wq-back>保留原预约</button></div>';
  // Use the same ordinary search in the overview, without another toolbar row.
  const ordinary=!editing&&!guide105,inline=ordinary&&!selecting&&huntByPeriod&&huntOpen;
  h+='<div class="ws-tools'+(editing?' editing':selecting?' choosing':'')+'">';
  // On the recommendation screen only the three chosen routes need labels,
  // rarity and family details. Build the sortable list on explicit request.
  const more690=selecting||!!(previous&&wildView?.more690&&wildView.period===WPERIOD&&wildView.reg===WREG);
  const smart690=!stop&&!editing&&huntByPeriod&&!guide105&&wildMode==='all'&&!delay312&&wildSuggest690&&WFILT==='miss'&&WCATCH505;
  let goals842;
  const order842=()=>goals842??=PCP.wildOrder842(SNAP,D,now,shIdx,new Set(qItems.filter(x=>!x.normal506).map(x=>x.formId||x.id)));
  const rankPeriod=(index,regions)=>{
    const key=[WREG,index,viewQ.updatedAt,viewQ.edit31,viewQ.items.map(x=>x.uid).join(','),pref.skip.join(',')].join('|');
    // A manual list may reuse its own displayed picks, never those from
    // another period. Do not rank an unvisited period just to open its list.
    if(!selecting&&memo.picks690?.key!==key){
      const compact=[];
      for(const region of regions){
        if(!region.next||!shown.includes(region.reg))continue;
        for(const entry of region.maps){
          const id=entry.formId||entry.id;
          const result=shot(id,region.next.at,region.next.time??now,region.reg,true,undefined,entry);
          compact.push({entry,region,id,part:entry.part,state:entry.shinyState||shIdx.stateOf(id),shot:result});
        }
      }
      const picks=PCP.wildPicks690(SNAP,D,viewQ,compact,{shot,shIdx,now,limit:3,order842:order842()});
      memo.picks690={key,picks,compact,goals842};
    }
    if(memo.picks690?.key!==key)return;
    goals842=memo.picks690.goals842;
    return memo.picks690;
  };
  // Spend the one ranking pass on an open encounter. Regional periods
  // may share an encounter, so a single booking does not suffice.
  const covered=smart690&&!selecting&&qLen>0&&visibleHits.some(a=>a[WPERIOD])&&
    visibleHits.every(a=>!a[WPERIOD]||qByAtMap.has(a[WPERIOD].at));
  const preview690=smart690&&!covered?rankPeriod(WPERIOD,regs):null;
  // Regions with different shiny rates can have different rolls in one
  // period, or share a roll across two different periods. Key by roll.
  const samplesFor=i=>{
    const points=[...new Map(visibleHits.map(a=>a[i]).filter(Boolean).map(p=>[p.at,p])).values()];
    const booked=points.map(p=>qByAtMap.get(p.at)?.item).filter(Boolean);
    const free=points.filter(p=>!qByAtMap.has(p.at));
    const samples=[],seen=new Set();
    const rewind=Number(SNAP.rst?.battleKind==='wild'&&SNAP.rst.battleWk===n0-1);
    if(free.length&&!stop){
      // Only the selected period has been ranked. Reuse it without changing
      // the cached examples for the other periods or the actual queue.
      if(i===WPERIOD&&preview690?.picks.length){
        for(const pick of preview690.picks.slice(0,2)){
          samples.push({id:pick.id,at:pick.region.next.at,left:pick.region.next.left});
        }
        return {points,booked,free,samples,stop};
      }
      const regions=predict(i,[...wantRegs]);
      const ids=new Set(free.map(p=>p.at));
      const key=i+'|'+shown.join(',')+'|'+free.map(p=>p.at).join(',');
      const cache=memo.samples719??=new Map();
      if(!cache.has(key)){
        // Only show catchable examples. Prefer missing entries to returns
        // and duplicates, without sorting every route of the seven previews.
        const backup=[];
        outer:for(const region of regions){
          if(!region.next||!ids.has(region.next.at)||!shown.includes(region.reg))continue;
          for(const m of region.maps){
            const id=m.formId||m.id;
            if(seen.has(id)||!m.wildCount||region.next.left+rewind<=m.wildBefore)continue;
            const target=shIdx.stateOf(id)==='miss'?samples:backup;
            if(target.length===2||!shot(id,region.next.at,region.next.time??now,region.reg,true,undefined,m).ok)continue;
            seen.add(id);target.push({id,at:region.next.at,left:region.next.left});
            if(samples.length===2)break outer;
          }
        }
        if(samples.length<2)samples.push(...backup.slice(0,2-samples.length));
        cache.set(key,samples);
      }
      return {points,booked,free,samples:cache.get(key),stop};
    }
    return {points,booked,free,samples,stop};
  };
  const summary719=!editing&&huntByPeriod&&!guide105&&wildMode==='all'&&!delay312;
  const board=[];
  const periodSummary=i=>board[i]??=samplesFor(i);
  const nextFree719=()=>{
    for(let step=1;step<periodCount;step++){
      const i=(WPERIOD+step)%periodCount;
      if(periodSummary(i).samples.length)return i;
    }
    return -1;
  };
  let follow849;
  if(covered&&!wildQuery.trim()&&!more690){
    const i=nextFree719();
    // A wrapped period is earlier. Keep the existing browse link there.
    if(i>WPERIOD){
      const pick=rankPeriod(i,predict(i,[...wantRegs]))?.picks[0];
      if(pick&&pick.prob===1&&pick.safe>=1&&periodSummary(WPERIOD).booked.every(x=>pick.region.next.at>x.at)){
        follow849={...pick,period:i,lead690:true,follow849:true};
        const sample={id:pick.id,at:pick.region.next.at,left:pick.region.next.left};
        const row=periodSummary(i);
        row.samples=[sample,...row.samples.filter(x=>x.id!==pick.id)].slice(0,2);
      }
    }
  }
  const sharedPeriod722=(it,i)=>{
    const slot=byUid.get(it.uid);
    return slot!=null&&slot!==i?slot+1:0;
  };
  const boardOpen=!editing&&huntByPeriod&&!guide105&&!selecting&&summary719&&wildSuggest690&&WCATCH505;
  let periodHtml='';
  if(!editing&&huntByPeriod&&!guide105){
    const compact=!boardOpen;
    periodHtml=(compact?'':'<div class="ws-board-head"><b>接下来 '+periodCount+' 期</b><span>仅列部分目标，点一期看全部</span></div>')+
      '<div class="ws-period '+(compact?'ws-compact':'ws-board')+'" role="group" aria-label="预测期数">'+Array.from({length:periodCount},(_,i)=>{
        const active=WPERIOD===i;
        if(compact)return '<button type="button" data-wperiod="'+i+'" aria-label="第 '+(i+1)+' 期" aria-pressed="'+active+'">'+(i+1)+(visibleHits.some(a=>qByAtMap.has(a[i]?.at))?' ✓':'')+'</button>';
        const {points,booked,free,samples,stop}=periodSummary(i);
        const state=booked.length?(free.length&&samples.length?'partial':'booked'):samples.length?'free':'empty';
        const shared=booked.length===1&&sharedPeriod722(booked[0],i);
        const label=({booked:shared?'同第 '+shared+' 期':'已排 ✓',partial:'还有可抓',free:'可抓 · 未排',empty:stop?'暂停':'暂无可抓'})[state];
        // A faster region can have an impossible roll. Time the actual choices
        // or the reservations shown on this line, not an unrelated earlier roll.
        const left=samples.length?samples.map(x=>x.left):booked.length?booked.map(x=>x.at-n0+1):points.map(x=>x.left);
        const lo=Math.min(...left),hi=Math.max(...left),eta=left.length&&etaFor(lo);
        const timing=left.length?'还差 '+lo+(lo===hi?'':'～'+hi)+' 只':'暂无';
        const examples=state==='partial'?[booked[0],samples[0]]:booked.length?booked:samples;
        const names=examples.slice(0,2).map(it=>{
          const id=it.formId||it.id;
          return '<span data-ws-preview="'+id+'">'+sprImg(id,!it.normal506)+'<span>'+(it.uid&&state==='partial'?'✓ ':'')+esc(wildName(id))+'</span></span>';
        }).join('');
        return `<button type="button" data-wperiod="${i}" data-state="${state}" aria-pressed="${active}">
          <span class="ws-date"><b>第 ${i+1} 期</b><small>${eta?hi>lo?eta.duration+'起':'约'+eta.duration:timing}</small></span>
          <span class="ws-samples">${names||(left.length&&eta?'<small>'+timing+'</small>':'')}</span>
          <span class="ws-state">${label}</span></button>`;
      }).join('')+'</div>';
    // Only the overview has room for the live queue. A delayed departure
    // is a separate forecast and does not change the booked encounters.
    if(boardOpen&&huntOpen)periodHtml+=bookingStripHtml883();
  }
  // Match the encounter number, never a regional ordinal.
  const rows=editing?wildOrder(shown.flatMap(reg=>{
    const i=hitsFor(reg,true).findIndex(x=>x.at===editing.at);
    return i<0?[]:predict(i,[reg]).filter(r=>r.next?.at===editing.at);
  }),false,shot).map(r=>({...r,period:hitsFor(r.region.reg,true).findIndex(x=>x.at===editing.at)})):preview690?.picks.length?preview690.compact:ordered(regs,false);

  let scanned=null;
  const scan=()=>{
    if(scanned)return scanned;
    const all=[];
    for(let i=0;i<periodCount;i++){
      const list=i===WPERIOD&&!editing?ordered(regs,false):ordered(predict(i,shown),true);
      for(const row of list)if(row.tags.special||row.tags.group)all.push({...row,period:i});
    }
    return scanned=all;
  };
  if(owner312!==owner||editing||!huntByPeriod||guide105){delay312=0;change312='all';owner312=owner}
  const frames312=new Map(),frame=hour=>{
    if(!frames312.has(hour))frames312.set(hour,waitWild311({hour,shot,onlyHits:WCATCH505,baseRows:rows.filter(r=>shown.includes(r.region.reg)),snap:SNAP,W,R,n0,now,pace,period:WPERIOD,regs:shown,unlocked,registered,shIdx,bctx,wxFn,qItems,chByIdx}));
    return frames312.get(hour);
  };
  const sourceRows=()=>{
    if(delay312&&!editing&&wildMode==='all')return frame(delay312)[change312];
    if(editing)return rows;
    if(wildMode!=='all')return scan().filter(r=>wildMode==='forms'?r.tags.group:r.tags[wildMode]);
    return preview690?.picks.length&&(wildQuery.trim()||wildView?.more690)?ordered(regs,false):rows;
  };
  let lastSource,lastVisible;
  const filtered=()=>{
    const list=sourceRows();
    if(list!==lastSource){lastSource=list;lastVisible=visible505(list)}
    return lastVisible;
  };
  const counts=wildCounts(filtered());
  const slots=id=>{
    const used=new Set(qByAtMap.keys());
    return scan().filter(r=>{
      if(r.id!==id||WCATCH505&&!r.shot?.ok||used.has(r.region.next.at)||r.region.next.left<=r.entry.wildBefore)return false;
      used.add(r.region.next.at);return true;
    });
  };
  const rewind=Number(SNAP.rst?.battleKind==='wild'&&SNAP.rst.battleWk===n0-1);
  const complete=WREG==='all'&&openRegions.length>0&&openRegions.every(([reg])=>{
    const r=regs.find(x=>x.reg===reg);
    return !!(r&&r.next&&Number.isFinite(+r.next.left)&&+r.next.left>0);
  });
  const allUnlocked=openRegions.length===WREGZ.length&&!(W.ch||[]).some(c=>c.i>unlocked);
  const nextGap=()=>{
    if(!owner||PCP.ugOwner(SNAP)!==owner||WREG!=='all')return null;
    const key=+WCATCH505+'|'+WPERIOD+'|'+periodCount+'|'+shown.join(',')+'|'+rewind+'|'+(shIdx?.sig||'');
    if(memo.nextGap.has(key))return memo.nextGap.get(key);
    const hit=findNextWildGap479(WPERIOD,periodCount,i=>visible505(ordered(predict(i,shown),false)),shIdx,rewind,unlocked,SNAP.patternZone??null);
    memo.nextGap.set(key,hit);
    return hit;
  };
  const rescue516=(srcRows,filt)=>{
    // Delayed comparisons are a different departure and target list.
    if(delay312||!owner||PCP.ugOwner(SNAP)!==owner)return null;
    const key='r516|'+WPERIOD+'|'+WREG+'|'+filt+'|'+rewind+'|'+(shIdx?.sig||'')+'|'+qItems.map(x=>x.uid).join(',');
    if(memo.rescue516?.has(key))return memo.rescue516.get(key);
    memo.rescue516??=new Map();
    const openRegIds=openRegions.map(([rg])=>rg);
    const allRows=WREG==='all'?srcRows:wildOrder(predict(WPERIOD,openRegIds),false,shot);
    const res=PCP.wildRescue516(SNAP,W,D.species,D.capture,{
      R,rows:srcRows,allRows,regs:regs.filter(r=>WREG==='all'||r.reg===WREG),openRegs:openRegIds,
      unlocked,registered,shIdx,wxOf:wxFn,phaseOf:wildPhaseAt,bctx,shot,filter:filt,rewind,
      period:WPERIOD,forecast,pace,arrival:n=>forecast.timeOf(n),nameOf:wildName,now,qByAtMap
    });
    memo.rescue516.set(key,res);
    return res;
  };
  const combo521=()=>{
    const period=wildView.period,filter=WFILT;
    return PCP.wildPanel521?.({s:SNAP,view:wildView,filter,name:wildName,escape:esc,place:wildLocation,
      isCurrent:()=>TAB==='wild'&&wildView?.owner===owner&&PCP.ugOwner(SNAP)===owner&&wildView.period===period&&
        WFILT===filter&&!delay312&&!wildEdit&&wildMode==='all'&&WCATCH505&&!wildQuery.trim(),
      refresh:updateWildResults})||'';
  };
  const species717=smart690&&more690&&wildView?.species717;
  wildView={stop,species717,order842,filtered,slots,sourceRows,rescue516,combo521,open521:openRegions.map(([reg])=>reg),onlyHits:WCATCH505,R,now,frame,chByIdx,arrival:n=>forecast.timeOf(n),count:periodCount,clock:n=>etaFor(n)?.clock||'当前环境',shIdx,regions:regs.filter(r=>WREG==='all'||r.reg===WREG),rows,period:WPERIOD,qExactMap,qByAtMap,qLen,
    rewind,owner,reg:WREG,unlocked,complete,allUnlocked,patternZone:SNAP.patternZone??null,nextGap};
  wildView.timed=forecast.timed;wildView.cut=forecast.cut;
  if(summary719){
    const current=periodSummary(WPERIOD);
    wildView.samples719=current.samples;
    wildView.booked719=current.booked;
    wildView.sharedPeriod722=sharedPeriod722;
    wildView.periodButton719=periodButton;
    wildView.bookingInfo=bookingInfo;
    wildView.allBooked719=!current.stop&&current.booked.length>0&&(!current.free.length||!current.samples.length);
    wildView.nextFree719=nextFree719;
    wildView.follow849=follow849;
  }
  wildView.snap690=SNAP;
  wildView.more690=!!(smart690&&more690);
  wildView.auto690=!!pref.autoPriority441;wildView.skip690=[pref.skipAt690,...(pref.skipped690||[])];wildView.active690=activeLock;
  wildView.picks690=()=>wildOwnerOk479(wildView)&&SNAP===memo.s&&preview690?preview690.picks:[];
  const filterOpen=expanded('ws-filter')&&(!delay312||!!previous?.querySelector?.('[data-diff312]'));
  const departure=!editing&&wildMode==='all'?waitTabs312(wildView):'';
  const showSmart=wildMode==='all'&&!editing&&!delay312&&WCATCH505;
  const choiceFilter=editing&&WFILT==='goal'?'all':wildSuggest690&&WFILT==='miss'?(showSmart?'smart':!WCATCH505&&wildMode==='all'&&!delay312?'all':WFILT):WFILT;
  const goalLabel=choiceFilter==='goal'?({fam1:'补登记',live1:'留 1',live2:'留 2'})[window.PCP_UI570.readShinyGoal679(SNAP).goalMode]:'';
  const activeFilters=WREG!=='all'||!wildSuggest690||wildMode!=='all'||!WCATCH505||delay312;
  let livingCard679='';
  if(!editing&&!guide105&&window.PCP_UI570?.livingShinyCard679){
    livingCard679=previous?.querySelector?.('[data-pcp="living-shiny679"][open]')?
      livingCard729(wildView):
      '<details class="card tr679-wild" data-pcp="living-shiny679" data-fold="living-shiny679" data-living679="1" data-lazy690><summary>异色收藏 · 缺哪些，还能留几只</summary></details>';
  }
  const modes=editing?'':'<div id="hunt-special">'+huntMarkup()+'</div>';
  const front=boardOpen?{html:''}:null;
  const results=!guide105&&(editing||huntByPeriod&&huntOpen)?wildResults(front):'';
  if(!boardOpen)h+=periodHtml;
  if(selecting)h+='<div class="ws-choice-head"><button type="button" data-ws-home data-ws-more aria-expanded="true" aria-label="返回总览">‹ 总览</button></div>';
  h+=`<input type="search" id="wild-search" placeholder="${editing?'同次改选 · 名字、编号或地点':delay312?'在本期搜名字、编号或地点':inline?'搜异色名字或编号':(wildMode==='all'?'第 '+(WPERIOD+1)+' 期 · ':'')+'搜名字查最近可抓'}" aria-label="搜宝可梦、编号、地点" value="${esc0(wildQuery)}" autocomplete="off" maxlength="48">
    <button type="button" class="ws-toggle" data-ws-toggle="ws-filter" aria-controls="ws-filter" aria-expanded="${filterOpen}">筛选${activeFilters?' ·':''}</button>
    ${inline?ordinaryPanel506(owner,true):''}
    </div>
    <div id="wild-nearest842" aria-live="polite">${findText842()}</div>
    <div id="ws-filter" class="ws-tray" ${filterOpen?'':'hidden'}>
      <div class="wild-filter">
        <select id="wild-region" aria-label="地区">${[['all','全部地区'],...openRegions].map(([k,z])=>`<option value="${k}" ${WREG===k?'selected':''}>${z}</option>`).join('')}</select>
        <select id="wild-owned" aria-label="收集状态">${showSmart?'<option value="smart" '+(choiceFilter==='smart'?'selected':'')+'>智能推荐</option>':''}${!editing&&window.PCP_UI570?.readShinyGoal679?'<option value="goal" '+(choiceFilter==='goal'?'selected':'')+'>收藏缺口</option>':''}${WFILT_OPTS.map(([k,z])=>`<option value="${k}" ${choiceFilter===k?'selected':''}>${z} · ${counts[k]}</option>`).join('')}</select>
      </div>
      <div class="wild-tabs" role="group" aria-label="投球预判"><button data-wcatch505="hit" aria-pressed="${WCATCH505}">预计能抓到</button><button data-wcatch505="all" aria-pressed="${!WCATCH505}">查看全部</button></div>
      ${editing?'':wildTabs()}
      ${delay312?'':departure+'<small>时间按北京时间显示。'+(!forecast.timed?'还在测速，暂按当前天气推算。':Number.isFinite(forecast.cut)?'已计入星桃果到期时间。':'按最近的遇怪速度估算。')+'</small>'}
    </div>
    ${delay312?departure:''}
    ${activeFilters&&!editing?`<div class="ws-chosen"><span>${[WREG!=='all'?WREGZ.find(([k])=>k===WREG)?.[1]:'',goalLabel?'收藏缺口 · '+goalLabel:choiceFilter==='smart'?'':WFILT_OPTS.find(([k])=>k===WFILT)?.[1],({special:'特殊目标',honey:'甜甜蜜',forms:'多形态'})[wildMode],delay312?'晚 '+delay312+' 小时':'',!WCATCH505?'含抓不到的路线':''].filter(Boolean).join(' · ')}</span><button data-ws-reset>清除筛选</button></div>`:''}
    <div id="wild-results" class="${boardOpen&&(wildQuery.trim()||more690)?'ws-browsing':''}">${boardOpen?
      '<div data-ws-first>'+front.html+'</div>'+modes+periodHtml+'<div data-ws-items>'+results+'</div>':results}</div>
  </div>`;
  if(guide105)h=`<div data-order="狙击记录与获取条件">${bookSlot}${wildRoutes(rows)}${flashCard7()}
  ${eggHints()}
  ${specialIndex()}${questProgress(SNAP)}
  <details id="shine-atlas" data-fold="shine-atlas"><summary>闪光难度表 · 全形态</summary><div class="atlas-body"></div></details>
  <details data-fold="rotom-extra"><summary>洛托姆时段详情</summary>${rotomPreview(R,W,now)}${rotomWindows(chList,ph,wxFn,new Set([...(SNAP.dexCaught||[]).map(Number),...(SNAP.dexLost||[])]))}</details>
  <details class="why" data-fold="wild-help"><summary>预测和锁定规则</summary>
  <p>期数按当前地区显示。各地剩余只数以列表为准，图鉴集齐后该地区闪光率翻倍。点名字看进章时机和进化概率。</p>
  <p>时间按北京时间显示。按最近遇怪速度预测昼夜、天气和轮换。换图、变速或续吃树果会改变预计时间。默认只看按野生序号和预计到达时的加成能抓到的目标。进化形态、时间和捕捉设置变化会影响结果。未测速时按当前条件估算，金果概率仅供比较。</p>
  <p>队列按野生序号自动切图，只替换野生序号相同的目标。游走、活动、传说区域和训练家战不消耗普通野生序号。</p></details></div>`;
  const book=!guide105&&!editing?bookSlot:'';
  const pickHtml=(boardOpen?'':modes)+h+book;
  const closedPeriodHtml883=!huntOpen&&!editing&&!guide105?alwaysPeriodHtml883():'';
  return queueHtml+'</div><div data-order="挑选目标">'+closedPeriodHtml883+pickHtml+(ordinary?(inline?'':ordinaryPanel506(owner,false))+livingCard679:'')+'</div></section>';
}

// Keep the existing controls and their event handlers. Closed sections have no
// rows to build or images to load. Reopening uses the current save and time.
function panelOpen699(key){
  if(foldScope486!==(PCP.ugOwner(SNAP)||'')+'|'+PCP.ugDate())return false;
  const live=document.querySelector('#main details[data-fold="'+key+'"]');
  if(live)return live.open;
  const saved=bossViews896.get(TAB);
  return saved?.grid===key&&saved.key.startsWith(BOPEN+'|');
}
function panelFold699(key,title,content,cls='card',force=false){
  const open=force||panelOpen699(key);
  return `<details class="${cls} panel-fold699" data-fold="${key}"${open?' open':' data-panel-load699'}><summary>${title}</summary>${open?content():''}</details>`;
}
pcpAppBus588.on(document,'toggle',e=>{
  const d=e.target;
  if(!d.open||!d.isConnected||!d.hasAttribute('data-panel-load699'))return;
  const key=d.dataset.fold,focused=d.contains(document.activeElement);
  render();
  if(focused)document.querySelector('#main details[data-fold="'+key+'"]>summary')?.focus({preventScroll:true});
},true);
let stoneView84='need',stoneMinute84=0;
// A faster route in a different chapter can have a different end time.
function scheduledChapter(slot,now,rankAt){
  if(slot.raid)return raidPlaceOf(slot.stone);
  const ranks=rankAt(Math.max(slot.s,now)).get(slot.stone.k);
  return ranks?ranks.find(row=>row.ci===slot.ci)?.label:slot.ch;
}
function timetable84(st,now,sd,view=stoneView84,more=null,rankAt=ranksForView442(),calendar=stoneSchedule(now)){
  const H=3600000,day=Math.floor((now+8*H)/(24*H))*24*H-8*H;
  const rows=[],byKey=new Map(st.map(r=>[r.s.k,r]));
  const matches=({r,kind,s})=>view==='need'?!r.done:view==='raid'?kind==='团战':view==='now'?s<=now:true;
  for(const x of calendar?.slots||[]){
    if(x.s>now+24*H)break;
    if(x.e<=now)continue;
    const r=byKey.get(x.stone.k);
    const kind=x.raid?'团战':'野外';
    if(!r||TAB!=='mega'&&!matches({r,kind,s:x.s}))continue;
    const ch=scheduledChapter(x,now,rankAt);
    if(ch)rows.push({s:x.s,e:x.e,ch,kind,r});
  }
  const byTime=(a,b)=>(a.s>now)-(b.s>now)||(a.s<=now?a.e-b.e:a.s-b.s)||Number(b.kind==='团战')-Number(a.kind==='团战')||a.e-b.e;
  rows.sort(byTime);
  const list=TAB==='mega'?rows.filter(matches):rows,live=list.filter(x=>x.s<=now),future=list.slice(live.length);
  const time=t=>(t>=day+48*H?'后':t>=day+24*H?'明':'')+sd(t).slice(6);
  const row=({s,e,ch,kind,r},lead=false)=>{
    const next=!r.done&&s<=now&&megaNextOf(r.s);
    const progress=!r.done&&s<=now&&MEGA_SPOTS.has(r.s.k)?'<small class="next86">'+esc(spotCard2111(r.s.k).title)+'</small>':next&&(next.u==='raid')===(kind==='团战')&&Number.isFinite(next.left)?
      '<small class="next86">预计再'+(next.u==='raid'?'赢 '+next.left+' 场':'判定 '+next.left+' 次')+' · '+(next.sh?'异色':'普通')+'</small>':'';
    const on=s<=now,what=r.done?'已齐':r.g?'缺异色':r.sh?'缺普通':'两色都缺';
    if(lead===true){
      const live=s<=now,when=live?'至 '+time(e):time(s)+' 开始';
      return `<div class="stone-main699"><button type="button" data-st="${esc(r.s.k)}">
        <img class="stn" alt="" src="${itemUrl(r.s.k)}"><span><b>${esc(r.s.zh)}</b><small>${kind} · ${what} · ${when}</small>
        <small>${esc(ch||'查看来源')}</small>${progress}</span></button>
        ${kind==='团战'?raidButton90(r.s.k,s):travelButton(ch)}</div>`;
    }
    return '<div class="slot84"><button data-st="'+esc(r.s.k)+'"><span class="hour84 '+(on?'on':'')+'">'+(on?(e-now<=3600000?'余'+Math.ceil((e-now)/60000)+'分':'进行中'):time(s))+'<small>至 '+time(e)+'</small></span><span><b>'+esc(r.s.zh)+'</b> <small>'+kind+' · '+what+'</small><small class="loc84">'+esc(ch||'查看来源')+'</small>'+progress+'</span></button>'+(kind==='团战'?raidButton90(r.s.k,s):travelButton(ch))+'</div>';
  };
  function block(title,items,n){
    if(!items.length)return '';
    if(more&&items.length>n)more.set('more84-'+title,()=>items.slice(n).map(row).join(''));
    return '<h4>'+title+' · '+items.length+'</h4>'+items.slice(0,n).map(row).join('')+(items.length>n?'<details data-fold="more84-'+title+'"><summary>另有 '+(items.length-n)+' 场</summary>'+(more?'':items.slice(n).map(row).join(''))+'</details>':'');
  }
  const filters={need:'未集齐',now:'现在',raid:'团战',all:'全部'};
  const table=()=>{
    const end=calendar?.end||now,n=TAB==='home'?1:2;
    return '<div class="filters84">'+Object.entries(filters).map(([k,v])=>'<button data-view84="'+k+'" aria-pressed="'+(k===view)+'">'+v+'</button>').join('')+'</div>'+
      block('正在开放',live,n)+block('接下来',future,n)+(!list.length?'<p>当前筛选下没有已知限时场次。</p>':'')+
      '<small>仅列限时场次 · '+(end>now?'团战按小时更新 · 天气预报至 '+sd(end):'团战按小时更新 · 天气预报待更新')+'</small>';
  };
  if(TAB!=='mega')return '<section class="schedule84"><div class="head84"><strong>超级石日程</strong><small>北京时间 · 未来 24 小时</small></div>'+table()+'</section>';
  if(st.length&&st.every(r=>r.done))return '<section class="schedule84"><div class="head84"><strong>超级石排班</strong><small>北京时间 · 未来 24 小时</small></div>'+table()+'</section>';
  const needed=rows.filter(x=>!x.r.done),current=needed.filter(x=>x.s<=now),later=needed.find(x=>x.s>now);
  const ranks=rankAt(now),pinned=megaQueueLoad().find(x=>{
    const r=byKey.get(x.k);
    return r&&!r.done&&(x.want==='s'?!r.sh:x.want==='n'?!r.g:true)&&
      (ranks.get(x.k)?.length||current.some(y=>y.r===r&&y.kind==='团战'));
  });
  const timed=pinned?current.find(x=>x.r.s.k===pinned.k):current.find(x=>x.kind==='团战')||current.find(x=>ranks.get(x.r.s.k)?.length);
  const best=pinned?ranks.get(pinned.k)?.[0]:ranks.combos?.[0];
  const gap=r=>r.g?'缺异色':r.sh?'缺普通':'两色都缺';
  let title='',lead='';
  if(timed){
    title=pinned?'按队列刷':'先刷限时';
    lead=row(timed,true);
  }else if(best){
    title=pinned?'按队列刷':'野外顺路补石';
    const targets=(pinned?[pinned.k]:best.keys).map(k=>byKey.get(k)).filter(r=>r&&!r.done);
    lead='<div class="stone-route699"><div>'+targets.map(r=>`<button class="chip" data-st="${esc(r.s.k)}">${esc(r.s.zh)} · ${gap(r)}</button>`).join('')+
      '<small>'+esc(D.wild?.ch?.find(x=>x.i===best.ci)?.label||best.label)+' · '+stoneRate108(best)+'</small></div>'+travelButton(best.ci)+'</div>';
  }else if(later){
    title='下一场';lead=row(later,true);
  }else title='暂时没有可刷的缺石路线';
  const next=later&&(timed||best)?`<div class="stone-next699">下一场　${time(later.s)} · ${esc(later.r.s.zh)} · ${gap(later.r)}</div>`:'';
  return `<section class="schedule84 focus699"><div class="head84"><strong>${title}</strong><small>北京时间</small></div>${lead}${next}${panelFold699('stone-time699','未来 24 小时排班 · '+filters[view]+' '+list.length+' 场',table,'stone-time699')}</section>`;
}
pcpAppBus588.on(document,'click',e=>{
  const raid=e.target.closest?.('[data-raid84]')?.dataset.raid84;
  if(raid){
    e.preventDefault();
    const boss=D.live?.raids?.find(x=>x.key===raid);
    if(boss){
      BFILT.raid={gen:'all',cat:'章节超级团体战',cant:false};
      BOPEN=String(boss.mega);BSCROLL=true;BOSS_LAST_REC=null;BOSS_SETMSG=null;clearTimeout(BOSS_SETTIMER);
    }
    TAB='raids';scheduleVisible(true);render();return;
  }
  const k=e.target.closest?.('[data-view84]')?.dataset.view84;
  if(k&&TAB==='home'){
    if(homeStoneView!==k){homeStoneView=k;refreshHomeStones()}
    return;
  }
  if(k&&k!==stoneView84){stoneView84=k;render()}
});
pcpEvery(()=>{if(TAB==='mega'&&SNAP&&!document.hidden&&stoneMinute84!==Math.floor(Date.now()/60000))render()},10000);

function mega(){
  const now=Date.now(),hh=new Date(now).getHours();
  stoneMinute84=Math.floor(now/60000);
  const gate=PCP.stoneCheck(null,'',SNAP).block,sd=stoneClock,rankAt=ranksForView442();
  const st=D.mega.stones.map(s=>{
    const g=PCP.ownCnt(SNAP.mega,s.k,false)>0,sh=PCP.ownCnt(SNAP.mega,s.k,true)>0;
    return {s,g,sh,done:g&&sh};
  });
  const ng=st.filter(x=>x.g).length,ns=st.filter(x=>x.sh).length,tot=st.length;
  const active=st.filter(r=>!r.done),done=st.filter(r=>r.done);
  const complete=tot>0&&!active.length;
  const progress=`普通 ${ng}/${tot} · 异色 ${ns}/${tot}`;
  const selected=st.find(r=>r.s.k===MSEL);
  const revealDone=!!(selected?.done&&MSCROLL);
  const calendar=!gate&&(!complete||revealDone||panelOpen699('done441-stones'))?stoneSchedule(now):null;
  // Keep the detail in the same grid as its selected tile, including deep links.
  function grid699(group,detailOnly=false){
  const cards=group.map(({s,g,sh})=>{
    if(g&&sh&&s.k!==MSEL)return {s,g,sh,done:true,live:false,soon:Infinity};
    
    const av=availRanges(s,hh);
    if(gate)return {s,g,sh,av,done:g&&sh,live:false,soon:Infinity,raids:[],fc:[]};
    // windows90 already returns chronological millisecond timestamps.
    const raids=windows90(s.k,now,calendar),r0=raids[0];
    const live=!!(av.live||r0&&r0.s<=now&&r0.e>now);
    let soon=r0?.s??Infinity;
    if(av.kind==='always')soon=0;
    const fc=[];
    let hasWindow=false;
    if(av.kind==='weather'||av.kind==='tod')for(const slot of stoneForecast(s.k,now,calendar)){
      if(slot.raid||slot.e<=now)continue;
      hasWindow=true;
      const ch=av.kind==='weather'?scheduledChapter(slot,now,rankAt):slot.ch;
      if(ch)fc.push(ch===slot.ch?slot:{...slot,ch});
      if(fc.length===(av.kind==='weather'?6:1))break;
    }
    const fcNow=fc.find(x=>x.s<=now);const fcNext=fc.find(x=>x.s>now);
    let live2=live;if(fcNow)live2=true;const routes108=rankAt(now).get(s.k);if(routes108)live2=!!routes108.length;
    const soon2=fcNow?0:fcNext?.s??soon;
    return {s,g,sh,av,raids,live:live2,soon:soon2,fc,fcNow,fcNext,hasWindow,done:g&&sh}});
  cards.sort((a,b)=>(b.live-a.live)||(a.soon-b.soon)||a.s.zh.localeCompare(b.s.zh,'zh'));
  const emptyForecast=r=>!calendar?'天气数据待加载':r.hasWindow?'未来 7 天暂无可用路线':'未来 7 天暂无合适天气';
  const dropHint=r=>gate||r.done?'':`<small class="dh">${!r.g&&!r.sh?'普通、异色都可能掉（9 成普通、1 成异色）':r.g?'下一颗掉的一定是异色':'下一颗掉的一定是普通'}</small>`;
  const card=r=>{const cls=r.done?'full'+(r.sh?' sh2':''):(r.g||r.sh)?'part':'none';
    let when='';if(r.done)when='<div class="when">已经集齐了</div>';
    else if(gate)when='<div class="when">通关后解锁</div>';
    else if(r.av.kind==='weather'){const shortCh=x=>{const t=place(x||'');const m=t.match(/^(.*?第\d+章「[^」]+」)/);return m?m[1]:t};
      if(r.fcNow)when=`<div class="when now" title="${esc(place(r.fcNow.ch))}">${esc(r.fcNow.wx)} · 到 ${esc(sd(r.fcNow.e).slice(6))}<br><small class="ch1">${esc(shortCh(r.fcNow.ch))}</small></div>`;
      else if(r.fcNext)when=`<div class="when soon" title="${esc(place(r.fcNext.ch))}">下次 ${esc(sd(r.fcNext.s))}–${esc(sd(r.fcNext.e).slice(6))}<br><small class="ch1">${esc(shortCh(r.fcNext.ch))}</small></div>`;
      else when=`<div class="when">${emptyForecast(r)}</div>`}
    else if(r.live)when='<div class="when now">现在可刷</div>';
    else if(r.av.kind==='tod'&&r.av.ranges[0])when=`<div class="when soon">${esc(r.av.ranges[0].label)}</div>`;
    else if(r.raids[0]){const w0=r.raids[0];when=w0.s<=now?`<div class="when now">团体战进行中 · 到 ${esc(sd(w0.e).slice(6))}</div>`:`<div class="when soon">下次团体战 ${esc(sd(w0.s))}<br>${cd(w0.s-now)}</div>`}
    else when='<div class="when">看详情里的来源说明</div>';
    return `<button class="stc ${cls}${r.live&&!r.done?' live':''}${MSEL===r.s.k?' sel':''}" data-st="${esc(r.s.k)}" title="${esc(r.s.zh)}"><span class="art"><img class="stn" src="${itemUrl(r.s.k)}" alt=""><img class="mgs" src="${sprUrl(r.s.mega,false)}" alt=""></span>
      <span class="mnm">${esc(r.s.megaZh)}</span><span class="snm">${esc(r.s.zh)}</span>
      <span class="dots"><span class="dp${r.g?' on':''}">普通</span><span class="dp${r.sh?' on s':''}">异色</span></span>${dropHint(r)}${gate?'':megaCardCd(r)}${when}</button>`};
  let det='';const sel=cards.find(r=>r.s.k===MSEL);
  if(sel){const r=sel,s0=r.s;
    const nightNow=(hh>=DAYRULE.night||hh<DAYRULE.morning),dayNow=!nightNow;
    // 时间：合并跨午夜的夜晚成一段
    let when;
    const weather=()=>esc(r.av.weather.map(x=>({rain:'下雨',storm:'雷暴',sun:'烈日',fog:'雾',snow:'下雪'}[x]||x)).join('、'));
    if(gate)when=esc(gate)+(r.av.kind==='weather'?'，解锁后要'+weather()+'才能刷':r.av.kind==='tod'?'，解锁后'+esc(r.av.ranges[0].label):r.av.kind==='raid'?'，解锁后参加团体战':'');
    else if(r.av.kind==='always')when='🕐 全天都可以刷';
    else if(r.av.kind==='tod'){const tags=tagsOfStone(s0);const night=tags.has('night'),day=tags.has('day');
      if(night&&!day)when=`🌙 ${nightNow?'现在是夜晚，可以刷。':''}每晚 20:00 到第二天早上 8:00`;
      else if(day&&!night)when=`☀️ ${dayNow?'现在是白天，可以刷。':''}每天早上 8:00 到晚上 20:00`;
      else when='🕐 全天都可以刷'}
    else if(r.av.kind==='weather'){
      const list=r.fc.slice(0,6);
      when=`🌦️ 要${weather()}才能刷`+(r.fcNow?`，现在就可以（到 ${esc(sd(r.fcNow.e).slice(6))}）`:'');
      if(list.length)when+=`<ol class="fc-list">${list.map(x=>`<li>${x.s<=now?'<b>现在</b> · ':''}${esc(sd(x.s))}–${esc(sd(x.e).slice(6))}　📍 ${esc(place(x.ch))} ${travelButton(place(x.ch))}${x.wx?'　'+esc(x.wx):''}</li>`).join('')}</ol><p class="sub">预报截至 ${esc(sd(calendar?.end||now))}</p>`;
      else when+='<br>'+emptyForecast(r)+'。'}
    else when='⚔️ 只靠团体战';
    if(r.raids.length){const w0=r.raids[0];when+=w0.s<=now?`<br>⚔️ 团体战进行中，到 ${esc(sd(w0.e))}`:`<br>⚔️ 下次团体战 ${esc(sd(w0.s))}`}
    // 地点
    const spots=(s0.spots||[]).map(p=>({ch:place(p.ch),p:p.f.reduce((a,f)=>a+(f.p||0),0)})).sort((a,b)=>b.p-a.p);
    const seenCh=new Set();const spotU=spots.filter(x=>!seenCh.has(x.ch)&&seenCh.add(x.ch));
    const story=(s0.src||[]).filter(x=>/必得|剧情/.test(x)).map(place);
    let where=spotU.length?spotU.slice(0,3).map(x=>`📍 ${esc(x.ch)} ${gate?'':travelButton(x.ch)}`).join('<br>'):'';
    {const raid=(D.live&&D.live.raids||[]).find(r=>r.key===s0.k);if(raid||s0.raidCh)where+=(where?'<br>':'')+`⚔️ ${esc(raidPlaceOf(s0,raid))} ${gate?'':raidButton90(s0.k)}`;}
    if(story.length)where+=(where?'<br>':'')+`📖 ${esc(story[0].replace(/：.*$/,''))}（剧情必得）`;
    if(!where)where='📍 '+(s0.src||[]).map(x=>esc(place(x))).slice(0,1).join('');
    // 多久出一颗
    const how=!gate&&megaFarmLine(s0,spotU);
    det=`<section class="card mdet" data-stone-detail="${esc(s0.k)}"><div class="dhead"><h3><img class="stn" src="${itemUrl(s0.k)}" alt=""> ${esc(s0.zh)}（${esc(s0.megaZh)}）</h3><button class="dclose" data-dclose="mega" title="收起这个详情">✕ 关闭</button></div>
      <div class="mrows">${formPanel103(s0)}<div class="mrow">${when}</div>${!gate&&routeBlock(s0)||`<div class="mrow">${where}</div>`}${how?`<details class="why" open><summary>掉落进度条</summary><div class="mrow">${how}</div></details>`:''}</div>
      <details class="why"><summary>看详情</summary><div class="plist">${(s0.src||[]).map(x=>`<div class="prow">${placeCell(x)}</div>`).join('')}</div>${(s0.srcS||[]).length?`<div class="plist"><div class="plh">✨ 异色在这里</div>${s0.srcS.map(x=>`<div class="prow">${placeCell(x)}</div>`).join('')}</div>`:''}</details></section>`}
  if(detailOnly)return det;
  return '<div class="mgrid">'+cards.map(card).join('')+'</div>'+det;
  }
  const completed=done.length?panelFold699('done441-stones','已完成 · 超级石 '+done.length+' 组',()=>
    (complete?'<p>'+progress+'</p>'+(gate?stoneGate(gate):megaQueuePanel(rankAt(now))+megaRoad7(true)+timetable84(st,now,sd,undefined,null,rankAt,calendar)):'')+
    grid699(done),'mdone done441',revealDone):'';
  if(complete)return completed;
  const inline=selected&&!selected.done&&active.length>1&&!panelOpen699('stone-grid699')?grid699([selected],true):'';
  const guide=panelFold699('stone-grid699','超级石图鉴　'+progress,()=>grid699(active),'card',active.length===1);
  if(gate)return stoneGate(gate)+inline+guide+megaQueuePanel(null)+completed;
  const ranks=rankAt(now),joint=ranks.joint?.[0],routes=ranks.combos||[];
  const together=routes.length||joint?panelFold699('stone-routes699','同图补石'+(joint?' · '+esc(joint.ch)+' 可补 '+joint.ds.length+' 种':''),
    ()=>megaRoad7()+comboCard()):panelFold699('stone-routes699','同图补石 · 路线设置',()=>megaRoad7());
  const raids=(D.live?.raids||[]).filter(r=>(!r.shiny&&!PCP.ownCnt(SNAP.mega,r.key,false))||!PCP.ownCnt(SNAP.mega,r.key,true));
  return timetable84(st,now,sd,undefined,null,rankAt,calendar)+inline+megaQueuePanel(ranks)+together+guide+
    (raids.length?panelFold699('stone-raids699','团战掉落进度 · '+raids.length+' 种',megaRaidOverview):'')+completed;
}
// Never carry a route across renders, owners, inventory or buff changes.
function ranksForView442(){
  const times=new Map();
  return at=>{
    if(!times.has(at))times.set(at,rock105(at));
    return times.get(at);
  };
}
// ---------- 刷钱/糖 ----------
function farm(){
  return '<div class="farmLinks162"><button data-t="home" data-pilot-jump105>‹ 常用功能</button><button data-t="giant">巨人洞窟车头 ›</button></div>'+PCFarm150.html(SNAP)
}
// 培育屋满级倒计时：家族糖果经验（源码 pensionTick + feedFamily/wo）
// 经验按寄养成员计算。辅助位单独加成，旧版异色 ×10，0.6.40 异色 ×5。
// 「家族外部加成」= 同家族其他寄养精灵的产出，以及盒子/队伍里未满级同族分摊后仍算进这只的那一份。
function penEtaRows(){
  const estimates=PCP.pensionEstimates(SNAP,D,currentCandy().lines);
  if(!estimates.length)return '';
  const now=Date.now(),start=SNAP.eggTick||SNAP.readAt||now;
  const eta=ms=>{
    if(ms==null)return '—';
    const end=start+ms;
    if(end<now)return '待同步';
    return `<b data-pen-end="${end}">${esc(cd(Math.max(0,end-now)))}</b><br><small class="sub">${esc(BJ(end))}</small>`;
  };
  const family=PCP.familyReport528?.(estimates,nm,eta,esc,'黄线');
  const rows=estimates.map(({mon,line,feedMs,ms,status,note})=>{
    const label=sprImg(mon.i,mon.s)+esc(nm(mon.i))+(mon.s?' ✨':'');
    const feed=mon.l>=100||status||!line?'—':mon.l>=line?'可喂糖':eta(feedMs);
    return `<tr class="pen-slot"><td>${label}<br><small>${mon.l} 级 · ${mon.r} 阶</small></td><td>${feed}${line&&mon.l<100?'<br><small>'+line+' 级</small>':''}</td><td>${status||eta(ms)}</td></tr>${note?`<tr><td colspan="3" style="white-space:normal;text-align:left"><small>${esc(note)}</small></td></tr>`:''}`;
  }).join('');
  return `<section class="card"><h3>🍬 饲育屋 · 寄养倒计时</h3>${family?.html||''}<table><tr><th>宝可梦</th><th>喂糖</th><th>100 级</th></tr>${rows}</table><p class="sub">喂糖按黄线估算，100 级按继续寄养、不额外喂糖估算。普通和 Mega 共享同族经验，满级后退出分摊。图鉴和亲本按实际形态分别判断。</p></section>`;

}

// ---------- 培育 ----------
// The shell can remain identical while a support changes rows 2–24.
let breedRevision749=0,breedView767;
let parkGuide860=false;
function breed(){const B=D.breed,x=SNAP.pen734;const now=Date.now(),wish=PCP.wish836(SNAP,now);
  const view=breedView767=PCP.pichu.eggView767(SNAP,D.wild?.key);
  const summary=PCP.pichu.eggAdvice300(SNAP,D.wild?.key,view);
  const nest=PCP.pichu.clutch767(view);
  const held=SNAP.eggs?.length||0,capacity=x?.eggs??SNAP.incubators;
  const aides=x?.aid.map(a=>`<span class="aid767">${sprImg(a.id,a.shiny,'ag-face')}<span>${a.shiny?'✨ ':''}${esc(nm(a.id))} ${a.rank} 阶${a.until>now?'<small>北京时间 '+esc(BJ(a.until))+' 可领回</small>':''}</span></span>`).join('');
  const state=x?`<div class="pen-stats767"><span>异色倍率<b>×${x.mult}</b></span><span>双蛋<b>${x.twin}%</b></span><span>新蛋孵化<b>${x.hatch} 分钟</b></span></div>
    ${SNAP.client641?`<div class="pen-aids767"><span>产蛋位</span><span class="aid767">${x.lay?sprImg(132,x.lay.shiny,'ag-face')+(x.lay.shiny?'异色百变怪 · 此位置不加成':'普通百变怪'):x.aid.some(m=>m.id===132)?'辅助位已有百变怪，可留空':'空闲 · 可放普通百变怪'}</span></div>`:''}
    <div class="pen-aids767"><span>辅助 ${x.aid.length}/${x.open}</span>${aides||'空闲'}</div>
    ${wish?`<div class="pen-aids767" data-wish836>${sprImg(385,wish.shiny,'ag-face')}基拉祈 ${wish.rank} 阶 · ${wish.ready?'今天可许愿，不占辅助位':'今天已许愿'}</div>`:''}
    ${x.returning||x.dittoMove?'<p>'+PCP.penReturn749(x)+'</p>':''}
    ${x.autoFruit?'<p>谢米每 '+x.autoFruit+' 分钟检查用果</p>':''}
    ${x.juice?'<p>果汁 '+x.juice+' 次，每次加速效果 +'+Math.round(100*x.jv)+'%</p>':''}
    <div class="pen-level767">饲育屋 Lv.${x.lv} · ${x.pts} 点 · ${x.next?'还差 '+(x.next-x.pts)+' 点开放新'+({eggs:'孵化位',support:'辅助位',slots:'寄养位'})[x.unlock]:'已满级'} · 寄养 ${SNAP.mons.filter(m=>m.w==='pension'&&!m.penSupport).length}/${x.slots} · 出生最高 Lv.${x.born}</div>`:'';
  const rules=x?(SNAP.client641?'普通百变怪用独立产蛋位，异色百变怪放辅助位才加成。产蛋、孵化、初始等级、比克提尼和蒂安希要留满 4 小时。其他辅助可随时领回，搜寻进度会清零。已产出的蛋保留当时的倍率。':'百变怪放辅助位，辅助通常需等 6 小时才能领回。')+
    '亲本放寄养位。每只寄养成员每 5 分钟给饲育屋 1 点，使用加速树果按每分钟 4 点，孵出每颗蛋加 250 点。异色寄养成员产出 5 倍家族经验。双蛋共用一个窝，分别判色和消耗靛莓果。':null;
  const eggs=(SNAP.eggs||[]).map(e=>{const left=Number(e.hatchAt)>0?Math.max(0,e.hatchAt-now):null;const start=+e.laidAt,end=+e.hatchAt;
    const bar=start>0&&end>start?meter(Math.floor(100*(now-start)/(end-start)),100,'孵化进度'):'';
    return `<tr><td>${e.id?sprImg(e.id,e.shiny,'ag-face'):''}${+e.id===17201?'刺刺耳皮丘':esc(nm(e.id||'?'))}${e.shiny?' ✨':''}${e.two?' · 双蛋':''}${e.sd?' · 产蛋时 ×'+e.sd:''}${+e.id===490?'<br><small class="sub">任务蛋固定颜色 · 无需异色树果</small>':''}</td><td><span data-egg-start="${start||0}" data-egg-end="${end||0}">${left==null?'—':left<=0?'可以领了':cd(left)}</span>${bar}</td></tr>`}).join('')||'<tr><td colspan=2>暂无孵化中的蛋</td></tr>';
  return PCP.penFun860.entry(SNAP)+`<section class="card pen-now767"><div class="pen-overview767">${nest||'<div class="pen-wait767">'+esc(summary)+'</div>'}<div class="pen-info767">${state}</div></div>
  <h3>现在的蛋 <small>已占 ${held}/${capacity||'—'} 槽</small></h3>
  <table class="pen-times767${held?'':' empty86'}"><tr><th>蛋</th><th>剩余时间</th></tr>${eggs}</table><details><summary>培育规则与说明</summary><p class="sub">${esc(rules||String(B.note||'').split('不能下蛋')[0].replace(/^游戏源码：/,'按游戏里的规则：')+'花岩怪与洛托姆需完成对应事件后再检查产蛋资格。')}</p>
  <p>基础孵化 <b>${x?270:B.hatchMin} 分钟</b>。每 <b>${B.eggMin||240} 分钟</b>产 1 窝（与孵蛋器数量无关）；槽满时暂停下蛋。树果加速：${B.berries.map(x=>`<span class="mchip">${esc(x.zh)} <b>−${x.min}分</b></span>`).join('')}已开寄养位 ${SNAP.penSlots107??"待同步"} / ${B.slots}，孵化位 ${SNAP.incubators??"待同步"} / ${B.incubators}。</p>
  <p>异色蛋：基础 1/${Math.round(1/B.shiny)}；选中的产蛋亲本为异色 → 1/${Math.round(1/B.shinyParent)}；喂${B.belue}再×${B.belueMult}（每枚消耗一次，可预存 ${B.belueMax} 次）。</p>
  
  <p class="note">暂无可靠的交易价格，优先孵能补齐图鉴的蛋。</p></details></section>`+
  `<details open class="card" data-fold="breed-predictions"><summary>孵蛋预测 · ${esc(summary)}</summary><div data-breed-lazy="eggs" data-rev="${breedRevision749}"></div></details><details class="card" data-fold="breed-eta"><summary>寄养倒计时 · 喂糖 / 100 级</summary><div data-breed-lazy="eta" data-rev="${breedRevision749}"></div></details>`+familyBook()}
// Build the original details only on demand; on save repaint, open folds are restored.
function fillBreedCompact(main){
  if(TAB!=='breed')return;
  for(const body of main.querySelectorAll('details[open] > [data-breed-lazy]')){
    if(body.dataset.filled)continue;
    body.dataset.filled='1';
    body.innerHTML=body.dataset.breedLazy==='eggs'?PCP.pichu.eggTable166(SNAP,D.wild?.key,false,false,undefined,breedView767):penEtaRows()||'暂无寄养宝可梦';
    rtify(body);updateUgCountdown();
  }
}
pcpAppBus588.on(document,'toggle',e=>{if(e.target.open&&e.target.querySelector?.(':scope > [data-breed-lazy]'))fillBreedCompact($('#main'))},true);
// ---------- 图鉴 ----------
let DEXF=localStorage.getItem('pcp-dexf')||'normal';
function evoHow(rule){if(!rule)return '';const parts=[];
  if(rule.item){const zh=(D.evo&&D.evo.items&&D.evo.items[rule.item])||rule.item;parts.push(`用「${zh}」`)}
  if(rule.party)parts.push(`队伍里带着${nm(rule.party)}`);
  if(rule.weather)parts.push(`在${(rule.weather||[]).map(x=>({rain:'下雨',storm:'雷暴',fog:'有雾',snow:'下雪',sun:'大晴天'}[x]||x)).join('或')}的天气里`);
  if(rule.level&&rule.level>1)parts.push(`升到 ${rule.level} 级`);
  return parts.length?parts.join('、')+'进化':'进化'}
function bestWild(id){const lc=(D.dex.loc&&D.dex.loc[id])||[];if(!lc.length)return null;return lc.slice().sort((a,b)=>b[1]-a[1])[0]}
const ROAM={243:'雷雨',244:'大晴天',245:'下雨',380:'微风',381:'微风',641:'烈风',642:'雷雨'};
const ROAM_RG={243:'城都',244:'城都',245:'城都',380:'丰缘',381:'丰缘',481:'神奥',641:'合众',642:'合众'};
function specialSource(id){const mega=(D.mega.stones||[]).find(s=>+s.mega===+id);
  if(mega){const base=mega.base;return `超级进化来的：给 ${nm(base)} 用「${mega.zh}」超级进化就有了。${bestWild(base)?nm(base)+'在 '+place(bestWild(base)[0])+' 能抓。':''}`}
  if(ROAM[id])return `${ROAM_RG[id]}野外游走 · 只在${ROAM[id]}天气出现`;
  const G=D.guides;
  if(G.legends&&G.legends[id]){const lp=D.legplaces&&(D.legplaces[id]||D.legplaces[String(id)]);if(lp&&(lp.chapter||lp.place)){const ch=lp.chapter||lp.place;const z=lp.zoneZh||'';return '传说区域：'+ch+(z&&!String(ch).includes(z)?' '+z:'');}return '传说首领：在传说区域挑战它，打赢后有机会抓到（精英难度另算）。'}
  if(FOSSIL_IDS.includes(+id))return '地下通道挖到化石，复活出来就有。';
  if(MEGA_RAID_L.includes(+id))return '通关卡洛斯后，等周二开放对应的传说超级团体战。捕获阶段每胜一球，'+megaOdds640(id,!!SNAP?.elite?.[id]?.mcCaught)+'。';
  if(SNAP?.program8?.bosses&&PCP.dailyTarget727(SNAP)===+id)return '今日闪光团体战抽到了它，获胜后可尝试捕获。';
  return ''}
function rotomDex(now=Date.now()){
  const stamp=time=>new Date(time+8*3600000).toISOString().slice(5,16).replace('T',' ');
  const period=({start,end})=>{const from=stamp(start),to=stamp(end);return `${from}–${from.slice(0,5)===to.slice(0,5)?to.slice(6):to}`};
  const shiny=new Set((SNAP.dexShiny||[]).map(Number)),caught=new Set((SNAP.dexCaught||[]).map(Number));
  const done=[],need=[];
  const types={Electric:'电',Ghost:'幽灵',Fire:'火',Water:'水',Ice:'冰',Flying:'飞行',Grass:'草'};
  for(const rule of PCP.rotomRoutes){
    const attrs=(D.species.sp[rule.id]?.t||[]).map(t=>types[t]||t).join(' / ');
    const title=`${typeof sprImg==='function'?sprImg(rule.id,shiny.has(rule.id),'ag-face'):''}<b>${esc(wildName(rule.id))}</b> <small>${esc(attrs)}</small>`;
    if(shiny.has(rule.id)){done.push(`<div class="rotom-slot">${title} <small>✓ 异色已登记</small></div>`);continue;}
    const {current,upcoming}=PCP.rotomSchedule(rule,now,SNAP.roam,SNAP);
    const story=D.story.chapters[rule.chapter];
    const chapter=story?`${story.regZh}第${story.chNo}章`:'神奥';
    const state=SNAP.story?.unlocked<rule.chapter?'章节未解锁':SNAP.wildGifts?.[rule.key]?'事件已解锁':'需完成对应事件';
    need.push({rule,title,chapter,current,upcoming,state,registered:caught.has(rule.id)});
  }
  need.sort((a,b)=>(a.current?now:a.upcoming[0]?.start??Infinity)-(b.current?now:b.upcoming[0]?.start??Infinity)||a.rule.id-b.rule.id);
  const row=({rule,title,chapter,current,upcoming,state,registered})=>`<div class="rotom-slot" data-rotom-id="${rule.id}"><div>${title} <small>${registered?'缺异色':'未登记'}</small></div>
    <div><strong>${current?'天气符合 · 至 '+stamp(current.end):upcoming.length?'下期 '+period(upcoming[0]):'未来90天暂无时段'}</strong></div>
    <small>${esc(chapter)} · ${esc(rule.place)} · ${esc(rule.hint)} · ${esc(state)}</small>
    ${upcoming.length>(current?0:1)?`<details><summary>之后的时段</summary>${upcoming.slice(current?0:1).map(x=>`<div>${period(x)}</div>`).join('')}</details>`:''}</div>`;
  const next=need.filter(x=>x.upcoming.length).sort((a,b)=>a.upcoming[0].start-b.upcoming[0].start);
  const nextRows=next.filter(x=>x.upcoming[0].start===next[0]?.upcoming[0].start);
  const active=need.filter(x=>x.current);
  const total=PCP.rotomRoutes.length;
  if(total&&done.length===total)return `<details class="card done441" id="rotom-times" data-fold="done441-rotom"><summary>已完成 · 洛托姆异色 ${total}/${total}</summary><p>${total===6?'六':total}种异色形态均已登记。</p>${done.join('')}${rotomRules()}</details>`;
  const hit=active.find(x=>x.state==='事件已解锁');
  const hint=hit?esc(wildName(hit.rule.id))+' · 至 '+stamp(hit.current.end).slice(6):'洛托姆天气';
  return `<details class="card dex-tool699" id="rotom-times" data-fold="rotom699" data-order="洛托姆天气预报"${hit?' data-now699':''}><summary>${hint}</summary><h3>洛托姆天气预报 · ${done.length}/${total} 异色</h3>
    ${active.length?`<p><b>当前符合天气：</b>${active.map(x=>esc(wildName(x.rule.id))).join('、')}</p>`:''}
    ${nextRows.length?`<p><b>下一期：</b>${nextRows.map(x=>esc(wildName(x.rule.id))).join('、')} · ${stamp(nextRows[0].upcoming[0].start)}</p>`:''}
    ${need.length?`<div><b>未收集 · ${need.length}</b>${need.map(row).join('')}</div>`:'<p>等待同步</p>'}
    ${done.length?`<details data-fold="rotom-done"><summary>已收集 · ${done.length}</summary>${done.join('')}</details>`:''}
    ${rotomRules()}</details>`;
  function rotomRules(){return '<details data-fold="rotom-rules"><summary>天气与出场规则（北京时间）</summary><p class="sub">按当前规则、设备昼夜及已知游走天气预测；临时天气可能改变。电器形态需先抓普通洛托姆并完成对应事件。完成森之洋馆任务后，卡洛斯第9章「超能徽章」荒废酒店也可全天遇见普通洛托姆。异色步数到狙击页查询。</p></details>'}
}
function howToGet(id,hasChan=false,shiny=false,showHunt=!hasChan){const sp=D.species.sp[id]||{};
  const gems=(D.mega?.stones||[]).filter(stone=>stone.base===+id||stone.mega===+id).map(stone=>`<img class="stn xs" loading="lazy" src="${itemUrl(stone.k)}" alt="${esc(stone.zh)}" title="${esc(stone.zh)}">`).join('');
  const head=`${sprImg(id,shiny)}<span class="dex-n">${esc(sp.n||('#'+id))}${gems}${showHunt&&PCP.huntIds.includes(+id)?huntLink(+id):''}</span>`;
  const stone=megaOf(id);
  if(stone&&+stone.mega===+id)return `${head}<span class="dex-how">${esc(nm(stone.base))} · ${esc(stone.zh)} · <button class="chip" data-st-jump="${esc(stone.k)}">查看超级石时段</button></span>`;
  if(+id===479)return `${head}<span class="dex-how">神奥第2章「森林徽章」森之洋馆 · 夜间　<a href="#rotom-times">查看六种形态的出场时间</a></span>`;
  const loc=bestWild(id);
  if(loc){const cond=(loc[2]||[]).map(x=>({day:'白天',night:'夜晚',rain:'下雨',storm:'雷暴',morning:'早上'}[x]||x));
    const name=place(loc[0]),when=cond.length?' · '+cond.map(esc).join('/'):'';
    return `${head}<span class="dex-how wild699"><span>${hasChan?'':'野外 · '}${esc(name)}${when} · <span>约 ${(loc[1]*100).toFixed(1)}%</span></span>${travelButton(name)}</span>`}
  const prev=(D.evo&&D.evo.from&&D.evo.from[id])||[];
  if(prev.length){const p=prev[0];const fromId=p.from;let fromLoc=bestWild(fromId);let chain='';
    if(!fromLoc){const pp=(D.evo.from[fromId]||[])[0];if(pp){const l2=bestWild(pp.from);chain=`${nm(fromId)} 是由 ${nm(pp.from)} ${evoHow(pp)}来的。`;if(l2)chain+=`${nm(pp.from)} 在 ${place(l2[0])} 能抓。`}}
    return `${head}<span class="dex-how">${hasChan?'':'🔁 进化来的：'}${esc(nm(fromId))} ${esc(evoHow(p))}进化。${fromLoc?esc(nm(fromId))+' 在 '+esc(place(fromLoc[0]))+' 能抓。'+travelButton(place(fromLoc[0])):esc(chain)}</span>`}
  const s2=specialSource(id);if(s2)return `${head}<span class="dex-how">${esc(s2)}</span>`;
  const fb=(D.species.forms||[]).find(p=>+p[0]===+id);
  if(fb){const lc=bestWild(fb[1]);if(lc)return `${head}<span class="dex-how">🌿 它的原本形态在 ${esc(place(lc[0]))} 能遇到。</span>`}
  if(sp.L)return `${head}<span class="dex-how">传说或幻之宝可梦：来源是团体战、剧情或活动，具体地点还没查到。</span>`;
  return `${head}<span class="dex-how">还没查到来源。</span>`}
function specialIndex(){
  if(!D.special)return '';
  return `<details class="card" data-fold="special-index"><summary>🍯 特殊获取与刷新 · ${PCDecisions.speciesSources(D.special).size} 种与形态</summary>
    <p class="sub">按名称、编号、地点或天气查。新增和移除只针对该地点的基础出怪表，多个条件可能同时生效。游走、化石、群体和现象有各自的规则。</p>
    <input type="search" aria-label="搜索特殊获取" id="special-find" placeholder="如 结草儿、雷暴、209" style="width:100%">
    <select id="special-kind" aria-label="选择刷新机制" style="max-width:100%">${['全部','首次事件','狙击路线',...Object.keys(D.special)].map(k=>'<option>'+esc(k)+'</option>').join('')}</select>
    <label><input type="checkbox" id="special-missing">只看缺少的异色</label><div id="special-results"></div></details>`;
}
function showSpecial(limit=12){
  const out=document.getElementById('special-results');
  if(!out)return;
  const query=document.getElementById('special-find').value.trim(),kind=document.getElementById('special-kind').value;
  const have=new Set(document.getElementById('special-missing').checked?SNAP.dexShiny:[]);
  let n=0,html='';
  for(const [id,list] of PCDecisions.speciesSources(D.special)){
    if(have.has(id))continue;
    const name=PCP.huntNames.get(id)||nm(id),match=!query||String(id)===query||name.includes(query)||nm(id).includes(query);
    const found=list.filter(x=>(kind==='全部'||x.kind===kind)&&(match||x.kind.includes(query)||x.where.includes(query)));
    if(!found.length||++n>limit)continue;
    const title=sprImg(id,true,'ag-face')+esc(name)+' #'+id;
    const head=PCP.huntIds.includes(id)?'<button type="button" class="chip" data-special-jump="'+id+'">'+title+' ›</button>':title;
    html+='<article>'+head+found.map(({kind,where,ch,event,row})=>{
      const ref=event?'首次事件规则 · '+(SNAP.wildGifts?.[event.key]?'已完成':!SNAP.wildGifts?'进度待同步':PCP.eventOpen104(event,SNAP,Date.now())?'时段天气符合，仍需核对前置':'等时段或天气'):(kind==='狙击路线'?'狙击路线表':'特殊表 · '+kind)+'第 '+row+' 条';
      return '<p><b>'+esc(kind)+'</b> · '+esc(where)+' '+(ch!=null?travelButton(ch):'')+'<br><small>'+esc(ref)+'</small></p>';
    }).join('')+'</article>';
  }
  out.innerHTML='<small>匹配 '+n+' 种与形态 · 依据随包规则表，未确认概率留空。带 › 可狙击</small>'+html+(n>limit?'<button class="chip" data-more-special="'+(limit+12)+'">再看 12 条</button>':'');
}
pcpAppBus588.on(document,'toggle',e=>{if(e.target.open&&e.target.dataset?.fold==='special-index')showSpecial()},true);
pcpAppBus588.on(document,'input',e=>{if(['special-find','special-kind','special-missing'].includes(e.target.id))showSpecial()});
pcpAppBus588.on(document,'click',e=>{if(e.target.dataset?.moreSpecial)showSpecial(+e.target.dataset.moreSpecial)});
function rareGuide(){
  const special=PCP.huntIds.filter(id=>id!==235&&!SNAP.dexShiny?.includes(id)).map(id=>{
    const routes=PCP.huntRoutes.find(x=>x.id===id&&x.spot!=null)?[id===349?'丰缘轮换或神奥天冠山':'甜甜蜜 · 点开查看轮换地点']:PCP.huntRoutes.filter(x=>x.id===id).map(x=>[D.wild?.ch?.find(c=>c.i===x.chapter)?.label,x.place,x.hint].filter(Boolean).join(' · '));
    return `<p>${sprImg(id,true,"ag-face")}<b>${esc(wildName(id))}</b> · 缺异色<br>${esc(routes.join(' / '))} ${huntLink(id)}</p>`;
  });
  const rare=[...ensureWildRareIndex()].filter(([id,x])=>x.best&&!SNAP.dexShiny?.includes(id))
    .sort((a,b)=>b[1].score-a[1].score).map(([id,x])=>`<p><b>${esc(wildName(id))}</b> · 指数 ${x.score} · 捕获 ${x.capture}/255<br>${esc(x.best.chapter)} · ${esc(x.best.route)} · 最高 ${(x.best.chance*100).toFixed(2)}%</p>`);
  return `<details class="card pcp-notes" data-fold="rare-guide"><summary>稀有图鉴 · ${special.length} 个特殊目标</summary>${special.join('')}${`<p>${sprImg(17201,false,'ag-face')}<b>${esc(PCP.pichu.spikyStatus527(SNAP))}</b> · ${esc(PCP.pichu.plan(SNAP,D.wild?.key).headline)}</p><button class="chip" data-t="breed">查看培育屋</button>`}
    <details data-fold="rare-list"><summary>低概率池中缺的异色 · ${rare.length}</summary>按最稀有遭遇评分，地点列基础池概率最高的路线。${rare.join('')}</details>
    <button class="chip" data-t="wild">查看闪光狙击</button></details>`;
}
let dexRegion='',dexPriority=false,dexPage=0,dexQuery='',dexDone=false;
// 形态索引未列出妖精阿尔宙斯。按完整物种表建立一次索引，换表时重建。
const {forms441,collectionChecklist}=((document)=>{
let formIndex441;
function forms441(){
  const sp=D.species.sp;
  if(formIndex441?.sp===sp)return formIndex441;
  const ids=[],plates=[];
  for(const key in sp){
    const id=+key,base=+sp[key].b;
    if(!base||base===id)continue;
    ids.push(id);
    if(base===493)plates.push([id,sp[key].t?.[0]?.toLowerCase()]);
  }
  return formIndex441={sp,ids,plates};
}
// 石板池余量扣除了在途奖励。图鉴只认已领的石板及已经持有的对应形态。
function plateProgress441(exact){
  const plates=SNAP.under?.plates;
  if(!Array.isArray(plates))return null;
  const owned=new Set(plates),types=new Set();
  for(const [id,type] of forms441().plates){
    if(!type)return null;
    types.add(type);
    if(exact.held.has(+id)||!SNAP.client640&&exact.spark.has(+id))owned.add(type);
  }
  let count=0;
  for(const type of types)if(owned.has(type))count++;
  if(!types.size||[...owned].some(t=>!types.has(t)))return null;
  return {count,total:types.size};
}
function collectionChecklist(){
  const {all,counts,exact,sets,goals}=collection(SNAP);
  const stones=D.mega?.stones||[];
  const modes=[['normal','图鉴登记'],['shiny','异色登记'],['held','普通持有'],['spark','异色持有'],['both','两色都有']];
  const missing=SNAP.mega?.g&&SNAP.mega?.s?stoneCounts163(stones).missing:[];
  const got=stones.length-missing.length;
  const need=Array.isArray(SNAP.mons)&&counts.spark<all.length&&all.find(row=>!sets.spark.has(row.id)&&PCP.huntIds.includes(row.id));
  const pending=[],done=[];
  function tile(label,attrs,count,total,unit,known){
    const ok=known&&total>0&&count===total;
    const status=known&&total?`<b>${count} / ${total}</b>${meter(count,total,label)}${ok?'已集齐':'缺 '+(total-count)+' '+unit+' ›'}`:'<b>待同步</b>';
    (ok?done:pending).push(`<button ${attrs}>${label}${status}</button>`);
  }
  for(const [k,label] of modes)tile(label,`data-t="dex" data-collection="${k}" aria-pressed="${DEXF===k&&!dexPriority}"`,counts[k],all.length,'种',
    Array.isArray(k==='normal'?SNAP.dexCaught:k==='shiny'?SNAP.dexShiny:SNAP.mons));
  tile('双色超级石','data-t="mega"',got,stones.length,'组',SNAP.mega?.g&&SNAP.mega?.s);
  const plates=plateProgress441(exact);
  tile('石板','data-t="ug"',plates?.count,plates?.total,'块',!!plates);
  const pichu=exact.held.has(17201)||exact.spark.has(17201)||SNAP.dexCaught?.includes(17201)||SNAP.dexShiny?.includes(17201);
  const pichuStatus=pichu?'已登记':SNAP.eggs?.some(e=>+e.id===17201)?'待孵化':Array.isArray(SNAP.dexCaught)?'去培育屋 ›':'待同步';
  (pichu?done:pending).push(`<button data-t="breed">${sprImg(17201,false,'sm')} 刺刺耳皮丘<b>${pichuStatus}</b></button>`);
  const events=PCP.firstEvents||[],cleared=[],open=[];
  for(const rule of events)(SNAP.wildGifts?.[rule.key]===true?cleared:open).push(rule);
  const eventRows=rows=>rows.map(r=>!PCP.huntIds.includes(r.id)?esc(wildName(r.id)):`<button class="chip" data-special-jump="${r.id}">${esc(wildName(r.id))} ›</button>`).join('');
  if(cleared.length)done.push(`<div class="events441">首次事件 · ${cleared.length}<br>${eventRows(cleared)}</div>`);
  const solved=[],locked=[];
  for(const [id,flag] of Object.entries(SNAP.story?.doors445||{}))(flag===true?solved:locked).push(+id);
  if(solved.length)done.push(`<div class="events441">石门解谜 · ${solved.length}<br>${solved.map(id=>esc(nm(id))).join('、')}</div>`);
  const doors=locked.length?`<details data-fold="doors445"><summary>石门解谜 · 还差 ${locked.length} 项</summary>${locked.map(doorRow445).join('')}</details>`:
    solved.length?'':'<p class="sub">石门解谜 · 待同步</p>';
  const grid=rows=>rows.length?'<div class="check-grid">'+rows.join('')+'</div>':'';
  let goal;
  for(const x of goals)if(!exact.spark.has(x.id)&&(!goal||x.zone.split('、').length>goal.zone.split('、').length))goal=x;
  return `<details class="card check-home dex-tool699" data-fold="dex-check699" data-order="收集清单"><summary>收集进度</summary>
  ${pending.length?'<div data-fold="collection86">'+grid(pending)+'</div>':''}
  ${goal?'<p class="sub">地下队还缺异色'+esc(nm(goal.id))+' · '+esc(goal.zone)+'</p>':''}
  ${open.length?`<details data-fold="first441"><summary>首次事件 · ${SNAP.wildGifts?'还差 '+open.length+' 项':'待同步'}</summary>${eventRows(open)}</details>`:''}
  ${doors}
  ${completed441('dex',done.length+' 项',grid(done))}
  <p class="sub">按全国编号统计。登记过的宝可梦即使已交换，也会保留图鉴记录。</p>
  ${need?`<button class="chip" data-special-jump="${need.id}">${sprImg(need.id,true,'sm')} 狙击缺少的异色 · ${esc(nm(need.id))} ›</button>`:''}
  <button class="chip" data-t="breed">🥚 查能孵出的异色</button>
  ${missing.length?`<details data-fold="stone-list"><summary>缺少的超级石 · ${missing.length} 组</summary>${missing.map(([st,gap])=>`<button class="chip" data-st-jump="${esc(st.k)}">${esc(st.zh)} · ${gap} ›</button>`).join('')}</details>`:''}</details>`;
}
const doorHints445={
  377:'沙漠遗迹，展示一只格斗系宝可梦。',
  378:'小岛横穴，点「等待」。',
  379:'古代墓穴，展示一只飞行系宝可梦。',
  486:'雪峰神殿，带上雷吉洛克、雷吉艾斯和雷吉斯奇鲁，展示其中一只。',
  645:'丰饶之祠，带上龙卷云和雷电云，展示其中一只。',
  647:'雪花湿地，带上勾帕路翁、代拉基翁和毕力吉翁，展示其中一只。'
};
function doorRow445(id){
  return `<div data-door="${id}"><span class="mini">${sprImg(id,false,'ag-face')}<span><b>${esc(nm(id))}</b> · ${doorHints445[id]||'请核对游戏内的解谜条件。'}</span></span></div>`;
}
document.addEventListener('click',e=>{
  const b=e.target.closest?.('[data-form-how]');
  if(!b)return;
  const out=b.closest('details').querySelector('.form-help');
  const id=+b.dataset.formHow,base=+D.species.sp[id]?.b;
  const hint=base===676?'先捕获多丽米亚，再调整口味变换造型。':base===666?'彩粉蝶花纹与区域有关。打开异色页，选择多形态。':'';
  out.innerHTML=`<div class="dex-row">${howToGet(id)}</div>${hint}${base?'<div class="dex-row">'+howToGet(base)+'</div>':''}`;
  out.scrollIntoView({block:'nearest'});
});
return {forms441,collectionChecklist};
})(pcpAppBus588.document);
function dexForms(exact){
  const index=exact?forms441():{ids:Object.keys(D.species.sp).map(Number).filter(i=>D.species.sp[i].b&&+D.species.sp[i].b!==i)};
  const {ids}=index,table=D.obtainable,raids=typeof PCP!=='undefined'?PCP.megaIds417:null;
  // The stone catalogue omits direct raid catches and the last Arceus plate.
  if(!index.available||index.base!==table?.ids||index.megas!==table?.megas||index.raids!==raids||
     index.baseN!==table?.ids?.length||index.megaN!==table?.megas?.length){
    const available=new Set([...(table?.ids||[]),...(table?.megas||[])].map(Number));
    if(available.size){
      for(const [id] of index.plates||[])available.add(id);
      for(const id of raids||[])available.add(id);
    }
    Object.assign(index,{available,base:table?.ids,megas:table?.megas,raids,baseN:table?.ids?.length,megaN:table?.megas?.length});
  }
  const {available}=index;
  const normal=exact?.held||new Set(),shiny=exact?.spark||new Set();
  if(!exact)for(const m of SNAP.mons||[])(m.s?shiny:normal).add(+m.i);
  const types=[['两色都缺',0],['缺异色',1],['缺普通',2],['两色齐全',3]];
  const groups=types.map(()=>[]),unavailable=[];
  const singles=[];let missingSingle=false;
  for(const id of ids){
    const state=Number(normal.has(id))+2*Number(shiny.has(id));
    if(!state&&available.size&&!available.has(id))unavailable.push(id);
    else if(id===90125||id===90225){
      const miss=!normal.has(id);
      if(miss)missingSingle=true;
      singles.push(`<p>${esc(nm(id))} · 仅普通色 · ${miss?'未持有':'已持有'}</p>`);
    }
    else groups[state].push(id);
  }
  const single=singles.join('');
  const list=(label,items)=>items.length?`<details><summary>${label} · ${items.length}</summary><p>${items.map(i=>items===unavailable||items===groups[3]?esc(nm(i)):`<button type="button" class="chip" data-form-how="${i}">${esc(nm(i))} ›</button>`).join(' ')}</p><div class="form-help"></div></details>`:'';
  const total=ids.length-unavailable.length-singles.length;
  const complete=groups[3].length>0&&groups[3].length===total&&!missingSingle&&available.size>0;
  return `<details class="card${complete?' done441':''}" data-fold="${complete?'done441-forms':'form-dex'}"><summary>${complete?'已完成 · ':''}特殊形态 · 两色齐全 ${groups[3].length} / ${total}</summary>
    ${types.map(([t,k])=>list(t,groups[k])).join('')}${single}${list('未列入可得清单',unavailable)}
    <button class="chip" data-t="wild">查看闪光狙击 ›</button></details>`;
}
function dex(){
  const data=collection(SNAP),{exact}=data;
  // National totals can stay unchanged when one particular form is lost.
  const lazy=typeof document!=='undefined'&&document.querySelector('[data-collection-lazy][data-ready]');
  if(lazy&&lazy._forms445){
    const old=lazy._forms445,index=forms441();
    if(old.index!==index||old.table!==D.obtainable||old.exact!==exact&&index.ids.some(id=>
      old.exact.held.has(id)!==exact.held.has(id)||old.exact.spark.has(id)!==exact.spark.has(id))){
      delete lazy.dataset.ready;
      if(lazy.parentElement.open)MAINHTML=null;
    }else old.exact=exact;
  }
  if(!Object.hasOwn(data.sets,DEXF))DEXF='normal';
  const weather=rotomDex();
  const parts=section600('dex',[data,dexExtras638(SNAP),DEXF,dexQuery,dexRegion,dexPriority,dexDone,dexPage,weather,window.PCP_UI570?.dexChannelHtml],
    ()=>{
      const urgent=weather.includes('data-now699');
      const tools=collectionChecklist()+(urgent?'':weather)+
        '<details class="card dex-tool699" data-order="更多收集工具" data-fold="collection-advanced"><summary>形态与来源</summary><div data-collection-lazy></div></details>';
      return {list:dexList600(data,tools,urgent?weather:''),page:dexPage};
    });
  dexPage=parts.page;
  return parts.list;
}
function dexList600({sets,counts,all,exact,goals},tools,weather){
  const rows=[];
  const needle=dexQuery.trim().replace(/^#/,'');
  const sHelper679=needle&&window.PCP?.searchHelper679?PCP.searchHelper679(D,!!SNAP?.client640):null;
  const moveHits679=sHelper679?new Map():null;
  const specific=dexPriority&&!!exact[DEXF],stock=specific?exact:sets;
  const routes={inlineWild:true,roam:targets219};
  const visible=!needle&&!dexRegion&&!dexPriority?all:(specific?goals:all).filter(x=>{
    if(dexRegion&&x.key!==dexRegion)return false;
    if(dexPriority&&!x.zone)return false;
    if(!needle)return true;
    if(String(x.id)===needle||nm(x.id).includes(needle))return true;
    const mh=sHelper679?.matchMon(x.id,needle);
    if(mh?.ok){if(mh.hint)moveHits679.set(x.id,mh.hint);return true}
    return false;
  });
  const doneCount=visible===all&&counts?counts[DEXF]:visible.reduce((n,x)=>n+Number(stock[DEXF].has(x.id)),0);
  const missing=!dexDone&&doneCount===visible.length?[]:visible.filter(x=>stock[DEXF].has(x.id)===dexDone).sort((a,b)=>Number(!!b.zone)-Number(!!a.zone)||a.id-b.id);
  const pages=Math.max(1,Math.ceil(missing.length/36));
  dexPage=Math.min(pages-1,Math.max(0,dexPage));
  for(const {id,region,zone} of missing.slice(dexPage*36,dexPage*36+36)){
    const gap=DEXF==='both'&&!dexDone?(stock.held.has(id)?'缺异色':stock.spark.has(id)?'缺普通':'两色都缺'):'';
    const mhTag=moveHits679?.get(id)||'';
    const channelMode=DEXF==='both'&&stock.spark.has(id)?'held':DEXF;
    const chan570=!dexDone&&window.PCP_UI570?.dexChannelHtml?window.PCP_UI570.dexChannelHtml(id,D,SNAP,channelMode,routes):'';
    const shiny=DEXF==='shiny'||DEXF==='spark'||DEXF==='both'&&gap==='缺异色';
    const summary=[mhTag,region,zone?'地下'+zone:'',gap].filter(Boolean).map(esc).join(' · ');
    rows.push(`<div class="dex-row">${dexDone?sprImg(id,shiny)+`<span class="dex-n">${esc(nm(id))}</span><span class="dex-how">✓ 已完成</span>`:howToGet(id,!!chan570,shiny,!chan570&&shiny)+chan570}<span class="dex-rg">${summary}</span></div>`);
  }
  const opts=(obj,key)=>Object.entries(obj).map(([k,label])=>`<option value="${k}"${key===k?' selected':''}>${esc(label)}</option>`).join('');
  const pager=short=>pages>1?`<div class="pcp-pager"><button class="chip" data-dex-step="-1" aria-label="上一页" ${!dexPage?'disabled':''}>${short?'‹':'上一页'}</button> ${dexPage+1} / ${pages} <button class="chip" data-dex-step="1" aria-label="下一页" ${dexPage+1>=pages?'disabled':''}>${short?'›':'下一页'}</button></div>`:'';
  // Keep all 36 entries searchable and keyboard-accessible. Let the browser
  // skip entire offscreen batches, not 36 independent layout containers.
  const batches=[];
  for(let i=0;i<rows.length;i+=12){
    const part=rows.slice(i,i+12);
    batches.push(part.length===12?'<div class="dex-batch638">'+part.join('')+'</div>':part.join(''));
  }
  const full=!dexDone&&!dexPriority&&!dexRegion&&!needle&&visible.length>0&&doneCount===visible.length;
  const live=!!exact[DEXF];
  const type=live?'持有':'登记',miss=live?'缺少':'未登记',have=live?'持有':'已登记';
  const target=live?({held:'普通',spark:'异色',both:'两色'})[DEXF]:DEXF==='shiny'?'异色':'图鉴';
  const tabs=[['normal','图鉴登记'],['shiny','异色登记'],[live?DEXF:'both','活体持有']];
  const tabsHtml=tabs.map(([k,label])=>`<button type="button" aria-pressed="${DEXF===k}" data-dex-mode="${k}">${label}</button>`).join('');
  const region=D.species.regions[dexRegion]?.zh;
  const extra=[region,dexPriority?'地下队':''].filter(Boolean).join(' · ');
  const filters=`<details class="dex-filter699" data-fold="dex-filter699"><summary>${esc(extra||'筛选与工具')}</summary>
    <div class="pcp-filters"><select id="dex-region" aria-label="地区">${opts({'':'全部地区',...Object.fromEntries(Object.entries(D.species.regions).map(([k,v])=>[k,v.zh]))},dexRegion)}</select>
    ${all.some(x=>x.zone)?`<button class="chip ${dexPriority?'on':''}" aria-pressed="${dexPriority}" id="dex-priority">只看地下主力和替补</button>`:''}</div>
    <small>${live?'仅统计当前持有，选两色时普通和异色各需一只。':'交换出去也保留登记。'}${specific?'按终极队所需形态核对持有。':'按全国编号合并形态。'}${DEXF==='shiny'?'每个地区每满 10% 加 2%，仅计非传说、非幻、非交换任务的种类。基础异色率 1/2048，该地区图鉴全齐后 ×2。':''}</small>
    <div class="dex-tools699">${tools}</div></details>`;
  const start=full?`<details class="done441" data-fold="done441-gaps"><summary>已完成 · ${target}${type} ${doneCount} 种</summary>`:'';
  return `<section class="card" id="dex-gaps" data-order="图鉴收集">
    <div class="dex-modes699" role="group" aria-label="收集目标">${tabsHtml}</div>
    <div class="dex-query699">
    ${live?`<select id="dexf" aria-label="持有颜色">${opts({held:'普通',spark:'异色',both:'两色'},DEXF)}</select>`:''}
    <input type="search" id="dex-find" placeholder="名称、编号或招式名" aria-label="搜索收集种类" maxlength="40">
    ${filters}</div>
    ${weather}
    ${start}<div class="dex-status699">
    <button class="chip ${!dexDone?'on':''}" data-dex-done="0" aria-pressed="${!dexDone}">${miss} · ${visible.length-doneCount}</button>
    <button class="chip ${dexDone?'on':''}" data-dex-done="1" aria-pressed="${dexDone}">${have} · ${doneCount}</button>
    ${pager(true)}</div>
    <div class="dex-list">${batches.join('')||(full?'':'<p>没有匹配的种类，试试切换到「'+(dexDone?miss:have)+'」或更改筛选。</p>')}</div>
    ${pager(false)}${full?'</details>':''}</section>`;
}
pcpAppBus588.on(document,'click',e=>{
  const btn=e.target.closest('[data-dex-mode]');
  if(btn&&btn.dataset.dexMode!==DEXF){
    DEXF=btn.dataset.dexMode;dexPage=0;dexDone=false;
    localStorage.setItem('pcp-dexf',DEXF);render();
  }
  if(e.target.closest('a[href="#rotom-times"]')){
    const node=$('#rotom-times');
    if(node){
      const tools=node.parentElement.closest('details');
      if(tools)tools.open=true;
      node.open=true;
    }
  }
});
function fillCollectionAdvanced(main){
  const node=main?.querySelector('details[data-fold="collection-advanced"][open] > [data-collection-lazy]');
  if(!node||node.dataset.ready)return;
  const {exact}=collection(SNAP);
  node.innerHTML=dexForms(exact)+'<p class="sub" style="margin:6px 0"><button class="chip" data-t="trade">🤝 前往世界交换与挂单推荐 ›</button></p>'+specialIndex()+rareGuide();
  node._forms445={exact,index:forms441(),table:D.obtainable};
  node.dataset.ready='1';
}
pcpAppBus588.on(document,'toggle',e=>{if(e.target.open&&e.target.dataset?.fold==='collection-advanced')fillCollectionAdvanced($('#main'))},true);
let findDexTimer;
pcpAppBus588.on(document,'input',e=>{
  if(e.target.id!=='dex-find'||e.isComposing)return;
  dexQuery=e.target.value;dexPage=0;
  clearTimeout(findDexTimer);findDexTimer=setTimeout(()=>{if(TAB==='dex')render()},180);
});
for(const name of ['input','change'])pcpAppBus588.on(document,name,e=>{if(e.target.id==='dex-region'&&e.target.isConnected&&e.target.value!==dexRegion){dexRegion=e.target.value;dexPage=0;render()}});
pcpAppBus588.on(document,'click',e=>{
  const btn=e.target.closest('[data-dex-step],[data-dex-done],#dex-priority');if(!btn)return;
  if(btn.id==='dex-priority'){dexPriority=!dexPriority;dexPage=0}
  else if(btn.dataset.dexDone!==undefined){dexDone=btn.dataset.dexDone==='1';dexPage=0}
  else dexPage+=Number(btn.dataset.dexStep);
  render();window.scrollTo(0,0);
});

// ---------- 我的宝可梦 ----------
let BOXF=localStorage.getItem('pcp-boxf')||'all';
let BOXSORT=localStorage.getItem('pcp-boxsort')||'fav';
function boxRoles(){
  const index=new Map();
  const add=(uid,label)=>{
    if(!index.has(uid))index.set(uid,[]);
    index.get(uid).push(label);
  };
  for(const uid of new Set(SNAP.team||[]))add(uid,'在你当前队伍里');
  if(SNAP.buddy)add(SNAP.buddy,'拍档');
  if(window.PCP_CACHE)for(const biome of C.ugBiomes()){
    const team=cacheGet('ug|'+biome)?.res?.team;
    if(Array.isArray(team))for(const uid of new Set(team))add(uid,'地下·'+(BIOME[biome]||biome)+'推荐');
  }
  return index;
}
function monLack(m){const lack=[];if(m.l<100)lack.push(`还要练到 100 级（现在 ${m.l} 级）`);if(m.r<5)lack.push(`还能升到 ${m.r+1} 阶`);
  const g=D.taste&&D.taste.by[m.i];if(g){const up=(m.taste&&m.taste.up)||{};const cur=+up[g.up]||0;if(cur<(D.taste.rules.MAX||25))lack.push(`口味糖「${D.taste.rules.flavors[g.up]}」还没喂满`)}
  if(!m.s)lack.push('还不是异色');return lack}
let boxRows=[],boxPage=0,boxSearch='',boxSource699=null;
// A Dex link is a temporary filter. Keep the player's previous search and page.
function leaveBoxSource699(){
  if(!boxSource699)return;
  ({filter:BOXF,page:boxPage,query:boxSearch}=boxSource699);
  boxSource699=null;
}
function fillBox(){
  const grid=$('#boxg'),query=$('#q'),pager=$('#box-pages');
  if(!grid||!query||!pager)return;
  const size=compactPanel()?18:36;
  let newSnapshot=grid._snap!==SNAP;
  grid._rows=boxRows;grid._snap=SNAP;query.value=boxSearch;
  function paint(){
    const sHelper679=boxSearch&&window.PCP?.searchHelper679?PCP.searchHelper679(D,!!SNAP?.client640):null;
    const rows=boxSearch?boxRows.filter(m=>nm(m.i).includes(boxSearch)||String(m.i)===boxSearch||sHelper679?.matchMon(m.i,boxSearch)?.ok):boxRows;
    const pages=Math.max(1,Math.ceil(rows.length/size));
    boxPage=Math.max(0,Math.min(boxPage,pages-1));
    const nextHtml=section600('box-cards',[boxRows,boxSearch,boxPage,size],
      ()=>rows.slice(boxPage*size,(boxPage+1)*size).map(grid._render).join('')||'<p>没有匹配的成员</p>');
    const nextPager=`<button data-prev ${boxPage?'':'disabled'}>上一页</button> ${boxPage+1} / ${pages} · ${rows.length} 只 <button data-next ${boxPage+1<pages?'':'disabled'}>下一页</button>`;
    const changed=grid._html578!==nextHtml;
    if(changed||newSnapshot){
      const openCare=new Map([...grid.querySelectorAll('details[data-box-care][open]')].map(d=>[d.dataset.boxCare,d]));
      if(changed){grid.innerHTML=nextHtml;grid._html578=nextHtml}
      if(openCare.size){
        const visible=new Map(rows.slice(boxPage*size,(boxPage+1)*size).map(m=>[String(m.u),m]));
        for(const d of grid.querySelectorAll('details[data-box-care]')){
          const uid=d.dataset.boxCare,prev=openCare.get(uid),m=visible.get(uid);
          if(!prev||!m)continue;
          const last=prev._care715?.member;
          if(last&&(last.i!==m.i||!!last.s!==!!m.s))continue;
          if(d!==prev)d.replaceWith(prev);
          updateCare715(prev,m);
        }
      }
    }
    newSnapshot=false;
    if(pager._html578!==nextPager){pager.innerHTML=nextPager;pager._html578=nextPager}
  }
  grid._render=boxCard;
  query.oninput=()=>{boxSearch=query.value.trim();boxPage=0;paint()};
  pager.onclick=e=>{
    if(!e.target.matches('button'))return;
    boxPage+=e.target.hasAttribute('data-next')?1:-1;paint();query.scrollIntoView?.({block:'nearest'});
  };
  paint();
}
let boxCard;
// The native candy buttons stay fixed. Compute individual advice only on demand.
let moveNames,moveSource736;
function panelMoveNames736(snap=SNAP){
  const source=panelMoves736(snap);
  if(moveNames&&moveSource736===source)return moveNames;
  moveSource736=source;
  return moveNames=new Map([...(PCP.skills98?.dict||[]),...(source?.mv||[]).map(x=>[x[0],x[6]])]);
}
function openCare715(el,m){
  const view=el._care715={tab:0,member:m,redraw:()=>showBoxCare(view,el,view.member,SNAP)};
  view.redraw();
}
function careInputs715(m,tab){
  const items=SNAP.items||{};
  const inputs=[!!SNAP.client640,m.i,!!m.s,m.l,m.r,m.b,m.taste,m.s?SH.bonus(m):0,m.td,items['mystery-candy'],
    items['taste-spicy'],items['taste-dry'],items['taste-bitter'],items['taste-sour'],items['taste-sweet']];
  if(tab===0){
    if(m.r<5)inputs.push(!!SNAP.client640,m.pickType735,SNAP.under?.gems);
    if(m.l<100)inputs.push(m.x,items['rare-candy'],items['exp-candy-big'],items['exp-candy-xl'],
      items['exp-candy-m'],items['exp-candy-s'],SNAP.story?.unlocked,SNAP.story?.badges,SNAP.travelTo,SNAP.linkSide);
  }
  return JSON.stringify(inputs);
}
function tasteScope715(snap){
  // Only the save worker can certify that two snapshots have identical
  // combat inputs. Without that signature require the very same snapshot.
  return snap?._calcSig?[PCP.ugOwner(snap),snap._calcSig,PCP.programKey106(snap.program8)].join('|'):snap;
}
function updateCare715(el,m){
  const view=el._care715;
  if(!view)return openCare715(el,m);
  view.member=m;
  if(view.inputs!==careInputs715(m,view.tab)||view.moves!==D.moves||view.bloc!==D.bloc||
      view.tab===1&&view.calc!==tasteScope715(SNAP))view.redraw();
}
function refreshMember715(el){
  const view=el?._care715;
  if(!view)return;
  const old=view.member;
  // XP and item-only saves keep the same order. Check identity before
  // reusing a position, including the normal/shiny split.
  if(SNAP.mons[view.pos]?.u!==old.u)view.pos=SNAP.mons.findIndex(m=>m.u===old.u);
  const m=SNAP.mons[view.pos];
  if(!m||m.i!==old.i||!!m.s!==!!old.s)return;
  updateCare715(el,m);
  return m;
}
pcpAppBus588.on(document,'toggle',e=>{
  const el=e.target;
  if(el.dataset?.fold!=='ug-pool301'||!el.open||!SNAP)return;
  const host=el.querySelector('[data-ug302]');
  refreshUg503(host,SNAP);
},true);
pcpAppBus588.on(document,'click',e=>{
  const btn=e.target.closest?.('[data-ug-member],[data-ug-target]');
  if(!btn||!SNAP)return;
  e.preventDefault();e.stopPropagation();
  const d=btn.dataset,s=SNAP,id=+(d.form||d.ugTarget);
  const m=d.ugMember!=null?s.mons.find(x=>String(x.u)===d.ugMember&&+x.i===id&&+!!x.s===+d.sh):null;
  const pane=document.createElement('dialog');
  pane.className='ug302pane';if(m)Object.assign(pane.dataset,{uid:m.u,form:m.i,sh:+!!m.s});
  pane.innerHTML='<button type="button" style="float:right">返回名单</button><h3>'+esc((m?m.s?'✨ ':'普通 ':'目标 · 闪光 ')+nm(id))+'</h3>';
  pane.querySelector('h3').insertAdjacentHTML('afterbegin',sprImg(id,m?m.s:true,'face302'));
  pane.firstChild.onclick=()=>pane.close();
  pane.onclose=()=>{pane.querySelector('[data-pcp=taste-preview]')?._stopTaste680?.();pane.remove();if(SNAP===s&&btn.isConnected){const host=btn.closest('[data-ug302]');if(host&&ugRanks302?.stamp!==ugStamp302(s,PCP.ugDate())){refreshUg503(host,s)}}};
  if(m){
    pane.insertAdjacentHTML('beforeend','<p>'+m.l+' 级 · '+m.r+' 阶</p><details open></details>');
    openCare715(pane.lastChild,m);
  }else if(d.ugMember!=null)pane.append('存档已变化，请重新打开名单。');
  else {
    const st=megaOf(id),raid=D.guides.megaRaids?.find(x=>+x.foe===id);
    pane.insertAdjacentHTML('beforeend',st?formPanel103(st):'<p>'+esc(raid?'传说超级团体战 · '+raid.zone:whereShort(id))+'</p>');
    pane.insertAdjacentHTML('beforeend','<button '+(raid?'data-action302="bosses:target-'+id+'"':jumpOf(id,'shiny'))+'>查看获取路线 ›</button>');
    pane.lastChild.onclick=()=>pane.close();
  }
  document.body.append(pane);pane.showModal();
});

pcpAppBus588.on(document,'toggle',e=>{
  const el=e.target;
  if(!el.isConnected||!el.matches?.('details[data-box-care]'))return;
  if(!el.open){
    const fold=el.querySelector('[data-pcp=taste-preview][open]');
    if(fold)fold.open=false;
    return;
  }
  const m=SNAP.mons.find(mon=>String(mon.u)===el.dataset.boxCare);
  if(!m)return;
  updateCare715(el,m);
},true);
function showBoxCare(view,el,m,snap){
  view.inputs=careInputs715(m,view.tab);view.calc=view.tab===1?tasteScope715(snap):null;
  if(view.moves!==D.moves||view.bloc!==D.bloc)view.bans=null;
  view.moves=D.moves;view.bloc=D.bloc;
  const id=m.i,rank=m.r,level=m.l,gems=snap.under?.gems||{};
  const careData={...D,moves:panelMoves736(snap),names:panelMoveNames736(snap)},goal=PCP.careDefault(m,snap,careData);
  const keys=m.pickType735?[]:C.gemKeys(id,careData,snap),have=keys.reduce((n,k)=>n+(+gems[k]||0),0);
  const left=15-rank*(rank+1)/2,need=rank+1,tier=['普通','少见','稀有','传说','至尊'][C.gemTier(id,snap)];
  const stone=m.pickType735?'请先选属性':!left?'已满阶':!keys.length||!tier?'宝石类型待核对':'还需升 '+(5-rank)+' 次 · 共 '+left+' 颗';
  const plan=PCP.careTaste(m,snap,goal,careData);
  const oldFold=el.querySelector('[data-pcp=taste-preview]');
  oldFold?._stopTaste680?.();
  el.replaceChildren();
  const add=(tag,text,parent=el)=>{
    const node=document.createElement(tag);node.textContent=text;parent.append(node);return node;
  };
  const header=add('summary','培养 · 💎 '+stone+'　🌈 '+plan.short);
  header.style.cssText='cursor:pointer;font-weight:700;padding:4px 0';
  const tabs=add('div','');tabs.style.cssText='display:flex;gap:4px;flex-wrap:wrap;margin:6px 0';
  const redraw=()=>{view.redraw()};
  ['💎 升阶','🌈 口味','🚫 禁招'].forEach((label,i)=>{
    const b=add('button',label,tabs);b.type='button';b.setAttribute('aria-pressed',String(i===view.tab));
    b.style.cssText='cursor:pointer;flex:1 1 auto;min-height:34px;font:inherit;color:inherit;border:0;border-radius:8px;background:'+(i===view.tab?'rgba(49,190,163,.38)':'rgba(120,150,190,.16)');
    b.onclick=()=>{if(view.tab!==i){view.tab=i;redraw()}};
  });
  if(!view.tab){
    const rules=C.candyRules(snap,D);
    if(rules&&level<rules.cap){
      const stock=Object.fromEntries(['big','xl','m','s','rare'].map(k=>[k,snap.items?.[k==='rare'?'rare-candy':'exp-candy-'+k]||0]));
      const dose=C.candyToTarget(m,rules.cap,rules,stock);
      if(dose&&!dose.done)add('div','练到 '+rules.cap+' 级 · '+C.candyText(dose.enough?dose.dose:dose.ideal)+(dose.enough?'':'（库存不足）'));
    }else add('div','等级 '+level+(level>=100?' · 已满级':''));

    const bar=add('progress','');bar.max=5;bar.value=rank;bar.style.cssText='width:100%;accent-color:#37cca3';
    add('div','当前 '+rank+' / 5 阶 · '+stone);
    if(left&&tier&&keys.length){
      add('div',tier+'宝石　'+keys.map(k=>(TYPEZ[k.split(':')[0]]||k)+' × '+(gems[k]||0)).join(' ＋ ')+' · 升满还缺 '+Math.max(0,left-have)+' 颗');
      add('div',(level<100?'先练到 100 级，':'已满级，')+'下次用 '+need+' 颗'+(have<need?'，还缺 '+(need-have)+' 颗':'，库存够了')+'。升阶后回到 5 级，口味保留。');
    }
  }else if(view.tab===1){
    header.textContent='培养 · 💎 '+stone;
    const action=add('div',plan.tip);
    if(plan.keep||plan.near)action.style.color='#85edb5';
    if(plan.preview.length){
      const fold=add('details',''),stats=careData.taste.rules.stats;
      fold.dataset.pcp='taste-preview';
      add('summary',(plan.builds.length>1?'比较减速度 · ':'')+'接下来三颗 · 已用 '+m.td+' 颗彩虹糖',fold).style.cursor='pointer';
      plan.preview.forEach((x,i)=>{
        const line=add('div','第 '+(i+1)+' 颗　↑'+stats[x.up]+'　↓'+stats[x.h],fold);
        if(!plan.keep&&plan.route?.n===i+1)line.style.color='#85edb5';
      });
      add('small',plan.detail,fold);
      if(oldFold?.open)fold.open=true;
      const scope=view.calc;
      PCP.tasteCompare680(fold,m,snap,plan,file=>spawnWorker588(file,'taste680',true),'data/',()=>CFST.day,()=>SNAP===snap||!!scope&&scope===tasteScope715(SNAP));
    }
  }else{
    const key=JSON.stringify([m.i,m.l,m.r,m.b,m.taste,!!m.s,m.s?SH.bonus(m):0]);
    if(view.banKey!==key||!view.bans){view.bans=PCB.banAdvice([m],SH.bonus);view.banKey=key}
    const advice=view.bans[0];
    add('div','已禁用　'+((m.b||[]).map(k=>careData.names.get(k)||k).join('、')||'无'));
    if(advice?.add.length)add('div','建议禁用　'+advice.add.join('、'));
    if(advice?.drop.length)add('div','建议恢复　'+advice.drop.join('、'));
    if(!advice)add('div','按当前等级和招式，暂未找到明显更好的组合。');
    add('div','只比较方块伤害。打首领前可到「通用技能」做单场对比。请在游戏里手动调整，至少保留一招能造成伤害的招式。');
  }

}
function sortedBox600(used,scores){
  let list=SNAP.mons.slice();
  const filt=BOXF;
  if(boxSource699)list=list.filter(m=>+m.i===boxSource699.id&&!!m.s===boxSource699.shiny&&
    !m.borrowed&&!m.lent&&!String(m.u).startsWith('f:'));
  if(filt==='grow')list=list.filter(m=>m.l<100||m.r<5||(D.taste&&D.taste.by[m.i]&&((m.taste&&m.taste.up&&m.taste.up[D.taste.by[m.i].up])||0)<(D.taste.rules.MAX||25)));
  if(filt==='used')list=list.filter(m=>used.has(m.u));
  if(filt==='idle'){/* 0.4.21：主力按自己的箱子算（等级前 30 名或 3 阶以上），中低进度玩家也能看到闲置主力 */const lv=SNAP.mons.map(m=>m.l||0).sort((a,b)=>b-a);const thr=Math.min(100,Math.max(20,lv[Math.min(29,lv.length-1)]||100));list=list.filter(m=>!used.has(m.u)&&((m.l||0)>=thr||(m.r||0)>=3))}
  if(filt==='surplus679'){
    const prefs=window.PCP_UI570?.readShinyGoal679?window.PCP_UI570.readShinyGoal679(SNAP):{};
    const sur=window.PCP?.surplusShinyTrade679?PCP.surplusShinyTrade679(SNAP,D,prefs):null;
    const uids=new Set((sur?.surplusMons||[]).map(x=>String(x.uid)));
    list=list.filter(m=>uids.has(String(m.u)));
  }
  const famOrd679=BOXSORT==='family'&&window.PCP?.searchHelper679?PCP.searchHelper679(D,!!SNAP?.client640)?.famOrder:null;
  const cmp={
    base:(a,b)=>(scores.get(b.u)?.base||0)-(scores.get(a.u)?.base||0),
    training:(a,b)=>(scores.get(b.u)?.training||0)-(scores.get(a.u)?.training||0),
    fav:(a,b)=> (b.fav|0)-(a.fav|0)||b.l-a.l||b.r-a.r,
    level:(a,b)=> b.l-a.l||b.r-a.r||a.i-b.i,
    rank:(a,b)=> b.r-a.r||b.l-a.l||a.i-b.i,
    dex:(a,b)=> a.i-b.i,
    family:(a,b)=> (famOrd679?famOrd679(a.i)-famOrd679(b.i):a.i-b.i)||(b.s|0)-(a.s|0)||b.r-a.r||b.l-a.l,
    recent:(a,b)=> (b.c||0)-(a.c||0),
    shiny:(a,b)=> (b.s|0)-(a.s|0)||b.l-a.l,
    name:(a,b)=> nm(a.i).localeCompare(nm(b.i),'zh')||b.l-a.l,
    rarity:(a,b)=> ((D.species.sp[b.i]||{}).y??-1)-((D.species.sp[a.i]||{}).y??-1)||b.l-a.l
  }[BOXSORT]||((a,b)=> (b.fav|0)-(a.fav|0)||b.l-a.l);
  return list.sort(cmp);
}
function box(){
  // Underground recommendations can arrive without a new save.
  const used=boxRoles(),scores=trainingScores();
  const goalKey679=BOXF==='surplus679'&&window.PCP_UI570?.readShinyGoal679?JSON.stringify(window.PCP_UI570.readShinyGoal679(SNAP)):'';
  boxRows=section600('box-order',[BOXF,boxSource699?.id,boxSource699?.shiny,BOXSORT,scores,JSON.stringify([...used]),goalKey679],()=>sortedBox600(used,scores));
  boxCard=m=>{
    const roles=used.get(m.u)||[];const lack=BOXF==='grow'||roles.length?monLack(m):[];
    const lk=lack.slice(0,2);
    const mvHint=boxSearch&&window.PCP?.searchHelper679?PCP.searchHelper679(D,!!SNAP?.client640)?.matchMon(m.i,boxSearch):null;
    const mvChip=mvHint?.kind==='move'&&mvHint.hint?`<span class="rchip ok">🎯 ${esc(mvHint.hint)}</span>`:'';
    const line=mvChip+(roles.length?roles.map(x=>`<span class="rchip ok">✔ ${esc(x)}</span>`).join(''):'<span class="rchip idle">未入选推荐队</span>')+lk.map(x=>`<span class="rchip need">⬆ ${esc(x)}</span>`).join('');
    return `<div class="bcard" data-name="${esc(nm(m.i))}">${monTag(m)}<strong class="box-score">${scoreLabel(scores.get(m.u))}</strong><div class="bline">${line}</div>${PCP.skills98.rows[m.i]?'<details style="grid-column:1/-1"><summary>技能方案</summary>'+stored94(m)+'</details>':''}<details data-box-care="${esc(m.u)}"><summary>培养详情</summary></details></div>`};
  return `<section class="card" data-order="我的宝可梦"><h3>我的宝可梦 · ${SNAP.mons.length}</h3>
    <div class="boxctl"><input id="q" placeholder="搜索名字、编号或招式名"><label>筛选 <select id="boxf">${boxSource699?'<option value="source699" selected>进化前身 · '+(boxSource699.shiny?'异色':'普通')+esc(nm(boxSource699.id))+'</option>':''}<option value="all"${BOXF==='all'?' selected':''}>全部</option><option value="grow"${BOXF==='grow'?' selected':''}>还能变强的</option><option value="used"${BOXF==='used'?' selected':''}>被配队用到的</option><option value="idle"${BOXF==='idle'?' selected':''}>闲置的</option><option value="surplus679"${BOXF==='surplus679'?' selected':''}>多余重复闪</option></select></label>
    <label>排序 <select id="boxsort"><option value="base"${BOXSORT==='base'?' selected':''}>基础分</option><option value="training"${BOXSORT==='training'?' selected':''}>培养分</option><option value="fav"${BOXSORT==='fav'?' selected':''}>收藏优先</option><option value="level"${BOXSORT==='level'?' selected':''}>等级</option><option value="rank"${BOXSORT==='rank'?' selected':''}>等阶</option><option value="dex"${BOXSORT==='dex'?' selected':''}>图鉴编号</option><option value="family"${BOXSORT==='family'?' selected':''}>进化家族归拢</option><option value="recent"${BOXSORT==='recent'?' selected':''}>最近获得</option><option value="shiny"${BOXSORT==='shiny'?' selected':''}>异色</option><option value="name"${BOXSORT==='name'?' selected':''}>名字</option><option value="rarity"${BOXSORT==='rarity'?' selected':''}>稀有度</option></select></label>
    </div>
    <div class="bgrid" id="boxg"></div><div id="box-pages" class="score-pages"></div></section>`}

// ---------- 新捉到 / 新石头提示 ----------
let summaryDate442;
function readDaily652(){
  let raw;
  try{
    raw=localStorage.getItem('pcp-daily');
    const rows=JSON.parse(raw||'{}'),history={};
    if(rows&&typeof rows==='object'&&!Array.isArray(rows)){
      for(const k of Object.keys(rows)){
        const row=rows[k];
        if(/^\d{4}-\d{2}-\d{2}$/.test(k)&&row&&['mons','shiny','r5','lv100','mega','dex','dexS'].every(f=>Number.isSafeInteger(row[f])&&row[f]>=0))
          history[k]=row;
      }
    }
    return {raw,history};
  }catch(e){globalThis.PCPD?.swallow?.('daily.read',e);return {raw,history:{}}}
}
function summary442(s){
  // Partial snapshots cannot prove a change. Keep the last known baseline.
  if(!s.mega?.g||!s.mega?.s||!Array.isArray(s.dexShiny)||!Array.isArray(s.dexCaught))return [];
  summaryDate442??=new Intl.DateTimeFormat('sv',{timeZone:'Asia/Shanghai'});
  const date=new Date(s.readAt),day=Number.isFinite(+date)?summaryDate442.format(date):'Invalid Date';
  const u=[],g=Object.keys(s.mega.g),sh=Object.keys(s.mega.s);
  let shiny=0,r5=0,lv100=0;
  for(const m of s.mons){
    u.push(m.u);
    if(m.s)shiny++;
    if(m.r>=5)r5++;
    if(m.l>=100)lv100++;
  }
  // Read the live device log so a second panel's updates are preserved.
  const {raw,history}=readDaily652();
  history[day]={mons:u.length,shiny,r5,lv100,mega:g.length+sh.length,dexS:s.dexShiny.length,dex:s.dexCaught.length};
  const recent={};
  for(const key of Object.keys(history).sort().slice(-30))recent[key]=history[key];
  const log=JSON.stringify(recent);
  const owner=PCP.ugOwner(s);
  let prior;
  try{
    if(raw!==log)localStorage.setItem('pcp-daily',log);
    prior=localStorage.getItem('pcp-prev');
    const current=JSON.stringify({u,g,s:sh,owner});
    if(current===prior)return [];
    localStorage.setItem('pcp-prev',current);
  }catch(e){globalThis.PCPD?.swallow?.('daily.write',e);return []}
  if(!owner||!prior)return [];
  let prev;
  try{prev=JSON.parse(prior)}catch(_){return []}
  if(!Array.isArray(prev?.u)||!Array.isArray(prev.g)||!Array.isArray(prev.s))return [];
  // Only migrate an untagged baseline if the previous panel snapshot proves its origin.
  if(!Object.hasOwn(prev,'owner')){
    try{
      const old=JSON.parse(localStorage.getItem('pcp-snap'));
      if(PCP.ugOwner(old)!==owner||prior!==JSON.stringify({u:old.mons.map(m=>m.u),g:Object.keys(old.mega.g),s:Object.keys(old.mega.s)}))return [];
    }catch(_){return []}
  }else if(owner!==prev.owner)return [];
  const pu=new Set(prev.u),msg=[];
  const groups=new Map();
  let caught=0,omitted=false;
  for(const m of s.mons)if(!pu.has(m.u)){
    caught++;
    const key=m.i+'|'+Number(!!m.s);
    const row=groups.get(key);
    if(row)row.count++;
    else if(groups.size<8)groups.set(key,{label:nm(m.i)+(m.s?'✨':''),count:1});
    else omitted=true;
  }
  if(caught){
    const names=[...groups.values()].map(({label,count})=>count>1?label+' ×'+count:label);
    msg.push('新捉到：'+names.join('、')+(omitted?' 等'+caught+'只':''));
  }
  const ng=g.filter(k=>!prev.g.includes(k)),ns=sh.filter(k=>!prev.s.includes(k));
  const zh=k=>(D.mega.stones.find(x=>x.k===k)||{}).zh||k;
  if(ng.length)msg.push('新超级石：'+ng.map(zh).join('、'));if(ns.length)msg.push('新异色超级石：'+ns.map(zh).join('、'));
  if(msg.length&&'Notification' in window&&Notification.permission==='granted')try{new Notification("Poke'Catch 规划器",{body:msg.join('\n')})}catch(e){report588('notify',e)}
  return msg}
// ---------- 树果续期提醒（只提醒，不点、不吃树果） ----------
const BERRY={min:60,stack:8,belueMax:4,
  names:{'razz-berry':'蔓莓果','golden-razz-berry':'金色蔓莓果','cheri-berry':'樱子果','bluk-berry':'墨莓果','nanab-berry':'蕉香果','enigma-berry':'谜芝果','pinap-berry':'凰梨果','lansat-berry':'兰萨果','starf-berry':'星桃果','rowap-berry':'雾莲果','pomeg-berry':'榴石果'},
  fam:{capture:'捕捉率',rare:'稀有种类出现率',dex:'未捕获种类出现率',xp:'战斗经验',money:'金钱',shiny:'野生异色率',roam:'游走宝可梦',horde:'宝可梦群'},
  famOf:{'razz-berry':'capture','golden-razz-berry':'capture','cheri-berry':'rare','bluk-berry':'rare','nanab-berry':'rare','enigma-berry':'dex','pinap-berry':'xp','lansat-berry':'money','starf-berry':'shiny','rowap-berry':'roam','pomeg-berry':'horde'}};
function berryStates(snap,now=Date.now()){const out=[];const b=(snap&&snap.buffs)||{};const unit=BERRY.min*60000;
  for(const [fam,v] of Object.entries(b)){if(!PCP.berryVisible510(snap,v)||!Number.isFinite(+v.until))continue;const left=+v.until-now;if(left<=-30*60000)continue;
    const stacks=Math.max(0,left/unit);const gain=PCP.berryGain510(left),full=!gain;const key=v.key;const f=BERRY.famOf[key]||fam;
    out.push({fam:f,key,name:BERRY.names[key]||key,effect:BERRY.fam[f]||f,until:+v.until,left,stacks,max:BERRY.stack,full,gain,
      state:left<=0?'gone':left<=10*60000?'soon':'on'})}
  out.sort((a,b)=>a.left-b.left);return out}
const fmtLeft=ms=>{if(ms<=0)return '已结束';const m=Math.round(ms/60000);return m<60?`${m} 分钟`:`${Math.floor(m/60)} 小时 ${m%60} 分`};
const hhmm=t=>PCR.HM(t);
function berryCard(){const L=berryStates(SNAP);const bx=SNAP.belue||0;
  const rows=L.map(x=>{const pct=Math.max(0,Math.min(100,x.stacks/x.max*100));
    return `<tr><td><img class="icn" src="${itemUrl(x.key)}" alt=""><b>${esc(x.name)}</b><br><small>${esc(x.effect)}</small></td><td>${x.state==='gone'?'<span class="pill miss">已结束</span>':`还剩 <b>${fmtLeft(x.left)}</b><br><small>${hhmm(x.until)} 结束</small>`}</td>
    <td><span class="pips${x.full?'':' low'}">${Array.from({length:x.max},(_,i)=>`<i class="${i<Math.round(x.stacks)?'on':''}"></i>`).join('')}</span> 约 ${x.stacks.toFixed(1)} / ${x.max} 层${x.full?' <span class="pill ok">暂不能续</span>':' <span class="pill new">可续 '+Math.floor(x.gain/60000)+' 分钟</span>'}</td></tr>`}).join('');
  return `<section class="card"><h3>🫐 树果续期提醒</h3><p class="sub">同种树果每颗最多续 60 分钟，剩余 7 小时 55 分及以下可续，最多叠到 8 小时。同类换果会重置为 1 小时。此处只提醒。</p>
  <table><tr><th>树果</th><th>剩余时间</th><th>叠加层数</th></tr>${rows||'<tr><td colspan=3>现在没有生效中的树果加成</td></tr>'}</table>
  <p><img class="icn" src="${itemUrl('belue-berry')}" alt="">培育屋靛莓果（提高异色蛋几率）：已叠 <b>${bx}</b> / ${BERRY.belueMax} 层${bx<BERRY.belueMax?'，还没叠满':''}。<small class="sub">每颗蛋消耗一层，双蛋消耗两层。只有一层时给第一颗，没有倒计时。</small></p></section>`}
let BBDIS={};try{BBDIS=JSON.parse(localStorage.getItem('pcp-bbdis')||'{}')||{}}catch(e){report588('berry.read',e)}
// Skip unchanged DOM writes so visible controls retain focus.
const bannerHTML442=new WeakMap();
function paintBanner442(el,html){
  if(bannerHTML442.get(el)===html)return;
  if(html||el.firstChild)el.innerHTML=html;
  bannerHTML442.set(el,html);
}
function berryBanner(){const el=$('#berrybanner');if(!el)return;if(!SNAP){paintBanner442(el,'');return}
  const now=Date.now();const L=berryStates(SNAP,now);const msgs=[];
  for(const k in BBDIS)if(BBDIS[k]<now-864e5)delete BBDIS[k];
  // 已经结束的不再挂横幅（总览的树果卡片里还能看到「已结束」）；快结束的可以点 ✕ 关掉，同一种树果同一个结束时间只关一次
  for(const x of L){if(x.state!=='soon')continue;const id=x.key+'|'+x.until;if(BBDIS[id])continue;
    msgs.push(`<div class="bb soon${x.full?'':' low'}">🫐 <b>${esc(x.name)}</b>（${esc(x.effect)}）还有 <b>${fmtLeft(x.left)}</b> 结束（${hhmm(x.until)}）${x.full?'':'，而且没叠满，可以续上'}。<button class="bbx" data-bbx="${esc(id)}" title="关掉这条提醒" aria-label="关掉这条提醒">✕</button></div>`)}
  paintBanner442(el,msgs.join(''))}
pcpAppBus588.on(document,'click',e=>{const b=e.target.closest&&e.target.closest('[data-bbx]');if(!b)return;e.stopPropagation();BBDIS[b.dataset.bbx]=Date.now();try{localStorage.setItem('pcp-bbdis',JSON.stringify(BBDIS))}catch(e){report588('berry.write',e)}berryBanner()},true);
// ---------- 大小 / 面板宽度 ----------
let PREF={scale:'100',fit:'auto',font224:100},displayScale=100;
function fontRules224(rules){
  for(const rule of rules){
    if(rule.cssRules)fontRules224(rule.cssRules);
    const v=rule.style?.fontSize;
    if(v&&/^[0-9.]+px$/.test(v))rule.style.setProperty('font-size','calc('+v+' * var(--pcp-text224,1))',rule.style.getPropertyPriority('font-size'));
  }
}
let fontRulesReady590=false;

function applyPref(p){
  if(!p)return;
  if(!p.fit&&p.scale&&+p.scale!==100)p={...p,fit:'manual'};
  PREF={...PREF,...p};
  const width=window.innerWidth;
  const auto=width<=340?82:width<=430?86:width<=560?92:100;
  const n=displayScale=PREF.fit==='auto'?auto:PREF.fit==='small'?76:PREF.fit==='large'?115:
    Math.min(140,Math.max(70,Number(PREF.scale)||100));
  document.documentElement.dataset.fit=PREF.fit;
  for(const button of document.querySelectorAll('[data-fit] button[data-fit]'))
    button.setAttribute('aria-pressed',String(button.dataset.fit===PREF.fit));
  const main=$('#main'),label=$('#zoom-value');
  const font=Math.max(80,Math.min(130,Number(PREF.font224)||100));
  // Default text size needs no traversal or mutation of the CSSOM.
  if(font!==100&&!fontRulesReady590){
    for(const sheet of document.styleSheets)if(sheet.href?.endsWith('/style.css'))try{
      fontRules224(sheet.cssRules);fontRulesReady590=true;
    }catch(e){report588('style.read',e)}
  }
  document.documentElement.style.setProperty('--pcp-text224',String(font/100));
  const tabs=$('#tabs');
  // Compensate for automatic mobile zoom while respecting manual zoom.
  const touch=Math.ceil(4400/(PREF.fit==='auto'?n:100))+'px';
  for(const el of [main,tabs])if(el){
    el.style.zoom=n+'%';
    el.style.setProperty('--hit590',touch);
  }
  if($('#text-value224'))$('#text-value224').textContent=font+'%';
  if(label)label.textContent=n+'%';
  for(const btn of document.querySelectorAll('[data-zoom]'))
    btn.disabled=btn.dataset.zoom==='-1'?n<=70:btn.dataset.zoom==='1'&&n>=140;
}
pcpAppBus588.on(document,'click',e=>{
  const tools=$('#tools'),btn=e.target.closest?.('[data-zoom]');
  const text=e.target.closest?.('[data-text224]');
  if(text){const d=+text.dataset.text224;applyPref({font224:d?Math.min(130,Math.max(80,(+PREF.font224||100)+d)):100});savePref();return}
  const mode=e.target.closest?.('button[data-fit]');
  if(mode){applyPref({fit:mode.dataset.fit});savePref();return}
  if(btn){
    const delta=Number(btn.dataset.zoom);
    applyPref({fit:'manual',scale:String(delta?Math.min(140,Math.max(70,displayScale+delta*(window.innerWidth<=640?5:10))):100)});savePref();
  }else if(tools?.open&&e.target.id!=='check-pub-update'&&e.target.id!=='export-diag569'&&e.target.id!=='copy-diag669'&&(!tools.contains(e.target)||e.target.closest('button')))tools.open=false;
});
pcpAppBus588.on(document,'keydown',e=>{
  const tools=$('#tools');
  if(e.key==='Escape'&&tools?.open){tools.open=false;tools.querySelector('summary').focus()}
});
window.PCP_APPLY_PREF=applyPref;
applyPref(PREF);
let resizeFrame;
pcpAppBus588.on(window,'resize',()=>{
  if(resizeFrame||PREF.fit!=='auto')return;
  resizeFrame=requestAnimationFrame(()=>{resizeFrame=0;if(PREF.fit==='auto')applyPref(PREF)});
});
function savePref(){try{localStorage.setItem('pcp-pref',JSON.stringify(PREF))}catch(e){report588('pref.write',e)}if(window.PCP_PREF_SAVE)window.PCP_PREF_SAVE(PREF);else if(window.parent!==window)window.parent.postMessage({pcp:'pref',pref:PREF},'*')}
pcpAppBus588.on(document,'input',e=>{if(e.target&&e.target.id==='hudop'){const v=Math.min(95,Math.max(25,+e.target.value||78))/100;const lab=document.getElementById('hudopv');if(lab)lab.textContent=Math.round(v*100)+'%';
  try{localStorage.setItem('pcpHudOp',String(v))}catch(e){report588('hud.write',e)}try{const B=window.browser||window.chrome;if(B&&B.storage&&B.storage.local)B.storage.local.set({pcpHudOp:v})?.catch?.(e=>report588('hud.sync',e))}catch(e){report588('hud.sync',e)}}});
pcpAppBus588.on(document,'change',e=>{if(e.target.id==='pc-docked'){PREF.docked=e.target.checked;PREF.mode='side';PREF.float=true;savePref()}});

try{const lp=JSON.parse(localStorage.getItem('pcp-pref')||'null');if(lp)applyPref(lp)}catch(e){report588('pref.read',e)}
pcpEvery(()=>{berryBanner()},60000);
// Local-only directory. Never add the directory or preferences to SNAP/PREF.
const priorityUI633=(()=>{
  const key='pcpPriorityFriends633';
  let prefs=null,friends=null,busy=false,message='',revision=0;
  const api=window.browser||window.chrome;
  function call(obj,method,arg){
    if(window.browser)return obj[method](arg);
    return new Promise((resolve,reject)=>{
      const result=obj[method](arg,value=>api.runtime.lastError?reject(Error('local')):resolve(value));
      result?.then?.(resolve,reject);
    });
  }
  function paint(){
    const card=document.getElementById('priority-friends633');
    if(!card)return;
    const y=card.querySelector('[data-directory633]')?.scrollTop||0;
    card.outerHTML=html();
    const list=document.querySelector('#priority-friends633 [data-directory633]');
    if(list)list.scrollTop=y;
  }
  async function load(){
    busy=true;
    try{
      const data=await call(api.storage.local,'get',key);
      prefs=PCP.normalizePriorityFriends633(data?.[key]);
    }catch(e){message='本机设置读取失败，请重新载入规划器。'}
    finally{busy=false;paint()}
  }
  function html(){
    if(!prefs&&!busy&&!message)load();
    return window.PCP_UI570?.priorityFriendsCard633?.(prefs||{groups:[],labels:{},mode:'prefer'},friends,message,busy||!prefs)||'';
  }
  async function save(next){
    busy=true;
    const clean=PCP.normalizePriorityFriends633(next);
    try{
      await call(api.storage.local,'set',{[key]:clean});
      prefs=clean;message='已保存在本机。';
    }catch(e){message='保存失败，已保留原设置。'}
    finally{busy=false;paint()}
  }
  pcpAppBus588.on(document,'change',e=>{
    const radio=e.target.closest?.('#priority-friends633 input[name="priority633"]');
    if(radio?.checked&&prefs&&!busy)return save({...prefs,mode:radio.value});
  });
  pcpAppBus588.on(document,'click',async e=>{
    const button=e.target.closest?.('#priority-friends633 [data-priority633]');
    if(!button||busy||!prefs)return;
    const action=button.dataset.priority633,index=Number(button.dataset.index);
    if(action==='read'){
      busy=true;message='正在读取好友列表…';paint();
      const at=revision;
      try{
        const owner=PCP.ugOwner(SNAP);
        if(!owner)throw Error('offline');
        const result=await call(api.runtime,'sendMessage',{pcp:'readFriendDirectory633',owner});
        if(at!==revision||owner!==PCP.ugOwner(SNAP))return;
        if(!result?.ok||result.owner!==owner||!Array.isArray(result.friends))throw Error('offline');
        friends=result.friends;
        const minutes=Number.isFinite(result.nextIn)?Math.ceil(result.nextIn/60000):null;
        message=friends.length?'读到 '+friends.length+' 位好友。'+(minutes==null?'游戏每 3 小时更新，具体时间见好友页。':minutes?'读取时距离更新约 '+minutes+' 分钟。':'请在游戏内查看更新。'):'还没有已添加的好友。';
      }catch(e){friends=null;message='请先打开游戏并联网，等好友列表加载后再试。'}
      finally{busy=false;paint()}
      return;
    }
    if(action==='clear')return save({mode:prefs.mode,groups:[]});
    const friend=action==='toggle'?friends?.[index]:null;
    const group=action==='remove'?prefs.groups[index]:friend?.group;
    if(!group)return;
    if(prefs.groups.includes(group))return save({...prefs,groups:prefs.groups.filter(g=>g!==group)});
    if(prefs.groups.length>=12){message='最多锁定 12 位好友，请先解锁一位。';paint();return}
    return save({...prefs,groups:prefs.groups.concat(group),labels:{...prefs.labels,[group]:friend.name}});
  });
  return {html,reset(){revision++;friends=null;message=''},
    changed(value){if(!busy){prefs=PCP.normalizePriorityFriends633(value);paint()}}};
})();
// ---------- 提醒设置 ----------
let settingsRead837;
function reminderPage(){if(owner7()&&(Date.now()-requested7>30000||hostKey7&&hostKey7!==owner7())){requested7=Date.now();talk7('status')}const now=Date.now(),R=PCR.norm(window.PCP_REM);const ev=PCR.events(SNAP,R,D,now).filter(e=>e.at>now-20*60000).slice(0,14);
  const labels={berry:'树果到期',egg:'蛋已孵化',daily:'每日刷新 · '+PCR.resetHM(now),weekly:'周二轮换 · '+PCR.resetHM(now,2),world:'世界首领开放',mega:'超级石可刷',trade:'交换报价到期'};
  const rows=PCR.KINDS.map(([k,name])=>`<label class="tg"><input type="checkbox" data-rk="${k}" ${R.on[k]?'checked':''}><span><b>${esc(labels[k]||name)}</b></span></label>`).join('');
  const list=ev.map(e=>{
    const at=PCR.BJ(e.at),body=e.body.replace(/^((?:\d{1,2}\/\d{1,2} )?\d{2}:\d{2})：/, (match,prefix)=>at.endsWith(prefix)?'':match);
    return `<details data-fold="rem-${esc(e.key)}"><summary><time>${at}</time><span>${esc(e.title)}${e.urgent?' · 优先':''}</span></summary>${esc(body)}</details>`;
  }).join('');
  const opv=Math.round((+localStorage.getItem('pcpHudOp')||0.78)*100);
  const toggle=(id,label,on)=>`<label class="tg"><input type="checkbox" id="${id}" ${on?'checked':''}><span>${label}</span></label>`;
  const isUserscript=(window.browser||window.chrome)?.runtime?.id==='pcplanner-userscript';
  const idle575=window.__pcpIdleStatus575||null,read=settingsRead837={};
  try{
    const stg=(window.browser||window.chrome)?.storage?.local;
    if(stg?.get){
      const onIdle575=r=>{
        if(read!==settingsRead837||TAB!=='rem')return;
        if(!read.modeChanged&&r?.pcpRender74&&r.pcpRender74!==window.__pcpRenderMode578){
          window.__pcpRenderMode578=r.pcpRender74;
          try{localStorage.setItem('pcp-render74',r.pcpRender74)}catch(e){report588('mode.write',e)}
        }
        if(!read.idleChanged&&r?.pcpIdleStatus575)window.__pcpIdleStatus575=r.pcpIdleStatus575;
        window.PCP_UI570?.refreshQuick837?.($('[data-settings570]'),{
          idle575:window.__pcpIdleStatus575,health74:status74,renderMode:read.modeChanged?null:window.__pcpRenderMode578
        });
      };
      const keys578=['pcpIdleStatus575','pcpRender74'];
      const p=globalThis.browser?stg.get(keys578):stg.get(keys578,onIdle575);
      if(p&&typeof p.then==='function')p.then(onIdle575,()=>{});
    }
  }catch(e){report588('mode.read',e)}
  const quick570=window.PCP_UI570?.settingsQuickHub?.(SNAP,{idle575,health74:status74,renderMode:window.__pcpRenderMode578,version:PCP_VERSION_SAFE(),isUserscript})||'';
  const healthCard=health74();
  return `${quick570}${priorityUI633.html()}${healthCard?`<section class="card v7-panel">${healthCard}</section>`:''}<details class="card upcoming" data-fold="upcoming"><summary>即将提醒${ev.length?' · '+ev.length+' 条':''}</summary>${list||'<p class="sub">暂无提醒</p>'}</details><section class="card prefs"><h3>提醒</h3>
    <label class="tg">提前提醒<select id="leadmin">${[5,10,20,30].map(v=>`<option value="${v}"${R.leadMin===v?' selected':''}>${v} 分钟</option>`).join('')}</select></label>
    <details data-fold="kinds"><summary>提醒项目 · 北京时间 <small id="rem-count">${PCR.KINDS.filter(([k])=>R.on[k]).length} / ${PCR.KINDS.length}</small></summary><div class="tgl">${rows}</div></details>
    <details data-fold="alerts"><summary>通知方式</summary>
      ${window.PCP_SYSTEM_NOTIFICATIONS===false?'':toggle('r-notify','系统通知',R.notify)}${toggle('r-banner','游戏顶部横幅',R.banner)}${toggle('r-ring','规划按钮角标',R.ring)}
      ${window.PCP_SYSTEM_NOTIFICATIONS===false?'<p class="sub">用户脚本只在游戏页内提醒。系统通知需要安装浏览器扩展。</p>':
        '<button id="r-test">测试通知</button><p id="r-notify-state" class="sub" role="status"></p>'}
    </details>
  </section><section class="card prefs"><h3>显示与交互</h3>
    <div class="v7-bar">${select7('skin',{native:'原版',blue:'深海',neon:'极光',oled:'纯黑',eco:'静态'},document.documentElement.dataset.skin,'配色')}${select7('zoom',{'.8':'80%','.9':'90%',1:'100%',1.1:'110%',1.2:'120%'},displayScale/100,'大小')}</div>
    <label class="tg desktop-layout"><input type="checkbox" id="pc-docked" ${PREF.docked?'checked':''}>宽屏侧栏</label>
    <label class="tg">悬浮条透明度<input type="range" id="hudop" min="25" max="95" step="5" value="${opv}"><b id="hudopv">${opv}%</b></label>
    <details data-fold="team"><summary>选队和交换</summary>
      ${toggle('r-mark','标出推荐队员',R.mark)}${toggle('r-bosstip','首领战换队建议',R.bossTip)}${tradeAnnoCard()}
    </details>
  </section>`}
let notifyRequest884=0;
async function showNotification884(test){
  const out=$('#r-notify-state'),id=++notifyRequest884;
  if(!out)return;
  const on=$('#r-notify')?.checked;
  out.textContent=on&&test?'正在发送测试通知…':'';
  const status=on?await window.PCP_TEST_NOTIFY?.(test):'off';
  if(id!==notifyRequest884||!out.isConnected)return;
  out.textContent=({accepted:'浏览器已接收测试通知。没看到弹窗时，请检查系统通知和勿扰设置。',ready:'',
    off:'系统通知已关闭。',paused:'规划器已暂停，恢复后才能发送通知。',
    unavailable:'当前浏览器无法使用系统通知，请检查扩展权限。',denied:'浏览器禁止了通知，请在权限设置中允许通知。',
    failed:'通知发送失败，请检查浏览器的通知设置后重试。',schedule:'提醒未能排好，请重新开启系统通知。'
  })[status]??'暂时连不上扩展，请重新打开规划器。';
}
pcpAppBus588.on(document,'toggle',e=>{
  if(e.target.open&&e.target.dataset?.fold==='alerts')return showNotification884(false);
},true);
pcpAppBus588.on(document,'change',e=>{const t=e.target;if(!window.PCP_REM_SAVE)return;const R=PCR.norm(window.PCP_REM);
  if(t.dataset&&t.dataset.rk){R.on[t.dataset.rk]=t.checked;window.PCP_REM_SAVE(R);
    const count=$('#rem-count');if(count)count.textContent=PCR.KINDS.filter(([k])=>R.on[k]).length+' / '+PCR.KINDS.length}
  else if(t.id==='leadmin'){R.leadMin=+t.value;window.PCP_REM_SAVE(R)}
  else if(t.id==='r-notify'){R.notify=t.checked;window.PCP_REM_SAVE(R);notifyRequest884++;const out=$('#r-notify-state');if(out)out.textContent=t.checked?'':'系统通知已关闭。'}else if(t.id==='r-banner'){R.banner=t.checked;window.PCP_REM_SAVE(R)}else if(t.id==='r-ring'){R.ring=t.checked;window.PCP_REM_SAVE(R)}else if(t.id==='r-mark'){R.mark=t.checked;window.PCP_REM_SAVE(R)}else if(t.id==='r-bosstip'){R.bossTip=t.checked;window.PCP_REM_SAVE(R)}});
pcpAppBus588.on(document,'click',e=>{
  if(e.target.id==='r-test')return showNotification884(true);
  const rBtn=e.target.closest?.('[data-s570-render]');
  if(rBtn){
    const mode=rBtn.dataset.s570Render;
    if(settingsRead837)settingsRead837.modeChanged=true;
    window.__pcpRenderMode578=mode;
    try{localStorage.setItem('pcp-render74',mode)}catch(e){report588('mode.set',e)}
    try{(globalThis.browser||globalThis.chrome)?.storage?.local?.set?.({pcpRender74:mode})}catch(e){report588('mode.sync',e)}
    if(status74)status74={...status74,mode};
    if(window.parent!==window&&window.PCP_TK)
      window.parent.postMessage({pcp:'pilot7',tk:window.PCP_TK,action:'display',mode,owner:owner7()},'*');
    window.PCP_UI570.refreshQuick837(rBtn.closest('[data-settings570]'),{renderMode:mode});return;
  }
  const bBtn=e.target.closest?.('[data-s570-boost]');
  if(bBtn){
    const on=bBtn.dataset.s570Boost==='1';
    try{localStorage.setItem('pcp-game-boost579',on?'1':'0')}catch(e){report588('boost.set',e)}
    if(status74)status74={...status74,boost:on};
    if(window.parent!==window&&window.PCP_TK)
      window.parent.postMessage({pcp:'pilot7',tk:window.PCP_TK,action:'boost',on,owner:owner7()},'*');
    window.PCP_UI570.refreshQuick837(bBtn.closest('[data-settings570]'),{boost:on,health74:status74});return;
  }
  if(e.target.closest?.('[data-s570-export]')&&window.PCP_UI570){
    const txt=window.PCP_UI570.exportPrefs(SNAP),msg=$('[data-s570-prefmsg]');
    if(navigator.clipboard?.writeText)navigator.clipboard.writeText(txt).then(()=>{if(msg)msg.textContent='✓ 已复制偏好配置 JSON'},()=>{if(msg)msg.textContent='复制受限，已输出到控制台';console.info(txt)});
    else{if(msg)msg.textContent='已输出到控制台';console.info(txt)}
    return;
  }
  if(e.target.closest?.('[data-s570-import]')&&window.PCP_UI570){
    const raw=typeof prompt==='function'?prompt('请粘贴之前导出的 pcp-prefs-v1 JSON 配置：'):'';
    const msg=$('[data-s570-prefmsg]');
    if(!raw)return;
    try{
      const n=window.PCP_UI570.importPrefs(raw,SNAP);
      try{
        const p=JSON.parse(localStorage.getItem('pcp-pref')||'null');
        if(p&&typeof p==='object'&&window.PCP_APPLY_PREF)window.PCP_APPLY_PREF(p);
        const rm=localStorage.getItem('pcp-render74');
        if(rm){window.__pcpRenderMode578=rm;(globalThis.browser||globalThis.chrome)?.storage?.local?.set?.({pcpRender74:rm})}
        const ugs=localStorage.getItem('pcp-ug-start');
        if(ugs!==null)chooseStart602(PCP.ugStartPref602(ugs));
      }catch(e){report588('pref.restore',e)}
      if(msg)msg.textContent=`✓ 已导入 ${n} 项偏好配置`;
      render();
    }catch(err){if(msg)msg.textContent='导入失败：'+(err?.message||err)}
    return;
  }
  if(e.target.closest?.('[data-s570-sample]')&&window.__pcpSampler570){
    const s=window.__pcpSampler570;
    if(s.status().active)s.stop();else s.start();
    render();return;
  }
  if(e.target.closest?.('[data-s570-diag]')&&window.PCP_DIAG570){
    const code=window.PCP_DIAG570.buildAnonDiagCode({tab:TAB});
    const msg=$('[data-s570-diagmsg]');
    if(navigator.clipboard?.writeText)navigator.clipboard.writeText(code).then(()=>{if(msg)msg.textContent='✓ 已复制脱敏诊断码'},()=>{if(msg)msg.textContent=code});
    else if(msg)msg.textContent=code;
    return;
  }
});

// 口味糖建议写清楚：喂哪种、再喂几颗、加哪项能力、别喂哪种、手里有几颗（只读存档里的物品数）
const TASTE_ITEM={atk:'taste-spicy',def:'taste-sour',spa:'taste-dry',spd:'taste-bitter',spe:'taste-sweet'};
function ugTabMark(){const C0=window.PCP_CACHE;if(!C0)return '';if(C0.failed)return ' <small class="tmark bad">!</small>';
  let d=null;try{d=cacheGet('ugday')}catch(e){report588('underground.cache',e)}
  const have=!!(d&&d.res&&d.res.plan);
  const P=C0.progressFor?C0.progressFor(['ugday']):{running:false};
  if(P.running&&!have)return ` <small class="tmark">· 算到 ${P.pct}%</small>`;
  if(have)return ' <small class="tmark ok">✓</small>';
  return ''}
// ---------- 主流程 ----------

// ---------- 最近收获：只读存档快照的差值 ----------
const ITEMZH={'razz-berry':'蔓莓果','golden-razz-berry':'金色蔓莓果','cheri-berry':'樱子果','bluk-berry':'墨莓果','nanab-berry':'蕉香果','enigma-berry':'谜芝果','pinap-berry':'凰梨果','lansat-berry':'兰萨果','starf-berry':'星桃果','rowap-berry':'雾莲果','pomeg-berry':'榴石果','taste-spicy':'辣糖','taste-sour':'酸糖','taste-dry':'涩糖','taste-bitter':'苦糖','taste-sweet':'甜糖','mystery-candy':'彩虹糖'};
const itemZh=k=>ITEMZH[k]||(/geode/i.test(k)?'晶洞':/^gem-/.test(k)?'宝石':k.replace(/-/g,' '));
const fN=n=>Math.round(n).toLocaleString('en-US');
function gainsNow(win){try{return PCR.gains(currentLog889(window.PCP_GAINLOG),Date.now(),D.xp,win||60)}catch(e){return null}}
function gainOverview162(){return `    <section class="card access86"><details class="secondary84" data-fold="overview84"><summary>收获记录与地图排行</summary>${dailyTable()}<details class="more-home" data-fold="map8"><summary>🧭 现在去哪里补图鉴</summary></details><details class="more-home" data-fold="week8"><summary>📊 七日收获与地图排行</summary></details><div class="totals"><span>宝可梦<b>${SNAP.mons.length}</b></span><span>异色<b>${SNAP.mons.filter(m=>m.s).length}</b></span><span>超级石<b>${Object.keys(SNAP.mega.g).length}</b></span><span>异色石<b>${Object.keys(SNAP.mega.s).length}</b></span></div></details>

    </section>`}
function gainPage(){const lg=currentLog889(window.PCP_GAINLOG),g=gainsNow(60);
  let h=`<section class="card hero-card"><h3>📈 最近收获</h3>`;
  if(!g){const n=(lg&&lg.s&&lg.s.length)||0;return h+`<p class="sub">${n<2?'每 5 分钟记录一次，满两次且相隔至少 3 分钟后显示收益。':'两次记录相隔太近，再等几分钟。'}</p></section>`}
  const win=g.full?'过去 60 分钟':`只有 ${Math.round(g.mins)} 分钟的记录（还不满 1 小时），下面是这段时间的速度`;
  h+=`<p class="sub">⏱ ${win}：${BJ(g.from)} → ${BJ(g.to)}。</p>`;
  h+=`<table class="rt"><tr><th></th><th>这段时间</th><th>折合每小时</th></tr>
   <tr><td data-l="">⭐ 经验</td><td data-l="这段时间">${fN(g.exp)}</td><td data-l="折合每小时"><b>${fN(g.expH)}</b> / 小时</td></tr>
   <tr><td data-l="">🪙 金钱</td><td data-l="这段时间">${g.gold==null?'—':(g.gold>=0?'+':'')+fN(g.gold)}</td><td data-l="折合每小时">${g.goldH==null?'—':'<b>'+(g.goldH>=0?'+':'')+fN(g.goldH)+'</b> / 小时'}</td></tr></table>`;
  h+=`<p class="sub">经验只算在同一阶里练级涨的部分；金钱是存档里钱数的净变化，中间花掉的钱会让它变少。</p></section>`;
  // 超级石和物品
  h+=`<section class="card"><h3>💎 新到手的超级石和物品</h3>`;
  const st=D.mega.stones||[];const rows=[];
  for(const m of g.megas){const s=st.find(x=>x.k===m.k);rows.push(`<tr><td data-l="">${s?`<img class="stn" src="${itemUrl(s.k)}" alt="">`:''}${esc(s?s.zh:m.k)}</td><td data-l="类型">${m.t==='s'?'✨ 异色':'普通'}</td></tr>`)}
  for(const it of g.items.sort((a,b)=>b.d-a.d).slice(0,12)){rows.push(`<tr><td data-l=""><img class="stn" src="${itemUrl(it.k)}" alt="">${esc(itemZh(it.k))}</td><td data-l="数量">+${fN(it.d)}</td></tr>`)}
  h+=rows.length?`<table class="rt">${rows.join('')}</table>`:`<p class="sub">这段时间没有新的超级石，也没有新增物品。</p>`;
  if(g.candy)h+=`<p class="sub">经验糖果合计 ${g.candy>0?'+':''}${fN(g.candy)}。</p>`;
  h+=`</section>`;
  // 新抓的宝可梦
  h+=`<section class="card"><h3>🎯 新抓到的宝可梦</h3>`;
  if(!g.caught.length)h+=`<p class="sub">这段时间没有新抓到宝可梦。</p>`;
  else{const sh=g.caught.filter(x=>x.s||x.newSp).sort((a,b)=>(b.s-a.s)||(b.newSp-a.newSp));const rest=g.caught.length-sh.length;
    h+=`<table class="rt">${sh.slice(0,20).map(x=>`<tr><td data-l="">${sprImg(x.i,x.s)} ${esc(nm(x.i))}</td><td data-l="标记">${[x.s?'✨ 异色':'',x.newSp?'🆕 新种类':'',x.newShinyDex?'图鉴首只异色':''].filter(Boolean).join(' ')}</td></tr>`).join('')}</table>`;
    h+=`<p class="sub">一共抓到 ${g.caught.length} 只${rest>0?`，其余 ${rest} 只是已有种类的普通个体`:''}。</p>`}
  return h+`</section>`}
const regions89={kanto:'关都',johto:'城都',hoenn:'丰缘',sinnoh:'神奥',unova:'合众',kalos:'卡洛斯'};
let region89='',preview89=0,job89=null,sending89='',msg89='',timer89;
const roman89=['','Ⅰ','Ⅱ','Ⅲ','Ⅳ','Ⅴ'];
function stop89(){if(job89?.w){job89.w.terminate();clearTimeout(job89.timer);job89=null}}
function planKey89(reg,tier){
  return JSON.stringify([owner7(),C.bossModel677(SNAP),reg,tier,SNAP.league89,SNAP.eventTeams?.['league:'+reg]||SNAP.team,SNAP.bossNight,SNAP.autoSwitch,
    SNAP.mons.map(m=>[m.u,m.i,m.l,m.r,m.s,m.w,m.b,m.taste,m.link89,m.c,m.o]),SNAP.dexShiny,SNAP.dexCaught]);
}
function leaguePage89(){
  const ls=SNAP.league89||{},tiers=ls.tiers||{};
  const reg=region89||ls.active||Object.keys(regions89).find(r=>!(tiers[r]>=5))||'kanto';
  const next=(tiers[reg]||0)+1,tier=preview89||Math.min(next,5);
  const gyms=D.story.chapters.filter(c=>c.league&&c.reg===reg).flatMap(c=>c.gyms);
  const key=planKey89(reg,tier),cacheKey94=memo94.key('league',[541,key,gyms]);
  if(job89?.key!==key){
    stop89();
    const task=job89={key,reg,tier};
    task.result=memo94.get(cacheKey94);
    if(task.result)task.finished=true;
    const done=data=>{
      if(job89!==task||task.finished)return;
      task.finished=true;task.w?.terminate();task.w=null;clearTimeout(task.timer);
      if(data.result&&!data.error)memo94.put(cacheKey94,data.result);
      Object.assign(task,data);if(TAB==='league')render();
    };
    if(!task.finished)try{
      const w=task.w=spawnWorker588('worker.js','league');
      w.onmessage=e=>{if(e.data.result||e.data.error)done(e.data)};
      w.onerror=()=>done({error:'模拟未能完成，请重试'});
      task.timer=setTimeout(()=>done({error:'模拟超时，请重试'}),26000);
      w.postMessage({t:'league89',base:window.PCP_DATA_BASE||'data/',snap:SNAP,gyms,tier,region:reg});
    }catch(_){done({error:'无法启动模拟'})}
  }
  const r=job89.result,active=ls.active,allowed=!!ls.tiers&&!active&&tier===next;
  const pct=v=>v===1?'100%':v>0&&v<.001?'<0.1%':v<1&&v>.999?'>99.9%':+(100*v).toFixed(1)+'%';
  const head=`<section class="card lg89"><div class="lg89line"><strong>联盟精英 · ${regions89[reg]}</strong><small>${next>5?'已通关 Ⅴ':'下一档 '+roman89[next]} · ${gyms.length} 连战</small></div>
    <div class="lg89regions">${Object.entries(regions89).map(([k,n])=>`<button class="chip" data-lg89="${k}" aria-pressed="${reg===k}" ${sending89?'disabled':''}>${n}</button>`).join('')}</div>
    <div class="lg89line"><label>难度 <select id="tier89" ${sending89?'disabled':''}>${roman89.slice(1).map((v,i)=>`<option value="${i+1}" ${tier===i+1?'selected':''}>精英 ${v}${next===i+1?' · 下一档':next>i+1?' · 已过':' · 预演'}</option>`).join('')}</select></label><small>对手 Lv.100</small></div>`;
  if(!r)return head+(job89.error?`<p>${esc(job89.error)}</p><button class="chip" data-retry89>重新模拟</button>`:'<p role="status">正在为整轮连战挑选队员和顺序…</p>')+'</section>';
  const team=r.team.map(u=>SNAP.mons.find(m=>String(m.u)===String(u)));
  const saved=SNAP.eventTeams?.['league:'+reg]||[],same=team.every((m,i)=>String(m.u)===String(saved[i]));
  const weak=r.rows.reduce((a,b)=>a.win<b.win||a.win===b.win&&a.margin<b.margin?a:b);
  if(team[0])advise105((allowed?'首发 ':'预演首发 ')+nm(team[0].i),'先看 '+weak.name+' · 最低单场胜率 '+pct(weak.win));
  const reason=active?'已在挑战中，结束后可换队':!ls.tiers?'等待游戏同步联盟进度':next>5?'本地区已通关，当前为复盘':!allowed?'模拟预览，只有下一档能放队':same?'已按推荐顺序放好':window.parent===window||!window.PCP_TK?'从游戏内打开可直接放队':'';
  return head+`<div class="lg89line"><span>整轮预计 <b>${esc(pct(r.win))}</b>${Number.isFinite(r.turns)?` · 平均 ${r.turns.toFixed(1)} 回合`:''}</span>${r.prev!=null?`<small>${saved.length?'原联盟队':'原冒险队'} ${esc(pct(r.prev))}${Number.isFinite(r.prevTurns)?` · ${r.prevTurns.toFixed(1)} 回合`:''}</small>`:''}</div>
    <div class="lg89team">${team.map((m,i)=>`<div ${member302(m)}><small>${i+1}</small>${sprImg(m.i,m.s)}<span>${m.s?'✨':''}${esc(nm(m.i))}<small>Lv.${m.l} · ${m.r} 阶</small></span></div>`).join('')}</div>
    ${reason?`<p>${reason}</p>`:`<button data-fill89 class="chip lg89fill" ${sending89?'disabled':''}>${sending89?'正在换队…':'放入'+regions89[reg]+'联盟队'}</button>`}
    ${msg89?`<p role="status">${esc(msg89)}</p>`:''}
    <div class="lg89line"><strong>逐场胜率</strong><small>重点 · ${esc(weak.name)}</small></div>
    ${r.rows.map((x,i)=>`<details data-fold="lg89-${reg}-${i}"><summary>${i+1} · ${esc(x.name)}<b style="float:right">${esc(pct(x.win))}</b></summary><p>${gyms[i].team.map(([id])=>esc(nm(id===643&&reg==='unova'&&SNAP.bossNight?644:id))).join(' · ')}</p></details>`).join('')}
    <details data-fold="lg89-info"><summary>配队依据 · 比较了 ${r.checked} 种阵容和顺序</summary>
    <p>同一支队伍连战，每场前恢复。排除占用成员，传说或幻兽合计最多一只，超级进化最多一只。高出档位的阶数仅计 10%。整轮按各场模拟胜率相乘。入围队伍若各场模拟全胜，优先选整轮平均回合更少的。异常状态与游戏实战可能有差异。未解锁地区可预演。</p></details></section>`;
}
pcpAppBus588.on(document,'change',e=>{if(e.target.id==='tier89'){preview89=+e.target.value;msg89='';render()}});
pcpAppBus588.on(document,'click',e=>{
  const b=e.target.closest?.('[data-lg89],[data-retry89],[data-fill89]');if(!b||sending89||TAB!=='league')return;
  msg89='';
  if(b.dataset.lg89){region89=b.dataset.lg89;preview89=0;render();return}
  if(b.hasAttribute('data-retry89')){job89=null;render();return}
  const {reg,tier,key,result}=job89;
  if(!result||!window.PCP_TK||key!==planKey89(reg,tier)||tier!==1+SNAP.league89?.tiers?.[reg]||SNAP.league89.active)return render();
  const mons=result.team.map(u=>SNAP.mons.find(m=>String(m.u)===String(u)));
  sending89='league'+Date.now();
  const ctx={from:'league',teamTarget:'event',region:reg,tier,owner:owner7(),teamKey:'league:'+reg,fp:sending89,size:6};
  window.parent.postMessage({pcp:'set-team',tk:window.PCP_TK,ctx,uids:mons.map(m=>String(m.u)),ids:mons.map(m=>m.i),names:mons.map(m=>nm(m.i))},'*');
  timer89=setTimeout(()=>{sending89='';msg89='未收到游戏确认，请核对联盟队伍';render()},55000);render();
});
pcpAppBus588.on(window,'message',e=>{
  const d=e.data;if(!sending89||e.source!==window.parent||d?.pcp!=='set-team-st'||d.ctx?.fp!==sending89)return;
  msg89=d.msg;if(d.done){clearTimeout(timer89);sending89=''}if(TAB==='league')render();
});

if(!window.__pcpBossCalcHook584){
  window.__pcpBossCalcHook584=1;
  pcpAppBus588.on(document,'click',e=>{
    const btn=e.target.closest?.('[data-open-bosscalc584]');
    if(!btn||!window.PCBossCalc584||!SNAP)return;
    e.stopPropagation();
    const bid=+btn.dataset.openBosscalc584;
    if(bid===493&&!SNAP.client640)return;
    const mode=btn.dataset.arc873Mode||null;
    let team=!mode&&BOSS_LAST_REC?.bid===bid?BOSS_LAST_REC.team:null;
    if(btn.hasAttribute('data-arc873-team')){
      const job=panel417;
      if(job?.id!==493||job.key!==PCMega417.signature(raidSnap878(),493,job.day)){refresh417();return}
      const row=job.rows?.[job.stage];
      if(!row||mode!==(job.stage===5?'chroma':'elite'+(job.stage+1)))return;
      team=row.roster;
    }
    window.PCBossCalc584.openWith(bossCalcCtx584(),bid,mode,team,{samples:btn.hasAttribute('data-arc873-team')?4000:undefined});
    TAB='bosscalc';MAINHTML=null;render();
  });
}
// Consolidated 4.2.0 navigation: 6 daily tabs (3x2), training defaults to Endgame,
// adventure merges AFK收益/巨人一拖五/最近收获 into one hub and embeds Casino into Home.
const {GROUPS,TABLABEL,group2111}=((document)=>{
const GROUPS=[
 ['home','今日',['home','bloc','candy','ug','raids','tower']],
 ['lv','培养',['lv','breed','box']],
 ['dex','收集',['dex','mega','wild','trade']],
 ['farm','冒险',['farm','story']],
 ['rem','设置',['rem']]
];
const TABLABEL={home:'总览',gain:'最近收获',rem:'设置',story:'主线通关',bosses:'传说首领',elite876:'精英收益',league:'联盟精英',box:'我的宝可梦',lv:'终极培养',dex:'图鉴',mega:'超级石',wild:'闪光狙击',breed:'饲育屋',trade:'交换',casino:'游戏城',ug:'地下派遣',raids:'首领与团战',candy:'糖果工厂',tower:'对战塔',bloc:'宝可方块',farm:'手动练级',giant:'巨人洞窟一拖五'};
const group2111=k=>{
  if(k==='bosses'||k==='league'||k==='bosscalc'||k==='elite876'||k==='pad881'||k==='megashiny630')return GROUPS[0];
  if(k==='giant'||k==='gain'||k==='casino')return GROUPS[3];
  return GROUPS.find(g=>g[2].includes(k))||GROUPS[0];
};
document.addEventListener('click',e=>{
  if(!e.isTrusted||!e.target.closest?.('[data-game2111]')||!['casino','home','farm','giant','gain'].includes(TAB))return;
  const note=window.document.querySelector('[data-game-note]');
  if(note)note.textContent='若未打开，请在游戏「活动」中查看游戏城是否已解锁。';
  if(window.parent!==window&&window.PCP_TK)window.parent.postMessage({pcp:'open-casino2111',tk:window.PCP_TK},'*');
});
return {GROUPS,TABLABEL,group2111};
})(pcpAppBus588.document);
TABLABEL.pad881='传说 BOSS 垫层';
function battleHub567(){
  const allLeagueDone=SNAP?.league89?.tiers&&['kanto','johto','hoenn','sinnoh','unova','kalos'].every(r=>(SNAP.league89.tiers[r]||0)>=5);
  const items=[['raids','团战','团体战'],['bosses','首领','传说首领'],['elite876','收益','精英收益'],['bosscalc','试算','胜率计算器'],
    ['megashiny630','闪光攻略','传说超级闪光攻略'],['pad881','垫层','传说 BOSS 垫层'],['league',allLeagueDone?'联盟 ✓':'联盟','联盟精英']];
  const chosen=TAB==='raids'?selected440():null,mega=MEGA_RAID_L.includes(chosen)?chosen:null;
  return `<div class="hub-nav567 battle699" role="group" aria-label="首领与团战">${items.map(([k,label,full])=>
    `<button type="button" data-t="${k}"${k==='megashiny630'&&mega?' data-mega630="'+mega+'"':''} title="${full}" aria-label="${full}" aria-pressed="${TAB===k}">${label}</button>`).join('')}</div>`;
}
function mountElite876(el){
  const owner=PCP.ugOwner(SNAP);
  PCElite876.mount(el,{snap:SNAP,D,C,memo:memo94,name:nm,icon:(id,s)=>sprImg(id,s,'sm'),
    active:()=>TAB==='elite876'&&PCP.ugOwner(SNAP)===owner,
    spawn:()=>spawnWorker588('worker.js','elite876'),base:window.PCP_DATA_BASE||'data/',
    league(reg,t){region89=reg;preview89=t;msg89='';TAB='league';MAINHTML=null;render()},
    calc(bid,mode,team,samples){
      window.PCBossCalc584.openWith(bossCalcCtx584(),bid,mode,team,{samples});
      TAB='bosscalc';MAINHTML=null;render();
    }});
}
pcpAppBus588.on(document,'visibilitychange',()=>{if(document.hidden)window.PCElite876?.stop()});
function selectMega630(bid){
  if(!MEGA_RAID_L.includes(+bid))return;
  BOPEN=String(bid);localStorage.setItem('pcp-bopen',BOPEN);
}
function mountMega630(el){
  const guide=globalThis.PCMegaShinyGuide630;
  if(!guide?.render){el.textContent='攻略还没加载好，请稍后再打开。';return}
  const owner=PCP.ugOwner(SNAP)||'';
  const active=()=>el.isConnected&&TAB==='megashiny630'&&owner===(PCP.ugOwner(SNAP)||'');
  guide.render(el,SNAP,D,C,{
    selectedBid:MEGA_RAID_L.includes(+BOPEN)?Number(BOPEN):73831,
    worker:()=>spawnWorker588('worker.js','mega-guide'),active,
    onSelect:bid=>{if(active())selectMega630(bid)},
    onOpenCalc:(bid,team)=>{
      if(!active()||!window.PCBossCalc584||!MEGA_RAID_L.includes(+bid))return;
      selectMega630(bid);
      window.PCBossCalc584.openWith(bossCalcCtx584(),+bid,'chroma',team,{preview:true});
      TAB='bosscalc';MAINHTML=null;render();
    },
    nm,sprImg
  });
  el._owner630=owner;
}
function mountPad881(){
  const host=document.getElementById('pad881');
  if(!host||!SNAP)return;
  const owner=PCP.ugOwner(SNAP);
  PCPad881.mount(host,{snap:SNAP,D,C,memo:memo94,name:nm,icon:(id,s)=>sprImg(id,s,'sm'),
    active:()=>TAB==='pad881'&&PCP.ugOwner(SNAP)===owner,
    spawn:()=>spawnWorker588('worker.js','pad881'),base:window.PCP_DATA_BASE||'data/',
    calc(r,team){
      window.PCBossCalc584.openWith(bossCalcCtx584(),r.bid,r.shiny?'chroma':'normal',team,{samples:4000});
      TAB='bosscalc';MAINHTML=null;render();
    }});
}
pcpAppBus588.on(document,'visibilitychange',()=>{if(document.hidden)window.PCPad881?.stop();else if(TAB==='pad881')mountPad881()});
function bossCalcCtx584(){
  return {SNAP:raidSnap878(),checkArc878,C,D,SH,PCP,nm,sprImg,monBy,bossPlanFor,bossRule,sizeWorker667:()=>spawnWorker588('worker.js','boss-sizes')};
}
pcpAppBus588.on(document,'visibilitychange',()=>{
  if(document.hidden){
    window.PCBossCalc584?.stopSizes667?.();
    window.PCMegaShinyGuide630?.stop?.();
  }else if(TAB==='megashiny630'&&SNAP)render();
});
function bossCalcPage584(){
  if(!window.PCBossCalc584)return '<section class="card"><h3>🧮 BOSS 胜率计算器</h3><p class="sub">正在打开计算器…</p></section>';
  return window.PCBossCalc584.renderPage(bossCalcCtx584());
}
function farmHub567(){
  const items=[['farm','📈 练级收益'],['giant','⚡ 巨人一拖五'],['gain','📦 最近收获']];
  return `<div class="hub-nav567" role="group" aria-label="练级与收益">${items.map(([k,label])=>
    `<button type="button" data-t="${k}" aria-pressed="${TAB===k}">${label}</button>`).join('')}</div>`;
}
function casino2111(){
  return '<section class="card"><h3>游戏城</h3><p data-casino-wallet>现金　<b></b>　代币　<b></b></p>'+
    '<p>在游戏城的老虎机页查看最优方案、预计用时和升级糖范围。弹珠机和复投选项也在同一处。</p>'+
    '<button type="button" class="primary" data-game2111>打开游戏城</button><p role="status" data-game-note></p>'+
    '<button class="chip" data-t="home">返回规划首页</button> <button class="chip" data-t="farm">练级收益</button></section>';
}
function refreshCasino2111(){
  const wallet=document.querySelector('#main [data-casino-wallet]');
  if(!wallet)return;
  const values=[SNAP.money,SNAP.casino?.coins];
  for(let i=0;i<values.length;i++){
    const el=wallet.children[i],text=Number.isFinite(values[i])?fN(values[i]):'待同步';
    if(el.textContent!==text)el.textContent=text;
  }
}
function targetIndex218(){
  const guides=D.guides||{};
  const list=Object.keys(guides.legends||{}).map(id=>({bid:+id,title:nm(+id)}));
  for(const b of guides.megaRaids||[])list.push({bid:+b.foe,title:b.zh,raid:true});
  for(const b of D.live?.raids||[])if(!list.some(x=>x.bid===+b.mega))list.push({bid:+b.mega,title:nm(+b.mega),raid:true});
  if(guides.world?.boss)list.push({bid:+guides.world.boss,title:'阿尔宙斯'});
  return list;
}
// One task picker shared by every planner tab and the HUD.
function findTask218(training=false){
  if(document.querySelector('dialog[open] [data-tasks]'))return;
  const dialog=sheet2112(training?'这场先练谁？':'找功能');
  dialog.insertAdjacentHTML('beforeend','<input type="search" aria-label="找功能或首领" placeholder="输入功能、首领名或简称"><div class="groups2112"></div><div data-tasks></div>');
  const input=dialog.querySelector('input'),list=dialog.lastElementChild,bar=dialog.querySelector('.groups2112');
  let filter='';
  for(const name of ['全部',...GROUPS.map(g=>g[1])]){
    const btn=document.createElement('button');btn.type='button';btn.textContent=name;
    btn.onclick=()=>{filter=name==='全部'?'':name;input.value='';draw()};
    bar.append(btn);
  }
  const source=[
    ...(SNAP?.client640?[['挑战','阿尔宙斯团战胜率','bosscalc:arceus','阿尔宙斯 团体战 boss 配队 试算 计算器 精英 异色']]:[]),
    ['挑战','传说 BOSS 垫层','pad881','首领 异色 捕获 垫球 球数 最快 速度 20期'],
    ['培养','地下晶洞规划','ug:geodes','至尊 传说 宝石 属性 顺序 开洞 天数 预测'],
    ['培养','地下十队先练谁','ug:roster','晶洞 宝石 过渡 最终 闪光 彩虹'],['培养','对战塔先练谁','tower:train','爬塔'],['培养','练级与升阶顺序','lv','喂糖 潜力'],
    ['挑战','宝可方块 · 培养与配队','bloc','十人队 方块队伍 先练谁 能量方块 宝可梦块'],['挑战','糖果工厂 · 培养与配队','candy','糖工 糖厂 先练谁'],['挑战','对战塔配队','tower','爬塔 24只'],['挑战','阿尔宙斯世界首领','bosses:target-493','世界boss 世界BOSS'],['挑战','首领配队和培养','bosses','传说 boss'],['挑战','精英收益','elite876','劳动所得 精英五阶 头像框 传说宝石 至尊宝石 异色捕获 联盟'],['挑战','BOSS 胜率计算器（自有+借宠调队）','bosscalc','胜率 计算器 借宠 试算 boss 队伍'],['挑战','传说超级闪光攻略','megashiny630','异色捕获 传说超级团体战'],['挑战','团体战配队','raids','团战'],['挑战','地下派遣与收益','ug','探险'],['挑战','主线通关','story','推图'],['挑战','联盟精英','league',''],
    ['饲育屋','闪光亲本补图鉴','breed','生蛋 异色 繁殖'],['饲育屋','孵蛋闪光预测','breed:eggs','孵化器 蛋序 生蛋 闪光蛋'],['饲育屋','多久能喂糖和满级','breed:eta','寄养 黄线'],
    ['饲育屋','互动彩蛋 · 进度与攻略','breed:fun','培育屋 50 开心果 头像框 特效 动画 公园不动 组合'],
    ['收集','闪光狙击','wild','异色'],['收集','指定狙击与自动重置','wild:hunt','洛托姆 双问号'],['收集','狙击战报','wild:results','闪光记录'],['收集','刷超级石','mega','mega 巨石 刷石 mega石'],['收集','查图鉴缺口','dex',''],['活动','交换','trade','npc 心愿'],['活动','游戏城','casino','老虎机 弹珠机 推币机 复投'],['收集','我的盒子','box',''],
    ['挂机','常用功能','home:pilot','自动挂机 挂机与轮班 空闲轮班'],['挂机','手动练级与车头','farm','一拖五 挂机地点'],['挂机','最近收获','gain',''],['挂机','设置','rem','省电']];
  const tasks=source.map(([old,title,to,alias])=>{
    const group=group2111(to.split(':')[0])[1];
    const legacy={home:'冒险',farm:'冒险',gain:'冒险',rem:'冒险',story:'进度',bosses:'进度',league:'进度',box:'队伍',lv:'队伍',breed:'活动',trade:'活动',casino:'活动',ug:'活动',raids:'赛事',tower:'赛事',candy:'赛事',bloc:'赛事'};
    return [group,title,to,[alias,old,legacy[to.split(':')[0]]].filter(Boolean).join(' ')];
  }).sort((a,b)=>GROUPS.findIndex(g=>g[1]===a[0])-GROUPS.findIndex(g=>g[1]===b[0]));
  if(training)tasks.sort((a,b)=>Number(/先练谁|培养/.test(b[1]))-Number(/先练谁|培养/.test(a[1])));
  let bosses;
  function draw(){
    const q=input.value.trim().toLowerCase();list.replaceChildren();list.scrollTop=0;
    for(const b of bar.children)b.setAttribute('aria-pressed',String(b.textContent===(filter||'全部')));
    const words=q.split(/\s+/);
    const matches=t=>words.every(w=>t.toLowerCase().includes(w));
    const rows=tasks.filter(([group,title,,aliases])=>(!filter||group===filter)&&matches(group+' '+title+' '+aliases));
    if(q&&SNAP&&D.boss){
      bosses??=targetIndex218();
      for(const b of bosses)if(+b.bid!==493&&matches(b.title+' '+nm(b.bid)+' 配队 培养 首领 boss')&&words.some(w=>w&&(b.title+' '+nm(b.bid)).toLowerCase().includes(w)))rows.push(['首领',b.title+' · 配队与培养','bosses:target-'+b.bid]);
    }
    let section='',grid;
    for(const [group,title,to] of rows){
      if(group!==section){
        section=group;const h=document.createElement('div');h.textContent=group;h.className='groupTitle2112';
        grid=document.createElement('div');grid.className='groupGrid2112';list.append(h,grid);
      }
      const b=document.createElement('button');b.type='button';b.textContent=title;
      b.dataset.dest2112=to;
      b.onclick=()=>{dialog.close();lastJumpAt=0;pcpJumpTo(to)};grid.append(b);
    }
    if(!rows.length)list.textContent='没有匹配的功能或可挑战首领，试试简称或图鉴名。';
  }
  input.oninput=()=>{filter='';draw()};
  input.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing&&list.querySelectorAll('button').length===1){e.preventDefault();list.querySelector('button').click()}};
  draw();dialog.showModal();
}
pcpAppBus588.on(document,'click',e=>{if(e.target.closest?.('[data-find218]'))findTask218()});
let moving218=0;
for(const name of ['touchmove','wheel','scroll'])pcpAppBus588.on(window,name,()=>{moving218=performance.now()+145},{passive:true});
function anchor218(main){
  const y=window.scrollY,root=document.scrollingElement;
  if(y<2)return null;
  const end=root.scrollHeight-innerHeight-y<=4;
  let el=document.elementFromPoint(innerWidth*.46,innerHeight*.6),selector='',offset=0,index=0;
  while(!end&&el&&el!==main&&main.contains(el)){
    for(const attr of ['id','data-fold','data-bo','data-uid','data-st-jump','data-pcp']){
      const v=el.getAttribute(attr);if(!v)continue;
      selector='['+attr+'="'+CSS.escape(v)+'"]';break;
    }
    if(selector){index=Array.prototype.indexOf.call(main.querySelectorAll(selector),el);offset=el.getBoundingClientRect().top;break}
    el=el.parentElement;
  }
  return ()=>{
    const current=selector&&main.querySelectorAll(selector)[index];
    const target=end?root.scrollHeight-innerHeight:current?window.scrollY+current.getBoundingClientRect().top-offset:y;
    if(Math.abs(target-window.scrollY)>1)window.scrollTo({top:target,behavior:'instant'});
  };
}

// The navigation has five fixed groups. Keep at most one row per group.
// There are no snapshot objects, listeners or account-specific labels here.
const navRows220=new Map();
let navState220='',navStory220=false;
function subTab220(tab){
  const [group,,tabs]=group2111(tab);
  return tabs.includes(tab)?tab:group==='home'?'raids':group;
}
function selectNav220(row,selected){
  for(const button of row.children){
    const active=button.dataset.t===selected;
    if(button.classList.contains('on')===active)continue;
    button.classList.toggle('on',active);
    if(active)button.setAttribute('aria-current','page');
    else button.removeAttribute('aria-current');
  }
}
function refreshNav220(){
  const tabs=$('#tabs'),group=group2111(TAB);
  const done=group[0]==='farm'&&!!SNAP?.story?.badges?.includes('Maître Kalos');
  if(navState220===TAB&&navStory220===done&&tabs.firstElementChild){refreshMark220();return false}
  let bar=tabs.firstElementChild;
  if(!bar||!bar.classList.contains('main-tabs')||bar.childElementCount!==GROUPS.length){
    navRows220.clear();
    tabs.innerHTML=navHtml();
    bar=tabs.firstElementChild;
  }
  selectNav220(bar,group[0]);
  let row=bar.nextElementSibling;
  if(row&&row.dataset.group86!==group[0]){row.remove();row=null}
  if(group[2].length>1){
    if(!row){
      row=navRows220.get(group[0]);
      if(row)tabs.appendChild(row);
      else{bar.insertAdjacentHTML('afterend',navHtml(true));row=bar.nextElementSibling}
    }
    navRows220.set(group[0],row);
    selectNav220(row,subTab220(TAB));
    if(group[0]==='farm'){
      const story=row.querySelector('[data-t=story]'),label=done?'主线(已通)':'主线';
      if(story&&story.textContent!==label)story.textContent=label;
    }
  }
  refreshMark220();
  navState220=TAB;navStory220=done;
  return true;
}
function refreshMark220(){
  const el=document.querySelector('#tabs [data-ug-mark]');
  if(!el)return;
  const mark=ugTabMark();
  if(el._mark220!==mark){
    el.textContent=mark.includes('bad')?'!':mark.includes('ok')?'✓':mark?'•':'';
    el.title=mark?'地下派遣 · '+mark.replace(/<[^>]*>/g,'').trim():'';
    el._mark220=mark;
  }
}
// Navigation keeps the text label and a single button target.
const groupPaths767={
  home:'M4 5h16v16H4zM4 10h16M8 3v4m8-4v4m-8 8 3 3 5-5',
  lv:'M4 19V9m5 10V4m5 15v-7m5 7V7M3 21h18',
  dex:'M6 3h13a1 1 0 0 1 1 1v16H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2ZM4 18a2 2 0 0 1 2-2h14M9 7h7m-7 4h4',
  farm:'M12 2a10 10 0 1 1 0 20 10 10 0 1 1 0-20ZM16 8l-2.5 5.5L8 16l2.5-5.5Z',
  rem:'M3 6h3m4 0h11M3 12h11m4 0h3M3 18h3m4 0h11M6 6a2 2 0 1 0 4 0 2 2 0 1 0-4 0M14 12a2 2 0 1 0 4 0 2 2 0 1 0-4 0M6 18a2 2 0 1 0 4 0 2 2 0 1 0-4 0'
};
function navHtml(subOnly=false){
  const group=group2111(TAB);
  const kalosDone=!!SNAP?.story?.badges?.includes('Maître Kalos');
  const short={home:'总览',farm:'手动练级',story:kalosDone?'主线(已通)':'主线',raids:'首领团战',box:'盒子',lv:'终极培养',ug:'地下',bloc:'宝可方块',candy:'糖果工厂'};
  const btn=(k,label,active,title,extra='')=>'<button type="button" data-t="'+k+'" aria-label="'+title+'" title="'+title+'" class="'+(active?'on':'')+'"'+(active?' aria-current="page"':'')+'>'+label+extra+'</button>';
  const activeSub=subTab220(TAB);
  const sub=group[2].map(k=>btn(k,short[k]||TABLABEL[k],k===activeSub,TABLABEL[k])).join('');
  const rail=group[2].length>1?'<div class="subtabs" data-group86="'+group[0]+'" style="--nav-count699:'+group[2].length+'">'+sub+'</div>':'';
  if(subOnly)return rail;
  const icon=k=>'<svg aria-hidden="true" focusable="false" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><path d="'+groupPaths767[k]+'"/></svg>';
  const main=GROUPS.map(g=>btn(g[0],icon(g[0])+g[1],g===group,g[1],g[0]==='home'?'<span data-ug-mark></span>':'')).join('');
  return '<div class="main-tabs">'+main+'</div>'+rail;
}
pcpAppBus588.on(document,'click',e=>{
  if(!e.target.closest?.('[data-pilot-jump105]'))return;
  let tries=0;
  const find=()=>{
    if(TAB!=='home')return;
    const panel=document.querySelector('#main .cockpit7');
    if(panel)panel.scrollIntoView({block:'start'});
    else if(++tries<12)requestAnimationFrame(find);
  };
  requestAnimationFrame(find);
});
function storyFh(h){if(h==null||!isFinite(h))return '—';if(h<1/60)return '不到 1 分钟';if(h<1)return Math.max(1,Math.round(h*60))+' 分钟';const hr=Math.floor(h),m=Math.round((h-hr)*60);return hr+' 小时'+(m?m+' 分':'')}
let storyReadyKey='';
pcpAppBus588.on(document,'click',e=>{
  const b=e.target.closest?.('[data-story-ready]');
  if(!b)return;
  storyReadyKey=b.dataset.storyReady;
  STORY_SETMSG=null;render();
});
// Long calculations stay out of the rendering path and are tied to the
// trainer, roster and selected fight, including when a save refreshes mid-run.
let gate7=.8,mode7='smart',job7=null,flash7=null,route7=null,duel7=null,err7='',choice7=null;
let ownerMemo210;
const owner7=()=>{
  const seed=SNAP?.seed;
  if(!seed)return null;
  if(ownerMemo210?.id===seed.id&&ownerMemo210?.since===seed.since&&ownerMemo210)return ownerMemo210.value;
  const value=PCP.ugOwner(SNAP);
  ownerMemo210={id:seed.id,since:seed.since,value};return value;
};
const prefix7=()=>owner7()+'|'+SNAP.story?.unlocked;
function key7(sel){return prefix7()+'|'+sel.key+'|'+gate7+'|'+C.storyRoster(SNAP).scope}
function stop7(){
  if(!job7)return;
  clearTimeout(job7.timer);job7.worker.terminate();job7=null;
}
function compute7(kind){
  stop7();err7='';
  const sel=kind==='flash'?null:storySelectedItem(storyTargetList(),PCP.storyState(SNAP,D.story,D.live));
  const key=sel?key7(sel):prefix7();
  const args={t:'seven',base:window.PCP_DATA_BASE||'data/',snap:SNAP,kind,gate:gate7};
  const start=performance.now(),sig=kind==="flash"?flashSig7():null;
  if(kind==='flash'){
    flash7=null;
    const eggs=[...familyIndex().families.values()].filter(f=>f.parents.some(m=>m.s)).flatMap(f=>f.ids);
    Object.assign(args,{mode:mode7,queue:WQUEUE,eggs});
  }else if(kind==='route'){
    const cs=D.story.chapters;
    let targets=cs.filter(c=>c.reg===sel.target.reg&&c.i>=sel.target.ch).flatMap(c=>c.gyms.map(g=>({...g,ch:c.i,reg:c.reg,league:c.league,
      badges:[...new Set([...(SNAP.story?.badges||[]),...cs.filter(a=>a.i<c.i).flatMap(x=>x.gyms.map(y=>y.badge)).filter(Boolean)])]})));
    const first=targets.findIndex(t=>t.ch===sel.target.ch&&t.leader===sel.target.leader);
    if(first<0)throw Error('target');
    targets=targets.slice(first);
    if(route7?.key!==key||route7.rows.length===targets.length||route7.rows.at(-1)?.pass===false)
      route7={key,rows:[],total:targets.length};
    Object.assign(args,{targets,rows:route7.rows.slice()});
  }else{
    if(!choice7||choice7.key!==key)return;
    duel7=null;
    Object.assign(args,{target:sel.target,team:choice7.team,levels:choice7.levels});
  }
  const stamp=kind==='flash'?null:memo94.key(kind,[key,args.targets,args.target,args.team,args.levels,SNAP.story,SNAP.training,SNAP.team,SNAP.buddy,SNAP.autoSwitch,SNAP.bossNight,SNAP.bossWeather,SNAP.dexShiny,SNAP.dexCaught,SNAP.mons.map(m=>[m.u,m.i,m.l,m.r,m.s,m.b,m.taste,m.w,m.link89,m.c,m.o,m.x])]);
  const previous=stamp&&memo94.get(stamp);
  if(previous){
    if(kind==='route')Object.assign(route7,previous);
    else duel7={...previous,key,order:key+'|'+JSON.stringify([args.team,args.levels])};
    render();return;
  }
  let worker;
  try{worker=spawnWorker588('worker.js','story')}catch(e){report588('story.spawn',e);err7='无法启动计算，请重试';render();return}
  const job=job7={kind,worker,tab:TAB,key};
  const finish=(result,why)=>{
    if(job7!==job)return;
    stop7();
    if(why)err7=why;
    if(result){
      const meta={key,ms:Math.round(performance.now()-start),...result};
      if(kind==='flash')flash7={...meta,sig,when:Date.now(),from:args.snap.wildN};
      if(kind==='duel')duel7={...meta,order:key+'|'+JSON.stringify([args.team,args.levels])};
      if(kind==='route')Object.assign(route7,meta);
      if(kind==='route'&&result.rows?.length===args.targets.length&&result.rows.every(row=>row.pass))memo94.put(stamp,result);
      if(kind==='duel'&&result.trials?.length===args.team.length*2)memo94.put(stamp,result);
    }
    render();
  };
  job.timer=setTimeout(()=>finish(null,'本轮达到时限，已保留完整战报。'),28500);
  worker.onmessage=({data:m})=>{
    if(job7!==job)return;
    if(m.t==='checkpoint'){
      route7.rows.push(m.row);
      const el=document.getElementById('route-count');
      if(el)el.textContent=route7.rows.length+' / '+route7.total;
    }
    if(m.t==='sevenDone')finish(m.result);
    if(m.t==='fail')finish(null,'计算中断，请用当前进度重新规划。');
  };
  worker.onerror=worker.onmessageerror=()=>finish(null,'后台计算不可用，请刷新重试。');
  try{worker.postMessage(args)}catch(e){report588('story.send',e);finish(null,'发送计算任务失败，请重试');return}render();
}
const pct7=x=>Number.isFinite(x)?+(100*x).toFixed(1)+'%':'—';
function flashSig7(){return JSON.stringify([WQUEUE.updatedAt,SNAP.huntCapture,SNAP.buffs?.shiny,SNAP.buffs?.capture,SNAP.linkSide,SNAP.wildGifts])}
function flashCard7(){
  const f=flash7?.key===prefix7()?flash7:null,rows=f?.rows||[];
  const fresh=f&&f.sig===flashSig7()&&Date.now()-f.when<60000&&SNAP.wildN>=f.from;
  const have=PCP.shinyOwned(SNAP),reserved=new Set(WQUEUE.items.map(i=>i.at));
  const open=rows.filter(x=>!reserved.has(x.at)&&x.at>=SNAP.wildN&&!have.has(x.formId));
  const mode={smart:'综合',queue:'仅队列',dex:'补图鉴',rare:'千分之一以下及特殊目标',forms:'多形态',fast:'近期优先',power:'种族值'};
  return `<section class="v7-panel"><div class="v7-line"><strong>跨地区排期</strong><small>未来 20 期</small></div>
  <div class="v7-bar"><select id="v7-mode" aria-label="排期策略">${Object.entries(mode).map(([k,v])=>'<option value="'+k+'" '+(mode7===k?'selected':'')+'>'+v+'</option>').join('')}</select>
  <button data-seven="flash" ${job7?'disabled':''}>${job7?'计算中…':f?'重新排期':'生成排期'}</button></div>
  <small>按当前树果效果预测，不额外吃果。保留已排期数，每种缺失异色只选一次。</small>
  ${err7?'<p>'+esc(err7)+'</p>':''}
  ${f?`<p>${f.blocked?'请打开异色捕获并同步进度':open.length+' 只可加入 · '+f.ms+' 毫秒 · '+(f.timed?'按实测速度推算':'按当前天气预览')}</p>
    ${open.length?`<button data-seven="apply" ${fresh?'':'disabled'}>${fresh?'加入空闲期数':'预览过期，请重新排期'}</button><ol class="v7-scroll">${open.map(x=>`<li><b>${esc(wildName(x.formId))}</b> · ${x.cost8?.grade||x.rarity+' 分'} · 还差 ${x.at-SNAP.wildN+1} 只
    <small>${esc(x.label)} · 第 ${x.part} 段${x.phase?" · "+esc(wildConditions(x.phase,x.wx,x.indoor)):""}${x.restriction?" · "+esc(x.restriction):""}${x.stage<1?' · 形态概率 '+pct7(x.stage):''}</small>
    ${x.alternates.length?'<small>备选 '+x.alternates.map(i=>esc(wildName(i))).join('、')+'</small>':''}</li>`).join('')}</ol>`:''}`:''}</section>`;
}
function routeCard7(sel){
  const key=key7(sel),r=route7?.key===key?route7:null;
  const rows=r?.rows||[],counts=new Map();
  for(const x of rows)if(x.pass)for(const m of x.members)counts.set(m.u,{i:m.i,n:(counts.get(m.u)?.n||0)+1});
  const core=[...counts.values()].sort((a,b)=>b.n-a.n).slice(0,4);
  return `<section class="v7-panel"><div class="v7-bar">${[[.65,'极速 65%'],[.8,'均衡 80%'],[.95,'稳定 95%']].map(([v,t])=>'<button aria-pressed="'+(v===gate7)+'" data-gate7="'+v+'">'+t+'</button>').join('')}</div>
    <div class="v7-line"><button data-seven="route" ${job7?'disabled':''}>${job7?.kind==='route'?'逐场复核中…':r&&rows.length<r.total&&rows.at(-1)?.pass!==false?'继续推演':'规划本地区'}</button><span id="route-count">${r?rows.length+' / '+r.total:''}</span></div>
    <details class="ex86" data-fold="story86"><summary>规划条件</summary><small>只用当前盒子，逐场继承训练等级，优先保留原队。联盟固定阵容，按各关等级上限设目标。每场满血单独模拟，实际若无法中途补级需提前练好。</small></details>
    ${err7?'<p>'+esc(err7)+'</p>':''}
    ${rows.length?`<details data-fold="v7-road"><summary>${rows.filter(x=>x.pass).length} 场达标 · 换入 ${rows.filter(x=>x.pass).reduce((a,x)=>a+x.swaps,0)} 只次 · 展开路线</summary>
    <p>出场最多 · ${core.map(x=>esc(nm(x.i))+' '+x.n+' 场').join('、')||'待补强'}</p>
    <ol class="v7-scroll">${rows.map(x=>`<li><b>${esc(x.leader)} · ${pct7(x.win)}</b> ${x.pass?(x.extra?'补 '+x.extra+' 级':'免练'):'复核未达标，先补强'}${x.hours?' · 约 '+storyFh(x.hours):''}
    <small>${x.members?.map(y=>esc(nm(y.i))+y.l).join('、')||'无达标组合'}</small>
    ${!x.pass&&x.evolve?.length?'<p>可先进化再重算 · '+x.evolve.map(([a,b,l])=>esc(nm(a))+' '+l+' 级 → '+esc(nm(b))).join('、')+'</p>':''}</li>`).join('')}</ol></details>`:''}</section>`;
}
function duelCard7(sel,team,levels){
  const key=key7(sel)+'|'+JSON.stringify([team,levels]);
  choice7={team,levels,key:key7(sel)};
  const r=duel7?.key===key7(sel)&&duel7.order===key?duel7:null;
  return `<details class="why" data-fold="v7-duel"><summary>对比首发与自动换人</summary>
    <button data-seven="duel" ${job7?'disabled':''}>${job7?'复算中…':'按目标等级复算'}</button>
    ${r?'<small>已测 '+r.trials.length+' 组 · '+r.ms+' ms</small>':''}
    ${r?r.trials.map((x,i)=>'<p>'+(i===0?'★ ':'')+esc(nm(x.ids[0]))+'首发 · 自动换人'+(x.auto?'开':'关')+' · '+Math.round(x.n*x.win)+' / '+x.n+' 胜</p>').join(''):''}
    <small>轮换全队首发，优先显示胜率最高的组合。每组用相同的 120 个新随机序列，不改游戏设置。</small></details>`;
}
pcpAppBus588.on(document,'change',e=>{
  if(e.target.id==='v7-mode'){mode7=e.target.value;stop7();flash7=null;render()}
});
pcpAppBus588.on(document,'click',e=>{
  const b=e.target.closest?.('[data-seven],[data-gate7]');if(!b||!SNAP||b.disabled)return;
  if(b.dataset.gate7){
    gate7=+b.dataset.gate7;document.documentElement.style.setProperty('--gate7',gate7*100+'%');stop7();err7='';STORY_LAST_REC=null;storyReadyKey='';scheduleVisible(true);render();return;
  }
  if(b.dataset.seven==='apply'){
    if(flash7?.key!==prefix7()||flash7.sig!==flashSig7()||Date.now()-flash7.when>=60000||SNAP.wildN<flash7.from||SNAP.huntCapture===false){flash7=null;render();return}
    const {q,added}=PCP.appendPlan(WQUEUE,SNAP,D.wild,flash7.rows);
    if(added)commitWildLockQueue(q,{toast:'已补入 '+added+' 期'});
    flash7=null;render();return;
  }
  try{compute7(b.dataset.seven)}catch(_){stop7();err7='计算未启动，请重新同步。';render()}
});

let STORY_SOLO=false,STORY_TID='',STORY_SETMSG=null,STORY_SETTIMER=0,STORY_LAST_REC=null;
function storyTargetList(){return (PCP.storyTargets&&D.story)?PCP.storyTargets(D.story,SNAP,D.live):[]}
function storyDefaultKey(list,st){
  if(!list||!list.length)return '';
  if(st&&!st.cleared){
    const cur=list.find(it=>it.current)||list.find(it=>!it.cleared);
    if(cur)return cur.key;
  }
  const champ=list.find(it=>it.isFinalChampion);
  return (champ||list[list.length-1]).key;
}
function storySelectedItem(list,st){
  const items=list||storyTargetList();if(!items.length)return null;
  const state=st!==undefined?st:PCP.storyState(SNAP,D.story,D.live);
  if(STORY_TID){const hit=items.find(it=>it.key===STORY_TID);if(hit)return hit}
  const defK=storyDefaultKey(items,state);
  return items.find(it=>it.key===defK)||items[0];
}
function storyFormatCopy(rec){
  if(!rec||!rec.team||!rec.team.length)return '';
  const head='主线推荐队伍（'+(rec.label||'')+'）：';
  const lines=rec.team.map((m,i)=>`${i+1}. ${nm(m.i)}（${m.l}级${rec.levels?.[i]>m.l?' → '+rec.levels[i]+'级':''} · ${m.r||0}阶${m.s?' · 异色':''}）`);
  return head+'\n'+lines.join('\n');
}
function armStorySetTimer(t0){
  clearTimeout(STORY_SETTIMER);
  STORY_SETTIMER=setTimeout(()=>{
    if(STORY_SETMSG&&STORY_SETMSG.t===t0&&!STORY_SETMSG.done){
      STORY_SETMSG={t:Date.now(),done:true,ok:false,m:'⚠️ 27 秒没收到游戏页的回应，请核对当前队伍。请刷新游戏页后再试，或点「复制队伍名单」对照手动换。'};
      const mm=document.getElementById('pcp-story-setmsg');if(mm)mm.textContent=STORY_SETMSG.m;
    }
  },27000);
}
if(!window.__pcpStoryHooked){
  window.__pcpStoryHooked=1;
  pcpAppBus588.on(document,'change',e=>{
    const sel=e.target&&e.target.id==='story-tgt'?e.target:null;if(!sel)return;
    stop7();STORY_SOLO=false;STORY_TID=sel.value;STORY_SETMSG=null;clearTimeout(STORY_SETTIMER);
    scheduleVisible(true);render();
  });
  pcpAppBus588.on(document,'click',e=>{
    const mode=e.target.closest?.('[data-story-training]');
    if(mode){
      storyReadyKey='';STORY_SOLO=mode.dataset.storyTraining==='solo';STORY_SETMSG=null;scheduleVisible(true);
      render();return;
    }
    const prev=e.target.closest&&e.target.closest('#story-prev');
    const next=e.target.closest&&e.target.closest('#story-next');
    if(prev||next){
      const list=storyTargetList();if(!list.length)return;
      const cur=storySelectedItem(list);const idx=cur?list.findIndex(x=>x.key===cur.key):0;
      const ni=prev?Math.max(0,idx-1):Math.min(list.length-1,idx+1);
      if(ni!==idx){stop7();STORY_TID=list[ni].key;STORY_SETMSG=null;clearTimeout(STORY_SETTIMER);scheduleVisible(true);render()}
      return;
    }
    const cpb=e.target.closest&&e.target.closest('#pcp-story-copy');
    if(cpb){
      teamCopy223('story',STORY_LAST_REC,storyFormatCopy(STORY_LAST_REC),()=>STORY_LAST_REC);
      return;
    }
    const stb=e.target.closest&&e.target.closest('#pcp-story-setteam,#pcp-story-roam-follow223');
    if(stb){
      const rec=STORY_LAST_REC;const m=document.getElementById('pcp-story-setmsg');
      if(STORY_SETMSG&&!STORY_SETMSG.done)return;
      const follow=stb.id==='pcp-story-roam-follow223';
      if((roam219&&rec?.tid!=='roam'+roam219)||(follow&&!roam219)){render();return}
      if(rec&&(rec.owner219&&rec.owner219!==PCP.ugOwner(SNAP)||rec.scope!==C.storyRoster(SNAP).scope)){render();return}
      if(!rec||!rec.uids||!rec.uids.length){if(m)m.textContent='⚠️ 还没有生成主线推荐队伍。';return}
      if(window.parent===window){
        STORY_SETMSG={t:Date.now(),done:true,ok:false,m:'⚠️ 在游戏页里打开规划器才能一键换队；可先点「复制队伍名单」对照手动换。'};
        if(m)m.textContent=STORY_SETMSG.m;return;
      }
      const t0=Date.now();
      STORY_SETMSG={t:t0,done:false,ok:false,m:'⏳ 正在打开游戏「队伍」界面，按出战顺序换队…'};
      if(m)m.textContent=STORY_SETMSG.m;
      try{window.parent.postMessage({pcp:'set-team',tk:window.PCP_TK||'',uids:rec.uids,ids:rec.ids,names:rec.names,ctx:{from:'story',owner219:rec.owner219,tid:rec.tid,label:rec.label,levels:rec.team.map(m=>m.l),ranks:rec.team.map(m=>m.r||0),autoSwitch:SNAP.training?.autoSwitch,front:SNAP.story?.unlocked,follow222:follow,autoTeam224:follow===true&&document.getElementById('roam-auto224')?.checked===true,berry222:follow&&document.getElementById('pcp-roam-berry222')?.checked===true}},'*')}catch(e){report588('bridge.story',e)}
      auditRecord7({kind:'story',ch:rec.ch,label:rec.label,id:'s'+rec.tid});
      armStorySetTimer(t0);
    }
  });
  pcpAppBus588.on(window,'message',e=>{
    if(e.source!==window.parent||!e.data||e.data.pcp!=='set-team-st')return;
    const d=e.data,m=document.getElementById('pcp-story-setmsg');
    if(d.ctx?.from==='boss')return;
    if(d.done){
      clearTimeout(STORY_SETTIMER);
      STORY_SETMSG={t:Date.now(),done:true,ok:!!d.ok,m:(d.ok?'✅ ':'⚠️ ')+(d.msg||(d.ok?'换队完成':'换队未完成'))};
      if(m)m.textContent=STORY_SETMSG.m;
    }else{
      const t0=Date.now();
      STORY_SETMSG={t:t0,done:false,ok:false,m:'⏳ '+(d.msg||'换队中…')};
      if(m)m.textContent=STORY_SETMSG.m;
      armStorySetTimer(t0);
    }
  });
}
// Estimate only with experience observed on the same chapter, in the
// same slots, without candy consumption. Do not extrapolate endgame XP.
function storyObservedEta(team,levels){
  const ch=SNAP.story?.chapter,history=currentLog889(window.PCP_XPLOG)?.s;
  if(!history?.length||ch==null||!team.every((m,i)=>SNAP.team?.[i]===m.u))return null;
  const rows=[];
  for(let i=history.length-1;i>=0;i--){
    const row=history[i];
    if(row.ch!==ch||!team.every((m,j)=>row.team?.[j]===m.u))break;
    rows.push(row);
  }
  if(rows.length<3)return null;
  const log={s:rows.reverse()},mult=C.regionXpMult(D.live?.ch?.[ch]?.[1]);
  let hours=0;
  for(let i=0;i<team.length;i++){
    const m=team[i];
    if(levels[i]<=m.l)continue;
    const measured=C.measure(log,m.u,Date.now(),6,mult);
    if(!measured.ok||!(measured.rate>0))return null;
    hours=Math.max(hours,C.xpTo(m,levels[i],mult)/measured.rate);
  }
  return hours>0?{hours,place:'按本章实测速率'}:null;
}
let recruitMemo;
function storyRecruitCard(target,team,roster){
  const now=Date.now(),front=SNAP.story?.unlocked,W=D.wild;
  if(!Number.isInteger(front)||!W?.ch||!team.length)return '';
  const key=JSON.stringify([roster.scope,team.map(m=>m.u),target.ch,target.leader,Math.floor(now/60000),SNAP.buffs,SNAP.wildGifts,SNAP.roam]);
  if(recruitMemo?.key===key)return recruitMemo.html;
  const owned=new Set(SNAP.mons.map(m=>+m.i)),rows=new Map();
  const phase=PCP.wildPhaseAt(now),ctx=PCP.wildBuffCtx({W,now,buffs:SNAP.buffs,dexHere:SNAP.dexHere,linkSide:SNAP.linkSide});
  for(const ch of W.ch){
    if(ch.i>front||roster.to&&((ch.reg===roster.to)!==(roster.side==='to')))continue;
    for(const rt of ch.routes||[]){
      if(!rt.wild||!PCP.wildRouteActive(rt,now))continue;
      const sky=PCP.wildSky(ch.i,rt.nm,rt.indoor,now,SNAP.roam,D.wx);
      const pool=PCP.wildPoolOf(rt,phase,sky,ch.reg,now,ctx,SNAP.wildGifts,W);
      const total=pool.reduce((n,r)=>n+r.w,0);
      for(const r of pool){
        if(!r.id||owned.has(r.id)||!(r.w>0)||!D.species.sp[r.id])continue;
        const share=r.w/total;
        if(!rows.has(r.id)||share>rows.get(r.id).share)rows.set(r.id,{id:r.id,share,ch:ch.i,place:ch.label+' · '+(rt.zh||rt.nm)});
      }
    }
  }
  const options=C.storyRecruits(rows.values(),team,target,SNAP,C.shinyCtx(SNAP));
  const html=options.length?`<section class="card"><h3>🌿 可以先去抓</h3>
    <p class="sub">按已解锁地图和当前时段、天气筛选。补到对手等级再比较，未加入换队名单。</p>
    ${options.map(r=>`<p>${sprImg(r.id,false,'sm')} <b>${esc(nm(r.id))}</b> · 练到 ${r.level} 级 · 小样本胜率约提高 ${Math.round(r.gain*100)} 个百分点<br>${esc(r.place)} ${travelButton(r.ch)}</p>`).join('')}</section>`:'';
  recruitMemo={key,html};return html;
}
pcpAppBus588.on(window,'pcp-story-preview',()=>{if(TAB==='story'&&!document.hidden)render()});
let roam219=0,roamCache219;
let press225=null,defer225=false;
function release225(){
  if(!press225)return;
  clearTimeout(press225.timer);press225=null;
  if(defer225){defer225=false;render()}
}
pcpAppBus588.on(document,'pointerdown',e=>{
  if(!e.isPrimary||!e.target.closest?.('button[data-roam219]'))return;
  press225={id:e.pointerId,timer:setTimeout(release225,1200)};
},true);
pcpAppBus588.on(document,'pointerup',e=>{if(press225?.id===e.pointerId)setTimeout(release225,80)},true);
pcpAppBus588.on(document,'pointercancel',release225,true);
pcpAppBus588.on(window,'blur',release225);

const targets219=[243,244,245,380,381,481,641,642];
pcpAppBus588.on(document,'click',e=>{
  const el=e.target.closest?.('[data-roam219]');
  if(!el||TAB!=='story')return;
  roam219=+el.dataset.roam219;defer225=false;release225();
  STORY_SETMSG=null;render();
});
function storyModes219(){
  const tabs='<section class="card"><h3>主力配队</h3><div class="story-actions" style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr))">'+[0,...targets219].map(id=>'<button type="button" class="story-copybtn" data-roam219="'+id+'" aria-pressed="'+(id===roam219)+'" '+(id===roam219?'disabled':'')+'>'+(id?esc(nm(id)):'道馆与联盟')+'</button>').join('')+'</div></section>';
  if(!roam219)return tabs+storyPage();
  STORY_LAST_REC=null;
  const roster=roamRoster223(),owner219=PCP.ugOwner(SNAP);
  if(!roster.valid)return tabs+'<p>等待地区同步</p>';
  const key=JSON.stringify([owner219,roam219,roster.scope]);
  if(key!==roamCache219?.key)roamCache219={key,team:C.roamTeam219(roster.pool,roam219,C.shinyCtx(SNAP))};
  const team=roamCache219.team,label='游走 · '+nm(roam219);
  if(team.length===6)STORY_LAST_REC={owner219,scope:roster.scope,tid:'roam'+roam219,label,team,uids:team.map(m=>String(m.u)),ids:team.map(m=>m.i),names:team.map(m=>nm(m.i))};
  return tabs+'<section class="card"><h3>'+esc(label)+'</h3><p>按 100 级、4 倍体力、0.6 倍威力估算攻防，未计临时天气。换队会替换当前主力，不会自动追踪或开战。</p><ol>'+team.map(m=>'<li>'+(m.s?'异色 ':'')+esc(nm(m.i))+' · Lv.'+m.l+'</li>').join('')+'</ol>'+(STORY_LAST_REC?'<div class="story-actions"><button type="button" class="story-setbtn" id="pcp-story-setteam">⚡ 放入冒险主队</button><button type="button" class="story-copybtn" id="pcp-story-copy">复制队伍名单</button></div>'+teamCopyHtml223('story',STORY_LAST_REC)+(PCP.roamTarget222(SNAP,roam219)?'<div class="story-actions"><button type="button" class="story-setbtn" id="pcp-story-roam-follow223">换队并追踪游走（持续）</button></div><label><input type="checkbox" id="roam-auto224" '+(roamAuto224?'checked':'')+'> 追踪时自动换回推荐队</label><br><label><input type="checkbox" id="pcp-roam-berry222" '+(roamBerryPref222?'checked':'')+'> 自动使用游走树果</label><p class="sub">主动开启后未捕获自动重开或跟图，抓到后停止。自动操作有账号风险。</p>':''):'本地区可用成员不足六只')+'<p id="pcp-story-setmsg">'+esc(STORY_SETMSG?.m||'')+'</p></section>';
}
function storyPage(){
  STORY_LAST_REC=null;
  const x=PCP.storyState(SNAP,D.story,D.live);
  if(!x)return '<section class="card"><h3>主线通关</h3><p>正在等待游戏同步主线进度。</p></section>';
  const list=storyTargetList();
  if(!list.length)return '<section class="card"><h3>主线通关</h3><p>当前存档没有可用的道馆或联盟目标。</p></section>';
  const sel=storySelectedItem(list,x);
  const selIdx=list.findIndex(it=>it.key===sel.key);
  const tgt=sel.target;
  const where=x.cleared?'可任选道馆、四天王或冠军模拟配队':(x.activity?'当前正在其他活动':x.nodeLabel?'当前节点：'+x.nodeLabel:x.here?'正在推进此章节':'当前正在其他章节');
  const stage=sel.current?'当前挑战':sel.cleared?'已通关':'预览';
  let head=`<section class="card story-head-card">
  <small>模拟范围为道馆与联盟。反派队员和卡洛斯混混有独立阵容，不能用当地野生池估算。</small>
  <div class="st-line"><b>主线战斗</b><span>${esc(sel.regZh)} · 第 ${sel.chNo} 章</span><strong>${stage}</strong></div>
  <div class="story-picker"><button type="button" aria-label="上一个" id="story-prev" class="story-nav-btn" ${selIdx<=0?'disabled':''}>‹</button><select id="story-tgt" aria-label="选择主线章节与道馆目标">${list.map(it=>{
    const mark=it.current?'★ 当前 · ':it.cleared?'✓ ':'';
    return `<option value="${esc(it.key)}"${it.key===sel.key?' selected':''}>${esc(it.key===sel.key?(it.leaderZh===it.nameZh?it.nameZh:it.leaderZh+' · '+it.nameZh):mark+it.label)}</option>`;
  }).join('')}</select><button type="button" aria-label="下一个" id="story-next" class="story-nav-btn" ${selIdx>=list.length-1?'disabled':''}>›</button></div>
  <details class="st-opponent"><summary>对手 ${tgt.team.length} 只 · ${tgt.double?'双打':'单打'} · 最高 ${Math.max(...tgt.team.map(x=>x[1]))} 级${tgt.type?' · '+esc(TYPEZ[String(tgt.type).toLowerCase()]||tgt.type):''}</summary>
  <p>${tgt.team.map(([id,lv])=>esc(nm(id))+' '+lv+' 级').join('、')} · 强度 ×${(1.3*(+tgt.power||1)).toFixed(2)}</p></details>
  ${!sel.current||x.activity?'<p class="sub">'+(x.cleared?'':esc(x.label)+' · ')+esc(where)+'</p>':''}</section>`;
  head+=routeCard7(sel);
  const roster=C.storyRoster(SNAP);
  if(!roster.valid)return head+'<section class="card">等待游戏同步地区信息。</section>';
  if(roster.to){
    const regionName=({kanto:'关都',johto:'城都',hoenn:'丰缘',sinnoh:'神奥',unova:'合众',kalos:'卡洛斯'})[roster.to]||'新地区';
    head+='<p class="sub">'+(roster.side==='to'?regionName+'获得':'原地区')+' · 可用 '+roster.pool.length+' 只</p>';
  }
  if(!roster.pool.length)return head+'<section class="card">当前地区暂无可出战的宝可梦。</section>';
  if(!roster.to)head+='<p class="sub">当前可选 '+roster.pool.length+' 只 · 排除培育屋、地下和糖果工厂占用</p>';
  // 主线战斗模拟走后台 Worker（按目标独立标签 'story|'+sel.key 缓存），主线程绝不跑同步模拟
  let plan=null;
  if(window.PCP_CACHE){
    const tag='story|'+sel.key;
    const hit=cacheGet(tag),r=hit&&hit.res;
    const wantF=tgt.team.map(z=>z[0]+':'+z[1]).join(',');
    const gotF=r&&Array.isArray(r.foes)?r.foes.map(f=>f.i+':'+f.l).join(','):'';
    if(r&&r.scope===roster.scope&&r.err)return head+'<section class="card">'+esc(r.err)+'</section>';
    if(r?.storyModel===13&&r.gate===gate7&&r.soloOnly===STORY_SOLO&&r.scope===roster.scope&&Array.isArray(r.recTeam)&&gotF===wantF)plan=r;
    else{
      if(PCP_CACHE.lastErr?.[tag]&&!PCP_CACHE.progress().running)return head+'<section class="card warn">主线未算完，未采用旧队伍。<button data-retry-ug="1">重试</button></section>';
      if(!PCP_CACHE.progress().running&&!PCP_CACHE.failed)scheduleVisible(false);
      const pg=progFor(['story'],'正在后台模拟主线推荐队伍');
      const draft=PCP_CACHE.storyPreview;
      if(draft?.gen===PCP_CACHE.gen&&draft.tag===tag&&draft.scope===roster.scope&&
          draft.solo===STORY_SOLO&&PCP_CACHE.progress().running&&draft.team.every(u=>monBy(u))){
        if(draft.baseline)return head+'<section class="card story-draft"><h3>现队初估 '+pct(draft.win)+'</h3><p>正在比较换人和训练方案…</p>'+pg+'</section>';
        const cards=draft.team.map((u,i)=>monCard(monBy(u),i,{training:true,note:'目标 '+draft.levels[i]+' 级'})).join('');
        return head+'<section class="card story-draft"><h3>候选队伍 · 正在复核</h3><p>目标等级初估胜率 '+pct(draft.win)+'</p><div class="gteam six">'+cards+'</div><p class="sub">队员和等级可能调整，请等复核结束再喂糖。</p>'+pg+'</section>';
      }
      const failHtml=PCP_CACHE.failed?'<p class="warn">后台计算已停止或自动重试未成功。<button type="button" data-retry-ug="1">重新计算</button></p>':'';
      return head+`<section class="card">${pg||failHtml||'<p class="sub">正在后台模拟「'+esc(sel.label)+'」主线推荐队伍，算好会自动显示…</p>'}</section>`;
    }
  }else{
    return head+'<section class="card warn">后台模拟暂不可用，请重新打开规划器。</section>';
  }
  if(!plan||plan.err)return head+`<section class="card"><p>${esc((plan&&plan.err)||'主线战斗暂时算不了。')}</p></section>`;


  const readyKey=sel.key+'|'+roster.scope+'|'+STORY_SOLO;
  const showReady=!!plan.ready&&(storyReadyKey===readyKey||
    (storyReadyKey!=='low:'+readyKey&&plan.recLevel.need&&!STORY_SOLO));
  const alternative=showReady?plan:plan.ready;
  if(showReady)plan={...plan,...plan.ready};
  const team=(plan.team||[]).map(m=>monBy(m.u)||m);
  const bestTeam=(plan.bestTeam||[]).map(m=>monBy(m.u)||m);
  const eligible=new Map(roster.pool.map(m=>[m.u,m]));
  const recTeam=plan.recTeam.map(m=>eligible.get(m.u));
  if(!recTeam.length||recTeam.length>6||recTeam.some((m,i)=>!m||m.i!==plan.recTeam[i].i||m.u!==plan.recOrder?.[i])||!C.teamLegal(recTeam,C.BOSSRULE.plain))
    return head+'<section class="card warn">队伍已变化，需要重新配队。<button data-retry-ug="1">重新计算</button></section>';
  const recOrder=recTeam.map(m=>m.u);
  const pw=pct(plan.baseWin),bw=pct(plan.bestWin);
  const goal=plan.recLevel,levels=goal.levels,ok=goal.reachable&&goal.verified?.win>=plan.gate&&goal.atWin>=plan.gate&&levels?.length===recTeam.length&&levels.every((l,i)=>Number.isInteger(l)&&l>=recTeam[i].l&&l<=Math.max(goal.cap,recTeam[i].l));
  if(ok)STORY_LAST_REC={ch:sel.target.ch,scope:roster.scope,tid:sel.key,label:sel.label,uids:recOrder,ids:recTeam.map(m=>m.i),names:recTeam.map(m=>nm(m.i)),team:recTeam,levels:ok?levels:null};

  const inGame=window.parent!==window;
  const blkWhy=(SNAP&&SNAP.rst&&SNAP.rst.why)||'';
  const isPreview=!!(x.cleared||!sel.current);
  const showLiveMsg=STORY_SETMSG&&Date.now()-STORY_SETMSG.t<25000;
  const setHint=showLiveMsg?STORY_SETMSG.m:!inGame?'游戏内可一键换队':blkWhy?'当前无法换队 · '+blkWhy:'';
  let recCard=`<section class="card hero-card story-rec-card"><h3>主线${ok?'推荐':'候选'}队伍（${recTeam.length} 只）${isPreview?' · 预览':''}</h3>`;
  const incoming=recTeam.filter(m=>!SNAP.team?.includes(m.u));
  recCard+='<div class="line8">当前 '+pw+' → 推荐现级 '+pct(plan.recWin)+' · 换入 '+incoming.length+' 只 · 补 '+goal.extra+' 级'+(ok?'':' · 暂未通过复核')+'</div>';
  if(alternative){
    const a=alternative.recLevel;
    recCard+='<div class="story-modes"><button type="button" class="chip" data-story-ready="'+esc(showReady?'low:'+readyKey:readyKey)+'">'+
      (showReady?'查看低均级方案':goal.need?'查看免练队':'查看另一支免练队')+' · 均级 '+a.average.toFixed(1)+' · 补 '+a.extra+' 级</button></div>';
  }
  if(STORY_SOLO||goal.need||!ok||alternative)recCard+=`<div class="story-modes"><button class="chip ${!STORY_SOLO?'on':''}" data-story-training="joint" aria-pressed="${!STORY_SOLO}">一起练级</button><button class="chip ${STORY_SOLO?'on':''}" data-story-training="solo" aria-pressed="${STORY_SOLO}">单独补级</button></div>`;
  const rate=ok?goal.verified.win:0;
  const percent=v=>+(v*100).toFixed(1)+'%';
  const current=goal.need||!ok?plan.recWin:rate;
  const wins=ok?Math.round(rate*goal.verified.n):0;
  recCard+=`<div class="st-telemetry${ok?'':' st-low'}">
    <div class="st-dial" style="--rate:${rate*360}deg"><b>${ok?percent(rate):'—'}</b><small>${!ok?'待优化':goal.need?'目标等级胜率':'复核胜率'}</small></div>
    <div class="st-read"><strong>${ok?wins+' 胜 / '+goal.verified.n+' 场':'暂未达标'}</strong>
    <span>当前等级估算 <b>${percent(current)}</b></span>
    <div class="st-track" title="标线为 ${pct7(gate7)}" style="--gate7:${pct7(gate7)}"><i style="width:${current*100}%"></i></div>
    <div class="st-pair"><span>目标均级<b>${ok?goal.average.toFixed(1):'—'}</b></span><span>合计补级<b>${ok?'+'+goal.extra:'—'}</b></span></div></div></div>`;
  if(ok){
    const n=goal.verified.n,z=1.96;
    const lower=(rate+z*z/(2*n)-z*Math.sqrt((rate*(1-rate)+z*z/(4*n))/n))/(1+z*z/n);
    const advice=plan.keepCurrent&&!goal.need&&team.some((m,i)=>m.u!==recOrder[i])?'原队已复核 '+Math.round(plan.keepCurrent.win*plan.keepCurrent.n)+' 胜 / '+plan.keepCurrent.n+' 场，可先不换队':
      showReady&&alternative.recLevel.extra?'先用免练队，省去 '+alternative.recLevel.extra+' 级训练':
      !goal.need?'按下方顺序直接挑战':alternative&&!alternative.recLevel.need?'赶进度可切换免练队':
      '先补齐标黄的等级，再挑战';
    recCard+='<p class="st-next">'+advice+(lower<plan.gate?' · 胜率接近门槛，可能需要重试':'')+'</p>';
  }
  const colors={grass:'#67ecc4',water:'#62bcff',fire:'#ff9069',electric:'#ffda61',ice:'#81e9ff',psychic:'#fd91cf',fairy:'#f5aad8',poison:'#caa3ff',ground:'#efba84',rock:'#dfce98',dragon:'#9799ff',normal:'#b5c7dd',fighting:'#ff918b',bug:'#a5d86e',steel:'#b2dcf5',flying:'#96bcff',dark:'#c4b4ea',ghost:'#bb9eff'};
  recCard+=`<div class="st-line st-order"><b>出战顺序</b><span>${plan.autoSwitch?'自动换人':'顺序出战'} · 上限 ${goal.cap} 级</span></div>
  <div class="gteam six st-party">${recTeam.map((m,i)=>{
    const type=(D.species.sp[m.i]?.t?.[0]||'').toLowerCase();
    const prev=team.findIndex(x=>x.u===m.u);
    const status=prev<0?'换入':prev===i?'留队':'调位';
    const diff=ok?levels[i]-m.l:0;
    return `<div class="slot st-unit" style="--tone:${colors[type]||'#8ad7eb'}"><div class="st-tags"><b>0${i+1}</b><span>${status}</span></div>
    <div class="st-icon">${sprImg(m.i,m.s)}<span>${esc(TYPEZ[type]||type)}</span></div>
    <span class="sn">${esc(nm(m.i))}</span><small>${m.l} 级 · ${m.r} 阶${m.s?' · 异色':''}</small>
    <strong class="${diff?'st-train':''}">${!ok?'候选':diff?'→ '+levels[i]+' 级 (+'+diff+')':'已到位'}</strong></div>`
  }).join('')}</div>`;
  const changed=recTeam.filter(m=>!team.some(x=>x.u===m.u)).length;
  if(ok)recCard+='<p class="sub">'+(showReady?'免练优先，按现有等级复核':'胜率达标后，先比目标均级，再比补级量')+' · '+
    (changed?'换入 '+changed+' 只':recTeam.length!==team.length?'调整人数':team.some((m,i)=>m.u!==recOrder[i])?'只调顺序':'沿用现队')+'</p>';

  if(!ok){
    recCard+=`<p class="story-lvnote">${goal.unchecked?'战斗数据尚未匹配，暂无法复核。':goal.failedCheck?'实战规则复核未通过，暂不建议按此队练级。':'当前上限内暂未找到胜率达到 '+pct(plan.gate)+' 的方案。'}</p>`;
  }else{
    const todo=levels.filter((v,i)=>v>recTeam[i].l).length;
    const eta=goal.separate?null:storyObservedEta(recTeam,levels)||(plan.bestFarm&&C.storyLevelHours(recTeam,levels,plan.bestFarm,SNAP.buddy));
    recCard+=`<p class="story-lvnote ok">${!todo?'现在可挑战':(goal.separate?'单独补级 · ':'一起练级 · ')+todo+' 只'+(eta?' · '+esc(eta.place)+' · 约 '+storyFh(eta.hours):'')}</p>`;
  }
  recCard+=`<p class="sub">目标 ≥ ${pct7(gate7)} · 晴天模拟，样本胜率会波动</p>`;
  if(ok)recCard+=`<div class="story-actions"><button type="button" id="pcp-story-setteam" class="story-setbtn" ${!inGame||blkWhy?'disabled aria-disabled="true"':''}>⚡ 一键换成这套主线队</button><button type="button" id="pcp-story-copy" class="story-copybtn">📋 复制队伍名单</button></div>`;
  if(ok)recCard+=duelCard7(sel,recOrder,levels);
  if(ok)recCard+=`<p class="sub story-setmsg" id="pcp-story-setmsg">${esc(setHint)}</p>`+teamCopyHtml223('story',STORY_LAST_REC);
  recCard+='</section>';

  let detail=`<section class="card"><details data-fold="story-now"><summary>现队胜率 ${pw} · 换人建议</summary>`;
  detail+=`<p>当前队伍胜率大约 <b>${pw}</b>（${team.length} 对 ${(plan.foes||[]).length}）。</p>`;
  detail+=`<div class="gteam six">${team.map((m,i)=>monCard(m,i)).join('')}</div>`;
  if(plan.swaps&&plan.swaps.length){
    detail+=`<h4>在当前队基础上微调</h4><ul>`+plan.swaps.map(s=>`<li>第 ${s.slot+1} 位：把 ${esc(nm(s.out.i))} 换成 ${esc(nm(s.inn.i))}（${s.inn.l} 级 · ${s.inn.r} 阶${s.inn.s?' · 异色':''}），换后胜率约 ${pct(s.win)}</li>`).join('')+`</ul>`;
    detail+=`<p>微调后队伍胜率大约 <b>${bw}</b></p><div class="gteam six">${bestTeam.map((m,i)=>monCard(m,i)).join('')}</div>`;
  }else detail+=`<p class="sub">未找到更优的单槽替换。</p>`;
  if(plan.bestFarm){
    detail+=`<h4>升级效率最高的地图</h4><p><b>${esc(plan.bestFarm.place)}</b> · 完整一循环大约 ${plan.bestFarm.loopMin.toFixed(1)} 分钟 · 大约 ${Math.round(plan.bestFarm.xpPerHour).toLocaleString('zh-CN')} 经验/小时（${esc(plan.bestFarm.zh)}地区经验 ×${C.regionXpMult(plan.bestFarm.reg)}）。</p>`;
    if(plan.farms&&plan.farms.length>1)detail+=`<p class="sub">备选：${plan.farms.slice(1,3).map(f=>esc(f.place)+'（'+Math.round(f.xpPerHour).toLocaleString('zh-CN')+'/时）').join('、')}。</p>`;
    detail+=`<p class="sub">按游戏真实防御/特防、等级差 1.06^ΔLv、道馆强度倍率、异色图鉴加成、升阶 1.15^r、命中暴击与多段攻击模拟；对战塔、活动、精英战给 0 经验，已排除。</p>`;
  }
  detail+=`</details></section>`;
  if(!team.length)detail='<section class="card">现队没有可用成员，推荐从当前地区可用的宝可梦中选出。</section>';
  if(!ok&&plan.evolution){
    const {members,replay}=plan.evolution;
    const steps=members.filter(m=>m.before).map(m=>esc(nm(m.before))+' → '+esc(nm(m.i))+'（'+m.at+' 级）');
    recCard+=`<section class="card"><h3>先试试进化</h3><p>${steps.join('、')}</p>
      <p>按此顺序练到 ${goal.cap} 级：${members.map(m=>esc(nm(m.i))).join('、')}</p>
      <p class="sub">假设进化后复核 ${Math.round(replay.win*replay.n)} 胜 / ${replay.n} 场。实际进化后请重新配队，当前不能一键换入。</p></section>`;
  }
  const recruits=(!ok||goal.need)&&!isPreview?storyRecruitCard(tgt,recTeam,roster):'';
  return head+recCard+recruits+detail;
}
function foldStaticHelp(){for(const p of document.querySelectorAll('#main p')){if(p.closest('details')||p.querySelector('button,input,select,a,b,strong')||p.textContent.length<35)continue;const t=p.textContent.trim();if(!/^(\u6e38\u620f\u89c4\u5b9a|\u6309\u300c|\u6bcf\u6b21\u91cd\u65b0\u5f00\u59cb|\u8bf4\u660e\uff1a|\u89c4\u5219\uff1a)/.test(t))continue;const d=document.createElement('details');d.className='why static-help';const summary=document.createElement('summary');summary.textContent='\u89c4\u5219\u4e0e\u8bf4\u660e';p.before(d);d.append(summary,p)}}
let LASTTAB=null;let MAINHTML=null,renderSeq=0;let RT0=0;const overBudget=()=>RT0>0&&performance.now()-RT0>350;

// 首领详情：插在点开的那张卡所在行的后面（按实际列数/位置算），窗口变宽变窄时重新放
function placeBossDetail(scroll){const d=document.getElementById('bdetail');if(!d)return;const grid=d.parentElement;if(!grid||!grid.classList.contains('bgrid2')){
    if(scroll&&d.classList.contains('bdetail'))d.scrollIntoView({block:'start'});
    return;
  }
  const sel=grid.querySelector('.bmini.sel');if(!sel)return;const cards=[...grid.querySelectorAll('.bmini')];const top=sel.offsetTop;
  let last=sel;for(const c of cards){if(Math.abs(c.offsetTop-top)<=2)last=c}
  if(last.nextElementSibling!==d)last.after(d);
  if(scroll){const keep=sel.getBoundingClientRect().top,at=window.scrollY;requestAnimationFrame(()=>{if(!sel.isConnected||Math.abs(window.scrollY-at)>2)return;const now=sel.getBoundingClientRect().top;if(Math.abs(now-keep)>2)window.scrollBy(0,now-keep);
    const r=d.getBoundingClientRect();if(r.top>innerHeight-40)d.scrollIntoView({block:'nearest',behavior:'smooth'})})}}
// 超级石详情：插在点开的那张卡所在行的后面，点开后不跳到页顶
let MSCROLL=false;
function placeMegaDetail(scroll){const d=document.querySelector('#main .mdet');const sel=document.querySelector('#main .stc.sel');if(!d)return;if(!sel){if(scroll)d.scrollIntoView({block:'nearest',behavior:'instant'});return}if(scroll&&sel.closest('details'))sel.closest('details').open=true;const grid=sel.closest('.mgrid');if(!grid)return;
  if(d.parentElement===grid)d.remove();const cards=[...grid.querySelectorAll('.stc')];const top=sel.offsetTop;
  let last=sel;for(const c of cards){if(Math.abs(c.offsetTop-top)<=2)last=c}
  if(last.nextElementSibling!==d)last.after(d);
  if(scroll){const keep=sel.getBoundingClientRect().top,at=window.scrollY;requestAnimationFrame(()=>{if(!sel.isConnected||Math.abs(window.scrollY-at)>2)return;const now=sel.getBoundingClientRect().top;if(Math.abs(now-keep)>2)window.scrollBy(0,now-keep);
    const r=d.getBoundingClientRect();const tb=document.getElementById('tabs');const lim=tb?tb.getBoundingClientRect().bottom:0;
    if(r.top<lim||r.bottom>innerHeight)d.scrollIntoView({block:'start',behavior:'smooth'})})}}
pcpAppBus588.on(window,'resize',()=>{clearTimeout(window.__mdt);window.__mdt=setTimeout(()=>placeMegaDetail(false),120)});
pcpAppBus588.on(document,'change',e=>{if(!e.target)return;if(e.target.id==='wch'){WMAP='';WCH=null;const v=e.target.value;const C=(D.wild&&D.wild.ch||[]).find(x=>x.label===v);if(C){WMAP=C.routes[0]?C.routes[0].nm:'';}MSCROLL=false;render()}if(e.target.id==='wmap'){WMAP=e.target.value;MSCROLL=false;render()}});
pcpAppBus588.on(document,'change',e=>{
  if(e.target.id==='ws-sort'){
    wildNav719.sort=e.target.value;wildPage=0;updateWildResults();
    document.getElementById('ws-sort')?.focus({preventScroll:true});return;
  }
  if(e.target.id==='wild-region'){WREG=e.target.value;WMAP='';WCH=null;wildQuery=''}
  else if(e.target.id==='wild-owned')saveWildFilt(e.target.value);
  else return;
  wildPage=0;MSCROLL=false;render();
});
function editWild842(e){
  if(e.target.id!=='wild-search')return;
  if(wildView?.species717||wildQuery!==e.target.value){
    if(wildView?.species717){wildView.species717=null;wildView.more690=false}
    wildQuery=e.target.value;wildPage=0;updateWildResults();
  }
  if(e.isComposing){stopFind842();paintFind842();return}
  searchWild842(0,false,280);
}
pcpAppBus588.on(document,'input',editWild842);
pcpAppBus588.on(document,'compositionend',editWild842);
pcpAppBus588.document.addEventListener('click',e=>{
  const catchBtn=e.target.closest?.('[data-wcatch505]');
  if(catchBtn&&wildView){
    const mode=catchBtn.dataset.wcatch505;
    WCATCH505=mode==='hit';
    wildPage=0;render();return;
  }
  if(e.target.closest?.('#wild-results [data-retry521]')&&wildView&&TAB==='wild'){
    PCP.retryWild521?.();updateWildResults();return;
  }
  const regBtn=e.target.closest?.('#wild-results [data-wreg516]');
  if(regBtn&&wildView){
    WREG=regBtn.dataset.wreg516||'all';wildPage=0;render();return;
  }
  const filtBtn=e.target.closest?.('#wild-results [data-wfilt]');
  if(filtBtn&&wildView){
    saveWildFilt(filtBtn.dataset.wfilt);
    const select=document.getElementById('wild-owned');
    if(select)select.value=WFILT;
    wildPage=0;render();return;
  }
  const timeBtn=e.target.closest?.('#hunt-periods [data-hour312],#hunt-periods [data-diff312]');
  if(timeBtn&&wildView){
    if(timeBtn.dataset.hour312!=null){
      const hour=Number(timeBtn.dataset.hour312);
      if(hour===delay312&&change312==='all'&&!wildPage&&canCompare312(wildView,Date.now()))return;
      if(hour&&hour!==delay312)pendingJump={page:'wild',departure:hour,owner:owner312};
      delay312=hour;change312='all';wildPage=0;render();return;
    }
    const same=change312===timeBtn.dataset.diff312&&!wildPage;
    change312=timeBtn.dataset.diff312;wildPage=0;
    if(!canCompare312(wildView,Date.now())){
      if(!same)pendingJump={page:'wild',departure:delay312,owner:owner312};
      render();return;
    }
    if(same)return;
    for(const b of timeBtn.parentElement.querySelectorAll('[data-diff312]'))b.setAttribute('aria-pressed',String(b===timeBtn));
    const counts=wildCounts(wildView.filtered());
    for(const opt of document.getElementById('wild-owned').options){
      const info=WFILT_OPTS.find(([key])=>key===opt.value);
      if(info)opt.textContent=info[1]+' · '+counts[opt.value];
    }
    updateWildResults();revealWait312();return;
  }
  const mode=e.target.closest?.('[data-wmode]');
  if(mode){
    delay312=0;change312='all';wildMode=mode.dataset.wmode;wildPage=0;wildEdit=null;
    render();return;
  }
  const b=e.target.closest?.('[data-wpage]');
  if(!b||b.disabled)return;
  wildPage+=Number(b.dataset.wpage);
  updateWildResults();
  document.getElementById('wild-results')?.scrollIntoView({block:'start'});
});
pcpAppBus588.on(document,'click',e=>{const b=e.target&&e.target.closest&&e.target.closest('[data-wmap]');if(!b)return;WMAP=b.getAttribute('data-wmap')||'';WCH=+b.getAttribute('data-wci');render();pcpScrollWild()});
pcpAppBus588.document.addEventListener('click',e=>{
  if(e.target.closest('[data-wq-back]')){
    const back=wildNav719.fromQueue,i=WPERIOD;defaultWild105();wildNav719.queue=back;WPERIOD=i;render();
    document.querySelector('[data-wq-panel],[data-wlock-card]')?.scrollIntoView({block:'center'});return;
  }
  const go=e.target.closest('[data-wq-open]');
  const tab=e.target.closest('[data-wperiod],.ws-lead [data-ws-more]');
  if(!go&&!tab)return;
  if(go&&!WQUEUE.items.some(x=>x.uid===go.dataset.editUid))return;
  const fromQueue=wildNav719.queue;
  if(tab&&wildView){wildView.species717=null;wildView.more690=false;if(!wildNav719.list&&wildSuggest690)WCATCH505=false}
  Object.assign(wildNav719,{list:!!tab,queue:false,fromQueue,clear:null});
  huntByPeriod=true;huntOpen=true;wildMode='all';wildEdit=go?.dataset.editUid||null;
  if(go){stopOrdinary506();WREG='all';wildQuery='';saveWildFilt('all');guide105=false;WCATCH505=true;delay312=0}
  WPERIOD=Math.max(0,Math.min(19,Number(go?.dataset.wqOpen??tab?.dataset.wperiod??tab?.dataset.wsMore)||0));
  wildPage=0;WLOCK_TOAST='';MSCROLL=false;render();
  requestAnimationFrame(()=>{
    const selected=document.querySelector('.edit105,.ws-period [aria-pressed=true]');
    selected?.focus({preventScroll:true});
    document.querySelector('[data-wq-panel]')?.scrollIntoView({block:'start'});
  });
});
pcpAppBus588.on(document,'click',e=>{
  const b=e.target.closest?.('[data-wlock],[data-wlock-cancel],[data-wlock-notice-x],[data-wq-del]');
  if(!b)return;
  if(b.hasAttribute('data-wlock-notice-x'))dismissWildLockNotice();
  else if(b.hasAttribute('data-wq-del'))removeWildLockQueueItem(b.getAttribute('data-wq-del'));
  else if(b.hasAttribute('data-wlock-cancel'))saveWildLock(null);
  else {const choice=WCHOICES[+b.dataset.wlock];if(choice)addWildLockQueueItem(choice,!!b.closest('[data-ws-follow]'))}
  MSCROLL=false;render();
});
let BSCROLL=false;
const headerObserver=new ResizeObserver(entries=>{
  const style=document.documentElement.style;
  for(const entry of entries){
    const tabs=entry.target.id==='tabs';
    const height=entry.borderBoxSize?.[0]?.blockSize??entry.target.offsetHeight;
    const key=tabs?'--tabsh':'--hdrh',value=Math.round(height+(tabs?8:0))+'px';
    if(style.getPropertyValue(key)!==value)style.setProperty(key,value);
  }
});
for(const element of document.querySelectorAll('header,#tabs'))headerObserver.observe(element,{box:'border-box'});
pcpAppBus588.on(window,'resize',()=>{clearTimeout(window.__bdt);window.__bdt=setTimeout(()=>placeBossDetail(false),120)});
// One trip from a reminder. Keep only view settings, never a snapshot, queue
// item or confirmation. Selecting the original tab consumes the return point.
let todoOrigin727=null,readPoint727=null;
// On narrow screens the header scrolls away. A single swipe up to open the
// list must not replace the last settled reading position with zero.
pcpAppBus588.on(window,'scrollend',()=>{
  if(innerWidth>640||!SNAP||SNAP.lockOnly||$('#main').inert)return;
  if(scrollY>0)readPoint727={page:TAB,y:scrollY,at:performance.now()};
  else if(readPoint727?.page===TAB)readPoint727.at=performance.now();
},{passive:true});
function rememberTodo727(button){
  const view={page:TAB,owner:owner7(),day:PCP.ugDate(),position:anchor218($('#main'))};
  const saved=button.closest('dialog')?.previous727;
  if(!view.position&&saved&&saved===readPoint727&&saved.page===TAB)
    view.position=()=>window.scrollTo({top:saved.y,behavior:'instant'});
  if(TAB==='dex')view.dex={DEXF,dexRegion,dexPriority,dexPage,dexQuery,dexDone};
  if(TAB==='box')view.box={BOXF,BOXSORT,boxPage,boxSearch,boxSource699};
  if(TAB==='wild'){
    view.wild={WMAP,WCH,WREG,WFILT,WPERIOD,WCATCH505,wildSuggest690,
      wildQuery,wildPage,wildMode,guide105,huntByPeriod,huntOpen,huntChoice,delay312,change312};
    const {list,queue,sort,routes}=wildNav719;
    view.nav={list,queue,sort,routes};
  }
  if(TAB==='raids'||TAB==='bosses')view.boss={id:BOPEN,raid:{...bfilt('raid')}};
  return view;
}
function todoNav727(button,page){
  const kind=button.dataset.todo727;
  if(kind&&SNAP&&!SNAP.lockOnly){
    todoOrigin727=rememberTodo727(button);
    if(kind!=='raid')pendingJump={page,todo:kind,owner:todoOrigin727.owner,day:todoOrigin727.day};
    return;
  }
  const back=todoOrigin727;
  if(!back)return;
  if(!button.closest('#tabs')||!back.owner||back.owner!==owner7()||back.day!==PCP.ugDate()){
    todoOrigin727=null;return;
  }
  if(page===back.page){
    pendingJump={page,back,owner:back.owner,day:back.day};
    todoOrigin727=null;
  }else if(page!==group2111(back.page)[0])todoOrigin727=null;
}
function applyTodo727(dest){
  if(!dest?.todo&&!dest?.back)return;
  if(dest.page!==TAB||dest.owner!==owner7()||dest.day!==PCP.ugDate()||SNAP.lockOnly){pendingJump=null;return}
  if(dest.applied)return;
  dest.applied=true;
  const b=dest.back;
  if(b){
    if(b.dex)({DEXF,dexRegion,dexPriority,dexPage,dexQuery,dexDone}=b.dex);
    if(b.box)({BOXF,BOXSORT,boxPage,boxSearch,boxSource699}=b.box);
    if(b.boss){BOPEN=b.boss.id;BSCROLL=false;Object.assign(bfilt('raid'),b.boss.raid)}
    if(b.wild){
      ({WMAP,WCH,WREG,WFILT,WPERIOD,WCATCH505,wildSuggest690,
        wildQuery,wildPage,wildMode,guide105,huntByPeriod,huntOpen,huntChoice,delay312,change312}=b.wild);
      Object.assign(wildNav719,b.nav,{clear:null,fromQueue:false});
    }
  }else if(dest.todo==='dex'){
    DEXF='shiny';dexRegion='';dexQuery='';dexDone=false;dexPriority=false;dexPage=0;
  }else if(dest.todo==='book'||dest.todo==='catch'){
    if(wildEdit||!huntByPeriod)defaultWild105();
    wildNav719.queue=true;wildNav719.clear=null;
  }
}
function finishTodo727(dest){
  if(dest.owner!==owner7()||dest.day!==PCP.ugDate()||SNAP.lockOnly)return;
  if(dest.back?.position){dest.back.position();return}
  const key=dest.todo;
  let node;
  if(key==='egg')node=Array.from(document.querySelectorAll('#main [data-egg-end]')).find(n=>+n.dataset.eggEnd>0&&+n.dataset.eggEnd<=Date.now())?.closest('tr');
  else if(key==='daily'){
    node=$('#dailydet');
    if(node&&!node.classList.contains('done441'))node.open=true;
  }else if(key==='book'||key==='catch')node=$('[data-wq-panel]');
  else if(key==='dex')node=$('#dex-gaps');
  else if(key==='dispatch')node=$('#main .goal86');
  else if(key==='return')node=$('#main .status86');
  const y=node?scrollY+node.getBoundingClientRect().top:0;
  const top=y<innerHeight-90?0:Math.max(0,y-Math.max(0,$('#tabs').getBoundingClientRect().bottom)-10);
  window.scrollTo({top,behavior:'instant'});
}
let PJUMP='',lastJump='',lastJumpAt=0,pendingJump=null;
let initialJump693='';
function pcpJumpTo(to,paint=true){
  if(typeof to!=='string')return;
  if(!SNAP){initialJump693=to;return}
  if(to==='dex:trade')to='trade';
  if(to==='train218'||to==='find218'){findTask218(to==='train218');return}
  const [tab,key]=to.split(':');
  let page=['shiny','wildshiny'].includes(tab)?'wild':tab;
  if(to===lastJump&&Date.now()-lastJumpAt<1200&&TAB===tab)return;
  if(to==='bosscalc:arceus'&&SNAP.client640&&window.PCBossCalc584){
    window.PCBossCalc584.openWith(bossCalcCtx584(),493,null,null);
    TAB='bosscalc';MAINHTML=null;LASTTAB=null;render();return;
  }
  if(tab==='bosses'&&/^target-\d+$/.test(key||'')){
    const id=+key.slice(7),b=targetIndex218().find(x=>x.bid===id);
    page=b?.raid?'raids':'bosses';
    Object.assign(bfilt(page==='raids'?'raid':'boss'),{cat:'all',gen:'all',cant:false});
    BOPEN=String(id);BSCROLL=true;BOSS_LAST_REC=null;BOSS_SETMSG=null;
  }
  if(!['trade','casino','home','box','gain','dex','wild','mega','ug','candy','bloc','tower','breed','story','rem','lv','raids','farm','bosses','league'].includes(page))return;

  if(page==='story'&&key?.startsWith('roam-')){
    const id=Number(key.slice(5));if(!targets219.includes(id))return;
    roam219=id;STORY_LAST_REC=null;STORY_SETMSG=null;MAINHTML=null;
  }
  lastJump=to;lastJumpAt=Date.now();PJUMP='';
  parkGuide860=page==='breed'&&key==='fun';
  ugGeodes867=page==='ug'&&key==='geodes';
  if(ugGeodes867)ugDemand89=true;else geodePane867?.close();
  if(page==='mega'){
    MSEL=D.mega?.stones?.find(s=>s.k===key)?.k||null;
    MSCROLL=!!MSEL;
  }
  if(page==='wild'&&key==='hunt'){huntOpen=true;huntByPeriod=false}
  if(page==='wild'&&key==='candy561')defaultWild105();
  let revealSkill=false;
  if(page==='raids'&&key==='skills')picked94=null;
  if(page==='raids'&&key?.startsWith('skills-')){
    picked94=null;
    try{
      const [bid,ids,world]=JSON.parse(decodeURIComponent(key.slice(7)));
      if(+bid>0&&Array.isArray(ids)&&ids.length===6){
        picked94={bid:+bid,owner:PCP.ugOwner(SNAP),ids};
        revealSkill=true;
        if(+bid===493&&world&&parseSkillMode93(world)&&Number.isSafeInteger(world.n))
          picked94.world736={n:world.n,tier:world.tier,chroma:!!world.chroma};
      }
    }catch(e){report588('tab.team',e)}
    MAINHTML=null;
  }
  pendingJump={page,key,revealSkill};
  TAB=page;if(paint)render();
}
function finishJump(){
  const dest=pendingJump;
  if(!dest)return;
  pendingJump=null;
  const {page,key}=dest;
  if(TAB!==page)return;
  if(dest.todo||dest.back){finishTodo727(dest);return}
  if(dest.departure){
    if(dest.departure===delay312&&dest.owner===owner312)revealWait312();
    return;
  }
  if(dest.revealSkill){
    const shelf=document.getElementById('skills94'),comparison=shelf?.querySelector('[data-fold="compare99"]');
    if(comparison){
      shelf.open=true;comparison.open=true;
      comparison.scrollIntoView({block:'center'});
      return;
    }
  }
  if(page==='ug'&&key==='roster'){
    const d=document.querySelector('[data-fold="ug-pool301"]');
    if(d){d.open=true;d.scrollIntoView({block:'start'});return}
  }
  if(page==='ug'&&key==='plan'){
    const target=document.querySelector('[data-plan2113]');
    if(target){target.click();return}
  }
  const node=page==='breed'&&['eggs','eta'].includes(key)?document.querySelector('[data-fold="breed-'+(key==='eggs'?'predictions':'eta')+'"]'):page==='home'&&key==='pilot'?document.querySelector('.cockpit7'):key==='train'?document.querySelector('[data-pcp="training140"]'):key?.startsWith('target-')?document.getElementById('bdetail')||document.getElementById('raid440'):page==='home'?document.querySelector('.dashboard'):page==='dex'&&key==='trade'?document.querySelector('[data-fold="trade107"]'):page==='raids'&&key?.startsWith('skills')?document.getElementById('skills94'):page==='dex'&&key==='gaps'?document.getElementById('dex-gaps'):page==='wild'&&key==='results'?document.querySelector('[data-fold="snipe-book"]'):
    page==='wild'&&key==='hunt'?document.getElementById('hunt-special'):null;
  if(node){if(node.tagName==='DETAILS'){node.open=true;if(page==='breed')fillBreedCompact($('#main'))}node.scrollIntoView({block:'start'})}
  else if(page==='wild')pcpScrollWild();
  else if(page!=='mega'||!MSEL)window.scrollTo(0,0);
}
function pcpScrollWild(){try{const el=document.getElementById('wildcard');if(el){el.scrollIntoView({behavior:'smooth',block:'start'});el.classList.add('jumpflash');setTimeout(()=>el.classList.remove('jumpflash'),4200)}}catch(e){report588('tab.scroll',e)}}
function pcpConsumeJump(){
  // A newer host message wins if data was still loading when it arrived.
  const open=window.__pcpOpenJump;
  window.__pcpOpenJump='';
  try{
    const u=new URL(location.href);
    if(window.pcpQuery403)u.search=window.pcpQuery403;
    const jump=u.searchParams.get('jump')||(u.hash==='#wild'?'wild':'');
    initialJump693=initialJump693||open||jump;
    if(jump&&!window.pcpQuery403){
      u.searchParams.delete('jump');
      history.replaceState(null,'',u.pathname+u.search+u.hash);
    }
  }catch(e){report588('tab.url',e)}
}
pcpAppBus588.on(window,'message',e=>{
  if(e.source===window.parent&&e.data?.pcp==='jump')pcpJumpTo(e.data.to);
});

function tradeGuide107(){
  const now=Date.now(),state=SNAP.trade107&&PCP.tradeState107?.(SNAP,D.species,now);
  const notes=state?PCP.tradeNotes221(SNAP.trade107.offers,now):[];
  timeTrade759(now,notes);
  const names=a=>a.map(x=>esc(D.species.sp[x.id??x]?.n||('#'+(x.id??x)))).join('、');
  const row=(label,items)=>'<p>'+label+' '+items.length+'/5　'+(names(items)||'暂无')+'</p>';
  const fold=(key,title,content)=>panelFold699(key,title,content,'');
  const advice=window.PCP_UI570?.tradeListingAdvisor?.(SNAP,D,sprImg,state,fold,now,notes)||'';
  const guide=state?`<details class="card" data-fold="trade107"><summary>心愿与额度 · 普通 ${state.normal.length}/5 · 异色 ${state.shiny.length}/5</summary>
    ${window.PCTradeView590?.quotaKnown(SNAP.trade107)?'<p>'+PCP.tradeQuota221(state).join('<br>')+'</p>':'<p>今日异色额度待同步。</p>'}
    ${row('普通',state.normal)}${row('异色',state.shiny)}
    ${state.patterns.length?'<p>彩粉蝶指定花纹 · '+names(state.patterns)+'</p>':''}
    <small>${PCP.tradeRule221}</small><p class="sub">打开游戏「交换 → 异色」可查看挂单时段与未来 48 小时的 NPC 预告。</p>
  </details>`:'<p>打开游戏「交换」页同步心愿单和今日额度。</p>';
  const notices=state?.check.length?'<p class="warn">核对退回 · '+names(state.check)+'，等游戏结算后再使用。</p>':'';
  return `<section class="card trade699" data-order="异色交换">
    <h3>异色交换${state?'<small>在途 '+state.concurrentUsed+'/'+state.concurrentMax+'</small>':''}</h3>
    ${notices}${advice||'<p class="sub">没有可推荐的重复个体。</p>'}
  </section>${guide}`;
}
// Share the panel clock. An order without a ticking forecast only needs a
// wake at its commitment or expiry. The existing day switch updates quota.
let tradeAt759=Infinity,tradeRead759=0,tradeExpiry759=Infinity;
const tradeJob759=pcpEvery(refreshTradeNotes759,1000,()=>TAB==='trade'&&!!SNAP?.trade107&&Number.isFinite(tradeAt759));
function timeTrade759(now,notes){
  let next=Infinity,expiry=Infinity;
  const t=SNAP?.trade107;
  for(const [i,o] of (t?.offers||[]).entries()){
    if(o.expires>now)expiry=Math.min(expiry,o.expires);
    if(notes[i]?.checkAt>now)next=Math.min(next,notes[i].checkAt);
    if(o.npc409?.state==='match'&&o.npc409.at>now)next=Math.min(next,now+1000-now%1000);
  }
  for(const o of t?.normalOffers||[])if(o.expires>now)expiry=Math.min(expiry,o.expires);
  tradeRead759=now;tradeExpiry759=expiry;tradeAt759=Math.min(next,expiry);
  tradeJob759.period=Number.isFinite(tradeAt759)?Math.max(1000,tradeAt759-now):1000;
  tradeJob759.next=tradeAt759;
  pcpWakePage();
}
function refreshTradeNotes759(){
  if(TAB!=='trade'||!SNAP?.trade107)return;
  const now=Date.now();
  if(now>=tradeRead759&&now<tradeAt759)return;
  const notes=PCP.tradeNotes221(SNAP.trade107.offers,now);
  if(now<tradeRead759||now>=tradeExpiry759){
    // A clock boundary changes the bill, never the actual in-flight roster.
    // Keep the user's open controls, focus and pointer target attached.
    const status=document.querySelector('#main .trade699 [data-trade-status590]');
    if(status){
      const state=PCP.tradeState107(SNAP,D.species,now);
      const t=document.createElement('template');
      t.innerHTML=BJTXT(PCP_UI570.tradeStatus590(SNAP,D.species,now,state,notes));
      const next=t.content.firstElementChild;
      if(next&&!status.isEqualNode(next))status.replaceWith(next);
    }
  }else for(const el of document.querySelectorAll('#main .trade699 [data-trade-note759]')){
    const n=notes[+el.dataset.tradeNote759];
    if(!n)continue;
    const cls=n.late?'warn':'sub',txt=BJTXT(n.text);
    if(el.className!==cls)el.className=cls;
    if(el.textContent!==txt)el.textContent=txt;
    const order=el.closest('[data-trade-order]'),npc=SNAP.trade107.offers[+el.dataset.tradeNote759]?.npc409;
    if(order?.dataset.tradeStatus==='预计接单'&&(n.late||npc?.state==='match'&&npc.at>0&&now>=npc.at)){
      order.dataset.tradeStatus='到点待核对';
      order.querySelector('.trade-state590').textContent=order.dataset.tradeStatus;
    }
  }
  timeTrade759(now,notes);
}
function patchTradeCard759(oldEl,freshEl){
  const a=oldEl.children,b=freshEl.children;
  if(a.length!==b.length)return false;
  let status=-1;
  for(let i=0;i<a.length;i++){
    if(a[i].hasAttribute('data-trade-status590')&&b[i].hasAttribute('data-trade-status590'))status=i;
    else if(!samePanelNode638(a[i],b[i]))return false;
  }
  if(status>=0&&!a[status].isEqualNode(b[status]))a[status].replaceWith(b[status]);
  return true;
}
let TRADEANNO=null;function tradeAnnoCard(){if(TRADEANNO==null){TRADEANNO=true;try{const B0=globalThis.browser||globalThis.chrome;const f=o=>{const v=!(o&&o.pcpTradeAnno===false);if(v!==TRADEANNO){TRADEANNO=v;render()}};const q=globalThis.browser?B0.storage.local.get('pcpTradeAnno'):B0.storage.local.get('pcpTradeAnno',f);if(q&&q.then)q.then(f,()=>{})}catch(e){report588('trade.read',e)}}
  return `<button class="chip" id="tradeanno" aria-pressed="${!!TRADEANNO}" title="普通和异色上新只标记对应心愿单的报价">交换助手 · ${TRADEANNO?'开':'关'}</button>`}

// Keep the full collection walk off the prediction path. A restored open card is rendered by wildPanel.
pcpAppBus588.on(document,'toggle',e=>{
  const node=e.target;
  if(!node?.open||!node.hasAttribute?.('data-lazy690')||!node.isConnected||TAB!=='wild'||!wildOwnerOk479(wildView))return;
  const template=document.createElement('template');
  template.innerHTML=livingCard729(wildView);
  const body=template.content.firstElementChild;
  if(!body)return;
  node.removeAttribute('data-lazy690');
  node.firstElementChild.textContent=body.firstElementChild.textContent;
  node.append(...Array.from(body.children).slice(1));
},true);

if(!window.__pcpTAHooked){window.__pcpTAHooked=1;pcpAppBus588.on(document,'click',e=>{if(!e.target||e.target.id!=='tradeanno')return;TRADEANNO=!TRADEANNO;try{(globalThis.browser||globalThis.chrome).storage.local.set({pcpTradeAnno:TRADEANNO})?.catch?.(e=>report588('trade.write',e))}catch(e){report588('trade.write',e)}render()});
  pcpAppBus588.on(document,'click',e=>{
    const ui=window.PCP_UI570;if(!ui||!SNAP)return;
    const gBtn=e.target.closest?.('[data-goal679]');
    if(gBtn){e.preventDefault();ui.writeShinyGoal679(SNAP,{goalMode:gBtn.dataset.goal679});forgetView600('box');render();return}
    const selBtn=e.target.closest?.('[data-trsel679]');
    if(selBtn){e.preventDefault();ui.writeShinyGoal679(SNAP,{choice699:selBtn.dataset.trsel679});render();return}
    const wsBtn=e.target.closest?.('[data-wsearch679]');
    const wfBtn=e.target.closest?.('[data-wfilt679]');
    if(wsBtn||wfBtn){
      e.preventDefault();
      stopOrdinary506();
      huntByPeriod=true;huntOpen=true;guide105=false;wildMode='all';WCATCH505=true;wildPage=0;
      wildQuery=wsBtn?(wsBtn.dataset.wid729?'#'+wsBtn.dataset.wid729:wsBtn.dataset.wsearch679||''):'';
      saveWildFilt(wsBtn?'goal':wfBtn.dataset.wfilt679);
      render();
      requestAnimationFrame(()=>document.getElementById(wsBtn?'wild-search':'wild-results')?.scrollIntoView({block:wsBtn?'nearest':'start'}));
    }
  });
  pcpAppBus588.on(document,'change',e=>{
    const ui=window.PCP_UI570;if(!ui||!SNAP)return;
    if(e.target.matches?.('[data-trprot679]')){ui.writeShinyGoal679(SNAP,{protectRank:+e.target.value});forgetView600('box');render();return}
    if(e.target.matches?.('[data-trfav679]')){ui.writeShinyGoal679(SNAP,{protectFav:!!e.target.checked});forgetView600('box');render();return}
    if(e.target.matches?.('[data-trtaste699]')){ui.writeShinyGoal679(SNAP,{protectTaste:e.target.checked});forgetView600('box');render();return}
    if(e.target.matches?.('[data-trreg679]')){ui.writeShinyGoal679(SNAP,{targetReg:e.target.value});render()}
  });
  pcpAppBus588.on(document,'toggle',e=>{
    if(e.target.matches?.('[data-trb2-679]')&&window.PCP_UI570&&SNAP)window.PCP_UI570.writeShinyGoal679(SNAP,{showBand2:!!e.target.open});
  },true);
}
let renderTimer;
function arrangeCards(main){
  const root=main.querySelector('#wildcard,.dex-tools699,[data-fold="boss-grid699"],[data-fold="chapter699"]')||main;
  const key='pcp-order-v1-'+TAB+(TAB==='lv'?'-'+trainingView:'');
  const cards=new Map(),ambiguous=new Set();
  for(const node of root.children){
    if(node.hidden||node.hasAttribute('data-local-summary')||(!node.dataset.order&&!node.matches('.card')))continue;
    const label=node.dataset.order||node.querySelector(':scope>h3,:scope>summary')?.textContent.split(/[·（(0-9]/)[0].trim();
    if(!label||label.length>22)continue;
    if(cards.has(label))ambiguous.add(label);
    cards.set(label,node);
  }
  for(const label of ambiguous)cards.delete(label);
  if(cards.size<2)return;
  const defaults=[...cards.keys()];
  let saved=[];
  try{const a=JSON.parse(localStorage.getItem(key));if(Array.isArray(a))saved=a}catch(e){report588('order.read',e)}
  let order=[...new Set([...saved.filter(x=>cards.has(x)),...defaults])];
  const editor=document.createElement('details');
  editor.className='card-order';editor.dataset.fold='card-order';
  root.append(editor);
  const movable=new Set(cards.values());
  function draw(){
    const current=[...root.children].filter(node=>movable.has(node));
    if(current.some((node,i)=>node!==cards.get(order[i]))){
      const slots=current.map(node=>{const pin=document.createComment('');node.before(pin);return pin});
      slots.forEach((pin,i)=>pin.replaceWith(cards.get(order[i])));
    }
    editor.innerHTML=`<summary>调整本页卡片顺序</summary>${order.map((x,i)=>`<div><span>${esc(x)}</span><button type="button" aria-label="上移${esc(x)}" data-move="-1" ${i?'':'disabled'}>↑</button><button type="button" aria-label="下移${esc(x)}" data-move="1" ${i===order.length-1?'disabled':''}>↓</button></div>`).join('')}<button type="button" data-reset-order>恢复默认顺序</button>`;
  }
  editor.addEventListener('click',e=>{
    const btn=e.target.closest('button');if(!btn)return;
    e.stopPropagation();
    const y=editor.getBoundingClientRect().top;
    if(btn.hasAttribute('data-reset-order'))order=defaults.slice();
    else{
      const i=[...editor.querySelectorAll('div')].indexOf(btn.parentElement),j=i+Number(btn.dataset.move);
      if(i<0||j<0||j>=order.length)return;
      [order[i],order[j]]=[order[j],order[i]];
    }
    try{if(btn.hasAttribute('data-reset-order'))localStorage.removeItem(key);else localStorage.setItem(key,JSON.stringify(order))}catch(e){report588('order.write',e)}
    draw();window.scrollBy(0,editor.getBoundingClientRect().top-y);
  });
  draw();
}
// Reuse the original nodes so delegated events, local state and keyboard controls still work.
function arrangeMobile86(main){
  const one=q=>main.querySelector(q);
  function fold(nodes,label,key){
    nodes=nodes.filter(Boolean);if(!nodes.length)return;
    const d=document.createElement('details'),sm=document.createElement('summary');
    d.className='ex86';d.dataset.fold=key;sm.textContent=label;
    nodes[0].before(d);d.append(sm,...nodes);
    return d;
  }
  if(TAB==='raids'||TAB==='bosses'||TAB==='bloc'){
    const target=one('.bmini.sel');
    if(target)target.closest('details')?.setAttribute('open','');
  }
  if(TAB==='tower'){
    const track=one('[data-pilot7=tower]'),head=one('#towercard .hm-t');
    if(track&&head){const holder=track.parentElement;head.append(track);if(holder?.matches('.v7-panel')&&!holder.children.length)holder.remove()}
  }
  if(TAB==='candy'){
    const card=one('#candycard'),types=card?.querySelector('.chips-row');
    const current=types?.querySelector('[aria-pressed=true],.on');
    if(current&&types)fold([types],'切换属性 · '+current.textContent,'candy-types86');
  }
  if(TAB==='wild'){
    const defaults=one('.hunt-defaults');
    if(defaults)for(const n of defaults.querySelectorAll(':scope>small,:scope>p'))if(!n.querySelector('input,button'))fold([n],'规则','hunt-default86');
  }
  if(TAB==='rem'){
    const upcoming=one('.upcoming'),events=upcoming?.querySelectorAll(':scope>details');
    if(events?.length>3)fold([...events].slice(3),'其他 '+(events.length-3)+' 项提醒','later86');
  }
  if(TAB==='gain'){
    const g=gainsNow(60);
    if(g&&g.mins>0){
      const stat=document.createElement('div');stat.className='gain86';
      for(const [title,value] of [['经验 / 时',g.expH],['净金币 / 时',g.goldH],['入盒',g.caught?.length]]){
        const el=document.createElement('span'),b=document.createElement('b');
        el.textContent=title;b.textContent=Number.isFinite(value)?fN(Math.round(value)):'—';el.append(b);stat.append(el);
      }
      const first=one('.hero-card');if(first){first.querySelector('h3')?.after(stat);fold([first.querySelector('table')],'查看分项收获','gain86')}
    }
  }
}

// Keep action buttons in their original event hierarchy and preserve user ordering.
function compact91(main){
  const one=q=>main.querySelector(q);
  function group(nodes,label,key){
    if(!nodes.length)return;
    const d=document.createElement('details'),h=document.createElement('summary');
    d.dataset.fold='compact91-'+key;d.className='compact91';h.textContent=label;
    nodes[0].before(d);d.append(h,...nodes);
    return d;
  }
  if(TAB==='mega'){
    const grid=one('.mraid-grid');
    if(grid){
      const later=[...grid.querySelectorAll(':scope>.mraid-card:not(.live)')];
      if(later.length>2)group(later,'其余团战进度 · '+later.length,'later');
    }
  }
  if(TAB==='raids'){
    for(const go of main.querySelectorAll('.best86>button[data-raid90]')){
      const boss=go.previousElementSibling;
      if(!boss?.matches('[data-bo]'))continue;
      const row=document.createElement('div');row.className='raid91';boss.before(row);row.append(boss,go);
      go.setAttribute('aria-label',boss.querySelector('b').textContent+' · 配队开战');
    }
  }
  if(TAB==='bosses'){
    const order=one('[data-fold="boss-order699"] .legord');
    if(order)order.classList.remove('card');
  }
  if(['bosses','bloc','raids'].includes(TAB)){
    for(const badge of main.querySelectorAll('.bmini .pill')){
      if(badge.textContent==='点开配队'){
        badge.classList.add('hint91');badge.parentElement.title='点开配队';
      }
    }
  }
  if(TAB==='wild'){
    const q=one('[data-wq-panel]');
    if(q&&q.parentElement?.firstElementChild!==q)q.parentElement.prepend(q);
  }
}
// Keep the actual card elements registered by arrangeCards. Replacing a
// wrapper would leave its drag/reorder handler pointing at a detached node.
let homeParts212,painted212,foldScope486='';
const homeDrawers488='details[data-fold="todo164"],details[data-fold="goals164"]';
function fillDrawer488(node){
  if(!node)return;
  const token=homeParts212?.token;
  if(token&&node._token488===token)return;
  const html=node.dataset.fold==='todo164'?todoCard()+berryCard():goalsCard();
  node._token488=token;
  if(node._html488===html)return;
  const open=new Set([...node.querySelectorAll('details[data-fold][open]')].map(el=>el.dataset.fold));
  const focus=document.activeElement;
  const focused=node.contains(focus)?focus.closest('button,summary'):null;
  const fid=el=>el?.tagName==='SUMMARY'?el.parentElement.dataset.fold:el&&JSON.stringify(el.dataset);
  const key=fid(focused);
  // Keep the summary in place so a save refresh cannot drop its focus.
  while(node.childElementCount>1)node.lastElementChild.remove();
  node.insertAdjacentHTML('beforeend',html);
  node._html488=html;
  if(open.size)for(const el of node.querySelectorAll('details[data-fold]'))if(open.has(el.dataset.fold))el.open=true;
  if(focused&&!focused.isConnected){
    const match=[...node.querySelectorAll('button,summary')].find(el=>fid(el)===key);
    (match||node.firstElementChild).focus({preventScroll:true});
  }
  rtify(node);
}
function patchHome212(main,html){
  const prev=painted212,next=homeParts212;
  if(!prev||!next||!MAINHTML||prev.owner!==next.owner||prev.day!==next.day||main.dataset.page!=='home')return false;
  const changes=[];
  let expected=MAINHTML;
  for(const [field,selector,outer] of [
    ['cockpit570','[data-cockpit570]',true],
    ['quick','.home105',true],['cockpit','.dashboard',false],
    ['agendaHtml','#pc-agenda',true],['todo','[data-order="待办与树果"]',false]
  ]){
    const a=prev[field],b=next[field];
    if(a===b)continue;
    const el=main.querySelector(selector);
    if(!a||!b||!el||field!=='todo'&&el.contains(document.activeElement)||expected.indexOf(a)<0||
       expected.indexOf(a)!==expected.lastIndexOf(a))return false;
    const content=outer?b.slice(b.indexOf('>')+1,b.lastIndexOf('</')):b;
    changes.push([el,content,field]);expected=expected.replace(a,()=>b);
  }
  // A changed chapter layout, warning, team or other card requires full paint.
  if(expected!==html)return false;
  if(prev.snap!==next.snap&&[...main.querySelectorAll('[data-fold][open]:not(.card-order)')].some(el=>el.dataset.fold!=='checks520'&&el.dataset.fold!=='forecast558'&&!el.closest(homeDrawers488)))return false;
  for(const [el,body,field] of changes){
    if(field==='todo'){
      const node=el.querySelector('[data-fold="todo164"]');
      if(node){
        const template=document.createElement('template');
        template.innerHTML=body;
        const fresh=template.content.firstElementChild;
        node.dataset.close441=fresh.dataset.close441;
        node.firstElementChild.innerHTML=fresh.firstElementChild.innerHTML;
        continue;
      }
    }
    const open=new Set([...el.querySelectorAll('details[data-fold][open]')].map(d=>d.dataset.fold));
    el.innerHTML=body;
    if(open.size)for(const d of el.querySelectorAll('details[data-fold]'))if(open.has(d.dataset.fold))d.open=true;
    rtify(el);
  }
  if(prev.token!==next.token)for(const node of main.querySelectorAll(homeDrawers488))if(node.open)fillDrawer488(node);
  painted212=next;MAINHTML=html;
  return true;
}
// Keep an open list on screen while the surrounding page updates. Lazy content
// is committed in the same task, so an empty fold never reaches a paint.
function refreshUg503(host,s){
  if(!host||!s)return;
  const html=ugBody302(s);
  if(host._ugHTML===html)return;
  const key=d=>d.dataset.fold?.replace(/ · \d+(?: 只)?$/,'');
  const open=new Map([...host.querySelectorAll('details[data-fold]')].map(d=>[key(d),d.open]));
  const t=document.createElement('template');t.innerHTML=html;
  for(const d of t.content.querySelectorAll('details[data-fold]'))if(open.has(key(d)))d.open=open.get(key(d));
  keepImages503(host,t.content);
  host.replaceChildren(t.content);host._ugHTML=html;
}
// The outside count can stay at 6/30 while a promotion changes which
// trio comes first. Live updates can also bypass the page renderer entirely.
function refreshUgProgress874(s,summary=false){
  const list=document.querySelector('[data-fold="ug-pool301"]');
  if(!list)return;
  if(summary){
    const t=document.createElement('template');t.innerHTML=ugList301();
    const old=list.querySelector('summary'),next=t.content.querySelector('summary');
    if(old&&next&&!old.isEqualNode(next))old.replaceWith(next);
  }
  if(list.open&&ugRanks302?.snap!==s)refreshUg503(list.querySelector('[data-ug302]'),s);
}
// Loading a fallback only changes the displayed sprite. Compare its exact
// original request, including form and shiny path. Keep all real edits.
function samePanelNode638(a,b){
  if(a.isEqualNode(b))return true;
  if(a.nodeType!==1||a.tagName!==b.tagName||a.childNodes.length!==b.childNodes.length)return false;
  if(a.tagName==='IMG')return !!a._request638&&a._request638===b.outerHTML&&a._fallback638===a.outerHTML;
  if(!a.firstElementChild||!a.querySelector('img')||!a.cloneNode(false).isEqualNode(b.cloneNode(false)))return false;
  for(let x=a.firstChild,y=b.firstChild;x;x=x.nextSibling,y=y.nextSibling)if(!samePanelNode638(x,y))return false;
  return true;
}
function keepImages503(host,fresh){
  const images=new Map();
  for(const img of host.querySelectorAll('img[src]')){
    const key=img.getAttribute('src');
    if(!images.has(key))images.set(key,[]);
    images.get(key).push(img);
  }
  if(!images.size)return;
  for(const img of fresh.querySelectorAll('img[src]')){
    const list=images.get(img.getAttribute('src'));
    const old=list?.pop();
    if(old&&old.isEqualNode(img))img.replaceWith(old);
  }
}
// Refocusing a replacement input can dismiss the IME. Keep its ancestors
// attached while updating their siblings. A changed layout uses normal paint.
function keepSearch850(old,fresh,input){
  if(!input||!old.contains(input))return false;
  const next=fresh.querySelector('#'+input.id);
  if(!next||next.placeholder!==input.placeholder||next.type!==input.type||
     ((input.id==='wild-search'||input.id==='query506')&&next.value!==input.value))return false;
  const pairs=[];
  for(let a=input,b=next;a!==old||b!==fresh;a=a.parentElement,b=b.parentElement){
    const p=a.parentElement,q=b.parentElement;
    if(!p||!q||!p.cloneNode(false).isEqualNode(q.cloneNode(false)))return false;
    pairs.push([a,b]);
  }
  for(const [a,b] of pairs){
    for(const side of ['previousSibling','nextSibling']){
      let prev=a[side],node=b[side];
      while(prev||node){
        const x=prev?.[side],y=node?.[side];
        if(!node)prev.remove();
        else if(!prev)a.parentNode[side==='previousSibling'?'prepend':'append'](node);
        else if(!samePanelNode638(prev,node)){
          if(prev.nodeType===1&&node.nodeType===1)keepImages503(prev,node);
          prev.replaceWith(node);
        }
        prev=x;node=y;
      }
    }
  }
  return true;
}
// At most the current boss and raid. Keep user choices only, never the
// rendered line-up or the snapshot that produced it.
const bossViews896=new Map();
function rememberBoss896(main,scope){
  if(foldScope486!==scope){bossViews896.clear();return}
  const page=main.dataset.page;
  if(page!=='bosses'&&page!=='raids')return;
  const card=main.querySelector('#bdetail[data-battle896]');
  if(!card)return;
  const key=card.dataset.battle896;
  let view=bossViews896.get(page);
  if(view?.key!==key){
    view={key,folds:new Map()};
    bossViews896.set(page,view);
  }
  // A missing result while a job is running is not an explicit collapse.
  for(const fold of card.querySelectorAll('details[data-fold]'))view.folds.set(fold.dataset.fold,fold.open);
  view.grid=card.closest('details.panel-fold699[open]')?.dataset.fold;
  if(page!==TAB)view.anchor=anchor218(main);
}
function restoreBoss896(main){
  const view=bossViews896.get(TAB);
  if(!view)return;
  const card=main.querySelector('#bdetail[data-battle896]');
  if(!card||card.dataset.battle896!==view.key){bossViews896.delete(TAB);return}
  for(const fold of card.querySelectorAll('details[data-fold]')){
    const open=view.folds.get(fold.dataset.fold);
    if(open!=null&&fold.open!==open)fold.open=open;
    if(open&&fold.dataset.alt874)fillAlternatives874(fold);
  }
}
function patchBossRegion896(old,fresh){
  if(old.className!==fresh.className)return false;
  if(fresh.id==='bdetail')return old.dataset.battle896===fresh.dataset.battle896;
  if(['boss-main','boss-turns','boss-rules'].includes(fresh.dataset.fold))return true;
  if(fresh.classList.contains('bgen')||fresh.classList.contains('bgrid2'))return true;
  return ['boss-grid699','chapter699'].includes(fresh.dataset.fold)&&old.open&&fresh.open&&
    !old.hasAttribute('data-panel-load699')&&!fresh.hasAttribute('data-panel-load699');
}
function paintPage503(main,html,sameContext){
  const active=document.activeElement;
  // Tapping a booking moves focus to its button. Keep the search controls
  // attached through the queue receipt, including the return-to-shiny button.
  const search=!sameContext?null:TAB==='wild'?
    (['wild-search','query506'].includes(active?.id)?active:ordinary506&&main.querySelector('#query506')):
    TAB==='dex'&&active?.id==='dex-find'?active:null;
  if(!sameContext||!MAINHTML&&!search||!main.firstChild){
    main.innerHTML=html;
    for(const n of main.children)n._raw578=n.outerHTML;
    return;
  }
  // Templates don't start a second wave of image loads during comparison.
  const t=document.createElement('template');t.innerHTML=html;
  const oldTrain578=main.querySelector(':scope > [data-pcp="training140"]');
  const oldList=main.querySelector('[data-fold="ug-pool301"]');
  const next=t.content.querySelector('[data-fold="ug-pool301"]');
  let retained=null;
  if(next&&oldList){
    const host=oldList.querySelector('[data-ug302]');
    if(host){
      const before=oldList.querySelector('summary'),after=next.querySelector('summary');
      if(before&&after&&!before.isEqualNode(after))before.replaceWith(after);
      oldList.dataset.ugScope=next.dataset.ugScope;
      if(oldList.open)refreshUg503(host,SNAP);
      retained=oldList;
    }
  }
  // Remove ephemeral navigation/jump wrappers before diffing so they never desync siblings.
  for(const ep of [...main.querySelectorAll(':scope > .jump84, :scope > details.jumpFold86')])ep.remove();
  reconcileCards503(main,t.content,{oldTrain578,search,next,retained});
}
function reconcileCards503(main,fragment,{oldTrain578,search,next,retained}={}){
  const active=document.activeElement;
  // Keep identical nodes attached, including native focus and open state.
  // Rebuild changed cards with their actual new data and normal event wiring.
  const keyed=new Map(),taken=new Set(),children=[...main.childNodes];
  const identity=n=>n?.nodeType===1?(n.id?'#'+n.id:n.dataset?.fold?'fold:'+n.dataset.fold:n.dataset?.order?'ord:'+n.dataset.order:n.dataset?.cockpit570?'ck570':n.dataset?.settings570?'st570':n.dataset?.pcp?'pcp:'+n.dataset.pcp:''):'';
  for(const n of children){
    const key=identity(n);
    if(key)keyed.set(key,keyed.has(key)?null:n);
  }
  let cursor=main.firstChild;
  if(oldTrain578&&oldTrain578===cursor)cursor=cursor.nextSibling;
  for(const fresh of [...fragment.childNodes]){
    const raw578=fresh.nodeType===1?fresh.outerHTML:null;
    const k=identity(fresh);
    const old=k?keyed.get(k):!identity(cursor)&&cursor!==oldTrain578?cursor:null;
    let node=fresh;
    if(fresh===next&&retained)node=retained;
    else if(old&&!taken.has(old)){
      if(old.tagName==='DETAILS'&&fresh.tagName==='DETAILS'&&k&&fresh.dataset.fold!=='daily86')fresh.open=old.open;
      if(k==='fold:checks520'||k==='fold:forecast558'||(MAINHTML&&raw578&&old._raw578===raw578)||old.isEqualNode(fresh)||
         (search&&old.nodeType===1&&fresh.nodeType===1&&keepSearch850(old,fresh,search))||
         (TAB==='trade'&&k==='ord:异色交换'&&patchTradeCard759(old,fresh))){
        node=old;
        if(k==='fold:forecast558'&&old.open)drawForecast558(old.querySelector('[data-forecast558]'));
        if(old.nodeType===1)for(const alt of old.querySelectorAll('[data-alt874][open]'))fillAlternatives874(alt);
        if(raw578)old._raw578=raw578;
      }
      else if(old.nodeType===1&&fresh.nodeType===1&&old.tagName===fresh.tagName){
        if((TAB==='bosses'||TAB==='raids')&&patchBossRegion896(old,fresh)){
          reconcileCards503(old,fresh);
          node=old;old._raw578=raw578;
        }else keepImages503(old,fresh);
      }
    }
    if(node===fresh&&raw578)node._raw578=raw578;
    if(old&&!taken.has(old)){
      taken.add(old);
      if(old!==node&&old===cursor){cursor=old.nextSibling;old.replaceWith(node);continue}
    }
    if(node!==cursor){
      // Removing and reinserting a focused card cancels the IME, even if
      // focus is restored afterwards. Older engines can move its siblings.
      if(node.parentNode===main&&main.moveBefore)main.moveBefore(node,cursor);
      else if(cursor&&node.parentNode===main&&node.contains(active)&&cursor.compareDocumentPosition(node)&4){
        const end=node.nextSibling;
        while(cursor!==node){
          const pending=cursor;cursor=cursor.nextSibling;
          main.insertBefore(pending,end);
        }
      }else main.insertBefore(node,cursor);
    }
    cursor=node.nextSibling;
    if(oldTrain578&&cursor===oldTrain578)cursor=cursor.nextSibling;
  }
  while(cursor){const after=cursor.nextSibling;if(cursor!==oldTrain578)cursor.remove();cursor=after}
}
// A pristine Dex, Box or Settings can be reattached with its original bindings.
// Observe the cards, not #main: removing the siblings during navigation is
// expected. Any external change inside them (fold, async result,
// pagination, etc.) makes the next visit take the regular paint path.
const views600=new Map();
// Consume only our own synchronous image-fit/fallback mutations. Never swallow
// a pending change from a user edit or asynchronous panel. Retry failed images
// on the first revisit after a short grace period, including failed CORS loads.
function updatePanelImage638(img,fallback,apply){
  const view=views600.get(TAB);
  if(!view||!view.nodes.some(n=>n.contains(img)))return apply();
  if(view.observer.takeRecords().length){forgetView600(TAB);return apply()}
  apply();
  const changes=view.observer.takeRecords();
  if(changes.some(r=>r.target!==img||r.type!=='attributes'))forgetView600(TAB);
  else if(fallback&&!view.retryAt)view.retryAt=performance.now()+10000;
}
function forgetView600(tab){
  views600.get(tab)?.observer.disconnect();
  views600.delete(tab);
}
function viewKey600(){
  let order;
  try{order=localStorage.getItem('pcp-order-v1-'+TAB)}catch(e){report588('order.read',e);return null}
  const scope=[LASTCSIG,PCP.ugOwner(SNAP),PCP.ugDate(),order];
  if(TAB==='rem')return [...scope,compactPanel()];
  return [...scope,...(TAB==='box'
    ?[boxRows,boxPage,boxSearch,compactPanel()]:[dexQuery,dexPage,DEXF,dexRegion,dexDone,dexPriority])];
}
function reuseView600(main,html,key){
  const view=views600.get(TAB);
  if(view&&(!view.retryAt||performance.now()<view.retryAt)&&view.html===html&&key.every((v,i)=>v===view.key[i])&&
     !view.observer.takeRecords().length&&view.nodes.every(n=>!n.parentNode)&&
     view.controls.every(([n,value,checked])=>n.value===value&&n.checked===checked)){
    cacheHits600++;
    main.replaceChildren(...view.nodes);
    if(TAB==='rem')loadLocalSummary(main);
    if(TAB==='box'){
      const grid=main.querySelector('#boxg');
      if(grid){grid._snap=SNAP;grid._render=boxCard}
    }
    MAINHTML=html;
    return true;
  }
  cacheMisses600++;
  forgetView600(TAB);
  return false;
}
function rememberView600(main,html,key){
  const tab=TAB,nodes=[...main.childNodes];
  const controls=Array.from(main.querySelectorAll('input,select,textarea'),n=>[n,n.value,n.checked]);
  const observer=new MutationObserver(()=>forgetView600(tab));
  for(const n of nodes)observer.observe(n,{subtree:true,attributes:true,childList:true,characterData:true});
  views600.set(tab,{html,key,nodes,controls,observer});
}
function paintMain(html,same){
  const main=$('#main');
  if(same&&TAB==='home'&&patchHome212(main,html))return;
  painted212=TAB==='home'?homeParts212:null;
  const scope486=(SNAP?PCP.ugOwner(SNAP):'')+'|'+PCP.ugDate();
  const sameContext=same&&foldScope486===scope486;
  rememberBoss896(main,scope486);
  foldScope486=scope486;
  const wild=same&&TAB==='wild';

  const search=(wild&&['wild-search','atlas-q','query506'].includes(document.activeElement?.id)||same&&TAB==='dex'&&document.activeElement?.id==='dex-find'||same&&TAB==='box'&&document.activeElement?.id==='q')?document.activeElement:null;
  const cursor=search&&[search.selectionStart,search.selectionEnd];
  const foldStates578=sameContext?new Map([...main.querySelectorAll('details[data-fold]')].filter(node=>node.dataset.fold!=='daily86'&&(TAB!=='bosses'&&TAB!=='raids'||!node.closest('[data-battle896]'))).map(node=>[node.dataset.fold,node.open])):null;
  const expanded=foldStates578?new Set([...foldStates578].filter(([,open])=>open).map(([k])=>k)):null;
  const shown=sameContext&&TAB==='lv'?Number(main.querySelector('[data-fold="suggestions"][open] .lvlist')?.dataset.shown||0):0;
  const retained=same&&TAB==='lv'&&trainingView==='scores'&&main.querySelector('#score-card');
  const keepRaid=sameContext&&TAB==='raids';
  const prevDaily=keepRaid?main.querySelector('#dailydet'):null;
  const prevDailyKey=prevDaily?.dataset.dailyKey||'',prevDailyOpen=prevDaily?prevDaily.open:undefined;
  const raidOutput=keepRaid&&panel417?.output;
  const raidActions=raidOutput&&main.querySelector('#actions440');
  main.dataset.page=TAB;
  const key600=!same&&(TAB==='dex'||TAB==='box'||TAB==='rem')&&viewKey600();
  if(key600&&reuseView600(main,html,key600))return;
  if(!key600&&views600.has(TAB))forgetView600(TAB);
  paintPage503(main,html,sameContext);
  const nextDaily=TAB==='raids'?main.querySelector('#dailydet'):null;
  if(nextDaily&&prevDailyKey&&nextDaily.dataset.dailyKey===prevDailyKey){
    nextDaily.open=prevDailyOpen;
    if(prevDailyOpen!==!nextDaily.classList.contains('done441'))dailyFold486={key:prevDailyKey,open:prevDailyOpen};
    else if(dailyFold486?.key===prevDailyKey)dailyFold486=null;
  }
  if(raidOutput)main.querySelector('#result304')?.replaceWith(raidOutput);
  if(raidActions)main.querySelector('#actions440')?.replaceWith(raidActions);
  if(TAB==='ug'||TAB==='rem'||TAB==='home')loadLocalSummary(main);
  if(TAB==='dex'){const input=main.querySelector('#dex-find');if(input)input.value=dexQuery}
  if(TAB==='box')fillBox();
  if(TAB==='lv'){
    const card=main.querySelector('#score-card'),egCard=main.querySelector('#endgame565-card');
    if(shown)fillSuggestions(main.querySelector('[data-fold="suggestions"] .lvlist'),shown);
    if(retained&&retained._snapshot===SNAP&&retained._job===scoreJob&&card)card.replaceWith(retained);
    else if(card)mountScores(card);
    if(egCard)renderEndgame654(egCard);
  }
  if(TAB==='ug'||TAB==='breed'){updateUgCountdown();pcpWakePage(updateUgCountdown)}
  arrangeCards(main);
  arrangeMobile86(main);
  // Jump to existing controls without duplicating them or moving customized cards.
  const jumpNames={
    home:/^$/,gain:/收获|新抓到|经验/,rem:/提醒|显示/,
    story:/战斗|推荐|补级/,bosses:/关都|城都|丰缘|神奥|合众|卡洛斯/,raids:/传说超级|章节超级|世界首领/,bloc:/方块|配队/,
    candy:/工厂|理论/,tower:/对战塔|纪录/,ug:/地下|派|剩余|主题|最强/,lv:/培养|路线|属性/,giant:/练级|前十/,
    farm:/刷钱|刷糖|技巧|地点/,breed:/现在的蛋|皮丘/,
    wild:/^$/,box:/宝可梦/
  };
  const links=[];
  if(TAB==='breed'&&!parkGuide860){
    for(const [label,fold] of [['孵蛋预测','predictions'],['寄养倒计时','eta']]){
      const a=document.createElement('button');a.type='button';a.textContent=label;
      a.onclick=()=>{lastJumpAt=0;pcpJumpTo(fold==='eta'?'breed:eta':'breed:eggs')};links.push(a);
    }
  }
  if(jumpNames[TAB]&&TAB!=='home'&&TAB!=='wild'&&TAB!=='ug')for(const el of main.querySelectorAll(':scope > :not([hidden]),#wildcard > [data-order]')){
    const label=el.dataset.order||el.querySelector(':scope>h3,:scope>summary,:scope>.mg-top h3,:scope>.v7-line strong,:scope>.head84 strong')?.textContent||'';
    const name=label.match(jumpNames[TAB])?.[0];
    if(!name||links.some(a=>a.textContent===name))continue;
    const a=document.createElement('button');a.textContent=name;
    a.onclick=()=>{for(let n=el;n&&n!==main;n=n.parentElement)if(n.tagName==='DETAILS')n.open=true;el.scrollIntoView({block:'start'})};links.push(a);
  }
  if(TAB==='ug'){
    const sections=[...main.querySelectorAll(':scope > .card')];
    for(const [title,pattern] of [['本轮派遣',/这一轮|本轮|本次派遣/],['今日计划',/全天|全天计划/],['在途队伍',/在途|正在派出|正在探险/],['主题队伍',/主题/]]){
      const el=sections.find(c=>!c.hidden&&pattern.test(c.querySelector(':scope>h3,:scope>summary')?.textContent||''));
      if(!el)continue;
      const a=document.createElement('button');a.type='button';a.textContent=title;if(title==='今日计划')a.dataset.plan2113='';
      a.onclick=()=>{if(el.tagName==='DETAILS')el.open=true;el.scrollIntoView({block:'start'})};links.push(a);
    }
  }
  if(links.length>=2||TAB==='ug'&&links.length){
    const nav=document.createElement('div');nav.className='jump84';nav.append(...links);
    if(TAB==='wild')main.querySelector('[data-wq-panel]')?.after(nav);
    else if(['bosses','raids','dex'].includes(TAB)){
      const fold=document.createElement('details');fold.className='jumpFold86';fold.dataset.fold='jump-'+TAB;
      const title=document.createElement('summary');title.textContent=TAB==='bosses'?'按地区跳转':TAB==='wild'?'目标与记录':TAB==='dex'?'图鉴目录':'团战分类';
      fold.append(title,nav);main.prepend(fold);
    }else main.prepend(nav);
  }
  compact91(main);
  const stops=main.querySelectorAll('.pcp-prog [data-stop-calc]');
  if(stops.length>1){
    const [first,...rest]=stops;
    for(const b of rest)b.remove();
    first.textContent='停止后台计算';
    first.title='停止共享计算队列，保留已完成的结果';
    main.prepend(first);
  }
  const skillTop=main.querySelector('#skills94');
  if(skillTop&&TAB==='box')main.prepend(skillTop);const step=main.querySelector('.next105');if(step)main.prepend(step);const urgent=main.querySelector('.urgent2112');if(urgent)main.prepend(urgent);
  if(skillJob&&skillSpecs.get(skillJob.key)?.status93&&![...main.querySelectorAll('[data-skill]')].some(x=>x.dataset.skill===skillJob.key))stopSkill();
  if(TAB==='home'&&expanded?.size){
    if(expanded.has('more300'))moreHome300(main.querySelector('[data-fold=more300]'));
    for(const node of main.querySelectorAll(homeDrawers488))if(expanded.has(node.dataset.fold))fillDrawer488(node);
  }
  if(foldStates578?.size)for(const node of main.querySelectorAll('details[data-fold]'))if(foldStates578.has(node.dataset.fold))node.open=foldStates578.get(node.dataset.fold);
  restoreBoss896(main);
  if(TAB==='tower'&&expanded?.has('tower-roster'))fillTowerRoster721(main);
  if(TAB==='breed'||TAB==='dex'){if(TAB==='breed')fillBreedCompact(main);else fillCollectionAdvanced(main);if(foldStates578?.size)for(const node of main.querySelectorAll('details[data-fold]'))if(foldStates578.has(node.dataset.fold))node.open=foldStates578.get(node.dataset.fold);}
  if(wild){
    mountAtlas(main.querySelector('#shine-atlas'));
    const selected=main.querySelector('.ws-period [aria-pressed=true]');
    if(selected){
      const strip=selected.parentElement;
      strip.scrollLeft=selected.offsetLeft-strip.offsetLeft-(strip.clientWidth-selected.offsetWidth)/2;
    }
  }
  MAINHTML=html;
  foldStaticHelp();
  rtify(main);
  if(key600)rememberView600(main,html,key600);
  if(search&&document.activeElement!==search){
    const input=main.querySelector('#'+search.id);
    input?.focus({preventScroll:true});
    input?.setSelectionRange(...cursor);
  }

}
let ugDemand89=false,scope89='',changingScope674=false;
function syncScope89(){
  if(TAB!=='ug'&&ugGeodes867){ugGeodes867=false;geodePane867?.close()}
  if(TAB!=='ug')ugDemand89=false;else if(!scope89.startsWith('ug|'))ugDemand89=true;
  const next=TAB+'|'+(TAB==='ug'?(ugDemand89?'on:'+ugPreference+':'+ugStartPref602+':'+(ugPreference==='mega'?ugGem745:''):false):TAB==='raids'||TAB==='bosses'?BOPEN:'');
  if(next===scope89)return;
  const prev=scope89;scope89=next;
  if(support689){clearTimeout(support689.timer);support689=null}
  if(prev&&prev!=='ug|false'&&!fullRun&&/^(ug|bosses|raids|lv|story)\|/.test(prev)){
    // cancel() notifies listeners synchronously. The caller is already
    // opening the next view, so this is not a finished simulation.
    changingScope674=true;
    try{window.PCP_CACHE?.cancel?.(true)}finally{changingScope674=false}
  }
}
pcpAppBus588.on(document,'click',e=>{
  if(TAB==='ug'&&e.target.closest?.('[data-ug-demand]')){ugDemand89=!ugDemand89;render()}
});
// A page supplies its best verified candidate once, during its existing render.
let advice105=null;
function advise105(action,reason,tab='',label='查看'){
  advice105={action,reason,tab,label};
}
pcpAppBus588.on(document,'click',e=>{
  if(!e.target.closest?.('[data-live105]')||!SNAP)return;
  const live=activeRaid105();
  if(!live.active){render();return}
  todoNav727(e.target.closest('[data-live105]'),'raids');
  TAB='raids';Object.assign(bfilt('raid'),{cat:'all',gen:'all',cant:false});
  BOSS_LAST_REC=null;BOSS_SETMSG=null;clearTimeout(BOSS_SETTIMER);
  BOPEN=String(live.id);BSCROLL=true;render();scheduleVisible(true);
});
function activeRaid105(){
  return PCP.raidPriority105(SNAP,PCP.ugDate(),C.bossZone(SNAP.program8?.mega));
}
function pageAdvice105(){
  if(['farm','giant','gain','rem'].includes(TAB)||TAB==='home'||!SNAP||SNAP.lockOnly)return '';
  const live=activeRaid105(),now=Date.now();
  const raid=()=>advise105(nm(live.id)+' · '+live.stage,'北京时间 '+BJ(PCR.nextParis(null,0,0,now))+' 截止，先核对主力是否空闲。','raids','配队');
  const ug=()=>{
    const r=cacheGet('ugday')?.res,goal=PCP.ugGoal(SNAP),pick=price106(r)?.picks[0];
    if(pick)advise105(name106(pick),(BIOME[pick.b]||pick.b)+' · 每趟预计多 '+size106(pick.gain)+(goal==='legend'?' 颗':' 个')+PCP.ugGoals[goal]+'。','ug','看收益');
  };
  if(TAB==='ug'){
    const roster=ugView(),state=dayAgenda123(now);
    const {best,goal,back,canSend,guard}=state;
    if(back)advise105('先领回 '+back+' 队',state.raidBack?'团战成员已归来，先领队再挑战。':'归队后再分配空闲成员。');
    else if(!roster.current)advise105('先在游戏打开地下通道','同步今日区域、可派次数和已用成员。');
    else if(!roster.runs){if(live.active)raid();else if(state.candy.left)advise105('今天已派满，准备下一轮','工厂还有 '+state.candy.left+' 次。','candy','工厂');else advise105('今天已派满','继续补异色图鉴。','wild','队列')}
    else if(best)advise105('本轮优先 '+(BIOME[best.b]||best.b)+' · 从 '+best.start+' 层出发','预计 '+PCP.ugGoals[goal]+' '+PCP.ugAmount(goal,best.value)+'，其他队可并行。');
    else if(!canSend)advise105(state.open.length?'等待成员空闲':'等待地下归队',guard.held.length?'团战主力留队中。':'当前没有空闲队位或不足三名可派成员。');
    else advise105('按剩余 '+roster.runs+' 趟配队','目标为'+PCP.ugGoals[goal]+'，同一只每天只派一次。');
  }else if(TAB==='lv'||TAB==='box'){
    if(live.active)raid();
    else if(TAB==='box'||trainingView!=='feed'&&GOAL==='ug:all'){
      ug();
      if(!advice105)advise105('先找能提高地下收益的成员','按当天可用队伍比较练满和升阶后的掉落。','ug','算收益');
    }
  }else if(TAB==='bosses'){
    if(live.active){
      const plan=bossPlanFor(live.id,6,bossRule('mega'),0);
      raid();
      if(plan?.team?.length===6&&!plan.quick&&!plan.stale){
        const B=bossBusy671(),busy=plan.team.filter(m=>B.has(String(m.u)));
        const q=raidClock84(plan,B,now,PCR.nextParis(null,0,0,now));
        advice105.action=nm(live.id)+' · '+live.stage+' · '+({collect:'先领回已归队主力',late:'主力赶不上，先看替补',manual:'先核对外出队员',wait:q.available?'先用替补挑战':'检查回程与替补',ready:plan.win>=.8?'主力出战':'先看培养试算'}[q.status]);
        advice105.reason=(busy.length?'外出 · '+busy.map(m=>nm(m.i)).join('、'):'主队模拟胜率 '+pct(plan.win))+' · '+BJ(PCR.nextParis(null,0,0,now))+' 截止';
      }
    }else return '';
  }else if(TAB==='mega'){
    return '';
  }else if(TAB==='dex'){
    if(live.active)raid();else return '';
  }else if(TAB==='breed'){
    const ready=(SNAP.eggs||[]).filter(e=>e.hatchAt>0&&e.hatchAt<=now);
    if(ready.length)advise105('先领取 '+ready.length+' 枚蛋','空出孵化槽后再配下一组。');
  }else if(TAB==='wild'){
    return ''; // The live card already explains the next action.
  }else if(TAB==='bloc'){
    const e=PCP.eventDaily(SNAP,'bloc',now),id=SNAP.program8?.day===PCP.ugDate()&&SNAP.program8.bloc?.boss;
    if(!e.left&&!SNAP.bloc?.run)advise105('先看口味培养缺口',e.text,'lv','培养');
    else if(SNAP.cur?.zone)advise105('先退出传说区域','区域等级限制会影响方块战表现。');
    else if(id)advise105('优先打 '+nm(id),'按今天的口味配队，剩 '+e.left+' 次。');
  }else if(TAB==='candy'){
    const e=PCP.eventDaily(SNAP,'candy',now);
    if(SNAP.candy?.run)advise105('继续本趟糖果工厂','本趟已扣次数。奖励过层即到账。');
    else if(!e.unlocked)advise105('先拿丰缘冠军徽章','解锁糖果工厂后再配队。','story','主线');
    else if(!e.left){advice105=null;if(live.active)raid();else ug();if(!advice105)advise105('查看今日糖果分配',e.text,'lv','培养')}
  }else if(TAB==='story'&&roam219){
    advise105('游走 · '+nm(roam219),'按现有战力推荐主力，换队后再前往目标章节。');
  }else if(TAB==='story'&&STORY_LAST_REC){
    const x=STORY_LAST_REC,i=x.team.findIndex((m,i)=>m.l<x.levels[i]);
    advise105(i<0?'按推荐顺序挑战 '+x.label:'先把 '+x.names[i]+' 练到 '+x.levels[i]+' 级',i<0?'这组成员已达到模拟目标等级。':'达到推荐等级后复查全队胜率。');
  }
  const fallback={
    story:['先核对当前挑战','按剧情上限试算，不足时再换人或练级。'],league:['先选未通关的联盟档位','按整轮连战比较队伍。'],
    bloc:['先同步今天的方块首领','选择今日口味后查看阵容。'],tower:SNAP?.tower||SNAP?.mons?.length?null:['先同步本周规则','按可上场的成员估算开局与替补。'],
    candy:['先确认今天的工厂属性','手选属性仅供预演，等当天名单同步后再派。'],

    breed:['先找可配对的亲本','优先能补新异色的家族。','dex','查缺口'],lv:['按要打的目标选培养对象','先看提升收益，再投入宝石。'],
    rem:['先开限时活动提醒','留足组队与归队时间。'],gain:['先看最近一段有效挂机记录','比较每小时收益后再调整路线。','farm','路线']
  };
  if(!advice105&&fallback[TAB])advise105(...fallback[TAB]);
  if(!advice105)return '';
  const {action,reason,tab,label}=advice105;
  const direct=live.active&&tab==='raids';
  const jump=direct?'<button data-live105>配队 ›</button>':tab&&tab!==TAB?`<button data-t="${tab}">${esc(label)} ›</button>`:'';
  return `<aside class="next105"><div><b>${esc(action)}</b><small>${esc(reason)}</small></div>${jump}</aside>`;
}

// The event guide owns these two pages. Never start the old comparison, picker
// and guide just because a hidden fold is being rendered.
function eventPage404(kind){
  const run=SNAP?.[kind]?.run;
  if(!run)return '';
  const line=kind==='candy'?'糖果工厂进行中'+(Number.isInteger(+run.floor)?' · 第 '+Number(run.floor)+' 层':''):'方块挑战进行中';
  return '<section class="card"><b>'+line+'</b><p>结束后按剩余次数重新计算。</p></section>';
}
let investView140;
function trainingPage140(){
  if(!['candy','bloc','tower'].includes(TAB)||!SNAP?.mons||!window.PCInvestView)return investView140?.stop();
  if((TAB==='candy'||TAB==='bloc')&&SNAP[TAB]?.run)return investView140?.stop();
  investView140??=PCInvestView.controller((file='evtworker.js')=>spawnWorker588(file,'invest',true),'data/',nm,(el,m)=>{
    if(!m)return;
    const box=document.createElement('span');box.innerHTML=sprImg(m.i,m.s,'face302');
    el.prepend(box);if(m.u!=null){Object.assign(el.dataset,{ugMember:m.u,form:m.i,sh:+!!m.s});el.tabIndex=0;el.setAttribute('role','button')}
  });
  const main=$('#main');
  investView140.mount(main,TAB,SNAP,CFST.day,CFST.plan,null,null,TWST.idle,reserve172());
  if(TAB==='tower'){
    // Keep the opening team above the asynchronous training results on an idle hit too.
    const card=main.querySelector(':scope > [data-pcp="training140"] ~ #towercard');
    if(card)main.querySelector(':scope > [data-pcp="goals635"],:scope > [data-pcp="training140"]').before(card);
  }
}
pcpAppBus588.on(window,'pcp-goal635',()=>{if(TAB==='tower'&&!document.hidden)render();else refreshQueue642()});
function refreshQueue642(){
  if((TAB==='home'||TAB==='lv'&&trainingView==='endgame')&&SNAP&&!document.hidden){
    MAINHTML=null;render();
  }
}
let bossProgressRenderTimer588=0,bossProgressRenderRaf588=false;
function cancelBossProgressRender588(){
  if(!bossProgressRenderTimer588)return;
  try{bossProgressRenderRaf588&&typeof cancelAnimationFrame==='function'
    ?cancelAnimationFrame(bossProgressRenderTimer588):clearTimeout(bossProgressRenderTimer588)}catch(e){clearTimeout(bossProgressRenderTimer588)}
  bossProgressRenderTimer588=0;bossProgressRenderRaf588=false;
}
function renderAfterBossProgress588(){
  if(!['bosses','raids'].includes(TAB)){render();return}
  if(bossProgressRenderTimer588)return;
  const raf=typeof requestAnimationFrame==='function';
  bossProgressRenderRaf588=raf;
  bossProgressRenderTimer588=raf
    ?requestAnimationFrame(()=>{bossProgressRenderTimer588=0;bossProgressRenderRaf588=false;if(!document.hidden)render()})
    :setTimeout(()=>{bossProgressRenderTimer588=0;bossProgressRenderRaf588=false;if(!document.hidden)render()},0);
}
function render(){
  // A direct navigation or snapshot refresh supersedes a queued worker paint.
  // This also keeps the BOSS card from being torn down twice in one frame.
  cancelBossProgressRender588();
  if(TAB!=='breed'){breedView767=null;parkGuide860=false}
  if(TAB!=='box')leaveBoxSource699();
  if(TAB!=='bosscalc'||document.hidden)window.PCBossCalc584?.stopSizes667?.();
  if(TAB!=='elite876'||document.hidden)window.PCElite876?.stop();
  if(TAB!=='megashiny630'||document.hidden)window.PCMegaShinyGuide630?.stop?.();
  if(SNAP&&(TAB==='home'||TAB==='lv'&&trainingView==='endgame'))window.PCInvestView?.warmGoals642?.(SNAP,refreshQueue642);
  stopBlocAuto();if(TAB!=='wild')PCP.stopWild521?.();if(TAB!=='raids'&&panel417)end417();if(press225&&TAB==='story'){defer225=true;return}if(TAB!=='tower'||document.hidden)clear184();if(investView140&&(!['candy','bloc','tower'].includes(TAB)||document.hidden))investView140.stop();if(TAB!=='ug'||document.hidden||!ugDemand89)stopCompare108();syncScope89();if(TAB!=='league'||document.hidden)stop89();if(job7&&(document.hidden||job7.tab!==TAB))stop7();if(skillJob&&(document.hidden||skillJob.tab!==TAB))stopSkill();if(TAB!=='candy')stop313();if(replayJob&&replayJob.tab!==TAB)stopReplay();if(document.hidden){HIDDENDIRTY=true;return}if(TAB!=='tower')stopTowerTrial();if(TAB!=='giant'&&giantJob)cancelGiant884();RT0=performance.now();try{if(SNAP)C.ensureTiers(SNAP)}catch(e){report588('render.tiers',e)}try{const PK={bosses:['bossUps','bossAlt','boss','bossCur'],raids:['bossUps','bossAlt','boss','bossCur'],ug:['ugday','ug','cur'],lv:['ugult','lv','ug'],story:['story']}[TAB];if(PK&&window.PCP_CACHE&&PCP_CACHE.prioritizeKind)PCP_CACHE.prioritizeKind(PK)}catch(e){report588('render.priority',e)}if(document.title!=="Poke'Catch 规划器")document.title="Poke'Catch 规划器";try{let ck=document.getElementById('pcpclock');const b=!ck&&document.querySelector('header .brand');if(b){ck=document.createElement('span');ck.id='pcpclock';b.appendChild(ck);const tk=()=>{if(document.body.classList.contains('embedded-card'))return;const time=PCR.HM(Date.now());if(ck.textContent!==time)ck.textContent=time};tk();pcpEvery(tk,10000)}}catch(e){report588('render.clock',e)}const same=LASTTAB===TAB;const prevTab=LASTTAB;if(!same&&TAB==='wild'){WCATCH505=true;if(huntByPeriod)defaultWild105()}if(!same&&prevTab==='wild')defaultWild105();LASTTAB=TAB;if(!same)pcpWakePage();if(!fullRun&&!same&&prevTab!==null&&window.PCP_CACHE&&(PCP_CACHE.busy||PCP_CACHE.pendingArgs))(PCP_CACHE.cancel||PCP_CACHE.stop)();if(!same)scheduleVisible(true);if(!SNAP){MAINHTML=null;$('#main').inert=false;$('#main').innerHTML=`${TAB==='home'?releaseCard()+newsCard():''}<section class="card"><h3>还没有存档数据</h3><p>${window.PCP_HOWTO||'等待游戏页自动同步存档。'}</p></section>`;return}
  if(!same)readPoint727=null;
  if(pendingJump)applyTodo727(pendingJump);
  if(!same||Date.now()-sampleAt7>=300000){sampleAt7=Date.now();auditRecord7()}
  if(TAB!=='pad881'||document.hidden)window.PCPad881?.stop();
  const f=TAB==='pad881'?()=>battleHub567()+'<div id="pad881"></div>':{home,trade:tradeGuide107,casino:casino2111,league:()=>battleHub567()+leaguePage89(),elite876:()=>battleHub567()+'<div id="elite876"></div>',story:storyModes219,bosses:()=>battleHub567()+bosses()+shelf94(),bosscalc:()=>battleHub567()+bossCalcPage584(),megashiny630:()=>battleHub567()+'<div id="megashiny630-root"></div>',raids:()=>battleHub567()+bosses('raid'),bloc:()=>eventPage404('bloc'),candy:()=>eventPage404('candy'),tower:()=>'<section class="v7-panel"><button data-pilot7="tower">跟踪本轮</button></section>'+(towerCard()||'<section class="card">正在读取对战塔数据</section>'),ug:underground,lv:leveling,giant:()=>farmHub567()+giantPage(),mega,wild:wildPanel,farm:()=>farmHub567()+farm(),breed:()=>parkGuide860?'<div id="park-guide860"></div>':breed()+breed7(),dex,box,rem:reminderPage,gain:()=>farmHub567()+gainPage()+history7()+gainOverview162()}[TAB];
  const navChanged=refreshNav220();
  function alignRail600(){
    if(!navChanged||window.innerWidth>620)return;
    // Read geometry after the new page is mounted. A reused rail can be
    // scrolled in either direction. Use CSS pixels even under panel zoom.
    const row=document.getElementById('tabs').querySelector('.subtabs');
    if(!row)return;
    const active=row.querySelector('button.on');
    if(!active)return;
    if(active===row.firstElementChild){row.scrollLeft=0;return}
    const x=active.offsetLeft-row.offsetLeft,w=active.offsetWidth,visible=row.clientWidth;
    if(x<row.scrollLeft||x+w>visible+row.scrollLeft)row.scrollLeft=x-(visible-w)/2;
  }
  const seq=++renderSeq,renderTab=TAB,main=document.getElementById('main');
  if(!same){MAINHTML=null;if(!main.firstChild)main.innerHTML='<div class="busy">…</div>';main.inert=true}clearTimeout(renderTimer);
  // Coalesce simple page changes before the next frame. Keep the existing
  // timer yield for computation pages and same-page scroll/focus restoration.
  if(!same&&['home','rem','dex','box'].includes(TAB))queueMicrotask(paint218);
  else renderTimer=setTimeout(paint218,0);
  function paint218(){if(pcpAppBus588.paused||seq!==renderSeq||TAB!==renderTab||document.hidden)return;
    main.inert=false;
    const preserve=same&&!BSCROLL&&!MSCROLL&&!pendingJump&&!PJUMP;
    if(preserve&&performance.now()<moving218){renderTimer=setTimeout(paint218,150);return}
    let restore;
    try{renderAgenda123=null;
    if(today2112?.open)try{paintToday2112()}catch(err){console.warn('今日安排',err)}
    advice105=null;
    const bcKeep584=TAB==='bosscalc'&&same&&document.getElementById('bc584-root')&&window.PCBossCalc584?._state?.owner===(PCP.ugOwner(SNAP)||'');
    const megaKeep630=TAB==='megashiny630'&&same&&document.getElementById('megashiny630-root')?._owner630===(PCP.ugOwner(SNAP)||'');
    const keepPad881=TAB==='pad881'&&same&&document.getElementById('pad881');
    const keepElite876=TAB==='elite876'&&same&&document.getElementById('elite876');
    if(!bcKeep584&&!megaKeep630&&!keepElite876&&!keepPad881){
      const page=(TAB==='box'?shelf94():'')+f();let tip='';try{if(!parkGuide860&&TAB!=='candy'&&TAB!=='bloc'){if(TAB!=='pad881'&&TAB!=='raids'&&TAB!=='bosscalc'&&TAB!=='elite876'&&TAB!=='megashiny630'&&!(TAB==='lv'&&trainingView==='endgame'))tip=pageAdvice105();tip=nextRoute123()+tip}}catch(e){console.warn('next105',e)}const html=tip+page;if(html!==MAINHTML||TAB==='home'&&homeParts212?.token!==painted212?.token&&main.querySelector('[data-fold="todo164"][open],[data-fold="goals164"][open]')||TAB==='lv'&&trainingView==='scores'&&$('#score-card')?._snapshot!==SNAP||TAB==='lv'&&trainingView==='endgame'&&$('#endgame565-card')?._snap!==SNAP||TAB==='box'&&$('#boxg')?._snap!==SNAP){if(preserve)restore=anchor218(main);paintMain(html,same)}
      if(TAB==='breed'&&parkGuide860)PCP.penFun860.mount(main.querySelector('#park-guide860'),SNAP,D.species.sp,sprImg,esc);
      if(TAB==='wild'&&main.querySelector('[data-snipe-slot]')){syncSnipeLog();refreshSnipeBook()}
      if(TAB==='ug'&&ugGeodes867)showGeodes867();
      else if((TAB==='ug'||TAB==='lv'&&trainingView==='plan')&&ugRanks302&&ugRanks302.snap!==SNAP)refreshUgProgress874(SNAP);
      if(TAB==='ug'&&ugDemand89&&!ugGeodes867)refreshUgComparison874(main.querySelector('[data-fold="theory84"][open]'));
      if(TAB==='casino')refreshCasino2111();
      if(TAB==='bosscalc'&&window.PCBossCalc584){const bcEl=document.getElementById('bc584-root');if(bcEl)window.PCBossCalc584.bindEvents(bcEl,bossCalcCtx584())}
    }
    if(TAB==='elite876')mountElite876(document.getElementById('elite876'));
    if(TAB==='pad881')mountPad881();
    if(TAB==='megashiny630'){
      const el=document.getElementById('megashiny630-root');
      if(megaKeep630)el._guide630?.refresh(SNAP);
      else mountMega630(el);
    }
    if(TAB==='raids')refresh417();trainingPage140();
    if(TAB==='candy'&&SNAP.candy?.run)window.PCInvestView?.switchAdvice635?.(main,SNAP,TAB)
    }catch(e){MAINHTML=null;$('#main').innerHTML='<section class="card warn">这一页算的时候出错了：'+esc(e.message)+'</section>';console.error(e)}
    alignRail600();
    const g=document.getElementById('goal');if(g&&!g.oninput)g.oninput=g.onchange=()=>{if(!g.isConnected||GOAL===g.value)return;GOAL=g.value;saveGoal();if(!fullRun&&window.PCP_CACHE)(PCP_CACHE.cancel||PCP_CACHE.stop)();scheduleVisible(true);render()};
    if(TAB==='dex'){
      const df=document.getElementById('dexf');if(df&&!df.oninput)df.oninput=df.onchange=()=>{if(!df.isConnected||DEXF===df.value)return;DEXF=df.value;dexPage=0;localStorage.setItem('pcp-dexf',DEXF);render()};
    }
    if(TAB==='box'){
      const bf=document.getElementById('boxf');if(bf&&!bf.oninput)bf.oninput=bf.onchange=()=>{if(!bf.isConnected||BOXF===bf.value)return;boxSource699=null;boxPage=0;BOXF=bf.value;localStorage.setItem('pcp-boxf',BOXF);render()};
      const bs=document.getElementById('boxsort');if(bs&&!bs.oninput)bs.oninput=bs.onchange=()=>{if(!bs.isConnected||BOXSORT===bs.value)return;boxPage=0;BOXSORT=bs.value;localStorage.setItem('pcp-boxsort',BOXSORT);render()};
    }
    placeBossDetail(BSCROLL);
    const visit=bossViews896.get(TAB);
    if(visit?.anchor){
      if(!same&&!BSCROLL&&!pendingJump&&!PJUMP)visit.anchor();
      visit.anchor=null;
    }
    BSCROLL=false;
    if(TAB==='mega')placeMegaDetail(MSCROLL);
    MSCROLL=false;restore?.();finishJump();
    if(PJUMP){PJUMP='';setTimeout(pcpScrollWild,60)}
    }
}
const PKINDS={bosses:['boss','bossCur'],raids:['boss','bossCur'],ug:['ug','ugday','cur'],lv:['lv'],story:['story']};
let BOSS_EXTRA_TRIED=new Set();
let fullRun=null,extraRun=null,extraTimer=0;
function showExtras(){
  if(!extraRun)return;
  const labels=[];
  for(const [name,state,arg] of [['糖果',CFST,extraRun.candy],['对战塔',TWST,extraRun.week]]){
    if(arg)labels.push(name+' '+(state.busy===arg?'计算中':state.err[arg]||state.tries[arg]?'未完成':'已完成'));
  }
  if(extraRun.bloc)labels.push('方块 '+(BLOCBUSY?'计算中':Object.values(BLOCC).some(result=>!result.err)?'已完成':'未完成'));
  $('#recalc-extra').textContent=labels.join(' · ');
}
function watchExtras(){
  clearInterval(extraTimer);extraTimer=0;
  if(document.hidden||!extraRun)return;
  monitorExtras();
  if(extraRun)extraTimer=setInterval(monitorExtras,1000);
}
function monitorExtras(){
  if(document.hidden||!extraRun)return;
  showExtras();
  if(!giantJob?.worker&&!BLOCBUSY&&!CFST.busy&&!TWST.busy){clearInterval(extraTimer);extraRun=null}
}
function showFullRun(progress){
  const run=fullRun;
  if(!run)return;
  const bar=$('#recalc-progress'),status=$('#recalc-status');
  const paused=document.hidden||run.paused;
  const active=progress.running||paused;
  $('#recalc-all').disabled=active;
  bar.hidden=$('#recalc-stop').hidden=!active;
  if(!active){
    status.textContent=PCP_CACHE.failed?(progress.err==='你点了停止'?'已停止':'计算中断：'+progress.err):'主队列已完成 · '+run.count+' 项';
    if(progress.limited){
      status.textContent='本轮完成 '+(run.count-progress.total+progress.done)+'/'+run.count+' 项，已保留结果';
      $('#recalc-all').textContent='继续剩余项';
    }else $('#recalc-all').textContent='全部重算';
    fullRun=null;return;
  }
  if(paused){status.textContent='已暂停，返回后继续';return}
  const state=PCP_CACHE.progressFor(run.kinds);
  const done=run.count-progress.total+progress.done;
  const work=(progress.jobs||[]).reduce((sum,job)=>sum+(job.done?1:job.fraction||0),0);
  bar.value=Math.min(99.99,100*(run.count-progress.total+work)/run.count);
  status.textContent=`全部重算 ${done}/${run.count} · ${bar.value.toFixed(2)}%`+(state.eta?` · 约剩 ${calcDuration(state.eta)}`:'');
}
function scheduleFullRun(fresh){
  PCJ.setData(D);
  const jobs=PCJ.allJobs(SNAP,D.guides),ids=D.guides._theo||[];
  for(const biome of C.ugBiomes())jobs.push({k:'lv',goal:'ug:'+biome});
  for(const mode of ['obtainable','all'])jobs.push({k:'ugult',mode,ids});
  if(GOAL!=='ug:all')jobs.push({k:'lv',goal:GOAL});
  const story=storySelectedItem();
  if(story?.target?.team?.length)jobs.push({k:'story',solo:STORY_SOLO,tid:story.key,label:story.label,target:story.target,gate:gate7});
  const today=ugView().current;
  const unique=[...new Map(jobs.filter(job=>today||!PCJ.usesUgRoster(job)).map(job=>[PCJ.tagOf(job),job])).values()];
  if(fresh){
    window.PCPad881?.reset();
    window.PCElite876?.reset();memo94.clear();stop89();job89=null;stopTowerTrial();towerTrial=null;PCP_CACHE.invalidateAll();ugCache=null;BOSS_EXTRA_TRIED.clear();FBK.clear();
    localStorage.removeItem('pcp-bloc');BLOCC={};
    const blocId=CFST.day?.bloc?.boss||D.guides.bloc?.bosses?.find(entry=>+entry.id===+BOPEN)?.id;
    if(blocId)blocCard({bid:+blocId},true);
    const candy=PCF.preview108(SNAP,CFST,PCP.ugDate()).ty;
    extraRun={bloc:blocId};
    if(CFB?.runtime?.id){
      if(candy){extraRun.candy=candy;cfAsk(candy,true)}
      if(window.PCT?.weekKey){extraRun.week=PCT.weekKey();twAsk(extraRun.week,true)}
    }
    if(giantJob)cancelGiant884();giantRetryKey='';
    scoreJob=null;
    watchExtras();
  }
  fullRun={kinds:[...new Set(unique.map(job=>job.k))],count:unique.length};
  PCP_CACHE.schedule(SNAP,D.guides,D.meta,(window.PCP_VERSION||'0')+'|calc-stage4-start1',{jobs:unique,force:1});
}
$('#recalc-all')?.addEventListener('click',()=>{
  if(!SNAP||fullRun||document.hidden)return;
  lastLiveCalcAt572=0;if(deferredSnap572)flushDeferred572(true);
  try{scheduleFullRun(!window.PCP_CACHE?.prog?.limited);render()}catch(error){
    fullRun=null;$('#recalc-all').disabled=false;$('#recalc-status').textContent='重算未启动：'+error.message;
  }
});
// The training tab can be the first place someone looks at a boss. No
// foreground preview here. Request a reserve only if its main team needs one.
function trainingBossJobs674(){
  if(!GOAL.startsWith('boss:'))return null;
  const bid=+GOAL.slice(5),elite=!!(D.guides.legends?.[bid]&&bossTier(bid).elite);
  const base=PCJ.bossJobs(D.guides,bid,null,SNAP).find(j=>j.bid===bid&&!!j.elite===elite);
  if(!base)return null;
  const row={},plan=bossPlanFor(bid,base.size,base.rule,elite,row);
  const alt=row.needsAlt674||plan?.altQuick?{k:'bossAlt',bid,size:base.size,rule:base.rule,elite:base.elite||0}:null;
  return {base,alt};
}
function scheduleVisible(force){syncScope89();if(TAB==='ug'||fullRun||document.hidden||!SNAP||!window.PCP_CACHE||!window.PCJ)return;const kinds=PKINDS[TAB];if(!kinds)return;try{PCJ.setData(D);let jobs=[];
    if(TAB==='story'){
      if(roam219)return;
      const sel=storySelectedItem();
      if(!sel||!(sel.target&&sel.target.team&&sel.target.team.length))return;
      jobs=[{k:'story',solo:STORY_SOLO,tid:sel.key,label:sel.label,target:sel.target,gate:gate7}];
    }else if(TAB==='bosses'||TAB==='raids'){
      if(!BOPEN)return; // syncScope89 already cancelled work for the previous selection.
      const isRaid=TAB==='raids';
      const vis=bossScope(bossList(),isRaid,bfilt(isRaid?'raid':'boss')).filter(b=>(!isRaid||!MEGA_RAID_L.includes(b.bid)||ordinary440)&&String(b.bid)===BOPEN&&!b.roaming222);
      if(!vis.length)return;
      const visKeys=new Set(vis.map(b=>b.bid+'|'+b.size+'|'+(b.isLeg&&b.tier&&b.tier.elite?1:0)));
      const {current,boss}=PCJ.battleJobs466(SNAP,D.guides,+BOPEN,visKeys);
      const baseJobs=current.concat(boss);
      // P-05/P-06：只算展开的首领，拆分 bossUps（展开才算）和 bossAlt（仅对主力被占用的首领算）
      jobs=baseJobs.map(j=>j.k==='boss'?{...j,noUps:1,splitAlt:1}:j);
      for(const b of vis){
        const el=(b.isLeg&&b.tier&&b.tier.elite)?1:0;
        if(b.plan&&b.plan.anyBusy&&b.plan.altQuick)jobs.push({k:'bossAlt',bid:b.bid,size:b.size,rule:b.rule,elite:el});
        if(BOPEN&&String(b.bid)===BOPEN&&b.plan&&b.plan.win<=0.995&&b.plan.ups==null)jobs.unshift({k:'bossUps',bid:b.bid,size:b.size,rule:b.rule,elite:el});
      }
    }else if(TAB==='lv'){
      if(trainingView!=='plan')return;
      jobs=[{k:'lv',goal:GOAL}];const ids=D.guides._theo||[];
      if(GOAL.startsWith('ug:')){const bs=GOAL==='ug:all'?C.ugBiomes():[GOAL.slice(3)];jobs.push(...bs.map(b=>({k:'ug',b})));jobs.push({k:'ugult',mode:ugMode874(),ids})}
      else if(GOAL.startsWith('boss:')){
        const {base,alt}=trainingBossJobs674()||{};
        if(base){
          jobs.push({...base,noUps:1,splitAlt:1});
          if(alt)jobs.push(alt);
          if(ids.length)jobs.push({k:'theo',scope:'boss',bid:base.bid,size:base.size,rule:base.rule,elite:base.elite||0,ids});
        }
      }
    }else{
      jobs=PCJ.allJobs(SNAP,D.guides).filter(j=>kinds.includes(j.k));
    }
    if(!jobs.length)return;
    PCP_CACHE.schedule(SNAP,D.guides,D.meta,(window.PCP_VERSION||'0')+'|calc-stage4-start1',{jobs,force:force?1:0})}catch(e){console.warn(e)}}
function calcDuration(seconds){
  const n=Math.ceil(seconds),m=Math.floor(n/60);
  if(n<60)return n+' 秒';
  if(m<60)return m+' 分'+(n%60?' '+n%60+' 秒':'');
  return Math.floor(m/60)+' 小时'+(m%60?' '+m%60+' 分':'');
}
function progFor(kinds,label){if(!window.PCP_CACHE||!PCP_CACHE.progressFor)return '';const P=PCP_CACHE.progressFor(kinds);if(!P.running)return '';
  return progBar(`${label} ${P.done}/${P.total}`,P.done,P.total,P,kinds)}
function progBar(label,done,total,P,kinds){if(!total)return '';const pct=P&&P.pct!=null?P.pct:Math.max(0,Math.min(100,Math.round(100*done/total)));
  const eta=P?.waiting?' · '+esc(P.waiting):P?.eta>0?' · 约剩 '+calcDuration(P.eta):P?.running?' · 正在测算用时':'';
  return `<div class="prog pcp-prog" data-kinds="${(kinds||[]).join(',')}" data-label="${esc(String(label).replace(/ \d+\/\d+$/,''))}"><div class="prog-h">${esc(label||'配队中')} · <b>${pct}%</b>${eta}</div><div class="prog-bar"><i style="width:${pct}%"></i></div><button class="prog-stop" data-stop-calc="1" title="停下后台计算">停止计算</button></div>`}
// 0.4.21：快照签名改成逐只哈希宝可梦字段 + 其余小字段原文（与 save-worker 同一算法），不再每次拼十几万字
const SSH=new Map();function ssh(x){let h=SSH.get(x);if(h!==undefined)return h;let a=0x811c9dc5,b=0x9e3779b1;for(let i=0;i<x.length;i++){const c=x.charCodeAt(i);a=Math.imul(a^c,16777619);b=Math.imul(b^c,2246822519)}h=[a>>>0,b>>>0];if(SSH.size>20000)SSH.clear();SSH.set(x,h);return h}
function snapSigLite(snap){let a=0x12345678,b=0x9abcdef0;const mix=(x,y)=>{a=Math.imul(a^x,16777619)+y|0;b=Math.imul(b^y,2246822519)+x|0;b^=b>>>15};const mons=snap.mons||[];mix(mons.length,7);
  for(const m of mons){for(const k in m){const v=m[k];const kh=ssh(k);if(typeof v==='number'){mix(kh[0]^(v|0),kh[1]^(Math.floor(v/4294967296)|0));if(v!==Math.floor(v)){const h=ssh(String(v));mix(h[0],h[1])}}else if(typeof v==='string'){const h=ssh(v);mix(kh[0]^h[0],kh[1]^h[1])}else if(v==null)mix(kh[0],kh[1]^(v===null?1:2));else{const h=ssh(JSON.stringify(v));mix(kh[0]^h[0],kh[1]^h[1])}}mix(0x55,0xaa)}
  const rest={};for(const k in snap)if(k!=='mons'&&k!=='readAt'&&k!=='savedAt435'&&k!=='src')rest[k]=snap[k];return (a>>>0).toString(36)+'.'+(b>>>0).toString(36)+'|'+JSON.stringify(rest)}
let SNAPSIG='',SNAP_SAVE_T=0,SNAP_DIRTY=false;
function flushSnapSave(){clearTimeout(SNAP_SAVE_T);SNAP_SAVE_T=0;if(!SNAP_DIRTY||!SNAP)return;SNAP_DIRTY=false;try{localStorage.setItem('pcp-snap',JSON.stringify(SNAP))}catch(e){report588('snap.write',e)}}
pcpAppBus588.on(window,'pagehide',flushSnapSave);
let pendingSnap=null,dataReady=false,emptyTimer590=0;
function saveAge435(s,now){
  const last=Math.max(PCP.validTime435(s.savedAt435)||0,PCP.validTime435(s.lastTick)||0);
  return last?Math.round((now-last)/60000):null;
}
function updateStamp442(el,s){
  const next=PCP.saveLabel435(s);
  if(el.textContent!==next)el.textContent=next;
}
function refreshStamp435(s){
  const stamp=$('#stamp');
  if(stamp)updateStamp442(stamp,s);
  window.PCGraduateView?.updateClock435?.(document,s);
  const warn=document.querySelector('[data-save-age435]');
  if(warn){
    const age=saveAge435(s,Date.now());
    if(age>30)warn.textContent='上次更新于 '+ago(age)+'，请检查同步';
    else warn.remove();
  }
}
function saveTime435(clock){
  const s=pendingSnap?.s||SNAP;
  if(!PCP.applyClock435(s,clock)||s!==SNAP)return;
  refreshStamp435(s);
}
const HEAVY_PLAN_TABS572=new Set(['bloc','candy','tower','bosses','raids','league','ug','lv','story']);
const RECALC_COOLDOWN572=5*60*1000;
let lastLiveCalcAt572=0,deferredSnap572=null,deferredTimer572=0,lastPanelInput583=Date.now();
for(const ev of ['pointerdown','keydown','click','wheel'])pcpAppBus588.on(window,ev,e=>{
  if(!e||e.isTrusted===false)return;
  lastPanelInput583=Date.now();
  if(deferredSnap572&&!HEAVY_PLAN_TABS572.has(TAB))flushDeferred572(false);
},{capture:true,passive:true});
function clearDeferred572(){clearTimeout(deferredTimer572);deferredTimer572=0;deferredSnap572=null;const st=$('#stamp');if(st)delete st.dataset.deferred572}
function fundamentalChange572(prev,next,tab){
  if(!prev||!next)return true;
  if(PCP.ugOwner(prev)!==PCP.ugOwner(next))return true;
  if(PCP.programKey106(prev.program8)!==PCP.programKey106(next.program8))return true;
  if(!!prev.lockOnly!==!!next.lockOnly||!!prev.client640!==!!next.client640||!!prev.client641!==!!next.client641)return true;
  if(next.client640&&['raids','bosses','ug','candy'].includes(tab)){
    // A saved pick can change without entering a zone or replacing the poster.
    // Never keep the wrong team reserved until the next five-minute refresh.
    if(prev.megaPick640?.id!==next.megaPick640?.id||prev.megaPick640?.w!==next.megaPick640?.w)return true;
    const a=event304(prev,prev.program8?.day),b=event304(next,next.program8?.day);
    if(a?.id!==b?.id||a?.left?.join()!==b?.left?.join())return true;
    if(tab==='raids'||tab==='bosses'){
      if(C.battleStamp736(prev,493)!==C.battleStamp736(next,493)||C.arcRaid873(prev).stage!==C.arcRaid873(next).stage)return true;
      for(const id of PCP.megaIds417){
        const x=prev.elite?.[id],y=next.elite?.[id];
        if(x?.mcTries!==y?.mcTries||x?.cx?.tries!==y?.cx?.tries||x?.mcCaught!==y?.mcCaught||
           x?.t!==y?.t||x?.cx?.caught!==y?.cx?.caught)return true;
      }
    }
  }
  if((tab==='candy'||tab==='tower')&&(prev.autoSwitch??prev.training?.autoSwitch)!==(next.autoSwitch??next.training?.autoSwitch))return true;
  if(tab==='bloc')return prev.bloc?.played!==next.bloc?.played||prev.bloc?.runs!==next.bloc?.runs||prev.bloc?.last?.at!==next.bloc?.last?.at||!!prev.bloc?.run!==!!next.bloc?.run||JSON.stringify(prev.eventTeams?.bloc||[])!==JSON.stringify(next.eventTeams?.bloc||[]);
  if(tab==='candy')return prev.candy?.played!==next.candy?.played||prev.candy?.runs!==next.candy?.runs||prev.candy?.last?.at!==next.candy?.last?.at||!!prev.candy?.run!==!!next.candy?.run||JSON.stringify(prev.eventTeams?.candy||[])!==JSON.stringify(next.eventTeams?.candy||[]);
  if(tab==='tower')return prev.tower?.bestWeek!==next.tower?.bestWeek||prev.tower?.bestFloor!==next.tower?.bestFloor||prev.tower?.runFloor!==next.tower?.runFloor||prev.tower?.runWeek!==next.tower?.runWeek||prev.tower?.top!==next.tower?.top||JSON.stringify(prev.tower?.paid)!==JSON.stringify(next.tower?.paid);
  if(tab==='ug'){
    if(!!prev.localUnder689!==!!next.localUnder689||!!prev.eggServer!==!!next.eggServer)return true;
    if(prev._calcSig&&prev._calcSig===next._calcSig)return false;
    const before=prev===SNAP?ugView():PCP.ugRoster(prev);
    return before.planStamp739()!==PCP.ugRoster(next).planStamp739();
  }
  if(tab==='elite876')return true;
  if(['bosses','raids','bosscalc','megashiny630'].includes(tab)&&
    (prev.league89?.link!==next.league89?.link||prev.towerInput?.to!==next.towerInput?.to||
     JSON.stringify(prev.under?.slots?.map(x=>x?.mons))!==JSON.stringify(next.under?.slots?.map(x=>x?.mons))))return true;
  if(tab==='bosses'||tab==='raids'||tab==='league')return prev.cur?.zone!==next.cur?.zone||!!prev.league89?.active!==!!next.league89?.active||prev.raid?.day!==next.raid?.day||prev.raid?.id!==next.raid?.id;
  return false;
}
function flushDeferred572(manual=false){
  const s=deferredSnap572;clearDeferred572();
  if(s)setSnap(s,manual?'manual':'timer572');
}
// Eggs and individual doors are intentionally outside the worker's combat
// signature. They can still change the checklist when every combatant agrees.
function dexExtras638(s){
  return JSON.stringify([!!s.eggs?.some(e=>+e.id===17201),s.story?.doors445]);
}
function carryPanel638(prev,next){
  const data=collectionCache.get(prev);
  if(data)collectionCache.set(next,data);
  if(scoreJob?.snap===prev)scoreJob={snap:next,scores:scoreJob.scores};
}
function setSnap(s,src){if(!s||!s.mons)return;if(!dataReady){pendingSnap={s,src};return}
  if(emptyTimer590){clearTimeout(emptyTimer590);emptyTimer590=0}
  s.ugGoal=ugPreference;s.ugGem745=ugGem745;s.ugStart=ugStartPref602;s.release106=release106;s.src=src||s.src||'';
  // P-04/P-07：优先复用 save-worker 预算的 _sig 与 _calcSig，避免 UI 主线程重复扫 900 只宝可梦；仅经验/金钱变化不取消后台重算
  const ownerChanged588=SNAP&&PCP.ugOwner(SNAP)!==PCP.ugOwner(s);
  if(ownerChanged588){
    window.PCMegaShinyGuide630?.reset?.(D);
    stopFind842();stopOrdinary506();wildQuery='';
    WLOCK_NOTICE=null;WLOCK_MSG='';WLOCK_TOAST='';
    try{localStorage.removeItem(WL_NOTICE_LS)}catch(e){report588('notice.owner',e)}
  }
  // The game adds eggServer after the save worker computes both signatures.
  const resolverChanged749=SNAP&&(!!SNAP.eggServer!==!!s.eggServer||SNAP.localUnder689!==s.localUnder689);
  const daySig=PCP.programKey106(s.program8),sig=(s._sig||snapSigLite(s))+'|'+daySig;if(SNAP&&!ownerChanged588&&!resolverChanged749&&sig===SNAPSIG&&src!=='manual'){if(!SNAP.readAt||s.readAt>=SNAP.readAt){
    SNAP.readAt=s.readAt;SNAP.savedAt435=s.savedAt435;
    refreshStamp435(SNAP);
  }
  return}
  const csig=s._calcSig?s._calcSig+'|'+daySig:sig,calcChanged=ownerChanged588||csig!==LASTCSIG;
  PCP.trainingSnapshot874(s);
  const panelChanged638=calcChanged||src==='manual';
  if(panelChanged638)clearPanelCache600();
  const checklistChanged638=SNAP&&!calcChanged&&dexExtras638(SNAP)!==dexExtras638(s);
  // VX572/578：非基本面变动（仅金币/经验/战斗计数/背包掉落，!calcChanged）在重计算规划页、盒子及饲育屋蛋数不变时直接跳过重排与 900 怪遍历
  const breedChanged749=SNAP&&TAB==='breed'&&(PCP.penFun860.changed(SNAP,s)||SNAP.eggLaid!==s.eggLaid||SNAP.belue!==s.belue||
    SNAP.wishAt836!==s.wishAt836||SNAP.pen734?.dittoMove!==s.pen734?.dittoMove||SNAP.pen734?.lay?.shiny!==s.pen734?.lay?.shiny||
    SNAP.pen734?.autoBelueFrom!==s.pen734?.autoBelueFrom||SNAP.pen734?.oneFeed!==s.pen734?.oneFeed||
    SNAP.items?.['belue-berry']!==s.items?.['belue-berry']||
    !!SNAP.eggWait165!==!!s.eggWait165||!!SNAP.eggEstimated165!==!!s.eggEstimated165||
    JSON.stringify(SNAP.pen734?.aid)!==JSON.stringify(s.pen734?.aid)||
    JSON.stringify(SNAP.eggs||[])!==JSON.stringify(s.eggs||[]));
  const idlePanel583=Date.now()-lastPanelInput583>=180000;
  // Wild encounters and catch settings remain live while the player waits.
  const throttle590=src==='live572'&&TAB!=='wild'&&(HEAVY_PLAN_TABS572.has(TAB)||idlePanel583);
  const stable590=SNAP&&!resolverChanged749&&!breedChanged749&&!document.hidden&&src!=='manual'&&!checklistChanged638&&(!calcChanged||throttle590)&&!fundamentalChange572(SNAP,s,TAB);
  if(stable590&&TAB==='pad881'&&!calcChanged&&!fullRun){
    carryPanel638(SNAP,s);SNAPSIG=sig;SNAP=s;mountPad881();refreshStamp435(s);return;
  }
  if(stable590&&TAB==='ug'&&!fullRun){
    // No separate five-minute timer for ordinary growth. Preserve the new
    // snapshot for the one explicit recheck and for a later tab switch.
    if(!calcChanged)carryPanel638(SNAP,s);
    else{SH=C.shinyCtx(s);ugCache=null;LASTCSIG=csig}
    clearDeferred572();SNAPSIG=sig;SNAP=s;
    if(ugGeodes867){
      if(calcChanged)showGeodes867();else geodePane867?.update(s);
    }else if(calcChanged){
      refreshUgProgress874(s,true);
      if(ugDemand89)refreshUgComparison874(document.querySelector('[data-fold="theory84"][open]'));
    }
    updateRouteNotice739(s,calcChanged);
    refreshStamp435(s);return;
  }
  if(stable590&&!calcChanged&&(TAB==='casino'||TAB==='trade'&&JSON.stringify(SNAP.trade107)===JSON.stringify(s.trade107))){
    carryPanel638(SNAP,s);
    SNAPSIG=sig;SNAP=s;
    if(TAB==='casino')refreshCasino2111();else refreshTradeNotes759();
    refreshStamp435(s);
    return;
  }
  if(stable590&&!calcChanged&&
     (HEAVY_PLAN_TABS572.has(TAB)||TAB==='dex'||TAB==='mega'||TAB==='box'||TAB==='breed'||TAB==='giant'&&giantViewMode!=='box')){
    SNAPSIG=sig;
    if(TAB==='dex'||TAB==='box'){
      // The sorted cards don't show in-level XP. Their detail actions always
      // look up the UID against the latest snapshot, including inventory.
      carryPanel638(SNAP,s);
      SNAP=s;
      refreshMember715(document.querySelector('.ug302pane[open] details'));
      if(TAB==='box')for(const el of document.querySelectorAll('[data-box-care][open]'))refreshMember715(el);
      refreshStamp435(s);
      return;
    }
    if(!SNAP.readAt||s.readAt>=SNAP.readAt){SNAP.readAt=s.readAt;SNAP.savedAt435=s.savedAt435}
    SNAP.pen734=s.pen734;
    SNAP.money=s.money;SNAP.battles=s.battles;if(s.items)SNAP.items=s.items;
    refreshStamp435(SNAP);
    return;
  }
  // VX572/583：重计算规划页（或超过3分钟无人操作的任意标签页）后台同步默认 5 分钟冷却节流（切号/换日/打完场次/锁闪/手动刷新/切页/触屏立即穿透）
  if(stable590&&throttle590&&TAB!=='pad881'){
    const elapsed=Date.now()-lastLiveCalcAt572;
    if(elapsed>=0&&elapsed<RECALC_COOLDOWN572){
      deferredSnap572=s;
      refreshStamp435(s);
      const st=$('#stamp');
      if(st){st.dataset.deferred572='1';st.title='后台有轻微变动，将在 5 分钟后自动重算；点右上角刷新可立即同步'}
      if(!deferredTimer572){
        deferredTimer572=setTimeout(()=>{deferredTimer572=0;if(!document.hidden&&deferredSnap572)flushDeferred572(false)},Math.max(1000,RECALC_COOLDOWN572-elapsed));
      }
      return;
    }
  }
  clearDeferred572();lastLiveCalcAt572=Date.now();
  if(TAB==='breed')breedRevision749++;
  trainingView165=null;homeStoneCache=null;
  if($('#recalc-panel')){$('#recalc-panel').hidden=false;$('#recalc-all').hidden=false}
  if(ownerChanged588){
    todoOrigin727=readPoint727=null;
    if(pendingJump?.todo||pendingJump?.back)pendingJump=null;
    wildNav719.sort='smart';
    huntPanelState={};defaultWild105();stopJobs588();window.PCPReport669?.reset();window.PCPD?.clear?.();
    window.PCPad881?.reset();
    window.PCBossCalc584?.resetOwner?.();priorityUI633.reset();skillSpecs.clear();picked94=null;skillFailed='';
    // An empty box also ends the previous owner's manual trade selection.
    window.PCP_UI570?.readShinyGoal679?.(s);
    leaveBoxSource699();
    BOPEN='';BSCROLL=false;choice440=null;ordinary440=false;dailyFold486=null;bossViews896.clear();
    BOSS_LAST_REC=null;BOSS_SETMSG=null;clearTimeout(BOSS_SETTIMER);MAINHTML=null;
  }
  if(SNAP&&!panelChanged638)carryPanel638(SNAP,s);
  const nextShiny=C.shinyCtx(s);
  if(TAB==='home'&&SH?.reg!==nextShiny.reg&&document.querySelector('[data-fold="regions"]>div'))MAINHTML=null;
  const detail302=document.querySelector('.ug302pane[open]');
  if(ownerChanged588){
    detail302?.close();
    // A scroll or held story target may delay paint. Drop the previous
    // owner's controls before any of their actions can see the new save.
    defer225=false;release225();moving218=0;
    $('#main').replaceChildren();
  }
  prevSnap558=SNAP&&PCP.ugOwner(SNAP)===PCP.ugOwner(s)?SNAP:null;
  window.PCB?.useClient736?.(s);window.PCF?.useClient736?.(s);
  SNAPSIG=sig;SNAP=s;if(lastReserveOwner429!==owner7()){
    shareReserve429();
    if(window.parent!==window&&window.PCP_TK&&localStorage.getItem('pcp7-'+owner7()))shareSchedule216(owner7(),config7());
  }roamRosterMemo223=null;SH=nextShiny;try{C.ensureTiers(s)}catch(e){report588('snap.tiers',e)};ugCache=null;BOSS_EXTRA_TRIED.clear();
  if(detail302&&!ownerChanged588){
    const member715=refreshMember715(detail302.querySelector('details'));
    if(!member715)detail302.close();
    else{
      const label=detail302.querySelector('p'),value=member715.l+' 级 · '+member715.r+' 阶';
      if(label&&label.textContent!==value)label.textContent=value;
    }
  }
  if(!ownerChanged588&&panelChanged638&&window.PCBossCalc584?._state?.bid){
    const root=TAB==='bosscalc'&&document.getElementById('bc584-root');
    window.PCBossCalc584.refreshSnapshot667?.(root?bossCalcCtx584():null,root);
  }
  if(initialJump693){
    const jump=initialJump693;initialJump693='';
    try{pcpJumpTo(jump,false)}catch(e){report588('tab.jump',e)}
  }
  SNAP_DIRTY=true;if(!SNAP_SAVE_T)SNAP_SAVE_T=setTimeout(flushSnapSave,5000);
  const msg=summary442(s);berryBanner();buddyIcon();paintBanner442($('#notice'),msg.map(m=>`<div class="pill new">${esc(m)}</div>`).join(''));updateStamp442($('#stamp'),s);
  if(calcChanged){LASTCSIG=csig;if(!document.hidden){if(fullRun)scheduleFullRun(false);else scheduleVisible(false)}}
  if(document.hidden){HIDDENDIRTY=true;return}
  if(!calcChanged&&(TAB==='box'&&!document.querySelector('[data-box-care][open]')||TAB==='giant'&&giantViewMode!=='box'))return;
  render()}
let dashboardDay=PCP.ugDate(),worldDay866=PCP.wbDay736(Date.now());
pcpEvery(()=>{
  const day=PCP.ugDate();
  const world=PCP.wbDay736(Date.now()),changed=worldDay866!==world;
  worldDay866=world;
  if(day===dashboardDay){
    if(changed&&SNAP?.client640&&!document.hidden&&['bosses','raids','lv','home'].includes(TAB)){BLC=null;render()}
    return;
  }
  dashboardDay=day;ugCache=null;rosterView=null;dailyFold486=null;todoOrigin727=readPoint727=null;MAINHTML=null;
  if(SNAP)render();
},60000);
let wildHour=Math.floor(Date.now()/3600000);pcpEvery(()=>{const h=Math.floor(Date.now()/3600000);if(h!==wildHour){wildHour=h;if(!document.hidden&&TAB==='wild'&&SNAP)render();if(TAB==='dex'&&SNAP&&$('#rotom-times'))render()}},30000);
let LASTCSIG='',LASTSCHED=0,HIDDENDIRTY=false;blocEvents588.document.addEventListener('visibilitychange',()=>{if(document.hidden){if(giantJob?.worker)cancelGiant884();if(fullRun)fullRun.paused=true;flushSnapSave();if(window.PCP_CACHE)(PCP_CACHE.cancel||PCP_CACHE.stop)();if(!BLOCBUSY)blocDrop();else stopBlocAuto();watchExtras();HIDDENDIRTY=true}else if(HIDDENDIRTY){HIDDENDIRTY=false;watchExtras();try{if(fullRun)scheduleFullRun(false);else scheduleVisible(false);render()}catch(e){console.warn(e)}}});
const brand105=$('#buddy');
if(brand105){
  const fallback=()=>{if(!brand105.src.endsWith('/icon-48.png'))brand105.src='icon-48.png'};
  brand105.addEventListener('error',fallback);
  if(brand105.complete&&!brand105.naturalWidth)fallback();
}
function buddyIcon(){const b=$('#buddy');if(!b||!SNAP)return;const m=(SNAP.mons||[]).find(x=>x.u===SNAP.buddy)||(SNAP.team&&(SNAP.mons||[]).find(x=>x.u===SNAP.team[0]));if(m){
    const url=sprUrl(m.i,m.s),title='你的拍档：'+nm(m.i)+'（点我一下）';
    if(b.title!==title)b.title=title;
    if(b.getAttribute('src')===url&&(!b.complete||b.naturalWidth))return;
    b.onerror=()=>b.style.visibility='hidden';b.onload=()=>b.style.visibility='visible';b.src=url;
  }}
function hopBuddy(){const b=$('#buddy');if(!b)return;b.classList.remove('hop');void b.offsetWidth;b.classList.add('hop')}
async function showPubBanner(){const el=document.getElementById('pubbanner');if(!el)return;
  try{const B=window.browser||window.chrome;if(!B?.storage?.local)return;
    const o=await B.storage.local.get(['pcpPubUpdate','pcpPubError','pcpPubErrorReason']),u=o.pcpPubUpdate;
    const manifest=B.runtime.getManifest(),cur=manifest.version;
    const valid=version=>typeof version==='string'&&/^\d+(?:\.\d+){1,3}$/.test(version);
    if(!valid(cur))return;
    function compareVer(candidate,current){
      const next=candidate.split('.').map(Number),running=current.split('.').map(Number);
      for(let index=0;index<Math.max(next.length,running.length);index++){const diff=(next[index]||0)-(running[index]||0);if(diff)return diff}
      return 0;
    }
    function pubErrText568(reason){
      if(reason==='sync')return '新版本同步中 · 1分钟后重试';
      if(reason==='offline')return '网络离线 · 5分钟后重试';
      if(reason==='timeout')return '连接 GitHub 超时 · 5分钟后重试';
      if(reason==='network')return '连不上 GitHub（网络/代理受限）· 5分钟后重试';
      if(reason==='stale')return 'CDN 缓存同步中 · 5分钟后重试';
      const hm=/^http (\d{3})$/.exec(String(reason||''));
      if(hm)return 'GitHub 暂忙（HTTP '+hm[1]+'）· 5分钟后重试';
      return '检查失败 · 5分钟后重试';
    }
    let html='';
    const error=o.pcpPubError?pubErrText568(o.pcpPubErrorReason):'';
    const retryBtn=error?' <button type="button" id="retry-pub431">立即重试</button>':'';
    if(u&&valid(u.version)&&compareVer(u.version,cur)>0){
      const script=B.runtime.id==='pcplanner-userscript',nightly=!script&&!!manifest.browser_specific_settings?.gecko;
      const disk=!script&&!nightly&&valid(u.disk)&&compareVer(u.disk,cur)>0?u.disk:'';
      const ready=disk&&compareVer(disk,u.version)>=0;
      const revision=typeof u.revision==='string'&&/^[a-f0-9]{40}$/.test(u.revision)?u.revision:'main';
      const file=script?'pcplanner.user.js':nightly?'pcplanner-firefox-android-nightly.xpi':'pcplanner-chrome.zip';
      const href='https://raw.githubusercontent.com/goupenguin/pokecatch-planner/'+revision+'/'+file;
      const label=script?'更新脚本':nightly?'下载 Nightly 扩展包':'下载 Chrome 版';
      const hint=script?'脚本管理器更新后，刷新游戏页。':nightly?'Nightly 设置 → 从文件安装扩展，选新 .xpi，刷新游戏核对版本。找不到入口，到「关于 Firefox Nightly」连点徽标 7 次再返回设置。仅支持允许未签名扩展的 Nightly。':
        ready?'新版已在本机，重新加载后生效。':'保持开发者模式开启，解压到原扩展目录后重新加载。';
      const download=ready?'':' <a href="'+href+'" target="_blank" rel="noopener noreferrer">'+label+'</a>';
      const reload=script||nightly?'':' <button type="button" id="reload431">重新加载</button>';
      const note=typeof u.summary==='string'&&u.summary?'<small>'+esc(u.summary.slice(0,112))+'</small>':'';
      html='<div class="pubban" role="status"><span>运行中 v'+esc(cur)+' → <b>v'+esc(ready?disk:u.version)+'</b></span>'+download+reload+retryBtn+
        '<details><summary>更新说明</summary>'+note+'<small>'+hint+(error?' '+error:'')+'</small></details></div>';
    }else if(error)html='<div class="pubban pub-retry767" role="status"><span>更新检查 · '+error+'</span>'+retryBtn+'</div>';
    // A storage event for the same version must not close the instructions.
    if(el._pub767!==html||(html&&!el.firstChild)){
      el.innerHTML=html;el._pub767=html;
    }else{
      const retry=el.querySelector?.('#retry-pub431');
      if(retry?.disabled){retry.disabled=false;retry.textContent='立即重试'}
    }
    el.hidden=!html;
  }catch(e){report588('version.read',e)}}
try{(window.browser||window.chrome).storage.onChanged.addListener((changes,area)=>{if(area==='local'&&(changes.pcpPubUpdate||changes.pcpPubError||changes.pcpPubErrorReason))showPubBanner()})}catch(e){report588('version.listen',e)}
function showVer(){
  const api=window.browser||window.chrome,check=$('#check-pub-update'),v=$('#ver');
  if(check&&!check.onclick)check.onclick=async()=>{
    check.disabled=true;check.textContent='正在检查…';let result;
    try{result=await api.runtime.sendMessage({pcp:'checkPublicVersion',force:true})}catch(e){report588('version.request',e)}
    check.disabled=false;
    check.textContent=({update:'发现新版本',reload:'新版待加载',current:'已是最新版',paused:'已暂停 · 恢复后检查',busy:'正在检查',error:'检查失败 · 点击重试'}[result]||'检查失败 · 点击重试');
    await showPubBanner();
    if(!$('#pubbanner')?.hidden&&$('#tools'))$('#tools').open=false;
  };
  try{
    const current=api.runtime.getManifest().version;
    if(v&&current){v.hidden=false;v.textContent='v'+current;v.title='运行中 v'+current}
    api.runtime.sendMessage({pcp:'checkPublicVersion'})?.catch?.(e=>report588('version.request',e));
  }catch(e){report588('version.check',e)}
  showPubBanner();
}
pcpAppBus588.on(document,'click',e=>{if(e.target.id==='pcp-backups'){
  const api=window.browser||window.chrome;
  if(api?.tabs?.create)api.tabs.create({url:api.runtime.getURL('backup.html')});
  else api?.runtime?.openOptionsPage?.();
  return;
}if(e.target.id==='buddy'||e.target.id==='refresh')hopBuddy();
if(e.target.id==='retry-pub431'){
  const btn=e.target;btn.disabled=true;btn.textContent='重试中…';
  const failed=e=>{report588('update.retry',e);btn.disabled=false;btn.textContent='立即重试'};
  try{Promise.resolve((window.browser||window.chrome).runtime.sendMessage({pcp:'checkPublicVersion',force:true})).then(()=>showPubBanner()).catch(failed)}catch(e){failed(e)}
  return;
}
if(e.target.id==='reload431'){
  const btn=e.target;btn.disabled=true;
  const done=s=>{btn.disabled=false;btn.textContent=({unchanged:'目录里还没有新版',paused:'请先恢复运行',cooldown:'稍后再试',attempted:'此版本已尝试加载，请在扩展管理页检查',loading:'正在加载…'}[s]||'加载失败，重试')};
  try{(window.browser||window.chrome).runtime.sendMessage({pcp:'checkupdate'}).then(done,()=>done())}catch(_){done()}
}});
// Only the last variant of each section. Never cache time-sensitive advice,
// live reminders or worker status.
const sections600=new Map();
let cacheHits600=0,cacheMisses600=0;
function clearPanelCache600(){
  sections600.clear();
  for(const tab of views600.keys())forgetView600(tab);
}
function section600(name,inputs,build){
  const key=[LASTCSIG,PCP.ugOwner(SNAP),PCP.ugDate(),D,D.species,...inputs];
  const prev=sections600.get(name);
  if(prev&&key.length===prev.key.length&&key.every((x,i)=>x===prev.key[i])){
    cacheHits600++;
    return prev.value;
  }
  cacheMisses600++;
  const value=build();
  sections600.set(name,{key,value});
  return value;
}
Object.defineProperty(window,'__pcpPanelHealth600',{value:()=>Object.freeze({
  listeners:pcpAppBus588.listeners,workers:pcpWorkerPool588.size,
  cacheHits:cacheHits600,cacheMisses:cacheMisses600,swallowed:swallowed600
})});
window.PCP_APP={setSnap,saveTime435,render,data:()=>D,diagnosticTab:()=>TAB==='bosscalc'?'首领试算':TAB==='megashiny630'?'传说超级团战':
  Object.hasOwn(TABLABEL,TAB)?TABLABEL[TAB]:'规划页面',destroyApp588};
pcpAppBus588.on(document,'toggle',e=>{if(e.target?.isConnected&&e.target.id==='dailydet'){const key=e.target.dataset.dailyKey;if(key)dailyFold486=e.target.open===!e.target.classList.contains('done441')?(dailyFold486?.key===key?null:dailyFold486):{key,open:e.target.open}}},true);
pcpAppBus588.on(document,'click',e=>{if(e.target.closest?.('[data-recalc557]')){lastLiveCalcAt572=0;if(deferredSnap572){const s=deferredSnap572;clearDeferred572();setSnap(s,'manual')}}},true);
pcpAppBus588.on(document,'click',e=>{if(e.target.closest&&e.target.closest('[data-stop-calc]')){if(window.PCP_CACHE&&PCP_CACHE.stop)PCP_CACHE.stop();render();return}
  if(e.target.closest?.('[data-retryboss97]')){scheduleVisible(true);render();return}
  if(e.target.closest&&e.target.closest('[data-retry-ug]')){if(window.PCP_CACHE){ugCache=null;PCP_CACHE.retry();render()}return}
  const bf=e.target.closest&&e.target.closest('[data-bg],[data-bc],[data-bx]');if(bf&&['raids','bloc','bosses'].includes(TAB)){const mode=TAB==='bloc'?'bloc':TAB==='raids'?'raid':'boss',F=bfilt(mode);
  if(bf.hasAttribute('data-bg')){const k=bf.dataset.bg;if(k==='all'){F.gen='all';F.cat='all';F.cant=false}else F.gen=F.gen===k?'all':k}
  else if(bf.hasAttribute('data-bc')){const k=bf.dataset.bc;F.cat=F.cat===k?'all':k}
  else F.cant=!F.cant;
  bfiltSave(mode);scheduleVisible(true);render();return}
  const dc=e.target.closest&&e.target.closest('[data-dclose]');if(dc){if(dc.dataset.dclose==='boss'){BOPEN='';localStorage.setItem('pcp-bopen','');BSCROLL=false;BOSS_SETMSG=null;clearTimeout(BOSS_SETTIMER)}else MSEL=null;MSCROLL=false;render();return}
  const bm=e.target.closest&&e.target.closest('[data-bmode]');if(bm){localStorage.setItem('pcp-bmode-'+bm.dataset.bid,bm.dataset.bmode);render();return}
  if(e.target.closest?.('[data-bloc-retry]')){BLOCC={};blocRetryKey='';render();return}
  const bo=e.target.closest&&e.target.closest('[data-bo]');if(bo){const nb=BOPEN===bo.dataset.bo?'':bo.dataset.bo;if(nb!==BOPEN){BOSS_LAST_REC=null;BOSS_SETMSG=null;clearTimeout(BOSS_SETTIMER)}BOPEN=nb;localStorage.setItem('pcp-bopen',BOPEN);BSCROLL=!!BOPEN;if(BOPEN)scheduleVisible(true);render();return}
  const mq=e.target.closest&&e.target.closest('[data-mq]');if(mq){let q=megaQueueLoad();const i=q.findIndex(x=>x.k===mq.closest('[data-qk]')?.dataset.qk);if(i<0)return;
    const j=q.findIndex(x=>x.k===mq.closest('[data-qk]')?.[mq.dataset.mq==='up'?'previousElementSibling':'nextElementSibling']?.dataset.qk);const act=mq.dataset.mq;
    if(act==='rm')q.splice(i,1);else if(j>=0)[q[i],q[j]]=[q[j],q[i]];
    megaQueueSave(q);render();return}
  const sc=e.target.closest&&e.target.closest('[data-st]');if(sc){if(sc.closest('#pc-agenda'))TAB='mega';MSEL=MSEL===sc.dataset.st&&!sc.closest('.slot84')?null:sc.dataset.st;MSCROLL=!!MSEL;render();return}const t=e.target.closest('[data-t]');if(t){const prevTab572=TAB;todoNav727(t,t.dataset.t);TAB=t.dataset.t;parkGuide860=false;
  if(TAB==='box'&&prevTab572==='dex'&&D.species.sp[+t.dataset.prev699]){
    boxSource699={id:+t.dataset.prev699,shiny:t.dataset.shiny699==='1',filter:BOXF,page:boxPage,query:boxSearch};
    BOXF='source699';boxSearch='';boxPage=0;
  }
  if(TAB==='megashiny630'&&t.dataset.mega630)selectMega630(t.dataset.mega630);
  if(TAB==='dex'&&(t.dataset.collection||t.closest('.shortcuts'))){
    DEXF=t.dataset.collection||'both';dexPage=0;dexDone=!!t.closest('.done441');dexRegion='';dexQuery='';dexPriority=!!t.dataset.priority;
  }
  if((t.closest('.shortcuts')||t.hasAttribute('data-queue641'))&&TAB==='lv')trainingView='endgame';if(t.closest('.check-grid')&&TAB==='dex'){
    const tools=$('.dex-filter699');if(tools)tools.open=false;
    pendingJump={page:'dex',key:'gaps'};
  }if(deferredSnap572&&TAB!==prevTab572){flushDeferred572(true);window.scrollTo(0,0);return}const reset=window.scrollY||window.scrollX;
  render();if(reset)window.scrollTo(0,0)}if(e.target.id==='refresh'){lastLiveCalcAt572=0;if(deferredSnap572)flushDeferred572(true);if(window.PCP_REFRESH)window.PCP_REFRESH();else alert('网站版没法直接读游戏存档：请回到游戏页面，再点一次书签「PC规划器」。')}});
async function fromHash(){const m=location.hash.match(/#d=([A-Za-z0-9_-]+)/);if(!m)return false;
  const b=atob(m[1].replace(/-/g,'+').replace(/_/g,'/'));const u8=Uint8Array.from(b,c=>c.charCodeAt(0));
  const txt=await new Response(new Blob([u8]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text();history.replaceState(null,'',location.pathname);setSnap(JSON.parse(txt),'书签读取');return true}
pcpAppBus588.on(document,'change',e=>{const t=e.target;if(!t||!t.getAttribute||!t.getAttribute('data-mqadd'))return;
  let q=megaQueueLoad();const k=t.getAttribute('data-mqadd');if(t.checked){if(!q.some(x=>x.k===k))q.push({k,want:'both'})}else q=q.filter(x=>x.k!==k);
  megaQueueSave(q);render()});
function progressFrames(update){
  let timer=null,latest;
  return progress=>{
    latest=progress;
    if(document.hidden){clearTimeout(timer);timer=null;return}
    if(!progress.running){clearTimeout(timer);timer=null;if(!changingScope674)update(progress);return}
    if(timer===null)timer=setTimeout(()=>{
      timer=null;
      if(!document.hidden)update(latest);
    },compactPanel()?160:80);
  };
}
(async()=>{
  try{
    await Promise.all([loadData(),window.PCP_CACHE?.ready()]);
  }catch(error){
    const view=$('#main'),retry=document.createElement('button');
    view.textContent='数据加载失败 · '+error.message+' ';
    retry.textContent='重试';retry.onclick=()=>location.reload();view.append(retry);return;
  }
  try{D.guides._theo=theoIds()}catch(e){report588('theory.init',e)}if(window.PCP_CACHE){PCP_CACHE.on(progressFrames(p=>{showFullRun(p);refreshMark220();let fin=false;const frame=new Map();for(const el of document.querySelectorAll('.pcp-prog')){const ks=(el.dataset.kinds||'').split(',').filter(Boolean);if(!ks.length)continue;const tag=el.dataset.kinds+';'+el.dataset.label;if(!frame.has(tag))frame.set(tag,progFor(ks,el.dataset.label||'配队中'));const h=frame.get(tag);if(h===el._progressHtml)continue;if(h){
      el._progressHtml=h;
      const template=document.createElement('template');template.innerHTML=h;
      const next=template.content;
      el.querySelector('.prog-h').innerHTML=next.querySelector('.prog-h').innerHTML;
      el.querySelector('.prog-bar i').style.width=next.querySelector('.prog-bar i').style.width;
    }else fin=true}
    if(fin&&p.running&&['ug','lv','bosses','raids','story','home'].includes(TAB)){ugCache=null;renderAfterBossProgress588()}
    else if(!p.running&&['ug','lv','bosses','raids','story','home'].includes(TAB)){ugCache=null;renderAfterBossProgress588();
      if(TAB==='lv'&&trainingView==='plan'&&SNAP&&!PCP_CACHE.failed&&!fullRun&&!document.hidden){
        const alt=trainingBossJobs674()?.alt;
        if(alt){
          const key='train|'+PCJ.tagOf(alt);
          if(!BOSS_EXTRA_TRIED.has(key)){BOSS_EXTRA_TRIED.add(key);scheduleVisible(true)}
        }
      }
      if((TAB==='bosses'||TAB==='raids')&&SNAP&&BOPEN&&!PCP_CACHE.failed){
        const isRaid=TAB==='raids';
        const vis=bossScope(bossList(),isRaid,bfilt(isRaid?'raid':'boss')).filter(b=>(!isRaid||!MEGA_RAID_L.includes(b.bid)||ordinary440)&&String(b.bid)===BOPEN);
        let needMore=false;
        for(const b of vis){
          const suf=b.bid+'|'+b.size+'|'+(b.isLeg&&b.tier&&b.tier.elite?1:0);
          if(b.plan&&b.plan.anyBusy&&b.plan.altQuick&&!BOSS_EXTRA_TRIED.has('alt|'+suf)){BOSS_EXTRA_TRIED.add('alt|'+suf);needMore=true}
          if(BOPEN&&String(b.bid)===BOPEN&&b.plan&&b.plan.win<=0.995&&b.plan.ups==null&&!BOSS_EXTRA_TRIED.has('ups|'+suf)){BOSS_EXTRA_TRIED.add('ups|'+suf);needMore=true}
        }
        if(needMore)scheduleVisible(true);
      }
    }}))}
  pcpConsumeJump();
  dataReady=true;
  const ok=await fromHash().catch(e=>{console.error(e);return false});
  if(!ok&&pendingSnap){
    setSnap(pendingSnap.s,pendingSnap.src);pendingSnap=null;
  }else if(!ok){
    // A truncated disk copy must not prevent the normal extension handshake.
    let restored=false;
    try{
      const raw=localStorage.getItem('pcp-snap'),snap=raw&&JSON.parse(raw);
      if(snap&&Array.isArray(snap.mons)&&snap.mons.every(m=>m&&m.u!=null&&m.i!=null)&&
        Array.isArray(snap.dexShiny)&&Array.isArray(snap.dexCaught)&&snap.mega?.g&&snap.mega?.s){
        setSnap(snap,snap.src);restored=true;
      }else if(raw)report588('panel.partial',new TypeError());
    }catch(e){report588('panel.restore',e)}
    if(!restored&&window.PCP_ONREADY){
      // Give extension storage one chance to supply a snapshot before
      // constructing the no-save changelog and immediately discarding it.
      emptyTimer590=setTimeout(()=>{emptyTimer590=0;if(!SNAP&&!pcpAppBus588.paused)render()},80);
    }else if(!restored)render()
  }
  showVer();if(window.PCP_ONREADY)window.PCP_ONREADY();
  if(!document.hidden)window.PCP_REFRESH?.();
  pcpAppBus588.on(document,'visibilitychange',()=>{if(!document.hidden)window.PCP_REFRESH?.()});if('Notification' in window&&Notification.permission==='default'&&!/Android/i.test(navigator.userAgent)){const b=$('#notif');if(b){b.hidden=false;b.onclick=()=>Notification.requestPermission().then(()=>b.hidden=true)}}})();
pcpAppBus588.on(document,'click',e=>{const c=e.target.closest&&e.target.closest('[data-st-jump]');if(!c||e.target.closest('[data-travel]'))return;MSEL=c.dataset.stJump;MSCROLL=true;TAB='mega';render();setTimeout(()=>{const d=document.querySelector('.mdet .route')||document.querySelector('.mdet');if(d){d.scrollIntoView({block:'start'});d.classList.add('jumpflash');setTimeout(()=>d.classList.remove('jumpflash'),4200)}},80)},true);

// ---- 0.4.1/0.4.25：糖果工厂与对战塔（P-19 合并监听、有限退避重试、每周重置；P-10 L2 对战塔真规则）----
const CF_TZH=TYPEZ;
const EVT_RETRY_MS=[3000,8000];
let CFST={day:null,plan:null,pick:null,busy:'',loaded:false,err:{},tries:{},timers:{}};
let TWST={busy:'',err:{},tries:{},timers:{}};
function towerReport418(week){
  return PCT.report418(SNAP,week,CFB.runtime.getManifest().version,CFST.plan,TWST.idle);
}
const CFB=globalThis.browser||globalThis.chrome;
function renderEndgame654(card=document.getElementById('endgame565-card')){
  if(!card||!SNAP||!window.PCEndgameView565||TAB!=='lv'||trainingView!=='endgame'||document.hidden)return;
  const today=PCP.ugDate(),type=PCF.preview108(SNAP,CFST,today).c?.type;
  const daily=()=>{
    if(!type||!CFST.loaded)return null;
    if(SNAP.candy?.run)return {message:'挑战进行中，结束后再比较下一趟'};
    const event=PCP.eventDaily(SNAP,'candy');
    if(!event.left)return {message:event.unlocked?'今日次数已用完':'糖果工厂未解锁'};
    const winner=PCF.daily654(SNAP,type,CFST.plan,CFST.proof654);
    if(winner)return winner;
    const key=CFST.plan?.['last|candy|'+type]?.key,row=CFST.plan?.[key]?.res;
    const match=row?.eventSignature===PCP.eventSignature(SNAP,'candy')&&!row?.preview314;
    if(CFST.err[type]||match&&row.failed314)return {message:'复核未完成',retry:()=>cfAsk(type,true)};
    if(match&&row.pending314){
      if(CFST.resume314!==key){
        CFST.resume314=key;
        try{CFB.runtime.sendMessage({pcp:'resume314',key})?.catch?.(e=>report588('factory.resume',e))}catch(e){report588('factory.resume',e)}
      }
    }else if(!CFST.busy&&!SNAP.lockOnly&&SNAP.seed){
      const stamp=type+'|'+PCP.eventSignature(SNAP,'candy');
      if(CFST.request654!==stamp){CFST.request654=stamp;cfAsk(type,false)}
      else if(!CFST.timers[type])return {message:'还没有可用的复核结果',retry:()=>cfAsk(type,true)};
    }
    return {message:'正在对照毕业队和其他可用队伍…'};
  };
  PCEndgameView565.render(card,SNAP,D,{name:nm,reserve:reserve172(),info:CFST.day,onQueue:updateOrder645,
    todayCandy:type,todayBloc:CFST.day?.bloc?.boss,daily654:daily,
    jump:tab=>{TAB=tab;MAINHTML=null;render();window.scrollTo(0,0)}});
}
function cfLoad(){let done=false;const fin=o=>{if(done)return;done=true;o=o||{};CFST.day=o.pcpEvtDay||{};CFST.plan=o.pcpEvtPlan||{};CFST.proof654=o.pcpChecked403_candy;TWST.idle??=o.pcpTower418;const first=!CFST.loaded;CFST.loaded=true;if(first)renderEndgame654();if(first&&!document.hidden&&(TAB==='candy'||TAB==='tower'||TAB==='bloc'))try{render()}catch(e){report588('factory.render',e)}};const keys=['pcpEvtDay','pcpEvtPlan','pcpTower418','pcpChecked403_candy'];const fail=e=>{report588('factory.read',e);fin({})};
  try{const q=globalThis.browser?CFB.storage.local.get(keys):CFB.storage.local.get(keys,fin);if(q&&q.then)q.then(fin,fail)}catch(e){fail(e)}}
try{CFB.storage.onChanged.addListener((c,a)=>{if(a!=='local')return;
  if(c.pcpCandyProgress){const p=c.pcpCandyProgress.newValue;if(p){if(p.kind==='tower'){const el=document.querySelector('[data-tower-progress]');if(el&&p.type===TWST.busy)el.textContent=p.label}else{const el=document.querySelector('[data-candy-progress]');if(el&&(p.type===CFST.busy||p.key&&p.key===CFST.plan?.["last|candy|"+p.type]?.key)){
          el.textContent=p.label;
          const bar=el.nextElementSibling;
          if(p.total&&bar?.tagName==='PROGRESS'){bar.max=p.total;bar.value=p.done}
        }}}}
  if(c.pcpChecked403_candy){
    CFST.proof654=c.pcpChecked403_candy.newValue;
    if(TAB==='candy'&&!document.hidden)queueMicrotask(()=>{if(TAB==='candy'&&!document.hidden)render()});
  }
  if(c.pcpEvtDay||c.pcpEvtPlan||c.pcpChecked403_candy)queueMicrotask(()=>renderEndgame654());
  if(c.pcpEvtDay||c.pcpEvtPlan||c.pcpTower418){if(c.pcpTower418)TWST.idle=c.pcpTower418.newValue;if(c.pcpEvtDay)CFST.day=c.pcpEvtDay.newValue||{};if(c.pcpEvtPlan)CFST.plan=c.pcpEvtPlan.newValue||{};if(!document.hidden&&(TAB==='tower'||c.pcpEvtDay&&(TAB==='candy'||TAB==='bloc')))try{render()}catch(e){report588('factory.refresh',e)}}})}catch(e){report588('factory.listen',e)}
cfLoad();
function cfAsk(ty,manual,deadline=Date.now()+28900){
  if(!ty||CFST.busy||!SNAP?.mons)return;
  if(manual){CFST.err[ty]='';CFST.tries[ty]=0;clearTimeout(CFST.timers[ty]);CFST.timers[ty]=0}
  else if(CFST.err[ty]||CFST.timers[ty])return;
  if(!manual&&typeof waitNight689==='function'&&waitNight689('candy',ty,()=>{
    if((TAB==='candy'||TAB==='lv'&&trainingView==='endgame')&&!PCF.daily654(SNAP,ty,CFST.plan,CFST.proof654))cfAsk(ty,false,deadline);
  }))return;
  CFST.busy=ty;let settled=false;const timer=setTimeout(()=>fin({err:"timeout"}),Math.max(0,deadline-Date.now()));
  const fin=r=>{if(settled)return;settled=true;clearTimeout(timer);CFST.busy='';
    if(r?.ok&&r.res?.eventSignature!==PCP.eventSignature(SNAP,'candy'))r={err:'存档已更新，请重新计算'};
    if(r&&r.ok){CFST.err[ty]='';CFST.tries[ty]=0;if(r.res&&r.key){CFST.plan=CFST.plan||{};CFST.plan[r.key]={res:r.res,at:r.at||Date.now()};CFST.plan['last|candy|'+ty]={key:r.key,at:Date.now()}}}
    else{const err=(r&&r.err)||'nores';const n=(CFST.tries[ty]||0)+1;CFST.tries[ty]=n;
      if(err!=='paused'&&err!=='timeout'&&n<=EVT_RETRY_MS.length&&Date.now()+EVT_RETRY_MS[n-1]+500<deadline){CFST.timers[ty]=setTimeout(()=>{CFST.timers[ty]=0;if(!document.hidden&&(TAB==='candy'||TAB==='lv'&&trainingView==='endgame'))cfAsk(ty,false,deadline)},EVT_RETRY_MS[n-1])}
      else CFST.err[ty]=err==='paused'?'后台计算已暂停':('计算失败：'+err)}
    renderEndgame654();if(!document.hidden&&TAB==='candy')try{render()}catch(e){report588('factory.ask',e)}};
  try{const msg={pcp:'evtPlan',deadline,kind:'candy',type:ty,preview314:PCF.preview108(SNAP,CFST,PCP.ugDate()).c?.type!==ty,force:!!manual};const p=globalThis.browser?CFB.runtime.sendMessage(msg):CFB.runtime.sendMessage(msg,fin);if(p&&p.then)p.then(fin,e=>fin({err:String(e&&e.message||e)}))}catch(e){fin({err:String(e&&e.message||e)})}}
function twAsk(week,manual,deadline=Date.now()+19500,reuse721=false){
  if(!week||TWST.busy||!SNAP?.mons)return;
  const owner=PCP.ugOwner(SNAP),startWeek=PCT.weekKey();
  if(manual){TWST.err[week]='';TWST.tries[week]=0;clearTimeout(TWST.timers[week]);TWST.timers[week]=0}
  else if(TWST.err[week]||TWST.timers[week])return;
  TWST.busy=week;const ticket=TWST.ticket={};
  ticket.timer=setTimeout(()=>fin({err:"timeout"}),Math.max(0,deadline-Date.now()));
  const fin=r=>{if(TWST.ticket!==ticket)return;clearTimeout(ticket.timer);TWST.ticket=null;TWST.busy='';
    if(!SNAP?.mons||owner!==PCP.ugOwner(SNAP)||startWeek!==PCT.weekKey()){
      if(TAB==='tower'&&!document.hidden&&SNAP?.mons)render();
      return;
    }
    if(r&&r.ok){TWST.err[week]='';TWST.tries[week]=0;if(r.res&&r.key){CFST.plan=CFST.plan||{};CFST.plan[r.key]={res:r.res,at:r.at||Date.now()};CFST.plan['last|tower|'+week]={key:r.key,at:Date.now()}}}
    else{const err=(r&&r.err)||'nores';const n=(TWST.tries[week]||0)+1;TWST.tries[week]=n;
      if(!['paused','timeout','owner','stage-changed'].includes(err)&&n<=EVT_RETRY_MS.length&&Date.now()+EVT_RETRY_MS[n-1]+500<deadline){TWST.timers[week]=setTimeout(()=>{TWST.timers[week]=0;if(!document.hidden&&TAB==='tower'&&SNAP?.mons&&owner===PCP.ugOwner(SNAP)&&startWeek===PCT.weekKey())twAsk(week,false,deadline)},EVT_RETRY_MS[n-1])}
      else TWST.err[week]=err==='paused'?'后台计算已暂停':('计算失败：'+err)}
    if(!document.hidden&&TAB==='tower')try{render()}catch(e){report588('tower.ask',e)}};
  try{const msg={pcp:'evtPlan',deadline,kind:'tower',week,force:!!manual&&!reuse721};const p=globalThis.browser?CFB.runtime.sendMessage(msg):CFB.runtime.sendMessage(msg,fin);if(p&&p.then)p.then(fin,e=>fin({err:String(e&&e.message||e)}))}catch(e){fin({err:String(e&&e.message||e)})}}
// 0.4.22-acc2：糖果工厂耗时。源码 run.ms 是 1× 等效游戏计时（ys() 乘 M() 累加，离线 D() 每步 +ACTION_MS=2800ms）；
// 现实等待时间 = run.ms ÷ speedPace(adv.speed)（×1 速为 1，×4 速为 SPEED_PACE[4]=2.5）。
// 有上次实打（candy.last.ms/floor）就按上次每层节奏换算现实分钟，并附步数加权区间；无实打时按源码步数×ACTION_MS(2800ms)估算。
let factoryMode='obtainable',factoryData=null,factoryLoading=false,factoryFailed=false;
const factoryName=id=>id===47905?'切割洛托姆':nm(id).replace(' (','（').replace(')','）');
function factoryDates174(day){
  const by=new Map();
  if(day)for(const date of days166(day)){
    const type=week166.get(date)?.type;
    if(!type||!Object.hasOwn(CF_TZH,type))continue;
    if(!by.has(type))by.set(type,[]);
    by.get(type).push(date.slice(5).replace('-','/'));
  }
  for(const type of Object.keys(CF_TZH))if(!by.has(type))by.set(type,[]);
  return by;
}
function factoryBest(selected,day){
  if(!factoryData){
    if(factoryFailed)return `<section class="card">属性最优队读取失败。<button class="chip" data-factory-mode="${factoryMode}">重试</button></section>`;
    if(!factoryLoading){
      factoryLoading=true;
      const loadBest=()=>fetch('data/candy-best.json').then(response=>response.json());
      window.PCPPanelData.retry(loadBest).then(data=>{factoryData=data})
        .catch(()=>{factoryFailed=true}).finally(()=>{factoryLoading=false;if(TAB==='candy')render()});
    }
    return '<section class="card">正在读取 18 属性最优队…</section>';
  }
  const limit=PCF.maxDexFromSnap(SNAP),dex=Math.max(386,limit),rows=factoryData[dex];
  const owned=new Set((SNAP?.mons||[]).filter(mon=>mon.s).map(mon=>+mon.i));
  const available=new Set(PCJ.ultimateIds('obtainable',D.obtainable?undefined:theoIds()));
  const buttons=[['obtainable','当前能得到的全部'],['all','数据库里有的全部']].map(([mode,label])=>
    `<button class="chip ${factoryMode===mode?'on':''}" aria-pressed="${factoryMode===mode}" data-factory-mode="${mode}">${label}</button>`).join('');
  const dates=factoryDates174(day),types=[...dates.keys()];
  const list=types.map(type=>{
    const {ids,floors,mean,low,checked}=rows[type][factoryMode];
    const avg=floors.reduce((sum,floor)=>sum+floor,0)/floors.length;
    const members=ids.map(id=>`<span>${esc(factoryName(id))}${available.has(id)?'':'†'}${SNAP&&!owned.has(id)?'<small>缺异色</small>':''}</span>`).join('');
    return `<div class="factory-row ${selected===type?'factory-picked':''}"><div><button class="chip" data-cfty="${type}">${CF_TZH[type]}</button><br><small>${dates.get(type).join('<br>')||'未排期'}</small><br><b>${avg.toFixed(1)} 层</b></div><div class="factory-team">${members}${checked?'<small style="grid-column:1/-1">'+checked+' 队对照 · 折算经验（万）<br>平均 '+Math.round(mean/10000)+' · 最差日均 '+Math.round(low/10000)+'</small>':''}</div></div>`;
  }).join('');
  return `<details class="card factory-best" data-fold="factory-model312"><summary>跨日稳定性对照 · 18 属性</summary><p class="sub">全图鉴假设，仅供研究。培养请看上方同日收益。</p><div class="chips-row">${buttons}</div>
    <p class="sub">${factoryMode==='all'?'全库包含当前能得到的成员，† 表示不在可得池内。两套可能相同。':'按游戏获取途径筛选，不限已拥有。'}${SNAP?'「缺异色」按存档中的确切形态判断。':''}</p>
    <p>${limit<386?'按通关丰缘后预览':`对手图鉴上限 #${dex}`} · 异色五阶百级、理想口味与图鉴加成。30 个样本日每天 12 次，各属性分别模拟。优先糖果折算经验，最差日均值不得低于旧表。当天以可用队为准。按七日内首次出现日期排序，未排期放最后。点属性查看上方箱子推荐。</p>
    <details><summary>培养条件与算法</summary><p class="sub">异色图鉴全满，100 级、5 阶。攻击与特攻种族值较高的一项喂满 25 颗，另一项为讨厌口味，平手选攻击。按第 85 层单体表现初选，再逐位换人、调整顺序，并跨图鉴范围比较合法整队。样本日为 2026年11月22日至12月21日，均为假设该属性，最差日不代表保底。双打和伤害按近似模型计算，未乘实测修正系数，不保证全局最优。</p></details>${list}</details>`;
}
pcpAppBus588.on(document,'click',event=>{
  const button=event.target.closest?.('[data-factory-mode]');if(!button)return;
  factoryMode=button.dataset.factoryMode==='all'?'all':'obtainable';factoryFailed=false;render();
});
function factoryFeed108(){
  const reserve=Math.max(0,Math.floor(+config7().reserve||0));
  if(SNAP.linkSide)return '跨区期间先核对背包，暂缓分糖。';
  if(activeRaid105().active)return '先给限时团战留糖。<button class="chip" data-live105>查看团战投入</button>';
  const u=price106(cacheGet('ugday')?.res)?.picks?.[0];
  if(u&&monBy(u.u)?.w==='box')return '地下优先 · '+esc(name106(u))+'<br>'+esc(u.cost)+' · 预计多 '+esc(String(size106(u.gain)))+' '+esc(PCP.ugGoals[PCP.ugGoal(SNAP)]);
  const plan=C.candyPlan(SNAP,D,'yellow',true,reserve),row=plan.rows.find(x=>x.ready);
  if(!row)return plan.blocked?'等待等级和经验表同步。':'先存糖，暂无达到起喂等级且库存够练满的对象。';
  return '常规培养 · '+esc((row.shiny?'✨ ':'')+nm(row.id)+' · '+row.rank+' 阶 '+row.start+' → 100 级')+'<br>'+esc(C.candyText(row));
}
function factoryPay108(d,cfType){
  const {last,run}=SNAP.candy||{};
  const amounts=v=>'XL '+(v['exp-candy-xl']||0)+' · 特大 '+(v['exp-candy-big']||0)+' · 神奇 '+(v['rare-candy']||0);
  const label=x=>esc((x.day||'')+' '+(CF_TZH[x.type]||''));
  let html='';
  if(run){
    const cleared=Math.max(0,+run.floor-1),left=run.day===d.day?'本日另余 ':'今天剩余 ';
    html+='<p>本趟 '+label(run)+' · 已过 '+cleared+' 层 · '+left+d.remaining+' 次</p><p>本趟实收 · '+(run.got?amounts(run.got):'待同步')+'</p>'+nextPay108(cleared);
  }
  if(last?.got){
    const match=PCF.checkPay108(last,auditRecord7()?.events);
    html+='<p>上趟实收 · '+label(last)+' · '+last.floor+' 层<br>'+amounts(last.got)+'</p>';
    if(match)html+='<p class="sub">同阵容开跑前预估 '+match.expected+' 层，实战'+(match.delta>0?'多 '+match.delta:match.delta<0?'少 '+(-match.delta):'相同')+(match.delta?' 层':'')+'<br>预估 · '+amounts(match.forecast)+'</p>';
    if(!run&&last.day===d.day&&last.type===cfType)html+=nextPay108(last.floor);
  }
  return html;
}
function nextPay108(cleared,samples){
  const p=PCF.nextPay108(cleared,samples);
  return '<p>下一档 '+p.floor+' 层 · '+(p.item==='exp-candy-xl'?'XL':'特大')+' +'+p.n+(p.rare?' · 神奇 +'+p.rare:'')+(p.total?' · 模拟 '+p.passes+' / '+p.total+' 趟达到':'')+'</p>';
}
// Read only the game's published daily object. No trainer, save or user query.
const week166=new Map(),loading166=new Set();
let picked166='',planCache166,scope173='',weekly173=null;
const plans173=new Map(),daily173=new Map();
let duel313;
function stop313(){
  if(!duel313)return;
  clearTimeout(duel313.timer);duel313.worker.terminate();duel313=null;
}
function rank313(rows,ref){
  return PCF.rank681(rows.map(r=>({team:r.t,payout:r,avg:r.avg,floors:r.floors})),ref).map(r=>r.payout);
}
pcpAppBus588.on(document,'visibilitychange',()=>{if(document.hidden)stop313()});
pcpAppBus588.on(document,'click',e=>{
  const btn=e.target.closest?.('[data-duel313]'),plan=planCache166,p=plan?.pair312;
  if(!btn||!p||!SNAP?.seed||document.hidden||TAB!=='candy')return;
  const paint=()=>{
    const el=document.querySelector('[data-lines166] .versus312');
    if(el&&plan===planCache166)el.outerHTML=teams312(plan);
  };
  if(duel313){stop313();paint();return}
  const count=p.ranked?256:32;
  const key314=typeof CFST!=='undefined'&&CFST.plan?.['last|candy|'+p.type]?.key;
  const cached=key314&&CFST.plan[key314]?.res;
  const auto=cached?.trials314&&p.date===PCP.ugDate()&&cached.eventSignature===PCP.eventSignature(SNAP,'candy')?cached:null;
  const pool314=new Map((SNAP.mons||[]).map(m=>[String(m.u),m]));
  const today=p.date===PCP.ugDate()?PCF.daily654(SNAP,p.type,CFST.plan,CFST.proof654):null;
  const ref=PCF.graduation654(SNAP.mons,D.endgame565,p.type,PCP.raidGuard106(SNAP,p.date).held);
  const extra=[];
  function addTeam(ids,title){
    const t=ids?.map(u=>pool314.get(String(u)));
    if(t?.length===6&&t.every(Boolean))extra.push([{t},title]);
  }
  addTeam(today?.team,'今日出战');
  addTeam(ref?.team,'毕业队 · 实际练度');
  addTeam(ref?.other,'另一套毕业队 · 实际练度');
  for(const [i,r] of (auto?.rows314||[]).entries())addTeam(r.team,i?'自动候选 '+(i+1):'自动推荐');
  const rows=[],seen=new Set();
  for(const [r,title] of [[p.top,p.cached&&p.day?'今日推荐':'免费换人'],[p.alt,p.title],[p.current,'当前队伍'],[p.free,'换人候选'],[p.direct,'参考队 · 实际练度'],[p.former,'旧表 · 实际练度'],[p.old,'旧表补位'],...extra]){
    if(!r)continue;
    const k=JSON.stringify(r.t.map(m=>m.u));
    if(!seen.has(k)){rows.push({t:r.t,title});seen.add(k)}
  }
  let worker;
  try{worker=spawnWorker588('candy-worker.js','duel')}catch(e){report588('duel.spawn',e);btn.textContent='无法启动，点击重试';return}
  const job=duel313={worker,p,done:0,total:count*rows.length};
  let i=0;
  function fail(){
    if(job!==duel313)return;
    stop313();p.error=true;paint();
  }
  function send(){
    const existing=auto?.rows314.find(r=>r.floors.length===count&&r.team.every((u,j)=>String(u)===String(rows[i].t[j].u)));
    if(existing){
      const floors=existing.floors;
      worker.onmessage({data:{floors,receipts:floors.map(f=>PCF.predictRewards(f)),average:floors.reduce((a,b)=>a+b,0)/count}});
      return;
    }
    clearTimeout(job.timer);job.timer=setTimeout(fail,count===256?600000:90000);
    worker.postMessage({experiment:PCF.experiment414(SNAP,rows[i].t,p.date,p.type,count)});
  }
  worker.onerror=worker.onmessageerror=fail;
  worker.onmessage=({data:r})=>{
    if(job!==duel313)return;
    if(plan!==planCache166||TAB!=='candy'||document.hidden){stop313();return}
    if(r.partial){job.done=i*count+r.n;paint();return}
    const settled=!r.err&&PCF.settle314(rows[i].t,r,count);
    if(!settled)return fail();
    const pay=settled.rewards;
    Object.assign(rows[i],settled.payout,{floors:r.floors,receipts:r.receipts,avg:settled.avg,rare:pay['rare-candy'],big:pay['exp-candy-big'],xl:pay['exp-candy-xl']});
    if(++i<rows.length)send();
    else{
      p.ranked=rank313(rows,ref);p.samples=count;p.error=false;stop313();
      if(auto&&count===256&&auto.trials314<256){
        const message={pcp:'deep314',day:p.date,type:p.type,key:key314,signature:auto.eventSignature,
          rows:rows.map(r=>({team:r.t.map(m=>m.u),floors:r.floors,receipts:r.receipts}))};
        try{CFB.runtime.sendMessage(message)?.catch?.(e=>report588('factory.send',e))}catch(e){report588('factory.send',e)}
      }
      for(const row of rows)delete row.receipts;
    }
    paint();
  };
  send();paint();
});
function teams312(plan){
  const pair=plan?.pair312;
  if(duel313&&duel313.p!==pair)stop313();
  if(!pair)return '';
  const card=(r,title)=>'<div class="side312"><div><b>'+title+'</b><strong>'+Number(r.avg.toFixed(2))+' 层</strong></div><div class="faces312">'+r.t.map(m=>'<span>'+sprImg(m.i,m.s)+'<small>'+esc(nm(m.i))+'</small></span>').join('')+'</div><div><span>神奇糖 '+Number(r.rare.toFixed(1))+'</span><span>特大 '+Number(r.big.toFixed(1))+'</span><span>XL '+Number(r.xl.toFixed(1))+'</span></div></div>';
  const active=duel313?.p===pair;
  if(pair.ranked){
    const more=pair.samples===256?'':'<button type="button" class="chip" data-duel313>'+(active?'停止精算 '+duel313.done+'/'+duel313.total:pair.error?'精算未完成 · 重试':'精算每队 256 趟')+'</button>';
    const rows=pair.ranked,delta=rows[1]?Math.round(rows[0].mean-rows[1].mean):0;
    return '<section class="versus312"><b>逐回合 · 每队 '+pair.samples+' 趟</b>'+more+'<small>从第 1 层开始 · '+(rows.length===1?'候选站位相同':delta?'首队每趟比第二队多约 '+delta+' 经验':'前两队折算收益相同')+'</small>'+
      rows.map(r=>card(r,r.title)+'<small>折算经验 '+Math.round(r.mean)+' · 样本最低 '+r.low+'</small>').join('')+'</section>';
  }

  const control='<button type="button" class="chip" data-duel313>'+(active?'停止复核 '+duel313.done+'/'+duel313.total:pair.error?'复核未完成 · 重试':'逐回合复核 · 每队 32 趟')+'</button>';
  const {top,alt,title,day}=pair;
  const diff=(key,name)=>Math.abs(top[key]-alt[key])<.05?'':name+' '+(top[key]>alt[key]?'+':'')+Number((top[key]-alt[key]).toFixed(1));
  return '<section class="versus312">'+card(top,pair.cached&&day?'快速推荐':'免费换人')+card(alt,title)+'<p>'+([diff('rare','神奇糖'),diff('big','特大糖'),diff('xl','XL')].filter(Boolean).join(' · ')||'糖果收益相同')+'</p><small>上队相对下队 · 同日粗估 12 次 · 现有练度</small>'+control+(pair.old?'<details><summary>对照上版阵容</summary>'+card(pair.old,'旧表 · 保留已有 5 只')+'</details>':'')+'</section>';
}
function report173(value){
  return (value||'').split('\n').filter(Boolean).map((line,i)=>{
    const kind=!i?'head':/先留糖|未见有效提升/.test(line)?'keep':/^(优先培养|缺少形态|满练对照|整队目标|不花糖基准)/.test(line)?'section':
      /^\d+.*层|合计多过/.test(line)?'gain':/^(需 |每队|已公布参考队|假设开打)/.test(line)?'note':'';
    return '<div class="cfline173 '+kind+'">'+esc(line)+'</div>';
  }).join('');
}
function show173(node,value){node.innerHTML=report173(value)}

function days166(day){
  const start=Date.parse(day+'T12:00:00Z');
  return Array.from({length:7},(_,n)=>new Date(start+n*86400000).toISOString().slice(0,10));
}
function lineup166(day,selected,ty,rows){
  const dates=days166(day);
  const confirmed=dates.map(date=>week166.get(date)?.type).map((type,n)=>n===0&&PCP.eventDaily(SNAP,'candy').left===0?null:type);
  const mode=typeof factoryMode==='undefined'?'obtainable':factoryMode;
  const sig=PCP.eventSignature(SNAP,'candy');
  const ids=rows[ty]?.[mode]?.ids||[],ref=CFST.plan?.['last|candy|'+ty],res=CFST.plan?.[ref?.key]?.res;
  const live=PCF.preview108(SNAP,CFST,day).c?.type;
  const best=live&&PCF.daily654(SNAP,live,CFST.plan,CFST.proof654);
  const team=ty===live&&best?best.team:res&&res.eventSignature===sig?res.team||[]:[];
  const held=PCP.raidGuard106(SNAP,day).held,ev=PCP.eventDaily(SNAP,'candy');
  const teams=PCF.TYPES.map(t=>{
    if(t===live&&best)return best.team;
    const r=CFST.plan?.[CFST.plan?.['last|candy|'+t]?.key]?.res;
    return r&&r.eventSignature===sig?r.team:null;
  });
  const scope=JSON.stringify([day,mode,sig,!!SNAP.client640,SNAP.autoSwitch,SNAP.buddy,SNAP.eventTeams?.candy,teams,ev.left,ev.max,SNAP.seed,SNAP.travelTo,SNAP.linkSide,reserve172(),
    SNAP.items?.['rare-candy'],SNAP.items?.['exp-candy-big'],SNAP.items?.['exp-candy-xl'],SNAP.under?.gems,
    SNAP.mons.filter(m=>m.protected).map(m=>m.u),SNAP.under?.slots?.map(x=>x?.mons),SNAP.candy?.run?.mons,SNAP.team,held]);
  if(scope173!==scope){scope173=scope;plans173.clear();daily173.clear();weekly173=null}
  const schedule=JSON.stringify(confirmed);
  const stamp=JSON.stringify([selected,ty,schedule,ids]);
  if(plans173.has(stamp)){planCache166=plans173.get(stamp);return planCache166.html}
  const away=new Set([...(SNAP.under?.slots||[]).flatMap(x=>x?.mons||[]),...(SNAP.candy?.run?.mons||[]),...held].map(String));
  const ranked=PCF.week166(SNAP.mons,rows,confirmed,ty,away);
  const html=ranked.length?'<details><summary>跨日覆盖参考（未按收益排序）</summary>'+ranked.slice(0,3).map((r,i)=>{
    const m=r.m;
    const reason=r.dates.map(n=>dates[n].slice(5)+' '+CF_TZH[confirmed[n]]).join('、');
    return '<div class="cfpick166"><b>'+(i+1)+'　'+esc(label170(m))+'</b><span>'+m.r+' 阶 · Lv.'+m.l+'</span><small>'+(reason?'已知适用 '+reason+' · ':'')+'覆盖 '+r.types.length+'/18 系'+(r.types.includes(ty)?' · 适用所选属性':'')+'</small></div>';
  }).join('')+'</details>':'';
  planCache166={stamp,html,ranked,away,ids,mode,team,rows,schedule,days:daily173};
  if(plans173.size>=14)plans173.delete(plans173.keys().next().value);
  plans173.set(stamp,planCache166);return html;
}
function label170(m){
  return (m.s?'闪光':'普通')+'·'+(D.species.sp[m.i]?.m&&!nm(m.i).startsWith('原始')?'Mega ':'')+nm(m.i);
}
function reserve172(){return typeof config7==='function'?Math.max(0,Number(config7().reserve)||0):0}
function improves170(a,b){
  return a.xp>b.xp && a.rare>=b.rare;
}
async function compare170(snap,plan,type,date,teams,progress){
  const cacheKey=JSON.stringify([date,type,plan.ids,teams.map(t=>t.map(m=>m?.u))]);
  if(plan.weekOnly&&plan.days?.has(cacheKey))return plan.days.get(cacheKey);
  const sh=C.shinyCtx(snap),maxDex=PCF.maxDexFromSnap(snap),bonus=m=>sh.bonus(m)||0;
  const form=m=>m.i+':'+Number(!!m.s),keys=new WeakMap();
  const key=m=>{
    if(!keys.has(m))keys.set(m,JSON.stringify([m.u,m.i,!!m.s,m.l,m.r,m.b,m.taste]));
    return keys.get(m);
  };
  const box=snap.mons.filter(m=>PCF.available141(m)&&!plan.away.has(String(m.u))&&PCF.supports140(m));
  const valid=new Set(box),legal=t=>t.length===6&&t.every(m=>valid.has(m))&&PCF.legal(t);
  const safe=new WeakMap(),targets=PCF.pool(type,maxDex),covers=new WeakMap(),memo=new Map(),units=new Map(),waves=[],start=performance.now();
  let last=start;
  async function tick(){
    if(performance.now()-last<14)return;
    await new Promise(done=>setTimeout(done,4));
    last=performance.now();
    if(last-start>28000)throw Error('timeout');
    progress(memo.size);
  }
  function run(t){
    const k=JSON.stringify(t.map(key));
    if(!memo.has(k)){
      const allies=t.map(m=>{
        const id=key(m);
        if(!units.has(id))units.set(id,Object.assign(PCF._ally(m,bonus),{table176:[]}));
        return units.get(id);
      });
      const safeStart=Math.min(...allies.map(a=>PCF.safeStart311(a,safe,waves,date,type,maxDex)));
      const floors=Array.from({length:12},(_,j)=>PCF.run(allies,date,type,{waves,safeStart,maxDex,shift:j/12,sticky:j%2===0}));
      const masks=allies.map(a=>{
        if(!covers.has(a))covers.set(a,PCF.coverage311(a,targets));
        return covers.get(a);
      });
      const gaps=targets.filter((_,i)=>!masks.some(mask=>mask[i])).length;
      const r={floors,xp:PCF.rewardScore(floors).mean,score:PCF.teamScore(floors,gaps,targets.length),avg:floors.reduce((a,b)=>a+b,0)/floors.length};
      memo.set(k,{...r,t,rare:r.floors.reduce((s,f)=>s+PCF.predictRewards(f)['rare-candy'],0)/floors.length});
    }
    return memo.get(k);
  }
  const sort=(a,b)=>b.score-a.score;
  const promoted=new WeakMap();
  const full=m=>{
    if(!promoted.has(m))promoted.set(m,{...m,r:5,l:100});
    return promoted.get(m);
  };
  const ref=plan.ids,sp=D.species.sp,base=i=>sp[i]?.b||i,family=new Set(ref.map(base));
  const scored=[];
  for(const m of box){
    await tick();
    const v=PCF.trainingScore(full(m),type,bonus,maxDex,90);
    scored.push({m,v,now:m.r>=5&&m.l>=100?v:PCF.trainingScore(m,type,bonus,maxDex,90)});
  }
  const current=scored.slice().sort((a,b)=>b.now-a.now),greedy=[];
  for(const {m} of current)if(greedy.length<6&&PCF.legal([...greedy,m]))greedy.push(m);
  const direct=ref.map(i=>current.find(x=>x.m.i===i)?.m);
  const free=[...teams,greedy,direct].filter(legal).map(run).sort(sort);
  if(!free.length)return plan.weekOnly?null:'等待六名可用成员。';
  const initial=free[0];
  const pool=new Set([...initial.t,...current.slice(0,10).map(x=>x.m),...scored.sort((a,b)=>b.v-a.v).slice(0,12).map(x=>x.m)]);
  for(const {m} of scored)if(family.has(base(m.i))||(m.r>=5&&m.l>=100))pool.add(m);
  function replace(t,m,i){const n=t.slice();n[i]=m;return PCF.legal(n)?n:null}
  for(const m of pool)for(let i=0;i<6;i++){
    await tick();
    const t=replace(initial.t,m,i);
    if(t)free.push(run(t));
  }
  let best=free.sort(sort)[0];
  const out=[];
  // Compare training against free substitutions until the lineup settles.
  for(let round=0;round<3&&best!==initial;round++){
    const prev=best;
    for(const m of pool)for(let i=0;i<6;i++){
      await tick();
      const t=replace(prev.t,m,i);
      if(t&&sort(run(t),best)<0)best=run(t);
    }
    if(prev===best)break;
  }
  for(const m of pool){
    if(m.protected||m.l>=100&&m.r>=5)continue;
    let win;
    for(let i=0;i<6;i++){
      await tick();
      const t=replace(best.t,m,i);
      if(!t)continue;
      const before=run(t),after=run(replace(t,full(m),i));
      if(improves170(after,best)&&improves170(after,before)&&(!win||sort(after,win)<0))win={...after,m,i};
    }
    if(win)out.push(win);
  }
  const gains=out.map(r=>({m:r.m,xp:r.xp-best.xp,rare:r.rare-best.rare,floors:r.avg-best.avg}));
  if(plan.days){
    if(plan.days.size>=14)plan.days.delete(plan.days.keys().next().value);
    plan.days.set(cacheKey,gains);
  }
  if(plan.weekOnly)return gains;
  const fmt=r=>r.avg.toFixed(1)+' 层 · 神奇糖 '+Number(r.rare.toFixed(2))+'/趟';
  const delta=r=>'糖果折算经验 +'+Math.round(r.xp-best.xp)+' · '+Number((r.avg-best.avg).toFixed(1))+' 层 · 神奇糖 +'+Number((r.rare-best.rare).toFixed(2))+'/趟';
  const line=PCF.nextPay108(Math.floor(best.avg)).floor;
  const hit=(r,k)=>r.floors.filter(f=>f>=k).length;
  plan.pair312=null;
  const fullOwned=ids=>ids.map(i=>current.find(x=>x.m.i===i&&x.m.s&&x.m.l>=100&&x.m.r>=5)?.m).filter(Boolean);
  const previous=(plan.rows?.[type]?.[plan.mode]?.baseIds||[]).map(i=>current.find(x=>x.m.i===i)?.m);
  const normal=fullOwned(ref),former=fullOwned(plan.rows?.[type]?.[plan.mode]?.baseIds||[]);
  const fixed=normal.length===5?normal:normal.length<5&&former.length===5?former:normal;
  let alt=legal(direct)?run(direct):null,title='按表组队';
  async function fillFive312(fixed){
    let alt;
    let leader=null;
    for(const m of pool){
      if(fixed.includes(m))continue;
      for(let i=0;i<=5;i++){
        await tick();
        const t=fixed.slice();t.splice(i,0,m);
        if(!legal(t))continue;
        const v=run(t);
        if(!leader||sort(v,leader)<0)leader=v;
      }
    }
    if(leader){
      alt=leader;
      for(let pass=0;pass<3;pass++){
        const prev=alt;
        for(let i=0;i<5;i++)for(let j=i+1;j<6;j++){
          await tick();
          const t=alt.t.slice();[t[i],t[j]]=[t[j],t[i]];
          const v=run(t);if(sort(v,alt)<0)alt=v;
        }
        if(prev===alt)break;
      }
    }
    return alt;
  }
  if(fixed.length===5){
    title=fixed===former?'旧表 · 保留已有 5 只':'保留已有 5 只';
    alt=await fillFive312(fixed);
  }
  const oldPair=fixed!==former&&fixed.length===5&&former.length===5&&former.some(m=>!fixed.includes(m))?await fillFive312(former):null;
  const metrics=r=>({...r,big:r.floors.reduce((a,f)=>a+PCF.predictRewards(f)['exp-candy-big'],0)/12,xl:r.floors.reduce((a,f)=>a+PCF.predictRewards(f)['exp-candy-xl'],0)/12});
  if(!alt){alt=best;title="现有队员候选"}
  if(alt){
    const top=plan.team?.length&&legal(teams[0]||[])?run(teams[0]):best;
    plan.pair312={date,type,former:legal(previous)?run(previous):null,direct:legal(direct)?run(direct):null,current:legal(teams[1]||[])?run(teams[1]):null,free:best,top:metrics(top),alt:metrics(alt),old:oldPair&&metrics(oldPair),title,day:date===globalThis.PCP.ugDate(),cached:!!plan.team?.length&&legal(teams[0]||[])};
  }
  const lines=[date+' · '+CF_TZH[type]+(week166.get(date)?.type?'系':'系（假设）'),'不花糖基准 '+fmt(best),best.t.map(label170).join(' → ')];
  const bench=box.filter(m=>m.r>=5&&m.l>=100&&!best.t.includes(m)).sort((a,b)=>Number(ref.includes(b.i))-Number(ref.includes(a.i)));
  if(bench.length)lines.push('满练未入队 · 逐位替换（其余五只不变）');
  for(const m of bench){
    await tick();
    const alt=best.t.map((_,i)=>replace(best.t,m,i)).filter(Boolean).map(run).sort(sort)[0];
    const diff=alt?alt.xp-best.xp:0;
    lines.push(label170(m)+' · '+(!alt?'组队冲突':(diff===0?'糖果收益相同':('折算经验 '+(diff>0?'+':'')+Math.round(diff)))+' · 替换'+label170(best.t[alt.t.indexOf(m)])));
  }
  for(const m of snap.mons)if(m.r>=5&&m.l>=100&&ref.includes(m.i)&&!valid.has(m))lines.push(label170(m)+' · 占用、跨区或资料不足');
  if(alt&&fixed.length===5)lines.push('固定 5 只按已拥有的满练异色形态匹配，第六只从可用候选中试换并调整顺序。');
  if(reserve172())lines.push('已预留 '+reserve172()+' 颗神奇糖。');
  if(!out.length)lines.push('本次候选中，单只练满未见有效提升，先留糖。');
  else{
    lines.push('优先培养 · 各方案单独比较');
    for(const r of out.sort(sort).slice(0,3)){
      const m=r.m;
      const price=C.trainingPrice172([m],snap,reserve172()),gems=15-m.r*(m.r+1)/2;
      const days=plan.ranked?.find(x=>x.m.u===m.u)?.dates||[];
      lines.push(label170(m)+' '+m.r+'阶 Lv.'+m.l+' → 5阶 Lv.100 · '+(m===best.t[r.i]?'原位':(r.i+1)+'号位替换'+label170(best.t[r.i]))+'\n'+fmt(r)+'（'+delta(r)+'）'+[...new Set([line,110,130])].filter(k=>hit(r,k)>hit(best,k)).map(k=>' · '+k+'层 '+hit(best,k)+'→'+hit(r,k)+'/12').join(''));
      lines.push('需 '+gems+' 颗升阶宝石'+(price?.missing!=null?'（缺 '+price.missing+'）':'')+
        (price?' · 特大 '+price.big+'、XL '+price.xl+'、M '+price.m+'、S '+price.s+'、神奇糖 '+price.rare+(price.short?' · 另练 '+Math.ceil(price.short/10000)+' 万经验':''):' · 库存待核'));
      if(days.length)lines.push('已公布参考队覆盖 '+days.map(i=>days166(PCP.ugDate())[i].slice(5)).join('、')+'，收益仅按所选日计算。');
    }
  }
  const owned=new Set(snap.mons.map(form)),usable=new Set(box.map(form));
  const missing=m=>!owned.has(form(m))?'（缺）':!usable.has(form(m))?'（占用）':'';
  const target=ref.map((i,j)=>({i,u:'target-'+j,s:true,l:100,r:5}));
  const scenarios=[],gaps=[];
  const allowed=plan.mode==='all'||!D.obtainable?null:new Set([...D.obtainable.ids,...D.obtainable.megas].map(Number));
  // Missing forms are hypothetical. Never spend or reuse a base-form UID.
  for(const [id,d] of Object.entries(sp)){
    if(allowed&&!allowed.has(+id)||!family.has(d.b||+id)||!PCF.supports140({i:+id}))continue;
    for(const s of [false,true]){
      const m={i:+id,s,u:'gap-'+id,l:100,r:5};
      if(owned.has(form(m)))continue;
      let win;
      for(let i=0;i<6;i++){
        await tick();
        const t=replace(best.t,m,i);
        if(!t)continue;
        const r=run(t);
        if(improves170(r,best)&&(!win||sort(r,win)<0))win={...r,m,i};
      }
      if(win)gaps.push(win);
    }
  }
  if(gaps.length)lines.push('缺少形态 · 单只补齐并满练后预演',...gaps.sort(sort).slice(0,3).map(r=>label170(r.m)+' 替换'+label170(best.t[r.i])+' · '+delta(r)));
  if(target.length===6&&target.every(PCF.supports140)&&PCF.legal(target)){
    const consider=t=>{if(PCF.legal(t))scenarios.push(run(t))};
    consider(target);
    consider(target.map(m=>({...m,s:false})));
    for(let j=0;j<6;j++)for(const [id,d] of Object.entries(sp)){
      if(allowed&&!allowed.has(+id)||(d.b||+id)!==base(ref[j])||!PCF.supports140({i:+id}))continue;
      for(const s of [false,true]){
        await tick();
        const t=target.slice();t[j]={...t[j],i:+id,s};consider(t);
      }
    }
    const top=scenarios.sort(sort)[0];
    lines.push('满练对照 · '+(plan.mode==='all'?'全库':'可获得')+'参考队及同种形态预演');
    lines.push('全普通 '+run(target.map(m=>({...m,s:false}))).avg.toFixed(1)+' 层 · 全闪光 '+run(target).avg.toFixed(1)+' 层');
    if(improves170(top,best))lines.push('整队目标 '+fmt(top)+'（'+delta(top)+'）',top.t.map(m=>label170(m)+missing(m)).join(' → '));
    else lines.push('整队预演也未见有效提升。');
  }
  lines.push('每队同日模拟 12 次，按当前地区闪光加成。整队预演不含额外口味、禁招和获取成本，不能当作单只收益。');
  return lines.join('\n');
}
pcpAppBus588.on(document,'click',async e=>{
  const button=e.target.closest?.('[data-gain166]');
  if(!button||button.disabled||!planCache166||planCache166.result)return;
  const type=button.dataset.gain166,date=button.dataset.date166,host=button.closest('.cfweek166');
  if(!PCF.TYPES.includes(type)||!days166(PCP.ugDate()).includes(date))return;
  const report=host.querySelector('[data-lines166]'),snap=SNAP,plan=planCache166;
  button.disabled=true;
  try{
    if(!PCF.ready())PCF.set(D.bloc,D.moves,D.species,D.evo);
    const index=new Map(snap.mons.map(m=>[String(m.u),m]));
    const teams=[plan.team,snap.eventTeams?.candy?.length===6?snap.eventTeams.candy:snap.team||[]].map(t=>t.map(u=>index.get(String(u))));
    report.textContent='正在比较可用队伍…';
    const result=await compare170(snap,plan,type,date,teams,n=>{
      if(!button.isConnected||document.hidden||planCache166!==plan)throw Error('cancel');
      report.textContent='已比较 '+n+' 个阵容…';
    });
    if(planCache166===plan){plan.result=result;report.innerHTML=teams312(plan)+report173(result);button.textContent='单日已比较';button.setAttribute('aria-disabled','true')}
  }catch(err){report.textContent=err.message==='timeout'?'计算超时，暂不推荐。':err.message==='cancel'?'比较已暂停。':'缺少完整战斗数据，请稍后再试。'}
  finally{button.disabled=false}
});
function calendar166(d,c,ty){
  if(!d.day)return '';
  if(c?.type&&Object.hasOwn(CF_TZH,c.type))week166.set(d.day,{type:c.type});
  const dates=days166(d.day);
  const selected=dates.includes(picked166)?picked166:d.day;
  const official=week166.get(selected)?.type;
  const type=official||ty;
  const rows=typeof factoryData!=='undefined'&&factoryData?.[Math.max(386,PCF.maxDexFromSnap(SNAP))];
  const tabs=dates.map((date,n)=>{
    const item=week166.get(date),name=item?.type?CF_TZH[item.type]+'系':loading166.has(date)?'查询中':item?.error?'未同步':n?'待公布':'待同步';
    return '<button type="button" data-day166="'+date+'" aria-pressed="'+(date===selected)+'"><small>'+(['今天','明天','后天'][n]||'周'+'日一二三四五六'[new Date(date).getUTCDay()])+'</small><b>'+date.slice(5).replace('-','/')+'</b><span>'+name+'</span></button>';
  }).join('');
  const info=official?'已同步 · '+CF_TZH[official]+'系':type?'未确认 · 假设为'+CF_TZH[type]+'系':'未确认 · 在下方选属性预演';
  const cards=rows?lineup166(d.day,selected,type,rows):'<small>等待属性队伍资料</small>';
  const wf558=PCP.weekForecast558?PCP.weekForecast558(SNAP,D,week166,Date.now()):null;
  return '<section class="cfweek166"><div class="cfhead166"><b>七日预告</b><small>巴黎换日 · 点日期查看</small></div><div class="cfdays166">'+tabs+
    '</div><div class="cfhead166"><b>'+selected.slice(5)+' · '+info+'</b></div>'+
    '<button type="button" class="chip" data-sync174>只同步七日排期</button>'+
    (rows?'<div class="cfactions173">'+(type?'<button type="button" data-gain166="'+type+'" data-date166="'+selected+'" aria-disabled="'+!!planCache166.result+'">'+(planCache166.result?'单日已比较':'比较当天收益')+'</button>':'')+
      '<button type="button" data-week172>同步并比较七天</button></div>'+
      '<div class="cfreport173" data-lines166 role="status">'+teams312(planCache166)+report173(planCache166.result)+'</div>'+
      '<div class="cfreport173" data-weekout172 role="status">'+report173(weekly173?.schedule===planCache166.schedule?weekly173.text:'')+'</div>':'')+
    (type?'<details data-floors166="'+type+'" data-date166="'+selected+'"><summary>查看 1、109、129 层敌队</summary><div data-out166></div></details>':'')+
    cards+'<div class="sub">先试免费换人，再看五阶满级。只推荐糖果折算经验提高且神奇糖不减的方案。未公布日仅作预演，不自动喂糖。'+(wf558?'<br>'+esc(wf558.giftLine):'')+'</div></section>';
}
async function fetchDay172(date){
  const old=week166.get(date);
  if(old?.type||old?.until>Date.now()||loading166.has(date))return;
  loading166.add(date);
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),8000);
  try{
    const r=await fetch('https://qglircqqrtgdvxawisoz.supabase.co/storage/v1/object/public/day/'+date+'.json',{credentials:'omit',referrerPolicy:'no-referrer',signal:controller.signal});
    if(r.status===404)week166.set(date,{until:Date.now()+1800000});
    else{
      const data=await r.json(),c=data?.candy;
      if(r.status===400&&String(data?.statusCode)==='404'&&data?.error==='not_found'){
        week166.set(date,{until:Date.now()+1800000});return;
      }
      if(!r.ok||data.day!==date||c?.day!==date||!Object.hasOwn(CF_TZH,c.type))throw Error();
      week166.set(date,{type:c.type});
    }
  }catch(_){week166.set(date,{error:true,until:Date.now()+60000})}
  finally{clearTimeout(timer);loading166.delete(date)}
}
function rankWeek172(entries){
  const by=new Map();
  for(const {date,count,rows} of entries)if(count>0)for(const x of rows){
    const k=String(x.m.u);
    if(!by.has(k))by.set(k,{m:x.m,xp:0,rare:0,floors:0,dates:[]});
    const v=by.get(k);
    v.xp+=(x.xp||0)*count;v.rare+=x.rare*count;v.floors+=x.floors*count;v.dates.push(date.slice(5)+' ×'+count);
  }
  return [...by.values()].sort((a,b)=>b.xp-a.xp||b.rare-a.rare||b.floors-a.floors||b.dates.length-a.dates.length);
}
pcpAppBus588.on(document,'click',async e=>{
  const date=e.target.closest?.('[data-day166]')?.dataset.day166;
  if(date&&days166(PCP.ugDate()).includes(date)){
    picked166=date;
    const cached=week166.get(date);
    if(cached?.type||cached?.until>Date.now()||loading166.has(date)){render();return}
    const request=fetchDay172(date);render();await request;
    if(TAB==='candy'&&picked166===date)render();
    return;
  }
  const sync=e.target.closest?.('[data-sync174]');
  if(sync){
    sync.disabled=true;sync.textContent='同步排期中…';
    const dates=days166(PCP.ugDate());
    try{
      for(let i=0;i<7&&TAB==='candy'&&!document.hidden;i+=3)await Promise.all(dates.slice(i,i+3).map(fetchDay172));
    }finally{
      sync.disabled=false;sync.textContent='只同步七日排期';
      if(TAB==='candy'&&!document.hidden)render();
    }
    return;
  }
  const btn=e.target.closest?.('[data-week172]');
  if(!btn||btn.disabled||!planCache166)return;
  const plan=planCache166,snap=SNAP,d=PCP.eventDaily(snap,'candy'),dates=days166(d.day);
  const report=btn.closest('.cfweek166').querySelector('[data-weekout172]');
  const start=performance.now();
  const check=()=>{
    if(!btn.isConnected||planCache166!==plan||document.hidden||PCP.ugDate()!==d.day)throw Error('cancel');
    if(performance.now()-start>28000)throw Error('timeout');
  };
  btn.disabled=true;
  try{
    report.textContent='正在核对官方已公布日期…';
    for(let i=0;i<7;i+=3){check();await Promise.all(dates.slice(i,i+3).map(fetchDay172))}
    check();
    const known=dates.filter(day=>week166.get(day)?.type);
    const entries=[],index=new Map(snap.mons.map(m=>[String(m.u),m]));
    if(!PCF.ready())PCF.set(D.bloc,D.moves,D.species,D.evo);
    for(const day of known){
      const count=day===d.day?d.left:d.unlocked?d.max:0;
      if(!count)continue;
      check();
      const type=week166.get(day).type,ref=CFST.plan?.['last|candy|'+type],r=CFST.plan?.[ref?.key]?.res;
      const ids=plan.rows[type]?.[plan.mode]?.ids||[];
      const live=day===d.day&&PCF.daily654(snap,type,CFST.plan,CFST.proof654);
      const teams=[live?.team||(r&&r.eventSignature===PCP.eventSignature(snap,'candy')?r.team||[]:[]),snap.team||[]].map(t=>t.map(u=>index.get(String(u))));
      report.textContent='正在比较 '+day+' · '+CF_TZH[type]+'系';
      const rows=await compare170(snap,{...plan,ids,weekOnly:true},type,day,teams,check);
      if(rows)entries.push({date:day,count,rows});
    }
    check();
    const result=rankWeek172(entries),lines=['已公布 '+known.length+'/7 天 · 计入 '+entries.length+' 天，按当前可用队伍和剩余次数估算。'];
    if(!entries.length)lines.push('暂无可比较的已公布场次，请核对次数和空闲队员。');
    else if(!result.length)lines.push('已比较的单练方案均无有效提升，先留糖。');
    else{
      lines.push('假设开打前练满，每个方案独立比较，未公布日期不计入。');
      for(const x of result.slice(0,3)){
        const cost=C.trainingPrice172([x.m],snap,reserve172());
        lines.push(label170(x.m)+' · '+x.dates.join('、')+' · 合计折算经验 +'+Math.round(x.xp)+' · 层数变化 '+Number(x.floors.toFixed(1))+' 层，神奇糖 +'+Number(x.rare.toFixed(2))+
          (cost?'，需用神奇糖 '+cost.rare+'，收支 '+Number((x.rare-cost.rare).toFixed(2))+'（未折算经验与宝石）':'，成本待核'));
      }
    }
    if(planCache166===plan&&TAB==='candy'){
      weekly173={schedule:JSON.stringify(dates.map((date,i)=>i===0&&!d.left?null:week166.get(date)?.type)),text:lines.join('\n')};
      const el=document.querySelector('[data-weekout172]');if(el)show173(el,weekly173.text);render();
    }
  }catch(err){report.textContent=err.message==='timeout'?'比较超时，未用部分结果排名。':err.message==='cancel'?'已暂停。':'日程或战斗资料未同步。'}
  finally{btn.disabled=false}
});
pcpAppBus588.on(document,'toggle',e=>{
  const el=e.target;
  if(!el?.open||!el.matches?.('details[data-floors166]'))return;
  const type=el.dataset.floors166,day=el.dataset.date166,body=el.querySelector('[data-out166]');
  if(!body||!PCF.TYPES.includes(type))return;
  if(!D.bloc||!D.moves||!D.species||!D.evo){body.textContent='等待战斗资料同步';return}
  if(!PCF.ready())PCF.set(D.bloc,D.moves,D.species,D.evo);
  const dex=PCF.maxDexFromSnap(SNAP);
  body.textContent=[1,109,129].map(floor=>floor+' 层　'+PCF.foes(day,floor,type,dex).map(nm).join('、')).join('\n');
},true);
function candyCard(){if(!CFST.loaded)return '';
  const d=PCP.eventDaily(SNAP,'candy'),{ty,c,preview}=PCF.preview108(SNAP,CFST,d.day);
  const playable=!!(d.left&&c&&c.type===ty&&!SNAP.candy?.run);
  const chips=Object.keys(CF_TZH).map(k=>`<button class="chip ${k===ty?'on':''}" data-cfty="${k}">${CF_TZH[k]}</button>`).join('');
  const cfMin=x=>{const m=Math.round(Math.max(0,+x||0));return m>=60?(m%60?`${Math.floor(m/60)} 小时 ${m%60} 分`:`${Math.floor(m/60)} 小时`):`${m} 分钟`};
  const cfSpd=()=>{const s=(SNAP&&SNAP.training&&+SNAP.training.speed)||1;return s>=4?{s:4,p:2.5,tag:'×4 速（实效 ×2.5）'}:{s:1,p:1,tag:'×1 速'}};
  const cfTime=(r,floor)=>{const cd=SNAP&&SNAP.candy||null,last=cd&&cd.last,run=cd&&cd.run,sp=cfSpd();let t=r&&r.time||null;
    if(run&&(!run.mons?.length||run.mons.length!==r?.team?.length||run.mons.some((u,i)=>String(u)!==String(r.team[i]))))return {head:'剩余时间待核算',sub:'本趟阵容与推荐不同或资料不足，按实际楼层追踪。'};
    if((!t||t.basis!=='last')&&last&&last.type===ty&&+last.ms>0&&+last.floor>0&&floor>0){const mpf=+last.ms/+last.floor,gm=floor*mpf/60000;t={min:gm/sp.p,lo:gm/sp.p,hi:gm/sp.p,gameMin:gm,gameLo:gm,gameHi:gm,speed:sp.s,speedPace:sp.p,basis:'last',floor,msPerFloor:mpf,stepMin:null,last:{floor:+last.floor,ms:+last.ms,gameMin:+last.ms/60000,min:+last.ms/sp.p/60000}}}
    if(!t){if(last&&last.type===ty&&+last.ms>0&&+last.floor>0)return {head:`上次 ${+last.floor} 层约 ${cfMin(+last.ms/sp.p/60000)}`,sub:''};
      if(floor>0)return {head:run?'剩余时间待核算':'耗时待核算',sub:'暂无模拟步数或上趟计时。'};
      return {head:'耗时：先选属性',sub:''}}
    const gm=t.gameMin!=null?t.gameMin:(t.min*(t.speedPace||1)),gLo=t.gameLo!=null?t.gameLo:gm,gHi=t.gameHi!=null?t.gameHi:gm;
    const realMin=gm/sp.p,realLo=gLo/sp.p,realHi=gHi/sp.p,stepReal=t.stepMin!=null?t.stepMin*(t.speedPace||1)/sp.p:null;
    const realMpf=t.msPerFloor>0?t.msPerFloor/sp.p:0;
    const lastG=t.last&&(t.last.gameMin!=null?t.last.gameMin:t.last.min),lastReal=lastG!=null?lastG/sp.p:null;
    const lastTxt=t.last?`上次实打 ${t.last.floor} 层${sp.p>1?` ${sp.tag}约 ${cfMin(lastReal)}（1× 计时 ${cfMin(lastG)}）`:`用时 ${cfMin(lastReal)}`}，平均每层 ${(realMpf/1000).toFixed(1)} 秒`:'';
    const rng=stepReal!=null&&Math.abs(stepReal-realMin)>=1?`；按模拟步数加权约 ${cfMin(stepReal)}（区间 ${cfMin(realLo)}～${cfMin(realHi)}）`:'';
    const eqTxt=sp.p>1?`，1× 等效约 ${cfMin(gm)}`:'';
    if(run&&t.basis==='last'&&realMpf>0){const cur=Math.max(1,+run.floor||1),left=Math.max(0,(t.floor||floor)-cur+1)*realMpf/60000,used=+run.ms>0?`，本趟已用约 ${cfMin(run.ms/sp.p/60000)}`:'';
      return {head:left>0?`剩余约 ${cfMin(left)}`:'已到预计层数',sub:`耗时（按上次实打节奏，当前${sp.tag}）：从第 ${cur} 层打到预计第 ${t.floor||floor} 层还要约 ${cfMin(left)}${used}（${lastTxt}）。`}}
    if(t.basis==='last')return {head:`耗时约 ${cfMin(realMin)}`,sub:`耗时（按上次实打节奏，当前${sp.tag}）：打到第 ${t.floor||floor} 层现实约 ${cfMin(realMin)}${eqTxt}（${lastTxt}${rng}）。`};
    if(run&&realMpf>0){const cur=Math.max(1,+run.floor||1),left=Math.max(0,(t.floor||floor)-cur+1)*realMpf/60000;return {head:left>0?`剩余估约 ${cfMin(left)}`:'已到预计层数',sub:`耗时（源码 ACTION_MS=2800ms/步，当前${sp.tag}）：从第 ${cur} 层打到预计第 ${t.floor||floor} 层剩余估约 ${cfMin(left)}；打完一趟后自动改按实打节奏校准。`}}
    return {head:`估约 ${cfMin(realMin)}`,sub:`耗时（源码 ACTION_MS=2800ms/步，当前${sp.tag}）：尚无实打记录，按模拟步数估现实约 ${cfMin(realMin)}${eqTxt}；打完一趟后自动改按实打节奏校准。`}};
  const cfEsc=typeof esc==='function'?esc:s=>String(s);
  let body='',cfT=null;
  if(SNAP.candy?.run){
    const run=SNAP.candy.run,entry=CFST.plan?.['last|candy|'+run.type];
    const r=entry&&CFST.plan?.[entry.key]?.res;
    const same=run.type===ty&&run.day===d.day&&r?.eventSignature===PCP.eventSignature(SNAP,'candy')&&
      run.mons?.length&&run.mons.length===r?.team?.length&&run.mons.every((u,i)=>String(u)===String(r.team[i]));
    cfT=same?cfTime(r,Math.round(r.avg*(r.cal||1))):{head:'剩余时间待核算'};
    body='<p>当前进行到'+(Number.isInteger(+run.floor)&&+run.floor>0?'第 '+(+run.floor)+' 层':'的楼层待同步')+
      '。'+(same?cfEsc(cfT.sub||''):'预览不代表正在进行的队伍。')+'</p>';
  }
  else if(!preview&&!d.left)cfT={head:d.unlocked?'今日已完成':'未解锁'};
  else if(!ty)body=`<p class="sub">打开游戏团体战页同步今日属性，或先选属性预览。</p>`;
  else{const l=CFST.plan&&CFST.plan['last|candy|'+ty];const e=l&&CFST.plan[l.key];
    const raw=e?.res?.eventSignature===PCP.eventSignature(SNAP,'candy')&&(preview||!e.res.preview314)?e.res:null;
    const r=preview?raw:PCF.display654(SNAP,ty,CFST.plan,CFST.proof654)||(raw?.pending314||raw?.failed314||!raw?.trials314?raw:null);
    if(!r){
      if(CFST.err[ty]){cfT={head:'暂未完成',sub:''};body=`<p class="warn">${esc(CFST.err[ty])} <button class="chip on" data-evt-retry="candy" data-evt-arg="${esc(ty)}">重新计算</button></p>`}
      else{cfAsk(ty,false);cfT={head:'耗时计算中',sub:''};body=`<p class="sub"><span data-candy-progress>排队中：${CF_TZH[ty]}</span><progress style="display:block;width:100%"></progress></p>`}}
    else{const byU=Object.fromEntries(((SNAP&&SNAP.mons)||[]).map(m=>[m.u,m]));const team=(r.team||[]).map(u=>byU[u]).filter(Boolean);
      if(!preview&&r.pending314&&CFST.resume314!==e){
        CFST.resume314=e;
        try{CFB.runtime.sendMessage({pcp:'resume314',key:l.key})?.catch?.(e=>report588('factory.resume',e))}catch(e){report588('factory.resume',e)}
      }
      const floor=Math.round(r.avg*(r.cal||1));
      if(playable&&!r.pending314&&!r.failed314&&team.length)advise105((c?.type===ty?'今日工厂':'属性预演')+' · '+(CF_TZH[ty]||ty)+' · 首发 '+nm(team[0].i),'平均约 '+floor+' 层 · XL '+(r.rewards?.['exp-candy-xl']||0)+' · 神奇糖果 '+(r.rewards?.['rare-candy']||0));
      const hint=r.poolSize?`<details class="why"><summary>招式覆盖 ${r.poolSize} 种对手${r.gaps.length?'（缺克制 '+r.gaps.length+'）':'（全覆盖）'}</summary><p class="sub">按站位可克制 ${r.coverage.join('、')} 种${r.gaps.length?' · 缺克制：'+r.gaps.slice(0,5).map(id=>esc(nm(id))).join('、')+(r.gaps.length>5?' 等':''):''}。</p></details>`:'';
      if(playable&&!r.pending314&&!r.failed314&&r.team?.length)auditRecord7({kind:'candy',day:d.day,runs:SNAP.candy?.runs||0,forecast:r.rewards,base:SNAP.candy?.last?.at||SNAP.candy?.last?.day,type:ty,expected:floor,team:JSON.stringify(r.team.map(String)),id:'c'+c.day+'|'+(SNAP.candy?.runs||0)+'|'+JSON.stringify(r.team)});
      const rew=r.rewards||null;const tg=r.taste||null;const rewTxt=rew?("每次平均奖励 · XL "+(rew["exp-candy-xl"]||0)+"、特大 "+(rew["exp-candy-big"]||0)+"、稀有糖 "+(rew["rare-candy"]||0)+"。"):"";const tasteTxt=tg?.xpGain>0?'口味培养预计多 '+Math.round(tg.xpGain/10000)+' 万经验。':'';const dexTxt=r.maxDex?("对手图鉴上限 "+r.maxDex+"（按已通关地区）。"):"";cfT=cfTime(r,floor);body='<p class="sub"><b>'+(preview?'属性预演 · '+CF_TZH[ty]:r.trials314?'逐回合 · '+(r.rows314?.length?r.rows314.length+' 队 × ':'')+r.trials314+' 趟 · 平均 '+r.avg.toFixed(1)+' 层':'初筛 · 粗估 '+floor+' 层')+'</b> · '+rewTxt+'</p>'+nextPay108(floor,r.floors)+team6(team,{slots:6})+(r.pending314?'<p class="sub"><span data-candy-progress>逐回合复核中 · 选队框可先用初筛队</span><progress style="display:block;width:100%"></progress><button type="button" class="chip" data-evt-retry="candy" data-evt-arg="'+ty+'">重试复核</button></p>':r.failed314?'<button class="chip" data-evt-retry="candy" data-evt-arg="'+ty+'">复核未完成 · 重试</button>':'')+hint+
        (r.wave?.length?`<details><summary>卡关附近出怪顺序 · 已比较 ${r.orders} 种站位</summary>${r.wave.map(w=>`<p><b>${w.f} 层</b> · ${w.ids.map(id=>esc(nm(id))).join(' → ')}<br><small>${w.danger.pressure>0?'注意 '+esc(nm(w.danger.id))+' · 队内预估伤害最高 '+esc(nm(w.danger.answer)):'满血单挑预计可先手击倒'}</small></p>`).join('')}<small>按游戏日和已通关地区推算。双打、命中、暴击和换人仍有变化。</small></details>`:'')+
        (playable?replayCard(team,{mode:'candy',day:c.day,type:ty}):'')+"<p class=\"sub\">"+(r.trials314?"逐回合均值约 ":"初筛约 ")+floor+" 层 · "+dexTxt+cfT.sub+tasteTxt+"</p>" }}
  return `<div class="card hero-mini" id="candycard">
  <div class="hm-t"><span class="ug-countdown">${cfEsc(cfT?.head||'等待同步')}</span>🍬 糖果工厂 · ${c?'今日'+CF_TZH[c.type]+'属性':'今日属性待同步'} · ${esc(d.text.replace('糖果工厂',''))}</div>
  ${calendar166(d,c,ty)}
  ${factoryPay108(d,c?.type)}
  ${SNAP.candy?.run?'':'<div class="chips-row">'+chips+'</div>'}${body}
  <details><summary>其他用途的库存建议（不计入糖工收益）</summary><p>${factoryFeed108()} <button class="chip" data-t="lv">查看培养</button></p></details>
  <details><summary>这个推荐怎么算的</summary><p class="sub">今日自动配队先快速筛选，默认每队 12 趟，深度复核每队 32 趟。按每趟结算糖果的平均折算经验排序，同分先比较样本最低收益。以下为初筛方法。对手全是今天这个属性，图鉴号不超过已通关地区；1～56 层等级 80→100，60 层起每 5 层多 1 阶，80 层后再强 4%，每 5 层回满血。倒下后自动换伤害最高的活着的队友；约 30% 层按双打期望处理。固定今天的出怪顺序，变换双打楼层和换人方式，按每种情景实际拿到的糖果算平均经验，神奇糖果按 99 升 100 估值。同收益优先保底奖励高的队。首轮队伍可用时会加入第二次比较。产出照游戏 candiesOf：每 5 层一次，等级不到 90 给 XL、90 起给特大，颗数=升一级所需经验÷糖果经验（56 层后每 5 层×1.21）；10、20、30 层各给 5 颗神奇糖果，之后在 50、70、90…层各给 5 颗，无每日上限。耗时照源码：run.ms 是 1× 等效计时（每步约 ACTION_MS=2800ms），按上次实打节奏并除以当前倍速（×4 速对应 SPEED_PACE=2.5）换算成现实分钟。</p></details></div>`+(TAB==='candy'?'<details class="card" data-fold="best84"><summary>对照满培养阵容 · 18 属性</summary>'+factoryBest(ty,d.day)+'</details>':'')}
let tower184=null,seq184=0;
function clear184(){
  if(!tower184)return;
  clearTimeout(tower184.timer);tower184.worker?.terminate();tower184=null;
}
function end184(j,res,error){
  if(tower184!==j)return;
  clearTimeout(j.timer);j.worker?.terminate();j.worker=null;j.pending=false;j.res=res;j.error=error||null;
  if(TAB==='tower'&&!document.hidden)render();
}
function run184(j,snap,live,error){
  if(j!==tower184||j.worker||!j.pending)return;
  if(error)return end184(j,null,error);
  if(!snap)return end184(j,null,'save');
  if(!j.owner||PCP.ugOwner(snap)!==j.owner)return end184(j,null,'owner');
  if(!!live!==!!j.floor||live&&live.run.floor<j.floor)return end184(j,null,'checkpoint');
  try{
    const w=j.worker=spawnWorker588('evtworker.js','tower');
    w.onmessage=({data})=>{
      if(data.t==='progress'){
        if(j===tower184&&data.lineup721&&data.lineup721.floor===PCT.runFloor749(SNAP,j.week)&&
           j.owner===PCP.ugOwner(SNAP)&&j.week===PCT.weekKey()){
          j.lineup721=data.lineup721;
          if(TAB==='tower'&&!document.hidden)render();
        }
        if(j===tower184&&Number.isInteger(data.completed)){
          j.completed=data.completed;
          const node=document.querySelector('[data-compare184-progress]');
          if(node)node.textContent='已完成 '+j.completed+'/11 组配对模拟';
        }
        return;
      }
      end184(j,data.res,data.t==='fail'?(data.err==='timeout'?'timeout':data.err==='invalid checkpoint'?'checkpoint':'engine'):null);
    };
    w.onerror=w.onmessageerror=()=>end184(j,null,'engine');
    w.postMessage({t:'run',kind:'tower',arg:j.week,snap,live,compare184:true,target635:PCT.nextTarget(SNAP,j.week),deadline:j.deadline});
  }catch(_){end184(j,null,'engine')}
}
function start184(week,floor){
  clear184();stopTowerTrial();
  const j=tower184={id:++seq184,owner:PCP.ugOwner(SNAP),week,floor,sig:floor?null:PCT.signature(SNAP),pending:true,at:Date.now(),auto:SNAP.autoSwitch!==false,deadline:Date.now()+28000};
  j.timer=setTimeout(()=>end184(j,null,'timeout'),29000);
  queueMicrotask(()=>{
    if(j!==tower184||TAB!=='tower'||document.hidden)return;
    if(!floor)return run184(j,SNAP,null);
    if(window.parent===window||!window.PCP_TK)return end184(j,null,'bridge');
    window.parent.postMessage({pcp:'tower-live184',id:j.id,owner:j.owner,tk:window.PCP_TK},'*');
  });
}
pcpAppBus588.on(window,'message',e=>{
  const j=tower184,m=e.data;
  if(!j?.pending||!j.floor||!window.PCP_TK||e.source!==window.parent||m?.pcp!=='tower-point184'||m.tk!==window.PCP_TK||m.id!==j.id)return;
  run184(j,m.snap,m.live,m.error);
});
pcpAppBus588.on(document,'visibilitychange',()=>{if(document.hidden)clear184()});
pcpAppBus588.on(document,'click',e=>{
  if(TAB!=='tower'||!e.target.closest?.('[data-compare184]'))return;
  const week=PCT.weekKey();
  start184(week,PCT.runFloor749(SNAP,week));render();
});
function compareCard184(week,prior){
  const floor=PCT.runFloor749(SNAP,week),owner=PCP.ugOwner(SNAP),auto=SNAP.autoSwitch!==false,target=PCT.nextTarget(SNAP,week,prior?.floor||190);
  let j=tower184;
  if(j&&(j.owner!==owner||j.week!==week||j.auto!==auto||!!j.floor!==!!floor||floor<j.floor||
     !floor&&j.sig!==PCT.signature(SNAP)))clear184();
  /* The live comparison is available on demand, separate from next-run training. */
  j=tower184;
  const r=j?.res,btn='<button class="chip" data-compare184>'+ (floor?'按最新战况续算':'对比开关自动换人')+'</button>';
  let h=floor?'<p><b>已过 '+(floor-1)+' 层 · 当前第 '+floor+' 层</b> · '+(floor>target?'已达目标 '+target+' 层':'距通过 '+target+' 层还差 '+(target+1-floor)+' 层')+'</p>':'';
  const current=j?.lineup721;
  if(current&&current.floor===floor){
    const member=m=>sprImg(m.i,m.s,'face302')+esc((m.s?'✨':'')+nm(m.i))+' '+m.l+'级';
    h+='<div data-lineup721><b>续算时可上场 '+current.team.length+' 只</b> · 后备 '+current.reserve+' 只<p>'+
      current.team.map(member).join('　')+'</p>'+
      (current.next?'首位后备 '+member(current.next)+'。有空位才补入。':'')+
      '<p class="sub">'+esc(PCT.reasons721(current))+'</p></div>';
  }
  const record=Math.max(floor-1,SNAP.tower?.bestWeek===week?SNAP.tower.bestFloor:0);
  if(prior&&record>prior.range[1])h+='<p style="color:#ffcd75">实战已过 '+record+' 层，高于重打样本 P90（'+prior.range[1]+' 层）。暂停按这组结果推荐培养。</p>';
  if(j?.pending)return h+'<p role="status">正在按相同随机种子比较自动换人开关… <span data-compare184-progress>'+(j.completed?'已完成 '+j.completed+'/11 组配对模拟':'')+'</span></p>';
  if(r){
    const row=(label,x,values)=>'<div>'+label+' · 中位 '+x.median+' 层 · 范围 '+x.min+'–'+x.max+' · 过 '+target+' 层 '+values.filter(f=>f>=target).length+'/'+values.length+'</div>';
    h+='<p class="sub">'+(floor?'从第 '+r.start+' 层存档'+(r.mode==='suspended'?'（暂停中的塔记录，从该层重新挑战，不含其他战斗）':r.turn!=null?'第 '+r.turn+' 回合':'')+'续算 · 存活 '+r.alive+'/'+r.roster:'从第 1 层重打')+' · '+PCR.HM(j.at)+'</p>';
    if(floor&&(floor<r.start||floor-1>r.current.max))h+='<p>楼层已变化，上一批结果不再适用，请按最新战况续算。</p>';
    else h+=row('自动换人开（默认）',r.auto?r.current:r.other,r.pairedFloors[r.auto?0:1])+
      row('自动换人关',r.auto?r.other:r.current,r.pairedFloors[r.auto?1:0])+(r.mixed?row('前期关、50层起开',r.mixed,r.mixedFloors):'');
    if(!floor||floor>=r.start&&floor-1<=r.current.max){
      const estimate=PCT.week477(week,SNAP.tower,Math.floor((r.auto?r.current:r.other).median),Math.floor((r.auto?r.other:r.current).median));
      if(estimate.total)h+='<p class="sub">按开启时的中位数向下取整，'+esc(estimate.rewardText)+'。</p>';
    }
    h+='<small>仅模拟不改设置 · 范围为样本最低至最高通过层。</small>';
  }else if(j){
    const why={paused:'规划器已暂停或游戏页不可见。',conflict:'检测到存档冲突，等待确认。',owner:'训练家或存档已切换，请刷新。',save:'当前存档读取失败，请刷新后重试。','no-run':'本周没有可续算的对战塔记录。',checkpoint:'塔记录不完整、楼层或周次不匹配，等待最新存档。',bridge:'游戏页面连接未建立。',timeout:'模拟达到时间上限，请重试。',engine:'战斗模拟引擎执行失败，请重试。'};
    h+='<p>'+esc(why[j.error]||'本次模拟未完成。')+' 未用从头模拟替代。</p>';
  }
  return h+btn;
}
let towerTrial=null;
function stopTowerTrial(){
  if(towerTrial?.worker){clearTimeout(towerTrial.timer);towerTrial.worker.terminate();towerTrial=null}
}
pcpAppBus588.on(document,'visibilitychange',()=>{if(document.hidden)stopTowerTrial()});
function towerTraining(result,byUid){
  const key=result.week+'|'+result.signature;
  if(towerTrial?.key!==key){stopTowerTrial();towerTrial=null}
  const candidates=result.roster.map(uid=>byUid[uid]).filter(mon=>mon&&(mon.l<100||mon.r<5));
  const target=PCT.nextTarget(SNAP,result.week),hits=floors=>floors.filter(floor=>floor>=target).length;
  const reached=hits(result.floors);
  let html=`<h4>冲击 ${target} 层</h4><p>现状：${result.samples} 趟中 ${reached} 趟通过第 ${target} 层，低位成绩（P10）${result.range[0]} 层。</p>`;
  if(!candidates.length)return html+'<p>当前塔名单均已满级满阶，单靠升级升阶不能再提高成绩。</p>';
  if(!towerTrial)return html+'<p class="sub">首屏培养推荐才是投入依据。这里仅供批量对照，不代表推荐顺序。</p>'+[...new Set([1,3,6,candidates.length].map(n=>Math.min(n,candidates.length)))].map(n=>'<button class="chip" data-tower-train="'+n+'" data-trial-key="'+key+'">试算名单前 '+n+' 只</button>').join(' ');
  const count=towerTrial.count;
  const names=candidates.slice(0,count).map(mon=>chip302(mon)+'（Lv.'+mon.l+' · '+mon.r+' 阶）').join('、');
  html+=`<p class="sub">当前入塔名单还有 ${candidates.length} 只可培养。本组试算练满 ${count} 只。只改为 100 级 5 阶，口味不变，重新排序。与现状使用相同的 ${result.samples} 个随机种子，不代表全局最优。</p><details data-fold="tower-training"><summary>查看这 ${count} 只试算对象（非推荐顺序）</summary><p>${names}</p></details>`;
  if(towerTrial?.worker)return html+`<p role="status">培养模拟中：<span data-tower-steps>${towerTrial.completed}</span>/${result.samples} 趟</p><button data-tower-stop>停止模拟</button>`;
  if(towerTrial?.error)html+='<p>模拟中断，可以重新尝试。</p>';
  const trial=towerTrial?.result;
  if(trial){
    const paired=result.floors.slice(0,trial.samples).sort((a,b)=>a-b);
    const before=(paired[Math.floor((paired.length-1)/2)]+paired[Math.floor(paired.length/2)])/2;
    const delta=trial.floor-before;
    html+='<p>同种子配对 '+paired.length+' 趟，练前中位数 '+before+' 层。</p>';
    html+=`<p>练后中位数 <b>${trial.floor} 层（${delta>0?'+':''}${delta} 层）</b>，P10 ${trial.range[0]} 层，${hits(trial.floors)}/${trial.samples} 趟通过第 ${target} 层。</p><p>${trial.range[0]>=target?'这组样本的低位成绩已达到目标，换周后需复测，不保证每趟都能通过。':delta<=0?'中位数没有提高，不建议只为爬塔投入这组培养。':'低位成绩还不到 '+target+' 层，先核对单只培养收益。'}</p>`;
  }
  const choices=[...new Set([1,3,6,candidates.length].map(size=>Math.min(size,candidates.length)))];
  return html+choices.filter(size=>!trial||size!==count).map(size=>`<button class="chip" data-tower-train="${size}" data-trial-key="${key}">${size===candidates.length?'模拟练满全名单':'模拟练满前 '+size+' 只'}</button>`).join(' ');
}
pcpAppBus588.on(document,'click',event=>{
  if(event.target.closest?.('[data-tower-stop]')){stopTowerTrial();render();return}
  const button=event.target.closest?.('[data-tower-train]');
  if(!button||TAB!=='tower'||towerTrial?.worker)return;
  const week=PCT.weekKey();
  const result=towerReport418(week);
  if(!result||button.dataset.trialKey!==week+'|'+result.signature)return;
  const owned=new Map(SNAP.mons.map(mon=>[mon.u,mon]));
  const count=Number(button.dataset.towerTrain);
  const chosen=new Set(result.roster.filter(uid=>{const mon=owned.get(uid);return mon&&(mon.l<100||mon.r<5)}).slice(0,count));
  const mons=SNAP.mons.map(mon=>chosen.has(mon.u)?{...mon,l:100,r:5}:mon);
  const stamp=memo94.key('tower',[week,result.signature,result.samples,[...chosen],count,result.model]);
  const trial=towerTrial={key:button.dataset.trialKey,count,completed:0};
  const prior=memo94.get(stamp);
  if(prior){trial.result=prior;render();return}
  const finish=res=>{
    if(towerTrial!==trial)return;
    clearTimeout(trial.timer);trial.worker?.terminate();trial.worker=null;trial.result=res;trial.error=!res;if(res)memo94.put(stamp,res);
    if(TAB==='tower'&&!document.hidden)render();
  };
  try{
    const worker=trial.worker=spawnWorker588('evtworker.js','trial');trial.timer=setTimeout(()=>finish(null),19500);
    worker.onerror=worker.onmessageerror=()=>finish(null);
    worker.onmessage=({data})=>{
      if(trial!==towerTrial)return;
      if(data.t==='progress'){
        trial.completed=data.completed||0;
        const label=document.querySelector('[data-tower-steps]');if(label)label.textContent=String(trial.completed);
      }else finish(data.res);
    };
    worker.postMessage({t:'run',kind:'tower',arg:week,snap:{...SNAP,mons},samples:result.samples,training:true,deadline:Date.now()+19200});
  }catch(_){finish(null)}
  render();
});
function towerWeeks721(weeks,target){
  const body=weeks.slice(1).map(({week,theme,report:r,hits},i)=>{
    const label=(i?'下下周':'下周')+' '+week.slice(5)+' · '+theme.map(t=>PCT.ZH[t]).join('/');
    const result=r?'<b>'+hits+'/'+r.samples+' 趟达标</b> · 中位 '+r.floor+' 层':'';
    const wait=TWST.busy===week;
    const ask=r?.samples===11?'':'<button type="button" class="chip" data-week721="'+week+'"'+(TWST.busy?' disabled':'')+'>'+
      (wait?'试算中…':TWST.err[week]?'重试':r?'补算':'试算')+'</button>';
    return '<div style="display:flex;align-items:center;flex-wrap:wrap;gap:4px 10px;padding:6px 0"><span style="flex:1 1 140px">'+esc(label)+'</span>'+
      result+ask+(TWST.err[week]?'<small>'+esc(TWST.err[week])+'</small>':'')+'</div>';
  }).join('');
  return '<details data-fold="tower-weeks721"><summary>接下来两周 · 看第 '+target+' 层主题和达标次数</summary>'+
    '<p class="sub">按当前阵容从第 1 层重打。点哪一周就算哪一周，沿用本周目标做比较。</p>'+body+'</details>';
}
pcpAppBus588.on(document,'click',e=>{
  const week=e.target.closest?.('[data-week721]')?.dataset.week721;
  if(!week||TAB!=='tower'||TWST.busy||!SNAP?.mons||document.hidden)return;
  const diff=Date.parse(week)-Date.parse(PCT.weekKey());
  if(diff!==604800000&&diff!==1209600000)return;
  twAsk(week,true,undefined,true);render();
});
// Keep the full roster out of the DOM until both disclosures are visible.
// Re-read the signed report on open so a previous trainer's list cannot linger.
function fillTowerRoster721(main){
  const report=main.querySelector('[data-fold="tower-sim"]');
  const list=report?.querySelector('[data-fold="tower-roster"]'),out=list?.querySelector('[data-roster721]');
  if(!out)return;
  if(!report.open||!list.open){out.replaceChildren();return}
  if(out.childElementCount||!SNAP?.mons)return;
  const week=PCT.weekKey();
  const r=PCT.report418(SNAP,week,CFB.runtime.getManifest().version,CFST.plan,TWST.idle);
  if(!r||out.dataset.roster721!==[week,r.signature,r.samples].join('|'))return;
  const entries=new Map(r.entered),byU=new Map(SNAP.mons.map(m=>[m.u,m]));
  out.innerHTML=r.roster.map((u,i)=>{
    const m=byU.get(u),label=m?chip302(m)+' · '+m.l+'级 '+m.r+'阶':'—';
    return (i+1)+'　'+label+' · '+(entries.has(u)?'第 '+entries.get(u)+' 层首次上场':'本趟未上场');
  }).join('<br>');
}
pcpAppBus588.on(document,'toggle',e=>{
  if(TAB==='tower'&&e.target?.isConnected&&['tower-sim','tower-roster'].includes(e.target.dataset?.fold))fillTowerRoster721($('#main'));
},true);
function towerCard(){if(!CFST.loaded||!SNAP?.mons)return '';
  const week=PCT.weekKey();
  const hist=SNAP&&SNAP.tower,runFloor=PCT.runFloor749(SNAP,week);
  const target=PCT.nextTarget(SNAP,week);
  const weeks=PCT.weeks721(SNAP,week,CFB.runtime.getManifest().version,CFST.plan,TWST.idle,target);
  const r=weeks[0].report;
  const weekly=PCT.week477(week,hist,Math.floor(r?.floor),r&&target);
  const weekInfo=towerWeeks721(weeks,target)+'<p class="sub">'+esc(weekly.themeText)+'</p>';
  const histTxt=hist&&hist.bestFloor&&hist.bestWeek===week?('本周存档最高第 '+hist.bestFloor+' 层'):(hist&&hist.top?('历史最高第 '+hist.top+' 层'):'');
  let body='';
  const compare='<details data-fold="tower-current"><summary>'+(runFloor?'本层名单与后备 · 按存档续算':'对比自动换人开关')+'</summary>'+compareCard184(week,r)+'</details>';
  if(runFloor){
    return '<div id="towercard" class="card hero-mini"><div class="hm-t"><b>对战塔 · 本轮续算</b><span>'+esc(histTxt)+'</span></div><p>当前第 '+runFloor+' 层 · 已过 '+(runFloor-1)+' 层 · '+(runFloor>target?'已达 '+target+' 层目标':'离目标还差 '+(target+1-runFloor)+' 层')+'</p>'+compare+weekInfo+
      (r?'<details data-fold="tower-batch"><summary>高级：批量培养试算（不改变当前塔）</summary><p>自动换人开启 · 中位 '+r.floor+' 层 · P10–P90 为 '+r.range.join('–')+' 层。培养仅在重打生效。</p>'+towerTraining(r,Object.fromEntries(SNAP.mons.map(m=>[m.u,m])))+'</details>':'<button class="chip" data-evt-retry="tower" data-evt-arg="'+esc(week)+'">按目标层数试算重打</button>')+'</div>';
  }
  if(!r){
    if(TWST.err[week]){body=`<p class="warn">${esc(TWST.err[week])} <button class="chip on" data-evt-retry="tower" data-evt-arg="${esc(week)}">重新计算</button></p>`}
    else{body=`<p class="sub"><span data-tower-progress>对战塔完整名单与重打样本（${esc(week)} 周）</span> <button class="chip" data-evt-retry="tower" data-evt-arg="${esc(week)}">计算详细战报</button></p>`}}
  else{
    const byU=Object.fromEntries(((SNAP&&SNAP.mons)||[]).map(m=>[m.u,m]));const team=(r.team||[]).map(u=>byU[u]).filter(Boolean);
    const th=(r.theme||[]).map(t=>((typeof PCT!=='undefined'&&PCT.ZH&&PCT.ZH[t])||TYPEZ[t]||t)).join(' / ');
    if(team.length){
      const curBest558=hist?.bestWeek===week?hist.bestFloor||0:0;
      auditRecord7({kind:'tower',week,base:curBest558,expected:Math.round(r.floor),range:Array.isArray(r.range)?r.range.slice(0,2):null,id:'tw558|'+week+'|'+curBest558+'|'+r.signature});
    }
    const spPace=(SNAP?.training?.speed||1)>=4?2.5:1;
    const rawGameMs=r.gameMs||(r.actions?r.actions*2800:0);
    const estMin=rawGameMs>0?Math.max(1,Math.round(rawGameMs/spPace/60000)):0;
    const estTxt=estMin>0?` · 在线关动画估约 <b>${estMin>=60?Math.floor(estMin/60)+' 小时 '+(estMin%60)+' 分':estMin+' 分钟'}</b>`:'';
    body=`<p data-opening721><b>首层可上场 ${team.length} 只 · 后备 ${r.bench} 只</b><br>${team.map(m=>chip302(m)).join(' ')}</p>
      <details data-fold="tower-sim"><summary>入塔名单 ${r.roster.length} 只 · 看完整战报</summary>
      ${r.bench?'<p class="sub">后备要等前面有空位才补入。换层后按新等级重新选。</p>':''}
      <details data-fold="tower-roster"><summary>代表趟过 ${r.floors.slice().sort((a,b)=>a-b)[Math.floor(r.samples/2)]} 层 · 上场 ${r.entered.length} 只 · 查看全名单</summary><p class="sub" data-roster721="${esc([week,r.signature,r.samples].join('|'))}"></p></details>`
      +`<p class="sub">存档周（${esc(r.week)}）重打中位 <b>${r.floor} 层</b>（${r.samples} 趟 · P10–P90：${r.range.join('–')} · 最高 ${Math.max(...r.floors)}${estTxt}）· 首层主题：${esc(th)}。</p>`
      +'<p>'+esc(weekly.rewardText)+'。</p>'
       +`<p><b>实战纪录：</b>${hist?.bestWeek===week?hist.bestFloor+' 层':'本周暂无'} · ${target} 层样本：${r.floors.filter(f=>f>=target).length}/${r.samples} 趟。${hist?.bestWeek===week&&hist.bestFloor>Math.max(...r.floors)?' 实战超样本上限，模型未校准。':''}</p>`
      +((hist?.history?.length&&r.milestones?.length)?`<details><summary>实战与模拟每十层损耗（阵容可能不同，仅供诊断）</summary>${hist.history.map(a=>{const b=r.milestones.find(x=>x.floor===a.floor);return b?`<p>${a.floor} 层：实战倒下 ${a.ko}、伤员 ${a.injured}；模拟倒下 ${b.ko}、伤员 ${b.injured}。</p>`:''}).join('')}</details>`:'')
      +(window.PCInvestView||(hist?.bestWeek===week&&hist.bestFloor>r.range[1])?'':'<details data-fold="tower-batch"><summary>高级：批量培养试算</summary>'+towerTraining(r,byU)+'</details>')
      +'</details>';
  }
  return `<div class="card hero-mini" id="towercard"><div class="hm-t"><b>对战塔 · 从第 1 层模拟</b><span class="ug-countdown">${esc(histTxt)}</span></div>`
    +(r?'<p data-target721><b>目标 '+target+' 层 · '+weeks[0].hits+'/'+r.samples+' 趟达标</b> · 重打中位 '+r.floor+' 层</p>':'')
    +compare
    +body+weekInfo
    +`<details><summary>这个模拟怎么算的</summary><p class="sub">按存档时间取 UTC 周一。每 10 层换一对属性，整十层从种族值前 8 抽取 3 只。等级封顶 100，阶数按分段曲线增加，35 层后首领额外加 2 点，超过全队上限的点数提升能力。箱子和地下通道按六维总和排序，排除培育屋和锁区，按指定形态组去重。优先从存活且与楼层基础等级相差不超过 10 级的成员中选人。前 6 个位置不足时，高出 10 级以上的后备按等级、六维总和由低到高补位，同层也会补位。逐次抽样速度平手、命中、伤害和异常状态；结果是估计，不保证刷新纪录。</p></details></div>`}
pcpAppBus588.on(document,'click',e=>{const b=e.target.closest&&e.target.closest('[data-cfty]');if(b){e.preventDefault();e.stopPropagation();CFST.pickDay=PCP.ugDate();CFST.pick=b.dataset.cfty;if(b.closest('.factory-best'))window.scrollTo(0,0);try{render()}catch(e){report588('factory.select',e)}return}
  const rt=e.target.closest&&e.target.closest('[data-evt-retry]');if(!rt)return;e.preventDefault();e.stopPropagation();
  if(rt.dataset.evtRetry==='tower')twAsk(rt.dataset.evtArg,true);else cfAsk(rt.dataset.evtArg,true);try{render()}catch(e){report588('event.retry',e)}});

// Cancel the owners as well as their workers: a dead job must not retain a
// busy flag, retry timer or pending promise when switching accounts.
function stopJobs588(){
  window.PCElite876?.reset();
  window.PCPad881?.stop();
  clearTimeout(TWST.ticket?.timer);TWST.ticket=null;TWST.busy='';
  for(const timer of Object.values(TWST.timers))clearTimeout(timer);
  TWST.timers={};TWST.tries={};TWST.err={};
  window.PCBossCalc584?.stopSizes667?.();
  window.PCMegaShinyGuide630?.stop?.();
  for(const stop of [stopSkill,stopReplay,end417,stopCompare108,stopFind842,stopOrdinary506,
                     stop89,stop7,stop313,clear184,stopTowerTrial,blocDrop,()=>investView140?.stop()]){
    try{stop()}catch(e){report588('job.stop',e)}
  }
  BLOCBUSY=blocRetryKey='';blocUntil=0;blocBid=null;blocManual=false;BLOCPROG='排队中';
  clearTimeout(giantJob?.timer);giantJob=null;giantRetryKey='';
  terminateWorkers588();
}
function restoreApp588(){
  window.removeEventListener('pageshow',restoreApp588);
  pcpAppBus588.resume();
  pcpWakePage();
  if(dataReady&&!SNAP)render();
  if(!document.hidden&&dataReady&&SNAP){
    HIDDENDIRTY=false;
    watchExtras();
    if(fullRun)scheduleFullRun(false);else scheduleVisible(false);
    render();
  }
}
function destroyApp588(persisted=false){
  geodePane867?.close();
  clearPanelCache600();
  window.removeEventListener('pageshow',restoreApp588);
  pcpAppBus588.stop(persisted);
  clearTimeout(emptyTimer590);emptyTimer590=0;
  clearTimeout(pcpPageTimer);pcpPageTimer=0;
  clearInterval(extraTimer);extraTimer=0;
  stopJobs588();
  // A frozen back/forward-cache entry needs only the one-shot resume hook.
  if(persisted)window.addEventListener('pageshow',restoreApp588,{once:true});
  else{window.PCPReport669?.dispose();pcpPeriodicJobs.length=0;clearDeferred572();headerObserver.disconnect()}
}
// Register last so the existing memo and snapshot flushes always run first.
pcpAppBus588.on(window,'pagehide',event=>destroyApp588(event.persisted===true));

// 召回优先于原先预计结束时刻；没有结束时刻时不猜剩余时间。
function ugTripStatus(trip){return trip.recalled?'<span class="ug-countdown">已召回</span>':trip.end?`<span class="ug-countdown" data-ug-end="${+trip.end}"></span>`:''}
// 地下队伍在最后一队到期后停止逐秒更新。保留终点供系统时间回拨时恢复。
function updateUgCountdown(){
  if(typeof TAB!=='undefined'&&TAB==='breed'){
    PCP.pichu.updateCountdown(document.getElementById('pcp-pichu'));
    for(const node of document.querySelectorAll('[data-egg-end]')){
      const end=Number(node.dataset.eggEnd);
      if(!(end>0))continue;
      const left=end-Date.now(),text=left>0?cd(left):'可以领了';
      const bar=node.nextElementSibling,start=+node.dataset.eggStart;
      if(bar?.tagName==='PROGRESS'&&start>0&&end>start){
        const pct=Math.max(0,Math.min(100,Math.floor(100*(1-left/(end-start)))));
        if(bar.value!==pct)bar.value=pct;
      }
      if(node.textContent!==text)node.textContent=text;
    }
    for(const node of document.querySelectorAll('[data-pen-end]')){
      const left=Number(node.dataset.penEnd)-Date.now(),text=left>0?cd(left):'预计已到，待同步';
      if(node.textContent!==text)node.textContent=text;
    }
    return;
  }
  const now=Date.now();
  ugUntil445=0;
  for(const el of document.querySelectorAll('[data-ug-end]')){
    const end=Number(el.dataset.ugEnd),seconds=Math.max(0,Math.ceil((end-now)/1000));
    if(end>ugUntil445)ugUntil445=end;
    const h=Math.floor(seconds/3600),m=Math.floor(seconds%3600/60),s=seconds%60;
    const next=seconds?`剩余 ${h?`${h}小时`:''}${m}分${s}秒`:'已完成，待领取';
    if(el.textContent!==next)el.textContent=next;
  }
  ugLive445=ugUntil445>now;
}
let ugUntil445=0,ugLive445=false;
pcpEvery(updateUgCountdown,1000,()=>TAB==='breed'||TAB==='ug'&&(ugLive445||ugUntil445>Date.now()));


})();


