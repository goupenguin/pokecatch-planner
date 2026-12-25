/* 游戏页里的只读桥：只读 localStorage 里的存档键 gachamon-save-v1，绝不写、不点、不读登录信息。
   ①「规划」按钮 ②可拖分隔条 + 游戏按实际宽度重排 ③读档记录 ④顶部横幅。 */
// The extension and userscript share a document but not JS globals. Probe the
// live owner synchronously before replacing its HUD, listeners or action lock.
if(document.documentElement.dataset.pcpInst&&!window.dispatchEvent(new Event('pcp-probe441',{cancelable:true}))){
  // A userscript may have loaded first. Answer the extension's installation
  // check in this world so its background does not keep injecting every file.
  const runtime=(globalThis.browser||globalThis.chrome)?.runtime;
  if(runtime?.id&&runtime.id!=='pcplanner-userscript'&&!window.__pcpDiagnostics20&&!window.__pcpPeer441){
    window.__pcpPeer441=true;
    runtime.onMessage.addListener((m,s,send)=>{
      if(m?.pcp==='ping'&&!window.__pcpDiagnostics20&&!window.dispatchEvent(new Event('pcp-probe441',{cancelable:true})))
        send({v:runtime.getManifest().version,inst:document.documentElement.dataset.pcpInst});
    });
  }
}else{
// Both the save listener and the independent map reset observer use this hook.
let resetPulse212=null;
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
  // Ordinary hunt routing must not displace manual activity/arcade play.
  // A confirmed wild encounter has its own independent priority and guard.
  // The game removes .active from the current screen while its sleep layer is
  // up. That is not permission to leave the player's activity and open a map.
  const huntBlocked=()=>!!globalThis.document?.querySelector?.('#screen-raid.active,#evt-pick.open,#screen-casino.active,html.sleeping,.sleep-fx');
  function take(who,ms){
    if(who==='hunt'&&huntBlocked())return false;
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
    return !!lease&&active===lease&&(lease.who!=='hunt'||!huntBlocked())&&Date.now()>=lease.start&&Date.now()<lease.until&&
      globalThis.navigator?.onLine!==false&&!conflict103()&&tabOwner.tick();
  }
  return {take,free,valid,note,interrupt,bind,wait,deadline,huntBlocked,state:()=>({epoch,lastStop,waiting:waiting.size}),history:()=>events.map(e=>({...e}))};
})();
let idleQueue416=null,raidHud416=null;
function autoTake(who,ms){
  const lease=control20.take(who,ms);
  if(lease)idleQueue416?.changed();
  return lease;
}
function autoFree(who,lease){return control20.free(who,lease)}
let tickClockAFK=()=>{},tickBoss441=null;
window.__pcpDiagnostics20=()=>({events:control20.history().slice(-12).reverse(),applied:saveApplied,requested:saveSequence,
  session:control20.state(),precompute:idleQueue416?.state(),busy:saveBusy,fallback:saveFallback,recoveries:saveRecoveries20,readError:saveError20,queued:!!savePending,task:window.__pcpIdle105?.(),mode:economy110?'economy':pureAFK?'watch':'normal'});
let pureAFK=false, panelActive=false, paused=false;
let roamJob222=null,roamTimer222=0,roamBusy222=false,roamRaw222=null,roamParsed222=null;
window.__pcpRoamActive222=()=>!!roamJob222;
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
let schedulerAt489=Infinity,schedulerClock489=0,running489=false;
function stopScheduler(){
  if(schedulerId)window.clearTimeout(schedulerId);
  schedulerId=0;schedulerAt489=Infinity;
}
const runnable=job=>job.repeat&&(panelActive||job.hud);
function clock489(){
  const now=Date.now();
  if(now<schedulerClock489){
    // Rebase once on a backwards clock jump. No catch-up burst.
    for(const job of timers.values())if(job.repeat&&job.next>now+job.period)job.next=now+job.period;
    if(PERF.until>now+4000)PERF.until=0;
    stopScheduler();
  }
  schedulerClock489=now;
  return now;
}
function startScheduler(minDelay=1){
  if(running489||paused||pureAFK||document.hidden)return;
  const now=clock489();
  let next=Infinity;
  for(const job of timers.values())if(runnable(job))next=Math.min(next,job.next);
  if(!Number.isFinite(next)){stopScheduler();return}
  next=Math.max(next,now+minDelay,PERF.until||0);
  if(schedulerId&&schedulerAt489===next)return;
  stopScheduler();schedulerAt489=next;
  schedulerId=window.setTimeout(runScheduler,next-now);
}
function runScheduler(){
  schedulerId=0;schedulerAt489=Infinity;
  if(dead()||paused||document.hidden||pureAFK)return;
  const now=clock489(),frameStart=performance.now();
  if(now<PERF.until){startScheduler();return}
  const due=[];
  for(const job of timers.values())if(runnable(job)&&now>=job.next)due.push(job);
  running489=true;
  let delay=1;
  try{
    for(const job of due.sort((a,b)=>a.next-b.next)){
      if(paused||pureAFK||document.hidden||dead()||Date.now()<PERF.until)break;
      if(!runnable(job)||timers.get(job.key)!==job||job.next>now)continue;
      if(performance.now()-frameStart>8){delay=32;break}
      job.next=now+job.period;
      const start=performance.now();
      try{job.fn(...job.args)}catch(e){console.warn('[PC planner timer]',e)}
      finally{
        const ms=performance.now()-start;
        PERF.lastModule=(job.fn.name||'interval').slice(0,60);PERF.lastMs=ms;
        if(ms>100)perfTrip('planner-task',ms);
      }
    }
  }finally{running489=false;if(!dead())startScheduler(delay)}
}
function setPaused(value,persist=true){
  paused=!!value;if(paused&&typeof invalidateSave==='function')invalidateSave();if(persist)try{localStorage.setItem('pcpPaused',paused?'1':'0');(globalThis.browser||globalThis.chrome).storage.local.set({pcpPaused:paused})}catch(_){}
  if(paused){stopScheduler();for(const [key,t] of timers)if(!t.repeat&&t.id){window.clearTimeout(t.id);timers.delete(key)}try{window.__pcpStopFarm&&window.__pcpStopFarm()}catch(_){}obsEach('suspend');for(const id of frames)window.cancelAnimationFrame(id);frames.clear();try{window.__pcpCloseForPause&&window.__pcpCloseForPause()}catch(_){}}
  else {for(const t of timers.values())if(t.repeat)t.next=Date.now()+t.period;PERF.until=0;startScheduler();obsEach('resume');try{window.__pcpBarRefresh&&window.__pcpBarRefresh()}catch(_){}try{if(typeof offerSave==='function')offerSave('resume',true)}catch(_){}}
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
  if(paused)stopScheduler();else startScheduler();
  window.dispatchEvent(new CustomEvent('pcp-panel-change',{detail:panelActive}));
}
function perfTrip(reason,ms){const now=Date.now();PERF.until=Math.max(PERF.until,now+4000);if(now-PERF.lastLog<3000)return;PERF.lastLog=now;PERF.log.push({at:now,reason,ms:Math.round(ms),module:PERF.lastModule,moduleMs:Math.round(PERF.lastMs),fps:ms>0?Math.round(1000/ms):null});if(PERF.log.length>40)PERF.log.shift();try{localStorage.setItem('pcpPerfLog',JSON.stringify(PERF.log));(globalThis.browser||globalThis.chrome).storage.local.set({pcpPerfLog:PERF.log.slice(-20)})}catch(_){}}
window.__pcpPerf=PERF;window.__pcpPerfTrip=perfTrip;
// Timers and observers are owned so pausing cancels them.
const schedule=(hud,f,t,...a)=>{const key=++timerSeq,period=Math.max(1000,+t||1);timers.set(key,{key,hud,repeat:true,fn:f,args:a,period,next:Date.now()+period});startScheduler();return key};
const setInterval=(...args)=>schedule(false,...args);
const hudInterval=(...args)=>schedule(true,...args);
const clearInterval=key=>{
  const job=timers.get(key);
  if(timers.delete(key)&&job.repeat&&job.next<=schedulerAt489)startScheduler();
};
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
const visPre494=[],visPost494=[];
let visPreBound494=false,visPostBound494=false;
function teardownVis494(){
  if(visPreBound494){document.removeEventListener('visibilitychange',runVisPre494);visPreBound494=false}
  if(visPostBound494){document.removeEventListener('visibilitychange',runVisPost494);visPostBound494=false}
  const deadList=[...visPre494,...visPost494];
  visPre494.length=0;visPost494.length=0;
  for(const item of deadList)if(item.onDead)try{item.fn()}catch(_){}
}
function runVisList494(list,e){
  if(dead()){teardownVis494();return}
  for(const item of [...list])try{item.fn(e)}catch(_){}
}
function runVisPre494(e){runVisList494(visPre494,e)}
function runVisPost494(e){runVisList494(visPost494,e)}
const onVis=(fn,opts)=>{
  const item={fn,onDead:!!opts?.onDead};
  if(opts?.pre){
    visPre494.push(item);
    if(!visPreBound494){visPreBound494=true;document.addEventListener('visibilitychange',runVisPre494)}
  }else{
    visPost494.push(item);
    if(!visPostBound494){visPostBound494=true;document.addEventListener('visibilitychange',runVisPost494)}
  }
};
// One visible tab drives the game. Never queue a background page indefinitely.
function actionOwner(env){
  const key='pcp.actions.1';
  let held=false,pending=false,release=null,away=false,next=0,failed=false,claim=null,storageOnly=false;
  const eligible=()=>!away&&!env.hidden()&&!env.paused()&&!env.dead();
  function drop(){
    if(!held&&!claim)return;
    const notify=held;
    claim=null;held=false;release?.();release=null;
    try{if(read()?.id===env.id)env.store().removeItem(key)}catch(_){}
    if(notify)env.notify(false);
  }
  let rawLease,lease;
  function read(){
    const raw=env.store().getItem(key);
    if(raw!==rawLease){lease=JSON.parse(raw||'null');rawLease=raw}
    return lease;
  }
  // Both paths use the same short lease. An isolated extension context can
  // have Web Locks while the userscript in another window only has storage.
  function reserve(now){
    const last=read();
    const fresh=last&&Number.isFinite(last.end)&&last.end>now&&last.end<=now+15000;
    // Losing a lease invalidates the running action even if no peer is left.
    if((fresh&&last.id!==env.id)||(held&&!fresh))return false;
    if(!fresh||last.end-now<6500){
      if(read()!==last||!eligible())return false;
      env.store().setItem(key,JSON.stringify({id:env.id,end:now+12500}));
      if(read()?.id!==env.id)return false;
    }
    return true;
  }
  function confirm(){
    if(!env.defer){held=true;env.notify(true);return true}
    // An extension with Web Locks may race a script with storage alone.
    // Neither gets to act on its first write, even when lock grant is synchronous.
    const ticket=claim={};
    env.defer(()=>{
      if(claim!==ticket)return;
      try{
        const last=read(),now=env.now();
        if(!eligible()||last?.id!==env.id||!(last.end>now&&last.end<=now+15000))return drop();
        claim=null;held=true;env.notify(true);
      }catch(_){failed=true;drop()}
    });
    return false;
  }
  // Firefox can reject a content-script Promise after granting the lock.
  // Re-enter the storage protocol from scratch. A busy lock never falls back.
  function lockRejected(){storageOnly=true;drop();next=0;return tick()}
  function tick(){
    if(!eligible()){if(!env.busy()||env.dead())drop();return false}
    if(claim)return false;
    const now=env.now();
    if(env.locks&&!storageOnly&&!held){
      if(pending||now<next)return false;
      pending=true;next=now+1500;
      try{
        env.locks.request(key,{ifAvailable:true},lock=>{
          if(!lock||!eligible()||!reserve(env.now()))return;
          return new Promise(done=>{release=done;confirm()});
        }).catch(lockRejected).finally(()=>{pending=false;if(held)next=0});
      }catch(_){pending=false;return lockRejected()}
      return held;
    }
    try{
      if(!reserve(now)){drop();return false}
      return held||confirm();
    }catch(_){failed=true;drop();return false}
  }
  return {tick,leave(){away=true;drop()},enter(){away=false;next=0;tick()},get blocked(){return !held&&eligible()},get failed(){return failed}};
}
const tabOwner=actionOwner({id:INST,locks:navigator.locks,store:()=>localStorage,now:()=>Date.now(),
  defer:fn=>window.setTimeout(fn,0),
  dead,paused:()=>paused,hidden:()=>document.hidden,busy:()=>AUTO.who&&AUTO.until>Date.now(),
  notify:()=>window.dispatchEvent(new Event('pcp-owner'))});
function refreshOwner(){tabOwner.tick();window.dispatchEvent(new Event('pcp-owner'))}
window.addEventListener('pagehide',tabOwner.leave);
window.addEventListener('pageshow',tabOwner.enter);
onVis(refreshOwner,{pre:true});
window.addEventListener('pcp-pause',refreshOwner);
// Stop from either HUD. A resume is local and cannot restart the other page.
onWin('storage',e=>{
  if(e.key==='pcpPaused'&&e.newValue==='1'&&!paused&&e.storageArea===localStorage)setPaused(true,false);
});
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
// The Chrome service worker cannot create nested workers. This connection
// accepts only the extension's own six-member, read-only candy replays.
try{
  const runtime=(globalThis.browser||globalThis.chrome).runtime;
  runtime.onConnect?.addListener(port=>{
    if(port.name!=='pcp-candy-replay-412'||port.sender?.id!==runtime.id||dead())return;
    let worker,closed=false,loading=false,owner;
    const valid=()=>!closed&&!dead()&&!paused&&!pureAFK&&!document.hidden&&owner===PCP.ugOwner(saveSnapshot);
    const close=()=>{
      if(closed)return;
      closed=true;worker?.terminate();
      try{port.disconnect()}catch{}
      document.removeEventListener('visibilitychange',visibility);
      window.removeEventListener('pcp-interrupt200',close);
    };
    const visibility=()=>{if(document.hidden)close()};
    port.onDisconnect.addListener(close);
    document.addEventListener('visibilitychange',visibility);
    window.addEventListener('pcp-interrupt200',close);
    port.onMessage.addListener(async msg=>{
      const q=msg?.experiment;
      owner??=PCP.ugOwner(q);
      if(!owner||!valid()||loading||q?.mode!=='candy'||q.day!==PCP.ugDate()||PCP.ugOwner(q)!==owner||
        !q.native224||!q.floors313||q.mons?.length!==6||!PCF.legal(q.mons))return close();
      try{
        if(!worker){
          loading=true;
          const w=await createPCPWorker('candy-worker.js');
          if(!valid()){w.terminate();return close()}
          worker=w;loading=false;
          w.onerror=w.onmessageerror=close;
          w.onmessage=e=>{
            if(!valid())return close();
            try{port.postMessage(e.data)}catch{close()}
          };
        }
        worker.postMessage({experiment:q});
      }catch{close()}
    });
  });
}catch{}
async function createPCPWorker(file,candy313=false){
  const B=globalThis.browser||globalThis.chrome,base=B.runtime.getURL('');
  if(B.runtime.localWorker403)return B.runtime.localWorker403(file,candy313);
  const response=await fetch(B.runtime.getURL(file),{signal:AbortSignal.timeout(8000)});if(!response.ok)throw new Error('Worker script unavailable: '+file);
  let source=await response.text();
  if(file==='giant-worker.js'||file==='away306.js'){
    const engine=await fetch(B.runtime.getURL(candy313?'candy-engine.js':'giant-engine.js'),{signal:AbortSignal.timeout(10000)});
    if(!engine.ok)throw Error('engine');
    let code=await engine.text();
    if(file==='away306.js'){
      const marker='Rs.type==="victory"&&Oe.battles++';
      if(code.split(marker).length!==2)throw Error('engine mismatch');
      // Each sandbox starts from an independent save, like reopening the game.
      const start='function Xn(r){const h=un(r);';
      if(code.split(start).length!==2)throw Error('replay mismatch');
      code=code.replace(start,'function Xn(r){Wt=null;const h=un(r);').replace(marker,'observe306(Rs,qt+r-lt),'+marker);
    }
    source=source.replace("importScripts('giant-engine.js');",()=>code);
  }
  const url=URL.createObjectURL(new Blob(['self.__PCP_BASE='+JSON.stringify(base)+';\n',source],{type:'text/javascript'}));
  try{return new Worker(url)}finally{URL.revokeObjectURL(url)}
}
const DATA_PROMISES=new Map();
function loadDataOnce(name){
  let p=DATA_PROMISES.get(name);
  if(p)return p;
  const B=globalThis.browser||globalThis.chrome;
  p=fetch(B.runtime.getURL('data/'+name+'.json'),{signal:AbortSignal.timeout(12000)}).then(r=>{if(!r.ok)throw new Error('data '+name);return r.json()}).catch(err=>{DATA_PROMISES.delete(name);throw err});
  DATA_PROMISES.set(name,p);return p;
}
let saveWorker=null,traceRequest499=null,saveBusy=false,savePending=null,saveSequence=0,saveApplied=0,saveFallback=false,saveProcessor=null,saveCurrent=null;
let ugPreference='legend',release106='';
// Optional public signal in game builds exposing Cloud. Never infer the
// egg resolver from account or sync status, and never query game services.
function eggSource422(s){
  if(s&&typeof s.eggServer!=='boolean'){
    try{if((window.wrappedJSObject?.Cloud||window.Cloud)?.eggServer===true)s.eggServer=true}catch(_){}
  }
  return s;
}
function undergroundSnap106(s){
  if(!s||s.lockOnly)return s;
  return {...s,ugGoal:ugPreference,program8:program8(),release106};
}
let quietTeam34=false;
let reserve429={owner:null,n:0,mode:'red'};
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
let tradeToken428=0,tradeWait428=null,tradeIVCache428=null;
function tradeIV428(ids){
  if(tradeWait428)tradeWait428.done(null);
  if(!ids.length||saveBusy||!snapshot20()||!(saveWorker||saveProcessor))return Promise.resolve(null);
  const key=saveApplied+'|'+ids.join(',');
  if(tradeIVCache428?.key===key)return Promise.resolve(tradeIVCache428.items);
  const token=++tradeToken428,data={type:'quote428',id:saveApplied,ids,token};
  return new Promise(resolve=>{
    const done=items=>{
      clearTimeout(timer);
      if(token===tradeWait428?.token)tradeWait428=null;
      if(items)tradeIVCache428={key,items};
      resolve(items);
    };
    const timer=setTimeout(()=>done(null),1800);
    tradeWait428={token,done};
    try{
      if(saveWorker)saveWorker.postMessage(data);
      else Promise.resolve(saveProcessor({data})).catch(()=>done(null));
    }catch(_){done(null)}
  });
}
function saveResult(m){
  if(m.type==='quote428'){
    if(m.token===tradeWait428?.token&&tradeWait428)tradeWait428.done(m.id===saveApplied&&saveApplied===saveSequence?m.items:null);
    return;
  }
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
      const {mons,dexCaught,dexLost,dexHere,dexNormal}=m.snapshot;
      lockBase={id:m.id,fields:{mons,dexCaught,dexLost,dexHere,dexNormal}};
    }else lockBase=null;
    if(nightStats&&m.snapshot?.lockOnly)nightStats.saves++;
    if(nightStats&&m.quiet110)nightStats.quietSaves=(nightStats.quietSaves||0)+1;
  }
  saveBusy=false;saveCurrent=null;if(m.type==='result'&&m.id===saveSequence&&!paused){saveApplied=m.id;saveObject=m.save;saveSnapshot=m.snapshot;if(saveSnapshot)saveSnapshot=eggSource422(undergroundSnap106(saveSnapshot));saveReason=m.why;saveSig=m.signature;saveCalcSig=m.calcSignature||'';saveWild=m.wild;saveLv=m.lv;quietTeam34=!!m.quiet110;saveLvObservation=m.observation;if(m.pace)try{(globalThis.browser||globalThis.chrome).storage.local.set({pcpLvPace:m.pace})}catch(_){}window.dispatchEvent(new CustomEvent(pureAFK?'pcp-lock-ready':'pcp-save-ready'));}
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
       last.active===(!paused&&!pureAFK)&&last.rewards174===rewards174&&last.trace499===traceRequest499&&last.quiet110===quiet110&&last.candy429===reserve429)return false;
  }
  saveRaw=raw;const job={type:'save',candy429:reserve429,pageHour221:new Date().getHours(),id:++saveSequence,raw,delta174:true,rewards174,trace499:traceRequest499,device:navigator.userAgent.slice(0,60),why:why||'auto',active:!paused&&!pureAFK,lockOnly:pureAFK,quiet110,lockAck:lockBase?.id,patch123:why!=='resync'&&!saveFallback,ack123:saveApplied};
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
  function show(r,msg,allow){
    const key=[saveObject?.trainer?.id,saveObject?.trainer?.since,r.foe,r.count,msg,...r.ids,JSON.stringify(r.away)].join('|');
    if(box?.isConnected&&signature===key)return;
    clear();signature=key;
    box=document.createElement('section');box.setAttribute('role','alert');
    box.style.cssText='position:fixed;top:10%;left:50%;transform:translateX(-50%);width:min(92vw,420px);max-height:80vh;overflow:auto;box-sizing:border-box;background:#45151f;color:white;padding:16px;border:3px solid #ff785e;border-radius:16px;z-index:2147483647;font:600 15px/1.6 system-ui;box-shadow:0 8px 30px #0008';
    const title=document.createElement('strong');title.style.cssText='display:block;font-size:21px;color:#ffdd91';
    title.textContent='⚠ '+label(r.foe)+' · '+r.count+'/6 只';
    box.append(title,document.createTextNode(msg));
    for(const m of r.away){const row=document.createElement('div');row.textContent=label(m.id)+' · '+(m.end>Date.now()?'地下探险到 '+new Date(m.end).toLocaleTimeString():'去地下看看能否领回');box.append(row)}
    const actions=document.createElement('div');box.append(actions);
    function button(t,fn){const b=document.createElement('button');b.type='button';b.style.cssText='margin:8px 6px 0 0;min-height:40px;color:#321220;background:#ffe4ba;border-radius:8px';b.textContent=t;b.onclick=fn;actions.append(b)}
    button('查看配队和培养',()=>{clear();window.__pcpOpenJump='bosses:target-'+r.foe;window.__pcpOpen?.(true)});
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
    show(r,'还缺 '+(6-r.count)+' 只。先退出首领战，补齐再打，避免自动再战。');
  }
  onWin('pcp-save-ready',check);onWin('pcp-lock-ready',check);
  onWin('click',e=>{
    const b=e.target.closest?.('[data-ug-go],.mp-go[data-zone],[data-mr-go]');
    if(!b||b===permit||dead()||paused||b.disabled)return;
    const s=saveObject,z=s?.adv?.zone,ug=b.hasAttribute('data-ug-go');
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
      show(r,'已拦下本次缺员挑战。还缺 '+(6-r.count)+' 只，先补齐再打。',e.isTrusted?b:null);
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
onVis(nightEvent,{pre:true});
window.addEventListener('online',nightEvent);
window.addEventListener('offline',nightEvent);

let battery123;
let idleBattery416,pendingBattery489=false;
function readBattery220(){
  if(battery123===undefined){
    battery123=null;
    try{
      if(typeof navigator.getBattery!=='function')return null;
      pendingBattery489=true;
      const ready=b=>{
        pendingBattery489=false;battery123=b||null;
        idleBattery416?.(battery123);
        if(!dead())window.__pcpHealth220?.();
      };
      Promise.resolve(navigator.getBattery()).then(ready,()=>ready(null)).catch(()=>{});
    }catch(_){pendingBattery489=false}
  }
  return battery123;
}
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
  readBattery220();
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
let backupSeq421=0,saveClick421=0;
function backupTick(now,manual=false){
  if(!manual&&(now<backupDue&&backupDue-now<=900000||wildFastTimer))return;
  if(dead()||paused||document.hidden||conflict103()||(manual&&!tabOwner.tick())||document.body.classList.contains('titled'))return;
  backupDue=now+60000;
  const B=globalThis.browser||globalThis.chrome;
  // The single-file script has no private extension vault. In particular,
  // do not hand a full player save to its page-local message shim.
  if(B?.runtime?.id==='pcplanner-userscript'){backupDue=now+900000;return}
  const raw=rawSave();if(!raw)return;
  const seq=++backupSeq421;
  try{
    const done=r=>{
      if(seq!==backupSeq421||dead())return;
      if(manual&&!document.hidden&&!paused)backupNotice(r);
      if(r?.ok){
        const wait=Math.max(1000,Math.min(900000,Number(r.nextMs)||900000));
        // A suspended tab can receive the reply well after its deadline.
        backupDue=Math.min(Date.now()+wait,Number.isSafeInteger(r.nextAt)?r.nextAt:now+wait);
      }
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
// A previous trainer's outstanding confirmation, toast and timer cannot
// control the new trainer. Reuse the existing watch, including its owner gate.
if(typeof onWin==='function'){
  let previous;
  const checkTrainer=()=>{
    const seed=saveSnapshot?.seed;if(!seed)return;
    if(previous&&previous.id===seed.id&&previous.since===seed.since)return;
    if(previous){
      backupSeq421++;saveClick421++;backupDue=0;manualBackupAt=0;
      clearTimeout(backupToastTimer);backupToast?.remove();backupToast=null;
    }
    previous={id:seed.id,since:seed.since};
  };
  for(const event of ['pcp-save-ready','pcp-lock-ready'])onWin(event,checkTrainer,true);
}
function backupNotice(result){
  if(dead())return;
  const msg=!result?.ok?'云备份未完成，请稍后重试':({confirmed:'Google Drive 存档已校验',pending:'新存档等待同步',error:'云端未确认，稍后自动重试',disabled:'本机已备份 · 可在设置里绑定网盘',older:'存档较旧或时间冲突，已保留原备份',invalid:'存档时间异常，未上传',conflict:'网盘配对重复，未上传'}[result.cloud]||'本机存档已检查');
  if(!backupToast){backupToast=document.createElement('div');backupToast.setAttribute('role','status');backupToast.style.cssText='position:fixed;right:8px;top:56px;z-index:2147483647;max-width:calc(100vw - 24px);padding:7px 10px;background:#193044;color:#fff;border-radius:8px;font-size:12px;pointer-events:none';document.body.append(backupToast)}
  backupToast.textContent=msg;clearTimeout(backupToastTimer);backupToastTimer=setTimeout(()=>{backupToast?.remove();backupToast=null},5000);
}
function manualBackupMarkerNow(){try{return localStorage.getItem('pokecatch-manual-save')}catch(_){return null}}
document.addEventListener('click',e=>{
  if(!e.isTrusted||dead()||paused||document.hidden||conflict103())return;
  if(e.target.closest?.('#save-btn')){
    manualBackupAt=Date.now()+120000;manualBackupMarker=manualBackupMarkerNow();
    // The native confirmation writes the manual marker later. A cooldown
    // or offline click can still back up the current local copy immediately.
    const seq=++saveClick421;
    setTimeout(()=>{
      if(seq!==saveClick421||manualBackupAt<=Date.now())return;
      if(document.getElementById?.('modal-root')?.classList.contains('open'))return;
      const marker=manualBackupMarkerNow();
      if(marker&&marker!==manualBackupMarker)manualBackupAt=0;
      backupTick(Date.now(),true);
    },250);
  }else if(manualBackupAt>Date.now()&&e.target.closest?.('#modal-root')){
    // The game's confirmation handler records its own save marker. Read after
    // its handler, without intercepting the confirmation or modifying the game.
    // A quick cancel can close the modal before the 250 ms fallback fires.
    // Invalidate that fallback even when the user never confirmed.
    const seq=++saveClick421;
    setTimeout(()=>{
      if(seq!==saveClick421||dead()||manualBackupAt<=Date.now())return;
      const marker=manualBackupMarkerNow();
      if(marker&&marker!==manualBackupMarker){
        manualBackupMarker=marker;manualBackupAt=0;backupTick(Date.now(),true);
      }else if(document.getElementById?.('modal-root')?.classList.contains('open')===false)manualBackupAt=0;
    },600);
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
// Visuals and speculative work can yield. Never skip the encounter clock,
// an explicit comparison, a queued action, or a team or receipt check.
const smooth74=(()=>{
  let mode='auto',until=0,timeout=0,po=null,prev=0;
  const history=[],root=document.documentElement;
  const mobile=/Android|iPhone|iPad|Mobile/i.test(navigator.userAgent)||navigator.maxTouchPoints>1;
  const limited=()=>mode==='lite'||mode==='safe'||mode==='auto'&&(mobile||until>Date.now());
  try{const saved=localStorage.getItem('pcp-render74');if(['lite','full','safe'].includes(saved))mode=saved}catch{}
  const style=document.createElement('style');
  style.id='pcp-render74';document.getElementById(style.id)?.remove();
  style.textContent=`
    html[data-pcp-lite] :is(#screen-trade,#screen-team,#screen-pension,#evt-pick,#screen-raid,#screen-adventure) :is(.sprbox img,.tglow,.shiny-ico,.shiny-glint,.pc-cell img,.art,.sprite){
      animation:none!important;transition:none!important;filter:none!important;box-shadow:none!important}
    html[data-pcp-lite] :is(#pc-grid,#evt-pc) .pc-cell{content-visibility:auto;contain-intrinsic-block-size:auto 96px}
    html[data-pcp-lite] [data-pcp=minbar]{backdrop-filter:none!important;box-shadow:none!important}
    html[data-pcp-quiet] [data-pcp=minbar]{backdrop-filter:none!important}
    html[data-pcp-quiet] [data-pcp=minbar] .pcp-priority::before{animation:none!important}
    html[data-pcp-quiet] :is(#pc-grid,#evt-pc) .pc-cell{content-visibility:auto;contain-intrinsic-block-size:auto 96px}
    html[data-pcp-lite] [data-pcp=clock]::before{content:"⚡ ";color:#72edca}
  `;
  (document.head||root).append(style);
  function apply(){
    window.clearTimeout(timeout);
    if(dead())return;
    root.toggleAttribute('data-pcp-safe',mode==='safe'&&!paused);
    root.toggleAttribute('data-pcp-quiet',limited()&&!paused);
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
  onVis(reset,{pre:true});
  window.addEventListener('pcp-pause',reset);
  apply();
  return {
    limited,
    noPrecompute:()=>mode==='safe',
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
      return {mode,limited:limited(),lite:root.hasAttribute('data-pcp-lite'),count:rows.length,peak:slow.ms,screen:slow.screen,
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
const goods224=new Set(['berry-oran','berry-pecha','berry-sitrus','cheri-berry','razz-berry','bluk-berry','nanab-berry','lansat-berry','enigma-berry','rowap-berry','pomeg-berry']);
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
    const crossedHour221=saveHour!==-1&&hr!==saveHour;
    saveHour=hr;
    if(crossedHour221&&!saveBusy&&!pureAFK&&Math.floor(saveSnapshot?.readAt/3600000)!==hr&&offerSave('clock',true,raw))return;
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
onVis(()=>{if(document.hidden)boundary200('页面已隐藏')},{pre:true});
onWin('pcp-owner',()=>{if(tabOwner.blocked&&AUTO.who)boundary200('控制权已转移')});
// Coalesce delayed pulses. A game writing every tick must not starve the pilot.
onWin('pcp-save-ready',()=>{
  if(deferredWatch200)queueMicrotask(()=>{
    if(deferredWatch200&&saveApplied===saveSequence&&rawSave()===saveRaw)runReady200();
  });
});
window.addEventListener('pcp-pause',syncWatch);
document.addEventListener('visibilitychange',()=>{
  syncWatch();
  if(document.hidden||dead())stopScheduler();
  else{
    if(watchPeriod)offerSave('visible',false);
    startScheduler();
  }
});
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
offerSave('startup',false);

let careClick;
const careCards=new WeakMap();
onWin('click',e=>{
  const uid=e.target?.closest?.('[data-uid]')?.dataset.uid;
  careClick=uid?{uid,at:performance.now()}:null;
},true);
function careUid(card){
  if(!careCards.has(card))careCards.set(card,careClick&&performance.now()-careClick.at<500?careClick.uid:null);
  return careCards.get(card);
}


try{const B=globalThis.browser||globalThis.chrome;B.runtime.onMessage.addListener((m,s,send)=>{if(m&&m.pcp==='ping'&&!dead()){send({v:B.runtime.getManifest().version,inst:INST});return false}})}catch(e){}
(function(){
'use strict';
const B=globalThis.browser||globalThis.chrome;
document.querySelectorAll('[data-pcp]').forEach(e=>e.remove());
const stGet=k=>new Promise(r=>{try{const p=globalThis.browser?B.storage.local.get(k):B.storage.local.get(k,o=>r(o||{}));if(p&&p.then)p.then(o=>r(o||{}),()=>r({}))}catch(e){r({})}});
const stSet=o=>{try{B.storage.local.set(o)}catch(e){}};
function syncReserve429(owner,n,mode){
  if(!owner||owner!==reserve429.owner||dead())return;
  n=Number.isSafeInteger(+n)&&n>0?+n:0;
  mode=mode==='yellow'?'yellow':'red';
  if(n===reserve429.n&&mode===reserve429.mode)return;
  reserve429={owner,n,mode};
  if(!pureAFK&&!paused){
    window.dispatchEvent(new Event('pcp-candy-settings'));
    offerSave('reserve429',true);
  }
}
onWin('pcp-save-ready',()=>{
  const owner=PCP.ugOwner(saveSnapshot);
  if(!owner||reserve429.owner===owner)return;
  const key='pcpReserve429-'+owner,line='pcpCandyMode441-'+owner;
  reserve429={owner,n:0,mode:'red'};
  // Re-read both fields if a partial update arrived during the initial read.
  function read(current){
    stGet([key,line]).then(o=>{
      if(current===reserve429)syncReserve429(owner,o[key],o[line]);
      else if(owner===reserve429.owner&&!dead())read(reserve429);
    });
  }
  read(reserve429);
});
window.__pcpOnCh((changes,area)=>{
  const {owner,n,mode}=reserve429,key='pcpReserve429-'+owner,line='pcpCandyMode441-'+owner;
  if(area==='local'&&owner&&(changes[key]||changes[line]))
    syncReserve429(owner,changes[key]?changes[key].newValue:n,changes[line]?changes[line].newValue:mode);
});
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
let lastSig='',lastPublished=0,publishPending=false,lastMinute435=0;
const panelGate123=PCP.panelGate123(),field123=PCP.fieldMeter123();
onWin('pcp-pause',field123.reset);onWin('pagehide',field123.reset);
onWin('offline',field123.reset);
onVis(field123.reset);
function publishSnapshot(force=false){
  if(pureAFK||saveSnapshot?.lockOnly||!saveSnapshot||saveApplied===lastPublished&&!force)return;
  lastPublished=saveApplied;
  const s=saveSnapshot;
  s.src='本机游戏存档（'+saveReason+'）';
  if(saveSig)s._sig=saveSig;
  if(saveCalcSig)s._calcSig=saveCalcSig;
  const file=program8(),program=PCP.programKey106(file),key8=saveSig+'|'+program+(s.eggServer?'|serverEgg':'');
  s.program8=file;
  const minute435=Math.floor((s.savedAt435||0)/60000);
  if(key8===lastSig){
    if(minute435!==lastMinute435&&(force||panelActive)){
      const clock=PCP.saveClock435(s);
      if(clock){stSet({pcpSaveClock435:clock});lastMinute435=minute435}
    }
    return;
  }
  if(!force)field123.sample(s,file,Date.now(),!paused&&!document.hidden&&navigator.onLine!==false&&!tabOwner.blocked);
  logXp(s);logGain(s);
  const quiet=!force&&economy110&&!panelActive&&saveReason==='auto'&&!publishPending;
  if(panelGate123(s,saveCalcSig,program,Date.now(),quiet)){
    if(nightStats)nightStats.batched=(nightStats.batched||0)+1;
    return;
  }
  lastSig=key8;lastMinute435=minute435;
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
onVis(resetWildMeter);
window.addEventListener('pcp-save-ready',measureWild);
window.addEventListener('pcp-lock-ready',measureWild);
window.addEventListener('pcp-save-ready',()=>{publishSnapshot();publishPending=false});
// Only the separate taste dialog needs advice. Do not change the native candy layout.
let careData,careLoading;
function loadCare(){
  return careLoading??=Promise.all(['live','taste','species','bloc','moves'].map(loadDataOnce))
    .then(([live,taste,species,bloc,moves])=>careData={live,taste,species,bloc,moves}).catch(()=>{careLoading=null;throw Error('口味数据未加载')});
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
    const rolls=document.createElement('div');rolls.dataset.pcp='taste-rolls';
    rolls.style.cssText='display:none;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px;font:500 11px/1.4 system-ui;margin:4px 0 0';
    summary.textContent='其他宝可梦的口味';summary.style.cssText='cursor:pointer;font-size:12px;color:var(--muted);margin-top:3px';
    const forecast=document.createElement('details'),label=document.createElement('summary'),note=document.createElement('div');
    forecast.hidden=true;forecast.dataset.pcp='taste-preview';
    label.style.cssText=summary.style.cssText;
    note.style.cssText='font-size:11px;color:var(--muted);margin:3px 0 0';
    forecast.append(label,rolls,note);
    list.style.cssText='max-height:min(24vh,180px);overflow:auto;font-size:12px';
    advice.style.cssText='font:600 12px/1.45 system-ui;overflow-anchor:none';
    box.style.cssText+=';flex:none;box-sizing:border-box;overflow-anchor:none;font-variant-numeric:tabular-nums';
    list.style.height='min(24vh,180px)';
    details.append(summary,list);box.append(advice,forecast,details);
    (modal.querySelector('.gt-mysbox')||grid).after(box);
    style95();
    active={modal,grid,box,advice,forecast,label,note,rolls,details,list,name,shiny,ref};
    details.addEventListener('toggle',refresh);
    choices.observe(grid,{childList:true});
    refresh();
    Promise.all([loadDataOnce('taste'),loadDataOnce('species'),loadCare().catch(()=>null)]).then(data=>{
      [guide,species]=data;if(active?.box===box)refresh();
    }).catch(()=>{advice.textContent='口味推荐资料暂时不可用';details.hidden=true});
  }
  function advice430(view,m,snap){
    const {advice,forecast,label,note,rolls}=view;
    const rules=guide.rules;
    const key=JSON.stringify([snap.seed,m.u,m.i,m.s,m.l,m.b,m.td,m.taste,snap.items?.['mystery-candy'],
      ...['spicy','dry','sweet','bitter','sour'].map(k=>snap.items?.['taste-'+k])]);
    if(view.planKey===key)return;
    const goal=PCP.careDefault(m,snap,careData);
    const plan=PCP.careTaste(m,snap,goal,careData);
    view.planKey=key;
    advice.textContent=plan.tip;
    advice.style.color=plan.keep||plan.near?'#85edb5':'var(--text)';
    forecast.hidden=!plan.preview.length;
    label.textContent='接下来三颗 · 已用 '+m.td+' 颗彩虹糖';
    note.textContent=plan.detail;
    const cards=plan.preview.map(({up,h},i)=>{
      const hit=!plan.keep&&plan.route?.n===i+1;
      const c=document.createElement('span');
      c.style.cssText='display:flex;align-items:center;justify-content:center;flex-wrap:wrap;gap:0 3px;min-width:0;border-radius:6px;border:1px solid '+(hit?'#66d4a4':'transparent')+';background:'+(hit?'#37be801a':'#10172973')+';padding:3px 1px';
      const num=document.createElement('b'),inc=document.createElement('b'),dec=document.createElement('b');
      const n=i+1;
      num.textContent=String(n);num.style.color=n>plan.rainbow?'#ffa682':'#b7c9e5';
      inc.textContent='↑'+rules.stats[up];inc.style.color='#9fecc5';
      dec.textContent='↓'+rules.stats[h];dec.style.color='#ffbe94';
      c.setAttribute('aria-label','第 '+n+' 颗彩虹，加'+rules.stats[up]+'，减'+rules.stats[h]);
      c.append(num,inc,dec);return c;
    });
    rolls.replaceChildren(...cards);
    rolls.style.display=cards.length?'grid':'none';
    rolls.dataset.draw=String(m.td??'');
  }
  function refresh(){
    const view=active;
    if(pureAFK||!view||!view.box.isConnected||paused||dead())return;
    const {grid,advice,rolls,ref,name,shiny,details}=view;
    const snap=profileSnapshot185(view);
    if(!guide||!snap){if(!advice.textContent||guide&&!snap)advice.textContent=guide?'正在同步口味…':'正在读取口味…';return}
    details.hidden=false;
    const locked=!!grid.querySelector('.gt-mys'),hate=grid.querySelector('.gt-sq.no')?.dataset.k;
    const list=snap.mons||[];
    let candidates;
    if(ref?.uid){
      const mon=list.find(m=>String(m.u)===ref.uid);
      candidates=mon&&mon.i===ref.id&&!!mon.s===shiny?[mon]:[];
    }else{
      candidates=list.filter(mon=>!!mon.s===shiny&&(ref?.id?mon.i===ref.id:species.sp[mon.i]?.n===name)&&(!ref?.level||mon.l===ref.level));
    }
    const matches=candidates.filter(mon=>locked?!mon.taste:hate&&mon.taste?.h===hate);
    if(matches.length===1&&careData){
      advice430(view,matches[0],snap);
    }else{
      view.planKey=null;
      view.forecast.hidden=true;view.forecast.open=false;advice.style.color='var(--text)';
      if(rolls.childElementCount)rolls.replaceChildren();
      rolls.style.display='none';
      const msg=matches.length>1?'有多只同名，点开这只的详情再看口味。':!careData?'没有读到口味资料。':'正在核对这只的口味…';
      if(advice.textContent!==msg)advice.textContent=msg;
    }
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
        const goal=PCP.careDefault(mon,snap,careData);
        if(goal.idle||mon.taste?.up?.[goal.plus]>=guide.rules.MAX-1e-6)continue;
        const plan=PCP.careTaste(mon,snap,goal,careData,false),need=plan.route?.fill||0;
        const gains=plan.keep&&goal.plus===guide.by[mon.i].up?tasteGains(mon):{};
        const score=(gains.ug||0)/10+(gains.boss||0)+(gains.bossP||0)*0.1;
        rows.push({mon,score,need,gains,tip:plan.tip});
      }
      rows.sort((left,right)=>right.score-left.score||Number(right.mon.fav)-Number(left.mon.fav)||right.need-left.need||right.mon.r-left.mon.r);
      list.textContent=rows.length?'':'暂无待喂推荐。';
      for(const {mon,tip,gains} of rows){
        const row=document.createElement('div');row.style.marginTop='6px';
        const chips=[gains.ug?`地下 +${gains.ug.toFixed(1)} 层`:'',gains.boss?`首领胜率 +${(gains.boss*100).toFixed(0)} 个百分点`:'',gains.bossP?`首领每回合伤害 +${(gains.bossP*100).toFixed(0)}%`:''];
        row.textContent=`${mon.s?'异色 ':''}${species.sp[mon.i].n} · ${mon.l} 级 · ${mon.r} 阶　${tip} ${chips.filter(Boolean).join(' · ')}`;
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
  let active=null,dataPack=null,loading=null,rafId=0;
  // The game owns the first dose, acceleration, inventory and release. Only
  // route a quick second touch through its regular hold path (see below).
  function stopHold(view,cancel=true){
    const h=view?.hold;
    if(!h)return;
    view.hold=null;view.lastUp=performance.now();
    h.controller.abort();
    // Native holdEnd listens on the button itself, even if detached.
    if(cancel)h.button.dispatchEvent(new PointerEvent('pointerleave',{pointerId:h.id}));
    view.card.closest('.mon-modal')?.style.removeProperty('--pcp-feed-height');
    view.candiesEl.style.removeProperty('grid-template-columns');
    view.candiesEl.style.removeProperty('grid-template-rows');
    scheduleRefresh();
  }
  function target440(card){
    return [card.querySelector('.dc-hero img.art')?.getAttribute('src'),!!card.querySelector('.dc-head .shiny-mk'),
      card.querySelector('.dc-hero .rk-n')?.textContent,card.querySelector('.dc-hero .dc-tag.away')?.textContent,card.dataset.uid].join('|');
  }
  function startHold(e){
    const view=active,button=e.target.closest?.('button.dc-candy:not(.dc-candy-max)');
    if(!view||!button||!e.isTrusted||e.button!==0||!view.candiesEl.contains(button))return;
    stopHold(view);
    if(button.disabled||!button.querySelector('img[src*="exp-candy-"]')||!e.isPrimary||document.hidden||paused||pureAFK||dead())return;
    const controller=new AbortController(),id=e.pointerId,opts={capture:true,signal:controller.signal};
    // Promotion actions may appear and Max may disappear when the last
    // dose lands. Keep this card's buttons in place until release.
    const modal=view.card.closest('.mon-modal');
    if(modal&&!modal.style.getPropertyValue('--pcp-feed-height')){
      // Max disappears at the cap. Measure once before writing either axis,
      // otherwise the native grid shrinks vertically under a held finger.
      const h=modal.offsetHeight,layout=getComputedStyle(view.candiesEl);
      const cols=layout.gridTemplateColumns,rows=layout.gridTemplateRows;
      modal.style.setProperty('--pcp-feed-height',h+'px');
      view.candiesEl.style.gridTemplateColumns=cols;
      view.candiesEl.style.gridTemplateRows=rows;
    }
    // A close or switch while pressed must not synthesize a click through
    // to a different control underneath the disappearing card.
    if(e.pointerType==='touch')button.addEventListener('touchstart',ev=>ev.preventDefault(),{...opts,once:true,passive:false});
    view.hold={button,id,controller,target:target440(view.card)};
    const end=()=>stopHold(view,false),cancel=()=>stopHold(view);
    window.addEventListener('pointerdown',ev=>{if(ev.isTrusted)cancel()},opts);
    for(const event of ['pointerup','pointercancel','touchend','touchcancel','blur'])window.addEventListener(event,end,opts);
    for(const event of ['pointerleave','lostpointercapture'])button.addEventListener(event,end,{signal:controller.signal});
    for(const event of ['pagehide','pcp-interrupt200'])window.addEventListener(event,cancel,opts);
    window.addEventListener('storage',ev=>{if(!ev.key||ev.key==='gachamon-save-v1')cancel()},opts);
    window.addEventListener('pointermove',ev=>{
      if(ev.pointerId!==id)return;
      // Explicit pointer capture suppresses pointerleave on mouse drags.
      const b=button.getBoundingClientRect();
      if(!ev.buttons||ev.clientX<b.left||ev.clientX>b.right||ev.clientY<b.top||ev.clientY>b.bottom)cancel();
    },opts);
    if(e.pointerType!=='mouse'&&performance.now()-view.lastUp<700){
      // A second touch within 700 ms would consume one and never repeat.
      // Deliver exactly ONE down to the native handler with the same pointer
      // id. No click, extra dose, timer or synthetic release/re-press loop.
      e.preventDefault();e.stopImmediatePropagation();
      button.dispatchEvent(new PointerEvent('pointerdown',{pointerId:id,pointerType:'mouse',isPrimary:true,
        button:0,buttons:e.buttons,clientX:e.clientX,clientY:e.clientY,cancelable:true}));
    }
  }
  const modalObs=new window.MutationObserver(()=>{
    if(active?.box.isConnected&&active.candiesEl.isConnected&&active.action.isConnected)return;
    syncModal();
  });
  const rootObs=new window.MutationObserver(syncModal);
  const cardObs=new window.MutationObserver(muts=>{
    if(!active)return;
    if(!active.box.isConnected||!active.candiesEl.isConnected){syncModal();return}
    const h=active.hold;
    if(h&&(!h.button.isConnected||h.target!==target440(active.card)))stopHold(active);
    if(active.hold)return;
    if(muts.some(m=>m.target.closest?.('.evo-chain')&&!m.target.closest('[data-pcp="family34"]')))active.familySnap=null;
    if(muts.every(m=>active.box.contains(m.target)||m.target.closest?.('[data-pcp="family34"]')||(m.type==="childList"&&[...m.addedNodes,...m.removedNodes].every(n=>n.dataset?.pcp==="family34"))))return;
    scheduleRefresh();
  });
  function scheduleRefresh(){
    if(rafId||!active||active.hold)return;
    rafId=window.requestAnimationFrame(()=>{rafId=0;refresh()});
  }
  function parseLiveXp(txt){
    if(!txt||!txt.includes('/'))return null;
    const parts=txt.split('/');
    const left=parts[0].replace(/[\s,\u00a0\u202f]/g,'').match(/\d+/);
    const right=parts[1].replace(/[\s,\u00a0\u202f]/g,'').match(/\d+/);
    return left?{xp:Number(left[0]),max:right?Number(right[0]):null}:null;
  }
  function ensureData(){
    if(dataPack)return Promise.resolve(dataPack);
    if(!loading){
      loading=Promise.all([loadDataOnce('live'),loadDataOnce('species'),loadDataOnce('xp')])
        .then(([live,species,xp])=>{dataPack={live,species,xp};return dataPack})
        .catch(err=>{loading=null;throw err});
    }
    return loading;
  }
  function refresh(){
    const view=active;
    if(pureAFK||!view||view.hold||!view.box.isConnected||paused||dead())return;
    try{paint185(view)}catch(error){
      view.action.disabled=true;
      view.job?.controller.abort();view.job=null;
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

  function line503(rank){
    return reserve429.mode==='yellow'?calc.YELLOW[rank]:rank<2?null:calc.RED[rank];
  }
  function finish503(view,message=''){
    if(!view)return;
    view.job?.controller.abort();
    view.job=null;
    view.message=message;
    if(view===active)scheduleRefresh();
  }
  function paint185(view){
    const {card,box,action}=view,snap=profileSnapshot185(view);
    const rank=RANKS[card.querySelector('.dc-hero .rk-n')?.textContent.trim()]||0;
    const level=Number(card.querySelector('.dc-facts .lvl')?.textContent.match(/\d+/)?.[0]);
    const line=line503(rank),label=reserve429.mode==='yellow'?'黄线':'红线';
    const head=label+' '+(line??100)+' 级';
    if(box.textContent!==head)box.textContent=head;
    box.style.color=reserve429.mode==='yellow'?'#ffe18c':'#ffabab';
    if(snap&&view.familySnap!==snap){
      familyDex34(card,snap);view.familySnap=snap;
    }
    if(snap&&!view.owner){
      view.owner=PCP.ugOwner(snap);
      view.identity=target440(card);
      const id=Number(card.querySelector('.dc-hero img.art')?.getAttribute('src')?.match(/\/(\d+)\.(?:gif|png|webp)/)?.[1]);
      const uid=card.dataset.uid||careUid(card),shiny=!!card.querySelector('.dc-head .shiny-mk');
      const matches=snap.mons.filter(m=>(!uid||String(m.u)===String(uid))&&m.i===id&&!!m.s===shiny&&m.r===rank);
      view.member=matches.length===1?matches[0]:null;
    }
    const full=level===100,rankBtn=card.querySelector('.rk-btn');
    const text=view.job?'取消':full?(rank===5?'满级':'升阶'):view.message||'一键';
    if(action.textContent!==text)action.textContent=text;
    const disabled=!view.job&&(!view.owner||!view.member||!snap||!dataPack||!level||
      view.identity!==target440(card)||view.owner!==PCP.ugOwner(snap)||reserve429.owner!==view.owner||
      !!card.querySelector('.dc-tag.away')||(full?rank===5||!rankBtn||rankBtn.disabled||rankBtn.hidden:!line));
    if(action.disabled!==disabled)action.disabled=disabled;
    action.title=full?(rankBtn?.title||text):'按最大用糖顺序喂至'+label+'，勾选神奇糖时再用未预留部分';
  }
  // Native useItem updates the save and counters synchronously. An ambiguous
  // member, missing receipt or unrelated state change ends this run, never retry.
  function read503(view,rules){
    const {card,member:m,owner}=view;
    if(!m||!owner||active!==view||paused||pureAFK||dead()||document.hidden||view.hold||
       !card.isConnected||!view.action.isConnected||!card.closest('#modal-root.open:not([hidden])')||
       target440(card)!==view.identity||reserve429.owner!==owner||card.querySelector('.dc-tag.away'))return;
    const raw=rawSave(),s=raw&&raw===view.job?.raw?view.job.save:PCP.unpack(JSON.parse(raw));
    const mon=s?.mons?.find(a=>String(a.uid)===String(m.u));
    if(!mon||mon.id!==m.i||!!mon.shiny!==!!m.s||(mon.rank||0)!==m.r||
       PCP.ugOwner({seed:s.trainer})!==owner)return;
    if(view.job){view.job.raw=raw;view.job.save=s}
    const l=mon.level,x=mon.xp||0;
    // The native level label trails the XP bar during level-up animations.
    const xp=parseLiveXp(card.querySelector('.xpbar > span')?.textContent);
    if(!rules&&l!==Number(card.querySelector('.dc-facts .lvl')?.textContent.match(/\d+/)?.[0]))return;
    if(l<100&&(xp?.xp!==x||rules&&xp.max!==calc.candyXpTo({l,x:0,r:m.r},l+1,rules)))return;
    const stock={},buttons={};
    for(const [id,k] of Object.entries(CANDY_MAP)){
      const b=view.candiesEl.querySelector('button.dc-candy:has(> img[src*="'+id+'"])');
      const n=s.items?.[id]??0;
      if(!b||!Number.isSafeInteger(n)||n<0)return;
      const count=b.querySelector('i')?.textContent.trim();
      const shown=n>=1e9?+(n/1e9).toFixed(1)+'Md':n>=1e6?+(n/1e6).toFixed(1)+'M':n>=1e3?+(n/1e3).toFixed(1)+'k':String(n);
      if(count!==shown)return;
      stock[k]=n;buttons[k]=b;
    }
    const state=JSON.stringify([s.team,s.travelTo,s.adv?.unlocked,s.adv?.badges,s.linkSide,s.candyBig,s.candyRare,mon.where,mon.region]);
    return {s,cur:{l,x,r:m.r},stock,buttons,state};
  }
  function doses503(input,line,rules){
    const {s,stock,cur}=input;
    let gap=cur.l>=line?0:calc.candyXpTo(cur,line,rules);
    const doses=[];
    for(const k of s.candyBig?['big','xl','m','s']:['s','m','xl','big']){
      if(gap<=0)break;
      const n=Math.min(stock[k],Math.ceil(gap/rules.amount[k]));
      if(n)doses.push({k,n});
      gap-=n*rules.amount[k];
    }
    const rare=Math.max(0,stock.rare-reserve429.n);
    if(gap<=0&&s.candyRare&&rare)doses.push({k:'rare',n:rare});
    return doses;
  }
  async function run503(view){
    if(view.job){finish503(view);return}
    const controller=new AbortController(),job={controller},opts={signal:controller.signal,capture:true};
    view.job=job;
    const stop=()=>view.job===job&&finish503(view,'重试');
    try{
      for(const event of ['pagehide','blur','storage','pcp-interrupt200','pcp-candy-settings'])window.addEventListener(event,stop,opts);
      document.addEventListener('visibilitychange',stop,opts);
      window.addEventListener('pointerdown',e=>{if(!view.action.contains(e.target))stop()},opts);
      window.addEventListener('keydown',e=>{if(e.key==='Escape')stop()},opts);
      const owner=view.owner,key='pcpReserve429-'+owner,mode='pcpCandyMode441-'+owner;
      const settings=await stGet([key,mode]);
      if(view.job!==job)return;
      if(owner!==reserve429.owner||(+settings[key]||0)!==reserve429.n||
         (settings[mode]==='yellow'?'yellow':'red')!==reserve429.mode)return stop();
      const start=read503(view);
      if(!start)return stop();
      const {cur,stock,state,buttons}=start;
      if(cur.l===100){
        const rank=view.card.querySelector('.rk-btn');
        finish503(view);
        if(cur.r<5&&rank&&!rank.disabled&&!rank.hidden&&rank.getClientRects().length)rank.click();
        return;
      }
      const snap=PCP.slim(start.s,{}),rules=calc.candyRules(snap,dataPack),line=line503(cur.r);
      if(!line||rules?.cap!==100||!snap.mons.some(m=>m.u===view.member.u&&m.w==='box'))return stop();
      const doses=doses503(start,line,rules);
      if(!doses.length)return finish503(view,'暂无');
      view.message='';paint185(view);
      const matches=r=>r&&r.state===state&&r.cur.l===cur.l&&r.cur.x===cur.x&&
        Object.keys(stock).every(k=>stock[k]===r.stock[k]&&buttons[k]===r.buttons[k]);
      for(const dose of doses){
        const {k}=dose;
        while(dose.n--&&cur.l<100){
          if(view.job!==job)return;
          const b=buttons[k];
          if(!matches(read503(view,rules))||b.disabled||b.hidden||!b.getClientRects().length||
             stock[k]<=(k==='rare'?reserve429.n:0)||k==='rare'&&cur.l<line)return stop();
          if(!calc.feedCandy(cur,k,rules))return stop();
          stock[k]--;
          b.click();
          if(!matches(read503(view,rules)))return stop();
          if(cur.l<100)await new Promise(resolve=>setTimeout(resolve,k==='rare'?145:60));
        }
      }
      if(view.job===job)finish503(view);
    }catch(_){stop()}
  }
  function detach(){
    finish503(active);active?.action.remove();
    stopHold(active);
    active?.candiesEl.removeEventListener('pointerdown',startHold,true);
    active?.card.closest('.mon-modal')?.style.removeProperty('--pcp-feed-height');
    active?.candiesEl.style.removeProperty('grid-template-columns');
    if(rafId){window.cancelAnimationFrame(rafId);rafId=0}
    cardObs.disconnect();
    active?.box.remove();
    active=null;
  }
  function syncModal(){
    if(dead()||paused||pureAFK){modalObs.disconnect();rootObs.disconnect();detach();return}
    const root=document.getElementById('modal-root');
    const card=root?.classList.contains('open')&&!root.hidden&&root.querySelector('.mon-modal .mon-card');
    if(!card){detach();return}
    if(active?.card===card&&active.box.isConnected&&active.candiesEl.isConnected&&active.action.isConnected)return;
    detach();
    const xpSec=card.querySelector('.dc-sec.dc-xp');
    const candiesEl=xpSec?.querySelector('.dc-candies');
    if(!xpSec||!candiesEl)return;
    const box=document.createElement('div');
    box.dataset.pcp='candy-green';
    box.style.cssText='flex:none;padding:2px 4px;font-size:12px;font-weight:700;white-space:nowrap;pointer-events:none';
    const head=card.querySelector('.dc-head'),name=head?.querySelector('h2');
    if(!name)return;

    name.after(box);
    const action=document.createElement('button');
    action.type='button';action.dataset.pcp='feed503';action.disabled=true;
    action.style.cssText='grid-column:7;min-width:0;padding:0;border-radius:8px;font-size:12px;font-weight:700;color:var(--text);background:var(--panel-2);border:1px solid var(--line);touch-action:manipulation';
    candiesEl.append(action);
    style95();
    if(!document.getElementById('pcp-feed503-style')){
      const style=document.createElement('style');style.id='pcp-feed503-style';
      style.textContent='.mon-card .dc-candies:has(>[data-pcp=feed503]){grid-template-columns:repeat(7,minmax(0,1fr))}.mon-card .dc-head:has(>[data-pcp=candy-green]) h2{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.mon-card .dc-candies:has(>[data-pcp=feed503]) .dc-candy{min-width:0}.mon-card .dc-candies:has(>[data-pcp=feed503]) .dc-candy>img{max-width:100%;object-fit:contain}.mon-card [data-pcp=feed503]:disabled{opacity:.55}';
      document.head.append(style);
    }
    const view=active={card,xpSec,candiesEl,box,action};
    action.onclick=e=>{if(e.isTrusted&&view===active&&!action.disabled)run503(view)};
    candiesEl.addEventListener('pointerdown',startHold,true);
    cardObs.observe(card,{childList:true,characterData:true,subtree:true,attributes:true,attributeFilter:['src','class','data-evo','data-uid','disabled']});
    
    refresh();
    ensureData().then(()=>{if(active?.box===box)refresh()}).catch(()=>{
      if(active?.box===box)box.textContent='暂不可用';
    });
  }
  function bind(){
    modalObs.disconnect();rootObs.disconnect();if(pureAFK){detach();return}
    const root=document.getElementById('modal-root');
    if(!root&&!paused&&!pureAFK&&!dead()){
      const wait=new window.MutationObserver(()=>{
        if(dead()||paused||document.getElementById('modal-root')){wait.disconnect();bind()}
      });
      wait.observe(document.body,{childList:true,subtree:true});
      return;
    }
    if(root&&!paused&&!pureAFK&&!dead()){
      modalObs.observe(root,{childList:true,subtree:true});
      rootObs.observe(root,{attributes:true,attributeFilter:['class','hidden']});
    }
    syncModal();
  }
  onWin('pcp-pause',bind);onWin('pcp-afk',bind);
  onWin('pcp-candy-settings',()=>{stopHold(active);scheduleRefresh()});
  onWin('pcp-save-ready',()=>{
    if(active?.owner&&PCP.ugOwner(saveSnapshot)!==active.owner){stopHold(active);finish503(active)}
    if(active?.hold&&active.member){
      const m=active.member,current=saveSnapshot?.mons?.find(mon=>mon.u===m.u);
      if(!current||current.r!==m.r||current.i!==m.i||current.s!==m.s||current.w!==m.w)stopHold(active);
    }
    scheduleRefresh();
  });
  bind();
})();
loadDataOnce('wild').then(data=>{
  if(dead())return;
  const refresh=PCP.pichu.mount(()=>saveSnapshot,data.key,dead,()=>{
    const raw=rawSave();
    if(!raw||raw===saveRaw&&saveApplied===saveSequence)return saveSnapshot;
    try{return eggSource422(PCP.slim(JSON.parse(raw),{}))}catch{return saveSnapshot}
  });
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

function open(force){if(Date.now()-(window.__pcpTlAt||0)<1300)return;if(saving110())setAFK(false);/* 0.4.18：刚点了缩小/关闭的 1.3 秒内任何入口都不准重新打开（防点击穿透） */if(fr&&!fr.isConnected)fr=null;if(paused){try{setPaused(false)}catch(_){}}try{col=false;if(PREF.ball){PREF.ball=false;stSet({pcpPref:{...PREF}})}hideBall()}catch(_){}/* 0.4.9: paused -> auto resume, then open panel */if(!force&&Date.now()<(window.__pcpResettingUntil||0))return;if(fr){if(col)expand();try{if(window.__pcpOpenJump){const j=window.__pcpOpenJump;window.__pcpOpenJump='';setTimeout(()=>{try{fr.contentWindow&&fr.contentWindow.postMessage({pcp:'jump',to:j},'*')}catch(_){}},400)}}catch(_){}return}try{setPanelActive(true)}catch(_){}col=false;try{read('点了规划')}catch(_){}fr=document.createElement('iframe');fr.setAttribute('data-pcp','panel');const jmp=window.__pcpOpenJump?('&jump='+encodeURIComponent(window.__pcpOpenJump)):'';window.__pcpOpenJump='';const query403='?embed=1&tk='+PCP_TK+'&v='+encodeURIComponent(B.runtime.getManifest().version)+jmp;
if(B.runtime.openPlanner403)B.runtime.openPlanner403(fr,query403);else fr.src=B.runtime.getURL('planner.html')+query403;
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

  }else{obsEach('resume');PERF.until=0;startScheduler()}
  invalidateSave();saveSnapshot=null;saveObject=null;
  paintAFK();window.dispatchEvent(new CustomEvent('pcp-afk',{detail:on}));
  if(!paused)offerSave('mode',true);
  window.__pcpBarRefresh?.();
  if(!pureAFK){try{window.__pcpFarmTick&&window.__pcpFarmTick()}catch(_){}for(const f of MEMSUB)try{f({pcpSnap:true,pcpRem:true})}catch(_){}try{window.__pcpBarRefresh&&window.__pcpBarRefresh();window.__pcpRouteReady&&window.__pcpRouteReady()}catch(_){}}}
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
Promise.all([loadDataOnce('wild'),loadDataOnce('species'),loadDataOnce('capture').catch(()=>null),loadDataOnce('evo').catch(()=>null)]).then(([w,sp,rates,evo])=>{huntRates=rates;huntEvo=evo;wildData=w;wildSpecies=sp;wlChMap=null;wlLastTickSig='';wlHandoffSig='';if(wildLockQueue&&wildLockQueue.items.length){wildLockQueue=PCP.wildLockQueueNormalize(wildLockQueue,wildData,saveSnapshot);wildLock=PCP.wildLockQueueActive(wildLockQueue);syncWatch();if(wildLock)wildLockTick()}else if(wildLock){wildLockQueue=PCP.wildLockQueueNormalize(null,wildData,saveSnapshot,wildLock);wildLock=PCP.wildLockQueueActive(wildLockQueue);syncWatch();if(wildLock)wildLockTick()};huntTick()}).catch(()=>{});
const rawSleep=ms=>new Promise(r=>window.setTimeout(r,ms));
function syncWildLockToPanel(msgOverride){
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
}).catch(()=>{}).finally(()=>{queueReady=true;huntTick()});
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
    idleQueue416?.changed();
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
    const seed=cached?saveSnapshot.seed:(state.trainer&&(state.trainer.since!=null||state.trainer.id!=null)?{since:state.trainer.since??'',id:state.trainer.id??''}:null);
    return {n,rw,battleShiny:!!rst?.battleShiny,rst,seed,raw};
  }catch(_){return null}
}
const wlShown=e=>{if(!e||!e.isConnected)return false;try{const r=e.getBoundingClientRect();if(r.width>0&&r.height>0){const cs=getComputedStyle(e);return cs.visibility!=='hidden'&&cs.display!=='none'&&+cs.opacity>0.05}}catch(_){}return !e.hidden&&e.style?.display!=='none'};
async function wlWaitDom(fn,maxMs=2200,gapMs=35){
  const t0=Date.now();
  for(;;){
    if(AUTO.who==='hunt'&&control20.huntBlocked())return null;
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
  let result;
  try{
    result=await selectChapter108(targetCi,targetReg,actionKind,valid,park,zone87,team88,request);
    return result;
  }finally{request?.finish(result?.ok)}
}
async function selectChapter108(targetCi,targetReg,actionKind,guardFn,park,zone87,team88,request){
  const ov=await dismissBlockingOverlays(guardFn);if(ov.blocked)return {ok:false,aborted:!guardFn(),msg:ov.why};
  const ready=()=>!dead()&&!paused&&!document.hidden&&!conflict103()&&(!guardFn||guardFn());
  if(!ready())return {ok:false,aborted:true};
  if(!document.querySelector('#screen-map.active')){
    // Compact mobile layouts can expose only the chapter header.
    const tabs=[...document.querySelectorAll('[data-screen="map"],#chapter-btn')].filter(e=>!e.disabled&&!e.classList.contains('locked'));
    const tab=tabs.find(e=>e.id!=='chapter-btn'&&e.getClientRects().length&&wlShown(e))||tabs.find(e=>e.id==='chapter-btn')||tabs[0];
    if(!tab)return {ok:false,msg:'找不到游戏「进度」按钮'};
    tab.click();
    const readyMap=()=>!ready()||document.querySelector('#screen-map.active .mp-row[data-ch], #screen-map.active .rg.open[data-rg]');
    let opened=await wlWaitDom(readyMap,2200);
    if(!ready())return {ok:false,aborted:true};
    if(!opened&&!document.querySelector('#screen-map.active')&&ready()){
      const other=tabs.find(e=>e!==tab&&e.isConnected&&wlShown(e));
      if(other){other.click();opened=await wlWaitDom(readyMap,2200)}
      if(!ready())return {ok:false,aborted:true};
    }
    if(!opened)return {ok:false,msg:'游戏「进度」页未打开'};
  }
  if(!ready())return {ok:false,aborted:true};
  const rowKey=park?'L':targetCi,region=park?'kanto':targetReg;
  if(!/^[a-z0-9_-]+$/i.test(region||'')||!Number.isInteger(targetCi))return {ok:false,msg:'目标地区或章节无效'};
  const area='#screen-map.active .rg.open[data-rg="'+region+'"]';
  const visible=selector=>Array.from(document.querySelectorAll(selector)).find(el=>el.isConnected&&el.getClientRects().length&&!el.disabled&&wlShown(el));
  const regionReady=()=>visible(area+'.active');
  const regBtn=await wlWaitDom(()=>!ready()||visible(area),1200);
  if(!ready()||regBtn===true)return {ok:false,aborted:true};
  if(!regBtn)return {ok:false,msg:'目标地区未开放或任务已变更'};
  if(!regionReady())regBtn.click();
  const findRow=()=>regionReady()&&visible('#screen-map.active .mp-row[data-ch="'+rowKey+'"]');
  const row=await wlWaitDom(()=>!ready()||findRow(),1900);
  if(!ready()||!regionReady()||row===true)return {ok:false,aborted:true};
  if(!row)return {ok:false,msg:'进度页找不到目标章节'};
  if(row!==findRow()||!ready())return {ok:false,aborted:true};
  try{row.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'})}catch(_){}
  const zone105=()=>visible('#screen-map.active .mp-go[data-zone="'+zone87+'"]:not([disabled])');
  const selected105=()=>regionReady()&&visible('#screen-map.active .mp-row.sel[data-ch="'+rowKey+'"]');
  const openChapter180=()=>visible('#screen-map.active [data-ch-tab="chapter"], #screen-map.active .mp-restart[data-restart="'+targetCi+'"], #screen-map.active .mp-go[data-go="'+rowKey+'"]');
  if(!selected105()||!(actionKind==='mega87'?zone105():openChapter180()))row.click();
  if(!await wlWaitDom(()=>!ready()||selected105()&&(
      visible('#screen-map.active [data-ch-tab="chapter"], #screen-map.active .mp-restart[data-restart="'+targetCi+'"], #screen-map.active .mp-go[data-go="'+rowKey+'"]')||
      actionKind==='mega87'&&(zone105()||visible('#screen-map.active [data-ch-tab="raid"]'))),1500))
    return {ok:false,msg:'未确认目标章详情，稍后重试'};
  if(!regionReady()||!ready())return {ok:false,aborted:true};
  if(actionKind==='mega87'){
    const raidTab=visible('#screen-map.active [data-ch-tab="raid"]');
    if(raidTab&&!raidTab.classList.contains('on'))raidTab.click();
    const zoneBtn=await wlWaitDom(()=>!ready()||selected105()&&zone105(),1800);
    if(!ready()||zoneBtn===true)return {ok:false,aborted:true};
    if(!zoneBtn||!zoneBtn.getClientRects().length)return {ok:false,msg:'游戏未开放这场团战，已停止'};
    if(!team88||!fillRaid88||!guardFn())return {ok:false,msg:'未确认推荐队伍'};
    const matches=await fillRaid88(zone87,team88,guardFn);
    if(!await wlWaitDom(()=>!ready()||guardFn()&&matches(),4500,125))throw Error('换队后未确认出战名单');
    if(!ready())return {ok:false,aborted:true};
    const button=await wlWaitDom(()=>!ready()||selected105()&&zone105(),1200);
    if(!ready()||button===true)return {ok:false,aborted:true};
    if(!button||!button.isConnected||!button.getClientRects().length)return {ok:false,msg:'游戏未显示对应团战入口，稍后重试'};
    if(!selected105()||!ready()||button!==zone105()||!guardFn('final')||!matches())return {ok:false,aborted:true};
    request?.sent();button.click();return {ok:true};
  }
  const chapterTab=visible('#screen-map.active [data-ch-tab="chapter"]');
  if(chapterTab&&!chapterTab.classList.contains('on')){
    chapterTab.click();
    await wlWaitDom(()=>!ready()||document.querySelector('#screen-map.active .mp-restart[data-restart="'+targetCi+'"], #screen-map.active .mp-go[data-go="'+rowKey+'"]'),1000);
    if(!ready())return {ok:false,aborted:true};
  }
  const btnSel=actionKind==='restart'
    ? '#screen-map.active .mp-restart[data-restart="'+targetCi+'"]'
    : '#screen-map.active .mp-go[data-go="'+rowKey+'"]:not([disabled])';
  const button=await wlWaitDom(()=>!ready()||regionReady()&&visible(btnSel),1600);
  if(!ready()||button===true)return {ok:false,aborted:true};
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
    wildLock.uid===lock.uid&&wildLock.at===lock.at&&wildLock.id===lock.id&&wildLock.formId===lock.formId&&wildLock.normal506===lock.normal506&&
    wildLock.ci===lock.ci&&wildLock.reg===lock.reg&&wildLock.nm===lock.nm&&wildLock.part===lock.part;
  const reachable=()=>stillSelected20()&&Number.isInteger(saveSnapshot?.story?.unlocked)&&lock.ci<=saveSnapshot.story.unlocked;
  if(!reachable())return;
  if(wildNav||wildPending84||Date.now()-wildLast<900)return;
  const inAct0=!!(saveSnapshot?.rst?.why||saveSnapshot?.story?.activity);
  const trip=typeof captureStart441==='function'?captureStart441(saveSnapshot,lock.ci):null;
  const epoch0=typeof captureEpoch441==='number'?captureEpoch441:0;
  const manualLive=()=>trip?captureLive441(trip):(typeof captureEpoch441!=='number'||captureEpoch441===epoch0)&&
    !document.querySelector?.('html.sleeping,.sleep-fx')&&!globalThis.__pcpCasinoHold164?.('wild');
  if(!trip&&!inAct0&&!manualLive())return;
  // 先暂停自动重置等冲突功能，避免争抢进度页
  try{window.__pcpPauseARForWildLock&&window.__pcpPauseARForWildLock(lock.normal506?'普通目标接近，已暂停自动重置':'⚡ 野生异色临点接管，已暂停自动重置')}catch(_){}
  let gotLock=autoTake('wild',12000);
  if(!gotLock){
    wildPending84=true;
    noteLockTrail(lock,saveSnapshot,'等待释放 · '+(AUTO.who==='ug-dispatch'?'地下派队':AUTO.who),Date.now(),'busy');
    try{for(let i=0;i<25&&!gotLock;i++){await rawSleep(100);if(dead()||paused||document.hidden||!stillSelected20()||!manualLive())return;gotLock=autoTake('wild',12000)}}finally{wildPending84=false}
  }
  if(!gotLock){noteLockTrail(lock,saveSnapshot,'等待其他自动操作释放',Date.now(),'busy');syncWildLockToPanel('等上一次自动操作点完再切');return}
  wildNav=true;wildLast=Date.now();
  let retry501=false;
  try{
    const S0=saveSnapshot;if(!S0||!S0.rst)return;
    const n0=S0.wildN,rb=S0.rst;
    const inActivity=!!rb.why;
    if(lock.normal506&&(inActivity||rb.battleShiny||rb.raidBattle||S0.story?.activity))return;
    const inTowerOrLeague=!!(saveObject?.adv?.tower||saveObject?.adv?.league||rb.why==='对战塔'||rb.why==='精英联盟');
    const needPivot=inTowerOrLeague&&rb.ch===lock.ci;
    let pivoted=false,pivotCi=null,clickRaw='';
    const sameSeed=cur=>!S0.seed||(cur?.seed?.id===S0.seed.id&&cur?.seed?.since===S0.seed.since);
    const safe=(stage)=>{
      if(!control20.valid(gotLock)||!manualLive()||!reachable()||dead()||paused||document.hidden||!stillSelected20()||
        wildLock.at!==lock.at||wildLock.ci!==ch.i||wildLock.reg!==ch.reg||wildLock.nm!==lock.nm||
        wildLock.part!==lock.part||wildLock.id!==lock.id||wildLock.formId!==lock.formId||
        saveSnapshot?.seed?.id!==S0.seed?.id||saveSnapshot?.seed?.since!==S0.seed?.since)return false;
      if(stage==='final'){
        const live=readRawWildLive();
        if(!live||!sameSeed(live)||live.battleShiny)return false;
        if(lock.normal506&&(live.rst?.why||live.rst?.raidBattle||live.n>lock.at))return false;
        if(lock.requireCatch505){
          // Last check uses the same native save that will authorize the click.
          if(!huntRates||live.n>lock.at&&!(live.rw&&live.n===lock.at+1))return false;
          const last=live.raw===saveRaw&&saveApplied===saveSequence&&!saveSnapshot.lockOnly?saveSnapshot:PCP.slim(JSON.parse(live.raw));
          const stopped=PCP.wildPreflight505(lock,last,wildData,wildSpecies,huntRates,Date.now());
          if(stopped||localStorage.getItem('gachamon-save-v1')!==live.raw){
            noteLockTrail(lock,saveSnapshot,stopped||'确认前存档已变化',Date.now(),'drift');
            return false;
          }
        }
        if(wildLockDrift(lock,ch)){
          noteLockTrail(lock,saveSnapshot,'确认切图时目标物种已变化',Date.now(),'drift');
          return false;
        }
        if(!inActivity&&!pivoted){
          if(live.rst?.ch!==rb.ch||live.rst?.why||live.n<n0)return false;
          const current=PCP.wildLockGuide(lock,{wildN:live.n,rst:live.rst},ch,Date.now());
          if(current?.state!==kind)return false;
        }else if(pivoted){
          if(live.rst?.ch!==pivotCi||live.rst?.why)return false;
          const current=PCP.wildLockGuide(lock,{wildN:live.n,rst:live.rst},ch,Date.now());
          if(current?.state!=='switch')return false;
        }else{
          const current=PCP.wildLockGuide(lock,{wildN:live.n,rst:live.rst},ch,Date.now());
          if(live.rst?.why){
            const effNow=lock.at-live.n+1+(live.rw?1:0);
            if(current?.state!=='activity'||!current.inWindow||effNow<current.min||(Number.isInteger(current.max)&&effNow>current.max))return false;
          }else if(current?.state!=='switch')return false;
        }
        clickRaw=live.raw||'';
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
      const pRes=await wlClickMapChapter(alt.i,alt.reg,'switch',()=>safe(),false,null,null,rb.ch);
      if(!pRes.ok){syncWildLockToPanel(pRes.msg||'退出当前活动失败，稍后重试');return}
      await wlWaitDom(()=>{
        if(document.hidden||!stillSelected20()||!control20.valid(gotLock)||!manualLive())return true;
        const cur=readRawWildLive();
        return !sameSeed(cur)||(cur?.rst?.ch===alt.i&&!cur.rst.why);
      },1800,75);
      const pLive=readRawWildLive();
      const pOk=!!(sameSeed(pLive)&&pLive?.rst?.ch===alt.i&&!pLive.rst.why);
      window.__pcpFlow108?.resolveWild501?.(alt.i,'switch',pLive?.seed,pOk);
      if(!pOk||!safe())return;
      pivoted=true;pivotCi=alt.i;
    }
    const actionKind=inActivity||pivoted?'switch':kind;
    noteLockTrail(lock,S0,'尝试切入 '+ch.label,Date.now(),'try');
    const res=await wlClickMapChapter(lock.ci,ch.reg,actionKind,stage=>safe(stage),false,null,null,pivoted?pivotCi:inActivity?-1:rb.ch);
    if(!stillSelected20()||!control20.valid(gotLock)||!manualLive())return;
    if(!res.ok){
      noteLockTrail(lock,saveSnapshot,res.msg||'战斗、计数或任务状态变化，未切图',Date.now(),res.aborted?'changed':'blocked');
      if(res.aborted){wildLast=0;wlLastTickSig='';try{offerSave('wild-recheck',true)}catch(_){}}
      else syncWildLockToPanel(res.msg||'切入目标章节失败，稍后重试');
      return;
    }
    noteLockTrail(lock,S0,'已点击，等待核对章节',Date.now(),'click');
    const targetAligned=cur=>{
      if(!cur?.rst||!sameSeed(cur)||cur.rst.ch!==lock.ci||cur.rst.why)return false;
      if(actionKind==='restart'&&!(cur.rst.node<rb.node||(clickRaw&&cur.raw!==clickRaw)))return false;
      const g=PCP.wildLockGuide(lock,{wildN:cur.n,rst:cur.rst},ch,Date.now());
      return g?.state==='continue'||g?.state==='done';
    };
    await wlWaitDom(()=>{
      if(document.hidden||!stillSelected20()||!control20.valid(gotLock)||!manualLive())return true;
      const current=readRawWildLive();
      return !sameSeed(current)||current?.battleShiny||targetAligned(current);
    },1800,85);
    if(dead()||paused||document.hidden||window.__pcpFlow108?.blocked()||!stillSelected20()||!control20.valid(gotLock)||!manualLive())return;
    const live=readRawWildLive();
    if(!sameSeed(live))return;
    const arrived=targetAligned(live);
    window.__pcpFlow108?.resolveWild501?.(lock.ci,actionKind,live?.seed,arrived);
    if(arrived&&trip)captureTrip441=trip;
    const observation=live?.rst?{...S0,wildN:live.n,rst:live.rst}:S0;
    noteLockTrail(lock,observation,arrived?'存档已确认目标段':'尚未确认目标段，等待重检',Date.now(),arrived?'arrived':'unconfirmed');
    if(arrived&&manualLive()&&document.querySelector('#screen-map.active')){
      const advTab=document.querySelector('#tabs [data-screen="adventure"]:not(.locked)')||document.querySelector('[data-screen="adventure"]:not(.locked)');
      if(advTab)advTab.click();
    }
    if(arrived)wildLast=Date.now();
    else {wildLast=0;wlLastTickSig='';retry501=true}

    try{offerSave('wild-takeover',true)}catch(_){}
    syncWildLockToPanel(arrived?'⚡ 已确认目标段 '+ch.label+'第 '+lock.part+' 段':'未确认到达目标段，重新核对中');
  }finally{wildNav=false;autoFree('wild',gotLock);if(wildLock&&!dead()&&!paused&&!document.hidden&&(!stillSelected20()||retry501))window.setTimeout(()=>{try{wildLockTick()}catch(_){}},50)}
}
// 0.4.24（POK-17）+ 0.4.26 修复：从 saveSnapshot 读取 dexHere/roam/linkSide/buffs（原 0.4.25 误读 saveObject.dex 恒为空）
function wildLockSpeciesAt(lock,ch,t){try{const S=saveSnapshot,raw=saveObject;const seed=(S&&S.seed)||(raw&&raw.trainer);if(!seed||!wildData||!PCP.wildBuffCtx)return null;const routes=ch.routes||[];const rt=(Number.isInteger(lock.part)&&lock.part>=1&&routes[lock.part-1]&&routes[lock.part-1].nm===lock.nm)?routes[lock.part-1]:routes.find(r=>r.nm===lock.nm);if(!rt)return null;
  const R=PCP.mkRoll(wildData.key,seed.since,seed.id);const ph=PCP.wildPhaseAt(t,S?.story?.unlocked);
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
  const a=s.rst||{},ar=window.__pcpAutoResetState?.();
  const ordinary=a.wildBattle!==false&&!a.why&&(!a.battleKind||a.battleKind==='wild');
  if(s.wildN===lock.at&&(!a.battle||a.battleWk!==lock.at)&&steps.some(x=>x.battle===lock.at&&x.shiny))steps.length=0;
  const last=steps.slice(-4).reverse().find(x=>x.event===event);
  if(last?.text===text&&last.n===s.wildN&&last.ch===a.ch&&last.node===a.node&&last.event===event&&last.predicted===predicted&&last.battle===(ordinary?a.battleWk:null)&&last.enemy===(ordinary?a.battleEnemyId:null)&&last.shiny===!!(ordinary&&a.battleShiny)&&last.reset===!!ar?.on)return;
  steps.push({event,text:String(text).slice(0,96),when:now,n:s.wildN,ch:a.ch,node:a.node,
    battle:ordinary?a.battleWk:null,enemy:ordinary?a.battleEnemyId:null,shiny:!!(ordinary&&a.battleShiny),reset:!!ar?.on,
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
  const rows=[],multi=(res.settled?.length||0)+(res.settledLater?.length||0)+(res.missed?.length||0)>1;
  // Collect multiple simultaneous results in one pass over the box.
  const prior=res.receipts?.source===s.mons?res.receipts?.byAt:null;
  const held=prior||(multi?new Map():null);
  if(held&&!prior)for(const m of s.mons||[])if(m?.s&&!m.o&&!m.ot&&Number.isSafeInteger(m.wk)&&!held.has(m.wk))held.set(m.wk,m);
  function add(item,status,reason){
    if(!item||item.at==null||item.seed&&item.seed!==s.seed.since+':'+s.seed.id)return;
    const at=+item.at,id=+(item.formId||item.id);
    if(!Number.isInteger(at)||at<0||!Number.isInteger(id)||id<=0)return;
    const actual=item.normal506?PCP.ordinaryRecord506(s,at,item):held?held.get(at):s.mons?.find(m=>m?.s&&!m.o&&!m.ot&&m.wk===at);
    const caught=actual&&+actual.i===id;
    const steps=typeof lockTrail!=='undefined'&&lockTrail?.key===PCP.ugOwner(s)+'|'+item.uid+'|'+item.at?lockTrail.steps.slice():[];
    const observed=s.rst?.battleWk===at&&!!s.rst.battleShiny===!item.normal506&&!s.rst.why&&s.rst.wildBattle!==false&&(!s.rst.battleKind||s.rst.battleKind==='wild')?s.rst:null;
    const seen=item.seenBattleAt>0&&item.seenEnemy>0?item:null;
    const encounter=observed||steps.slice().reverse().find(x=>x.battle===at&&!!x.shiny===!item.normal506&&(!seen||x.when>=seen.seenBattleAt));
    const actualId=actual?.i??observed?.battleEnemyId??encounter?.enemy??seen?.seenEnemy;
    if(status==='pending'&&item.normal506)reason=reason||'普通目标缺少入箱回执';
    else if(status==='pending')reason=actualId?'已见异色，未确认投球或收取结果。重复捕获可能直接转糖。':'未记录到本次野生异色，出现与捕获均待确认。';
    const report={target:item.ci,actualId,encounterCh:encounter?.ch??seen?.ci,encounterNode:encounter?.node??seen?.seenNode,steps,
      ...(seen&&seen.seenEnemy===actualId?{odds:seen.seenOdds,shakes:seen.seenShakes,off:seen.seenOff,sighted:seen.seenBattleAt}:{}),
      version:(globalThis.browser||globalThis.chrome)?.runtime?.getManifest?.()?.version};
    rows.push({at,id,report,...(item.normal506?{normal506:item.normal506}:{}),when:now,status:caught?'caught':status,place:String(item.label||'').slice(0,90),
      part:+item.part||0,reason:caught&&!item.normal506?'':String(reason||'').slice(0,200)});
  }
  for(const x of res.settled||[]){
    const state=x.rec?.outcome;
    if(x.item.normal506&&state||['escaped','converted','landed','disabled'].includes(state))add(x.item,state,x.rec.result);
    else add(x.item,'pending','');
  }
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
      const k=(r.normal506?'n/':'')+r.at+'/'+r.id,prev=kept.get(k);
      if(!prev||prev.status!=='caught'&&r.status==='caught')kept.set(k,r.status==='uncaught'?{...r,status:'pending',reason:'旧记录缺少捕获回执，可能已转糖。'}:r);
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
  if(job&&(msg.startsWith('已捕获')||msg.startsWith('已收集异色')))captureReturn441('闪光已收集');
  else if(job&&!keep)captureTrip441=null;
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
  const caught=s.mons?.some(m=>m.s&&!m.o&&!m.ot&&m.i===job.id&&Number.isInteger(m.wk)&&m.wk>=job.from);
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
  const park=move.type==='park'||move.type==='restartPark',farm=move.type==='farm';
  const dest=park?9:farm?0:ch.i,trip=captureStart441(s,dest);
  if(!trip)return;
  let lease20;
  if(huntBusy||wildNav||Date.now()<huntAfter||!(lease20=autoTake('hunt',8500)))return;
  huntBusy=true;
  const valid=()=>{
    if(!control20.valid(lease20)||!captureLive441(trip)||window.__pcpFlow108?.blocked()||hunt!==job||wildLock||job.created&&!wildLockQueue.wishes?.some(w=>w.created===job.created&&w.owner===job.owner&&w.id===job.id)||dead()||paused||document.hidden||saveApplied!==saveSequence||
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
      if(!cell||cell.disabled||!valid()){if(hunt===job)huntSay('等背包刷新',ch.label);return}
      const ticket=PCP.berryStart510(s,move.key,Date.now());
      if(!ticket)return huntSay('树果库存或效果已变化，等待核对');
      if(typeof pilotLive7==='function'&&pilotLive7()){
        if(!pilotReadyBerry7()||pilot7.used>=pilot7.cap)return huntSay('管家树果预算已用完或操作暂停');
        pilot7.used++;pilotSave7();pilotSend7();
      }
      job.pending=ticket;huntStore();
      cell.click();
      huntAfter=Date.now()+350;return;
    }
    const action=move.type==='restart'||move.type==='restartPark'?'restart':'switch';
    const result=await wlClickMapChapter(dest,park||farm?'kanto':ch.reg,action,valid,park);
    if(job!==hunt||!captureLive441(trip))return;
    huntAfter=Date.now()+(result.ok?900:result.aborted?200:2400);
    if(!result.ok){if(!result.aborted)huntSay(result.msg||'等地图刷新');return}
    captureTrip441=trip;
    await rawSleep(140);
    if(hunt===job&&captureLive441(trip)&&!paused&&!dead()&&!window.__pcpFlow108?.blocked()&&document.querySelector('#screen-map.active'))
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
  if(plan.act==='wait'&&(plan.defer||plan.why==='等'+rule.hint+' · '+rule.place)){
    const returning=captureTrip441?.to===rule.chapter&&captureReturn441('本时段已结束');
    if(deferAuto(job.id))return;
    if(returning)return huntStop('时段已结束，保留预约',true);
  }
  if(plan.act==='stop')return huntStop(plan.why);
  huntSay('首次解锁 · '+plan.why,rule.place+' · 完成后接着狙击');
  if(plan.act==='wait'){huntAfter=now+700;return}
  const trip=captureStart441(s,rule.chapter);
  if(!trip)return;
  let lease20;
  if(wildNav||huntCache.lastNodes===adv.nodes||!(lease20=autoTake('hunt',8500)))return;
  const valid=()=>control20.valid(lease20)&&captureLive441(trip)&&job===hunt&&(!job.created||wildLockQueue.wishes?.some(w=>w.created===job.created&&w.owner===job.owner&&w.id===job.id))&&!wildLock&&!paused&&!dead()&&!document.hidden&&saveApplied===saveSequence&&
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
    if(job!==hunt||!captureLive441(trip))return;
    huntAfter=Date.now()+(result.ok?1500:2100);
    if(!result.ok){
      if(!result.aborted)huntSay(result.msg||'等待进度页');
      return;
    }
    captureTrip441=trip;huntCache.lastNodes=adv.nodes;
    await rawSleep(140);
    if(job===hunt&&captureLive441(trip)&&!paused&&!dead()&&!window.__pcpFlow108?.blocked()&&document.querySelector('#screen-map.active'))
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
    const caught=saveSnapshot.mons?.find(m=>m.s&&!m.o&&!m.ot&&+m.i===hunt.id&&Number.isInteger(m.wk)&&m.wk>=hunt.from);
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
  // Auto-fill alone does not authorize switching the player's chosen species.
  const id=head.formId||head.id,pref=PCP.autoPref(wildLockQueue,s);
  const keep=head.uid?!head.rescue102:!wildLockQueue.wishes?.some(w=>w.auto&&w.owner===pref.owner&&w.id===id);
  if(keep&&id!==(pick.formId||pick.id))return false;
  pick.rescue102=!keep;
  const result=PCP.wildLockQueueAdd(wildLockQueue,pick,wildData,s,{now,automatic31:true});
  if(!result.added)return false;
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
      const now=Date.now();
      if(saveSnapshot?.seed&&JSON.stringify(saveSnapshot.seed)!==hunt.owner)return huntStop('训练家已切换，狙击暂停',true);
      if(saveApplied!==saveSequence||!PCP.berryReceipt510(saveSnapshot,hunt.pending,now)){
        if(now-hunt.pending.time<12000)return;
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
    const receipt=s.mons?.find(m=>m.s&&!m.o&&!m.ot&&+m.i===id&&Number.isInteger(m.wk)&&m.wk>=hunt.from);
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
    if(PCP.berryReceipt510(s,hunt.pending,now)){delete hunt.pending;huntStore()}
    else if(now-hunt.pending.time<12000)return huntSay('等树果扣除和生效');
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



let review306='';
function shortlist306(head,s,now){
  const rows=new Map();
  PCP.huntRescue(wildLockQueue,s,wildData,wildSpecies,head,now,
    (ch,r)=>PCP.wildSky(ch.i,r.nm,r.indoor,now,s.roam,window.__pcpWX),huntRates,huntEvo,rows);
  return [...rows.values()].sort((a,b)=>{
    for(let i=0;i<a.rank.length;i++)if(a.rank[i]!==b.rank[i])return a.rank[i]-b.rank[i];
    return 0;
  }).map(r=>r.pick);
}
function reviewKey306(head){return JSON.stringify([head.seed,head.at,wildLockQueue.edit31||0])}
// An explicit request pins the species. Only the automatic queue can be
// reconsidered on approach. Never interrupt a player with a suggestion modal.
function reviewNear306(head,s,now){
  if(!head.rescue102||head.at<s.wildN||head.at-s.wildN>=12||!s.rst||
     s.rst.battleShiny||head.seenBattleAt||wildNav||huntBusy||document.hidden||
     !huntRates||!huntEvo||!wildSpecies||dead()||!wildFresh()||!tabOwner.tick())return false;
  const pref=PCP.autoPref(wildLockQueue,s),key=reviewKey306(head);
  if(pref.off||!pref.autoPriority441||review306===key)return false;
  review306=key;
  const pick=shortlist306(head,s,now)[0];
  if(!pick||wildLock!==head||saveSnapshot!==s||window.__pcpFlow108?.blocked())return false;
  const result=PCP.wildLockQueueAdd(wildLockQueue,{...pick,rescue102:true},wildData,s,{now,automatic31:true});
  if(!result.added)return false;
  const target=pick.formId||pick.id,msg='自动补闪 · '+wildNm(target);
  persistWildLockQueue(result.queue,{rec:null,msg,notice:{kind:'rescue',msg,at:now,id:target,checked:true}});
  wildLast=0;return true;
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
  const lock=wildLock;if(!lock){review306='';stopWildFastTimer();return}
  if(!wildData)return;
  // A compact snapshot has enough evidence for a shiny receipt but cannot
  // prove a change in box count. Read the full save once at settlement.
  if(lock.normal506&&S?.lockOnly&&S.wildN>lock.at&&S.rst?.battleWk!==lock.at&&wildFresh()){
    try{
      const raw=rawSave(),full=PCP.slim(JSON.parse(raw));
      if(full.wildN===S.wildN&&PCP.ugOwner(full)===PCP.ugOwner(S)&&raw===rawSave())S=full;
    }catch(_){}
  }
  // 0.4.28 远距离增量缓存：存档/时段/星桃果/锁与队列状态均未变且不处于临点接管/漂移暂停期时 O(1) 跳过，零每秒重算
  const lowTide=PCP.wildLowTide?(PCP.wildLowTide(now)?1:0):0;
  // An unchanged save can still enter or leave a weather or berry window.

  const boundary=t=>[Math.floor(t/3600000),PCP.wildPhaseAt(t),PCP.wildRoamWeather(S?.roam,lock.ci,t),
    ...Object.values(S?.buffs||{}).map(b=>+(b.until>t))].join(',');
  const phase=boundary(now);
  const starfOn=PCP.wildShinyBuff(S,now)-1;
  const mkTickSig=(q,lk)=>[q?q.updatedAt||0:0,q&&q.items?q.items.length:0,lk.uid,lk.updatedAt||0,lk.ci,lk.at,lk.nm,lk.part||1,lk.id??'',lk.seenBattleAt||0,lk.armedWildN||0,saveApplied,S?S.wildN:'n',S?.rst?.ch??'',S?.rst?.node??'',S?.rst?.why||'',S?.rst?.battleWk??'',lowTide,phase,starfOn,wildSpecies?1:0,MEGA&&MEGA.species?1:0].join('|');
  const tickSig=mkTickSig(wildLockQueue,lock);
  if(wildLockRec&&!wildLockRec.unlock&&!wildNav&&tickSig===wlLastTickSig&&wildLockRec.status!=='takeover'&&wildLockRec.status!=='handoff'&&wildLockRec.status!=='drift_pause'){
    wlStats.skips++;
    return;
  }
  wlLastTickSig=tickSig;
  wlStats.reconciles++;
  const fresh=wildFresh();
  if(!rescued&&fresh&&S?.seed&&lock.rescue102&&lock.at-S.wildN<12&&lock.at>=S.wildN&&reviewNear306(lock,S,now))return wildLockTick(true);
  if(fresh&&S?.rst&&S.wildN>=lock.at-24&&S.wildN<=lock.at+2){
    const fight=S.rst.wildBattle&&S.rst.battleWk===lock.at;
    noteLockTrail(lock,S,fight?'观察到目标序号战斗':(lock.normal506?'距普通目标 ':'距闪光 ')+(lock.at-S.wildN+1)+' 只（未计回退）',now,fight?'battle':'near');
  }
  if(wildNav&&fresh&&S?.rst&&!S.rst.battleShiny&&lock.at>=S.wildN-1&&lock.at-S.wildN<32){
    wlLastTickSig='';return;
  }
  if(!lock.normal506&&!rescued&&fresh&&S?.rst&&!S.rst.battleShiny&&!wildNav&&lock.at>=S.wildN-1&&lock.at-S.wildN<32&&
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
    now,margin:WL_MARGIN,checkNext:true,allowUnlock:fresh,nameOf:wildNm,capture:huntRates,reuseReceipts:true,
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
        const raw=rawSave(),live=lock.normal506?PCP.slim(JSON.parse(raw)):PCP.lockSnapshot(JSON.parse(raw));
        if(live.seed&&live.rst&&live.wildN>lock.at&&live.rst.battleWk!==lock.at&&
           !live.rst.battleShiny&&lock.seed===live.seed.since+':'+live.seed.id&&
           live.seed.since===S.seed?.since&&live.seed.id===S.seed?.id&&rawSave()===raw&&wildLock===lock){
          const check=PCP.wildLockQueueReconcile(wildLockQueue,live,wildData,wildSpecies||MEGA?.species,
            {now,margin:WL_MARGIN,checkNext:true,allowUnlock:true,nameOf:wildNm,reuseReceipts:true});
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
      if(!item.normal506&&!item.rescue102&&S?.seed&&item.seed===S.seed.since+':'+S.seed.id&&PCP.huntIds.includes(id)&&!PCP.shinyOwned(S).has(id)&&!PCP.autoPref(res.queue,S).skip.includes(id))
        res.queue=PCP.huntWish(res.queue,S,id,now).queue||res.queue;
    }
    if(res.notice)saveSnipeResults(S,res,now);
    const pOpts={rec:res.rec};
    if(res.notice){pOpts.notice=res.notice;pOpts.msg=res.notice.msg}
    if(res.settled?.length||res.missed?.length)captureReturn441(res.settled?.length?(lock.normal506?'普通目标已结算':'闪光已结算'):'本期已结束');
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
    else if(!fresh&&!saveBusy)try{offerSave('wild-fast',false)}catch(_){}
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
    const priority=!wildLock.normal506&&PCP.wildPriority(wildLock.formId||wildLock.id,wildData?.myth?.[wildLock.reg]?.id===wildLock.id);
    const now=Date.now(),eta=PCP.wildEta(wildPace,rec?.left,now);
    const timed=rec&&['free','guard','handoff','takeover'].includes(rec.status)&&rec.left>0;
    const takeover=rec?.status==='free'?PCP.wildEta(wildPace,rec.wait,now):null;
    const timing=timed?(eta?' · '+eta.text:' · 测速中'):'';
    const portrait=wildLock.formId||wildLock.id;
    const backup102=wildLock.normal506?'普通 · ':wildLock.rescue102?'补闪 · ':'';
    const next=wildLockQueue?.items?.find(x=>x&&x.at>wildLock.at);
    let following=after(wishes[0]);
    if(next){
      const id=next.formId||next.id;
      const left=Number.isInteger(rec?.left)&&rec.left>0?next.at-wildLock.at+rec.left:
        n!==null?next.at-n+1:null;
      const eta=timed?PCP.wildEta(wildPace,left,now):null;
      following={id,ordinary:!!next.normal506,label:'下一只 '+(next.normal506?'普通 ':'')+wildNm(id)+' · '+(left>0?'还差 '+left+' 只 · '+(eta?.text||(timed?'测速中':'待同步')):'待同步')};
    }
    if(rec?.status==='free'&&window.__pcpStoneTarget?.())return {portrait,ordinary:!!wildLock.normal506,following,eta:eta?.duration,icon:'✨',kind:'wild',wlActive:true,targetAt:wildLock.at,priority,wlStatus:rec.status,
      txt:wildNm(portrait)+' · 还差 '+rec.left+' 只'+timing,sub:(takeover?takeover.clock+' 接管':'再打 '+rec.wait+' 只接管')+counter+qTag,queueLen:qLen};
    if(rec)return {portrait,ordinary:!!wildLock.normal506,following,eta:timed?eta?.duration:null,icon:rec.status==='takeover'||rec.status==='handoff'?'⚡':rec.status==='guard'?'🎯':rec.status==='drift_pause'?'⚠️':'✨',kind:'wild',wlActive:true,targetAt:wildLock.at,priority,wlStatus:rec.status,warn:rec.status==='takeover'||rec.status==='drift_pause',txt:backup102+(rec.status==='handoff'&&rec.wait>0?rec.hudText+' · 预计遇闪':rec.hudText)+timing,sub:(takeover?'⏱ '+takeover.clock+' 接管 · 约'+takeover.duration+' ｜ ':'')+(rec.hudSub||'')+counter+qTag,queueLen:qLen};
    const who=wildNm(portrait);const place=(wildLock.label||'目标章节')+'第 '+(wildLock.part||1)+' 段野生区';
    const left=rawLeft;
    return {portrait,ordinary:!!wildLock.normal506,following,icon:'✨',kind:'wild',wlActive:true,targetAt:wildLock.at,priority,wlStatus:'hold',warn:false,txt:'✨ 已锁定 '+who+(left>0?' · 还差 '+left+' 只':left===null?'':' · 待结算')+'（同步中）',sub:place+counter+qTag,queueLen:qLen};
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
// Ordinary hunt navigation already yields to a manual visit. A queued
// target is not an action in progress. Leave the queue intact and keep
// takeover, imminent encounters, fresh receipts and owner checks separate.
function queuedHunt423(screen="#screen-casino.active"){
  if(!hunt||hunt.pending||huntBusy||wildNav||wildPending84||wildLock||
     saveSnapshot?.rst?.battleShiny||hunt.owner!==JSON.stringify(saveSnapshot?.seed)||
     !document.querySelector(screen))return false;
  const hit=huntCache?.hit;
  if(hit?.rule&&Number.isSafeInteger(hit.at)){
    const left=hit.at-saveSnapshot.wildN+1;
    if(!Number.isFinite(left)||left<=Math.max(WL_MARGIN,Number(hit.entry?.max||0)+8))return false;
  }
  return true;
}
reason169=()=>{
  if(candyOwns166())return '神奇糖果正在复投';
  if(stoneBusy106())return '请先结束自动重置或寻石任务';
  if(travelling)return '正在切图';
  if(conflict103())return '存档冲突，请先处理同步';
  if(pureAFK)return '请先退出纯挂机省电模式';
  if(!wildFresh())return '同步中';
  if(hunt)return queuedHunt423()?'':'正在捕捉，老虎机已暂停';
  return slotsFree182()?'':'闪光优先，已暂停摇老虎机';
};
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
  // A waiting hunt yields to a visit the player initiated. Keep all
  // actual captures, navigation, pending actions and imminent hits guarded.
  if(huntBusy||wildNav||wildPending84||travelling||hunt&&!queuedHunt423('#screen-underground.active'))return stop('正在捕捉或切换地图');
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
  if(old?.v===1&&typeof old.owner==='string'&&Number.isFinite(old.end)&&old.end<=Date.now()+86400000)pilot7={...old,on:!!old.on&&old.objective==='auto',interrupted:old.objective!=='auto'&&(old.on||old.interrupted),note:old.on?(old.objective==='auto'?'刷新后等待同步':'网页已刷新，需重新开启'):old.note};
}catch(_){}
function pilotSave7(){
  try{sessionStorage.setItem(pilotKey7,JSON.stringify(pilot7));return true}catch(_){return false}
}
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
globalThis.__pcpMode8=()=>pilotLive7()?pilot7.night301&&pilot7.plan?.task==='home'?'睡前值守':PCP.tasks83[pilot7.plan?.task]||PCP.presets8[pilot7.objective]?.[0]||'值守':'';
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
  const plan=(pilot.objective==='auto'||pilot.night301)&&pilot.plan;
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
// Only expose the fields needed by the HUD. Never replay clicks on reconnect.
window.__pcpHealthInput220=(now,detail)=>{
  const s=saveSnapshot,a=saveObject?.adv,p=pilotLive7()?pilot7:null;
  const ar=window.__pcpAutoResetState?.();
  const blocked=conflict103()?'存档冲突':tabOwner.blocked?'其他标签接管':paused?'已暂停':
    navigator.onLine===false?'已离线':!s||saveApplied!==saveSequence?'同步中':
    s.rst?.battleShiny?'野生异色保护':
    a?.paused||a?.pending||s.training?.paused||AUTO.who&&AUTO.until>now||
    document.querySelector('#modal-root.open,#evt-pick.open')?'等待操作':null;
  return {battery:readBattery220(),owner:PCP.ugOwner(s)||'',
    count:saveObject?.stats?.battles,node:a?.node,chapter:a?.chapter,blocked,
    active:!!(p||ar?.on),battle:!!a?.battle,start:p?.start,end:p?.end,
    plan:p?.plan?.until,reset:ar?.on,lock:window.__pcpWildLockOn?.(),
    team:detail&&s?.team?.filter(u=>u!=null&&s.mons?.some(m=>m.u===u)).length,
    deadlines:()=>PCR.deadlines(s,window.__pcpMEGA||null,now)};
};
function recheck220(fromVis=false){
  if(dead()||document.hidden||paused||pureAFK||conflict103()||navigator.onLine===false||!tabOwner.tick())return;
  if(!fromVis||!watchPeriod)offerSave('resume220',false);
  if(pilot7?.on&&!pilotBusy7&&pilotReady7()&&saveSnapshot?.team?.length&&
     !window.__pcpWildHandoff?.().yield&&!AUTO.who)tickPilot?.();
}
onWin('online',()=>recheck220(false));
onVis(()=>recheck220(true));
function pilotLive7(){
  return !!(pilot7?.on&&pilot7.end>Date.now()&&pilot7.owner===PCP.ugOwner(saveSnapshot));
}
function pilotReadyBerry7(){
  return navigator.onLine!==false&&Date.now()>=pilotUntil7;
}
function pilotReady7(cycle=false){
  return !window.__pcpRoamActive222?.()&&(cycle===true||!globalThis.__pcpCasinoHold164?.())&&!window.__pcpFlow108?.blocked()&&!stoneBusy106()&&pilotLive7()&&!dead()&&!paused&&!pureAFK&&!document.hidden&&navigator.onLine!==false&&
    pilotUntil7<=Date.now()&&tabOwner.tick()&&wildFresh()&&!saveSnapshot.lockOnly&&
    !saveSnapshot.rst?.why&&!saveSnapshot.rst?.battleShiny&&!saveSnapshot.training?.paused&&
    !document.querySelector('#modal-root.open,#evt-pick.open')&&!huntBusy&&!wildNav;
}
function pilotStop7(reason){
  if(!pilot7)return;
  pilot7.on=false;pilot7.interrupted=false;
  pilot7.note='';pilotNote7(reason);
}
function pilotHuman7(e){
  if(!e.isTrusted||!pilotLive7()||e.target?.closest?.('[data-pcp=afk]'))return;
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
  if((p?.objective!=='auto'&&!p?.night301)||wildLockRec?.status!=='free')return false;
  const now=Date.now(),pace=saveSnapshot?.wildPace,n=wildLockRec.wait;
  return !!PCP.wildEta(pace,n,now)&&pace.at+n*pace.ms-now>120000;
}
function routes87(s,live,wx,now,fallback){
  const rt=live.routes105||fallback||window.__pcpFarmNow?.()?.LIVE?.routes105;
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
  if(p.night301){
    const slot=Math.floor((now-p.start)/1800000),base=p.start+slot*1800000;
    const begin=base+1200000,finish=begin+300000;
    const windowOpen=now>=begin&&now<finish&&p.skip301!==slot;
    let pick,live;
    if(windowOpen&&stoneGap301(now)&&!p.resume&&saveSnapshot.story?.unlocked>=83&&!PCP.stoneCheck(null,"",saveSnapshot).block){
      try{
        const [data,wx,rt]=await Promise.all(['live','wx','route'].map(loadDataOnce));
        if(p!==pilot7||!pilotReady7()||!gap83(p)||!stoneGap301(Date.now())||Date.now()>=finish)return;
        live=data;
        const s=saveSnapshot;
        const options=routes87(s,data,wx,Date.now(),rt);
        const best=options.find(x=>x.ci<=s.story.unlocked&&x.ci>0&&(x.score>0||x.per100>0));
        if(best&&(!p.plan||p.plan.task!=='mega'||p.plan.slot!==slot||
           best.ci===p.plan.ci&&best.keys?.includes(p.plan.key301)))pick=best;
      }catch(_){ /* No trustworthy route. Keep the cave as the destination. */ }
    }
    if(p!==pilot7||!pilotReady7()||!gap83(p))return;
    if(windowOpen&&!pick)p.skip301=slot;
    const s=saveSnapshot;
    const edge=now<begin?begin:base+1800000;
    const key=pick?.keys?.[0],name=live?.gz?.[key]?.replace('进化石',' Mega 石');
    const plan=pick?{task:'mega',ci:pick.ci,slot,key301:key,until:Math.min(finish,p.end),
      reason:(name||'补 Mega 石')+'，结束回巨人洞窟'}:
      {...giantPlan83(s,Math.min(edge,p.end)),task:'home',slot};
    if(!pick&&plan.ci===83)plan.reason='巨人洞窟挂机，等闪光机会';
    return move83(p,plan,s,now);
  }
  const {tasks}=PCP.schedule83(p.tasks,p.minutes);
  const needDex=tasks.includes('dex')&&saveSnapshot.huntCapture!==false;
  const needStone=tasks.includes('mega');
  const [live,wx,capture,species]=await Promise.all([needStone&&loadDataOnce('live'),(needStone||needDex)&&loadDataOnce('wx'),needDex&&loadDataOnce('capture'),needDex&&loadDataOnce('species')]);
  if(p!==pilot7||!pilotReady7()||!gap83(p))return;
  const s=saveSnapshot;
  const stones=()=>needStone?routes87(s,live,wx,now):[];
  const maps=()=>needDex?PCP.atlas8(s,{wild:wildData,wx,capture,species},now).maps:[];
  let plan=PCP.next83(p,s,owner8===p.owner?days8:[],stones,maps,now,
    (begin,end)=>p.giantReturn83?giantPlan83(s,end):PCFarm150.route162(p.earn162,s,now,begin,end));
  if(p.giantReturn83&&plan.task==='home')plan={...plan,...giantPlan83(s,plan.until)};
  else if(plan.index===-1){
    const home=PCFarm150.home164(s,p.earn162,now);
    if(home)delete home.team;
    plan=home?{...plan,...home,until:Math.min(home.until,plan.until)}:{...plan,ci:s.story.chapter,reason:'卡洛斯尚未解锁，留在原图'};
  }
  return move83(p,plan,s,now);
}
// Only the sleep preset uses this itinerary. Keep the manual rotation independent.
function stoneGap301(now){
  if(!wildLock)return true;
  const pace=saveSnapshot?.wildPace,n=wildLockRec?.wait;
  return gap83(pilot7)&&!!PCP.wildEta(pace,n,now)&&pace.at+n*pace.ms-now>420000;
}
async function move83(p,plan,s,now){
  if(!await lead163(p,plan,s,now))return;
  if(p.night301&&(pilot7!==p||!pilotReady7()||s!==saveSnapshot||!gap83(p)))return;
  const label=p.night301&&plan.task==='home'?'睡前值守':PCP.tasks83[plan.task],dest=plan.ci;
  const changed=p.plan?.task!==plan.task||p.plan?.ci!==dest||p.plan?.slot!==plan.slot||p.plan?.reason!==plan.reason;
  p.plan=plan;
  const refresh=p.night301?(plan.task==='mega'?30000:300000):120000;
  p.nextMap=Math.min(plan.until,now+refresh);
  const title=(plan.carry?'练满规划':label)+' · '+(wildData.ch.find(c=>c.i===dest)?.label||PCFarm150.chapter162(dest)?.label||'当前章节');
  if(dest===s.story.chapter){
    p.resume=false;
    if(changed){pilotNote7(title);pilotSave7();pilotSend7()}
    return;
  }
  const allowed=()=>pilot7===p&&pilotReady7()&&gap83(p)&&(!p.night301||plan.task!=='mega'||stoneGap301(Date.now()))&&Date.now()<plan.until&&(!plan.auto163||saveSnapshot.team?.[0]===plan.leadUid);
  if(!allowed())return;
  await travelToChapter(dest,allowed,'轮班 · '+label);
  if(p!==pilot7||!pilotLive7())return;
  const arrived=parsedSave()?.adv?.chapter===dest;
  p.resume=!arrived;
  p.failMap83=arrived?0:Math.min(4,(p.failMap83||0)+1);
  p.nextMap=Math.min(plan.until,Date.now()+(arrived?refresh:30000*2**p.failMap83));
  pilotNote7(arrived?title:'切图未确认，稍后复核 · '+label);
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
  p.retry163=now+30000;
  const result=await pilotTeam7(team,p,plan);
  if(p!==pilot7||!pilotLive7())return false;
  p.nextMap=0;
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
  const q=readQueue87();if(!q.length||PCP.stoneCheck(null,'',s).block)return false;
  const [live,mega]=await Promise.all([loadDataOnce('live'),loadDataOnce('mega')]);
  const target=raidTarget87(q,s,live,mega,now);
  if(!target)return false;
  const {ci,k,reg,zone,name,until}=target;
  const active=()=>{const a=parsedSave()?.adv;return a?.battle?.megaRaid===k||a?.zone?.mch===k};
  const allowed=picker=>{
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
  let lease20;
  if(!allowed()||!(lease20=autoTake('mega87',75000)))return true;
  try{
    p.retryKey87=k;p.retry87=now+30000;
    pilotNote7('计算最佳出战队 · '+name);
    const team=await recommend88(zone-9000000,p);
    if(!allowed())return true;
    pilotNote7('核对推荐队伍 · '+name);
    const result=await wlClickMapChapter(ci,reg,'mega87',allowed,false,zone,team);
    if(pilot7!==p||!pilotLive7())return true;
    const arrived=result.ok&&await wlWaitDom(active,4500,150);
    if(pilot7!==p||!pilotLive7())return true;
    if(arrived){
      p.resume=true;p.nextMap=0;p.retry87=Date.now()+10000;
      pilotNote7('已进入团战 · '+name);offerSave('mega-queue',true);
    }else{
      pilotNote7(name+' · '+(result.msg||'未确认进入，稍后重试'));
      if(allowed()&&document.querySelector('#screen-map.active'))document.querySelector('#tabs [data-screen="adventure"]:not(.locked)')?.click();
    }
  }catch(err){
    if(pilot7===p&&pilotLive7()){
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
  if(!pilotReady7(true)||panelActive||document.hidden||!document.hasFocus()||!gap83(p)||travelling||p.resume||s.lockOnly||
     q('#evt-pick.open,#modal-root.open')||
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
      const sent=w.time??w.at;
      if(!Number.isFinite(sent)||now<sent||now-sent>90000)return stop('未确认上一步，未重复点击');
      if(w.kind==='sell'){
        const count=bag[w.key]??0;
        if(count===w.before)return true;
        if(count!==a.stock[w.key]&&!(count===0&&!a.stock[w.key]))return stop('库存变化');
        a.sold+=w.qty;
      }else if(w.kind==='slots'){
        if(!cs||cs.dataset.tab!=='slots'||coins!==(s.casino?.coins??0))return stop('机台或代币余额变化');
        if(!w.time||!w.owner||w.cost!==w.m*2500)return stop('旧版转轮记录，请核对结算');
        const receipt=PCP.slotReceipt212(s,a,a.route217);
        if(receipt==='pending')return true;
        if(receipt!=='ok')return stop('转轮档位、扣款或到账不符');
        a.spent+=w.cost;
      }else if(w.kind==='pachi'){
        if(!cs||cs.dataset.tab!=='pachi'||coins!==s.casino?.coins)return stop('机台或代币余额变化');
        const receipt=PCP.pachiReceipt486(s,w);
        if(receipt==='pending')return true;
        if(receipt!=='ok')return stop('弹珠扣币或购球记录不符');
        if(saveObject.flying166||now-w.at<400||cs.querySelector('.cs-ballsv')?.textContent.trim()!=='0')return true;
        a.balls+=w.qty;
      }else return stop('待确认操作不明');
      a.wait=null;pilotSave7();
    }
    if(cs?.querySelector('.cs-slots .cs-mult:disabled'))return true;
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
    // The native machine fires existing balls only on its pachinko tab.
    // This phase never buys balls and never uses time as a receipt.
    if(a.drain486){
      const d=a.drain486;
      if(d.owner!==p.owner||s.linkSide||coins!==d.coins||s.casino?.paid!==d.paid||
         s.casino?.paidBalls!==d.paidBalls||now<d.at||now-d.at>90000)return stop('存球记录变化或等待超时');
      if(!cs||d.onTab&&cs.dataset.tab!=='pachi')return stop('已离开弹珠机');
      if(!saveObject.flying166){
        if(cs.dataset.tab==='pachi'&&cs.querySelector('.cs-ballsv')?.textContent.trim()!=='0')return true;
        a.drain486=null;a.route217=null;pilotSave7();return true;
      }
    }
    if(remaining<20000)return finish();
    if(saveObject.flying166){
      if(!saveObject.hand486||s.linkSide||s.casino?.coins!==coins||s.casino?.invalidFly||!wildFresh())
        return a.owns?stop('请先核对弹珠存量'):false;
      if(!a.drain486){
        a.drain486={at:now,owner:p.owner,coins,paid:s.casino.paid,paidBalls:s.casino.paidBalls};
        if(!cs)return nav('casino');
      }
      if(cs.dataset.tab!=='pachi'){
        const tab=cs.querySelector('[data-cs-tab="pachi"]');
        if(!tab||tab.disabled||tab.classList.contains('locked'))return stop('弹珠机未开放');
        tab.click();
        if(cs.dataset.tab!=='pachi')return stop('弹珠机切换失败');
      }
      if(!a.drain486.onTab){a.drain486.onTab=true;pilotSave7();pilotNote7('等待已有弹珠落完，未买球')}
      return true;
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
        a.wait={kind:'sell',key,qty,before:bag[key],at:now};pilotNote7('出售新增道具 · '+qty+' 件');pilotSave7();sell.click();return true;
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
    if(coins!==(s.casino?.coins??0))return stop('代币余额未同步');
    const buy=spin?null:PCP.pachiDebit486(s,qty);
    if(!spin&&!buy)return stop('购球计数待核');
    if(p!==pilot7||s!==saveSnapshot||!a.owns||mult.disabled||!document.hasFocus()||document.hidden||
       cs!==q('#screen-casino.active')||cs.dataset.tab!==a.phase||wildDomGuard207(s.rst)||
       q('#evt-pick.open,#modal-root.open')||Array.from(cs.querySelectorAll('.cs-auto')).some(on))return stop('操作状态变化');
    a.wait=spin?{kind:'slots',time:now,owner:p.owner,key,m:qty,coins,cost,at:a.route217.sq[key]}:
      {kind:'pachi',key,...buy,at:now};
    if(!pilotSave7())return stop('无法记录进度，未点击');
    pilotNote7(spin?'摇老虎机 · '+cost+' ₽':'弹珠 · '+qty+' 球，等待结算');btn.click();return true;
  }catch(_){return stop('页面状态异常')}finally{autoFree('cycle166',lease20)}
}

function slots164(p,s,now){
  const a=p.slots164;
  if(!a||a.off||now<a.next||![10,25,50,100].includes(a.pct)||(p.objective!=='auto'&&!p.night301)||p!==pilot7||s!==saveSnapshot)return false;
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
  const yieldMap=!plan||!['resources','xp','home'].includes(plan.task)||plan.ci!==s.story?.chapter||
     plan.until<=now+(p.night301?30000:15000)||p.nextMap<=now||now-(p.active||p.start)>240000;
  if(yieldMap&&!a.wait){
    if(a.owns&&screen())return end('让出前台，继续轮班',false,30000);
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
    if(yieldMap)return end('已结算，回到冒险',false,30000);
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

    a.lastSpin=now;a.wait={time:now,owner:p.owner,key,at:seq(key),coins:c.coins??0,m,cost};
    a.status='×'+m+' · 本档余 '+pick.steps+' 把 · 已收 '+a.won+' 枚';
    // A refresh must not forget an in-flight spin.
    try{sessionStorage.setItem(pilotKey7,JSON.stringify(p))}catch(_){return end('无法记录进度，本轮停止',true)}
    bet.click();pilotSend7();return true;
  }catch(_){return end('操作未确认，本轮停止',true)}
  finally{autoFree('slots164',lease20)}
}
async function pilotTick7(){
  const now=Date.now(),p=pilot7,s=saveSnapshot;
  if(window.__pcpRoamActive222?.()||!p?.on||!s?.seed||s.lockOnly||now<pilotLast7||conflict103()||window.__pcpFlow108?.blocked())return;
  if(pilotBusy7&&p.end>now&&p.owner===PCP.ugOwner(s))return;
  pilotLast7=now+4000;
  if(p.owner!==PCP.ugOwner(s))return pilotStop7('训练家已切换，本轮结束');
  if(p.end<=now){
    pilotStop7('已到结束时间，保留现有预约');
    if(!paused&&!pureAFK&&!document.hidden)mapActions?.home?.('挂机计时结束',null,p.night301?{giant83:true}:null);
    return;
  }
  if(stoneBusy106()){
    if(p.note!=='手动重置中，管家等待')pilotNote7('手动重置中，管家等待');
    return;
  }
  if(p.cycle166?.owns){
    pilotLast7=now+1000;
    cycle166(p,s,now);return;
  }
  if(!pilotReady7()||!wildData){
    if(fr&&!document.hidden&&now>=(p.report96||0)){p.report96=now+15000;pilotSend7()}
    return;
  }
  if(p.report96){p.report96=0;pilotSend7()}
  const stats=PCP.sessionStats(s);
  if(p.stats?.wild!==stats.wild||p.stats?.battles!==stats.battles)p.active=now;
  p.stats=stats;
  if(now-p.saved>60000){p.saved=now;pilotSave7();pilotSend7()}
  const auto=p.objective==='auto'||p.night301===true;
  if(p.plan?.auto163&&p.nextMap>now&&(p.plan.leadUid!==s.team?.[0]||p.plan.day164!==PCP.ugDate(now)||p.plan.phase164!==PCP.wildPhaseAt(now)||
    s.under?.slots?.some(slot=>slot?.mons?.some(uid=>String(uid)===String(p.plan.leadUid)))))p.nextMap=0;
  if(auto?!gap83(p):hunt||wildLock&&wildLockRec?.status!=='free'){
    if(auto&&p.slots164&&!p.slots164.off&&p.plan&&p.nextMap>now&&gap83(p,true)&&(!p.night301||p.plan.task==='home'&&!p.resume)){
      if(!AUTO.who||AUTO.until<=now)slots164(p,s,now);
      return;
    }
    if(auto){p.nextMap=0;p.plan=null;}
    p.resume=true;pilotNote7('闪光接管，等待结算');return;
  }
  if(AUTO.who&&AUTO.until>now)return;
  pilotBusy7=true;
  try{
    if(p.night301&&p.slots164?.owns&&gap83(p,true)&&slots164(p,s,now))return;
    if(p.night301&&(!p.plan||p.plan.until<=now||p.resume)&&now>=(p.nextMap||0)){
      await dispatch83(p,now);return;
    }
    if(!globalThis.__pcpEconomy110?.()&&!wildLock&&(!p.night301||p.plan?.task==='mega'&&now<p.plan.until)&&await queuedRaid87(p,s,now)){
      if(auto&&p.plan){p.plan=null;p.nextMap=0;pilotSave7();pilotSend7()}
      return;
    }
    if(p!==pilot7||!pilotReady7())return;
    if(p.cycle166&&p.nextMap>now&&cycle166(p,s,now))return;
    if(p.flash&&s.huntCapture!==false&&(!p.resume||auto)&&!wildLock&&s.wildPace&&now>pilotAuto7){
      pilotAuto7=now+(p.night301?300000:180000);await pilotFlash7(p,s);
      if(wildLock||!pilotReady7()||p!==pilot7||saveSnapshot!==s)return;
    }
    if(p.rotate&&now>(p.checkTeam||0)&&gap83(p)&&(['xp','resources','auto'].includes(p.objective)||p.objective==='sleep'&&p.earn162&&p.earn162.mode!=='history'||p.mega||p.home===s.story?.chapter)){
      p.checkTeam=now+60000;
      const select=()=>PCC.pilotPassengers162(s,p.lines,t=>PCC.teamLegal(t,PCC.BOSSRULE.plain),!!globalThis.PCGIANT_GLOBAL);
      let change=select();
      if(change?.needsData){
        const [species,bloc,evo]=await Promise.all(['species','bloc','evo'].map(loadDataOnce));
        PCC.setData({species,bloc,evo});
        if(s!==saveSnapshot||p!==pilot7||!pilotReady7()||!gap83(p)){p.checkTeam=0;return}
        change=select();
        if(change?.needsData)return;
      }
      if(change&&pilotReady7()&&s===saveSnapshot&&p===pilot7){
        const res=await pilotTeam7(change.team,p);
        if(p!==pilot7)return;
        p.fail8=res.ok?0:(p.fail8||0)+1;
        if(p.fail8>=3)p.rotate=false;
        if(!res.ok)p.checkTeam=now+p.fail8*90000;
        const why=change.changes.map(m=>m.priority==null?'':('潜力 '+m.base.toFixed(1)+' / 培养 '+m.training.toFixed(1))).filter(Boolean);
        pilotNote7(res.ok?'已更换 '+change.changes.length+' 位乘客'+(why.length?' · '+why.join('，'):''):res.msg+(p.rotate?'，稍后复核队伍':'，连续失败，已停换人'));
        return;
      }
    }
    if(auto){
      if(p.night301&&p.plan&&((!p.resume&&s.story.chapter!==p.plan.ci)||p.plan.task==='mega'&&!stoneGap301(now)))p.nextMap=0;
      if(now>=(p.nextMap||0)){await dispatch83(p,now);return}
      if(p.slots164&&(!p.night301||p.plan?.task==='home')&&slots164(p,s,now))return;
      if(now-p.active>=300000){
        pilotNote7('5 分钟无战斗进度，等待游戏恢复');offerSave('pilot-review',true);pilotLast7=now+30000;
      }else if(p.night301&&p.plan&&!p.resume)pilotNote7(p.plan.reason);
      else if(p.plan&&!p.resume)pilotNote7((p.plan.carry?'练满规划':PCP.tasks83[p.plan.task])+' · '+(wildData.ch.find(c=>c.i===p.plan.ci)?.label||PCFarm150.chapter162(p.plan.ci)?.label||'当前章节'));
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
  }catch(_){pilotNote7('同步或计算未完成，暂缓自动操作');pilotLast7=now+30000}
  finally{pilotBusy7=false}
}
function pilotCommand7(m){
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
  if(pilot7.objective==='sleep'&&m.night301===true&&m.hours===8){
    pilot7.night301=true;pilot7.mega=false;pilot7.back=true;
  }
  if((pilot7.objective==='auto'||pilot7.night301)&&m.slotIdle164===true){
    let pct=100;
    try{const n=Number(localStorage.getItem('pcp-casino-budget100-'+m.owner));if([10,25,50,100].includes(n))pct=n}catch(_){}
    pilot7.slots164={pct,spent:0,won:0,turns:0,next:now+15000,status:'等待空档'};
  }
  if(pilot7.objective==='auto')Object.assign(pilot7,PCP.schedule83(m.tasks,m.minutes),{mega:false,back:true});
  pilotLast7=pilotAuto7=pilotUntil7=0;pilotNote7('管家已开启，等待下一次检查');
}

let travelling=false;
function roamOwner222(S){return S?.trainer?PCP.ugOwner({seed:{since:S.trainer.since,id:S.trainer.id}}):null}
function roamRead222(){const raw=rawSave();if(raw!==roamRaw222){roamRaw222=raw;try{roamParsed222=JSON.parse(raw||'null')}catch(_){roamParsed222=null}}return roamParsed222}
function roamSame222(S,job){return S?.team?.length===6&&job.uids.every((u,i)=>String(S.team[i])===u)}
function roamPaint222(msg){
  const job=roamJob222,bag=document.querySelector('#screen-adventure #bag-panel')||document.querySelector('#bag-panel');
  let box=document.querySelector('[data-pcp="roam222"]');
  if(!job||job.status226!==msg){
    if(job)job.status226=msg;
    window.dispatchEvent?.(new Event('pcp-roam226'));
  }
  if(!box&&job&&bag){box=document.createElement('div');box.dataset.pcp='roam222';box.style.cssText='display:flex;gap:6px;align-items:center;flex-wrap:wrap;font-size:12px;padding:5px 0';const label=document.createElement('span');const stop=document.createElement('button');stop.type='button';stop.textContent='停止追踪';stop.onclick=()=>roamStop222('已手动停止');box.append(label,stop);bag.after(box)}
  if(!box)return;
  if(job){box.hidden=false;box.firstChild.textContent='游走 · '+job.label+'｜'+msg;box.lastChild.hidden=false}
  else{box.firstChild.textContent=msg;box.lastChild.hidden=true;}
}
function roamStop222(msg){
  if(!roamJob222)return;
  roamJob222=null;roamRaw222=roamParsed222=null;clearTimeout(roamTimer222);roamTimer222=0;roamPaint222(msg);
}
function roamSchedule222(delay=600){
  if(!roamJob222||roamTimer222)return;
  roamTimer222=window.setTimeout(()=>{roamTimer222=0;if(dead()){roamStop222('插件已更新');return}roamTick222().catch(()=>roamStop222('追踪暂停：游戏状态未确认'))},delay);
}
function roamStart222(ctx,uids){
  const S=roamRead222();
  if(!S||!roamSame222(S,{uids})||roamOwner222(S)!==ctx.owner219||!PCP.roamTarget222(S,ctx.bid))return false;
  roamStop222('替换追踪目标');
  roamJob222={id:ctx.bid,owner:ctx.owner219,uids,autoTeam:ctx.autoTeam224===true,berry:ctx.berry222===true,label:String(ctx.title||ctx.bid).replace(/^游走 · /,''),used:0,pending:null,berryMissing:0};
  roamSchedule222(200);return true;
}
async function roamTick222(){
  const j=roamJob222;
  if(!j||roamBusy222)return;
  const now=Date.now(),S=roamRead222();

  if(S&&roamOwner222(S)!==j.owner)return roamStop222('账号已切换');
  if(S&&!PCP.roamTarget222(S,j.id,now))return roamStop222('游走已捕获或目标已结束');
  if(S&&!roamSame222(S,j)&&!j.autoTeam)return roamStop222('主队已变化，重新配队后再追踪');
  // Existing higher-priority shiny locks, activity and manual UI always win.
  const safe=()=>roamJob222===j&&!dead()&&!paused&&!pureAFK&&!document.hidden&&!conflict103()&&navigator.onLine!==false&&
    !travelling&&!window.__pcpFlow108?.blocked()&&!window.__pcpAutoResetState?.()?.on&&!window.__pcpStoneTravel105?.()&&
    !globalThis.__pcpCasinoHold164?.()&&routeFree106()&&!window.__pcpWildHandoff?.()?.yield&&
    !document.querySelector('#modal-root.open,#evt-pick.open')&&!wildDomGuard207(saveSnapshot?.rst)&&tabOwner.tick();
  if(!S||!safe()){roamPaint222('等待当前操作／异色结束');roamSchedule222(4000);return}
  if(!roamSame222(S,j)){
    if(PCP.wildShinyEnemy(S.adv)||S.adv?.battle?.roam||S.adv?.pending||S.adv?.event||S.adv?.zone||S.adv?.league||S.adv?.tower){roamSchedule222(3000);return}
    if(j.lastRepair&&now-j.lastRepair<60000)return roamStop222('主队连续变化，已停止以免反复换队');
    j.lastRepair=now;roamBusy222=true;idleQueue416?.changed();
    try{
      const guard=()=>{const live=roamRead222();return safe()&&!!live&&roamOwner222(live)===j.owner&&!!PCP.roamTarget222(live,j.id)&&!PCP.wildShinyEnemy(live.adv)&&!live.adv?.battle?.roam};
      const result=await mapActions.restore224(j,guard);
      if(roamJob222!==j)return;
      const after=roamRead222();
      if(after&&roamOwner222(after)===j.owner&&roamSame222(after,j)&&
         (after.adv?.battle?.roam||after.adv?.pending||PCP.wildShinyEnemy(after.adv))){
        roamPaint222('主队已核对，等待遭遇结束');return;
      }
      if(!result.ok||!roamSame222(after,j))return roamStop222(result.msg||'主队未确认，已停止');
      document.querySelector('#tabs [data-screen="adventure"]:not(.locked)')?.click();
    }finally{roamBusy222=false;roamSchedule222(1200)}
    return;
  }
  if(j.pending){
    if(PCP.berryReceipt510(S,j.pending,now)){j.pending=null;j.used++}
    else if(now-j.pending.time>12000){return roamStop222('树果使用未获回执，已停止，避免重复消耗')}
    else{roamSchedule222(1000);return}
  }
  if(S.adv?.capture?.on===false){roamPaint222('请先打开游戏捕获');roamSchedule222(5000);return}
  const step=PCP.roamStep222(S,j.id,now,j.berry&&j.used<8);
  if(step.type==='stay'||step.type==='wait'){
    j.wait226=null;
    const ahead=step.type==='stay'?S.adv.nodes?.slice(S.adv.node).findIndex(n=>+n.roamer===j.id):-1;
    roamPaint222(step.type==='stay'?'在目标章节挂机'+(ahead>=0?' · 距遭遇 '+ahead+' 格':''):S.adv?.battle?.roam?'游走战斗中':'等待当前位置更新／战斗结束');
    roamSchedule222(step.type==='stay'&&ahead>2?3000:1000);return;
  }
  if(step.type!=='travel'&&step.type!=='restart'&&step.type!=='berry')return roamStop222('游走目标已结束');
  const w=j.wait226;
  if(w&&w.ch===step.ch&&w.until===step.until&&w.node===S.adv.node&&now-w.at<30000){
    roamSchedule222(2000);return;
  }
  j.wait226=null;
  const lease=autoTake('roam222',15000);
  if(!lease){roamSchedule222(2000);return}
  roamBusy222=true;idleQueue416?.changed();
  try{
    // Re-read the native save immediately before every native action. Do not
    // reuse an expired location or an earlier inventory/team read.
    const valid=()=>{
      if(!safe()||!control20.valid(lease))return false;
      const live=roamRead222();
      if(!live||roamOwner222(live)!==j.owner||!roamSame222(live,j)||live.adv?.capture?.on===false)return false;
      const next=PCP.roamStep222(live,j.id,Date.now(),j.berry&&j.used<8);
      return next.type===step.type&&next.ch===step.ch&&next.until===step.until;
    };
    if(!valid())return;
    if(step.type==='berry'){
      if(!document.querySelector('#screen-adventure.active')){
        document.querySelector('#tabs [data-screen="adventure"]:not(.locked)')?.click();return;
      }
      const cell=document.querySelector('#bag-panel .bag-cell.berry[data-k="rowap-berry"]:not(.empty):not([disabled])');
      if(!cell||!valid()){if(!cell&&++j.berryMissing>=3){j.berry=false;roamPaint222('未找到游走树果入口，继续追踪但不自动用果')}else roamPaint222('等待游走树果入口');return}
      j.berryMissing=0;
      j.pending=PCP.berryStart510(roamRead222(),'rowap-berry',Date.now());
      if(!j.pending){roamPaint222('树果库存或效果已变化，等待核对');return}
      roamPaint222('使用游走树果，等待游戏回执');cell.click();return;
    }
    roamPaint222(step.type==='restart'?'本章已无目标，重开继续追踪':'追踪到新章节 '+step.ch+'，正在切换');
    // Use the existing checked cross-region map navigation. Restart only after the last matching node.
    const result=await wlClickMapChapter(step.ch,step.reg,step.type==='restart'?'restart':'switch',valid,false,null,null,S.adv.chapter);
    if(!result.ok){const key=step.type+':'+step.ch+':'+step.until;if(j.failKey!==key){j.failKey=key;j.fail=0}if(!result.aborted&&++j.fail>=3){roamPaint222('等待章节入口恢复，30 秒后再试');roamSchedule222(30000)};return}
    j.fail=0;
    const arrived=await wlWaitDom(()=>{const a=roamRead222()?.adv;return roamJob222!==j||a?.chapter===step.ch&&(step.type!=='restart'||a.nodes?.slice(a.node).some(n=>+n.roamer===j.id)||a.battle?.roam===j.id)},6000,150);
    if(!arrived&&roamJob222===j){
      const latest=roamRead222(),target=PCP.roamTarget222(latest,j.id,Date.now());
      if(!latest||!target||target.ch!==step.ch||target.until!==step.until)return;
      // Never send a duplicate restart against the same unconfirmed save.
      j.wait226={ch:step.ch,until:step.until,node:S.adv.node,at:Date.now()};
      roamPaint222('等待地图同步，追踪仍开启');return;
    }
    if(roamJob222===j&&arrived&&control20.valid(lease)){
      window.__pcpFlow108?.arrive179?.(step.ch,S.trainer);
      document.querySelector('#tabs [data-screen="adventure"]:not(.locked)')?.click();
      offerSave('roam222-arrival',true);
      roamPaint222('已到目标章节，等待游走遭遇');
      if(fr)collapse();
    }
  }finally{roamBusy222=false;autoFree('roam222',lease);roamSchedule222(1200)}
}
onWin('pcp-save-ready',()=>{if(roamJob222&&!roamBusy222)roamSchedule222(300)});
onWin('pcp-interrupt200',()=>{
  if(!roamJob222)return;
  if(!paused&&!pureAFK&&!dead()&&(document.hidden||navigator.onLine===false)){
    roamPaint222('等待回到前台或恢复网络');roamSchedule222(4000);return;
  }
  roamStop222('已暂停游走追踪');
});
onWin('pointerdown',e=>{if(roamJob222&&e.isTrusted&&e.target.closest?.('#screen-map .mp-go,#screen-map .mp-restart,#team-slots .slot,#pc-grid .pc-cell'))roamStop222('手动接管，已停止游走追踪')},true);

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

async function travelToChapter(ci,allowed=null,why108='手动前往',feedback178=null){
  const travelId=routeId106;
  const ch=wildData?.ch.find(c=>c.i===ci)||PCFarm150.chapter162(ci);
  const report=msg=>{feedback178?.(msg);fr?.contentWindow?.postMessage({pcp:'chapter-result',tk:PCP_TK,msg},'*')};
  let lastRaw178,adv178,trainer179;
  function currentAdv178(){
    const raw=rawSave();
    if(raw!==lastRaw178){
      lastRaw178=raw;adv178=null;
      try{const live=JSON.parse(raw);adv178=live?.adv;trainer179=live?.trainer}catch(_){}
    }
    return adv178;
  }
  function check(){
    if(dead()||paused||document.hidden||travelId!==routeId106||(!fr&&!allowed)||allowed&&!allowed())return '请先恢复游戏和插件';
    if(document.querySelector('#modal-root.open,#evt-pick.open'))return '请先处理游戏弹窗';
    if(!routeFree106())return '正在狙击或接管，暂不切图';
    const a=currentAdv178();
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
    const result=await wlClickMapChapter(ci,ch.reg,'switch',()=>!check(),false,null,null,feedback178?currentAdv178()?.chapter:null);
    if(!result.ok)return report(check()||result.msg||'状态已变化，已取消切图');
    const done=await wlWaitDom(()=>travelId!==routeId106||currentAdv178()?.chapter===ci,8000,150);
    if(!done)return report('已点击前往，尚未确认章节变化');
    if(dead()||paused||document.hidden||travelId!==routeId106||globalThis.__pcpCasinoHold164?.()||!control20.valid(lease20))return;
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
    .mon-card .dc-candy:has(>img[src*="exp-candy-"]){touch-action:none;translate:none!important;-webkit-touch-callout:none}
    .mon-modal:has([data-pcp="candy-green"]){max-height:min(calc(100dvh - 32px),var(--pcp-feed-height,100dvh))}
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
      const candy=v.goal.idle?'暂时保留口味':v.full?'主攻已满 · 保留口味':v.flavor||v.minus?'保留口味 · 补'+careData.taste.rules.stats[v.goal.plus]:'彩虹未达标';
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
onVis(schedule95);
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
    if(Number.isFinite(+p.scale))PREF.scale=String(Math.min(140,Math.max(70,+p.scale)));
    if(Number.isFinite(+p.font224))PREF.font224=Math.max(80,Math.min(130,+p.font224));
    if(p.mode)PREF.mode=p.mode;
    if(p.widthPct!=null)PREF.widthPct=+p.widthPct;
    else if(['40','50','60','100'].includes(String(p.width))){PREF.widthPct=+p.width;if(+p.width>=100)PREF.mode='below'}
    stSet({pcpPref:{...PREF}});layout()}
});

let XPT=null;loadDataOnce('xp').then(j=>{XPT=j;window.__pcpXPT=j}).catch(()=>{});
let MEGA=null;Promise.all([loadDataOnce('mega'),loadDataOnce('species').catch(()=>null)]).then(([j,sj])=>{MEGA={mega:j,species:sj?{sp:Object.fromEntries(Object.entries(sj.sp||{}).map(([k,v])=>[k,{n:v&&v.n}]))}:null};window.__pcpMEGA=MEGA;syncBanner494()}).catch(()=>{});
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
    const hasOrd=PCP.ownCnt(state,key,false)>0,hasSh=PCP.ownCnt(state,key,true)>0;
    const raidOdds=raid?PCP.chapterOdds441(raid,state,live):null;
    const pct=v=>+(v*100).toFixed(3)+'%';
    const wildDry=drop?PCP.wildGemDry(state,tag,[].concat(drop.gem),count):0;
    const odds=raid?(raidOdds?[raidOdds.n?'普通首领 '+pct(raidOdds.n.rate):'',raidOdds.s?'异色首领 '+pct(raidOdds.s.rate):''].filter(Boolean).join(' / '):'团战进度待同步'):spot?pct(PCP.spotChance(rate,state.qd?.[key]??(hasOrd||hasSh?0:count))):pct(PCP.wildGemChance(rate,wildDry))+'（下次有效击败）';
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
    row.progress=raid?'已打 '+count+' 场（含战败）':`已累计 ${count} ${unit}`+(drop?` · 连续未掉 ${wildDry} 次`:'');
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
    if(raid&&!raidOdds){row.progress+=' · 团战进度待同步';continue}
    if(!roll){row.progress+=' · 缺训练家数据，暂不能预测';continue}
    let hit;
    if(raid)hit=PCP.predictRaid(roll,key,raidOdds.attempts,rate,live.raidShiny,state,raid.shiny,raid.gem!=null)?.stone;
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
  let lastCard=null,lastKey='',pending=0,loading=null;
  async function paint(){
    pending=0;
    if(document.hidden||paused||dead())return;
    const card=document.querySelector('.dc-evo-nav .dexcard.v2');
    if(!card){lastCard=null;return}
    const src=card.querySelector('.dc-hero img.spr')?.getAttribute('src')||'';
    const id=Number(src.match(/\/(\d+)\.(?:gif|png|webp)(?:\?|$)/)?.[1]||card.querySelector('.evo.cur[data-evo]')?.dataset.evo);
    if(!id||!saveObject)return;
    const now=Date.now(),state=saveObject;
    const stamp=JSON.stringify([id,Math.floor(now/3600000),state.mega,state.mega?.qb&&state.stats?.battles,state.casinoCount,state.towerRecord,state.trainer?.since,state.trainer?.id]);
    if(lastCard===card&&lastKey===stamp)return;
    loading ||= Promise.all(['mega','live','route'].map(loadDataOnce));
    const data=await loading;
    if(!card.isConnected||state!==saveObject)return;
    const rows=dexMegaRows(id,state,...data,now);
    lastCard=card;lastKey=stamp;
    card.querySelector('[data-pcp="dexmega"]')?.remove();
    if(!rows.length)return;
    const panel=document.createElement('div');panel.dataset.pcp='dexmega';
    panel.style.cssText='margin:8px 0;color:#eaf2ff;background:#182339;border:1px solid #435778;border-radius:12px;text-align:left;font:13px/1.55 system-ui,sans-serif;overflow-wrap:anywhere';
    for(const row of rows){
      const box=document.createElement('div');box.style.cssText='padding:8px 12px;border-top:1px solid #ffffff18';panel.append(box);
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
    }
    card.querySelector('.dc-top')?.after(panel);
  }
  function schedule(){clearTimeout(pending);pending=setTimeout(()=>paint().catch(()=>{loading=null}),60)}
  document.addEventListener('click',event=>{if(event.target.closest?.('.dex-cell,#dex-last,[data-dex],.dc-evo-nav'))schedule()},true);
  document.addEventListener('keydown',event=>{if(event.key==='ArrowLeft'||event.key==='ArrowRight')schedule()},true);
  window.addEventListener('pcp-save-ready',()=>{if(lastCard?.isConnected)schedule()});
  const modalRoot=document.getElementById('modal-root');
  if(modalRoot)new NativeObserver(schedule).observe(modalRoot,{childList:true});
  onWin('pcp-pause',()=>{if(!paused)schedule()});
  schedule();
}
installDexMega();
const bar=document.createElement('div');bar.setAttribute('data-pcp','banner');
Object.assign(bar.style,{position:'fixed',top:'6px',left:'50%',transform:'translateX(-50%)',zIndex:2147483645,display:'flex',flexDirection:'column',gap:'6px',maxWidth:'min(560px,94vw)',pointerEvents:'none'});
document.documentElement.appendChild(bar);window.__pcpBar=bar;layout();
let BMINI={};
let DIS={};stGet('pcpDismiss').then(o=>{DIS=o.pcpDismiss||{};syncBanner494()});
let TSIG='',bannerTimer=0,TIN={};async function tick(force){const o=await MEMP;if(!panelActive||paused||document.hidden||dead())return;const now=Date.now();
  // 0.4.21 偷懒：快照、提醒设置、已关掉的提醒和分钟数都没变时，不重算全部提醒（边界时刻另有定时器 force 触发）
  const tk=Math.floor(now/60000)+'|'+Object.keys(DIS).length;if(!force&&o.pcpSnap===TIN.snap&&o.pcpRem===TIN.rem&&tk===TIN.k){window.__pcpTickStats.remSkip++;return}TIN={snap:o.pcpSnap,rem:o.pcpRem,k:tk};window.__pcpTickStats.remRun++;const P=PCR.norm(o.pcpRem);
  const ev=PCR.events(o.pcpSnap,P,MEGA,now);const due=PCR.due(ev,now).filter(e=>!DIS[e.key]);
  // PCR.events is sorted. Include the lead-in countdown as well as active windows.
  const next0=ev.find(e=>e.at>now);
  clearTimeout(bannerTimer);bannerTimer=0;
  let nextAt=next0?.at??Infinity;
  for(const e of ev){
    if(e.startMs>now&&e.startMs<nextAt)nextAt=e.startMs;
    if(e.endMs>now&&e.endMs<nextAt)nextAt=e.endMs;
  }
  // Future Mega windows only enter PCR.events within 48 hours. A quiet panel
  // with every other reminder disabled still needs to discover them in time.
  if(P.on.mega&&MEGA?.mega&&o.pcpSnap)nextAt=Math.min(nextAt,now+86400000);
  const liveCountdown=P.banner&&due.slice(0,3).some(e=>e.kind==='mega');
  if(liveCountdown||P.ring&&next0&&next0.at-now<60*60000)nextAt=Math.min(nextAt,now+(60000-now%60000));
  else if(P.ring&&next0)nextAt=Math.min(nextAt,next0.at-60*60000);
  if(Number.isFinite(nextAt))bannerTimer=setTimeout(()=>{bannerTimer=0;tick(true).catch(()=>{})},Math.max(10,Math.min(2147483647,nextAt-now+10)));
  // 0.2.9.6：要显示的提醒和上次一样就什么都不动（以前每 20 秒把顶部提醒整块删掉重画）
  const sig=(P.banner?due.slice(0,3).map(e=>e.key+'|'+e.title+'|'+e.body+(BMINI[e.key]===true?'m':'')).join(','):'')+'|'+due.length+'|'+(next0?next0.key+Math.floor((next0.at-now)/60000):'');
  if(!force&&sig===TSIG)return;TSIG=sig;
  bar.textContent='';
  // 0.2.9.2：顶部提醒改成一行小胶囊，约 6 秒后缩成小圆标（点一下展开），✕ 关掉后按提醒记住
  if(P.banner)for(const e of due.slice(0,3)){const d=document.createElement('div');d.setAttribute('data-pcp','toast');const mini=BMINI[e.key]===true;
    d.style.cssText='pointer-events:auto;display:flex;align-items:center;gap:6px;align-self:center;background:'+(e.urgent?'#7a3b12':'#1c2a52')+';color:#fff;border:1px solid '+(e.urgent?'#ffb84d':'#6ab0ff')+';border-radius:16px;padding:'+(mini?'3px 9px':'3px 6px 3px 10px')+';font:14px/1.35 sans-serif;box-shadow:0 3px 10px #000a;max-width:min(520px,92vw);cursor:pointer';
    const ic=(String(e.title).match(/交换/)?'🔁':String(e.title).match(/超级石/)?'💎':'🔔');
    if(mini){Object.assign(d.style,{minWidth:'44px',minHeight:'44px',boxSizing:'border-box',justifyContent:'center',fontSize:'21px'});d.textContent=ic;d.title=e.title+' · '+e.body;d.addEventListener('click',()=>{BMINI[e.key]=false;tick(1).catch(()=>{})})}
    else{const t2=document.createElement('span');t2.textContent=ic+' '+e.title+' · '+e.body;t2.style.cssText='white-space:nowrap;overflow:hidden;text-overflow:ellipsis';d.appendChild(t2);
      const x=document.createElement('button');x.textContent='✕';x.title='关掉这条提醒（不影响游戏）';x.style.cssText='border:0;background:transparent;color:#fff;font:bold 14px sans-serif;cursor:pointer;padding:0 4px';
      x.addEventListener('click',ev2=>{ev2.stopPropagation();DIS[e.key]=now;const ks=Object.keys(DIS);if(ks.length>200)for(const k of ks.slice(0,ks.length-200))delete DIS[k];stSet({pcpDismiss:DIS});d.remove();tick(true).catch(()=>{})});d.appendChild(x);
      setTimeout(()=>{BMINI[e.key]=true;if(d.isConnected)tick(1).catch(()=>{})},6000)}
    bar.appendChild(d)}
  badge.style.display=due.length?'block':'none';badge.textContent=due.length;try{window.__pcpBallN&&window.__pcpBallN(due.length)}catch(e){}
  const next=next0;let fill=0;if(P.ring&&next&&next.at-now<60*60000)fill=Math.round((1-(next.at-now)/(60*60000))*100);
  btn.style.background=fill>0?`linear-gradient(to top,#ffb84d ${fill}%,#6ab0ff ${fill}%)`:'#6ab0ff';btn.title=next?`最近一条提醒：${next.title}（北京时间 ${PCR.HM(next.at)}）`:'';}
MEMSUB.push(()=>{if(panelActive)tick().catch(()=>{})});
const syncBanner494=()=>{
  clearTimeout(bannerTimer);bannerTimer=0;
  if(panelActive&&!paused&&!document.hidden&&!dead())tick(true).catch(()=>{});
};
onVis(syncBanner494,{onDead:true});
onWin('pcp-pause',syncBanner494);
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
  let ticket=sleeping;
  function flush(){try{sessionStorage.setItem(key,JSON.stringify({ticket,history}))}catch(_){}}
  const owner=()=>PCP.ugOwner(saveSnapshot);
  const blocked=()=>dead()||paused||document.hidden||navigator.onLine===false||!queueReady||conflict103()||!tabOwner.tick();
  let seenApplied=0,seenOwner=null,seenAt=0;
  function noteState(now){
    // Only remember a fresh generation. Never derive the clock from an old event schedule.
    if(seenApplied===saveApplied||saveApplied!==saveSequence||!saveSnapshot||!saveObject)return;
    seenApplied=saveApplied;seenOwner=owner();seenAt=now;
  }
  function resumeClock498(s,now){
    const at=Number.isFinite(s.readAt)?s.readAt:seenAt||prior;
    if(!at||now<at)return true;
    const before=new Date(at),after=new Date(now);
    if(before.getDate()!==after.getDate()||before.getMonth()!==after.getMonth()||
       before.getFullYear()!==after.getFullYear())return true;
    // Paris midnight is on a UTC hour. The full snapshot also contains hourly
    // weather, local day/night and timed buffs. Lock-only mode has no such plan.
    const newHour=Math.floor(at/3600000)!==Math.floor(now/3600000);
    if(pureAFK)return newHour&&PCP.ugDate(at)!==PCP.ugDate(now);
    if(newHour||before.getHours()!==after.getHours())return true;
    for(const key in saveObject.buffs){
      const end=+saveObject.buffs[key]?.until;
      if(end>at&&end<=now)return true;
    }
    return false;
  }
  function keep(p){
    if(!p?.resume&&!ticket&&!sleeping)return;
    ticket=p?.owner&&p.resume?{at:Date.now(),owner:p.owner,resume:p.resume,detail:p.detail}:null;
    if(!ticket)sleeping=null;
    flush();
  }
  function suspend(){
    epoch++;resetClock=true;noteState(Date.now());
    const job=pending105?.resume?pending105:window.__pcpResetTicket108?.();
    const saved=job?.resume?{owner:job.owner,resume:job.resume,detail:job.detail,at:Date.now()}:sleeping;
    cancelRoute106();
    if(saved){ticket=sleeping=saved;flush()}
  }
  function wake(source){
    epoch++;resetClock=true;
    if(dead()||document.hidden||paused||navigator.onLine===false||conflict103())return;
    const raw=rawSave();
    if(!raw)return;
    const now=Date.now(),s=saveSnapshot,last=history.at(-1);
    const mustRefresh=!saveObject||!s||!saveApplied||!saveRaw||!!s.lockOnly!==pureAFK||
      saveBusy||saveApplied!==saveSequence||sleeping||pending105?.resume||
      (last&&pending(last))||wildLockRec?.status==='sync31'||hunt?.pending||roamJob222?.pending||
      (AUTO.who&&AUTO.until>now);
    // The parsed object and the snapshot must still belong to this generation.
    const trainer=saveObject?.trainer,id=owner();
    const mismatch=(seenApplied===saveApplied&&seenOwner&&id!==seenOwner)||
      (trainer&&PCP.ugOwner({seed:{since:trainer.since??'',id:trainer.id??''}})!==id);
    const force=!!(mustRefresh||mismatch||resumeClock498(s,now));
    if(force||raw!==saveRaw){offerSave('resume-108',force,raw);return}
    noteState(now);
    // A visibility change already delivered the separate high-priority wild check.
    if(source!=='vis'&&wildLock)wildLockTick();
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
    noteState(now);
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
  function resolveWild501(ci,kind,trainer,ok){
    const row=history.at(-1),now=Date.now();
    if(!row||!pending(row)||row.to!==ci||row.kind!==kind)return;
    if(trainer&&PCP.ugOwner({seed:{since:trainer.since??'',id:trainer.id??''}})!==row.owner)return;
    row.outcome=ok?'已确认':'未确认';row.finished=now;flush();
  }
  return {pulse,recall,suspend,wake,keep,blocked,begin,arrive179,resolveWild501,
    note20:reason=>control20.note('resume','reset',AUTO.serial,reason),
    waiting:()=>!!sleeping,history:id=>history.filter(r=>r.owner===id).slice(-16).reverse().map(({at,to,from,kind,reason,outcome})=>({at,to,from,kind,reason,outcome}))};
}
window.__pcpFlow108=routeSession108();
onWin('offline',()=>window.__pcpFlow108.suspend());
onWin('online',()=>window.__pcpFlow108.wake('online'));
onWin('pageshow',e=>{if(e.persisted)window.__pcpFlow108.wake('pageshow')});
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
// Record a trip only after our own map click. A user gesture cancels the
// return even if the player later revisits the same screen or chapter.
let captureTrip441=null,captureEpoch441=0;
function captureScreen441(){
  return !!document.querySelector('#screen-adventure.active,#screen-map.active')&&
    !document.querySelector('#screen-casino.active,#screen-raid.active,#evt-pick.open,html.sleeping,.sleep-fx');
}
function captureStart441(s,to,reset=false){
  const owner=PCP.ugOwner(s),ch=s?.story?.chapter??s?.rst?.ch;
  if(!owner||!Number.isInteger(ch)||!Number.isInteger(to)||s.rst?.why||s.story?.activity||!captureScreen441())return null;
  const previous=!reset&&captureTrip441?.owner===owner&&captureTrip441.to===ch?captureTrip441:null;
  return {owner,epoch:captureEpoch441,to,from:previous?.from??(reset&&ch===to?83:ch)};
}
function captureLive441(trip){
  return !!trip&&trip.epoch===captureEpoch441&&trip.owner===PCP.ugOwner(saveSnapshot)&&captureScreen441();
}
function captureReturn441(reason,trip=captureTrip441){
  if(trip===captureTrip441)captureTrip441=null;
  if(!captureLive441(trip)||trip.from===trip.to||(saveSnapshot.story?.chapter??saveSnapshot.rst?.ch)!==trip.to||
     saveSnapshot.story.unlocked<trip.from||saveSnapshot.rst?.why||saveSnapshot.story.activity)return false;
  home105(reason,null,{capture441:trip});
  return pending105?.detail?.capture441===trip;
}
// Only a trusted page exit exports a confirmed Rotom trip. Consume it once
// on reload so a new tab inheriting sessionStorage cannot adopt a live trip.
const returnKey452='pcp.return452',returnTTL452=8*3600000;
let recall452=null;
try{
  const raw=sessionStorage.getItem(returnKey452);
  sessionStorage.removeItem(returnKey452);
  if(raw&&!paused&&!pureAFK&&performance.getEntriesByType('navigation')[0]?.type==='reload'){
    const t=JSON.parse(raw);
    if(t?.owner&&Number.isInteger(t.from)&&t.from>=0&&t.from!==t.to&&
       Number.isSafeInteger(t.at)&&typeof t.queued==='boolean'&&
       PCP.rotomRoutes.some(r=>r.id===t.id&&r.chapter===t.to))recall452={...t,epoch:captureEpoch441};
  }
}catch(_){}
function returnValid452(t){
  const age=Date.now()-t.at,s=saveSnapshot;
  return age>=0&&age<=returnTTL452&&captureLive441(t)&&s.story?.chapter===t.to&&
    saveObject?.adv?.chapter===t.to&&s.story.unlocked>=t.from&&s.story.unlocked>=t.to&&
    !s.story.activity&&!s.rst?.why&&!paused&&!pureAFK;
}
onWin('pagehide',e=>{
  if(!e.isTrusted||e.persisted||travellingHome105||tabOwner.blocked)return;
  const queued=pending105?.detail?.capture441;
  const t=queued||recall452||mapActions.capture441.active?.();
  if(!t?.id||t.from===t.to||!wildFresh()||!returnValid452(t))return;
  const {owner,from,to,id,at}=t;
  try{sessionStorage.setItem(returnKey452,JSON.stringify({owner,from,to,id,at,queued:!!queued||!!t.queued}))}catch(_){}
},true);
function recallReturn452(){
  const t=recall452,s=saveSnapshot;
  if(!s||s.lockOnly||!wildFresh())return;
  if(!returnValid452(t)||pending105||window.__pcpAutoResetState?.()?.on||window.__pcpFlow108?.waiting()){
    recall452=null;return;
  }
  if(window.__pcpFlow108?.blocked())return;
  const rule=PCP.rotomRoutes.find(r=>r.id===t.id),a=saveObject.adv;
  const caught=s.dexCaught?.includes(t.id)||s.dexShiny?.includes(t.id);
  if(!caught){
    if(PCP.eventOpen104(rule,s,Date.now())){
      if(t.queued)recall452=null;
      return;
    }
    if(!a.nodes?.length||a.event||a.pending||
       a.nodes.some((n,i)=>i>=a.node&&n?.type==='static'&&n.once===rule.key&&+n.id===t.id))return;
  }
  recall452=null;
  captureReturn441(caught?'已捕获':'本时段已结束',t);
}
function captureHuman441(e){
  if(!e.isTrusted)return;
  if(e.target?.closest?.('[data-a=stop],[data-a=go],[data-a=trip],[data-a=tgt]'))recall452=null;
  if(e.target?.closest?.('[data-pcp=shiny306],[data-pcp=autorst]'))return;
  captureEpoch441++;captureTrip441=null;recall452=null;
  if(pending105?.detail?.capture441){if(travellingHome105)routeId106++;cancel105()}
}
for(const event of ['pointerdown','keydown','click'])onWin(event,captureHuman441,true);
window.__pcpScheduled110=()=>!!(pilot7?.on||pending105||travellingHome105);
function stoneBusy106(){
  return !!(window.__pcpFlow108?.waiting()||pending105?.resume||pending105?.detail?.giant83||pending105?.detail?.capture441||window.__pcpAutoResetState?.()?.on||window.__pcpStoneTravel105?.());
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
  if(pilot7?.on&&pilot7.owner===owner&&pilot7.night301){
    const p=pilot7;p.skip301=Math.floor((Date.now()-p.start)/1800000);
    p.plan=null;p.nextMap=0;pilotSave7();return;
  }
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
  if(resume)window.__pcpFlow108?.keep(pending105);else if(detail?.giant83)pinGiant83(owner);else if(!detail?.capture441)idleReceipt164(owner);
}
function cancel105(){pending105=null;window.__pcpFlow108?.keep(null)}
window.__pcpPatrol164=()=>!!pending105?.patrol;
window.__pcpIdle105=()=>!pending105?'':pending105.notice||pending105.reason+(pending105.resume?' · 待恢复刷石':pending105.detail?.giant83||pending105.detail?.capture441?.from===83?' · 返回巨人洞窟':pending105.detail?.capture441?' · 返回原挂机点':' · 空闲智能选图');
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
onWin('visibilitychange',()=>{if(document.hidden)suspendRoute108();else window.__pcpFlow108?.wake('vis')},true);
onWin('pagehide',suspendRoute108);
for(const event of ['pcp-pause','pcp-afk'])onWin(event,e=>{if(e.detail){recall452=null;cancelRoute106()}});
function idleTick105(){
  if(recall452)recallReturn452();
  if(window.__pcpRoamActive222?.())return;
  const p=pending105;
  const trip=p?.detail?.capture441;
  if(trip&&(!captureLive441(trip)||trip.id&&(Date.now()<trip.at||Date.now()-trip.at>returnTTL452)))return cancel105();
  if(!p||travellingHome105||Date.now()<p.after||window.__pcpFlow108?.blocked())return;
  const s=saveSnapshot;
  if(paused||dead())return cancel105();
  if(pureAFK||document.hidden)return;
  if(!s||s.lockOnly||!wildFresh())return;
  if(PCP.ugOwner(s)!==p.owner||window.__pcpAutoResetState?.()?.on)return cancel105();
  if(trip&&(s.story?.chapter!==trip.to||s.story.unlocked<trip.from||s.story.activity||s.rst?.why))return cancel105();
  const ready=()=>pending105===p&&!paused&&!pureAFK&&!document.hidden&&!dead()&&!conflict103()&&navigator.onLine!==false&&
    saveSnapshot&&PCP.ugOwner(saveSnapshot)===p.owner&&routeFree106()&&!pilotBusy7&&!window.__pcpStoneTravel105?.()&&
    !window.__pcpIsOpen?.()&&!saveSnapshot.rst?.battleShiny&&!saveSnapshot.rst?.why&&!saveSnapshot.training?.paused&&
    !saveSnapshot.candy?.run&&!saveSnapshot.bloc?.run&&!saveSnapshot.story?.activity&&!saveObject?.adv?.battle?.megaRaid&&
    !saveObject?.adv?.zone&&!saveObject?.adv?.event&&!saveObject?.adv?.league&&!saveObject?.adv?.tower&&!saveObject?.adv?.pending&&
    !(document.querySelector('#modal-root.open,#evt-pick.open')||wildDomGuard207(saveSnapshot?.rst))&&tabOwner.tick();
  if(!ready()||travelling||AUTO.who&&AUTO.until>Date.now()||!trip&&!document.querySelector('#screen-adventure.active'))return;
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
  if(p.detail?.giant83||trip){
    // A confirmed terminal result can return even with the automatic pilot on;
    // stoneBusy106 prevents the normal pilot from racing this route.
    const target=trip?.from??83;
    if(!(s.story?.unlocked>=target)||s.story.chapter===target)return cancel105();
    if(p.tries>=3)return cancel105();
    const valid=()=>ready()&&!window.__pcpAutoResetState?.()?.on&&
      !window.__pcpFlow108?.blocked()&&saveSnapshot.story?.unlocked>=target&&
      (!trip||captureLive441(trip)&&saveSnapshot.story.chapter===trip.to&&wildFresh()&&(!trip.id||returnValid452(trip)));
    if(!valid())return;
    travellingHome105=true;p.tries++;
    travelToChapter(target,valid,p.reason+(target===83?' · 返回巨人洞窟':' · 返回原挂机点')).then(ok=>{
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
mapActions={idleTick:idleTick105,roam224:{current:()=>roamJob222,roamOwner222,roamRead222,roamStart222,roamStop222,routeFree106,closePanel:()=>{if(fr)collapse()}},confirmLease20:control20.valid,remember:()=>window.__pcpFlow108?.keep(pending105),canYield:autoMayYield106,takeStone:takeStone106,routeFree:routeFree106,home:home105,cancel:cancel105,catalog:stoneCatalog104,travel:travelToChapter,raid:manualRaid90,yieldReset:text=>noteLockTrail(wildLock,saveSnapshot,text,Date.now(),'yield'),busy:()=>wildNav||travelling||!!hunt,wait:wlWaitDom,go:wlClickMapChapter};
window.__pcpOpen=(force)=>open(force!==false);
mapActions.capture441={start:captureStart441,live:captureLive441,finish:captureReturn441};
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
  // The large idle panel covers the activity grid on touch screens.
  // Reuse the same clock for this visit without rewriting saved preferences.
  let raidView416=false,priorMini416=false,hudPage418='';
  function setMini(on,temporary=false){
    const expanding=MINI&&!on;
    MINI=!!on;
    if(!temporary&&!raidView416)try{localStorage.setItem('pcpHudMini',MINI?'1':'0')}catch(_){}
    line.classList.toggle('mini',MINI);window.dispatchEvent(new Event('pcp-hud-view'));
    applySize();applyPos();
    if(expanding)window.__pcpBarRefresh?.();
  }
  window.__pcpSetMini=on=>setMini(on);
  raidHud416=()=>{
    if(dead()||document.documentElement.classList.contains('sleeping'))return;
    const page=document.querySelector('#screen-casino.active .cs-tabs,#screen-pension.active #pen-pc,#screen-tower.active #tower-root,#screen-underground.active #ug-root,#screen-raid.active #raid-root :is(.rh-hb,[data-raid-page])')?.closest('#screen-casino,#screen-pension,#screen-tower,#screen-underground,#screen-raid')?.id||'';
    if(hudPage418===page)return;
    const active=!!page;
    hudPage418=page;
    line.toggleAttribute('data-event416',active);
    if(raidView416===active){if(!POS)applyPos();return}
    raidView416=active;
    if(active)priorMini416=MINI;
    const next=active||priorMini416;
    if(MINI!==next)setMini(next,true);else if(!POS)applyPos();
  };
  let OP=0.78;try{const o=localStorage.getItem('pcpHudOp');if(o!=null&&Number.isFinite(+o))OP=Math.min(.95,Math.max(.25,+o))}catch(_){}
  const applyOp=()=>{window.__pcpHudOp=OP;line.style.setProperty('--pcp-op',String(OP))};
  const loadPos=()=>new Promise(r=>{let done=false;const fin=v=>{if(!done){done=true;r(v)}};try{const p=B.storage.local.get(['pcpToastPos','pcpHudOp'],o=>{if(o&&Number.isFinite(+o.pcpHudOp))OP=Math.min(.95,Math.max(.25,+o.pcpHudOp));fin(o&&o.pcpToastPos)});if(p&&p.then)p.then(o=>{if(o&&Number.isFinite(+o.pcpHudOp))OP=Math.min(.95,Math.max(.25,+o.pcpHudOp));fin(o&&o.pcpToastPos)},()=>fin(null))}catch(e){fin(null)}setTimeout(()=>{try{fin(JSON.parse(localStorage.getItem('pcpToastPos')||'null'))}catch(_){fin(null)}},1500)});
  // 0.2.9.17：透明度滑条搬到规划器大页面，这里只听存储变化并实时生效
  try{window.__pcpOnCh((c,a)=>{if(a==='local'&&c.pcpHudOp&&Number.isFinite(+c.pcpHudOp.newValue)){OP=Math.min(.95,Math.max(.25,+c.pcpHudOp.newValue));try{localStorage.setItem('pcpHudOp',String(OP))}catch(_){}applyOp()}})}catch(_){}
  let POSOK=false;loadPos().then(v=>{if(v&&Number.isFinite(v.x))POS=v;POSOK=true;applyOp();applyPos()});
  function clamp(x,y){
    return hudBounds466().limit(x,y);
  }
  // Share measurements only within one positioning pass.
  function hudBounds466(){
    const width=line.offsetWidth,height=line.offsetHeight;
    const w=width||40,h=height||30;
    const tabs=innerWidth<=640&&document.getElementById('tabs');
    const edge=tabs?.classList?.contains('side-nav')?tabs.getBoundingClientRect().top:0;
    const bottom=edge>innerHeight/2&&edge<innerHeight?edge:innerHeight;
    const xmax=innerWidth-w-4,ymax=bottom-h-4;
    return {width,height,limit:(x,y)=>({x:Math.max(4,Math.min(xmax,x)),y:Math.max(4,Math.min(ymax,y))})};
  }
  // 默认位置：左边有侧栏（宽屏）时贴在侧栏右边、顶部状态栏下面；窄屏贴左上。都不压按钮
  function defPos(){let x=8;try{const sd=document.querySelector('#side, aside.side, #sidebar');if(sd){const r=sd.getBoundingClientRect();if(r.width>60&&r.right<innerWidth*.6&&r.height>innerHeight*.3)x=Math.round(r.right+8)}}catch(e){}
    let y=Math.min(64,Math.max(8,innerHeight*.07));try{const hd=document.querySelector('#topbar, header, .topbar');if(hd){const r=hd.getBoundingClientRect();if(r.height>20&&r.bottom<200&&x>8)y=Math.round(r.bottom+6)}}catch(e){}
    return {x,y}}
  // 每轮只读取一次控件布局，优先保留原位置。
  const entrySelector456='#screen-raid.active [data-raid-drawer],#screen-map.active .mp-row[data-ch]';
  let FDC=null,FDT=0,FDW='';
  function freeDefault({width,height,limit}){
    const w=width||48,h=height||44,t=Date.now();
    const key=[innerWidth,innerHeight,w,h,hudPage418].join('/');
    if(FDC&&FDW===key&&t>=FDT&&t-FDT<20000)return FDC;
    FDT=t;FDW=key;
    if(MINI&&raidView416){
      // Prefer the empty space in the native header. Never cover save or settings.
      const bar=document.getElementById('topbar'),gap=bar?.querySelector('.tb-sep')?.getBoundingClientRect();
      if(gap&&gap.width>=w&&gap.top>=h/2)
        return FDC=limit(Math.round(gap.left+(gap.width-w)/2),Math.round(gap.top-h/2));
      const edge=bar?.getBoundingClientRect().bottom;
      if(innerWidth<=640&&edge>0&&edge<innerHeight/3&&h<=38)
        return FDC=limit(8,Math.ceil(edge));
    }
    const d=defPos(),choices=[limit(d.x,d.y)];
    for(const y of [d.y,innerHeight-h-8,(innerHeight-h)/2,8]){
      for(const x of [8,innerWidth-w-8])choices.push(limit(x,y));
    }
    const costs=choices.map(()=>0);
    const extra=raidView416?',.screen.active .map-head,#topbar .side-wallet,[data-pcp=tower-advice] summary,[data-pcp=training-fold]>summary':'';
    for(const el of document.querySelectorAll('button,[role=button],a,input,select,.info-tip,[data-pcp=market72] summary,'+entrySelector456+extra)){
      const widget=el.closest('[data-pcp]')?.dataset.pcp;
      const dispatch=el.hasAttribute('data-batch8');
      if(!dispatch&&widget&&!['training140','market72','tower-advice','training-fold'].includes(widget))continue;
      const r=el.getBoundingClientRect();
      if(!r.width||!r.height||r.bottom<0||r.top>innerHeight)continue;
      const entry=el.matches(entrySelector456);
      choices.forEach(({x,y},i)=>{
        const area=Math.max(0,Math.min(r.right,x+w+4)-Math.max(r.left,x-4))*Math.max(0,Math.min(r.bottom,y+h+4)-Math.max(r.top,y-4));
        if(area)costs[i]+=(dispatch?1000:entry?100:1)+area/(r.width*r.height);
      });
    }
    return FDC=choices[costs.indexOf(Math.min(...costs))];
  }
  function placeStyle443(key,value){
    const prior=line.style.getPropertyValue(key);
    // The CSSOM serializes 800 * .07 as 56px rather than 56.00000000000001px.
    const same=prior===value||prior.endsWith('px')&&value.endsWith('px')&&
      Math.abs(parseFloat(prior)-parseFloat(value))<=Number.EPSILON*Math.abs(parseFloat(value));
    if(same&&line.style.getPropertyPriority(key)==='important')return;
    line.style.setProperty(key,value,'important');
  }
  function applyPos(){
    line.classList.toggle('scrollable',!MINI&&line.scrollHeight>line.clientHeight);
    if(!POSOK&&!POS)return;
    const box=hudBounds466(),d=POS||freeDefault(box);
    const c=box.limit(d.right?innerWidth-box.width-4:d.x,d.bottom?innerHeight-box.height-4:d.y);
    placeStyle443('left',c.x+'px');
    placeStyle443('top',c.y+'px');
    placeStyle443('bottom','auto');
    placeStyle443('right','auto');
  }
  // 0.2.9.3：不再 6 秒后自动缩成小图标（0.2.9.2 变小就是因为这个，加上字号被压到 13–14px、只剩一行）
  function scheduleMini(positioned=false){
    clearTimeout(miniT);
    const changed=line.classList.contains('mini')!==MINI;
    if(changed){
      line.classList.toggle('mini',MINI);
      window.dispatchEvent(new Event('pcp-hud-view'));
      applySize();
    }
    // A mode change still needs a second clamp after the new size takes effect.
    if(!POS&&(!positioned||changed))applyPos();
  }
  // 拖动（手指和鼠标都行），拖到哪记到哪，始终留在屏幕里；拖动不算点击
  line.addEventListener('pcp-hud-layout',applyPos);
  // Game dialogs can hide the HUD while its position is being calculated.
  // Measure again once it has a real box, preserving an explicit drag position.
  if(typeof ResizeObserver==='function'){
    let lastBox='';
    const resize=new ResizeObserver(([entry])=>{
      if(dead()||!line.isConnected){resize.disconnect();return}
      const box=entry.contentRect,stamp=box.width+'x'+box.height;
      if(!box.width||!box.height){lastBox='';return}
      if(stamp===lastBox||dg||rz)return;
      lastBox=stamp;applyPos();
    });
    resize.observe(line);
  }
  onWin('pcp-panel140',()=>{if(!POS&&!dg&&!dead()){FDC=null;applyPos()}});
  // A scroll can put the confirmation under the HUD after the picker is drawn.
  let avoidFrame300=0;
  onWin('scroll',()=>{
    if(avoidFrame300||POS||dg||dead()||document.hidden||!document.querySelector('[data-batch8]'))return;
    avoidFrame300=requestAnimationFrame(()=>{
      avoidFrame300=0;
      const btn=document.querySelector('[data-batch8]');
      if(!btn||POS||dg||dead())return;
      const a=btn.getBoundingClientRect(),b=line.getBoundingClientRect();
      if(a.right>b.left&&b.right>a.left&&a.bottom>b.top&&b.bottom>a.top){FDC=null;applyPos()}
    });
  },true);
  function restoreMini(){setMini(false);scheduleMini();refresh().catch(()=>{})}
  let dg=null,miniGesture=null;
  let entryFrame456=0;
  function avoidEntry456(){
    if(entryFrame456||POS||dg||dead()||document.hidden)return;
    if(!document.getElementById('screen-raid')?.classList.contains('active')&&
       !document.getElementById('screen-map')?.classList.contains('active'))return;
    entryFrame456=requestAnimationFrame(()=>{
      entryFrame456=0;
      if(POS||dg||dead()||document.hidden)return;
      const entries=document.querySelectorAll(entrySelector456);
      if(!entries.length)return;
      const b=line.getBoundingClientRect();
      for(const el of entries){
        const a=el.getBoundingClientRect();
        if(a.width&&a.height&&a.right>b.left&&b.right>a.left&&a.bottom>b.top&&b.bottom>a.top){
          FDC=null;applyPos();break;
        }
      }
    });
  }
  watchScreen('screen-raid',avoidEntry456,'[data-raid-drawer],.rh-pn');
  watchScreen('screen-map',avoidEntry456,'.mp-row[data-ch]');
  onWin('pointerdown',e=>{if(e.isTrusted&&e.isPrimary)miniGesture=null},true);
  // Touch browsers may synthesize mousedown after pointerup. Leave the clock in
  // place until the click is consumed, so a newly visible native select cannot
  // receive the same tap. A drag only consumes its own trailing click.
  onWin('click',e=>{
    if(!e.isTrusted||!MINI||!line.isConnected||dead())return;
    const gesture=miniGesture;miniGesture=null;
    if(!line.contains(e.target)||(!gesture&&!miniIc.contains(e.target)))return;
    if(!gesture&&e.detail)return;
    e.stopImmediatePropagation();e.preventDefault();
    if(!gesture||gesture.tap)restoreMini();
  },true);
  const NOOPEN_ALL='[data-window300],[data-pcp=hudgrip],[data-pcp=hud-lights],[data-pcp=hud-tl],[data-pcp=pause],[data-pcp=foot],[data-pcp=wgrid],[data-pcp=lvbox],[data-pcp=wlcancel],[data-pcp=wlnotice-x],button,select,input,a';let lastNoOpenDown=0;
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
      miniGesture={tap:!dg.moved&&Math.hypot(e.clientX-dg.x0,e.clientY-dg.y0)<6};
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
    POS=null;HSZ=defSize();HMAN=HSHR=false;hudMode=1;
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
  function applyHudMode(){line.dataset.mode=['small','medium','large'][hudMode];clock.title='缩成时钟';clock.setAttribute('aria-label',clock.title);}applyHudMode();
  Object.assign(clock.style,{fontVariantNumeric:'tabular-nums',fontWeight:'700',color:'#9ec1ff',letterSpacing:'.02em',minWidth:'3.2em'});
  const body=document.createElement('span');body.style.display='inline-flex';body.style.alignItems='center';body.style.gap='8px';body.style.minWidth='0';body.style.overflow='hidden';
  // 手机窄屏：底栏改成「时钟 + 最多三行」，每条信息单独一行，不再被右边截掉；电脑宽屏保持原来的一行
  const mcss=document.createElement('style');mcss.setAttribute('data-pcp','minbar-style');
  mcss.textContent=globalThis.pcpHudStyle220||'';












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
  let allRows=false;
  function showRows(){
    body.classList.toggle('show-detail',allRows);
    const items=body.querySelectorAll('.pcp-ml');
    const pin=body.querySelector('.pcp-ml[data-stone-pin]');
    const pos=pin?Array.prototype.indexOf.call(items,pin):-1;
    const limit=Math.max([1,2,5][hudMode],pos+1);
    const details=items.length<=limit&&hudMode!==2&&!!body.querySelector('.pcp-sub:not(.pcp-lock-info)');
    const hidden=!allRows&&items.length<=limit&&!details;
    const label=allRows?'收起信息':details?'详情':'另 '+Math.max(0,items.length-limit)+' 条';
    if(count.hidden!==hidden)count.hidden=hidden;
    if(count.getAttribute('aria-expanded')!==String(allRows))count.setAttribute('aria-expanded',String(allRows));
    if(count.textContent!==label)count.textContent=label;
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
  for(const [dest,text] of [['mega','💎 超级石'],['wild','✨ 闪光'],['ug','⛏ 地下'],['breed','🥚 饲育屋'],['train218','先练谁'],['find218','找功能']]){
    const b=document.createElement('button');b.type='button';b.textContent=text;
    b.onpointerdown=e=>e.stopPropagation();
    b.onclick=e=>{e.stopPropagation();const z=saveObject?.adv?.zone;
    window.__pcpOpenJump=dest==='train218'?(z?.foe?'bosses:target-'+z.foe:document.querySelector('#screen-tower.active .tw-body,#screen-raid.active .tw-body')?'tower:train':document.querySelector('#screen-raid.active .bb-boss')?'bloc:train':document.querySelector('#screen-raid.active .cr-hero')?'candy:train':'train218'):dest;window.__pcpOpen?.(true)};
    quick.appendChild(b);
  }
  mcss.textContent+='[data-pcp=minbar] [data-pcp=quick105]{display:flex;flex-wrap:wrap;order:7;flex:1 0 100%;gap:5px;min-width:0}[data-pcp=minbar] [data-pcp=quick105] button{border:1px solid #375369;background:#162b40;font:600 12px system-ui;color:#d5efff;padding:5px 1px;flex:1 0 56px;min-width:0;min-height:34px;border-radius:9px;cursor:pointer}[data-pcp=minbar].mini [data-pcp=quick105],[data-pcp=minbar][data-afk="1"] [data-pcp=quick105]{display:none!important}';
  line.append(quick);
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
      return (({caught:'✅ 已捕获 ',escaped:'未抓到 ',converted:'已转糖 ',landed:'已抓到 ',disabled:'未投球 ',missed:'⚠️ 未命中 '})[recent.status]||'🔎 记录不足 ')+recent.name;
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
    let egg=0,ug=0,berry=false,next=null;
    for(const h of rows){
      if(h.at>0&&h.at<=now){
        if(h.kind==='egg')egg++;
        else if(h.kind==='under')ug++;
        else if(h.kind==='berry')berry=true;
      }else if(h.at>now&&h.at-now<=900000&&(!next||h.at-next.at<0)&&
        (h.kind==='egg'||h.kind==='under'||h.kind==='berry'||h.kind==='mega'))next=h;
    }
    if(egg)return '🥚 可领 '+egg+' 颗';
    if(ug)return '⛏️ 可领 '+ug+' 队';
    if(berry)return '🍓 树果用完';
    if(env.afk)return '🌙 值守中';
    const stone=rows.find(h=>h.stoneKey&&h.left>0);
    if(stone)return '💎 '+stone.short+' · 余'+stone.left+'次';
    return next?({egg:'🥚 孵化',under:'⛏️ 归队',berry:'🍓 到期',mega:'💎 窗口结束'})[next.kind]+' '+Math.ceil((next.at-now)/60000)+'分':'';
  }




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
    const clockChanged=miniTime.textContent!==time,noteChanged=miniNote.textContent!==hint;
    if(!clockChanged&&!noteChanged)return;
    if(clockChanged)miniTime.textContent=time;
    if(noteChanged)miniNote.textContent=hint;
    const title='北京时间 '+time+(hint?' · '+hint:'')+' · 点按展开，拖动贴边';
    miniIc.title=title;
    miniIc.setAttribute('aria-label',title);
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
  onVis(syncMini);
  window.addEventListener('pagehide',()=>window.clearTimeout(pauseClock));
  let clockMinute=-1;
  const tickClock=()=>{const now=Date.now();try{window.__pcpHealth220?.(now)}catch(_){}const minute=Math.floor(now/60000);if(minute===clockMinute)return;clockMinute=minute;renderMini(now);const t=bjHM(now);if(clock.textContent!==t)clock.textContent=t;tickBoss441?.(now)};
  tickClockAFK=tickClock;tickClock();syncMini();hudInterval(()=>{if(pcpDead()||document.hidden)return;tickClock()},5000);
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
  // Reserve enough space above or below a centered confirmation on narrow screens.
  mcss.textContent+='html:has(#screen-underground.active [data-batch8]) [data-pcp=minbar]{min-height:0!important;max-height:calc(50dvh - 48px)!important;overflow-y:auto!important}';
  const routes300=new Map([
    ['hoenn:Route 112',{chapter:34,route:'Route 112',place:'112号道路'}],
    ['hoenn:Sommet du Mont Mémoria',{chapter:38,route:'Sommet du Mont Mémoria',place:'送神山顶'}]
  ]);
  function windowRows300(s,L,now){
    if(!s?.story||s.lockOnly)return [];
    const out=[],hour=3600000;
    // Weather and phase change on hour boundaries or when a roaming override ends.
    const expiry=Object.values(s.roam?.at||{}).map(x=>+x?.until).filter(t=>t>now).sort((a,b)=>a-b);
    function add(name,place,open,action){
      if(!open(now))return;
      let end=now;
      for(let i=0;i<25;i++){
        const next=(Math.floor(end/hour)+1)*hour;
        end=expiry.find(x=>x>end&&x<next)||next;
        if(!open(end)){out.push({name,place,end,action});return}
      }
      out.push({name,place,end:null,action});
    }
    if(L?.spots&&!PCP.stoneCheck(null,'',s).block){
      for(const item of L.spots){
        const k=item.gem;
        if(!item.when||PCP.ownCnt(s.mega,k,false)&&PCP.ownCnt(s.mega,k,true))continue;
        const rule=routes300.get(item.at);
        if(!rule||rule.chapter>s.story.unlocked)continue;
        const check=PCP.stoneCheck(L,k,s);
        if(check.waiting)continue;
        const action=check.block?'先让'+check.block.replace(/^还缺/,'')+'上场':check.left?'再打 '+check.left+' 场后重进':'进图找金色问号';
        add((L.gz[k]||k).replace('进化石',' Mega'),rule.place,t=>item.when==='night'?PCP.wildPhaseAt(t)==='night':PCP.stoneSky(rule.chapter,rule.route,t,s.roam)===item.when,action);
      }
    }
    if(s.wildGifts)for(const r of PCP.rotomRoutes){
      if(r.chapter>s.story.unlocked||s.dexCaught?.includes(r.id)||s.dexShiny?.includes(r.id))continue;
      if(r.id!==479&&!s.dexCaught?.includes(479)&&!s.dexLost?.includes(479)&&!s.wildGifts[r.key])continue;
      add(PCP.huntNames.get(r.id),r.place,t=>PCP.eventOpen104(r,s,t),'在自动重置里选它');
    }
    return out.sort((a,b)=>(a.end??Infinity)-(b.end??Infinity));
  }
  function windows300(s,L,now){
    const rows=windowRows300(s,L,now);
    if(!rows.length)return '';
    const text=r=>esc(r.name+' · '+r.place+(r.end?' · 余 '+Math.ceil((r.end-now)/60000)+' 分钟':''));
    return '<details data-window300 style="width:100%;box-sizing:border-box;color:#ffe49a;font:600 12px/1.5 system-ui;white-space:normal"><summary style="cursor:pointer;padding:5px 2px">'+text(rows[0])+(rows.length>1?'　另 '+(rows.length-1)+' 项':'')+'</summary>'+rows.map((r,i)=>'<div style="padding:3px;color:#d8efff">'+(i?text(r)+'　':'')+esc(r.action)+'</div>').join('')+'</details>';
  }
  let HSIG='',HIN={},loopSig='';async function refresh(){
    if(paused)return;
    if(window.__pcpIsOpen&&window.__pcpIsOpen()){if(line.style.display!=='none'){line.style.display='none';try{window.__pcpPlaceReset&&window.__pcpPlaceReset()}catch(_){}}return}
    const o=await MEMP;const hudStart=performance.now();try{const snap=saveSnapshot?.lockOnly?null:saveSnapshot;const now=Date.now(),meterLock=window.__pcpInstrumentLock?.();
    const guide107=MINI?null:window.__pcpHudGuide107?.(now);
    // 0.4.21 偷懒：快照、提醒设置、各模块的悬浮条行、窗口大小和分钟数都没变，就不重新组装悬浮条（倒计时按分钟显示，跨分钟才需要重排）
    {let wr='';try{const w=window.__pcpWildReminder&&window.__pcpWildReminder();wr=w?JSON.stringify(w):''}catch(_){}let wlh='';try{const w=window.__pcpWildLockHud&&window.__pcpWildLockHud();wlh=w?JSON.stringify(w):''}catch(_){}let wlnh='';try{const w=window.__pcpWildLockNoticeHud&&window.__pcpWildLockNoticeHud();wlnh=w?JSON.stringify(w):''}catch(_){}let lw='';try{const w=window.__pcpLoopWarning&&window.__pcpLoopWarning();lw=w?w.txt:''}catch(_){}loopSig=lw;
     const ik=[guide107?.join('|'),window.__pcpIdle105?.(),raidNote88(),MINI,document.documentElement.hasAttribute('data-pcp-safe'),window.__pcpMode8?.(),saveSnapshot?.wildN,saveSnapshot?.wildPace?.at,meterLock?.startN,window.__pcpStoneTarget?.()?.key,pureAFK,economy110,Math.floor(now/60000),HSZ?HSZ.w+'x'+HSZ.h:'',HMAN,innerWidth,OP,hudMode,window.__pcpWildSig||'',window.__pcpLvSig||'',lw,wr,wlh,wlnh,!!STORYDATA,!!window.__pcpMEGA].join('|');
     if(snap===HIN.snap&&o.pcpRem===HIN.rem&&window.__pcpFarm===HIN.farm&&ik===HIN.k&&line.style.display==='flex'){window.__pcpTickStats.hudSkip++;return}
     HIN={snap,rem:o.pcpRem,farm:window.__pcpFarm,k:ik};window.__pcpTickStats.hudRun++}
    const NOSNAP=!snap;
    if(line.dataset.afk!==(pureAFK?'1':'0'))line.dataset.afk=pureAFK?'1':'0';
    let hud=[];
    if(!pureAFK){
    const rem=PCR.norm(o.pcpRem);try{hud=PCR.hud(snap,window.__pcpMEGA||null,now,rem)}catch(e){}try{const fm=window.__pcpFarm||[];if(fm.length){let k=0;hud=hud.filter(h=>h.icon!=='💎'||k++<1)}hud=[...fm.slice(0,1),...hud.filter(h=>h.icon==='⛏️'&&/回来|领取/.test(h.txt)),...fm.slice(1),...hud.filter(h=>!(h.icon==='⛏️'&&/回来|领取/.test(h.txt)))]}catch(e){}
    hud=hud.filter(h=>!(h.kind==='under'&&/还能去/.test(h.txt))&&!(h.kind==='egg'&&/可以领/.test(h.txt)));
    const story=PCP.storyState(snap,STORYDATA,STORYLIVE);const storyOnly=!story||!story.cleared;if(line.dataset.story!==(storyOnly?'1':'0'))line.dataset.story=storyOnly?'1':'0';if(storyOnly)hud=[story?{icon:'📖',txt:'主线 · '+story.label,sub:(story.activity?'当前正在其他活动':story.nodeLabel?'当前节点：'+story.nodeLabel+(story.atGym&&story.leader?' · '+story.leader:''):story.here?'正在推进本章':'当前正在其他章节')+' · 点开规划器看主线推荐队与练级地图'}:{icon:'📖',txt:'正在读取主线进度'}];
    try{const warning=window.__pcpLoopWarning&&window.__pcpLoopWarning();if(warning)hud.unshift(warning)}catch(e){}
    try{const w=window.__pcpWildReminder&&window.__pcpWildReminder();if(w)hud.unshift(w)}catch(_){}
    }else if(line.dataset.story!=='0')line.dataset.story='0';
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
    // Only the clock and the short alert are visible. Avoid rebuilding its
    // hidden sibling and footer. Opening the bar refreshes the latest rows.
    if(MINI&&line.style.display==='flex'&&line.classList.contains('mini')){
      HSIG='';return;
    }
    const priorityLock=hud.some(row=>row.wlActive&&row.priority);
    const readings=MINI||priorityLock||hud.some(h=>h.wlActive)?null:PCP.instruments(saveSnapshot,meterLock,now);
    const safe8=document.documentElement.hasAttribute('data-pcp-safe');
    let strip8='';
    if(!MINI&&!safe8&&hudMode===2&&snap?.team?.length&&PCP.ugOwner(snap)===PCP.ugOwner(saveSnapshot)&&!priorityLock&&!hud[0]?.warn){
      const wanted=new Set(snap.team),by=new Map();
      for(const m of snap.mons||[])if(wanted.delete(m.u)){by.set(m.u,m);if(!wanted.size)break}
      const phase=PCP.wildPhaseAt(now);
      strip8='<div style="display:flex;align-items:center;gap:3px;padding:3px;background:#102337;border-radius:12px;color:#def">'+
        '<span style="font-size:11px">'+(phase==='night'?'🌙':phase==='day'?'☀️':'🌅')+esc(window.__pcpMode8?.()||'队伍')+'</span>'+
        snap.team.map(u=>by.get(u)).filter(m=>m&&+m.i>0).map(m=>'<span style="flex:1;text-align:center;font-size:11px;border-bottom:2px solid '+(m.l>=100?'#ffd36d':'#63edd7')+'"><img alt="" style="display:block;margin:auto;width:24px;height:24px" src="https://pokecatch-online.app/assets/pokemon/'+(m.s?'shiny/':'')+(+m.i)+'.png">'+(+m.l)+'</span>').join('')+'</div>';
    }
    const gauge=!MINI&&!safe8&&hudMode!==0&&readings&&(meterLock||readings.rate!=null)?PCP.instrumentHTML(readings):'';
    const status107=guide107?'<div class="guide107"><span>'+esc(guide107[0])+'</span>'+(guide107[1]?'<small>'+esc(guide107[1])+'</small>':'')+'</div>':'';
    const weather300=MINI?'':windows300(snap,STORYLIVE,now);
    const hsig=weather300+status107+strip8+daily+gauge+'|'+(window.__pcpStoneTarget?.()?.key||'')+'|'+Number(pureAFK)+'|'+Number(!!priorityLock)+'|'+hud.map(h=>(h.portrait||'')+'|'+(h.following?.label||'')+h.icon+h.txt+(h.sub||'')+(h.progress??'')+(h.stoneKey||'')+(h.huntId||'')+(h.wlActive?'A':'')+(h.wlNotice?'N':'')).join('\n')+'|'+(HSZ?HSZ.w+'x'+HSZ.h:'')+'|'+HMAN+'|'+innerWidth+'|'+OP+'|'+(window.__pcpWildSig||'')+'|'+(window.__pcpLvSig||'')+'|m'+hudMode;if(hsig===HSIG&&line.style.display==='flex')return;HSIG=hsig;
    parts=status107?[status107]:[];if(weather300)parts.push(weather300);if(daily)parts.push(daily);if(strip8)parts.push(strip8);
    if(gauge&&!hud.some(h=>h.wlActive)&&!hud[0]?.warn)parts.push(gauge);
    // 0.2.9.3：没手动改过大小时，高度跟着内容行数走（最少 3 行、最多 6 行）；手动拖过就按他拖的
    if(!HMAN){const n=Math.max(HMINR,Math.min(10,hud.length+2+(strip8?1:0)+(gauge?2:0)));HSZ={w:Math.min(innerWidth-16,440),h:n*ROWH+48}}applySize();
    const face=(id,ordinary=false)=>Number.isSafeInteger(+id)&&+id>0?`<img alt="" width="32" height="32" style="vertical-align:middle;object-fit:contain;image-rendering:pixelated;flex:none" src="https://pokecatch-online.app/assets/pokemon/${ordinary?'':'shiny/'}${+id}.png">`:'';
    for(const h of hud){
      const loopButtons=h.loops?'开了 '+h.loops.length+' 个循环 · 点名字取消<br>'+h.loops.map(x=>`<button type="button" data-loop-off="${esc(x.key)}" aria-label="取消${esc(x.name)}">${esc(x.name)} ×</button>`).join(''):'';
      const next=h.following?`<span class="pcp-wild-next" style="display:flex;gap:4px;align-items:center;border-top:1px solid #ffffff38;margin-top:3px;padding-top:2px;color:#bfeaff;white-space:normal"><span>${face(h.following.id,h.following.ordinary)}</span><span>${esc(h.following.label)}</span></span>`:'';
      const sub=h.sub?`<span class="pcp-sub${h.wlActive?' pcp-lock-info':''}">${esc(h.sub)}</span>`:'';const bar=Number.isFinite(h.progress)?`<span style="display:block;height:8px;background:#0b172a;box-shadow:inset 0 0 0 1px #91bfed47;border-radius:8px;margin:5px 0;overflow:hidden"><span style="display:block;height:100%;width:${Math.max(0,Math.min(100,h.progress))}%;background:linear-gradient(180deg,#ffffff44,transparent 55%),linear-gradient(90deg,#368cf9,#42e3c0);border-radius:8px;box-shadow:inset -2px 0 #e0fff5"></span></span>`:'';const dest=h.kind==='raidHold106'?'bosses:target-'+guard106.id:h.kind==='raid88'?'mega':h.stoneKey?'mega:'+h.stoneKey:h.wlNotice?'wild:results':h.huntId?'wild:hunt':h.wlActive||h.kind==='wild'?'wild':({'⛏️':'ug','💎':'mega','🍬':'candy','🧁':'bloc','🏯':'tower','🥚':'breed','📖':'story','🔄':'rem'})[h.icon];
      const jump=dest?(h.pinned?' data-stone-pin':'')+' role="link" tabindex="0" data-pcp-jump="'+dest+'"':'';const wlStyle=h.wlActive&&!h.warn?' style="background:linear-gradient(120deg,#122640,#183351);color:#fff;font-weight:700;padding:6px 8px;border:1px solid #4e9fac;border-radius:13px;width:100%;box-sizing:border-box"':h.wlNotice&&!h.warn?' style="background:#184a32;color:#fff;font-weight:700;padding:4px 6px;border:1.5px solid #4ade80;border-radius:8px;width:100%;box-sizing:border-box"':'';const wlBtn=h.wlActive?'<button type="button" data-pcp="wlcancel" aria-label="取消野生异色锁定" title="取消锁定" style="float:right;margin:0 0 0 6px;padding:1px 7px;border:1px solid #ffd666aa;border-radius:8px;background:rgba(0,0,0,.35);color:#ffe27a;font:700 11px/18px sans-serif;cursor:pointer;touch-action:manipulation">取消</button>':h.wlNotice?'<button type="button" data-pcp="wlnotice-x" aria-label="关闭这条提示" title="关闭提示" style="float:right;margin:0 0 0 6px;width:22px;height:22px;padding:0;border:0;border-radius:11px;background:rgba(255,255,255,.28);color:#fff;font:900 15px/22px sans-serif;cursor:pointer;touch-action:manipulation">×</button>':'';parts.push(`<span class="pcp-ml${h.wlActive&&priorityLock?' pcp-priority':''}"${h.warn?' style="background:#a40000;color:#fff;font-weight:900;padding:4px 6px;border:2px solid #ffdf00;border-radius:8px;width:100%;box-sizing:border-box"':wlStyle}${jump}>${h.portrait?'':'<span class="pcp-ic">'+esc(h.icon)+'</span>'}${h.warn&&h.stone?'<button type="button" data-pcp="warnx" data-t="'+esc(h.txt)+'" aria-label="关闭这条提醒" title="关闭这条提醒" style="float:right;margin:0 0 0 6px;width:22px;height:22px;padding:0;border:0;border-radius:11px;background:rgba(255,255,255,.28);color:#fff;font:900 15px/22px sans-serif;cursor:pointer;touch-action:manipulation">×</button>':''}${wlBtn}<span class="pcp-mlt">${h.portrait?`<span style="display:flex;align-items:center;gap:4px;white-space:normal">${face(h.portrait,h.ordinary)}<span>${esc(h.txt)}</span></span>`:loopButtons||esc(h.txt)}${bar}${sub}${h.wlActive&&!h.warn?gauge:''}${next}</span></span>`)}
    paint=()=>{
      const html=parts.join('');
      const owner300=PCP.ugOwner(snap);
      const keep300=weather300&&body._owner300===owner300&&body.querySelector('[data-window300][open]');
      if(body._last!==html&&(!loopTouchUntil||Date.now()>=loopTouchUntil)){body.innerHTML=html;body._last=html}
      if(body._last===html){
        body._owner300=owner300;
        if(keep300&&!keep300.isConnected){const detail=body.querySelector('[data-window300]');if(detail)detail.open=true}
      }
      showRows();
      applyOp();if(!grip.isConnected)line.appendChild(grip);if(pureAFK)return;try{window.__pcpEnsureFoot&&window.__pcpEnsureFoot(line)}catch(_){};try{window.__pcpPaintWildMod&&window.__pcpPaintWildMod(line)}catch(_){};if(economy110||line.dataset.compact==='1'||MINI)return;try{window.__pcpPaintWildGrid&&window.__pcpPaintWildGrid(line)}catch(_){};try{window.__pcpPaintLv&&window.__pcpPaintLv(line)}catch(_){}};
    paint();line.style.display='flex';applyPos();scheduleMini(true);try{window.__pcpPlaceReset&&window.__pcpPlaceReset()}catch(_){}}finally{PERF.hudMs=performance.now()-hudStart}}
  function place(){applyPos()}
  onWin('resize',()=>{applySize();place()});onWin('orientationchange',()=>setTimeout(()=>{applySize();place()},300));
  window.__pcpBarRefresh=()=>refresh().catch(()=>{});
  // Older scripts have a different userscript name and can still be installed.
  // Keep their detached UI from restarting work when sharing a JS world.
  (function sidebar408(){
    let tabs,observer,nav,toggle,legacy;
    const get=k=>{try{return localStorage.getItem(k)==='1'}catch{return false}};
    const put=(k,v)=>{try{localStorage.setItem(k,v?'1':'0')}catch{}};
    const stopOld=()=>{
      if(!window.__PCP_V4_BOOTSTRAPPED__||!window.PCP_HUD_INSTANCE||window.PCP_HUD_INSTANCE===legacy)return;
      legacy=window.PCP_HUD_INSTANCE;
      for(const fn of [()=>legacy.destroy(),()=>window.PCP_IDLE_INSTANCE?.destroy?.(),
        ()=>window.PCP_SLOT_TURBO?.isRunning?.()&&window.PCP_SLOT_TURBO.stopTurboRun(),
        ()=>window.PCP_PUSH_TURBO?.isRunning?.()&&window.PCP_PUSH_TURBO.stopPushRun()]){
        try{fn()}catch{}
      }
    };
    const mount=()=>{
      if(dead()){observer?.disconnect();return}
      stopOld();
      const parent=document.getElementById('tabs');
      if(!parent)return;
      if(parent===tabs&&nav?.parentNode===tabs&&toggle?.nextElementSibling===nav)return;
      observer?.disconnect();tabs=parent;
      nav?.remove();toggle?.remove();
      toggle=document.createElement('button');toggle.type='button';
      toggle.dataset.pcp='hud408';toggle.dataset.pcpHud='408';
      toggle.innerHTML='<span aria-hidden="true">◷</span><span class="l">悬浮条</span><i></i>';
      toggle.setAttribute('aria-label','悬浮条');
      nav=document.createElement('div');nav.dataset.grp='hitech';nav.dataset.pcp='nav408';
      nav.innerHTML='<button type="button" class="nav-grp-h" aria-controls="pcp-tech408" aria-label="高科技"><span aria-hidden="true">⚙</span><span class="l">高科技</span></button><div id="pcp-tech408"></div>';
      const head=nav.firstChild,list=nav.lastChild;
      const visible=on=>{line.toggleAttribute('data-disabled408',!on);toggle.setAttribute('aria-pressed',String(on))};
      const phone=()=>tabs.matches('.side-nav')&&matchMedia('(max-width:640px)').matches;
      const expand=on=>{head.setAttribute('aria-expanded',String(on));list.hidden=!on};
      const hide=()=>{if(phone()&&!list.hidden)expand(false)};
      nav.addEventListener('focusout',e=>{if(!nav.contains(e.relatedTarget)&&e.relatedTarget)hide()});
      nav.addEventListener('keydown',e=>{if(e.key==='Escape'){hide();head.focus()}});
      visible(!get('pcpHudOff408'));expand(!phone()&&get('pcpNav408'));
      toggle.onclick=e=>{
        e.stopPropagation();if(dead())return;
        const on=line.hasAttribute('data-disabled408');visible(on);put('pcpHudOff408',!on);
        if(on){setMini(false);window.__pcpBarRefresh()}
      };
      head.onclick=e=>{e.stopPropagation();const on=list.hidden;expand(on);if(!phone())put('pcpNav408',on)};
      for(const [dest,label] of [['candy','糖果工厂'],['bloc','宝可方块'],['ug','地下派遣'],['wild','闪光狙击'],['casino','游戏城'],['rem','设置'],['legacy','经典原版']]){
        const b=document.createElement('button');b.type='button';b.dataset.pcpNav=dest;b.textContent=label;
        b.onclick=e=>{e.stopPropagation();if(dead())return;hide();window.__pcpOpenJump=dest==='legacy'?'home':dest;window.__pcpOpen(true)};
        list.append(b);
      }
      tabs.append(toggle,nav);
      observer=new NativeObserver(mount);observer.observe(tabs,{childList:true});
    };
    mount();
    onWin('pcp-save-ready',()=>{if(!tabs?.isConnected)mount()});
    onWin('pageshow',mount);
    onWin('pointerdown',e=>{
      if(!nav||!tabs?.matches('.side-nav')||nav.contains(e.target)||!matchMedia('(max-width:640px)').matches)return;
      const head=nav.firstChild;if(head?.getAttribute('aria-expanded')==='true')head.click();
    },true);
    if(!tabs){
      const pending=new NativeObserver(()=>{if(dead()||document.getElementById('tabs')){pending.disconnect();mount()}});
      pending.observe(document.documentElement,{childList:true,subtree:true});
      window.setTimeout(()=>pending.disconnect(),15000);
    }
  })();
  {const warnHit=e=>{let h=e.target;try{if(e.clientX!=null){const p=document.elementFromPoint(e.clientX,e.clientY);if(p&&p.closest&&p.closest('[data-pcp=warnx],[data-pcp=wlcancel],[data-pcp=wlnotice-x]'))h=p}}catch(_){}return h&&h.closest&&h.closest('[data-pcp=warnx],[data-pcp=wlcancel],[data-pcp=wlnotice-x]')};
   for(const ev of ['pointerdown','pointerup','mousedown','touchstart'])document.addEventListener(ev,e=>{if(warnHit(e)){e.stopPropagation();window.__pcpResettingUntil=Math.max(window.__pcpResettingUntil||0,Date.now()+1500)}},true);
   document.addEventListener('click',e=>{const b=warnHit(e);if(!b)return;e.stopPropagation();e.preventDefault();const kind=b.getAttribute('data-pcp');try{if(kind==='wlcancel')window.__pcpWildLockCancel&&window.__pcpWildLockCancel();else if(kind==='wlnotice-x')window.__pcpWildLockNoticeDismiss&&window.__pcpWildLockNoticeDismiss();else window.__pcpWarnX(b.getAttribute('data-t'))}catch(_){}},true)}
  hudInterval(()=>{if(pcpDead()||document.hidden)return;refresh().catch(()=>{})},30000);
  function refreshLoop(){if(pcpDead()||paused||document.hidden)return;const w=window.__pcpLoopWarning&&window.__pcpLoopWarning();const sig=w?w.txt:'';if(sig!==loopSig){loopSig=sig;refresh().catch(()=>{})}}
  onWin('pcp-interrupt200',()=>{
    if(!saveSnapshot||paused){body.querySelector('.pcp-daily')?.remove();body._last=null;HSIG='';HIN={}}
  });
  let resourceKey201='';
  onWin('pcp-save-ready',()=>{
    refreshLoop();
    const s=saveSnapshot,u=s?.under;
    // Local counters may change before a batched write to extension storage.
    const key=JSON.stringify([s?.seed,u?.day,u?.sent,u?.extra,u?.slots?.map(x=>[x.end,x.rc]),
      s?.eggs?.map(x=>x?.hatchAt),s?.candy?.played,s?.candy?.runs,!!s?.candy?.run,s?.bloc?.played,s?.bloc?.runs,s?.raidDaily,s?.story?.badges,s?.worldLive]);
    if(key!==resourceKey201){resourceKey201=key;refresh().catch(()=>{})}
  });onVis(()=>{if(!document.hidden)refreshLoop()});setTimeout(()=>refresh().catch(()=>{}),2500);
  MEMSUB.push(c=>{if(c.pcpSnap||c.pcpRem)refresh().catch(()=>{})});
})();

function casinoManualGesture207(e){
  if(!e.isTrusted)return false;
  if(e.type!=='click'&&e.type!=='keydown')return false; // scrolling/dragging is not a takeover
  if(e.type==='keydown'&&!['Enter',' ','Escape'].includes(e.key))return false;
  return !!e.target?.closest?.('button,a[href],input,select,textarea,[role=button],[data-screen],[data-tab],.cs-start,.cs-mult,.cs-auto,.cs-tabs > *');
}
function watchScreen(id,refresh,anchor){
  const hub=watchScreen._hub494||(watchScreen._hub494=(()=>{
    const entries=new Set();
    let bound=false;
    function teardown(){
      if(bound){
        document.removeEventListener('visibilitychange',onVis);
        window.removeEventListener('pcp-pause',onPause);
        window.removeEventListener('pcp-afk',onAfk);
        bound=false;
      }
      for(const e of [...entries])e.stop();
      entries.clear();
    }
    function run(kind){
      if(dead()){teardown();return}
      for(const e of [...entries])try{
        if(kind==='afk'&&!e.anchor)e.syncAfk();
        else e.bind(kind);
      }catch(_){/* One detached screen must not disable the other observers. */}
    }
    const onVis=()=>run('vis'),onPause=()=>run('pause'),onAfk=()=>run('afk');
    return {
      add(entry){
        entries.add(entry);
        if(!bound){
          bound=true;
          document.addEventListener('visibilitychange',onVis);
          window.addEventListener('pcp-pause',onPause);
          window.addEventListener('pcp-afk',onAfk);
        }
      },
      remove(entry){entries.delete(entry)},
      teardown
    };
  })());
  let screen,watching=false,engaged=false;
  // Only listen while the page is open. Ignore changes inside our own cards.
  const layout=anchor&&new NativeObserver(records=>{
    if(!screen?.isConnected||!screen.classList.contains('active')||document.hidden)return;
    const pachi503=id==='screen-casino'&&screen.dataset.tab==='pachi';
    for(const r of records){
      // The machine, wallet and session chart contain no mount points.
      // Replacing those roots still reaches the normal anchor check on their parent.
      if(pachi503){
        const add=r.addedNodes,del=r.removedNodes;
        if(add.length<=1&&del.length<=1&&add[0]?.nodeType!==1&&del[0]?.nodeType!==1)continue;
        if(r.target.closest?.('.cs-pachi,.cs-gains,#cs-sum'))continue;
      }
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
    bind('dom');
  });
  function stop(){observer.disconnect();layout?.disconnect();watching=false;engaged=false}
  function syncAfk(){
    if(dead()){stop();hub.remove(entry);return}
    engaged=!!document.getElementById(id)?.classList.contains('active')&&!paused&&!pureAFK&&!document.hidden;
  }
  function bind(reason){
    if(dead()){stop();hub.remove(entry);return}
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
    const was=engaged;engaged=active;
    if(reason==='init'||active||was)refresh();
  }
  const entry={anchor:!!anchor,bind,stop,syncAfk};
  hub.add(entry);
  bind('init');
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
  function createCard(){
    const el=document.createElement('details');
    el.dataset.pcp='rewards174';el.className='';el.style.cssText='width:100%;min-width:0;box-sizing:border-box;grid-column:1/-1;flex:none;margin:4px 0;scroll-margin-top:calc(36px + env(safe-area-inset-top,0px));padding:8px 10px;border-radius:12px;background:var(--panel,#202942);color:var(--text,#f2f5ff);font:600 13px/1.55 system-ui;overflow-wrap:anywhere;border:1px solid var(--line,#879cbc55)';
    return el;
  }
  function place(el,anchor){
    if(el.nextElementSibling===anchor)return;
    el.style.marginTop='4px';
    anchor.before(el);
    // On a short screen the native content above this card can still be
    // empty. Reserve only the missing space, and only when attaching it.
    const wake=document.querySelector('[data-pcp=wake-status]');
    if(!wake?.textContent)return;
    const w=wake.getBoundingClientRect();
    if(!w.width)return;
    const r=el.getBoundingClientRect();
    if(r.top>=0&&r.top<w.bottom+4&&r.right>w.left&&r.left<w.right)
      el.style.marginTop=Math.ceil(8+w.bottom-r.top)+'px';
  }
  function render(kind,anchor){
    if(typeof saveSnapshot==='undefined')return;
    const s=saveSnapshot,p=saveObject?.reward174;
    let old=slots[kind];
    if(!anchor?.isConnected||paused||pureAFK||dead()||document.hidden||!p||!s?.seed||!s.story||s.lockOnly||saveApplied!==saveSequence||conflict103()){
      old?.el.remove();return;
    }
    const script=document.querySelector('script[src*="/bundle/app."],link[as="script"][href*="/bundle/app."]');
    const src=script?.src||script?.href||'';
    const current=/[/]bundle[/]app[.]ed54d3cde5[.]js(?:[?#]|$)/.test(src)||
      /[/]bundle[/]app[.](?:d2ae51c7ab|a209244c0e)[.]js(?:[?#]|$)/.test(src);
    if(eggSource422(s).eggServer||!current&&!/app[.](?:4fd8e4e847|7babe62851|c278bcb03f|a81aa0cb63)[.]js(?:[?#]|$)/.test(src)){
      old?.el.remove();delete slots[kind];return;
    }
    // For the audited solo build, defer asset loading, roster scans and
    // forecasts until the player opens the relevant native card.
    const owner=PCP.ugOwner(s);
    if(old&&old.owner!==owner){old.el.remove();delete slots[kind];old=null}
    if(current&&!old?.el.open){
      if(!old){
        const el=createCard(),head=document.createElement('summary');
        head.textContent=kind==='tower'?'塔蛋 · 展开预演':'晶洞和化石 · 展开预演';
        head.style.cssText='cursor:pointer;min-height:32px;padding:5px 0';
        el.append(head);
        el.ontoggle=()=>{
          const state=slots[kind];
          if(state?.el!==el)return;
          if(!el.open){state.key=null;el.replaceChildren(head);return}
          if(el.closest('.active'))render(kind,el.nextElementSibling);
        };
        old=slots[kind]={owner,el,key:null};
      }
      place(old.el,anchor);
      return;
    }
    if(!data){
      if(old?.pending)return;
      if(old)old.pending=true;
      if(!loading)loading=Promise.all(['rewards','species'].map(loadDataOnce)).then(([facts,species])=>{data={facts,sp:species.sp}}).finally(()=>{loading=null});
      loading.then(()=>{
        if(old)old.pending=false;
        if(slots[kind]===old&&anchor.isConnected&&anchor.closest('.active'))render(kind,anchor);
      },()=>{
        if(old)old.pending=false;
        if(current&&old?.el.open&&slots[kind]===old)old.el.firstElementChild.textContent='预演加载失败，收起再展开可重试';
      });return;
    }
    const week=kind==='tower'?PCT.weekKey(Date.now()):null;
    if(old?.key&&old.applied===saveApplied&&old.week===week){place(old.el,anchor);return}
    const k=JSON.stringify([s.seed,week,s.story.unlocked,s.story.badges,s.travelTo,
      week?[s.towerInput?.to,s.story.chapter,p.eggs,p.paid,p.best,p.trades,s.mons.filter(m=>m.s).map(m=>[m.i,m.towerRegion||m.reg])]:
      [p.opened,p.fossil,p.trips,s.under?.slots?.map(x=>x.end>Date.now()),s.under?.plateOpen,s.under?.plateAvailable441,s.under?.stoneDry,s.under?.slots,s.under?.geodes,s.mega?.g,s.mega?.s,s.dexCaught,s.dexLost,s.dexShiny,s.mons.filter(m=>data.facts.arceus[m.i]).map(m=>m.i)]]);
    if(old?.key===k){old.applied=saveApplied;place(old.el,anchor);return}
    const result=PCP.rewards174(s,p,data.facts,week);
    if(!result){old?.el.remove();return}
    const mon=id=>data.sp[id]?.n||'#'+id;
    const el=old?.el||createCard();
    const lines=[];let title;
    if(week){
      const phase=x=>x.waiting?'待领':x.catchUp?'达标待补发':'未来奖励';
      title=result.length?'塔蛋 · '+phase(result[0])+' '+result[0].f+' 层预计异色'+mon(result[0].id):'塔蛋 · 本周奖励层已过';
      for(const x of result)lines.push(phase(x)+' · '+x.w+' · '+x.f+' 层　'+(x.chainId!=null?mon(x.chainId):'等前一颗领取后再核对'));
      lines.push('按上面顺序预演，假设每颗都收入盒子。先领一只会改变候选，重复转化或仓库已满时以游戏回执为准。');
    }else{
      const {rows,stones:future,missing,unlocked,fossil,double,active,fossilQueue:q,dry,chance}=result;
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
      const typeName=k=>labels[types.indexOf(k)]||k;
      if(s.under?.plateOpen){
        const avail=s.under.plateAvailable441;
        const waiting=settlement.rows.flatMap(r=>r.plates||[]);
        if(waiting.length)lines.push('途中石板　'+waiting.map(typeName).join('、')+' · 以领取为准');
        if(Array.isArray(avail))lines.push(avail.length?'仍可掉落 '+avail.length+' 种石板　'+avail.map(typeName).join('、'):'石板已齐或待领 · 路线不再优先石板');
      }
      if(future.length)lines.push('额外石　'+future.map(item).join('、'));
      if(fossil){
        const nth=v=>v?'第 '+v+' 只':'后 '+fossil.end+' 只未见';
        lines.push('化石闪光 · 按领取顺序','基础 '+nth(fossil.normal)+'　双倍 '+nth(fossil.boost),'双倍地区　'+(double.map(k=>regions[k]).join('、')||'暂无'));
        if(q?.total){
          const best=q.best,order=ids=>ids.map(b=>(b+1)+' 号').join(' → ');
          const hits=best.shinyAt.map((i,j)=>'第 '+(i+1)+' 只 '+mon(best.shinyIds[j]));
          const note=q.orderSensitive?'建议先后顺序':'按当前顺序';
          lines.push(note+'　'+order(best.order)+' · 共 '+best.total+' 只'+
            (hits.length?' · 异色 '+hits.length+' 只，预计新收 '+best.newShinies+' 种':' · 未见异色'));
          if(hits.length)lines.push('预计异色　'+hits.join('、'));
          if(q.orderSensitive)lines.push('原顺序 '+order(q.steps.map(b=>b.bay))+' · 异色 '+q.shinies+' 只。优先补异色图鉴，再比较异色数量和出现顺序。');
          if(q.steps.length>4)lines.push('只比较原顺序、槽号顺序和倒序。');
          for(const step of best.bays){
            const slot=s.under?.slots?.find(x=>x.bay===step.bay);
            const tag=slot?.rc!=null?'已召回':!slot?.end?'结束时间待核':slot.end>Date.now()?'在途':'待领';
            lines.push((step.bay+1)+' 号 · '+tag+' · 第 '+(step.from-q.start+1)+' 至 '+(step.to-q.start)+' 只　'+step.items.map(([id,hit])=>(hit?'✨':'')+mon(id)).join('、'));
          }
          if(q.orderSensitive)for(const a of active){
            const first=a.first.flatMap(([id,hit],i)=>hit?['第 '+(i+1)+' 只 '+mon(id)]:[]);
            lines.push((a.bay+1)+' 号若先领　'+(first.join('、')||'本队未见异色'));
          }
          lines.push('假设在途队伍正常完成，已召回只算通过层。同批补齐地区图鉴从下一只加成。领取、换序或召回后再看。');
        }
      }else if(p.trips?.length)lines.push('化石次数待核对，暂不预报异色。');
      lines.push('各档晶洞独立计数，从下一颗开始，含未持有的预演。');
      for(const x of rows){
        const up=x.nextUpgrade;
        const tip=x.tier>=3?'':up?' · 第 '+up.at+' 颗升至'+names[up.tier]:' · 后 32 颗未见升档';
        lines.push(names[x.tier]+' ×'+x.have+tip+'　'+(x.gems.map(gem).join('、')||'暂无可开宝石'));
      }
    }
    const summary=document.createElement('summary');summary.textContent=title;summary.style.cssText='cursor:pointer;min-height:32px;padding:5px 0';
    const body=document.createElement('div');body.style.cssText='max-height:36vh;overflow:auto;overscroll-behavior:contain;font-weight:400';
    for(const text of lines){const row=document.createElement('div');row.style.cssText='padding:5px 0;border-top:1px solid #8ba3bf40';row.textContent=text;body.append(row)}
    el.replaceChildren(summary,body);place(el,anchor);
    slots[kind]={owner,key:k,el,applied:saveApplied,week};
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
    raid:[['raids','首领备战'],['raids','团战'],['candy','糖工七日'],['tower','对战塔'],['bloc','方块'],['raids:skills','技能方案']],
    trade:[['trade','交换统计'],['dex:trade','交换心愿'],['dex:gaps','图鉴补缺']],
    shop:[['home:rare','神奇糖果挂机'],['farm','收益比较']],
    casino:[['casino','本次收益'],['home:pilot','挂机设置'],['home:rare','神奇糖果挂机'],['farm','收益比较']]
  };
  // Resolve live controls on every tap because the game replaces its content roots.
  const local={
    team:['练级详情','[data-pcp=team-eta-fold]'],
    pension:['寄养倒计时','[data-pcp-pen-toggle]'],
    underground:['今日计划','[data-pcp-ug-route]'],
    trade:['交换统计','[data-pcp=market72] details']
  };
  const inline300={
    pension:{'孵蛋预测':'[data-pcp=eggs171]'},
    raid:{'首领备战':'[data-pcp=prep304]','团战':'[data-pcp=raid8]','对战塔':'[data-pcp=tower-advice]'},
    underground:{'地下配队':'[data-pcp-ug-plan]'},
    team:{'培养评分':'[data-pcp-native-score]'},
    casino:{'本次收益':'[data-pcp=casino-helper]'}
  };
  function reveal(root,name,label){
    const fold=name==='raid'&&root.querySelector('[data-pcp=training-fold]');
    if(fold&&({'糖工七日':'candy','对战塔':'tower','方块':'bloc'})[label]===fold.dataset.kind304){
      fold.open=true;fold.scrollIntoView({block:'nearest'});return true;
    }
    const sel=inline300[name]?.[label];
    const spec=sel?[label,sel]:local[name];
    if(!spec||spec[0]!==label)return false;
    const node=root.querySelector(spec[1]);
    if(!node||node.hidden||!node.getClientRects().length)return false;
    if(node.tagName==='DETAILS')node.open=true;
    else if(sel&&node.querySelector('details'))node.querySelector('details').open=true;
    else if(name==='underground'&&label==='今日计划')node.querySelector('[data-pcp-ug-toggle][aria-expanded=false]')?.click();
    else if(name==='pension'&&node.getAttribute('aria-expanded')==='false')node.click();
    (root.querySelector(spec[1])||node).scrollIntoView({block:'nearest'});
    return true;
  }
  const style=document.createElement('style');
  style.textContent=`
  #screen-team:not(:has([data-pcp=team-eta-fold])) [data-local2113],
  #screen-trade:not(:has([data-pcp=market72] details)) [data-local2113]{display:none}
  [data-pcp=routes169]{display:flex;flex:none;flex-wrap:wrap;gap:5px;box-sizing:border-box;width:100%;min-width:0;grid-column:1/-1;margin:4px 0}
  [data-pcp-native-score]::after,[data-pcp-native-tip]::after{content:attr(data-pcp-native-score) attr(data-pcp-native-tip);display:block;font:600 10px/1.25 system-ui;color:#9ee4cf;white-space:normal;pointer-events:none;overflow-wrap:anywhere;max-width:100%}
  .pc-cell[data-pcp-native-score]{position:relative}
  .pc-cell[data-pcp-native-score]::after{position:absolute;bottom:1px;left:1px;right:1px;background:#142137e6;border-radius:4px;text-align:center;font-size:10px}
  .cs-mult[data-pcp-native-tip]{outline:2px solid #ffd97d;outline-offset:-2px}
  [data-pcp=routes169] .btn{flex:1 1 72px;min-width:0;min-height:40px;font-family:inherit;font-size:13px;line-height:1.25;white-space:normal;padding:5px 2px}
  :is([data-pcp=taste],[data-pcp=candy-green],[data-pcp=raid8],[data-pcp=pension-eta],[data-pcp=market72],[data-pcp=tower-advice],[data-pcp=casino-helper],[data-pcp=rare-offer]){font-family:inherit!important;color:var(--text,inherit)!important;background:var(--panel,var(--card,#202942))!important;border:1px solid var(--line,#ffffff24)!important;border-radius:12px!important}
  `;
  document.head.append(style);
  for(const [name,links] of Object.entries(rows)){
    let bar;
    if(name==='underground'){
      const update=()=>rewardNative174('ug',bar?.closest('#screen-underground.active')?bar:null);
      window.addEventListener('pcp-save-ready',update);window.addEventListener('pcp-afk',update);
    }
    watchScreen('screen-'+name,()=>{
      if(name==='pension')raidHud416?.();
      const root=document.getElementById('screen-'+name);
      if(!root?.classList.contains('active')||document.hidden||paused||pureAFK||dead()){bar?.remove();if(name==='underground')rewardNative174('ug',null);return}
      if(bar?.parentElement===root){if(name==='underground')rewardNative174('ug',bar);return}
      if(!bar){
        bar=document.createElement('nav');bar.dataset.pcp='routes169';bar.setAttribute('aria-label','本页规划');
        for(const [dest,label] of links){
          const b=document.createElement('button');b.type='button';b.className='btn ghost';b.textContent=label;
          const icon304={'首领备战':'⚔','团战':'🛡','糖工七日':'🍬','对战塔':'♜','方块':'◆','超级石':'💎','培养路线':'↗','主线配队':'⚑','今日计划':'◷','图鉴补缺':'▤'};
          if(icon304[label]){const icon=document.createElement('span');icon.setAttribute('aria-hidden','true');icon.textContent=icon304[label]+' ';b.prepend(icon)}
          b.dataset.route2113=dest;if(local[name]?.[0]===label)b.dataset.local2113='';
          b.onclick=e=>{
            e.stopPropagation();
            const current=bar.parentElement;
            if(!current?.classList.contains('active')||document.hidden||paused||pureAFK||dead())return;
            if(reveal(current,name,label))return;
            window.__pcpOpenJump=dest;window.__pcpOpen?.(true);
          };
          bar.append(b);
        }
      }
      root.append(bar);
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
// Lives next to the native filters, never inside the shared sticky bar
// that the game moves between the team, nursery and other screens.
function nurseryStrip422(valid){
  let host,strip,hint,rowsKey='',timer,hideTimer,press,blocked;
  function clearPress(){
    clearTimeout(timer);press=null;
  }
  function clear(){
    clearPress();clearTimeout(hideTimer);blocked=null;
    host?.remove();host=strip=hint=null;rowsKey='';
  }
  function tip(btn){
    if(!btn?.isConnected||!valid())return;
    blocked=btn;
    clearTimeout(hideTimer);
    hint.textContent=btn.getAttribute('aria-label');
    hint.hidden=false;
    hideTimer=setTimeout(()=>{if(hint)hint.hidden=true},1800);
  }
  function init(){
    host=document.createElement('div');host.dataset.pcp='pen-dex';
    host.style.cssText='position:relative;min-width:0;margin:4px 0 0;max-width:100%;grid-column:1/-1';
    strip=document.createElement('div');strip.setAttribute('role','group');
    strip.setAttribute('aria-label','可孵出新图鉴的亲本');
    strip.style.cssText='display:flex;gap:4px;align-items:center;overflow-x:auto;overscroll-behavior-x:contain;scrollbar-width:thin;touch-action:manipulation';
    hint=document.createElement('span');hint.hidden=true;hint.setAttribute('role','status');
    hint.style.cssText='position:absolute;bottom:100%;left:0;z-index:28;max-width:100%;box-sizing:border-box;overflow-wrap:anywhere;padding:5px 10px;border-radius:9px;color:#fff;background:#14213c;font:600 13px/1.4 system-ui;pointer-events:none';
    host.append(strip,hint);
    const button=e=>e.target.closest?.('button[data-parent]');
    strip.addEventListener('pointerdown',e=>{
      clearPress();blocked=null;hint.hidden=true;
      const btn=button(e);if(!btn||!e.isPrimary||e.button!==0)return;
      press={id:e.pointerId,x:e.clientX,y:e.clientY,btn};
      timer=setTimeout(()=>{if(press?.btn===btn)tip(btn)},450);
    });
    strip.addEventListener('pointermove',e=>{
      if(press?.id===e.pointerId&&Math.hypot(e.clientX-press.x,e.clientY-press.y)>9){blocked=press.btn;clearPress()}
    });
    strip.addEventListener('pointerup',clearPress);
    strip.addEventListener('pointerleave',clearPress);
    strip.addEventListener('pointercancel',()=>{if(press)blocked=press.btn;clearPress()});
    strip.addEventListener('contextmenu',e=>{const btn=button(e);if(btn){e.preventDefault();clearPress();tip(btn)}});
    strip.addEventListener('click',e=>{
      const btn=button(e);if(!btn)return;
      e.preventDefault();e.stopPropagation();clearPress();
      if(blocked===btn&&e.detail!==0){blocked=null;return}
      blocked=null;
      const input=valid();
      if(!input||!btn.isConnected||input.disabled)return;
      input.value=btn.dataset.query;
      input.dispatchEvent(new Event('input',{bubbles:true}));
      // Make the result visible above the fixed tab bar without opening
      // the on-screen keyboard. A search that already fits stays put.
      const rect=input.getBoundingClientRect(),tabs=document.getElementById('tabs')?.getBoundingClientRect();
      const edge=tabs&&tabs.top>innerHeight/2?tabs.top:innerHeight;
      if(rect.bottom+82>edge&&host?.isConnected)host.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'});
    });
  }
  return {clear,render(bar,rows,species,key){
    if(!bar||!rows?.length){clear();return}
    const lang=document.documentElement.lang||'zh-Hans';
    const next=key+'|'+lang+'|'+rows.map(m=>[m.i,m.s,m.child].join('.')).join(',');
    if(host&&rowsKey===next&&host.nextElementSibling===bar&&host.isConnected)return;
    if(host&&rowsKey!==next)clear();
    if(!host){
      init();rowsKey=next;
      const frag=document.createDocumentFragment();
      for(const m of rows){
        const name=species.sp[m.i]?.n,child=m.child===17201?'刺刺耳皮丘':species.sp[m.child]?.n;
        if(!name||!child)continue;
        const btn=document.createElement('button');
        btn.type='button';btn.dataset.parent=String(m.i);
        btn.dataset.query=/^zh(?:-Hans|-CN)?$/i.test(lang)?name:String(m.i);
        const label=(m.s?'异色':'')+name+' · '+(m.conditional?'有机会孵出':'可孵出')+child;
        btn.setAttribute('aria-label',label);btn.title=label;
        btn.style.cssText='flex:0 0 44px;display:grid;place-items:center;width:44px;height:44px;box-sizing:border-box;padding:0;border-radius:11px;border:1px solid #80a5bf42;background:#81b4db18;cursor:pointer;user-select:none;-webkit-touch-callout:none';
        const img=document.createElement('img');img.width=img.height=40;img.alt='';img.draggable=false;
        img.loading='lazy';img.decoding='async';img.style.cssText='object-fit:contain;pointer-events:none;image-rendering:pixelated';
        img.src='https://pokecatch-online.app/assets/pokemon/'+(m.s?'shiny/':'')+m.i+'.png';
        btn.append(img);frag.append(btn);
      }
      strip.append(frag);
    }
    bar.before(host);
  }};
}
(function mountPension(){
  let parentTable,lookupBusy,penMemo;
  const findSearch=screen=>screen?.querySelector('#pen-pc #pc-search');
  const parents=nurseryStrip422(()=>{
    if(paused||pureAFK||document.hidden||dead()||!snapshot20()||conflict103()||penMemo?.snap!==saveSnapshot)return;
    return findSearch(document.querySelector('#screen-pension.active'));
  });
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
    const input=top&&findSearch(screen),bar=input&&input.closest('.pc-sticky');
    const snap=top&&(saveSnapshot||MEM.pcpSnap);
    const canSearch=bar&&snap&&snapshot20()===snap&&!conflict103(),table=canSearch?parentTable:null;
    if(!canSearch){
      parents.clear();
      if(!top&&!box&&!tickTimer){penMemo=null;return}
    }else if(!parentTable&&!lookupBusy){
      lookupBusy=Promise.all(['nursery','species'].map(loadDataOnce)).then(([table,species])=>{
        parentTable={table,species};render();
      }).catch(()=>{lookupBusy=null});
    }
    if(!snap)penMemo=null;
    else if(penMemo?.snap!==snap||penMemo.table!==table){
      penMemo={snap,table,...PCP.pichu.nursery422(snap,table?.table)};
    }
    const penMons=penMemo?.pen||[];
    if(table)parents.render(bar,penMemo.rows,table.species,PCP.ugOwner(snap));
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
      box.style.cssText='flex:0 0 auto;grid-column:1/-1;min-width:0;max-width:100%;box-sizing:border-box;margin:3px 8px;padding:2px 8px;border-radius:9px;color:var(--text,inherit);font:inherit;font-size:12px;line-height:1.4;overflow-wrap:anywhere';
      top.parentElement.append(box);
      box.addEventListener('click',e=>{
        if(!e.target.closest?.('[data-pcp-pen-toggle]'))return;
        e.stopPropagation();expanded=!expanded;lastKey='';render();
      });
    }
    const now=Date.now(),slotsCount=Math.max(1,snap.incubators||1);
    const ready=eggs.filter(e=>+e.hatchAt>0&&+e.hatchAt<=now).length;
    if(!expanded&&(bar||!penMons.some(m=>+m.i!==132&&m.l<100))){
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
    const mode=reserve429.owner===PCP.ugOwner(snap)?reserve429.mode:'red';
    const label=mode==='yellow'?'黄线':'红线';
    const minBucket=Math.floor(now/30000);
    if(!expanded&&box._etaMode===mode&&box._etaBelue===belue&&box._etaSlots===slotsCount&&box._etaSnap===snap.mons&&box._etaBucket===minBucket&&box._etaStock===snap.items&&box._etaTeam===snap.team&&box._etaEggs===eggs&&box._etaReady===ready&&box._etaOwner===account&&lastKey)return;
    box._etaMode=mode;box._etaBelue=belue;box._etaSlots=slotsCount;box._etaOwner=account;box._etaSnap=snap.mons;box._etaBucket=minBucket;box._etaStock=snap.items;box._etaTeam=snap.team;box._etaEggs=eggs;box._etaReady=ready;
    const key=[mode,expanded?1:0,minBucket,JSON.stringify([snap.team,snap.items?.['rare-candy'],snap.items?.['exp-candy-big'],snap.items?.['exp-candy-xl']]),belue,snap.incubators||1,expanded&&snap.eggProgress!=null?Math.round(snap.eggProgress*100):'',
      eggs.map(e=>`${e.id}:${e.hatchAt}:${e.shiny?1:0}`).join(','),
      (snap.mons||[]).map(mon=>mon.w==='pension'?[mon.u,mon.i,mon.l,mon.r,mon.x,mon.s,mon.penCandy||0].join(':'):mon.l<100?[mon.u,mon.w,mon.i,mon.l,mon.r,mon.x,mon.fav].join(':'):'').join('|')
    ].join('#');
    if(box.isConnected&&lastKey===key)return;
    const spName=id=>archive.species.sp[id]?.n||'#'+id;
    const estimateKey=mode+'|'+account+'|'+key.slice(key.lastIndexOf('#')+1)+'|'+JSON.stringify([snap.team,snap.items?.['rare-candy'],snap.items?.['exp-candy-big'],snap.items?.['exp-candy-xl']]);
    if(etaKey!==estimateKey){
      etaRows=penMons.length&&PCP.pensionEstimates?PCP.pensionEstimates(snap,archive,mode==='yellow'?window.PCC.YELLOW:[null,null,...window.PCC.RED.slice(2)]):[];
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
        '<div style="font:600 12px/1.6 system-ui;overflow-wrap:anywhere">'+escH(spName(mon.i))+(mon.s?' ✨':'')+' Lv.'+mon.l+' · <span style="color:#95f0b8">'+escH(status||(!line?'红线不喂':mon.l>=line?label+'已到':label+' Lv.'+line+' '+remaining(feedMs)))+'</span>'+(status?'':' · 满级 '+remaining(ms))+'</div>').join('');
      summaryBits.splice(2);
    }
    if(expanded){
      const rows=[];
      if(entries.length){
        const items=entries.map(({mon,line,feedMs,ms,status,note})=>{
          const nm=(mon.s?'✨':'')+spName(mon.i);
          const feed=mon.l>=100||status||!line?'—':mon.l>=line?'可喂糖':remaining(feedMs);
          return `<div style="padding:5px 8px;border-radius:7px;background:#ffffff0c"><b>${escH(nm)}</b> · Lv.${mon.l} · ${mon.r} 阶
            <div style="color:#95f0b8">${!line&&mon.l<100&&!status?'红线不喂':label}${line&&mon.l<100?' · '+line+' 级':''}　${feed}</div>
            <div style="color:#ffd97d">100 级　${escH(status||remaining(ms))}</div>${note?`<small style="display:block;white-space:normal;line-height:1.5">${escH(note)}</small>`:''}</div>`;
        }).join('');
        rows.push(`<div style="margin-top:6px"><div style="font-size:11px;color:#9ec5ff;font-weight:700;margin-bottom:3px">寄养剩余时间</div><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(175px,100%),1fr));gap:4px">${items}</div></div>`);
      }
      if(eggs.length||hasDitto){
        const eggItems=eggs.map(e=>{
          const left=(+e.hatchAt||0)-now;
          const nm=(e.shiny?'✨ ':'')+spName(e.id);
          const st=left<=0?'可立即孵化！':'还剩 '+fmtDur(left);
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
  onWin('pcp-candy-settings',render);
  watchScreen('screen-pension',render,'.pen-panel,.pen-top,#pen-pc,.pc-sticky,#pc-search');
  onWin('pcp-save-ready',render);
})();

let localDayPlan=null,ugPinned8=null,ugShared8=null,idleUnder418=null;
let ugSearch='standard';
const ugSearchNames={fast:'快速',standard:'标准',deep:'深度',max:'极限'};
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
  const ugInvest150=globalThis.PCInvestView?.controller((file='evtworker.js')=>createPCPWorker(file),B.runtime.getURL('data/'),id=>species[id]?.n||'#'+id);
  const ugActive=()=>!pureAFK&&document.getElementById('screen-underground')?.classList.contains('active');
  let ugLoading=false,bayTask=null,previewTask=null;
  const previews=new Map();
  // Keep pending forecasts only in this tab. Completed results contain no
  // roster or save payload. Never infer a result from a missing or recalled slot.
  const auditKey='pcp.ug.pending.v1';
  let forecasts={},auditQueue=Promise.resolve();
  try{forecasts=JSON.parse(sessionStorage.getItem(auditKey)||'{}')||{}}catch(_){}
  function requestTraces499(){
    const requests=Object.values(forecasts).filter(x=>x?.owner&&!x.bound&&x.trace?.length);
    traceRequest499=requests.length?requests.map(x=>[x.owner,x.bay,x.at]):null;
  }
  requestTraces499();
  function saveForecasts(){
    requestTraces499();
    try{sessionStorage.setItem(auditKey,JSON.stringify(forecasts))}catch(_){}
  }
  let recent222=null,loading222=null;
  const history488=owner=>'pcpUgAudit:'+owner;
  function select488(data,owner){
    const log=data.pcpUgAudit?.owner===owner?data.pcpUgAudit:data[history488(owner)];
    return log?.owner===owner&&Array.isArray(log.items)?log:{owner,items:[]};
  }
  // Keep the active bay alias for the existing in-flight clock.
  function activate488(owner,bay){
    const old=forecasts[bay],key=owner+':'+bay;
    if(old?.owner===owner)return old;
    if(old)forecasts[old.owner+':'+bay]=old;
    const row=forecasts[key];
    delete forecasts[key];delete forecasts[bay];
    if(row)forecasts[bay]=row;
    return row;
  }
  function stats222(host,owner){
    if(!host||!owner)return;
    let node=host.querySelector('[data-ug-audit222]');
    if(!node){node=document.createElement('div');node.dataset.ugAudit222='1';node.style.cssText='color:#b9e6ed;padding:5px 0';host.append(node)}
    if(loading222!==owner&&recent222?.owner!==owner){
      loading222=owner;
      auditQueue=auditQueue.then(async()=>{
        const data=await get(['pcpUgAudit',history488(owner)]);
        if(node.isConnected&&PCP.ugOwner(saveSnapshot)===owner){recent222=select488(data,owner);draw()}
      }).catch(()=>{}).finally(()=>{if(loading222===owner)loading222=null})
    }
    function geodes476(last){
      if(!last)return '';
      const prefix=' · 本趟晶洞',skip=why=>prefix+'无法对照（'+why+'）';
      if(last.reason)return skip(last.reason==='missing'?'槽位已清空，结算未核实':last.reason==='recall'?'提前召回':last.reason==='swap'?'队员变更':'队伍属性变更');
      if(last.unverifiedOrder)return skip('派遣顺序未核实');
      if(!last.done)return skip('未完成');
      if(last.geoReason476)return skip(last.geoReason476);
      const {geo218:p,geoActual476:r,geoDelta218:d}=last;
      if(![p,r,d].every(v=>Array.isArray(v)&&v.length===5))return skip('旧记录缺少五档数据');
      for(let i=0;i<5;i++){
        if(!Number.isSafeInteger(p[i])||p[i]<0||!Number.isSafeInteger(r[i])||r[i]<0||r[i]-p[i]!==d[i])
          return skip('五档数据不一致');
      }
      return prefix+'（普通至至尊）预报 '+p.join('/')+' · 实得 '+r.join('/')+' · 差 '+d.map(v=>v>0?'+'+v:v).join('/');
    }
    function draw(){
      const rows=recent222?.owner===owner?recent222.items.slice(0,30):[],fixed=rows.filter(x=>Number.isFinite(x.fixedDelta)),stat=rows.filter(x=>x.range),last=rows[0];
      const excluded=recent222?.owner===owner&&recent222.excluded?.[0];
      const latest=excluded&&(recent222.lastExcluded476??(!last||excluded.start>=last.end))?excluded:last;
      const summary=PCP.ugAudit218(rows);
      const t=rows.length?'最近 '+rows.length+' 趟 · 固定命中 '+fixed.filter(x=>!x.fixedDelta).length+'/'+fixed.length+' · 区间命中 '+stat.filter(x=>x.inside).length+'/'+stat.length+
        ' · 最近完成 '+(names[last.b]||last.b)+' '+(last.fixed??'—')+' → '+last.reach+' 层'+(last.firstDiff?' · 首差 '+last.firstDiff+' 层':''):latest?'地下对账':'地下对账 · 等待有效派遣';
      const detail=t+(summary.n?' · 平均绝对误差 '+summary.floor.toFixed(1)+' 层':'')+
        (summary.timed?' · 耗时误差 '+Math.round(summary.seconds)+' 秒（'+summary.timed+' 趟）':'')+
        (summary.drops?' · 五档晶洞全部吻合 '+summary.matched+'/'+summary.drops:'')+
        geodes476(latest);
      if(node.textContent!==detail)node.textContent=detail;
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
    const base=snap.under?.seq,planned=pred.fixed252?.seq;
    const fx=snap.under?.seqKnown252!==false&&Number.isSafeInteger(base)&&Number.isSafeInteger(planned)&&planned>=base?pred.fixed252:null;
    const seq=fx?planned:base;
    row.audit222={seq,base,version:'2.1.18',geo218:fx?.loot?.geo?.slice(),fixed:fx?Math.min(1000,fx.floor+1):null,fixedSeconds:fx?.seconds??null,
      lineup:row.uids?.map(u=>{const m=member(u);return m?[m.i,m.l,m.r,m.s,m.taste,m.b]:null})};
    if(!pred.range){if(!fx)return;row.model='fixed224';row.range=null;row.estimate=null}
    row.trace=fx?.trace;
    if(pred.growth&&row.uids)row.xp=row.uids.map(u=>member(u)?.x||0);
    const old=activate488(row.owner,bay),now=Date.now();
    if(old?.bound)return;
    if(old?.model===row.model&&old.audit222?.base===base&&old.audit222?.seq===seq&&old.audit222?.fixed===row.audit222.fixed&&old.audit222?.fixedSeconds===row.audit222.fixedSeconds&&String(old.audit222?.geo218)===String(row.audit222.geo218)&&JSON.stringify(old.trace)===JSON.stringify(row.trace)&&String(old.xp)===String(row.xp)&&now>=old.at&&now-old.at<60000&&old.team===team&&old.owner===row.owner&&old.b===b&&old.from===from&&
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
    if(!Array.isArray(snap?.under?.slots)||!Object.keys(forecasts).length)return;
    const owner=PCP.ugOwner(snap),slots=snap.under.slots;
    if(!owner)return;
    for(const row of Object.values(forecasts)){
      if(row.owner!==owner||!row.bound||slots.some(s=>+s?.bay===row.bay&&s.start===row.bound))continue;
      if(snap.under.seqKnown252===false||snap.under.seq<(row.audit222?.base??row.audit222?.seq)+1||Date.now()<row.bound)continue;
      activate488(owner,row.bay);
      delete forecasts[row.bay];saveForecasts();
      // Removal alone cannot distinguish collection from an unseen recall.
      settle488(row,null,{id:PCP.inputHash([owner,row.bay,row.bound,row.team].join('|')),
        b:row.b,from:row.from,start:row.bound,reason:'missing',at:Date.now()});
    }
    for(const slot of slots){
      if(!slot)continue;
      if(forecasts[slot.bay]?.owner!==owner&&!forecasts[owner+':'+slot.bay])continue;
      const row=activate488(owner,slot.bay);
      if(!row||row.owner!==PCP.ugOwner(snap))continue;
      if(!(slot.start>=row.at)||slot.rc==null&&(!(slot.end>slot.start)||!slot.trip))continue;
      if(row.audit222&&slot.rc==null&&!row.bound){
        const paired=PCP.ugPair(row,slot,snap);
        if(paired){
          row.bound=slot.start;
          const a=row.audit222,base=a.base??a.seq;
          const wave=slots.filter(s=>s?.start>=row.at).sort((x,y)=>x.start-y.start);
          if(snap.under.seqKnown252===false||!Number.isSafeInteger(base)||base+wave.length!==snap.under.seq||
             base+wave.indexOf(slot)!==a.seq||wave.some((s,i)=>i&&s.start===wave[i-1].start)){
            a.unverifiedOrder=true;a.fixed=null
          }
          const real=saveObject?.ugTrace488?.find(s=>s.start===slot.start&&+s.bay===+slot.bay);
          if(a.fixed!=null&&row.trace&&real){
            for(let i=0;i<Math.min(row.trace.length,paired.passed);i++){
              const k=row.from+i-1,expected=row.trace[i],observed=real.rows[i];
              if(observed&&expected?.length===4&&expected.every(Number.isFinite)&&observed.every(Number.isFinite)&&observed.some((v,j)=>v!==expected[j])){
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
          const pending={...match,owner,start:slot.start},key='pcpUgPending'+slot.bay;
          auditQueue=auditQueue.then(()=>B.storage.local.set({[key]:pending,[key+':'+owner]:pending})).catch(()=>{})
        }
        continue
      }
      delete forecasts[slot.bay];saveForecasts();
      const exception=match?.done?null:tripException(row,slot,snap)||(row.bound?{
        id:PCP.inputHash([owner,row.bay,row.bound,row.team].join('|')),b:row.b,from:row.from,start:row.bound,reason:'stats'
      }:null);
      if(!match?.done&&!exception)continue;
      if(exception)exception.at=slot.rc>=slot.start?slot.rc:slot.start;
      settle488(row,match,exception);
    }
    function settle488(row,match,exception){
      auditQueue=auditQueue.then(async()=>{
        const key='pcpUgPending'+row.bay,archive=history488(owner);
        const data=await get(['pcpUgAudit',archive,key,key+':'+owner]);
        const log=select488(data,owner),items=log.items,excluded=log.excluded||[];
        const id=(exception||match).id,write={};
        for(const k of [key,key+':'+owner]){
          const p=data[k];
          if(p?.owner===owner&&p.id===id)write[k]=null;
        }
        if(items.some(x=>x.id===id)||excluded.some(x=>x.id===id)){
          if(Object.keys(write).length)await B.storage.local.set(write);
          return
        }
        const time=x=>x.at??x.end??x.start,latest=(x,y)=>time(y)-time(x)||String(x.id).localeCompare(String(y.id));
        const updated={owner,profile:JSON.stringify([snap.seed.id,snap.seed.since]),
          items:(exception?[...items]:[match,...items]).sort(latest).slice(0,120),
          excluded:(exception?[exception,...excluded]:[...excluded]).sort(latest).slice(0,30)};
        updated.lastExcluded476=!!updated.excluded.length&&(!updated.items.length||time(updated.excluded[0])>=time(updated.items[0]));
        const previous=data.pcpUgAudit;
        if(previous?.owner&&previous.owner!==owner)write[history488(previous.owner)]=previous;
        await B.storage.local.set({...write,pcpUgAudit:updated,[archive]:updated});recent222=updated;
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
  const routeItem418=(snap,roster)=>PCPIdle416.route418(snap,roster,ugSearch,local252(),B.runtime.getManifest().version);
  idleUnder418={
    kind:'under',
    prepare({snap}){
      if(!snap.under||bayTask||busy8||ticket8)return;
      const source=undergroundSnap106(snap);
      return routeItem418(source,PCP.ugRoster(source));
    },
    run(item,opts){
      const cached=[ugCalc?.byKey?.[ugCalc?.byTag?.ugday],localDayPlan];
      return PCPIdle416.prepareRoute418(item,{...opts,cached,accept:entry=>{localDayPlan=entry}});
    }
  };
  function fixedText252(row){const f=row?.fixed252;if(!f)return '';const fmt=v=>'通过 '+v.floor+' 层'+(v.loot?' · 至尊 '+v.loot.geo[4]+' · 传说 '+v.loot.geo[3]+' · 神奇糖果 '+v.loot.candy:'');
    return '固定序列试算 · '+fmt(f)+(f.alt?'；备选 '+f.alt.start+' 层起：'+fmt(f.alt)+(f.preferred?'（当前目标较优，仅参考）':''):'')+'（按计划顺序）'}
  function fixedJob252(snap,roster,p,offset,goal){
    if(!local252()||snap.under?.seqKnown252===false||!Number.isSafeInteger(snap.under?.seq)||!p?.team||p.team.length!==3||p.wave)return null;
    const job={k:'cur',theme:p.b,uids:p.team,start:p.start||1,preview:true,fixed252:true,fixedOnly252:true,offset252:offset,compare252:p.alternative?.start,goal252:goal};
    return {job,key:'fix252|'+roster.stamp()+'|'+JSON.stringify([job,snap.under.seq,p.team.map(u=>roster.byUid.get(String(u))?.x)])};
  }
  function prediction(row){
    if(row.conditional252)return row.b?'序列预计到 '+Math.min(1000,Math.round(row.floor)+1)+' 层':'条件均值约 '+Math.min(1000,Math.round(row.floor)+1)+' 层';
    return row.range?'平均到 '+Math.min(1000,Math.round(row.d??row.floor)+1)+' 层 · 80% 在 '+row.range.join('–')+' 层'+PCP.ugPeak308(row):row.b?'平均到 '+Math.min(1000,Math.round(row.floor)+1)+' 层':'待抽 · 均值约 '+Math.min(1000,Math.round(row.floor)+1)+' 层';
  }
  onWin('pcp-afk',()=>{if(pureAFK){cancelBays();stopPreview()}});
  onWin('pcp-pause',()=>{if(paused){cancelBays();stopPreview()}});
  document.addEventListener('change',e=>{if(e.target?.matches?.('select[data-ug-from]'))refreshBays()});
  function cancelBays(){
    if(!bayTask)return;
    clearTimeout(bayTask.timer);bayTask.worker?.terminate();bayTask=null;
  }
  async function calculateBays(snap,roster,attempt=0,deadline=Date.now()+19500){
    const key=roster.stamp(),item=routeItem418(snap,roster);
    if(!item)return;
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
          const status=document.querySelector('#ug-root [data-ug-progress]');
          const bar=status?.querySelector('progress');
          if(bar&&bar.value!==task.percent){
            bar.value=task.percent;
            status.lastElementChild.textContent=task.status;
          }
        }else if(data.t==='done'){
          const entry={tag:'ugday',res:data.res};
          if(!roster.matches(entry,'ugday')){fail();return}
          localDayPlan=entry;
          // Share a completed route, never a save. The full planner still
          // computes investment advice, future themes and alternate teams.
          if(PCPIdle416.usable418(item,entry)){
            try{
              const route=PCPIdle416.record418(item,entry);
              B.storage.local.set({pcpRoute176v026:route})?.catch?.(()=>{});
            }catch{}
          }
          cancelBays();paint();
        }else if(data.t==='fail')fail();
      };
      worker.postMessage(PCPIdle416.request418(item,B.runtime.getURL('data/'),deadline));
    }catch(_){fail()}
  }
  function loadBays(){
    if(ugLoading||ugCalcSeen)return;
    ugLoading=true;
    get(['pcpCalcCache026','pcpRoute176v026']).then(data=>{
      const route=data.pcpRoute176v026;
      if(route&&saveSnapshot?.mons&&!localDayPlan){
        const snap=undergroundSnap106(saveSnapshot),item=routeItem418(snap,PCP.ugRoster(snap));
        if(item&&route.key===item.key&&PCPIdle416.usable418(item,route.entry))localDayPlan=route.entry;
      }
      if(!ugCalcSeen)ugCalc=data.pcpCalcCache026;
      ugCalcSeen=true;ugLoading=false;
      if(ugActive())paint().catch(()=>{});
    });
  }
  try{window.__pcpOnCh((c,a)=>{if(a!=='local')return;if(c.pcpCalcCache026){ugCalcSeen=true;ugCalc=c.pcpCalcCache026.newValue}if(c.pcpCalcCache026&&ugActive()&&!paused)paint().catch(()=>{})})}catch(_){}
  
  let ugRequested=false,ugExpanded=false,ugRouteSig='',focus161=null;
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
    return undergroundSnap106(PCP.slim(PCP.unpack(JSON.parse(raw))));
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
    throw Error(message);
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
    const warning=(reserved218?'<p>当前首领战留队 '+reserved218+' 只 · 不参与地下派遣</p>':'')+(raid.active&&rows.length?'<p style="color:#ffe29e">本期 '+escUg(species[raid.id]?.n||'传说超级团战')+' · '+escUg(raid.stage)+(raid.held.length?' · 已留队 '+raid.held.length+' 只':raid.released?' · 已允许本阶段主力下矿':' · 尚未读取出战队，请先核对主力')+'</p>':'');
    const order=(job||offer8)?.planEntry?.res?.fixedPlan252?.order224;
    const day=(job||offer8)?.planEntry?.res?.fixedPlan252?.day226;
    const summary=day&&order&&order.bays.length===rows.length?'<div style="color:#a7f3d0;margin-bottom:6px">本批 '+day.exec.map(b=>(b+1)+'号').join(' → ')+' · '+'余下 '+day.path.length+' 趟预计'+escUg(PCP.ugGoals[(job||offer8).goal])+' '+PCP.ugAmount((job||offer8).goal,day.after)+'</div>':order&&order.bays.length===rows.length?'<div style="color:#a7f3d0;margin-bottom:6px">'+order.bays.map(b=>(b+1)+'号').join(' → ')+' · '+escUg(PCP.ugGoals[(job||offer8).goal])+' '+PCP.ugAmount((job||offer8).goal,order.before)+' → '+PCP.ugAmount((job||offer8).goal,order.after)+'</div>':'';
    const html=warning+summary+cards+(note8?'<p role="status">'+escUg(note8)+'</p>':'')+buttons;
    const changed=panel8._html!==html||panel8.querySelectorAll('[data-batch8=prepare]').length>1;
    if(changed){panel8._html=html;panel8.innerHTML=html}
    panel8.hidden=!html;
    // The picker may appear after the HUD cached its default position.
    // Re-evaluate only when the visible controls change, never on a countdown.
    if(changed&&buttons&&!panel8.layout20){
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
      if(!snapshot20()||conflict103())return;
      ticket8=offer8;ugPinned8=ticket8;
      const summary=document.querySelector('#ug-root [data-ug-teams]');
      if(summary){summary.replaceChildren();summary._rowKey=null}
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
            const msg=await fillOpenPicker(pk,target,team,valid,team.map(m=>species[m.i]?.n||''),job.owner);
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
          let prev='';
          await wait8(job,()=>{
            const raw=rawSave();if(!raw||raw===prev)return false;
            prev=raw;const state=PCP.unpack(JSON.parse(raw)),u=state.under;
            const sl=u?.slots?.find(x=>x&&+x.bay===r.bay);
            return PCP.ugOwner(PCP.slim(state))===job.owner&&u?.day===job.day&&+u.sent===job.sent+job.done+1&&
              sl&&same8(sl.mons?.map(m=>m.uid),r.team)&&+(sl.from||1)===r.start;
          },16000,'未收到出发回执，请核对游戏，未自动重试');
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
  let lastUgSource,lastUgRoster,lastUgProgram,lastUgGoal,lastUgRelease;
  function roster35(source,snap){
    const day=PCP.ugDate();
    if(source!==lastUgSource||lastUgRoster?.day!==day||lastUgProgram!==snap.program8||
       lastUgGoal!==snap.ugGoal||lastUgRelease!==snap.release106){
      lastUgRoster=PCP.ugRoster(snap,day);
      lastUgSource=source;lastUgProgram=snap.program8;lastUgGoal=snap.ugGoal;lastUgRelease=snap.release106;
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
    const snap=undergroundSnap106(saveSnapshot||MEM.pcpSnap);if(!snap||snap.lockOnly)return;
    // The save worker sends a ready event. Leave the last rendered route in
    // place during a background refresh. All actions still check the live save.
    if(saveApplied!==saveSequence&&saveSnapshot&&lastUgRoster?.day===PCP.ugDate()&&
       !conflict103()&&document.querySelector('#ug-root [data-pcp-ug-route]'))return;
    const cache=ugCalc,roster=roster35(saveSnapshot||MEM.pcpSnap,snap);
    const state35=status35(roster,!!snapshot20(),snap.under);
    const entry=cache?.byKey?.[cache.byTag?.ugday];
    const ready=!state35&&roster.runs>0;
    const live252=ready&&local252(),useFixed=live252&&snap.under.seqKnown252!==false;
    const currentSearch=e=>(e?.res?.search?.mode||'standard')===ugSearch;
    const candidate=ready&&currentSearch(entry)&&roster.matches(entry,'ugday')&&(useFixed?entry.res.fixedPlan252?.order224:!entry.res.fixedPlan252)?entry:null;
    const result=ready&&(candidate||(currentSearch(localDayPlan)&&roster.matches(localDayPlan,'ugday')&&(useFixed||!localDayPlan.res.fixedPlan252)?localDayPlan:null));
    if(ticket8&&(ticket8.owner!==PCP.ugOwner(snap)||ticket8.day!==PCP.ugDate()))invalidate8();
    const plan=ticket8?.rows||result?.res?.plan||[];
    const daily226=result?.res?.fixedPlan252?.day226;
    const reset483=result&&PCP.ugReset479(result.res,snap.under);
    nextLaunch483=reset483?.nextAt||Infinity;
    const hold226=daily226&&!ticket8&&daily226.skipped.length?'暂留 '+daily226.skipped.map(b=>(b+1)+'号').join('、')+'位 · '+(plan.length?'本批先派 '+plan.length+' 队':'等 '+(daily226.path[0]+1)+' 号位领回后重算'):'';

    if((result||null)!==ugShared8){ugShared8=result||null;window.dispatchEvent(new Event('pcp-ug-shared8'))}
    // Last departures must be usable with the route details collapsed.
    // Wait for native idle bays and confirmed saves, never dispatch in paint().
    const last164=ready&&roster.current&&roster.runs<=2&&!!document.querySelector('#ug-root .ug-bay.idle');
    if(!(ugRequested||last164)||!ready||result||ticket8||busy8)cancelBays();
    else if(ugCalcSeen&&bayTask?.key!==roster.stamp())calculateBays(snap,roster);
    const box=roster.byUid,goal=PCP.ugGoal(snap);
    const grid=document.querySelector('#screen-underground.active [data-ug-bays]');
    let list=grid?.parentElement.querySelector('[data-pcp-ug-route]');
    if(grid){
      // Keep the native select mounted while route progress is redrawn.
      let picker=grid.parentElement.querySelector('[data-pcp-maximize]');
      if(!picker){
        picker=document.createElement('label');picker.dataset.pcpMaximize='1';
        picker.style.cssText='display:flex;align-items:center;gap:7px;color:var(--text,#dff6ff);margin:5px 0;font:600 13px/1.4 system-ui';
        picker.innerHTML='<span>优先刷</span><select aria-label="地下探险优先资源" style="flex:1;min-width:0;padding:6px;min-height:38px;border-radius:8px;font:inherit;color:#99f8ea;background:#142f45;border:1px solid #3d8c9e"></select>';
        const select=picker.querySelector('select');
        for(const [k,label] of Object.entries(PCP.ugGoals))select.add(new Option(label+(k==='mega'?' (Mega)':''),k));
        const mode=document.createElement('button');
        mode.type='button';mode.dataset.ugMode='1';
        mode.style.cssText='min-height:38px;padding:4px 10px;border-radius:8px;background:#142f45;color:#99f8ea;border:1px solid #40869b';
        mode.title='切换计算量，已派队伍不变。极限最多复查四轮。';
        mode.onclick=()=>{
          if(ticket8||busy8||paused||pureAFK)return;
          const keys=Object.keys(ugSearchNames);
          ugSearch=keys[(keys.indexOf(ugSearch)+1)%keys.length];
          ugRequested=!!(ugRequested||ugShared8);ugExpanded=false;
          invalidate8();localDayPlan=null;stopPreview();cancelBays();ugRouteSig='';paint();
        };
        picker.append(mode);
        grid.before(picker);
      }
      const select=picker.querySelector('select');
      const mode=picker.querySelector('[data-ug-mode]');
      if(mode){
        const label=ugSearchNames[ugSearch]+' ▾';
        if(mode.textContent!==label){mode.textContent=label;mode.setAttribute('aria-label','切换搜索强度，当前'+ugSearchNames[ugSearch])}
        if(mode.disabled!==!!(ticket8||busy8||paused||pureAFK))mode.disabled=!!(ticket8||busy8||paused||pureAFK);
      }
      const mega=select.querySelector('[value="mega"]'),locked=!!PCP.stoneCheck(null,'',snap).block;
      if(mega.disabled!==locked)mega.disabled=locked;
      // A mobile picker can update value before either event. Do not
      // restore an unchanged preference while the system picker is closing.
      const plate=select.querySelector('[value="plate"]');
      const plateEmpty=snap.under?.plateRemaining252===0;
      if(plate&&plate.disabled!==plateEmpty)plate.disabled=plateEmpty;
      if(plate){
        const name=PCP.ugGoals.plate+(plateEmpty?'（已齐或待领）':'');
        if(plate.textContent!==name)plate.textContent=name;
      }
      if(select.dataset.goal!==goal){
        select.dataset.goal=goal;
        if(select.value!==goal)select.value=goal;
      }
      const note=plateEmpty&&ugPreference==='plate'?'石板已齐或待领，改刷传说宝石。':goal==='legend'?'含低档晶洞升档。':goal==='direct'?'只算直接掉落的传说晶洞。':'';
      const unlock=locked?'通关卡洛斯联盟解锁':'';
      if(mega.title!==unlock)mega.title=unlock;
      if(list&&!list.querySelector('[data-ug-teams]')){list.remove();list=null}
      if(!list){
        list=document.createElement('div');
        list.dataset.pcpUgRoute='1';
        list.style.cssText='margin:6px 0;padding:7px 9px;border-radius:11px;background:#15233c;border:1px solid #6ab0ff44;color:#eef4ff;font:500 12.5px/1.5 -apple-system,"PingFang SC","Microsoft YaHei",system-ui,sans-serif;box-sizing:border-box;max-width:100%;overflow-wrap:anywhere';
        list.innerHTML='<div style="display:flex;align-items:center;gap:6px;min-height:42px">'+
          '<div style="flex:1;min-width:0"><b data-ug-summary style="color:#ffdf90"></b><div data-ug-progress hidden><span style="font-variant-numeric:tabular-nums"></span></div></div>'+
          '<button type="button" data-pcp-ug-toggle="1" style="flex:none;min-height:42px;touch-action:manipulation;border:1px solid #6ab0ff66;background:#223861;color:#eef4ff;border-radius:8px;padding:2px 10px;font:600 13px/1.4 sans-serif;cursor:pointer"></button></div>'+
          '<div data-ug-teams></div><div data-ug-details hidden><div data-ug-odds441 hidden style="white-space:pre-line;margin:5px 0;color:#bcdff7;line-height:1.65"></div><div data-ug-itinerary></div><details data-ug-training><summary style="line-height:40px;cursor:pointer;color:#9beada">培养建议</summary><div></div></details><details data-ug-history><summary style="line-height:40px;cursor:pointer;color:#9beada">历史核对</summary></details></div>';
        grid.before(list);ugRouteSig='';
      }
      mount8(grid,snap,roster,result);
      const rows=!ticket8&&offer8?.rows||[];
      const teams=list.querySelector('[data-ug-teams]'),details=list.querySelector('[data-ug-details]');
      const training=details.querySelector('[data-ug-training]'),history=details.querySelector('[data-ug-history]');
      if(!list._ugToggles){
        list._ugToggles=true;
        history.ontoggle=training.ontoggle=()=>{if(list.isConnected&&!details.hidden)paint().catch(()=>{})};
      }
      if(result||state35||ticket8)ugRequested=false;
      if(!result||ticket8)ugExpanded=false;
      if(!ugExpanded&&training.open)training.open=false;
      const showDetails=ugExpanded||!!state35;
      if(details.hidden===showDetails)details.hidden=!showDetails;
      if(training.hidden!==!!state35)training.hidden=!!state35;
      const itinerary=details.querySelector('[data-ug-itinerary]');
      if(itinerary.hidden!==!!state35)itinerary.hidden=!!state35;
      if(showDetails){
        const odds=details.querySelector('[data-ug-odds441]');
        if(odds){
          const script=document.querySelector('script[src*="/bundle/app."],link[as="script"][href*="/bundle/app."]');
          const known=/app[.]ed54d3cde5[.]js(?:[?#]|$)/.test(script?.src||script?.href||'');
          const text=known&&saveApplied===saveSequence?PCP.ugOdds441(snap,saveObject?.reward174?.opened?.[4])?.join('\n')||'':'';
          if(odds.textContent!==text)odds.textContent=text;
          if(odds.hidden===!!text)odds.hidden=!text;
        }
      }
      if(showDetails&&history.open)stats222(history,PCP.ugOwner(snap));
      const reward=goal==='direct'?'直掉传说晶洞':PCP.ugGoals[goal];
      // A route is immutable. A native redraw or a different set of pickable bays can
      // change its visible rows without changing the saved route.
      const rowKey=rows.map(r=>r.bay).join(',');
      if(teams._result!==result||teams._rowKey!==rowKey||teams._species!==species){
        teams._result=result;teams._rowKey=rowKey;teams._species=species;
        teams.innerHTML=rows.map(r=>{
          const team=r.team.map(u=>{
            const m=box.get(String(u)),name=species[m.i]?.n||'#'+m.i;
            const icon='<img alt="" width="18" height="18" style="vertical-align:middle;image-rendering:pixelated" src="https://pokecatch-online.app/assets/pokemon/'+(m.s?'shiny/':'')+(+m.i)+'.png">';
            return '<span style="display:inline-block;max-width:100%">'+icon+(m.s?'✨':'')+escUg(name)+'</span>';
          }).join(' ');
          return '<div data-ug-team style="padding:5px 0;border-top:1px solid #ffffff20">'+
            '<div style="display:flex;flex-wrap:wrap;justify-content:space-between;gap:0 4px"><b>'+(r.bay+1)+' 号 · '+escUg(names[r.b]||r.b)+' · '+r.start+' 层起</b><span style="color:#8de8cf">'+escUg(reward)+' '+PCP.ugAmount(goal,r.value)+'</span></div>'+
            '<div style="color:#cee2fa;line-height:1.6">'+team+'</div></div>';
        }).join('');
      }
      const monNm=uid=>{const m=box.get(String(uid));return m?(m.s?'✨':'')+((species[m.i]||{}).n||('#'+m.i))+(m.r!=null?'·'+m.r+'阶':''):String(uid)};
      const activeSlots=((snap.under&&snap.under.slots)||[]).filter(s=>s&&s.rc==null&&+s.end>Date.now());
      let headerMeta='',bodyHtml='',sig='';
      if(ticket8){
        headerMeta='本轮 '+ticket8.rows.length+' 队 · '+PCP.ugGoals[ticket8.goal];
      }else if(state35){
        const returned=(snap.under?.slots||[]).filter(x=>x&&x.rc==null&&+x.end>0&&+x.end<=Date.now()).length;
        headerMeta=state35+(returned?' · '+returned+' 队已返回，待结算':'')+(activeSlots.length?' · '+activeSlots.length+' 支队伍探索中':'');
      }else if(result){
        headerMeta=rows.length||reset483?.miss?PCP.ugDayLabel483(result.res,reset483):hold226||(activeSlots.length?'等队伍返回后再配队':'暂无可用队伍');
        sig='done|'+roster.stamp()+'|'+rowKey;
        if(ugExpanded&&result.res.route?.length){
          const route=result.res.route,rounds=new Map();let floors=0;
          for(const sl of activeSlots)rounds.set(0,Math.max(rounds.get(0)||0,((+sl.end||0)-Date.now())/1000));
          const fixedRows=[];
          const rowHtmls=route.map((row,index)=>{
            const zoneTxt=row.b?(names[row.b]||row.b):('待抽('+Object.keys(row.odds||{}).map(k=>names[k]||k).join('/')+')');
            if(!row.team.length)return `<div style="padding:5px 7px;border-radius:8px;background:#ffffff0a"><b>第${row.number}场 · ${row.bay+1}号位 · ${escUg(zoneTxt)}${row.wave?'（待领回复核）':''}</b> <span style="opacity:.75">未排满 · 请检查可用队员、占用和模拟数据</span></div>`;
            floors+=row.cleared;rounds.set(row.wave,Math.max(rounds.get(row.wave)||0,row.seconds));
            const ord=plan.findIndex(p=>!row.wave&&p.bay===row.bay&&p.b===row.b),endTxt=prediction(row),fp=ord>=0?fixedJob252(snap,roster,row,ord,goal):null,fc=fp&&previews.get(fp.key),fixed=fc?.fixed252||row.fixed252;
            const validFixed=live252&&ord>=0&&fixed&&fixed.seq===snap.under?.seq+ord;
            const cond=row.conditional252&&live252&&row.conditional252.seq===snap.under?.seq+index?row.conditional252:null;
            const fixedInfo=validFixed?fixedText252({fixed252:fixed}):cond&&row.b?'领回后按实际主题重算 · 暂估通过 '+Math.round(cond.floor)+' 层':cond?'按未揭晓洞穴概率试算 · 约 '+Math.round(cond.floor)+' 层 · '+PCP.ugGoals[goal]+' '+PCP.ugAmount(goal,cond.value):'';
            if(validFixed&&fixed.loot)fixedRows.push(fixed.loot);
            return `<div style="padding:5px 8px;border-radius:8px;background:#ffffff0c;border-left:3px solid #6ab0ff"><div style="display:flex;flex-wrap:wrap;justify-content:space-between;gap:4px"><b>第${row.number}场 · ${row.bay+1}号位 · ${escUg(zoneTxt)}${reset483?.departures[index]?.today===false?'（预计来不及）':row.wave?'（待领回复核）':''}</b><span style="color:#ffd97d;font-weight:700">${row.start}层起 → ${escUg(endTxt)} · 约${fmtUgDur(row.seconds)}</span></div><div style="color:#cde4ff;margin-top:2px">${escUg(row.team.map((uid,i)=>monNm(uid)+(row.copyNotes?.[i]?'（'+row.copyNotes[i]+'）':'')).join('、'))} <span style="opacity:.75">· 预计${PCP.ugGoals[result.res.goal]} ${PCP.ugAmount(result.res.goal,row.value)}${row.seconds>0?' · 每小时约 '+PCP.ugAmount(result.res.goal,3600*row.value/row.seconds):''}</span></div>${fixedInfo?'<div style="color:var(--muted,#b9d9ed)">'+escUg(fixedInfo)+'</div>':''}</div>`;
          });
          const elapsed=daily226?.wall??[...rounds.values()].reduce((a,b)=>a+b,0);
          const detailMeta=`${reset483?.miss?'全路线含预计来不及的场次 · ':''}已排 ${route.filter(row=>row.team.length===3).length} 场 · 约 ${Math.round(floors)} 层 · 需 ${fmtUgDur(elapsed)}`;
          const stats=result.res.search,order=result.res.fixedPlan252?.order224,steps=[];
          if(order?.checked>1)steps.push('比较了 '+order.checked+' 种出发顺序');
          if(stats?.blocks)steps.push('多队重组 '+stats.blocks+' 次，采用 '+stats.blockWins+' 次');
          if(stats?.enumerated)steps.push('末场检查了 '+stats.enumerated+' 种组合');
          else if(stats?.tested)steps.push('比较 '+stats.tested+' 种调整，采用 '+stats.accepted+' 种');
          const process=steps.length?'<details data-ug-steps441><summary style="cursor:pointer;line-height:34px;color:#a9bfdc">计算过程</summary>'+steps.map(escUg).join('<br>')+'</details>':'';
          sig=`ok|${ugSearch}|${ugExpanded?1:0}|${roster.stamp()}|${result.res.income}|${JSON.stringify([stats?.policy,reset483?.count,reset483?.scheduled,reset483?.occupied,reset483?.pending,Math.ceil(reset483?.freeAt/60),reset483?.estimated,stats?.ceiling])}|${route.map(r=>r.team.join(',')).join(';')}|${activeSlots.length}|${Math.floor(elapsed/60)}|${rowHtmls.join('').length}|${PCP.inputHash(rowHtmls.join(''))}`;
          const sum=fixedRows.reduce((a,l)=>({sup:a.sup+(l.geo?.[4]||0),legend:a.legend+(l.geo?.[3]||0),candy:a.candy+(l.candy||0)}),{sup:0,legend:0,candy:0});
          const full=result.res.fixedPlan252;
          const dailyText=daily226?'<div style="padding:6px 0;color:#a7f3d0">'+(daily226.tailBays?.length?'末趟比较 '+daily226.tailBays.map(b=>b+1).join('、')+' 号位 · 选 '+(daily226.path.at(-1)+1)+' 号位<br>':'')+'全天 '+roster.perDay+' 趟 · 已出发 '+snap.under.sent+' 趟 · 剩余顺序 '+daily226.path.map(b=>b+1).join(' → ')+'<br>全路线试算 · 至尊 '+daily226.mega.toFixed(2)+' 个 · 通过 '+Math.round(daily226.layers)+' 层 · 传说折算 '+daily226.legend.toFixed(2)+'</div>':'';
          const fullText=full&&live252?'<div style="margin-top:6px;color:var(--muted,#b9d9ed)">固定路线优化 '+full.count+' 场 · 目标条件估计 '+PCP.ugAmount(goal,full.value)+'（按当前昼夜；未揭晓洞穴按概率）</div>':'';
          const totals=fixedRows.length?'<div style="margin-top:6px;color:var(--muted,#b9d9ed)">当前顺序条件试算（'+fixedRows.length+' 队） · 至尊 '+sum.sup+' · 传说 '+sum.legend+' · 神奇糖果 '+sum.candy+'</div>':'';
          const branches=PCP.ugBranch218(result.res,names,monNm,reset483);
          const policyText=branches.length?'<div style="margin:8px 0;line-height:1.65;color:#b9e6ed">'+branches.map(escUg).join('<br>')+'</div>':'';
          bodyHtml=`<div style="margin-top:5px;color:#cbddf8">${escUg(note+detailMeta)}</div>${dailyText}${fullText}${totals}<div style="display:grid;gap:5px;margin-top:7px;max-height:36vh;overflow:auto">${rowHtmls.join('')}</div>${policyText}${process}`;
        }
      }else if(bayTask?.error){
        headerMeta='配队未完成';
      }else if(!bayTask){
        headerMeta='今日剩余 '+roster.runs+' 场'+(locked?' · 卡洛斯通关后解锁至尊':'');
      }
      const summary=list.querySelector('[data-ug-summary]'),progress=list.querySelector('[data-ug-progress]');
      const busy=!!bayTask&&!bayTask.error;
      if(summary.textContent!==headerMeta)summary.textContent=headerMeta;
      if(busy){
        if(progress.hidden){
          const bar=document.createElement('progress');
          bar.setAttribute('aria-label','配队进度');bar.max=100;bar.value=bayTask.percent;
          bar.style.cssText='display:block;width:100%;height:6px';
          progress.prepend(bar);progress.hidden=false;
        }
        if(progress.firstElementChild.value!==bayTask.percent)progress.firstElementChild.value=bayTask.percent;
        if(progress.lastElementChild.textContent!==bayTask.status)progress.lastElementChild.textContent=bayTask.status;
      }else if(!progress.hidden){progress.hidden=true;progress.querySelector('progress')?.remove()}
      const btn=list.querySelector('[data-pcp-ug-toggle]');
      const label=bayTask?.error?'重试':busy?'停止计算':result?(ugExpanded?'收起详情':'路线详情'):'计算配队';
      const hide=!!(ticket8||!ready||busy&&last164);
      if(btn.hidden!==hide)btn.hidden=hide;
      if(btn.textContent!==label)btn.textContent=label;
      const expanded=String(ugExpanded||busy);
      if(btn.getAttribute('aria-expanded')!==expanded)btn.setAttribute('aria-expanded',expanded);
      if(ugExpanded&&ugRouteSig!==sig){
        ugRouteSig=sig;
        const showSteps=itinerary.querySelector('[data-ug-steps441]')?.open;
        itinerary.innerHTML=bodyHtml;
        if(showSteps)itinerary.querySelector('[data-ug-steps441]')?.setAttribute('open','');
      }
      let advice226=grid.parentElement.querySelector('[data-pcp-hold226]');
      if(hold226){
        if(!advice226){advice226=document.createElement('div');advice226.dataset.pcpHold226='1';advice226.style.cssText='margin:5px 0;padding:7px;background:#342c1c;color:#ffe193;border-radius:8px;font:600 13px/1.5 system-ui';grid.before(advice226)}
        const eta=Math.max(0,daily226.wait-(Date.now()-daily226.plannedAt)/1000);
        const msg=hold226+(eta>0?' · 约 '+fmtUgDur(eta):'')+' · '+PCP.ugGoals[goal]+' '+PCP.ugAmount(goal,daily226.before)+' → '+PCP.ugAmount(goal,daily226.after);
        if(advice226.textContent!==msg)advice226.textContent=msg
      }else advice226?.remove();
    }else list?.remove();
    const pending=[];
    const trainingBays=[];
    const trainingHost=ugExpanded&&!ticket8&&list?.querySelector('[data-ug-training][open] > div');
    for(const bay of document.querySelectorAll('.ug-bay')){let label=bay.querySelector(':scope > [data-pcp-ug-plan]');const text=bay.querySelector('.ug-theme')?.textContent||'';
      let clock=bay.querySelector(':scope > [data-pcp-ug-clock]');const slot=((snap&&snap.under&&snap.under.slots)||[]).find(s=>+s.bay===+bay.dataset.bay);
      if(!bay.classList.contains('idle')&&slot&&slot.rc==null&&+slot.end>0){if(!clock){clock=document.createElement('span');clock.dataset.pcpUgClock='1';clock.style.cssText='display:inline-flex;align-items:center;font-variant-numeric:tabular-nums;margin:4px 0 0;padding:3px 8px;border-radius:6px;background:#17203be6;border:1px solid #6ab0ff55;color:#dff7ec;font:700 12px/1.3 sans-serif;pointer-events:none;max-width:100%;box-sizing:border-box;overflow-wrap:anywhere';bay.appendChild(clock)}clock.dataset.end=String(slot.end);
        const paired=PCP.ugPair(forecasts[slot.bay],slot,snap);
        clock.dataset.reach=slot.trip?(slot.trip.complete?'通关 1000 层':'存档终点 · 通过 '+slot.trip.last+' 层')+
          (paired?(paired.fixed!=null?' · 出发预测 '+paired.fixed+' 层 · 偏差 '+paired.fixedDelta:'')+(paired.range?' · 统计 '+paired.range.join('–'):''):''):'';
      }else if(clock)clock.remove();
      const ix=plan.findIndex(p=>p.bay===+bay.dataset.bay&&names[p.b]&&text.includes(names[p.b]));const p=plan[ix];
      const ok=bay.classList.contains('idle')&&p&&roster.canPick(p.b,+bay.dataset.bay)&&roster.valid(p.team,+bay.dataset.bay);
      if(!ok){
        // An explicitly selected team can depart without opening the day plan.
        if(!busy8&&ready&&!daily226?.skipped.includes(+bay.dataset.bay)&&bay.classList.contains('idle')&&live252&&snap.eventTeams?.['under:'+bay.dataset.bay]?.length===3){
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
        label?.remove();
        continue;
      }
      if(!label){label=document.createElement('div');label.dataset.pcpUgPlan='1';label.style.cssText='padding:3px 5px;margin:2px 0;border-radius:6px;background:#263250;border:1px solid #6ab0ff44;color:#fff;font:600 12.5px/1.45 sans-serif;box-sizing:border-box;width:100%;max-width:100%;flex:1 0 100%;overflow-wrap:anywhere;pointer-events:none';bay.appendChild(label)}
      if(trainingHost)trainingBays.push(p);
      const startF=p.start||1,selected=+(bay.querySelector('select[data-ug-from]')?.value||1);
      const pinned224=live252&&p.fixed252&&p.fixed252.seq===snap.under?.seq+ix&&selected===startF&&same8(snap.eventTeams?.['under:'+p.bay],p.team);
      const preview=!busy8&&!pinned224&&snap.eventTeams?.['under:'+bay.dataset.bay]?.length===3&&(ugExpanded||ticket8||live252)&&PCP.ugSelection(snap,roster,+bay.dataset.bay,p.b,selected,live252?null:p);
      if(preview&&live252){preview.job.fixed252=true;preview.job.auditTrace=true;preview.key+='|local252:'+snap.under?.seq}
      const actual=preview&&previews.get(preview.key);
      if(preview&&!actual)pending.push(preview);
      const fp=ugExpanded&&!ticket8&&!p.fixed252?fixedJob252(snap,roster,p,ix,goal):null,fx=fp&&previews.get(fp.key)?.fixed252;
      if(fp&&!previews.has(fp.key)&&(!p.fixed252||p.fixed252.seq!==snap.under.seq+ix||p.alternative))pending.push(fp);
      const bayId=+bay.dataset.bay,ids=snap.eventTeams?.['under:'+bayId];
      const team=ids?.length===3?PCP.ugTeamKey(ids.map(u=>box.get(String(u)))):null;
      const same=team&&startF===selected&&ids.every((u,i)=>String(u)===String(p.team[i]));
      if(!busy8)rememberTrip(snap,bayId,p.b,selected,team,actual||(same?p:null),box);
      const durPart=p.seconds?' · 约'+fmtUgDur(p.seconds):'';
      const real=ugExpanded&&preview?(actual?.growth?'计入途中升级 · ':'')+'实选 '+selected+' 层起 → '+(actual?prediction(actual)+' · 约'+fmtUgDur(actual.seconds):previewTask?.failed?'暂无预测':'计算中')+'\n':'';
      const hour=ugExpanded&&p.alternative?'\n按小时收益 · '+p.alternative.start+' 层起 · 约'+fmtUgDur(p.alternative.seconds):'';
      const fixedNote=ugExpanded&&(live252&&actual?.fixed252?'若下一趟派出：'+fixedText252(actual)+'\n':live252&&fx?fixedText252({fixed252:fx})+'\n':live252&&p.fixed252&&p.fixed252.seq===snap.under?.seq+ix?fixedText252(p)+'\n':'');
      const hourly224=ugExpanded&&p.seconds>0?' · 每小时约 '+PCP.ugAmount(goal,3600*p.value/p.seconds):'';
      const advice=pinned224&&ugExpanded?'第 '+(ix+1)+' 顺位 · 预计到 '+p.fixed252.reach+' 层 · '+fmtUgDur(p.seconds)+hourly224+'\n'+fixedText252(p):!ugExpanded?startF+' 层起 · 预计'+PCP.ugGoals[ticket8?.goal||result.res.goal]+' '+PCP.ugAmount(ticket8?.goal||result.res.goal,p.value)+durPart+(actual?.fixed252?' · 下一趟实选预计到 '+actual.fixed252.reach+' 层':pinned224?' · 预计到 '+p.fixed252.reach+' 层':''):real+fixedNote+'建议 '+startF+' 层起 → '+prediction(p)+durPart+hour+' · '+PCP.ugGoals[ticket8?.goal||result.res.goal]+' '+PCP.ugAmount(ticket8?.goal||result.res.goal,p.value)+'\n第 '+(p.number||ix+1)+' 场 · '+p.team.map(u=>{const m=box.get(String(u));return (m.s?'✨':'')+((species[m.i]||{}).n||String(m.i))}).join('、');
      if(label.textContent!==advice){label.style.whiteSpace='pre-line';label.textContent=advice}
    }
    if(trainingBays.length&&grid&&ugInvest150){
      const owner=PCP.ugOwner(snap);
      const p=trainingBays.find(x=>focus161?.owner===owner&&x.bay===focus161.bay)||trainingBays[0];
      const others=new Set(plan.filter(x=>x!==p).flatMap(x=>x.team.map(String)));
      const mons=snap.mons.filter(x=>!others.has(String(x.u))&&!roster.reason(x.u,p.bay));
      ugInvest150.mount(trainingHost,'under',{...snap,mons},{b:p.b,bay:p.bay,start:p.start||1,team:p.team,
        choices:trainingBays.map(x=>x.bay),goal:PCP.ugGoal(snap)},null,bay=>{
          focus161={owner,bay};paint().catch(()=>{});
        });
    }else ugInvest150?.stop();
    if(pending.length)previewBays(snap,pending);else stopPreview();tick()}
  function tick(){for(const el of document.querySelectorAll('[data-pcp-ug-clock]')){const s=Math.max(0,Math.ceil((+el.dataset.end-Date.now())/1000));const text=(el.dataset.reach?el.dataset.reach+' · ':'')+(s?'剩余 '+Math.floor(s/3600)+'小时'+Math.floor(s%3600/60)+'分'+s%60+'秒':'已返回');if(el.textContent!==text)el.textContent=text}}
  let clockTimer=0,observedRoot=null,deadline35=Infinity,nextLaunch483=Infinity,day20=null;
  function check35(now){
    if(now<deadline35)return;
    deadline35=Infinity;
    for(const slot of saveSnapshot?.under?.slots||[])if(slot.rc==null&&+slot.end>now)deadline35=Math.min(deadline35,+slot.end);
    lastUgSource=null;
    offerSave('underground',false);
    paint().catch(()=>{});
  }
  const bayObserver=new NativeObserver(records=>{
    if(records.some(r=>r.type==='attributes'&&r.target.matches('.ug-bay')&&r.oldValue!==r.target.getAttribute('class'))){
      offerSave('underground',false);refreshBays();return;
    }
    if(records.some(record=>[...record.addedNodes].some(node=>node.nodeType===1&&!node.closest?.('[data-pcp-ug-clock],[data-pcp-ug-plan],[data-pcp-ug-route],[data-pcp-maximize],[data-pcp-batch8],[data-pcp-hold226],[data-pcp=training140]'))))refreshBays();
  });
  function refreshBays(){
    if(dead()||paused||document.hidden||!ugActive()){
      ugInvest150?.stop();if(!ugActive())ugExpanded=ugRequested=false;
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
      bayObserver.observe(root,{childList:true,subtree:true,attributes:true,attributeOldValue:true,attributeFilter:['class']});
    }
    paint().catch(()=>{});
    if(!clockTimer&&root)clockTimer=hudInterval(()=>{
      if(!ugActive()||!observedRoot?.isConnected){clearInterval(clockTimer);clockTimer=0;return}
      if(document.hidden||paused)return;
      const today=PCP.ugDate();if(day20!==today){day20=today;deadline35=0}
      const now=Date.now();
      if(now>=nextLaunch483&&now<deadline35){nextLaunch483=Infinity;paint().catch(()=>{})}
      check35(now);if(observedRoot.querySelector('[data-pcp-ug-clock]'))tick();
    },1000);
  }
  const changeGoal=value=>{
    const goal=PCP.ugGoal({ugGoal:value});
    if(ugPreference===goal)return;
    ugRequested=!!(ugRequested||ugShared8);ugExpanded=false;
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
    if(ugShared8){
      ugExpanded=!ugExpanded;
    }else{
      ugRequested=retry||!bayTask;
      ugExpanded=false;
    }
    // Some mobile pickers change value before notifying the extension.
    if(readGoal203(list.parentElement.querySelector('[data-pcp-maximize] select')))return;
    paint().catch(()=>{if(list.isConnected)btn.textContent='计算未完成，点击重试'});
  },true);

  watchScreen('screen-underground',()=>{raidHud416?.();refreshBays()},'#ug-root');
  window.addEventListener('pcp-save-ready',()=>{checkTrips(saveSnapshot);if(ugActive())refreshBays()});
})();

(function mountCasino(){
  const pushMemory475=new Map();
  let manual166=null,notice166='',pending169=null,push425=null,forecast426=null,shop438=null;
  function casinoBattle461(rst){
    if(rst?.battleShiny||wildDomGuard207(rst))return '遇到野生异色，已暂停';
    // Candy battles use the tower engine. They never need map navigation,
    // while a wild encounter, a real tower or a league must still yield.
    if(rst?.why==='对战塔'&&rst.towerKind==='candy'&&rst.battleKind!=='wild')return '';
    return rst?.why&&rst.why!=='传说区域'&&!rst.raidBattle?'正在进行'+rst.why+'，已暂停':'';
  }
  function pushGuard425(owner){
    const s=saveSnapshot;
    if(!s?.seed||s.lockOnly||!owner||PCP.ugOwner(s)!==owner||s.linkSide==='to')return '请核对训练家';
    if(dead()||paused||pureAFK||panelActive||document.hidden||!document.hasFocus()||navigator.onLine===false)return '已暂停操作';
    if(manual166||pending169||casinoBatch164(s)?.owns||!tabOwner.tick()||window.__pcpFlow108?.blocked()||
       AUTO.who&&AUTO.until>Date.now()||document.querySelector('#modal-root.open,#evt-pick.open,#screen-casino.active .cs-auto.on,#screen-casino.active .cs-auto[aria-pressed="true"]'))return '已让出操作';
    const battle=casinoBattle461(s.rst);if(battle)return battle;
    if(s.casino?.push?.hasMega)return '胡地进化石在台上，请手动瞄准';
    return reason169().replace('老虎机','推币').replace('摇推币','推币');
  }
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
      const pct=budgetPct,mode=mode217(snap),balls=enabled222(),loop=loop224();
      const ready=()=>{
        if(pending169?.ready!==ready)return;
        if(!wildReady169()){
          if(!paused&&!dead()&&!document.hidden&&!pureAFK&&!conflict103())offerSave('手动摇老虎机',false);
          return;
        }
        clear169();
        const fresh=saveSnapshot;
        if(!screen.isConnected||!screen.classList.contains('active')||screen.dataset.tab!=='slots'||document.hidden||!document.hasFocus()||panelActive||paused||dead())return fail('已取消');
        if(pct!==budgetPct||mode!==mode217(fresh)||balls!==enabled222()||loop!==loop224())return fail('设置变了，请重新开始');
        // Keep the amount the player saw on tap. Passive earnings during
        // a save refresh must not cancel a spin or enlarge its budget.
        prepare169(screen,choice,snap,true);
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
    const live=saveSnapshot;
    if(!live||!PCP.ugOwner(snap)||PCP.ugOwner(snap)!==PCP.ugOwner(live)||snap.linkSide!==live.linkSide||
      JSON.stringify(snap.seed)!==JSON.stringify(live.seed))return fail('训练家变了，请重新开始');
    const blocked=casinoBattle461(live.rst);if(blocked)return fail(blocked+'，未下注');
    if(!Number.isSafeInteger(live.money)||live.money<snap.money)return fail('余额减少，请重新确认预算');
    if(JSON.stringify(slotState484(live))!==JSON.stringify(slotState484(snap)))return fail('机台记录变化，请重新确认');
    if((snap.casino?.coins||0)!==(live.casino?.coins||0)||JSON.stringify(snap.casino?.sq)!==JSON.stringify(live.casino?.sq))
      return fail('代币或转数变了，请重新开始');
    const plan=batch166(saveSnapshot,Math.floor(snap.money*budgetPct/100));
    if(!plan||plan.cost!==choice.cost||plan.out!==choice.out||plan.policy!==choice.policy||plan.policy&&JSON.stringify(plan.picks)!==JSON.stringify(choice.picks))return fail('组合已变化，请重新核对');
    plan.autoBalls=enabled222();
    plan.mode217=mode217();plan.quick=quick225();plan.sugar=0;
    plan.speed=plan.out/(spinTime484(plan.picks)+9600*batches222(plan.out));
    plan.loop=plan.autoBalls&&loop224();plan.round=1;plan.lastBalls=plan.lastProceeds=plan.sold=plan.proceeds=plan.totalTurns=plan.totalWon=0;
    if(plan.loop){
      if(!saveObject?.bag166)return fail('背包未同步');
      plan.stock={...saveObject.bag166};plan.gains={};
    }
    plan.started229=Date.now();plan.batches229=0;plan.forecast229=forecast229(saveSnapshot,plan,saveSnapshot.money-plan.reserve,plan.quick,plan.autoBalls,plan.loop);
    plan.balance=saveSnapshot.casino?.coins||0;plan.played=0;manual166=plan;notice166='';plan.at=Date.now();plan.timer=hudInterval(run166,800);draw166(screen);run166();
  }
  const modes217={quick:'效率优先',value:'收益最大',full:'用足预算'};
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
    if(!l?.paid||!l.balls||l.mixed)return 250;
    return Math.max(0,(l.cash+eligibleSales486(s,l))/l.balls);
  }
  function eligibleSales486(s,l){
    let value=0;
    for(const [k,n] of Object.entries(l.drops||{})){
      if(n>0&&sellable224(k,s))value+=n*PCP.farmSale160(k);
    }
    return value;
  }
  function depth217(budget){return Math.max(40,Math.min(400,Math.ceil(budget/2500)))}
  // A forecast often uses its own next round as the next starting point.
  // Keep these read-only results local to select217; only copies go to play.
  const budgetMemo424=new Map();
  function budget424(s,cash){
    const c=s.casino||{};
    const k=JSON.stringify([s.seed,s.linkSide,s.money,cash,PCP.slotPolicy213(s),c.sq,c.coins,c.ledger,...slotState484(s)]);
    if(budgetMemo424.has(k))return budgetMemo424.get(k);
    const p=PCP.slotBudget212(s,cash);
    if(budgetMemo424.size>=48)budgetMemo424.delete(budgetMemo424.keys().next().value);
    budgetMemo424.set(k,p);
    return p;
  }
  const recent217=new Map();
  function select217(s,budget,mode,balls,loop,rate=rate217(s),hour=hourly217(s),pilot=false){
    if(!Number.isSafeInteger(budget)||budget<2500||budget>s.money)return null;
    const c=s.casino||{},policy=PCP.slotPolicy213(s);
    if(s.lockOnly||s.linkSide==='to'||c.free===null||c.bonus===null||c.coins===null)return null;
    // Both owner inputs are already present. Skip a second owner hash on every preview.
    const key=JSON.stringify([s.seed?.since,s.seed?.id,s.linkSide,c.sq,c.coins,s.money,budget,mode,balls,loop,
      rate,hour,policy,pilot,!!s.casino,c.free,c.bonus,c.slotN]);
    const copy=x=>x&&({...x,sq:{...x.sq},picks:x.picks.map(p=>({...p}))});
    if(recent217.has(key))return copy(recent217.get(key));
    const plan=budget424(s,budget);
    if(!plan||policy!=='optimal'||mode==='full'||mode==='value'&&!loop){
      if(recent217.size>=48)recent217.delete(recent217.keys().next().value);
      recent217.set(key,plan);return copy(plan);
    }
    const parts=plan.picks,coins=c.coins||0;
    // For one round all subsets fit in six bits. Compare all eligible choices,
    // without sorting or constructing a separate picks list for each one.
    if(!loop&&mode==='quick'){
      const t=pilot?pilotMs484:manualMs484;
      let best=-1,mask=0,price=0,won=0;
      for(let i=1;i<1<<parts.length;i++){
        let cost=0,out=0,ms=8000;
        for(let j=0;j<parts.length;j++)if(i&(1<<j)){
          const x=parts[j];cost+=x.cost;out+=x.coinsOut;ms+=t[x.mult]*x.steps;
        }
        if(out<.35*plan.out)continue;
        if(balls)ms+=9600*batches222(coins+out);
        const score=out/ms;
        if(score>best||score===best&&(out>won||out===won&&cost<price)){
          best=score;mask=i;won=out;price=cost;
        }
      }
      const choice={...plan,picks:parts.filter((_,j)=>mask&(1<<j)),out:won,cost:price};
      if(recent217.size>=48)recent217.delete(recent217.keys().next().value);
      recent217.set(key,choice);return copy(choice);
    }
    const options=[];
    for(let i=1;i<1<<parts.length;i++){
      const picks=parts.filter((_,j)=>i&(1<<j));
      const sum=k=>picks.reduce((n,x)=>n+x[k],0);
      const out=sum('coinsOut'),cost=sum('cost');
      const ms=spinTime484(picks,pilot)+(balls?9600*batches222(coins+out):0);
      const score=mode==='quick'?out/(ms+8000):out;
      options.push({picks,out,cost,ms,score});
    }
    const base=options.at(-1);
    // Include a cheaper prefix portfolio even when the full plan has one lane.
    if(loop&&budget>=25000){
      const half=budget424(s,Math.floor(budget/2));
      if(half&&half.cost!==base.cost){
        const ms=spinTime484(half.picks,pilot)+9600*batches222(coins+half.out);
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
        const next=left>=2500&&budget424({...s,money:left,casino:{...c,sq,coins:rem}},left);
        if(next){
          const dt=5600+spinTime484(next.picks,pilot)+9600*batches222(rem+next.out);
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
  function wait217(s,budget,p,pct,pilot=false){
    const hour=hourly217(s)*pct/100;
    if(!hour||PCP.slotPolicy213(s)!=='optimal')return null;
    const sq={...s.casino?.sq};
    for(const x of p?.picks||[]){const k=x.mult+'x3';sq[k]=(sq[k]||0)+x.steps}
    const after={...s.casino,sq,coins:(s.casino?.coins||0)+(p?.out||0)};
    for(const min of [5,15,30]){
      const amount=budget+Math.floor(hour*min/60);
      const later=select217({...s,money:amount},amount,'quick',false,false,undefined,undefined,pilot);
      if(!later)continue;
      const now=p?.out||0;
      const left=amount-(p?.cost||0);
      const extra=p&&select217({...s,money:left,casino:after},left,'quick',false,false,undefined,undefined,pilot);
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
    const ms=f.spinTime+f.batches*9600+f.overhead;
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
    if(f&&balls&&l?.balls>=200&&!l.mixed){
      const qty=k=>Math.round(f.count*(l.drops?.[k]||0)/l.balls);
      msg+='\n按本次记录估算 L '+qty('exp-candy-big')+' · XL '+qty('exp-candy-xl')+' · 星桃 '+qty('starf-berry')+' · 靛莓 '+qty('belue-berry');
    }
    if(!preview105)msg+='\n'+(hour?'本图实测约 '+fmtN(hour)+' ₽/时':'本图挂机收益采样中')+(wait?' · 建议攒 '+wait.min+' 分钟，首轮约 '+wait.out+' 枚':'');
    el.textContent=msg;
    compare.ontoggle=()=>{
      if(!compare.open||compare.hidden)return;
      compare.querySelector('div').textContent=Object.entries(modes217).map(([m,label])=>
        (mode===m?'✓ ':'')+label+' · '+report217(s,m,balls,loop).text).join('\n')+'\n按最多 12 轮估算，实际以结算为准。效率优先可提前停手，收益最大比较两轮，用足预算会继续投到余额不足或没有收益。';
    };
    if(compare.open)compare.ontoggle();
  }

  advisor217={select:(s,cash,mode,balls,loop)=>select217(s,cash,mode,balls,loop,undefined,undefined,true),
    mode:mode217,wait:(s,b,p,pct)=>wait217(s,b,p,pct,true),hour:hourly217,
    speed:(p,coins)=>p.out/(spinTime484(p.picks,true)+9600*batches222(coins+p.out))};
  onWin('pcp-save-ready',()=>observe217(saveSnapshot,Date.now(),!manual166&&!document.hidden&&!!document.querySelector('#screen-adventure.active')));
  function quick225(){return mode217()==='quick'}
  function sugar225(s){
    const l=s?.casino?.ledger;
    return l&&(l.balls||l.rare||s.casino.mid||l.mixed)?'本次买球 '+l.balls+' 颗 · 实收升级糖 '+l.rare+' 颗'+(l.mixed?'（含免费或来源未分）':''):'升级糖按弹珠结算统计，推币机另计';
  }
  function batch166(s,budget,quick=quick225(),balls=enabled222()){
    return select217(s,budget,mode217(s),balls,balls&&loop224());
  }
  function end166(msg){
    if(!manual166)return;
    if(manual166.wake218)clearTimeout(manual166.wake218);
    manual166.lock216?.reels?.disconnect();
    manual166.lock216?.watch?.disconnect();
    clearInterval(manual166.timer);
    notice166=msg+' · 用时 '+duration229(Date.now()-manual166.started229)+' · 已确认 '+(manual166.totalTurns+manual166.turns)+' 把 / '+(manual166.totalWon+manual166.won)+' 枚';
    document.querySelector('[data-shop224]')?.remove();
    if(manual166.spent484)notice166+=' · 扣款 '+fmtN(manual166.spent484)+' ₽';
    if(manual166.loop)notice166+=' · 已卖 '+manual166.sold+' 件 / 回款 '+manual166.proceeds+' ₽';
    if(manual166.autoBalls)notice166+=' · 已得升级糖 '+manual166.sugar+' 颗';
    const wasBalls=manual166.pachi;
    if(wasBalls)notice166+=' · 已确认投出 '+manual166.played+' 颗';
    // A player-started batch never navigates back to adventure on finish.
    manual166=null;lastSig='';render();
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
  // A wake-up never repeats a purchase or sale. Re-enter the guarded state
  // machine and check the latest account, screen, inventory and receipt.
  function wake218(a,delay=25){
    if(a!==manual166||a.wake218)return;
    a.wake218=setTimeout(()=>{
      a.wake218=0;
      if(a===manual166)run166();
    },delay);
  }
  function move224(a,dest){
    const b=document.querySelector('#side [data-screen="'+dest+'"]:not(.locked),#tabs [data-screen="'+dest+'"]:not(.locked)');
    if(!b||b.disabled||b.getAttribute('aria-disabled')==='true'||!manualSafe166())return end166('无法安全切换到'+(dest==='shop'?'商店':'游戏城'));
    if(dest==='shop')a.shop229=Date.now();
    a.phase=dest;a.at=Date.now();b.click();wake218(a,65);
  }
  function finish224(a,s){
    if(!a.loop)return end166('本批完成');
    if(Object.keys(a.gains).some(k=>qty224(a,k,s)))return move224(a,'shop');
    return again224(a,s);
  }
  function again224(a,s){
    const cash=s.money-a.reserve;
    if(!Number.isSafeInteger(cash)||cash<2500)return end166('本批完成 · 可用余额不足');
    if(s.casino?.ledger?.mixed)a.lastRate=undefined;
    else if(a.played>a.lastBalls)a.lastRate=(a.proceeds-a.lastProceeds)/(a.played-a.lastBalls)+(s.casino?.ledger?.balls?s.casino.ledger.cash/s.casino.ledger.balls:0);
    const next=select217(s,cash,a.mode217,a.autoBalls,a.loop,a.lastRate);
    if(next&&(a.policy!==next.policy||mode217(s)!==a.mode217))return end166('倍率策略已改变，已停止复投');
    if(next&&a.quick){
      const ms=spinTime484(next.picks)+9600*batches222(a.balance+next.out);
      if(next.out/ms<Math.max(a.speed*.5,hourly217(s)/3600000*2.310625/2500))return end166('省时收尾 · 可用余额 '+cash+' ₽');
    }
    if(!next)return end166('本批完成 · 当前预算没有可赢币组合');
    a.lastBalls=a.played;a.lastProceeds=a.proceeds;
    a.totalTurns+=a.turns;a.totalWon+=a.won;
    a.batches229=0;a.forecast229=forecast229(s,next,cash,a.quick,a.autoBalls,a.loop,a.lastRate,a.speed);
    Object.assign(a,next,{round:a.round+1,gains:{},estimate:null,pachi:false,wait:null,at:Date.now()});
    document.querySelector('[data-shop224]')?.remove();
    if(a.phase==='shop')return move224(a,'casino');
    a.phase='casino';wake218(a);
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
      a.opened=true;mode.click();wake218(a,50);return;
    }
    a.opened=false;
    const row=shop.querySelector('.sh-sell[data-id="'+k+'"]'),input=row?.querySelector('.sh-qty'),sell=row?.querySelector('button.sell');
    const qty=qty224(a,k,s);
    if(!input||!sell||+input.max!==bag[k]||qty<=0)return end166('出售数量无法核对');
    input.value=String(qty);input.dispatchEvent(new Event('input',{bubbles:true}));
    if(+input.value!==qty||+input.max!==bag[k]||!input.isConnected||!sell.isConnected||sell.disabled||!manualSafe166()||manual166!==a||s!==saveSnapshot||qty224(a,k,s)!==qty)return end166('库存或状态变化');
    a.at=now;a.sale={k,qty,before:bag[k],cash:s.money};sell.click();wake218(a,60);
  }
  function batches222(coins){
    let n=Math.floor(coins/5),count=0;
    for(const q of [100,50,10,5,1]){count+=Math.floor(n/q);n%=q}
    return count;
  }
  function slotState484(s){
    const c=s.casino;
    return [!!s.lockOnly,!!c,c?.free,c?.bonus,c?.slotN];
  }
  // 0.6.32, 1,000 synthetic spins per lane at 60 Hz including the 3 s save delay.
  // Only the manual path stops reels early. Actual receipts supersede these estimates.
  const manualMs484={1:3902,5:3410,10:3400,50:3400,100:3400,250:3400};
  const pilotMs484={1:5650,5:4039,10:3604,50:3504,100:3501,250:3500};
  function spinTime484(picks,pilot=false){
    const table=pilot?pilotMs484:manualMs484;
    let ms=0;
    for(const x of picks)ms+=x.steps*table[x.mult];
    return ms;
  }
  function pending224(a){
    if(!a?.gains)return 0;
    if(a.estimate!=null)return a.estimate;
    let sum=0;
    for(const [k,n] of Object.entries(a.gains)){
      if(!sellable224(k,saveSnapshot))continue;
      sum+=n*PCP.farmSale160(k);
    }
    return a.estimate=sum;
  }
  // Preview only. Advance a private copy of the slot counters, never the save.
  const preview229=new Map();
  function forecast229(s,p,budget,quick,balls,loop,rate,speed,mode=mode217(s)){
    const ledger=s.casino?.ledger;
    rate=rate??rate217(s);
    if(!Number.isFinite(rate)||rate<0)rate=250;
    const observed=ledger?.balls>=200&&!ledger.mixed&&Number.isSafeInteger(ledger.rare)&&ledger.rare>=0&&ledger.rare<=ledger.balls;
    const key=JSON.stringify([mode,hourly217(s),s.seed,s.linkSide,s.casino?.sq,s.casino?.coins,budget,quick,balls,loop,rate,speed,p.policy,p.picks,ledger?.balls,ledger?.rare,ledger?.mixed,...slotState484(s)]);
    if(preview229.has(key))return preview229.get(key);
    const sq={...s.casino?.sq};
    let coins=s.casino?.coins||0,cash=budget,tokens=0,spins=0,spinTime=0,batches=0,count=0,overhead=0,rounds=0;
    const threshold=speed??p.out/(spinTime484(p.picks)+9600*batches222(p.out));
    while(p&&rounds<12){
      rounds++;
      for(const x of p.picks){
        const k=x.mult+'x3';
        sq[k]=(sq[k]||0)+x.steps;
        spins+=x.steps;spinTime+=x.steps*manualMs484[x.mult];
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
      const ms=spinTime484(next.picks)+9600*batches222(coins+next.out);
      if(quick&&next.out/ms<Math.max(threshold*.5,hourly217(s)/3600000*2.310625/2500))break;
      p=next;
    }
    const value={cash,tokens,spins,spinTime,batches,count,overhead,rounds,observed,
      // Smooth small sessions with the historical 200-ball equivalent.
      frequency:observed?(ledger.rare+200*906.27/59715.14)/(ledger.balls+200):906.27/59715.14};
    if(preview229.size>=12)preview229.delete(preview229.keys().next().value);preview229.set(key,value);
    return value;
  }
  function duration229(ms){
    const sec=Math.max(0,Math.ceil(ms/1000));
    return (sec>=60?Math.floor(sec/60)+'分':'')+sec%60+'秒';
  }
  function time222(a,choice,snap,badge){
    if(badge)badge.textContent='';
    if(!a&&!choice?.turns)return '';
    const balls=a?a.autoBalls:enabled222(),loop=a?a.loop:balls&&loop224();
    const f=a?a.forecast229:forecast229(snap,choice,preview105||Math.floor(snap.money*budgetPct/100),quick225(),balls,loop);
    if(!f)return '正在估算';
    const spins=Math.max(0,f.spins-(a?.turns||0)),batches=Math.max(0,f.batches-(a?.batches229||0));
    const spin=a?.spinMs||f.spinTime/Math.max(1,f.spins),ball=a?.ballMs||9600;
    let ms=(a?.spinMs?spins*spin:f.spinTime)+batches*ball+f.overhead;
    if(a){
      if(a.pachi)ms-=1600;
      if(a.phase==='shop')ms-=Math.max(0,Date.now()-a.shop229);
      else if(a.wait||a.ballWait)ms-=Math.min(Date.now()-a.at,a.ballWait?ball:spin);
    }
    const n=Math.max(0,f.count-(a?a.played-a.lastBalls:0));
    const mean=n*f.frequency;
    const spread=1.282*Math.sqrt(mean+(.30*mean)**2);
    const lo=Math.max(0,Math.round(mean-spread)),hi=Math.min(n,Math.max(Math.ceil(mean),Math.round(mean+spread)));
    if(badge){
      badge.textContent=balls?'🍬 '+(a?'已得 '+a.sugar+' 颗 · 预计再得 ':'预计升级糖 ')+lo+'～'+hi+' 颗':'';
      return (a?'预计剩余 ':'预计用时 ')+duration229(Math.max(1000,ms))+(loop?(f.rounds>=12?' · 前 12 轮':' · 含复投'):'');
    }
    const candy=balls?' · '+(a?'预计再得升级糖 ':'预计升级糖 ')+lo+'～'+hi+' 颗（约 '+Math.round(mean)+' 颗 · '+(f.observed?'本次记录校准':'历史样本粗估')+'）'+(a?.sugar?' · 已得 '+a.sugar+' 颗':''):'';
    const detail=loop?'含弹珠、出售及复投 · '+(f.rounds>=12?'仅估前 12 轮':(a?'含当前轮约 ':'预计 ')+f.rounds+' 轮'):balls?'含弹珠':'';
    return (a?'预计剩余 ':'预计用时 ')+duration229(Math.max(1000,ms))+candy+(detail?' · '+detail:'');
  }
  function feed218(a,coin){
    if(!saveObject?.flying166)return true;
    const n=saveObject.airborne218;
    if(!n||!a.ballWait||coin<5||coin!==a.balance-5*a.ballWait)return false;
    // Leave room under the native active-ball caps (110, 48, 16).
    // Never queue a third lot behind a waiting batch or overlap the final receipt.
    return n<=(coin>=500?109:coin>=250?47:15);
  }
  function balls222(a,screen,coin,now){
    const root=screen.querySelector('.cs-pachi'),qty=root?.querySelector('.cs-pqty'),btn=root?.querySelector('.cs-launch');
    // Check the remaining queue before forcing layout during native animation.
    if(!saveObject||root?.querySelector('.cs-ballsv')?.textContent.trim()!=='0')return;
    if(!qty||!btn||!root.querySelector('.cs-auto')||!btn.getClientRects().length)return;
    const s=saveSnapshot;
    if(coin!==s.casino?.coins||coin!==(saveObject.bag166?.coin??0))return end166('代币余额未同步');
    if(a.ballWait){
      const receipt=PCP.pachiReceipt486(s,a.buy486);
      if(receipt==='pending')return;
      if(receipt!=='ok'||a.buy486.qty!==a.ballWait||a.buy486.coins!==a.balance)return end166('弹珠扣币或购球记录不符');
    }
    // Keep the receipt pending through the last landing, including bonus balls.
    if(!feed218(a,coin)||saveObject.flying166&&(btn.disabled||qty.disabled))return;
    if(a.ballWait){
      if(now-a.at<400)return;
      const key='rare-candy',delta=Math.min((saveObject.prizes224?.[key]??0)-(a.log[key]??0),(saveObject.bag166?.[key]??0)-(a.bag[key]??0));
      if(Number.isSafeInteger(delta)&&delta>0)a.sugar+=delta;
      if(a.loop)credit224(a);
      a.batches229++;a.ballMs=now-a.at;a.balance=coin;a.played+=a.ballWait;a.ballWait=0;a.buy486=null;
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
    const debit=PCP.pachiDebit486(s,q);
    if(!debit||s!==saveSnapshot||a.owner!==debit.owner||qty.disabled||document.hidden||!document.hasFocus()||
       screen!==document.querySelector('#screen-casino.active')||screen.dataset.tab!=='pachi'||
       screen.querySelector('.cs-auto.on,.cs-auto[aria-pressed="true"]'))return end166('购球计数或页面变化');
    a.at=now;a.ballWait=q;a.buy486=debit;btn.click();
    // Only one extra wake at the earliest possible drain for large batches.
    // Native launch intervals: 20 ms at ×100, 55 ms at ×50, 150 ms at ×10.
    if(q>=10&&coin-5*q>=5){
      const delay=(q-1)*(q===100?20:q===50?55:150)+40;
      setTimeout(()=>{if(manual166===a&&a.ballWait&&a.at===now&&
        root.querySelector('.cs-ballsv')?.textContent.trim()==='0')run166()},delay);
    }
    // Recheck once at the native minimum interval for early receipts.
    setTimeout(()=>{if(manual166===a&&a.ballWait&&a.at===now&&
      feed218(a,saveSnapshot?.casino?.coins||0))run166()},405);
  }
  function spin166(){
    const a=manual166;if(!a)return;
    const screen=document.querySelector('#screen-casino.active'),s=saveSnapshot,now=Date.now();
    if(!a.phase&&(!screen||screen.dataset.tab!==(a.pachi?'pachi':'slots')))return end166('已离开机台');
    if(!s?.seed||s.lockOnly||PCP.ugOwner(s)!==a.owner||s.linkSide==='to')return end166('请核对训练家');
    if(dead()||paused||pureAFK||panelActive||document.hidden||!document.hasFocus()||navigator.onLine===false)return end166('页面暂停、离线或已失焦');
    if(!tabOwner.tick())return end166('本页未取得操作权');
    if(conflict103())return end166('请先处理存档冲突');
    if(window.__pcpFlow108?.blocked()||candyOwns166()||AUTO.who&&AUTO.until>now)return end166('其他任务正在操作');
    const blocked=casinoBattle461(s.rst);if(blocked)return end166(blocked);
    if(document.querySelector('#modal-root.open,#evt-pick.open'))return end166('弹窗打开，已暂停');
    if(screen?.querySelector('.cs-auto.on,.cs-auto[aria-pressed="true"]'))return end166('游戏自动模式已开启');
    if(a.wait||a.ballWait){
      const tick=Math.floor((now-a.at)/1000);
      if(tick!==a.tick){
        a.tick=tick;
        const time=screen.querySelector('[data-time222]');
        if(time)time.textContent=time222(a,null,null,screen.querySelector('[data-sugar225]'));
      }
    }
    if(now-a.at>60000)return end166('等待超时，未重复下注');
    const reason=reason169();
    if(reason){
      if(reason!=='同步中')return end166(reason);
      if(a.wait&&a.lock216)a.lock216.sync218=true;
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
        if(a.tabSent){if(now-a.at>3500)end166('老虎机未开放');return}
        if(!tab||tab.disabled)return end166('老虎机未开放');
        a.tabSent=true;tab.click();wake218(a,65);return;
      }
      a.tabSent=false;a.phase=null;draw166(screen);
    }
    if(a.pachi)return balls222(a,screen,coin,now);
    const mult=screen.querySelector('.cs-slots .cs-mult'),bet=screen.querySelector('.cs-slots .cs-start');
    if(!mult||!bet||!bet.getClientRects().length)return end166('按钮不可用');
    if(a.wait){
      // During a native spin only, the same start button stops a reel.
      // reason169() just checked the same receipt and lock. No click or
      // await intervenes, so don't reread the full save for a reel stop.
      // Never use a delayed click after the multiplier unlocks.
      if(mult.disabled){
        const lock=a.lock216;
        if(lock&&lock.mult===mult&&lock.bet===bet&&now-a.at<6500&&
          !bet.disabled&&bet.isConnected&&manual166===a&&mult.disabled&&
          lock.reel<3&&now>=lock.ready&&lock.stopped!==lock.reel){
          lock.stopped=lock.reel;
          bet.click();
        }
        return;
      }
      a.lock216?.reels?.disconnect();
      a.lock216?.watch?.disconnect();
      a.lock216=null;
      const cost484=a.wait.cost,receipt=PCP.slotReceipt212(s,a,a);
      if(receipt==='pending')return;
      if(receipt!=='ok')return end166('到账或进度异常');
      a.balance=coin;a.spinMs=a.spinMs?0.7*a.spinMs+0.3*(now-a.at):now-a.at;
      a.spent484=(a.spent484||0)+cost484;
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
        draw166(screen);
        setTimeout(()=>{if(manual166===a&&a.pachi&&!a.ballWait&&!a.phase)run166()},20);
        return;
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
    if(manual166!==a||s!==saveSnapshot||document.hidden||!document.hasFocus()||mult.disabled||
       screen!==document.querySelector('#screen-casino.active')||screen.dataset.tab!=='slots'||
       screen.querySelector('.cs-auto.on,.cs-auto[aria-pressed="true"]'))return end166('操作状态变化');
    a.at=now;a.wait={owner:a.owner,key,at:a.sq[key],coins:coin,m,cost};
    bet.click();
    if(manual166===a&&mult.disabled){
      const speed=({1:1,5:1.5,10:2,50:3,100:4,250:5})[m]||1;
      // One stop for each reel. A missing hint just lets the native timer
      // finish that spin. It must never trigger a speculative extra bet.
      const lock=a.lock216={mult,bet,reel:0,stopped:-1,ready:Date.now()+Math.ceil(140/speed)+10};
      // Unlock is a wake-up only. The receipt still decides whether to advance.
      lock.watch=new NativeObserver(()=>{
        if(mult.disabled)return;
        lock.watch.disconnect();
        if(manual166===a&&a.lock216===lock)run166();
      });
      lock.watch.observe(mult,{attributes:true,attributeFilter:['disabled']});
      // Native reels snap to a 120 px cell boundary when their stop promise
      // resolves. Watch one strip at a time, without measuring layout. A snap
      // is only a hint to wake the locked spin, never a settlement receipt.
      const strips=screen.querySelectorAll('.cs-slots .cs-reels .cs-strip');
      if(strips.length===3){
        let pos=0,moving=false;
        lock.reels=new NativeObserver(()=>{
          if(manual166!==a||a.lock216!==lock||!mult.disabled){
            lock.reels.disconnect();return;
          }
          const y=strips[pos].style.transform;
          if(!y.startsWith('translateY('))return;
          const v=parseFloat(y.slice(11));
          if(!Number.isFinite(v))return;
          if(v%120!==0){moving=true;return}
          if(!moving)return;
          lock.reel=pos+1;
          lock.reels.disconnect();
          if(++pos<3){
            moving=!!(parseFloat(strips[pos].style.transform.slice(11))%120);
            lock.reels.observe(strips[pos],{attributes:true,attributeFilter:['style']});
          }
          if(lock.reel<3)setTimeout(()=>{
            if(manual166===a&&a.lock216===lock&&mult.disabled)run166();
          },0);
        });
        lock.reels.observe(strips[0],{attributes:true,attributeFilter:['style']});
        moving=!!(parseFloat(strips[0].style.transform.slice(11))%120);
      }
      setTimeout(()=>{
        if(manual166===a&&a.lock216===lock&&mult.disabled)run166();
      },Math.max(1,lock.ready-Date.now()));

    }
  }
  onWin('pcp-save-ready',()=>{
    const a=manual166;
    if(!a)return;
    if(a.phase){
      if(a.sale||a.phase==='casino')wake218(a);
      return;
    }
    if(a.wait&&(a.lock216?.sync218||!a.lock216?.mult.disabled)){
      if(a.lock216)a.lock216.sync218=false;
      wake218(a,5);return;
    }
    if(a.ballWait&&Date.now()-a.at>=400&&feed218(a,saveSnapshot?.casino?.coins||0))wake218(a,10);
  });
  function run166(){try{spin166()}catch(_){end166('操作中断')}}
  function shown217(s){
    const amount=preview105||Math.floor(s.money*budgetPct/100);
    const p=select217(preview105?{...s,money:amount}:s,amount,mode217(s),enabled222(),enabled222()&&loop224());
    if(!p)return null;
    const turns=p.picks.reduce((n,x)=>n+x.steps,0);
    const balls=Math.floor(((s.casino?.coins||0)%5+p.out)/5);
    return {...p,turns,balls,remaining:amount-p.cost,net:null};
  }
  function slotDetails424(target,snap,shown){
    const actual105=Math.max(0,Math.floor(Number(snap.money)||0));
    const amount=preview105||Math.floor(actual105*budgetPct/100);
    const policy=PCP.slotPolicy213(snap);
    const original=snap.casino?.ledger;
    const scoped=original?{...snap,casino:{...snap.casino,ledger:{...original,sales:eligibleSales486(snap,original)}}}:snap;
    const res=PCP.casinoAnalyze(preview105?{...scoped,money:preview105}:scoped,{
      tab:'slots',policy,compact:false,reserve:preview105?0:actual105-amount,lookahead:policy==='optimal'?depth217(amount):200});
    if(!res?.slots?.portfolio){target.replaceChildren();return}
    const {net,ledger}=res.slots.portfolio;
    const plan=(label,r)=>`<div style="margin:5px 0;padding:7px;background:#ffffff0c;border-radius:8px"><b style="color:#9effc8">${label} · ${r.turns?r.picks.map(x=>'×'+x.mult+' 打 '+x.steps+' 把').join(' → '):'停手'}</b><br>支出 ${fmtN(r.cost)} ₽ · 预计新增 ${fmtN(r.out)} 枚 · ${preview105?'模拟结余':'现金余'} ${fmtN(res.money-r.cost)} ₽${r.net==null?'':`<br>新增 ${fmtN(r.balls)} 球 · 预计现金 ${fmtN(r.cash)} ₽ ＋ 卖道具 ${fmtN(r.sales)} ₽<br>预计净额 <b>${fmtN(r.net)} ₽</b> · 各类糖合计约 ${r.candy.toFixed(1)} 颗`}</div>`;
    const chip105=(label,attr,on)=>`<button type="button" ${attr} aria-pressed="${on}" style="flex:1;min-width:0;min-height:35px;padding:4px 1px;border-radius:8px;border:1px solid ${on?'#f9d581':'#ffffff24'};background:${on?'#604e2b':'#293757'};color:${on?'#ffedb1':'#d6e6ff'};font:650 12px/1.3 system-ui;cursor:pointer;touch-action:manipulation">${label}</button>`;
    const hero=`<div style="margin-top:7px">实际余额 <b>${fmtN(actual105)} ₽</b> · 已有 ${fmtN(res.coins)} 枚</div>
      <div style="display:flex;gap:4px;margin:6px 0" role="group" aria-label="模拟本金">
        ${[0,...budgets105].map(v=>chip105(v?v/10000+'万':'现有','data-preview105="'+v+'"',preview105===v)).join('')}
      </div>
      ${preview105?`<div style="color:#ffdb8b">模拟 ${fmtMoney(preview105)}${actual105<preview105?' · 差 '+fmtMoney(preview105-actual105):''}</div>`:''}
      ${shown?plan('本轮',shown):'<p>当前预算没有可赢的组合</p>'}
      ${net?plan('按弹珠回款估算',net):''}
      <details><summary style="padding:7px 0">弹珠回款按什么算</summary>
      <div>本次已买 ${ledger.balls} 颗付费球，回款 ${fmtN(ledger.cash)} ₽，可售道具估值 ${fmtN(ledger.sales)} ₽，留糖 ${ledger.candy} 颗，未定价 ${ledger.unpriced} 件。${ledger.mixed?'含免费球或来源未分，未用于估算付费单球收益。':'按新增可投球数估算。'}</div>
      <div>每 2,500 ₽ 平均约 2.31 枚。单把约 64.86% 空手，倍率不改变概率。</div></details>`;
    const rows=res.slots.streams.map(s=>{
      const isBest=shown?.picks?.[0]?.mult===s.mult;
      const b=s.best;
      const s7=b?fmtN(b.coinsOut):'—';
      const sb=b?fmtN(b.cost):'—';
      const bestTxt=b?`${b.steps}把 · ${Math.round(b.costPerCoin)}₽/枚`:'-';
      return `<tr style="${isBest?'background:#ffd97d22;font-weight:700':''}"><td style="padding:4px 2px">×${s.mult}</td><td style="padding:4px 2px;opacity:.8">#${s.start}</td><td style="padding:4px 2px;color:#ffd97d">${s7}</td><td style="padding:4px 2px;color:#9ed4ff">${sb}</td><td style="padding:4px 2px;text-align:right">${bestTxt}</td></tr>`;
    }).join('');
    target.innerHTML=`${hero}<table style="width:100%;border-collapse:collapse;margin-top:6px;table-layout:fixed;overflow-wrap:anywhere;font-size:12px;font-variant-numeric:tabular-nums"><thead><tr style="opacity:.75;border-bottom:1px solid #ffffff1c"><th style="text-align:left;padding:2px">倍率</th><th style="text-align:left;padding:2px">序</th><th style="text-align:left;padding:2px">预计币</th><th style="text-align:left;padding:2px">支出</th><th style="text-align:right;padding:2px">预算内</th></tr></thead><tbody>${rows}</tbody></table><div style="margin-top:5px;font-size:11px;opacity:.8">按 5 条线、按公开转轮平均收益估算，高亮为首档。弹珠落点有随机性。</div>`;
  }
  function draw166(screen,choice,snap){
    const host=screen.querySelector('.cs-tabs')||screen.querySelector('#cs-root');
    if(!host)return;
    let strip=screen.querySelector('[data-strip166]');
    if(strip&&!strip.querySelector('[data-fast166]')){strip.remove();strip=null}
    if(!strip){
      strip=document.createElement('section');strip.dataset.strip166='1';
      strip.style.cssText='display:grid;grid-template-columns:minmax(0,1fr) auto;gap:5px 8px;margin:0 0 10px;min-width:0;color:var(--text,inherit);font:600 13px/1.45 system-ui;font-variant-numeric:tabular-nums';
      strip.innerHTML=`
        <button type="button" data-fast166 class="btn gold" style="min-width:0;min-height:44px;padding:6px;font-size:14px;display:flex;justify-content:center;align-items:center;gap:6px" disabled>一键摇老虎机</button>
        <button type="button" class="btn ghost" data-pct166 style="min-height:44px;padding:5px 10px;font-size:13px" aria-label="切换游戏币预算" disabled>预算 ${budgetPct}%</button>
        <div style="grid-column:1/-1;min-width:0;display:flex;align-items:center;flex-wrap:wrap;justify-content:space-between;column-gap:8px">
          <span data-result166 role="status" style="font-weight:700;overflow-wrap:anywhere"></span><span data-time222></span>
        </div>
        <div style="grid-column:1/-1;display:flex;flex-wrap:wrap;gap:2px 8px;justify-content:space-between;color:var(--muted,inherit);font-size:12px">
          <div data-odds213></div><span data-sugar225></span>
        </div>
        <div data-coin440 style="grid-column:1/-1;display:grid;grid-template-columns:minmax(0,1fr) auto;gap:8px">
          <button type="button" class="btn" style="color:#fff!important;min-height:42px;font:700 14px system-ui;padding:4px" data-lobby440="auto" disabled>一键自动推币</button>
          <button type="button" class="btn ghost" style="min-height:42px;font:600 13px system-ui" data-lobby440="strategy">策略</button>
        </div>
        <div style="grid-column:1/-1;display:flex;flex-wrap:wrap;gap:0 8px;align-items:center;font-size:12px">
          <label style="display:flex;align-items:center;min-height:34px;white-space:nowrap"><input type="checkbox" data-auto222>自动投弹珠</label>
          <label style="display:flex;align-items:center;min-height:34px;white-space:nowrap"><input type="checkbox" data-loop224>卖新增道具复投</label>
        </div>
        <details data-settings303 style="grid-column:1/-1;min-width:0;border-top:1px solid #869bb433">
          <summary style="cursor:pointer;padding:8px 0">倍率、收益和模拟本金</summary>
          <div style="display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:6px;margin-bottom:6px">
            <select data-policy213 aria-label="倍率策略" style="max-width:100%;font-size:13px"><option value="optimal">按收益选倍率</option><option value="split">分散 · 最高×100</option><option value="10">最高 ×10</option><option value="50">最高 ×50</option><option value="100">最高 ×100</option><option value="fast">少摇 · 最高×250</option></select><select data-mode225 aria-label="收尾方式"><option value="quick">效率优先</option><option value="value">收益最大</option><option value="full">用足预算</option></select>
          </div>
          <div data-summary217 style="white-space:pre-line;line-height:1.6"></div>
          <details data-compare217><summary style="padding:7px 0">三种模式对比</summary><div style="white-space:pre-line;line-height:1.7"></div></details>
          <small data-rule424>每 5 枚代币投一球。复投只卖符合条件的新增树果和进化道具。保留所有糖果、闪光果、凰梨果、孵蛋果和当前能用的进化道具。</small>
          <div data-plan424></div>
        </details>`;
      for(const select of strip.querySelectorAll('select'))select.style.cssText='width:100%;min-width:0;font-size:13px;min-height:36px';
      if(host.classList.contains('cs-tabs'))host.after(strip);else host.prepend(strip);
    }
    // Both entry points share the single native push controller.
    const row440=strip.querySelector('[data-coin440]');
    if(row440){
      const tab=screen.querySelector('[data-cs-tab=push]'),auto=row440.querySelector('[data-lobby440=auto]');
      const show=!!tab&&!manual166&&!pending169;
      row440.style.display=show?'grid':'none';
      row440.onclick=null;
      if(show&&auto){
        try{
          const owner=PCP.ugOwner(snap),coins=snap?.casino?.coins;
          const {pct,count:cap}=PCP.pushBudget502(owner,coins);
          if(!owner||typeof PCP.push425!=='function'||![10,25,50,100].includes(pct)||
             !Number.isSafeInteger(coins)||coins<0||cap!==Math.floor(coins*pct/1000))throw Error('quota');
          if(strip.dataset.pushRetry512){
            delete strip.dataset.pushRetry512;
            row440.querySelector('[data-lobby440=strategy]')?.removeAttribute('disabled');
          }
          auto.disabled=!cap;
          auto.textContent='一键自动推币 · 库存 '+pct+'% · '+cap+' 枚';
          row440.onclick=e=>{
            const mode=e.target.closest('[data-lobby440]')?.dataset.lobby440;
            if(!mode||!e.isTrusted||owner!==PCP.ugOwner(saveSnapshot)||!tab.isConnected||
               manual166||pending169||dead()||paused||pureAFK||document.hidden||screen.dataset.tab!=='slots')return;
            if(mode==='auto'&&(!cap||coins!==saveSnapshot?.casino?.coins))return;
            e.stopPropagation();
            tab.click();
            render();
            if(push425?.owner===owner)push425.enter440(mode,cap);
          };
        }catch{
          // One optional module must never prevent the slot controls from binding.
          strip.dataset.pushRetry512='1';
          auto.disabled=true;
          if(auto.textContent!=='推币暂不可用')auto.textContent='推币暂不可用';
          row440.querySelector('[data-lobby440=strategy]')?.setAttribute('disabled','');
        }
      }
    }
    if(manual166?.refresh218?.(strip))return;
    strip.onclick=e=>{
      const opt=e.target.closest?.('[data-preview105]');
      if(!opt||pending169||manual166)return;
      e.stopPropagation();
      const amount=Number(opt.dataset.preview105);
      if(amount===0||budgets105.includes(amount)){preview105=amount;notice166='';render()}
    };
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
    time.style.cssText='font-size:12px;color:var(--muted,inherit)';
    let detail=strip.querySelector('[data-detail229]');
    if(!detail){
      detail=document.createElement('details');detail.dataset.detail229='1';
      detail.innerHTML='<summary style="padding:7px 0">弹珠记录</summary><span></span>';strip.querySelector('[data-summary217]').after(detail);
    }
    detail.hidden=!!a||!check.checked||!choice?.out;
    detail.ontoggle=()=>{if(detail.open&&!detail.hidden)detail.querySelector('span').textContent=sugar225(snap)};
    if(detail.open)detail.ontoggle();
    loop.onchange=()=>{
      try{localStorage.setItem(budgetKey100+'-loop',loop.checked?'1':'0')}catch(_){loop.checked=loop224()}
      lastSig='';notice166='';render();
    };
    check.onchange=()=>{
      loop.disabled=!check.checked;loop.checked=check.checked&&loop224();
      try{localStorage.setItem(budgetKey100+'-balls',check.checked?'1':'0')}catch(_){check.checked=enabled222()}
      lastSig='';notice166='';render();
    };
    // Keep handlers and disabled controls stable during the same manual run.
    // A new strip (native remount) always gets a fresh binding.
    const refresh218=live=>{
      if(live!==strip||!b.isConnected||!time.isConnected)return false;
      const settings=strip.querySelector('[data-settings303]');
      const target=strip.querySelector('[data-plan424]');
      strip.querySelector('[data-rule424]').hidden=!check.checked;
      settings.ontoggle=()=>{
        if(!settings.open){
          target.replaceChildren();
          if(preview105&&!a){preview105=0;notice166='';render()}
          return;
        }
        summary217(strip,snap,a,check.checked,loop.checked,mode.value);
        if(!a&&!pending169&&snap)slotDetails424(target,snap,choice);
        else target.replaceChildren();
      };
      if(settings.open)settings.ontoggle();
      time.textContent=time222(a,choice,snap,sugar);
      const mult=screen.querySelector('.cs-slots .cs-mult');
      const first=(a?.picks||choice?.picks)?.[0];
      const tiny=policy.value==='split'&&(a?.cost||choice?.cost||0)<25000;
      const mixed=(a?.picks||choice?.picks)?.length>1;
      odds.textContent=first?((mixed?(a?'当前 ×':'先 ×'):'×')+first.mult+' · 单把 '+fmtN(first.mult*2500)+' ₽ · '+(a?'余':'本轮共 ')+(a?a.picks.reduce((n,x)=>n+x.steps,0):choice.turns)+' 把'+
        (tiny&&!a?' · 最低档':'')):'';

      if(mult){
        if(first&&!preview105&&!pending169){
          const label='本轮 ×'+first.mult+' · '+first.steps+'把';
          if(mult.dataset.pcpNativeTip!==label)mult.dataset.pcpNativeTip=label;
        }else mult.removeAttribute('data-pcp-native-tip');
      }
      b.disabled=!pending169&&!a&&!!(preview105||!choice?.turns||!choice.out);
      b.className=a?'btn red':'btn gold';
      b.textContent=pending169?'取消':a?.pachi?'停止 · 已投 '+a.played+' 颗':a?'停止 · 已摇 '+a.turns+' 把':preview105?'模拟本金 · 仅预览':'一键摇老虎机';
      msg.textContent=a?.loop?'第 '+a.round+' 轮 · 已投 '+a.played+' 颗 · 已卖 '+a.sold+' 件 · 回款 '+a.proceeds+' ₽':a?.pachi?'剩余 '+a.balance+' 枚游戏币 · 等待弹珠结算':a?'已收 '+fmtN(a.won)+' / '+fmtN(a.out)+' 枚':notice166||(preview105?'模拟 '+fmtMoney(preview105)+' · 预计 '+fmtN(choice?.out||0)+' 枚':choice?.out?'花费 '+fmtN(choice.cost)+' ₽ → '+fmtN(choice.out)+' 枚':'当前预算内暂无可执行组合');
      return true;
    };
    refresh218(strip);
    if(a)a.refresh218=refresh218;
    const icon=screen.querySelector('.cs-slots img.cs-koban,.cs-pcost img.cs-koban');
    if(icon&&!a){const coin=icon.cloneNode(false);coin.alt='';coin.style.cssText='width:18px;height:18px;image-rendering:pixelated';b.prepend(coin)}
    pct.disabled=!!a||!!pending169;
    pct.textContent=preview105?'现有余额':'预算 '+budgetPct+'%';
    pct.onclick=e=>{
      e.stopPropagation();if(manual166)return;
      if(preview105)preview105=0;
      else{budgetPct=({10:25,25:50,50:100,100:10})[budgetPct]||100;try{localStorage.setItem(budgetKey100,String(budgetPct))}catch(_){}}
      notice166='';lastSig='';render();
    };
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
  let view486=null;
  function pachiView486(host,snapshot){
    const owner=PCP.ugOwner(snapshot);
    const label=document.createElement('div'),toggle=document.createElement('button'),head=document.createElement('div');
    head.style.cssText='display:flex;align-items:center;justify-content:space-between;gap:8px';
    label.style.cssText='min-width:0;flex:1';toggle.type='button';toggle.dataset.pcpCsToggle='1';
    toggle.setAttribute('aria-expanded',String(expanded));toggle.textContent=expanded?'收起':'详情';
    toggle.style.cssText='flex:none;border:1px solid #ffd97d66;background:#332b4f;color:#ffeab0;border-radius:8px;padding:5px 8px;min-height:36px;font:inherit;cursor:pointer';
    head.append(label,toggle);host.replaceChildren(head);
    const overview=document.createElement('div'),receipt=document.createElement('div'),button=document.createElement('button');
    const prizes=document.createElement('div'),recovery=document.createElement('div');
    const tally=document.createElement('div'),bar=document.createElement('div'),fill=document.createElement('div');
    let open=false,lastReceipt='',lastMys='',lastShot='',rows=[],complete=false;
    if(expanded){
      bar.style.cssText='height:6px;border-radius:99px;background:#ffffff1c;overflow:hidden;margin:4px 0';
      fill.style.cssText='height:100%;background:linear-gradient(90deg,#52c4ff,#ffd97d)';
      bar.append(fill);overview.append(tally,bar,'买球每颗计 5 代币，免费球不计保底。');
      overview.style.marginTop=receipt.style.marginTop='6px';
      button.type='button';button.style.cssText='font:inherit;color:#a9dbff;background:transparent;border:1px solid #829bb477;border-radius:7px;padding:6px 10px;margin-top:6px;min-height:36px';
      receipt.style.whiteSpace=prizes.style.whiteSpace=recovery.style.whiteSpace='pre-line';
      host.append(overview,receipt,button,prizes,recovery);
      button.addEventListener('click',e=>{
        e.stopPropagation();
        if(open){setOpen(false);return}
        if(!saveSnapshot||PCP.ugOwner(saveSnapshot)!==owner||host!==box?.lastElementChild||saveApplied!==saveSequence){
          prizes.textContent='存档变化，请稍后重试';return;
        }
        setOpen(true);update(saveSnapshot);
      });
      setOpen(false);
    }
    function setOpen(v){
      open=v;button.textContent=v?'收起预报':'查看 12 次预报';
      button.setAttribute('aria-expanded',String(v));
      if(!v){lastMys=lastShot='';prizes.textContent=recovery.textContent='';rows=[]}
    }
    function update(s,p){
      const c=s.casino||{},l=c.ledger;
      if(p){
        label.textContent=p.complete?(p.maxStages===5?'异色保底已全部领取':'当前地区异色保底已领完'):
          p.target.name+' 还差 '+fmtN(p.needCoins)+' 代币（'+fmtN(p.needBalls)+' 颗付费球）';
        if(!expanded)return;
        if(complete!==p.complete)setOpen(false);
        complete=p.complete;overview.hidden=complete;
        if(complete)tally.textContent='';
        if(!complete){
          const pct=Math.floor(p.gauge/p.target.at*1000)/10;
          tally.textContent='异色保底 · '+fmtN(p.gauge)+' / '+fmtN(p.target.at)+'（'+pct+'%）';
          fill.style.width=pct+'%';
        }
      }
      if(!expanded)return;
      const shot=s.casino?c.shotN:0,mys=s.casino?c.mys:0;
      const signature=[shot,mys,c.mid,l?.balls,l?.rare,l?.mixed,c.totalMid,c.totalRare,c.prizes,c.shiny,c.fly?.length,c.free].join('|');
      if(signature!==lastReceipt){
        const next=n=>Number.isSafeInteger(n)&&n<Number.MAX_SAFE_INTEGER?fmtN(n+1):'待核';
        const lines=['下次发射第 '+next(shot)+' 球（含免费球）'+(c.fly?.length?' · 在途 '+c.fly.length+' 颗':''),
          '下次神秘奖第 '+next(mys)+' 次，中奖才计数。',sugar225(s)+' · 中槽 '+fmtN(c.mid)+' 次'];
        if(c.totalMid||c.totalRare)lines.push('累计弹珠中槽 '+fmtN(c.totalMid)+' 次 · 游戏厅共得升级糖 '+fmtN(c.totalRare)+' 颗');
        if(c.prizes||c.shiny)lines.push('累计兑换花费 '+fmtN(c.prizes)+' 代币 · 保底异色 '+fmtN(c.shiny)+' 只');
        receipt.textContent=lines.join('\n');lastReceipt=signature;
      }
      if(!open)return;
      if(saveApplied!==saveSequence||s!==saveSnapshot||s.lockOnly||s.linkSide||PCP.ugOwner(s)!==owner){
        prizes.textContent='当前资料未同步或在联机中，暂停预报';recovery.textContent='';lastMys=lastShot='';return;
      }
      const key=[mys,s.story?.unlocked,s.travelTo?.join(',')].join('|');
      if(key!==lastMys){
        rows=PCP.prizePreview221(s,'pachi');
        prizes.textContent=rows.length?'神秘奖 · 按触发次数\n'+rows.map(v=>(v.seq+1)+'. '+v.name).join('　'):'缺少账号或计数，暂不能推算';
        lastMys=key;lastShot='';
      }
      const flight=c.fly?.map(f=>f.n+(f.free?'f':'p')).join(',')||'',id=[shot,c.invalidFly,flight].join('|');
      if(id===lastShot)return;
      const shots=PCP.pachiRecovery446(s);
      let i=0;
      recovery.textContent=shots.length?
        (flight?'在途补结算 · 按已发射球顺序':'假设接下来 12 颗都需补结算')+'，正常落点无法预报。请等球落完再切页。\n'+
        shots.map(v=>{
          const prize=v.name==='神秘奖'&&rows[i++];
          return v.n+'. '+(v.free?'免费 · ':'')+v.name+(prize?' #'+(prize.seq+1)+' '+prize.name:'');
        }).join('　'):'在途发射号待核，暂停补结算预报';
      lastShot=id;
    }
    return {host,owner,expanded,update};
  }
  let budgetKey100='',budgetPct=100,box=null,lastSig='',lastTab303=null,expanded=null,obs=null,obsHost=null;
  const escC=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const fmtMoney=v=>{
    const n=Math.round(+v||0);
    if(n>=1e8)return (n/1e8).toFixed(2).replace(/\.00$/,'')+'亿 ₽';
    if(n>=1e4)return (n/1e4).toFixed(1).replace(/\.0$/,'')+'万 ₽';
    return n.toLocaleString('zh-CN')+' ₽';
  };
  const fmtN=v=>Math.round(+v||0).toLocaleString('zh-CN');
  function render(){
    const screen=document.getElementById('screen-casino');
    const alive=!dead()&&!paused&&!pureAFK&&!document.hidden&&screen?.classList.contains('active');
    const snap=saveSnapshot||MEM.pcpSnap;
    if(shop438&&(!alive||screen.dataset.tab!=='shop'||!shop438.valid()||!snap?.seed||
        manual166||casinoBatch164(snap)?.owns||candyOwns166())){
      shop438.destroy();shop438=null;
    }
    if(push425){
      if(!alive||!push425.valid()||manual166||!snap?.seed||push425.owner!==PCP.ugOwner(snap)||casinoBatch164(snap)?.owns||candyOwns166()){
        push425.destroy();push425=null;forecast426=null;lastSig='';
        box?.remove();box=null;
      }else{forecast426.update(snap,saveObject?.push426);push425.update()}
    }
    if(!alive||screen.dataset.tab!=='pachi')screen?.querySelector('[data-report222]')?.remove();
    if(pending169&&(!alive||screen.dataset.tab!=='slots')){clear169();notice166='';lastSig=''}
    if(manual166){
      if(manual166.phase)return;
      if(!alive||screen.dataset.tab!==(manual166.pachi?'pachi':'slots'))return end166('已离开老虎机');
      if(!screen.querySelector('[data-strip166] [data-fast166]')?.onclick)draw166(screen);return;
    }
    if(screen?.querySelector('[data-fast166]')&&(!alive||screen.dataset.tab!=='slots'||!snap?.seed||casinoBatch164(snap)?.owns||candyOwns166())){
      screen.querySelector('[data-strip166]')?.remove();screen.querySelector('.cs-mult')?.removeAttribute('data-pcp-native-tip');lastSig='';
    }
    if(candyOwns166()){box?.remove();box=null;lastSig='';return}
    if(!alive||!snap?.seed||!PCP.casinoAnalyze){
      box?.remove();box=null;lastSig='';preview105=0;
      if(obs){obs.disconnect();obsHost=null}
      return;
    }
    if(screen!==obsHost){
      if(!obs)obs=new NativeObserver(()=>{if(obsHost?.classList.contains('active'))render()});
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
    const pushHost502=screen.dataset.tab==='push'&&!tabsBar?screen.querySelector('.cs-push'):null;
    const mountTarget=gains||tabsBar||pushHost502;
    if(!mountTarget){box?.remove();box=null;return}
    const tab=screen.dataset.tab||'slots';
    if(!['slots','push','pachi'].includes(tab)){
      box?.remove();box=null;lastSig='';preview105=0;
      if(tab==='shop'){
        shop438??=PCP.pushShop438(screen);
        const fresh=snap===saveSnapshot&&saveApplied===saveSequence&&!snap.linkSide&&!snap.lockOnly;
        shop438?.update(snap.casino?.coins,fresh?saveObject?.push426:null);
      }
      return;
    }
    if(lastTab303!==tab){expanded=false;lastTab303=tab;view486=null}
    const pref='pcp-casino-budget100-'+PCP.ugOwner(snap);
    if(pref!==budgetKey100){
      budgetKey100=pref;budgetPct=100;preview105=0;
      try{const v=Number(localStorage.getItem(pref));if([10,25,50,100].includes(v))budgetPct=v}catch(_){}
    }
    if(tab!=='slots')preview105=0;
    if(tab==='push'&&push425)return;
    const c=snap.casino||{},policy213=tab==='slots'?PCP.slotPolicy213(snap):'';
    // Only the opened panel consumes launch counters and session receipts.
    const sig=tab==='pachi'?[
      tab,expanded,snap.seed.since,snap.seed.id,snap.story?.unlocked,c.stage,c.gauge,
      c.kFrom??'-',c.mFrom??'-',c.zFrom??'-',c.got?.join(',')??'legacy'+c.paid,
      !!snap.linkSide,!!snap.lockOnly,snap.travelTo?.join(',')
    ].join('|'):[
      tab,expanded?1:0,snap.money||0,c.coins||0,c.mys||0,c.gauge||0,c.stage||0,
      budgetPct,preview105,policy213,JSON.stringify(c.ledger),JSON.stringify(c.sq||{}),snap.seed.since,snap.seed.id,
      tab==='slots'?JSON.stringify([snap.linkSide,...slotState484(snap)]):'',
      c.kFrom!=null,c.mFrom!=null,c.zFrom!=null,snap.story?.unlocked,snap.story?.badges?.length,snap.badges
    ].join('|');
    if(tab==='slots'){
      box?.remove();box=null;
      const old=screen.querySelector('[data-strip166]');
      if(lastSig===sig&&old&&!old.dataset.pushRetry512){
        const fast=old.querySelector('[data-fast166]'),pct=old.querySelector('[data-pct166]');
        if(fast?.onclick&&fast.textContent&&pct?.onclick&&pct.textContent)return;
      }
      // Only the native strip initiates a slot plan. Its details are lazy.
      draw166(screen,shown217(snap),snap);
      lastSig=sig;return;
    }
    if(box?.isConnected&&lastSig===sig&&(tab!=='push'||push425)){
      if(tab==='pachi'&&expanded)view486?.update(snap);
      return;
    }
    if(box&&box.dataset.game425!==tab){box.remove();box=null}
    const res=tab==='pachi'?PCP.casinoAnalyze(snap,{tab,compact:!expanded}):null;
    if(tab==='pachi'&&!res)return;
    if(!box?.isConnected){
      box=document.createElement('div');
      box.dataset.pcp='casino-helper';
      box.style.cssText='margin:6px 0;padding:9px 11px;border-radius:11px;background:linear-gradient(135deg,#1a1f3c,#23294e);border:1px solid #ffd97d55;color:#eef3ff;font:500 12px/1.5 -apple-system,"PingFang SC","Microsoft YaHei",system-ui,sans-serif;box-sizing:border-box;max-width:100%;overflow-wrap:anywhere';
      box.dataset.game425=tab;
      if(tab==='push'&&(tabsBar||pushHost502)){
        box.style.cssText+=';padding:5px 6px;margin:0 0 6px;flex:none;min-width:0';
        if(tabsBar)tabsBar.after(box);
        else pushHost502.before(box);
      }else (side||root).append(box);
      box.append(document.createElement('div'));
      box.addEventListener('click',e=>{
        const xbtn=e.target.closest?.('[data-pcp-cs-toggle]');
        if(xbtn){e.stopPropagation();expanded=!expanded;lastSig='';render()}
      });
    }
    if(tab==='push'){
      forecast426=PCP.pushForecast426(box.lastElementChild,pushMemory475);
      forecast426.update(snap,saveObject?.push426);
      push425=PCP.push425({screen,box,owner:PCP.ugOwner(snap),guard:pushGuard425,forecast:forecast426,
        snapshot:()=>saveSnapshot?.casino,refresh:()=>offerSave('核对推币',false)});
      lastSig=sig;return;
    }
    const host=box.lastElementChild;
    if(!view486||view486.host!==host||view486.owner!==PCP.ugOwner(snap)||view486.expanded!==expanded)view486=pachiView486(host,snap);
    view486.update(snap,res.pachi);
    lastSig=sig;
  }
  watchScreen('screen-casino',()=>{raidHud416?.();render()},'#cs-root,.cs-tabs,.cs-gains,.cs-push,#cs-sum,.cs-ca,#screen-casino[data-tab=shop] #cs-sum>span');
  onWin('pcp-save-ready',render);
})();

// The native tabs render synchronously. Never read a hidden list left over
// from another editor. Only the selected slot can validate a saved copy.
function friendTab472(pk,tab){
  const btn=pk.querySelector('#evt-seg:not([hidden]) [data-tab="'+tab+'"]');
  if(!btn||btn.disabled)return false;
  if(!btn.classList.contains('on'))btn.click();
  return !!pk.querySelector('#evt-seg:not([hidden]) [data-tab="'+tab+'"].on')&&
    !pk.querySelector(tab==='lend'?'#evt-lend':'#evt-pc')?.hidden;
}
function friendCard472(cell){
  if(!cell||cell.hidden||cell.classList.contains('evt-lock')||cell.querySelector('.evt-cd')||
     cell.getAttribute('aria-disabled')==='true'||cell.closest('[hidden],[inert]'))return null;
  const head=cell.closest('.evt-lend-grid')?.previousElementSibling;
  const tier=head?.matches('.evt-lend-lv')?head.querySelector('.fg-hb span')?.textContent.trim():'';
  const lv=cell.querySelector('.lvl'),img=cell.querySelector('.sprbox img[data-id]');
  if(!lv||!img||!(/^[0-4]$/.test(tier)))return null;
  return {uid:cell.dataset.uid,i:+img.dataset.id,l:Number(lv.textContent.match(/\d+/)?.[0]),
    r:['','I','II','III','IV','V'].indexOf(cell.querySelector('.rk-n')?.textContent.trim()||''),
    s:+!!lv.querySelector('.shiny-mk'),tier:+tier};
}
function friendSlots472(pk){
  return [...pk.querySelectorAll('#evt-team > .slot[data-uid]')].map(el=>el.dataset.uid).filter(Boolean);
}
function friendRows472(pk){
  const rows=[],tiers=new Map();
  const line=pk.querySelector('#evt-lendline:not([hidden])');
  const daily=/\/\s*4\b/.test(line?.querySelector('b')?.textContent||'');
  const lender=uid=>uid?.match(/^f:([^:\s]+):[^:\s]+$/)?.[1];
  // Native split raids omit selected cards. Even a locked sibling identifies
  // its lender's friendship level, but cannot itself become an offer.
  for(const cell of pk.querySelectorAll('#evt-lend:not([hidden]) .evt-lend-grid .pc-cell[data-uid]')){
    const row=friendCard472(cell);if(row)rows.push(row);
    if(!daily)continue;
    const from=lender(cell.dataset.uid),head=cell.closest('.evt-lend-grid')?.previousElementSibling;
    const value=head?.matches('.evt-lend-lv')?head.querySelector('.fg-hb span')?.textContent.trim():'';
    if(from&&/^[0-4]$/.test(value))tiers.set(from,tiers.has(from)&&tiers.get(from)!==+value?-1:+value);
  }
  let unknown=false;
  for(const el of pk.querySelectorAll('#evt-team > .slot.lent[data-uid^="f:"]')){
    const gain=line?.querySelector('.evt-lend-gain')?.textContent||'';
    const tier=daily?(tiers.get(lender(el.dataset.uid))??-1):
      [0,3,6,10,15].indexOf(Number(gain.match(/(3|6|10|15)\s*%/)?.[1]||0));
    if(tier<0)unknown=true;
    // lendOffers472 takes level, rank and shiny from the matching saved copy.
    rows.push({uid:el.dataset.uid,selected:true,i:+el.querySelector('.sprbox img[data-id]')?.dataset.id,tier});
  }
  const warning=line?.querySelector('[data-daily505]');
  if(daily&&unknown){
    if(!warning){
      const note=document.createElement('span');
      note.dataset.daily505='';note.setAttribute('role','status');
      note.textContent='已选好友倍率无法核实 · 保留原队';line.append(note);
    }
  }else warning?.remove();
  return rows;
}
function sameFriend472(a,b){
  return !!a&&!!b&&a.i===b.i&&a.l===b.l&&a.r===b.r&&+a.s===+b.s;
}
function canBorrow472(uid,fl,day){
  const from=uid.match(/^f:([^:\s]+):[^:\s]+$/)?.[1];
  return !!from&&(!fl||fl.day===day&&!fl.used?.[PCP.inputHash(uid)]&&!(fl.counts?.[PCP.inputHash(from)]>=3));
}
let fillOpenPicker=null;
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
  let EVTP=null,EVTD=null,verified403={},HUDMIN=false,hudExplicit414=false;
  const load=async()=>{
    const light=/^(candy|bloc)$/.test(opening?.target)&&!!snapshot20();
    const o=await stGet(['pcpRem','pcpHudMin','pcpEvtPlan','pcpEvtDay','pcpChecked403_candy','pcpChecked403_bloc',
      ...(light?[]:['pcpSnap','pcpCalcCache026'])]);
    verified403={candy:o.pcpChecked403_candy,bloc:o.pcpChecked403_bloc};
    if(!hudExplicit414&&typeof o.pcpHudMin==='boolean'){HUDMIN=o.pcpHudMin;hudExplicit414=true}
    const r=o.pcpRem||{};
    PREF={mark:r.mark!==false,bossTip:r.bossTip!==false};
    SNAP=snapshot20()||undergroundSnap106(o.pcpSnap);
    if(!light)CACHE=o.pcpCalcCache026||null;
    EVTP=o.pcpEvtPlan||null;EVTD=o.pcpEvtDay||null;
  };
  // 0.2.9.6：算好的缓存可能很大，只在选队框真的打开时才去取；平时有变化只记一笔「要重新取」
  let DIRTY=true,LOADING=null;const ensure=()=>{
    if(LOADING)return LOADING;
    if(!DIRTY)return Promise.resolve();
    DIRTY=false;
    return LOADING=load().then(()=>{sig='';LOADING=null;if(DIRTY&&lastOpen)return ensure()},()=>{LOADING=null;DIRTY=true})
  };
  try{window.__pcpOnCh((c,a)=>{
    if(a!=='local'||!(c.pcpRaidRelease106||c.pcpUgGoal||c.pcpRem||c.pcpSnap||c.pcpCalcCache026||c.pcpEvtPlan||c.pcpEvtDay||c.pcpChecked403_candy||c.pcpChecked403_bloc))return;
    DIRTY=true;
    if(c.pcpRem?.newValue?.mark===false)visit447=null;
    if(c.pcpRem&&opening){
      opening.painted20=false;
      if(c.pcpRem.newValue?.mark===false)opening.cancelled=true;
    }
    if(c.pcpRem&&PKEL?.classList.contains('open')){kick();return}
    // A settled picker in economy mode ignores ordinary save pulses. Leave
    // it dirty for the next explicit change instead of reading the entire
    // calculation cache for a redraw that kick() will immediately skip.
    if(lastOpen&&!(economy110&&opening?.painted20)&&!filling412(PKEL))ensure().then(kick);
  })}catch(e){}
  let worldStats=null,opening=null;
  // A trusted activity entry owns at most one native edit. Restores and
  // redraws never grant another visit. Manual edits use the same session.
  let visit447=null;
  function enter447(link){
    const screen=link.closest('#screen-raid.active,#screen-map.active');
    if(!screen||link.disabled||link.closest('[aria-disabled=true],[data-mr-hb-go],[data-zone]'))return;
    const mode=link.dataset.raidPage||link.dataset.raidDrawer||'zone';
    const zone=mode==='zone'?link.dataset.ch?.match(/^Z([1-9]\d*)$/)?.[1]:null;
    if(mode==='zone'&&!zone)return;
    const v=visit447={owner:PCP.ugOwner(saveSnapshot),day:PCP.ugDate(),until:Date.now()+6500};
    offerSave('pick',false);
    stGet(['pcpRem']).then(o=>{
      if(o.pcpRem?.mark===false)return;
      function probe(){
        if(v!==visit447||Date.now()>v.until||!screen.isConnected||!screen.classList.contains('active')||
           dead()||paused||pureAFK||document.hidden||conflict103()||document.querySelector('#evt-pick.open')||
           v.day!==PCP.ugDate()||v.owner&&v.owner!==PCP.ugOwner(saveSnapshot)||wildDomGuard207(saveSnapshot?.rst))return;
        const again=()=>setTimeout(probe,100);
        const pane=zone?screen.querySelector('#map-root'):screen.querySelector('#raid-root > .rh-pn[data-pn="'+mode+'"]');
        if(!pane||!snapshot20()||covered413()||AUTO.who&&AUTO.until>Date.now()||!tabOwner.tick())return again();
        if(!PCP.ugOwner(saveSnapshot)||PCP.wildShinyEnemy(parsedSave()?.adv))return;
        if(zone&&!pane.querySelector('.mp-row.sel[data-ch="Z'+zone+'"]'))return again();
        const daily=mode==='candy'||mode==='bloc';
        if(daily&&(!PCP.eventDaily(saveSnapshot,mode)?.left||mode==='candy'&&saveSnapshot.candy?.run))return;
        const selector=zone?'[data-lz-team="'+zone+'"]':mode==='mega'?'[data-mr-team]':
          mode==='bloc'?'#bloc-root [data-bb-team]':'#candy-root [data-cr-team]';
        const edit=[...pane.querySelectorAll(selector)].find(el=>!el.disabled&&el.getClientRects().length&&
          !el.closest('.det-out,[inert],[aria-disabled=true],[data-cr-go],[data-bb-go],[data-mr-go],[data-zone],#evt-go')&&getComputedStyle(el).visibility!=='hidden');
        if(!edit)return again();
        visit447=null;
        beginEdit447(edit,pane);
        edit.click();
      }
      setTimeout(probe,0);
    }).catch(()=>{});
  }
  function validEntry411(s){
    if(!s||s.cancelled||s.day!==PCP.ugDate()||dead()||conflict103())return false;
    if(s.screen&&(!s.screen.isConnected||!s.screen.classList.contains('active')))return false;
    if(s.owner&&s.owner!==PCP.ugOwner(saveSnapshot))return false;
    if(wildDomGuard207(saveSnapshot?.rst))return false;
    if(s.target==='bloc'||s.target==='candy'){
      if(!saveSnapshot||saveSnapshot.lockOnly||!PCP.eventDaily(saveSnapshot,s.target)?.left||
         s.target==='candy'&&saveSnapshot.candy?.run)return false;
      // The raid drawer re-renders independently of its native picker.
      // Once bound, only the same live editor may carry this one visit.
      if(s.picker){
        if(!factoryEditor456(s.picker,s.target,s.size))return false;
        const type=s.picker.querySelector('#evt-pick-head .type[data-type]')?.dataset.type;
        if(s.target==='candy'&&s.type456&&type!==s.type456)return false;
        return true;
      }
    }
    if(s.host&&(!s.host.isConnected||s.host.closest('.det-out')))return false;
    if(s.entry447&&!s.entry447.isConnected)return false;
    return true;
  }
  // Several activities use the same six slots and type badge. An old
  // entry must never turn a different activity into a factory editor.
  function factoryKind456(head){
    const title=head?.querySelector('h2')?.textContent?.trim();
    if(!title||head.querySelector('.wb-leg,.ug-leg,.ug-theme,.evt-leg img[data-id]'))return;
    if(/糖果工厂|糖果工廠|Fabrique de Bonbons|Candy Factory/i.test(title))return 'candy';
    if(/宝可方块首领|寶可方塊首領|Boss des Pokéblocs|Pok[eé]?block/i.test(title))return 'bloc';
  }
  function factoryEditor456(pk,target,size){
    if(!visible(pk)||pk.querySelectorAll('#evt-team > .slot').length!==size)return false;
    const head=pk.querySelector('#evt-pick-head');
    return factoryKind456(head)===target&&(target==='candy'?size===6&&!!head.querySelector('.type[data-type]')?.dataset.type:
      target==='bloc'&&size===10);
  }
  // Native adventure setup can append badges of already cleared gyms on
  // the first save. Accept only that exact backfill for the open picker.
  let gyms456;
  function factoryStory456(story,op){
    const before=op.badges,now=story?.badges;
    if(!gyms456||!Array.isArray(before)||!Array.isArray(now)||now.length<=before.length||
       story.unlocked!==op.unlocked||!before.every((b,i)=>now[i]===b))return story;
    const seen=new Set(before);
    if(seen.size!==before.length)return story;
    for(const {i,gyms} of gyms456){
      if(i>=story.unlocked)break;
      for(const {badge} of gyms){
        if(!badge||seen.has(badge))continue;
        if(/^Maître(?: |$)/.test(badge)||now[seen.size]!==badge)return story;
        seen.add(badge);
      }
    }
    return seen.size===now.length?{...story,badges:before}:story;
  }
  loadDataOnce('species').then(j=>{SP=j.sp||{};PCC.setData({species:j});sig='';kick()}).catch(()=>{});
  document.addEventListener('click',event=>{
    if(!event.isTrusted||paused||pureAFK||document.hidden||dead()||conflict103())return;
    visit447=null;
    const link=event.target.closest('[data-raid-page="bloc"],[data-raid-page="candy"],[data-raid-drawer="mega"],#map-root .mp-row[data-ch^="Z"]');
    if(link&&!document.querySelector('#evt-pick.open'))return enter447(link);
    const entry=event.target.closest('[data-raid-edit],[data-raid-lend],[data-lg-team],[data-f15-edit],[data-ug-slot],[data-lz-team],[data-mr-team],[data-wb-pick],[data-wbz-team],[data-cr-team],[data-bb-team],.bb-tiles');
    if(!entry||entry.disabled||entry.closest('[data-cr-go],[data-bb-go],#evt-go')||document.querySelector('#evt-pick.open'))return;
    beginEdit447(entry);
  },true);
  function beginEdit447(entry,pane){
    const zone=entry.hasAttribute('data-wbz-team')?493:Number(entry.dataset.lzTeam||entry.dataset.mrTeam);
    const ug=entry.dataset.ugSlot?.match(/^(\d+)\.\d+$/);
    const raidReg=entry.dataset.raidEdit||entry.dataset.raidLend||entry.dataset.f15Edit;
    const region=entry.dataset.lgTeam;
    const target=region?'league:'+region:raidReg?(entry.dataset.f15Edit?'fete15:':'raid:')+raidReg:ug?'under:'+Number(ug[1]):entry.hasAttribute('data-wb-pick')?'wb':entry.hasAttribute('data-cr-team')?'candy':entry.matches('[data-bb-team],.bb-tiles')?'bloc':zone>0?'zone:'+zone:null;
    if(!target)return;
    const size=raidReg?2:target==='bloc'?10:ug?3:6;
    const session=opening={target,zone,size,done:false,manual20:true,day:PCP.ugDate(),
      owner:PCP.ugOwner(saveSnapshot),screen:entry.closest('.screen.active,#screen-raid.active'),
      host:entry.closest('#candy-root,#bloc-root')||pane,entry447:pane?entry:null};
    const factory=target==='candy'||target==='bloc';
    if(factory){
      offerSave('pick',false);DIRTY=true;
      if(target==='candy'&&!gyms456)loadDataOnce('story').then(data=>{gyms456=data.chapters}).catch(()=>{});
    }
    if(target==='bloc')program8(true);
    if(target==='wb'||target==='zone:493')loadDataOnce('wbstats').then(stats=>{worldStats=stats;sig='';kick()}).catch(()=>{});
    const until=Date.now()+(factory?15000:6500);
    function awaitPicker(){
      if(opening!==session||session.cancelled||session.done)return;
      if(paused||pureAFK||document.hidden||dead()||Date.now()>until||conflict103()){
        if(session.picker&&factory){session.cancelled=true;kick()}else opening=null;
        return;
      }
      const pk=document.querySelector('#evt-pick.open');
      if(session.picker&&session.picker!==pk){opening=null;return}
      if(!pk){setTimeout(awaitPicker,50);return}
      session.picker=pk;bindPk();
      // Current daily raids render two owned and four ally slots together.
      // Older and festival editors still render just the two owned slots.
      if(target.startsWith('raid:')&&splitRaid472(pk))session.size=6;
      if(factory){
        // Do not wait for a calculation, storage change or another animation
        // to bind the picker. An incomplete dialog has no drag authority.
        if(!factoryEditor456(pk,target,size)||!pk.querySelector('#evt-search')||!pk.querySelector('#evt-pc')){
          setTimeout(awaitPicker,70);return;
        }
        if(target==='candy')session.type456=pk.querySelector('#evt-pick-head .type[data-type]').dataset.type;
        kick();return;
      }
      // Some phones paint the empty dialog before its title and team slots.
      const fight=visible(pk)&&fightOf(pk);
      if(!fight||pk.querySelectorAll('#evt-team > .slot').length!==session.size||
         !pk.querySelector('#evt-search')||!pk.querySelector('#evt-pc')){
        setTimeout(awaitPicker,60);return
      }
      // Remember the identity *before* storage and the first paint. Losing
      // focus at this point must cancel all gestures, not the odds display.
      if(fight.k==='boss'&&!fight.waiting&&session.owner===PCP.ugOwner(SNAP)&&!session.boss414)
        session.boss414={key:fight.key,rec:null};
      kick();
    }
    setTimeout(awaitPicker,0);
  }
  // Touch browsers can hit-test again between pointerup and click. Keep
  // the picker still until the native click has a target, even on a fast tap.
  let press416=null;
  function clearPress416(){
    if(press416?.timer)window.clearTimeout(press416.timer);
    press416=null;
  }
  function release416(e){
    const p=press416;
    if(!p||e.type!=='blur'&&(!e.isTrusted||(e.type==='click'?!p.timer:p.id!==e.pointerId)))return;
    if(e.type==='pointerup'&&(e.pointerType==='touch'||p.pk.querySelector('#evt-pick-head .ug-theme'))){
      // A drag or a prevented touch may never produce a compatibility click.
      p.timer=window.setTimeout(()=>{if(press416===p){clearPress416();kick()}},500);
      return;
    }
    clearPress416();kick();
  }
  onWin('click',release416,true);
  onWin('pointerup',release416,true);
  onWin('pointercancel',release416,true);
  onWin('blur',release416);
  function takeOverPicker(event){
    if(event.isTrusted)visit447=null;
    if(!event.isTrusted||event.target?.closest?.('[data-pcp-resume],[data-retry97],[data-pcp-min]'))return;
    if(event.type==='pointerdown'&&event.isPrimary&&PKEL?.classList.contains('open')&&PKEL.contains(event.target)){
      clearPress416();
      press416={pk:PKEL,id:event.pointerId};
    }
    if(!opening)return;
    if(!opening.picker){opening.cancelled=true;opening=null;return}
    opening.cancelled=true;
    if(opening.friend472){
      stopFriend472();opening.friend472=null;opening.running=false;opening.painted20=false;
      // Removing the panel on pointerdown moves the native close and lend
      // buttons out from under the finger before the browser delivers click.
      if(!press416)setChip(null);
    }
    if(opening.target==='candy'||opening.target==='bloc')opening.painted20=false;
    if(press416)return;
    if(chip?.querySelector('[data-filling412]'))setChip(null);
    kick();
  }
  document.addEventListener('pointerdown',takeOverPicker,true);
  document.addEventListener('keydown',takeOverPicker,true);
  // Save snapshots are immutable. Index only the prefix actually read by
  // this picker, preserving find()'s first match for mixed numeric/string IDs.
  const pickerRows448=new WeakMap();
  function pickerRow448(s){
    let row=pickerRows448.get(s);
    if(!row||row.mons!==s.mons){
      row={mons:s.mons,byUid:new Map(),next:0};
      pickerRows448.set(s,row);
    }
    return row;
  }
  function monOf(u){
    if(!SNAP)return SNAP;
    if(!SNAP.mons)return;
    const row=pickerRow448(SNAP),key=String(u);
    if(row.byUid.has(key))return row.byUid.get(key);
    while(row.next<row.mons.length){
      const m=row.mons[row.next++],id=String(m.u);
      if(!row.byUid.has(id))row.byUid.set(id,m);
      if(id===key)return m;
    }
  }
  function occupied448(s){
    const row=pickerRow448(s);
    return row.busy??=s.mons.filter(m=>m.w&&m.w!=='box').map(m=>m.u).join(',');
  }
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
  // An explicit picker may run while background work is throttled.
  // The slot count must match the entry that the player actually touched.
  function manualBoss20(pk){
    return !!(pk&&opening?.manual20&&opening.picker===pk&&!opening.cancelled&&
      pk.classList.contains('open')&&pk.querySelectorAll('#evt-team > .slot').length===opening.size);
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
  function splitRaid472(pk){
    return pk.querySelectorAll('#evt-team > .slot').length===6&&
      !!pk.querySelector('#evt-seg:not([hidden]) [data-tab="lend"]')&&
      /\/\s*4\b/.test(pk.querySelector('#evt-lendline:not([hidden]) b')?.textContent||'');
  }
  function fightOf(pk){
    const current20=snapshot20();
    if(current20)SNAP=current20;
    const head=pk.querySelector('#evt-pick-head');if(!head)return null;const h2=((head.querySelector('h2')||{}).textContent||'').trim();
    if(head.querySelector('.wb-leg')||opening?.picker===pk&&opening.target==='zone:493'){
      const capture=!head.querySelector('.wb-leg');
      const locked=new Set([...pk.querySelectorAll('#evt-pc .evt-lock[data-uid]')].map(el=>el.dataset.uid));
      return {k:'world',bid:493,capture,locked,key:JSON.stringify(['world',capture,PCP.ugOwner(SNAP),capture?null:SNAP?.wbUsed]),label:'阿尔宙斯'};
    }
    const ug=head.querySelector('.ug-theme');if(ug||head.querySelector('.ug-leg')){const b=themeOf(ug&&ug.textContent);
      const number=h2.match(/\d+/),fromClick=opening?.picker===pk&&opening.target?.match(/^under:(\d+)$/);
      const bay=number?Number(number[0])-1:fromClick?Number(fromClick[1]):null;
      return b?{k:'ug',b,bay,key:`ug|${ugPreference}|${b}|${bay}|${PCP.ugDate()}|${saveApplied}`,label:'地下通道 · '+NB[b]}:null}
    // 0.4.1：糖果工厂（今日属性看标题里的属性牌 data-type）和宝可方块首领（首领要从宝可方块页面记下来，选队框标题里没有）
    const factory=factoryKind456(head);
    if(factory==='candy'){
      const ty=head.querySelector('.type[data-type]')?.dataset.type||null;
      if(ty&&!opening?.running)window.__pcpSeeCandy?.(ty);
      // The game saves after each drop. Only normalize this picker's own slot edits.
      let source=SNAP;
      const op=opening?.picker===pk&&opening.candy315;
      if(op&&!opening.cancelled&&SNAP){
        const slots=SNAP.eventTeams?.candy||[];
        const same=slots.length===6&&op.ids.every((u,i)=>String(slots[i])===u);
        // The save worker may still be showing the penultimate drop after
        // the native slots and the final stored team already agree. Never
        // start a second search for an intermediate state in this picker.
        if(same)op.received=true;
        const liveSlots=op.confirmed&&!op.received&&pk.querySelectorAll('#evt-team > .slot');
        const awaitingSnapshot=liveSlots&&op.ids.every((u,i)=>liveSlots[i]?.dataset.uid===u);
        // A locked tile leaves an incomplete team. Keep the explanation
        // and retry action while the same partial lineup is still on screen.
        const stopped=op.stopped&&pk.querySelectorAll('#evt-team > .slot');
        const partial=stopped&&stopped.length===op.stopped.length&&op.stopped.every((uid,i)=>uid===(stopped[i].dataset.uid||''));
        if(same||(opening.running||awaitingSnapshot||partial)&&slots.every(u=>u==null||op.permitted.has(String(u)))){
          if(op.snap!==SNAP){
            op.snap=SNAP;
            op.view={...SNAP,story:factoryStory456(SNAP.story,op),eventTeams:{...SNAP.eventTeams,candy:op.before}};
          }
          source=op.view;
        }
      }
      return {k:'candy',type:ty,key:'candy|'+(ty||'?')+'|'+PCP.eventSignature(source,'candy'),label:'糖果工厂'}}
    if(factory==='bloc'){
      const day=PCP.ugDate(),file=program8(),cached=window.__pcpBlocDay?.();
      const daily=file?.day===day&&file.bloc?.boss?file.bloc:SNAP?.program8?.day===day?SNAP.program8.bloc:null;
      const bd=daily?.boss?{day,boss:daily.boss,taste:daily.taste||(+cached?.boss===+daily.boss?cached.taste:null)}:cached;
      const bid=+bd?.boss||null,taste=PCP.blocTaste81(SNAP,bid,bd);
      return {k:'bloc',bid,taste,key:'bloc|'+taste+'|'+(bid||'?')+'|'+PCP.eventSignature(SNAP,'bloc'),label:'宝可方块首领'}
    }
    if(opening?.picker===pk&&opening.target?.startsWith('league:')&&
       pk.querySelectorAll('#evt-team > .slot').length===6&&pk.querySelector('#evt-seg:not([hidden]) [data-tab="lend"]')&&
       !head.querySelector('.evt-leg img[data-id]')){
      const region=opening.target.slice(7),tier=1+(SNAP?.league89?.tiers?.[region]||0);
      return {k:'league',region,tier,key:['league',region,tier,PCP.ugOwner(SNAP)].join('|'),label:'精英联盟'};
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
      const split=target.startsWith('raid:')&&splitRaid472(pk);
      if(cells!==2&&!split)return null;
      if(!pairReady&&!pairFailed97)loadPairs();
      const locked=new Set([...pk.querySelectorAll('#evt-pc .evt-lock[data-uid]')].map(el=>el.dataset.uid));
      return {k:'pair',bid,target,locked,split,label:'双人位团战',waiting:!pairReady,
        key:['pair',target,bid,PCP.ugDate(),PCP.ugOwner(SNAP),PCP.eventSignature(SNAP,'bloc'),pairReady].join('|')};
    }
    if(cells!==6)return null;
    const mega=MEGA_IDS.includes(bid),zone=PCC.bossZone(bid),marked=!!head.querySelector('.evt-legends');
    const drive=PCC.isDrive93(bid)?PCC.driveStage496(bid,SNAP):null;
    if(drive==='locked'||drive==='done'||drive==='normal'&&marked)return null;
    const elite=drive?drive==='capture':!mega&&(marked||(/精英|Élite|Elite|捕获|捕捉|Capture/i.test(h2)&&SNAP?.dexCaught?.some(id=>+id===bid||+id===zone)));
    const tag='boss|'+bid+'|6'+(elite?'|e':''),stage=drive?bid+':'+drive:PCC.bossStage(tag,SNAP);
    return {k:'boss',bid,elite,mega,key:tag+'|'+stage+'|'+PCC.roster91(SNAP)+'|'+PCP.ugOwner(SNAP)+'|'+(SNAP.bossWeather?.[bid]||'')+'|'+!!SNAP.bossNight+'|'+occupied448(SNAP),label:mega?'超级团体战':drive==='capture'?'卡带异色捕捉':elite?'精英难度':'这一场'}}
  const MEGA_IDS=[71501,73801,73821,77191,71502,73841,73811,73831,70801,71301,73591,74601,70181,73101,73341,73621,73191,74481];const legend91=new Set(MEGA_IDS.slice(0,8)),ASKED={};
  function forget97(key){
    const item=ASKED[key];clearTimeout(item?.timer);clearTimeout(item?.again);delete ASKED[key];
  }
  function askPlan(f,attempt=0,deadline=Date.now()+28900,available=false){
    if(pureAFK||paused||!f||f.waiting||ASKED[f.key])return;
    if(globalThis.__pcpEconomy110?.()){
      const manual=(f.k==='boss'||(f.k==='bloc'||f.k==='candy')&&opening?.target===f.k)&&manualBoss20(PKEL)&&!opening.done;
      const preview=f.k==='boss'&&opening?.boss414?.key===f.key&&preview414(PKEL);
      if(!manual&&!preview)return;
    }
    // An explicit edit needs the available lineup only. The general boss
    // panel still owns the optional upgrades and unavailable alternatives.
    if(f.k==='boss'&&manualBoss20(PKEL)&&!opening.done&&PCP.ugOwner(SNAP))available=true;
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
        if(cur?.f.key===f.key&&!cur.rec&&showPicker420(f)&&visible(PKEL)&&!pureAFK&&!paused){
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
  function recOf(f,eligible){if(f.waiting||f.k==='league')return null;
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
        pool.push({m,score});
      }
      pool.sort((a,b)=>b.score-a.score);
      for(const {m} of pool){if(PCC.canAdd(team,m,PCC.BOSSRULE.plain))team.push(m);if(team.length===6)break}
      return team.length===6?{team:team.map(mon=>mon.u)}:null;
    }
    if(f.k==='candy'||f.k==='bloc'){const arg=f.k==='candy'?f.type:f.bid;
      const checked=PCP.checkedTeam403?.(SNAP,f.k,arg,f.taste,verified403[f.k]);
      if(checked)return checked;
      if(!arg||!EVTP)return null;const l=EVTP['last|'+f.k+'|'+arg];const e=l&&EVTP[l.key];const r=e&&e.res;if(!r?.team||f.k==='candy'&&r.preview314||f.k==='bloc'&&r.taste!==f.taste||r.eventSignature!==PCP.eventSignature(SNAP,f.k))return null;
      if(f.k==='candy'&&PCP.raidGuard106(SNAP).held.some(id=>r.team.some(u=>String(u)===id)))return null;
      if(r.pending314&&EVTP.resume314!==l.key){
        EVTP.resume314=l.key;
        try{B.runtime.sendMessage({pcp:'resume314',key:l.key})?.catch?.(()=>{})}catch{}
      }
      const live=new Set(((SNAP&&SNAP.mons)||[]).filter(m=>!m.link89&&(!m.w||m.w==='box'||m.w==='team'||f.k==='bloc'&&m.w==='candy')).map(m=>String(m.u)));if(r.team.some(u=>!live.has(String(u))))return null;return {team:r.team,key315:l.key,at315:e.at,quick:!!(r.pending314||r.failed314),pending314:r.pending314,failed314:r.failed314,trials314:r.trials314,floor:r.avg,floors:r.floors,cal:r.cal||1,lo:r.lo,hi:r.hi,step:r.step,got:r.got,tastes:r.tastes||null,evt:f.k,full:r.full,time:r.time||null,rewards:r.rewards||null}}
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
    const roster=f.roster=PCP.ugRoster(SNAP),bay=f.bay??roster.bayOf(f.b);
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
  // 4.0.1 clears [data-pcp=mark] on every tick. Keep our controls and
  // outlines in a separate layer and ignore its fallback element.click().
  document.addEventListener('click',e=>{
    if(e.isTrusted||dead()||!document.getElementById('pcp-frame-style'))return;
    if(e.target.closest?.('#evt-pick.open #evt-team [data-uid],#evt-pick.open #evt-pc [data-uid],[data-pcp=picker-marks] .pm-tg')){
      e.preventDefault();e.stopImmediatePropagation();
    }
  },true);
  const layer=document.createElement('div');layer.setAttribute('data-pcp','picker-marks');
  Object.assign(layer.style,{position:'fixed',left:'0',top:'0',width:'0',height:'0',zIndex:2147483600,pointerEvents:'none'});
  const css=document.createElement('style');css.setAttribute('data-pcp','mark-style');
  css.textContent=`[data-pcp=picker-marks] .pm-box{position:fixed;box-sizing:border-box;border-radius:10px;pointer-events:none;border:3px solid #ff4fd8;box-shadow:0 0 0 2px #2a0a26,0 0 12px #ff4fd8cc;animation:pcpPulse 1.6s ease-in-out infinite}
[data-pcp=picker-marks] .pm-box.in{border-color:#3dff8a;box-shadow:0 0 0 2px #06301a,0 0 10px #3dff8a99;animation:none}
[data-pcp=picker-marks] .pm-n{position:absolute;left:-9px;top:-9px;width:22px;height:22px;border-radius:50%;background:#ff4fd8;color:#fff;font:800 13px/22px sans-serif;text-align:center;box-shadow:0 1px 4px #000a;border:2px solid #fff}
[data-pcp=picker-marks] .pm-box.in .pm-n{background:#1fb866}
[data-pcp=picker-marks] .pm-chip{position:fixed;max-width:min(560px,96vw);box-sizing:border-box;padding:6px 12px;border-radius:12px;background:linear-gradient(180deg,rgba(40,18,52,.96),rgba(22,12,34,.96));border:2px solid #ff4fd8;color:#fff;font:600 14px/1.45 sans-serif;box-shadow:0 3px 0 #0a0e1c,0 6px 16px #000b;pointer-events:none}
#evt-pick.evt-pick-back[data-pcp-room]{box-sizing:border-box;padding-top:var(--pcp-room)}
#evt-pick.evt-pick-back[data-pcp-room]>.evt-pick{max-height:100%}
[data-pcp=picker-marks]{padding-top:env(safe-area-inset-top,0px)}
[data-pcp=picker-marks] .pm-chip{width:max-content;max-height:var(--pm-height,36vh);overflow:auto;overscroll-behavior:contain}
[data-pcp=picker-marks] .pm-chip.pm-boss440{width:400px;font-variant-numeric:tabular-nums}
/* A selected loan adds a multi-line native receipt. Keep the action row
   visible and scroll the friend list inside the available space. */
@media(max-width:999px) and (max-height:950px){
  #evt-pick[data-pcp-room]>.evt-pick:has(#evt-lend:not([hidden]),.slot.lent){gap:5px}
  #evt-pick[data-pcp-room]>.evt-pick:has(#evt-lend:not([hidden]),.slot.lent) .evt-head{gap:5px}
  #evt-pick[data-pcp-room] #evt-lend:not([hidden]),
  #evt-pick[data-pcp-room]:has(.slot.lent) #evt-pc{min-height:clamp(76px,calc(100dvh - 745px),160px);overflow-y:auto}
  #evt-pick[data-pcp-room] .evt-lendline{column-gap:6px;row-gap:2px}
  #evt-pick[data-pcp-room] .evt-seg{margin-bottom:2px}
  #evt-pick[data-pcp-room] .evt-go{padding-block:6px}
}
@media(max-width:379px) and (max-height:950px){
  #evt-pick[data-pcp-room] #evt-pick-head:has(.ug-theme){display:grid;grid-template-columns:32px minmax(0,1fr) 36px;align-items:center;gap:3px;padding:6px}
  #evt-pick[data-pcp-room] #evt-pick-head:has(.ug-theme)>.ug-leg{width:32px;height:32px}
  #evt-pick[data-pcp-room] #evt-pick-head:has(.ug-theme)>h2{font-size:16px;grid-column:2}
  #evt-pick[data-pcp-room] #evt-pick-head:has(.ug-theme)>.evt-meta{grid-column:1/3;grid-row:2;font-size:14px}
  #evt-pick[data-pcp-room] #evt-pick-head:has(.ug-theme)>.map-sum{grid-column:2/4;grid-row:2;justify-self:end;font-size:14px}
  #evt-pick[data-pcp-room] #evt-pick-head:has(.ug-theme) .team-avg{font-size:14px}
  #evt-pick[data-pcp-room] .evt-lendline{font-size:14px;padding:4px 6px}
  #evt-pick[data-pcp-room] .evt-seg button[data-tab]{font-size:14px;padding-inline:5px}
}
@media(max-height:780px){
  #evt-pick[data-pcp-room]>.evt-pick .evt-go{position:sticky;bottom:calc(-1 * var(--s4));z-index:3}
}
@media(min-width:1000px) and (max-height:900px){
  #evt-pick[data-pcp-room]:has(.ug-leg) #evt-lend:not([hidden]){min-height:110px}
  [data-pcp=picker-marks] .pm-chip:has([data-lend440]){max-width:calc(100vw - 24px)!important;display:flex;align-items:center;gap:12px}
  [data-pcp=picker-marks] .pm-chip:has([data-lend440]) .pm-r{margin-top:0;padding-top:0;border-top:none}
  #evt-pick[data-pcp-room]:has(.ug-leg) .evt-pick:has(#evt-lend:not([hidden]),.slot.lent){gap:4px}
  #evt-pick[data-pcp-room]:has(.ug-leg) .evt-pick:has(#evt-lend:not([hidden]),.slot.lent) .evt-head{gap:4px}
  #evt-pick[data-pcp-room]:has(.ug-leg) .evt-pick:has(#evt-lend:not([hidden]),.slot.lent) #evt-team{padding:6px}
  #evt-pick[data-pcp-room]:has(.ug-leg) .evt-pick:has(#evt-lend:not([hidden]),.slot.lent) .slot{min-height:150px}
  #evt-pick[data-pcp-room]:has(.ug-leg) .evt-pick:has(#evt-lend:not([hidden]),.slot.lent) .slot .sprbox{zoom:.58}
  #evt-pick[data-pcp-room]:has(.ug-leg) .evt-pick:has(#evt-lend:not([hidden]),.slot.lent) .evt-go{padding-block:6px}
}
[data-pcp=picker-marks] .pm-chip .pm-confirm{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
[data-pcp=picker-marks] .pm-chip i{font-style:normal;color:#ffb3f1}
@keyframes pcpPulse{0%,100%{box-shadow:0 0 0 2px #2a0a26,0 0 6px #ff4fd899}50%{box-shadow:0 0 0 2px #2a0a26,0 0 16px #ff4fd8}}
@media (max-width:640px){[data-pcp=picker-marks] .pm-chip{font-size:15px}}
[data-pcp=picker-marks] .pm-chip{font:600 15px/1.4 sans-serif!important;padding:7px 10px!important;max-width:min(520px,calc(var(--pm-width,100vw) - 12px))!important;z-index:5;overflow-wrap:anywhere}
[data-pcp=picker-marks] .pm-chip .pm-r1{position:relative;display:block;min-height:32px;padding-right:64px;font-weight:800;font-size:16px;line-height:1.35;overflow-wrap:anywhere}
[data-pcp=picker-marks] .pm-chip .pm-r{margin-top:5px;padding-top:5px;border-top:1px solid #ff4fd855;overflow-wrap:anywhere}
[data-pcp=picker-marks] .pm-chip .pm-tg{pointer-events:auto;padding:4px 12px;border-radius:10px;border:2px solid #ffd666;background:#3a2a10;color:#ffd666;font:700 14px/1.3 sans-serif;cursor:pointer;touch-action:manipulation}
[data-pcp=picker-marks] .pm-chip .pm-tg.on{background:#ffd666;color:#2a1a00}
[data-pcp=picker-marks] .pm-chip .pm-min{position:absolute;right:0;top:0;margin:0;padding:4px 10px;min-height:30px;font-size:13px;line-height:1.2;white-space:nowrap;border-color:#ffb3f1;color:#ffb3f1;background:rgba(40,18,52,.92)}
[data-pcp=picker-marks] .pm-chip .pm-seg{display:flex;flex-wrap:wrap;gap:6px}
[data-pcp=picker-marks] .pm-chip .pm-miss{display:grid;grid-template-columns:1fr 1fr;gap:4px 8px}
[data-pcp=picker-marks] .pm-chip .pm-m{display:flex;align-items:center;gap:4px;min-width:0}[data-pcp=picker-marks] .pm-chip .pm-m>span{min-width:0;overflow-wrap:anywhere}[data-pcp=picker-marks] .pm-chip .pm-m img{width:34px;height:34px;image-rendering:pixelated;flex:none}
[data-pcp=picker-marks] .pm-chip .pm-m small{display:block;font-size:12px;line-height:1.25;color:#ffd6f5;font-weight:500}
[data-pcp=picker-marks] .pm-chip .pm-m b{font-size:14px}
[data-pcp=picker-marks] .pm-box{z-index:1}
[data-pcp=picker-marks] .pm-chip .pm-p{font-size:13.5px}
[data-pcp=picker-marks] .pm-chip .pm-sl{font-size:13.5px;color:#ffd666;font-weight:800;margin-bottom:3px}
[data-pcp=picker-marks] .pm-chip .pm-bk{font-size:13.5px}[data-pcp=picker-marks] .pm-chip .pm-bk b{color:#8ff0a4}
@media (max-width:430px),(max-height:480px){
[data-pcp=picker-marks] .pm-chip{font:600 13.5px/1.35 sans-serif!important;padding:6px 8px!important;max-width:calc(var(--pm-width,100vw) - 12px)!important}
[data-pcp=picker-marks] .pm-chip .pm-r1{font-size:14.5px;min-height:30px;padding-right:58px}
[data-pcp=picker-marks] .pm-chip .pm-min{padding:3px 9px;min-height:28px;font-size:12.5px}
[data-pcp=picker-marks] .pm-chip .pm-r{margin-top:4px;padding-top:4px}
}
@media (max-width:340px){[data-pcp=picker-marks] .pm-chip .pm-miss{grid-template-columns:1fr}}
html:has(#modal-root.open) [data-pcp=minbar]{visibility:hidden!important;pointer-events:none!important}
html:has(#evt-pick.open) :is(#pcp-boss-hud-strip[data-pcp-owner="boss-hud"],[data-pcp=mark]),
#evt-pick.open [data-pcp-slot="evt-picker"]{display:none!important}
#evt-pick.open [data-pcp-frame]{outline:none!important;box-shadow:none!important}
[data-pcp=bosstip]{position:fixed;left:50%;transform:translateX(-50%);z-index:2147483601;width:min(420px,94vw);box-sizing:border-box;padding:10px 40px 10px 14px;border-radius:14px;
 background:linear-gradient(180deg,#2c3a70,#1b2548);border:2px solid #ffd666;color:#fff;font:15px/1.5 sans-serif;box-shadow:0 3px 0 #0a0e1c,0 8px 22px #000c}
[data-pcp=bosstip] b.t{display:block;font-size:16px;color:#ffd666;margin-bottom:2px}[data-pcp=bosstip] .w{font-size:17px;font-weight:800}[data-pcp=bosstip] .w em{font-style:normal;color:#8ff0a4}
[data-pcp=bosstip] small{display:block;opacity:.85;font-size:13px;margin-top:3px}
[data-pcp=bosstip] button{position:absolute;top:6px;right:6px;border:0;background:#ffffff18;color:#fff;font:bold 16px sans-serif;border-radius:8px;width:30px;height:30px;cursor:pointer}`;
  document.documentElement.append(css,layer);
  let progress315=null;
  try{window.__pcpOnCh((changes,area)=>{
    const p=changes.pcpCandyProgress?.newValue;
    if(area!=='local'||!p?.key||!p.total)return;
    progress315=p;
    if(cur?.rec?.pending314&&cur.rec.key315===p.key&&cur.rec.at315===p.at){
      const el=chip?.querySelector('[data-progress315]');
      if(el)el.textContent=p.done+' / '+p.total+' 趟';
    }
  })}catch{}
  let pool=[],chip=null,cur=null,sig='',raf=0;
  const box=i=>{if(!pool[i]){const d=document.createElement('div');d.className='pm-box';const n=document.createElement('span');n.className='pm-n';d.appendChild(n);layer.appendChild(d);pool[i]=d}return pool[i]};
  const clipOf=el=>{let r={l:0,t:0,r:innerWidth,b:innerHeight};let n=el.parentElement;while(n&&n!==document.body){const cs=getComputedStyle(n);if(/(auto|scroll|hidden)/.test(cs.overflowY+cs.overflowX)){const q=n.getBoundingClientRect();r={l:Math.max(r.l,q.left),t:Math.max(r.t,q.top),r:Math.min(r.r,q.right),b:Math.min(r.b,q.bottom)}}n=n.parentElement}return r};
  function placeInline447(pk){
      const dlg=pk.querySelector('.evt-pick')||pk,q=dlg.getBoundingClientRect(),h=chip.offsetHeight||40,w=chip.offsetWidth;
      let top=q.top-h-6;
      if(top<4){const below=q.bottom+6;top=(below+h<=innerHeight-4&&below+h<innerHeight-138)?below:4}
      chip.style.top=top+'px';chip.style.left=Math.max(4,Math.min(innerWidth-w-4,q.left+(q.width-w)/2))+'px';
  }
  function paint(pk){
    if(!PREF.mark||!cur||(!cur.rec&&cur.f.k!=='ug')){pool.forEach(d=>d.style.display='none');return}
    // The native dialog scales in. Its first bounds do not describe the
    // settled slots, especially when economy mode suppresses later frames.
    if(cur.f.k==='boss'&&pk.querySelector('.evt-pick')?.getAnimations?.().some(a=>a.animationName==='pop'&&a.playState==='running')){
      pool.forEach(d=>d.style.display='none');return;
    }
    // Measure all tiles before writing any outline. On a full ten-slot picker
    // alternating reads and writes forces the game to restyle once per tile.
    const view=cur.f.k==='ug'?lendView440:null;
    const team=view?(view.v?view.base.slice():[]):(cur.rec?.team||[]).slice(0,cur.f.k==='ug'?3:cur.f.k==='bloc'?10:cur.f.k==='pair'?2:6);
    if(view?.v&&(view.v.better||view.v.selected))team[view.v.slot]=view.uid;
    const inT=new Set([...pk.querySelectorAll('#evt-team .slot[data-uid]')].map(e=>String(e.dataset.uid)));
    const frames=[],clips=new Map();
    team.forEach((u,i)=>{for(const el of pk.querySelectorAll(`#evt-team .slot[data-uid="${CSS.escape(String(u))}"],#evt-pc .pc-cell[data-uid="${CSS.escape(String(u))}"],#evt-lend:not([hidden]) .pc-cell:not(.evt-lock)[data-uid="${CSS.escape(String(u))}"]`)){
      const r=el.getBoundingClientRect();if(!r.width)continue;
      const parent=el.parentElement;
      if(!clips.has(parent))clips.set(parent,clipOf(el));
      const c=clips.get(parent);
      const L=Math.max(r.left,c.l),T=Math.max(r.top,c.t),R=Math.min(r.right,c.r),Bt=Math.min(r.bottom,c.b);
      if(R-L<8||Bt-T<8)continue;
      frames.push({i,inside:el.matches('.slot')||inT.has(String(u)),left:L-2,top:T-2,width:R-L+4,height:Bt-T+4});
    }});
    if(chip&&roomPicker414!==pk)placeInline447(pk);
    frames.forEach(({i,inside,left,top,width,height},k)=>{
      const d=box(k);d.style.display='block';d.classList.toggle('in',inside);
      Object.assign(d.style,{left:left+'px',top:top+'px',width:width+'px',height:height+'px'});
      if(d.firstChild.textContent!==String(i+1))d.firstChild.textContent=i+1;
    });
    for(let j=frames.length;j<pool.length;j++)pool[j].style.display='none';
  }
  function filling412(pk){
    return opening?.running&&!opening.cancelled&&opening.picker===pk&&['bloc','candy'].includes(opening.target);
  }
  function progress412(pk){
    if(!filling412(pk))return;
    const team=cur?.rec?.team;if(!team)return;
    const slots=[...pk.querySelectorAll('#evt-team > .slot[data-uid]')];
    const present=new Set(slots.map(s=>s.dataset.uid)),n=team.filter(u=>present.has(String(u))).length;
    const text=n<team.length?'正在换队 · '+n+'/'+team.length:team.every((u,i)=>slots[i]?.dataset.uid===String(u))?'正在核对队伍…':'正在调整顺序…';
    if(chip?.querySelector('[data-filling412]')){
      if(chip.textContent!==text)chip.firstChild.textContent=text;
      return;
    }
    pool.forEach(d=>d.style.display='none');
    setChip('<div role="status" data-filling412>'+text+'</div>');
    if(roomPicker414!==pk){chip.style.top='4px';chip.style.left=Math.max(4,(innerWidth-chip.offsetWidth)/2)+'px'}
  }
  let roomPicker414=null,chipHtml414='',wake440=null;
  // Firefox can move or shrink the visible part of a tablet page without
  // resizing its layout viewport. Reposition only the overlay, not the plan.
  function placeChip440(){
    if(!chip||!roomPicker414||!chip.isConnected||press416?.pk===roomPicker414)return;
    const v=window.visualViewport,w=v?.width||innerWidth,h=v?.height||innerHeight;
    const x=v?.offsetLeft||0,y=v?.offsetTop||0;
    // One stable header for status, borrowed candidates and missing members.
    // Let the content scroll inside it instead of moving every team slot.
    const under=!!roomPicker414.querySelector('#evt-pick-head .ug-theme');
    const roomHeight=under?Math.min(w>=1000&&h<=900?100:162,Math.max(64,Math.round(h*.17))):0;
    const width=w+'px',height=(roomHeight||Math.max(60,Math.round(h*.36)))+'px';
    if(chip.style.getPropertyValue('--pm-width')!==width)chip.style.setProperty('--pm-width',width);
    if(chip.style.getPropertyValue('--pm-height')!==height)chip.style.setProperty('--pm-height',height);
    const cw=chip.offsetWidth,left=x+Math.max(4,(w-cw)/2);
    let top=y+layer.offsetHeight+4;
    const wake=wake440?.getBoundingClientRect();
    if(wake?.width&&wake.bottom>top&&(cur?.f.k==='ug'||wake.left<left+cw+4&&wake.right>left-4))top=wake.bottom+6;
    const room=Math.ceil(top+(roomHeight||chip.offsetHeight)+8)+'px';
    const moved=roomPicker414.style.getPropertyValue('--pcp-room')!==room;
    if(moved)roomPicker414.style.setProperty('--pcp-room',room);
    if(!roomPicker414.hasAttribute('data-pcp-room'))roomPicker414.setAttribute('data-pcp-room','');
    chip.style.pointerEvents=chip.scrollHeight>chip.clientHeight?'auto':'';
    chip.style.top=top+'px';chip.style.left=left+'px';
    if(moved&&opening?.painted20&&cur?.f.k==='boss')paint(roomPicker414);
  }
  const sizes440=typeof ResizeObserver==='function'?new ResizeObserver(placeChip440):null;
  function watchWake440(){
    const wake=document.querySelector('[data-pcp=wake-status]');
    if(wake440===wake)return;
    if(wake440)sizes440?.unobserve(wake440);
    wake440=wake;
    if(wake440)sizes440?.observe(wake440);
  }
  function setChip(html){
    if(!html){
      if(chip){chip.remove();chip=null;chipHtml414=''}
      if(roomPicker414){
        sizes440?.disconnect();wake440=null;
        for(const type of ['resize','scroll'])window.visualViewport?.removeEventListener(type,placeChip440);
        roomPicker414.style.removeProperty('--pcp-room');
        roomPicker414.removeAttribute('data-pcp-room');roomPicker414=null;
      }
      return;
    }
    if(!css.isConnected)document.documentElement.appendChild(css);
    if(!layer.isConnected)document.documentElement.appendChild(layer);
    if(!chip){chip=document.createElement('div');chip.className='pm-chip'}
    if(chip.parentElement!==layer)layer.appendChild(chip);
    if(chipHtml414!==html){chip.innerHTML=html;chipHtml414=html}
    // Leave real space above the native dialog. Its close button, title
    // and first row must remain both visible and tappable.
    if(!PKEL?.classList.contains('evt-pick-back'))return;
    chip.classList.toggle('pm-boss440',cur?.f.k==='boss');
    if(roomPicker414!==PKEL){
      roomPicker414=PKEL;
      sizes440?.observe(chip);watchWake440();
      for(const type of ['resize','scroll'])window.visualViewport?.addEventListener(type,placeChip440,{passive:true});
    }
    placeChip440();
  }
  // 游戏内推荐面板（0.2.9）：几行几块，字大一点；可收起；只显示，不替玩家点任何东西
  function compactBoss414(){
    return !hudExplicit414&&cur?.f.k==='boss';
  }
  const SPR=(id,sh)=>'https://pokecatch-online.app/assets/pokemon/'+(sh?'shiny/':'')+id+'.png';
  const bjHM=t=>{try{return PCR.HM(t)}catch(e){return ''}};
  function busyNow(){const B=new Map();for(const m of (SNAP&&SNAP.mons)||[]){const w=m.w||'box';if(w==='pension')B.set(String(m.u),{where:'pension'});else if(w!=='box'&&!/^under\d+$/.test(w))B.set(String(m.u),{where:w});else if(/^under\d+$/.test(w)){const sl=((SNAP.under&&SNAP.under.slots)||[])[+w.slice(5)]||{};B.set(String(m.u),{where:'under',back:sl.end||null})}}return B}
  function whyMiss(u,f=cur?.f){
    if(f?.k==='ug'){const roster=f.roster||PCP.ugRoster(SNAP);return roster.reason(u,f.bay??roster.bayOf(f.b))||'在电脑里'}
    const m=monOf(u);if(!m)return '存档里找不到';const w=m.w||'box';if(w==='candy')return '在糖果工厂';if(w!=='box'&&w!=='pension'&&!/^under\d+$/.test(w))return '外出中';if(w==='pension')return '在培育屋';
    if(/^under\d+$/.test(w)){const sl=((SNAP.under&&SNAP.under.slots)||[])[+w.slice(5)]||{};return '在地下通道'+(sl.end?' · '+bjHM(sl.end)+' 回来':'')}return '在电脑里'}
  onWin('pcp-afk',()=>{if(pureAFK)clearMarks();else kick()});
  onWin('pcp-economy110',()=>{
    if(economy110)clearMarks();
    if(opening)opening.painted20=false;
    kick();
  });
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
    const snap=SNAP,job={k:'ugPicker',b:f.b,bay,start,locked:[...locked]};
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
  // Friend cards are visible only in the native lend tab. Never click the
  // tab, borrow or dispatch. An old copy outside this picker proves nothing.
  let lendTask440=null,lendView440=null,lendLast440=null;
  const lendCache440=new Map();
  function stopLend440(clear=true){
    if(lendTask440){clearTimeout(lendTask440.timer);lendTask440.worker?.terminate();lendTask440=null}
    lendView440=null;if(clear)lendLast440=null;
  }
  function lendRows440(pk,slots){
    const rows=[],who=slots.find(el=>el.dataset.uid?.startsWith('f:'));
    const bonus=el=>Number(el?.textContent.match(/(3|6|10|15)\s*%/)?.[1]||0);
    if(who){
      const line=pk.querySelector('#evt-lendline:not([hidden]) .evt-lend-gain');
      if(line&&pk.querySelector('#evt-go:not([hidden]) button.mp-go:not([disabled])'))
        rows.push({uid:who.dataset.uid,selected:true,i:+who.querySelector('.sprbox img[data-id]')?.dataset.id,bonus:bonus(line)});
      return rows;
    }
    for(const grid of pk.querySelectorAll('#evt-lend:not([hidden]) .evt-lend-grid')){
      const head=grid.previousElementSibling;
      if(!head?.matches('.evt-lend-lv'))continue;
      const tier=Number(head.querySelector('.fg-hb span')?.textContent),pct=bonus(head.querySelector('em'));
      if([0,3,6,10,15][tier]!==pct)continue;
      for(const cell of grid.querySelectorAll('.pc-cell[data-uid]:not(.evt-lock):not([hidden])')){
        const img=cell.querySelector('.sprbox img[data-id]'),lv=cell.querySelector('.lvl');
        if(!img||!lv||cell.querySelector('.evt-cd')||cell.getAttribute('aria-disabled')==='true')continue;
        rows.push({uid:cell.dataset.uid,i:+img.dataset.id,l:Number(lv.textContent.match(/\d+/)?.[0]),
          s:+!!lv.querySelector('.shiny-mk'),r:['','I','II','III','IV','V'].indexOf(cell.querySelector('.rk-n')?.textContent.trim()||''),bonus:pct});
      }
    }
    return rows;
  }
  function solveLend440(pk){
    const f=cur?.f,r=f?.roster,bay=f?.bay??r?.bayOf(f.b);
    const list=pk.querySelector('#evt-seg [data-tab="lend"].on')&&pk.querySelector('#evt-lend:not([hidden])');
    const slots=[...pk.querySelectorAll('#evt-team > .slot[data-uid]')],ids=slots.map(el=>el.dataset.uid);
    const selected=ids.findIndex(u=>u.startsWith('f:'));
    if(!list&&selected<0||!Number.isInteger(bay)||!SNAP||saveApplied!==saveSequence||
       !r?.current||!r.canPick(f.b,bay)||!SP||opening?.running||ugPinned8){stopLend440(false);return}
    const rows=lendRows440(pk,slots),offers=PCP.ugLendOffers440(SNAP,bay,saveObject?.ugLend440,rows,ids,SP);
    const owner=PCP.ugOwner(SNAP),context=JSON.stringify([owner,r.day,bay,f.b]);
    const old=lendLast440?.context===context?lendLast440.base:null;
    const isSaved=selected>=0,locked=locks161(pk);
    const valid=t=>r.valid(t,bay)&&!t.some(u=>locked.has(String(u)));
    const reference=valid(old)?old:valid(cur.rec?.team)?cur.rec.team:null;
    let base=null,slot=-1,source='当前队';
    if(ids.length===3&&valid(ids)){base=ids;lendLast440={context,base}}
    else if(ids.length>=2&&ids.length-(isSaved?1:0)===2){
      slot=isSaved?selected:2;base=ids.slice();
      const fallback=reference?.filter(u=>!ids.includes(String(u)));
      base[slot]=fallback?.length===1?fallback[0]:null;
      if(!isSaved)source=base[slot]==null?'空位':'自有队';
    }else if(!isSaved&&reference){base=reference;source='推荐队'}
    const wait=note=>{stopLend440(false);lendView440={note}};
    if(!offers.length)return wait(isSaved?'借位待游戏确认 · 保留原队':'可借名单为空或已变化 · 沿用自有队');
    if(!base)return wait('先选两只自有宝可梦，再比较好友借位');
    const start=Number(document.querySelector('#ug-root .ug-bay[data-bay="'+bay+'"] select[data-ug-from]')?.value||cur.rec?.start||1);
    const job={k:'ugPicker',b:f.b,bay,start,locked:[...locked].sort(),lend440:{base,slot,offers}};
    const key=JSON.stringify([context,r.stamp(),job]);
    if(lendTask440?.key!==key)stopLend440(false);
    const result=lendTask440||lendCache440.get(key);
    if(result){
      if(result.failed)lendView440={note:'暂时无法核对借位 · 保留原队'};
      else if(result.borrow){
        const v=result.borrow,m=offers.find(o=>o.u===v.offer);
        if(m)lendView440={v,m,source,base,goal:PCP.ugGoal(SNAP),start,uid:rows.find(row=>'lend440-'+PCP.inputHash(row.uid)===m.u)?.uid};
      }
      return;
    }
    const task=lendTask440={key},deadline=Date.now()+12000;
    const snap=friendView507(SNAP,anon507),stamp=PCP.ugRoster(snap).stamp();
    lendView440={note:'正在比较借位 · '+offers.length+' 只'};
    const complete=rec=>{
      if(task!==lendTask440||task.failed||task.borrow)return;
      clearTimeout(task.timer);task.worker?.terminate();task.worker=null;
      const v=rec?.borrow440;
      if(!v||rec.budgetLimited||rec.ugSig!==stamp||rec.bay!==bay||rec.b!==f.b||
         rec.start!==start||rec.goal!==PCP.ugGoal(snap)||base[v.slot]!==v.out||!offers.some(o=>o.u===v.offer))task.failed=true;
      else {
        task.borrow=v;
        if(lendCache440.size>=8)lendCache440.delete(lendCache440.keys().next().value);
        lendCache440.set(key,{borrow:v});
      }
      kick();
    };
    task.timer=setTimeout(()=>complete(),12000);
    createPCPWorker('worker.js').then(worker=>{
      if(task!==lendTask440||task.failed){worker.terminate();return}
      task.worker=worker;
      worker.onerror=worker.onmessageerror=()=>complete();
      worker.onmessage=({data})=>{if(data.t==='done'||data.t==='fail')complete(data.res)};
      worker.postMessage({t:'run',id:1,gen:1,deadline,base:B.runtime.getURL('data/'),snap,
        ver:B.runtime.getManifest().version,jobs:[{tag:'ugPicker',job}]});
    }).catch(()=>complete());
  }
  function lendHtml440(toggle,compact){
    const {note,v,m,source,goal,start}=lendView440;
    if(note)return '<div class="pm-r1" role="status">'+esc(note)+toggle+'</div>';
    const label=(m.s?'异色':'普通')+(SP[m.i]?.n||'#'+m.i)+' '+m.l+'级 '+m.r+'阶';
    const target=v.out==null?'第 '+(v.slot+1)+' 位':(v.selected||v.better?'换下':'对比')+(monOf(v.out)?.s?'异色':'')+nameOf(v.out);
    const status=v.selected?'已选借宠':v.better?'可借':'保留'+source+' · 备选';
    const line=v.selected||!v.better?'':source==='推荐队'?' · 按粉框手选':' · 拖到第 '+(v.slot+1)+' 位确认';
    const price=s=>PCP.ugAmount(goal,s.value);
    const values=(v.before?price(v.before)+' → ':'')+price(v.after);
    const gain=v.bonus?'金币、碎片和道具 +'+v.bonus+'%':'无掉落加成';
    return '<div class="pm-r1" data-lend440 style="font-size:14px" role="status">'+status+' '+esc(label)+' · '+esc(target)+toggle+'</div>'+
      '<div class="pm-r">'+esc(PCP.ugGoals[goal])+' '+values+line+'</div>'+
      (compact||v.selected?'':'<div class="pm-r">'+start+' 层起 · '+gain+' · 口味未计</div>');
  }
  function bossPct(x){x=Number(x)||0;if(x>=1)return '100%';if(x<=0)return '0%';const y=x*100;return y<0.00005?'<0.0001%':y>=99.99995?'>99.9999%':(Math.round(y*10000)/10000)+'%'}
  let duel91=null;
  function stopDuel91(){
    if(!duel91)return;
    clearTimeout(duel91.timer);duel91.worker?.terminate();duel91=null;
  }
  const duelKey91=(f,rec,ids)=>JSON.stringify([f.key,PCC.roster91(SNAP),rec.team.map(String),ids]);
  function compareRow91(f,rec,inT){
    if(f.k!=='boss'||rec.stale||inT.size!==6||opening?.running)return '';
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
    if(!pk||!rec||rec.stale||f.k!=='boss'||opening?.running||!visible(pk))return;
    const ids=[...pk.querySelectorAll('#evt-team .slot[data-uid]')].map(e=>String(e.dataset.uid));
    if(new Set(ids).size!==6||ids.length!==6)return;
    stopDuel91();clearTimeout(tipT);hideTip();
    const task=duel91={key:duelKey91(f,rec,ids)},snap=SNAP;
    // Map normal and elite fights can use the same six IDs at different tiers.
    const stage=PCC.bossStage('boss|'+f.bid+'|6'+(f.elite?'|e':''),snap);
    const key94=sim94.key('duel449',snap,f.bid,ids.concat(rec.team),[f.elite,stage,ids.length]);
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
      worker.postMessage({t:'compare91',base:B.runtime.getURL('data/'),snap,bid:f.bid,current:ids,plan:rec.team,normal:!f.mega&&!f.elite});
    }catch(_){done(null)}
  }
  function chipHtml(pk,compact=HUDMIN){const f=cur.f,rec=cur.rec;const tg=`<button class="pm-tg pm-min" data-pcp-min="1">${compact?'展开':'收起'}</button>`;
    if(f.k==='ug'&&lendView440)return lendHtml440(tg,compact);
    if(f.k==='world')return (f.capture?'阿尔宙斯捕获 · 按攻值和属性估排':'阿尔宙斯护盾 · 排除已出战成员')+(rec?' · 6 只':' · 等待可用队伍')+tg;
    if(!rec){
      const retry97='<button type="button" class="pm-tg" data-retry97="1">重试</button>';
      if(cur.rebuildFailed)return '无法配齐可用队员'+tg;
      if(f.k==='pair'&&pairFailed97)return '双人团战资料加载失败'+retry97;
      if(f.k==='boss'&&f.waiting)return (bossWait35?.tries>=4?(saveBusy?'存档处理较慢，完成后自动配队':'未读到完整存档，请重试'):'正在同步存档')+retry97;
      if(f.k==='pair')return f.waiting?'正在计算两只出战成员':'可用队员不足两只';
      if(f.k==='bloc'&&!f.bid)return `<div class="pm-r1">宝可方块 · 未读到今日首领 ${retry97}</div>`;
      if(f.k==='candy'&&!f.type)return `<div class="pm-r1">🍬 糖果工厂${tg}</div>${compact?'':`<div class="pm-r">今天的属性还没读到</div>`}`;
      if(f.k==='ug')return `<div class="pm-r1" role="status">${esc(f.label)} · ${esc(f.note161||'等待队伍确认')}${f.retry161?retry97:''}${tg}</div>${compact||!f.detail161?'':`<div class="pm-r">${esc(f.detail161)}</div>`}`;
      if(ASKED[f.key]?.error)return `<div class="pm-r1">${esc(f.label)} · ${esc(ASKED[f.key].error)}${retry97}</div>`;
      if(f.k==='boss')return '<div class="pm-r1">'+esc(f.label)+' · 正在计算配队'+tg+'</div><progress aria-label="正在计算配队" style="display:block;width:100%;height:8px"></progress>';
      return `<div class="pm-r1">🎯 正在后台计算这一场的配队${tg}</div>${compact?'':`<div class="pm-r">${f.k==='candy'||f.k==='bloc'?'手机上大约要几秒，算好会自动标出推荐队伍':'算好后会自动标出推荐队伍'}</div>`}`}
    const n=f.k==='ug'?3:f.k==='bloc'?10:f.k==='pair'?2:6;const team=rec.team.slice(0,n);const inT=new Set([...pk.querySelectorAll('#evt-team .slot[data-uid]')].map(e=>String(e.dataset.uid)));
    const have=team.filter(u=>inT.has(String(u))).length;const miss=team.filter(u=>!inT.has(String(u)));
    const TZH={normal:'一般',fire:'火',water:'水',grass:'草',electric:'电',ice:'冰',fighting:'格斗',poison:'毒',ground:'地面',flying:'飞行',psychic:'超能力',bug:'虫',rock:'岩石',ghost:'幽灵',dragon:'龙',dark:'恶',steel:'钢',fairy:'妖精'};
    const foe=f.k==='ug'?esc(NB[f.b]):f.k==='candy'?'糖果工厂 · 今日'+esc(TZH[f.type]||f.type)+'属性':f.k==='bloc'?'方块首领 '+esc((SP&&SP[f.bid]&&SP[f.bid].n)||'')+' · 推荐 10 只':esc((SP&&SP[f.bid]&&SP[f.bid].n)||'首领');
    const compared91=duel91?.result&&f.k==='boss'&&have!==team.length;
    const confirmed449=f.k==='boss'&&opening?.picker===pk&&opening.key===f.key&&opening.duel449;
    const shownWin=confirmed449&&JSON.stringify(team.map(String))===confirmed449.team?confirmed449.win:rec.win;
    const order414=f.k==='boss'&&have===team.length&&team.map(String).join(',')!==[...inT].join(',');
    const applied315=f.k==='candy'&&opening?.allow315===rec&&opening.done&&team.every((u,i)=>String(pk.querySelectorAll('#evt-team > .slot')[i]?.dataset.uid)===String(u));
    const res=f.k==='pair'?'自选 2 只 · 盟友另计':f.k==='candy'?applied315?'初筛队已填入':rec.pending314?'复核中 · <span data-progress315>'+(progress315?.key===rec.key315&&progress315.at===rec.at315?progress315.done+' / '+progress315.total+' 趟':'准备中')+'</span>':rec.failed314?'复核中断 · 可用初筛队':`${rec.trials314?'逐回合 '+rec.trials314+' 趟':'快速估算'} · 特大约 ${rec.rewards?.['exp-candy-big']??'—'} · 神奇约 ${rec.rewards?.['rare-candy']??'—'} · ${PCF.summary414(rec.floors)||'估计 '+(Number.isFinite(rec.floor)?Number(rec.floor.toFixed(1)):rec.lo??'—')+' 层'} · ${PCP.eventDaily(SNAP,"candy").text.replace("糖果工厂","")}${cfHudTime(rec.time)}`:f.k==='bloc'?`约打到 <b>${esc((()=>{const bd=window.__pcpBlocDay&&window.__pcpBlocDay();const t=bd&&bd.taste&&rec.tastes&&rec.tastes[bd.taste];return t?t.step:(rec.step||'')})())}</b>`:f.k==='ug'?`${rec.goal==='depth'?'冲层 · ':rec.goal?PCP.ugGoals[rec.goal]+' '+PCP.ugAmount(rec.goal,rec.value)+' · ':''}${rec.start||1} 层起 · ${rec.range?'平均到 '+Math.min(1000,Math.round(rec.floor)+1)+' 层 · 80% 在 <b>'+rec.range.join('–')+'</b> 层'+PCP.ugPeak308(rec):'平均到第 '+Math.min(1000,Math.round(rec.floor||0)+1)+' 层'}`:compared91&&!compact?'两队对比':`${have===team.length&&!order414?"本队":"推荐队"}胜率 <b>${bossPct(shownWin)}</b>${rec.turns&&!rec.stale&&!confirmed449?' · '+rec.turns.toFixed(1)+' 回合':''}`;
    let h=`<div class="pm-r1">${have===team.length?'✅':'🎯'} ${foe}${rec.order?' · 第 '+rec.order+' 个派出':''}${f.elite?' · 精英':''} · ${res}${tg}</div>`;
    if(f.k==='candy'&&rec.quick&&!applied315){
      h+='<div class="pm-r"><button type="button" class="pm-tg" data-pcp-resume="use315">先用初筛队</button> <button type="button" class="pm-tg" data-pcp-resume="retry315">重试复核</button></div>';
    }
    if(f.k==='ug'&&compact&&miss.length)h+='<div class="pm-r">'+team.map(u=>esc(nameOf(u))).join(' · ')+'</div>';
    if(compact)return h;
    if(f.k==='boss'&&legend91.has(f.bid)&&!rec.two&&!rec.full&&!rec.stale){
      if(!miss.length)return h;
      return h+compareRow91(f,rec,inT)+'<div class="pm-r">'+have+'/6 · 候选 '+miss.map(u=>esc(nameOf(u))+(monOf(u)?.r?' '+Number(monOf(u).r)+'阶':'')).join('、')+'</div>';
    }
    if(!rec.two||!rec.full)h+=compareRow91(f,rec,inT);
    if(rec.two&&rec.full){const B=busyNow();const busy=rec.full.team.filter(u=>B.has(String(u)));const FS=new Set(rec.full.team.map(String));const subs=team.filter(u=>!FS.has(String(u)));
      const pc=x=>f.k==='boss'?bossPct(x):((x||0)<=0?'0%':x<0.01?'不到 1%':Math.round(x*100)+'%');const wd=p=>((p.win||0)>0?`${f.k==='boss'?'模拟胜率':'胜率'} ${pc(p.win)}`:`平均打掉 ${Math.round((p.dealt||0)*100)}% 血`);
      const nm2=u=>{const m=monOf(u);const b=B.get(String(u));const t=b&&b.where==='candy'?'（糖果工厂）':b&&b.where!=='under'&&b.where!=='pension'?'（外出中）':b&&b.where==='under'&&b.back?' '+bjHM(b.back):b&&b.where==='pension'?'（培育屋）':'';return esc(nameOf(u))+t};
      h=`<div class="pm-r1">${have===team.length?'✅':'🎯'} ${foe}${f.elite?' · 精英':''} · 现在就能上 · ${res}${tg}</div>`;
      if(compact)return h;
      h+=compareRow91(f,rec,inT);
      h+=`<div class="pm-r pm-si"><div class="pm-sl">🅱️ 现在替补上：</div><div class="pm-miss">${subs.map(u=>{const m=monOf(u);return `<span class="pm-m">${m?`<img src="${SPR(m.i,!!m.s)}" alt="">`:''}<span><b>${esc(nameOf(u))}</b><small>${inT.has(String(u))?'已在队':'现在就能上'}</small></span></span>`}).join('')||'<small>不用换</small>'}</div></div>`;
      h+=`<div class="pm-r pm-bk">🅰️ 等 ${busy.map(nm2).join('、')} 回来：${wd(rec)} → <b>${pc(rec.full.win)}</b>${(rec.full.win||0)<=0&&(rec.win||0)<=0?`（打掉的血 ${Math.round((rec.dealt||0)*100)}% → ${Math.round((rec.full.dealt||0)*100)}%）`:''}</div>`;
      h+=`<div class="pm-r pm-p">已在队 <b>${have}/${team.length}</b>${have<team.length?' · <i>粉框</i>是现在就能上的队':' · 就是现在能上的队'}${rec.stale?' · 按上次读档算的':''}</div>`;
      return h}
    if(rec.evt&&rec.full){const B=busyNow(),busy=rec.full.team.filter(u=>{const w=B.get(String(u))?.where;return w&&w!=='team'&&!(rec.evt==='bloc'&&w==='candy')&&!String(u).startsWith('f:')});if(busy.length)h+=`<div class="pm-r pm-bk">更优主力：${busy.map(u=>esc(nameOf(u))+' '+esc(whyMiss(u))).join('、')}</div>`}
    if(miss.length)h+=`<div class="pm-r pm-miss">${miss.map(u=>{const m=monOf(u);
      const other=m&&[...inT].map(monOf).find(v=>v&&v.i===m.i&&!!v.s!==!!m.s);
      const who=other?(m.s?'普通换闪光':'闪光换普通'):whyMiss(u);
      return `<span class="pm-m">${m?`<img src="${SPR(m.i,!!m.s)}" alt="">`:''}<span><b>${m?.s?'✨ ':''}${esc(nameOf(u))}</b><small>${esc(who)}</small></span></span>`}).join('')}</div>`;
    h+=`<div class="pm-r pm-p">已在队 <b>${have}/${team.length}</b>${have<team.length?' · <i>粉框</i>还没放进队，绿框已在队':order414?' · 出战顺序不同':' · 就是推荐的队伍'}${rec.stale?' · 按上次读档算的':''}</div>`;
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
    if(['use315','retry315'].includes(b.dataset.pcpResume)){
      const rec=cur.rec;
      if(!e.isTrusted||cur.f.k!=='candy'||!rec?.quick||!visible(PKEL)||paused||pureAFK||
          opening?.running||fightOf(PKEL)?.key!==cur.f.key||SNAP?.candy?.run||DIRTY||LOADING)return;
      const row=EVTP?.[rec.key315];
      if(row?.at!==rec.at315||row.res.eventSignature!==PCP.eventSignature(SNAP,'candy'))return;
      if(b.dataset.pcpResume==='retry315'){
        try{B.runtime.sendMessage({pcp:'retry315',key:rec.key315,at:rec.at315})?.catch?.(()=>{})}catch{}
        return;
      }
      if(!PREF.mark||!fillOpenPicker||rec.team.length!==6||new Set(rec.team.map(String)).size!==6)return;
      opening={...opening,target:'candy',picker:PKEL,size:6,manual20:true,painted20:false,day:PCP.ugDate(),
        owner:PCP.ugOwner(SNAP),done:false,cancelled:false,allow315:rec};
      preparePicker(PKEL);
      if(!opening?.running&&opening?.allow315===rec)opening.cancelled=true;
      kick();return;
    }
    if(b.dataset.pcpResume){
      const s=opening;
      if(b.dataset.pcpResume==='factory'){
        const kind=cur.f.k,size=kind==='candy'?6:10;
        if(!e.isTrusted||!['candy','bloc'].includes(kind)||s?.running||!PREF.mark||paused||pureAFK||
           !factoryEditor456(PKEL,kind,size)||!snapshot20()||fightOf(PKEL)?.key!==cur.f.key||!PCP.ugOwner(SNAP))return;
        opening={target:kind,size,picker:PKEL,manual20:true,day:PCP.ugDate(),owner:PCP.ugOwner(SNAP),
          screen:document.querySelector('#screen-raid.active'),done:false};
        sig='';DIRTY=true;kick();return;
      }
      if(e.isTrusted&&s&&!s.running&&s.picker===PKEL&&visible(PKEL)&&!paused&&!pureAFK&&
          (!s.key||s.key===cur.f.key)&&fightOf(PKEL)?.key===cur.f.key){
        s.done=false;s.cancelled=false;s.painted20=false;s.message='';s.manual91=true;kick();
      }
      return;
    }
    if(b.dataset.pcpMin&&opening?.picker===PKEL&&opening.message?.startsWith('已核对出战队伍')&&!opening.cancelled&&['candy','bloc'].includes(opening.target)){
      const s=opening;
      s.details412=!s.details412;
      // A manual detail toggle only needs the team already checked here.
      // Keep the frame guard in effect for workers, auto-fill and marks.
      if(!paused&&!pureAFK&&PREF.mark&&s.done&&!s.running&&s.key===cur.f.key&&
          cur.f.k===s.target&&!cur.rec?.stale&&!cur.rec?.quick&&visible(PKEL)&&
          snapshot20()&&s.day===PCP.ugDate()&&s.owner===PCP.ugOwner(saveSnapshot)&&
          sameTeam444(PKEL,s.size)){
        setChip(pickerHtml412(PKEL,true));
        if(chip&&roomPicker414!==PKEL)placeInline447(PKEL);
        return;
      }
      s.painted20=false;kick();return;
    }
    if(b.dataset.pcpMin){if(opening)opening.painted20=false;if(duel91&&!duel91.result)stopDuel91();HUDMIN=!(HUDMIN||compactBoss414());hudExplicit414=true;stSet({pcpHudMin:HUDMIN});teamSig=null;kick();return}const v=b.dataset.pcpTg;PLAN=(v==='a'||v==='b')?v:(PLAN==='a'?'b':'a');stSet({pcpPlan:PLAN});cur.rec=recOf(cur.f);teamSig=null;hideTip();tipKey='';kick()};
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
    const view=cur,sameMode=bossTipMode(SNAP,cur.f,rec);if(!sameMode.allow)return;const mode=sameMode.mode;
    const ev=await new Promise(resolve=>{
      const cancel=control20.deadline(15000,()=>resolve(null));
      const finish=x=>{cancel();resolve(x)};
      const msg={pcp:'bossEval',bid:cur.f.bid,uids:now,mode};
      try{
        if(globalThis.browser)B.runtime.sendMessage(msg).then(finish,()=>finish(null));
        else B.runtime.sendMessage(msg,x=>finish(B.runtime.lastError?null:x));
      }catch(_){finish(null)}
    });
    if(duel91||!ev||ev.err||cur!==view||PKEL!==pk||!visible(pk)||cur.f.key+'|'+day!==key)return;
    const slots=pk.querySelectorAll('#evt-team .slot[data-uid]');
    if(now.length!==slots.length||now.some((uid,i)=>uid!==slots[i].dataset.uid))return;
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
  // One trusted factory entry -> one complete plan -> one ordered save.
  // Background panel renders and intermediate roster snapshots do not start
  // new visits. A blocked or manually interrupted visit stays stopped.
  function fillFactory456(pk,session,f,rec){
    if(!session||session.picker!==pk||session.target!==f.k||session.cancelled||
       session.done||session.running||!rec||rec.stale||rec.quick&&session.allow315!==rec)return;
    if(!fillOpenPicker||paused||pureAFK||!PREF.mark||!validEntry411(session)||
       !pk.querySelector('#evt-pc')||!pk.querySelector('#evt-search'))return;
    // Cached plans can be shown while a save is being decoded, but the
    // first gesture needs a current local snapshot for this account.
    if(rawSave()!==saveRaw){offerSave('pick',false);return}
    if(!snapshot20()||SNAP!==saveSnapshot)return;
    const owner=PCP.ugOwner(SNAP);
    if(!owner||session.owner&&session.owner!==owner)return;
    const ids=rec.team.map(String),team=ids.map(monOf);
    if(f.k==='candy'&&PCP.raidGuard106(SNAP).held.some(id=>ids.includes(id))||
        team.length!==session.size||new Set(ids).size!==session.size||team.some(m=>!m||m.link89||
        String(m.u).startsWith('f:')||m.w&&m.w!=='box'&&m.w!=='team'&&!(f.k==='bloc'&&m.w==='candy'))||
        !PCC.teamLegal(team,PCC.BOSSRULE.plain)){
      session.done=true;session.message='换队暂停 · 队员或上场条件已变化';return;
    }
    session.owner=owner;session.key=f.key;session.running=true;session.done=true;
    const receipt=session.receipt456={ids,matches:()=>{
      const row=pk.querySelectorAll('#evt-team > .slot');
      return row.length===ids.length&&ids.every((uid,i)=>row[i].dataset.uid===uid);
    }};
    if(f.k==='candy'){
      const before=SNAP.eventTeams?.candy;
      receipt.before=before;
      receipt.badges=SNAP.story?.badges;receipt.unlocked=SNAP.story?.unlocked;
      receipt.permitted=new Set([...ids,...(before||[]).map(String),
        ...Array.from(pk.querySelectorAll('#evt-team > .slot[data-uid]'),el=>el.dataset.uid)]);
      session.candy315=receipt;
    }
    const valid=()=>session===opening&&session.picker===pk&&validEntry411(session)&&
      !paused&&!pureAFK&&PREF.mark&&fightOf(pk)?.key===f.key&&PCP.ugOwner(SNAP)===owner;
    const finish=message=>{
      if(session!==opening)return;
      session.running=false;
      if(!session.cancelled){
        if(!receipt.confirmed)receipt.stopped=Array.from(pk.querySelectorAll('#evt-team > .slot'),el=>el.dataset.uid||'');
        session.message=message;
      }
      kick();
    };
    fillOpenPicker(pk,f.k,team,valid,team.map(m=>SP[m.i]?.n||''),owner,receipt)
      .then(finish,()=>finish('换队暂停 · 选队框已变化'));
  }
  function allies472(region,bid){
    // Bots are generated and saved by the game. Only use the current
    // boss's actual suffix, in native group order, with no owner fields.
    try{
      const raids=PCP.unpack(JSON.parse(rawSave())).raids;
      const rows=raids?.bots?.[region];
      if(raids?.botsV!==3||+raids.botsBoss?.[region]!==+bid||!Array.isArray(rows)||rows.length<6)return [];
      const team=rows.flatMap(g=>g.mons||[]).slice(0,4);
      if(team.length!==4||team.some(m=>!m?.bot||m.shiny||(m.statMult??1)!==1||!SP[m.id]))return [];
      return team.map(m=>({i:m.id,l:m.level,r:m.rank||0,s:0,npc:true}));
    }catch(_){return []}
  }
  // One explicit native edit owns one comparison. A saved loan by itself
  // never grants permission to borrow, replay or dispatch it.
  // Cache the numerical comparison only. Re-read cards, permissions, slot
  // order and the game's acknowledgement on every visit, even on a hit.
  let scope507='';
  const memo507=new Map();
  const anon507=u=>String(u).startsWith('f:')?'lend440-'+PCP.inputHash(String(u)):u;
  function friendView507(snap,anon){
    const view={...Object.fromEntries(['seed','mons','dexCaught','dexLost','dexShiny','bossNight','bossWeather','story',
      'elite','mega','cur','raidDaily','ugGoal','release106','program8','candy','league89',
      'autoSwitch','linkSide','travelTo','items','patternZone'].map(k=>[k,snap[k]])),
      team:snap.team?.map(anon),
      eventTeams:Object.fromEntries(Object.entries(snap.eventTeams||{}).map(([k,ids])=>[k,ids.map(anon)]))};
    if(snap.under)view.under={...snap.under,slots:(snap.under.slots||[]).map(slot=>({...slot,mons:(slot.mons||[]).map(anon)})),
      used:Object.fromEntries(Object.entries(snap.under.used||{}).map(([u,v])=>[anon(u),v]))};
    if(snap.zoneTeam218)view.zoneTeam218=snap.zoneTeam218.map(anon);
    return view;
  }
  function friendKey507(owner,day,target,msg){
    const scope=JSON.stringify([owner,day,PCC.BOSS_MODEL]);
    if(scope507!==scope){memo507.clear();scope507=scope}
    const {snap,deadline,base,gen,id,...input}=msg;
    const {seed,mons,items,under,candy,...rules}=snap;
    const underground=target.startsWith('under:');
    const roster=mons.map(m=>[m.u,m.i,m.l,m.r,m.s,m.w,m.link89,m.b,m.taste,m._o,m.borrowed,m.lent,
      m.statMult,m.o,m.c,m.fav,underground?m.x:null]);
    return JSON.stringify([scope,target,input,rules,roster,underground?items:null,
      underground?under:under?.slots?.map(row=>row.mons),candy?.run?.mons]);
  }
  function remember507(key,data){
    if(key.length>800000)return;
    if(memo507.size>=5)memo507.delete(memo507.keys().next().value);
    memo507.set(key,data);
  }
  let active472=null;
  function stopFriend472(){
    const a=active472;if(!a)return;
    clearTimeout(a.timer);a.worker?.terminate();a.worker=null;active472=null;
  }
  function showFriend472(a){
    pool.forEach(d=>d.style.display='none');
    setChip('<div role="status" data-friend472>'+esc(a.text)+'</div>');
  }
  function friendLane472(pk,f,ugRec){
    const s=opening;
    if(s?.picker!==pk||s.cancelled||!s.manual20||!PREF.mark||!fillOpenPicker||!f||ugPinned8)return false;
    if(s.friend472){
      if(validEntry411(s)&&s.friend472.matches())showFriend472(s.friend472);
      else{stopFriend472();s.cancelled=true;setChip(null)}
      return true;
    }
    if(s.done||s.running||s.noBorrow472||!['boss','league','ug','pair'].includes(f.k)||
       f.k==='pair'&&!f.split||f.k==='ug'&&!ugRec)return false;
    const btn=pk.querySelector('#evt-seg:not([hidden]) [data-tab="lend"]');
    if(!btn||btn.disabled)return false;
    const daily=f.k==='pair',ug=f.k==='ug',league=f.k==='league';
    const slots=friendSlots472(pk),hasLoan=slots.some(uid=>uid.startsWith('f:'));
    if(!daily&&!league&&!hasLoan&&btn.querySelector('em')?.textContent.trim()==='0')return false;
    const snap=snapshot20();
    if(!snap||!SP||f.waiting&&!daily||!validEntry411(s)||!manualBoss20(pk)||document.hidden){
      if(f.k==='boss'&&f.waiting)syncBoss35(pk,f);
      return true;
    }
    const owner=PCP.ugOwner(snap),target=s.target,day=s.day,bay=f.bay??f.roster?.bayOf(f.b);
    const expected=ug?'under:'+bay:daily?f.target:league?'league:'+f.region:
      'zone:'+(s.zone>9000000?9000000+f.bid:PCC.bossZone(f.bid));
    if(!owner||s.owner&&s.owner!==owner||target!==expected||!tabOwner.tick()||
       PCP.wildShinyEnemy(parsedSave()?.adv))return true;
    s.owner=owner;
    const lease=autoTake('set-team',2000);
    if(!lease){
      if(navigator.onLine===false||(s.tries472=(s.tries472||0)+1)>12){
        s.cancelled=true;setChip('<div role="status">暂时无法选队 · 保留原队</div>');return true;
      }
      clearTimeout(s.retry472);s.retry472=setTimeout(()=>{if(s===opening&&!s.cancelled)kick()},250);return true;
    }
    const tab=btn.classList.contains('on')?'lend':'pc';
    let rows;
    try{
      if(!friendTab472(pk,'lend'))return true;
      rows=friendRows472(pk);
    }finally{
      if(s===opening&&!s.cancelled&&pk.isConnected&&control20.valid(lease))friendTab472(pk,tab);
      autoFree('set-team',lease);
    }
    const offers=PCP.lendOffers472(snap,target,saveObject?.ugLend440,rows,slots,SP,day);
    if(!offers.length&&!daily&&!league&&!hasLoan){s.noBorrow472=true;return false}
    const aliases=new Map(rows.map(row=>['lend440-'+PCP.inputHash(row.uid),row.uid]));
    const local=new Map(offers.map(m=>[m.u,{...m,u:aliases.get(m.u)}]));
    const anon=u=>String(u).startsWith('f:')?'lend440-'+PCP.inputHash(String(u)):String(u);
    const head=pk.querySelector('#evt-pick-head'),goal=ugPreference;
    const startOf=()=>Number(document.querySelector('#ug-root .ug-bay[data-bay="'+bay+'"] select[data-ug-from]')?.value||1);
    const start=ug?startOf():1;
    const rule=ug?PCC.BOSSRULE.ug:daily?PCC.BOSSRULE.daily:league?PCC.BOSSRULE.league:
      f.elite||f.mega||head.querySelector('.evt-legends')?PCC.BOSSRULE.elite:PCC.BOSSRULE.plain;
    const locked=ug?[...locks161(pk)]:[...pk.querySelectorAll('#evt-pc .evt-lock[data-uid]')].map(el=>el.dataset.uid);
    const current=slots.map(anon),saved=(snap.eventTeams?.[target]||[]).map(String);
    const matches=()=>s===opening&&s.picker===PKEL&&s.target===target&&!s.cancelled&&
      pk.querySelectorAll('#evt-team > .slot').length===s.size&&
      !!pk.querySelector('#evt-seg:not([hidden]) [data-tab="lend"]')&&
      (ug?goal===ugPreference&&startOf()===start&&themeOf(pk.querySelector('#evt-pick-head .ug-theme')?.textContent)===f.b:
       league?!pk.querySelector('#evt-pick-head .evt-leg img[data-id],#evt-pick-head .ug-leg')&&
         !saveSnapshot?.league89?.active&&1+(saveSnapshot?.league89?.tiers?.[f.region]||0)===f.tier:
       +pk.querySelector('#evt-pick-head .evt-leg img[data-id]')?.dataset.id===f.bid&&daily===splitRaid472(pk));
    const valid=()=>matches()&&validEntry411(s)&&visible(pk)&&!paused&&!pureAFK&&PREF.mark&&!document.hidden&&
      !ugPinned8&&owner===PCP.ugOwner(saveSnapshot);
    stopFriend472();stopDuel91();stopLend440();hideTip();
    const a=s.friend472={matches,tab,day,size:s.size,rule,region:f.region,local,ug,bay,b:f.b,daily,
      text:offers.length?'正在合排 · 好友可借 '+offers.length+' 只':'正在核对可上场队员'};
    const finish=text=>{
      if(active472===a)stopFriend472();
      s.running=false;s.done=true;a.text=text;
      if(valid()){showFriend472(a);s.painted20=true}
    };
    if(!valid()||saved.length!==slots.length||slots.some((u,i)=>u!==saved[i]||u.startsWith('f:')&&!local.has(current[i]))){
      finish(daily&&rows.some(r=>r.selected&&r.tier<0)?'已选好友倍率无法核实 · 保留原队':'队伍或借用状态有变化 · 保留原队');return true;
    }
    s.running=true;active472=a;showFriend472(a);
    const plain=f.k==='boss'&&recOf(f);
    // Avoid copying the display name and serialized signatures into the comparison.
    const view=friendView507(snap,anon);
    const base=B.runtime.getURL('data/'),deadline=Date.now()+15000;
    const job=ug?{k:'ugPicker',b:f.b,bay,start,locked,lend440:{auto472:true,current,base:ugRec.team,slot:ugRec.vacant472?2:-1,offers}}:null;
    const msg=ug?{t:'run',id:1,gen:1,deadline,base,snap:view,ver:B.runtime.getManifest().version,jobs:[{tag:'ugPicker',job}]}:
      {t:'friends472',base,kind:daily?'daily':f.k,snap:view,offers,bid:f.bid,locked,region:f.region,tier:f.tier,
       npcs:daily?allies472(target.slice(5),f.bid):[],normal:!f.mega&&!f.elite,rule,current,team:plain&&!plain.stale?plain.team:[],
       capture:f.k==='boss'&&PCC.bossStage('boss|'+f.bid+'|6'+(f.elite?'|e':''),snap)?.endsWith(':capture')};
    const key=friendKey507(owner,day,target,msg);
    const fail=()=>{if(a===active472)finish('合排未完成 · 保留原队')};
    const apply=async(data,cached=false)=>{
        if(a!==active472||data.t==='prog')return;
        if(data.error||data.t==='fail'||ug&&(data.res?.budgetLimited||data.res?.unverified507)){fail();return}
        if(ug&&data.t!=='done'||!ug&&!data.result)return;
        stopFriend472();
        try{
          const cmp=ug?data.res?.borrow440:data.result;
          const ids=ug?cmp?.better?cmp.team:ugRec.team:cmp.team;
          const team=ids?.map(u=>local.get(String(u))||monOf(u));
          const count=team?.filter(m=>m?.borrowed).length;
          if(!valid()||!team||team.some(m=>!m)||!PCC.teamLegal(team,rule)||
            (daily?team.length!==2+count||count>4||team.some((m,i)=>!!m.borrowed!==(i>=2)):
              team.length!==s.size||count>1)||JSON.stringify(slots)!==JSON.stringify(friendSlots472(pk))){
            finish('队伍发生变化 · 已停止合排');return;
          }
          const currentSnap=snapshot20();
          if(!currentSnap||currentSnap!==snap&&key!==friendKey507(owner,day,target,{...msg,snap:friendView507(currentSnap,anon)})){
            finish('战斗条件已变化 · 保留原队');return;
          }
          if(!cached&&(!ug||cmp?.better)&&!data.res?.partial)remember507(key,data);
          const q=cmp?.win??cmp?.estimate;
          const rate=Number.isFinite(q)?' · 估胜 '+(q*100).toFixed(1)+'%':'';
          if(team.length===slots.length&&team.every((m,i)=>String(m.u)===slots[i])){
            const result=await fillOpenPicker(pk,target,team,valid,null,owner,null,a,true);
            if(a.unverifiedLoan){
              finish((msg.capture?'异色捕捉 · ':cmp?.retained?'模拟优势不足 · ':'')+result);return;
            }
            finish(a.confirmed?(msg.capture?'异色捕捉 · 保留当前队':cmp?.retained?'优势不足 · 保留当前队':'已核对当前队')+rate:result);return;
          }
          a.text=count?'正在排入 '+count+' 只好友宝可梦':'正在排入自有队';showFriend472(a);
          const result=await fillOpenPicker(pk,target,team,valid,team.map(m=>SP[m.i]?.n||''),owner,null,a);
          finish(a.confirmed?((count?'已借入 '+count+' 只':'已选自有队')+rate+(ug?' · 未出发':' · 未开战')):result);
        }catch(_){finish('未能核对队伍 · 已停止')}
    };
    const previous=memo507.get(key);
    if(previous){apply(previous,true);return true}
    a.timer=setTimeout(fail,Math.max(1,deadline-Date.now()));
    createPCPWorker('worker.js').then(worker=>{
      if(a!==active472||!valid()){worker.terminate();fail();return}
      a.worker=worker;worker.onerror=worker.onmessageerror=fail;
      worker.onmessage=({data})=>apply(data);
      worker.postMessage(msg);
    }).catch(fail);
    return true;
  }
  function preparePicker(pk){
    const {f,rec}=cur,session=opening;
    if(!['pair','boss','bloc','world','ug','candy'].includes(f.k)||!SP||!SNAP)return;
    if(f.k==='ug'){
      if(lendView440||pk.querySelector('#evt-team .slot[data-uid^="f:"],#evt-seg [data-tab="lend"].on'))return;
      if(!session||session.picker!==pk||session.done||session.cancelled||!rec||rec.stale||rec.quick||!fillOpenPicker||paused||pureAFK)return;
      const bay=f.bay??f.roster?.bayOf(f.b),owner=PCP.ugOwner(SNAP),target='under:'+bay;
      if(!Number.isInteger(bay)||target!==session.target||pk.querySelectorAll('#evt-team > .slot').length!==3)return;
      const team=rec.team.map(monOf);
      const valid=()=>{
        const confirmed=snapshot20();
        if(session!==opening||!validEntry411(session)||!visible(pk)||paused||pureAFK||!PREF.mark||!confirmed||owner!==PCP.ugOwner(confirmed))return false;
        const live=fightOf(pk),roster=PCP.ugRoster(confirmed);
        return saveApplied===saveSequence&&PCP.ugOwner(SNAP)===owner&&
          !rec.team.some(u=>pk.querySelector('#evt-pc .evt-lock[data-uid="'+CSS.escape(String(u))+'"]'))&&
          (!rec.goal||rec.goal===PCP.ugGoal(SNAP)&&SNAP.ugGoal===ugPreference)&&live?.k==='ug'&&live.b===f.b&&(live.bay??roster.bayOf(f.b))===bay&&roster.canPick(f.b,bay)&&roster.valid(rec.team,bay);
      };
      if(team.some(m=>!m)||!valid())return;
      session.done=true;session.running=true;
      fillOpenPicker(pk,target,team,valid,team.map(m=>SP[m.i]?.n||''),PCP.ugOwner(SNAP)).then(message=>{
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
    if(f.k==='candy'||f.k==='bloc')return fillFactory456(pk,session,f,rec);
    const team=rec.team.map(monOf),size=f.k==='pair'?2:6;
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
        const input=PCC.availableBoss496(SNAP,SNAP.mons.filter(mon=>!mon.w||mon.w==='box'),f.bid);
        view.rebuildTimer=setTimeout(failed,29000);
        createPCPWorker('worker.js').then(worker=>{
          if(pureAFK||paused||view!==cur||!view.rebuilding){worker.terminate();failed();return}
          view.rebuildWorker=worker;
          worker.onerror=worker.onmessageerror=failed;
          worker.onmessage=({data})=>{
            if(data.t!=='done'&&data.t!=='fail')return;
            const members=data.res?.team?.length===size?data.res.team.map(monOf):null;
            if(!members||members.some(m=>!m)||!PCC.teamLegal(members,rule)){failed();return}
            clearTimeout(view.rebuildTimer);worker.terminate();
            if(view===cur&&view.rebuilding){view.rebuilding=false;view.rebuilt97=true;view.rec=data.res;kick()}
          };
          worker.postMessage({t:'run',id:1,gen:1,kind:f.k,arg:f.bid,base:B.runtime.getURL('data/'),snap:input,ver:B.runtime.getManifest().version,jobs:[{tag:f.key,job:{k:'boss',bid:f.bid,size,rule,elite:f.elite,noUps:1}}]});
        }).catch(failed);
      }
      return;
    }
    if(local36&&f.k==='boss'&&rawSave()!==local36.raw)return;
    if(!session||session.picker!==pk||session.done||session.cancelled||!fillOpenPicker||rec.stale||(rec.quick&&session.allow315!==rec)||team.length!==size||paused||pureAFK)return;
    const target=f.k==='pair'?f.target:f.k==='world'?(f.capture?'zone:493':'wb'):'zone:'+(session.zone>9000000?9000000+f.bid:PCC.bossZone(f.bid));
    if(f.k==='pair'&&!/^(raid|fete15):[a-z]+$/.test(target))return;
    if(!validEntry411(session)||session.target!==target||!pk.querySelector('#evt-pc')||!pk.querySelector('#evt-search')||pk.querySelectorAll('#evt-team > .slot').length!==size)return;
    // Only auto-replace a full boss lineup after two matching replays.
    if(f.k==='boss'&&!session.manual91){
      const ids=[...pk.querySelectorAll('#evt-team > .slot[data-uid]')].map(el=>el.dataset.uid).filter(Boolean);
      if(ids.length===6){
        if(new Set(ids).size!==6){session.done=true;return}
        if(ids.every(u=>rec.team.some(x=>String(x)===u))){
          session.done=true;session.key=f.key;
          // Checking a lineup that already matches must never take a drag lease.
          session.same466=ids.every((uid,i)=>uid===String(rec.team[i]));
          return;
        }
        const k=duelKey91(f,rec,ids);
        if(session.check91&&session.check91!==k){session.cancelled=true;return}
        const capture=PCC.bossStage('boss|'+f.bid+'|6'+(f.elite?'|e':''),SNAP)?.endsWith(':capture');
        if(capture){
          session.check91=k;session.done=true;session.key=f.key;
          session.message='异色捕捉 · 保留当前队';return;
        }
        if(!session.check91){session.check91=k;startDuel91();return}
        if(!duel91||duel91.key!==k){session.done=true;session.message='未完成对比，保留当前队';return}
        if(!duel91.result&&!duel91.error)return;
        if(Number.isFinite(duel91.result?.plan))session.duel449={team:JSON.stringify(rec.team.map(String)),win:duel91.result.plan};
        if(!duel91.result?.upgrade){
          session.done=true;session.key=f.key;
          session.message=duel91.error?'未完成对比，保留当前队':'保留当前队 · 优势不足';
          return;
        }
      }
    }
    session.done=true;session.running=true;session.key=f.key;
    // A successful drag changes the duel key before or just after the
    // final save. Retire that comparison without erasing its new receipt.
    if(f.k==='boss'&&duel91)stopDuel91();
    const owner=SNAP.seed;
    const valid=()=>{
      if(session!==opening||!validEntry411(session)||!visible(pk)||paused||pureAFK||!PREF.mark)return false;
      const live=fightOf(pk);
      return live?.key===f.key&&SNAP?.seed?.id===owner?.id&&SNAP?.seed?.since===owner?.since;
    };
    fillOpenPicker(pk,target,team,valid,team.map(m=>SP[m.i]?.n||''),PCP.ugOwner(SNAP)).then(message=>{
      if(session!==opening)return;
      if(valid())session.message=message;
      session.running=false;
      kick();
    });
  }
  const skillButton414=pk=>(!HUDMIN&&!compactBoss414()&&cur.f.k==='boss'&&pk.querySelectorAll('#evt-team > .slot[data-uid]').length===6?'<button class="pm-tg" data-movejump94="1">技能方案</button>':'');
  function sameTeam444(pk,size){
    const team=cur.rec?.team;
    if(team?.length!==size)return false;
    const slots=pk.querySelectorAll('#evt-team > .slot');
    return slots.length===size&&team.every((u,i)=>String(u)===slots[i].dataset.uid);
  }
  function pickerHtml412(pk,confirmed=false){
    const s=opening;
    if(s?.picker===pk&&!s.cancelled&&!s.running&&s.key===cur.f.key&&['candy','bloc'].includes(s.target)&&!cur.rec?.quick){
      if(s.message?.startsWith('换队暂停'))return pickerStatus(pk);
      if(!s.details412&&s.message?.startsWith('已核对出战队伍')&&(confirmed||sameTeam444(pk,s.size)))
        return '<div class="pm-r1" role="status">已核对出战队伍 · '+s.size+'/'+s.size+'<button class="pm-tg pm-min" data-pcp-min="1">详情</button></div>';
    }
    if(cur.f.k==='boss'&&!PREF.mark)return chipHtml(pk,!hudExplicit414||HUDMIN);
    if(cur.f.k==='ug'&&lendView440)return chipHtml(pk,HUDMIN);
    const status=pickerStatus(pk);
    if(cur.f.k==='boss'&&(HUDMIN||compactBoss414())){
      if(status.includes('已核对出战队伍')&&!status.includes('<button'))
        return chipHtml(pk,true)+'<span class="pm-confirm" role="status">已核对出战队伍</span>';
      return chipHtml(pk,true)+status;
    }
    return chipHtml(pk,s?.details412?false:HUDMIN)+status;
  }
  function pickerStatus(pk){
    const s=opening;
    if(cur?.rebuildFailed)return '<button type="button" class="pm-tg" data-pcp-resume="retry">配队未完成 · 重新计算</button>';
    if(s?.running&&s.picker===pk)return '<div role="status">正在逐格核对队伍…</div>';
    if(['candy','bloc'].includes(cur?.f.k)&&cur.rec&&!cur.rec.stale&&!cur.rec.quick&&PREF.mark&&
       (!s||s.picker!==pk||s.target!==cur.f.k||s.cancelled||s.key&&s.key!==cur.f.key||s.done||!validEntry411(s))&&
       (!sameTeam444(pk,cur.f.k==='candy'?6:10)||s?.picker===pk&&s.receipt456&&!s.receipt456.confirmed)){
      const msg=s?.picker===pk&&s.target===cur.f.k&&!s.cancelled&&s.message;
      return '<span role="status">'+esc(msg||'自动换队已暂停')+'</span> <button type="button" class="pm-tg" data-pcp-resume="factory">继续换队</button>';
    }
    if(!s||s.viewOnly440||s.picker!==pk||!cur?.rec||s.key&&s.key!==cur.f.key)return '';
    if(s.same466&&!s.cancelled&&cur.f.k==='boss'&&!cur.rec.stale&&!cur.rec.quick&&sameTeam444(pk,6)){
      const saved=saveObject?.eventTeams?.[s.target];
      if(saved?.length===6&&saveApplied===saveSequence&&PCP.ugOwner(saveSnapshot)===PCP.ugOwner(SNAP)&&
         cur.rec.team.every((u,i)=>String(saved[i])===String(u))&&rawSave()===saveRaw)
        return '<span role="status">已核对出战队伍 · 未开战</span>';
    }
    const msg=s.message&&!s.cancelled?'<span role="status">'+esc(s.message)+'</span> ':'';
    if(!s.done&&!s.cancelled||cur.rec.stale||cur.rec.quick)return msg;
    const slots=[...pk.querySelectorAll('#evt-team > .slot')];
    if(slots.length!==cur.rec.team.length||slots.every((el,i)=>el.dataset.uid===String(cur.rec.team[i])))return msg;
    return msg+'<button type="button" class="pm-tg" data-pcp-resume="1">'+(s.check91&&!s.manual91?'换成推荐队':'继续换队')+'</button>';
  }
  // 0.4.13：省电值守开着时，选队弹窗里给出明确提示，并可以直接关掉省电值守
  let AFKN=null;function afkNotice(pk){try{if(!pk){if(AFKN){AFKN.remove();AFKN=null}return}if(AFKN&&AFKN.isConnected)return;AFKN=document.createElement('div');AFKN.setAttribute('data-pcp','afknotice');AFKN.style.cssText='position:fixed;left:50%;transform:translateX(-50%);top:6px;z-index:2147483645;max-width:calc(100vw - 16px);padding:6px 10px;border-radius:10px;background:#3a2a08;color:#ffe08a;border:2px solid #ffcb05;font:700 12px/1.4 sans-serif;text-align:center;box-shadow:0 2px 10px #000a';AFKN.innerHTML='现在在省电值守模式，要推荐队伍的话得先关掉。<button type="button" data-pcp="afkoff" style="margin-left:6px;padding:2px 8px;border-radius:8px;border:1px solid #ffcb05;background:#ffcb05;color:#222;font:700 12px sans-serif">关掉省电值守</button>';AFKN.querySelector('button').addEventListener('click',e=>{e.preventDefault();e.stopPropagation();const ab=document.querySelector('[data-pcp=afk]');if(pureAFK&&ab)ab.click();afkNotice(null);try{kick()}catch(_){}},true);document.documentElement.appendChild(AFKN)}catch(_){}}
  const covered413=()=>!!document.getElementById('modal-root')?.classList.contains('open');
  // The backdrop can outlive the native dialog. Keep a single visibility
  // check for marks, async completions and the automatic picker's guards.
  function visible(pk){
    if(!pk?.isConnected||!pk.classList.contains('open')||pk.hidden||document.hidden||covered413())return false;
    const dialog=pk.querySelector('.evt-pick')||pk;
    const team=dialog.querySelector('#evt-team');
    // A transition can leave the outer dialog mounted after its slots
    // disappear. Do not restore the old chip on an empty backdrop.
    if(!team||team.hidden||dialog.hidden||team.closest('[aria-hidden="true"],[inert]'))return false;
    if(opening?.picker===pk&&opening.boss414&&team.querySelectorAll(':scope > .slot').length!==6)return false;
    return dialog.getClientRects().length>0&&getComputedStyle(dialog).visibility!=='hidden';
  }
  function showPicker420(f){
    return PREF.mark||f?.k==='boss'&&PREF.bossTip;
  }
  // A user gesture or tab switch revokes permission to fill. Recover
  // odds only for the same picker, owner, day and battle.
  function preview414(pk){
    const s=opening;
    return !!(s?.cancelled&&s.picker===pk&&s.boss414&&s.day===PCP.ugDate()&&
      (!s.owner||s.owner===PCP.ugOwner(saveSnapshot))&&
      (!s.screen||s.screen.isConnected&&s.screen.classList.contains('active')));
  }
  function clearMarks(){stopFriend472();clearPress416();local36=null;resetWait35();stop161();stopLend440();stopDuel91();cur?.rebuildWorker?.terminate();clearTimeout(cur?.rebuildTimer);clearTimeout(perfT);try{afkNotice(null)}catch(_){}for(const k of Object.keys(ASKED))forget97(k);if(raf){cancelAnimationFrame(raf);raf=0}clearTimeout(tipT);lastOpen=false;if(cur)forget97(cur.f.key);cur=null;sig='';teamSig=null;setChip(null);pool.forEach(d=>d.style.display='none');hideTip();tipKey='';try{btn.style.bottom='90px'}catch(_){}}
  function defer447(pk){
    return Date.now()<PERF.until&&!(manualBoss20(pk)&&!opening.settled447&&validEntry411(opening));
  }
  function frame(){raf=0;const pk=PKEL;if(press416?.pk===pk&&visible(pk))return;if(filling412(pk)&&!pureAFK&&!paused){progress412(pk);return}if(pureAFK||paused){afkNotice(pureAFK&&visible(pk)?pk:null);return}afkNotice(null);if(defer447(pk)&&pk&&pk.isConnected&&pk.classList.contains('open')){clearTimeout(perfT);perfT=setTimeout(kick,Math.max(2000,PERF.until-Date.now()+50));return}if(!visible(pk)){clearMarks();return}if(defer447(pk)){clearTimeout(perfT);perfT=setTimeout(kick,Math.max(50,PERF.until-Date.now()+50));return}if(!lastOpen){lastOpen=true;offerSave('pick',false);DIRTY=true}if(DIRTY){ensure().then(kick);return}
    // The underground batch has already checked the plan and owns this
    // picker. Its own progress line stays visible on the native screen.
    if(ugPinned8&&!ugPinned8.prepared&&pk.querySelector('#evt-pick-head .ug-leg')&&document.querySelector('#screen-underground.active')){
      if(chip||cur)clearMarks();
      return;
    }
    const f=fightOf(pk),s=f?f.key:'';
    if(f?.k==='ug'&&saveApplied!==saveSequence&&cur?.f?.k==='ug'&&cur.f.b===f.b&&
       cur.f.bay===f.bay&&cur.f.roster?.day===PCP.ugDate()&&!conflict103())return;
    if(friendLane472(pk,f))return;
    // A save refresh may briefly leave no usable snapshot. Do not turn a
    // just-verified edit back into a new request or discard the last roster.
    if(f?.waiting&&f.k==='boss'&&manualBoss20(pk)&&opening.done&&opening.boss414?.rec&&
       cur?.f?.bid===f.bid&&opening.key===cur.f.key&&validEntry411(opening)){
      syncBoss35(pk,f);
      return;
    }
    if(preview414(pk)){
      const last=opening.boss414;
      if(!showPicker420(f)||!snapshot20()||last.key!==s||f?.k!=='boss'){clearMarks();return}
      // A tablet can lose focus before the first answer. Read the reply
      // for this exact battle only. Never re-enter preparePicker here.
      const rec=last.rec||recOf(f);
      if(rec&&!rec.stale)last.rec=rec;
      cur={f,rec};sig=s;
      if(!rec)askPlan(f);
      setChip(pickerHtml412(pk)+skillButton414(pk));paint(pk);opening.painted20=!!last.rec;
      return;
    }
    syncBoss35(pk,f);if(s!==sig){
      if(f?.k==='ug')SNAP=saveApplied===saveSequence?saveSnapshot:null;
      const same=cur&&cur.f.key===s;
      if(cur&&!same){forget97(cur.f.key);clearTimeout(cur.rebuildTimer);cur.rebuildWorker?.terminate()}
      if(!(same&&(cur.rebuilding||cur.rebuildFailed||cur.rebuilt97||f?.k==='candy'&&opening?.candy315&&opening.key===s&&!opening.cancelled))){
        const saved=f?.k==='boss'&&manualBoss20(pk)&&opening.done&&opening.boss414?.key===s&&
          opening.key===s&&validEntry411(opening)?opening.boss414.rec:null;
        cur=f?{f,rec:saved||recOf(f)}:null;
      }
      sig=s;hideTip();tipKey='';teamSig=null}
    if(f?.k==='world'&&cur&&!opening?.running&&(!cur.rec||cur.rec.team.some(u=>f.locked.has(String(u))))){cur.f=f;cur.rec=recOf(f)}
    if(f?.k==='pair'&&cur&&!opening?.running&&cur.rec?.team.some(u=>f.locked.has(String(u))))cur.rec=recOf(f);
    if(cur?.f.k==='ug'&&PREF.mark&&!ugPinned8){
      solve161(pk);
      let base=cur.rec;
      if(!base&&cur.f.roster?.current&&cur.f.roster.canPick(cur.f.b,cur.f.bay)){
        const locked=locks161(pk),two=cur.f.roster.available(cur.f.bay).filter(m=>!locked.has(String(m.u)));
        if(two.length===2&&PCC.teamLegal(two,PCC.BOSSRULE.ug))base={team:[two[0].u,two[1].u,null],vacant472:true};
      }
      if(friendLane472(pk,cur.f,base))return;
      // The automatic picker needs the owned comparison first. The manual
      // preview would otherwise start the same loan job while it is pending.
      if(!base&&task161&&!task161.failed&&opening?.picker===pk&&opening.manual20&&!opening.cancelled)stopLend440(false);
      else solveLend440(pk);
    }
    else {stop161();stopLend440()}
    if(duel91&&(!cur?.rec||!PREF.mark||!SNAP||duel91.key!==duelKey91(cur.f,cur.rec,[...pk.querySelectorAll('#evt-team .slot[data-uid]')].map(e=>String(e.dataset.uid))))){
      stopDuel91();
      if(opening?.check91)opening.message='';
    }
    if(cur&&PREF.mark&&!(ugPinned8&&cur.f.k==='ug'))preparePicker(pk);
    if(filling412(pk)){progress412(pk);return}
    if(cur?.rec&&ASKED[cur.f.key]&&!ASKED[cur.f.key].free)forget97(cur.f.key);
    if(!cur||!showPicker420(cur.f)){
      clearTimeout(tipT);hideTip();setChip(null);pool.forEach(d=>d.style.display='none');return;
    }
    if(cur.f.k!=='pair'&&cur.f.k!=='ug'&&!cur.rec&&!cur.rebuilding&&!cur.rebuildFailed)askPlan(cur.f);
    setChip(pickerHtml412(pk)+skillButton414(pk));paint(pk);
    // During a save preserve the last confirmed result. Before the first
    // response the identity alone is enough to recover a read-only view.
    if(opening?.picker===pk&&!opening.cancelled&&cur.f.k==='boss'&&!cur.f.waiting&&!cur.rebuilding){
      if(opening.boss414?.key!==s)opening.boss414={key:s,rec:null};
      if(cur.rec&&!cur.rec.stale)opening.boss414.rec=cur.rec;
    }
    if(manualBoss20(pk)&&opening.done&&!opening.running)opening.settled447=true;
    if(economy110&&manualBoss20(pk)&&opening.done&&!opening.running&&cur?.rec&&!cur.f.waiting&&!cur.rebuilding)
      opening.painted20=true;
    if(!PREF.mark){clearTimeout(tipT);hideTip();return}
    if(cur.f.k==='boss'){const ts=[...pk.querySelectorAll('#evt-team .slot[data-uid]')].map(e=>e.dataset.uid).join(',');if(ts!==teamSig){teamSig=ts;clearTimeout(tipT);tipT=setTimeout(()=>bossTip(pk),900)}}placeTip(pk)}
  let pkTimer494=0;
  function stopPkTimer494(){if(pkTimer494){clearInterval(pkTimer494);pkTimer494=0}}
  function syncPkTimer494(){
    const on=!dead()&&!paused&&!pureAFK&&!document.hidden&&!!PKEL?.isConnected&&PKEL.classList.contains('open');
    if(on){
      if(!pkTimer494)pkTimer494=hudInterval(()=>{
        if(dead()||paused||pureAFK||document.hidden){stopPkTimer494();return}
        bindPk();
        if(!PKEL?.isConnected||!PKEL.classList.contains('open')){stopPkTimer494();return}
        if(visible(PKEL))kick();
      },5000);
    }else stopPkTimer494();
  }
  function hidePicker413(){
    stopPkTimer494();
    if(opening?.picker===PKEL&&opening.running)opening.cancelled=true;
    const refresh=lastOpen&&['candy','bloc'].includes(cur?.f.k);
    if(lastOpen||cur||chip||AFKN||tipEl)clearMarks();
    if(refresh)window.dispatchEvent(new CustomEvent('pcp-picker-end414'));
    if(opening)opening.painted20=false;
  }
  // Native event cards ([data-evt-edit]) and a newly mounted dialog may
  // have no recorded zone edit. A visible boss and all six slots are enough
  // to show odds, never to authorize a drag, a retry of a drag, or a battle.
  function previewNative440(pk){
    if(opening||paused||pureAFK||dead()||conflict103()||!visible(pk)||!snapshot20()||
       !pk.querySelector('#evt-pick-head .evt-leg img[data-id]')||pk.querySelectorAll('#evt-team > .slot').length!==6)return;
    const f=fightOf(pk),owner=PCP.ugOwner(SNAP);
    if(f?.k!=='boss'||f.waiting||!owner)return;
    opening={picker:pk,size:6,cancelled:true,viewOnly440:true,owner,day:PCP.ugDate(),boss414:{key:f.key,rec:null}};
  }
  // A replacement editor or a manual takeover can display the last
  // recommendation in economy mode. Only a fresh trusted click can fill it.
  function previewFactory456(pk){
    const s=opening;
    if(s&&(!s.cancelled||s.picker!==pk||!['candy','bloc'].includes(s.target)))return false;
    if(paused||pureAFK||dead()||conflict103()||!snapshot20())return false;
    const kind=factoryKind456(pk.querySelector('#evt-pick-head')),size=kind==='candy'?6:10;
    if(!kind||!factoryEditor456(pk,kind,size))return false;
    const owner=PCP.ugOwner(saveSnapshot);
    if(!owner||s&&(s.target!==kind||s.day!==PCP.ugDate()||s.owner&&s.owner!==owner))return false;
    if(!s)opening={target:kind,picker:pk,size,cancelled:true,owner,day:PCP.ugDate()};
    return true;
  }
  const kick=()=>{
    if(!PKEL?.classList.contains('open')||!PKEL.isConnected||PKEL.hidden||covered413()){hidePicker413();return}
    if(pureAFK||paused){stopPkTimer494();afkNotice(pureAFK&&visible(PKEL)?PKEL:null);return}
    syncPkTimer494();
    if(!opening)previewNative440(PKEL);
    if(opening?.viewOnly440&&!preview414(PKEL)){clearMarks();return}
    if(filling412(PKEL)&&!pureAFK&&!paused)return;
    if(economy110&&(opening?.painted20||!manualBoss20(PKEL)&&!preview414(PKEL)&&!previewFactory456(PKEL)))return;
    if(!visible(PKEL)){clearMarks();return}
    if(defer447(PKEL)){clearTimeout(perfT);perfT=setTimeout(kick,PERF.until-Date.now()+50);return}
    if(!raf)raf=requestAnimationFrame(frame);
  };
  const pkObs=new NativeObserver(records=>{
    const layout=records.some(r=>r.target===PKEL||r.target.classList?.contains('evt-pick')||r.target.id==='evt-team'&&r.type==='attributes');
    // Native screens may replace the entire heading or slot row. The
    // mutation then belongs to its parent, outside the observed section.
    const teamChange=opening?.boss414&&records.some(r=>r.target.closest?.('#evt-team,#evt-pick-head')||
      r.type==='childList'&&!r.target.closest?.('#evt-pc')&&[...r.addedNodes,...r.removedNodes].some(n=>
        n.id==='evt-team'||n.id==='evt-pick-head'||n.firstElementChild&&n.querySelector?.('#evt-team,#evt-pick-head')));
    if(teamChange)opening.painted20=false;
    if((layout||teamChange)&&!visible(PKEL)){
      if(!PKEL?.classList.contains('open'))opening=null;
      hidePicker413();return;
    }
    if(filling412(PKEL)&&PKEL?.classList.contains('open')){
      if(records.some(r=>r.target.id==='evt-team'||r.target.parentElement?.id==='evt-team'||[...r.addedNodes].some(n=>n.id==='evt-team')))progress412(PKEL);
      return;
    }
    if(layout||teamChange){kick();return}
    if(cur?.f.k==='ug'&&records.some(r=>r.target.closest?.('#evt-pc,#evt-pick-head,#evt-lend,#evt-seg,#evt-lendline,#evt-go'))){kick();return}
    if(records.every(r=>r.target!==PKEL&&!r.target.closest?.('#evt-team')&&
        ![...r.addedNodes,...r.removedNodes].some(n=>n.id==='evt-team'||n.querySelector?.('#evt-team'))))return;
    if(opening?.picker&&!opening.picker.classList.contains('open'))opening=null;kick()});
  // The picker lives outside #modal-root. The game may keep it open
  // beneath a profile or candy modal, including in economy mode.
  let modal413=null;
  const parentObs=new NativeObserver(records=>{
    if(!PKEL){
      if(records.some(r=>[...r.addedNodes].some(n=>n.id==='evt-pick')))bindPk();
      return;
    }
    if(!PKEL.isConnected){
      if(opening?.picker||!['candy','bloc'].includes(opening?.target))opening=null;
      clearMarks();bindPk();return;
    }
    if(roomPicker414&&records.some(r=>r.target===document.documentElement)){
      watchWake440();placeChip440();
    }
    if(chip&&(!chip.isConnected||!css.isConnected)&&PKEL?.classList.contains('open')){
      if(opening)opening.painted20=false;
      kick();return;
    }
    const replaced=modal413!==document.getElementById('modal-root');
    if(replaced)watchParent413();
    if(!PKEL?.classList.contains('open')||!replaced&&!records.some(r=>r.type==='attributes'))return;
    if(!visible(PKEL))hidePicker413();else kick();
  });
  function watchParent413(){
    parentObs.disconnect();
    parentObs.observe(document.documentElement,{childList:true});
    parentObs.observe(layer,{childList:true});
    for(let node=PKEL?.parentElement;node&&node!==document.documentElement;node=node.parentElement){
      parentObs.observe(node,{childList:true,attributes:true,attributeFilter:['class','hidden','style','aria-hidden','inert']});
    }
    modal413=document.getElementById('modal-root');
    if(modal413)parentObs.observe(modal413,{attributes:true,attributeFilter:['class']});
  }
  function settled440(event){
    if(chip&&cur?.f.k==='boss'&&event.target.classList.contains('evt-pick')&&visible(PKEL))paint(PKEL);
  }
  const bindPk=()=>{
    const el=document.getElementById('evt-pick');
    if(el&&el===PKEL)return;
    if(PKEL!==el){
      stopPkTimer494();clearMarks();pkObs.disconnect();parentObs.disconnect();
      PKEL?.removeEventListener('scroll',kick,true);
      PKEL?.removeEventListener('animationend',settled440);
      PKEL?.removeEventListener('animationcancel',settled440);PKEL=el;
    }
    if(!el){
      if(document.body)parentObs.observe(document.body,{childList:true});
      return;
    }
    pkObs.observe(el,{attributes:true,childList:true,subtree:true,attributeFilter:['class','style','hidden','data-uid','aria-hidden','inert','data-id','disabled','aria-disabled']});
    el.addEventListener('scroll',kick,{capture:true,passive:true});
    el.addEventListener('animationend',settled440);
    el.addEventListener('animationcancel',settled440);
    watchParent413();kick();
  };
  onWin('resize',()=>{
    if(!PKEL?.classList.contains('open'))return;
    if(opening)opening.painted20=false;
    kick();
  });
  onVis(()=>{
    if(dead()){stopPkTimer494();pkObs.disconnect();parentObs.disconnect();return}
    if(document.hidden){
      stopPkTimer494();
      visit447=null;
      if(opening?.boss414&&opening.picker===PKEL)opening.cancelled=true;
      else opening=null;
      if(lastOpen||cur||chip||AFKN||tipEl)hidePicker413();
    }else{
      if(!PKEL||!PKEL.isConnected)bindPk();
      if(PKEL?.isConnected&&PKEL.classList.contains('open')||lastOpen||opening||chip)kick();
    }
  },{onDead:true});
  document.addEventListener('click',()=>{if(Date.now()<PERF.until&&PKEL&&PKEL.isConnected&&PKEL.classList.contains('open'))return;if(lastOpen&&!visible(PKEL)){stopPkTimer494();clearMarks()}else if(!PKEL||!PKEL.isConnected)bindPk();else if(visible(PKEL))kick()},true);
  onWin('pcp-interrupt200',()=>{stopPkTimer494();visit447=null;if(opening)opening.cancelled=true;clearMarks()});
  onWin('pcp-pause',()=>{if(paused){stopPkTimer494();raf=0;clearMarks()}else if(PKEL?.isConnected&&PKEL.classList.contains('open'))kick()});
  window.addEventListener('pcp-save-ready',()=>{
    // A save may still be in flight on tab restore. Retry only on the
    // completed read; do not poll or restart automatic team selection.
    if(lastOpen&&cur||!chip&&opening?.boss414&&preview414(PKEL)||!opening&&PKEL?.classList.contains('open'))kick();
  });
  bindPk();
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
      arRawObj={adv:S.adv,roam:S.roam,team:S.team,mega:S.mega,trainer:S.trainer,stats:S.stats,wildN:S.wildN,dex:S.dex,mons:S.mons,mz:S.mz,eventTeams:S.eventTeams,ugLend440:S.fl?PCP.ugLendSave440(S.fl):null,_fresh:true};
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
  setTimeout(()=>{paintBtn()},2600);MEMSUB.push(c=>{if(c.pcpSnap)paintBtn()});
  onWin('message',async e=>{if((e.origin!==ORG&&e.origin!==ORG2)||!e.data||e.data.pcp!=='reset')return;const r=await doResetManual();try{e.source&&e.source.postMessage({pcp:'resetst',ok:r.ok,msg:r.msg},'*')}catch(_){}});
  // ---- 主线推荐队伍「一键换队」（pcp:'set-team'）----
  // 只走游戏自己的「队伍」编辑界面 DOM（#tabs [data-screen="team"]、#team-slots、#pc-search、#pc-grid .pc-cell），
  // 绝不直接写 localStorage 存档，绝不调游戏内部私有函数；只有主人点按钮才触发，每点一次只执行一遍。
  pilotTeam7=async (team,p,lead)=>{
    if(!checkPilot?.(p))return {ok:false,msg:'状态变化'};
    const r=await doSetTeam(team.map(x=>x.u),team.map(x=>x.i),team.map(x=>String(x.i)),()=>{},
      {levels:team.map(x=>x.l),ranks:team.map(x=>x.r),pilot:p,lead});
    if(r.ok&&checkPilot?.(p))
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
  mapActions.restore224=async(j,guard)=>{
    const mons=new Map((readFullSaveForTeam()?.mons||[]).map(m=>[String(m.uid),m.id]));
    if(!guard()||j.uids.some(u=>!mons.has(u)))return {ok:false,msg:'主队成员已变化，请重新配队'};
    return doSetTeam(j.uids,j.uids.map(u=>mons.get(u)),[],()=>{},{owner219:j.owner,roamGuard222:guard});
  };
  let setTeamBusy=false,setTeamDragSeq=0;
  // The precomputed one-lead/five-passenger ranking is also used by the planner.
  // Only a trusted tap may edit the lineup or enable the native favourite flag.
  function mountCarry503(){
    const screen=document.querySelector('#screen-team.active'),head=screen?.querySelector('.team-panel .map-head');
    const sum=head?.querySelector('#team-sum');
    if(!sum||head.querySelector('[data-pcp="lead503"]')||paused||pureAFK||dead())return;
    const button=document.createElement('button'),info=document.createElement('div');
    button.type='button';button.dataset.pcp='lead503';button.textContent='补车头';
    button.title='巨人洞窟 · 选当前可用的满培养异色车头并收藏，保留后五位顺序';
    button.setAttribute('aria-label',button.title);
    info.dataset.pcp='lead503-note';info.hidden=true;info.setAttribute('role','status');
    if(!document.getElementById('pcp-lead503')){
      const css=document.createElement('style');css.id='pcp-lead503';
      css.textContent=`
        #screen-team .team-panel:has([data-pcp=lead503]){container-type:inline-size}
        #screen-team .team-panel .map-head:has([data-pcp=lead503]){display:flex;flex-wrap:wrap;align-items:center;gap:5px 8px;padding:8px 10px}
        #screen-team .team-panel .map-head:has([data-pcp=lead503])>h2{margin:0}
        #screen-team .team-panel #team-sets{margin-left:0}
        #screen-team .team-panel #team-sum{display:flex;align-items:center;gap:7px;white-space:nowrap;margin-left:auto;flex:0 0 auto}
        #screen-team .team-panel #team-sum .team-avg{font-size:12px}
        #screen-team [data-pcp=lead503]{border:1px solid #ffffff78;background:#123e83;color:#fff;font:bold 13px/1.2 system-ui;padding:7px 11px;min-height:34px;border-radius:9px;touch-action:manipulation}
        #screen-team [data-pcp=lead503]:disabled{opacity:.7}
        #screen-team [data-pcp=lead503-note]{padding:6px 10px;font:13px/1.4 system-ui;color:var(--text,#fff)}
        @container (max-width:485px){
          #screen-team .team-panel #team-sets{order:5;flex:1 0 100%;width:100%;justify-content:center;max-width:100%}
          #screen-team .team-panel #team-sets>button{min-width:0;flex:1;padding:0 3px}
        }
        @container (max-width:320px){
          #screen-team .team-panel .map-head:has([data-pcp=lead503])>img{display:none}
          #screen-team .team-panel .map-head:has([data-pcp=lead503])>h2{font-size:15px}
          #screen-team .team-panel #team-sum{gap:4px}
          #screen-team [data-pcp=lead503]{padding-inline:7px}
        }`;
      document.head.append(css);
    }
    screen.querySelector('[data-pcp="lead503-note"]')?.remove();
    sum.append(button);head.after(info);
    let timer=0;
    const note=text=>{
      info.textContent=text;info.hidden=!text;clearTimeout(timer);
      if(text)timer=setTimeout(()=>{info.hidden=true},6000);
    };
    button.onclick=async event=>{
      if(!event.isTrusted||button.disabled||setTeamBusy||busy)return;
      const raw=readFullSaveForTeam(),s=raw&&PCP.slim(raw),owner=PCP.ugOwner(s);
      const active=()=>!!owner&&button.isConnected&&!dead()&&!document.hidden&&!paused&&!pureAFK&&
        screen.classList.contains('active')&&!conflict103()&&!document.querySelector('#evt-pick.open')&&
        !window.__pcpAutoResetState?.()?.on&&!window.__pcpFlow108?.blocked();
      const safe=live=>active()&&live&&PCP.ugOwner({seed:live.trainer})===owner&&
        !setTeamBlockWhy(live.adv)&&!PCP.wildShinyEnemy(live.adv);
      if(!safe(raw)||document.querySelector('#modal-root.open'))return note('请先结束当前操作，再补车头');
      const pick=PCGIANT.carry503(s);
      if(!pick)return note(s.story?.unlocked<83?'巨人洞窟尚未解锁':'需五名可用乘客和榜上空闲的满培养异色车头');
      const sp=window.__pcpSP?.sp;
      const {team}=pick,m=team[0],ids=team.map(x=>String(x.u)),name=sp?.[m.i]?.n||'车头';
      const check=live=>safe(live)&&live.team?.length===6&&live.team.every((u,j)=>String(u)===ids[j]);
      const status='第 '+pick.index+' 名 · '+name+' 已到首位';
      button.disabled=true;button.textContent='选队中';
      try{
        const r=await doSetTeam(team.map(x=>x.u),team.map(x=>x.i),team.map(x=>sp?.[x.i]?.n||String(x.i)),note,
          {levels:team.map(x=>x.l),ranks:team.map(x=>x.r),owner219:owner,owner164:owner,valid164:active,
            lead:{carry:m.i,giant503:true,until:Date.now()+15000}});
        if(!r.ok)return note(r.msg);
        const saved=readFullSaveForTeam();
        if(!check(saved))return note('队伍状态已变，请核对首位');
        const member=saved.mons.find(x=>String(x.uid)===ids[0]);
        if(!member||member.id!==m.i)return note('车头待核对');
        if(member.fav)return note(status+' · 已收藏');
        // Open only the verified lead's own card. Never toggle an existing star off.
        const slot=screen.querySelector('#team-slots > .slot.filled');
        if(slot?.dataset.uid!==ids[0]||document.querySelector('#modal-root.open'))return note(status+' · 收藏未核实');
        let interrupted=false;
        const manual=e=>{if(e.isTrusted)interrupted=true};
        document.addEventListener('pointerdown',manual,true);
        document.addEventListener('keydown',manual,true);
        try{
          slot.click();
          await waitSel(['#modal-root.open .mon-card .dc-fav'],460);
        }finally{
          document.removeEventListener('pointerdown',manual,true);
          document.removeEventListener('keydown',manual,true);
        }
        if(interrupted)return note(status+' · 已手动接管');
        const card=document.querySelector('#modal-root.open .mon-card'),star=card?.querySelector('.dc-fav');
        const uid=card&&(card.dataset.uid||careUid(card));
        if(!star||String(uid)!==ids[0]||!check(readFullSaveForTeam()))return note(status+' · 请核对收藏');
        if(!star.disabled&&star.getAttribute('aria-pressed')==='false')star.click();
        const receipt=readFullSaveForTeam();
        const ok=check(receipt)&&receipt.mons.some(x=>String(x.uid)===ids[0]&&x.id===m.i&&x.fav);
        if(ok&&card.isConnected)card.querySelector('.dc-x')?.click();
        note(status+(ok?' · 已收藏':' · 收藏未核实'));
      }catch(_){note('换队中断，请核对首位和收藏')}
      finally{button.disabled=false;button.textContent='补车头'}
    };
  }
  watchScreen('screen-team',mountCarry503,'#team-sum');

  // A picker can save synchronously before the worker finishes decoding
  // unrelated inventory. Match the whole native row, including its order.
  function savedSlots440(picker,saved){
    if(!Array.isArray(saved))return false;
    const slots=picker.querySelectorAll('#evt-team > .slot');
    if(slots.length!==3||saved.length>slots.length)return false;
    let count=0;
    for(const slot of slots){
      const uid=slot.dataset.uid;
      if(!uid)continue;
      if(saved[count]==null||String(saved[count++])!==uid)return false;
    }
    return count===saved.length&&count>0;
  }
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
  async function setTeamDrag(srcEl,dstEl,check,step,zoneReceipt){
    if(!srcEl||!dstEl||!srcEl.isConnected||!dstEl.isConnected)return false;
    if(!check)try{window.scrollTo(0,0);const sc=document.querySelector('#screen-team.active');if(sc)sc.scrollTop=0}catch(_){}
    // Event slots are synchronous. Yield after each native receipt, never
    // in the middle of an active pointer gesture. Story team timing is separate.
    const event=Number.isInteger(step);
    if(!event)await sleep(24);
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
    if(!event)await sleep(12);
    if(!event)document.dispatchEvent(mk('pointermove',sx+(dx>=sx?8:-8),sy+(dy>=sy?8:-8),1));
    if(!event)await sleep(16);
    document.dispatchEvent(mk('pointermove',dx,dy,1));
    if(!event)await sleep(20);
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
    // Confirm the changed slot in the caller instead of delaying every successful drag.
    if(event){
      const accepted=dstEl.dataset.uid&&dstEl.dataset.uid===srcEl.dataset.uid;
      // A zone picker can replace the entire row synchronously. Yield to input
      // once the live slot confirms this UID. Keep the fallback for late renders.
      await sleep(step>0&&zoneReceipt?.()?0:accepted?(step===0?24:6):(step===0?70:12));
    }
    else if(!check)await sleep(100);
    return true;
  }
  function setTeamReadSlots(){
    return [...document.querySelectorAll('#team-slots > .slot')].map(el=>el.dataset&&el.dataset.uid?String(el.dataset.uid):null);
  }
  async function setTeamSetSearch(val,eventSearch){
    const inp=eventSearch||document.querySelector('#screen-team.active #pc-search')||document.querySelector('#pc-search');
    if(!inp?.isConnected)return false;
    if(inp.value!==val){
      inp.value=val;
      inp.dispatchEvent(new Event('input',{bubbles:true}));
    }
    return true;
  }
  async function setTeamFindCell(uid,spId,name,eventSearch,check){
    const q=eventSearch||document.querySelector('#screen-team.active #pc-search');
    const parent=eventSearch?document.querySelector('#evt-pick.open #evt-pc'):document.querySelector('#screen-team.active #pc-grid');
    if(!q||!parent||parent.hidden)return null;
    const sel='.pc-cell[data-uid="'+CSS.escape(String(uid))+'"]';
    const find=()=>{
      check?.();
      const tile=parent.querySelector(sel);
      return tile?.isConnected&&tile.getClientRects().length?tile:null;
    };
    const direct=find();if(direct)return direct;
    // A visible UID wins. Search the dex number once, and only retry by
    // localized name when that number actually failed on the native grid.
    let number=spId;
    if(eventSearch&&+spId>999){
      const data=await loadDataOnce('species').catch(()=>null);
      number=data?.sp?.[spId]?.b;
    }
    for(const query of new Set([number,name].filter(Boolean).map(String))){
      check?.();
      if(!parent.isConnected||!q.isConnected||!await setTeamSetSearch(query,eventSearch))return null;
      const match=find();if(match)return match;
      const tile=await new Promise((resolve,reject)=>{
        let timer,observer;
        const finish=(tile,error)=>{
          clearTimeout(timer);observer?.disconnect();
          if(error)reject(error);else resolve(tile);
        };
        const ready=()=>{try{
          if(!parent.isConnected||!q.isConnected||q.value!==query)return finish(null);
          const tile=find();if(tile)finish(tile);
        }catch(error){finish(null,error)}};
        observer=new NativeObserver(ready);
        observer.observe(parent,{childList:true,subtree:true,attributes:true,attributeFilter:['data-uid','class']});
        timer=setTimeout(()=>finish(null),eventSearch?800:1200);ready();
      });
      if(tile)return tile;
      if(!q.isConnected||q.value!==query||!parent.isConnected)return null;
    }
    return null;
  }
  async function runSetTeam(uids,ids,names,sayProg,ctx){
    // The second, older adventure-party entry must have the same roaming
    // snapshot, shiny and opt-in guards as the boss-detail entry.
    if(ctx.from==='story'&&/^roam\d+$/.test(ctx.tid||'')){
      const bid=Number(ctx.tid.slice(4));
      if(PCP.roamTarget222(saveSnapshot,bid))return runSetTeam(uids,ids,names,sayProg,{...ctx,from:'boss',bid,title:ctx.label,cat:'游走传说',teamTarget:'roam',teamKey:'roam:'+bid,size:6});
      if(ctx.follow222)return {ok:false,msg:'游走目标已经结束，请重新打开配队'};
    }
    if(ctx.from!=='boss'&&ctx.teamTarget!=='event')return doSetTeam(uids,ids,names,sayProg,ctx);
    if(ctx.from==='boss'&&['游走传说','传说首领'].includes(ctx.cat)&&PCP.roamTarget222(saveSnapshot,ctx.bid)){
      const {roamOwner222,roamRead222,roamStart222,roamStop222,routeFree106,closePanel}=mapActions.roam224;
      const S=readFullSaveForTeam();
      if(!ctx.owner219||roamOwner222(S)!==ctx.owner219||!PCP.roamTarget222(S,ctx.bid)||ctx.auto||ctx.force||
          !Number.isSafeInteger(ctx.bid)||ctx.size!==6||!Array.isArray(uids)||uids.length!==6||
          !((ctx.teamTarget==='roam'&&ctx.teamKey==='roam:'+ctx.bid)||(ctx.teamTarget==='event'&&ctx.teamKey==='zone:'+PCC.bossZone(ctx.bid))))
        return {ok:false,msg:'游走目标或账号已变化，请重新打开配队'};
      if(PCP.wildShinyEnemy(S.adv)||wildDomGuard207(saveSnapshot?.rst))return {ok:false,msg:'正在遭遇野生异色，暂不换队'};
      if(ctx.follow222===true&&(window.__pcpAutoResetState?.()?.on||!routeFree106()||window.__pcpStoneTravel105?.()))
        return {ok:false,msg:'请先停止当前自动重置／狙击，避免互相抢图'};
      roamStop222('正在更换游走主队');
      const guard222=()=>{const live=roamRead222();return !!live&&roamOwner222(live)===ctx.owner219&&!!PCP.roamTarget222(live,ctx.bid)&&!PCP.wildShinyEnemy(live.adv)};
      const result=await doSetTeam(uids,ids,names,sayProg,{...ctx,roamGuard222:guard222});
      if(!result.ok)return result;
      document.querySelector('#tabs [data-screen="adventure"]:not(.locked)')?.click();
      if(ctx.follow222===true){
        if(!roamStart222(ctx,uids.map(String)))return {ok:false,msg:'主队已换，游走状态未确认，未启动追踪'};
        closePanel();
        return {ok:true,msg:'六只主队已核对，开始追踪游走目标'};
      }
      return {ok:true,msg:'已核对冒险主队六只及出战顺序'};
    }
    if(ctx.teamTarget==='roam')return {ok:false,msg:'游走目标已经结束，请重新打开配队'};
    const target=ctx.teamKey;
    const league=ctx.from==='league'&&ctx.teamTarget==='event'&&['kanto','johto','hoenn','sinnoh','unova','kalos'].includes(ctx.region)&&target==='league:'+ctx.region&&ctx.size===6;
    const expected=ctx.cat==='宝可方块首领'?'bloc':ctx.cat==='章节超级团体战'?'zone:'+(9000000+ctx.bid):['传说首领','传说超级团体战'].includes(ctx.cat)?'zone:'+PCC.bossZone(ctx.bid):null;
    if(!league&&(!expected||target!==expected||ctx.from!=='boss'||ctx.teamTarget!=='event'||ctx.auto||ctx.force||!Number.isSafeInteger(ctx.bid)||ctx.bid<=0||ctx.size!==(target==='bloc'?10:6)))return {ok:false,msg:'首领活动队伍参数无效'};
    if(!Array.isArray(uids)||uids.length!==ctx.size||uids.some(uid=>!uid)||new Set(uids.map(String)).size!==ctx.size)return {ok:false,msg:'请选择完整且不重复的队伍'};
    let lease20;
    if(setTeamBusy||busy||!(lease20=autoTake('set-team',60000)))return {ok:false,msg:'其他操作进行中，请稍后再点'};
    setTeamBusy=true;
    const owner=ctx.owner219||ctx.owner||PCP.ugOwner(saveSnapshot);
    const check=()=>{
      if(dead()||paused||document.hidden||!control20.valid(lease20))throw Error('页面已暂停或离开');
      const live=arReadSave(false,true);
      if(!owner||owner!==PCP.ugOwner(saveSnapshot)||owner179(live)!==owner)throw Error('存档已切换');
      if(PCP.wildShinyEnemy(live.adv)||wildDomGuard207(saveSnapshot?.rst))throw Error('正在遭遇野生异色，暂不换队');
      if(league){
        if(!ctx.owner||ctx.owner!==PCP.ugOwner(saveSnapshot))throw Error('存档已切换');
        if(live.adv?.league)throw Error('联盟连战已开始，队伍已锁定');
        if(ctx.tier!==1+(saveSnapshot.league89?.tiers?.[ctx.region]||0)||ctx.tier>5)throw Error('档位已变化，请重新模拟');
      }
      return live;
    };
    try{
      check();
      const result=await doSetEventTeam(target,ctx.size,uids.map(String),ids,names,sayProg,{ctx,check});
      if(!result.ok)return result;
      const saved=await mapActions.wait(()=>{
        const t=check().eventTeams?.[target];
        return Array.isArray(t)&&t.length===uids.length&&uids.every((u,i)=>String(t[i])===String(u));
      },4500,120);
      if(!saved)throw Error('尚未确认队伍保存，请检查 '+uids.length+' 个位置和顺序');
      if(league)return {ok:true,msg:'已核对联盟队伍和顺序，等待你开战'};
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
          if(region)click(region);
          await mapActions.wait(()=>{check();return !!root.querySelector(row)},4000,60);
        }
        const zone=root.querySelector(row);
        if(!zone)throw Error('地图中找不到该传说区域，请先打开对应地区并确认已解锁');
        click(zone);
        const view='[data-lz-view="zone"]';
        await mapActions.wait(()=>{check();return !!(root.querySelector(selector)||root.querySelector(row+'.sel')&&root.querySelector(view))},3000,60);
        if(!root.querySelector(selector)&&root.querySelector(row+'.sel')&&root.querySelector(view))click(root.querySelector(view));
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
    const button=legend&&!league?await waitSel(['#screen-map.active '+selector],4000):await waitSel(['#screen-'+screen+'.active #'+screen+'-root '+selector, '#'+screen+'-root '+selector, '#screen-'+screen+'.active '+selector, selector],3500);
    if(!button)throw Error('没有找到该首领的编队入口，请确认已登录、活动开放且当前首领匹配');
    click(button);
    const opened=pick()||await waitSel(['#evt-pick.open'],1800);
    check();
    const shown=Number(opened?.querySelector('#evt-pick-head .evt-leg img[data-id]')?.dataset.id);
    if(shown&&teamKey.startsWith('zone:')&&shown!==bid&&PCC.bossZone(shown)!==PCC.bossZone(bid))throw Error('首领已切换，已停止换队');
    if(!opened)throw Error('游戏没有打开活动编队窗口');
    return opened;
  }
  fillOpenPicker=async(picker,target,team,valid,names,owner,candyReceipt,friend472,keep=false)=>{
    const waitSave479=ms=>new Promise(resolve=>{
      const ready=()=>{clearTimeout(timer);window.removeEventListener('pcp-save-ready',ready);resolve()};
      const timer=setTimeout(ready,ms);
      window.addEventListener('pcp-save-ready',ready);
    });
    let lease20;
    for(let attempt=0;;attempt++){
      if(!valid()||dead()||document.hidden)return '已停止自动选队';
      if(!setTeamBusy&&!busy&&(lease20=autoTake('set-team',60000)))break;
      if(attempt>=12)return '其他操作进行中，请点继续换队';
      await sleep(100);
    }
    const byFriend=new Map();
    // Selected cards disappear from the native grid. A proposal can remove
    // one of them, so validate the outgoing side as well as the winner.
    const selected=friend472?[...friend472.local.values()].filter(m=>m.selected):[];
    const liveList=()=>{
      const friends=(window.wrappedJSObject?.Cloud||window.Cloud)?.friends;
      return friends?.loaded&&Array.isArray(friends.list)?friends.list:null;
    };
    const verifyOffer=(list,m)=>{
      const [,from,id]=m.u.split(':');
      const offer=list.find(f=>f.status==='accepted'&&String(f.uid)===from)?.lend?.find(o=>String(o.u)===id);
      if(!offer||offer.id!==m.i||offer.level!==m.l||(offer.rank||0)!==m.r||!!offer.shiny!==!!m.s)
        throw Error('好友借用状态已变化');
    };
    if(friend472)for(const m of team)if(m.borrowed){
      const uid=String(m.u),group=PCP.inputHash(uid.split(':')[1]||'');
      if(!byFriend.has(group))byFriend.set(group,[]);
      byFriend.get(group).push(uid);
    }
    setTeamBusy=true;
    const check=()=>{
      if(dead()||document.hidden||conflict103()||!valid()||!control20.valid(lease20))throw Error('已停止自动选队');
      // Storage can already belong to the next trainer while the save worker is still busy.
      // Use the existing raw-save cache. Fail closed on missing or malformed saves.
      const live=arReadSave(false,true);
      if(!owner||owner179(live)!==owner)throw Error('存档已切换');
      if(PCP.wildShinyEnemy(live.adv))throw Error('正在遭遇野生异色，暂不换队');
      if(friend472){
        const fl=live.ugLend440;
        if(friend472.day!==PCP.ugDate())throw Error('好友借用日期已变化');
        if(!keep&&selected.length){
          const list=liveList();
          if(!list)throw Error('借宠待核实');
          for(const m of selected)verifyOffer(list,m);
        }
        for(const [group,guests] of byFriend){
          if(guests.some(uid=>!canBorrow472(uid,fl,friend472.day)))throw Error('好友借用状态已变化');
          if(guests.length+(fl?.counts?.[group]||0)>3)throw Error('好友今日可借次数不足');
        }
      }
      return live;
    };
    try{
      const uids=team.map(mon=>String(mon.u));
      const settle214=target.startsWith('under:')?async()=>{
        for(let i=0;i<30&&saveApplied!==saveSequence;i++){
          // Our own first drop can start a save. While waiting, do not use
          // a stale roster to authorize a second one. Recheck before moving.
          if(!friend472){
            if(dead()||document.hidden||conflict103()||!control20.valid(lease20)||
               !picker.isConnected||!picker.classList.contains('open'))throw Error('已停止自动选队');
            await waitSave479(50);
            continue;
          }
          const live=check();
          if(savedSlots440(picker,live.eventTeams?.[target]))return;
          await sleep(50);
        }
        if(!friend472&&saveApplied!==saveSequence)throw Error('存档同步超时，请核对当前格子');
        check();
      }:null;
      // A matching picker is not proof of the saved order or current borrowing rights.
      if(!keep){
        if(selected.length){
          if(!liveList())return '借宠待核实 · 保留原队';
          const live=check();
          for(const m of selected){
            if(!live.eventTeams?.[target]?.includes(m.u)||!canBorrow472(m.u,live.ugLend440,friend472.day)||
               !sameFriend472(m,live.ugLend440?.copies?.[PCP.inputHash(m.u)]))throw Error('好友借用状态已变化');
          }
        }
        const result=await doSetEventTeam(target,friend472?.size||team.length,uids,team.map(mon=>mon.i),names,()=>{},
          {picker,check,settle214,friend472,ctx:{region:friend472?.region}});
        if(result?.ok===false)return result.msg;
        if(settle214)await settle214();
      }
      const deadline448=performance.now()+3750;
      for(let attempt=0;;attempt++){
        const live=check(),saved=live.eventTeams?.[target];
        if(Array.isArray(saved)&&saved.length===uids.length&&uids.every((uid,index)=>String(saved[index])===uid)){
          if(candyReceipt?.matches&&!candyReceipt.matches())throw Error('队伍与保存顺序不一致，请重新核对');
          if(candyReceipt)candyReceipt.confirmed=true;
          if(friend472){
            const actual=friendSlots472(picker);
            if(actual.length!==uids.length||actual.some((u,i)=>u!==uids[i])||team.some(m=>m.borrowed&&
               (!picker.querySelector('#evt-team .slot.lent[data-uid="'+CSS.escape(m.u)+'"]')||
                !sameFriend472(m,live.ugLend440?.copies?.[PCP.inputHash(m.u)]))))throw Error('借宠回执未确认');
            if(keep&&byFriend.size){
              // Native grids omit selected loans. Only a loaded roster can directly
              // verify their IDs. In isolated worlds watch for a changed lender instead.
              const list=liveList();
              if(list){
                for(const m of team)if(m.borrowed)verifyOffer(list,m);
              }else{
                try{
                  if(!friendTab472(picker,'lend'))throw Error('无法核对好友借用');
                  const rows=new Set(friendRows472(picker).filter(r=>!r.selected).map(r=>r.uid));
                  for(const m of friend472.local.values()){
                    if(!uids.includes(m.u)&&byFriend.has(PCP.inputHash(m.u.split(':')[1]))&&!rows.has(m.u))
                      throw Error('好友列表有变化 · 请核对借宠');
                  }
                }finally{
                  if(valid()&&control20.valid(lease20))friendTab472(picker,friend472.tab);
                }
                check();
                friend472.unverifiedLoan=true;
                return '借宠待核实 · 未换队';
              }
            }
            friend472.confirmed=true;
          }
          return target.startsWith('under:')?'地下 3 只已选好 · 尚未出发':'已核对出战队伍 · 未开战';
        }
        if(keep)return '队伍与保存顺序不一致 · 保留原队';
        if(attempt>=15&&performance.now()>=deadline448)break;
        if(attempt>=15){await sleep(125);continue}
        // A decoded save can arrive before the fallback interval expires.
        await waitSave479(250);
      }
      return '格子已核对，存档尚未确认';
    }catch(error){return '换队暂停 · '+error.message}
    finally{setTeamBusy=false;autoFree('set-team',lease20)}
  };
  // 原生编队把队内拖动解释为插入。先对齐可保留的最长子序列，
  // 让新队员直接落在能保留相对顺序的位置，避免补满后从头再挪一遍。
  function nextEventMove(current,wanted,members,simple=false){
    if(wanted.length>current.length||new Set(wanted).size!==wanted.length)throw Error('队伍格数或成员重复异常');
    const keep=new Set(wanted),missing=wanted.filter(uid=>!current.includes(uid));
    const first=wanted.findIndex((u,i)=>u!==current[i]);
    if(first<0)return null;
    const free=current.map(u=>!keep.has(u));
    if(simple||current.length!==wanted.length){
      if(!missing.length)return {uid:wanted[first],to:first};
      const to=free.indexOf(true);
      if(to<0)throw Error('没有可替换的位置');
      return {uid:missing.includes(wanted[to])?wanted[to]:missing[0],to};
    }
    // Outgoing members and empty positions are wildcards for missing UIDs.
    // A maximum alignment minimizes the insertion moves after all replacements.
    const n=wanted.length,absent=new Set(missing);
    const match=(i,j)=>current[i]===wanted[j]||free[i]&&absent.has(wanted[j]);
    const length=Array.from({length:n+1},()=>new Uint8Array(n+1));
    for(let i=n-1;i>=0;i--)for(let j=n-1;j>=0;j--)
      length[i][j]=match(i,j)?1+length[i+1][j+1]:Math.max(length[i+1][j],length[i][j+1]);
    const keepIndex=new Map();
    for(let i=0,j=0;i<n&&j<n;){
      if(match(i,j)){keepIndex.set(wanted[j++],i++);continue}
      if(length[i+1][j]>=length[i][j+1])i++;else j++;
    }
    if(missing.length){
      const to=free.indexOf(true);
      // Use a real slot first. The game appends at the first gap.
      const uid=missing.find(u=>keepIndex.get(u)===to)||missing.find(u=>!keepIndex.has(u));
      if(to<0||!uid)throw Error('没有可替换的位置');
      return {uid,to};
    }
    const j=wanted.findIndex(u=>!keepIndex.has(u)),uid=wanted[j];
    const after=j?keepIndex.get(wanted[j-1])+1:0;
    return {uid,to:after-(current.indexOf(uid)<after?1:0)};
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
      const loan=opts.friend472;
      const switchTab=tab=>{
        if(!loan)return;
        check();
        if(!friendTab472(picker,tab))throw Error('借用标签已变化');
      };
      const findGuest=async m=>{
        switchTab('lend');
        if(search.value)await setTeamSetSearch('',search);
        check();
        const tile=picker.querySelector('#evt-lend .pc-cell[data-uid="'+CSS.escape(m.u)+'"]');
        const row=friendCard472(tile);
        if(!sameFriend472(m,row)||m.bonus!==[0,3,6,10,15][row.tier]||!tile.getClientRects().length)
          throw Error('好友已撤回或借位已锁定');
        return tile;
      };
      if(loan){
        for(const m of loan.local.values())members.set(m.u,m);
        const count=uids.filter(u=>members.get(u)?.borrowed).length;
        if(loan.daily?count>4||uids.length!==2+count||uids.some((u,i)=>!!members.get(u)?.borrowed!==(i>=2)):
           count>1||uids.length!==size)throw Error('借用名额已变化');
        const saved=source.eventTeams?.[teamKey]||[];
        if(JSON.stringify(saved.map(String))!==JSON.stringify(friendSlots472(picker)))throw Error('队伍尚未同步');
        if(loan.daily){
          const counts=new Map(),fl=PCP.ugLendSave440(source.fl);
          for(const m of uids.map(uid=>members.get(uid)).filter(m=>m?.borrowed)){
            const n=1+(counts.get(m.group)||0);
            if(n+(fl?.counts?.[m.group]||0)>3)throw Error('好友今日可借次数不足');
            counts.set(m.group,n);
          }
        }
        for(const uid of uids){
          const m=members.get(uid);
          if(m?.borrowed){
            if(!saved.includes(uid))await findGuest(m);
            else if(!sameFriend472(m,PCP.ugLendSave440(source.fl)?.copies?.[PCP.inputHash(uid)]))
              throw Error('好友成员已变化');
          }
        }
        switchTab('pc');
      }
      const team=uids.map(uid=>members.get(uid));
      const rule=loan?.rule||(teamKey.startsWith('league:')?PCC.BOSSRULE.league:picker.querySelector('#evt-pick-head .evt-legends')?PCC.BOSSRULE.elite:PCC.BOSSRULE.plain);
      if(teamKey.startsWith('league:')&&uids.some(u=>!members.get(u)?.borrowed&&!saveSnapshot?.mons?.some(m=>String(m.u)===u&&m.w==='box'&&(!saveSnapshot.league89?.link||m.link89===(saveSnapshot.league89.link===opts.ctx.region)))))throw Error('队员已被占用或不属于可用地区');
      if(teamKey.startsWith('under:')){
        const bay=Number(teamKey.slice(6)),roster=PCP.ugRoster(undergroundSnap106(PCP.slim(source)));
        const available=loan?roster.canPick(loan.b,bay)&&uids.every(u=>members.get(u)?.borrowed?
          !source.under?.used?.[u]&&!Object.entries(source.eventTeams||{}).some(([k,v])=>k!==teamKey&&Array.isArray(v)&&v.includes(u)):
          !roster.reason(u,bay)):roster.valid(uids,bay);
        if(!available||team.some(m=>!m)||!PCC.teamLegal(team,PCC.BOSSRULE.ug))throw Error('地下队员已被占用或今日已出发');
      }else if(team.some(mon=>!mon)||!PCC.teamLegal(team,rule))throw Error('队伍形态、人数或上场条件冲突');
      if(teamKey==='wb'&&uids.some(uid=>source.wb?.used?.[uid]))throw Error('成员今天已经出战');
      const seen=new Map();let simple=false;
      const native412=(teamKey==='bloc'||teamKey==='candy')&&!!picker.querySelector('.evt-pick #evt-foot');
      for(let step=0;step<5*size+2;step++){
        check();
        const before=read(),signature=JSON.stringify(before);
        if(before.length!==size)throw Error('编队窗口已变化');
        const clear=bossBlocker(before,uids,members,rule);
        // Native event teams can replace a departing form in its own slot.
        // Use this only when no second member conflicts and the tile is unlocked.
        // Keep the explicit remove path for other pickers and failed receipts.
        const direct=clear>=0&&native412&&!seen.has(signature)&&uids.find(u=>{
          if(before.includes(u)||PCC.teamLegal([members.get(before[clear]),members.get(u)],rule))return false;
          const trial=before.map((id,k)=>members.get(k===clear?u:id)).filter(Boolean);
          const tile=grid.querySelector('.pc-cell[data-uid="'+CSS.escape(u)+'"]');
          return tile?.isConnected&&!tile.classList.contains('evt-lock')&&PCC.teamLegal(trial,rule);
        });
        if(clear>=0&&!direct){
          if(seen.get(signature)>=2)throw Error('第 '+(clear+1)+' 格原队员未能移出，请点继续换队');
          seen.set(signature,(seen.get(signature)||0)+1);
          sayProg('移出冲突的原队员 · 第 '+(clear+1)+' 格');
          switchTab('pc');
          await setTeamDrag(slots()[clear],picker.querySelector('#evt-pc'),check,step);
          if(opts.settle214)await opts.settle214();
          for(let i=0;i<12&&JSON.stringify(read())===signature;i++){await sleep(50);check()}
          continue;
        }
        const move=direct?{uid:direct,to:clear}:nextEventMove(before,uids,members,simple);
        if(!move)break;
        const {uid,to}=move,index=uids.indexOf(uid),position=before.indexOf(uid);
        const label=(team[index].s?'闪光':'')+(names?.[index]||('#'+team[index].i));
        if(seen.get(signature)>=2)throw Error('第 '+(to+1)+' 格未能放入'+label+'，请检查筛选和占用');
        seen.set(signature,(seen.get(signature)||0)+1);
        sayProg((position<0?'换入':'调整顺序')+' · '+label+' → '+(to+1)+' 号位');
        if(position<0&&!team[index].borrowed)switchTab('pc');
        const cell=position>=0?slots()[position]:team[index].borrowed?await findGuest(team[index]):
          await setTeamFindCell(uid,ids?.[index],names?.[index],picker.querySelector('#evt-search')||search,check);
        check();
        if(JSON.stringify(read())!==signature)continue;
        if((!cell||cell.classList.contains('evt-lock'))&&seen.get(signature)<2){
          await sleep(220);check();continue;
        }
        if(!cell||cell.classList.contains('evt-lock'))throw Error('找不到可上场的「'+label+'」，请检查筛选、占用和组队限制');
        if(!cell.isConnected||cell.dataset.uid!==uid)continue;
        const zoneReceipt=native412||teamKey.startsWith('zone:')?()=>slots()[to]?.dataset.uid===uid:null;
        await setTeamDrag(cell,slots()[to],check,step,zoneReceipt);
        if(opts.settle214)await opts.settle214();
        check();
        for(let wait=0;wait<10&&JSON.stringify(read())===signature;wait++){
          await sleep(50);check();
        }
        if(position>=0&&Math.abs(position-to)>1){
          const expected=before.slice();
          expected.splice(position,1);expected.splice(to,0,uid);
          if(read().some((u,i)=>u!==expected[i]))simple=true;
        }
      }
      if(nextEventMove(read(),uids,members))throw Error('编队仍有变化，请继续换队');
      if(uids.length<size)switchTab('pc');
      for(let index=size-1;index>=uids.length;index--){
        check();
        if(read()[index])await setTeamDrag(slots()[index],grid,check);
      }
      check();
      const final=read();
      if(final.length!==size||final.some((uid,index)=>uid!==(uids[index]||'')))throw Error('最终成员或出战顺序与推荐不一致，请在活动编队窗口核对');
      try{offerSave('set-team',false)}catch(_){}
      return {ok:true,msg:'已放进 '+teamKey+'：'+uids.length+' 只（已核对顺序，未开战）'};
    }finally{
      observer.disconnect();
      if(!closed&&picker.classList.contains('open')){
        if(!opts.picker){
          const input=picker.querySelector('#evt-search');
          if(input&&input.value!==previousQuery){input.value=previousQuery;input.dispatchEvent(new Event('input',{bubbles:true}))}
          if(picker.isConnected&&picker.classList.contains('open'))picker.querySelector('[data-evt-close]')?.click();
        }
        else if(opts.picker){try{
          check();const input=picker.querySelector('#evt-search');
          if(input)await setTeamSetSearch(previousQuery,input);
          check();if(opts.friend472)friendTab472(picker,opts.friend472.tab);
        }catch(_){}}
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
    if(ctx.owner219&&ctx.owner219!==PCP.ugOwner(saveSnapshot))return {ok:false,msg:'存档已切换'};
    const why=setTeamBlockWhy(S?.adv);
    if(why)return {ok:false,msg:why};
    const snap=PCP.slim(S),roster=PCC.storyRoster(snap,true);
    if(ctx.lead){
      const latest=ctx.lead.giant503?PCGIANT.carry503(snap)?.team:PCFarm150.teams163(snap,PCP.ugDate()).get(ctx.lead.carry);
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
    const until=Date.now()+24000;
    const cancel=e=>{if(e.isTrusted)cancelled=true};
    const check=()=>{
      if(ctx.owner219&&ctx.owner219!==PCP.ugOwner(saveSnapshot))throw Error('存档已切换');
      if(ctx.roamGuard222&&!ctx.roamGuard222())throw Error('游走状态已变化或正在遭遇异色');
      if(ctx.lead&&(ctx.valid164&&!ctx.valid164()||Date.now()>=ctx.lead.until||window.__pcpAutoResetState?.()?.on||window.__pcpFlow108?.blocked()))throw Error('计划结束或手动接管');
      if(cancelled||dead()||document.hidden||paused||!control20.valid(lease20)||ctx.pilot&&!checkPilot?.(ctx.pilot)||!document.querySelector('#screen-team.active')||document.querySelector('#evt-pick.open'))throw Error('已停止自动换队');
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
      window.scrollTo(0,0);document.querySelector('#screen-team.active').scrollTop=0;
      search=document.querySelector('#screen-team.active #pc-search');oldQuery=search?.value||'';
      const clear=document.querySelector('#screen-team.active #pc-active [data-clear="all"]');
      if(clear&&!ctx.roamGuard222){clear.click();await sleep(160);check()}
      if(oldQuery)await setTeamSetSearch('');
      const seen=new Map();
      for(let step=0;step<30;step++){
        check();
        const current=setTeamReadSlots(),sig=JSON.stringify(current);
        if(!current.length||current.length<wanted.length&&current.every(Boolean)){await sleep(90);continue}
        if(same(current.filter(Boolean))){
          offerSave('set-team',true);
          for(let k=0;k<=40;k++){
            if(k)await sleep(120);check();
            if(signature()!==sig)break;
            if(same(readFullSaveForTeam()?.team||[]))return {ok:true,msg:'已核对 '+wanted.length+' 只主线队员及出战顺序'};
          }
          if(signature()===sig)return {ok:false,msg:'界面顺序正确，游戏存档尚未确认'};
          continue;
        }
        const move=storyMove(current,wanted,by);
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
        changed=true;
        await setTeamDrag(cell,dst,check);
        for(let k=0;k<10&&signature()===sig;k++){await sleep(50);check()}
      }
      throw Error('未能确认最终顺序，请核对队伍');
    }catch(err){return {ok:false,msg:String(err.message||err).slice(0,80)}}
    finally{
      if(changed)try{offerSave('set-team',true)}catch(_){}
      if(!cancelled&&search?.isConnected&&document.querySelector('#screen-team.active'))try{await setTeamSetSearch(oldQuery)}catch(_){}
      document.removeEventListener('pointerdown',cancel,true);
      document.removeEventListener('keydown',cancel,true);
      autoFree('set-team',lease20);setTeamBusy=false;
    }
  }
  onWin('message',async e=>{
    // 先筛 pcp 类型，避免其它面板消息（如 wild-lock-queue）在非 ORG 源时误触未闭包到的 pcpFromPanel
    if(!e.data||e.data.pcp!=='set-team')return;
    if((e.data.ctx?.from==='boss'||e.data.ctx?.teamTarget==='event'||e.data.ctx?.from==='story'&&/^roam\d+$/.test(e.data.ctx.tid||''))&&(e.source!==document.querySelector('iframe[data-pcp=panel]')?.contentWindow||!PCP_TK||e.data.tk!==PCP_TK||e.origin!==ORG2))return;
    let fromPanel=false;
    try{fromPanel=typeof pcpFromPanel==='function'&&pcpFromPanel(e)}catch(_){fromPanel=false}
    // 0.4.28：只认规划器自己的来源、面板本身，或与本页随机握手口令完全相同的 tk；不再接受任意非空 tk
    if(e.origin!==ORG&&e.origin!==ORG2&&!fromPanel&&!(typeof PCP_TK==='string'&&PCP_TK&&e.data.tk===PCP_TK))return;
    const reply=(ok,msg,done)=>{try{e.source&&e.source.postMessage({pcp:'set-team-st',ok:!!ok,msg:String(msg||''),done:!!done,ctx:e.data.ctx||null},'*')}catch(_){}};
    try{const r=await runSetTeam(e.data.uids,e.data.ids,e.data.names,m=>reply(true,m,false),e.data.ctx||{});
    reply(r.ok,r.msg,true)}catch(_){reply(false,"换队未完成，请核对当前主队",true)}
  });
  // ---- 0.2.9.11：自动重置嵌进悬浮条同一行 ----
  const AR={on:false,user:false,tgt:'',runs:0,fail:0,base:null,why:'',nextAt:0,lastNode:-1,q:[],group:null,pre:0,preKey:'',armed:null,armSkip:null};
  mapActions.capture441.active=()=>AR.on&&AR.rule&&AR.capture441;
  const ar=document.createElement('div');ar.setAttribute('data-pcp','autorst');ar.style.cssText='display:flex;flex:1;min-width:0;align-items:center;gap:6px;flex-wrap:wrap';
  const cnt=(S,g,sh)=>{const v=((S&&S.mega||{})[sh?'s':'g']||{})[g];return Array.isArray(v)?(+v[0]||0)+(+v[1]||0):(+v||0)};
  let QCACHE=[];
  readQueue87=()=>QCACHE;
  const loadQ=()=>{try{
    const before=QCACHE,apply=o=>{if(QCACHE===before)QCACHE=Array.isArray(o?.pcpMegaQ)?o.pcpMegaQ:[]};
    if(globalThis.browser)browser.storage.local.get('pcpMegaQ').then(apply,()=>{});
    else chrome.storage.local.get('pcpMegaQ',apply);
  }catch(e){}return QCACHE};
  try{window.__pcpOnCh((c,a)=>{if(a==='local'&&c.pcpMegaQ){QCACHE=Array.isArray(c.pcpMegaQ.newValue)?c.pcpMegaQ.newValue:[];refreshReset()}})}catch(e){}
  loadQ();
  // 目标从开头就连着草丛：只打开头那几格草丛，遇到训练家就重置（比等到最后一个目标格快）
  const OPENLAB='算好最合算处重置';
  const rstTxt=(x,last,S,X)=>{const li=X&&X.LIVE&&S?pcpLiveInfo(X.LIVE,x,S):null;if(li&&li.spot)return PCP.stoneCheck(X.LIVE,x.tag,S).text;const idx=li&&li.idx.length?li.idx:x.idx;return idx&&idx[0]===0?OPENLAB:`第${last}个地点后重置`};
  let menu185;
  // Read only the current target and its prerequisite when the game has
  // advanced past the worker. Support SaveWire tuples and ordinary records.
  function eventView227(live,id){
    const snap=saveSnapshot;
    if(!live?.adv||!snap?.seed||!Array.isArray(snap.mons)||!live.trainer||
       owner179(live)!==PCP.ugOwner(snap))return null;
    if(live===saveObject&&saveApplied===saveSequence&&rawSave()===saveRaw)return snap;
    if(!live._fresh||!live.dex||!Number.isInteger(live.adv.unlocked))return null;
    const caught=[],lost=[],shiny=[];
    for(const key of new Set([479,id])){
      const row=live.dex[key];if(!row)continue;
      const bright=Array.isArray(row)?row[3]:row.shiny;
      if(bright)shiny.push(key);
      (bright||Number(Array.isArray(row)?row[0]:row.caught)>0?caught:lost).push(key);
    }
    return {...snap,dexCaught:caught,dexLost:lost,dexShiny:shiny,roam:live.roam,
      wildGifts:live.adv.gifts||{}};
  }
  function rotomResetRows(s,a,now){
    if(!s?.wildGifts||!Number.isInteger(a?.unlocked))return [];
    // The static encounter requires a dex record even if its caught count is zero.
    const out=[],base=s.dexCaught?.includes(479)||s.dexLost?.includes(479);
    for(const rule of PCP.rotomRoutes){
      const {id,key,chapter,place}=rule;
      if(chapter>a.unlocked||s.dexCaught?.includes(id)||s.dexShiny?.includes(id))continue;
      const repeat=!!(s.wildGifts[key]||a.gifts?.[key]);
      if(id!==479&&!base&&!repeat)continue;
      if(!PCP.eventOpen104(rule,s,now))continue;
      out.push({rule,repeat,desc:place+(a.chapter===chapter||a.chapter===83?' · 结束后回巨人洞窟':' · 结束后回原挂机点'),section:'洛托姆 · 现在可刷',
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
    const icons={day:'☀️白天',night:'🌙夜间',sun:'🌞大晴天',rain:'🌧️雨天',fog:'🌫️雾天',storm:'⛈️雷暴',gale:'🌬️大风',snow:'❄️下雪',blizzard:'🌨️暴风雪'};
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
    // Keep the selected form visible while the battle worker is catching up.
    const eventAdv=S?.adv||saveObject?.adv;
    const rotomRows=rotomResetRows(saveSnapshot,eventAdv,now);
    out.unshift(...rotomRows.filter(row=>row.rule.chapter===ci));
    out.push(...rotomRows.filter(row=>row.rule.chapter!==ci));
    for(const [id,name] of Object.entries({243:'雷公',244:'炎帝',245:'水君',380:'拉帝亚斯',381:'拉帝欧斯',481:'艾姆利多',641:'龙卷云',642:'雷电云'})){
      if(saveSnapshot?.roam?.at?.[id]&&PCP.roamTarget222(saveSnapshot,+id,now))
        out.push({v:'roam-'+id,t:name+' · 换队与持续追踪',section:'游走传说',roam226:+id});
    }
    let until=(Math.floor(now/3600000)+1)*3600000;
    for(const r of Object.values(saveSnapshot?.roam?.at||{}))if(r?.until>now)until=Math.min(until,+r.until);
    if(nodeKey)menu185={until,rows,key:nodeKey,local,L,out,snapshot:saveSnapshot,adv:S?.adv};
    return out;
  }
  function delay304(t,now){
    if(!Number.isFinite(t))return '暂无预报';
    const m=Math.ceil((t-now)/60000);
    return m<=0?'当前时段':new Date(t+28800000).toISOString().slice(5,16).replace('T',' ')+' 北京 · 还剩 '+(m>=60?Math.floor(m/60)+'小时':'')+(m%60?m%60+'分':'');
  }
  function next306(at,now){
    if(!Number.isFinite(at))return '暂无预报';
    if(at<=now)return '当前时段';
    const d=Math.floor((at+28800000)/86400000)-Math.floor((now+28800000)/86400000);
    const time=new Date(at+28800000).toISOString();
    const min=Math.ceil((at-now)/60000);
    return (d===0?'今天':d===1?'明天':time.slice(5,10)+' ')+time.slice(11,16)+' · 还有'+(min>=60?Math.floor(min/60)+'小时':'')+(min%60?min%60+'分':'');
  }
  let table304,spots304;
  function preview304(T,S,L,now){
    if(!S?.adv||!L?.ch||!L.gz)return T;
    if(table304!==L){
      table304=L;spots304=(L.spots||[]).map(r=>{
        const [reg,node]=r.at.split(':');
        const ci=Object.keys(L.ch).find(i=>L.ch[i][1]===reg&&Object.hasOwn(L.ch[i][2]||{},node));
        return {r,node,ci:+ci};
      });
    }
    const present=new Map(T.filter(t=>t.k).map(t=>[t.k,t])),out=T.slice();
    const sky={sun:'大晴天',night:'夜间',day:'白天',fog:'雾天',rain:'雨天',storm:'雷暴',gale:'大风',snow:'下雪'};
    const gate=PCP.stoneCheck(null,'',S).block;
    function entry(k,reason,desc,onlyS=false){
      if(present.has(k)||((onlyS||cnt(S,k,false))&&cnt(S,k,true)))return;
      const row={v:'look:'+k,preview304:true,t:'◷ '+(L.gz[k]||k).replace('进化石','石')+' · '+reason,section:'◷ 查看条件 · 北京时间',desc};
      out.push(row);present.set(k,row);
    }
    const check=(when,ci,node)=>when?window.__pcpStoneCondition?.({when,idx:[0]},{ci,nodeNames:[node]},now):{ok:true};
    if(saveSnapshot?.wildGifts&&PCP.rotomSchedule)for(const rule of PCP.rotomRoutes){
      const id=rule.id;
      if(rule.chapter>S.adv.unlocked||saveSnapshot.dexCaught?.includes(id)||saveSnapshot.dexShiny?.includes(id)||T.some(t=>t.v==='rotom:'+id))continue;
      const slot=PCP.rotomSchedule(rule,now,saveSnapshot.roam);
      if(slot.current)continue;
      const at=slot.upcoming[0]?.start;
      out.push({v:'look:rotom:'+id,preview304:true,t:PCP.huntNames.get(id)+' · '+next306(at,now),section:'洛托姆 · 北京时间',
        desc:rule.place+' · '+rule.hint+' · '+delay304(at,now)+(id!==479&&!saveSnapshot.dexCaught?.includes(479)&&!saveSnapshot.dexLost?.includes(479)&&!saveSnapshot.wildGifts[rule.key]&&!S.adv.gifts?.[rule.key]?' · 先抓洛托姆':'')});
    }
    for(const {r,node,ci} of spots304){
      const k=r.gem;if(!L.ch[ci])continue;
      const c=PCP.stoneCheck(L,k,S),w=check(r.when,ci,node);
      const place=L.ch[ci][0]+' '+node.replace(/^Route (\d+)$/,'$1号道路');
      const missing=r.team.filter(i=>!c.team.has(i)).map(i=>L.fz[i]).join('和');
      const desc=c.waiting?place+' · '+c.text:[place,r.when&&(sky[r.when]||r.when)+(w?.ok?' ✓':' · '+delay304(w?.next,now)),gate,missing?'带上'+missing:c.need+' ✓',c.left?'再打 '+c.left+' 场':''].filter(Boolean).join(' · ');
      const wait=!c.waiting&&!w?.ok?' · '+next306(w?.next,now):'';
      if(present.has(k)){
        const i=out.indexOf(present.get(k));if(i>=0)out[i]={...out[i],desc,t:out[i].t+wait};
      }else entry(k,c.waiting?'去捡问号':!w?.ok?(sky[r.when]||r.when)+wait:gate|| (missing?'缺队员':c.left?'等冷却':'核对路线'),desc);
    }
    for(const d of L.drops||[])for(const k of [d.gem].flat()){
      if(present.has(k))continue;
      const paths=L.routes105?.r?.[k]?.filter(x=>x.kind==='wild')||[];
      let best;
      for(const p of paths)for(const n of p.nodes||[]){
        if(p.ci>S.adv.unlocked)continue;
        const w=check(d.when,p.ci,n.nm),at=w?.ok?now:w?.next??Infinity;
        if(!best||at<best.at)best={p,n,at};
      }
      entry(k,best&&d.when&&best.at!==now?(sky[d.when]||d.when)+' · '+next306(best.at,now):gate||sky[d.when]||'核对路线',[gate,best?(best.p.ch||L.ch[best.p.ci]?.[0])+' '+(best.n.zh||best.n.nm):'路线未解锁或未同步',sky[d.when],best&&delay304(best.at,now),best?.at===now?'核对本轮草丛与野生池':''].filter(Boolean).join(' · '));
    }
    for(const r of L.raids||[]){
      if(present.has(r.key))continue;
      const at=PCP.nextMegaHour(r.key,now);
      entry(r.key,'团战 · '+next306(at,now),[gate,r.chapter,sky[r.when],delay304(at,now),at<=now?'核对活动与路线':''].filter(Boolean).join(' · '),r.shiny);
    }
    return out;
  }
  function resetOptions(targets){
    const groups=new Map();
    for(const t of targets){
      const key=t.section||(t.x?'本章超级石':'其他循环');
      if(!groups.has(key))groups.set(key,[]);
      groups.get(key).push(t);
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
    const follow=mapActions?.roam224?.current?.();
    if(follow){
      const line='<button type="button" data-a="roamOff" class="pcp-stop">停止追踪</button><button type="button" data-a="roamTeam" class="pcp-go">换队</button><span style="font-size:12px">'+esc2(follow.label+' · '+(follow.status226||'持续追踪中'))+'</span>';
      if(ar.dataset.h!==line){ar.dataset.h=line;ar.innerHTML=line}
      return;
    }
    if(!AR.on&&!AR.moving&&AR.pickChapter!=null&&parsedSave()?.adv?.chapter!=null&&AR.pickChapter!==parsedSave().adv.chapter){
      const prev=AR.display177;
      const same=prev?.owner===PCP.ugOwner(saveSnapshot)&&prev?.t?.k&&
        (prepared||tgts()).find(t=>t.k===prev.t.k&&t.kind===prev.t.kind&&t.x&&t.ci===parsedSave().adv.chapter&&t.want===prev.t.want&&t.keys?.join()===prev.t.keys?.join());
      const remote=!same&&AR.user&&prev?.t?.kind==='drop'&&prev.t.k&&prev.owner===PCP.ugOwner(saveSnapshot)&&
        (prepared||tgts()).find(t=>t.k===prev.t.k&&t.kind===prev.t.kind&&t.kind==='drop'&&!t.x);
      const chosen=same||remote;
      AR.user=!!chosen;AR.pickChapter=chosen?parsedSave().adv.chapter:null;if(chosen)AR.tgt=chosen.v;AR.why='';
    }
    const T=AR.on||AR.moving?[{v:AR.tgt}]:preview304(Array.isArray(prepared)?prepared:tgts(),parsedSave(),window.__pcpFarmNow?.()?.LIVE,Date.now());
    if(AR.look304&&!AR.on&&!AR.moving){
      const k=AR.look304.k,hit=T.find(t=>t.k===k||t.v==='look:'+k||k.startsWith('rotom:')&&t.v===k);
      if(hit&&AR.look304.owner===PCP.ugOwner(saveSnapshot)){AR.tgt=hit.v;if(hit.v.startsWith('rotom:'))AR.eventOwner227=AR.look304.owner;AR.user=true;AR.why=''}
      else{AR.look304=null;AR.user=false;AR.tgt=''}
    }if(!T.length){ar.innerHTML='';return}if(!AR.on&&!AR.moving&&(!AR.tgt||!T.some(t=>t.v===AR.tgt)||(!AR.user&&AR.tgt!==T[0].v)))AR.tgt=T[0].v;
    const cur=T.find(t=>t.v===AR.tgt);
    if(!AR.on&&!AR.moving)AR.display177=cur?.k?{owner:PCP.ugOwner(saveSnapshot),chapter:parsedSave()?.adv?.chapter,t:cur}:null;
    let hint=AR.why;
    if(!hint&&(cur?.rule||cur?.desc)){
      hint=cur.desc;
    }else if(!hint&&cur?.hunt)hint=PCP.unlockRule(saveSnapshot,cur.hunt)?'先重置解锁，再狙击 · 自动用树果':'闪光狙击会自动使用树果';
    const X=window.__pcpFarmNow&&window.__pcpFarmNow();const conditions=cur&&cur.x&&X&&X.F&&window.__pcpStoneCondition?(cur.group||[cur.x]).map(x=>window.__pcpStoneCondition(x,X.F)).filter(c=>c&&!c.ok):[];const condition=conditions[0];
    const stoneName=AR.on&&AR.x?.gems?.map(k=>(X?.LIVE?.gz?.[k]||k).replace('进化石','石')).join('＋');
    let html;if(AR.on||AR.moving){html=`<button type="button" data-a="stop" class="pcp-stop" aria-label="停止自动重置">停止</button><span style="font:600 11px/1.2 sans-serif;opacity:.95"><strong style="color:#8ee8dd">${esc2(stoneName||(AR.moving?'切换中':'循环中'))}</strong> · 已尝试 ${AR.runs} 次${AR.rule?' · '+esc2(PCP.huntNames.get(AR.rule.id)):''}${AR.why?' · '+esc2(AR.why):''}${AR.lockGap!=null?' · 距锁闪交接还差 '+AR.lockGap+' 只':''}</span>`}
    else html=`<button type="button" data-a="go" class="pcp-go">${cur?.roam226?'换队与追踪':cur?.kind==='raid'?'前往挑战':cur?.k&&!cur.x?'前往开刷':'自动重置'}</button><label class="pcp-target"><b>${esc2((cur?.t||T[0].t).split(' · ')[0])}<small>${esc2([cur?.x&&cur?.k?'本章':'',...(cur?.t||T[0].t).split(' · ').slice(1).reverse()].filter(Boolean).join(' · '))}</small></b><select data-a="tgt" aria-label="自动重置目标">${resetOptions(T)}</select></label>${hint?`<span style="font:600 11px/1.5 system-ui;color:#ffd666">${esc2(hint)}</span>`:''}` ;
    if(cur?.preview304)html=html.slice(html.indexOf('<label'));
    if(!AR.on&&!AR.moving&&cur?.kind==='spot'&&cur.k&&X?.LIVE){
      const current=PCP.stoneCheck(X.LIVE,cur.k,parsedSave()||{});
      if(current.block||current.waiting||condition)html=html.slice(html.indexOf('<label'));
    }
    if(!AR.on&&cur?.x?.kind==='spot'&&!condition&&!cur.group&&parsedSave()?.adv?.unlocked>=83)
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
  function arStop(why,completed=false){AR.checkedMons=null;AR.moving=0;mapActions.remember?.();if(AR.on&&AR.x&&completed)mapActions.home('刷石完成',null,{giant83:true});AR.epoch=(AR.epoch||0)+1;disarmMap(true);AR.on=false;AR.armSkip=null;arObsOff();arIvOff();AR.why=why;arPaint();window.__pcpRetargetHUD?.();window.__pcpBarRefresh?.()}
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
  function arStart(trip=false,resuming=false,pin=null,confirmed180=null){if(AR.tgt?.startsWith('look:'))return;AR.look304=null;if(window.__pcpRoamActive222?.())mapActions.roam224.roamStop222('已切换到手动重置');if(AR.on||arBusy||AR.moving||dead()||document.hidden||conflict103()||navigator.onLine===false||!tabOwner.tick()||window.__pcpFlow108?.blocked())return;if(pureAFK||!mapActions.canYield()){AR.why=pureAFK?'值守中':'闪光狙击优先';arPaint();return}if(paused){AR.why='规划器已暂停';arPaint();return}const S=arReadSave(false,true);const why=blockWhy(S&&S.adv);if(why){AR.why=why;arPaint();return}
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
    const eventId=/^rotom:[0-9]+$/.test(AR.tgt)?Number(AR.tgt.slice(6)):0;
    const eventSnap=eventId&&eventView227(S,eventId);
    const t=eventId?rotomResetRows(eventSnap,S.adv,Date.now()).find(x=>x.rule.id===eventId):
      local180||rebound||tgts(pin).find(t=>t.v===AR.tgt);
    if(eventId&&(!t||!eventSnap||AR.eventOwner227&&AR.eventOwner227!==owner179(S))){
      AR.why=!eventSnap||AR.eventOwner227&&AR.eventOwner227!==owner179(S)?'训练家或进度未确认，未切图':'该形态已捕获、未解锁或时段已结束';
      arPaint();return;
    }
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
    if((!t.rule&&(isShinyBattleNow(S)||PCP.wildShinyEnemy(S.adv)||S.adv.pending))||S.adv.paused||!mapActions.takeStone()||arCheckHandoff(S).yield){
      AR.why='等待当前战斗或预约交接完成';arPaint();return;
    }
    if(t.rule&&S!==saveObject)offerSave('rotom',false);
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
      AR.capture441=mapActions.capture441.start({...saveSnapshot,story:S.adv},t.rule.chapter,true);
      if(!AR.capture441){AR.why='请先回到冒险，已保留目标';arPaint();return}
      Object.assign(AR.capture441,{id:t.rule.id,at:Date.now()});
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
    window.__pcpRetargetHUD?.();window.__pcpBarRefresh?.();
    window.__pcpFlow108?.keep(window.__pcpResetTicket108());
    AR.nextAt=AR.tgt==='loop'?Date.now()+jitter(30000,45000):0;arPaint();arFastCheck()}
  ar.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(!b)return;e.stopPropagation();if(b.dataset.a==='roamOff'){mapActions.roam224.roamStop222('已手动停止');arPaint();return}
    if(b.dataset.a==='roamTeam'||b.dataset.a==='go'&&/^roam-/.test(AR.tgt)){
      const id=mapActions?.roam224?.current?.()?.id||Number(AR.tgt.slice(5));
      window.__pcpOpenJump='story:roam-'+id;window.__pcpOpen?.(true);return;
    }
    if(b.dataset.a==='stop')arStop('你点了停止');else if(b.dataset.a==='go'||b.dataset.a==='trip')arStart(b.dataset.a==='trip')},true);
  const chooseReset201=e=>{if(e.target.dataset.a==='tgt'&&e.target.isConnected&&(!AR.user||AR.tgt!==e.target.value)){AR.look304=null;
    if(e.target.value.startsWith('look:')){
      AR.look304={owner:PCP.ugOwner(saveSnapshot),k:e.target.value.slice(5)};
      AR.tgt=e.target.value;AR.user=true;AR.pickChapter=null;AR.why='';arPaint();return;
    }
    mapActions.cancel();AR.epoch=(AR.epoch||0)+1;AR.tgt=e.target.value;AR.eventOwner227=AR.tgt.startsWith('rotom:')?PCP.ugOwner(saveSnapshot):null;AR.user=true;AR.pickChapter=parsedSave()?.adv?.chapter;AR.why='';arPaint();
    const live=arReadSave(false,true),shown=AR.display177;
    if(shown&&shown.owner===owner179(live)&&live?.adv&&shown.t.kind==='drop'&&!shown.t.x){
      // A deliberate destination chosen after a manual move belongs to the new origin.
      shown.chapter=live.adv.chapter;
    }}};
  for(const name of ['input','change'])ar.addEventListener(name,chooseReset201,true);
  ar.addEventListener('pointerdown',e=>e.stopPropagation(),true);
  onVis(()=>{if(dead()){arObsOff();arIvOff();return}if(document.hidden){if(AR.on)arStop('切到别的页面了，已经停下');else{arObsOff();arIvOff()}}},{onDead:true});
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
    if(!mapActions.capture441.live(AR.capture441))return arStop('已手动接管，停止自动切图');
    const say=why=>{if(AR.why!==why){AR.why=why;arPaint()}};
    if(now<AR.nextAt)return;
    const snap=eventView227(S,rule.id);
    if(!snap){
      if(S?.trainer&&owner179(S)!==AR.owner105)return arStop('训练家已切换');
      offerSave('first-event',false);AR.nextAt=now+500;say('等待读取游戏进度，将自动继续');return;
    }
    const a=S.adv;
    if(AR.localOnly&&a.chapter!==rule.chapter)return arStop('已离开目标章节');
    if(AR.owner!==JSON.stringify(snap.seed))return arStop('训练家已切换');
    if(snap.dexCaught?.includes(rule.id)||snap.dexShiny?.includes(rule.id)||
       AR.checkedMons!==snap.mons&&snap.mons.some(m=>m.i===rule.id&&!AR.owned.has(m.u))){
      const why='已捕获'+PCP.huntNames.get(rule.id);
      arStop(why);
      mapActions.capture441.finish(why,AR.capture441);return;
    }
    AR.checkedMons=snap.mons;
    if(!AR.repeat&&(a.gifts?.[rule.key]||snap.wildGifts?.[rule.key])){
      AR.repeat=true;AR.lastMap=null;
    }
    const readPlan=t=>PCP.firstEventPlan(rule,a,snap,t,isShinyBattleNow(S),AR.repeat,false);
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
    plan=PCP.eventArrival(rule,a,snap,now,plan,window.__pcpEventChapters?.());
    const allowed=()=>{
      const at=Date.now(),live=arReadSave(false,true),view=eventView227(live,rule.id);
      if(!view||owner179(live)!==AR.owner105||live.adv.chapter!==a.chapter||
         view.dexCaught?.includes(rule.id)||view.dexShiny?.includes(rule.id)||
         live.adv.battle?.roam||isShinyBattleNow(live)||PCP.wildShinyEnemy(live.adv)||
         arCheckHandoff(live).yield||!tabOwner.tick())return false;
      if(live===S)return readPlan(at).act===original&&PCP.eventArrival(rule,a,snap,at,plan,window.__pcpEventChapters?.()).act===plan.act;
      const fresh=PCP.firstEventPlan(rule,live.adv,view,at,false,AR.repeat,false);
      return fresh.act===plan.act&&PCP.eventArrival(rule,live.adv,view,at,fresh,window.__pcpEventChapters?.()).act===plan.act;
    };
    if(plan.act==='stop'){
      return arStop(plan.why);
    }
    if(plan.act==='wait'&&!a.event&&!a.pending&&!isShinyBattleNow(S)&&
       !PCP.eventOpen104(rule,snap,now)&&
       (AR.repeat||!a.nodes?.some((n,i)=>i>=a.node&&n?.type==='static'&&n.once===rule.key&&+n.id===rule.id))){
      const why=PCP.huntNames.get(rule.id)+'本时段已结束';
      arStop(why);
      mapActions.capture441.finish(why,AR.capture441);return;
    }
    if(plan.act==='wait'){AR.nextAt=now+800;say(plan.why);return}
    if(!rule||document.querySelector('#modal-root .modal,#evt-pick.open')||mapActive()||panelActive)return;
    const valid=()=>AR.on&&AR.epoch===epoch&&mapActions.capture441.live(AR.capture441)&&!paused&&!pureAFK&&!document.hidden&&!dead()&&
      !window.__pcpWildHandoff?.().yield&&!conflict103()&&navigator.onLine!==false&&allowed();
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
    if(window.__pcpRoamActive222?.())return;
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
  // Only observe the map while open. Select an existing target without
  // starting a run or changing the game's own map selection.
  let routeCard,mapRoot,mapFrame=0,mapNative;
  const mapWatch=new NativeObserver(queueMap);
  function queueMap(){
    if(mapRoot&&!mapFrame)mapFrame=window.requestAnimationFrame(()=>{mapFrame=0;paintMap()});
  }
  function paintMap(){
    const ch=parsedSave()?.adv?.chapter;
    const action=mapRoot?.querySelector('.mp-act .mp-go[data-go="'+Number(ch)+'"]')?.closest('.mp-act');
    if(!action||pureAFK||paused||document.hidden||dead()){
      routeCard?.remove();mapNative?.removeAttribute('data-pcp-native-tip');mapNative=null;return;
    }
    if(mapNative!==action){mapNative?.removeAttribute('data-pcp-native-tip');mapNative=action}
    const rows=tgts().filter(t=>t.x||t.hunt);
    const stone=window.__pcpStoneTarget?.();
    const progress=stone&&window.__pcpFarm?.find(x=>x.stoneKey===stone.key||stone.x?.gems?.includes(x.stoneKey));
    const lock=window.__pcpWildLockState?.()?.lock;
    const localLock=saveApplied===saveSequence&&lock&&lock.ci===Number(ch)&&lock.seed===saveSnapshot?.seed?.since+':'+saveSnapshot?.seed?.id;
    const tip=[localLock?'✨ 已预约 '+(lock.nm||'异色'):'',progress?.short?progress.short+(Number.isFinite(progress.progress)?' '+(stone.x?.kind==='drop'&&!stone.x?.pred?' 下次 '+progress.progress.toFixed(2):' '+Math.round(progress.progress))+'%':''):rows.length?'可刷 '+rows.length+' 项':''].filter(Boolean).join(' · ');
    if(tip){if(action.dataset.pcpNativeTip!==tip)action.dataset.pcpNativeTip=tip}else action.removeAttribute('data-pcp-native-tip');
    if(!rows.length){routeCard?.remove();return}
    if(!routeCard){
      routeCard=document.createElement('details');routeCard.dataset.pcp='map-targets';
      routeCard.style.cssText='margin:3px 0;padding:4px;border-radius:10px;background:#122132;color:#d1e5fb;font:600 12px/1.4 system-ui';
      routeCard.onclick=e=>{
        const b=e.target.closest?.('[data-target]');if(!b)return;e.stopPropagation();
        if(busy||AR.armed||AR.on||AR.moving||pureAFK||paused||!mapActions.canYield()||!tgts().some(t=>t.v===b.dataset.target))return;
        AR.look304=null;AR.epoch=(AR.epoch||0)+1;AR.tgt=b.dataset.target;AR.user=true;AR.pickChapter=parsedSave()?.adv?.chapter;AR.why='';
        window.__pcpSetMini?.(false);arPaint();queueMap();
        const bar=ar.closest('[data-pcp=minbar]');if(bar)bar.scrollTop=bar.scrollHeight;
      };
    }
    if(routeCard.parentNode!==mapRoot)mapRoot.append(routeCard);
    const blocked=busy||AR.armed||AR.on||!!AR.moving||!mapActions.canYield();
    const sig=JSON.stringify([ch,blocked,AR.tgt,rows.map(t=>t.t)]);
    if(sig===routeCard.dataset.state)return;
    routeCard.dataset.state=sig;routeCard.replaceChildren();
    const title=document.createElement('summary');title.textContent=blocked?'本章目标 · 进行中':'本章可刷 · '+rows.length+' 项';title.style.width='100%';routeCard.append(title);
    for(const t of rows){
      const b=document.createElement('button');b.type='button';b.dataset.target=t.v;b.disabled=blocked;
      b.textContent=t.x?'💎 '+t.x.gems.map(g=>window.__pcpFarmLabel(g)).join('＋'):t.v==='pump'?'特大南瓜精':t.t.split('·')[0].trim();
      if(t.hunt)b.textContent='✨ '+PCP.huntNames.get(t.hunt);
      b.title=t.t;b.setAttribute('aria-pressed',String(t.v===AR.tgt));
      b.style.cssText='min-height:34px;border:1px solid #50718b;color:white;padding:4px 7px;border-radius:8px;font:inherit;background:'+(t.v===AR.tgt?'#176052':'#213650');
      routeCard.append(b);
    }
  }
  function bindMap(){
    mapWatch.disconnect();
    mapRoot=paused||pureAFK||dead()||document.hidden?null:document.querySelector('#screen-map.active');
    if(mapRoot){mapWatch.observe(mapRoot,{subtree:true,childList:true});queueMap()}
    else{routeCard?.remove();mapNative?.removeAttribute('data-pcp-native-tip');mapNative=null}
  }
  watchScreen('screen-map',bindMap);
  onWin('pcp-afk',bindMap);
  onWin('pcp-save-ready',queueMap);
  window.__pcpRouteReady=()=>{arSig='';arPaint();queueMap()};let arSig='';let arSlow=0;function refreshReset(){if(dead()||paused||document.hidden)return;if((pureAFK||Date.now()<PERF.until)&&(++arSlow%3))return;if(!AR.on){const targets=tgts();const s=JSON.stringify([PCP.ugOwner(saveSnapshot),parsedSave()?.adv?.chapter,parsedSave()?.team,parsedSave()?.mega?.qb,AR.look304?parsedSave()?.stats?.battles:null])+'|'+targets.map(t=>t.v+t.t).join('|')+AR.why+JSON.stringify(QCACHE)+Math.floor(Date.now()/60000);if(s!==arSig){arSig=s;arPaint(targets)}}}
  onWin('pcp-roam226',()=>arPaint());
  window.addEventListener('pcp-save-ready',refreshReset);
  hudInterval(refreshReset,60000);
  // 0.2.9.15：重置+自动收回悬浮条大框脚部；灰底白字；去掉右下角独立浮层
  try{const old=document.querySelector('[data-pcp=rstdock]');if(old)old.remove()}catch(_){}
  el.style.cssText='min-height:28px;height:28px;border-radius:7px;font:700 12px/1 sans-serif;padding:0 10px;border:1px solid #8a93a8;background:#4a5568;color:#fff;cursor:pointer;flex:none';
  ar.style.cssText='display:flex;flex:1 1 150px;min-width:0;flex-wrap:wrap;gap:5px;align-items:center';
  window.__pcpEnsureFoot=(line)=>{
    if(!line||!line.isConnected)return;let foot=line.querySelector('[data-pcp=foot]');
    if(!foot){foot=document.createElement('div');foot.setAttribute('data-pcp','foot');foot.className='pcp-foot';
      line.appendChild(foot)}
    if(el.parentNode!==foot)foot.insertBefore(el,foot.firstChild);
    if(ar.parentNode!==foot)foot.appendChild(ar)
    const display=window.__pcpIsOpen?.()?'none':'flex';if(foot.style.display!==display)foot.style.display=display;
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
    AR.look304=null;AR.user=true;AR.tgt=t.v;AR.pickChapter=S.adv.chapter;AR.loopRetry106=!!detail?.loopRetry;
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
    const activeRaid=A.battle?.megaRaid||A.zone?.mch||null;let raidPred=null;if(R&&LIVE.raids&&activeRaid){for(const rd of LIVE.raids){if(rd.key!==activeRaid)continue;if(own(S,rd.key,false)&&own(S,rd.key,true))continue;const rn=S.mega?.r?.[rd.key]??0;const rate=rd.gem??LIVE.raidGem??0.03;
      const next=PCP.predictRaid(R,rd.key,rn,rate,LIVE.raidShiny??.1,S.mega,rd.shiny,rd.gem!=null)?.stone;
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
    return {ok:false,next,known:ok!=null,text:(ok==null?'\u5f53\u524d\u5929\u6c14\u672a\u77e5\uff0c\u65e0\u6cd5\u786e\u8ba4\u4f1a\u51fa\uff01':'\u5f53\u524d'+(w==='day'?'\u9ed1\u5929':w==='night'?'\u767d\u5929':'\u5929\u6c14\u4e0d\u5bf9')+'\uff0c\u4e0d\u4f1a\u51fa\uff01')+' \u4e0b\u6b21\u53ef\u5237\uff1a\u5317\u4eac\u65f6\u95f4 '+bj};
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
  function legCnt(S,h){
    const c=(h.mcap?S?.mcTries:S?.cxTries)?.[h.zid],special=h.c2||h.mcap;
    const z=S?.adv?.zone,b=S?.adv?.battle;
    const activeFoe=z||b?.zone!=null?String(b?.enemies?.[0]?.id??z?.foe??z?.id??b?.zone):'';
    const known=h.mcap?c!=null:h.c2?(c!=null||Boolean(S?.cxTries&&String(z?.id??'')===String(h.zid))):
      Boolean(S?.legTries&&(Object.hasOwn(S.legTries,h.foe)||!z||activeFoe===String(h.foe)));
    return {v:Math.max(0,Math.floor(+(special?c?.tries:S?.legTries?.[h.foe])||0)),caught:!!(special&&c?.caught),known};
  }
  function legKey(zid,foe,elite,chroma){return zid+':'+foe+(elite?':e'+elite:'')+(chroma===2?':c2':'')}
  // Count only observed transitions. Game increments battles at start, wins at
  // victory, and cx.tries only when a ball is actually rolled.
  function settle92(S,h,Z,uid){
    const b=S.stats?.battles,w=S.stats?.wins,turn=+(Z.tries||1);
    const ids=S.road?.length?S.road:S.eventTeams?.['zone:'+h.zid]?.length?S.eventTeams['zone:'+h.zid]:S.team;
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
    const mcap=!!z.mcap;
    return {zid,foe,elite,chroma,mcap,c2:chroma===2,key:legKey(zid,foe,elite,chroma)+(mcap?':mc':''),live,enemy};
  }
  function legNote(S){try{
    if(!S||!S.adv)return;const A=S.adv,Z=A.zone&&typeof A.zone==='object'?A.zone:null,bt=A.battle&&typeof A.battle==='object'?A.battle:null;
    const now=Date.now();
    syncLeg201(S);
    for(const key of Object.keys(LEG)){const h=LEG[key];if(!h||h.foe==null)continue;const c=legCnt(S,h);if(!c.known)continue;const v=c.v;
      if(h.prev==null){h.prev=v;h.base=v;h.rolls=h.rolls||0;h.wasCaught=c.caught;continue}
      if(v>h.prev){h.rolls=(h.rolls||0)+(v-h.prev);h.prev=v;h.changed=now}
      else if(v<h.prev){if(v===0&&!h.c2&&!h.mcap){h.rolls=(h.rolls||0)+1;h.caught=(h.caught||0)+1;h.base=0}h.prev=v;h.changed=now}
      if((h.c2||h.mcap)&&c.caught&&!h.wasCaught&&!(v>h.prev)){h.caught=(h.caught||0)+1}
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
    let h=LEG[key];if(!h){h=LEG[key]={foe,zid,c2:chroma===2,mcap:info.mcap,attempts:0,rolls:0,cyc:[]};const c=legCnt(S,h);if(c.known){h.prev=c.v;h.base=c.v;h.wasCaught=c.caught}}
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
  function catchOdds305(p){
    if(!(p>0&&p<=1))return '';
    const q=x=>p===1?1:Math.ceil(Math.log1p(-x)/Math.log1p(-p));
    return '50% 约 '+q(.5)+' 把 · 90% 约 '+q(.9)+' 把';
  }
  function pity305(S,limit,left=left441(S,limit)){
    return !left?'':left===1?'下一球保底':'最多再投 '+left+' 球保底';
  }
  function left441(S,limit){
    const ev=S?.adv?.event;
    if(!ev?.reg||!Number.isInteger(limit)||limit<=0)return null;
    if(ev.date==='fete15'){
      const n=S.fete15?.pity?.[ev.reg]??0;
      return S.fete15&&Number.isInteger(n)&&n>=0&&n<limit?limit-n:null;
    }
    if(!/^\d{4}-\d{2}-\d{2}$/.test(ev.date))return null;
    const p=S.raids?.pity?.[ev.reg];
    if(!S.raids||p&&p.date===ev.date&&(!Number.isInteger(p.n)||p.n<0||p.n>=limit))return null;
    return limit-(p?.date===ev.date?p.n:0);
  }
  function raidCapture441(S,k){
    const limit=k?.RAID_PITY,left=left441(S,limit);
    if(!left||!(k?.RAID_CATCH>0))return '保底进度待同步';
    const bf=legBuff(S),rate=left===1?1:k.RAID_CATCH*bf.mult;
    return '胜后第 '+(limit-left+1)+' 球 '+pctL(rate)+' · '+pity305(S,limit,left)+(left>1&&bf.name?' · '+bf.name:'');
  }
  function roamCapture441(S,k){
    if(S.bag166?.['master-ball']>0)return '胜后大师球 100%';
    const bf=legBuff(S);
    return '胜后每球 '+pctL((k?.ROAM_CATCH??.04)*bf.mult)+(bf.name?' · '+bf.name:'');
  }
  function clockText441(end,now,label){
    if(now>=end)return '已'+label+'，等游戏刷新';
    const m=Math.ceil((end-now)/60000),pad=n=>String(n).padStart(2,'0');
    return '北京时间 '+PCR.HM(end)+' '+label+' · 余 '+pad(Math.floor(m/60))+'时'+pad(m%60)+'分';
  }
  // The game advances away battles from lastTick, even when the HUD has just
  // reread the save. A fresh read must never renew an old event.
  function bossWindow445(S,rule,now,program){
    const a=S.adv,b=a.battle,z=a.zone,key=b?.megaRaid||z?.mch;
    const tick=Number.isSafeInteger(S.lastTick)&&S.lastTick>0?S.lastTick:0;
    if(key){
      if(z?.mch&&b&&z.mch!==b.megaRaid)return {stale:true};
      if(b&&rule&&b.enemies?.[0]?.id!=null&&+b.enemies[0].id!==rule.mega)return {stale:true};
      if(rule?.shiny&&PCP.ownCnt(S.mega,rule.key,true)>0)return {stale:true};
      const slot=Math.floor(now/3600000);
      if(tick&&Math.floor(tick/3600000)!==slot||rule&&(rule.key!==key||!PCP.raidHour445(key,now)))return {stale:true};
      if(!tick||!rule)return {stale:true,pending:true};
      return {end:(slot+1)*3600000,label:'换时段'};
    }
    if(b?.raid){
      const date=a.event?.date;
      if(date==='fete15')return {};
      if(!date||date!==PCP.ugDate(now))return {stale:true};
      return {end:PCR.nextParis(null,0,0,now),label:'换日'};
    }
    if(PCP.megaIds417.includes(+z?.id)){
      const day=PCP.ugDate(now),event=PCP.megaEvent417(program,day);
      if(!day||new Date(day+'T12:00:00Z').getUTCDay()!==2||tick&&PCP.ugDate(tick)!==day||
         event&&event.id!==+z.id||b?.zone!=null&&+b.zone!==+z.id)return {stale:true};
      return {end:PCR.nextParis(null,0,0,now),label:'结束'};
    }
    return {};
  }
  function legLines(F,S,b){
    const out=[];try{
    const A=S&&S.adv||{},Z=A.zone&&typeof A.zone==='object'?A.zone:null;
    const zid=String(b.zone!=null?b.zone:(Z&&Z.id!=null?Z.id:''));
    const foe=String((b.enemies&&b.enemies[0]&&b.enemies[0].id)||(Z&&Z.foe)||zid);
    const wb=zid==='493'||foe==='493';
    const elite=+(b.elite||(Z&&Z.elite)||0),chroma=+(b.chroma||Z?.chroma||0);
    const shiny=!!(b.enemies&&b.enemies[0]&&b.enemies[0].shiny)||chroma>0;
    const nm=legName(foe);
    if(Z?.mcap){
      const c=legCnt(S,{mcap:true,zid});
      return [{icon:'🎯',txt:'普通捕捉 · '+nm+' · '+(c.caught?'已捕获':'投球 '+c.v+' 次 · 胜后每球 1%')}];
    }
    const kind=wb?'世界首领':elite&&!chroma?'精英 '+elite+' 档':'传说区域首领';
    if(elite&&!chroma){out.push({icon:'🎯',txt:kind+'：'+nm+'（精英战不抓宝可梦，只拿奖励）'});return out}
    if(chroma===1){out.push({icon:'🎯',txt:'异色战 · '+nm+' · 旧阶段记录，请以实际投球为准'});return out}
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
    l3+=' · 每次投球独立估算';
    out.push({icon:'⏱️',txt:l3});
    const noWin=(done>=3&&wins===0&&sim==null)||(sim===0&&!(done>=3&&wins>0));
    let l4;
    if(noWin)l4='胜率样本不足，先检查队伍';
    else{const wr=done>=3&&wins>0?wrObs:(sim!=null?sim:1);
    const p=Math.max(1e-6,Math.min(1,wr*cc.p));const exp=1/p;
    l4='从现在起 · '+catchOdds305(p)+' · 平均 '+Math.round(exp)+' 把';
    if(avg){const sec=exp*avg;const t=x=>{const mi=x/60;return mi<1?'不到 1 分钟':mi<60?Math.round(mi)+' 分钟':(mi/60).toFixed(1)+' 小时'};
      l4+=' · 平均约 '+t(sec)}
    if(done>=3&&wins===0&&sim!=null)l4+='（还没打赢过，先按模拟胜率估）';
    else if(done<3&&sim==null)l4+='（先按每轮都赢估）'}
    out.push({icon:'⌛',txt:l4});
    }catch(e){out.push({icon:'🎯',txt:'传说首领统计暂时读不出来'})}
    return out}
  function lines(F,S){const onlyActive=arguments[2]===true,L=[];if(!F)return L;
    const target=window.__pcpStoneTarget?.();
    if(onlyActive&&!target)return L;
    if(!onlyActive&&F.battle&&typeof F.battle==='object'){const b=F.battle;
      if(b.raid||b.roam){
        if(!boss201?.isConnected&&(!b.raid||!bossWindow445(S,null,Date.now()).stale))L.push({icon:'🎯',txt:b.raid?'团体战首领 · '+raidCapture441(S,LIVE.k):'游走传说 · '+roamCapture441(S,LIVE.k)});
      }
      else if(b.zone&&(!PCP.megaIds417.includes(+b.zone)||!boss201?.isConnected&&!bossWindow445(S,null,Date.now(),program8()).stale))L.push(...legLines(F,S,b))}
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
    if(!onlyActive&&F.raidPred){
      const r=F.raidPred,active=S?.adv?.battle?.megaRaid||S?.adv?.zone?.mch;
      if(active===r.g&&!bossWindow445(S,LIVE.raids?.find(x=>x.key===active),Date.now()).stale){
        const short=(LIVE.gz[r.g]||r.g).replace(/进化石/,'石');
        L.push({icon:'⚔️',chapter445:true,stoneKey:r.g,here:true,short,left:r.left,txt:`团体战${short}·已打${r.n}场·按连胜估算再${r.left}场掉${r.sh?'异色':'普通'}石`,progress:100*r.n/(r.n+r.left),sub:stoneEta('r:'+r.g,r.left,'出石头')||undefined});
      }
    }

    return L}
  // 速度优先用最近 5–10 场的真实涨经验（只记队伍里宝可梦的等级/经验/阶，存在本机 localStorage）；不够就按规则模拟速度（关动画、凰梨果开、在线、不跳过阿戴克、自动换人关）。
  let LVH=[],lvOwner='',lvlProcessed;
  function prepareLv465(){
    if(!saveLv||lvlProcessed===saveLv)return;
    lvlProcessed=saveLv;
    const owner=PCP.ugOwner(saveSnapshot);
    if(owner!==lvOwner){
      lvOwner=owner;LVH=[];
      try{const rows=owner&&JSON.parse(localStorage.getItem('pcpLvHist:'+owner)||'[]');if(Array.isArray(rows))LVH=rows.slice(-12)}catch{}
    }
    if(!owner)return;
    if(saveLvObservation){
      const {b,team}=saveLvObservation,it=saveSnapshot.items||{};
      saveLvObservation=null;
      const cf=Object.keys(it).filter(k=>/candy/i.test(k)).sort().map(k=>k+':'+(+it[k]||0)).join('|');
      const last=LVH[LVH.length-1];
      if(!last||last.b!==b||last.cf!==cf){
        const m=Object.create(null);
        for(const x of team)m[x.uid]=[x.level,Math.round(+x.xp||0),x.r,x.slot,x.buddy,x.id];
        LVH.push({t:Date.now(),b,m,cf});if(LVH.length>12)LVH.shift();
        try{localStorage.setItem('pcpLvHist:'+owner,JSON.stringify(LVH))}catch{}
      }
    }
    for(const x of saveLv.list||[]){
      const rate=lvRateFromHist(x.uid,x);
      if(!(rate>0)||!(x.rate>0))continue;
      const scale=x.rate/rate;x.est=false;
      for(const key of ['green','full']){
        const target=x[key];if(target?.h!=null&&!target.done)x[key]={L:target.L,h:target.h*scale};
      }
      x.rate=rate;
    }
  }
  function lvRateFromHist(uid,current){let dt=0,dx=0,pairs=0,prevIndex=-1,prevRem;const rem=(l,x,r)=>window.PCC.xpTo({l,x,r},100,saveLv?.mult);
    for(let i=1;i<LVH.length;i++){const a=LVH[i-1],b=LVH[i];if(!a.m||!b.m||!a.m[uid]||!b.m[uid])continue;if((a.cf||'')!==(b.cf||''))continue;const gap=b.t-a.t;if(gap<=0||gap>15*60000)continue;const ga=a.m[uid],gb=b.m[uid];if(ga[2]!==gb[2]||gb[0]<ga[0])continue;
      if(current&&(ga[3]!==gb[3]||ga[4]!==gb[4]||ga[5]!==gb[5]||gb[5]!==current.id||gb[2]!==current.r||gb[3]!==current.slot||gb[4]!==current.buddy))continue;
      const ra=prevIndex===i-1?prevRem:rem(ga[0],ga[1],ga[2]),rb=rem(gb[0],gb[1],gb[2]);prevIndex=i;prevRem=rb;if(ra==null||rb==null)continue;const d=ra-rb;if(!(d>0))continue;dt+=gap;dx+=d;pairs++}
    const mins=dt/60000;if(mins<20||pairs<2)return null;return dx/(dt/3600e3)}

  const hmTxt=h=>{const mm=Math.max(0,Math.ceil(h*60));if(mm<1)return '不到1分';const hh=Math.floor(mm/60),m2=mm%60;return hh?(m2?`${hh}小时${m2}分`:`${hh}小时`):`${m2}分`};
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
    prepareLv465();
    const targets=new Map(saveLv.list.map(m=>[String(m.uid),m]));
    // Only passenger slots have an ETA. A capped leader can be at the very end of the box.
    const missing=new Set(ids.filter((id,i)=>i>0&&id&&!targets.has(id)));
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
      if(i===0||!id){slots[i].removeAttribute('data-pcp-native-eta');return null}
      const x=targets.get(id);
      const m=x||capped.get(id);
      if(!m){slots[i].removeAttribute('data-pcp-native-eta');return null}
      const label=window.__pcpSP?.sp?.[x?x.id:m.i]?.n||slots[i].querySelector('.name,.nm,.slot-name')?.textContent||'第 '+(i+1)+' 位';
      const row=[label+(x?.sh||m.s?' ✨':''),m.l>=100?'可换人':!x?.green?'不喂':x.green.done&&!x.dose?'未分糖':eta(x.green,'可喂'),m.l>=100?'已满级':eta(x?.full,'已满级'),x?.green?.L||'',x?.est,m.l];
      const tip=m.l>=100?'满级 · 可换人':!x?.green?'不喂 · 满级 '+row[2]:x.green.done?(x.dose?'可以喂糖':'本批未分糖'):x?.green?.L?x.green.L+'级 · '+row[1]:row[2];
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
      teamFold.style.cssText='display:block;box-sizing:border-box;margin:8px auto 0;padding:0 8px;max-width:690px;width:100%';
      const summary=document.createElement('summary');
      summary.setAttribute('aria-label','练级详情');
      summary.style.cssText='display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:2px;list-style:none;cursor:pointer;border:1px solid #38516a;border-radius:10px;background:#142133;overflow:hidden;padding:6px 1px;font:600 12px/1.45 system-ui;text-align:center';
      teamFold.append(summary,teamEta);
      teamFold.ontoggle=()=>{if(teamFold.open)renderTeamEta()};
    }
    if(teamEta.parentNode!==teamFold)teamFold.append(teamEta);
    if(teamFold.parentNode!==host.parentNode||teamFold.nextElementSibling!==host)host.before(teamFold);
    const sig=saveLv.mode+JSON.stringify(rows),summary=teamFold.firstElementChild;
    if(summary.dataset.sig!==sig){
      summary.dataset.sig=sig;
      summary.style.gridTemplateColumns='repeat('+rows.length+',minmax(0,1fr))';
      summary.replaceChildren(...rows.map(([name,g,f,line,est,level])=>{
        const box=document.createElement('span'),label=document.createElement('span'),status=document.createElement('b');
        box.style.cssText='min-width:0;overflow:hidden;white-space:nowrap';
        label.style.cssText='display:block;text-overflow:ellipsis;overflow:hidden;color:#deebfa;font-size:11px';
        label.textContent=name.endsWith(' ✨')?'✨'+name.slice(0,-2):name;
        status.style.cssText='display:block;font-variant-numeric:tabular-nums;font-size:11px;color:'+(g==='可喂'?'#81f8b4':level>=100?'#ffd378':'#94d6ff');
        // Never hide the remaining XP time behind a feeding policy.
        const fullOnly=level<100&&(!line||line===100||g==='未分糖');
        const wait=fullOnly?f:g;
        status.textContent=wait==='可喂'?'可喂糖':wait.replace('小时','时').replace('不到1分','<1分');
        const goal=document.createElement('small');
        goal.style.cssText='display:block;font-size:10px;line-height:1.5;color:'+(fullOnly?'#add7ff':'#99d9b3');
        goal.textContent=level>=100?'已满级':fullOnly?(g==='未分糖'?'满级 · 未分糖':'满级 · 不喂'):(saveLv.mode==='yellow'?'黄线 ':'红线 ')+line+'级';
        box.title=name+' · '+(fullOnly?'不喂糖到 100 级':level>=100?'已满级':line+' 级喂糖')+' · '+(est&&level<100?'预计 ':'')+status.textContent;
        box.setAttribute('aria-label',box.title);
        box.append(label,status,goal);return box;
      }));
    }
    if(!teamFold.open||teamEta.dataset.sig===sig)return;
    teamEta.dataset.sig=sig;teamEta.replaceChildren();
    const cell=(text,color,align='right')=>{
      const el=document.createElement('span');el.style.color=color;el.style.textAlign=align;
      el.textContent=text;teamEta.append(el);return el;
    };
    cell('当前等级','#aebfd4','left');cell(saveLv.mode==='yellow'?'黄线':'红线',saveLv.mode==='yellow'?'#ffe18c':'#ffabab');cell('不喂到满级','#accbff');
    for(const [name,g,f,line,est,level] of rows){
      const row=document.createElement('div');
      row.style.cssText='grid-column:1 / -1;display:grid;grid-template-columns:subgrid;align-items:center;border-top:1px solid #304357;padding:5px 0';
      const who=cell(name+' · '+level+'级','#f6f9ff','left');
      const green=cell(line===100?'不分糖':g==='可喂'?'现在':g.replace('小时','时'),'#7fe1b6');
      if(line&&line<100&&g!=='可喂'){
        const hint=document.createElement('small');hint.textContent='到 '+line+' 级';
        hint.style.cssText='display:block;font-weight:400;opacity:.9';green.append(hint);
      }
      row.append(who,green,cell(f.replace('小时','时'),'#d7e8ff'));
      if(!CSS.supports('grid-template-columns','subgrid'))row.style.gridTemplateColumns='1.25fr 1fr 1fr';
      teamEta.append(row);
    }
    cell('同队共用一份糖，第一位不分。满级时间按不喂糖、持续获得经验估算。','#aebfd4','left').style.gridColumn='1 / -1';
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
    const learners=T?.list?.filter(x=>!x.lead);if(!learners?.length){if(box)box.remove();return}
    if(!box){box=document.createElement('div');box.setAttribute('data-pcp','lvbox');box.className='pcp-lv'}
    const foot=line.querySelector('[data-pcp=foot]');if(foot){if(box.nextSibling!==foot)line.insertBefore(box,foot)}else if(box.parentNode!==line)line.appendChild(box);
    const sp=window.__pcpSP&&window.__pcpSP.sp||{};const GAME='https://pokecatch-online.app/assets/';
    const cell=(v,c,nm)=>v==null?'':v.done?`<i class="${c} ok">${v.L}级已到</i>`:`<i class="${c}">${v.L}级 ${v.blocked?'暂不可估':hmTxt(v.h)}</i>`;
    let folded=false;try{folded=localStorage.getItem('pcpLvFold')==='1'}catch(_){}
    box.classList.toggle('fold',folded);
    const lvHtml=`<button type="button" class="pcp-lv-toggle" aria-expanded="${!folded}" title="展开或收起练级进度">${folded?'练级 ▸':'练级 ▾'}</button>`+(folded?'':learners.map(x=>{const n=(sp[x.id]&&sp[x.id].n)||'';
      const dose=!x.green?'这只先不喂':x.dose?`${x.dose.ready?'已到':'到线后'}：${window.PCC.candyText(x.dose)} → 100级`:'参考线 · 本批未分糖';
      return `<span class="pcp-lc" title="${n} ${x.l}级 ${x.r}阶 · ${dose}"><img src="${GAME}pokemon/${x.sh?'shiny/':''}${x.id}.png" alt="${n}"><i style="color:${T.mode==='yellow'?'#ffe18c':'#ffabab'}">${T.mode==='yellow'?'黄':'红'}${x.green?'':' · 不喂'}</i>${cell(!x.green||x.green.done&&!x.dose?x.full:x.green,'g')}${x.dose?.ready?`<i class="g">${dose}</i>`:''}</span>`}).join(''));
    if(box.dataset.html===lvHtml)return;box.dataset.html=lvHtml;box.innerHTML=lvHtml;
    box.querySelector('.pcp-lv-toggle').onclick=e=>{e.stopPropagation();try{localStorage.setItem('pcpLvFold',folded?'0':'1')}catch(_){}window.__pcpPaintLv(line);line.dispatchEvent(new Event('pcp-hud-layout'))};};
  // Evaluate on accepted saves, even between battles or while the route worker
  // is busy. This is display-only and never starts a simulation.
  let boss201,mini201,hadZone201=false;
  function estimate307(pair,chroma){
    const p=chroma===2 ? .01 : 3/255;
    if(!(pair.rate>0&&pair.balls>=3))return null;
    const quantile=x=>Math.ceil(Math.log1p(-x)/Math.log1p(-p));
    const duration=x=>Math.ceil(quantile(x)*60/pair.rate);
    return {half:duration(.5),high:duration(.9),n:quantile(.5),cap:Math.round(100*(1-(1-p)**Math.floor(pair.rate*8)))};
  }
  function window308(s,rate,minutes,now){
    const active=s.buffs?.capture;
    const current=active?.until>now&&!(active.side==='from'&&s.linkSide308==='to')?active:null;
    const n=Math.floor(rate*minutes/60);
    const chance=(m,k=n)=>1-(1-3*m/255)**k*(1-3/255)**(n-k);
    const pct=x=>(100*x).toFixed(1)+'%';
    const gold='golden-razz-berry',red='razz-berry';
    const mult=current?.key===gold?1.5:current?.key===red?1.25:1;
    const k=current?Math.min(n,Math.floor(rate*(current.until-now)/3600000)):0;
    const keep=chance(mult,k);
    const opts=[[red,1.25,'蔓莓果'],[gold,1.5,'金色蔓莓果']];
    const can=opts.filter(([key,m])=>m>=mult&&+s.bag166?.[key]>0&&chance(m)>keep);
    const pick=can.find(([,m])=>chance(m)>=.5);
    const note=!n?'预计不足1球，先提速':keep>=.5?'不追加也有五成机会':pick?'五成方案 · 1颗'+pick[2]:can.length?'现有果也不到五成，省果可延长时间':'不建议为了刷新吃果';
    const report='约'+n+'球 · 不追加 '+pct(keep)+' · '+opts.map(([key,m,name])=>name+' '+pct(chance(m))+(+s.bag166?.[key]>0?'':current?.key===key&&k===n?'（生效中）':'（缺）')).join(' · ');
    return {n,keep,report,note,replace:current&&can.some(([key])=>key!==current.key)};
  }
  function target308(job,host,rate){
    const select=document.createElement('select'),detail=document.createElement('div');
    select.setAttribute('aria-label','离线目标时长');
    select.style.cssText='font:inherit;color:#163659;background:#def6ff;border:0;border-radius:6px;padding:5px';
    for(const m of [5,10,15,20,60]){
      const opt=document.createElement('option');opt.value=String(m);opt.textContent=m+'分钟';select.append(opt);
    }
    select.value='15';
    const render=()=>{
      const s=parsedSave();
      if(!s||job!==away306)return;
      const minutes=Number(select.value),r=window308(s,rate,minutes,Date.now());
      job.goal308=minutes;
      detail.textContent=r.report+'。'+r.note+(r.replace?'。换果会覆盖当前效果':'');
    };
    host.append('当前队 · 目标 ',select,detail);
    select.onchange=render;select.onclick=e=>e.stopPropagation();render();
    job.refresh308=render;
  }
  function lead308(job,zone,pair){
    const box=document.createElement('details'),cap=document.createElement('summary'),tip=document.createElement('div');
    cap.textContent='比首发和树果';cap.style.cssText='cursor:pointer;padding:7px 0;color:#9cf7ee';
    box.append(cap,tip);job.panel.append(box);
    box.ontoggle=async()=>{
      if(!box.open||box.dataset.ran||job!==away306)return;
      const raw=rawSave();
      if(!raw||raw!==saveRaw||saveApplied!==saveSequence){tip.textContent='等待同步，请稍后展开';return}
      box.dataset.ran='1';
      const status=document.createElement('div');
      status.textContent='比较现队首发和自动换人…';
      tip.replaceChildren(status);
      const berry=document.createElement('div');
      if(!zone.chroma&&pair.balls>=3)target308(job,berry,pair.rate);
      tip.append(berry);
      let w,timer;
      const done=text=>{
        w?.terminate();clearTimeout(timer);
        if(job.stop308===done)job.stop308=null;
        status.textContent=text||'';
      };
      job.stop308=done;
      try{
        w=await createPCPWorker('away306.js');
        if(job!==away306||job.stop308!==done||!box.isConnected){w.terminate();return}
        timer=setTimeout(()=>done('对比超时，保留当前设置'),25000);
        w.onerror=()=>done('首发对比暂不可用');
        w.onmessage=({data:d})=>{
          const row=d.speed;
          if(d.error||!row||String(d.target)!==zone.foe||row.partial)return done(d.error||'未比完，保留当前设置');
          const {current,best,size,ongoing}=row;
          const faster=best.balls>=4&&best.rate>current.rate*1.1;
          const desc=x=>Math.round(x.rate)+'球/时';
          const suggestion=faster?'可试'+legName(best.id)+'首发 · 自动换人'+(best.on?'开':'关')+' · '+desc(current)+' → '+desc(best):current.balls>=3?'保留当前首发和换人设置':'胜场太少，请先检查队伍';
          const med=faster?estimate307(best,zone.chroma)?.half:0;
          const when=med&&med<=480?' · 无果约'+med+'分达50%':'';
          done('试了'+size+'只首发 · '+suggestion+when+(ongoing?'（含当前战斗）':''));
          if(faster&&!zone.chroma){
            const fasterLine=document.createElement('div');
            const current=job.refresh308;
            const update=()=>{current?.();fasterLine.textContent='推荐队 · '+window308(parsedSave(),best.rate,job.goal308||15,Date.now()).report};
            job.refresh308=update;const select=berry.querySelector('select');if(select)select.onchange=update;
            berry.append(fasterLine);update();
          }
        };
        w.postMessage({speed:true,raw});
      }catch{done('模拟器加载失败')}
    };
  }
  function plan307(job,d,zone){
    const pair=d.pairs.find(x=>x.on===d.on),other=d.pairs.find(x=>x!==pair);
    const estimate=estimate307(pair,zone.chroma),alt=estimate307(other,zone.chroma);
    const rates=d.pairs.map(x=>(x.on?'开':'关')+Math.round(x.rate)+'球/时').join(' · ');
    const change=alt&&other.rate>pair.rate*1.1;
    const advice=change?'可试'+(other.on?'开启':'关闭')+'自动换人':estimate?'保持当前设置':'先检查队伍和盒子';
    const fmt=m=>m>480?'超8小时':(m>=60?Math.floor(m/60)+'小时':'')+(m%60?m%60+'分':'');
    const {panel}=job;
    panel.replaceChildren();
    const note=document.createElement('div');
    note.textContent='自动换人 · '+rates+' · '+advice;
    panel.append(note);
    lead308(job,zone,pair);
    if(!estimate){panel.append('当前投球样本不足，暂不估时');return}
    const {half,high,n,cap}=estimate;
    const line=document.createElement('div');
    line.textContent='预计用时 · 50% '+fmt(half)+' · 90% '+fmt(high)+' · 8小时约'+cap+'%';
    const bar=document.createElement('progress'),status=document.createElement('span');
    bar.style.cssText='width:100%;display:block;accent-color:#ffca63;height:9px';
    bar.max=n;bar.value=0;bar.setAttribute('aria-label','本轮投球数与50%估算球数对比');
    const base=legCnt(parsedSave(),{...zone,c2:zone.chroma===2}).v;
    job.track=(s,z)=>{
      const minute=Math.floor(Date.now()/60000);
      if(job.minute!==minute){job.minute=minute;job.refresh308?.()}
      const count=Math.max(0,legCnt(s,{...z,c2:z.chroma===2}).v-base);
      if(count===job.count)return;
      job.count=count;bar.value=Math.min(n,count);
      status.textContent='本轮已投 '+count+' / '+n+' 球';
    };
    job.track(parsedSave(),zone);
    panel.append(line,bar,status);
  }
  // A search is bound to one trusted click and one document. Never write a game save.
  let search310;
  function snapshot310(){
    const bundle='https://pokecatch-online.app/bundle/app.34dfb8a4eb.js';
    if(!performance.getEntriesByName(bundle).length&&![...document.scripts].some(t=>t.src===bundle))throw Error('游戏脚本版本未经核对，保留游戏页');
    if(dead()||paused||saving110()||conflict103()||document.querySelector('#modal-root.open,.modal:not([hidden])'))throw Error('游戏暂停或有弹窗');
    const raw=rawSave(),s=JSON.parse(raw),a=s?.adv,z=a?.zone;
    if(!s?.trainer?.id||!s.trainer.since||!Number.isSafeInteger(s.lastTick)||!z||z.chroma||z.mch||z.wb||z.riddle||+z.id===493||
       a.pending||a.paused||a.event||a.tower||a.league||a.battle?.roam||a.battle?.kind==='wild'||PCP.wildShinyEnemy(a))throw Error('当前战斗不适用');
    return {raw,tick:s.lastTick,key:JSON.stringify([s.trainer.id,s.trainer.since,z.id,z.foe,s.team,s.eventTeams,s.autoSwitch]),target:+(z.foe??z.id)};
  }
  const interrupt310=e=>{if(search310&&e.isTrusted)search310=null};
  for(const type of ['pointerdown','keydown'])document.addEventListener(type,interrupt310,true);
  const api310=globalThis.browser||globalThis.chrome;
  async function inspect310(m,j){
    const check=()=>{
      const x=snapshot310();
      if(j.turn!==m.turn)throw Error('切页次数不符');
      if(j!==search310||j.key!==x.key||Date.now()>j.until)throw Error('账号或目标已变化');
      return x;
    };
    const x=check();
    if(m.op==='resume'){
      if(document.hidden||!j.retry)throw Error('已中断');
      j.tick=x.tick;j.retry=false;
      return {ok:true};
    }
    if(!document.hidden||!j.hidden)throw Error('游戏已回到前台');
    if(m.op==='confirm'){
      if(!j.hit||x.raw!==j.hit||performance.now()-j.hidden<32000)throw Error('离线存档发生变化');
      j.hit=null;search310=null;
      return {ok:true};
    }
    if(m.op!=='sample'||x.tick<=j.tick||Math.abs(Date.now()-x.tick)>20000)throw Error('未确认新的离线起点或设备时钟偏差过大');
    const w=await createPCPWorker('away306.js');
    try{
      const d=await new Promise((resolve,reject)=>{
        const t=setTimeout(()=>reject(Error('回放超时')),12000);
        w.onmessage=e=>{clearTimeout(t);resolve(e.data)};
        w.onerror=()=>{clearTimeout(t);reject(Error('回放失败'))};
        w.postMessage({raw:x.raw,window310:j.minutes});
      });
      if(d.error)throw Error(d.error);
      if(check().raw!==x.raw||!document.hidden||d.target!==x.target||d.start!==x.tick)throw Error('回放期间存档变化');
      j.retry=!(d.elapsed>0&&d.elapsed<=j.minutes*60000);
      j.hit=j.retry?null:x.raw;
      return {ok:true,elapsed:j.retry?null:d.elapsed,balls:d.balls};
    }finally{w.terminate()}
  }
  onVis(()=>{
    const j=search310;
    if(!j)return;
    if(document.hidden){j.hidden=performance.now();j.turn++}
    else if(!j.retry)search310=null;
  });
  try{api310.runtime.onMessage.addListener((m,s,send)=>{
    const j=search310;
    if(m?.pcp!=='inspect310'||!j||m.token!==j.token||s.id!==api310.runtime.id||!s.url?.startsWith(api310.runtime.getURL('away310.html')+'#'))return;
    if(m.op==='stop'){search310=null;send({ok:true});return}
    inspect310(m,j).then(send,e=>{search310=null;send({error:e.message})});return true;
  })}catch{}
  let away306=null;
  function drop306(){
    away306?.stop308?.();away306?.cancel312?.();away306?.worker?.terminate();clearTimeout(away306?.timer);away306?.el.remove();away306=null;
  }
  // Live preview is a single short replay per settled battle. Search always resamples after hiding.
  function preview312(job,s,z){
    if(!job.summary||document.hidden||search310&&Date.now()<search310.until)return;
    const start=s.lastTick,foe=z.foe,h=LEG[z.key];
    if(!Number.isSafeInteger(start)||start<=0){
      job.cancel312?.();
      job.start312=null;job.round=null;
      if(job.summary.textContent!=='离线起点待同步')job.summary.textContent='离线起点待同步';
      return;
    }
    // Invalidate on every start change, but budget one replay per battle and hour.
    const round=[s.trainer?.id,s.trainer?.since,z.key,foe,h?.n92||0,legCnt(s,z).v,s.stats?.battles||0,Math.floor(start/3600000)].join('/');
    if(job.round===round){
      if(job.start312!==start){
        job.cancel312?.();
        job.start312=start;
        if(job.summary.textContent!=='等待下一场')job.summary.textContent='等待下一场';
      }
      return;
    }
    job.cancel312?.();
    job.round=round;
    job.start312=start;
    const raw=rawSave();
    if(!raw||raw!==saveRaw||saveApplied!==saveSequence){
      job.summary.textContent='等待同步';job.round=null;return;
    }
    job.summary.textContent='预测中…';
    let worker,expire;
    const cancel=job.cancel312=()=>{
      if(job.cancel312!==cancel)return;
      job.cancel312=null;
      clearTimeout(expire);
      worker?.terminate();
    };
    const valid=()=>job===away306&&job.cancel312===cancel&&job.round===round&&job.start312===start&&
      !document.hidden&&!(search310&&Date.now()<search310.until);
    const fresh=()=>saveApplied===saveSequence&&saveRaw===raw;
    const fail=()=>{
      if(valid())job.summary.textContent='等待下一场';
      cancel();
    };
    createPCPWorker('away306.js').then(w=>{
      if(!valid()){w.terminate();return}
      worker=w;
      if(!fresh()){fail();return}
      expire=setTimeout(fail,12000);
      w.onerror=fail;
      w.onmessage=({data:d})=>{
        if(!valid()){cancel();return}
        if(!fresh()||!d||d.error||String(d.target)!==foe||d.start!==start||d.elapsed!==null&&(!Number.isFinite(d.elapsed)||d.elapsed<0||d.elapsed>600000)){fail();return}
        cancel();
        const t=Math.max(1,Math.ceil(d.elapsed/1000));
        job.summary.textContent='本场预测 · 北京时间 '+PCR.HM(d.start)+' 离线 · '+(d.elapsed==null?'超过 10 分钟':(t>=60?Math.floor(t/60)+'分':'')+(t%60?t%60+'秒':'')+'抓到');
      };
      w.postMessage({raw,window310:10});
    }).catch(fail);
  }
  function show306(s,zone){
    const z=s.adv.zone;
    if(!zone||z.mch||z.mcap||z.wb||z.riddle||zone.zid==='493'||zone.elite&&zone.chroma!==2||s.adv.event)return drop306();
    const key=JSON.stringify([s.trainer.id,s.trainer.since,zone.key,s.team,s.eventTeams?.['zone:'+z.id],s.autoSwitch,s.buffs?.capture,s.bag166?.['razz-berry'],s.bag166?.['golden-razz-berry']]);
    if(away306?.key===key){away306.track?.(s,zone);preview312(away306,s,zone);return}
    drop306();
    const el=document.createElement('div'),btn=document.createElement('button'),msg=document.createElement('span');
    const panel=document.createElement('div'),compare=document.createElement('button');
    const job=away306={key,el,panel,btn};
    btn.type='button';btn.textContent='存档回放';btn.style.cssText='border:0;border-radius:6px;padding:5px 9px;margin-right:5px;background:#86ebde;color:#112938;font:inherit';
    compare.type='button';compare.style.cssText=btn.style.cssText;compare.textContent='比较队伍与树果';
    msg.setAttribute('aria-live','polite');
    const more=document.createElement('details'),label=document.createElement('summary');
    label.textContent='更多';label.style.cursor='pointer';
    more.append(label,btn,msg,compare,panel);
    el.append(more);boss201.insertBefore(el,boss201.lastChild);
    if(!zone.chroma){
      const timer=document.createElement('button');
      timer.type='button';timer.style.cssText=btn.style.cssText;
      timer.textContent='只计时';
      const duration=document.createElement('select');
      duration.setAttribute('aria-label','目标时长');
      for(const m of [5,10])duration.add(new Option(m+'分钟',String(m)));
      duration.onclick=e=>e.stopPropagation();
      timer.onclick=async e=>{
        e.stopPropagation();
        if(job!==away306||timer.disabled)return;
        timer.disabled=true;
        try{
          const api=globalThis.browser||globalThis.chrome;
          const ok=await api.runtime.sendMessage({pcp:'away309',minutes:Number(duration.value)});
          if(!ok)throw Error();
          timer.disabled=false;timer.textContent='只计时';
        }catch{timer.disabled=false;timer.textContent='打开失败，重试'}
      };
      const scan=document.createElement('button');
      scan.type='button';scan.style.cssText=btn.style.cssText;
      scan.textContent='自动筛选并关页';
      scan.onclick=async e=>{
        e.stopPropagation();
        if(!e.isTrusted||document.hidden||job!==away306||scan.disabled)return;
        const minutes=Number(duration.value);
  
        try{
          const {key,tick}=snapshot310();
          job.cancel312?.();job.round=null;
          const token=crypto.randomUUID();
          search310={key,tick,minutes,token,turn:0,until:Date.now()+600000};
          scan.disabled=true;
          if(!await api310.runtime.sendMessage({pcp:'search310',token,minutes}))throw Error('请只保留一个未固定的游戏页');
        }catch(err){search310=null;job.summary.textContent=err.message}
        finally{scan.disabled=false}
      };
      const row=document.createElement('div');
      row.style.cssText='display:flex;gap:5px;align-items:center;flex-wrap:wrap;margin:4px 0';
      const summary=job.summary=document.createElement('div');
      summary.style.color='#a7f3de';
      duration.style.cssText='background:#203d55;color:white;border:1px solid #7297aa;border-radius:6px;padding:5px;font:inherit';
      scan.style.cssText+=';margin:0;padding:7px 9px';
      row.append(duration,scan);
      more.insertBefore(timer,panel);
      el.prepend(summary,row);
      preview312(job,s,zone);
    }
    btn.onclick=compare.onclick=async e=>{
      const comparing=e.currentTarget===compare;
      e.stopPropagation();
      if(job!==away306||btn.disabled)return;
      const raw=rawSave();
      if(!raw||raw!==saveRaw||saveApplied!==saveSequence){msg.textContent='存档同步中，稍后再试';return}
      job.stop308?.();job.track=job.refresh308=null;job.goal308=0;job.count=undefined;panel.replaceChildren();
      btn.disabled=compare.disabled=true;msg.textContent=comparing?'正在比较换人速度…':'按这次存档模拟中…';
      const finish=text=>{job.worker?.terminate();clearTimeout(job.timer);btn.disabled=compare.disabled=false;msg.textContent=text};
      try{
        const w=await createPCPWorker('away306.js');
        if(job!==away306){w.terminate();return}
        job.worker=w;job.timer=setTimeout(()=>finish('模拟超时，未得出结果'),30000);
        w.onerror=()=>finish('模拟器加载失败');
        w.onmessage=({data:d})=>{
          if(d.error)return finish(d.error);
          if(String(d.target)!==zone.foe)return finish('目标已变，请重算');
          if(d.pairs){
            finish('');
            if(job===away306)plan307(job,d,zone);
            return;
          }
          const stamp='离线起点 · 北京时间 '+new Date(d.start).toLocaleTimeString('zh-CN',{timeZone:'Asia/Shanghai',hour12:false});
          finish((d.elapsed!=null&&d.elapsed<=600000?(d.elapsed<=300000?'5':'10')+'分钟内 · ':'')+stamp+' · '+(d.elapsed==null?d.ms/36e5+'小时投'+d.balls+'球未捕获':'第'+(d.wins+d.loss+1)+'场 · 第'+d.balls+'球抓到 · 约'+Math.ceil(d.elapsed/60000)+'分钟')+'');
        };
        w.postMessage(comparing?{compare:true,raw}:raw);
      }catch{finish('无法加载模拟器')}
    };
  }
  // Reuse the HUD's minute tick. Do not rebuild the card, refresh the save or
  // restart the replay when only the clock changes.
  let rules441=null,pending441=null,end441=0,label441='',timer441=null,draw445=null;
  function expireBoss445(){
    clearBoss201();
    clearChapter445();
  }
  function clearChapter445(){
    const rows=window.__pcpFarm;
    if(rows?.some(x=>x.chapter445)){
      window.__pcpFarm=rows.filter(x=>!x.chapter445);
      FSIG='';
      window.__pcpBarRefresh?.();
    }
  }
  function paintTimer441(now){
    if(now>=end441)return expireBoss445();
    const text=clockText441(end441,now,label441);
    if(timer441.textContent!==text)timer441.textContent=text;
  }
  function bossTime441(end,label,now){
    if(end===end441&&label===label441)return;
    end441=end;label441=label;
    tickBoss441=end?paintTimer441:null;
    if(end)paintTimer441(now);else timer441.textContent='';
  }
  function chapterLine441(info,raid,S,b,rules,rule){
    const odds=PCP.chapterOdds441(rule,S.mega,rules);
    if(!odds){info.push('团战进度待同步');return}
    if(rule.shiny&&!odds.s){info.push('异色石已有');return}
    const enemy=b?.megaRaid===raid?b.enemies?.[0]:null;
    const weather={rain:'下雨',storm:'雷暴',blizzard:'暴风雪',gale:'狂风',snow:'下雪'}[rule.when];
    if(weather)info.push(weather);
    info.push((enemy?'第 ':'下场第 ')+(odds.attempts+1)+' 场','首领异色率 '+pctL(odds.shiny));
    for(const sh of [false,true]){
      if(enemy&&!!enemy.shiny!==sh)continue;
      const next=sh?odds.s:odds.n,color=sh?'异色石':'普通石';
      if(next)info.push('胜后'+color+' '+pctL(next.rate)+(rule.gem==null?'（'+(next.legacy?'折算 ':'')+next.dry+' 胜未掉）':''));
      else if(enemy)info.push(color+'已有');
    }
  }
  function clearBoss201(){
    drop306();
    tickBoss441=timer441=draw445=null;end441=0;label441='';
    boss201?.remove();mini201?.remove();boss201=mini201=null;
  }
  function bossLive201(){
    const S=parsedSave(),a=S?.adv;
    if(!a||paused||document.hidden||!snapshot20(false)||!S.trainer||navigator.onLine===false)return clearBoss201();
    const b=a.battle,raid=b?.megaRaid||a.zone?.mch;
    if(!a.zone&&!raid&&!b?.raid&&!b?.roam&&b?.zone==null&&!b?.boss&&b?.kind!=='boss'){
      if(hadZone201){legNote(S);hadZone201=false}
      return clearBoss201();
    }
    const now=Date.now(),rules=LIVE||rules441;
    const minute=Math.floor(now/60000);
    // A view toggle reuses the immutable save-worker result. Only short-circuit
    // raid cards, whose content never starts a replay or switches a team.
    if(draw445?.save===S&&draw445.rules===rules&&draw445.minute===minute&&draw445.sp===window.__pcpSP&&
       boss201?.isConnected&&mini201?.isConnected&&(!end441||now<end441)&&
       (!draw445.until||now<draw445.until))return;
    const zone=encounter201(S);
    const rule=raid&&rules?.raids?.find(r=>r.key===raid);
    const weekly=!raid&&PCP.megaIds417.includes(+a.zone?.id);
    const {end=0,label:clockLabel='',stale,pending}=bossWindow445(S,rule,now,weekly?program8():null);
    if(stale&&!pending)return expireBoss445();
    if(pending)clearChapter445();
    // Chapter raids have their own counters. Their battle does not have a
    // legend zone id, so no legendary attempt can be settled from it.
    if(zone&&!raid||hadZone201)legNote(S);
    hadZone201=!!zone&&!raid;
    const line=document.querySelector('[data-pcp=minbar]');
    if(!line)return clearBoss201();
    if(!rules&&!pending441&&(raid||b?.raid||b?.roam)){
      pending441=loadDataOnce('live').then(data=>{rules441=data;if(!dead())bossLive201()}).catch(()=>{pending441=null});
    }
    const until=S.buffs?.capture?.until;
    draw445=(raid||b?.raid)&&rules?{save:S,rules,minute,sp:window.__pcpSP,until:until>now?until:0}:null;
    const enemy=b?.enemies?.[0],foe=enemy?.id??zone?.foe;
    const name=foe!=null?legName(foe):'首领';
    const h=!raid&&zone&&LEG[zone.key],inBattle=!!(zone?zone.live||b?.megaRaid:b);
    const chroma=zone?.chroma,elite=zone?.elite;
    const kind=raid?'超级团战':b?.raid?'团体战':b?.roam?'游走':zone?.mcap?'普通捕捉':chroma===2?'异色捕捉':chroma===1?'异色首通':elite?'精英 '+elite:zone?.zid==='493'?'世界首领':'首领';
    const info=[inBattle?'战斗中':'等下一场'];
    let label='',value=null,max=null;
    if(h?.group92&&!raid&&!b?.raid&&!b?.roam){
      const n=h.n92,w=h.w92;
      info.push('本队 '+n+' 场 · '+w+' 胜 '+(n-w)+' 负');
      if(n){label='本队胜率';value=w;max=n}
    }
    if(raid){
      if(pending)info.push('团战时段待同步');
      else chapterLine441(info,raid,S,b,rules,rule);
    }else if(b?.raid){
      info.push(raidCapture441(S,rules?.k));
    }else if(b?.roam){
      info.push(roamCapture441(S,rules?.k));
    }else if(h&&!b?.roam&&(zone.mcap||chroma===2||!elite&&!chroma)){
      const c=legCnt(S,h);
      info.push(c.caught?'已捕获':'投球 '+c.v+' 次');
      if(!c.caught){
        const p=zone.mcap||chroma===2 ? .01 : legCatch(S,String(foe)==='493'||zone.zid==='493').p;
        info.push('胜后每球 '+pctL(p));
        const observed=h.group92&&h.n92>=3;
        const odds=catchOdds305(p*(observed?h.w92/h.n92:1));
        info.push(odds?(observed?'按本队胜率 · ':'按全胜 · ')+odds:'尚无胜场，先看配队');
      }
    }
    const hp=enemy?.hp,full=enemy?.maxHp??enemy?.maxHP??enemy?.hpMax;
    if(inBattle&&Number.isFinite(hp)&&Number.isFinite(full)&&hp>=0&&hp<=full&&full>0){
      label='剩余体力';value=hp;max=full;
    }
    const progress=max?label+' '+Math.round(value*100/max)+'%':'';
    if(progress)info.push(progress);
    const title=(weekly?'每周超级团战 · ':'')+kind+' · '+name+' · '+info.join(' · ');
    if(!boss201){
      boss201=document.createElement('div');boss201.dataset.pcp='boss-live';
      boss201.style.cssText='order:-12;flex:0 0 100%;width:100%;box-sizing:border-box;background:#123048;border-radius:8px;padding:5px 8px;white-space:normal;color:#e5f6ff;font:650 13px/18px system-ui';
      boss201.innerHTML='<div></div><progress style="display:block;box-sizing:border-box;accent-color:#53e6cb;width:100%;height:10px"></progress>';
      timer441=document.createElement('time');
      timer441.style.cssText='display:block;font-variant-numeric:tabular-nums';
      boss201.insertBefore(timer441,boss201.lastChild);
      mini201=document.createElement('span');mini201.dataset.pcp='mini-boss';
      mini201.style.cssText='font:650 11px/14px system-ui;color:#9cf7ee;max-width:128px;overflow:hidden;text-overflow:ellipsis';
    }
    const mounted=boss201.parentNode!==line;
    if(mounted)line.prepend(boss201);
    if(!mini201.isConnected)line.querySelector('.pcp-mini-copy')?.appendChild(mini201);
    bossTime441(end,clockLabel,now);
    if(raid)drop306();else show306(S,zone);
    const bar=boss201.lastChild;
    if(boss201.firstChild.textContent===title&&(!max||bar.value===value&&bar.max===max))return;
    boss201.firstChild.textContent=title;
    mini201.textContent=name+' '+(h?.n92?h.w92+'胜/'+h.n92+'场':progress||info[0]);
    bar.setAttribute('aria-label',name+' '+(label||info[0]));
    if(max){bar.max=max;bar.value=value}else bar.removeAttribute('value');
    // The panel may be height-capped already. New capture controls still need clearance.
    if(mounted)window.dispatchEvent?.(new Event('pcp-panel140'));
  }
  for(const event of ['pcp-save-ready','pcp-lock-ready','online'])onWin(event,bossLive201);
  onWin('pcp-interrupt200',clearBoss201);
  onWin('pcp-afk',clearBoss201);
  onWin('pcp-hud-view',bossLive201);
  onVis(()=>{if(!dead())bossLive201()});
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
    try{prepareLv465();window.__pcpLv=saveLv;window.__pcpLvSig=window.__pcpLv&&window.__pcpLv.list?window.__pcpLv.list.map(x=>x.uid+JSON.stringify([saveLv.mode,x.green,x.full,x.dose])+(x.est?'e':'')).join(','):''}catch(e){window.__pcpLv=null}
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
  let job72=null,report72=null,owner72='',status72='',stamp72='',retry72=0,busy72=false,stopAt72=0;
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
  function teardown72(){
    stopPreview221();
    if(timer75){clearInterval(timer75);timer75=0}
    marketMO72.disconnect();report72=null;owner72='';stamp72='';retry72=0;host72?.remove();host72=null;root72=null;lastM72=null;dirty72=true;
    for(const card of cards72.keys())card.removeAttribute('data-pcp-hard');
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
      for(const tile of cards72.keys())if(tile.isConnected)tile.removeAttribute('data-pcp-hard');
      cards72.clear();
      for(const img of root.querySelectorAll('.ot-box.get img[src*="pokemon/"]'))read(img);
    }else for(const tile of patch72){
      if(cards72.delete(tile))tile.removeAttribute('data-pcp-hard');
      if(root.contains(tile)){const img=tile.querySelector('.ot-box.get img[src*="pokemon/"]');if(img)read(img)}
    }
    dirty72=false;patch72.clear();lastM72=m;
    return cards72.values();
  }
  // The sorted stock belongs to one worker report. Reuse only within that report.
  const stock221=new WeakMap();
  function exchangeStock221(m){
    let index=stock221.get(m);
    if(!index){
      const byId=new Map(),byTier=[[],[],[]];
      for(const g of m.safe){
        if(!byId.has(g.id))byId.set(g.id,g);
        byTier[TD.tiers?.[TD.sp[g.id]?.b||g.id]??2]?.push(g);
      }
      stock221.set(m,index={byId,byTier});
    }
    return index;
  }
  function matches72(m,live){
    const result=[];
    for(const v of live){
      if(!v.tile.getClientRects().length)continue;
      const hard=m.compare[v.id]?.hard&&m.missingSet.has(v.id);
      if(!m.missingSet.has(v.id)){v.tile.removeAttribute('data-pcp-hard');continue}
      const gap=m.familyGaps?.get(v.id);
      const label=(hard?'缺闪 · '+(m.compare[v.id].cost8?.grade||'难抓'):'缺闪')+(gap>1?' · 族缺'+gap:'');
      if(v.tile.dataset.pcpHard!==label)v.tile.dataset.pcpHard=label;
      if(!hard)continue;
      if(v.group)continue; // A grouped card has no visible requested Pokémon.
      const t=TD.tiers?.[TD.sp[v.id]?.b||v.id]??2;
      const stock=exchangeStock221(m);
      const give=v.any?stock.byTier[t]?.find(g=>g.id!==v.id&&g.id!==(TD.sp[v.id]?.b||v.id)):stock.byId.get(v.want);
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
    if(d.add.length)add(details,'div','缺闪心愿建议 · '+d.add.map(a=>name72(a.id)).join('、'));
    if(d.list.length){
      add(details,'b','可用库存与缺图 · 同档不等于等值');
      for(const x of d.list)add(details,'div','余量 '+name72(x.give.id)+' Lv.'+x.give.level+' · 缺 '+name72(x.id)+' · '+note(x));
      add(details,'div','实时交换价值未知，请在游戏中核对需求和报价。');
    }
    add(details,'small','仅按已开放地区、图鉴和安全余量规划。交换请在游戏内手动核对。');
  }
  let preview221=null;
  function stopPreview221(){
    if(!preview221)return;
    preview221.worker?.terminate();
    clearTimeout(preview221.timeout);
    clearTimeout(preview221.hourTimer);
    preview221=null;
  }
  function addPreview221(host,add){
    const section=add(host,'div','');
    section.dataset.marketPreview='221';
    const button=(p,label,fn)=>{
      const b=add(p,'button',label);b.type='button';
      b.style.cssText='font:inherit;color:inherit;border:1px solid #829bb488;background:#7fbbee19;border-radius:7px;padding:4px 8px;min-height:32px;cursor:pointer';
      b.addEventListener('click',ev=>{ev.stopPropagation();fn()});return b;
    };
    const clock=new Intl.DateTimeFormat('zh-CN',{hour:'2-digit',minute:'2-digit',hourCycle:'h23',timeZone:'Asia/Shanghai'});
    const dayClock=new Intl.DateTimeFormat('zh-CN',{month:'numeric',day:'numeric',timeZone:'Asia/Shanghai'});
    const hm=t=>clock.format(t);
    const labels=['普通','少见','稀有'];
    const SEG_MIN=180,MAX_SEG=15,SEG_CACHE_MAX=4;
    const segCache=new Map();
    const filt={tier:0,color:0,goal:0,q:''};
    let segIdx=0,baseNow=0,baseHour=-1,baseDay='';
    const open=button(section,'NPC 上架预告 · 48 小时',()=>{
      open.setAttribute('aria-expanded',String(panel.hidden));
      if(!panel.hidden){stopPreview221();segCache.clear();panel.hidden=true;panel.replaceChildren();return}
      filt.tier=0;filt.color=0;filt.goal=0;filt.q='';
      panel.hidden=false;start(0,true);
    });
    open.style.color='#9ad8ff';open.setAttribute('aria-expanded','false');
    add(section,'small','　每段 3 小时 · 预读有清档风险');
    const panel=add(section,'div','');panel.hidden=true;
    const refresh=()=>{panel.replaceChildren();button(panel,'重新计算',()=>start(segIdx,true))};
    async function start(nextSeg=segIdx,force=false){
      const now=Date.now(),hour=Math.floor(now/3600000),day=PCP.ugDate(now);
      segIdx=Math.max(0,Math.min(MAX_SEG,nextSeg|0));
      if(force||!baseNow||baseHour!==hour||baseDay!==day){
        segCache.clear();baseNow=now;baseHour=hour;baseDay=day;
      }
      stopPreview221();
      if(!fresh72()||!isShiny75(screen72())||!report72||report72.owner!==PCP.ugOwner(saveSnapshot)||!stamp72){refresh();add(panel,'div','等待本机存档同步');return}
      const state=preview221={
        owner:PCP.ugOwner(saveSnapshot),stamp:stamp72,hour:baseHour,day:baseDay,seg:segIdx,
        onHour(){
          if(preview221!==state||!section.isConnected||panel.hidden||!isShiny75(screen72()))return;
          const t=Date.now();
          if(PCP.ugDate(t)!==state.day){refresh72();return}
          if(Math.floor(t/3600000)===state.hour)return;
          start(segIdx,true);
        }
      };
      state.hourTimer=setTimeout(()=>state.onHour(),3600000-now%3600000+25);
      const from=baseNow+segIdx*SEG_MIN*60000,until=from+SEG_MIN*60000;
      const cached=segCache.get(segIdx);
      if(cached&&cached.now===from&&cached.until===until&&now<until){show(cached);return}
      panel.textContent='正在本机计算…';
      function valid(){return preview221===state&&section.isConnected&&state.owner===PCP.ugOwner(saveSnapshot)&&state.stamp===stamp72&&isShiny75(screen72())}
      const fail=msg=>{if(valid()){refresh();add(panel,'div',msg)}if(preview221===state)stopPreview221()};
      state.timeout=setTimeout(()=>fail('计算超时'),18000);
      try{
        const worker=await createPCPWorker('market221.js');
        if(!valid()){worker.terminate();return}
        state.worker=worker;
        worker.onerror=()=>fail('本地计算暂不可用');
        worker.onmessage=({data})=>{
          worker.terminate();clearTimeout(state.timeout);
          if(!valid())return;
          if(data?.error){fail(data.error);return}
          if(Math.floor(Date.now()/3600000)!==state.hour){state.onHour();return}
          if(!data||data.now!==from||data.until!==until||data.until<=Date.now()||!Array.isArray(data.rows)){
            fail('时段已变化，请重新计算');return;
          }
          state.worker=null;
          if(segCache.size>=SEG_CACHE_MAX)segCache.delete(segCache.keys().next().value);
          segCache.set(segIdx,data);
          show(data);
        };
        worker.postMessage({raw:saveRaw,now:from,minutes:SEG_MIN});
      }catch{fail('请刷新交换页再试')}
    }
    function show(data){
      panel.replaceChildren();
      let headText;
      if(segIdx===0){
        headText='北京时间 '+hm(data.now)+'–'+hm(data.until)+(hm(data.until)<hm(data.now)?'（次日）':'')+' · 仅模拟 NPC 报价';
      }else{
        const d0=dayClock.format(data.now),d1=dayClock.format(data.until);
        headText='北京时间 '+d0+' '+hm(data.now)+'–'+(d0===d1?'':d1+' ')+hm(data.until)+' · 第 '+(segIdx+1)+'/16 段 · 仅模拟 NPC 报价';
      }
      add(panel,'div',headText);
      const controls=add(panel,'div','');
      controls.style.cssText='display:flex;flex-wrap:wrap;gap:4px;margin:5px 0';
      const select=(options,init)=>{
        const s=add(controls,'select','');s.style.cssText='max-width:100%;font:inherit;min-height:32px;color:#152438;background:#e8f1ff;border-radius:6px';
        for(const text of options)add(s,'option',text);
        s.selectedIndex=init;s.setAttribute('aria-label',options[0]);
        s.onchange=filter;return s;
      };
      const tier=select(['全部档位',...labels],filt.tier),color=select(['全部颜色','异色','非异色'],filt.color),goal=select(['全部目标','缺图鉴','心愿触发'],filt.goal);
      const search=add(controls,'input','');search.type='search';search.placeholder='名字或图鉴编号';search.setAttribute('aria-label',search.placeholder);search.value=filt.q;search.style.cssText='min-width:90px;flex:1;width:8em;min-height:32px;font:inherit';search.oninput=filter;
      const bar=add(panel,'div','');bar.style.cssText='display:flex;gap:5px;align-items:center;flex-wrap:wrap';
      const prev=button(bar,'上页',()=>{page--;paint()}),count=add(bar,'span',''),next=button(bar,'下页',()=>{page++;paint()});
      button(bar,'重算',()=>start(segIdx,true));
      const prevSeg=button(bar,'前 3 小时',()=>{if(segIdx>0)start(segIdx-1,false)});
      prevSeg.dataset.previewSeg='prev';prevSeg.disabled=segIdx===0;
      const nextSeg=button(bar,'后 3 小时',()=>{if(segIdx<MAX_SEG)start(segIdx+1,false)});
      nextSeg.dataset.previewSeg='next';nextSeg.disabled=segIdx>=MAX_SEG;
      const list=add(panel,'div','');
      const names=new Map([[0,'神秘报价']]);
      const name=id=>{if(!names.has(id))names.set(id,name72(id));return names.get(id)};
      let page=0,rows=[],expiry=Infinity;
      preview221.update=now=>{if(expiry<=now)paint()};
      function filter(){
        filt.tier=tier.selectedIndex;filt.color=color.selectedIndex;filt.goal=goal.selectedIndex;filt.q=search.value;
        const tIdx=filt.tier,cIdx=filt.color,gIdx=filt.goal,q=filt.q.trim();
        if(!tIdx&&!cIdx&&!gIdx&&!q){
          rows=data.rows;
        }else{
          const qNum=/^\d+$/.test(q)?Number(q):-1;
          const qHit=q?new Map():null;
          const hitQ=id=>{
            let v=qHit.get(id);
            if(v===undefined){v=id===qNum||name(id).includes(q);qHit.set(id,v)}
            return v;
          };
          rows=data.rows.filter(r=>(!tIdx||r.tier===tIdx-1)&&
            (!cIdx||r.shiny===(cIdx===1))&&
            (!gIdx||(gIdx===1?r.missing:r.wish))&&
            (!q||hitQ(r.id)));
        }
        page=0;paint();
      }
      function paint(){
        const size=15,pages=Math.ceil(rows.length/size);
        page=Math.max(0,Math.min(page,pages-1));prev.disabled=page===0;next.disabled=page+1>=pages;
        count.textContent=pages?(page+1)+'/'+pages+' · '+rows.length+' 条':'没有匹配的预告';
        const nodes=[],now=Date.now();expiry=Infinity;
        for(const r of rows.slice(page*size,(page+1)*size)){
          if(r.end>now)expiry=Math.min(expiry,r.end);
          const line=document.createElement('div');
          line.style.cssText='display:flex;align-items:center;gap:6px;border-bottom:1px solid #829bb433;padding:4px 0;font-variant-numeric:tabular-nums';
          add(line,'span',hm(r.at)).style.flex='none';
          const pid=Number(r.id);
          if(Number.isSafeInteger(pid)&&pid>0){
            const img=add(line,'img','');
            img.width=img.height=24;img.alt='';img.loading='lazy';img.decoding='async';img.draggable=false;
            img.dataset.id=String(pid);
            img.src='https://pokecatch-online.app/assets/pokemon/'+(r.shiny?'shiny/':'')+pid+'.png';
            img.style.cssText='flex:none;width:24px;height:24px;object-fit:contain;image-rendering:pixelated';
          }else{
            const unk=add(line,'span','?');
            unk.setAttribute('aria-hidden','true');
            unk.style.cssText='flex:none;width:24px;height:24px;display:inline-grid;place-items:center;border-radius:6px;background:#829bb426;font-weight:700';
          }
          const badge=add(line,'span',labels[r.tier]);badge.style.cssText='flex:none;color:'+['inherit','#82cfff','#ffcb69'][r.tier];
          add(line,'b',(r.shiny?'✨':'')+name(r.id)+(r.missing?' · 缺':'')+(r.wish?' · 愿':'')).style.flex='1';
          add(line,'small',r.end<=now?'已下架':(Math.floor((r.at+28800000)/86400000)!==Math.floor((r.end+28800000)/86400000)?'次日 ':'')+hm(r.end)+' 下架').style.flex='none';
          nodes.push(line);
        }
        list.replaceChildren(...nodes);
      }
      add(panel,'small','✨ 异色，愿表示心愿触发。按本次存档推算，盒子、心愿或游戏版本变化后请重算。能否交换以当时报价为准。');
      filter();
    }
  }
  let lastDraw72=0;
  function draw72(host,m){
    lastDraw72=Date.now();
    const now=Date.now(),{result}=matches72(m,visible72());

    const notes=PCP.tradeNotes221(saveSnapshot.trade107?.offers,now);
    const signature=[stamp72,notes.map(n=>n.text),result.slice(0,3).map(x=>x.key)].join('|');
    if(host.dataset.key===signature)return;
    host.dataset.key=signature;
    const prior=preview221&&preview221.owner===m.owner&&preview221.stamp===stamp72?host.querySelector('[data-market-preview]'):null;
    if(!prior)stopPreview221();
    const freshHost=!host.querySelector('summary');
    const opened=new Set([...host.querySelectorAll('details[open]')].map(d=>d.dataset.k));
    host.replaceChildren();
    const add=(parent,tag,text,cls='')=>{
      const el=document.createElement(tag);el.className=cls;el.textContent=text;parent.append(el);return el;
    };
    const best=!m.side&&result[0];
    const details=add(host,'details','');
    details.dataset.k='more';details.open=opened.has('more');
    const title=notes.some(n=>n.late)?'高需求已满 30 分钟，核对成交':best?'可核对 '+name72(best.id):'异色交换';
    const summary=add(details,'summary',title+' · 心愿 '+m.wishes.length+'/5');
    summary.style.cssText='cursor:pointer;color:#8df1da;line-height:32px;font-weight:650';
    for(const row of PCP.tradeQuota221(m.trade))add(details,'div',row);
    for(const n of notes)add(details,'div',name72(n.id)+' · '+n.text);
    add(details,'small',PCP.tradeRule221);
    if(m.trade?.check?.length)add(details,'div','核对退回 · '+m.trade.check.map(name72).join('、'));
    if(!m.side){
      for(const v of result.slice(0,3))add(details,'div',v.any?name72(v.id)+' · 可选材料请在游戏内核对':name72(v.give.id)+' Lv.'+v.give.level+' → '+name72(v.id)+' · 核对游戏报价');
    }
    dailyView140(details,m,now,add);
    if(!m.daily&&m.recommend.length)add(details,'div','建议心愿 · '+m.recommend.map(w=>name72(w.id)).join('、'));
    add(details,'small','每个形态单独占心愿格。异色心愿每分钟有 0.64% 的触发机会。');
    if(prior){host.append(prior);if(preview221&&preview221.hour!==Math.floor(now/3600000))preview221.onHour?.();}else addPreview221(host,add);
    if(freshHost)window.dispatchEvent(new Event('pcp-panel140'));
    const msg=add(host,'div',status72);msg.dataset.marketMsg='';msg.setAttribute('role','status');
  }
  onWin('pcp-mode8',()=>{bind75();window.__pcpBarRefresh?.()});
  const isShiny75=root=>!document.documentElement.hasAttribute('data-pcp-safe')&&!!root&&!!root.querySelector('#trade-root [data-ot-tab="1"].on');
  let board75=null,tab75=null,timer75=0;
  // Forecast on the game's own offer. Native controls and expiry stay intact.
  let clock409=0,band409=null;
  function hours409(board){
    const tabs=board?.querySelector('.ot-tabs');
    const active=!!tabs&&!document.documentElement.hasAttribute('data-pcp-safe');
    if(active!==document.documentElement.hasAttribute('data-pcp-orders')){
      document.documentElement.toggleAttribute('data-pcp-orders',active);
      window.dispatchEvent(new Event('pcp-panel140'));
    }
    if(!tabs||document.documentElement.hasAttribute('data-pcp-safe')){
      clearTimeout(clock409);clock409=0;band409?.remove();band409=null;return;
    }
    const now=Date.now(),key=String(Math.floor(now/3600000));
    if(!band409){
      band409=document.createElement('div');band409.dataset.pcp='hours409';
      band409.title='异色挂单每轮检查按当时的行情计时。整点不会重抽，单子的需求档位不变。';
    }
    if(band409.dataset.hour!==key){
      const {cells,peak}=PCP.tradeHours409(now),nodes=[];
      const top=document.createElement('div'),info=document.createElement('span');
      top.textContent='异色行情 · 北京时间';
      info.textContent=peak||'倍数为接单检查速度';
      top.append(info);nodes.push(top);
      for(const cell of cells){
        const item=document.createElement('span'),value=document.createElement('b');
        item.dataset.mood=cell.level;
        item.textContent=cell.time;value.textContent=cell.name+' ×'+cell.speed;
        item.append(value);nodes.push(item);
      }
      band409.replaceChildren(...nodes);band409.dataset.hour=key;
    }
    if(tabs.nextElementSibling!==band409)tabs.after(band409);
    if(!clock409)clock409=setTimeout(()=>{clock409=0;bind75()},3600000-now%3600000+25);
  }
  let next409=0;
  const marks409=new Set();
  function clearOrders409(){
    clearTimeout(next409);next409=0;
    for(const tag of marks409)tag.remove();
    marks409.clear();
  }
  function orders409(root=ANNO&&screen72()){
    clearTimeout(next409);next409=0;
    const rows=saveObject?.npc409;
    if(!root||!rows?.length||document.documentElement.hasAttribute('data-pcp-safe')||
      !PCP.ugOwner(saveSnapshot)||saveSnapshot?.lockOnly||!fresh72())return clearOrders409();
    const now=Date.now(),seen=new Set();
    let after=Infinity;
    for(const btn of root.querySelectorAll('#trade-root [data-wd],#ot-withdraw')){
      const host=btn.closest('.ot-link-act');
      if(!host)continue;
      const key=btn.id==='ot-withdraw'?'':btn.getAttribute('data-wd');
      const row=rows.find(r=>r.key===key);
      if(!row)continue;
      let tag=host.querySelector('[data-pcp="npc409"]');
      if(!tag){
        tag=document.createElement('span');tag.dataset.pcp='npc409';
        tag.title='北京时间';host.insertBefore(tag,btn);marks409.add(tag);
      }
      seen.add(tag);
      const label=PCP.npcText409(row,now);
      if(tag.textContent!==label)tag.textContent=label;
      if(tag.dataset.state!==row.state)tag.dataset.state=row.state;
      if(row.expires>now)after=Math.min(after,row.expires-now);
      if(row.state==='match'&&row.at>now){
        const ms=row.at-now,unit=ms<=60000?1000:60000;
        after=Math.min(after,ms%unit||unit);
      }
    }
    for(const tag of marks409)if(!seen.has(tag)){tag.remove();marks409.delete(tag)}
    if(Number.isFinite(after))next409=setTimeout(()=>orders409(),Math.max(80,Math.min(after+15,3600000)));
  }
  const dialog428=PCP.tradeDialog428?.({Observer:NativeObserver,idOf,shiny:shiny72,
    active:()=>ANNO&&screen72(),snapshot:()=>snapshot20(),
    load:()=>Promise.all(['species','market221'].map(loadDataOnce)),request:tradeIV428});
  const view75=new NativeObserver(()=>bind75());
  function bind75(){
    const root=ANNO&&screen72()||null;
    dialog428?.bind(!!root);
    orders409(root);
    const board=root?.querySelector('#trade-root')||null;
    hours409(board);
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
    if(owner72&&owner72!==owner||report72&&report72.owner!==owner){
      stopPreview221();autoPrep72='';report72=null;stamp72='';retry72=0;status72='';
      if(job72){clearTimeout(job72.timer);job72=null;pool72?.terminate();pool72=null}
      host.textContent='正在切换训练家…';
    }
    owner72=owner;
    if(!TD){loadTD().then(()=>{if(TD)refresh72()});return}
    const now=Date.now(),key=[owner,PCP.ugDate(now),saveObject?.tradeKey72,JSON.stringify(saveSnapshot.trade107),JSON.stringify(saveSnapshot.eventTeams),saveSnapshot.dexShiny?.join(),saveSnapshot.dexCaught?.join(),saveSnapshot.mons.length,saveSnapshot.team.join(),saveSnapshot.story?.unlocked,saveSnapshot._calcSig,saveSnapshot.under?.used&&JSON.stringify(saveSnapshot.under.used)].join('|');
    if(report72&&stamp72===key&&!(report72.daily?.until<=now)){
      if(preview221&&preview221.owner===owner&&preview221.stamp===stamp72){
        if(preview221.hour!==Math.floor(now/3600000))preview221.onHour();
        else preview221.update?.(now);
      }
      if(!host.dataset.key||dirty72||patch72.size||root72!==document.getElementById('trade-root')||autoPrep72||Date.now()-lastDraw72>=60000)draw72(host,report72);
      return;
    }
    if(preview221){stopPreview221();host.querySelector('[data-market-preview]')?.remove();host.dataset.key=''}
    if(job72||now<retry72||!fresh72())return;
    const job=job72={owner};retry72=now+4500;
    function finish(res){
      if(job72!==job)return;
      job72=null;clearTimeout(job.timer);if(!res){pool72?.terminate();pool72=null}
      if(!isShiny75(screen72())||!ANNO)return;
      if(owner!==PCP.ugOwner(saveSnapshot)){retry72=0;refresh72();return}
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
    @media(max-width:650px){
      html[data-pcp-orders] [data-pcp=minbar][data-mode][data-compact="1"]:not(.mini){min-height:0!important;max-height:27vh!important;max-height:27dvh!important;overflow-y:auto!important;touch-action:pan-y!important}
    }
    #screen-trade [data-pcp="hours409"]{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:4px;padding:4px 0 8px;max-width:780px;margin:auto;color:var(--text-2,#bdd1e4);font:600 12px/1.4 system-ui;font-variant-numeric:tabular-nums}
    [data-pcp="hours409"]>div{grid-column:1/-1;display:flex;justify-content:space-between;gap:5px;flex-wrap:wrap}
    [data-pcp="hours409"]>div span{color:var(--trade,#3fc1ff)}
    [data-pcp="hours409"]>span{display:grid;gap:1px;place-items:center;padding:3px 0;border-radius:7px;background:color-mix(in srgb,currentColor 8%,transparent);font-size:clamp(10px,2.6vw,12px)}
    [data-pcp="hours409"]>span:nth-child(2){box-shadow:inset 0 0 0 1px var(--trade,#3fc1ff)}
    [data-pcp="hours409"] [data-mood="2"]{color:var(--green,#48d6a8)}
    [data-pcp="hours409"] [data-mood="3"]{color:var(--warn,#edac58)}
    #screen-trade .ot-link-act:has([data-pcp="npc409"]){height:auto;min-width:0}
    #screen-trade [data-pcp="npc409"]{color:var(--text-2,#aac1d0);font:600 12px/1.35 system-ui;font-variant-numeric:tabular-nums;text-align:inherit;text-wrap:balance;overflow-wrap:anywhere}
    #screen-trade [data-pcp="npc409"][data-state="match"]{color:var(--trade,#74e6c2)}
    #screen-trade [data-pcp="npc409"]:is([data-state="none"],[data-state="cap"],[data-state="target"]){color:var(--warn,#edac58)}
    #screen-trade #trade-root .ot-sp[data-k]{content-visibility:auto;contain-intrinsic-block-size:auto 121px}
    #screen-trade #trade-root .ot-sp[data-k] :is(.tglow,.sprbox,img,.shiny-ico){animation:none!important;filter:none!important;transition:none!important}
    #screen-trade #trade-root .ot-sp[data-k] .tglow{display:none}
    #screen-trade [data-pcp-hard]{outline:2px solid #ffc35c;outline-offset:-2px;position:relative}
    #screen-trade [data-pcp-hard]::after{content:attr(data-pcp-hard);position:absolute;left:3px;top:2px;z-index:2;padding:2px 4px;background:#382819;color:#ffd782;font:700 11px/1.4 system-ui;border-radius:5px;pointer-events:none}
  `;
  (document.head||document.documentElement).append(style);
  onWin('pcp-save-ready',()=>{
    if(marks409.size||saveObject?.npc409?.length)orders409();
    if(ANNO&&screen72())dialog428?.refresh();
    if(!ANNO||!isShiny75(screen72()))return;
    if(owner72&&owner72!==PCP.ugOwner(saveSnapshot)){refresh72();return}
    if(!wake72)wake72=setTimeout(()=>{wake72=0;refresh72()},450);
  });
  watchScreen('screen-trade',bind75,'.ot-link.on,.ot-tabs');
  onWin('pcp-afk',bind75);
  onWin('pageshow',bind75);
  onWin('pagehide',()=>{dialog428?.hide();view75.disconnect();hours409(null);clearOrders409();teardown72()});
  try{const q=B.storage.local.get('pcpTradeAnno',o=>{if(o&&o.pcpTradeAnno===false)setAnno(false,false)});if(q&&q.then)q.then(o=>{if(o&&o.pcpTradeAnno===false)setAnno(false,false)})}catch(_){}
  try{window.__pcpOnCh((c,a)=>{if(a==='local'&&c.pcpTradeAnno&&(c.pcpTradeAnno.newValue!==false)!==ANNO)setAnno(c.pcpTradeAnno.newValue!==false,false)})}catch(_){}
})();
// Loop state is stored in adv.loops. The regional all-switch is only a bulk control.
(function(){
  let chapters=[],loopFingerprint='',loopResult=null,chapterRevision=0;const B=globalThis.browser||globalThis.chrome;
  loadDataOnce('live').then(d=>{chapters=d.ch||[];chapterRevision++;window.__pcpBarRefresh?.()}).catch(()=>{});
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
  let DAY={},SNAP=null,PLAN=null,SPN={},blocProof416,towerIdle418;
  loadDataOnce('species').then(j=>{SPN=j.sp||{};showTower();if(native304){clear304();queueRaid8()}}).catch(()=>{});
  stGet(['pcpEvtDay','pcpSnap','pcpEvtPlan','pcpChecked403_bloc','pcpTower418']).then(o=>{towerIdle418??=o.pcpTower418;blocProof416=o.pcpChecked403_bloc;DAY=o.pcpEvtDay||{};SNAP=o.pcpSnap||null;PLAN=o.pcpEvtPlan||null;showTower()});
  try{window.__pcpOnCh((c,a)=>{if(a!=='local')return;if(c.pcpSnap)SNAP=c.pcpSnap.newValue;if(c.pcpEvtPlan)PLAN=c.pcpEvtPlan.newValue;if(c.pcpChecked403_bloc)blocProof416=c.pcpChecked403_bloc.newValue;if(c.pcpEvtDay)DAY=c.pcpEvtDay.newValue||{};if(c.pcpTower418)towerIdle418=c.pcpTower418.newValue;if((c.pcpTower418||c.pcpEvtPlan)&&towerBox)showTower()})}catch(e){}
  const fresh=x=>!!x&&todayKeys().includes(x.day);
  // P-18: prefetch 稳定指纹（剔除 SNAP.readAt，今日已打完则不预取）
  // Keep only the most recent request for each event. XP and unrelated
  // snapshot changes must not leave an unbounded list of historical keys.
  const ASK=new Map();
  function prefetch(kind,arg){
    if(globalThis.__pcpEconomy110?.()||pureAFK||paused||smooth74.limited()||!SNAP?.mons?.length||!arg)return false;
    if(!PCP.eventDaily(SNAP,kind).left)return false;
    if(kind==='candy')return false; // Native training and the actual team picker request work only on demand.
    const sig=PCP.eventSignature(SNAP,kind);
    const k=arg+'|'+dayL()+'|'+sig+(kind==='bloc'?'|'+PCP.blocTaste81(SNAP,arg,DAY.bloc):'');
    if(ASK.get(kind)===k)return false;
    ASK.set(kind,k);
    const taste=PCP.blocTaste81(SNAP,arg,DAY.bloc);
    if(PCP.checkedTeam403?.(SNAP,kind,arg,taste,blocProof416))return false;
    const req={pcp:'evtPlan',kind,bid:+arg,day:dayL(),taste};
    try{
      const p=globalThis.browser?B.runtime.sendMessage(req):B.runtime.sendMessage(req,()=>void B.runtime.lastError);
      if(p?.catch)p.catch(()=>{});
    }catch(_){}
    return true;
  }
  function save(kind,v){const old=DAY[kind];if(old&&JSON.stringify(old)===JSON.stringify(v))return;DAY={...DAY,[kind]:v};stSet({pcpEvtDay:DAY})}
  window.__pcpSeeCandy=ty=>{
    if(!TZH[ty])return;
    const day=dayL();
    if(DAY.candy?.day!==day||DAY.candy.type!==ty)save('candy',{day,type:ty});
  };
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
  let towerBox,towerBusy=false,towerError=false,towerMemo466;
  function towerReport466(snap,week){
    const prev=towerMemo466;
    if(prev?.snap===snap&&prev.week===week&&prev.plan===PLAN&&prev.idle===towerIdle418&&prev.names===SPN)return prev;
    const result=PCT.report418(snap,week,B.runtime.getManifest().version,PLAN,towerIdle418);
    let team=[];
    if(result){
      const byUid=new Map(snap.mons.map(mon=>[String(mon.u),mon]));
      team=result.team.map(uid=>byUid.get(String(uid))).filter(Boolean).map(mon=>(mon.s?'✨':'')+(SPN[mon.i]?.n||'#'+mon.i));
    }
    const weekly=PCT.week477(week,snap.tower,Math.floor(result?.floor),result&&PCT.nextTarget(snap,week,result.floor));
    return towerMemo466={snap,week,plan:PLAN,idle:towerIdle418,names:SPN,result,team,weekly};
  }
  function showTower(){
    const host=!dead()&&!paused&&!saving110()&&!document.hidden?
      document.querySelector('#screen-tower.active #tower-root,#screen-raid.active #tower-root'):null;
    if(host!==observedTower){
      towerObserver.disconnect();observedTower=host;
      if(host)towerObserver.observe(host,{childList:true,subtree:true});
    }
    const card=host?.querySelector('.tw-body .tw-card');
    const snap=saveSnapshot;
    if(!card||!snap?.mons||snap.lockOnly||!globalThis.PCT){towerMemo466=null;rewardNative174('tower',null);towerBox?.remove();towerBox=null;return}
    const week=PCT.weekKey(Date.now());
    const {result,team,weekly}=towerReport466(snap,week);
    // The rewards panel belongs directly before the advice. Both are
    // observed by towerObserver, so moving either on every paint loops.
    const beforeTower=towerBox?.previousElementSibling;
    const towerAnchor=beforeTower?.dataset.pcp==='rewards174'?beforeTower.previousElementSibling:beforeTower;
    if(!towerBox?.isConnected||towerAnchor!==card){
      towerBox?.remove();towerBox=nativeHint('tower-advice');card.after(towerBox);
    }
    rewardNative174('tower',towerBox);
    if(result){
      const pace=+snap.training?.speed>=4?2.5:1;
      const durMin=result.gameMs>0?Math.max(1,Math.round(result.gameMs/(pace*60000))):0;
      const durStr=durMin>0?` · 约 ${durMin>=60?Math.floor(durMin/60)+'小时'+(durMin%60?durMin%60+'分':''):durMin+'分钟'}`:'';
      const text=`开局可选 ${team.join('、')}。从第 1 层重打，约八成落在 ${result.range.join('–')} 层${durStr}。共 ${result.roster.length} 只，首层可选 ${result.eligible} 只，示例中上场 ${result.entered.length} 只。\n${weekly.rewardText}。\n${weekly.themeText}。`;
      let d=towerBox.querySelector('details');
      if(!d){
        d=document.createElement('details');
        const title=document.createElement('summary');title.style.cssText='padding:7px 0;font-size:13px;cursor:pointer;color:#a7efdf';
        const body=document.createElement('div');body.style.cssText='white-space:pre-line;overflow-wrap:anywhere;font-size:12px;line-height:1.65;padding:2px 0 7px';
        d.append(title,body);towerBox.replaceChildren(d);
      }
      const target=PCT.nextTarget(snap,week,result.floor),n=result.floors.length;
      const hits=result.floors.filter(f=>f>=target).length;
      const actual=snap.tower?.bestWeek===week?snap.tower.bestFloor:0;
      const short='重打预计 '+result.floor+' 层 · '+hits+'/'+n+' 趟过 '+target+' 层'+
        (actual>result.range[1]?' · 本周已过 '+actual+' 层':'');
      if(d.firstChild.textContent!==short)d.firstChild.textContent=short;
      if(d.lastChild.textContent!==text)d.lastChild.textContent=text;
      return;
    }
    let button=towerBox.querySelector('button');
    if(button?.dataset.week!==String(week))button=null;
    if(!button){
      button=document.createElement('button');button.type='button';button.dataset.week=week;button.className='btn ghost';
      button.addEventListener('click',event=>{
        event.stopPropagation();
        if(towerBusy||paused||dead()||!saveSnapshot||saveApplied!==saveSequence)return;
        towerBusy=true;idleQueue416?.changed();showTower();let settled=false;
        function finish(reply){
          if(settled||dead())return;
          settled=true;towerBusy=false;towerError=!reply?.ok;
          if(reply?.ok&&reply.key&&reply.res)PLAN={...PLAN,[reply.key]:{res:reply.res},['last|tower|'+week]:{key:reply.key}};
          showTower();
        }
        const request={pcp:'evtPlan',kind:'tower',week,deadline:Date.now()+19500};
        try{if(globalThis.browser)B.runtime.sendMessage(request).then(finish,()=>finish());else B.runtime.sendMessage(request,finish)}catch(_){finish()}
      });
      const preview=document.createElement('div');
      preview.style.cssText='color:#bfd2e4;line-height:1.5;font-size:12px;margin-top:4px;overflow-wrap:anywhere';
      preview.textContent=weekly.themeText;towerBox.replaceChildren(button,preview);
    }
    button.disabled=towerBusy||saveApplied!==saveSequence;
    const towerLabel=towerBusy?'正在模拟对战塔…':towerError?'计算失败，重试':'模拟本周对战塔 · 查看全队轮换';
    if(button.textContent!==towerLabel)button.textContent=towerLabel;
  }
  let raidBox8,raidData8,raidPromise8,raidTimer8=0,raidKey8='',raidSnap8,raidSnapBase8,raidSnapKey8;
  const invest140=globalThis.PCInvestView?.controller((file='evtworker.js')=>createPCPWorker(file),B.runtime.getURL('data/'),id=>SPN[id]?.n||'#'+id,(el,m)=>{
    if(!m)return;const img=document.createElement('img');img.width=img.height=29;img.alt='';img.loading='lazy';
    img.style.verticalAlign='middle';img.src='https://pokecatch-online.app/assets/pokemon/'+(m.s?'shiny/':'')+Number(m.i)+'.png';el.prepend(img);
  });
  // CF224 – only read snapshots. Never call the game's challenge controls.
  const candyCache224=new Map(),rosters441=new WeakMap();
  function lineup441(box,ids){
    const order=ids.map(String),old=rosters441.get(box);
    if(old&&order.length===old.order.length&&order.every((id,i)=>id===old.order[i]))return old.team;
    const wanted=new Set(order),byId=new Map();
    for(const mon of box){
      const id=String(mon.u);
      if(wanted.delete(id))byId.set(id,mon);
      if(!wanted.size)break;
    }
    const team=order.map(id=>byId.get(id));
    rosters441.set(box,{order,team});
    return team;
  }
  // A preview belongs to one ordered lineup and one paid attempt. Keep the
  // last two slots locally. Neither a replay nor a live run can create one.
  const previews441=new Map();
  function attempt441(s,info,ids,pending){
    const owner=PCP.ugOwner(s),c=s.candy||{};
    if(!owner||!info?.day||!info.type||!ids?.length||+info.from!==1)return null;
    const paid=c.played===info.day?+(c.runs??1):0;
    const n=pending?paid+1:paid-Number(info===c.last&&c.run?.day===info.day);
    if(!Number.isSafeInteger(n)||n<1)return null;
    const key='pcpCandyStart441_'+owner+'_'+(n%2);
    const id=PCP.inputHash(JSON.stringify([owner,info.day,info.type,info.from,n,ids.map(String)]));
    return {key,id};
  }
  function remember441(ref,floors,battle){
    if(!ref||!battle)return;
    const {key,id}=ref,prev=previews441.get(key);
    if(prev?.id===id&&prev.battle===battle&&prev.floors.length===floors.length)return;
    const row={id,battle,at:Date.now(),floors:floors.slice()};
    if(previews441.size>=4&&!previews441.has(key))previews441.clear();
    previews441.set(key,row);
    try{B.storage.local.set({[key]:row})?.catch?.(()=>{})}catch{}
  }
  function receipt441(el,s,info,ids,set){
    el.hidden=!info;
    if(!info){el._receipt441=null;el.open=false;return}
    const run=info===s.candy.run,cleared=run?Math.max(0,info.floor-1):info.floor;
    const [label,pay,preview]=el.children,got=info.got;
    set(label,(run?'本趟':'上趟')+'已过 '+cleared+' 层 · 看实收');
    set(pay,'第 '+info.from+' 层起 · '+(got?'实收 XL '+(got['exp-candy-xl']||0)+' · 特大 '+(got['exp-candy-big']||0)+' · 神奇 '+(got['rare-candy']||0):'实收待同步'));
    const ref=attempt441(s,info,ids,false),mark=ref&&ref.id+'|'+info.at;
    // The active and settled records share their start time. Reuse one preview
    // even if the receipt arrives before the async storage read completes.
    const final=info===s.candy.last&&!run&&got&&Number.isSafeInteger(s.candy.runs)&&
      Number.isSafeInteger(cleared)&&cleared>=0?cleared:null;
    function paint({stats:r,final}){
      if(!Number.isFinite(r?.average))return;
      // A single floor over 256 samples would otherwise round to zero.
      const digits=final!=null&&Math.abs(final-r.average)<.005?3:2;
      const mean=Number(r.average.toFixed(digits));
      const delta=final==null?null:Number((final-mean).toFixed(digits));
      const diff=delta==null?'':'\n实过 '+final+' 层 · 比模拟均值 '+(delta>0?'+':'')+delta+' 层';
      set(preview,'开跑前模拟 '+r.n+' 次 · 平均过 '+mean+' 层 · '+r.lo+'～'+r.hi+' 层 · 过 90 层 '+r.at90+' 次'+diff);
    }
    const prior=el._receipt441;
    if(mark&&prior?.mark===mark){
      if(prior.final!==final){prior.final=final;paint(prior)}
      return;
    }
    const state=el._receipt441={mark,final};el.open=false;
    set(preview,'未记录开跑前预测');
    if(!ref||!Number.isSafeInteger(info.at)||info.at<=0)return;
    const show=row=>{
      if(el._receipt441!==state||row?.id!==ref.id||!Number.isSafeInteger(row.at)||row.at<=0||row.at>=info.at||
        !row.battle||![12,32,256].includes(row.floors?.length))return;
      state.stats=PCF.forecast414(row.floors);
      paint(state);
    };
    const row=previews441.get(ref.key);
    if(row?.id===ref.id)show(row);
    else stGet(ref.key).then(data=>show(data[ref.key]));
  }
  let candyJob224,card224,last224=false,context224='';
  function stop224(){
    const j=candyJob224;candyJob224=null;
    if(j){clearTimeout(j.start);clearTimeout(j.timer);j.worker?.terminate()}
  }
  function clear224(){stop224();card224?.remove();card224=null}
  function mount224(host,s,refine){
    const day=dayL(),last=s.candy?.last,run=s.candy?.run;
    const key=JSON.stringify([day,s.seed,last?.at,last?.team,s.eventTeams?.candy,run?.day,run?.at]);
    if(context224!==key){context224=key;last224=false}
    const current=run?run.mons:s.eventTeams?.candy;
    const prior=last?.team?.length&&last.day&&last.type;
    const history=prior&&(last224||!run&&!current?.length);
    const ids=history?last.team:current;
    const info=history?last:run||{day,from:Number(host.querySelector('[data-cr-from].on')?.dataset.crFrom||1),type:host.querySelector('.cr-type .type[data-type],.cr-hero .type[data-type]')?.dataset.type||(DAY.candy?.day===day?DAY.candy.type:null)};
    if(!card224){
      // Native redraws reuse any same-tag child at the same index and
      // strip its attributes and handlers. Keep the forecast a distinct
      // element so the game cannot turn it into a native reward card.
      card224=document.createElement('pcp-candy-forecast');card224.dataset.pcp='cf224';
      card224.style.cssText='display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:3px 6px;box-sizing:border-box;margin:5px 0;padding:7px 9px;border-radius:10px;background:#152637;color:#e8f6ff;font:13px/1.45 system-ui;white-space:normal';
      card224.innerHTML='<div style="color:#9ec8d5;font-size:12px"></div><div style="font-size:14px;font-weight:700;color:#a3f5df"></div><small style="font-size:12px"></small><button type="button"></button><button type="button"></button><details style="grid-column:1/-1;font-size:12px"><summary style="cursor:pointer;color:#a3f5df"></summary><div></div><div style="white-space:pre-line"></div></details>';
      for(let i=0;i<3;i++)card224.children[i].style.gridArea=(i+1)+' / 1';
      for(const [i,btn] of [card224.children[3],card224.children[4]].entries()){
        btn.style.cssText='grid-column:2;grid-row:'+(i?'3':'1 / span 2')+';border:0;border-radius:7px;background:#29455f;color:#e4f4ff;padding:6px 8px;min-height:30px;font:600 12px system-ui;cursor:pointer';
      }
      card224.children[3].onclick=e=>{e.preventDefault();e.stopPropagation();last224=!last224;renderRaid8()};
    }
    if(card224.parentNode!==host){
      const anchor=host.querySelector('[data-cr-team]');let row=anchor;
      while(row&&row.parentNode!==host)row=row.parentNode;
      if(row)row.before(card224);else host.prepend(card224);
    }
    const [head,out,foot,btn,more,receipt]=card224.children;
    const set=(el,t)=>{if(el.textContent!==t)el.textContent=t};
    btn.hidden=!(prior&&current?.length);
    set(btn,history?'看当前队伍':'上次 '+(last?.floor??'—')+' 层');
    const same=!run&&prior&&last.day===info.day&&last.type===info.type&&JSON.stringify(last.team.map(String))===JSON.stringify(ids?.map(String));
    const actual=history?last:run||(same?last:null);
    receipt441(receipt,s,actual,ids,set);
    set(head,(history?'上次队伍 · '+info.day:run?'本趟挑战第 '+run.floor+' 层':'当前队伍')+' · '+(TZH[info.type]||'属性同步中')+(TZH[info.type]?'系':'')+' · '+(s.autoSwitch===false?'不换人':'自动换人'));
    function wait(t){more.hidden=true;stop224();set(out,t);set(foot,'')}
    if(!ids?.length||!s.seed||!TZH[info.type]||!info.day)return wait('等待队伍与当日属性');
    if(info.from!==1)return wait('跳层挑战暂不支持复算');
    const mons=lineup441(s.mons,ids);
    if(mons.length>6||mons.some(m=>!m?.i||!m.l)||!PCF.legal(mons))return wait('队员资料不完整，暂不估算');
    const experiment=PCF.experiment414(s,mons,info.day,info.type);
    const signature=JSON.stringify(experiment);
    const saved=candyCache224.get(signature);
    const requested=refine===32||refine===256?refine:12;
    function paint(data){
      const r=PCF.forecast414(data.floors);
      if(!r)return;
      const next=r.n<32?32:256;
      more.hidden=r.n>=256;
      set(more,'补到 '+next+' 次');
      more.onclick=e=>{
        e.stopPropagation();e.preventDefault();
        if(candyJob224||!card224?.isConnected||host!==card224.parentNode||PCP.ugOwner(saveSnapshot)!==PCP.ugOwner(s))return;
        mount224(host,saveSnapshot,next);
      };
      set(out,(actual?'按当前资料复算':'模拟')+' · 过 90 层 '+r.at90+'/'+r.n+' 次');
      const stats=['平均过 '+Number(r.average.toFixed(2))+' 层',r.lo+'～'+r.hi+' 层','过 95 层 '+r.at95+'/'+r.n+' 次'];
      if(r.typical!==null)stats.push('最常过 '+r.typical+' 层');
      set(foot,stats.join(' · '));
      if(!history&&!run&&host.querySelector('[data-cr-go]:not(:disabled)')&&PCP.factoryDay108(s).left&&
        saveSnapshot===s&&dayL()===day&&!document.hidden&&!document.querySelector('#evt-pick.open')){
        remember441(attempt441(s,info,ids,true),data.floors,data.battle);
      }
    }
    if(candyJob224?.signature===signature)return;
    stop224();out.onclick=null;
    if(saved?.floors?.length>=requested)return paint(saved);
    more.hidden=true;
    set(out,'正在核对队伍…');set(foot,'');
    const job=candyJob224={signature};
    const checkpoint=PCF.replay404(s,mons,info.day,info.type,256,B.storage.local);
    function fail(){
      if(job!==candyJob224)return;
      stop224();more.hidden=false;set(more,'继续模拟');
      set(out,'模拟暂停');set(foot,checkpoint?.count?'已保留 '+checkpoint.count+' 次结果':'');
      more.onclick=e=>{e.stopPropagation();e.preventDefault();if(saveSnapshot&&card224?.isConnected)mount224(host,saveSnapshot,requested)};
    }
    function finish(data,n){
      if(!PCF.settle314(mons,data,n))return fail();
      const result={floors:data.floors,receipts:data.receipts,battle:checkpoint?.key,source450:data.source450,doubles:data.doubles};
      checkpoint?.record(result);
      if(candyCache224.size>=6)candyCache224.delete(candyCache224.keys().next().value);
      candyCache224.set(signature,result);stop224();paint(result);
    }
    const valid=()=>job===candyJob224&&card224?.isConnected&&!paused&&!dead()&&!document.hidden&&!saving110()&&
      PCP.ugOwner(s)===PCP.ugOwner(saveSnapshot)&&day===dayL()&&!document.querySelector('#evt-pick.open');
    job.timer=setTimeout(fail,19500);
    job.start=setTimeout(async()=>{
      try{
        const count=checkpoint?.load(await stGet(checkpoint.name))||0;
        if(!valid()){if(job===candyJob224)stop224();return}
        if(count>=requested){
          const n=count>=256?256:count>=32?32:12;
          return finish({...checkpoint.prefix,floors:checkpoint.prefix.floors.slice(0,n),receipts:checkpoint.prefix.receipts.slice(0,n)},n);
        }
        set(out,'模拟 '+count+' / '+requested+' 次');
        const w=await createPCPWorker('candy-worker.js');
        if(!valid()){w.terminate();if(job===candyJob224)stop224();return}
        job.worker=w;w.onerror=w.onmessageerror=fail;
        w.onmessage=({data})=>{
          if(!valid()){if(job===candyJob224)stop224();return}
          if(!data||data.err)return fail();
          if(!data.partial)return finish(data,requested);
          checkpoint?.record(data);
          set(out,'模拟 '+data.n+' / '+requested+' 次');
        };
        w.postMessage({experiment:PCF.experiment414(s,mons,info.day,info.type,requested,checkpoint?.prefix||saved)});
      }catch{fail()}
    },140);
  }
  function trainingNative140(root){
    const s=saveSnapshot;
    if(!invest140||!root||!s?.mons||s.lockOnly||paused||saving110()||dead()||document.hidden)return invest140?.stop();
    const anchor=root.querySelector('.cr-hero,.cr-type,[data-cr-team],.bb-boss,[data-bb-team],.tw-body .tw-card');
    if(!anchor)return invest140.stop();
    const kind=anchor.closest('#tower-root,.tw-body')?'tower':anchor.closest('#bloc-root,.bb-boss,[data-bb-team]')?'bloc':'candy';
    const host=anchor.closest('.cr-body,.bb-body,.tw-body')||anchor.closest('#candy-root,#bloc-root,#tower-root,.cr,.bb')||anchor.parentElement;
    const p=program8();
    const pk=JSON.stringify(p);if(s!==raidSnapBase8||pk!==raidSnapKey8){raidSnapBase8=s;raidSnapKey8=pk;raidSnap8=p?{...s,program8:p}:s}
    // Intermediate event teams are transient. Do not mount a new forecast
    // or a second training job for every save while moving a team.
    if((kind==='candy'||kind==='bloc')&&document.querySelector('#evt-pick.open')){
      // The old result belongs to the team before the pending edits.
      // Keep the settled data, but do not leave a stale card behind the picker.
      clear224();return;
    }
    if((kind==='candy'||kind==='bloc')&&!snapshot20())return;
    if(kind==='candy')mount224(host,s);else clear224();
    invest140.mount(host,kind,raidSnap8,DAY,PLAN,null,anchor,towerIdle418);
  }
  let native304=null;
  function clear304(){
    const x=native304;native304=null;
    if(x){clearTimeout(x.detach);x.abort?.abort();x.el.remove()}
  }
  function raid304(root){
    const snap=saveSnapshot,day=PCP.ugDate(),mega=globalThis.PCMega417;
    if(!root||!mega||!snap?.mons||paused||saving110()||dead()||document.hidden||snap.lockOnly){clear304();return}
    const event=PCP.megaEvent417(program8(),day);
    const live=root.querySelector('[data-mr-team]'),tease=root.querySelector('[data-mr-tease]');
    const anchor=live||tease?.closest('.rh-hb')||root.querySelector('[data-raid-drawer="mega"]');
    const id=live?+live.dataset.mrTeam:event?.id;
    if(!anchor){
      // The native drawer replaces its anchor between frames. Detach the
      // view immediately but let the same verified job survive a redraw.
      const x=native304;
      if(x?.overview&&x.abort&&x.day===day&&PCP.ugOwner(x.snap)===PCP.ugOwner(snap)){
        x.el.remove();
        x.detach??=setTimeout(()=>{if(native304===x)clear304()},550);
      }else clear304();
      return;
    }
    if(!PCP.megaIds417.includes(id)||!live&&tease&&+tease.dataset.mrTease!==id){clear304();return}
    const label=live?'本场':event.slot===day?'今天':event.slot.slice(5);
    const same=native304?.id===id&&native304.day===day&&native304.label===label;
    if(same&&native304.snap===snap&&native304.anchor===anchor&&native304.el.isConnected)return;
    const key=same&&native304.snap===snap?native304.key:mega.signature(snap,id,day);
    if(!key){clear304();return}
    if(same&&native304.key===key){
      const x=native304;
      clearTimeout(x.detach);x.detach=null;
      if(x.anchor!==anchor||!x.el.isConnected){x.anchor=anchor;anchor.after(x.el)}
      if(x.snap!==snap){x.snap=snap;if(x.result)x.draw()}
      return;
    }
    const keep=same&&PCP.ugOwner(native304.snap)===PCP.ugOwner(snap);
    const keepOpen=keep&&native304.el.open,stage=keep?native304.stage:undefined;
    clear304();
    const el=document.createElement('details'),head=document.createElement('summary'),body=document.createElement('div');
    const x=native304={key,anchor,el,snap,id,day,label,stage};
    el.dataset.pcp='prep304';el.style.cssText='box-sizing:border-box;width:100%;grid-column:1/-1;flex:1 0 100%;min-width:0;overflow-wrap:anywhere;padding:8px 10px;border-radius:10px;background:#192d45;color:#eef6ff;font:500 13px/1.5 system-ui';
    const name=i=>SPN[i]?.n||'#'+i;
    const title=label+' '+name(id);
    head.style.cssText='cursor:pointer;padding:4px 0;color:#e1f3ff;font-weight:700;line-height:1.5';
    head.textContent=title+' · 六档胜率';
    el.append(head,body);anchor.after(el);
    const show=rows=>mega.paint(body,rows,{name,id,snap:x.snap,stage:x.stage,head,title,onSelect:i=>x.stage=i,
      asset:m=>'https://pokecatch-online.app/assets/pokemon/'+(m.s?'shiny/':'')+Number(m.i)+'.png'});
    x.draw=()=>{
      const result=x.result,rows=mega.price(result.rows,result.rules,x.snap);
      const cost=mega.costKey(rows);
      if(cost===x.cost)return;
      x.cost=cost;
      if(!rows.length)head.textContent=title+' · 队员不足';
      show(rows);
    };
    const start=async()=>{
      if(x!==native304||x.abort||x.result)return;
      const abort=x.abort=new AbortController();
      const limit=setTimeout(()=>abort.abort(),19500);
      const valid=()=>native304===x&&(el.isConnected||x.detach)&&root.closest('#screen-raid.active')&&!document.hidden&&!paused&&!pureAFK&&!dead()&&
        (x.snap===saveSnapshot||mega.signature(saveSnapshot,id,day)===key);
      body.textContent='正在比较六档胜率…';
      try{
        const res=await mega.load({snap:x.snap,id,day,key},{store:B.storage.local,makeWorker:f=>createPCPWorker(f),url:B.runtime.getURL('data/'),signal:abort.signal,valid,
          onOverview:rows=>{
            if(x.abort!==abort||!valid())return;
            x.overview=true;
            show(rows);
          }});
        if(valid()){x.result=res;x.draw()}
      }catch{
        if(x===native304&&x.abort===abort){head.textContent=title+' · 展开重试';body.textContent='没算完，收起再展开可重试'}
      }finally{clearTimeout(limit);if(x.abort===abort)x.abort=null}
    };
    el.ontoggle=()=>{
      if(el.open)start();
      else if(x.abort&&!x.overview){x.abort.abort();x.abort=null;body.replaceChildren();head.textContent=title+' · 六档胜率'}
    };
    if(keepOpen)el.open=true;
    if(live)start();
  }
  function renderRaid8(){
    const root=document.querySelector('#screen-raid.active #raid-root');
    raidHud416?.();
    if(!root?.querySelector('.cr-hero,.cr-type,[data-cr-team]')||paused||document.hidden||dead()||!saveSnapshot?.mons)clear224();
    trainingNative140(root||document.querySelector('#screen-tower.active #tower-root'));
    raid304(root);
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
    const key=JSON.stringify([program.day,program.preview304,program.bosses,program.seed,PCP.ugOwner(snap),snap.raidDaily,snap.dexShiny,snap.story?.badges,snap.story?.unlocked,anchor.hasAttribute('data-raid-draw'),anchor.hasAttribute('data-raid-reroll')]);
    const host=anchor.closest('.rh-hbw')||anchor;
    const result=PCMega417.daily(snap,program,raidData8);
    if(!result){raidBox8?.remove();return}
    if(key===raidKey8&&raidBox8?._report440===result){
      if(!raidBox8.isConnected||raidBox8.nextElementSibling!==host)host.before(raidBox8);
      return;
    }
    raidKey8=key;
    const {rows,current,next,used,finished}=result;
    const canDraw=anchor.hasAttribute('data-raid-draw'),canReroll=anchor.hasAttribute('data-raid-reroll');
    const nm=id=>raidData8.species.sp[id]?.n||'待同步';
    const box=raidBox8||=document.createElement('section');
    box.dataset.pcp='raid8';
    box.style.cssText='grid-column:1/-1;flex:1 0 100%;box-sizing:border-box;width:100%;min-width:0;padding:10px;margin:6px 0;border-radius:14px;background:linear-gradient(115deg,#0c3040,#16213e);color:#e8f8ff;font:500 13px/1.45 system-ui';
    box._report440=result;
    if(!box.isConnected||box.nextElementSibling!==host)host.before(box);
    const open=box.querySelector('details')?.open;
    const add=(parent,tag,text,style)=>{
      const n=document.createElement(tag);if(text)n.textContent=text;
      if(style)n.style.cssText=style;parent.append(n);return n;
    };
    const body=document.createDocumentFragment();
    add(body,'b','✨ '+result.text,'font-size:14px');
    add(body,'div',!finished&&!used&&!canDraw&&!canReroll?'当前不可重抽':result.action,'color:#75f4d4;margin:3px 0 7px');
    const details=add(body,'details','','margin-top:6px');details.open=!!open;
    add(details,'summary','六区名单与家族缺口 · '+program.day+' 游戏日','cursor:pointer;padding:5px 0');
    const cards=add(details,'div','','display:grid;grid-template-columns:repeat(auto-fit,minmax(min(90px,100%),1fr));gap:4px');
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
    for(const x of rows)if(x.missing.length)add(details,'div',x.region+' · 缺 '+x.missing.map(nm).join('、'));
    add(details,'small','按异色图鉴和持有记录统计常规进化分支。优先补空白家族，其次补本体。同档保留。只提供建议，是否重抽以游戏按钮为准。');
    const extra=[TZH[program.candy]&&'工厂 '+TZH[program.candy],program.bloc?.boss&&'方块 '+nm(program.bloc.boss),program.mega&&'本周 '+nm(program.mega)].filter(Boolean);
    if(extra.length)add(details,'div',extra.join(' · '));
    box.replaceChildren(body);
  }
  function queueRaid8(){
    if(document.hidden||paused||saving110()||!document.querySelector('#screen-raid.active')){clear224();clear304()}
    if(paused||saving110()||document.hidden||!document.querySelector('#screen-raid.active,#screen-tower.active')){
      if(raidTimer8){clearTimeout(raidTimer8);raidTimer8=0}
      return invest140?.stop();
    }
    if(raidTimer8)return;
    raidTimer8=setTimeout(()=>{raidTimer8=0;renderRaid8()},140);
  }
  onWin('pcp-save-ready',()=>{if(!paused&&!pureAFK&&!dead())globalThis.PCInvestView?.track150(saveSnapshot);queueRaid8()});
  onWin('pcp-pause',queueRaid8);
  onWin('pcp-picker-end414',()=>{
    if(!document.querySelector('#screen-raid.active')||paused||saving110()||document.hidden)return;
    offerSave('picker-close',false);queueRaid8();
  });
  let raidRefreshTimer8=0;
  function stopRaidRefresh8(){if(raidRefreshTimer8){clearInterval(raidRefreshTimer8);raidRefreshTimer8=0}}
  function syncRaidRefresh8(){
    const on=!dead()&&!paused&&!saving110()&&!document.hidden&&!!document.querySelector('#screen-raid.active');
    if(on){
      if(!raidRefreshTimer8)raidRefreshTimer8=hudInterval(()=>{
        if(dead()||paused||saving110()||document.hidden||!document.querySelector('#screen-raid.active')){stopRaidRefresh8();return}
        renderRaid8();
      },15000);
    }else stopRaidRefresh8();
  }
  onWin('pcp-economy110',()=>{ASK.clear();syncRaidRefresh8();showTower();queueRaid8();if(economy110)raidBox8?.remove()});
  onVis(()=>{if(dead()){stopRaidRefresh8();raidObserver.disconnect();towerObserver.disconnect();if(raidTimer8){clearTimeout(raidTimer8);raidTimer8=0}}},{onDead:true});
  const raidObserver=new NativeObserver(records=>{
    if(records.every(r=>r.target.closest?.('[data-pcp]')||[...r.addedNodes,...r.removedNodes].every(n=>n===raidBox8||n===towerBox)))return;
    // The game replaces the raid home with innerHTML. Reattach the
    // surviving panels in this observer turn, before the next paint.
    if(native304&&!native304.el.isConnected||raidBox8&&!raidBox8.isConnected){
      const root=document.querySelector('#screen-raid.active #raid-root');
      if(root&&!paused&&!saving110()&&!document.hidden&&!dead())renderRaid8();
    }
    showTower();scanRaid();queueRaid8();
  });
  const towerObserver=new NativeObserver(records=>{
    if(records.some(record=>[...record.addedNodes,...record.removedNodes].some(node=>node.nodeType===1&&(node===towerBox||node.matches('.tw-card,.tw-body,.tw'))))){showTower();queueRaid8()}
  });
  let observedTower=null;
  function bindRaid(){
    raidObserver.disconnect();
    const root=document.getElementById('raid-root');
    raidHud416?.();
    syncRaidRefresh8();
    if(root&&!document.hidden&&!paused&&!pureAFK&&root.closest('#screen-raid.active'))raidObserver.observe(root,{childList:true});
    showTower();scanRaid();queueRaid8();
  }
  onWin('pcp-save-ready',()=>{if(towerBox)showTower()});
  watchScreen('screen-raid',bindRaid,'#raid-root');
  watchScreen('screen-tower',()=>{raidHud416?.();showTower();queueRaid8()},'#tower-root');
  document.addEventListener('click',event=>{if(event.target.closest?.('#screen-raid')){scanRaid();queueRaid8();requestAnimationFrame(showTower)}},true);

  // Use the same validated inputs and storage as a manual comparison. This
  // queue never opens a game window, changes the party or starts a challenge.
  if(globalThis.PCPIdle416&&globalThis.PCGraduateView?.precompute416){
    const {create}=globalThis.PCPIdle416,view=globalThis.PCGraduateView;
    const store=B.storage.local,url=B.runtime.getURL('data/'),makeWorker=file=>createPCPWorker(file);
    const resume={};
    let away=false,battery=null,selection=0;
    const powerEvents=['levelchange','chargingchange'];
    function bindPower(b){
      if(b===battery)return;
      for(const ev of powerEvents)battery?.removeEventListener?.(ev,changed);
      battery=b;
      for(const ev of powerEvents)battery?.addEventListener?.(ev,changed);
    }
    function allow(){
      if(dead()){idleQueue416?.stop();return false}
      if(typeof smooth74!=='undefined'&&smooth74.noPrecompute())return false;
      if(away||document.hidden||paused||saving110()||tabOwner.blocked||panelActive||towerBusy||
         // Ordinary hunts can spend their whole lease waiting for map DOM.
         // Read-only work does not take that lease. Imminent shiny locks still win.
         wildFastTimer||roamBusy222||AUTO.who&&AUTO.who!=='hunt'&&AUTO.until>Date.now()||conflict103()||
         document.querySelector('#evt-pick.open,#modal-root.open,#screen-casino.active,#screen-raid.active .rh-pn[data-pn],#screen-underground.active'))return false;
      const bat=readBattery220();
      bindPower(bat);
      return !pendingBattery489&&(!bat||bat.charging||bat.level>.25);
    }
    function snapshot(){
      const s=saveSnapshot,owner=PCP.ugOwner(s);
      if(!owner||!s.mons?.length||s.lockOnly||s.rst?.battleShiny||s.rst?.raidBattle||s.linkSide==='to')return;
      const cycle=owner+'|'+dayL();
      if(resume.cycle!==cycle){resume.cycle=cycle;resume.candy=null}
      return {cycle,snap:s,program:program8(),info:DAY,selection};
    }
    const jobs=['bloc','candy'].map(kind=>({
      kind,
      prepare({snap,program,info,selection}){
        const job=globalThis.PCInvestView.request(kind,snap.program8===program?snap:{...snap,program8:program},info);
        if(!job||typeof job==='string')return;
        const preparedSig=view.signature(job);
        return {key:preparedSig+(kind==='bloc'?'|'+selection:''),job,preparedSig};
      },
      run:({job,preparedSig},signal,valid)=>view.precompute416(job,{preparedSig,plans:PLAN,store,url,makeWorker,signal,valid,resume})
    }));
    if(globalThis.PCMega417)jobs.push({
      kind:'raid',
      prepare({snap,program}){
        const day=PCP.ugDate(),event=PCP.megaEvent417(program,day);
        if(!event)return;
        const id=event.id;
        if(snap.elite?.[PCC.bossZone(id)]?.cx?.caught)return;
        return {snap,id,day,key:PCMega417.signature(snap,id,day)};
      },
      async run(item,signal,valid){
        const result=await PCMega417.load(item,{store,makeWorker,url,signal,valid});
        return result.hit?'hit':true;
      }
    });
    if(typeof idleUnder418!=='undefined'&&idleUnder418)jobs.push({
      kind:idleUnder418.kind,prepare:idleUnder418.prepare,
      run:(item,signal,valid)=>idleUnder418.run(item,{store,makeWorker,url,signal,valid})
    });
    if(globalThis.PCT?.report418)jobs.push({
      kind:'tower',prepare:({snap})=>{
        if(typeof PCInvestView.request('tower',snap)==='string')return;
        return PCPIdle416.tower418(snap,B.runtime.getManifest().version);
      },
      run:(item,signal,valid)=>PCPIdle416.prepareTower418(item,{store,makeWorker,url,signal,valid,
        plans:PLAN,idle:towerIdle418,accept:report=>{towerIdle418=report}})
    });
    const root=document.documentElement;
    function notify(status,kind){
      if(dead())return;
      if(status==='active'||status==='stop')delete root.dataset.pcpIdle;
      else root.dataset.pcpIdle=status==='start'?kind:status==='idle'?'ready':status+'-'+kind;
    }
    function changed(){if(dead())idleQueue416.stop();else idleQueue416.changed()}
    idleQueue416=create({allow,snapshot,jobs,notify,
      limited:()=>typeof smooth74!=='undefined'&&smooth74.limited(),
      idle:typeof window.requestIdleCallback==='function'&&typeof window.cancelIdleCallback==='function'?{
        request:fn=>window.requestIdleCallback(fn,{timeout:2000}),cancel:id=>window.cancelIdleCallback(id)
      }:null});
    const inputs=['pointerdown','pointermove','touchstart','touchmove','keydown','wheel','click'];
    const events=['pcp-save-ready','pcp-owner','pcp-afk','pcp-economy110','pcp-pause','pcp-interrupt200','pcp-panel-change','pcp-mode8','pcp-probe441'];
    const input=e=>{if(dead())idleQueue416.stop();else if(e.isTrusted&&!away&&!document.hidden)idleQueue416.input()};
    function visibility(){
      if(dead())idleQueue416.stop();
      else if(away||document.hidden)idleQueue416.suspend();
      else idleQueue416.input();
    }
    const hide=()=>{away=true;visibility()};
    const show=()=>{away=false;visibility()};
    const stop=idleQueue416.stop;
    idleQueue416.stop=()=>{
      idleBattery416=null;
      const index=typeof ONCH==='undefined'?-1:ONCH.indexOf(storageChanged);
      if(index>=0)ONCH.splice(index,1);
      bindPower(null);
      for(const ev of inputs)window.removeEventListener?.(ev,input,true);
      for(const ev of events)window.removeEventListener?.(ev,changed);
      window.removeEventListener?.('pagehide',hide);
      window.removeEventListener?.('pageshow',show);
      document.removeEventListener?.('visibilitychange',visibility);
      stop();
    };
    idleBattery416=b=>{if(!dead())bindPower(b);changed()};
    for(const ev of inputs)window.addEventListener(ev,input,{capture:true,passive:true});
    for(const ev of events)window.addEventListener(ev,changed);
    function storageChanged(c,a){
      if(a!=='local'||dead())return;
      if(c.pcpGradTarget441_bloc)selection++;
      if(c.pcpGradTarget441_bloc||c.pcpEvtDay)changed();
    }
    window.__pcpOnCh?.(storageChanged);
    document.addEventListener('visibilitychange',visibility);
    window.addEventListener('pagehide',hide);
    window.addEventListener('pageshow',show);
    if(document.hidden)visibility();
  }

})();

// Only a fully initialized instance can veto reinjection. A stale marker left
// by an extension reload must not block a fresh copy.
function onProbe441(e){
  if(dead()){
    window.removeEventListener('pcp-probe441',onProbe441);
    tabOwner.leave();
    stopScheduler();
    teardownVis494();
    watchScreen._hub494?.teardown?.();
  }else e.preventDefault();
}
window.addEventListener('pcp-probe441',onProbe441);
}
