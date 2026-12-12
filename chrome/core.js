// 名字对照（只在这一处改）：游戏简体中文包 lang-zh-Hans.7e87a6c308.js（2026-12-11 从线上取回核对）里 Galeries=坑道、Inondés=水淹、Volcaniques=火山、Cristaux=水晶、Obscurs=幽暗、Anciens=远古、Souterrain=地下通道。
(typeof self!=='undefined'?self:window).PCP_NAMES={biome:{flooded:'水淹',volcanic:'火山',crystal:'水晶',dark:'幽暗',ancient:'远古',galleries:'坑道'},ugTab:'地下通道'};
/* Poke'Catch 规划器核心：只读。只处理存档的副本，不碰游戏页面、不写游戏存档、不读登录信息。 */
(function(G){
'use strict';
const SAVE_KEY='gachamon-save-v1';
// ---- 存档解包（照搬游戏 SaveWire 的 fmt:2 解包规则） ----
function unpack(y){
  if(!y||typeof y!=='object'||y.fmt!==2||!y.mz) return y;
  const k=y.mz,r=Array.isArray(k.r)?k.r:[],w=Array.isArray(k.w)?k.w:[],o={...y};delete o.mz;delete o.fmt;
  const b36=s=>typeof s==='string'&&/^[0-9a-z]{8}/.test(s)?parseInt(s.slice(0,8),36):NaN;
  o.mons=(k.m||[]).map(a=>{if(!Array.isArray(a))return a;const p={shiny:false};
    if(a[0]!=null)p.uid=a[0];if(a[1]!=null)p.id=a[1];if(a[2]!=null)p.level=a[2];if(a[3]!=null)p.xp=a[3];
    if(a[4]!=null)p.reg=r[a[4]];if(a[5]!=null)p.where=w[a[5]];
    if(Number.isSafeInteger(a[6])&&Number.isSafeInteger(b36(a[0])))p.caughtAt=b36(a[0])+a[6];
    if(a[7]&&typeof a[7]==='object'&&!Array.isArray(a[7]))Object.assign(p,a[7]);return p});
  if(k.dx===1&&y.dex&&typeof y.dex==='object'){o.dex={};for(const id of Object.keys(y.dex)){const a=y.dex[id];
    /* 0.4.24：照游戏 SaveWire Ie() 补回 a[2] 地区捕获位（regs），图鉴树果「本地区没抓过×3」要用 */if(!Array.isArray(a)){o.dex[id]=a;continue}const d={};if(Number.isSafeInteger(a[2])&&a[2]>=0){d.regs={};for(let p=0;p<r.length;p++)if(a[2]&(1<<p))d.regs[r[p]]=1}if(a[0]!=null)d.caught=a[0];if(a[1]!=null)d.firstAt=a[1];if(a.length>3&&a[3]!==null)d.shiny=a[3];if(a.length>4&&a[4]!==null)d.n=a[4];o.dex[id]=d}}
  return o;
}
// 树果加成：只挑 key / until 两个字段
function slimBuffs(b){const o={};if(b&&typeof b==='object')for(const [fam,v] of Object.entries(b)){if(v&&typeof v==='object'&&typeof v.key==='string'&&Number.isFinite(+v.until))o[fam]={key:v.key,until:+v.until,...(v.side?{side:String(v.side)}:{})}}return o}
// ---- 只挑规划需要的字段（白名单），其余一概不带 ----
function slim(raw,meta){
  const S=unpack(raw)||{};const mons=[];
  const add=(m,where)=>{if(m&&m.uid&&m.id)mons.push({u:m.uid,i:m.id,l:m.level||1,x:m.xp||0,s:m.shiny?1:0,r:Math.max(0,Math.min(5,Math.floor(+m.rank||0))),c:m.caughtAt||0,w:where,taste:m.taste||null,fav:m.fav?1:0,...(Number.isFinite(+m.penCandy)?{penCandy:+m.penCandy}:{}),...(m.ot?{o:1}:{}),...(Number.isFinite(+m.tries)&&+m.tries>0?{tries:Math.floor(+m.tries)}:{}),...(Array.isArray(m.ban)&&m.ban.length?{b:m.ban.filter(x=>typeof x==='string').slice(0,40)}:{})})};
  const candyAway=new Set(((S.candy&&S.candy.run&&S.candy.run.mons)||[]).map(m=>String(m&&m.src)).filter(x=>x!=='undefined'&&x!=='null'));
  (S.mons||[]).forEach(m=>add(m,candyAway.has(String(m.uid))?'candy':'box'));
  ((S.pension&&S.pension.mons)||[]).forEach(x=>{const m=x&&x.mon;if(!m)return;const mm={...m};if(Number.isFinite(+x.candy))mm.penCandy=+x.candy;add(mm,'pension')});
  ((S.under&&S.under.slots)||[]).forEach((sl,j)=>(sl&&sl.mons||[]).forEach(m=>add(m,'under'+j)));
  const dexShiny=[],dexCaught=[],dexHere={};for(const [id,d] of Object.entries(S.dex||{})){if(d&&d.shiny)dexShiny.push(+id);if(d&&((d.caught||0)>0||d.shiny))dexCaught.push(+id);if(d&&d.regs&&typeof d.regs==='object')for(const rg of Object.keys(d.regs))if(d.regs[rg])(dexHere[rg]||(dexHere[rg]=[])).push(+id)}
  const mega={g:{},s:{},n:{},q:{},r:{}};for(const t of ['g','s'])for(const [k,v] of Object.entries((S.mega&&S.mega[t])||{})){const n=Array.isArray(v)?(+v[0]||0)+(+v[1]||0):(+v||0);if(n>0)mega[t][k]=n}
  // 只读：超级石判定次数。n = 打倒对应家族时的判定次数（Mega.drop），q = 拾取点石头判定次数。不读登录信息。
  for(const [k,v] of Object.entries((S.mega&&S.mega.n)||{})){const n=Math.max(0,Math.floor(+v||0));if(n>0)mega.n[k]=n}
  for(const [k,v] of Object.entries((S.mega&&S.mega.q)||{})){const n=Math.max(0,Math.floor(+v||0));if(n>0)mega.q[k]=n}
  for(const [k,v] of Object.entries((S.mega&&S.mega.r)||{})){const n=Math.max(0,Math.floor(+v||0));if(n>0)(mega.r||={})[k]=n}
  const battles=Math.max(0,Math.floor(+((S.stats&&S.stats.battles)||0)));const wildN=Number.isFinite(+S.wildN)?Math.max(0,Math.floor(+S.wildN)):null;
  const items={};for(const [k,v] of Object.entries(S.items||{}))if(/candy|berry|ball|gem|shard|geode|taste/i.test(k))items[k]=v;
  const ownPlates=S.under&&S.under.plates&&typeof S.under.plates==='object'?Object.keys(S.under.plates).filter(k=>S.under.plates[k]):[];
  const sumLoot=(s)=>{const geo=[0,0,0,0,0];let shards=0;const loot=s&&s.res&&Array.isArray(s.res.loot)?s.res.loot:null;if(!loot)return null;
    for(const floor of loot){if(!Array.isArray(floor))continue;for(const it of floor){if(!it||typeof it!=='object')continue;
      if(it.k==='geode'&&it.t!=null){const t=Math.max(0,Math.min(4,+it.t|0));geo[t]++}
      else if(it.k==='shards')shards+=Math.max(0,+it.n||0);
      else if(it.k==='plate'&&it.type!=null){const t=Math.max(0,Math.min(4,+(it.t!=null?it.t:0)|0));if(ownPlates.includes(String(it.type)))geo[t]++}}}
    return {geodes:geo,shards}};
  const under=S.under?{geodes:Array.isArray(S.under.geodes)?S.under.geodes.map(x=>+x||0):null,used:S.under.used&&typeof S.under.used==='object'?S.under.used:{},sent:S.under.sent||0,extra:Math.max(0,Math.min(3,+S.under.extra||0)),day:S.under.day||null,plates:ownPlates,slots:(S.under.slots||[]).map((s,i)=>{const lo=sumLoot(s);return {theme:s&&(s.theme||s.key),bay:Number.isInteger(+s.bay)?+s.bay:i,mons:(s&&s.mons||[]).map(m=>m.uid),floor:s&&(s.floor||s.best||(s.res&&s.res.floors)),end:s&&s.end||null,start:s&&s.start||null,rc:s&&s.recalled!=null?+s.recalled||1:null,...(lo?{loot:lo}:{})}}),next:S.under.next||null,gems:S.under.gems||{},shown:S.under.shown||null,best:S.under.best||null}:null;
  return {v:1,readAt:Date.now(),money:Number.isFinite(+S.money)?+S.money:null,lastTick:S.lastTick||null,device:(meta&&meta.device)||'',mons,dexShiny,dexCaught,dexHere,linkSide:(S.link&&S.link.side)||null,roam:wildRoamSlim(S.roam),mega,battles,wildN,items,
    eggLaid:Number.isFinite(S.pension?.laid)?Math.max(0,Math.floor(S.pension.laid)):Math.max(0,(+S.stats?.hatched||0)+(S.pension?.eggs||[]).length),incubators:Math.min(4,Math.max(S.pension?.open?.eggs??1,(S.pension?.eggs||[]).length,1)),team:S.team||[],teamSets:S.teamSets||null,buddy:(S.buddy&&S.buddy.uid)||null,buffs:slimBuffs(S.buffs),tradeExp:(S.tradeOut&&Number.isFinite(+S.tradeOut.expires))?+S.tradeOut.expires:null,belue:Math.max(0,Math.min(4,+((S.pension&&S.pension.bx)||0))),eggs:((S.pension&&S.pension.eggs)||[]).map(e=>({id:e.id||e.mon&&e.mon.id,hatchAt:e.hatchAt,laidAt:e.laidAt,shiny:!!(e.shiny||e.mon&&e.mon.shiny)})),under,
    story:S.adv?{unlocked:Math.max(0,+S.adv.unlocked||0),chapter:Math.max(0,+S.adv.chapter||0),node:Math.max(0,+S.adv.node||0),nodeType:S.adv.nodes?.[+S.adv.node||0]?.type||null,gymLeader:S.adv.nodes?.[+S.adv.node||0]?.gym?.leader||null,battleKind:S.adv.battle?.kind||null,activity:S.adv.event?'event':S.adv.zone?'zone':S.adv.tower?'tower':S.adv.league?'league':null,pending:!!S.adv.pending,badges:Array.isArray(S.adv.badges)?S.adv.badges.slice():[],paid:Object.keys(S.adv.paidLeaders||{}).filter(k=>S.adv.paidLeaders[k])}:null,
    training:S.adv?{speed:+S.adv.speed||1,paused:!!S.adv.paused,loops:Array.isArray(S.adv.loops)?S.adv.loops.map(String).slice(0,100):(S.adv.repeat?[String(S.adv.chapter)]:[]),runs:Math.max(0,+S.adv.runs||0),autoSwitch:S.autoSwitch!==false}:null,
    pace:S.stats&&+S.stats.playMs>0&&(+S.stats.battles>0||+S.stats.wins>0)?{b:+S.stats.battles||+S.stats.wins,ms:+S.stats.playMs}:null,
    rst:S.adv?{ch:+S.adv.chapter||0,nodeName:S.adv.nodes?.[+S.adv.node||0]?.name||null,node:+S.adv.node||0,nodes:(S.adv.nodes||[]).map(n=>({name:n.name,type:n.type,...(n.roamer?{roamer:true}:{})})),battle:!!S.adv.battle,battleKind:S.adv.battle?.kind||null,battleWk:Number.isInteger(S.adv.battle?.wk)?S.adv.battle.wk:null,battleShiny:!!S.adv.battle?.enemies?.some(e=>e.shiny),why:S.adv.event?'活动':S.adv.zone?'传说区域':S.adv.tower?'对战塔':S.adv.league?'精英联盟':''}:null,
    eventTeams:S.eventTeams&&typeof S.eventTeams==='object'?Object.fromEntries(Object.entries(S.eventTeams).filter(([k,v])=>/^(zone:\d+|wb|bloc)$/.test(k)&&Array.isArray(v)).map(([k,v])=>[k,v.slice(0,10)])): {},
    legTries:Object.fromEntries(Object.entries(S.legTries||{}).filter(([k,v])=>/^\d+$/.test(k)&&Number.isFinite(+v)&&+v>=0).map(([k,v])=>[k,Math.floor(+v)])),
    badges:S.adv&&S.adv.badges?Object.keys(S.adv.badges).length:null,cur:(S.adv&&S.adv.zone&&typeof S.adv.zone==='object')?{zone:String(S.adv.zone.id==null?'':S.adv.zone.id),foe:String(S.adv.zone.foe==null?'':S.adv.zone.foe),elite:Math.max(0,Math.min(9,Math.floor(+S.adv.zone.elite||0)))}:null,elite:(S.elite&&typeof S.elite==='object')?Object.fromEntries(Object.entries(S.elite).filter(([k,v])=>v&&typeof v==='object').map(([k,v])=>[k,{t:Math.max(0,Math.min(5,+((v.r&&typeof v.r==='object')?v.r.t:v.t)||0)),cx:v.cx&&typeof v.cx==='object'?{won:!!v.cx.won,caught:!!v.cx.caught}:null}])):null,bloc:S.bloc&&typeof S.bloc==='object'?{played:typeof S.bloc.played==='string'?S.bloc.played:null,best:Number.isFinite(+S.bloc.best)?+S.bloc.best:null,last:S.bloc.last&&typeof S.bloc.last==='object'?{day:S.bloc.last.day||null,boss:+S.bloc.last.boss||null,taste:S.bloc.last.taste||null,step:+S.bloc.last.step||0}:null}:null,candy:S.candy&&typeof S.candy==='object'?{played:typeof S.candy.played==='string'?S.candy.played:null,best:+S.candy.best||0,run:S.candy.run?{day:S.candy.run.day||null,type:S.candy.run.type||null,floor:+S.candy.run.floor||0,ms:Math.max(0,Math.round(+S.candy.run.ms||0)),mons:(S.candy.run.mons||[]).map(m=>m.src).filter(x=>x!=null)}:null,last:S.candy.last&&typeof S.candy.last==='object'?{day:S.candy.last.day||null,type:S.candy.last.type||null,floor:+S.candy.last.floor||0,from:+S.candy.last.from||1,ms:Math.max(0,Math.round(+S.candy.last.ms||0)),got:S.candy.last.got&&typeof S.candy.last.got==='object'?Object.fromEntries(['exp-candy-xl','exp-candy-big','rare-candy'].map(k=>[k,+S.candy.last.got[k]||0])):null,team:Array.isArray(S.candy.last.team)?S.candy.last.team.map(String):[]}:null}:null,tower:S.tower&&typeof S.tower==='object'?{top:Math.max(0,Math.floor(+S.tower.top||0)),bestFloor:S.tower.best&&S.tower.best.week?Math.max(0,Math.floor(+S.tower.best.floor||0)):0,bestMs:S.tower.best&&Number.isFinite(+S.tower.best.ms)?Math.round(+S.tower.best.ms):null,bestWeek:S.tower.best&&S.tower.best.week||null,bp:Math.max(0,Math.floor(+S.tower.bp||0)),runFloor:S.tower.run?Math.max(0,Math.floor(+S.tower.run.floor||0)):0}:null,trainer:S.trainer&&S.trainer.name||null,seed:(S.trainer&&(S.trainer.since!=null||S.trainer.id!=null))?{since:S.trainer.since??'',id:S.trainer.id??''}:null};
}
function readLocalSave(){const s=localStorage.getItem(SAVE_KEY);if(!s)return null;return slim(JSON.parse(s),{device:navigator.userAgent.slice(0,60)})}
// 游戏 fixedRoll 同款算法。seed（since/id）只进私有同步白名单，方便盒子端算进度；绝不进公开仓库，也不含登录信息
function mkRoll(K,since,id){const seed=`${since??''}:${id??''}`;const prefixes=new Map();
  // fixedRoll is a deterministic hash, not a geometric random draw. Preserve
  // every exact roll while hashing the unchanged seed and tag only once.
  const fn=(f,n,i=0)=>{let p=prefixes.get(f);if(!p){let y=1779033703^(K[0]<<16|K[1]),l=3144134277^(K[2]<<16|K[3]);const prefix=`${seed}|${f}|`;
      for(let j=0;j<prefix.length;j++){const c=prefix.charCodeAt(j);y=Math.imul(y^c,2654435761);l=Math.imul(l^c,1597334677)}p=[y,l];prefixes.set(f,p)}
    let ye=p[0],la=p[1];const suffix=`${n}|${i}`;for(let j=0;j<suffix.length;j++){const c=suffix.charCodeAt(j);ye=Math.imul(ye^c,2654435761);la=Math.imul(la^c,1597334677)}
    ye=Math.imul(ye^ye>>>16,2246822507)^Math.imul(la^la>>>13,3266489909);la=Math.imul(la^la>>>16,2246822507)^Math.imul(ye^ye>>>13,3266489909);return (4294967296*(2097151&la)+(ye>>>0))/9007199254740992};
  fn._seedTag=K.join(',')+'|'+seed;return fn;}

function ownCnt(mega,g,sh){const v=((mega||{})[sh?'s':'g']||{})[g];return Array.isArray(v)?(+v[0]||0)+(+v[1]||0):(+v||0)}
function predictGem(R,prefix,tag,gems,rate,n,mega,shinyFirst,slotShiny){
  if(!R)return null;const open=gems.filter(g=>!(ownCnt(mega,g,false)&&ownCnt(mega,g,true)));if(!open.length)return null;
  const hits=[];let simG={...(mega&&mega.g||{})},simS={...(mega&&mega.s||{})};
  const own=(g,sh)=>((sh?simS:simG)[g]|0)>0;
  for(let k=n;k<n+50000&&hits.length<2;k++){
    if(R(prefix+tag,k,0)>=rate)continue;
    const pool=open.filter(g=>!(own(g,false)&&own(g,true)));if(!pool.length)break;
    const g=pool[Math.min(pool.length-1,Math.floor(R(prefix+tag,k,1)*pool.length))];
    const sh=own(g,false)?true:own(g,true)?false:R(prefix+tag,k,slotShiny)<shinyFirst;
    hits.push({left:k-n+1,at:k,g,sh});
    if(sh)simS[g]=(simS[g]|0)+1;else simG[g]=(simG[g]|0)+1;
  }
  return hits.length?{n,hits,next:hits[0],after:hits[1]||null}:null}
function predictSpot(R,gem,rate,n,mega,shinyFirst){
  if(!R)return null;if(ownCnt(mega,gem,false)&&ownCnt(mega,gem,true))return null;
  const hits=[];let hasN=ownCnt(mega,gem,false)>0,hasS=ownCnt(mega,gem,true)>0;
  for(let k=n;k<n+50000&&hits.length<2;k++){
    if(R('spot:'+gem,k,0)>=rate)continue;
    const sh=hasN?true:hasS?false:R('spot:'+gem,k,1)<shinyFirst;
    hits.push({left:k-n+1,at:k,g:gem,sh});
    if(sh)hasS=true;else hasN=true;
  }
  return hits.length?{n,hits,next:hits[0],after:hits[1]||null}:null}
function predictRaid(R,key,n,gemRate,shinyRate,mega,forcedShiny){
  if(!R)return null;const hasN=ownCnt(mega,key,false)>0,hasS=ownCnt(mega,key,true)>0;
  let stone=null,nextN=null,nextS=null,shinyBoss=null;
  for(let k=n;k<n+50000;k++){
    const bossSh=forcedShiny?true:R('mraid:'+key,k,0)<shinyRate;
    if(shinyBoss==null&&bossSh)shinyBoss={left:k-n+1,at:k};
    if(R('mraid:'+key,k,1)<gemRate){
      const sh=!!bossSh; // stone color = boss shiny
      const hit={left:k-n+1,at:k,g:key,sh};
      if(sh){if(!hasS&&nextS==null)nextS=hit}else{if(!hasN&&nextN==null)nextN=hit}
      // 源码 won：掉落判定成功但该颜色已有就不给，次数仍 +1；下一颗真正发给玩家的才记进 stone
      if(stone==null&&!((sh&&hasS)||(!sh&&hasN)))stone=hit;
    }
    if(stone&&(forcedShiny||shinyBoss)&&(hasN||nextN)&&(hasS||nextS||forcedShiny))break;
    if(stone&&shinyBoss&&nextN!=null&&nextS!=null)break;
  }
  return {n,stone,nextN,nextS,shinyBoss,hasN,hasS}}

// 野生异色 / 出怪：只在本机用训练家编号算；不进同步白名单
function wildRate(base,regDone,buffShiny){return Math.min(1,(+base||0)*(regDone?2:1)*(buffShiny||1))}
function wildActivePool(pool,phase,weather){const out=[];for(const r of pool||[]){const w=r.when;if(!w||!w.length){out.push(r);continue}
  const times=w.filter(x=>x==='day'||x==='night'||x==='morning');const ws=w.filter(x=>x!=='day'&&x!=='night'&&x!=='morning');
  const tok=(!times.length)||times.includes(phase);
  const wok=(!ws.length)||(weather&&ws.includes(weather));if(tok&&wok)out.push(r)}return out.length?out:pool||[]}
// 0.2.9.18：按游戏基础出怪表（源码 we()）取当前时段/天气的池子。route.pools/route.cb 为各时段天气组合；没有时退回旧 pool。
// 0.4.24：游戏里这些也会按日期换池子：合众四季（DAYTIME.season：本地日期每 3 天轮换 春夏秋冬）、
// 卡洛斯友好狩猎区（SAFARI_DAYS：巴黎日期轮换属性）、每日出现点（DAILY_SPOTS：丑丑鱼、神奥甜甜蜜树，源码 u() 原样移植）。
// data/wild.json 由真游戏引擎逐一强制导出每种组合（route.cbs），这里按时间选对应那一组。
let WMETA=null;function setWildMeta(W){WMETA=W||null}
const wDayLocal=t=>{const d=new Date(t);return Math.floor(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/864e5)};
let wParisFmt=null;const wDayParis=t=>{try{wParisFmt=wParisFmt||new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Paris',year:'numeric',month:'2-digit',day:'2-digit'});const p=Object.fromEntries(wParisFmt.formatToParts(new Date(t)).map(x=>[x.type,x.value]));return Date.UTC(+p.year,p.month-1,+p.day)/864e5}catch(_){return wDayLocal(t)}};
const wG=r=>(r=Math.imul(r^r>>>16,2146121005),r=Math.imul(r^r>>>15,2221713035),((r^r>>>16)>>>0)/4294967296);const wSpotCache=new Map();
function wSpotZone(r,h){const Re=r.rare&&Math.floor(Date.parse(r.from)/864e5);if(!r.rare||h<Re)return r.zones[(Math.imul(h,2654435761)>>>0)%r.zones.length];
  let Je=wSpotCache.get(r);if(!Je){const [lo,hi]=r.gap,common=r.zones.filter(z=>!r.rare.some(x=>x.includes(z)));wSpotCache.set(r,Je={days:[],lo,hi,common,round:[],seen:0,at:r.rare.map(()=>0),next:r.rare.map((_,i)=>Re+2+i*3)})}
  while(Je.days.length<=h-Re){const day=Re+Je.days.length,gi=Je.next.indexOf(day);if(gi>=0){const grp=r.rare[gi],k=Je.at[gi]++;Je.days.push(grp[k%grp.length]);let nx=day+Je.lo+Math.floor(wG(gi*7919+k*104729+1)*(Je.hi-Je.lo+1));if(Je.next.includes(nx))nx+=nx-day<Je.hi?1:-1;Je.next[gi]=nx}
    else{if(!Je.round.length){const rd=Math.floor(Je.seen/Je.common.length),l=[...Je.common];for(let x=l.length-1;x>0;x--){const q=Math.floor(wG(rd*31337+x*7+2)*(x+1));[l[x],l[q]]=[l[q],l[x]]}if(l[0]===Je.days[Je.days.length-1])[l[0],l[1]]=[l[1],l[0]];Je.round=l}Je.seen++;Je.days.push(Je.round.shift())}}
  return Je.days[h-Re]}
function wildVariantKey(route,t,W){const d=route&&route.dims;if(!d)return '';W=W||WMETA||{};t=Number.isFinite(+t)?+t:Date.now();const parts=[];
  if(d.season){const S=W.seasons||['spring','summer','autumn','winter'];parts.push('s:'+S[Math.floor(wDayLocal(t)/3)%S.length])}
  if(d.safari&&W.safari){const ty=W.safari.types,F=wDayParis(t);parts.push('t:'+ty[(F%ty.length+ty.length)%ty.length])}
  for(const i of d.spots||[]){const sp=W.spots&&W.spots[i];let on=0;if(sp){const z=wSpotZone(sp,wDayParis(t)),mine=route.spz&&route.spz[i];on=mine!=null&&z===mine?1:0}parts.push('d'+i+':'+on)}
  return parts.join('|')}
function wildPoolOf(route,phase,weather,reg,t){if(!route)return [];
  if(route.pools&&route.cb){const ph=phase||'day';const wx=(route.indoor||!weather)?'clear':weather;const vk=route.cbs?wildVariantKey(route,t):'';const CB=(vk&&route.cbs&&route.cbs[vk])||route.cb;
    let k=CB[ph+'|'+wx];if(k==null)k=CB[ph+'|clear'];if(k==null)k=0;const rows=route.pools[k]||[];
    return wildBuffPool(rows.map(r=>({id:+r[0],w:+r[1],min:+r[2],max:+r[3]})),reg,WBUFF)}
  return wildBuffPool(wildActivePool(route.pool,phase,weather),reg,WBUFF)}
// 0.4.24（POK-17）：照游戏源码 ie()/de()/m()/Y()/k()。吃了稀有度树果（樱子果=只留普通、墨莓果=不常见×2、蕉香果=稀有×2）
// 或图鉴树果（谜芝果=本地区还没抓过的×3）时，游戏会把野生池每一项按「进化阶段比例 × 树果倍率」改写权重，再用同一个
// wildsp 固定随机数抽种类。以前插件不算这一步，同一个随机数就会落到别的宝可梦（送神山·狩猎地带 凯罗斯→天然雀）。
// 活动、传说区域、联盟里游戏不套用（k() 为假），这里只给普通章节用。
const WILD_BERRY={'cheri-berry':{fam:'rare',mult:1,only:0},'bluk-berry':{fam:'rare',mult:2,tier:1},'nanab-berry':{fam:'rare',mult:2,tier:2},'enigma-berry':{fam:'dex',mult:3}};
let WBUFF=null;
function wildBuffCtx(o){if(!o||!o.buffs)return null;const now=+o.now||Date.now();
  const act=fam=>{const v=o.buffs[fam];return v&&+v.until>now&&WILD_BERRY[v.key]&&WILD_BERRY[v.key].fam===fam&&!(v.side==='from'&&o.linkSide==='to')?v:null};
  const r=act('rare'),d=act('dex');const rare=r?WILD_BERRY[r.key]:null,dexMult=d?WILD_BERRY[d.key].mult:1;
  if(!rare&&!(dexMult>1))return null;
  const here={};for(const [rg,ids] of Object.entries(o.dexHere||{}))here[rg]=new Set((ids||[]).map(Number));
  return {rare,dexMult,here,tierOf:o.W&&o.W.tier?(id=>+o.W.tier[id]||0):typeof o.tierOf==='function'?o.tierOf:(()=>0),W:o.W||null,until:Math.min(r?+r.until:Infinity,d?+d.until:Infinity),keys:[r&&r.key,d&&d.key].filter(Boolean)}}
function setWildBuff(ctx){WBUFF=ctx||null;return WBUFF}
function getWildBuff(){return WBUFF}
function wildBuffM(B,id,reg){const t=B.tierOf(+id);const Y=B.rare?(B.rare.only!=null?(t===B.rare.only?1:0):(t===B.rare.tier?B.rare.mult:1)):1;const h=B.here[reg];return Y*((h&&h.has(+id))?1:B.dexMult)}
function wildBuffPool(rows,reg,B){if(!B||!reg||!rows||!rows.length)return rows;
  const out=rows.map(p=>{const st=wildStages(B.W,p.id,p.max!=null?p.max:p.min,reg);const f=st.reduce((s,x)=>s+x.p*wildBuffM(B,x.id,reg),0);return f===1?p:{...p,w:p.w*f}});
  return out.some(p=>p.w>0)?out:rows}
// 源码 oe()：先抽种类，再抽等级 level=min+floor(r*(max-min+1))，两次都用同一个 wildsp 固定随机流
function pickWildAt(R,wildN,pool,myth,mew){if(!R||!pool||!pool.length)return null;let i=0;const roll=()=>R('wildsp',wildN,i++);
  if(myth&&myth.id){if(roll()<mew)return {id:+myth.id,myth:1,share:mew}}
  const tot=pool.reduce((s,p)=>s+(+p.w||0),0)||1;let x=roll()*tot;let hit=null;for(const p of pool){x-=(+p.w||0);if(x<=0){hit=p;break}}
  if(!hit)hit=pool[0];const lv=hit.min!=null?hit.min+Math.floor(roll()*((hit.max??hit.min)-hit.min+1)):null;
  return {id:+hit.id,myth:0,share:(+hit.w||0)/tot,lv}}
// 源码 j()+Z()：按等级列出能进化到的阶段链（最多 3 段，只算等级进化，目标要在该地区图鉴范围内），
// 再按 STAGE_ODDS [70,25,5] 随机停在某一段。这一步用的是普通随机数，事先算不出，所以只能给出各阶段的比例。
function wildStages(W,id,lv,reg){if(!W||!W.evo||lv==null)return [{id:+id,p:1}];
  const hi=(W.dexHi&&W.dexHi[reg])||151;const base=x=>{const f=W.forms&&W.forms[x];return f||x};
  const chain=[+id];let cur=+id;
  while(chain.length<3){const nx=(W.evo[cur]||[]).find(e=>base(e[0])<=hi&&e[1]<=lv);if(!nx)break;cur=+nx[0];chain.push(cur)}
  const odds=(W.stageOdds||[70,25,5]).slice(0,chain.length);const sum=odds.reduce((a,b)=>a+b,0)||1;
  return chain.map((c,i)=>({id:c,p:odds[i]/sum}))}
// 源码之后还会按固定随机流换雌性形态 / 彩粉蝶花纹
function wildForm(R,W,id,at){if(!W)return id;if(+id===666&&W.viv){return id}
  const f=W.female&&W.female[id];if(f&&R('female',at,0)<.5)return +f;return id}
function wildDecorate(R,W,sp,at,reg){if(!sp||sp.myth)return sp;let st=wildStages(W,sp.id,sp.lv,reg);if(WBUFF&&reg){const q=st.map(s=>({id:s.id,p:s.p*wildBuffM(WBUFF,s.id,reg)})),t=q.reduce((a,b)=>a+b.p,0);if(t>0)st=q.map(s=>({id:s.id,p:s.p/t}))}const stages=st.map(s=>({id:wildForm(R,W,s.id,at),p:s.p}));
  sp.stages=stages;sp.base=sp.id;return sp}
function upcomingWild(R,wildN,pool,myth,mew,rate,n=24,W,reg){const out=[];if(!R||!pool)return out;for(let k=0;k<n;k++){const at=wildN+k;const sp=pickWildAt(R,at,pool,myth,mew);if(!sp)break;
  if(W)wildDecorate(R,W,sp,at,reg);
  out.push({step:k+1,at,id:sp.id,myth:!!sp.myth,shiny:R('wild',at,0)<rate,share:sp.share,lv:sp.lv,stages:sp.stages})}return out}
// 0.4.24：按「当前章节的各个野生格」逐格预测接下来几次野生遭遇（用于野生异色锁定的跨格指引）
function upcomingWildNodes(R,wildN,nodes,start,chapter,phase,weather,rate,n=24,W){
  const out=[]; if(!R||!chapter||!Array.isArray(nodes))return out;
  for(let i=Math.max(0,start|0);i<nodes.length&&out.length<n;i++){
    const node=nodes[i]; if(!node||node.type!=='wild')continue; if(node.roamer)continue; // 游走传说格不耗 nextWild（源码 Za 时 xt=null）
    const route=(chapter.routes||[]).find(r=>r.nm===node.name); if(!route)break;
    const pool=wildPoolOf(route,phase,route.indoor?null:weather(route),chapter.reg);
    const at=wildN+out.length, myth=chapter.myth||(W.myth&&W.myth[chapter.reg]);
    const sp=pickWildAt(R,at,pool,myth,W.mew||3e-4); if(!sp)break;
    wildDecorate(R,W,sp,at,chapter.reg);
    out.push({step:out.length+1,at,id:sp.id,myth:!!sp.myth,shiny:R('wild',at,0)<rate,share:sp.share,lv:sp.lv,stages:sp.stages,node:i});
  } return out;
}
// 0.4.24（POK-17）：自动重置（刷超级石）和野生异色锁定的交接。锁定还要「先在别处再打 wait 只」且 wait 比安全余量大时，
// 自动重置照常刷（每只野生都只会让 wait 减 1，异色在 wait+窗口 只之后，绝不会在刷石头的章节里被提前打到）；
// 只剩 margin 只以内、或者已经到了切入/重开/目标章里前进等任何其它状态，就停刷让路给锁定。
function wildLockHandoff(guide,margin=3){if(!guide||guide.state!=='wait'||guide.here||!Number.isInteger(guide.wait))return {yield:true,gap:0};
  const m=Math.max(1,margin|0);return guide.wait>m?{yield:false,gap:guide.wait-m}:{yield:true,gap:0}}
// P-11: next.at 区间单调不变性缓存——只要 wildN 仍在 [start, at] 区间且 rate/seed 未变，下一只异色序号严格恒定，免重复扫 1000+ 次哈希
const wildNextCache=new Map(),wildMapsCache=new Map();
function predictWildShiny(R,wildN,rate,max=200000){
  if(!R||!(rate>0))return null;
  const tag=R._seedTag;
  if(tag&&max===200000){
    const ck=tag+'|'+rate;
    const hit=wildNextCache.get(ck);
    if(hit&&wildN>=hit.start&&wildN<=hit.at)return {left:hit.at-wildN+1,at:hit.at};
    for(let k=0;k<max;k++){
      if(R('wild',wildN+k,0)<rate){
        const at=wildN+k;
        if(wildNextCache.size>64)wildNextCache.clear();
        wildNextCache.set(ck,{start:wildN,at});
        return {left:k+1,at};
      }
    }
    return null;
  }
  for(let k=0;k<max;k++){if(R('wild',wildN+k,0)<rate)return {left:k+1,at:wildN+k}}return null;
}
// 从章节开头进入时，目标小地图所覆盖的野生序号；训练家不占野生序号。
// 0.4.24：游戏 Da() 进章时按当时的潮汐（每 3 小时涨落：floor(t/3h)%2===0 为退潮）和昼夜跳过 tide/day/night 段，
// 跳过的段不出野生格，不占野生序号。
function wildLowTide(t){return Math.floor((Number.isFinite(+t)?+t:Date.now())/(3*3600e3))%2===0}
function wildIsNight(t){const h=new Date(Number.isFinite(+t)?+t:Date.now()).getHours();return h>=20||h<8}
function wildRouteActive(r,t){if(!r)return false;if(r.tide&&(r.tide==='low')!==wildLowTide(t))return false;if((r.night||r.day)&&wildIsNight(t)!==!!r.night)return false;return true}
function wildRoamSlim(R){if(!R||typeof R!=='object')return null;const at={};for(const [id,v] of Object.entries(R.at||{}))if(v&&Number.isInteger(+v.ch)&&Number.isFinite(+v.until))at[id]={ch:+v.ch,until:+v.until};return {at,caught:Array.isArray(R.caught)?R.caught.map(Number):[]}}
// 游走传说停在这一章时，游戏天气被它覆盖（ROAMING.WEATHER，Roaming.weatherAt → WEATHER.Oa 的 ca()）
const ROAM_WX={243:'storm',244:'sun',245:'rain',380:'breeze',381:'breeze',641:'gale',642:'storm'};
function wildRoamWeather(roam,ch,t){if(!roam||!roam.at)return null;t=Number.isFinite(+t)?+t:Date.now();const caught=new Set(roam.caught||[]);for(const [id,v] of Object.entries(roam.at))if(v&&+v.ch===+ch&&+v.until>t&&!caught.has(+id))return ROAM_WX[id]||null;return null}
function wildEntryWindow(routes,name,left,t){
  if(!Array.isArray(routes)||!Number.isInteger(left)||left<1)return null;
  let before=0;
  for(const r of routes){if(!wildRouteActive(r,t))continue;const count=Number(r.wild);if(!Number.isInteger(count)||count<0)return null;
    if(r.nm===name){if(!count)return null;const min=before+1,max=before+count;
      return {min,max,wait:Math.max(0,left-max),missed:left<min};}before+=count;}
  return null;
}
// Read-only guidance. Wild encounters are numbered when the battle starts. Changing
// chapter while a wild battle is active rewinds that encounter in the game, so the
// user is asked to wait for it to finish before following a switch/restart prompt.
function wildLockGuide(lock,snap,chapter,t){
  if(!lock||!snap||!chapter||!Number.isInteger(snap.wildN))return {state:'unknown'};
  const a=snap.rst, at=lock.at, left=at-snap.wildN+1;
  const route=(chapter.routes||[]).find(r=>r.nm===lock.nm);
  const win=route&&wildEntryWindow(chapter.routes,lock.nm,Math.max(1,left),t);
  if(!a||!route||!win)return {state:'unknown'};
  if(a.battleWk===at&&a.battleShiny&&a.ch===lock.ci&&a.nodeName===lock.nm&&!a.why)return {state:'done'};
  if(left<=0)return {state:'passed'};
  if(a.why)return {state:'activity',left};
  const activeWild=a.battleKind==='wild'&&a.battleWk!=null;
  // 0.4.17：游戏 app.js 的 l()（qe 换章 / 重开都会先调它）：正在打的野生战如果是刚抽的那一只（wildN===wk+1），
  // 换章时把 wildN 退回 wk，这一只不算数。所以战斗中切换时，真正还要打的只数 = left+1。
  // 以前把「战斗中」当成不能切，连续刷怪时几乎永远在战斗中，只剩零余量的那一下（巨人洞窟第 7 段窗口只有 1 只宽），
  // 一错过就多打几只才进章，异色就提前落到第 4、5 段（大嘴鸥所在的 13 号道路 / 涟漪湾）。
  const rewind=activeWild&&a.battleWk===snap.wildN-1?1:0, eff=left+rewind;
  const slack=Math.max(0,eff-win.min);
  if(a.ch!==lock.ci){
    if(eff<win.min)return {state:'missed',left,min:win.min};
    // 晚进只会让异色提前落到前面的段；存档只会落后不会超前，所以一进窗口上沿就切，余量最大
    if(eff>win.max)return {state:'wait',left,wait:eff-win.max,extra:win.max-win.min,min:win.min,max:win.max,inBattle:activeWild};
    return {state:'switch',left,eff,slack,afterBattle:false,inBattle:activeWild,min:win.min,max:win.max};}
  const nodes=a.nodes||[], start=Math.max(0,a.node+(a.battle?1:0));
  let before=0,inTarget=0,lastTarget=-1;
  for(let i=0;i<nodes.length;i++)if(nodes[i].name===lock.nm)lastTarget=i;
  if(lastTarget<0)return {state:'unknown'};
  if(nodes.slice(start,lastTarget+1).some(n=>n.type==='wild'&&n.roamer))return {state:'roamer',left};
  for(let i=start;i<nodes.length;i++){const n=nodes[i];if(n.type!=='wild')continue;if(n.name===lock.nm)inTarget++;else if(i<lastTarget)before++}
  if(left<=before)return {state:'missed',left};
  if(left<=before+inTarget)return {state:'continue',left,before,inTarget};
  if(a.node>=lastTarget){
    if(eff<win.min)return {state:'missed',left};
    if(eff>win.max)return {state:'wait',left,wait:eff-win.max,extra:win.max-win.min,min:win.min,max:win.max,inBattle:activeWild,here:true};
    return {state:'restart',left,eff,slack,afterBattle:false,inBattle:activeWild};}
  return {state:'continueToEnd',left,before,inTarget};
}
// 按地区算下一只野生异色：源码 Ve=SHINY_RATE*(regionDone?2:1)，regionDone=该地区图鉴全捉到（不是异色图鉴）；再乘 buffMult("shiny")
// P-11: 按区缓存 maps（当 next.at、时段、潮汐、昼夜、本地/巴黎日、树果、天气、异色图鉴全部未变时 O(1) 复用，仅更新 next.left）
function shinyArrSig(arr){if(!arr||!arr.length)return '0';let h=arr.length;for(let i=0;i<arr.length;i++){const x=+arr[i]|0;h=(Math.imul(h^x,16777619))>>>0}return arr.length+':'+h.toString(36)}
function predictWildRegions(R,wildN,W,opt){const out=[];if(!R||!W||!W.ch)return out;
  opt=opt||{};
  const base=+(W.shinyRate||1/2048);const buff=+opt.buff||1;const phase=opt.phase||'day';
  const caught=new Set(opt.caught||[]);const shinyArr=opt.shiny||[];const shiny=new Set(shinyArr);
  const shinySig=shinyArrSig(shinyArr);
  const regs=opt.regs||['kanto','johto','hoenn','sinnoh','unova','kalos'];
  const rmeta=opt.regions||{};
  const enterT=Number.isFinite(+opt.enterAt)?+opt.enterAt:Date.now();
  const lowTide=wildLowTide(enterT)?1:0,isNight=wildIsNight(enterT)?1:0;
  const localDay=wDayLocal(enterT),parisDay=wDayParis(enterT);
  const seedTag=R._seedTag||'';
  for(const reg of regs){
    const ids=(rmeta[reg]&&rmeta[reg].ids)||[];
    const done=ids.length>0&&ids.every(id=>caught.has(+id)||caught.has(String(id)));
    const rate=wildRate(base,done,buff);
    const next=predictWildShiny(R,wildN,rate);
    let maps=[];
    if(next){
      const at0=opt.timeOf?opt.timeOf(next.left):null;
      const pp0=at0&&opt.phaseOf?opt.phaseOf(at0):phase;
      const buffKey=WBUFF?(WBUFF.keys.join(',')+':'+(WBUFF.dexMult>1&&WBUFF.here&&WBUFF.here[reg]?WBUFF.here[reg].size:0)):'';
      let wxKey='';
      const regChs=[];
      for(let ci=0;ci<W.ch.length;ci++){const C=W.ch[ci];if(C.reg!==reg)continue;regChs.push(C);
        for(const rr of C.routes||[]){if(!wildRouteActive(rr,enterT))continue;
          const w=opt.wxOf?opt.wxOf(C.i,rr.nm,rr.indoor,at0):(rr.wxNow||null);
          wxKey+=(w||'')+',';
        }
      }
      const cacheKey=seedTag?(reg+'|'+seedTag+'|'+next.at+'|'+pp0+'|'+lowTide+'|'+isNight+'|'+localDay+'|'+parisDay+'|'+buffKey+'|'+shinySig+'|'+wxKey):'';
      const hit=cacheKey?wildMapsCache.get(reg):null;
      if(hit&&hit.key===cacheKey&&hit.W===W){
        maps=hit.maps;
      }else{
        for(const C of regChs){const myth=C.myth||(W.myth&&W.myth[reg])||null;
          let wildBefore=0;const loopWild=(C.routes||[]).reduce((n,r)=>n+(wildRouteActive(r,enterT)?(+r.wild||0):0),0);
          for(const rr of C.routes||[]){if(!wildRouteActive(rr,enterT))continue;const before=wildBefore;wildBefore+=+rr.wild||0;
            const wx=opt.wxOf?opt.wxOf(C.i,rr.nm,rr.indoor,at0):(rr.wxNow||null);
            const pool=wildPoolOf(rr,pp0,wx,reg,enterT);
            const sp=pickWildAt(R,next.at,pool,myth,W.mew||3e-4);if(!sp)continue;
            wildDecorate(R,W,sp,next.at,reg);
            maps.push({nm:rr.nm,zh:(rr.zh&&!/Route\s*\d+|号道路|道路\s*\d+/i.test(rr.zh)?rr.zh:''),label:C.label,ci:C.i,id:sp.id,myth:!!sp.myth,own:(sp.stages&&sp.stages.length?sp.stages:[sp]).some(x=>shiny.has(+x.id)||shiny.has(String(x.id))),share:sp.share||0,indoor:!!rr.indoor,stages:sp.stages,lv:sp.lv,wildBefore:before,wildCount:+rr.wild||0,loopWild});
          }
        }
        maps.sort((a,b)=>(a.own-b.own)||((b.myth|0)-(a.myth|0))||((a.share||1)-(b.share||1))||String(a.label).localeCompare(String(b.label),'zh'));
        if(cacheKey)wildMapsCache.set(reg,{key:cacheKey,W,maps});
      }
    }
    out.push({reg,done,rate,next,maps});
  }
  return out}
// Story frontier follows the game's unlocked chapter, not the chapter currently replayed.
// The last main-story champion is identified from STORY.CHAPTERS.
function storyState(s,data,live){const a=s&&s.story,cs=data&&data.chapters;if(!a||!Array.isArray(cs)||!cs.length)return null;
 // Only the final champion matters. Scan backwards instead of allocating a
 // flattened list of every champion on each HUD/planner refresh.
 let last=null;for(let ci=cs.length-1;ci>=0&&!last;ci--){const c=cs[ci],gyms=c.gyms||[];for(let gi=gyms.length-1;gi>=0;gi--){const g=gyms[gi];if(g.champion&&g.badge){last={c,g};break}}}if(!last)return null;
 const badges=Array.isArray(a.badges)?a.badges:[],paid=Array.isArray(a.paid)?a.paid:[];const has=b=>badges.includes(b),cleared=has(last.g.badge)||paid.includes(last.c.i+':'+last.g.leader)||a.unlocked>last.c.i;if(cleared)return {cleared:true};
 const i=Math.min(Math.max(0,a.unlocked),last.c.i),c=cs[i],label=live&&live.ch&&live.ch[i]&&live.ch[i][0]||'当前主线章节';
 const pending=(c.gyms||[]).find(g=>!(g.badge&&has(g.badge))&&!paid.includes(i+':'+g.leader));
 const here=a.chapter===i,active=cs[a.chapter];
 // A league defeat returns to its first chapter, even while the frontier stays later.
 const restartingLeague=!here&&!!c.league&&!!active?.league&&active.reg===c.reg&&a.chapter<i&&!a.activity;
 const activeGym=(active?.gyms||[]).find(g=>g.leader===a.gymLeader);
 const atGym=!a.activity&&(here||restartingLeague)&&a.nodeType==='gym'&&!!activeGym;
 const node=(here||restartingLeague)&&!a.activity?(a.pending?'pending':a.battleKind||a.nodeType):null;
 const nodeLabel=({wild:'野生战斗',trainer:'训练家战斗',gym:'道馆或联盟战',static:'固定遭遇战',heal:'回复',item:'拾取道具',pending:'等待选择'})[node]||null;
 return {cleared:false,label,target:(atGym?activeGym:pending)||null,atGym:!!atGym,here,league:!!c.league,restartingLeague,activeLabel:restartingLeague?(live?.ch?.[a.chapter]?.[0]||null):null,activeLeader:atGym?(activeGym?.leaderZh||null):null,hasTarget:!!pending,leader:pending?.leaderZh||null,node,nodeLabel,activity:a.activity||null};}
// 0.4.18 交换界面数量：本体＝同一个编号（同一形态）有几只，家族＝整条进化链（含分支，如伊布全家；形态先归到本体）一共几只。
// 统计范围：电脑箱、队伍、寄养屋、地下、糖果工厂里的全部宝可梦。sp=species.json 的 sp，evo=evo.json 的 from。
function tradeRoot(id,sp,evo){let x=+id,g=0;while(g++<12){const e=evo&&evo[x]&&evo[x][0];if(e&&e.from){x=+e.from;continue}const b=sp&&sp[x]&&+sp[x].b;if(b&&b!==x){x=b;continue}break}return x}
function tradeCounts(mons,sp,evo){const body=new Map(),bodyS=new Map(),fam=new Map(),famS=new Map(),RC=new Map();const rootOf=id=>{id=+id;if(!RC.has(id))RC.set(id,tradeRoot(id,sp,evo));return RC.get(id)};
  for(const m of mons||[]){const i=+m.i;if(!i)continue;const r=rootOf(i);body.set(i,(body.get(i)||0)+1);fam.set(r,(fam.get(r)||0)+1);if(m.s){bodyS.set(i,(bodyS.get(i)||0)+1);famS.set(r,(famS.get(r)||0)+1)}}
  return {rootOf,of(id,shiny){id=+id;const r=rootOf(id);return {id,root:r,body:body.get(id)||0,bodyShiny:bodyS.get(id)||0,family:fam.get(r)||0,familyShiny:famS.get(r)||0,shiny:!!shiny}}}}
function tradeCountLabel(c){const n=c.shiny?c.bodyShiny:c.body;const lvl=n>=2?'ok':n===1?'last':'none';const body=(c.shiny?'异色本体 ':'本体 ')+n+' 只';const fam='家族 '+c.family+' 只';
  const tip=(c.shiny?'这只异色你有 '+c.bodyShiny+' 只（普通+异色共 '+c.body+' 只）':'这个宝可梦你有 '+c.body+' 只（其中异色 '+c.bodyShiny+' 只）')+'，整个进化家族共 '+c.family+' 只。'+(lvl==='ok'?'有富余，换出 1 只没问题。':lvl==='last'?'只剩这 1 只，换出去就没了。':'你现在没有。');
  return {lvl,body,fam,tip}}
G.PCP={SAVE_KEY,unpack,slim,storyState,readLocalSave,mkRoll,predictGem,predictSpot,predictRaid,ownCnt,wildRate,wildActivePool,wildPoolOf,setWildMeta,wildVariantKey,wildRouteActive,wildLowTide,wildRoamWeather,wildBuffCtx,setWildBuff,getWildBuff,wildBuffPool,pickWildAt,wildStages,predictWildShiny,upcomingWild,upcomingWildNodes,predictWildRegions,wildEntryWindow,wildLockGuide,wildLockHandoff,tradeRoot,tradeCounts,tradeCountLabel};

})(typeof window!=='undefined'?window:globalThis);
