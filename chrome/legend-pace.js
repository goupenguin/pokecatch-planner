// Read-only planner for legendary zone captures. The worker never receives
// the game state, only the same local battle snapshot as the team picker.
(function(G){
'use strict';
const P=G.PCP;
const deoxys=[386,38601,38602,38603];
const roam=new Set([243,244,245,380,381,481,641,642]);
const dayOnly=new Set([483,643,648,716,49201]),nightOnly=new Set([484,644,64801,717,492]);
const mythical=new Set([151,251,385,386,489,490,491,492,493,494,647,648,649,719,720,721]);
const dexEnds=[151,251,386,493,649,721];
const doors=new Set([377,378,379,486,645,647]);
const ownedReq={249:[144,145,146],250:[243,244,245],384:[382,383],483:[480,481,482],484:[480,481,482],
  487:[483,484],48701:[487],49201:[492],64101:[641],64201:[642],64501:[645],646:[643,644],
  64601:[646],64602:[646],648:[494,647],64801:[648],64901:[649],64902:[649],64903:[649],64904:[649],
  718:[716,717],719:[703],72001:[720],491:[488]};
const keys={386:'auroraticket',483:'adamant-orb',484:'lustrous-orb',48701:'griseous-orb',49201:'gracidea',
  64101:'reveal-glass',64201:'reveal-glass',64501:'reveal-glass',643:'light-stone',644:'dark-stone',
  64901:'douse-drive',64902:'shock-drive',64903:'burn-drive',64904:'chill-drive',72001:'prison-bottle'};
const typeReq={144:['ice'],145:['electric'],146:['fire'],382:['water','ice'],383:['ground','fire'],
  485:['fire','steel'],638:['steel'],639:['rock'],640:['grass'],649:['bug'],721:['fire','water']};
const dexReq=new Set([151,251,385,492,494,720]);
const leagues={150:[13,'Maître'],488:[64,'Maître Sinnoh'],643:[82,'Maître Unys'],644:[82,'Maître Unys'],
  716:[100,'Maître Kalos'],717:[100,'Maître Kalos']};
function week(at){
  const d=new Date(at),day=Math.floor(at/86400000)-(d.getUTCDay()+6)%7;
  return {monday:new Date(day*86400000).toISOString().slice(0,10),form:deoxys[Math.floor(day/7)%4]};
}
function windowReason(id,night,at){
  if(dayOnly.has(id)&&night)return '白天开放';
  if(nightOnly.has(id)&&!night)return '夜间开放';
  if(id===488||id===491){
    const phase=Date.parse(P.ugDate(at-8*3600000))/86400000%8;
    if(!night||!(id===488?[0,1]:[4,5]).includes(phase))return id===488?'满月夜开放':'新月夜开放';
  }
  return '';
}
// Conditions follow LegendZones.progress. A regional dex accepts a registered
// non-Mega form, while a completed encounter needs the exact form in storage.
function targets(s,D,C,at=Date.now()){
  const story=s?.story,f=story?.legend881,sp=D.species.sp;
  const dex=new Set([...(s.dexCaught||[]),...(s.dexLost||[])].map(Number));
  const registered=new Set(dex),own=new Set();
  for(const id of dex)if(sp[id]?.b&&!sp[id].m)registered.add(+sp[id].b);
  for(const m of s.mons||[])if(!m.lent&&!m.borrowed&&!/^(?:f|c):/.test(String(m.u)))own.add(+m.i);
  const {monday,form}=week(at),unseen=deoxys.filter(id=>!dex.has(id));
  const normalForm=f?.aurora?.[0]===monday?f.aurora[1]:unseen.includes(386)?386:unseen.length===1?unseen[0]:null;
  const reasonNormal=id=>{
    if(roam.has(id))return '需先在地图游走时捕获';
    if(doors.has(id)&&!story.doors445?.[id])return '区域谜题未解';
    if(ownedReq[id]?.some(x=>!own.has(x)))return '缺少前置宝可梦';
    if(keys[id]&&!f.items.includes(keys[id]))return '缺少开启道具';
    if(leagues[id]){
      const [limit,badge]=leagues[id];
      if(!(story.unlocked>limit||story.badges.includes(badge)||limit===100&&story.paid?.includes('100:Dianthéa')))return '地区联盟未过';
    }
    if(id===482&&!f.trainers)return '神奥训练家不足 1,000 场';
    if(id===716&&(!story.badges.includes('Maître Kalos')||!f.eggs))return '联盟后孵蛋不足 50 颗';
    if(id===717&&!f.ko)return '击倒数不足 30,000';
    if(id===718&&!f.cells)return '细胞不足 100 个';
    if((id===64601||id===64602)&&!(s.elite?.[id===64601?644:643]?.t>=1))return '前置精英 I 未过';
    if(dexReq.has(id)||typeReq[id]||id===480){
      const end=dexEnds.find(x=>x>=id),first=(dexEnds[dexEnds.indexOf(end)-1]||0)+1;
      const types=typeReq[id],start=types&&id!==721?1:first;
      let count=0;
      for(let i=start;i<=end;i++){
        if(mythical.has(i))continue;
        if(!sp[i])return '图鉴资料待同步';
        if(!dexReq.has(id)&&sp[i].L&&i>=first)continue;
        if(types&&!sp[i].t.some(t=>types.includes(t.toLowerCase())))continue;
        if(registered.has(i))count++;else if(id!==480)return '所需图鉴未集齐';
      }
      if(id===480&&count<75)return '神奥图鉴不足 75 种';
    }
    return '';
  };
  const open=[],closed=[];
  for(const bid of Object.keys(D.guides.legends).map(Number)){
    const multi=deoxys.includes(bid),zone=multi?386:bid,drive=C.isDrive93(bid);
    const e=s.elite?.[zone],cx=multi?{caught:f?.caught?.includes(bid),won:f?.won?.includes(bid)}:e?.cx;
    const shiny=multi?!unseen.length:own.has(bid)&&dex.has(bid);
    let reason='';
    if(!s.client640||!f||!Array.isArray(story.badges)||s.lockOnly)reason='入口待同步';
    else if(shiny&&cx?.caught)reason='已毕业';
    else if(multi&&!f.items.includes('auroraticket'))reason='缺少极光船票';
    else if(multi&&bid!==(shiny?form:normalForm))reason=shiny?'非本周形态':normalForm?'本周未开放此形态':'等游戏确认本周形态';
    else if(multi&&!shiny&&dex.has(bid))reason='本周形态已捕获';
    else if(!shiny)reason=reasonNormal(zone);
    else if(drive){if(!s.elite?.[649]?.cx?.caught)reason='需先捕获本体异色'}
    else if(!story.badges.includes('Forêt'))reason='地下通道未开放';
    else if(!cx?.won&&!(+(e?.r?.t??e?.t)>=5))reason='精英 I～V 不投球';
    if(!reason)reason=windowReason(zone,s.bossNight,at);
    const item={bid,shiny,key:bid+'/'+(shiny?1:0),reason};
    (reason?closed:open).push(item);
  }
  return {open,closed};
}

function ranked(rows){
  return rows.filter(r=>r.ms>0&&Number.isFinite(r.ms)).sort((a,b)=>a.ms-b.ms||b.wins-a.wins||a.bid-b.bid);
}
// A "period" ends at a successful roll, not at the end of an event.
// Keep the fixed 1% endpoints when using a different encounter to fill
// the gaps. Normal catches may retire a filler *before* the next endpoint.
// Within an interval every previous roll has already been checked. A live
// miss can use the same endpoint. Never persist this list or the seed.
let fixedMemo;
function seedOf(s){
  const k=s?.seed||s?.trainer;
  return k&&typeof k==='object'&&(k.id!=null&&k.id!==''||k.since!=null&&k.since!=='')?k:null;
}
function seedKey(s){
  const k=seedOf(s);
  return k?P.inputHash(JSON.stringify([k.since??null,k.id??null])):null;
}
function fixedNext(view){
  const key=view.seed,n=view.bossN;
  if(!key?.id||key.since==null)return null;
  if(!fixedMemo||fixedMemo.id!==key.id||fixedMemo.since!==key.since)
    fixedMemo={id:key.id,since:key.since,points:[],prevs:[]};
  const a=fixedMemo.points,hit=a.find(x=>x.start<=n&&n<x.end);
  if(hit)return hit.end-n;
  const f=P.bossForecast736(view,{mode:'fixed',limit:4096});
  if(f?.first){
    a.push({start:n,end:n+f.first});
    if(a.length>40)a.shift();
  }
  return f?.first??null;
}
function fixedPrev(view,end){
  const key=view.seed,n=view.bossN;
  if(!key?.id||key.since==null||!Number.isSafeInteger(n)||n<0)return null;
  if(n===0)return 0;
  if(!fixedMemo||fixedMemo.id!==key.id||fixedMemo.since!==key.since)
    fixedMemo={id:key.id,since:key.since,points:[],prevs:[]};
  const prevs=fixedMemo.prevs??=[];
  const hit=prevs.find(x=>x.prev<=n&&n<x.end);
  if(hit)return hit.prev;
  const known=fixedMemo.points.find(x=>x.end===n);
  if(known){
    if(Number.isSafeInteger(end)){prevs.push({prev:n,end});if(prevs.length>40)prevs.shift()}
    return n;
  }
  const floor=Math.max(0,n-4096);
  let prev=null;
  for(let k=n;k>floor;k--){
    const f=P.bossForecast736({client640:true,bossN:k-1,seed:key},{mode:'fixed',limit:1});
    if(f?.first===1){prev=k;break}
  }
  if(prev==null&&floor===0)prev=0;
  if(prev!=null&&Number.isSafeInteger(end)){
    prevs.push({prev,end});
    if(prevs.length>40)prevs.shift();
  }
  return prev;
}
function timeline(s,rows,{direct=false,at=Date.now(),count=20}={}){
  if(!s?.client640||!Number.isSafeInteger(s.bossN)||s.bossN<0)return null;
  const pool=ranked(rows).map(row=>({...row,tries:row.shiny?0:s.legTries?.[row.bid]??0}));
  const buff=P.huntActive(s,'capture',at),mult=buff?.key==='golden-razz-berry'?1.5:buff?.key==='razz-berry'?1.25:1;
  const view={client640:true,bossN:s.bossN,seed:s.seed||s.trainer};
  let total=0,balls=0;
  const list=[];
  function next(r){
    if(!r||r.shiny)return fixedNext(view);
    const timed=mult>1&&buff.until>at+total;
    const f=P.bossForecast736(view,{mode:'legend',tries:r.tries,mult:timed?mult:1,limit:4096});
    if(!f)return null;
    return timed&&at+total+f.first*r.ms>=buff.until?f.base:f.first;
  }
  for(let k=0;k<count;k++){
    if(direct&&!pool.length)break;
    const n=next(direct?pool[0]:null);
    if(n==null)return null;
    if(!n)break;
    const parts=[],before=total;
    let needed=direct?n:n-1;
    while(needed&&pool.length){
      const r=pool[0],hit=direct?n:r.shiny?0:next(r);
      if(hit==null)return null;
      const caught=hit>0&&hit<=needed,take=caught?hit:needed;
      parts.push({bid:r.bid,shiny:r.shiny,balls:take,caught});
      view.bossN+=take;total+=take*r.ms;r.tries+=take;needed-=take;
      if(caught)pool.shift();
    }
    view.bossN+=needed+(direct?0:1);balls+=n;
    if(needed)total=null;
    list.push({n,pad:n-1,balls,parts,ms:needed?null:before==null?0:total-before,total});
  }
  return list;
}
function combatKey(s,C,at=Date.now()){
  return P.inputHash(JSON.stringify(['pad881.v1',P.ugOwner(s)||seedKey(s),P.ugDate(at),C.bossModel677(s),C.roster91(s),
    (s.mons||[]).map(m=>m.w||'box'),s.under?.slots?.map(x=>x.mons)||[],s.league89?.link,s.towerInput?.to,s.linkSide,
    s.zoneCopies507,s.zoneCopies507&&[s.story?.unlocked,s.story?.badges,s.story?.paid],s.autoSwitch,s.bossNight]));
}
function entryKey(s,C,r){
  return r.key+'-'+P.inputHash(JSON.stringify([C.raidIds417(s,r.bid),C.zoneStamp507(s,r.bid),s.bossWeather?.[r.bid],
    C.battleStamp736(s,r.bid),C.bossSideStamp671(s,r.bid)]));
}
function substantiveSig(s,D,C,at=Date.now(),preTargets,preCombatKey){
  if(!s)return null;
  const calc=C||G.PCC,data=D;
  const cKey=preCombatKey??(calc?combatKey(s,calc,at):null);
  const list=preTargets??(data&&calc?targets(s,data,calc,at):null);
  const open=list?list.open.map(r=>[r.key,r.hash??(calc?entryKey(s,calc,r):r.key)]):null;
  const closed=list?list.closed.map(r=>[r.key,r.reason]):null;
  const zoneTeams=!list&&s.eventTeams?Object.keys(s.eventTeams).filter(k=>k.startsWith('zone:')).sort().map(k=>[k,s.eventTeams[k]]):null;
  return P.inputHash(JSON.stringify([
    'pad881.sub.v1',cKey,seedKey(s),!!s.client640,!!s.client641,!!s.lockOnly,
    Number.isSafeInteger(s.bossN)?s.bossN:null,s.bossNight??null,
    s.elite||null,s.story?.legend881||null,s.story?.doors445||null,
    s.legTries||null,s.buffs?.capture||null,
    s.under?.slots?.map(x=>x.mons)||[],s.zoneCopies507||null,
    open,closed,!list?[s.team||null,s.zoneRoad||null,zoneTeams]:null
  ]));
}
function valid(s,r,t){
  return t?.n===4000&&Number.isInteger(t.wins)&&t.wins>=0&&t.wins<=t.n&&
    (t.wins?Number.isFinite(t.ms)&&t.ms>0:t.ms===null)&&!!G.PCJ.padTeam881(s,r,t.team).length;
}

const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function clock(ms){
  if(ms==null)return '—';
  const s=ms>=3600000?Math.round(ms/60000)*60:Math.round(ms/1000),h=Math.floor(s/3600),m=Math.floor(s/60)%60;
  const two=n=>String(n).padStart(2,'0');
  return h?h+'时'+two(m)+'分':m?m+'分'+two(s%60)+'秒':s+' 秒';
}
function etaText(at){
  if(!Number.isFinite(at))return '待同步';
  try{
    return new Intl.DateTimeFormat('zh-CN',{
      timeZone:'Asia/Shanghai',hour:'2-digit',minute:'2-digit',second:'2-digit'
    }).format(at)+' 北京时间';
  }catch{
    return new Date(at).toISOString();
  }
}
const rate=r=>r.wins===r.n?'100%':+(100*r.wins/r.n).toFixed(3)+'%';
const pace=r=>r.ms==null?'未赢过':(r.ms>=120000?clock(r.ms):(r.ms/1000).toFixed(1)+' 秒')+'/球';
// Worker timings are always at 4×. Scale only battle time, then add
// the player's measured average delay per throw, including menus.
const oneStep={trial:{wins:1,meanWinSteps:1}};
function estimate(ms,speed,delay){
  if(ms==null)return null;
  const ratio=speed===1?G.PCC.bossTime514(oneStep,1)/G.PCC.bossTime514(oneStep,4):1;
  return ms*ratio+delay*1000;
}
const button=(id,text,pressed)=>'<button type="button" class="chip" data-pad="'+id+'"'+
  (pressed==null?'':' aria-pressed="'+pressed+'"')+'>'+text+'</button>';
function padSummary(s,rows,opts){
  if(s===undefined&&rows===undefined&&opts===undefined)return view?view.snapshot():null;
  let listRows=rows,cfg=opts;
  if(!Array.isArray(rows)){
    cfg=rows&&typeof rows==='object'?rows:{};
    listRows=Array.isArray(cfg.rows)?cfg.rows:undefined;
  }
  cfg=cfg||{};
  if(!s)return null;
  const at=Number.isFinite(cfg.at)?cfg.at:Date.now();
  const hasTiming=cfg.speed!=null||cfg.delay!=null;
  const speed=cfg.speed??4,delay=cfg.delay??0;
  const calc=cfg.C||G.PCC,data=cfg.D;
  let resolvedRows=listRows,fromView=null;
  if(resolvedRows===undefined){
    fromView=view?.reuseRows?.(s,{at,only:cfg.only,small:cfg.small,speed:cfg.speed,delay:cfg.delay,C:calc})||null;
    resolvedRows=fromView?fromView.rows:[];
  }else if(hasTiming&&!cfg.estimated){
    resolvedRows=resolvedRows.map(r=>r&&r.ms!=null?{...r,ms:estimate(r.ms,speed,delay)}:r);
  }
  const rankedRows=ranked(resolvedRows);
  const useDirect=cfg.direct!=null?!!cfg.direct:!!fromView?.direct;
  const list=cfg.list!==undefined?cfg.list:timeline(s,rankedRows,{direct:useDirect,at,count:cfg.count??20});
  const seed=seedOf(s);
  const hasSerial=!!(s.client640&&Number.isSafeInteger(s.bossN)&&s.bossN>=0&&seed);
  const currentBall=hasSerial?s.bossN:null;
  const first=list?.[0]||null;
  const hasHit=!!(hasSerial&&first&&Number.isSafeInteger(first.n)&&first.n>0);
  const nextHitBall=hasHit?currentBall+first.n:null;
  const remainingBalls=hasHit?first.n:null;
  const padBalls=hasHit?first.pad:null;
  let totalBalls=null;
  if(hasHit){
    const fixedPeriod=!useDirect||!!first.parts?.[0]?.shiny;
    const prev=fixedPeriod?fixedPrev({client640:true,bossN:currentBall,seed},nextHitBall):null;
    totalBalls=prev!=null?nextHitBall-prev:first.n;
  }
  const remainingMs=hasHit&&first.ms!=null&&Number.isFinite(first.ms)?first.ms:null;
  const etaAt=remainingMs!=null?Math.round(at+remainingMs):null;
  const done=cfg.done??fromView?.done??rankedRows.length;
  const total=cfg.total??fromView?.total??rankedRows.length;
  const errCount=cfg.errors??fromView?.errors??0;
  let confidence='none';
  if(hasHit){
    if(remainingMs==null)confidence='low';
    else if(padBalls===0&&!useDirect)confidence='high';
    else if(done<total||errCount>0)confidence='medium';
    else confidence='high';
  }
  const cKey=cfg.combatKey??(calc?combatKey(s,calc,at):null);
  const subSig=cfg.substantiveSig??substantiveSig(s,data,calc,at,undefined,cKey);
  const lead=rankedRows[0]||null;
  const sourceSnapshot=Object.freeze({
    owner:P.ugOwner(s)||seedKey(s),
    readAt:Number.isFinite(s.readAt)?s.readAt:null,
    savedAt:Number.isFinite(s.savedAt435)?s.savedAt435:null,
    asOf:at,
    bossN:currentBall,
    client640:!!s.client640,
    bossNight:!!s.bossNight,
    day:P.ugDate(at),
    combatKey:cKey,
    calcSig:s._calcSig||null,
    substantiveSig:subSig,
    mode:useDirect?'direct':'reserve',
    onlyShiny:!!(cfg.only??fromView?.only),
    smallTeam:!!(cfg.small??fromView?.small),
    speed:fromView&&cfg.speed==null?fromView.speed:speed,
    delay:fromView&&cfg.delay==null?fromView.delay:delay,
    leadBid:lead?lead.bid:null,
    leadShiny:lead?!!lead.shiny:null,
    leadMs:lead?lead.ms:null,
    done,
    total
  });
  return Object.freeze({
    currentBall,
    nextHitBall,
    padBalls,
    totalBalls,
    remainingBalls,
    remainingMs,
    etaAt,
    confidence,
    sourceSnapshot
  });
}
function createView(){
  let root,ctx,owner,scope,s,worker,activeJob,watchdog,pause=false,small=false,direct=false,only=false,rank=false;
  let speed=4,delay=0;
  const timingText=()=>'估时 '+speed+'×'+(delay?' ＋ '+delay+' 秒/球':'');
  function timing(){
    const option=(n,selected,unit)=>'<option value="'+n+'"'+(n===selected?' selected':'')+'>'+n+unit+'</option>';
    return '<div class="pad-bar"><h2>传说 BOSS 垫层</h2><button type="button" class="chip" data-pad="clock" aria-expanded="false" aria-controls="pad881-adjust">'+timingText()+'</button></div>'+
      '<div class="pad-adjust" id="pad881-adjust" hidden><div class="pad-bar">'+
      '<label>战斗速度 <select id="pad881-speed">'+[4,1].map(n=>option(n,speed,'×')).join('')+'</select></label>'+
      '<label>每球另等 <select id="pad881-delay">'+[0,1,2,3,4,5,6,8,10,15,20,30].map(n=>option(n,delay,' 秒')).join('')+'</select></label></div>'+
      '<small>填每投一球平均花在进场、加载和结算上的时间。只调整估时，不改游戏速度。</small></div>';
  }
  function changeTime(e){
    if(!active()||!['pad881-speed','pad881-delay'].includes(e.target.id))return;
    speed=+root.querySelector('#pad881-speed').value;
    delay=+root.querySelector('#pad881-delay').value;
    root.querySelector('[data-pad=clock]').textContent=timingText();
    now=Date.now();paint();
  }
  let now,entries=[],closed=[],cache={},errors=new Map(),expanded=new Set(),lastUpdate,lastSubSig,lastCombatKey;
  let frame=0,signature,transition,currentSummary=null;
  const localCaches=new Map();
  const stop=()=>{
    clearTimeout(watchdog);clearTimeout(transition);transition=null;
    if(frame){if(typeof cancelAnimationFrame==='function')cancelAnimationFrame(frame);else clearTimeout(frame);frame=0}
    worker?.terminate?.();worker=null;activeJob=null;
  };
  const hidden=()=>typeof document!=='undefined'&&!!document.hidden;
  const active=()=>!!root?.isConnected&&!!ctx?.active?.()&&!hidden();
  const name=r=>esc(ctx.name(r.bid));
  const label=r=>(r.shiny?'异色':'普通')+' · '+name(r);
  const image=r=>ctx.icon(r.bid,r.shiny);
  const get=(r,mini=small)=>mini&&cache[r.hash]?.mini||cache[r.hash]?.base;
  const jobs=()=>entries.filter(r=>!get(r,false)||small&&get(r,false).team.length===6&&!cache[r.hash].mini);
  function schedule(){
    if(frame)return;
    const run=()=>{frame=0;if(active())paint()};
    frame=typeof requestAnimationFrame==='function'?requestAnimationFrame(run):setTimeout(run,0);
  }
  function next(){
    if(!active()||pause||activeJob)return;
    const r=jobs().find(x=>!errors.has(x.key));
    if(!r){worker?.terminate?.();worker=null;schedule();return}
    activeJob=r;
    const w0=worker;
    const fail=reason=>{
      if(!active())return;
      errors.set(r.key,reason);
      clearTimeout(watchdog);worker?.terminate?.();worker=null;activeJob=null;
      pause=true;schedule();
    };
    try{
      const w=worker??=ctx.spawn();
      w.onmessage=({data})=>{
        if(worker!==w||!active()||activeJob!==r||data?.t!=='pad881'||data.key!==r.key)return;
        clearTimeout(watchdog);
        if(!valid(s,r,data.result)){
          errors.set(r.key,data.error==='暂无可用队伍'?data.error:'复核未完成');
        }else{
          const v=cache[r.hash]??={};
          if(v.base)v.mini=data.result;else v.base=data.result;
          ctx.memo?.put?.(scope,cache);
        }
        activeJob=null;schedule();next();
      };
      w.onerror=w.onmessageerror=()=>{if(worker===w)fail('计算中断')};
      watchdog=setTimeout(()=>{if(worker===w)fail('本项超时')},45000);
      w.postMessage({t:'pad881',entry:{key:r.key,bid:r.bid,shiny:r.shiny},lineup:get(r,false),
        base:ctx.base,...(!w0?{snap:s}:{})});
    }catch(_){fail('计算无法启动')}
  }
  function team(r){
    const members=G.PCJ.padTeam881(s,r,r.team);
    return '<ol class="pad-team">'+members.map((m,i)=>'<li>'+ctx.icon(m.i,!!m.s)+
      '<span>'+(i+1)+' · '+(m.borrowed?'借 · ':'')+(m.s?'异色':'普通')+'</span><b>'+esc(ctx.name(m.i))+'</b></li>').join('')+'</ol>';
  }
  function card(r){
    const base=get(r,false);
    const other=small&&base&&base!==r&&base.team.length>r.team.length;
    return team(r)+'<div class="pad-bar"><small>'+(r.saved?'原队':'推荐队')+' · '+r.team.length+' 人 · '+
      r.wins+' / '+r.n+' 胜'+(other?' · 原队 '+pace({ms:estimate(base.ms,speed,delay)}):'')+'</small>'+
      button('calc-'+r.bid,'带队试算')+'</div>';
  }
  function header(rows,done,n,shown){
    const r=rows[0],waiting=done<n,err=errors.size;
    const text=waiting?(pause?'已暂停':activeJob?'正在试算 '+name(activeJob):'部分未完成'):'已比较全部队伍';
    const meter='<div class="pad-bar"><span role="status">'+text+' · '+done+' / '+n+'</span>'+
      (pause||err&&!activeJob?button('resume','继续复核'):waiting?button('pause','暂停'):'')+'</div>'+
      '<progress value="'+done+'" max="'+Math.max(1,n)+'" aria-label="试算进度"></progress>';
    return '<div class="pad-bar pad-options">'+button('only','仅异色',only)+button('all','普通＋异色',!only)+
      button('small',small?'已选 4～6 人':'再比 4～5 人',small)+'</div>'+
      (n?meter:'')+(err?'<p class="pad-warn">'+err+' 项未完成，速度榜可查原因。</p>':'')+
      (!r?'<p>'+(!n?'当前没有可垫层的传说捕获战。':!shown?'当前没有可垫层的异色捕获战。选「普通＋异色」可查看普通首领。':
        waiting?(pause?'继续复核后可查看用时。':activeJob?'正在为可打的首领配队。':'暂时无法估时，请查看速度榜。'):'暂无模拟获胜的队伍。')+'</p>':
        '<div class="pad-bar pad-lead">'+image(r)+'<div><small>'+(waiting?'暂时最快':'模拟最快')+' · '+(r.shiny?'异色':'普通')+'捕获</small><h3>'+
        name(r)+'</h3></div><strong>'+pace(r)+'<small>模拟胜率 '+rate(r)+'</small></strong></div>'+card(r));
  }
  function forecast(rows,preList){
    const list=preList!==undefined?preList:timeline(s,rows,{direct,at:now});
    if(!list)return '<p>缺少本账号的投球进度，请回到游戏刷新存档。</p>';
    const first=list[0],line=first?.parts[0];
    const advice=!first?(direct?'没有可继续捕获的对象。':'4,096 球内未发现命中点。'):
      !rows.length||first.ms==null?'第 '+first.n+' 球是固定 1% 命中点，暂时只列球序。':
      !first.pad?(direct?'下一球就能捕获。':'现在就换目标，下一球命中。'):
      direct?'连续打 '+name(line)+'，预计第 '+first.n+' 球捕获。':
      '先垫 '+first.pad+' 球，第 '+first.n+' 球换目标。';
    const gaps=list.slice(1,3).map((x,i)=>(i?'再下一期':'下一期')+' '+x.n+' 球').join(' · ');
    const tactics=x=>x.parts.map(y=>name(y)+' × '+y.balls+(y.caught?'（捕获）':'')).join(' → ');
    const changes=!direct&&list.some(x=>x.parts.length>1||x.parts[0]?.caught);
    const summary=currentSummary||padSummary(s,rows,{
      direct,at:now,list,only,small,speed,delay,estimated:true,
      C:ctx?.C,D:ctx?.D,combatKey:lastCombatKey,substantiveSig:lastSubSig
    });
    const summaryLine=summary&&Number.isSafeInteger(summary.currentBall)
      ? '<small class="pad-summary" data-pad-summary>当前共用序号 '+summary.currentBall+
        ' · 本期命中第 '+(summary.nextHitBall??'待同步')+' 球 · 还剩 '+
        (summary.remainingBalls??'待同步')+' 球（垫 '+(summary.padBalls??'—')+' 球） · 约 '+
        (summary.remainingMs!=null?clock(summary.remainingMs):'待同步')+' · 预计 '+etaText(summary.etaAt)+'</small>'
      : '<small class="pad-summary" data-pad-summary>投球序号待同步，先回游戏刷新存档</small>';
    return '<div class="pad-bar pad-options">'+button('reserve','留最后一球',!direct)+button('direct','抓到就换',direct)+'</div>'+
      '<div class="pad-call"><b>'+advice+(first?.ms>0?' 约 '+clock(first.ms):'')+'</b>'+(gaps?'<span>'+gaps+'</span>':'')+'</div>'+
      summaryLine+
      '<p class="sub">'+(direct?'每期都打当前最快的一只，计入捕获那场。抓到后从候选移除。':'每期最后一球留给另一个固定 1% 的目标。用球数含最后一球，耗时只算前面的垫球。')+'</p>'+
      (!list.length?'':'<table class="pad-table"><thead><tr><th>期</th><th>用球</th><th>垫球</th><th>本期耗时</th><th>累计耗时</th></tr></thead><tbody>'+
       list.map((x,i)=>'<tr data-turn="'+(i+1)+'"><th scope="row">'+(i+1)+'</th><td>'+x.n+'</td><td>'+x.pad+'</td><td>'+clock(x.ms)+'</td><td>'+clock(x.total)+'</td></tr>'+
         ((direct||changes)&&x.parts.length?'<tr class="pad-detail"><td colspan="5">'+tactics(x)+'</td></tr>':'')).join('')+
       '</tbody></table>')+
      (list.length&&list.length<20?'<p class="sub">'+(direct?'只列当前可捕获的对象，解锁后再算。':'剩余间隔超过 4,096 球，停止外推。')+'</p>':'')+
      (list.some(x=>x.ms==null)?'<p class="sub">— 表示没有足够的可用队伍估时。</p>':'')+
      '<p class="sub">异色固定 1%。普通捕获另计树果到期和各自保底，提前抓到会换下一只。精英 I～V 不投球。其他共用序号的首领投球也会推进本表。</p>';
  }

  function ranking(all){
    const ordered=all.slice().sort((a,b)=>(a.ms??Infinity)-(b.ms??Infinity)||b.wins-a.wins||a.bid-b.bid);
    return '<p class="sub">按平均每球耗时排列。展开可核对出场顺序。</p>'+ordered.map((r,i)=>
      '<details data-entry="'+r.bid+'"'+(expanded.has(r.bid)?' open':'')+'><summary><span>'+(i+1)+'</span>'+image(r)+
      '<span>'+name(r)+'<small>'+(r.shiny?'异色':'普通')+' · '+r.team.length+' 人</small></span><b>'+pace(r)+'<small>'+rate(r)+'</small></b></summary>'+
      '<div data-order>'+(expanded.has(r.bid)?card(r):'')+'</div></details>').join('')+
      entries.filter(r=>(!only||r.shiny)&&errors.has(r.key)).map(r=>'<p>'+label(r)+' · '+esc(errors.get(r.key))+'</p>').join('');
  }
  function result(r){
    const t=get(r);
    return t?{...r,...t,ms:estimate(t.ms,speed,delay)}:null;
  }
  function updateSummary(rows,list){
    if(!s){currentSummary=null;return null}
    const visible=entries.filter(r=>!only||r.shiny);
    const useRows=rows??ranked(visible.map(result).filter(Boolean));
    const total=entries.length,done=total-jobs().length;
    currentSummary=padSummary(s,useRows,{
      direct,at:now,list,only,small,speed,delay,estimated:true,
      done,total,errors:errors.size,
      C:ctx?.C,D:ctx?.D,combatKey:lastCombatKey,substantiveSig:lastSubSig
    });
    return currentSummary;
  }
  function paint(){
    const visible=entries.filter(r=>!only||r.shiny),all=visible.map(result).filter(Boolean),rows=ranked(all);
    const done=entries.length-jobs().length;
    const list=timeline(s,rows,{direct,at:now});
    updateSummary(rows,list);
    const write=(id,html)=>{
      const el=root?.querySelector?.('[data-box="'+id+'"]');
      if(el&&el.last881!==html){el.innerHTML=html;el.last881=html}
    };
    write('top',header(rows,done,entries.length,visible.length));
    write('tabs',button('periods','未来 20 期',!rank)+button('rank','速度榜 · '+visible.length,rank));
    write('body',rank?ranking(all):forecast(rows,list));
    const finished=closed.filter(r=>r.reason==='已毕业'),other=closed.filter(r=>r.reason!=='已毕业');
    const group=(list,title)=>!list.length?'':'<details><summary>'+title+' · '+list.length+'</summary>'+
      list.map(x=>'<span class="pad-closed">'+image(x)+name(x)+(title==='已毕业'?'':' · '+esc(x.reason))+'</span>').join('')+'</details>';
    write('foot','<p class="sub">胜一场投一球。按当前开放时段和可用阵容推算，已计入败场重打。'+
      (delay?'每球另计 '+delay+' 秒等待。':'默认不计进场和加载，可在页顶调整估时。')+'跨昼夜、换周或派遣后以刷新结果为准。只做试算，不会开战。</p>'+
      group(other,'暂不参战')+group(finished,'已毕业'));
  }
  function click(e){
    const el=e.target.closest('[data-pad]');
    if(!el||!active())return;
    const id=el.dataset.pad;
    if(id==='clock'){
      const box=root.querySelector('#pad881-adjust');
      box.hidden=!box.hidden;el.setAttribute('aria-expanded',String(!box.hidden));return;
    }
    if(id==='pause'){pause=true;stop();arm()}
    else if(id==='resume'){errors.clear();pause=false}
    else if(id==='small'){stop();small=!small;pause=false;errors.clear();arm()}
    else if(id==='only'||id==='all')only=id==='only';
    else if(id==='reserve'||id==='direct')direct=id==='direct';
    else if(id==='periods'||id==='rank')rank=id==='rank';
    else if(id.startsWith('calc-')){
      const r=entries.find(r=>r.bid===+id.slice(5)),t=r&&get(r);
      if(t&&valid(s,r,t))ctx.calc(r,G.PCJ.padTeam881(s,r,t.team));
      return;
    }
    next();paint();
  }
  function toggle(e){
    const el=e.target,bid=+el.dataset.entry;
    if(!root.contains(el)||!bid)return;
    if(!el.open){expanded.delete(bid);return}
    const r=entries.find(x=>x.bid===bid);
    if(!r||!get(r))return;
    expanded.add(bid);el.querySelector('[data-order]').innerHTML=card(result(r));
  }
  function arm(){
    clearTimeout(transition);
    const t=Date.now(),b=P.huntActive(s,'capture',t);
    const edge=new Date(t);
    edge.setHours(edge.getHours()<8?8:edge.getHours()<20?20:32,0,0,0);
    const hour=3600000;
    const nextTime=Math.min(edge.getTime(),(Math.floor(t/hour)+1)*hour,b?.until>t?b.until:Infinity);
    transition=setTimeout(()=>{if(active())refreshTime(Date.now())},Math.max(50,nextTime-t+50));
  }
  function refreshTime(at=Date.now()){
    if(!s)return null;
    now=Number.isFinite(at)?at:Date.now();
    if(active()){paint();arm()}
    else updateSummary();
    return currentSummary;
  }
  function reuseRows(targetSnap,opts={}){
    if(!s||!ctx||!entries.length)return null;
    const calc=opts.C||ctx.C,at=Number.isFinite(opts.at)?opts.at:Date.now();
    if((P.ugOwner(targetSnap)||seedKey(targetSnap))!==owner)return null;
    if(combatKey(targetSnap,calc,at)!==lastCombatKey)return null;
    const useOnly=opts.only!=null?!!opts.only:only;
    const useSmall=opts.small!=null?!!opts.small:small;
    const useSpeed=opts.speed??speed;
    const useDelay=opts.delay??delay;
    const rows=[];
    for(const r of entries){
      if(useOnly&&!r.shiny)continue;
      if(entryKey(targetSnap,calc,r)!==r.hash)continue;
      const t=get(r,useSmall);
      if(!t||!valid(targetSnap,r,t))continue;
      rows.push({...r,...t,ms:estimate(t.ms,useSpeed,useDelay)});
    }
    return {rows,direct,only:useOnly,small:useSmall,speed:useSpeed,delay:useDelay,
      done:entries.length-jobs().length,total:entries.length,errors:errors.size};
  }
  function mount(host,c){
    const incoming=c?.snap,t=Number.isFinite(c?.now)?c.now:Date.now(),who=P.ugOwner(incoming)||seedKey(incoming);
    if(!host||!incoming)return;
    const wasTransition=!!transition;
    const ownerChanged=owner!==who;
    const changed=host!==root||ownerChanged;
    if(changed){
      stop();
      if(ownerChanged){
        direct=small=only=rank=pause=false;speed=4;delay=0;
        expanded.clear();errors.clear();localCaches.clear();
        scope=null;signature=null;lastUpdate=null;lastSubSig=null;lastCombatKey=null;
        entries=[];closed=[];cache={};currentSummary=null;
      }
      root=host;owner=who;
      root.innerHTML='<section class="card">'+timing()+'<div data-box="top"></div></section><section class="card"><div class="pad-bar pad-tabs" data-box="tabs"></div><div data-box="body"></div></section><section class="card" data-box="foot"></section>';
      root.onclick=click;root.onchange=changeTime;
      root.addEventListener?.('toggle',toggle,true);
    }
    ctx=c;
    const view=incoming;
    const fastKey=JSON.stringify([
      view.story?.legend881,view.story?.doors445,view.elite,view.bossNight,
      view.bossN,view.legTries,view.buffs?.capture,!!view.client640,!!view.client641,
      !!view.lockOnly,seedKey(view),view.team||null,view.under?.slots?.map(x=>x.mons)||[],
      view.zoneCopies507||null,P.ugDate(t),week(t).monday,P.ugDate(t-8*3600000)
    ]);
    if(!changed&&wasTransition&&view===s&&lastUpdate===fastKey){
      if(now!==t){now=t;paint();arm()}
      return;
    }
    if(!changed&&view._calcSig&&view._calcSig===s?._calcSig&&lastUpdate===fastKey){
      s=view;now=t;
      arm();
      if(!wasTransition&&!pause&&jobs().length)next();
      paint();
      return;
    }
    const {C,D}=ctx;
    const cKey=combatKey(view,C,t);
    const group=ctx.memo?ctx.memo.key('pad881',cKey):'pad881:'+cKey;
    const list=targets(view,D,C,t);
    for(const r of list.open)r.hash=entryKey(view,C,r);
    const sig=group+'|'+list.open.map(r=>r.hash).join('|');
    const subSig=substantiveSig(view,D,C,t,list,cKey);
    lastUpdate=fastKey;
    lastCombatKey=cKey;
    lastSubSig=subSig;
    const combatChanged=sig!==signature;
    if(combatChanged||changed){
      if(combatChanged){stop();errors.clear()}
      signature=sig;
      if(scope!==group||!cache){
        scope=group;
        const local=localCaches.get(group);
        const persisted=ctx.memo?.get?.(group);
        cache=local?(persisted?{...persisted,...local}:local):(persisted?{...persisted}:{});
        localCaches.set(group,cache);
        while(localCaches.size>8)localCaches.delete(localCaches.keys().next().value);
      }
      entries=list.open;
      for(const r of entries){
        const pair=cache[r.hash];
        if(!pair)continue;
        if(!valid(view,r,pair.base))delete cache[r.hash];
        else if(pair.mini&&!valid(view,r,pair.mini))delete pair.mini;
      }
      closed=list.closed;s=view;now=t;
      arm();
      if(jobs().length)next();
      paint();
      return;
    }
    closed=list.closed;s=view;now=t;
    arm();
    if(!wasTransition&&!pause&&jobs().length)next();
    paint();
  }
  return {mount,stop,refreshTime,reuseRows,snapshot:()=>currentSummary};
}
let view;
G.PCPad881={targets,week,ranked,timeline,combatKey,entryKey,substantiveSig,valid,clock,estimate,
  padSummary,snapshot:padSummary,
  mount:(el,ctx)=>(view??=createView()).mount(el,ctx),
  refreshTime:at=>view?.refreshTime(at)??null,
  stop:()=>view?.stop(),reset:()=>{view?.stop();view=null;fixedMemo=null}};
})(globalThis);
