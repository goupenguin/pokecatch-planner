/* 游戏页里的只读桥：只读 localStorage 里的存档键 gachamon-save-v1，绝不写、不点、不读登录信息。
   ①「规划」按钮 ②可拖分隔条 + 游戏按实际宽度重排 ③读档记录 ④顶部横幅。 */
{
// 扩展更新后旧的这份脚本会变成「孤儿」：它连不上扩展了，但定时器还在跑。每份脚本领一个编号写在页面上，
// 新的一份注入后编号变了，旧的一份的定时器、观察器、窗口事件就全部自己停下，不会两份一起跑、互相打架。
function conflict103(){
  const root=document.getElementById('modal-root');
  return !!(root?.classList.contains('open')&&(root.querySelector('.cl-modal .cl-saves')||root.querySelector('.cl-modal.cl-warn')));
}
const conflictMsg103='游戏发现两份存档，已暂停操作。请在游戏中选择保留哪份。';
const INST=Date.now().toString(36)+Math.random().toString(36).slice(2,8);document.documentElement.dataset.pcpInst=INST;
const dead=()=>{try{const B=globalThis.browser||globalThis.chrome;if(!B||!B.runtime||!B.runtime.id)return true}catch(e){return true}return document.documentElement.dataset.pcpInst!==INST};
// Completed numerical comparisons only. Do not persist the roster itself.
const sim94=(()=>{
  const name='pcp-battle-results-108';
  let rows=new Map();
  try{rows=new Map(JSON.parse(localStorage.getItem(name)||'[]'))}catch(_){}
  return {
    key:(kind,snap,bid,ids,mode)=>{
      if(!snap?.mons||!snap.seed)return null;
      const mons=ids.map(u=>snap.mons.find(m=>String(m.u)===String(u)));
      if(mons.some(m=>!m))return null;
      return PCP.inputHash(JSON.stringify([kind,PCP.ugOwner(snap),bid,mode,snap.bossNight,snap.bossWeather?.[bid],
        PCC.bossStage('boss|'+bid+'|6',snap),snap.dexShiny,snap.dexCaught,
        mons.map(m=>[m.u,m.i,m.l,m.r,m.s,m.b,m.taste,m.c,m.o])]));
    },
    get:k=>k?rows.get(k):null,
    put(k,v){if(!k||v==null)return;rows.set(k,v);while(rows.size>100)rows.delete(rows.keys().next().value);
      try{localStorage.setItem(name,JSON.stringify([...rows]))}catch(_){}}
  };
})();
const pcpDead=dead;
// Private bridge between the navigation, reset and HUD closures.
let mapActions;
const PCP_TK=(()=>{try{const a=new Uint32Array(2);crypto.getRandomValues(a);return a[0].toString(36)+a[1].toString(36)}catch(_){return Math.random().toString(36).slice(2)}})();
//@@PCP-AR-HELPERS-BEGIN
// 0.4.1.6：自动重置用的纯函数（单元测试直接从这一段摘出来跑，不要引用外面的变量）
// pcpStopAt：groups = 每个目标各自「这一轮」的目标野生格下标；nodes = 这一轮存档里的 A.nodes；返回 {stopAt,mode}，A.node > stopAt 就该重置。
//  期望效率优化：每个候选停点 j（目标野生格），算「每秒能打几只目标野生」= 停点前（含）的目标野生格数 ÷（重置开销 4.5 秒 + 从第 0 格走到 j 的时间），取最大的那个停点。
//  每格耗时：野生 9 秒，训练家 16 秒（存档里训练家没有记队伍只数），道具/回复等其它 1.5 秒。
//  所以开头连着的草丛打完、遇到训练家，一般就重置；但如果训练家后面连着五六块草丛，会继续打过去。
//  mode：opt 期望最优停点；late 老办法（固定地点 spot、或没有一个停点能覆盖所有一起刷的目标）
const pcpNodeTime=n=>{if(!n)return 1.5;if(n.type==='wild')return 9;if(n.type==='trainer'||n.type==='gym')return 16;return 1.5};
const pcpStopAt=(groups,o)=>{o=o||{};const gs=(groups||[]).map(g=>[...new Set(g||[])]);const all=[...new Set([].concat(...gs))].sort((x,y)=>x-y);if(!all.length)return null;
  if(o.spot||!o.nodes)return {stopAt:all[all.length-1],mode:'late'};
  const cover=Math.max(...gs.map(g=>g.length?Math.min(...g):Infinity));
  let best=null,bv=-1,cost=Number.isFinite(+o.resetCost)?+o.resetCost:4.5;
  for(let j=0,w=0;j<=all[all.length-1];j++){cost+=pcpNodeTime(o.nodes[j]);if(j!==all[w])continue;w++;if(j<cover)continue;
    const v=w/cost;if(v>bv+1e-12){bv=v;best=j}}
  if(best==null)return {stopAt:all[all.length-1],mode:'late'};
  return {stopAt:best,mode:'opt'}};
// 同一个匹配规则：farmInfo 和自动重置共用（目标掉落地点名 + 这一格是野生）
const pcpDropSe=(d,node,reg)=>!d.at||d.at.some(z=>z===node||z===reg+':'+node||z===reg+':*');
const pcpDropNames=(LIVE,d,ch)=>{const RN=(LIVE.rtNodes||{})[ch]||{};return new Set([].concat(d.gem).flatMap(g=>[...(RN[g]||[])]))};
const pcpDropIdx=(LIVE,d,A,ch,reg)=>{const nodes=(A.nodes||[]).map(n=>n&&n.name);if(!nodes.length)return [];const rn=pcpDropNames(LIVE,d,ch);
  return nodes.map((n,i)=>n&&A.nodes[i].type==='wild'&&(rn.size?rn.has(n):(d.at?pcpDropSe(d,n,reg):false))?i:-1).filter(i=>i>=0)};
// pcpLiveInfo：每次重置后地图会重新随机掺训练家，所以每一轮都拿「现在这一轮」存档里的 A.nodes 重新算；算不出来返回 null
const pcpLiveInfo=(LIVE,x,S)=>{try{if(!LIVE||!x||!S||!S.adv)return null;const A=S.adv,ch=+A.chapter||0,C=LIVE.ch&&LIVE.ch[ch];if(!C||!(A.nodes||[]).length)return null;const reg=C[1];
  if(x.kind==='spot'){const p=(LIVE.spots||[]).find(q=>q.gem===x.tag);if(!p)return null;const nm=p.at.split(':')[1];
    const gi=(A.nodes||[]).findIndex(n=>n&&n.type==='item'&&n.find&&n.find.gem===x.tag);
    const i=gi>=0?gi:A.nodes.map(n=>n&&n.name).indexOf(nm);return {idx:i>=0?[i]:[],spot:true,gemNode:gi>=0}}
  const ds=(LIVE.drops||[]).filter(q=>String(q.tag||q.gem)===String(x.tag));if(!ds.length)return null;const idx=new Set();
  for(const d of ds)for(const i of pcpDropIdx(LIVE,d,A,ch,reg))idx.add(i);
  return {idx:[...idx].sort((a,b)=>a-b),spot:false}}catch(e){return null}};
// pcpLiveIdx：每次重置后地图会重新随机掺训练家，所以每一轮都要拿「现在这一轮」的 A.nodes 重新算目标格；算不出来返回 null。
const pcpLiveIdx=(LIVE,x,S)=>{try{if(!LIVE||!x||!S||!S.adv)return null;const A=S.adv,ch=+A.chapter||0,C=LIVE.ch&&LIVE.ch[ch];if(!C||!(A.nodes||[]).length)return null;const reg=C[1];
  if(x.kind==='spot'){const p=(LIVE.spots||[]).find(q=>q.gem===x.tag);if(!p)return null;const nm=p.at.split(':')[1];const i=A.nodes.map(n=>n&&n.name).indexOf(nm);return i>=0?[i]:[]}
  const d=(LIVE.drops||[]).find(q=>String(q.tag||q.gem)===String(x.tag));if(!d)return null;return pcpDropIdx(LIVE,d,A,ch,reg)}catch(e){return null}};
// 0.4.22 POK-14：自动刷卡洛斯超大南瓜精（南瓜精·特大尺寸，游戏形态编号 71003，游戏源码 slug pumpkaboo-super）。
//  游戏源码 a.HABITATS["Route 16|xy:kalos-route-16-area"]：base 里没有南瓜精，只有 night 里有 710:2.6、71001:1、71002:.9、71003:.2；
//  该地点只在「卡洛斯第9章「超能徽章」」（章节编号 92）的 16号道路（第 2 段，3 格野生）。夜晚 = 游戏 DAYTIME 20:00 起到 8:00 前；
//  夜里任何天气都出（晴/雨 池子里占 0.2/108.1≈0.185%，雷雨 0.194%，大晴天 0.214%，起雾/下雪/大风等 0.214%）；白天的 4 张池子里都没有。
//  抓到后游戏在存档 dex["71003"].caught 记数（形态单独记），宝可梦 id=71003（进化后为南瓜怪人特大尺寸 71103）。
const PCP_PUMP={ci:92,nm:'Route 16',id:71003,evo:71103,label:'南瓜精·特大尺寸',place:'卡洛斯第9章「超能徽章」16号道路'};
// 注意：悬浮条里的 parsedSave() 是精简存档（没有 dex/mons），要把快照里的 dexCaught（游戏 dex 里 caught>0 的编号，含形态编号）传进来
const pcpPumpCaught=(S,dexCaught)=>{if(Array.isArray(dexCaught)&&dexCaught.some(x=>+x===PCP_PUMP.id||+x===PCP_PUMP.evo))return 1;if(!S)return 0;const d=S.dex||{};let n=0;for(const k of [PCP_PUMP.id,PCP_PUMP.evo]){const e=d[k]||d[String(k)];const c=Array.isArray(e)?+e[0]:(e&&+e.caught);if(c>0)n+=c}
  if(!n&&Array.isArray(S.mons))n=S.mons.filter(m=>m&&(+m.id===PCP_PUMP.id||+m.id===PCP_PUMP.evo||+m.i===PCP_PUMP.id||+m.i===PCP_PUMP.evo)).length;
  if(!n&&S.mz&&Array.isArray(S.mz.m))n=S.mz.m.filter(a=>Array.isArray(a)&&(+a[1]===PCP_PUMP.id||+a[1]===PCP_PUMP.evo)).length;return n};
const pcpIsNight=h=>h>=20||h<8;
// pcpPumpPlan：纯函数。o={night:boolean, dexCaught:快照里已抓编号, base:开始时已抓数量, rst:快照 rst（看是不是正在打野生/异色）, node?:实时 DOM 节点下标, shinyNow?:是否正在打异色}
//  返回 act：done 已抓到 / blocked 游戏不让动 / locked 未解锁 / wait 夜里或天气不对先不动 / go 要切到第92章 / run 往前走 / reset 过了最后一格 16号道路野生，点重新开始
const pcpPumpPlan=(S,o)=>{o=o||{};if(!S||!S.adv)return {act:'wait',why:'还没读到冒险进度'};const A=S.adv;
  const c=pcpPumpCaught(S,o.dexCaught);if(c>(+o.base||0))return {act:'done',why:'🎉 抓到超大南瓜精了，已经停下'};
  if(A.event)return {act:'blocked',why:'正在活动里，游戏不让重新开始'};if(A.zone)return {act:'blocked',why:'正在传说区域里，游戏不让重新开始'};
  if(A.tower)return {act:'blocked',why:'正在对战塔里，游戏不让重新开始'};if(A.league)return {act:'blocked',why:'正在精英联盟里，游戏不让重新开始'};
  if((+A.unlocked||0)<PCP_PUMP.ci)return {act:'locked',why:'还没解锁卡洛斯第9章「超能徽章」'};
  if(!o.night)return {act:'wait',why:'南瓜精只在晚上 20 点到早上 8 点出，先不动'};
  const rb=o.rst||null,inWild=!!(A.battle&&A.battle.kind==='wild')||!!(rb&&rb.battleKind==='wild'),inShiny=!!o.shinyNow||!!(rb&&rb.battleShiny)||!!PCP.wildShinyEnemy(A);
  // 切章/重开会把正在打的野生战退回（游戏 l()），正在打异色时绝不切也不重开；切章前也等这一场野生战打完
  if(+A.chapter!==PCP_PUMP.ci){if(inWild)return {act:'wait',why:'等这一场野生战打完再切到卡洛斯第9章'};return {act:'go',why:'切到卡洛斯第9章「超能徽章」'}}
  const nodes=A.nodes||[];const idx=[];for(let i=0;i<nodes.length;i++){const n=nodes[i];if(n&&n.type==='wild'&&n.name===PCP_PUMP.nm)idx.push(i)}
  if(!idx.length)return {act:'wait',why:'这一轮地图里没看到16号道路野生格'};
  const node=Number.isInteger(o.node)?o.node:(+A.node||0),stopAt=idx[idx.length-1],first=idx[0];
  if(node>stopAt){if(inShiny)return {act:'wait',stopAt,first,idx,why:'正在打异色，打完再重新开始'};return {act:'reset',stopAt,first,idx,why:'16号道路打完了，重新开始'}}
  return {act:'run',stopAt,first,idx,why:node<first?'往16号道路走':'16号道路刷南瓜精（还剩 '+idx.filter(i=>i>=node).length+' 格野生）'}};
// 自动重置实时节点解析与预备切页纯函数（对应游戏 app.js Ee() 的 #side-chapter 与 u() 的 #tl-count）
// Ee() 在 #screen-map 打开期间每步都会同步更新 #side-chapter，格式：FR "Étape 6 / 16 · 31 %"，ZH "第6步 / 共16步 · 31 %"，EN "Step 6 / 16 · 31 %"
const pcpParseSideStep=(text,expectedTotal)=>{if(!text||!(expectedTotal>0))return null;const s=String(text);if(!/%/.test(s))return null;
  const m=/(\d+)\D*\/\D*(\d+)/.exec(s);if(!m)return null;const at=+m[1],tot=+m[2];if(tot!==expectedTotal||at<1||at>tot)return null;
  const pm=/(\d+)\s*%/.exec(s);const pct=pm?+pm[1]:-1;return (at===tot&&pct===100)?tot:(at-1)};
// u() 在 #screen-adventure 更新 #tl-count，普通章节格式 "6/16" 且无 title（对战塔有 title）
const pcpParseTlCount=(text,title,expectedTotal)=>{if(!text||title||!(expectedTotal>0))return null;const m=/^(\d+)\/(\d+)$/.exec(String(text).trim());
  if(!m)return null;const at=+m[1],tot=+m[2];if(tot!==expectedTotal||at<1||at>tot)return null;return at-1};
// 计算自上次存档落盘以来，当前轮次里尚未写盘的野生遭遇格数（供 wildLockHandoff 防止跨 3 秒存档节流超打）
const pcpUnflushedWilds=(nodes,saveNode,saveInBattle,curNode)=>{if(!Array.isArray(nodes)||!Number.isInteger(curNode)||!Number.isInteger(saveNode)||curNode<=saveNode)return 0;
  let c=0;const start=Math.max(0,saveNode+(saveInBattle?1:0));const end=Math.min(nodes.length,curNode);
  for(let i=start;i<end;i++){const n=nodes[i];if(n&&n.type==='wild'&&!n.roamer)c++}return c};
// 判定是否应在目标段最后一格野生（node === stopAt）遇到非异色怪时提前打开「进度」预备重置
const pcpShouldPreArm=(o)=>{if(!o||!o.enabled||o.blocked||o.handoffYield||o.alreadyArmed||o.skipNode)return false;
  if(!Number.isInteger(o.stopAt)||o.stopAt<0||o.curNode!==o.stopAt)return false;
  if(o.nodeType!=='wild'||!o.hasEnemy||o.isShiny||!o.hasSideChapter)return false;return true};
//@@PCP-AR-HELPERS-END
// 0.2.9.3 省电：游戏页切到后台（看不见）时，所有定时任务都先跳过，回到前台再接着跑
const PERF={until:0,lastModule:'',lastMs:0,log:[],lastLog:0};
// 0.4.17：所有会替主人点游戏的自动操作（野生异色锁定切章、重置/自动重置）共用一把锁，同一时间只许一个在点
const AUTO={who:'',until:0,serial:0};
// The lease is unique even when the same action starts again. Never release
// the new operation in the finally block of an expired one.
const control20=(()=>{
  let active=null,latest=0,epoch=0,trainer='',lastStop='';
  const waiting=new Set();
  function interrupt(reason){
    ++epoch;lastStop=reason;
    if(active){
      note('cancel',active.who,active.serial,reason);
      active=null;AUTO.who='';AUTO.until=0;
    }
    // Resolve waiters even when the UI scheduler has already been suspended.
    for(const cancel of [...waiting])cancel();
  }
  function bind(owner){
    const changed=!!trainer&&trainer!==owner;
    if(changed){interrupt('训练家已切换');events.length=0}
    trainer=owner||'';
    return changed;
  }
  function wait(ms){
    const started=epoch;
    return new Promise(resolve=>{
      const finish=()=>{
        if(!waiting.delete(finish))return;
        window.clearTimeout(timer);resolve(started===epoch);
      };
      const timer=window.setTimeout(finish,ms);
      waiting.add(finish);
    });
  }
  // An async computation's deadline must survive cancellation of display timers.
  function deadline(ms,fn){
    const finish=()=>{
      if(!waiting.delete(finish))return;
      window.clearTimeout(timer);fn();
    };
    const timer=window.setTimeout(finish,ms);waiting.add(finish);
    return ()=>{waiting.delete(finish);window.clearTimeout(timer)};
  }
  const events=[];
  function note(kind,who,serial,reason){
    if(events.length>=64)events.shift();
    events.push({at:Date.now(),kind,who,serial,reason});
  }
  function take(who,ms){
    if(globalThis.__pcpCasinoHold164?.(who)||conflict103()||globalThis.navigator?.onLine===false||!tabOwner.tick())return false;
    const now=Date.now();
    if(active&&now>=active.start&&now<active.until)return false;
    if(active)note('expired',active.who,active.serial,'操作超时');
    const lease={who,start:now,until:now+ms,serial:++latest};
    active=lease;AUTO.who=who;AUTO.until=lease.until;AUTO.serial=latest;
    note('acquire',who,latest,'开始');
    return lease;
  }
  function free(who,lease){
    if(!active||active.who!==who||lease!==active)return false;
    note('release',who,active.serial,'释放');
    active=null;AUTO.who='';AUTO.until=0;tabOwner.tick();return true;
  }
  function valid(lease){
    return !!lease&&active===lease&&Date.now()>=lease.start&&Date.now()<lease.until&&
      globalThis.navigator?.onLine!==false&&!conflict103()&&tabOwner.tick();
  }
  return {take,free,valid,note,interrupt,bind,wait,deadline,state:()=>({epoch,lastStop,waiting:waiting.size}),history:()=>events.map(e=>({...e}))};
})();
function autoTake(who,ms){return control20.take(who,ms)}
function autoFree(who,lease){return control20.free(who,lease)}
let tickClockAFK=()=>{};
window.__pcpDiagnostics20=()=>({events:control20.history().slice(-12).reverse(),applied:saveApplied,requested:saveSequence,
  session:control20.state(),busy:saveBusy,fallback:saveFallback,recoveries:saveRecoveries20,readError:saveError20,queued:!!savePending,task:window.__pcpIdle105?.(),mode:economy110?'economy':pureAFK?'watch':'normal'});
let pureAFK=false, panelActive=false, paused=false;
try{paused=localStorage.getItem('pcpPaused')==='1'}catch(_){}
// Lock-only watch can use a partial save. Active reset and rotation require
// the full snapshot and their normal safety checks, even with economy enabled.
let economy110=false;
try{
  const mode=sessionStorage.getItem('pcp.afk');
  pureAFK=mode==='1';economy110=mode==='active';
}catch(_){}
const saving110=()=>pureAFK||economy110;
window.__pcpEconomy110=()=>economy110;
function economyWork110(){
  return !!(window.__pcpAutoResetState?.()?.on||window.__pcpStoneTravel105?.()||
    window.__pcpFlow108?.waiting?.()||window.__pcpScheduled110?.());
}
window.__pcpPaused=()=>paused;
window.__pcpAFK=()=>pureAFK;
function morningWindow(now){
  const minutes=(Math.floor(now/60000)+480)%1440;
  return minutes>=510&&minutes<540;
}
try{
  if(Number(sessionStorage.getItem('pcp.continueUntil'))>Date.now())
    (globalThis.browser||globalThis.chrome).runtime.sendMessage({pcp:'game-news',afterReload:true})?.catch?.(()=>{});
}catch(_){}
function checkGameUpdate(now){
  if(paused||dead()||document.hidden||!tabOwner.tick()||AUTO.who&&AUTO.until>now)return;
  const visible=el=>el&&!el.disabled&&el.getClientRects().length&&getComputedStyle(el).visibility!=='hidden';
  const text=el=>(el?.textContent||'').trim();
  try{
    const pending=Number(sessionStorage.getItem('pcp.reloadAt'));
    const continuing=Number(sessionStorage.getItem('pcp.continueUntil'))>now;
    if(!continuing&&!document.querySelector('#modal-root .up-modal'))return;
    const modals=[...document.querySelectorAll('#modal-root .modal')].filter(visible);
    const update=document.querySelector('#modal-root .dexcard-modal.up-modal');
    if(visible(update)){
      if(globalThis.navigator?.onLine===false||typeof wildFastTimer!=='undefined'&&wildFastTimer)return;
      if(modals.length>1||pending>0&&now>=pending&&now-pending<1800000)return;
      const buttons=update.querySelectorAll('.modal-actions button.btn.primary'),button=buttons[0];
      if(buttons.length!==1||!visible(button)||!update.querySelector('.cl-note'))return;
      if(!['有新版本！','Mise à jour disponible !','Update available!'].includes(text(update.querySelector('h2'))))return;
      if(!['重新加载','Recharger','Reload'].includes(text(button)))return;
      if(saving110()&&typeof nightStats!=='undefined'&&nightStats){nightStats.updates=(nightStats.updates||0)+1;sampleNight(now,false,true)}
      sessionStorage.setItem('pcp.reloadAt',String(now));
      sessionStorage.setItem('pcp.continueUntil',String(now+300000));
      button.click();
      return;
    }
    if(!(Number(sessionStorage.getItem('pcp.continueUntil'))>now)||modals.length||
       document.querySelector('#modal-root > :not([hidden])'))return;
    const go=document.querySelector('body.titled .title-fx .ti-menu button.ti-go.primary');
    if(!visible(go)||!['继续','继续游戏','恢复游戏','Continuer','Continue','Resume'].includes(text(go))||!rawSave())return;
    sessionStorage.removeItem('pcp.continueUntil');
    if(saving110()&&typeof nightStats!=='undefined'&&nightStats){nightStats.resumes=(nightStats.resumes||0)+1;sampleNight(now,false,true)}
    go.click();
  }catch(_){}
}
const timers=new Map(), observers=new Set(), frames=new Set();let timerSeq=0, schedulerId=0;
let schedulerRetry210=0;
function stopScheduler(){
  if(schedulerRetry210){window.clearTimeout(schedulerRetry210);schedulerRetry210=0}
  if(schedulerId){window.clearInterval(schedulerId);schedulerId=0}}
const runnable=job=>job.repeat&&(panelActive||job.hud);
function hasRunnable210(){
  for(const job of timers.values())if(runnable(job))return true;
  return false;
}
function startScheduler(){if(schedulerId||paused||pureAFK||!hasRunnable210())return;schedulerId=window.setInterval(runScheduler,1000)}
function runScheduler(){if(dead()){stopScheduler();return}if(paused||document.hidden||pureAFK||Date.now()<PERF.until)return;const now=Date.now();const frameStart=performance.now();
  const due=[];
  for(const job of timers.values())if(runnable(job)&&now>=job.next)due.push(job);
  if(!due.length)return;
  for(const job of due.sort((a,b)=>a.next-b.next)){
    // Earlier callbacks can pause, hide the panel or unregister a later job.
    if(paused||pureAFK||document.hidden||dead())break;
    if(!runnable(job)||timers.get(job.key)!==job||job.next>now)continue;
    // Keep overdue timers pending. Never pile several costly jobs into one frame.
    if(Date.now()<PERF.until)break;
    if(performance.now()-frameStart>8){if(!schedulerRetry210)schedulerRetry210=window.setTimeout(()=>{schedulerRetry210=0;runScheduler()},32);break}
    job.next=now+job.period;const start=performance.now();try{job.fn(...job.args)}catch(e){console.warn('[PC planner timer]',e)}finally{const ms=performance.now()-start;PERF.lastModule=(job.fn.name||'interval').slice(0,60);PERF.lastMs=ms;if(ms>100)perfTrip('planner-task',ms)}}}
function setPaused(value){
  paused=!!value;if(paused&&typeof invalidateSave==='function')invalidateSave();try{localStorage.setItem('pcpPaused',paused?'1':'0');(globalThis.browser||globalThis.chrome).storage.local.set({pcpPaused:paused})}catch(_){}
  if(paused){stopScheduler();for(const [key,t] of timers)if(!t.repeat&&t.id){window.clearTimeout(t.id);timers.delete(key)}try{window.__pcpStopFarm&&window.__pcpStopFarm()}catch(_){}obsEach('suspend');for(const id of frames)window.cancelAnimationFrame(id);frames.clear();try{window.__pcpCloseForPause&&window.__pcpCloseForPause()}catch(_){}}
  else {for(const t of timers.values())if(t.repeat)t.next=Date.now()+t.period;startScheduler();obsEach('resume');PERF.until=0;try{window.__pcpBarRefresh&&window.__pcpBarRefresh()}catch(_){}try{if(typeof offerSave==='function')offerSave('resume',true)}catch(_){}}
  document.documentElement.classList.toggle("pcp-night",saving110()&&!paused);
  window.dispatchEvent(new CustomEvent('pcp-pause',{detail:paused}));
}
window.__pcpSetPaused=setPaused;
function setPanelActive(value){
  panelActive=!!value;
  if(!panelActive||paused)obsEach('suspend');
  else {
    if(typeof offerSave==='function'&&!offerSave('panel',false)&&saveApplied===saveSequence)publishSnapshot(true);
    for(const job of timers.values())if(job.repeat&&!job.hud)job.next=Date.now()+job.period;
    obsEach('resume');
  }
  if(paused||![...timers.values()].some(runnable))stopScheduler();else startScheduler();
  window.dispatchEvent(new CustomEvent('pcp-panel-change',{detail:panelActive}));
}
function perfTrip(reason,ms){const now=Date.now();PERF.until=Math.max(PERF.until,now+4000);if(now-PERF.lastLog<3000)return;PERF.lastLog=now;PERF.log.push({at:now,reason,ms:Math.round(ms),module:PERF.lastModule,moduleMs:Math.round(PERF.lastMs),fps:ms>0?Math.round(1000/ms):null});if(PERF.log.length>40)PERF.log.shift();try{localStorage.setItem('pcpPerfLog',JSON.stringify(PERF.log));(globalThis.browser||globalThis.chrome).storage.local.set({pcpPerfLog:PERF.log.slice(-20)})}catch(_){}}
window.__pcpPerf=PERF;window.__pcpPerfTrip=perfTrip;
// Timers and observers are owned so pausing cancels them.
const schedule=(hud,f,t,...a)=>{const key=++timerSeq,period=Math.max(1,+t||1);timers.set(key,{key,hud,repeat:true,fn:f,args:a,period,next:Date.now()+period});startScheduler();return key};
const setInterval=(...args)=>schedule(false,...args);
const hudInterval=(...args)=>schedule(true,...args);
const clearInterval=key=>{timers.delete(key);if(!hasRunnable210())stopScheduler()};
const setTimeout=(f,t,...a)=>{if(paused)return 0;const key=++timerSeq;const job={repeat:false,id:window.setTimeout(()=>{timers.delete(key);if(!dead()&&!paused)f(...a)},t)};timers.set(key,job);return key};
const clearTimeout=key=>{const job=timers.get(key);if(job){window.clearTimeout(job.id);timers.delete(key)}};
const requestAnimationFrame=f=>{if(paused)return 0;let id=window.requestAnimationFrame(x=>{frames.delete(id);if(!dead()&&!paused)f(x)});frames.add(id);return id};
const cancelAnimationFrame=id=>{frames.delete(id);window.cancelAnimationFrame(id)};
/* 0.4.23：安卓/电脑火狐的扩展脚本里，继承 window.MutationObserver 得到的对象没有 suspend/resume（Xray 包装把子类方法丢了），关面板第一步就报错，红黄绿和「— 缩小」全失灵。改成包一层真的观察器。 */
const MutationObserver=class{constructor(cb){this.spec=[];this.mo=new window.MutationObserver((r,o)=>{if(dead()){try{this.mo.disconnect()}catch(_){}return}if(!paused&&panelActive&&!pureAFK)cb(r,this)});observers.add(this)}observe(node,opts){this.spec.push([node,opts]);if(!paused&&panelActive)try{this.mo.observe(node,opts)}catch(_){}}disconnect(){try{this.mo.disconnect()}catch(_){}this.spec=[];observers.delete(this)}takeRecords(){try{return this.mo.takeRecords()}catch(_){return []}}suspend(){try{this.mo.disconnect()}catch(_){}}resume(){for(const [node,opts] of this.spec)try{this.mo.observe(node,opts)}catch(_){}}};
class NativeObserver {
  constructor(callback){
    this.spec=[];
    this.mo=new window.MutationObserver(records=>{
      if(dead()){this.disconnect();return}
      if(!paused&&!pureAFK)callback(records,this);
    });
  }
  observe(node,options){
    observers.add(this);
    this.spec.push([node,options]);
    if(!paused&&!pureAFK)this.mo.observe(node,options);
  }
  disconnect(){this.mo.disconnect();this.spec=[];observers.delete(this)}
  suspend(){if(paused||pureAFK)this.mo.disconnect()}
  resume(){if(!paused&&!pureAFK)for(const [node,options] of this.spec)this.mo.observe(node,options)}
  get active(){return !paused&&this.spec.length>0}
}
const obsEach=m=>{for(const o of [...observers])if(m!=='resume'||panelActive||o instanceof NativeObserver)try{typeof o[m]==='function'&&o[m]()}catch(_){}};
const onWin=(t,f,o)=>window.addEventListener(t,e=>{if(!dead())f(e)},o);
// One visible tab drives the game. Never queue a background page indefinitely.
function actionOwner(env){
  const key='pcp.actions.1';
  let held=false,pending=false,release=null,away=false,next=0,failed=false;
  const eligible=()=>!away&&!env.hidden()&&!env.paused()&&!env.dead();
  function drop(){
    if(!held)return;
    held=false;release?.();release=null;
    try{if(read()?.id===env.id)env.store().removeItem(key)}catch(_){}
    env.notify(false);
  }
  // Firefox can reject the extension callback promise after invoking it.
  // Also require the origin's shared lease. Re-read before actions, but
  // parse only changed records and renew via the existing scheduler.
  let cached,decoded;
  function read(){
    const raw=env.store().getItem(key);
    if(raw!==cached){decoded=JSON.parse(raw||'null');cached=raw}
    return decoded;
  }
  function foreign(last,now){
    return !!last&&last.id!==env.id&&Number.isFinite(last.end)&&last.end>now&&last.end<=now+15000;
  }
  function claim(now){
    try{
      const last=read();
      if(foreign(last,now))return false;
      if(!last||last.id!==env.id||!Number.isFinite(last.end)||last.end>now+15000||last.end-now<6500){
        env.store().setItem(key,JSON.stringify({id:env.id,end:now+12500}));
        if(read()?.id!==env.id)return false;
      }
      failed=false;return true;
    }catch(_){failed=true;return false}
  }
  function tick(){
    if(!eligible()){if(!env.busy()||env.dead())drop();return false}
    const now=env.now();
    if(env.locks){
      if(held){if(!claim(now))drop();return held}
      if(pending||now<next)return false;
      pending=true;next=now+1500;
      env.locks.request(key,{ifAvailable:true},lock=>{
        if(!lock||!eligible()||!claim(env.now()))return;
        return new Promise(done=>{release=done;held=true;env.notify(true)});
      }).catch(()=>{failed=true}).finally(()=>{pending=false;if(held)next=0});
      return held;
    }
    if(!claim(now)){drop();return false}
    if(!held){held=true;env.notify(true)}
    return true;
  }
  return {tick,leave(){away=true;drop()},enter(){away=false;next=0;tick()},get blocked(){return !held&&eligible()},get failed(){return failed},
    reason(){
      // A rejected request and a live peer can coexist. Use current
      // evidence, never a sticky error from an earlier attempt.
      try{if(foreign(read(),env.now()))return '其他标签页正在控制游戏'}catch(_){}
      return failed?'本机控制权未确认，已暂停操作':'正在确认标签页控制权，请稍后重试';
    }};
}
const tabOwner=actionOwner({id:INST,locks:navigator.locks,store:()=>localStorage,now:()=>Date.now(),
  dead,paused:()=>paused,hidden:()=>document.hidden,busy:()=>AUTO.who&&AUTO.until>Date.now(),
  notify:()=>window.dispatchEvent(new Event('pcp-owner'))});
function refreshOwner(){tabOwner.tick();window.dispatchEvent(new Event('pcp-owner'))}
window.addEventListener('pagehide',tabOwner.leave);
window.addEventListener('pageshow',tabOwner.enter);
document.addEventListener('visibilitychange',refreshOwner);
window.addEventListener('storage',e=>{
  if(e.key==='pcp.actions.1'&&!dead()&&!document.hidden)refreshOwner();
});
window.addEventListener('pcp-pause',refreshOwner);
window.addEventListener('pcp-owner',()=>{
  document.documentElement.toggleAttribute('data-pcp-waiting',tabOwner.blocked);
});
refreshOwner();
// 0.2.9.6 省电：扩展存储里的快照和提醒设置只在开始时取一次，之后只靠「变了」的通知更新内存里的这一份，各个小模块共用，不再各自每 20 秒去取一大包
const MEM={},MEMSUB=[];const MEMP=new Promise(r=>{try{const B=globalThis.browser||globalThis.chrome;const p=globalThis.browser?B.storage.local.get(['pcpSnap','pcpRem']):B.storage.local.get(['pcpSnap','pcpRem'],o=>r(o||{}));if(p&&p.then)p.then(o=>r(o||{}),()=>r({}))}catch(e){r({})}}).then(o=>{if(!('pcpSnap' in MEM))MEM.pcpSnap=o.pcpSnap||null;if(!('pcpRem' in MEM))MEM.pcpRem=o.pcpRem||null;return MEM});
/* 0.4.21：全页只挂 1 个 storage.onChanged 监听，按顺序分发给各个小模块（以前 8 个模块各挂各的，每次存储变化 8 次跨进程回调） */
const ONCH=[];window.__pcpTickStats=window.__pcpTickStats||{farmFull:0,farmLite:0,farmSkip:0,hudRun:0,hudSkip:0,remRun:0,remSkip:0,onch:0};
try{(globalThis.browser||globalThis.chrome).storage.onChanged.addListener((c,a)=>{if(dead())return;window.__pcpTickStats.onch++;for(const f of ONCH)try{f(c,a)}catch(_){}})}catch(_){}
window.__pcpOnCh=f=>{ONCH.push(f)};
try{window.__pcpOnCh((c,a)=>{if(a!=='local'||dead())return;let hit=false;for(const k of ['pcpSnap','pcpRem'])if(c[k]){MEM[k]=c[k].newValue||null;hit=true}if(hit&&!paused&&!pureAFK)for(const f of MEMSUB)try{f(c)}catch(e){}})}catch(e){}
// 游戏存档原文没变就直接用上次解析好的那份；只有原文真的变了才重新解析一次（全页只此一处解析）
// Parsing and snapshot construction run in a persistent worker. A newer raw save
// replaces any pending job, so stale results cannot overwrite the latest state.
// Fetch extension scripts before creating a blob worker, since extension URLs are cross-origin here.
async function createPCPWorker(file,ready216=false){
  const B=globalThis.browser||globalThis.chrome,base=B.runtime.getURL('');
  const signal=AbortSignal.timeout(8000);
  const response=await fetch(B.runtime.getURL(file),{signal});if(!response.ok)throw new Error('Worker script unavailable: '+file);
  const source=await response.text(),parts=['self.__PCP_BASE='+JSON.stringify(base)+';\n',source];
  if(ready216)parts.push('\n;self.postMessage({pcpReady216:true});');
  const url=URL.createObjectURL(new Blob(parts,{type:'text/javascript'}));
  try{
    const worker=new Worker(url);
    if(!ready216)return worker;
    // A stop or tab change can arrive during synchronous importScripts.
    // Don't give the caller an importing worker to terminate or send a
    // snapshot to. Its original action deadline is still running.
    try{
      await new Promise((resolve,reject)=>{
        const clear=()=>{
          worker.removeEventListener('message',loaded);
          worker.removeEventListener('error',failed);
          signal.removeEventListener('abort',failed);
        };
        const loaded=e=>{if(e.data?.pcpReady216===true){clear();resolve()}};
        const failed=()=>{clear();reject(new Error('Worker initialization failed'))};
        worker.addEventListener('message',loaded);
        worker.addEventListener('error',failed);
        signal.addEventListener('abort',failed,{once:true});
        if(signal.aborted)failed();
      });
      return worker;
    }catch(e){worker.terminate();throw e}
  }finally{URL.revokeObjectURL(url)}
}
const DATA_PROMISES=new Map();
function loadDataOnce(name){
  let p=DATA_PROMISES.get(name);
  if(p)return p;
  const B=globalThis.browser||globalThis.chrome;
  p=fetch(B.runtime.getURL('data/'+name+'.json'),{signal:AbortSignal.timeout(12000)}).then(r=>{if(!r.ok)throw new Error('data '+name);return r.json()}).catch(err=>{DATA_PROMISES.delete(name);throw err});
  DATA_PROMISES.set(name,p);return p;
}
let saveWorker=null,saveBusy=false,savePending=null,saveSequence=0,saveApplied=0,saveFallback=false,saveProcessor=null,saveCurrent=null;
let ugPreference='legend',release106='';
function undergroundSnap106(s){
  if(!s||s.lockOnly)return s;
  return {...s,ugGoal:ugPreference,program8:program8(),release106};
}
// Keep the live reservation out of the persisted save snapshot. It belongs
// to the current tab and must be rebuilt after every actual team change.
let activeShift216=()=>null,stopShift216=()=>false;
function liveUgSnap216(s){
  const base=undergroundSnap106(s);
  if(!base||base.lockOnly||!activeShift216(base))return base;
  return {...base,nightTeam216:base.team};
}
let quietTeam34=false;
let saveRaw=null,saveObject=null,saveSnapshot=null,saveReason='auto',saveSig='',saveCalcSig='',saveWild=null,saveLv=null,saveLvObservation=null;
const rawSave=()=>{if(paused)return null;try{return localStorage.getItem('gachamon-save-v1')}catch(e){return null}};
let lockBase=null;
function invalidateSave(){
  lockBase=null;saveRaw=null;savePending=null;saveSequence++;saveError20='';
  failedRaw200=null;failCount200=0;
  // Pause used to clear the watchdog while leaving saveBusy set forever.
  if(saveBusy){
    clearTimeout(saveTimer97);
    const worker=saveWorker;saveWorker=saveProcessor=saveCurrent=null;saveBusy=false;
    if(worker)try{worker.terminate()}catch(_){}
  }
}
let failedRaw200=null,retryAt200=0,failCount200=0;
let saveTimer97,saveRetry20=0,saveRecoveries20=0,saveFailures20=0,saveError20='';
function failLocal20(job){
  if(saveCurrent!==job)return;
  saveProcessor=null;
  saveResult({type:'error',id:job.id,message:'备用读档失败，请检查本地存档'});
}
function saveResult(m){
  // A time tick error or late worker reply cannot clear a newer job's watchdog.
  if(m.type==='timeTickResult'){
    if(saveBusy||saveSequence!==saveApplied||m.id!==-saveApplied)return;
  }else if(!saveCurrent||m.id!==saveCurrent.id||!['result','error'].includes(m.type))return;
  if(m.type!=='timeTickResult'){
    clearTimeout(saveTimer97);
    if(m.type==='result'&&(!m.save||!m.snapshot))m={type:'error',id:m.id,message:'存档不完整'};
    if(m.type==='result'&&!saveFallback)saveFailures20=0;
    if(m.id===saveSequence)saveError20=m.type==='error'?'读档失败，等待重试':'';
  }
  if(m.type==='timeTickResult'){
    if(!paused&&!pureAFK&&!m.unchanged&&m.wild){saveWild=m.wild;window.dispatchEvent(new CustomEvent('pcp-save-ready'))}
    return;
  }
  if(m.type==='result'&&m.id===saveSequence&&!paused){
    failedRaw200=null;failCount200=0;
    if(m.delta){
      if(m.delta.ref!==saveApplied||!saveSnapshot?.mons||saveSnapshot.lockOnly){
        saveBusy=false;saveCurrent=null;saveRaw=null;offerSave('resync',true);return;
      }
      // Firefox worker replies can be Xray wrappers. Build local objects before
      // patching. A write into the reply would throw after clearing the watchdog.
      const mons=[...saveSnapshot.mons];
      for(const [index,member] of m.delta.changes)mons[index]=member;
      m={...m,snapshot:{...m.snapshot,mons}};
      if(nightStats)nightStats.delta=(nightStats.delta||0)+1;
    }
    if(m.lockRef){
      if(m.lockRef!==lockBase?.id){
        saveBusy=false;saveCurrent=lockBase=null;saveRaw=null;
        offerSave('resync',true);return;
      }
      m={...m,snapshot:{...m.snapshot,...lockBase.fields}};
      if(nightStats){nightStats.reused++;if(m.identical)nightStats.identical=(nightStats.identical||0)+1}
    }else if(m.snapshot?.lockOnly){
      const {mons,dexCaught,dexLost,dexHere}=m.snapshot;
      lockBase={id:m.id,fields:{mons,dexCaught,dexLost,dexHere}};
    }else lockBase=null;
    if(nightStats&&m.snapshot?.lockOnly)nightStats.saves++;
    if(nightStats&&m.quiet110)nightStats.quietSaves=(nightStats.quietSaves||0)+1;
  }
  saveBusy=false;saveCurrent=null;if(m.type==='result'&&m.id===saveSequence&&!paused){saveApplied=m.id;saveObject=m.save;saveSnapshot=m.snapshot;if(saveSnapshot)saveSnapshot=undergroundSnap106(saveSnapshot);saveReason=m.why;saveSig=m.signature;saveCalcSig=m.calcSignature||'';saveWild=m.wild;saveLv=m.lv;quietTeam34=!!m.quiet110;saveLvObservation=m.observation;if(m.pace)try{(globalThis.browser||globalThis.chrome).storage.local.set({pcpLvPace:m.pace})}catch(_){}window.dispatchEvent(new CustomEvent(pureAFK?'pcp-lock-ready':'pcp-save-ready'));}
  if(m.type==='error'&&m.id===saveSequence){
    if(failedRaw200!==saveRaw)failCount200=0;
    failedRaw200=saveRaw;saveRaw=null;
    retryAt200=Date.now()+Math.min(30000,1000*2**Math.min(failCount200++,5));
    if(failCount200===1)console.warn('[PC planner save] 读档未完成，等待重试');
  }
  if(savePending){const next=savePending;savePending=null;sendSave(next)}}
function useSaveFallback(){
  if(saveFallback)return;
  clearTimeout(saveTimer97);
  saveFallback=true;saveRecoveries20++;
  // Retry off-thread only on demand. Stale workers must never own a later job.
  saveRetry20=Date.now()+Math.min(300000,60000*2**Math.min(saveFailures20++,3));
  const old=saveWorker;saveWorker=null;
  if(old)try{old.terminate()}catch(_){}
  const job=savePending||saveCurrent;
  savePending=null;saveBusy=false;saveCurrent=null;
  if(job&&!paused&&job.id===saveSequence)sendSave({...job,patch123:false,lockAck:undefined});
  else if(job)saveRaw=null;
}
function sendSave(job){
  if(saveFallback&&Date.now()>=saveRetry20){
    saveFallback=false;saveProcessor=null;
    job={...job,patch123:false,lockAck:undefined};
  }
  saveBusy=true;saveCurrent=job;
  clearTimeout(saveTimer97);
  if(saveFallback){
    saveTimer97=setTimeout(()=>failLocal20(job),2600);
    try{
      if(!saveProcessor){
        const scope={PCP:globalThis.PCP,PCC:globalThis.PCC};
        scope.__PCP_BASE=(globalThis.browser||globalThis.chrome).runtime.getURL('');
        const local=globalThis.__pcpCreateSaveProcessor(scope);
        scope.postMessage=m=>{if(local===saveProcessor)saveResult(m||{})};
        saveProcessor=local;
      }
      const local=saveProcessor;
      Promise.resolve().then(()=>local({data:job})).catch(()=>failLocal20(job));
    }catch(_){failLocal20(job)}
    return;
  }
  saveTimer97=setTimeout(()=>{if(saveCurrent===job&&saveBusy)useSaveFallback()},2600);
  if(saveWorker){try{saveWorker.postMessage(job)}catch(_){useSaveFallback()}return}
  const failed=()=>{if(saveCurrent===job&&!saveFallback)useSaveFallback()};
  try{
    createPCPWorker('save-worker.js').then(w=>{
      if(saveFallback||saveCurrent!==job){w.terminate();return}
      saveWorker=w;
      w.onmessage=e=>{
        if(w!==saveWorker)return;
        const active=saveCurrent;
        try{saveResult(e.data||{})}
        catch(error){
          if(active&&active===saveCurrent&&saveBusy)useSaveFallback();
          else throw error;
        }
      };
      w.onerror=w.onmessageerror=()=>{if(w===saveWorker)useSaveFallback()};
      w.postMessage(job);
    }).catch(failed);
  }catch(_){failed()}
}
function offerSave(why,force,raw=rawSave()){
  if(paused||!raw)return false;
  if(!force&&failedRaw200===raw&&why!=='手动摇老虎机'){
    const left=retryAt200-Date.now();if(left>0&&left<=30000)return false;
  }
  // A quiet snapshot lacks team estimates. Opening the full panel must
  // upgrade it even when the game has not changed a single byte.
  if(!force&&raw===saveRaw){
    if(why!=='panel'||pureAFK||!(saveBusy?(savePending||saveCurrent)?.quiet110:quietTeam34))return false;
    force=true;
  }
  const rewards174=!!document.querySelector('#screen-underground.active');
  const quiet110=economy110&&!panelActive&&!document.querySelector('#screen-team.active');
  if(force&&saveBusy&&raw===saveRaw&&why!=='resync'){
    const last=savePending||saveCurrent;
    if(last&&last.id===saveSequence&&last.raw===raw&&last.lockOnly===pureAFK&&
       last.active===(!paused&&!pureAFK)&&last.rewards174===rewards174&&last.quiet110===quiet110)return false;
  }
  saveRaw=raw;const job={type:'save',id:++saveSequence,raw,delta174:true,rewards174,device:navigator.userAgent.slice(0,60),why:why||'auto',active:!paused&&!pureAFK,lockOnly:pureAFK,quiet110,lockAck:lockBase?.id,patch123:why!=='resync'&&!saveFallback,ack123:saveApplied};
  if(saveBusy)savePending=job;else sendSave(job);return true
}
function snapshot20(full=true){
  if(paused||saveApplied!==saveSequence||!saveSnapshot||!saveObject)return null;
  if(full&&(saveSnapshot.lockOnly||!Array.isArray(saveSnapshot.mons)))return null;
  return saveSnapshot;
}
const parsedSave=()=>snapshot20(false)?saveObject:null;
// Check live zone members independently of the weekly mega schedule.
function zoneRoster218(s,id,active=false){
  const z=s?.adv?.zone, assigned=s?.eventTeams?.['zone:'+id];
  const ids=active&&s?.road?.length?s.road:assigned?.length?assigned:s?.team;
  if(!Array.isArray(ids)||!Array.isArray(saveSnapshot?.mons)&&!active)return null;
  const wanted=new Set(ids.filter(Boolean).map(String)),away=[];
  for(const slot of saveSnapshot?.under?.slots||[])for(const uid of slot?.mons||[])
    if(wanted.has(String(uid))||assigned?.some(x=>String(x)===String(uid)))away.push({id:saveSnapshot.mons?.find(x=>String(x.u)===String(uid))?.i,end:slot.end});
  return {ids:wanted,count:saveSnapshot?.lockOnly||!saveSnapshot?.mons?wanted.size:new Set(saveSnapshot.mons.filter(m=>(!m.w||m.w==='box')&&wanted.has(String(m.u))).map(m=>String(m.u))).size,away,
    foe:active&&z?.foe||(+id>=9000000?+id-9000000:+id)};
}
(function watchBoss218(){
  let box,signature='',last=null,permit='',previous;
  const label=i=>window.__pcpSP?.sp?.[i]?.n||({645:'土地云',64501:'土地云（灵兽形态）'})[i]||'#'+i;
  function clear(){box?.remove();box=null;signature=''}
  function show(r,msg,allow,shift){
    const key=[saveObject?.trainer?.id,saveObject?.trainer?.since,r.foe,r.count,msg,...r.ids].join('|');
    if(!shift&&box?.isConnected&&signature===key)return;
    clear();signature=key;
    box=document.createElement('section');box.setAttribute('role','alert');
    box.style.cssText='position:fixed;top:10%;left:50%;transform:translateX(-50%);width:min(92vw,420px);max-height:80vh;overflow:auto;box-sizing:border-box;background:#45151f;color:white;padding:16px;border:3px solid #ff785e;border-radius:16px;z-index:2147483647;font:600 15px/1.6 system-ui;box-shadow:0 8px 30px #0008';
    const title=document.createElement('strong');title.style.cssText='display:block;font-size:21px;color:#ffdd91';
    title.textContent=shift?'智能挂机 · 地下留队':'⚠ '+label(r.foe)+' · '+r.count+'/6 只';
    box.append(title,document.createTextNode(msg));
    for(const m of r.away){const row=document.createElement('div');row.textContent=label(m.id)+' · 地下 '+(m.end>Date.now()?new Date(m.end).toLocaleTimeString():'请查归队状态');box.append(row)}
    const actions=document.createElement('div');box.append(actions);
    function button(t,fn){const b=document.createElement('button');b.type='button';b.style.cssText='margin:8px 6px 0 0;min-height:40px;color:#321220;background:#ffe4ba;border-radius:8px';b.textContent=t;b.onclick=fn;actions.append(b);return b}
    if(shift){
      if(shift.manual){
        const owner=saveObject;
        const end=button('停止挂机，暂不派出',e=>{
          if(!e.isTrusted||!end.isConnected||dead()||paused||document.hidden)return;
          clear();
          if(owner===saveObject&&saveApplied===saveSequence&&saveRaw&&rawSave()===saveRaw&&
             stopShift216(shift.session))return;
          show(r,'页面或轮班已更新，请重新核对。未处理旧请求。',null,{});
        });
        end.dataset.endShift216='';
      }
    }else button('查看配队和培养',()=>{clear();window.__pcpOpenJump='bosses:target-'+r.foe;window.__pcpOpen?.(true)});
    if(allow){
      const owner=saveObject,slot=allow.dataset.ugGo,zone=allow.dataset.zone,raid=allow.dataset.mrGo;
      button('仍要出发',()=>{
        clear();
        if(dead()||paused||!allow.isConnected||allow.disabled||slot!==allow.dataset.ugGo||zone!==allow.dataset.zone||raid!==allow.dataset.mrGo||
           owner!==saveObject||saveApplied!==saveSequence||!saveRaw||rawSave()!==saveRaw){
          show(r,'页面或存档已变化，未出发。请重新核对当前队伍。');return;
        }
        permit=allow;try{allow.click()}finally{permit=''}
      });
    };
    button('知道了',clear);
    document.documentElement.append(box);
  }
  function check(){
    const s=saveObject,z=s?.adv?.zone;
    if(!z?.id||z.riddle||dead()||paused){if(last!==null)clear();previous=null;last=null;return}
    const key=JSON.stringify([s.trainer?.id,s.trainer?.since,z.id,z.foe,s.road,s.team,s.eventTeams?.['zone:'+z.id],
      !!saveSnapshot?.lockOnly,s.zoneAvailability220,saveSnapshot?.under?.slots?.map(x=>[x?.start,x?.end,x?.mons])]);
    if(last===key)return;
    last=key;
    const r=zoneRoster218(s,z.id,true);
    if(!r)return;
    const owner=JSON.stringify([s.trainer?.id,s.trainer?.since,z.id]);
    if(r.count>=6){previous={owner,ids:r.ids};clear();return}
    if(previous?.owner===owner){
      for(const slot of saveSnapshot?.under?.slots||[])for(const uid of slot?.mons||[]){
        if(!previous.ids.has(String(uid)))continue;
        const mon=saveSnapshot.mons?.find(x=>String(x.u)===String(uid));
        if(mon&&!r.away.some(x=>x.id===mon.i))r.away.push({id:mon.i,end:slot.end});
      }
    }
    show(r,'当前出战缺员，游戏仍可能自动再战。请尽快补齐或退出首领战。');
  }
  onWin('pcp-save-ready',check);onWin('pcp-lock-ready',check);
  onWin('click',e=>{
    const b=e.target.closest?.('[data-ug-go],.mp-go[data-zone],[data-mr-go]');
    if(!b||dead()||paused||b.disabled)return;
    const s=saveObject,z=s?.adv?.zone,ug=b.hasAttribute('data-ug-go');
    if(ug){
      const session=activeShift216(saveSnapshot);
      if(session){
        const fresh=saveApplied===saveSequence&&saveRaw&&rawSave()===saveRaw&&!saveSnapshot.lockOnly;
        const team=s?.eventTeams?.['under:'+b.dataset.ugGo]||[];
        const members=new Set((saveSnapshot.team||[]).map(String));
        const overlap=team.filter(u=>members.has(String(u)));
        if(!fresh||overlap.length){
          e.preventDefault();e.stopImmediatePropagation();
          const lead=overlap.some(u=>String(u)===String(saveSnapshot.team?.[0]));
          const why=fresh?'出发会带走'+(lead?'车头':'乘客')+'，请改用其他队员。':'队伍尚未同步，请稍后核对。';
          show({ids:members,away:[]},'已拦下地下派遣。'+why,null,{session,manual:fresh&&e.isTrusted});
          return;
        }
      }
    }
    if(b===permit)return;
    const id=ug?z?.id:b.dataset.zone||b.dataset.mrGo;
    if(!id||ug&&z.riddle||!s)return;
    const r=zoneRoster218(s,id,ug);if(!r)return;
    if(ug){
      const team=s.eventTeams?.['under:'+b.dataset.ugGo]||[];
      const n=new Set(team.map(String).filter(u=>r.ids.has(u))).size;
      if(!n)return;
      e.preventDefault();e.stopImmediatePropagation();
      show(r,'已拦下地下派遣。出发会带走当前首领队的 '+n+' 只，请先更换地下队员。',e.isTrusted?b:null);
    }else if(r.count<6&&(s.eventTeams?.['zone:'+id]?.length||b.hasAttribute('data-tier')||b.hasAttribute('data-mr-go')||[645,64501].includes(+id))){
      e.preventDefault();e.stopImmediatePropagation();
      show(r,'已拦下本次缺员挑战。请补齐后再打。',e.isTrusted?b:null);
    }
  },true);
})();

function fastSave(keys=['adv','mega']){if(!snapshot20(false))return null;const result={};for(const key of keys)result[key]=saveObject[key];return result}
window.__pcpFastSave=fastSave;
// P-04: 页面隐藏时不读 localStorage；原串未变绝不重传 411KB，仅在跨小时或树果到期时发轻量 timeTick
// No additional timer. Persist only the latest session totals every five
// minutes, so a reload/crash leaves a checkpoint without storing game data.
let nightStats=null;
function noteNightState(s,now,hidden,offline){
  for(const [kind,on] of [['hidden',hidden],['offline',offline]]){
    const since=kind+'At',duration=kind+'Ms';
    if(on&&!s[since]){s[since]=now;s[kind+'Count']=(s[kind+'Count']||0)+1}
    else if(!on&&s[since]){s[duration]=(s[duration]||0)+Math.max(0,now-s[since]);delete s[since]}
  }
}
function nightEvent(){
  if(saving110()&&!dead()&&nightStats)sampleNight(Date.now(),false,true);
}
document.addEventListener('visibilitychange',nightEvent);
window.addEventListener('online',nightEvent);
window.addEventListener('offline',nightEvent);

let battery123;
function sampleNight(now,finish=false,force=false){
  if(!nightStats){
    if(finish)return;
    nightStats={start:now,saves:0,reused:0,samples:0};
  }
  const s=nightStats;
  if(!finish&&!force&&now>=s.at&&now-s.at<300000)return;
  if(s.at&&now-s.at>420000){
    s.gaps=(s.gaps||0)+1;
    if(now-s.at>(s.longest||0)){s.longest=now-s.at;s.gapStart=s.at;s.gapEnd=now;s.gapCause=s.hiddenAt&&s.offlineAt?"后台且离线":s.offlineAt?"浏览器报告离线":s.hiddenAt?"页面在后台":"未收到页面或网络事件"}
  }
  noteNightState(s,now,!finish&&document.hidden,!finish&&navigator.onLine===false);
  s.finished=finish;
  s.lock=!!window.__pcpWildLockOn?.();
  s.at=now;s.samples++;
  if(economy110)s.activeMode=true;
  if(battery123===undefined){
    battery123=null;
    try{navigator.getBattery?.().then(b=>{battery123=b}).catch(()=>{})}catch(_){}
  }
  if(battery123&&Number.isFinite(battery123.level)){
    s.charge=Math.round(100*battery123.level);
    s.initialCharge??=s.charge;
    if(battery123.charging)s.plugged=true;
  }
  const bytes=performance.memory?.usedJSHeapSize;
  if(bytes>0){s.mb=Math.round(bytes/1048576);s.first??=s.mb;s.peak=Math.max(s.peak||0,s.mb)}
  if((!tabOwner.blocked&&!document.hidden)||finish)try{(globalThis.browser||globalThis.chrome).storage.local.set({pcpNight:{...s}})}catch(_){}
  try{
    if(finish)sessionStorage.removeItem('pcp.night');
    else sessionStorage.setItem('pcp.night',JSON.stringify(s));
  }catch(_){}
  if(finish)nightStats=null;
}
if(saving110()){
  try{
    const prev=JSON.parse(sessionStorage.getItem('pcp.night'));
    if(prev?.start>0&&prev.at>=prev.start&&Date.now()>=prev.at&&Date.now()-prev.at<86400000){
      nightStats={...prev,reloads:(prev.reloads||0)+1};
    }
  }catch(_){}
  sampleNight(Date.now(),false,true);
}
window.addEventListener('pagehide',()=>{if(saving110()&&nightStats)sampleNight(Date.now(),false,true)});
let saveHour=-1,saveBuffUntil=Infinity,afkCheck=0,wildFastTimer=0;
// Reading the save is deferred during the final approach of a shiny hunt.
let backupDue=Date.now()+5000;
function backupTick(now,manual=false){
  if(!manual&&(now<backupDue&&backupDue-now<=900000||wildFastTimer))return;
  if(dead()||paused||document.hidden||conflict103()||(manual&&!tabOwner.tick())||document.body.classList.contains('titled'))return;
  backupDue=now+60000;
  const raw=rawSave();if(!raw)return;
  try{
    const B=globalThis.browser||globalThis.chrome;
    const done=r=>{
      if(manual)backupNotice(r);
      if(r?.ok)backupDue=Date.now()+900000;
      if(!saving110()||!nightStats)return;
      if(r?.ok){
        nightStats.lastBackupCheck=Date.now();
        if(r.changed)nightStats.copies=(nightStats.copies||0)+1;
      }else nightStats.backupErrors=(nightStats.backupErrors||0)+1;
    };
    if(globalThis.browser)B.runtime.sendMessage({pcp:'backupSave',raw,manual}).then(done,()=>done(null));
    else B.runtime.sendMessage({pcp:'backupSave',raw,manual},r=>done(B.runtime.lastError?null:r));
  }catch(_){}
}
// Native save button: keep the game's own click/confirmation/cooldown intact.
let manualBackupAt=0,manualBackupMarker=null,backupToast=null,backupToastTimer=0;
function backupNotice(result){
  if(dead())return;
  const msg=!result?.ok?'云备份未完成，请稍后重试':({confirmed:'Google Drive 存档已校验',pending:'Google Drive 正在同步',error:'Google Drive 未确认，下次重试',disabled:'本机存档已检查 · 云备份未绑定（规划 → 存档备份）'}[result.cloud]||'本机存档已检查');
  if(!backupToast){backupToast=document.createElement('div');backupToast.setAttribute('role','status');backupToast.style.cssText='position:fixed;right:8px;top:56px;z-index:2147483647;max-width:calc(100vw - 24px);padding:7px 10px;background:#193044;color:#fff;border-radius:8px;font-size:12px;pointer-events:none';document.body.append(backupToast)}
  backupToast.textContent=msg;clearTimeout(backupToastTimer);backupToastTimer=setTimeout(()=>{backupToast?.remove();backupToast=null},5000);
}
function manualBackupMarkerNow(){try{return localStorage.getItem('pokecatch-manual-save')}catch(_){return null}}
document.addEventListener('click',e=>{
  if(!e.isTrusted||dead()||paused||document.hidden||conflict103())return;
  if(e.target.closest?.('#save-btn')){
    manualBackupAt=Date.now()+120000;manualBackupMarker=manualBackupMarkerNow();
    // No extra polling: explicit user click bypasses only the backup timer.
    setTimeout(()=>backupTick(Date.now(),true),250);
  }else if(manualBackupAt>Date.now()&&e.target.closest?.('#modal-root')){
    // The game's confirmation handler records its own save marker. Read after
    // its handler, without intercepting the confirmation or modifying the game.
    setTimeout(()=>{if(dead()||manualBackupAt<=Date.now())return;const marker=manualBackupMarkerNow();if(marker&&marker!==manualBackupMarker){manualBackupMarker=marker;manualBackupAt=0;backupTick(Date.now(),true)}},600);
  }
},true);
// Idle watch needs only the update/clock pulse. Lock acquisition wakes the fast path.
// One native wake-up for the three automation deadlines. A callback may
// cancel/replace another one, change accounts or take the action lease.
function makeClock212(host,now,version){
  const jobs=new Map();
  let timer=null,armed=Infinity,running=false;
  function arm(){
    if(running)return;
    let at=Infinity;
    for(const j of jobs.values())at=Math.min(at,j.next);
    if(at===armed)return;
    if(timer!==null)host.clearTimeout(timer);
    armed=at;timer=at===Infinity?null:host.setTimeout(wake,Math.max(0,at-now()));
  }
  function wake(){
    armed=Infinity;timer=null;running=true;
    try{
      const stamp=version(),time=now();
      for(const key of ['lock','reset','watch']){
        const j=jobs.get(key);
        if(!j||j.next>time)continue;
        // The watch still observes saves and backups. Its action phase
        // independently checks snapshot and ownership before dispatch.
        if(key!=='watch'&&stamp!==version()){j.next=time+Math.min(50,j.ms);continue}
        j.next=time+j.ms;
        try{j.run()}catch(err){console.warn('planner clock',key,err)}
      }
    }finally{running=false;arm()}
  }
  return {
    start(key,ms,run){const handle={key,ms,run,next:now()+ms};jobs.set(key,handle);arm();return handle},
    stop(handle){if(handle&&jobs.get(handle.key)===handle){jobs.delete(handle.key);arm()}}
  };
}
const automation212=makeClock212(window,()=>performance.now(),()=>saveSequence+'|'+AUTO.serial);
let watchTimer=0,watchPeriod=0;
function syncWatch(){
  if(dead())tabOwner.leave();
  const period=dead()||paused||document.hidden?0:pureAFK&&!window.__pcpWildLockOn?.()?5000:1000;
  if(period===watchPeriod)return;
  automation212.stop(watchTimer);
  watchPeriod=period;watchTimer=period?automation212.start('watch',period,watchTick):0;
}
// Only change presentation. Never skip the encounter clock, queue, or team checks.
const smooth74=(()=>{
  let mode='auto',until=0,timeout=0,po=null,prev=0;
  const history=[],root=document.documentElement;
  try{const saved=localStorage.getItem('pcp-render74');if(['lite','full','safe'].includes(saved))mode=saved}catch{}
  const style=document.createElement('style');
  style.id='pcp-render74';document.getElementById(style.id)?.remove();
  style.textContent=`
    html[data-pcp-lite] :is(#screen-trade,#screen-team,#screen-pension,#evt-pick,#screen-raid,#screen-adventure) :is(.sprbox img,.tglow,.shiny-ico,.shiny-glint,.pc-cell img,.art,.sprite){
      animation:none!important;transition:none!important;filter:none!important;box-shadow:none!important}
    html[data-pcp-lite] :is(#pc-grid,#evt-pc) .pc-cell{content-visibility:auto;contain-intrinsic-block-size:auto 96px}
    html[data-pcp-lite] [data-pcp=minbar]{backdrop-filter:none!important;box-shadow:none!important}
    html[data-pcp-lite] [data-pcp=clock]::before{content:"⚡ ";color:#72edca}
  `;
  (document.head||root).append(style);
  function apply(){
    window.clearTimeout(timeout);
    if(dead())return;
    root.toggleAttribute('data-pcp-safe',mode==='safe'&&!paused);
    const active=mode==='safe'||mode==='lite'||mode==='auto'&&until>Date.now();
    root.toggleAttribute('data-pcp-lite',active&&!paused);
    if(active&&mode==='auto')timeout=window.setTimeout(apply,Math.max(100,until-Date.now()+50));
  }
  function record(ms){
    if(dead()||document.hidden||paused||pureAFK||ms<100)return;
    const now=Date.now(),screen=document.querySelector('[id^="screen-"].active')?.id||'';
    history.push({at:now,ms:Math.round(ms),screen});if(history.length>24)history.shift();
    if(mode==='auto'&&(ms>=350||history.filter(x=>x.at>=now-10000).length>=3)){
      until=now+90000;apply();
    }
  }
  try{
    if(window.PerformanceObserver?.supportedEntryTypes?.includes('longtask')){
      po=new window.PerformanceObserver(batch=>{
        if(dead()){po.disconnect();return}
        for(const e of batch.getEntries())record(e.duration);
      });po.observe({entryTypes:['longtask']});
    }
  }catch{po=null}
  const reset=()=>{prev=0;apply()};
  document.addEventListener('visibilitychange',reset);
  window.addEventListener('pcp-pause',reset);
  apply();
  return {
    tick(){
      if(po)return;
      const now=performance.now();
      if(prev&&now-prev<6000)record(now-prev-1000);
      prev=now;
    },
    change(value){
      if(!['auto','lite','full','safe'].includes(value))return;
      mode=value;until=0;apply();window.dispatchEvent(new Event('pcp-mode8'));
      try{localStorage.setItem('pcp-render74',mode)}catch{}
    },
    info(){
      const rows=history.filter(x=>Date.now()-x.at<60000);
      const slow=rows.reduce((a,b)=>b.ms>a.ms?b:a,{ms:0,screen:''});
      return {mode,lite:root.hasAttribute('data-pcp-lite'),count:rows.length,peak:slow.ms,screen:slow.screen,
        timing:po?'长任务':'定时延迟',online:navigator.onLine!==false,paused,waiting:!!tabOwner.blocked,
        synced:!!saveSnapshot&&saveSequence===saveApplied};
    }
  };
})();
let ugRead205=null,undergroundFree204=null,ugBlock205='';
function wildDomGuard207(rst){
  if(rst?.battleShiny)return true;
  if(rst?.why||rst?.battle&&rst.wildBattle===false)return false;
  return !!document.querySelector('#enemy-slot .shiny,#enemy-slot img[src*="/shiny/"]');
}
// Shared by foreground actions that do not change the adventure map.
const evo224={"thunder-stone":[25,82,133,299,603],"moon-stone":[30,33,35,39,300,517],"fire-stone":[37,58,133,513],"soothe-bell":[42,113,133,133,172,173,174,175,298,406,427,433,446,447,527,541],"leaf-stone":[44,70,102,133,274,511],"sun-stone":[44,191,546,548,694],"water-stone":[61,90,120,133,271,515],"kings-rock":[61,79],"link-cable":[64,67,75,93,525,533,708,710],"metal-coat":[95,123],"protector":[112],"dragon-scale":[117],"electirizer":[125],"magmarizer":[126],"ice-stone":[133],"shiny-stone":[133,176,315,572,670],"up-grade":[137],"dusk-stone":[198,200,608,680],"razor-fang":[207],"razor-claw":[215],"dawn-stone":[281,361],"shed-shell":[290],"prism-scale":[349],"reaper-cloth":[356],"deep-sea-tooth":[366],"deep-sea-scale":[366],"oval-stone":[440],"sachet":[682],"whipped-dream":[684]};
const goods224=new Set(['exp-candy-s','exp-candy-m','berry-oran','berry-pecha','berry-sitrus','cheri-berry','razz-berry','bluk-berry','nanab-berry','lansat-berry','enigma-berry','rowap-berry','pomeg-berry']);
function sellable224(k,s){
  if(goods224.has(k))return true;
  if(!Object.hasOwn(evo224,k)||!Array.isArray(s.mons)||!s.mons.length)return false;
  return !s.mons.some(m=>!Number.isSafeInteger(m?.i)||m.i<=0||evo224[k].includes(m.i));
}
let advisor217;
let reason169=()=> '功能初始化中',candyOwns166=()=>false,manualSafe166=()=>false;
let casinoBatch164=()=>null,stopBatch164=()=>{},raidNote88=()=>null,fillRaid88,tickPilot,checkPilot,pilotTeam7,idleTeam164,readQueue87=()=>[];
let deferredWatch200=false;
function runReady200(){
  const alreadyRan=deferredWatch200;deferredWatch200=false;
  if(paused||pureAFK||document.hidden||dead()||navigator.onLine===false||conflict103()||!snapshot20())return;
  // A preceding actor may take ownership, pause or request a fresh save.
  const current=saveSequence,serial=AUTO.serial,frame=snapshot20();
  const valid=()=>current===saveSequence&&frame===snapshot20()&&serial===AUTO.serial&&
    !paused&&!pureAFK&&!document.hidden&&!dead()&&navigator.onLine!==false&&!conflict103();
  // Wild handoff has priority over automatic map or team changes.
  if(!alreadyRan)window.__pcpWildLockPulse?.();
  if(!valid())return;
  window.__pcpFlow108?.pulse();
  if(!valid())return;
  tickPilot?.();
  if(valid())mapActions?.idleTick?.();
}
function watchTick(){
  syncWatch();
  if(!watchPeriod)return;
  if(watchPeriod===1000&&!pureAFK)smooth74.tick();
  const time=Date.now();
  // An idle timer already runs every five seconds. A slightly early callback
  // must not postpone the update/continue pair by another full interval.
  if(watchPeriod===5000||time>=afkCheck||afkCheck-time>5000){
    afkCheck=time+5000;
    checkGameUpdate(time);
    if(saving110())sampleNight(time);

    if(pureAFK)tickClockAFK();
  }
  if(tabOwner.tick())backupTick(time);
  else if(pureAFK){stopWildFastTimer();return}
  if(pureAFK){
    window.__pcpFlow108?.pulse();
    if(wildFastTimer)return;
    if(!window.__pcpWildLockOn?.()){
      // No extra timer and no team planning. Reuse the five second watch
      // pulse to follow boss counters, including the save after leaving.
      const a=saveObject?.adv;
      const viewing=a?.zone||a?.battle?.raid||a?.battle?.megaRaid||a?.battle?.roam||a?.battle?.boss||a?.battle?.kind==='boss'||a?.battle?.zone!=null;
      if(viewing||document.querySelector('#screen-adventure.active')){
        const raw=rawSave();
        if(!raw&&viewing){invalidateSave();saveSnapshot=saveObject=null;boundary200('等待读档恢复')}
        else if(raw&&raw!==saveRaw&&(viewing||/"zone"\s*:\s*(?:\{|\d)|"(?:raid|megaRaid|roam|boss)"\s*:\s*(?:true|[1-9"{])|"kind"\s*:\s*"boss"/.test(raw)))offerSave('lock',false,raw);
      }
      return;
    }
    if(!offerSave('lock',false))window.__pcpWildLockPulse?.();
    return;
  }

  const raw=rawSave();
  if(!raw){
    if(saveRaw||saveBusy||saveObject){
      invalidateSave();saveSnapshot=saveObject=saveWild=saveLv=saveLvObservation=null;
      saveError20='本页暂时没有存档';boundary200('等待读档恢复');
    }
    return;
  }
  if(raw!==saveRaw||saveApplied!==saveSequence){
    deferredWatch200=true;
    if(raw!==saveRaw)offerSave('auto',false,raw);
    return;
  }
  runReady200();
  const now=Date.now(),hr=Math.floor(now/3600000);
  const buffExpired=saveBuffUntil<Infinity&&now>=saveBuffUntil;
  if(hr!==saveHour||buffExpired){
    saveHour=hr;
    let mn=Infinity;try{for(const v of Object.values((saveObject&&saveObject.buffs)||{}))if(v&&+v.until>now&&+v.until<mn)mn=+v.until}catch(_){}
    saveBuffUntil=mn;
    if(!saveBusy&&saveWorker&&!saveFallback){try{saveWorker.postMessage({type:'timeTick',id:-saveApplied,active:!paused})}catch(_){}}
    else if(!saveBusy&&saveFallback&&saveProcessor){const local=saveProcessor;const id=-saveApplied;Promise.resolve().then(()=>local({data:{type:'timeTick',id,active:!paused}})).catch(()=>{})}
  }

}
window.addEventListener('pcp-afk',syncWatch);
// Bind the account before any feature consumes a new snapshot. Revoke
// outstanding actions on lifecycle boundaries, leaving saved preferences intact.
function boundary200(reason){
  deferredWatch200=false;
  control20.interrupt(reason);
  window.dispatchEvent(new CustomEvent('pcp-interrupt200'));
  tabOwner.tick();
}
function trainer200(){
  if(control20.bind(PCP.ugOwner(saveSnapshot))){
    window.dispatchEvent(new CustomEvent('pcp-interrupt200'));
  }
}
for(const event of ['pcp-save-ready','pcp-lock-ready'])onWin(event,trainer200,true);
onWin('pcp-pause',e=>{if(e.detail)boundary200('已暂停')});
onWin('pcp-afk',e=>{if(e.detail)boundary200('切到仅锁闪')});
onWin('offline',()=>boundary200('已断网'));
onWin('pagehide',()=>boundary200('页面已离开'));
document.addEventListener('visibilitychange',()=>{if(document.hidden)boundary200('页面已隐藏')});
onWin('pcp-owner',()=>{if(tabOwner.blocked&&AUTO.who)boundary200('控制权已转移')});
// Coalesce delayed pulses. A game writing every tick must not starve the pilot.
onWin('pcp-save-ready',()=>{
  if(deferredWatch200)queueMicrotask(()=>{
    if(deferredWatch200&&saveApplied===saveSequence&&rawSave()===saveRaw)runReady200();
  });
});
window.addEventListener('pcp-pause',syncWatch);
document.addEventListener('visibilitychange',()=>{syncWatch();if(watchPeriod)offerSave('visible',false)});
syncWatch();
let file8=null,readDay8=0,refreshDay103=null;
function program8(force=false){
 const now=Date.now(),day=PCP.ugDate(now);
 if(!force&&file8?.day===day&&now-readDay8<60000)return file8;
 if(!force&&now-readDay8<2000)return file8?.day===day?file8:null;
 readDay8=now;
 try{file8=PCP.day8(JSON.parse(localStorage.getItem('pokecatch.dayfile')),day)}catch{file8=null}
 return file8;
}
// A late save can move the HUD while the user holds a shortcut. Keep
// stationary taps on their original target, reject slides and old screens.
function hudTap216(button,run){
  let press=null;
  button.addEventListener('pointerdown',e=>{
    if(!e.isTrusted||!e.isPrimary||e.button!==0)return;
    press={id:e.pointerId,x:e.clientX,y:e.clientY,screen:document.querySelector('[id^="screen-"].active')};
    try{button.setPointerCapture(e.pointerId)}catch(_){}
  });
  const track=e=>{
    const p=press;
    if(p&&p.id===e.pointerId&&(e.type==='pointercancel'||Math.hypot(p.x-e.clientX,p.y-e.clientY)>10))p.moved=true;
  };
  for(const name of ['pointermove','pointercancel','pointerup'])button.addEventListener(name,track);
  button.onclick=e=>{
    e.stopPropagation();
    if(!e.isTrusted||!button.isConnected||document.hidden||dead())return;
    const p=press;press=null;
    if(e.detail&&p&&(p.moved||p.screen!==document.querySelector('[id^="screen-"].active')))return;
    run(e);
  };
}
let jumpNative216,mountGuide216,mountBattle216,mountPilot216,swapOnce216,refreshPilot216,mountMap216,refreshMap216,refreshDex216,dockNight216,liveReset216;
offerSave('startup',false);

try{const B=globalThis.browser||globalThis.chrome;B.runtime.onMessage.addListener((m,s,send)=>{if(m&&m.pcp==='ping'&&!dead()){send({v:B.runtime.getManifest().version,inst:INST});return false}})}catch(e){}
(function(){
'use strict';
const B=globalThis.browser||globalThis.chrome;
document.querySelectorAll('[data-pcp]').forEach(e=>e.remove());
const stGet=k=>new Promise(r=>{try{const p=globalThis.browser?B.storage.local.get(k):B.storage.local.get(k,o=>r(o||{}));if(p&&p.then)p.then(o=>r(o||{}),()=>r({}))}catch(e){r({})}});
const stSet=o=>{try{B.storage.local.set(o)?.catch(()=>{})}catch(e){}};
// Logs accept a sample every four minutes. Do not deserialize either log
// during that interval. External changes and deletion update the gate.
const logTimes110=new Map();
function noteLog110(key,log){
  const t=log?.s?.at?.(-1)?.t;
  if(Number.isFinite(t))logTimes110.set(key,t);else logTimes110.delete(key);
}
window.__pcpOnCh((changes,area)=>{
  if(area==='local')for(const k of ['pcpXpLog','pcpGainLog'])if(changes[k])noteLog110(k,changes[k].newValue);
});
function dueLog110(key,s){
  const elapsed=s.readAt-logTimes110.get(key);
  return !(elapsed>=0&&elapsed<240000);
}
function logXp(s){if(!dueLog110('pcpXpLog',s))return;stGet('pcpXpLog').then(o=>{const L=o.pcpXpLog&&Array.isArray(o.pcpXpLog.s)?o.pcpXpLog:{v:1,s:[]};const last=L.s[L.s.length-1];noteLog110('pcpXpLog',L);if(last&&s.readAt-last.t<4*60000)return;
  const m={};for(const x of s.mons)if(x.l<100)m[x.u]=[x.l,Math.round(x.x),x.r];const candies={};for(const [k,v] of Object.entries(s.items||{}))if(/candy/i.test(k))candies[k]=+v||0;
  L.s.push({t:s.readAt,candies,m,ch:s.rst?.ch,team:Array.isArray(s.team)?s.team.slice(0,6):[],runs:s.training?.runs,loops:Array.isArray(s.training?.loops)?s.training.loops.slice(0,64):[]});const cut=s.readAt-14*3600e3;L.s=L.s.filter(e=>e.t>=cut).slice(-170);stSet({pcpXpLog:L})})}
function logGain(s){if(!dueLog110('pcpGainLog',s))return;stGet('pcpGainLog').then(o=>{noteLog110('pcpGainLog',o.pcpGainLog);const L=PCR.gainPush(o.pcpGainLog,s);if(L)stSet({pcpGainLog:L})}).catch(()=>{})}
// 0.2.9.3 省电：存档内容没变就不再写一遍（以前每 5 分钟都写，规划器、底栏、提醒都会跟着整页重算一次）
let lastSig='',lastPublished=0,publishPending=false;
const panelGate123=PCP.panelGate123(),field123=PCP.fieldMeter123();
onWin('pcp-pause',field123.reset);onWin('pagehide',field123.reset);
onWin('offline',field123.reset);
document.addEventListener('visibilitychange',field123.reset);
function publishSnapshot(force=false){
  if(pureAFK||saveSnapshot?.lockOnly||!saveSnapshot||saveApplied===lastPublished&&!force)return;
  lastPublished=saveApplied;
  const s=saveSnapshot;
  s.src='本机游戏存档（'+saveReason+'）';
  if(saveSig)s._sig=saveSig;
  if(saveCalcSig)s._calcSig=saveCalcSig;
  const file=program8(),program=PCP.programKey106(file),key8=saveSig+'|'+program;
  s.program8=file;
  if(key8===lastSig)return;
  if(!force)field123.sample(s,file,Date.now(),!paused&&!document.hidden&&navigator.onLine!==false&&!tabOwner.blocked);
  logXp(s);logGain(s);
  const quiet=!force&&economy110&&!panelActive&&saveReason==='auto'&&!publishPending;
  if(panelGate123(s,saveCalcSig,program,Date.now(),quiet)){
    if(nightStats)nightStats.batched=(nightStats.batched||0)+1;
    return;
  }
  lastSig=key8;
  if(nightStats)nightStats.published=(nightStats.published||0)+1;
  stSet({pcpSnap:{...s,program8:file}});
}
refreshDay103=f=>{
  if(f&&saveSnapshot&&!pureAFK&&!saveSnapshot.lockOnly&&saveApplied===saveSequence){
    const k=saveSig+'|'+PCP.programKey106(f);
    if(k!==lastSig){lastPublished=-1;publishSnapshot()}
  }
};
let wildPace=null;
const wildMeter=PCP.wildMeter(),stoneMeter108=PCP.stoneMeter108();
function measureWild(){
  if(!saveSnapshot||paused||document.hidden||dead())return;
  wildPace=wildMeter.sample(saveSnapshot,Date.now());
  saveSnapshot.wildPace=wildPace;
  if(!pureAFK)stoneMeter108.sample(saveSnapshot,Date.now());
  // The worker provides the current rate. Once a live pace is available,
  // exclude any boosted-only hit after expiry from the mini HUD too.
  const s=saveSnapshot,now=Date.now();
  if(wildPace&&wildData?.key&&s.seed&&saveWild?.n0===s.wildN&&saveWild.next&&PCP.wildShinyBuff(s,now)===2){
    const R=PCP.mkRoll(wildData.key,s.seed.since,s.seed.id);
    const forecast=PCP.wildForecast(R,s.wildN,wildData,s,wildPace,now);
    if(forecast.timed){
      const next=forecast.hits(saveWild.rate,1)[0];
      if(next&&next.at!==saveWild.next.at)saveWild={...saveWild,next,cur:null};
    }
  }
}
function resetWildMeter(){stoneMeter108.reset();wildMeter.reset();wildPace=null;if(saveSnapshot)saveSnapshot.wildPace=null}
onWin('pcp-pause',resetWildMeter);onWin('pagehide',resetWildMeter);
document.addEventListener('visibilitychange',resetWildMeter);
window.addEventListener('pcp-save-ready',measureWild);
window.addEventListener('pcp-lock-ready',measureWild);
window.addEventListener('pcp-save-ready',()=>{publishSnapshot();publishPending=false});
// Only the separate taste dialog needs advice. Do not change the native candy layout.
let careData,careLoading,careClick;
const careCards=new WeakMap();
onWin('click',e=>{
  const uid=e.target?.closest?.('[data-uid]')?.dataset.uid;
  careClick=uid?{uid,at:performance.now()}:null;
},true);
function careUid(card){
  if(!careCards.has(card))careCards.set(card,careClick&&performance.now()-careClick.at<500?careClick.uid:null);
  return careCards.get(card);
}
function loadCare(){
  return careLoading??=Promise.all(['live','taste','species','bloc'].map(loadDataOnce))
    .then(([live,taste,species,bloc])=>careData={live,taste,species,bloc}).catch(()=>{careLoading=null;throw Error('口味数据未加载')});
}
// Profile consumers read a completed snapshot. A save-ready handler must
// never enqueue the next battle and invalidate its own input.
function profileSnapshot185(view){
  if(!view.requested185){
    view.requested185=true;
    const raw=rawSave();
    if(raw)offerSave('profile',false,raw);
    if(raw&&saveApplied!==saveSequence){
      try{view.initial185=PCP.slim(JSON.parse(raw),{})}catch(_){}
    }
  }
  if(saveApplied===saveSequence&&saveRaw&&saveSnapshot&&!saveSnapshot.lockOnly){
    view.initial185=null;return saveSnapshot;
  }
  return view.initial185||null;
}
(function mountTasteAdvice(){
  const calc=window.PCC;
  let origin=null,active=null,guide=null,species=null;
  const text=(parent,selector)=>parent.querySelector(selector)?.textContent.trim()||'';
  const observer=new window.MutationObserver(syncModal);
  const choices=new window.MutationObserver(refresh);
  function remember(card){
    const art=card.querySelector('.dc-hero .w img.art, .dc-hero img.art')?.getAttribute('src')||'';
    const id=Number(art.match(/\/(\d+)\.(?:gif|png|webp)(?:[?#]|$)/)?.[1]);
    const level=Number(text(card,'.dc-facts .lvl').match(/\d+/)?.[0]);
    return {id,level,uid:careUid(card),shiny:!!card.querySelector('.dc-head .shiny-mk'),name:text(card,'.dc-head h2')};
  }
  function syncModal(){
    if(active?.box.isConnected&&active.grid.isConnected&&!dead()&&!paused&&!pureAFK){refresh();return}
    choices.disconnect();
    active?.box.remove();active=null;
    if(dead()||paused||pureAFK){observer.disconnect();origin=null;return}
    const root=document.getElementById('modal-root');
    if(!root)return;
    const card=root.querySelector('.mon-modal .mon-card');
    if(card){origin=remember(card);return}
    const modal=root.querySelector('.gt-modal');
    const preview=modal?.querySelector('.gt-pv'),grid=modal?.querySelector('.gt-sqs');
    if(!preview||!grid)return;
    const name=text(modal,'.dc-sum > span'),shiny=!!modal.querySelector('.dc-sum .shiny-mk');
    const ref=origin?.name===name&&origin.shiny===shiny?origin:null;
    origin=null;
    const box=document.createElement('div');box.dataset.pcp='taste';
    box.style.cssText='margin:6px 0;padding:7px 10px;border-radius:10px;background:rgba(105,161,235,.12);color:var(--text);font-size:13px;line-height:1.45;text-align:left;overflow-wrap:anywhere';
    const advice=document.createElement('div'),details=document.createElement('details'),summary=document.createElement('summary'),list=document.createElement('div');
    summary.textContent='喂糖优先顺序';summary.style.cssText='cursor:pointer;font-size:12px;color:var(--muted);margin-top:3px';
    list.style.cssText='max-height:min(24vh,180px);overflow:auto;font-size:12px';
    advice.style.cssText='height:3em;overflow:auto;line-height:1.42;overflow-anchor:none';
    box.style.cssText+=';flex:none;box-sizing:border-box;overflow-anchor:none;font-variant-numeric:tabular-nums';
    list.style.height='min(24vh,180px)';
    details.append(summary,list);box.append(advice,details);
    (modal.querySelector('.gt-mysbox')||grid).after(box);
    style95();
    active={modal,grid,box,advice,details,list,name,shiny,ref};
    details.addEventListener('toggle',refresh);
    choices.observe(grid,{childList:true});
    refresh();
    Promise.all([loadDataOnce('taste'),loadDataOnce('species'),loadCare().catch(()=>null)]).then(data=>{
      [guide,species]=data;if(active?.box===box)refresh();
    }).catch(()=>{advice.textContent='口味推荐资料暂时不可用';details.hidden=true});
  }
  function describe(mon,stat){
    const {flavors,stats,MAX,DIS0}=guide.rules;
    const hate=mon?.taste?.h;
    const avoid=hate?`别喂${flavors[hate]}糖（${stats[hate]} −${DIS0*100}%）。`:'';
    if(!stat)return `暂无统一推荐。${avoid}`;
    const label=flavors[stat]+'糖',target=stats[stat];
    if(hate===stat)return `${avoid}这只嫌弃攻略推荐的口味，喂了无效。`;
    if(!hate)return `建议方向：${label} · ${target}。先用彩虹宝可方块揭晓口味。`;
    const sim=calc.tasteCandies(mon,stat);
    const gain=points=>Math.round(calc.tasteGain(points)*1000)/10+'%';
    if(sim.cur>=MAX-1e-6)return `${label}已满 · ${target} +${gain(MAX)}。${avoid}`;
    if(!sim.n||sim.end<MAX-1e-6)return `${label}暂不能喂满。${avoid}`;
    return `再喂 ${sim.n} 颗${label} · ${target} +${gain(sim.cur)} → +${gain(MAX)}（${+sim.cur.toFixed(2)}/${MAX} 点）。${avoid}`;
  }
  function refresh(){
    const view=active;
    if(pureAFK||!view||!view.box.isConnected||paused||dead())return;
    const {grid,advice,ref,name,shiny,details}=view;
    const snap=profileSnapshot185(view);
    if(!guide||!snap){if(!advice.textContent||guide&&!snap)advice.textContent=guide?'口味存档尚未同步，暂不估算。':'等待读取口味资料…';return}
    details.hidden=false;
    const locked=!!grid.querySelector('.gt-mys'),hate=grid.querySelector('.gt-sq.no')?.dataset.k;
    const candidates=snap.mons.filter(mon=>(!ref?.uid||String(mon.u)===ref.uid)&&!!mon.s===shiny&&(ref?.id?mon.i===ref.id:species.sp[mon.i]?.n===name)&&(!ref?.level||mon.l===ref.level));
    const matches=candidates.filter(mon=>locked?!mon.taste:hate&&mon.taste?.h===hate);
    const id=ref?.id||candidates[0]?.i;
    const goal=matches.length===1&&careData?PCP.careDefault(matches[0],snap,careData):null;
    const stat=goal?.plus||guide.by[id]?.up;
    const adviceText=locked&&id?describe(null,stat):matches.length===1?describe(matches[0],stat):
      matches.length>1?'有多只符合条件，无法确认个体，暂不估算颗数。':'口味与存档尚未匹配，暂不估算颗数。';
    const stock=stat&&grid.querySelector(`.gt-sq[data-k=${stat}] .n`)?.textContent;
    const ready=goal&&PCP.careStatus95(matches[0],snap,careData,null,goal);
    const tip=goal?(ready.full?'✓ 彩虹方向正确，主攻已满。勿重抽。':(ready.flavor?'✓ 彩虹方向正确 · ':'')+PCP.careTaste(matches[0],snap,goal,careData).tip+'。彩虹会重置加成。 '):'';
    const message='规划 · '+(tip||adviceText)+(!tip&&stock&&stat!==hate?` ${guide.rules.flavors[stat]}糖 ${stock}`:'');
    if(advice.textContent!==message)advice.textContent=message;
    if(details.open&&view.ranked!==snap&&(!snap._calcSig||view.ranked?._calcSig!==snap._calcSig)){view.ranked=snap;rank(view,snap)}
  }
  async function rank(view,snap){
    const token=view.rankToken={};
    const {list}=view;
    list.textContent='正在比较喂满后的提升…';
    try{
      const keys=['ug','boss','xp','evo','live','moves','bloc'];
      const [stored,data]=await Promise.all([stGet(['pcpCalcCache026','pcpTasteGoal']),Promise.all(keys.map(loadDataOnce))]);
      if(view.rankToken!==token)return;
      if(view!==active||!view.details.open||view.ranked!==snap||dead()||paused){if(view.ranked===snap)view.ranked=null;return}
      const C=calc,cache=stored.pcpCalcCache026;
      C.setData({species,taste:guide,...Object.fromEntries(keys.map((key,index)=>[key,data[index]]))});
      C.setTiers(snap);
      const SH=C.shinyCtx(snap),roster=PCP.ugRoster(snap),byUid=new Map(snap.mons.map(mon=>[mon.u,mon]));
      const monBy=uid=>byUid.get(uid);
      function cacheGet(tag){
        const entry=cache?.byKey?.[cache.byTag?.[tag]];
        if(!entry?.res||entry.stale||entry.res.err||entry.res.none)return null;
        if(tag.startsWith('ug|'))return roster.matches(entry,tag)?entry:null;
        const result=entry.res;
        return C.bossMatches(tag,snap,result)?entry:null;
      }
      const bid=Number(stored.pcpTasteGoal?.match(/^boss:(\d+)$/)?.[1]);
      const kind=data[1].kind?.[bid]||'legend';
      const rule=kind==='mega'?C.BOSSRULE.mega:['legend','elite'].includes(kind)?C.BOSSRULE.elite:C.BOSSRULE.plain;
      const suffix=bid+'|6'+(kind==='legend'?'|e':'');
      const result=bid&&cacheGet('boss|'+suffix)?.res;
      const team=[result,result?.alt,bid&&cacheGet('bossAlt|'+suffix)?.res].map(plan=>plan?.team?.map(monBy)).find(group=>group?.length&&group.every(mon=>mon&&mon.w==='box'));
      const bossPlan=team?{team}:null;
      function tasteGains(m){const out={};const t=C.tasteOf(m);if(!t||t.left<=0||t.ratio<=1.002)return out;
        if(t.stat!=='atk'&&t.stat!=='spa')return out; // 防御、速度类口味在这两个模型里不改变伤害和花费
        const cm=1/t.ratio;
        let best=0;for(const b of C.ugBiomes()){if(!roster.can(m.u,b))continue;const hit=cacheGet('ug|'+b);if(!hit||!hit.res||!hit.res.team)continue;const team=hit.res.team.map(monBy).filter(Boolean);if(team.length<3)continue;
          const k=team.findIndex(x=>x.u===m.u);let bd=0;const base=C.ugDepth(b,team,SH,1,60,5);
          if(k>=0)bd=C.ugDepth(b,team.map((x,j)=>j===k?{...x,_o:{...(x._o||{}),cm}}:x),SH,1,60,5)-base;
          else for(let i=0;i<3;i++){const tt=team.slice();tt[i]={...m,_o:{cm}};if(!C.teamLegal(tt,C.BOSSRULE.ug))continue;bd=Math.max(bd,C.ugDepth(b,tt,SH,1,60,5)-base)}
          best=Math.max(best,bd)}
        if(best>0.3)out.ug=best;
        if(bid&&C.bossIdx(bid)>=0){const plan=bossPlan;
          if(plan){const team=plan.team;const k=team.findIndex(x=>x.u===m.u);const base=C.bossWin(bid,team,SH);const bp=C.bossPower(bid,team,SH);
            const tries=k>=0?[team.map((x,j)=>j===k?{...x,_o:{...(x._o||{}),taste:t.ratio}}:x)]:team.map((_,i)=>team.map((x,j)=>j===i?{...m,_o:{taste:t.ratio}}:x));
            let dw=0,dp=0;for(const tt of tries){if(!C.teamLegal(tt,rule))continue;const r=C.bossWin(bid,tt,SH);dw=Math.max(dw,r.win-base.win);const pp=C.bossPower(bid,tt,SH);dp=Math.max(dp,bp>0?(pp-bp)/bp:0)}
            if(dw>0.005)out.boss=dw;else if(dp>0.01)out.bossP=dp}}
        return out}
      const best=new Map(),full=new Map();
      for(const mon of snap.mons)if(mon.l>=100)full.set(mon.i,Math.max(full.get(mon.i)??-1,mon.r));
      for(const mon of snap.mons){
        if(!guide.by[mon.i]?.up)continue;
        if(mon.l<100&&full.has(mon.i)&&mon.r<=full.get(mon.i))continue;
        const old=best.get(mon.i);
        if(!old||C.statMult(mon,SH)>C.statMult(old,SH))best.set(mon.i,mon);
      }
      const rows=[];
      let slice=performance.now();
      for(const mon of best.values()){
        if(performance.now()-slice>8){
          await new Promise(resolve=>window.setTimeout(resolve,0));
          if(view.rankToken!==token||view!==active||view.ranked!==snap||dead()||paused)return;
          if(!view.details.open||!view.box.isConnected){view.ranked=null;return}
          slice=performance.now();
        }
        const stat=guide.by[mon.i].up,need=C.tasteCandies(mon,stat).n;
        if(!need)continue;
        const gains=tasteGains(mon);
        const score=(gains.ug||0)/10+(gains.boss||0)+(gains.bossP||0)*0.1;
        rows.push({mon,score,need,gains,stat});
      }
      rows.sort((left,right)=>right.score-left.score||Number(right.mon.fav)-Number(left.mon.fav)||right.need-left.need||right.mon.r-left.mon.r);
      list.textContent=rows.length?'按已有地下、目标首领方案的预计收益排序；无收益数据时按收藏、缺糖数和阶数排序。':'暂无待喂推荐。';
      for(const {mon,stat,gains} of rows){
        const row=document.createElement('div');row.style.marginTop='6px';
        const chips=[gains.ug?`地下 +${gains.ug.toFixed(1)} 层`:'',gains.boss?`首领胜率 +${(gains.boss*100).toFixed(0)} 个百分点`:'',gains.bossP?`首领每回合伤害 +${(gains.bossP*100).toFixed(0)}%`:''];
        row.textContent=`${mon.s?'异色 ':''}${species.sp[mon.i].n} · ${mon.l} 级 · ${mon.r} 阶：${describe(mon,stat)} ${chips.filter(Boolean).join(' · ')}`;
        list.append(row);
      }
    }catch(error){if(view.rankToken!==token)return;list.textContent='暂时无法比较收益';view.ranked=null;console.warn('[PC规划器] 口味排序',error)}
  }
  function bind(){
    observer.disconnect();
    const root=document.getElementById('modal-root');
    if(!root&&!paused&&!pureAFK&&!dead()){
      const wait=new window.MutationObserver(()=>{
        if(dead()||paused||document.getElementById('modal-root')){wait.disconnect();bind()}
      });
      wait.observe(document.body,{childList:true,subtree:true});
      return;
    }
    if(root&&!paused&&!pureAFK&&!dead())observer.observe(root,{childList:true});
    syncModal();
  }
  onWin('pcp-pause',bind);onWin('pcp-afk',bind);
  onWin('pcp-save-ready',refresh);
  window.__pcpOnCh?.((changes,area)=>{
    if(area!=='local'||!active||(!changes.pcpTasteGoal&&!changes.pcpCalcCache026))return;
    active.ranked=null;
    if(active.details.open)refresh();
  });
  bind();
})();
(function mountCandyGreenLine(){
  const calc=window.PCC;
  if(!calc||typeof calc.candyPlan!=='function'||typeof calc.candyToTarget!=='function')return;
  const RANKS={I:1,II:2,III:3,IV:4,V:5};
  const CANDY_MAP={'exp-candy-big':'big','exp-candy-xl':'xl','exp-candy-m':'m','exp-candy-s':'s','rare-candy':'rare'};
  let active=null,dataPack=null,loading=null,planSnap=null,planCache=null,smartFeed=null,rafId=0;
  const modalObs=new window.MutationObserver(syncModal);
  const cardObs=new window.MutationObserver(muts=>{
    if(!active)return;
    if(!active.box.isConnected||!active.candiesEl.isConnected){syncModal();return}
    if(muts.every(m=>active.box.contains(m.target)||m.target.closest?.('[data-pcp="family34"]')||(m.type==="childList"&&[...m.addedNodes,...m.removedNodes].every(n=>n.dataset?.pcp==="family34"))))return;
    scheduleRefresh();
  });
  function scheduleRefresh(){
    if(rafId||!active)return;
    rafId=window.requestAnimationFrame(()=>{rafId=0;refresh()});
  }
  function fmtXp(n){
    if(!Number.isFinite(n)||n<=0)return '0';
    if(n>=1e8)return (n/1e8).toFixed(2).replace(/\.?0+$/,'')+'亿';
    if(n>=1e4)return (n/1e4).toFixed(n>=1e6?1:2).replace(/\.?0+$/,'')+'万';
    return Math.round(n).toLocaleString('zh-CN');
  }
  function parseLiveXp(txt){
    if(!txt||!txt.includes('/'))return null;
    const parts=txt.split('/');
    const left=parts[0].replace(/[\s,\u00a0\u202f]/g,'').match(/\d+/);
    const right=parts[1].replace(/[\s,\u00a0\u202f]/g,'').match(/\d+/);
    return left?{xp:Number(left[0]),max:right?Number(right[0]):null}:null;
  }
  function inferLiveLevel(domLv,domXpInfo,xpTxt,rank,rules,matched){
    if(/最高等级|niveau max|max level/i.test(xpTxt||''))return 100;
    let lv=Number.isFinite(domLv)&&domLv>0?domLv:(matched?.l||1);
    if(domXpInfo?.max>0&&rules&&lv<100){
      const curNeed=calc.candyXpTo({l:lv,x:0,r:rank},lv+1,rules);
      if(curNeed!=null&&Math.abs(curNeed-domXpInfo.max)>2){
        for(let cand=Math.min(99,lv+1);cand<=Math.min(99,lv+20);cand++){
          const need=calc.candyXpTo({l:cand,x:0,r:rank},cand+1,rules);
          if(need!=null&&Math.abs(need-domXpInfo.max)<=2){lv=cand;break}
        }
      }
    }
    return lv;
  }
  function readLiveStock(candiesEl,fallback){
    const out={big:0,xl:0,m:0,s:0,rare:0,...(fallback||{})};
    if(!candiesEl)return out;
    for(const btn of candiesEl.querySelectorAll('.dc-candy')){
      const src=btn.querySelector('img')?.getAttribute('src')||'';
      const m=src.match(/(exp-candy-(?:big|xl|m|s)|rare-candy)/);
      if(!m)continue;
      const k=CANDY_MAP[m[1]],raw=(btn.querySelector('i')?.textContent||'').trim();
      if(/^\d+$/.test(raw))out[k]=Number(raw);
    }
    return out;
  }
  function getPlan(snap){
    if(!snap||!dataPack)return null;
    if(planSnap!==snap){
      smartFeed??=calc.smartCandyCache();
      planCache=smartFeed(snap,dataPack);
      planSnap=snap;
    }
    return planCache;
  }
  function ensureData(){
    if(dataPack)return Promise.resolve(dataPack);
    if(!loading){
      loading=Promise.all([loadDataOnce('live'),loadDataOnce('species')])
        .then(([live,species])=>{dataPack={live,species};return dataPack})
        .catch(err=>{loading=null;throw err});
    }
    return loading;
  }
  function setLines(box,reached,head,lines){
    const sig=(reached?'1':'0')+'|'+head+'|'+lines.join('\n');
    if(box.dataset.sig===sig)return;
    box.dataset.sig=sig;
    box.style.background=reached?'rgba(78,203,113,.15)':'rgba(78,203,113,.09)';
    box.style.borderColor=reached?'rgba(78,203,113,.48)':'rgba(78,203,113,.30)';
    box.textContent='';
    const h=document.createElement('div');
    h.style.cssText='font-weight:700;color:'+(reached?'#7cf29c':'#a8f0bc')+';margin-bottom:'+(lines.length?'3px':'0');
    h.textContent=head;
    box.append(h);
    for(let i=0;i<lines.length;i++){
      const row=document.createElement('div');
      row.style.cssText=i===lines.length-1&&lines.length>1?'font-size:12px;opacity:.88;margin-top:2px':'margin-top:2px';
      row.textContent=lines[i];
      box.append(row);
    }
  }
  function refresh(){
    const view=active;
    if(pureAFK||!view||!view.box.isConnected||paused||dead())return;
    try{paint185(view)}catch(error){
      view.green=null;
      setLines(view.box,false,'规划 · 喂糖',['暂时无法核对等级或库存，同步后自动重试。']);
      console.warn('[PCP profile]',error);
    }
  }
  function familyDex34(card,snap){
    for(const tile of card.querySelectorAll('.evo-chain .evo[data-evo]')){
      const id=Number(tile.dataset.evo);
      let mark=tile.querySelector(':scope > [data-pcp="family34"]');
      if(!mark){
        mark=document.createElement('b');
        mark.dataset.pcp='family34';
        if(getComputedStyle(tile).position==='static')tile.style.position='relative';
        mark.style.cssText='position:absolute;right:2px;top:18px;z-index:3;pointer-events:none;background:#10192ef2;border-radius:5px;padding:2px 4px;white-space:nowrap;font:700 11px/1.2 sans-serif;text-shadow:none;letter-spacing:0';
        tile.append(mark);
      }

      const shiny=snap?.dexShiny?.includes(id);
      const known=shiny||snap?.dexCaught?.includes(id)||snap?.dexLost?.includes(id);
      const base=known?'已开':snap?.dexCaught&&snap.dexLost?'未开':'待核';
      const star=shiny?'已开':snap?.dexShiny?'未开':'待核';
      const label='#'+id+' 图鉴'+base+'，闪光图鉴'+star;
      if(mark.title===label)continue;
      mark.title=label;
      mark.setAttribute('aria-label',label);
      mark.innerHTML='<em style="font:inherit;color:'+(known?'#91f4cc':'#ced5df')+'">图'+(known?'✓':base==='未开'?'×':'?')+'</em> <em style="font:inherit;color:'+(shiny?'#ffda65':'#ffe0ca')+'">闪'+star+'</em>';
    }

  }

  function paint185(view){
    const snap=profileSnapshot185(view);
    const {card,candiesEl,box}=view;
    try{familyDex34(card,snap)}catch(err){console.warn("[PCP FD34]",err)}
    if(!dataPack||!snap){
      if(!box.dataset.sig||dataPack&&!view.green)setLines(box,false,'规划 · 喂糖',[dataPack?'尚未读到本机存档，同步后自动更新。':'正在读取喂糖数据…']);
      return;
    }
    const art=card.querySelector('.dc-hero .w img.art, .dc-hero img.art')?.getAttribute('src')||'';
    const id=Number(art.match(/\/(\d+)\.(?:gif|png|webp)(?:[?#]|$)/)?.[1]);
    const shiny=!!card.querySelector('.dc-head .shiny-mk');
    const rkTxt=(card.querySelector('.dc-hero .rk-n')?.textContent||'').trim();
    const rank=RANKS[rkTxt]||0;
    const lvlTxt=card.querySelector('.dc-facts .lvl')?.textContent||'';
    const domLv=Number(lvlTxt.match(/\d+/)?.[0]);
    const xpTxt=(card.querySelector('.dc-sec.dc-xp .xpbar > span')?.textContent||'').trim();
    const domXpInfo=parseLiveXp(xpTxt);
    const domXp=domXpInfo?domXpInfo.xp:null;
    const away=!!card.querySelector('.dc-hero .dc-tag.away');
    // Keep the initial dose visible during feeding. A new card has its own cache.
    const key=JSON.stringify([snap.seed?.id,snap.seed?.since,careUid(card),id,art,shiny,rank,away]);
    const frozen=view.green;
    if(frozen?.key===key)return;
    view.green=null;
    const plan=getPlan(snap);
    const uid=careUid(card);
    const cands=(snap.mons||[]).filter(m=>(!uid||String(m.u)===String(uid))&&m.i===id&&!!m.s===shiny&&m.r===rank);
    let matched=null;
    if(cands.length===1)matched=cands[0];
    else if(cands.length>1&&Number.isFinite(domLv)){
      matched=cands.slice().sort((a,b)=>Math.abs(a.l-domLv)-Math.abs(b.l-domLv)||Math.abs((a.x||0)-(domXp??0))-Math.abs((b.x||0)-(domXp??0)))[0];
    }
    const line=plan.lines[rank];
    const rules=plan.rules;
    view.green={key,line};
    const level=inferLiveLevel(domLv,domXpInfo,xpTxt,rank,rules,matched);
    const xp=domXp!=null?domXp:(matched&&matched.l===level?(matched.x||0):0);
    const stock=readLiveStock(candiesEl,plan.stock);
    const batchRow=matched?plan.rows.find(r=>r.uid===matched.u):null;
    if(away){
      setLines(box,false,`🟢 ${rank} 阶建议喂糖等级 Lv.${line}`,['当前在其他地区，暂不可喂糖。']);
      return;
    }
    if(level>=100){
      const nextLine=rank<5?plan.lines[rank+1]:null;
      const lines=nextLine?[`若升到 ${rank+1} 阶（回 5 级），${rank+1} 阶建议喂糖等级为 Lv.${nextLine}。`]:[];
      setLines(box,true,`✅ 已满级 Lv.100（${rank} 阶）`,lines);
      return;
    }
    if(plan.blocked||!rules){
      setLines(box,false,`🟢 ${rank} 阶建议喂糖等级参考 Lv.${line}`,['跨区或存档尚未同步完，暂不估算糖果颗数。']);
      return;
    }
    const cur={l:level,x:xp,r:rank};
    if(rules.cap<100){
      if(level>=rules.cap){
        setLines(box,false,`🔒 已到当前剧情上限 Lv.${rules.cap}（${rank} 阶建议喂糖等级 Lv.${line}）`,['拿到下一枚徽章突破上限后，再按喂糖线冲 100 级。']);
        return;
      }
      const toCap=calc.candyToTarget(cur,rules.cap,rules,stock);
      const txt=toCap?calc.candyText(toCap.enough?toCap.dose:toCap.ideal):'';
      setLines(box,false,`🔒 当前上限 Lv.${rules.cap} · 还差 ${rules.cap-level} 级（${fmtXp(toCap?.xp||0)} 经验）`,[
        txt?`喂满当前上限：${txt}${toCap.enough?'':'（当前经验糖不足）'}`:'当前经验糖不足。',
        `${rank} 阶建议喂糖等级参考 Lv.${line}（突破 100 级上限后启用）。`
      ]);
      return;
    }
    if(level<line){
      const toLine=calc.candyToTarget(cur,line,rules,stock);
      const afterRef=batchRow||calc.candyRecipeFor({l:line,x:0,r:rank},line,stock,rules,true);
      const out=[];
      if(toLine&&!toLine.done){
        const doseTxt=calc.candyText(toLine.enough?toLine.dose:toLine.ideal);
        if(toLine.enough){
          out.push(`直接补到建议等级：${doseTxt}${toLine.endLv>line?`（喂完到 Lv.${toLine.endLv}）`:''}`);
        }else{
          out.push(`补到建议等级约需：${doseTxt}（当前经验糖不够，全喂可到 Lv.${toLine.endLv}）`);
        }
      }
      if(batchRow){
        out.push(`本批计划 · 到 ${batchRow.start} 级后再喂：${calc.candyText(batchRow)} → 100 级${batchRow.pay?' → 可升 5 阶':''}`);
      }else if(afterRef){
        out.push(`到 Lv.${line} 后冲 100 级参考：${calc.candyText(afterRef)} → 100 级`);
      }else{
        out.push(`建议先刷级到 Lv.${line}，再喂糖直冲 100 级最省神奇糖果。`);
      }
      setLines(box,false,`🟢 ${rank} 阶建议喂糖等级 Lv.${line} · 初算从 Lv.${level} 还差 ${line-level} 级（${fmtXp(toLine?.xp||0)} 经验）`,out);
      return;
    }
    const to100=calc.candyToTarget(cur,100,rules,stock);
    const liveRec=calc.candyRecipeFor(cur,level,stock,rules,true);
    const out=[];
    if(liveRec){
      out.push(`直冲 100 级建议：${calc.candyText(liveRec)} → 100 级${batchRow?'（本批优先）':'（参考配方）'}`);
    }else if(to100?.enough){
      out.push(`纯经验糖冲 100 级：${calc.candyText(to100.dose)}`);
    }else if(to100){
      out.push(`约需经验糖：${calc.candyText(to100.ideal)}（当前库存不足直冲 100 级）`);
    }
    if(batchRow?.pay){
      out.push(`满级后可用 5 颗宝石升 5 阶（升后回 5 级，5 阶建议喂糖等级 Lv.${plan.lines[5]}）。`);
    }
    setLines(box,true,`✅ 已到 ${rank} 阶建议喂糖等级 Lv.${line} · 还差 ${100-level} 级（${fmtXp(to100?.xp||0)} 经验）`,out);
  }
  function detach(){
    if(rafId){window.cancelAnimationFrame(rafId);rafId=0}
    cardObs.disconnect();
    active?.box.remove();
    active=null;
  }
  function syncModal(){
    if(dead()||paused||pureAFK){modalObs.disconnect();detach();return}
    const root=document.getElementById('modal-root');
    const card=root?.querySelector('.mon-modal .mon-card');
    if(!card){detach();return}
    if(active?.card===card&&active.box.isConnected&&active.candiesEl.isConnected)return;
    detach();
    const xpSec=card.querySelector('.dc-sec.dc-xp');
    const candiesEl=xpSec?.querySelector('.dc-candies');
    if(!xpSec||!candiesEl)return;
    const box=document.createElement('div');
    box.dataset.pcp='candy-green';
    box.style.cssText='margin:8px 0 2px;padding:7px 10px;border-radius:10px;border:1px solid rgba(78,203,113,.30);background:rgba(78,203,113,.09);color:var(--text);font-size:12.5px;line-height:1.48;text-align:left;box-sizing:border-box;width:100%;overflow-wrap:anywhere';
    box.style.cssText+=';height:5.6em;box-sizing:border-box;overflow:auto;overflow-anchor:none;flex:none';
    candiesEl.after(box);
    style95();
    active={card,xpSec,candiesEl,box};
    cardObs.observe(card,{childList:true,characterData:true,subtree:true,attributes:true,attributeFilter:['src','class','data-evo']});
    
    refresh();
    ensureData().then(()=>{if(active?.box===box)refresh()}).catch(()=>{
      if(active?.box===box)setLines(box,false,'规划 · 喂糖',['喂糖资料暂时不可用。']);
    });
  }
  function bind(){
    modalObs.disconnect();if(pureAFK){detach();return}
    const root=document.getElementById('modal-root');
    if(!root&&!paused&&!pureAFK&&!dead()){
      const wait=new window.MutationObserver(()=>{
        if(dead()||paused||document.getElementById('modal-root')){wait.disconnect();bind()}
      });
      wait.observe(document.body,{childList:true,subtree:true});
      return;
    }
    if(root&&!paused&&!pureAFK&&!dead())modalObs.observe(root,{childList:true,subtree:true});
    syncModal();
  }
  onWin('pcp-pause',bind);onWin('pcp-afk',bind);
  onWin('pcp-save-ready',scheduleRefresh);
  bind();
})();
loadDataOnce('wild').then(data=>{
  if(dead())return;
  const refresh=PCP.pichu.mount(()=>saveSnapshot,data.key,dead);
  window.addEventListener('pcp-save-ready',refresh);
}).catch(error=>console.warn('[PC规划器] 培育屋倒计时',error));
function read(why){if(paused)return null;publishPending=true;const changed=offerSave(why,false);if(!changed&&saveApplied===saveSequence){publishPending=false;publishSnapshot(true);return saveSnapshot}return null}

// 0.2.9.8 一次性配对链接：#pcp-pair=<配对码>。存进扩展存储（只在本机），马上把地址栏里的码去掉，再让后台同步一次。
(()=>{try{const m=/(?:^#|&)pcp-pair=([A-Za-z0-9_-]{24,80})(?:&|$)/.exec(location.hash||'');if(!m)return;const code=m[1];const B=globalThis.browser||globalThis.chrome;
  try{history.replaceState(null,'',location.pathname+location.search)}catch(e){}
  const go=()=>{try{B.runtime.sendMessage({pcp:'syncnow'})}catch(e){}};const q=B.storage.local.set({pcpSync:{on:true,relay:code,name:'',pairedAt:Date.now()},pcpSyncState:{}},go);if(q&&q.then)q.then(go,()=>{});
  const t=document.createElement('div');t.setAttribute('data-pcp','pairok');t.textContent='✅ 存档同步配对好了，以后开着游戏就会自动同步';Object.assign(t.style,{position:'fixed',left:'50%',top:'12px',transform:'translateX(-50%)',zIndex:2147483647,padding:'10px 14px',borderRadius:'12px',background:'#2b8a3e',color:'#fff',font:'700 15px sans-serif',boxShadow:'0 4px 14px #0008',maxWidth:'90vw'});
  (document.body||document.documentElement).appendChild(t);setTimeout(()=>t.remove(),6000)}catch(e){}})();
setInterval(()=>read('每5分钟自动'),5*60*1000);

/* 游戏页关掉双击放大：只动触控手势，不碰存档、不点任何按钮 */
(function(){const s=document.createElement('style');s.setAttribute('data-pcp','nozoom');s.textContent='html,body{touch-action:manipulation}';document.documentElement.appendChild(s);
  const stop=e=>{if(!dead())e.preventDefault()};
  ['gesturestart','gesturechange','gestureend'].forEach(ev=>document.addEventListener(ev,stop,{passive:false,capture:true}));
  s.textContent='html,body,*{touch-action:manipulation}';
  function fixVp(){const h=document.head||document.documentElement;let m=document.querySelector('meta[name=viewport]');
    if(!m){m=document.createElement('meta');m.name='viewport';m.content='width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no';h.appendChild(m);return}
    const c=m.getAttribute('content')||'';const parts=c.split(',').map(x=>x.trim()).filter(x=>x&&!/^(maximum-scale|user-scalable)\s*=/i.test(x));parts.push('maximum-scale=1','user-scalable=no');
    const nc=parts.join(', ');if(nc!==c)m.setAttribute('content',nc)}
  if(/Android|iPhone|iPad|Mobile/i.test(navigator.userAgent)||('ontouchstart' in window&&navigator.maxTouchPoints>0)){fixVp();if(document.head){const viewport=document.querySelector('meta[name=viewport]');if(viewport)new NativeObserver(fixVp).observe(viewport,{attributes:true,attributeFilter:['content']})}}
})();


const btn=document.createElement('button');btn.textContent='规划';btn.setAttribute('data-pcp','btn');
btn.type='button';
btn.style.background='#6ab0ff';
// Update marker rides the existing planner button; no polling or extra HUD row.
(function(){
  const s=document.createElement('style');s.dataset.pcp='update211';s.textContent='[data-pcp=btn][data-pcp-update]::after{content:"↑";background:#ffd56d;color:#282015;border-radius:50%;font:800 11px/15px system-ui;text-align:center;position:absolute;top:-4px;right:-4px;width:15px;height:15px;pointer-events:none}';document.documentElement.appendChild(s);
  let changed=false;
  function paintUpdate211(u){if(dead())return;const v=u?.version,cur=B.runtime.getManifest().version;
    if(typeof v!=='string'||!/^\d+(?:\.\d+){1,3}$/.test(v)){btn.removeAttribute('data-pcp-update');btn.title='打开规划器';return}
    const a=v.split('.').map(Number),b=cur.split('.').map(Number);let d=0;for(let i=0;i<Math.max(a.length,b.length)&&!d;i++)d=(a[i]||0)-(b[i]||0);
    if(d>0)btn.setAttribute('data-pcp-update',v);else btn.removeAttribute('data-pcp-update');
    btn.title=d>0?'有新版本 v'+v+' · 打开规划器查看':'打开规划器';
  }
  window.__pcpOnCh((c,a)=>{if(a==='local'&&c.pcpPubUpdate){changed=true;paintUpdate211(c.pcpPubUpdate.newValue)}});
  stGet('pcpPubUpdate').then(o=>{if(!changed)paintUpdate211(o.pcpPubUpdate)}).catch(()=>{});
})();

const badge=document.createElement('span');Object.assign(badge.style,{position:'absolute',top:'-6px',right:'-6px',minWidth:'20px',height:'20px',borderRadius:'10px',background:'#ff5a5a',color:'#fff',font:'bold 12px/20px sans-serif',textAlign:'center',display:'none'});btn.appendChild(badge);

let fr=null,handle=null,col=false,tb=null,gr=null,PREF={widthPct:42,mode:'side',float:true}; // widthPct = 规划器占窗口百分比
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
const sheetObs=new MutationObserver(()=>{if(fr&&PREF.docked&&PREF.mode!=='below'&&view().w>=900)applyMQ(gameW())});
function gameW(){const {w}=view();if(!fr)return w;return Math.round(w*(1-clampPct(PREF.widthPct/100)))}
/* 性能线：layout() 末尾的 nudge 会补发一个 resize 通知游戏重排；我们自己监听的 resize→relayout→layout→nudge 会形成每帧一次的死循环（面板一打开就 60 次/秒）。补发期间我们自己不再响应 */let nudging=0;function nudge(){nudging++;try{window.dispatchEvent(new Event('resize'))}catch(e){}finally{nudging--}}

function tellChrome(){try{fr&&fr.contentWindow&&fr.contentWindow.postMessage({pcp:'chrome',floatBar:!!tb},'*')}catch(e){}try{window.__pcpWildSyncPanel&&window.__pcpWildSyncPanel()}catch(_){}}
function layout(){if(!fr)return;const {w}=view();const wide=w>=900;
  if(!wide||PREF.mode==='below'||!PREF.docked){
    const changed=fr.dataset.layout!=='card';
    floatLayout();
    if(handle)handle.style.display='none';
    if(changed){fr.dataset.layout='card';sty.textContent='';restoreMQ();nudge();banner(1);tellChrome()}
    placeBtn(false);return}
  dropFloatUI();hideBall();col=false;fr.style.display='block';fr.style.borderRadius='0';fr.style.boxShadow='none';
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

const TB=46;
function clampN(v,a,b){return Math.min(b,Math.max(a,v))}
// 0.4.14：标题栏改成 Mac 红黄绿三个圆点；外圈 30×34 的透明可点区域，按下就记住，松手在按钮上就执行（不靠 click，标题栏拖动/重绘也抢不走），click 只作兜底且不会重复执行
// 0.4.16：安卓火狐 Nightly 上红/黄失效的根因：0.4.15 只在 click 里执行、触屏靠 450ms 兜底；火狐安卓上按钮在 touch-action:none 的标题栏里，click 常常不发，兜底执行后标题栏被拆掉，
// 紧跟着的补发 click/mouseup 落到下面刚露出的悬浮条/规划按钮上，又把面板打开（800ms 守卫不够长）。现在触屏在 pointerup/touchend 当场执行，并开 1.2 秒的「吞点击」罩，后续 click/mouseup/touchend 全部吃掉。
function tlShield(){const until=Date.now()+1200;window.__pcpTlAt=Date.now();const eat=e=>{if(!window.__pcpTlAt||Date.now()>until){for(const k of KS)window.removeEventListener(k,eat,true);return}e.stopPropagation();e.stopImmediatePropagation();if(e.cancelable)e.preventDefault()};const KS=['click','mouseup','mousedown','touchend','pointerup','auxclick','dblclick'];for(const k of KS)window.addEventListener(k,eat,true);window.setTimeout(()=>{for(const k of KS)window.removeEventListener(k,eat,true)},1250)}
// 0.4.18：安卓火狐（GeckoView）兜底——不靠按钮自己的监听，在 window 捕获阶段按坐标判断点没点中红/黄/绿/时间，点中就当场执行；
// 这样即使按钮收不到 pointerup/click（被别的层或手势吃掉），只要点在它的位置上也一定生效。执行后同步开吞点击罩，补发的 click 落不到底下的悬浮条。
const TLS=new Set();function tlHit(e){if(!TLS.size)return null;const direct=e.target?.closest?.('[data-pcp=tl]');if(direct)for(const item of TLS)if(item.el===direct)return item;let x,y;const t=e.changedTouches&&e.changedTouches[0];if(t){x=t.clientX;y=t.clientY}else{x=e.clientX;y=e.clientY}if(typeof x!=='number'||typeof y!=='number')return null;for(const it of TLS){if(!it.el.isConnected){TLS.delete(it);continue}if(it.el.closest('[data-pcp=minbar]'))continue;const r=it.el.getBoundingClientRect();if(r.width&&x>=r.left-4&&x<=r.right+4&&y>=r.top-4&&y<=r.bottom+4)return it}return null}
let draggingFloat=false;
window.addEventListener('pointerdown',e=>{
  draggingFloat=false;
  if(e.isTrusted&&e.isPrimary&&e.button===0&&e.target.closest?.('[data-pcp=minbar],[data-pcp=btn]'))window.__pcpTlAt=0;
},true);
function tlCatch(e){
  if(draggingFloat&&!(e.type==='click'&&e.detail===0)){
    if(e.type==='click'&&e.target.closest?.('[data-pcp=fbar]')){e.preventDefault();e.stopImmediatePropagation()}
    return;
  }
  if(e.type==='pointerup'&&e.pointerType==='mouse')return;
  const it=tlHit(e);if(!it)return;e.stopPropagation();e.stopImmediatePropagation();if(e.cancelable)e.preventDefault();it.run()}
for(const k of ['pointerup','touchend','click'])window.addEventListener(k,tlCatch,{capture:true,passive:false});
function tlRun(fn){let fired=0;return ()=>{if(Date.now()-fired<700)return;fired=Date.now();window.__pcpTlAt=Date.now();tlShield();try{fn()}catch(err){console.warn('[PC planner titlebar]',err)}}}
function btnMk(color,title,fn,glyph){const b=document.createElement('button');b.type='button';b.title=title;b.setAttribute('aria-label',title);b.setAttribute('data-pcp','tl');
  Object.assign(b.style,{width:'44px',height:'44px',minWidth:'44px',position:'relative',zIndex:'2',border:'0',margin:'0',padding:'0',background:'transparent',display:'inline-flex',alignItems:'center',justifyContent:'center',cursor:'pointer',touchAction:'manipulation',flex:'none',WebkitTapHighlightColor:'transparent'});
  const dot=document.createElement('span');Object.assign(dot.style,{width:'27px',height:'27px',borderRadius:'50%',background:color,boxShadow:'inset 0 0 0 1px rgba(0,0,0,.25),0 1px 2px rgba(0,0,0,.35)',display:'flex',alignItems:'center',justifyContent:'center',font:'900 17px/1 -apple-system,sans-serif',color:'rgba(60,0,0,.75)',transition:'transform .08s',pointerEvents:'none'});dot.style.setProperty('background',color,'important');dot.textContent=glyph||'';b.appendChild(dot);
  const run=tlRun(fn);TLS.add({el:b,run});
  const stop=e=>{e.stopPropagation()};
  b.addEventListener('pointerdown',e=>{e.stopPropagation();dot.style.transform='scale(.82)'});
  b.addEventListener('pointerup',e=>{e.stopPropagation();dot.style.transform='';if(e.pointerType&&e.pointerType!=='mouse'){e.preventDefault();run()}});b.addEventListener('touchend',e=>{e.stopPropagation();if(e.cancelable)e.preventDefault();dot.style.transform='';run()},{passive:false});
  b.addEventListener('pointercancel',()=>{dot.style.transform=''});b.addEventListener('touchstart',stop,{passive:true});b.addEventListener('mousedown',stop);
  b.addEventListener('click',e=>{e.stopPropagation();e.preventDefault();run()});return b}
let tbTimer=0;function dropFloatUI(){TLS.clear();if(tbTimer){clearInterval(tbTimer);tbTimer=0}for(const x of [tb,gr])if(x)x.remove();tb=gr=null}
function ensureFloatUI(){if(tb)return;
  tb=document.createElement('div');tb.setAttribute('data-pcp','fbar');
  Object.assign(tb.style,{position:'fixed',zIndex:2147483647,height:TB+'px',display:'flex',alignItems:'center',gap:'6px',padding:'0 6px 0 12px',boxSizing:'border-box',
    background:'#1b2332',color:'#e8ecff',font:'bold 14px sans-serif',borderRadius:'14px 14px 0 0',border:'1px solid #3d5aa8',borderBottom:'0',touchAction:'none',userSelect:'none',cursor:'move'});
  const t=document.createElement('span');t.textContent='';t.title='拖动贴边 · 继续外推收起';Object.assign(t.style,{height:'5px',maxWidth:'64px',borderRadius:'5px',background:'#8295ad',margin:'0 auto'});t.style.flex='1';t.style.whiteSpace='nowrap';t.style.overflow='hidden';t.style.textOverflow='ellipsis';
  // 0.2.9.14：展开的规划器窗口标题栏上也放一个北京时间时钟（规划器打开时悬浮条会隐藏，时钟不能跟着消失）
  const tbClock=document.createElement('span');tbClock.setAttribute('data-pcp','tbclock');
  Object.assign(tbClock.style,{flex:'none',font:'700 15px/1.2 sans-serif',color:'#e6efff',padding:'6px 8px',fontVariantNumeric:'tabular-nums'});
  const tbTick=()=>{try{const s=PCR.HM(Date.now());if(tbClock.textContent!==s)tbClock.textContent=s}catch(e){}};tbTick();tbTimer=setInterval(tbTick,10000);
  const lights=document.createElement('span');lights.setAttribute('data-pcp','lights');Object.assign(lights.style,{display:'inline-flex',alignItems:'center',gap:'0',flex:'none',marginRight:'4px'});
  lights.append(btnMk('#ff5f56','关闭并缩到最小',()=>{close();try{window.__pcpSetMini&&window.__pcpSetMini(true)}catch(_){}},'×'),btnMk('#ffbd2e','变成悬浮条（HUD）',()=>{collapse();try{window.__pcpSetMini&&window.__pcpSetMini(false)}catch(_){}},'−'),btnMk('#27c93f','窗口 / 铺满切换',()=>{/* 0.4.23：按现在实际看到的样子切：浮窗 → 铺满，铺满 → 浮窗（不再被 below 模式卡住） */const isFloat=PREF.float!==false&&PREF.mode!=='below';if(isFloat){PREF.float=false}else{PREF.float=true;if(PREF.mode==='below'){PREF.mode='side';if(PREF.widthPct>=99)PREF.widthPct=42}}stSet({pcpPref:{...PREF}});layout()},'+'));
  tb.style.padding='0 8px 0 4px';tb.append(lights,t,tbClock);
  // 0.4.18：点标题栏上的时间也能缩回悬浮条（主人要的兜底）
  tbClock.title='点时间缩回悬浮条';tbClock.setAttribute('role','button');tbClock.style.cursor='pointer';tbClock.style.touchAction='manipulation';tbClock.addEventListener('pointerdown',e=>e.stopPropagation());{const runC=tlRun(()=>{collapse();try{window.__pcpSetMini&&window.__pcpSetMini(false)}catch(_){}});TLS.add({el:tbClock,run:runC})}
  gr=document.createElement('div');
  gr.dataset.pcp='grip-r';gr.tabIndex=0;
  gr.title='拖动调整大小 · 双击复位';
  gr.setAttribute('aria-label','调整窗口大小，方向键微调，回车复位');
  gr.setAttribute('role','button');
  gr.append(document.createElement('i'));
  const persist=()=>{layout();stSet({pcpPref:{...PREF}})};
  function resetCard(){
    Object.assign(PREF,{fx:null,fy:null,fw:null,fh:null,edgeX:'',edgeY:''});
    persist();
  }
  gr.addEventListener('dblclick',resetCard);
  gr.addEventListener('keydown',e=>{
    if(e.key==='Enter'||e.key===' '){e.preventDefault();resetCard();return}
    if(!e.key.startsWith('Arrow'))return;
    e.preventDefault();e.stopPropagation();
    const step=e.shiftKey?32:8;
    const {x,y,w,h}=cardBox(),v=view();
    const dx=e.key==='ArrowLeft'?-step:e.key==='ArrowRight'?step:0;
    const dy=e.key==='ArrowUp'?-step:e.key==='ArrowDown'?step:0;
    resizeCard({x,y,w,h},dx,dy,v);persist();
  });
  function resizeCard(box,dx,dy,v){
    const {x,y,w,h}=box;
    Object.assign(PREF,{edgeX:'',edgeY:'',fx:x,fy:y,
      fw:clampN(w+dx,MINW,v.w-x),fh:clampN(h+dy,MINH,v.h-y-TB)});
  }
  let drag=null;
  function attach(el,moving){
    el.addEventListener('pointerdown',e=>{
      if(drag||e.button!==0||e.isPrimary===false||PREF.float===false||PREF.mode==='below'||
        e.target.closest?.('button,[data-pcp=lights],[data-pcp=tbclock]'))return;
      try{el.setPointerCapture?.(e.pointerId)}catch(_){return}
      const {fx,fy,fw,fh,edgeX,edgeY}=PREF;
      drag={id:e.pointerId,x:e.clientX,y:e.clientY,box:cardBox(),restore:{fx,fy,fw,fh,edgeX,edgeY}};
      e.preventDefault();
    });
    function apply(e){
      const d=drag,dx=e.clientX-d.x,dy=e.clientY-d.y;
      if(!d.active&&Math.abs(dx)+Math.abs(dy)<4)return;
      draggingFloat=d.active=true;
      const v=view(),box=d.box;
      if(!moving){resizeCard(box,dx,dy,v);return}
      const x=box.x+dx,y=box.y+dy,maxX=v.w-box.w,maxY=v.h-box.h-TB;
      const near=(pos,max,delta)=>Math.abs(pos-max)<Math.abs(pos)||pos===max/2&&delta>0;
      PREF.fx=x;PREF.fy=y;
      PREF.edgeX=Math.min(x,maxX-x)<=SNAP_GAP?(near(x,maxX,dx)?'r':'l'):'';
      PREF.edgeY=Math.min(y,maxY-y)<=SNAP_GAP?(near(y,maxY,dy)?'b':'t'):'';
      d.fold=Math.abs(dx)>Math.abs(dy)&&Math.abs(dx)>=PUSH&&
        (dx<0?x<=-PUSH:x>=maxX+PUSH);
      tb.dataset.edge=d.fold?'fold':PREF.edgeX||PREF.edgeY?'snap':'';
    }
    el.addEventListener('pointermove',e=>{
      if(!drag||e.pointerId!==drag.id)return;
      apply(e);
      if(!drag.frame)drag.frame=window.requestAnimationFrame(()=>{
        if(drag&&tb&&fr){drag.frame=0;floatLayout()}
      });
      e.preventDefault();
    });
    function finish(e){
      if(!drag||e.pointerId!==drag.id||!tb||!fr)return;
      const d=drag;
      if(d.frame)window.cancelAnimationFrame(d.frame);
      if(e.type==='pointerup')apply(e);
      drag=null;delete tb.dataset.edge;
      if(e.type!=='pointerup'){Object.assign(PREF,d.restore);layout();return}
      if(!d.active)return;
      if(d.fold){
        const {y}=cardBox(),side=PREF.edgeX;
        Object.assign(PREF,d.restore,{ball:true,ballSide:side,ballY:y+4,preX:d.box.x,preY:d.box.y});
        collapse();showBall();
      }
      persist();
    }
    for(const event of ['pointerup','pointercancel','lostpointercapture'])el.addEventListener(event,finish);
  }
  attach(tb,true);attach(gr,false);
  document.documentElement.append(tb,gr);
}
const MINW=280,MINH=210,SNAP_GAP=12,PUSH=58,BALL=52,GRIP=42;
// Keep requested dimensions separate from the current viewport. Opening
// the keyboard or rotating a phone must not overwrite the saved dimensions.
function cardBox(){
  const {w:vw,h:vh}=view(),capW=Math.max(1,vw-(vw<=430?8:0)),capH=Math.max(1,vh-TB);
  const w=clampN(PREF.fw??Math.min(500,Math.round(vw*.92)),MINW,capW);
  const h=clampN(PREF.fh??Math.round(vh*.66),MINH,capH);
  const x=PREF.edgeX==='l'?0:PREF.edgeX==='r'?vw-w:clampN(PREF.fx??Math.round((vw-w)/2),0,vw-w);
  const y=PREF.edgeY==='t'?0:PREF.edgeY==='b'?capH-h:clampN(PREF.fy??Math.round(vh*.11),0,capH-h);
  return {x,y,w,h};
}
let ball=null,ballBadge=null,ballN=0;
function ensureBall(){if(ball)return ball;ball=document.createElement('div');ball.setAttribute('data-pcp','ball');ball.title='打开规划器';ball.tabIndex=0;ball.setAttribute('role','button');
  ball.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();unBall()}});
  Object.assign(ball.style,{position:'fixed',width:BALL+'px',height:BALL+'px',borderRadius:'50%',zIndex:2147483647,display:'none',boxSizing:'border-box',
    background:'radial-gradient(circle at 35% 30%,#4a6fd0,#1b2548 70%)',border:'3px solid #6ab0ff',boxShadow:'0 4px 14px #000b,inset 0 2px 0 #ffffff33',
    touchAction:'none',userSelect:'none',cursor:'pointer',transition:'left .22s ease,right .22s ease,top .08s linear,opacity .2s'});
  const im=document.createElement('img');im.src=B.runtime.getURL('icon-48.png');im.alt='';Object.assign(im.style,{position:'absolute',left:'50%',top:'50%',width:'44px',height:'44px',transform:'translate(-50%,-50%)',pointerEvents:'none',imageRendering:'pixelated'});
  ballBadge=document.createElement('span');Object.assign(ballBadge.style,{position:'absolute',top:'-4px',minWidth:'20px',height:'20px',padding:'0 5px',boxSizing:'border-box',borderRadius:'10px',background:'#ff5a5a',color:'#fff',font:'bold 12px/20px sans-serif',textAlign:'center',display:'none',pointerEvents:'none',boxShadow:'0 1px 4px #0008'});
  ball.append(im,ballBadge);
  let st=null;
  ball.addEventListener('pointerdown',e=>{st={x:e.clientX,y:e.clientY,by:PREF.ballY||100,moved:false};try{ball.setPointerCapture(e.pointerId)}catch(x){}e.preventDefault();e.stopPropagation()});
  ball.addEventListener('pointermove',e=>{if(!st)return;const dx=e.clientX-st.x,dy=e.clientY-st.y;if(Math.abs(dx)+Math.abs(dy)>6)st.moved=true;
    const away=PREF.ballSide==='l'?dx>60:dx<-60;
    if(away){draggingFloat=true;PREF.edgeX=PREF.edgeY='';const {w:vw,h:vh}=view();const w=PREF.fw||Math.min(vw-16,420);PREF.fx=clampN(e.clientX-w/2,0,Math.max(0,vw-w));PREF.fy=clampN(e.clientY-TB/2,0,Math.max(0,vh-TB-MINH));st=null;unBall();return}
    const {h:vh}=view();PREF.ballY=clampN(st.by+dy,6,vh-BALL-6);ball.style.top=PREF.ballY+'px';e.preventDefault()});
  const up=e=>{if(!st)return;const s0=st;st=null;if(!s0.moved){draggingFloat=true;PREF.fx=PREF.preX!=null?PREF.preX:PREF.fx;PREF.fy=PREF.preY!=null?PREF.preY:PREF.fy;unBall()}else stSet({pcpPref:{...PREF}})};
  // The restored titlebar may occupy the exact touch coordinates of the
  // ball. Suppress the compatibility click before it closes the new panel.
  ball.addEventListener('touchend',e=>{if(e.cancelable)e.preventDefault()},{passive:false});
  ball.addEventListener('pointerup',up);ball.addEventListener('pointercancel',()=>{st=null});ball.addEventListener('click',e=>{e.stopPropagation();if(e.detail===0&&PREF.ball)unBall()});
  document.documentElement.appendChild(ball);return ball}
function paintBallBadge(){if(!ballBadge)return;ballBadge.style.display=ballN?'block':'none';ballBadge.textContent=ballN;ballBadge.style.left=PREF.ballSide==='l'?'auto':'-4px';ballBadge.style.right=PREF.ballSide==='l'?'-4px':'auto'}
function showBall(){const b=ensureBall();const {w:vw,h:vh}=view();const y=clampN(PREF.ballY!=null?PREF.ballY:Math.round(vh*.4),6,vh-BALL-6);PREF.ballY=y;
  const was=b.style.display!=='none';b.style.display='block';b.style.top=y+'px';
  if(PREF.ballSide==='l'){b.style.left='-6px';b.style.right='auto'}else{b.style.left=(vw-BALL+6)+'px';b.style.right='auto'}
  paintBallBadge();if(!was){try{b.animate([{transform:'scale(.3)',opacity:0},{transform:'scale(1.12)',opacity:1,offset:.7},{transform:'scale(1)',opacity:1}],{duration:260,easing:'ease-out'})}catch(e){}}
  setLabel('规划');placeBtn(false)}
function hideBall(){if(ball)ball.style.display='none'}
function unBall(){setLabel('关闭');PREF.ball=false;stSet({pcpPref:{...PREF}});hideBall();if(!fr)open(true);else{layout();try{for(const x of [fr,tb])x&&x.animate([{opacity:0,transform:'scale(.96)'},{opacity:1,transform:'none'}],{duration:200,easing:'ease-out'})}catch(e){}}placeBtn(false)}
window.__pcpBallN=n=>{ballN=n|0;paintBallBadge()};
function floatLayout(){ensureFloatUI();const fl=PREF.float!==false&&PREF.mode!=='below';
  if(fl&&PREF.ball&&!col){fr.style.display='none';tb.style.display=gr.style.display='none';showBall();return}
  hideBall();
  if(col){fr.style.display='none';tb.style.display=gr.style.display='none';return}
  fr.style.display='block';tb.style.display='flex';
  if(!fl){gr.style.display='none';tb.style.cursor='default';
    Object.assign(tb.style,{left:'0',top:'0',width:'100%',borderRadius:'0',border:'0'});
    Object.assign(fr.style,{position:'fixed',left:'0',right:'auto',top:TB+'px',width:'100%',height:`calc(100% - ${TB}px)`,borderRadius:'0',boxShadow:'none',border:'0'});return}
  tb.style.cursor='move';gr.style.display='block';tb.style.borderRadius='14px 14px 0 0';tb.style.border='1px solid #3d5aa8';tb.style.borderBottom='0';
  const {x,y,w,h}=cardBox();
  Object.assign(tb.style,{left:x+'px',top:y+'px',width:w+'px'});
  Object.assign(fr.style,{position:'fixed',left:x+'px',right:'auto',top:(y+TB)+'px',width:w+'px',height:h+'px',borderRadius:'0 0 14px 14px',border:'1px solid #3d5aa8',borderTop:'0',boxShadow:'0 8px 28px #000c',boxSizing:'border-box'});
  gr.style.left=(x+w-GRIP)+'px';gr.style.top=(y+TB+h-GRIP)+'px'}
const T_=f=>{try{f()}catch(e){try{console.warn('[PC planner close]',e)}catch(_){}}};
/* 0.4.23：先把面板、标题栏、拖角、拖动条从页面上拿掉并清空引用，后面任何一步出错都不会再让窗口关不掉 */
function rmPanelDom(){T_(()=>{TLS.clear()});for(const x of [fr,tb,gr,handle])T_(()=>{x&&x.remove()});T_(()=>{for(const e of document.querySelectorAll('iframe[data-pcp=panel],[data-pcp=fbar],[data-pcp=grip-l],[data-pcp=grip-r],[data-pcp=handle]'))e.remove()});fr=tb=gr=handle=null;if(tbTimer){T_(()=>clearInterval(tbTimer));tbTimer=0}}
function collapse(){/* 0.4.17：不再因为 fr 为空就直接返回；0.4.23：先拆界面再做清理，每步隔离 */rmPanelDom();col=true;T_(()=>setPanelActive(false));T_(dropFloatUI);T_(hideBall);T_(()=>sheetObs.disconnect());T_(restoreMQ);T_(()=>{sty.textContent=''});T_(()=>banner(1));T_(()=>placeBtn(false));T_(()=>setLabel('规划'));T_(nudge);const rf=()=>{try{window.__pcpBarRefresh&&window.__pcpBarRefresh()}catch(e){}};rf();window.setTimeout(rf,1400)}
function expand(){if(!fr){col=false;open(true);return}setPanelActive(true);col=false;layout();placeBtn(false);setLabel('关闭');try{window.__pcpBarRefresh&&window.__pcpBarRefresh()}catch(e){}}
function banner(f){if(!window.__pcpBar)return;const b=window.__pcpBar;b.style.left=(f*50)+'%';b.style.maxWidth='min(560px,'+(f*94)+'vw)'}
let raf=0;const relayout=()=>{cancelAnimationFrame(raf);raf=requestAnimationFrame(layout)};
onWin('resize',()=>{if(nudging)return;relayout()});onWin('orientationchange',relayout);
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

function open(force){if(Date.now()-(window.__pcpTlAt||0)<1300)return;if(saving110())setAFK(false);/* 0.4.18：刚点了缩小/关闭的 1.3 秒内任何入口都不准重新打开（防点击穿透） */if(fr&&!fr.isConnected)fr=null;if(paused){try{setPaused(false)}catch(_){}}try{col=false;if(PREF.ball){PREF.ball=false;stSet({pcpPref:{...PREF}})}hideBall()}catch(_){}/* 0.4.9: paused -> auto resume, then open panel */if(!force&&Date.now()<(window.__pcpResettingUntil||0))return;if(fr){if(col)expand();try{if(window.__pcpOpenJump){const j=window.__pcpOpenJump;window.__pcpOpenJump='';setTimeout(()=>{try{fr.contentWindow&&fr.contentWindow.postMessage({pcp:'jump',to:j},'*')}catch(_){}},400)}}catch(_){}return}try{setPanelActive(true)}catch(_){}col=false;try{read('点了规划')}catch(_){}fr=document.createElement('iframe');fr.setAttribute('data-pcp','panel');const jmp=window.__pcpOpenJump?('&jump='+encodeURIComponent(window.__pcpOpenJump)):'';window.__pcpOpenJump='';fr.src=B.runtime.getURL('planner.html')+'?embed=1&tk='+PCP_TK+'&v='+encodeURIComponent(B.runtime.getManifest().version)+jmp;
  Object.assign(fr.style,{position:'fixed',top:'0',right:'0',height:'100%',zIndex:2147483646,border:'0',background:'#12141c'});
  fr.addEventListener('load',tellChrome);document.documentElement.appendChild(fr);try{mkHandle()}catch(_){}try{setLabel('关闭')}catch(_){}try{sheetObs.observe(document.head||document.documentElement,{childList:true})}catch(e){}try{layout()}catch(_){}try{window.__pcpPlaceReset&&window.__pcpPlaceReset()}catch(_){}try{window.__pcpBarRefresh&&window.__pcpBarRefresh()}catch(_){}}
function close(){rmPanelDom();col=false;T_(()=>setPanelActive(false));T_(dropFloatUI);T_(()=>{if(PREF.ball){PREF.ball=false;stSet({pcpPref:{...PREF}})}});T_(hideBall);T_(()=>{sty.textContent=''});T_(restoreMQ);T_(()=>sheetObs.disconnect());T_(()=>setLabel('规划'));T_(()=>banner(1));T_(()=>placeBtn(false));T_(nudge);T_(()=>{window.__pcpBarRefresh&&window.__pcpBarRefresh()})}
window.__pcpCloseForPause=()=>{close()};
btn.addEventListener('click',e=>{const f=!!(e&&e.isTrusted);if(Date.now()-(window.__pcpTlAt||0)<1300)return;if(!f&&Date.now()<(window.__pcpResettingUntil||0))return;if(fr&&!fr.isConnected)fr=null;if(PREF.ball)unBall();else if(fr&&col)expand();else fr?close():open(true)});
function placeBtn(){btn.hidden=!!(fr&&!col&&fr.style.display!=='none')}

const afkBtn=document.createElement('button');afkBtn.setAttribute('data-pcp','afk');afkBtn.type='button';
afkBtn.setAttribute('role','switch');
afkBtn.textContent='省电值守';
afkBtn.append(document.createElement('i'));
function paintAFK(){
  afkBtn.setAttribute('aria-checked',String(saving110()));
  afkBtn.firstChild.nodeValue=economy110?'省电挂机':'省电值守';
  document.documentElement.classList.toggle('pcp-night',saving110()&&!paused);
  afkBtn.title=economy110?'省电挂机中，继续刷石和锁闪，暂停战斗模拟。点按退出省电':
    pureAFK?'锁闪值守中，点按退出后可设置重置':'先开自动重置或轮班再点，省电时继续执行。空闲时仅值守锁闪与更新';
  afkBtn.setAttribute('aria-label',afkBtn.title);
}
function setAFK(on){
  if(saving110()===on)return;
  if(economy110||on&&economyWork110()){
    economy110=on;
    if(on)try{(globalThis.browser||globalThis.chrome)?.runtime.sendMessage({pcp:'stop-tab-simulations'})?.catch?.(()=>{})}catch(_){}
    try{if(on)sessionStorage.setItem('pcp.afk','active');else sessionStorage.removeItem('pcp.afk')}catch(_){}
    sampleNight(Date.now(),!on);
    if(on&&fr)close();
    paintAFK();
    // pcp-afk cancels pending navigation. Economy never sends that event,
    // clears an in-flight save or asks a running reset to stop.
    window.dispatchEvent(new CustomEvent('pcp-economy110',{detail:on}));
    if(!on&&!paused)offerSave('economy-end',true);
    window.__pcpBarRefresh?.();
    return;
  }
  pureAFK=on;sampleNight(Date.now(),!on);
  try{sessionStorage.setItem('pcp.afk',on?'1':'0');}catch(_){}
  if(on){
    if(fr)close();
    try{(globalThis.browser||globalThis.chrome).runtime.sendMessage({pcp:'stop-tab-simulations'})?.catch?.(()=>{})}catch(_){}
    stopScheduler();obsEach('suspend');window.__pcpStopFarm?.();

  }else{obsEach('resume');startScheduler()}
  invalidateSave();saveSnapshot=null;saveObject=null;
  paintAFK();window.dispatchEvent(new CustomEvent('pcp-afk',{detail:on}));
  if(!paused)offerSave('mode',true);
  window.__pcpBarRefresh?.();
  if(!pureAFK){PERF.until=0;try{window.__pcpFarmTick&&window.__pcpFarmTick()}catch(_){}for(const f of MEMSUB)try{f({pcpSnap:true,pcpRem:true})}catch(_){}try{window.__pcpBarRefresh&&window.__pcpBarRefresh();window.__pcpRouteReady&&window.__pcpRouteReady()}catch(_){}}}
afkBtn.addEventListener('click',()=>setAFK(!saving110()));paintAFK();
// Both controls belong to the HUD, even after a panel close or resize.
window.__pcpMountTools=host=>host.append(btn,afkBtn);

stGet('pcpPref').then(o=>{if(o.pcpPref){PREF={...PREF,...o.pcpPref};if(o.pcpPref.width&&!o.pcpPref.widthPct){const map={40:40,50:50,60:60,100:100};PREF.widthPct=map[String(o.pcpPref.width)]||42}if(PREF.widthPct>=99)PREF.mode='below'}layout();if(PREF.ball&&!fr&&PREF.float!==false&&!PREF.docked){showBall()}});
try{window.__pcpOnCh((c,a)=>{if(a==='local'&&c.pcpPref&&c.pcpPref.newValue){PREF={...PREF,...c.pcpPref.newValue};layout()}})}catch(e){}


// 0.4.26/0.4.27：持久野生异色锁 + 多期队列（跨通关、手动重置、切章、其他玩法、关面板、刷新页面持久化；平时自由行动，临点强行接管，结算/错过自动切下一期）
const WL_LS_KEY='pcp-wild-lock',WL_QUEUE_LS_KEY='pcp-wild-lock-queue',WL_NOTICE_LS_KEY='pcp-wild-lock-notice',WL_MARGIN=12;
let wildLock=null,wildLockQueue={v:1,updatedAt:0,items:[]},wildLockNotice=null,wildLockRec=null,wildData=null,wildSpecies=null,wildNav=false,wildLast=0,wlWriteSig='',wlChMap=null,wlLastTickSig='',wlHandoffSig='';
const wlStats={ticks:0,skips:0,reconciles:0,driftChecks:0};
const wlFindCh=(ci,reg,label)=>{if(!wildData||!Array.isArray(wildData.ch))return null;if(!wlChMap){wlChMap=new Map();for(const c of wildData.ch)if(c&&Number.isInteger(c.i))wlChMap.set(c.i,c)}return wlChMap.get(ci)||(reg&&label?wildData.ch.find(c=>c.reg===reg&&c.label===label):null)||null};

try{
  let l0=null,q0=null;
  const s0=localStorage.getItem(WL_LS_KEY);if(s0){const p=JSON.parse(s0);if(p&&Number.isInteger(+p.ci)&&Number.isInteger(+p.at)&&typeof p.nm==='string')l0=p}
  const sq0=localStorage.getItem(WL_QUEUE_LS_KEY);if(sq0){const p=JSON.parse(sq0);if(p&&(Array.isArray(p)||Array.isArray(p.items)))q0=p}
  wildLockQueue=PCP.wildLockQueueNormalize?PCP.wildLockQueueNormalize(q0,wildData,saveSnapshot,l0):{v:1,updatedAt:0,items:l0?[l0]:[]};
  wildLock=PCP.wildLockQueueActive?PCP.wildLockQueueActive(wildLockQueue):(wildLockQueue.items[0]||null);
}catch(_){}
try{const n0=localStorage.getItem(WL_NOTICE_LS_KEY);if(n0){const p=JSON.parse(n0);if(p&&p.msg)wildLockNotice=PCP.captureNotice(p)}}catch(_){}
let huntRates=null,huntEvo=null;
Promise.all([loadDataOnce('wild'),loadDataOnce('species'),loadDataOnce('capture').catch(()=>null),loadDataOnce('evo').catch(()=>null)]).then(([w,sp,rates,evo])=>{huntRates=rates;huntEvo=evo;wildData=w;wildSpecies=sp;wlChMap=null;wlLastTickSig='';wlHandoffSig='';if(wildLockQueue&&wildLockQueue.items.length){wildLockQueue=PCP.wildLockQueueNormalize(wildLockQueue,wildData,saveSnapshot);wildLock=PCP.wildLockQueueActive(wildLockQueue);syncWatch();if(wildLock)wildLockTick()}else if(wildLock){wildLockQueue=PCP.wildLockQueueNormalize(null,wildData,saveSnapshot,wildLock);wildLock=PCP.wildLockQueueActive(wildLockQueue);syncWatch();if(wildLock)wildLockTick()};huntTick();if(typeof refreshDex216==='function')refreshDex216();if(typeof refreshMap216==='function')refreshMap216()}).catch(()=>{});
const rawSleep=ms=>new Promise(r=>window.setTimeout(r,ms));
function syncWildLockToPanel(msgOverride){
  if(typeof refreshDex216==='function')refreshDex216();if(typeof refreshMap216==='function')refreshMap216();
  try{
    const cw=fr&&fr.contentWindow;if(!cw)return;
    const msg=msgOverride||(wildLockRec&&wildLockRec.panelText)||(wildLockRec&&wildLockRec.hudText)||'';
    cw.postMessage({pcp:'wild-lock-sync',tk:PCP_TK,lock:wildLock,queue:wildLockQueue,rec:wildLockRec,notice:wildLockNotice,msg},'*');
    if(msg||!wildLock)cw.postMessage({pcp:'wild-lock-status',tk:PCP_TK,msg:msg||(wildLockNotice&&wildLockNotice.msg)||'',done:!wildLock,notice:wildLockNotice,queue:wildLockQueue},'*');
  }catch(_){}
}
window.__pcpWildSyncPanel=()=>{syncWildLockToPanel();huntSync()};
function persistWildLockQueue(nextQueue,opts){
  opts=opts||{};
  const normQ=PCP.wildLockQueueNormalize(nextQueue,wildData,saveSnapshot);
  const ts=opts.keepTimestamp&&normQ.updatedAt>0?normQ.updatedAt:Math.max(Date.now(),(wildLockQueue&&wildLockQueue.updatedAt||0)+1);
  normQ.updatedAt=ts;
  if(opts.clearNotice&&!opts.keepTimestamp)normQ.edit31=Math.max(ts,(wildLockQueue.edit31||0)+1);
  const active=PCP.wildLockQueueActive(normQ);
  if(active&&!opts.keepTimestamp)active.updatedAt=ts;
  if(active?.uid!==wildLock?.uid||active?.at!==wildLock?.at||active?.id!==wildLock?.id||active?.formId!==wildLock?.formId)wildLockRec=null;
  wildLockQueue=normQ;
  wildLock=active;syncWatch();
  wlLastTickSig='';wlHandoffSig='';
  if(opts.rec!==undefined)wildLockRec=opts.rec;
  else if(!active)wildLockRec=null;
  if(!active)stopWildFastTimer();
  try{
    localStorage.setItem(WL_QUEUE_LS_KEY,JSON.stringify(wildLockQueue));
    if(active)localStorage.setItem(WL_LS_KEY,JSON.stringify(active));
    else localStorage.removeItem(WL_LS_KEY);
  }catch(_){}
  const bag={pcpWildLockQueue:wildLockQueue,pcpWildLock:active};
  if(opts.clearNotice){wildLockNotice=null;try{localStorage.removeItem(WL_NOTICE_LS_KEY)}catch(_){};bag.pcpWildLockNotice=null}
  else if(opts.notice){wildLockNotice=opts.notice;try{localStorage.setItem(WL_NOTICE_LS_KEY,JSON.stringify(opts.notice))}catch(_){};bag.pcpWildLockNotice=opts.notice}
  wlWriteSig=JSON.stringify([wildLockQueue,wildLock,wildLockNotice]);
  stSet(bag);
  syncWildLockToPanel(opts.msg);
  try{window.__pcpBarRefresh&&window.__pcpBarRefresh()}catch(_){}
}
function persistWildLock(nextLock,opts){
  opts=opts||{};
  const ts=Math.max(Date.now(),(wildLockQueue&&wildLockQueue.updatedAt||0)+1);
  const q=nextLock?{v:1,updatedAt:ts,items:[nextLock]}:{v:1,updatedAt:ts,items:[]};
  persistWildLockQueue(q,opts);
}
function dismissWildLockNotice(){
  wildLockNotice=null;
  try{localStorage.removeItem(WL_NOTICE_LS_KEY)}catch(_){}
  wlWriteSig=JSON.stringify([wildLockQueue,wildLock,wildLockNotice]);
  stSet({pcpWildLockNotice:null});
  syncWildLockToPanel();
  try{window.__pcpBarRefresh&&window.__pcpBarRefresh()}catch(_){}
}
let queueReady=false;
stGet(['pcpWildLockQueue','pcpWildLock','pcpWildLockNotice']).then(o=>{
  o=o||{};
  const sl=o.pcpWildLock&&Number.isInteger(+o.pcpWildLock.ci)&&Number.isInteger(+o.pcpWildLock.at)&&typeof o.pcpWildLock.nm==='string'?o.pcpWildLock:null;
  const hasSq=o.pcpWildLockQueue&&typeof o.pcpWildLockQueue==='object'&&(Array.isArray(o.pcpWildLockQueue)||Array.isArray(o.pcpWildLockQueue.items));
  const stQ=hasSq?PCP.wildLockQueueNormalize(o.pcpWildLockQueue,wildData,saveSnapshot,sl):(sl?PCP.wildLockQueueNormalize(null,wildData,saveSnapshot,sl):null);
  const lsHas=!!(wildLockQueue&&(wildLockQueue.updatedAt>0||wildLockQueue.items.length>0));
  if(stQ&&(!lsHas||PCP.wildQueueOrder31(stQ,wildLockQueue)>=0)){
    wildLockQueue=stQ;
    wildLock=PCP.wildLockQueueActive(wildLockQueue);syncWatch();
    try{
      localStorage.setItem(WL_QUEUE_LS_KEY,JSON.stringify(wildLockQueue));
      if(wildLock)localStorage.setItem(WL_LS_KEY,JSON.stringify(wildLock));
      else localStorage.removeItem(WL_LS_KEY);
    }catch(_){}
  }else if(lsHas&&(!stQ||PCP.wildQueueOrder31(wildLockQueue,stQ)>0)){
    stSet({pcpWildLockQueue:wildLockQueue,pcpWildLock:wildLock});
  }
  if((!stQ||PCP.wildQueueOrder31(stQ,wildLockQueue)>=0)&&o.pcpWildLockNotice&&o.pcpWildLockNotice.msg&&(!wildLockNotice||(+o.pcpWildLockNotice.at||0)>=(+wildLockNotice.at||0))){
    wildLockNotice=PCP.captureNotice(o.pcpWildLockNotice);
    try{localStorage.setItem(WL_NOTICE_LS_KEY,JSON.stringify(wildLockNotice))}catch(_){}
  }
  wlWriteSig=JSON.stringify([wildLockQueue,wildLock,wildLockNotice]);
  wlLastTickSig='';wlHandoffSig='';
  if(wildLock)wildLockTick();
  else{syncWildLockToPanel();try{window.__pcpBarRefresh&&window.__pcpBarRefresh()}catch(_){}}
}).catch(()=>{}).finally(()=>{queueReady=true;huntTick();if(typeof refreshDex216==='function')refreshDex216();if(typeof refreshMap216==='function')refreshMap216()});
try{window.__pcpOnCh((c,a)=>{if(a!=='local'||dead())return;if(!c.pcpWildLockQueue&&!c.pcpWildLock&&!c.pcpWildLockNotice)return;
  let nextQ=wildLockQueue;
  if(c.pcpWildLockQueue){
    const rawQ=c.pcpWildLockQueue.newValue;
    if(rawQ&&typeof rawQ==='object'){
      const cand=PCP.wildLockQueueNormalize(rawQ,wildData,saveSnapshot);
      if(PCP.wildQueueOrder31(cand,wildLockQueue)<0){
        if((cand.edit31||0)<(wildLockQueue.edit31||0)||(cand.closed31||0)<(wildLockQueue.closed31||0)){
          stGet('pcpWildLockQueue').then(o=>{
            const disk=o?.pcpWildLockQueue;
            if(disk&&PCP.wildQueueOrder31(disk,wildLockQueue)<0&&!dead()&&tabOwner.tick())
              stSet({pcpWildLockQueue:wildLockQueue,pcpWildLock:wildLock,pcpWildLockNotice:wildLockNotice||null});
          }).catch(()=>{});
        }
        return;
      }
      nextQ=cand;
    }
  }else if(c.pcpWildLock&&!wildLockQueue.updatedAt&&!wildLockQueue.items.length){
    const nl=c.pcpWildLock.newValue;
    if(nl&&Number.isInteger(+nl.ci)&&Number.isInteger(+nl.at)&&typeof nl.nm==='string'){
      const added=PCP.wildLockQueueAdd(wildLockQueue,nl,wildData,saveSnapshot,{now:+nl.updatedAt||Date.now()});
      nextQ=added.queue;
    }else if(!nl&&wildLockQueue.items.length<=1){
      nextQ=PCP.wildLockQueueClear();
    }
  }
  const nextL=PCP.wildLockQueueActive(nextQ);
  const nn=c.pcpWildLockNotice?c.pcpWildLockNotice.newValue:wildLockNotice;
  const nextN=nn&&nn.msg?PCP.captureNotice(nn):null;
  const sig=JSON.stringify([nextQ,nextL||null,nextN||null]);if(sig===wlWriteSig)return;wlWriteSig=sig;
  if(nextL?.uid!==wildLock?.uid||nextL?.id!==wildLock?.id||nextL?.at!==wildLock?.at||nextL?.formId!==wildLock?.formId)wildLockRec=null;
  wildLockQueue=nextQ;
  wildLock=nextL;syncWatch();
  wildLockNotice=nextN;
  try{
    localStorage.setItem(WL_QUEUE_LS_KEY,JSON.stringify(wildLockQueue));
    if(wildLock)localStorage.setItem(WL_LS_KEY,JSON.stringify(wildLock));else localStorage.removeItem(WL_LS_KEY);
  }catch(_){}
  try{if(wildLockNotice)localStorage.setItem(WL_NOTICE_LS_KEY,JSON.stringify(wildLockNotice));else localStorage.removeItem(WL_NOTICE_LS_KEY)}catch(_){}
  if(!wildLock){wildLockRec=null;stopWildFastTimer()}
  wlLastTickSig='';wlHandoffSig='';
  wildLast=0;huntTick();wildLockTick();syncWildLockToPanel();try{window.__pcpBarRefresh&&window.__pcpBarRefresh()}catch(_){}
})}catch(_){}
function wildFresh(){return !paused&&!conflict103()&&!dead()&&saveApplied===saveSequence&&rawSave()===saveRaw&&saveSnapshot&&saveObject}
function stopWildFastTimer(){if(wildFastTimer){automation212.stop(wildFastTimer);wildFastTimer=0}}
function syncWildFastTimer(rec){
  const fast=!!(wildLock&&rec&&(rec.status==='handoff'||rec.status==='takeover')&&!paused&&!dead());
  if(fast&&!wildFastTimer){
    wildFastTimer=automation212.start('lock',250,()=>{if(dead()||paused||document.hidden||!wildLock||!tabOwner.tick()){stopWildFastTimer();return}try{if(offerSave('wild-fast',false))return}catch(_){}try{wildLockTick()}catch(_){}});
  }else if(!fast&&wildFastTimer){stopWildFastTimer()}
}
function readRawWildLive(){
  try{
    const raw=localStorage.getItem('gachamon-save-v1')||'';if(!raw)return null;
    // 复用已确认的存档。切图期间存档变化时才重新解析，避免把队员当成闪光敌人。
    const cached=raw===saveRaw&&saveApplied===saveSequence&&saveObject&&saveSnapshot;
    const state=cached?saveObject:JSON.parse(raw);
    const n=cached?saveSnapshot.wildN:state.wildN;
    if(!Number.isSafeInteger(n)||n<0||!state.adv)return null;
    const battle=state.adv.battle;
    const rw=battle?.kind==='wild'&&battle.wk===n-1;
    const rst=cached?saveSnapshot.rst:PCP.wildProgress(state);
    return {n,rw,battleShiny:!!rst?.battleShiny,rst};
  }catch(_){return null}
}
const wlShown=e=>{if(!e||!e.isConnected)return false;try{const r=e.getBoundingClientRect();if(r.width>0&&r.height>0){const cs=getComputedStyle(e);return cs.visibility!=='hidden'&&cs.display!=='none'&&+cs.opacity>0.05}}catch(_){}return !e.hidden&&e.style?.display!=='none'};
async function wlWaitDom(fn,maxMs=2200,gapMs=35){
  const t0=Date.now();
  for(;;){
    const hit=fn();if(hit)return hit;
    if(Date.now()-t0>=maxMs||dead()||paused)return null;
    await rawSleep(gapMs);
  }
}
// 安全清理会遮挡进度页/选章按钮的弹窗（绝不点多标签页弹窗 .tab-modal，绝不点前往新地区 .dp-modal .primary）
async function dismissBlockingOverlays(guard){
  for(let round=0;round<4;round++){
    if(guard&&!guard())return {blocked:true,why:'任务已取消'};
    if(conflict103())return {blocked:true,why:conflictMsg103};
    if(document.querySelector('#modal-root.open .tab-modal'))return {blocked:true,why:'检测到多标签页冲突弹窗，请先确认'};
    const pickClose=document.querySelector('#evt-pick.open [data-evt-close]');
    if(pickClose){pickClose.click();await rawSleep(80);continue}
    const modalRoot=document.querySelector('#modal-root.open');
    if(modalRoot){
      const modal=modalRoot.querySelector('.modal');
      if(!modal){modalRoot.click();await rawSleep(80);continue}
      if(modal.classList.contains('up-modal'))return {blocked:true,why:'等待游戏更新'};
      if(modal.classList.contains('hof-modal')){
        const b=modal.querySelector('.modal-actions .btn.ghost')||modal.querySelector('.modal-actions .btn.primary')||modal.querySelector('.modal-actions .btn');
        if(b){b.click();await rawSleep(100);continue}
      }else if(modal.classList.contains('dp-modal')){
        const b=modal.querySelector('.dc-x')||modal.querySelector('.modal-actions .btn.ghost');
        if(b){b.click();await rawSleep(100);continue}
      }else{
        const b=modal.querySelector('.dc-x')||modal.querySelector('.modal-actions .btn.ghost')||modal.querySelector('.modal-actions.solo .btn');
        if(b){b.click();await rawSleep(100);continue}
      }
      return {blocked:true,why:'游戏弹窗正在等待你确认，请处理后自动接管'};
    }
    break;
  }
  return {blocked:false};
}
async function wlClickMapChapter(targetCi,targetReg,actionKind,guardFn,park=false,zone87=null,team88=null,origin=null){
  const flow=window.__pcpFlow108;
  const request=flow?.begin(targetCi,actionKind,origin);
  if(flow&&!request)return {ok:false,aborted:true};
  const valid=(stage)=>!globalThis.__pcpCasinoHold164?.(wildNav&&AUTO.who==="wild"?"wild":"")&&(!request||request.allow())&&(!guardFn||guardFn(stage));
  valid.beforeRaid216=guardFn?.beforeRaid216;
  let result;
  try{
    result=await selectChapter108(targetCi,targetReg,actionKind,valid,park,zone87,team88,request);
    return result;
  }finally{request?.finish(result?.ok)}
}
async function selectChapter108(targetCi,targetReg,actionKind,guardFn,park,zone87,team88,request){
  const ov=await dismissBlockingOverlays(guardFn);if(ov.blocked)return {ok:false,aborted:!guardFn(),msg:ov.why};
  if(guardFn&&!guardFn())return {ok:false,aborted:true};
  if(!document.querySelector('#screen-map.active')){
    // Compact mobile layouts can expose only the chapter header.
    const tabs=[...document.querySelectorAll('[data-screen="map"],#chapter-btn')].filter(e=>!e.disabled&&!e.classList.contains('locked'));
    const tab=tabs.find(e=>e.id!=='chapter-btn'&&e.getClientRects().length&&wlShown(e))||tabs.find(e=>e.id==='chapter-btn')||tabs[0];
    if(!tab)return {ok:false,msg:'找不到游戏「进度」按钮'};
    tab.click();
    const readyMap=()=>document.querySelector('#screen-map.active .mp-row[data-ch], #screen-map.active .rg.open[data-rg]');
    let opened=await wlWaitDom(readyMap,2200);
    if(!opened&&!document.querySelector('#screen-map.active')&&(!guardFn||guardFn())){
      const other=tabs.find(e=>e!==tab&&e.isConnected&&wlShown(e));
      if(other){other.click();opened=await wlWaitDom(readyMap,2200)}
    }
    if(!opened)return {ok:false,msg:'游戏「进度」页未打开'};
  }
  if(guardFn&&!guardFn())return {ok:false,aborted:true};
  const rowKey=park?'L':targetCi,region=park?'kanto':targetReg;
  if(!/^[a-z0-9_-]+$/i.test(region||'')||!Number.isInteger(targetCi))return {ok:false,msg:'目标地区或章节无效'};
  const area='#screen-map.active .rg.open[data-rg="'+region+'"]';
  const visible=selector=>Array.from(document.querySelectorAll(selector)).find(el=>el.isConnected&&el.getClientRects().length&&!el.disabled&&wlShown(el));
  const regionReady=()=>visible(area+'.active');
  const ready=()=>!dead()&&!paused&&!document.hidden&&!conflict103()&&(!guardFn||guardFn());
  const regBtn=await wlWaitDom(()=>visible(area),1200);
  if(!regBtn||!ready())return {ok:false,msg:'目标地区未开放或任务已变更'};
  if(!regionReady())regBtn.click();
  const findRow=()=>regionReady()&&visible('#screen-map.active .mp-row[data-ch="'+rowKey+'"]');
  const row=await wlWaitDom(findRow,1900);
  if(!ready()||!regionReady())return {ok:false,aborted:true};
  if(!row)return {ok:false,msg:'进度页找不到目标章节'};
  if(row!==findRow()||!ready())return {ok:false,aborted:true};
  try{row.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'})}catch(_){}
  const zone105=()=>visible('#screen-map.active .mp-go[data-zone="'+zone87+'"]:not([disabled])');
  const selected105=()=>regionReady()&&visible('#screen-map.active .mp-row.sel[data-ch="'+rowKey+'"]');
  const openChapter180=()=>visible('#screen-map.active [data-ch-tab="chapter"], #screen-map.active .mp-restart[data-restart="'+targetCi+'"], #screen-map.active .mp-go[data-go="'+rowKey+'"]');
  if(!selected105()||!(actionKind==='mega87'?zone105():openChapter180()))row.click();
  if(!await wlWaitDom(()=>selected105()&&(
      visible('#screen-map.active [data-ch-tab="chapter"], #screen-map.active .mp-restart[data-restart="'+targetCi+'"], #screen-map.active .mp-go[data-go="'+rowKey+'"]')||
      actionKind==='mega87'&&(zone105()||visible('#screen-map.active [data-ch-tab="raid"]'))),1500))
    return {ok:false,msg:'未确认目标章详情，稍后重试'};
  if(guardFn&&!guardFn())return {ok:false,aborted:true};
  if(!regionReady()||!ready())return {ok:false,aborted:true};
  if(actionKind==='mega87'){
    const raidTab=visible('#screen-map.active [data-ch-tab="raid"]');
    if(raidTab&&!raidTab.classList.contains('on'))raidTab.click();
    const zoneBtn=await wlWaitDom(()=>selected105()&&zone105(),1800);
    if(!zoneBtn||!zoneBtn.getClientRects().length)return {ok:false,msg:'游戏未开放这场团战，已停止'};
    if(!team88||!fillRaid88||!guardFn())return {ok:false,msg:'未确认推荐队伍'};
    const matches=await fillRaid88(zone87,team88,guardFn);
    if(!await wlWaitDom(()=>guardFn()&&matches(),4500,125))throw Error('换队后未确认出战名单');
    const button=await wlWaitDom(()=>selected105()&&zone105(),1200);
    if(!button||!button.isConnected||!button.getClientRects().length)return {ok:false,msg:'游戏未显示对应团战入口，稍后重试'};
    if(!selected105()||!ready()||button!==zone105()||!guardFn('final')||!matches())return {ok:false,aborted:true};
    if(guardFn.beforeRaid216&&!guardFn.beforeRaid216())return {ok:false,aborted:true};
    request?.sent();button.click();return {ok:true};
  }
  const chapterTab=visible('#screen-map.active [data-ch-tab="chapter"]');
  if(chapterTab&&!chapterTab.classList.contains('on')){
    chapterTab.click();
    await wlWaitDom(()=>document.querySelector('#screen-map.active .mp-restart[data-restart="'+targetCi+'"], #screen-map.active .mp-go[data-go="'+rowKey+'"]'),1000);
  }
  const btnSel=actionKind==='restart'
    ? '#screen-map.active .mp-restart[data-restart="'+targetCi+'"]'
    : '#screen-map.active .mp-go[data-go="'+rowKey+'"]:not([disabled])';
  const button=await wlWaitDom(()=>regionReady()&&visible(btnSel),1600);
  if(park&&(!document.querySelector('#screen-map.active .rg.open.active[data-rg="kanto"]')||
     actionKind==='restart'&&!button?.matches('[data-restart="9"]')))return {ok:false,aborted:true};
  if(!button)return {ok:false,msg:'目标章节按钮不可用'};
  if(!regionReady()||button!==visible(btnSel)||!selected105()||!ready()||guardFn&&!guardFn('final'))return {ok:false,aborted:true};
  try{button.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'})}catch(_){}
  if(request&&!request.allow())return {ok:false,aborted:true};
  request?.sent();button.click();
  return {ok:true};
}
let wildPending84=false;
async function wildTakeover(lock,ch,kind,guide){
  const edit20=wildLockQueue.edit31;
  const stillSelected20=()=>edit20===wildLockQueue.edit31&&!!wildLock&&wildLock.seed===lock.seed&&
    wildLock.uid===lock.uid&&wildLock.at===lock.at&&wildLock.id===lock.id&&wildLock.formId===lock.formId&&
    wildLock.ci===lock.ci&&wildLock.reg===lock.reg&&wildLock.nm===lock.nm&&wildLock.part===lock.part;
  const reachable=()=>stillSelected20()&&Number.isInteger(saveSnapshot?.story?.unlocked)&&lock.ci<=saveSnapshot.story.unlocked;
  if(!reachable())return;
  if(wildNav||wildPending84||Date.now()-wildLast<900)return;
  // 先暂停自动重置等冲突功能，避免争抢进度页
  try{window.__pcpPauseARForWildLock&&window.__pcpPauseARForWildLock('⚡ 野生异色临点接管，已暂停自动重置')}catch(_){}
  let gotLock=autoTake('wild',12000);
  if(!gotLock){
    wildPending84=true;
    noteLockTrail(lock,saveSnapshot,'等待释放 · '+(AUTO.who==='ug-dispatch'?'地下派队':AUTO.who),Date.now(),'busy');
    try{for(let i=0;i<25&&!gotLock;i++){await rawSleep(100);if(dead()||paused||!stillSelected20())return;gotLock=autoTake('wild',12000)}}finally{wildPending84=false}
  }
  if(!gotLock){noteLockTrail(lock,saveSnapshot,'等待其他自动操作释放',Date.now(),'busy');syncWildLockToPanel('等上一次自动操作点完再切');return}
  wildNav=true;wildLast=Date.now();
  try{
    const S0=saveSnapshot;if(!S0||!S0.rst)return;
    const n0=S0.wildN,rb=S0.rst,rw0=rb.battleKind==='wild'&&rb.battleWk===n0-1;
    const inActivity=!!rb.why;
    const inTowerOrLeague=!!(saveObject?.adv?.tower||saveObject?.adv?.league||rb.why==='对战塔'||rb.why==='精英联盟');
    const needPivot=inTowerOrLeague&&rb.ch===lock.ci;
    let pivoted=false;
    const safe=(stage)=>{
      if(!control20.valid(gotLock)||!reachable()||dead()||paused||document.hidden||!stillSelected20()||
        wildLock.at!==lock.at||wildLock.ci!==ch.i||wildLock.reg!==ch.reg||wildLock.nm!==lock.nm||
        wildLock.part!==lock.part||wildLock.id!==lock.id||wildLock.formId!==lock.formId||
        saveSnapshot?.seed?.id!==S0.seed?.id||saveSnapshot?.seed?.since!==S0.seed?.since)return false;
      if(stage==='final'){
        const live=readRawWildLive();
        if(!live||live.battleShiny)return false;
        if(wildLockDrift(lock,ch)){
          noteLockTrail(lock,saveSnapshot,'确认切图时目标物种已变化',Date.now(),'drift');
          return false;
        }
        if(!inActivity&&!pivoted){
          const current=PCP.wildLockGuide(lock,{wildN:live.n,rst:live.rst},ch,Date.now());
          if(current?.state!==kind)return false;
        }
        if(!inActivity&&!pivoted&&(live.n!==n0||live.rw!==rw0)){
          // Only a freshly reconciled, still valid cross-chapter entry can survive a count change.
          if(kind!=='switch'||live.n<n0||live.rst?.ch!==rb.ch||!wildFresh()||
             saveSnapshot.wildN!==live.n||saveSnapshot.seed?.id!==S0.seed?.id||
             saveSnapshot.seed?.since!==S0.seed?.since||wildLockRec?.action!==kind||
             wildLock.at!==lock.at||wildLock.ci!==lock.ci||wildLock.part!==lock.part||
             wildLock.id!==lock.id||wildLock.nm!==lock.nm)return false;
        }
        if((inActivity||pivoted)&&guide&&Number.isInteger(guide.min)){
          const effNow=lock.at-live.n+1+(live.rw?1:0);
          if(effNow<guide.min)return false;
        }
      }
      return true;
    };
    if(!safe())return;
    // 异色团体战如果页面正好显示退出按钮（无确认弹窗），顺手点一下清理 allies；否则直接进进度页也能安全切走
    if(inActivity&&saveObject?.adv?.event?.raid){
      const rl=document.querySelector('#screen-raid.active [data-raid-leave]');
      if(rl&&wlShown(rl)){rl.click();await rawSleep(100)}
    }
    // 源码 app.js:2528521 goChapter(s) 漏判 tower/league，若当前在塔/糖果/精英联盟且 chapter===lock.ci，需先借道他章清 tower/league（同时保留塔/糖果进度，零确认框！）
    if(needPivot){
      const unlocked=(S0.story&&Number.isInteger(S0.story.unlocked))?S0.story.unlocked:999;
      const alt=(wildData&&wildData.ch||[]).find(c=>c.i!==lock.ci&&c.i<=unlocked&&c.reg===ch.reg)
        ||(wildData&&wildData.ch||[]).find(c=>c.i!==lock.ci&&c.i<=unlocked)
        ;
      if(!alt)return;
      const pRes=await wlClickMapChapter(alt.i,alt.reg,'switch',()=>safe());
      if(!pRes.ok){syncWildLockToPanel(pRes.msg||'退出当前活动失败，稍后重试');return}
      if(!await wlWaitDom(()=>readRawWildLive()?.rst?.ch===alt.i,1800,75)||!safe())return;
      pivoted=true;
    }
    const actionKind=inActivity||pivoted?'switch':kind;
    noteLockTrail(lock,S0,'尝试切入 '+ch.label,Date.now(),'try');
    const res=await wlClickMapChapter(lock.ci,ch.reg,actionKind,stage=>safe(stage));
    if(!stillSelected20()||!control20.valid(gotLock))return;
    if(!res.ok){
      noteLockTrail(lock,saveSnapshot,res.msg||'战斗、计数或任务状态变化，未切图',Date.now(),res.aborted?'changed':'blocked');
      if(res.aborted){wildLast=0;try{offerSave('wild-recheck',true)}catch(_){}}
      else syncWildLockToPanel(res.msg||'切入目标章节失败，稍后重试');
      return;
    }
    noteLockTrail(lock,S0,'已点击，等待核对章节',Date.now(),'click');
    await wlWaitDom(()=>{
      const current=readRawWildLive();
      return !stillSelected20()||current?.battleShiny||
        current?.rst?.ch===lock.ci&&!current.rst.why&&(actionKind!=='restart'||current.rst.node<=rb.node);
    },1800,85);
    if(dead()||paused||window.__pcpFlow108?.blocked()||!stillSelected20()||!control20.valid(gotLock))return;
    const live=readRawWildLive();
    const arrived=live?.rst?.ch===lock.ci&&!live.rst.why;
    const observation=live?.rst?{...S0,wildN:live.n,rst:live.rst}:S0;
    noteLockTrail(lock,observation,arrived?'存档已确认目标章节':'尚未确认目标章节，等待新存档',Date.now(),arrived?'arrived':'unconfirmed');
    if(document.querySelector('#screen-map.active')){
      const advTab=document.querySelector('#tabs [data-screen="adventure"]:not(.locked)')||document.querySelector('[data-screen="adventure"]:not(.locked)');
      if(advTab)advTab.click();
    }
    wildLast=Date.now();

    try{offerSave('wild-takeover',true)}catch(_){}
    syncWildLockToPanel(arrived?'⚡ 已确认目标章 '+ch.label:'等待存档确认目标章，未到达会重新判断');
  }finally{wildNav=false;autoFree('wild',gotLock);if(wildLock&&!stillSelected20())window.setTimeout(()=>{try{wildLockTick()}catch(_){}},50)}
}
// 0.4.24（POK-17）+ 0.4.26 修复：从 saveSnapshot 读取 dexHere/roam/linkSide/buffs（原 0.4.25 误读 saveObject.dex 恒为空）
function wildLockSpeciesAt(lock,ch,t){try{const S=saveSnapshot,raw=saveObject;const seed=(S&&S.seed)||(raw&&raw.trainer);if(!seed||!wildData||!PCP.wildBuffCtx)return null;const routes=ch.routes||[];const rt=(Number.isInteger(lock.part)&&lock.part>=1&&routes[lock.part-1]&&routes[lock.part-1].nm===lock.nm)?routes[lock.part-1]:routes.find(r=>r.nm===lock.nm);if(!rt)return null;
  const R=PCP.mkRoll(wildData.key,seed.since,seed.id);const ph=PCP.wildPhaseAt(t);
  const wx=PCP.wildSky(ch.i,rt.nm,rt.indoor,t,S?.roam||raw?.roam,window.__pcpWX);
  if(PCP.setWildMeta)PCP.setWildMeta(wildData,S?.wildGifts||raw?.adv?.gifts);
  const dexHere=(S&&S.dexHere)||{};const buffs=(S&&S.buffs)||(raw&&raw.buffs)||{};const linkSide=(S&&S.linkSide)||(raw&&raw.link&&raw.link.side)||null;
  const prev=PCP.getWildBuff();PCP.setWildBuff(PCP.wildBuffCtx({buffs,dexHere,now:t,linkSide,W:wildData}));
  try{const sp=PCP.wildLockTargetSpecies?PCP.wildLockTargetSpecies(R,wildData,ch,lock,ph,wx,t,S?.patternZone):PCP.pickWildAt(R,lock.at,PCP.wildPoolOf(rt,ph,wx,ch.reg,t),ch.myth||(wildData.myth&&wildData.myth[ch.reg]),wildData.mew||3e-4);if(!sp)return 0;
    if(lock.formId&&sp.id===lock.id&&sp.stages?.length&&!sp.stages.some(x=>x.id===lock.formId&&x.p>0))
      return sp.stages.find(x=>x.p>0)?.id===lock.id?0:sp.stages.find(x=>x.p>0)?.id||0;
    return sp.id}finally{PCP.setWildBuff(prev)}}catch(_){return null}}
// An upcoming phase change must not veto a currently valid entry. Waiting
// consumes the same encounter on the old map. Recheck at the actual click.
function wildLockDrift(lock,ch,now=Date.now()){
  if(lock.id==null)return null;
  const id=wildLockSpeciesAt(lock,ch,now);
  return id!=null&&+id!==+lock.id?{id,soon:false}:null;
}
const wildNm=id=>id===0?'无匹配形态':(wildSpecies&&wildSpecies.sp&&wildSpecies.sp[id]&&wildSpecies.sp[id].n)||(MEGA&&MEGA.species&&MEGA.species.sp&&MEGA.species.sp[id]&&MEGA.species.sp[id].n)||('#'+id);
// One tab, one target. Only the intent and receipt survive a game refresh.
// Always recompute the actual route, weather, counters and berries from a fresh snapshot.
const HUNT_KEY='pcp.hunt.v1';
let hunt=null,huntState={},huntCache={},huntTimer=0,huntBusy=false,huntAfter=0;
try{
  const saved=JSON.parse(sessionStorage.getItem(HUNT_KEY)||'null');
  if(saved&&PCP.huntIds.includes(saved.id)&&typeof saved.owner==='string'&&Number.isSafeInteger(saved.from))
    hunt={id:saved.id,owner:saved.owner,from:saved.from,pending:saved.pending,created:saved.created};
}catch(_){}
// Keep only bounded, target-specific observations. Never keep the raw save.
let lockTrail=null;
function noteLockTrail(lock,s,text,now=Date.now(),event='state',predicted=null){
  if(!lock?.uid||!s?.seed||!text)return;
  const key=PCP.ugOwner(s)+'|'+lock.uid+'|'+lock.at;
  if(lockTrail?.key!==key)lockTrail={key,steps:[]};
  const steps=lockTrail.steps;
  const a=s.rst||{},last=steps.slice(-4).reverse().find(x=>x.event===event),ar=window.__pcpAutoResetState?.();
  if(last?.text===text&&last.n===s.wildN&&last.ch===a.ch&&last.node===a.node&&last.event===event&&last.predicted===predicted&&last.battle===a.battleWk&&last.reset===!!ar?.on)return;
  steps.push({event,text:String(text).slice(0,96),when:now,n:s.wildN,ch:a.ch,node:a.node,
    battle:a.battleWk,enemy:a.battleEnemyId,shiny:!!a.battleShiny,reset:!!ar?.on,
    hidden:typeof document!=='undefined'&&document.hidden,phase:PCP.wildPhaseAt(now),predicted});
  if(steps.length>24)steps.shift();
}
function describeTrail(item,s){
  if(!item.uid||!s?.seed||lockTrail?.key!==PCP.ugOwner(s)+'|'+item.uid+'|'+item.at)return '';
  return lockTrail.steps.slice(-2).map(step=>new Date(step.when+28800000).toISOString().slice(11,19)+' #'+step.n+' '+step.text).join(' → ');
}
let resultWrites=Promise.resolve();
function snipeRows(s,res,now){
  if(!s?.seed)return [];
  const rows=[];
  function add(item,status,reason){
    if(!item||item.at==null||item.seed&&item.seed!==s.seed.since+':'+s.seed.id)return;
    const at=+item.at,id=+(item.formId||item.id);
    if(!Number.isInteger(at)||at<0||!Number.isInteger(id)||id<=0)return;
    const actual=s.mons?.find(m=>m.s&&!m.o&&!m.ot&&m.wk===at);
    const caught=actual&&+actual.i===id;
    const steps=typeof lockTrail!=='undefined'&&lockTrail?.key===PCP.ugOwner(s)+'|'+item.uid+'|'+item.at?lockTrail.steps.slice():[];
    const observed=s.rst?.battleWk===at&&s.rst.battleShiny?s.rst:null;
    const encounter=observed||steps.find(x=>x.battle===at&&x.shiny);
    const actualId=actual?.i??observed?.battleEnemyId??encounter?.enemy;
    const report={target:item.ci,actualId,encounterCh:encounter?.ch,encounterNode:encounter?.node,steps,
      version:(globalThis.browser||globalThis.chrome)?.runtime?.getManifest?.()?.version};
    rows.push({at,id,report,when:now,status:caught?'caught':status,place:String(item.label||'').slice(0,90),
      part:+item.part||0,reason:caught?'':String(reason||'').slice(0,200)});
  }
  for(const x of res.settled||[])add(x.item,x.rec?.outcome==='uncaught'?'uncaught':'pending',x.rec?.outcome==='uncaught'?'已遇到目标，战后未找到对应的捕获记录':'战斗已结算，暂无对应捕获记录');
  for(const x of res.settledLater||[])add(x,'pending','后续闪点已结算，目标待核实');
  for(const x of res.missed||[]){
    const detail=x.item.uid&&typeof describeTrail==='function'?describeTrail(x.item,s):'';
    add(x.item,'missed',detail?'接管记录 · '+detail+' ｜ '+x.reason:x.reason);
  }
  return rows.sort((a,b)=>b.at-a.at);
}
function saveSnipeResults(s,res,now){
  const api=globalThis.browser||globalThis.chrome;
  if(!api?.storage?.local)return;
  const owner=PCP.ugOwner(s),rows=snipeRows(s,res,now);
  if(!owner||!rows.length)return;
  const key='pcpSnipeLog_'+owner;
  const last=rows[0];
  window.__pcpLastSnipe={...last,owner,name:wildNm(last.id)};
  resultWrites=resultWrites.then(async()=>{
    const data=globalThis.browser?await api.storage.local.get(key):await new Promise((resolve,reject)=>{
      api.storage.local.get(key,o=>api.runtime.lastError?reject(Error('读取失败')):resolve(o));
    });
    const old=data[key];
    const log=Array.isArray(old)?old:[];
    const kept=new Map();
    for(const r of [...rows,...log]){
      if(!r)continue;
      const k=r.at+'/'+r.id,prev=kept.get(k);
      if(!prev||prev.status!=='caught'&&r.status==='caught')kept.set(k,r);
    }
    const list=[...kept.values()].sort((a,b)=>b.when-a.when).slice(0,50);
    await api.storage.local.set({[key]:list});
  }).catch(()=>{});
}
function huntStore(){
  try{if(hunt)sessionStorage.setItem(HUNT_KEY,JSON.stringify(hunt));else sessionStorage.removeItem(HUNT_KEY)}catch(_){}
}
function huntSync(){
  try{fr?.contentWindow?.postMessage({pcp:'hunt-state',tk:PCP_TK,state:huntState},'*')}catch(_){}
}
function huntSay(msg,detail='',keys=[]){
  const next={id:hunt?.id||0,msg,detail,keys};
  if(JSON.stringify(next)===JSON.stringify(huntState))return;
  huntState=next;huntSync();window.__pcpBarRefresh?.();
}
function huntStop(msg,keep=false){
  if(hunt?.created&&!keep&&typeof wildLockQueue!=='undefined'&&!msg.startsWith('已捕获')){
    const w=wildLockQueue.wishes?.find(x=>x.owner===hunt.owner&&x.created===hunt.created&&x.id===hunt.id);
    if(w?.auto&&saveSnapshot?.seed&&w.owner===JSON.stringify(saveSnapshot.seed)){
      const pref=PCP.autoPref(wildLockQueue,saveSnapshot);
      wildLockQueue=PCP.setAutoPref(wildLockQueue,saveSnapshot,{skip:[...pref.skip,w.id]});
    }
  }
  const job=hunt;
  if(huntTimer)window.clearTimeout(huntTimer);
  huntTimer=0;hunt=null;huntCache={};huntAfter=0;huntStore();
  if(job?.created&&!keep){
    const wishes=(wildLockQueue.wishes||[]).filter(w=>w.created!==job.created||w.id!==job.id||w.owner!==job.owner);
    if(wishes.length!==(wildLockQueue.wishes||[]).length)persistWildLockQueue({...wildLockQueue,wishes},{msg});
  }
  if(job&&(msg.startsWith('已捕获')||msg.startsWith('已收集异色')))mapActions?.home?.('闪光已捕获',null,{giant83:true});
  huntSay(msg);syncWatch();
}
function queueHunt(id){
  const res=PCP.huntWish(wildLockQueue,saveSnapshot,id);
  if(res.error)return res.error;
  persistWildLockQueue(res.queue,{msg:'已加入闪光队列'});
  huntTick();
  return '已加入闪光队列';
}
function huntStart(id,wish){
  const s=saveSnapshot;
  if(stoneBusy106()||hunt||!PCP.huntIds.includes(id)||wildLock||wildNav||huntBusy)return;
  const reason=PCP.huntGate(s,id);
  if(reason)return huntSay(reason);
  window.__pcpPauseARForWildLock?.('闪光狙击已接管');
  hunt={id,owner:JSON.stringify(s.seed),from:wish?.from??s.wildN,created:wish?.created};syncWatch();
  huntCache={};huntStore();huntSay('在算可捕获的闪点');
  if(!offerSave('hunt-start',false))huntTick();
}
function nextHunt(){
  if(stoneBusy106()||travelling||travellingHome105||!wildLockQueue.wishes?.length||wildLock||wildNav||huntBusy||!saveSnapshot?.seed||!wildData||!wildSpecies||
     saveApplied!==saveSequence||paused||dead()||document.hidden||!tabOwner.tick())return;
  const s=saveSnapshot,owner=JSON.stringify(s.seed);
  const now=Date.now();
  const jobs=wildLockQueue.wishes.filter(w=>w.owner===owner&&!PCP.huntGate(s,w.id)&&
    (!w.auto||!(autoSleep.get(owner+'|'+w.id)>Date.now())));
  const active=w=>{const r=PCP.unlockRule(s,w.id);return r&&PCP.eventOpen104(r,s,now)};
  const job=jobs.find(w=>!w.auto)||jobs.find(w=>PCP.shinyTier105(w.id,false)===0&&active(w))||
    jobs.find(w=>!PCP.unlockRule(s,w.id)||active(w));
  if(!job)return;
  const caught=s.mons?.some(m=>m.s&&!m.o&&m.i===job.id&&Number.isInteger(m.wk)&&m.wk>=job.from);
  if(caught){
    persistWildLockQueue({...wildLockQueue,wishes:wildLockQueue.wishes.filter(w=>w!==job)},{msg:'已捕获 '+PCP.huntNames.get(job.id)});
    return;
  }
  if(s.rst?.battleShiny)return;
  huntStart(job.id,job);
}
function huntSoon(ms){
  if(huntTimer||!hunt)return;
  huntTimer=window.setTimeout(()=>{
    huntTimer=0;
    if(hunt&&!dead()&&!paused&&!document.hidden&&!offerSave('hunt',false))huntTick();
  },ms);
}
async function huntClick(job,s,hit,move,ch){
  let lease20;
  if(huntBusy||wildNav||Date.now()<huntAfter||!(lease20=autoTake('hunt',8500)))return;
  huntBusy=true;
  const valid=()=>{
    if(!control20.valid(lease20)||window.__pcpFlow108?.blocked()||hunt!==job||wildLock||job.created&&!wildLockQueue.wishes?.some(w=>w.created===job.created&&w.owner===job.owner&&w.id===job.id)||dead()||paused||document.hidden||saveApplied!==saveSequence||
       saveSnapshot!==s||rawSave()!==saveRaw||document.querySelector('#modal-root.open, #evt-pick.open'))return false;
    const live=readRawWildLive();
    if(!live||live.battleShiny||live.n!==s.wildN||live.rw!==(s.rst.battleKind==='wild'&&s.rst.battleWk===s.wildN-1))return false;
    const fresh=PCP.huntMove(s,hit,ch,Date.now());
    return fresh.type===move.type&&fresh.key===move.key;
  };
  try{
    if(!valid())return;
    if(move.type==='eat'){
      if(!document.querySelector('#screen-adventure.active')){
        document.querySelector('#tabs [data-screen="adventure"]:not(.locked)')?.click();
        huntAfter=Date.now()+450;return;
      }
      const cell=document.querySelector(`#bag-panel .bag-cell.berry[data-k="${move.key}"]:not(.empty)`);
      if(!cell||!valid()){if(hunt===job)huntSay('等背包刷新',ch.label);return}
      if(typeof pilotLive7==='function'&&pilotLive7()){
        if(!pilotReadyBerry7()||pilot7.used>=pilot7.cap)return huntSay('管家树果预算已用完或操作暂停');
        pilot7.used++;pilotSave7();pilotSend7();
      }
      job.pending={key:move.key,time:Date.now()};huntStore();
      cell.click();
      huntAfter=Date.now()+350;return;
    }
    const park=move.type==='park'||move.type==='restartPark',farm=move.type==='farm';
    const dest=park?9:farm?0:ch.i;
    const action=move.type==='restart'||move.type==='restartPark'?'restart':'switch';
    const result=await wlClickMapChapter(dest,park||farm?'kanto':ch.reg,action,valid,park);
    if(job!==hunt)return;
    huntAfter=Date.now()+(result.ok?900:result.aborted?200:2400);
    if(!result.ok){if(!result.aborted)huntSay(result.msg||'等地图刷新');return}
    await rawSleep(140);
    if(hunt===job&&!paused&&!dead()&&!window.__pcpFlow108?.blocked()&&document.querySelector('#screen-map.active'))
      document.querySelector('#tabs [data-screen="adventure"]:not(.locked)')?.click();
  }finally{
    huntBusy=false;autoFree('hunt',lease20);
    if(hunt===job&&!dead()&&!paused)offerSave('hunt-check',false);
  }
}
// Reuse the sniper's navigation lock, pause controls and reload recovery.
async function huntUnlock(job,s,rule,now){
  const adv=saveObject?.adv;
  const read=()=>{const t=Date.now();return PCP.eventArrival(rule,adv,s,t,PCP.firstEventPlan(rule,adv,s,t,s.rst.battleShiny),wildData?.ch)};
  const plan=read();
  if(plan.act==='wait'&&(plan.defer||plan.why==='等'+rule.hint+' · '+rule.place)&&deferAuto(job.id))return;
  if(plan.act==='stop')return huntStop(plan.why);
  huntSay('首次解锁 · '+plan.why,rule.place+' · 完成后接着狙击');
  if(plan.act==='wait'){huntAfter=now+700;return}
  let lease20;
  if(wildNav||huntCache.lastNodes===adv.nodes||!(lease20=autoTake('hunt',8500)))return;
  const valid=()=>control20.valid(lease20)&&job===hunt&&(!job.created||wildLockQueue.wishes?.some(w=>w.created===job.created&&w.owner===job.owner&&w.id===job.id))&&!wildLock&&!paused&&!dead()&&!document.hidden&&saveApplied===saveSequence&&
    saveSnapshot===s&&saveObject?.adv===adv&&rawSave()===saveRaw&&!(document.querySelector('#modal-root .modal,#evt-pick.open')||wildDomGuard207(s.rst))&&
    navigator.onLine!==false&&!conflict103()&&readRawWildLive()?.battleShiny===false&&read().act===plan.act;
  // Only this unsent first-unlock navigation can yield to a manual target.
  // A berry, a timed reservation or a dispatched map change is never revoked.
  const nav=huntBusy={job,sent:false,cancel(){
    if(huntBusy!==nav||hunt!==job||nav.sent||!autoFree('hunt',lease20))return false;
    huntBusy=false;return true;
  }};
  const guard=stage=>{
    if(huntBusy!==nav||!valid())return false;
    if(stage==='final')nav.sent=true;
    return true;
  };
  try{
    if(!guard())return;
    const result=await wlClickMapChapter(rule.chapter,wildData?.ch.find(c=>c.i===rule.chapter)?.reg,plan.act==='reset'?'restart':'switch',guard);
    if(job!==hunt)return;
    huntAfter=Date.now()+(result.ok?1500:2100);
    if(!result.ok){
      if(!result.aborted)huntSay(result.msg||'等待进度页');
      return;
    }
    huntCache.lastNodes=adv.nodes;
    await rawSleep(140);
    if(job===hunt&&!paused&&!dead()&&!window.__pcpFlow108?.blocked()&&document.querySelector('#screen-map.active'))
      document.querySelector('#tabs [data-screen="adventure"]:not(.locked)')?.click();
  }finally{
    if(huntBusy===nav){huntBusy=false;autoFree('hunt',lease20)}
    if(job===hunt&&!dead()&&!paused)offerSave('hunt-unlock',false);
  }
}
const autoSleep=new Map();
let autoRead,autoQueue;
function syncWishes(){
  if(typeof wildLockQueue==='undefined'||!wildData||!saveSnapshot?.seed||paused||dead()||document.hidden||
    saveApplied!==saveSequence||!tabOwner.tick()||autoRead===saveSnapshot&&autoQueue===wildLockQueue)return;
  const q=PCP.syncAuto(wildLockQueue,saveSnapshot,wildData);
  if(hunt?.created&&hunt.owner===JSON.stringify(saveSnapshot.seed)&&
     wildLockQueue.wishes?.some(w=>w.auto&&w.id===hunt.id&&w.owner===hunt.owner)&&
     PCP.shinyOwned(saveSnapshot).has(hunt.id)){
    const caught=saveSnapshot.mons?.find(m=>m.s&&!m.o&&+m.i===hunt.id&&Number.isInteger(m.wk)&&m.wk>=hunt.from);
    if(caught)saveSnipeResults(saveSnapshot,{settled:[{item:{id:hunt.id,at:caught.wk,label:'自动补闪'}}]},Date.now());
    huntStop('已收集异色'+PCP.huntNames.get(hunt.id),true);
  }
  if(q!==wildLockQueue)persistWildLockQueue(q);
  autoRead=saveSnapshot;autoQueue=wildLockQueue;
}
function deferAuto(id){
  if(hunt.pending||!wildLockQueue.wishes?.some(w=>w.owner===hunt.owner&&w.id===id&&w.auto))return false;
  autoSleep.set(hunt.owner+'|'+id,Date.now()+60000);
  huntStop('等待合适窗口，先检查下一只',true);
  return true;
}
let lastRescue102=null;
function tryRescue(head,s,now,reason='原目标窗口变化'){
  if(wildNav||huntBusy||!wildFresh()||document.hidden||!tabOwner.tick())return false;
  if(!huntRates||!huntEvo||!s?.seed||PCP.autoPref(wildLockQueue,s).off)return false;
  const key=[head.at,head.id,head.uid,wildLockQueue.updatedAt,reason,Math.floor(now/1000)].join('|');
  if(lastRescue102?.s===s&&lastRescue102.key===key)return false;
  lastRescue102={s,key};
  const pick=PCP.huntRescue(wildLockQueue,s,wildData,wildSpecies,head,now,
    (ch,r)=>PCP.wildSky(ch.i,r.nm,r.indoor,now,s.roam,window.__pcpWX),huntRates,huntEvo);
  if(!pick||saveSnapshot!==s||!wildFresh())return false;
  pick.rescue102=true;
  const result=PCP.wildLockQueueAdd(wildLockQueue,pick,wildData,s,{now,automatic31:true});
  if(!result.added)return false;
  const id=head.formId||head.id;
  const q=id!==(pick.formId||pick.id)&&!head.rescue102&&PCP.huntIds.includes(id)&&!PCP.shinyOwned(s).has(id)&&!PCP.autoPref(wildLockQueue,s).skip.includes(id)?
    PCP.huntWish(result.queue,s,id,now).queue||result.queue:result.queue;
  const target=pick.formId||pick.id;
  const msg=wildNm(id)+' · '+reason+(id===target?'，换路线继续追':'，本期改抓 '+wildNm(target))+' · '+(PCP.shinyTier105(target,false)===0?'稀有形态':pick.freshFamily?'家族首闪':'补缺闪')+
    (pick.newChance<.999999?' · 随机进化，补新约 '+Math.round(pick.newChance*100)+'%':'');
  persistWildLockQueue(q,{rec:null,msg,notice:{kind:'rescue',msg,at:now,id:target,checked:true}});
  noteLockTrail(wildLock,s,msg,now,'rescue');
  wildLast=0;
  return true;
}
function huntTick(){
  if(globalThis.document?.querySelector?.('#modal-root.open .dc-evo-nav .dexcard.v2'))return;
  if(conflict103()||window.__pcpFlow108?.blocked())return;

  if(typeof queueReady!=='undefined'&&!queueReady)return;
  syncWishes();
  if(!hunt)return nextHunt();
  if(typeof wildLockQueue!=='undefined'&&!huntBusy&&!hunt.pending&&
     wildLockQueue.wishes?.some(w=>w.owner===hunt.owner&&w.id===hunt.id&&w.auto)&&
     wildLockQueue.wishes.some(w=>w.owner===hunt.owner&&!w.auto&&!PCP.huntGate(saveSnapshot,w.id)))
    return huntStop('先执行手动预约',true);
  if(!tabOwner.tick()||dead()||paused||document.hidden||huntBusy||navigator.onLine===false)return;
  if(hunt.created&&!wildLockQueue.wishes?.some(w=>w.created===hunt.created&&w.owner===hunt.owner&&w.id===hunt.id))return huntStop('已移出队列',true);
  if(wildLock){
    // Migrate a running pre-0.6.2 task if a timed lock arrives during it.
    if(!hunt.created&&hunt.owner===JSON.stringify(saveSnapshot?.seed)&&!wildLockQueue.wishes?.some(w=>w.id===hunt.id&&w.owner===hunt.owner)){
      const {id,owner,from}=hunt;
      persistWildLockQueue({...wildLockQueue,wishes:[...(wildLockQueue.wishes||[]),{id,owner,from,created:Date.now()}]});
    }
    if(hunt.pending){
      const {key,time}=hunt.pending;
      if(saveSnapshot?.buffs?.[PCP.huntBerry[key]]?.key!==key){
        if(Date.now()-time<12000)return;
        return huntStop('树果未确认，已停止以免重复使用');
      }
    }
    return huntStop('先执行已预约期数',true);
  }
  if(Date.now()<huntAfter)return;
  const s=saveSnapshot,now=Date.now();
  if(!s?.seed||!s.rst||!wildData||!wildSpecies||saveApplied!==saveSequence)return;
  const id=hunt.id,name=PCP.huntNames.get(id);
  if(JSON.stringify(s.seed)!==hunt.owner)return huntStop('训练家已切换，狙击暂停',true);
  if(huntCache.checked!==s){
    const receipt=s.mons?.find(m=>m.s&&!m.o&&+m.i===id&&Number.isInteger(m.wk)&&m.wk>=hunt.from);
    if(receipt){
      saveSnipeResults(s,{settled:[{item:{id,at:receipt.wk,label:'特殊狙击'}}]},now);
      return huntStop('已捕获闪光'+name);
    }
    huntCache.checked=s;
  }
  if(s.rst.battleShiny)return huntSay(+s.rst.battleEnemyId===id?'已遇到目标，等捕获结果':'等当前闪光战结束');
  const rule=PCP.unlockRule(s,id);
  if(!rule&&!hunt.pending&&!wildNav&&wildLockQueue.wishes?.some(w=>w.auto&&w.id===id&&w.owner===hunt.owner)&&
    wildLockQueue.wishes.some(w=>{
      if(!w.auto||w.owner!==hunt.owner||autoSleep.get(w.owner+'|'+w.id)>now)return false;
      const r=PCP.unlockRule(s,w.id);
      return r&&PCP.shinyTier105(w.id,false)<=PCP.shinyTier105(id,false)&&!PCP.huntGate(s,w.id)&&PCP.eventOpen104(r,s,now);
    }))return huntStop('首次事件已开放，优先前往',true);
  if(rule){
    const reason=PCP.huntGate(s,id);
    if(reason)return huntSay(reason);
    return huntUnlock(hunt,s,rule,now).catch(()=>{huntAfter=Date.now()+2000});
  }
  const block=PCP.huntBlock(s,id);
  if(block)return huntSay(block);
  if(s.rst.why)return huntSay('等'+s.rst.why+'结束');
  if(hunt.pending){
    const {key,time}=hunt.pending;
    if(s.buffs?.[PCP.huntBerry[key]]?.key===key&&s.buffs[PCP.huntBerry[key]].until>now){delete hunt.pending;huntStore()}
    else if(now-time<12000)return huntSay('等树果生效');
    else return huntStop('树果未确认，已停止以免重复使用');
  }
  const prev=huntCache.hit;
  let input=s;
  if(typeof pilotLive7==='function'&&pilotLive7()&&pilot7.used>=pilot7.cap)
    input={...s,items:{}};
  const hit=PCP.huntSearch(wildData,wildSpecies,input,id,now,huntCache);
  if(prev&&prev.at>=s.wildN&&prev.at-s.wildN<32&&prev.at!==hit.at&&
     !wildLock&&tryRescue({id,at:prev.at,seed:s.seed.since+':'+s.seed.id},s,now)){huntStop('本期改抓缺失闪光',true);return wildLockTick(true)}
  if((hit.wait||hit.limit||hit.win?.start>now+90000)&&typeof wildLockQueue!=='undefined'&&deferAuto(id))return;
  if(hit.wait)return huntSay('暂无符合条件的地点或时段，等待刷新');
  if(!hit.rule){
    if(!hit.limit)huntSoon(55);
    return huntSay(hit.limit?'400 万次内无可捕获闪点，随进度续查':'筛选可捕获闪点',Math.floor(hit.scanned/1000)+' 千次');
  }
  const ch=wildData.ch.find(c=>c.i===hit.rule.chapter);
  const move=PCP.huntMove(s,hit,ch,now);
  const left=hit.at-s.wildN+1;
  if(move.type==='retry'){
    if(left<=32&&!wildLock&&tryRescue({id,at:hit.at,seed:s.seed.since+':'+s.seed.id},s,now,'入场或树果条件变化')){
      huntStop('本期改抓缺失闪光',true);return wildLockTick(true);
    }
    huntCache.hit=null;
    return huntSay('入场时机已过，续查下一个');
  }
  const soon=hit.win.start<=now?'当前时段':'下个时段 '+new Date(hit.win.start+28800000).toISOString().slice(5,16).replace('T',' ');
  const action={run:'刷步中',farm:'继续刷步',hold:hit.rule.spot!=null?'已停步，等地点、时段或树果':'已停步，等天气或树果',park:'准备停步',restartPark:'保持停步',eat:'准备树果',switch:'切换章节',restart:'重开章节',approach:'守候目标'};
  const pace=s.wildPace,eta=pace?.n===s.wildN&&pace.owner===PCP.ugOwner(s)&&['run','farm','approach'].includes(move.type)?PCP.wildEta(pace,left,now):null;
  huntSay((action[move.type]||'校准中')+' · 还差 '+left+' 只'+(eta?' · 纯刷步'+eta.text:''),ch.label+' '+hit.rule.place+' · '+soon,hit.keys);
  if(left<=hit.entry.max+8&&move.type!=='hold')huntSoon(250);
  if(['eat','park','restartPark','farm','switch','restart'].includes(move.type))
    huntClick(hunt,s,hit,move,ch).catch(()=>{huntAfter=Date.now()+2000;if(hunt)huntSay('等游戏界面恢复')});
}



function wildLockTick(){
  if(conflict103()||window.__pcpFlow108?.blocked())return;

  const rescued=arguments[0]===true;
  if(paused||dead()||!tabOwner.tick())return;
  wlStats.ticks++;
  let S=saveSnapshot;const now=Date.now();

  if((!wildLockQueue||!wildLockQueue.items.length)&&wildLock){
    wildLockQueue=PCP.wildLockQueueNormalize(null,wildData,S,wildLock);
    wildLock=PCP.wildLockQueueActive(wildLockQueue);syncWatch();
  }
  const lock=wildLock;if(!lock){stopWildFastTimer();return}
  if(!wildData)return;
  // 0.4.28 远距离增量缓存：存档/时段/星桃果/锁与队列状态均未变且不处于临点接管/漂移暂停期时 O(1) 跳过，零每秒重算
  const lowTide=PCP.wildLowTide?(PCP.wildLowTide(now)?1:0):0;
  // An unchanged save can still enter or leave a weather or berry window.

  const boundary=t=>[Math.floor(t/3600000),PCP.wildPhaseAt(t),PCP.wildRoamWeather(S?.roam,lock.ci,t),
    ...Object.values(S?.buffs||{}).map(b=>+(b.until>t))].join(',');
  const phase=boundary(now);
  const starfOn=PCP.wildShinyBuff(S,now)-1;
  const mkTickSig=(q,lk)=>[q?q.updatedAt||0:0,q&&q.items?q.items.length:0,lk.uid,lk.updatedAt||0,lk.ci,lk.at,lk.nm,lk.part||1,lk.id??'',lk.seenBattleAt||0,lk.armedWildN||0,saveApplied,S?S.wildN:'n',lowTide,phase,starfOn,wildSpecies?1:0,MEGA&&MEGA.species?1:0].join('|');
  const tickSig=mkTickSig(wildLockQueue,lock);
  if(wildLockRec&&!wildLockRec.unlock&&!wildNav&&tickSig===wlLastTickSig&&wildLockRec.status!=='takeover'&&wildLockRec.status!=='handoff'&&wildLockRec.status!=='drift_pause'){
    wlStats.skips++;
    return;
  }
  wlLastTickSig=tickSig;
  wlStats.reconciles++;
  const fresh=wildFresh();
  if(fresh&&S?.rst&&S.wildN>=lock.at-24&&S.wildN<=lock.at+2){
    const fight=S.rst.battleWk===lock.at;
    noteLockTrail(lock,S,fight?'观察到目标序号战斗':'距闪光 '+(lock.at-S.wildN+1)+' 只（未计回退）',now,fight?'battle':'near');
  }
  if(wildNav&&fresh&&S?.rst&&!S.rst.battleShiny&&lock.at>=S.wildN-1&&lock.at-S.wildN<32){
    wlLastTickSig='';return;
  }
  if(!rescued&&fresh&&S?.rst&&!S.rst.battleShiny&&!wildNav&&lock.at>=S.wildN-1&&lock.at-S.wildN<32&&
     !PCP.autoPref(wildLockQueue,S).off){
    const ch=wlFindCh(lock.ci,lock.reg,lock.label);
    const guide=ch&&PCP.wildLockGuide(lock,S,ch,now);
    const reason=ch?PCP.rescueReason102(lock,S,wildData,wildSpecies,guide,now,()=>wildLockDrift(lock,ch,now),huntRates):'原章节不可用';
    if(reason&&(document.hidden||huntBusy)){
      wlLastTickSig='';return;
    }
    if(reason&&tryRescue(lock,S,now,reason))return wildLockTick(true);
  }
  let res=PCP.wildLockQueueReconcile(wildLockQueue,S,wildData,wildSpecies||MEGA?.species,{
    now,margin:WL_MARGIN,checkNext:true,allowUnlock:fresh,nameOf:wildNm,
    getDrift:(lk,ch)=>{if(!fresh)return null;wlStats.driftChecks++;
      const drift=wildLockDrift(lk,ch,now);
      if(drift)noteLockTrail(lk,S,'当前目标格物种已变',now,'drift',drift.id);
      return drift}
  });
  if(!res)return;
  if(res.pendingUnlock){
    // A busy save worker may never catch up with rapid writes. Verify a
    // completed encounter directly, never authorize travel from this read.
    wlLastTickSig='';
    const token=[lock.seed,lock.uid,lock.at,lock.id,lock.formId,wildLockQueue.edit31].join('|');
    const retry=wildLockTick.retry31;
    if(!retry||retry.token!==token||now<retry.start){
      wildLockTick.retry31={token,start:now,next:now+800};
      window.setTimeout(()=>{if(wildLock===lock&&!dead()&&!paused)wildLockTick()},850);
    }else if(now>=retry.next&&!wildNav&&!document.hidden){
      retry.next=now+1500;
      try{
        const raw=rawSave(),live=PCP.lockSnapshot(JSON.parse(raw));
        if(live.seed&&live.rst&&live.wildN>lock.at&&live.rst.battleWk!==lock.at&&
           !live.rst.battleShiny&&lock.seed===live.seed.since+':'+live.seed.id&&
           live.seed.since===S.seed?.since&&live.seed.id===S.seed?.id&&rawSave()===raw&&wildLock===lock){
          const check=PCP.wildLockQueueReconcile(wildLockQueue,live,wildData,wildSpecies||MEGA?.species,
            {now,margin:WL_MARGIN,checkNext:true,allowUnlock:true,nameOf:wildNm});
          if(check.advanced){S=live;res=check;res.rec=null}
        }
      }catch(_){}
    }
    if(res.pendingUnlock){
      if(wildLockRec?.status!=='sync31'){
        wildLockRec={status:'sync31',unlock:true,yieldAR:true,blockManualReset:true,hudText:'正在核对 '+wildNm(lock.formId||lock.id)+' 的捕获记录',hudSub:'野生序号 #'+lock.at+' · 等待读取最新存档'};
        syncWildLockToPanel();window.__pcpBarRefresh?.();
      }
      if(!saveBusy)offerSave('wild-receipt',false);
      return;
    }
  }
  wildLockTick.retry31=null;
  const prevLen=wildLockQueue&&wildLockQueue.items?wildLockQueue.items.length:0;
  const prevSig=(wildLockRec?wildLockRec.status+'|'+wildLockRec.hudText+'|'+wildLockRec.hudSub:'')+'|'+prevLen;
  if(res.changed){
    if(res.advanced)wildLast=0;
    for(const {item} of res.missed||[]){
      const id=item.formId||item.id;
      if(!item.rescue102&&S?.seed&&item.seed===S.seed.since+':'+S.seed.id&&PCP.huntIds.includes(id)&&!PCP.shinyOwned(S).has(id)&&!PCP.autoPref(res.queue,S).skip.includes(id))
        res.queue=PCP.huntWish(res.queue,S,id,now).queue||res.queue;
    }
    if(res.notice)saveSnipeResults(S,res,now);
    const pOpts={rec:res.rec};
    if(res.notice){pOpts.notice=res.notice;pOpts.msg=res.notice.msg}
    if(res.settled?.length||res.missed?.length)mapActions?.home?.(res.settled?.length?'闪光已结算':'本期已结束',null,{giant83:true});
    persistWildLockQueue(res.queue,pOpts);
    if(res.advanced&&wildLock&&!res.rec){
      wlLastTickSig='';
      window.setTimeout(()=>wildLockTick(),0);return;
    }
    if(wildLock)wlLastTickSig=mkTickSig(wildLockQueue,wildLock);
  }else{
    wildLockRec=res.rec;
  }
  if(!wildLock){stopWildFastTimer();huntTick();return}
  const rec=wildLockRec;
  if(fresh&&rec&&rec.status!=='free'&&rec.status!=='takeover')
    noteLockTrail(wildLock,S,rec.reason||rec.hudText,now,rec.status);
  wlHandoffSig=saveApplied+'|'+wildLock.uid+'|'+(wildLock.updatedAt||0)+'|'+lowTide+'|'+PCP.wildPhaseAt(now);
  syncWildFastTimer(rec);
  if(rec&&(rec.action==='switch'||rec.action==='restart')){
    const activeCh=wlFindCh(wildLock.ci,wildLock.reg,wildLock.label);
    if(fresh&&activeCh)wildTakeover(wildLock,activeCh,rec.action,rec.guide);
  }
  const newLen=wildLockQueue&&wildLockQueue.items?wildLockQueue.items.length:0;
  const battle27=S?.rst?.battleKind||'';
  const change27=battle27!==wildLockTick.lastKind27;
  wildLockTick.lastKind27=battle27;
  const newSig=(rec?rec.status+'|'+rec.hudText+'|'+rec.hudSub:'')+'|'+newLen;
  if(!res.changed&&(newSig!==prevSig||change27)){
    syncWildLockToPanel();
    try{window.__pcpBarRefresh&&window.__pcpBarRefresh()}catch(_){}
  }
}
let resetPulse212=null;
function targets212(afterSave=false){
  if(dead()||document.hidden||paused||navigator.onLine===false)return;
  const frame=saveSnapshot,serial=AUTO.serial,seq=saveSequence;
  const valid=()=>frame===saveSnapshot&&seq===saveSequence&&serial===AUTO.serial&&
    !dead()&&!paused&&!document.hidden&&navigator.onLine!==false;
  if(wildLock||afterSave)wildLockTick();
  if(valid())huntTick();
  if(afterSave&&valid()&&!pureAFK)resetPulse212?.();
}
window.__pcpWildLockPulse=()=>targets212();
onWin('pcp-save-ready',()=>targets212(true));
onWin('visibilitychange',()=>{if(!document.hidden&&wildLock)wildLockTick()},true);
onWin('pcp-lock-ready',()=>targets212());
// 0.4.17/0.4.26/0.4.28：自动重置交接判定 + 手动重置保护判定 + 悬浮条展示（远距离含同章自由刷，临点≤3只让路）
window.__pcpWildLockOn=()=>!!(hunt||wildLock||wildLockQueue.wishes?.length);
syncWatch();
window.__pcpSniping=()=>!!hunt;
window.__pcpResetHunt=id=>queueHunt(id);
window.__pcpWildLockBlockManual=()=>!!hunt||!!(wildLock&&wildLockRec&&wildLockRec.blockManualReset);
window.__pcpWildHandoff=(checked=null)=>{
  if(hunt)return {yield:true,gap:0};
  if(!wildLock)return {yield:false,gap:null};
  try{
    const ch=wlFindCh(wildLock.ci,wildLock.reg,wildLock.label);
    if(!ch)return {yield:true,gap:0};
    const raw=checked&&checked===saveSnapshot?saveRaw:rawSave();
    const fresh=!paused&&!dead()&&saveApplied===saveSequence&&raw===saveRaw&&!!saveSnapshot&&!!saveObject;
    if(!fresh){
      if(paused||dead()||!raw)return {yield:true,gap:0};
      if(raw!==saveRaw){try{offerSave('ar-handoff',false)}catch(_){}}
      const m=/"wildN":(\d+)/.exec(raw);
      const liveN=m?+m[1]:null;
      const mx=PCP.wildMaxEntry?PCP.wildMaxEntry(ch.routes,wildLock.nm,wildLock.part):null;
      if(liveN!=null&&mx!=null){
        const liveWait=(wildLock.at-liveN+1)-mx;
        if(liveWait>WL_MARGIN+2)return {yield:false,gap:liveWait-WL_MARGIN};
      }
      return {yield:true,gap:0};
    }
    const now=Date.now();
    const curSig=saveApplied+'|'+wildLock.uid+'|'+(wildLock.updatedAt||0)+'|'+(PCP.wildLowTide&&PCP.wildLowTide(now)?1:0)+'|'+PCP.wildPhaseAt(now);
    const g=(wildLockRec&&wildLockRec.guide&&wlHandoffSig===curSig)?wildLockRec.guide:PCP.wildLockGuide(wildLock,saveSnapshot,ch,now);
    if(!g)return {yield:true,gap:0};
    if((g.state==='wait'||g.state==='continueToEnd')&&Number.isInteger(g.wait)){
      return g.wait>WL_MARGIN?{yield:false,gap:g.wait-WL_MARGIN}:{yield:true,gap:0};
    }
    if(g.state==='unknown'&&g.inactiveRoute&&Number.isInteger(g.left)){
      const mx=PCP.wildMaxEntry?PCP.wildMaxEntry(ch.routes,wildLock.nm,wildLock.part):null;
      if(mx!=null&&g.left-mx>WL_MARGIN)return {yield:false,gap:g.left-mx-WL_MARGIN};
    }
    return {yield:true,gap:0};
  }catch(_){return {yield:true,gap:0}}
};
window.__pcpWildLockStats=()=>({...wlStats});
window.__pcpInstrumentLock=()=>wildLock;
window.__pcpWildLockHud=()=>{
  const wishes=wildLockQueue?.wishes?.filter(w=>w.owner===JSON.stringify(saveSnapshot?.seed))||[];
  const qLen=(wildLockQueue?.items?.length||0)+wishes.length;
  const qTag=qLen>1?(' · 队列还剩 '+qLen+' 只'):'';
  const after=w=>w?{id:w.id,label:'下一只 '+PCP.huntNames.get(w.id)+' · 轮到时预测'}:null;
  if(hunt&&!wildLock)return {huntId:hunt.id,portrait:hunt.id,icon:'🎯',kind:'wild',wlActive:true,priority:true,txt:PCP.huntNames.get(hunt.id)+' · '+(huntState.msg||'正在恢复'),sub:(huntState.detail||'按目标狙击')+qTag,queueLen:qLen,following:after(wishes[1])};
  if(wildLock){
    // W27 Display only. The takeover scheduler still owns all decisions.
    const live=typeof saveSnapshot==='undefined'?null:saveSnapshot;
    const matches=live?.seed&&(!wildLock.seed||wildLock.seed===live.seed.since+':'+live.seed.id);
    const n=matches&&Number.isInteger(live.wildN)?live.wildN:null;
    const rawLeft=n===null?null:wildLock.at-n+1;
    const stale=wildLockRec?.status==='free'&&rawLeft!==null&&rawLeft!==wildLockRec.left;
    const rec=stale?null:wildLockRec;
    const counter=n===null?'':' · 野生 #'+n+(live.rst?.battleKind==='trainer'?'（训练家战不计）':live.rst?.battleKind&&live.rst.battleKind!=='wild'?'（非野生战）':'');
    const priority=PCP.wildPriority(wildLock.formId||wildLock.id,wildData?.myth?.[wildLock.reg]?.id===wildLock.id);
    const now=Date.now(),eta=PCP.wildEta(wildPace,rec?.left,now);
    const timed=rec&&['free','guard','handoff','takeover'].includes(rec.status)&&rec.left>0;
    const takeover=rec?.status==='free'?PCP.wildEta(wildPace,rec.wait,now):null;
    const timing=timed?(eta?' · '+eta.text:' · 测速中'):'';
    const portrait=wildLock.formId||wildLock.id;
    const backup102=wildLock.rescue102?'补闪 · ':'';
    const next=wildLockQueue?.items?.find(x=>x&&x.at>wildLock.at);
    let following=after(wishes[0]);
    if(next){
      const id=next.formId||next.id;
      const left=Number.isInteger(rec?.left)&&rec.left>0?next.at-wildLock.at+rec.left:
        n!==null?next.at-n+1:null;
      const eta=timed?PCP.wildEta(wildPace,left,now):null;
      following={id,label:'下一只 '+wildNm(id)+' · '+(left>0?'还差 '+left+' 只 · '+(eta?.text||(timed?'测速中':'待同步')):'待同步')};
    }
    if(rec?.status==='free'&&window.__pcpStoneTarget?.())return {portrait,following,eta:eta?.duration,icon:'✨',kind:'wild',wlActive:true,targetAt:wildLock.at,priority,wlStatus:rec.status,
      txt:wildNm(portrait)+' · 还差 '+rec.left+' 只'+timing,sub:(takeover?takeover.clock+' 接管':'再打 '+rec.wait+' 只接管')+counter+qTag,queueLen:qLen};
    if(rec)return {portrait,following,eta:timed?eta?.duration:null,icon:rec.status==='takeover'||rec.status==='handoff'?'⚡':rec.status==='guard'?'🎯':rec.status==='drift_pause'?'⚠️':'✨',kind:'wild',wlActive:true,targetAt:wildLock.at,priority,wlStatus:rec.status,warn:rec.status==='takeover'||rec.status==='drift_pause',txt:backup102+(rec.status==='handoff'&&rec.wait>0?rec.hudText+' · 预计遇闪':rec.hudText)+timing,sub:(takeover?'⏱ '+takeover.clock+' 接管 · 约'+takeover.duration+' ｜ ':'')+(rec.hudSub||'')+counter+qTag,queueLen:qLen};
    const who=wildNm(portrait);const place=(wildLock.label||'目标章节')+'第 '+(wildLock.part||1)+' 段野生区';
    const left=rawLeft;
    return {portrait,following,icon:'✨',kind:'wild',wlActive:true,targetAt:wildLock.at,priority,wlStatus:'hold',warn:false,txt:'✨ 已锁定 '+who+(left>0?' · 还差 '+left+' 只':left===null?'':' · 待结算')+'（同步中）',sub:place+counter+qTag,queueLen:qLen};
  }
  if(wildLockNotice&&wildLockNotice.msg){
    return {icon:wildLockNotice.kind==='rescue'?'✨':wildLockNotice.kind==='settled'?'🎉':'⚠️',kind:'wild',wlNotice:true,warn:!['settled','rescue'].includes(wildLockNotice.kind),txt:wildLockNotice.msg,sub:wildLockNotice.kind==='settled'?'目标异色已完成结算':'锁定已解除 · 点右上角 × 关闭提示'};
  }
  return null;
};
window.__pcpWildLockNoticeHud=()=>{
  if(wildLock&&wildLockNotice&&wildLockNotice.msg){
    return {icon:wildLockNotice.kind==='rescue'?'✨':wildLockNotice.kind==='settled'?'🎉':'⚠️',kind:'wild',wlNotice:true,warn:!['settled','rescue'].includes(wildLockNotice.kind),txt:wildLockNotice.msg,sub:wildLockNotice.sub||'点右上角 × 关闭提示'};
  }
  return null;
};
window.__pcpWildLockCancel=()=>{
  if(hunt&&!wildLock)return huntStop('已停止狙击');
  if(!wildLock)return;
  stopWildFastTimer();wildLast=0;
  const r=PCP.wildLockQueueRemove(wildLockQueue,wildLock.uid,wildData,saveSnapshot);
  if(r.active){
    persistWildLockQueue(r.queue,{clearNotice:true,msg:'已取消本期，已切到下一期'});
    wildLockTick();
  }else{
    persistWildLockQueue(r.queue,{clearNotice:true,msg:'已手动取消野生异色锁定'});
  }
};
window.__pcpWildLockNoticeDismiss=dismissWildLockNotice;
window.__pcpWildLockSet=(l)=>{wildLast=0;stopWildFastTimer();if(l)persistWildLock(l,{clearNotice:true});else persistWildLock(null,{clearNotice:true});wildLockTick()};
window.__pcpWildLockQueueAdd=(item)=>{
  const r=PCP.wildLockQueueAdd(wildLockQueue,item,wildData,saveSnapshot);
  if(r.added){if(r.activeChanged)wildLast=0;persistWildLockQueue(r.queue,{clearNotice:true});wildLockTick()}
  return r;
};
window.__pcpWildLockQueueRemove=(uidOrAt)=>{
  const r=PCP.wildLockQueueRemove(wildLockQueue,uidOrAt,wildData,saveSnapshot);
  if(r.removed){if(r.activeChanged){stopWildFastTimer();wildLast=0}persistWildLockQueue(r.queue,{});if(r.active)wildLockTick()}
  return r;
};
window.__pcpWildLockQueueClear=()=>{stopWildFastTimer();wildLast=0;persistWildLockQueue(PCP.wildLockQueueClear(),{clearNotice:true,msg:'已清空野生异色队列'});return wildLockQueue};
window.__pcpWildLockQueueSet=(items)=>{wildLast=0;stopWildFastTimer();const raw=Array.isArray(items)?{v:1,updatedAt:Date.now(),items}:items;const q=PCP.wildLockQueueNormalize(raw,wildData,saveSnapshot);persistWildLockQueue(q,{clearNotice:true});wildLockTick();return wildLockQueue};
window.__pcpEventChapters=()=>wildData?.ch;
window.__pcpWildLockQueueState=()=>wildLockQueue;
window.__pcpWildLockState=()=>({lock:wildLock,rec:wildLockRec,notice:wildLockNotice,nav:wildNav,queue:wildLockQueue});
window.__pcpWildReminder=()=>{if(wildLock||!saveWild?.next)return null;const left=saveWild.next.left,sec=wildPace&&Date.now()-wildPace.at<=90000?wildPace.ms/1000:null;if(left<=5||(sec&&left*sec<=300))return {icon:'✨',kind:'wild',warn:true,txt:'\u91ce\u751f\u5f02\u8272\u5feb\u51fa\u73b0\uff0c\u70b9\u51fb\u9009\u76ee\u6807\u9501\u5b9a',sub:'\u8fd8\u5dee '+left+' \u53ea'};return null};

const ORIGIN=new URL(B.runtime.getURL('')).origin,ORIGIN2=B.runtime.getURL('').replace(/\/+$/,'');
// 0.4.18：火狐里 URL.origin 对 moz-extension:// 可能给出 'null'，改成两种写法都认，或者消息确实来自规划器面板本身
/* 0.4.23：再认一个随机握手口令（面板网址里带过去），火狐里 origin 或 source 对不上也能认出是自己的面板 */
const pcpFromPanel=e=>{try{if(e.data&&typeof e.data==='object'&&e.data.tk===PCP_TK)return true}catch(_){}try{if(e.origin&&e.origin!=='null'&&(e.origin===ORIGIN||e.origin===ORIGIN2||e.origin.indexOf(ORIGIN2)===0))return true}catch(_){}try{return !!(fr&&e.source===fr.contentWindow)}catch(_){return false}};
tickPilot=()=>{if(pilot7?.on)pilotTick7().catch(()=>{})};
checkPilot=p=>!stoneBusy106()&&!conflict103()&&p===pilot7&&pilotLive7()&&gap83(p)&&navigator.onLine!==false&&Date.now()>=pilotUntil7;
// Explicitly started per-tab sessions. No save writes. Re-check ownership,
// activity and human input before every action, including after async work.
let pilot7=null,pilotBusy7=false,pilotLast7=0,pilotUntil7=0,pilotAuto7=0,live7=null;
activeShift216=s=>pilot7?.saved216&&pilot7.on&&pilot7.end>Date.now()&&
  pilot7.owner&&pilot7.owner===PCP.ugOwner(s)?pilot7:null;
stopShift216=p=>{
  if(!p||p!==activeShift216(saveSnapshot))return false;
  pilotStop7('已手动结束轮班，未派出地下队伍');
  return true;
};
let lastReserve216=null;
// A manual casino visit owns the screen until the player actually leaves.
candyOwns166=()=>!!(pilot7?.on&&pilot7.cycle166?.owns);
// Only the slot actions can use this short gap. Map changes keep the longer guard.
function slotsFree182(){
  if(wildNav||wildPending84||hunt||huntBusy)return false;
  if(saveSnapshot?.rst?.battleShiny)return false;
  if(!wildLock)return true;
  if(wildLockRec?.status!=='free'||wildLock.seenBattleAt||
     wildLockRec.action==='switch'||wildLockRec.action==='restart'||saveSnapshot?.rst?.battleShiny)return false;
  if(saveSnapshot?.rst?.why)return saveApplied===saveSequence&&!!saveObject&&activityFree204(saveSnapshot);
  const h=window.__pcpWildHandoff?.(saveSnapshot);
  return h?.yield===false&&Number.isFinite(h.gap)&&h.gap>0;
}
function activityFree204(s){
    const rec=wildLockRec,seed=s.seed;
    if(!seed||!wildLock.seed||wildLock.seed!==seed.since+':'+seed.id||
       !Number.isSafeInteger(s.wildN)||!Number.isSafeInteger(wildLock.at)||
       rec.guide?.state!=='activity'||rec.guide.why!==s.rst.why||
       rec.action!=='none'||rec.yieldAR!==false||rec.unlock||rec.blockManualReset||
       s.rst?.battleShiny||s.lockOnly)return false;
    const left=wildLock.at-s.wildN+1;
    if(left!==rec.left||left<=WL_MARGIN||!(rec.wait>WL_MARGIN))return false;
    const ch=wlFindCh(wildLock.ci,wildLock.reg,wildLock.label);
    if(!ch||ch.i>s.story?.unlocked)return false;
    const max=PCP.wildMaxEntry(ch.routes,wildLock.nm,wildLock.part);
    return Number.isSafeInteger(max)&&max>0&&left-max>WL_MARGIN;
}
reason169=()=>candyOwns166()?'神奇糖果正在复投':stoneBusy106()?'请先结束自动重置或寻石任务':hunt?'请先结束捕捉任务':travelling?'正在切图':conflict103()?'存档冲突，请先处理同步':pureAFK?'请先退出纯挂机省电模式':!wildFresh()?'同步中':!slotsFree182()?'闪光优先，已暂停摇老虎机':'';
manualSafe166=()=>!reason169();
// A picker can write several saves before the forecast refreshes. Compare
// the current counter with the route bound, not with an earlier HUD reading.
function liveUg205(){
  const raw=rawSave();
  if(!raw)return null;
  if(raw===saveRaw&&saveSequence===saveApplied&&saveObject&&saveSnapshot&&!saveSnapshot.lockOnly){
    ugRead205=null;return saveSnapshot;
  }
  if(raw===ugRead205?.raw)return ugRead205.value;
  const live=JSON.parse(raw);
  if(!live.trainer||!live.adv||live.wildN==null)return null;
  const value={rst:PCP.wildProgress(live),seed:live.trainer,wildN:Number(live.wildN),story:{unlocked:live.adv.unlocked}};
  ugRead205={raw,value};
  return value;
}
undergroundFree204=()=>{
  ugBlock205='';
  const stop=why=>{ugBlock205=why;return false};
  if(paused||dead())return stop('规划器已暂停');
  if(hunt||huntBusy||wildNav||wildPending84)return stop('正在捕捉或切换地图');
  if(!wildLock){try{return liveUg205()?.rst?.battleShiny?stop('当前正在野外异色战斗'):true}catch(_){return stop('本地存档暂时无法解析')}}
  const rec=wildLockRec;
  if(wildLock.seenBattleAt||rec?.unlock||rec?.action==='switch'||rec?.action==='restart'||
     rec&& !['free','hold','handoff'].includes(rec.status))return stop('闪光任务正在接管或结算');
  try{
    const s=liveUg205(),seed=s?.seed;
    if(!seed||!s.rst||!Number.isSafeInteger(s.wildN)||s.wildN<0||!Number.isSafeInteger(wildLock.at))return stop('未读到当前野生计数');
    if(!wildLock.seed||wildLock.seed!==seed.since+':'+seed.id)return stop('闪光预约与当前训练家不一致');
    if(s.rst.battleShiny)return stop('当前正在野外异色战斗');
    if(!s.rst.why){
      if(rec?.status==='free'&&window.__pcpWildHandoff?.()?.yield===false)return true;
      return stop('普通地图正在等待闪光交接');
    }
    const ch=wlFindCh(wildLock.ci,wildLock.reg,wildLock.label);
    if(!ch||ch.i>s.story?.unlocked)return stop('闪光目标章节未就绪');
    const max=PCP.wildMaxEntry(ch.routes,wildLock.nm,wildLock.part);
    if(!Number.isSafeInteger(max)||max<1)return stop('无法核对闪光目标入口');
    const left=wildLock.at-s.wildN+1;
    if(left<=max+WL_MARGIN)return stop('距闪 '+Math.max(0,left)+' 只，需预留 '+(max+WL_MARGIN)+' 只');
    return true;
  }catch(_){return stop('本地存档暂时无法解析')}
};
casinoBatch164=s=>pilot7?.on&&pilot7.owner===PCP.ugOwner(s)?pilot7.slots164:null;
stopBatch164=()=>{
  const a=casinoBatch164(saveSnapshot);
  if(!a?.owns)return;
  a.owns=false;a.off=true;a.status='已手动停转';pilotSave7();pilotSend7();
};
globalThis.__pcpCasinoHold164=(who='')=>{
  if(pilot7?.on&&pilot7.cycle166?.owns)return who!=='cycle166';
  const root=document.getElementById('screen-casino');
  if(!root?.classList.contains('active'))return false;
  // Only a confirmed wild switch/restart can leave the slots page.
  if(who==='wild'&&wildLock&&wildLockRec?.status==='takeover'&&
     (wildLockRec.action==='switch'||wildLockRec.action==='restart')&&
     root.dataset.tab==='slots'&&!root.querySelector('.cs-auto.on,.cs-auto[aria-pressed="true"]'))return false;
  const a=pilot7?.on&&pilot7.slots164;
  if(!a?.owns||a.off||pilot7.owner!==PCP.ugOwner(saveSnapshot))return true;
  return who!=='slots164'&&!!root.querySelector('.cs-slots .cs-mult:disabled,.cs-auto[aria-pressed="true"]');
};
const pilotKey7='pcp-pilot-07';
try{
  const old=JSON.parse(sessionStorage.getItem(pilotKey7));
  if(old?.saved216){
    if(old.clock216){old.clock216.valid=false;old.clock216.waiting=''}
    old.sync216=null;old.sample216=0;
    if(old.raidLive216){delete old.raidLive216.observation;old.raidLive216.losses=0}
    if(old.on&&old.pendingTeam216){
      old.on=false;old.interrupted=true;old.alert216='换队回执未确认，核对队伍后继续，名单不符请结束本轮';
    }
    if(old.on&&old.raidPending216){
      old.on=false;old.interrupted=true;old.alert216='团战开战回执未确认，请核对进度，本时段不再自动提交';
    }
  }
  if(old?.v===1&&typeof old.owner==='string'&&Number.isFinite(old.end)&&old.end<=Date.now()+86400000)pilot7={...old,on:!!old.on&&old.objective==='auto',interrupted:!!old.interrupted||old.objective!=='auto'&&old.on,note:old.on?(old.objective==='auto'?'刷新后等待同步':'网页已刷新，需重新开启'):old.note};
  if(pilot7?.saved216&&pilot7.on)lastReserve216=pilot7;
  if(pilot7?.saved216&&(pilot7.raidPending216||pilot7.pendingTeam216))pilotSave7();
}catch(_){}
function pilotSave7(){
  let stored=true;
  try{sessionStorage.setItem(pilotKey7,JSON.stringify(pilot7))}catch(_){stored=false}
  if(typeof activeShift216==='function'){
    const next=pilot7?.saved216&&pilot7.on?pilot7:null;
    if(next!==lastReserve216){
      lastReserve216=next;
      window.dispatchEvent(new Event('pcp-reserve216'));
    }
  }
  return stored;
}
// A short background or offline interval also breaks an observation pair.
function breakSample216(){
  if(pilot7?.on&&pilot7.saved216){
    interruptClock216(pilot7,Date.now());
    if(pilot7.raidLive216){delete pilot7.raidLive216.observation;pilot7.raidLive216.losses=0}
  }
}
onWin('pcp-save-ready',watchRaid216);
onWin('offline',breakSample216);
onWin('pagehide',breakSample216);
onWin('visibilitychange',breakSample216);
let days8=[],owner8='',prev8=null,sampling8=false,next8=0;
async function sample8(){
  const t=Date.now(),s=saveSnapshot,owner=PCP.ugOwner(s);
  if(sampling8||!owner||tabOwner.blocked||paused||pureAFK||s.lockOnly||document.hidden||!Number.isInteger(s.story?.chapter))return;
  if(owner===owner8&&t<next8&&prev8?.ci===s.story.chapter)return;
  if(s.story.activity||s.rst?.why||s.candy?.run||s.bloc?.run){prev8=null;return}
  sampling8=true;
  try{
    const key='pcp-week8-'+owner;
    const X=await loadDataOnce('xp');
    if(owner!==owner8){
      const data=await stGet(key);
      days8=Array.isArray(data[key])?data[key]:[];prev8=null;owner8=owner;
    }
    if(PCP.ugOwner(saveSnapshot)!==owner||dead())return;
    const r=PCP.record8(days8,prev8,s,X,t);
    prev8=r.b;days8=r.days;next8=t+60000;
    if(days8.length)await stSet({[key]:days8});
  }finally{sampling8=false}
}
onWin('pcp-save-ready',()=>sample8().catch(()=>{}));
globalThis.__pcpMode8=()=>pilotLive7()?PCP.tasks83[pilot7.plan?.task]||PCP.presets8[pilot7.objective]?.[0]||'值守':'';
// Show the controller which actually owns movement, not merely the selected preset.
globalThis.__pcpHudGuide107=(now)=>{
  const reset=window.__pcpAutoResetState?.(),pilot=pilotLive7()?pilot7:null;
  if(paused||pureAFK)return null;
  const idle=window.__pcpIdle105?.()||'';
  if(wildLock&&wildLockRec?.status!=='free'||hunt||wildNav){
    if(!pilot&&!idle)return null;
    return ['✨ 闪光接管',idle||'结算后恢复挂机'];
  }
  if(reset?.on||window.__pcpStoneTravel105?.()){
    const x=window.__pcpStoneTarget?.(),key=x?.x?.gems?.[0]||x?.key;
    const label=key&&window.__pcpFarmLabel?.(key);
    const action=window.__pcpStoneTravel105?.()?'前往刷石地图':label?'刷 '+label:'整章循环';
    return [action,pilot?'管家等待 · 完成后继续挂机':idle];
  }
  if(idle)return [window.__pcpPatrol164?.()?'空闲练级':'等待切图',idle];
  if(!pilot)return null;
  const goal=globalThis.__pcpMode8?.()||'自动挂机';
  if(pilot.cycle166?.owns||pilot.cycle166?.off)return ['神奇糖果 · '+(pilot.cycle166.off?'复投已停':'循环复投'),pilot.note];
  if(pilot.slots164?.owns)return ['🎰 前台自动摇老虎机',pilot.slots164.status];
  const stalled=!pilotBusy7&&wait96();
  if(stalled)return ['暂停切图 · '+goal,stalled];
  const plan=pilot.objective==='auto'&&pilot.plan;
  const next=plan?.until&&plan.until>now&&plan.until<pilot.end;
  const detail=plan?.reason||plan?.skipped?.[0]?.why||'';
  const map=Number.isInteger(plan?.ci)&&wildData?.ch?.find(c=>c.i===plan.ci)?.label;
  const note=pilot.note||'';
  const title=map?goal+' · '+map:goal;
  const reason=detail||(!note||title.includes(note)?'':note);
  return [title,[reason,next?PCR.HM(plan.until)+' 换班复查':PCR.HM(pilot.end)+' 本轮结束'].filter(Boolean).join(' · ')];
};
function wait96(){
  if(globalThis.__pcpCasinoHold164?.())return '游戏城使用中，离开后恢复';
  if(paused||pureAFK)return '已暂停 · 请退出暂停或省电值守';
  if(document.hidden)return '等待游戏回到前台';
  if(navigator.onLine===false)return '等待网络恢复';
  if(tabOwner.blocked)return '其他标签页正在控制游戏';
  if(pilotUntil7>Date.now())return '手动操作中 · '+Math.ceil((pilotUntil7-Date.now())/1000)+' 秒后复查';
  if(saveSnapshot?.training?.paused)return '请恢复游戏战斗';
  if(saveSnapshot?.rst?.battleShiny)return '异色战斗中，暂不切图';
  if(saveSnapshot?.rst?.why)return '等待当前活动或战斗结算';
  if(document.querySelector('#modal-root.open,#evt-pick.open'))return '等待游戏弹窗关闭';
  if(huntBusy||wildNav)return '狙击操作中，暂不切图';
  if(!wildFresh()||saveSnapshot?.lockOnly||!wildData)return '等待游戏进度同步';
  return '';
}
function pilotSend7(reply='',error=''){
  if(typeof refreshPilot216==='function')refreshPilot216();
  const owner=PCP.ugOwner(saveSnapshot);
  const p=pilot7?.owner===owner?pilot7:null;
  const reset105=window.__pcpAutoResetState?.();
  const idle164=pending105?.owner===owner&&!pending105.resume&&!p?.on?window.__pcpIdle105?.():'';
  const state105=p?.on?{
    chapter:saveSnapshot?.story?.chapter,
    reset:reset105?.on?(window.__pcpStoneTarget?.()?.key||'loop'):'',
    idle:window.__pcpIdle105?.()||'',
    hunt:hunt?.id||((wildLock&&wildLockRec?.status!=='free')?(wildLock.formId||wildLock.id):null),
    busy:!!pilotBusy7,stamp:Date.now()
  }:null;
  fr?.contentWindow?.postMessage({pcp:'pilot-state',tk:PCP_TK,owner,reply,error,health:{...smooth74.info(),routes108:window.__pcpFlow108?.history(owner),runtime20:window.__pcpDiagnostics20?.(),days:owner===owner8?days8:[],hud:window.__pcpTickStats?.hudSkip||0},state:(p||idle164)?{...p,idle164,state105,raidLock96:!!(p?.on&&wildLock&&readQueue87().length),wait96:p?.on&&!pilotBusy7?wait96():'',stats:saveSnapshot&&!saveSnapshot.lockOnly?PCP.sessionStats(saveSnapshot):p?.stats}:null},'*');
}
raidNote88=()=>pilotLive7()&&pilot7.retryKey87&&/最佳出战队|核对推荐队伍|未开战|进入团战|正在打 ·|未确认进入|对应团战入口/.test(pilot7.note||'')?pilot7.note:null;
function pilotNote7(text){
  if(!pilot7||pilot7.note===text)return;
  pilot7.note=text;
  pilot7.log=[...(pilot7.log||[]),[Date.now(),text]].slice(-16);
  pilotSave7();pilotSend7();
}
function pilotLive7(){
  return !!(pilot7?.on&&pilot7.end>Date.now()&&pilot7.owner===PCP.ugOwner(saveSnapshot));
}
function pilotReadyBerry7(){
  return navigator.onLine!==false&&Date.now()>=pilotUntil7;
}
function pilotReady7(cycle=false){
  return (cycle===true||!globalThis.__pcpCasinoHold164?.())&&!window.__pcpFlow108?.blocked()&&!stoneBusy106()&&pilotLive7()&&!dead()&&!paused&&!pureAFK&&!document.hidden&&navigator.onLine!==false&&
    pilotUntil7<=Date.now()&&tabOwner.tick()&&wildFresh()&&!saveSnapshot.lockOnly&&
    !saveSnapshot.rst?.why&&!saveSnapshot.rst?.battleShiny&&!saveSnapshot.training?.paused&&
    !document.querySelector('#modal-root.open,#evt-pick.open')&&!huntBusy&&!wildNav;
}
function pilotStop7(reason){
  if(!pilot7)return;
  if(pilot7.saved216){
    pilot7.stopped216=Math.min(pilot7.end,Date.now());
    interruptClock216(pilot7,pilot7.stopped216);
  }
  pilot7.on=false;pilot7.interrupted=false;
  pilot7.note='';pilotNote7(reason);
}
function pilotHuman7(e){
  if(!e.isTrusted||!pilotLive7()||e.target?.closest?.('[data-pcp=afk]')||e.target?.closest?.('[data-pcp=night216],[data-pcp=nightHud216],[data-pcp=hud-night],[data-pcp=shift216]'))return;
  if(e.target?.closest?.('#screen-casino')&&!casinoManualGesture207(e))return;
  if(e.type==='click'&&!e.target?.closest?.('#screen-casino'))return;
  if(pilot7.cycle166&&(pilot7.cycle166.owns||e.target?.closest?.('#screen-shop,#screen-casino'))){
    pilot7.cycle166.off=true;pilot7.cycle166.owns=false;pilotSave7();
    pilotUntil7=Date.now()+90000;pilotNote7('已手动接管，本轮停止出售与复投');return;
  }
  if(pilot7.slots164?.owns&&e.target?.closest?.('#screen-casino')&&!e.target.closest('[data-slot-stop164]')){
    const a=pilot7.slots164;
    a.owns=false;a.off=true;a.status='已手动接管，本轮不再摇老虎机';
    pilotSave7();
  }
  pilotUntil7=Date.now()+90000;
  pilotNote7('手动操作，管家让出 90 秒');
}
onWin('pointerdown',pilotHuman7,true);onWin('click',pilotHuman7,true);onWin('keydown',pilotHuman7,true);
async function pilotFlash7(p,s){
  const started=Date.now(),generation108=routeId106,queue108=wildLockQueue;
  let worker,timer,closed=false;
  try{
    const result=await new Promise((resolve,reject)=>{
      timer=control20.deadline(27500,()=>reject(Error('timeout')));
      createPCPWorker('worker.js').then(w=>{
        if(closed||p!==pilot7||!pilotReady7()||!pilotBusy7||Date.now()-started>27500){w.terminate();resolve(null);return}
        worker=w;
        w.onmessage=e=>{if(e.data.t==='sevenDone')resolve(e.data.result);else if(e.data.t==='fail')reject(Error('plan'))};
        w.onerror=()=>reject(Error('worker'));
        w.postMessage({t:'seven',kind:'flash',mode:'rare',base:B.runtime.getURL('data/'),snap:s,queue:wildLockQueue});
      }).catch(reject);
    });
    if(generation108!==routeId106||queue108!==wildLockQueue||Math.floor(started/3600000)!==Math.floor(Date.now()/3600000)||!result?.timed||!pilotLive7()||pilot7!==p||saveSnapshot.huntCapture===false||!pilotReady7()||wildLock||hunt)return;
    const rows=result.rows.filter(x=>x.at>=saveSnapshot.wildN&&x.time<=p.end&&x.at-s.wildN<=5000);
    if(!rows.length)return;
    const {q,added}=PCP.appendPlan(wildLockQueue,saveSnapshot,wildData,rows.slice(0,1));
    if(added){persistWildLockQueue(q,{msg:'管家已补入 1 期'});p.planned++;pilotNote7('稀有补位 · '+wildNm(rows[0].formId))}
  }finally{closed=true;worker?.terminate();timer?.()}
}
// A reservation only needs exclusive control near its handoff. Leave a
// two-minute buffer and require a recent measured pace before using the gap.
function gap83(p,slots=false){
  if(slots)return slotsFree182();
  if(hunt)return false;
  if(!wildLock)return true;
  if(p?.objective!=='auto'||wildLockRec?.status!=='free')return false;
  const now=Date.now(),pace=saveSnapshot?.wildPace,n=wildLockRec.wait;
  return !!PCP.wildEta(pace,n,now)&&pace.at+n*pace.ms-now>(p?.saved216?handoffBudget216(p):120000);
}
function routes87(s,live,wx,now){
  const rt=live.routes105||window.__pcpFarmNow?.()?.LIVE?.routes105;
  if(!rt)return [];
  const ranks=PCP.stoneRanks105(s,wildData,live,wx,rt,now);
  for(const x of readQueue87()){
    const choices=ranks.get(x.k);
    if(choices?.length&&((x.want!=='s'&&!PCP.ownCnt(s.mega,x.k,false))||(x.want!=='n'&&!PCP.ownCnt(s.mega,x.k,true))))
      return choices.map(r=>({...r,keys:[x.k],per100:r.eff*100/r.share}));
  }
  return ranks.combos||[];
}
async function dispatch83(p,now){
  const intent=p.tasks,revision=p.revision216;
  const stillCurrent=()=>!p.saved216||p.tasks===intent&&revision===p.revision216;
  const {tasks}=PCP.schedule83(p.tasks,p.minutes);
  const needDex=tasks.includes('dex')&&saveSnapshot.huntCapture!==false;
  const needStone=tasks.includes('mega');
  const [live,wx,capture,species]=await Promise.all([needStone&&loadDataOnce('live'),(needStone||needDex)&&loadDataOnce('wx'),needDex&&loadDataOnce('capture'),needDex&&loadDataOnce('species')]);
  if(p!==pilot7||!pilotReady7()||!gap83(p)||!stillCurrent())return;
  const s=saveSnapshot;
  if(p.saved216&&(Date.now()+handoffBudget216(p)>=p.end||teamBlock216(s)))return;
  // Loading route data may span an hourly change or even a frozen tab.
  // Evaluate this decision at the time of the confirmed snapshot.
  if(p.saved216)now=Date.now();
  const conditions=p.saved216?PCP.nightConditions216(s,now):null;
  const currentSky=()=>conditions===null||!!saveSnapshot&&conditions===PCP.nightConditions216(saveSnapshot,Date.now());
  const stones=()=>needStone?routes87(s,live,wx,now):[];
  const maps=()=>needDex?PCP.atlas8(s,{wild:wildData,wx,capture,species},now,p.saved216?p:null).maps:[];
  const route=p.saved216?PCP.nightRoute216:PCP.next83;
  const pace=s.wildPace;
  const limit=p.saved216&&wildLock?Math.min(p.end,pace.at+wildLockRec.wait*pace.ms-handoffBudget216(p)):p.end;
  let plan=route(p,s,owner8===p.owner?days8:[],stones,maps,now,
    (begin,end)=>p.giantReturn83?giantPlan83(s,end):PCFarm150.route162(p.earn162,s,now,begin,end),limit);
  if(p.giantReturn83&&plan.task==='home')plan={...plan,...giantPlan83(s,plan.until)};
  else if(!p.saved216&&plan.index===-1){
    const home=PCFarm150.home164(s,p.earn162,now);
    if(home)delete home.team;
    plan=home?{...plan,...home,until:Math.min(home.until,plan.until)}:{...plan,ci:s.story.chapter,reason:'卡洛斯尚未解锁，留在原图'};
  }
  if(p.saved216&&p.failMap83>=3&&p.failedMap216===plan.ci&&plan.ci!==s.story.chapter){
    hold216(p,'连续三次未确认到达目标地图，请核对所在章节后继续');return;
  }
  if(p.saved216&&(!stillCurrent()||!currentSky()||Date.now()>=plan.until||plan.ci!==s.story.chapter&&Date.now()+(plan.cost216||0)>=limit))return;
  if(!await lead163(p,plan,s,now))return;
  if(p.saved216&&(!stillCurrent()||p!==pilot7||!pilotReady7()||s!==saveSnapshot||!gap83(p)||Date.now()+handoffBudget216(p)>=p.end))return;
  const label=PCP.tasks83[plan.task],dest=plan.ci;
  const changed=p.plan?.pace216!==plan.pace216||p.plan?.task!==plan.task||p.plan?.ci!==dest||p.plan?.slot!==plan.slot||p.plan?.reason!==plan.reason;
  p.plan=plan;
  p.nextMap=Math.min(plan.until,now+120000);
  const title=shiftRouteLabel216(plan);
  if(dest===s.story.chapter){
    if(p.saved216){p.failMap83=0;p.failedMap216=null}
    p.resume=false;
    if(changed){pilotNote7(title);pilotSave7();pilotSend7()}
    return;
  }
  // Take a value snapshot. A manual edit can mutate the current team in
  // place while a native map click is waiting for its acknowledgement.
  const expected=p.saved216?s.team.map(String):null;
  const sameTeam=team=>Array.isArray(team)&&team.length===expected.length&&team.every((u,i)=>String(u)===expected[i]);
  const permitted=()=>!expected||Date.now()+handoffBudget216(p)<p.end&&Date.now()<plan.until&&
    sameTeam(saveSnapshot?.team)&&(!saveSnapshot?.under?.slots?.some(x=>x?.mons?.some(u=>expected.includes(String(u)))))&&
    !saveSnapshot?.candy?.run?.mons?.some(u=>expected.includes(String(u)));
  const allowed=()=>stillCurrent()&&pilot7===p&&pilotReady7()&&gap83(p)&&Date.now()<plan.until&&currentSky()&&permitted()&&(!plan.auto163||saveSnapshot.team?.[0]===plan.leadUid);
  const approval=expected?(trainer,team)=>trainer&&PCP.ugOwner({seed:trainer})===p.owner&&sameTeam(team):null;
  if(!allowed())return;
  const accepted=await travelToChapter(dest,allowed,'轮班 · '+label,null,approval);
  if(!stillCurrent()||p!==pilot7||!pilotLive7())return;
  const receipt=parsedSave();
  if(p.saved216&&receipt?.trainer&&PCP.ugOwner({seed:{since:receipt.trainer.since??'',id:receipt.trainer.id??''}})!==p.owner){
    hold216(p,'切图回执属于其他训练家，请核对当前存档');return;
  }
  if(expected&&(accepted===false||!allowed()||receipt?.team&&!sameTeam(receipt.team)||PCP.wildShinyEnemy(receipt?.adv))){
    // Do not count a revoked gesture or a superseded receipt as a failure.
    // Wait for a fresh route decision before any subsequent map action.
    p.nextMap=0;p.plan=null;return;
  }
  const arrived=(!expected||!!receipt?.trainer&&sameTeam(receipt.team))&&receipt?.adv?.chapter===dest;
  p.resume=!arrived;
  if(p.saved216){
    if(p.failedMap216!==dest)p.failMap83=0;
    p.failedMap216=arrived?null:dest;
  }
  p.failMap83=arrived?0:Math.min(4,(p.failMap83||0)+1);
  if(p.saved216&&p.failMap83>=3){
    hold216(p,'连续三次未确认到达目标地图，请核对所在章节后继续');return;
  }
  p.nextMap=Math.min(plan.until,Date.now()+(arrived?120000:30000*2**p.failMap83));
  pilotNote7(arrived?title:'切图未确认，稍后复核 · '+label);
}
function shiftRouteLabel216(plan){
  const title=(plan.carry?'练满规划':PCP.tasks83[plan.task])+' · '+
    (wildData.ch.find(c=>c.i===plan.ci)?.label||PCFarm150.chapter162(plan.ci)?.label||'当前章节');
  return plan.pace216?title+' · 原图降至约 '+Math.round(plan.pace216)+' 次/时，'+plan.reason:title;
}
// A carry change must be acknowledged in the game save before any map click.
async function lead163(p,plan,s,now){
  if(!plan?.auto163)return true;
  plan.day164=PCP.ugDate(now);plan.phase164=PCP.wildPhaseAt(now);
  if(plan.wait163){
    p.nextMap=now+60000;
    pilotNote7(plan.reason);return false;
  }
  if(Date.now()>=plan.until||s!==saveSnapshot||p!==pilot7||!pilotReady7()||!gap83(p))return false;
  if(String(s.team?.[0])===String(plan.leadUid))return true;
  if(wildLock||hunt||p.retry163>now)return false;
  const team=PCFarm150.teams163(s,PCP.ugDate(now)).get(plan.carry);
  if(!team||team[0].u!==plan.leadUid)return false;
  const revision=p.revision216,intent=p.tasks;
  p.retry163=now+30000;
  const result=p.saved216?await rotateTeam216(team,p,plan):await pilotTeam7(team,p,plan);
  if(p!==pilot7||!pilotLive7()||p.saved216&&(revision!==p.revision216||intent!==p.tasks))return false;
  p.nextMap=0;
  if(p.saved216&&result.unknown216){hold216(p,'车头未确认，请核对队伍 · '+result.msg);return false}
  if(result.ok){
    p.retry163=0;p.fails163=0;
    pilotNote7('已调整首位 · '+plan.reason);
  }else{
    p.fails163=(p.fails163||0)+1;
    if(p.fails163>=3)pilotStop7('车头连续三次未确认，已停止本轮，请核对队伍');
    else pilotNote7('车头未确认，先不切图 · '+result.msg);
  }
  return false;
}

// Queue order wins among available raids. Verify the exact zone again at click time.

function chapterRaid90(raid,L,mega){
  const stone=mega.stones.find(v=>v.k===raid.key);
  if(!stone||!Number.isInteger(raid.mega))return null;
  const source=[stone.raidCh,...(stone.src||[]),...(stone.srcS||[])].join(' ');
  const ci=L.ch.findIndex(c=>c&&c[1]===raid.reg&&source.includes(c[0]));
  return ci<0?null:{k:raid.key,ci,reg:raid.reg,zone:9000000+raid.mega,name:stone.zh};
}
function raidTarget87(q,s,L,mega,now){
  for(const item of q){
    const k=item.k,raid=L.raids.find(r=>r.key===k);
    if(!raid)continue;
    const ordinary=PCP.ownCnt(s.mega,k,false)>0,shiny=PCP.ownCnt(s.mega,k,true)>0;
    if(!((!ordinary&&!raid.shiny&&item.want!=='s')||(!shiny&&item.want!=='n')))continue;
    const t=PCP.nextMegaHour(k,now);
    if(t==null||t>now||now>=t+3600000)continue;
    const target=chapterRaid90(raid,L,mega);
    if(target&&target.ci<=s.story.unlocked)return {...target,until:t+3600000};
  }
  return null;
}
async function recommend88(bid,p){
  if(globalThis.__pcpEconomy110?.())return null;
  publishSnapshot(true);
  const deadline=Date.now()+28800;
  const msg={pcp:'bossPlan',bid,mega:true,size:6,available88:true,owner:p.owner,deadline};
  const result=await new Promise(resolve=>{
    const cancel=control20.deadline(29000,()=>resolve(null));
    const done=r=>{cancel();resolve(r)};
    try{if(globalThis.browser)B.runtime.sendMessage(msg).then(done,()=>done(null));
      else B.runtime.sendMessage(msg,r=>done(B.runtime.lastError?null:r))}
    catch(_){done(null)}
  });
  if(!result?.ok||!Array.isArray(result.team)||result.owner!==p.owner)throw Error('未算出可上场的最佳队伍');
  const team=result.team.map(String);
  if(team.length!==6||new Set(team).size!==6||!team.every(u=>saveSnapshot.mons.some(m=>String(m.u)===u&&(!m.w||m.w==='box'))))throw Error('队员已被占用，等待重算');
  return team;
}
async function queuedRaid87(p,s,now){
  const smart=!!p.saved216,revision=p.revision216;
  if(smart&&(!p.tasks?.includes('mega')||!p.on||!Array.isArray(s.mons)||teamBlock216(s)||
     now+handoffBudget216(p)>=p.end||p.raidPending216))return false;
  const q=readQueue87();if(!q.length||PCP.stoneCheck(null,'',s).block)return false;
  const day=smart&&PCP.ugDate(now),queue=smart&&JSON.stringify(q);
  const [live,mega]=await Promise.all([loadDataOnce('live'),loadDataOnce('mega')]);
  const target=raidTarget87(q,s,live,mega,now);
  if(!target)return false;
  const {ci,k,reg,zone,name,until}=target;
  if(smart&&p.skipRaid216?.k===k&&now<p.skipRaid216.until)return false;
  const current=()=>p===pilot7&&p.on&&(!smart||(
    revision===p.revision216&&p.tasks?.includes('mega')&&p.owner===PCP.ugOwner(saveSnapshot)&&
    day&&day===PCP.ugDate()&&!conflict103()&&navigator.onLine!==false&&
    !document.hidden&&!paused&&!pureAFK&&Date.now()>=pilotUntil7&&tabOwner.tick()&&
    Date.now()<until&&Date.now()+handoffBudget216(p)<p.end&&JSON.stringify(readQueue87())===queue));
  if(smart&&!current())return false;
  const active=()=>{const a=parsedSave()?.adv;return a?.battle?.megaRaid===k||a?.zone?.mch===k};
  const allowed=picker=>{
    if(smart&&(!current()||!Array.isArray(saveSnapshot?.mons)||!picker?.nodeType&&teamBlock216(saveSnapshot)))return false;
    const a=parsedSave()?.adv;
    if(lease20&&!control20.valid(lease20)||stoneBusy106()||AUTO.who&&AUTO.who!=='mega87'&&AUTO.until>Date.now())return false;
    if(picker?.nodeType){
      if(document.querySelector('#evt-pick.open')!==picker||!pilotLive7()||paused||dead()||pureAFK||document.hidden||navigator.onLine===false||pilotUntil7>Date.now()||!tabOwner.tick()||huntBusy||wildNav||document.querySelector('#modal-root.open'))return false;
    }else if(!pilotReady7())return false;
    return p===pilot7&&!hunt&&!wildLock&&!travelling&&Date.now()<until&&
      a&&!a.event&&!a.zone&&!a.tower&&!a.league&&!a.pending&&!a.paused&&!PCP.wildShinyEnemy(a)&&
      raidTarget87(readQueue87(),saveSnapshot,live,mega,Date.now())?.k===k;
  };
  if(active()){pilotNote7('正在打 · '+name);return true}
  if(p.retryKey87===k&&now<p.retry87)return true;
  function failed(reason){
    if(!smart||p!==pilot7||!p.on)return false;
    if(p.raidPending216){
      hold216(p,name+' · 开战结果未确认，已暂停，本时段不再自动提交');return true;
    }
    if(!current())return true;
    const count=(p.failedRaid216?.k===k&&p.failedRaid216.until===until?p.failedRaid216.count:0)+1;
    p.failedRaid216={k,until,count};
    if(count>=2){
      hold216(p,name+' · 连续两次未能核对编队或入口，请手动检查 · '+reason);return true;
    }
    return false;
  }
  let lease20;
  if(!allowed()||!(lease20=autoTake('mega87',75000)))return true;
  try{
    p.retryKey87=k;p.retry87=now+30000;
    pilotNote7('计算最佳出战队 · '+name);
    const team=await recommend88(zone-9000000,p);
    if(!allowed())return true;
    if(smart)allowed.beforeRaid216=()=>{
      if(!current()||!wildFresh()||p.raidPending216||!Array.isArray(saveSnapshot?.mons)||team.length!==6||new Set(team.map(String)).size!==6||
        teamBlock216({...saveSnapshot,team}))return false;
      // Persist before the only irreversible click. A reload cannot replay
      // a request whose game receipt was never observed.
      p.raidPending216={k,zone,day,until,revision,at:Date.now()};
      pilotSave7();
      try{
        const saved=JSON.parse(sessionStorage.getItem(pilotKey7));
        if(saved?.owner===p.owner&&JSON.stringify(saved.raidPending216)===JSON.stringify(p.raidPending216))return true;
      }catch(_){}
      delete p.raidPending216;hold216(p,'无法保存本次团战请求，未开战');return false;
    };
    pilotNote7('核对推荐队伍 · '+name);
    const result=await wlClickMapChapter(ci,reg,'mega87',allowed,false,zone,team);
    if(pilot7!==p||!pilotLive7())return true;
    const arrived=result.ok&&await wlWaitDom(active,4500,150);
    if(pilot7!==p||!pilotLive7())return true;
    if(smart&&(!current()||!wildFresh()||!active()||!p.raidPending216||!arrived)){
      if(!result.aborted||p.raidPending216){
        if(!failed(result.msg||'未确认进入'))pilotNote7(name+' · 未开战，核对后最多再试一次');
      }
      return true;
    }
    if(arrived){
      if(smart){
        p.raidLive216={k,zone,day,revision,losses:0};
        delete p.raidPending216;delete p.failedRaid216;
      }
      p.resume=true;p.nextMap=0;p.retry87=Date.now()+10000;
      pilotNote7('已进入团战 · '+name);offerSave('mega-queue',true);
    }else{
      pilotNote7(name+' · '+(result.msg||'未确认进入，稍后重试'));
      if(allowed()&&document.querySelector('#screen-map.active'))document.querySelector('#tabs [data-screen="adventure"]:not(.locked)')?.click();
    }
  }catch(err){
    if(pilot7===p&&pilotLive7()){
      if(failed('编队或入口不可用'))return true;
      p.retry87=Date.now()+30000;
      pilotNote7(name+' · 未开战，稍后重试 · '+String(err.message||err).slice(0,64));
    }
  }finally{autoFree('mega87',lease20)}
  return true;
}
// A foreground slot batch belongs to the explicitly started rotation.
// The serialized receipt is written before clicking. Never replay a pending bet.
// Rare-candy runs use native controls. Never write the save or infer a win.
function cycle166(p,s,now){
  const a=p.cycle166;
  if(!a||a.off||now<a.next||p!==pilot7||s!==saveSnapshot||p.owner!==PCP.ugOwner(s))return false;
  const q=x=>document.querySelector(x),shop=q('#screen-shop.active'),cs=q('#screen-casino.active');
  function stop(reason){
    a.off=true;a.owns=false;a.wait=null;
    pilotNote7('复投停止 · '+reason);pilotSave7();return true;
  }
  if(!a.owns&&(shop||cs||!q('#screen-adventure.active')))return false;
  // Do not deadlock the wild handoff: an owned foreground cycle may
  // reconcile its pending receipt and leave, but may not spend again.
  const yielding=!gap83(p);
  if(yielding&&!a.owns)return false;
  if(!pilotReady7(true)||panelActive||!document.hasFocus()||travelling||p.resume||
     s.linkSide==='to'||s.story?.pending||s.story?.activity||s.candy?.run||s.bloc?.run||s.tower?.runFloor||
     wildDomGuard207(s.rst))return !!a.owns;
  if(!a.owns&&(!p.plan?.leadUid||p.plan.ci!==s.story?.chapter||p.plan.leadUid!==s.team?.[0]||s.cur?.foe))return false;
  const bag=saveObject?.bag166,coins=bag?.coin??0;
  if(!bag||!a.stock||![10,25,50,100].includes(a.pct)||![coins,s.money,a.cash,a.coins,a.spent].every(x=>Number.isSafeInteger(x)&&x>=0))return stop('余额未同步');
  let lease20;
  if(!(lease20=autoTake('cycle166',1200)))return !!a.owns;
  try{
    const on=x=>x.getAttribute('aria-pressed')==='true'||x.classList.contains('on');
    if(cs&&Array.from(cs.querySelectorAll('.cs-auto')).some(on))return stop('原生自动已开启');
    if(a.owns&&!(shop||cs))return stop('已离开操作页面');
    const w=a.wait;
    if(w){
      if(now-w.at>90000)return stop('未确认上一步，未重复点击');
      if(w.kind==='sell'){
        const count=bag[w.key]??0;
        if(count===w.before)return true;
        if(count!==a.stock[w.key]&&!(count===0&&!a.stock[w.key]))return stop('库存变化');
        a.sold+=w.qty;
      }else if(w.kind==='slots'){
        const n=s.casino?.sq?.[w.key]||0;
        if(n===w.before)return true;
        if(n!==w.before+1||coins<w.coins)return stop('转轮进度异常');
        if(!a.route217||coins!==w.coins+PCP.slotWin164(s,w.qty,w.before))return stop('转轮收益变化');
        a.route217.sq[w.key]=n;
        if(--a.route217.picks[0].steps===0)a.route217.picks.shift();
        a.spent+=w.cost;
      }else{
        if(coins===w.coins)return true;
        if(coins!==w.coins-w.cost)return stop('弹珠扣币异常');
        if(saveObject.flying166||now-w.at<8000||cs?.querySelector('.cs-ballsv')?.textContent.trim()!=='0')return true;
        a.balls+=w.qty;
      }
      a.wait=null;pilotSave7();
    }
    if(cs?.querySelector('.cs-slots .cs-mult:disabled')||saveObject.flying166)return true;
    function nav(name){
      const b=q('#side [data-screen="'+name+'"]:not(.locked),#tabs [data-screen="'+name+'"]:not(.locked)');
      if(!b||b.disabled||b.getAttribute('aria-disabled')==='true')return stop('入口未开放');
      a.owns=name!=='adventure';a.next=now+1500;pilotSave7();b.click();return true;
    }
    const remaining=p.end-now;
    function finish(){
      if(a.owns)nav('adventure');
      if(a.off)return true;
      a.next=now+Math.min(1800000,Math.max(60000,remaining-300000));a.route217=null;a.speed217=0;a.phase='sell';a.round=0;
      p.nextMap=0;pilotSave7();pilotNote7('继续刷图 · 已卖 '+a.sold+' 件 · 已投 '+a.balls+' 球');return true;
    }
    if(yielding||remaining<20000){
      finish();
      if(yielding&&!a.off)pilotNote7(q('#screen-adventure.active')?'已让出前台，等待预约或捕捉结算':'已停复投，尚未确认返回冒险页');
      return true;
    }
    function commit(wait,button,text){
      if(a.off||!a.owns||!pilotReady7(true)||!document.hasFocus()||!gap83(p)||!wildFresh()||!button.isConnected||button.disabled||
         p!==pilot7||s!==saveSnapshot||p.owner!==PCP.ugOwner(s)||wildDomGuard207(s.rst))
        return stop('状态变化，未操作');
      a.wait=wait;
      if(!pilotSave7())return stop('无法记录待确认动作，未操作');
      button.click();pilotNote7(text);return true;
    }
    const budget=Math.floor((s.money-a.cash+a.spent)*a.pct/100)-a.spent;
    const usable=coins-a.coins;
    if(a.phase==='sell'){
      const key=Object.keys(bag).find(k=>sellable224(k,s)&&Number.isSafeInteger(bag[k])&&bag[k]>(a.stock[k]??0));
      if(key){
        if(!shop)return nav('shop');
        const button=shop.querySelector('[data-sh-mode="sell"]');
        if(!button)return stop('未找到出售页');
        if(!button.classList.contains('on')){button.click();return true}
        const row=shop.querySelector('.sh-sell[data-id="'+key+'"]'),input=row?.querySelector('.sh-qty'),sell=row?.querySelector('button.sell');
        const qty=bag[key]-(a.stock[key]??0);
        if(!input||!sell||sell.disabled||+input.max!==bag[key]||!Number.isSafeInteger(qty)||qty<=0||qty>bag[key])return stop('出售数量不符');
        input.value=String(qty);input.dispatchEvent(new Event('input',{bubbles:true}));
        if(+input.value!==qty||+input.max!==bag[key]||!sell.isConnected||sell.disabled||!wildFresh())return stop('背包已变化');
        return commit({kind:'sell',key,qty,before:bag[key],at:now},sell,'出售新增道具 · '+qty+' 件');
      }
      if(budget<2500&&usable<5)return finish();
      a.phase='slots';
    }
    if(a.phase==='slots'&&(budget<2500||usable>=3000||remaining<60000))a.phase='pachi';
    if(a.phase==='pachi'&&usable<5){
      a.route217=null;
      if(++a.round>5||remaining<60000||!a.owns)return finish();
      a.phase='sell';return true;
    }
    if(!cs)return nav('casino');
    if(cs.dataset.tab!==a.phase){
      const tab=cs.querySelector('[data-cs-tab="'+a.phase+'"]');
      if(!tab||tab.disabled||tab.classList.contains('locked'))return stop('机器未开放');
      tab.click();if(cs.dataset.tab!==a.phase)return stop('切换失败');return true;
    }
    const spin=a.phase==='slots',root=cs.querySelector(spin?'.cs-slots':'.cs-pachi');
    const mult=root?.querySelector(spin?'.cs-mult':'.cs-pqty'),btn=root?.querySelector(spin?'.cs-start':'.cs-launch');
    if(!btn||!mult||!btn.getClientRects().length||!root.querySelector('.cs-auto'))return stop('按钮未就绪');
    if(btn.disabled||mult.disabled)return true;
    if(spin&&!a.route217?.picks?.length){
      const mode=advisor217.mode(s),amount=Math.min(s.money,budget);
      const available={...s,casino:{...s.casino,coins:usable}};
      a.route217=advisor217.select(available,amount,mode,true,true);
      if(mode==='quick'&&a.route217){
        const speed=advisor217.speed(a.route217,usable);
        if(speed<Math.max((a.speed217||0)*.5,advisor217.hour(s)*2.310625/9000000000)){
          a.route217=null;
          if(usable>=5){a.phase='pachi';return true}
          return finish();
        }
        if(!a.speed217)a.speed217=speed;
      }
      if(!a.route217){if(usable>=5){a.phase='pachi';return true}return finish()}
    }
    const debit=spin&&PCP.slotDebit212(s,a.route217);
    if(spin&&!debit)return stop('倍率或余额变化');
    const qty=spin?debit.m:[100,50,10,5,1].find(x=>x*5<=usable);
    const number=el=>Number((el?.textContent||'').replace(/[^0-9]/g,''));
    for(let i=0;i<5&&number(mult)!==qty;i++)mult.click();
    const cost=qty*(spin?2500:5),key=qty+'x3';
    if(number(mult)!==qty||number(btn.querySelector('.cs-betv'))!==cost||!wildFresh()||btn.disabled||!btn.isConnected)return stop('单价或余额变化');
    if(!spin&&root.querySelector('.cs-ballsv')?.textContent.trim()!=='0')return stop('有待结算弹珠');
    return commit({kind:a.phase,key,qty,coins,cost,before:s.casino?.sq?.[key]||0,at:now},btn,
      spin?'摇老虎机 · '+cost+' ₽':'弹珠 · '+qty+' 球，等待结算');
  }catch(_){return stop('页面状态异常')}finally{autoFree('cycle166',lease20)}
}

function slots164(p,s,now){
  const a=p.slots164;
  if(!a||a.off||now<a.next||![10,25,50,100].includes(a.pct)||p.objective!=='auto'||p!==pilot7||s!==saveSnapshot)return false;
  const screen=()=>document.querySelector('#screen-casino.active');
  function end(reason,stop=false,delay=300000){
    if(a.owns&&screen()&&pilotReady7()&&!panelActive&&document.hasFocus()&&!document.querySelector('.cs-slots .cs-mult:disabled'))
      document.querySelector('#tabs [data-screen="adventure"]:not(.locked),#side [data-screen="adventure"]:not(.locked)')?.click();
    a.owns=false;a.next=now+delay;a.off=stop;a.status=reason;
    a.batch=null;a.wait=null;pilotSave7();pilotNote7('老虎机 · '+reason);return true;
  }
  const plan=p.plan;
  const safe=()=>p===pilot7&&s===saveSnapshot&&pilotReady7()&&gap83(p,true)&&!panelActive&&document.hasFocus()&&
    p.owner===PCP.ugOwner(s)&&p.end>Date.now()+15000&&!travelling&&!p.resume&&
    s.linkSide!=='to'&&!s.story?.pending&&!s.story?.activity&&!s.cur?.foe&&!s.candy?.run&&!s.bloc?.run&&!s.tower?.runFloor&&
    !(wildDomGuard207(s.rst)||document.querySelector('#evt-pick.open,#modal-root.open'));
  if(!safe())return false;
  if(!plan||!['resources','xp','home'].includes(plan.task)||plan.ci!==s.story?.chapter||
     plan.until<=now+15000||p.nextMap<=now||now-(p.active||p.start)>240000){
    if(a.owns&&!a.wait&&screen())return end('让出前台，继续轮班',false,30000);
    return false;
  }
  if(!Number.isSafeInteger(s.money)||s.money<0||!s.seed?.id||!s.seed?.since)return false;
  const c=s.casino||{},seq=k=>c.sq?.[k]??0;
  if(a.batch&&a.batch.rules!==216)return end('规划规则已更换，请按新预算重算',true);
  if(a.wait){
    const w=a.wait,receipt=PCP.slotReceipt212(s,a,a.batch);
    if(receipt==='pending')return now-w.time>=60000?end('未确认结算，本轮停止',true):true;
    if(receipt!=='ok')return end('实收与预估不符，本轮停止',true);
    a.spent+=w.cost;pilotSave7();
  }
  if(a.owns&&!screen())return end('页面已变化，暂停这一批',false,90000);
  if(!a.owns&&!document.querySelector('#screen-adventure.active'))return false;
  if(a.owns&&screen()?.querySelector('.cs-slots .cs-mult:disabled')&&now-(a.lastSpin||now)>60000)
    return end('转盘长时间未就绪，本轮停止',true);
  if(a.owns&&screen().querySelector('.cs-slots .cs-mult:disabled'))return true;
  if(a.batch&&!a.batch.picks.length)return end('已转 '+a.turns+' 把，实收 '+a.won+' 枚');
  if(!a.batch){
    // Percentage applies once to starting money and subsequent new income only.
    const reserve=Math.ceil(Math.max(0,s.money+a.spent)*(100-a.pct)/100);
    const budget=s.money-reserve;
    if(budget<2500||a.lastBudget===budget){a.next=now+60000;return false}
    const mode=advisor217.mode(s);
    const choice=advisor217.select(s,budget,mode,false,false);
    const wait=mode==='quick'&&Math.min(plan.until,p.end)-now>300000&&advisor217.wait(s,budget,choice,a.pct);
    if(wait&&wait.min*60000<Math.min(plan.until,p.end)-now)return end('继续挂机约 '+wait.min+' 分钟再评估，预计 '+wait.out+' 枚',false,Math.min(300000,wait.min*60000));
    a.lastBudget=budget;
    if(!choice)return end('当前预算无代币收益，等新收入');
    a.batch=choice;
    a.status='预算 '+budget+' ₽ · 预计 '+choice.out+' 枚';
  }
  let lease20;
  if(!safe()||!(lease20=autoTake('slots164',1400)))return false;
  try{
    if(!a.owns){
      const nav=document.querySelector('#side [data-screen="casino"]:not(.locked),#tabs [data-screen="casino"]:not(.locked)');
      if(!nav||nav.disabled||nav.getAttribute('aria-disabled')==='true')return end('游戏城未开放');
      nav.click();a.owns=true;a.lastSpin=now;
      if(!screen())return end('游戏城尚未就绪');
      pilotNote7('老虎机 · '+a.status);
      return true;
    }
    const root=screen(),q=x=>root.querySelector(x),isOn=x=>x?.getAttribute('aria-pressed')==='true'||x?.classList.contains('on');
    if(root.querySelector('#cs-root')?.hidden||Array.from(root.querySelectorAll('.cs-auto')).some(isOn))
      return end('原生自动运行或页面未就绪，本轮停止',true);
    if(root.dataset.tab!=='slots'){
      const tab=q('[data-cs-tab="slots"]');
      if(!tab||tab.disabled||tab.classList.contains('locked'))return end('未找到老虎机');
      tab.click();
      if(root.dataset.tab!=='slots')return end('未确认老虎机页面',true);
      return true;
    }
    const bet=q('.cs-slots .cs-start'),mult=q('.cs-slots .cs-mult'),auto=q('.cs-slots .cs-auto');
    if(!bet||!mult||auto?.getAttribute('aria-pressed')!=='false'||!bet.getClientRects().length)return end('按钮不可用，本轮停止',true);
    if(mult.disabled||bet.disabled)return true;
    const pick=a.batch.picks[0],debit=PCP.slotDebit212(s,a.batch);
    if(!debit)return end('余额或进度变化，本轮停止',true);
    const {m,key,cost}=debit;
    const current=()=>Number(mult.textContent.trim().replace(/^[×x]/,''));
    for(let i=0;i<5&&current()!==m;i++)mult.click();
    const price=Number((bet.querySelector('.cs-betv')?.textContent||'').replace(/[^0-9]/g,''));
    if(current()!==m||price!==cost)return end('倍率或单价不符，本轮停止',true);
    if(!safe()||screen()!==root||mult.disabled||bet.disabled)return false;

    a.lastSpin=now;a.wait={time:now,key,at:seq(key),coins:c.coins||0,m,cost};
    a.status='×'+m+' · 本档余 '+pick.steps+' 把 · 已收 '+a.won+' 枚';
    // A refresh must not forget an in-flight spin.
    try{sessionStorage.setItem(pilotKey7,JSON.stringify(p))}catch(_){return end('无法记录进度，本轮停止',true)}
    bet.click();pilotSend7();return true;
  }catch(_){return end('操作未确认，本轮停止',true)}
  finally{autoFree('slots164',lease20)}
}
// Check only the six active slots and outbound teams. Never write the save.
function teamBlock216(s,shift=null){
  const ids=s?.team;
  if(!Array.isArray(ids)||ids.length!==6||ids.some(u=>typeof u==='string'?!u.trim():!Number.isSafeInteger(u)||u<=0))return '队伍未满 6 只，请先补齐';
  const roster=new Set(ids.map(String));
  if(roster.size!==6)return '队伍成员重复，请核对编队';
  if(s.under?.slots?.some(slot=>slot?.mons?.some(u=>roster.has(String(u)))))return '队员已派往地下，请先补位';
  if(s.candy?.run?.mons?.some(u=>roster.has(String(u))))return '队员正在糖果工厂，请先补位';
  if(Array.isArray(s.mons)){
    const found=new Set();
    let due=0;
    for(const m of s.mons){
      const id=String(m?.u);
      if(!roster.has(id))continue;
      if(found.has(id))return '队员位置重复，请等待同步';
      if(m.w&&m.w!=='box')return '队员已离队，请先补位';
      if(shift?.rotate&&id!==String(ids[0])&&m.l>=(shift.lines?.[m.r]||100)){
        due|=1<<ids.findIndex(uid=>String(uid)===id);
      }
      found.add(id);
    }
    if(found.size!==6)return '队伍名单缺员，请重新核对';
    // Crossing a feeding line invalidates the passenger choice immediately.
    // Do not scan the box again or bypass a failed-operation cooldown.
    if(shift?.rotate){
      if((due&~(shift.due216||0))&&!shift.fail8)shift.checkTeam=0;
      shift.due216=due;
    }
  }
  return '';
}
// Only follow encounters started by this rotation. Battles are counted at
// start. A loss needs an observed enemy, a single attempt increment and no
// win. Missing observations, another phase or a different team break the run.
function watchRaid216(){
  const p=pilot7,r=p?.raidLive216;
  if(!p?.saved216||!p.on||!r)return;
  const now=Date.now(),s=saveSnapshot,full=saveObject,a=full?.adv,z=a?.zone;
  if(document.hidden||paused||pureAFK||navigator.onLine===false||!wildFresh()||s?.lockOnly||conflict103()||
     now<pilotUntil7||window.__pcpFlow108?.blocked()){
    delete r.observation;r.losses=0;return;
  }
  if(p.owner!==PCP.ugOwner(s)||r.day!==PCP.ugDate(now)||r.revision!==p.revision216||
     !z||z.mch!==r.k||String(z.id)!==String(r.zone)){
    delete p.raidLive216;return;
  }
  const team=full.road?.length?full.road:full.eventTeams?.['zone:'+r.zone];
  if(!Array.isArray(team)||team.length!==6||new Set(team.map(String)).size!==6){
    hold216(p,'团战队伍不足六人，已停止自动挑战。请核对游戏内战斗');return;
  }
  const live=a.battle&&String(a.battle.zone)===String(z.id)?a.battle:null;
  const foe=live?.enemies?.[0];
  const uid=foe?.uid!=null?String(foe.uid):'';
  const b=full.stats?.battles,w=full.stats?.wins,t=z.tries;
  if(![b,w,t].every(x=>Number.isSafeInteger(x)&&x>=0)||a.paused||a.battle&&!uid){
    delete r.observation;r.losses=0;return;
  }
  const phase=JSON.stringify([team.map(String),foe?.id??z.foe,live?.elite??z.elite??0,live?.chroma??z.chroma??0]);
  const prev=r.observation;
  if(prev){
    const same=uid===prev.uid;
    const continuous=phase===prev.phase&&now>=prev.at&&now-prev.at<=45000&&
      b===prev.b+Number(!!uid&&!same);
    if(!continuous||w!==prev.w||same&&t!==prev.t||t<prev.t||t>prev.t+1){
      r.losses=0;delete r.observation;
    }else if(!same&&t===prev.t+1){
      delete r.observation;
      r.losses=(r.losses||0)+1;
      if(r.losses>=3){
        hold216(p,'同一队伍团战已连败 3 次，已停止自动挑战。请检查队伍和游戏内自动再战');return;
      }
    }else if(!uid)return; // Results may settle one snapshot after combat ends.
    else if(!same)r.losses=0;
  }
  if(uid)r.observation={uid,b,w,t,phase,at:now};
}
// Only two nearby, verified observations can establish a productive interval.
// Do not extrapolate across a frozen browser, a different account or a reload.
// These are differences between consecutive full foreground observations.
// Never turn gold, expected loot, inventory at startup or time asleep into
// earned candy. At most one six-seat sample is retained per session.
function balanceSample216(p,s,at){
  if(!s?.items||!s.seed||PCP.ugOwner(s)!==p.owner)return null;
  const keys=['rare-candy','exp-candy-big','exp-candy-xl','exp-candy-m','exp-candy-s','starf-berry','belue-berry'];
  const counts=keys.map(k=>s.items[k]??0);
  if(!counts.every(n=>Number.isSafeInteger(n)&&n>=0))return null;
  const list=s.under?.slots;
  let road=0,later=0,due=0,missing=0;
  for(const slot of list||[]){
    if(!slot||!slot.mons?.length)continue;
    if(slot.rc!=null)due++;
    else if(!Number.isFinite(slot.end)||slot.end<=0||slot.end>Number.MAX_SAFE_INTEGER)missing++;
    else if(slot.end<=at)due++;
    else {road++;if(slot.end>p.end)later++}
  }
  const dex=s.dexCaught?.length,shiny=s.dexShiny?.length;
  const sample={at,counts,dex,shiny,underground:Array.isArray(list)?{road,later,due,missing}:null};
  // Reuse the level worker's six-seat observation. No second box scan.
  const lv=typeof saveLv!=='undefined'&&saveLv;
  if(lv?.mult>0&&Number.isInteger(lv.cap)&&s===saveSnapshot&&saveLvObservation?.team&&s.team?.length===6){
    const line=p.lines||[100,...PCFarm150.target(p.earn162?.level).lines];
    const members=saveLvObservation.team;
    if(!members.every(x=>s.team[x.slot]===x.uid))return sample;
    sample.party=JSON.stringify([s.team,lv.mult,lv.cap,line,s.story?.chapter]);
    sample.xp=members.map(x=>{
      const goal=Math.min(lv.cap,line[x.r]);
      const left=x.level>=goal?0:PCC.candyXpTo({l:x.level,x:x.xp,r:x.r},goal,lv);
      return [x.slot,x.r,left];
    });
  }
  return sample;
}
function difference216(m,next){
  const prev=m.balance216;
  if(!prev||prev.at!==m.at||!next)return;
  const total=m.received216||={pairs:0,counts:[0,0,0,0,0,0,0],xp:0,matched:0};
  total.pairs++;
  let sameCandy=true;
  for(let i=0;i<total.counts.length;i++){
    const delta=next.counts[i]-prev.counts[i];
    total.counts[i]+=delta;
    if(i<5&&delta)sameCandy=false;
  }
  for(const k of ['dex','shiny']){
    if(Number.isSafeInteger(prev[k])&&Number.isSafeInteger(next[k])&&next[k]>=prev[k])
      total[k]=(total[k]||0)+next[k]-prev[k];
  }
  if(!sameCandy||!prev.party||prev.party!==next.party||!next.xp?.length||prev.xp.length!==next.xp.length)return;
  let gain=0;
  for(let i=0;i<next.xp.length;i++){
    const [seat,rank,left]=next.xp[i],[oldSeat,oldRank,old]=prev.xp[i];
    if(seat!==oldSeat||rank!==oldRank||!Number.isSafeInteger(old)||!Number.isSafeInteger(left)||old<left||left<0)return;
    gain+=old-left;
  }
  total.matched++;total.xp+=gain;
}
function balanceReport216(p){
  const m=p.clock216,t=m?.received216,u=m?.balance216?.underground;
  const sign=n=>n==null?'—':n>0?'+'+n:String(n);
  const report=[];
  if(t?.pairs){
    const [rare,big,xl,medium,small,star,belue]=t.counts.map(sign);
    report.push('已入账净变 · 神奇糖 '+rare+' · 经验糖 L '+big+' / XL '+xl+' / M '+medium+' / S '+small,
      '星桃 '+star+' · 靛莓 '+belue+' · 普通图鉴 '+sign(t.dex)+' · 闪光图鉴 '+sign(t.shiny),
      '到喂糖线的有效经验 '+(t.matched?'+'+t.xp:'未核实')+'（限同图同队、糖量不变的连续记录）');
  }else report.push('还没有连续的库存记录');
  if(u)report.push('地下 '+new Date(m.balance216.at).toTimeString().slice(0,5)+' 记录 · 在途 '+u.road+'（跨截止 '+u.later+'） · 待核实结算 '+u.due+(u.missing?' · 时间不明 '+u.missing:''));
  report.push('只看前台库存变化，可能包含手动操作。未把在途奖励和金币折算成糖。');
  return report.join('\n');
}
function measure216(p,now,s,wait=''){
  const m=p.clock216||={at:0,run:0,idle:0,wait:0,fights:0,wild:0};
  const at=Math.min(now,p.end),dt=at-m.at;
  if(dt<0){m.valid=false;PCP.nightPace216?.(p,null,now);return}
  if(!dt)return;
  const battles=s?.battles,wild=s?.wildN;
  const valid=!!s&&!wait&&Number.isSafeInteger(wild)&&wild>=0&&
    (battles==null||Number.isSafeInteger(battles)&&battles>=0);
  const sample=valid&&now<=p.end?balanceSample216(p,s,at):null;
  if(m.at>0&&dt<=45000&&m.at>=p.start){
    if(m.waiting&&wait)m.wait+=dt;
    else if(m.valid&&valid&&wild>=m.lastWild&&
      (battles==null&&m.lastBattles==null||battles!=null&&m.lastBattles!=null&&battles>=m.lastBattles)){
      difference216(m,sample);
      const n=wild-m.lastWild,done=(battles||0)-(m.lastBattles||0);
      if(n||done){m.run+=dt;m.wild+=n;m.fights+=done}
      else m.idle+=dt;
    }
  }
  if(p.plan?.rolling216){
    if(!m.valid||m.at<=0||dt>45000||wild<m.lastWild||
       battles!=null&&battles<m.lastBattles)PCP.nightPace216(p,null,at);
    PCP.nightPace216(p,valid?s:null,at);
  }
  if(sample)m.balance216=sample;
  m.at=at;m.valid=valid;m.waiting=wait;m.lastWild=wild;m.lastBattles=battles;
}
function interruptClock216(p,now){
  const m=p.clock216;
  if(m){m.valid=false;m.waiting='';m.at=Math.max(m.at,Math.min(now,p.end))}
  p.sample216=0;p.sync216=null;
  PCP.nightPace216?.(p,null,now);
}
function clockReport216(p,now){
  const m=p.clock216;
  if(!m)return '';
  const elapsed=Math.max(0,Math.min(p.end,p.stopped216||now)-p.start);
  const unknown=Math.max(0,elapsed-m.run-m.wait-m.idle);
  const span=ms=>ms<60000?Math.floor(ms/1000)+'秒':Math.floor(ms/60000)+'分';
  const title=p.stopped216&&p.stopped216<p.end?'本轮结束':p.end<=now?'本轮到点':'本轮记录';
  return title+' · 有进度 '+span(m.run)+' · 等待 '+span(m.wait)+' · 无进度 '+span(m.idle)+
    ' · 暂停或未核实 '+span(unknown)+' · 已观察 '+m.fights+' 战 / '+m.wild+' 次野生计数。仅计连续采样，未推算收益。';
}
function waitForSync216(p,now,reason){
  if(reason!=='等待游戏进度同步'||!wildData){
    p.sync216=null;return;
  }
  let mark=p.sync216;
  if(!mark||now<mark.last||now-mark.last>45000)mark=p.sync216={last:now,next:now+60000,count:0};
  mark.last=now;
  if(now<mark.next)return;
  if(mark.count>=2)return hold216(p,'进度同步超时，已停止重试，请核对存档后继续');
  mark.next=now+60000;mark.count++;
  pilotNote7('等待进度同步 · 只读复核 '+mark.count+'/2');
  offerSave('pilot-review',true);
}
function handoffBudget216(p){
  // Reuse the regular two-minute handoff margin, plus the configured
  // switch cost. Never shorten the original protection window.
  return 120000+Math.min(3600,Math.max(0,Number(p.earn162?.switchSec)||0))*1000;
}
function hold216(p,why){
  interruptClock216(p,Date.now());
  p.on=false;p.interrupted=true;p.nextMap=0;p.plan=null;p.alert216=why;
  pilotNote7('已暂停 · '+why);
  pilotSave7();pilotSend7();
}
// Count only consecutive ready observations. After a freeze, prompt, offline
// interval or priority lock we need a new interval of evidence.
function review216(p,s,now){
  const why=teamBlock216(s,p);
  if(why){hold216(p,why);return true}
  const last=p.sample216;
  p.sample216=now;
  if(!last||now<last||now-last>45000||p.active>=last){
    p.since216=now;p.reads216=0;
    return false;
  }
  if(now-p.since216<300000)return false;
  if(p.reads216>=2){hold216(p,'两次复核仍无战斗进度，请检查游戏后继续');return true}
  p.reads216++;pilotLast7=now+30000;
  pilotNote7('5 分钟无进度 · 只读复核 '+p.reads216+'/2');
  offerSave('pilot-review',true);return true;
}
function teamReceipt216(p,s){
  const expected=p.pendingTeam216;
  return !expected||Array.isArray(expected)&&expected.length===6&&s.team?.length===6&&
    expected.every((uid,i)=>String(uid)===String(s.team[i]));
}
// Write the intended order before interacting with any native slot. A lost
// final reply (including a page reload) is never permission to drag again.
async function rotateTeam216(team,p,lead){
  if(p.pendingTeam216)return {ok:false,unknown216:true,msg:'上次换队仍待核对'};
  p.pendingTeam216=team.map(m=>String(m.u));
  if(pilotSave7()===false){
    delete p.pendingTeam216;return {ok:false,unknown216:true,msg:'无法保存换队记录，未操作'};
  }
  let result;
  try{result=await pilotTeam7(team,p,lead)}
  catch(_){result={ok:false,unknown216:true,msg:'未收到操作结果'}}
  if(p===pilot7&&!result.unknown216){delete p.pendingTeam216;pilotSave7()}
  return result;
}
async function pilotTick7(){
  const now=Date.now(),p=pilot7,s=saveSnapshot;
  if(!p?.on||now<pilotLast7&&(!p.saved216||now<p.end))return;
  const barred=conflict103()||window.__pcpFlow108?.blocked();
  if(!s?.seed||s.lockOnly||barred){
    if(p.saved216){
      if(now>=p.end)return pilotStop7('已到结束时间，保留现有预约');
      if(barred){interruptClock216(p,now);return}
      if(s?.seed&&p.owner!==PCP.ugOwner(s))return pilotStop7('训练家已切换，本轮结束');
      // A lock-only sample cannot authorize gameplay. Bound the wait for a
      // full snapshot too, even when no usable save has arrived at all.
      pilotLast7=now+4000;p.sample216=0;
      const why=wait96()||'等待游戏进度同步';
      measure216(p,now,null,why);
      waitForSync216(p,now,why);
    }
    return;
  }
  if(pilotBusy7&&p.end>now&&p.owner===PCP.ugOwner(s))return;
  if(p.saved216&&p.pendingTeam216&&p.end>now&&p.owner===PCP.ugOwner(s)){
    hold216(p,'换队回执未确认，请核对队伍，名单不符请结束本轮');return;
  }
  if(p.saved216&&p.raidPending216&&p.end>now&&p.owner===PCP.ugOwner(s)){
    hold216(p,'团战开战回执未确认，请核对进度，本时段不再自动提交');return;
  }
  pilotLast7=now+4000;
  if(p.owner!==PCP.ugOwner(s))return pilotStop7('训练家已切换，本轮结束');
  if(p.end<=now){
    pilotStop7('已到结束时间，保留现有预约');
    if(!paused&&!pureAFK&&!document.hidden&&(!p.saved216||now-p.end<30000&&wildFresh()&&tabOwner.tick()&&!wait96()&&!wildLock&&!hunt&&!stoneBusy106()))mapActions?.home?.('挂机计时结束');
    return;
  }
  if(stoneBusy106()){
    if(p.saved216){p.sample216=0;p.sync216=null;measure216(p,now,null,'手动重置')}
    if(p.note!=='手动重置中，管家等待')pilotNote7('手动重置中，管家等待');
    return;
  }
  if(p.cycle166?.owns){
    pilotLast7=now+1000;
    cycle166(p,s,now);return;
  }
  if(!pilotReady7()||!wildData){
    if(p.saved216){
      p.sample216=0;
      const reason=wait96()||'等待控制权';
      measure216(p,now,null,reason);waitForSync216(p,now,reason);
      if(!p.on)return;
    }
    if(fr&&!document.hidden&&now>=(p.report96||0)){p.report96=now+15000;pilotSend7()}
    return;
  }
  if(p.saved216)p.sync216=null;
  if(p.report96){p.report96=0;pilotSend7()}
  const stats=PCP.sessionStats(s);
  if(p.stats?.wild!==stats.wild||p.stats?.battles!==stats.battles)p.active=now;
  p.stats=stats;
  if(now-p.saved>60000){p.saved=now;pilotSave7();pilotSend7()}
  const auto=p.objective==='auto';
  if(p.saved216&&p.plan?.rolling216&&p.nextMap>now&&p.plan.rolling216!==PCP.nightKey216(s,now))p.nextMap=0;
  if(p.plan?.auto163&&p.nextMap>now&&(p.plan.leadUid!==s.team?.[0]||p.plan.day164!==PCP.ugDate(now)||p.plan.phase164!==PCP.wildPhaseAt(now)||
    s.under?.slots?.some(slot=>slot?.mons?.some(uid=>String(uid)===String(p.plan.leadUid)))))p.nextMap=0;
  if(auto?!gap83(p):hunt||wildLock&&wildLockRec?.status!=='free'){
    if(auto&&p.slots164&&!p.slots164.off&&p.plan&&p.nextMap>now&&gap83(p,true)){
      if(!AUTO.who||AUTO.until<=now)slots164(p,s,now);
      return;
    }
    if(p.saved216){p.sample216=0;measure216(p,now,null,'优先任务')}
    if(auto){p.nextMap=0;p.plan=null;}
    p.resume=true;pilotNote7('闪光接管，等待结算');return;
  }
  if(AUTO.who&&AUTO.until>now){
    if(p.saved216){p.sample216=0;measure216(p,now,null,'操作结算中')}
    return;
  }
  if(p.saved216){
    if(review216(p,s,now))return;
    measure216(p,now,s);
    if(p.end-now<=handoffBudget216(p)){
      pilotNote7('临近到点，保留当前地图和预约，停止新开操作');
      return;
    }
  }
  // The HUD edits this object in place. An old reply must not replace the
  // current goal, exhaust its retry budget or turn passenger rotation off.
  const revision=p.revision216,intent=p.tasks;
  const current=()=>p===pilot7&&p.on&&(!p.saved216||revision===p.revision216&&intent===p.tasks);
  const canStart=()=>current()&&pilotReady7()&&(!p.saved216||s===saveSnapshot&&Date.now()+handoffBudget216(p)<p.end);
  pilotBusy7=true;
  try{
    if(!globalThis.__pcpEconomy110?.()&&!wildLock&&await queuedRaid87(p,s,now)){
      if(current()&&auto&&p.plan){p.plan=null;p.nextMap=0;pilotSave7();pilotSend7()}
      return;
    }
    if(!canStart())return;
    if(p.cycle166&&p.nextMap>now&&cycle166(p,s,now))return;
    if(p.flash&&s.huntCapture!==false&&(!p.resume||auto)&&!wildLock&&s.wildPace&&now>pilotAuto7){
      pilotAuto7=now+180000;await pilotFlash7(p,s);
      if(wildLock||!canStart()||saveSnapshot!==s)return;
    }
    if(p.rotate&&now>(p.checkTeam||0)&&gap83(p)&&(['xp','resources','auto'].includes(p.objective)||p.objective==='sleep'&&p.earn162&&p.earn162.mode!=='history'||p.mega||p.home===s.story?.chapter)){
      p.checkTeam=now+60000;
      const select=()=>PCC.pilotPassengers162(s,p.lines,t=>PCC.teamLegal(t,PCC.BOSSRULE.plain),!!globalThis.PCGIANT_GLOBAL);
      let change=select();
      if(change?.needsData){
        const [species,bloc,evo]=await Promise.all(['species','bloc','evo'].map(loadDataOnce));
        if(!current()||!p.rotate)return;
        if(s!==saveSnapshot||!canStart()||!gap83(p)){p.checkTeam=0;return}
        PCC.setData({species,bloc,evo});
        change=select();
        if(change?.needsData)return;
      }
      if(change&&p.rotate&&canStart()&&s===saveSnapshot&&gap83(p)){
        const res=p.saved216?await rotateTeam216(change.team,p):await pilotTeam7(change.team,p);
        if(!current()||p.saved216&&!pilotLive7())return;
        if(p.saved216&&res.unknown216){hold216(p,'换乘客未确认，请核对队伍 · '+res.msg);return}
        p.fail8=res.ok?0:(p.fail8||0)+1;
        if(p.fail8>=3)p.rotate=false;
        if(!res.ok)p.checkTeam=now+p.fail8*90000;
        const why=change.changes.map(m=>m.priority==null?'':('潜力 '+m.base.toFixed(1)+' / 培养 '+m.training.toFixed(1))).filter(Boolean);
        pilotNote7(res.ok?'已更换 '+change.changes.length+' 位乘客'+(why.length?' · '+why.join('，'):''):res.msg+(p.rotate?'，稍后复核队伍':'，连续失败，已停换人'));
        return;
      }
    }
    if(auto){
      if(now>=(p.nextMap||0)){await dispatch83(p,now);return}
      if(p.slots164&&slots164(p,s,now))return;
      if(!p.saved216&&now-p.active>=300000){
        pilotNote7('5 分钟无战斗进度，等待游戏恢复');offerSave('pilot-review',true);pilotLast7=now+30000;
      }else if(p.plan&&!p.resume)pilotNote7(shiftRouteLabel216(p.plan));
      return;
    }
    let dest=p.back&&p.resume?(p.giantReturn83&&p.objective!=='story'?giantPlan83(s,p.end).ci:p.home):null;
    // Night and continuous sessions use the same route and numeric receipt
    // as the planner. The last session's target never overrides a live lock.
    const earning=p.earn162&&p.earn162.mode!=='history'&&['xp','resources','sleep'].includes(p.objective)&&!p.mega;
    let route=earning&&!wildLock&&(p.giantReturn83?giantPlan83(s,p.end):p.plan?.until>now&&p.nextMap>now&&!p.resume&&p.plan.ci<=s.story.unlocked&&(!p.plan.auto163||s.team?.[0]===p.plan.leadUid)?p.plan:PCFarm150.route162(p.earn162,s,now,p.start,p.end));
    if(route){
      if(!await lead163(p,route,s,now))return;
      if(p.resume||now>=(p.nextMap||0)||p.plan?.ci!==route.ci||p.plan?.reason!==route.reason){
        p.plan=route;dest=route.ci;
        p.nextMap=dest===s.story.chapter?Math.min(now+120000,route.until):0;
        if(dest===s.story.chapter){p.resume=false;pilotNote7(route.reason)}
      }else dest=null;
    }else if(['xp','story','resources'].includes(p.objective)&&!wildLock&&now>=(p.nextMap||0)){
      const best=p.giantReturn83&&p.objective!=='story'?giantPlan83(s,p.end).ci:owner8===p.owner?PCP.choice8(days8,s,p.objective==='resources'?'gold':'xp'):null;
      dest=best??(p.objective==='story'?p.farm:dest);
      if(dest==null||dest===s.story.chapter){p.nextMap=now+120000;p.resume=false}
    }
    if(p.mega&&!wildLock&&now>=(p.nextMap||0)){
      live7??=await loadDataOnce('live');
      if(!pilotReady7()||p!==pilot7)return;
      const routes=routes87(saveSnapshot,live7,window.__pcpWX,Date.now());
      dest=routes[0]?.ci??null;
      if(dest==null&&p.back&&s===saveSnapshot){
        route=giantPlan83(s,Math.min(now+90000,p.end));
        if(route){
          route.until=Math.min(route.until,p.end);
          if(!await lead163(p,route,s,now))return;
          dest=route.ci;pilotNote7(route.reason);
        }
      }
      if(dest==null)p.nextMap=now+90000;
    }
    if(dest===s.story?.chapter){p.resume=false;if(p.mega)p.nextMap=route?.until||now+90000}
    if(dest!=null&&dest!==s.story?.chapter&&now>=(p.nextMap||0)&&!wildLock&&pilotReady7()&&p===pilot7){
      p.nextMap=route?Math.min(now+120000,route.until):now+(p.mega?90000:600000);
      await travelToChapter(dest,()=>p===pilot7&&pilotReady7()&&!hunt&&!wildLock&&(!route||Date.now()<route.until&&(!route.auto163||saveSnapshot.team?.[0]===route.leadUid)),p.mega?'挂机补石':p.resume?'挂机恢复':'挂机练级');
      if(p!==pilot7)return;
      const arrived=parsedSave()?.adv?.chapter===dest;
      if(arrived||route)p.resume=false;
      pilotNote7(arrived?'已到 '+(wildData.ch.find(c=>c.i===dest)?.label||PCFarm150.chapter162(dest)?.label||'目标章'):'未确认切图，稍后检查');return;
    }
    if(now-p.active>=300000){
      pilotNote7('5 分钟无战斗进度，检查暂停、网络或奖励界面');
      offerSave('pilot-review',true);
      pilotLast7=now+30000;
    }else if(!route)pilotNote7(wildLock?'预约前继续刷图':'监测中 · 保留当前训练');
  }catch(_){
    if(current()){
      pilotNote7('同步或计算未完成，暂缓自动操作');pilotLast7=now+30000;
    }
  }
  finally{pilotBusy7=false}
}
function pilotCommand7(m,native216=null){
  if(m.action==='status')return pilotSend7();
  if(!saveSnapshot?.seed||m.owner!==PCP.ugOwner(saveSnapshot))return;
  if(m.action==='display'){smooth74.change(m.mode);return pilotSend7('display')}
  if(m.action==='stop'&&pending105?.owner===m.owner&&!pending105.resume){
    cancel105();if(!pilot7?.on)return pilotSend7('stop');
  }
  if(m.action==='stop'&&pilot7?.owner!==m.owner)return;
  if(m.action==='stop'){pilotStop7('手动结束，保留原有队列');return pilotSend7('stop')}
  if(m.action==='resume'&&pilot7?.interrupted&&pilot7.owner===m.owner&&pilot7.end>Date.now()&&!pilot7.on){
    if(paused||pureAFK||!wildFresh()||saveSnapshot.lockOnly||document.hidden||!tabOwner.tick()||navigator.onLine===false)return pilotSend7('resume','请先恢复前台同步');
    if(pilot7.saved216){
      if(pilotBusy7)return pilotSend7('resume','正在核对之前的操作');
      const reason=teamBlock216(saveSnapshot);
      if(reason)return pilotSend7('resume',reason);
      if(!teamReceipt216(pilot7,saveSnapshot))return pilotSend7('resume','名单与换队目标不符，不重复换队，请核对后结束本轮');
      delete pilot7.pendingTeam216;
      interruptClock216(pilot7,Date.now());pilot7.alert216='';pilot7.nextMap=0;
      pilot7.failMap83=0;pilot7.failedMap216=null;
      if(pilot7.raidPending216){
        const {k,until}=pilot7.raidPending216;
        pilot7.skipRaid216={k,until};delete pilot7.raidPending216;
      }
      delete pilot7.failedRaid216;delete pilot7.raidLive216;
    }
    pilot7.on=true;pilot7.interrupted=false;pilot7.active=Date.now();pilotNote7('继续上轮 · 保留结束时间和用果次数');return pilotSend7('resume');
  }
  if(pilotLive7()||m.action!=='start'||![8,24].includes(m.hours))return pilotSend7('start');
  if(pureAFK||paused||document.hidden||navigator.onLine===false)return pilotSend7('start','请保持游戏前台在线，退出省电值守和暂停模式。');
  if(!wildFresh()||saveSnapshot.lockOnly||!Number.isInteger(saveSnapshot.story?.chapter))return pilotSend7('start','正在同步进度，请稍后重新开启。');
  if(!tabOwner.tick())return pilotSend7('start','其他标签页正在控制游戏，请从该页开启。');
  const s=saveSnapshot,now=Date.now();
  const lines=Array.isArray(m.lines)&&m.lines.length===6&&m.lines.every(x=>Number.isInteger(x)&&x>0&&x<=100)?m.lines:null;
  if(m.lines!=null&&!lines)return pilotSend7('start','喂糖等级尚未同步，请稍后重试。');
  if(!pending105?.resume&&pending105)cancel105();
  pilot7={v:1,on:true,objective:Object.hasOwn(PCP.presets8,m.objective)?m.objective:'custom',farm:Number.isInteger(m.farm)?m.farm:null,owner:m.owner,start:now,end:now+m.hours*3600000,home:s.story.chapter,
    earn162:m.earn162?PCFarm150.config162(m.earn162,m.earn162.mode):null,
    back:!!m.back,rotate:!!m.rotate,lines,flash:!!m.flash,mega:!!m.mega,planned:0,
    cap:Number.isSafeInteger(m.cap)?Math.min(99,Math.max(0,m.cap)):0,used:0,active:now,saved:now,initial:PCP.sessionStats(s)};
  if(pilot7.lines&&pilot7.earn162&&pilot7.earn162.mode!=='history'&&PCFarm150.plan162(pilot7.earn162,s.story.unlocked,now))
    pilot7.lines=[pilot7.lines[0],...PCFarm150.target(pilot7.earn162.level).lines];
  if(m.reinvest166===true&&(!saveObject?.bag166||!Number.isSafeInteger(s.money))){
    pilot7=null;return pilotSend7('start','背包或余额还未同步，请稍后启动。');
  }
  if(m.reinvest166===true&&pilot7.objective==='xp'&&pilot7.earn162?.mode==='rare'&&saveObject?.bag166&&Number.isSafeInteger(s.money)){
    let pct=100;
    try{const v=Number(localStorage.getItem('pcp-casino-budget100-'+m.owner));if([10,25,50,100].includes(v))pct=v}catch(_){}
    const bag=saveObject.bag166;
    pilot7.cycle166={cash:s.money,coins:bag.coin||0,stock:{...bag},spent:0,sold:0,balls:0,pct,phase:'sell',next:now+1800000,round:0};
  }
  if(pilot7.objective==='auto'&&m.slotIdle164===true){
    let pct=100;
    try{const n=Number(localStorage.getItem('pcp-casino-budget100-'+m.owner));if([10,25,50,100].includes(n))pct=n}catch(_){}
    pilot7.slots164={pct,spent:0,won:0,turns:0,next:now+15000,status:'等待空档'};
  }
  if(pilot7.objective==='auto')Object.assign(pilot7,PCP.schedule83(m.tasks,m.minutes),{mega:false,back:true});
  if(native216){
    pilot7.start=native216.clicked;pilot7.end=pilot7.start+8*3600000;
    pilot7.saved216=pilot7.tasks.slice();pilot7.goal216=native216.chosen;
    if(pilot7.goal216)pilot7.tasks=[pilot7.goal216];
    measure216(pilot7,now,null,'');
  }
  pilotLast7=pilotAuto7=pilotUntil7=0;pilotNote7('管家已开启，等待下一次检查');
}

let travelling=false;
// Manual chapter raid. Bind one click to a specific boss, account and hour.
// Never feed this request through the ordinary chapter-switch path.
async function manualRaid90(k,slot,owner,feedback){
  const panel=fr;
  const report=(msg,progress=false)=>{if(feedback)return feedback(msg);if(panel&&panel===fr)panel.contentWindow?.postMessage({pcp:'chapter-result',tk:PCP_TK,msg,progress},'*')};
  if(travelling)return report('正在切换，请勿重复点击',true);
  if((!panel&&!feedback)||!owner||PCP.ugOwner(saveSnapshot)!==owner)return report('存档已变化，请刷新规划');
  let lease20;
  if(!(lease20=autoTake('manualRaid90',65000)))return report('其他标签页或自动操作进行中，请稍后再试');
  travelling=true;
  try{
    const [live,mega]=await Promise.all([loadDataOnce('live'),loadDataOnce('mega')]);
    const raid=live.raids.find(x=>x.key===k);
    const target=raid&&chapterRaid90(raid,live,mega);
    if(!target)return report('未确认这场团战对应的地图');
    const {ci,reg,zone,name}=target;
    const active=()=>{const a=parsedSave()?.adv;return a?.zone?.mch===k||a?.battle?.megaRaid===k};
    let team,reason='';
    function check(picker){
      if(fr!==panel||dead()||paused||pureAFK||document.hidden||navigator.onLine===false)return '请保持游戏前台在线';
      if(!control20.valid(lease20))return '当前操作已失效';
      if(!saveSnapshot||PCP.ugOwner(saveSnapshot)!==owner)return '存档已切换';
      const now=Date.now();
      if(now<slot||now>=slot+3600000||PCP.nextMegaHour(k,now)!==slot)return '该场团战未开放或已结束，请刷新日程';
      if(hunt||wildNav||wildLock&&wildLockRec?.status!=='free')return '闪光接管中，已保留当前路线';
      if(document.querySelector('#modal-root.open')||document.querySelector('#evt-pick.open')!==(picker?.nodeType?picker:null))return '请先处理游戏弹窗';
      let a=parsedSave()?.adv;
      if(picker==='final'||!team){
        const raw=rawSave();
        if(raw){
          const fresh=JSON.parse(raw);
          if(fresh.trainer&&PCP.ugOwner({seed:{since:fresh.trainer.since??'',id:fresh.trainer.id??''}})!==owner)return '存档已切换';
          a=fresh.adv;
        }
      }
      if(!a||!Number.isInteger(a.unlocked)||ci>a.unlocked)return '章节尚未解锁或存档未同步';
      if(PCP.stoneCheck(null,'',saveSnapshot).block)return '先通关卡洛斯联盟';
      if(PCP.wildShinyEnemy(a))return '正在遭遇异色，已取消切换';
      if(a.zone||a.event||a.tower||a.league||a.pending||a.paused)return '请等待当前活动或结算结束';
      if(team&&!team.every(u=>saveSnapshot.mons.some(m=>String(m.u)===u&&(!m.w||m.w==='box'))))return '推荐队员已被占用，请重新配队';
      return '';
    }
    const allowed=picker=>!(reason=check(picker));
    if(active())return report('已在这场团战中');
    if(!allowed())return report(reason);
    report(name+' · 正在计算最佳可用队伍…',true);
    team=await recommend88(raid.mega,{owner});
    if(!allowed())return report(reason);
    report(name+' · 正在换队并核对六个位置…',true);
    // Preserve the live task before the game changes chapter or opens a zone.
    window.__pcpPauseStone176?.(owner);
    const result=await wlClickMapChapter(ci,reg,'mega87',allowed,false,zone,team);
    if(!result.ok)return report(reason||result.msg||'状态变化，已取消开战');
    offerSave('manual-raid-check',false);
    if(!await wlWaitDom(active,4800,120))return report('已点击挑战，未确认进入目标团战，请查看游戏');
    if(panel!==fr)return;
    home105('团战结束');
    document.querySelector('#tabs [data-screen="adventure"]:not(.locked)')?.click();
    offerSave('manual-raid',true);if(fr)collapse();feedback?.('已进入团战');
  }catch(e){report('团战未确认 · '+String(e.message||e).slice(0,64))}
  finally{travelling=false;autoFree('manualRaid90',lease20)}
}

async function travelToChapter(ci,allowed=null,why108='手动前往',feedback178=null,approval216=null){
  const travelId=routeId106;
  const ch=wildData?.ch.find(c=>c.i===ci)||PCFarm150.chapter162(ci);
  const report=msg=>{feedback178?.(msg);fr?.contentWindow?.postMessage({pcp:'chapter-result',tk:PCP_TK,msg},'*')};
  let lastRaw178,adv178,trainer179,team216;
  function currentAdv178(){
    const raw=rawSave();
    if(raw!==lastRaw178){
      lastRaw178=raw;adv178=null;trainer179=null;team216=null;
      try{const live=JSON.parse(raw);adv178=live?.adv;trainer179=live?.trainer;team216=live?.team}catch(_){}
    }
    return adv178;
  }
  function check(){
    if(dead()||paused||document.hidden||travelId!==routeId106||(!fr&&!allowed)||allowed&&!allowed())return '请先恢复游戏和插件';
    if(document.querySelector('#modal-root.open,#evt-pick.open'))return '请先处理游戏弹窗';
    if(!routeFree106())return '正在狙击或接管，暂不切图';
    const a=currentAdv178();
    if(approval216&&(!trainer179||!approval216(trainer179,team216)))return '训练家、队伍或轮班状态有变化';
    if(!ch||!Number.isInteger(a?.unlocked)||ci>a.unlocked)return '章节未解锁或进度尚未同步';
    if(PCP.wildShinyEnemy(a))return '正在遭遇异色，已取消切图';
    if(a.event||a.zone||a.tower||a.league||a.pending||a.paused)return '请等当前活动或奖励结算后再前往';
    if(a.chapter===ci)return '已经在目标章节，未重置进度';
    return '';
  }
  if(travelling)return;
  const reason=check();if(reason)return report(reason);
  let lease20;
  if(!(lease20=autoTake('travel',15000)))return report('其他标签页或自动操作正在运行，稍后再试');
  travelling=true;
  try{
    AUTO.reason108=why108;
    const from108=wildData.ch.find(x=>x.i===saveSnapshot?.story?.chapter)?.reg,start108=performance.now(),owner108=PCP.ugOwner(saveSnapshot);
    const permitted=()=>!check()&&(!approval216||control20.valid(lease20));
    const result=await wlClickMapChapter(ci,ch.reg,'switch',permitted,false,null,null,feedback178?currentAdv178()?.chapter:null);
    if(approval216&&(!control20.valid(lease20)||travelId!==routeId106))return false;
    if(!result.ok)return report(check()||result.msg||'状态已变化，已取消切图');
    const done=await wlWaitDom(()=>travelId!==routeId106||currentAdv178()?.chapter===ci,8000,150);
    if(!done)return report('已点击前往，尚未确认章节变化');
    if(dead()||paused||document.hidden||travelId!==routeId106||globalThis.__pcpCasinoHold164?.()||!control20.valid(lease20))return false;
    if(approval216){
      const a=currentAdv178();
      if(a?.chapter!==ci||!allowed()||!approval216(trainer179,team216)||PCP.wildShinyEnemy(a)||
         a.event||a.zone||a.tower||a.league||a.pending||a.paused)return false;
    }
    if(feedback178&&trainer179)window.__pcpFlow108?.arrive179?.(ci,trainer179);
    if(!document.querySelector('#screen-adventure.active'))(document.querySelector('#tabs [data-screen="adventure"]:not(.locked)')||document.querySelector('[data-screen="adventure"]:not(.locked)'))?.click();
    if(owner108&&owner108===PCP.ugOwner(saveSnapshot))stoneMeter108.moved(from108,ch.reg,performance.now()-start108,Date.now());
    offerSave('chapter-go',true);if(fr)collapse();return true;
  }catch(_){report('切图未完成，请检查游戏页面')}
  finally{travelling=false;AUTO.reason108='';autoFree('travel',lease20)}
}
const PANEL_IDS=new Set();function panelCmd(kind,id){if(id){if(PANEL_IDS.has(id))return;PANEL_IDS.add(id);if(PANEL_IDS.size>50)PANEL_IDS.delete(PANEL_IDS.values().next().value)}window.__pcpTlAt=Date.now();if(kind==='close')close();else{collapse();try{window.__pcpSetMini&&window.__pcpSetMini(false)}catch(_){}}}
/* 双保险：面板里的「— 缩小」「关闭」同时经扩展消息通道（后台转发 / 直接发到本标签页）送到这里，postMessage 被拦也照样生效 */
try{B.runtime.onMessage.addListener(m=>{if(dead()||!m||typeof m!=='object')return;if(m.pcp==='panel-collapse')panelCmd('collapse',m.id);else if(m.pcp==='panel-close')panelCmd('close',m.id)})}catch(_){}
// Native Pokémon card and move drawer. Only the game's own click handler changes bans.
let moveTip93=null,focus93='',watch93=null,tipOwner94='',frame95=0;
const states95=new WeakMap(),live95=new Map();
function schedule95(){
  if(!frame95&&!dead()&&!document.hidden&&!paused&&!pureAFK)
    frame95=requestAnimationFrame(()=>{frame95=0;if(!dead())paint93()});
}
function clear95(){
  document.querySelectorAll('[data-move93]').forEach(n=>n.remove());
  document.querySelectorAll('[data-state95]').forEach(n=>n.removeAttribute('data-state95'));
}
function restore95(){
  const owner=PCP.ugOwner(saveSnapshot);
  if(!owner)return;
  if(owner!==tipOwner94){
    tipOwner94=owner;focus93='';live95.clear();
    let tip=null;
    // A previously compared opponent must never override the universal plan.
    moves93(tip||{book94:true,scope:owner,owner:saveSnapshot.seed.id,rows:[]},true);
  }
}
onWin('pcp-save-ready',restore95);
function style95(){
  if(document.getElementById('pcp-colors95'))return;
  const css=document.createElement('style');css.id='pcp-colors95';
  css.textContent=`
    .gt-modal .gt-sq,.gt-modal .gt-sq.cur,.gt-modal .gt-sq:active,.gt-modal .gt-sq.cur .gt-ic,
    .gt-modal .gt-mys-row,.gt-modal .gt-give,.mon-card .dc-candy{transform:none!important;transition:none!important}
    .gt-modal .gt-sq,.gt-modal .gt-mys-row,.gt-modal .gt-give,.mon-card .dc-candy{touch-action:manipulation}
    .gt-modal .modal-body,.mon-modal .modal-body{overflow-anchor:none;scrollbar-gutter:stable}
    .gt-modal .gt-eff{height:2.7em;line-height:1.25;overflow:auto;align-content:center}
    .gt-modal .gt-mysbox:not(:empty){min-height:42px}
    .gt-modal .gt-stage>.gt-id{flex:none}
    .gt-modal .gt-stage>.gt-pent{min-height:118px}
    .gt-modal .gt-stage>.gt-id .gt-chip{animation:none}
    .mon-card button[data-move93]{height:48px;overflow:auto}
    [data-move93]{box-sizing:border-box!important;font:600 13px/1.38 system-ui,sans-serif!important;letter-spacing:normal!important}
    [data-state95="off"]{--mark95:#ff8291}
    [data-state95="on"],[data-state95="check"]{--mark95:#ffdc73}
    [data-state95="ok"]{--mark95:#67ecc0}
    [data-state95="idle"]{--mark95:#a6ceed}
    button[data-move93]{display:flex!important;align-items:center;justify-content:space-between;gap:5px;min-height:38px;min-width:0;flex:none;
      color:var(--mark95)!important;background:#15283d!important;border:1px solid var(--mark95)!important;
      padding:6px 9px!important;border-radius:9px!important;text-align:left;white-space:normal!important;box-shadow:none!important;cursor:pointer}
    .mon-card button[data-move93]{width:100%;margin:0}
    .mvd.own button[data-move93]{margin:0 var(--s4,10px) 9px}
    button[data-move93] small{flex:none;color:inherit;font-size:12px}
    .mvd.own .mvd-row.done .mvd-mv[data-state95]{opacity:1!important;border-color:var(--mark95)!important}
    .mvd.own .mvd-row.done .mvd-mv[data-state95] .n{color:var(--text,#fff);overflow-wrap:anywhere}
    .mvd-mv[data-state95] .pw{font-size:11px!important;flex:none}
    .mvd-mv [data-move93]{display:grid;place-items:center;flex:0 0 26px;width:26px;height:26px;border-radius:50%;
      color:var(--mark95);border:2px solid currentColor;background:#122236;pointer-events:none;font-weight:800!important}
  `;
  document.head.append(css);
}
function jump95(own,target){
  const list=own?.querySelector('.mvd-road');
  if(!list||!target?.isConnected)return;
  const a=list.getBoundingClientRect(),b=target.getBoundingClientRect();
  list.scrollTop+=b.top-a.top-(a.height-b.height)/2;
}
function banner95(host,anchor,kind,text,action,run){
  if(!anchor)return;
  let btn=host.querySelector('button[data-move93]');
  if(!btn){
    btn=document.createElement('button');btn.type='button';btn.dataset.move93='summary';
    btn.append(document.createElement('span'),document.createElement('small'));
    anchor.after(btn);
  }
  btn.dataset.state95=kind;
  if(btn.firstChild.textContent!==text)btn.firstChild.textContent=text;
  if(btn.lastChild.textContent!==action)btn.lastChild.textContent=action;
  btn.onclick=e=>{e.preventDefault();e.stopPropagation();run?.()};
}
function paint93(){
  const tip=moveTip93,mons=saveSnapshot?.mons;
  if(!tip||!mons||tip.owner!==saveSnapshot.seed?.id||paused||pureAFK)return;
  if(Date.now()>tip.until){tipOwner94='';restore95();return}
  const card=document.querySelector('.mon-card .dc-move')?.closest('.mon-card');
  const own=document.querySelector('.mvd.own:not(.boss)');
  if(!card&&!own){live95.clear();return}
  style95();
  const title=card?.querySelector('.dc-head h2')?.textContent?.trim()||'';
  const heading=own?.querySelector('.mvd-head h3')?.textContent?.trim()||'';
  const normalize=x=>String(x||'').replace(/[✨✦★✧+\s]/gu,'');
  const artId=Number(card?.querySelector('.dc-hero .w img.art')?.getAttribute('src')?.match(/\/(\d+)\.(?:gif|png|webp)(?:[?#]|$)/)?.[1]);
  const known=PCP.skills98?.rows;
  const byName=name=>name&&(!title||normalize(title)===normalize(name))&&(!heading||normalize(heading).includes(normalize(name)))&&(title||heading);
  let matches=mons.filter(m=>artId&&known?.[artId]?+m.i===artId:byName(known?.[m.i]?.[0]||tip.rows.find(x=>x.uid===String(m.u)&&+x.id===+m.i)?.name));
  let mon=matches.find(m=>String(m.u)===focus93);
  if(!mon&&matches.length>1&&card){
    const same=matches.filter(m=>!!m.s===!!card.querySelector('.shiny-mk'));
    if(same.length)matches=same;
  }
  if(!mon&&matches.length===1)mon=matches[0];
  const saved=mon&&tip.rows.find(x=>x.uid===String(mon.u)&&+x.id===+mon.i);
  let row=mon&&(PCP.plan98?.(mon)||saved);
  // If identical copies cannot be distinguished, the drawer itself is authoritative.
  if(!row&&own&&matches.length&&matches.every(m=>m.i===matches[0].i)&&known?.[matches[0].i]){
    const shared={i:matches[0].i,l:100,u:'shared-'+matches[0].i};
    row=PCP.plan98(shared);row.boss='同种通用';
  }
  const boss=row?.boss||tip.boss||'技能方案',pending=[],marked=new Set();
  let off=0,on=0,unknown=0;
  const lines=new Map([...own?.querySelectorAll('.mvd-row.done[data-k]')||[]].map(el=>[el.dataset.k,el]));
  if(own&&row?.general98&&lines.size){
    const byKey=new Map(row.moves.map(x=>[x.key,x])),ban=new Set(row.target),names=new Map(row.moves.map(x=>[x.key,x.name]));
    const table=PCP.skills98,entry=table.rows[row.id];
    if(table.enabled.includes(+row.id))for(const i of entry[2])ban.add(table.dict[i][0]);
    for(let j=1;j<entry[1].length;j+=2){
      const [key,name]=table.dict[entry[1][j]];names.set(key,name);
    }
    const covered=[...lines.keys()].filter(k=>names.has(k));
    unknown+=lines.size-covered.length;
    row.moves=covered.map(key=>byKey.get(key)||({key,name:names.get(key)||key,enable:!ban.has(key)}));
    row.target=row.moves.filter(x=>!x.enable).map(x=>x.key);
  }
  for(const mv of row?.moves||[]){
    const line=lines.get(mv.key),cell=line?.querySelector('.mvd-mv');
    const k=row.uid+'|'+mv.key;
    if(own&&!cell){unknown++;continue}
    const banned=cell?line.classList.contains('ban'):live95.get(k)??!!mon.b?.includes(mv.key);
    if(cell)live95.set(k,banned);
    const kind=mv.optional?'idle':banned!==mv.enable?'ok':mv.enable?'on':'off';
    if(kind==='off')off++;
    if(kind==='on')on++;
    if(!cell)continue;
    marked.add(cell);
    if(kind==='off'||kind==='on')pending.push(line);
    cell.dataset.state95=kind;
    let ring=cell.querySelector('[data-move93]');
    if(!ring){ring=document.createElement('span');ring.dataset.move93='ring';cell.append(ring)}
    const label=mv.optional?(mv.optional==='备用'?'备':'随'):kind==='off'?'关':kind==='on'?'开':'✓';
    if(ring.textContent!==label)ring.textContent=label;
    ring.title=mv.optional==='备用'?'少数对手有用，建议保留':mv.optional?'样本未选用，开关均可':'';
    ring.setAttribute('aria-label',ring.title||(kind==='off'?'建议禁用':kind==='on'?'建议恢复':banned?'已禁用，符合方案':'已开启，符合方案'));
  }
  if(row?.target&&own&&!row.general98){
    const extras=[...own.querySelectorAll('.mvd-row.done[data-k]')].some(el=>
      !row.moves.some(m=>m.key===el.dataset.k)&&row.target.includes(el.dataset.k)!==el.classList.contains('ban'));
    if(extras)unknown++;
  }
  for(const el of own?.querySelectorAll('.mvd-mv[data-state95]')||[]){
    if(!marked.has(el)){el.removeAttribute('data-state95');el.querySelector('[data-move93]')?.remove()}
  }
  const kind=!row?'idle':off?'off':on?'on':unknown?'check':'ok';
  const count=[off?'待关 '+off:'',on?'待开 '+on:'',unknown?'未核对 '+unknown:''].filter(Boolean).join(' · ');
  const rare=row?.moves.filter(x=>x.optional==='备用').length,spare=row?.moves.filter(x=>x.optional==='可关').length;
  const hint=[rare?'备用 '+rare:'',spare?'随意 '+spare:''].filter(Boolean).join(' · ');
  const msg=!row?(matches.length?'同名宝可梦 · 点招式核对':'暂未识别宝可梦'):count||(!row.moves.length?'没有建议改动':hint?'✓ 已配好 · '+hint:'✓ 已按方案设置');
  const plan=()=>{window.__pcpOpenJump='raids:skills';window.__pcpOpen?.(true)};
  const member=mon;
  let cardMsg=msg+(row?' · '+boss:'');
  if(card&&member){
    if(!careData){
      if(!card.dataset.care95){card.dataset.care95='1';loadCare().then(schedule95).catch(()=>{})}
    }else{
      const v=PCP.careStatus95(member,saveSnapshot,careData,row);
      const candy=v.full?'彩虹 ✓ 主攻满':v.flavor?'彩虹 ✓':v.minus?'待补主攻':'彩虹未达标';
      cardMsg=candy+' · '+(kind==='ok'?(row.moves.length?'技能 ✓':'技能无需调整'):msg)+(row?' · '+boss:'');
    }
  }
  if(card)banner95(card,card.querySelector('.dc-head'),kind,cardMsg,'查看招式 ›',()=>card.querySelector('.dc-move')?.click());
  if(own){
    const first=pending[0],previous=states95.get(own);
    const status={uid:row?.uid,first:first?.dataset.k,remaining:pending.length};
    states95.set(own,status);
    banner95(own,own.querySelector('.mvd-tip,.mvd-sum')||own.querySelector('.mvd-head'),kind,
      msg+(row?' · '+boss:''),first?'定位 ›':'技能方案 ›',first?()=>jump95(own,first):plan);
    if(first&&(!previous||previous.uid!==status.uid||previous.remaining>status.remaining&&previous.first!==status.first))
      jump95(own,first);
  }
}
function moves93(tip,restoring=false){
  if(!tip||!Array.isArray(tip.rows)||tip.owner!==saveSnapshot?.seed?.id)return;
  if(tip.book94&&tip.scope!==PCP.ugOwner(saveSnapshot))return;
  if(tip.book94&&!restoring)try{localStorage.setItem('pcp-hints94-'+tip.scope,JSON.stringify(tip))}catch(_){}
  moveTip93={...tip,until:tip.book94?Infinity:Date.now()+1800000};
  live95.clear();clear95();
  if(!watch93){
    watch93=new MutationObserver(records=>{
      if(dead()){watch93.disconnect();return}
      if(frame95||document.hidden||paused||pureAFK)return;
      for(const r of records){
        if(r.target.closest?.('.mvd-root,.mon-card')||[...r.addedNodes].some(n=>n.nodeType===1&&(n.matches('.mon-card,.mvd-root,.mon-modal')||r.target.id==='modal-root'&&n.querySelector('.mon-card,.mvd-root')))){schedule95();break}
      }
    });
    watch93.observe(document.body,{childList:true,subtree:true});
  }
  schedule95();
}
onWin('click',e=>{
  const u=e.target.closest?.('[data-uid]')?.dataset.uid;
  if(u){focus93=u;live95.clear();schedule95()}
  else if(!e.target.closest?.('.mvd-root,.mon-card'))focus93='';
  if(e.target.closest?.('.mvd-mv,.dc-move,.mvd-root .dc-x'))schedule95();
},true);
onWin('mon-moves',e=>{if(e.detail!=null)focus93=String(e.detail);schedule95()});
document.addEventListener('visibilitychange',schedule95);
restore95();
onWin('message',e=>{if(!pcpFromPanel(e)||!e.data||typeof e.data!=='object')return;
  if(e.data.pcp==='tower-live184'&&e.data.tk===PCP_TK&&fr&&e.source===fr.contentWindow){
    let live=null,snap=null,error='save';
    try{
      if(paused||document.hidden)error='paused';
      else if(conflict103())error='conflict';
      else if(!e.data.owner||e.data.owner!==PCP.ugOwner(saveSnapshot))error='owner';
      else {
        const raw=rawSave(),state=raw&&PCP.unpack(JSON.parse(raw));
        if(state){
          const point=PCT.checkpoint184(state);
          if(!point)error=state.tower?.run?'checkpoint':'no-run';
          else {
            const full=PCP.slim(state);
            if(PCP.ugOwner(full)!==e.data.owner)error='owner';
            else {
              live=point;
              const {mons,seed,autoSwitch,tower,towerInput,dexShiny,lastTick}=full;
              snap={mons,seed,autoSwitch,tower,towerInput,dexShiny,lastTick};
              error=null;
            }
          }
        }
      }
    }catch(_){error='save'}
    fr.contentWindow.postMessage({pcp:'tower-point184',tk:PCP_TK,id:e.data.id,live,snap,error},'*');
    return;
  }
  if(e.data.pcp==='moves93'&&e.data.tk===PCP_TK&&fr&&e.source===fr.contentWindow)moves93(e.data.tip);
  if(e.data.pcp==='pilot7'&&e.data.tk===PCP_TK&&fr&&e.source===fr.contentWindow)pilotCommand7(e.data);
  if(e.data.pcp==='raid-go90'&&e.data.tk===PCP_TK&&fr&&e.source===fr.contentWindow&&typeof e.data.key==='string'&&Number.isSafeInteger(e.data.slot))manualRaid90(e.data.key,e.data.slot,e.data.owner);
  if(e.data.pcp==='chapter-go'&&e.data.tk===PCP_TK&&fr&&e.source===fr.contentWindow&&Number.isInteger(e.data.ci)){window.__pcpStopReset?.();travelToChapter(e.data.ci)}
  if(e.data.pcp==='refresh')read('点了刷新');
  if(e.data.pcp==='wild-lock'){if(wildLockQueue.edit31){syncWildLockToPanel();return}const l=e.data.lock;wildLast=0;if(l&&Number.isInteger(+l.ci)&&Number.isInteger(+l.at)&&typeof l.nm==='string'){const r=PCP.wildLockQueueAdd(wildLockQueue,l,wildData,saveSnapshot);if(r.added)persistWildLockQueue(r.queue,{clearNotice:true});else syncWildLockToPanel(r.reason)}else{window.__pcpWildLockCancel()}wildLockTick()}
  if(e.data.pcp==='wild-lock-queue'){const rawQ=e.data.queue;const cand=PCP.wildLockQueueNormalize(rawQ,wildData,saveSnapshot);const newer=PCP.wildQueueOrder31(cand,wildLockQueue)>0;if(newer){wildLast=0;persistWildLockQueue(cand,{clearNotice:!!e.data.clearNotice,msg:e.data.msg,keepTimestamp:true});huntTick();if(wildLock)wildLockTick()}}
  if(e.data.pcp==='wild-lock-notice-dismiss'){dismissWildLockNotice()}
  if(e.data.pcp==='wild-lock-req'){syncWildLockToPanel();huntSync()}
  if(e.data.pcp==='hunt'&&fr&&e.source===fr.contentWindow&&e.data.tk===PCP_TK){
    if(e.data.id===0)huntStop('已停止狙击');else queueHunt(e.data.id);
    huntSync();
  }
  if(e.data.pcp==='close'){panelCmd('close',e.data.id)}/* 0.4.17：关面板不再顺手取消野生异色锁定 */
  if(e.data.pcp==='collapse'){panelCmd('collapse',e.data.id)}
  if(e.data.pcp==='open-casino2111'&&fr&&e.source===fr.contentWindow&&e.data.tk===PCP_TK){
    if(paused||document.hidden||conflict103()||wildLock||document.querySelector('#modal-root .modal,#evt-pick.open'))return;
    const button=document.querySelector('#tabs [data-screen="casino"]:not(.locked):not(:disabled):not([aria-disabled=true])');
    if(button&&!document.querySelector('#screen-casino.active'))button.click();
    if(document.querySelector('#screen-casino.active'))panelCmd('collapse');
    return;
  }
  // Navigate to the existing controls. Never start a reset from a navigation request.
  if(e.data.pcp==='show-autoreset'&&fr&&e.source===fr.contentWindow&&e.data.tk===PCP_TK){
    panelCmd('collapse');
    window.requestAnimationFrame(()=>{
      const bar=document.querySelector('[data-pcp=minbar]');
      const control=bar?.querySelector('[data-pcp=autorst] :is(select,.pcp-stop)');
      if(control){
        bar.scrollTop=bar.scrollHeight;
        control.focus({preventScroll:true});
      }
    });
  }
  if(e.data.pcp==='pref'&&e.data.pref&&typeof e.data.pref==='object'){const p=e.data.pref;if(typeof p.docked==='boolean')PREF.docked=p.docked;
    if(['auto','small','large','manual'].includes(p.fit))PREF.fit=p.fit;
    if(Number.isFinite(+p.scale))PREF.scale=String(Math.min(140,Math.max(80,+p.scale)));
    if(p.mode)PREF.mode=p.mode;
    if(p.widthPct!=null)PREF.widthPct=+p.widthPct;
    else if(['40','50','60','100'].includes(String(p.width))){PREF.widthPct=+p.width;if(+p.width>=100)PREF.mode='below'}
    stSet({pcpPref:{...PREF}});layout()}
});

let XPT=null;loadDataOnce('xp').then(j=>{XPT=j;window.__pcpXPT=j}).catch(()=>{});
let MEGA=null;Promise.all([loadDataOnce('mega'),loadDataOnce('species').catch(()=>null)]).then(([j,sj])=>{MEGA={mega:j,species:sj?{sp:Object.fromEntries(Object.entries(sj.sp||{}).map(([k,v])=>[k,{n:v&&v.n}]))}:null};window.__pcpMEGA=MEGA}).catch(()=>{});
function dexMegaRows(id,save,mega,live,routes,now){
  const state=save.mega||{},trainer=save.trainer;
  const roll=trainer?.since!=null&&trainer.id!=null?PCP.mkRoll(live.key,trainer.since,trainer.id):null;
  const weather={rain:'下雨',storm:'雷暴',gale:'狂风',fog:'起雾',sun:'大晴天',snow:'下雪',blizzard:'暴风雪',day:'白天 08:00–20:00',night:'夜晚 20:00–08:00'};
  const road=name=>/^Routes? [\d-]+$/.test(name)?name.split(' ')[1]+'号道路':name==='Route Victoire'?'冠军之路':'';
  const format=time=>new Date(time+28800000).toISOString().slice(5,16).replace('T',' ');
  const rows=[];
  for(const stone of mega.stones){
    const key=stone.k;
    if(stone.mega!==id&&stone.base!==id)continue;
    const missing=['普通','异色'].filter((label,index)=>!PCP.ownCnt(state,key,!!index));
    if(!missing.length)continue;
    const drop=live.drops.find(rule=>[].concat(rule.gem).includes(key));
    const spot=live.spots.find(rule=>rule.gem===key);
    const raid=live.raids.find(rule=>rule.key===key);
    const sources=routes.r[key]||[],lines=[];
    const row={key,name:stone.zh,missing:missing.join('、'),lines,progress:'',members:[]};
    rows.push(row);
    if(stone.cat.includes('story')&&missing.includes('普通'))lines.push('剧情 · '+stone.src[0]);
    if(!drop&&!spot&&!raid){
      if(key==='alakazite'){
        lines.push(PCP.casinoStone);
        if(save.casinoCount!=null)row.progress=`合资格投币 ${save.casinoCount}/3,300`;
      }
      else if(key==='audinite')for(const color of missing)lines.push(`通关卡洛斯后 · ${color}差不多娃娃留在培育屋，累计孵蛋 ${state.au?.[color==='异色'?1:0]||0}/25`);
      else for(const color of missing)for(const text of (color==='普通'?stone.src:stone.srcS)){
        const source=text.replace(/^联盟后/,'通关卡洛斯后').replace('R5','5 阶');
        if(key==='metagrossite'&&save.towerRecord!=null)row.progress=`对战塔最高 ${save.towerRecord} 层`;
        if(!lines.includes(source))lines.push(source);
      }
      continue;
    }
    if(raid?.shiny&&!missing.includes('异色'))continue;
    const tag=drop?.tag||key,unit=raid?'胜':spot?'次判定':'次有效击败';
    const count=Math.max(0,Math.floor(+state[raid?'r':spot?'q':'n']?.[tag]||0));
    const rule=raid||spot||drop,rate=raid?(raid.gem??live.raidGem):spot?live.spotRate:drop.rate;
    const condition=weather[rule.when];
    const places=sources.map(source=>{
      const nodes=raid?[source.node||road(raid.at[0])]:(source.nodes||[]).map(node=>node.zh||road(node.nm)||`第${node.pos}格`);
      const time=source.time==='晚上'?'夜晚':source.time;
      return [source.ch,nodes.filter(Boolean).join('、'),time&&!condition?.startsWith(time)?time:''].filter(Boolean).join(' ');
    });
    row.members=drop?.fam||spot?.team||[raid.mega];
    const names=row.members.map(member=>live.fz[member]).filter(Boolean);
    const action=raid?`超级团体战 · ${raid.shiny||PCP.ownCnt(state,key,false)?'固定异色':`首领异色率 ${live.raidShiny*100}%`}，胜利后按首领颜色掉落`:spot?`${names.join('和')}${names.length>1?'必须同时上场':'必须在出战队'}，看见金色问号就走到那里捡。没出现可以去别的图练级，每隔至少 ${live.spotGap} 场，重新生成路线时出现石头的概率为`:`击败野生 ${names.join('／')}${drop.tag?'（Ｘ／Ｙ共享判定）':''}`;
    const dry=state.dry?.[key],hasOrd=PCP.ownCnt(state,key,false)>0;
    const chance=sh=>PCP.raidChance(rate,sh?(dry?.s??Math.floor(count*live.raidShiny)):(dry?.n??count),sh,raid?.gem!=null);
    const pct=v=>+(v*100).toFixed(3)+'%';
    const wildDry=drop?PCP.wildGemDry(state,tag,[].concat(drop.gem),count):0;
    const odds=raid?[!hasOrd&&!raid.shiny?'普通首领 '+pct(chance(false)):'','异色首领 '+pct(chance(true))].filter(Boolean).join(' / '):spot?pct(PCP.spotChance(rate,state.qd?.[key]??(hasOrd||PCP.ownCnt(state,key,true)?0:count))):pct(PCP.wildGemChance(rate,wildDry))+'（下次有效击败）';
    lines.push(['通关卡洛斯后',condition,action,odds].filter(Boolean).join(' · '));
    if(places.length)lines.push('📍 '+places.join('；'));
    if(raid){
      const start=PCP.nextMegaHour(key,now);
      lines.push(start==null?'未来 7 天未预测到窗口':`${start<=now?'开放时段':'下次开放'} · ${format(start)}–${format(start+3600000).slice(-5)}`);
    }else if(rule.when&&!['day','night'].includes(rule.when)){
      const parse=value=>Date.parse(value.replace(' ','T')+':00+08:00');
      const win=mega.windows.find(entry=>entry.st.includes(stone.zh)&&parse(entry.e)>now&&sources.some(source=>source.ch===entry.ch));
      if(win)lines.push(`预报 · ${win.ch} ${win.s.slice(5)}–${win.e.slice(11)}`);
    }
    row.progress=`已累计 ${count} ${unit}`+(drop?` · 连续未掉 ${wildDry} 次`:'');
    if(spot&&(key in (state.wait||{})||state.spot?.key===key)){
      const shiny=state.wait?.[key]??state.spot?.shiny;
      row.progress+=` · ${shiny?'异色':'普通'}已生成，去当地拾取`;
      continue;
    }
    if(spot){
      const check=PCP.stoneCheck(live,key,save);
      const plan=PCP.spotForecast2111(live,key,save,check,null,save.adv?.chapter);
      row.progress+=plan.battles?' · 预计再 '+plan.battles+' 场左右':' · '+plan.title;
      if(check.left)lines.push('距下次可判定还差 '+check.left+' 场战斗');
      continue;
    }
    if(!roll){row.progress+=' · 缺训练家数据，暂不能预测';continue}
    let hit;
    if(raid)hit=PCP.predictRaid(roll,key,count,rate,live.raidShiny,state,raid.shiny,raid.gem!=null)?.stone;
    else{
      const pool=[].concat(drop.gem),owned={g:{},s:{},nd:state.nd};
      for(const gem of pool)for(const color of ['g','s'])owned[color][gem]=PCP.ownCnt(state,gem,color==='s');
      hit=PCP.predictGem(roll,'gem:',tag,pool,rate,count,owned,live.shinyFirst,2,pool.length*2)?.hits.find(item=>item.g===key);
    }
    row.progress+=hit?` · 预计再 ${hit.left} ${unit} → ${hit.sh?'异色':'普通'}${spot?'拾取点':'石'}`:' · 预测范围内未命中';
  }
  return rows;
}
function installDexMega(){
  let current=null,pending=0,loading=null,revision=0;
  const selector='.dc-evo-nav .dexcard.v2';
  function identify(card){
    const src=card.querySelector('.dc-hero img.spr')?.getAttribute('src')||'';
    const hero=Number(src.match(/\/(\d+)\.(?:gif|png|webp)(?:\?|$)/)?.[1]);
    const chosen=Number(card.querySelector('.evo.cur[data-evo]')?.dataset.evo);
    return hero&&chosen&&hero!==chosen?0:hero||chosen;
  }
  const valid=v=>current===v&&v.card.matches(selector)&&identify(v.card)===v.id&&
    v.controls.isConnected&&document.querySelectorAll(selector).length===1&&v.owner===JSON.stringify(saveSnapshot?.seed);
  function button(parent,act,label,entry){
    const b=document.createElement('button');
    b.type='button';b.dataset.dex216=act;b.textContent=label;b.entry216=entry;
    b.style.cssText='min-height:40px;max-width:100%;white-space:normal;padding:5px 10px;margin:3px;color:white;background:#284567;border:1px solid #6384ad;border-radius:9px;font:inherit';
    parent.append(b);
  }
  async function stone(v,action,k){
    const key='pcpMegaQ',expected=v.stones;
    const changed='刷石顺序或进度已变化，请重新选择';
    const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
    const disk=(await settingsRead216(key))[key]??[];
    if(!valid(v)||!same(expected,disk)||!same(expected,readQueue87())||v.state!==saveObject)return changed;
    const guard=queueBlock216(v.card);if(guard)return guard;
    const old=expected.find(x=>x.k===k),others=expected.filter(x=>x.k!==k);
    if(action==='queue'?old:!old)return changed;
    const next=action==='queue'?[...expected,{k,want:'both'}]:action==='front'?[old,...others]:others;
    const patch={[key]:next};
    await settingsWrite216(patch);
    if(!same((await settingsRead216(key))[key],next))return changed;
    return action==='drop'?'已移出刷石队列':action==='front'?'刷石目标已置顶':'已加入刷石队列';
  }
  async function click(v,e){
    e.stopPropagation();
    const b=e.target.closest('button[data-dex216]');
    if(!e.isTrusted||!b||!valid(v)||v.busy||b.disabled)return;
    const guard=queueBlock216(v.card);if(guard){v.status.textContent=guard;return}
    const act=b.dataset.dex216;
    v.busy=true;v.status.textContent='正在核对进度…';
    try{
      v.note=['queue','front','drop'].includes(act)?await stone(v,act,b.entry216):
        await editQueue216(act,b.entry216,v.id,v.owner,v.q,()=>valid(v),v.card);
    }catch(_){v.note='写入未确认，请核对队列'}
    finally{
      v.busy=false;
      if(valid(v)){v.status.textContent=v.note;paint().catch(()=>{loading=null})}
    }
  }
  function clear(card){
    for(const node of card.querySelectorAll('[data-pcp=dex216],[data-pcp=dexmega]'))node.remove();
  }
  async function paint(){
    const ticket=++revision;
    if(document.hidden||paused||dead())return;
    const cards=document.querySelectorAll(selector);
    if(cards.length!==1){current=null;return}
    const card=cards[0],top=card.querySelector('.dc-top'),id=identify(card),s=saveSnapshot,state=saveObject;
    if(!id||!top||!state||!s?.seed||s.lockOnly||!queueReady||!wildData){clear(card);current=null;return}
    const owner=JSON.stringify(s.seed),q=wildLockQueue,stones=readQueue87(),now=Date.now();
    const stamp=JSON.stringify([id,owner,PCP.shinyOwned(s).has(id),Math.floor(now/3600000),state.mega,state.mega?.qb&&state.stats?.battles,state.casinoCount,state.towerRecord,stones,PCP.huntGate(s,id)]);
    const prev=current;
    const same=prev&&prev.card===card&&valid(prev);
    if(same&&(prev.busy||prev.q===q&&prev.stamp===stamp&&(!prev.panel||prev.panel.isConnected))){
      if(!prev.busy)prev.state=state;
      return;
    }
    if(!same){clear(card);current=null}
    loading ||= Promise.all(['mega','live','route'].map(loadDataOnce));
    const data=await loading;
    if(ticket!==revision||!card.matches(selector)||id!==identify(card)||state!==saveObject||q!==wildLockQueue||document.hidden||paused||dead())return;
    const rows=dexMegaRows(id,state,...data,now);
    const controls=document.createElement('section'),status=document.createElement('div');
    const v=current={card,id,owner,state,q,stones,controls,status,stamp};
    controls.dataset.pcp='dex216';controls.dataset.id=id;
    controls.style.cssText='box-sizing:border-box;min-width:0;max-width:100%;padding:6px;margin:6px 0;color:#eaf2ff;background:#182339;border-radius:10px;text-align:left;font:13px/1.55 system-ui,sans-serif;overflow-wrap:anywhere';
    controls.addEventListener('click',e=>click(v,e));
    status.setAttribute('role','status');
    const wishes=q.wishes?.filter(w=>w.owner===owner)||[],wish=wishes.find(w=>w.id===id);
    const gate=PCP.huntGate(s,id),supported=PCP.huntIds.includes(id);
    controls.append(status);
    status.textContent=same&&prev.note|| (wish?wish.auto?'自动补闪中':'已指定闪光目标':supported?gate||'限时预约优先，加入后可自动狙击':PCP.shinyOwned(s).has(id)?'已收集异色':'未收集异色 · 暂不支持指定狙击');
    if(supported&&!gate&&(!wish||wish.auto))button(controls,'add',wish?'改为指定':'加入闪光预约');
    if(wish){
      if(!wish.auto&&wishes.find(w=>!w.auto)!==wish)button(controls,'first','指定置顶',wish);
      button(controls,'remove','取消目标',wish);
    }
    for(const item of q.items)if(item.seed===s.seed.since+':'+s.seed.id&&(item.formId||item.id)===id)
      button(controls,'remove','取消第 '+item.at+' 次预约',item);
    clear(card);
    top.after(controls);
    if(!rows.length)return;
    const panel=v.panel=document.createElement('div');panel.dataset.pcp='dexmega';
    panel.style.cssText='min-width:0;max-width:100%;box-sizing:border-box;margin:8px 0;color:#eaf2ff;background:#182339;border:1px solid #435778;border-radius:12px;text-align:left;font:13px/1.55 system-ui,sans-serif;overflow-wrap:anywhere';
    panel.addEventListener('click',e=>click(v,e));
    for(const row of rows){
      const box=document.createElement('div');box.style.cssText='padding:8px 12px;border-top:1px solid #ffffff18';box.dataset.stone216=row.key;panel.append(box);
      const title=document.createElement('div');title.style.cssText='display:flex;align-items:center;gap:6px;flex-wrap:wrap;font-weight:700;color:#ffe297';
      const icon=(path,size)=>{const image=document.createElement('img');image.alt='';image.src='assets/'+path+'.png';image.style.cssText=`width:${size}px;height:${size}px;object-fit:contain;image-rendering:pixelated`;title.append(image)};
      icon('items/'+row.key,30);title.append(`${row.name} · 缺${row.missing}`);
      for(const member of row.members)icon('pokemon/'+member,32);
      box.append(title);
      for(const text of [row.progress,...row.lines].filter(Boolean)){
        const line=document.createElement('div');line.textContent=text;
        if(text===row.progress)line.style.cssText='color:#87ead5;font-weight:700';
        box.append(line);
      }

      const index=stones.findIndex(x=>x.k===row.key);
      if(index>=0){
        if(index>0)button(box,'front','刷石置顶',row.key);
        button(box,'drop','移出刷石队列 · 第 '+(index+1)+' 位',row.key);
      }else if(data[1].drops.some(rule=>[].concat(rule.gem).includes(row.key))||
        data[1].spots.some(rule=>rule.gem===row.key)||data[1].raids.some(rule=>rule.key===row.key)){
        button(box,'queue',data[1].raids.some(rule=>rule.key===row.key)?'加入刷石队列 · 团战':'加入刷石队列',row.key);
      }
    }
    controls.after(panel);
  }
  function schedule(){
    if(pending)return;
    pending=setTimeout(()=>{pending=0;paint().catch(()=>{loading=null})},60);
  }
  refreshDex216=()=>{if(current?.card.isConnected||root?.classList.contains('open'))schedule()};
  document.addEventListener('click',event=>{if(event.target.closest?.('.dex-cell,#dex-last,[data-dex],.dc-evo-nav'))schedule()},true);
  document.addEventListener('keydown',event=>{if(event.key==='ArrowLeft'||event.key==='ArrowRight')schedule()},true);
  window.addEventListener('pcp-save-ready',()=>{if(current||document.querySelector(selector))schedule()});
  const root=document.getElementById('modal-root');
  if(root)new NativeObserver(records=>{
    if(records.some(r=>r.target===root||r.target.matches?.('.dc-hero img.spr,.evo,.dc-evo-nav,.dexcard.v2,.dc-top,.dc-hero'))){
      if(current&&(!valid(current)||current.card.closest('#modal-root:not(.open)')))current=null;
      schedule();
    }
  }).observe(root,{subtree:true,childList:true,attributes:true,attributeFilter:['src','data-evo','class']});
  onWin('pcp-pause',()=>{if(!paused)schedule()});
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)schedule()});
  schedule();
}

installDexMega();
const bar=document.createElement('div');bar.setAttribute('data-pcp','banner');
Object.assign(bar.style,{position:'fixed',top:'6px',left:'50%',transform:'translateX(-50%)',zIndex:2147483645,display:'flex',flexDirection:'column',gap:'6px',maxWidth:'min(560px,94vw)',pointerEvents:'none'});
document.documentElement.appendChild(bar);window.__pcpBar=bar;layout();
let BMINI={};
let DIS={};stGet('pcpDismiss').then(o=>{DIS=o.pcpDismiss||{}});
let TSIG='',bannerTimer=0,TIN={};async function tick(force){const o=await MEMP;if(!panelActive||paused||document.hidden||dead())return;const now=Date.now();
  // 0.4.21 偷懒：快照、提醒设置、已关掉的提醒和分钟数都没变时，不重算全部提醒（边界时刻另有定时器 force 触发）
  const tk=Math.floor(now/60000)+'|'+Object.keys(DIS).length;if(!force&&o.pcpSnap===TIN.snap&&o.pcpRem===TIN.rem&&tk===TIN.k){window.__pcpTickStats.remSkip++;return}TIN={snap:o.pcpSnap,rem:o.pcpRem,k:tk};window.__pcpTickStats.remRun++;const P=PCR.norm(o.pcpRem);
  const ev=PCR.events(o.pcpSnap,P,MEGA,now);const due=PCR.due(ev,now).filter(e=>!DIS[e.key]);
  clearTimeout(bannerTimer);const boundary=ev.flatMap(e=>[e.at,e.startMs,e.endMs]).filter(t=>Number.isFinite(t)&&t>now).sort((a,b)=>a-b)[0];if(boundary)bannerTimer=setTimeout(()=>tick(true).catch(()=>{}),Math.min(2147483647,boundary-now+10));
  // 0.2.9.6：要显示的提醒和上次一样就什么都不动（以前每 20 秒把顶部提醒整块删掉重画）
  const next0=ev.filter(e=>e.at>now).sort((a,b)=>a.at-b.at)[0];const sig=(P.banner?due.slice(0,3).map(e=>e.key+'|'+e.title+'|'+e.body+(BMINI[e.key]===true?'m':'')).join(','):'')+'|'+due.length+'|'+(next0?next0.key+Math.floor((next0.at-now)/60000):'');
  if(!force&&sig===TSIG)return;TSIG=sig;
  bar.textContent='';
  // 0.2.9.2：顶部提醒改成一行小胶囊，约 6 秒后缩成小圆标（点一下展开），✕ 关掉后按提醒记住
  if(P.banner)for(const e of due.slice(0,3)){const d=document.createElement('div');d.setAttribute('data-pcp','toast');const mini=BMINI[e.key]===true;
    d.style.cssText='pointer-events:auto;display:flex;align-items:center;gap:6px;align-self:center;background:'+(e.urgent?'#7a3b12':'#1c2a52')+';color:#fff;border:1px solid '+(e.urgent?'#ffb84d':'#6ab0ff')+';border-radius:16px;padding:'+(mini?'3px 9px':'3px 6px 3px 10px')+';font:14px/1.35 sans-serif;box-shadow:0 3px 10px #000a;max-width:min(520px,92vw);cursor:pointer';
    const ic=(String(e.title).match(/交换/)?'🔁':String(e.title).match(/超级石/)?'💎':'🔔');
    if(mini){Object.assign(d.style,{minWidth:'44px',minHeight:'44px',boxSizing:'border-box',justifyContent:'center',fontSize:'21px'});d.textContent=ic;d.title=e.title+' · '+e.body;d.addEventListener('click',()=>{BMINI[e.key]=false;tick(1).catch(()=>{})})}
    else{const t2=document.createElement('span');t2.textContent=ic+' '+e.title+' · '+e.body;t2.style.cssText='white-space:nowrap;overflow:hidden;text-overflow:ellipsis';d.appendChild(t2);
      const x=document.createElement('button');x.textContent='✕';x.title='关掉这条提醒（不影响游戏）';x.style.cssText='border:0;background:transparent;color:#fff;font:bold 14px sans-serif;cursor:pointer;padding:0 4px';
      x.addEventListener('click',ev2=>{ev2.stopPropagation();DIS[e.key]=now;const ks=Object.keys(DIS);if(ks.length>200)for(const k of ks.slice(0,ks.length-200))delete DIS[k];stSet({pcpDismiss:DIS});d.remove()});d.appendChild(x);
      setTimeout(()=>{BMINI[e.key]=true;if(d.isConnected)tick(1).catch(()=>{})},6000)}
    bar.appendChild(d)}
  badge.style.display=due.length?'block':'none';badge.textContent=due.length;try{window.__pcpBallN&&window.__pcpBallN(due.length)}catch(e){}
  const next=ev.filter(e=>e.at>now).sort((a,b)=>a.at-b.at)[0];let fill=0;if(P.ring&&next&&next.at-now<60*60000)fill=Math.round((1-(next.at-now)/(60*60000))*100);
  btn.style.background=fill>0?`linear-gradient(to top,#ffb84d ${fill}%,#6ab0ff ${fill}%)`:'#6ab0ff';btn.title=next?`最近一条提醒：${next.title}（北京时间 ${PCR.HM(next.at)}）`:'';}
setInterval(()=>tick().catch(()=>{}),20000);
MEMSUB.push(()=>{if(panelActive)tick().catch(()=>{})});
onWin('pcp-panel-change',()=>{
  clearTimeout(bannerTimer);bannerTimer=0;
  if(panelActive)tick(true).catch(()=>{});
  else {bar.replaceChildren();badge.style.display='none';btn.style.background='#6ab0ff';btn.title=''}
});
let catalogKey104,catalogRows104;
function stoneCatalog104(L,pin){
  const s=saveSnapshot,W=wildData,wx=window.__pcpWX,M=window.__pcpMegaD,now=Date.now();
  if(!s?.story||!W?.ch||!L||!wx||!M||PCP.stoneCheck(null,'',s).block)return [];
  const key=!pin&&JSON.stringify([Math.floor(now/60000),Object.values(s.roam?.at||{}).map(v=>v?.until>now),
    s.team?.map(u=>s.mons?.find(m=>String(m.u)===String(u))?.i),s.seed,s.story.unlocked,s.mega?.g,s.mega?.s,L.drops?.map(d=>PCP.wildGemChance(d.rate,PCP.wildGemDry(s.mega,d.tag||d.gem,[d.gem].flat(),s.mega?.n?.[d.tag||d.gem]||0))),s.mega?.wait,s.team,s.wildGifts,s.roam,s.buffs,s.story.chapter,s.stonePace108,s.linkSide,s.buffs?.rare?.until>now,s.buffs?.dex?.until>now?s.dexHere:null]);
  if(!pin&&key===catalogKey104)return catalogRows104;
  const rows=[];
  // Reuse only identical inputs within the same millisecond of a route lookup.
  const last=stoneCatalog104.last34;
  const ranks=last&&last.s===s&&last.W===W&&last.L===L&&last.wx===wx&&last.routes===L.routes105&&last.now===now
    ?last.ranks:PCP.stoneRanks105(s,W,L,wx,L.routes105,now);
  if(last?.ranks!==ranks)stoneCatalog104.last34={s,W,L,wx,routes:L.routes105,now,ranks};
  for(const [k,options] of ranks){
    if(pin?.dropOnly&&pin.key!==k)continue;
    const r=(pin?.key===k&&(options.find(x=>x.ci===pin.ci)||
      (Number.isInteger(pin.fallbackCi)&&options.find(x=>x.ci===pin.fallbackCi))))||options[0];
    if(r)rows.push({...r,k,kind:'drop'});
    // The best chapter can lack the relevant wild node in this particular run.
    // Keep one ranked alternative. tgts deduplicates only after a usable match.
    if(r&&r.ci===s.story.chapter&&pin?.key!==k){
      const alt=options.find(x=>x.ci!==r.ci);
      if(alt)rows.push({...alt,k,kind:'drop',alternate178:true});
    }
  }
  if(pin?.dropOnly)return rows;
  const combo=ranks.joint?.[0];
  if(combo)rows.push({...combo,kind:'combo',k:'joint105'});
  for(const p of L.spots||[]){
    const check=PCP.stoneCheck(L,p.gem,s);
    if(check.block)continue;
    for(const c of W.ch){
      if(c.i>s.story.unlocked)continue;
      const r=c.routes.find(r=>c.reg+':'+r.nm===p.at&&PCP.wildRouteActive(r,now));
      if(!r)continue;
      if(!check.waiting&&p.when&&p.when!==(['day','night'].includes(p.when)?(PCP.wildPhaseAt(now)==='night'?'night':'day'):(PCP.stoneSky(c.i,r.nm,now,s.roam)??PCP.wildSky(c.i,r.nm,r.indoor,now,s.roam,wx))))continue;
      rows.push({k:p.gem,ci:c.i,kind:'spot',when:p.when});
    }
  }
  for(const r of L.raids||[]){
    const hit=raidTarget87([{k:r.key}],s,L,M,now);
    if(hit)rows.push({k:r.key,ci:hit.ci,kind:'raid',slot:hit.until-3600000,when:r.when,onlyS:r.shiny});
  }
  if(pin)return rows;
  catalogKey104=key;return catalogRows104=rows;
}
// Only a completed planner action creates an idle return. Manual navigation cancels it.
// Navigation state survives a reload in this tab only. No game save writes.
function routeSession108(){
  const key='pcp-route-108',ttl=8*3600000;
  let history=[],sleeping=null,epoch=0,prior=0,resetClock=true;
  try{
    const raw=JSON.parse(sessionStorage.getItem(key)||'{}');
    if(Array.isArray(raw.history))history=raw.history.filter(x=>x&&Number.isFinite(x.at)&&Number.isInteger(x.to)&&typeof x.reason==='string').slice(-32);
    if(raw.ticket?.owner&&typeof raw.ticket.resume==='string'&&Number.isFinite(raw.ticket.at))sleeping=raw.ticket;
  }catch(_){}
  let ticket=sleeping,sleepVersion216=0;
  function flush(){try{sessionStorage.setItem(key,JSON.stringify({ticket,history}))}catch(_){}}
  const owner=()=>PCP.ugOwner(saveSnapshot);
  const blocked=()=>dead()||paused||document.hidden||navigator.onLine===false||!queueReady||conflict103()||!tabOwner.tick();
  function keep(p){
    if(!p?.resume&&!ticket&&!sleeping)return;
    ticket=p?.owner&&p.resume?{at:Date.now(),owner:p.owner,resume:p.resume,detail:p.detail}:null;
    if(!ticket)sleeping=null;
    flush();
  }
  function suspend(){
    epoch++;resetClock=true;
    const job=pending105?.resume?pending105:window.__pcpResetTicket108?.();
    const saved=job?.resume?{owner:job.owner,resume:job.resume,detail:job.detail,at:Date.now()}:sleeping;
    cancelRoute106();
    if(saved){ticket=sleeping=saved;sleepVersion216++;flush()}
  }
  function wake(){
    epoch++;resetClock=true;
    if(!document.hidden&&!paused&&navigator.onLine!==false&&!conflict103())offerSave('resume-108',true);
  }
  function recall(){
    if(!sleeping)return;
    if(blocked()||!saveSnapshot?.seed||saveSnapshot.lockOnly||!wildFresh())return;
    const job=sleeping; sleeping=null;
    const age=Date.now()-job.at;
    if(pureAFK||job.owner!==owner()||age<0||age>ttl||!job.resume||pending105?.resume||window.__pcpAutoResetState?.()?.on){
      keep(pending105);return;
    }
    home105('回到前台，核对刷石目标',job.resume,job.detail);
  }
  function valid(row){
    return row.owner===owner()&&!blocked()&&Date.now()>=row.at&&Date.now()-row.at<65000;
  }
  const pending=r=>r.outcome==='等待存档确认';
  function settle(now){
    const row=history.at(-1);
    if(!row||!pending(row)||!saveSnapshot||row.owner!==owner()||!wildFresh())return;
    const a=saveObject?.adv;
    const arrived=a?.chapter===row.to&&(row.kind==='mega87'?!!a.zone:row.kind==='restart'?a.node<row.node:row.from!==row.to);
    if(arrived)row.outcome='已确认';
    else if(now-row.at>=8000||now<row.at)row.outcome='未确认';
    else return;
    row.finished=now;flush();
  }
  function pulse(){
    const now=Date.now();
    if(blocked())return;
    if(resetClock||now-prior>45000||now<prior||Math.floor(now/3600000)!==Math.floor(prior/3600000)){
      resetClock=false;wlLastTickSig='';wlHandoffSig='';pilotLast7=0;
      if(pilot7?.on&&pilot7.objective==='auto'){pilot7.nextMap=0;pilot7.plan=null}
      if(wildLock&&wildFresh())wildLockTick();
    }
    prior=now;recall();settle(now);
  }
  function begin(to,kind,origin=null){
    const at=Date.now(),id=owner(),token=epoch,who=AUTO.who,serial=AUTO.serial;
    if(!id||blocked())return null;
    settle(at);
    const prev=history.at(-1);
    if(prev&&prev.owner===id&&pending(prev)&&at-prev.at<8000&&at>=prev.at&&
       (who!=='wild'||prev.to===to&&prev.kind===kind))return null;
    if(prev&&pending(prev)){prev.outcome='未确认';flush()}
    const reason=who==='travel'?AUTO.reason108||'手动前往':({
      wild:'闪光预约临点',hunt:'指定闪光',reset:'刷石往返',manualRaid90:'手动团战',mega87:'自动团战'
    })[who]||'切换章节';
    const row={owner:id,at,to,kind,reason,from:origin??saveSnapshot?.story?.chapter??saveSnapshot?.rst?.ch,node:saveObject?.adv?.node};
    function record(outcome){
      row.outcome=outcome;
      if(!history.includes(row)){history.push(row);history=history.slice(-32)}
      flush();
    }
    return {allow:()=>epoch===token&&valid(row)&&AUTO.serial===serial&&AUTO.who===who&&AUTO.until>Date.now(),
      sent:()=>record('等待存档确认'),
      finish:ok=>{if(ok)settle(Date.now());else if(!pending(row))record('已取消')}}
  }
  function arrive179(ci,trainer){
    const row=history.at(-1),now=Date.now();
    if(!row||!pending(row)||row.kind!=='switch'||row.from===ci||row.to!==ci||!valid(row))return;
    if(PCP.ugOwner({seed:{since:trainer.since??'',id:trainer.id??''}})!==row.owner)return;
    row.outcome='已确认';row.finished=now;flush();
  }
  return {pulse,recall,suspend,wake,keep,blocked,begin,arrive179,
    note20:reason=>control20.note('resume','reset',AUTO.serial,reason),
    sleeping216:id=>sleeping?.resume&&sleeping.owner===id?sleepVersion216:null,
    waiting:()=>!!sleeping,history:id=>history.filter(r=>r.owner===id).slice(-16).reverse().map(({at,to,from,kind,reason,outcome})=>({at,to,from,kind,reason,outcome}))};
}
window.__pcpFlow108=routeSession108();
onWin('offline',()=>window.__pcpFlow108.suspend());
onWin('online',()=>window.__pcpFlow108.wake());
onWin('pageshow',e=>{if(e.persisted)window.__pcpFlow108.wake()});
// One small numeric receipt per trainer, shared by the extension panel and content script.
let receipt164;
function idleReceipt164(owner){
  const key='pcp.earn164.'+owner;
  if(receipt164?.key!==key){
    const item=receipt164={key,value:pilot7?.owner===owner?pilot7.earn162:null};
    try{
      const api=globalThis.browser||globalThis.chrome;
      api?.storage.local.get(key)?.then(o=>{
        if(receipt164===item&&o?.[key])item.value=PCFarm150.config162(o[key],'smart');
      }).catch(()=>{});
    }catch(_){}
  }
  return receipt164.value;
}
window.__pcpOnCh?.((changes,area)=>{
  if(area==='local'&&receipt164&&changes[receipt164.key])
    receipt164={key:receipt164.key,value:PCFarm150.config162(changes[receipt164.key].newValue||{},'smart')};
});
let pending105=null,travellingHome105=false,routeId106=0;
window.__pcpScheduled110=()=>!!(pilot7?.on||pending105||travellingHome105);
function stoneBusy106(){
  return !!(window.__pcpFlow108?.waiting()||pending105?.resume||pending105?.detail?.giant83||window.__pcpAutoResetState?.()?.on||window.__pcpStoneTravel105?.());
}
function routeFree106(){
  return !hunt&&!huntBusy&&!wildNav&&(!wildLock||wildLockRec?.status==='free'&&!wildLock.seenBattleAt&&
    window.__pcpWildHandoff?.()?.yield===false);
}
// Automatic wishes yield without being erased. Never interrupt a berry click,
// a near encounter or a manually requested hunt.
function autoMayYield106(){
  if(!hunt)return true;
  const hit=huntCache.hit;
  const waiting=huntBusy?.job===hunt&&!huntBusy.sent&&typeof huntBusy.cancel==='function';
  return (!huntBusy||waiting)&&!hunt.pending&&!wildNav&&!wildLock&&!saveSnapshot?.rst?.battleShiny&&
    !(Number.isInteger(hit?.at)&&hit.at-saveSnapshot.wildN<=Math.max(32,(hit.entry?.max||0)+8))&&
    !!wildLockQueue.wishes?.some(w=>w.auto&&w.owner===hunt.owner&&w.id===hunt.id&&w.created===hunt.created);
}
function takeStone106(){
  if(!autoMayYield106()||travelling||wildNav)return false;
  if(huntBusy&&(!hunt||!huntBusy.cancel?.()))return false;
  if(AUTO.who&&AUTO.until>Date.now())return false;
  if(hunt)huntStop('先执行手动刷石，自动愿望已保留',true);
  return routeFree106();
}
// Explicit post-task cave return: no ranking or alternate-map fallback.
function giantPlan83(s,until){
  const unlocked=s.story?.unlocked>=83;
  return {ci:unlocked?83:s.story.chapter,until,reason:unlocked?'返回巨人洞窟':'巨人洞窟未解锁 · 保留原图'};
}
function pinGiant83(owner){
  if(pilot7?.on&&pilot7.owner===owner&&!pilot7.giantReturn83){
    pilot7.giantReturn83=true;pilot7.plan=null;pilot7.nextMap=0;
    if(typeof pilotSave7==='function')pilotSave7();
  }
}
function home105(reason,resume=null,detail=null){
  const owner=PCP.ugOwner(saveSnapshot);
  if(!owner||(!resume&&(!saveSnapshot?.story||pending105?.resume&&pending105.owner===owner)))return;
  if(!resume&&window.__pcpFlow108?.waiting())return;
  pending105={owner,reason,resume,detail,after:Date.now()+4500,tries:0,swaps:0};
  if(resume)window.__pcpFlow108?.keep(pending105);else if(detail?.giant83)pinGiant83(owner);else idleReceipt164(owner);
}
function cancel105(){pending105=null;window.__pcpFlow108?.keep(null)}
window.__pcpPatrol164=()=>!!pending105?.patrol;
window.__pcpIdle105=()=>!pending105?'':pending105.notice||pending105.reason+(pending105.resume?' · 待恢复刷石':pending105.detail?.giant83?' · 返回巨人洞窟':' · 空闲智能选图');
function cancelRoute106(){
  routeId106++;cancel105();window.__pcpStopReset?.();
}
onWin('pointerdown',e=>{
  if(!e.isTrusted)return;
  if(e.target.closest?.('.mp-go[data-zone],[data-mr-go],[data-mr-hb-go],[data-bb-go],[data-wb-atk]')){
    window.__pcpPauseStone176?.(PCP.ugOwner(saveSnapshot));return;
  }
  if(pending105?.detail?.battle176&&e.target.closest?.('#evt-pick'))return;
  if(e.target.closest?.('.mp-go,.mp-restart,[data-loop],#evt-pick'))cancelRoute106();
  else if(e.target.closest?.('[data-a=stop],[data-target]'))cancel105();
},true);
function suspendRoute108(){
  if(window.__pcpFlow108)window.__pcpFlow108.suspend();else cancelRoute106();
}
onWin('visibilitychange',()=>{if(document.hidden)suspendRoute108();else window.__pcpFlow108?.wake()},true);
onWin('pagehide',suspendRoute108);
for(const event of ['pcp-pause','pcp-afk'])onWin(event,e=>{if(e.detail)cancelRoute106()});
function idleTick105(){
  const p=pending105;
  if(!p||travellingHome105||Date.now()<p.after||window.__pcpFlow108?.blocked())return;
  const s=saveSnapshot;
  if(paused||dead())return cancel105();
  if(pureAFK||document.hidden)return;
  if(!s||s.lockOnly||!wildFresh())return;
  if(PCP.ugOwner(s)!==p.owner||window.__pcpAutoResetState?.()?.on)return cancel105();
  const ready=()=>pending105===p&&!paused&&!pureAFK&&!document.hidden&&!dead()&&!conflict103()&&navigator.onLine!==false&&
    saveSnapshot&&PCP.ugOwner(saveSnapshot)===p.owner&&routeFree106()&&!pilotBusy7&&!window.__pcpStoneTravel105?.()&&
    !window.__pcpIsOpen?.()&&!saveSnapshot.rst?.battleShiny&&!saveSnapshot.rst?.why&&!saveSnapshot.training?.paused&&
    !saveSnapshot.candy?.run&&!saveSnapshot.bloc?.run&&!saveSnapshot.story?.activity&&!saveObject?.adv?.battle?.megaRaid&&
    !saveObject?.adv?.zone&&!saveObject?.adv?.event&&!saveObject?.adv?.league&&!saveObject?.adv?.tower&&!saveObject?.adv?.pending&&
    !(document.querySelector('#modal-root.open,#evt-pick.open')||wildDomGuard207(saveSnapshot?.rst))&&tabOwner.tick();
  if(!ready()||travelling||AUTO.who&&AUTO.until>Date.now()||!document.querySelector('#screen-adventure.active'))return;
  if(p.resume){
    const outcome=window.__pcpResume105?.(p.resume,p.detail);
    if(pending105!==p)return;
    if(outcome===true){pending105=null;window.__pcpFlow108?.keep(window.__pcpResetTicket108?.());return}
    if(outcome==='cancel')return cancel105();
    if(outcome!=='finished'&&outcome!=='expired'){
      // A pending worker or unlocked target missing from a stale menu is NOT
      // evidence that the stone was obtained or that its weather has ended.
      if(++p.tries>=10){
        // A missing map number is not a cancellation. Preserve the queue
        // entry until a positive result, explicit stop or account change.
        // Old untyped hints carry no instruction or queue reference.
        if(!p.detail)return cancel105();
        if(p.tries===10)window.__pcpFlow108?.note20?.('路线未就绪，保留原任务');
        p.notice='等待恢复刷石 · '+(window.__pcpFarmLabel?.(p.resume)||p.resume)+' · 正在重新核对路线';
        p.after=Date.now()+15000;
        return;
      }
      p.after=Date.now()+1500;return;
    }
    window.__pcpFlow108?.keep(null);p.resume=null;p.detail={giant83:true};pinGiant83(p.owner);p.reason=outcome==='finished'?'刷石完成':'时段结束';p.tries=0;
  }
  if(p.detail?.giant83){
    // A confirmed terminal result can return even with the automatic pilot on;
    // stoneBusy106 prevents the normal pilot from racing this route.
    if(!(s.story?.unlocked>=83)){p.notice='巨人洞窟未解锁，保留原图';return cancel105()}
    if(s.story.chapter===83)return cancel105();
    if(p.tries>=3)return cancel105();
    const valid=()=>ready()&&!window.__pcpAutoResetState?.()?.on&&
      !window.__pcpFlow108?.blocked()&&saveSnapshot.story?.unlocked>=83;
    if(!valid())return;
    travellingHome105=true;p.tries++;
    travelToChapter(83,valid,p.reason+' · 返回巨人洞窟').then(ok=>{
      if(pending105===p&&ok)cancel105();
    }).catch(()=>{}).finally(()=>{p.after=Date.now()+5000;travellingHome105=false});
    return;
  }
  if(pilotLive7()||!(s.story?.unlocked>=101)||p.patrol&&s.story.chapter!==p.patrolChapter)return cancel105();
  if(p.tries>=3&&!p.patrol&&s.story.chapter!==p.dest208)return cancel105();
  const now=Date.now(),route=PCFarm150.home164(s,idleReceipt164(p.owner),now);
  if(!route)return cancel105();
  const valid=()=>ready()&&!pilotLive7()&&!window.__pcpAutoResetState?.()?.on&&
    !window.__pcpFlow108?.blocked()&&Date.now()<route.until&&
    PCP.ugDate()===route.day&&(PCP.wildPhaseAt()==='night'?22:12)===route.h;
  const leadReady=()=>!route.team||String(saveSnapshot.team?.[0])===String(route.leadUid);
  const fail=()=>{
    if(pending105!==p)return;
    if(++p.tries>=3)cancel105();
    else{p.after=Date.now()+15000;p.notice='队伍或地图未确认，稍后复核'}
  };
  if(!valid())return;
  p.notice='智能切换 · '+route.reason;
  if(!leadReady()){
    if(wildLock)return;
    travellingHome105=true;
    idleTeam164(route,p.owner,()=>valid()&&!wildLock).then(r=>{
      if(pending105!==p)return;
      if(!r.ok||!valid())return fail();
      // Wait for the new snapshot. A confirmed drag alone never triggers navigation.
      p.after=Date.now()+1000;
      if(++p.swaps>=3&&!leadReady())cancel105();
    }).catch(fail).finally(()=>{travellingHome105=false});
    return;
  }
  p.swaps=0;
  if(s.story.chapter===route.ci){
    p.patrol=true;p.patrolChapter=route.ci;p.tries=0;p.after=now+60000;
    return;
  }
  p.patrol=false;p.dest208=route.ci;travellingHome105=true;p.after=now+12000;
  travelToChapter(route.ci,()=>valid()&&leadReady(),p.reason+' · '+route.reason).then(ok=>{
    if(pending105!==p)return;
    if(!ok)return fail();
    p.after=Date.now()+2500;
    p.tries++;
  }).catch(fail).finally(()=>{travellingHome105=false});
}
mapActions={idleTick:idleTick105,confirmLease20:control20.valid,remember:()=>window.__pcpFlow108?.keep(pending105),canYield:autoMayYield106,takeStone:takeStone106,routeFree:routeFree106,home:home105,cancel:cancel105,catalog:stoneCatalog104,travel:travelToChapter,raid:manualRaid90,yieldReset:text=>noteLockTrail(wildLock,saveSnapshot,text,Date.now(),'yield'),busy:()=>wildNav||travelling||!!hunt,wait:wlWaitDom,go:wlClickMapChapter};
// A failed preference read must not silently start a default schedule or overwrite wishes.
async function settingsWrite216(patch){
    if(globalThis.browser)await B.storage.local.set(patch);
    else await new Promise((ok,fail)=>B.storage.local.set(patch,()=>B.runtime.lastError?fail(Error('同步失败')):ok()));
}
async function settingsRead216(key){
  const data=globalThis.browser?await B.storage.local.get(key):await new Promise((resolve,reject)=>{
    B.storage.local.get(key,value=>B.runtime.lastError?reject(Error('同步失败')):resolve(value));
  });
  if(!data||typeof data!=='object')throw Error('设置读取失败');
  return data;
}
function queueBlock216(card=null){
  if(conflict103())return conflictMsg103;
  if(!queueReady||!wildData||!wildFresh()||saveSnapshot.lockOnly||navigator.onLine===false||window.__pcpFlow108?.blocked())return '等待前台同步，未更改队列';
  if(!tabOwner.tick())return '其他标签页正在控制游戏';
  if(huntBusy||hunt?.pending||wildNav||document.querySelector('#evt-pick.open')||document.hidden||
    (card&&card.closest('#modal-root.open')?document.querySelector('#modal-root.open .cl-modal'):document.querySelector('#modal-root.open')||card?.closest('#modal-root')))return '等待游戏操作结算，未更改队列';
  return '';
}
function queueChange216(action,item,id,q,s,owner){
  const name=id=>PCP.huntNames.get(+id)||wildSpecies?.sp?.[id]?.n||'#'+id;
  const wishes=q.wishes||[],pref=PCP.autoPref(q,s);
  if(action==='auto'||action==='restore'){
    const patch=action==='restore'?{skip:[]}:{off:!pref.off};
    return [PCP.syncAuto(PCP.setAutoPref(q,s,patch),s,wildData),action==='restore'?'已恢复排除列表':patch.off?'已关闭自动补闪，保留手动预约':'已开启自动补闪'];
  }
  if(action==='add'){
    const old=wishes.find(w=>w.owner===owner&&w.id===id);
    if(old?.auto&&!PCP.huntGate(s,id)){
      return [{...q,wishes:wishes.map(w=>w===old?{...w,auto:false}:w)},'已改为指定 · '+name(id)];
    }
    const res=PCP.huntWish(q,s,id);
    return [res.queue,res.error||'已加入 · '+name(id)];
  }
  if(!item)return [];
  if(action==='remove'&&q.items.includes(item)&&item.seed===s.seed.since+':'+s.seed.id){
    if(item===wildLock&&(wildLockRec?.status==='encountered'||s.rst?.battleShiny))return [null,'异色正在结算，保留当前预约'];
    const res=PCP.wildLockQueueRemove(q,item.uid,wildData,s);
    if(res.removed?.at!==item.at)return [];
    return [res.queue,'已取消第 '+item.at+' 次预约'];
  }
  if(!wishes.includes(item)||item.owner!==owner)return [];
  const rest=wishes.filter(w=>w!==item);
  if(action==='first'&&!item.auto)return [{...q,wishes:[item,...rest]},'当前任务结束后优先 · '+name(item.id)];
  if(action==='remove'){
    const next=PCP.autoTargets.includes(item.id)?PCP.setAutoPref(q,s,{skip:[...pref.skip,item.id]}):q;
    return [{...next,wishes:rest},'已取消 · '+name(item.id)];
  }
  return [];
}
async function editQueue216(action,item,id,who,q,valid,card=null){
  const stale='预约或进度已变化，请重新选择';
  try{
    const key='pcpWildLockQueue';
    const values=await settingsRead216(key);
    if(!valid()||q!==wildLockQueue||who!==JSON.stringify(saveSnapshot?.seed))return stale;
    for(const disk of [values[key],JSON.parse(localStorage.getItem(WL_QUEUE_LS_KEY))]){
      if(!disk)continue;
      const other=PCP.wildLockQueueNormalize(disk,wildData,saveSnapshot);
      const order=PCP.wildQueueOrder31(other,q);
      if(order>0||(!order&&JSON.stringify(other)!==JSON.stringify(q)))return stale;
    }
    const why=queueBlock216(card);if(why)return why;
    const [next,report]=queueChange216(action,item,id,q,saveSnapshot,who);
    const msg=report||stale;
    if(!next)return msg;
    next.edit31=Math.max(Date.now(),(q.edit31||0)+1,(q.updatedAt||0)+1);
    persistWildLockQueue(next,{msg});
    if(hunt?.created&&hunt.owner===who&&!wildLockQueue.wishes?.some(w=>w.owner===who&&w.id===hunt.id&&w.created===hunt.created))huntStop('已移出队列',true);
    if(action==='remove'&&q.items.includes(item)){wildLast=0;stopWildFastTimer()}
    const written=wildLockQueue;
    const actual=(await settingsRead216(key))[key];
    if(!valid()||who!==JSON.stringify(saveSnapshot?.seed)||written!==wildLockQueue)return stale;
    return JSON.stringify(actual)===JSON.stringify(written)?msg:'本页预约已改，同步未确认';
  }catch(_){return '无法核对预约，请检查同步'}
}
// Native map editor. Reuse the controller's queue and edit clock, never a copy
// of planner state. The map can be torn down between pointerdown and click.
let openEditor216;
mountMap216=function(bar){
  const box=document.createElement('section');
  box.dataset.pcp='map216';box.id='pcp-map216';box.hidden=true;
  box.setAttribute('aria-label','地图闪光预约');
  box.innerHTML='<div class="mq216-line"><strong>闪光预约</strong><button type="button" data-map216="close">收起</button></div>'+
    '<div role="status" aria-live="polite"></div>'+
    '<div class="mq216-line"><input type="search" placeholder="名称或编号" aria-label="搜索闪光目标" maxlength="36">'+
    '<select aria-label="指定闪光目标"></select><button type="button" data-map216="add">加入队列</button></div>'+
    '<small>需保持游戏前台。加入后会按现有设置自动狙击，可能用果，有账号风险。</small>'+
    '<div class="mq216-line"><button type="button" data-map216="auto"></button><button type="button" data-map216="restore">恢复已排除目标</button></div>'+
    '<div class="mq216-list" aria-label="已预约目标"></div>'+
    '<details data-day216><summary>地图轮换与潮汐</summary><small>北京时间 · 未来 6 小时。点名称选中目标，加入前请核对。</small><div></div></details>'+
    '<button type="button" data-map216="more">高级排期与详情</button>';
  const search=box.querySelector('input'),select=box.querySelector('select'),status=box.querySelector('[role=status]');
  const list=box.querySelector('.mq216-list'),auto=box.querySelector('[data-map216=auto]'),restore=box.querySelector('[data-map216=restore]'),add=box.querySelector('[data-map216=add]');
  const links=bar.querySelectorAll('[data-route2113="wild"],[data-route2113="wild:hunt"]');
  let owner='',shown=null,token=0,attempt=null,pressed=null,destination='wild',last='',dirty=false;
  const active=()=>!box.hidden&&box.isConnected&&bar.parentElement?.matches('#screen-map.active')&&!paused&&!pureAFK&&!dead()&&!document.hidden;
  const name=id=>PCP.huntNames.get(+id)||wildSpecies?.sp?.[id]?.n||'#'+id;
  // No extra background tick. Recheck time and ownership when a hint is used.
  const today=box.querySelector('[data-day216]'),opportunities=today.querySelector('div');
  let nextRefresh=0,lastSnapshot=null;
  function dayRows(now=Date.now()){
    return PCP.mapEvents216(wildData,saveSnapshot,now,6,true);
  }
  function drawDay(force=false){
    if(!today.open||!active()||!saveSnapshot?.seed||!wildData||saveSnapshot.lockOnly)return;
    const now=Date.now();
    if(!force&&lastSnapshot===saveSnapshot&&nextRefresh>now)return;
    const rows=dayRows(now);
    nextRefresh=Math.min(...rows.map(r=>r.start>now?r.start:r.end),now+60000);
    lastSnapshot=saveSnapshot;
    const signature=JSON.stringify(rows.map(x=>[x.start>now?x.start:0,x.end,x.title,x.ids]));
    if(opportunities.signature216===signature)return;
    const clock=t=>new Date(t+28800000).toISOString().slice(5,16).replace('T',' ');
    const offset=opportunities.scrollTop;
    opportunities.signature216=signature;
    opportunities.replaceChildren();
    for(const r of rows){
      const line=document.createElement('div'),title=document.createElement('strong');
      title.textContent=r.title+' · '+(r.start>now?clock(r.start)+' 开始':'至 '+clock(r.end));
      line.append(title);
      const picks=document.createElement('div');
      for(const id of r.ids){
        if(!PCP.huntIds.includes(id)){picks.append(document.createTextNode(name(id)+' '));continue}
        const b=document.createElement('button');b.type='button';b.dataset.map216='pick';
        b.dataset.species216=String(id);b.textContent=name(id);b.slot216=r;
        b.disabled=r.start>now;
        picks.append(b);
      }
      line.append(picks);opportunities.append(line);
    }
    if(!rows.length)opportunities.textContent='暂无已开放的轮换目标';
    opportunities.scrollTop=offset;
    window.dispatchEvent(new Event('pcp-panel140'));
  }
  today.addEventListener('toggle',()=>{drawDay(true);window.dispatchEvent(new Event('pcp-panel140'))});
  let receipt=null;
  function close(){
    receipt=null;today.open=false;lastSnapshot=null;opportunities.replaceChildren();opportunities.signature216='';
    document.documentElement.classList.remove('pcp-map216');
    token++;attempt=null;pressed=null;box.hidden=true;shown=null;last='';list.replaceChildren();
    for(const link of links)link.setAttribute('aria-expanded','false');
    window.dispatchEvent(new Event('pcp-panel140'));
  }
  function choices(){
    const q=search.value.trim().toLowerCase().replace(/^#/,'');
    const before=select.value,items=PCP.huntIds.filter(id=>!q||name(id).toLowerCase().includes(q)||String(id).startsWith(q));
    select.replaceChildren(...items.map(id=>new Option(name(id)+' #'+id,String(id))));
    if(items.includes(+before))select.value=before;
    if(items.includes(+q))select.value=q;
    select.disabled=!items.length;
  }
  function hint(text){if(status.textContent!==text)status.textContent=text}
  function row(text,entry,first){
    const line=document.createElement('div'),label=document.createElement('span');
    line.className='mq216-line';label.textContent=text;line.append(label);
    for(const action of first?['first','remove']:['remove']){
      const b=document.createElement('button');
      b.type='button';b.textContent=action==='first'?'置顶':'取消';
      b.dataset.map216=action;b.entry216=entry;
      b.setAttribute('aria-label',b.textContent+text);line.append(b);
    }
    return line;
  }
  function paint(note=''){
    if(!active()){if(!box.hidden)close();return}
    const s=saveSnapshot;
    if(!queueReady||!wildData||!s?.seed||s.lockOnly){
      add.disabled=auto.disabled=restore.disabled=true;list.replaceChildren();shown=null;last='';
      return hint('等待进度同步');
    }
    const key=JSON.stringify(s.seed);
    if(owner!==key){
      const changed=!!owner;owner=key;search.value='';choices();last='';shown=null;
      if(changed){close();return}
    }
    const q=wildLockQueue,pref=PCP.autoPref(q,s),id=+select.value;
    const existing=q.wishes?.find(w=>w.owner===key&&w.id===id);
    const reason=!id?'没有匹配的目标':existing&&!existing.auto?'已在指定队列中':PCP.huntGate(s,id);
    const label=existing?.auto?'改为指定':'加入队列';
    if(add.textContent!==label)add.textContent=label;
    add.disabled=!!reason||!!attempt;
    auto.disabled=restore.disabled=!!attempt;
    const title='自动补闪 · '+(pref.off?'关':'开');
    if(auto.textContent!==title){auto.textContent=title;auto.setAttribute('aria-pressed',String(!pref.off))}
    restore.hidden=!pref.skip.length;
    if(note)receipt={q,id,note};
    if(receipt&&(receipt.q!==q||receipt.id!==id))receipt=null;
    const state=conflict103()?conflictMsg103:attempt?'正在核对预约…':receipt?.note||reason||'限时预约优先，指定目标排在自动补闪之前';
    hint(state);
    const seed=s.seed.since+':'+s.seed.id;
    drawDay();
    if(shown===q&&last===seed)return;
    shown=q;last=seed;
    const offset=list.scrollTop,rows=[];
    for(const item of q.items)if(item.seed===seed){
      rows.push(row('第 '+item.at+' 次 · '+name(item.formId||item.id),item,false));
    }
    let manual=0;
    for(const w of q.wishes||[])if(w.owner===key){
      rows.push(row((w.auto?'自动 · ':'指定 · ')+name(w.id),w,!w.auto&&manual++>0));
    }
    list.replaceChildren(...(rows.length?rows:['暂无预约']));list.scrollTop=offset;
    window.dispatchEvent(new Event('pcp-panel140'));
  }
  function refresh(){
    if(box.hidden||dirty)return;
    dirty=true;queueMicrotask(()=>{dirty=false;paint()});
  }
  search.addEventListener('input',()=>{token++;choices();paint()});
  select.addEventListener('change',()=>{token++;paint()});
  box.addEventListener('pointerdown',()=>{pressed=shown});
  box.addEventListener('click',async e=>{
    e.stopPropagation();
    const b=e.target.closest('button[data-map216]');
    if(!e.isTrusted||!b||b.disabled||!active())return;
    const action=b.dataset.map216;
    if(action==='close')return close();
    if(action==='more'){close();window.__pcpOpenJump=destination;window.__pcpOpen?.(true);return}
    if(attempt)return;
    const q=shown,who=owner,id=+select.value;
    const stale='预约或进度已变化，请重新选择';
    if(!q||q!==wildLockQueue||e.detail&&pressed&&pressed!==q||who!==JSON.stringify(saveSnapshot?.seed))return paint(stale);
    const guard=queueBlock216();if(guard)return paint(guard);
    if(action==='pick'){
      const target=+b.dataset.species216,slot=b.slot216,now=Date.now();
      const valid=slot&&dayRows(now).some(x=>x.start<=now&&x.end===slot.end&&x.ci===slot.ci&&x.ids.includes(target));
      if(!valid){drawDay(true);return paint('已轮换或收集状态改变，请重新选择')}
      search.value=String(target);choices();today.open=false;
      return paint('已选 '+name(target)+' · '+(PCP.huntGate(saveSnapshot,target)||'尚未加入'));
    }
    const serial=++token;attempt=serial;paint();
    const msg=await editQueue216(action,b.entry216,id,who,q,()=>active()&&serial===token);
    if(attempt===serial){attempt=null;paint(msg)}
  });
  bar.append(box);
  function showEditor(dest){
    destination=dest;
    box.hidden=false;document.documentElement.classList.add('pcp-map216');
    for(const l of links)l.setAttribute('aria-expanded','true');
    paint();window.dispatchEvent(new Event('pcp-panel140'));
    if(destination==='wild:hunt')search.focus({preventScroll:true});
  }
  openEditor216=(node,day)=>{
    if(node!==box||!bar.parentElement?.matches('#screen-map.active'))return false;
    showEditor(day?'wild':'wild:hunt');
    if(day)today.open=true;
    return true;
  };
  for(const link of links){
    link.setAttribute('aria-controls',box.id);link.setAttribute('aria-expanded','false');
    link.onclick=e=>{
      e.stopPropagation();
      if(e.isTrusted&&bar.parentElement?.matches('#screen-map.active'))showEditor(link.dataset.route2113);
    };
  }
  onWin('pcp-save-ready',refresh);
  refreshMap216=refresh;
  return ()=>{if(!bar.isConnected)close();else refresh()};
};
// One host per native page. Share the running controller with the planner.
let choices216=null,request216=0;
function settings216(key){
  if(!key)return null;
  if(choices216?.key!==key)choices216={key,goal:'',rotate:false,flash:false};
  return choices216;
}
// Shared with the planner, the banner and the background notification worker.
// Keep unknown keys across upgrades. Opening and editing are the only reads.
const remFields216=[
  ['mark','mark','标出推荐队员','选队 自动配队 世界首领 开关'],
  ['tip','bossTip','首领战换队建议','队伍 boss'],
  ['notify','notify','系统通知','通知'],
  ['banner','banner','游戏顶部横幅','显示'],
  ['ring','ring','规划按钮角标','显示'],
  ['lead','leadMin','提前多少分钟','时间'],
  ...PCR.KINDS.map(([id,label])=>[id,'on',label.split('（')[0].replace('：',' · '),'到期 开关'])
];
function mountRem216(box,guard){
  const toggle=document.createElement('button'),section=document.createElement('section');
  toggle.type='button';toggle.textContent='选队与提醒设置';toggle.dataset.rem216='toggle';
  toggle.setAttribute('aria-expanded','false');toggle.setAttribute('aria-controls','pcp-rem216');
  section.dataset.pcp='preferences216';section.id='pcp-rem216';section.hidden=true;
  section.innerHTML='<small>扩展通用设置 · 标出推荐队员也会影响打开编队时的自动换队。交换只提示。</small><div role="status" aria-live="polite"></div>';
  const msg=section.querySelector('[role=status]'),fields=new Map();
  let version=0,shown=null,busy=false;
  const read=async()=>PCR.norm((await settingsRead216('pcpRem')).pcpRem);
  const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
  function paint(value,text){
    shown=value;
    msg.textContent=text;
    for(const {el,key,id} of fields.values()){
      el.disabled=busy||!shown;
      if(!value)continue;
      if(id==='lead')el.value=String(value[key]);
      else el.checked=!!(key==='on'?value.on[id]:value[key]);
    }
  }
  const active=()=>!section.hidden&&box.open&&box.isConnected&&!dead();
  const current=(v,owner)=>v===version&&active()&&owner===PCP.ugOwner(saveSnapshot);
  async function save(field){
    const {el,key,id}=field;
    const wanted=id==='lead'?Number(el.value):el.checked;
    const owner=PCP.ugOwner(saveSnapshot),before=shown;
    const why=guard();
    if(busy||!owner||why||!active()||!before)return paint(before,why||'请重新打开设置');
    const v=++version;
    busy=true;paint(before,'正在核对设置…');
    let after=before,receipt='写入未确认，请重新核对';
    try{
      const disk=await read();
      if(!current(v,owner))return;
      after=disk;
      if(!same(before,disk)){receipt='设置已变化，请重新选择';return}
      const stop=guard();if(stop){receipt=stop;return}
      const next=PCR.norm(disk);
      if(key==='on')next.on[id]=wanted;else next[key]=wanted;
      await settingsWrite216({pcpRem:next});
      after=await read();
      receipt=same(after,next)?'已保存 · '+field.name:'设置已变化，请重新核对';
    }catch(_){
      try{after=await read()}catch(_){after=null}
    }finally{
      if(v===version){
        busy=false;
        if(current(v,owner))paint(after,receipt);else close();
      }
    }
  }
  for(const [id,key,name] of remFields216){
    const label=document.createElement('label'),el=document.createElement(id==='lead'?'select':'input');
    el.dataset.pref216=id;
    if(id==='lead')for(const n of [5,10,20,30])el.add(new Option(n+' 分钟',n));
    else el.type='checkbox';
    const field={el,key,id,name};
    fields.set(id,field);
    el.addEventListener('change',e=>{
      e.stopPropagation();
      if(!e.isTrusted)return paint(shown,msg.textContent);
      save(field);
    });
    label.append(el,name);section.append(label);
  }
  box.append(toggle,section);
  function close(){
    version++;busy=false;shown=null;section.hidden=true;toggle.setAttribute('aria-expanded','false');
  }
  async function open(id){
    const v=++version,owner=PCP.ugOwner(saveSnapshot);
    section.hidden=false;toggle.setAttribute('aria-expanded','true');
    busy=true;paint(null,'读取设置…');
    let value;
    try{value=await read()}catch(_){}
    if(!current(v,owner)){if(v===version)close();return}
    busy=false;paint(value,value?'':'无法读取设置，请收起后重试');
    const el=value&&fields.get(id)?.el;
    (el||toggle).scrollIntoView({block:'nearest'});
    if(el)el.focus({preventScroll:true});
  }
  toggle.onclick=e=>{if(e.isTrusted){if(section.hidden)open();else close()}};
  box.addEventListener('toggle',()=>{if(!box.open)close()});
  MEMSUB.push(changes=>{
    if(changes.pcpRem&&!busy&&active())paint(PCR.norm(MEM.pcpRem),'设置已更新');
  });
  return open;
}
// The finder may expose a mounted control or ask the game to show a screen.
// Never forward clicks to an action, a planner link or a confirmation.
// Bind only next to a mounted native host. No native input changes or
// synthesized selections. Compute the collection on demand, never on a timer.
function mountCollection216(breed){
  const screen=breed?'screen-pension':'screen-team',selector=breed?'.pen-panel .pen-top':'#pc-grid';
  let anchor,card,toggle,section,field,mode,sort,msg,list,prev,next,refresh,marked;
  let owner,ticket=0,page=0,model,shape,index;
  const rated=()=>!breed&&['base','training','growth'].includes(sort.value);
  const metric=(s,k)=>!s?-Infinity:k==='growth'?s.after-s.now:s[k];
  const available=()=>!dead()&&!paused&&!pureAFK&&!document.hidden;
  const host=()=>available()&&document.querySelector('#'+screen+'.active '+selector);
  const synced=()=>wildFresh()&&!saveSnapshot.lockOnly&&navigator.onLine!==false&&!document.querySelector('#modal-root.open,#evt-pick.open');
  const recycle=new NativeObserver(()=>clearMark());
  function clearMark(){
    if(!marked)return;
    recycle.disconnect();marked.removeAttribute('data-located216');marked=null;
  }
  function clear(){
    ticket++;clearMark();model=index=null;owner=null;page=0;
    if(!card)return;
    section.hidden=true;toggle.setAttribute('aria-expanded','false');
    list.replaceChildren();field.value='';mode.selectedIndex=sort.selectedIndex=0;msg.textContent='';
  }
  function valid(){
    if(!card?.isConnected||anchor!==host()||!synced()||!owner||owner!==PCP.ugOwner(saveSnapshot))return false;
    return true;
  }
  function invalidate(){
    clearMark();list.replaceChildren();model=null;
    msg.textContent='状态变化，请刷新核对';prev.disabled=next.disabled=true;
  }
  function show(){
    if(!model)return;
    if(!valid())return invalidate();
    if(model.snap!==saveSnapshot)return read();
    clearMark();
    const {rows,name,note}=model;
    const order=sort.value,scored=rated();
    if(scored&&!model.scores){
      if(!PCC.passengerData165())return read();
      index??=PCC.scoreIndex(window.PCGIANT_GLOBAL);
      const s=model.snap;
      model.scores=index(s.mons,PCC.shinyCtx(s),true).scores;
    }
    const text=field.value.trim().toLowerCase();
    const scores=model.scores,filter=mode.value;
    // Retain one result per immutable snapshot. Paging only renders six
    // rows. A new search, owner, filter, ordering or save drops that result.
    let hits=model.hits;
    if(!hits||model.text!==text||model.filter!==filter||model.order!==order){
      hits=rows.filter(({m,egg,busy,missing})=>{
        if(text&&![m.i,egg].some(id=>id&&(String(id)===text||name(id).toLowerCase().includes(text))))return false;
        switch(filter){
          case 'free':return !busy;
          case 'missing':return missing;
          case 'shiny':return m.s;
          case 'fav':return m.fav;
          case 'team':return busy==='出战';
          default:return true;
        }
      });
      // Reuse the native grid's unrounded scores. Missing forms stay visible
      // after ranked members, with stable box order for equal values.
      hits.sort((a,b)=>{
        if(scored)return metric(scores.get(b.m.u),order)-metric(scores.get(a.m.u),order)||0;
        if(order==='level')return b.m.l-a.m.l||b.m.r-a.m.r;
        if(order==='rank')return b.m.r-a.m.r||b.m.l-a.m.l;
        if(order==='dex')return a.m.i-b.m.i;
        if(order==='recent')return b.m.c-a.m.c;
        return Number(b.missing)-Number(a.missing)||Number(b.m.s)-Number(a.m.s)||Number(b.m.w==='pension')-Number(a.m.w==='pension')||a.egg-b.egg;
      });
      Object.assign(model,{hits,text,filter,order});
    }
    const last=Math.max(0,Math.ceil(hits.length/6)-1);
    page=Math.min(last,Math.max(0,page));
    prev.disabled=!page;next.disabled=page>=last;
    const hint=scored?'按原格评分估五阶 100 级，保留异色和口味。仅排序。 ':'';
    msg.textContent=note+hint+hits.length+' 只 · '+(page+1)+' / '+(last+1)+' 页';
    list.replaceChildren();
    for(const {m,egg,busy,missing} of hits.slice(page*6,page*6+6)){
      const line=document.createElement('li');
      line.textContent=(m.fav?'★ ':'')+(m.s?'异色 ':'')+name(m.i)+' · '+m.l+'级 '+m.r+'阶 · '+(busy||'空闲');
      if(scored){
        const v=scores.get(m.u);
        line.textContent+=v?' · 潜力 '+v.base.toFixed(1)+' · 培养 '+v.training.toFixed(1)+'% · 评分 '+v.now.toFixed(1)+' → '+v.after.toFixed(1)+'（+'+(v.after-v.now).toFixed(1)+'）':' · 暂无评分';
      }
      if(breed){
        line.textContent+=' → '+name(egg)+'蛋'+(missing?'（缺异色）':'')+([25,26].includes(m.i)?' · 另有特殊皮丘可能':'');
      }else if(m.w==='box'){
        const locate=document.createElement('button');
        locate.type='button';locate.textContent='定位';locate.setAttribute('aria-label','定位 '+name(m.i));
        locate.onclick=e=>{
          if(!e.isTrusted)return;
          if(!valid()||model?.snap!==saveSnapshot)return invalidate();
          clearMark();
          const cells=[...anchor.querySelectorAll('.pc-cell[data-uid]')].filter(n=>n.dataset.uid===String(m.u)&&!n.closest('[data-pcp],[hidden],[inert]')&&n.getClientRects().length);
          if(cells.length!==1){msg.textContent='当前格子不可见或重复，请核对游戏筛选';return}
          marked=cells[0];marked.dataset.located216='1';
          recycle.observe(marked,{attributes:true,attributeFilter:['data-uid']});
          marked.scrollIntoView({block:'nearest',inline:'nearest'});
          msg.textContent='已标出 '+name(m.i)+' · 未更改队伍';
        };
        line.append(locate);
      }
      list.append(line);
    }
  }
  async function read(){
    const id=++ticket;
    clearMark();model=null;list.replaceChildren();prev.disabled=next.disabled=true;
    if(!synced()||!(owner=PCP.ugOwner(saveSnapshot))){msg.textContent='等待前台同步，请刷新';return}
    msg.textContent='正在核对成员…';
    try{
      const [species,evo]=await Promise.all([loadDataOnce('species'),breed?loadDataOnce('evo'):null]);
      if(id!==ticket)return;
      if(!valid())return invalidate();
      if(rated()&&!PCC.passengerData165()){
        const [bloc,evolutions]=await Promise.all(['bloc','evo'].map(loadDataOnce));
        if(id!==ticket)return;
        if(!valid())return invalidate();
        PCC.setData({species,bloc,evo:evolutions});
        if(!PCC.passengerData165())throw Error('no scoring data');
      }
      const snap=saveSnapshot,team=new Set((snap.team||[]).map(String));
      const held=new Set(PCP.raidGuard106(undergroundSnap106(snap)).held.map(String));
      const busy=m=>m.w==='pension'?'寄养':m.w==='candy'?'糖厂':m.w!=='box'?'已派':team.has(String(m.u))?'出战':held.has(String(m.u))?'首领留队':
        snap.linkSide&&typeof m.link89==='boolean'&&m.link89!==(snap.linkSide==='to')?'跨区':'';
      const rows=[],name=i=>species.sp[i]?.n||'#'+i;
      let note='';
      if(breed){
        const book=PCP.familyIndex216(snap,{species,evo},shape);
        shape=book.familyShape;
        const pen=snap.mons.filter(m=>m.w==='pension'),slots=snap.penSlots107;
        const ditto=pen.find(m=>m.i===132)||snap.mons.find(m=>m.i===132&&!busy(m));
        for(const f of book.families.values())for(const m of f.parents){
          const state=busy(m);
          if(!state||state==='寄养')rows.push({m,egg:f.base,missing:!book.seen.has(f.base),busy:state});
        }
        const full=(snap.eggs||[]).length>=(snap.incubators||1);
        const need=slots-pen.length-(ditto?.w==='pension'?0:1);
        note=(!slots?'请同步寄养位':slots<2?'还需第二个寄养位':full?'孵化位已满，先领蛋':!ditto?'缺空闲百变怪':
          '百变怪'+(ditto.w==='pension'?'已寄养':'可配对')+(need<1?'，换入新亲本需腾 '+(1-need)+' 位':''))+' · 手动寄养 · ';
      }else for(const m of snap.mons)rows.push({m,busy:busy(m)});
      model={rows,snap,note,name};show();
    }catch{if(id===ticket)msg.textContent='读取失败，请刷新重试'}
  }
  function mount(){
    const nextHost=host();
    if(anchor===nextHost&&card?.isConnected&&anchor?.parentElement===card.parentElement)return;
    clear();card?.remove();card=null;anchor=nextHost;
    if(!anchor)return;
    card=nativeHint(breed?'parents216':'box216');card.className='collection216';
    card.innerHTML='<button type="button" aria-expanded="false">'+(breed?'补图鉴 · 选亲本':'盒子 · 筛选与定位')+'</button><section hidden>'+
      '<input aria-label="'+(breed?'搜亲本或蛋':'搜盒子')+'" placeholder="名称或编号" maxlength="32">'+
      '<select aria-label="筛选">'+(breed?'<option value="missing">缺异色蛋</option><option value="">全部可用</option>':'<option value="">全部</option><option value="team">出战</option><option value="free">空闲</option><option value="fav">收藏</option>')+'<option value="shiny">异色</option></select>'+
      '<select aria-label="排序">'+(breed?'<option value="prefer">补缺优先</option>':'')+'<option value="level">等级</option><option value="rank">阶数</option><option value="dex">编号</option><option value="recent">最近获得</option>'+(breed?'':'<option value="base">培养潜力</option><option value="training">培养进度</option><option value="growth">满练提升</option>')+'</select>'+
      '<div aria-live="polite"></div><ol></ol><button type="button">上页</button><button type="button">下页</button><button type="button">刷新</button></section>';
    [toggle,section]=card.children;
    [field,mode,sort,msg,list,prev,next,refresh]=section.children;
    if(breed)anchor.after(card);else anchor.before(card);
    card.addEventListener('click',e=>e.stopPropagation());
    toggle.onclick=e=>{
      if(!card?.isConnected||e.currentTarget!==toggle||anchor!==host())return;
      if(!section.hidden)return clear();
      section.hidden=false;toggle.setAttribute('aria-expanded','true');read();
    };
    field.oninput=mode.onchange=()=>{page=0;show()};
    sort.onchange=()=>{page=0;if(model)show();else if(!section.hidden)read()};
    prev.onclick=()=>{page--;show()};next.onclick=()=>{page++;show()};
    refresh.onclick=e=>{if(e.isTrusted)read()};
  }
  watchScreen(screen,mount,selector);
  onWin('pcp-save-ready',()=>{
    if(!owner)return;
    if(owner!==PCP.ugOwner(saveSnapshot))clear();
    else if(model&&model.snap!==saveSnapshot){
      // A battle may publish a new save every second. Keep the reader's
      // position, disallow locating stale rows, and rebuild on the next edit.
      clearMark();
      const text='上次快照 · 刷新或修改筛选以核对最新成员';
      if(msg.textContent!==text)msg.textContent=text;
    }
  });
}
mountCollection216(false);
mountCollection216(true);
// A manual, read-only run of the planner's lv job. Never start a worker
// while rendering the team, and never reuse a response after changing goals.
(function nativeLevel216(){
  const screen='screen-team',anchor=()=>document.querySelector('#screen-team.active #team-slots');
  let host,card,toggle,panel,target,go,stop,msg,list,owner,day,seq=0,job,species,completed;
  function usable(){
    return !dead()&&!paused&&!pureAFK&&!document.hidden&&card?.isConnected&&host===anchor()&&
      !conflict103()&&wildFresh()&&!saveSnapshot.lockOnly&&navigator.onLine!==false&&
      !document.querySelector('#modal-root.open,#evt-pick.open');
  }
  function valid(){
    return usable()&&owner&&owner===PCP.ugOwner(saveSnapshot)&&day===PCP.ugDate()&&!panel.hidden;
  }
  function cancel(note){
    seq++;
    if(job){clearTimeout(job.timer);job.worker?.terminate();job=null}
    completed=null;
    if(!panel)return;
    stop.hidden=true;go.disabled=!target.value;
    list.replaceChildren();msg.textContent=note||'';
  }
  function close(){
    cancel();owner=null;
    if(!panel)return;
    panel.hidden=true;toggle.setAttribute('aria-expanded','false');target.replaceChildren();
  }
  async function open(){
    if(!usable())return;
    owner=PCP.ugOwner(saveSnapshot);day=PCP.ugDate();
    panel.hidden=false;toggle.setAttribute('aria-expanded','true');
    cancel('读取培养目标…');
    const id=seq;
    try{
      const [sp,guide,boss]=await Promise.all(['species','guides','boss'].map(loadDataOnce));
      if(id!==seq)return;
      if(!valid())return close();
      species=sp.sp;
      const seen=new Set(),add=(key,name)=>{
        if(!seen.has(key)){target.add(new Option(name,key));seen.add(key)}
      };
      add('ug:all','地下 · 六区合计');
      for(const [k,label] of Object.entries({flooded:'水淹',volcanic:'火山',crystal:'水晶',dark:'幽暗',ancient:'远古',galleries:'坑道'}))
        add('ug:'+k,'地下 · '+label);
      const supported=new Set(boss.bosses);
      const battle=(id,text)=>{if(supported.has(+id))add('boss:'+id,text+(species[id]?.n||'#'+id))};
      const today=program8();
      if(today?.day===day)for(const id of Object.values(today.bosses||{}))battle(id,'今日 · ');
      for(const x of guide.megaRaids)battle(x.foe,'超级 · ');
      for(const id of Object.keys(guide.legends))battle(id,'传说 · ');
      cancel('比较练满与升阶后再练满的提升，仅试算，不消耗资源');
      window.dispatchEvent(new Event('pcp-panel140'));
    }catch{if(id===seq)cancel('资料未就绪，请收起后重试')}
  }
  function stamp(s){
    const ug=target.value.startsWith('ug:');
    return JSON.stringify([s.seed,s.team,s.linkSide,s.buddy,s.under?.gems,
      ug?PCP.ugRoster(s,day).stamp():[s.dexShiny,s.dexCaught,s.bossNight,s.elite,s.bossWeather?.[target.value.slice(5)],
        s.mons.map(m=>[m.u,m.i,m.w,m.l,m.r,m.s,m.c,m.o,m.b,m.taste,m.link89,m.towerRegion,m._o])]]);
  }
  function finish(task,r){
    if(job!==task)return;
    if(!valid())return close();
    const s=liveUgSnap216(saveSnapshot);
    if(task.key!==stamp(s)||target.value!==task.goal)return cancel('队伍或目标已变化，请重算');
    if(r?.err||r?.budgetLimited||r?.cancelled||r?.limited||r?.meta?.goal!==task.goal||!Array.isArray(r.c))
      return cancel('未完成试算，未采用部分结果');
    const ug=task.goal.startsWith('ug:'),by=new Map(s.mons.map(m=>[m.u,m]));
    if(ug&&!PCP.ugRoster(s,day).matches({tag:'lv|'+task.goal,res:r},'lv|'+task.goal))
      return cancel('地下名单已变化，请重算');
    if(!r.c.every(x=>by.has(x.u)&&Number.isFinite(x.g)&&['level','rank'].includes(x.mode)&&
      (ug?x.kind==='ug':x.kind==='boss'&&Number.isFinite(x.dw)&&Number.isFinite(x.dp))))
      return cancel('成员或收益不完整，请重试');
    cancel();
    completed=task.key;
    const good=r.c.filter(x=>x.g>.0005&&by.get(x.u).w==='box');
    const gain=x=>ug?(x.why||'预计 +'+x.g.toFixed(1)+' 层'):x.dw>.005?
      '预计胜率 +'+(x.dw*100).toFixed(1)+' 个百分点':'估算战力 +'+(x.dp*100).toFixed(1)+'%';
    for(const x of good){
      const m=by.get(x.u),row=document.createElement('li');
      const step=x.mode==='rank'?'升到五阶并重新练满':'练到 100 级';
      let price='';
      if(x.mode==='rank'){
        const tier=PCC.gemTier(m.i),need=15-m.r*(m.r+1)/2;
        if(!Number.isInteger(tier)||!s.under?.gems||!species[m.i]?.t?.length)price=' · 宝石待同步';
        else{
          // Alternatives are priced independently. reserveRanks spends from
          // its argument, so even a simulation must receive its own copy.
          const budget=PCC.reserveRanks(m,{...s.under.gems},{species:{sp:species}});
          price=' · '+['普通','少见','稀有','传说','至尊'][tier]+'宝石需 '+need+'，缺 '+budget.missing;
        }
      }
      row.textContent=(species[m.i]?.n||'#'+m.i)+(m.s?' ✨':'')+' · '+m.r+' 阶 '+m.l+' 级 → '+step+' · '+gain(x)+price;
      list.append(row);
    }
    msg.textContent=(good.length?'按单只增益排序 · '+good.length+' 只':'未找到有明显提升的可用成员')+
      (ug?' · 各洞独立试算，非十趟总收益':' · 六人培养试算，非十二人实战')+' · 库存按单只计算，请核对等级上限';
  }
  async function run(){
    if(job||go.disabled)return;
    if(!valid())return close();
    const s=liveUgSnap216(saveSnapshot),goal=target.value;
    if(goal.startsWith('ug:')&&!PCP.ugRoster(s,day).current)return cancel('请先打开地下通道同步今天的记录');
    cancel('正在比较练级和升阶…');go.disabled=true;stop.hidden=false;
    const task=job={id:seq,key:stamp(s),goal},tag='lv|'+goal,deadline=Date.now()+28500;
    const fail=()=>{if(job===task)cancel('试算未完成，请重试')};
    task.timer=setTimeout(fail,28500);
    try{
      const worker=await createPCPWorker('worker.js');
      if(job!==task){worker.terminate();return}
      task.worker=worker;
      if(!valid())return close();
      worker.onerror=fail;
      worker.onmessage=({data:d})=>{
        if(job!==task)return;
        if(d.t==='fail'||Date.now()>=deadline)return fail();
        if(d.t==='done'&&d.tag===tag&&d.gen===task.id)finish(task,d.res);
      };
      worker.postMessage({t:'run',base:B.runtime.getURL('data/'),snap:s,gen:task.id,deadline,
        ver:B.runtime.getManifest().version,jobs:[{tag,job:{k:'lv',goal}}]});
    }catch{fail()}
  }
  function mount(){
    const next=!dead()&&!paused&&!pureAFK&&!document.hidden&&anchor();
    if(next===host&&card?.isConnected&&host.parentElement===card.parentElement)return;
    close();card?.remove();host=next;
    if(!host)return;
    card=nativeHint('improve216');card.className='collection216';
    card.innerHTML='<button type="button" aria-expanded="false">练级与升阶顺序</button><section hidden>'+
      '<select aria-label="培养目标"></select><button type="button" disabled>试算提升</button>'+
      '<button type="button" hidden>停止试算</button><ol></ol><div aria-live="polite"></div></section>';
    [toggle,panel]=card.children;
    [target,go,stop,list,msg]=panel.children;
    host.after(card);
    card.addEventListener('click',e=>e.stopPropagation());
    toggle.onclick=e=>{if(e.currentTarget===toggle)panel.hidden?open():close()};
    target.onchange=e=>{if(e.currentTarget===target)cancel('已改目标，请重新试算')};
    go.onclick=e=>{if(e.isTrusted&&e.currentTarget===go)run()};
    stop.onclick=e=>{if(e.isTrusted&&e.currentTarget===stop)cancel('已停止试算')};
  }
  watchScreen(screen,mount,'#team-slots');
  onWin('pcp-save-ready',()=>{
    if(!owner)return;
    if(!valid())return close();
    const key=job?.key||completed;
    if(key&&key!==stamp(liveUgSnap216(saveSnapshot)))cancel('成员或派遣变化，请重算');
  });
})();


// Keep diagnostics local. Reconcile a late capture by exact wild sequence and
// form, never by a battle ending, species alone, or a traded shiny.
function mountResults216(box,anchor,blocked){
  const toggle=document.createElement('button'),panel=document.createElement('section');
  toggle.type='button';toggle.textContent='狙击战报';toggle.className='bookToggle216';
  toggle.setAttribute('aria-controls','pcp-book216');toggle.setAttribute('aria-expanded','false');
  panel.id='pcp-book216';panel.hidden=true;
  panel.innerHTML='<label>结果 <select><option value="">全部记录</option><option value="caught">已捕获</option><option value="uncaught">遇到未捕获</option><option value="pending">待确认</option><option value="missed">错过或解除</option></select></label> <button type="button">刷新</button><div aria-live="polite"></div><ol></ol>';
  anchor.after(toggle,panel);
  const select=panel.querySelector('select'),retry=panel.querySelector('button'),msg=panel.querySelector('div'),list=panel.querySelector('ol');
  const labels=new Map(Array.from(select.options,o=>[o.value,o.text]));
  const stamp=t=>Number.isFinite(t)&&t>0&&t<=8.64e15-28800000?new Date(t+28800000).toISOString().slice(5,19).replace('T',' '):'';
  let ticket=0,owner,rows=[],species,extra='';
  const name=id=>species?.sp?.[id]?.n||'#'+id;
  function reset(){
    ticket++;owner=null;rows=[];extra='';list.replaceChildren();msg.textContent='';
  }
  function close(){
    reset();select.value='';panel.hidden=true;toggle.setAttribute('aria-expanded','false');
  }
  // Only export a single reviewed entry. Never serialize a storage object,
  // free text, trainer identity, absolute timestamp or global encounter count.
  function diagnostic(line,r,d){
    const details=document.createElement('details');
    details.innerHTML='<summary>本地诊断</summary><textarea readonly rows="4" aria-label="本条诊断预览"></textarea>'+
      '<button type="button">复制本条</button> <small role="status"></small>';
    const [,preview,copy,status]=details.children;
    const num=n=>Number.isSafeInteger(n)&&n>=0&&n<=999999?n:'?';
    const steps=Array.isArray(d.steps)?d.steps.slice(-24):[];
    const text=['狙击 · '+labels.get(r.status)+' · 目标 '+num(r.id)+' · 实出 '+num(d.actualId),
      '目标章节 '+num(d.target)+' · 战斗章节 '+num(d.encounterCh)+' · 节点 '+num(d.encounterNode),
      ...steps.map((x,i)=>[i+1,'章节 '+num(x?.ch),'节点 '+num(x?.node),x?.hidden===true?'后台':'',x?.reset===true?'重置':''].filter(Boolean).join(' · '))].join('\n');
    preview.value=text;
    const id=ticket;
    const current=()=>id===ticket&&list.contains(line)&&details.open&&valid();
    copy.onclick=async e=>{
      if(!e.isTrusted||copy.disabled||!current())return;
      copy.disabled=true;status.textContent='正在复制';
      try{
        await navigator.clipboard.writeText(text);
        if(current())status.textContent='已复制本条';
      }catch{
        if(current()){
          status.textContent='请长按预览手动复制';
          preview.focus({preventScroll:true});preview.select();
        }
      }finally{copy.disabled=false;if(!details.open)status.textContent=''}
    };
    line.append(details);
  }
  function paint(){
    const counts=new Map();
    for(const r of rows)counts.set(r.status,(counts.get(r.status)||0)+1);
    const hits=rows.filter(r=>!select.value||r.status===select.value);
    msg.textContent=(rows.length?'北京时 · '+hits.length+'/'+rows.length+' 条 · '+[...counts].map(([k,n])=>labels.get(k)+' '+n).join(' · '):'暂无狙击记录')+extra;
    list.replaceChildren();
    for(const r of hits){
      const line=document.createElement('li');
      line.textContent=labels.get(r.status)+' · '+name(r.id)+' #'+r.at+'\n'+stamp(r.when)+' '+String(r.place||'').slice(0,90)+(r.part>0?' 第 '+Number(r.part)+' 段':'');
      if(r.status!=='caught'&&r.reason)line.textContent+='\n'+String(r.reason).slice(0,200);
      const d=r.report;
      if(d?.actualId>0)line.textContent+='\n实出 '+name(Number(d.actualId));
      if(Array.isArray(d?.steps)&&d.steps.length){
        const b=document.createElement('button'),trail=document.createElement('div');
        b.type='button';b.textContent='看经过';b.setAttribute('aria-expanded','false');
        trail.hidden=true;
        b.onclick=e=>{
          if(!e.isTrusted||!valid())return;
          if(!trail.textContent)trail.textContent=d.steps.slice(-24).map(x=>stamp(x?.when)+' #'+Number(x?.n)+(x?.hidden?' 后台':'')+(x?.reset?' 重置':'')+' '+String(x?.text||'').slice(0,96)).join('\n');
          trail.hidden=!trail.hidden;b.setAttribute('aria-expanded',String(!trail.hidden));b.textContent=trail.hidden?'看经过':'收起经过';
        };
        line.append(b,trail);
      }
      if(d&&typeof d==='object')diagnostic(line,r,d);
      list.append(line);
    }
  }
  function valid(){
    if(panel.hidden||!box.open||!box.isConnected)return false;
    if(!owner||owner!==PCP.ugOwner(saveSnapshot)||blocked()){close();return false}
    return true;
  }
  async function open(){
    const why=blocked(),account=PCP.ugOwner(saveSnapshot);
    reset();panel.hidden=false;toggle.setAttribute('aria-expanded','true');
    if(why||!account){msg.textContent=why||'等待同步';return}
    const id=ticket,key='pcpSnipeLog_'+account;
    owner=account;msg.textContent='核对捕获记录…';select.disabled=true;
    try{
      const [data,sp]=await Promise.all([resultWrites.then(()=>settingsRead216(key)),loadDataOnce('species')]);
      if(id!==ticket||!valid())return;
      const log=data[key]??[];
      if(!Array.isArray(log))throw Error('log');
      species=sp;
      const held=new Set(),known=new Set();
      for(const m of saveSnapshot.mons||[])if(m.s&&!m.o&&!m.ot&&Number.isSafeInteger(m.wk)&&m.wk>=0)held.add(m.wk+'/'+m.i);
      for(const r of log){
        if(!Number.isSafeInteger(r?.id)||r.id<=0||!Number.isSafeInteger(r.at)||r.at<0||!stamp(r.when))continue;
        const k=r.at+'/'+r.id;
        if(known.has(k))continue;
        known.add(k);
        const status=held.has(k)?'caught':r.status&&labels.has(r.status)?r.status:'pending';
        rows.push({...r,status});
        if(rows.length===50)break;
      }
      let newest=-1;
      for(const k of held)if(!known.has(k)){
        const [at,i]=k.split('/');
        if(+at>newest){newest=+at;extra=' · 记录外持有 '+name(i)+' #'+at}
      }
      rows.sort((a,b)=>b.when-a.when);
      select.disabled=false;paint();
    }catch{
      if(id===ticket&&valid())msg.textContent='读取失败，请点刷新重试';
    }
  }
  const reveal=()=>{open();toggle.focus({preventScroll:true});toggle.scrollIntoView({block:'nearest'})};
  toggle.onclick=e=>{if(e.isTrusted)panel.hidden?reveal():close()};
  retry.onclick=e=>{if(e.isTrusted)open()};
  select.onchange=()=>{if(valid())paint()};
  box.addEventListener('toggle',()=>{if(!box.open)close()});
  onWin('pcp-save-ready',()=>{
    if(panel.hidden||!owner)return;
    if(owner!==PCP.ugOwner(saveSnapshot))close();
    else if(!select.disabled&&!msg.textContent.includes('上次快照'))msg.textContent+=' · 上次快照，请刷新核对';
  });
  return reveal;
}
// Keep the national collection and the exact underground forms separate.
// This panel shares the planner's index and the map editor's queue receipts.
function mountGaps216(bar,closeReview){
  const link=bar.querySelector('[data-route2113="dex:gaps"]')||document.createElement('button'),panel=nativeHint('gaps216');
  link.type='button';link.className='btn ghost';link.textContent='图鉴缺口';link.dataset.gaps216='open';link.dataset.local2113='';
  link.setAttribute('aria-expanded','false');
  panel.className='collection216 gaps216';panel.hidden=true;
  panel.innerHTML='<strong>图鉴缺口</strong><button type="button">收起</button>'+
    '<input type="search" aria-label="搜索种类" placeholder="名称或编号" maxlength="32">'+
    '<select aria-label="收集目标"><option value="normal">图鉴登记</option><option value="shiny">异色登记</option>'+
    '<option value="held">普通个体</option><option value="spark">异色个体</option><option value="both">两色齐全</option></select>'+
    '<select aria-label="地区"><option value="">全部地区</option></select>'+
    '<select aria-label="范围"><option value="all">全国编号</option><option value="priority">地下终极队</option></select>'+
    '<select aria-label="进度"><option value="missing">未完成</option><option value="done">已完成</option></select>'+
    '<button type="button">刷新名单</button><div role="status" aria-live="polite"></div>'+
    '<small>只读核对登记和持有。指定闪光后会按原设置自动狙击，可能用果，有封号风险。</small>'+
    '<ol></ol><button type="button">上一页</button><span></span><button type="button">下一页</button>';
  const [title,fold,query,mode,region,scope,state,refresh,note,warn,out,prev,page,next]=panel.children;
  let rev=0,owner,data,model,source,cursor=0,busy=false;
  const active=()=>!panel.hidden&&bar.isConnected&&bar.parentElement?.matches('#screen-map.active')&&!dead()&&!paused&&!pureAFK&&!document.hidden;
  const current=v=>active()&&rev===v&&owner===JSON.stringify(saveSnapshot?.seed);
  function close(){
    ++rev;source=model=owner=null;panel.hidden=true;busy=false;out.replaceChildren();
    link.setAttribute('aria-expanded','false');
  }
  function render(receipt=''){
    if(!model||!active())return;
    if(!current(rev))return close();
    const priority=scope.value==='priority',key=mode.value,done=state.value==='done';
    const exact=priority&&!!model.exact[key],sets=exact?model.exact:model.sets;
    const term=query.value.trim().replace(/^#/,'');
    const name=id=>data.species.sp[id]?.n||'#'+id;
    const all=(exact?model.goals:model.all).filter(x=>(!region.value||x.key===region.value)&&(!priority||x.zone)&&
      (!term||String(x.id)===term||name(x.id).includes(term)));
    const rows=all.filter(x=>sets[key].has(x.id)===done).sort((a,b)=>Number(!!b.zone)-Number(!!a.zone)||a.id-b.id);
    const pages=Math.max(1,Math.ceil(rows.length/12));
    cursor=Math.max(0,Math.min(cursor,pages-1));
    prev.disabled=!cursor;next.disabled=cursor===pages-1;
    page.textContent=' '+(cursor+1)+' / '+pages+' ';
    title.textContent=(exact?'按所需形态':'按全国编号')+' · '+(done?'已完成 ':'缺 ')+rows.length+' / '+all.length;
    note.textContent=receipt||(source!==saveSnapshot?'上次快照，请刷新名单':rows.length?'':'没有匹配的种类');
    const q=wildLockQueue,wishes=q?.wishes?.filter(w=>w.owner===owner)||[];
    const frag=document.createDocumentFragment();
    for(const {id,zone,region:area} of rows.slice(cursor*12,cursor*12+12)){
      const item=document.createElement('li');item.dataset.species216=id;
      const gap=key==='both'&&!done?(sets.held.has(id)?'缺异色':sets.spark.has(id)?'缺普通':'两色都缺'):'';
      item.textContent=['#'+id+' '+name(id),area,gap,zone].filter(Boolean).join(' · ');
      const wish=wishes.find(w=>w.id===id);
      const supported=PCP.huntIds.includes(id),gate=supported?PCP.huntGate(source,id):'';
      if(wish||supported&&!gate){
        const action=document.createElement('button');action.type='button';action.disabled=busy;
        action.textContent=wish?'取消目标':'指定闪光';
        action.onclick=async e=>{
          e.stopPropagation();
          if(!e.isTrusted||busy||!current(rev)||!out.contains(item))return;
          const why=queueBlock216();
          if(why||q!==wildLockQueue){note.textContent=why||'队列有变化，请刷新名单';return}
          const v=rev,top=out.scrollTop;
          busy=true;note.textContent='核对预约…';
          const valid=()=>current(v)&&out.contains(item);
          const reply=await editQueue216(wish?'remove':'add',wish,id,owner,q,valid);
          if(!current(v))return;
          busy=false;
          if(!valid())return render('列表已变化，请核对队列');
          render(reply);out.scrollTop=top;
        };
        item.append(action);
      }else if(gate)item.append(' · '+gate);
      frag.append(item);
    }
    out.replaceChildren(frag);
  }
  async function show(){
    if(!active())return close();
    const v=++rev;
    owner=JSON.stringify(saveSnapshot?.seed);
    busy=false;source=model=null;out.replaceChildren();title.textContent='图鉴缺口';page.textContent='';
    prev.disabled=next.disabled=true;
    const why=queueBlock216();if(why){note.textContent=why;return}
    note.textContent='核对登记与个体…';
    try{
      const [species,ugUlt]=await Promise.all(['species','ug-ult'].map(loadDataOnce));
      if(!current(v))return;
      const block=queueBlock216();if(block){note.textContent=block;return}
      data={species,ugUlt};
      if(region.options.length===1)for(const [key,r] of Object.entries(species.regions))region.add(new Option(r.zh,key));
      source=saveSnapshot;
      model=PCP.collection216(source,data,globalThis.PCP_NAMES?.biome||{flooded:'水淹',volcanic:'火山',crystal:'水晶',dark:'幽暗',ancient:'远古',galleries:'坑道'});
      render();
    }catch(_){if(current(v))note.textContent='名单读取失败，请刷新重试'}
  }
  for(const el of [query,mode,region,scope,state])el.addEventListener(el===query?'input':'change',()=>{
    cursor=0;render();out.scrollTop=0;
  });
  prev.onclick=()=>{cursor--;render();out.scrollTop=0};
  next.onclick=()=>{cursor++;render();out.scrollTop=0};
  fold.onclick=close;refresh.onclick=e=>{if(e.isTrusted&&!busy)show()};
  link.onclick=e=>{
    e.stopPropagation();
    if(!panel.hidden)return close();
    if(!bar.parentElement?.matches('#screen-map.active'))return;
    closeReview();panel.hidden=false;link.setAttribute('aria-expanded','true');show();
  };
  onWin('pcp-save-ready',()=>{
    if(panel.hidden)return;
    if(!current(rev)){query.value='';cursor=0;return close()}
    if(model&&source!==saveSnapshot&&!busy&&!note.textContent)note.textContent='上次快照，请刷新名单';
  });
  bar.append(link,panel);return close;
}
// A single local comparison at a time. The planner's workers are invoked only
// by an explicit simulation click. Applying a lineup needs a separate click.
mountBattle216=function(bar,screen){
  const mainTeam=screen==='team',map=screen==='map',regions={kanto:'关都',johto:'城都',hoenn:'丰缘',sinnoh:'神奥',unova:'合众',kalos:'卡洛斯'};
  const controls=new Map(),panel=nativeHint('review216');
  panel.className='collection216 review216';panel.hidden=true;
  panel.innerHTML='<strong></strong><select aria-label="模拟目标"></select><select aria-label="比较条件"></select>'+
    '<button type="button">试算</button><button type="button" hidden>停止试算</button><button type="button">收起</button>'+
    '<div aria-live="polite"></div><ol></ol><small></small>';
  const [heading,target,mode,go,stop,fold,msg,out,detail]=panel.children;
  const policy=document.createElement('select');
  policy.setAttribute('aria-label','自动换人策略');policy.hidden=true;mode.after(policy);
  const mine=document.createElement('button');
  mine.hidden=true;mine.type='button';mine.textContent='仅可组队的异色车头';
  mine.onclick=e=>{
    if(!e.isTrusted||kind!=='carry'||!available())return;
    mine.setAttribute('aria-pressed',String(mine.getAttribute('aria-pressed')!=='true'));
    carry();
  };
  policy.after(mine);
  const fill=document.createElement('button');
  fill.type='button';fill.hidden=true;fill.textContent=mainTeam?'放入主线队':'放入联盟队';go.after(fill);
  let kind='',owner,serial=0,job,data,choices,last,placement,placing;
  const species=id=>data?.species.sp[id]?.n||'#'+id;
  const pct=x=>x===1?'100%':x>0&&x<.001?'<0.1%':x<1&&x>.999?'>99.9%':x<.8&&x>=.7995?'<80%':(x*100).toFixed(1)+'%';
  const active=()=>!document.hidden&&!pureAFK&&!paused&&!dead()&&bar.isConnected&&bar.parentElement?.matches('#screen-'+screen+'.active');
  function available(){
    return active()&&wildFresh()&&!saveSnapshot.lockOnly&&navigator.onLine!==false&&owner&&owner===PCP.ugOwner(saveSnapshot)&&
      !document.querySelector('#modal-root.open,#evt-pick.open');
  }
  function cancel(reason=''){
    serial++;
    if(job){clearTimeout(job.timer);job.worker?.terminate();job=null}
    last=placement=placing=null;fill.hidden=true;fill.disabled=false;
    stop.textContent='停止试算';target.disabled=mode.disabled=false;
    out.replaceChildren();msg.textContent=reason;detail.textContent='';
    go.hidden=kind==='giant'||kind==='carry';stop.hidden=true;
  }
  function close(){
    cancel();panel.hidden=true;owner=null;kind='';choices=null;
    target.replaceChildren();mode.replaceChildren();policy.hidden=mine.hidden=true;
    mine.setAttribute('aria-pressed','false');
    for(const b of controls.values())b.setAttribute('aria-expanded','false');
  }
  const options=(select,pairs)=>select.replaceChildren(...pairs.map(([value,text])=>new Option(text,value)));
  function line(text){
    const li=document.createElement('li');li.textContent=text;out.append(li);
  }
  function carry(){
    cancel();
    if(!available()){msg.textContent='请先恢复前台同步';return}
    const report=PCFarm150.switchReport216(+target.value,+mode.value);
    if(!report){msg.textContent='历史回放不完整，无法比较';return}
    const {line:format}=report,selected=policy.value;
    const only=mine.getAttribute('aria-pressed')==='true';
    mine.textContent=only?'显示全部车头':'仅可组队的异色车头';
    const names=only?PCFarm150.availableLeads216(undergroundSnap106(saveSnapshot)):null;
    const usable=rows=>names?rows.filter(row=>names.has(row[0])):rows;
    const groups=report.groups.map(usable),all=usable(report.all);
    const list=selected==='all'?all:groups[+selected];
    const from=saveSnapshot?.story?.unlocked;
    const note=Number.isInteger(from)&&report.ch>from?'尚未解锁 · ':'';
    msg.textContent=note+(only?'按当前队伍筛选 · ':'')+(list.length?'首选 '+format(list[0]):only?'没有可组队且全胜未倒的满级五阶异色车头':'没有全胜且车头未倒下的组合');
    list.slice(0,10).forEach((row,i)=>line((i+1)+' · '+format(row)));
    const summary=groups.map((rows,i)=>['关','开','前关后开'][i]+'首位 '+(rows[0]?format(rows[0]):'无')).join(' / ');
    detail.textContent=summary+'。历史模拟，13 车头各 32 趟，固定 5 名 50 级乘客，不代表持有。前关后开为每趟先关，同场三回合未结束再开至本趟结束。币按现金和原表卖款折算，未扣保护库存，未复投。未改游戏设置。';
    out.scrollTop=0;
  }
  function giant(){
    cancel();
    if(!available()){msg.textContent='请先恢复前台同步';return}
    const s=saveSnapshot,k=Number(mode.value),only=target.value==='mine';
    const held=new Set(PCP.raidGuard106(undergroundSnap106(s)).held.map(String));
    const owned=new Set(s.mons.filter(m=>m.s&&m.l===100&&m.r===5&&m.w==='box'&&!held.has(String(m.u))&&
      !(s.linkSide&&typeof m.link89==='boolean'&&m.link89!==(s.linkSide==='to'))).map(m=>m.i));
    const list=PCC.carryResults216.filter(row=>!only||owned.has(row[0])).sort((a,b)=>b[k]-a[k]);
    msg.textContent=list.length?'每位乘客经验/时 · 通关趟数 · '+(k===1?'不吃果':'吃榴石果'):'没有匹配的空闲满级五阶异色车头';
    for(const row of list.slice(0,10)){
      line((owned.has(row[0])?'已持有 · ':'')+species(row[0])+' · '+(row[k]/10000).toFixed(1)+' 万 · '+row[k+2]+'/160 · 吃果变化 '+((row[2]/row[1]-1)*100).toFixed(2)+'%');
    }
    detail.textContent='0.6.232 历史模拟 · 23 个候选，异色满培养、满图鉴，晴天白昼，4 倍速，自动换人关。仅参考，未用果。';
  }
  function setTier(){
    const r=target.value,n=saveSnapshot.league89?.tiers?.[r]||0;
    options(mode,[1,2,3,4,5].map(t=>[t,'精英 '+t+(t===n+1?' · 下一档':t<=n?' · 已通关':' · 预览')]));
    mode.value=String(Math.min(5,n+1));
  }
  async function open(next){
    closeGaps?.();close();kind=next;panel.hidden=false;owner=PCP.ugOwner(saveSnapshot);
    const b=controls.get(next);b.setAttribute('aria-expanded','true');
    heading.textContent=b.textContent;go.hidden=next==='giant'||next==='carry';go.disabled=true;
    if(!available()){msg.textContent='请先恢复前台同步，再重新展开';return}
    if(next==='carry'){
      const {selected,labels}=PCFarm150.switchIndex216(Date.now(),saveSnapshot.story?.chapter);
      options(target,labels.map((text,i)=>[i,text]));target.value=String(selected);
      options(mode,[[0,'乘客经验＋经验糖'],[1,'现金＋模拟卖款折币']]);
      options(policy,[['all','三种策略择优'],[0,'全程关闭'],[1,'全程开启'],[2,'前关后开']]);
      policy.hidden=mine.hidden=false;carry();return;
    }
    const id=serial;msg.textContent='正在读取资料…';
    try{
      const [species,story,live]=await Promise.all([loadDataOnce('species'),next!=='giant'&&loadDataOnce('story'),next==='story'&&loadDataOnce('live')]);
      if(serial!==id)return;
      if(!available())return close();
      data={species,story,live};
      if(kind==='giant'){
        options(target,[['all','全部车头'],['mine','已持有且可用']]);
        options(mode,[[1,'不吃果'],[2,'吃榴石果']]);giant();return;
      }
      if(kind==='league'){
        options(target,Object.entries(regions));
        const here=bar.parentElement.querySelector('.rg.open.active[data-rg]')?.dataset.rg;
        const state=saveSnapshot.league89;
        target.value=Object.hasOwn(regions,here)?here:state?.active||Object.keys(regions).find(r=>!(state?.tiers?.[r]>=5))||'kanto';
        setTier();
      }else{
        choices=PCP.storyTargets(story,saveSnapshot,live);
        if(!choices.length){msg.textContent='没有可模拟的道馆或联盟目标';return}
        options(target,choices.map(x=>[x.key,(x.current?'当前 · ':x.cleared?'已过 · ':'')+x.label]));
        target.value=(choices.find(x=>x.current)||choices.find(x=>!x.cleared)||choices[0]).key;
        options(mode,[['team','合练 · 80%'],['solo','单练 · 80%']]);
      }
      go.disabled=false;msg.textContent='按现有禁用技能试算，保留游戏确认';
    }catch{if(serial===id)msg.textContent='资料未就绪，请收起后重试'}
    finally{
      // Reflow once after the controls have their actual labels and widths.
      if(serial===id&&active()&&!panel.hidden)window.dispatchEvent(new Event('pcp-panel140'));
    }
  }
  function signature(s,filling=false){
    return JSON.stringify([s.seed,mainTeam&&filling?null:s.team,mainTeam&&s.story?.chapter,mainTeam&&s.story?.paid,
      s.autoSwitch,s.bossNight,s.league89,!filling&&s.eventTeams?.['league:'+target.value],
      s.dexShiny,s.dexCaught,s.linkSide,s.towerInput?.to,s.travelTo,s.story?.unlocked,s.story?.badges,s.buddy,s.training?.autoSwitch,
      s.mons.map(m=>[m.u,m.i,m.w,m.l,m.r,m.s,m.b,m.taste,m.link89,m.towerRegion])]);
  }
  function finish(task,result){
    if(job!==task||task.id!==serial)return;
    if(!available()||signature(saveSnapshot)!==task.key){cancel('队伍或进度变化，请重新试算');return}
    cancel();
    if(!result||result.err||result.limited||result.budgetLimited||result.cancelled){msg.textContent='未能完成试算，请核对队伍后重试';return}
    const s=saveSnapshot,league=kind==='league',uids=league?result.team:result.recOrder;
    const pool=league?s.mons.filter(m=>m.w==='box'&&(!s.league89?.link||((target.value===s.league89.link)===!!m.link89))):PCC.storyRoster(s,true).pool;
    const byId=new Map(pool.map(m=>[m.u,m])),team=Array.isArray(uids)?uids.map(u=>byId.get(u)):[];
    if(!team.length||team.length>6||team.some(m=>!m)||!PCC.teamLegal(team,league?PCC.BOSSRULE.league:PCC.BOSSRULE.plain)){
      msg.textContent='阵容不完整或有成员不可用，请重新试算';return;
    }
    let levels;
    if(league){
      if(team.length!==6||!Number.isFinite(result.win)||result.rows?.length!==task.rounds||!result.rows.every(r=>Number.isFinite(r.win))){
        msg.textContent='联盟连战结果不完整，请重试';return;
      }
      const weak=result.rows.reduce((a,b)=>a.win<=b.win?a:b);
      msg.textContent='整轮 '+pct(result.win)+' · 最弱场 '+weak.name+' '+pct(weak.win);
      const region=target.value,tier=+mode.value;
      const allowed=!s.league89?.active&&tier===1+s.league89?.tiers?.[region]&&tier<=5&&new Set(team.map(m=>String(m.u))).size===6;
      if(allowed){
        placement={team,region,tier,day:PCP.ugDate(),key:signature(s,true)};
        fill.hidden=false;
      }
      detail.textContent=(allowed?'下一档可配队，开战需手动确认':'仅模拟，手动编队')+' · '+result.rows.map(r=>r.name+' '+pct(r.win)).join(' / ');
    }else{
      const g=result.recLevel;
      if(result.storyModel!==13||result.gate!==.8||result.soloOnly!==(mode.value==='solo')||
         result.recTeam?.length!==team.length||team.some((m,i)=>m.i!==result.recTeam[i]?.i||m.u!==result.recTeam[i]?.u)||
         !Number.isFinite(result.baseWin)||!Number.isFinite(result.recWin)||!g){
        msg.textContent='推荐队伍未通过复核，请重试';return;
      }
      const ok=g.reachable&&g.verified?.win>=.8&&g.atWin>=.8&&g.levels?.length===team.length&&
        g.levels.every((level,i)=>Number.isInteger(level)&&level>=team[i].l&&level<=100);
      if(ok)levels=g.levels;
      msg.textContent='现队 '+pct(result.baseWin)+' · 推荐当前 '+pct(result.recWin)+(ok?' · 达标复核 '+pct(g.verified.win):' · 未确认达到 80%');
      const option=choices.find(x=>x.key===target.value);
      const allowed=mainTeam&&option?.unlocked&&!option.league&&team.length===6&&new Set(uids.map(String)).size===6&&
        !teamBlock216(s)&&ok&&levels.every((l,i)=>l===team[i].l)&&result.recWin>=.8&&result.recWin<=1;
      if(allowed){
        placement={team,target:target.value,mode:mode.value,day:PCP.ugDate(),before:s.team.slice(),key:signature(s,true)};
        fill.hidden=false;
      }
      const why=allowed?'可手动放入六人，包含车头，不开战':mainTeam?'仅已解锁道馆、当前胜率达 80% 且两队完整可换':'到队伍页点「主线配队」试算并确认';
      detail.textContent=(result.autoSwitch?'自动换人开':'自动换人关')+' · '+why;
    }
    for(const [i,m] of team.entries())line((i+1)+' · '+species(m.i)+' '+m.l+'级'+(levels?.[i]>m.l?' → '+levels[i]+'级':'')+(m.b?.length?' · 禁用 '+m.b.length+' 招':''));
    last=task.key;
  }
  async function run(){
    if(job||go.disabled||!['story','league'].includes(kind))return;
    cancel();
    if(!available()){msg.textContent='请恢复前台同步后重试';return}
    const s=saveSnapshot,league=kind==='league',region=target.value,tier=+mode.value;
    const task=job={id:serial,key:signature(s)};
    go.hidden=true;stop.hidden=false;msg.textContent='试算中，可停止';
    const fail=reason=>{if(job===task)cancel(reason)};
    const ms=league?26000:28500,deadline=Date.now()+ms;
    task.timer=setTimeout(()=>fail('试算超时，未采用暂存结果'),ms);
    try{
      const w=await createPCPWorker('worker.js',true);
      if(job!==task){w.terminate();return}
      task.worker=w;
      if(!available()||Date.now()>=deadline||signature(saveSnapshot)!==task.key)return fail('状态变化，请重试');
      const base=B.runtime.getURL('data/');
      w.onerror=()=>fail('试算中断，请重试');
      w.onmessage=({data:d})=>{
        if(job!==task)return;
        if(Date.now()>=deadline)return fail('试算超时，未采用暂存结果');
        if(d.t==='fail'||d.error)return fail('试算未完成，请核对可用队伍');
        if(league&&d.result)finish(task,d.result);
        if(!league&&d.t==='done'&&d.gen===task.id&&d.tag==='story|'+region)finish(task,d.res);
      };
      if(league){
        const gyms=data.story.chapters.filter(c=>c.league&&c.reg===region).flatMap(c=>c.gyms);
        task.rounds=gyms.length;
        w.postMessage({t:'league89',snap:s,gyms,tier,region,base});
      }else{
        const x=choices.find(row=>row.key===region);
        const request={k:'story',solo:mode.value==='solo',tid:x.key,label:x.label,target:x.target,gate:.8};
        w.postMessage({t:'run',base,snap:s,ver:B.runtime.getManifest().version,gen:task.id,deadline,jobs:[{tag:'story|'+x.key,job:request}]});
      }
    }catch{fail('无法启动试算，请重试')}
  }
  fill.onclick=async e=>{
    e.stopPropagation();
    if(!e.isTrusted||e.detail>1||placing||!placement||fill.hidden||fill.disabled)return;
    if(mainTeam?kind!=='story'||!placeStory216:kind!=='league'||!placeLeague216)return;
    if(!available()||signature(saveSnapshot)!==last)return cancel('队伍或进度变化，请重新试算');
    const plan=placing=placement;
    const valid=s=>placing===plan&&active()&&(mainTeam?target.value===plan.target&&mode.value===plan.mode:
      target.value===plan.region&&+mode.value===plan.tier)&&
      plan.day===PCP.ugDate()&&(!s||owner===PCP.ugOwner(s)&&signature(s,true)===plan.key);
    const blocked=(settling,checkAdventure)=>{
      if(!valid()||!document.querySelector('#screen-team.active #team-slots'))return '队伍页或目标变化，请重新试算';
      if(conflict103())return conflictMsg103;
      if(!tabOwner.tick())return '其他标签页正在控制游戏';
      if(pilot7?.on||pilotBusy7)return '请先暂停轮班，再确认主线队伍';
      if(pilot7?.interrupted&&pilot7.pendingTeam216)return '轮班换队待核对，请先确认队伍并结束本轮';
      if(pending105||travellingHome105||stoneBusy106())return '正在重置、返程或刷石，请先停止或等待完成';
      if(wildLock||hunt||wildNav||huntBusy)return '闪光狙击正在占用队伍，请在地图核对预约和自动补闪';
      if(pureAFK||window.__pcpFlow108?.blocked()||document.querySelector('#modal-root.open,#evt-pick.open'))
        return '请先恢复前台并处理游戏弹窗';
      const s=snapshot20();
      if(!s||!wildFresh())return settling?'':'等待队伍同步后重试';
      const adv=parsedSave()?.adv;
      return checkAdventure(adv)||(adv.battle?'请先退出战斗':'')||teamBlock216(s)||(!valid(s)?'队伍变化，请重新试算':'');
    };
    const report=text=>{if(placing===plan)msg.textContent=text};
    go.hidden=fill.disabled=target.disabled=mode.disabled=true;
    stop.hidden=false;stop.textContent='停止换队';
    try{
      const place=mainTeam?placeStory216:placeLeague216;
      const text=await place({...plan,owner,names:plan.team.map(m=>species(m.i)),valid,blocked,stopButton:stop,report});
      if(placing===plan)cancel(text);
    }catch{if(placing===plan)cancel(mainTeam?'换队中断，请核对主线队伍':'换队中断，请核对联盟队伍')}
  };
  target.onchange=mode.onchange=policy.onchange=e=>{
    if(!available())return close();
    if(kind==='carry')return carry();
    if(kind==='giant')return giant();
    if(kind==='league'&&e.target===target)setTier();
    cancel('已改目标，请重新试算');
  };
  go.onclick=e=>{if(e.isTrusted)run()};
  stop.onclick=e=>{if(e.isTrusted)cancel(placing?'已停止，保留当前格子':'已停止，未采用暂存结果')};
  fold.onclick=()=>{close()};
  for(const [id,title] of (map?[['league','联盟试算'],['giant','巨人洞窟车头'],['carry','各图车头']]:[['story',mainTeam?'主线配队':'主线试算']])){
    const button=(id==='story'&&!mainTeam&&bar.querySelector('[data-route2113=story]'))||document.createElement('button');
    button.type='button';button.className='btn ghost';
    button.dataset.review216=id;if(!mainTeam)button.dataset.local2113='';button.textContent=title;button.setAttribute('aria-expanded','false');
    button.onclick=e=>{e.stopPropagation();if(!active())return;kind===id?close():open(id)};
    controls.set(id,button);bar.append(button);
  }
  bar.append(panel);
  const closeGaps=map?mountGaps216(bar,close):null;
  onWin('pcp-save-ready',()=>{
    if(!kind)return;
    if(!active()||owner!==PCP.ugOwner(saveSnapshot))return close();
    if(kind==='carry'){
      if(mine.getAttribute('aria-pressed')==='true'&&!msg.textContent.includes('上次快照'))
        msg.textContent+=' · 上次快照，切换条件可刷新';
      return;
    }
    if(kind==='giant'){if(out.children.length&&!msg.textContent.includes('上次快照'))msg.textContent+=' · 上次快照，切换条件可刷新';return}
    if(placing){
      if(signature(saveSnapshot,true)!==placing.key)cancel('成员或进度变化，请重新试算');
      return;
    }
    if((job||last)&&signature(saveSnapshot)!==(job?.key||last))cancel('成员或进度变化，请重新试算');
  });
  return ()=>{close();closeGaps?.()};
};
// Twelve suggestions are species, not team slots. Compare owned forms
// on demand with the existing six-slot search and both holdout streams.
(function raidChoices216(){
  const entry='[data-raid-drawer="mega"],[data-raid-draw],[data-raid-reroll],[data-raid-page="chroma"]';
  const anchor=()=>document.querySelector('#screen-raid.active #raid-root')?.querySelector(entry);
  let host,card,open,panel,target,scope,go,stop,report,summary,list,owner,day,serial=0;
  let tips,sp,pending,stamp,model;
  const name=id=>sp[id]?.n||'#'+id;
  const active=()=>!dead()&&!paused&&!pureAFK&&!document.hidden;
  const ready=()=>active()&&card?.isConnected&&host===anchor()&&wildFresh()&&!saveSnapshot?.lockOnly&&
    navigator.onLine!==false&&!conflict103()&&!document.querySelector('#modal-root.open,#evt-pick.open');
  const valid=()=>ready()&&!panel.hidden&&owner&&owner===PCP.ugOwner(saveSnapshot)&&day===PCP.ugDate();
  function cancel(text=''){
    serial++;
    if(pending){clearTimeout(pending.timer);pending.worker?.terminate();pending=null}
    if(!card)return;
    stop.hidden=true;go.disabled=!model;report.textContent=text;
  }
  function close(){
    cancel();stamp=model=owner=null;
    if(!card)return;
    panel.hidden=true;open.setAttribute('aria-expanded','false');
    target.replaceChildren();list.replaceChildren();scope.selectedIndex=0;summary.textContent='';
  }
  function signature(s){
    return JSON.stringify([day,program8()?.mega,s.linkSide,s.bossNight,s.bossWeather?.[target.value],
      s.elite?.[PCC.bossZone(+target.value)],s.dexCaught,s.dexShiny,s.under?.slots?.map(x=>x.mons),
      s.mons.map(m=>[m.u,m.i,m.w,m.r,m.l,m.s,m.taste,m.c,m.o,m.b,m.link89,m._o])]);
  }
  function refresh(note=''){
    if(!valid())return close();
    const bid=+target.value,s=saveSnapshot,ids=tips?.[bid];
    cancel(note);model=null;list.replaceChildren();go.disabled=true;
    if(!ids||ids.length!==12||new Set(ids).size!==12){summary.textContent='未找到完整的十二只推荐名单';return}
    stamp=signature(s);
    const wanted=new Set(ids),away=new Set((s.under?.slots||[]).flatMap(x=>x.mons||[]).map(String));
    const all=new Map(),pool=[],available=new Set();
    for(const m of s.mons){
      if(wanted.has(m.i))all.set(m.i,true);
      if(m.w!=='box'||away.has(String(m.u))||s.linkSide&&typeof m.link89==='boolean'&&m.link89!==(s.linkSide==='to'))continue;
      available.add(m.i);
      if(scope.value==='all'||wanted.has(m.i))pool.push(m);
    }
    let count=0;
    for(const id of ids){
      const row=document.createElement('li'),ok=available.has(id);
      if(ok)count++;
      row.textContent=name(id)+' · '+(ok?'可用':all.has(id)?'已占用或跨区':'未持有');
      list.append(row);
    }
    const today=program8(),stage=today?.day===day&&+today.mega===bid?
      PCP.raidStage103({...s,program8:today},day,PCC.bossZone(bid)):'备选预览';
    summary.textContent=stage+' · 可用 '+count+'/12 · 仅试算六人，不开战';
    if(pool.length<6){report.textContent='可用成员不足六只，请换范围或等待归队';return}
    model={bid,pool};
    go.disabled=false;
  }
  async function show(){
    if(!ready())return;
    owner=PCP.ugOwner(saveSnapshot);day=PCP.ugDate();
    panel.hidden=false;open.setAttribute('aria-expanded','true');
    cancel('正在读取备选…');const id=serial;
    try{
      const [species,boss]=await Promise.all(['species','boss'].map(loadDataOnce));
      if(id!==serial)return;
      if(!valid())return close();
      PCC.setData({species});sp=species.sp;tips=boss.officialTips026;
      const today=program8()?.mega;
      for(const key of Object.keys(tips))target.add(new Option(name(key),key));
      if(tips[today])target.value=String(today);
      refresh();window.dispatchEvent(new Event('pcp-panel140'));
    }catch{if(id===serial)cancel('资料未就绪，请收起后重试')}
  }
  function receive(task,r){
    if(pending!==task)return;
    if(!valid())return close();
    if(stamp!==signature(saveSnapshot))return refresh('成员或场次已变，请重算');
    const by=new Map(task.snap.mons.map(m=>[String(m.u),m]));
    const team=Array.isArray(r?.team)?r.team.map(u=>by.get(String(u))):[];
    const trial=r?.trial;
    if(!r||r.err||r.budgetLimited||r.quick||r.none||r.cancelled||!PCC.bossMatches(task.tag,task.snap,r)||
      r.roster91!==PCC.roster91(task.snap)||team.length!==6||!team.every(Boolean)||!PCC.teamLegal(team,PCC.BOSSRULE.mega)||
      trial?.n!==4000||!Number.isInteger(trial.wins)||trial.wins<0||trial.wins>trial.n||r.win!==trial.wins/trial.n)
      return cancel('未取得完整合法的六人复测结果，请核对范围后重试');
    cancel('模拟胜出 '+trial.wins+'/'+trial.n+' · '+team.map(m=>name(m.i)+(m.s?' ✨':'')+' '+m.r+'阶'+m.l+'级').join('、')+' · 在游戏选队页确认');
  }
  async function run(){
    if(pending||!model||go.disabled)return;
    if(!valid())return close();
    if(stamp!==signature(saveSnapshot))return refresh('成员或场次已变，请重算');
    cancel('正在试算并独立复测…');go.disabled=true;stop.hidden=false;
    const {bid,pool}=model,deadline=Date.now()+28500;
    const task=pending={id:serial,tag:'boss|'+bid+'|6',snap:{...saveSnapshot,mons:pool}};
    const fail=()=>{if(pending===task)cancel('试算未完成，请重试')};
    task.timer=setTimeout(fail,28500);
    try{
      const w=await createPCPWorker('worker.js');
      if(task!==pending){w.terminate();return}
      task.worker=w;
      if(!valid())return close();
      w.onerror=fail;
      w.onmessage=({data:d})=>{
        if(pending!==task)return;
        if(d.t==='fail'||Date.now()>=deadline)return fail();
        if(d.t==='done'&&d.gen===task.id&&d.tag===task.tag)receive(task,d.res);
      };
      w.postMessage({t:'run',snap:task.snap,gen:task.id,base:B.runtime.getURL('data/'),ver:B.runtime.getManifest().version,deadline,
        jobs:[{tag:task.tag,job:{k:'boss',bid,size:6,rule:PCC.BOSSRULE.mega,noUps:1,splitAlt:1}}]});
    }catch{fail()}
  }
  function mount(){
    const next=active()&&anchor();
    if(next===host&&card?.isConnected&&(host.closest(".rh-hbw")||host).parentNode===card.parentNode)return;
    close();card?.remove();card=null;host=next;
    if(!host)return;
    card=nativeHint('raidChoices216');card.className='collection216';
    card.innerHTML='<button type="button" aria-expanded="false">传说团战 · 十二只备选</button><section hidden>'+
      '<select aria-label="团战首领"></select><select aria-label="选队范围"><option value="tips">仅十二只备选</option><option value="all">全部可用成员</option></select>'+
      '<div></div><button type="button" disabled>试算六人队</button><button type="button" hidden>停止试算</button>'+
      '<div aria-live="polite"></div><ol></ol></section>';
    [open,panel]=card.children;
    [target,scope,summary,go,stop,report,list]=panel.children;
    (host.closest('.rh-hbw')||host).before(card);card.addEventListener('click',e=>e.stopPropagation());
    open.onclick=e=>{if(e.currentTarget===open)panel.hidden?show():close()};
    target.onchange=scope.onchange=e=>{if(e.currentTarget===target||e.currentTarget===scope)refresh('条件已变，请重新试算')};
    go.onclick=e=>{if(e.isTrusted&&e.currentTarget===go)run()};
    stop.onclick=e=>{if(e.isTrusted&&e.currentTarget===stop)cancel('已停止试算')};
  }
  watchScreen('screen-raid',mount,entry);
  onWin('pcp-save-ready',()=>{
    if(!owner)return;
    if(!valid())return close();
    if(stamp&&stamp!==signature(saveSnapshot))refresh('成员或场次已变，请重算');
  });
})();
// Read-only native summaries. No trade, move, roster or inventory controls.
mountGuide216=function(bar,name){
  const moves=name==='raid',id=moves?'skills':'wishes';
  const toggle=bar.querySelector('[data-native216="'+id+'"]');
  if(!toggle)return;
  const panel=nativeHint('guide216');
  panel.className='collection216';panel.hidden=true;panel.id='pcp-'+id+'216';
  panel.innerHTML='<strong></strong> <button type="button">刷新</button> <button type="button">收起</button>'+
    '<div role="status"></div><label>显示 <select><option value="">全部</option></select></label><ol></ol><small></small>';
  const [heading,retry,fold,note,filter,list,foot]=panel.children,select=filter.querySelector('select');
  heading.textContent=moves?'当前主队 · 通用技能':'交换心愿 · 只读';
  foot.textContent=moves?'只核对主队当前等级与禁用项。单场方案见规划详情，改动请在游戏详情确认。':'挂单、退回和额度以游戏结算为准。这里只核对记录，不代点心愿或交换。';
  for(const [k,label] of moves?[['adjust','建议调整'],['missing','待核实']]:[['normal','普通'],['shiny','异色']])select.add(new Option(label,k));
  bar.append(panel);
  toggle.setAttribute('aria-controls',panel.id);
  toggle.setAttribute('aria-expanded','false');
  let revision=0,owner,rows=[],stamp;
  const current=()=>!panel.hidden&&bar.isConnected&&bar.parentElement?.matches('#screen-'+name+'.active')&&!document.hidden&&!paused&&!pureAFK&&!dead();
  const clear=()=>{revision++;rows=[];stamp=null;list.replaceChildren();note.textContent='';filter.hidden=true};
  function close(){
    clear();owner=null;panel.hidden=true;select.value='';toggle.setAttribute('aria-expanded','false');
  }
  function paint(){
    list.replaceChildren();
    for(const row of rows){
      if(select.value&&select.value!==row.kind)continue;
      const li=document.createElement('li');li.textContent=row.text;list.append(li);
    }
    if(!list.childElementCount){
      const li=document.createElement('li');li.textContent='没有符合条件的记录';list.append(li);
    }
  }
  function party(s){
    const team=s.team||[],ids=new Set(team.map(String)),by=new Map();
    for(const m of s.mons||[])if(ids.has(String(m.u)))by.set(String(m.u),m);
    return team.map(uid=>by.get(String(uid)));
  }
  const signature=s=>moves?JSON.stringify(party(s).map(m=>m&&[m.u,m.i,m.l,m.b,m.taste])):
    JSON.stringify([s.trade107,s.story?.badges,PCP.ugDate()]);
  function skills(s){
    const team=party(s);
    for(const [index,m] of team.entries()){
      const plan=m&&PCP.plan98(m);
      const label=(index+1)+' · '+(plan?.name||'资料未同步');
      if(!plan?.moves.length){rows.push({kind:'missing',text:label+' · 待核实'});continue}
      const on=[],off=[],optional=[];
      for(const move of plan.moves){
        if(move.optional){optional.push(move.name+'（'+move.optional+'）');continue}
        if(move.enable===!!m.b?.includes(move.key))(move.enable?on:off).push(move.name);
      }
      const changes=[on.length&&'建议恢复 '+on.join('、'),off.length&&'建议关闭 '+off.join('、')].filter(Boolean);
      const text=[label+' Lv.'+m.l,...(changes.length?changes:['无需调整']),optional.join('、')].filter(Boolean).join('\n');
      rows.push({kind:changes.length?'adjust':'ok',text});
    }
    note.textContent=team.length+' 只 · 建议调整 '+rows.filter(r=>r.kind==='adjust').length+' 只 · 待核实 '+rows.filter(r=>r.kind==='missing').length+' 只';
  }
  function wishes(s,sp){
    const t=PCP.tradeState107(s,sp);
    const label=i=>sp.sp[i]?.n||'#'+i;
    for(const kind of ['normal','shiny']){
      const title=kind==='normal'?'普通':'异色';
      for(const w of t[kind])rows.push({kind,text:title+' · '+label(w.id)+' #'+w.id});
    }
    const check=t.check.map(label),patterns=t.patterns.map(label);
    note.textContent=['普通 '+t.normal.length+'/5 · 异色 '+t.shiny.length+'/5',
      '异色剩余估计 '+t.left.map((v,i)=>(i+1)+' 档 '+v+'/'+t.caps[i]+(t.pending[i]?'（挂出 '+t.pending[i]+'）':'')).join(' · '),
      check.length&&'核对退回 '+check.join('、'),patterns.length&&'指定花纹 '+patterns.join('、')].filter(Boolean).join('。');
  }
  async function read(){
    clear();const rev=revision;
    owner=PCP.ugOwner(saveSnapshot);
    if(!owner||!wildFresh()||saveSnapshot.lockOnly){note.textContent='请先核对账号与同步';return}
    note.textContent='核对中…';
    try{
      const sp=moves?null:await loadDataOnce('species');
      if(rev!==revision)return;
      if(!current()||owner!==PCP.ugOwner(saveSnapshot))return close();
      if(!wildFresh()||saveSnapshot.lockOnly){note.textContent='等待同步，请刷新';return}
      if(!moves&&!saveSnapshot.trade107){note.textContent='交换记录未同步';return}
      if(moves)skills(saveSnapshot);else wishes(saveSnapshot,sp);
      stamp=signature(saveSnapshot);filter.hidden=false;paint();
      window.dispatchEvent(new Event('pcp-panel140'));
    }catch{
      if(rev===revision){clear();note.textContent='读取失败，请刷新重试'}
    }
  }
  toggle.onclick=e=>{
    e.stopPropagation();
    if(!panel.hidden)return close();
    if(!bar.isConnected||!bar.parentElement?.matches('#screen-'+name+'.active')||document.hidden||paused||pureAFK||dead())return;
    panel.hidden=false;toggle.setAttribute('aria-expanded','true');read();
  };
  retry.onclick=e=>{if(e.isTrusted&&current())read()};
  select.onchange=()=>{if(current()&&stamp)paint()};
  fold.onclick=close;
  onWin('pcp-save-ready',()=>{
    if(panel.hidden)return;
    if(!current()||!owner||owner!==PCP.ugOwner(saveSnapshot)||saveSnapshot.lockOnly||conflict103())return close();
    if(stamp&&stamp!==signature(saveSnapshot)){clear();note.textContent='记录有变化，请刷新核对'}
  });
  return close;
};
const nativeTargets216=[
  ['skills','raid','活动 · 主队技能方案','通用技能 建议恢复 禁用 关闭 招式 首领 塔','[data-native216=skills]'],
  ['wishes','trade','交换 · 心愿与额度','普通 异色 指定花纹 挂单 退回','[data-native216=wishes]'],
  ['raid-team','raid','传说团战 · 十二只备选','团体战 首领 12只 12人 六人队 推荐 试算 停止','#raid-root [data-pcp=raidChoices216]>button','请打开团战轮换页'],
  ['carry','map','地图 · 各图车头前十','战斗 自动换人 切换 开关 前关后开 一拖五 经验 糖果 收益','[data-review216=carry]'],
  ['gaps','map','地图 · 图鉴缺口','地区 登记 持有 普通 异色 两色 地下 形态 收集 指定闪光 取消','[data-gaps216=open]'],
  ['opt-trade','','设置 · 异色交换助手','交易 提示 开关 只读 标注'],
  ['opt-dock','','设置 · 宽屏侧栏','桌面 显示 布局 停靠'],
  ['opt-test','','设置 · 测试系统通知','提醒 权限 提示'],
  ['opt-backup','','设置 · 打开存档备份','本地 校验 导出 扩展页'],
  ['story-fill','team','队伍 · 主线配队','主线 道馆 六人 推荐 试算 停止 禁用技能','[data-review216=story]'],
  ['story','adventure','冒险 · 主线试算','通关 道馆 配队 单练 合练 停止 禁用技能','[data-review216=story]'],
  ['league','map','地图 · 联盟试算','地区 精英 配队 档位 连战 停止','[data-review216=league]'],
  ['giant','map','地图 · 巨人洞窟车头','一拖五 经验 榴石果 前十','[data-review216=giant]'],
  ['results','','狙击战报 · 捕获与错过','闪光记录 异色 遇到 未捕获 战斗 结算 经过'],
  ['box','team','队伍 · 盒子筛选与定位','成员 等级 阶数 空闲 编号 收藏 排序 异色 培养潜力 培养进度 满练提升','[data-pcp=box216]>button'],
  ['parents','pension','饲育屋 · 补图鉴选亲本','培育 配对 百变怪 缺异色蛋 寄养','[data-pcp=parents216]>button'],
  ['hud-size','','悬浮条 · 信息量与大小','HUD 显示 设置 小 中 大 缩放'],
  ['hud-opacity','','悬浮条 · 透明度','HUD 显示 设置 不透明 背景'],
  ['hud-reset','','悬浮条 · 复位位置和大小','HUD 恢复默认 拖动'],
  ['hud-power','','值守 · 省电开关','HUD 低功耗 暂停模拟 锁闪 退出','afk'],
  ['hud-pause','','全局 · 暂停或恢复规划器','HUD 插件 停用 继续','pause'],
  ['hud-tools','','悬浮条 · 展开与收起工具','HUD 精简 更多','hud-more'],
  ...remFields216.map(([id,key,name,tags])=>['rem-'+id,'','提醒设置 · '+name,tags]),
  ['dex-card','', '图鉴 · 指定闪光、取消与排石','预约 队列 置顶 刷石 异色','.dex-cell,#dex-last','请打开游戏图鉴并选择宝可梦，在详情卡调整预约和刷石'],
  ['world-team','', '世界首领 · 选队、应用与停止','自动配队 护盾 捕获 阿尔宙斯','[data-wb-pick],[data-wbz-team]','请在世界首领开放时打开编队，护盾和捕获可分别设置'],
  ['training','', '挂机 · 喂糖线与切换成本','队伍 五阶 77 80 换人 换队 切图 秒数 培养 设置','[data-training216]'],
  ['balance','', '挂机 · 收支与在途','结算 经验 净糖 树果 简报 库存 已到账','[data-balance216]:not([hidden])','开启智能挂机后可查看本轮收支'],
  ['routes','', '挂机 · 空档轮班设置','顺序 优先 跳过 恢复固定 练级 刷金币 补普通图鉴 超级石','[data-routes216]'],
  ['shift','', '挂机 · 开始、暂停、继续、结束','轮班 睡前 智能 8小时 停止 恢复 等待 异常 简报','[data-night-action]:not([hidden])'],
  ['goal','', '挂机 · 改目标与补闪','改路线 轮班 设置 换乘客','[name=goal216]'],
  ['passenger','team','队伍 · 换乘客','挂机 自动补位 轮班 检查乘客 单次 更换 取消','[data-pcp=night216]'],
  ['improve','team','队伍 · 练级与升阶顺序','地下 首领 团体战 培养 潜力 试算 停止','[data-pcp=improve216]>button'],
  ['level','team','队伍 · 喂糖线与满级时间','练级 升级 ETA','[data-pcp=team-eta-fold]'],
  ['egg','pension','饲育屋 · 孵蛋预测','蛋 闪光 孵化','.pen-panel [data-pcp=eggs171]'],
  ['eta','pension','饲育屋 · 寄养倒计时','培育 ETA 孵化','[data-pcp=pension-eta] [data-pcp-pen-toggle]'],
  ['wild','map','地图 · 闪光狙击与指定目标','锁闪 自动补闪 异色 预约 取消 排除 置顶 愿望','[data-pcp=routes169] [data-pcp=map216]'],
  ['day','map','地图 · 轮换与潮汐','今日安排 时间 结草儿','[data-pcp=routes169] [data-pcp=map216]'],
  ['stone','map','地图 · 重置与刷石','循环 超级石 Mega 停止','[data-pcp=map-targets]'],
  ['under','underground','地下 · 资源优先级','目标 奖励 晶洞','[data-pcp-maximize] select'],
  ['route','underground','地下 · 今日计划与派遣','路线 剩余 次数 配队','[data-pcp-ug-route]'],
  ['slots','casino','游戏城 · 模式、复投与停止','老虎机 弹珠 糖果 倍率 最优 预算 耗时','[data-slot-stop164],[data-strip166]','请在游戏城选择老虎机'],
  ['forecast','casino','游戏城 · 收益预测','老虎机 预算 赔率','[data-pcp=casino-helper]'],
  ['trade','trade','交换 · 统计与提醒','市场 NPC 交易 提示','[data-pcp=market72] details'],
  ['raid','raid','团战 · 轮换预告','传说 团体战 异色','#raid-root [data-pcp=raid8]','请先打开团战轮换页'],
  ['tower','raid','对战塔 · 培养建议','爬塔 阵容','#tower-root [data-pcp=tower-advice]','请先打开对战塔'],
  ['candy','raid','糖果工厂 · 培养建议','糖厂 糖工 提升',':is(.cr,#candy-root,.cr-body) [data-pcp=training-fold]','请先打开糖果工厂'],
  ['bloc','raid','宝可方块 · 培养建议','十人队 提升',':is(.bb,#bloc-root,.bb-body) [data-pcp=training-fold]','请先打开宝可方块']
];
// Distinguish a running reset, an interrupted return and an offline ticket.
// A queued click for the same target must not cancel a newer attempt.
function stopControl216(area){
  const stop=document.createElement('button');
  stop.type='button';stop.dataset.stopreset216='';stop.hidden=true;
  area.append(stop);
  let shown,down;
  function read(){
    const owner=PCP.ugOwner(saveSnapshot);
    if(!owner)return null;
    const live=liveReset216?.(owner);
    if(live)return {...live,owner};
    if(pending105?.resume&&pending105.owner===owner)return {owner,token:pending105,label:'取消恢复刷石'};
    const sleeping=window.__pcpFlow108?.sleeping216?.(owner);
    return sleeping==null?null:{owner,token:'sleep'+sleeping,label:'取消离线刷石续刷'};
  }
  const same=(a,b)=>!!a&&a.owner===b?.owner&&a.token===b.token&&a.label===b.label;
  function refresh(){
    shown=read();
    if(stop.hidden===!!shown)stop.hidden=!shown;
    if(shown&&stop.textContent!==shown.label)stop.textContent=shown.label;
  }
  stop.onpointerdown=e=>{if(e.isTrusted)down=shown};
  stop.onclick=e=>{
    if(!e.isTrusted||!stop.isConnected||!area.closest('details')?.open||stop.hidden||dead()||document.hidden)return;
    const current=read(),expected=e.detail&&down?down:shown;
    down=null;
    const note=area.querySelector('small');
    if(!same(expected,current)||!same(shown,current)){
      refresh();note.textContent='任务已变化，请核对后再停';return;
    }
    if(typeof current.token==='number')window.__pcpStopReset();
    else cancel105();
    refresh();
    note.textContent=shown?'任务已变化，请核对':'已取消自动重置和本次续刷，保留闪光预约';
    window.__pcpBarRefresh?.();
  };
  return {stop,refresh};
}
// HUD appearance is independent of the game save. Navigation only focuses
// existing power/pause controls. Changing either still needs its own gesture.
function display216(box,view){
  const group=document.createElement('section'),toggle=document.createElement('button');
  group.className='view216';group.tabIndex=-1;group.hidden=true;group.id='pcp-view216';
  toggle.type='button';toggle.textContent='悬浮条显示设置';
  toggle.setAttribute('aria-controls',group.id);toggle.setAttribute('aria-expanded','false');
  group.innerHTML=
    '<label>信息量 <select name="density216"><option value="0">小 · 1 行</option><option value="1">中 · 2 行</option><option value="2">大 · 展开</option></select></label>'+
    '<label>透明度 <input type="range" name="opacity216" min="25" max="95" step="1"><output></output></label>'+
    '<button type="button" data-view216="reset">复位位置和大小</button>'+
    '<small aria-live="polite"></small>';
  const mode=group.querySelector('select'),slider=group.querySelector('input'),pct=group.querySelector('output');
  const reset=group.querySelector('button'),note=group.querySelector('small');
  box.append(toggle,group);
  const live=()=>box.open&&!group.hidden&&box.isConnected&&!document.hidden&&!dead();
  const label=()=>{pct.textContent=slider.value+'%'};
  let pending=false,base=null,revision=0;
  function sync(){
    if(!live())return;
    mode.value=String(view.mode());
    if(!pending){
      slider.value=String(Math.round(view.opacity()*100));
      label();
    }
  }
  view.listen(sync);
  function expand(open){
    if(!open){revision++;base=null;note.textContent=''}
    group.hidden=!open;toggle.setAttribute('aria-expanded',String(open));sync();
  }
  toggle.onclick=e=>{if(e.isTrusted&&box.open)expand(group.hidden)};
  box.addEventListener('toggle',()=>{if(!box.open)expand(false)});
  mode.onchange=e=>{
    if(!e.isTrusted||!live()||!/^[012]$/.test(mode.value))return sync();
    note.textContent=view.setMode(Number(mode.value))?'已调整悬浮条，手动拖动的尺寸保留':'仅本页生效，无法记住显示设置';
    sync();
  };
  reset.onclick=e=>{
    if(!e.isTrusted||!live())return;
    view.reset();sync();note.textContent='已复位位置和大小，透明度不变';
  };
  const begin=e=>{if(e.isTrusted&&live()&&!pending)base=view.opacity()};
  slider.onpointerdown=slider.onkeydown=begin;
  slider.onpointercancel=()=>{base=null;sync()};
  slider.oninput=e=>{if(e.isTrusted&&live())label();else sync()};
  slider.onchange=async e=>{
    if(!e.isTrusted||!live()||pending)return sync();
    const value=Number(slider.value)/100,before=base??view.opacity(),request=revision;
    const current=()=>request===revision&&live();
    // Disabling the active slider otherwise moves Escape handling to body.
    if(document.activeElement===slider)group.focus({preventScroll:true});
    base=null;pending=slider.disabled=true;note.textContent='核对设置…';
    try{
      const disk=(await settingsRead216('pcpHudOp')).pcpHudOp;
      if(!current())return;
      if(view.opacity()!==before||disk!=null&&disk!==before){
        note.textContent='透明度已变化，请重新调整';return;
      }
      await settingsWrite216({pcpHudOp:value});
      const saved=(await settingsRead216('pcpHudOp')).pcpHudOp;
      if(current())note.textContent=saved===value?'已保存透明度':'透明度已变化，请核对';
    }catch(_){if(current())note.textContent='透明度未确认，请重试'}
    finally{pending=slider.disabled=false;sync();if(current()&&document.activeElement===group)slider.focus({preventScroll:true})}
  };
  return id=>{
    expand(true);
    const field=id==='hud-size'?mode:id==='hud-opacity'?slider:reset;
    field.scrollIntoView({block:'nearest'});field.focus({preventScroll:true});
  };
}
// Extension-only tools. No save data, trading actions or user-supplied URLs
// cross the background boundary. Each operation needs a separate gesture.
function tools216(box,guard){
  const toggle=document.createElement('button'),panel=document.createElement('section');
  toggle.type='button';toggle.textContent='交换、侧栏、通知与备份';
  toggle.setAttribute('aria-expanded','false');toggle.setAttribute('aria-controls','pcp-options216');
  panel.id='pcp-options216';panel.hidden=true;panel.tabIndex=-1;
  panel.innerHTML='<div role="status" aria-live="polite"></div>'+
    '<label><input type="checkbox" data-option216="trade">异色交换助手 · 仅提示</label>'+
    '<label><input type="checkbox" data-option216="dock">宽屏侧栏 · 900 像素起</label>'+
    '<button type="button" data-option216="test">测试系统通知</button>'+
    '<button type="button" data-option216="backup">打开存档备份</button>'+
    '<small>备份在独立扩展页查看。这里不会上传、导出或恢复存档。</small>';
  box.append(toggle,panel);
  const status=panel.firstElementChild,fields=Array.from(panel.querySelectorAll('[data-option216]'));
  const [trade,dock]=fields;
  let busy=false,rev=0,owner=null,shown=null;
  const active=()=>box.isConnected&&box.open&&!panel.hidden&&!dead()&&!!owner&&owner===PCP.ugOwner(saveSnapshot);
  const read=async()=>{
    const data=await settingsRead216(['pcpTradeAnno','pcpPref']);
    const pref=data.pcpPref??{};
    if(typeof pref!=='object'||Array.isArray(pref))throw Error('无法核对显示设置');
    return {trade:data.pcpTradeAnno!==false,dock:!!pref.docked,pref};
  };
  function paint(value,note){
    shown=value;status.textContent=note;
    trade.checked=!!value?.trade;dock.checked=!!value?.dock;
    for(const el of fields)el.disabled=busy||!value&&el.type==='checkbox';
  }
  function close(){
    ++rev;owner=null;panel.hidden=true;toggle.setAttribute('aria-expanded','false');
    paint(null,'');
  }
  async function open(id){
    const request=++rev;
    owner=PCP.ugOwner(saveSnapshot);panel.hidden=false;toggle.setAttribute('aria-expanded','true');
    paint(null,'核对设置…');
    let value;
    try{value=await read()}catch(_){}
    if(request!==rev)return;
    if(!active())return close();
    paint(value,value?'':'读取失败，请收起后重试');
    const el=fields.find(n=>n.dataset.option216===id&&!n.disabled)||panel;
    el.scrollIntoView({block:'nearest'});el.focus({preventScroll:true});
  }
  function requestTool(op){
    const msg={pcp:'ui-utility216',op};
    if(globalThis.browser)return B.runtime.sendMessage(msg);
    return new Promise(resolve=>B.runtime.sendMessage(msg,result=>resolve(B.runtime.lastError?null:result)));
  }
  async function act(e){
    e.stopPropagation();
    const field=e.currentTarget,key=field.dataset.option216,before=shown,request=rev,want=field.checked;
    const current=()=>request===rev&&active();
    if(!e.isTrusted||busy||!active())return paint(before,status.textContent);
    const why=guard();if(why)return paint(before,why);
    busy=true;
    panel.focus({preventScroll:true});paint(before,'等待确认…');
    let after=before,result='未收到回执，请核对后再操作';
    try{
      if(field.type==='button'){
        const reply=await requestTool(key);
        if(reply?.op!==key)return;
        if(reply.ok)result=key==='backup'?'已打开扩展备份页':'系统已接收测试通知，请核对通知栏';
        else if(reply.reason==='unavailable')result='此版本没有系统通知权限，可用游戏顶部横幅';
        else result=key==='backup'?'无法打开备份页，请检查扩展状态':'系统未确认通知，请检查权限';
        return;
      }
      if(!before)return;
      after=await read();
      if(!current())return;
      const stop=guard();if(stop){result=stop;return}
      if(after[key]!==before[key]){result='设置已变化，请重新选择';return}
      const patch=key==='trade'?{pcpTradeAnno:want}:{pcpPref:{...after.pref,docked:want,mode:'side',float:true}};
      await settingsWrite216(patch);
      after=await read();
      result=after[key]===want?'已保存 · '+(key==='trade'?'交换提示':'宽屏侧栏')+(want?'已开启':'已关闭'):'设置已变化，请复核';
    }catch(_){
      if(field.type==='checkbox')try{after=await read()}catch(_){after=null}
    }finally{
      busy=false;
      if(request!==rev){if(active())open();return}
      if(!current())return close();
      paint(after,result);
      if(document.activeElement===panel)field.focus({preventScroll:true});
    }
  }
  for(const el of fields)el.addEventListener(el.type==='button'?'click':'change',act);
  toggle.onclick=e=>{if(e.isTrusted){if(panel.hidden)open();else close()}};
  box.addEventListener('toggle',()=>{if(!box.open)close()});
  window.__pcpOnCh((changes,area)=>{
    if(area!=='local'||busy||!active()||!shown||!(changes.pcpTradeAnno||changes.pcpPref))return;
    const pref=changes.pcpPref?changes.pcpPref.newValue||{}:shown.pref;
    paint({trade:changes.pcpTradeAnno?changes.pcpTradeAnno.newValue!==false:shown.trade,dock:!!pref.docked,pref},'设置已更新');
  });
  onWin('pcp-save-ready',()=>{if(!panel.hidden&&!active())close()});
  return open;
}
function finder216(box,isCurrent,view,present){
  const showDisplay=display216(box,view);
  const area=document.createElement('div');
  area.className='finder216';
  area.innerHTML='<input type="search" aria-label="搜索原生操作" placeholder="找操作 · 锁闪、喂糖、复投…" maxlength="40">'+
    '<button type="button" aria-expanded="false" aria-controls="pcp-results216">全部</button>'+
    '<div id="pcp-results216" hidden></div><small aria-live="polite"></small>';
  box.querySelector('summary').after(area);
  const [input,all,list,note]=area.children;
  const {stop,refresh}=stopControl216(area);
  const rem=mountRem216(box,blocked),options=tools216(box,blocked);
  const showResults=mountResults216(box,area,blocked);
  let seq=0;
  function draw(open){
    seq++;list.replaceChildren();note.textContent='';
    list.hidden=!open;all.setAttribute('aria-expanded',String(open));
    all.textContent=open?'收起':'全部';
    if(!open)return;
    const terms=input.value.trim().toLowerCase().split(/\s+/);
    for(const [id,,name,tags] of nativeTargets216){
      if(!terms.every(t=>(name+' '+tags).toLowerCase().includes(t)))continue;
      const b=document.createElement('button');
      b.type='button';b.dataset.find216=id;b.textContent=name;list.append(b);
    }
    list.scrollTop=0;
    if(!list.children.length)note.textContent='未找到已接入的操作，请试试页面名';
  }
  input.oninput=()=>draw(true);
  input.onkeydown=e=>{if(e.key==='Enter')e.preventDefault()};
  all.onclick=e=>{if(e.isTrusted){input.value='';draw(list.hidden)}};
  box.addEventListener('toggle',()=>{if(!box.open){input.value='';draw(false)}});
  function blocked(){
    if(conflict103())return conflictMsg103;
    if(document.querySelector('#modal-root.open,#evt-pick.open'))return '请先处理游戏弹窗';
    if(!isCurrent()||paused||pureAFK||!wildFresh()||saveSnapshot?.lockOnly||navigator.onLine===false)return '请先恢复前台同步';
    return '';
  }
  list.onclick=e=>{
    const b=e.target.closest('button[data-find216]');
    if(!e.isTrusted||!b||!box.open||list.hidden||!list.contains(b))return;
    navigate(b.dataset.find216);
  };
  // A shortcut reuses the same guarded navigation as a search result.
  // The user must still press the action inside the destination panel.
  jumpNative216=(e,id)=>{
    if(!e.isTrusted||!box.isConnected||document.hidden||dead())return;
    present();
    if(!box.open)return;
    input.value='';
    draw(id==='find');
    if(id==='find'){
      box.scrollTop=0;input.focus({preventScroll:true});return;
    }
    navigate(id);
  };
  function navigate(targetId){
    const item=nativeTargets216.find(x=>x[0]===targetId);
    if(!item)return;
    const [id,screen,,,selector,missing]=item;
    const key=PCP.ugOwner(saveSnapshot),request=++seq;
    function fail(t){note.textContent=t;note.scrollIntoView({block:'nearest'})}
    refresh();
    if(id.startsWith('hud-')){
      if(!selector){draw(false);showDisplay(id);return}
      const target=view.control(selector);
      if(!target||!target.getClientRects().length||target.disabled)return fail('请退出省电或返回显示悬浮条的页面');
      draw(false);box.open=false;
      target.focus({preventScroll:true});
      target.scrollIntoView({block:'nearest',inline:'nearest'});
      return;
    }
    if(id==='results'){draw(false);showResults();return}
    if(id.startsWith('rem-')||id.startsWith('opt-')){
      const why=blocked();if(why)return fail(why);
      draw(false);(id.startsWith('opt-')?options:rem)(id.slice(4));return;
    }
    if(id==='dex-card'||id==='world-team'){
      const why=blocked();if(why)return fail(why);
      const entry=Array.from(document.querySelectorAll(selector)).find(n=>!n.closest('[data-pcp],.locked,[hidden],[inert],[aria-disabled=true]')&&
        !n.matches(':disabled,[disabled]')&&n.getClientRects().length);
      if(!entry)return fail(missing);
      draw(false);box.open=false;
      entry.scrollIntoView({block:'nearest',inline:'nearest'});
      entry.focus({preventScroll:true});return;
    }
    if(!screen||id==='stone'&&!stop.hidden){
      const node=screen?stop:box.querySelector(selector);
      if(!node?.getClientRects().length)return fail(missing||'本轮使用原有模式，请在对应设置中修改');
      draw(false);node.scrollIntoView({block:'nearest'});node.focus({preventScroll:true});return;
    }
    const why=blocked();if(why)return fail(why);
    const current=()=>document.querySelector('#screen-'+screen+'.active');
    if(!current()){
      if(AUTO.who&&AUTO.until>Date.now()||window.__pcpFlow108?.blocked()||pilotBusy7||pending105||travellingHome105||stoneBusy106()||
        document.querySelector('#screen-casino.active [data-mode225]:disabled'))return fail('正在执行操作，暂不切页');
      const tabs=document.querySelectorAll('#tabs [data-screen="'+screen+'"],#side [data-screen="'+screen+'"]'+(screen==='map'?',#chapter-btn':''));
      const tab=Array.from(tabs).find(n=>!n.closest('[data-pcp],.locked,[hidden],[inert],[aria-disabled=true]')&&
        !n.matches(':disabled,[disabled],a[href]:not([href^="#"])')&&n.getClientRects().length);
      if(!tab)return fail('未找到可用的游戏入口，请先手动打开对应页面');
      if(!tabOwner.tick())return fail('其他标签页正在控制游戏');
      if(pilotLive7()){pilotUntil7=Date.now()+90000;pilotNote7('手动切页，管家让出 90 秒')}
      tab.click();
    }
    // One navigation gesture. Wait only for its own screen to mount. Abandon
    // missing or replaced hosts rather than following the player to a new tab.
    const first=current(),until=performance.now()+800;
    if(!first)return fail('未确认已切页，请在游戏中核对');
    function show(){
      if(seq!==request||!box.open||!box.isConnected||dead())return;
      if(!key||key!==PCP.ugOwner(saveSnapshot)||first!==current())return fail('页面或账号已变化，请重新选择');
      const why=blocked();if(why)return fail(why);
      const map=id==='wild'||id==='day';
      let n=first.querySelector(selector);
      if(!n||(!map&&!n.getClientRects().length)){
        if(performance.now()<until){requestAnimationFrame(show);return}
        return fail(missing||'本页尚无可用控件，请检查解锁状态与同步');
      }
      if(id==='skills'||id==='wishes'||id==='raid-team'||id==='box'||id==='parents'||id==='improve'||id==='gaps'||n.hasAttribute('data-review216')){
        if(n.getAttribute('aria-expanded')!=='true')n.click();
        if(n.getAttribute('aria-expanded')!=='true')return fail('未能展开，请在本页重试');
      }else if(map){
        if(!openEditor216?.(n,id==='day'))return fail('地图已变化，请重试');
        n=id==='day'?n.querySelector('[data-day216]'):n.querySelector('input');
      }else if(n.tagName==='DETAILS')n.open=true;
      else if(id==='eta'&&n.getAttribute('aria-expanded')==='false'){
        n.click();n=first.querySelector(selector);
      }
      if(n?.tagName==='DETAILS')n=n.querySelector('summary');
      if(!n?.getClientRects().length)return fail('控件已变化，请重新选择');
      box.open=false;
      n.scrollIntoView({block:'nearest',inline:'nearest'});
      if(n.matches('input,summary,select,button'))n.focus({preventScroll:true});
    }
    show();
  }
  return refresh;
}
// The fixed planner owns schedule216. A smart list only changes which
// routes are eligible during gaps, never a budget or a fixed shift.
let savingRoutes216=false;
function smartRoutes216(saved,fixed){
  const schedule=PCP.schedule83(fixed?.tasks,fixed?.minutes);
  if(saved==null)return schedule;
  if(!Array.isArray(saved)||!saved.length||saved.length>4||
    saved.some(k=>typeof k!=='string'||!Object.hasOwn(PCP.tasks83,k)))return null;
  return {...schedule,tasks:saved.slice()};
}
function routeIntent216(p){
  p.tasks=p.goal216?[p.goal216]:p.saved216.slice();
  p.nextMap=0;p.plan=null;p.failMap83=0;p.failedMap216=null;
}
function smartTraining216(saved,fixed){
  if(saved!=null&&(![77,80].includes(saved.level)||!Number.isFinite(saved.switchSec)||
      saved.switchSec<0||saved.switchSec>3600))return null;
  const config=PCFarm150.config162(fixed||{},'smart');
  // Reuse all conversion inputs, but never import spending or automation flags.
  return saved?{...config,level:saved.level,switchSec:saved.switchSec}:config;
}
function mountRoutes216(box,current,block,training=false){
  const section=document.createElement('div');
  const uid='pcp-training216-'+box.dataset.pcp;
  section.innerHTML=training?'<button type="button" data-training216 aria-controls="'+uid+'" aria-expanded="false">喂糖线与切换成本</button>'+
    '<div class="training216" id="'+uid+'" hidden><small>智能挂机和单次换乘客共用。一至四阶练到 100、96、89、83 级。只改推荐，不喂糖。</small>'+
    '<label>五阶喂糖线<select name="feed216"><option value="77">77 级</option><option value="80">80 级</option></select></label>'+
    '<label>切图和换队合计秒数<input name="cost216" type="number" min="0" max="3600" step="any" inputmode="decimal"></label>'+
    '<button type="button" data-apply216>应用设置</button> <button type="button" data-inherit216>沿用培养设置</button>'+
    '<small aria-live="polite"></small></div>':
    '<button type="button" data-routes216 aria-controls="pcp-routes216" aria-expanded="false">空档轮班设置</button>'+
    '<div id="pcp-routes216" hidden><small>只用于智能挂机。指定目标优先。原图在首位时留在原图，否则先补所选普通图鉴，再按顺序找可行路线。</small>'+
    [1,2,3,4].map(i=>'<label>第 '+i+' 项<select><option value="">跳过</option>'+
      Object.entries(PCP.tasks83).map(([k,v])=>'<option value="'+k+'">'+v+'</option>').join('')+'</select></label>').join('')+
    '<button type="button" data-apply216>应用轮班</button> <button type="button" data-inherit216>沿用固定设置</button>'+
    '<small aria-live="polite"></small></div>';
  box.querySelector('.night216-body').append(section);
  const [toggle,panel]=section.children,fields=Array.from(panel.querySelectorAll('select,input'));
  const resolve=training?smartTraining216:smartRoutes216;
  const msg=panel.lastElementChild,apply=panel.querySelector('[data-apply216]'),reset=panel.querySelector('[data-inherit216]');
  let seq=0,snapshot=null;
  function close(){
    seq++;snapshot=null;panel.hidden=true;toggle.setAttribute('aria-expanded','false');
  }
  function display(tasks,text){
    if(training){
      fields[0].value=String(tasks?.level??77);
      fields[1].value=String(tasks?.switchSec??0);
    }else fields.forEach((field,i)=>field.value=tasks?.[i]||'');
    msg.textContent=text;
  }
  function lock(yes){
    if(yes&&panel.contains(document.activeElement))toggle.focus({preventScroll:true});
    for(const node of panel.querySelectorAll('select,button,input'))node.disabled=yes;
  }
  async function edit(action){
    if(!box.open||toggle.hidden||savingRoutes216)return;
    const {key,p,ok}=current();
    if(!ok||!key||p&&!p.saved216)return;
    const id=++seq,version=request216,on=p?.on,rev=p?.revision216;
    let applied=false;
    const fixed=(training?'pcp.earn164.':'pcp.schedule216.')+key;
    const custom=(training?'pcp.training216.':'pcp.routes216.')+key;
    const valid=()=>{
      const c=current();
      return seq===id&&box.open&&!panel.hidden&&c.ok&&c.key===key&&c.p===p&&
        version===request216&&on===p?.on&&rev===p?.revision216&&(!p||p.end>Date.now());
    };
    const read=()=>settingsRead216([fixed,custom]);
    const signature=x=>JSON.stringify([x[fixed],x[custom]]);
    const tasks=training?{level:+fields[0].value,switchSec:fields[1].valueAsNumber}:fields.map(x=>x.value).filter(Boolean);
    if(training&&action==='apply'&&(!fields[1].checkValidity()||!Number.isFinite(tasks.switchSec))){
      msg.textContent='请输入 0 至 3600 秒';return;
    }
    if(!training&&action==='apply'&&(!tasks.length||new Set(tasks).size!==tasks.length)){
      msg.textContent='至少选一项，不能重复';return;
    }
    if(action==='open'){
      panel.hidden=false;toggle.setAttribute('aria-expanded','true');snapshot=null;
      display([],'读取中…');
    }else{
      if(!snapshot)return;
      savingRoutes216=true;msg.textContent='正在核对设置…';
    }
    lock(true);
    try{
      const cfg=await read();
      if(!valid())return;
      if(action==='open'){
        snapshot=signature(cfg);
        const list=resolve(cfg[custom],cfg[fixed]);
        const text=!list?'设置损坏，请重新选择':p?'当前轮班 · 修改不延长截止时间':
          training?(cfg[custom]?'自选培养参数':'沿用培养设置'):(cfg[custom]?'使用自选轮班':'沿用固定设置');
        display(training?p?.earn162||list:p?.saved216||list?.tasks,text);
        lock(false);return;
      }
      if(signature(cfg)!==snapshot){msg.textContent='设置已变化，请收起后重新读取';return}
      const why=block();if(why){msg.textContent=why;lock(false);return}
      const value=action==='apply'?tasks:null;
      const next=resolve(value,cfg[fixed]);
      if(!next){msg.textContent=training?'请核对培养参数':'请重新选择路线';lock(false);return}
      await settingsWrite216({[custom]:value});
      const actual=await read();
      if(!valid())return;
      if(signature(actual)!==signature({...cfg,[custom]:value})){
        msg.textContent='无法确认保存，请收起后重读，本轮未改';return;
      }
      snapshot=signature(actual);
      const reason=block();
      if(reason){msg.textContent='已存为下次设置，本轮未改 · '+reason;lock(false);return}
      applied=true;request216++;
      if(p){
        if(training){
          p.earn162={...(p.earn162||next),level:next.level,switchSec:next.switchSec};
          p.lines=p.rotate?[100,...PCFarm150.target(next.level).lines]:null;
          if(!p.fail8)p.checkTeam=0;
          p.plan=null;p.nextMap=0;
        }else{
          p.saved216=next.tasks;p.minutes=next.minutes;routeIntent216(p);
        }
        p.revision216=(p.revision216||0)+1;
        pilotSave7();pilotNote7(training?'喂糖线和切换成本已更新，下次检查生效':
          p.goal216?'轮班已改，仍按指定目标执行':'轮班已更新，下次检查生效');
      }
      if(training)display(next,(value?'已应用':'已恢复培养设置')+' · 五阶 '+next.level+' 级 · 切换 '+(next.switchSec||0)+' 秒');
      else display(next.tasks,(value?'已应用':'已恢复固定设置')+(p?.goal216?' · 指定目标优先':''));
      lock(false);refreshPilot216();
    }catch(_){
      if(seq===id)msg.textContent='读写未确认，请收起后重读，本轮未改';
    }finally{
      if(action!=='open')savingRoutes216=false;
      if(seq===id&&!applied&&!valid())close();
    }
  }
  toggle.onclick=e=>{if(e.isTrusted){if(panel.hidden)edit('open');else close()}};
  apply.onclick=e=>{if(e.isTrusted)edit('apply')};
  reset.onclick=e=>{if(e.isTrusted)edit('reset')};
  box.addEventListener('toggle',()=>{if(!box.open)close()});
  return (hidden,changed)=>{
    toggle.hidden=hidden;
    if(hidden||changed)close();
  };
}
// One-off replacements use the very same ranked shortlist as automatic
// rotation. A preview is not authority to drag after an account/team change.
function mountSwap216(box){
  const row=document.createElement('div');
  row.className='swap216';
  row.innerHTML='<button type="button" class="btn" data-swap216="review">检查乘客</button>'+
    '<button type="button" class="btn" data-swap216="apply" hidden>按名单换乘客</button>'+
    '<button type="button" class="btn" data-swap216="cancel" hidden>取消</button>'+
    '<small aria-live="polite"></small>';
  box.querySelector('.night216-prefs').after(row);
  const [review,apply,cancel,msg]=row.children;
  let seq=0,proposal=null;
  function clear(text=''){
    ++seq;proposal=null;msg.textContent=text;
    review.disabled=false;apply.hidden=cancel.hidden=true;
  }
  function why(settling=false){
    if(!box.open||!box.closest('#screen-team.active')||!box.isConnected||document.hidden||dead())return '队伍页已变化';
    if(conflict103())return conflictMsg103;
    if(paused||pureAFK||!saveSnapshot||!settling&&(!wildFresh()||!snapshot20())||navigator.onLine===false||window.__pcpFlow108?.blocked())return '请先恢复前台同步';
    if(pilot7?.on||pilotBusy7)return '请先暂停轮班，再单次更换';
    if(pilot7?.interrupted&&pilot7.pendingTeam216)return '上次换队待核对，请先结束本轮';
    if(!tabOwner.tick())return '其他标签页正在控制游戏';
    if(saveSnapshot.rst?.battleShiny||pending105||travellingHome105||stoneBusy106()||wildLock||hunt||wildNav||huntBusy||
      document.querySelector('#modal-root.open,#evt-pick.open'))return '先处理锁闪、重置或游戏弹窗';
    return teamBlock216(saveSnapshot);
  }
  const signature=(s,lines,team)=>JSON.stringify([PCP.ugOwner(s),PCP.ugDate(),s.team,lines,
    team.map(x=>[x.u,x.i,x.l,x.r]),s.story.chapter,s.story.unlocked]);
  row.onclick=async e=>{
    e.stopPropagation();
    const b=e.target.closest('button');
    if(!e.isTrusted||!b||b.hidden||b.disabled||e.detail>1)return;
    if(b===cancel){clear('已取消，不再换人');return}
    const problem=why();if(problem)return clear(problem);
    const before=proposal,key=PCP.ugOwner(saveSnapshot),id=++seq;
    if(!key||b===apply&&!before)return clear('请重新检查');
    review.disabled=true;apply.hidden=true;cancel.hidden=false;msg.textContent='核对喂糖线和占用中…';
    try{
      const pref='pcp.earn164.'+key,custom='pcp.training216.'+key;
      const [values,species,bloc,evo]=await Promise.all([settingsRead216([pref,custom]),...['species','bloc','evo'].map(loadDataOnce)]);
      if(id!==seq)return;
      const s=saveSnapshot,changed=why();
      if(changed||key!==PCP.ugOwner(s))return clear(changed||'账号已变化');
      PCC.setData({species,bloc,evo});
      const running=pilot7?.owner===key&&pilot7.interrupted&&pilot7.end>Date.now()?pilot7:null;
      const config=smartTraining216(values[custom],values[pref]);
      if(!config)return clear('请核对喂糖线与切换成本');
      const lines=running?.lines||[100,...PCFarm150.target(running?.earn162?.level??config.level).lines];
      if(!PCC.passengerData165())return clear('培养数据还未就绪，请稍后再试');
      const change=PCC.pilotPassengers162(s,lines,t=>PCC.teamLegal(t,PCC.BOSSRULE.plain),true);
      if(!change?.changes?.length)return clear('暂无可替换乘客 · 保护已派成员和首领队 · 五阶线 '+lines[5]+' 级');
      const token=signature(s,lines,change.team);
      if(b===review){
        proposal=token;
        const name=i=>species.sp[i]?.n||'#'+i;
        msg.textContent=change.changes.map(({j,from,to})=>{
          const m=change.team[j],prev=s.mons.find(x=>x.u===s.team[j]);
          return '第 '+(j+1)+' 位 '+name(from)+' 已到 '+lines[prev.r]+' 级线 → '+name(to)+' '+m.l+' 级，练到 '+lines[m.r]+' 级';
        }).join(' · ');
        apply.hidden=false;review.disabled=false;return;
      }
      if(before!==token)return clear('名单或喂糖线已变化，请重新检查');
      proposal=null;
      const result=await swapOnce216(change.team,key,s.team.slice(),settling=>id===seq&&!why(settling)&&key===PCP.ugOwner(saveSnapshot),
        text=>{if(id===seq)msg.textContent=text});
      if(id===seq)clear(result.ok?'已核对 6 位队员和顺序，车头未变':result.msg);
    }catch(_){if(id===seq)clear('换队未确认，请核对游戏队伍')}
  };
  box.addEventListener('toggle',()=>{if(!box.open)clear()});
  return clear;
}
mountPilot216=function(bar,hud=null,quick=null,teamPage=false,view=null){
  const box=document.createElement('details');
  box.dataset.pcp=hud?'nightHud216':'night216';
  box.innerHTML='<summary>睡前挂机</summary><div class="night216-body">'+
    '<div role="status" aria-live="polite"></div>'+
    '<small data-report216 hidden></small>'+
    '<label class="goal216">挂机目标 <select name="goal216"><option value="">按轮班设置</option>'+
    Object.entries(PCP.tasks83).map(([k,v])=>'<option value="'+k+'">'+v+'</option>').join('')+'</select></label>'+
    '<div class="night216-prefs">'+
    '<label><input type="checkbox" name="flash"> 补闪光</label>'+
    '<label><input type="checkbox" name="rotate"> 换乘客</label>'+
    '<small>前台轮班 · 不用果、不启动老虎机。自动操作有封号风险。</small></div>'+
    '<div class="night216-actions"><button type="button" class="btn" data-night-action="start">智能挂机 8 小时</button>'+
    '<button type="button" class="btn" data-night-action="pause">暂停轮班</button>'+
    '<button type="button" class="btn" data-night-action="resume">继续轮班</button>'+
    '<button type="button" class="btn" data-night-action="stop">结束轮班</button></div></div>';
  const title=box.querySelector('summary'),msg=box.querySelector('[role=status]');
  const prefs=box.querySelector('.night216-prefs'),flash=box.querySelector('[name=flash]'),rotate=box.querySelector('[name=rotate]');
  const buttons=Array.from(box.querySelectorAll('button'));
  const goal=box.querySelector('[name=goal216]');
  const totals=document.createElement('button'),balance=document.createElement('small');
  totals.type='button';totals.textContent='查看收支与在途';totals.dataset.balance216='';
  totals.hidden=balance.hidden=true;totals.setAttribute('aria-expanded','false');
  balance.style.cssText='display:block;white-space:pre-line;line-height:1.55;overflow-wrap:anywhere';
  box.querySelector('[data-report216]').after(totals,balance);
  const reveal=show=>{
    balance.hidden=!show;totals.setAttribute('aria-expanded',String(show));
    totals.textContent=show?'收起收支与在途':'查看收支与在途';
    if(show)balance.textContent=balanceReport216(pilot7);
  };
  totals.onclick=e=>{
    if(e.isTrusted&&box.open&&!totals.hidden&&owner&&owner===PCP.ugOwner(saveSnapshot)&&owner===pilot7?.owner&&pilot7.saved216)
      reveal(balance.hidden);
  };
  const clearSwap=teamPage?mountSwap216(box):null;
  let owner=null,session=null,ticket=0,busy=false,refreshStop;
  const direct=quick?.querySelector('button'),finish=quick?.querySelector('[data-quick216=stop]');
  const summary=quick?.querySelector('[role=status]'),inspect=quick?.querySelector('[data-inspect216]');
  let directRead=false,directNote='';
  const current=()=>({key:owner,p:session,
    ok:visible()&&!busy&&owner===PCP.ugOwner(saveSnapshot)&&(session?session===pilot7&&(session.on||session.interrupted):!pilot7?.on)
  });
  const syncRoutes=hud?mountRoutes216(box,current,blocked):null;
  const syncTraining=hud||teamPage?mountRoutes216(box,current,blocked,true):null;
  function cancelRead(){ticket++;busy=false;directRead=false}
  function paintQuick(p,key,note){
    if(!quick)return;
    directNote=note;
    const hide=box.open||!!(p&&!p.saved216);
    if(quick.hidden!==hide)quick.hidden=hide;
    if(hide)return;
    const action=busy?'cancel':!p?'start':p.on?'pause':'resume';
    if(direct.dataset.quick216!==action){
      direct.dataset.quick216=action;
      direct.textContent=({start:'智能挂机 8 小时',pause:'暂停',resume:'继续',cancel:'取消启动'})[action];
    }
    if(direct.disabled!==!key)direct.disabled=!key;
    if(finish.hidden===!!p)finish.hidden=!p;
    const now=Date.now(),left=p?Math.max(0,Math.ceil((p.end-now)/60000)):0;
    const clock=p?Math.floor(left/60)+'时'+left%60+'分 · ':'';
    const ended=!p&&key&&pilot7?.owner===key&&pilot7.saved216&&pilot7.clock216&&
      (pilot7.stopped216||pilot7.end<=now);
    const receipt=ended?(pilot7.stopped216&&pilot7.stopped216<pilot7.end?'已停止':'已到点')+
      ' · 有进度 '+Math.floor(pilot7.clock216.run/60000)+'分 · 查看简报':'';
    const state=note||(busy?'核对队伍中':!key?'同步中':conflict103()?conflictMsg103:p?
      (p.alert216||(p.on?wait96()||p.note||'轮班中':'已暂停')):receipt||'需前台 · 有封号风险');
    if(inspect){
      const label=ended?'查看本轮简报与在途':'查看挂机状态和目标';
      if(inspect.getAttribute('aria-label')!==label)inspect.setAttribute('aria-label',label);
      if(inspect.disabled!==!!(busy||!key))inspect.disabled=!!(busy||!key);
    }
    if(summary.textContent!==clock+state)summary.textContent=clock+state;
    if(summary.title!==clock+state)summary.title=clock+state;
  }
  if(hud){
    box.id='pcp-night216';box.tabIndex=-1;
    refreshStop=finder216(box,()=>visible()&&!busy&&!!owner&&owner===PCP.ugOwner(saveSnapshot),view,()=>{
      if(directRead)cancelRead();
      box.open=true;paint();
    });
    hud.setAttribute('aria-controls',box.id);
    hud.setAttribute('aria-expanded','false');
    hudTap216(hud,()=>{
      if(directRead)cancelRead();
      box.open=!box.open;paint();
      if(box.open)box.querySelector('summary').focus({preventScroll:true});
    });
    // Chromium's native select may consume keydown and only return keyup.
    box.onkeydown=box.onkeyup=e=>{
      if(e.key==='Escape'&&box.open){
        e.stopPropagation();cancelRead();box.open=false;hud.focus({preventScroll:true});
      }
    };
  }
  const visible=()=>bar.isConnected&&(hud?hud.isConnected:bar.parentElement?.classList.contains('active'))&&!dead()&&!document.hidden;
  function paint(note=''){
    if(!visible()){if(busy)cancelRead();clearSwap?.();return;}
    const key=PCP.ugOwner(saveSnapshot);
    const p=key&&pilot7?.owner===key&&pilot7.end>Date.now()&&(pilot7.on||pilot7.interrupted)?pilot7:null;
    const changed=owner!==key||session!==p;
    if(changed){clearSwap?.();reveal(false)}
    if(changed||box.open){
      const hidden=!key||!!p&&!p.saved216;
      syncRoutes?.(hidden,changed);syncTraining?.(hidden,changed);
    }
    if(changed){
      cancelRead();
      if(owner&&owner!==key){flash.checked=false;rotate.checked=false;box.open=false}
      owner=key;session=p;
    }
    const minutes=p?Math.ceil((p.end-Date.now())/60000):0;
    const heading=p?(p.on?'轮班中':'已暂停')+' · 剩 '+(minutes>=60?Math.floor(minutes/60)+'时':'')+minutes%60+'分':'睡前挂机 · 8 小时';
    const caption=bar.parentElement?.id==='screen-team'?'换乘客 · '+heading:heading;
    if(title.textContent!==caption)title.textContent=caption;
    if(hud){
      const short=p?(p.on?'挂机 ':p.alert216?'⚠ 暂停 ':'暂停 ')+Math.floor(minutes/60)+'时'+minutes%60+'分':'挂机 8h · 搜索';
      if(hud.textContent!==short)hud.textContent=short;
      if(hud.getAttribute('aria-expanded')!==String(box.open))hud.setAttribute('aria-expanded',String(box.open));
    }
    paintQuick(p,key,note);
    if(!box.open)return;
    refreshStop?.();
    const opts=settings216(key);
    if(opts){
      const selection=p?p.goal216||'':opts.goal;
      if(goal.value!==selection)goal.value=selection;
      flash.checked=p?!!p.flash:opts.flash;rotate.checked=p?!!p.rotate:opts.rotate;
    }
    const report=box.querySelector('[data-report216]');
    const text=key&&pilot7?.owner===key&&pilot7.saved216?clockReport216(pilot7,Date.now()):'';
    if(report.textContent!==text)report.textContent=text;
    if(report.hidden===!!text)report.hidden=!text;
    if(totals.hidden===!!text)totals.hidden=!text;
    if(!balance.hidden){
      if(!text)reveal(false);
      else{
        const receipt=balanceReport216(pilot7);
        if(balance.textContent!==receipt)balance.textContent=receipt;
      }
    }
    const readOnly=!!p&&!p.saved216;
    if(goal.parentNode.hidden!==readOnly)goal.parentNode.hidden=readOnly;
    if(goal.disabled!==(busy||!key))goal.disabled=busy||!key;
    const why216=p?.on&&p.plan?.rolling216&&p.plan.reason&&!p.resume?' · '+p.plan.reason:'';
    const label=note||(conflict103()?conflictMsg103:!key?'正在同步存档':busy?'正在核对队伍…':p?(p.on?wait96()||(p.note||'轮班中')+why216:p.alert216||'保留原定结束时间'):(goal.value?PCP.tasks83[goal.value]:'沿用轮班顺序与时长')+' · 需保持游戏前台');
    if(msg.textContent!==label)msg.textContent=label;
    if(msg.classList.contains('night216-alert')!==!!p?.alert216)msg.classList.toggle('night216-alert',!!p?.alert216);
    if(prefs.hidden!==readOnly)prefs.hidden=readOnly;
    for(const b of buttons){
      const a=b.dataset.nightAction;
      const hide=!(p?a==='stop'||a===(p.on?'pause':'resume'):a==='start');
      if(b.hidden!==hide)b.hidden=hide;
      if(b.disabled!==(busy||!owner))b.disabled=busy||!owner;
    }
  }
  function blocked(){
    if(conflict103())return conflictMsg103;
    if(tabOwner.blocked)return tabOwner.reason();
    if(!wildFresh()||saveSnapshot?.lockOnly||paused||pureAFK||navigator.onLine===false||window.__pcpFlow108?.blocked())return '请先恢复前台同步';
    if(!tabOwner.tick())return '其他标签页正在控制游戏';
    const roster=teamBlock216(saveSnapshot);if(roster)return roster;
    if(pending105||travellingHome105||stoneBusy106())return '请先等待当前重置或切图结束';
    if(document.querySelector('#modal-root.open,#evt-pick.open'))return '请先处理游戏弹窗';
    if(pilotBusy7||pilot7?.cycle166?.owns||pilot7?.slots164?.owns)return '正在执行操作，结束后再试';
    return '';
  }
  box.addEventListener('toggle',()=>{if(!box.open)cancelRead();paint();if(!hud)window.dispatchEvent(new Event('pcp-panel140'))});
  // A scripted .click() can generate a trusted change event on a checkbox.
  // Block its default action before the browser toggles the control.
  box.addEventListener('click',e=>{
    if(!e.isTrusted&&e.target.closest('label,input,select'))e.preventDefault();
  },true);
  box.addEventListener('change',e=>{
    e.stopPropagation();
    if(e.target!==goal&&e.target!==rotate&&e.target!==flash)return;
    if(!e.isTrusted||!visible()||!box.open||!owner||owner!==PCP.ugOwner(saveSnapshot)||session&&session!==pilot7)return paint();
    if(session){
      if(!session.saved216||session.end<=Date.now())return paint();
      const why=blocked();if(why)return paint(why);
      let note;
      if(e.target===goal){
        session.goal216=goal.value;
        routeIntent216(session);
        note='目标已改为'+(PCP.tasks83[goal.value]||'原轮班')+'，下次检查生效';
      }else if(e.target===rotate){
        session.rotate=rotate.checked;
        session.lines=session.rotate?[100,...PCFarm150.target(session.earn162?.level).lines]:null;
        session.checkTeam=0;session.fail8=0;
        note=session.rotate?'下次空档按喂糖线检查乘客':'停止换乘客，保留当前队伍';
      }else if(e.target===flash){
        session.flash=flash.checked;session.nextMap=0;
        note=session.flash?'下次空档检查补闪':'停止补排，保留已有预约';
      }else return;
      session.revision216=(session.revision216||0)+1;
      pilotSave7();pilotNote7(note);
    }
    request216++;cancelRead();
    Object.assign(settings216(owner),{goal:goal.value,flash:flash.checked,rotate:rotate.checked});
    refreshPilot216();
  });
  async function command216(e){
    e.stopPropagation();
    const fast=e.currentTarget===quick;
    const b=e.target.closest(fast?'button[data-quick216]':'button[data-night-action]');
    if(!e.isTrusted||!b||b.hidden||b.disabled||!visible())return;
    if(fast?(quick.hidden||box.open||!quick.isConnected||e.detail>1):!box.open)return;
    const key=PCP.ugOwner(saveSnapshot),action=fast?b.dataset.quick216:b.dataset.nightAction;
    if(fast&&action==='cancel'&&directRead){cancelRead();return paint('已取消启动')}
    if(busy)return;
    if(!key||owner!==key||session&&session!==pilot7)return paint('进度已变化，请重新选择');
    if(action==='stop'){
      if(session)pilotStop7('手动结束，保留原有队列');
      return paint('轮班已结束，保留原有队列');
    }
    if(action==='pause'){
      if(!session?.on)return paint();
      if(pilotBusy7&&!session.saved216||session.cycle166?.owns||session.slots164?.owns)return paint('正在执行操作，结束后再试');
      if(session.saved216){session.revision216=(session.revision216||0)+1;interruptClock216(session,Date.now())}
      session.on=false;session.interrupted=true;
      pilotNote7('已暂停轮班，保留结束时间');
      return paint();
    }
    const why=blocked();if(why)return paint(why);
    if(action==='resume'){
      if(!session?.interrupted||session.end<=Date.now())return paint('本轮已到期');
      if(!teamReceipt216(session,saveSnapshot))return paint('名单与换队目标不符，不重复换队，请核对后结束本轮');
      const current=session;pilotCommand7({action,owner:key});
      return paint(current.on?'':'尚未恢复，请检查前台同步');
    }
    if(action!=='start'||session||pilot7?.on)return paint('已有任务，等待状态更新');
    // The closed HUD does not render form fields. Read the same account's
    // latest choices, including edits just made from the native team panel.
    if(fast){
      const opts=settings216(key);
      goal.value=opts.goal;flash.checked=opts.flash;rotate.checked=opts.rotate;
    }
    if(savingRoutes216)return paint('正在保存轮班，请稍后启动');
    const clicked=Date.now(),intent=++request216,chosen=goal.value;
    const id=++ticket,previous=pilot7,wantFlash=flash.checked,wantRotate=rotate.checked,storageKey='pcp.earn164.'+key;
    directRead=fast;busy=true;paint();
    const expire=setTimeout(()=>{
      if(ticket!==id||!busy)return;
      cancelRead();paint('读取设置超时，未启动');
    },15000);
    try{
      const scheduleKey='pcp.schedule216.'+key;
      const custom='pcp.routes216.'+key;
      const trainingKey='pcp.training216.'+key;
      const values=await settingsRead216([storageKey,scheduleKey,custom,trainingKey]);
      if(id!==ticket||!visible()||(fast?box.open||!quick.isConnected:!box.open))return;
      if(intent!==request216||chosen!==goal.value||Date.now()-clicked>15000)return paint('请求已过期，请重新启动');
      if(wantFlash!==flash.checked||wantRotate!==rotate.checked||key!==PCP.ugOwner(saveSnapshot)||pilot7!==previous||pilot7?.on)return paint('进度已变化，请重新选择');
      const guard=blocked();if(guard)return paint(guard);
      const earn162=smartTraining216(values[trainingKey],values[storageKey]);
      if(!earn162)return paint('请先核对喂糖线与切换成本');
      const lines=rotate.checked?[100,...PCFarm150.target(earn162.level).lines]:null;
      const schedule=smartRoutes216(values[custom],values[scheduleKey]);
      if(!schedule)return paint('轮班设置无效，请在空档轮班设置中重选');
      pilotCommand7({action:'start',owner:key,hours:8,objective:'auto',cap:0,...schedule,flash:flash.checked,rotate:rotate.checked,lines,earn162},{clicked,chosen});
      paint(pilotLive7()?'':'未启动，请检查游戏进度');
    }catch(_){if(ticket===id)paint('未能确认启动状态，请检查游戏进度')}
    finally{
      clearTimeout(expire);
      if(ticket===id){
        busy=false;directRead=false;buttons.forEach(btn=>btn.disabled=!owner);
        if(fast)paintQuick(session,owner,directNote);
      }
    }
  }
  box.addEventListener('click',command216);
  if(quick){
    quick.addEventListener('click',command216);
    if(inspect)inspect.onclick=e=>{
      e.stopPropagation();
      if(!e.isTrusted||e.detail>1||busy||!visible()||box.open||quick.hidden||!owner||
          owner!==PCP.ugOwner(saveSnapshot)||!quick.isConnected)return;
      box.open=true;paint();
      const ended=!session&&!totals.hidden&&pilot7?.owner===owner&&pilot7.saved216;
      if(ended)reveal(true);
      const target=ended?box.querySelector('[data-report216]'):msg;
      target.tabIndex=-1;
      target.focus({preventScroll:true});
      // Scroll the fixed drawer alone. The host can be mid-list or rotated.
      box.scrollTop+=target.getBoundingClientRect().top-box.getBoundingClientRect().top-12;
    };
    const interrupt=e=>{
      if(e.isTrusted&&directRead&&!quick.contains(e.target)){cancelRead();paint('已取消启动')}
    };
    onWin('pointerdown',interrupt,true);onWin('keydown',interrupt,true);
  }
  if(hud)bar.append(box);else bar.prepend(box);
  document.addEventListener('visibilitychange',()=>{if(document.hidden){cancelRead();if(hud)box.open=false}else paint()});
  // A closed native panel must bind the new owner too. Otherwise its first
  // tap after an account switch immediately collapses the freshly opened UI.
  onWin('pcp-save-ready',()=>{
    if(bar.isConnected&&(box.open||session||pilot7?.on||owner!==PCP.ugOwner(saveSnapshot)))paint();
  });
  const previousRefresh=refreshPilot216;
  refreshPilot216=()=>{previousRefresh?.();paint()};
  return paint;
};
window.__pcpOpen=(force)=>open(force!==false);
window.__pcpIsOpen=()=>!!fr&&!col;
stGet('pcpOpenOnLoad').then(o=>{if(o.pcpOpenOnLoad&&Date.now()-o.pcpOpenOnLoad<2*60000){try{B.storage.local.remove('pcpOpenOnLoad')}catch(e){}if(!fr)open()}});
})();

/* ===== 收起时底部一条细栏（只读，不写存档，不触发重算，只用已经算好的缓存）===== */
(function(){
  const B=globalThis.browser||globalThis.chrome;
  const stGet=k=>new Promise(r=>{try{const p=globalThis.browser?B.storage.local.get(k):B.storage.local.get(k,o=>r(o||{}));if(p&&p.then)p.then(o=>r(o||{}),()=>r({}))}catch(e){r({})}});
  const stSet=o=>{try{B.storage.local.set(o)}catch(e){}};
  const line=document.createElement('div');line.setAttribute('data-pcp','minbar');
  const miniIc=document.createElement('span');miniIc.className='pcp-mini-ic';miniIc.innerHTML='<span class="pcp-mini-copy"><span class="pcp-mini-time"></span><span class="pcp-mini-note"></span></span>';
  const miniTime=miniIc.querySelector('.pcp-mini-time'),miniNote=miniIc.querySelector('.pcp-mini-note');
  miniIc.setAttribute('role','button');miniIc.tabIndex=0;miniIc.setAttribute('aria-label','展开悬浮条');
  miniIc.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();restoreMini()}});
  line.appendChild(miniIc);
  // 0.2.9.2：默认放在顶部左侧（游戏顶部状态栏下面），不碰底部的按钮；约 6 秒后缩成一个小圆标，点一下再展开
  let POS=null,miniT=0,dragged=false;let MINI=false;try{MINI=localStorage.getItem('pcpHudMini')==='1'}catch(_){}
  const setMini=on=>{MINI=!!on;try{localStorage.setItem('pcpHudMini',MINI?'1':'0')}catch(_){}line.classList.toggle('mini',MINI);window.dispatchEvent(new Event('pcp-hud-view'));applySize();applyPos();try{paint&&paint()}catch(_){}};window.__pcpSetMini=setMini;
  let OP=0.78;try{const o=localStorage.getItem('pcpHudOp');if(o!=null&&Number.isFinite(+o))OP=Math.min(.95,Math.max(.25,+o))}catch(_){}
  let viewRefresh216,opacityRevision216=0;
  const applyOp=()=>{viewRefresh216?.();window.__pcpHudOp=OP;line.style.setProperty('--pcp-op',String(OP))};
  const loadPos=()=>new Promise(resolve=>{
    let done=false;
    const finish=value=>{if(!done){done=true;resolve(value)}};
    stGet(['pcpToastPos','pcpHudOp']).then(o=>{
      if(!done&&!opacityRevision216&&Number.isFinite(o.pcpHudOp))OP=Math.min(.95,Math.max(.25,o.pcpHudOp));
      finish(o.pcpToastPos);
    });
    setTimeout(()=>{if(!done)try{finish(JSON.parse(localStorage.getItem('pcpToastPos')||'null'))}catch(_){finish(null)}},1500);
  });
  // Both the original planner and the HUD write this extension preference.
  try{window.__pcpOnCh((c,a)=>{if(a==='local'&&c.pcpHudOp&&Number.isFinite(c.pcpHudOp.newValue)){opacityRevision216++;OP=Math.min(.95,Math.max(.25,+c.pcpHudOp.newValue));try{localStorage.setItem('pcpHudOp',String(OP))}catch(_){}applyOp()}})}catch(_){}
  let POSOK=false;loadPos().then(v=>{if(v&&Number.isFinite(v.x))POS=v;POSOK=true;applyOp();applyPos()});
  function clamp(x,y){const w=line.offsetWidth||40,h=line.offsetHeight||30;return {x:Math.max(4,Math.min(innerWidth-w-4,x)),y:Math.max(4,Math.min(innerHeight-h-4,y))}}
  // 默认位置：左边有侧栏（宽屏）时贴在侧栏右边、顶部状态栏下面；窄屏贴左上。都不压按钮
  function defPos(){let x=8;try{const sd=document.querySelector('#side, aside.side, #sidebar');if(sd){const r=sd.getBoundingClientRect();if(r.width>60&&r.right<innerWidth*.6&&r.height>innerHeight*.3)x=Math.round(r.right+8)}}catch(e){}
    let y=Math.min(64,Math.max(8,innerHeight*.07));try{const hd=document.querySelector('#topbar, header, .topbar');if(hd){const r=hd.getBoundingClientRect();if(r.height>20&&r.bottom<200&&x>8)y=Math.round(r.bottom+6)}}catch(e){}
    return {x,y}}
  // 每轮只读取一次控件布局，优先保留原位置。
  let FDC=null,FDT=0,FDW='';
  function freeDefault(){
    const w=line.offsetWidth||48,h=line.offsetHeight||44,t=Date.now();
    const key=[innerWidth,innerHeight,w,h].join('/');
    if(FDC&&FDW===key&&t-FDT<20000)return FDC;
    FDT=t;FDW=key;
    const d=defPos(),choices=[clamp(d.x,d.y)];
    for(const y of [d.y,innerHeight-h-8,(innerHeight-h)/2,8]){
      for(const x of [8,innerWidth-w-8])choices.push(clamp(x,y));
    }
    const costs=choices.map(()=>0);
    const expandedTeam=document.querySelector('#screen-team.active [data-pcp=night216][open]');
    for(const el of document.querySelectorAll('button,[role=button],a,input,select,.info-tip,[data-pcp=market72] summary,[data-pcp=team-eta-fold] summary,[data-pcp=training-fold] summary,[data-first216],[data-tower-list216],[data-pcp=night216],[data-pcp=map216],[data-pcp=map-targets],#screen-casino.active [data-strip166]')){
      const widget=el.closest('[data-pcp]')?.dataset.pcp;
      const dispatch=widget==='guide216'||widget==='review216'||el.closest('[data-tower-pair216]')||widget==='raidChoices216'||widget==='improve216'||widget==='training-fold'||widget==='team-eta-fold'||el.hasAttribute('data-first216')||el.hasAttribute('data-strip166')||el.hasAttribute('data-fast166')||el.hasAttribute('data-batch8')||el.hasAttribute('data-ug-go')||el.hasAttribute('data-tower216')||el.hasAttribute('data-tower-list216');
      const night=el.dataset?.pcp==='night216'||el.dataset?.pcp==='map216'||el.dataset?.pcp==='map-targets';
      const editing=expandedTeam?.contains(el);
      if(!editing&&!dispatch&&!night&&widget&&widget!=='training140'&&widget!=='market72')continue;
      if(night&&!el.closest('[id^="screen-"].active'))continue;
      const r=el.getBoundingClientRect();
      if(!r.width||!r.height||r.bottom<0||r.top>innerHeight)continue;
      choices.forEach(({x,y},i)=>{
        const area=Math.max(0,Math.min(r.right,x+w+4)-Math.max(r.left,x-4))*Math.max(0,Math.min(r.bottom,y+h+4)-Math.max(r.top,y-4));
        if(area)costs[i]+=(editing?10000:dispatch?1000:night?50:1)+area/(r.width*r.height);
      });
    }
    return FDC=choices[costs.indexOf(Math.min(...costs))];
  }
  function applyPos(){line.classList.toggle('scrollable',!MINI&&line.scrollHeight>line.clientHeight);if(!POSOK&&!POS)return;const d=POS||freeDefault();const c=clamp(d.right?innerWidth-line.offsetWidth-4:d.x,d.bottom?innerHeight-line.offsetHeight-4:d.y);line.style.setProperty('left',c.x+'px','important');line.style.setProperty('top',c.y+'px','important');line.style.setProperty('bottom','auto','important');line.style.setProperty('right','auto','important')}
  // 0.2.9.3：不再 6 秒后自动缩成小图标（0.2.9.2 变小就是因为这个，加上字号被压到 13–14px、只剩一行）
  function scheduleMini(){clearTimeout(miniT);/* 0.4.1.6：只有用户自己把悬浮条拖到很小才会缩成图标，绝不自己缩 */if(line.classList.contains('mini')!==MINI){line.classList.toggle('mini',MINI);window.dispatchEvent(new Event('pcp-hud-view'));applySize()}if(!POS)applyPos()}
  // 拖动（手指和鼠标都行），拖到哪记到哪，始终留在屏幕里；拖动不算点击
  line.addEventListener('pcp-hud-layout',applyPos);
  onWin('pcp-panel140',()=>{if(!POS&&!dg&&!dead()){FDC=null;applyPos()}});
  // Reposition only a default HUD covering a dispatch, tower or casino action after
  // scrolling settles. Never move a user-pinned HUD or scroll the page.
  function revealBay216(){
    if(POS||dg||dead()||paused||document.hidden||!line.isConnected)return;
    const host=document.querySelector('#screen-underground.active #ug-root,#screen-raid.active #raid-root,#screen-team.active:has([data-pcp=team-eta-fold],[data-pcp=improve216],[data-pcp=night216][open]),#screen-casino.active [data-strip166],:is(#screen-map,#screen-adventure,#screen-team).active>[data-pcp=routes169]:has([data-pcp=review216]:not([hidden]))');
    if(!host)return;
    const hud=line.getBoundingClientRect();
    for(const el of host.querySelectorAll('[data-pcp=night216][open] :is(button,select,input),[data-tower-pair216] button,:is([data-pcp=review216],[data-pcp=improve216],[data-pcp=raidChoices216]) :is(button,select),[data-pcp=team-eta-fold] summary,[data-pcp=training-fold] summary,[data-pcp=training140] button,[data-ug-go],[data-batch8],[data-tower216],[data-tower-list216],[data-fast166],[data-pct166],[data-auto222],[data-loop224],[data-policy213],[data-mode225]')){
      const r=el.getBoundingClientRect();
      if(r.width&&r.height&&r.top<hud.bottom&&r.bottom>hud.top&&r.left<hud.right&&r.right>hud.left){
        FDC=null;applyPos();break;
      }
    }
  }
  onWin('scrollend',revealBay216,{passive:true,capture:true});
  onWin('resize',revealBay216);
  function restoreMini(){setMini(false);scheduleMini();refresh().catch(()=>{})}
  let dg=null,miniGesture=false;
  // Leaving a height-limited screen can expand the HUD below the viewport.
  // Only correct overflow after a real resize, preserving the saved position.
  if(typeof ResizeObserver==='function'){
    const bounds216=new ResizeObserver(()=>{
      if(dead()||!line.isConnected){bounds216.disconnect();return}
      if(dg||document.hidden)return;
      const r=line.getBoundingClientRect();
      if(r.width&&r.height&&(r.right>innerWidth||r.bottom>innerHeight))applyPos();
    });
    bounds216.observe(line);
  }
  onWin('pointerdown',e=>{if(e.isTrusted&&e.isPrimary)miniGesture=false},true);
  onWin('click',e=>{
    if(!miniGesture||!e.isTrusted||!e.detail)return;
    miniGesture=false;e.stopImmediatePropagation();e.preventDefault();
  },true);
  const NOOPEN_ALL='[data-pcp=hudgrip],[data-pcp=hud-lights],[data-pcp=hud-tl],[data-pcp=pause],[data-pcp=foot],[data-pcp=wgrid],[data-pcp=lvbox],[data-pcp=wlcancel],[data-pcp=wlnotice-x],button,select,input,a';let lastNoOpenDown=0;
  line.addEventListener('pointerdown',e=>{lastNoOpenDown=0;if(e.target&&e.target.closest&&e.target.closest(NOOPEN_ALL)){lastNoOpenDown=Date.now();window.__pcpResettingUntil=Math.max(window.__pcpResettingUntil||0,Date.now()+1500)}},true);
  line.addEventListener('pointerdown',e=>{if(e.button!=null&&e.button!==0)return;if(e.target&&e.target.closest&&e.target.closest(NOOPEN_ALL))return;if(!MINI&&!e.target.closest('[data-pcp=hud-drag]'))return;const r=line.getBoundingClientRect();dg={mini:MINI&&e.isTrusted&&e.isPrimary,id:e.pointerId,x0:e.clientX,y0:e.clientY,lx:r.left,ly:r.top,before:POS,moved:false};try{line.setPointerCapture(e.pointerId)}catch(_){}});
  line.addEventListener('pointermove',e=>{if(!dg||e.pointerId!==dg.id)return;const dx=e.clientX-dg.x0,dy=e.clientY-dg.y0;if(!dg.moved&&Math.hypot(dx,dy)<6)return;dg.moved=true;const c=clamp(dg.lx+dx,dg.ly+dy);POS=c;line.style.setProperty('left',c.x+'px','important');line.style.setProperty('top',c.y+'px','important');try{window.__pcpPlaceReset&&window.__pcpPlaceReset(true)}catch(_){}});
  const endDrag=e=>{if(!dg||(e.pointerId!=null&&e.pointerId!==dg.id))return;
    if(e.type==='pointercancel'){POS=dg.before;dg=null;applyPos();return}
    if(dg.moved&&POS){
      const dx=innerWidth-line.offsetWidth-POS.x,dy=innerHeight-line.offsetHeight-POS.y;
      POS.right=dx<=24&&dx<POS.x;POS.bottom=dy<=24&&dy<POS.y;
      if(POS.x<=24)POS.x=4;
      if(POS.y<=24)POS.y=4;
      applyPos();
    }
    if(dg.mini&&MINI&&e.isTrusted&&e.type==='pointerup'){
      miniGesture=true;
      if(!dg.moved&&Math.hypot(e.clientX-dg.x0,e.clientY-dg.y0)<6){
        dg=null;restoreMini();return;
      }
    }
    if(dg.moved){dragged=true;if(!POS){const r=line.getBoundingClientRect();POS={x:r.left,y:r.top}}if(POS){try{window.__pcpPlaceReset&&window.__pcpPlaceReset()}catch(_){}stSet({pcpToastPos:POS});try{localStorage.setItem('pcpToastPos',JSON.stringify(POS));}catch(err){}}setTimeout(()=>{dragged=false},50)}dg=null};
  line.addEventListener('pointerup',endDrag);line.addEventListener('pointercancel',endDrag);onWin('pointerup',endDrag,true);
  // 0.2.9.3：右下角的小三角可以拖着改大小。大一点多显示几行（按重要程度排），小一点少显示；大小记在扩展存储里
  const ROWH=24,HMINW=56,HMINR=3,HCOLW=72,HCOLH=44;let HSHR=false,HSZ0=null;const defSize=()=>({w:Math.min(innerWidth-16,440),h:innerWidth<=480?11*20+48:7*ROWH+48});let HSZ=defSize(),HMAN=false;stGet('pcpHudSize').then(o=>{const v=o&&o.pcpHudSize;if(v&&Number.isFinite(v.w)&&Number.isFinite(v.h)){HSZ=v;HMAN=true;applySize();refresh().catch(()=>{})}});
  const grip=document.createElement('span');grip.setAttribute('data-pcp','hudgrip');grip.textContent='◢';grip.title='拖这里改大小';
  Object.assign(grip.style,{position:'absolute',right:'0',bottom:'0',width:'24px',height:'24px',display:'flex',alignItems:'flex-end',justifyContent:'flex-end',padding:'0 2px 1px 0',boxSizing:'border-box',fontSize:'12px',color:'#9ec1ff',cursor:'nwse-resize',touchAction:'none',opacity:'.85'});
  function fitSize(v){const mw=Math.min(HMINW,innerWidth-8),mh=Math.min(30,innerHeight-8);return {w:Math.max(mw,Math.min(innerWidth-8,Math.round(v.w))),h:Math.max(mh,Math.min(innerHeight-8,Math.round(v.h)))}}
  function applySize(){
    line.classList.toggle('sized',!MINI);
    const manual=(HMAN||HSHR)&&HSZ;
    const size=fitSize(manual?HSZ:defSize());
    const px=(k,v)=>v==null?line.style.removeProperty(k):line.style.setProperty(k,v+'px','important');
    px('width',MINI?null:manual?Math.max(Math.min(246,innerWidth-8),size.w):
      Math.min(innerWidth-16,[288,390,492][hudMode]));
    px('height',manual&&!MINI&&!pureAFK?Math.max(98,size.h):null);
    line.style.removeProperty('min-height');
  }

  let rz=null,resizeFrame=0;
  function restoreHud(){
    POS=null;HSZ=defSize();HMAN=HSHR=allRows=false;hudMode=1;
    try{localStorage.removeItem('pcpToastPos');localStorage.removeItem('pcpHudMode')}catch(_){}
    stSet({pcpToastPos:null,pcpHudSize:null});applyHudMode();applySize();applyPos();
    HSIG='';HIN={};refresh().catch(()=>{});
  }
  grip.title='拖动缩放 · 双击复位';grip.tabIndex=0;
  grip.setAttribute('role','button');grip.setAttribute('aria-label','复位悬浮条，方向键调整大小');
  grip.addEventListener('dblclick',restoreHud);
  grip.addEventListener('keydown',e=>{
    if(e.key==='Enter'||e.key===' '){e.preventDefault();restoreHud();return}
    if(!e.key.startsWith('Arrow'))return;
    e.preventDefault();e.stopPropagation();
    const r=line.getBoundingClientRect();
    HSZ=fitSize({w:r.width+(e.key==='ArrowLeft'?-12:e.key==='ArrowRight'?12:0),h:r.height+(e.key==='ArrowUp'?-12:e.key==='ArrowDown'?12:0)});
    HMAN=true;applySize();applyPos();stSet({pcpHudSize:HSZ});
  });
  grip.addEventListener('pointerdown',e=>{e.stopPropagation();e.preventDefault();const r=line.getBoundingClientRect();rz={id:e.pointerId,x0:e.clientX,y0:e.clientY,w:r.width,h:r.height};HSZ0=HSZ?{...HSZ}:null;rz.man=HMAN;clearTimeout(miniT);try{grip.setPointerCapture(e.pointerId)}catch(_){}});
  grip.addEventListener('pointermove',e=>{if(!rz||e.pointerId!==rz.id)return;e.stopPropagation();const r=line.getBoundingClientRect();const raw={w:Math.min(rz.w+e.clientX-rz.x0,innerWidth-r.left-4),h:Math.min(rz.h+e.clientY-rz.y0,innerHeight-r.top-4)};
    if(raw.w<=HCOLW||raw.h<=HCOLH){const id=rz.id;rz=null;HSZ=HSZ0||HSZ;HSHR=false;try{grip.releasePointerCapture(id)}catch(_){}dragged=true;setTimeout(()=>{dragged=false},80);setMini(true);return}
    HSHR=true;HSZ=fitSize(raw);
    if(!resizeFrame)resizeFrame=window.requestAnimationFrame(()=>{resizeFrame=0;if(rz)applySize()});
  });
  const endRz=e=>{
    if(!rz||e.pointerId!==rz.id)return;
    e.stopPropagation();
    if(resizeFrame)window.cancelAnimationFrame(resizeFrame);
    resizeFrame=0;
    if(e.type==='pointercancel'){HSZ=HSZ0;HMAN=rz.man}
    else if(HSHR){HMAN=true;stSet({pcpHudSize:HSZ})}
    rz=null;HSHR=false;applySize();applyPos();refresh().catch(()=>{});
    window.__pcpPlaceReset?.();
  };
  grip.addEventListener('pointerup',endRz);grip.addEventListener('pointercancel',endRz);grip.addEventListener('click',e=>{e.stopPropagation();e.preventDefault()},true);
  Object.assign(line.style,{position:'fixed',left:'8px',top:'64px',bottom:'auto',transform:'none',zIndex:2147483644,display:'none',alignItems:'center',gap:'8px',touchAction:'none',
    maxWidth:'min(560px,98vw)',padding:'6px 14px',borderRadius:'12px',background:'linear-gradient(180deg,rgba(26,32,58,.96),rgba(14,18,34,.96))',border:'2px solid #5b7fd6',color:'#f4f7ff',
    font:'15px/1.5 sans-serif',boxShadow:'0 3px 0 #0a0e1c,0 6px 16px #000b,inset 0 1px 0 #ffffff22',cursor:'pointer',whiteSpace:'normal',overflow:'hidden'});
  line.title='点一下打开规划器';
  // 0.2.9.17：底部（重置/自动/透明）、练级条、野生倒数格子整块不是「打开规划器」的区域：
  // 捕获阶段直接放行（不拦截，让按钮自己的处理照常跑），冒泡到悬浮条时再拦住，不让事件漏给游戏页。
  // 拖动时悬浮条会抓住指针，点击的 target 会变成悬浮条本身，所以按点击坐标找真正点到的那一格
  const hitOf=e=>{let t=e.target;if(t===line&&(e.clientX||e.clientY)){try{t=document.elementFromPoint(e.clientX,e.clientY)||t}catch(_){}}return t};
  const inNoOpen=e=>{if(Date.now()-lastNoOpenDown<900)return true;const t0=e.target;if(t0&&t0.closest&&t0.closest(NOOPEN_ALL))return true;const t=hitOf(e);return !!(t&&t.closest&&t.closest(NOOPEN_ALL))};
  line.addEventListener('click',e=>{if(inNoOpen(e))e.stopPropagation()},false);
  line.addEventListener('click',e=>{if(!e.isTrusted)return;if(Date.now()-(window.__pcpTlAt||0)<1300){e.stopPropagation();return}if(inNoOpen(e))return;e.stopPropagation();if(dragged)return;if(e.target.closest&&hitOf(e).closest('[data-pcp=clock]')){setMini(true);return;}if(hitOf(e).closest('[data-pcp=hud-drag]'))return;if(MINI)return;
    const ht=hitOf(e);const j=ht.closest&&ht.closest('[data-pcp-jump]');const jump=j&&j.getAttribute('data-pcp-jump');
    if(jump){window.__pcpOpenJump=jump;window.__pcpOpen?.(true)}
  },true);
  document.documentElement.appendChild(line);if(MINI)line.classList.add('mini');
  const clock=document.createElement('span');clock.setAttribute('data-pcp','clock');
  let hudMode=1;
  try{const mode=localStorage.getItem('pcpHudMode');if(mode!=null&&/^[012]$/.test(mode))hudMode=Number(mode)}catch(_){}
  function applyHudMode(){viewRefresh216?.();line.dataset.mode=['small','medium','large'][hudMode];clock.title='缩成时钟';clock.setAttribute('aria-label',clock.title);}applyHudMode();
  Object.assign(clock.style,{fontVariantNumeric:'tabular-nums',fontWeight:'700',color:'#9ec1ff',letterSpacing:'.02em',minWidth:'3.2em'});
  const body=document.createElement('span');body.style.display='inline-flex';body.style.alignItems='center';body.style.gap='8px';body.style.minWidth='0';body.style.overflow='hidden';
  // 手机窄屏：底栏改成「时钟 + 最多三行」，每条信息单独一行，不再被右边截掉；电脑宽屏保持原来的一行
  const mcss=document.createElement('style');mcss.setAttribute('data-pcp','minbar-style');
  mcss.textContent=`
html.pcp-night #screen-adventure canvas.weather-fx{visibility:hidden!important}
html.pcp-night #screen-adventure :is(.art,.sprite,.shiny-glint,.tglow,.sprbox img){filter:none!important;box-shadow:none!important}
html.pcp-night #screen-adventure :is(.shiny-glint,.tglow){animation-play-state:paused!important}
html.pcp-night [data-pcp=minbar] :is(.pcp-lv,.pcp-wgrid,.pcp-wgrid-h,[data-pcp=perfline]){display:none!important}
[data-pcp=fbar]{background:#1b2332!important;box-shadow:0 -2px 16px #0002;border-color:#384a61!important}
[data-pcp=fbar] [data-pcp=tbclock]{font:600 14px/1.5 system-ui!important;background:none!important;color:#d2e3f4!important;border:none!important}
[data-pcp=hud-actions]{display:flex;gap:4px;align-items:center;flex-wrap:wrap;flex:1 0 100%;min-width:0}
[data-pcp=minbar].mini [data-pcp=hud-actions]{display:contents}
[data-pcp=minbar].mini [data-pcp=hud-actions] :is([data-pcp=afk],[data-pcp=btn]){display:none!important}
[data-pcp=hud-actions] [data-pcp=btn]{position:relative;min-height:34px;padding:4px 10px;font:700 13px system-ui;border:none;border-radius:10px;color:#081b32;touch-action:manipulation}
[data-pcp=afk]{display:inline-flex;align-items:center;gap:5px;padding:4px 7px;min-height:34px;border-radius:10px;border:1px solid #405169;background:#1b2332;color:#d2e3f4;font:600 13px/1.4 system-ui;touch-action:manipulation}
[data-pcp=afk] i{display:block;width:31px;height:18px;background:#48576b;border-radius:15px;position:relative}
[data-pcp=afk] i:before{content:'';position:absolute;top:3px;left:3px;width:12px;height:12px;border-radius:50%;background:white}
[data-pcp=afk][aria-checked=true] i{background:#74e2c6}
[data-pcp=afk][aria-checked=true] i:before{left:16px;background:#14202a}
[data-pcp=fbar][data-edge=snap]{box-shadow:inset 0 3px #74e2c6}
[data-pcp=fbar][data-edge=fold]{box-shadow:inset 0 3px #ffda99}
[data-pcp=grip-r]{position:fixed;z-index:2147483647;width:42px;height:42px;touch-action:none;cursor:nwse-resize;border-bottom-right-radius:14px;background:linear-gradient(135deg,transparent 52%,#1e3047 54%)}
[data-pcp=grip-r] i{position:absolute;bottom:4px;right:4px;width:15px;height:15px;border:solid #98cbee;border-width:0 4px 4px 0;border-radius:0 0 11px 0;pointer-events:none}
[data-pcp=grip-r]:is(:active,:focus-visible) i{border-color:#74e2c6}
[data-pcp=minbar][data-afk="1"] :is(.pcp-lv,.pcp-foot,.pcp-wildmod,.pcp-wgrid,[data-pcp=perfline]){display:none!important}
[data-pcp=minbar][data-afk="1"]:not(.mini){height:auto!important;min-height:40px!important;max-height:24vh!important}
[data-pcp=minbar]{align-items:flex-start!important;text-align:left!important;font-size:15px!important;line-height:1.5!important}
[data-pcp=minbar] [data-pcp=clock]{font-size:18px!important;line-height:1.35;padding:1px 6px;border-radius:8px;color:#ffe27a!important;font-weight:800!important;background:#1a2248cc;border:1px solid #ffd66688;text-shadow:0 0 6px #ffd666aa,0 1px 0 #000;letter-spacing:.04em;min-width:3.6em;text-align:center}
[data-pcp=minbar] .pcp-mb-body{display:flex!important;flex-direction:column;align-items:flex-start!important;gap:1px;flex:1 1 auto;overflow:visible!important;white-space:normal!important}
[data-pcp=minbar] .pcp-ml{display:block;white-space:normal;overflow-wrap:anywhere;max-width:100%;font-weight:600}
[data-pcp=minbar] .pcp-ml:nth-child(n+3){display:none}
[data-pcp=minbar] .pcp-ic{display:inline-block;width:1.6em;text-align:center;margin-right:2px}
@media (max-width:699px){
[data-pcp=minbar]{gap:8px!important;padding:6px 12px!important;left:4px!important;right:78px!important;transform:none!important;max-width:none!important;width:auto!important;box-sizing:border-box!important;overflow:visible!important;font-size:16.5px!important}
[data-pcp=minbar] [data-pcp=clock]{font-size:19px!important}
[data-pcp=minbar] .pcp-ml:nth-child(n+3){display:block}
[data-pcp=minbar] .pcp-ml:nth-child(n+5){display:none}
}`;
  mcss.textContent+=`
[data-pcp=minbar]{left:8px!important;right:auto!important;bottom:auto!important;transform:none!important;width:auto!important;max-width:min(420px,calc(100vw - 16px))!important;padding:5px 10px!important;border-radius:18px!important;gap:6px!important;font-size:15px!important;align-items:center!important;cursor:grab}
[data-pcp=minbar] [data-pcp=clock]{font-size:17px!important;line-height:22px!important;min-width:3.4em!important}
[data-pcp=minbar] .pcp-mb-body{flex-direction:row!important;align-items:center!important;gap:6px!important;white-space:nowrap!important;overflow:hidden!important}
[data-pcp=minbar] .pcp-ml{display:none!important;white-space:normal!important;overflow:visible;text-overflow:clip;overflow-wrap:anywhere;max-width:min(420px,calc(100vw - 90px));font-size:15px}
[data-pcp=minbar] .pcp-ml.on{display:block!important}
[data-pcp=minbar] .pcp-more{font-size:12px;opacity:.8;flex:none}
[data-pcp=minbar].sized{max-width:calc(100vw - 8px)!important;align-items:flex-start!important;border-radius:14px!important;padding:5px 26px 5px 10px!important;box-sizing:border-box!important}
[data-pcp=minbar].sized .pcp-mb-body{flex-direction:column!important;align-items:flex-start!important;white-space:normal!important;gap:1px!important;flex:1 1 auto}
[data-pcp=minbar].sized .pcp-ml{display:none!important;white-space:normal!important;overflow:visible!important;text-overflow:clip!important;overflow-wrap:anywhere;max-width:100%!important;line-height:1.35;font-size:15px}
[data-pcp=minbar].sized .pcp-ml.on{display:block!important}
[data-pcp=minbar].mini [data-pcp=hudgrip]{display:none!important}
[data-pcp=minbar].mini{padding:4px 9px!important;border-radius:16px!important}
[data-pcp=minbar].mini .pcp-mb-body{display:none!important}
[data-pcp=minbar].mini [data-pcp=clock]{display:none!important}
[data-pcp=minbar] .pcp-mini-ic{display:none;font-size:16px;line-height:1.2}
[data-pcp=minbar].mini[data-mode] .pcp-mb-body,[data-pcp=minbar].mini [data-pcp=hud-lights],[data-pcp=minbar].mini [data-pcp=foot],[data-pcp=minbar].mini [data-pcp=wildmod],[data-pcp=minbar].mini [data-pcp=wgrid],[data-pcp=minbar].mini [data-pcp=lvbox],[data-pcp=minbar].mini [data-pcp=hudgrip]{display:none!important}
[data-pcp=minbar] [data-pcp=hud-lights]{display:inline-flex;align-items:center;gap:2px;flex:none;margin-right:2px;touch-action:manipulation}
[data-pcp=minbar] [data-pcp=hud-tl]{display:inline-flex;align-items:center;justify-content:center;width:28px;min-width:28px;height:30px;padding:0;margin:0;border:0;background:transparent;cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent;flex:none}
[data-pcp=minbar] [data-pcp=hud-tl] span{display:inline-flex;align-items:center;justify-content:center;width:18px;height:18px;border-radius:50%;font:900 12px/18px -apple-system,sans-serif;color:rgba(50,0,0,.78);box-shadow:inset 0 0 0 1px rgba(0,0,0,.25),0 1px 2px rgba(0,0,0,.35);pointer-events:none;transition:transform .08s ease}
@media(max-width:430px){[data-pcp=minbar] [data-pcp=hud-tl]{width:30px;min-width:30px;height:32px}[data-pcp=minbar] [data-pcp=hud-tl] span{width:19px;height:19px;font-size:13px;line-height:19px}}
[data-pcp=minbar].mini[data-mode]{width:auto!important;min-width:0!important;max-width:none!important;padding:4px 8px!important;border-radius:16px!important;flex-wrap:nowrap!important;cursor:pointer}
[data-pcp=minbar].mini .pcp-mini-ic{display:inline-flex;min-width:90px;cursor:pointer;font-size:24px;min-height:44px;align-items:center;justify-content:center}
[data-pcp=minbar].mini .pcp-mini-ic::after{content:'展开';font:700 16px sans-serif;margin-left:6px}
[data-pcp=minbar].mini[data-paused="0"] [data-pcp=pause]{width:54px;min-height:40px;padding:3px 1px!important;box-sizing:border-box}
[data-pcp=minbar].mini[data-paused="1"] [data-pcp=pause]{max-width:48vw;white-space:normal!important}
[data-pcp=minbar].mini[data-paused="1"] [data-pcp=pause]{display:inline-block!important;visibility:visible!important;pointer-events:auto!important;flex:none!important}

[data-pcp=minbar] .pcp-ml .pcp-sub{display:block;font-size:12px;font-weight:600;opacity:.92;line-height:1.3;margin-top:1px}
[data-pcp=minbar]{background:linear-gradient(180deg,rgba(26,32,58,var(--pcp-op,.78)),rgba(14,18,34,var(--pcp-op,.78)))!important}
[data-pcp=minbar]{flex-wrap:wrap!important}
[data-pcp=minbar] .pcp-foot{display:flex;flex-wrap:wrap;align-items:center;gap:4px;flex:1 0 100%;width:100%;margin-top:2px;padding-top:2px;border-top:1px solid #ffffff1a;box-sizing:border-box}
[data-pcp=minbar] .pcp-foot button,[data-pcp=minbar] .pcp-foot select{min-height:28px;height:auto;border-radius:6px;font:700 11.5px/1.2 sans-serif;padding:3px 8px;border:1px solid #ffd666aa;background:#2a3558;color:#f4f7ff}
[data-pcp=minbar] .pcp-foot select{max-width:150px;padding:0 2px}
[data-pcp=minbar] .pcp-foot button.pcp-go{background:#2b8a3e;border-color:#ffd666}
[data-pcp=minbar] .pcp-foot button.pcp-stop{background:#d6336c;border-color:#fff}
[data-pcp=minbar] .pcp-foot button.pcp-rst{background:#4a5568;border-color:#8a93a8;color:#fff;font-size:11px;padding:0 8px}
[data-pcp=minbar] .pcp-foot .pcp-op{display:flex;align-items:center;gap:2px;font:600 10px/1 sans-serif;opacity:.85}
[data-pcp=minbar] .pcp-foot input[type=range]{width:56px;height:12px;margin:0;accent-color:#6ab0ff}
[data-pcp=minbar] .pcp-wgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(44px,1fr));gap:3px;width:100%;margin-top:4px;margin-bottom:2px}
[data-pcp=minbar] .pcp-wgrid-h{grid-column:1/-1;font:700 12px/1.2 sans-serif;opacity:.95;margin:2px 0 0}
[data-pcp=minbar] .pcp-wc{position:relative;display:block;padding:0;overflow:hidden;aspect-ratio:1/1;border-radius:6px;background:#ffffff12;border:1px solid #ffffff22}
[data-pcp=minbar] .pcp-priority{position:relative;border:2px solid #ffd44d!important;box-shadow:0 0 0 1px #ffae19,0 0 12px #ffcf4699!important}
[data-pcp=minbar] .pcp-priority::before{content:"";position:absolute;inset:-2px;border-radius:inherit;z-index:2;pointer-events:none;box-shadow:inset 0 0 0 2px #fff7c2,0 0 10px 1px #ffd84d!important;opacity:.78}
@media(prefers-reduced-motion:no-preference){[data-pcp=minbar] .pcp-priority::before{animation:pcpGoldShimmer 2.4s ease-in-out infinite!important}}
@keyframes pcpGoldShimmer{0%,100%{opacity:.42}35%{opacity:1}55%{opacity:.58}75%{opacity:.95}}
[data-pcp=minbar] .pcp-wc img{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;transform-origin:50% 80%;transform:scale(2.2);image-rendering:pixelated;display:block}
[data-pcp=minbar] .pcp-wc b{position:absolute;left:2px;top:1px;z-index:1;font:800 9px/1 sans-serif;opacity:.95;text-shadow:0 0 2px #000,0 0 2px #000,1px 1px 0 #000,-1px -1px 0 #000}
[data-pcp=minbar] .pcp-wc .pcp-evo{position:absolute;right:1px;bottom:0;z-index:1;font:800 9px/1 sans-serif;font-style:normal;color:#ffe27a;text-shadow:0 0 2px #000,0 0 2px #000}
[data-pcp=minbar] .pcp-wgrid.fold .pcp-wc{display:none}
[data-pcp=minbar] .pcp-wgrid-h{cursor:pointer}
[data-pcp=minbar] .pcp-wgrid{cursor:pointer}
[data-pcp=minbar] .pcp-wildmod{width:100%;margin-top:4px;padding:6px 8px;border-radius:10px;background:#1a2748cc;border:1.5px solid #ffd666aa;cursor:pointer;box-sizing:border-box}
[data-pcp=minbar] .pcp-wildmod b{color:#ffe27a}
[data-pcp=minbar] .pcp-wildmod small{display:block;margin-top:2px;opacity:.92;font-weight:600;line-height:1.3}
[data-pcp=minbar] .pcp-wc.sh{border:1.5px solid #ffd666;box-shadow:0 0 0 1px #ffd66699,0 0 8px #ffd666aa;background:#ffd66633}
[data-pcp=minbar] .pcp-wc.sh.pcp-priority{overflow:visible!important;border-radius:50%!important;border:2px solid #ffd84d!important;background:radial-gradient(circle,rgba(255,220,90,.42) 0%,rgba(255,190,40,.18) 70%,rgba(255,174,25,.08) 100%)!important;box-shadow:0 0 0 1.5px #fff5b8,0 0 12px #ffd84ddd!important}
[data-pcp=minbar] .pcp-wc.sh.pcp-priority img{border-radius:50%;clip-path:circle(48% at 50% 50%)}
[data-pcp=minbar].sized .pcp-ml.pcp-priority,[data-pcp=minbar][data-mode=large] .pcp-ml.pcp-priority{padding:4px 7px!important}
[data-pcp=minbar] .pcp-wc.sh b{color:#ffe27a;opacity:1}
[data-pcp=minbar] .pcp-wc.sh::after{content:"✨";position:absolute;top:-5px;right:-3px;font-size:10px}
[data-pcp=minbar] .pcp-lv{display:grid;grid-template-columns:repeat(auto-fill,minmax(146px,1fr));gap:2px 3px;width:100%;margin-top:3px;font:700 10.5px/1.15 sans-serif}
[data-pcp=minbar] .pcp-lv .pcp-lvh{grid-column:1/-1;font:600 10px/1.2 sans-serif;opacity:.85}
[data-pcp=minbar] .pcp-lv i{font-style:normal}
[data-pcp=minbar] .pcp-lv i.y{color:#ffd23f}[data-pcp=minbar] .pcp-lv i.r{color:#ff7b7b}
[data-pcp=minbar] .pcp-lv i.g{color:#79edb3}
[data-pcp=minbar] .pcp-lv .pcp-lc{flex-wrap:wrap;max-width:100%}
[data-pcp=minbar] .pcp-lc{position:relative;display:flex;align-items:center;gap:4px;padding:0 3px 0 0;border-radius:5px;background:#ffffff0d;border:1px solid #ffffff14;white-space:nowrap;overflow:hidden}
[data-pcp=minbar] .pcp-lc img{width:18px;height:18px;image-rendering:pixelated;flex:none}
[data-pcp=minbar] .pcp-lc i.na{color:#9aa3b8;font-weight:600}
[data-pcp=minbar] .pcp-lc i.ok{opacity:.75}
[data-pcp=minbar] .pcp-lc u{position:absolute;left:0;bottom:0;text-decoration:none;font:700 8px/1 sans-serif;color:#1a1f33;background:#c9d2e6;border-radius:0 3px 0 4px;padding:1px 2px}

@media (max-width:480px){
[data-pcp=minbar] .pcp-mb-body{white-space:normal!important;min-width:0!important}
[data-pcp=minbar] .pcp-ml,[data-pcp=minbar].sized .pcp-ml{white-space:normal!important;overflow:visible!important;text-overflow:clip!important;overflow-wrap:anywhere;word-break:normal;max-width:calc(100vw - 70px)!important;line-height:20px!important;font-size:14px!important;padding:1px 0}
}
[data-pcp=minbar] .pcp-ml,[data-pcp=minbar].sized .pcp-ml{white-space:normal!important;overflow:visible!important;text-overflow:clip!important;overflow-wrap:anywhere!important}
`;
  mcss.textContent+=`[data-pcp=minbar]{box-shadow:none!important;text-shadow:none!important}
[data-pcp=minbar][data-mode=small] [data-pcp=lvbox],[data-pcp=minbar][data-mode=small] [data-pcp=wgrid],[data-pcp=minbar][data-mode=small] [data-pcp=wildmod],[data-pcp=minbar][data-mode=medium] [data-pcp=wgrid],[data-pcp=minbar][data-mode=medium] [data-pcp=wildmod]{display:none!important}
[data-pcp=minbar][data-mode=large] .pcp-mb-body{flex-direction:column!important;align-items:flex-start!important;white-space:normal!important}
[data-pcp=minbar][data-mode=large] .pcp-ml{display:block!important}`;
  mcss.textContent+=`[data-pcp=minbar][data-story="1"] [data-pcp=perfline],[data-pcp=minbar][data-story="1"] [data-pcp=wildmod],[data-pcp=minbar][data-story="1"] [data-pcp=wgrid],[data-pcp=minbar][data-story="1"] [data-pcp=lvbox]{display:none!important}`;
  mcss.textContent+=`@media(max-width:430px){[data-pcp=minbar].sized{max-width:min(400px,calc(100vw - 12px))!important;max-height:40vh!important;overflow:auto!important;padding:4px 8px!important}[data-pcp=minbar][data-mode=small]{width:auto!important;max-width:calc(100vw - 12px)!important;flex-wrap:nowrap!important;align-items:center!important;border-radius:999px!important;white-space:nowrap!important}[data-pcp=minbar][data-mode=small] .pcp-mb-body{display:flex!important;flex-direction:row!important;white-space:nowrap!important;overflow:hidden!important}[data-pcp=minbar][data-mode=small] .pcp-ml.on{white-space:nowrap!important;overflow:hidden!important;text-overflow:ellipsis!important;max-width:55vw!important}[data-pcp=minbar][data-mode=small] .pcp-sub,[data-pcp=minbar][data-mode=small] [data-pcp=hudgrip]{display:none!important}[data-pcp=minbar] .pcp-foot{gap:3px}[data-pcp=minbar] .pcp-wgrid{grid-template-columns:repeat(auto-fill,minmax(35px,1fr))}[data-pcp=minbar][data-mode=small]:not(.mini){flex-wrap:wrap!important;border-radius:16px!important}[data-pcp=minbar]:not(.mini) .pcp-foot{flex:1 0 100%!important;width:100%!important}}`;
  mcss.textContent+=`
[data-pcp=minbar].sized .pcp-mb-body,[data-pcp=minbar][data-mode=large] .pcp-mb-body{flex-direction:row!important;flex-wrap:wrap!important;align-items:center!important;gap:0 8px!important}
[data-pcp=minbar].sized .pcp-ml,[data-pcp=minbar][data-mode=large] .pcp-ml{line-height:1.3!important;font-size:13px!important;padding:0!important}
[data-pcp=minbar] .pcp-ic{width:auto;margin-right:2px}
[data-pcp=minbar] .pcp-foot{flex-wrap:wrap!important;gap:3px;margin:2px 0 0;padding:2px 0 0}
[data-pcp=minbar].sized:not(.mini){min-width:min(144px,calc(100vw - 12px));overflow-y:auto!important;overscroll-behavior:contain;align-content:flex-start}
@media(min-width:431px){[data-pcp=minbar].sized:not(.mini){max-height:calc(100vh - 8px);max-height:calc(100dvh - 8px)}}
[data-pcp=minbar].sized.scrollable:not(.mini){touch-action:pan-y!important}
[data-pcp=minbar] [data-pcp=clock]{touch-action:none}
@media(max-width:430px){[data-pcp=minbar].sized:not(.mini){padding-right:26px!important}}
[data-pcp=minbar] .pcp-foot button{white-space:nowrap;flex:none}
[data-pcp=minbar] .pcp-foot [data-pcp=autorst]:empty{display:none!important}
[data-pcp=minbar] .pcp-foot [data-pcp=autorst] select{flex-basis:54px!important}
[data-pcp=minbar] .pcp-foot [data-pcp=autorst] span{min-width:0;overflow-wrap:anywhere}
[data-pcp=minbar] .pcp-lv .pcp-lc{box-sizing:border-box}
[data-pcp=minbar] .pcp-lc i{white-space:normal;overflow-wrap:anywhere}
[data-pcp=minbar][data-mode=small] [data-pcp=wgrid-toggle],[data-pcp=minbar][data-mode=medium] [data-pcp=wgrid-toggle]{display:none!important}
[data-pcp=minbar] .pcp-foot [data-pcp=wgrid-toggle]{flex:none;padding:3px 7px;font-size:11px}
[data-pcp=minbar] .pcp-foot select{max-width:120px;min-width:0}
[data-pcp=minbar] .pcp-wgrid.fold{display:none!important}
[data-pcp=minbar] .pcp-wgrid{margin:2px 0 0}
[data-pcp=minbar] .pcp-lv{display:flex;flex:0 0 100%;flex-wrap:wrap;align-items:center;gap:2px;width:100%;margin:2px 0 0;font:700 10px/1.1 sans-serif}
[data-pcp=minbar] .pcp-lv-toggle{flex:none;border:0;border-radius:5px;min-height:24px;padding:3px 7px;background:#ffffff19;color:#fff;font:700 11px/1.2 sans-serif;cursor:pointer}
[data-pcp=minbar] .pcp-lc{gap:2px;padding:0 2px 0 0}
[data-pcp=minbar] .pcp-lc img{width:15px;height:15px}
[data-pcp=minbar] .pcp-wildmod{margin-top:2px;padding:3px 5px}
[data-pcp=minbar] .pcp-wildmod small{margin-top:0}
`;
  mcss.textContent+=`
[data-pcp=minbar] [data-pcp=hud-more]{font:600 12px/1.2 sans-serif;color:white;min-height:31px;padding:4px 9px;cursor:pointer;background:#ffffff16;border:1px solid #ffffff36;border-radius:8px;touch-action:manipulation}
[data-pcp=minbar]:is(.mini,[data-afk="1"],[data-story="1"]) [data-pcp=hud-more],
[data-pcp=minbar][data-compact="1"] :is([data-pcp=perfline],[data-pcp=wgrid],[data-pcp=lvbox]),
[data-pcp=minbar]:is([data-compact="1"],[data-story="1"]) [data-pcp=wgrid-toggle]{display:none!important}
/* Reset is a primary action in both compact and story HUDs. Leave the resize corner free. */
[data-pcp=minbar][data-mode] .pcp-foot{padding:4px 25px 0 0;gap:5px}
[data-pcp=minbar] .pcp-foot :is(button,select){min-height:34px!important;font:600 12px/1.3 system-ui,sans-serif;touch-action:manipulation;box-sizing:border-box}
[data-pcp=minbar] .pcp-foot [data-pcp=autorst] select{min-width:72px;max-width:100%;text-overflow:ellipsis}
[data-pcp=minbar] .pcp-foot .pcp-go{background:#176052;border-color:#47bc9d;padding:4px 8px}
[data-pcp=minbar] .pcp-foot .pcp-stop{background:#862d42;border-color:#e7808a;padding:4px 8px}
[data-pcp=minbar] [data-pcp=autorst] span{flex:1 1 78px}
[data-pcp=minbar] [data-pcp=autorst] span:has(+span),[data-pcp=minbar] [data-pcp=autorst] label~span{flex-basis:100%}
`;
  mcss.textContent+=`
[data-pcp=minbar][data-mode]:not(.mini){box-sizing:border-box!important;border:1px solid #91a9c04a!important;border-radius:17px!important;background:rgba(14,26,40,var(--pcp-op,.86))!important;padding:7px 10px 10px!important;gap:4px!important;box-shadow:0 5px 18px #020b1638!important;max-height:min(58dvh,540px)!important;overflow:auto!important;scrollbar-width:thin;align-items:center!important}
[data-pcp=minbar]:not(.mini) [data-pcp=hud-drag]{display:flex;align-items:center;justify-content:center;min-width:26px;flex:1;cursor:grab;touch-action:none;height:36px}
[data-pcp=hud-drag]:before{content:"";width:min(56%,52px);height:4px;border-radius:6px;background:#91a7bb96}
[data-pcp=minbar].mini :is([data-pcp=hud-drag],[data-pcp=hudgrip],[data-pcp=hud-count]){display:none!important}
[data-pcp=minbar][data-mode] [data-pcp=clock]{background:none!important;border:0!important;padding:0 4px!important;font:650 15px/36px system-ui!important;font-variant-numeric:tabular-nums!important;color:#e6f1ff!important;box-shadow:none!important}
[data-pcp=minbar] [data-pcp=hud-tl]{min-width:35px!important;width:35px!important;height:36px!important}
[data-pcp=minbar][data-mode]:not(.mini) .pcp-mb-body{width:100%!important;flex:1 0 100%!important;display:flex!important;flex-direction:column!important;align-items:stretch!important;gap:0!important;border-block:1px solid #ffffff18;padding-block:3px}
[data-pcp=minbar][data-mode] .pcp-mb-body .pcp-ml.on{display:flex!important;align-items:center!important;gap:6px;box-sizing:border-box;max-width:100%!important;width:100%!important;min-height:32px;font:550 13px/1.45 system-ui!important;padding:5px 3px!important;color:#e6f1ff}
[data-pcp=minbar][data-mode] .pcp-mb-body .pcp-ml:not(.on){display:none!important}
[data-pcp=minbar] .pcp-ml[data-pcp-jump]:after{content:'›';margin-left:auto;color:#83cdbb;font-size:17px}
[data-pcp=minbar] .pcp-mlt{flex:1;min-width:0;overflow-wrap:anywhere}
[data-pcp=minbar] [data-pcp=hudgrip]{width:34px!important;height:34px!important;font-size:17px!important;right:1px!important;bottom:0!important}
[data-pcp=minbar][data-mode] :is([data-pcp=hud-more],[data-pcp=pause],[data-pcp=hud-count]){border:none!important;border-radius:10px!important;background:#ffffff10!important;font:600 13px/1.3 system-ui!important;min-height:34px!important;padding:6px 10px!important;color:#cfe0f0!important;cursor:pointer;touch-action:manipulation}
[data-pcp=minbar] [data-pcp=hud-reset]{font:600 12px/1.2 sans-serif;color:white;min-height:34px;padding:4px 10px;cursor:pointer;background:#ffffff16;border:none;border-radius:9px;touch-action:manipulation}
[data-pcp=minbar]:is(.mini,[data-compact="1"],[data-afk="1"]) [data-pcp=hud-reset]{display:none!important}
[data-pcp=minbar] [data-pcp=hud-count][hidden]{display:none!important}
[data-pcp=minbar][data-mode] [data-pcp=pause][aria-pressed=true]{background:#ffd478!important;color:#132139!important}
[data-pcp=minbar] :focus-visible{outline:2px solid #70e3c6;outline-offset:-2px}
[data-pcp=minbar][data-mode][data-afk="1"] [data-pcp=hud-actions]{box-sizing:border-box;padding-right:24px}
[data-pcp=minbar][data-mode] [data-pcp=hud-actions] :is([data-pcp=hud-more],[data-pcp=pause],[data-pcp=hud-count]){padding:5px 7px!important;font-size:12px!important}
[data-pcp=minbar] .pcp-target{position:relative;flex:1 1 75px;min-width:0;display:flex;align-items:center;gap:3px;box-sizing:border-box;min-height:34px;padding:4px 6px;border-radius:8px;border:1px solid #4b627d;background:#213650;color:#fff}
[data-pcp=minbar] .pcp-target b{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;flex:1;font:600 12px/1.4 system-ui}
[data-pcp=minbar] .pcp-target:after{content:'▾';color:#c2d3ee}
[data-pcp=minbar] .pcp-target:focus-within{outline:2px solid #70e3c6}
[data-pcp=minbar] .pcp-foot [data-pcp=autorst] select{position:absolute;inset:0;width:100%;height:100%;min-width:0;opacity:0;cursor:pointer}
[data-pcp=minbar] .pcp-foot button.pcp-go{background:#176052;border-color:#47bc9d}
[data-pcp=minbar] .pcp-foot button.pcp-stop{background:#862d42;border-color:#e7808a}
[data-pcp=minbar] .pcp-foot [data-pcp=autorst] button{min-height:40px;border-radius:10px;padding-inline:10px}
[data-pcp=minbar] .pcp-foot [data-pcp=autorst] button.pcp-go{color:#082c38;background:linear-gradient(115deg,#78f1ce,#69caff);border-color:#99e9ed;font-weight:750}
[data-pcp=minbar] .pcp-target{min-height:42px;padding:4px 9px;border-radius:10px;background:linear-gradient(110deg,#19374c,#19293f);border-color:#39617d}
[data-pcp=minbar] .pcp-target small{display:block;overflow:hidden;text-overflow:ellipsis;font:500 10px/1.45 system-ui;color:#afd5ec}
[data-pcp=minbar] .pcp-target:after{color:#78e6d8}
[data-pcp=minbar][data-mode][data-afk="1"]:not(.mini){max-height:max(150px,38dvh)!important}
`;
  mcss.textContent+=`
html:has(#evt-pick.open) [data-pcp=minbar]{visibility:hidden!important;pointer-events:none!important}
@media(max-width:600px){
  [data-pcp=minbar].mini .pcp-mini-ic{min-width:44px!important}
  [data-pcp=minbar].mini .pcp-mini-ic::after{content:none}
}`;
  mcss.textContent+=`
html[data-pcp-waiting] [data-pcp=minbar]:not(.mini)::before{content:'其他页面正在操作 · 本页等候';display:block;color:#ffdc96;font-size:12px}
html[data-pcp-waiting] [data-pcp=minbar].mini{outline:2px solid #ffcd73}`;
  mcss.textContent+=`
[data-pcp=minbar][data-mode].mini{box-sizing:border-box!important;max-width:calc(100vw - 8px)!important;padding:3px 5px 3px 9px!important;gap:5px!important;border:1px solid #7f9cbb!important;border-radius:18px!important;background:linear-gradient(135deg,#223651,#102139)!important;box-shadow:0 3px 10px #04112455,inset 0 1px #ffffff24!important}
[data-pcp=minbar][data-mode].mini .pcp-mini-ic{display:inline-flex!important;min-width:0!important;align-items:center;gap:7px;min-height:40px;white-space:nowrap;cursor:pointer;touch-action:none}
[data-pcp=minbar][data-mode].mini .pcp-mini-ic::after{content:none!important}
[data-pcp=minbar].mini .pcp-mini-ic::before{content:'';display:block;flex:none;width:17px;height:17px;border-radius:50%;border:1.5px solid #081429;background:radial-gradient(circle,#fff 0 17%,#19263f 18% 31%,transparent 32%),linear-gradient(#ff635e 43%,#19263f 44% 56%,#f6fbff 57%);transform:rotate(-18deg);box-shadow:inset -2px -2px #15264420}
[data-pcp=minbar].mini .pcp-mini-copy{display:flex;min-width:0;flex-direction:column;align-items:center;gap:2px}
[data-pcp=minbar].mini .pcp-mini-time{font:800 20px/21px system-ui,sans-serif!important;font-variant-numeric:tabular-nums!important;color:#fff!important;letter-spacing:.4px}
[data-pcp=minbar].mini .pcp-mini-note{font:650 11px/15px system-ui,sans-serif!important;color:#ffe18b;max-width:116px;overflow:hidden;text-overflow:ellipsis}
[data-pcp=minbar].mini .pcp-mini-note:empty{display:none}
[data-pcp=minbar][data-mode].mini [data-pcp=hud-actions]>:not([data-pcp=pause]){display:none!important}
[data-pcp=minbar][data-mode].mini[data-paused="0"] [data-pcp=pause]{width:36px!important;min-width:36px!important;font-size:0!important;min-height:38px!important;background:#ffffff12!important}
[data-pcp=minbar][data-mode].mini[data-paused="0"] [data-pcp=pause]::before{content:"Ⅱ";font:900 15px/1 sans-serif;color:#cde0f7}
[data-pcp=minbar][data-mode].mini[data-paused="1"] [data-pcp=pause]{max-width:40vw!important}
`;
  mcss.textContent+=`[data-pcp=minbar][data-mode=small] .pcp-ml .pcp-lock-info{display:block!important;white-space:normal!important}
[data-pcp=minbar].mini .pcp-mini-note{max-width:min(155px,55vw)}`;
  document.documentElement.appendChild(mcss);
  body.classList.add('pcp-mb-body');
  const pauseBtn=document.createElement('button');pauseBtn.type='button';pauseBtn.dataset.pcp='pause';pauseBtn.style.cssText='flex:none;min-height:26px;padding:3px 8px;border:1px solid #8aa9ed;border-radius:7px;background:#243566;color:white;font:700 11px sans-serif;white-space:nowrap';
  function paintPause(){pauseBtn.title=paused?'恢复规划器':'暂停规划器';pauseBtn.setAttribute('aria-label',pauseBtn.title);pauseBtn.textContent=paused?'\u25b6 \u5df2\u6682\u505c\u00b7\u70b9\u6b64\u6062\u590d':'\u23f8 \u6682\u505c';pauseBtn.setAttribute('aria-pressed',String(paused));pauseBtn.style.background=paused?'#b45309':'#243566';pauseBtn.style.borderColor=paused?'#ffd27a':'#8aa9ed';line.dataset.paused=paused?'1':'0';if(paused)line.style.display='flex'}
  pauseBtn.addEventListener('pointerdown',e=>e.stopPropagation());pauseBtn.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();setPaused(!paused);paintPause()});
  const hudLights=document.createElement('span');hudLights.setAttribute('data-pcp','hud-lights');
  function hudBtnMk(color,title,glyph,fn){
    const b=document.createElement('button');b.type='button';b.setAttribute('data-pcp','hud-tl');b.title=title;b.setAttribute('aria-label',title);
    const dot=document.createElement('span');dot.style.setProperty('background',color,'important');dot.textContent=glyph;b.appendChild(dot);
    let last=0;
    const fire=e=>{e.stopPropagation();if(e.cancelable)e.preventDefault();const now=Date.now();if(now-last<600)return;last=now;dot.style.transform='';fn()};
    b.addEventListener('pointerdown',e=>{e.stopPropagation();dot.style.transform='scale(.82)'});
    b.addEventListener('pointercancel',()=>{dot.style.transform=''});
    b.addEventListener('pointerup',()=>{dot.style.transform=''});
    b.addEventListener('click',fire);
    return b;
  }
  hudLights.append(
    hudBtnMk('#ff5f56','缩成时钟','×',()=>{setMini(true)}),
    hudBtnMk('#ffbd2e','显示悬浮条','−',()=>{allRows=false;hudMode=1;applyHudMode();HIN={};line.scrollTop=0;restoreMini()}),
    hudBtnMk('#27c93f','展开规划器','+',()=>{window.__pcpOpenJump='';window.__pcpOpen?.(true)})
  );
  const more=document.createElement('button');
  more.type='button';more.dataset.pcp='hud-more';
  function compactHud(compact){
    line.dataset.compact=compact?'1':'0';
    more.setAttribute('aria-expanded',String(!compact));
    more.textContent=compact?'工具 ▾':'收起 ▴';
    window.dispatchEvent(new Event('pcp-hud-view'));
  }
  let compact=innerWidth<=480;
  try{const saved=localStorage.getItem('pcpHudCompact');if(saved!==null)compact=saved==='1'}catch(_){}
  compactHud(compact);
  more.addEventListener('pointerdown',e=>e.stopPropagation());
  more.addEventListener('click',e=>{
    e.stopPropagation();compactHud(line.dataset.compact!=='1');
    try{localStorage.setItem('pcpHudCompact',line.dataset.compact)}catch(_){}
    if(!pureAFK&&line.dataset.compact==='0')paint();
    applySize();applyPos();
  });
  const dragPad=document.createElement('span'),count=document.createElement('button');
  dragPad.dataset.pcp='hud-drag';dragPad.title='拖动贴边 · 双击复位';
  count.dataset.pcp='hud-count';count.type='button';count.hidden=true;
  let allRows=hudMode===2;
  function showRows(){
    body.classList.toggle('show-detail',allRows);
    const items=body.querySelectorAll('.pcp-ml');
    const pin=body.querySelector('.pcp-ml[data-stone-pin]');
    const pos=pin?Array.prototype.indexOf.call(items,pin):-1;
    const limit=Math.max([1,2,5][hudMode],pos+1);
    const details=items.length<=limit&&hudMode!==2&&!!body.querySelector('.pcp-sub:not(.pcp-lock-info)');
    count.hidden=!allRows&&items.length<=limit&&!details;
    count.setAttribute('aria-expanded',String(allRows));
    count.textContent=allRows?'收起信息':details?'详情':'另 '+Math.max(0,items.length-limit)+' 条';
    items.forEach((el,i)=>el.classList.toggle('on',allRows||i<limit));
  }
  // Preserve the touch target across a HUD countdown repaint.
  let loopTouchUntil=0;
  body.addEventListener('pointerdown',e=>{
    if(e.target.closest('button[data-loop-off]'))loopTouchUntil=Date.now()+1200;
  },true);
  body.addEventListener('pointercancel',()=>{loopTouchUntil=0},true);
  body.addEventListener('click',e=>{
    loopTouchUntil=0;
    const btn=e.target.closest('button[data-loop-off]');
    if(!btn||!e.isTrusted)return;
    e.stopPropagation();window.__pcpCancelLoop?.(btn.dataset.loopOff);
  });
  count.onclick=e=>{e.stopPropagation();allRows=!allRows;hudMode=allRows?2:1;applyHudMode();HIN={};showRows();refresh().catch(()=>{});applyPos()};
  dragPad.ondblclick=restoreHud;
  clock.tabIndex=0;clock.setAttribute('role','button');
  line.addEventListener('keydown',e=>{
    if(e.key!=='Enter'&&e.key!==' ')return;
    if(e.target===clock){e.preventDefault();setMini(true)}
    else if(e.target.matches('[data-pcp-jump]')){e.preventDefault();window.__pcpOpenJump=e.target.dataset.pcpJump;window.__pcpOpen?.(true)}
  });
  const actions=document.createElement('div');actions.dataset.pcp='hud-actions';
  const homePos=document.createElement('button');
  homePos.type='button';homePos.dataset.pcp='hud-reset';homePos.textContent='复位';
  homePos.setAttribute('aria-label','恢复悬浮条位置和大小');
  homePos.addEventListener('pointerdown',e=>e.stopPropagation());
  homePos.onclick=e=>{e.stopPropagation();restoreHud()};
  const quick=document.createElement('div');quick.dataset.pcp='quick105';
  const quickLinks=[['mega','💎 超级石','stone'],['wild','✨ 闪光','wild'],['ug','⛏ 地下','route'],['breed','🥚 饲育屋','egg'],['train218','先练谁','improve'],['find218','找功能','find']];
  const trainingTarget=()=>document.querySelector('#screen-raid.active .tw-body')?'tower':document.querySelector('#screen-raid.active .bb-boss')?'bloc':document.querySelector('#screen-raid.active .cr-hero')?'candy':'improve';
  function plannerLink(dest){
    const z=saveObject?.adv?.zone,topic=trainingTarget();
    window.__pcpOpenJump=dest!=='train218'?dest:z?.foe?'bosses:target-'+z.foe:topic==='improve'?dest:topic+':train';
    window.__pcpOpen?.(true);
  }
  for(const [dest,text,id] of quickLinks){
    const b=document.createElement('button');b.type='button';b.textContent=text;
    b.dataset.shortcut216=id;
    b.onpointerdown=e=>e.stopPropagation();
    hudTap216(b,e=>{
      if(typeof jumpNative216==='function')jumpNative216(e,id==='improve'?trainingTarget():id);
      else plannerLink(dest);
    });
    quick.appendChild(b);
  }
  mcss.textContent+='[data-pcp=minbar] [data-pcp=quick105]{display:flex;flex-wrap:wrap;order:7;flex:1 0 100%;gap:5px;min-width:0}[data-pcp=minbar] [data-pcp=quick105] button{border:1px solid #375369;background:#162b40;font:600 12px system-ui;color:#d5efff;padding:5px 1px;flex:1 0 56px;min-width:0;min-height:34px;border-radius:9px;cursor:pointer}[data-pcp=minbar].mini [data-pcp=quick105],[data-pcp=minbar][data-afk="1"] [data-pcp=quick105]{display:none!important}';
  line.append(quick);
  if(typeof mountPilot216==='function'){
    const night=document.createElement('button');
    night.type='button';night.dataset.pcp='hud-night';night.textContent='挂机 8h';
    night.title='智能挂机 8 小时 · 开始、暂停、改目标或结束 · 搜索原生操作';
    actions.append(night);
    // The daycare's Pichu card intentionally hides minbar. Move its single
    // launcher with the page instead of laying another HUD over the eggs.
    dockNight216=host=>{
      const parent=host||actions;
      if(night.parentElement!==parent)parent.prepend(night);
    };
    const shift=document.createElement('div');
    shift.dataset.pcp='shift216';
    shift.innerHTML='<button type="button"></button><button type="button" data-inspect216 aria-controls="pcp-night216"><span role="status"></span></button><button type="button" data-quick216="stop" hidden>停止</button>';
    line.append(shift);
    mountPilot216(document.documentElement,night,shift,false,{
      mode:()=>hudMode,opacity:()=>OP,listen:f=>{viewRefresh216=f},
      control:id=>actions.querySelector('[data-pcp="'+id+'"]'),
      reset(){restoreHud();showRows()},
      setMode(value){
        hudMode=value;allRows=value===2;applyHudMode();showRows();applySize();applyPos();
        HIN={};HSIG='';refresh().catch(()=>{});
        try{localStorage.setItem('pcpHudMode',String(value));return true}catch(_){return false}
      }
    })();
  }
  const drawer=document.getElementById('pcp-night216');
  if(drawer){
    const advanced=document.createElement('section');
    advanced.dataset.planner216='hud';
    advanced.innerHTML='<button type="button" aria-expanded="false" aria-controls="pcp-advanced216">在规划中查看详情</button><div id="pcp-advanced216" hidden></div>';
    const [moreLinks,links]=advanced.children;
    const expand=open=>{links.hidden=!open;moreLinks.setAttribute('aria-expanded',String(open))};
    moreLinks.onclick=e=>{if(e.isTrusted&&drawer.open)expand(links.hidden)};
    drawer.addEventListener('toggle',()=>{if(!drawer.open)expand(false)});
    for(const [dest,text] of quickLinks){
      const link=document.createElement('button');link.type='button';link.textContent=text;
      link.onclick=e=>{
        if(!e.isTrusted||!drawer.open||links.hidden||!drawer.isConnected||document.hidden||dead())return;
        drawer.open=false;expand(false);plannerLink(dest);
      };
      links.append(link);
    }
    drawer.append(advanced);
  }
  window.__pcpMountTools(actions);actions.append(pauseBtn,more,count,homePos);
  line.append(hudLights,dragPad,clock,body,actions);paintPause();window.addEventListener('pcp-pause',()=>{try{paintPause()}catch(_){}});
  const bjHM=t=>PCR.HM(t);
  const bjMD=t=>PCR.BJ(t);
  const esc=x=>String(x??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  function miniHint(rows,now,env){
    if(env.paused)return '';
    if(env.waiting)return '⏳ 本页等候';
    if(env.offline)return '📡 已离线';
    const lock=rows.find(h=>h.wlActive);
    const recent=env.recent;
    if(recent&&now>=recent.when&&now-recent.when<180000&&!['takeover','handoff','drift_pause','guard','encountered'].includes(lock?.wlStatus)&&!(env.left>0&&env.left<=10)){
      return (recent.status==='caught'?'✅ 已捕获 ':recent.status==='uncaught'?'⚠️ 未捕获 ':recent.status==='missed'?'⚠️ 未命中 ':'🔎 待确认 ')+recent.name;
    }
    if(lock){
      if(lock.wlStatus==='encountered')return '✨ 闪光战斗中';
      if(lock.wlStatus==='drift_pause')return '⚠️ 锁闪偏移';
      if(lock.wlStatus==='takeover'||lock.wlStatus==='handoff')return '⚡ 闪光接管';
      if(lock.warn)return '⚠️ 查看锁闪';
      if(!lock.wlStatus)return '🎯 狩猎中';
      if(Number.isInteger(env.left)&&env.left>0)return lock.eta?'✨ '+env.left+'只 · '+lock.eta:'✨ 距闪 '+env.left+' 只';
      return '🎯 已锁闪';
    }
    const notice=rows.find(h=>h.wlNotice&&!recent);
    if(notice)return notice.warn?'⚠️ 锁闪异常':'🎉 闪光已结算';
    if(rows.some(h=>h.kind==='wild'&&h.warn))return Number.isInteger(env.next)&&env.next>0?'✨ 距闪 '+env.next+' 只':'✨ 闪光将至';
    if(rows.some(h=>h.warn))return '⚠️ 查看提醒';
    const ready=kind=>rows.filter(h=>h.kind===kind&&h.at>0&&h.at<=now).length;
    const egg=ready('egg'),ug=ready('under');
    if(egg)return '🥚 可领 '+egg+' 颗';
    if(ug)return '⛏️ 可领 '+ug+' 队';
    if(ready('berry'))return '🍓 树果用完';
    if(env.afk)return '🌙 值守中';
    const stone=rows.find(h=>h.stoneKey&&h.left>0);
    if(stone)return '💎 '+stone.short+' · 余'+stone.left+'次';
    const next=rows.filter(h=>['egg','under','berry','mega'].includes(h.kind)&&h.at>now&&h.at-now<=900000).sort((a,b)=>a.at-b.at)[0];
    return next?({egg:'🥚 孵化',under:'⛏️ 归队',berry:'🍓 到期',mega:'💎 窗口结束'})[next.kind]+' '+Math.ceil((next.at-now)/60000)+'分':'';
  }
  mcss.textContent+=`.pcp-daily{display:grid;grid-template-columns:repeat(auto-fit,minmax(60px,1fr));gap:5px;margin:4px 0;width:100%;box-sizing:border-box;flex:none}
.pcp-daily [data-daily]{--accent:#68e7d1;position:relative;overflow:hidden;margin:0;display:grid;grid-template-columns:auto auto;place-content:center;align-items:center;gap:0 3px;min-height:49px;border-radius:10px;background:#162e44;color:var(--accent);border:1px solid #36516b;cursor:pointer;box-sizing:border-box;padding:4px 0;font:600 15px/20px system-ui}
.pcp-daily [data-daily=candy]{--accent:#ffaccd}
.pcp-daily [data-daily=bloc]{--accent:#ffc270}
.pcp-daily [data-daily=raid],.pcp-daily [data-daily=world]{--accent:#b4c6ff}
.pcp-daily [data-daily] b{color:inherit;font:750 12px/18px system-ui;white-space:nowrap}
.pcp-daily [data-daily] small{grid-column:1/-1;color:#dbeaff;font:600 11px/17px system-ui;text-align:center}
.pcp-daily [data-daily] i{height:3px;position:absolute;left:0;bottom:0;background:var(--accent)}
.pcp-daily [data-daily]:focus-visible{outline:2px solid #fff}

  [data-pcp=minbar][data-mode]:not(.mini) .pcp-mb-body .pcp-daily{display:grid!important;order:-1}
  [data-pcp=minbar][data-mode]:not([data-mode=large]) .pcp-mb-body:not(.show-detail) .pcp-ml:not([data-stone-pin]) .pcp-sub:not(.pcp-lock-info){display:none}
  .pcp-mini-daily{font:700 11px/14px system-ui;color:#ffd78e}
  .pcp-mini-daily:empty{display:none}`;
  mcss.textContent+=`[data-pcp=minbar].mini [data-pcp=boss-live],[data-pcp=minbar].mini [data-pcp=stone-live]{display:none!important}`;
  mcss.textContent+=`[data-pcp=minbar][data-mode]:not(.mini){gap:4px!important;padding:5px 8px 7px!important;border-radius:14px!important;align-items:center!important}
[data-pcp=minbar][data-mode]:not(.mini) [data-pcp=hud-tl]{width:42px!important;min-width:42px!important;height:34px!important}
[data-pcp=minbar] [data-pcp=hud-tl] span{width:25px!important;height:25px!important;border-radius:50%!important;font:800 17px/25px system-ui!important;box-shadow:inset 0 0 0 1px #0002!important;color:#172131!important}
[data-pcp=minbar][data-mode]:not(.mini) [data-pcp=hud-drag]{min-width:24px;height:34px}
[data-pcp=minbar][data-mode]:not(.mini) [data-pcp=clock]{font:700 14px/32px system-ui!important;color:#91e7da!important}
[data-pcp=minbar][data-mode]:not(.mini) .pcp-mb-body{gap:3px!important;min-width:0;overflow:visible!important}
[data-pcp=minbar][data-mode]:not(.mini) .pcp-mb-body .pcp-ml.on{order:-3;min-height:35px;line-height:1.35!important;font-size:13px!important;border-radius:9px;box-sizing:border-box;padding:5px 7px!important}
[data-pcp=minbar][data-mode] .pcp-ml[data-pcp-jump]{background-color:#ffffff09;cursor:pointer;touch-action:pan-y}
[data-pcp=minbar] [data-pcp-jump]:active{filter:brightness(1.3)}
[data-pcp=minbar][data-mode] .pcp-ml.on :is([data-pcp=warnx],[data-pcp=wlcancel],[data-pcp=wlnotice-x]){order:3;min-height:32px!important;min-width:32px!important;flex:none}
[data-pcp=minbar][data-mode]:not(.mini) .pcp-mb-body .pcp-daily{order:2!important;margin:0;display:flex!important;gap:4px;overflow-x:auto;scrollbar-width:thin}
[data-pcp=minbar] .pcp-daily [data-daily]{flex:1 0 60px;min-height:41px;box-sizing:border-box;padding:2px 3px;touch-action:pan-x pan-y}
[data-pcp=minbar][data-mode]:not(.mini) [data-pcp=hud-actions]{padding-right:25px;box-sizing:border-box;gap:4px}
[data-pcp=minbar][data-mode]:not(.mini) [data-pcp=hud-actions]>button{min-height:34px!important;flex:1 0 auto;margin:0!important;padding:4px 6px!important}
[data-pcp=minbar][data-mode].mini .pcp-mini-daily{display:none!important}
[data-pcp=minbar][data-mode].mini .pcp-mini-note{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:min(52vw,175px)!important}
`;
  mcss.textContent+=`
[data-pcp=minbar][data-mode] [data-pcp=hud-lights]{display:inline-flex!important;flex:none!important;gap:0;order:-10}
[data-pcp=minbar][data-mode].mini{flex-wrap:nowrap!important;gap:3px!important;padding:2px 5px!important}
[data-pcp=minbar][data-mode].mini [data-pcp=hud-tl]{width:32px!important;min-width:32px!important;height:38px!important}
[data-pcp=minbar][data-mode].mini [data-pcp=hud-tl] span{width:21px!important;height:21px!important;font-size:15px!important}
[data-pcp=minbar][data-mode].mini .pcp-mini-ic:before{display:none!important}
[data-pcp=minbar][data-mode].mini .pcp-mini-note{max-width:clamp(62px,calc(100vw - 184px),140px)!important}
[data-pcp=minbar][data-mode].mini[data-paused="1"] [data-pcp=pause]{font-size:0!important;max-width:64px!important}
[data-pcp=minbar][data-mode].mini[data-paused="1"] [data-pcp=pause]::before{content:"▶ 恢复";font:700 12px system-ui}
[data-pcp=minbar][data-mode] .guide107{display:flex;flex-direction:column;align-items:flex-start;box-sizing:border-box;width:100%;order:-5;gap:3px;border:1px solid #295454;background:#133238;border-radius:10px;color:#8de9d6;padding:7px 10px;font:650 13px/1.4 system-ui;overflow-wrap:anywhere;white-space:normal}
[data-pcp=minbar][data-mode] .guide107 small{font:500 12px/1.4 system-ui;color:#c2d8e2}
`;
  let miniRows=[],pauseClock=0,miniMinute=-1,miniLabel='';
  function renderMini(now){
    if(!MINI||document.hidden||pcpDead())return;

    const target=miniRows.find(h=>h.wlActive)?.targetAt;
    const remaining=Number.isInteger(target)&&Number.isInteger(saveSnapshot?.wildN)?target-saveSnapshot.wildN+1:null;
    const last=window.__pcpLastSnipe;
    const recent=last&&last.owner===PCP.ugOwner(saveSnapshot)?last:null;
    const hint=miniHint(miniRows,now,{recent,left:remaining,next:saveWild?.next?.left,paused,waiting:tabOwner.blocked,offline:navigator.onLine===false,afk:pureAFK});
    const minute=Math.floor(now/60000);
    if(miniMinute!==minute){miniMinute=minute;miniLabel=bjHM(now)}
    const time=miniLabel;
    if(miniTime.textContent===time&&miniNote.textContent===hint)return;
    miniTime.textContent=time;miniNote.textContent=hint;
    miniIc.title='北京时间 '+time+(hint?' · '+hint:'')+' · 点按展开，拖动贴边';
    miniIc.setAttribute('aria-label',miniIc.title);
    applyPos();
  }
  function syncMini(){
    window.clearTimeout(pauseClock);pauseClock=0;
    if(document.hidden||pcpDead())return;
    const now=Date.now();
    renderMini(now);
    if(MINI&&paused)pauseClock=window.setTimeout(syncMini,60050-now%60000);
  }
  onWin('pcp-save-ready',()=>{if(MINI&&!paused)renderMini(Date.now())});
  for(const ev of ['pcp-hud-view','pcp-owner','pcp-pause','online','offline','pageshow'])onWin(ev,syncMini);
  document.addEventListener('visibilitychange',syncMini);
  window.addEventListener('pagehide',()=>window.clearTimeout(pauseClock));
  let clockMinute=-1;
  const tickClock=()=>{const now=Date.now(),minute=Math.floor(now/60000);if(minute===clockMinute)return;clockMinute=minute;renderMini(now);const t=bjHM(now);if(clock.textContent!==t)clock.textContent=t};
  tickClockAFK=tickClock;tickClock();syncMini();hudInterval(()=>{if(pcpDead()||document.hidden)return;tickClock()},1000);
  const shortPlace=x=>{const t=String(x||'');const m=t.match(/(关都|城都|丰缘|神奥|合众|卡洛斯)第\d+章「[^」]+」/);return m?m[0]:t};
  let parts=[],paint=()=>{};
  // 0.4.14：超级石「选错石头不会出」红色提醒：点 × 关掉，或 8 秒后自己收起；文字变了（换石头/换条件）或消失后再出现会重新显示
  mcss.textContent+='[data-pcp=minbar] .pcp-ml[data-stone-pin]{width:100%;box-sizing:border-box;background:#132d43;border-radius:8px;padding:4px 7px!important;color:#d8f6ff}[data-pcp=minbar] .pcp-ml[data-stone-pin] .pcp-sub{display:block!important;color:#ffdf90;white-space:normal!important}[data-pcp=minbar] [data-loop-off]{font:700 12px/1.3 sans-serif;color:#fff5c8;border:1px solid #ffd67c;background:#392033;border-radius:12px;padding:6px 9px;margin:2px;white-space:normal;cursor:pointer;touch-action:manipulation}';
  function pinStone(hud,farm){
    const target=window.__pcpStoneTarget?.(),key=target?.key,gem=target?.x?.gems?.[0];
    const top=(key&&farm?.find(row=>row.stoneKey===key||row.farmTag===key||(gem&&row.stoneKey===gem)))||farm?.find(row=>row.stoneKey&&row.warn)||farm?.find(row=>row.stoneKey&&row.here)||farm?.find(row=>row.stoneKey);
    if(!top)return hud;
    const i=hud[0]?.wlActive?1:0;
    const rows=hud.filter(h=>h!==top);
    rows.splice(i,0,{...top,pinned:true});
    return rows;
  }
  const WARNX=new Map(),WARN_MS=8000;const warnKeep=list=>{const now=Date.now(),seen=new Set();const out=list.filter(h=>{if(!(h&&h.warn&&h.stone)||h.stoneKey&&window.__pcpStoneTarget?.()?.x?.gems?.includes(h.stoneKey))return true;seen.add(h.txt);let e=WARNX.get(h.txt);if(!e){e={t0:now,x:false};WARNX.set(h.txt,e);setTimeout(()=>{HSIG='';refresh().catch(()=>{})},WARN_MS+200)}return !e.x&&now-e.t0<WARN_MS});for(const k of [...WARNX.keys()])if(!seen.has(k))WARNX.delete(k);return out};
  window.__pcpWarnX=t=>{const e=WARNX.get(t);if(e)e.x=true;HSIG='';refresh().catch(()=>{})};

  let STORYDATA=null,STORYLIVE=null;Promise.all(['story','live'].map(loadDataOnce)).then(([story,live])=>{STORYDATA=story;STORYLIVE=live;refresh().catch(()=>{})}).catch(()=>{});
  let HSIG='',HIN={};async function refresh(){
    if(paused)return;
    if(window.__pcpIsOpen&&window.__pcpIsOpen()){if(line.style.display!=='none'){line.style.display='none';try{window.__pcpPlaceReset&&window.__pcpPlaceReset()}catch(_){}}return}
    const o=await MEMP;const hudStart=performance.now();try{const snap=saveSnapshot?.lockOnly?null:saveSnapshot;const now=Date.now(),meterLock=window.__pcpInstrumentLock?.();
    const guide107=MINI?null:window.__pcpHudGuide107?.(now);
    // 0.4.21 偷懒：快照、提醒设置、各模块的悬浮条行、窗口大小和分钟数都没变，就不重新组装悬浮条（倒计时按分钟显示，跨分钟才需要重排）
    {let wr='';try{const w=window.__pcpWildReminder&&window.__pcpWildReminder();wr=w?JSON.stringify(w):''}catch(_){}let wlh='';try{const w=window.__pcpWildLockHud&&window.__pcpWildLockHud();wlh=w?JSON.stringify(w):''}catch(_){}let wlnh='';try{const w=window.__pcpWildLockNoticeHud&&window.__pcpWildLockNoticeHud();wlnh=w?JSON.stringify(w):''}catch(_){}let lw='';try{const w=window.__pcpLoopWarning&&window.__pcpLoopWarning();lw=w?w.txt:''}catch(_){}
     const ik=[guide107?.join('|'),window.__pcpIdle105?.(),raidNote88(),MINI,document.documentElement.hasAttribute('data-pcp-safe'),window.__pcpMode8?.(),saveSnapshot?.wildN,saveSnapshot?.wildPace?.at,meterLock?.startN,window.__pcpStoneTarget?.()?.key,pureAFK,economy110,Math.floor(now/60000),HSZ?HSZ.w+'x'+HSZ.h:'',HMAN,innerWidth,OP,hudMode,window.__pcpWildSig||'',window.__pcpLvSig||'',lw,wr,wlh,wlnh,!!STORYDATA,!!window.__pcpMEGA].join('|');
     if(snap===HIN.snap&&o.pcpRem===HIN.rem&&window.__pcpFarm===HIN.farm&&ik===HIN.k&&line.style.display==='flex'){window.__pcpTickStats.hudSkip++;return}
     HIN={snap,rem:o.pcpRem,farm:window.__pcpFarm,k:ik};window.__pcpTickStats.hudRun++}
    const NOSNAP=!snap;
    line.dataset.afk=pureAFK?'1':'0';
    let hud=[];
    if(!pureAFK){
    const rem=PCR.norm(o.pcpRem);try{hud=PCR.hud(snap,window.__pcpMEGA||null,now,rem)}catch(e){}try{const fm=window.__pcpFarm||[];if(fm.length){let k=0;hud=hud.filter(h=>h.icon!=='💎'||k++<1)}hud=[...fm.slice(0,1),...hud.filter(h=>h.icon==='⛏️'&&/回来|领取/.test(h.txt)),...fm.slice(1),...hud.filter(h=>!(h.icon==='⛏️'&&/回来|领取/.test(h.txt)))]}catch(e){}
    hud=hud.filter(h=>!(h.kind==='under'&&/还能去/.test(h.txt))&&!(h.kind==='egg'&&/可以领/.test(h.txt)));
    const story=PCP.storyState(snap,STORYDATA,STORYLIVE);const storyOnly=!story||!story.cleared;line.dataset.story=storyOnly?'1':'0';if(storyOnly)hud=[story?{icon:'📖',txt:'主线 · '+story.label,sub:(story.activity?'当前正在其他活动':story.nodeLabel?'当前节点：'+story.nodeLabel+(story.atGym&&story.leader?' · '+story.leader:''):story.here?'正在推进本章':'当前正在其他章节')+' · 点开规划器看主线推荐队与练级地图'}:{icon:'📖',txt:'正在读取主线进度'}];
    try{const warning=window.__pcpLoopWarning&&window.__pcpLoopWarning();if(warning)hud.unshift(warning)}catch(e){}
    try{const w=window.__pcpWildReminder&&window.__pcpWildReminder();if(w)hud.unshift(w)}catch(_){}
    }else line.dataset.story="0";
    try{const wlnh=window.__pcpWildLockNoticeHud&&window.__pcpWildLockNoticeHud();if(wlnh)hud.unshift(wlnh)}catch(_){}
    try{const wlh=window.__pcpWildLockHud&&window.__pcpWildLockHud();if(wlh)hud.unshift(wlh)}catch(_){}
    try{hud=warnKeep(hud)}catch(_){}
    if(!pureAFK)hud=pinStone(hud,window.__pcpFarm?.filter(x=>!x.warn||hud.includes(x)));
    const note88=raidNote88();
    if(note88&&!pureAFK&&!guide107?.some(x=>x.includes(note88))&&!hud.some(h=>h.stoneKey&&h.here&&h.icon==='⚔️'))
      hud.splice(hud[0]?.wlActive||hud[0]?.warn?1:0,0,{txt:note88,icon:'⚔️',kind:'raid88'});
    const seen105=new Set();
    hud=hud.filter(h=>{
      const id=JSON.stringify([h.stoneKey,h.txt,h.sub,h.huntId,h.warn,h.wlActive,h.wlNotice,h.loops,h.following,h.progress,h.portrait]);
      if(seen105.has(id))return false;seen105.add(id);return true;
    });
    const guard106=PCP.raidGuard106(undergroundSnap106(snap));
    if(!pureAFK&&guard106.active&&guard106.held.length&&!hud.some(h=>h.kind==='raidHold106'))
      hud.push({icon:'🛡️',txt:guard106.stage+' · 地下已留 '+guard106.held.length+' 只',kind:'raidHold106'});
    const idle=window.__pcpIdle105?.();
    if(idle&&!pureAFK&&!guide107)hud.push({icon:'🧭',txt:idle,kind:'idle'});
    const daily=MINI||pureAFK?'':PCP.dailyHTML(snap,now);
    if(!hud.length&&!daily&&!guide107)hud=pureAFK?[{icon:'🌙',txt:'值守中 · 等待锁闪 · 模拟已停'}]:NOSNAP?[{icon:'📋',txt:'还没读到存档，点蓝色按钮打开一次规划器'}]:[{icon:'✅',txt:'暂时没有要做的事'}];
    // 0.2.9.6：内容、大小都没变就不重画（以前每 20 秒整条重建一遍）
    miniRows=hud;renderMini(now);
    const priorityLock=hud.some(row=>row.wlActive&&row.priority);
    const readings=MINI||priorityLock||hud.some(h=>h.wlActive)?null:PCP.instruments(saveSnapshot,meterLock,now);
    const safe8=document.documentElement.hasAttribute('data-pcp-safe');
    let strip8='';
    if(!MINI&&!safe8&&hudMode===2&&snap?.team?.length&&PCP.ugOwner(snap)===PCP.ugOwner(saveSnapshot)&&!priorityLock&&!hud[0]?.warn){
      const wanted=new Set(snap.team),by=new Map();
      for(const m of snap.mons||[])if(wanted.has(m.u))by.set(m.u,m);
      const phase=PCP.wildPhaseAt(now);
      strip8='<div style="display:flex;align-items:center;gap:3px;padding:3px;background:#102337;border-radius:12px;color:#def">'+
        '<span style="font-size:11px">'+(phase==='night'?'🌙':phase==='day'?'☀️':'🌅')+esc(window.__pcpMode8?.()||'队伍')+'</span>'+
        snap.team.map(u=>by.get(u)).filter(m=>m&&+m.i>0).map(m=>'<span style="flex:1;text-align:center;font-size:11px;border-bottom:2px solid '+(m.l>=100?'#ffd36d':'#63edd7')+'"><img alt="" style="display:block;margin:auto;width:24px;height:24px" src="https://pokecatch-online.app/assets/pokemon/'+(m.s?'shiny/':'')+(+m.i)+'.png">'+(+m.l)+'</span>').join('')+'</div>';
    }
    const gauge=!MINI&&!safe8&&hudMode!==0&&readings&&(meterLock||readings.rate!=null)?PCP.instrumentHTML(readings):'';
    const status107=guide107?'<div class="guide107"><span>'+esc(guide107[0])+'</span>'+(guide107[1]?'<small>'+esc(guide107[1])+'</small>':'')+'</div>':'';
    const hsig=status107+strip8+daily+gauge+'|'+(window.__pcpStoneTarget?.()?.key||'')+'|'+Number(pureAFK)+'|'+Number(!!priorityLock)+'|'+hud.map(h=>(h.portrait||'')+'|'+(h.following?.label||'')+h.icon+h.txt+(h.sub||'')+(h.progress??'')+(h.stoneKey||'')+(h.huntId||'')+(h.wlActive?'A':'')+(h.wlNotice?'N':'')).join('\n')+'|'+(HSZ?HSZ.w+'x'+HSZ.h:'')+'|'+HMAN+'|'+innerWidth+'|'+OP+'|'+(window.__pcpWildSig||'')+'|'+(window.__pcpLvSig||'')+'|m'+hudMode;if(hsig===HSIG&&line.style.display==='flex')return;HSIG=hsig;
    parts=status107?[status107]:[];if(daily)parts.push(daily);if(strip8)parts.push(strip8);
    if(gauge&&!hud.some(h=>h.wlActive)&&!hud[0]?.warn)parts.push(gauge);
    // 0.2.9.3：没手动改过大小时，高度跟着内容行数走（最少 3 行、最多 6 行）；手动拖过就按他拖的
    if(!HMAN){const n=Math.max(HMINR,Math.min(10,hud.length+2+(strip8?1:0)+(gauge?2:0)));HSZ={w:Math.min(innerWidth-16,440),h:n*ROWH+48}}applySize();
    const face=id=>Number.isSafeInteger(+id)&&+id>0?`<img alt="" width="32" height="32" style="vertical-align:middle;object-fit:contain;image-rendering:pixelated;flex:none" src="https://pokecatch-online.app/assets/pokemon/shiny/${+id}.png">`:'';
    for(const h of hud){
      const loopButtons=h.loops?'开了 '+h.loops.length+' 个循环 · 点名字取消<br>'+h.loops.map(x=>`<button type="button" data-loop-off="${esc(x.key)}" aria-label="取消${esc(x.name)}">${esc(x.name)} ×</button>`).join(''):'';
      const next=h.following?`<span class="pcp-wild-next" style="display:flex;gap:4px;align-items:center;border-top:1px solid #ffffff38;margin-top:3px;padding-top:2px;color:#bfeaff;white-space:normal"><span>${face(h.following.id)}</span><span>${esc(h.following.label)}</span></span>`:'';
      const sub=h.sub?`<span class="pcp-sub${h.wlActive?' pcp-lock-info':''}">${esc(h.sub)}</span>`:'';const bar=Number.isFinite(h.progress)?`<span style="display:block;height:8px;background:#0b172a;box-shadow:inset 0 0 0 1px #91bfed47;border-radius:8px;margin:5px 0;overflow:hidden"><span style="display:block;height:100%;width:${Math.max(0,Math.min(100,h.progress))}%;background:linear-gradient(180deg,#ffffff44,transparent 55%),linear-gradient(90deg,#368cf9,#42e3c0);border-radius:8px;box-shadow:inset -2px 0 #e0fff5"></span></span>`:'';const dest=h.kind==='raidHold106'?'bosses:target-'+guard106.id:h.kind==='raid88'?'mega':h.stoneKey?'mega:'+h.stoneKey:h.wlNotice?'wild:results':h.huntId?'wild:hunt':h.wlActive||h.kind==='wild'?'wild':({'⛏️':'ug','💎':'mega','🍬':'candy','🧁':'bloc','🏯':'tower','🥚':'breed','📖':'story','🔄':'rem'})[h.icon];
      const jump=dest?(h.pinned?' data-stone-pin':'')+' role="link" tabindex="0" data-pcp-jump="'+dest+'"':'';const wlStyle=h.wlActive&&!h.warn?' style="background:linear-gradient(120deg,#122640,#183351);color:#fff;font-weight:700;padding:6px 8px;border:1px solid #4e9fac;border-radius:13px;width:100%;box-sizing:border-box"':h.wlNotice&&!h.warn?' style="background:#184a32;color:#fff;font-weight:700;padding:4px 6px;border:1.5px solid #4ade80;border-radius:8px;width:100%;box-sizing:border-box"':'';const wlBtn=h.wlActive?'<button type="button" data-pcp="wlcancel" aria-label="取消野生异色锁定" title="取消锁定" style="float:right;margin:0 0 0 6px;padding:1px 7px;border:1px solid #ffd666aa;border-radius:8px;background:rgba(0,0,0,.35);color:#ffe27a;font:700 11px/18px sans-serif;cursor:pointer;touch-action:manipulation">取消</button>':h.wlNotice?'<button type="button" data-pcp="wlnotice-x" aria-label="关闭这条提示" title="关闭提示" style="float:right;margin:0 0 0 6px;width:22px;height:22px;padding:0;border:0;border-radius:11px;background:rgba(255,255,255,.28);color:#fff;font:900 15px/22px sans-serif;cursor:pointer;touch-action:manipulation">×</button>':'';parts.push(`<span class="pcp-ml${h.wlActive&&priorityLock?' pcp-priority':''}"${h.warn?' style="background:#a40000;color:#fff;font-weight:900;padding:4px 6px;border:2px solid #ffdf00;border-radius:8px;width:100%;box-sizing:border-box"':wlStyle}${jump}>${h.portrait?'':'<span class="pcp-ic">'+esc(h.icon)+'</span>'}${h.warn&&h.stone?'<button type="button" data-pcp="warnx" data-t="'+esc(h.txt)+'" aria-label="关闭这条提醒" title="关闭这条提醒" style="float:right;margin:0 0 0 6px;width:22px;height:22px;padding:0;border:0;border-radius:11px;background:rgba(255,255,255,.28);color:#fff;font:900 15px/22px sans-serif;cursor:pointer;touch-action:manipulation">×</button>':''}${wlBtn}<span class="pcp-mlt">${h.portrait?`<span style="display:flex;align-items:center;gap:4px;white-space:normal">${face(h.portrait)}<span>${esc(h.txt)}</span></span>`:loopButtons||esc(h.txt)}${bar}${sub}${h.wlActive&&!h.warn?gauge:''}${next}</span></span>`)}
    paint=()=>{
      const html=parts.join('');
      if(body._last!==html&&(!loopTouchUntil||Date.now()>=loopTouchUntil)){body.innerHTML=html;body._last=html}
      showRows();
      applyOp();if(!grip.isConnected)line.appendChild(grip);if(pureAFK)return;try{window.__pcpEnsureFoot&&window.__pcpEnsureFoot(line)}catch(_){};try{window.__pcpPaintWildMod&&window.__pcpPaintWildMod(line)}catch(_){};if(economy110||line.dataset.compact==='1'||MINI)return;try{window.__pcpPaintWildGrid&&window.__pcpPaintWildGrid(line)}catch(_){};try{window.__pcpPaintLv&&window.__pcpPaintLv(line)}catch(_){}};
    paint();line.style.display='flex';applyPos();scheduleMini();try{window.__pcpPlaceReset&&window.__pcpPlaceReset()}catch(_){}}finally{PERF.hudMs=performance.now()-hudStart}}
  function place(){applyPos()}
  onWin('resize',()=>{applySize();place()});onWin('orientationchange',()=>setTimeout(()=>{applySize();place()},300));
  window.__pcpBarRefresh=()=>refresh().catch(()=>{});
  {const warnHit=e=>{let h=e.target;try{if(e.clientX!=null){const p=document.elementFromPoint(e.clientX,e.clientY);if(p&&p.closest&&p.closest('[data-pcp=warnx],[data-pcp=wlcancel],[data-pcp=wlnotice-x]'))h=p}}catch(_){}return h&&h.closest&&h.closest('[data-pcp=warnx],[data-pcp=wlcancel],[data-pcp=wlnotice-x]')};
   for(const ev of ['pointerdown','pointerup','mousedown','touchstart'])document.addEventListener(ev,e=>{if(warnHit(e)){e.stopPropagation();window.__pcpResettingUntil=Math.max(window.__pcpResettingUntil||0,Date.now()+1500)}},true);
   document.addEventListener('click',e=>{const b=warnHit(e);if(!b)return;e.stopPropagation();e.preventDefault();const kind=b.getAttribute('data-pcp');try{if(kind==='wlcancel')window.__pcpWildLockCancel&&window.__pcpWildLockCancel();else if(kind==='wlnotice-x')window.__pcpWildLockNoticeDismiss&&window.__pcpWildLockNoticeDismiss();else window.__pcpWarnX(b.getAttribute('data-t'))}catch(_){}},true)}
  hudInterval(()=>{if(pcpDead()||document.hidden)return;refresh().catch(()=>{})},30000);
  let loopSig='';function refreshLoop(){if(pcpDead()||paused||document.hidden)return;const w=window.__pcpLoopWarning&&window.__pcpLoopWarning();const sig=w?w.txt:'';if(sig!==loopSig){loopSig=sig;refresh().catch(()=>{})}}
  onWin('pcp-interrupt200',()=>{
    if(!saveSnapshot||paused){body.querySelector('.pcp-daily')?.remove();body._last=null;HSIG='';HIN={}}
  });
  let resourceKey201='';
  onWin('pcp-save-ready',()=>{
    refreshLoop();
    const s=saveSnapshot,u=s?.under;
    // Local counters may change before a batched write to extension storage.
    const key=JSON.stringify([s?.seed,u?.day,u?.sent,u?.extra,u?.slots?.map(x=>[x.end,x.rc]),
      s?.eggs?.map(x=>x?.hatchAt),s?.candy?.played,s?.candy?.runs,!!s?.candy?.run,s?.bloc?.played,s?.bloc?.runs,s?.raidDaily?.done,s?.story?.badges,s?.worldLive]);
    if(key!==resourceKey201){resourceKey201=key;refresh().catch(()=>{})}
  });hudInterval(refreshLoop,15000);setTimeout(()=>refresh().catch(()=>{}),2500);
  MEMSUB.push(c=>{if(c.pcpSnap||c.pcpRem)refresh().catch(()=>{})});
})();

function casinoManualGesture207(e){
  if(!e.isTrusted)return false;
  if(e.type!=='click'&&e.type!=='keydown')return false; // scrolling/dragging is not a takeover
  if(e.type==='keydown'&&!['Enter',' ','Escape'].includes(e.key))return false;
  return !!e.target?.closest?.('button,a[href],input,select,textarea,[role=button],[data-screen],[data-tab],.cs-start,.cs-mult,.cs-auto,.cs-tabs > *');
}
function watchScreen(id,refresh,anchor){
  let screen,watching=false;
  // Only listen while the page is open. Ignore changes inside our own cards.
  const layout=anchor&&new NativeObserver(records=>{
    if(!screen?.isConnected||!screen.classList.contains('active')||document.hidden)return;
    for(const r of records){
      if(anchor==='nav'){
        for(const n of r.removedNodes)if(n.dataset?.pcp==='routes169'){refresh();return}
      }else if(!r.target.closest?.('[data-pcp]')){
        for(const list of [r.addedNodes,r.removedNodes])for(const n of list)
          if(n.nodeType===1&&!n.dataset.pcp&&(n.matches(anchor)||n.querySelector(anchor))){refresh();return}
      }
    }
  });
  const observer=new NativeObserver(records=>{
    // Other pages add and remove siblings on every battle. Only rebind on a screen change.
    if(screen?.isConnected&&!records.some(r=>r.target===screen))return;
    bind();
  });
  function bind(){
    if(dead()){observer.disconnect();layout?.disconnect();return}
    const current=document.getElementById(id);
    if(!screen||screen!==current){
      observer.disconnect();layout?.disconnect();watching=false;screen=current;
      observer.observe(screen?.parentElement||document.querySelector('main')||document.body,{childList:true});
      if(screen)observer.observe(screen,{attributes:true,attributeFilter:['class']});
    }
    const active=!!screen?.classList.contains('active')&&!paused&&!pureAFK&&!document.hidden;
    if(layout&&active!==watching){
      watching=active;layout.disconnect();
      if(active)layout.observe(screen,{childList:true,subtree:anchor!=='nav'});
    }
    refresh();
  }
  document.addEventListener('visibilitychange',bind);
  window.addEventListener('pcp-pause',bind);
  if(anchor)window.addEventListener('pcp-afk',bind);
  bind();
}

// Keep navigation outside the game's frequently replaced content roots.
// Reuse native page lifecycle. Only read pre-parsed snapshots on the relevant
// screen. No extra save parses, polling, clicks or game writes.
const rewardNative174=(()=>{
  const slots={},names=['普通','罕见','稀有','传说','至尊'],stones=['化石翼龙','大钢蛇','勾魂眼'];
  const labels='一般 火 水 草 电 冰 格斗 毒 地面 飞行 超能 虫 岩石 幽灵 龙 恶 钢 妖精'.split(' ');
  const types='normal fire water grass electric ice fighting poison ground flying psychic bug rock ghost dragon dark steel fairy'.split(' ');
  const regions={kanto:'关都',hoenn:'丰缘',sinnoh:'神奥',unova:'合众',kalos:'卡洛斯'};
  const gem=k=>{const [type,t]=k.split(':');return (labels[types.indexOf(type)]||type)+'·'+names[t]};
  let data,loading;
  function render(kind,anchor){
    if(typeof saveSnapshot==='undefined')return;
    const old=slots[kind],s=saveSnapshot,p=saveObject?.reward174;
    if(!anchor?.isConnected||paused||pureAFK||dead()||document.hidden||!p||!s?.seed||!s.story||s.lockOnly||saveApplied!==saveSequence||conflict103()){
      old?.el.remove();return;
    }
    if(!data){
      if(!loading)loading=Promise.all(['rewards','species'].map(loadDataOnce)).then(([facts,species])=>{data={facts,sp:species.sp}}).finally(()=>{loading=null});
      loading.then(()=>{if(anchor.isConnected&&anchor.closest('.active'))render(kind,anchor)}).catch(()=>{});return;
    }
    const script=document.querySelector('script[src*="/bundle/app."],link[as="script"][href*="/bundle/app."]');
    if(!script||!/app[.](?:4fd8e4e847|7babe62851|c278bcb03f|a81aa0cb63)[.]js(?:[?#]|$)/.test(script.src||script.href)){old?.el.remove();return}
    const week=kind==='tower'?PCT.weekKey(Date.now()):null;
    const k=JSON.stringify([s.seed,week,s.story.unlocked,s.story.badges,s.travelTo,
      week?[s.towerInput?.to,s.story.chapter,p.eggs,p.paid,p.best,p.trades,s.mons.filter(m=>m.s).map(m=>[m.i,m.towerRegion||m.reg])]:
      [p.opened,p.fossil,p.trips,s.under?.stoneDry,s.under?.slots,s.under?.geodes,s.mega?.g,s.mega?.s,s.dexCaught,s.dexLost,s.mons.filter(m=>data.facts.arceus[m.i]).map(m=>m.i)]]);
    if(old?.key===k){if(old.el.nextElementSibling!==anchor)anchor.before(old.el);return}
    const result=PCP.rewards174(s,p,data.facts,week);
    if(!result){old?.el.remove();return}
    const mon=id=>data.sp[id]?.n||'#'+id;
    const el=old?.el||document.createElement('details');
    el.dataset.pcp='rewards174';el.className='';el.style.cssText='width:100%;min-width:0;box-sizing:border-box;grid-column:1/-1;flex:none;margin:4px 0;padding:8px 10px;border-radius:12px;background:var(--panel,#202942);color:var(--text,#f2f5ff);font:600 13px/1.55 system-ui;overflow-wrap:anywhere;border:1px solid var(--line,#879cbc55)';
    const lines=[];let title;
    if(week){
      title=result.length?'塔蛋 · '+result[0].f+' 层预计闪光'+mon(result[0].id):'塔蛋 · 本周奖励层已过';
      for(const x of result)lines.push((x.waiting?'待领 · ': '预演 · ')+x.w+' · '+x.f+' 层　'+mon(x.id));
      lines.push('每行按当前异色家族单独推演。领蛋或换队伍所属地区后更新，实际能否领蛋以游戏为准。');
    }else{
      const {rows,stones:future,missing,unlocked,fossil,double,active,dry,chance}=result;
      const item=x=>'第 '+x.at+' 个 '+(x.sh?'异色':'普通')+stones[x.id]+'石';
      title='至尊晶洞 · '+(!unlocked?'卡洛斯通关后可掉石':!missing?'三种石头均已集齐':future.length?item(future[0]):'后 128 个未见额外石');
      if(unlocked&&missing)lines.push('连续未出 '+dry+' 次 · 下一颗至尊晶洞 '+(chance*100).toFixed(1)+'%');
      const settlement=PCP.ugKnownSettlement252(s);
      const T=settlement.total;
      if(settlement.rows.length){
        lines.push('已派出 · 游戏已记录结果（不含召回）');
        for(const r of settlement.rows)lines.push((r.bay+1)+' 号位 · '+(r.complete?'1000 层通关':'通过 '+r.last+' 层')+' · 至尊 '+r.geo[4]+' · 传说 '+r.geo[3]+' · 神奇糖果 '+r.candy);
        lines.push('待结算合计 · 至尊 '+T.geo[4]+' · 传说 '+T.geo[3]+' · 神奇糖果 '+T.candy+' · 金币 '+T.money+' · 碎片 '+T.shards);
      }
      if(future.length)lines.push('额外石　'+future.map(item).join('、'));
      lines.push('各档从下一颗起算，含未持有的预演。按当前宝石池和已得石推演。');
      for(const x of rows)lines.push(names[x.tier]+' ×'+x.have+'　'+(x.gems.map(gem).join('、')||'暂无可开宝石'));
      if(fossil){
        const nth=v=>v?'第 '+v+' 只':'后 '+fossil.end+' 只未见';
        lines.push('化石闪光 · 按领取顺序','基础 '+nth(fossil.normal)+'　双倍 '+nth(fossil.boost),'双倍地区　'+(double.map(k=>regions[k]).join('、')||'暂无'));
        for(const x of active)lines.push('第 '+(x.bay+1)+' 队先领，按完整行程预演　'+x.first.map(([id,hit])=>(hit?'✨':'')+mon(id)).join('、'));
        lines.push('提前召回、领取顺序或图鉴变化会影响结果。');
      }
    }
    const summary=document.createElement('summary');summary.textContent=title;summary.style.cssText='cursor:pointer;min-height:32px;padding:5px 0';
    const body=document.createElement('div');body.style.cssText='max-height:36vh;overflow:auto;overscroll-behavior:contain;font-weight:400';
    for(const text of lines){const row=document.createElement('div');row.style.cssText='padding:5px 0;border-top:1px solid #8ba3bf40';row.textContent=text;body.append(row)}
    el.replaceChildren(summary,body);if(el.nextElementSibling!==anchor)anchor.before(el);
    slots[kind]={key:k,el};
  }
  return render;
})();

(function nativeRoutes169(){
  const rows={
    adventure:[['home:pilot','挂机设置'],['story','主线配队'],['farm','挂机收益']],
    team:[['lv','练级详情'],['lv','培养评分'],['box','盒子'],['gain','收益记录']],
    map:[['wild','闪光狙击'],['wild:hunt','指定目标'],['mega','超级石'],['dex:gaps','图鉴补缺']],
    pension:[['breed:eggs','孵蛋预测'],['breed:eta','寄养倒计时'],['breed','饲育屋详情'],['lv','培养路线']],
    underground:[['ug:plan','今日计划'],['ug','地下配队'],['lv','战力培养']],
    raid:[['raids','团战'],['candy','糖工七日'],['tower','对战塔'],['bloc','方块'],['raids:skills','技能方案']],
    trade:[['trade','交换统计'],['dex:trade','交换心愿'],['dex:gaps','图鉴补缺']],
    shop:[['home:rare','神奇糖果挂机'],['farm','收益比较']],
    casino:[['home:pilot','挂机设置'],['home:rare','神奇糖果挂机'],['farm','收益比较']]
  };
  // Keep the original planner destinations together behind an explicit
  // disclosure. Never jump to the planner just because a host is missing.
  const direct={
    adventure:{story:'story','home:pilot':'shift',farm:'routes'},
    team:{'练级详情':'level','培养评分':'improve',box:'box',gain:'balance'},
    pension:{'breed:eggs':'egg','breed:eta':'eta',breed:'parents',lv:'training'},
    map:{'dex:gaps':'gaps',mega:'stone'},
    trade:{trade:'trade','dex:trade':'wishes','dex:gaps':'gaps'},
    underground:{'ug:plan':'route',ug:'under',lv:'improve'},
    raid:{'raids:skills':'skills',raids:'raid-team',candy:'candy',tower:'tower',bloc:'bloc'},
    shop:{'home:rare':'slots',farm:'routes'},
    casino:{'home:pilot':'shift','home:rare':'slots',farm:'forecast'}
  };
  // Resolve live controls on every tap because the game replaces its content roots.
  const local={
    team:['练级详情','[data-pcp=team-eta-fold]'],
    pension:['寄养倒计时','[data-pcp-pen-toggle]'],
    underground:['今日计划','[data-pcp-ug-route]'],
    trade:['交换统计','[data-pcp=market72] details']
  };
  function reveal(root,name,label){
    if(name==='map'&&label==='超级石'){
      const card=root.querySelector('[data-pcp=map-targets]');
      if(card?.getClientRects().length){
        card.open=true;card.querySelector('summary')?.scrollIntoView({block:'nearest'});return true;
      }
    }
    if(name==='pension'&&label==='孵蛋预测'){
      const eggs=root.querySelector('.pen-panel [data-pcp=eggs171]');
      if(eggs?.getClientRects().length){
        eggs.open=true;eggs.querySelector('summary')?.scrollIntoView({block:'nearest'});return true;
      }
    }
    const spec=local[name];
    if(!spec||spec[0]!==label)return false;
    const node=root.querySelector(spec[1]);
    if(!node||node.hidden||!node.getClientRects().length)return false;
    if(node.tagName==='DETAILS')node.open=true;
    else if(name==='pension'&&node.getAttribute('aria-expanded')==='false')node.click();
    (root.querySelector(spec[1])||node).scrollIntoView({block:'nearest'});
    return true;
  }
  const style=document.createElement('style');
  style.textContent=`
  [data-pcp=minbar].mini :is([data-pcp=hud-night],[data-pcp=shift216]),[data-pcp=shift216][hidden],[data-pcp=shift216] button[hidden]{display:none!important}
  [data-pcp=shift216]{display:flex;align-items:center;gap:5px;flex:1 0 100%;order:-1;min-width:0;box-sizing:border-box}
  [data-pcp=shift216] button{background:#165847;color:#e2fff4;border:1px solid #55c8a6;border-radius:9px;font:650 13px/1.2 system-ui;min-height:36px;padding:4px 7px;touch-action:manipulation;cursor:pointer}
  [data-pcp=shift216] [data-quick216=stop]{background:#752e45;border-color:#e18290}
  [data-pcp=shift216] [data-inspect216]{flex:1;min-width:0;padding:0 2px;background:transparent;border-color:transparent;text-align:left}
  [data-pcp=shift216] [role=status]{flex:1;min-width:0;white-space:normal;overflow-wrap:anywhere;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;color:#ffdf9c;font:600 12px/1.4 system-ui}
  [data-pcp=hud-night],[data-pcp=nightHud216] button,.goal216 select{font:600 13px system-ui;border:1px solid #527b95;border-radius:9px;padding:6px 9px;color:#e0f9ff;background:#184457;min-height:36px;max-width:100%;cursor:pointer}
  [data-pcp=nightHud216]:not([open]){display:none!important}
  [data-pcp=nightHud216][open]{display:block;position:fixed;inset:8px 8px auto auto;box-sizing:border-box;width:min(348px,calc(100vw - 16px));max-height:calc(100dvh - 16px);overflow:auto;overscroll-behavior:contain;box-shadow:0 3px 18px #0009;z-index:2147483647}
  #screen-pension [data-pcp=hud-night]{flex:1 0 100%;min-height:40px}
  #pcp-view216[hidden]{display:none!important}
  [aria-controls=pcp-view216],[aria-controls=pcp-options216],[data-rem216=toggle]{display:block;width:calc(100% - 24px);margin:4px 12px 10px}
  #pcp-night216 .view216{padding:0 12px 10px;text-align:left}
  #pcp-night216 .view216 label{display:flex;align-items:center;gap:6px;min-height:42px}
  #pcp-night216 .view216 :is(input,select){min-width:0;flex:1;min-height:36px;max-width:100%}
  #pcp-night216 .view216 output{min-width:4ch}
  #pcp-night216 .view216 small{display:block;overflow-wrap:anywhere}
  #pcp-rem216,#pcp-options216{padding:0 12px 10px;min-width:0;text-align:left}
  #pcp-rem216 label,#pcp-options216 label{display:flex;gap:8px;align-items:center;min-height:40px;white-space:normal;border-bottom:1px solid #7193ac44}
  #pcp-rem216 input,#pcp-options216 input{width:20px;height:20px;flex:none}
  #pcp-options216 small{display:block;white-space:normal;overflow-wrap:anywhere}
  #pcp-options216 button{white-space:normal;max-width:100%;min-height:40px}
  #pcp-rem216 select{max-width:50%;min-height:36px}
  #pcp-rem216 [role=status],#pcp-options216 [role=status]{position:sticky;top:0;background:#1d364d;color:#dbf9ff;z-index:1}
  html:has(#screen-team.active [data-pcp=team-eta-fold],#screen-casino.active [data-strip166],#screen-raid.active [data-pcp=training-fold],#screen-raid.active [data-pcp=raidChoices216]>section:not([hidden])) [data-pcp=minbar].sized:not(.mini),
  html:has(:is(#screen-adventure,#screen-map,#screen-team,#screen-pension).active .collection216:is(.review216:not([hidden]),.gaps216:not([hidden]),:has(>section:not([hidden])))) [data-pcp=minbar].sized:not(.mini){max-height:min(22dvh,148px)!important;overflow-y:auto!important}
  .gaps216 select{display:block;width:calc(100% - 4px)}
  .gaps216[hidden],.review216[hidden]{display:none!important}
  .review216 strong{display:block}
  .review216 select{display:block;width:calc(100% - 4px)}
  .review216 small{font:inherit;color:#b8d4e8}
  .collection216{grid-column:1/-1;flex:1 1 100%!important}
  .collection216 :is(button,input,select),#pcp-book216 select{box-sizing:border-box;max-width:100%;min-height:36px;padding:4px 6px;margin:2px;border:1px solid #6b97ae;background:#1f3c53;color:#edf5ff;border-radius:8px;font:inherit}
  .collection216 input{display:block;width:calc(100% - 4px)}
  .collection216 [hidden]{display:none!important}
  .collection216 ol,#pcp-book216 ol{padding:0;margin:0;list-style:none;max-height:32dvh;overflow:auto;overscroll-behavior:contain}
  .collection216 li,#pcp-book216 li{padding:4px 0;border-top:1px solid #446174;white-space:pre-wrap;overflow-wrap:anywhere}
  #pc-grid .pc-cell[data-located216]{outline:3px solid #ffe879;outline-offset:-3px}
  #pcp-book216 summary{cursor:pointer;min-height:36px;line-height:36px}
  #pcp-book216 textarea{display:block;box-sizing:border-box;width:100%;font:inherit;user-select:text;resize:vertical}
  #pcp-book216,.bookToggle216{margin:4px 12px}
  .bookToggle216{width:calc(100% - 24px)}
  #pcp-book216{font:13px/1.6 system-ui;color:#e3f4ff;overflow-wrap:anywhere}
  .finder216{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:5px;padding:0 12px 6px}
  .finder216 input{min-width:0;padding:7px;border:1px solid #6494ad;border-radius:9px;background:#14263b;color:#edf5ff;font:14px system-ui}
  .finder216 input::placeholder{color:#b8d7e8}
  .finder216 small,.finder216>div{grid-column:1/-1}
  .finder216 small:empty{display:none}
  [data-pcp=nightHud216] .finder216 [data-stopreset216]{grid-column:1/-1;background:#883447;min-height:40px}
  .finder216>div{display:grid;gap:4px;max-height:36dvh;overflow:auto;overscroll-behavior:contain}
  .finder216>div button{text-align:left;white-space:normal;overflow-wrap:anywhere}
  [data-pcp=nightHud216]>summary::after{content:'关闭 ×';float:right}
  .goal216{display:block;margin:6px 0}
  :is([data-pcp=night216],[data-pcp=nightHud216]){flex:1 0 100%;min-width:0;background:var(--panel,#202942);color:var(--text,#edf5ff);border-radius:10px;font:600 13px/1.4 system-ui;overflow-wrap:anywhere}
  :is([data-pcp=night216],[data-pcp=nightHud216]) summary{cursor:pointer;padding:12px}
  :is([data-pcp=night216],[data-pcp=nightHud216]) [hidden]{display:none!important}
  [data-pcp=map216]{box-sizing:border-box;flex:1 0 100%;min-width:0;max-width:100%;padding:9px;background:var(--panel,#14243b);border-radius:10px;color:var(--text,#e4f4ff);font:600 13px/1.45 system-ui;overflow-wrap:anywhere}
  [data-pcp=map216] :is(input,select,button){box-sizing:border-box;min-width:0;max-width:100%;min-height:38px;font:inherit;padding:4px 8px;border:1px solid #557590;color:#e9f6ff;background:#213b57;border-radius:8px}
  [data-pcp=map216] :is(input,select){flex:1 1 126px}
  [data-pcp=map216] [data-map216=add]{background:#166151}
  [data-pcp=map216] :disabled{opacity:.65}
  [data-pcp=map216] [role=status]{color:#ffdc95;min-height:1.5em}
  [data-pcp=map-targets]{box-sizing:border-box;max-width:100%;min-width:0;overflow-wrap:anywhere;grid-column:1/-1;flex:0 0 auto}
  [data-pcp=map-targets] button{min-height:38px;max-width:100%;white-space:normal;color:#e8f5ff;background:#234567;border:1px solid #50718b;border-radius:8px;padding:5px 9px;margin:2px;font:inherit}
  [data-pcp=map-targets] [data-reset216=start]{background:#136153}
  [data-pcp=map-targets] [data-reset216=stop]{background:#9c3939}
  [data-pcp=map-targets] [role=status]{margin:4px 0;color:#ffdc95}
  @media(min-width:700px) and (orientation:landscape){[data-pcp=map-targets][open]{max-width:calc(100% - 406px)}}
  html:is(.pcp-map216,.pcp-reset216) [data-pcp=minbar].sized:not(:has(details[open])){max-height:min(22dvh,150px)!important;overflow-y:auto!important}
  @media(max-width:699px) and (max-height:640px){[data-pcp=map216]{max-height:60dvh;overflow-y:auto;overscroll-behavior:contain}}
  .mq216-line{display:flex;flex-wrap:wrap;gap:5px;align-items:center;justify-content:space-between;margin:4px 0}
  .mq216-line span{flex:1 1 100px;min-width:0}
  [data-day216] summary{cursor:pointer;padding:10px 0}
  [data-day216]>div{max-height:min(24dvh,165px);overflow:auto;overscroll-behavior:contain}
  [data-day216]>div>div{padding:6px 0;border-bottom:1px solid #395575}
  [data-day216] button{margin:2px}
  .mq216-list{max-height:min(22dvh,156px);overflow:auto;overscroll-behavior:contain;margin:6px 0;overflow-anchor:none}
  @media(min-width:700px) and (orientation:landscape){[data-pcp=map216]{max-width:calc(100% - 406px)}}
  [data-routes216],[data-training216]{width:100%;margin-top:8px}
  .training216{padding:4px 0;text-align:left;white-space:normal}
  .training216 label{display:flex;align-items:center;gap:8px;justify-content:space-between;min-height:46px}
  .training216 :is(select,input){width:86px;max-width:44%;min-height:38px;box-sizing:border-box;color:#e0f9ff;background:#184457;border:1px solid #527b95;border-radius:8px}
  .training216 small{display:block;line-height:1.5}
  .training216 button{max-width:100%;white-space:normal;min-height:38px}
  #pcp-routes216{padding:6px 0;text-align:left;white-space:normal}
  #pcp-routes216 label{display:flex;align-items:center;gap:6px;min-height:44px}
  #pcp-routes216 select{flex:1;min-width:0;color:#e0f9ff;background:#184457;min-height:38px;border:1px solid #527b95;border-radius:8px}
  #pcp-routes216 small{display:block;padding:4px 0;line-height:1.5}
  .swap216{display:flex;gap:6px;flex-wrap:wrap;min-width:0;margin-top:6px}
  .swap216 button{min-height:40px;max-width:100%;white-space:normal}
  .swap216 small{flex-basis:100%;white-space:normal;overflow-wrap:anywhere}
  [data-balance216]{display:block;margin:6px 0;min-height:38px}
  .night216-alert{color:#ffbd87}
  .night216-body{padding:0 12px 10px}
  .night216-prefs label{display:inline-flex;align-items:center;min-height:42px;margin-right:14px;gap:4px}
  .night216-prefs small{display:block;font-weight:400}
  /* Leave a clear edge for confirmation even when both trios occupy
     the middle of a small screen. The user's saved size is unchanged. */
  html:has(#screen-underground.active :is([data-batch8],[data-ug-go]),#screen-raid.active [data-pcp=tower-advice]) [data-pcp=minbar].sized:not(.mini){max-height:min(22dvh,158px)!important;overflow-y:auto!important}
  @media(max-width:699px){
    html:has([data-pcp=night216][open]) [data-pcp=minbar].sized:not(.mini){max-height:24dvh!important}
    [data-pcp=night216][open]{max-height:65dvh;overflow:auto;overscroll-behavior:contain}
  }
  @media(min-width:700px) and (orientation:landscape){[data-pcp=night216]{max-width:calc(100% - 406px)}}
  .night216-actions{margin-top:8px;display:flex;flex-wrap:wrap;gap:6px}
  #screen-team:not(:has([data-pcp=team-eta-fold])) [data-local2113],
  #screen-trade:not(:has([data-pcp=market72] details)) [data-local2113]{display:none}
  details[data-planner216]{box-sizing:border-box;flex:1 0 100%;min-width:0;max-width:100%;font:13px/1.4 system-ui}
  details[data-planner216] summary{cursor:pointer;padding:8px}
  [data-planner216=hud]{padding:4px 12px 12px}
  [data-planner216] button{max-width:100%;min-height:38px;margin:2px;white-space:normal;overflow-wrap:anywhere}
  [data-pcp=routes169]{display:flex;flex:none;flex-wrap:wrap;gap:5px;box-sizing:border-box;width:100%;min-width:0;grid-column:1/-1;margin:4px 0}
  [data-pcp-native-eta]::after,[data-pcp-native-score]::after,[data-pcp-native-tip]::after{content:attr(data-pcp-native-eta) attr(data-pcp-native-score) attr(data-pcp-native-tip);display:block;font:600 10px/1.25 system-ui;color:#9ee4cf;white-space:normal;pointer-events:none;overflow-wrap:anywhere;max-width:100%}
  .pc-cell[data-pcp-native-score]{position:relative}
  .pc-cell[data-pcp-native-score]::after{position:absolute;bottom:1px;left:1px;right:1px;background:#142137e6;border-radius:4px;text-align:center;font-size:10px}
  .cs-mult[data-pcp-native-tip]{outline:2px solid #ffd97d;outline-offset:-2px}
  [data-pcp=routes169] .btn{flex:1 1 72px;min-width:0;min-height:40px;font-family:inherit;font-size:13px;line-height:1.25;white-space:normal;padding:5px 2px}
  :is([data-pcp=taste],[data-pcp=candy-green],[data-pcp=raid8],[data-pcp=pension-eta],[data-pcp=market72],[data-pcp=tower-advice],[data-pcp=casino-helper],[data-pcp=rare-offer]){font-family:inherit!important;color:var(--text,inherit)!important;background:var(--panel,var(--card,#202942))!important;border:1px solid var(--line,#ffffff24)!important;border-radius:12px!important}
  `;
  document.head.append(style);
  for(const [name,links] of Object.entries(rows)){
    let bar,paintNight,leaveReview,leaveGuide,reviewHost;
    if(name==='underground'){
      const update=()=>rewardNative174('ug',bar?.closest('#screen-underground.active')?bar:null);
      window.addEventListener('pcp-save-ready',update);window.addEventListener('pcp-afk',update);
      document.addEventListener('visibilitychange',update);
    }
    watchScreen('screen-'+name,()=>{
      const root=document.getElementById('screen-'+name);
      if(!root?.classList.contains('active')||document.hidden||paused||pureAFK||dead()){
        if(name==='pension'&&typeof dockNight216==='function')dockNight216(null);
        const reflow=paintNight&&bar?.isConnected;
        leaveReview?.();leaveGuide?.();reviewHost=null;bar?.remove();paintNight?.();
        // The outgoing screen can be removed after the incoming one mounts.
        // Its old height must not influence cached HUD placement.
        if(reflow&&!document.hidden&&!dead())queueMicrotask(()=>window.dispatchEvent(new Event('pcp-panel140')));
        return;
      }
      // A replacement may already have the same active tab ID. Invalidate
      // the old worker and any remaining team drops before reusing its bar.
      if(reviewHost&&reviewHost!==root){leaveReview?.();leaveGuide?.()}
      reviewHost=root;
      if(bar?.parentElement===root)return;
      if(!bar){
        bar=document.createElement('nav');bar.dataset.pcp='routes169';bar.setAttribute('aria-label','本页规划');
        const advanced=document.createElement('details');
        advanced.dataset.planner216=name;advanced.innerHTML='<summary>在规划中查看详情</summary>';
        for(const [dest,label] of links){
          const shortcut=typeof jumpNative216==='function'&&(direct[name]?.[dest]||direct[name]?.[label]);
          const planner=()=>{window.__pcpOpenJump=dest;window.__pcpOpen?.(true)};
          if(shortcut){
            const old=document.createElement('button');
            old.type='button';old.textContent=label;old.dataset.detail216=dest;
            old.onclick=e=>{
              e.stopPropagation();
              if(!e.isTrusted||!advanced.open||!bar.isConnected||!bar.parentElement?.matches('#screen-'+name+'.active')||document.hidden||paused||pureAFK||dead())return;
              advanced.open=false;planner();
            };
            advanced.append(old);
          }
          const b=document.createElement('button');b.type='button';b.className='btn ghost';b.textContent=label;
          b.dataset.route2113=dest;if(!shortcut&&local[name]?.[0]===label)b.dataset.local2113='';
          if(shortcut){
            b.dataset.native216=shortcut;
            b.textContent=({gain:'本班收支',farm:name==='casino'?'收益预测':'空档路线',breed:'亲本筛选',ug:'资源优先级',raids:'团战备选',candy:'糖厂培养','home:rare':'游戏城模式',lv:name==='pension'?'喂糖线设置':name==='underground'?'队伍培养':label})[dest]||label;
          }
          b.onclick=e=>{
            e.stopPropagation();
            const current=bar.parentElement;
            if(!current?.classList.contains('active')||document.hidden||paused||pureAFK||dead())return;
            if(shortcut){
              if(bar.isConnected&&current.id==='screen-'+name)jumpNative216(e,shortcut);
              return;
            }
            if(reveal(current,name,label))return;
            planner();
          };
          bar.append(b);
        }
        if((name==='adventure'||name==='map'||name==='team')&&typeof mountBattle216==='function')leaveReview=mountBattle216(bar,name);
        if(name==='map'&&typeof mountMap216==='function')paintNight=mountMap216(bar);
        if((name==='adventure'||name==='casino'||name==='team')&&typeof mountPilot216==='function')paintNight=mountPilot216(bar,null,null,name==='team');
        if((name==='trade'||name==='raid')&&typeof mountGuide216==='function')leaveGuide=mountGuide216(bar,name);
        if(advanced.childElementCount>1)bar.append(advanced);
      }
      root.append(bar);paintNight?.();
      if(name==='pension'&&typeof dockNight216==='function')dockNight216(bar);
      if(paintNight)window.dispatchEvent(new Event('pcp-panel140'));
      if(name==='underground'){
        rewardNative174('ug',bar);
        if(typeof saveObject!=='undefined'&&saveSnapshot?.under?.slots?.length&&!saveObject?.reward174?.loaded)offerSave('地下化石',true);
      }
    },'nav');
  }
})();
function nativeHint(kind){
  const box=document.createElement('div');
  box.dataset.pcp=kind;
  box.style.cssText='flex:0 0 auto;min-width:0;max-width:100%;box-sizing:border-box;margin:4px 0;padding:6px 9px;border-radius:9px;background:#182641;color:#e5f1ff;font:600 12px/1.5 sans-serif;overflow-wrap:anywhere';
  return box;
}
(function mountPension(){
  let box,archive,loading,lastKey,owner,expanded=null,tickTimer=0,etaKey,etaRows,etaAt;
  const fmtDur=ms=>{
    if(ms<=0)return '已就绪';
    const m=Math.ceil(ms/60000);
    if(m>=1440){const d=Math.floor(m/1440),h=Math.floor(m%1440/60);return `${d}天${h?h+'小时':''}`}
    return m>=60?`${Math.floor(m/60)}小时${m%60?m%60+'分':''}`:`${m}分钟`;
  };
  const escH=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  function render(){
    const screen=document.getElementById('screen-pension');
    const top=!dead()&&!paused&&!pureAFK&&!document.hidden&&screen?.classList.contains('active')&&screen.querySelector('.pen-panel .pen-top');
    if(!top&&!box&&!tickTimer)return;
    const snap=saveSnapshot||MEM.pcpSnap;
    const penMons=top&&(snap?.mons||[]).filter(mon=>mon.w==='pension');
    const eggs=Array.isArray(snap?.eggs)?snap.eggs:[];
    const belue=Math.max(0,+snap?.belue||0);
    if(!top||(!penMons.length&&!eggs.length&&!belue)){
      box?.remove();box=null;lastKey='';expanded=false;
      if(tickTimer){clearInterval(tickTimer);tickTimer=0}
      return;
    }
    const account=JSON.stringify([snap.seed?.id,snap.seed?.since]);
    if(owner!==account){owner=account;expanded=false;lastKey=''}
    if(expanded===null)expanded=false;
    if(!box?.isConnected){
      lastKey='';
      box=nativeHint('pension-eta');
      box.style.cssText='flex:0 0 auto;grid-column:1/-1;min-width:0;max-width:100%;box-sizing:border-box;margin:4px 8px;padding:4px 8px;border-radius:9px;color:var(--text,inherit);font:inherit;font-size:12px;line-height:1.4;overflow-wrap:anywhere';
      top.parentElement.append(box);
      box.addEventListener('click',e=>{
        if(!e.target.closest?.('[data-pcp-pen-toggle]'))return;
        e.stopPropagation();expanded=!expanded;lastKey='';render();
      });
    }
    const now=Date.now(),slotsCount=Math.max(1,snap.incubators||1);
    const ready=eggs.filter(e=>+e.hatchAt>0&&+e.hatchAt<=now).length;
    if(!expanded&&!penMons.some(m=>+m.i!==132&&m.l<100)){
      const compactKey=[penMons.length,eggs.length,slotsCount,ready,belue].join('|');
      if(lastKey!==compactKey){
        box.innerHTML='<button type="button" data-pcp-pen-toggle="1" aria-expanded="false" style="width:100%;min-height:36px;text-align:left;border:0;background:transparent;color:inherit;font:inherit;cursor:pointer">▸ 寄养倒计时 · '+penMons.length+' 只'+(ready?' · '+ready+' 颗可孵':'')+'</button>';
        lastKey=compactKey;
      }
      if(tickTimer){clearInterval(tickTimer);tickTimer=0}
      return;
    }
    if(!archive){
      box.innerHTML='<button type="button" data-pcp-pen-toggle="1" aria-expanded="true">▾ 寄养倒计时 · 载入中</button>';
      if(!loading)loading=Promise.all(['evo','xp','species'].map(loadDataOnce)).then(([evo,xp,species])=>{
        archive={evo,xp,species};render();
      }).catch(()=>{loading=null;lastKey='';if(box)box.innerHTML='<button type="button" data-pcp-pen-toggle="1" aria-expanded="true">▾ 寄养资料暂不可用 · 收起后重试</button>'});
      return;
    }
    const minBucket=Math.floor(now/30000);
    if(!expanded&&box._etaBelue===belue&&box._etaSlots===slotsCount&&box._etaSnap===snap.mons&&box._etaBucket===minBucket&&box._etaStock===snap.items&&box._etaTeam===snap.team&&box._etaEggs===eggs&&box._etaReady===ready&&box._etaOwner===account&&lastKey)return;
    box._etaBelue=belue;box._etaSlots=slotsCount;box._etaOwner=account;box._etaSnap=snap.mons;box._etaBucket=minBucket;box._etaStock=snap.items;box._etaTeam=snap.team;box._etaEggs=eggs;box._etaReady=ready;
    const key=[expanded?1:0,minBucket,JSON.stringify([snap.team,snap.items?.['rare-candy'],snap.items?.['exp-candy-big'],snap.items?.['exp-candy-xl']]),belue,snap.incubators||1,expanded&&snap.eggProgress!=null?Math.round(snap.eggProgress*100):'',
      eggs.map(e=>`${e.id}:${e.hatchAt}:${e.shiny?1:0}`).join(','),
      (snap.mons||[]).map(mon=>mon.w==='pension'?[mon.u,mon.i,mon.l,mon.r,mon.x,mon.s,mon.penCandy||0].join(':'):mon.l<100?[mon.u,mon.w,mon.i,mon.l,mon.r,mon.x,mon.fav].join(':'):'').join('|')
    ].join('#');
    if(box.isConnected&&lastKey===key)return;
    const spName=id=>archive.species.sp[id]?.n||'#'+id;
    const estimateKey=account+'|'+key.slice(key.lastIndexOf('#')+1)+'|'+JSON.stringify([snap.team,snap.items?.['rare-candy'],snap.items?.['exp-candy-big'],snap.items?.['exp-candy-xl']]);
    if(etaKey!==estimateKey){
      etaRows=penMons.length&&PCP.pensionEstimates?PCP.pensionEstimates(snap,archive,window.PCC.candyPlan(snap,archive).lines):[];
      etaAt=snap.readAt||now;etaKey=estimateKey;
    }
    const entries=etaRows;
    const slots=Math.max(1,snap.incubators||1);
    const hasDitto=penMons.some(m=>+m.i===132);
    const readyEggs=eggs.filter(e=>+e.hatchAt>0&&+e.hatchAt<=now).length;
    const age=Math.max(0,now-etaAt);
    const remaining=ms=>ms==null?'—':ms<=age?'待同步':'约 '+fmtDur(ms-age);
    const soon=key=>entries.filter(e=>!e.status&&e[key]!=null).sort((a,b)=>a[key]-b[key])[0];
    const soonMon=soon('ms'),feedMon=soon('feedMs');
    const badges=[];
    if(readyEggs)badges.push(`<span style="background:#1e6b43;color:#d9ffe9;padding:1px 6px;border-radius:99px;font-weight:700">🥚 ${readyEggs} 颗可孵化</span>`);
    if(eggs.length>=slots&&!readyEggs)badges.push(`<span style="background:#5c3d12;color:#ffe6b5;padding:1px 6px;border-radius:99px;font-weight:700">孵蛋槽已满</span>`);
    if(belue>0)badges.push(`<span style="background:#2b356e;color:#d7deff;padding:1px 6px;border-radius:99px;font-weight:700">🫐 靛蓝果 ×${belue}</span>`);
    if(penMons.length&&!hasDitto)badges.push(`<span style="background:#4a2530;color:#ffd0dc;padding:1px 6px;border-radius:99px">未放百变怪</span>`);
    const summaryBits=[`寄养 ${penMons.length} 只`,`孵蛋 ${eggs.length}/${slots} 槽`];
    if(feedMon)summaryBits.push('喂糖 '+spName(feedMon.mon.i)+' '+(feedMon.mon.l>=feedMon.line?'已到':remaining(feedMon.feedMs)));
    if(soonMon)summaryBits.push('100 级 '+spName(soonMon.mon.i)+' '+remaining(soonMon.ms));
    let body='';
    if(!expanded){
      body=entries.filter(e=>e.mon.l<100&&+e.mon.i!==132).map(({mon,line,feedMs,ms,status})=>
        '<div style="font:600 12px/1.6 system-ui;overflow-wrap:anywhere">'+escH(spName(mon.i))+(mon.s?' ✨':'')+' Lv.'+mon.l+' · <span style="color:#95f0b8">'+escH(status||(!line?'喂糖待核':mon.l>=line?'可喂糖':'喂糖 Lv.'+line+' '+remaining(feedMs)))+'</span>'+(status?'':' · 满级 '+remaining(ms))+'</div>').join('');
      summaryBits.splice(2);
    }
    if(expanded){
      const rows=[];
      if(entries.length){
        const items=entries.map(({mon,line,feedMs,ms,status,note})=>{
          const nm=(mon.s?'✨':'')+spName(mon.i);
          const feed=mon.l>=100||status||!line?'—':mon.l>=line?'可喂糖':remaining(feedMs);
          return `<div style="padding:5px 8px;border-radius:7px;background:#ffffff0c"><b>${escH(nm)}</b> · Lv.${mon.l} · ${mon.r} 阶
            <div style="color:#95f0b8">喂糖${line&&mon.l<100?' · '+line+' 级':''}　${feed}</div>
            <div style="color:#ffd97d">100 级　${escH(status||remaining(ms))}</div>${note?`<small style="display:block;white-space:normal;line-height:1.5">${escH(note)}</small>`:''}</div>`;
        }).join('');
        rows.push(`<div style="margin-top:6px"><div style="font-size:11px;color:#9ec5ff;font-weight:700;margin-bottom:3px">寄养剩余时间</div><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(175px,100%),1fr));gap:4px">${items}</div></div>`);
      }
      if(eggs.length||hasDitto){
        const eggItems=eggs.map(e=>{
          const left=Number.isFinite(+e.hatchAt)&&+e.hatchAt>0?+e.hatchAt-now:NaN;
          const nm=(e.shiny?'✨ ':'')+spName(e.id);
          const st=!Number.isFinite(left)?'待同步':left<=0?'可立即孵化！':'还剩 '+fmtDur(left);
          return `<div style="display:flex;justify-content:space-between;gap:8px;padding:3px 6px;border-radius:7px;background:${left<=0?'#1b5237':'#ffffff0c'}"><span>🥚 <b>${escH(nm)}</b></span><span style="color:${left<=0?'#a3ffca':'#b9dcff'};font-weight:700;white-space:nowrap">${escH(st)}</span></div>`;
        }).join('');
        const prog=Number.isFinite(snap.eggProgress)?` · 下一颗蛋进度 ${Math.round(snap.eggProgress*100)}%`:'';
        const emptyHint=eggs.length<slots&&hasDitto?`（还有 ${slots-eggs.length} 个空孵蛋槽${prog}）`:prog;
        rows.push(`<div style="margin-top:6px"><div style="font-size:11px;color:#9ec5ff;font-weight:700;margin-bottom:3px">孵蛋与生蛋规划${escH(emptyHint)}</div>${eggItems?`<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(175px,100%),1fr));gap:4px">${eggItems}</div>`:'<div style="opacity:.8">孵蛋槽空闲，可继续下蛋。</div>'}</div>`);
      }
      body=rows.join('');
    }
    box.innerHTML=`<div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:6px"><div style="display:flex;flex-wrap:wrap;align-items:center;gap:5px;min-width:0"><b style="color:#ffd97d">🏠 培育屋规划</b><span>${escH(summaryBits.join(' · '))}</span>${badges.join('')}</div><button type="button" data-pcp-pen-toggle="1" aria-expanded="${expanded}" style="flex:none;border:1px solid #6ab0ff66;background:#223861;color:#e8f2ff;border-radius:7px;padding:2px 8px;font:600 11px/1.4 sans-serif;cursor:pointer">${expanded?'收起':'展开详情'}</button></div>${body}`;
    lastKey=key;
    if(!tickTimer)tickTimer=hudInterval(()=>{if(dead()||paused||document.hidden||!document.getElementById('screen-pension')?.classList.contains('active')){clearInterval(tickTimer);tickTimer=0;return}render()},30000);
  }
  watchScreen('screen-pension',render,'.pen-panel,.pen-top');
  onWin('pcp-save-ready',render);
})();

let localDayPlan=null,ugPinned8=null,ugShared8=null;
function undergroundProgress(data){
  const percent=Math.min(99.9,Math.floor(data.fraction*1000)/10);
  const seconds=Math.max(.1,Math.round(data.elapsed*(1-data.fraction)/data.fraction/100)/10);
  return {percent,status:percent+'% · '+(data.elapsed?'约剩 '+seconds+' 秒':'估算中')};
}
(function(){
  const B=globalThis.browser||globalThis.chrome;
  const names=(globalThis.PCP_NAMES&&PCP_NAMES.biome)||{};
  let species={};loadDataOnce('species').then(d=>{species=d.sp||{}}).catch(()=>{});
  const get=keys=>new Promise(resolve=>{try{let done=false;const finish=x=>{if(!done){done=true;resolve(x||{})}};const p=globalThis.browser?B.storage.local.get(keys):B.storage.local.get(keys,finish);if(p&&p.then)p.then(finish,()=>finish({}))}catch(_){resolve({})}});
  let ugCalc=null,ugCalcSeen=false;
  const ugInvest150=window.PCInvestView?.controller(()=>createPCPWorker('evtworker.js'),B.runtime.getURL('data/'),id=>species[id]?.n||'#'+id);
  const ugActive=()=>!pureAFK&&document.getElementById('screen-underground')?.classList.contains('active');
  let ugLoading=false,bayTask=null,previewTask=null;
  const previews=new Map();
  // Keep pending forecasts only in this tab. Completed results contain no
  // roster or save payload. Never infer a result from a missing or recalled slot.
  const auditKey='pcp.ug.pending.v1';
  let forecasts={},auditQueue=Promise.resolve();
  try{forecasts=JSON.parse(sessionStorage.getItem(auditKey)||'{}')||{}}catch(_){}
  function saveForecasts(){
    try{sessionStorage.setItem(auditKey,JSON.stringify(forecasts))}catch(_){}
  }
  let recent222=null,loading222=false;
  function stats222(grid,owner){
    if(!grid||!owner)return;
    let node=grid.parentElement.querySelector('[data-ug-audit222]');
    if(!node){node=document.createElement('div');node.dataset.ugAudit222='1';node.style.cssText='font:600 12px/1.6 system-ui;color:#b9e6ed;padding:5px 8px';grid.before(node)}
    if(!loading222&&recent222?.owner!==owner){
      loading222=true;
      get('pcpUgAudit').then(({pcpUgAudit:a})=>{recent222=a?.owner===owner?a:{owner,items:[]};if(node.isConnected&&PCP.ugOwner(saveSnapshot)===owner)draw()}).catch(()=>{}).finally(()=>loading222=false)
    }
    function draw(){
      const rows=recent222?.owner===owner?recent222.items.slice(0,30):[],fixed=rows.filter(x=>Number.isFinite(x.fixedDelta)),stat=rows.filter(x=>x.range),last=rows[0];
      const t=rows.length?'最近 '+rows.length+' 趟 · 固定命中 '+fixed.filter(x=>!x.fixedDelta).length+'/'+fixed.length+' · 区间命中 '+stat.filter(x=>x.inside).length+'/'+stat.length+
        ' · 上次 '+(names[last.b]||last.b)+' '+(last.fixed??'—')+' → '+last.reach+' 层'+(last.firstDiff?' · 首差 '+last.firstDiff+' 层':''):'地下对账 · 等待有效派遣';
      if(node.textContent!==t)node.textContent=t;
    }
    draw()
  }
  function rememberTrip(snap,bay,b,from,team,pred,byUid){
    if((!pred?.range&&!pred?.fixed252)||!team||!snap.seed)return;
    const row={model:pred.growth?'ug123':'ug108',owner:PCP.ugOwner(snap),bay,b,from,team,range:pred.range,
      expectedGeodes:pred.expectedGeodes,seconds:pred.seconds||null,estimate:Math.min(1000,Math.round(pred.d??pred.floor)+1)};
    const ids=snap.eventTeams?.['under:'+bay];
    if(ids?.length===3)row.uids=ids.map(String);
    const member=u=>byUid?.get(u)||snap.mons.find(m=>String(m.u)===u);
    const seq=snap.under?.seq,fx=pred.fixed252?.seq===seq?pred.fixed252:null;
    row.audit222={seq,version:'2.0.29',fixed:fx?Math.min(1000,fx.floor+1):null,fixedSeconds:fx?.seconds??null,
      lineup:row.uids?.map(u=>{const m=member(u);return m?[m.i,m.l,m.r,m.s,m.taste,m.b]:null})};
    if(!pred.range){if(!fx)return;row.model='fixed224';row.range=null;row.estimate=null}
    row.trace=fx?.trace;
    if(pred.growth&&row.uids)row.xp=row.uids.map(u=>member(u)?.x||0);
    const old=forecasts[bay],now=Date.now();
    if(old?.model===row.model&&old.audit222?.seq===seq&&old.audit222?.fixed===row.audit222.fixed&&!!old.trace===!!row.trace&&String(old.xp)===String(row.xp)&&now>=old.at&&now-old.at<60000&&old.team===team&&old.owner===row.owner&&old.b===b&&old.from===from&&
       old.expectedGeodes===row.expectedGeodes&&old.seconds===row.seconds&&old.estimate===row.estimate&&String(old.range)===String(row.range))return;
    forecasts[bay]={...row,at:now};saveForecasts();
  }
  function tripException(row,slot,snap){
    if(row.b!==slot.theme||row.from!==slot.from||slot.start<row.at||slot.start-row.at>=900000)return null;
    const base={id:PCP.inputHash([row.owner,row.bay,slot.start,row.team].join('|')),b:row.b,from:row.from,start:slot.start};
    if(slot.rc!=null)return {...base,reason:'recall'};
    if(slot.mons?.length!==3)return null;
    if(row.uids&&row.uids.some((u,i)=>u!==String(slot.mons[i])))return {...base,reason:'swap'};
    const members=slot.mons.map(uid=>snap.mons.find(m=>String(m.u)===String(uid)));
    const team=PCP.ugTeamKey(members);
    if(team&&team!==row.team)return {...base,reason:'stats'};
    return null;
  }
  function checkTrips(snap){
    if(!snap?.under||!Object.keys(forecasts).length)return;
    for(const slot of snap.under.slots){
      const row=forecasts[slot.bay];
      if(!row||row.owner!==PCP.ugOwner(snap))continue;
      if(!(slot.start>=row.at)||slot.rc==null&&(!(slot.end>slot.start)||!slot.trip))continue;
      if(row.audit222&&slot.rc==null&&!row.bound){
        const paired=PCP.ugPair(row,slot,snap);
        if(paired){
          row.bound=slot.start;
          if(row.audit222.seq+1!==snap.under.seq){row.audit222.unverifiedOrder=true;row.audit222.fixed=null}
          const real=saveObject?.under?.slots?.find(s=>s?.start===slot.start&&+s.bay===+slot.bay)?.res;
          if(row.audit222.fixed!=null&&row.trace&&real?.at&&real.hp){
            for(let i=0;i<Math.min(row.trace.length,paired.passed);i++){
              const k=row.from+i-1,expected=row.trace[i],observed=[real.at[k],...slot.mons.map(u=>Math.round(real.hp[u]?.[k]*100))];
              if(observed.every(Number.isFinite)&&observed.some((v,j)=>v!==expected[j])){
                Object.assign(row.audit222,{firstDiff:k+1,expected,observed});break
              }
            }
          }
          if(!row.audit222.firstDiff&&row.audit222.fixed!=null&&paired.reach!==row.audit222.fixed)row.audit222.firstDiff=Math.min(paired.reach,row.audit222.fixed);
          delete row.trace;saveForecasts();
        }
      }
      if(row.bound&&row.bound!==slot.start)continue;
      const match=PCP.ugPair(row,slot,snap);
      if(slot.rc==null&&slot.end>Date.now()){
        if(match&&!row.pendingLogged){row.pendingLogged=true;saveForecasts();
          auditQueue=auditQueue.then(()=>B.storage.local.set({['pcpUgPending'+slot.bay]:{...match,owner:row.owner}})).catch(()=>{})
        }
        continue
      }
      delete forecasts[slot.bay];saveForecasts();
      const exception=match?.done?null:tripException(row,slot,snap);
      if(!match?.done&&!exception)continue;
      auditQueue=auditQueue.then(async()=>{
        const {pcpUgAudit:log}=await get('pcpUgAudit');
        const items=log?.owner===row.owner&&Array.isArray(log.items)?log.items:[];
        const excluded=log?.owner===row.owner&&Array.isArray(log.excluded)?log.excluded:[];
        const id=(exception||match).id;
        if(items.some(x=>x.id===id)||excluded.some(x=>x.id===id))return;
        const updated={owner:row.owner,profile:JSON.stringify([snap.seed.id,snap.seed.since]),
          items:exception?items:[match,...items].slice(0,120),
          excluded:exception?[exception,...excluded].slice(0,30):excluded};
        await B.storage.local.set({pcpUgAudit:updated,['pcpUgPending'+slot.bay]:null});recent222=updated;
      }).catch(()=>{});
    }
  }
  function stopPreview(){
    if(!previewTask)return;
    clearTimeout(previewTask.timer);previewTask.worker?.terminate();previewTask=null;
  }
  // Only simulate the selected trio when it differs from the suggested trip.
  // Debounce edits and run a single worker for all changed bays.
  function previewBays(snap,pending){
    if(!pending.length){stopPreview();return}
    const key=JSON.stringify(pending.map(row=>row.key));
    if(key===previewTask?.key)return;
    stopPreview();
    const task=previewTask={key};
    const fail=()=>{
      if(task!==previewTask)return;
      stopPreview();task.failed=true;previewTask=task;
      paint().catch(()=>{});
    };
    task.timer=setTimeout(async()=>{
      if(task!==previewTask)return;
      if(paused||document.hidden||!ugActive()){stopPreview();return}
      try{
        const worker=await createPCPWorker('worker.js');
        if(task!==previewTask){worker.terminate();return}
        task.worker=worker;task.timer=setTimeout(fail,29000);
        worker.onerror=worker.onmessageerror=fail;
        worker.onmessage=({data})=>{
          if(task!==previewTask)return;
          if(data.t==='fail'){fail();return}
          if(data.t==='done'){
            if(!data.res?.range&&!data.res?.fixed252&&!pending[+data.tag]?.job.fixedOnly252){fail();return}
            if(previews.size>=32)previews.delete(previews.keys().next().value);
            previews.set(pending[+data.tag].key,data.res||{none:1});
          }
          if(data.t==='idle'){stopPreview();paint().catch(()=>{})}
        };
        worker.postMessage({t:'run',id:1,gen:1,base:B.runtime.getURL('data/'),snap,
          ver:B.runtime.getManifest().version,jobs:pending.map(({job},i)=>({job,tag:String(i)}))});
      }catch(_){fail()}
    },300);
  }
  function local252(){const el=document.querySelector('script[src*="/bundle/app."],link[as="script"][href*="/bundle/app."]');return !!el&&/app[.](?:4fd8e4e847|7babe62851|c278bcb03f|a81aa0cb63)[.]js(?:[?#]|$)/.test(el.src||el.href)}
  function fixedText252(row){const f=row?.fixed252;if(!f)return '';const fmt=v=>'通过 '+v.floor+' 层'+(v.loot?' · 至尊 '+v.loot.geo[4]+' · 传说 '+v.loot.geo[3]+' · 神奇糖果 '+v.loot.candy:'');
    return '固定序列试算 · '+fmt(f)+(f.alt?'；备选 '+f.alt.start+' 层起：'+fmt(f.alt)+(f.preferred?'（当前目标较优，仅参考）':''):'')+'（按计划顺序）'}
  function fixedJob252(snap,roster,p,offset,goal){
    if(!local252()||snap.under?.seqKnown252===false||!Number.isSafeInteger(snap.under?.seq)||!p?.team||p.team.length!==3||p.wave)return null;
    const job={k:'cur',theme:p.b,uids:p.team,start:p.start||1,preview:true,fixed252:true,fixedOnly252:true,offset252:offset,compare252:p.alternative?.start,goal252:goal};
    return {job,key:'fix252|'+roster.stamp()+'|'+JSON.stringify([job,snap.under.seq,p.team.map(u=>roster.byUid.get(String(u))?.x)])};
  }
  function prediction(row){
    if(row.conditional252)return row.b?'序列预计到 '+Math.min(1000,Math.round(row.floor)+1)+' 层':'条件均值约 '+Math.min(1000,Math.round(row.floor)+1)+' 层';
    return row.range?'约 '+Math.min(1000,Math.round(row.d??row.floor)+1)+' 层 · 80% 在 '+row.range.join('–')+' 层':row.b?'平均到 '+Math.min(1000,Math.round(row.floor)+1)+' 层':'待抽 · 均值约 '+Math.min(1000,Math.round(row.floor)+1)+' 层';
  }
  onWin('pcp-afk',()=>{if(pureAFK){cancelBays();stopPreview()}});
  onWin('pcp-pause',()=>{if(paused){cancelBays();stopPreview()}});
  document.addEventListener('change',e=>{if(e.target?.matches?.('select[data-ug-from]'))refreshBays()});
  document.addEventListener('visibilitychange',refreshBays);
  function cancelBays(){
    if(!bayTask)return;
    clearTimeout(bayTask.timer);bayTask.worker?.terminate();bayTask=null;
  }
  async function calculateBays(snap,roster,attempt=0,deadline=Date.now()+29000){
    const key=roster.stamp();
    if(!ugActive()||paused||document.hidden||ticket8||busy8)return;
    cancelBays();
    const task=bayTask={key,percent:0,status:'0% · 估算中'};
    const fail=()=>{
      if(task!==bayTask||task.failed)return;
      clearTimeout(task.timer);task.worker?.terminate();task.failed=true;
      if(attempt<2&&Date.now()+1000*(attempt+1)<deadline)task.timer=setTimeout(()=>{
        if(task===bayTask&&ugActive()&&!paused&&!document.hidden)calculateBays(snap,roster,attempt+1,deadline);
      },1000*(attempt+1));
      else{task.error=true;paint()}
    };
    task.timer=setTimeout(fail,Math.max(1,deadline-Date.now()));
    try{
      const worker=await createPCPWorker('worker.js');
      if(task!==bayTask||task.failed){worker.terminate();return}
      task.worker=worker;worker.onerror=worker.onmessageerror=fail;
      worker.onmessage=({data})=>{
        if(task!==bayTask||task.failed)return;
        if(data.t==='prog'&&data.fraction>0){
          Object.assign(task,undergroundProgress(data));
          for(const bar of document.querySelectorAll('[data-pcp-ug-plan] progress')){
            bar.value=task.percent;if(bar.previousElementSibling)bar.previousElementSibling.textContent=task.status;
          }
          for(const bar of document.querySelectorAll('[data-pcp-ug-route] progress'))bar.value=task.percent;
        }else if(data.t==='done'){
          const entry={tag:'ugday',res:data.res};
          if(!roster.matches(entry,'ugday')){fail();return}
          localDayPlan=entry;
          // Share a completed route, never a save. The full planner still
          // computes investment advice, future themes and alternate teams.
          if(!data.res.over&&!data.res.budgetLimited&&data.res.route&&PCP.ugOwner(snap)){
            try{
              const route={version:B.runtime.getManifest().version,day:PCP.ugDate(),owner:PCP.ugOwner(snap),entry};
              B.storage.local.set({pcpRoute176v026:route})?.catch?.(()=>{});
            }catch{}
          }
          cancelBays();paint();
        }else if(data.t==='fail')fail();
      };
      worker.postMessage({t:'run',id:1,gen:1,base:B.runtime.getURL('data/'),snap,
        ver:B.runtime.getManifest().version,jobs:[{tag:'ugday',job:{k:'ugday',routeOnly:true,fixed252:local252()}}]});
    }catch(_){fail()}
  }
  function loadBays(){
    if(ugLoading||ugCalcSeen)return;
    ugLoading=true;
    get(['pcpCalcCache026','pcpRoute176v026']).then(data=>{
      const route=data.pcpRoute176v026;
      if(route&&route.version===B.runtime.getManifest().version&&route.day===PCP.ugDate()&&
         route.owner&&route.owner===PCP.ugOwner(saveSnapshot)&&!localDayPlan)
        localDayPlan=route.entry;
      if(!ugCalcSeen)ugCalc=data.pcpCalcCache026;
      ugCalcSeen=true;ugLoading=false;
      if(ugActive())paint().catch(()=>{});
    });
  }
  try{window.__pcpOnCh((c,a)=>{if(a!=='local')return;if(c.pcpCalcCache026){ugCalcSeen=true;ugCalc=c.pcpCalcCache026.newValue}if(c.pcpCalcCache026&&ugActive()&&!paused)paint().catch(()=>{})})}catch(_){}
  
  let ugExpanded=false,ugRouteSig='',focus161=null;
  const escUg=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const fmtUgDur=sec=>{const s=Math.max(0,Math.round(+sec||0)),h=Math.floor(s/3600),m=Math.floor(s%3600/60);return h?`${h}时${String(m).padStart(2,'0')}分`:`${Math.max(1,m)}分`};
  // A batch is owned by this screen. Preparing changes only the native selectors.
  // The trusted confirmation below is the sole entry point to dispatch.
  let ticket8=null,note8='',busy8=false,stopped8=false,panel8=null,offer8=null;
  const same8=(a,b)=>a?.length===3&&b?.length===3&&a.every((x,i)=>String(x)===String(b[i]));
  const bay8=row=>document.querySelector('#ug-root .ug-bay.idle[data-bay="'+row.bay+'"]');
  const read8=()=>{
    const raw=rawSave();
    if(!raw)throw Error('等待读档');
    program8(true);
    return liveUgSnap216(PCP.slim(PCP.unpack(JSON.parse(raw))));
  };
  const fresh8=job=>ticket8===job&&!stopped8&&!paused&&!pureAFK&&!dead()&&ugActive()&&!document.hidden&&
    navigator.onLine!==false&&PCP.ugDate()===job.day&&ugPreference===job.preference&&
    PCP.ugOwner(saveSnapshot)===job.owner&&!document.querySelector('#modal-root.open')&&tabOwner.tick();
  function yieldDispatch84(){
    if(window.__pcpWildLockOn?.()&&!undergroundFree204?.())
      throw Error((ugBlock205||'正在核对闪光预约')+(ticket8?.prepared?'，已停止后续派出，请核对回执':'，已停止配队，尚未派出'));
  }
  function check8(job,requireTeams=false,currentOnly=false){
    if(conflict103())throw Error(conflictMsg103);
    yieldDispatch84();
    if(!fresh8(job))throw Error('画面、日期或操作状态变化，请重新配队');
    const s=read8(),roster=PCP.ugRoster(s);
    if(PCP.ugOwner(s)!==job.owner||!roster.current||PCP.ugGoal(s)!==job.goal||
       +s.under.sent!==job.sent+job.done||roster.runs<job.rows.length-job.done)throw Error('剩余次数或目标变化');
    const expected=job.rows[job.done]?.conditional252;
    if(expected&&(!local252()||s.under.seqKnown252===false||s.under.seq!==expected.seq||!!s.bossNight!==expected.night))
      throw Error('派遣序号或昼夜变化，已停止并等待重算');
    for(const r of job.rows.slice(job.done,currentOnly?job.done+1:undefined)){
      const bay=bay8(r),from=bay?.querySelector('[data-ug-from]');
      if(!bay||!names[r.b]||!bay.querySelector('.ug-theme')?.textContent.includes(names[r.b])||
         !roster.canPick(r.b,r.bay)||!roster.valid(r.team,r.bay)||
         r.team.some((u,i)=>roster.byUid.get(String(u))?.i!==r.ids[i]))throw Error((r.bay+1)+' 号位或队员已变化');
      if(requireTeams&&(!same8(s.eventTeams?.['under:'+r.bay],r.team)||+(from?.value||1)!==r.start||
         !bay.querySelector('[data-ug-go="'+r.bay+'"]:enabled')))throw Error((r.bay+1)+' 号位的队伍、层数或出发按钮已变化');
    }
    return {s,roster};
  }
  async function wait8(job,fn,ms,message){
    const end=Date.now()+ms;
    do{
      if(!fresh8(job))throw Error('操作已中断');
      yieldDispatch84();
      const x=fn();if(x)return x;
      if(!await control20.wait(100))throw Error('操作已中断，请检查已派队伍');
    }while(Date.now()<end);
    throw Error(typeof message==='function'?message():message);
  }
  // The save can arrive while the game still has its dispatch lock.
  // Wait for both the old idle bay to disappear and the new button to settle.
  async function readyBay83(job,r){
    const prev=job.rows[job.done-1],after=Date.now()+(prev?1250:300);
    let button=null,since=0;
    note8='已派 '+job.done+'/'+job.rows.length+' · 等待 '+(r.bay+1)+' 号位就绪';show8();
    await wait8(job,()=>{
      const bay=bay8(r);
      const el=bay?.querySelector('[data-ug-go="'+r.bay+'"]:enabled');
      if(!el||!el.isConnected||prev&&bay8(prev)||document.querySelector('#evt-pick.open')){
        button=null;return false;
      }
      if(button!==el){button=el;since=Date.now()}
      return Date.now()>=after&&Date.now()-since>=400;
    },12000,(r.bay+1)+' 号位仍在刷新，请核对剩余队伍');
  }
  function show8(){
    if(dead()||!panel8?.isConnected)return;
    const job=ticket8,rows=job?.rows||offer8?.rows||[];
    const button=(k,label)=>'<button type="button" data-batch8="'+k+'" style="background:'+(k==='cancel'?'#374764':'#68edcf')+';color:'+(k==='cancel'?'white':'#102337')+';border:0;border-radius:9px;font-weight:bold;min-height:42px;padding:6px 12px">'+label+'</button>';
    const cards=job?rows.map((r,i)=>'<div style="margin:6px 0;border-left:3px solid #65e1d2;padding-left:8px;overflow-wrap:anywhere">'+
      (i<job.done?'✓ ':'')+(r.bay+1)+' 号 · '+escUg(names[r.b])+' · <b>第 '+r.start+' 层起</b><br>'+r.labels.map(escUg).join(' · ')+'</div>').join(''):'';
    const buttons=busy8?button('cancel','停止后续操作'):job?button('send','确认派出 '+rows.length+' 队')+' '+button('cancel','取消派出'):
      rows.length?button('prepare','按规划配好 '+rows.length+' 队')+(offer8?.quick? ' '+button('quick','一键配队并派出 '+rows.length+' 队'):''):'';
    const raid=PCP.raidGuard106(undergroundSnap106(saveSnapshot));
    const reserved218=saveSnapshot?.zoneTeam218?.length||0;
    const shift=activeShift216(saveSnapshot),count=shift?new Set((saveSnapshot.team||[]).map(String)).size:0;
    const warning=(count?'<p data-reserve216>智能挂机 · 留队 '+count+' 只（含车头），地下仅用替补。暂停或停止轮班可解除。</p>':'')+(reserved218?'<p>当前首领战留队 '+reserved218+' 只 · 不参与地下派遣</p>':'')+(raid.active&&rows.length?'<p style="color:#ffe29e">本期 '+escUg(species[raid.id]?.n||'传说超级团战')+' · '+escUg(raid.stage)+(raid.held.length?' · 已留队 '+raid.held.length+' 只':raid.released?' · 已允许本阶段主力下矿':' · 尚未读取出战队，请先核对主力')+'</p>':'');
    const order=(job||offer8)?.planEntry?.res?.fixedPlan252?.order224;
    const day=(job||offer8)?.planEntry?.res?.fixedPlan252?.day226;
    const summary=day&&order&&order.bays.length===rows.length?'<div style="color:#a7f3d0;margin-bottom:6px">本批 '+day.exec.map(b=>(b+1)+'号').join(' → ')+' · '+(order.checked>1?'已比较 '+order.checked+' 种顺序 · ':'')+'余下 '+day.path.length+' 趟预计'+escUg(PCP.ugGoals[(job||offer8).goal])+' '+PCP.ugAmount((job||offer8).goal,day.after)+'</div>':order&&order.bays.length===rows.length?'<div style="color:#a7f3d0;margin-bottom:6px">比较 '+order.checked+' 种顺序 · '+order.bays.map(b=>(b+1)+'号').join(' → ')+' · '+escUg(PCP.ugGoals[(job||offer8).goal])+' '+PCP.ugAmount((job||offer8).goal,order.before)+' → '+PCP.ugAmount((job||offer8).goal,order.after)+'</div>':'';
    let horizon='';
    if(shift&&!job&&offer8?.rows?.length&&offer8.rows.length===offer8.planEntry?.res?.plan?.length){
      const projection=PCP.ugWindow216(undergroundSnap106(saveSnapshot),shift,offer8.planEntry.res);
      if(projection){
        const {goal,immediate:x,delayed:y,waitUntil}=projection;
        const amount=n=>PCP.ugAmount(goal,n);
        const text='按留队方案预计 · 截止前可回 '+x.count+' 队，'+PCP.ugGoals[goal]+' '+amount(x.value)+
          (x.road?' · 跨截止 '+x.road+' 队，另计 '+amount(x.after):'')+
          (x.miss?' · 来不及出发 '+x.miss+' 队':'')+(x.unknown?' · 后续 '+x.unknown+' 队待重算':'')+
          (y?'。等 '+new Date(waitUntil).toTimeString().slice(0,5)+' 首队返回再派，同一方案截止前'+
            (y.value<x.value?'少 '+amount(x.value-y.value):'收益相同'):'')+'。以游戏确认和实收为准。';
        horizon='<p data-horizon216>'+escUg(text)+'</p>';
      }
    }
    const html=warning+horizon+summary+cards+(note8?'<p role="status">'+escUg(note8)+'</p>':'')+buttons;
    const changed=panel8._html!==html||panel8.querySelectorAll('[data-batch8=prepare]').length>1;
    if(changed){panel8._html=html;panel8.innerHTML=html}
    panel8.hidden=!html;
    // The picker may appear after the HUD cached its default position.
    // Re-evaluate only when the visible controls change, never on a countdown.
    if(changed&&(buttons||count)&&!panel8.layout20){
      const panel=panel8;
      panel.layout20=requestAnimationFrame(()=>{
        panel.layout20=0;
        if(panel===panel8&&panel.isConnected&&!panel.hidden&&ugActive()&&!document.hidden)
          window.dispatchEvent(new Event('pcp-panel140'));
      });
    }
  }
  function invalidate8(){
    stopped8=true;
    if(!busy8){ticket8=null;ugPinned8=null;note8='';show8()}
  }
  onWin('pointerdown',e=>{if(e.isTrusted&&busy8)stopped8=true},true);
  onWin('keydown',e=>{if(e.isTrusted&&busy8)stopped8=true},true);
  onWin('pcp-interrupt200',invalidate8);
  async function batch8(action){
    if(action==='cancel'){invalidate8();if(!busy8)note8='已取消派出，保留已选的成员和层数';refreshBays();return}
    if(busy8)return;
    if(action==='prepare'&&!ticket8&&offer8?.rows.length){
      ticket8=offer8;ugPinned8=ticket8;
    }else if(action!=='send'||!ticket8?.prepared)return;
    const job=ticket8;
    busy8=true;stopped8=false;ugBlock205='';note8='正在核对…';show8();
    let sending=false,lease20;
    try{
      if(document.querySelector('#evt-pick.open'))throw Error('请先关闭当前编队窗口');
      if(action==='prepare'){
        const initial=check8(job);
        if(initial.roster.stamp()!==job.stamp)throw Error('规划已更新');
        for(const r of job.rows){
          note8='正在准备 '+(r.bay+1)+' 号位，尚未出发';show8();
          const {s:current,roster}=r===job.rows[0]?initial:check8(job),target='under:'+r.bay;
          if(!same8(current.eventTeams?.[target],r.team)){
            const slot=bay8(r).querySelector('[data-ug-slot="'+r.bay+'.0"]');
            if(!slot||!fillOpenPicker)throw Error('未找到地下选队入口');
            slot.click();
            const pk=await wait8(job,()=>document.querySelector('#evt-pick.open #evt-team > .slot')?.closest('#evt-pick'),2500,'游戏没有打开地下编队');
            const valid=()=>fresh8(job)&&(!window.__pcpWildLockOn?.()||undergroundFree204?.())&&pk.classList.contains('open')&&
              Number(pk.querySelector('#evt-pick-head h2')?.textContent.match(/\d+/)?.[0])===r.bay+1&&
              pk.querySelector('#evt-pick-head .ug-theme')?.textContent.includes(names[r.b]);
            if(!valid())throw Error('地下编队窗口与规划不符');
            const team=r.team.map(u=>roster.byUid.get(String(u)));
            const msg=await fillOpenPicker(pk,target,team,valid,team.map(m=>species[m.i]?.n||''));
            if(!valid()||!same8(read8().eventTeams?.[target],r.team))throw Error(ugBlock205||msg||'队员未保存');
            pk.querySelector('[data-evt-close]')?.click();
            await wait8(job,()=>!document.querySelector('#evt-pick.open'),1600,'请关闭选队窗口后重试');
          }
        }
        // Opening another picker can rebuild the bay DOM. Set floors last.
        for(const r of job.rows){
          const select=bay8(r)?.querySelector('select[data-ug-from]');
          if(+(select?.value||1)===r.start)continue;
          if(!select||select.disabled||![...select.options].some(x=>+x.value===r.start&&!x.disabled))throw Error('起始层尚未开放');
          select.value=String(r.start);select.dispatchEvent(new Event('change',{bubbles:true}));
          await wait8(job,()=>+(bay8(r)?.querySelector('[data-ug-from]')?.value||1)===r.start,1600,'起始层未生效');
        }
        const confirmed=check8(job,true);
        // Reservations now include our own picks. Reuse only if undoing those
        // exact reservations reproduces the original input, and all rows still validate.
        if(job.planEntry?.res?.route&&confirmed.roster.stamp()!==job.stamp){
          const teams={...confirmed.s.eventTeams};
          for(const row of job.rows){
            const key='under:'+row.bay;
            teams[key]=initial.s.eventTeams?.[key]||[];
          }
          if(PCP.ugRoster({...confirmed.s,eventTeams:teams}).stamp()===job.stamp){
            const saved={tag:'ugday',res:{...job.planEntry.res,ugSig:confirmed.roster.stamp()}};
            if(confirmed.roster.matches(saved,'ugday'))localDayPlan=saved;
          }
        }
        job.prepared=true;note8='已配好，请核对层数和队员。尚未派出。';
      }
      if(action==='send'||job.runNow224){
        yieldDispatch84();
        if(!(lease20=autoTake('ug-dispatch',180000)))throw Error('其他操作进行中');
        sending=true;
        for(const r of job.rows){
          await readyBay83(job,r);
          if(!fresh8(job))throw Error('操作已中断');
          const floor=bay8(r)?.querySelector('select[data-ug-from]');
          // A native redraw can reset the remaining floor selectors to 1.
          if(job.done&&r.start>1&&floor?.value==='1'&&!floor.disabled&&
             [...floor.options].some(o=>+o.value===r.start&&!o.disabled)){
            const {s:cur}=check8(job,false,true);
            if(!same8(cur.eventTeams?.['under:'+r.bay],r.team))throw Error('队伍已变化');
            floor.value=String(r.start);floor.dispatchEvent(new Event('change',{bubbles:true}));
            await readyBay83(job,r);
          }
          if(!fresh8(job)||!mapActions.confirmLease20(lease20))throw Error('操作已中断');
          // A member in any later trio may have been taken since preview.
          // Check the whole batch once, then verify the active row after each receipt.
          const verified=check8(job,true,job.done>0);
          if(r.fixed252&&r.fixed252.seq===verified.s.under.seq){
            const members=r.team.map(u=>verified.roster.byUid.get(String(u)));
            rememberTrip(verified.s,r.bay,r.b,r.start,PCP.ugTeamKey(members),r,verified.roster.byUid);
          }
          if(document.querySelector('#evt-pick.open'))throw Error('编队窗口已打开');
          note8='已确认 '+job.done+' 队 · 等待 '+(r.bay+1)+' 号位回执';show8();
          bay8(r).querySelector('[data-ug-go="'+r.bay+'"]').click();
          let prev='',issue='未收到出发回执';
          await wait8(job,()=>{
            if(conflict103())throw Error(conflictMsg103);
            const raw=rawSave();if(!raw||raw===prev)return false;
            prev=raw;const state=PCP.unpack(JSON.parse(raw)),u=state.under;
            // A counter alone can belong to another operation. Confirm the
            // exact bay, cave, floor, saved order and forms before advancing.
            if(u?.day!==job.day||+u.sent!==job.sent+job.done+1||!Array.isArray(u.slots))return false;
            const matches=u.slots.filter(x=>x?.bay!=null&&+x.bay===r.bay);
            if(matches.length!==1){issue='派遣槽位不唯一或未同步';return false}
            const sl=matches[0];
            if(sl.theme!==r.b){issue='洞穴回执不符';return false}
            if(+(sl.from??1)!==r.start){issue='起始层回执不符';return false}
            if(!Array.isArray(sl.mons)||sl.mons.length!==3||
               !sl.mons.every((m,i)=>m?.uid!=null&&String(m.uid)===String(r.team[i])&&+m.id===r.ids[i])){
              issue='成员顺序或形态回执不符';return false;
            }
            if(PCP.ugOwner(PCP.slim(state))!==job.owner)throw Error('训练家已变，已停止后续派出');
            return true;
          },16000,()=>issue+'，请核对游戏，未自动重试');
          job.done++;
        }
        note8='✓ 已派出 '+job.done+' 队';ticket8=ugPinned8=offer8=null;
        localDayPlan=null;ugRouteSig='';
      }
    }catch(e){
      note8=(job.done?'已确认派出 '+job.done+' 队 · ':'')+e.message;
      ticket8=ugPinned8=offer8=null;
    }finally{
      if(sending)autoFree('ug-dispatch',lease20);
      ugRead205=null;busy8=false;show8();offerSave('underground',true);refreshBays();
    }
  }
  onWin('click',e=>{
    if(!e.isTrusted||!ugActive()||paused||document.hidden)return;
    const btn=e.target.closest?.('[data-batch8]');
    if(!btn?.isConnected||!btn.closest('#screen-underground.active [data-pcp-batch8]'))return;
    e.stopPropagation();
    const action=btn.dataset.batch8;
    if(action==='quick'){
      if(!offer8?.quick||busy8||ticket8||btn.disabled||!panel8?.contains(btn))return;
      offer8={...offer8,runNow224:true};batch8('prepare');return
    }
    if(action==='prepare'){
      if(busy8||ticket8||btn.disabled)return;
      if(btn.closest('[data-pcp-batch8]')!==panel8)refreshBays();
      if(!panel8?.isConnected||!panel8.querySelector('[data-batch8=prepare]'))return;
    }
    if(action==='send'&&(!ticket8?.prepared||!panel8?.contains(btn)))return;
    batch8(action);
  },true);
  function mount8(grid,snap,roster,result){
    if(dead())return;
    const root=grid.closest('#screen-underground')||grid.parentElement;
    const keep=panel8?.isConnected&&panel8.parentElement===grid.parentElement;
    for(const old of root.querySelectorAll('[data-pcp-batch8]')){
      if(!keep||old!==panel8)old.remove();
    }
    if(!keep){
      panel8=document.createElement('div');panel8.dataset.pcpBatch8='';
      panel8.style.cssText='margin:6px;padding:9px 10px;background:#132844;color:#e5f5ff;border-radius:10px;font:500 13px/1.5 system-ui';
      grid.before(panel8);
    }
    if(!ticket8){
      const rows=(result?.res?.plan||[]).filter(r=>!r.wave&&Number.isInteger(r.bay)&&bay8(r)&&roster.canPick(r.b,r.bay)&&roster.valid(r.team,r.bay))
        .slice(0,roster.runs).map(r=>({...r,start:r.start||1,team:r.team.slice(),ids:r.team.map(u=>roster.byUid.get(String(u)).i),
          labels:r.team.map((u,i)=>{const m=roster.byUid.get(String(u));return (m.s?'✨':'')+(species[m.i]?.n||'#'+m.i)+' Lv.'+m.l+' '+m.r+' 阶'+(r.copyNotes?.[i]?'（'+r.copyNotes[i]+'）':'')})}));
      offer8=rows.length&&new Set(rows.map(x=>x.bay)).size===rows.length&&new Set(rows.flatMap(x=>x.team.map(String))).size===3*rows.length?
        {rows,quick:!!result.res.fixedPlan252?.order224&&rows.length===result.res.plan.length&&local252()&&rows.every((r,i)=>r.fixed252?.seq===snap.under.seq+i),planEntry:result,stamp:roster.stamp(),owner:PCP.ugOwner(snap),preference:ugPreference,goal:PCP.ugGoal(snap),day:roster.day,sent:+snap.under.sent,done:0}:null;
    }
    show8();
  }
  // UG35: never interpret an unavailable roster as an exhausted allowance.
  let lastUgSource,lastUgRoster,lastUgProgram,lastUgGoal,lastUgRelease,lastUgShift216;
  function roster35(source,snap){
    const day=PCP.ugDate();
    if(source!==lastUgSource||lastUgRoster?.day!==day||lastUgProgram!==snap.program8||
       lastUgGoal!==snap.ugGoal||lastUgRelease!==snap.release106||lastUgShift216!==snap.nightTeam216){
      lastUgRoster=PCP.ugRoster(snap,day);
      lastUgSource=source;lastUgProgram=snap.program8;lastUgGoal=snap.ugGoal;lastUgRelease=snap.release106;lastUgShift216=snap.nightTeam216;
    }
    return lastUgRoster;
  }
  function status35(roster,synced,under){
    const sent=under?.sent;
    if(!synced||!roster.current||!(Number.isInteger(sent)||typeof sent==='string'&&/^\d+$/.test(sent))||
       +sent<0||+sent>roster.perDay)return '正在同步地下派遣次数';
    return roster.runs<=0?'今日 '+roster.perDay+' 场已全部派完':'';
  }
  async function paint(){if(dead()||paused||!ugActive()||document.hidden||!document.querySelector('.ug-bay'))return;
    const snap=liveUgSnap216(saveSnapshot||MEM.pcpSnap);if(!snap||snap.lockOnly)return;
    const cache=ugCalc,roster=roster35(saveSnapshot||MEM.pcpSnap,snap);
    const state35=status35(roster,!!snapshot20(),snap.under);
    const entry=cache?.byKey?.[cache.byTag?.ugday];
    const ready=!state35&&roster.runs>0;
    const useFixed=ready&&local252()&&snap.under.seqKnown252!==false;
    const candidate=ready&&roster.matches(entry,'ugday')&&(useFixed?entry.res.fixedPlan252?.order224:!entry.res.fixedPlan252)?entry:null;
    const result=ready&&(candidate||(roster.matches(localDayPlan,'ugday')&&(useFixed||!localDayPlan.res.fixedPlan252)?localDayPlan:null));
    if(ticket8&&(ticket8.owner!==PCP.ugOwner(snap)||ticket8.day!==PCP.ugDate()))invalidate8();
    const plan=ticket8?.rows||result?.res?.plan||[];
    const daily226=result?.res?.fixedPlan252?.day226;
    const hold226=daily226&&!ticket8&&daily226.skipped.length?'暂留 '+daily226.skipped.map(b=>(b+1)+'号').join('、')+'位 · '+(plan.length?'本批先派 '+plan.length+' 队':'等 '+(daily226.path[0]+1)+' 号位领回后重算'):'';

    if((result||null)!==ugShared8){ugShared8=result||null;window.dispatchEvent(new Event('pcp-ug-shared8'))}
    // Last departures must be usable with the route details collapsed.
    // Wait for native idle bays and confirmed saves, never dispatch in paint().
    const last164=ready&&roster.current&&roster.runs<=2&&!!document.querySelector('#ug-root .ug-bay.idle');
    if(!(ugExpanded||last164)||!roster.runs||result||ticket8||busy8)cancelBays();
    else if(ready&&(ugExpanded||ugCalcSeen)&&bayTask?.key!==roster.stamp())calculateBays(snap,roster);
    const box=roster.byUid,goal=PCP.ugGoal(snap);
    const grid=document.querySelector('#screen-underground.active [data-ug-bays]');
    stats222(grid,PCP.ugOwner(snap));
    let list=grid?.parentElement.querySelector('[data-pcp-ug-route]');
    if(grid){
      // Keep the native select mounted while route progress is redrawn.
      let picker=grid.parentElement.querySelector('[data-pcp-maximize]');
      if(!picker){
        picker=document.createElement('label');picker.dataset.pcpMaximize='1';
        picker.style.cssText='display:flex;align-items:center;gap:8px;flex-wrap:wrap;background:var(--panel,#152743);color:var(--text,#dff6ff);padding:8px 10px;border:1px solid #40869b;border-radius:12px;margin:6px 0;font:600 13px/1.4 system-ui';
        picker.innerHTML='<span>⛏ 地下优先刷</span><select aria-label="地下探险优先资源" style="flex:1 1 128px;max-width:100%;min-width:0;padding:6px 8px;min-height:38px;border-radius:8px;font:inherit;color:#99f8ea;background:#142f45;border:1px solid #3d8c9e"></select><small style="flex-basis:100%;font-size:12px"></small>';
        const select=picker.querySelector('select');
        for(const [k,label] of Object.entries(PCP.ugGoals))select.add(new Option(label+(k==='mega'?' (Mega)':''),k));
        grid.before(picker);
      }
      const select=picker.querySelector('select');
      const mega=select.querySelector('[value="mega"]'),locked=!!PCP.stoneCheck(null,'',snap).block;
      if(mega.disabled!==locked)mega.disabled=locked;
      // A mobile picker can update value before either event. Do not
      // restore an unchanged preference while the system picker is closing.
      if(select.dataset.goal!==goal){
        select.dataset.goal=goal;
        if(select.value!==goal)select.value=goal;
      }
      const hint=picker.querySelector('small');
      const note=(goal==='mega'?'按剩余场次的至尊晶洞预计掉落数配队，已派队伍不变':goal==='legend'?'含低档晶洞升档，按开出宝石数配队':goal==='direct'?'只算直接掉落的传说晶洞':'按剩余场次合计，已派队伍不变')+(locked?' · 通关卡洛斯联盟解锁 Mega':'');
      if(hint.textContent!==note)hint.textContent=note;

      if(!list){
        list=document.createElement('div');
        list.dataset.pcpUgRoute='1';
        list.style.cssText='margin:6px;padding:9px 11px;border-radius:11px;background:linear-gradient(135deg,#15203b,#1b2a4b);border:1px solid #6ab0ff44;color:#eef4ff;font:500 12.5px/1.5 -apple-system,"PingFang SC","Microsoft YaHei",system-ui,sans-serif;box-sizing:border-box;max-width:100%;overflow-wrap:anywhere';
        grid.before(list);ugRouteSig='';
      }
      const monNm=uid=>{const m=box.get(String(uid));return m?(m.s?'✨':'')+((species[m.i]||{}).n||('#'+m.i))+(m.r!=null?'·'+m.r+'阶':''):String(uid)};
      const activeSlots=((snap.under&&snap.under.slots)||[]).filter(s=>s&&s.rc==null&&+s.end>Date.now());
      let headerMeta='',bodyHtml='',sig='';
      if(ticket8){
        headerMeta='本轮 '+ticket8.rows.length+' 队 · '+PCP.ugGoals[ticket8.goal];sig='batch8'+headerMeta;
      }else if(state35){
        const returned=(snap.under?.slots||[]).filter(x=>x&&x.rc==null&&+x.end>0&&+x.end<=Date.now()).length;
        headerMeta=state35+(returned?' · '+returned+' 队已返回，待结算':'')+(activeSlots.length?' · '+activeSlots.length+' 支队伍探索中':'');
        sig='status35|'+headerMeta;
      }else if(!ugExpanded&&roster.runs>0&&(!last164||result)){
        if(last164){
          const count=plan.filter(x=>!x.wave&&bay8(x)&&roster.canPick(x.b,x.bay)&&roster.valid(x.team,x.bay)).length;
          headerMeta='今日剩余 '+roster.runs+' 场 · '+(count?'可配 '+count+' 队':hold226||'暂无合规队伍，展开查看路线');sig='tail164|'+headerMeta+'|'+roster.stamp();
        }else{
        headerMeta='今日剩余 '+roster.runs+' 场 · '+(result?'已有路线':'按需计算');sig='fold89|'+headerMeta;}
      }else if(result?.res?.route?.length){
        const route=result.res.route,rounds=new Map();let floors=0,secs=0;
        for(const sl of activeSlots)rounds.set(0,Math.max(rounds.get(0)||0,((+sl.end||0)-Date.now())/1000));
        const fixedRows=[];
        const rowHtmls=route.map((row)=>{
          const zoneTxt=row.b?(names[row.b]||row.b):('待抽('+Object.keys(row.odds||{}).map(k=>names[k]||k).join('/')+')');
          if(!row.team.length)return `<div style="padding:5px 7px;border-radius:8px;background:#ffffff0a"><b>第${row.number}场 · ${row.bay+1}号位 · ${escUg(zoneTxt)}${row.wave?'（待领回复核）':''}</b> <span style="opacity:.75">未排满 · 请检查可用队员、占用和模拟数据</span></div>`;
          floors+=row.cleared;secs+=row.seconds;rounds.set(row.wave,Math.max(rounds.get(row.wave)||0,row.seconds));
          const ord=plan.findIndex(p=>!row.wave&&p.bay===row.bay&&p.b===row.b),endTxt=prediction(row),fp=ord>=0?fixedJob252(snap,roster,row,ord,goal):null,fc=fp&&previews.get(fp.key),fixed=fc?.fixed252||row.fixed252;
          const validFixed=local252()&&ord>=0&&fixed&&fixed.seq===snap.under?.seq+ord;
          const cond=row.conditional252&&local252()&&row.conditional252.seq===snap.under?.seq+route.indexOf(row)?row.conditional252:null;
          const fixedInfo=validFixed?fixedText252({fixed252:fixed}):cond&&row.b?'领回后按实际主题重算 · 暂估通过 '+Math.round(cond.floor)+' 层':cond?'按未揭晓洞穴概率试算 · 约 '+Math.round(cond.floor)+' 层 · '+PCP.ugGoals[goal]+' '+PCP.ugAmount(goal,cond.value):'';
          if(validFixed&&fixed.loot)fixedRows.push(fixed.loot);
          return `<div style="padding:5px 8px;border-radius:8px;background:#ffffff0c;border-left:3px solid #6ab0ff"><div style="display:flex;flex-wrap:wrap;justify-content:space-between;gap:4px"><b>第${row.number}场 · ${row.bay+1}号位 · ${escUg(zoneTxt)}${row.wave?'（待领回复核）':''}</b><span style="color:#ffd97d;font-weight:700">${row.start}层起 → ${escUg(endTxt)} · 约${fmtUgDur(row.seconds)}</span></div><div style="color:#cde4ff;margin-top:2px">${escUg(row.team.map((uid,i)=>monNm(uid)+(row.copyNotes?.[i]?'（'+row.copyNotes[i]+'）':'')).join('、'))} <span style="opacity:.75">· 预计${PCP.ugGoals[result.res.goal]} ${PCP.ugAmount(result.res.goal,row.value)}${row.seconds>0?' · 每小时约 '+PCP.ugAmount(result.res.goal,3600*row.value/row.seconds):''}</span></div>${fixedInfo?'<div style="color:var(--muted,#b9d9ed)">'+escUg(fixedInfo)+'</div>':''}</div>`;
        });
        const elapsed=daily226?.wall??[...rounds.values()].reduce((a,b)=>a+b,0);
        headerMeta=`今日剩余 ${roster.runs} 场 · 已排 ${route.filter(row=>row.team.length===3).length} 场 · 预计${PCP.ugGoals[result.res.goal]} ${PCP.ugAmount(result.res.goal,result.res.income)} · 共过约 ${Math.round(floors)} 层 · 并行约 ${fmtUgDur(elapsed)}`;
        sig=`ok|${ugExpanded?1:0}|${roster.stamp()}|${result.res.income}|${route.map(r=>r.team.join(',')).join(';')}|${activeSlots.length}|${Math.floor(elapsed/60)}|${rowHtmls.join('').length}|${PCP.inputHash(rowHtmls.join(''))}`;
        if(ugExpanded){
          const sum=fixedRows.reduce((a,l)=>({sup:a.sup+(l.geo?.[4]||0),legend:a.legend+(l.geo?.[3]||0),candy:a.candy+(l.candy||0)}),{sup:0,legend:0,candy:0});
          const full=result.res.fixedPlan252;
          const dailyText=daily226?'<div style="padding:6px 0;color:#a7f3d0">'+(daily226.tailBays?.length?'末趟比较 '+daily226.tailBays.map(b=>b+1).join('、')+' 号位 · 选 '+(daily226.path.at(-1)+1)+' 号位<br>':'')+'全天 '+roster.perDay+' 趟 · 已出发 '+snap.under.sent+' 趟 · 剩余顺序 '+daily226.path.map(b=>b+1).join(' → ')+'<br>剩余预计 · 至尊 '+daily226.mega.toFixed(2)+' 个 · 通过 '+Math.round(daily226.layers)+' 层 · 传说折算 '+daily226.legend.toFixed(2)+(daily226.miss?' · 注意换日前约有 '+daily226.miss+' 趟来不及派出':'')+'</div>':'';
          const fullText=full&&local252()?'<div style="margin-top:6px;color:var(--muted,#b9d9ed)">固定路线优化 '+full.count+' 场 · 目标条件估计 '+PCP.ugAmount(goal,full.value)+'（按当前昼夜；未揭晓洞穴按概率）</div>':'';
          const totals=fixedRows.length?'<div style="margin-top:6px;color:var(--muted,#b9d9ed)">当前顺序条件试算（'+fixedRows.length+' 队） · 至尊 '+sum.sup+' · 传说 '+sum.legend+' · 神奇糖果 '+sum.candy+'</div>':'';
          bodyHtml=`${dailyText}${fullText}${totals}<div style="display:grid;gap:5px;margin-top:7px;max-height:36vh;overflow:auto">${rowHtmls.join('')}</div><div style="margin-top:5px;font-size:11px;opacity:.75">区间取模拟中间 80%；固定序列按当前昼夜和出发顺序试算，后续洞穴揭晓或昼夜变化需重算；战斗模型仍可能有误差，奖励池或图鉴变化也会影响结果。派出后按游戏记录显示。</div>`;
        }
      }else if(bayTask&&!bayTask.error){
        headerMeta=`今日剩余 ${roster.runs} 场 · ${PCP.ugGoals[goal]} · 正在计算最优路线（${bayTask.status}）`;
        sig=`busy|${roster.runs}|${bayTask.status}`;
        bodyHtml=`<progress style="display:block;width:100%;margin-top:6px" max="100" value="${bayTask.percent}"></progress>`;
      }else if(bayTask?.error){
        headerMeta=`今日剩余 ${roster.runs} 场 · 地下推荐暂时不可用（已自动重试）`;
        sig=`err|${roster.runs}`;
      }else{
        headerMeta=`今日剩余 ${roster.runs} 场 · 等待同步地下规划…`;
        sig=`wait|${roster.runs}`;
      }
      sig=goal+'|'+sig;
      if(ugRouteSig!==sig||!list.firstElementChild){
        ugRouteSig=sig;
        const toggleBtn=!ticket8&&roster.runs>0?`<button type="button" data-pcp-ug-toggle="1" aria-expanded="${ugExpanded}" style="flex:1 0 100%;min-height:44px;touch-action:manipulation;border:1px solid #6ab0ff66;background:#223861;color:#eef4ff;border-radius:7px;padding:2px 8px;font:600 11px/1.4 sans-serif;cursor:pointer">${bayTask?.error?'重新计算':ugExpanded?'收起路线':result?'展开路线':'展开计算路线'}</button>`:'';
        list.innerHTML=`<div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:6px"><div style="min-width:0"><b style="color:#ffd97d">⛏ 地下通道规划</b> <span style="margin-left:4px;display:inline-block;min-height:1.5em;max-width:100%;overflow-wrap:anywhere">${escUg(headerMeta)}</span></div>${toggleBtn}</div>${bodyHtml}`;
      }
      let advice226=grid.parentElement.querySelector('[data-pcp-hold226]');
      if(hold226){
        if(!advice226){advice226=document.createElement('div');advice226.dataset.pcpHold226='1';advice226.style.cssText='margin:5px 0;padding:7px;background:#342c1c;color:#ffe193;border-radius:8px;font:600 13px/1.5 system-ui';grid.before(advice226)}
        const eta=Math.max(0,daily226.wait-(Date.now()-daily226.plannedAt)/1000);
        const msg=hold226+(eta>0?' · 约 '+fmtUgDur(eta):'')+' · '+PCP.ugGoals[goal]+' '+PCP.ugAmount(goal,daily226.before)+' → '+PCP.ugAmount(goal,daily226.after);
        if(advice226.textContent!==msg)advice226.textContent=msg
      }else advice226?.remove();
      mount8(grid,snap,roster,result);
    }else list?.remove();
    const pending=[];
    const trainingBays=[];
    for(const bay of document.querySelectorAll('.ug-bay')){let label=bay.querySelector(':scope > [data-pcp-ug-plan]');const text=bay.querySelector('.ug-theme')?.textContent||'';
      let clock=bay.querySelector(':scope > [data-pcp-ug-clock]');const slot=((snap&&snap.under&&snap.under.slots)||[]).find(s=>+s.bay===+bay.dataset.bay);
      if(!bay.classList.contains('idle')&&slot&&slot.rc==null&&+slot.end>0){if(!clock){clock=document.createElement('span');clock.dataset.pcpUgClock='1';clock.style.cssText='display:inline-flex;align-items:center;margin:4px 0 0;padding:3px 8px;border-radius:6px;background:#17203be6;border:1px solid #6ab0ff55;color:#dff7ec;font:700 12px/1.3 sans-serif;pointer-events:none;max-width:100%;box-sizing:border-box;overflow-wrap:anywhere';bay.appendChild(clock)}clock.dataset.end=String(slot.end);
        const paired=PCP.ugPair(forecasts[slot.bay],slot,snap);
        clock.dataset.reach=slot.trip?(slot.trip.complete?'通关 1000 层':'存档终点 · 通过 '+slot.trip.last+' 层')+
          (paired?(paired.fixed!=null?' · 出发预测 '+paired.fixed+' 层 · 偏差 '+paired.fixedDelta:'')+(paired.range?' · 统计 '+paired.range.join('–'):''):''):'';
      }else if(clock)clock.remove();
      const ix=plan.findIndex(p=>p.bay===+bay.dataset.bay&&names[p.b]&&text.includes(names[p.b]));const p=plan[ix];
      const ok=bay.classList.contains('idle')&&p&&roster.canPick(p.b,+bay.dataset.bay)&&roster.valid(p.team,+bay.dataset.bay);
      if(!ok){
        // An explicitly selected team can depart without opening the day plan.
        if(!busy8&&ready&&!daily226?.skipped.includes(+bay.dataset.bay)&&bay.classList.contains('idle')&&local252()){
          const id=+bay.dataset.bay,theme=Object.keys(names).find(k=>names[k]&&text.includes(names[k]));
          const from=+(bay.querySelector('select[data-ug-from]')?.value||1);
          const req=theme&&PCP.ugSelection(snap,roster,id,theme,from,null);
          if(req){
            req.job.fixed252=true;req.job.auditTrace=true;req.key+='|local252:'+snap.under?.seq;
            const result222=previews.get(req.key);
            if(!result222)pending.push(req);
            else if(result222.range){
              const key=PCP.ugTeamKey(req.job.uids.map(u=>box.get(String(u))));
              rememberTrip(snap,id,theme,from,key,result222,box);
              if(!label){label=document.createElement('div');label.dataset.pcpUgPlan='1';bay.appendChild(label)}
              const line=(result222.fixed252?'下一趟实选预计到 '+result222.fixed252.reach+' 层 · ':'')+prediction(result222);
              if(label.textContent!==line)label.textContent=line;
              continue
            }
          }
        }
        if(bayTask&&bay.classList.contains('idle')){
          if(!label){label=document.createElement('div');label.dataset.pcpUgPlan='1';bay.appendChild(label)}
          if(bayTask.error)label.textContent='地下推荐暂时不可用，已自动重试两次';
          else if(!label.querySelector('progress'))label.innerHTML=`正在计算 · <span>${bayTask.status}</span><progress style="display:block;width:100%" max="100" value="${bayTask.percent}"></progress>`;
        }else label?.remove();
        continue;
      }
      if(!label){label=document.createElement('div');label.dataset.pcpUgPlan='1';label.style.cssText='padding:3px 5px;margin:2px 0;border-radius:6px;background:#263250;border:1px solid #6ab0ff44;color:#fff;font:600 12.5px/1.45 sans-serif;box-sizing:border-box;width:100%;max-width:100%;flex:1 0 100%;overflow-wrap:anywhere;pointer-events:none';bay.appendChild(label)}
      if(ugExpanded&&!ticket8)trainingBays.push(p);
      const startF=p.start||1,selected=+(bay.querySelector('select[data-ug-from]')?.value||1);
      const pinned224=local252()&&p.fixed252&&p.fixed252.seq===snap.under?.seq+ix&&selected===startF&&same8(snap.eventTeams?.['under:'+p.bay],p.team);
      const preview=!busy8&&!pinned224&&(ugExpanded||ticket8||local252())&&PCP.ugSelection(snap,roster,+bay.dataset.bay,p.b,selected,local252()?null:p);
      if(preview&&local252()){preview.job.fixed252=true;preview.job.auditTrace=true;preview.key+='|local252:'+snap.under?.seq}
      const actual=preview&&previews.get(preview.key);
      if(preview&&!actual)pending.push(preview);
      const fp=ugExpanded&&!ticket8&&!p.fixed252?fixedJob252(snap,roster,p,ix,goal):null,fx=fp&&previews.get(fp.key)?.fixed252;
      if(fp&&!previews.has(fp.key)&&(!p.fixed252||p.fixed252.seq!==snap.under.seq+ix||p.alternative))pending.push(fp);
      const bayId=+bay.dataset.bay,ids=snap.eventTeams?.['under:'+bayId];
      const team=ids?.length===3?PCP.ugTeamKey(ids.map(u=>box.get(String(u)))):null;
      const same=team&&startF===selected&&ids.every((u,i)=>String(u)===String(p.team[i]));
      if(!busy8)rememberTrip(snap,bayId,p.b,selected,team,actual||(same?p:null),box);
      const durPart=p.seconds?' · 约'+fmtUgDur(p.seconds):'';
      const real=preview?(actual?.growth?'计入途中升级 · ':'')+'实选 '+selected+' 层起 → '+(actual?prediction(actual)+' · 约'+fmtUgDur(actual.seconds):previewTask?.failed?'暂无预测':'计算中')+'\n':'';
      const hour=p.alternative?'\n按小时收益 · '+p.alternative.start+' 层起 · 约'+fmtUgDur(p.alternative.seconds):'';
      const fixedNote=(local252()&&actual?.fixed252?'若下一趟派出：'+fixedText252(actual)+'\n':local252()&&fx?fixedText252({fixed252:fx})+'\n':local252()&&p.fixed252&&p.fixed252.seq===snap.under?.seq+ix?fixedText252(p)+'\n':'');
      const hourly224=p.seconds>0?' · 每小时约 '+PCP.ugAmount(goal,3600*p.value/p.seconds):'';
      const advice=pinned224?'第 '+(ix+1)+' 顺位 · 预计到 '+p.fixed252.reach+' 层 · '+fmtUgDur(p.seconds)+hourly224+'\n'+fixedText252(p):!ugExpanded?startF+' → '+prediction(p)+durPart+' · '+PCP.ugGoals[ticket8?.goal||result.res.goal]+' '+PCP.ugAmount(ticket8?.goal||result.res.goal,p.value)+(actual?.fixed252?' · 下一趟实选预计到 '+actual.fixed252.reach+' 层':fixedNote?' · 固定试算':''):real+fixedNote+'建议 '+startF+' 层起 → '+prediction(p)+durPart+hour+' · '+PCP.ugGoals[ticket8?.goal||result.res.goal]+' '+PCP.ugAmount(ticket8?.goal||result.res.goal,p.value)+'\n第 '+(p.number||ix+1)+' 场 · '+p.team.map(u=>{const m=box.get(String(u));return (m.s?'✨':'')+((species[m.i]||{}).n||String(m.i))}).join('、');
      if(label.textContent!==advice){label.style.whiteSpace='pre-line';label.textContent=advice}
    }
    if(trainingBays.length&&grid&&ugInvest150){
      const owner=PCP.ugOwner(snap);
      const p=trainingBays.find(x=>focus161?.owner===owner&&x.bay===focus161.bay)||trainingBays[0];
      const others=new Set(plan.filter(x=>x!==p).flatMap(x=>x.team.map(String)));
      const mons=snap.mons.filter(x=>!others.has(String(x.u))&&!roster.reason(x.u,p.bay));
      ugInvest150.mount(grid.parentElement,'under',{...snap,mons},{b:p.b,bay:p.bay,start:p.start||1,team:p.team,
        choices:trainingBays.map(x=>x.bay),goal:PCP.ugGoal(snap)},null,bay=>{
          focus161={owner,bay};paint().catch(()=>{});
        });
    }else ugInvest150?.stop();
    if(ugExpanded&&!ticket8||pending.length)previewBays(snap,pending);else stopPreview();tick()}
  function tick(){for(const el of document.querySelectorAll('[data-pcp-ug-clock]')){const s=Math.max(0,Math.ceil((+el.dataset.end-Date.now())/1000));const text=(el.dataset.reach?el.dataset.reach+' · ':'')+(s?'剩余 '+Math.floor(s/3600)+'小时'+Math.floor(s%3600/60)+'分'+s%60+'秒':'已返回');if(el.textContent!==text)el.textContent=text}}
  let clockTimer=0,observedRoot=null,deadline35=Infinity,day20=null;
  function check35(now){
    if(now<deadline35)return;
    deadline35=Infinity;
    for(const slot of saveSnapshot?.under?.slots||[])if(slot.rc==null&&+slot.end>now)deadline35=Math.min(deadline35,+slot.end);
    lastUgSource=null;
    offerSave('underground',false);
    paint().catch(()=>{});
  }
  const bayObserver=new NativeObserver(records=>{
    if(records.some(r=>r.type==='attributes'&&r.target.matches('.ug-bay'))){
      offerSave('underground',false);refreshBays();return;
    }
    if(records.some(record=>[...record.addedNodes].some(node=>node.nodeType===1&&!node.matches('[data-pcp-ug-clock],[data-pcp-ug-plan],[data-pcp-ug-route]')&&!node.closest?.('[data-pcp-ug-route],[data-pcp=training140]'))))refreshBays();
  });
  function refreshBays(){
    if(dead()||paused||document.hidden||!ugActive()){
      ugInvest150?.stop();if(!ugActive())ugExpanded=false;
      invalidate8();ugShared8=null;cancelBays();stopPreview();clearInterval(clockTimer);clockTimer=0;bayObserver.disconnect();observedRoot=null;return;
    }
    if(!observedRoot)offerSave('underground',false);
    const now35=Date.now();
    day20=PCP.ugDate();
    deadline35=Infinity;
    for(const slot of saveSnapshot?.under?.slots||[]){
      if(slot.rc==null&&+slot.end>now35)deadline35=Math.min(deadline35,+slot.end);
    }
    loadBays();
    const root=document.getElementById('ug-root');
    if(root&&root!==observedRoot){
      bayObserver.disconnect();observedRoot=root;
      bayObserver.observe(root,{childList:true,subtree:true,attributes:true,attributeFilter:['class']});
    }
    paint().catch(()=>{});
    if(!clockTimer&&root)clockTimer=hudInterval(()=>{
      if(!ugActive()||!observedRoot?.isConnected){clearInterval(clockTimer);clockTimer=0;return}
      if(document.hidden||paused)return;
      const today=PCP.ugDate();if(day20!==today){day20=today;deadline35=0}
      check35(Date.now());if(observedRoot.querySelector('[data-pcp-ug-clock]'))tick();
    },1000);
  }
  const changeGoal=value=>{
    const goal=PCP.ugGoal({ugGoal:value});
    if(ugPreference===goal)return;
    invalidate8();ugPreference=goal;
    if(saveSnapshot)saveSnapshot={...saveSnapshot,ugGoal:goal};
    localDayPlan=null;stopPreview();cancelBays();ugRouteSig='';paint();
  };
  let releaseRevision106=0;
  const syncRelease106=v=>{
    if(release106===(v||''))return;
    release106=v||'';invalidate8();localDayPlan=null;stopPreview();cancelBays();ugRouteSig='';
    if(saveSnapshot)saveSnapshot=undergroundSnap106(saveSnapshot);
    if(ugActive())paint().catch(()=>{});
  };
  get('pcpRaidRelease106').then(o=>{if(!releaseRevision106)syncRelease106(o.pcpRaidRelease106)});
  window.__pcpOnCh((c,a)=>{if(a==='local'&&c.pcpRaidRelease106){releaseRevision106++;syncRelease106(c.pcpRaidRelease106.newValue)}});
  const chooseGoal201=PCP.ugSelection201(B,changeGoal,window.__pcpOnCh);
  // Native redraws and extension updates can leave intact markup without its listeners.
  function readGoal203(select){
    if(!select?.isConnected||select.disabled||!select.selectedOptions[0]||
       select.selectedOptions[0].disabled||!Object.hasOwn(PCP.ugGoals,select.value))return false;
    if(select.value===ugPreference)return false;
    if(select.value==='mega'&&PCP.stoneCheck(null,'',saveSnapshot||MEM.pcpSnap).block)return false;
    chooseGoal201(select.value);
    return true;
  }
  function goalEvent203(e){
    const select=e.target;
    if(select?.tagName!=='SELECT'||!select.closest('#screen-underground.active [data-pcp-maximize]')||paused||pureAFK)return;
    e.stopPropagation();readGoal203(select);
  }
  onWin('input',goalEvent203,true);
  onWin('change',goalEvent203,true);
  onWin('click',e=>{
    if(e.target?.tagName!=='BUTTON')return;
    const btn=e.target.closest?.('[data-pcp-ug-toggle]');
    if(!btn||!btn.isConnected||paused||pureAFK||document.hidden||ticket8||busy8)return;
    const list=btn.closest('#screen-underground.active [data-pcp-ug-route]');
    if(!list)return;
    e.stopPropagation();
    const retry=!!bayTask?.error;
    if(retry)cancelBays();
    ugExpanded=retry||btn.getAttribute('aria-expanded')!=='true';
    ugRouteSig='';
    if(!ugExpanded)stopPreview(); // paint handles cancellation and the last two runs.
    // Some mobile pickers change value before notifying the extension.
    if(ugExpanded&&readGoal203(list.parentElement.querySelector('[data-pcp-maximize] select')))return;
    paint().catch(()=>{if(list.isConnected)btn.textContent='计算未完成，点击重试'});
  },true);

  onWin('pcp-reserve216',()=>{
    if(!ugActive())return;
    invalidate8();localDayPlan=null;stopPreview();cancelBays();ugRouteSig='';
    refreshBays();
  });
  watchScreen('screen-underground',refreshBays,'#ug-root');
  window.addEventListener('pcp-save-ready',()=>{checkTrips(saveSnapshot);if(ugActive())refreshBays()});
})();

(function mountCasino(){
  let manual166=null,notice166='',pending169=null;
  function clear169(){
    if(!pending169)return;
    clearTimeout(pending169.timer);clearTimeout(pending169.recover);
    window.removeEventListener('pcp-save-ready',pending169.ready);
    pending169=null;
  }
  function prepare169(screen,choice,snap,retry=false){
    const fail=t=>{clear169();notice166=t;lastSig='';render()};
    if(preview105||!snap||!choice||!Number.isSafeInteger(snap.money))return fail('请返回真实余额，等待读取游戏资金');
    const why=reason169();
    if(why){
      if(why!=='同步中'||retry)return fail(why==='同步中'?'存档仍在变化，未下注，请重试':why);
      const pct=budgetPct,owner=PCP.ugOwner(snap),cash=snap.money,seq=JSON.stringify(snap.casino?.sq);
      const ready=()=>{
        if(pending169?.ready!==ready)return;
        if(!wildReady169()){
          if(!paused&&!dead()&&!document.hidden&&!pureAFK&&!conflict103())offerSave('手动摇老虎机',false);
          return;
        }
        clear169();
        const fresh=saveSnapshot;
        if(!screen.isConnected||!screen.classList.contains('active')||screen.dataset.tab!=='slots'||document.hidden||!document.hasFocus()||panelActive||paused||dead())return fail('已取消');
        if(JSON.stringify(snap.seed)!==JSON.stringify(fresh.seed)||snap.linkSide!==fresh.linkSide||pct!==budgetPct||owner!==PCP.ugOwner(fresh)||cash!==fresh.money||seq!==JSON.stringify(fresh.casino?.sq))return fail('账号、余额或进度有变化，请重新核对');
        prepare169(screen,choice,fresh,true);
      };
      function wildReady169(){return reason169()!=='同步中'&&!!saveSnapshot}
      pending169={ready,timer:setTimeout(()=>fail(rawSave()?'存档同步超时，未下注':'本页未读取到存档，未下注'),3500)};
      pending169.recover=setTimeout(()=>{
        if(pending169?.ready!==ready)return;
        if(reason169()!=='同步中')return ready();
        if(paused||dead()||document.hidden||!document.hasFocus()||panelActive||pureAFK||conflict103())return fail('已取消');
        const raw=rawSave();
        if(!raw)return;
        offerSave('手动摇老虎机',false,raw);
        if(saveBusy&&!saveFallback)useSaveFallback();
      },1100);
      window.addEventListener('pcp-save-ready',ready);
      notice166='正在核对余额 · 再点取消';lastSig='';render();
      offerSave('手动摇老虎机',false);return;
    }
    if(!PCP.ugOwner(snap)||snap!==saveSnapshot&&(JSON.stringify(snap.seed)!==JSON.stringify(saveSnapshot?.seed)||snap.linkSide!==saveSnapshot?.linkSide||
       JSON.stringify(snap.casino?.sq)!==JSON.stringify(saveSnapshot?.casino?.sq)||
       snap.money!==saveSnapshot?.money||PCP.ugOwner(snap)!==PCP.ugOwner(saveSnapshot)))return fail('账号或余额已改变，请重新核对');
    const plan=batch166(saveSnapshot,Math.floor(snap.money*budgetPct/100));
    if(!plan||plan.cost!==choice.cost||plan.out!==choice.out||plan.policy!==choice.policy||plan.policy&&JSON.stringify(plan.picks)!==JSON.stringify(choice.picks))return fail('组合已变化，请重新核对');
    plan.autoBalls=enabled222();
    plan.mode217=mode217();plan.quick=quick225();plan.sugar=0;
    plan.speed=plan.out/(plan.picks.reduce((n,x)=>n+x.steps,0)*2400+9600*batches222(plan.out));
    plan.loop=plan.autoBalls&&loop224();plan.round=1;plan.lastBalls=plan.lastProceeds=plan.sold=plan.proceeds=plan.totalTurns=plan.totalWon=0;
    if(plan.loop){
      if(!saveObject?.bag166)return fail('背包未同步');
      plan.stock={...saveObject.bag166};plan.gains={};
    }
    plan.started229=Date.now();plan.batches229=0;plan.forecast229=forecast229(saveSnapshot,plan,saveSnapshot.money-plan.reserve,plan.quick,plan.autoBalls,plan.loop);
    plan.balance=saveSnapshot.casino?.coins||0;plan.played=0;manual166=plan;notice166='';plan.at=Date.now();plan.timer=hudInterval(run166,800);draw166(screen);run166();
  }
  const modes217={quick:'效率优先',value:'收益最大',full:'极限榨干'};
  const key217=s=>'pcp-casino-budget100-'+PCP.ugOwner(s)+'-mode217';
  function mode217(s=saveSnapshot){
    try{const m=localStorage.getItem(key217(s));if(Object.hasOwn(modes217,m))return m}catch(_){}
    return 'quick';
  }
  // Observe only uninterrupted adventure income on the current route.
  let sample217=null;
  function route217(s){return JSON.stringify([PCP.ugOwner(s),s.story?.chapter,s.team?.[0],new Date().toDateString()])}
  function observe217(s,now,active){
    if(!s?.seed||!Number.isSafeInteger(s.money)||!active){if(sample217)sample217.closed=true;return}
    const key=route217(s),b=s.casino?.meter160?.battles;
    const a=sample217;
    if(!a||a.key!==key||a.closed||now-a.last>120000||s.money<a.money){
      sample217={key,at:now,last:now,money:s.money,b,rate:a?.key===key?a.rate:0,stamp:a?.key===key?a.stamp:0};return;
    }
    a.last=now;
    if(now-a.at<60000)return;
    if(b>a.b){const r=3600000*(s.money-a.money)/(now-a.at);a.rate=Math.round(a.rate ? .7*a.rate+.3*r : r);a.stamp=now}
    a.at=now;a.money=s.money;a.b=b;
  }
  function hourly217(s){
    const a=sample217;return a&&a.key===route217(s)&&Date.now()-a.stamp<1800000?a.rate:0;
  }
  function rate217(s){
    const l=s.casino?.ledger;
    if(!l?.paid||!l.balls)return 250;
    let value=l.cash;
    for(const [k,n] of Object.entries(l.drops||{})){
      if(n>0&&sellable224(k,s))value+=n*(k==='exp-candy-s'?300:k==='exp-candy-m'?1800:PCP.farmSale160(k));
    }
    return Math.max(0,value/l.balls);
  }
  function depth217(budget){return Math.max(40,Math.min(400,Math.ceil(budget/2500)))}
  const recent217=new Map();
  function select217(s,budget,mode,balls,loop,rate=rate217(s),hour=hourly217(s)){
    if(!Number.isSafeInteger(budget)||budget<2500||budget>s.money)return null;
    const c=s.casino||{},policy=PCP.slotPolicy213(s);
    const key=JSON.stringify([s.seed,s.linkSide,PCP.ugOwner(s),c.sq,c.coins,s.money,budget,mode,balls,loop,rate,hour,policy]);
    const copy=x=>x&&({...x,sq:{...x.sq},picks:x.picks.map(p=>({...p}))});
    if(recent217.has(key))return copy(recent217.get(key));
    const plan=PCP.slotBudget212(s,budget);
    if(!plan||policy!=='optimal'||mode==='full'){
      if(recent217.size>=48)recent217.delete(recent217.keys().next().value);
      recent217.set(key,plan);return copy(plan);
    }
    const parts=plan.picks,coins=c.coins||0;
    const options=[];
    for(let i=1;i<1<<parts.length;i++){
      const picks=parts.filter((_,j)=>i&(1<<j));
      const sum=k=>picks.reduce((n,x)=>n+x[k],0);
      const out=sum('coinsOut'),cost=sum('cost'),turns=sum('steps');
      const ms=turns*2400+(balls?9600*batches222(coins+out):0);
      const score=mode==='quick'?out/(ms+8000):out;
      options.push({picks,out,cost,ms,score});
    }
    const base=options.at(-1);
    // Include a cheaper prefix portfolio even when the full plan has one lane.
    if(loop&&budget>=25000){
      const half=PCP.slotBudget212(s,Math.floor(budget/2));
      if(half&&half.cost!==base.cost){
        const ms=2400*half.picks.reduce((n,x)=>n+x.steps,0)+9600*batches222(coins+half.out);
        options.push({...half,ms,score:mode==='quick'?half.out/(ms+8000):half.out});
      }
    }
    options.sort((a,b)=>b.score-a.score||b.out-a.out);
    let win=base,best=-Infinity;
    for(const p of new Set([base,...options.slice(0,2),options.find(x=>x.cost<=budget/2&&x.out>=base.out*.35)])){
      if(!p||mode==='quick'&&p.out<.35*base.out)continue;
      let out=p.out,ms=p.ms;
      if(balls&&loop){
        const n=Math.floor((coins+out)/5),left=budget-p.cost+Math.floor(n*rate);
        const sq={...c.sq};
        for(const x of p.picks){const k=x.mult+'x3';sq[k]=(sq[k]||0)+x.steps}
        const rem=(coins+out)%5;
        const next=left>=2500&&PCP.slotBudget212({...s,money:left,casino:{...c,sq,coins:rem}},left);
        if(next){
          const dt=5600+2400*next.picks.reduce((t,x)=>t+x.steps,0)+9600*batches222(rem+next.out);
          if(mode==='value'||next.out/dt>Math.max(out/(ms+8000)*.5,hour/3600000*2.310625/2500)){out+=next.out;ms+=dt}
        }
      }
      const score=mode==='quick'?out/(8000+ms):out;
      if(score>best){win=p;best=score}
    }
    const chosen={...plan,picks:win.picks,out:win.out,cost:win.cost};
    if(recent217.size>=48)recent217.delete(recent217.keys().next().value);
    recent217.set(key,chosen);return copy(chosen);
  }
  function wait217(s,budget,p,pct){
    const hour=hourly217(s)*pct/100;
    if(!hour||PCP.slotPolicy213(s)!=='optimal')return null;
    const sq={...s.casino?.sq};
    for(const x of p?.picks||[]){const k=x.mult+'x3';sq[k]=(sq[k]||0)+x.steps}
    const after={...s.casino,sq,coins:(s.casino?.coins||0)+(p?.out||0)};
    for(const min of [5,15,30]){
      const amount=budget+Math.floor(hour*min/60);
      const later=select217({...s,money:amount},amount,'quick',false,false);
      if(!later)continue;
      const now=p?.out||0;
      const left=amount-(p?.cost||0);
      const extra=p&&select217({...s,money:left,casino:after},left,'quick',false,false);
      if(later.out>(now+(extra?.out||0))*1.05&&later.cost>budget)
        return {min,out:later.out};
    }
    return null;
  }
  function report217(s,mode,balls,loop){
    const cash=preview105||Math.floor(s.money*budgetPct/100);
    const view=preview105?{...s,money:cash}:s;
    const plan=select217(view,cash,mode,balls,loop);
    if(!plan)return {text:'暂无可赢币组合'};
    const f=forecast229(view,plan,cash,mode==='quick',balls,loop,undefined,undefined,mode);
    const ms=f.spins*2400+f.batches*9600+f.overhead;
    const mean=f.count*f.frequency,d=1.282*Math.sqrt(mean+(.30*mean)**2);
    const text=duration229(ms)+' · '+(balls?Math.max(0,Math.round(mean-d))+'～'+Math.min(f.count,Math.max(Math.ceil(mean),Math.round(mean+d)))+' 糖':f.tokens+' 枚');
    return {text,plan,f};
  }
  function summary217(strip,s,a,balls,loop,mode){
    const el=strip.querySelector('[data-summary217]');
    const compare=strip.querySelector('[data-compare217]');
    compare.hidden=!!a;
    if(a){
      const f=a.forecast229;
      el.textContent='第 '+a.round+' 轮 · 已投 '+a.played+' 球 · 回款 '+a.proceeds+' ₽'+(f?' · 本轮起预计共 '+f.spins+' 把':'');return;
    }
    const r=report217(s,mode,balls,loop),f=r.f,l=s.casino?.ledger;
    const wait=!preview105&&mode==='quick'&&wait217(s,Math.floor(s.money*budgetPct/100),r.plan,budgetPct);
    const hour=hourly217(s);
    let msg=f?'预计共 '+f.tokens+' 枚 · 余可用 '+fmtN(f.cash)+' ₽'+(balls?' · '+f.count+' 球':''):'';
    if(f&&balls&&l?.balls>=200){
      const qty=k=>Math.round(f.count*(l.drops?.[k]||0)/l.balls);
      msg+='\n按本次记录估算 L '+qty('exp-candy-big')+' · XL '+qty('exp-candy-xl')+' · 星桃 '+qty('starf-berry')+' · 靛莓 '+qty('belue-berry');
    }
    if(!preview105)msg+='\n'+(hour?'本图实测约 '+fmtN(hour)+' ₽/时':'本图挂机收益采样中')+(wait?' · 建议攒 '+wait.min+' 分钟，首轮约 '+wait.out+' 枚':'');
    el.textContent=msg;
    compare.ontoggle=()=>{
      if(!compare.open||compare.hidden)return;
      compare.querySelector('div').textContent=Object.entries(modes217).map(([m,label])=>
        (mode===m?'✓ ':'')+label+' · '+report217(s,m,balls,loop).text).join('\n')+'\n按最多 12 轮估算，实际以结算为准。效率优先可提前停手，收益最大比较两轮，极限榨干逐轮用足可赢预算。';
    };
    if(compare.open)compare.ontoggle();
  }

  advisor217={select:select217,mode:mode217,wait:wait217,hour:hourly217,
    speed:(p,coins)=>p.out/(2400*p.picks.reduce((n,x)=>n+x.steps,0)+9600*batches222(coins+p.out))};
  onWin('pcp-save-ready',()=>observe217(saveSnapshot,Date.now(),!manual166&&!document.hidden&&!!document.querySelector('#screen-adventure.active')));
  function quick225(){return mode217()==='quick'}
  function sugar225(s){
    const l=s?.casino?.ledger;
    return l?.balls?'本次弹珠记录 · '+l.balls+' 球，升级糖 '+l.rare+' 颗':'升级糖按弹珠结算统计，推币机另计';
  }
  function batch166(s,budget,quick=quick225(),balls=enabled222()){
    return select217(s,budget,mode217(s),balls,balls&&loop224());
  }
  function end166(msg){
    if(!manual166)return;
    clearInterval(manual166.timer);
    notice166=msg+' · 用时 '+duration229(Date.now()-manual166.started229)+' · 已确认 '+(manual166.totalTurns+manual166.turns)+' 把 / '+(manual166.totalWon+manual166.won)+' 枚';
    document.querySelector('[data-shop224]')?.remove();
    if(manual166.loop)notice166+=' · 已卖 '+manual166.sold+' 件 / 回款 '+manual166.proceeds+' ₽';
    if(manual166.autoBalls)notice166+=' · 已核实升级糖 '+manual166.sugar+' 颗';
    const wasBalls=manual166.pachi;
    if(wasBalls)notice166+=' · 已确认投出 '+manual166.played+' 颗';
    const back=/^(本批完成|省时收尾)/.test(msg)&&saveSnapshot&&manual166.owner===PCP.ugOwner(saveSnapshot)&&manualSafe166()&&document.hasFocus()&&!document.hidden&&!panelActive&&!document.querySelector('#modal-root.open,#evt-pick.open')&&document.querySelector('#screen-casino.active,#screen-shop.active');
    manual166=null;lastSig='';render();
    if(back){const btn=document.querySelector('#tabs [data-screen="adventure"]:not(.locked),#side [data-screen="adventure"]:not(.locked)');if(btn&&!btn.disabled&&btn.getAttribute('aria-disabled')!=='true')btn.click()}
    if(wasBalls){
      const host=document.querySelector('#screen-casino.active[data-tab="pachi"] .cs-tabs,#screen-shop.active [data-sh-mode="sell"]');
      if(host){host.parentNode.querySelector('[data-report222]')?.remove();const result=document.createElement('div');result.dataset.report222='';result.textContent=notice166;host.after(result)}
    }
  }
  onWin('pcp-interrupt200',()=>{
    if(pending169){clear169();notice166='已取消，未下注';lastSig=''}
    if(manual166)end166('已中断，请核对游戏结算');
  });
  function enabled222(){
    try{return localStorage.getItem(budgetKey100+'-balls')!=='0'}catch(_){return true}
  }
  function loop224(){
    try{return localStorage.getItem(budgetKey100+'-loop')!=='0'}catch(_){return true}
  }
  function credit224(a){
    a.estimate=null;
    const bag=saveObject.bag166,log=saveObject.prizes224;
    if(!bag||!log)return;
    for(const [k,n] of Object.entries(log)){
      const before=a.log[k]??0,old=a.bag[k]??0,count=bag[k]??0;
      if(![n,before,old,count].every(v=>Number.isSafeInteger(v)&&v>=0))continue;
      const qty=Math.min(n-before,count-old);
      if(qty>0&&(goods224.has(k)||Object.hasOwn(evo224,k)))a.gains[k]=(a.gains[k]||0)+qty;
    }
  }
  function qty224(a,k,s){
    const count=saveObject.bag166?.[k]??0,keep=a.stock[k]??0;
    if(![count,keep,a.gains[k]].every(v=>Number.isSafeInteger(v)&&v>=0)||!sellable224(k,s))return 0;
    return Math.max(0,Math.min(count-keep,a.gains[k]));
  }
  function move224(a,dest){
    const b=document.querySelector('#side [data-screen="'+dest+'"]:not(.locked),#tabs [data-screen="'+dest+'"]:not(.locked)');
    if(!b||b.disabled||b.getAttribute('aria-disabled')==='true'||!manualSafe166())return end166('无法安全切换到'+(dest==='shop'?'商店':'游戏城'));
    if(dest==='shop')a.shop229=Date.now();
    a.phase=dest;a.at=Date.now();b.click();
  }
  function finish224(a,s){
    if(!a.loop)return end166('本批完成');
    if(Object.keys(a.gains).some(k=>qty224(a,k,s)))return move224(a,'shop');
    return again224(a,s);
  }
  function again224(a,s){
    const cash=s.money-a.reserve;
    if(!Number.isSafeInteger(cash)||cash<2500)return end166('本批完成 · 可用余额不足');
    if(a.played>a.lastBalls)a.lastRate=(a.proceeds-a.lastProceeds)/(a.played-a.lastBalls)+(s.casino?.ledger?.balls?s.casino.ledger.cash/s.casino.ledger.balls:0);
    const next=select217(s,cash,a.mode217,a.autoBalls,a.loop,a.lastRate);
    if(next&&(a.policy!==next.policy||mode217(s)!==a.mode217))return end166('倍率策略已改变，已停止复投');
    if(next&&a.quick){
      const ms=next.picks.reduce((n,x)=>n+x.steps,0)*2400+9600*batches222(a.balance+next.out);
      if(next.out/ms<Math.max(a.speed*.5,hourly217(s)/3600000*2.310625/2500))return end166('省时收尾 · 可用余额 '+cash+' ₽');
    }
    if(!next)return end166('本批完成 · 当前预算没有可赢币组合');
    a.lastBalls=a.played;a.lastProceeds=a.proceeds;
    a.totalTurns+=a.turns;a.totalWon+=a.won;
    a.batches229=0;a.forecast229=forecast229(s,next,cash,a.quick,a.autoBalls,a.loop,a.lastRate,a.speed);
    Object.assign(a,next,{round:a.round+1,gains:{},estimate:null,pachi:false,wait:null,at:Date.now()});
    document.querySelector('[data-shop224]')?.remove();
    if(a.phase==='shop')return move224(a,'casino');
    a.phase='casino';
  }
  function shop224(a,s,now){
    const shop=document.querySelector('#screen-shop.active');
    if(!shop){if(now-a.at>3500)end166('未进入商店');return}
    let stop=shop.querySelector('[data-shop224]');
    if(!stop){
      stop=document.createElement('button');stop.className='btn red';stop.dataset.shop224='';
      stop.onclick=()=>end166('已停止复投');shop.prepend(stop);
    }
    stop.textContent='停止 · 第'+a.round+'轮 · 已得 '+a.sugar+' 颗升级糖 · 已卖 '+a.sold+' 件 · '+time222(a);
    const bag=saveObject.bag166,w=a.sale;
    if(!bag||!Number.isSafeInteger(s.money))return end166('库存未同步');
    if(w){
      const count=bag[w.k]??0;
      if(count===w.before)return;
      if(count!==w.before-w.qty||s.money<=w.cash)return end166('出售回执异常，未重复卖出');
      a.sold+=w.qty;a.proceeds+=s.money-w.cash;delete a.gains[w.k];a.estimate=null;a.sale=null;a.at=now;
    }
    const k=Object.keys(a.gains).find(k=>qty224(a,k,s));
    if(!k)return again224(a,s);
    const mode=shop.querySelector('[data-sh-mode="sell"]');
    if(!mode||mode.disabled)return end166('出售页不可用');
    if(!mode.classList.contains('on')){
      if(a.opened)return;
      a.opened=true;mode.click();return;
    }
    a.opened=false;
    const row=shop.querySelector('.sh-sell[data-id="'+k+'"]'),input=row?.querySelector('.sh-qty'),sell=row?.querySelector('button.sell');
    const qty=qty224(a,k,s);
    if(!input||!sell||+input.max!==bag[k]||qty<=0)return end166('出售数量无法核对');
    input.value=String(qty);input.dispatchEvent(new Event('input',{bubbles:true}));
    if(+input.value!==qty||+input.max!==bag[k]||!input.isConnected||!sell.isConnected||sell.disabled||!manualSafe166()||manual166!==a||s!==saveSnapshot||qty224(a,k,s)!==qty)return end166('库存或状态变化');
    a.at=now;a.sale={k,qty,before:bag[k],cash:s.money};sell.click();
  }
  function batches222(coins){
    let n=Math.floor(coins/5),count=0;
    for(const q of [100,50,10,5,1]){count+=Math.floor(n/q);n%=q}
    return count;
  }
  function pending224(a){
    if(!a?.gains)return 0;
    if(a.estimate!=null)return a.estimate;
    let sum=0;
    for(const [k,n] of Object.entries(a.gains)){
      if(!sellable224(k,saveSnapshot))continue;
      sum+=n*(k==='exp-candy-s'?300:k==='exp-candy-m'?1800:PCP.farmSale160(k));
    }
    return a.estimate=sum;
  }
  // Preview only. Advance a private copy of the slot counters, never the save.
  const preview229=new Map();
  function forecast229(s,p,budget,quick,balls,loop,rate,speed,mode=mode217(s)){
    const ledger=s.casino?.ledger;
    rate=rate??rate217(s);
    if(!Number.isFinite(rate)||rate<0)rate=250;
    const observed=ledger?.balls>=200&&Number.isSafeInteger(ledger.rare)&&ledger.rare>=0&&ledger.rare<=ledger.balls;
    const key=JSON.stringify([mode,hourly217(s),s.seed,s.linkSide,s.casino?.sq,s.casino?.coins,budget,quick,balls,loop,rate,speed,p.policy,p.picks,ledger?.balls,ledger?.rare]);
    if(preview229.has(key))return preview229.get(key);
    const sq={...s.casino?.sq};
    let coins=s.casino?.coins||0,cash=budget,tokens=0,spins=0,batches=0,count=0,overhead=0,rounds=0;
    const threshold=speed??p.out/(2400*p.picks.reduce((n,x)=>n+x.steps,0)+9600*batches222(p.out));
    while(p&&rounds<12){
      rounds++;
      for(const x of p.picks){
        const k=x.mult+'x3';
        sq[k]=(sq[k]||0)+x.steps;
        spins+=x.steps;
      }
      tokens+=p.out;cash-=p.cost;coins+=p.out;
      if(!balls)break;
      const n=Math.floor(coins/5);
      count+=n;batches+=batches222(coins);coins%=5;
      if(n)overhead+=1600;
      if(!loop)break;
      // Shop navigation and one receipt per distinct sellable item type.
      if(n&&rate>0)overhead+=4000+1600*Math.min(16,Math.ceil(16*(1-Math.exp(-n/140))));
      cash+=Math.floor(n*rate);
      if(cash<2500)break;
      if(rounds===12)break;
      const next=select217({...s,money:cash,casino:{...s.casino,coins,sq:{...sq}}},cash,mode,true,true,rate);
      if(!next)break;
      const ms=next.picks.reduce((v,x)=>v+x.steps*2400,0)+9600*batches222(coins+next.out);
      if(quick&&next.out/ms<Math.max(threshold*.5,hourly217(s)/3600000*2.310625/2500))break;
      p=next;
    }
    const value={cash,tokens,spins,batches,count,overhead,rounds,observed,
      // Smooth small sessions with the historical 200-ball equivalent.
      frequency:observed?(ledger.rare+200*906.27/59715.14)/(ledger.balls+200):906.27/59715.14};
    if(preview229.size>=12)preview229.delete(preview229.keys().next().value);preview229.set(key,value);
    return value;
  }
  function duration229(ms){
    const sec=Math.max(0,Math.ceil(ms/1000));
    return (sec>=60?Math.floor(sec/60)+'分':'')+sec%60+'秒';
  }
  function time222(a,choice,snap){
    if(!a&&!choice?.turns)return '';
    const balls=a?a.autoBalls:enabled222(),loop=a?a.loop:balls&&loop224();
    const f=a?a.forecast229:forecast229(snap,choice,preview105||Math.floor(snap.money*budgetPct/100),quick225(),balls,loop);
    if(!f)return '正在估算';
    const spins=Math.max(0,f.spins-(a?.turns||0)),batches=Math.max(0,f.batches-(a?.batches229||0));
    const spin=a?.spinMs||2400,ball=a?.ballMs||9600;
    let ms=spins*spin+batches*ball+f.overhead;
    if(a){
      if(a.pachi)ms-=1600;
      if(a.phase==='shop')ms-=Math.max(0,Date.now()-a.shop229);
      else if(a.wait||a.ballWait)ms-=Math.min(Date.now()-a.at,a.ballWait?ball:spin);
    }
    const n=Math.max(0,f.count-(a?a.played-a.lastBalls:0));
    const mean=n*f.frequency;
    const spread=1.282*Math.sqrt(mean+(.30*mean)**2);
    const lo=Math.max(0,Math.round(mean-spread)),hi=Math.min(n,Math.max(Math.ceil(mean),Math.round(mean+spread)));
    const candy=balls?' · '+(a?'预计再得升级糖 ':'预计升级糖 ')+lo+'～'+hi+' 颗（约 '+Math.round(mean)+' 颗 · '+(f.observed?'本次记录校准':'历史样本粗估')+'）'+(a?.sugar?' · 已得 '+a.sugar+' 颗':''):'';
    const detail=loop?'含弹珠、出售及复投 · '+(f.rounds>=12?'仅估前 12 轮':(a?'含当前轮约 ':'预计 ')+f.rounds+' 轮'):balls?'含弹珠':'';
    return (a?'预计剩余 ':'预计用时 ')+duration229(Math.max(1000,ms))+candy+(detail?' · '+detail:'');
  }
  function balls222(a,screen,coin,now){
    const root=screen.querySelector('.cs-pachi'),qty=root?.querySelector('.cs-pqty'),btn=root?.querySelector('.cs-launch');
    if(!qty||!btn||!btn.getClientRects().length||!root.querySelector('.cs-auto'))return;
    if(!saveObject||saveObject.flying166||root.querySelector('.cs-ballsv')?.textContent.trim()!=='0')return;
    if(a.ballWait){
      if(coin===a.balance||now-a.at<8000)return;
      if(coin!==a.balance-5*a.ballWait)return end166('弹珠扣币异常');
      const key='rare-candy',delta=Math.min((saveObject.prizes224?.[key]??0)-(a.log[key]??0),(saveObject.bag166?.[key]??0)-(a.bag[key]??0));
      if(Number.isSafeInteger(delta)&&delta>0)a.sugar+=delta;
      if(a.loop)credit224(a);
      a.batches229++;a.ballMs=now-a.at;a.balance=coin;a.played+=a.ballWait;a.ballWait=0;
      if(coin<5)return finish224(a,saveSnapshot);
      draw166(screen);
    }
    if(coin!==a.balance||!Number.isSafeInteger(coin)||coin<5)return end166('游戏币余额变化');
    if(btn.disabled||qty.disabled)return;
    const q=[100,50,10,5,1].find(n=>5*n<=coin);
    const num=x=>Number(x?.textContent.replace(/[^0-9]/g,''));
    for(let i=0;i<5&&num(qty)!==q;i++)qty.click();
    if(num(qty)!==q||num(btn.querySelector('.cs-betv'))!==5*q||!manualSafe166()||btn.disabled||!btn.isConnected||manual166!==a)return end166('弹珠单价或状态变化');
    if(a.autoBalls){a.bag={...saveObject.bag166};a.log={...saveObject.prizes224}}
    a.at=now;a.ballWait=q;btn.click();
  }
  function spin166(){
    const a=manual166;if(!a)return;
    const screen=document.querySelector('#screen-casino.active'),s=saveSnapshot,now=Date.now();
    if((!a.phase&&(!screen||screen.dataset.tab!==(a.pachi?'pachi':'slots')))||!s||!s.seed||s.lockOnly||PCP.ugOwner(s)!==a.owner||
      dead()||paused||pureAFK||panelActive||document.hidden||!document.hasFocus()||navigator.onLine===false||
      !tabOwner.tick()||conflict103()||window.__pcpFlow108?.blocked()||candyOwns166()||
      s.linkSide==='to'||s.rst?.battleShiny||(s.rst?.why&&s.rst.why!=='传说区域'&&!s.rst.raidBattle)||(document.querySelector('#modal-root.open,#evt-pick.open')||wildDomGuard207(saveSnapshot?.rst))||
      (AUTO.who&&AUTO.until>now)||screen?.querySelector('.cs-auto.on,.cs-auto[aria-pressed="true"]'))return end166('已让出操作');
    if(a.wait||a.ballWait){
      const tick=Math.floor((now-a.at)/1000);
      if(tick!==a.tick){
        a.tick=tick;
        const time=screen.querySelector('[data-time222]');
        if(time)time.textContent=time222(a);
        const sugar=screen.querySelector('[data-sugar225]');
        if(sugar&&a.autoBalls)sugar.textContent='已核实升级糖 '+a.sugar+' 颗 · 已用 '+duration229(now-a.started229);
      }
    }
    if(now-a.at>60000)return end166('等待超时，未重复下注');
    const reason=reason169();
    if(reason){
      if(reason!=='同步中')return end166(reason);
      offerSave('摇老虎机结算',false);return;
    }
    const coin=s.casino?.coins||0;
    if(a.phase==='shop'){
      if(coin!==a.balance)return end166('游戏币变化，停止出售');
      return shop224(a,s,now);
    }
    if(a.phase==='casino'){
      if(!screen){if(now-a.at>3500)end166('未返回游戏城');return}
      if(screen.dataset.tab!=='slots'){
        const tab=screen.querySelector('[data-cs-tab="slots"]');
        if(!tab||tab.disabled||a.tabSent)return end166('老虎机未开放');
        a.tabSent=true;tab.click();return;
      }
      a.tabSent=false;a.phase=null;draw166(screen);
    }
    if(a.pachi)return balls222(a,screen,coin,now);
    const mult=screen.querySelector('.cs-slots .cs-mult'),bet=screen.querySelector('.cs-slots .cs-start');
    if(!mult||!bet||!bet.getClientRects().length)return end166('按钮不可用');
    if(a.wait){
      const receipt=PCP.slotReceipt212(s,a,a);
      if(receipt==='pending')return;
      if(receipt!=='ok')return end166('到账或进度异常');
      a.balance=coin;a.spinMs=a.spinMs?0.7*a.spinMs+0.3*(now-a.at):now-a.at;
      if(!a.picks.length){
        if(a.forecast229&&a.autoBalls){
          const f=a.forecast229,forecastCoins=coin-a.won+a.out;
          a.forecast229={...f,count:Math.max(0,f.count+Math.floor(coin/5)-Math.floor(forecastCoins/5)),
            batches:Math.max(0,f.batches+batches222(coin)-batches222(forecastCoins))};
        }
        if(!a.autoBalls||coin<5)return finish224(a,s);
        const tab=screen.querySelector('[data-cs-tab="pachi"]');
        if(!tab||tab.disabled||tab.classList.contains('locked')||!manualSafe166())return end166('弹珠机不可用');
        a.pachi=true;a.at=now;tab.click();
        if(screen.dataset.tab!=='pachi')return end166('弹珠机切换失败');
        draw166(screen);return;
      }
      draw166(screen);
    }
    if(coin!==a.balance)return end166('游戏币余额变化');
    if(mult.disabled||bet.disabled)return;
    const debit=PCP.slotDebit212(s,a);
    if(!debit)return end166('余额或序列变化');
    const {m,key,cost}=debit;
    const num=x=>Number(x?.textContent.replace(/[^0-9]/g,''));
    for(let i=0;i<5&&num(mult)!==m;i++)mult.click();
    if(num(mult)!==m||num(bet.querySelector('.cs-betv'))!==cost||!manualSafe166()||bet.disabled||!bet.isConnected)return end166('倍率或单价不符');
    a.at=now;a.wait={key,coins:coin,m};
    bet.click();
  }
  function run166(){try{spin166()}catch(_){end166('操作中断')}}
  function shown217(s,raw){
    const amount=preview105||Math.floor(s.money*budgetPct/100);
    const p=select217(preview105?{...s,money:amount}:s,amount,mode217(s),enabled222(),enabled222()&&loop224());
    if(!p)return raw;
    const turns=p.picks.reduce((n,x)=>n+x.steps,0);
    const balls=Math.floor(((s.casino?.coins||0)%5+p.out)/5);
    return {...raw,...p,turns,balls,remaining:amount-p.cost,net:null};
  }
  function draw166(screen,choice,snap){
    const host=screen.querySelector('.cs-tabs')||screen.querySelector('#cs-root');
    if(!host)return;
    let strip=screen.querySelector('[data-strip166]');
    if(!strip){
      strip=document.createElement('section');strip.dataset.strip166='1';
      strip.style.cssText='display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:stretch;gap:6px 8px;margin:0 0 12px;min-width:0;color:var(--text,inherit);font:inherit';
      strip.innerHTML='<button type="button" data-fast166 class="btn gold" style="min-width:0;min-height:44px;white-space:normal;padding:6px 5px 8px;font-size:14px;line-height:1.35;display:flex;align-items:center;justify-content:center;gap:6px"></button>'+
        '<button type="button" class="btn ghost" data-pct166 style="min-height:44px;padding:5px 10px;font-size:13px;line-height:1.25" aria-label="切换游戏币预算"></button>'+
        '<div style="grid-column:1/-1;text-align:center;font-size:13px"><select data-policy213 aria-label="倍率策略" style="max-width:100%;font-size:13px"><option value="optimal">2.0 最优组合</option><option value="split">分散 · 10%内，最高×100</option><option value="10">最高 ×10</option><option value="50">最高 ×50</option><option value="100">最高 ×100</option><option value="fast">少摇 · 最高×250</option></select> <select data-mode225 aria-label="收尾方式"><option value="quick">效率优先</option><option value="value">收益最大</option><option value="full">极限榨干</option></select><div data-odds213 style="line-height:1.45"></div><div data-sugar225></div><div data-time222></div><div data-summary217 style="white-space:pre-line;line-height:1.6"></div><details data-compare217><summary>三种模式对比</summary><div style="white-space:pre-line;text-align:left;line-height:1.7"></div></details><label><input type="checkbox" data-auto222>摇完自动投弹珠（含已有游戏币，5枚/颗）</label><br><label><input type="checkbox" data-loop224>卖出本轮新增树果、进化道具和 S/M 糖并复投</label><br><small>保留闪光果、凰梨果、孵蛋果及现有宝可梦可用的进化道具</small></div>'+
        '<small data-result166 role="status" style="grid-column:1/-1;text-align:center;font-size:12px;line-height:1.45;color:var(--muted,inherit);font-variant-numeric:tabular-nums;overflow-wrap:anywhere"></small>';
      if(host.classList.contains('cs-tabs'))host.after(strip);else host.prepend(strip);
      // Invalidate the cached landing position once after the entire strip is painted.
      queueMicrotask(()=>{
        if(strip.isConnected&&screen.classList.contains('active')&&!document.hidden)
          window.dispatchEvent(new Event('pcp-panel140'));
      });
    }
    const b=strip.querySelector('[data-fast166]'),pct=strip.querySelector('[data-pct166]'),msg=strip.querySelector('[data-result166]');
    const a=manual166;
    const check=strip.querySelector('[data-auto222]'),time=strip.querySelector('[data-time222]');
    check.checked=a?a.autoBalls:enabled222();check.disabled=!!(a||pending169);
    const loop=strip.querySelector('[data-loop224]');
    loop.checked=a?a.loop:check.checked&&loop224();loop.disabled=check.disabled||!check.checked;
    const mode=strip.querySelector('[data-mode225]'),sugar=strip.querySelector('[data-sugar225]');
    mode.disabled=check.disabled;mode.value=a?.mode217||mode217(snap);
    mode.onchange=()=>{
      try{localStorage.setItem(key217(snap),mode.value)}catch(_){}
      notice166='';lastSig='';render();
    };
    const policy=strip.querySelector('[data-policy213]'),odds=strip.querySelector('[data-odds213]');
    policy.value=a?.policy||choice?.policy||PCP.slotPolicy213(snap);
    policy.disabled=check.disabled;
    policy.onchange=()=>{
      if(manual166||pending169)return;
      notice166=PCP.setSlotPolicy213(snap,policy.value)?'':'倍率设置未保存，保持原方案';
      lastSig='';render();
    };
    const original=choice;
    if(!a&&choice)choice=shown217(snap,choice);
    summary217(strip,snap,a,check.checked,loop.checked,mode.value);
    sugar.textContent=!check.checked?'未投弹珠 · 升级糖 0 颗':a?'已核实升级糖 '+a.sugar+' 颗 · 已用 '+duration229(Date.now()-a.started229):choice?.out?'升级糖按历史样本估算，实际以到账为准':'';
    time.style.cssText='font-weight:700;color:#ffe58c;line-height:1.6;font-variant-numeric:tabular-nums';
    let detail=strip.querySelector('[data-detail229]');
    if(!detail){
      detail=document.createElement('details');detail.dataset.detail229='1';
      detail.innerHTML='<summary>查看弹珠记录与省时明细</summary><span></span>';time.after(detail);
    }
    detail.hidden=!!a||!check.checked||!choice?.out;
    detail.ontoggle=()=>{if(detail.open&&!detail.hidden)detail.querySelector('span').textContent=sugar225(snap)+(choice?.turns!==original?.turns?' · 选定方案 '+choice.turns+' 把，花费 '+choice.cost+' ₽':'')};
    if(detail.open)detail.ontoggle();
    loop.onchange=()=>{
      try{localStorage.setItem(budgetKey100+'-loop',loop.checked?'1':'0')}catch(_){loop.checked=loop224()}
      draw166(screen,original,snap);
    };
    check.onchange=()=>{
      loop.disabled=!check.checked;loop.checked=check.checked&&loop224();
      try{localStorage.setItem(budgetKey100+'-balls',check.checked?'1':'0')}catch(_){check.checked=enabled222()}
      draw166(screen,original,snap);
    };
    time.textContent=time222(a,choice,snap);
    const mult=screen.querySelector('.cs-slots .cs-mult');
    const first=(a?.picks||choice?.picks)?.[0];
    const tiny=policy.value==='split'&&(original?.cost||0)<25000;
    odds.textContent=first?('×'+first.mult+' · 单把 '+fmtN(first.mult*2500)+' ₽ · '+(a?'余':'本轮共 ')+(a?a.picks.reduce((n,x)=>n+x.steps,0):choice.turns)+' 把'+
      (tiny&&!a?' · 本金较少，只用最低档':'')+(policy.value==='optimal'?' · 按预算看最多400把/档':'。各档平均回报相同，大倍率波动更大。')):'';

    if(mult){
      if(first&&!preview105&&!pending169){
        const label='本轮 ×'+first.mult+' · '+first.steps+'把';
        if(mult.dataset.pcpNativeTip!==label)mult.dataset.pcpNativeTip=label;
      }else mult.removeAttribute('data-pcp-native-tip');
    }
    b.disabled=!pending169&&!a&&!!(preview105||!choice?.turns||!choice.out);
    b.className=a?'btn red':'btn gold';
    b.textContent=pending169?'取消':a?.pachi?'停止 · 已投 '+a.played+' 颗':a?'停止 · 已摇 '+a.turns+' 把':preview105?'模拟本金 · 仅预览':'一键摇老虎机';
    const icon=screen.querySelector('.cs-slots img.cs-koban,.cs-pcost img.cs-koban');
    if(icon&&!a){const coin=icon.cloneNode(false);coin.alt='';coin.style.cssText='width:18px;height:18px;image-rendering:pixelated';b.prepend(coin)}
    pct.disabled=!!a;
    pct.textContent=preview105?'现有余额':'预算 '+budgetPct+'%';
    pct.onclick=e=>{
      e.stopPropagation();if(manual166)return;
      if(preview105)preview105=0;
      else{budgetPct=({10:25,25:50,50:100,100:10})[budgetPct]||100;try{localStorage.setItem(budgetKey100,String(budgetPct))}catch(_){}}
      notice166='';lastSig='';render();
    };
    msg.textContent=a?.loop?'第 '+a.round+' 轮 · 已投 '+a.played+' 颗 · 已卖 '+a.sold+' 件 · 回款 '+a.proceeds+' ₽':a?.pachi?'剩余 '+a.balance+' 枚游戏币 · 等待弹珠结算':a?'已收 '+fmtN(a.won)+' 枚 · 目标 '+fmtN(a.out)+' 枚 · 闪光切图优先':notice166||(preview105?'切回现有余额后可执行':choice?.out?'预计花费 '+fmtN(choice.cost)+' ₽ · 预计获得 '+fmtN(choice.out)+' 枚游戏币 · 有封号风险':'当前预算内暂无可执行组合');
    b.onclick=e=>{
      e.stopPropagation();
      if(manual166)return end166('已停止，已下的本把仍会结算');
      if(pending169){clear169();notice166='已取消，未下注';lastSig='';render();return}
      prepare169(screen,choice,snap);
    };
  }
  onWin('blur',()=>{if(pending169){clear169();notice166='失去焦点，已取消';lastSig='';render()}});
  function interrupt166(e){
    if(!casinoManualGesture207(e)||e.target?.closest?.('[data-fast166]'))return;
    if(pending169){clear169();notice166='已取消，未下注';lastSig='';render()}
    if(manual166)end166('手动接管');
  }
  onWin('click',interrupt166,true);onWin('keydown',interrupt166,true);

  const budgets105=[5000000,10000000,20000000,30000000];
  let preview105=0;
  let budgetKey100='',budgetPct=100,box=null,lastSig='',userTab=null,expanded=null,obs=null,obsHost=null;
  const escC=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const fmtMoney=v=>{
    const n=Math.round(+v||0);
    if(n>=1e8)return (n/1e8).toFixed(2).replace(/\.00$/,'')+'亿 ₽';
    if(n>=1e4)return (n/1e4).toFixed(1).replace(/\.0$/,'')+'万 ₽';
    return n.toLocaleString('zh-CN')+' ₽';
  };
  const fmtN=v=>Math.round(+v||0).toLocaleString('zh-CN');
  function activeTab(screen){
    if(userTab)return userTab;
    const t=screen?.dataset?.tab||'slots';
    return (t==='pachi'||t==='push')?t:'slots';
  }
  function render(){
    const screen=document.getElementById('screen-casino');
    const alive=!dead()&&!paused&&!pureAFK&&!document.hidden&&screen?.classList.contains('active');
    const snap=saveSnapshot||MEM.pcpSnap;
    if(!alive||screen.dataset.tab!=='pachi')screen?.querySelector('[data-report222]')?.remove();
    if(pending169&&(!alive||screen.dataset.tab!=='slots')){clear169();notice166='';lastSig=''}
    if(manual166){
      if(manual166.phase)return;
      if(!alive||screen.dataset.tab!==(manual166.pachi?'pachi':'slots'))return end166('已离开老虎机');
      if(!screen.querySelector('[data-strip166]'))draw166(screen);return;
    }
    if(screen?.querySelector('[data-fast166]')&&(!alive||screen.dataset.tab!=='slots'||!snap?.seed||casinoBatch164(snap)?.owns||candyOwns166())){
      screen.querySelector('[data-strip166]')?.remove();screen.querySelector('.cs-mult')?.removeAttribute('data-pcp-native-tip');lastSig='';
    }
    if(candyOwns166()){box?.remove();box=null;lastSig='';return}
    if(!alive||!snap?.seed||!PCP.casinoAnalyze){
      box?.remove();box=null;lastSig='';preview105=0;userTab=null;
      if(obs){obs.disconnect();obsHost=null}
      return;
    }
    if(screen!==obsHost){
      if(!obs)obs=new NativeObserver(()=>{if(obsHost?.classList.contains('active')){userTab=null;render()}});
      obs.disconnect();obsHost=screen;
      obs.observe(screen,{attributes:true,attributeFilter:['data-tab']});
    }
    // Do not solve the whole portfolio again on every receipt.
    const batch=casinoBatch164(snap);
    if(batch?.owns){
      box?.remove();box=null;lastSig='';
      const wrap=screen.querySelector('.cs-side')||screen.querySelector('#cs-root');
      if(wrap){
        let bar=wrap.querySelector('[data-slot-stop164]');
        if(!bar){
          bar=document.createElement('button');bar.type='button';bar.dataset.slotStop164='1';
          bar.style.cssText='background:#17334d;color:#feebae;border:1px solid #746544;border-radius:9px;padding:9px;width:100%';
          bar.onclick=()=>{stopBatch164();render()};
          wrap.prepend(bar);
        }
        bar.textContent='🎰 '+batch.status+' · 停止';
      }
      return;
    }
    screen.querySelector('[data-slot-stop164]')?.remove();
    const side=screen.querySelector('.cs-side');
    const gains=side?.querySelector('.cs-gains');
    const root=screen.querySelector('#cs-root');
    const tabsBar=root?.querySelector('.cs-tabs');
    const mountTarget=gains||tabsBar;
    if(!mountTarget){box?.remove();box=null;return}
    if(expanded===null)expanded=false;
    const tab=activeTab(screen);
    const pref='pcp-casino-budget100-'+PCP.ugOwner(snap);
    if(pref!==budgetKey100){
      budgetKey100=pref;budgetPct=100;preview105=0;
      try{const v=Number(localStorage.getItem(pref));if([10,25,50,100].includes(v))budgetPct=v}catch(_){}
    }
    if(tab!=='slots'||!expanded)preview105=0;
    const actual105=Math.max(0,Math.floor(Number(snap.money)||0));
    const c=snap.casino||{},policy213=PCP.slotPolicy213(snap);
    const sig=[
      tab,expanded?1:0,snap.money||0,c.coins||0,c.mys||0,c.gauge||0,c.stage||0,
      c.push?.k||0,c.push?.mc||0,c.push?.gg||0,c.push?.hasMega?1:0,
      budgetPct,preview105,policy213,JSON.stringify(c.ledger),JSON.stringify(c.sq||{}),snap.seed.since,snap.seed.id,
      c.push?.alakaziteDone,c.kFrom!=null,c.mFrom!=null,c.zFrom!=null,snap.story?.unlocked,snap.story?.badges?.length,snap.badges
    ].join('|');
    if(box?.isConnected&&lastSig===sig&&(screen.dataset.tab!=='slots'||screen.querySelector('[data-fast166]')))return;
    // A forecast changes only the balance argument. No writes to the save or the live budget.
    const res=PCP.casinoAnalyze(preview105?{...snap,money:preview105}:snap,
      {tab,policy:policy213,compact:!expanded,reserve:preview105?0:Math.ceil(actual105*(100-budgetPct)/100),lookahead:policy213==='optimal'?depth217(preview105||Math.floor(actual105*budgetPct/100)):200});
    if(!res)return;
    if(!box?.isConnected){
      box=document.createElement('div');
      box.dataset.pcp='casino-helper';
      box.style.cssText='margin:6px 0;padding:9px 11px;border-radius:11px;background:linear-gradient(135deg,#1a1f3c,#23294e);border:1px solid #ffd97d55;color:#eef3ff;font:500 12px/1.5 -apple-system,"PingFang SC","Microsoft YaHei",system-ui,sans-serif;box-sizing:border-box;max-width:100%;overflow-wrap:anywhere';
      (side||root).append(box);
      box.addEventListener('click',e=>{
        const scenario=e.target.closest?.('[data-preview105]');
        if(scenario){
          e.stopPropagation();
          const amount=Number(scenario.dataset.preview105);
          if(amount===0||budgets105.includes(amount)){preview105=amount;render()}
          return;
        }
        const budget=e.target.closest?.('[data-pcp-budget]');
        if(budget){e.stopPropagation();preview105=0;budgetPct=Number(budget.dataset.pcpBudget);try{localStorage.setItem(budgetKey100,String(budgetPct))}catch(_){}render();return}
        const tbtn=e.target.closest?.('[data-pcp-cs-tab]');
        if(tbtn){e.stopPropagation();userTab=tbtn.dataset.pcpCsTab;lastSig='';render();return}
        const xbtn=e.target.closest?.('[data-pcp-cs-toggle]');
        if(xbtn){e.stopPropagation();expanded=!expanded;lastSig='';render()}
      });
    }
    const {net,tokens,ledger}=res.slots?.portfolio||{};
    if(screen.dataset.tab==='slots')draw166(screen,tab==='slots'?tokens:PCP.casinoAnalyze(snap,{tab:'slots',compact:true,reserve:Math.ceil(actual105*(100-budgetPct)/100),lookahead:200})?.slots?.portfolio?.tokens,snap);
    const shown=tokens?shown217(snap,tokens):tokens;
    const first=shown?.picks[0];
    const hint=first?(shown.policy==='optimal'?'最优组合':shown.policy==='fast'?'少摇':'按上限分配')+' · ×'+first.mult+' 打 '+first.steps+' 把'+(net&&!net.turns?' · 净收益估算建议停手':''):'预算不足';
    const quickHint=tab==='slots'
      ?(preview105?'模拟 '+fmtMoney(preview105)+' · ':'')+hint
      :tab==='pachi'
      ?`${res.pachi.target.name} 还差 ${fmtN(res.pachi.needCoins)} 代币（约 ${fmtN(res.pachi.needBalls)} 球）`
      :(res.push.hasMega?'🚨 台面有胡地进化石！立刻手动推入赢奖槽':(res.push.alakaziteDone?'胡地进化石已集齐':`胡地石保底还差 ${fmtN(res.push.megaLeft)} 次`));
    let body='';
    if(expanded){
      const tabBtn=(k,lbl)=>`<button type="button" data-pcp-cs-tab="${k}" style="flex:1;padding:3px 6px;border-radius:7px;border:1px solid ${tab===k?'#ffd97d':'#ffffff22'};background:${tab===k?'#ffd97d26':'#ffffff0a'};color:${tab===k?'#ffe69c':'#cfe0ff'};font:700 11.5px/1.3 sans-serif;cursor:pointer">${lbl}</button>`;
      let content='';
      if(tab==='slots'){
        const plan=(label,r)=>`<div style="margin:5px 0;padding:7px;background:#ffffff0c;border-radius:8px"><b style="color:#9effc8">${label} · ${r.turns?r.picks.map(x=>'×'+x.mult+' 打 '+x.steps+' 把').join(' → '):'停手'}</b><br>支出 ${fmtN(r.cost)} ₽ · 预计新增 ${fmtN(r.out)} 枚 · ${preview105?'模拟结余':'现金余'} ${fmtN(res.money-r.cost)} ₽${r.net==null?'':`<br>新增 ${fmtN(r.balls)} 球 · 预计现金 ${fmtN(r.cash)} ₽ ＋ 卖道具 ${fmtN(r.sales)} ₽<br>预计净额 <b>${fmtN(r.net)} ₽</b> · 各类糖合计约 ${r.candy.toFixed(1)} 颗`}</div>`;
        const chip105=(label,attr,on)=>`<button type="button" ${attr} aria-pressed="${on}" style="flex:1;min-width:0;min-height:35px;padding:4px 1px;border-radius:8px;border:1px solid ${on?'#f9d581':'#ffffff24'};background:${on?'#604e2b':'#293757'};color:${on?'#ffedb1':'#d6e6ff'};font:650 12px/1.3 system-ui;cursor:pointer;touch-action:manipulation">${label}</button>`;
        const hero=`<div style="margin-top:7px">实际余额 <b>${fmtN(actual105)} ₽</b> · 已有 ${fmtN(res.coins)} 枚</div>
          <div style="display:flex;gap:4px;margin:6px 0" role="group" aria-label="模拟本金">
            ${[0,...budgets105].map(v=>chip105(v?v/10000+'万':'现有','data-preview105="'+v+'"',preview105===v)).join('')}
          </div>
          ${preview105?`<div style="color:#ffdb8b">仅模拟 · 本金 ${fmtN(preview105)} ₽${actual105<preview105?' · 还差 '+fmtMoney(preview105-actual105):''}</div>`:
            `<div style="display:flex;gap:4px;margin:5px 0;align-items:center" role="group" aria-label="现有余额比例">
              <span>预算 ${fmtMoney(res.slots.budget)}</span>
              ${[10,25,50,100].map(v=>chip105(v+'%','data-pcp-budget="'+v+'"',v===budgetPct)).join('')}
            </div>`}
          ${net?plan('净收益估算（仅参考）',net):'暂无本次弹珠结算样本，暂只算代币。'}
          ${plan(shown.policy==='optimal'?'代币组合 · 按此执行':'按预算估算',shown)}
          每 2,500 ₽ 平均约 2.31 枚。单把约 64.86% 得 0 枚，倍率不改变概率。分散按本轮预算限额，最低 ×1。
          <details><summary>估值依据 · ${ledger.paid/5} 颗付费球</summary>本次弹珠记录：现金 ${fmtN(ledger.cash)} ₽，非糖道具折价 ${fmtN(ledger.sales)} ₽，保留糖果 ${ledger.candy} 颗，未定价 ${ledger.unpriced} 件。按每 5 枚一球及本次平均收益估计，只算新增可打球数。未结算、免费球和小样本会影响结果。只估值，不卖出，不将未来回款用于下注。</details>`;
        const rows=res.slots.streams.map(s=>{
          const isBest=first&&first.mult===s.mult;
          const b=s.best;
          const s7=b?fmtN(b.coinsOut):'—';
          const sb=b?fmtN(b.cost):'—';
          const bestTxt=b?`${b.steps}把 · ${Math.round(b.costPerCoin)}₽/枚`:'-';
          return `<tr style="${isBest?'background:#ffd97d22;font-weight:700':''}"><td style="padding:3px 4px">×${s.mult}</td><td style="padding:3px 4px;opacity:.8">#${s.start}</td><td style="padding:3px 4px;color:#ffd97d">${s7}</td><td style="padding:3px 4px;color:#9ed4ff">${sb}</td><td style="padding:3px 4px;text-align:right">${bestTxt}</td></tr>`;
        }).join('');
        content=`${hero}<table style="width:100%;border-collapse:collapse;margin-top:6px;font-size:11.5px;font-variant-numeric:tabular-nums"><thead><tr style="opacity:.75;border-bottom:1px solid #ffffff1c"><th style="text-align:left;padding:2px 4px">倍率</th><th style="text-align:left;padding:2px 4px">序</th><th style="text-align:left;padding:2px 4px">预计币</th><th style="text-align:left;padding:2px 4px">支出</th><th style="text-align:right;padding:2px 4px">预算内</th></tr></thead><tbody>${rows}</tbody></table><div style="margin-top:5px;font-size:11px;opacity:.8">按 5 条线、按公开转轮平均收益估算，表内单档示例最多 200 把，高亮仅代表方案首档。弹珠落点有随机性。</div>`;
      }else if(tab==='pachi'){
        const p=res.pachi;
        const pct=Math.min(100,Math.round(p.gauge/p.target.at*1000)/10);
        content=`<div style="margin-top:6px;padding:6px 8px;border-radius:8px;background:#ffffff0c"><div style="display:flex;justify-content:space-between;gap:6px"><b>✨ 异色保底：${escC(p.target.name)}</b><span style="color:#ffd97d;font-weight:700">${fmtN(p.gauge)} / ${fmtN(p.target.at)} (${pct}%)</span></div><div style="height:6px;border-radius:99px;background:#ffffff1c;overflow:hidden;margin:4px 0"><div style="height:100%;width:${pct}%;background:linear-gradient(90deg,#52c4ff,#ffd97d)"></div></div><div style="font-size:11.5px">还差 <b>${fmtN(p.needCoins)}</b> 枚代币（约 <b>${fmtN(p.needBalls)}</b> 颗钢珠 · 5代币/球）</div></div><div style="margin-top:6px"><div style="font-size:11.5px;color:#9ec5ff;font-weight:700">弹珠收益</div>${escC(sugar225(saveSnapshot))} · 等钢珠落完再切页。</div>`;
      }else{
        const u=res.push;
        const megaBanner=u.hasMega
          ?`<div style="margin-top:6px;padding:7px 9px;border-radius:8px;background:#5c1420;border:1px solid #ff6b81;color:#ffe6ea;font-weight:700">🚨 台面上正有胡地进化石！请立刻停自动投币，手动瞄准推入左右赢奖槽（掉进废币槽或侧洞会归零 3,300 次保底计数）！</div>`
          :`<div style="margin-top:6px;padding:6px 8px;border-radius:8px;background:#ffffff0c"><b>💎 胡地进化石保底：</b>${u.alakaziteDone?'<span style="color:#95f0b8">普通与异色均已集齐</span>':`还差 <b style="color:#ffd97d">${fmtN(u.megaLeft)}</b> / 3,300 次非空投投币`}</div>`;
        content=`${megaBanner}<div>距展示位补货约 ${u.skyLeft} 次 · 左右绿色槽才返还奖励。普通空投为宝石 55%、进化石 30%、其他进化道具 15%。上台不等于入袋。</div>`;
      }
      body=`<div style="display:flex;gap:4px;margin-top:6px">${tabBtn('slots','🎰 老虎机')}${tabBtn('pachi','🪩 柏青哥')}${tabBtn('push','🪙 推币机')}</div>${content}`;
    }
    box.innerHTML=`<div style="display:flex;align-items:center;justify-content:space-between;gap:6px"><div style="min-width:0;flex:1"><b style="color:#ffd97d">游戏城详情</b> ${expanded?'<small>手动操作期间暂停切图 · 预读有清档风险</small>':''} <span style="margin-left:4px;opacity:.92">${escC(quickHint)}</span></div><button type="button" data-pcp-cs-toggle="1" style="flex:none;border:1px solid #ffd97d66;background:#332b4f;color:#ffeab0;border-radius:7px;padding:2px 8px;font:600 11px/1.4 sans-serif;cursor:pointer">${expanded?'收起':'展开'}</button></div>${body}`;
    lastSig=sig;
  }
  watchScreen('screen-casino',render,'#cs-root,.cs-tabs,.cs-gains');
  onWin('pcp-save-ready',render);
})();

let fillOpenPicker=null,placeLeague216=null,placeStory216=null;
(function(){
  const B=globalThis.browser||globalThis.chrome;
  const stSet=o=>{try{B.storage.local.set(o)}catch(e){}};
  const stGet=keys=>globalThis.browser?B.storage.local.get(keys).catch(()=>({})):new Promise(resolve=>{
    try{B.storage.local.get(keys,values=>resolve(values||{}))}catch(_){resolve({})}
  });
  const esc=x=>String(x??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const NB=(globalThis.PCP_NAMES&&PCP_NAMES.biome)||{flooded:'水淹',volcanic:'火山',crystal:'水晶',dark:'幽暗',ancient:'远古',galleries:'坑道'};
  // 地下主题名：游戏原文（法语）+ 游戏简体中文包 + 英文
  const THEME=[['flooded',[NB.flooded,'Inondés','Flooded']],['volcanic',[NB.volcanic,'Volcaniques','Volcanic']],['crystal',[NB.crystal,'Cristaux','Crystal']],
    ['dark',[NB.dark,'Obscurs','Dark']],['ancient',[NB.ancient,'Anciens','Ancient']],['galleries',[NB.galleries,'Galeries','Galleries','Tunnels']]];
  const themeOf=t=>{t=String(t||'').trim();for(const [k,ns] of THEME)if(ns.some(n=>n&&t.includes(n)))return k;return null};
  let PREF={mark:true,bossTip:true},SNAP=null,CACHE=null,SP=null;
  let EVTP=null,EVTD=null;const load=async()=>{const o=await stGet(['pcpRem','pcpSnap','pcpCalcCache026','pcpEvtPlan','pcpEvtDay']);const r=o.pcpRem||{};PREF={mark:r.mark!==false,bossTip:r.bossTip!==false};SNAP=undergroundSnap106(o.pcpSnap);CACHE=o.pcpCalcCache026||null;EVTP=o.pcpEvtPlan||null;EVTD=o.pcpEvtDay||null};
  // 0.2.9.6：算好的缓存可能很大，只在选队框真的打开时才去取；平时有变化只记一笔「要重新取」
  let DIRTY=true,LOADING=null;const ensure=()=>{
    if(LOADING)return LOADING;
    if(!DIRTY)return Promise.resolve();
    DIRTY=false;
    return LOADING=load().then(()=>{sig='';LOADING=null;if(DIRTY&&lastOpen)return ensure()},()=>{LOADING=null;DIRTY=true})
  };
  try{window.__pcpOnCh((c,a)=>{if(a==='local'&&(c.pcpRaidRelease106||c.pcpUgGoal||c.pcpRem||c.pcpSnap||c.pcpCalcCache026||c.pcpEvtPlan||c.pcpEvtDay)){DIRTY=true;if(lastOpen)ensure().then(kick)}})}catch(e){}
  let worldStats=null,opening=null;
  loadDataOnce('species').then(j=>{SP=j.sp||{};PCC.setData({species:j});sig='';kick()}).catch(()=>{});
  document.addEventListener('click',event=>{
    if(!event.isTrusted||paused||pureAFK)return;
    const entry=event.target.closest('[data-raid-edit],[data-f15-edit],[data-ug-slot],[data-lz-team],[data-mr-team],[data-wb-pick],[data-wbz-team],[data-cr-team],[data-bb-team],.bb-tiles');
    if(!entry||document.querySelector('#evt-pick.open'))return;
    const zone=entry.hasAttribute('data-wbz-team')?493:Number(entry.dataset.lzTeam||entry.dataset.mrTeam);
    const ug=entry.dataset.ugSlot?.match(/^(\d+)\.\d+$/);
    const raidReg=entry.dataset.raidEdit||entry.dataset.f15Edit;
    const target=raidReg?(entry.dataset.raidEdit?'raid:':'fete15:')+raidReg:ug?'under:'+Number(ug[1]):entry.hasAttribute('data-wb-pick')?'wb':entry.hasAttribute('data-cr-team')?'candy':entry.matches('[data-bb-team],.bb-tiles')?'bloc':zone>0?'zone:'+zone:null;
    if(!target)return;
    const session=opening={target,zone,done:false,manual20:economy110&&(target.startsWith('zone:')||target==='wb'||target==='bloc')};
    if(target==='bloc')program8(true);
    // A slot write may still be in the worker when a picker is reopened.
    // Pin the last known identity only as a constraint. No calculation or
    // gesture is allowed until the current save confirms the same trainer.
    const pinned216=raidReg||target==='bloc'||target==='candy'||target==='wb'||target.startsWith('zone:')?
      PCP.ugOwner(saveSnapshot):null;
    if(target.startsWith('zone:'))session.ownerAtOpen=pinned216;
    if(raidReg||target==='bloc'||target==='candy'){
      const owner=pinned216,key='pcp-team216-'+owner+'-'+target;
      let auto=false;
      try{auto=!!owner&&localStorage.getItem(key)!=='0'}catch(_){}
      session.event216={owner,key,auto,day:PCP.ugDate(),kind:raidReg?'pair':target,size:raidReg?2:target==='bloc'?10:6};
    }
    if(target==='wb'||target==='zone:493'){
      const owner=pinned216,key='pcp-world216-'+owner+'-'+target;
      let auto=false;
      try{auto=!!owner&&localStorage.getItem(key)!=='0'}catch(_){}
      session.world216={owner,key,auto,day:PCP.ugDate()};
    }
    if(target==='wb'||target==='zone:493')loadDataOnce('wbstats').then(stats=>{worldStats=stats;sig='';kick()}).catch(()=>{});
    const until=Date.now()+3000;
    function awaitPicker(){
      if(opening!==session||session.cancelled||session.done)return;
      if(paused||pureAFK||document.hidden||Date.now()>until){opening=null;return}
      const pk=document.querySelector('#evt-pick.open');
      if(session.picker&&session.picker!==pk){opening=null;return}
      if(!pk){setTimeout(awaitPicker,50);return}
      session.picker=pk;bindPk();
      // Some phones paint the empty dialog before its title and team slots.
      const size=raidReg?2:target==='bloc'?10:ug?3:6;
      if(!visible(pk)||!fightOf(pk)||pk.querySelectorAll('#evt-team > .slot').length!==size||
         !pk.querySelector('#evt-search')||!pk.querySelector('#evt-pc')){
        setTimeout(awaitPicker,60);return
      }
      kick();
    }
    setTimeout(awaitPicker,0);
  },true);
  function takeOverPicker(event){
    if(!event.isTrusted||!opening||event.target?.closest?.('[data-pcp-resume],[data-retry97],[data-pcp=world216],[data-pcp=event216]'))return;
    if(!opening.picker){opening=null;return}
    if(opening.world216||opening.event216)cancelWorld216(opening,'手动接管，已停止换队');
    else opening.cancelled=true;
    kick();
  }
  document.addEventListener('pointerdown',takeOverPicker,true);
  document.addEventListener('keydown',takeOverPicker,true);
  const monOf=u=>SNAP&&(SNAP.mons||[]).find(m=>String(m.u)===String(u));
  const nameOf=u=>{const m=monOf(u);const n=m&&SP&&SP[m.i]&&SP[m.i].n;return n||'这只'};
  const byTag=t=>{if(!CACHE||!CACHE.byTag)return null;const k=CACHE.byTag[t];const e=k&&CACHE.byKey&&CACHE.byKey[k];return e&&e.res&&!e.res.err&&!e.res.none&&PCC.bossMatches(t,SNAP,e.res)?e:null};
  // 这是哪一场：看选队框标题（游戏自己画的）
  let pairLoad=null,pairReady=false,pairFailed97=false;
  function loadPairs(){
    if(!pairLoad)pairLoad=Promise.all(['moves','bloc','evo','taste'].map(loadDataOnce)).then(([moves,bloc,evo,taste])=>{
      PCC.setData({moves,bloc,evo,taste});pairReady=true;sig='';kick()
    }).catch(()=>{pairLoad=null;pairFailed97=true;sig='';kick()});
  }
  let bossWait35=null,local36=null;
  // A trusted explicit six-slot picker request is the sole exception to
  // economy's background battle gate. No prefetch, tips or auto battle.
  function manualBoss20(pk){
    return !!(pk&&opening?.manual20&&opening.picker===pk&&!opening.cancelled&&
      pk.classList.contains('open')&&pk.querySelectorAll('#evt-team > .slot').length===(opening.target==='bloc'?10:6));
  }
  // Read only for a stalled six-member boss picker. Never publish this
  // snapshot to the shared save stream or use it for another trainer.
  function readBoss36(pk,bid){
    if(typeof rawSave!=='function'||pk!==PKEL||!visible(pk)||paused||pureAFK||(economy110&&!manualBoss20(pk))||dead()||document.hidden||
       pk.querySelectorAll('#evt-team > .slot').length!==6)return false;
    try{
      const raw=rawSave();
      if(!raw)return false;
      const snap=PCP.slim(JSON.parse(raw),{device:navigator.userAgent.slice(0,60)});
      if(!snap.seed?.id||snap.seed.since==null||!Array.isArray(snap.mons)||!snap.mons.length)return false;
      local36={pk,bid,raw,snap};return true;
    }catch(_){return false}
  }
  function resetWait35(){
    clearTimeout(bossWait35?.timer);bossWait35=null;
  }
  function syncBoss35(pk,f){
    if(f?.k!=='boss'||!f.waiting){if(bossWait35)resetWait35();return}
    if(bossWait35?.pk!==pk||bossWait35.bid!==f.bid){
      resetWait35();bossWait35={pk,bid:f.bid,tries:0,timer:null};
    }
    const w=bossWait35;
    if(w.timer!=null)return;
    // Keep checking a slow or temporarily missing save with bounded backoff.
    if(w.tries>=4&&Date.now()<w.nextProbe)return;
    w.timer=setTimeout(()=>{
      w.timer=null;
      if(w!==bossWait35||pk!==PKEL||!visible(pk)||paused||pureAFK||(economy110&&!manualBoss20(pk))||dead()||document.hidden)return;
      const live=fightOf(pk);
      if(live?.k==='boss'&&live.bid===w.bid&&live.waiting){
        if(readBoss36(pk,w.bid)){kick();return}
        if(saveBusy){w.busy=Math.min(3,(w.busy||0)+1)}
        else{
          w.busy=0;w.tries++;w.nextProbe=Date.now()+30000;
          offerSave('pick',true);
        }
      }
      kick();
    },[600,1500,3200,7000][Math.min(3,Math.max(w.tries,w.busy||0))]);
  }
  function fightOf(pk){
    const current20=snapshot20();
    if(current20)SNAP=current20;
    const head=pk.querySelector('#evt-pick-head');if(!head)return null;const h2=((head.querySelector('h2')||{}).textContent||'').trim();
    if(opening?.picker===pk&&opening.world216&&worldTarget216(pk)!==opening.target)return null;
    if(head.querySelector('.wb-leg')||opening?.picker===pk&&opening.target==='zone:493'){
      const capture=!head.querySelector('.wb-leg');
      const locked=new Set([...pk.querySelectorAll('#evt-pc .evt-lock[data-uid]')].map(el=>el.dataset.uid));
      return {k:'world',bid:493,capture,locked,key:JSON.stringify(['world',capture,PCP.ugOwner(SNAP),PCP.ugDate(),capture?null:SNAP?.wbUsed,[...locked].sort()]),label:'阿尔宙斯'};
    }
    const ug=head.querySelector('.ug-theme');if(ug||head.querySelector('.ug-leg')){const b=themeOf(ug&&ug.textContent);
      const number=h2.match(/\d+/),fromClick=opening?.picker===pk&&opening.target?.match(/^under:(\d+)$/);
      const bay=number?Number(number[0])-1:fromClick?Number(fromClick[1]):null;
      return b?{k:'ug',b,bay,key:`ug|${ugPreference}|${b}|${bay}|${PCP.ugDate()}|${saveSequence}|${saveApplied}`,label:'地下通道 · '+NB[b]}:null}
    // 0.4.1：糖果工厂（今日属性看标题里的属性牌 data-type）和宝可方块首领（首领要从宝可方块页面记下来，选队框标题里没有）
    if(/糖果工厂|Fabrique de Bonbons|Candy Factory/i.test(h2)){const t=head.querySelector('.type[data-type]');const ty=t&&t.dataset.type||null;if(ty)window.__pcpSeeCandy&&window.__pcpSeeCandy(ty);return {k:'candy',type:ty,key:'candy|'+(ty||'?')+'|'+PCP.eventSignature(SNAP,'candy'),label:'糖果工厂'}}
    if(/宝可方块首领|Boss des Pok|Pok.?block/i.test(h2)||opening?.picker===pk&&opening.target==='bloc'&&pk.querySelectorAll('#evt-team > .slot').length===10){
      const day=PCP.ugDate(),file=program8(),cached=window.__pcpBlocDay?.();
      const daily=file?.day===day&&file.bloc?.boss?file.bloc:SNAP?.program8?.day===day?SNAP.program8.bloc:null;
      const bd=daily?.boss?{day,boss:daily.boss,taste:daily.taste||(+cached?.boss===+daily.boss?cached.taste:null)}:cached;
      const bid=+bd?.boss||null,taste=PCP.blocTaste81(SNAP,bid,bd);
      return {k:'bloc',bid,taste,key:'bloc|'+taste+'|'+(bid||'?')+'|'+PCP.eventSignature(SNAP,'bloc'),label:'宝可方块首领'}
    }
    const img=head.querySelector('.evt-leg img[data-id]');const bid=+img?.dataset.id||(opening?.zone>9000000?opening.zone-9000000:opening?.zone);if(!bid)return null;
    // A drag triggers a save, including the final forced refresh. During
    // that read the last confirmed stage is still valid for this same picker.
    const filling=opening?.running&&opening.picker===pk;
    if(local36&&(local36.pk!==pk||local36.bid!==bid||current20))local36=null;
    if(local36&&rawSave()!==local36.raw){
      const old=local36.snap;
      if(!readBoss36(pk,bid))local36=null;
      if(!local36||PCP.ugOwner(old)!==PCP.ugOwner(local36.snap)){
        if(opening?.picker===pk)opening.cancelled=true;
        if(!local36)return {k:'boss',bid,key:'boss|waiting|'+bid,waiting:true,label:'首领'};
      }
    }
    if(local36)SNAP=local36.snap;
    if(!SNAP||SNAP.lockOnly||!local36&&!filling&&!current20)return {k:'boss',bid,key:'boss|waiting|'+bid,waiting:true,label:'首领'};
    const cells=pk.querySelectorAll('#evt-team > .slot').length;
    const target=opening?.target||'';
    if(cells===2||/^(raid|fete15):/.test(target)){
      if(cells!==2)return null;
      if(!pairReady&&!pairFailed97)loadPairs();
      const locked=new Set([...pk.querySelectorAll('#evt-pc .evt-lock[data-uid]')].map(el=>el.dataset.uid));
      return {k:'pair',bid,target,locked,label:'双人位团战',waiting:!pairReady,
        key:['pair',target,bid,PCP.ugDate(),PCP.ugOwner(SNAP),PCP.eventSignature(SNAP,'bloc'),pairReady].join('|')};
    }
    if(cells!==6)return null;
    const mega=MEGA_IDS.includes(bid),zone=PCC.bossZone(bid),marked=!!head.querySelector('.evt-legends');
    const elite=!mega&&(marked||(/精英|Élite|Elite|捕获|捕捉|Capture/i.test(h2)&&SNAP?.dexCaught?.some(id=>+id===bid||+id===zone)));
    const tag='boss|'+bid+'|6'+(elite?'|e':''),stage=PCC.bossStage(tag,SNAP);
    return {k:'boss',bid,elite,mega,tag,stage,key:tag+'|'+stage+'|'+PCC.roster91(SNAP)+'|'+PCP.ugOwner(SNAP)+'|'+(SNAP.bossWeather?.[bid]||'')+'|'+!!SNAP.bossNight+'|'+SNAP.mons.filter(m=>m.w&&m.w!=='box').map(m=>m.u).join(','),label:mega?'超级团体战':elite?'精英难度':'这一场'}}
  const MEGA_IDS=[71501,73801,73821,77191,71502,73841,73811,73831,70801,71301,73591,74601,70181,73101,73341,73621,73191,74481];const legend91=new Set(MEGA_IDS.slice(0,8)),ASKED={};
  function forget97(key){
    const item=ASKED[key];clearTimeout(item?.timer);clearTimeout(item?.again);delete ASKED[key];
  }
  function askPlan(f,attempt=0,deadline=Date.now()+28900,available=false){
    if((globalThis.__pcpEconomy110?.()&&!((f?.k==='boss'||f?.k==='bloc'&&opening?.target==='bloc')&&manualBoss20(PKEL)&&!opening.done))||pureAFK||paused||!f||f.waiting||ASKED[f.key])return;
    let message;
    if(f.k==='boss'&&local36?.snap===SNAP&&local36?.bid===f.bid){
      available=true;
      message={pcp:'bossPlan',bid:f.bid,mega:!!f.mega,elite:!!f.elite,size:6,available88:true,owner:PCP.ugOwner(SNAP),picker36:SNAP};
    }else if(f.k==='boss')message={pcp:'bossPlan',bid:f.bid,mega:!!f.mega,elite:!!f.elite,size:6,
      ...(available?{available88:true,owner:PCP.ugOwner(SNAP)}:{})};
    else if(f.k==='candy'&&f.type)message={pcp:'evtPlan',kind:'candy',type:f.type};
    else if(f.k==='bloc'&&f.bid)message={pcp:'evtPlan',kind:'bloc',bid:f.bid,day:PCP.ugDate(),taste:f.taste};
    else return;
    message.deadline=deadline;
    const req=ASKED[f.key]={},current=()=>ASKED[f.key]===req&&!req.error;
    const fail=code=>{
      if(!current())return;
      clearTimeout(req.timer);clearTimeout(req.again);
      req.error=({timeout:'配队超时',paused:'后台已暂停',nosnap:'存档未同步',roster:'可用队员不足六只',owner:'训练家已切换',incomplete:'未算出完整队伍',missing:'队伍已变化或被占用','stage-changed':'战斗阶段已变化'})[code]||'未取得可用队伍';
      kick();
    };
    req.timer=setTimeout(()=>fail('timeout'),Math.max(0,deadline-Date.now()));
    const retry=(delay,onlyFree)=>{
      req.again=setTimeout(()=>{
        if(!current())return;
        forget97(f.key);
        if(cur?.f.key===f.key&&!cur.rec&&PREF.mark&&visible(PKEL)&&!pureAFK&&!paused){
          if(Date.now()+500>=deadline){ASKED[f.key]={error:'配队超时'};kick();return}
          askPlan(f,attempt+1,deadline,onlyFree);
        }
      },delay);
    };
    const finish=async result=>{
      if(!current()||req.done)return;
      req.done=true;
      if(!result?.ok){
        const code=result?.err,delay=attempt?6000:2000;
        if(attempt>=2||['paused','timeout','roster','owner','incomplete'].includes(code)||Date.now()+delay+500>=deadline)return fail(code);
        return retry(delay,available);
      }
      try{
        if(message.picker36){
          if(!visible(PKEL)||fightOf(PKEL)?.key!==f.key||PCP.ugOwner(SNAP)!==message.owner){forget97(f.key);kick();return}
        }else{DIRTY=true;await ensure()}
        if(!current())return;
        if(Date.now()>=deadline)return fail('timeout');
        if(cur?.f.key!==f.key){forget97(f.key);return}
        if(available&&result.owner===PCP.ugOwner(SNAP)&&result.team?.length===6&&new Set(result.team.map(String)).size===6){
          req.free={team:result.team,win:result.win,dealt:result.dealt};
        }
        if(!recOf(f)){
          if(!available&&f.k==='boss'&&Date.now()+1200<deadline)return retry(0,true);
          return fail('missing');
        }
        clearTimeout(req.timer);if(!req.free)forget97(f.key);sig='';kick();
      }catch(_){fail('missing')}
    };
    try{
      if(globalThis.browser)B.runtime.sendMessage(message).then(finish,()=>finish(null));
      else B.runtime.sendMessage(message,r=>finish(B.runtime.lastError?null:r));
    }catch(_){finish(null)}
  }

  // 有宝可梦在培育屋或地下通道时，首领有两个方案：方案一 等它回来（最强）/ 方案二 现在就能上（默认）
  let PLAN='b';stGet('pcpPlan').then(o=>{if(o.pcpPlan==='a'||o.pcpPlan==='b'){PLAN=o.pcpPlan;if(cur)cur.rec=recOf(cur.f)}});
  // 0.4.22-acc2：糖果工厂耗时（run.ms 为 1× 等效计时，按当前倍速 SPEED_PACE={4:2.5} 换算为现实分钟）
  function cfHudTime(t){if(!t||!(t.min>0))return '';const sp=(SNAP&&SNAP.training&&+SNAP.training.speed)>=4?2.5:1;const m=Math.round(t.gameMin!=null?t.gameMin/sp:t.min);return t.basis==='last'?` · 约 ${m} 分钟`:` · 估约 ${m} 分钟`}
  function recOf(f,eligible){if(f.waiting)return null;
    if(f.k==='pair')return PCC.dailyPair(SNAP,f.bid,f.locked);
    if(f.k==='world'){
      if(!worldStats||!SNAP||!SP)return null;
      const resting=new Set(f.capture?[]:(SNAP.wbUsed||[]).map(String)),team=[];
      const pool=[];
      for(const m of eligible||SNAP.mons){
        if(m.w&&m.w!=='box'||resting.has(String(m.u))||f.locked?.has(String(m.u)))continue;
        const stats=worldStats[m.i]||worldStats[SP[m.i]?.b];if(!stats)continue;
        const types=SP[m.i]?.t||[],power=Math.floor((Math.floor(2*Math.max(...stats)*m.l/100)+5)*(m.s?1.1:1)*1.15**(m.r||0));
        const score=f.capture?power*(types.includes('Fighting')?2:1)*(types.includes('Ghost')?0.6:1):power;
        pool.push({m,score,index:pool.length});
      }
      // Pop only enough candidates to form a legal team. Preserve the
      // original stable order even when many forms have equal power.
      const ahead=(a,b)=>a.score>b.score||a.score===b.score&&a.index<b.index;
      function down(i){
        const root=pool[i];
        for(let j=i*2+1;j<pool.length;j=i*2+1){
          if(j+1<pool.length&&ahead(pool[j+1],pool[j]))j++;
          if(!ahead(pool[j],root))break;
          pool[i]=pool[j];i=j;
        }
        pool[i]=root;
      }
      for(let i=(pool.length>>1)-1;i>=0;i--)down(i);
      while(pool.length&&team.length<6){
        const {m}=pool[0],last=pool.pop();
        if(PCC.canAdd(team,m,PCC.BOSSRULE.plain))team.push(m);
        if(pool.length){pool[0]=last;down(0)}
      }
      return team.length===6?{team:team.map(mon=>mon.u)}:null;
    }
    if(f.k==='candy'||f.k==='bloc'){const arg=f.k==='candy'?f.type:f.bid;if(!arg||!EVTP)return null;const l=EVTP['last|'+f.k+'|'+arg];const e=l&&EVTP[l.key];const r=e&&e.res;if(!r?.team||f.k==='bloc'&&r.taste!==f.taste||r.eventSignature!==PCP.eventSignature(SNAP,f.k))return null;
      const live=new Set(((SNAP&&SNAP.mons)||[]).filter(m=>!m.link89&&(!m.w||m.w==='box'||f.k==='bloc'&&m.w==='candy')).map(m=>String(m.u)));if(r.team.some(u=>!live.has(String(u))))return null;return {team:r.team,floor:r.avg,cal:r.cal||1,lo:r.lo,hi:r.hi,step:r.step,got:r.got,tastes:r.tastes||null,evt:f.k,full:r.full,time:r.time||null,rewards:r.rewards||null}}
    if(f.k==='boss'){
      const suffix=f.bid+'|6'+(f.elite?'|e':''),e=byTag('boss|'+suffix);

      const live=new Set(SNAP.mons.filter(m=>!m.w||m.w==='box').map(m=>String(m.u)));
      const ready=x=>x?.team?.length===6&&new Set(x.team.map(String)).size===6&&x.team.every(u=>live.has(String(u)));
      const free=ASKED[f.key]?.free;
      if(ready(free))return free;
      if(local36?.snap===SNAP)return null;
      if(!e||legend91.has(f.bid)&&e.res.roster91!==PCC.roster91(SNAP))return null;
      const backup=ready(e.res)||ready(e.res.alt)?null:byTag('bossAlt|'+suffix);
      const use=ready(e.res)?e.res:ready(e.res.alt)?e.res.alt:backup?.res;
      if(!ready(use))return null;
      const alt=use!==e.res;
      return {team:use.team,win:use.win,dealt:use.dealt,turns:use.trial?.turns,
        stale:!!(e.stale||use.quick||use.stale||backup?.stale||use===e.res.alt&&e.res.altQuick),
        two:alt,plan:alt?'b':'',full:alt?{team:e.res.team||[],win:e.res.win,dealt:e.res.dealt}:null};
    }
    const roster=f.roster=PCP.ugRoster(liveUgSnap216(SNAP)),bay=f.bay??roster.bayOf(f.b);
    if(!roster.canPick(f.b,bay))return null;
    if(ugPinned8){
      const r=ugPinned8.rows.find(x=>x.bay===bay&&x.b===f.b);
      return r&&ugPinned8.owner===PCP.ugOwner(SNAP)&&roster.valid(r.team,bay)?{...r,goal:ugPinned8.goal,day:1,order:r.number}:null;
    }
    const cached=byTag('ugday'),daily=roster.matches(ugShared8,'ugday')?ugShared8:roster.matches(cached,'ugday')?cached:localDayPlan;
    if(roster.matches(daily,'ugday')){
      const result=daily.res,index=result.plan.findIndex(item=>item.b===f.b&&(item.bay==null||item.bay===bay));
      const item=result.plan[index];
      if(result.route&&index<0)return null;
      if(item&&roster.valid(item.team,bay))return {goal:result.goal,value:item.value,team:item.team,floor:item.floor,range:item.range,day:1,order:item.number||index+1,start:item.start};
    }
    return null}
  // 描边层
  const layer=document.createElement('div');layer.setAttribute('data-pcp','mark');
  Object.assign(layer.style,{position:'fixed',left:'0',top:'0',width:'0',height:'0',zIndex:2147483600,pointerEvents:'none'});
  const css=document.createElement('style');css.setAttribute('data-pcp','mark-style');
  css.textContent=`[data-pcp=mark] .pm-box{position:fixed;box-sizing:border-box;border-radius:10px;pointer-events:none;border:3px solid #ff4fd8;box-shadow:0 0 0 2px #2a0a26,0 0 12px #ff4fd8cc;animation:pcpPulse 1.6s ease-in-out infinite}
[data-pcp=mark] .pm-box.in{border-color:#3dff8a;box-shadow:0 0 0 2px #06301a,0 0 10px #3dff8a99;animation:none}
[data-pcp=mark] .pm-n{position:absolute;left:-9px;top:-9px;width:22px;height:22px;border-radius:50%;background:#ff4fd8;color:#fff;font:800 13px/22px sans-serif;text-align:center;box-shadow:0 1px 4px #000a;border:2px solid #fff}
[data-pcp=mark] .pm-box.in .pm-n{background:#1fb866}
[data-pcp=mark] .pm-chip{position:fixed;max-width:min(560px,96vw);box-sizing:border-box;padding:6px 12px;border-radius:12px;background:linear-gradient(180deg,rgba(40,18,52,.96),rgba(22,12,34,.96));border:2px solid #ff4fd8;color:#fff;font:600 14px/1.45 sans-serif;box-shadow:0 3px 0 #0a0e1c,0 6px 16px #000b;pointer-events:none}
[data-pcp=mark] .pm-chip i{font-style:normal;color:#ffb3f1}
@keyframes pcpPulse{0%,100%{box-shadow:0 0 0 2px #2a0a26,0 0 6px #ff4fd899}50%{box-shadow:0 0 0 2px #2a0a26,0 0 16px #ff4fd8}}
@media (max-width:640px){[data-pcp=mark] .pm-chip{font-size:15px}}
[data-pcp=mark] .pm-chip{font:600 15px/1.4 sans-serif!important;padding:7px 10px!important;max-width:min(520px,calc(100vw - 12px))!important;z-index:5;overflow-wrap:anywhere}
[data-pcp=mark] .pm-chip .pm-r1{position:relative;display:block;min-height:32px;padding-right:64px;font-weight:800;font-size:16px;line-height:1.35;overflow-wrap:anywhere}
[data-pcp=mark] .pm-chip .pm-r{margin-top:5px;padding-top:5px;border-top:1px solid #ff4fd855;overflow-wrap:anywhere}
[data-pcp=mark] .pm-chip .pm-tg{pointer-events:auto;padding:4px 12px;border-radius:10px;border:2px solid #ffd666;background:#3a2a10;color:#ffd666;font:700 14px/1.3 sans-serif;cursor:pointer;touch-action:manipulation}
[data-pcp=mark] .pm-chip .pm-tg.on{background:#ffd666;color:#2a1a00}
[data-pcp=mark] .pm-chip .pm-min{position:absolute;right:0;top:0;margin:0;padding:4px 10px;min-height:30px;font-size:13px;line-height:1.2;white-space:nowrap;border-color:#ffb3f1;color:#ffb3f1;background:rgba(40,18,52,.92)}
[data-pcp=mark] .pm-chip .pm-seg{display:flex;flex-wrap:wrap;gap:6px}
[data-pcp=mark] .pm-chip .pm-miss{display:grid;grid-template-columns:1fr 1fr;gap:4px 8px}
[data-pcp=mark] .pm-chip .pm-m{display:flex;align-items:center;gap:4px;min-width:0}[data-pcp=mark] .pm-chip .pm-m>span{min-width:0;overflow-wrap:anywhere}[data-pcp=mark] .pm-chip .pm-m img{width:34px;height:34px;image-rendering:pixelated;flex:none}
[data-pcp=mark] .pm-chip .pm-m small{display:block;font-size:12px;line-height:1.25;color:#ffd6f5;font-weight:500}
[data-pcp=mark] .pm-chip .pm-m b{font-size:14px}
[data-pcp=mark] .pm-box{z-index:1}
[data-pcp=mark] .pm-chip .pm-p{font-size:13.5px}
[data-pcp=mark] .pm-chip .pm-sl{font-size:13.5px;color:#ffd666;font-weight:800;margin-bottom:3px}
[data-pcp=mark] .pm-chip .pm-bk{font-size:13.5px}[data-pcp=mark] .pm-chip .pm-bk b{color:#8ff0a4}
@media (max-width:430px),(max-height:480px){
[data-pcp=mark] .pm-chip{font:600 13.5px/1.35 sans-serif!important;padding:6px 8px!important;max-width:calc(100vw - 12px)!important}
[data-pcp=mark] .pm-chip .pm-r1{font-size:14.5px;min-height:30px;padding-right:58px}
[data-pcp=mark] .pm-chip .pm-min{padding:3px 9px;min-height:28px;font-size:12.5px}
[data-pcp=mark] .pm-chip .pm-r{margin-top:4px;padding-top:4px}
}
@media (max-width:340px){[data-pcp=mark] .pm-chip .pm-miss{grid-template-columns:1fr}}
body:has(#evt-pick.open,#modal-root.open) ~ [data-pcp=minbar],body:has(#modal-root.open) [data-pcp=minbar]{display:none!important}
[data-pcp=bosstip]{position:fixed;left:50%;transform:translateX(-50%);z-index:2147483601;width:min(420px,94vw);box-sizing:border-box;padding:10px 40px 10px 14px;border-radius:14px;
 background:linear-gradient(180deg,#2c3a70,#1b2548);border:2px solid #ffd666;color:#fff;font:15px/1.5 sans-serif;box-shadow:0 3px 0 #0a0e1c,0 8px 22px #000c}
[data-pcp=bosstip] b.t{display:block;font-size:16px;color:#ffd666;margin-bottom:2px}[data-pcp=bosstip] .w{font-size:17px;font-weight:800}[data-pcp=bosstip] .w em{font-style:normal;color:#8ff0a4}
[data-pcp=bosstip] small{display:block;opacity:.85;font-size:13px;margin-top:3px}
[data-pcp=bosstip] button{position:absolute;top:6px;right:6px;border:0;background:#ffffff18;color:#fff;font:bold 16px sans-serif;border-radius:8px;width:30px;height:30px;cursor:pointer}`;
  document.documentElement.append(css,layer);
  let pool=[],chip=null,cur=null,sig='',raf=0;
  const box=i=>{if(!pool[i]){const d=document.createElement('div');d.className='pm-box';const n=document.createElement('span');n.className='pm-n';d.appendChild(n);layer.appendChild(d);pool[i]=d}return pool[i]};
  const clipOf=el=>{let r={l:0,t:0,r:innerWidth,b:innerHeight};let n=el.parentElement;while(n&&n!==document.body){const cs=getComputedStyle(n);if(/(auto|scroll|hidden)/.test(cs.overflowY+cs.overflowX)){const q=n.getBoundingClientRect();r={l:Math.max(r.l,q.left),t:Math.max(r.t,q.top),r:Math.min(r.r,q.right),b:Math.min(r.b,q.bottom)}}n=n.parentElement}return r};
  function paint(pk){if(!cur||(!cur.rec&&cur.f.k!=='ug')){pool.forEach(d=>d.style.display='none');return}
    const team=(cur.rec?.team||[]).slice(0,cur.f.k==='ug'?3:cur.f.k==='bloc'?10:cur.f.k==='pair'?2:6);let k=0;const inT=new Set([...pk.querySelectorAll('#evt-team .slot[data-uid]')].map(e=>String(e.dataset.uid)));
    team.forEach((u,i)=>{for(const el of pk.querySelectorAll(`#evt-team .slot[data-uid="${CSS.escape(String(u))}"],#evt-pc .pc-cell[data-uid="${CSS.escape(String(u))}"]`)){
      const r=el.getBoundingClientRect();if(!r.width)continue;const c=clipOf(el);const L=Math.max(r.left,c.l),T=Math.max(r.top,c.t),R=Math.min(r.right,c.r),Bt=Math.min(r.bottom,c.b);if(R-L<8||Bt-T<8)continue;
      const d=box(k++);d.style.display='block';d.classList.toggle('in',el.matches('.slot')||inT.has(String(u)));Object.assign(d.style,{left:(L-2)+'px',top:(T-2)+'px',width:(R-L+4)+'px',height:(Bt-T+4)+'px'});d.firstChild.textContent=i+1}});
    for(let j=k;j<pool.length;j++)pool[j].style.display='none';
    if(chip){const dlg=pk.querySelector('.evt-pick')||pk;const q=dlg.getBoundingClientRect();const h=chip.offsetHeight||40;let top=q.top-h-6;if(top<4){const below=q.bottom+6;top=(below+h<=innerHeight-4&&below+h<innerHeight-138)?below:4}
      chip.style.top=top+'px';chip.style.left=Math.max(4,Math.min(innerWidth-chip.offsetWidth-4,q.left+(q.width-chip.offsetWidth)/2))+'px';
    }}
  function setChip(html){if(!html){if(chip){chip.remove();chip=null}return}if(!chip){chip=document.createElement('div');chip.className='pm-chip';layer.appendChild(chip)}if(chip.innerHTML!==html)chip.innerHTML=html}
  // 游戏内推荐面板（0.2.9）：几行几块，字大一点；可收起；只显示，不替玩家点任何东西
  let HUDMIN=false;stGet('pcpHudMin').then(o=>{HUDMIN=!!o.pcpHudMin});
  const SPR=(id,sh)=>'https://pokecatch-online.app/assets/pokemon/'+(sh?'shiny/':'')+id+'.png';
  const bjHM=t=>{try{return PCR.HM(t)}catch(e){return ''}};
  function busyNow(){const B=new Map();for(const m of (SNAP&&SNAP.mons)||[]){const w=m.w||'box';if(w==='pension')B.set(String(m.u),{where:'pension'});else if(w!=='box'&&!/^under\d+$/.test(w))B.set(String(m.u),{where:w});else if(/^under\d+$/.test(w)){const sl=((SNAP.under&&SNAP.under.slots)||[])[+w.slice(5)]||{};B.set(String(m.u),{where:'under',back:sl.end||null})}}return B}
  function whyMiss(u,f=cur?.f){
    if(f?.k==='ug'){const roster=f.roster||PCP.ugRoster(liveUgSnap216(SNAP));return roster.reason(u,f.bay??roster.bayOf(f.b))||'在电脑里'}
    const m=monOf(u);if(!m)return '存档里找不到';const w=m.w||'box';if(w==='candy')return '在糖果工厂';if(w!=='box'&&w!=='pension'&&!/^under\d+$/.test(w))return '外出中';if(w==='pension')return '在培育屋';
    if(/^under\d+$/.test(w)){const sl=((SNAP.under&&SNAP.under.slots)||[])[+w.slice(5)]||{};return '在地下通道'+(sl.end?' · '+bjHM(sl.end)+' 回来':'')}return '在电脑里'}
  onWin('pcp-afk',()=>{if(pureAFK)clearMarks();else kick()});
  onWin('pcp-economy110',()=>{if(economy110)clearMarks();else kick()});
  onWin('pcp-reserve216',()=>{if(cur?.f.k==='ug'){sig='';kick()}});
  onWin('pcp-ug-shared8',()=>{if(cur?.f.k==='ug'){sig='';kick()}});
  // The picker is also reachable without expanding the day planner.
  // It owns at most one live worker, never a send action.
  let task161=null;
  const cache161=new Map();
  function stop161(){
    if(!task161)return;
    clearTimeout(task161.timer);task161.worker?.terminate();task161=null;
  }
  const locks161=pk=>new Set([...pk.querySelectorAll('#evt-pc .evt-lock[data-uid]')].map(e=>e.dataset.uid));
  function solve161(pk){
    const f=cur.f,r=f.roster,bay=f.bay??r?.bayOf(f.b);
    const wait=(text,detail='',retry=false)=>{
      cur.rec=null;f.note161=text;f.detail161=detail;f.retry161=retry;
      stop161();
    };
    if(!SNAP||!r?.current||saveApplied!==saveSequence||!PCP.ugOwner(SNAP))
      return wait('等今日存档同步','请先打开地下通道，读取今天的队伍和出发次数。',true);
    if(!r.runs)return wait('今日出发次数已用完');
    if(!Number.isInteger(bay))return wait('正在确认队伍编号','同一主题有多支队伍，等待游戏显示队号。',true);
    if(!r.canPick(f.b,bay))return wait('队伍或主题已变化','请核对这支队伍是否已出发，等游戏保存后重试。',true);
    if(opening?.running&&opening.picker===pk)return;
    const locked=locks161(pk);
    const valid=rec=>rec&&r.valid(rec.team,bay)&&!rec.team.some(u=>locked.has(String(u)));
    if(!cur.rec?.solo161&&valid(cur.rec)){stop161();return}
    const start=Number(document.querySelector('#ug-root .ug-bay[data-bay="'+bay+'"] select[data-ug-from]')?.value||1);
    const stamp=r.stamp(),owner=PCP.ugOwner(SNAP);
    const key=JSON.stringify([owner,stamp,bay,f.b,start,[...locked].sort()]);
    const old=cache161.get(key);
    if(old&&Date.now()>=old.at&&Date.now()-old.at<1800000&&valid(old.rec)){
      stop161();cur.rec=old.rec;return;
    }
    cur.rec=null;
    const available=r.available(bay),count=available.reduce((n,m)=>n+(!locked.has(String(m.u))?1:0),0);
    if(count<3){
      const reasons=new Map();
      for(const m of r.byUid.values()){
        const why=r.reason(m.u,bay)||(locked.has(String(m.u))?'游戏锁定':'');
        if(why)reasons.set(why,(reasons.get(why)||0)+1);
      }
      return wait('可用 '+count+'/3，缺 '+(3-count)+' 只',[...reasons].sort((a,b)=>b[1]-a[1]).slice(0,4).map(([k,n])=>k+' '+n+' 只').join(' · '),true);
    }
    if(task161?.key===key){
      f.note161=task161.note;f.detail161=task161.detail;f.retry161=task161.failed;return;
    }
    stop161();
    const task=task161={key,note:'正在配第 '+(bay+1)+' 队',detail:'本队可选 '+count+' 只，正在核对三人组合。'};
    f.note161=task.note;f.detail161=task.detail;f.retry161=false;
    const fail=note=>{
      if(task161!==task||task.failed)return;
      task.failed=true;task.note=note;task.detail='本队可选 '+count+' 只。请检查形态限制和游戏筛选。';
      clearTimeout(task.timer);task.worker?.terminate();task.worker=null;kick();
    };
    const deadline=Date.now()+12000;
    task.timer=setTimeout(()=>fail('本队计算超时'),12000);
    const snap=liveUgSnap216(SNAP),job={k:'ugPicker',b:f.b,bay,start,locked:[...locked]};
    createPCPWorker('worker.js').then(worker=>{
      if(task161!==task||task.failed){worker.terminate();return}
      task.worker=worker;
      worker.onerror=worker.onmessageerror=()=>fail('配队资料加载失败');
      worker.onmessage=({data})=>{
        if(task161!==task||task.failed)return;
        if(data.t==='fail')return fail('配队资料加载失败');
        if(data.t!=='done')return;
        const rec=data.res;
        if(rec?.none)return fail('没有符合规则的三人组合');
        if(rec?.ugSig!==stamp||rec.bay!==bay||rec.b!==f.b||!valid(rec))return fail('配队结果未通过核对');
        if(cache161.size>=16)cache161.delete(cache161.keys().next().value);
        cache161.set(key,{at:Date.now(),rec});
        stop161();kick();
      };
      worker.postMessage({t:'run',id:1,gen:1,deadline,base:B.runtime.getURL('data/'),snap,
        ver:B.runtime.getManifest().version,jobs:[{tag:'ugPicker',job}]});
    }).catch(()=>fail('配队线程启动失败'));
  }
  function bossPct(x){x=Number(x)||0;if(x>=1)return '100%';if(x<=0)return '0%';const y=x*100;return y<0.00005?'<0.0001%':y>=99.99995?'>99.9999%':(Math.round(y*10000)/10000)+'%'}
  let duel91=null;
  function stopDuel91(){
    if(!duel91)return;
    clearTimeout(duel91.timer);duel91.worker?.terminate();duel91=null;
  }
  const duelKey91=(f,rec,ids)=>JSON.stringify([f.key,PCC.roster91(SNAP),rec.team.map(String),ids]);
  function compareRow91(f,rec,inT){
    if(f.k!=='boss'||!f.mega||rec.stale||inT.size!==6||opening?.running)return '';
    const ids=[...inT];
    if(rec.team.every(u=>inT.has(String(u))))return '';
    const task=duel91?.key===duelKey91(f,rec,ids)?duel91:null;
    if(task?.result){
      const r=task.result;
      return '<div class="pm-r">当前队 <b>'+bossPct(r.current)+'</b>　候选队 <b>'+bossPct(r.plan)+'</b> · 各 4000 场</div>';
    }
    if(task&&!task.error)return '<div class="pm-r">正在对比两队…</div>';
    return '<button class="pm-tg" data-duel91="1">'+(task?'重试对比':'对比当前队')+'</button>';
  }
  async function startDuel91(){
    const pk=PKEL,{f,rec}=cur;
    if(!pk||!rec||rec.stale||!f.mega||opening?.running||!visible(pk))return;
    const ids=[...pk.querySelectorAll('#evt-team .slot[data-uid]')].map(e=>String(e.dataset.uid));
    if(new Set(ids).size!==6||ids.length!==6)return;
    stopDuel91();clearTimeout(tipT);hideTip();
    const task=duel91={key:duelKey91(f,rec,ids)},snap=SNAP;
    const key94=sim94.key('duel',snap,f.bid,ids.concat(rec.team),[f.elite,ids.length]);
    const done=result=>{
      if(task!==duel91)return;
      clearTimeout(task.timer);task.worker?.terminate();task.worker=null;
      if(Number.isFinite(result?.current)&&Number.isFinite(result?.plan))sim94.put(key94,result);
      task.result=result;task.error=!result;kick();
    };
    const old94=sim94.get(key94);
    if(old94&&Number.isFinite(old94.current)&&Number.isFinite(old94.plan)){task.result=old94;kick();return}
    task.timer=setTimeout(()=>done(null),15000);kick();
    try{
      const worker=await createPCPWorker('worker.js');
      if(task!==duel91||task.error){worker.terminate();return}
      task.worker=worker;
      worker.onerror=worker.onmessageerror=()=>done(null);
      worker.onmessage=e=>{if(e.data.t!=='prog')done(e.data.result)};
      worker.postMessage({t:'compare91',base:B.runtime.getURL('data/'),snap,bid:f.bid,current:ids,plan:rec.team});
    }catch(_){done(null)}
  }
  function chipHtml(pk){const f=cur.f,rec=cur.rec;const tg=`<button class="pm-tg pm-min" data-pcp-min="1">${HUDMIN?'展开':'收起'}</button>`;
    if(f.k==='world')return (f.capture?'阿尔宙斯捕获 · 按攻值和属性估排':'阿尔宙斯护盾 · 排除已出战成员')+(rec?' · 6 只':' · 等待可用队伍')+tg;
    if(!rec){
      const retry97='<button type="button" class="pm-tg" data-retry97="1">重试</button>';
      if(cur.rebuildFailed)return '无法配齐可用队员'+tg;
      if(f.k==='pair'&&pairFailed97)return '双人团战资料加载失败'+retry97;
      if(f.k==='boss'&&f.waiting)return (bossWait35?.tries>=4?(saveBusy?'存档处理较慢，完成后自动配队':'未读到完整存档，请重试'):'正在同步存档')+retry97;
      if(f.k==='pair')return f.waiting?'正在计算两只出战成员':'可用队员不足两只';
      if(f.k==='bloc'&&!f.bid)return `<div class="pm-r1">宝可方块 · 未读到今日首领 ${retry97}</div>`;
      if(f.k==='candy'&&!f.type)return `<div class="pm-r1">🍬 糖果工厂${tg}</div>${HUDMIN?'':`<div class="pm-r">今天的属性还没读到</div>`}`;
      if(f.k==='ug')return `<div class="pm-r1" role="status">${esc(f.label)} · ${esc(f.note161||'等待队伍确认')}${f.retry161?retry97:''}${tg}</div>${HUDMIN||!f.detail161?'':`<div class="pm-r">${esc(f.detail161)}</div>`}`;
      if(ASKED[f.key]?.error)return `<div class="pm-r1">${esc(f.label)} · ${esc(ASKED[f.key].error)}${retry97}</div>`;
      if(f.k==='boss')return '<div class="pm-r1">'+esc(f.label)+' · 正在计算配队'+tg+'</div><progress aria-label="正在计算配队" style="display:block;width:100%;height:8px"></progress>';
      return `<div class="pm-r1">🎯 正在后台计算这一场的配队${tg}</div>${HUDMIN?'':`<div class="pm-r">${f.k==='candy'||f.k==='bloc'?'手机上大约要几秒，算好会自动标出推荐队伍':'算好后会自动标出推荐队伍'}</div>`}`}
    const n=f.k==='ug'?3:f.k==='bloc'?10:f.k==='pair'?2:6;const team=rec.team.slice(0,n);const inT=new Set([...pk.querySelectorAll('#evt-team .slot[data-uid]')].map(e=>String(e.dataset.uid)));
    const have=team.filter(u=>inT.has(String(u))).length;const miss=team.filter(u=>!inT.has(String(u)));
    const TZH={normal:'一般',fire:'火',water:'水',grass:'草',electric:'电',ice:'冰',fighting:'格斗',poison:'毒',ground:'地面',flying:'飞行',psychic:'超能力',bug:'虫',rock:'岩石',ghost:'幽灵',dragon:'龙',dark:'恶',steel:'钢',fairy:'妖精'};
    const foe=f.k==='ug'?esc(NB[f.b]):f.k==='candy'?'糖果工厂 · 今日'+esc(TZH[f.type]||f.type)+'属性':f.k==='bloc'?'方块首领 '+esc((SP&&SP[f.bid]&&SP[f.bid].n)||'')+' · 推荐 10 只':esc((SP&&SP[f.bid]&&SP[f.bid].n)||'首领');
    const compared91=duel91?.result&&f.k==='boss'&&have!==team.length;
    const res=f.k==='pair'?'自选 2 只 · 盟友另计':f.k==='candy'?`收益优先 · 特大约 ${rec.rewards?.['exp-candy-big']??'—'} · 神奇约 ${rec.rewards?.['rare-candy']??'—'} · 模拟 <b>${rec.lo}–${rec.hi}</b> 层 · ${PCP.eventDaily(SNAP,"candy").text.replace("糖果工厂","")}${cfHudTime(rec.time)}`:f.k==='bloc'?`约打到 <b>${esc((()=>{const bd=window.__pcpBlocDay&&window.__pcpBlocDay();const t=bd&&bd.taste&&rec.tastes&&rec.tastes[bd.taste];return t?t.step:(rec.step||'')})())}</b>`:f.k==='ug'?`${rec.goal?PCP.ugGoals[rec.goal]+' '+PCP.ugAmount(rec.goal,rec.value)+' · ':''}${rec.start||1} 层起 · ${rec.range?'约 <b>'+rec.range.join('–')+'</b> 层（80%）':'平均到第 '+Math.min(1000,Math.round(rec.floor||0)+1)+' 层'}`:compared91&&!HUDMIN?'两队对比':`${have===team.length?"本队":"推荐队"}胜率 <b>${bossPct(rec.win)}</b>${rec.turns&&!rec.stale?' · '+rec.turns.toFixed(1)+' 回合':''}`;
    let h=`<div class="pm-r1">${have===team.length?'✅':'🎯'} ${foe}${rec.order?' · 第 '+rec.order+' 个派出':''}${f.elite?' · 精英':''} · ${res}${tg}</div>`;
    if(f.k==='ug'&&HUDMIN&&miss.length)h+='<div class="pm-r">'+team.map(u=>esc(nameOf(u))).join(' · ')+'</div>';
    if(HUDMIN)return h;
    if(f.k==='boss'&&legend91.has(f.bid)&&!rec.two&&!rec.full&&!rec.stale){
      if(!miss.length)return h;
      return h+compareRow91(f,rec,inT)+'<div class="pm-r">'+have+'/6 · 候选 '+miss.map(u=>esc(nameOf(u))+(monOf(u)?.r?' '+Number(monOf(u).r)+'阶':'')).join('、')+'</div>';
    }
    if(!rec.two||!rec.full)h+=compareRow91(f,rec,inT);
    if(rec.two&&rec.full){const B=busyNow();const busy=rec.full.team.filter(u=>B.has(String(u)));const FS=new Set(rec.full.team.map(String));const subs=team.filter(u=>!FS.has(String(u)));
      const pc=x=>f.k==='boss'?bossPct(x):((x||0)<=0?'0%':x<0.01?'不到 1%':Math.round(x*100)+'%');const wd=p=>((p.win||0)>0?`${f.k==='boss'?'模拟胜率':'胜率'} ${pc(p.win)}`:`平均打掉 ${Math.round((p.dealt||0)*100)}% 血`);
      const nm2=u=>{const m=monOf(u);const b=B.get(String(u));const t=b&&b.where==='candy'?'（糖果工厂）':b&&b.where!=='under'&&b.where!=='pension'?'（外出中）':b&&b.where==='under'&&b.back?' '+bjHM(b.back):b&&b.where==='pension'?'（培育屋）':'';return esc(nameOf(u))+t};
      h=`<div class="pm-r1">${have===team.length?'✅':'🎯'} ${foe}${f.elite?' · 精英':''} · 现在就能上 · ${res}${tg}</div>`;
      if(HUDMIN)return h;
      h+=compareRow91(f,rec,inT);
      h+=`<div class="pm-r pm-si"><div class="pm-sl">🅱️ 现在替补上：</div><div class="pm-miss">${subs.map(u=>{const m=monOf(u);return `<span class="pm-m">${m?`<img src="${SPR(m.i,!!m.s)}" alt="">`:''}<span><b>${esc(nameOf(u))}</b><small>${inT.has(String(u))?'已在队':'现在就能上'}</small></span></span>`}).join('')||'<small>不用换</small>'}</div></div>`;
      h+=`<div class="pm-r pm-bk">🅰️ 等 ${busy.map(nm2).join('、')} 回来：${wd(rec)} → <b>${pc(rec.full.win)}</b>${(rec.full.win||0)<=0&&(rec.win||0)<=0?`（打掉的血 ${Math.round((rec.dealt||0)*100)}% → ${Math.round((rec.full.dealt||0)*100)}%）`:''}</div>`;
      h+=`<div class="pm-r pm-p">已在队 <b>${have}/${team.length}</b>${have<team.length?' · <i>粉框</i>是现在就能上的队':' · 就是现在能上的队'}${rec.stale?' · 按上次读档算的':''}</div>`;
      return h}
    if(rec.evt&&rec.full){const B=busyNow(),busy=rec.full.team.filter(u=>B.has(String(u)));if(busy.length)h+=`<div class="pm-r pm-bk">更优主力：${busy.map(u=>esc(nameOf(u))+' '+esc(whyMiss(u))).join('、')}</div>`}
    if(miss.length)h+=`<div class="pm-r pm-miss">${miss.map(u=>{const m=monOf(u);
      const other=m&&[...inT].map(monOf).find(v=>v&&v.i===m.i&&!!v.s!==!!m.s);
      const who=other?(m.s?'普通换闪光':'闪光换普通'):whyMiss(u);
      return `<span class="pm-m">${m?`<img src="${SPR(m.i,!!m.s)}" alt="">`:''}<span><b>${m?.s?'✨ ':''}${esc(nameOf(u))}</b><small>${esc(who)}</small></span></span>`}).join('')}</div>`;
    h+=`<div class="pm-r pm-p">已在队 <b>${have}/${team.length}</b>${have<team.length?' · <i>粉框</i>还没放进队，绿框已在队':' · 就是推荐的队伍'}${rec.stale?' · 按上次读档算的':''}</div>`;
    return h}
  // 玩家自己点「换成方案一/二」：只换粉框标的队伍，不替玩家点游戏里的任何东西
  const tgStop=e=>{if(dead())return;const b=e.target&&e.target.closest&&e.target.closest('[data-pcp-tg],[data-pcp-min],[data-pcp-resume],[data-duel91],[data-movejump94],[data-retry97]');if(!b)return;e.stopPropagation();
    if(e.type!=='click'||!cur)return;e.preventDefault();
    if(b.dataset.retry97&&e.isTrusted){
      if(cur.f.k==='bloc')program8(true);
      if(cur.f.k==='boss'&&cur.f.waiting){
        resetWait35();
        if(!readBoss36(PKEL,cur.f.bid)&&!saveBusy&&!snapshot20())offerSave('pick',true);
        kick();return;
      }
      if(cur.f.k==='ug')stop161();
      forget97(cur.f.key);pairFailed97=false;sig='';DIRTY=true;offerSave('pick',true);kick();return;
    }
    if(b.dataset.movejump94&&e.isTrusted){
      const ids=[...PKEL.querySelectorAll('#evt-team > .slot[data-uid]')].map(x=>x.dataset.uid);
      if(ids.length===6&&new Set(ids).size===6){
        window.__pcpOpenJump='raids:skills-'+encodeURIComponent(JSON.stringify([cur.f.bid,ids]));window.__pcpOpen?.(true);
      }return;
    }
    if(b.dataset.duel91){if(e.isTrusted)startDuel91();return}
    if(b.dataset.pcpResume==='retry'&&e.isTrusted&&cur.rebuildFailed){
      cur.rebuildFailed=false;cur.rec=cur.retryRec;cur.retryRec=null;delete ASKED[cur.f.key];kick();return;
    }
    if(b.dataset.pcpResume){
      const s=opening;
      if(e.isTrusted&&s&&!s.running&&s.picker===PKEL&&visible(PKEL)&&!paused&&!pureAFK&&
          (!s.key||s.key===cur.f.key)&&fightOf(PKEL)?.key===cur.f.key){
        s.done=false;s.cancelled=false;s.message='';s.manual91=true;kick();
      }
      return;
    }
    if(b.dataset.pcpMin){if(duel91&&!duel91.result)stopDuel91();HUDMIN=!HUDMIN;stSet({pcpHudMin:HUDMIN});teamSig=null;kick();return}const v=b.dataset.pcpTg;PLAN=(v==='a'||v==='b')?v:(PLAN==='a'?'b':'a');stSet({pcpPlan:PLAN});cur.rec=recOf(cur.f);teamSig=null;hideTip();tipKey='';kick()};
  for(const t of ['pointerdown','mousedown','touchstart','click'])document.addEventListener(t,tgStop,true);
  // 首领战换人小提示：每一场、同一支队伍只弹一次
  let tipEl=null,tipKey='',tipBusy=false,SEEN=null;stGet('pcpBossTip').then(o=>{SEEN=o.pcpBossTip||{}});
  function hideTip(){if(tipEl){tipEl.remove();tipEl=null}}
  // Compare estimates only when the recommended and current modes match.
  function bossTipMode(snap,f,rec){
    if(rec&&rec.stale)return {allow:false,mode:null};
    const live=snap&&snap.cur;
    if(!live||String(live.foe)!==String(f.bid))return {allow:true,mode:null};
    if(f.mega||!Array.isArray(snap.dexCaught)||!/^\d+$/.test(String(live.zone)))return {allow:false,mode:null};
    const tier=+live.elite,chroma=+live.chroma||0;
    if(!Number.isInteger(tier)||tier<0||tier>5||![0,1,2].includes(chroma))return {allow:false,mode:null};
    const caught=snap.dexCaught.some(id=>+id===+live.zone);
    let expected=0,expectedChroma=false;
    if(f.elite){if(!caught)return {allow:false,mode:null};const e=(snap.elite||{})[live.zone]||{};const best=+((e.r&&e.r.t!=null)?e.r.t:e.t)||0;expected=Math.min(5,best+1);expectedChroma=best>=5}
    else if(caught)return {allow:false,mode:null};
    if(tier!==expected||!!chroma!==expectedChroma)return {allow:false,mode:null};
    return {allow:true,mode:{elite:tier,chroma}};
  }
  async function bossTip(pk){if(globalThis.__pcpEconomy110?.()||!PREF.bossTip||!cur||duel91||cur.f.k!=='boss'||!cur.rec||!SEEN)return;const rec=cur.rec;
    const now=[...pk.querySelectorAll('#evt-team .slot[data-uid]')].map(e=>String(e.dataset.uid));const day=new Date().toLocaleDateString('en-CA',{timeZone:'Asia/Shanghai'});const key=cur.f.key+'|'+day;// 每一场每天只弹一次
    if(SEEN[key]||tipBusy)return;tipBusy=true;try{const want=rec.team.map(String);if(want.length&&want.every(u=>now.includes(u))&&now.length<=want.length)return;
    const sameMode=bossTipMode(SNAP,cur.f,rec);if(!sameMode.allow)return;const mode=sameMode.mode;
    const ev=await new Promise(resolve=>{
      const cancel=control20.deadline(15000,()=>resolve(null));
      const finish=x=>{cancel();resolve(x)};
      const msg={pcp:'bossEval',bid:cur.f.bid,uids:now,mode};
      try{
        if(globalThis.browser)B.runtime.sendMessage(msg).then(finish,()=>finish(null));
        else B.runtime.sendMessage(msg,x=>finish(B.runtime.lastError?null:x));
      }catch(_){finish(null)}
    });
    if(duel91||!ev||ev.err||!document.querySelector('#evt-pick.open')||!cur||cur.f.key+'|'+day!==key)return;
    const w0=ev.win||0,w1=rec.win||0;const better=w1-w0>=0.02||(w1<0.02&&w0<0.02&&(rec.dealt||0)>(ev.dealt||0)*1.1);if(!better)return;
    const add=want.filter(u=>!now.includes(u)).map(nameOf),out=now.filter(u=>!want.includes(u)).map(nameOf);
    const pc=bossPct;
    SEEN[key]=Date.now();const ks=Object.keys(SEEN);if(ks.length>200)for(const k of ks.slice(0,ks.length-200))delete SEEN[k];stSet({pcpBossTip:SEEN});
    hideTip();tipEl=document.createElement('div');tipEl.setAttribute('data-pcp','bosstip');
    tipEl.innerHTML=`<b class="t">💡 这一场的队伍还能更好</b><div class="w">${now.length?'照规划器推荐的换':'照规划器推荐的选'}，模拟胜率 ${pc(w0)} → <em>${pc(w1)}</em></div>`+
      (add.length?`<small>换进：${esc(add.join('、'))}${out.length?`；换下：${esc(out.join('、'))}`:''}</small>`:'')+
      (w1-w0<0.02?`<small>胜率都很低，但推荐的队平均多打掉首领 ${Math.round(((rec.dealt||0)-(ev.dealt||0))*100)}% 的血</small>`:'')+`<small>粉框标出的就是要换进的。手动调整后不会再次替换。</small>`;
    const x=document.createElement('button');x.textContent='✕';x.title='关掉这条提示';x.addEventListener('click',e=>{e.stopPropagation();hideTip()});tipEl.appendChild(x);
    document.documentElement.appendChild(tipEl);placeTip(pk);try{tipEl.animate([{opacity:0,transform:'translate(-50%,8px)'},{opacity:1,transform:'translate(-50%,0)'}],{duration:220,easing:'ease-out'})}catch(e){}}finally{tipBusy=false}}
  // 提示放在电脑格子列表的上沿（那里只是宝可梦列表，不压住标题、关闭键和出发键）
  function placeTip(pk){if(!tipEl)return;const g=pk.querySelector('#evt-pc')||pk.querySelector('.evt-pick')||pk;const q=g.getBoundingClientRect();const h=tipEl.offsetHeight;let top=q.top+6;if(top+h>innerHeight-6)top=Math.max(6,innerHeight-h-6);tipEl.style.top=Math.max(6,top)+'px'}
  let lastOpen=false,tipT=0,teamSig=null,PKEL=null,perfT=0;
  // Each phase has its own opt-out. Re-enabling affects the next opening only.
  function worldTarget216(pk){
    const head=pk.querySelector('#evt-pick-head');
    if(!head)return '';
    const img=head.querySelector('.evt-leg img[data-id]');
    if(img&&img.dataset.id!=='493')return '';
    return head.querySelector('.wb-leg')?'wb':img?'zone:493':'';
  }
  function worldContext216(pk,session){
    return !!(session?.world216&&session===opening&&session.picker===pk&&pk===PKEL&&
      session.target===worldTarget216(pk)&&session.world216.owner&&session.world216.owner===PCP.ugOwner(SNAP)&&
      session.world216.day===PCP.ugDate()&&pk.querySelectorAll('#evt-team > .slot').length===6);
  }
  function worldBlocked216(pk,session){
    if(conflict103())return conflictMsg103;
    if(!worldContext216(pk,session))return '账号、日期或阶段已变化，请重新打开编队';
    if(paused||pureAFK||dead()||!visible(pk)||navigator.onLine===false||document.querySelector('#modal-root.open')||window.__pcpFlow108?.blocked())return '请回到游戏前台并完成同步';
    if(!snapshot20()||rawSave()!==saveRaw)return '等待队伍同步';
    if(!tabOwner.tick())return '其他标签页正在控制游戏';
    return '';
  }
  function cancelWorld216(session,message){
    session.cancelled=true;session.done=true;session.message=message;
    session.painted20=false;
    const panel=session.world216?.panel||session.event216?.panel;
    if(panel)panel.querySelector('[role=status]').textContent=message;
  }
  // Bind an open dialog to its initial foe and phase. A late save or
  // a different regional pair must never inherit a pending gesture.
  function bossTarget216(session,f){
    return 'zone:'+(session.zone>9000000?9000000+f.bid:PCC.bossZone(f.bid));
  }
  function bindBossPanel216(pk,f){
    const s=opening;
    if(!s||s.picker!==pk||s.event216||s.world216||f?.k!=='boss'||f.waiting||!SNAP||
       s.target!==bossTarget216(s,f))return;
    const owner=PCP.ugOwner(SNAP);
    if(!owner||s.ownerAtOpen&&s.ownerAtOpen!==owner){s.cancelled=s.done=true;return}
    const key='pcp-team216-'+owner+'-'+s.target;
    let auto=false;
    try{auto=localStorage.getItem(key)!=='0'}catch(_){}
    s.event216={owner,key,kind:'boss',size:6,bid:f.bid,tag:f.tag,stage:f.stage,day:PCP.ugDate(),auto};
  }
  function eventSnap216(ctx){
    const raw=rawSave();
    if(ctx?.kind==='boss'&&local36?.raw===raw&&local36?.pk===PKEL&&local36.bid===ctx.bid)return local36.snap;
    return raw===saveRaw?snapshot20():null;
  }
  function sameEvent216(session,f){
    const ctx=session?.event216;
    if(!ctx||!f||f.k!==ctx.kind)return false;
    if(f.k==='boss')return !f.waiting&&f.bid===ctx.bid&&f.tag===ctx.tag&&f.stage===ctx.stage&&session.target===bossTarget216(session,f);
    if(f.k!=='pair')return true;
    if(!f.bid||session.target!==f.target||!/^(raid|fete15):[a-z]+$/.test(f.target))return false;
    ctx.bid??=f.bid;
    return ctx.bid===f.bid;
  }
  function eventBlocked216(pk,session,f,drag=false){
    const ctx=session?.event216;
    if(!ctx||session!==opening||pk!==PKEL||pk!==session.picker||!visible(pk)||!sameEvent216(session,f)||
       !ctx.owner||ctx.owner!==PCP.ugOwner(SNAP)||ctx.day!==PCP.ugDate()||
       pk.querySelectorAll('#evt-team > .slot').length!==ctx.size||!PREF.mark)return '账号、日期或队伍已变化，请重新打开编队';
    if(conflict103())return conflictMsg103;
    if(dead()||paused||pureAFK||document.hidden||navigator.onLine===false||document.querySelector('#modal-root.open')||
       window.__pcpFlow108?.blocked()||!tabOwner.tick())return '请恢复前台同步或处理弹窗';
    if(!drag&&!eventSnap216(ctx))return '等待队伍同步';
    const team=cur?.rec?.team;
    if(ctx.kind==='pair'&&!team&&!f.waiting)return '可用成员不足两只，请核对锁定或派遣';
    if(!team||team.length!==ctx.size||new Set(team.map(String)).size!==ctx.size||cur.rec.stale||cur.rec.quick)return '等待完整推荐';
    const locks=locks161(pk);
    if(team.some(u=>locks.has(String(u))))return '存在锁定队员，未换队';
    return '';
  }
  function renderEvent216(pk,f){
    const session=opening,ctx=session?.event216,head=pk.querySelector('#evt-pick-head');
    if(!ctx||session.picker!==pk||!head||!PREF.mark||!sameEvent216(session,f)){
      pk.querySelector('[data-pcp=event216]')?.remove();
      if(ctx?.panel&&session.picker===pk&&!session.cancelled)cancelWorld216(session,'页面已变化，停止换队');
      return;
    }
    let panel=ctx.panel;
    if(!panel?.isConnected||panel.previousElementSibling!==head){
      panel?.remove();pk.querySelector('[data-pcp=event216]')?.remove();
      panel=ctx.panel=document.createElement('section');
      panel.dataset.pcp='event216';
      panel.style.cssText='box-sizing:border-box;min-width:0;max-width:100%;padding:5px 8px;background:#17283c;color:#edf5ff;font:13px/1.45 system-ui;overflow-wrap:anywhere;border-radius:9px';
      panel.innerHTML='<div role="status"></div><div style="display:flex;align-items:center;flex-wrap:wrap;gap:4px">'+
        '<label style="min-height:36px;display:flex;align-items:center"><input type="checkbox" data-event216="auto">打开时自动配队</label>'+
        '<button type="button" style="min-height:36px" data-event216="apply">应用 '+ctx.size+' 人</button>'+
        '<button type="button" style="min-height:36px" data-event216="stop">停止</button></div>';
      panel.addEventListener('click',e=>{
        e.stopPropagation();
        const action=e.target.dataset.event216;
        if(!action)return;
        if(!e.isTrusted||session!==opening||ctx.panel!==panel||!panel.isConnected){e.preventDefault();return}
        if(action==='stop'||action==='auto'&&!e.target.checked)cancelWorld216(session,'已停止换队，保留当前格子');
        if(action==='auto'){
          const on=e.target.checked;
          if(!ctx.owner||ctx.owner!==PCP.ugOwner(eventSnap216(ctx))||ctx.day!==PCP.ugDate()||!sameEvent216(session,fightOf(pk))){e.preventDefault();return}
          try{
            localStorage.setItem(ctx.key,on?'1':'0');
            if(localStorage.getItem(ctx.key)!==(on?'1':'0'))throw Error();
            ctx.auto=on;
            if(on){session.done=true;session.message='下次打开时自动配队'}
          }catch(_){e.preventDefault();session.message='设置未保存，请重试'}
        }
        if(action==='apply'){
          const live=fightOf(pk),why=eventBlocked216(pk,session,live);
          if(why||session.running||!cur||live?.key!==cur.f.key){
            panel.querySelector('[role=status]').textContent=why||'队伍已变化，请重新核对';return;
          }
          session.done=session.cancelled=false;session.manual216=true;
          // An explicit press is the same override as the existing
          // "use recommended team" action. Auto mode still needs both replays.
          if(ctx.kind==='boss')session.manual91=true;
          session.message='';
        }
        session.painted20=false;kick();
      });
      head.after(panel);
    }
    const busy=session.running,why=busy?'':eventBlocked216(pk,session,f);
    const status=panel.querySelector('[role=status]');
    let label=busy?'正在核对队伍…':why||session.message||'手动开战，插件仅配队';
    if(!why&&!busy&&label.startsWith('已核对')){
      const snap=eventSnap216(ctx);
      const saved=snap?.eventTeams?.[session.target]||(snap&&rawSave()===saveRaw&&saveObject?.eventTeams?.[session.target]),slots=pk.querySelectorAll('#evt-team > .slot');
      if(session.key!==f.key||saved?.length!==ctx.size||
         cur.rec.team.some((u,i)=>String(u)!==slots[i].dataset.uid||String(u)!==String(saved[i])))label='队伍已变化，请重新核对';
    }
    if(status.textContent!==label)status.textContent=label;
    panel.querySelector('input').checked=ctx.auto;
    panel.querySelector('input').disabled=!ctx.owner||ctx.owner!==PCP.ugOwner(eventSnap216(ctx))||ctx.day!==PCP.ugDate();
    panel.querySelector('[data-event216=apply]').disabled=!!busy||!!why;
    panel.querySelector('[data-event216=stop]').disabled=!!session.cancelled||session.done&&!busy;
  }
  function renderWorld216(pk,f){
    const session=opening,ctx=session?.world216,head=pk.querySelector('#evt-pick-head');
    if(!ctx||session.picker!==pk||!head||session.target!==worldTarget216(pk)||!PREF.mark||f?.k!=='world'){
      pk.querySelector('[data-pcp=world216]')?.remove();
      if(ctx&&session.picker===pk&&ctx.panel&&!session.cancelled)cancelWorld216(session,'阶段变化，已停止换队');
      return false;
    }
    let panel=ctx.panel;
    if(!panel?.isConnected||panel.previousElementSibling!==head){
      panel?.remove();
      pk.querySelector('[data-pcp=world216]')?.remove();
      panel=ctx.panel=document.createElement('section');
      panel.dataset.pcp='world216';
      panel.style.cssText='min-width:0;max-width:100%;box-sizing:border-box;padding:5px 8px;background:#17283c;color:#edf5ff;font:13px/1.45 system-ui;overflow-wrap:anywhere;border-radius:9px;text-align:left';
      panel.innerHTML='<details><summary></summary><div></div></details><div role="status"></div>'+
        '<div style="display:flex;flex-wrap:wrap;align-items:center;gap:4px"><label style="display:flex;align-items:center;min-height:38px"><input type="checkbox" data-world216="auto">打开时自动配队</label>'+
        '<button type="button" data-world216="apply" style="min-height:38px">应用六人</button>'+
        '<button type="button" data-world216="stop" style="min-height:38px">停止</button></div>';
      panel.querySelector('summary').textContent=f.capture?'阿尔宙斯捕获 · 攻值和属性估排':'阿尔宙斯护盾 · 排除已出战成员';
      panel.addEventListener('click',e=>{
        e.stopPropagation();
        const action=e.target.dataset.world216;
        if(!action)return;
        if(!e.isTrusted||session!==opening||ctx.panel!==panel||!panel.isConnected){e.preventDefault();return}
        if(action==='stop'||action==='auto'&&!e.target.checked)cancelWorld216(session,'已停止换队，保留当前格子');
        if(action==='auto'){
          if(!worldContext216(pk,session)||ctx.owner!==PCP.ugOwner(snapshot20())||rawSave()!==saveRaw){e.preventDefault();return}
          const on=e.target.checked;
          try{
            localStorage.setItem(ctx.key,on?'1':'0');
            if(localStorage.getItem(ctx.key)!==(on?'1':'0'))throw Error();
            ctx.auto=on;
            if(on)session.message='下次打开时自动配队';
          }catch(_){e.preventDefault();session.message='设置未保存，请重试'}
        }
        if(action==='apply'){
          const why=worldBlocked216(pk,session);
          if(why||session.running||!PREF.mark||!cur?.rec||cur.f.key!==fightOf(pk)?.key){
            panel.querySelector('[role=status]').textContent=why||'队伍已变化，请重新核对';return;
          }
          session.done=session.cancelled=false;session.message='';session.manual216=true;
        }
        session.painted20=false;kick();
      });
      head.after(panel);
    }
    const team=cur?.rec?.team||[],busy=!!session.running;
    const slots=pk.querySelectorAll('#evt-team > .slot');
    const matches=team.length===6&&slots.length===6&&team.every((uid,i)=>slots[i].dataset.uid===String(uid));
    const blocked=busy?'':worldBlocked216(pk,session);
    const names=worldContext216(pk,session)&&team.map(nameOf).join('、')||'等待六位可用成员';
    const roster=panel.querySelector('details div'),status=panel.querySelector('[role=status]');
    if(roster.textContent!==names)roster.textContent=names;
    let msg=blocked||(session.cancelled?session.message||'手动接管，已停止换队':
      busy?'正在逐格核对队伍…':session.message||(!worldStats?'等待首领资料':team.length!==6?'不足六人，未换队':'请核对推荐阵容，手动开战'));
    if(!busy&&!blocked&&session.message?.startsWith('已核对')&&(!matches||session.key!==f.key||saveObject?.eventTeams?.[session.target]?.length!==6||
        !team.every((uid,i)=>String(saveObject?.eventTeams?.[session.target]?.[i])===String(uid))))msg='队伍已变化，请重新核对';
    if(status.textContent!==msg)status.textContent=msg;
    panel.querySelector('input').checked=ctx.auto;
    panel.querySelector('input').disabled=!ctx.owner||ctx.owner!==PCP.ugOwner(snapshot20())||ctx.day!==PCP.ugDate()||rawSave()!==saveRaw;
    panel.querySelector('[data-world216=apply]').disabled=busy||!!blocked||team.length!==6;
    panel.querySelector('[data-world216=stop]').disabled=!!session.cancelled||session.done&&!busy;
    return true;
  }
  function preparePicker(pk){
    const {f,rec}=cur,session=opening;
    if(!['pair','boss','bloc','world','ug','candy'].includes(f.k)||!SP||!SNAP)return;
    if(f.k==='ug'){
      if(!session||session.picker!==pk||session.done||session.cancelled||!rec||rec.stale||rec.quick||!fillOpenPicker||paused||pureAFK)return;
      const bay=f.bay??f.roster?.bayOf(f.b),owner=PCP.ugOwner(SNAP),target='under:'+bay;
      if(!Number.isInteger(bay)||target!==session.target||pk.querySelectorAll('#evt-team > .slot').length!==3)return;
      const team=rec.team.map(monOf);
      const valid=()=>{
        if(session!==opening||session.cancelled||!visible(pk)||paused||pureAFK||!PREF.mark||!SNAP||owner!==PCP.ugOwner(SNAP))return false;
        if(!owner||saveApplied!==saveSequence||owner!==PCP.ugOwner(saveSnapshot)||saveSnapshot.lockOnly)return false;
        const live=fightOf(pk),fresh=liveUgSnap216(saveSnapshot),roster=PCP.ugRoster(fresh);
        return team.every(m=>roster.byUid.get(String(m.u))?.i===m.i)&&
          !rec.team.some(u=>pk.querySelector('#evt-pc .evt-lock[data-uid="'+CSS.escape(String(u))+'"]'))&&
          (!rec.goal||rec.goal===PCP.ugGoal(SNAP)&&SNAP.ugGoal===ugPreference)&&live?.k==='ug'&&live.b===f.b&&(live.bay??roster.bayOf(f.b))===bay&&roster.canPick(f.b,bay)&&roster.valid(rec.team,bay);
      };
      if(team.some(m=>!m)||!valid())return;
      session.done=true;session.running=true;
      fillOpenPicker(pk,target,team,valid,team.map(m=>SP[m.i]?.n||'')).then(message=>{
        if(session!==opening)return;
        session.message=message;session.running=false;kick();
      });
      return;
    }
    const current=[...pk.querySelectorAll('#evt-team .slot[data-uid]')].map(slot=>monOf(slot.dataset.uid)).filter(Boolean);
    const conflict=id=>current.some(mon=>PCC.megaPair(mon.i,id));
    // A departing form blocks manual tiles, but can be removed by the event picker.
    for(const tile of pk.querySelectorAll('#evt-pop .rp-pk,#evt-pop-side .rp-pk')){
      const id=Number(tile.dataset.pop||tile.querySelector('[data-id]')?.dataset.id);
      if(conflict(id)){tile.style.display='none';tile.dataset.pcpConflict='1'}
      else if(tile.dataset.pcpConflict){tile.style.removeProperty('display');delete tile.dataset.pcpConflict}
    }
    if(!rec)return;
    const team=rec.team.map(monOf),size=f.k==='bloc'?10:f.k==='pair'?2:6;
    const rule=f.elite||f.k==='boss'&&legend91.has(f.bid)||pk.querySelector('#evt-pick-head .evt-legends')?PCC.BOSSRULE.elite:PCC.BOSSRULE.plain;
    if(rec.full?.team?.some(uid=>{const member=monOf(uid);return !member})){rec.full=null;rec.two=false}
    if(team.some(mon=>!mon)||!PCC.teamLegal(team,rule)){
      cur.rec=null;
      if(f.k==='pair')return;
      if(f.k==='world'){
        const eligible=SNAP.mons.filter(mon=>!conflict(mon.i));
        cur.rec=recOf(f,eligible);if(cur.rec)kick();return;
      }
      if(!cur.rebuilding){
        const view=cur;view.rebuilding=true;view.rebuilt97=false;
        const failed=()=>{
          if(view!==cur)return;
          clearTimeout(view.rebuildTimer);view.rebuildWorker?.terminate();
          view.rebuilding=false;view.retryRec=rec;view.rebuildFailed=true;kick();
        };
        const input={...SNAP,mons:SNAP.mons.filter(mon=>(f.k!=='candy'||!mon.link89)&&(!mon.w||mon.w==='box'||f.k==='bloc'&&mon.w==='candy'))};
        view.rebuildTimer=setTimeout(failed,29000);
        createPCPWorker(['candy','bloc'].includes(f.k)?'evtworker.js':'worker.js').then(worker=>{
          if(pureAFK||paused||view!==cur||!view.rebuilding){worker.terminate();failed();return}
          view.rebuildWorker=worker;
          worker.onerror=worker.onmessageerror=failed;
          worker.onmessage=({data})=>{
            if(data.t!=='done'&&data.t!=='fail')return;
            if(data.res?.team?.length!==size||!PCC.teamLegal(data.res.team.map(monOf).filter(Boolean),rule)||data.res.team.some(u=>!monOf(u))){failed();return}
            clearTimeout(view.rebuildTimer);worker.terminate();
            if(view===cur&&view.rebuilding){view.rebuilding=false;view.rebuilt97=true;view.rec=data.res;kick()}
          };
          worker.postMessage({t:'run',id:1,gen:1,kind:f.k,taste:f.taste,arg:f.k==='candy'?f.type:f.bid,base:B.runtime.getURL('data/'),snap:input,ver:B.runtime.getManifest().version,jobs:[{tag:f.key,job:{k:'boss',bid:f.bid,size,rule,elite:f.elite,noUps:1}}]});
        }).catch(failed);
      }
      return;
    }
    if(local36&&f.k==='boss'&&rawSave()!==local36.raw)return;
    if(!session||session.picker!==pk||session.done||session.cancelled||!fillOpenPicker||rec.stale||rec.quick||team.length!==size||paused||pureAFK)return;
    const target=f.k==='pair'?f.target:f.k==='world'?(f.capture?'zone:493':'wb'):f.k==='candy'?'candy':f.k==='bloc'?'bloc':'zone:'+(session.zone>9000000?9000000+f.bid:PCC.bossZone(f.bid));
    if((f.k==='boss'||f.k==='pair'||f.k==='bloc'||f.k==='candy')&&(!session.event216||!session.event216.auto&&!session.manual216||eventBlocked216(pk,session,f)))return;
    if(f.k==='world'&&(!session.world216||!session.world216.auto&&!session.manual216||worldBlocked216(pk,session)))return;
    if(f.k==='pair'&&!/^(raid|fete15):[a-z]+$/.test(target))return;
    if(session.target!==target||!pk.querySelector('#evt-pc')||!pk.querySelector('#evt-search')||pk.querySelectorAll('#evt-team > .slot').length!==size)return;
    // Only auto-replace a full legendary raid lineup after two matching replays.
    if(f.k==='boss'&&legend91.has(f.bid)&&!session.manual91){
      const ids=[...pk.querySelectorAll('#evt-team > .slot[data-uid]')].map(el=>el.dataset.uid).filter(Boolean);
      if(ids.length===6){
        if(new Set(ids).size!==6){session.done=true;return}
        if(ids.every(u=>rec.team.some(x=>String(x)===u))){session.done=true;return}
        const k=duelKey91(f,rec,ids);
        if(session.check91&&session.check91!==k){session.cancelled=true;return}
        if(!session.check91){session.check91=k;startDuel91();return}
        if(!duel91||duel91.key!==k){session.done=true;session.message='未完成对比，保留当前队';return}
        if(!duel91.result&&!duel91.error)return;
        const capture=PCC.bossStage('boss|'+f.bid+'|6',SNAP)?.endsWith(':capture');
        if(capture||!duel91.result?.upgrade){
          session.done=true;session.key=f.key;
          session.message=duel91.error?'未完成对比，保留当前队':capture?'异色捕捉 · 保留当前队':'保留当前队 · 优势不足';
          return;
        }
      }
    }
    session.done=true;session.running=true;session.key=f.key;
    const owner=SNAP.seed;
    const valid=()=>{
      if(session!==opening||session.cancelled||!visible(pk)||paused||pureAFK||!PREF.mark)return false;
      const live=fightOf(pk);
      if(session.event216&&eventBlocked216(pk,session,live,true))return false;
      if(f.k==='world'&&(!worldContext216(pk,session)||navigator.onLine===false||conflict103()||document.querySelector('#modal-root.open')||!tabOwner.tick()))return false;
      return live?.key===f.key&&SNAP?.seed?.id===owner?.id&&SNAP?.seed?.since===owner?.since;
    };
    fillOpenPicker(pk,target,team,valid,team.map(m=>SP[m.i]?.n||''),owner,session.event216).then(message=>{
      if(session!==opening)return;
      if(valid())session.message=message;
      else if((f.k==='world'||session.event216)&&!session.cancelled)cancelWorld216(session,'已停止换队，请核对阶段、占用和同步');
      session.running=false;
      kick();
    });
  }
  function pickerStatus(pk){
    const s=opening;
    if(cur?.rebuildFailed)return '<button type="button" class="pm-tg" data-pcp-resume="retry">配队未完成 · 重新计算</button>';
    if(s?.event216?.panel?.isConnected&&s.event216.kind!=='boss')return '';
    if(s?.running&&s.picker===pk)return '<div role="status">正在逐格核对队伍…</div>';
    if(!s||s.picker!==pk||!cur?.rec||s.key&&s.key!==cur.f.key)return '';
    const msg=s.message&&!s.cancelled?'<span role="status">'+esc(s.message)+'</span> ':'';
    if(s.event216?.panel?.isConnected||!s.done&&!s.cancelled||cur.rec.stale||cur.rec.quick)return msg;
    const slots=[...pk.querySelectorAll('#evt-team > .slot')];
    if(slots.length!==cur.rec.team.length||slots.every((el,i)=>el.dataset.uid===String(cur.rec.team[i])))return msg;
    return msg+'<button type="button" class="pm-tg" data-pcp-resume="1">'+(s.check91&&!s.manual91?'换成推荐队':'继续换队')+'</button>';
  }
  // 0.4.13：省电值守开着时，选队弹窗里给出明确提示，并可以直接关掉省电值守
  let AFKN=null;function afkNotice(pk){try{if(!pk){if(AFKN){AFKN.remove();AFKN=null}return}if(AFKN&&AFKN.isConnected)return;AFKN=document.createElement('div');AFKN.setAttribute('data-pcp','afknotice');AFKN.style.cssText='position:fixed;left:50%;transform:translateX(-50%);top:6px;z-index:2147483645;max-width:calc(100vw - 16px);padding:6px 10px;border-radius:10px;background:#3a2a08;color:#ffe08a;border:2px solid #ffcb05;font:700 12px/1.4 sans-serif;text-align:center;box-shadow:0 2px 10px #000a';AFKN.innerHTML='现在在省电值守模式，要推荐队伍的话得先关掉。<button type="button" data-pcp="afkoff" style="margin-left:6px;padding:2px 8px;border-radius:8px;border:1px solid #ffcb05;background:#ffcb05;color:#222;font:700 12px sans-serif">关掉省电值守</button>';AFKN.querySelector('button').addEventListener('click',e=>{e.preventDefault();e.stopPropagation();const ab=document.querySelector('[data-pcp=afk]');if(pureAFK&&ab)ab.click();afkNotice(null);try{kick()}catch(_){}},true);document.documentElement.appendChild(AFKN)}catch(_){}}
  const visible=pk=>{if(!pk||!pk.isConnected||!pk.classList.contains('open')||document.hidden)return false;for(let n=pk;n&&n.nodeType===1;n=n.parentElement){const st=getComputedStyle(n);if(st.display==='none'||st.visibility==='hidden')return false}return !!pk.getClientRects().length};
  function clearMarks(){local36=null;resetWait35();stop161();stopDuel91();cur?.rebuildWorker?.terminate();clearTimeout(cur?.rebuildTimer);clearTimeout(perfT);try{afkNotice(null)}catch(_){}for(const k of Object.keys(ASKED))forget97(k);if(raf){cancelAnimationFrame(raf);raf=0}clearTimeout(tipT);lastOpen=false;if(cur)forget97(cur.f.key);cur=null;sig='';teamSig=null;setChip(null);pool.forEach(d=>d.style.display='none');hideTip();tipKey='';try{btn.style.bottom='90px'}catch(_){}}
  function frame(){raf=0;const pk=PKEL;if(pureAFK||paused){afkNotice(pureAFK&&visible(pk)?pk:null);return}afkNotice(null);if(Date.now()<PERF.until&&pk&&pk.isConnected&&pk.classList.contains('open')){clearTimeout(perfT);perfT=setTimeout(kick,Math.max(2000,PERF.until-Date.now()+50));return}if(!visible(pk)){clearMarks();return}if(Date.now()<PERF.until){clearTimeout(perfT);perfT=setTimeout(kick,Math.max(50,PERF.until-Date.now()+50));return}if(!lastOpen){lastOpen=true;offerSave('pick',false);DIRTY=true}if(DIRTY){ensure().then(kick);return}
    const picker216=opening?.world216||opening?.event216;
    if(picker216&&opening.picker===pk&&!(picker216.kind==='boss'&&local36?.pk===pk)){
      const snap=snapshot20();
      if(!snap||rawSave()!==saveRaw){
        lockPicker216();
        offerSave('picker-sync',false);
        return;
      }
      if(!picker216.owner||picker216.owner!==PCP.ugOwner(snap)){
        retirePicker216();clearMarks();return;
      }
    }
    const f=fightOf(pk),s=f?f.key:'';syncBoss35(pk,f);if(s!==sig){
      if(f?.k==='ug')SNAP=saveApplied===saveSequence?saveSnapshot:null;
      const same=cur&&cur.f.key===s;
      if(cur&&!same){forget97(cur.f.key);clearTimeout(cur.rebuildTimer);cur.rebuildWorker?.terminate()}
      if(!(same&&(cur.rebuilding||cur.rebuildFailed||cur.rebuilt97)))cur=f?{f,rec:recOf(f),worldMons216:f.k==='world'?SNAP?.mons:null}:null;
      sig=s;hideTip();tipKey='';teamSig=null}
    if(f?.k==='world'&&cur&&!opening?.running&&cur.worldMons216!==SNAP?.mons){
      cur.rec=recOf(f);
      cur.worldMons216=SNAP?.mons;
    }
    if(f?.k==='pair'&&cur&&!opening?.running){
      const previous=cur.f.locked;
      if(previous.size!==f.locked.size||[...previous].some(u=>!f.locked.has(u))){
        cur.f=f;cur.rec=recOf(f);
      }
    }
    if(cur?.f.k==='ug'&&PREF.mark&&!ugPinned8)solve161(pk);
    else stop161();
    if(duel91&&(!cur?.rec||!PREF.mark||!SNAP||duel91.key!==duelKey91(cur.f,cur.rec,[...pk.querySelectorAll('#evt-team .slot[data-uid]')].map(e=>String(e.dataset.uid))))){
      stopDuel91();
      if(opening?.check91)opening.message='';
    }
    if(f?.k==='boss'&&PREF.mark)bindBossPanel216(pk,f);
    if(cur&&PREF.mark&&!(ugPinned8&&cur.f.k==='ug'))preparePicker(pk);
    if(opening?.event216||pk.querySelector('[data-pcp=event216]'))renderEvent216(pk,f);
    const nativeWorld=opening?.world216||pk.querySelector('[data-pcp=world216]')?renderWorld216(pk,f):false;
    if(cur?.rec&&ASKED[cur.f.key]&&!ASKED[cur.f.key].free)forget97(cur.f.key);
    if(!cur||!PREF.mark){setChip(null);pool.forEach(d=>d.style.display='none')}else{if(cur.f.k!=='world'&&cur.f.k!=='pair'&&cur.f.k!=='ug'&&!cur.rec&&!cur.rebuilding&&!cur.rebuildFailed)askPlan(cur.f);setChip(nativeWorld?null:chipHtml(pk)+pickerStatus(pk)+(!HUDMIN&&cur.f.k==='boss'&&pk.querySelectorAll('#evt-team > .slot[data-uid]').length===6?'<button class="pm-tg" data-movejump94="1">技能方案</button>':''));paint(pk)}
    if(cur&&cur.f.k==='boss'){const ts=[...pk.querySelectorAll('#evt-team .slot[data-uid]')].map(e=>e.dataset.uid).join(',');if(ts!==teamSig){teamSig=ts;clearTimeout(tipT);tipT=setTimeout(()=>bossTip(pk),900)}}placeTip(pk)}
  const kick=()=>{
    if(economy110&&!((opening?.world216||opening?.event216&&(opening.target==='bloc'||opening.event216.kind==='boss'&&opening.manual20))&&opening.picker===PKEL&&PKEL?.classList.contains('open'))&&(!manualBoss20(PKEL)||opening.painted20))return;
    if(economy110&&opening.done&&!opening.running)opening.painted20=true;
    if(pureAFK||paused){afkNotice(pureAFK&&visible(PKEL)?PKEL:null);return}
    if(!visible(PKEL)){clearMarks();return}
    if(Date.now()<PERF.until){clearTimeout(perfT);perfT=setTimeout(kick,PERF.until-Date.now()+50);return}
    if(!raf)raf=requestAnimationFrame(frame);
  };
  const pkObs=new NativeObserver(records=>{
    if(opening?.event216&&records.some(r=>r.target.closest?.('#evt-pick-head,#evt-pc')||
       [...r.addedNodes,...r.removedNodes].some(n=>n.id==='evt-pick-head'||n.dataset?.pcp==='event216'))){kick();return}
    if(opening?.world216&&records.some(r=>r.target.closest?.('#evt-pick-head')||
       r.target.closest?.('#evt-pc')&&(r.type==='childList'||r.attributeName==='class')||
       [...r.addedNodes,...r.removedNodes].some(n=>n.id==='evt-pick-head'||n.dataset?.pcp==='world216'))){
      if(opening.picker&&!opening.picker.classList.contains('open'))opening=null;
      else if(opening?.world216?.panel&&opening.picker===PKEL&&worldTarget216(PKEL)!==opening.target)
        cancelWorld216(opening,'阶段变化，已停止换队');
      kick();return
    }
    if(cur?.f.k==='ug'&&records.some(r=>r.target.closest?.('#evt-pc,#evt-pick-head'))){kick();return}
    if(records.every(r=>r.target!==PKEL&&!r.target.closest?.('#evt-team')&&
        ![...r.addedNodes,...r.removedNodes].some(n=>n.id==='evt-team'||n.querySelector?.('#evt-team'))))return;
    if(opening?.picker&&!opening.picker.classList.contains('open'))opening=null;kick()});
  const parentObs=new NativeObserver(()=>{if(PKEL&&!PKEL.isConnected){clearMarks();bindPk()}});
  const bindPk=()=>{const el=document.getElementById('evt-pick');if(el===PKEL)return;clearMarks();pkObs.disconnect();parentObs.disconnect();if(PKEL)PKEL.removeEventListener('scroll',kick,true);PKEL=el;if(el){pkObs.observe(el,{attributes:true,childList:true,subtree:true,attributeFilter:['class','style','hidden','data-uid','data-id']});el.addEventListener('scroll',kick,{capture:true,passive:true});if(el.parentElement)parentObs.observe(el.parentElement,{childList:true});kick()}};
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden){
      if(opening?.world216||opening?.event216)cancelWorld216(opening,'离开前台，已停止换队');
      clearMarks();
    }else{bindPk();kick()}
  });
  window.addEventListener('storage',e=>{
    const ctx=opening?.world216||opening?.event216;
    if(!ctx||e.key!==ctx.key)return;
    ctx.auto=e.newValue==='1';
    if(!ctx.auto)cancelWorld216(opening,'其他页面已停止自动配队');
    kick();
  });
  document.addEventListener('click',()=>{if(Date.now()<PERF.until&&PKEL&&PKEL.isConnected&&PKEL.classList.contains('open'))return;if(lastOpen&&!visible(PKEL))clearMarks();else if(!PKEL||!PKEL.isConnected)bindPk();else if(visible(PKEL))kick()},true);
  // The render queue may be throttled, or cleared by a trainer change.
  // Revoke the old buttons synchronously, before any queued frame or click.
  function lockPicker216(){
    const ctx=opening?.world216||opening?.event216;
    if(!ctx?.panel?.isConnected)return;
    const panel=ctx.panel;
    panel.querySelector('input').disabled=true;
    panel.querySelector('[data-world216=apply],[data-event216=apply]').disabled=true;
    panel.querySelector('[role=status]').textContent='等待队伍同步，请重新核对';
    opening.painted20=false;
  }
  function retirePicker216(){
    const ctx=opening?.world216||opening?.event216;
    if(!ctx)return;
    opening.cancelled=opening.done=true;
    ctx.panel?.remove();
    opening=null;
  }
  onWin('storage',e=>{
    if(e.key!=null&&e.key!=='gachamon-save-v1'||paused||document.hidden)return;
    const ctx=opening?.world216||opening?.event216;
    if(!ctx?.panel?.isConnected||!opening.picker?.classList.contains('open'))return;
    const raw=rawSave();
    if(raw===saveRaw&&snapshot20())return;
    lockPicker216();
    if(!raw){retirePicker216();clearMarks();return}
    offerSave('picker-sync',false,raw);
  });
  onWin('pcp-interrupt200',()=>{
    if(opening)opening.cancelled=true;
    lockPicker216();
    const ctx=opening?.world216||opening?.event216;
    if(ctx&&ctx.owner!==PCP.ugOwner(saveSnapshot))retirePicker216();
    clearMarks();
  });
  window.addEventListener('pcp-pause',()=>{if(paused){raf=0;clearMarks()}else kick()});
  window.addEventListener('pcp-save-ready',()=>{
    const ctx=opening?.world216||opening?.event216;
    if(ctx&&ctx.owner!==PCP.ugOwner(saveSnapshot)){retirePicker216();clearMarks();return}
    if(lastOpen&&cur||ctx&&opening.picker?.classList.contains('open'))kick();
  });
  bindPk();hudInterval(()=>{bindPk();if(visible(PKEL))kick()},5000);
})();
// 0.4.14：恢复 0.4.2 的「重置当前关卡」和自动重置（0.4.3 起被换成空壳，按钮点了一直卡在「正在点游戏的进度」）
// ---- 0.2.9.4：一键「重置当前关卡」----
// 只走游戏自己的界面：先点游戏的「进度」，必要时点当前章节那一行，再点游戏自己的「重新开始」(.mp-restart)。
// 不直接调用游戏函数；只有主人点了我们的按钮才动，每点一次只做一遍；活动、传说区域、对战塔、精英联盟里不动（和游戏自己显示「重新开始」的条件一样）。
let liveEta33;
(function(){
  const B=globalThis.browser||globalThis.chrome;const ORG=new URL(B.runtime.getURL('')).origin,ORG2=B.runtime.getURL('').replace(/\/+$/,'');
  const sleep=ms=>control20.wait(ms);const jitter=(a,b)=>a+Math.round(Math.random()*(b-a));
  // 轻量即时读档缓存：游戏 ys() 每 3 秒才写一次 localStorage，而 Mega.drop / restartChapter(qe) 会同步写盘；
  // 仅在 localStorage 原文比 worker 更新时才同步解一次，零重复解析，彻底消除 1000ms 读档延迟与重置后旧 nodes 双重重置风险。
  let arRawStr=null,arRawObj=null;
  function arReadSave(kickWorker=true,strict=false){
    const raw=rawSave();
    if(!raw)return strict?null:parsedSave();
    if(raw===saveRaw&&saveObject&&saveApplied===saveSequence)return saveObject;
    if(raw===arRawStr&&arRawObj)return arRawObj;
    try{
      const S=JSON.parse(raw);
      arRawStr=raw;
      arRawObj={adv:S.adv,team:S.team,mega:S.mega,trainer:S.trainer,stats:S.stats,wildN:S.wildN,dex:S.dex,mons:S.mons,mz:S.mz,_fresh:true};
      if(kickWorker)try{offerSave('ar-fast',false)}catch(_){}
      return arRawObj;
    }catch(_){return strict?null:parsedSave()}
  }
  function advNow(){const S=arReadSave(false);return S&&S.adv||null}
  function blockWhy(a){if(!a)return '还没读到冒险进度';if(a.event)return '正在活动里，游戏不让重新开始';if(a.zone)return '正在传说区域里，游戏不让重新开始';if(a.tower)return '正在对战塔里，游戏不让重新开始';if(a.league)return '正在精英联盟里，游戏不让重新开始';return ''}
  const vis=e=>{if(!e)return false;const r=e.getBoundingClientRect();if(!r.width||!r.height)return false;if(r.right<=0||r.left>=innerWidth||r.bottom<=0||r.top>=innerHeight)return false;const cs=getComputedStyle(e);return cs.visibility!=='hidden'&&cs.display!=='none'&&+cs.opacity>0.05};
  // 0.4.1.6：非预备路径重置时不让「进度」大页面闪出；只在 doReset 非预备切页期间加全透明样式，finally 必摘除
  let hideSty=null,hideT=0;
  function hideMap(on){try{clearTimeout(hideT);if(on){if(!hideSty||!hideSty.isConnected){hideSty=document.createElement('style');hideSty.setAttribute('data-pcp-rsthide','1');hideSty.textContent='#screen-map{opacity:0!important;transition:none!important;animation:none!important}';(document.head||document.documentElement).appendChild(hideSty)}hideT=setTimeout(()=>hideMap(false),20000)}else if(hideSty){hideSty.remove();hideSty=null}}catch(_){}}
  let busy=false;
  const shown=e=>{if(!e||!e.isConnected)return false;const r=e.getBoundingClientRect();if(!r.width||!r.height)return false;const cs=getComputedStyle(e);return cs.visibility!=='hidden'&&cs.display!=='none'&&+cs.opacity>0.05};
  const find=sel=>{const all=[...document.querySelectorAll(sel)].filter(shown);return all.find(vis)||all[0]||null};
  // 零人工等待选择器：先立即查 DOM，同步渲染时 0ms 直接返回；未出现才按 16ms 短轮询兜底
  const waitSel=async(sels,max)=>{for(const q of sels){const e=find(q);if(e)return e}const t0=Date.now();for(;;){if(Date.now()<t0||Date.now()-t0>max)return null;if(!await sleep(16))return null;for(const q of sels){const e=find(q);if(e)return e}}};
  const restartSel=w=>'.mp-restart[data-restart="'+w+'"]';
  const mapActive=()=>!!document.querySelector('#screen-map.active');
  // 绝不点绿色循环 ↻（.pg-loop）；只选 #screen-map.active 里的 .mp-restart[data-restart]
  const queryRestart=want=>{
    if(!/^\d+$/.test(want))return null;
    const button=document.querySelector('#screen-map.active '+restartSel(want));
    return button&&!button.disabled&&button.dataset.restart===String(want)?button:null;
  };
  function restartValid(want,opts){
    if(globalThis.__pcpCasinoHold164?.())return false;
    if(dead()||paused||document.hidden||window.__pcpFlow108?.blocked()||AUTO.who!=='reset'||!tabOwner.tick())return false;
    if(opts?.stillValid&&!opts.stillValid())return false;
    if(opts?.manual&&window.__pcpWildLockBlockManual?.())return false;
    const latest=arReadSave(false);
    return String(latest?.adv?.chapter)===want&&!blockWhy(latest.adv)&&!isShinyBattleNow(latest);
  }
  // 若当前章刚好刷出超级团体战，进度详情默认停在「Raid Méga」页签，先同步切回「Chapitre」才会渲染 .mp-restart（app.js L487）
  const ensureChapterTab=()=>{const ct=document.querySelector('#screen-map.active [data-ch-tab="chapter"]');if(ct&&!ct.classList.contains('on'))ct.click()};
  // 优先点 #chapter-btn（app.js L316 调 a.Screens.map.open(Ce(ch))，同步切到当前地区并选中当前章，直接渲染 .mp-restart）；若未打开则同步回退点 [data-screen=map]
  function openMapSync(want){
    if(!mapActive()){
      const chBtn=document.querySelector('#chapter-btn');
      if(chBtn)chBtn.click();
      if(!mapActive()){const tab=document.querySelector('[data-screen=map]');if(!tab)return false;tab.click()}
    }
    if(!mapActive())return false;
    ensureChapterTab();
    if(queryRestart(want))return true;
    // 若通过 [data-screen=map] 打开停在其它地区/章节，同步点地区标签与当前章节行
    const fold=[...document.querySelectorAll('.pg-reg.folded,.map-region.folded,.pg-sec.folded')].find(shown);
    if(fold)fold.click();
    let row=document.querySelector('#screen-map.active .mp-row[data-ch="'+want+'"]')||document.querySelector('#screen-map.active .mp-row.current[data-ch]');
    if(!row){
      const reg=(window.__pcpChReg&&window.__pcpChReg(+want))||'';
      const rgs=[...document.querySelectorAll('#screen-map.active [data-rg]')].map(t=>t.dataset.rg).filter(Boolean);
      const order=reg?rgs.filter(r=>r===reg).concat(rgs.filter(r=>r!==reg)):rgs;
      for(const rg of order.slice(0,8)){const t=document.querySelector('#screen-map.active [data-rg="'+rg+'"]');if(!t)continue;t.click();row=document.querySelector('#screen-map.active .mp-row[data-ch="'+want+'"]')||document.querySelector('#screen-map.active .mp-row.current[data-ch]');if(row)break}
    }
    if(row){row.click();ensureChapterTab()}
    return !!queryRestart(want);
  }
  async function reachRestartFallback(a,lease){if(globalThis.__pcpCasinoHold164?.())return {msg:'游戏城使用中'};const want=String(a.chapter);
    let btn=mapActive()?queryRestart(want):null;
    if(!btn){
      if(!mapActive()){
        const chBtn=document.querySelector('#chapter-btn');
        if(chBtn)chBtn.click();
        if(!mapActive()){const tab=document.querySelector('[data-screen=map]');if(!tab)return {msg:'没找到游戏的「进度」按钮'};tab.click()}
      }
      await waitSel(['.mp-row[data-ch]','.mp-restart[data-restart]'],2500);
      if(!control20.valid(lease))return {msg:'操作已过期'};
      ensureChapterTab();
      const fold=[...document.querySelectorAll('.pg-reg.folded,.map-region.folded,.pg-sec.folded')].find(shown);
      if(fold)fold.click();
      btn=queryRestart(want);
      if(!btn&&!document.querySelector('#screen-map.active .mp-row.current[data-ch]')&&!document.querySelector('#screen-map.active .mp-row[data-ch="'+want+'"]')){
        const reg=(window.__pcpChReg&&window.__pcpChReg(+want))||'';const rgs=[...document.querySelectorAll('#screen-map.active [data-rg]')].map(t=>t.dataset.rg).filter(Boolean);
        const order=reg?rgs.filter(r=>r===reg).concat(rgs.filter(r=>r!==reg)):rgs;
        for(const rg of order.slice(0,8)){const t=document.querySelector('#screen-map.active [data-rg="'+rg+'"]');if(!t)continue;if(!control20.valid(lease))return {msg:'操作已过期'};t.click();if(await waitSel(['.mp-row.current[data-ch]','.mp-row[data-ch="'+want+'"]'],600))break}}
      if(!btn){const row=document.querySelector('#screen-map.active .mp-row[data-ch="'+want+'"]')||document.querySelector('#screen-map.active .mp-row.current[data-ch]')||await waitSel(['.mp-row.current[data-ch]','.mp-row[data-ch="'+want+'"]'],2000);
        if(!row||!control20.valid(lease))return {msg:'「进度」里没找到当前章节那一行，没有动'};
        row.click();ensureChapterTab();btn=queryRestart(want)||await waitSel(['#screen-map.active '+restartSel(want)],1500)}
    }
    if(!btn)return {msg:'游戏这会儿没显示「重新开始」，没有动'};
    return {btn,want}}
  const progressOpen=()=>{if(globalThis.__pcpCasinoHold164?.())return false;try{return !!document.querySelector('#screen-map.active')||[...document.querySelectorAll('.mp-row[data-ch],.mp-restart[data-restart]')].some(e=>{const r=e.getBoundingClientRect();return r.width>0&&r.height>0})}catch(_){return false}};
  // 0ms 快检：游戏 restartChapter() 已同步调用 a.App.show("adventure")，地图页早已关闭，直接返回零等待
  async function closeProgress(lease){if(!progressOpen())return;for(let i=0;i<4&&progressOpen();i++){
      if(lease&&!control20.valid(lease))return;
      const all=[...document.querySelectorAll('[data-screen=adventure]')].filter(e=>!e.closest('[data-pcp]')&&!e.classList.contains('locked'));
      const tab=all.find(e=>{const r=e.getBoundingClientRect();return r.width>0&&r.height>0})||all[0];
      if(!tab)return;try{tab.click()}catch(_){}if(!progressOpen())return;await sleep(50)}}
  function closeProgressSync(){if(!progressOpen())return;const all=[...document.querySelectorAll('[data-screen=adventure]')].filter(e=>!e.closest('[data-pcp]')&&!e.classList.contains('locked'));
    const tab=all.find(e=>{const r=e.getBoundingClientRect();return r.width>0&&r.height>0})||all[0];if(tab)try{tab.click()}catch(_){}}
  // 实时 DOM 进度与战斗状态检测
  function domSideNode(expectedTotal){try{const sc=document.getElementById('side-chapter');if(!sc)return null;const foot=sc.querySelector('.side-chap-foot');if(!foot||foot.classList.contains('side-pity'))return null;
    const sp=foot.firstElementChild;return pcpParseSideStep(sp?sp.textContent:foot.textContent,expectedTotal)}catch(_){return null}}
  function domTlNode(expectedTotal){try{const tc=document.getElementById('tl-count');if(!tc)return null;return pcpParseTlCount(tc.textContent,tc.title,expectedTotal)}catch(_){return null}}
  function domNodeNow(A){if(!A||!Array.isArray(A.nodes)||!A.nodes.length)return null;const tot=A.nodes.length;
    const sn=domSideNode(tot);if(sn!=null)return sn;
    if(mapActive())return null;
    return domTlNode(tot)}
  const domHasEnemy=()=>!!document.querySelector('#enemy-slot .enemy');
  const domIsShiny=()=>!mapActive()&&domHasEnemy()&&!!document.querySelector('#enemy-slot img[src*="/shiny/"], #enemy-slot .shiny');
  function isShinyBattleNow(S,effNode){const A=S?.adv;
    if(A?.event||A?.zone||A?.tower||A?.league||A?.battle&&!PCP.wildBattleSource(A))return false;
    if(domIsShiny())return true;
    if(!PCP.wildShinyEnemy(A))return false;
    // 若存档里的 node 落后于实时 DOM node，说明存档记录的旧战斗早已结算结束（ee() 必在 battle=null 之后）
    if(Number.isInteger(effNode)&&(+A.node||0)<effNode)return false;
    return true}
  const AR_METRICS={resets:0,preArmedResets:0,syncResets:0,preArms:0,disarms:0,lastResetMs:0,totalResetMs:0};
  // 同步快路径重置（0ms）：已预备打开地图时直接点 .mp-restart；未预备时同步点 #chapter-btn -> .mp-restart，浏览器一帧不闪
  function doResetSync(opts,claim20){let lease20;
    if(conflict103())return {ok:false,msg:conflictMsg103};
    opts=opts||{};
    if(busy)return {ok:false,msg:'上一次还在进行'};
    if(opts&&opts.manual){if(window.__pcpWildLockBlockManual&&window.__pcpWildLockBlockManual())return {ok:false,yield:true,msg:'快到异色了，请先等锁定接管或取消锁定'}}
    else if(window.__pcpWildLockOn&&window.__pcpWildLockOn()&&arCheckHandoff(arReadSave(false)).yield)return {ok:false,yield:true,msg:'快到异色了，重置已交接给野生异色锁定'};
    const S=arReadSave(false);const a=S&&S.adv||null;const why=blockWhy(a);if(why)return {ok:false,msg:why};
    if(opts.fromAR&&!opts.afterSettle&&isShinyBattleNow(S))return {ok:false,yield:true,msg:'正在打异色，打完再重置'};
    if(!(lease20=autoTake('reset',5000)))return {ok:false,yield:true,msg:'野生异色锁定正在切章，这次先不重置'};
    claim20.lease=lease20;busy=true;window.__pcpResettingUntil=Date.now()+2500;
    const t0=performance.now();const wasPreArmed=mapActive()&&!!opts.preArmed;let hid=false;
    try{
      const want=String(a.chapter);
      let btn=mapActive()?(ensureChapterTab(),queryRestart(want)):null;
      if(!btn){
        hideMap(true);hid=true;
        if(openMapSync(want))btn=queryRestart(want);
      }
      if(!btn)return null; // 交回异步兜底
      if(!restartValid(want,opts)||btn!==queryRestart(want)){
        if(hid)hideMap(false);
        autoFree('reset',lease20);busy=false;window.__pcpResettingUntil=0;
        return {ok:false,yield:true,msg:'章节或战斗状态变化，已取消重开'};
      }
      btn.click();
      const dt=performance.now()-t0;
      AR_METRICS.resets++;AR_METRICS.syncResets++;if(wasPreArmed)AR_METRICS.preArmedResets++;
      AR_METRICS.lastResetMs=Math.round(dt*100)/100;AR_METRICS.totalResetMs+=dt;
      if(mapActive())closeProgressSync();
      if(hid)hideMap(false);
      autoFree('reset',lease20);
      window.__pcpResettingUntil=Date.now()+800;
      arReadSave(true);
      if(opts.fromAR){busy=false}else{window.setTimeout(()=>{busy=false},80)}
      return {ok:true,fast:true,ms:dt,msg:'已经点了游戏的「重新开始」'};
    }catch(e){
      if(hid)hideMap(false);autoFree('reset',lease20);busy=false;
      return {ok:false,msg:'没成功：'+String(e&&e.message||e).slice(0,60)};
    }
  }
  async function doReset(opts){
    if(conflict103())return {ok:false,msg:conflictMsg103};
    if(opts?.fromAR){
      const epoch=AR.epoch,extra=opts.stillValid;
      opts={...opts,stillValid:()=>AR.on&&AR.epoch===epoch&&!paused&&!pureAFK&&!dead()&&!document.hidden&&
        !arCheckHandoff(arReadSave(false)).yield&&!isShinyBattleNow(arReadSave(false))&&(!extra||extra())};
      if(!opts.stillValid())return {ok:false,yield:true,msg:'等待锁闪或当前战斗结束'};
    }
    const claim20={},fast=doResetSync(opts,claim20),lease20=claim20.lease;
    if(fast!==null)return fast;
    // 异步兜底（只有同步路径找不到按钮时才走这里；busy 已被 doResetSync 占位，此处接管清理）
    const t0=performance.now();
    try{const S=arReadSave(false);const a=S&&S.adv||null;const why=blockWhy(a);if(why)return {ok:false,msg:why};
      hideMap(true);const r=await reachRestartFallback(a,lease20);if(!r.btn)return {ok:false,msg:r.msg};
      if(!control20.valid(lease20)||opts?.stillValid&&!opts.stillValid())return {ok:false,yield:true,msg:'已暂停本次重开'};
      if(!restartValid(r.want,opts))return {ok:false,yield:true,msg:'章节或战斗状态变化，已取消重开'};
      const btn=queryRestart(r.want);
      if(!btn)return {ok:false,yield:true,msg:'当前章重开按钮已失效'};
      btn.click();
      const dt=performance.now()-t0;AR_METRICS.resets++;AR_METRICS.lastResetMs=Math.round(dt*100)/100;AR_METRICS.totalResetMs+=dt;
      arReadSave(true);
      return {ok:true,ms:dt,msg:'已经点了游戏的「重新开始」'}}
    catch(e){return {ok:false,msg:'没成功：'+String(e&&e.message||e).slice(0,60)}}
    finally{try{if(control20.valid(lease20)&&!window.__pcpWildLockBlockManual?.())await closeProgress(lease20)}catch(_){}hideMap(false);autoFree('reset',lease20);window.__pcpResettingUntil=Date.now()+800;busy=false}}
  async function doResetManual(opts){return doReset(Object.assign({},opts,{manual:true}))}
  const el=document.createElement('button');el.setAttribute('data-pcp','resetbtn');el.type='button';el.className='pcp-rst';
  el.textContent='🔄 重置';el.title='重置当前关卡';
  let lastWhy=null,msgT=0;
  const WHY={'活动':'活动中不可重置','传说区域':'传说区域不可重置','对战塔':'对战塔不可重置','精英联盟':'精英联盟不可重置'};
  function paintBtn(){const r=MEM.pcpSnap&&MEM.pcpSnap.rst;const why=r?(WHY[r.why]||''):'';if(why===lastWhy&&!msgT)return;lastWhy=why;if(msgT)return;
    el.textContent=why?'🔄 不可用':'🔄 重置';el.title=why||'重置当前关卡';el.style.filter=why?'grayscale(.8) brightness(.8)':'none';el.setAttribute('aria-disabled',why?'true':'false')}
  function say(t){clearTimeout(msgT);el.textContent='🔄 …';el.title=t;msgT=setTimeout(()=>{msgT=0;lastWhy=null;paintBtn()},3500)}
  function place(){/* nested in HUD */}
  el.addEventListener('pointerdown',e=>{e.stopPropagation();window.__pcpResettingUntil=Math.max(window.__pcpResettingUntil||0,Date.now()+1500)},true);
  el.addEventListener('click',async e=>{e.preventDefault();e.stopPropagation();window.__pcpResettingUntil=Math.max(window.__pcpResettingUntil||0,Date.now()+2500);const why=blockWhy(advNow());if(why){say(why);return}say('重置中…');const r=await doResetManual();say(r.msg)},true);
  window.__pcpPlaceReset=()=>{};
  setTimeout(()=>{paintBtn()},2600);MEMSUB.push(()=>{lastWhy=null;paintBtn()});
  onWin('message',async e=>{if((e.origin!==ORG&&e.origin!==ORG2)||!e.data||e.data.pcp!=='reset')return;const r=await doResetManual();try{e.source&&e.source.postMessage({pcp:'resetst',ok:r.ok,msg:r.msg},'*')}catch(_){}});
  // ---- 主线推荐队伍「一键换队」（pcp:'set-team'）----
  // 只走游戏自己的「队伍」编辑界面 DOM（#tabs [data-screen="team"]、#team-slots、#pc-search、#pc-grid .pc-cell），
  // 绝不直接写 localStorage 存档，绝不调游戏内部私有函数；只有主人点按钮才触发，每点一次只执行一遍。
  // Only a trusted click on the active team page may replace the lead.
  // Passenger swaps keep their distinct first-slot invariant.
  placeStory216=async({team,names,owner,before,blocked,stopButton,report})=>{
    let reason=blocked(false,setTeamBlockWhy);
    if(reason)return reason;
    const [species,bloc,evo]=await Promise.all(['species','bloc','evo'].map(loadDataOnce));
    reason=blocked(false,setTeamBlockWhy);
    if(reason)return reason;
    const ready=settling=>!blocked(settling,setTeamBlockWhy);
    PCC.setData({species,bloc,evo});
    const r=await doSetTeam(team.map(m=>m.u),team.map(m=>m.i),names,report,
      {levels:team.map(m=>m.l),ranks:team.map(m=>m.r),story216:{owner,before,valid:ready,stopButton}});
    return r.msg;
  };
  swapOnce216=(team,owner,before,valid,progress)=>doSetTeam(
    team.map(m=>m.u),team.map(m=>m.i),team.map(m=>String(m.i)),progress,
    {levels:team.map(m=>m.l),ranks:team.map(m=>m.r),once216:{owner,before,valid}});
  pilotTeam7=async (team,p,lead)=>{
    if(!checkPilot?.(p))return {ok:false,msg:'状态变化'};
    const revision216=p.revision216;
    const r=await doSetTeam(team.map(x=>x.u),team.map(x=>x.i),team.map(x=>String(x.i)),()=>{},
      {levels:team.map(x=>x.l),ranks:team.map(x=>x.r),pilot:p,lead,revision216});
    if(r.ok&&checkPilot?.(p)&&revision216===p.revision216)
      document.querySelector('#tabs [data-screen="adventure"]:not(.locked)')?.click();
    return r;
  };
  idleTeam164=async (lead,owner164,valid164)=>{
    if(!valid164())return {ok:false};
    const team=lead.team;
    const result=await doSetTeam(team.map(x=>x.u),team.map(x=>x.i),team.map(x=>String(x.i)),()=>{},
      {levels:team.map(x=>x.l),ranks:team.map(x=>x.r),owner164,valid164,lead});
    if(valid164()&&result.msg!=='已停止自动换队')
      document.querySelector('#tabs [data-screen="adventure"]:not(.locked)')?.click();
    return result;
  };
  let setTeamBusy=false,setTeamDragSeq=0;
  function readFullSaveForTeam(){
    const raw=rawSave();
    if(raw){try{const p=JSON.parse(raw);return PCP&&PCP.unpack?PCP.unpack(p):p}catch(_){}}
    return parsedSave();
  }
  function setTeamBlockWhy(a){
    if(!a)return '还没读到游戏冒险进度，请稍后再试';
    if(a.event)return '当前正在活动里，游戏不允许切换主线队伍';
    if(a.zone)return '当前正在传说区域里，游戏不允许切换主线队伍';
    if(a.tower)return '当前正在对战塔里，游戏不允许切换主线队伍';
    if(a.league)return '当前正在精英联盟里，游戏不允许切换主线队伍';
    return '';
  }
  async function setTeamDrag(srcEl,dstEl,check){
    if(!srcEl||!dstEl||!srcEl.isConnected||!dstEl.isConnected)return false;
    if(!check)try{window.scrollTo(0,0);const sc=document.querySelector('#screen-team.active');if(sc)sc.scrollTop=0}catch(_){}
    await sleep(24);
    let sr=srcEl.getBoundingClientRect(),dr=dstEl.getBoundingClientRect();
    if(!sr.width||!sr.height||!dr.width||!dr.height){
      try{srcEl.scrollIntoView({block:'nearest'})}catch(_){}
      await sleep(24);
      sr=srcEl.getBoundingClientRect();dr=dstEl.getBoundingClientRect();
    }
    if(!sr.width||!sr.height||!dr.width||!dr.height)return false;
    // 若窄屏下滚动导致 #team-mini 激活，落点改用 #team-mini 对应槽位（与源码 re() 一致）
    const mini=document.querySelector('#team-mini.show');
    if(mini&&dstEl.closest('#team-slots')){
      const allS=[...document.querySelectorAll('#team-slots > .slot')];
      const si=allS.indexOf(dstEl);
      const mSlot=si>=0?mini.children[si]:null;
      if(mSlot){const mr=mSlot.getBoundingClientRect();if(mr.width>0&&mr.height>0)dr=mr}
    }
    const sx=sr.left+sr.width/2,sy=sr.top+sr.height/2;
    const dx=dr.left+dr.width/2,dy=dr.top+dr.height/2;
    const pid=200+(++setTeamDragSeq);
    const mk=(type,x,y,btns)=>new PointerEvent(type,{bubbles:true,cancelable:true,pointerId:pid,pointerType:'mouse',isPrimary:true,button:0,buttons:btns,clientX:x,clientY:y});
    if(check)check();
    if(!srcEl.isConnected||!dstEl.isConnected)return false;
    srcEl.dispatchEvent(mk('pointerdown',sx,sy,1));
    await sleep(12);
    document.dispatchEvent(mk('pointermove',sx+(dx>=sx?8:-8),sy+(dy>=sy?8:-8),1));
    await sleep(16);
    document.dispatchEvent(mk('pointermove',dx,dy,1));
    await sleep(20);
    if(check)try{
      check();
      if(!dstEl.isConnected||!srcEl.isConnected){
        document.dispatchEvent(mk('pointermove',-10000,-10000,1));
        document.dispatchEvent(mk('pointercancel',-10000,-10000,0));return false;
      }
    }catch(error){
      // The game treats pointercancel as a drop. Clear the drop zone first.
      document.dispatchEvent(mk('pointermove',-10000,-10000,1));
      document.dispatchEvent(mk('pointercancel',-10000,-10000,0));throw error;
    }
    document.dispatchEvent(mk('pointerup',dx,dy,0));
    await sleep(100);
    return true;
  }
  function setTeamReadSlots(){
    return [...document.querySelectorAll('#team-slots > .slot')].map(el=>el.dataset&&el.dataset.uid?String(el.dataset.uid):null);
  }
  async function setTeamSetSearch(val,eventSearch){
    const inp=eventSearch||document.querySelector('#screen-team.active #pc-search')||document.querySelector('#pc-search');
    if(!inp)return false;
    if(inp.value!==val){
      inp.value=val;
      inp.dispatchEvent(new Event('input',{bubbles:true}));
      await sleep(210);
    }
    return true;
  }
  async function setTeamFindCell(uid,spId,name,eventSearch,check){
    const escUid=String(uid).replace(/\\/g,'\\\\').replace(/"/g,'\\"');
    const sel=(eventSearch?'#evt-pick.open #evt-pc':'#pc-grid')+' .pc-cell[data-uid="'+escUid+'"]';
    check?.();
    const visibleCell=document.querySelector(sel);
    if(visibleCell?.getClientRects().length)return visibleCell;
    if(spId!=null&&Number.isFinite(+spId)){
      check?.();await setTeamSetSearch(String(+spId),eventSearch);
      const c1=await waitSel([sel],1000);
      if(c1)return c1;
    }
    if(name){
      check?.();await setTeamSetSearch(String(name),eventSearch);
      const c2=await waitSel([sel],900);
      if(c2)return c2;
    }
    check?.();await setTeamSetSearch('',eventSearch);
    return await waitSel([sel],600);
  }
  async function runSetTeam(uids,ids,names,sayProg,ctx){
    if(ctx.from!=='boss'&&ctx.teamTarget!=='event')return doSetTeam(uids,ids,names,sayProg,ctx);
    const target=ctx.teamKey;
    const league=ctx.from==='league'&&ctx.teamTarget==='event'&&['kanto','johto','hoenn','sinnoh','unova','kalos'].includes(ctx.region)&&target==='league:'+ctx.region&&ctx.size===6;
    const expected=ctx.cat==='宝可方块首领'?'bloc':ctx.cat==='章节超级团体战'?'zone:'+(9000000+ctx.bid):['传说首领','传说超级团体战'].includes(ctx.cat)?'zone:'+PCC.bossZone(ctx.bid):null;
    if(!league&&(!expected||target!==expected||ctx.from!=='boss'||ctx.teamTarget!=='event'||ctx.auto||ctx.force||!Number.isSafeInteger(ctx.bid)||ctx.bid<=0||ctx.size!==(target==='bloc'?10:6)))return {ok:false,msg:'首领活动队伍参数无效'};
    if(!Array.isArray(uids)||uids.length!==ctx.size||uids.some(uid=>!uid)||new Set(uids.map(String)).size!==ctx.size)return {ok:false,msg:'请选择完整且不重复的队伍'};
    let lease20;
    if(setTeamBusy||busy||!(lease20=autoTake('set-team',60000)))return {ok:false,msg:'其他操作进行中，请稍后再点'};
    setTeamBusy=true;
    const check=()=>{
      if(dead()||paused||document.hidden||!control20.valid(lease20))throw Error('页面已暂停或离开');
      if(league){
        if(!ctx.owner||ctx.owner!==PCP.ugOwner(saveSnapshot))throw Error('存档已切换');
        if(parsedSave()?.adv?.league)throw Error('联盟连战已开始，队伍已锁定');
        if(ctx.tier!==1+(saveSnapshot.league89?.tiers?.[ctx.region]||0)||ctx.tier>5)throw Error('档位已变化，请重新模拟');
      }
    };
    try{
      check();
      const result=await doSetEventTeam(target,ctx.size,uids.map(String),ids,names,sayProg,{ctx,check});
      if(league){
        const saved=await mapActions.wait(()=>{
          check();const t=readFullSaveForTeam()?.eventTeams?.[target];
          return t?.length===6&&t.every((u,i)=>String(u)===String(uids[i]));
        },4500,120);
        if(!saved)throw Error('尚未确认联盟队伍保存');
        return {ok:true,msg:'已核对联盟队伍和顺序，等待你开战'};
      }
      return result;
    }catch(err){return {ok:false,msg:'换队中断，请核对活动队伍：'+String(err.message||err).slice(0,120)}}
    finally{autoFree('set-team',lease20);setTeamBusy=false}
  }
  async function openEventPicker(teamKey,size,opts){
    const {ctx,check}=opts;
    const pick=()=>document.querySelector('#evt-pick.open');
    if(pick())throw Error('请先关闭当前活动编队窗口再试');
    const cat=ctx.cat||'';
    const bid=Number(ctx.bid);
    const league=ctx.from==='league';
    const legend=league||cat==='传说首领'||cat==='章节超级团体战';
    const legMega=cat==='传说超级团体战';
    const screen=(legend)?'map':'raid';
    const click=el=>{
      check();
      if(pick()||!el||el.disabled||el.closest('#evt-go,[data-bb-go],[data-wb-atk],[data-mr-go],[data-mr-hb-go],[data-zone]')||(el.matches('.mp-go')&&!el.hasAttribute('data-bb-team')&&!el.hasAttribute('data-wb-pick')&&!el.hasAttribute('data-lz-team')&&!el.hasAttribute('data-mr-team')))throw Error('没有可用的安全编队入口');
      el.click();
    };
    if(!document.querySelector('#screen-'+screen+'.active')){
      const tab=document.querySelector('#side [data-screen="'+screen+'"]')||document.querySelector('#tabs [data-screen="'+screen+'"]')||document.querySelector('[data-screen="'+screen+'"]')||(legend&&document.querySelector('#chapter-btn'));
      if(!tab)throw Error('找不到游戏「'+(legend?'地图':'团体战')+'」页签');
      click(tab);
    }
    const root=await waitSel(['#screen-'+screen+'.active #'+screen+'-root','#'+screen+'-root','#screen-'+screen+'.active'],4000);
    if(!root)throw Error('无法进入游戏的'+(legend?'地图':'团体战')+'页面');
    let selector;
    if(league){
      const region='.rg.open[data-rg="'+ctx.region+'"]';
      const tab=await waitSel(['#screen-map.active '+region],2000);
      if(!tab)throw Error('该地区尚未解锁');
      if(!tab.classList.contains('active'))click(tab);
      if(!await mapActions.wait(()=>root.querySelector(region+'.active'),1800))throw Error('无法确认联盟地区');
      const row=await waitSel(['#screen-map.active .mp-row[data-ch="L"]'],1800);
      if(!row)throw Error('找不到联盟入口');
      if(!row.classList.contains('sel'))click(row);
      const elite=await waitSel(['#screen-map.active [data-lg-view="elite"]'],1800);
      if(!elite)throw Error('联盟精英尚未开放，请先通关该地区并解锁地下');
      if(!elite.classList.contains('on'))click(elite);
      selector='[data-lg-team="'+ctx.region+'"]';
      const entry=await waitSel(['#screen-map.active '+selector],1800);
      const fight=root.querySelector('[data-league="'+ctx.region+'"]');
      if(!entry||!fight||+fight.dataset.tier!==ctx.tier||fight.disabled)throw Error('当前地区或精英档位不匹配');
    }else if(legend){
      selector='[data-lz-team="'+teamKey.slice(5)+'"]';
      if(!root.querySelector(selector)){
        const row='.mp-row[data-ch="Z'+teamKey.slice(5)+'"]';
        if(!root.querySelector(row)){
          const region=[...root.querySelectorAll('.rg.open[data-rg], .rg[data-rg]')].find(el=>el.dataset.rg===ctx.region);
          if(region){click(region);await sleep(250)}
        }
        const zone=root.querySelector(row);
        if(!zone)throw Error('地图中找不到该传说区域，请先打开对应地区并确认已解锁');
        click(zone);
        await sleep(250);
        if(!root.querySelector(selector)&&root.querySelector('[data-lz-view="zone"]')){click(root.querySelector('[data-lz-view="zone"]'));await sleep(200)}
      }
    }else if(legMega){
      selector='[data-mr-team="'+bid+'"]';
      if(!root.querySelector(selector)){
        const panel=root.querySelector('.rh-pn[data-pn]:not([data-pn="mega"])');
        if(panel){click(panel.querySelector('[data-raid-close]'));await sleep(350)}
        const drawer=root.querySelector('[data-raid-drawer="mega"]');
        if(drawer){click(drawer);await sleep(350)}
      }
    }else if(teamKey==='bloc'){
      selector='[data-bb-team]:not([data-bb-go])';
      const panel=root.querySelector('.rh-pn[data-pn]');
      if(panel&&panel.dataset.pn!=='bloc'){const x=panel.querySelector('[data-raid-close]');if(x){click(x);await sleep(350)}}
      if(!root.querySelector('#bloc-root')&&!root.querySelector(selector)){
        const banner=root.querySelector('[data-raid-page="bloc"]');
        if(!banner)throw Error('团体战页面没有宝可方块入口，请确认活动已解锁');
        click(banner);await sleep(400);
      }
    }else{
      throw Error('未知的事件队伍类型：'+teamKey+' / '+cat);
    }
    const button=await waitSel(['#screen-'+screen+'.active #'+screen+'-root '+selector, '#'+screen+'-root '+selector, '#screen-'+screen+'.active '+selector, selector],3500);
    if(!button)throw Error('没有找到该首领的编队入口，请确认已登录、活动开放且当前首领匹配');
    click(button);
    const opened=pick()||await waitSel(['#evt-pick.open'],1800);
    check();
    const shown=Number(opened?.querySelector('#evt-pick-head .evt-leg img[data-id]')?.dataset.id);
    if(shown&&teamKey.startsWith('zone:')&&shown!==bid&&PCC.bossZone(shown)!==PCC.bossZone(bid))throw Error('首领已切换，已停止换队');
    if(!opened)throw Error('游戏没有打开活动编队窗口');
    return opened;
  }
  fillOpenPicker=async(picker,target,team,valid,names,expectedOwner,context216)=>{
    let lease20;
    for(let attempt=0;;attempt++){
      if(!valid()||dead()||document.hidden)return '已停止自动选队';
      if(!setTeamBusy&&!busy&&(lease20=autoTake('set-team',60000)))break;
      if(attempt>=12)return '其他操作进行中，请点继续换队';
      await sleep(100);
    }
    setTeamBusy=true;
    const world=target==='wb'||target==='zone:493',event=target==='candy'||target==='bloc',pair=/^(raid|fete15):/.test(target),boss=target.startsWith('zone:')&&!world;
    const initial216=event?PCP.eventSignature(snapshot20(),target):'';
    let verifiedRaw,verifiedOrder;
    const check=()=>{
      if(dead()||document.hidden||conflict103()||!valid()||!control20.valid(lease20))throw Error('已停止自动选队');
      if(!world&&!event&&!pair&&!boss)return;
      const raw=rawSave();
      if(raw&&raw===verifiedRaw)return;
      if(!raw)throw Error('进度尚未确认');
      const state=PCP.unpack(JSON.parse(raw)),owner=expectedOwner||saveSnapshot?.seed;
      if(!owner||state.trainer?.id!==owner.id||state.trainer?.since!==owner.since)throw Error('账号已变更');
      // The worker can still hold the previous phase while a drop is saving.
      if(boss&&(!context216?.tag||PCC.bossStage(context216.tag,PCP.slim(state))!==context216.stage))
        throw Error('首领阶段已变化，请重新打开编队');
      if(event&&(!initial216||initial216!==PCP.eventSignature(PCP.slim(state),target)))throw Error('成员状态已变化');
      const need=new Map(team.map(m=>[String(m.u),m.i]));
      if(target==='wb'&&team.some(m=>state.wb?.used?.[m.u])||
         target!=='bloc'&&state.candy?.run?.mons?.some(m=>need.has(String(m.src)))||
         state.under?.slots?.some(slot=>slot?.mons?.some(m=>need.has(String(m.uid)))))throw Error('成员已经出战或派遣');
      for(const m of state.mons||[])if(m&&need.get(String(m.uid))===m.id)need.delete(String(m.uid));
      if(need.size)throw Error('成员已离队或形态改变');
      verifiedOrder=state.eventTeams?.[target];
      verifiedRaw=raw;
    };
    try{
      const uids=team.map(mon=>String(mon.u));
      // Moving a member causes a new save. Wait at the drop boundary,
      // then revalidate the lease, owner, picker and roster before any action.
      const settle214=target.startsWith('under:')?async()=>{
        for(let i=0;i<30&&saveApplied!==saveSequence;i++){
          if(dead()||document.hidden||paused||pureAFK||conflict103()||!control20.valid(lease20)||!picker.isConnected||!picker.classList.contains('open'))break;
          await sleep(50);
        }
        check();
      }:async(index,uid)=>{
        // The native grid can paint before the save. Never let a visual
        // change alone authorize the next drag, including when clearing.
        const ok=await mapActions.wait(()=>{
          check();
          const slots=Array.from(picker.querySelectorAll('#evt-team > .slot'),n=>n.dataset.uid||'');
          return slots.length===uids.length&&slots[index]===uid&&Array.isArray(verifiedOrder)&&
            verifiedOrder.length<=slots.length&&slots.every((u,i)=>u===String(verifiedOrder[i]??''));
        },2500,80);
        if(!ok)throw Error('格子与保存未同步，请手动核对');
      };
      const result=await doSetEventTeam(target,team.length,uids,team.map(mon=>mon.i),names,()=>{},{picker,check,settle214});
      if(result?.ok===false)return result.msg;
      if(target.startsWith('under:'))await settle214();
      for(let attempt=0;attempt<15;attempt++){
        check();const saved=readFullSaveForTeam()?.eventTeams?.[target];
        if(saved?.length===uids.length&&saved.every((uid,index)=>String(uid)===uids[index]))return target.startsWith('under:')?'地下 3 只已选好 · 尚未出发':'已核对出战队伍 · 未开战';
        await sleep(250);
      }
      return '格子已核对，存档尚未确认';
    }catch(error){return '换队暂停 · '+error.message}
    finally{setTeamBusy=false;autoFree('set-team',lease20)}
  };
  // 先保证所有目标都在队，再按顺序移动，避免换入同种个体时错误挤走队友。
  function nextEventMove(current,wanted,members){
    if(wanted.length>current.length||new Set(wanted).size!==wanted.length)throw Error('队伍格数或成员重复异常');
    const keep=new Set(wanted);
    const missing=wanted.filter(uid=>!current.includes(uid));
    if(missing.length){
      for(const uid of missing){
        const to=current.findIndex(old=>old&&!keep.has(old)&&members.get(old)?.i===members.get(uid).i);
        if(to>=0)return {uid,to};
      }
      const empty=current.indexOf('');
      const to=empty>=0?empty:current.findIndex(old=>!keep.has(old));
      if(to<0)throw Error('没有可替换的位置');
      return {uid:missing.includes(wanted[to])?wanted[to]:missing[0],to};
    }
    const to=wanted.findIndex((uid,i)=>current[i]!==uid);
    return to<0?null:{uid:wanted[to],to};
  }
  // Check the final team first. Only clear incompatible outgoing members,
  // never an intended member. Re-read all slot positions after each move.
  function bossBlocker(current,wanted,members,rule){
    const keep=new Set(wanted);
    const missing=wanted.filter(uid=>!current.includes(uid));
    return current.findIndex(uid=>uid&&!keep.has(uid)&&members.has(uid)&&
      missing.some(next=>!PCC.teamLegal([members.get(uid),members.get(next)],rule)));
  }
  fillRaid88=async(zone,uids,guard)=>{
    const teamKey='zone:'+zone;
    const matches=()=>{
      const src=readFullSaveForTeam(),actual=src?.eventTeams?.[teamKey];
      if(!uids.every(u=>src?.mons?.some(m=>String(m.uid)===u))||src?.candy?.run?.mons?.some(m=>uids.includes(String(m.src))))return false;
      return actual?.length===6&&uids.every((u,i)=>String(actual[i])===u);
    };
    if(setTeamBusy||busy||!guard())throw Error('其他操作进行中');
    if(matches())return matches;
    const edit=document.querySelector('#screen-map.active [data-lz-team="'+zone+'"]');
    if(!edit||edit.disabled||!edit.getClientRects().length)throw Error('找不到这场团战的编队入口');
    const byUid=new Map(saveSnapshot.mons.map(m=>[String(m.u),m]));
    const ids=uids.map(u=>byUid.get(u)?.i);
    if(ids.some(id=>!id))throw Error('队员数据未同步');
    setTeamBusy=true;
    let picker;
    try{
      edit.click();
      picker=await mapActions.wait(()=>document.querySelector('#evt-pick.open'),2000);
      if(!picker)throw Error('编队页未打开');
      const check=()=>{
        const id=+picker.querySelector('#evt-pick-head .evt-leg img[data-id]')?.dataset.id;
        if(!guard(picker)||!picker.isConnected||!picker.classList.contains('open')||id&&id!==zone-9000000)throw Error('目标或操作状态变化');
      };
      check();
      await doSetEventTeam(teamKey,6,uids,ids,[],()=>{},{picker,check});
      check();
      if(!await mapActions.wait(matches,4000,100))throw Error('游戏尚未保存推荐队');
      return matches;
    }finally{
      setTeamBusy=false;
      if(picker?.classList.contains('open')&&guard(picker))picker.querySelector('[data-evt-close]')?.click();
    }
  };
  // Only a deliberate press after a complete simulation may open this
  // region's existing editor. Never navigate, challenge or confirm a battle.
  placeLeague216=async({region,tier,team,names,valid,report})=>{
    const root=document.querySelector('#screen-map.active');
    const edit=root?.querySelector('[data-lg-team="'+region+'"]');
    const fight=root?.querySelector('[data-league="'+region+'"]');
    const target='league:'+region,uids=team.map(m=>String(m.u));
    const matches=()=>edit?.isConnected&&fight?.isConnected&&root.matches('.active')&&
      root.querySelector('.rg.open.active[data-rg="'+region+'"]')&&edit.dataset.lgTeam===region&&
      fight.dataset.league===region&&+fight.dataset.tier===tier&&!fight.disabled;
    if(!matches()||edit.disabled||!edit.getClientRects().length||!fight.getClientRects().length||edit.closest('[data-league],[data-zone],#evt-go')||
       document.querySelector('#evt-pick.open'))return '请先打开对应地区的下一档精英联盟';
    if(!snapshot20()||rawSave()!==saveRaw||!valid(saveSnapshot))return '状态变化，请重新试算';
    if(setTeamBusy||busy)return '其他操作进行中';
    const lease=autoTake('set-team',60000);
    if(!lease)return '其他页面或操作占用中';
    setTeamBusy=true;
    let picker,notice,halt=false,verified,saved;
    const interrupt=e=>{if(e.isTrusted)halt=true};
    const leave=()=>{halt=true};
    const check=()=>{
      if(halt)throw Error('已停止，保留当前格子');
      if(!matches()||!control20.valid(lease)||conflict103()||document.hidden||dead()||paused||pureAFK||
         navigator.onLine===false||document.querySelector('#modal-root.open')||!valid())
        throw Error('页面、目标或同步状态变化');
      if(picker&&(picker!==document.querySelector('#evt-pick.open')||!notice?.isConnected||
         picker.querySelector('#evt-pick-head .evt-leg,#evt-pick-head .wb-leg')))throw Error('编队窗口已变化');
      const raw=rawSave();
      if(!raw)throw Error('进度尚未确认');
      if(raw!==verified){
        const state=PCP.unpack(JSON.parse(raw));
        if(state.adv?.league||!valid(PCP.slim(state)))throw Error('队伍、账号或档位已变化');
        saved=state.eventTeams?.[target]||[];
        verified=raw;
      }
    };
    const order=()=>[...picker.querySelectorAll('#evt-team > .slot')].map(s=>s.dataset.uid||'');
    const settle=async(index,uid)=>{
      // A DOM drop alone is not a receipt. Stop on an uncertain write.
      const ok=await mapActions.wait(()=>{
        check();
        const slots=order();
        return slots.length===6&&(index===undefined||slots[index]===uid)&&Array.isArray(saved)&&
          saved.length<=6&&slots.every((u,i)=>u===String(saved[i]??''));
      },2500,80);
      if(!ok)throw Error('格子与保存未同步，请手动核对');
    };
    document.addEventListener('pointerdown',interrupt,true);
    document.addEventListener('keydown',interrupt,true);
    document.addEventListener('visibilitychange',leave);
    let message='换队中断，请核对联盟队伍';
    try{
      check();edit.click();
      picker=await mapActions.wait(()=>document.querySelector('#evt-pick.open #evt-pick-head')?.closest('#evt-pick'),2000);
      if(!picker)throw Error('未打开联盟编队');
      notice=nativeHint('league216');
      notice.innerHTML='<span role="status"></span> <button type="button" style="min-height:38px">停止换队</button>';
      if(halt||!valid()||!matches()||!control20.valid(lease))throw Error('选队已取消');
      picker.querySelector('[data-pcp=league216]')?.remove();
      picker.querySelector('#evt-pick-head').after(notice);
      const say=text=>{notice.firstChild.textContent=text;report(text)};
      notice.querySelector('button').onclick=e=>{
        e.stopPropagation();if(e.isTrusted){halt=true;say('已停止，保留当前格子')}
      };
      check();
      const result=await doSetEventTeam(target,6,uids,team.map(m=>m.i),names,say,{picker,check,ctx:{region},settle214:settle});
      if(!result?.ok)throw Error(result?.msg||'未能换队');
      await settle();check();
      if(order().some((u,i)=>u!==uids[i]))throw Error('队伍顺序已变化');
      message='已核对联盟六人和顺序，未开战';
    }catch(e){message='换队中断 · '+e.message}
    finally{
      document.removeEventListener('pointerdown',interrupt,true);
      document.removeEventListener('keydown',interrupt,true);
      document.removeEventListener('visibilitychange',leave);
      setTeamBusy=false;autoFree('set-team',lease);
      if(notice?.isConnected){
        notice.textContent=message;
        const obs=new window.MutationObserver(()=>{
          if(!picker.classList.contains('open')||!notice.isConnected){notice.remove();obs.disconnect()}
        });
        if(picker.classList.contains('open'))obs.observe(picker,{attributes:true,attributeFilter:['class'],childList:true,subtree:true});
        else notice.remove();
      }
    }
    return message;
  };
  async function doSetEventTeam(teamKey,size,uids,ids,names,sayProg,opts){
    if(conflict103())return {ok:false,msg:conflictMsg103};
    sayProg('正在打开活动编队窗口…');
    const picker=opts.picker||await openEventPicker(teamKey,size,opts);
    let closed=false;
    const observer=new window.MutationObserver(records=>{
      if(records.some(record=>!record.oldValue?.split(/\s+/).includes('open'))||!picker.classList.contains('open'))closed=true;
    });
    observer.observe(picker,{attributes:true,attributeFilter:['class'],attributeOldValue:true});
    const check=()=>{
      opts.check();
      if(closed||!picker.isConnected||!picker.classList.contains('open'))throw Error('活动编队窗口已关闭或切换');
    };
    const slots=()=>[...picker.querySelectorAll('#evt-team > .slot')];
    const read=()=>slots().map(slot=>slot.dataset.uid||'');
    const previousQuery=picker.querySelector('#evt-search')?.value||'';
    try{
      const grid=await waitSel(['#evt-pick.open #evt-pc'],1500);
      for(let i=0;i<30&&(slots().length!==size||!picker.querySelector('#evt-search'));i++){check();await sleep(40)}
      const search=picker.querySelector('#evt-search');
      check();
      if(!grid||!search||slots().length!==size)throw Error('活动编队格数或搜索区域不正确，预期 '+size+' 格');
      const source=readFullSaveForTeam(),members=new Map((source?.mons||[]).map(mon=>[String(mon.uid),{i:mon.id,u:mon.uid,s:!!mon.shiny}]));
      const team=uids.map(uid=>members.get(uid));
      const rule=teamKey.startsWith('league:')?PCC.BOSSRULE.league:picker.querySelector('#evt-pick-head .evt-legends')?PCC.BOSSRULE.elite:PCC.BOSSRULE.plain;
      if(teamKey.startsWith('league:')&&uids.some(u=>!saveSnapshot?.mons?.some(m=>String(m.u)===u&&m.w==='box'&&(!saveSnapshot.league89?.link||m.link89===(saveSnapshot.league89.link===opts.ctx.region)))))throw Error('队员已被占用或不属于可用地区');
      if(teamKey.startsWith('under:')){
        const bay=Number(teamKey.slice(6)),roster=PCP.ugRoster(liveUgSnap216(PCP.slim(source)));
        if(!roster.valid(uids,bay)||team.some(m=>!m)||!PCC.teamLegal(team,PCC.BOSSRULE.ug))throw Error('地下队员已被占用或今日已出发');
      }else if(team.some(mon=>!mon)||!PCC.teamLegal(team,rule))throw Error('队伍形态、人数或上场条件冲突');
      if(teamKey==='wb'&&uids.some(uid=>source.wb?.used?.[uid]))throw Error('成员今天已经出战');
      await sleep(200);
      const seen=new Map();
      for(let step=0;step<5*size+2;step++){
        check();
        const before=read(),signature=JSON.stringify(before);
        if(before.length!==size)throw Error('编队窗口已变化');
        const clear=bossBlocker(before,uids,members,rule);
        if(clear>=0){
          if(seen.get(signature)>=2)throw Error('第 '+(clear+1)+' 格原队员未能移出，请点继续换队');
          seen.set(signature,(seen.get(signature)||0)+1);
          sayProg('移出冲突的原队员 · 第 '+(clear+1)+' 格');
          await setTeamDrag(slots()[clear],picker.querySelector('#evt-pc'),check);
          if(opts.settle214)await opts.settle214(clear,'');
          for(let i=0;i<12&&JSON.stringify(read())===signature;i++){await sleep(50);check()}
          continue;
        }
        const move=nextEventMove(before,uids,members);
        if(!move)break;
        const {uid,to}=move,index=uids.indexOf(uid),position=before.indexOf(uid);
        const label=(team[index].s?'闪光':'')+(names?.[index]||('#'+team[index].i));
        if(seen.get(signature)>=2)throw Error('第 '+(to+1)+' 格未能放入'+label+'，请检查筛选和占用');
        seen.set(signature,(seen.get(signature)||0)+1);
        sayProg((position<0?'换入':'调整顺序')+' · '+label+' → '+(to+1)+' 号位');
        const cell=position>=0?slots()[position]:await setTeamFindCell(uid,ids?.[index],names?.[index],picker.querySelector('#evt-search')||search,check);
        check();
        if(JSON.stringify(read())!==signature)continue;
        if((!cell||cell.classList.contains('evt-lock'))&&seen.get(signature)<2){
          await sleep(220);check();continue;
        }
        if(!cell||cell.classList.contains('evt-lock'))throw Error('找不到可上场的「'+label+'」，请检查筛选、占用和组队限制');
        if(!cell.isConnected||cell.dataset.uid!==uid)continue;
        await setTeamDrag(cell,slots()[to],check);
        if(opts.settle214)await opts.settle214(to,uid);
        check();
        for(let wait=0;wait<10&&JSON.stringify(read())===signature;wait++){
          await sleep(50);check();
        }
      }
      if(nextEventMove(read(),uids,members))throw Error('编队仍有变化，请继续换队');
      for(let index=size-1;index>=uids.length;index--){
        check();
        if(read()[index])await setTeamDrag(slots()[index],grid,check);
      }
      check();
      const final=read();
      if(final.length!==size||final.some((uid,index)=>uid!==(uids[index]||'')))throw Error('最终成员或出战顺序与推荐不一致，请在活动编队窗口核对');
      try{offerSave('set-team',true)}catch(_){}
      return {ok:true,msg:'已放进 '+teamKey+'：'+uids.length+' 只（已核对顺序，未开战）'};
    }finally{
      observer.disconnect();
      if(!closed&&picker.classList.contains('open')){
        if(!opts.picker){
          const input=picker.querySelector('#evt-search');
          if(input&&input.value!==previousQuery){input.value=previousQuery;input.dispatchEvent(new Event('input',{bubbles:true}))}
          if(picker.isConnected&&picker.classList.contains('open'))picker.querySelector('[data-evt-close]')?.click();
        }
        else if(opts.picker){try{check();const input=picker.querySelector('#evt-search');if(input)await setTeamSetSearch(previousQuery,input)}catch(_){}}
      }
    }
  }
  // Each main-party drag is planned against the freshly rendered slots.
  // Prefer replacing the conflicting outgoing form directly. Only remove
  // a member first if no single legal swap can resolve a multi-form conflict.
  function storyMove(current,wanted,by){
    const present=current.filter(Boolean),keep=new Set(wanted);
    const legal=list=>PCC.teamLegal(list.filter(Boolean).map(uid=>by.get(uid)),PCC.BOSSRULE.plain);
    if(present.some(u=>!by.has(u)))throw Error('队伍成员已变化，请重新计算');
    const missing=wanted.filter(u=>!present.includes(u));
    const outgoing=current.map((u,i)=>u&&!keep.has(u)?i:-1).filter(i=>i>=0);
    for(const uid of missing){
      const at=wanted.indexOf(uid),empty=current.indexOf(null);
      const choices=[...outgoing];
      if(empty>=0)choices.push(empty);
      if(choices.includes(at))choices.unshift(at);
      for(const to of choices){
        const next=current.slice();next[to]=uid;
        if(legal(next))return {uid,to};
      }
    }
    if(outgoing.length&&present.length>1){
      const i=outgoing.find(i=>missing.some(u=>!legal([current[i],u])))??outgoing.at(-1);
      return {uid:current[i],remove:true};
    }
    if(missing.length)throw Error('没有可用位置，请核对队伍限制');
    const to=wanted.findIndex((u,i)=>current[i]!==u);
    return to<0?null:{uid:wanted[to],to};
  }
  async function doSetTeam(uids,ids,names,sayProg,ctx={}){
    if(conflict103())return {ok:false,msg:conflictMsg103};
    if(setTeamBusy||busy)return {ok:false,msg:'上一次换队或重置操作还在进行中，请稍候'};
    if(!Array.isArray(uids)||!uids.length||uids.length>6||uids.some(u=>!u)||new Set(uids.map(String)).size!==uids.length)
      return {ok:false,msg:'名单不完整或重复，请重新配队'};
    const wanted=uids.map(String),S=readFullSaveForTeam();
    const why=setTeamBlockWhy(S?.adv);
    if(why)return {ok:false,msg:why};
    const snap=PCP.slim(S),roster=PCC.storyRoster(snap,true);
    const once=ctx.once216||ctx.story216,strict=!!(once||ctx.pilot?.saved216);
    const owner=once?.owner||ctx.pilot?.owner;
    const equal=(a,b)=>a?.length===6&&b?.length===6&&a.every((v,i)=>v!=null&&String(v)===String(b[i]));
    if(strict&&(!owner||PCP.ugOwner(snap)!==owner||wanted.length!==6||
       !equal(S.team,once?.before||saveSnapshot?.team)||once&&(!once.valid()||ctx.once216&&wanted[0]!==String(S.team[0]))))
      return {ok:false,msg:'原队或账号已变化，请重新检查'};
    if(ctx.lead){
      const latest=PCFarm150.teams163(snap,PCP.ugDate()).get(ctx.lead.carry);
      if(PCP.ugOwner(snap)!==(ctx.pilot?.owner??ctx.owner164)||!latest||latest.some((m,i)=>String(m.u)!==wanted[i]))
        return {ok:false,msg:'原队或车头已变化'};
    }
    const by=new Map(snap.mons.map(m=>[String(m.u),m]));
    const eligible=new Map(roster.pool.map(m=>[String(m.u),m]));
    const team=wanted.map(u=>eligible.get(u));
    if(team.some(m=>!m)||!PCC.teamLegal(team,PCC.BOSSRULE.plain))return {ok:false,msg:'有成员已被占用、受地区限制或形态冲突，请重新配队'};
    if(team.some((m,i)=>m.i!==ids?.[i]||ctx.levels&&ctx.levels[i]!==m.l||ctx.ranks&&ctx.ranks[i]!==m.r)||
      ctx.autoSwitch!=null&&ctx.autoSwitch!==snap.training.autoSwitch||ctx.front!=null&&ctx.front!==snap.story.unlocked)
      return {ok:false,msg:'成员、等级或冒险设置已变化，请刷新后重新配队'};
    const same=list=>list.length===wanted.length&&list.every((uid,i)=>String(uid)===wanted[i]);
    if(same(S.team||[]))return {ok:true,msg:'当前队伍和出战顺序已一致，无需更换'};
    let lease20;
    if(!(lease20=autoTake('set-team',30000)))return {ok:false,msg:'其他操作进行中，请稍后再试'};
    setTeamBusy=true;
    let cancelled=false,search=null,oldQuery='',changed=false;
    const screen216=document.querySelector('#screen-team.active'),x216=scrollX,y216=scrollY,top216=screen216?.scrollTop;
    const seen216=new Set(),day216=strict&&PCP.ugDate();
    let expected216=S.team?.slice(),verified216=-1;
    // A second gesture needs the exact first drop in both the native slots and
    // the parsed save. A different valid team is a takeover, never a new base.
    const synced216=current=>{
      const live=snapshot20();
      if(!live||rawSave()!==saveRaw||!equal(live.team,current))return false;
      if(verified216!==saveApplied){
        const pool=new Map(PCC.storyRoster(live,true).pool.map(m=>[String(m.u),m]));
        const away=new Set([...(live.under?.slots||[]).flatMap(x=>x?.mons||[]),...(live.candy?.run?.mons||[])].map(String));
        if(PCP.ugOwner(live)!==owner||live.story?.chapter!==snap.story?.chapter||live.story?.unlocked!==snap.story?.unlocked||
           wanted.some((uid,i)=>{
             const m=pool.get(uid);
             return !m||away.has(uid)||m.i!==ids[i]||m.l!==team[i].l||m.r!==team[i].r;
           }))throw Error('成员状态已变化，请重新检查');
        verified216=saveApplied;
      }
      return true;
    };
    const confirmed216=ids=>{
      const raw=rawSave()===saveRaw&&parsedSave()||readFullSaveForTeam();
      const t=raw?.trainer;
      return !!t&&PCP.ugOwner({seed:{since:t.since??'',id:t.id??''}})===owner&&equal(raw.team,ids);
    };
    const until=Date.now()+24000;
    let stopped216=false;
    const cancel=e=>{
      if(!e.isTrusted)return;
      stopped216=(!cancelled||stopped216)&&!!ctx.story216&&e.target===ctx.story216.stopButton;
      cancelled=true;
    };
    const check=()=>{
      if(strict&&(conflict103()||day216!==PCP.ugDate()||navigator.onLine===false||saveSnapshot?.rst?.battleShiny||PCP.ugOwner(saveSnapshot)!==owner||
          document.querySelector('#modal-root.open')||once&&!once.valid(changed)))throw Error('状态已变化，停止换队');
      if(ctx.lead&&(ctx.valid164&&!ctx.valid164()||Date.now()>=ctx.lead.until||window.__pcpAutoResetState?.()?.on||window.__pcpFlow108?.blocked()))throw Error('计划结束或手动接管');
      if(cancelled||dead()||document.hidden||paused||!control20.valid(lease20)||ctx.pilot&&(!checkPilot?.(ctx.pilot)||ctx.pilot.revision216!==ctx.revision216)||!document.querySelector('#screen-team.active')||document.querySelector('#evt-pick.open'))throw Error('已停止自动换队');
      if(Date.now()>until)throw Error('换队等待超时，请检查当前名单');
    };
    const slots=()=>[...document.querySelectorAll('#team-slots > .slot')];
    const signature=()=>JSON.stringify(setTeamReadSlots());
    document.addEventListener('pointerdown',cancel,true);
    document.addEventListener('keydown',cancel,true);
    try{
      if(!document.querySelector('#screen-team.active')){
        sayProg('正在打开队伍…');
        const tab=document.querySelector('#tabs [data-screen="team"]')||document.querySelector('[data-screen="team"]');
        if(!tab)throw Error('没有找到队伍页签');
        tab.click();
      }
      if(!await waitSel(['#screen-team.active #team-slots > .slot'],2500))throw Error('队伍页面未加载');
      check();
      if(!once){window.scrollTo(0,0);document.querySelector('#screen-team.active').scrollTop=0}
      search=document.querySelector('#screen-team.active #pc-search');oldQuery=search?.value||'';
      const clear=document.querySelector('#screen-team.active #pc-active [data-clear="all"]');
      if(clear){clear.click();await sleep(160);check()}
      if(oldQuery)await setTeamSetSearch('');
      const seen=new Map();
      for(let step=0;step<30;step++){
        check();
        const current=setTeamReadSlots(),sig=JSON.stringify(current);
        if(strict&&(current.length!==6||current.some(u=>!u)||new Set(current).size!==6))throw Error('队伍未满或重复，请先核对');
        if(strict&&!equal(current,expected216))throw Error('队伍发生其他变化，停止换人');
        if(!current.length||current.length<wanted.length&&current.every(Boolean)){await sleep(90);continue}
        if(same(current.filter(Boolean))){
          offerSave('set-team',true);
          for(let k=0;k<12;k++){
            await sleep(120);check();
            if(signature()!==sig)break;
            if(strict?confirmed216(wanted):same(readFullSaveForTeam()?.team||[]))return {ok:true,msg:'已核对 '+wanted.length+' 只主线队员及出战顺序'};
          }
          if(signature()===sig)return {ok:false,unknown216:strict,msg:'界面顺序正确，游戏存档尚未确认'};
          continue;
        }
        if(strict){
          if(seen216.has(sig))throw Error('换队未确认，不重复拖动');
          for(let k=0;k<12&&!synced216(current);k++){
            if(signature()!==sig)throw Error('队伍发生其他变化，停止换人');
            if(rawSave()!==saveRaw)offerSave('set-team',false);
            await sleep(100);check();
          }
          if(signature()!==sig||!synced216(current)||!confirmed216(current))throw Error('名单与同步进度不一致');
          seen216.add(sig);
        }
        const move=storyMove(current,wanted,by);
        if(strict&&move?.remove)throw Error('需要先移出成员，已保留完整队伍');
        if(!move)break;
        if((seen.get(sig)||0)>=3)throw Error('队伍没有响应，请检查筛选及上场限制');
        seen.set(sig,(seen.get(sig)||0)+1);
        const {uid,to,remove}=move,from=current.indexOf(uid),i=wanted.indexOf(uid);
        const label=names?.[i]||'#'+by.get(uid).i;
        sayProg(remove?'正在移出冲突成员':'正在安排 '+label+' 到第 '+(to+1)+' 位');
        const cell=from>=0?slots()[from]:await setTeamFindCell(uid,ids[i],label,null,check);
        check();
        if(signature()!==sig)continue;
        if(!cell||cell.classList.contains('away')||cell.classList.contains('ug-out'))throw Error('无法选入 '+label+'，请检查占用或地区限制');
        if(!cell.isConnected||cell.dataset.uid!==uid)continue;
        const dst=remove?document.querySelector('#screen-team.active #pc-grid'):slots()[to];
        if(!dst)throw Error('目标位置已变化');
        const ready=()=>{
          check();
          if(strict&&(once&&!once.valid()||signature()!==sig||!synced216(current)||!confirmed216(current)||cell.dataset.uid!==uid||
            cell.classList.contains('away')||cell.classList.contains('ug-out')))throw Error('拖动前队伍已变化');
        };
        ready();changed=true;
        const sent=await setTeamDrag(cell,dst,strict?ready:check);
        if(strict&&!sent)throw Error('未确认拖动，请核对队伍');
        for(let k=0;k<10&&signature()===sig;k++){await sleep(50);check()}
        if(strict){
          if(signature()===sig)throw Error('换队未确认，不重复拖动');
          expected216=current.slice();
          if(from>=0)expected216[from]=current[to];
          expected216[to]=uid;
        }
      }
      throw Error('未能确认最终顺序，请核对队伍');
    }catch(err){return {ok:false,unknown216:strict&&changed,msg:String(err.message||err).slice(0,80)}}
    finally{
      if(changed)try{offerSave('set-team',true)}catch(_){}
      // The explicit stop is ours. Any other gesture returns the search
      // field and scroll to the player without overwriting their edits.
      const restore=()=>!cancelled||stopped216&&!document.hidden&&!conflict103()&&owner===PCP.ugOwner(saveSnapshot);
      if(restore()&&search?.isConnected&&document.querySelector('#screen-team.active'))try{await setTeamSetSearch(oldQuery,search)}catch(_){}
      if(restore()&&strict&&screen216?.matches('#screen-team.active')&&screen216.isConnected){
        screen216.scrollTop=top216;window.scrollTo(x216,y216);
      }
      document.removeEventListener('pointerdown',cancel,true);
      document.removeEventListener('keydown',cancel,true);
      autoFree('set-team',lease20);setTeamBusy=false;
    }
  }
  onWin('message',async e=>{
    // 先筛 pcp 类型，避免其它面板消息（如 wild-lock-queue）在非 ORG 源时误触未闭包到的 pcpFromPanel
    if(!e.data||e.data.pcp!=='set-team')return;
    if((e.data.ctx?.from==='boss'||e.data.ctx?.teamTarget==='event')&&(e.source!==document.querySelector('iframe[data-pcp=panel]')?.contentWindow||!PCP_TK||e.data.tk!==PCP_TK||e.origin!==ORG2))return;
    let fromPanel=false;
    try{fromPanel=typeof pcpFromPanel==='function'&&pcpFromPanel(e)}catch(_){fromPanel=false}
    // 0.4.28：只认规划器自己的来源、面板本身，或与本页随机握手口令完全相同的 tk；不再接受任意非空 tk
    if(e.origin!==ORG&&e.origin!==ORG2&&!fromPanel&&!(typeof PCP_TK==='string'&&PCP_TK&&e.data.tk===PCP_TK))return;
    const reply=(ok,msg,done)=>{try{e.source&&e.source.postMessage({pcp:'set-team-st',ok:!!ok,msg:String(msg||''),done:!!done,ctx:e.data.ctx||null},'*')}catch(_){}};
    const r=await runSetTeam(e.data.uids,e.data.ids,e.data.names,m=>reply(true,m,false),e.data.ctx||{});
    reply(r.ok,r.msg,true);
  });
  // ---- 0.2.9.11：自动重置嵌进悬浮条同一行 ----
  const AR={on:false,user:false,tgt:'',runs:0,fail:0,base:null,why:'',nextAt:0,lastNode:-1,q:[],group:null,pre:0,preKey:'',armed:null,armSkip:null};
  const ar=document.createElement('div');ar.setAttribute('data-pcp','autorst');ar.style.cssText='display:flex;flex:1;min-width:0;align-items:center;gap:6px;flex-wrap:wrap';
  const cnt=(S,g,sh)=>{const v=((S&&S.mega||{})[sh?'s':'g']||{})[g];return Array.isArray(v)?(+v[0]||0)+(+v[1]||0):(+v||0)};
  let QCACHE=[];
  readQueue87=()=>QCACHE;
  const loadQ=()=>{try{
    const before=QCACHE,apply=o=>{if(QCACHE===before){QCACHE=Array.isArray(o?.pcpMegaQ)?o.pcpMegaQ:[];refreshDex216?.()}};
    if(globalThis.browser)browser.storage.local.get('pcpMegaQ').then(apply,()=>{});
    else chrome.storage.local.get('pcpMegaQ',apply);
  }catch(e){}return QCACHE};
  try{window.__pcpOnCh((c,a)=>{if(a==='local'&&c.pcpMegaQ){QCACHE=Array.isArray(c.pcpMegaQ.newValue)?c.pcpMegaQ.newValue:[];refreshDex216?.();refreshReset()}})}catch(e){}
  loadQ();
  // 目标从开头就连着草丛：只打开头那几格草丛，遇到训练家就重置（比等到最后一个目标格快）
  const OPENLAB='算好最合算处重置';
  const rstTxt=(x,last,S,X)=>{const li=X&&X.LIVE&&S?pcpLiveInfo(X.LIVE,x,S):null;if(li&&li.spot)return PCP.stoneCheck(X.LIVE,x.tag,S).text;const idx=li&&li.idx.length?li.idx:x.idx;return idx&&idx[0]===0?OPENLAB:`第${last}个地点后重置`};
  let menu185;
  function rotomResetRows(s,a,now){
    if(!s?.wildGifts||!Number.isInteger(a?.unlocked))return [];
    const out=[],base=s.dexCaught?.includes(479);
    for(const rule of PCP.rotomRoutes){
      const {id,key,chapter,place}=rule;
      if(chapter>a.unlocked||!PCP.eventOpen104(rule,s,now)||s.dexCaught?.includes(id)||s.dexShiny?.includes(id))continue;
      const repeat=!!(s.wildGifts[key]||a.gifts?.[key]);
      if(id!==479&&!base&&!repeat)continue;
      out.push({rule,repeat,desc:place+' · 抓到后回巨人洞窟',section:'洛托姆 · 现在可刷',
        v:'rotom:'+id,t:PCP.huntNames.get(id)});
    }
    return out;
  }
  function tgts(){
    const S=parsedSave(),X=window.__pcpFarmNow?.(),L=X?.LIVE,ci=S?.adv?.chapter,F=X?.F;
    const out=[],seen=new Set(),local=F?.ci===ci&&!F?.mode?F?.list||[]:[];
    const rows=mapActions?.catalog(L,arguments[0])||[];
    const now=Date.now();
    const nodeKey=!arguments[0]&&rows.length&&JSON.stringify([ci,S?.mega?.g,S?.mega?.s,blockWhy(S?.adv),S?.adv?.nodes?.map(n=>[n?.type,n?.name,n?.find?.gem]),QCACHE]);
    if(nodeKey&&menu185?.until>now&&menu185.snapshot===saveSnapshot&&menu185?.adv===S?.adv&&menu185?.rows===rows&&menu185.key===nodeKey&&menu185.local===local&&menu185.L===L)return menu185.out;
    const icons={day:'☀️白天',night:'🌙夜间',sun:'🌞晴天',rain:'🌧️雨天',fog:'🌫️雾天',storm:'⛈️雷暴',gale:'🌬️大风',snow:'❄️下雪',blizzard:'🌨️暴风雪'};
    for(const here of [true,false])for(const r of rows){
      const {k,kind,when}=r,raid=kind==='raid';
      if(here!==(ci===r.ci&&!raid)||seen.has(k))continue;
      if(kind==='combo'){
        const group=here?r.ds.map(d=>{
          const x=local.find(x=>x.gems.includes(d.k));
          return x&&{...x,gems:[d.k],names105:d.names};
        }):[];
        if(group.some(x=>!x))continue;
        out.push({...r,section:'🔗 一起刷',v:'joint:'+r.ci,t:'🔗 '+r.keys.map(k=>(L.gz[k]||k).replace('进化石','石')).join('＋')+' · '+r.ch,x:here?{...group[0],gems:r.keys,idx:group.flatMap(x=>x.idx)}:null,group});
        continue;
      }
      if(r.alternate178&&(!F||F.ci!==ci||F.mode))continue;
      // Drop eligibility comes from the ranked route and actual wild nodes.
      // Farm prediction can still be pending or belong to the previous chapter.
      const x=here&&(kind==='drop'&&L?.drops&&S?.adv?.nodes?.length
        ?(!blockWhy(S.adv)&&localStone180(r,S)?.x)
        :local.find(x=>x.kind===kind&&x.gems.includes(k)));
      if(here&&!x)continue;
      const n=!r.onlyS&&!cnt(S,k,false),sh=!cnt(S,k,true);
      if(!n&&!sh)continue;
      const q=x&&QCACHE.find(q=>q.k===k&&(q.want==='s'?sh:q.want==='n'?n:true));
      const label=(L.gz?.[k]||k).replace(/进化石/,'石');
      const t=(q?'📋 ':raid?'⚔️ ':kind==='spot'?'❓ ':'💎 ')+label+' · '+(n&&sh?'普通＋✨异色':n?'普通':'✨异色')+(when?' · '+(icons[when]||when):'')+(here?'':' · '+L.ch[r.ci][0]);
      out.push({...r,v:(q?'q:':raid?'raid:':here?'m:':'go:'+r.ci+':')+k,t,section:raid?'⚔️ 开放中团战':here?'📍 本章可刷':'🗺️ 其他章节',x:x?{...x,gems:[k],names105:r.names}:null,qk:q?.k,want:q?.want});
      seen.add(k);
    }
    out.sort((a,b)=>(a.qk?QCACHE.findIndex(q=>q.k===a.k):Infinity)-(b.qk?QCACHE.findIndex(q=>q.k===b.k):Infinity));
    out.splice(out.findIndex(t=>!t.x)<0?out.length:out.findIndex(t=>!t.x),0,{v:'loop',t:'🔁 整章循环'});
    out.push(...rotomResetRows(saveSnapshot,S?.adv,now));
    let until=(Math.floor(now/3600000)+1)*3600000;
    for(const r of Object.values(saveSnapshot?.roam?.at||{}))if(r?.until>now)until=Math.min(until,+r.until);
    if(nodeKey)menu185={until,rows,key:nodeKey,local,L,out,snapshot:saveSnapshot,adv:S?.adv};
    return out;
  }
  function resetOptions(targets){
    const groups=new Map();
    for(const t of targets){
      const key=t.section||(t.x?'本章超级石':'其他循环');
      if(!groups.has(key))groups.set(key,[]);
      groups.get(key).push(t);
    }
    // Keep unavailable wild stones discoverable without making them runnable.
    const L=window.__pcpFarmNow?.()?.LIVE,S=parsedSave();
    if(L?.drops&&S?.adv&&L.routes105?.r){
      const present=new Set(targets.map(t=>t.k));
      for(const d of L.drops)for(const k of [d.gem].flat()){
        if(present.has(k))continue;
        if(cnt(S,k,false)&&cnt(S,k,true))continue;
        const label='暂不可刷';
        if(!groups.has(label))groups.set(label,[]);
        const night=d.when==='night'&&PCP.wildPhaseAt()!=='night';
        const paths=L.routes105?.r?.[k]?.filter(x=>x.kind==='wild'&&x.ci<=S.adv.unlocked)||[];
        let reason=night?'夜间开放':'等待可用路线';
        if(d.when==='rain'&&paths.length){
          const wet=paths.find(p=>p.nodes.some(n=>PCP.stoneSky(p.ci,n.nm,Date.now(),saveSnapshot?.roam)==='rain'));
          reason=!wet?'目标路线等雨天':wet.ci===S.adv.chapter&&!localStone180({k,kind:'drop',ci:wet.ci},S)?'雨天 · 本轮无目标草丛':'雨天 · 请核对野生池与树果';
        }
        groups.get(label).push({v:'off:'+k,disabled:true,t:(L.gz?.[k]||k).replace('进化石','石')+' · '+reason});
        present.add(k);
      }
    }
    return [...groups].map(([label,list])=>`<optgroup label="${esc2(label)}">${list.map(t=>`<option value="${esc2(t.v)}"${t.disabled?' disabled':''}${t.v===AR.tgt?' selected':''}>${esc2(t.t)}</option>`).join('')}</optgroup>`).join('');
  }
  // Independent of the route worker and the reminder list. No new timers.
  let meter30=null,goal30=null;
  // Spot rolls use a battle cooldown, independent of the wild drop meter.
  // Index public chapter names once per data table. Never poll or roll a reward.
  let spotTable214,spotRoutes214;
  function spotMeter214(S,L,ci,tag){
    if(spotTable214!==L){
      const routes=new Map();
      for(const r of L.spots||[]){
        const [region,node]=r.at.split(':');
        for(const [id,c] of Object.entries(L.ch||{})){
          if(c[1]!==region||!Object.hasOwn(c[2]||{},node))continue;
          if(!routes.has(+id))routes.set(+id,[]);
          routes.get(+id).push({r,node});
        }
      }
      spotRoutes214=routes;spotTable214=L;
    }
    const gap=L.spotGap;
    if(!Number.isSafeInteger(gap)||gap<=0)return;
    let selected;
    for(const {r,node} of spotRoutes214.get(ci)||[]){
      const key=r.gem;
      if(tag&&key!==tag||cnt(S,key,false)&&cnt(S,key,true))continue;
      const check=PCP.stoneCheck(L,key,S);
      const ready=check.waiting;
      if(!tag&&!ready&&(check.block||!S.adv.nodes?.some(n=>n?.name===node)))continue;
      const cond=!ready&&r.when?window.__pcpStoneCondition?.({when:r.when,idx:[0]},{ci,nodeNames:[node]}):null;
      if(!tag&&cond&&!cond.ok)continue;
      if(ready||!selected||key==='medichamite')selected={key,check,cond};
      if(ready)break;
    }
    if(!selected)return;
    const {key,check,cond}=selected;
    const name=(L.gz?.[key]||key).replace('进化石','石');
    const snap=typeof saveSnapshot==='undefined'?null:saveSnapshot;
    const plan=PCP.spotForecast2111(L,key,S,check,snap,S.adv.chapter);
    const blocked=check.block?check.text:cond&&!cond.ok?cond.text||'等待时段或天气':'';
    const status=blocked||plan.title;
    const text='💎 '+name+' · '+status+(blocked||!plan.detail?'':'\n'+plan.detail);
    const brief=name+' '+(blocked?'暂停':plan.brief);
    return {name,done:plan.progress,gap:100,text,brief,known:Number.isFinite(plan.progress)};
  }
  function clearMeter214(line){
    line?.querySelector('[data-pcp=mini-stone]')?.remove();
    meter30?.remove();meter30=null;goal30=null;
  }
  function liveStone30(){
    const S=parsedSave(),x=AR.x,L=window.__pcpFarmNow?.()?.LIVE;
    const ci=S?.adv?.chapter;
    const spot=AR.on&&x?.kind==='spot';
    const trip=spot&&ci===83&&AR.trip?.key===x.tag&&AR.trip.home===AR.home105&&
      AR.trip.id===S.trainer?.id&&AR.trip.since===S.trainer?.since;
    const active=AR.on&&x&&(spot||x.kind==='drop')&&(ci===AR.home105||trip)&&owner179(S)===AR.owner105;
    const manual=!AR.on&&!AR.moving&&ci!=null&&!S.adv.event&&!S.adv.zone&&!S.adv.tower&&!S.adv.league;
    if(!L||!S?.trainer||paused||pureAFK||(!active&&!manual)){
      if(meter30)clearMeter214(meter30.parentElement);
      return;
    }
    const view=spot||manual?spotMeter214(S,L,manual?ci:AR.home105,manual?null:x.tag):null;
    if(!view&&(spot||manual)){
      if(meter30)clearMeter214(meter30.parentElement);
      return;
    }
    const line=meter30?.parentElement||document.querySelector('[data-pcp=minbar]');
    const clear=()=>clearMeter214(line);
    if(!line)return clear();
    if(view){
      goal30=null;
      return drawMeter214(line,view.name,view.done,view.gap,view.known,view.text,view.brief);
    }
    const tag=x.tag,key=x.gems?.[0],n=Math.max(0,Math.floor(+S.mega?.n?.[tag]||0));
    if(!key||!tag||!Number.isSafeInteger(n))return clear();
    const d=L.drops?.find(v=>(v.tag||v.gem)===tag&&[v.gem].flat().includes(key));
    if(!d?.rate||!L.key)return clear();
    const gems=[d.gem].flat(),dry=PCP.wildGemDry(S.mega,tag,gems,n);
    const chance=PCP.wildGemChance(d.rate,dry);
    const signature=JSON.stringify([AR.owner105,S.trainer.since,S.trainer.id,key,tag,AR.home105,d.rate,dry-n,gems.map(g=>[cnt(S,g,false),cnt(S,g,true)])]);
    if(!goal30||goal30.signature!==signature||n<goal30.start||n>=goal30.total){
      const roll=PCP.mkRoll(L.key,S.trainer.since,S.trainer.id);
      const hit=PCP.predictGem(roll,'gem:',tag,gems,d.rate,n,S.mega,L.shinyFirst,2,1)?.next;
      goal30={signature,start:n,total:hit?hit.at+1:Infinity,hit};
    }
    const left=goal30.total-n,total=dry+left,ok=Number.isFinite(total)&&left>0,name=(L.gz?.[key]||key).replace('进化石','石');
    let eta='';
    if(ok)try{eta=liveEta33?.(x,left,S,AR.home105)||''}catch(_){eta='用时待估算'}
    const next=goal30.hit,hitLabel=next?(L.gz?.[next.g]||next.g).replace('进化石','石')+' '+(next.sh?'异色':'普通'):'';
    const text='💎 '+name+' · '+(ok?dry+'/'+total+' · 预计再 '+left+' 次 → '+hitLabel:'连续未掉 '+dry+' 次')+' · 下次 '+(+(chance*100).toFixed(2))+'%'+(eta?'\n'+eta:'');
    drawMeter214(line,name,dry,total,ok,text,name+' '+dry+(ok?'/'+total:''));
  }
  function drawMeter214(line,name,dry,total,ok,text,brief){
    if(!meter30){
      meter30=document.createElement('div');
      meter30.dataset.pcp='stone-live';
      meter30.style.cssText='order:-11;flex:0 0 100%;box-sizing:border-box;width:100%;min-width:0;padding:5px 8px;background:#103349;border-radius:8px;color:#e7faff;font:700 13px/18px system-ui;position:sticky;top:0;z-index:2;pointer-events:auto';
      meter30.innerHTML='<div></div><div role="progressbar" aria-valuemin="0" style="height:8px;margin-top:3px;border-radius:6px;background:#061522;box-shadow:0 0 0 1px #7095ae;overflow:hidden"><div style="height:100%;background:linear-gradient(90deg,#43a0ff,#43edc5)"></div></div>';
    }
    if(meter30.parentNode!==line)line.prepend(meter30);
    const clock=line.querySelector('.pcp-mini-copy');
    const bar=meter30.lastChild;
    const same=bar.hidden===!ok&&(!ok||bar.getAttribute('aria-valuenow')===String(dry)&&
      bar.getAttribute('aria-valuemax')===String(total));
    if(same&&meter30.firstChild.textContent===text&&(!clock||clock.querySelector('[data-pcp=mini-stone]')?.textContent===brief))return;
    meter30.firstChild.style.whiteSpace='pre-line';
    meter30.firstChild.textContent=text;
    if(clock){
      let note=clock.querySelector('[data-pcp=mini-stone]');
      if(!note){note=document.createElement('span');note.dataset.pcp='mini-stone';clock.appendChild(note)}
      note.textContent=brief;
      note.style.cssText='width:100%;text-align:center;white-space:nowrap;font:700 11px/13px system-ui;color:#a9f7ed;padding-bottom:4px;'+(ok?'background:linear-gradient(to right,#43edc5 '+(100*dry/total)+'%,#44566b 0) bottom / 100% 3px no-repeat':'');
    }
    bar.hidden=!ok;
    if(ok){
      bar.setAttribute('aria-label',name);bar.setAttribute('aria-valuenow',dry);bar.setAttribute('aria-valuemax',total);
      bar.firstChild.style.width=100*dry/total+'%';
    }
  }
  function paintLive30(){try{liveStone30()}catch(_){clearMeter214(meter30?.parentElement)}}
  onWin('pcp-save-ready',paintLive30);
  onWin('pcp-pause',paintLive30);
  function arPaint(prepared){
    paintLive30();
    if(!AR.on&&!AR.moving&&AR.pickChapter!=null&&parsedSave()?.adv?.chapter!=null&&AR.pickChapter!==parsedSave().adv.chapter){
      const prev=AR.display177;
      const same=prev?.owner===PCP.ugOwner(saveSnapshot)&&prev?.t?.k&&
        (prepared||tgts()).find(t=>t.k===prev.t.k&&t.kind===prev.t.kind&&t.x&&t.ci===parsedSave().adv.chapter&&t.want===prev.t.want&&t.keys?.join()===prev.t.keys?.join());
      const remote=!same&&AR.user&&prev?.t?.kind==='drop'&&prev.t.k&&prev.owner===PCP.ugOwner(saveSnapshot)&&
        (prepared||tgts()).find(t=>t.k===prev.t.k&&t.kind===prev.t.kind&&t.kind==='drop'&&!t.x);
      const chosen=same||remote;
      AR.user=!!chosen;AR.pickChapter=chosen?parsedSave().adv.chapter:null;if(chosen)AR.tgt=chosen.v;AR.why='';
    }
    const T=AR.on||AR.moving?[{v:AR.tgt}]:(Array.isArray(prepared)?prepared:tgts());if(!T.length){ar.innerHTML='';return}if(!AR.on&&!AR.moving&&(!AR.tgt||!T.some(t=>t.v===AR.tgt)||(!AR.user&&AR.tgt!==T[0].v)))AR.tgt=T[0].v;
    const cur=T.find(t=>t.v===AR.tgt);
    if(!AR.on&&!AR.moving)AR.display177=cur?.k?{owner:PCP.ugOwner(saveSnapshot),chapter:parsedSave()?.adv?.chapter,t:cur}:null;
    let hint=AR.why;
    if(!hint&&cur?.rule){
      hint=cur.desc;
    }else if(!hint&&cur?.hunt)hint=PCP.unlockRule(saveSnapshot,cur.hunt)?'先重置解锁，再狙击 · 自动用树果':'闪光狙击会自动使用树果';
    const X=window.__pcpFarmNow&&window.__pcpFarmNow();const conditions=cur&&cur.x&&X&&X.F&&window.__pcpStoneCondition?(cur.group||[cur.x]).map(x=>window.__pcpStoneCondition(x,X.F)).filter(c=>c&&!c.ok):[];const condition=conditions[0];
    const stoneName=AR.on&&AR.x?.gems?.map(k=>(X?.LIVE?.gz?.[k]||k).replace('进化石','石')).join('＋');
    let html;if(AR.on||AR.moving){html=`<button type="button" data-a="stop" class="pcp-stop" aria-label="停止自动重置">停止</button><span style="font:600 11px/1.2 sans-serif;opacity:.95"><strong style="color:#8ee8dd">${esc2(stoneName||(AR.moving?'切换中':'循环中'))}</strong> · 已尝试 ${AR.runs} 次${AR.rule?' · '+esc2(PCP.huntNames.get(AR.rule.id)):''}${AR.why?' · '+esc2(AR.why):''}${AR.lockGap!=null?' · 距锁闪交接还差 '+AR.lockGap+' 只':''}</span>`}
    else html=`<button type="button" data-a="go" class="pcp-go">${cur?.kind==='raid'?'前往挑战':cur?.k&&!cur.x?'前往开刷':'自动重置'}</button><label class="pcp-target"><b>${esc2((cur?.t||T[0].t).split(' · ')[0])}<small>${esc2([cur?.x&&cur?.k?'本章':'',...(cur?.t||T[0].t).split(' · ').slice(1).reverse()].filter(Boolean).join(' · '))}</small></b><select data-a="tgt" aria-label="自动重置目标">${resetOptions(T)}</select></label>${hint?`<span style="font:600 11px/1.5 system-ui;color:#ffd666">${esc2(hint)}</span>`:''}` ;
    if(!AR.on&&cur?.x?.kind==='spot'&&!cur.group&&parsedSave()?.adv?.unlocked>=83)
      html+='<button type="button" class="pcp-go" style="white-space:normal;max-width:100%" data-a="trip">↔ 巨人洞窟练级往返</button>';
    if(condition&&!condition.ok)html+=`<span style="background:#a40000;color:white;border:2px solid #ffdf00;font-weight:900;padding:4px">&#9888; ${esc2(condition.text)}</span>`;if(ar.dataset.h!==html){ar.dataset.h=html;ar.innerHTML=html;queueMap()}}
  const esc2=x=>String(x??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  // 预备打开「进度」：目标段最后一格野生（node === stopAt）遇到非异色怪时提前打开地图并准备好 .mp-restart；
  // 游戏源码 ys() 在 #screen-map 打开期间继续后台推进该场战斗且跳过收尾动画，结算完成瞬间 Ee() 同步更新 #side-chapter，0ms 点 .mp-restart
  function disarmMap(backToAdv){const was=AR.armed;AR.armed=null;if(was){AR_METRICS.disarms++;if(backToAdv&&mapActive())closeProgressSync()}}
  function preArmMap(ch,stopAt,total){
    if(busy||arBusy||mapActive()||paused||document.hidden||dead())return false;
    let lease20;
    if(!(lease20=autoTake('reset',1000)))return false;
    try{
      window.__pcpResettingUntil=Date.now()+600;
      const ok=openMapSync(String(ch));
      if(!ok){closeProgressSync();return false}
      AR.armed={ch:+ch,stopAt,total,at:Date.now()};
      AR_METRICS.preArms++;
      return true;
    }catch(_){try{closeProgressSync()}catch(__){}return false}
    finally{autoFree('reset',lease20)}
  }
  function arStop(why,completed=false){AR.checkedMons=null;AR.moving=0;mapActions.remember?.();if(AR.on&&AR.x&&completed)mapActions.home('刷石完成',null,{giant83:true});AR.epoch=(AR.epoch||0)+1;disarmMap(true);AR.on=false;AR.armSkip=null;arObsOff();arIvOff();AR.why=why;arPaint();window.__pcpRetargetHUD?.()}
  // Compare the trainer and the selected stone, not the entire counter stream.
  function owner179(live){
    const tr=live?.trainer;
    return tr?PCP.ugOwner({seed:{since:tr.since??'',id:tr.id??''}}):null;
  }
  function eligible179(live,t){
    if(!live?.adv||!Number.isInteger(live.adv.unlocked)||live.adv.unlocked<t.ci)return false;
    return (t.keys||[t.k]).every(k=>{
      const want=t.qk?t.want:null;
      const normal=!cnt(live,k,false),shiny=!cnt(live,k,true);
      return want==='n'?normal:want==='s'?shiny:normal||shiny;
    });
  }
  // Rebuild the selected stone from this chapter's actual nodes. Ranking is
  // allowed to change on arrival. It must not invalidate a usable target.
  function localStone180(t,S){
    const L=window.__pcpFarmNow?.()?.LIVE;
    if(!L?.drops||S?.adv?.chapter!==t.ci||!S.adv.nodes?.length)return null;
    const one=(k,names)=>{
      const spot=t.kind==='spot',d=spot?L.spots?.find(a=>a.gem===k):L.drops.find(a=>[a.gem].flat().includes(k));
      if(!d||cnt(S,k,false)&&cnt(S,k,true))return null;
      const x={kind:spot?'spot':'drop',tag:spot?k:d.tag||d.gem,gems:[k],when:d.when||null};
      const li=pcpLiveInfo(L,x,S);
      if(!li?.idx?.length)return null;
      x.idx=li.idx;
      if(names?.length&&li.idx.some(i=>names.includes(S.adv.nodes[i]?.name)))x.names105=names;
      return x;
    };
    if(t.kind==='combo'){
      const group=t.ds.map(d=>one(d.k,d.names));
      if(!group.length||group.some(x=>!x))return null;
      return {...t,group,x:{...group[0],gems:t.keys,idx:group.flatMap(x=>x.idx)}};
    }
    const x=one(t.k,t.names);if(!x)return null;
    const q=QCACHE.find(a=>a.k===t.k&&(a.want==='n'?!cnt(S,t.k,false):a.want==='s'?!cnt(S,t.k,true):true));
    return {...t,x,qk:q?.k,want:q?.want,v:(q?'q:':'m:')+t.k};
  }
  function arStart(trip=false,resuming=false,pin=null,confirmed180=null){if(AR.on||arBusy||AR.moving||dead()||document.hidden||conflict103()||navigator.onLine===false||!tabOwner.tick()||window.__pcpFlow108?.blocked())return;if(pureAFK||!mapActions.canYield()){AR.why=pureAFK?'值守中':'闪光狙击优先';arPaint();return}if(paused){AR.why='规划器已暂停';arPaint();return}const S=arReadSave(false,true);const why=blockWhy(S&&S.adv);if(why){AR.why=why;arPaint();return}
    AR.armed=null;AR.armSkip=null;AR.lockGap=null;
    AR.rule=null;AR.trip=null;AR.lastSpot=null;AR.lastMap=null;AR.epoch=(AR.epoch||0)+1;
    const shown=!resuming&&AR.display177?.t.v===AR.tgt?AR.display177:null;
    const route=shown?.t;
    let direct=!!(route?.k&&!route.x&&route.kind!=='raid'&&Number.isInteger(route.ci));
    if(direct&&route.kind==='drop')pin={key:route.k,ci:route.ci};
    const here=route?.k&&route.kind!=='raid'&&S.adv.chapter===route.ci;
    const moved=shown&&shown.chapter!==S.adv.chapter;
    const staleLocal=moved&&!here&&route.kind==='drop'&&route.x&&Number.isInteger(route.ci);
    const movedRows=moved&&!here&&route.kind==='drop'&&eligible179(S,route)&&owner179(S)===shown.owner
      ?mapActions.catalog(window.__pcpFarmNow?.()?.LIVE,{key:route.k,ci:S.adv.chapter,fallbackCi:route.ci,dropOnly:true}):[];
    const sameStone=movedRows.find(a=>a.k===route.k&&a.kind==='drop'&&a.ci===S.adv.chapter);
    const requested=confirmed180||(here?route:sameStone?{...sameStone,qk:route.qk,want:route.want}:null);
    if(requested){
      const owner=shown?.owner??PCP.ugOwner(saveSnapshot);
      if(!owner||owner179(S)!==owner||PCP.ugOwner(saveSnapshot)!==owner||S.adv.chapter!==requested.ci||!eligible179(S,requested)){
        AR.why='训练家、所在章或缺失石头已变化';arPaint();return;
      }
    }
    const local180=requested&&localStone180(requested,S);
    if(local180&&requested.qk&&(local180.qk!==requested.qk||local180.want!==requested.want)){
      AR.why='刷石队列已更改，请重新选择';arPaint();return;
    }
    // SR27: the visible local option can outlive its chapter. Never reuse old node indexes.
    let rebound=null;
    if((staleLocal||direct&&moved&&AR.user&&route.kind==='drop')&&!local180&&shown.owner&&shown.owner===PCP.ugOwner(saveSnapshot)){
      const row=movedRows.find(a=>a.kind==='drop'&&a.k===route.k&&a.ci===route.ci);
      if(row){
        const q=QCACHE.find(a=>a.k===route.k&&(a.want==='n'?!cnt(S,a.k,false):a.want==='s'?!cnt(S,a.k,true):true));
        if(staleLocal&&(q?.k!==route.qk||q?.want!==route.want)){AR.why='刷石队列已更改，请重新选择';arPaint();return}
        rebound={...row,v:route.v,x:null,qk:route.qk,want:route.want};
        direct=true;
      }
    }
    // SR27 A deliberate remote selection survives a stale origin. Recheck
    // the trainer, route, ownership and fresh chapter below before travelling.
    if(moved&&!here&&!local180&&direct&&route.kind==='drop'&&(AR.user||rebound)&&shown.owner&&shown.owner===owner179(S)&&
       shown.owner===PCP.ugOwner(saveSnapshot)&&eligible179(S,route))shown.chapter=S.adv.chapter;
    else if(moved&&!here&&!local180&&route.kind!=='raid'&&shown.owner===owner179(S)){
      offerSave('reset-chapter',false);
      AR.why='本章没有所选目标，已刷新路线';AR.user=false;AR.pickChapter=null;arPaint();return;
    }
    const t=local180||rebound||tgts(pin).find(t=>t.v===AR.tgt);
    if(local180){AR.tgt=t.v;AR.pickChapter=t.ci;AR.user=true}
    const selected=route||t;
    if(direct&&!local180){
      const live=arReadSave(false,true);
      let reason='';
      if(!live?.adv||!shown.owner||owner179(live)!==shown.owner||PCP.ugOwner(saveSnapshot)!==shown.owner)reason='训练家进度未确认，未换区';
      else if(!t||t.k!==route.k||t.ci!==route.ci||t.kind!==route.kind||t.keys?.join('|')!==route.keys?.join('|'))reason='当前时段或路线已变化，未换区';
      else if(!eligible179(live,t))reason='章节未解锁或所选石头已获得，未换区';
      else if(live.adv.chapter!==shown.chapter&&live.adv.chapter!==route.ci)reason='地图仍在切换，已暂停前往';
      if(reason){AR.why=reason;arPaint();return}
    }
    const arrived=!!local180||resuming&&t?.x&&S?.adv?.chapter===t.ci&&S!==saveObject&&owner179(S)===PCP.ugOwner(saveSnapshot)&&eligible179(S,t);
    if(!direct&&!arrived&&selected?.k&&(S!==saveObject||saveApplied!==saveSequence||!t)){
      // Keep the exact selection while the save and chapter workers catch up.
      // Never let the menu's default choice replace a pending user click.
      const owner=shown?.owner??PCP.ugOwner(saveSnapshot),chapter=shown?.chapter??saveObject?.adv?.chapter;
      const epoch=AR.epoch,choice=AR.tgt;
      if(!owner||!Number.isInteger(chapter)){AR.why='等待读取训练家和章节';arPaint();return}
      AR.transfer106=null;AR.moving=epoch;AR.why='正在同步进度，完成后自动启动';arPaint();
      const active=()=>AR.epoch===epoch&&AR.moving===epoch&&AR.tgt===choice&&!paused&&!pureAFK&&!document.hidden&&!dead()&&!conflict103()&&navigator.onLine!==false;
      let observed=-1;
      const check=()=>{
        if(!active())return 'cancel';
        const live=arReadSave(false);
        if(live!==saveObject||saveApplied!==saveSequence||!live?.adv){
          offerSave('menu-check',false);return false;
        }
        if(PCP.ugOwner(saveSnapshot)!==owner||live.adv.chapter!==chapter)return 'changed';
        if(observed!==saveApplied){observed=saveApplied;window.__pcpFarmTick?.()}
        const x=tgts(pin).find(a=>a.v===choice);
        if(!x)return false;
        return x.k===selected.k&&x.kind===selected.kind&&x.ci===selected.ci&&
          x.keys?.join('|')===selected.keys?.join('|')&&x.slot===selected.slot&&x.want===selected.want?'ready':'changed';
      };
      mapActions.wait(check,12000,150).then(result=>{
        if(AR.moving!==epoch)return;
        const ok=result==='ready'&&active()&&saveApplied===saveSequence&&arReadSave(false)===saveObject&&PCP.ugOwner(saveSnapshot)===owner;
        AR.moving=0;
        if(ok){arStart(trip,resuming,pin);if(!AR.on&&!AR.moving)arPaint();return}
        AR.why=result==='changed'?'训练家、章节或目标已更换，已停止':'未确认原目标，已停止';arPaint();
      }).catch(()=>{if(AR.moving===epoch)arStop('同步未完成，已停止')});
      return;
    }
    if(!t||!local180&&shown&&(shown.owner!==PCP.ugOwner(saveSnapshot)||shown.chapter!==S.adv.chapter&&S.adv.chapter!==t.ci)){AR.why='未确认原目标，已停止';arPaint();return}
    if(isShinyBattleNow(S)||PCP.wildShinyEnemy(S.adv)||S.adv.paused||S.adv.pending||!mapActions.takeStone()||arCheckHandoff(S).yield){
      AR.why='等待当前战斗或预约交接完成';arPaint();return;
    }
    if(t.rule&&(t.disabled||!saveSnapshot?.seed||S!==saveObject||saveApplied!==saveSequence||rawSave()!==saveRaw||owner179(S)!==PCP.ugOwner(saveSnapshot))){
      offerSave('rotom',false);AR.why='请等待目标和存档同步';arPaint();return;
    }
    if(!resuming)AR.loopRetry106=false;
    mapActions.cancel();
    if(t.k&&!t.x){
      const owner=PCP.ugOwner(saveSnapshot),epoch=AR.epoch;
      const valid=()=>{
        if(AR.epoch!==epoch||AR.on||paused||pureAFK||document.hidden||dead()||conflict103()||navigator.onLine===false||
           !saveSnapshot||PCP.ugOwner(saveSnapshot)!==owner||!mapActions.routeFree())return false;
        const live=arReadSave(false,true);
        return !!live?.adv&&(!direct||owner179(live)===owner&&eligible179(live,t)&&
          (live.adv.chapter===shown.chapter||live.adv.chapter===t.ci))&&!arCheckHandoff(live).yield;
      };
      const report=msg=>{if(epoch===AR.epoch&&!AR.on){AR.why=msg;arPaint()}};
      if(t.kind==='raid')return mapActions.raid(t.k,t.slot,owner,report);
      AR.transfer106={owner,key:t.k,detail:{home176:t.ci,kind:t.kind,trip:!!trip,queued:!!QCACHE.find(q=>q.k===t.k&&(q.want==='n'?!cnt(S,t.k,false):q.want==='s'?!cnt(S,t.k,true):true)),joint:t.kind==='combo'?t.keys.slice().sort().join('|'):null,loopRetry:!!AR.loopRetry106}};
      AR.moving=epoch;AR.runs=0;window.__pcpFlow108?.keep(window.__pcpResetTicket108());report('正在前往'+(t.label||window.__pcpFarmNow?.()?.LIVE?.ch?.[t.ci]?.[0]||'目标章节'));
      let failure178='';
      const journey=S.adv.chapter===t.ci?Promise.resolve(true):
        mapActions.travel(t.ci,valid,(resuming?'恢复刷石':'手动刷石')+' · '+(window.__pcpFarmLabel?.(t.k)||t.k),msg=>{failure178=msg});
      journey.then(async ok=>{
        if(!ok&&arReadSave(false,true)?.adv?.chapter===t.ci&&valid())ok=true;
        if(!ok||!valid())return report(failure178||'切图未完成，未启动重置');
        const targetPin=t.kind==='drop'?{key:t.k,ci:t.ci}:pin;
        let observed=-1;
        const hit=()=>{
          if(!valid())return 'cancel';
          const live=arReadSave(false,true);
          if(live?.adv?.chapter===t.ci&&window.__pcpFarmNow?.()?.LIVE?.drops){
            if(owner179(live)!==owner||!eligible179(live,t))return 'cancel';
            if(blockWhy(live.adv)||live.adv.pending||live.adv.paused||PCP.wildShinyEnemy(live.adv))return false;
            return localStone180(t,live);
          }
          if(live?.adv?.chapter!==t.ci||parsedSave()?.adv?.chapter!==t.ci||saveApplied!==saveSequence){
            // Do not replace an in-flight destination read with every new battle.
            if(saveApplied===saveSequence)offerSave('menu-arrival',false);
            return false;
          }
          if(live!==saveObject&&(owner179(live)!==owner||!eligible179(live,t)))return 'cancel';
          if(observed!==saveApplied){observed=saveApplied;window.__pcpFarmTick?.()}
          return tgts(targetPin).find(a=>a.x&&a.k===t.k&&a.ci===t.ci&&a.kind===t.kind);
        };
        AR.pickChapter=t.ci;report('已到达，正在核对刷石地点');
        const found=hit()||await mapActions.wait(hit,12000,180);
        if(AR.moving!==epoch)return;
        if(!valid())return report('已暂停，请核对训练家、闪光预约与目标持有数');
        const local=found||hit();
        if(!local||local==='cancel'){
          const a=arReadSave(false,true)?.adv;
          return report(PCP.wildShinyEnemy(a)?'正在打异色，未重置':!a?.nodes?.length?'章节地点尚未载入，未重置':'本章未找到所选石头的有效地点，未重置');
        }
        if(AR.transfer106?.detail?.queued&&!local.qk)return report('原刷石队列已更改，未重置');
        if(t.kind==='combo'&&t.keys.join()!==local.keys.join())return report('组合石头已变化，未重置');
        AR.moving=0;AR.display177=null;AR.tgt=local.v;AR.pickChapter=t.ci;AR.user=true;
        arStart(trip,true,targetPin,window.__pcpFarmNow?.()?.LIVE?.drops?local:null);
      }).catch(()=>report('未确认目标，已停止')).finally(()=>{if(AR.moving===epoch){AR.moving=0;mapActions.remember?.();arPaint()}});
      return;
    }
    if(t.rule){
      AR.rule=t.rule;AR.checkedMons=saveSnapshot.mons;AR.repeat=t.repeat;AR.localOnly=false;
      AR.owner=JSON.stringify(saveSnapshot.seed);
      AR.owned=new Set(saveSnapshot.mons.filter(m=>m.i===t.rule.id).map(m=>m.u));
    }
    AR.on=true;arObsOn();arIvOn();AR.runs=0;AR.fail=0;AR.why=t.rule?t.t:'过目标就重置';
    AR.home105=S.adv.chapter;AR.owner105=PCP.ugOwner(saveSnapshot);AR.key105=t.k;
    AR.kind106=t.kind;AR.joint106=t.kind==='combo'?t.keys.slice().sort().join('|'):null;
    AR.base=t&&t.x?t.x.gems.map(g=>[g,cnt(S,g,false),cnt(S,g,true)]):null;AR.x=t&&t.x||null;AR.group=t&&t.group||null;AR.pre=0;AR.preKey='';AR.qk=t&&t.qk||null;AR.want=t&&t.want||'both';
    if(trip&&AR.x?.kind==='spot'&&!AR.group&&S.trainer&&S.adv.unlocked>=83){
      AR.trip={key:AR.x.tag,home:S.adv.chapter,id:S.trainer.id,since:S.trainer.since};
    }
    window.__pcpRetargetHUD?.();
    window.__pcpFlow108?.keep(window.__pcpResetTicket108());
    AR.nextAt=AR.tgt==='loop'?Date.now()+jitter(30000,45000):0;arPaint();arFastCheck()}
  ar.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(!b)return;e.stopPropagation();if(b.dataset.a==='stop')arStop('你点了停止');else if(b.dataset.a==='go'||b.dataset.a==='trip')arStart(b.dataset.a==='trip')},true);
  const chooseReset201=e=>{if(e.target.dataset.a==='tgt'&&e.target.isConnected&&(!AR.user||AR.tgt!==e.target.value)){mapActions.cancel();AR.epoch=(AR.epoch||0)+1;AR.tgt=e.target.value;AR.user=true;AR.pickChapter=parsedSave()?.adv?.chapter;AR.why='';arPaint();
    const live=arReadSave(false,true),shown=AR.display177;
    if(shown&&shown.owner===owner179(live)&&live?.adv&&shown.t.kind==='drop'&&!shown.t.x){
      // A deliberate destination chosen after a manual move belongs to the new origin.
      shown.chapter=live.adv.chapter;
    }}};
  for(const name of ['input','change'])ar.addEventListener(name,chooseReset201,true);
  ar.addEventListener('pointerdown',e=>e.stopPropagation(),true);
  document.addEventListener('visibilitychange',()=>{if(dead()){arObsOff();arIvOff();return}if(document.hidden){if(AR.on)arStop('切到别的页面了，已经停下');else{arObsOff();arIvOff()}}});
  let arBusy=false;
  function advanceQueue(gotK,S0){const B=globalThis.browser||globalThis.chrome;let q=loadQ().slice();
    const i=q.findIndex(x=>x.k===gotK);if(i<0)return {keep:null,next:null,done:false};
    const want=q[i].want||'both';const S=S0||arReadSave(false);const hasN=cnt(S,gotK,false)>0,hasS=cnt(S,gotK,true)>0;
    const finished=(want==='both'&&hasN&&hasS)||(want==='n'&&hasN)||(want==='s'&&hasS);
    if(finished){q.splice(i,1);try{B.storage.local.set({pcpMegaQ:q});QCACHE=q}catch(e){}return {keep:null,next:q[0]||null,done:true}}
    return {keep:q[i],next:null,done:false}}
  // 每一轮都按「这一轮」存档里的 A.nodes 重新算目标格（重置后训练家会重新掺进去，不能用开始时记下的旧下标）
  let LC={S:null,x:null,g:null,r:null};
  function arLive(S){if(LC.S===S&&LC.x===AR.x&&LC.g===AR.group)return LC.r;const grp=AR.group&&AR.group.length>1?AR.group:[AR.x];
    const X=window.__pcpFarmNow&&window.__pcpFarmNow();const LV=X&&X.LIVE;const groups=[];let idx=[],spot=false,allLive=!!LV;
    for(const x of grp){const li=LV?pcpLiveInfo(LV,x,S):null;const all=li&&li.idx.length?li.idx:(x.idx||[]);const g=x.names105?all.filter(i=>x.names105.includes(S.adv.nodes[i]?.name)):all;if(!li)allLive=false;if(li&&li.spot)spot=true;groups.push(g);idx.push(...g)}
    idx=[...new Set(idx)].sort((a,b)=>a-b);
    // A fixed spot rolls only at map creation. If it missed, finish the
    // required battles before rerolling. Always collect a generated gem first.
    if(spot&&grp.length===1&&Number.isInteger(LV?.spotGap)){
      const x=grp[0],last=S.mega?.qb?.[x.tag],count=S.stats?.battles;
      if(!PCP.stoneCheck(LV,x.tag,S).waiting&&Number.isInteger(last)&&Number.isInteger(count)&&count>=last){
        const left=Math.max(0,LV.spotGap-count+last);
        const r={first:0,stopAt:left?S.adv.nodes.length:-1,idx,spot,mode:'gap',left};
        LC={S,x:AR.x,g:AR.group,r};return r;
      }
    }
    let r=allLive?pcpStopAt(groups,{spot,nodes:S.adv.nodes||[]}):null;
    if(!r||!spot&&grp.some(x=>x.names105?.length))r={stopAt:idx.length?idx[idx.length-1]:-1,mode:'late'};
    r.first=idx.length?idx[0]:-1;r.idx=idx;r.spot=spot;LC={S,x:AR.x,g:AR.group,r};return r}
  // 统一校验 wildLockHandoff（含跨 3 秒存档节流的未落盘野生计数修正，为刷石切图和三倍速预留 6 只）
  function arCheckHandoff(S,curNode){
    AR.lockGap=null;
    if(!(window.__pcpWildLockOn&&window.__pcpWildLockOn()))return {yield:false,gap:null};
    const HO=window.__pcpWildHandoff?window.__pcpWildHandoff():{yield:true,gap:0};
    if(HO.yield)return HO;
    let gap=HO.gap;
    if(gap!=null&&S&&S.adv&&Array.isArray(S.adv.nodes)&&saveSnapshot&&saveSnapshot.rst&&+saveSnapshot.rst.ch===+S.adv.chapter){
      if(curNode==null)curNode=domNodeNow(S.adv);
      const unf=pcpUnflushedWilds(S.adv.nodes,+saveSnapshot.rst.node||0,!!saveSnapshot.rst.battle,curNode);
      gap=gap-unf;
      if(gap<=0)return {yield:true,gap:0};
    }
    AR.lockGap=gap;
    return {yield:false,gap};
  }
  // 检查目标超级石是否已掉落（a.Mega.drop 命中时已同步调用 Game.save() 写盘，重置前必检，0 丢掉落）
  function arCheckDrops(S){
    if(!AR.base)return 'none';
    for(const [g,n0,s0] of AR.base){const n1=cnt(S,g,false),s1=cnt(S,g,true);if(n1>n0||s1>s0){
      const lab=window.__pcpFarmLabel(g);
      if(AR.tgt.startsWith('joint:')){arStop('🎉 '+lab+'已掉落，已刷新组合',true);return 'stopped'}
      if(AR.tgt.startsWith('multi:')){const done=AR.base.filter(([key,n,s])=>cnt(S,key,false)>n||cnt(S,key,true)>s).length;
        if(done<AR.base.length){AR.why=`已掉 ${done}/${AR.base.length}，继续刷`;continue}
        arStop('所选超级石全部掉落',true);return 'stopped'}
      if(AR.tgt.startsWith('q:')){const r=advanceQueue(g,S);
        if(r.keep){AR.base=AR.x.gems.map(gg=>[gg,cnt(S,gg,false),cnt(S,gg,true)]);AR.why=`🎉 ${lab}继续另一色`;arPaint();return 'switched'}
        if(r.next){const X=window.__pcpFarmNow&&window.__pcpFarmNow();if(!X?.F)window.__pcpFarmTick?.();const T=tgts();const hit=T.find(t=>t.qk===r.next.k);
          if(hit?.x){disarmMap(true);AR.tgt=hit.v;AR.key105=hit.k;AR.kind106=hit.kind;AR.loopRetry106=false;AR.user=true;AR.base=hit.x.gems.map(gg=>[gg,cnt(S,gg,false),cnt(S,gg,true)]);AR.x=hit.x;AR.group=null;AR.qk=hit.qk;AR.want=hit.want||'both';LC={S:null,x:null,g:null,r:null};AR.why=`🎉 换下一颗`;window.__pcpFlow108?.keep(window.__pcpResetTicket108());arPaint();window.__pcpRetargetHUD?.();return 'switched'}
          mapActions.home('继续刷下一颗',r.next.k,{queued:true});
          arStop('已掉落，正在检查下一颗');return 'stopped'}
        arStop(`🎉 队列刷完了`,true);return 'stopped'}
      arStop(`🎉 ${lab}掉了`,true);return 'stopped'}}
    return 'none';
  }
  // ---- 0.4.22 POK-14：自动刷超大南瓜精 ----
  // 夜晚照游戏源码 a.DAYTIME：new Date(游戏时间).getHours()（设备本地时区）>=20 或 <8
  function pumpEnv(S,effNode){const snap=saveSnapshot||null;const freshDex=(S&&S._fresh)?null:(snap&&snap.dexCaught||null);
    let rst=snap&&snap.rst||null;
    if(rst&&Number.isInteger(effNode)&&(+rst.node||0)<effNode)rst={...rst,battle:false,battleKind:null,battleShiny:false};
    return {night:pcpIsNight(new Date().getHours()),dexCaught:freshDex,rst}}
  function pumpGoSync(chapter,region,valid,claim20){let lease20;
    if(busy)return {ok:false,msg:'上一次还在进行'};
    if(!(lease20=autoTake('reset',5000)))return {ok:false,yield:true,msg:'别的自动操作正在点，等一下'};
    claim20.lease=lease20;busy=true;window.__pcpResettingUntil=Date.now()+2500;
    try{
      hideMap(true);
      if(!mapActive()){const tab=document.querySelector('[data-screen=map]')||document.querySelector('#chapter-btn');if(!tab)return null;tab.click()}
      if(!mapActive())return null;
      let row=document.querySelector('#screen-map.active .mp-row[data-ch="'+chapter+'"]');
      if(!row){const t=document.querySelector('#screen-map.active [data-rg="'+region+'"]');if(t){if(!t.classList.contains('active'))t.click();row=document.querySelector('#screen-map.active .mp-row[data-ch="'+chapter+'"]')}}
      if(!row)return null;
      row.click();ensureChapterTab();
      const go=document.querySelector('#screen-map.active .mp-go[data-go="'+chapter+'"]:not([disabled])');
      if(!go)return null;
      if(!valid()){closeProgressSync();hideMap(false);autoFree('reset',lease20);busy=false;return {ok:false,yield:true,msg:'已取消切章'}}
      go.click();
      if(mapActive())closeProgressSync();
      hideMap(false);autoFree('reset',lease20);window.__pcpResettingUntil=Date.now()+800;busy=false;
      arReadSave(true);
      return {ok:true,fast:true,msg:'已经点了进入目标章节'};
    }catch(e){hideMap(false);autoFree('reset',lease20);busy=false;return {ok:false,msg:'没成功：'+String(e&&e.message||e).slice(0,60)}}
  }
  async function pumpGo(chapter=PCP_PUMP.ci,region='kalos',valid=()=>AR.on&&!paused&&!pureAFK&&!document.hidden&&!window.__pcpWildHandoff?.().yield&&!isShinyBattleNow(arReadSave(false))){
    const claim20={},fast=pumpGoSync(chapter,region,valid,claim20),lease20=claim20.lease;if(fast!==null)return fast;
    try{hideMap(true);if(!mapActive()){const tab=document.querySelector('[data-screen=map]')||document.querySelector('#chapter-btn');if(!tab)return {ok:false,msg:'没找到游戏的「进度」按钮'};tab.click()}
      await waitSel(['.mp-row[data-ch]','[data-rg]'],2500);
      if(!control20.valid(lease20))return {ok:false,yield:true,msg:'操作已过期'};
      let row=document.querySelector('#screen-map.active .mp-row[data-ch="'+chapter+'"]');
      if(!row){const t=document.querySelector('#screen-map.active [data-rg="'+region+'"]');if(t){if(!t.classList.contains('active'))t.click();row=await waitSel(['.mp-row[data-ch="'+chapter+'"]'],1200)}}
      if(!row||!control20.valid(lease20))return {ok:false,msg:'「进度」里没找到目标章节'};
      row.click();ensureChapterTab();
      const go=document.querySelector('#screen-map.active .mp-go[data-go="'+chapter+'"]:not([disabled])')||await waitSel(['.mp-go[data-go="'+chapter+'"]:not([disabled])'],1200);
      if(!go)return {ok:false,msg:'游戏这会儿没显示进入目标章节的按钮'};
      if(!control20.valid(lease20)||!valid())return {ok:false,yield:true,msg:'已取消切章'};
      go.click();arReadSave(true);return {ok:true,msg:'已经点了进入目标章节'}}
    catch(e){return {ok:false,msg:'没成功：'+String(e&&e.message||e).slice(0,60)}}
    finally{try{if(control20.valid(lease20)&&!window.__pcpWildLockBlockManual?.())await closeProgress(lease20)}catch(_){}hideMap(false);autoFree('reset',lease20);window.__pcpResettingUntil=Date.now()+800;busy=false}}
  window.__pcpPumpPlan=(S)=>pcpPumpPlan(S||arReadSave(false),{...pumpEnv(S||arReadSave(false)),base:AR.pumpBase||0});
  async function pumpTick(S,effNode){
  if(conflict103())return;
const now=Date.now();
    const shinyNow=isShinyBattleNow(S,effNode);
    const P=pcpPumpPlan(S,{...pumpEnv(S,effNode),base:AR.pumpBase||0,node:effNode,shinyNow});
    const setWhy=w=>{if(AR.why!==w){AR.why=w;arPaint()}};
    if(P.act==='done'||P.act==='blocked'||P.act==='locked'){arStop(P.act==='done'?P.why:'已经停下：'+P.why);return}
    if(P.act==='wait'){disarmMap(true);AR.nextAt=0;setWhy(P.why);return}
    if(P.act==='run'){
      AR.nextAt=0;
      const A=S.adv,nodes=A.nodes||[];
      // 战败回到前面节点时自动解除预备状态，回冒险页
      if(R.spot&&PCP.stoneCheck(window.__pcpFarmNow?.()?.LIVE,AR.x.tag,S).waiting){
        disarmMap(true);if(AR.why!=='金色问号已出现，等待拾取'){AR.why='金色问号已出现，等待拾取';arPaint()}return;
      }
      if(AR.armed&&effNode<AR.armed.stopAt)disarmMap(true);
      const shouldArm=pcpShouldPreArm({enabled:true,blocked:false,handoffYield:false,alreadyArmed:!!AR.armed,skipNode:AR.armSkip===P.stopAt,stopAt:P.stopAt,curNode:effNode,nodeType:nodes[P.stopAt]&&nodes[P.stopAt].type,hasEnemy:domHasEnemy(),isShiny:shinyNow,hasSideChapter:!!document.getElementById('side-chapter')});
      if(shouldArm&&preArmMap(PCP_PUMP.ci,P.stopAt,nodes.length)){setWhy('末格南瓜精备战，打完即重置');return}
      setWhy(AR.armed?'末格南瓜精备战，打完即重置':P.why);
      return}
    if(AR.nextAt&&now<AR.nextAt)return;
    arBusy=true;try{
      const wasArmed=!!AR.armed;
      const r=P.act==='go'?await pumpGo():await doReset({fromAR:true,preArmed:wasArmed,afterSettle:true});
      if(r.ok){
        AR.armed=null;AR.armSkip=null;
        if(P.act==='reset')AR.runs++;
        AR.fail=0;
        // 重置同步写盘（qe -> Game.save）后立即检查最后一只是否刚好抓到超大南瓜精
        const S2=arReadSave(true);
        if(pcpPumpCaught(S2,null)>(+AR.pumpBase||0)){arStop('🎉 抓到超大南瓜精了，已经停下');return}
        AR.why=P.act==='go'?'已进入卡洛斯第9章':'刚重置完';
        AR.nextAt=P.act==='go'?Date.now()+400:0;
      }else if(r.yield){disarmMap(true);AR.why=r.msg;AR.nextAt=Date.now()+1200}
      else{disarmMap(true);AR.fail++;AR.why=r.msg;if(AR.fail>=3){arStop('连着三次没点成：'+r.msg);return}AR.nextAt=Date.now()+1200}
    }catch(e){arStop('出错了')}finally{arBusy=false}
    arPaint()}
  function arFastCheck(){if(pureAFK||!AR.on||arBusy||paused||document.hidden||dead())return;arTick()}
  async function firstEventTick(S){
  if(conflict103())return;

    const rule=AR.rule,epoch=AR.epoch,now=Date.now();
    const say=why=>{if(AR.why!==why){AR.why=why;arPaint()}};
    if(now<AR.nextAt)return;
    if(S!==saveObject||saveApplied!==saveSequence||!saveSnapshot||rawSave()!==saveRaw){
      offerSave('first-event',false);return;
    }
    const a=S.adv;
    if(AR.localOnly&&a.chapter!==rule.chapter)return arStop('已离开目标章节');
    if(AR.owner!==JSON.stringify(saveSnapshot.seed))return arStop('训练家已切换');
    if(saveSnapshot.dexCaught?.includes(rule.id)||saveSnapshot.dexShiny?.includes(rule.id)||
       AR.checkedMons!==saveSnapshot.mons&&saveSnapshot.mons.some(m=>m.i===rule.id&&!AR.owned.has(m.u))){
      const why='已捕获'+PCP.huntNames.get(rule.id);
      arStop(why);
      mapActions.home(why,null,{giant83:true});return;
    }
    AR.checkedMons=saveSnapshot.mons;
    if(!AR.repeat&&(a.gifts?.[rule.key]||saveSnapshot.wildGifts?.[rule.key])){
      AR.repeat=true;AR.lastMap=null;
    }
    const readPlan=t=>PCP.firstEventPlan(rule,a,saveSnapshot,t,isShinyBattleNow(S),AR.repeat,false);
    let plan=readPlan(now);
    const original=plan.act;
    if(AR.repeat&&Number.isInteger(plan.wildEnd)){
      const idx=[];
      a.nodes.forEach((n,i)=>{if(n?.type==='wild'&&n.name===rule.route)idx.push(i)});
      const cut=pcpStopAt([idx],{nodes:a.nodes});
      if(cut&&cut.stopAt<plan.wildEnd){
        if(a.node>cut.stopAt)plan={act:'reset',why:'后段遇怪慢，提前重开'};
        else plan.why='刷'+rule.place+' · 第 '+(cut.stopAt+1)+' 格后重开';
      }
    }
    plan=PCP.eventArrival(rule,a,saveSnapshot,now,plan,window.__pcpEventChapters?.());
    const allowed=()=>{
      const t=Date.now(),fresh=readPlan(t);
      return fresh.act===original&&PCP.eventArrival(rule,a,saveSnapshot,t,plan,window.__pcpEventChapters?.()).act===plan.act;
    };
    if(plan.act==='stop'){
      return arStop(plan.why);
    }
    if(plan.act==='wait'&&!a.event&&!a.pending&&!isShinyBattleNow(S)&&
       !PCP.eventOpen104(rule,saveSnapshot,now)&&
       (AR.repeat||!a.nodes?.some((n,i)=>i>=a.node&&n?.type==='static'&&n.once===rule.key&&+n.id===rule.id))){
      const why=PCP.huntNames.get(rule.id)+'本时段已结束';
      arStop(why+'，空闲后回巨人洞窟');
      mapActions.home(why,null,{giant83:true});return;
    }
    if(plan.act==='wait'){AR.nextAt=now+800;say(plan.why);return}
    if(!rule||document.querySelector('#modal-root .modal,#evt-pick.open')||mapActive()||panelActive)return;
    const valid=()=>AR.on&&AR.epoch===epoch&&!paused&&!pureAFK&&!document.hidden&&!dead()&&
      !window.__pcpWildHandoff?.().yield&&S===saveObject&&rawSave()===saveRaw&&!isShinyBattleNow(S)&&saveApplied===saveSequence&&!conflict103()&&navigator.onLine!==false&&allowed();
    if(!valid())return;
    if(AR.lastMap===a.nodes){
      if(++AR.fail>=3)return arStop('地图没有更新，已停下');
      AR.nextAt=now+1200;return;
    }
    arBusy=true;
    try{
      const res=plan.act==='go'?await pumpGo(rule.chapter,window.__pcpEventChapters?.()?.find(c=>c.i===rule.chapter)?.reg||(rule.chapter>=66?'unova':'sinnoh'),valid):await doReset({fromAR:true,stillValid:valid});
      if(AR.epoch!==epoch)return;
      AR.nextAt=Date.now()+1800;
      if(res.ok){AR.fail=0;AR.lastMap=a.nodes;AR.runs++;say(plan.why)}
      else if(!res.yield&&++AR.fail>=3)arStop(res.msg||'切章失败');
      else say(res.msg||'等地图更新');
    }catch(_){arStop('地图尚未就绪')}finally{arBusy=false}
  }
  let lastGuard;
  function sameTrainer160(S){
    const t=S?.trainer;
    return !!t&&AR.owner105===PCP.ugOwner({seed:{id:t.id??'',since:t.since??''}});
  }
  // A click can precede its save by several seconds. An unchanged roll is
  // retryable once, only after another battle and a fully synchronized save.
  function spotReceipt160(S,x,check){
    const r=AR.lastSpot;
    if(!r||x.kind!=='spot'||r.key!==x.tag)return '';
    if(check.waiting){AR.lastSpot=null;return ''}
    // A partially loaded counter must never count as a new roll.
    const q=S.mega?.q?.[x.tag]??0,qb=S.mega?.qb?.[x.tag];
    if(!Number.isFinite(r.at)||!Number.isInteger(r.n)||!Number.isInteger(q)||
       (r.qb!=null&&!Number.isInteger(r.qb))||(qb!=null&&!Number.isInteger(qb)))
      return '判定记录不完整，已暂停。请重新核对存档';
    if(q>r.n||Number.isInteger(qb)&&(r.qb==null||qb>r.qb)){
      AR.lastSpot=null;return '';
    }
    if(q<r.n||r.qb!=null&&(qb==null||qb<r.qb))return '判定计数尚未同步，已暂停重开';
    if(check.left)return '';
    if(Date.now()-r.at<12000)return '等游戏保存本次判定，不重复重开';
    if(r.retry)return '重试仍未收到判定，已暂停。请检查队伍、天气和冒险状态';
    if(!Number.isInteger(r.b)||!(S.stats?.battles>r.b)||S!==saveObject||saveApplied!==saveSequence)
      return '等待新战斗与存档同步后再核对判定';
    return '';
  }
  function resetBlock(S){
    const now=Date.now();
    if(lastGuard?.save===S&&lastGuard?.goal===AR.x&&lastGuard?.epoch===AR.epoch&&now-lastGuard.time<500)return lastGuard.msg;
    const guard={save:S,goal:AR.x,epoch:AR.epoch,time:now,ended:false};
    const msg=inspectReset(S,guard);
    guard.msg=msg;lastGuard=guard;
    return msg;
  }
  function inspectReset(S,guard){
    const data=window.__pcpFarmNow?.(),lv=data?.LIVE;
    if(!lv||!S?.adv?.nodes?.length)return '等地图数据更新';
    const group=AR.group?.length?AR.group:[AR.x];
    const targets=group.map(x=>({x,li:pcpLiveInfo(lv,x,S),check:PCP.stoneCheck(lv,x.tag,S)}));
    if(targets.some(t=>t.li?.gemNode))return '';
    for(const {x,li,check} of targets){
      if(!li?.idx.length||x.names105&&!li.idx.some(i=>x.names105.includes(S.adv.nodes[i]?.name)))return '本轮没有对应地点，请核对章节';
      if(check.waiting)return '石头已生成，等待地图显示拾取点';
      if(check.block)return check.text||check.block;
      const pending=spotReceipt160(S,x,check);
      if(pending)return pending;
      if(x.tag==='banettite'&&check.team.has(308)&&!Object.hasOwn(S.mega?.wait||{},'medichamite')&&
          !(PCP.ownCnt(S.mega,'medichamite',false)&&PCP.ownCnt(S.mega,'medichamite',true))&&
          PCP.stoneSky(S.adv.chapter,'Sommet du Mont Mémoria',Date.now(),saveSnapshot?.roam)==='fog')
        return '雾天会优先判定恰雷姆石，刷诅咒娃娃石请先换下恰雷姆';
      if(x.when){
        const cond=window.__pcpStoneCondition({...x,here:false,idx:li.idx},{ci:S.adv.chapter,nodeNames:S.adv.nodes.map(n=>n?.name)});
        if(!cond.ok){guard.ended=cond.known===true;return cond.text}
      }
    }
    return '';
  }
  async function runSpotTrip(s){
    const job=AR.trip,live=window.__pcpFarmNow?.()?.LIVE;
    if(!live||!job||job.key!==AR.x?.tag){AR.trip=null;return}
    const rule=live.spots.find(x=>x.gem===job.key);
    const decide=save=>PCP.spotTrip(live,job,save,window.__pcpStoneCondition(
      {when:rule.when,idx:[0]}, {ci:job.home,nodeNames:[rule.at.split(':')[1]]}));
    const plan=decide(s);
    if(plan.stop){arStop(plan.stop);return}
    if(plan.stay)return;
    if(AR.why!==plan.msg){AR.why=plan.msg;arPaint()}
    const target=plan.to,from=s.adv.chapter;
    let lease20;
    if(target==null||!(lease20=autoTake('reset',12000)))return;
    arBusy=true;
    const valid=()=>{
      if(!control20.valid(lease20)||!AR.on||AR.trip!==job||dead()||paused||pureAFK||document.hidden||mapActions.busy()||
        document.querySelector('#modal-root.open,#evt-pick.open'))return false;
      const cur=arReadSave(false);
      return cur?.adv?.chapter===from&&!blockWhy(cur.adv)&&!cur.adv.pending&&!cur.adv.paused&&
        !arCheckHandoff(cur).yield&&!isShinyBattleNow(cur)&&decide(cur).to===target;
    };
    try{
      if(!valid())return;
      disarmMap(true);
      const res=await mapActions.go(target,live.ch[target][1],'switch',valid);
      if(!AR.on||AR.trip!==job)return;
      if(!res.ok){if(!res.aborted)arStop(res.msg||'往返切图未完成');return}
      const saved=await mapActions.wait(()=>arReadSave(false)?.adv?.chapter===target,4000,120);
      if(!AR.on||AR.trip!==job)return;
      if(!saved){arStop('切图未确认，已停止往返');return}
      if(target===job.home){job.returned=s.mega?.q?.[job.key]||0;job.arrived=Date.now();job.prior=s.mega?.qb?.[job.key]}
      else job.returned=null;
      AR.lastSpot=null;lastGuard=null;
      if(!dead()&&!paused&&!document.hidden)document.querySelector('#tabs [data-screen="adventure"]:not(.locked)')?.click();
      offerSave('spot-trip',true);
    }catch(_){if(AR.trip===job&&AR.on)arStop('地图未就绪，往返已停止')}
    finally{arBusy=false;autoFree('reset',lease20)}
  }
  async function arTick(){
    if(pureAFK||!AR.on||arBusy||paused||document.hidden||dead()||conflict103()||window.__pcpFlow108?.blocked())return;
    if(globalThis.__pcpCasinoHold164?.()){
      if(AR.why!=='游戏城使用中，离开后恢复重置'){AR.why='游戏城使用中，离开后恢复重置';arPaint()}
      return;
    }
    const S=arReadSave(false);const A=S&&S.adv;
    if(AR.x&&(A?.zone||A?.battle?.megaRaid||A?.tower||A?.league||A?.event)&&AR.owner105===PCP.ugOwner(saveSnapshot)){
      window.__pcpPauseStone176(AR.owner105);return;
    }
    const why=blockWhy(A);if(why){arStop('已经停下：'+why);return}
    const dNode=domNodeNow(A);const effNode=dNode!=null?dNode:(+A.node||0);
    // 检测用户手动从预备地图切回冒险页：不再抢回地图页，仍保持零延迟结算监听
    if(AR.armed&&!mapActive()){AR.armSkip=AR.armed.stopAt;AR.armed=null;AR_METRICS.disarms++}
    const HO=arCheckHandoff(S,effNode);
    if(HO.yield&&AR.x&&AR.key105&&window.__pcpWildLockOn?.()){
      window.__pcpPauseARForWildLock('预约闪光优先');return;
    }
    if(HO.yield){disarmMap(true);const Y='⏸ 预约闪光优先，暂停自动重置';AR.nextAt=0;if(AR.why!==Y){mapActions?.yieldReset(Y);AR.why=Y;arPaint()}return}
    if(AR.rule){await firstEventTick(S);return}
    if(isShinyBattleNow(S,effNode)){disarmMap(true);if(AR.why!=='等闪光战结束'){AR.why='等闪光战结束';arPaint()}return}
    if(AR.x&&(AR.owner105!==PCP.ugOwner(saveSnapshot)||S.trainer&&!sameTrainer160(S)))return arStop('已切换训练家');
    const dropSt=arCheckDrops(S);if(dropSt!=='none')return;
    if(AR.x&&!AR.trip&&A.chapter!==AR.home105){
      const loop=(A.loops||[]).map(String).includes(String(A.chapter));
      if(loop&&AR.key105&&!AR.loopRetry106){
        AR.loopRetry106=true;
        queueResume106('游戏章节循环离开目标地图');
        return arStop('游戏循环切图，准备恢复刷石');
      }
      return arStop(loop?'章节循环反复切走，停止刷石':'已离开刷石章节，停止重置');
    }
    if(AR.trip&&AR.trip.key===AR.x?.tag){
      const check=PCP.stoneCheck(window.__pcpFarmNow?.()?.LIVE,AR.trip.key,S);
      if(A.chapter===AR.trip.home&&AR.trip.returned!=null){
        if(!check.waiting&&AR.trip.returned===(S.mega?.q?.[AR.trip.key]||0)&&AR.trip.prior===S.mega?.qb?.[AR.trip.key]){
          if(Date.now()-AR.trip.arrived>=12000)return arStop('返回后仍未收到判定，请检查队伍和时段');
          if(AR.why!=='等待返回后的判定存档'){AR.why='等待返回后的判定存档';arPaint()}
          return;
        }
        AR.trip.returned=null;
      }
      if(A.chapter!==AR.trip.home||!check.waiting&&check.left>0&&!resetBlock(S))return runSpotTrip(S);
    }
    if(AR.tgt==='pump'){await pumpTick(S,effNode);return}
    let go=false;const now=Date.now();
    if(AR.tgt==='loop'){if(now>=AR.nextAt)go=true;else AR.why=`${Math.ceil((AR.nextAt-now)/1000)}秒后再重置`}
    else if(AR.x){
      const block=resetBlock(S);
      if(block&&lastGuard?.ended&&!AR.trip&&saveApplied===saveSequence&&S===saveObject&&
          window.__pcpFarmNow?.()?.F?.ci===A.chapter){
        mapActions.home('天气或时段已结束',null,{giant83:true});return arStop('条件结束，空闲后回巨人洞窟');
      }
      if(block){disarmMap(true);if(AR.why!==block){AR.why=block;arPaint()}return}
      const R=arLive(S);const nodes=A.nodes||[];
      if(R.spot&&PCP.stoneCheck(window.__pcpFarmNow?.()?.LIVE,AR.x.tag,S).waiting){
        disarmMap(true);if(AR.why!=='金色问号已出现，等待拾取'){AR.why='金色问号已出现，等待拾取';arPaint()}return;
      }
      if(AR.armed&&effNode<AR.armed.stopAt)disarmMap(true);
      if(R.mode==='gap'&&R.left){
        disarmMap(true);
        const msg='没出金色问号 · 再打 '+R.left+' 场后重开，别的图也算';
        if(AR.why!==msg){AR.why=msg;arPaint()}
        return;
      }
      if(effNode>R.stopAt){
        if(!AR.nextAt||now>=AR.nextAt){
          // 重置前最后一次直读 localStorage：如果最后一只刚刚掉超级石（a.Mega.drop 已同步 save），直接停下不重置
          const Scheck=arReadSave(false);
          const dst2=arCheckDrops(Scheck);if(dst2==='stopped')return;
          if(dst2==='switched'){const R2=arLive(Scheck);if(effNode<=R2.stopAt){disarmMap(true);arPaint();return}}
          if(!AR.armed&&isShinyBattleNow(Scheck,effNode)){AR.why='正在打异色，打完再重置';arPaint();return}
          go=true;
        }
      }else{
        AR.nextAt=0;
        const shouldArm=pcpShouldPreArm({enabled:true,blocked:false,handoffYield:false,alreadyArmed:!!AR.armed,skipNode:AR.armSkip===R.stopAt,stopAt:R.stopAt,curNode:effNode,nodeType:nodes[R.stopAt]&&nodes[R.stopAt].type,hasEnemy:domHasEnemy(),isShiny:isShinyBattleNow(S,effNode),hasSideChapter:!!document.getElementById('side-chapter')});
        if(shouldArm&&preArmMap(A.chapter,R.stopAt,nodes.length)){AR.why='末格备战，打完即重置'}
        else if(AR.armed){AR.why='末格备战，打完即重置'}
        else{AR.why=effNode<R.first?'往目标走':(R.mode==='opt'&&R.first===0?'按最合算的地方刷':'目标地点刷')}
      }
    }else{arStop('这一章没有目标了');return}
    if(go){arBusy=true;try{
      const wasArmed=!!AR.armed;
      const stillValid=()=>{
        if(!AR.x)return true;
        const fresh=arReadSave(false);
        if(fresh?.adv?.chapter!==A.chapter||!sameTrainer160(fresh)||fresh.adv.paused||fresh.adv.pending||resetBlock(fresh))return false;
        const live=arLive(fresh);
        return !live.left&&(domNodeNow(fresh.adv)??fresh.adv.node)>live.stopAt;
      };
      const r=await doReset({fromAR:true,preArmed:wasArmed,afterSettle:true,stillValid});
      if(r.ok){
        if(AR.x?.kind==='spot'&&!AR.group)AR.lastSpot={key:AR.x.tag,n:S.mega?.q?.[AR.x.tag]||0,
          qb:S.mega?.qb?.[AR.x.tag],at:Date.now(),b:S.stats?.battles,retry:!!AR.lastSpot};
        lastGuard=null;
        AR.armed=null;AR.armSkip=null;AR.runs++;AR.fail=0;AR.why='刚重置完';AR.nextAt=AR.tgt==='loop'?Date.now()+jitter(30000,45000):0;
        const S2=arReadSave(true);arCheckDrops(S2);
      }else if(r.yield){disarmMap(true);AR.why=r.msg;AR.nextAt=Date.now()+1200}
      else{disarmMap(true);AR.fail++;AR.why=r.msg;if(AR.fail>=2){arStop('连着两次没点成：'+r.msg);return}AR.nextAt=Date.now()+1200}
    }catch(e){arStop('出错了')}finally{arBusy=false}}
    if(!pureAFK||go||AR.armed)arPaint()}
  // 事件驱动 DOM 监听（使用原生 window.MutationObserver 实例，严禁继承；仅 AR 开启时挂载，兼容省电值守 pureAFK；暂停/隐藏/停止时必 disconnect）
  let arObs=null,arObsTargets=new Set();
  function arObsBind(){if(pureAFK||!AR.on||dead()||paused||document.hidden)return;
    if(!arObs)arObs=new window.MutationObserver(()=>{if(dead()||!AR.on){arObsOff();return}if(paused||document.hidden){arObsOff();return}arFastCheck()});
    const list=[
      [document.getElementById('side-chapter'),{childList:true,subtree:true,characterData:true}],
      [document.getElementById('tl-count'),{childList:true,subtree:true,characterData:true}],
      [document.getElementById('enemy-slot'),{childList:true,subtree:true}],
      [document.getElementById('screen-map'),{attributes:true,attributeFilter:['class']}]
    ];
    for(const [node,opts] of list){if(node&&!arObsTargets.has(node)){try{arObs.observe(node,opts);arObsTargets.add(node)}catch(_){}}}
    for(const node of [...arObsTargets])if(!node.isConnected)arObsTargets.delete(node);
  }
  function arObsOn(){arObsBind()}
  function arObsOff(){if(arObs){try{arObs.disconnect()}catch(_){}arObs=null}arObsTargets.clear()}
  resetPulse212=arFastCheck;
  window.addEventListener('pcp-pause',e=>{if(dead()){arObsOff();arIvOff();return}if(e&&e.detail){disarmMap(true);arObsOff();arIvOff();arRawStr=null;arRawObj=null}else if(AR.on&&!document.hidden){arObsOn();arIvOn();arFastCheck()}});
  /* 事件驱动为主，低频 400ms 兜底（处理整章循环倒计时、南瓜精跨 20 点、DOM 节点重建重绑与存档同步） */
  let arIv=0;function arIvOff(){if(arIv){automation212.stop(arIv);arIv=0}}function arIvOn(){if(!pureAFK&&!arIv)arIv=automation212.start('reset',economy110&&AR.x?.kind==='spot'?1200:400,()=>{if(dead()||!AR.on){arObsOff();arIvOff();return}if(paused||document.hidden){arObsOff();return}arObsBind();arFastCheck()})}
  onWin('pcp-economy110',()=>{
    if(!AR.on||dead()||paused||document.hidden)return;
    arIvOff();arIvOn();arObsBind();arFastCheck();
  });
  // Start only the local target the player actually saw. HUD changes and
  // replaced native chapter actions invalidate the previous card immediately.
  function mapCommand216(e){
    const b=e.target.closest?.('button[data-target],button[data-reset216]');
    if(!b)return;
    e.stopPropagation();
    if(!e.isTrusted||b.disabled||!b.isConnected||!routeCard.open||!mapRoot?.matches('#screen-map.active')||
      routeCard.parentElement!==mapRoot||dead()||paused||pureAFK||document.hidden)return;
    const shown=routeCard.view216,cmd=b.dataset.reset216;
    const status=routeCard.querySelector('[role=status]');
    const warn=text=>{if(status.textContent!==text)status.textContent=text};
    if(cmd==='more'){window.__pcpOpenJump='mega';window.__pcpOpen?.(true);return}
    if(!shown||shown.epoch!==AR.epoch||shown.target!==AR.tgt||shown.owner!==PCP.ugOwner(saveSnapshot))return warn('任务已变化，请重新选择');
    if(cmd==='stop'){
      if(AR.on||AR.moving){window.__pcpStopReset();queueMap()}
      return;
    }
    const live=arReadSave(false,true);
    const action=mapRoot.querySelector('.mp-act .mp-go[data-go="'+shown.ch+'"]');
    if(!action||action!==shown.go||live!==saveObject||saveSequence!==saveApplied||!shown.owner||saveSnapshot?.lockOnly||
        owner179(live)!==shown.owner||live?.adv?.chapter!==shown.ch)return warn('地图或进度已变化，请等同步后重新选择');
    if(conflict103()||navigator.onLine===false||window.__pcpFlow108?.blocked()||!tabOwner.tick()||
       document.querySelector('#modal-root.open,#evt-pick.open'))return warn('请先处理冲突、网络或游戏弹窗');
    if(busy||AR.armed||AR.on||AR.moving||arBusy||!mapActions.canYield())return warn('等待当前操作完成');
    const key=b.dataset.target||shown.target,all=tgts(),t=all.find(x=>x.v===key);
    if(!t||t.disabled||!(t.x||t.hunt||t.v==='loop')||shown.rows.get(key)!==mapRow216(t))return warn('当前目标已变化，请重新选择');
    if(!cmd){
      mapActions.cancel();AR.epoch=(AR.epoch||0)+1;
      AR.tgt=key;AR.user=true;AR.pickChapter=shown.ch;AR.why='';
      arPaint(all);queueMap();return;
    }
    if(cmd!=='start'||!(t.x||t.v==='loop'))return;
    if(blockWhy(live.adv)||live.adv.paused||live.adv.pending||isShinyBattleNow(live)||PCP.wildShinyEnemy(live.adv)||
      window.__pcpWildLockState?.()?.rec?.blockManualReset)return warn('战斗、暂停或闪光预约中，请稍后再试');
    arPaint(all);
    if(AR.tgt!==key)return warn('已切换目标，请重新确认');
    arStart();queueMap();
    if(!AR.on&&!AR.moving)warn(AR.why||'未启动，请检查同步与队伍');
  }
  function mapRow216(t){
    return JSON.stringify([t.v,t.t,t.ci,t.k,t.want,t.kind,t.x?.idx,t.keys,!!t.disabled]);
  }
  let routeCard,mapRoot,mapFrame=0,mapNative;
  const mapWatch=new NativeObserver(queueMap);
  function queueMap(){
    if(mapRoot&&!mapFrame)mapFrame=window.requestAnimationFrame(()=>{mapFrame=0;paintMap()});
  }
  function fitReset216(){
    const root=document.documentElement,open=!!(routeCard?.open&&routeCard.isConnected);
    if(root.classList.contains('pcp-reset216')===open)return;
    root.classList.toggle('pcp-reset216',open);
    window.dispatchEvent(new Event('pcp-panel140'));
  }
  function paintMap(){
    const ch=parsedSave()?.adv?.chapter;
    const action=mapRoot?.querySelector('.mp-act .mp-go[data-go="'+Number(ch)+'"]')?.closest('.mp-act');
    if(!action||!mapRoot.isConnected||!mapRoot.classList.contains('active')||pureAFK||paused||document.hidden||dead()){
      routeCard?.remove();fitReset216();mapNative?.removeAttribute('data-pcp-native-tip');mapNative=null;return;
    }
    if(mapNative!==action){mapNative?.removeAttribute('data-pcp-native-tip');mapNative=action}
    const rows=tgts().filter(t=>t.x||t.hunt||t.v==='loop');
    const stone=window.__pcpStoneTarget?.();
    const progress=stone&&window.__pcpFarm?.find(x=>x.stoneKey===stone.key||stone.x?.gems?.includes(x.stoneKey));
    const lock=window.__pcpWildLockState?.()?.lock;
    const localLock=saveApplied===saveSequence&&lock&&lock.ci===Number(ch)&&lock.seed===saveSnapshot?.seed?.since+':'+saveSnapshot?.seed?.id;
    const tip=[localLock?'✨ 已预约 '+(lock.nm||'异色'):'',progress?.short?progress.short+(Number.isFinite(progress.progress)?' '+(stone.x?.kind==='drop'&&!stone.x?.pred?' 下次 '+progress.progress.toFixed(2):' '+Math.round(progress.progress))+'%':''):rows.length>1?'可刷 '+(rows.length-1)+' 项':''].filter(Boolean).join(' · ');
    if(tip){if(action.dataset.pcpNativeTip!==tip)action.dataset.pcpNativeTip=tip}else action.removeAttribute('data-pcp-native-tip');
    if(!rows.length){routeCard?.remove();fitReset216();return}
    if(!routeCard){
      routeCard=document.createElement('details');routeCard.dataset.pcp='map-targets';
      routeCard.style.cssText='margin:3px 0;padding:4px;border-radius:10px;background:#122132;color:#d1e5fb;font:600 12px/1.4 system-ui';
      routeCard.onclick=mapCommand216;
      routeCard.ontoggle=()=>{fitReset216();queueMap()};
    }
    if(routeCard.parentNode!==mapRoot){mapRoot.append(routeCard);fitReset216()}
    const running=!!(AR.on||AR.moving),blocked=!!(busy||AR.armed||running||!mapActions.canYield());
    const owner=PCP.ugOwner(saveSnapshot),go=action.querySelector('.mp-go[data-go="'+Number(ch)+'"]');
    const selected=rows.find(t=>t.v===AR.tgt);
    const keys=new Map(rows.map(t=>[t.v,mapRow216(t)]));
    const sig=JSON.stringify([ch,owner,blocked,running,AR.epoch,AR.tgt,AR.why,tip,[...keys.values()]]);
    if(routeCard.view216?.go===go&&sig===routeCard.view216.sig)return;
    const scroll=routeCard.scrollTop;
    routeCard.view216={sig,go,owner,epoch:AR.epoch,target:AR.tgt,rows:keys,ch};
    routeCard.replaceChildren();
    const title=document.createElement('summary');title.textContent=running?'自动重置 · 进行中':'本章重置与刷石 · '+rows.length+' 项';title.style.width='100%';routeCard.append(title);
    for(const t of rows){
      const b=document.createElement('button');b.type='button';b.dataset.target=t.v;b.disabled=blocked||!!t.disabled;
      b.textContent=t.x?'💎 '+t.x.gems.map(g=>window.__pcpFarmLabel(g)).join('＋'):t.v==='pump'?'特大南瓜精':t.t.split('·')[0].trim();
      if(t.hunt)b.textContent='✨ '+PCP.huntNames.get(t.hunt);
      b.title=t.t;b.setAttribute('aria-pressed',String(t.v===AR.tgt));
      b.style.cssText='min-height:34px;border:1px solid #50718b;color:white;padding:4px 7px;border-radius:8px;font:inherit;background:'+(t.v===AR.tgt?'#176052':'#213650');
      routeCard.append(b);
    }
    const status=document.createElement('div');status.setAttribute('role','status');
    status.textContent=[selected?.t||'请选择本章目标',running&&tip,AR.why].filter(Boolean).join(' · ');
    routeCard.append(status);
    function button(cmd,text,disabled=false){
      const b=document.createElement('button');b.type='button';b.textContent=text;
      b.dataset.reset216=cmd;b.disabled=disabled;routeCard.append(b);
    }
    if(running)button('stop','停止自动重置');
    else if(selected?.x||selected?.v==='loop'){
      const note=document.createElement('div');note.textContent='需保持前台。会重复重开本章，自动操作有账号风险。';
      routeCard.append(note);button('start','开始自动重置',blocked||!!selected.disabled);
    }
    button('more','全部石头与路线');
    routeCard.scrollTop=scroll;
    if(routeCard.open)window.dispatchEvent(new Event('pcp-panel140'));
  }
  function bindMap(){
    mapWatch.disconnect();
    mapRoot=paused||pureAFK||dead()||document.hidden?null:document.querySelector('#screen-map.active');
    if(mapRoot){mapWatch.observe(mapRoot,{subtree:true,childList:true});queueMap()}
    else{routeCard?.remove();fitReset216();mapNative?.removeAttribute('data-pcp-native-tip');mapNative=null}
  }
  watchScreen('screen-map',bindMap);
  onWin('pcp-afk',bindMap);
  onWin('pcp-save-ready',queueMap);
  window.__pcpRouteReady=()=>{arSig='';arPaint();queueMap()};let arSig='';let arSlow=0;function refreshReset(){if(dead()||paused||document.hidden)return;if((pureAFK||Date.now()<PERF.until)&&(++arSlow%3))return;if(!AR.on){const targets=tgts();const s=JSON.stringify([PCP.ugOwner(saveSnapshot),parsedSave()?.adv?.chapter])+'|'+targets.map(t=>t.v+t.t).join('|')+AR.why+JSON.stringify(QCACHE)+Math.floor(Date.now()/60000);if(s!==arSig){arSig=s;arPaint(targets)}}}
  window.addEventListener('pcp-save-ready',refreshReset);
  hudInterval(refreshReset,60000);
  // 0.2.9.15：重置+自动收回悬浮条大框脚部；灰底白字；去掉右下角独立浮层
  try{const old=document.querySelector('[data-pcp=rstdock]');if(old)old.remove()}catch(_){}
  window.__pcpEnsureFoot=(line)=>{
    if(!line||!line.isConnected)return;let foot=line.querySelector('[data-pcp=foot]');
    if(!foot){foot=document.createElement('div');foot.setAttribute('data-pcp','foot');foot.className='pcp-foot';
      line.appendChild(foot)}
    if(el.parentNode!==foot)foot.insertBefore(el,foot.firstChild);
    if(ar.parentNode!==foot)foot.appendChild(ar)
    el.style.cssText='min-height:28px;height:28px;border-radius:7px;font:700 12px/1 sans-serif;padding:0 10px;border:1px solid #8a93a8;background:#4a5568;color:#fff;cursor:pointer;flex:none';
    ar.style.cssText='display:flex;flex:1 1 150px;min-width:0;flex-wrap:wrap;gap:5px;align-items:center';
    const open=window.__pcpIsOpen&&window.__pcpIsOpen();foot.style.display=open?'none':'flex';
    paintBtn();arPaint()};
  // 0.4.14：循环提醒要知道规划器自动重置开没开；0.4.26：临点强行接管时可立刻暂停自动重置
  window.__pcpStoneTravel105=()=>!!AR.moving;
  window.__pcpResetTicket108=()=>{
    if(AR.moving&&AR.transfer106)return {owner:AR.transfer106.owner,resume:AR.transfer106.key,detail:AR.transfer106.detail};
    if(!AR.on||!AR.key105||!AR.x)return null;
    return {owner:AR.owner105,resume:AR.key105,detail:{home176:AR.home105,kind:AR.kind106,queued:!!AR.qk,trip:!!AR.trip,
      joint:AR.joint106,base:AR.base,loopRetry:!!AR.loopRetry106}};
  };
  function queueResume106(reason){
    if(!AR.key105||!AR.x)return;
    mapActions.home(reason,AR.key105,{home176:AR.home105,kind:AR.kind106,queued:!!AR.qk,trip:!!AR.trip,
      joint:AR.joint106,base:AR.base,loopRetry:!!AR.loopRetry106});
  }
  window.__pcpResume105=(key,detail)=>{
    if(AR.on||arBusy||AR.moving)return false;
    const S=arReadSave(false),X=window.__pcpFarmNow?.();
    if(!S?.adv||S!==saveObject||saveApplied!==saveSequence||!X?.F||X.F.ci!==S.adv.chapter||X.F.mode||
       !X.LIVE?.routes105||!window.__pcpWX||!window.__pcpMegaD||arCheckHandoff(S).yield||isShinyBattleNow(S))return false;
    if(detail?.queued&&!QCACHE.some(q=>q.k===key))return 'cancel';
    if(detail?.base?.some(([g,n,sh])=>cnt(S,g,false)>n||cnt(S,g,true)>sh)){
      if(!detail.queued)return 'finished';
      const r=advanceQueue(key,S);
      if(r.next){mapActions.home('继续刷下一颗',r.next.k,{queued:true});return true}
      if(r.done)return 'finished';
    }
    const pin=detail?.kind==='drop'&&Number.isInteger(detail.home176)?{key,ci:detail.home176}:null;
    const t=tgts(pin).find(x=>x.k===key&&x.kind!=='raid'&&(!detail?.kind||detail.kind===x.kind));
    if(!t){
      if(cnt(S,key,false)&&cnt(S,key,true))return 'finished';
      const rule=X.LIVE.drops?.find(d=>[d.gem].flat().includes(key));
      if(rule&&['day','night'].includes(rule.when)&&rule.when!==(PCP.wildPhaseAt(Date.now())==='night'?'night':'day'))return 'expired';
      return false;
    }
    if(detail?.joint&&t.keys.slice().sort().join('|')!==detail.joint)return 'cancel';
    if(detail?.queued&&t.x&&!t.qk)return 'cancel';
    AR.user=true;AR.tgt=t.v;AR.pickChapter=S.adv.chapter;AR.loopRetry106=!!detail?.loopRetry;
    arStart(!!detail?.trip,true,pin);
    return AR.on||!!AR.moving;
  };
  window.__pcpPauseStone176=owner=>{
    const job=window.__pcpResetTicket108();
    if(!owner||job?.owner!==owner||!job.resume)return;
    mapActions.home('战斗结束后继续刷石',job.resume,{...job.detail,battle176:true});
    arStop('战斗中，已保留刷石目标');
  };
  window.__pcpPauseARForWildLock=(reason)=>{
    if(!AR.on&&!AR.moving)return;
    if(AR.key105&&AR.x||AR.transfer106){
      if(AR.on&&AR.x&&AR.key105)queueResume106('预约闪光优先');
      else if(AR.transfer106)mapActions.home('预约闪光优先',AR.transfer106.key,AR.transfer106.detail);
    }
    arStop(reason||'⚡ 野生异色临点接管，已暂停自动重置');
  };
  liveReset216=owner=>{
    if(AR.on&&AR.owner105===owner||AR.moving&&AR.transfer106?.owner===owner)
      return {token:AR.epoch,label:AR.x?'停止刷石':AR.moving?'取消刷石切图':'停止自动重置'};
    return null;
  };
  window.__pcpStopReset=()=>{mapActions.cancel();if(AR.on||AR.moving)arStop('已取消自动重置')};
  window.__pcpStoneTarget=()=>AR.on&&AR.x?{key:AR.x.tag,x:AR.x,trip:AR.trip}:null;
  window.__pcpAutoResetState=()=>({on:!!AR.on,target:AR.tgt||'',armed:!!AR.armed});
  window.__pcpArMetrics=()=>({...AR_METRICS,runs:AR.runs,on:!!AR.on,armed:!!AR.armed,why:AR.why,lockGap:AR.lockGap,obsActive:!!arObs});
})();
// ---- 0.2.9.7：正在刷什么（超级石）+ 首领小信息 + 按目标自动重置 ----
// 只读存档（共用 parsedSave，原文没变就不重算）；掉落规则、掉率、判定次数全部照游戏源码（data/live.json 由构建时从 app.js 摘出）。
// 「再打几只就掉」用游戏自己的固定判定（训练家编号 + 判定序号），只在本机算，训练家资料不存、不传。
(function(){
  const B=globalThis.browser||globalThis.chrome;let LIVE=null,LP=null;
  // 0.2.9.9：再读 route.json（构建时按游戏源码每一章每一格的野生出没表算好的），得到「这一章哪几格真的会出这个家族」。
  // 没写死地点的石头（黑鲁加、班基拉斯、大嘴娃）以前直接跳过；有地点的也按真实出没格算，过了最后一格就重来。
  const loadLive=()=>LP||(LP=Promise.all([loadDataOnce('live'),loadDataOnce('route').catch(()=>null)]).then(([d,rt])=>{const by={},meta={};
    for(const [k,arr] of Object.entries((rt&&rt.r)||{}))for(const o of arr||[]){if(!o||o.kind!=='wild')continue;const m=(by[o.ci]||={});(m[k]||=new Set());for(const n of o.nodes||[])if(n&&n.nm)m[k].add(n.nm);
      const mm=(meta[o.ci]||={});const cur=mm[k];const last=o.nodes&&o.nodes[o.nodes.length-1];if(last){const to=last.to||0;if(!cur||to>cur.to)mm[k]={pos:last.pos,from:o.nodes[0].from||1,to,nSteps:o.nSteps||0}}}
    d.rtNodes=by;d.rtMeta=meta;d.routes105=rt;LIVE=d;window.__pcpChReg=c=>{const x=LIVE&&LIVE.ch&&LIVE.ch[c];return x?x[1]:''};try{window.__pcpRouteReady&&window.__pcpRouteReady()}catch(_){}return d}).catch(()=>{LP=null;return null}));
  const WHEN={day:'白天',night:'夜晚',rain:'下雨',sun:'大晴天',fog:'起雾',storm:'雷雨',snow:'下雪',sand:'沙暴',hail:'冰雹'};
  function mkRoll(K,since,id){const seed=`${since??''}:${id??''}`;const h=f=>{let ye=1779033703^(K[0]<<16|K[1]),la=3144134277^(K[2]<<16|K[3]);for(let i=0;i<f.length;i++){const c=f.charCodeAt(i);ye=Math.imul(ye^c,2654435761);la=Math.imul(la^c,1597334677)}
    ye=Math.imul(ye^ye>>>16,2246822507)^Math.imul(la^la>>>13,3266489909);la=Math.imul(la^la>>>16,2246822507)^Math.imul(ye^ye>>>13,3266489909);return (4294967296*(2097151&la)+(ye>>>0))/9007199254740992};
    return (f,n,i=0)=>h(`${seed}|${f}|${n}|${i}`)}
  const cnt=(S,g,sh)=>{const v=((S.mega||{})[sh?'s':'g']||{})[g];return Array.isArray(v)?(+v[0]||0)+(+v[1]||0):(+v||0)};
  const own=(S,g,sh)=>cnt(S,g,sh)>0;
  const se=(d,node,reg)=>!d.at||d.at.some(z=>z===node||z===reg+':'+node||z===reg+':*');
  const canTxt=(S,g)=>own(S,g,false)?'只会掉异色':own(S,g,true)?'只会掉普通':'普通和异色都能掉';
  // 当前章节能刷的超级石。0.2.9.9：按 route.json 真实出没格算 idx（赫拉克罗斯在城都第7章只在第1格 Route 42，约前5场），过了最后一格就重来；没写死地点的也算。
  function farmInfo(S){if(!S||!S.adv||!LIVE)return null;const A=S.adv,ch=+A.chapter||0,C=LIVE.ch[ch];if(!C)return null;const reg=C[1];const nodes=(A.nodes||[]).map(n=>n&&n.name);
    const cur=nodes[+A.node||0];const R=S.trainer?mkRoll(LIVE.key,S.trainer.since,S.trainer.id):null;const out=[];
    for(const d of LIVE.drops){
      const We=[].concat(d.gem).filter(g=>!(own(S,g,false)&&own(S,g,true)));if(!We.length)continue;
      const RN=(LIVE.rtNodes||{})[ch]||{};const rn=new Set([].concat(d.gem).flatMap(g=>[...(RN[g]||[])]));
      let idx=nodes.length?pcpDropIdx(LIVE,d,A,ch,reg):[];
      // 存档还没写下本节点名时：按 route.json 的 pos（从 1 起，和章节步骤下标一致）直接定早退格
      if(!idx.length&&!nodes.length){const mt0=((LIVE.rtMeta||{})[ch]||{})[d.tag||([].concat(d.gem)[0])]||((LIVE.rtMeta||{})[ch]||{})[[].concat(d.gem)[0]];
        if(mt0&&mt0.pos)idx=[mt0.pos-1];else if(rn.size)idx=[0]}
      if(!idx.length)continue;
      const tag=d.tag||d.gem;const n=Math.max(0,Math.floor(+((S.mega||{}).n||{})[tag]||0));
      const dry=PCP.wildGemDry(S.mega,tag,[].concat(d.gem),n),chance=PCP.wildGemChance(d.rate,dry);
      let pred=null,pred2=null;if(R){const hits=PCP.predictGem(R,'gem:',tag,[].concat(d.gem),d.rate,n,S.mega,LIVE.shinyFirst,2)?.hits||[];
        pred=hits[0]?{left:hits[0].left,g:hits[0].g,sh:hits[0].sh}:null;
        pred2=hits[1]?{left:hits[1].left,g:hits[1].g,sh:hits[1].sh}:null}
      const place=[...new Set(idx.map(i=>(C[2]||{})[nodes[i]]).filter(Boolean))];
      const mt=((LIVE.rtMeta||{})[ch]||{})[tag]||((LIVE.rtMeta||{})[ch]||{})[We[0]]||null;
      out.push({kind:'drop',tag,gems:We,rate:d.rate,dry,chance,when:d.when||null,n,pred,pred2,idx,here:idx.includes(+A.node||0),fam:d.fam.map(f=>LIVE.fz[f]).filter(Boolean),place,label:C[0],to:mt&&mt.to,pos:mt&&mt.pos,nSteps:mt&&mt.nSteps})}
    for(const p of LIVE.spots){const [r,nm]=p.at.split(':');if(r!==reg||!nodes.includes(nm))continue;if(own(S,p.gem,false)&&own(S,p.gem,true))continue;
      const q=Math.max(0,Math.floor(+((S.mega||{}).q||{})[p.gem]||0));
      out.push({kind:'spot',tag:p.gem,gems:[p.gem],rate:LIVE.spotRate,when:p.when||null,n:q,pred:null,pred2:null,idx:[nodes.indexOf(nm)],here:nodes[+A.node||0]===nm,team:p.team.map(f=>LIVE.fz[f]).filter(Boolean),place:[(C[2]||{})[nm]].filter(Boolean),label:C[0]})}
    const activeRaid=A.battle?.megaRaid||A.zone?.mch||null;let raidPred=null;if(R&&LIVE.raids&&activeRaid){for(const rd of LIVE.raids){if(rd.key!==activeRaid)continue;if(own(S,rd.key,false)&&own(S,rd.key,true))continue;const rn=Math.max(0,Math.floor(+((S.mega||{}).r||{})[rd.key]||0));const rate=rd.gem!=null?+rd.gem:(LIVE.raidGem||0.03);
      const next=PCP.predictRaid(R,rd.key,rn,rate,LIVE.raidShiny||.1,S.mega,rd.shiny,rd.gem!=null)?.stone;
      if(next)raidPred={...next,n:rn};
      if(raidPred)break}}
    return {label:C[0],ci:ch,cur,nodeNames:nodes,node:+A.node||0,nodes:nodes.length,list:out,raidPred,mode:A.event?'活动':A.zone?'传说区域':A.tower?'对战塔':A.league?'精英联盟':'',battle:A.battle||null}}
  // 近期刷怪节奏：只记在本机 localStorage
  // Only recompute deterministic drop predictions when their inputs change.
  let farmKey='',farmValue=null,farmWorker=null,farmSeq=0,farmPending='',farmNext=null,farmCurrent=null,farmFallback=false,farmStarting=false,farmEpoch=0;
  function stopFarm(){if(farmWorker){farmWorker.terminate();farmWorker=null}farmPending='';farmNext=null;farmCurrent=null;farmSeq++;farmEpoch++;farmStarting=false}
  window.__pcpStopFarm=stopFarm;
  function farmLocal(job){if(!job||paused)return;farmPending='';farmCurrent=null;farmKey=job.key;farmValue=farmInfo(job.save);RAW0=null;RAWL=null;try{tick(false)}catch(_){}}
  function farmFail(){if(farmWorker){try{farmWorker.terminate()}catch(_){}farmWorker=null}farmFallback=true;farmStarting=false;const job=farmNext||farmCurrent;farmNext=null;farmLocal(job)}
  function farmSend(job){if(!job)return;farmPending=job.key;farmCurrent=job;if(farmFallback){farmLocal(job);return}if(!farmWorker)return;try{farmWorker.postMessage({type:'farm',id:job.id,save:job.save})}catch(_){farmFail()}}
  function farmCached(S){if(!S||!S.adv||paused)return null;const A=S.adv,T=S.trainer||{};
    // P-15: key 剔除 A.node；同章推进节点时 O(1) 原地更新 node/cur/here，免每步通信 farm-worker
    const nodes=(A.nodes||[]).map(n=>n&&{name:n.name,type:n.type});
    const M=S.mega,mega=M&&{n:M.n,nd:M.nd,g:M.g,s:M.s,q:M.q,r:M.r,dry:M.dry,qd:M.qd};
    const key=JSON.stringify([A.chapter,nodes,mega,T.since,T.id,!!A.event,!!A.zone,!!A.tower,!!A.league,A.battle?.megaRaid,A.zone?.mch]);
    if(key!==farmKey||farmPending){
      if(key===farmPending){farmNext=null;return null}
      if(key===farmNext?.key)return null;
      const job={key,id:++farmSeq,save:{adv:{chapter:A.chapter,node:A.node,nodes,event:!!A.event,zone:A.zone?{mch:A.zone.mch}:null,tower:!!A.tower,league:!!A.league,battle:A.battle?{megaRaid:A.battle.megaRaid}:null},mega,trainer:S.trainer?{since:T.since,id:T.id}:null}};
      if(farmPending)farmNext=job;else farmSend(job);
      if(!farmFallback&&!farmWorker&&!farmStarting){farmStarting=true;const generation=farmEpoch;createPCPWorker('farm-worker.js').then(w=>{if(generation!==farmEpoch){w.terminate();return}farmStarting=false;if(paused||!farmCurrent){w.terminate();return}farmWorker=w;
        w.onmessage=e=>{const d=e.data||{};if(w!==farmWorker||paused)return;if(d.type==='farm'){if(d.id!==farmCurrent?.id)return;const finished=farmPending;farmPending='';farmCurrent=null;if(!farmNext){farmKey=finished;farmValue=d.result;RAW0=null;RAWL=null;try{tick(false)}catch(_){}}else{const next=farmNext;farmNext=null;farmSend(next)}}else if(d.type==='error')farmFail()};
        w.onerror=()=>{if(w===farmWorker)farmFail()};try{w.postMessage({type:'init',live:LIVE});farmSend(farmCurrent)}catch(_){farmFail()}
      }).catch(()=>{if(generation===farmEpoch)farmFail()})}
    }
    if(key!==farmKey)return null;
    if(farmValue){const nd=+A.node||0;farmValue.node=nd;farmValue.cur=(farmValue.nodeNames||[])[nd];farmValue.battle=A.battle||null;for(const x of farmValue.list||[])x.here=Array.isArray(x.idx)&&x.idx.includes(nd)}
    // The menu's save listener runs before the route worker. Notify it after
    // the caller has installed F, once per new result, never per node.
    if(farmValue&&farmValue!==F){
      const ready=farmValue;
      queueMicrotask(()=>{if(F===ready&&!paused&&!dead()&&!document.hidden)window.__pcpRouteReady?.()});
    }
    return farmValue}
  let PACE=[];try{PACE=(JSON.parse(localStorage.getItem('pcpPaceHist')||'[]')||[]).slice(-40)}catch(_){PACE=[]}
  function notePace(b){b=Math.max(0,Math.floor(+b||0));const t=Date.now();const last=PACE[PACE.length-1];if(last&&last.b===b)return;PACE.push({t,b});if(PACE.length>40)PACE=PACE.slice(-40);try{localStorage.setItem('pcpPaceHist',JSON.stringify(PACE))}catch(_){}}
  function recentSec(){if(PACE.length>=2){const a=PACE.slice(-11);let db=0,dt=0;for(let i=1;i<a.length;i++){const d=a[i].b-a[i-1].b,tt=a[i].t-a[i-1].t;if(d>0&&tt>0&&tt/d<600000){db+=d;dt+=tt}}if(db>=5){const s=dt/1000/db;if(s>2&&s<600)return {sec:s,est:false}}}
    const P=null;return null}
  function paceSec(S){const r=recentSec();if(r)return r;const P=S&&S.stats&&+S.stats.playMs>0&&(+S.stats.battles||+S.stats.wins)?{b:+S.stats.battles||+S.stats.wins,ms:+S.stats.playMs}:null;
    if(P&&P.b){const s=P.ms/1000/P.b;if(s>2&&s<600)return {sec:s,est:true}}return null}
  // Only raids require a separate entry-to-entry clock.
  let SH={};try{const raids=JSON.parse(localStorage.getItem('pcpRaidCyclesV2')||'{}')||{};for(const [k,h] of Object.entries(raids))if(k.startsWith('r:')&&h&&typeof h==='object')SH[k]={last:h.last,rises:Array.isArray(h.rises)?h.rises.slice(-10):[],entryRate:h.entryRate}}catch(_){SH={}}
  function noteStone(key,n){if(!key.startsWith("r:"))return;n=Math.max(0,Math.floor(+n||0));const now=Date.now();let h=SH[key];if(!h){const keys=Object.keys(SH);if(keys.length>=512)delete SH[keys[0]];h=SH[key]={last:n,rises:[]}}
    if(n<h.last){h.last=n;h.rises=[];delete h.entryRate;if(key.startsWith('r:'))try{localStorage.setItem('pcpRaidCyclesV2',JSON.stringify(Object.fromEntries(Object.entries(SH).filter(([k])=>k.startsWith('r:')))));(globalThis.browser||globalThis.chrome).storage.local.remove('pcpRaidCycleV2:'+key.slice(2))}catch(_){}return}
    if(n>h.last){h.rises.push({t:now,d:n-h.last});if(h.rises.length>10)h.rises=h.rises.slice(-10);h.last=n;try{if(key.startsWith('r:')){localStorage.setItem('pcpRaidCyclesV2',JSON.stringify(Object.fromEntries(Object.entries(SH).filter(([k])=>k.startsWith('r:')))));const q=stoneRate(key);if(q)(globalThis.browser||globalThis.chrome).storage.local.set({['pcpRaidCycleV2:'+key.slice(2)]:q})}}catch(_){}}}
  // 团战排班保留独立测速。
  function durTxt(hrs){if(hrs<0.05)return '不到 5 分钟';if(hrs<1)return Math.max(1,Math.round(hrs*60))+' 分钟';const hh=Math.floor(hrs),mm=Math.round((hrs-hh)*60);return mm?`${hh} 小时 ${mm} 分`:`${hh} 小时`}
  function stoneRate(key){const h=SH[key];const r=h&&h.rises||[];if(r.length<2)return h&&h.entryRate||null;let dt=0,dn=0,used=0;
    for(let i=1;i<r.length;i++){const gap=r[i].t-r[i-1].t;if(gap>0&&(key.startsWith('r:')?r[i].d===1:gap/r[i].d<600000)){dt+=gap;dn+=r[i].d;used++}}
    return dn>=1&&dt>0?{ms:dt/dn,used}:h&&h.entryRate||null}
  // Save snapshots are replaced on every applied save. Invalidate separately
  // for clock-driven effects even when no new save has arrived.
  const etaMemo175=new Map();let etaSnap175;
  function stoneEta(key,left,what,x,F,check,S){
    if(!(left>0))return '';
    if(key.startsWith('r:')){
      const h=SH[key],r=h?.rises||[],end=r.at(-1),prev=r.at(-2);
      const q=h?.entryRate||(end?.d===1&&end.t>prev?.t?{ms:end.t-prev.t}:null);
      return q?'按完整团战循环约 '+durTxt(left*q.ms/3600000)+what:'完整循环时间统计中';
    }
    const snap=typeof saveSnapshot==='undefined'?null:saveSnapshot;
    if(snap!==etaSnap175){etaSnap175=snap;etaMemo175.clear()}
    const now=Date.now(),memo=etaMemo175.get(key),pace=snap?.stonePace108;
    const avg=S.stats?.playMs/(S.stats?.battles||S.stats?.wins)||0;
    if(memo&&memo.snap===snap&&memo.pace===pace&&memo.left===left&&memo.avg===avg&&memo.ci===F.ci&&
      memo.gem===x.gems?.[0]&&memo.wx===window.__pcpWX&&memo.gap===check?.left&&now>=memo.at&&now<memo.until)return memo.text;
    const battles=check?(left-1)*LIVE.spotGap+check.left:
      PCP.stoneBattles175(snap,WILD,LIVE,window.__pcpWX,F.ci,x,left);
    if(battles==null)return '当前无可用遇敌概率';
    if(!battles)return '现在可进图判定';

    const ms=PCP.stoneSpeed175(snap,LIVE,F.ci)||(avg>0&&avg<600000?avg:0);
    const units=(check?'重判还需 ':'按本章最优循环约 ')+Math.ceil(battles)+' 场';
    const text=units+(ms?' · 约 '+durTxt(battles*ms/3600000):' · 待测战速')+(check?' · 另计切图':'');
    let until=(Math.floor(now/3600000)+1)*3600000;
    for(const v of [snap?.buffs?.rare,snap?.buffs?.dex,...Object.values(snap?.roam?.at||{})])
      if(v?.until>now&&v.until<until)until=+v.until;
    if(etaMemo175.size>=24)etaMemo175.clear();
    etaMemo175.set(key,{snap,pace,left,avg,ci:F.ci,gem:x.gems?.[0],wx:window.__pcpWX,gap:check?.left,at:now,until,text});
    return text;
  }
  // 这场团体战还剩多久：用时间表里这场团体战的开放窗口（来自游戏的天气规则，规划器每次发版时带上）
  function raidLeftTxt(key){try{const M=window.__pcpMegaD;const s=M&&(M.stones||[]).find(x=>x.k===key);if(!s||!s.raidWin||!s.raidWin.length)return '';
      const P=x=>new Date(String(x).replace(' ','T')+':00+08:00').getTime();const now=Date.now();
      const BJ=ms=>{const d=new Date(ms+8*3600e3),z=n=>String(n).padStart(2,'0');return `${z(d.getUTCMonth()+1)}-${z(d.getUTCDate())} ${z(d.getUTCHours())}:${z(d.getUTCMinutes())}`};
      let nxt=null;for(const [a,b] of s.raidWin){const sa=P(a),sb=P(b);if(now>=sa&&now<sb)return `本场团体战还剩 ${durTxt((sb-now)/3600000)}结束`;if(sa>now&&(nxt==null||sa<nxt))nxt=sa}
      return nxt!=null?`这场团体战现在没开，下次开 ${BJ(nxt)}`:'这场团体战时间表里暂时没有后续时段'}catch(_){return ''}}
  // Only observed battle-entry to next battle-entry is a full cycle. The first
  // observation after loading is deliberately not treated as an entry.
  let RAID_LAST_ACTIVE=undefined,RAID_ENTRY=null;
  function noteRaidEntry(S){if(!S||!S.adv)return;const active=S.adv.battle&&S.adv.battle.megaRaid||null;
    if(active&&RAID_LAST_ACTIVE!==undefined&&active!==RAID_LAST_ACTIVE){const n=Math.max(0,Math.floor(+(((S.mega||{}).r||{})[active])||0)),now=Date.now();
      if(SH['r:'+active]&&n<SH['r:'+active].last){noteStone('r:'+active,n);RAID_ENTRY=null}
      if(RAID_ENTRY&&RAID_ENTRY.key===active&&n===RAID_ENTRY.n+1&&now>RAID_ENTRY.t){
        const k='r:'+active,h=SH[k]||(SH[k]={last:n,rises:[]});h.entryRate={ms:now-RAID_ENTRY.t,used:1};
        try{localStorage.setItem('pcpRaidCyclesV2',JSON.stringify(Object.fromEntries(Object.entries(SH).filter(([key])=>key.startsWith('r:')))));const q=stoneRate(k);(globalThis.browser||globalThis.chrome).storage.local.set({['pcpRaidCycleV2:'+active]:q})}catch(_){}}
      RAID_ENTRY={key:active,n,t:now};
    }else if(active&&RAID_ENTRY&&active===RAID_ENTRY.key){const n=Math.max(0,Math.floor(+(((S.mega||{}).r||{})[active])||0));if(n<RAID_ENTRY.n)RAID_ENTRY=null}
    RAID_LAST_ACTIVE=active;
  }
  function noteStones(S,F){try{noteRaidEntry(S);if(!F)return;if(F.raidPred)noteStone('r:'+F.raidPred.g,F.raidPred.n)}catch(_){}}
  function hoursTxt(left,ps){if(!ps||!left)return '';const h=left*ps.sec/3600;const approx=ps.est?'大约':'约';if(h<0.05)return approx+'不到 5 分钟';if(h<1)return approx+Math.max(1,Math.round(h*60))+' 分钟';const hh=Math.floor(h),mm=Math.round((h-hh)*60);return approx+(mm?`${hh} 小时 ${mm} 分`:`${hh} 小时`)+(ps.est?'（按总时长估）':'（按最近节奏）')}

  let WILD=null,WP=null;const loadWild=()=>WP||(WP=loadDataOnce('wild').then(d=>{WILD=d;return d}).catch(()=>{WP=null;return null}));


  const windows107=new Map();
  function stoneCondition(x,F,now=Date.now()){
    const w=x&&x.when;if(!w)return {ok:true};
    const phase=t=>{const h=new Date(t).getHours();return h>=8&&h<20?'day':'night'};
    const wx=window.__pcpWX, rec=wx&&wx.ch&&wx.ch[String(F.ci)]&&wx.ch[String(F.ci)].nodes&&wx.ch[String(F.ci)].nodes[(x.here?F.cur:(F.nodeNames||[])[x.idx[0]])||F.cur];
    const t0=wx?Date.parse(String(wx.t0).replace(' ','T')+':00+08:00'):NaN;
    let usedTable107=false;
    const match=t=>{if(w==='day'||w==='night')return phase(t)===w;
      const name=F.nodeNames?.[x.idx[0]]||F.cur;
      if(typeof PCP!=='undefined'&&PCP.stoneSky&&name){
        const sky=PCP.stoneSky(F.ci,name,t,typeof saveSnapshot!=='undefined'?saveSnapshot?.roam:null);
        if(sky!=null)return sky===w;
      }
      usedTable107=true;
      const i=Math.floor((t-t0)/3600000);return rec&&i>=0&&i<rec.eff.length?rec.eff[i]===w:null};
    const ok=match(now);if(ok===true)return {ok:true};let next=null;
    // The live check above is never cached. Only future whole-hour samples
    // repeat across battle saves. The last sample differs at an exact hour.
    const hour=3600000,start=(Math.floor(now/hour)+1)*hour,end=now+691200000;
    const weather=w!=='day'&&w!=='night';
    if(!weather){
      for(let t=start;t<end;t+=hour)if(match(t)===true){next=t;break}
    }else{
      const roam=typeof saveSnapshot!=='undefined'?saveSnapshot?.roam:null;
      const sky=typeof PCP!=='undefined'?PCP.stoneSky:null;
      const route=F.nodeNames?.[x.idx[0]]||F.cur;
      const key=JSON.stringify([F.ci,route,w,start,Math.ceil(end/hour),
        new Date(now).getTimezoneOffset(),new Date(end).getTimezoneOffset(),
        roam?.at,roam?.caught]);
      const saved=windows107.get(key);
      if(saved&&saved.sky===sky&&saved.wx===wx&&saved.base===wx?.t0&&saved.eff===rec?.eff){
        next=saved.next;
      }else{
        for(let t=start;t<end;t+=hour)if(match(t)===true){next=t;break}
        if(!usedTable107){
          if(windows107.size>=32)windows107.delete(windows107.keys().next().value);
          windows107.set(key,{next,sky,wx,base:wx?.t0,eff:rec?.eff});
        }
      }
    }
    const bj=next==null?'\u5929\u6c14\u9884\u62a5\u6682\u65e0\u53ef\u5237\u65f6\u6bb5':new Date(next+28800000).toISOString().slice(5,16).replace('T',' ');
    return {ok:false,known:ok!=null,text:(ok==null?'\u5f53\u524d\u5929\u6c14\u672a\u77e5\uff0c\u65e0\u6cd5\u786e\u8ba4\u4f1a\u51fa\uff01':'\u5f53\u524d'+(w==='day'?'\u9ed1\u5929':w==='night'?'\u767d\u5929':'\u5929\u6c14\u4e0d\u5bf9')+'\uff0c\u4e0d\u4f1a\u51fa\uff01')+' \u4e0b\u6b21\u53ef\u5237\uff1a\u5317\u4eac\u65f6\u95f4 '+bj};
  }
  window.__pcpStoneCondition=stoneCondition;


  // 0.4.13 legend zone / world boss live stats. Rules from src-live/app.js.
  let LEG={},legOwner201=null,lastLeg201='';
  function syncLeg201(S){
    const owner=JSON.stringify([S.trainer?.id,S.trainer?.since]);
    if(owner===legOwner201)return;
    LEG={};lastLeg201='';legOwner201=owner;
    try{
      const old=JSON.parse(localStorage.getItem('pcpLegHud201')||'null');
      if(old?.owner===owner&&old.rows&&S.trainer?.id!=null){
        LEG=old.rows;
        for(const h of Object.values(LEG)){h.active=null;delete h.pending92;delete h.lastStart}
      }
    }catch(_){LEG={}}
  }
  const LEGSIM={};
  function legSave(){try{const ks=Object.keys(LEG);if(ks.length>40)for(const k of ks.slice(0,ks.length-40))delete LEG[k];const value=JSON.stringify({owner:legOwner201,rows:LEG});
    if(value!==lastLeg201){localStorage.setItem('pcpLegHud201',value);lastLeg201=value}}catch(_){}}
  function legName(id){try{const sp=window.__pcpSP&&window.__pcpSP.sp;return sp&&sp[id]&&sp[id].n||('#'+id)}catch(_){return '#'+id}}
  function legBuff(S){try{const b=S&&S.buffs&&S.buffs.capture;if(!b||!(+b.until>Date.now()))return {mult:1,name:''};if(b.key==='golden-razz-berry')return {mult:1.5,name:'金色蔓莓果'};if(b.key==='razz-berry')return {mult:1.25,name:'蔓莓果'};return {mult:1,name:''}}catch(_){return {mult:1,name:''}}}
  function legCatch(S,wb){if(wb)return {p:0.01,buff:{mult:1,name:''}};const buff=legBuff(S);return {p:Math.min(0.6*buff.mult,(3/255)*buff.mult),buff}}
  const pctL=p=>p>=1?'100%':p>0.999?(p*100>=99.99995?'>99.9999%':(Math.round(p*1000000)/10000)+'%'):p>=0.1?(Math.round(p*1000)/10)+'%':(Math.round(p*10000)/100)+'%';
  // 0.4.20：赢 = 掷过捕捉。普通传说/世界首领读 legTries[对手]，异色精英捕捉战（chroma 2）读 elite[区域].cx.tries（存档里的 cxTries）
  function legCnt(S,h){try{if(h.c2){const x=(S.cxTries||{})[h.zid];return {v:x?Math.max(0,Math.floor(+x.tries||0)):0,caught:!!(x&&x.caught)}}return {v:Math.max(0,Math.floor(+((S.legTries||{})[h.foe])||0)),caught:false}}catch(_){return {v:0,caught:false}}}
  function legKey(zid,foe,elite,chroma){return zid+':'+foe+(elite?':e'+elite:'')+(chroma===2?':c2':'')}
  // Count only observed transitions. Game increments battles at start, wins at
  // victory, and cx.tries only when a ball is actually rolled.
  function settle92(S,h,Z,uid){
    const b=S.stats?.battles,w=S.stats?.wins,turn=+(Z.tries||1);
    const ids=S.road?.length?S.road:S.eventTeams?.['zone:'+h.zid]||S.team;
    const team=Array.isArray(ids)&&ids.length?JSON.stringify([S.trainer?.id,S.trainer?.since,ids.map(String)]):null;
    const prev=h.pending92;
    if(prev&&prev.uid!==uid){
      const delta=w-prev.w;
      const valid=Number.isFinite(b)&&Number.isFinite(w)&&b===prev.b+(uid?1:0)&&prev.group===h.group92;
      // Leaving a zone, skipping snapshots or changing accounts cannot prove a defeat.
      if(valid&&(delta===1||delta===0&&turn===prev.turn+1)){
        h.w92+=delta;h.n92++;
      }
      if(!valid||delta!==0||turn!==prev.turn)delete h.pending92;
    }
    if(!uid||!team||!Number.isFinite(b)||!Number.isFinite(w))return;
    if(team!==h.group92){
      h.group92=team;h.w92=0;h.n92=0;delete h.pending92;
    }
    if(h.pending92?.uid!==uid)h.pending92={uid,b,w,turn,group:team};
  }
  function record92(n,w){
    return n?'已结算 '+n+' 场 · '+w+' 胜 '+(n-w)+' 负 · '+pctL(w/n):'暂无已结算场次';
  }
  // Use the actual opponent, not the route identifier of a different form.
  function encounter201(S){
    const a=S?.adv,z=a?.zone,b=a?.battle;
    if(!z||z.id==null)return null;
    const zid=String(z.id),live=b?.zone!=null&&String(b.zone)===zid?b:null;
    const enemy=live?.enemies?.[0];
    const foe=String(enemy?.id??z.foe??zid),elite=+(live?.elite||z.elite||0),chroma=+(live?.chroma||z.chroma||0);
    return {zid,foe,elite,chroma,key:legKey(zid,foe,elite,chroma),live,enemy};
  }
  function legNote(S){try{
    if(!S||!S.adv)return;const A=S.adv,Z=A.zone&&typeof A.zone==='object'?A.zone:null,bt=A.battle&&typeof A.battle==='object'?A.battle:null;
    const now=Date.now();
    syncLeg201(S);
    for(const key of Object.keys(LEG)){const h=LEG[key];if(!h||h.foe==null)continue;const c=legCnt(S,h),v=c.v;
      if(h.prev==null){h.prev=v;h.base=v;h.rolls=h.rolls||0;h.wasCaught=c.caught;continue}
      if(v>h.prev){h.rolls=(h.rolls||0)+(v-h.prev);h.prev=v;h.changed=now}
      else if(v<h.prev){if(v===0&&!h.c2){h.rolls=(h.rolls||0)+1;h.caught=(h.caught||0)+1;h.base=0}h.prev=v;h.changed=now}
      if(h.c2&&c.caught&&!h.wasCaught&&!(v>h.prev)){h.caught=(h.caught||0)+1}
      h.wasCaught=c.caught}
    if(!Z){
      let dirty=false;
      for(const h of Object.values(LEG))if(h&&(h.active||h.pending92)){
        if(h.pending92)settle92(S,h,{tries:h.pending92.turn},'');
        h.active=null;delete h.pending92;dirty=true;
      }
      if(dirty)legSave();return
    }
    const info=encounter201(S);if(!info)return;
    const {zid,foe,chroma,key}=info;
    let h=LEG[key];if(!h){h=LEG[key]={foe,zid,c2:chroma===2,attempts:0,rolls:0,cyc:[]};const c=legCnt(S,h);h.prev=c.v;h.base=c.v;h.wasCaught=c.caught}
    const inBattle=!!(bt&&bt.zone!=null&&String(bt.zone)===zid);
    const uid=inBattle?String(info.enemy?.uid??(Number.isFinite(S.stats?.battles)?'b'+S.stats.battles:'')):'';
    settle92(S,h,Z,uid);
    if(inBattle&&uid&&h.active!==uid){
      if(h.lastStart&&now-h.lastStart>1500&&now-h.lastStart<30*60000){h.cyc.push(now-h.lastStart);if(h.cyc.length>8)h.cyc=h.cyc.slice(-8)}
      h.lastStart=now;h.attempts=(h.attempts||0)+1;h.active=uid;h.seen=now}
    else if(!inBattle){h.active=null}
    for(const k of Object.keys(LEG))if(k!==key&&LEG[k]){LEG[k].active=null;delete LEG[k].pending92}
    legSave();
  }catch(_){}}
  function legSimAsk(bid,uids,mode){if(globalThis.__pcpEconomy110?.()||pureAFK||paused)return null;const k=sim94.key('zone',saveSnapshot,bid,uids,mode);
    if(!k)return null;
    const old=sim94.get(k);if(Number.isFinite(old))return old;
    const c=LEGSIM[k];if(c&&(c.busy||Date.now()-c.at<120000))return c.win;
    LEGSIM[k]={busy:true,at:Date.now(),win:c?c.win:null};
    try{const fin=x=>{if(Number.isFinite(x?.win)&&!x.err)sim94.put(k,x.win);const o=LEGSIM[k]||{};LEGSIM[k]={busy:false,at:Date.now(),win:x&&!x.err&&Number.isFinite(+x.win)?+x.win:(o.win==null?null:o.win)};try{RAW0=null;tick()}catch(_){}};
      const p=B.runtime.sendMessage({pcp:'bossEval',bid:+bid,uids:uids.map(String),mode},fin);if(p&&p.then)p.then(fin,()=>fin(null))}catch(_){LEGSIM[k]={busy:false,at:Date.now(),win:null}}
    return LEGSIM[k].win}
  function legLines(F,S,b){
    const out=[];try{
    const A=S&&S.adv||{},Z=A.zone&&typeof A.zone==='object'?A.zone:null;
    const zid=String(b.zone!=null?b.zone:(Z&&Z.id!=null?Z.id:''));
    const foe=String((b.enemies&&b.enemies[0]&&b.enemies[0].id)||(Z&&Z.foe)||zid);
    const wb=zid==='493'||foe==='493';
    const elite=+(b.elite||(Z&&Z.elite)||0),chroma=+(b.chroma||Z?.chroma||0);
    const shiny=!!(b.enemies&&b.enemies[0]&&b.enemies[0].shiny)||chroma>0;
    const nm=legName(foe);
    const kind=wb?'世界首领':elite&&!chroma?'精英 '+elite+' 档':'传说区域首领';
    if(elite&&!chroma){out.push({icon:'🎯',txt:kind+'：'+nm+'（精英战不抓宝可梦，只拿奖励）'});return out}
    if(chroma===1){out.push({icon:'🎯',txt:'异色首通战：'+nm+' ✨（本场不投球，打赢后解锁异色捕捉阶段）'});return out}
    const cc=chroma===2?{p:0.01,buff:{mult:1,name:''}}:legCatch(S,wb);
    const h=LEG[legKey(zid,foe,elite,chroma)]||{};
    const raw=chroma===2?Math.max(0,Math.floor(+(((S&&S.cxTries)||{})[zid]||{}).tries||0)):Math.max(0,Math.floor(+((S&&S.legTries)||{})[foe]||0));
    const tries=Math.max(0,h.rolls||0);
    const tracked=!!h.group92;
    const active=!!h.active;
    const wins=tracked?h.w92:tries;
    const done=tracked?h.n92:Math.max(wins,(h.attempts||0)-(active?1:0));
    let l1=kind+'：'+nm+(shiny?' ✨异色':'（普通，不是异色）')+' · 打赢后每次 '+pctL(cc.p)+' 抓到';
    if(wb)l1+='（固定，莓果不影响）';else if(chroma===2)l1+='（异色精英固定 1%）';else l1+=cc.buff.mult>1?'（'+cc.buff.name+' ×'+cc.buff.mult+' 生效中）':'（没开捕捉莓果：蔓莓果 ×1.25、金色蔓莓果 ×1.5）';
    out.push({icon:'🎯',txt:l1});
    let sim=null;try{const et=S&&S.eventTeams||{};const uids=S.road?.length?S.road:et['zone:'+zid]||(wb?et.wb:null);if(Array.isArray(uids)&&uids.length&&!elite)sim=legSimAsk(foe,uids,{elite,chroma})}catch(_){}
    const wrObs=done?wins/done:0;
    let l2=(tracked?'本队 · ':'按投球估算 · ')+record92(done,wins)+(active?' · 进行中 1 场':'');
    if(chroma===2)l2+=' · 本阶段投球 '+raw+' 次';
    else l2+=' · 已投球 '+tries+' 次'+(raw&&raw!==tries?' · 本轮 '+raw+' 次':'');
    if(sim!=null)l2+=' · 模拟胜率 '+pctL(sim);
    out.push({icon:'📊',txt:l2});
    const cyc=h.cyc||[];const avg=cyc.length?cyc.reduce((a,x)=>a+x,0)/cyc.length/1000:null;
    let l3=avg?'一轮约 '+avg.toFixed(1)+' 秒 · 约 '+Math.round(3600/avg)+' 轮/小时':'一轮多久：打满两轮后显示';
    if(raw>0){const cum=1-Math.pow(1-cc.p,raw);l3+=' · 累计出货率 '+pctL(cum)+'（一直没抓到的概率 '+(100*(1-cum)).toFixed(1)+'%）'}else l3+=' · 还没掷过捕捉';
    out.push({icon:'⏱️',txt:l3});
    const noWin=done>=3&&wins===0&&sim==null;
    let l4;
    if(noWin)l4='目前还没打赢过，暂时算不出还要多久';
    else{const wr=done>=3&&wins>0?wrObs:(sim!=null?sim:1);
    const p=Math.max(1e-6,Math.min(1,wr*cc.p));const exp=1/p;
    l4='预计还需约 '+Math.ceil(exp)+' 轮';
    if(avg){const sec=exp*avg;const t=x=>{const mi=x/60;return mi<1?'不到 1 分钟':mi<60?Math.round(mi)+' 分钟':(mi/60).toFixed(1)+' 小时'};
      l4+=' · 约 '+t(sec)+'（一半机会 '+t(Math.log(0.5)/Math.log(1-p)*avg)+'，九成机会 '+t(Math.log(0.1)/Math.log(1-p)*avg)+' 内）'}
    else l4+=' · 时间等测出一轮多久再算';
    if(done>=3&&wins===0&&sim!=null)l4+='（还没打赢过，先按模拟胜率估）';
    else if(done<3&&sim==null)l4+='（先按每轮都赢估）'}
    out.push({icon:'⌛',txt:l4});
    }catch(e){out.push({icon:'🎯',txt:'传说首领统计暂时读不出来'})}
    return out}
  function lines(F,S){const onlyActive=arguments[2]===true,L=[];if(!F)return L;
    const target=window.__pcpStoneTarget?.();
    if(onlyActive&&!target)return L;
    if(!onlyActive&&F.battle&&typeof F.battle==='object'){const b=F.battle;
      if(b.raid){const bf=legBuff(S);const p=Math.min(1,(LIVE.k.RAID_CATCH||0.01)*bf.mult);L.push({icon:'🎯',txt:`团体战首领：捕获率 ${pctL(p)}${bf.name?'（已乘'+bf.name+'×'+bf.mult+'）':''}，第 ${LIVE.k.RAID_PITY} 次一定抓到（游戏保底）`});}
      else if(b.roam){const bf=legBuff(S);const p=Math.min(1,(LIVE.k.ROAM_CATCH||0.04)*bf.mult);L.push({icon:'🎯',txt:`游走传说：每个球 ${pctL(p)} 抓到${bf.name?'（已乘'+bf.name+'×'+bf.mult+'）':''}`});}
      else if(b.zone)L.push(...legLines(F,S,b))}
    if(F.mode&&!F.raidPred)return L;
    if(!F.list.length&&!F.mode&&!window.__pcpStoneTarget?.()?.trip){
      const gems=Object.keys(LIVE.rtNodes?.[F.ci]||{});
      if(gems.length&&gems.every(g=>own(S,g,true)&&own(S,g,false))){
        const short=(LIVE.gz[gems[0]]||gems[0]).replace(/进化石/,'石');
        L.push({icon:'💎',txt:(gems.length===1?short:'本章野生超级石')+' · 普通和异色已集齐',stoneKey:gems[0],short,progress:100});
      }
    }
    const selected=target&&F.list.find(x=>x.tag===target.key||x.gems.includes(target.x.gems[0]));
    const trip=target?.trip;
    const away=trip&&F.ci===83&&trip.id===S.trainer?.id&&trip.since===S.trainer?.since;
    const tracked=selected||(away?target.x:null);
    const visible=[];
    if(tracked)visible.push(tracked);
    if(!target||tracked||F.mode||F.raidPred){
      if(!onlyActive)for(const x of F.list){if(x!==tracked)visible.push(x);if(visible.length===3)break}
    }else L.push({icon:'💎',stoneKey:target.key,txt:(LIVE.gz[target.x.gems[0]]||target.x.gems[0])+' · 等待当前路线预测'});
    for(const x of visible){const nm=x.gems.map(g=>(LIVE.gz[g]||g).replace(/进化石/,'石')).join('/');const w=x.when?`·${WHEN[x.when]||x.when}`:'';
      const wild=x.kind==='drop',dry=wild?(x.dry??PCP.wildGemDry(S.mega,x.tag,[].concat(LIVE.drops?.find(d=>(d.tag||d.gem)===x.tag)?.gem||x.gems),x.n)):x.n;
      const chance=wild?PCP.wildGemChance(x.rate,dry):null;
      const progress=x.pred?100*dry/Math.max(1,dry+x.pred.left):wild?chance*100:undefined;
      let p=wild?`连续未掉 ${dry} 次 · 下次 ${+(chance*100).toFixed(2)}%`:'';
      if(x.pred){p+=(p?' · ':'')+`进度${dry}/${dry+x.pred.left} · 预计再 ${x.pred.left} 次掉${x.pred.sh?'异色':'普通'}`;if(x.pred2)p+=`·再下一颗 ${x.pred2.left} 次`}
      else if(wild){const stat=PCP.wildGemStats(x.rate,dry);if(stat)p+=` · 平均再 ${stat.mean.toFixed(1)} 次`}
      else p=`已打 ${x.n} 次`;const colors=x.gems.map(g=>canTxt(S,g)).join('、');

      const check=x.kind==='spot'?PCP.stoneCheck(LIVE,x.tag,S):null;
      if(!check&&S.adv?.unlocked!=null&&PCP.stoneCheck(LIVE,x.tag,S).block){
        L.push({icon:'⚠️',stone:true,warn:true,stoneKey:x.gems[0],txt:nm+' · 先通关卡洛斯联盟，当前不会掉石头'});continue;
      }
      const condition=check?.waiting?{ok:true}:stoneCondition(x,F);
      let sub='';
      if(!onlyActive&&x.pred&&x.kind==='drop'&&condition.ok){try{sub=stoneEta('n:'+x.tag,x.pred.left,'',x,F,null,S)}catch(_){sub='用时待估算'}}
      if(check&&!check.waiting&&!check.block&&x.tag==='banettite'&&check.team.has(308)&&F.list.some(y=>y.tag==='medichamite')&&PCP.stoneSky(F.ci,'Sommet du Mont Mémoria',Date.now(),S.roam)==='fog')
        Object.assign(check,{block:'优先',text:'雾天优先判定恰雷姆石，请先换下恰雷姆'});
      if(check&&!check.waiting){
        const blocked=check.block||!condition.ok;
        const snap=typeof saveSnapshot==='undefined'?null:saveSnapshot;
        const plan=PCP.spotForecast2111(LIVE,x.tag,S,check,snap,F.ci);
        const ready=check.left?'再打 '+check.left+' 场可重判':'可重新进图判定';
        L.push({icon:blocked?'⚠️':'💎',stone:true,warn:!!blocked,stoneKey:x.tag,here:x.here,short:nm,
          txt:nm+' · '+(blocked?[check.block?check.text:'',condition.text].filter(Boolean).join(' · '):ready),
          progress:plan.progress,sub:blocked?'暂停计时':plan.title+(plan.seconds&&!plan.observed?' · 切图另计':'')});
      }
      else if(check?.waiting)L.push({icon:'💎',stone:true,stoneKey:x.tag,progress:100,txt:nm+' · '+check.text});
      else if(!condition.ok)L.push({icon:'\u26a0\ufe0f',warn:true,stone:true,stoneKey:x.gems[0],farmTag:x.tag,progress,sub:p,txt:nm+'\uff1a'+condition.text});else L.push({icon:'💎',farmTag:x.tag,stoneKey:x.pred?.g||x.gems[0],here:x.here,short:nm.split('/')[0],left:x.pred?.left,txt:`${x.here?'正在刷 ':''}${nm}${w}·${p}·${colors}`,progress,sub:[check?.text||'',x.place?.join('/')||'',x.kind==='drop'&&x.fam?.length?'击败'+x.fam.join('/')+'才计数':'',sub].filter(Boolean).join(' · ')||undefined})}
    if(!onlyActive&&F.raidPred){const r=F.raidPred;L.push({icon:'⚔️',stoneKey:r.g,here:true,short:(LIVE.gz[r.g]||r.g).replace(/进化石/,'石'),left:r.left,txt:`团体战${(LIVE.gz[r.g]||r.g).replace(/进化石/,'石')}·已赢${r.n}把·预计再赢${r.left}把掉${r.sh?'异色':'普通'}石`,progress:100*r.n/(r.n+r.left),sub:[stoneEta('r:'+r.g,r.left,'出石头'),raidLeftTxt(r.g)].filter(Boolean).join(' · ')||undefined})}

    return L}
  // 速度优先用最近 5–10 场的真实涨经验（只记队伍里宝可梦的等级/经验/阶，存在本机 localStorage）；不够就按规则模拟速度（关动画、凰梨果开、在线、不跳过阿戴克、自动换人关）。
  let LVH=[];try{LVH=(JSON.parse(localStorage.getItem('pcpLvHist')||'[]')||[]).slice(-12)}catch(_){LVH=[]}
  function noteLv(b,team,candyFp){b=Math.max(0,Math.floor(+b||0));const last=LVH[LVH.length-1];if(last&&last.b===b&&last.cf===candyFp)return;const m={};for(const x of team)m[x.uid]=[x.level,Math.round(+x.xp||0),x.r];
    LVH.push({t:Date.now(),b,m,cf:candyFp||''});if(LVH.length>12)LVH=LVH.slice(-12);try{localStorage.setItem('pcpLvHist',JSON.stringify(LVH))}catch(_){}}
  function lvRateFromHist(uid){let dt=0,dx=0,pairs=0;const rem=(l,x,r)=>window.PCC.xpTo({l,x,r},100,saveLv?.mult);
    for(let i=1;i<LVH.length;i++){const a=LVH[i-1],b=LVH[i];if(!a.m||!b.m||!a.m[uid]||!b.m[uid])continue;if((a.cf||'')!==(b.cf||''))continue;const gap=b.t-a.t;if(gap<=0||gap>15*60000)continue;const ga=a.m[uid],gb=b.m[uid];if(ga[2]!==gb[2]||gb[0]<ga[0])continue;
      const ra=rem(ga[0],ga[1],ga[2]),rb=rem(gb[0],gb[1],gb[2]);if(ra==null||rb==null)continue;const d=ra-rb;if(!(d>0))continue;dt+=gap;dx+=d;pairs++}
    const mins=dt/60000;if(mins<20||pairs<2)return null;return dx/(dt/3600e3)}

  const hmTxt=h=>{const mm=Math.max(0,Math.round(h*60));if(mm<1)return '不到1分';const hh=Math.floor(mm/60),m2=mm%60;return hh?(m2?`${hh}小时${m2}分`:`${hh}小时`):`${m2}分`};
  // Reuse the already computed level targets. Match slots by UID even
  // when a shiny and a normal form of the same species share the team.
  let teamEta,teamFold,teamHost,teamScreen;
  function clearTeamNative(){
    teamHost?.querySelectorAll('[data-pcp-native-eta]').forEach(n=>n.removeAttribute('data-pcp-native-eta'));
    teamFold?.remove();
  }
  const teamLayout34=new NativeObserver(()=>{
    if(!teamHost?.isConnected||teamEta&&!teamEta.isConnected&&saveLv&&saveApplied===saveSequence)renderTeamEta();
  });
  const teamChanges=new NativeObserver(()=>renderTeamEta());
  function renderTeamEta(){
    const screen=!pureAFK&&!paused&&!document.hidden&&!dead()?document.querySelector('#screen-team.active'):null;
    if(screen!==teamScreen){
      teamLayout34.disconnect();teamScreen=screen;
      if(screen)teamLayout34.observe(screen,{childList:true,subtree:true});
    }
    const host=screen?.querySelector('#team-slots')||null;
    if(host&&quietTeam34&&saveApplied===saveSequence&&!saveBusy)offerSave('team-open',true);
    if(host!==teamHost){
      teamChanges.disconnect();clearTeamNative();teamHost=host;
      if(host)teamChanges.observe(host,{childList:true,subtree:true,attributes:true,attributeFilter:['data-uid']});
    }
    if(!host||!saveSnapshot?.team||!saveLv||saveApplied!==saveSequence){
      clearTeamNative();return;
    }
    const slots=[...host.querySelectorAll(':scope > .slot')];
    const ids=slots.map(slot=>slot.dataset.uid||'');
    if(!ids.some(Boolean)||ids.filter(Boolean).join('|')!==saveSnapshot.team.filter(Boolean).join('|')){
      clearTeamNative();return;
    }
    const targets=new Map(saveLv.list.map(m=>[String(m.uid),m]));
    const missing=new Set(ids.filter(id=>id&&!targets.has(id)));
    const capped=new Map();
    if(missing.size)for(const m of saveSnapshot.mons||[]){
      const uid=String(m.u);
      if(missing.delete(uid))capped.set(uid,m);
      if(!missing.size)break;
    }
    const eta=(t,done)=>{
      if(t?.done)return done;
      if(saveLv.cap&&saveLv.cap<t?.L)return '上限 '+saveLv.cap+' 级';
      return Number.isFinite(t?.h)?hmTxt(t.h):'待同步';
    };
    const rows=ids.map((id,i)=>{
      if(!id){slots[i].removeAttribute('data-pcp-native-eta');return null}
      const x=targets.get(id);
      const m=x||capped.get(id);
      if(!m){slots[i].removeAttribute('data-pcp-native-eta');return null}
      const label=window.__pcpSP?.sp?.[x?x.id:m.i]?.n||slots[i].querySelector('.name,.nm,.slot-name')?.textContent||'第 '+(i+1)+' 位';
      const row=[label+(x?.sh||m.s?' ✨':''),m.l>=100?'已达标':eta(x?.green,'已达标'),m.l>=100?'已满级':eta(x?.full,'已满级'),x?.green?.L||'',x?.est,m.l];
      const tip='糖 '+row[1]+' · 满 '+row[2];
      if(slots[i].dataset.pcpNativeEta!==tip)slots[i].dataset.pcpNativeEta=tip;
      return row;
    }).filter(Boolean);
    if(!rows.length){clearTeamNative();return}
    if(!teamEta){
      teamEta=document.createElement('div');teamEta.dataset.pcp='team-eta';
      teamEta.style.cssText='display:grid;grid-template-columns:minmax(0,1.25fr) minmax(0,1fr) minmax(0,1fr);align-items:center;gap:5px 4px;margin:6px 0;padding:9px 10px;color:#d9e7f5;border:1px solid #38516a;background:#142133;border-radius:12px;font:600 12px/1.4 system-ui;text-align:right;overflow-wrap:anywhere';
    }
    if(!teamFold){
      teamFold=document.createElement('details');teamFold.dataset.pcp='team-eta-fold';
      const summary=document.createElement('summary');summary.textContent='练级详情';teamFold.append(summary,teamEta);
      teamFold.ontoggle=()=>{if(teamFold.open)renderTeamEta()};
    }
    if(!teamEta.isConnected||teamFold.parentNode!==screen){
      if(teamEta.parentNode!==teamFold)teamFold.append(teamEta);
      screen.append(teamFold);
      window.dispatchEvent(new Event('pcp-panel140'));
    }
    if(!teamFold.open)return;
    const sig=JSON.stringify(rows);if(teamEta.dataset.sig===sig)return;
    teamEta.dataset.sig=sig;teamEta.replaceChildren();
    const cell=(text,color,align='right')=>{
      const el=document.createElement('span');el.style.color=color;el.style.textAlign=align;
      el.textContent=text;teamEta.append(el);return el;
    };
    cell('预计剩余','#aebfd4','left');cell('到喂糖线','#7fe1b6');cell('到 100 级','#accbff');
    for(const [name,g,f,line,est,level] of rows){
      const row=document.createElement('div');
      row.style.cssText='grid-column:1 / -1;display:grid;grid-template-columns:subgrid;align-items:center;border-top:1px solid #304357;padding:5px 0';
      const who=cell(name+' · '+level+'级','#f6f9ff','left');
      const green=cell((line?line+'级 · ':'')+g,'#7fe1b6');
      row.append(who,green,cell(f,'#d7e8ff'));
      if(!CSS.supports('grid-template-columns','subgrid'))row.style.gridTemplateColumns='1.25fr 1fr 1fr';
      teamEta.append(row);
    }
    cell('喂糖时间按建议使用升级糖果的等级估算。','#aebfd4','left').style.gridColumn='1 / -1';
  }
  watchScreen('screen-team',renderTeamEta);
  onWin('pcp-save-ready',()=>{if(teamHost)renderTeamEta()});
  onWin('pcp-afk',renderTeamEta);
  // Box: only score intersecting cells, never scan or simulate the entire collection.
  (() => {
    let host,io,observed=new Set(),visible=new Set(),frame=0,index,bySnap,byUid,loading;
    const cleanup=()=>{
      io?.disconnect();layout.disconnect();for(const el of observed)el.removeAttribute('data-pcp-native-score');
      observed.clear();visible.clear();host=null;bySnap=null;byUid=null;index=null;
      if(frame){cancelAnimationFrame(frame);frame=0}
    };
    const queue=()=>{if(host&&!frame)frame=requestAnimationFrame(()=>{frame=0;paint()})};
    const layout=new NativeObserver(()=>sync());
    function sync(){
      if(!host?.isConnected)return;
      const next=new Set(host.querySelectorAll('.pc-cell[data-uid]'));
      for(const el of observed)if(!next.has(el)){io?.unobserve(el);visible.delete(el);el.removeAttribute('data-pcp-native-score')}
      for(const el of next)if(!observed.has(el))io?.observe(el);
      observed=next;queue();
    }
    function paint(){
      const s=saveSnapshot;
      if(!host?.isConnected||!s?.seed||s.lockOnly||saveApplied!==saveSequence||document.hidden||pureAFK||paused||dead()){
        for(const el of observed)el.removeAttribute('data-pcp-native-score');return;
      }
      if(!PCC.passengerData165()){
        if(!loading)loading=Promise.all(['species','bloc','evo'].map(loadDataOnce)).then(([species,bloc,evo])=>{PCC.setData({species,bloc,evo});queue()}).catch(()=>{}).finally(()=>{loading=null});
        return;
      }
      if(bySnap!==s){bySnap=s;byUid=new Map(s.mons.map(m=>[String(m.u),m]))}
      const cells=[...visible].filter(el=>el.isConnected).slice(0,48),members=cells.map(el=>byUid.get(el.dataset.uid)).filter(Boolean);
      if(!members.length)return;
      index??=PCC.scoreIndex(window.PCGIANT_GLOBAL);
      const {scores}=index(members,PCC.shinyCtx(s),true);
      for(const el of cells){
        const m=byUid.get(el.dataset.uid),v=m&&scores.get(m.u);
        if(!v){el.removeAttribute('data-pcp-native-score');continue}
        const tip='潜 '+v.base.toFixed(0)+' · 培 '+v.training.toFixed(0);
        if(el.dataset.pcpNativeScore!==tip)el.dataset.pcpNativeScore=tip;
      }
    }
    function bind(){
      const next=!pureAFK&&!paused&&!document.hidden&&!dead()?document.querySelector('#screen-team.active #pc-grid'):null;
      if(next===host){queue();return}
      cleanup();host=next;
      if(!host||typeof IntersectionObserver!=='function')return;
      io=new IntersectionObserver(entries=>{
        for(const {target,isIntersecting} of entries){
          if(isIntersecting)visible.add(target);else{visible.delete(target);target.removeAttribute('data-pcp-native-score')}
        }
        queue();
      });
      layout.observe(host,{childList:true,subtree:true,attributes:true,attributeFilter:['data-uid']});sync();
    }
    watchScreen('screen-team',bind,'#pc-grid');
    onWin('pcp-save-ready',queue);onWin('pcp-afk',bind);
  })();
  window.__pcpPaintLv=(line)=>{if(!line||line.classList.contains('mini'))return;let box=line.querySelector('[data-pcp=lvbox]');const T=window.__pcpLv;
    if(!T||!T.list||!T.list.length){if(box)box.remove();return}
    if(!box){box=document.createElement('div');box.setAttribute('data-pcp','lvbox');box.className='pcp-lv'}
    const foot=line.querySelector('[data-pcp=foot]');if(foot){if(box.nextSibling!==foot)line.insertBefore(box,foot)}else if(box.parentNode!==line)line.appendChild(box);
    const sp=window.__pcpSP&&window.__pcpSP.sp||{};const GAME='https://pokecatch-online.app/assets/';
    const cell=(v,c,nm)=>v==null?'':v.done?`<i class="${c} ok">${v.L}级已到</i>`:`<i class="${c}">${v.L}级 ${v.blocked?'暂不可估':hmTxt(v.h)}</i>`;
    let folded=false;try{folded=localStorage.getItem('pcpLvFold')==='1'}catch(_){}
    box.classList.toggle('fold',folded);
    const lvHtml=`<button type="button" class="pcp-lv-toggle" aria-expanded="${!folded}" title="展开或收起练级进度">${folded?'练级 ▸':'练级 ▾'}</button>`+(folded?'':T.list.map(x=>{const n=(sp[x.id]&&sp[x.id].n)||'';
      const dose=x.dose?`${x.dose.ready?'已到':'到线后'}：${window.PCC.candyText(x.dose)} → 100级`:'参考线 · 本批未分糖';
      return `<span class="pcp-lc" title="${n} ${x.l}级 ${x.r}阶 · ${dose}"><img src="${GAME}pokemon/${x.sh?'shiny/':''}${x.id}.png" alt="${n}"><i class="g">${x.dose?'智':'参'}</i>${cell(x.green,'g')}${x.dose?.ready?`<i class="g">${dose}</i>`:''}</span>`}).join(''));
    if(box.dataset.html===lvHtml)return;box.dataset.html=lvHtml;box.innerHTML=lvHtml;
    box.querySelector('.pcp-lv-toggle').onclick=e=>{e.stopPropagation();try{localStorage.setItem('pcpLvFold',folded?'0':'1')}catch(_){}window.__pcpPaintLv(line);line.dispatchEvent(new Event('pcp-hud-layout'))};};
  // Evaluate on accepted saves, even between battles or while the route worker
  // is busy. This is display-only and never starts a simulation.
  let boss201,mini201,hadZone201=false;
  function clearBoss201(){
    boss201?.remove();mini201?.remove();boss201=mini201=null;
  }
  function bossLive201(){
    const S=parsedSave(),a=S?.adv;
    if(!a||paused||document.hidden||!snapshot20(false)||!S.trainer||navigator.onLine===false)return clearBoss201();
    const zone=encounter201(S),b=a.battle,raid=b?.megaRaid||a.zone?.mch;
    if(zone||hadZone201)legNote(S);
    hadZone201=!!zone;
    if(!zone&&!raid&&!b?.raid&&!b?.roam&&b?.zone==null&&!b?.boss&&b?.kind!=='boss')return clearBoss201();
    const line=document.querySelector('[data-pcp=minbar]');
    if(!line)return clearBoss201();
    const enemy=b?.enemies?.[0],foe=enemy?.id??zone?.foe;
    const name=foe!=null?legName(foe):'首领';
    const h=zone&&LEG[zone.key],inBattle=!!(zone?zone.live||b?.megaRaid:b);
    const chroma=zone?.chroma,elite=zone?.elite;
    const kind=raid?'超级团战':b?.raid?'团体战':b?.roam?'游走':chroma===2?'异色捕捉':chroma===1?'异色首通':elite?'精英 '+elite:zone?.zid==='493'?'世界首领':'首领';
    const info=[inBattle?'战斗中':'等下一场'];
    let label='',value=null,max=null;
    if(h?.group92&&!raid&&!b?.raid&&!b?.roam){
      const n=h.n92,w=h.w92;
      info.push('本队 '+n+' 场 · '+w+' 胜 '+(n-w)+' 负');
      if(n){label='本队胜率';value=w;max=n}
    }
    if(raid){
      const count=S.mega?.r?.[raid];
      if(Number.isInteger(count))info.push('已赢 '+count+' 场');
    }else if(h&&!b?.raid&&!b?.roam&&(chroma===2||!elite&&!chroma)){
      const c=legCnt(S,h);
      info.push(c.caught?'已捕获':'投球 '+c.v+' 次');
    }
    const hp=enemy?.hp,full=enemy?.maxHp??enemy?.maxHP??enemy?.hpMax;
    if(inBattle&&Number.isFinite(hp)&&Number.isFinite(full)&&hp>=0&&hp<=full&&full>0){
      label='剩余体力';value=hp;max=full;
    }
    const progress=max?label+' '+Math.round(value*100/max)+'%':'';
    if(progress)info.push(progress);
    const title=kind+' · '+name+' · '+info.join(' · ');
    if(!boss201){
      boss201=document.createElement('div');boss201.dataset.pcp='boss-live';
      boss201.style.cssText='order:-12;flex:0 0 100%;width:100%;box-sizing:border-box;background:#123048;border-radius:8px;padding:5px 8px;white-space:normal;color:#e5f6ff;font:650 13px/18px system-ui';
      boss201.innerHTML='<div></div><progress style="display:block;accent-color:#53e6cb;width:100%;height:10px"></progress>';
      mini201=document.createElement('span');mini201.dataset.pcp='mini-boss';
      mini201.style.cssText='font:650 11px/14px system-ui;color:#9cf7ee;max-width:128px;overflow:hidden;text-overflow:ellipsis';
    }
    if(boss201.parentNode!==line)line.prepend(boss201);
    if(!mini201.isConnected)line.querySelector('.pcp-mini-copy')?.appendChild(mini201);
    const bar=boss201.lastChild;
    if(boss201.firstChild.textContent===title&&(!max||bar.value===value&&bar.max===max))return;
    boss201.firstChild.textContent=title;
    mini201.textContent=name+' '+(h?.n92?h.w92+'胜/'+h.n92+'场':progress||info[0]);
    bar.setAttribute('aria-label',name+' '+(label||info[0]));
    if(max){bar.max=max;bar.value=value}else bar.removeAttribute('value');
  }
  for(const event of ['pcp-save-ready','pcp-lock-ready','online'])onWin(event,bossLive201);
  onWin('pcp-interrupt200',clearBoss201);
  onWin('pcp-afk',clearBoss201);
  onWin('pcp-hud-view',bossLive201);
  document.addEventListener('visibilitychange',()=>{if(!dead())bossLive201()});
  let farmOwner='',displayTarget=null;
  // Reuse only the current save's prediction. Never run automation from a HUD change.
  window.__pcpRetargetHUD=()=>{
    try{
      const target=window.__pcpStoneTarget?.()?.x||null;
      if(displayTarget!==target&&!pureAFK&&!paused){
        const S=parsedSave();
        const lite=typeof economy110!=='undefined'&&economy110;
        const valid=F&&(lite?RAWL:RAW0)===saveRaw&&saveApplied===saveSequence&&F.ci===S?.adv?.chapter&&
          farmOwner===JSON.stringify([S.trainer?.since,S.trainer?.id]);
        FSIG='';window.__pcpFarm=valid?lines(F,S,lite):[];
        displayTarget=target;
      }
    }catch(_){FSIG='';window.__pcpFarm=[]}
    window.__pcpBarRefresh?.();
  };
  let RAW0=null,RAWL=null,F=null,FSIG='',WSIG='',READYRAW=null;window.addEventListener('pcp-save-ready',()=>{/* 性能线：每分钟一次的定时重读（why=auto）如果存档原文没变，就不当成存档变化，RAW0/RAWL 保留，后面的 tick 只在跨分钟时走轻量重排，不再每分钟整套重算超级石/传说统计 */const raw=saveRaw;if(!(saveReason==='auto'&&raw===READYRAW)){RAW0=null;RAWL=null}READYRAW=raw;try{tick()}catch(_){}});
  function tick(lite){if(paused||pureAFK)return;
    if(economy110&&!panelActive&&!document.querySelector('#screen-team.active'))lite=true;if(!LIVE){loadLive();return}if(!WILD){loadWild();return}if(saveApplied!==saveSequence)return;const raw=saveRaw;
    // 0.4.1.5：省电值守/让路期间也要把「这一章能刷什么石头」算新（自动重置栏要用），只算这一项，不算练级/野生预测/悬浮条文字
    if(lite){if(raw===RAWL)return;RAWL=raw;const S1=parsedSave(raw);try{F=farmCached(S1)}catch(e){F=null}noteStones(S1,F);
      if(economy110){
        // Keep the running stone visible without restarting the full dashboard.
        const active=window.__pcpStoneTarget?.()?.x||null;
        const owner=JSON.stringify([S1?.trainer?.since,S1?.trainer?.id]);
        if(F)farmOwner=owner;
        const sameTask=active&&displayTarget===active&&farmOwner===owner&&farmValue?.ci===S1?.adv?.chapter;
        const hold=!F&&farmPending&&sameTask&&window.__pcpFarm?.length&&!S1.adv.event&&!S1.adv.zone&&!S1.adv.tower&&!S1.adv.league;
        if(!hold){
          let rows=[];
          try{if(active&&F&&F.ci===S1.adv.chapter)rows=lines(F,S1,true)}catch(_){}
          const sig='active:'+JSON.stringify(rows);
          if(FSIG!==sig){FSIG=sig;window.__pcpFarm=rows}
          displayTarget=active;
        }
        RAW0=null;
        try{notePace(S1?.stats?.battles);window.__pcpAutoTick?.(S1,F)}catch(_){}
      }
      try{window.__pcpWild=saveWild;window.__pcpBarRefresh&&window.__pcpBarRefresh()}catch(_){}return}RAWL=raw;const ws=Math.floor(Date.now()/60000);const TS0=window.__pcpTickStats;if(raw===RAW0&&window.__pcpWild&&WSIG===ws){TS0.farmSkip++;return}WSIG=ws;const same=raw===RAW0&&!!F;RAW0=raw;const S=parsedSave(raw);
    // 0.4.21 偷懒：存档原文没变、只是跨了一分钟：不重跑农田/石头计数/捕捉统计，只重排一遍带倒计时的悬浮条文字
    if(same)TS0.farmLite++;else{TS0.farmFull++;try{notePace(S&&S.stats&&S.stats.battles)}catch(_){}
    try{F=farmCached(S)}catch(e){F=null}
    noteStones(S,F);}
    try{if(saveLvObservation){let cf='';try{const it=(saveSnapshot&&saveSnapshot.items)||{};cf=Object.keys(it).filter(k=>/candy/i.test(k)).sort().map(k=>k+':'+(+it[k]||0)).join('|')}catch(_){}noteLv(saveLvObservation.b,saveLvObservation.team,cf);saveLvObservation=null}(function(){if(saveLv&&Array.isArray(saveLv.list)){for(const x of saveLv.list){const rate=lvRateFromHist(x.uid);if(!(rate>0)||!(x.rate>0))continue;const scale=x.rate/rate;x.est=false;for(const key of ['green','full','y','red']){const target=x[key];if(target?.h!=null&&!target.done)x[key]={L:target.L,h:target.h*scale}} x.rate=rate}}window.__pcpLv=saveLv;window.__pcpLvSig=window.__pcpLv&&window.__pcpLv.list?window.__pcpLv.list.map(x=>x.uid+JSON.stringify([x.green,x.dose])+(x.y&&x.y.h!=null?Math.round(x.y.h*60):'d')+'/'+(x.red?(x.red.h!=null?Math.round(x.red.h*60):'d'):'n')+(x.est?'e':'')).join(','):''})()}catch(e){window.__pcpLv=null}
    try{window.__pcpWild=saveWild;window.__pcpWildSig=(window.__pcpWild&&window.__pcpWild.next)?JSON.stringify([window.__pcpWild.next,window.__pcpWild.cur,window.__pcpWild.up]):'';}catch(e){window.__pcpWild=null}
    let L=[];try{L=lines(F,S)}catch(e){}
    // Keep only the displayed prediction during a same-chapter worker refresh.
    // Automation still receives null until the current result arrives.
    if(!F&&farmPending&&S?.adv&&!S.adv.event&&!S.adv.zone&&!S.adv.tower&&!S.adv.league&&farmValue?.ci===S.adv.chapter&&
      displayTarget===(window.__pcpStoneTarget?.()?.x||null)&&farmPending===farmCurrent?.key&&(!farmNext||window.__pcpStoneTarget?.()?.x&&window.__pcpFarm?.length)&&farmOwner===JSON.stringify([S.trainer?.since,S.trainer?.id]))return;
    if(F)farmOwner=JSON.stringify([S?.trainer?.since,S?.trainer?.id]);
    displayTarget=window.__pcpStoneTarget?.()?.x||null;
    const sig=JSON.stringify(L)+'|'+(window.__pcpWildSig||'')+'|'+(window.__pcpLvSig||'');if(sig!==FSIG){FSIG=sig;window.__pcpFarm=L;try{window.__pcpBarRefresh&&window.__pcpBarRefresh()}catch(_){}}
    try{window.__pcpAutoTick&&window.__pcpAutoTick(S,F)}catch(_){}}
  liveEta33=(x,left,S,ci)=>WILD&&LIVE?stoneEta('n:'+x.tag,left,'',x,{ci},null,S):'正在读取遇敌数据';
  window.__pcpFarmNow=()=>({F,LIVE});window.__pcpLiveIdx=(x,S)=>pcpLiveIdx(LIVE,x,S);window.__pcpFarmLabel=g=>LIVE&&LIVE.gz[g]||g;
  window.__pcpPaintWildMod=(line)=>{
    if(!line||line.classList.contains('mini'))return;let box=line.querySelector('[data-pcp=wildmod]');
    const W=window.__pcpWild;if(window.__pcpWildLockOn?.()||window.__pcpWildReminder?.()||!W||!W.next){if(box)box.remove();return}
    if(!box){box=document.createElement('div');box.setAttribute('data-pcp','wildmod');box.className='pcp-wildmod';box.setAttribute('data-pcp-jump','wild');
      box.addEventListener('click',e=>{if(!e.isTrusted)return;if(e.target&&e.target.closest&&e.target.closest('[data-pcp=foot],button,select'))return;e.stopPropagation();try{window.__pcpOpenJump='wild';window.__pcpOpen&&window.__pcpOpen();setTimeout(()=>{try{const fr=document.querySelector('iframe[data-pcp=panel]');fr&&fr.contentWindow&&fr.contentWindow.postMessage({pcp:'jump',to:'wild'},'*')}catch(_){}},800)}catch(_){}},true);
      const foot=line.querySelector('[data-pcp=foot]');if(foot)line.insertBefore(box,foot);else line.appendChild(box)}
    const sp=window.__pcpSP&&window.__pcpSP.sp||{};const ps=paceSec();const sub=hoursTxt(W.next.left,ps);
    box.classList.toggle('pcp-priority',!!W.cur&&PCP.wildPriority(W.cur.id,W.cur.myth));
    const who=W.cur?((sp[W.cur.id]&&sp[W.cur.id].n)||('#'+W.cur.id))+(W.cur.myth?'（幻兽）':''):'当前章节剩余场次不足，无法确定';
    const h=`<b>✨ 再打 ${W.next.left} 只出野生异色</b><small>按当前章节剩余路线：${who}${sub?' · '+sub:''} · 点此看换图会出谁</small>`;
    if(box.dataset.sig!==h){box.dataset.sig=h;box.innerHTML=h}};
  // 0.2.9.18 「接下来的野生」点一下折叠/展开，记在本机
  document.addEventListener('click',e=>{let h=e.target;try{const p=document.elementFromPoint(e.clientX,e.clientY);if(p)h=p}catch(_){}const t=h&&h.closest&&h.closest('[data-pcp=wgrid-toggle]');if(!t)return;e.stopPropagation();
    let v='0';try{v=localStorage.getItem('pcpWGridFold')==='1'?'0':'1';localStorage.setItem('pcpWGridFold',v)}catch(_){}
    const line=t.closest('[data-pcp=minbar]');try{window.__pcpPaintWildGrid(line||t.parentNode);line?.dispatchEvent(new Event('pcp-hud-layout'))}catch(_){}},true);
  window.__pcpPaintWildGrid=(line)=>{
    if(!line||line.classList.contains('mini'))return;let box=line.querySelector('[data-pcp=wgrid]');
    const W=window.__pcpWild;if(!W||!W.up||!W.up.length){if(box)box.remove();const old=line.querySelector('[data-pcp=wgrid-toggle]');if(old)old.remove();return}
    if(!box){box=document.createElement('div');box.setAttribute('data-pcp','wgrid');box.className='pcp-wgrid';
      const foot=line.querySelector('[data-pcp=foot]');const wm=line.querySelector('[data-pcp=wildmod]');
      if(wm&&wm.nextSibling)line.insertBefore(box,wm.nextSibling);else if(foot)line.insertBefore(box,foot);else line.appendChild(box)}
    const sp=window.__pcpSP&&window.__pcpSP.sp||{};const GAME='https://pokecatch-online.app/assets/';
    const fold=wgFolded();box.classList.toggle('fold',fold);
    const foot=line.querySelector('[data-pcp=foot]');if(foot){let toggle=foot.querySelector('[data-pcp=wgrid-toggle]');if(!toggle){toggle=document.createElement('button');toggle.type='button';toggle.dataset.pcp='wgrid-toggle';foot.appendChild(toggle)}toggle.textContent=fold?'野生 ▸':'野生 ▾';toggle.title=fold?'展开接下来的野生':'收起接下来的野生';toggle.setAttribute('aria-expanded',String(!fold));}
    const html=W.up.map(u=>{const n=(sp[u.id]&&sp[u.id].n)||('#'+u.id);const src=GAME+'pokemon/'+(u.shiny?'shiny/':'')+u.id+'.png';
      const stg=(u.stages||[]).filter(x=>x.p<0.999);const stxt=stg.length>1?'（可能是'+stg.map(x=>((sp[x.id]&&sp[x.id].n)||('#'+x.id))+' '+Math.round(x.p*100)+'%').join('、')+'）':'';
      return `<span class="pcp-wc${u.shiny?' sh':''}${u.shiny&&PCP.wildPriority(u.id,u.myth)?' pcp-priority':''}${stxt?' evo':''}" title="${u.shiny?'✨异色 · ':''}+${u.step} ${n}${u.myth?'（幻兽）':''}${stxt}"><b>+${u.step}</b><img src="${src}" alt="${n}" loading="lazy">${stxt?'<i class="pcp-evo">↗</i>':''}</span>`}).join('');
    if(box.dataset.h!==html){box.dataset.h=html;box.innerHTML=html}if(foot&&box.previousSibling!==foot)foot.after(box)};
  function wgFolded(){try{return localStorage.getItem('pcpWGridFold')==='1'}catch(_){return false}}
  // species names for HUD (local package)
  loadDataOnce('species').then(j=>{window.__pcpSP=j}).catch(()=>{});
  loadDataOnce('mega').then(j=>{window.__pcpMegaD=j;window.__pcpRouteReady?.()}).catch(()=>{});
  loadDataOnce('wx').then(j=>{window.__pcpWX=j;window.__pcpRouteReady?.()}).catch(()=>{});
  hudInterval(()=>tick(),15000);
  // 0.4.15：开局要连着几次（读 live.json、读野生表、算超级石）才有结果，只等 15 秒一轮会让悬浮条的超级石行半分钟后才出现
  for(const ms of [700,1800,3500,7000])setTimeout(()=>{try{tick()}catch(_){}},ms);
  window.__pcpFarmTick=()=>{try{tick()}catch(_){}};

})();
// The game owns filters, counts, wish management, offer lists and timers.
(()=>{
  const B=globalThis.browser||globalThis.chrome;
  let ANNO=true,TD=null,TDp=null;
  function loadTD(){
    return TDp??=Promise.all(['species','evo'].map(loadDataOnce)).then(([data,evo])=>{
      TD={sp:data.sp,tiers:data.market72.tiers,evo};
    }).catch(()=>{TDp=null});
  }
  function idOf(box){
    const img=box.querySelector('img[src*="pokemon/"]');
    const id=Number(img?.dataset.id||img?.getAttribute('src')?.match(/\/(\d+)\.png/)?.[1]);
    return Number.isSafeInteger(id)&&id>0?id:null;
  }
  function setAnno(on){
    ANNO=!!on;bind75();
  }
  // Native world exchange. Reconcile live tiles before suggesting a selection.
  const fresh72=()=>!paused&&!dead()&&saveApplied===saveSequence&&rawSave()===saveRaw&&saveSnapshot&&saveObject;
  let job72=null,report72=null,status72='',stamp72='',retry72=0,busy72=false,stopAt72=0;
  function screen72(){
    const root=document.getElementById('screen-trade');
    return !paused&&!pureAFK&&!document.hidden&&!dead()&&root?.classList.contains('active')&&root;
  }
  const shiny72=el=>!!el?.querySelector('.shiny-ico,img[src*="pokemon/shiny/"]');
  const name72=id=>TD?.sp[id]?.n||('#'+Number(id));
  const time72=t=>new Date(t).toLocaleTimeString('zh-CN',{hour12:false,hour:'2-digit',minute:'2-digit'});
  let prefKey72='',prefValue72=false;
  const enabled72=()=>{
    const owner=PCP.ugOwner(saveSnapshot);
    if(prefKey72!==owner){
      prefKey72=owner;
      try{prefValue72=localStorage.getItem('pcp-wish72-'+owner)==='on'}catch{prefValue72=false}
    }
    return prefValue72;
  };
  onWin('storage',e=>{if(e.key?.startsWith('pcp-wish72-'))prefKey72=''});
  let autoPrep72='',seenPrep72='';
  let notice75=0;
  function flash72(msg){
    status72=msg;
    const el=host72?.querySelector('[data-market-msg]');
    if(el)el.textContent=msg;
    clearTimeout(notice75);
    notice75=setTimeout(()=>{status72='';const line=host72?.querySelector('[data-market-msg]');if(line)line.textContent=''},5500);
  }
  let host72=null,pool72=null,root72=null,dirty72=true,lastM72=null,wake72=0;
  const cards72=new Map(),patch72=new Set();
  function clearMark72(el){
    el.removeAttribute('data-pcp-hard');el.removeAttribute('data-pcp-gap');
  }
  function teardown72(){
    if(timer75){clearInterval(timer75);timer75=0}
    marketMO72.disconnect();report72=null;stamp72='';retry72=0;host72?.remove();host72=null;root72=null;lastM72=null;dirty72=true;
    for(const card of cards72.keys())clearMark72(card);
    status72='';seenPrep72='';clearTimeout(notice75);
    cards72.clear();patch72.clear();pool72?.terminate();pool72=null;
    if(job72){clearTimeout(job72.timer);job72=null}
    clearTimeout(wake72);wake72=0;
  }
  function changed72(records){
    if(!records.length)return;
    for(const rec of records){
      if(dirty72)break;
      const t=rec.target;
      if(rec.type==='attributes'){
        if(t.tagName!=='IMG'&&!t.matches('[data-oid],.ot-sp[data-k]'))continue;
        const card=t.closest('[data-oid],.ot-sp[data-k]');if(card)patch72.add(card);
        continue;
      }
      if(t.classList?.contains('ot-time')||t.hasAttribute?.('data-until'))continue;
      if(rec.addedNodes.length+rec.removedNodes.length>28){dirty72=true;break}
      for(const nodes of [rec.addedNodes,rec.removedNodes])for(const n of nodes){
        if(n.nodeType!==1)continue;
        if(n.hasAttribute('data-oid')||n.matches('.ot-sp[data-k]'))patch72.add(n);
        else if(n.classList.contains('ot-board')||n.querySelector('[data-oid],.ot-sp[data-k]'))dirty72=true;
        else{const card=t.closest('[data-oid],.ot-sp[data-k]');if(card)patch72.add(card)}
      }
    }
    if((dirty72||patch72.size)&&!wake72)wake72=setTimeout(()=>{wake72=0;refresh72()},180);
  }
  const marketMO72=new NativeObserver(changed72);
  function visible72(force=false){
    const root=document.getElementById('trade-root'),m=report72;
    if(!root||!m)return [];
    if(root!==root72){
      marketMO72.disconnect();root72=root;dirty72=true;
      marketMO72.observe(root,{childList:true,subtree:true,attributes:true,attributeFilter:['src','data-oid','data-k','class']});
    }
    const mutations=marketMO72.mo.takeRecords();
    if(mutations.length)changed72(mutations);
    const full=force||dirty72||m!==lastM72||patch72.size>32;
    if(!full&&!patch72.size)return cards72.values();
    function read(img){
      const src=img.getAttribute('src');if(!src)return;
      const id=Number(img.dataset.id)||parseInt(src.slice(src.lastIndexOf('/')+1),10);
      if(!m.missingSet.has(id))return;
      const group=img.closest('button.ot-sp[data-k]');
      if(group){
        if(shiny72(group)&&(!force||group.getClientRects().length))cards72.set(group,{id,tile:group,group:true});
        return;
      }
      const tile=img.closest('.ot-tile[data-oid]:not(.own):not(.ot-gone)');
      if(!tile||force&&!tile.getClientRects().length)return;
      const get=img.closest('.ot-box'),give=tile.querySelector('.ot-box.give');
      if(!give||!shiny72(get)||get.classList.contains('any')||get.classList.contains('unknown'))return;
      const any=give.classList.contains('any'),want=any?0:idOf(give);
      if(any||want)cards72.set(tile,{id,want,key:tile.dataset.oid,tile,any});
    }
    if(full){
      for(const tile of cards72.keys())if(tile.isConnected)clearMark72(tile);
      cards72.clear();
      for(const img of root.querySelectorAll('.ot-box.get img[src*="pokemon/"]'))read(img);
    }else for(const tile of patch72){
      if(cards72.delete(tile))clearMark72(tile);
      if(root.contains(tile)){const img=tile.querySelector('.ot-box.get img[src*="pokemon/"]');if(img)read(img)}
    }
    dirty72=false;patch72.clear();lastM72=m;
    return cards72.values();
  }
  function matches72(m,live){
    const result=[];
    for(const v of live){
      if(!v.tile.getClientRects().length)continue;
      const hard=m.compare[v.id]?.hard&&m.missingSet.has(v.id);
      if(!m.missingSet.has(v.id)){clearMark72(v.tile);continue}
      const gap=m.familyGaps?.get(v.id);
      const label=(hard?'缺闪 · '+(m.compare[v.id].cost8?.grade||'难抓'):'缺闪')+(gap>1?' · 族缺'+gap:'');
      const field=hard?'pcpHard':'pcpGap';
      if(v.tile.dataset[field]!==label){
        clearMark72(v.tile);v.tile.dataset[field]=label;
      }
      if(!hard)continue;
      if(v.group)continue; // A grouped card has no visible requested Pokémon.
      const t=TD.tiers?.[TD.sp[v.id]?.b||v.id]??2;
      const give=m.safe.find(g=>v.any?(TD.tiers?.[TD.sp[g.id]?.b||g.id]??2)===t&&g.id!==v.id&&g.id!==(TD.sp[v.id]?.b||v.id):g.id===v.want);
      if(m.left[t]&&give&&m.eligibleSet.has(v.id)&&!v.tile.matches('.off,.wait,:disabled')){
        const alt=m.compare[v.id];
        result.push({...v,t,give,score:100*t+alt.rare-(alt?.eggs<50&&alt?.eggs?12:0)-give.cost});
      }
    }
    return {result:result.sort((a,b)=>b.score-a.score)};
  }
  const sleep72=ms=>new Promise(r=>window.setTimeout(r,ms));
  async function until72(test){
    for(let i=0;i<25;i++){if(!isShiny75(screen72()))return null;const v=test();if(v)return v;await sleep72(80)}
  }
  const hasModal72=()=>document.querySelector('#modal-root.open,.ot-dlg,.ot-pickdlg,.ot-dr');
  // No click or wish-list mutations in the exchange assistant.

  function dailyView140(details,m,now,add){
    const d=m.daily;if(!d)return;
    const note=x=>(x.first?'首只家族异色 · ':'')+'直接补 1 图'+
      (x.more.length?' · 进化可选 '+x.more.map(name72).join(' / '):'')+(x.hatch?' · 可研究孵蛋补 '+name72(x.family):'')+
      (x.hours?' · 野外捕获约 '+(x.hours>=10?Math.round(x.hours):x.hours.toFixed(1))+' 小时':' · 暂无可靠野外用时');
    add(details,'b','今日额度安排 · 至 '+time72(d.until)+' 重置');
    add(details,'div','同档异色图鉴 · 基础匹配权重（非成交率）');
    add(details,'div','需已登记对应普通图鉴，具体资格与市场条件以游戏当前报价为准。');
    add(details,'div',m.stats.map((x,i)=>(i+1)+'档 '+x.seen+'/'+x.size+' '+(x.size?(100*x.attempt).toFixed(2)+'%':'—')).join('　'));
    if(m.wishes.length)add(details,'div','已有心愿 · '+m.wishes.map(w=>name72(w.id)).join('、'));
    if(d.add.length){
      const row=add(details,'div','缺闪心愿建议 · ');
      for(const x of d.add){
        const label=add(row,'span',name72(x.id)+' #'+x.id+' ');
        label.dataset.wishAdvice=x.id;
      }
    }
    if(d.list.length){
      add(details,'b','按原心愿剩余的额度 · 可考虑挂单');
      for(const x of d.list)add(details,'div','挂 '+name72(x.give.id)+' Lv.'+x.give.level+' 求 '+name72(x.id)+' · '+note(x));
      add(details,'div','主动挂单成交率未知，挂出即占额。');
    }
    add(details,'small','仅按已开放地区、图鉴和安全余量规划。交换请在游戏内手动核对。');
  }
  let lastDraw72=0;
  function draw72(host,m){
    lastDraw72=Date.now();
    const now=Date.now(),{result}=matches72(m,visible72());

    const signature=[stamp72,result.slice(0,3).map(x=>x.key)].join('|');
    if(host.dataset.key===signature)return;
    host.dataset.key=signature;
    const freshHost=!host.querySelector('summary');
    const opened=new Set([...host.querySelectorAll('details[open]')].map(d=>d.dataset.k));
    host.replaceChildren();
    const add=(parent,tag,text,cls='')=>{
      const el=document.createElement(tag);el.className=cls;el.textContent=text;parent.append(el);return el;
    };
    const best=!m.side&&result[0];
    const details=add(host,'details','');
    details.dataset.k='more';details.open=opened.has('more');
    const title=best?'可核对 '+name72(best.id):'异色交换';
    const summary=add(details,'summary',title+' · 心愿 '+m.wishes.length+'/5');
    summary.style.cssText='cursor:pointer;color:#8df1da;line-height:32px;font-weight:650';
    add(details,'div','世界交换剩余 · '+m.left.map((n,i)=>(i+1)+' 档 '+n+'/'+m.caps[i]).join('　'));
    if(m.trade?.check?.length)add(details,'div','核对退回 · '+m.trade.check.map(name72).join('、'));
    if(!m.side){
      for(const v of result.slice(0,3))add(details,'div',name72(v.give.id)+' Lv.'+v.give.level+' → '+name72(v.id)+' · 核对游戏报价');
    }
    // Build the recommendation list only once the native details are requested.
    if(details.open)dailyView140(details,m,now,add);
    else details.addEventListener('toggle',function expand(){
      if(!details.open)return;
      details.removeEventListener('toggle',expand);
      dailyView140(details,m,now,add);
    });
    if(!m.daily&&m.recommend.length)add(details,'div','建议心愿 · '+m.recommend.map(w=>name72(w.id)).join('、'));
    add(details,'small','挂出即占额度。每个形态单独占心愿格。异色心愿每分钟有 0.64% 的触发机会，不保证生成可接报价。');
    if(freshHost)window.dispatchEvent(new Event('pcp-panel140'));
    const msg=add(host,'div',status72);msg.dataset.marketMsg='';msg.setAttribute('role','status');
  }
  onWin('pcp-mode8',()=>{bind75();window.__pcpBarRefresh?.()});
  const isShiny75=root=>!document.documentElement.hasAttribute('data-pcp-safe')&&!!root&&!!root.querySelector('#trade-root [data-ot-tab="1"].on');
  let board75=null,tab75=null,timer75=0;
  const view75=new NativeObserver(()=>bind75());
  function bind75(){
    const root=ANNO&&screen72()||null;
    const board=root?.querySelector('#trade-root')||null;
    const tab=board?.querySelector('[data-ot-tab="1"]')||null;
    const changed=board!==board75||tab!==tab75;
    if(changed||!view75.active||!root){
      view75.disconnect();board75=board;tab75=tab;
      if(root)view75.observe(root,{childList:true});
      if(board)view75.observe(board,{childList:true});
      if(tab)view75.observe(tab,{attributes:true,attributeFilter:['class']});
    }
    if(!root||!isShiny75(root)){
      if(host72||job72||report72||pool72||timer75){autoPrep72='';teardown72()}
      return;
    }
    if(!host72?.isConnected||!report72||changed)refresh72();
  }
  function refresh72(){
    const root=screen72(),owner=PCP.ugOwner(saveSnapshot);
    if(document.documentElement.hasAttribute("data-pcp-safe")||!isShiny75(root)||!owner||!ANNO||saveSnapshot?.lockOnly){
      autoPrep72='';teardown72();document.querySelector('[data-pcp="market72"]')?.remove();return;
    }
    if(!timer75)timer75=hudInterval(refresh72,12000);
    if(busy72)return;
    let host=host72?.parentNode===root?host72:root.querySelector('[data-pcp="market72"]');
    if(!host){
      host=document.createElement('section');host.dataset.pcp='market72';
      host.style.cssText='box-sizing:border-box;width:100%;min-width:0;max-height:36vh;overflow:auto;padding:0 9px;background:#132a40;border-radius:10px;color:#eaf6ff;font:13px/1.6 system-ui;overflow-wrap:anywhere';
      root.append(host);
    }
    host72=host;
    if(report72&&report72.owner!==owner){autoPrep72='';report72=null;stamp72='';status72='';host.textContent='正在切换训练家…'}
    if(!TD){loadTD().then(()=>{if(TD)refresh72()});return}
    const now=Date.now(),key=[owner,PCP.ugDate(now),saveObject?.tradeKey72,JSON.stringify(saveSnapshot.trade107),JSON.stringify(saveSnapshot.eventTeams),saveSnapshot.dexShiny?.join(),saveSnapshot.dexCaught?.join(),saveSnapshot.mons.length,saveSnapshot.team.join(),saveSnapshot.story?.unlocked,saveSnapshot._calcSig,saveSnapshot.under?.used&&JSON.stringify(saveSnapshot.under.used)].join('|');
    if(report72&&stamp72===key){
      if(!host.dataset.key||dirty72||patch72.size||root72!==document.getElementById('trade-root')||autoPrep72||Date.now()-lastDraw72>=60000)draw72(host,report72);
      return;
    }
    if(job72||now<retry72||!fresh72())return;
    const job=job72={};retry72=now+4500;
    function finish(res){
      if(job72!==job)return;
      job72=null;clearTimeout(job.timer);if(!res){pool72?.terminate();pool72=null}
      if(!isShiny75(screen72())||owner!==PCP.ugOwner(saveSnapshot)||!ANNO)return;
      if(saveRaw!==raw||!fresh72()){retry72=0;refresh72();return}
      if(res&&(res.minute!==Math.floor(Date.now()/60000)||res.daily?.until<=Date.now())){retry72=0;refresh72();return}
      if(saveSnapshot.trade107&&res?.trade&&JSON.stringify(PCP.tradeState107(saveSnapshot,{sp:TD.sp,market72:{tiers:TD.tiers}}))!==JSON.stringify(res.trade)){retry72=0;host.textContent="交换状态已变化，正在同步";refresh72();return}
      if(!res){host.textContent='报价未同步，稍后自动重试';retry72=Date.now()+30000;return}
      report72={...res,owner,hard:new Set(res.missing.filter(id=>res.compare[id]?.hard)),by:new Map(res.rows.map(x=>[x.key,x])),missingSet:new Set(res.missing),eligibleSet:new Set(res.eligible)};stamp72=key;host.dataset.key='';
      report72.familyGaps=new Map();
      for(const id of res.missing){if(report72.familyGaps.has(id))continue;const family=PCP.family8(TD.evo,id);const gap=family.filter(x=>report72.missingSet.has(x)).length;for(const x of family)report72.familyGaps.set(x,gap)}

      if(host.isConnected)draw72(host,report72);
    }
    job.timer=setTimeout(()=>finish(null),12000);
    const raw=saveRaw;
    (pool72?Promise.resolve(pool72):createPCPWorker('worker.js')).then(w=>{
      if(job!==job72){w.terminate();return}
      pool72=job.worker=w;w.onmessage=e=>finish(e.data.report);w.onerror=()=>finish(null);
      w.postMessage({t:'market72',raw,now,ms:saveSnapshot?.wildPace?.ms,base:B.runtime.getURL('data/')});
    }).catch(()=>finish(null));
  }
  // Keep offscreen rendering cheap even on native tabs. No card scans or workers there.
  const style=document.createElement('style');style.id='pcp-hard72';
  document.getElementById(style.id)?.remove();
  style.textContent=`
    #screen-trade #trade-root .ot-sp[data-k]{content-visibility:auto;contain-intrinsic-block-size:auto 121px}
    #screen-trade #trade-root .ot-sp[data-k] :is(.tglow,.sprbox,img,.shiny-ico){animation:none!important;filter:none!important;transition:none!important}
    #screen-trade #trade-root .ot-sp[data-k] .tglow{display:none}
    #screen-trade [data-pcp-gap]{position:relative}
    #screen-trade [data-pcp-gap]::after{content:attr(data-pcp-gap);position:absolute;left:3px;top:2px;z-index:2;padding:2px 4px;background:#132a40;color:#bde8ff;font:700 11px/1.4 system-ui;pointer-events:none}
    #screen-trade [data-pcp-hard]{outline:2px solid #ffc35c;outline-offset:-2px;position:relative}
    #screen-trade [data-pcp-hard]::after{content:attr(data-pcp-hard);position:absolute;left:3px;top:2px;z-index:2;padding:2px 4px;background:#382819;color:#ffd782;font:700 11px/1.4 system-ui;border-radius:5px;pointer-events:none}
  `;
  (document.head||document.documentElement).append(style);
  onWin('pcp-save-ready',()=>{
    if(!ANNO||!isShiny75(screen72()))return;
    if(!wake72)wake72=setTimeout(()=>{wake72=0;refresh72()},450);
  });
  watchScreen('screen-trade',bind75);
  onWin('pcp-afk',bind75);
  onWin('pageshow',bind75);
  onWin('pagehide',()=>{view75.disconnect();teardown72()});
  try{const q=B.storage.local.get('pcpTradeAnno',o=>{if(o&&o.pcpTradeAnno===false)setAnno(false,false)});if(q&&q.then)q.then(o=>{if(o&&o.pcpTradeAnno===false)setAnno(false,false)})}catch(_){}
  try{window.__pcpOnCh((c,a)=>{if(a==='local'&&c.pcpTradeAnno&&(c.pcpTradeAnno.newValue!==false)!==ANNO)setAnno(c.pcpTradeAnno.newValue!==false,false)})}catch(_){}
})();
// Loop state is stored in adv.loops. The regional all-switch is only a bulk control.
(function(){
  let chapters=[],loopFingerprint='',loopResult=null,chapterRevision=0;const B=globalThis.browser||globalThis.chrome;
  loadDataOnce('live').then(d=>{chapters=d.ch||[];chapterRevision++}).catch(()=>{});
  window.__pcpLoopWarning=()=>{const S=fastSave(['adv']);const A=S&&S.adv;if(!A)return null;
    const keys=[...new Set(keysOf(A))];
    const ar=window.__pcpAutoResetState&&window.__pcpAutoResetState();const fingerprint=JSON.stringify([keys,!!(ar&&ar.on),chapterRevision]);if(fingerprint===loopFingerprint)return loopResult;loopFingerprint=fingerprint;
    const labels=keys.map(k=>{if(/^\d+$/.test(k)){const c=chapters[+k];return c&&c[0]||('\u7ae0\u8282\u5faa\u73af #'+(Number(k)+1))}
      if(/^L/.test(k)){const c=chapters.find(x=>x&&String(x[1])===(k.slice(2)||'kanto'));return c?String(c[0]).replace(/\u7b2c.*$/,'\u8054\u76df\u5faa\u73af'):'\u8054\u76df\u5faa\u73af'}return '\u5176\u4ed6\u7ae0\u8282\u5faa\u73af'});
    if(ar&&ar.on)labels.push('\u89c4\u5212\u5668\u81ea\u52a8\u91cd\u7f6e');
    const loops=labels.map((name,i)=>({name,key:keys[i]??'reset'}));
    return loopResult=labels.length>1?{icon:'⚠️',warn:true,loops,txt:'开了 '+labels.length+' 个循环 · '+labels.join('、')}:null;
  };
  let changing=false,notice;
  function feedback(text){
    if(dead()||!document.documentElement?.appendChild)return;
    notice?.remove();
    const el=notice=document.createElement('div');
    el.setAttribute('role','status');el.dataset.pcp='loop-status';
    el.style.cssText='position:fixed;z-index:2147483647;top:12%;left:50%;transform:translateX(-50%);max-width:90vw;width:max-content;padding:9px 14px;border-radius:12px;background:#17253b;color:#fff;font:600 14px/1.5 sans-serif;box-shadow:0 3px 14px #0007;pointer-events:none';
    el.textContent=text;document.documentElement.appendChild(el);
    setTimeout(()=>el.remove(),2600);
  }
  const keysOf=a=>Array.isArray(a?.loops)?a.loops.map(String):a?.repeat?[String(a.chapter)]:[];
  window.__pcpCancelLoop=async key=>{
    if(dead()||document.hidden)return;
    if(key==='reset'){
      window.__pcpStopReset?.();window.__pcpBarRefresh?.();
      return feedback(window.__pcpAutoResetState?.()?.on?'自动重置仍在运行，请再试一次':'已关闭规划器自动重置');
    }
    if(changing)return feedback('正在处理上一次取消');
    const reg=key==='L'?'kanto':key.startsWith('L:')?key.slice(2):chapters[+key]?.[1];
    const name=window.__pcpLoopWarning()?.loops?.find(x=>x.key===key)?.name||'该章节';
    const blocked=()=>{
      if(paused||dead()||document.hidden)return '请先恢复插件并回到游戏';
      if(!mapActions||mapActions.busy()||window.__pcpWildLockBlockManual?.())return '正在狙击或切图，请稍后再点';
      if(document.querySelector('#modal-root.open,#evt-pick.open'))return '请先关掉游戏弹窗';
      if(!keysOf(fastSave(['adv'])?.adv).includes(key))return '循环状态已变化，请查看最新列表';
      return '';
    };
    if(!reg)return feedback('正在读取章节，请稍后再点');
    const reason=blocked();
    if(reason)return feedback(reason);
    let lease20;
    if(!(lease20=autoTake('loops',8000)))return feedback('其他操作或游戏标签页正在占用控制权');
    changing=true;
    const map=()=>document.querySelector('#screen-map.active');
    const before=document.querySelector('#tabs [data-screen].active,#tabs [data-screen].on')||document.querySelector('#tabs [data-screen="adventure"]');
    const opened=!map(),oldRegion=map()?.querySelector('.rg.open.active[data-rg]')?.dataset.rg;
    const current=()=>map()?.querySelector('.rg.open.active[data-rg]')?.dataset.rg;
    const region=r=>[...map()?.querySelectorAll('.rg.open[data-rg]')||[]].find(x=>x.dataset.rg===r);
    const find=()=>[...map()?.querySelectorAll('.pg-loop[data-loop]')||[]].find(x=>x.dataset.loop===key);
    const state=el=>{
      if(!el||el.disabled||el.getAttribute('aria-disabled')==='true')return null;
      const on=el.classList.contains('on'),v=el.getAttribute('aria-checked')??el.getAttribute('aria-pressed');
      if(v===null)return on?true:null;
      return v===String(on)?on:null;
    };
    let switched=false;
    try{
      if(opened){
        const tabs=[...document.querySelectorAll('[data-screen="map"],#chapter-btn')].filter(t=>!t.disabled&&!t.classList.contains('locked'));
        const tab=tabs.find(t=>t.getClientRects().length)||tabs.find(t=>t.id==='chapter-btn')||tabs[0];
        if(!tab)return feedback('没有找到进度或章节入口');
        tab.click();
      }
      // The active screen can arrive before its region buttons.
      const ready=await mapActions.wait(()=>find()||region(reg),2000);
      if(!ready||!map())return feedback('进度页还没加载好，请稍后再点');
      if(blocked())return feedback(blocked());
      if(!find()&&current()!==reg){switched=true;region(reg)?.click()}
      const toggle=await mapActions.wait(find,1600);
      if(blocked())return feedback(blocked());
      if(!toggle||toggle!==find())return feedback('找不到这个章节的循环开关');
      if(mapActions.confirmLease20&&!mapActions.confirmLease20(lease20))return feedback('操作已过期，未修改循环');
      const active=state(toggle);
      if(active!==false){
        if(active!==true)return feedback('开关状态不明确，未操作');
        toggle.click();
      }
      // The game replaces the switch after a click. Never retry a toggle blindly.
      offerSave('loop-off',false);
      const confirmed=await mapActions.wait(()=>{
        const adv=fastSave(['adv'])?.adv;
        if(mapActions.confirmLease20&&!mapActions.confirmLease20(lease20))return false;
        if(!adv||keysOf(adv).includes(key)){offerSave('loop-off',false);return false}
        return state(find())!==true;
      },1500);
      offerSave('loop-off',false);
      feedback(confirmed?'已关闭循环 · '+name:'未确认关闭，请在进度页核对');
    }catch(_){feedback('取消时进度页发生变化，请核对循环状态')}
    finally{
      try{
        if((!mapActions.confirmLease20||mapActions.confirmLease20(lease20))&&switched&&map()&&current()===reg&&oldRegion&&oldRegion!==reg)region(oldRegion)?.click();
        if((!mapActions.confirmLease20||mapActions.confirmLease20(lease20))&&opened&&map()&&before?.isConnected)before.click();
      }finally{changing=false;autoFree('loops',lease20);window.__pcpBarRefresh?.()}
    }
  };
})();

// ---- 0.4.1：记住今天糖果工厂的属性、宝可方块首领是哪只（只读游戏页面上画出来的图），提前在后台算好推荐队伍；悬浮条各一行提醒 ----
(function(){
  const B=globalThis.browser||globalThis.chrome;
  const stGet=k=>new Promise(r=>{try{const p=globalThis.browser?B.storage.local.get(k):B.storage.local.get(k,o=>r(o||{}));if(p&&p.then)p.then(o=>r(o||{}),()=>r({}))}catch(e){r({})}});
  const stSet=o=>{try{B.storage.local.set(o)}catch(e){}};
  const TZH={normal:'一般',fire:'火',water:'水',grass:'草',electric:'电',ice:'冰',fighting:'格斗',poison:'毒',ground:'地面',flying:'飞行',psychic:'超能力',bug:'虫',rock:'岩石',ghost:'幽灵',dragon:'龙',dark:'恶',steel:'钢',fairy:'妖精'};
  const dayL=()=>PCP.ugDate?PCP.ugDate():new Date().toLocaleDateString('en-CA');const todayKeys=()=>[dayL()];
  let DAY={},SNAP=null,PLAN=null,SPN={};
  loadDataOnce('species').then(j=>{SPN=j.sp||{};showTower()}).catch(()=>{});
  stGet(['pcpEvtDay','pcpSnap','pcpEvtPlan']).then(o=>{DAY=o.pcpEvtDay||{};SNAP=o.pcpSnap||null;PLAN=o.pcpEvtPlan||null;showTower()});
  try{window.__pcpOnCh((c,a)=>{if(a!=='local')return;if(c.pcpSnap)SNAP=c.pcpSnap.newValue;if(c.pcpEvtPlan)PLAN=c.pcpEvtPlan.newValue;if(c.pcpEvtDay)DAY=c.pcpEvtDay.newValue||{};if(c.pcpEvtPlan&&towerBox)showTower()})}catch(e){}
  const fresh=x=>!!x&&todayKeys().includes(x.day);
  // P-18: prefetch 稳定指纹（剔除 SNAP.readAt，今日已打完则不预取）
  // Keep only the most recent request for each event. XP and unrelated
  // snapshot changes must not leave an unbounded list of historical keys.
  const ASK=new Map();
  function prefetch(kind,arg){
    if(globalThis.__pcpEconomy110?.()||pureAFK||paused||!SNAP?.mons?.length||!arg)return false;
    if(!PCP.eventDaily(SNAP,kind).left)return false;
    if(kind==='candy')return false; // Native training and the actual team picker request work only on demand.
    const sig=PCP.eventSignature(SNAP,kind);
    const k=arg+'|'+dayL()+'|'+sig+(kind==='bloc'?'|'+PCP.blocTaste81(SNAP,arg,DAY.bloc):'');
    if(ASK.get(kind)===k)return false;
    ASK.set(kind,k);
    const req=kind==='candy'?{pcp:'evtPlan',kind,type:arg}:{pcp:'evtPlan',kind,bid:+arg};
    try{
      const p=globalThis.browser?B.runtime.sendMessage(req):B.runtime.sendMessage(req,()=>void B.runtime.lastError);
      if(p?.catch)p.catch(()=>{});
    }catch(_){}
    return true;
  }
  function save(kind,v){const old=DAY[kind];if(old&&JSON.stringify(old)===JSON.stringify(v))return;DAY={...DAY,[kind]:v};stSet({pcpEvtDay:DAY})}
  window.__pcpSeeCandy=ty=>{if(!TZH[ty])return;save('candy',{day:dayL(),type:ty});prefetch('candy',ty)};
  window.__pcpBlocDay=()=>fresh(DAY.bloc)?DAY.bloc:null;
  // 页面上：宝可方块首领页 .bb-boss 里的首领图（图片地址里有编号）；糖果工厂页/横幅上的「今日属性」属性牌 data-type
  function scan(){if(document.hidden)return;try{
    const f=program8();
    refreshDay103?.(f);
    if(f?.candy&&TZH[f.candy])save('candy',{day:f.day,type:f.candy});
    if(f?.bloc?.boss)save('bloc',{day:f.day,boss:f.bloc.boss,taste:f.bloc.taste});
    const im=document.querySelector('.bb-boss img[src]');if(im){const m=/\/(\d+)\.(?:gif|png)/.exec(im.getAttribute('src')||'');const id=m&&+m[1];if(id){/* 0.4.23：今天的口味看 .bb-chip（游戏 itemSrc 是 assets/items/taste-口味.png；全口味日写「所有颜色」） */const ch=document.querySelector('.bb-chip');let tk=null;if(ch){const TM={spicy:'atk',sour:'def',dry:'spa',bitter:'spd',sweet:'spe'};const im2=ch.querySelector('img');const mm=/taste-(spicy|sour|dry|bitter|sweet)/.exec(im2&&im2.getAttribute('src')||'');if(/所有颜色|Toutes les couleurs/.test(ch.textContent||''))tk='all';else if(mm)tk=TM[mm[1]]}const old=DAY.bloc;save('bloc',{day:dayL(),boss:id,taste:tk||(old&&old.day===dayL()&&old.boss===id&&old.taste)||null});prefetch('bloc',id)}}
    const t=document.querySelector('.cr-type .type[data-type],.cr-hero .type[data-type],[data-raid-page=candy] .type[data-type],.rh-hb.candy .type[data-type]');if(t&&TZH[t.dataset.type])window.__pcpSeeCandy(t.dataset.type)}catch(e){}}
  let scanTimer=0;
  function scanRaid(){
    clearTimeout(scanTimer);
    if(paused||pureAFK||document.hidden||!document.getElementById('screen-raid')?.classList.contains('active'))return;
    scanTimer=setTimeout(()=>{if(document.getElementById('screen-raid')?.classList.contains('active')){scan();queueRaid8()}},600);
  }
  let towerBox,towerJob216=null,towerError=false,towerSeq216=0;
  function stopTower216(){
    const job=towerJob216;if(!job)return;
    towerJob216=null;towerError=false;
    try{B.runtime.sendMessage({pcp:'stop-tower216',ticket216:job.ticket216})?.catch?.(()=>{})}catch(_){}
  }
  function towerValid216(r,week,signature){
    return r?.model===4&&r.week===week&&r.signature===signature&&r.samples===11&&
      r.floors?.length===11&&r.range?.length===2&&Array.isArray(r.roster)&&Array.isArray(r.team)&&Array.isArray(r.entered);
  }
  function towerList216(snap,result,byUid){
    // Keep the actual scroll container alive during repeated saves and card replacement.
    let list=towerBox.querySelector('[data-tower-list216]');
    if(list?.model===result&&list.names===SPN)return;
    if(!list){
      list=document.createElement('ol');list.dataset.towerList216='';
      list.setAttribute('aria-label','本周入塔名单和代表趟首次上场层');
      list.style.cssText='margin:5px 0;padding:0 4px 0 28px;max-height:min(28dvh,180px);overflow:auto;overflow-anchor:none;overscroll-behavior:contain;white-space:normal;overflow-wrap:anywhere;text-align:left';
      towerBox.insertBefore(list,towerBox.querySelector('details'));
    }
    const top=list.scrollTop,opening=new Set(result.team.map(String));
    const entries=new Map(result.entered.map(([uid,floor])=>[String(uid),floor]));
    const rows=result.roster.map(uid=>{
      const id=String(uid),mon=byUid.get(id),row=document.createElement('li');
      const name=mon?(mon.s?'✨':'')+(SPN[mon.i]?.n||'#'+mon.i)+' '+mon.l+'级 '+mon.r+'阶':'未同步';
      if(opening.has(id)){row.dataset.opening216='';row.style.color='#9dfada'}
      row.textContent=name+' · '+(opening.has(id)?'开局可选 · ':'')+(entries.has(id)?'第 '+entries.get(id)+' 层上场':'本趟未上场');
      return row;
    });
    list.replaceChildren(...rows);list.scrollTop=top;list.model=result;list.names=SPN;
    window.dispatchEvent(new Event('pcp-panel140'));
  }
  // On-demand paired tower replay. No planner frame or save writes.
  let pairTower216=null;
  function clearPairTower216(){
    const j=pairTower216;
    pairTower216=null;
    if(!j)return;
    clearTimeout(j.timer);j.worker?.terminate();
  }
  function towerSource216(snap){
    const owner=PCP.ugOwner(snap),floor=snap.tower?.runFloor||0;
    if(!owner||snapshot20()!==snap||!saveRaw||rawSave()!==saveRaw||conflict103())return null;
    const week=PCT.weekKey(snap.lastTick||Date.now());
    let live=null;
    try{
      const state=PCP.unpack(JSON.parse(saveRaw));
      if(state.trainer?.id!==snap.seed.id||state.trainer?.since!==snap.seed.since)return null;
      if(floor||state.tower?.run){
        live=PCT.checkpoint184(state);
        if(!live||live.run.week!==week||live.run.floor!==floor)return null;
      }
    }catch(_){return null}
    const key=JSON.stringify([owner,week,PCT.signature(snap),live]);
    return {key,live,week};
  }
  function towerPairResult216(r,j){
    const live=!!j.floor;
    if(!r||r.n!==11||r.start!==(j.floor||1)||r.mode!==j.mode||r.auto!==j.auto||
       !Number.isSafeInteger(r.target)||r.target<1||!Array.isArray(r.pairedFloors)||r.pairedFloors.length!==2||
       r.mixedN!==(live?0:11)||!live&&r.mixedAt!==50)return '';
    for(const [i,x] of [r.current,r.other,r.mixed].slice(0,live?2:3).entries()){
      if(!x||![x.min,x.median,x.max,x.hits].every(Number.isSafeInteger)||x.min<r.start-1||
         x.min>x.median||x.median>x.max||x.hits<0||x.hits>11)return '';
      if(i<2){
        const a=r.pairedFloors[i];
        if(!Array.isArray(a)||a.length!==11||!a.every(Number.isSafeInteger))return '';
        const sorted=a.slice().sort((a,b)=>a-b);
        if(x.min!==sorted[0]||x.median!==sorted[5]||x.max!==sorted[10]||x.hits!==a.filter(n=>n>=r.target).length)return '';
      }
    }
    const row=(label,x)=>label+' · 中位 '+x.median+' 层 · '+x.min+'–'+x.max+' · 过 '+r.target+' 层 '+x.hits+'/11';
    const origin=live?'从第 '+r.start+' 层'+(j.mode==='active'?'战况续算':'暂停记录重试')+' · 存活 '+r.alive+'/'+r.roster:'从第 1 层重打';
    return [origin+' · 同种子模拟，未改设置',row('换人开',r.auto?r.current:r.other),
      row('换人关',r.auto?r.other:r.current),...(!live?[row('50 层起开',r.mixed)]:[])].join('\n');
  }
  function showPairTower216(snap){
    let box=towerBox.querySelector('[data-tower-pair216]');
    if(!box){
      box=document.createElement('section');box.dataset.towerPair216='';
      box.style.cssText='white-space:pre-line;overflow-wrap:anywhere;max-width:100%;margin-top:5px';
      box.innerHTML='<button class="btn ghost" type="button" style="white-space:normal;max-width:100%;min-height:38px"></button><div role="status"></div>';
      towerBox.append(box);
      box.firstChild.addEventListener('click',e=>{
        e.stopPropagation();
        if(!e.isTrusted||!box.isConnected||box.parentElement!==towerBox)return;
        if(pairTower216?.pending){clearPairTower216();showTower();return}
        if(towerJob216||document.hidden||dead()||paused||saving110()||!box.closest('#screen-raid.active #tower-root'))return;
        clearPairTower216();
        const s=snapshot20(),source=s&&towerSource216(s);
        if(!source){
          // Keep the reason visible across the click's scheduled repaint.
          pairTower216={snap:saveSnapshot,text:'战况未同步或无效，请核对后重试'};
          showTower();return;
        }
        const {key,week,live}=source,deadline=Date.now()+28000;
        const j=pairTower216={pending:true,key,snap:s,mode:live?.mode||'fresh',floor:s.tower?.runFloor||0,auto:s.autoSwitch!==false};
        const finish=(r,why)=>{
          if(j!==pairTower216||!j.pending)return;
          clearTimeout(j.timer);j.worker?.terminate();j.worker=null;j.pending=false;
          const latest=snapshot20();
          if(!latest||towerSource216(latest)?.key!==key){clearPairTower216();showTower();return}
          const text=Date.now()<=deadline&&towerPairResult216(r,j);
          j.text=text||why||'未取得 11 组完整配对，请重试';
          showTower();
        };
        j.timer=setTimeout(()=>finish(null,'对比超时，未采用部分结果'),29000);
        showTower();
        createPCPWorker('evtworker.js').then(w=>{
          if(pairTower216!==j||!j.pending){w.terminate();return}
          j.worker=w;
          w.onmessage=({data})=>{
            if(j!==pairTower216||!j.pending)return;
            if(data.t==='progress'){
              if(Number.isSafeInteger(data.completed)&&data.completed<=11){
                if(!towerBox?.isConnected||paused||saving110()||document.hidden||conflict103()){
                  clearPairTower216();showTower();return;
                }
                j.completed=data.completed;showPairTower216(j.snap);
              }
              return;
            }
            finish(data.t==='done'?data.res:null);
          };
          w.onerror=w.onmessageerror=()=>finish(null,'模拟失败，请重试');
          const {mons,seed,autoSwitch,tower,towerInput,dexShiny,lastTick}=s;
          w.postMessage({t:'run',kind:'tower',arg:week,compare184:true,deadline,live,
            snap:{mons,seed,autoSwitch,tower,towerInput,dexShiny,lastTick}});
        }).catch(()=>finish(null,'无法载入模拟器，请重试'));
      });
    }
    const previous=pairTower216;
    if(previous&&(previous.key&&conflict103()||previous.snap!==snap)){
      if(!previous.key||towerSource216(snap)?.key!==previous.key)clearPairTower216();
      else previous.snap=snap;
    }
    const j=pairTower216;
    const label=j?.pending?'停止换人对比':snap.tower?.runFloor?'按本轮战况续算换人':'对比换人开、关、50 层起开';
    const status=j?.pending?'配对模拟 '+(j.completed||0)+'/11':j?.text||'';
    if(box.firstChild.textContent!==label)box.firstChild.textContent=label;
    if(box.lastChild.textContent!==status)box.lastChild.textContent=status;
    box.firstChild.disabled=!j?.pending&&!!towerJob216;
    const primary=towerBox.querySelector('[data-tower216]');
    if(primary&&j?.pending)primary.disabled=true;
  }
  function showTower(){
    const raid=document.getElementById('screen-raid');
    const host=!dead()&&!paused&&!saving110()&&!document.hidden&&raid?.classList.contains('active')?raid.querySelector('#tower-root'):null;
    if(host!==observedTower){
      towerObserver.disconnect();observedTower=host;
      if(host)towerObserver.observe(host,{childList:true,subtree:true});
    }
    const card=host?.querySelector('.tw-body .tw-card');
    const snap=saveSnapshot;
    if(!card||!snap?.mons||!window.PCT){clearPairTower216();stopTower216();rewardNative174('tower',null);towerBox?.remove();towerBox=null;return}
    const week=PCT.weekKey(snap.lastTick||Date.now());
    const cached=PLAN?.[PLAN?.['last|tower|'+week]?.key]?.res;
    const signature=cached||towerJob216?PCT.signature(snap):null;
    if(towerJob216&&(towerJob216.week!==week||towerJob216.signature216!==signature||
      towerJob216.owner216!==PCP.ugOwner(snap)))stopTower216();
    const result=towerValid216(cached,week,signature)?cached:null;
    // The rewards panel belongs directly before the advice. Both are
    // observed by towerObserver, so moving either on every paint loops.
    const beforeTower=towerBox?.previousElementSibling;
    const towerAnchor=beforeTower?.dataset.pcp==='rewards174'?beforeTower.previousElementSibling:beforeTower;
    if(!towerBox?.isConnected||towerAnchor!==card){
      const oldList=towerBox?.querySelector('[data-tower-list216]'),top=oldList?.scrollTop;
      towerBox??=nativeHint('tower-advice');card.after(towerBox);
      if(oldList)oldList.scrollTop=top;
    }
    rewardNative174('tower',towerBox);
    if(result){
      const byUid=new Map(snap.mons.map(mon=>[String(mon.u),mon]));
      const team=result.team.map(uid=>byUid.get(String(uid))).filter(Boolean).map(mon=>(mon.s?'✨':'')+(SPN[mon.i]?.n||'#'+mon.i));
      const pace=+snap.training?.speed>=4?2.5:1;
      const durMin=result.gameMs>0?Math.max(1,Math.round(result.gameMs/(pace*60000))):0;
      const durStr=durMin>0?` · 估约 ${durMin>=60?Math.floor(durMin/60)+'小时'+(durMin%60?durMin%60+'分':''):durMin+'分钟'}`:'';
      const text=`从第 1 层重打 · 中位 ${result.floor} 层（P10–P90：${result.range.join('–')}）${durStr}｜全名单 ${result.roster.length} 只，首层达标 ${result.eligible} 只，代表趟上场 ${result.entered.length} 只。开局可选 ${team.join('、')}`;
      let d=towerBox.querySelector('details');
      if(!d){d=document.createElement('details');d.append(document.createElement('summary'),document.createElement('div'));towerBox.replaceChildren(d)}
      const n=result.floors?.length||0,hits=result.floors?.filter(f=>f>=200).length||0;
      const actual=snap.tower?.bestWeek===week?snap.tower.bestFloor:0;
      const short='重打预计 '+result.floor+' 层 · '+result.range.join('–')+' · 200层 '+hits+'/'+n+' 趟'+
        (actual?' · 本周最高 '+actual+' 层':'')+(actual>result.range[1]?' · 实战高于估算，待校准':'');
      let heading=towerBox.querySelector('[data-tower-heading216]');
      if(!heading){heading=document.createElement('div');heading.dataset.towerHeading216='';towerBox.prepend(heading)}
      const caption=(snap.tower?.runFloor?'当前 '+snap.tower.runFloor+' 层 · ':'')+'入塔 '+result.roster.length+' 只 · 首层达标 '+result.eligible+' 只 · 开局可选 '+result.team.length+' 只';
      if(heading.textContent!==caption)heading.textContent=caption;
      towerList216(snap,result,byUid);
      if(d.firstChild.textContent!==short)d.firstChild.textContent=short;
      if(d.lastChild.textContent!==text)d.lastChild.textContent=text;
      showPairTower216(snap);return;
    }
    let button=towerBox.querySelector('button[data-tower216]');
    if(!button){
      button=document.createElement('button');button.type='button';button.className='btn ghost';
      button.style.cssText='max-width:100%;min-height:38px;white-space:normal;overflow-wrap:anywhere';
      button.addEventListener('click',event=>{
        event.stopPropagation();
        if(!event.isTrusted||dead()||!button.isConnected||button.parentElement!==towerBox)return;
        if(towerJob216){stopTower216();showTower();return}
        const live=snapshot20(),owner216=PCP.ugOwner(live);
        if(!owner216||paused||document.hidden||saving110()||!saveRaw||saveRaw!==rawSave()||
          !button.closest('#screen-raid.active #tower-root'))return;
        const week=PCT.weekKey(live.lastTick||Date.now());
        const ticket216=Date.now()+'-'+(++towerSeq216);
        const request=towerJob216={pcp:'evtPlan',kind:'tower',week,owner216,ticket216,signature216:PCT.signature(live)};
        towerError=false;showTower();
        function finish(reply){
          if(towerJob216!==request||dead())return;
          towerJob216=null;
          const current=snapshot20();
          const valid=current&&owner216===PCP.ugOwner(current)&&PCT.weekKey(current.lastTick||Date.now())===week&&
            request.signature216===PCT.signature(current)&&reply?.ok&&reply.key&&towerValid216(reply.res,week,request.signature216);
          towerError=!valid;
          if(valid)PLAN={...PLAN,[reply.key]:{res:reply.res},['last|tower|'+week]:{key:reply.key}};
          showTower();
        }
        try{if(globalThis.browser)B.runtime.sendMessage(request).then(finish,()=>finish());else B.runtime.sendMessage(request,finish)}catch(_){finish()}
      });
      towerBox.replaceChildren(button);
      requestAnimationFrame(()=>{if(button.isConnected)window.dispatchEvent(new Event('pcp-panel140'))});
    }
    button.dataset.tower216=towerJob216?'stop':'start';
    button.disabled=!towerJob216&&(!snapshot20()||!PCP.ugOwner(snap));
    const towerLabel=towerJob216?'正在模拟对战塔 · 停止计算':towerError?'结果过期或未完成，重试':'模拟本周对战塔 · 查看全队轮换';
    if(button.textContent!==towerLabel)button.textContent=towerLabel;
    showPairTower216(snap);
  }
  let raidBox8,raidData8,raidPromise8,raidTimer8=0,raidKey8='',raidSnap8,raidSnapBase8,raidSnapKey8;
  const invest140=window.PCInvestView?.controller(()=>createPCPWorker('evtworker.js'),B.runtime.getURL('data/'),id=>SPN[id]?.n||'#'+id);
  function trainingNative140(root){
    const s=saveSnapshot;
    if(!invest140||!root||!s?.mons||s.lockOnly||paused||saving110()||dead()||document.hidden)return invest140?.stop();
    const anchor=root.querySelector('.cr-hero,.cr-type,[data-cr-team],.bb-boss,[data-bb-team],.tw-body .tw-card');
    if(!anchor)return invest140.stop();
    const kind=anchor.closest('#tower-root,.tw-body')?'tower':anchor.closest('#bloc-root,.bb-boss,[data-bb-team]')?'bloc':'candy';
    const host=anchor.closest('.cr-body,.bb-body,.tw-body')||anchor.closest('#candy-root,#bloc-root,#tower-root,.cr,.bb')||anchor.parentElement;
    const p=program8();
    const pk=JSON.stringify(p);if(s!==raidSnapBase8||pk!==raidSnapKey8){raidSnapBase8=s;raidSnapKey8=pk;raidSnap8=p?{...s,program8:p}:s}
    invest140.mount(host,kind,raidSnap8,DAY,PLAN,null,anchor);
  }
  function renderRaid8(){
    const root=document.querySelector('#screen-raid.active #raid-root');
    trainingNative140(root);
    if(!root||dead()||paused||saving110()||document.hidden){raidBox8?.remove();return}
    const anchor=root.querySelector('[data-raid-draw],[data-raid-reroll]')||root.querySelector('[data-raid-page="chroma"]');
    if(!anchor){raidBox8?.remove();return}
    const snap=saveSnapshot,program=program8();
    if(!snap?.seed||snap.lockOnly||!program){raidBox8?.remove();return}
    if(!raidData8){
      raidPromise8??=Promise.all(['species','evo'].map(loadDataOnce)).then(([species,evo])=>{
        raidData8={species,evo};renderRaid8();
      }).catch(()=>{raidPromise8=null});
      return;
    }
    const key=JSON.stringify([program.day,program.bosses,program.seed,PCP.ugOwner(snap),snap.raidDaily,snap.dexShiny,snap.story?.badges,snap.story?.unlocked,anchor.hasAttribute('data-raid-draw'),anchor.hasAttribute('data-raid-reroll')]);
    if(key===raidKey8&&raidBox8?.isConnected)return;
    const result=PCP.raids8({...snap,program8:program},raidData8);
    if(!result)return;
    raidKey8=key;
    const {rows,current,next,used,finished}=result;
    const canDraw=anchor.hasAttribute('data-raid-draw'),canReroll=anchor.hasAttribute('data-raid-reroll');
    const nm=id=>raidData8.species.sp[id]?.n||'待同步';
    const box=raidBox8||=document.createElement('section');
    box.dataset.pcp='raid8';
    box.style.cssText='grid-column:1/-1;flex:1 0 100%;box-sizing:border-box;width:100%;min-width:0;padding:10px;margin:6px 0;border-radius:14px;background:linear-gradient(115deg,#0c3040,#16213e);color:#e8f8ff;font:500 13px/1.45 system-ui';
    const host=anchor.closest('.rh-hbw')||anchor;
    if(!box.isConnected||box.nextElementSibling!==host)host.before(box);
    const open=box.querySelector('details')?.open;
    const add=(parent,tag,text,style)=>{
      const n=document.createElement(tag);if(text)n.textContent=text;
      if(style)n.style.cssText=style;parent.append(n);return n;
    };
    const body=document.createDocumentFragment();
    add(body,'b','✨ '+result.text,'font-size:14px');
    add(body,'div',!finished&&!used&&!canDraw&&!canReroll?'当前不可重抽':result.action,'color:#75f4d4;margin:3px 0 7px');
    const cards=add(body,'div','','display:grid;grid-template-columns:repeat(auto-fit,minmax(min(90px,100%),1fr));gap:4px');
    for(const x of rows){
      const hit=x.k===current,other=x.k===next;
      const card=add(cards,'div','','border-radius:9px;text-align:center;padding:4px 1px;background:#ffffff0b;border:1px solid '+(hit?'#66f0d1':other?'#ffce79':'#ffffff1a'));
      add(card,'small',x.region+(hit?' · 本次':other?' · 重抽':x.eligible?'':' · 未入池'),'color:'+(hit?'#74f8db':other?'#ffce79':'#bfd3ea'));
      if(x.id){
        const img=add(card,'img','','display:block;margin:auto;width:36px;height:36px;object-fit:contain;image-rendering:pixelated');
        img.src='https://pokecatch-online.app/assets/pokemon/shiny/'+x.id+'.png';img.alt='';
      }
      add(card,'div',nm(x.id)+(x.id?(x.has?' ✓':' 缺'):''),'font-weight:700;font-size:12px;color:'+(x.has?'#97ebd2':'#ffdb90'));
      add(card,'small',!x.id?'—':x.missing.length?'家族 '+(x.family.length-x.missing.length)+'/'+x.family.length:'家族已齐','color:#c6d5e9');
    }
    const details=add(body,'details','','margin-top:6px');details.open=!!open;
    add(details,'summary','家族缺口 · '+program.day+' 游戏日','cursor:pointer');
    for(const x of rows)if(x.missing.length)add(details,'div',x.region+' · 缺 '+x.missing.map(nm).join('、'));
    add(details,'small','按异色图鉴和持有记录统计常规进化分支。优先补空白家族，其次补本体。同档保留。只提供建议，是否重抽以游戏按钮为准。');
    const extra=[TZH[program.candy]&&'工厂 '+TZH[program.candy],program.bloc?.boss&&'方块 '+nm(program.bloc.boss),program.mega&&'本周 '+nm(program.mega)].filter(Boolean);
    if(extra.length)add(details,'div',extra.join(' · '));
    box.replaceChildren(body);
  }
  function queueRaid8(){
    if(paused||saving110()||document.hidden||!document.querySelector('#screen-raid.active'))return invest140?.stop();
    if(raidTimer8)return;
    raidTimer8=setTimeout(()=>{raidTimer8=0;renderRaid8()},140);
  }
  onWin('pcp-save-ready',()=>{if(!paused&&!pureAFK&&!dead())window.PCInvestView?.track150(saveSnapshot);queueRaid8()});
  onWin('pcp-pause',()=>{showTower();queueRaid8()});
  onWin('pcp-economy110',()=>{ASK.clear();showTower();queueRaid8();if(economy110)raidBox8?.remove()});
  document.addEventListener('visibilitychange',()=>{showTower();queueRaid8()});
  hudInterval(()=>{if(document.querySelector('#screen-raid.active'))renderRaid8()},15000);
  const raidObserver=new NativeObserver(records=>{
    if(records.every(r=>r.target.closest?.('[data-pcp]')||[...r.addedNodes,...r.removedNodes].every(n=>n===raidBox8||n===towerBox)))return;
    showTower();scanRaid();queueRaid8();
  });
  const towerObserver=new NativeObserver(records=>{
    if(records.some(record=>[...record.addedNodes,...record.removedNodes].some(node=>node.nodeType===1&&(node===towerBox||node.matches('.tw-card,.tw-body,.tw')))))showTower();
  });
  let observedTower=null;
  function bindRaid(){
    raidObserver.disconnect();
    const root=document.getElementById('raid-root');
    if(root&&!document.hidden&&!paused&&!pureAFK&&root.closest('#screen-raid.active'))raidObserver.observe(root,{childList:true});
    showTower();scanRaid();queueRaid8();
  }
  onWin('pcp-save-ready',()=>{if(towerBox||observedTower)showTower()});
  watchScreen('screen-raid',bindRaid,'#raid-root');
  document.addEventListener('click',event=>{if(event.target.closest?.('#screen-raid')){scanRaid();queueRaid8();requestAnimationFrame(showTower)}},true);


})();

}
