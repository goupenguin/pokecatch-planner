// 名字对照（只在这一处改）：游戏简体中文包 lang-zh-Hans.7e87a6c308.js（2026-12-11 从线上取回核对）里 Galeries=坑道、Inondés=水淹、Volcaniques=火山、Cristaux=水晶、Obscurs=幽暗、Anciens=远古、Souterrain=地下通道。
(typeof self!=='undefined'?self:window).PCP_NAMES={biome:{flooded:'水淹',volcanic:'火山',crystal:'水晶',dark:'幽暗',ancient:'远古',galleries:'坑道',lush:'繁茂',industrial:'工业',frozen:'冰封',ossuary:'骸骨',hideout:'巢穴',meteor:'陨石'},ugTab:'地下通道'};
/* Poke'Catch 规划器核心：只读。只处理存档的副本，不碰游戏页面、不写游戏存档、不读登录信息。 */
(function(G){
'use strict';
const SAVE_KEY='gachamon-save-v1';
// ---- 存档解包（照搬游戏 SaveWire 的 fmt:2 解包规则） ----
function unpack(y,reuse174=null){
  if(!y||typeof y!=='object'||y.fmt!==2||!y.mz) return y;
  const k=y.mz,r=Array.isArray(k.r)?k.r:[],w=Array.isArray(k.w)?k.w:[],o={...y};delete o.mz;delete o.fmt;
  const b36=s=>typeof s==='string'&&/^[0-9a-z]{8}/.test(s)?parseInt(s.slice(0,8),36):NaN;
  const decode=(a,j)=>{if(!Array.isArray(a))return a;
    if(reuse174?.old?.[j]===a)return reuse174.decoded[j];const p={shiny:false};
    if(a[0]!=null)p.uid=a[0];if(a[1]!=null)p.id=a[1];if(a[2]!=null)p.level=a[2];if(a[3]!=null)p.xp=a[3];
    if(a[4]!=null)p.reg=r[a[4]];if(a[5]!=null)p.where=w[a[5]];
    if(Number.isSafeInteger(a[6])&&Number.isSafeInteger(b36(a[0])))p.caughtAt=b36(a[0])+a[6];
    if(a[7]&&typeof a[7]==='object'&&!Array.isArray(a[7]))Object.assign(p,a[7]);return p};
  if(reuse174?.mons)o.mons=reuse174.mons;
  else if(reuse174?.changed639){
    // Only the worker provides offsets, after checking the surrounding bytes,
    // both dictionaries and the previous immutable packed array.
    o.mons=reuse174.decoded.slice();
    for(const j of reuse174.changed639)o.mons[j]=decode(k.m[j],j);
  }else o.mons=(k.m||[]).map(decode);
  if(reuse174?.dex)o.dex=reuse174.dex;else if(k.dx===1&&y.dex&&typeof y.dex==='object'){o.dex={};for(const id of Object.keys(y.dex)){const a=y.dex[id];
    /* 0.4.24：照游戏 SaveWire Ie() 补回 a[2] 地区捕获位（regs），图鉴树果「本地区没抓过×3」要用 */if(!Array.isArray(a)){o.dex[id]=a;continue}const d={};if(Number.isSafeInteger(a[2])&&a[2]>=0){d.regs={};for(let p=0;p<r.length;p++)if(a[2]&(1<<p))d.regs[r[p]]=1}if(a[0]!=null)d.caught=a[0];if(a[1]!=null)d.firstAt=a[1];if(a.length>3&&a[3]!==null)d.shiny=a[3];if(a.length>4&&a[4]!==null)d.n=a[4];o.dex[id]=d}}
  return o;
}
// 树果加成：保留 key / until 以及雾莲果跨时段判定的 at / was
const cleanSb559=(shiny,sb)=>shiny&&Number.isFinite(+sb)&&+sb>=0?{sb:Math.min(20,Math.floor(+sb))}:{};
function slimBuffs(b){const o={};if(b&&typeof b==='object')for(const [fam,v] of Object.entries(b)){if(v&&typeof v==='object'&&typeof v.key==='string'&&Number.isFinite(+v.until)){const was=Array.isArray(v.was)&&v.was.length===2&&Number.isFinite(+v.was[0])&&Number.isFinite(+v.was[1])?[+v.was[0],+v.was[1]]:null;o[fam]={key:v.key,until:+v.until,...(Number.isFinite(+v.at)?{at:+v.at}:{}),...(was?{was}:{}),...(v.side?{side:String(v.side)}:{})}}}return o}
// ---- 只挑规划需要的字段（白名单），其余一概不带 ----
// Match official #screen-underground H(bay): keep the first valid in-range bay,
// then assign unassigned, duplicate or out-of-range slots to the lowest free bays.
function ugResolveSlots(slots,size){
  const list=Array.isArray(slots)?slots:[],taken=new Set(),unassigned=[],bays=new Array(list.length);
  for(let i=0;i<list.length;i++){
    const bay=list[i]?.bay;
    if(Number.isInteger(bay)&&bay>=0&&bay<size&&!taken.has(bay)){taken.add(bay);bays[i]=bay}
    else unassigned.push(i);
  }
  for(let bay=0;bay<size&&unassigned.length;bay++)if(!taken.has(bay)){taken.add(bay);bays[unassigned.shift()]=bay}
  return {bays,active:taken};
}
// Underground records the absolute last cleared floor on departure.
// Keep it separate from the live floor, personal best and estimates.
function ugTripResult(slot){
  const raw=slot?.res?.floors,from=slot?.from??1;
  // Underground checks defeat before it advances the last cleared floor.
  const last=raw===0&&slot.res.lost==='wild'&&slot.res.steps>0&&slot.res.steps<=200000?from-1:raw;
  if(slot?.recalled!=null||!Number.isInteger(from)||from<1||from>1000||
     !Number.isInteger(last)||last<from-1||last>1000||(!last&&slot.res.steps>200000))return null;
  return {last,passed:last-from+1,reach:Math.min(1000,last+1),complete:last===1000};
}
// Official Underground.progress + Ne + collect: recalled slots still settle cleared floors,
// and trailing loot beyond res.floors (or before slot.from) is never collected.
function ugClearedFloors(slot){
  const res=slot?.res,loot=res?.loot;
  if(!Array.isArray(loot)||!loot.length)return 0;
  const hasFloors=res.floors!=null&&Number.isFinite(+res.floors);
  const maxFloors=Math.min(loot.length,1000,hasFloors?Math.max(0,Math.floor(+res.floors)):1000);
  const at=Array.isArray(res.at)?res.at:null;
  if(slot.recalled!=null){
    if(!at||!Number.isFinite(+slot.start)||!Number.isFinite(+slot.recalled))return 0;
    const step=(+slot.recalled-+slot.start)/2800;
    let f=0;
    while(f<at.length&&at[f]<=step)f++;
    return Math.min(f,maxFloors);
  }
  return at?Math.min(maxFloors,at.length):maxFloors;
}
// Only the worker supplies a cache. Parsed slot objects are immutable there.
// Cache raw drops, never account-dependent plate conversions or dex bonuses.
function ugDrops499(s,cache){
  const loot=s?.res?.loot;
  if(!Array.isArray(loot))return null;
  const previous=cache?.get(s);
  if(previous)return previous;
  const geo=[0,0,0,0,0],reserved=[],plates=[],list=[],items=Object.create(null);
  let shards=0,direct=0,money=0,candy=0;
  const cleared=ugClearedFloors(s),from=Math.max(0,Math.floor(+s.from||1)-1);
  for(let i=0;i<loot.length;i++){
    const floor=loot[i];
    if(!Array.isArray(floor))continue;
    const earn=i>=from&&i<cleared;
    for(const it of floor){
      if(!it)continue;
      if(it.k==='plate'&&it.type){
        reserved.push(String(it.type));
        if(earn)plates.push([String(it.type),Math.max(0,Math.min(4,it.t|0))]);
      }else if(earn){
        if(it.k==='geode'&&it.t!=null){geo[Math.max(0,Math.min(4,it.t|0))]++;direct++}
        else if(it.k==='shards')shards+=Math.max(0,+it.n||0);
        else if(it.k==='money')money+=Math.max(0,+it.n||0);
        else if(it.k==='item'&&typeof it.id==='string'){
          if(it.id==='rare-candy')candy++;
          items[it.id]=(items[it.id]||0)+1;
        }
        else if(it.k==='fossil')list.push([it.id,it.reg]);
      }
    }
  }
  const result={geo,shards,direct,money,candy,list,reserved,plates,items};
  cache?.set(s,result);
  return result;
}
const EVO_ITEMS566=["water-stone","thunder-stone","fire-stone","leaf-stone","moon-stone","sun-stone","shiny-stone","dusk-stone","dawn-stone","ice-stone","oval-stone","kings-rock","metal-coat","dragon-scale","protector","electirizer","magmarizer","reaper-cloth","up-grade","dubious-disc","prism-scale","sachet","whipped-dream","razor-claw","razor-fang","deep-sea-tooth","deep-sea-scale","link-cable","soothe-bell","shed-shell","peat-block","black-augurite"];
const PLATE_TYPES252=['fire','water','grass','electric','ice','fighting','poison','ground','flying','psychic','bug','rock','ghost','dragon','dark','steel','fairy'];
const REGS566=['kanto','johto','hoenn','sinnoh','unova','kalos'];
const ITEM_KEEP566=/candy|berry|ball|gem|shard|geode|taste|^soul$/i;
function wildDex(S){
  const dexShiny=[],dexCaught=[],dexLost=[],dexHere={},dexNormal=[],dex=S.dex;
  if(dex)for(const k in dex){
    const d=dex[k];if(!d)continue;
    const id=+k;
    if(d.shiny)dexShiny.push(id);
    if(d.n===1||d.n==null&&!d.shiny)dexNormal.push(id);
    if((d.caught||0)>0||d.shiny)dexCaught.push(id);else dexLost.push(id);
    const regs=d.regs;
    if(regs&&typeof regs==='object')for(const rg in regs)if(regs[rg])(dexHere[rg]||(dexHere[rg]=[])).push(id);
  }
  return {dexShiny,dexCaught,dexLost,dexHere,dexNormal};
}
// Only map encounters are fleeting. Raid, boss and activity shinies keep their
// normal battle/settlement guards, but must not take the wild-capture lock.
function raidBattle207(a){const b=a?.battle;return !!(b&&(b.raid===true||b.megaRaid||b.zone!=null||['raid','boss','megaRaid','mega-raid','raidBoss','worldBoss'].includes(b.kind)))}
function wildBattleSource(a){
  const b=a?.battle;
  return !!(b&&b.kind==='wild'&&!raidBattle207(a)&&!a.zone&&!a.event&&!a.tower&&!a.league);
}
function wildShinyEnemy(a){
  return wildBattleSource(a)?a.battle.enemies?.find(e=>e?.shiny)||null:null;
}
// nextWild initializes a missing counter at battle start. Wait for that
// receipt instead of turning a partial save into encounter zero.
function wildCounter(S){return Number.isSafeInteger(S.wildN)&&S.wildN>=0?S.wildN:null}
function padRaidDay(a){
  const e=a?.event;
  return !a?.paused&&!a?.zone&&a?.battle?.raid&&e?.raid&&e.reg?e.date:null;
}
function wildProgress(S){
  const a=S.adv;if(!a)return null;
  const b=a.battle,raid=raidBattle207(a),wild=!!(b&&b.kind==='wild'&&!raid&&!a.zone&&!a.event&&!a.tower&&!a.league),shiny=wild?b.enemies?.find(e=>e?.shiny):null;
  return {ch:+a.chapter||0,nodeName:a.nodes?.[+a.node||0]?.name||null,node:+a.node||0,nodes:(a.nodes||[]).map(n=>({name:n.name,type:n.type,...(n.roamer?{roamer:true}:{}),...(n.phenom?{phenom:true}:{})})),battle:!!b,battleKind:b?.kind||null,battleWk:Number.isInteger(b?.wk)?b.wk:null,battleShiny:!!shiny,...(wild&&!shiny&&b.enemies?.length===1&&b.enemies[0]?.uid?{battleTag508:inputHash(String(b.enemies[0].uid))}:{}),battleEnemyId:(shiny||b?.enemies?.[0])?.id??null,wildBattle:wild,raidBattle:raid,...(b?.raid&&padRaidDay(a)?{padDay:a.event.date}:{}),...(wild&&Number.isFinite(b.rate)&&b.rate>=0?{wildRate:b.rate}:{}),...(wild&&a.capture?.on===false?{captureOff:true}:{}),...(a.tower?.kind==='candy'&&!a.event&&!a.zone&&!a.league?{towerKind:'candy'}:{}),why:a.event?'活动':a.zone?'传说区域':a.tower?'对战塔':a.league?'精英联盟':raid?'团体战':''};
}
function questItems(S){return {'axew-fang':+S.items?.['axew-fang']||0,'zygarde-cell':(+S.items?.['zygarde-cell']||0)+(+S.link?.stash?.items?.['zygarde-cell']||0)}}
function lockSnapshot(S,prior174){
  const packed=S.fmt===2&&S.mz,mons=prior174?.mons||[];
  let dexShiny=[],dexCaught=[],dexLost=[],dexHere={},dexNormal=[];
  if(prior174)({dexShiny,dexCaught,dexLost,dexHere,dexNormal}=prior174);
  else if(packed?.dx===1){
    const regions=Array.isArray(packed.r)?packed.r:[];
    for(const [key,row] of Object.entries(S.dex||{})){
      if(!row)continue;
      const id=+key;
      if(Array.isArray(row)){
        if(row[3])dexShiny.push(id);
        if(row[4]===1||row[4]==null&&!row[3])dexNormal.push(id);
        ((row[0]||0)>0||row[3]?dexCaught:dexLost).push(id);
        const mask=row[2];
        if(Number.isSafeInteger(mask)&&mask>0)for(let i=0;i<regions.length;i++){
          if(mask&(1<<i))(dexHere[regions[i]]||=[]).push(id);
        }
      }else{
        if(row.shiny)dexShiny.push(id);
        if(row.n===1||row.n==null&&!row.shiny)dexNormal.push(id);
        ((row.caught||0)>0||row.shiny?dexCaught:dexLost).push(id);
        for(const rg of Object.keys(row.regs||{}))if(row.regs[rg])(dexHere[rg]||=[]).push(id);
      }
    }
  }else({dexShiny,dexCaught,dexLost,dexHere,dexNormal}=wildDex(S));
  function seen(m){
    if(m&&!m.lent&&!m.shiny&&!m.ot&&Number.isSafeInteger(m.wk)&&m.wk<S.wildN&&m.wk>=S.wildN-32)mons.push({i:m.id,s:0,normalWk:m.wk});
    if(!m?.lent&&m?.shiny&&m.wk!=null&&Number.isInteger(+m.wk))mons.push({i:m.id,s:1,wk:+m.wk,...(m.ot?{o:1}:{})});
  }
  // No caughtAt parsing, XP, levels or full box allocations in lock mode.
  if(!prior174){
  for(const m of (packed?packed.m:S.mons)||[]){
    if(!packed||!Array.isArray(m)){seen(m);continue}
    const extra=m[7];
    if(extra&&!extra.shiny&&!extra.ot&&!extra.lent&&Number.isSafeInteger(extra.wk)&&extra.wk<S.wildN&&extra.wk>=S.wildN-32)mons.push({i:extra.id??m[1],s:0,normalWk:extra.wk});
    if(extra?.shiny&&!Array.isArray(extra)&&extra.wk!=null&&Number.isInteger(+extra.wk))
      mons.push({i:Object.prototype.hasOwnProperty.call(extra,'id')?extra.id:m[1],s:1,wk:+extra.wk,...(extra.ot?{o:1}:{})});
  }
  for(const row of S.pension?.mons||[])seen(row?.mon);
  for(const row of S.under?.slots||[])for(const m of row?.mons||[])seen(m);
  }
  const items=questItems(S);
  for(const key of [...Object.keys(huntBerry),'soul'])if(Number.isSafeInteger(S.items?.[key])&&S.items[key]>=0)items[key]=S.items[key];
  return {lockOnly:true,capture505:captureSettings505(S),patternZone:patternZone508(S),items,story:{unlocked:+S.adv?.unlocked||0},huntCapture:S.adv?.capture?.on!==false&&S.adv?.capture?.shiny!==false,mons,dexShiny,dexCaught,dexLost,dexHere,dexNormal,rst:wildProgress(S),readAt:Date.now(),
    seed:S.trainer&&(S.trainer.since!=null||S.trainer.id!=null)?{since:S.trainer.since??'',id:S.trainer.id??''}:null,
    wildN:wildCounter(S),
    buffs:slimBuffs(S.buffs),wildGifts:wildGifts(S.adv?.gifts),roam:wildRoamSlim(S.roam,S.adv,S.buffs,S.link?.side),linkSide:S.link?.side||null};
}
// Paid amounts belong to the posted order. Never substitute today's market price.
function tradePaidFee611(o){
  return [o?.paidFee,o?.fee,o?.cost].find(n=>Number.isFinite(n)&&n>0)??null;
}
function tradeCancelNote611(o){
  const fee=tradePaidFee611(o);
  return fee==null?'主动撤单不退费，实付手续费未知（自然到期退回）':'主动撤单将损失实付 '+fee+' ₽（自然到期退回）';
}
// Only use the expiry displayed for a posted offer. Do not infer settlement from ready.
function currentOffers214(S){
  const rows=[],seen=new Set();
  for(const o of [...(Array.isArray(S.worldOuts)?S.worldOuts:[]),S.tradeOut]){
    if(!o||o.sending||o.accepted||o.rejected||o.cancelled||o.settled||
      ['accepted','rejected','declined','cancelled','canceled','withdrawn','settled','expired'].includes(o.status))continue;
    const key=o.id!=null?'id:'+o.id:o.mon?.uid!=null?'uid:'+o.mon.uid:JSON.stringify([o.mon?.id,o.mon?.shiny,o.want,o.expires]);
    if(seen.has(key))continue;
    seen.add(key);rows.push(o);
  }
  return rows;
}
// The game's cloud touch updates updatedAt. lastTick is the simulation
// clock and readAt only records when we parsed this local copy.
function validTime435(t){return Number.isSafeInteger(t)&&t>0&&t<=8640000000000000?t:null}
let saveTimeFormat442;
function saveLabel435(s){
  const at=validTime435(s?.savedAt435),tick=validTime435(s?.lastTick);
  const time=at||tick||validTime435(s?.readAt);
  if(!time)return '';
  saveTimeFormat442??=new Intl.DateTimeFormat('zh-CN',
    {timeZone:'Asia/Shanghai',month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
  return (at?'存档更新 ':tick?'游戏运行 ':'读取 ')+saveTimeFormat442.format(time)+' 北京时间';
}
// Send just the time when only updatedAt moved. A later save, another
// trainer or a different snapshot must never get this time by mistake.
function saveClock435(s){
  const owner=ugOwner(s);
  if(!owner||!s?._sig||!validTime435(s.readAt)||!validTime435(s.savedAt435))return null;
  return {owner,key:inputHash(s._sig),at:s.savedAt435,read:s.readAt};
}
function applyClock435(s,clock){
  if(!clock||!validTime435(clock.at)||!validTime435(clock.read)||!s?._sig||
     !clock.owner||clock.owner!==ugOwner(s)||clock.read<s.readAt||clock.key!==inputHash(s._sig))return false;
  s.savedAt435=clock.at;s.readAt=clock.read;
  return true;
}
// LegendZones.doors() records solved riddles separately from catches and gifts.
function doorFlags445(doors){
  if(!doors||typeof doors!=='object'||Array.isArray(doors))return null;
  const solved=flag=>flag===true||flag===1;
  return {377:solved(doors.regirock),378:solved(doors.regice),379:solved(doors.registeel),
    486:solved(doors.regigigas),645:solved(doors.landorus),647:solved(doors.keldeo)};
}
// Capture gates missing from the usual battle snapshot. Keep only flags,
// unlocked key items and Deoxys form numbers. No inventory or battle log.
function legendFlags881(s){
  const held=k=>(+s.items?.[k]||0)+(+s.link?.stash?.items?.[k]||0);
  const items=['auroraticket','adamant-orb','lustrous-orb','griseous-orb','light-stone','dark-stone',
    'douse-drive','shock-drive','burn-drive','chill-drive','reveal-glass','prison-bottle','gracidea'].filter(k=>held(k)>0);
  const forms=[386,38601,38602,38603],records=s.elite?.[386]?.cxf;
  const start=s.adv?.questFrom?.['legend:716'];
  return {items,cells:held('zygarde-cell')>=100,trainers:s.stats?.byReg?.sinnoh?.trainers>=1000,ko:s.stats?.ko>=30000,
    eggs:Number.isFinite(start)&&s.stats?.hatched-start>=50,
    caught:forms.filter(id=>records?.[id]?.caught),won:forms.filter(id=>records?.[id]?.won),
    aurora:forms.includes(s.aurora?.id)&&/^\d{4}-\d\d-\d\d$/.test(s.aurora?.week)?[s.aurora.week,s.aurora.id]:null};
}
// 0.6.40 uses separate guest and support places. Older running tabs keep
// the old layout until the game has actually migrated the pension.
const penLevels734=[[60,'slots'],[800,'eggs'],[2500,'support'],[6000,'slots'],[13000,'eggs'],[25000,'slots'],[44000,'eggs']];
const penTypeXp734={36:['fairy','normal','dragon'],200:['ghost','dark','electric'],226:['water','ice','flying'],
  307:['fighting','psychic','steel'],322:['fire','rock','ground'],682:['grass','bug','poison']};
// A Ditto living in the laying place does not occupy a support place.
// The same deadline governs the nursery card and the NPC inventory.
const penHold836=new Set([132,113,440,242,241,115,517,765,494,719]);
function penUntil836(row,client641,now){
  if(!row?.sup||!(row.at>0))return 0;
  if(!client641)return +row.at+(+row.hold>0?+row.hold:21600000);
  const m=row.mon;
  if(row.lay||!penHold836.has(m?.id)||m.id===132&&!m.shiny)return 0;
  return Math.min(+row.at,now)+14400000;
}
const penBoost836={
  eggs:[1.05,1.08,1.10,1.15,1.20,1.25,1.30],hatch:[260,250,240,230,220,210,210],
  twin:[10,12,14,16,18,20,25],level:[10,20,30,40,50,60,70],
  xp:[.10,.15,.20,.30,.40,.50,.65],typexp:[.15,.25,.35,.45,.60,.80,1]
};
const penBoost734={
  eggs:[1.03,1.05,1.08,1.12,1.18,1.25,1.30],hatch:[265,260,250,240,230,210,210],
  twin:[5,7,10,13,16,20,25],level:[10,15,20,30,40,60,70],
  xp:[.05,.10,.15,.25,.35,.5,.65],typexp:[.08,.16,.25,.4,.55,.8,1]
};
// Only the public discovery keys cross from the game into the local panel.
// A group is stored under its first species, even when that member was absent.
const penFunKeys860=new Set([
  'normal','fire','water','electric','grass','ice','fighting','poison','ground',
  'flying','psychic','bug','rock','ghost','dragon','dark','steel','fairy',
  39,54,79,100,129,132,143,175,202,225,235,272,351,352,401,425,439,446,
  529,554,568,613,672,701,707,710,383,52,335,380,631,243
]);
// Only the exact one-to-four residents approved in the panel may be taken.
function pensionRequest893(uids,{owner,day,members}={}){
  if(typeof owner!=='string'||!owner||typeof day!=='string'||!day||
     !Array.isArray(uids)||!Array.isArray(members)||!uids.length||uids.length>4||
     members.length!==uids.length||new Set(uids).size!==uids.length)return false;
  for(const [i,m] of members.entries()){
    if(typeof m?.u!=='string'||!m.u.trim()||m.u!==uids[i]||m.u.startsWith('f:')||
       !Number.isSafeInteger(m.i)||m.i<=0||!(m.s===0||m.s===1))return false;
  }
  return true;
}
function pensionState734(S,noMegaSupport,client641,now,rules){
  const p=S.pension;
  if(!p||!(p.supIn||p.lvSeen||Number.isFinite(p.pts)||p.open?.support||p.mons?.some?.(x=>x?.sup)||Array.isArray(p.fun)))return null;
  const residents=Array.isArray(p.mons)?p.mons:[],slots=residents.filter(r=>r?.sup&&r.mon);
  // The client returns these four formerly eligible forms on its first tick.
  // Until its receipt arrives, keep them unavailable and omit their effects.
  const rates=client641?penBoost836:penBoost734;
  let pts=Number.isFinite(p.pts)?p.pts:Math.max(0,+S.stats?.hatched||0)*500;
  const opened={slots:1,eggs:1,support:1};
  for(const [threshold,kind] of penLevels734)if(++opened[kind]<=p.open?.[kind])pts=Math.max(pts,threshold);
  const levels={slots:1,eggs:1,support:1};
  let lv=1;
  for(const [threshold,kind] of penLevels734)if(pts>=threshold){levels[kind]++;lv++}
  const places=(key,n)=>Math.min(key==='support'?2:4,Math.max(+p.open?.[key]||1,levels[key],n));
  // Follow pensionTick order on a read-only projection. An ordinary Ditto
  // leaves support first. Space and conflicts are checked BEFORE the game
  // removes retired helpers. A rejected resident stays unavailable until the
  // game returns it to storage, even though it no longer affects future eggs.
  let lay=client641&&(slots.find(r=>r.lay)||slots.find(r=>r.mon.id===132&&!r.mon.shiny));
  const supports=client641?slots.filter(r=>r!==lay&&(r.mon.id!==132||r.mon.shiny)):slots;
  let dittoMove;
  if(rules.dittoTransfer&&lay?.mon.shiny){
    // The egg bonus doesn't stack, cannot be copied by Mew and doesn't
    // supply a geode to Diancie. Victini can raise its rank normally.
    const fits=supports.length<places('support',supports.length)&&
      !supports.some(r=>[132,151,719].includes(+r.mon.id));
    dittoMove=fits?'aid':'box';
    if(fits){
      const position=supports.length&&slots.indexOf(supports[0])<slots.indexOf(lay)?1:0;
      supports.splice(position,0,{...lay,lay:false});
    }
    lay=null;
  }
  const helpers=client641||noMegaSupport?supports.filter(r=>
    !(client641&&r.mon.id===385)&&![71151,73021,75311,77191].includes(+r.mon.id)):supports;
  const aid=helpers.map(row=>{
    const m=row.mon,rank=Math.max(0,Math.min(5,Math.floor(+m.rank||0)));
    const lift=helpers.some(a=>a!==row&&a.mon.id===494);
    const until=m.id===385&&(+p.prep?.wishAt||0)+86400000<=(p.tick||0)?0:penUntil836(row,client641,now);
    return {id:+m.id,shiny:!!m.shiny,rank:rank+Number(lift),until};
  });
  const result={lv,pts,next:penLevels734[lv-1]?.[0]??null,unlock:penLevels734[lv-1]?.[1]||'',
    open:places('support',helpers.length),slots:places('slots',residents.length-slots.length),eggs:places('eggs',p.eggs?.length||0),
    aid,mult:1,hatch:270,born:5,twin:0,juice:Math.max(0,Math.floor(+p.prep?.juice||0)),jv:+p.prep?.jv||.15,
    xp:[],fun:null};
  // The game creates fun lazily on the first tap. Keep corrupt/unknown saves
  // distinct from an untouched park and never pass through arbitrary strings.
  if(p.fun===undefined||Array.isArray(p.fun)&&p.fun.length<=50&&p.fun.every(k=>penFunKeys860.has(k))){
    result.found860=p.fun?.length?[...new Set(p.fun)]:[];
    result.fun=result.found860.length;
  }
  if(lay)result.lay={shiny:!!lay.mon.shiny};
  if(dittoMove)result.dittoMove=dittoMove;
  const returning=slots.length-helpers.length-Number(!!lay);
  if(returning){result.returning=returning;if(client641)result.migrating=true}
  for(const helper of aid){
    const a=helper.id===151?aid.find(x=>x!==helper):helper;
    if(!a)continue;
    const id=a.id===75311?531:a.id,r=a.rank;
    if(id===531)result.xp.push([null,rates.xp[r]]);
    else if(penTypeXp734[id])result.xp.push([penTypeXp734[id],rates.typexp[r]]);
    else if(a!==helper)continue;
    else if(id===132&&a.shiny)result.mult=rates.eggs[r];
    else if([113,440,242].includes(id)){result.hatch=rates.hatch[r];result.twin=rates.twin[r]}
    else if([241,115,517,765,71151].includes(id))result.born=rates.level[r];
    else if(id===492||id===49201){
      const interval=[10,9,8,7,6,5,4][r];
      result.autoFruit=interval;
      if(r>=5){
        // Shaymin prioritizes Belue from rank five. The client lays a
        // finished egg before feeding at an equal timestamp. While full
        // it can still charge Belue, but cannot spend acceleration berries.
        const feed=client641?helpers.find(row=>row.mon.id===id)?.feed:p.prep?.feed;
        const untilFeed=Math.max(0,interval*60000-Math.max(0,+feed||0));
        const goal=p.eggGoal>0?p.eggGoal:14400000;
        const untilEgg=Math.round(14400000*(1-Math.min(1,Math.max(0,+p.egg||0)/goal)));
        const held=p.eggs?.length>=result.eggs&&p.eggs.every(e=>e.hatchAt>0&&e.hatchAt-p.tick>=untilFeed);
        result.autoBelueFrom=untilEgg<=untilFeed&&!held?2:1;
        if(client641&&untilEgg>untilFeed&&untilEgg<=untilFeed+interval*60000&&!held)result.oneFeed=true;
      }
    }
  }
  return result;
}
const isGod736=id=>+id===493||(+id>=49301&&+id<=49317);
// The same owned-form index feeds the battle bonus and underground plate pool.
const godRows736=new WeakMap();
function ownedPlates252(plates,mons,modern){
  const result=new Set(plates);
  const add=m=>{
    const i=(m?.i??m?.id)-49301;
    if(i>=0&&i<PLATE_TYPES252.length&&!(modern&&(m.s||m.shiny))&&
       !m.lent&&!m.borrowed&&!String(m.u??m.uid).startsWith('f:'))result.add(PLATE_TYPES252[i]);
  };
  const rows=godRows736.get(mons);
  if(rows){for(const i of rows)add(mons[i])}
  else for(const m of mons||[])add(m);
  return result;
}
const godBonus736=count=>count>=18?.2:count*.01;
// From 0.6.422 only plates of the same colour share rank-five progress.
// The exact mastered IDs matter for counterfactual training, even on tied counts.
const colourGod422=(g,m)=>g?.colours?.[+!!m.s]??g;
function godStamp422(g){return g?.colourKey??g?.bonus}
function godProgress422(full,sets){
  const mastered=[...full],count=mastered.length;
  if(!sets)return {mastered,count,bonus:godBonus736(count)};
  const colours=sets.map(set=>({mastered:[...set].sort((a,b)=>a-b),count:set.size,bonus:godBonus736(set.size)}));
  return {mastered,count,colours,colourKey:'422:'+colours.map(x=>x.mastered.join(',')).join('|')};
}
function refreshGod736(snap,changed){
  const prev=snap.god736;
  if(!snap.client640||!changed?.length||prev&&!prev.mastered)return prev;
  const full=new Set(prev?.mastered),byUid=new Map(),sets=prev?.colours?.map(x=>new Set(x.mastered));
  for(const m of changed){
    if(!isGod736(m?.i)||m.borrowed||m.lent||String(m.u).startsWith('f:'))continue;
    if(m.r>=5){full.add(m.i);sets?.[+!!m.s].add(m.i)}
    byUid.set(String(m.u),m);
  }
  if(!byUid.size)return prev;
  const progress=godProgress422(full,sets);
  const faces=(prev?.faces||[]).map(m=>{
    const next=byUid.get(String(m.u))||m;
    return {...next,god736:colourGod422(progress,next).bonus};
  });
  return {...prev,...progress,faces};
}
function godState736(mons,rows,s,split){
  const sets=split?[new Set(),new Set()]:null;
  if(!rows.length)return;
  const full=new Set(),normal=new Set(),away=new Set(),faces=[];
  for(const sl of s.under?.slots||[])for(const m of sl?.mons||[])if(m?.lent&&isGod736(m.id))away.add(!!m.shiny);
  for(const i of rows){
    const m=mons[i];
    if(m.r>=5){full.add(m.i);sets?.[+!!m.s].add(m.i)}
    if(!m.s)normal.add(m.i);
    if(m.w.startsWith('under'))away.add(!!m.s);
  }
  const progress=godProgress422(full,sets);
  for(const i of rows){
    let m=mons[i];
    const bonus=colourGod422(progress,m).bonus;
    if(m.god736!==bonus||!!m.godAway736!==away.has(!!m.s)){
      m=mons[i]={...m,god736:bonus};
      if(away.has(!!m.s))m.godAway736=true;else delete m.godAway736;
    }
    if((m.w==='box'||m.w==='candy')&&!m.godAway736)faces.push(m);
  }
  return {...progress,faces,normal:normal.size,away:(away.has(false)?1:0)|(away.has(true)?2:0)};
}
// The game's world event resets at 18:00 in Paris. Subtracting a fixed
// number of hours from UTC would misclassify the two DST weekends.
let wbClock736;
const wbHours866=new Map();
function wbDay736(at){
  // The Paris 18:00 reset and all modern offset changes fall on whole
  // UTC hours. Cache both "now" and the series anchor, not player state.
  const hour=Math.floor(at/36e5);
  if(wbHours866.has(hour))return wbHours866.get(hour);
  wbClock736??=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Paris',hour:'2-digit',hourCycle:'h23'});
  const value=wDayParis(at)-Number(+wbClock736.format(at)<18);
  if(wbHours866.size>=8)wbHours866.clear();
  wbHours866.set(hour,value);
  return value;
}
function worldState736(s,cache,now=Date.now(),normal=0){
  const wb=s.wb||{},f=wb.fight,b=s.adv?.battle?.enemies?.[0];
  const first=Number(cache?.first||f?.first);
  if(!f&&!b?.trio&&!first&&!cache?.phase)return;
  const days=first>0&&first<864e13?wbDay736(now)-wbDay736(first):null;
  const n=days!=null?(now<first?0:Math.max(1,1+Math.floor(days/7))):+(cache?.n||f?.n)||0;
  const day=days==null?+cache?.day||0:(days+7)%7;
  const edition=cache?.ed?.n===n?cache.ed:cache?.phase&&cache.n===n?cache:null;
  const saved=f?.n===n&&!cache?.first?f:null,fallAt=+(edition||saved)?.fallAt||0;
  const sec=edition?.s2?.at?edition.s2:edition?.second||(!edition&&saved?.s2?{...saved,fallAt:saved.s2}:null);
  const second=!!(sec?.fallAt&&sec.fallAt<=now);
  const captureEnd=fallAt?fallAt+(second?2:1)*864e5:0;
  const stage=!n?'calm':fallAt&&now>=fallAt?(now<captureEnd?'capture':'over'):day<3?'shield':'gone';
  const two=stage==='capture'&&!!sec&&!second;
  const caught=!!n&&wb.caught===n,ready=caught||normal===18;
  const valid=t=>t==='normal'||PLATE_TYPES252.includes(t);
  const trio=v=>Array.isArray(v)&&v.length===3?v.map(t=>valid(t)?t:null):null;
  const live=Array.isArray(b?.trio)&&b.trio.length===3&&b.trio.every(isGod736)?
    b.trio.map(i=>+i===493?'normal':PLATE_TYPES252[i-49301]):null;
  const types=trio(sec?.types)||live,h=sec?.hpx;
  const hpx=Array.isArray(h)&&h.length>=2&&h.length<=4&&h.every(v=>Number.isFinite(v)&&v>0)?h.slice():null;
  const left=Math.max(0,(+sec?.hp||0)-Math.max(0,+sec?.dealt||0));
  const bar=sec?.hp?Math.min(2,3-Math.ceil(left/(sec.hp/3))):0;
  const type=types?.[two?bar:0]||types?.filter(Boolean).at(-1)||(valid(sec?.type)?sec.type:null);
  const counter=two?wb.s2:wb,active=stage==='shield'||two;
  const fresh=active&&counter?.ed===n&&counter.day===day;
  const used=fresh?Object.keys(counter.used||{}).filter(u=>counter.used[u]):[];
  const boost=two?1:+edition?.boost?.[day]||1;
  const stale=!edition||stage==='over'&&!second&&!(cache?.at>=captureEnd)||
    stage==='gone'&&!(cache?.at>0&&cache.at<864e13&&wbDay736(cache.at)>=wbDay736(now)-day+3);
  // Only the public counters for the current shield are needed. Its HP
  // exceeds 32 bits. Do not retain contributor names or the source row.
  const source=two?sec:edition,hp=source?.hp,bars=two&&types?types.length:4;
  let shield,tips;
  if(active&&!stale&&Number.isSafeInteger(hp)&&hp>0&&Number.isSafeInteger(source.dealt)&&source.dealt>=0){
    const remaining=Math.max(0,hp-source.dealt);
    shield={hp,left:remaining,bars,barsLeft:Math.ceil(remaining/(hp/bars))};
  }
  if(stage==='capture'&&!stale&&Array.isArray(sec?.types)&&sec.types.length===3&&sec.types.every(valid)&&Array.isArray(sec.tips))
    tips=sec.tips.filter(id=>Number.isSafeInteger(id)&&id>0&&!isGod736(id)).slice(0,36);
  return {types,hpx,live,phase:live?Math.max(0,Math.min(2,b.ph|0)):0,type,
    n,day,first:first||0,second,two,stage,fallAt,captureEnd,used,boost,caught,ready,stale,
    ...(shield?{shield}:{}),...(tips?.length?{tips}:{}),
    left:active&&!stale&&(!two||ready)?Math.max(0,3-(fresh?+counter.n||0:0)):0};
}
// The January rules started during an existing series. The weekly counter
// stays anchored to the game's original first Friday, including DST changes.
function worldCalendar866(w,ev,now=Date.now()){
  const announced=Date.parse(ev?.effectiveAt),anchor=Date.parse(ev?.firstEditionAt);
  const first=Number.isSafeInteger(w?.first)&&w.first>0&&w.first<864e13?w.first:anchor||announced;
  if(!Number.isFinite(first)||!Number.isSafeInteger(now)||now<0||now>=864e13)return null;
  const launch=Math.max(announced||first,first);
  const at=Math.max(launch,now),d=wbDay736(at)-wbDay736(first),day=d%7,n=1+Math.floor(d/7);
  const pending=now<launch;
  const valid=!pending&&w?.n===n&&!w.stale&&
    (!(w.stage==='shield'||w.two)||w.day===day)&&
    (w.stage!=='shield'||day<3)&&(w.stage!=='capture'||w.captureEnd>now);
  return {n,day,pending,valid,launch};
}
function worldTips866(w,D){
  const types=w?.types;
  if(w?.stage!=='capture'||w.stale||!Array.isArray(types)||types.length!==3||
     new Set(types).size!==3||!types.every(t=>t==='normal'||PLATE_TYPES252.includes(t)))return [];
  const usable=i=>Number.isSafeInteger(i)&&!isGod736(i)&&!!D?.species?.sp?.[i];
  const given=Array.isArray(w.tips)?w.tips.filter(usable):[];
  if(given.length>=6)return given.slice(0,12);
  const rows=types.map(t=>D?.eventRules569?.worldTips?.[t]);
  if(!rows.every(Array.isArray))return [];
  // Same stable interleaving as WorldBoss.trioTips. Never use a specific
  // fight's shuffled order in place of this week's published type order.
  const candidates=new Set();
  for(let i=0;i<12;i++)for(const row of rows)if(usable(row[i]))candidates.add(row[i]);
  return [...candidates].slice(0,12);
}
// Separate from the synced elite record. Keep only the receipt kind per tier,
// league gem choices and the per-form capture flags. No teams, times or UIDs.
function eliteReceipts876(s){
  const got={},league={},forms=[],formWins=[],items=[];
  for(const [id,entry] of Object.entries(s.elite||{})){
    if(!/^\d{1,5}$/.test(id)||!entry)continue;
    if(entry.got)got[id]=[1,2,3,4,5].map(t=>({gem:'g',item:'i',frame:'f',capture:'c',shiny:'s'})[entry.got[t]]||'').map(k=>typeof k==='string'?k:'');
  }
  for(const id of [386,38601,38602,38603]){
    const record=s.elite?.[386]?.cxf?.[id];
    if(record?.caught)forms.push(id);
    if(record?.won)formWins.push(id);
  }
  for(const reg of ['kanto','johto','hoenn','sinnoh','unova','kalos']){
    const gems=s.eliteLeague?.[reg]?.gems;
    if(gems)league[reg]=[1,2,3,4,5].map(t=>gems[t]===null?null:typeof gems[t]==='string'&&/^[a-z]{2,10}(:3)?$/.test(gems[t])?gems[t].split(':')[0]:'');
  }
  for(const key of ['auroraticket','griseous-orb','prison-bottle','burn-drive','douse-drive','shock-drive','chill-drive'])
    if(s.items?.[key]>0||s.link?.stash?.items?.[key]>0||key!=='auroraticket'&&s.adv?.gifts?.[key])items.push(key);
  return {got,league,forms,formWins,items,megaOpen:!!s.megaRaid?.ignoreLock};
}
// Only pinned clients inherit rules. Keep the client version through worker
// snapshots so two tabs with the same save cannot reuse the wrong projection.
const rules354={native354:true};
const rules640={...rules354,client640:true};
const rules401={...rules640,noMegaSupport:true};
const rules641={...rules401,client641:true};
const rules642={...rules641,dittoTransfer:true,splitBerries:true};
const clientRulesByVersion=new Map([
  ['0.6.354',rules354],['0.6.40',rules640],['0.6.401',rules401],['0.6.41',rules641],
  ['0.6.42',rules642],['0.6.421',{...rules642,allGemTypes:true}],
  ['0.6.422',{...rules642,allGemTypes:true,colourBonus:true}]
]);
const noRules=Object.freeze({});
for(const rules of clientRulesByVersion.values())Object.freeze(rules);
function clientRules(version){return clientRulesByVersion.get(version)||noRules}
function slim(raw,meta,reuse174=null){
  const S=unpack(raw)||{},changed639=reuse174?.changed639;
  const modern=meta?.client640??G.PCP.client640?.();
  const clientVersion=meta?.clientVersion??G.PCP.client640?.clientVersion;
  const rules=clientRules(clientVersion);
  const client641=meta?.client641??rules.client641??G.PCP.client640?.client641;
  const readAt=Date.now();
  const pen734=pensionState734(S,meta?.noMegaSupport??rules.noMegaSupport??G.PCP.client640?.noMegaSupport,client641,readAt,rules);
  const client640=modern??rules.client640??!!(pen734||S.wb?.fight?.types||S.megaRaid?.pick||Number.isFinite(S.bossN));
  const mons=reuse174?.mons||(changed639?reuse174.rows.slice():[]);
  const existing736=godRows736.get(reuse174?.mons||reuse174?.rows);
  const gods=reuse174?.mons?existing736:changed639&&existing736?
    existing736.filter(i=>!changed639.includes(i)):[];
  const posted214=S.worldOuts?.length||S.tradeOut?currentOffers214(S):[];
  const linkTo=S.link?.to||null;
  if(!reuse174?.mons){
  const add=(m,where,index)=>{
    if(!m||!m.uid||!m.id)return;
    const r0=+m.rank||0,r=r0<=0?0:r0>=5?5:Math.floor(r0);
    const td0=+m.td||0,td=td0>0?Math.floor(td0):0;
    let mon;
    if(!linkTo&&!m.noEgg&&!(m.id===172||m.id===17201)){
      mon={u:m.uid,i:m.id,l:m.level||1,x:m.xp||0,s:m.shiny?1:0,r,c:m.caughtAt||0,w:where,td,taste:m.taste||null,fav:m.fav?1:0};
    }else{
      mon={u:m.uid,i:m.id};
      if(linkTo)mon.link89=(m.reg==='kanto2'?'johto':m.reg||'kanto')===linkTo;
      if(m.noEgg)mon.noEgg=true;
      if((m.id===172||m.id===17201)&&Number.isSafeInteger(m.ek)){mon.eggK165=m.ek;mon.eggParent165=m.pa?.id}
      mon.l=m.level||1;mon.x=m.xp||0;mon.s=m.shiny?1:0;mon.r=r;mon.c=m.caughtAt||0;mon.w=where;mon.td=td;mon.taste=m.taste||null;mon.fav=m.fav?1:0;
    }
    if(m.shiny&&m.wk!=null&&Number.isInteger(+m.wk))mon.wk=+m.wk;
    if(m.penCandy!=null&&Number.isFinite(+m.penCandy))mon.penCandy=+m.penCandy;
    if(client640&&m.wbt&&isGod736(m.id))mon.pickType735=true;
    if(where==='pension'&&m.penSupport){mon.penSupport=true;if(client641&&m.penLay)mon.penLay=true}
    if(m.ot)mon.o=1;
    if(m.tries!=null&&Number.isFinite(+m.tries)&&+m.tries>0)mon.tries=Math.floor(+m.tries);
    if(Array.isArray(m.ban)&&m.ban.length){
      const bn=[];for(let bi=0;bi<m.ban.length;bi++)if(typeof m.ban[bi]==='string')bn.push(m.ban[bi]);
      mon.b=bn;
    }
    if(!m.shiny&&!m.ot&&!m.lent&&Number.isSafeInteger(m.wk))mon.normalWk=m.wk;
    if(m.reg&&(where!=='pension'||linkTo))mon.towerRegion=m.reg;
    if(where!=='pension'&&m.ban?.length>40)mon.towerBan=m.ban.slice();
    if(gods&&isGod736(mon.i)&&!m.lent&&!String(mon.u).startsWith('f:'))gods.push(index??mons.length);
    if(index===undefined)mons.push(mon);else mons[index]=mon;
  };
  const crMons=S.candy?.run?.mons;
  let candyAway=null;
  if(crMons?.length){
    candyAway=new Set();
    for(let ci=0;ci<crMons.length;ci++){const src=crMons[ci]?.src;if(src!=null)candyAway.add(String(src))}
  }
  const sMons=S.mons;
  if(changed639){
    for(const i of changed639){
      const m=sMons[i];
      add(m,candyAway?.has(String(m.uid))?'candy':'box',i);
    }
  }else if(sMons?.length){
    const old=reuse174?.old,rows=reuse174?.rows;
    for(let i=0;i<sMons.length;i++){
      const m=sMons[i];
      if(old&&m===old[i]&&m?.uid&&rows[i]?.u===m.uid){
        if(gods&&isGod736(m.id)&&!m.lent&&!String(m.uid).startsWith('f:'))gods.push(mons.length);
        mons.push(rows[i]);
      }
      else add(m,candyAway&&candyAway.has(String(m.uid))?'candy':'box');
    }
  }
  if(changed639||mons.length===sMons?.length)reuse174?.aligned639?.add(mons);
  if(!changed639){
  const penMons=S.pension?.mons;
  if(penMons?.length)for(let i=0;i<penMons.length;i++){const x=penMons[i],m=x&&x.mon;if(!m)continue;const mm={...m,penSupport:!!x.sup,penLay:!!x.lay&&!(rules.dittoTransfer&&m.shiny)||m.id===132&&!m.shiny};if(Number.isFinite(+x.candy))mm.penCandy=+x.candy;add(mm,'pension')}
  const uSlots=S.under?.slots;
  if(uSlots?.length)for(let j=0;j<uSlots.length;j++){const sm=uSlots[j]?.mons;if(sm?.length)for(let k=0;k<sm.length;k++)if(!sm[k]?.lent)add(sm[k],'under'+j)}
  }
  }
  if(gods&&changed639)gods.sort((a,b)=>a-b);
  if(gods&&!reuse174?.mons)godRows736.set(mons,gods);
  const god736=client640&&gods?godState736(mons,gods,S,rules.colourBonus):null;
  const {dexShiny,dexCaught,dexLost,dexHere,dexNormal}=reuse174?.dex||wildDex(S);
  const mega={ready:{g:{},s:{}},g:{},s:{},n:{},q:{},r:{}};
  const sMega=S.mega;
  if(sMega){
    for(const t of ['g','s']){const src=sMega[t];if(src)for(const k in src){const v=src[k],n=Array.isArray(v)?(+v[0]||0)+(+v[1]||0):(+v||0);if(n>0)mega[t][k]=n;if(Array.isArray(v))mega.ready[t][k]=Math.max(0,Math.floor(+v[0]||0))}}
    // 只读：超级石判定次数。n = 打倒对应家族时的判定次数（Mega.drop），q = 拾取点石头判定次数。不读登录信息。
    if(sMega.n)for(const k in sMega.n){const n=Math.max(0,Math.floor(+sMega.n[k]||0));if(n>0)mega.n[k]=n}
    if(sMega.q)for(const k in sMega.q){const n=Math.max(0,Math.floor(+sMega.q[k]||0));if(n>0)mega.q[k]=n}
    if(sMega.r)for(const k in sMega.r){const v=sMega.r[k];if(v!=null&&v!==0)mega.r[k]=Number.isSafeInteger(v)&&v>0?v:-1}
  }
  mega.nd={...sMega?.nd};mega.qd={...sMega?.qd};
  const dry={};
  if(sMega?.dry)for(const k in sMega.dry){
    const v=sMega.dry[k];
    if(!v||typeof v!=='object'||Array.isArray(v))dry[k]=v;
    else{const row={};if(v.n!==undefined)row.n=v.n;if(v.s!==undefined)row.s=v.s;dry[k]=row}
  }
  mega.dry=dry;mega.qb={...sMega?.qb};mega.wait={...sMega?.wait};
  if(sMega?.spot?.key)mega.wait[sMega.spot.key]=Number(!!sMega.spot.shiny);
  const battles=Math.max(0,Math.floor(+((S.stats&&S.stats.battles)||0)));const wildN=wildCounter(S);
  const items=questItems(S),sItems=S.items;
  if(sItems){
    for(const k in sItems)if(ITEM_KEEP566.test(k))items[k]=sItems[k];
    for(let i=0;i<EVO_ITEMS566.length;i++){const k=EVO_ITEMS566[i],v=+sItems[k];if(v>0)items[k]=v}
  }
  const ownPlates=[];
  if(S.under?.plates&&typeof S.under.plates==='object')for(const k in S.under.plates)if(S.under.plates[k])ownPlates.push(k);
  // Plate availability affects random-draw consumption (empty pool consumes
  // no extra rolls). Only normal forms consume plates since 0.6.40.
  const ownedPlateSet=ownedPlates252(ownPlates,mons,client640);
  const unavailable252=new Set(ownedPlateSet);
  const drops499=(S.under?.slots||[]).map(slot=>{
    const x=ugDrops499(slot,reuse174?.drops499);
    if(!x)return null;
    for(const type of x.reserved)unavailable252.add(type);
    const plateGeodes=[0,0,0,0,0],plates=[];
    for(const [type,t] of x.plates){
      if(ownedPlateSet.has(type)||plates.some(p=>p[0]===type))plateGeodes[t]++;
      else plates.push([type,t]);
    }
    return {geodes:x.geo.slice(),plateGeodes,plates,shards:x.shards,direct:x.direct,money:x.money,candy:x.candy,items:{...x.items},fossils:x.list.length};
  });
  const plateAvailable441=PLATE_TYPES252.filter(t=>!unavailable252.has(t));
  const plateRemaining252=plateAvailable441.length;
  const under=S.under?{stoneDry:Number.isFinite(S.under.stoneDry)?Math.max(0,Math.floor(S.under.stoneDry)):null,seq:Number.isSafeInteger(S.under.n)&&S.under.n>=0?S.under.n:0,seqKnown252:Number.isSafeInteger(S.under.n)&&S.under.n>=0,plateRemaining252,plateAvailable441,plateOpen:!!(S.wb?.live||S.seen?.[493]||S.dex?.[493]),geodes:Array.isArray(S.under.geodes)?S.under.geodes.map(x=>+x||0):null,used:S.under.used&&typeof S.under.used==='object'&&!Array.isArray(S.under.used)?S.under.used:null,sent:S.under.sent||0,extra:Math.max(0,Math.min(3,Math.floor(+S.under.extra||0))),day:S.under.day||null,plates:ownPlates,slots:(S.under.slots||[]).map((s,i)=>{const lo=drops499[i],autoRc=s&&s.recalled==null&&!s.res?.floors&&+s.res?.steps>200000;
    // The guest is never added to the player's roster. Keep just enough
    // information to match the forecast made before this trip.
    const guest=s?.mons?.find(m=>m?.lent);
    const loan=guest&&guest.uid==='f:'+guest.lent.from+':'+guest.lent.u?
      {u:guest.uid,i:guest.id,l:guest.level,r:guest.rank||0,s:+!!guest.shiny,...cleanSb559(guest.shiny,guest.sb),taste:guest.taste||null}:null;
    return {...(loan?{loan520:loan}:{}),fb:Number.isFinite(s?.fb)&&s.fb>0&&s.fb<=.5?s.fb:0,trip:ugTripResult(s),theme:s&&(s.theme||s.key),bay:s?.bay,mons:(s&&s.mons||[]).map(m=>m.uid),floor:s&&(s.floor||s.best||(s.res&&s.res.floors)),from:s&&s.from||1,end:s&&s.end||null,start:s&&s.start||null,rc:s&&(s.recalled!=null?+s.recalled||1:autoRc?+s.start||1:null),...(lo?{loot:lo}:{})}}),next:S.under.next||null,gems:S.under.gems||{},shown:S.under.shown||null,best:S.under.best||null,...(Number(S.under.top)>0?{top:Number(S.under.top)}:{} )}:null;
  if(under){
    if(client640){
      const opened=S.under.opened;
      for(const t of [3,4]){
        const n=opened==null||Array.isArray(opened)&&opened.length<=t?0:opened[t];
        if(Number.isSafeInteger(n)&&n>=0)under['opened'+t]=n;
      }
      if(S.under.geodes==null)under.geodes=[0,0,0,0,0];
      under.rules640=true;
      if(rules.allGemTypes)under.allGemTypes=true;
      under.lootMask640=ugGate640(S.travel?.to,S.adv?.unlocked);
    }
    const size=Math.max(1+under.extra,under.slots.length),{bays}=ugResolveSlots(under.slots,size);
    for(let i=0;i<under.slots.length;i++)under.slots[i].bay=bays[i];
    const region=reg=>reg==='kanto2'?'johto':['johto','hoenn','sinnoh','unova','kalos'].includes(reg)?reg:'kanto';
    const facts=S.link&&Array.isArray(S.mons)&&reuse174?.boxFacts547;
    const box=facts?.get?.(S.mons);
    if(box&&box.to===S.link.to)under.regionBlocked=box.blocked;
    else{
      under.regionBlocked=S.link?(S.mons||[]).filter(mon=>(region(mon.reg)===S.link.to)!==('sinnoh'===S.link.to)).map(mon=>mon.uid):[];
      if(facts)facts.set(S.mons,{to:S.link.to,blocked:under.regionBlocked});
    }
  }
  const zone=S.adv?.zone, battle=S.adv?.battle;
  const zoneBattle=!!(zone&&battle&&battle.zone!=null&&String(battle.zone)===String(zone.id));
  const cur=zone&&typeof zone==='object'?{zone:String(zone.id??''),foe:String(client640&&+zone.id===493?493:(zoneBattle?battle.enemies?.[0]?.id:null)??zone.foe??(+zone.id>=9000000?+zone.id-9000000:zone.id)??''),elite:Math.max(0,Math.min(5,Math.floor(+(zoneBattle?battle.elite:zone.elite)||0))),chroma:Math.max(0,Math.min(2,Math.floor(+(zoneBattle?battle.chroma:zone.chroma)||0))),inBattle:zoneBattle,...(zone.again?{again:true}:{})}:null;
  const todayDay=ugDate(readAt),hour=Number.isInteger(meta?.pageHour221)&&meta.pageHour221>=0&&meta.pageHour221<24?meta.pageHour221:new Date(readAt).getHours();
  const bossNight=(hour>=20||hour<8)&&!(S.adv?.chapter===0&&!S.adv?.unlocked);
  const bossWeather=zoneWeather(S.adv?.zone?.back??S.adv?.chapter??0,readAt,bossNight,S.roam);
  const world736=client640?worldState736(S,meta?.worldCache736,readAt,god736?.normal):undefined;
  return {v:1,candyRare:S.candyRare!==false,...(clientVersion?{clientVersion}:{}),...(client641?{client641:true,wishAt836:Math.max(+S.wish?.at||0,+S.pension?.prep?.wishAt||0)}:{}),...(client640?{client640:true,bossN:Math.max(0,Math.floor(+S.bossN||0)),world736,...(god736?{god736}:{})}:{}),capture505:captureSettings505(S),patternZone:patternZone508(S),huntCapture:S.adv?.capture?.on!==false&&S.adv?.capture?.shiny!==false,towerInput:{chapter:S.adv?.chapter??0,unlocked:S.adv?.unlocked??0,to:S.link?.to||null},autoSwitch:S.autoSwitch!==false,readAt,bossNight,bossWeather,money:Number.isFinite(+S.money)?+S.money:null,lastTick:S.lastTick||null,savedAt435:validTime435(S.updatedAt),device:(meta&&meta.device)||'',mons,dexShiny,dexCaught,dexLost,dexHere,dexNormal,linkSide:(S.link&&S.link.side)||null,travelTo:Array.isArray(S.travel?.to)?S.travel.to.slice():[],roam:wildRoamSlim(S.roam,S.adv,S.buffs,S.link?.side),mega,battles,wildN,items,
    giantContext:{gifts:S.adv?.gifts||{},stones:S.stonesFound||{},townAt:S.adv?.townAt,townAny:S.adv?.townAny,keepDup:S.keepDup,buddyKo:S.buddy?.ko||0},
    ...((S.worldOuts?.length||S.tradeOut)?{tradeDeadlines214:posted214.map(o=>Math.round(+o.expires)).filter(t=>Number.isSafeInteger(t)&&t>0).sort((a,b)=>a-b)}:{}),
    trade107:{wishes:(Array.isArray(S.tradeWish)?S.tradeWish:[]).filter(w=>w&&Number.isInteger(w.id)).map(w=>({id:w.id,shiny:!!w.shiny})),
      offers:posted214.filter(o=>o!==S.tradeOut||o.world).filter(o=>o?.mon?.shiny&&Number.isInteger(o.mon.id)).map(o=>({id:o.mon.id,want:Number(o.want)||0,day:o.day||null,
        paidFee:tradePaidFee611(o),dem:Number.isInteger(o.dem)&&o.dem>=0&&o.dem<=3?o.dem:null,
        ...(Number.isFinite(o.tt)&&o.tt>0?{tt:o.tt}:{}),
        at:Number.isSafeInteger(Math.round(+o.at))&&+o.at>0?Math.round(+o.at):0,expires:Number.isSafeInteger(Math.round(+o.expires))&&+o.expires>0?Math.round(+o.expires):0})),
      // Keep ordinary listings separate so they never consume shiny quota.
      ...(posted214.length?{totalOffers:posted214.length,normalOffers:posted214
        .filter(o=>(o!==S.tradeOut||o.world)&&o.mon&&!o.mon.shiny&&Number.isInteger(o.mon.id))
        .map(o=>({id:o.mon.id,want:Number(o.want)||0,expires:Number.isFinite(o.expires)?o.expires:0,paidFee:tradePaidFee611(o)}))}:{}),
      day:S.worldDay?.d,used:S.worldReset1912&&Array.isArray(S.worldDay?.ns)?S.worldDay.ns.slice(0,3):[]},
    wildGifts:wildGifts(S.adv?.gifts),
    ...((S.adv?.questFrom&&('egg:490' in S.adv.questFrom||'egg:490:shiny' in S.adv.questFrom))?{manaphy616:{
      hatched:Number.isFinite(+S.stats?.hatched)?Math.max(0,Math.floor(+S.stats.hatched)):null,
      q1:Number.isFinite(+S.adv.questFrom['egg:490'])?Math.max(0,Math.floor(+S.adv.questFrom['egg:490'])):null,
      q2:Number.isFinite(+S.adv.questFrom['egg:490:shiny'])?Math.max(0,Math.floor(+S.adv.questFrom['egg:490:shiny'])):null
    }}:{}),
    ...(S.link?.from?{penFrom528:S.link.from}:{}),
    ...((S.tradeOut||S.worldOuts?.length||S.tradeIn||S.mktOut?.length)?{spikyHeld527:
      [S.tradeOut,...(Array.isArray(S.worldOuts)?S.worldOuts:[]),S.tradeIn,...(Array.isArray(S.mktOut)?S.mktOut:[])].filter(o=>o?.mon?.id===17201).length}:{}),
    ...(pen734?{pen734}:{}),
    penSlots107:pen734?.slots??Math.min(4,Math.max(+S.pension?.open?.slots||1,S.pension?.mons?.length||0)),
    johtoEgg183:Array.isArray(S.travel?.to)?S.travel.to.includes('johto'):null,
    eggWait165:Array.isArray(S.pension?.wait)?S.pension.wait.length:0,
    eggEstimated165:!Number.isFinite(S.pension?.laid),
    eggProgress:Number.isFinite(S.pension?.egg)?Math.min(1,Math.max(0,S.pension.egg/(Number.isFinite(S.pension.eggGoal)&&S.pension.eggGoal>0?S.pension.eggGoal:14400000))):null,
    eggTick:S.pension?.tick||S.updatedAt||S.lastTick||null,
    eggLaid:Number.isFinite(S.pension?.laid)?Math.max(0,Math.floor(S.pension.laid)):Math.max(0,(+S.stats?.hatched||0)+(S.pension?.eggs||[]).length),incubators:pen734?.eggs??Math.min(4,Math.max(S.pension?.open?.eggs??1,(S.pension?.eggs||[]).length,1)),team:S.team||[],teamSets:S.teamSets||null,buddy:(S.buddy&&S.buddy.uid)||null,buffs:slimBuffs(S.buffs),tradeExp:(posted214.includes(S.tradeOut)&&Number.isFinite(+S.tradeOut?.expires)&&+S.tradeOut.expires>0)?Math.round(+S.tradeOut.expires):null,belue:Math.max(0,Math.min(4,+((S.pension&&S.pension.bx)||0))),eggs:((S.pension&&S.pension.eggs)||[]).map(e=>({uid:e.uid,id:e.id||e.mon&&e.mon.id,k:e.k,sp:e.sp,bx:!!e.bx,...(e.sd>0?{sd:+e.sd}:{}),...(e.hl>0?{hl:+e.hl}:{}),...(e.two&&Number.isSafeInteger(e.two.k)?{two:{k:e.two.k,bx:!!e.two.bx}}:{}),known:Number.isInteger(e.so)||'shiny' in e||!!e.mon,parent:e.pa?.id,hatchAt:e.hatchAt,laidAt:e.laidAt,shiny:Number.isInteger(e.so)?e.so===1:!!(e.shiny||e.mon&&e.mon.shiny)})),under,
    story:S.adv?{unlocked:Math.max(0,+S.adv.unlocked||0),chapter:Math.max(0,+S.adv.chapter||0),node:Math.max(0,+S.adv.node||0),nodeType:S.adv.nodes?.[+S.adv.node||0]?.type||null,gymLeader:S.adv.nodes?.[+S.adv.node||0]?.gym?.leader||null,battleKind:S.adv.battle?.kind||null,activity:S.adv.event?'event':S.adv.zone?'zone':S.adv.tower?'tower':S.adv.league?'league':null,pending:!!S.adv.pending,badges:Array.isArray(S.adv.badges)?S.adv.badges.slice():Object.keys(S.adv.badges||{}).filter(k=>S.adv.badges[k]),paid:Object.keys(S.adv.paidLeaders||{}).filter(k=>S.adv.paidLeaders[k]),
      ...(client640?{legend881:legendFlags881(S)}:{}),doors445:doorFlags445(S.zoneDoors)}:null,
    training:S.adv?{speed:+S.adv.speed||1,paused:!!S.adv.paused,loops:Array.isArray(S.adv.loops)?S.adv.loops.map(String).slice(0,100):(S.adv.repeat?[String(S.adv.chapter)]:[]),runs:Math.max(0,+S.adv.runs||0),autoSwitch:S.autoSwitch!==false}:null,
    pace:S.stats&&+S.stats.playMs>0&&(+S.stats.battles>0||+S.stats.wins>0)?{b:+S.stats.battles||+S.stats.wins,ms:+S.stats.playMs}:null,
    league89:{link:S.link?.to||null,active:S.adv?.league?.reg||null,tiers:Object.fromEntries(['kanto','johto','hoenn','sinnoh','unova','kalos'].map(k=>[k,+S.eliteLeague?.[k]?.t||0]))},
    rst:wildProgress(S),
    ...zoneCopies507(S),
    ...(client640?{elite876:eliteReceipts876(S)}:{}),
    zoneRoad:zone&&Array.isArray(S.road)&&S.road.length?S.road.slice(0,6):null,
    zoneTeam218:zone?.id&&!zone.riddle?(S.road?.length?S.road:S.eventTeams?.['zone:'+zone.id]?.length?S.eventTeams['zone:'+zone.id]:S.team||[]).filter(u=>!zone.again||!String(u).startsWith('f:')).slice(0,6).map(String):[],
    worldLive:!!S.wb?.live,
    raidDaily:{day:todayDay,draw:S.dayDraw?.reg?{day:S.dayDraw.day,reg:S.dayDraw.reg,regs:Array.isArray(S.dayDraw.regs)?S.dayDraw.regs.slice(0,6):[],rerolled:S.dayDraw.rerolled}:null,
      reroll:S.raids?.reroll?.to?{day:S.raids.reroll.day,from:S.raids.reroll.from,to:S.raids.reroll.to}:null,open:!!S.raids?.ignoreLock,done:REGS566.filter(k=>S.raids?.done?.[k+'|'+todayDay])},
    wbUsed:Object.keys(S.wb?.used||{}).filter(uid=>S.wb.used[uid]),
    eventTeams:S.eventTeams&&typeof S.eventTeams==='object'?Object.fromEntries(Object.entries(S.eventTeams).filter(([k,v])=>/^(league:[a-z]+|zone:\d+|under:\d+|raid:[a-z]+|wb|bloc|candy)$/.test(k)&&Array.isArray(v)).map(([k,v])=>[k,v.slice(0,k.startsWith('under:')?3:10)])): {},
    legTries:Object.fromEntries(Object.entries(S.legTries||{}).filter(([k,v])=>/^\d+$/.test(k)&&Number.isFinite(+v)&&+v>=0&&!(+k===493&&world736?.n&&world736.n!==S.wb?.tryEd)).map(([k,v])=>[k,Math.floor(+v)])),
    ...(S.megaRaid?.pick&&/^\d{4}-\d\d-\d\d$/.test(S.megaRaid.pick.w)&&G.PCP.megaIds417.includes(S.megaRaid.pick.id)?
      {megaPick640:{w:S.megaRaid.pick.w,id:S.megaRaid.pick.id}}:{}),
    badges:S.adv&&S.adv.badges?Object.keys(S.adv.badges).length:null,cur,elite:(S.elite&&typeof S.elite==='object')?Object.fromEntries(Object.entries(S.elite).filter(([k,v])=>v&&typeof v==='object').map(([k,v])=>[k,{...(client640&&isGod736(k)&&Number.isSafeInteger(v.ed)?{ed:v.ed}:{}),mcCaught:!!v.mc?.caught||v.got?.[1]==='capture',...(v.mc?{mcTries:Math.max(0,Math.floor(+v.mc.tries||0))}:{}),t:Math.max(0,Math.min(5,+((v.r&&typeof v.r==='object')?v.r.t:v.t)||0)),cx:v.cx&&typeof v.cx==='object'?{...(client640&&isGod736(k)&&Number.isSafeInteger(v.cx.ed)?{ed:v.cx.ed}:{}),tries:Math.max(0,Math.floor(+v.cx.tries||0)),won:!!v.cx.won,caught:!!v.cx.caught}:null}])):null,bloc:S.bloc&&typeof S.bloc==='object'?{runs:S.bloc.runs??null,ignoreLock:!!S.bloc.ignoreLock,played:typeof S.bloc.played==='string'?S.bloc.played:null,best:Number.isFinite(+S.bloc.best)?+S.bloc.best:null,last:S.bloc.last&&typeof S.bloc.last==='object'?{day:S.bloc.last.day||null,boss:+S.bloc.last.boss||null,taste:S.bloc.last.taste||null,step:+S.bloc.last.step||0,
      at:validTime435(S.bloc.last.at),team:Array.isArray(S.bloc.last.team)&&S.bloc.last.team.length>0&&S.bloc.last.team.length<=10?S.bloc.last.team.slice():null}:null}:null,candy:S.candy&&typeof S.candy==='object'?{runs:S.candy.runs??null,ignoreLock:!!S.candy.ignoreLock,played:typeof S.candy.played==='string'?S.candy.played:null,best:+S.candy.best||0,run:S.candy.run?{at:+S.candy.run.at||0,got:S.candy.run.got?Object.fromEntries(['exp-candy-xl','exp-candy-big','rare-candy'].map(k=>[k,Math.max(0,+S.candy.run.got[k]||0)])):null,from:+S.candy.run.from||1,day:S.candy.run.day||null,type:S.candy.run.type||null,floor:+S.candy.run.floor||0,ms:Math.max(0,Math.round(+S.candy.run.ms||0)),mons:(S.candy.run.mons||[]).map(m=>m.src).filter(x=>x!=null)}:null,last:S.candy.last&&typeof S.candy.last==='object'?{at:+S.candy.last.at||0,day:S.candy.last.day||null,type:S.candy.last.type||null,floor:+S.candy.last.floor||0,from:+S.candy.last.from||1,ms:Math.max(0,Math.round(+S.candy.last.ms||0)),got:S.candy.last.got&&typeof S.candy.last.got==='object'?Object.fromEntries(['exp-candy-xl','exp-candy-big','rare-candy'].map(k=>[k,+S.candy.last.got[k]||0])):null,team:Array.isArray(S.candy.last.team)?S.candy.last.team.map(String):[]}:null}:null,tower:S.tower&&typeof S.tower==='object'?{paid:Object.fromEntries(Object.entries(S.tower.paid||{}).filter(([key])=>/^\d{4}-\d{2}-\d{2}$/.test(key)).sort().slice(-2)),top:Math.max(0,Math.floor(+S.tower.top||0)),bestFloor:S.tower.best&&S.tower.best.week?Math.max(0,Math.floor(+S.tower.best.floor||0)):0,bestMs:S.tower.best&&Number.isFinite(+S.tower.best.ms)?Math.round(+S.tower.best.ms):null,bestWeek:S.tower.best&&S.tower.best.week||null,history:(S.tower.run?.log||S.tower.queue?.log||[]).filter(x=>Number.isInteger(x?.f)).slice(-50).map(x=>({floor:x.f,ko:x.ko?.length||0,injured:x.hp?.length||0})),bp:Math.max(0,Math.floor(+S.tower.bp||0)),runFloor:S.tower.run?Math.max(0,Math.floor(+S.tower.run.floor||0)):0,...(S.tower.run&&/^\d{4}-\d{2}-\d{2}$/.test(S.tower.run.week||'')?{runWeek:S.tower.run.week}:{})}:null,casino:S.casino&&typeof S.casino==='object'?{meter160:{in:S.stats?.coinIn||0,out:S.stats?.coinOut||0,battles},ledger:csLedger(S.casino.sess?.pachi,S.casino),
      coins:slotCount481(S.items?.coin??0),sq:slotCounts484(S.casino.n),
      free:slotCount481(S.casino.free??0),bonus:slotCount481(S.casino.bonus??0),
      slotN:S.casino.n&&typeof S.casino.n==='object'&&('spins' in S.casino.n||'spent' in S.casino.n||'won' in S.casino.n)?
        {spins:slotCount481(S.casino.n.spins),spent:slotCount481(S.casino.n.spent),won:slotCount481(S.casino.n.won)}:null,
      mid:slotCount481(S.casino.sess?.pachi?.mid??0),shotN:slotCount481(S.casino.shotN??0),mys:slotCount481(S.casino.n?.mys??0),
      ...pachiState486(S.casino),paid:slotCount481(S.casino.n?.paid??0),paidBalls:slotCount481(S.casino.n?.balls??0),gauge:Math.max(0,Math.floor(+S.casino.gauge||0)),stage:Math.max(0,Math.floor(+S.casino.stage||0)),got:Array.isArray(S.casino.got)?S.casino.got.slice(0,10):null,zFrom:S.casino.zFrom!=null?+S.casino.zFrom:null,mFrom:S.casino.mFrom!=null?+S.casino.mFrom:null,kFrom:S.casino.kFrom!=null?+S.casino.kFrom:null,push:{played:S.casino.n?.push?.coins??0,paid:S.casino.n?.push?.paid??0,won:S.casino.n?.push?.won??0,k:Math.max(0,Math.floor(+S.casino.push?.k||0)),mc:Math.max(0,Math.floor(+S.casino.push?.mc||0)),gg:Math.max(0,Math.floor(+S.casino.push?.tb?.gg||0)),...pushTable426(S.casino.push?.tb),alakaziteNormal:ownCnt(mega,'alakazite',false)>0,alakaziteShiny:ownCnt(mega,'alakazite',true)>0,alakaziteDone:!!(ownCnt(mega,'alakazite',false)>0&&ownCnt(mega,'alakazite',true)>0)}}:null,trainer:S.trainer&&S.trainer.name||null,seed:(S.trainer&&(S.trainer.since!=null||S.trainer.id!=null))?{since:S.trainer.since??'',id:S.trainer.id??''}:null};
}
function readLocalSave(){const s=localStorage.getItem(SAVE_KEY);if(!s)return null;return slim(JSON.parse(s),{device:navigator.userAgent.slice(0,60)})}
// 游戏 fixedRoll 算法。seed（since/id）仅在本地用于固定随机进度计算，绝不进公开仓库。
function mkRoll(K,since,id){const seed=`${since??''}:${id??''}`;const prefixes=new Map(),imul=Math.imul;
  // fixedRoll is a deterministic hash, not a geometric random draw. Preserve
  // every exact roll while hashing the unchanged seed and tag only once.
  const fn=(f,n,i=0)=>{let p=prefixes.get(f);if(!p){let y=1779033703^(K[0]<<16|K[1]),l=3144134277^(K[2]<<16|K[3]);const prefix=`${seed}|${f}|`;
      for(let j=0;j<prefix.length;j++){const c=prefix.charCodeAt(j);y=imul(y^c,2654435761);l=imul(l^c,1597334677)}p=[y,l];prefixes.set(f,p)}
    let ye,la;
    // Consecutive counters share all decimal digits except the last one.
    // Cache the two partial hashes per stream, then append digit, | and slot.
    if(n>=0&&(n|0)===n&&i>=0&&i<=9&&(i|0)===i){
      const tens=(n/10)|0;
      if(p[2]!==tens){
        const hundreds=(tens/10)|0;
        if(p[5]!==hundreds){
          ye=p[0];la=p[1];
          if(hundreds){
            const digits=String(hundreds);
            for(let j=0;j<digits.length;j++){const c=digits.charCodeAt(j);ye=imul(ye^c,2654435761);la=imul(la^c,1597334677)}
          }
          p[5]=hundreds;p[6]=ye;p[7]=la;
        }
        const d=48+tens-hundreds*10;
        ye=tens?imul(p[6]^d,2654435761):p[6];
        la=tens?imul(p[7]^d,1597334677):p[7];
        p[2]=tens;p[3]=ye;p[4]=la;
      }
      const digit=48+n-tens*10;
      ye=imul(p[3]^digit,2654435761);la=imul(p[4]^digit,1597334677);
      ye=imul(ye^124,2654435761);la=imul(la^124,1597334677);
      ye=imul(ye^(48+i),2654435761);la=imul(la^(48+i),1597334677);
    }else{
      ye=p[0];la=p[1];const suffix=`${n}|${i}`;
      for(let j=0;j<suffix.length;j++){const c=suffix.charCodeAt(j);ye=imul(ye^c,2654435761);la=imul(la^c,1597334677)}
    }
    ye=imul(ye^ye>>>16,2246822507)^imul(la^la>>>13,3266489909);la=imul(la^la>>>16,2246822507)^imul(ye^ye>>>13,3266489909);return (4294967296*(2097151&la)+(ye>>>0))/9007199254740992};
  fn._seedTag=K.join(',')+'|'+seed;return fn;}

function ownCnt(mega,g,sh){const v=((mega||{})[sh?'s':'g']||{})[g];return Array.isArray(v)?(+v[0]||0)+(+v[1]||0):(+v||0)}
// Game 0.6.252: consecutive qualifying misses, shared by a drop group.
function wildGemDry(mega,tag,gems,n){
  if(Object.prototype.hasOwnProperty.call(mega?.nd||{},tag))return Math.max(0,Math.floor(+mega.nd[tag]||0));
  return gems.some(g=>ownCnt(mega,g,false)||ownCnt(mega,g,true))?0:Math.max(0,Math.floor(+n||0));
}
function wildGemChance(rate,dry){
  if(!(rate>0))return 0;
  const start=rate===.01?100:rate===.015?75:rate===.03?50:Math.round(1.5/rate);
  return Math.min(1,rate+Math.max(0,dry+2-start)*.005);
}
const wildGemStatsMemo=new Map();
function wildGemStats(rate,dry){
  if(!(rate>0))return null;
  dry=Math.max(0,Math.floor(+dry||0));
  const chance=wildGemChance(rate,dry);
  if(chance===1)return {dry,chance,mean:1,q90:1,guarantee:1};
  const key=rate+'|'+dry;
  if(wildGemStatsMemo.has(key))return wildGemStatsMemo.get(key);
  let survive=1,mean=0,q90=0,guarantee=0;
  for(let i=0;i<50000;i++){
    const p=wildGemChance(rate,dry+i);
    mean+=survive;survive*=1-p;
    if(!q90&&survive<=.1)q90=i+1;
    if(p===1){guarantee=i+1;break}
  }
  const result={dry,chance,mean,q90,guarantee};
  if(wildGemStatsMemo.size>=1024)wildGemStatsMemo.clear();
  wildGemStatsMemo.set(key,result);return result;
}
function predictGem(R,prefix,tag,gems,rate,n,mega,shinyFirst,slotShiny,maxHits=2){
  if(!R||!(rate>0))return null;const open=gems.filter(g=>!(ownCnt(mega,g,false)&&ownCnt(mega,g,true)));if(!open.length)return null;
  const hits=[];const simG=new Set(open.filter(g=>ownCnt(mega,g,false))),simS=new Set(open.filter(g=>ownCnt(mega,g,true)));
  const own=(g,sh)=>(sh?simS:simG).has(g);
  let dry=wildGemDry(mega,tag,gems,n);const initialDry=dry;
  let pool=open;const stream=prefix+tag;
  for(let k=n;k<n+50000&&hits.length<maxHits&&pool.length;k++){
    if(R(stream,k,0)>=wildGemChance(rate,dry)){dry++;continue}
    dry=0;
    const g=pool[Math.min(pool.length-1,Math.floor(R(prefix+tag,k,1)*pool.length))];
    const sh=own(g,false)?true:own(g,true)?false:R(prefix+tag,k,slotShiny)<shinyFirst;
    hits.push({left:k-n+1,at:k,g,sh});
    if(sh)simS.add(g);else simG.add(g);if(own(g,false)&&own(g,true))pool=pool.filter(x=>x!==g);
  }
  return hits.length?{n,dry:initialDry,hits,next:hits[0],after:hits[1]||null}:null}
function spotChance(rate,dry){return Math.min(1,rate+Math.max(0,dry+2-35)*.005)}
// Expected additional failed checks from a given dry streak. Once a check is
// certain the tail is zero. The recurrence uses only the public chance curve.
let spotBase2111,spotTail2111;
function spotForecast2111(L,key,S,check,snap,ci){
  const gap=L.spotGap,base=L.spotRate,m=S.mega||{},last=m.qb?.[key],count=S.stats?.battles??S.battles;
  const dry=m.qd?.[key]??(ownCnt(m,key,false)||ownCnt(m,key,true)?0:m.q?.[key]??0);
  if(check.waiting)return {progress:100,title:check.text,brief:'去拾取',battles:0};
  if(!Number.isSafeInteger(dry)||dry<0||!(base>0&&base<=1)||!Number.isSafeInteger(gap)||gap<1||
     last!=null&&(!Number.isSafeInteger(last)||last<0||!Number.isSafeInteger(count)||count<last))
    return {title:'等待战斗计数同步',brief:'同步中'};
  if(base!==spotBase2111){
    const t=[];
    let i=0;
    while(spotChance(base,i)<1)i++;
    t[i]=0;
    while(i>0){i--;t[i]=(1-spotChance(base,i))*(1+t[i+1])}
    spotBase2111=base;spotTail2111=t;
  }
  // The first roll on a new map is free. After a miss we only owe the
  // unfinished part of this interval, plus a full interval per future miss.
  const tail=spotTail2111[dry]??0,remaining=check.left+gap*tail;
  // Interpolate between the two adjacent estimated completion fractions.
  // A failed re-entry lands exactly on the next boundary, never back at 0.
  const before=Math.max(0,dry-1),start=before/(before+1+tail);
  const end=tail===0?1:dry/(dry+1+(spotTail2111[dry+1]??0));
  const fraction=last==null?start:start*check.left/gap+end*(gap-check.left)/gap;
  const progress=Math.min(99.9,Math.floor(1000*fraction+1e-9)/10);
  const battles=Math.ceil(remaining),rate=spotChance(base,dry);
  const cycle=snap?.spotPace2111?.[key],at=snap?.readAt||Date.now();
  const observed=cycle&&cycle.gap===gap&&at>=cycle.at&&at-cycle.at<1800000&&cycle.last===last;
  const recent=observed?cycle.ms:G.PCP.stoneSpeed175(snap,L,ci);
  const avg=S.stats?.playMs/count||S.pace?.ms/S.pace?.b;
  const ms=recent||(avg>=400&&avg<600000?avg:0);
  const seconds=Math.ceil(remaining*ms/1000),minutes=Math.floor(seconds/60);
  const duration=minutes>=60?Math.floor(minutes/60)+'小时'+minutes%60+'分':
    minutes?minutes+'分'+seconds%60+'秒':seconds+'秒';
  const brief=!battles?'进图查看':ms?'约'+(minutes>0&&minutes<60?Math.ceil(seconds/60)+'分':duration):'约'+battles+'场';
  const title=!battles?'现在可进图查看':ms?'预计还需 '+duration:'预计还需约 '+battles+' 场 · 测速中';
  const detail=(ms&&battles?'约 '+battles+' 场 · '+(observed?'含重进':recent?'近期战速':'历史均速')+' · ':'')+
    '下次 '+(+(rate*100).toFixed(2))+'%';
  return {progress,battles,remaining,rate,dry,seconds,brief,title,detail,observed:!!observed};
}
function raidChance(rate,dry,sh,fixed){
  if(fixed)return Number.isFinite(rate)&&rate>=0?Math.min(1,rate):NaN;
  if(!Number.isFinite(rate)||rate<0||!Number.isSafeInteger(dry)||dry<0)return NaN;
  return Math.min(1,rate+Math.max(0,dry+2-(sh?10:30))*(sh?.01:.005));
}
function predictSpot(R,gem,rate,n,mega,shinyFirst){
  if(!R||Object.hasOwn(mega?.wait||{},gem)||mega?.spot?.key===gem)return null;
  const hits=[];let hasN=ownCnt(mega,gem,false)>0,hasS=ownCnt(mega,gem,true)>0;
  if(hasN&&hasS)return null;
  let dry=mega?.qd?.[gem]??(hasN||hasS?0:n);
  for(let k=n;k<n+50000&&!(hasN&&hasS);k++){
    if(R('spot:'+gem,k,0)>=spotChance(rate,dry)){dry++;continue}
    dry=0;
    const sh=hasN?true:hasS?false:R('spot:'+gem,k,1)<shinyFirst;
    hits.push({left:k-n+1,at:k,g:gem,sh});
    if(sh)hasS=true;else hasN=true;
  }
  return hits.length?{n,hits,next:hits[0],after:hits[1]||null}:null}
function predictRaid(R,key,n,gemRate,shinyRate,mega,forcedShiny,fixed=false){
  if(!R||!key||!Number.isSafeInteger(n)||n<0||n>Number.MAX_SAFE_INTEGER-50000||!Number.isFinite(gemRate)||gemRate<0||gemRate>1||!Number.isFinite(shinyRate)||shinyRate<0||shinyRate>1)return null;
  if(mega!=null&&(typeof mega!=='object'||Array.isArray(mega)))return null;
  const counters=mega?.dry?.[key];
  if(counters!=null&&(typeof counters!=='object'||Array.isArray(counters)||['n','s'].some(c=>counters[c]!=null&&(!Number.isSafeInteger(counters[c])||counters[c]<0))))return null;
  const hasN=ownCnt(mega,key,false)>0,hasS=ownCnt(mega,key,true)>0;
  let stone=null,nextN=null,nextS=null,shinyBoss=null;
  let normal=hasN,shiny=hasS;
  const dry={n:counters?.n??n,s:counters?.s??Math.floor(n*shinyRate)};
  for(let k=n;k<n+50000;k++){
    const sh=!!forcedShiny||normal||R('mraid:'+key,k,0)<shinyRate;
    if(sh&&!shinyBoss)shinyBoss={left:k-n+1,at:k};
    if((normal||forcedShiny)&&shiny&&shinyBoss)break;
    if(sh?shiny:normal)continue;
    const col=sh?'s':'n';
    const chance=raidChance(gemRate,dry[col],sh,fixed);
    if(!Number.isFinite(chance))return null;
    if(R('mraid:'+key,k,1)>=chance){dry[col]++;continue}
    const hit={left:k-n+1,at:k,g:key,sh};
    if(!stone)stone=hit;
    if(sh){nextS=hit;shiny=true}else{nextN=hit;normal=true}
  }
  return {n,stone,nextN,nextS,shinyBoss,hasN,hasS}}

// 野生异色 / 出怪：只在本机用训练家编号算；不进同步白名单
// Wild odds use the complete regional dex, including lost entries and
// non-Mega variants. The smaller shiny-stat list stays in calc.js.
function wildRegistered(species,snap){
  const have=new Set(snap.dexCaught||[]);
  for(const id of snap.dexLost||[])have.add(id);
  for(const [id,base] of species?.forms||[]){
    // 0.6.251: all Unown letters contribute to Johto completion.
    // Keep exact forms distinct in the encounter and trade queues.
    if(have.has(id)&&(!species.sp?.[id]?.m||base===710||base===711||base===720))have.add(base);
  }
  return have;
}
function hasUnown164(registered){
  for(let id=20101;id<=20127;id++)if(registered.has(id))return true;
  return false;
}
function wildRegionDone(region,registered){
  if(!region)return false;
  if(Number.isInteger(region.lo)&&Number.isInteger(region.hi)&&region.lo<=region.hi){
    for(let id=region.lo;id<=region.hi;id++)if(!registered.has(id)){
      if(id===201&&hasUnown164(registered))continue;
      return false;
    }
    return true;
  }
  return !!region.ids?.length&&region.ids.every(id=>registered.has(+id)||+id===201&&hasUnown164(registered));
}
function wildShinyBuff(s,now=Date.now()){
  const b=s?.buffs?.shiny;
  return b?.key==='starf-berry'&&+b.until>now&&!(b.side==='from'&&(s.linkSide||s.link?.side)==='to')?2:1;
}
function wildRate(base,regDone,buffShiny){return Math.min(1,(+base||0)*(regDone?2:1)*(buffShiny||1))}
function wildActivePool(pool,phase,weather){const out=[];for(const r of pool||[]){const w=r.when;if(!w||!w.length){out.push(r);continue}
  const times=w.filter(x=>x==='day'||x==='night'||x==='morning');const ws=w.filter(x=>x!=='day'&&x!=='night'&&x!=='morning');
  const tok=(!times.length)||times.includes(phase);
  const wok=(!ws.length)||(weather&&ws.includes(weather));if(tok&&wok)out.push(r)}return out.length?out:pool||[]}
// 0.2.9.18：按游戏基础出怪表（源码 we()）取当前时段/天气的池子。route.pools/route.cb 为各时段天气组合；没有时退回旧 pool。
// 0.4.24：游戏里这些也会按日期换池子：合众四季（DAYTIME.season：本地日期每 3 天轮换 春夏秋冬）、
// 卡洛斯友好狩猎区（SAFARI_DAYS：巴黎日期轮换属性）、每日出现点（DAILY_SPOTS：丑丑鱼、神奥甜甜蜜树，源码 u() 原样移植）。
// data/wild.json 由真游戏引擎逐一强制导出每种组合（route.cbs），这里按时间选对应那一组。
const rotomRoutes=[
  {id:479,chapter:49,climate:[],key:'rotom-tv',route:'Vieux Château',place:'森之洋馆',phase:'night',hint:'夜间'},
  {id:47901,chapter:65,climate:['ash','sun'],key:'rotom-heat',route:'Route 227',place:'227号道路',skies:['sun','ash'],hint:'大晴天或火山灰',band:[94,95]},
  {id:47902,chapter:52,climate:['sun','rain','storm'],key:'rotom-wash',route:'Route 213',place:'213号道路',skies:['rain','storm'],hint:'雨或雷暴'},
  {id:47903,chapter:55,climate:['blizzard','snow'],key:'rotom-frost',route:'Route 217',place:'217号道路',phase:'night',skies:['blizzard'],hint:'夜间暴风雪',band:[49,50]},
  {id:47904,chapter:49,climate:['storm','rain','sun'],key:'rotom-fan',route:'Les Éoliennes',place:'山谷发电厂',skies:['storm'],hint:'雷暴',band:[18,19]},
  {id:47905,chapter:52,climate:['rain','sun','storm'],key:'rotom-mow',route:'Jardin Trophée',place:'自豪的后院',phase:'day',hint:'非夜间'}
];
const oneTimeLoot555=['adamant-orb','lustrous-orb','gracidea','light-stone','dark-stone','reveal-glass','egg:490','egg:490:shiny','deep-sea-tooth','prism-scale','deep-sea-scale','whipped-dream','sachet'];
const questById=new Map(rotomRoutes.map(rule=>[rule.id,rule.key]).concat([[442,'spiritomb'],[636,'egg:636'],[610,'axew-nest'],[611,'axew-nest']]));
function wildGifts(gifts){return Object.fromEntries([...questById.values(),'silph-scope','devon-scope',...oneTimeLoot555].filter(key=>gifts?.[key]).map(key=>[key,true]))}
function rotomActive(rule,phase,weather){
  return (!rule.phase||rule.phase===(phase==='morning'?'day':phase))&&(!rule.skies||rule.skies.includes(weather));
}
let WMETA=null,wildQuests=null;
function setWildMeta(W,gifts){
  WMETA=W||null;
  wildQuests=gifts?wildGifts(gifts):null;
}
function questPool(rows,route,phase,weather,reg,wildQuests){
  if(!wildQuests||!['sinnoh','unova','kalos'].includes(reg))return rows;
  const eligible=rows.filter(([id])=>!questById.has(+id)||wildQuests[questById.get(+id)]);
  const rule=reg==='sinnoh'&&rotomRoutes.find(entry=>entry.route===route.nm);
  if(rule?.band&&wildQuests[rule.key]&&rotomActive(rule,phase,weather)&&!eligible.some(([id])=>+id===rule.id)){
    eligible.push([rule.id,5,...rule.band]);
    eligible.sort((left,right)=>left[0]-right[0]);
  }
  return eligible;
}
const wDayLocal=t=>{const d=new Date(t);return Math.floor(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/864e5)};
// Paris day boundaries fall on whole UTC hours, including DST transitions.
let wParisFmt=null,parisHour=null,parisFields;
function parisParts(time){
  const hour=Math.floor(+time/3600000);
  if(hour===parisHour)return parisFields;
  wParisFmt=wParisFmt||new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Paris',year:'numeric',month:'2-digit',day:'2-digit'});
  const fields=Object.fromEntries(wParisFmt.formatToParts(new Date(time)).map(part=>[part.type,part.value]));
  if(Number.isFinite(hour)){parisHour=hour;parisFields=fields}
  return fields;
}
const wDayParis=t=>{try{const p=parisParts(t);return Date.UTC(+p.year,p.month-1,+p.day)/864e5}catch(_){return wDayLocal(t)}};
function ugDate(time=Date.now()){
  try{const {year,month,day}=parisParts(time);return `${year}-${month}-${day}`}catch(_){return null}
}
// Local storage keeps labels. Worker requests use only mode and priorityGroups633().
function normalizePriorityFriends633(raw){
  const groups=[],labels={};
  for(const value of Array.isArray(raw?.groups)?raw.groups:[]){
    const group=typeof value==='string'?value.trim():'';
    if(!group||groups.includes(group))continue;
    groups.push(group);
    const label=Object.hasOwn(raw?.labels||{},group)?raw.labels[group]:null;
    if(typeof label==='string'&&label.trim())
      Object.defineProperty(labels,group,{value:label.trim().slice(0,24),enumerable:true,writable:true,configurable:true});
    if(groups.length===12)break;
  }
  return {mode:raw?.mode==='only'?'only':'prefer',groups,labels};
}
function priorityGroups633(raw){
  return normalizePriorityFriends633({groups:raw?.groups}).groups.filter(g=>/^[a-z0-9]{1,14}$/i.test(g)).sort();
}
function inputHash(text){
  let first=0x811c9dc5,second=0x9e3779b1;
  for(let index=0;index<text.length;index++){
    const code=text.charCodeAt(index);
    first=Math.imul(first^code,16777619);second=Math.imul(second+code,2246822519);second^=second>>>13;
  }
  return (first>>>0).toString(36)+(second>>>0).toString(36);
}
// Only the last league chapter matters, not the chapter being replayed.
// Immutable save snapshots. XP, money and battle counters do not alter the
// event roster. Capture dates and trade origins affect legacy shiny bonuses.
const eventInputs=new WeakMap();
function candyStamp150(snap,team){
  if(!snap?.mons||!team?.length||!ugOwner(snap))return null;
  const by=G.PCF?.byUid681?.(snap)||new Map(snap.mons.map(m=>[String(m.u),m]));
  const members=team.map(u=>by.get(String(u)));
  if(members.some(m=>!m||m.link89||String(m.u).startsWith('f:')||m.w&&m.w!=='box'&&m.w!=='team')||
     team.length!==6||new Set(team.map(String)).size!==6||G.PCF?.legal&&!G.PCF.legal(members))return null;
  return inputHash(JSON.stringify(['pool166',ugOwner(snap),ugDate(),ugDexLimit(snap.story),snap.dexShiny,
    ...(snap.client640?['640',godStamp422(snap.god736)]:[]),
    members.map(x=>[x.u,x.i,x.l,x.r,!!x.s,battleTaste403(x.taste),x.b])]));
}
function candyRecent150(snap,row){
  return !!(row?.res?.stamp150&&Date.now()>=row.at&&Date.now()-row.at<3600000&&row.res.stamp150===candyStamp150(snap,row.res.team));
}
// Chrome extension storage sorts object properties. A message or a fresh snapshot may
// have a different insertion order. Use the five effective taste stats, not feed counters.
function battleTaste403(t){
  if(!t)return null;
  const u=t.up||{};return [t.h,u.atk||0,u.def||0,u.spa||0,u.spd||0,u.spe||0];
}
let raidDate494,raidTuesday494;
function tuesday494(day){
  if(day!==raidDate494){
    raidDate494=day;
    raidTuesday494=new Date(day+'T12:00Z').getUTCDay()===2;
  }
  return raidTuesday494;
}
function raidSignature494(s,day,row){
  const id=s.program8?.day===day&&(s.client640?G.PCP.megaEvent417(s.program8,day,s)?.id:s.program8.mega);
  if(!id)return 'free';
  const team=s.eventTeams?.['zone:'+id];
  if(!Array.isArray(team)||!team.length||team.length>6)return 'free';
  const live=raidPriority105(s,day);
  if(!live.active)return 'free';
  const prev=row.guard;
  if(prev&&prev.day===day&&prev.id===id&&prev.stage===live.stage&&prev.release===s.release106&&
     prev.team.length===team.length&&prev.team.every((u,i)=>u===team[i]))return prev.value;
  const guard=raidGuard106(s,day);
  const value=guard.held.length?inputHash(guard.token):'free';
  row.guard={day,id,stage:live.stage,release:s.release106,team:Array.from(team),value};
  return value;
}
function candyInput495(s,team,links){
  return inputHash(JSON.stringify([true,s.buddy,ugDexLimit(s.story),team,s.candy?.run?.mons,s.story?.unlocked,s.story?.badges,
    s.candy?.runs,s.candy?.last?.day,s.candy?.last?.team,s.candy?.last?.floor,s.candy?.last?.type,s.candy?.played,links]));
}
// quickBox693 survives only a verified XP-only worker patch. Keep just the
// shared roster digest here. Reservations, attempts and the chosen team
// belong to each snapshot, not to the underlying box.
const eventBoxes739=new WeakMap();
function eventSignature(snap,kind,selected,day=ugDate()){
  if(!snap?.mons)return '';
  let row=eventInputs.get(snap);
  if(!row||row.mons!==snap.mons||row.owner!==snap.seed?.id||row.since!==snap.seed?.since){
    const box=quickBox693(snap.mons),head=[snap.seed?.since,snap.seed?.id,snap.dexShiny,snap.dexCaught];
    const header=JSON.stringify(head);
    let memo=eventBoxes739.get(box);
    if(!memo||memo.header!==header||memo.length!==snap.mons.length){
      const links=[];
      const members=snap.mons.map(m=>{
        if(m.link89)links.push(m.u);
        return [m.u,m.i,m.l,m.r,!!m.s,battleTaste403(m.taste),m.b,m.w||'box',!!m.link89,m.s?m.c:null,m.s?m.o:null];
      });
      memo={header,length:members.length,links,base:inputHash(JSON.stringify([...head,members]))};
      if(box)eventBoxes739.set(box,memo);
    }
    const {base,links}=memo;
    row={mons:snap.mons,owner:snap.seed?.id,since:snap.seed?.since,links,prefix:base+'|replay412.cf846|',base};
    eventInputs.set(snap,row);
  }
  // Day files and save-independent release tokens can change in place.
  // Keep the large roster hash, but always check the live reservation.
  if(kind==='bloc')row.bloc=row.base+'|bloc846|'+(snap.bloc?.played||'')+'|'+(snap.bloc?.runs??'');
  if(kind==='candy'&&selected===undefined){
    const team=snap.eventTeams?.candy;
    row.candy=row.prefix+candyInput495(snap,team,row.links);
  }
  let value=kind==='candy'&&selected!==undefined?row.prefix+candyInput495(snap,selected,row.links):row[kind];
  if(value&&snap.client640)value+='|640:'+(godStamp422(snap.god736)??0);
  if(kind==='candy'&&tuesday494(day))return day+':432:'+value+'|raid494:'+raidSignature494(snap,day,row);
  return value&&day+':432:'+value;
}
// The native editor saves one slot at a time. Only the entire ordered winner
// can reuse the proof from before the edit. All other inputs stay in the key.
function savedCandy495(s,team){
  const current=s?.eventTeams?.candy;
  if(!Array.isArray(current)||current.length!==6||!Array.isArray(team)||team.length!==6||s.candy?.run)return false;
  for(let i=0;i<6;i++)if(team[i]==null||current[i]==null||String(current[i])!==String(team[i]))return false;
  return true;
}
// Never feed "what if" teams to the native picker. Accept only a verified current
// roster, for the same owner, event and attempt, still present in the game box.
function checkedTeam403(s,kind,arg,taste,p){
  if(!p||!s?.seed||!s.mons||s.lockOnly||!['bloc','candy'].includes(kind)||p.kind!==kind||
    p.day!==ugDate()||String(p.arg)!==String(arg)||!Number.isFinite(p.score)||!Array.isArray(p.team)||
    !Number.isFinite(p.at)||p.at>Date.now()+30000)return null;
  if(p.sig!==eventSignature(s,kind)&&!(kind==='candy'&&p.key414&&p.before495!==undefined&&
     savedCandy495(s,p.team)&&p.sig===eventSignature(s,kind,p.before495)))return null;
  const daily=G.PCP.eventDaily(s,kind);
  if(!daily.left||daily.used!==p.used||kind==='bloc'&&p.taste!==taste||kind==='candy'&&![12,32,256].includes(p.n))return null;
  const size=kind==='bloc'?10:6,by=kind==='candy'&&G.PCF?.byUid681?.(s)||new Map(s.mons.map(m=>[String(m.u),m]));
  const t=p.team.map(u=>by.get(String(u)));
  if(t.length!==size||t.some(m=>!m||m.link89||String(m.u).startsWith('f:')||m.w&&m.w!=='box'&&m.w!=='team'&&!(kind==='bloc'&&m.w==='candy')))return null;
  const rules=kind==='bloc'?G.PCB:G.PCF;
  if(!rules?.legal(t))return null;
  if(kind==='candy'){
    if(p.n===12||p.key414){
      const key=rules.replay404(s,t,p.day,arg,p.n)?.key;
      if(!key||key!==p.key414)return null;
      const result=rules.settle314(t,p,p.n);
      if(!result||result.avg!==p.score||result.lo!==p.lo||result.hi!==p.hi)return null;
    }
    const held=new Set((G.PCP.raidGuard106(s,p.day).held||[]).map(String));
    if(t.some(m=>held.has(String(m.u))))return null;
  }
  return {team:t.map(m=>m.u),evt:kind,at315:p.at,quick:false,trials314:p.n,
    floor:p.score,floors:p.key414?p.floors:undefined,lo:p.lo,hi:p.hi,step:kind==='bloc'&&G.PCB.ready?.()?G.PCB.stepName(p.lo,p.taste):null,
    got:p.got,rb:p.rb,rewards:p.pay,verified403:true,...(kind==='candy'&&p.graduation654?{graduation654:p.graduation654}:{}),...(kind==='candy'&&p.full?{full:p.full}:{}),...(kind==='candy'&&p.wall679?{wall679:p.wall679}:{})};
}
function ugDexLimit(story){
  if(!story||!Number.isInteger(story.unlocked))return null;
  for(const [end,badge,cap] of [[100,'Maître Kalos',721],[82,'Maître Unys',649],[64,'Maître Sinnoh',493],[47,'Maître Hoenn',386],[29,'Maître Johto',251]]){
    if(story.unlocked>end||story.badges?.includes(badge))return cap;
  }
  return 151;
}
// A bay may still be set to a different floor than the suggested trip.
// A dispatch can change between the preview and the save. Compare the
// ordered trio, combat stats, start floor and trainer before counting a run.
// Measurements stay in this game tab. Never infer wins or losses from time.
function fieldMeter123(){
  let owner,history=[],last=null,clock,phase,scope='',samples=Array.from({length:7},()=>[]);
  function persistHistory(){
    try{sessionStorage.setItem('pcp.collection123',JSON.stringify({owner,history}))}catch(_){return false}
  }
  function reset(){last=null;clock=null}
  function sample(s,day,now,foreground){
    delete s.collection123;delete s.cycles123;
    const key=ugOwner(s);
    if(!key||s.lockOnly||!foreground){reset();return}
    if(key!==owner){
      owner=key;reset();scope='';history=[];
      try{
        const raw=JSON.parse(sessionStorage.getItem('pcp.collection123'));
        if(raw?.owner===key&&Array.isArray(raw.history))history=raw.history.filter(x=>Number.isSafeInteger(x?.t)&&Number.isInteger(x.n)&&x.n>=0&&x.t<=now).slice(-32);
      }catch(_){history=[]}
    }
    if(!history.length||now-history.at(-1).t>=3600000||now<history.at(-1).t){
      history=history.filter(x=>x.t<=now&&now-x.t<86400000);
      history.push({t:now,n:new Set(s.dexShiny||[]).size});
      persistHistory();
    }
    const since=history[0],hours=(now-since.t)/3600000;
    if(hours>=6&&hours<=24){
      const gain=new Set(s.dexShiny||[]).size-since.n;
      if(gain>0)s.collection123={hours,gain};
    }
    const id=s.client640?G.PCP.megaEvent417(day,day?.day,s)?.id:day?.mega,team=s.eventTeams?.['zone:'+id];
    const ctx=JSON.stringify([owner,day?.day,id,team,s.training?.speed,s.training?.autoSwitch]);
    if(scope!==ctx){reset();scope=ctx;samples=Array.from({length:7},()=>[])}
    if(!id||team?.length!==6||day.day!==ugDate(now)||String(id)!==s.cur?.zone||s.training?.paused||
      !Number.isSafeInteger(s.battles)||!s.elite){reset()}
    else{
      const e=s.elite[id],stage=!e?.mcCaught?0:e.cx?.caught?7:1+(e.t||0);
      if(!last||now-last.t>15000||now<=last.t||s.battles<last.b||s.battles>last.b+1)clock=null;
      else if(s.battles===last.b+1){
        const seconds=Math.round((now-clock)/1000);
        if(clock!=null&&seconds>=3&&seconds<=300&&phase<=6){
          const bucket=samples[phase];bucket.push(seconds);if(bucket.length>15)bucket.shift();
        }
        clock=now;phase=stage;
      }
      last={t:now,b:s.battles};
    }
    if(samples.some(a=>a.length>=3))s.cycles123=samples.map(a=>a.length<3?null:[a.slice().sort((x,y)=>x-y)[a.length>>1],a.length]);
  }
  return {sample,reset};
}
// Only batch panel/storage writes. All game-side readers see every new save.
function panelGate123(){
  let key='',at=0;
  return (s,calc,file,now,quiet,windowMs=60000,deepIdle=false)=>{
    const r=s.rst;
    const cfg=s.capture505;
    // VX583: In unattended/overnight deep-idle (panel closed), ignore wild item drop churn
    // and extend storage.local write batching window (default 60s -> caller-supplied 300s).
    const next=calc&&JSON.stringify([calc,file,s.story?.chapter,s.story?.badges,s.story?.paid,
      s.linkSide,cfg?.on,cfg?.target,cfg?.shiny,cfg?.full,cfg?.open,cfg?.keep,cfg?.trades,cfg?.to,
      s.story?.pending,r?.why,r?.battleShiny,deepIdle?null:s.items,s.buffs,s.eggs,s.eggLaid,s.eggWait165,s.legTries]);
    const defer=!!(quiet&&next&&key===next&&now>=at&&now-at<windowMs&&
      !r?.battleShiny&&!r?.why&&!s.story?.activity&&!s.story?.pending&&!s.training?.paused);
    if(!defer){at=now;key=next}
    return defer;
  };
}
function ugOwner(s){
  return s?.seed?inputHash(JSON.stringify([s.seed.since,s.seed.id])):null;
}
// A worker reference is useful only when the two saves identify the same
// player. Compare the original fields, preserving zero and the value types.
function sameSaveOwner702(a,b){
  return !!(a&&b&&(a.id!=null&&a.id!==''||a.since!=null&&a.since!=='')&&
    (a.id??'')===(b.id??'')&&(a.since??'')===(b.since??''));
}
// Shared by the embedded panel, the background reader and the userscript.
// chrome.scripting serializes this function. Keep it free of module bindings.
// No FriendLend.total/offers/lock calls: they can initialise or mutate Game.S.fl.
function friendPage662(owner,kind,root=window){
  const offline={ok:false};
  try{
    if(!owner||root.navigator?.onLine===false||root.ONLINE===0)return offline;
    const game=root.Game,save=game?.S,trainer=save?.trainer,fr=root.Cloud?.friends;
    if(kind==='local'&&fr?.loaded===false)return {ok:false,status:'loading'};
    if(!trainer||!(trainer.since!=null&&trainer.since!==''||trainer.id!=null&&trainer.id!=='')||
       !fr?.loaded||!Array.isArray(fr.list)||!root.Cloud?.user&&!fr.isTest)return offline;
    // Same input and digest as ugOwner / inputHash, never copy identifiers out.
    function hash(text){
      let first=0x811c9dc5,second=0x9e3779b1;
      for(let index=0;index<text.length;index++){
        const code=text.charCodeAt(index);
        first=Math.imul(first^code,16777619);second=Math.imul(second+code,2246822519);second^=second>>>13;
      }
      return (first>>>0).toString(36)+(second>>>0).toString(36);
    }
    if(hash(JSON.stringify([trainer.since??'',trainer.id??'']))!==owner)return offline;
    const wait=fr.nextIn;
    const nextIn=Number.isFinite(wait)&&wait>=0&&wait<=10800000?Math.ceil(wait):null;
    const fl=save.fl,levels=Array.from(root.CONFIG?.FRIENDS?.LEVELS||[1,15,40,80],Number);
    const friends=[],cards=[],list=[],counts=new Map(),bonuses=[0,3,6,10,15];
    const fields=['atk','def','spa','spd','spe'];
    const used=fl?.used||{};
    let today746;
    if(kind==='directory'||kind==='cards'&&Object.keys(used).length){
      const now=typeof game.time==='function'?game.time():Date.now();
      const day=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Paris',year:'numeric',month:'2-digit',day:'2-digit'}).format(now);
      if(kind==='cards'&&fl?.day!==day)return offline;
      if(fl?.day===day&&fl.used&&typeof fl.used==='object'&&!Array.isArray(fl.used)){
        today746=day;
        for(const uid of Object.keys(used)){
          const from=uid.match(/^f:([^:\s]+):[^:\s]+$/)?.[1];
          if(from)counts.set(from,(counts.get(from)||0)+1);
        }
      }
    }
    for(const f of fr.list){
      if(f?.status!=='accepted'||f.uid==null||!String(f.uid))continue;
      const from=String(f.uid),fp=fl?.fp?.[from],input=f.fpIn;
      const points=pair=>f.since&&Array.isArray(pair)&&pair[1]===f.since&&Number.isFinite(+pair[0])?+pair[0]:0;
      const pts=Math.max(0,Math.floor((Number.isFinite(+f.pts)?+f.pts:0)+points(fp)+points(input)));
      const level=root.FriendGifts?.level?.(pts);
      const tier=Number.isInteger(level)&&level>=0&&level<=4?level:levels.filter(n=>pts>=n).length;
      if(tier>4)continue;
      const offered=Array.isArray(f.lend)?f.lend:[];
      const group=hash(from);
      if(kind==='directory'){
        friends.push({group,name:String(f.name||'').split('#')[0].slice(0,24),tier,pts,
          nextPts:Math.max(0,(levels[tier]??80)-pts),lendCount:offered.length,
          ...(today746&&f.since?{today746:{day:today746,used:Math.min(3,counts.get(from)||0),
            under:fl.under&&typeof fl.under==='object'&&!Array.isArray(fl.under)?!!fl.under[from]:null,
            raid:[0,1,false,true].includes(fl.raid)?!!fl.raid:null}}:{})});
        continue;
      }
      const lend=[];
      for(const o of offered){
        if(!o||o.u==null||!String(o.u)||!Number.isInteger(+o.id)||+o.id<1||
           !Number.isInteger(+o.level)||+o.level<1||+o.level>100)continue;
        const s=+!!o.shiny,rank=Number.isInteger(+o.rank)&&+o.rank>=0&&+o.rank<=5?+o.rank:0;
        const sb=s&&o.sb!=null&&Number.isFinite(+o.sb)&&+o.sb>=0?Math.min(20,Math.floor(+o.sb)):undefined;
        // This function is also serialized into the native page. Only copy the
        // five known battle fields, never arbitrary data from the offer.
        const taste=o.taste,up={};
        if(fields.includes(taste?.h)){
          for(const stat of fields)if(taste.up?.[stat]>0)up[stat]=+taste.up[stat];
        }
        const flavor=fields.includes(taste?.h)&&Object.keys(up).length<=2&&
          !up[taste.h]&&Object.values(up).every(n=>n<=25.000001)?{taste:{h:taste.h,up}}:{};
        if(kind==='local'){
          // Existing same-tab content script only. Never returned to a planner frame.
          lend.push({u:o.u,id:+o.id,level:+o.level,rank,shiny:!!s,...(sb!=null?{sb}:{}),...flavor});
          continue;
        }
        const raw='f:'+from+':'+o.u;
        if(used[raw]||counts.get(from)>=3||game.isLegend?.(+o.id)||root.FriendLend?.regionOk?.(+o.id)===false)continue;
        cards.push({key:'live:'+hash(raw),group,i:+o.id,l:+o.level,r:rank,s,sb:sb??10,tier,bonus:bonuses[tier],...flavor});
      }
      if(kind==='local'&&lend.length)list.push({uid:from,status:'accepted',name:String(f.name||'').split('#')[0].slice(0,24),tier570:tier,
        pts:Number.isFinite(+f.pts)?+f.pts:null,since:f.since||null,
        fpIn:Array.isArray(input)?[+input[0]||0,input[1]]:null,levels570:levels,lend});
    }
    if(kind==='local')return {ok:true,owner,list};
    if(kind==='directory')return {ok:true,owner,friends};
    return {ok:true,owner,nextIn,cards};
  }catch(_){return offline}
}
function ugTeamKey(team){
  if(team.length!==3||team.some(m=>!m))return null;
  return inputHash(JSON.stringify(team.map(m=>[String(m.u),m.i,m.l,m.r,m.s,m.taste,m.b,...(m.sb!=null?[m.sb]:[])])));
}
// Report observed errors only. Unverified order, recall and plate
// conversions cannot provide ground truth for the deterministic roll.
function ugAudit218(rows){
  const sample=rows.filter(x=>x.done&&!x.unverifiedOrder&&Number.isFinite(x.fixedDelta));
  const time=sample.filter(x=>Number.isFinite(x.timeDelta218));
  const drops=sample.filter(x=>Array.isArray(x.geoDelta218));
  const mean=(list,key)=>list.length?list.reduce((s,x)=>s+Math.abs(x[key]),0)/list.length:null;
  return {n:sample.length,floor:mean(sample,'fixedDelta'),seconds:mean(time,'timeDelta218'),timed:time.length,
    drops:drops.length,matched:drops.filter(x=>x.geoDelta218.every(v=>v===0)).length};
}
// Midnight in Paris falls on a UTC hour, including both DST transition days.
let midnight479;
function resetAt479(now,day=ugDate(now)){
  if(!Number.isFinite(now)||!day||ugDate(now)!==day)return NaN;
  if(midnight479?.day===day)return midnight479.at;
  let lo=Math.floor(now/3600000),hi=lo+27;
  while(hi-lo>1){
    const mid=Math.floor((lo+hi)/2);
    if(ugDate(mid*3600000)===day)lo=mid;else hi=mid;
  }
  midnight479={day,at:hi*3600000};
  return midnight479.at;
}
const UG_PREP479=5; // Seconds reserved per sequential local dispatch.
// A trip uses the quota of its departure day. Collection is still manual.
// Keep a second clock without live waits to find the next change in eligibility.
function ugReset479(result,under,now=Date.now(),changeMinutes=0){
  if(!Array.isArray(result?.route)||!under?.day||under.day!==ugDate(now)||result.search?.reset?.at<=now)return null;
  const at=resetAt479(now,under.day),left=(at-now)/1000,fixed=!!result.fixedPlan252;
  const change=Math.min(60,Math.max(0,Number(changeMinutes)||0))*60;
  const ready=[],earliest=[],pending=[],carry=new Map(),departures=[];
  const slots=Array.isArray(under.slots)?under.slots:[],extra=Math.max(0,Math.min(3,Math.floor(+under.extra||0)));
  let maxBay=0;
  for(const slot of slots)if(Number.isInteger(slot?.bay)&&slot.bay>=0&&slot.bay<4)maxBay=Math.max(maxBay,slot.bay+1);
  const {bays}=ugResolveSlots(slots,Math.max(1+extra,slots.length,maxBay));
  for(let i=0;i<slots.length;i++){
    const slot=slots[i],bay=bays[i];
    if(!slot||!Number.isInteger(bay))continue;
    const {end,rc}=slot;
    if(rc==null&&(!Number.isFinite(end)||end<=0)){ready[bay]=Infinity;continue}
    ready[bay]=rc!=null?0:Math.max(0,(end-now)/1000);
    if(rc!=null||end<=now)pending.push(bay);
    if(rc==null&&end>=at)carry.set(bay,(end-at)/1000);
    if(ready[bay]>0)ready[bay]+=change;
  }
  pending.sort((a,b)=>a-b);
  let clock=0,minClock=0,scheduled=0,count=0,nextAt=at;
  const totals={direct:0,mega:0,legend:0};
  for(const [i,r] of result.route.entries()){
    const hasBay=Number.isInteger(r?.bay)&&r.bay>=0&&r.bay<4;
    const delay=Math.max(fixed?clock:0,hasBay?ready[r.bay]||0:Infinity);
    const min=Math.max(fixed?minClock:0,hasBay?earliest[r.bay]||0:Infinity);
    const buffer=fixed?UG_PREP479*(i+1):0,start=delay+buffer;
    const valid=hasBay&&r.team?.length===3&&
      Number.isFinite(r.seconds)&&r.seconds>0&&Number.isFinite(r.value);
    if(hasBay){
      ready[r.bay]=valid?delay+r.seconds+change:Infinity;
      earliest[r.bay]=valid?min+r.seconds+change:Infinity;
    }
    if(fixed){clock=valid?delay:Infinity;minClock=valid?min:Infinity}
    const today=valid&&start<left;
    departures.push({bay:r.bay,delay:valid&&Number.isFinite(start)?start:null,today});
    if(!today)continue;
    count++;scheduled+=r.value;
    for(const k of ['direct','legend','mega'])totals[k]+=r[k]||0;
    const end=start+r.seconds;
    if(end>=left)carry.set(r.bay,end-left);
    const edge=at-(min+buffer+(end<left?r.seconds:0))*1000;
    if(edge>now)nextAt=Math.min(nextAt,Math.ceil(edge));
  }
  return {at,plannedAt:now,nextAt,count,miss:result.route.length-count,scheduled,totals,estimated:!fixed,
    occupied:[...carry.keys()].sort((a,b)=>a-b),freeAt:Math.max(0,...carry.values()),pending,departures};
}
function ugDayLabel483(result,reset){
  if(!reset)return '换日待同步';
  const goal=result.goal,unit=goal==='direct'?'直掉传说晶洞':ugGoals[goal];
  return (reset.miss?'换日前约 '+reset.count+'/'+result.route.length+' 场':'余 '+result.route.length+' 场')+
    ' · 预计'+unit+' '+ugAmount(goal,reset.scheduled);
}
// Keep the saved route immutable. Only replace this wave's visible departures.
// The loan solver may move owned members and reorder bays without adding a guest.
// The proposal identifies the input plan by its original floor. Its output
// floor can differ only after an unlocked, automatic re-evaluation.
function ugPickMatches(row,pick,snap){
  if(!row||!pick||row.bay!==pick.bay||row.b!==pick.b)return false;
  const start=pick.start,base=pick.baseStart??start;
  if(base!==(row.start??1)||!start||!ugStartFloors602.includes(start)||
     pick.fixed252?.start!=null&&pick.fixed252.start!==start)return false;
  if(!snap)return true;
  if(start>1&&start>ugPeak611(snap.under))return false;
  const fixed=ugStart(snap);
  return fixed?fixed===start:start===base||snap.ugStart===0;
}
function ugDisplay535(route,picks){
  if(!route?.length||!picks?.length)return route;
  const current=r=>!r.wave&&picks.some(p=>ugPickMatches(r,p));
  const slots=route.filter(current);
  if(slots.length!==picks.length||new Set(slots.map(r=>r.bay)).size!==picks.length)return route;
  let i=0;
  return route.map(row=>{
    if(!current(row))return row;
    const p=picks[i++];
    return {...p,number:row.number,wave:0,current535:true,cleared:Math.max(0,p.floor-p.start+1)};
  });
}
function ugBranch218(result,names,member,liveReset=result?.search?.reset){
  const p=result?.search?.policy,r=result?.route;
  const reset=liveReset,cap=result?.search?.ceiling;
  const notes=[];
  if(reset?.miss)notes.push('换日前预计有 '+reset.miss+' 趟来不及出发，可派部分预计'+ugGoals[result.goal]+' '+ugAmount(result.goal,reset.scheduled));
  if(reset?.occupied?.length)notes.push('换日时 '+reset.occupied.map(b=>b+1).join('、')+' 号位仍占用，'+(reset.freeAt>0?'最晚约 '+Math.ceil(reset.freeAt/60)+' 分钟后可领回':'届时可领回'));
  if(reset?.pending?.length)notes.push(reset.pending.map(b=>b+1).join('、')+' 号位须先领回，预计按立即领取计算');
  if(reset?.miss||reset?.occupied?.length)notes.push(reset.estimated?'按各队预计用时计算，实际以出发为准':'按标明的顺序估算，每次出发预留 5 秒');
  if(Number.isFinite(cap))notes.push('假设每趟通过 1000 层的模型上限为 '+ugAmount(result.goal,cap)+'，未考虑队伍和时间限制');
  if(reset?.miss||!p||!r?.[p.index])return notes;
  const first=r[p.index].number;
  return [...notes,'第'+first+'场 · '+(p.bay+1)+' 号位揭晓后复算（仅预案）',
    ...p.choices.map(c=>(names[c.b]||c.b)+' '+Math.round(c.probability*100)+'% · '+
      (c.swap===p.index?'沿用原队':'与第'+r[c.swap].number+'场交换队员')+' · '+c.start+' 层起 · '+c.team.map(member).join('、')),
    p.gain>1e-8?'按分支调整预计可多得'+ugGoals[result.goal]+' '+ugAmount(result.goal,p.gain)+'，未计入上方合计':'各分支均建议沿用原队'];
}
function ugPair(row,slot,snap,now=Date.now()){
  if(!row||!row.owner||row.owner!==ugOwner(snap)||row.bay!==+slot?.bay||
     row.b!==slot.theme||row.from!==slot.from||slot.rc!=null||!slot.trip||
     !(slot.start>=row.at&&slot.start-row.at<900000&&slot.end>slot.start)||
     !Array.isArray(slot.mons)||slot.mons.length!==3||!row.team)return null;
  const bonus=row.audit222?.loanBonus520;
  if(bonus!=null&&(!slot.loan520||!slot.mons.includes(slot.loan520.u)||
     !Number.isFinite(slot.fb)||Math.abs(slot.fb*100-bonus)>1e-8))return null;
  const team=slot.mons.map(u=>slot.loan520?.u===u?slot.loan520:snap.mons.find(m=>String(m.u)===String(u)));
  if(row.team!==ugTeamKey(team))return null;
  if(row.xp&&row.xp.some((v,i)=>v!==(team[i].x||0)))return null;
  const reach=slot.trip.reach,a=row.audit222;
  const valid218=a&&!a.unverifiedOrder&&Number.isFinite(a.fixed);
  const real=slot.loot?.geodes,expected=a?.geo218;
  const vector=g=>Array.isArray(g)&&g.length===5&&Array.from(g).every(x=>Number.isSafeInteger(x)&&x>=0);
  const compare=valid218&&vector(expected)&&vector(real)&&real.reduce((n,x)=>n+x,0)===slot.loot.direct;

  return {id:inputHash([row.owner,row.bay,slot.start,row.team].join('|')),b:row.b,from:row.from,
    model:row.model||'legacy',end:slot.end,done:now>=slot.end,reach,complete:slot.trip.complete,passed:slot.trip.passed,
    ...(Number.isFinite(row.expectedGeodes)&&Number.isInteger(slot.loot?.direct)?
      {expectedGeodes:Math.round(row.expectedGeodes*10)/10,actualGeodes:slot.loot.direct}:{}),
    ...(row.audit222?{...row.audit222,statDelta:row.range?reach-row.estimate:null,
      fixedDelta:row.audit222.fixed==null?null:reach-row.audit222.fixed}:{}),
    ...(valid218&&a.fixedSeconds>0?{timeDelta218:Math.round((slot.end-slot.start)/1000-a.fixedSeconds)}:{}),
    ...(compare?{geo218:expected.slice(),geoActual476:real.slice(),geoDelta218:real.map((x,i)=>x-expected[i])}:
      {geoReason476:!valid218||!vector(expected)?'缺少有效预报':!vector(real)?'缺少有效实得':'直掉总数无法核实'}),
    range:row.range,estimate:row.estimate,
    ...(row.seconds>0?{expectedSeconds:Math.round(row.seconds),actualSeconds:Math.round((slot.end-slot.start)/1000)}:{}),
    inside:row.range?reach>=row.range[0]&&reach<=row.range[1]:null,delta:row.range?reach-row.estimate:null};
}
function ugSelection(snap,roster,bay,theme,start,plan){
  if(!Number.isInteger(bay)||bay<0||!theme||!roster?.canPick(theme,bay))return null;
  const ids=snap?.eventTeams?.['under:'+bay];
  if(!roster.valid(ids,bay)||![1,25,50,75,100,150].includes(start)||start>1&&ugPeak611(snap?.under)<start)return null;
  const uids=ids.map(u=>roster.byUid.get(String(u)).u);
  const xp=uids.map(u=>roster.byUid.get(String(u))).filter(m=>m.l<100).map(m=>[m.u,m.x]);
  if(!xp.length&&plan?.b===theme&&plan.start===start&&Array.isArray(plan.team)&&plan.team.length===3&&uids.every((u,i)=>String(u)===String(plan.team[i])))return null;
  const job={k:'cur',theme,uids,start,preview:true};
  return {job,key:roster.stamp()+'|'+JSON.stringify([job,xp,snap.story?.badges,snap.travelTo,snap.linkSide])};
}
const ugGoals=Object.freeze({legend:'传说宝石',direct:'仅算直掉的传说晶洞',mega:'至尊晶洞',geode2:'稀有晶洞',geode1:'少见晶洞',geode0:'普通晶洞',
  shards:'碎片',money:'金币',rare:'神奇糖果',exp:'经验糖果',berry:'树果',evo:'进化道具',fossil:'化石',plate:'石板',value:'综合折价',depth:'冲层'});
// VX570: Clean user-facing underground goals — keep only Orange (legend) & Super/Mega geodes,
// unified monetary conversion (value), Arceus plates, and floor push; remove low-tier geode clutter.
const ugVisibleGoals570=Object.freeze({
  legend:'🟠 橙色晶洞（传说宝石）',
  mega:'💎 至尊晶洞',
  value:'💰 金币和道具售价',
  money:'🪙 金币',
  plate:'🪨 阿尔宙斯石板',
  depth:'🧗 单洞冲层'
});
function ugGoal(s){
  const goal=s?.ugGoal;
  // 0.6.351 Underground uses Mega.open() (released region) for tier 4.
  // Only extra stone rewards require a personal Kalos League clear.
  // A held form or pending expedition can exhaust the drop pool too.
  // Only change this snapshot's ranking. The saved preference may apply again.
  if(goal==='plate'&&s.under?.plateRemaining252===0)return 'legend';
  return Object.hasOwn(ugGoals,goal)?goal:'legend';
}
const ugStartFloors602=Object.freeze([0,1,25,50,75,100,150]);
function ugStartPref602(v){
  const n=Number(v);
  return ugStartFloors602.includes(n)?n:0;
}
// 0.6.34 reset the current record, but retained previously unlocked starts.
function ugPeak611(under){
  return Math.max(Number(under?.best)||0,Number(under?.top)||0);
}
// Statistical fallback only. The simulation already accounts for surviving teammates.
const legacyWalls620={1:45,25:40,50:35,75:30,100:25,150:10};
function ugWallSeconds620(start,floor,rules){
  const cleared=Math.max(0,floor-start+1);
  if(!rules?.WALL_MS)return cleared*legacyWalls620[start];
  const shallow=Math.min(cleared,Math.max(0,(rules.WALL_DEEP?.FROM??Infinity)-start));
  return (shallow*(rules.WALL_FROM?.[start]??rules.WALL_MS)+(cleared-shallow)*(rules.WALL_DEEP?.MS||0))/1000;
}
function ugStart(s){
  const pref=ugStartPref602(s?.ugStart);
  if(!pref||pref===1)return pref;
  if(!s?.under)return pref;
  const best=ugPeak611(s.under);
  let chosen=1;
  for(const f of [25,50,75,100,150])if(f<=pref&&f<=best)chosen=f;
  return chosen;
}
function ugStartSelection602(api,apply,listen){
  let revision=0,writing=false,next=null,dirty=false;
  const mirror=v=>{try{if(typeof localStorage!=='undefined')localStorage.setItem('pcp-ug-start',String(v))}catch(_){return false}};
  function loadMirror(){
    try{
      if(typeof localStorage!=='undefined'){
        const cached=localStorage.getItem('pcp-ug-start');
        if(cached!==null)apply(ugStartPref602(cached));
      }
    }catch(_){return false}
  }
  loadMirror();
  const read=()=>{
    const at=++revision;
    const accept=o=>{
      if(at!==revision||writing)return;
      if(o&&Object.hasOwn(o,'pcpUgStart')){
        const v=ugStartPref602(o.pcpUgStart);
        mirror(v);apply(v);
      }
    };
    try{
      if(globalThis.browser)api.storage.local.get('pcpUgStart').then(accept,()=>{});
      else api.storage.local.get('pcpUgStart',accept);
    }catch(_){return false}
  };
  listen((changes,area)=>{
    if(area!=='local'||!changes.pcpUgStart)return;
    if(writing)dirty=true;else read();
  });
  read();
  function write(value){
    writing=true;
    const finish=ok=>{
      writing=false;
      if(next!==null){
        const latest=next;next=null;write(latest);
      }else{
        if(dirty&&ok)read();
        dirty=false;
      }
    };
    try{
      const item={pcpUgStart:value};
      if(globalThis.browser)api.storage.local.set(item).then(()=>finish(true),()=>finish(false));
      else api.storage.local.set(item,()=>finish(!api.runtime.lastError));
    }catch(_){finish(false)}
  }
  return value=>{
    const v=ugStartPref602(value);
    ++revision;mirror(v);apply(v);
    if(writing)next=v;else write(v);
  };
}
// One preference for the game, planner and dispatch. In-flight storage reads
// may resolve after a newer input. A delayed notification is a hint, not a value.
function ugSelection201(api,apply,listen,gem=false,defaultGoal='legend'){
  const field=gem?'pcpUgGem745':'pcpUgGoal';
  let revision=0,writing=false,next=null,dirty=false;
  const read=()=>{
    const at=++revision;
    const accept=o=>{
      if(at!==revision||writing)return;
      if(gem){apply(gemChoice745(o?.[field]));return}
      // Keep an explicit saved preference. A brand-new profile follows the
      // current planner default supplied by the caller without changing the
      // legacy ugGoal fallback used by old snapshots and tests.
      const value=Object.hasOwn(o||{},field)?ugGoal({ugGoal:o[field]}):ugGoal({ugGoal:defaultGoal});
      apply(value);
    };
    try{
      if(globalThis.browser)api.storage.local.get(field).then(accept,()=>{});
      else api.storage.local.get(field,accept);
    }catch(_){return false}
  };
  listen((changes,area)=>{
    if(area!=='local'||!changes[field])return;
    if(writing)dirty=true;else read();
  });
  read();
  function write(value){
    writing=true;
    const finish=ok=>{
      writing=false;
      if(next!==null){
        const latest=next;next=null;write(latest);
      }else{
        if(dirty&&ok)read();
        dirty=false;
      }
    };
    try{
      const item={[field]:value};
      if(globalThis.browser)api.storage.local.set(item).then(()=>finish(true),()=>finish(false));
      else api.storage.local.set(item,()=>finish(!api.runtime.lastError));
    }catch(_){finish(false)}
  }
  return value=>{
    if(gem?gemChoice745(value)!==value:!Object.hasOwn(ugGoals,value))return;
    ++revision;apply(value);
    if(writing)next=value;else write(value);
  };
}
// FriendLend is private to the game. A retained fl.copy is never proof of
// availability. Only compare current native offers or an actual selected slot.
// Send the picker local combat fields, no display names or friend identifiers.
const lendId440=/^f:([^:\s]{1,100}):[^:\s]{1,100}$/;
function ugLendSave440(fl){
  if(!fl||typeof fl.day!=='string')return null;
  const used={},counts={},copies={};
  for(const uid of Object.keys(fl.used||{})){
    const from=uid.match(lendId440)?.[1];
    if(!from)continue;
    const id=inputHash(from);
    counts[id]=(counts[id]||0)+1;
    if(fl.used[uid])used[inputHash(uid)]=true;
  }
  for(const [uid,m] of Object.entries(fl.copies||{})){
    if(!lendId440.test(uid)||m?.uid!==uid||uid!=='f:'+m.lent?.from+':'+m.lent?.u)continue;
    const taste=battleTaste403(m.taste);
    copies[inputHash(uid)]={i:m.id,l:m.level,r:m.rank||0,s:+!!m.shiny,...cleanSb559(m.shiny,m.sb),
      taste:taste?{h:taste[0],up:{atk:taste[1],def:taste[2],spa:taste[3],spd:taste[4],spe:taste[5]}}:null};
  }
  // Only completed ordinary zone IDs. League steps, raw lenders and
  // friendship records are not part of the planner or synchronization state.
  const steps=fl.steps;
  const zones746=steps&&typeof steps==='object'&&!Array.isArray(steps)&&
    fl.used&&typeof fl.used==='object'&&!Array.isArray(fl.used)?
    Object.keys(steps).filter(k=>/^zone:[1-9]\d{0,6}$/.test(k)&&steps[k]).map(k=>+k.slice(5)):null;
  return {day:fl.day,used,counts,copies,...(zones746?{zones746}:{})};
}
// Keep only numerical battle data for referenced guests. Never merge into mons.
function zoneCopies507(S){
  if(!S.fl?.copies)return {};
  const fl=ugLendSave440(S.fl);
  if(!fl)return {};
  const today=fl.day===ugDate(),copies={};
  function collect(ids,onRoad){
    if(!Array.isArray(ids)||!onRoad&&!today)return;
    for(const uid of ids.slice(0,6)){
      const from=String(uid).match(lendId440)?.[1];
      if(!from)continue;
      const key=inputHash(uid),m=fl.copies[key];
      if(!m||!onRoad&&(fl.used[key]||fl.counts[inputHash(from)]>=3))continue;
      if(m.taste&&(!['atk','def','spa','spd','spe'].includes(m.taste.h)||
         !Object.values(m.taste.up).every(Number.isFinite)))continue;
      copies[key]=copies[key]&&!copies[key].road555?copies[key]:
        onRoad&&(!today||fl.used[key]||fl.counts[inputHash(from)]>=3)?{...m,road555:1}:m;
    }
  }
  for(const [k,v] of Object.entries(S.eventTeams||{}))if(/^zone:\d+$/.test(k))collect(v,false);
  if(S.adv?.zone&&!S.adv.zone.riddle)collect(S.road,true);
  return Object.keys(copies).length?{zoneCopies507:{day:fl.day,copies}}:{};
}
function ugLendTaste440(t){
  return !t||['atk','def','spa','spd','spe'].includes(t.h)&&!!t.up&&Object.values(t.up).every(Number.isFinite);
}
function loanTaste677(taste){
  const stats=['atk','def','spa','spd','spe'];
  if(!stats.includes(taste?.h))return null;
  const up={};
  for(const stat of stats){
    const n=Number(taste.up?.[stat]??0);
    if(!Number.isFinite(n)||n<0||n>25.000001||n&&stat===taste.h)return null;
    if(n)up[stat]=n;
  }
  return Object.keys(up).length<=2?{h:taste.h,up}:null;
}
// Most picker receipts already agree with the save. Only an unexplained
// gap needs the box. Keep this lookup local to the synchronous comparison.
function slotMembers689(snap){
  let ids;
  return {has(uid){
    if(!ids)ids=new Set((snap?.mons||[]).map(m=>String(m.u)));
    return ids.has(uid);
  }};
}
function syncedEventSlots560(saved,slots,ownSet=null){
  const s=Array.isArray(saved)?saved.map(String):[];
  const d=Array.isArray(slots)?slots.map(String).filter(Boolean):[];
  if(s.length===d.length&&d.every((u,i)=>u===s[i]))return true;
  if(d.length>s.length)return false;
  let j=0;
  for(let i=0;i<s.length;i++){
    const u=s[i];
    if(j<d.length&&u===d[j]){j++;continue}
    if(u.startsWith('f:')&&!d.includes(u))continue;
    if(ownSet&&typeof ownSet.has==='function'&&!ownSet.has(u))continue;
    return false;
  }
  return j===d.length;
}
function ugLendOffers440(snap,bay,fl,visible,selected,sp,day=ugDate()){
  if(!Number.isInteger(bay))return [];
  // The manual picker exposes a percentage, and only the held card once
  // selected. Quotas, membership and saved-copy checks are shared.
  return lendOffers472(snap,'under:'+bay,fl,visible,selected,sp,day,true);
}
// Only native, unlocked cards or a visibly selected copy are usable. Keep
// the mapping to the real UID in this picker, never in a plan or a backup.
// Native FriendLend owns the debit. Neither a battle nor an empty slot
// is proof of capture. Never restore a guest from a saved copy alone.
function raidLoan422(snap,bid,slots,fl,offers,day){
  if(snap?.clientVersion!=='0.6.422')return '';
  const loans=slots.filter(u=>String(u).startsWith('f:'));
  if(+bid===493)return '阿尔宙斯挑战不能借宠';
  if(!loans.length)return '';
  const wait='借宠状态待核对，请在原生队伍确认';
  if(!day||fl?.day!==day)return wait;
  for(const u of loans){
    const key=inputHash(String(u));
    if(fl.used?.[key])return '借宠今日已用，请在原生队伍更换';
    if(!offers.some(m=>m.u==='lend440-'+key&&m.selected))return wait;
  }
  return '';
}
function lendOffers472(snap,target,fl,rows,selected,sp,day=ugDate(),manualUg=false){
  if(!day||!ugOwner(snap)||!Array.isArray(rows)||!Array.isArray(selected)||selected.length>6||
     !/^(?:zone:\d+|(?:league|raid):(?:kanto|johto|hoenn|sinnoh|unova|kalos)|under:\d+)$/.test(target)||
     fl&&fl.day!==day||snap?.cur?.again&&target==='zone:'+snap.cur.zone)return [];
  const saved=snap.eventTeams?.[target]||[],isUg=target.startsWith('under:'),raid=target.startsWith('raid:');
  const ownSet560=slotMembers689(snap);
  if(selected.length>(isUg?3:6)||!syncedEventSlots560(saved,selected,ownSet560)||
     new Set(selected.map(String)).size!==selected.length||
     selected.filter(v=>String(v).startsWith('f:')).length>(raid?4:1))return [];
  const ugSlots=snap.under?.slots||[],ugExtra=Math.max(0,Math.min(3,Math.floor(+snap.under?.extra||0)));
  const ugSize=Math.max(1+ugExtra,ugSlots.length),ugActive=ugResolveSlots(ugSlots,ugSize).active;
  const limit=isUg?ugDexLimit(snap.story):null;
  if(isUg){
    const bay=Number(target.slice(6)),perDay=8+Math.min(2,ugExtra),sent=Math.max(0,Math.floor(+snap.under?.sent||0));
    if(snap.under?.day!==day||!(limit>=493)||!Number.isInteger(bay)||bay<0||bay>=ugSize||ugActive.has(bay)||sent>=perDay)return [];
  }
  const idleUg=k=>{const b=Number(k.slice(6));return Number.isInteger(b)&&b>=0&&b<ugSize&&!ugActive.has(b)};
  const occupied=new Set([...(snap.zoneTeam218||[]),...ugSlots.flatMap(r=>r?.mons||[]),
    ...Object.entries(snap.eventTeams||{}).flatMap(([k,v])=>k!==target&&(k.startsWith('under:')?idleUg(k):isUg)?v:[])].map(String));
  const seen=new Set(),out=[],tiers=[0,3,6,10,15];
  const held=manualUg&&selected.find(u=>String(u).startsWith('f:'));
  // Filter before ranking. Locked rows and the DOM order cannot exclude later friends.
  for(const row of rows){
    const uid=String(row?.uid),from=uid.match(lendId440)?.[1],key=inputHash(uid);
    const tier=manualUg?tiers.indexOf(row?.bonus):row?.tier;
    if(!from||row.locked||held&&String(held)!==uid||occupied.has(uid)||fl?.used?.[key]||fl?.counts?.[inputHash(from)]>=3||
       isUg&&snap.under?.used?.[uid]||!Number.isInteger(tier)||tier<0||tier>4)continue;
    const active=selected.includes(uid),copy=fl?.copies?.[key],m=active?copy:row;
    if(active!==!!row.selected||!m||!sp?.[m.i]||sp[m.i].L||m.i!==row.i||
       !Number.isInteger(m.i)||!Number.isInteger(m.l)||m.l<1||m.l>100||
       !Number.isInteger(m.r)||m.r<0||m.r>5||![0,1].includes(m.s)||
       row.sb!==undefined&&(!Number.isInteger(row.sb)||row.sb<0||row.sb>20)||
       active&&!ugLendTaste440(copy.taste)||isUg&&!(+sp[m.i].b<=limit))continue;
    if(seen.has(key)){
      if(manualUg)continue;
      return [];
    }
    seen.add(key);
    const bonus=tiers[tier];
    const ownerKey=inputHash(from);
    out.push({u:'lend440-'+key,i:m.i,l:m.l,r:m.r,s:m.s,...cleanSb559(m.s,row.sb??copy?.sb),borrowed:true,selected:active,
      group:ownerKey,...(raid?{quota:3-(fl?.counts?.[ownerKey]||0)}:{}),
      taste:active?copy.taste:loanTaste677(m.taste),bonus,statMult:raid?1+bonus/100:1});
  }
  return out;
}
// At collection the game stochastically rounds money, shards and items.
// Geodes, plates, fossils and depth get no multiplier, even for best friends.
const lendItems440=['money','shards','rare','exp','berry','evo'];
function ugLendPayout440(goal,ev,floor,bonus){
  const base=ugPayout161(goal,ev,floor);
  if(!bonus)return base;
  if(goal==='value')return base*(1+bonus/100);
  return lendItems440.includes(goal)?base*(1+bonus/100):base;
}
// Price a whole drop once. The "legend" counter records direct drops,
// while the legend objective also credits the ordinary upgrade path.
function ugLendTotals689(ev,bonus){
  const mult=1+bonus/100;
  const loot={};
  for(const key of lendItems440)loot[key]=(ev[key]||0)*mult;
  loot.fossil=ev.fossil||0;loot.plate=ev.plate||0;
  loot.geodes=(ev.geode0||0)+(ev.geode1||0)+(ev.geode2||0)+(ev.geode3||0)+(ev.geode4||0);
  loot.legend=ev.geode3||0;loot.mega=ev.geode4||0;
  loot.value=ugLendPayout440('value',ev,0,bonus)||0;
  return loot;
}
// Fixed and statistical plans have the same units. Sellable items are
// valued at the client shop's resale price, never its purchase price.
// Earlier clients put different berries in one bucket (average price).
function ugPricedLoot(draw,expected){
  if(!draw?.geo)return expected;
  const g=draw.geo,t=draw.totals252||expected;
  return {money:t.money,shards:t.shards,rare:t.rare,exp:t.exp,evo:t.evo,berry:t.berry,
    fossil:t.fossil,plate:t.plate,geode0:g[0],geode1:g[1],geode2:g[2],geode3:g[3],geode4:g[4],
    value:Number.isFinite(draw.itemValue)?t.money+draw.itemValue:expected?.value};
}
function ugPayout161(goal,ev,floor){
  if(goal==='legend')return ev.geode3+.03*(ev.geode2+.06*(ev.geode1+.10*ev.geode0));
  if(goal==='direct')return ev.geode3;
  if(goal==='mega')return ev.geode4;
  return goal==='depth'?floor:ev[goal];
}
const tideRoutes216=new WeakMap();
function mapEvents216(W,s,now=Date.now(),hours=6,missing=true){
  if(!W?.spots||!Number.isFinite(now)||!Number.isInteger(s?.story?.unlocked))return [];
  const front=s.story.unlocked,limit=now+Math.min(24,Math.max(1,hours))*3600000;
  const owned=missing?shinyOwned(s):new Set(),events=[];
  let tides=tideRoutes216.get(W);
  if(!tides){
    tides=[];
    for(const ch of W.ch||[])for(const r of ch.routes||[])if(r.tide){
      const ids=[...new Set((r.pools||[]).flat().map(p=>p[0]))];
      tides.push({ci:ch.i,low:r.tide==='low',place:r.zh||r.nm,ids});
    }
    tideRoutes216.set(W,tides);
  }
  for(let start=now,day=wDayParis(now);start<limit;day++){
    const end=dayEnd216(day);
    if(!(end>start))break;
    for(const spot of [0,2]){
      if(!W.spots[spot])continue;
      const route=wSpotZone(W.spots[spot],day).split('|')[0];
      const matches=spotRules.filter(r=>r.spot===spot&&r.route===route&&r.chapter<=front&&!owned.has(r.id));
      if(!matches.length)continue;
      const first=matches[0];
      events.push({start,end,title:first.hint+' · '+first.place,ci:first.chapter,ids:matches.map(r=>r.id),daily:true});
    }
    const types=W.safari?.types;
    if(types?.length&&front>=101){
      const type=types[((day%types.length)+types.length)%types.length];
      events.push({start,end,title:'好友狩猎区 · '+(CS_TYPE_ZH[type]||type)+'系',ci:101,ids:[],daily:true});
    }
    start=end;
  }
  const span=10800000;
  for(const tide of tides){
    if(tide.ci>front)continue;
    const ids=tide.ids.filter(id=>!owned.has(id));
    if(!ids.length)continue;
    for(let t=Math.floor(now/span)*span;t<limit;t+=span){
      if(wildLowTide(t)===tide.low)events.push({start:Math.max(now,t),end:t+span,ci:tide.ci,
        title:(tide.low?'退潮':'涨潮')+' · '+tide.place,ids,daily:false});
    }
  }
  return events.sort((a,b)=>a.start-b.start||a.end-b.end);
}
function dayEnd216(day){
  const early=(day+1)*86400000-7200000;
  return wDayParis(early)===day?early+3600000:early;
}
function ugWindow216(s,shift,result,now=Date.now()){
  const route=result?.route,goal=result?.goal,under=s?.under;
  if(!shift?.on||!(shift.saved216||shift.night301||shift.objective==='auto')||shift.owner!==ugOwner(s)||!Number.isFinite(shift.end)||now>=shift.end||
     !under||!Array.isArray(route)||!route.length||!Object.hasOwn(ugGoals,goal)||under.day!==ugDate(now))return null;
  const reset=dayEnd216(wDayParis(now));
  const planned=result.fixedPlan252?.day226?.plannedAt;
  if(planned!=null&&(!Number.isFinite(planned)||planned>now||planned>=reset||ugDate(planned)!==under.day))return null;
  const size=1+Math.min(3,Math.max(0,+under.extra||0));
  const ready=new Array(size).fill(now),running=new Set(),reserved=new Set((s.team||[]).map(String));
  for(const uid of s.zoneTeam218||[])reserved.add(String(uid));
  for(const uid of raidGuard106(s,under.day).held)reserved.add(String(uid));
  for(const uid of s.candy?.run?.mons||[])reserved.add(String(uid));
  let first=Infinity;
  for(const slot of under.slots||[]){
    if(!Number.isInteger(slot?.bay)||slot.bay<0||slot.bay>=size||running.has(slot.bay))return null;
    running.add(slot.bay);
    for(const uid of slot.mons||[])reserved.add(String(uid));
    if(slot.rc!=null)continue;
    if(!Number.isFinite(slot.end)||slot.end<=0)return null;
    ready[slot.bay]=Math.max(now,slot.end);
    if(slot.end>now)first=Math.min(first,slot.end);
  }
  const runs=8+Math.min(2,size-1)-(under.sent||0);
  if(route.length>runs||!under.used)return null;
  for(const r of route){
    if(!Number.isInteger(r.bay)||r.bay<0||r.bay>=size||!Array.isArray(r.team)||r.team.length!==3||
      !(r.seconds>0)||!Number.isFinite(r.seconds)||!Number.isFinite(r.value)||r.value<0||
      !r.wave&&running.has(r.bay))return null;
    for(const uid of r.team){
      if(!uid||reserved.has(String(uid))||under.used[uid])return null;
      reserved.add(String(uid));
    }
  }
  function timeline(start){
    const bays=ready.slice(),out={count:0,value:0,after:0,road:0,miss:0,unknown:0};
    let at=start;
    for(const r of route){
      if(r.wave&&(!Number.isFinite(planned)||!Number.isFinite(r.delay226)||r.delay226<0)){
        out.unknown++;continue;
      }
      const planAt=r.wave?planned+r.delay226*1000:now;
      // Use the day planner's five-second setup allowance per departure.
      // Independent bays run concurrently. On a reused bay wait for return.
      at=Math.max(at,bays[r.bay],planAt)+5000;
      if(at>=Math.min(reset,shift.end)){out.miss++;continue}
      bays[r.bay]=at+r.seconds*1000;
      if(bays[r.bay]<=shift.end){out.count++;out.value+=r.value}
      else{out.road++;out.after+=r.value}
    }
    return out;
  }
  const immediate=timeline(now);
  const delayed=first<Infinity?timeline(first):null;
  return {goal,immediate,delayed,waitUntil:delayed?first:null};
}
function ugAmount(goal,n){
  const value=Number(n)||0;
  return ['value','money'].includes(goal)?Math.round(value).toLocaleString('zh-CN'):goal==='depth'?value.toFixed(1)+' 层':(value>0&&value<.005?'不到 0.01':value.toFixed(2))+(['legend','rare','exp'].includes(goal)?' 颗':goal==='plate'?' 块':goal==='shards'?' 片':' 个');
}
// Only a lineup actually assigned in the game reserves members. A cached
// simulation alone must never take away an available team.
function raidGuard106(s,day=ugDate()){
  const live=raidPriority105(s,day);
  const team=s?.eventTeams?.['zone:'+live.id];
  const empty={...live,ids:[],held:[],token:'',released:false};
  if(!live.active||!ugOwner(s)||!Array.isArray(team)||!team.length||team.length>6)return empty;
  const ids=[...new Set(team.filter(u=>typeof u==='string'?!!u.trim():Number.isSafeInteger(u)&&u>0).map(String))];
  if(!ids.length)return empty;
  const token=[day,ugOwner(s),live.id,live.stage,ids.slice().sort().join(',')].join('|');
  const released=s.release106===token;
  return {...live,ids,held:released?[]:ids,token,released};
}
// Day-file changes can arrive without a new save-worker digest.
function programKey106(file){
  return file?JSON.stringify([file.day,file.mega,file.candy,file.candyReset,file.bloc,file.bosses,file.seed,file.gift,file.preview304]):'';
}
function ugArceus640(m){return isGod736(m?.i)}
// A training goal is an exact form and colour, not a dex entry, loan or
// evolution item. Prefer progress that survives ranking up. This index is
// never used for live battle strength or to decide who can depart today.
const trainingIndexes874=new WeakMap(),trainingInputs874=new WeakSet();
// Accepted panel snapshots and worker messages have read-only party data.
// Mutable callers (previews and tests) have no such guarantee.
function trainingSnapshot874(s){if(s?.mons)trainingInputs874.add(s)}
function trainingOwn874(m){
  return !!m&&m.u!=null&&!m.lent&&!m.borrowed&&!String(m.u).startsWith('f:')&&!String(m.u).startsWith('lend440-');
}
function trainingOther874(m,plus){
  const t=m?.taste,up=t?.up;
  let best=null;
  if(up)for(const k in up){
    if(k===t.h||k===plus)continue;
    const v=+up[k]||0;
    if(v>9.5&&(!best||v>best.v))best={k,v,full:v>=25-1e-6};
  }
  return best;
}
function trainingTaste874(m){
  let taste=0;
  if(m?.taste?.up)for(const k in m.taste.up)if(k!==m.taste.h)taste=Math.max(taste,+m.taste.up[k]||0);
  return taste;
}
function trainingFull874(m){return trainingTaste874(m)>=25-1e-6}
function trainingIndex874(snap){
  const mons=snap?.mons;
  if(!Array.isArray(mons))return new Map();
  const prior=trainingIndexes874.get(snap);
  const stamp=trainingInputs874.has(snap)?null:JSON.stringify(mons.map(m=>m&&[m.u,m.i,m.s,m.l,m.r,m.w,m.pickType735,m.taste,m.borrowed,m.lent,m.b,m._o,m.sb,m.c,m.o,m.statMult,m.link89,m.god736]));
  if(prior?.mons===mons&&prior.count===mons.length&&prior.stamp===stamp&&
     (stamp===null||prior.refs.every((m,i)=>m===mons[i])))return prior.index;
  const index=new Map();
  for(const m of mons){
    if(!trainingOwn874(m))continue;
    const key=m.i+':'+Number(!!m.s),old=index.get(key);
    const taste=trainingTaste874(m);
    const v=(m.r||0)*101+(m.l||0)+taste/30;
    if(!old||v>old.v||v===old.v&&m.w==='box'&&old.m.w!=='box')index.set(key,{v,m,taste});
  }
  trainingIndexes874.set(snap,{mons,count:mons.length,index,stamp,refs:stamp===null?null:mons.slice()});
  return index;
}
const studyTables874=new WeakMap(),studyCache874=new WeakMap();
function studyTable874(eg){
  if(!eg?.ug||!eg.ugTrips)return null;
  const cached=studyTables874.get(eg);
  if(cached)return cached;
  const keys=Object.keys(eg.ug),t=eg.ugTrips,samples=eg.ugSamples;
  if(keys.length!==12||!Number.isSafeInteger(samples)||samples<64||
    eg.ugTripKey!==JSON.stringify(eg.ug))return null;
  const seen=new Set(),zone={},sums=new Int32Array(keys.length);
  for(const [j,b] of keys.entries()){
    const team=eg.ug[b],row=t[b];
    if(!Array.isArray(team)||team.length!==3||!Array.isArray(row)||row.length!==keys.length||
      !row.every(x=>Number.isInteger(x)&&x>0&&x<=1000*samples)||
      Math.round(row[j]*10/samples)/10!==eg.ugFloors?.[b])return null;
    for(const pair of team){
      if(!Array.isArray(pair)||!Number.isSafeInteger(pair[0])||pair[1]!==1)return null;
      const slot=isGod736(pair[0])?493:pair[0];
      if(seen.has(slot))return null;
      seen.add(slot);
    }
    for(let k=0;k<row.length;k++)sums[k]+=row[k];
    zone[b]={b,ids:team.map(p=>p[0]),floor:row[j]/samples};
  }
  const table={eg,keys,t,samples,sums,zone};
  studyTables874.set(eg,table);
  return table;
}
// All views use the same first ten teams. Missing forms and unfinished
// members come before mean depth over the twelve equally weighted themes.
function ugStudy874(snap,eg){
  const table=studyTable874(eg);
  if(!table)return null;
  const index=trainingIndex874(snap);
  let cache=studyCache874.get(index);
  if(!cache)studyCache874.set(index,cache=new WeakMap());
  if(cache.has(eg))return cache.get(eg);
  const {keys,sums,zone}=table;
  const groups=keys.map((b,j)=>{
    let missing=0,todo=0;
    for(const id of zone[b].ids){
      const hit=index.get(id+':1');
      if(!hit)missing++;
      else if(!(hit.m.l>=100&&hit.m.r>=5&&hit.taste>=25-1e-6&&!hit.m.pickType735))todo++;
    }
    return {j,missing,todo,sum:sums[j]};
  });
  const order=groups.slice().sort((a,b)=>a.missing-b.missing||a.todo-b.todo||b.sum-a.sum||a.j-b.j).map(g=>g.j);
  const result={...table,groups,order,trips:order.slice(0,10).map(j=>zone[keys[j]]),index};
  cache.set(eg,result);return result;
}
function ugRuleStamp736(s,review=false){
  if(!s?.client640&&!s?.under?.rules640)return null;
  const g=s.god736;
  return [s.under?.lootMask640,s.under?.megaReady,!!s.under?.allGemTypes,godStamp422(g),g?.faces?.map(m=>[m.u,m.i,review&&m.l>0&&m.l<100?1:m.l,m.r,!!m.s,m.c,!!m.o,!!m.link89,m.b,battleTaste403(m.taste)])];
}
function ugRoster(snap,day=ugDate()){
  const under=snap?.under||{},slots=under.slots||[],mons=snap?.mons||[];
  const current=!!day&&under.day===day&&!!under.used&&Array.isArray(under.regionBlocked);
  const extra=Math.max(0,Math.min(3,Math.floor(+under.extra||0))),size=Math.max(1+extra,slots.length);
  const perDay=8+Math.min(2,extra),sent=Math.max(0,Math.floor(+under.sent||0)),runs=current?Math.max(0,perDay-sent):0;
  const {bays:slotBays,active}=ugResolveSlots(slots,size);
  const away=new Set(slots.flatMap(slot=>slot?.mons||[]).map(String));
  const candy=new Set((snap?.candy?.run?.mons||[]).map(String)),blocked=new Set((under.regionBlocked||[]).map(String));
  const guard=raidGuard106(snap,day),held=new Set(guard.held),fighting=new Set(snap?.zoneTeam218||[]);
  // A collapsed route and an exhausted allowance often need only bay state.
  // Keep the index local to this snapshot, including when XP or owner changes.
  let byUid;
  function members(){
    if(byUid)return byUid;
    const index=new Map();
    for(const mon of mons)if(mon?.u!=null)index.set(String(mon.u),mon);
    return byUid=index;
  }
  const modern=!!(under.rules640||snap?.client640);
  // The client shares a daily departure among all owned forms of one
  // color. The team itself may contain only one Arceus, regardless of color.
  const colors=[Symbol(),Symbol()],rest=new Map();
  const dailyKey=mon=>modern&&ugArceus640(mon)&&!mon.borrowed&&!mon.lent?colors[+!!mon.s]:String(mon.u);
  function unique(ids){
    const seen=new Set();
    for(const uid of ids){
      const key=String(uid),m=modern&&members().get(key),slot=m?dailyKey(m):key;
      if(seen.has(slot))return false;
      seen.add(slot);
    }
    return true;
  }
  function godRest(mon){
    if(!modern||!ugArceus640(mon)||mon.borrowed||mon.lent)return null;
    const color=!!mon.s;
    if(!rest.has(color)){
      const same=m=>ugArceus640(m)&&!!m.s===color;
      const used=Object.keys(under.used||{}).some(id=>same(members().get(id)));
      const out=!used&&slots.some(s=>same(s?.loan520)||(s?.mons||[]).some(u=>same(members().get(String(u)))));
      rest.set(color,used?'同色阿尔宙斯今天已经出发过了':out?'同色阿尔宙斯正在地下派遣':null);
    }
    return rest.get(color);
  }
  const passengers=new Set((snap?.nightTeam216||[]).map(String));
  const reserved=new Map(),themes=new Map();
  for(let bay=0;bay<size;bay++){
    if(active.has(bay))continue;
    const theme=under.next?.[bay];
    if(theme)themes.set(theme,themes.has(theme)?null:bay);
    for(const uid of snap?.eventTeams?.['under:'+bay]||[]){
      const key=String(uid),mon=members().get(key);
      if(!mon||mon.w!=='box'||away.has(key)||candy.has(key)||current&&under.used[key])continue;
      const other=reserved.get(key);
      reserved.set(key,other!=null&&other!==bay?-1:bay);
    }
  }
  const bayOf=theme=>themes.get(theme)??null;
  const canPick=(theme,bay)=>runs>0&&(bay==null||(Number.isInteger(bay)&&bay>=0&&bay<size&&!active.has(bay)&&(!under.next?.[bay]||under.next[bay]===theme)));
  function reason(uid,bay){
    const key=String(uid);
    return restriction(members().get(key),key,bay);
  }
  function restriction(mon,key,bay){
    if(!mon)return '存档里找不到';
    if(!current)return '等待今日地下记录同步';
    if(away.has(key)||/^under\d+$/.test(mon.w))return under.used[key]?'在地下通道 · 今天已经出发过了':'在地下通道，尚未领回';
    if(mon.w==='pension')return '在培育屋';
    if(mon.w==='candy'||candy.has(key))return '在糖果工厂';
    if(mon.w!=='box')return '外出中';
    if(blocked.has(key))return '地区联结限制';
    if(passengers.has(key))return '智能挂机留队，地下改用替补';
    if(fighting.has(key))return '正在首领战中，地下留队';
    if(held.has(key))return '已为本期传说超级团战留队';
    const owner=reserved.get(key);
    if(owner===-1)return '已在其他地下队伍中';
    if(owner!=null&&owner!==bay)return '已在地下队伍 '+(owner+1)+' 中';
    if(under.used[key])return '今天已经出发过了';
    return godRest(mon);
  }
  const can=(uid,theme)=>runs>0&&!reason(uid,bayOf(theme));
  // This roster belongs to one snapshot and game day. An unreserved member
  // is eligible for every bay or none. A reserved member counts only in the
  // assigned bay. Resume the same scan if another bay still needs a third.
  let supply;
  function canFill(bay){
    if(!runs)return false;
    const a=supply??={entries:members().entries(),free:0,assigned:new Map(),god:modern?new Set():null};
    while(a.free+(a.assigned.get(bay)||0)+(a.god&&(a.god.has(null)||a.god.has(bay))?1:0)<3){
      if(!a.entries)return false;
      const next=a.entries.next();
      if(next.done){a.entries=null;return false}
      const [key,mon]=next.value,slot=reserved.get(key);
      if(restriction(mon,key,slot))continue;
      if(modern&&ugArceus640(mon))a.god.add(slot??null);
      else if(slot==null)a.free++;
      else a.assigned.set(slot,(a.assigned.get(slot)||0)+1);
    }
    return true;
  }
  const pools=new Map();
  function available(bay){
    if(!pools.has(bay)){
      const list=[];
      if(runs)members().forEach((mon,key)=>{if(!restriction(mon,key,bay))list.push(mon)});
      pools.set(bay,list);
    }
    return pools.get(bay);
  }
  const pool=theme=>available(bayOf(theme));
  const valid=(team,bay)=>runs>0&&Array.isArray(team)&&team.length===3&&new Set(team.map(String)).size===3&&
    team.every(uid=>!reason(uid,bay))&&(!modern||team.filter(uid=>ugArceus640(members().get(String(uid)))).length<=1);
  let signature,reviewKey739,growth646;
  const baySigs560=new Map();
  // Only a fixed route simulates level gains on the way down. A few points of
  // XP without a level transition do not change the roster's battle inputs,
  // so they must not invalidate the whole underground plan. Dispatch still
  // performs a strict XP receipt check before clicking the native button.
  function fixedStamp646(){
    if(!growth646){
      const rows=[];
      for(const m of members().values()){
        if(m.l>=100||m.borrowed||m.lent||m.w!=='box'||under.used?.[m.u])continue;
        rows.push([m.u,m.l,m.i,m.r,!!m.s]);
      }
      growth646='xp646:'+inputHash(JSON.stringify(rows));
    }
    return growth646;
  }
  function freshXp646(result){
    if(!result?.fixedPlan252&&!result?.ugXp646)return true;
    // A fixed route may survive fractional XP changes only when the exact
    // replay proof covers every growth actor and the new XP stays inside the
    // recorded interval that preserves all level-up encounters.
    const windows=result?.fixedPlan252?.xpWindows689;
    if(result?.fixedPlan252&&Array.isArray(windows)&&Array.isArray(result?.search?.checkedXp689)){
      const byUid=new Map(windows.map(row=>[String(row?.u),row]));
      const baseline=result.search.checkedXpValue689;
      const safe=result.search.checkedXp689.every(row=>{
        if(!Array.isArray(row)||row.length!==5)return false;
        const m=members().get(String(row[0])),w=byUid.get(String(row[0]));
        const xp=Math.floor(+m?.x||0);
        if(!m||!(m.l===row[1]&&m.i===row[2]&&m.r===row[3]&&!!m.s===!!row[4]))return false;
        // Candidates that were only screened, rather than assigned to a
        // fixed departure, do not affect the cached route's receipt.
        if(!w)return true;
        const hasWindow=!!w&&w.l===row[1]&&w.i===row[2]&&w.r===row[3]&&!!w.s===!!row[4]&&
          Number.isFinite(w.lo)&&(w.hi==null||Number.isFinite(w.hi)||w.hi===Infinity)&&
          w.lo<=(w.hi==null?Infinity:w.hi);
        if(hasWindow)return xp>=w.lo&&(w.hi==null||xp<=w.hi);
        // A candidate that was simulated without a complete interval proof
        // may be reused only at its exact recorded XP. Missing baselines from
        // older entries deliberately fail closed and trigger one recalculation.
        return !!baseline&&Object.prototype.hasOwnProperty.call(baseline,String(row[0]))&&
          xp===Math.floor(+baseline[String(row[0])]||0);
      });
      if(safe)return true;
    }
    // Statistical plans and fixed plans with no growth actors still use the
    // compact level/species stamp. A fixed plan with actors but no proof is
    // deliberately rejected once, so old unsafe cache entries cannot pass.
    if(result?.ugXp646===fixedStamp646()&&!result?.fixedPlan252)return true;
    // Older fixed-route entries have no interval proof and are rejected once
    // instead of being trusted on an XP-only change.
    if(result?.fixedPlan252)return false;
    return result?.ugXp646===fixedStamp646();
  }
  // A previous route can remain visible through ordinary growth. Only the
  // exact stamp and XP checks below can authorize a lineup or departure.
  function rosterKey739(review){
      const nextThemes=Array.from({length:size},(_,bay)=>under.next?.[bay]||null);
      // Bay traversal is stable. Keep the order of eligible reservations:
      // putting a removed member back last can change a tied battle.
      const resList=[...reserved];
      const st602=ugStart(snap);
      const gem=gemKey745(snap);
      return (review?'ugView739:':'ug762:')+inputHash(JSON.stringify([ugOwner(snap),...(gem?['gem:'+gem]:[]),...(modern?['640',ugRuleStamp736(snap,review)]:[]),!!G.PCP.stoneCheck(null,'',snap).block,ugGoal(snap),guard.held,...(passengers.size?["night216",...passengers]:[]),snap?.zoneTeam218,ugDexLimit(snap?.story),snap?.story?.unlocked,snap?.story?.badges,snap?.travelTo,snap?.linkSide??null,day,under.day,current,Object.keys(under.used||{}).filter(u=>under.used[u]).sort(),sent,under.seq,under.seqKnown252,under.plateRemaining252,under.plateOpen,extra,ugPeak611(under),under.shown,nextThemes,
        slots.map((slot,i)=>[slotBays[i],slot?.theme,slot?.mons,slot?.from||1,slot?.end,slot?.rc!=null]),resList,[...candy],[...blocked],snap?.dexShiny||[],snap?.dexCaught||[],
        mons.map(mon=>[mon.u,mon.i,review&&mon.l>0&&mon.l<100?1:mon.l,mon.r,!!mon.s,mon.c,!!mon.o,mon.w,battleTaste403(mon.taste),mon.b||null,mon.sb,mon._o,!!mon.borrowed,!!mon.lent,mon.statMult]),...(st602?['st602:'+st602]:[]) ]));
  }
  function stamp(){return signature??=rosterKey739(false)}
  function planStamp739(){return reviewKey739??=rosterKey739(true)}
  function review739(entry,fixed,search='standard'){
    const r=entry?.res;
    return !!(current&&runs&&entry?.tag==='ugday'&&!entry.stale&&!entry.partial&&!r?.err&&!r?.none&&
      !r?.over&&!r?.budgetLimited&&r?.ugPlan739&&r.ugPlan739===planStamp739()&&
      (r.search?.mode||'standard')===search&&!!r.fixedPlan252===!!fixed&&
      Array.isArray(r.route)&&r.route.length===runs&&Array.isArray(r.plan)&&validRoute739(r));
  }
  function bayStamp560(bay){
    if(!baySigs560.has(bay)){
      const list=available(bay);
      const st602=ugStart(snap);
      baySigs560.set(bay,'ugBay560:'+inputHash(JSON.stringify([ugOwner(snap),...(modern?['640',ugRuleStamp736(snap)]:[]),!!G.PCP.stoneCheck(null,'',snap).block,ugGoal(snap),guard.held,snap?.zoneTeam218,ugDexLimit(snap?.story),snap?.story?.unlocked,snap?.story?.badges,snap?.travelTo,snap?.linkSide??null,day,under.day,current,sent,under.seq,under.seqKnown252,under.plateRemaining252,under.plateOpen,extra,ugPeak611(under),under.next?.[bay]||null,snap?.dexShiny||[],snap?.dexCaught||[],
        list.map(mon=>[mon.u,mon.i,mon.l,mon.r,!!mon.s,mon.c,!!mon.o,battleTaste403(mon.taste),mon.b||null,mon.sb,mon._o,!!mon.borrowed,!!mon.lent,mon.statMult]),...(st602?['st602:'+st602]:[])])));
    }
    return baySigs560.get(bay);
  }
  function matches(entry,tag){
    const result=entry?.res;
    if(!current||!result||result.err||entry.stale||entry.tag!==tag||result.ugSig!==stamp())return false;
    if(result.none)return true;
    if(tag.startsWith('ug|'))return valid(result.team,bayOf(tag.slice(3)));
    if(tag!=='ugday')return true;
    return freshXp646(result)&&validRoute739(result);
  }
  // A roster can stay unchanged while the last profitable departure expires.
  // Compare which trips still fit, not seconds remaining or collection times.
  // A result for tomorrow is also checked before it is stored tonight.
  function freshWindow689(result,now=Date.now()){
    const prior=result?.search?.reset;
    if(!prior?.departures||!Array.isArray(result.route))return true;
    if(now>=prior.plannedAt&&now<prior.nextAt)return true;
    if(now<prior.plannedAt&&ugDate(now)!==day)return true;
    const live=ugReset479(result,under,now);
    return !!live&&live.departures.length===prior.departures.length&&
      live.departures.every((row,i)=>row.today===prior.departures[i]?.today);
  }
  function validRoute739(result){
    if(!freshWindow689(result))return false;
    const plan=result.plan;
    if(result.route){
      if(!Array.isArray(result.route)||result.route.length!==runs)return false;
      const ids=[];
      for(const row of result.route){
        if(!row||!Array.isArray(row.team)||!Number.isInteger(row.bay)||row.bay<0||row.bay>=size)return false;
        if(row.team.length&&!valid(row.team,row.bay))return false;
        for(const u of row.team)ids.push(String(u));
      }
      if(!unique(ids))return false;
    }
    if(!Array.isArray(plan)||plan.length>runs)return false;
    const planBays=new Set();
    for(const item of plan){
      if(!item||!canPick(item.b,item.bay)||!valid(item.team,item.bay??bayOf(item.b)))return false;
      if(item.bay!=null){if(planBays.has(item.bay))return false;planBays.add(item.bay)}
    }
    if(!unique(plan.flatMap(item=>item.team)))return false;
    return Object.entries(result.zoneExcl||{}).every(([theme,item])=>!item||valid(item.team,item.inPlan?(plan.find(row=>row.b===theme)?.bay??bayOf(theme)):bayOf(theme)))&&
      (result.future||[]).every(step=>Object.values(step.teams||{}).every(item=>!item||valid(item.team,null)));
  }
  function itinerary(result,names,member,changeMinutes=0){
    const goal=result.goal||"value",reward=n=>ugAmount(goal,n);
    const route=result.route,rounds=new Map();let floors=0,seconds=0;
    const reset=ugReset479(result,under,Date.now(),changeMinutes);
    const duration=value=>Math.floor(value/3600)+'时'+Math.floor(value%3600/60)+'分';
    const amount=value=>Math.round(value).toLocaleString('zh-CN');
    for(const slot of slots)rounds.set(0,Math.max(rounds.get(0)||0,slot?.rc!=null?0:((slot?.end||0)-Date.now())/1000));
    const lines=route.map((row,i)=>{
      const label=(reset?.departures[i]?.today===false?'预计来不及 · ':'')+'第'+row.number+'场 · '+(row.bay+1)+'号位 · '+(row.b?names[row.b]||row.b:'待抽（'+Object.keys(row.odds).map(key=>names[key]||key).join('/')+'）');
      if(!row.team.length)return label+' · 未排满，请检查可用队员、占用和模拟数据';
      floors+=row.cleared;seconds+=row.seconds;rounds.set(row.wave,Math.max(rounds.get(row.wave)||0,row.seconds));
      // The selected batch is already shown once, in departure order.
      if(row.current535)return '';
      const clearedFloor=Math.round(row.floor),koFloor=Math.min(1000,clearedFloor+1),passed=Math.max(0,clearedFloor-row.start+1);
      const endTxt=row.range?'预计到 '+row.range[0]+'–'+row.range[1]+' 层（中间 80%）':clearedFloor>=1000?'预计打通 1000 层（通过 '+passed+' 层）':'预计第'+koFloor+'层倒下（通过 '+passed+' 层）';
      const alt=row.alternative;
      const rate=row.seconds>0?' · 每小时 '+reward(row.value*3600/row.seconds):'';
      const extra=alt?'\n按小时更高 · '+alt.start+' 层出发 · 每小时 '+reward(alt.value*3600/alt.seconds)+' · 约'+duration(alt.seconds):'';
      return label+'\n'+row.team.map((uid,i)=>member(members().get(String(uid)))+(row.copyNotes?.[i]?'（'+row.copyNotes[i]+'）':'')).join('、')+'\n从第'+row.start+'层出发 · '+endTxt+' · 预期 '+reward(row.value)+' · 约'+duration(row.seconds)+rate+extra;
    });
    const changes=Math.max(0,[...rounds.values()].filter(t=>t>0).length-1);
    const delay=changes*Math.min(60,Math.max(0,Number(changeMinutes)||0))*60;
    const elapsed=[...rounds.values()].reduce((sum,value)=>sum+value,0)+delay;
    const efficiency=elapsed?' · 每小时约 '+reward(result.income*3600/elapsed):'';
    return [ugDayLabel483(result,reset),(reset?.miss?'全路线 · ':'')+'预计 '+amount(floors)+' 层 · 并行约 '+duration(elapsed)+(delay?'（含换队 '+delay/60+' 分）':'')+efficiency,...lines.filter(Boolean)].join('\n\n');
  }
  return {day,current,perDay,runs,size,guard,get byUid(){return members()},bayOf,canPick,canFill,reason,can,pool,available,valid,unique,dailyKey,stamp,planStamp739,review739,fixedStamp646,freshXp646,freshWindow689,bayStamp560,matches,itinerary};
}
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
const wildSpecialNames=new Map([[479,'洛托姆'],[47901,'加热洛托姆'],[47902,'清洗洛托姆'],[47903,'结冰洛托姆'],[47904,'旋转洛托姆'],[47905,'切割洛托姆'],[442,'花岩怪'],[132,'百变怪'],[636,'燃烧虫'],[637,'火神蛾'],[610,'牙牙'],[611,'斧牙龙'],[612,'双斧战龙']]);
for(let i=0;i<25;i++)wildSpecialNames.set(20101+i,'未知图腾 '+String.fromCharCode(66+i));
wildSpecialNames.set(20126,'未知图腾 !');wildSpecialNames.set(20127,'未知图腾 ?');
for(let i=0;i<3;i++){wildSpecialNames.set(71001+i,'南瓜精（'+['小尺寸','大尺寸','特大尺寸'][i]+'）');wildSpecialNames.set(71101+i,'南瓜怪人（'+['小尺寸','大尺寸','特大尺寸'][i]+'）')}
let WILD_RARE_INDEX=new Map();
function setWildRareIndex(index){WILD_RARE_INDEX=index&&typeof index.has==='function'?index:new Map();return WILD_RARE_INDEX}
function wildPriority(id,myth=false){if(+id===235)return false;return wildSpecialNames.has(+id)||WILD_RARE_INDEX.has(+id)||!!myth}
function wildPoolOf(route,phase,weather,reg,t,buff=WBUFF,gifts=wildQuests,meta=WMETA){if(!route)return [];
  if(route.pools&&route.cb){const ph=route.indoor?'day':phase||'day';const wx=(route.indoor||!weather)?'clear':weather;const vk=route.cbs?wildVariantKey(route,t,meta):'';const CB=(vk&&route.cbs&&route.cbs[vk])||route.cb;
    let k=CB[ph+'|'+wx];if(k==null)k=CB[ph+'|clear'];if(k==null)k=0;const rows=questPool(route.pools[k]||[],route,ph,wx,reg,gifts);
    return wildBuffPool(rows.map(r=>({id:+r[0],w:+r[1],min:+r[2],max:+r[3]})),reg,buff)}
  return wildBuffPool(wildActivePool(route.pool,route.indoor?"day":phase,route.indoor?null:weather),reg,buff)}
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
// The compact wild data omits form parents. Resolve all form targets in
// its level-up chains before applying the regional dex ceiling.
const evolutionParents={41301:413,41302:413,42301:423,58601:586,58602:586,58603:586,59301:593,67001:670,67002:670,67003:670,67004:670,67801:678};
function wildStages(W,id,lv,reg){if(!W||!W.evo||lv==null)return [{id:+id,p:1}];
  const hi=(W.dexHi&&W.dexHi[reg])||151;const base=x=>W.forms?.[x]||evolutionParents[x]||x;
  const chain=[+id];let cur=+id;
  while(chain.length<3){const nx=(W.evo[cur]||[]).find(e=>base(e[0])<=hi&&e[1]<=lv);if(!nx)break;cur=+nx[0];chain.push(cur)}
  const odds=(W.stageOdds||[70,25,5]).slice(0,chain.length);const sum=odds.reduce((a,b)=>a+b,0)||1;
  return chain.map((c,i)=>({id:c,p:odds[i]/sum}))}
// 源码之后还会按固定随机流换雌性形态 / 彩粉蝶花纹
function wildForm(R,W,id,at){if(!W)return id;if(+id===666&&W.viv){return id}
  const f=W.female&&W.female[id];if(f&&R('female',at,0)<.5)return +f;return id}
function wildDecorate(R,W,sp,at,reg,buffs=WBUFF,patternZone){if(!sp||sp.myth)return sp;let st=wildStages(W,sp.id,sp.lv,reg);if(buffs&&reg){const q=st.map(s=>({id:s.id,p:s.p*wildBuffM(buffs,s.id,reg)})),t=q.reduce((a,b)=>a+b.p,0);if(t>0)st=q.map(s=>({id:s.id,p:s.p/t}))}const stages=st.map(s=>({id:s.id===666&&vivGroups[patternZone]?wildPattern(R,at,patternZone):wildForm(R,W,s.id,at),p:s.p}));
  sp.stages=stages;sp.base=sp.id;return sp}
function upcomingWild(R,wildN,pool,myth,mew,rate,n=24,W,reg){const out=[];if(!R||!pool)return out;for(let k=0;k<n;k++){const at=wildN+k;const sp=pickWildAt(R,at,pool,myth,mew);if(!sp)break;
  if(W)wildDecorate(R,W,sp,at,reg);
  out.push({step:k+1,at,id:sp.id,myth:!!sp.myth,shiny:R('wild',at,0)<rate,share:sp.share,lv:sp.lv,stages:sp.stages})}return out}
// 0.4.24：按「当前章节的各个野生格」逐格预测接下来几次野生遭遇（用于野生异色锁定的跨格指引）
// Some consecutive routes share a name but have different level ranges.
// Roamers replace a route slot even though they do not advance wildN.
const chapterRoutes=new WeakMap();
function wildRouteAt(chapter,nodes,i){
  const name=nodes?.[i]?.name;
  if(!name||!chapter)return null;
  let groups=chapterRoutes.get(chapter);
  if(!groups){
    groups=new Map();
    for(const route of chapter.routes||[]){
      if(!groups.has(route.nm))groups.set(route.nm,[]);
      groups.get(route.nm).push(route);
    }
    chapterRoutes.set(chapter,groups);
  }
  const routes=groups.get(name);
  if(!routes)return null;
  if(routes.length===1)return routes[0];
  let ordinal=0;
  for(let j=0;j<i;j++)if(nodes[j]?.type==='wild'&&nodes[j].name===name)ordinal++;
  for(const r of routes)if((ordinal-=r.wild)<0)return r;
  return routes.at(-1);
}
function upcomingWildNodes(R,wildN,nodes,start,chapter,phase,weather,rate,n=24,W,patternZone){
  const out=[],pools=new Map(); if(!R||!chapter||!Array.isArray(nodes))return out;
  for(let i=Math.max(0,start|0);i<nodes.length&&out.length<n;i++){
    const node=nodes[i]; if(!node||node.type!=='wild')continue; if(node.roamer)continue; // 游走传说格不耗 nextWild（源码 Za 时 xt=null）
    const route=wildRouteAt(chapter,nodes,i);if(!route)break;
    if(!pools.has(route))pools.set(route,wildPoolOf(route,phase,route.indoor?null:weather(route),chapter.reg));
    const pool=pools.get(route);
    const at=wildN+out.length, myth=chapter.myth||(W.myth&&W.myth[chapter.reg]);
    const sp=pickWildAt(R,at,pool,myth,W.mew||3e-4); if(!sp)break;
    wildDecorate(R,W,sp,at,chapter.reg,WBUFF,patternZone);
    out.push({step:out.length+1,at,id:sp.id,myth:!!sp.myth,shiny:R('wild',at,0)<rate,share:sp.share,lv:sp.lv,stages:sp.stages,node:i});
  } return out;
}
// 0.4.24（POK-17）：自动重置（刷超级石）和野生异色锁定的交接。锁定还要「先在别处再打 wait 只」且 wait 比安全余量大时，
// 自动重置照常刷（每只野生都只会让 wait 减 1，异色在 wait+窗口 只之后，绝不会在刷石头的章节里被提前打到）；
// 只剩 margin 只以内、或者已经到了切入/重开/目标章里前进等任何其它状态，就停刷让路给锁定。
function wildLockHandoff(guide,margin=3){if(!guide||guide.state!=='wait'||guide.here||!Number.isInteger(guide.wait))return {yield:true,gap:0};
  const m=Math.max(1,margin|0);return guide.wait>m?{yield:false,gap:guide.wait-m}:{yield:true,gap:0}}
// P-11: next.at 区间单调不变性缓存——只要 wildN 仍在 [start, at] 区间且 rate/seed 未变，下一只异色序号严格恒定，免重复扫 1000+ 次哈希
// One exact rolling sequence per trainer and rate. The HUD, period picker
// and route list share the prefix and only scan the missing tail.
const wildNextCache=new Map(),wildMapsCache=new Map();
function predictWildShiny(R,wildN,rate,max=200000){
  return predictWildShinies(R,wildN,rate,1,max)[0]||null;
}
function predictWildShinies(R,wildN,rate,count=5,max=200000){
  if(!R||!(rate>0))return [];
  const limit=Math.max(1,Math.min(20,(+count|0)||1));
  const key=R._seedTag&&max===200000?R._seedTag+'|'+rate:null;
  let memo=key&&wildNextCache.get(key);
  const diskKey=key&&!memo&&G.document?'251:wild:'+inputHash(key):null;
  if(diskKey){
    const row=forecast100.get(diskKey);
    if(row?.length>1)memo={start:row[0],ats:row.slice(1)};
  }
  // The live card looks ahead from the next shiny while the planner may
  // still need today's first one. Keep both ends of one verified interval.
  // Never bridge an unscanned gap or infer hits before a rewind.
  const joined=memo&&wildN>=memo.start&&wildN<=memo.ats.at(-1)+1;
  let from=0;
  let ats=joined?memo.ats:[];
  while(from<ats.length&&ats[from]<wildN)from++;
  if(joined&&ats.length-from<limit)ats=ats.slice();
  let cur=ats.length?ats[ats.length-1]+1:wildN;
  while(ats.length-from<limit){
    let k=0;
    while(k<max&&!(R('wild',cur+k,0)<rate))k++;
    if(k>=max)break;
    ats.push(cur+k);
    cur+=k+1;
  }
  const result=ats.slice(from,from+limit).map(at=>({left:at-wildN+1,at}));
  if(key&&ats.length&&(!joined||ats.length!==memo.ats.length||diskKey)){
    let start=joined?memo.start:wildN;
    if(ats.length>40)start=ats.splice(0,ats.length-40).at(-1)+1;
    if(!memo&&wildNextCache.size>=64)wildNextCache.delete(wildNextCache.keys().next().value);
    wildNextCache.set(key,{start,ats});
    if((!memo||start<memo.start||ats.at(-1)>memo.ats.at(-1))&&G.document)
      forecast100.put(diskKey||'251:wild:'+inputHash(key),[start,...ats]);
  }
  return result;
}
// 从章节开头进入时，目标小地图所覆盖的野生序号；训练家不占野生序号。
// 0.4.24：游戏 Da() 进章时按当时的潮汐（每 3 小时涨落：floor(t/3h)%2===0 为退潮）和昼夜跳过 tide/day/night 段，
// 跳过的段不出野生格，不占野生序号。
function wildLowTide(t){return Math.floor((Number.isFinite(+t)?+t:Date.now())/(3*3600e3))%2===0}
function wildIsNight(t){const h=new Date(Number.isFinite(+t)?+t:Date.now()).getHours();return h>=20||h<8}
function wildRouteActive(r,t){if(!r)return false;if(r.tide&&(r.tide==='low')!==wildLowTide(t))return false;if((r.night||r.day)&&wildIsNight(t)!==!!r.night)return false;return true}
const zoneClimates=[{"rain":7,"storm":1.5},{"rain":7,"snow":1,"storm":2},{"rain":9,"storm":2.5},{"rain":8,"snow":2,"storm":2},{"rain":8,"storm":2},{"rain":7,"storm":1.5},{"rain":6,"storm":2},{"rain":10,"storm":2.5},{"rain":2,"snow":1,"storm":0.5},null,null,null,null,null,{"rain":4,"storm":1},{"rain":6,"storm":1.5},{"rain":7,"storm":1.5},{"rain":7,"storm":1.5},{"rain":7,"storm":2},{"rain":2,"storm":0.5},{"rain":7,"snow":1,"storm":2},{"rain":2,"storm":0.5},{"rain":2},{"rain":7,"snow":2,"storm":2},{"rain":4,"snow":2,"storm":1},null,null,null,null,null,{"rain":4,"storm":1.5,"snow":4},{"rain":8,"sun":8,"storm":2},{"rain":5,"sun":3,"storm":1.5},{"rain":6,"sun":6,"storm":2},{"rain":4,"sun":7,"storm":1.5,"ash":4},{"sun":3,"rain":5,"storm":1.5},{"sand":6,"sun":7,"rain":1,"storm":0.5},{"rain":15,"sun":5,"storm":4.5},{"rain":8,"sun":5,"storm":2,"fog":3,"snow":1},{"rain":6,"sun":5,"storm":1.5},{"rain":3,"sun":1,"storm":1},{"rain":12,"sun":4,"storm":4},{"sun":3,"rain":1,"storm":0.5},null,null,null,null,null,{"rain":9,"sun":3.5,"storm":2.5},{"rain":16,"sun":4.75,"storm":5},{"rain":8,"sun":2.5,"snow":4,"storm":1.5},{"rain":12,"sun":3,"storm":1.5,"fog":1},{"rain":20,"sun":5.5,"storm":3,"fog":2},{"fog":6,"rain":6,"sun":1,"snow":2,"storm":1.5},{"sun":2.5,"rain":7,"storm":2.5},{"snow":16,"blizzard":17},{"rain":2,"sun":0.5},{"snow":8,"blizzard":1,"fog":1,"rain":3,"sun":0.5,"storm":1},{"sun":5,"rain":6,"storm":2.5},{"rain":3,"sun":0.5,"storm":1},null,null,null,null,null,{"rain":5,"sun":2.5,"snow":2,"storm":1.5,"ash":3,"sand":4},{"rain":7,"sun":6,"storm":1,"fog":4},{"rain":6,"sun":5,"storm":1},{"rain":10,"sun":3,"storm":2},{"sand":9,"sun":2},{"sand":4,"sun":6,"rain":6,"storm":1},{"rain":4,"storm":1,"sun":1},{"rain":4,"sun":4,"storm":1},{"snow":6,"rain":6,"blizzard":0.6,"sun":1},{"rain":14,"fog":2,"snow":4,"blizzard":0.3,"sun":1,"storm":0.5},{"rain":6,"sun":5,"storm":1},{"rain":2,"sun":2,"storm":0.5},null,null,null,null,null,null,{"rain":19,"sun":19,"storm":5,"fog":4},{"rain":9,"sun":7,"storm":2},{"rain":8,"sun":5,"storm":0.5},{"rain":11,"sun":8,"storm":2.5},{"sun":6,"rain":7,"storm":2.5,"sand":4},{"rain":7,"sun":5,"storm":2},{"sun":7,"rain":4,"storm":1},{"sand":10,"sun":4,"rain":4},{"rain":7,"fog":2,"storm":2,"sun":1},{"rain":9,"sun":5,"storm":1,"snow":4,"blizzard":1},{"rain":4,"sun":2},{"rain":13,"sun":3,"snow":3,"storm":1.5,"fog":4},{"fog":3,"rain":6,"sun":3,"storm":1},null,null,null,null,null,{"rain":4,"sun":3,"storm":0.5}];
const zoneTerrain={forest:[151,251,386,640,492,49201],mountain:[250,483,484,643,644,384],beach:[494],prairie:[645,64101,64201,64501]};
// Only the deterministic weather roll is shared. Keep roaming, night,
// event unlocks and active berry checks live even within the same hour.
const zoneRolls739=new Map();
function zoneChance(key){
  const cached=zoneRolls739.get(key);
  if(cached!==undefined)return cached;
  let hash=2166136261;
  for(const char of key)hash=Math.imul(hash^char.charCodeAt(0),16777619);
  hash=Math.imul(hash^(hash>>>16),2246822507);
  hash=Math.imul(hash^(hash>>>13),3266489909);
  const value=((hash^(hash>>>16))>>>0)/4294967296;
  if(zoneRolls739.size>=4096)zoneRolls739.clear();
  zoneRolls739.set(key,value);
  return value;
}
function chapterSky(chapter,slot,night,climate){
  const key='ch'+chapter;
  let streak=0;
  while(streak<64&&zoneChance(key+'|'+(slot-streak))<0.54)streak++;
  if(streak%2===0)return null;
  const choices=Object.entries(climate).filter(([name])=>!night||name!=='sun');
  let roll=zoneChance(slot+'|'+key)*choices.reduce((total,entry)=>total+entry[1],0);
  return choices.find(entry=>(roll-=entry[1])<=0)?.[0]||null}
// DAYTIME uses the device clock. The UI always formats absolute times in UTC+8.
function wildPhaseAt(t=Date.now(),unlocked){
  if(unlocked===0)return 'day';
  const hour=new Date(t).getHours();
  return hour<8||hour>=20?'night':hour<10?'morning':'day';
}
// Only verified ordinary wild routes. The single-use quest encounter is never a target.
// One verified route per extra target. Phase and weather are both local route constraints.
const huntExtras=[
  [390,'小火焰猴',48,'Route 201','201号道路','night'],
  [387,'草苗龟',48,'Route 202','202号道路','day'],
  [393,'波加曼',48,'Lac Vérité','心齐湖','rainstorm'],
  [1,'妙蛙种子',0,'Forêt de Jade','常青森林','day'],
  [4,'小火龙',1,'Route 3','3号道路','night'],
  [7,'杰尼龟',0,'Route 1','1号道路','rain'],
  [152,'菊草叶',14,'Routes 30-31','30–31号道路','day'],
  [155,'火球鼠',14,'Route 29','29号道路','night'],
  [158,'小锯鳄',14,'Routes 30-31','30–31号道路','rain'],
  [252,'木守宫',31,'Route 101','101号道路','day'],
  [255,'火稚鸡',31,'Routes 102-103','102–103号道路','night'],
  [258,'水跃鱼',31,'Route 104','104号道路','rainstorm'],
  [495,'藤藤蛇',68,"Forêt d'Empoigne",'矢车森林','day'],
  [498,'暖暖猪',69,'Désert Délassant','荒野名胜区','sun'],
  [501,'水水獭',67,'Route 3','3号道路','rain'],
  [650,'哈力栗',84,'Route 2','2号道路','day'],
  [653,'火狐狸',84,'Forêt de Neuvartault','白檀森林','sun'],
  [656,'呱呱泡蛙',84,'Route 3','3号道路','rain'],
  [570,'索罗亚',68,"Forêt d'Empoigne",'矢车森林','night'],
  [636,'燃烧虫',69,'Désert Délassant','荒野名胜区','sun','egg:636'],
  [610,'牙牙',72,'Grotte Parsemille','吹寄洞穴','all','axew-nest']
];
const extraRules=huntExtras.map(([id,name,chapter,route,place,mode,key])=>({
  id,chapter,route,place,key,
  climate:chapter===69?['sand','sun']:id===610?[]:chapter<31?['rain','storm']:['rain','sun','storm'],
  phase:['day','night'].includes(mode)?mode:null,
  skies:mode==='rainstorm'?['rain','storm']:['sun','rain'].includes(mode)?[mode]:null,
  hint:({day:'非夜间',night:'夜间',sun:'大晴天',rain:'雨天',rainstorm:'雨或雷暴',all:'全天'})[mode]
}));
const spotNames=[[446,'小卡比兽'],[412,'结草儿·草木蓑衣'],[41201,'结草儿·砂土蓑衣'],[41202,'结草儿·垃圾蓑衣'],
  [415,'三蜜蜂'],[420,'樱花宝'],[190,'长尾怪手'],[214,'赫拉克罗斯'],[265,'刺尾虫'],[349,'丑丑鱼']];
const spotRules=[
  [34,117],[35,114],[37,118],[37,119],[37,120],[50,'Mont Couronné','天冠山'],
  [49,'Pré de Floraville','花苑花田'],[49,'Route 205 (sud)','205号道路南段'],[49,'Les Éoliennes','山谷发电厂'],
  [49,'Forêt Vestigion','百代森林'],[50,206],[50,208],[50,'Square Paisible','互动广场'],[51,209],
  [51,'Route 210 (sud)','210号道路南段'],[51,215],[52,214],[52,'Route 212 (nord)','212号道路北段'],[53,211],[53,218]
].flatMap(([chapter,n,label],i)=>{
  const spot=i<5?0:i===5?1:2,route=label?n:'Route '+n,place=label||n+'号道路';
  const burmy=n===206||n===211?41201:n==='Square Paisible'?41202:412;
  return (spot===2?[446,burmy,415,420,190,214,265]:[349]).map(id=>({
    id,chapter,route,place,spot,climate:n==='Mont Couronné'?[]:n==='Square Paisible'?['rain','sun']:['rain','sun','storm',...([206,211].includes(n)?['snow']:[])],
    hint:['丰缘轮换','天冠山固定','甜甜蜜轮换'][spot]
  }));
});
function spotWindows(W,id,now,front=Infinity,limit=3){
  const rules=spotRules.filter(r=>r.id===id&&r.chapter<=front),rows=[];
  if(!rules.length||!W?.spots)return rows;
  const day=wDayParis(now),hour=3600000;
  // Local midnight in Paris can move one hour in either direction.
  for(let i=0,start=now;i<35&&rows.length<limit;i++){
    let end=(day+i+1)*86400000-2*hour;
    if(wDayParis(end)===day+i)end+=hour;
    for(const r of rules){
      const zone=wSpotZone(W.spots[r.spot],day+i);
      if(zone.split('|')[0]===r.route&&(r.spot!==1||!i))rows.push({rule:r,start,end:r.spot===1?now+14*86400000:end});
    }
    start=end;
  }
  return rows;
}
const gardenNames=[[352,'变隐龙'],[311,'正电拍拍'],[312,'负电拍拍']];
const huntRoutes=[
  ...spotRules,
  ...gardenNames.map(([id])=>({id,chapter:52,route:'Jardin Trophée',place:'自豪的后院',hint:'后院追加池',climate:['rain','sun','storm']})),
  ...extraRules,
  ...rotomRoutes,
  {id:479,chapter:92,climate:[],key:'rotom-tv',route:'Hôtel Désolation',place:'荒废酒店',hint:'全天'},
  {id:442,chapter:51,climate:['rain','sun','storm'],key:'spiritomb',phase:'night',route:'Route 209',place:'209号道路',hint:'夜间'},
  ...[20126,20127].flatMap(id=>[
    {id,chapter:15,climate:['rain','storm'],route:"Ruines d'Alpha",place:'阿露福遗迹',skies:['storm'],hint:'雷暴'},
    {id,chapter:51,climate:['rain','sun','storm'],route:'Ruines de Bonville',place:'随意遗迹',phase:'night',skies:['storm'],hint:'夜间雷暴'}
  ]),
  ...[71003,71002,71001].map(id=>({id,chapter:92,climate:['rain','sun','storm'],route:'Route 16',place:'16号道路',phase:'night',hint:'夜间'})),
  {id:113,chapter:51,climate:['rain','sun','storm'],route:'Route 209',place:'209号道路',hint:'全天'},
  {id:235,chapter:15,climate:['rain','storm'],route:"Ruines d'Alpha",place:'阿露福遗迹',hint:'全天'}
];
const huntIds=[...new Set(huntRoutes.map(x=>x.id))];
// A first encounter is a specific generated node, separate from a later
// wild shiny roll. The unrelated question-mark tiles are not evidence.
const firstEvents=[...rotomRoutes,{...huntRoutes.find(r=>r.id===442),place:'灵魂之塔'},...huntRoutes.filter(r=>r.id===610||r.id===636)];
const soulDex=[92,93,94,200,429,302,353,354,355,356,477,292,425,426,478,479];
// A second '?' only matters next to the matching one-time encounter.
function eventPair(rule,nodes,i){
  if(![47901,47903,47904,47905].includes(rule.id))return false;
  return [nodes[i-1],nodes[i+1]].some(n=>n?.name===rule.route&&!n.chapterBoss&&!n.phenom&&!n.legend&&!n.raid&&
    (['item','berry','gift','static','riddle'].includes(n.type)||n.type==='wild'&&n.special));
}
// Never postpone a target that is already on the board. Only gate travel
// and restarts. Re-run this guard at the actual click, including after awaits.
function eventArrival(rule,a,s,now,plan,chapters){
  if(plan.act!=='go'&&plan.act!=='reset')return plan;
  const reg=i=>chapters?.find(c=>c.i===i)?.reg;
  const same=a.chapter===rule.chapter||!!reg(a.chapter)&&reg(a.chapter)===reg(rule.chapter);
  const move=s.stonePace108?.moves?.[same?'same':'cross'];
  const ms=move?.ms>0&&move.ms<=15000&&move.at<=now&&now-move.at<1800000?move.ms:same?1800:5000;
  const at=now+ms+800;
  if(!rotomActive(rule,wildPhaseAt(at),rotomWeather(rule.chapter,rule.route,at,s.roam,s)))
    return {act:'wait',why:'预计切图时条件已变，保留预约',defer:true};
  return plan;
}
function firstEventPlan(rule,a,s,now,shiny=false,repeat=false,pairOnly=false){
  const wait=why=>({act:'wait',why}),stop=why=>({act:'stop',why});
  if(!a||!s||!Array.isArray(a.nodes)||!a.nodes.length)return wait('等地图同步');
  const label=huntNames.get(rule.id);
  const done=!!(a.gifts?.[rule.key]||s.wildGifts?.[rule.key]);
  if(done&&!repeat)return stop(label+'首次事件已完成，可选闪光狙击');
  if(rule.key&&!done&&repeat)return stop('首次事件还未完成');
  if(a.event||a.zone||a.league||a.tower||a.paused||a.pending)return wait('等待冒险恢复');
  if(!Number.isInteger(a.unlocked)||rule.chapter>a.unlocked)return stop('目标章节未解锁');
  if(shiny||a.battle?.enemies?.some(m=>m.shiny))return wait('正在打异色');
  if(!repeat&&a.chapter===rule.chapter){
    const i=a.nodes.findIndex(n=>n?.type==='static'&&n.once===rule.key&&+n.id===rule.id);
    if(i>=0&&i>=a.node){
      if(i===a.node)return wait('已到目标，等捕获结果');
      const pair=eventPair(rule,a.nodes,i);
      if(pair||!pairOnly||![47901,47903,47904,47905].includes(rule.id))
        return wait('已找到目标 · 第 '+(i+1)+' 格'+(pair?' · 双问号':''));
    }
  }
  if(a.battle&&a.battle.kind!=='wild')return wait('等战斗结束');
  const registered=id=>s.dexCaught?.includes(id)||s.dexLost?.includes(id);
  if(!repeat&&rule.id===610){
    const n=Math.max(0,s.items?.['axew-fang']||0);
    if(a.chapter===rule.chapter&&n<10){
      const i=a.nodes.findIndex((node,i)=>i>=a.node&&node?.type==='item'&&node.find?.item==='axew-fang');
      if(i>=0)return wait('断牙 '+n+'/10 · 等第 '+(i+1)+' 格拾取');
      return {act:'reset',why:'断牙 '+n+'/10 · 本轮没有可拾取的断牙'};
    }
  }else if(!repeat&&rule.id===636){
    if(!s.story?.badges?.includes('Maître Unys'))return stop('先成为合众冠军');
    if(a.chapter===rule.chapter){
      const i=a.nodes.findIndex((node,i)=>i>=a.node&&node?.type==='item'&&node.name===rule.route&&!node.find);
      if(i>=0)return wait('保留荒野名胜区物品格，等燃烧虫蛋结算');
    }
  }else if(!repeat&&rule.id===442){
    if(soulDex.some(id=>!registered(id)))return stop('鬼盆栽还缺幽灵图鉴');
    if(!(s.items?.soul>=108))return stop('鬼盆栽需要 108 个灵魂');
  }else if(!repeat&&rule.id!==479&&!registered(479))return stop('先捕获普通洛托姆');
  const sky=rotomWeather(rule.chapter,rule.route,now,s.roam,s);
  if(!rotomActive(rule,wildPhaseAt(now),sky))return wait('等'+rule.hint+' · '+rule.place);
  if(a.chapter!==rule.chapter)return {act:'go',why:'前往'+rule.place};
  if(repeat){
    let last=-1;
    for(let i=0;i<a.nodes.length;i++)if(a.nodes[i]?.type==='wild'&&a.nodes[i].name===rule.route)last=i;
    if(last<0)return wait('本轮未识别到'+rule.place+'野生格');
    if(a.node<=last)return {...wait('刷'+rule.place+' · 第 '+(last+1)+' 格后重开'),wildEnd:last};
    return {act:'reset',why:'已过最后一格，重开'};
  }
  return {act:'reset',why:pairOnly?'等本路线双问号，重开':'本轮没有可用的目标事件，重开'};
}
const TIDE_MS555=3*3600000;
function lowTide555(t=Date.now()){return Math.floor(+t/TIDE_MS555)%2===0}
const itemResetRules555=[
  {key:'orbs',label:'金刚宝玉＋白玉宝玉',cat:'legend',chapter:50,chapters:[50,57],reg:'sinnoh',routes:['Mont Couronné'],place:'天冠山',keys:['adamant-orb','lustrous-orb'],names:{'adamant-orb':'金刚宝玉','lustrous-orb':'白玉宝玉'},owns:[480,481,482],ownsNote:'需持有由克希、艾姆利多、亚克诺姆',rateNote:'各 5% · 唤醒帝牙卢卡与帕路奇亚'},
  {key:'gracidea',label:'葛拉西蒂亚花',cat:'legend',chapter:49,chapters:[49],reg:'sinnoh',routes:['Pré de Floraville'],place:'花苑镇花田',keys:['gracidea'],names:{gracidea:'葛拉西蒂亚花'},owns:[492],ownsNote:'需持有谢米',team:[492],teamNote:'请先把谢米放入出战队伍',day:true,rateNote:'白天携谢米必得 · 天空形态'},
  {key:'unova-stones',label:'光明石＋黑暗石',cat:'legend',chapter:69,chapters:[69],reg:'unova',routes:['Château Enfoui'],place:'古代城堡',keys:['light-stone','dark-stone'],names:{'light-stone':'光明石','dark-stone':'黑暗石'},badge:'Maître Unys',badgeNote:'先成为合众冠军',rateNote:'各 5% · 唤醒莱希拉姆与捷克罗姆'},
  {key:'reveal-glass',label:'现形镜',cat:'legend',chapter:83,chapters:[83],reg:'unova',routes:['Route 14'],place:'合众14号道路',keys:['reveal-glass'],names:{'reveal-glass':'现形镜'},owns:[645],ownsNote:'需持有土地云',rateNote:'10% · 三云灵兽形态'},
  {key:'egg:490',label:'玛纳霏的蛋',cat:'legend',chapter:59,chapters:[59,58,65],reg:'sinnoh',routes:['Chenal 223','Chenal 220','Chenal 226'],place:'223号水道',keys:['egg:490'],names:{'egg:490':'玛纳霏的蛋'},badge:'Maître Sinnoh',badgeNote:'先成为神奥冠军',eggs:20,rateNote:'冠军后孵满20蛋出物品格必得，首颗蛋不会孵出异色，无需异色树果'},
  {key:'egg:490:shiny',label:'玛纳霏第二颗蛋（必闪/补普）',cat:'legend',chapter:59,chapters:[59,58,65],reg:'sinnoh',routes:['Chenal 223','Chenal 220','Chenal 226'],place:'223号水道',keys:['egg:490:shiny'],names:{'egg:490:shiny':'玛纳霏第二颗蛋'},badge:'Maître Sinnoh',badgeNote:'先成为神奥冠军',after:490,afterNote:'先孵出并登记玛纳霏',eggs:100,team:[490],teamNote:'请先把玛纳霏放入出战队伍',rateNote:'孵出玛纳霏后再孵满100蛋、携玛纳霏走神奥水路必得（已有全异色则出普通，无需异色树果）'},
  {key:'egg:636',label:'燃烧虫的蛋',cat:'legend',chapter:69,chapters:[69],reg:'unova',routes:['Désert Délassant'],place:'荒野名胜区',keys:['egg:636'],names:{'egg:636':'燃烧虫的蛋'},badge:'Maître Unys',badgeNote:'先成为合众冠军',skies:['sun'],skyRoute:'Désert Délassant',rateNote:'大晴天必出物品格获得'},
  {key:'axew-fang',label:'牙牙断牙与巢穴',cat:'once',kind:'axew',chapter:72,chapters:[72],reg:'unova',routes:['Grotte Parsemille'],place:'吹寄洞穴',keys:['axew-nest'],names:{'axew-nest':'牙牙巢穴'},rateNote:'10%刷满10个断牙后触发牙牙'},
  {key:'zygarde-cell',label:'基格尔德细胞',cat:'legend',kind:'cells',chapter:84,chapters:Array.from({length:18},(_,i)=>84+i),reg:'kalos',place:'卡洛斯第1章草丛',owns:[716,717],ownsNote:'需持有哲尔尼亚斯与伊裴尔塔尔',need:100,rateNote:'卡洛斯野生战 5% · 集齐100个解锁基格尔德'},
  {key:'deep-sea-tooth',label:'深海之牙',cat:'once',chapter:33,chapters:[33],reg:'hoenn',routes:['Épave'],place:'弃船',keys:['deep-sea-tooth'],names:{'deep-sea-tooth':'深海之牙'},rateNote:'10% · 珍珠贝进化猎斑鱼'},
  {key:'prism-scale',label:'美丽鳞片',cat:'once',chapter:39,chapters:[39],reg:'hoenn',routes:['Salle de glace'],place:'浅滩洞穴冰之房',keys:['prism-scale'],names:{'prism-scale':'美丽鳞片'},lowTide:true,rateNote:'退潮时段 10% · 丑丑鱼进化美纳斯'},
  {key:'deep-sea-scale',label:'深海鳞片',cat:'once',chapter:40,chapters:[40],reg:'hoenn',routes:['Fonds marins'],place:'海底',keys:['deep-sea-scale'],names:{'deep-sea-scale':'深海鳞片'},rateNote:'10% · 珍珠贝进化樱花鱼'},
  {key:'whipped-dream',label:'泡沫奶油',cat:'once',chapter:85,chapters:[85],reg:'kalos',routes:['Illumis (Avenue)'],place:'密阿雷市大道',keys:['whipped-dream'],names:{'whipped-dream':'泡沫奶油'},rateNote:'10% · 绵绵泡芙进化胖甜妮'},
  {key:'sachet',label:'香袋',cat:'once',chapter:86,chapters:[86],reg:'kalos',routes:['Palais Chaydeuvre'],place:'巴尔法姆香殿',keys:['sachet'],names:{sachet:'香袋'},rateNote:'10% · 粉香香进化芳香精'}
];
function itemGiftDone555(key,snap,live){
  return !!(live?.adv?.gifts?.[key]||snap?.wildGifts?.[key]);
}
function itemTotal555(item,snap,live){
  if(live?.items||live?.link?.stash?.items){
    // The game uses keyHeld for cells and the current bag's itemCount for fangs.
    const extra=item==='zygarde-cell'?(+live.link?.stash?.items?.[item]||0):0;
    return Math.max(0,(+live.items?.[item]||0)+extra);
  }
  return Math.max(0,+snap?.items?.[item]||0);
}
function itemMonId555(m){
  return m?.id??m?.i??m?.[7]?.id??m?.[1];
}
function sameTaste583(a,b){
  if(a===b)return true;
  if(!a||!b||typeof a!=='object'||typeof b!=='object')return false;
  if(a.n!==b.n||a.h!==b.h)return false;
  if(!a.up&&!b.up&&!a.sw&&!b.sw){
    let ca=0,cb=0;
    for(const k in a){ca++;if(a[k]!==b[k])return false}
    for(const _ in b)cb++;
    return ca===cb;
  }
  return JSON.stringify(a)===JSON.stringify(b);
}
function sameMonNoXp583(a,b){
  if(a===b)return true;
  if(!a||!b)return false;
  if(a.u!==b.u||a.i!==b.i||a.l!==b.l||a.s!==b.s||a.r!==b.r||a.w!==b.w||a.td!==b.td||a.fav!==b.fav||a.c!==b.c)return false;
  let ca=0,cb=0;
  for(const k in a){
    ca++;
    if(k==='x')continue;
    const x=a[k],y=b[k];
    if(x!==y){
      if(k==='taste'){if(!sameTaste583(x,y))return false}
      else if(!x||!y||typeof x!=='object'||typeof y!=='object'||JSON.stringify(x)!==JSON.stringify(y))return false;
    }
  }
  for(const _ in b)cb++;
  return ca===cb&&('x' in a)===('x' in b);
}
// Only worker snapshots are immutable. An acknowledged XP-only patch may share
// membership with its predecessor without retaining old mon records.
// Quick filters and visible scores ignore only within-level XP. Keep their
// tokens separate from the broader membership check used by the reset page.
const quickBoxes693=new WeakMap();
function quickBox693(rows){
  if(!Array.isArray(rows))return null;
  let key=quickBoxes693.get(rows);
  if(!key)quickBoxes693.set(rows,key={});
  return key;
}
const resetBoxes672=new WeakMap();
function resetBox672(rows,prev,changes){
  if(!Array.isArray(rows))return null;
  let key=resetBoxes672.get(rows);
  if(!key){
    const quick=quickBoxes693.get(prev);
    if(quick&&rows.length===prev.length&&changes.every(([i,m])=>sameMonNoXp583(prev[i],m)))
      quickBoxes693.set(rows,quick);
    const before=resetBoxes672.get(prev);
    const same=before&&rows.length===prev.length&&changes.every(([i,m])=>{
      const p=prev[i];
      return p&&m&&p.u===m.u&&p.i===m.i&&p.w===m.w&&p.link89===m.link89;
    });
    key=same?before:{};
    resetBoxes672.set(rows,key);
  }
  return key;
}
function itemOwns555(ids,snap,live){
  // A newer raw save replaces the worker's box. The client's owns() includes
  // the nursery and dispatched members but not loaned allies or other forms.
  const raw=live?.mons??live?.mz?.m;
  if(Array.isArray(raw))return ids.every(id=>raw.some(m=>itemMonId555(m)===id)||
    live.pension?.mons?.some(p=>itemMonId555(p?.mon)===id)||
    live.under?.slots?.some(slot=>slot?.mons?.some(m=>!m?.lent&&itemMonId555(m)===id)));
  if(live?._fresh||!Array.isArray(snap?.mons))return false;
  return ids.every(id=>snap.mons.some(m=>itemMonId555(m)===id));
}
function itemInTeam555(ids,snap,live){
  const road=live?.questRoad672??live?.road;
  const team=Array.isArray(road)&&road.length?road:live?.team??snap?.team;
  if(!Array.isArray(team)||!team.length)return false;
  const raw=live?.mons??live?.mz?.m;
  const pool=Array.isArray(raw)?raw:live?._fresh?null:snap?.mons;
  if(!Array.isArray(pool))return false;
  return ids.every(target=>pool.some(m=>{
    if(itemMonId555(m)!==target||!team.includes(m.uid??m.u??m[7]?.uid??m[0]))return false;
    if(m.w&&m.w!=='box'&&m.w!=='candy')return false;
    if(Array.isArray(raw)){
      const to=live.link?.to;
      if(!to)return true;
      const reg=m.reg??m[7]?.reg??live.mz?.r?.[m[4]]??'kanto';
      return ((reg==='kanto2'?'johto':reg)===to)===(live.link.side==='to');
    }
    return !snap?.towerInput?.to||!!m.link89===(snap.linkSide==='to');
  }));
}
function itemHasBadge555(badge,snap,live){
  const b=live?.adv?.badges??snap?.story?.badges;
  return Array.isArray(b)?b.includes(badge):!!b?.[badge];
}
function itemWindow555(rule,snap,now){
  if(rule.day&&wildPhaseAt(now)==='night'){
    const d=new Date(now);
    if(d.getHours()>=20)d.setDate(d.getDate()+1);
    d.setHours(8,0,0,0);
    return {ok:false,reason:'等白天时段（08:00–20:00）携谢米前往'+rule.place,nextAt:d.getTime()};
  }
  if(rule.lowTide&&!lowTide555(now)){
    return {ok:false,reason:'等退潮时段 · '+rule.place,nextAt:(Math.floor(+now/TIDE_MS555)+1)*TIDE_MS555};
  }
  if(rule.skies){
    const route=rule.skyRoute||rule.routes?.[0];
    const cur=rotomWeather(rule.chapter,route,now,snap?.roam,snap);
    if(!rule.skies.includes(cur)){
      const baseHour=Math.floor(+now/3600000)*3600000;
      let nextAt=null;
      for(let h=1;h<=72;h++){
        const at=baseHour+h*3600000;
        if(rule.skies.includes(rotomWeather(rule.chapter,route,at,snap?.roam,snap))){nextAt=at;break}
      }
      return {ok:false,reason:'等大晴天 · '+rule.place,nextAt};
    }
  }
  return {ok:true,reason:'',nextAt:null};
}
function itemGate555(rule,snap,live){
  if(rule.badge&&!itemHasBadge555(rule.badge,snap,live))return rule.badgeNote;
  if(rule.owns&&!itemOwns555(rule.owns,snap,live))return rule.ownsNote;
  if(rule.after){
    const known=live?._fresh?live.dex?.[rule.after]:live?.dex?.[rule.after]||
      snap?.dexCaught?.includes(rule.after)||snap?.dexShiny?.includes(rule.after)||snap?.dexLost?.includes(rule.after);
    if(!known)return rule.afterNote;
  }
  if(rule.after&&rule.eggs&&!Number.isFinite(live?.stats?.hatched))return '等待同步玛纳霏孵蛋进度';
  if(rule.eggs&&Number.isFinite(live?.stats?.hatched)){
    const qf=live?.adv?.questFrom?.[rule.key];
    const hatched=Number.isFinite(qf)?Math.max(0,live.stats.hatched-qf):0;
    if(hatched<rule.eggs)return (rule.after?'获得玛纳霏后再孵 ':'成为神奥冠军后再孵 ')+rule.eggs+' 颗蛋（'+hatched+'/'+rule.eggs+'）';
  }
  if(rule.team&&!itemInTeam555(rule.team,snap,live))return rule.teamNote;
  return '';
}
function itemResetRows555(snap,live,now=Date.now()){
  const out=[];
  const unlocked=Number.isInteger(live?.adv?.unlocked)?live.adv.unlocked:snap?.story?.unlocked;
  if(!Number.isInteger(unlocked))return out;
  const ci=live?.adv?.chapter;
  for(const rule of itemResetRules555){
    if(unlocked<rule.chapter)continue;
    let missing=null,cells=0,fangs=0;
    if(rule.kind==='cells'){
      cells=itemTotal555('zygarde-cell',snap,live);
      if(cells>=rule.need)continue;
    }else{
      missing=rule.keys.filter(k=>!itemGiftDone555(k,snap,live));
      if(!missing.length)continue;
      if(rule.kind==='axew')fangs=Math.min(10,itemTotal555('axew-fang',snap,live));
    }
    const gate=itemGate555(rule,snap,live);
    const win=itemWindow555(rule,snap,now);
    if(gate||!win.ok){
      out.push({
        itemKey:rule.key,
        v:'look:item:'+rule.key,
        preview304:true,
        reason:gate||win.reason,
        nextAt:win.ok?null:win.nextAt,
        desc:[rule.place,gate,!win.ok?win.reason:'',rule.rateNote].filter(Boolean).join(' · '),
        rule
      });
      continue;
    }
    const here=Number.isInteger(ci)&&rule.chapters.includes(ci);
    const title=rule.kind==='cells'?'基格尔德细胞 '+cells+'/100':
      rule.kind==='axew'?(fangs<10?'牙牙断牙 '+fangs+'/10':'牙牙巢穴 10/10'):
      missing.map(k=>rule.names?.[k]||rule.label).join('＋');
    out.push({
      itemKey:rule.key,
      v:'item:'+rule.key,
      t:'🔑 '+title+' · '+rule.place,
      desc:rule.place+' · '+rule.rateNote,
      section:here?'🔑 传说与一次性道具 · 本章':'🔑 传说与一次性道具',
      here,
      itemHere555:here,
      chapter:here?ci:rule.chapter,
      reg:rule.reg,
      preview304:false,
      rule
    });
  }
  return out;
}
function itemResetPlan555(targetKey,live,snap,now=Date.now(),shinyNow=false){
  const wait=(why,extra)=>({act:'wait',why,...extra}),stop=(why,completed=false)=>({act:'stop',why,completed});
  const rule=itemResetRules555.find(r=>r.key===targetKey);
  if(!rule)return stop('未识别的道具目标');
  const a=live?.adv;
  if(!a||!Array.isArray(a.nodes))return wait('等地图同步');
  if(rule.kind==='cells'){
    const cells=itemTotal555('zygarde-cell',snap,live);
    if(cells>=rule.need)return stop('🎉 基格尔德细胞已集齐 100/100',true);
  }else{
    const missing=rule.keys.filter(k=>!itemGiftDone555(k,snap,live));
    if(!missing.length)return stop('🎉 已获得'+rule.label,true);
  }
  if(shinyNow||a.battle?.enemies?.some(m=>m?.shiny)||a.battle?.roam)return wait('正在打异色，打完再继续');
  if(a.event||a.zone||a.league||a.tower||a.paused||a.pending)return wait('等待冒险恢复');
  const unlocked=Number.isInteger(a.unlocked)?a.unlocked:snap?.story?.unlocked;
  if(!Number.isInteger(unlocked)||unlocked<rule.chapter)return stop('目标章节未解锁');
  const gate=itemGate555(rule,snap,live);
  if(gate)return stop(gate);
  const win=itemWindow555(rule,snap,now);
  if(!win.ok)return wait(win.reason,{nextAt:win.nextAt});
  if(!rule.chapters.includes(a.chapter)){
    if(a.battle&&a.battle.kind!=='wild')return wait('等当前战斗结束再前往'+rule.place);
    return {act:'go',chapter:rule.chapter,reg:rule.reg,why:'前往'+rule.place};
  }
  if(!a.nodes.length)return wait('等地图载入');
  const curNode=Number.isInteger(a.node)?a.node:0;
  if(rule.kind==='cells'){
    const cells=itemTotal555('zygarde-cell',snap,live);
    let wilds=0,cost=0,bestStop=-1,bestRate=-1;
    for(let i=0;i<a.nodes.length;i++){
      const tp=a.nodes[i]?.type;
      if(tp==='wild'){
        wilds++;cost+=1;
        const rate=wilds/(cost+1.2);
        if(rate>=bestRate-1e-9){bestRate=rate;bestStop=i}
      }else if(tp==='trainer')cost+=2.4;
      else if(tp==='gym')cost+=3.6;
      else cost+=0.35;
    }
    if(bestStop<0)return a.chapter!==rule.chapter?{act:'go',chapter:rule.chapter,reg:rule.reg,why:'前往'+rule.place}:wait('本轮未识别到野生草丛');
    if(curNode<=bestStop)return wait('基格尔德细胞 '+cells+'/100 · 第 '+(bestStop+1)+' 格后重开',{stopAt:bestStop,wildStop:true});
    return {act:'reset',why:'基格尔德细胞 '+cells+'/100 · 已过前段草丛，重开'};
  }
  if(rule.kind==='axew'){
    const fangs=Math.min(10,itemTotal555('axew-fang',snap,live));
    if(fangs<10){
      const idx=a.nodes.findIndex((n,i)=>i>=curNode&&n?.type==='item'&&n.find?.item==='axew-fang');
      if(idx>=0)return wait('断牙 '+fangs+'/10 · 等第 '+(idx+1)+' 格拾取',{stopAt:idx});
      return {act:'reset',why:'断牙 '+fangs+'/10 · 本轮未出断牙，立即重开'};
    }
    const idx=a.nodes.findIndex((n,i)=>i>=curNode&&n?.type==='static'&&n.once==='axew-nest');
    if(idx>=0)return wait('断牙已齐 10/10 · 等第 '+(idx+1)+' 格牙牙巢穴',{stopAt:idx});
    return {act:'reset',why:'断牙已齐 10/10 · 重开生成牙牙巢穴'};
  }
  const missing=rule.keys.filter(k=>!itemGiftDone555(k,snap,live));
  const wantLabel=missing.map(k=>rule.names?.[k]||rule.label).join('＋');
  const idx=a.nodes.findIndex((n,i)=>i>=curNode&&n?.type==='item'&&!n.find&&rule.routes.includes(n.name));
  if(idx>=0)return wait('刷'+wantLabel+' · 等第 '+(idx+1)+' 格物品结算',{stopAt:idx});
  const hadItem=a.nodes.some(n=>n?.type==='item'&&!n.find&&rule.routes.includes(n.name));
  return {act:'reset',why:'还缺'+wantLabel+' · '+(hadItem?'物品格未出，提前重开':'本轮无该路线物品格，立即重开')};
}
const huntNames=new Map([...spotNames,...gardenNames,...wildSpecialNames,...huntExtras.map(([id,name])=>[id,name]),[479,'普通洛托姆'],[20126,'未知图腾 ！'],[20127,'未知图腾 ？'],
  [71003,'特大南瓜精'],[71002,'大尺寸南瓜精'],[71001,'小尺寸南瓜精'],[113,'吉利蛋'],[235,'图图犬']]);
const huntBerry={'starf-berry':'shiny','nanab-berry':'rare','bluk-berry':'rare','enigma-berry':'dex','razz-berry':'capture','golden-razz-berry':'capture'};
function berryVisible510(s,b){
  return !!b&&!(b.side==='from'&&(s.linkSide||s.link?.side)==='to');
}
function huntActive(s,fam,now){
  const b=s?.buffs?.[fam];
  return b&&b.until>now&&berryVisible510(s,b)?b:null;
}
// Official BUFF_TOPUP is a five-minute minimum gain, including the exact boundary.
function berryGain510(left){
  return left>475*60000?0:Math.min(3600000,8*3600000-Math.max(0,left));
}
function berryOwner510(s){
  const t=s?.trainer||s?.seed;
  return t&&t.id!=null&&t.since!=null&&t.id!==''&&t.since!==''?JSON.stringify([t.since,t.id]):null;
}
function berryStart510(s,key,time){
  const fam=key==='rowap-berry'?'roam':huntBerry[key],stock=s?.items?.[key],owner=berryOwner510(s);
  // These automatic paths only consume a fruit when its family is inactive.
  if(!fam||!owner||!Number.isSafeInteger(stock)||stock<1||!Number.isFinite(time)||huntActive(s,fam,time))return null;
  const b=s.buffs?.[fam];
  return {key,time,stock,owner,side:s.linkSide||s.link?.side||'',until:b?.key===key&&berryVisible510(s,b)?+b.until||0:0};
}
function berryReceipt510(s,p,now){
  if(!p?.owner||p.owner!==berryOwner510(s)||p.side!==(s.linkSide||s.link?.side||'')||
     !Number.isFinite(p.time)||!Number.isFinite(now)||now<p.time||!Number.isSafeInteger(p.stock)||p.stock<1||
     s.items?.[p.key]!==p.stock-1||!Number.isFinite(p.until))return false;
  const b=huntActive(s,p.key==='rowap-berry'?'roam':huntBerry[p.key],now);
  return !!b&&b.key===p.key&&Number.isFinite(b.until)&&b.until>p.until;
}
function huntCatch(R,id,at,mult,known){
  const rate=known||([412,41201,41202,415].includes(id)?120:id===420?190:id===446?50:[265,349].includes(id)?255:[352,311,312].includes(id)?200:[570,610].includes(id)?75:id===442?100:id===113?30:[20126,20127].includes(id)?225:[71001,71002,71003].includes(id)?120:45);
  const threshold=Math.pow(Math.min(.6*mult,rate*.6/255*mult),.25);
  for(let i=0;i<4;i++)if(R('wildcatch',at,i)>=threshold)return false;
  return true;
}
function unlockRule(s,id){
  return s?.wildGifts&&firstEvents.find(r=>r.id===id&&!s.wildGifts[r.key]);
}
function huntGate(s,id){
  const r=unlockRule(s,id);
  if(!r)return huntBlock(s,id);
  if(s.huntCapture===false)return '请先开启异色捕获';
  if(!s.seed||!Number.isInteger(s.wildN)||!s.story||s.story.unlocked<r.chapter)return huntBlock(s,id);
  const seen=i=>s.dexCaught?.includes(i)||s.dexLost?.includes(i);
  if(id===610)return '';
  if(id===636)return s.story.badges?.includes('Maître Unys')?'':'先成为合众冠军';
  if(id===442)return s.items?.soul>=108&&soulDex.every(seen)?'':'先集齐 108 个灵魂和 16 种幽灵';
  return id===479||seen(479)?'':'先捕获普通洛托姆';
}
function huntBlock(s,id){
  const rows=huntRoutes.filter(x=>x.id===id);
  if(!rows.length||!s?.seed||!Number.isInteger(s.wildN)||!s.story||!s.wildGifts)return '等待读取训练家进度';
  if(!rows.some(x=>x.chapter<=s.story.unlocked))return '章节未解锁';
  if(id===636&&!s.wildGifts['egg:636'])return '请先成为合众冠军，在大晴天取得荒野名胜区的燃烧虫蛋';
  if(id===610&&!s.wildGifts['axew-nest'])return '先收集 10 个断牙并完成牙牙巢穴事件';
  if(rows[0].key&&!s.wildGifts[rows[0].key])return id===442?'先集齐 108 个灵魂和 16 种幽灵，再完成灵魂之塔事件':'先完成该形态的首次遭遇';
  if(s.huntCapture===false)return '请先开启异色捕获';
  return '';
}
// Save messages can clone the same Pokédex while XP, money and battle
// counters change. Compare the actual entries, including lost forms. Keep a
// private copy so in-place edits cannot make an old registration look new.
function huntRegistered739(cache,species,s){
  const caught=s.dexCaught??[],lost=s.dexLost??[];
  if(!Array.isArray(caught)||!Array.isArray(lost))return wildRegistered(species,s);
  const last=cache.registered739;
  const same=(a,b)=>{
    if(a.length!==b.length)return false;
    for(let i=0;i<a.length;i++)if(a[i]!==b[i])return false;
    return true;
  };
  if(last?.species===species&&last.id===s.seed.id&&last.since===s.seed.since&&
      same(last.caught,caught)&&same(last.lost,lost))return last.owned;
  const owned=wildRegistered(species,s);
  cache.registered739={species,id:s.seed.id,since:s.seed.since,caught:caught.slice(),lost:lost.slice(),owned};
  return owned;
}
// Incremental exact scan. A weather or dex change rebuilds the affected pools
// without hashing millions of ordinary encounters.
function huntSearch(W,species,s,id,now,cache,budget=16000){
  const n=s.wildN;
  if(huntBlock(s,id))return {wait:true};
  if(cache.huntW739!==W||cache.huntSpecies739!==species){
    cache.huntW739=W;cache.huntSpecies739=species;
    cache.signature=null;cache.hit=null;cache.noOptions=false;
  }
  if((cache.hit||cache.noOptions)&&cache.snapshot===s&&cache.id===id&&cache.n===n&&
      cache.owner739===s.seed.id&&cache.since739===s.seed.since&&now>=cache.built&&now<cache.validUntil)return cache.hit||{wait:true};
  cache.noOptions=false;
  cache.snapshot=s;cache.id=id;cache.built=now;
  cache.owner739=s.seed.id;cache.since739=s.seed.since;
  const R=mkRoll(W.key,s.seed.since,s.seed.id);
  const available=k=>s.items?.[k]>0||huntActive(s,huntBerry[k],now)?.key===k;
  const inventory=Object.keys(huntBerry).filter(available);
  const rules=huntRoutes.filter(r=>r.id===id&&r.chapter<=s.story.unlocked);
  const regs=[...new Set(rules.map(r=>W.ch.find(c=>c.i===r.chapter)?.reg))];
  const owned=huntRegistered739(cache,species,s);
  const rates=regs.map(reg=>wildRate(W.shinyRate,wildRegionDone(species.regions[reg],owned),1));
  const factor=available('starf-berry')?2:1,ceiling=Math.max(...rates)*factor;
  const token=R._seedTag+'|'+ceiling;
  if(cache.token!==token||n<cache.n||n>cache.next){
    Object.assign(cache,{token,next:n,rolls:[],signature:null});
  }
  cache.n=n;
  const signature=JSON.stringify([id,inventory,rates,rules.length,Math.floor(now/3600000),wildPhaseAt(now),new Date(now).getTimezoneOffset(),
    regs.map(reg=>s.dexHere?.[reg]),s.wildGifts,s.roam,kalosMegaOpen633(s),roamBuffSig559(s)]);
  if(signature!==cache.signature||now>=cache.expiry||cache.hit&&cache.hit.at<n){
    cache.signature=signature;cache.hit=null;cache.index=0;cache.options=[];
    cache.expiry=(Math.floor(now/3600000)+1)*3600000;
    for(const r of Object.values(s.roam?.at||{}))if(+r.until>now)cache.expiry=Math.min(cache.expiry,+r.until);
    cache.rolls=cache.rolls.filter(x=>x.at>=n);
    const combos=[[],['nanab-berry'],['bluk-berry'],['enigma-berry'],['nanab-berry','enigma-berry'],['bluk-berry','enigma-berry']].filter(keys=>keys.every(available));
    // Prefer the nearest accessible daily site so the planner won't park
    // for weeks to save a handful of encounters. Keep the fixed site too.
    const daily=rules[0]?.spot!=null?spotWindows(W,id,now,s.story.unlocked,5):[];
    const windows=daily.filter(x=>x.end-now>=90000);
    const selected=[windows.find(x=>x.rule.spot!==1),windows.find(x=>x.rule.spot===1)].filter(Boolean);
    for(const {rule,start,end} of (daily.length?selected:rules.map(rule=>({rule,start:now,end:now+14*86400000})))){
      const ch=W.ch.find(c=>c.i===rule.chapter),rt=ch?.routes.find(r=>r.nm===rule.route);
      if(!rt)continue;
      const base=rates[regs.indexOf(ch.reg)],seen=new Set();
      for(const win of rotomSlots(rule,start,s.roam,(end-start)/3600000,true,Infinity,s)){
        if(win.end-now<90000)continue;
        const slot=win.phase+win.sky+wildVariantKey(rt,win.start,W);
        if(seen.has(slot))continue;
        seen.add(slot);
        const entry=wildEntryWindow(ch.routes,rule.route,1,win.start);
        if(!entry)continue;
        for(const keys of combos){
          const buffs=Object.fromEntries(keys.map(key=>[huntBerry[key],{key,until:Infinity}]));
          const ctx=wildBuffCtx({W,now,buffs,dexHere:{[ch.reg]:s.dexHere?.[ch.reg]||[]}});
          const pool=wildPoolOf(rt,win.phase,win.sky,ch.reg,win.start,ctx,s.wildGifts,W);
          if(pool.some(x=>x.id===id&&x.w>0))cache.options.push({rule,ch,win,keys,base,pool,entry});
        }
      }
    }
  }
  cache.validUntil=cache.expiry;
  for(const b of Object.values(s.buffs||{}))if(b?.until>now)cache.validUntil=Math.min(cache.validUntil,b.until);
  if(!cache.options.length){cache.noOptions=true;return {wait:true}}
  if(cache.hit)return cache.hit;
  // Bound memory and CPU even for extremely rare targets. Resume at the
  // moving horizon instead of looping over the same prefix when no hits exist.
  const end=Math.min(n+4000000,cache.next+budget);
  const nextRoll=()=>{
    if(cache.index<cache.rolls.length)return cache.rolls[cache.index++];
    while(cache.next<end){
      const at=cache.next++,value=R('wild',at);
      if(value<ceiling){const x={at,value};cache.rolls.push(x);cache.index++;return x}
    }
  };
  for(let count=0;count<48;count++){
    const candidate=nextRoll();
    if(!candidate)break;
    const {at,value}=candidate;
    if(at<n)continue;
    const cap=[['',1],['razz-berry',1.25],['golden-razz-berry',1.5]].find(([k,m])=>(!k||available(k))&&huntCatch(R,id,at,m));
    if(!cap)continue;
    let best=null;
    for(const {ch,rule,win,keys,base,pool,entry} of cache.options){
      if(value>=base*factor)continue;
      if(at-n+1<entry.min&&!(s.rst?.ch===ch.i&&win.start<=now&&
        wildLockGuide({ci:ch.i,nm:rule.route,at},s,ch,now).state==='continue'))continue;
      if(pickWildAt(R,at,pool,ch.myth||W.myth?.[ch.reg],W.mew||3e-4)?.id!==id)continue;
      const need=[...keys,value>=base?'starf-berry':'',cap[0]].filter(Boolean);
      if(!best||win.start<best.win.start||win.start===best.win.start&&need.length<best.keys.length)
        best={at,rule,win,keys:need,entry};
    }
    if(best)return cache.hit=best;
  }
  return {scanned:cache.next-n,limit:cache.next>=n+4000000};
}
function huntMove(s,hit,ch,now){
  const a=s.rst,{rule,at,win,keys,entry}=hit;
  const guide=wildLockGuide({ci:ch.i,nm:rule.route,at},s,ch,now);
  const left=at-s.wildN+1,eff=left+Number(a.battleKind==='wild'&&a.battleWk===s.wildN-1);
  if(a.battleShiny)return {type:'battle'};
  if(a.why)return {type:'busy'};
  if(left<=0||guide.state==='missed')return {type:'retry'};
  const parked=a.ch>=9&&a.ch<=13;
  const hold=()=>({type:!parked?'park':a.ch>=11?'restartPark':'hold'});
  if(eff>entry.max+5)return {type:parked||a.ch===56?'farm':'run'};
  if(now<win.start||now+90000>=win.end||rotomWeather(ch.i,rule.route,now,s.roam,s)!==win.sky||wildPhaseAt(now)!==win.phase)return hold();
  let eat=null;
  for(const family of ['rare','dex','shiny','capture']){
    const b=huntActive(s,family,now),wanted=keys.find(k=>huntBerry[k]===family);
    if(b){
      if(!wanted&&(family==='capture'||family==='shiny'))continue;
      if(!wanted||b.key!==wanted&&!(family==='capture'&&b.key==='golden-razz-berry')||b.until-now<90000)return hold();
    }else if(wanted){
      if(!(s.items?.[wanted]>0))return {type:'retry'};
      if(!eat)eat=wanted;
    }
  }
  // Don't spend anything while another required family is blocked.
  if(eat)return parked||guide.state==='continue'?{type:'eat',key:eat}:hold();
  if(guide.state==='continue'&&!guide.phenomWarn)return {type:'approach'};
  if(guide.state==='switch'||guide.state==='restart')return {type:guide.state};
  if(eff>entry.max)return {type:parked?'farm':'run'};
  return hold();
}


const rotomByRoute=new Map(huntRoutes.map(rule=>[rule.chapter+'|'+rule.route,rule]));
function eventOpen104(rule,s,now){
  return rotomActive(rule,wildPhaseAt(now),rotomWeather(rule.chapter,rule.route,now,s.roam,s));
}
// 0.6.35 Kalos is released. regionDone checks the league (100), not the postgame chapter.
function kalosMegaOpen633(s){
  return s?.story?.unlocked>100||!!s?.story?.badges?.includes?.('Maître Kalos')||
    !!(s?.lockOnly&&s.roam?.megaThrough>=100);
}
function rotomWeather(chapter,name,time,roam,snap){
  return rotomWeatherAt(chapter,name,time,roam,wildRoamWeather,snap);
}
function rotomWeatherAt(chapter,name,time,roam,readRoam,snap){
  const rule=rotomByRoute.get(chapter+'|'+name);
  if(!rule||rule.chapter!==chapter)return undefined;
  if(!rule.climate.length)return 'clear';
  const override=readRoam(roam,chapter,time);
  if(override)return override;
  const raid=chapter===55&&name==='Route 217'?'abomasite':chapter===37&&name==='Route 120'?'absolite':null;
  const active=raid&&kalosMegaOpen633(snap)&&chapter<=(snap.story?.unlocked??Infinity);
  if(active&&raidHour(raid,time,snap))return chapter===55?'blizzard':'storm';
  if(!snap&&raid==='absolite'&&raidHour(raid,time,roam))return 'storm';
  const raw=chapterSky(chapter,Math.floor(time/3600000),wildIsNight(time),zoneClimates[chapter]);
  if(active&&chapter===55&&raw==='blizzard')return 'snow';
  if(active&&chapter===37&&raw==='storm')return 'rain';
  if(rule.spot!=null&&raw==='storm'&&!rule.climate.includes('storm'))return 'rain';
  if((chapter===92||rule.spot!=null&&!rule.climate.includes('snow'))&&(raw==='snow'||raw==='blizzard'))return 'rain';
  return rule.climate.includes(raw)?raw:'clear';
}
function rotomSlots(rule,now,roam,hours,split,limit=Infinity,snap){
  const rows=[],hour=3600000,until=now+hours*hour;
  const expires=Object.values(roam?.at||{}).filter(x=>+x?.ch===rule.chapter&&+x.until>now).map(x=>+x.until);
  // Within this projection only, roaming weather can change only at an expiry.
  let override;
  function readRoam(state,ch,time){
    if(override===undefined)override=wildRoamWeather(state,ch,time);
    return override;
  }
  for(let t=now;t<until;){
    let end=Math.min(until,(Math.floor(t/hour)+1)*hour);
    for(const due of expires){
      if(due===t)override=undefined;
      if(due>t&&due<end)end=due;
    }
    const phase=wildPhaseAt(t),sky=rotomWeatherAt(rule.chapter,rule.route,t,roam,readRoam,snap);
    if(rotomActive(rule,phase,sky)){
      const last=rows.at(-1);
      if(last&&last.end===t&&(!split||last.sky===sky&&last.phase===phase&&wDayParis(last.start)===wDayParis(t)))last.end=end;
      else rows.push({start:t,end,sky,phase});
    }else if(rows.length>=limit)break;
    t=end;
  }
  return rows;
}
// A weather forecast is independent of XP, battle count and inventory. Reuse it
// between saves until the next game-clock hour or roaming-weather expiry.
const rotomScheduleCache=new WeakMap();
function rotomSchedule(rule,now=Date.now(),roam,snap){
  const hour=3600000,key=JSON.stringify([Math.floor(now/hour),new Date(now).getTimezoneOffset(),roam||null,
    snap?kalosMegaOpen633(snap)&&rule.chapter<=(snap.story?.unlocked??Infinity):null,roamBuffSig559(snap)]);
  const cached=rotomScheduleCache.get(rule);
  if(cached?.key===key&&now>=cached.at&&now<cached.until)return cached.value;
  const slots=rotomSlots(rule,now,roam,90*24,false,4,snap);
  const current=slots[0]?.start===now?{end:slots.shift().end}:null;
  const upcoming=slots.slice(0,3).map(({start,end})=>({start,end}));
  const value={current,upcoming};
  if(upcoming.length===3&&upcoming[2].end<now+90*24*hour){
    const ends=Object.values(roam?.at||{}).filter(x=>+x?.ch===rule.chapter&&+x.until>now).map(x=>+x.until);
    const until=Math.min((Math.floor(now/hour)+1)*hour,...ends,current?.end??Infinity,upcoming[0].start);
    rotomScheduleCache.set(rule,{key,at:now,until,value});
  }
  return value;
}
// Scan only shiny candidates, then replay each distinct pool once per
// berry combination. No timer, inventory writes or mutation of live buffs.
let rotomCache;
function rotomForecast(R,W,snap,species,now=Date.now()){
  if(!R||!W?.ch||!W.tier||!W.shinyRate||!Number.isSafeInteger(snap?.wildN)||snap.wildN<0||!snap.wildGifts||!species?.regions?.sinnoh)return null;
  const targets=rotomRoutes.filter(r=>!snap.dexShiny?.includes(r.id));
  if(!targets.length)return [];
  const done=wildRegionDone(species.regions.sinnoh,wildRegistered(species,snap));
  const base=wildRate(W.shinyRate,done,1);
  const hour=Math.floor(now/3600000),n=snap.wildN;
  const key=JSON.stringify([R._seedTag,targets.map(r=>r.id),base,hour,new Date(now).getTimezoneOffset(),snap.wildGifts,snap.story?.unlocked,snap.dexHere?.sinnoh,snap.roam,kalosMegaOpen633(snap),roamBuffSig559(snap)]);
  if(R._seedTag&&rotomCache?.key===key&&rotomCache.W===W&&rotomCache.n<=n&&n<=rotomCache.first&&now>=rotomCache.now&&now<rotomCache.until)return rotomCache.rows;
  const rows=targets.map(rule=>{
    const chapter=W.ch.find(c=>c.i===rule.chapter&&c.reg==='sinnoh');
    const route=chapter?.routes.find(r=>r.nm===rule.route);
    const status=!route?'unknown':snap.story?.unlocked<rule.chapter?'chapter':snap.wildGifts[rule.key]?'ready':'quest';
    const slots=rotomSlots(rule,now,snap.roam,14*24,true,Infinity,snap);
    return {rule,chapter,route,status,slots,hits:[]};
  });
  const candidates=rows.some(r=>r.status==='ready')?predictWildShinies(R,n,Math.min(1,2*base),20):[];
  const combos=[[],['nanab-berry'],['bluk-berry']];
  if(snap.dexHere)combos.push(['enigma-berry'],['nanab-berry','enigma-berry'],['bluk-berry','enigma-berry']);
  // Cheri filters to common species and excludes all six rare targets.
  const variants=combos.map(keys=>{
    const buffs={};
    for(const key of keys)buffs[WILD_BERRY[key].fam]={key,until:Infinity};
    return {keys,buff:wildBuffCtx({W,buffs,now,dexHere:{sinnoh:snap.dexHere?.sinnoh||[]}})};
  });
  let until=(hour+1)*3600000;
  for(const state of Object.values(snap.roam?.at||{}))if(+state?.until>now)until=Math.min(until,+state.until);
  for(const {rule,chapter,route,status,slots,hits} of rows){
    if(slots[0]?.start===now)until=Math.min(until,slots[0].end);
    if(slots[0]?.start>now)until=Math.min(until,slots[0].start);
    if(status!=='ready')continue;
    const groups=new Map();
    for(const slot of slots){
      const id=slot.phase+'|'+slot.sky;
      if(!groups.has(id))groups.set(id,[]);
      groups.get(id).push(slot);
    }
    const myth=chapter.myth||W.myth?.sinnoh;
    for(const windows of groups.values()){
      const {phase,sky,start}=windows[0],found=new Set();
      for(const {keys,buff} of variants){
        const pool=wildPoolOf(route,phase,sky,'sinnoh',start,buff,snap.wildGifts);
        if(!pool.some(r=>r.id===rule.id&&r.w>0))continue;
        for(const {at} of candidates){
          if(found.has(at)||pickWildAt(R,at,pool,myth,W.mew||3e-4)?.id!==rule.id)continue;
          found.add(at);
          hits.push({at,keys,star:R('wild',at,0)>=base,windows});
        }
      }
    }
    hits.sort((a,b)=>a.at-b.at||a.keys.length-b.keys.length||a.windows[0].start-b.windows[0].start);
  }
  if(R._seedTag)rotomCache={key,W,n,first:candidates[0]?.at??n,now,until,rows};
  return rows;
}
let zoneMemo175;
function zoneWeather(chapter,time,night,roam){
  const slot=Math.floor(time/3600000);
  const override=chapter===40?(slot%2?'sun':'storm'):wildRoamWeather(roam,chapter,time);
  const cached=zoneMemo175;
  if(cached&&cached.slot===slot&&cached.chapter===chapter&&cached.night===night&&cached.override===override)return {...cached.result};
  const result={},sinnoh=chapter>=48&&chapter<66;
  for(const [terrain,ids] of Object.entries(zoneTerrain)){
    const local={forest:{rain:3,sun:1,storm:0.5},mountain:{rain:2,sun:1,snow:sinnoh?2:1,storm:0.5},beach:{sun:3,rain:1,storm:0.5},prairie:{rain:2,sun:2,storm:0.5}}[terrain];
    if(chapter<31)delete local.sun;else if(sinnoh)local.sun*=0.5;
    const picked=override||chapterSky(chapter,slot,night,zoneClimates[chapter]||local);
    if(!picked)return null;
    const translated={snow:['rain'],blizzard:['snow','rain'],storm:['rain','snow'],rain:['snow']};
    const weather=override||[picked,...(translated[picked]||[])].find(name=>local[name]&&!(night&&name==='sun'));
    if(weather)for(const id of ids)result[id]=weather}
  if(!Object.keys(result).length)return null;
  zoneMemo175={slot,chapter,night,override,result:{...result}};
  return result}
function wildRoamSlim(R,adv,buffs,linkSide){
  // 0.6.32 regionDone("kalos") checks the final league chapter or champion badge.
  const unlocked=adv?.unlocked??-1;
  const megaThrough=unlocked>100||adv?.badges?.includes?.('Maître Kalos')?unlocked:-1;
  if(!R||typeof R!=='object'){if(!adv&&!buffs)return null;R={}}
  const q=buffs?.roam,roamBuff559=q&&typeof q==='object'&&Number.isFinite(+q.until)&&!(q.side==='from'&&linkSide==='to')?
    {until:+q.until,...(Number.isFinite(+q.at)?{at:+q.at}:{}),...(Array.isArray(q.was)&&q.was.length===2&&Number.isFinite(+q.was[0])&&Number.isFinite(+q.was[1])?{was:[+q.was[0],+q.was[1]]}:{})}:null;
  const at={};for(const [id,v] of Object.entries(R.at||{}))if(v&&Number.isInteger(+v.ch)&&Number.isFinite(+v.until))at[id]={ch:+v.ch,until:+v.until};return {at,megaThrough,caught:Array.isArray(R.caught)?R.caught.map(Number):[],...(roamBuff559?{roamBuff559}:{})}}
// 游走传说停在这一章时，游戏天气被它覆盖（ROAMING.WEATHER，Roaming.weatherAt → WEATHER.Oa 的 ca()）
// A roaming encounter uses the adventure party, not the zone party available
// after capture. Read only the currently visible location, never future rolls.
const ROAM_REG222=Object.freeze({243:'johto',244:'johto',245:'johto',380:'hoenn',381:'hoenn',481:'sinnoh',641:'unova',642:'unova'});
function roamTarget222(s,id,now=Date.now()){
  const reg=ROAM_REG222[id];
  if(!reg)return null;
  const r=s?.roam,at=r?.at?.[id];
  if(Array.isArray(r?.caught)&&r.caught.some(x=>+x===+id))return null;
  const d=s?.dex?.[id],owned=s?.dexCaught?.includes(+id)||(Array.isArray(d)?+d[0]>0||!!d[3]:+d?.caught>0||!!d?.shiny);
  if(!at&&owned)return null;
  const ch=Number.isInteger(at?.ch)&&at.ch>=0&&Number.isFinite(at.until)&&at.until>now?at.ch:null;
  return {reg,ch,until:ch===null?null:at.until};
}
function roamStep222(s,id,now,berry){
  const t=roamTarget222(s,id,now),a=s?.adv;
  if(!t)return {type:'done'};
  if(!a||a.zone||a.event||a.tower||a.league||a.pending||a.paused||wildShinyEnemy(a))return {type:'wait'};
  // Do not abandon a live roamer battle even if the map marker has expired.
  if(a.battle?.roam)return {type:'wait'};
  if(t.ch===null||!Number.isInteger(a.unlocked)||t.ch>a.unlocked)return {type:'wait'};
  if(berry&&!huntActive(s,'roam',now)&&Number(s.items?.['rowap-berry'])>0)return {type:'berry',...t};
  if(a.chapter!==t.ch)return {type:'travel',...t};
  // The official game chooses the roaming node when a chapter is created.
  // A stale chapter without another matching node needs one normal restart.
  if(Array.isArray(a.nodes)&&Number.isInteger(a.node)&&!a.nodes.slice(a.node).some(n=>+n.roamer===+id))
    return {type:'restart',...t};
  return {type:'stay',...t};
}
const ROAM_WX={243:'storm',244:'sun',245:'rain',380:'breeze',381:'breeze',641:'gale',642:'storm'};
function wildRoamWeather(roam,ch,t){if(!roam||!roam.at)return null;t=Number.isFinite(+t)?+t:Date.now();const caught=new Set(roam.caught||[]);for(const [id,v] of Object.entries(roam.at))if(v&&+v.ch===+ch&&+v.until>t&&!caught.has(+id))return ROAM_WX[id]||null;return null}
function wildEntryWindow(routes,name,left,t,part){
  if(!Array.isArray(routes)||!Number.isInteger(left)||left<1)return null;
  const usePart=Number.isInteger(part)&&part>=1&&routes[part-1]&&routes[part-1].nm===name?part-1:-1;
  let before=0;
  for(let i=0;i<routes.length;i++){const r=routes[i];if(!wildRouteActive(r,t))continue;const count=Number(r.wild);if(!Number.isInteger(count)||count<0)return null;
    if(usePart>=0?i===usePart:r.nm===name){if(!count)return null;const min=before+1,max=before+count;
      return {min,max,wait:Math.max(0,left-max),missed:left<min};}before+=count;}
  return null;
}
const wlEntryBoundCache=new WeakMap(),wlChCache=new WeakMap(),wlRollValCache=new Map(),wlRegDoneCache=new Map();
function wlEntryBounds(routes,name,part){
  if(!Array.isArray(routes))return {min:null,max:null};
  let m=wlEntryBoundCache.get(routes);
  const ck=name+'|'+(part||0)+'|'+routes.length;
  if(m&&m.has(ck))return m.get(ck);
  const usePart=Number.isInteger(part)&&part>=1&&routes[part-1]&&routes[part-1].nm===name?part-1:-1;
  let bestMin=null,bestMax=null;
  for(const lt of [true,false])for(const nt of [true,false]){
    let before=0;
    for(let i=0;i<routes.length;i++){
      const r=routes[i];if(!r)continue;
      if(r.tide&&(r.tide==='low')!==lt)continue;
      if((r.night||r.day)&&nt!==!!r.night)continue;
      const count=Number(r.wild);if(!Number.isInteger(count)||count<0){before=-1;break}
      if(usePart>=0?i===usePart:r.nm===name){
        if(count>0){
          const lo=before+1,hi=before+count;
          if(bestMin==null||lo<bestMin)bestMin=lo;
          if(bestMax==null||hi>bestMax)bestMax=hi;
        }
        break;
      }
      before+=count;
    }
  }
  const res={min:bestMin,max:bestMax};
  if(!m){m=new Map();wlEntryBoundCache.set(routes,m)}
  if(m.size>128)m.clear();
  m.set(ck,res);
  return res;
}
function wildMinEntry(routes,name,part){return wlEntryBounds(routes,name,part).min}
function wildMaxEntry(routes,name,part){return wlEntryBounds(routes,name,part).max}
function wlFindChapter(wildData,ci,reg,label){
  const chList=(wildData&&Array.isArray(wildData.ch))?wildData.ch:null;
  if(!chList)return null;
  let byIdx=wlChCache.get(chList);
  if(!byIdx){byIdx=new Map();for(let i=0;i<chList.length;i++){const c=chList[i];if(c&&Number.isInteger(c.i))byIdx.set(c.i,c)}wlChCache.set(chList,byIdx)}
  const hit=byIdx.get(ci);
  if(hit)return hit;
  return (reg&&label?chList.find(c=>c.reg===reg&&c.label===label):null)||null;
}
function wildLockTargetSpecies(R,W,ch,lock,phase,wx,t,patternZone,buffs=WBUFF){
  if(!R||!W||!ch||!lock||!Number.isInteger(lock.at))return null;
  const routes=ch.routes||[];
  const rt=(Number.isInteger(lock.part)&&lock.part>=1&&routes[lock.part-1]&&routes[lock.part-1].nm===lock.nm)?routes[lock.part-1]:routes.find(r=>r.nm===lock.nm);
  if(!rt)return null;
  const pool=wildPoolOf(rt,phase||'day',rt.indoor?null:(wx||null),ch.reg,t,buffs);
  const sp=pickWildAt(R,lock.at,pool,ch.myth||(W.myth&&W.myth[ch.reg]),W.mew||3e-4);
  if(!sp)return null;
  wildDecorate(R,W,sp,lock.at,ch.reg,buffs,patternZone);
  return sp;
}
// Read-only guidance. Wild encounters are numbered when the battle starts. Changing
// chapter while a wild battle is active rewinds that encounter in the game, so the
// user is asked to wait for it to finish before following a switch/restart prompt.
function wildLockGuide(lock,snap,chapter,t){
  if(!lock||!snap||!chapter||!Number.isInteger(snap.wildN))return {state:'unknown'};
  if(Number.isInteger(snap.story?.unlocked)&&chapter.i>snap.story.unlocked)return {state:'unknown',locked:true};
  const a=snap.rst, at=lock.at, left=at-snap.wildN+1;
  const routes=chapter.routes||[];
  const partIdx=Number.isInteger(lock.part)&&lock.part>=1&&routes[lock.part-1]&&routes[lock.part-1].nm===lock.nm?lock.part-1:routes.findIndex(r=>r.nm===lock.nm);
  const route=partIdx>=0?routes[partIdx]:null;
  if(!a||!route)return {state:'unknown',left};
  const win=wildEntryWindow(routes,lock.nm,Math.max(1,left),t,lock.part);
  if(!win)return {state:'unknown',left,inactiveRoute:!wildRouteActive(route,t)};
  if(a.battleWk===at&&a.battleShiny&&a.ch===lock.ci&&a.nodeName===lock.nm&&!a.why)return {state:'done',left};
  const activeWild=a.battleKind==='wild'&&a.battleWk!=null;
  // 0.4.17：游戏 app.js 的 l()（qe 换章 / 重开都会先调它）：正在打的野生战如果是刚抽的那一只（wildN===wk+1），
  // 换章时把 wildN 退回 wk，这一只不算数。所以战斗中切换时，真正还要打的只数 = left+1。
  // 以前把「战斗中」当成不能切，连续刷怪时几乎永远在战斗中，只剩零余量的那一下（巨人洞窟第 7 段窗口只有 1 只宽），
  // 一错过就多打几只才进章，异色就提前落到第 4、5 段（大嘴鸥所在的 13 号道路 / 涟漪湾）。
  const rewind=activeWild&&a.battleWk===snap.wildN-1?1:0, eff=left+rewind;
  if(left<=0){
    if(!a.why&&rewind&&a.battleWk===at&&!(a.ch===lock.ci&&a.nodeName===lock.nm)&&win.min<=1){
      return {state:a.ch===lock.ci?'restart':'switch',left:0,eff:1,slack:0,afterBattle:false,inBattle:true,min:win.min,max:win.max,rescue:true};
    }
    return {state:'passed',left};
  }
  if(a.why)return {state:'activity',why:a.why,left,eff:left,min:win.min,max:win.max,wait:Math.max(0,left-win.max),extra:win.max-win.min,inWindow:left>=win.min&&left<=win.max,missed:left<win.min,ch:a.ch};
  const slack=Math.max(0,eff-win.min);
  if(a.ch!==lock.ci){
    if(eff<win.min)return {state:'missed',left,eff,min:win.min,max:win.max};
    // 晚进只会让异色提前落到前面的段；存档只会落后不会超前，所以一进窗口上沿就切，余量最大
    if(eff>win.max)return {state:'wait',left,wait:eff-win.max,extra:win.max-win.min,min:win.min,max:win.max,inBattle:activeWild};
    return {state:'switch',left,eff,slack,afterBattle:false,inBattle:activeWild,min:win.min,max:win.max};}
  const nodes=a.nodes||[], start=Math.max(0,a.node+(a.battle?1:0));
  let before=0,inTarget=0,lastTarget=-1;
  const split=routes.some(other=>other!==route&&other.nm===lock.nm);
  const belongs=i=>nodes[i].name===lock.nm&&(!split||nodes[i].type==='wild'&&wildRouteAt(chapter,nodes,i)===route);
  for(let i=nodes.length-1;i>=0;i--)if(belongs(i)){lastTarget=i;break}
  if(lastTarget<0){
    if(!nodes.length)return {state:'unknown',left,eff,min:win.min,max:win.max};
    if(eff<win.min)return {state:'missed',left,eff,min:win.min,max:win.max};
    if(eff>win.max)return {state:'wait',left,wait:eff-win.max,extra:win.max-win.min,min:win.min,max:win.max,inBattle:activeWild,here:true};
    return {state:'restart',left,eff,slack,afterBattle:false,inBattle:activeWild,min:win.min,max:win.max};
  }
  let seenWild=0,targetNode=null;
  for(let i=start;i<nodes.length;i++){
    const n=nodes[i];
    if(n.type!=='wild'||n.roamer)continue;
    seenWild++;
    if(seenWild===left)targetNode=n;
    if(belongs(i))inTarget++;else if(i<lastTarget)before++;
  }
  if(left<=before){
    if(eff>=win.min){
      if(eff>win.max)return {state:'wait',left,wait:eff-win.max,extra:win.max-win.min,min:win.min,max:win.max,inBattle:activeWild,here:true};
      return {state:'restart',left,eff,slack,afterBattle:false,inBattle:activeWild,min:win.min,max:win.max};
    }
    return {state:'missed',left,eff,before,inTarget,min:win.min,max:win.max};}
  if(left<=before+inTarget){
    if(targetNode&&targetNode.phenom){
      if(eff>=win.min&&eff<=win.max)return {state:'restart',left,eff,slack,afterBattle:false,inBattle:activeWild,min:win.min,max:win.max,phenom:true};
      return {state:'continue',left,before,inTarget,min:win.min,max:win.max,phenomWarn:true};
    }
    return {state:'continue',left,before,inTarget,min:win.min,max:win.max};
  }
  if(eff<=win.max&&nodes.slice(start,lastTarget+1).some(n=>n.type==='wild'&&n.roamer)){
    if(eff>=win.min)return {state:'restart',left,eff,slack,afterBattle:false,inBattle:activeWild,min:win.min,max:win.max,roamerShift:true};
    return {state:'roamer',left,min:win.min,max:win.max};
  }
  if(a.node>=lastTarget){
    if(eff<win.min)return {state:'missed',left,eff,before,inTarget,min:win.min,max:win.max};
    if(eff>win.max)return {state:'wait',left,wait:eff-win.max,extra:win.max-win.min,min:win.min,max:win.max,inBattle:activeWild,here:true};
    return {state:'restart',left,eff,slack,afterBattle:false,inBattle:activeWild,min:win.min,max:win.max};}
  if(eff>=win.min&&eff<=win.max)return {state:'restart',left,eff,slack,afterBattle:false,inBattle:activeWild,min:win.min,max:win.max,earlyRestart:true};
  if(eff<win.min)return {state:'missed',left,eff,before,inTarget,min:win.min,max:win.max};
  return {state:'continueToEnd',left,before,inTarget,wait:eff-win.max,extra:win.max-win.min,min:win.min,max:win.max,inBattle:activeWild,here:true};
}
// 0.4.26：持久野生异色锁——规范化 + 稳定身份重匹配 + 生命周期判定（只允许手动取消、真遇结算、彻底过期三种解除）
// Wild encounters only. The game checks conversions before checking the ball
// target. Keep those distinct from a four-shake win and from an actual receipt.
function captureSettings505(S){
  const a=S.adv?.capture,db=S.stats;
  const trades=[S.tradeOut?.mon,...(Array.isArray(S.worldOuts)?S.worldOuts.map(x=>x?.mon):[]),S.tradeIn?.mon,
    ...(Array.isArray(S.mktOut)?S.mktOut.map(x=>x?.mon):[])].filter(m=>m?.id).map(m=>[m.id,!!m.shiny,m.reg||'kanto']);
  return {on:a?.on!==false,shiny:a?.shiny!==false,target:a?.target||'new',
    to:S.link?.to||null,open:Array.isArray(S.travel?.to)?S.travel.to.filter(x=>typeof x==='string'):null,
    keep:Object.keys(S.keepDup||{}).filter(k=>S.keepDup[k]).map(Number),trades,
    throws:Number.isSafeInteger(db?.throws)&&db.throws>=0?db.throws:null,
    caught:Number.isSafeInteger(db?.caught)&&db.caught>=0?db.caught:null};
}
function wildChance505(s,id,t,capture,species,override){
  const row=capture?.[id]||capture?.[species?.sp?.[id]?.b];
  const rate=Number.isFinite(override)?override:row?.[1]?3:Number.isFinite(row?.[0])?row[0]*.6:null;
  if(rate==null||rate<0)return null;
  const active=huntActive(s,'capture',t),k=active?.key;
  if(active&&k!=='golden-razz-berry'&&k!=='razz-berry')return null;
  const mult=k==='golden-razz-berry'?1.5:k==='razz-berry'?1.25:1;
  return Math.min(.6*mult,rate/255*mult);
}
function wildShakes505(R,at,odds){
  if(!R||!Number.isSafeInteger(at)||at<0||!Number.isFinite(odds)||odds<0||odds>1)return null;
  const threshold=Math.pow(odds,.25);
  for(let i=0;i<4;i++)if(R('wildcatch',at,i)>=threshold)return i;
  return 4;
}
function wildOrdinalInfo556(R,at){
  if(!R||!Number.isSafeInteger(at)||at<0)return null;
  let cache=R._ord556;
  if(!cache){cache=new Map();R._ord556=cache;}
  const hit=cache.get(at);
  if(hit)return hit;
  const rolls=[R('wildcatch',at,0),R('wildcatch',at,1),R('wildcatch',at,2),R('wildcatch',at,3)];
  const rMax=Math.max(rolls[0],rolls[1],rolls[2],rolls[3]),need=Math.pow(rMax,4);
  const minRate=m=>need<.6*m?Math.min(255,Math.max(1,Math.ceil(need*255/(.6*m)+1e-9))):null;
  const impossible=need>=.9;
  const band=impossible?'dead':need>=.75?'gold':need>=.6?'razz':need>=.18?'mid':'low';
  const info={at,rolls,rMax,need,impossible,band,capNone:.6,capRazz:.75,capGold:.9,
    minRateNone:minRate(1),minRateRazz:minRate(1.25),minRateGold:minRate(1.5)};
  if(cache.size>=256)cache.clear();
  cache.set(at,info);
  return info;
}
function scopeReason508(s,species,ci,nm,id){
  if(ci===4&&nm==='Tour Pokémon'&&!s?.wildGifts?.['silph-scope']&&species?.sp?.[id]?.t?.includes('Ghost'))return 'silph';
  if(ci===37&&id===352&&!s?.wildGifts?.['devon-scope']&&['Route 119','Route 120','Route 123'].includes(nm))return 'devon';
  return '';
}
function wildOwn505(m){
  return m&&!m.lent&&!m.borrowed&&!String(m.u??m.uid).startsWith('f:');
}
function wildWorkerSnapshot(s,ordinary=false){
  const {seed,wildN,story,wildGifts,patternZone,wildPace,buffs,dexCaught,dexLost,dexHere,roam,linkSide,capture505,huntCapture,lockOnly,rst}=s;
  const mons=[];
  for(const m of s.mons||[])if(wildOwn505(m))mons.push({i:m.i,s:m.s,link89:m.link89,towerRegion:m.towerRegion});
  return {seed,wildN,story:{unlocked:story?.unlocked},wildGifts,patternZone,wildPace,buffs,dexCaught,dexLost,dexHere,
    roam,linkSide,capture505,huntCapture,lockOnly,mons,...(ordinary?{dexNormal:s.dexNormal,dexShiny:s.dexNormal?undefined:s.dexShiny}:
      {rst:{battleKind:rst?.battleKind,battleWk:rst?.battleWk}})};
}
function wildCatcher505(s,W,species,capture,opt={}){
  const shared=opt.share;
  let gate,side,rolls,R;
  if(shared){
    ({gate,side,rolls,R}=shared);
  }else{
    const cfg=s?.capture505||{on:s?.huntCapture!==false,shiny:true};
    R=opt.R||(s?.seed&&W?.key&&(s.seed.id!==''||s.seed.since!=='')?mkRoll(W.key,s.seed.since,s.seed.id):null);
    const rules=W?.catch505,hold=new Map(),owned=new Set(),memo=new Map();
    rolls=new Map();
    const open=new Set(['kanto',...(cfg.open||[])]);
    if(!cfg.open)for(const ch of W?.ch||[])if(ch.i<=s?.story?.unlocked)open.add(ch.reg);
    let max=151;
    for(const reg of open)max=Math.max(max,+W?.dexHi?.[reg]||0);
    const to=cfg.to;
    side=reg=>!!to&&(reg==='kanto2'?'johto':reg||'kanto')===to?1:0;
    const index=(id,shiny,zone)=>id*4+(shiny?2:0)+zone;
    const add=(id,shiny,z,trade)=>{
      if(!id)return;
      if(!trade)owned.add(id*2+z);
      const k=index(id,shiny,z);
      hold.set(k,(hold.get(k)||0)+1);
    };
    for(const m of s?.mons||[])if(wildOwn505(m))add(+m.i,!!m.s,to&&m.link89!=null?+m.link89:side(m.towerRegion),false);
    for(const [id,shiny,reg] of cfg.trades||[])add(+id,shiny,side(reg),true);
    const keep=new Set(cfg.keep);
    // Native unplaced() assigns the descendants before their parents. An
    // available evolution can absorb a copy. The extra root slot is opt-in for
    // ordinary captures, always active for shinies and Ditto.
    gate=function(id,shiny,z){
      const key=index(id,shiny,z);
      if(memo.has(key))return memo.get(key);
      let reason='';
      if(!cfg.on)reason='off';
      else if(!rules&&hold.has(key))reason='unknown';
      else if(rules){
        const root=rules.roots[id]||id,extra=shiny||root===132||keep.has(root);
        const n=i=>hold.get(index(i,shiny,z))||0;
        const kids=i=>rules.kids[i]||[],reached=i=>(rules.other[i]||i)<=max;
        const before=n(id),only=rules.one.includes(id),rare=!!(rules.legend?.includes(id)||capture?.[id]?.[1]);
        let fits=true;
        if(before||(!shiny&&root!==id)||(!shiny&&!extra)){
          let head=root;
          while(!reached(head)&&kids(head).length===1)head=kids(head)[0];
          function outside(plus){
            let spare=0;
            function visit(i,mega=false){
              const copies=n(i)+(plus&&i===id?1:0);
              let space=(mega?open.has('kalos'):reached(i))||copies?1:0;
              if(extra&&i===head)space++;
              for(const child of kids(i))space+=visit(child);
              for(const m of rules.mega[i]||[])if(open.has('kalos')||n(m)||plus&&m===id)space+=visit(m,true);
              space-=copies;
              if(space<0)spare-=space;
              return Math.max(0,space);
            }
            visit(root);
            return Math.max(0,spare-(extra&&!reached(head)&&!n(head)&&!(plus&&head===id)?1:0));
          }
          fits=outside(true)===outside(false);
        }
        if(only&&before||!rare&&!only&&!fits&&(before||!shiny))reason='candy';
        else if(!(shiny&&cfg.shiny)&&['new','missing'].includes(cfg.target)&&owned.has(id*2+z)&&!fits)reason='target';
      }
      if(!reason&&cfg.full===true)reason='full';
      memo.set(key,reason);
      return reason;
    };
  }
  const fn=(id,at,t,reg,shiny=true,override,entry)=>{
    const odds=wildChance505(s,id,t,capture,species,override);
    const why=entry&&scopeReason508(s,species,entry.ci,entry.nm,+id)||gate(+id,shiny,side(reg));
    if(why)return {ok:false,why,odds,shakes:null};
    if(!R||!Number.isFinite(odds)||!Number.isSafeInteger(at)||at<0)return {ok:false,why:'unknown',odds,shakes:null};
    // Only shiny enemies carry the ordinal into the game's capture rolls.
    // For ordinary targets ok means eligible to throw, never a predicted win.
    if(!shiny)return {ok:odds>0,why:odds>0?'random':'unknown',odds,shakes:null};
    // Every shiny route with the same ordinal shares the same four rolls.
    let a=rolls.get(at);
    if(!a){a=[];if(rolls.size>=128)rolls.clear();rolls.set(at,a)}
    const threshold=Math.pow(odds,.25);
    let shakes=0;
    while(shakes<4&&(a[shakes]??=R('wildcatch',at,shakes))<threshold)shakes++;
    return {ok:shakes===4,why:shakes===4?'hit':'escape',odds,shakes};
  };
  fn._share=shared||{gate,side,rolls,R};
  return fn;
}
function wildReason505(why){
  return ({random:'普通投球随机判定',silph:'缺少西尔佛检视镜，无法捕捉',devon:'缺少得文侦测镜，无法捕捉',off:'捕捉已关',target:'捕捉设置跳过',full:'满仓，无法投球',candy:'重复个体会换成经验糖，不入包',unknown:'条件不足，无法预判',hit:'预计能抓到',escape:'预计会挣脱'})[why]||'捕获条件待核实';
}
function wildShot480(s,id,now,capture,species){
  return wildChance505(s,id,now,capture,species,s.rst?.wildRate);
}
// Only an isolated, adjacent counter change establishes the result. A stale
// box or a skipped save must never turn absence of a receipt into a loss.
function wildProof505(lock,snap,now){
  const c=snap?.capture505,a=snap?.rst;
  if(!c||!a||!lock.seenBattleAt||!lock.seenEnemy||lock.seenWildN!==lock.at+1||
     snap.wildN!==lock.seenWildN||!lock.seed||lock.seed!==snap.seed?.since+':'+snap.seed?.id||
     a.ch!==lock.ci||a.battle||a.why||!Number.isInteger(lock.seenNode)||a.node<lock.seenNode||a.node>lock.seenNode+1||
     now<lock.seenBattleAt||now-lock.seenBattleAt>120000||
     ![lock.seenThrows,lock.seenCaught,c.throws,c.caught].every(v=>Number.isSafeInteger(v)&&v>=0))return null;
  const balls=c.throws-lock.seenThrows,got=c.caught-lock.seenCaught;
  if(balls===1&&got===0)return 'escaped';
  if(balls===0&&got===1)return 'converted';
  if(balls===1&&got===1)return 'landed';
  if(balls===0&&got===0&&lock.seenOff&&c.on===false)return 'disabled';
  return null;
}
function wildObserved505(s,a,id,now,W,capture,species){
  const odds=wildShot480(s,id,now,capture,species);
  const R=W?.key&&s.seed?mkRoll(W.key,s.seed.since,s.seed.id):null;
  const buffs=Object.values(s.buffs||{}).filter(b=>b&&b.key&&(!b.until||+b.until>now)).map(b=>b.key).sort();
  return {seenEnemy:id,seenCh:a.ch??null,seenNode:a.node??null,seenNodeName:a.nodeName||null,
    seenPhase:wildPhaseAt(now,s.story?.unlocked),seenBuffs:buffs.length?buffs:null,
    seenOff:!!a.captureOff,seenOdds:odds,seenWildN:s.wildN,
    seenThrows:s.capture505?.throws??null,seenCaught:s.capture505?.caught??null,
    seenShakes:a.battleShiny?wildShakes505(R,a.battleWk,odds):null};
}
function wildPreflight505(lock,s,W,species,capture,now){
  if(lock?.candy561)return '已停止换糖预约';
  if(!lock?.requireCatch505)return '';
  if(!s?.seed||!W?.key||!capture)return '捕获数据待载入';
  const at=lock.at,eta=wildEta(s.wildPace,at-s.wildN+1,now);
  const time=eta&&s.wildPace?.owner===ugOwner(s)&&s.wildPace?.n===s.wildN?
    Math.max(now,s.wildPace.at+s.wildPace.ms*(at-s.wildN+1)):now;
  if(lock.normal506){
    const target=lock.formId||lock.id;
    if(lock.normal506==='new'&&normalCaught508(s,target,species))return '目标已收录';
    const reg=species?.regions?.[lock.reg],R=mkRoll(W.key,s.seed.since,s.seed.id);
    if(!reg||R('wild',at,0)<wildRate(W.shinyRate||1/2048,wildRegionDone(reg,wildRegistered(species,s)),wildShinyBuff(s,time)))return '为异色让路';
  }
  const shot=wildCatcher505(s,W,species,capture)(lock.formId||lock.id,at,time,lock.reg,!lock.normal506,undefined,lock);
  return shot.ok?'':wildReason505(shot.why);
}
// Official wild catch math (vo + Ra + Ve):
// For a shiny ordinal `at`, catch succeeds iff max(R('wildcatch',at,0..3))^4 < min(0.6*mult, rate/255*mult).
// Analyze which legitimate in-game changes (capture berries, region/map, pool berries, time/weather,
// shiny-rate berry, or capture/PC toggles) can turn an uncatchable period into a catchable one.
function wildRescue516(s,W,species,capture,opt={}){
  const now=Number.isFinite(+opt.now)?+opt.now:Date.now(),rows=Array.isArray(opt.rows)?opt.rows:[];
  const R=opt.R||(s?.seed&&W?.key?mkRoll(W.key,s.seed.since,s.seed.id):null);
  const out={minNeed:null,maxCap:.9,impossibleAt:false,options:[],ats:[]};
  if(!s?.seed||!W?.key||!species?.sp||!capture||!R)return out;
  const rewind=+opt.rewind||0,unlocked=Number.isInteger(opt.unlocked)?opt.unlocked:(s.story?.unlocked??999);
  const period=Number.isInteger(+opt.period)&&+opt.period>0?Math.min(19,+opt.period):0;
  const filter=opt.filter||'all',nameOf=opt.nameOf||(id=>species.sp[id]?.n||'#'+id);
  const shIdx=opt.shIdx||wildShinyIndex(s);
  const reachable=r=>r?.entry&&r.region?.next&&r.entry.ci<=unlocked&&!(r.entry.wildCount&&r.region.next.left+rewind<=r.entry.wildBefore);
  const stateOf=id=>wildShinyState(id,shIdx);
  const matchF=st=>wildFilterMatch(st,filter);
  const atSet=new Set();
  for(const r of rows)if(reachable(r)&&Number.isSafeInteger(r.region.next.at))atSet.add(r.region.next.at);
  for(const at of atSet){
    const info=wildOrdinalInfo556(R,at);
    if(!info)continue;
    out.ats.push(info);
    if(out.minNeed===null||info.need<out.minNeed)out.minNeed=info.need;
  }
  out.impossibleAt=out.minNeed!==null&&out.minNeed>=.9;
  const cfg=s.capture505||{on:s.huntCapture!==false,shiny:true};
  if(cfg.on===false)out.options.push({kind:'off',text:'游戏已关闭捕捉，先在冒险页开启捕捉开关。'});
  if(cfg.full===true)out.options.push({kind:'full',text:'PC 仓库已满，先腾出至少 1 个空位。'});
  if(cfg.on===false||cfg.full===true||cfg.shiny===false||s.huntCapture===false)return out;
  const hasWildN=Number.isSafeInteger(s.wildN)&&s.wildN>=0;
  const pace=opt.pace!==undefined?opt.pace:s.wildPace;
  const baseForecast=opt.forecast||(hasWildN?wildForecast(R,s.wildN,W,s,pace,now):null);
  const arrival=typeof opt.arrival==='function'?opt.arrival:(baseForecast?left=>baseForecast.timeOf(left):()=>now);
  const rowTime=r=>typeof opt.arrival==='function'?arrival(r.region.next.left):(Number.isFinite(+r.region.next.time)?+r.region.next.time:arrival(r.region.next.left));
  const curShot=opt.shot||wildCatcher505(s,W,species,capture,{R});
  // Untimed previews describe the current conditions, not an ETA promise.
  out.timed=!!baseForecast?.timed||(!opt.forecast&&typeof opt.arrival==='function');
  if(opt.qByAtMap instanceof Map&&hasWildN){
    for(const info of out.ats){
      const qEntry=opt.qByAtMap.get(info.at);
      const it=qEntry?.item;
      if(!it||it.normal506)continue;
      const qLeft=Math.max(1,it.at-s.wildN+1),qTime=arrival(qLeft),fid=it.formId??it.id;
      const qRes=curShot(fid,info.at,qTime,it.reg,true,undefined,it);
      if(!qRes.ok&&qRes.why==='escape'){
        out.queuedWarn={idx:qEntry.idx,uid:it.uid,id:fid,name:nameOf(fid),at:info.at,need:info.need,
          impossible:info.impossible,odds:qRes.odds,shakes:qRes.shakes};
        break;
      }
    }
  }
  const HOUR=3600000;
  const bagOf=key=>{
    const v=s.items?.[key];
    return Number.isSafeInteger(v)&&v>0?v:(Number.isFinite(+v)&&+v>0?Math.floor(+v):0);
  };
  // Official berry duration: 1h per berry, same-berry top-up via berryGain510 up to 8h cap; switching resets to 1h.
  const berryUntil=(fam,key)=>{
    const bag=bagOf(key);
    if(bag<=0)return 0;
    const cur=huntActive(s,fam,now);
    let left=cur&&cur.key===key?cur.until-now:0,used=0;
    if(!cur||cur.key!==key){left=HOUR;used=1;}
    while(used<bag){
      const gain=berryGain510(left);
      if(!(gain>0))break;
      left+=gain;used++;
    }
    return used>0?now+left:0;
  };
  const countAt=(fam,key,t)=>{
    const cur=huntActive(s,fam,now);
    const start=cur?.key===key?cur.until:now;
    return Math.max(1,Math.floor((t-start)/HOUR)+1);
  };
  const addSamples=(list,limit=3)=>{
    const seen=new Set(),res=[];
    for(const item of list){
      const key=item.id+'|'+item.label;
      if(seen.has(key))continue;seen.add(key);
      res.push(item);if(res.length>=limit)break;
    }
    return res;
  };
  // 1. Capture berries (razz-berry x1.25, golden-razz-berry x1.5) on the same period's reachable routes
  if(out.minNeed!==null&&out.minNeed<.9){
    const live=rows.filter(r=>reachable(r)&&matchF(r.state));
    const checkBerry=(key,mult,label)=>{
      const bag=bagOf(key);
      if(bag<=0)return null;
      const until=berryUntil('capture',key);
      if(!(until>now))return null;
      const virt={...s,buffs:{...(s.buffs||{}),capture:{key,until}}};
      const test=wildCatcher505(virt,W,species,capture,{R,share:curShot._share});
      const hits=[],hitKeys=new Set();
      const later=new Map();
      for(const r of live){
        const t=rowTime(r);
        if(!Number.isFinite(t))continue;
        const delayed=t>=until;
        if(delayed&&(!out.timed||t<now+HOUR))continue;
        const baseRes=r.shot??curShot(r.id,r.region.next.at,t,r.region.reg,true,undefined,r.entry);
        if(baseRes?.ok)continue;
        const activeAt=huntActive(s,'capture',t)?.key||'';
        const activeMult=activeAt==='golden-razz-berry'?1.5:activeAt==='razz-berry'?1.25:1;
        if(activeMult>=mult)continue;
        // A single berry used shortly before the throw is a separate,
        // conditional suggestion. Never count it as a hit with today's buff.
        if(delayed&&!later.has(t)){
          const near={...virt,buffs:{...virt.buffs,capture:{key,until:t+HOUR/2}}};
          later.set(t,wildCatcher505(near,W,species,capture,{R,share:curShot._share}));
        }
        const res=(delayed?later.get(t):test)(r.id,r.region.next.at,t,r.region.reg,true,undefined,r.entry);
        if(res.ok){
          if(delayed){
            if(!out.later)out.later={berry:key,label,id:r.id,name:nameOf(r.id),place:r.entry.label,left:r.region.next.left};
            continue;
          }
          hits.push({id:r.id,name:nameOf(r.id),label:r.entry.label,state:r.state,at:r.region.next.at,odds:res.odds,count:countAt('capture',key,t)});
          hitKeys.add(r.region.reg+'|'+r.entry.ci+'|'+(r.part??r.entry.part??r.entry.nm)+'|'+r.region.next.at);
        }
      }
      if(!hits.length)return null;
      hits.sort((a,b)=>Number(a.state!=='miss')-Number(b.state!=='miss')||b.odds-a.odds);
      return {opt:{kind:'berry',berry:key,label,mult,bag,total:hits.length,
        miss:hits.filter(x=>x.state==='miss').length,samples:addSamples(hits)},keys:hitKeys};
    };
    const razz=checkBerry('razz-berry',1.25,'蔓莓果 ×1.25');
    if(razz)out.options.push(razz.opt);
    const gold=checkBerry('golden-razz-berry',1.5,'金色蔓莓果 ×1.5');
    if(gold&&(!razz||gold.opt.total>razz.opt.total||gold.opt.miss>razz.opt.miss||[...gold.keys].some(k=>!razz.keys.has(k))))out.options.push(gold.opt);
  }
  // 2. Switching to another unlocked region (different region completion -> different shiny ordinal or species)
  if(Array.isArray(opt.allRows)&&opt.allRows.length>rows.length){
    const curIds=new Set(rows.map(r=>r.region?.reg));
    const other=opt.allRows.filter(r=>reachable(r)&&!curIds.has(r.region?.reg)&&(r.shot??curShot(r.id,r.region.next.at,rowTime(r),r.region.reg,true,undefined,r.entry))?.ok&&matchF(r.state));
    if(other.length){
      other.sort((a,b)=>Number(a.state!=='miss')-Number(b.state!=='miss')||a.region.next.left-b.region.next.left);
      out.options.push({kind:'region',total:other.length,miss:other.filter(x=>x.state==='miss').length,
        samples:addSamples(other.map(r=>({id:r.id,name:nameOf(r.id),label:r.entry.label,reg:r.region.reg,state:r.state})))});
    }
  }
  // 3. Relaxing filter (if filtered to miss, check if gone/have are catchable on the same period)
  if(filter==='miss'){
    const anyCatch=rows.filter(r=>reachable(r)&&(r.shot??curShot(r.id,r.region.next.at,rowTime(r),r.region.reg,true,undefined,r.entry))?.ok&&r.state!=='miss');
    if(anyCatch.length){
      out.options.push({kind:'filter',total:anyCatch.length,
        samples:addSamples(anyCatch.map(r=>({id:r.id,name:nameOf(r.id),label:r.entry.label,state:r.state})))});
    }
  }
  // 4 & 5 reuse predictWildRegions so route wild counts, tide/day/night gates, forms and periods match the game.
  const rawWxOf=opt.wxOf,rawPhaseOf=typeof opt.phaseOf==='function'?opt.phaseOf:wildPhaseAt;
  const wxMemo=new Map();
  const wxOf=typeof rawWxOf==='function'?(ci,nm,indoor,t)=>{
    if(indoor)return null;
    const k=Math.floor((+t||now)/3600000)+'|'+ci+'|'+nm;
    if(wxMemo.has(k))return wxMemo.get(k);
    const v=rawWxOf(ci,nm,indoor,t);
    wxMemo.set(k,v);
    return v;
  }:null;
  const phaseAt=t=>rawPhaseOf(t,unlocked);
  const registered=opt.registered||wildRegistered(species,s);
  const tierOf=id=>+(species.sp[id]?.y||0),linkSide=s.linkSide||s.link?.side||'';
  const baseBuffOf=typeof opt.bctx==='function'?opt.bctx:(t=>wildBuffCtx({buffs:s.buffs||{},dexHere:s.dexHere||{},tierOf,linkSide,W,now:t}));
  const poolRegIds=[],seenPoolReg=new Set();
  const pushPoolReg=rg=>{const id=typeof rg==='string'?rg:rg?.reg;if(id&&!seenPoolReg.has(id)){seenPoolReg.add(id);poolRegIds.push(id);}};
  if(Array.isArray(opt.regs)){
    for(const rg of opt.regs)if(typeof rg==='string'||rg?.next)pushPoolReg(rg);
  }else{
    for(const r of rows)if(r?.region?.next)pushPoolReg(r.region.reg);
  }
  const prevMeta=WMETA,prevQuests=wildQuests;
  if(s.wildGifts)setWildMeta(W,s.wildGifts);
  try{
    // 4. Pool-changing berries (cheri/bluk/nanab/enigma) re-rolling species on the SAME ordinal `at`
    const poolBerries=[['cheri-berry','樱子果（普通池）','rare'],['bluk-berry','墨莓果（罕见池）','rare'],
      ['nanab-berry','蕉香果（稀有池）','rare'],['enigma-berry','谜芝果（未图鉴池）','dex']].filter(([key])=>bagOf(key)>0);
    if(poolBerries.length&&hasWildN&&out.minNeed!==null&&!out.impossibleAt&&poolRegIds.length&&typeof wxOf==='function'){
      const curShinyBuff=wildShinyBuff(s,now);
      const predForecast=opt.forecast||(baseForecast?.timed?baseForecast:null);
      const baseFid=new Map(),baseOk=new Set();
      if(rows.length){
        for(const r of rows){
          if(!reachable(r)||!atSet.has(r.region.next.at))continue;
          const m=r.entry,fid=r.id??m.formId??m.id,key=r.region.reg+'|'+m.ci+'|'+(r.part??m.part)+'|'+r.region.next.at;
          baseFid.set(key,fid);
          if(matchF(r.state)&&(r.shot??curShot(fid,r.region.next.at,rowTime(r),r.region.reg,true,undefined,m)).ok)baseOk.add(key);
        }
      }else{
        const basePred=predictWildRegions(R,s.wildN,W,{unlocked,buff:curShinyBuff,phase:phaseAt(now),registered,
          shiny:s.dexShiny||[],shinyState:shIdx,regions:species.regions||{},regs:poolRegIds,enterAt:now,period,light:true,
          wxOf,forecast:predForecast,timeOf:predForecast?predForecast.timeOf:arrival,phaseOf:phaseAt,patternZone:s.patternZone,buffOf:baseBuffOf});
        for(const rg of basePred){
          if(!rg.next||!atSet.has(rg.next.at))continue;
          const t=predForecast?(rg.next.time??predForecast.timeOf(rg.next.left)):arrival(rg.next.left);
          for(const m of rg.maps||[]){
            if(m.ci>unlocked||(m.wildCount&&rg.next.left+rewind<=m.wildBefore))continue;
            const fid=m.formId??m.id,key=rg.reg+'|'+m.ci+'|'+m.part+'|'+rg.next.at;
            baseFid.set(key,fid);
            if(matchF(stateOf(fid))&&curShot(fid,rg.next.at,t,rg.reg,true,undefined,m).ok)baseOk.add(key);
          }
        }
      }
      for(const [bk,blabel,family] of poolBerries){
        const bag=bagOf(bk);
        if(bag<=0)continue;
        const until=berryUntil(family,bk);
        if(!(until>now))continue;
        const vb={...(s.buffs||{}),[family]:{key:bk,until}};
        const buffCache=new Map();
        const buffOf=t=>{if(!buffCache.has(t))buffCache.set(t,wildBuffCtx({buffs:vb,dexHere:s.dexHere||{},tierOf,linkSide,W,now:t}));return buffCache.get(t);};
        const pred=predictWildRegions(R,s.wildN,W,{unlocked,buff:curShinyBuff,phase:phaseAt(now),registered,
          shiny:s.dexShiny||[],shinyState:shIdx,regions:species.regions||{},regs:poolRegIds,enterAt:now,period,light:true,
          wxOf,forecast:predForecast,timeOf:predForecast?predForecast.timeOf:arrival,phaseOf:phaseAt,patternZone:s.patternZone,buffOf});
        const hits=[];
        for(const rg of pred){
          if(!rg.next||!atSet.has(rg.next.at))continue;
          const t=predForecast?(rg.next.time??predForecast.timeOf(rg.next.left)):arrival(rg.next.left);
          if(!(until>t)||huntActive(s,family,t)?.key===bk)continue;
          for(const m of rg.maps||[]){
            if(m.ci>unlocked||(m.wildCount&&rg.next.left+rewind<=m.wildBefore))continue;
            const fid=m.formId??m.id,key=rg.reg+'|'+m.ci+'|'+m.part+'|'+rg.next.at;
            if(baseOk.has(key)||baseFid.get(key)===fid)continue;
            const st=stateOf(fid);
            if(!matchF(st))continue;
            const res=curShot(fid,rg.next.at,t,rg.reg,true,undefined,m);
            if(res.ok)hits.push({id:fid,name:nameOf(fid),label:m.label,state:st,odds:res.odds,count:countAt(family,bk,t)});
          }
        }
        if(hits.length){
          hits.sort((a,b)=>Number(a.state!=='miss')-Number(b.state!=='miss')||b.odds-a.odds);
          out.options.push({kind:'pool',berry:bk,label:blabel,bag,
            total:hits.length,miss:hits.filter(x=>x.state==='miss').length,samples:addSamples(hits)});
        }
      }
    }
    // 5. Starf berry (x2 shiny rate) -> unlocks a genuinely new shiny ordinal for this period within real duration
    const starfBag=bagOf('starf-berry');
    const curStarf=huntActive(s,'shiny',now);
    const starfUntil=starfBag>0?berryUntil('shiny','starf-berry'):0;
    const starfExtends=starfUntil>now&&(!curStarf||(baseForecast?.timed&&Number.isFinite(baseForecast.cut)&&starfUntil>curStarf.until));
    const starfRegs=Array.isArray(opt.openRegs)&&opt.openRegs.length?opt.openRegs:poolRegIds;
    if(hasWildN&&starfExtends&&typeof wxOf==='function'&&starfRegs.length){
      const s2={...s,buffs:{...(s.buffs||{}),shiny:{key:'starf-berry',until:starfUntil}}};
      const f2=wildForecast(R,s.wildN,W,s2,pace,now);
      const curCut=curStarf?(baseForecast?.timed?baseForecast.cut:Infinity):s.wildN;
      const pred2=predictWildRegions(R,s.wildN,W,{unlocked,buff:2,phase:phaseAt(now),registered,
        shiny:s.dexShiny||[],shinyState:shIdx,regions:species.regions||{},regs:starfRegs,enterAt:now,period,light:true,
        wxOf,forecast:f2.timed?f2:null,timeOf:f2.timed?f2.timeOf:arrival,phaseOf:phaseAt,patternZone:s.patternZone,buffOf:baseBuffOf});
      const hits=[];
      for(const rg of pred2){
        if(!rg.next)continue;
        const at=rg.next.at;
        if(atSet.has(at)||!(at>=curCut&&at<f2.cut))continue;
        const baseRate=wildRate(W.shinyRate||1/2048,rg.done,1);
        if(R('wild',at,0)<baseRate)continue;
        const t=f2.timed?(rg.next.time??f2.timeOf(rg.next.left)):arrival(rg.next.left);
        if(!(starfUntil>t))continue;
        for(const m of rg.maps||[]){
          if(m.ci>unlocked||(m.wildCount&&rg.next.left+rewind<=m.wildBefore))continue;
          const fid=m.formId??m.id,st=stateOf(fid);
          if(!matchF(st))continue;
          const res=curShot(fid,at,t,rg.reg,true,undefined,m);
          if(res.ok)hits.push({id:fid,name:nameOf(fid),label:m.label,reg:rg.reg,left:rg.next.left,at,state:st,odds:res.odds,count:countAt('shiny','starf-berry',t)});
        }
      }
      if(hits.length){
        hits.sort((a,b)=>Number(a.state!=='miss')-Number(b.state!=='miss')||a.left-b.left);
        out.options.push({kind:'starf',berry:'starf-berry',label:'星桃果 ×2 闪光率',bag:starfBag,
          total:hits.length,miss:hits.filter(x=>x.state==='miss').length,left:hits[0].left,samples:addSamples(hits)});
      }
    }
    // 6. Active Starf berry expiry: pausing wild encounters until curStarf.until drops 2x-only dead ordinals
    if(hasWildN&&curStarf&&curStarf.until>now&&curStarf.until-now<=8*HOUR+60000&&typeof wxOf==='function'&&starfRegs.length){
      const tExp=curStarf.until+1000,waitMin=Math.max(1,Math.ceil((curStarf.until-now)/60000));
      const sExp={...s,buffs:{...(s.buffs||{}),shiny:null}};
      const paceExp=pace?{...pace,at:pace.at+(tExp-now)}:null;
      const fExp=wildForecast(R,s.wildN,W,sExp,paceExp,tExp);
      const predExp=predictWildRegions(R,s.wildN,W,{unlocked,buff:1,phase:phaseAt(tExp),registered,
        shiny:s.dexShiny||[],shinyState:shIdx,regions:species.regions||{},regs:starfRegs,enterAt:tExp,period,light:true,
        wxOf,forecast:fExp.timed?fExp:null,timeOf:fExp.timed?fExp.timeOf:(()=>tExp),phaseOf:phaseAt,patternZone:s.patternZone,buffOf:baseBuffOf});
      const tryCaptureModes=[[null,''],...(bagOf('razz-berry')>0?[['razz-berry','蔓莓果 ×1.25']]:[]),...(bagOf('golden-razz-berry')>0?[['golden-razz-berry','金色蔓莓果 ×1.5']]:[])];
      for(const [ck,clabel] of tryCaptureModes){
        const shotExp=ck?wildCatcher505({...sExp,buffs:{...(sExp.buffs||{}),capture:{key:ck,until:tExp+HOUR}}},W,species,capture,{R,share:curShot._share}):
          wildCatcher505(sExp,W,species,capture,{R,share:curShot._share});
        const hits=[];
        for(const rg of predExp){
          if(!rg.next||atSet.has(rg.next.at))continue;
          const t=fExp.timed?(rg.next.time??fExp.timeOf(rg.next.left)):tExp;
          if(ck&&t>=tExp+berryUntil('capture',ck)-now)continue;
          for(const m of rg.maps||[]){
            if(m.ci>unlocked||(m.wildCount&&rg.next.left+rewind<=m.wildBefore))continue;
            const fid=m.formId??m.id,st=stateOf(fid);
            if(!matchF(st))continue;
            const res=shotExp(fid,rg.next.at,t,rg.reg,true,undefined,m);
            if(res.ok)hits.push({id:fid,name:nameOf(fid),label:m.label,reg:rg.reg,left:rg.next.left,at:rg.next.at,state:st,odds:res.odds});
          }
        }
        if(hits.length){
          hits.sort((a,b)=>Number(a.state!=='miss')-Number(b.state!=='miss')||a.left-b.left);
          const ordExp=wildOrdinalInfo556(R,hits[0].at);
          out.options.push({kind:'starf_expire',waitMin,until:curStarf.until,at:hits[0].at,need:ordExp?.need??null,
            left:hits[0].left,berry:ck,berryLabel:clabel,total:hits.length,
            miss:hits.filter(x=>x.state==='miss').length,samples:addSamples(hits)});
          break;
        }
      }
    }
    // 7. Waiting 1..6 hours (pausing wilds) for weather / day-night / tide change on a <90% threshold ordinal
    if(hasWildN&&out.minNeed!==null&&!out.impossibleAt&&poolRegIds.length&&typeof wxOf==='function'){
      const baseAlreadyOk=rows.some(r=>reachable(r)&&matchF(r.state)&&(r.shot??curShot(r.id,r.region.next.at,rowTime(r),r.region.reg,true,undefined,r.entry))?.ok);
      if(!baseAlreadyOk){
        const capModes=[[null,''],...(bagOf('razz-berry')>0?[['razz-berry','蔓莓果 ×1.25']]:[]),...(bagOf('golden-razz-berry')>0?[['golden-razz-berry','金色蔓莓果 ×1.5']]:[])];
        let foundWait=null;
        for(let h=1;h<=6&&!foundWait;h++){
          const startH=now+h*HOUR,buffH=wildShinyBuff(s,startH);
          const paceH=pace?{...pace,at:pace.at+h*HOUR}:null;
          const fH=wildForecast(R,s.wildN,W,s,paceH,startH);
          const predH=predictWildRegions(R,s.wildN,W,{unlocked,buff:buffH,phase:phaseAt(startH),registered,
            shiny:s.dexShiny||[],shinyState:shIdx,regions:species.regions||{},regs:poolRegIds,enterAt:startH,period,light:true,
            wxOf,forecast:fH.timed?fH:null,timeOf:fH.timed?fH.timeOf:(()=>startH),phaseOf:phaseAt,patternZone:s.patternZone,buffOf:baseBuffOf});
          for(const [ck,clabel] of capModes){
            const shotH=ck?wildCatcher505({...s,buffs:{...(s.buffs||{}),capture:{key:ck,until:startH+HOUR}}},W,species,capture,{R,share:curShot._share}):curShot;
            const hits=[];
            for(const rg of predH){
              if(!rg.next||!atSet.has(rg.next.at))continue;
              const t=fH.timed?(rg.next.time??fH.timeOf(rg.next.left)):startH;
              if(ck&&t>=startH+Math.max(HOUR,berryUntil('capture',ck)-now))continue;
              for(const m of rg.maps||[]){
                if(m.ci>unlocked||(m.wildCount&&rg.next.left+rewind<=m.wildBefore))continue;
                const fid=m.formId??m.id,st=stateOf(fid);
                if(!matchF(st))continue;
                const res=shotH(fid,rg.next.at,t,rg.reg,true,undefined,m);
                if(res.ok)hits.push({id:fid,name:nameOf(fid),label:m.label,reg:rg.reg,left:rg.next.left,at:rg.next.at,state:st,odds:res.odds});
              }
            }
            if(hits.length){
              hits.sort((a,b)=>Number(a.state!=='miss')-Number(b.state!=='miss')||b.odds-a.odds);
              foundWait={kind:'wait_sky',hours:h,start:startH,at:hits[0].at,left:hits[0].left,
                berry:ck,berryLabel:clabel,total:hits.length,miss:hits.filter(x=>x.state==='miss').length,samples:addSamples(hits)};
              break;
            }
          }
        }
        if(foundWait)out.options.push(foundWait);
      }
    }
    // 8. Preview next catchable period when this period is impossible (>=90%) or has no immediate rescue
    if(hasWildN&&typeof wxOf==='function'&&starfRegs.length&&(out.impossibleAt||!out.options.length)){
      const curShinyBuff=wildShinyBuff(s,now);
      const predForecast=opt.forecast||(baseForecast?.timed?baseForecast:null);
      const capModes=[[null,''],...(bagOf('razz-berry')>0?[['razz-berry','蔓莓果 ×1.25']]:[]),...(bagOf('golden-razz-berry')>0?[['golden-razz-berry','金色蔓莓果 ×1.5']]:[])];
      for(let p=period+1;p<=Math.min(19,period+5)&&!out.nextCatchable;p++){
        const predP=predictWildRegions(R,s.wildN,W,{unlocked,buff:curShinyBuff,phase:phaseAt(now),registered,
          shiny:s.dexShiny||[],shinyState:shIdx,regions:species.regions||{},regs:starfRegs,enterAt:now,period:p,light:true,
          wxOf,forecast:predForecast,timeOf:predForecast?predForecast.timeOf:arrival,phaseOf:phaseAt,patternZone:s.patternZone,buffOf:baseBuffOf});
        for(const [ck,clabel] of capModes){
          const hits=[];
          for(const rg of predP){
            if(!rg.next)continue;
            const ordP=wildOrdinalInfo556(R,rg.next.at);
            if(ordP?.impossible)continue;
            const t=predForecast?(rg.next.time??predForecast.timeOf(rg.next.left)):arrival(rg.next.left);
            const shotP=ck?wildCatcher505({...s,buffs:{...(s.buffs||{}),capture:{key:ck,until:t+HOUR/2}}},W,species,capture,{R,share:curShot._share}):curShot;
            for(const m of rg.maps||[]){
              if(m.ci>unlocked||(m.wildCount&&rg.next.left+rewind<=m.wildBefore))continue;
              const fid=m.formId??m.id,st=stateOf(fid);
              if(!matchF(st))continue;
              const res=shotP(fid,rg.next.at,t,rg.reg,true,undefined,m);
              if(res.ok)hits.push({id:fid,name:nameOf(fid),label:m.label,reg:rg.reg,left:rg.next.left,at:rg.next.at,need:ordP?.need??null,state:st,odds:res.odds});
            }
          }
          if(hits.length){
            hits.sort((a,b)=>Number(a.state!=='miss')-Number(b.state!=='miss')||a.left-b.left);
            out.nextCatchable={period:p,at:hits[0].at,left:hits[0].left,need:hits[0].need,berry:ck,berryLabel:clabel,
              total:hits.length,miss:hits.filter(x=>x.state==='miss').length,samples:addSamples(hits,2)};
            break;
          }
        }
      }
    }
  }finally{
    WMETA=prevMeta;wildQuests=prevQuests;
  }
  return out;
}
// Ordinary reservations share the map controller, never the shiny eligibility
// test. Keep a guard interval on both sides of a higher-priority reservation.
function ordinaryOverlap506(item,other,W){
  if(!item||!other)return false;
  const early=item.at<=other.at?item:other,late=early===item?other:item;
  const ch=wlFindChapter(W,late.ci,late.reg,late.label);
  const margin=ch?wildMaxEntry(ch.routes,late.nm,late.part):null;
  return late.at-early.at<=(Number.isInteger(margin)?margin:32)+6;
}
function manualHunt506(queue,s,now){
  if(!queue?.wishes?.length||!s?.seed)return false;
  const owner=JSON.stringify(s.seed);
  return queue.wishes.some(w=>{
    if(w.auto||w.owner!==owner||huntGate(s,w.id))return false;
    const rule=unlockRule(s,w.id);
    return !rule||eventOpen104(rule,s,now);
  });
}
function normalBase508(id,sp){
  // The 27 Unown glyphs and the three special Pikachu are distinct in FORMS.baseOf.
  return id>=20101&&id<=20127||id===90025||id===90125||id===90225?id:sp?.sp?.[id]?.b||id;
}
function normalCaught508(s,id,sp){
  const has=k=>s?.dexNormal?s.dexNormal.includes(k):
    (s?.dexCaught?.includes(k)||s?.dexLost?.includes(k))&&!s?.dexShiny?.includes(k);
  const base=normalBase508(id,sp);
  return has(id)||base!==id&&has(base);
}
function ordinaryOwned506(s,id){
  return (s?.mons||[]).reduce((n,m)=>n+Number(!!m&&+m.i===id&&!m.s&&wildOwn505(m)),0);
}
function ordinaryPlan506(s,W,species,wx,capture,queue,options={}){
  const now=options.now||Date.now(),mode=options.mode==='add'?'add':'new';
  const only=options.only,n=s?.wildN,start=only?only.at-n+1:5;
  const limit=only?1:Math.max(1,Math.min(1000,options.limit||160)),max=Math.min(64,Math.max(1,options.rows||20));
  const q=(queue?.items||[]).filter(x=>x.seed===s?.seed?.since+':'+s?.seed?.id);
  const rows=[],blocked=why=>({rows,why,scanned:0});
  if(!s?.seed||!Number.isSafeInteger(n)||n<0||!W?.key||!species?.sp||!capture||s.lockOnly||!Number.isInteger(s.story?.unlocked))return blocked('请先同步完整存档');
  if(s.capture505?.on===false)return blocked('请先在游戏中开启捕捉');
  if(only&&(!Number.isSafeInteger(only.at)||start<1||start>1004||only.normal506!==mode||!species.sp[only.formId]))return blocked('请重新查找目标');
  const text=String(options.query||'').trim().normalize('NFKC').toLowerCase().slice(0,40).replace(/^#\s*(?=\d+$)/,'');
  const caught=new Set(s.dexNormal||[...(s.dexCaught||[]),...(s.dexLost||[])].filter(id=>!s.dexShiny?.includes(id))),reserved=new Set(q.filter(x=>x.normal506).map(x=>x.formId||x.id));
  const targets=new Set();
  let other=false;
  for(const id of only?[only.formId]:Object.keys(species.sp).map(Number)){
    if(text&&!String(species.sp[id].n||'').toLowerCase().includes(text)&&String(id)!==text&&String(species.sp[id].b)!==text)continue;
    if(reserved.has(id))continue;
    if((caught.has(id)||caught.has(normalBase508(id,species)))!==(mode==='add')){other=true;continue}
    targets.add(id);
  }
  if(!targets.size&&text&&other)return blocked(mode==='add'?'还没收录普通个体，请选「首次收录」。':'已收录普通个体，请选「数量 +1」。');
  if(!targets.size)return blocked(text?'当前分类里没有这个目标':'这个分类没有可补的目标');
  const R=mkRoll(W.key,s.seed.since,s.seed.id),forecast=wildForecast(R,n,W,s,s.wildPace,now);
  const check=wildCatcher505(s,W,species,capture,{R}),registered=wildRegistered(species,s);
  const routes=[],done=new Map(),off=new Set(),picked=new Set();
  for(const ch of W.ch){
    if(only&&(only.ci!==ch.i||only.reg!==ch.reg))continue;
    if(ch.i>s.story.unlocked||!species.regions?.[ch.reg]||options.reg&&options.reg!=='all'&&options.reg!==ch.reg)continue;
    if(!done.has(ch.reg))done.set(ch.reg,wildRegionDone(species.regions[ch.reg],registered));
    for(const [j,r] of ch.routes.entries())if(+r.wild>0){
      if(only&&(only.part!==j+1||only.nm!==r.nm))continue;
      if(wildMaxEntry(ch.routes,r.nm,j+1)>0)routes.push({ch,j,r});
    }
  }
  // Routes with no eligible target need no per-encounter check. Rebuild the
  // list on the same calendar, weather, tide and effect boundaries as pools.
  let windowKey,phase,buff,scanned=0;
  const known=new Map(),active=[],effects=[...Object.values(s.buffs||{}),...Object.values(s.roam?.at||{})];
  function possible(id,lv,reg){
    if(targets.has(id)||id===666||targets.has(W.female?.[id]))return true;
    const key=reg+'/'+id+'/'+lv;
    if(!known.has(key))known.set(key,wildStages(W,id,lv,reg).some(x=>targets.has(x.id)||x.id===666||targets.has(W.female?.[x.id])));
    return known.get(key);
  }
  function selectRoutes(t){
    phase=wildPhaseAt(t,s.story.unlocked);
    const key=[Math.floor(t/3600000),phase,wDayLocal(t),wDayParis(t),wildLowTide(t),...effects.map(x=>+(x?.until>t))].join('|');
    if(key===windowKey)return;
    windowKey=key;active.length=0;
    buff=wildBuffCtx({buffs:s.buffs,dexHere:s.dexHere,linkSide:s.linkSide,now:t,W});
    const mult=wildShinyBuff(s,t);
    for(const {ch,r,j} of routes){
      const sky=wildSky(ch.i,r.nm,r.indoor,t,s.roam,wx);
      // A tap replays one route on the main thread without changing the
      // shiny panel's current quest state.
      const pool=wildPoolOf(r,phase,sky,ch.reg,t,buff,s.wildGifts??null,W),myth=ch.myth||W.myth?.[ch.reg];
      if(pool.length&&(targets.has(myth?.id)||pool.some(x=>possible(x.id,x.max??x.min,ch.reg))))
        active.push({ch,r,j,sky,pool,myth,rate:wildRate(W.shinyRate||1/2048,done.get(ch.reg),mult)});
    }
  }
  for(let left=start;left<limit+start&&rows.length<max&&picked.size<targets.size;left++){
    const at=n+left-1,t=forecast.timeOf(left);
    if(left===start||forecast.timed)selectRoutes(t);
    scanned++;
    if(!active.length)continue;
    const roll=R('wild',at,0),shown=new Map();
    for(const {ch,r,j,sky,pool,myth,rate} of active){
      if(roll<rate)continue;
      const sp=pickWildAt(R,at,pool,myth,W.mew||3e-4);
      if(!sp||!possible(sp.id,sp.lv,ch.reg))continue;
      wildDecorate(R,W,sp,at,ch.reg,buff,s.patternZone);
      for(const stage of sp.stages||[{id:sp.id,p:1}]){
        const id=+stage.id;
        if(!targets.has(id)||picked.has(id)||stage.p<=0||(shown.get(id)?.stage||0)>=stage.p)continue;
        const why=scopeReason508(s,species,ch.i,r.nm,id);
        if(why){off.add(why);continue}
        const result=check(id,at,t,ch.reg,false);
        if(!result.ok){off.add(result.why);continue}
        const win=wildForecastEntry(ch.routes,j,left,forecast);
        if(!win||win.min>left||win.max>left-2)continue;
        const row={normal506:mode,requireCatch505:true,ci:ch.i,reg:ch.reg,nm:r.nm,label:ch.label,part:j+1,at,
          id:sp.id,formId:id,stage:stage.p,odds:result.odds,left,time:t,wx:sky,phase,indoor:!!r.indoor};
        if(q.some(x=>ordinaryOverlap506(row,x,W)))continue;
        shown.set(id,row);
      }
    }
    for(const row of [...shown.values()].sort((a,b)=>b.stage-a.stage||a.formId-b.formId)){
      if(rows.length>=max)break;
      picked.add(row.formId);
      rows.push(row);
    }
  }
  return {rows,scanned,timed:forecast.timed,why:rows.length?'':off.has('candy')?'重复个体会换成经验糖，无法多留一只。可检查游戏里的家族保留设置。':off.has('target')?'捕捉设置会跳过目标。':off.size?wildReason505(off.values().next().value):'所查范围内没有可投球并保留的目标'};
}
// Search forward once in the worker. Only inspect unlocked maps whose
// actual pools can yield this target or one of its directed predecessors.
// Rechecking a button uses the same path with a single ordinal and route.
function wildFind842(s,W,S,wx,capture,evo,q,opt={}){
  const n=s?.wildN,now=opt.now??Date.now(),target=+opt.id,only=opt.only,rows=[];
  const blocked=why=>({rows,why,scanned:0});
  if(!s?.seed||!ugOwner(s)||s.lockOnly||!s.wildGifts||!Array.isArray(s.mons)||!s.mons.length||!Number.isSafeInteger(n)||n<0||
    !Number.isInteger(s.story?.unlocked)||!S?.sp?.[target]||!W?.key||!capture)return blocked('请先同步完整进度');
  if(!s.capture505?.on||s.huntCapture===false||s.capture505.shiny===false)return blocked('请先开启异色捕捉');
  if(s.capture505.full)return blocked('仓库已满，先腾出空位');
  if(only&&(!Number.isSafeInteger(only.at)||only.at<n))return blocked('这次遇怪已过去');
  const sources=new Set([target]),base=id=>S.sp[id]?.b||id;
  // A sibling, a different letter, a different pattern and a Mega are
  // never interchangeable. A route to a pre-evolution is not a free evolution.
  // The evolution book stores the rule on the species. Use the exact
  // directed edge too, so e.g. a large pumpkin keeps its own size.
  const parents=new Map();
  for(const [parent,children] of Object.entries(W.catch505?.kids||{})){
    for(const child of children){
      if(base(child)===666||!S.sp[parent])continue;
      const rules=evo?.from?.[child]||evo?.from?.[base(child)];
      if(!rules?.some(path=>+path.from===base(+parent)))continue;
      if(child!==base(child)&&+parent===base(+parent))continue;
      if(!parents.has(child))parents.set(child,[]);
      parents.get(child).push(+parent);
    }
  }
  for(const id of sources)for(const parent of parents.get(id)||[])sources.add(parent);
  const possible=new Set([...sources].map(base));
  for(const [from,paths] of Object.entries(W.evo||{}))if(paths.some(([to])=>possible.has(base(to))))possible.add(+from);
  const R=mkRoll(W.key,s.seed.since,s.seed.id),forecast=wildForecast(R,n,W,s,s.wildPace,now);
  const registered=wildRegistered(S,s),shot=wildCatcher505(s,W,S,capture,{R});
  const routes=[],seed=s.seed.since+':'+s.seed.id,queue=(q?.items||[]).filter(i=>!i.candy561&&(!i.seed||i.seed===seed));
  const blockedAt=new Set(queue.map(i=>i.at));
  let locked=false;
  for(const ch of W.ch){
    if(!S.regions?.[ch.reg]||only&&ch.i!==only.ci)continue;
    const done=wildRegionDone(S.regions[ch.reg],registered),myth=ch.myth||W.myth?.[ch.reg];
    for(const [j,r] of ch.routes.entries()){
      if(!r.wild||only&&(only.part!==j+1||only.nm!==r.nm))continue;
      if(!sources.has(myth?.id)&&!r.pools?.some(pool=>pool.some(x=>possible.has(base(+x[0]))))&&
         !r.pool?.some(x=>possible.has(base(+x.id)))&&!rotomRoutes.some(x=>sources.has(x.id)&&x.chapter===ch.i&&x.route===r.nm))continue;
      if(ch.i>s.story.unlocked){locked=true;continue}
      routes.push({ch,j,r,done,myth});
    }
  }
  if(!routes.length)return blocked(locked?'能遇到的章节还没解锁':'已解锁的野生路线里没有这个目标或可进化的前身');
  const limit=only?1:Math.min(4000000,Math.max(1,Math.floor(opt.limit||200000)));
  const start=only?only.at:n,rate=W.shinyRate||1/2048,ceiling=wildRate(rate,true,wildShinyBuff(s,now));
  const rewind=+(s.rst?.battleKind==='wild'&&s.rst?.battleWk===n-1);
  let scanned=0,uncertain,blockedWhy='',conflict=false;
  for(let at=start;at<start+limit;at++){
    scanned++;
    const roll=R('wild',at,0);
    if(roll>=ceiling)continue;
    const left=at-n+1,time=forecast.timeOf(left),mult=wildShinyBuff(s,time);
    if(roll>=wildRate(rate,true,mult))continue;
    const phase=wildPhaseAt(time,s.story.unlocked),buff=wildBuffCtx({buffs:s.buffs,dexHere:s.dexHere,linkSide:s.linkSide,W,now:time});
    let best=null;
    for(const {ch,j,r,done,myth} of routes){
      const chance=wildRate(rate,done,mult);
      if(roll>=chance)continue;
      const sky=wildSky(ch.i,r.nm,r.indoor,time,s.roam,wx);
      const pool=wildPoolOf(r,phase,sky,ch.reg,time,buff,s.wildGifts,W);
      const hit=pickWildAt(R,at,pool,myth,W.mew||3e-4);
      if(!hit||!possible.has(base(hit.id)))continue;
      wildDecorate(R,W,hit,at,ch.reg,buff,s.patternZone);
      const stages=(hit.stages||[{id:hit.id,p:1}]).filter(x=>x.p>0);
      const matches=stages.filter(x=>sources.has(x.id)&&!(x.id===666&&!vivGroups[s.patternZone]));
      if(!matches.length)continue;
      const win=wildForecastEntry(ch.routes,j,left+rewind,forecast);
      if(!win||win.min>left+rewind)continue;
      const row={ci:ch.i,part:j+1,reg:ch.reg,label:ch.label,nm:r.nm,id:hit.id,at,rate:chance,
        requireCatch505:true,left,time,phase,wx:sky,indoor:!!r.indoor};
      if(blockedAt.has(at)||queue.some(x=>ordinaryOverlap506(row,x,W))){conflict=true;continue}
      const yes=[];
      for(const x of matches){
        if(huntIds.includes(x.id)&&huntBlock(s,x.id))continue;
        const res=shot(x.id,at,time,ch.reg,true,undefined,row);
        if(res.ok&&res.why==='hit')yes.push({...x,odds:res.odds});
        else blockedWhy=wildReason505(res.why);
      }
      if(!yes.length)continue;
      const primary=yes[0];
      Object.assign(row,{formId:primary.id,odds:primary.odds,stages:yes,need:wildOrdinalInfo556(R,at).need});
      if(yes.length!==stages.length){
        uncertain??={...row,prob:yes.reduce((sum,x)=>sum+x.p,0)};
        continue;
      }
      if(only&&(row.id!==only.id||row.formId!==only.formId))continue;
      // For an equal time, prefer an exact, single-stage encounter.
      const cost=yes.length>1?2:primary.id===target?0:1;
      if(!best||cost<best.cost)best={row,cost};
      if(!cost)break;
    }
    if(best){rows.push(best.row);break}
  }
  const why=rows.length?'':(huntIds.includes(target)&&huntBlock(s,target))||
    (conflict?'有机会与预约冲突，已跳过。':'')+(blockedWhy||'这段范围内没有确定能抓到的目标');
  return {rows,scanned,why,timed:forecast.timed,uncertain:uncertain&&(!rows.length||uncertain.at<rows[0].at)?uncertain:null};
}
function ordinaryRecord506(s,at,lock){
  if(!Number.isSafeInteger(at)||s.wildN<=at||s.rst?.battleWk===at)return null;
  // A normal catch inherits its enemy UID, not the battle ordinal. Persist
  // only its local fingerprint, and never match a trade, guest or shiny.
  const tag=lock?.at===at&&lock.seenWildN===at+1&&lock.seenBattleAt&&
    lock.seed===s.seed?.since+':'+s.seed?.id&&lock.seenTag508;
  return s.mons?.find(m=>m&&!m.s&&!m.o&&!m.ot&&!m.lent&&!m.borrowed&&
    (tag?m.i===lock.seenEnemy&&m.u!=null&&inputHash(String(m.u))===tag:m.normalWk===at))||null;
}
function ordinaryStep506(lock,s,W,sp,ch,opt,now,who){
  const a=s.rst,at=lock.at,left=at-s.wildN+1,id=lock.formId||lock.id;
  const guide=opt.guide||wildLockGuide(lock,s,ch,now);
  const label=lock.normal506==='add'?'数量 +1':'首次收录';
  const report=(status,text,action='none',patch=null,outcome=null)=>{
    const unlock=status==='settled'||status==='expired',busy=!unlock&&!['free','hold'].includes(status);
    return {status,reason:text,result:text,action:unlock?(status==='settled'?'unlock_settled':'unlock_expired'):action,
      unlock,outcome,guide,left,wait:guide.wait||0,gap:Math.max(0,(guide.wait||0)-(opt.margin||6)),yieldAR:busy,blockManualReset:busy,
      hudText:label+' · '+who,hudSub:text,panelText:text,lockPatch:patch};
  };
  if(!lock.seed||lock.seed!==s.seed?.since+':'+s.seed?.id)return report('hold','等待核对训练家');
  const receipt=ordinaryRecord506(s,at,lock);
  const live=a.battleWk===at&&a.wildBattle&&!a.why;
  if(live){
    if(a.battleShiny)return report('expired','实出异色，普通预约让路');
    if(a.battleEnemyId!==id||a.ch!==ch.i||a.nodeName!==lock.nm){
      if(a.battleEnemyId===id)return report('encountered','已遇目标，等待入箱');
      return report('expired','实际路线或进化形态已变，保留当前战斗');
    }
    const info=lock.seenBattleAt&&(!a.battleTag508||a.battleTag508===lock.seenTag508)?null:
      {...wildObserved505(s,a,id,now,W,opt.capture,sp),seenBattleAt:now,seenShakes:null,seenTag508:a.battleTag508||null,
       ...(!s.lockOnly?{count506:ordinaryOwned506(s,id)}:{})};
    return report('encountered','已遇目标，等待入箱','none',info);
  }
  if(left<=0){
    const registered=normalCaught508(s,id,sp);
    if(receipt?.i===id){
      const added=!s.lockOnly&&Number.isInteger(lock.count506)&&ordinaryOwned506(s,id)>lock.count506;
      const good=lock.normal506==='new'?registered:added;
      return report('settled',good?(lock.normal506==='new'?'图鉴已收录 ':'数量 +1 · ')+who:'已捕获，'+(lock.normal506==='new'?'图鉴':'数量变化')+'待核','none',null,'caught');
    }
    const result=wildProof505(lock,s,now);
    const msg={escaped:'已投 1 球，未抓到'+(Number.isFinite(lock.seenOdds)?' · 单球 '+Math.round(lock.seenOdds*1000)/10+'%':''),
      converted:'已换经验糖，没有新增个体',disabled:'捕捉关闭，未投球',landed:'已投球捕获，入箱待核'};
    return report('settled',msg[result]||'缺少同一次野生入箱记录','none',null,result||'pending');
  }
  const reset=lock.seenBattleAt?{seenBattleAt:null,seenEnemy:null,seenTag508:null,seenNode:null,seenOdds:null,seenShakes:null,seenThrows:null,seenCaught:null,seenWildN:null,seenOff:false}:null;
  if(opt.manual506||opt.next506&&ordinaryOverlap506(lock,opt.next506,W))return report('expired','普通预约让路，保留后续异色或手动目标');
  if(lock.normal506==='new'&&normalCaught508(s,id,sp))return report('settled','目标已收录，不再切图','none',null,'registered');
  if(guide.state==='missed'||guide.state==='passed')return report('expired','已错过普通目标的进章时机');
  if(a.battleShiny||a.why||a.raidBattle||s.story?.activity)return report('hold','优先保留异色、活动和首领战斗','none',reset);
  if(guide.state==='unknown')return report('hold','待核对普通目标路线','none',reset);
  if(guide.state==='wait'||guide.state==='continueToEnd'){
    const soon=guide.wait<=(opt.margin||6);
    return report(soon?'handoff':'free','还差 '+left+' 只 · '+ch.label,'none',reset);
  }
  if(guide.state==='switch'||guide.state==='restart'){
    if(opt.drift)return report('drift_pause','预计物种已变，普通预约不切图','none',reset);
  }
  const why=wildPreflight505(lock,s,W,sp,opt.capture,now);
  if(why)return report('drift_pause',why,'none',reset);
  if(guide.state==='switch'||guide.state==='restart')return report('takeover','准备进入 '+ch.label,guide.state,reset);
  return report('guard','已到目标路线 · 还差 '+left+' 只','none',reset);
}
function wildLockNormalize(raw,wildData,snap){
  if(!raw||typeof raw!=='object')return null;
  // Retire old candy-only routes before selecting a head. Keep an observed
  // battle solely for its receipt. A rewind must not recreate the old trip.
  if(raw.candy561&&(!(raw.seenBattleAt>0)||snap?.wildN<=raw.at&&snap?.rst?.battleWk!==raw.at))return null;
  if(raw.ci==null||raw.at==null)return null;
  const ci=Number(raw.ci),at=Number(raw.at);
  if(!Number.isInteger(ci)||!Number.isInteger(at)||typeof raw.nm!=='string'||!raw.nm)return null;
  const ch=wlFindChapter(wildData,ci,raw.reg,raw.label);
  const routes=(ch&&Array.isArray(ch.routes))?ch.routes:[];
  let part=Number.isInteger(+raw.part)&&+raw.part>=1?+raw.part:0;
  if(routes.length){
    if(!(part>=1&&routes[part-1]&&routes[part-1].nm===raw.nm)){
      const fi=routes.findIndex(r=>r.nm===raw.nm);
      if(fi>=0)part=fi+1;
    }
  }
  if(!(part>=1))part=1;
  const seedFromSnap=snap&&snap.seed&&(snap.seed.since!==''||snap.seed.id!=='')?(snap.seed.since+':'+snap.seed.id):'';
  return {
    v:2,
    uid:typeof raw.uid==='string'&&raw.uid?raw.uid:('wl-'+ci+'-'+at+'-'+(raw.id!=null?+raw.id:0)),
    createdAt:Number.isFinite(+raw.createdAt)?+raw.createdAt:Date.now(),
    ...(Number.isSafeInteger(raw.startN)&&raw.startN>=0&&raw.startN<=at?{startN:raw.startN}:{}),
    ...(Number.isFinite(+raw.updatedAt)?{updatedAt:+raw.updatedAt}:{}),
    seed:typeof raw.seed==='string'&&raw.seed?raw.seed:seedFromSnap,
    id:raw.id!=null&&Number.isFinite(+raw.id)?+raw.id:null,
    ...(raw.formId!=null&&Number.isFinite(+raw.formId)&&+raw.formId>0?{formId:+raw.formId}:{}),
    reg:(ch&&ch.reg)||(typeof raw.reg==='string'?raw.reg:''),
    ci:ch?ch.i:ci,
    label:(ch&&ch.label)||(typeof raw.label==='string'?raw.label:''),
    nm:raw.nm,
    part,
    at,
    ...(['new','add'].includes(raw.normal506)?{normal506:raw.normal506,count506:Number.isSafeInteger(raw.count506)&&raw.count506>=0?raw.count506:null,requireCatch505:true}:raw.candy561||raw.requireCatch505===true?{requireCatch505:true}:{}),
    ...(raw.rescue102===true?{rescue102:true,alternates102:Array.isArray(raw.alternates102)?raw.alternates102.filter(Number.isSafeInteger).slice(0,3):[]}:{}),
    ...(raw.smart690===true&&raw.rescue102===true&&raw.requireCatch505===true&&!raw.normal506&&!raw.candy561?{smart690:true}:{}),
    ...(Number.isInteger(raw.period)&&raw.period>=0&&raw.period<20?{period:raw.period}:{}),
    rate:Number.isFinite(+raw.rate)&&+raw.rate>0?+raw.rate:null,
    seenBattleAt:raw.seenBattleAt!=null&&Number.isFinite(+raw.seenBattleAt)&&+raw.seenBattleAt>0?+raw.seenBattleAt:null,
    ...(raw.seenBattleAt>0&&Number.isSafeInteger(raw.seenEnemy)&&raw.seenEnemy>0?{
      ...(raw.normal506&&typeof raw.seenTag508==='string'&&/^[a-z0-9]{2,14}$/.test(raw.seenTag508)?{seenTag508:raw.seenTag508}:{}),
      seenEnemy:raw.seenEnemy,seenNode:Number.isSafeInteger(raw.seenNode)?raw.seenNode:null,
      seenCh:Number.isSafeInteger(raw.seenCh)?raw.seenCh:null,
      seenNodeName:typeof raw.seenNodeName==='string'&&raw.seenNodeName?raw.seenNodeName.slice(0,80):null,
      seenPhase:['day','night','morning'].includes(raw.seenPhase)?raw.seenPhase:null,
      seenBuffs:Array.isArray(raw.seenBuffs)&&raw.seenBuffs.length?raw.seenBuffs.filter(x=>typeof x==='string'&&x).slice(0,8):null,
      seenWildN:Number.isSafeInteger(raw.seenWildN)?raw.seenWildN:null,
      seenThrows:Number.isSafeInteger(raw.seenThrows)?raw.seenThrows:null,
      seenCaught:Number.isSafeInteger(raw.seenCaught)?raw.seenCaught:null,
      seenShakes:Number.isInteger(raw.seenShakes)&&raw.seenShakes>=0&&raw.seenShakes<=4?raw.seenShakes:null,
      seenOdds:Number.isFinite(raw.seenOdds)&&raw.seenOdds>=0&&raw.seenOdds<=1?raw.seenOdds:null,seenOff:raw.seenOff===true}:{}),
    armedWildN:raw.armedWildN!=null&&Number.isInteger(+raw.armedWildN)?+raw.armedWildN:null
  };
}
function wildLockReconcile(rawLock,snap,wildData,speciesData,opt){
  opt=opt||{};
  const now=Number.isFinite(+opt.now)?+opt.now:Date.now();
  const margin=Math.max(1,(+opt.margin||3)|0);
  const lock=wildLockNormalize(rawLock,wildData,snap);
  if(!lock)return null;
  const spName=id=>(speciesData&&speciesData.sp&&speciesData.sp[id]&&speciesData.sp[id].n)||(typeof opt.nameOf==='function'&&opt.nameOf(id))||(id!=null?('#'+id):'目标异色');
  const who=spName(lock.formId||lock.id);
  const ch=wlFindChapter(wildData,lock.ci,lock.reg,lock.label);
  const chLabel=(ch&&ch.label)||lock.label||'目标章节';
  const place=chLabel+'第 '+lock.part+' 段野生区';
  if(!ch){
    return {status:'hold',action:'none',unlock:false,reason:'',guide:null,lockPatch:null,left:null,wait:null,gap:null,yieldAR:true,blockManualReset:false,
      hudText:'✨ 已锁定 '+who+'（等待章节数据…）',hudSub:place,panelText:'正在加载章节数据，锁定保持中。'};
  }
  const snapSeed=snap?.seed&&(snap.seed.since!==''||snap.seed.id!=='')?(snap.seed.since+':'+snap.seed.id):'';
  if(!snap?.rst||!Number.isInteger(snap.wildN)||(lock.seed&&!snapSeed)){
    return {status:'hold',action:'none',unlock:false,reason:'',guide:null,lockPatch:null,left:null,wait:null,gap:null,yieldAR:true,blockManualReset:false,
      hudText:'✨ 已锁定 '+who+'（等待存档同步…）',hudSub:place,panelText:'正在等待存档同步（通关/切图/刷新中），锁定保持中。'};
  }
  if(lock.seed&&snapSeed&&lock.seed!==snapSeed){
    const reason='检测到存档已切换为其他训练家，原野生异色锁定（'+who+'）已失效';
    return {status:'expired',action:'unlock_expired',unlock:true,reason,guide:null,lockPatch:null,left:null,wait:0,gap:0,yieldAR:false,blockManualReset:false,
      hudText:'⚠️ 锁定已解除：存档已切换',hudSub:reason,panelText:reason};
  }
  if(Number.isInteger(snap.story?.unlocked)&&ch.i>snap.story.unlocked){
    const reason=chLabel+'未解锁，已跳过'+who;
    return {status:'expired',action:'unlock_expired',unlock:true,reason,guide:null,lockPatch:null,left:null,wait:0,gap:0,yieldAR:false,blockManualReset:false,hudText:reason,hudSub:place,panelText:reason};
  }
  if(lock.normal506)return ordinaryStep506(lock,snap,wildData,speciesData,ch,opt,now,who);
  const a=snap.rst,at=lock.at,left=at-snap.wildN+1;
  const spMatch=actualId=>{if(actualId==null||lock.id==null)return true;const aid=+actualId,lid=+lock.id,lf=lock.formId!=null?+lock.formId:lid;if(lock.rescue102)return aid===lf||lock.alternates102.includes(aid);if(aid===lid||aid===lf)return true;const sp=speciesData&&speciesData.sp;const b1=(sp&&sp[aid]&&sp[aid].b)||aid,b2=(sp&&sp[lid]&&sp[lid].b)||lid;return b1===b2};
  // A box entry can survive a rewind or a new battle at the same ordinal.
  const caughtMon=snap.wildN<=at||(a.battle&&a.battleWk===at)?null:opt.caughtByAt?opt.caughtByAt.get(at):Array.isArray(snap.mons)?snap.mons.find(m=>m&&!m.o&&!m.ot&&(m.s||m.shiny)&&m.wk===at):null;
  const inTargetShiny=!!(a.battleWk===at&&a.battleShiny&&a.ch===ch.i&&a.nodeName===lock.nm&&!a.why&&a.wildBattle!==false);
  const inAnyOrdShiny=!!(a.battleWk===at&&a.battleShiny&&!a.why&&a.wildBattle!==false);
  const inWrongShiny=inTargetShiny&&a.battleEnemyId!=null&&!spMatch(a.battleEnemyId);
  if(inWrongShiny){
    const actualName=spName(a.battleEnemyId);
    const sighting=Number.isSafeInteger(a.battleEnemyId)&&a.battleEnemyId>0?wildObserved505(snap,a,a.battleEnemyId,now,wildData,opt.capture,speciesData):{};
    const reason='⚠️ 当前遇到的异色是 '+actualName+'，不是原锁定的 '+who+'（'+place+'），锁定已自动解除';
    return {status:'expired',action:'unlock_expired',unlock:true,reason,guide:{state:'done',left},lockPatch:{seenBattleAt:lock.seenBattleAt||now,...sighting},left:0,wait:0,gap:0,yieldAR:false,blockManualReset:false,
      hudText:'⚠️ 实出 '+actualName+'（非目标 '+who+'）',hudSub:place+' · 锁定已解除',panelText:reason};
  }
  if(inAnyOrdShiny&&!inTargetShiny&&Number.isSafeInteger(a.battleEnemyId)&&a.battleEnemyId>0&&a.battleEnemyId!==lock.seenEnemy){
    const sighting=wildObserved505(snap,a,a.battleEnemyId,now,wildData,opt.capture,speciesData);
    const actualName=spName(a.battleEnemyId);
    const reason='⚠️ 序号 #'+at+' 在其他地点遇到异色 '+actualName+'（非目标 '+place+'），锁定已自动解除';
    return {status:'expired',action:'unlock_expired',unlock:true,reason,guide:{state:'done',left},lockPatch:{seenBattleAt:lock.seenBattleAt||now,...sighting},left:0,wait:0,gap:0,yieldAR:false,blockManualReset:false,
      hudText:'⚠️ 切图外实出 '+actualName,hudSub:place+' · 锁定已解除',panelText:reason};
  }
  const caughtTarget=!!caughtMon&&(lock.rescue102?spMatch(caughtMon.i):+caughtMon.i===+(lock.formId??lock.id));
  if(caughtMon&&!spMatch(caughtMon.i)){
    const actualName=spName(caughtMon.i);
    const reason='⚠️ 第 '+at+' 只野生异色实际出的是 '+actualName+'，不是原锁定的 '+who+'（'+place+'），锁定已解除';
    return {status:'expired',action:'unlock_expired',unlock:true,reason,guide:{state:'done',left},lockPatch:null,left:0,wait:0,gap:0,yieldAR:false,blockManualReset:false,
      hudText:'⚠️ 实出 '+actualName+'（非目标 '+who+'）',hudSub:place+' · 锁定已解除',panelText:reason};
  }
  const settledAfterSeen=!!(lock.seenBattleAt&&(!a.battle||a.battleWk!==at)&&snap.wildN>at);
  const settledAfterArmed=!!(lock.armedWildN===at&&a.ch===ch.i&&!a.why&&snap.wildN>at&&(!a.battle||a.battleWk!==at));
  if(inTargetShiny){
    const observed=Number.isSafeInteger(a.battleEnemyId)&&a.battleEnemyId>0&&a.battleEnemyId!==lock.seenEnemy;
    const sighting=observed?wildObserved505(snap,a,a.battleEnemyId,now,wildData,opt.capture,speciesData):{};
    return {status:'encountered',action:'none',unlock:false,reason:'',guide:{state:'done',left},
      lockPatch:{seenBattleAt:lock.seenBattleAt||now,armedWildN:at,...sighting},left:0,wait:0,gap:0,yieldAR:true,blockManualReset:true,
      hudText:'✨ 目标异色 '+who+' 已出现，等待结算',
      hudSub:place+' · '+(sighting.seenOff||lock.seenOff?'捕捉已关':(sighting.seenShakes??lock.seenShakes)==null?'请留在本章等待结算':(sighting.seenShakes??lock.seenShakes)===4?'若投球，预计能抓到':'若投球，预计会挣脱'),
      panelText:'目标异色 '+who+' 已出现。请留在本章，结算后自动解除锁定。'};
  }
  if(caughtTarget||settledAfterSeen||settledAfterArmed){
    // Missing from the box is inconclusive even after a sighting (duplicate-to-candy).
    const outcome=caughtTarget?'caught':settledAfterSeen&&wildProof505(lock,snap,now)||'pending';
    const actual=spName(lock.seenEnemy||lock.formId||lock.id);
    const chance=Number.isFinite(lock.seenOdds)?' · 目击时单球 '+Math.round(lock.seenOdds*1000)/10+'%':'';
    const result=caughtTarget?'✅ 已捕获 '+spName(+caughtMon.i):({
      escaped:'未抓到 '+actual+' · 已投 1 球，挣脱了'+chance,
      converted:actual+' · 未投球，已换经验糖',
      landed:actual+' · 已投球捕获，入箱待核',
      disabled:actual+' · 捕捉关闭，未投球'
    })[outcome]||('🔎 '+(settledAfterSeen?'已遇到 '+actual+'，缺少单次投球记录'+chance:who+' 出现与捕获待确认'));
    const reason=result+'（'+place+'）';
    return {status:'settled',outcome,result,action:'unlock_settled',unlock:true,reason,guide:{state:'done',left},lockPatch:lock.rescue102&&caughtTarget?{formId:+caughtMon.i}:null,left:0,wait:0,gap:0,yieldAR:false,blockManualReset:false,
      hudText:result,hudSub:place+' · 本期结束',panelText:reason};
  }
  // 倍率与星桃果核验：翻倍（出现更早异色）不销毁原锁；星桃果暂时过期仅警告并暂停切入，绝不静默清锁
  // 0.4.28 远距离性能缓存：rVal(seed,at) 与 regionDone(dexCaughtSig) 按签名 O(1) 缓存，避免远距离每步分配 Set / 重算哈希
  let rateWarn='',rateBlocked=false,rateImpossible=false;
  if(speciesData&&speciesData.regions&&snap.seed&&(snap.seed.since!==''||snap.seed.id!=='')){
    const ids=speciesData.regions[ch.reg]&&speciesData.regions[ch.reg].ids||[];
    if(ids.length){
      const dSig=shinyArrSig(snap.dexCaught)+'/'+shinyArrSig(snap.dexLost);
      const rck=ch.reg+'|'+ids.length+'|'+ids[0]+'|'+ids[ids.length-1]+'|'+dSig;
      let done=wlRegDoneCache.get(rck);
      if(done===undefined){
        done=wildRegionDone(speciesData.regions[ch.reg],wildRegistered(speciesData,snap));
        if(wlRegDoneCache.size>64)wlRegDoneCache.clear();
        wlRegDoneCache.set(rck,done);
      }
      const buff=wildShinyBuff(snap,now);
      const base=+(wildData.shinyRate||1/2048);
      const curRate=wildRate(base,done,buff);
      const vck=(wildData.key||[]).join(',')+'|'+snap.seed.since+':'+snap.seed.id+'|'+at;
      let rVal=wlRollValCache.get(vck);
      if(rVal===undefined){
        const roll=mkRoll(wildData.key,snap.seed.since,snap.seed.id);
        rVal=roll('wild',at,0);
        if(wlRollValCache.size>128)wlRollValCache.clear();
        wlRollValCache.set(vck,rVal);
      }
      if(!(rVal<curRate)){
        if(buff<2&&rVal<wildRate(base,done,2)){
          rateBlocked=true;
          rateWarn='星桃果已过期，续吃星桃果后目标仍有效';
        }else{
          rateImpossible=true;
        }
      }
    }
  }
  if(rateImpossible&&snap.wildN<=at){
    const reason='存档异色判定序列已变化，原目标 '+who+'（'+place+'，序号 #'+at+'）不再出闪，锁定已解除';
    return {status:'expired',action:'unlock_expired',unlock:true,reason,guide:null,lockPatch:null,left,wait:0,gap:0,yieldAR:false,blockManualReset:false,
      hudText:'⚠️ 锁定已过期：'+who+' 不再出闪',hudSub:reason,panelText:reason};
  }
  const guide=opt.guide||wildLockGuide(lock,snap,ch,now);
  const bounds=wlEntryBounds(ch.routes,lock.nm,lock.part);
  const minPossible=bounds.min,maxPossible=bounds.max;
  let basePatch=(!lock.seed&&snapSeed)||(lock.label!==ch.label)||(lock.reg!==ch.reg)?{seed:lock.seed||snapSeed,label:ch.label,reg:ch.reg,part:lock.part}:null;
  // The last ordinary encounter can roll back. Keep the reservation, discard only that attempt.
  if((lock.seenBattleAt||lock.armedWildN===at&&snap.wildN<at)&&opt.allowUnlock!==false&&snap.wildN<=at&&(!a.battle||a.battleWk!==at))
    basePatch={...basePatch,seenBattleAt:null,seenEnemy:null,seenNode:null,seenOff:false,seenOdds:null,seenWildN:null,seenThrows:null,seenCaught:null,seenShakes:null,armedWildN:snap.wildN===at?at:null,
      // A deeper rewind starts a new attempt. Isolate the old per-uid encounter trail.
      ...(snap.wildN<at&&lock.seenBattleAt?{uid:lock.uid.replace(/~rewind-\d+$/,'')+'~rewind-'+now}:{})};
  if(lock.requireCatch505&&at>=snap.wildN&&!a.battleShiny&&(guide.state==='switch'||guide.state==='restart'||guide.state==='activity'&&guide.inWindow||guide.state==='guard')){
    const changed=wildPreflight505(lock,snap,wildData,speciesData,opt.capture,now);
    if(changed){
      const reason=who+' · '+changed+'，暂停切图，保留原预约';
      return {status:'drift_pause',action:'none',unlock:false,reason,guide,lockPatch:basePatch,left,wait:0,gap:0,yieldAR:true,blockManualReset:true,
        hudText:reason,hudSub:'捕捉条件恢复后会继续',panelText:reason};
    }
  }
  if(guide.state==='passed'){
    const reason='目标异色 '+who+'（'+place+'，序号 #'+at+'）已经走过（当前野生计数 #'+snap.wildN+'），时机已彻底过期无法挽回，锁定已解除';
    return {status:'expired',action:'unlock_expired',unlock:true,reason,guide,lockPatch:null,left,wait:0,gap:0,yieldAR:false,blockManualReset:false,
      hudText:'⚠️ 锁定已过期：'+who+' 已走过目标序号',hudSub:reason,panelText:reason};
  }
  if(guide.state==='missed'){
    const eff=Number.isInteger(guide.eff)?guide.eff:left;
    if(minPossible==null||eff<minPossible){
      const need=minPossible!=null?minPossible:(guide.min||1);
      const path=Number.isInteger(guide.before)
        ?(guide.inTarget?'继续走，第 '+(guide.before+1)+'～'+(guide.before+guide.inTarget)+' 只才在目标段，闪光在第 '+left+' 只':'本轮目标段已走完')
        :(a.ch===lock.ci?'当前路线未找到目标段':'还没切到目标章');
      const reason=who+'（'+place+'）'+path+'。从章头进入至少需 '+need+' 只野生，当前仅剩 '+eff+' 只，已解除本期锁定';
      return {status:'expired',action:'unlock_expired',unlock:true,reason,guide,lockPatch:null,left,wait:0,gap:0,yieldAR:false,blockManualReset:false,
        hudText:'⚠️ 锁定已过期：'+who+' 已来不及进入目标段',hudSub:reason,panelText:reason};
    }
    return {status:'hold',action:'none',unlock:false,reason:'',guide,lockPatch:basePatch,left,wait:0,gap:0,yieldAR:true,blockManualReset:true,
      hudText:'⚠️ 已锁定 '+who+' · 当前时段/潮汐入口不足',hudSub:place+' · 还差 '+left+' 只（等待时段切换或手动取消）',
      panelText:'当前昼夜/潮汐下前置野生段较长，等待时段变化可能恢复入口，锁定保持中；也可手动取消重新选择。'};
  }
  if(guide.state==='unknown'){
    if(left<=0){
      const reason='目标异色 '+who+'（'+place+'，序号 #'+at+'）已经走过，时机已彻底过期，锁定已解除';
      return {status:'expired',action:'unlock_expired',unlock:true,reason,guide,lockPatch:null,left,wait:0,gap:0,yieldAR:false,blockManualReset:false,
        hudText:'⚠️ 锁定已过期：'+who+' 已走过目标序号',hudSub:reason,panelText:reason};
    }
    if(guide.inactiveRoute&&maxPossible!=null&&left-maxPossible>margin){
      const wFar=left-maxPossible;
      return {status:'free',action:'none',unlock:false,reason:'',guide,lockPatch:basePatch,left,wait:wFar,gap:wFar-margin,yieldAR:false,blockManualReset:false,
        hudText:'✨ 已锁定 '+who+' · 还差 '+left+' 只（自由行动中）',
        hudSub:place+' · 当前时段/潮汐暂未开放，距目标还远'+(rateWarn?' · ⚠️ '+rateWarn:''),
        panelText:'目标区域受潮汐/昼夜影响当前暂未开放，但距目标还差 '+left+' 只，可自由行动，锁定保持中。'+(rateWarn?' ⚠️ '+rateWarn:'')};
    }
    return {status:'hold',action:'none',unlock:false,reason:'',guide,lockPatch:basePatch,left,wait:null,gap:null,yieldAR:true,blockManualReset:false,
      hudText:'⏳ 已锁定 '+who+' · 还差 '+left+' 只（等待同步/时段）',hudSub:place,
      panelText:'等待章节节点刷新或目标区域时段（潮汐/昼夜）开放，锁定保持中。'};
  }
  if(guide.state==='activity'){
    if(guide.missed){
      if(minPossible==null||guide.left<minPossible){
        const need=minPossible!=null?minPossible:(guide.min||1);
        const reason='目标异色 '+who+'（'+place+'）入口至少需 '+need+' 只野生，当前仅剩 '+guide.left+' 只，时机已彻底过期无法挽回，锁定已解除';
        return {status:'expired',action:'unlock_expired',unlock:true,reason,guide,lockPatch:null,left:guide.left,wait:0,gap:0,yieldAR:false,blockManualReset:false,
          hudText:'⚠️ 锁定已过期：'+who+' 已来不及进入目标段',hudSub:reason,panelText:reason};
      }
      return {status:'hold',action:'none',unlock:false,reason:'',guide,lockPatch:basePatch,left:guide.left,wait:0,gap:0,yieldAR:true,blockManualReset:true,
        hudText:'⚠️ 已锁定 '+who+' · 当前时段/潮汐入口不足',hudSub:place+' · 当前在'+a.why,panelText:'当前时段/潮汐下入口暂不足，锁定保持中。'};
    }
    if(guide.inWindow){
      if(rateBlocked){
        return {status:'drift_pause',action:'none',unlock:false,reason:rateWarn,guide,lockPatch:basePatch,left:guide.left,wait:0,gap:0,yieldAR:true,blockManualReset:true,
          hudText:'⚠️ 星桃果已过期，已暂停从'+a.why+'接管 '+who,hudSub:'续吃星桃果后自动切往 '+chLabel+'，或点取消重选',panelText:'⚠️ '+rateWarn+'。续吃星桃果后会自动离开'+a.why+'并切入 '+place+'。'};
      }
      if(opt.drift){
        const dn=spName(opt.drift.id);
        const whyDrift=(opt.drift.soon?'3 分钟内天气/时段/树果将变，':'天气/时段/树果已变，')+'目标格会出 '+dn+' 而非 '+who;
        return {status:'drift_pause',action:'none',unlock:false,reason:whyDrift,guide,lockPatch:basePatch,left:guide.left,wait:0,gap:0,yieldAR:true,blockManualReset:true,
          hudText:'⚠️ 目标物种已偏移（现出 '+dn+'），已暂停切入',hudSub:whyDrift+' · 可取消重选',panelText:whyDrift+'。已暂停切入，请确认或取消后重新选择。'};
      }
      return {status:'takeover',action:'switch',unlock:false,reason:'',guide,lockPatch:basePatch,left:guide.left,wait:0,gap:0,yieldAR:true,blockManualReset:true,
        hudText:'⚡ 临点强行接管：正在离开'+a.why+'并切往 '+chLabel+'…',hudSub:'目标：'+who+'（第 '+lock.part+' 段 · 还差 '+guide.left+' 只）',
        panelText:'已到目标窗口，正在离开'+a.why+'并强行切入 '+place+'。'};
    }
    if(guide.wait>margin){
      return {status:'free',action:'none',unlock:false,reason:'',guide,lockPatch:basePatch,left:guide.left,wait:guide.wait,gap:guide.wait-margin,yieldAR:false,blockManualReset:false,
        hudText:'✨ 已锁定 '+who+' · 还差 '+guide.left+' 只（自由行动中·'+a.why+'）',
        hudSub:place+(rateWarn?' · ⚠️ '+rateWarn:' · 活动中野生计数暂停，不干扰操作'),
        panelText:'当前在'+a.why+'自由行动中（不消耗野生计数），距目标还差 '+guide.left+' 只。'+(rateWarn?' ⚠️ '+rateWarn:'')};
    }
    return {status:'handoff',action:'none',unlock:false,reason:'',guide,lockPatch:basePatch,left:guide.left,wait:guide.wait,gap:0,yieldAR:true,blockManualReset:true,
      hudText:'⚡ 临近交接：'+who+'（还差 '+guide.wait+' 只进窗·当前在'+a.why+'）',
      hudSub:place+(rateWarn?' · ⚠️ '+rateWarn:' · 回到普通章后临点自动接管'),
      panelText:'距目标窗口只剩 '+guide.wait+' 只，当前在'+a.why+'中计数暂停；回到普通章节后到点将自动强行接管。'};
  }
  if(guide.state==='switch'||guide.state==='restart'){
    if(a.battleShiny){
      return {status:'guard',action:'none',unlock:false,reason:'',guide,lockPatch:basePatch,left:guide.left,wait:0,gap:0,yieldAR:true,blockManualReset:true,
        hudText:'⚠️ 当前正在遭遇异色，暂缓切章保护掉落！',hudSub:'本场异色结束后继续接管 '+who,panelText:'当前正在打异色宝可梦，已暂缓切章以免丢失。'};
    }
    if(rateBlocked){
      return {status:'drift_pause',action:'none',unlock:false,reason:rateWarn,guide,lockPatch:basePatch,left:guide.left,wait:0,gap:0,yieldAR:true,blockManualReset:true,
        hudText:'⚠️ 星桃果已过期，已暂停切入 '+who,hudSub:'续吃星桃果后立即自动切往 '+chLabel+'，或点取消重选',
        panelText:'⚠️ '+rateWarn+'。当前若切入不会出异色，已暂停切入；续吃星桃果后会自动继续，或可取消重选。'};
    }
    if(opt.drift){
      const dn=spName(opt.drift.id);
      const whyDrift=(opt.drift.soon?'3 分钟内天气/时段/树果将变，':'天气/时段/树果已变，')+'目标格会出 '+dn+' 而非 '+who;
      return {status:'drift_pause',action:'none',unlock:false,reason:whyDrift,guide,lockPatch:basePatch,left:guide.left,wait:0,gap:0,yieldAR:true,blockManualReset:true,
        hudText:'⚠️ 目标物种已偏移（现出 '+dn+'），已暂停切入',hudSub:whyDrift+' · 可取消重选',panelText:whyDrift+'。已暂停切入，请确认或取消后重新选择。'};
    }
    const verb=guide.state==='restart'?'重开':'切往';
    return {status:'takeover',action:guide.state,unlock:false,reason:'',guide,lockPatch:basePatch,left:guide.left,wait:0,gap:0,yieldAR:true,blockManualReset:true,
      hudText:'⚡ 临点强行接管：正在'+verb+' '+chLabel+'…',
      hudSub:'目标：'+who+'（第 '+lock.part+' 段 · 还差 '+guide.left+' 只）',
      panelText:'已到临点窗口，正在强行'+verb+' '+place+'。'};
  }
  if(guide.state==='continue'){
    const armed=guide.before===0&&guide.left===1;
    const lockPatch=armed?{...(basePatch||{}),armedWildN:at}:basePatch;
    return {status:'guard',action:'none',unlock:false,reason:'',guide,lockPatch,left:guide.left,wait:0,gap:0,yieldAR:true,blockManualReset:true,
      hudText:'🎯 已就位 '+chLabel+' · 守候 '+who+'（还差 '+guide.left+' 只）',
      hudSub:'第 '+lock.part+' 段野生区'+(rateWarn?' · ⚠️ '+rateWarn:' · 前方 '+Math.max(0,guide.left-1)+' 只野生后出闪'),
      panelText:'已进入目标章节并对齐窗口，前方还有 '+Math.max(0,guide.left-1)+' 只野生即遇到目标异色，请勿换章或重置。'};
  }
  if(guide.state==='roamer'){
    return {status:'guard',action:'none',unlock:false,reason:'',guide,lockPatch:basePatch,left:guide.left,wait:0,gap:0,yieldAR:true,blockManualReset:true,
      hudText:'⚠️ '+chLabel+' 前方有游走传说，守候 '+who,hudSub:'游走不占野生步数 · 还差 '+guide.left+' 只',
      panelText:'前方有游走传说（不占野生步数），通过后继续守候目标异色。'};
  }
  // wait / continueToEnd
  const w=Number.isInteger(guide.wait)?guide.wait:Math.max(0,guide.left-(guide.max||1));
  const counted=guide.inBattle&&a.battleWk===snap.wildN-1?'（含当前这只）':'';
  if(w>margin){
    return {status:'free',action:'none',unlock:false,reason:'',guide,lockPatch:basePatch,left:guide.left,wait:w,gap:w-margin,yieldAR:false,blockManualReset:false,
      hudText:'✨ 已锁定 '+who+' · 还差 '+guide.left+' 只（自由行动中）',
      hudSub:place+' · 再打 '+w+' 只'+counted+'后自动接管'+(rateWarn?' · ⚠️ '+rateWarn:''),
      panelText:'离接管还远（还需再打 '+w+' 只野生'+counted+'才进窗），现在可自由通关、换章、重置或去打其他玩法，临点将自动强行接管。'+(rateWarn?' ⚠️ '+rateWarn:'')};
  }
  return {status:'handoff',action:'none',unlock:false,reason:'',guide,lockPatch:basePatch,left:guide.left,wait:w,gap:0,yieldAR:true,blockManualReset:true,
    hudText:'⚡ 临点准备接管：'+who+'（还差 '+w+' 只进窗）'+counted,
    hudSub:'已暂停自动重置 · 即将切往 '+chLabel+(rateWarn?' · ⚠️ '+rateWarn:''),
    panelText:'已进入 '+margin+' 只交接余量，已暂停自动重置，再打 '+w+' 只'+counted+'后立即强行切入 '+place+'。'};
}
// 0.4.27 多期队列：按出异色步数 at 升序排队，派生 activeLock = 最早未完成一期，结算/错过自动切到下一期，途中抓到更晚一期只移除那一期
function wildLockQueueSort(items){
  return items.sort((a,b)=>(a.at-b.at)||((a.createdAt||0)-(b.createdAt||0))||String(a.uid).localeCompare(String(b.uid)));
}
function wildLockQueueTagStatus(items){
  return items.map((it,idx)=>({...it,status:idx===0?'active':'pending'}));
}
// Only explicit edits advance edit31. Automatic observations retain the
// original revision even when their wall-clock timestamp is newer.
function wildQueueOrder31(a,b){
  return (+a?.edit31||0)-(+b?.edit31||0)||(+a?.closed31||0)-(+b?.closed31||0)||(+a?.updatedAt||0)-(+b?.updatedAt||0);
}
function wildLockQueueNormalize(raw,wildData,snap,fallbackLock){
  // A legacy single lock is a migration source only when no queue exists.
  const rawArr=Array.isArray(raw)?raw:(raw&&Array.isArray(raw.items)?raw.items:null);
  let updatedAt=raw&&typeof raw==='object'&&!Array.isArray(raw)&&Number.isFinite(+raw.updatedAt)?+raw.updatedAt:0;
  const byAt=new Map();
  if(rawArr){
    for(const it of rawArr){
      if(!it||typeof it!=='object')continue;
      if(it.status==='settled'||it.status==='missed')continue;
      const n=wildLockNormalize(it,wildData,snap);
      if(!n)continue;
      const prev=byAt.get(n.at);
      if(!prev||prev.normal506&&!n.normal506||!!prev.normal506===!!n.normal506&&(+n.updatedAt||+n.createdAt||0)>=(+prev.updatedAt||+prev.createdAt||0))byAt.set(n.at,n);
    }
  }
  const fb=fallbackLock?wildLockNormalize(fallbackLock,wildData,snap):null;
  if(fb){
    const fbTs=+fb.updatedAt||+fb.createdAt||0;
    if(!rawArr){
      byAt.set(fb.at,fb);
      updatedAt=fbTs||Date.now();

    }
  }
  const items=wildLockQueueTagStatus(wildLockQueueSort([...byAt.values()]));
  const wishes=[],seen=new Set();
  for(const w of Array.isArray(raw?.wishes)?raw.wishes:[]){
    if(!huntIds.includes(w?.id)||typeof w.owner!=='string'||!w.owner||!Number.isSafeInteger(w.from)||w.from<0||!Number.isSafeInteger(w.created))continue;
    const key=w.owner+'|'+w.id;
    if(seen.has(key))continue;
    seen.add(key);
    wishes.push({id:w.id,owner:w.owner,from:w.from,created:w.created,...(w.auto===true&&autoTargets.includes(w.id)?{auto:true}:{})});
  }
  const prefs=(Array.isArray(raw?.prefs)?raw.prefs:[]).filter(p=>typeof p?.owner==='string').map(p=>({
    owner:p.owner,off:p.off===true,...(p.off!==true&&p.autoPriority441===true?{autoPriority441:true}:{}),
    ...(Number.isSafeInteger(p.skipAt690)&&p.skipAt690>=0?{skipAt690:p.skipAt690}:{}),
    ...(Array.isArray(p.skipped690)?{skipped690:p.skipped690.filter(x=>Number.isSafeInteger(x)&&x>=0).slice(-20)}:{}),
    skip:autoTargets.filter(id=>Array.isArray(p.skip)&&p.skip.includes(id))}));
  return {v:1,updatedAt,items,...(Number.isSafeInteger(raw?.edit31)&&raw.edit31>0?{edit31:raw.edit31}:{}),...(Number.isSafeInteger(raw?.closed31)&&raw.closed31>0?{closed31:raw.closed31}:{}),...(prefs.length?{prefs}:{}),...(wishes.length?{wishes}:{})};
}
function wildLockQueueActive(queue){
  if(!queue||!Array.isArray(queue.items))return null;
  let best=null;
  for(const it of queue.items){
    if(!it||it.status==='settled'||it.status==='missed')continue;
    if(!best||it.at<best.at)best=it;
  }
  return best;
}
function wildLockQueueMerge(qA,qB,wildData,snap){
  const a=qA&&typeof qA==='object'?wildLockQueueNormalize(qA,wildData,snap):null;
  const b=qB&&typeof qB==='object'?wildLockQueueNormalize(qB,wildData,snap):null;
  if(a&&!b)return a;
  if(b&&!a)return b;
  if(!a&&!b)return {v:1,updatedAt:0,items:[]};
  return wildQueueOrder31(b,a)>=0?b:a;
}
function wildLockQueueAdd(rawQueue,rawItem,wildData,snap,opt){
  opt=opt||{};
  const now=Number.isFinite(+opt.now)?+opt.now:Date.now();
  const q=wildLockQueueNormalize(rawQueue,wildData,snap);
  const item=wildLockNormalize(rawItem,wildData,snap);
  const prevActive=wildLockQueueActive(q);
  if(!item)return {queue:q,added:false,duplicate:false,replaced:false,replacedItem:null,active:prevActive,activeChanged:false,index:-1,item:null,reason:'无效目标'};
  if(item.normal506){
    const reason=opt.automatic31||snap?.lockOnly||!ugOwner(snap)||!Number.isSafeInteger(snap.wildN)||snap.wildN>item.at?'请同步最新进度':
      item.seed!==snap.seed.since+':'+snap.seed.id?'训练家已变化，请重新查找':
      manualHunt506(q,snap,now)?'优先保留指定的异色目标':
      q.items.some(x=>ordinaryOverlap506(item,x,wildData))?'与已有预约的进章时间冲突，原预约保留':'';
    if(reason)return {queue:q,added:false,active:prevActive,activeChanged:false,reason};
    item.count506=ordinaryOwned506(snap,item.formId||item.id);
  }
  item.updatedAt=now;
  if(Number.isSafeInteger(snap?.wildN)&&snap.wildN>=0&&snap.wildN<=item.at)item.startN=snap.wildN;
  if(!item.createdAt)item.createdAt=now;
  const exactIdx=q.items.findIndex(x=>x.normal506===item.normal506&&x.at===item.at&&x.ci===item.ci&&x.nm===item.nm&&(x.part||1)===(item.part||1)&&x.id===item.id&&(x.formId??x.id)===(item.formId??item.id));
  if(exactIdx>=0){
    return {queue:q,added:false,duplicate:true,replaced:false,replacedItem:null,active:prevActive,activeChanged:false,index:exactIdx,item:q.items[exactIdx],reason:'该目标已在队列第 '+(exactIdx+1)+' 期'};
  }
  const sameAtIdx=q.items.findIndex(x=>x.at===item.at);
  const nextItems=q.items.slice();
  let replacedItem=null;
  if(sameAtIdx>=0){
    replacedItem=nextItems[sameAtIdx];
    if(opt.automatic31&&!replacedItem.rescue102&&!replacedItem.normal506){
      if((replacedItem.formId??replacedItem.id)!==(item.formId??item.id))
        return {queue:q,added:false,duplicate:false,replaced:false,replacedItem:null,active:prevActive,activeChanged:false,index:sameAtIdx,item:replacedItem,reason:'保留指定物种'};
      delete item.rescue102;delete item.alternates102;
    }
    nextItems[sameAtIdx]=item;
  }else{
    nextItems.push(item);
  }
  const sorted=wildLockQueueTagStatus(wildLockQueueSort(nextItems));
  const nextQueue={...q,updatedAt:now,items:sorted,...(opt.automatic31?{}:{edit31:Math.max(now,(q.edit31||0)+1)})};
  const nextActive=wildLockQueueActive(nextQueue);
  const idx=sorted.findIndex(x=>x.uid===item.uid&&x.at===item.at);
  const activeChanged=prevActive?.uid!==nextActive?.uid||prevActive?.formId!==nextActive?.formId||prevActive?.part!==nextActive?.part;
  return {queue:nextQueue,added:true,duplicate:false,replaced:!!replacedItem,replacedItem,active:nextActive,activeChanged,index:idx,item:sorted[idx]||item,reason:''};
}
function wildLockQueueRemove(rawQueue,uidOrAt,wildData,snap,opt){
  opt=opt||{};
  const now=Number.isFinite(+opt.now)?+opt.now:Date.now();
  const q=wildLockQueueNormalize(rawQueue,wildData,snap);
  const prevActive=wildLockQueueActive(q);
  const idx=q.items.findIndex(x=>x.uid===uidOrAt||(typeof uidOrAt==='number'&&x.at===uidOrAt));
  if(idx<0)return {queue:q,removed:null,active:prevActive,activeChanged:false};
  const nextItems=q.items.slice();
  const removed=nextItems.splice(idx,1)[0];
  const sorted=wildLockQueueTagStatus(wildLockQueueSort(nextItems));
  let nextQueue={...q,updatedAt:now,items:sorted,...(opt.automatic31?{}:{edit31:Math.max(now,(q.edit31||0)+1)})};
  if(!opt.automatic31&&snap?.seed&&removed.seed===snap.seed.since+':'+snap.seed.id&&autoPref(q,snap).autoPriority441){
    const pref=autoPref(q,snap);
    const skipped690=[...new Set([...(pref.skipped690||[]),pref.skipAt690])].filter(x=>x>=snap.wildN&&x!==removed.at).slice(-20);
    nextQueue=setAutoPref(nextQueue,snap,{skipAt690:removed.at,skipped690});
  }
  const nextActive=wildLockQueueActive(nextQueue);
  const activeChanged=prevActive?.uid!==nextActive?.uid||prevActive?.formId!==nextActive?.formId||prevActive?.part!==nextActive?.part;
  return {queue:nextQueue,removed,active:nextActive,activeChanged};
}
// Timed encounters keep their absolute positions. A target with no available
// period is a request to search after those encounters, never a fake counter.
// Queue preferences are trainer-specific. A manual request may intentionally
// repeat a shiny. Auto entries only cover the first shiny of each exact form.
// Display, automatic wishes and same-encounter rerouting share the same tiers.
const rareForms105=new Set([479,47901,47902,47903,47904,47905,710,71001,71002,71003,711,71101,71102,71103,20126,20127,412,41201,41202,413,41301,41302]);
function shinyTier105(id,covered){return rareForms105.has(+id)?0:covered?2:1}
const autoTargets=[479,47901,47902,47903,47904,47905,442,20126,20127,71003,71002,71001,636,610,412,41201,41202];
function shinyOwned(s){
  const a=new Set(Array.from(s.dexShiny||[],Number));
  for(const m of s.mons||[])if(m.s||m.shiny)a.add(+m.i);
  return a;
}
function autoPref(q,s){
  return q.prefs?.find(p=>p.owner===JSON.stringify(s.seed))||{owner:JSON.stringify(s.seed),off:false,skip:[]};
}
function setAutoPref(q,s,patch){
  const p={...autoPref(q,s),...patch};
  if(p.off)delete p.autoPriority441;
  if(!p.autoPriority441&&s?.seed&&q.items?.some(x=>x.smart690)){
    const seed=s.seed.since+':'+s.seed.id;
    // A sighting already in progress must finish its receipt checks.
    const items=q.items.filter(x=>!x.smart690||x.seed!==seed||x.seenBattleAt||x.at<s.wildN||s.rst?.battleShiny);
    if(items.length!==q.items.length)q={...q,items:wildLockQueueTagStatus(wildLockQueueSort(items))};
  }
  return {...q,prefs:[...(q.prefs||[]).filter(x=>x.owner!==p.owner),p]};
}
const encounterCache=new WeakMap();
function encounterBest(W,front){
  let cached=encounterCache.get(W);
  if(cached?.front===front)return cached.best;
  const best=new Map();
  for(const c of W.ch)if(c.i<=front)for(const r of c.routes)if(r.wild){
    const rule=rotomRoutes.find(x=>x.band&&x.route===r.nm&&x.chapter===c.i);
    const active=r.indoor&&r.cb?[r.pools[r.cb['day|clear']??0]||[]]:r.pools;
    for(const rows of active||[]){
      const weights=new Map();
      let total=0;
      for(const [id,w] of rows){total+=w;weights.set(id,(weights.get(id)||0)+w)}
      if(rule&&!weights.has(rule.id)){weights.set(rule.id,5);total+=5}
      for(const [id,w] of weights)if(total&&w/total>(best.get(id)||0))best.set(id,w/total);
    }
    const myth=c.myth||W.myth?.[c.reg];if(myth)best.set(myth.id,W.mew);
  }
  encounterCache.set(W,{front,best});
  return best;
}
function syncAuto(q,s,W,now=Date.now()){
  if(!s?.seed||!s.wildGifts||!Number.isInteger(s.story?.unlocked)||!Number.isSafeInteger(s.wildN)||!W?.ch)return q;
  const {owner,off,skip}=autoPref(q,s),owned=shinyOwned(s),old=q.wishes||[];
  const eligible=id=>!off&&!skip.includes(id)&&!owned.has(id)&&!huntGate(s,id);
  const manual=old.filter(w=>w.owner!==owner||!w.auto);
  const reserved=new Set(manual.filter(w=>w.owner===owner).map(w=>w.id));
  const family=wildFamily102(W,autoForms107),covered=new Set(Array.from(owned,family));
  for(const item of q.items||[])if(!item.normal506&&item.at>=s.wildN&&(!item.seed||item.seed===s.seed.since+':'+s.seed.id)){
    const id=item.formId||item.id;
    reserved.add(id);covered.add(family(id));
  }
  const rank=id=>shinyTier105(id,covered.has(family(id)));
  const auto=old.filter(w=>w.owner===owner&&w.auto&&eligible(w.id)&&!reserved.has(w.id));
  let created=Math.max(now,(q.updatedAt||0)+1,...old.map(w=>w.created+1));
  const best=encounterBest(W,s.story.unlocked);
  for(const id of autoTargets){
    if(eligible(id)&&!reserved.has(id)&&!auto.some(w=>w.id===id))
      auto.push({id,owner,auto:true,from:s.wildN,created:created++});
  }
  const wishes=manual.concat(auto.sort((a,b)=>rank(a.id)-rank(b.id)||(best.get(a.id)??1)-(best.get(b.id)??1)));
  if(wishes.length===old.length&&wishes.every((w,i)=>old[i]===w))return q;
  return {...q,wishes};
}
// A family includes alternate forms, branches, stone evolutions and babies.
const rescueFamilies102=new WeakMap();
// Non-level evolutions and alternate forms used when the full tables are unavailable.
const extraLinks107=[[26,25],[31,30],[34,33],[36,35],[38,37],[40,39],[169,42],[45,44],[182,44],[59,58],[62,61],[186,61],[65,64],[68,67],[71,70],[76,75],[199,79],[462,82],[91,90],[94,93],[208,95],[103,102],[464,112],[242,113],[230,117],[121,120],[212,123],[466,125],[467,126],[134,133],[135,133],[136,133],[196,133],[197,133],[470,133],[471,133],[700,133],[233,137],[25,172],[35,173],[39,174],[176,175],[468,176],[192,191],[430,198],[429,200],[472,207],[461,215],[272,271],[275,274],[475,281],[292,290],[183,298],[476,299],[301,300],[407,315],[350,349],[477,356],[478,361],[367,366],[368,366],[315,406],[428,427],[358,433],[113,440],[143,446],[448,447],[512,511],[514,513],[516,515],[518,517],[526,525],[528,527],[534,533],[542,541],[547,546],[549,548],[573,572],[604,603],[609,608],[671,670],[681,680],[683,682],[685,684],[695,694],[709,708],[711,710]];
const autoForms107={sp:Object.fromEntries([[41201,412],[41202,412],[41301,413],[41302,413],[47901,479],[47902,479],[47903,479],[47904,479],[47905,479],[71001,710],[71101,711],[71002,710],[71102,711],[71003,710],[71103,711],[20126,201],[20127,201]].map(([a,b])=>[a,{b}]))};
function wildFamily102(W,species,evo){
  const old=rescueFamilies102.get(species);
  if(old?.W===W&&old.evo===evo)return old.root;
  const parents=new Map();
  function root(id){
    let r=+id;
    while(parents.has(r))r=parents.get(r);
    return r;
  }
  function link(a,b){
    a=root(a);b=root(b);
    if(a>0&&b>0&&a!==b)parents.set(Math.max(a,b),Math.min(a,b));
  }
  for(const [id,m] of Object.entries(species.sp||{}))if(m.b)link(id,m.b);
  for(const [id,rows] of Object.entries(W.evo||{}))for(const [to] of rows)link(id,to);
  for(const [id,base] of Object.entries(W.catch505?.roots||{}))link(id,base);
  for(const [id,rows] of Object.entries(evo?.from||{}))for(const x of rows)link(id,x.from);
  if(!evo?.from)for(const [a,b] of extraLinks107)link(a,b);
  rescueFamilies102.set(species,{W,evo,root});
  return root;
}
function rescueCatch102(R,s,id,at,now,species,capture){
  const row=capture?.[id]||capture?.[species.sp?.[id]?.b];
  if(!row?.[0]&&!huntIds.includes(id))return false;
  const berry=huntActive(s,'capture',now)?.key;
  return huntCatch(R,id,at,berry==='golden-razz-berry'?1.5:berry==='razz-berry'?1.25:1,row?.[1]?5:row?.[0]);
}
function rescueReason102(head,s,W,species,g,now,drift,capture){
  if(!g||!s?.seed||s.rst?.battleShiny||head.seenBattleAt||!W?.key||!species?.regions)return '';
  if(g.state==='missed'||g.missed)return '入口来不及';
  if(g.inactiveRoute)return '时段或潮汐变化';
  if(g.phenomWarn||g.state==='roamer')return '路线被占用';
  if(g.locked)return '章节未解锁';
  if(g.state==='unknown'&&g.left>0)return '原路线不可用';
  if(!['switch','restart','continue'].includes(g.state)&&!(g.state==='activity'&&g.inWindow))return '';
  if(drift())return '天气、昼夜或遇怪池变化';
  const R=mkRoll(W.key,s.seed.since,s.seed.id),reg=species.regions[head.reg];
  if(reg&&R('wild',head.at,0)>=wildRate(W.shinyRate,wildRegionDone(reg,wildRegistered(species,s)),wildShinyBuff(s,now)))return '当前倍率不足';
  const id=head.formId||head.id;
  if(id&&(capture?.[id]||capture?.[species.sp?.[id]?.b])&&!rescueCatch102(R,s,id,head.at,now,species,capture))return '当前捕获条件不足';
  return '';
}
function huntRescue(q,s,W,species,head,now,weather,capture,evo,choices306){
  if(!s?.seed||!s.rst||s.rst.battleShiny||s.huntCapture===false||!Number.isSafeInteger(s.wildN)||
     !Number.isSafeInteger(head?.at)||head.seenBattleAt||!W?.key||!species?.regions||!Number.isInteger(s.story?.unlocked))return null;
  const at=head.at,seed=s.seed.since+':'+s.seed.id,pref=autoPref(q,s);
  const pinned=head.uid&&!head.rescue102?(head.formId||head.id):0;
  if(pref.off||head.seed&&head.seed!==seed)return null;
  // A stored lock carries a seed. An unseeded provisional encounter must
  // belong to this trainer's actual wish, not merely share a wild index.
  if(!head.seed&&!q.wishes?.some(w=>w.owner===pref.owner&&w.id===(head.formId||head.id)))return null;
  if(s.wildN>at&&!(s.wildN===at+1&&s.rst.battleKind==='wild'&&s.rst.battleWk===at))return null;
  const R=mkRoll(W.key,s.seed.since,s.seed.id),roll=R('wild',at,0);
  const mult=wildShinyBuff(s,now);
  if(roll>=wildRate(W.shinyRate,true,mult))return null;
  const owned=shinyOwned(s),family=wildFamily102(W,species,evo);
  const have=new Set(Array.from(owned,family)),skip=new Set(pref.skip);
  const future=new Set((q.items||[]).filter(x=>!x.normal506&&x.at>at&&(!x.seed||x.seed===seed)).map(x=>x.formId||x.id));
  const planned=new Set(Array.from(future,family));
  const ctx=wildBuffCtx({...s,now,W}),phase=wildPhaseAt(now,s.story?.unlocked),rates=new Map();
  const registered=wildRegistered(species,s),best=encounterBest(W,s.story.unlocked);
  let choice=null,top=null;
  function better(a,b){
    if(!b)return true;
    for(let j=0;j<a.length;j++)if(a[j]!==b[j])return a[j]<b[j];
    return false;
  }
  for(const ch of W.ch){
    if(ch.i>s.story.unlocked||!species.regions[ch.reg])continue;
    if(!rates.has(ch.reg))rates.set(ch.reg,wildRate(W.shinyRate,wildRegionDone(species.regions[ch.reg],registered),mult));
    const rate=rates.get(ch.reg);
    if(roll>=rate)continue;
    for(const [index,r] of ch.routes.entries()){
      if(!r.wild||!wildRouteActive(r,now))continue;
      const candidate={at,ci:ch.i,nm:r.nm,part:index+1,reg:ch.reg,label:ch.label,rate,seed};
      const g=wildLockGuide(candidate,s,ch,now);
      if(g.phenomWarn||!(['continue','switch','restart'].includes(g.state)||g.state==='activity'&&g.inWindow||choices306&&g.state==='wait'))continue;
      const pool=wildPoolOf(r,phase,weather(ch,r),ch.reg,now,ctx,s.wildGifts,W);
      const sp=pickWildAt(R,at,pool,ch.myth||W.myth?.[ch.reg],W.mew);
      if(!sp)continue;
      wildDecorate(R,W,sp,at,ch.reg,ctx,s.patternZone);
      const viable=(sp.stages||[{id:sp.id,p:1}]).filter(({id,p})=>p>0&&(!pinned||id===pinned)&&(pinned||!owned.has(id)&&!skip.has(id))&&
        !(id===666&&!vivGroups[s.patternZone])&&(!huntIds.includes(id)||!huntBlock(s,id))&&
        rescueCatch102(R,s,id,at,now,species,capture));
      if(!viable.length)continue;
      // The last evolution draw is not deterministic. Do not advertise a rare
      // possible evolution as the certain outcome of a common base encounter.
      const prob=viable.reduce((n,x)=>n+x.p,0),id=viable.sort((a,b)=>b.p-a.p)[0].id;
      const fresh=!have.has(family(id));
      const wanted=id===(head.formId||head.id)&&!head.rescue102;
      const reserved=future.has(id);
      const score=[wanted?0:1,reserved?1:0,shinyTier105(id,!fresh||planned.has(family(id))),prob>=.999999?0:1,best.get(sp.id)??sp.share??1,-prob,g.state==='continue'?0:1,-(g.slack||0),id,ch.i,index];
      if(choices306){
        const rare=best.get(sp.id)??sp.share??1;
        const rank=[reserved?1:0,shinyTier105(id,!fresh||planned.has(family(id))),rare,-prob,g.state==='continue'?0:1,-(g.slack||0),id,ch.i,index];
        const prev=choices306.get(id);
        if(!prev||better(rank,prev.rank))choices306.set(id,{rank,pick:{...candidate,id:sp.id,...(id!==sp.id?{formId:id}:{}),freshFamily:fresh,newChance:prob,alternates102:viable.map(x=>x.id)}});
        continue;
      }
      if(better(score,top)){
        choice={...candidate,id:sp.id,...(id!==sp.id?{formId:id}:{}),freshFamily:fresh,newChance:prob,alternates102:viable.map(x=>x.id)};
        top=score;
      }
    }
  }
  return choice;
}
function huntWish(raw,s,id,now=Date.now()){
  if(!huntIds.includes(id)||!s?.seed||!Number.isSafeInteger(s.wildN))return {error:'等待读取训练家进度'};
  const owner=JSON.stringify(s.seed),wishes=raw.wishes||[];
  if(wishes.some(w=>w.id===id&&w.owner===owner))return {error:'目标已经在队列中'};
  const error=huntGate(s,id);
  if(error)return {error};
  const created=Math.max(now,(raw.updatedAt||0)+1,...wishes.map(w=>w.created+1));
  return {queue:{...raw,updatedAt:created,wishes:[...wishes,{id,owner,from:s.wildN,created}]}};
}
function wildLockQueueClear(opt){
  opt=opt||{};
  const now=Number.isFinite(+opt.now)?+opt.now:Date.now();
  return {v:1,updatedAt:now,items:[],edit31:now};
}
function wildLockQueueReconcile(rawQueue,snap,wildData,speciesData,opt){
  opt=opt||{};
  const now=Number.isFinite(+opt.now)?+opt.now:Date.now();
  const margin=Math.max(1,(+opt.margin||3)|0);
  const allowUnlock=opt.allowUnlock!==false;
  const q0=wildLockQueueNormalize(rawQueue,wildData,snap);
  const spName=id=>(speciesData&&speciesData.sp&&speciesData.sp[id]&&speciesData.sp[id].n)||(typeof opt.nameOf==='function'&&opt.nameOf(id))||(id!=null?('#'+id):'目标异色');
  const placeOf=it=>{const ch=wlFindChapter(wildData,it.ci,it.reg,it.label);return ((ch&&ch.label)||it.label||'目标章节')+'第 '+(it.part||1)+' 段野生区'};
  if(!q0.items.length){
    return {queue:q0,active:null,rec:null,changed:false,advanced:false,patchedActive:false,pendingUnlock:false,settled:[],missed:[],settledLater:[],notice:null};
  }
  let items=q0.items.map(it=>({...it}));
  let changed=false,advanced=false,patchedActive=false,pendingUnlock=false;
  const settled=[],missed=[],settledLater=[];
  // 需求 5：途中遇到并抓了队列里更晚的一期——只移除那一期，绝不碰更早一期，active 保持最早未完成
  // Share one receipt lookup for the entire queue, scoped to this snapshot.
  // A different trainer can catch the same species at the same ordinal.
  let caughtByAt;
  const liveAt=snap?.rst?.battle?snap.rst.battleWk:null;
  if((items.length>1||liveAt===items[0].at)&&allowUnlock&&snap?.rst&&Number.isInteger(snap.wildN)&&Array.isArray(snap.mons)){
    const owner=snap.seed&&(snap.seed.since!==''||snap.seed.id!=='')?snap.seed.since+':'+snap.seed.id:'';
    caughtByAt=new Map(items.map(it=>[it.at,null]));
    if(items.length>1&&snap.wildN>items[0].at){
      for(const m of snap.mons)if(m&&!m.o&&!m.ot&&(m.s||m.shiny)&&m.wk!==liveAt&&caughtByAt.get(m.wk)===null) caughtByAt.set(m.wk,m);
    }
    // A receipt for another target cannot advance a future ordinal after a rewind.
    const kept=[items[0]];
    for(let i=1;i<items.length;i++){
      const item=items[i],mon=caughtByAt.get(item.at);
      if(mon&&!item.normal506&&item.at<snap.wildN&&item.seed===owner&&+mon.i===(item.formId??item.id)){
        settledLater.push(items[i]);
        changed=true;
      }else kept.push(items[i]);
    }
    items=kept;
  }
  let activeRec=null;
  let guardIter=0;
  const maxIter=items.length+2;
  while(items.length&&guardIter++<maxIter){
    const head=items[0];
    const ch=wlFindChapter(wildData,head.ci,head.reg,head.label);
    // Let the live controller examine a newly exposed period before discarding it.
    if(guardIter>1&&opt.checkNext&&snap&&head.at>=snap.wildN-1&&head.at-snap.wildN<32)break;
    const guide0=(guardIter===1&&opt.guide)?opt.guide:(ch&&snap?wildLockGuide(head,snap,ch,now):null);
    let drift=null;
    if(guardIter===1&&opt.drift!==undefined)drift=opt.drift;
    else if(typeof opt.getDrift==='function'&&ch&&guide0&&(guide0.state==='switch'||guide0.state==='restart'||(guide0.state==='activity'&&guide0.inWindow)))drift=opt.getDrift(head,ch,guide0);
    const rec=wildLockReconcile(head,snap,wildData,speciesData,{now,margin,drift,guide:guide0,nameOf:opt.nameOf,caughtByAt,allowUnlock,capture:opt.capture,next506:items[1],manual506:!!head.normal506&&manualHunt506(q0,snap,now)});
    if(!rec){activeRec=null;break}
    if(rec.lockPatch){
      let pCh=false;
      for(const [k,v] of Object.entries(rec.lockPatch))if(head[k]!==v){head[k]=v;pCh=true}
      if(pCh){head.updatedAt=now;changed=true;patchedActive=true}
    }
    if(!rec.unlock){
      activeRec=rec;
      break;
    }
    if(!allowUnlock){
      activeRec=rec;
      pendingUnlock=true;
      break;
    }
    items.shift();
    changed=true;
    advanced=true;
    if(rec.status==='settled')settled.push({item:head,reason:rec.reason||rec.hudText,rec});
    else missed.push({item:head,reason:rec.reason||rec.hudText,rec});
    activeRec=null;
  }
  const nextItems=wildLockQueueTagStatus(wildLockQueueSort(items));
  const nextQueue={...q0,updatedAt:changed?now:q0.updatedAt,items:nextItems,...(advanced||settledLater.length?{closed31:(q0.closed31||0)+1}:{})};
  const nextActive=wildLockQueueActive(nextQueue);
  let notice=null;
  if(settled.length||missed.length||settledLater.length){
    const summary=settled.map(x=>x.rec.result||x.reason).join('、');
    const resultKind=missed.length?'expired':settled.some(x=>x.rec.outcome!=='caught')?'result':'settled';
    const nextWho=nextActive?spName(nextActive.formId!=null?nextActive.formId:nextActive.id):'';
    const nextPlace=nextActive?placeOf(nextActive):'';
    const modeTxt=activeRec&&activeRec.status==='free'?'自由行动中':activeRec&&(activeRec.status==='handoff'||activeRec.status==='takeover')?'即将接管':activeRec&&activeRec.status==='guard'?'守候中':'已激活';
    if(settled.length&&nextActive){
      const skipPart=missed.length?'（并跳过已错过：'+missed.map(x=>spName(x.item.formId!=null?x.item.formId:x.item.id)).join('、')+'）':'';
      const msg=summary+'，下一期 '+nextWho+'（'+nextPlace+'）已激活（'+modeTxt+'）'+skipPart;
      notice={kind:resultKind,queueEvent:missed.length?'missed_advanced':'advanced',msg,sub:missed.length?missed[missed.length-1].reason:(nextPlace+' · 队列还剩 '+nextItems.length+' 期'),at:now,id:nextActive.id,label:nextActive.label};
    }else if(missed.length&&nextActive){
      const mLast=missed[missed.length-1];
      const mNames=missed.map(x=>spName(x.item.formId!=null?x.item.formId:x.item.id)).join('、');
      const msg='⚠️ 已错过 '+mNames+'（'+mLast.reason+'），已自动切到下一期 '+nextWho+'（'+nextPlace+'，'+modeTxt+'）';
      notice={kind:'expired',queueEvent:'missed_advanced',msg,sub:'队列还剩 '+nextItems.length+' 期 · 已继续下一期',at:now,id:nextActive.id,label:nextActive.label,missedReasons:missed.map(x=>x.reason)};
    }else if(settled.length&&!nextActive){
      if(settled.length===1&&!missed.length){
        const s0=settled[0];
        notice={kind:resultKind,queueEvent:'done',msg:s0.reason,sub:s0.rec.hudSub||'',at:now,id:s0.item.id,label:s0.item.label};
      }else{
        const msg=summary+(missed.length?'（另错过 '+missed.map(x=>spName(x.item.formId!=null?x.item.formId:x.item.id)).join('、')+'）':'')+'，队列全部完成';
        notice={kind:resultKind,queueEvent:'done',msg,sub:missed.length?missed[missed.length-1].reason:'野生异色队列已全部完成',at:now,id:settled[settled.length-1].item.id,label:settled[settled.length-1].item.label};
      }
    }else if(missed.length&&!nextActive){
      if(missed.length===1){
        const m0=missed[0];
        notice={kind:'expired',queueEvent:'done',msg:m0.reason,sub:m0.rec.hudSub||'',at:now,id:m0.item.id,label:m0.item.label};
      }else{
        const mLast=missed[missed.length-1];
        const mNames=missed.map(x=>spName(x.item.formId!=null?x.item.formId:x.item.id)).join('、');
        const msg='⚠️ 队列中 '+missed.length+' 期（'+mNames+'）已过期失效：'+mLast.reason;
        notice={kind:'expired',queueEvent:'done',msg,sub:mLast.reason,at:now,id:mLast.item.id,label:mLast.item.label,missedReasons:missed.map(x=>x.reason)};
      }
    }else if(settledLater.length&&nextActive){
      const lNames=settledLater.map(x=>spName(x.formId!=null?x.formId:x.id)+'（#'+x.at+'）').join('、');
      const msg='🎉 途中已捕获队列中更晚一期 '+lNames+'，已移出队列；当前仍锁定 '+nextWho+'（'+nextPlace+'）';
      notice={kind:'settled',queueEvent:'later_caught',msg,sub:'更早一期未受影响 · 队列还剩 '+nextItems.length+' 期',at:now,id:nextActive.id,label:nextActive.label};
    }
  }
  if(notice){
    notice.checked=true;
    // Attribute delayed results to the original lock, even across a save swap.
    const source=settled[0]?.item||missed[0]?.item||settledLater[0];
    if(source?.seed)notice.seed=source.seed;
  }
  return {queue:nextQueue,active:nextActive,rec:activeRec,changed,advanced,patchedActive,pendingUnlock,settled,missed,settledLater,notice,
    ...(opt.reuseReceipts&&notice&&caughtByAt?{receipts:{source:snap.mons,byAt:caughtByAt}}:{})};
}
// 按地区算下一只野生异色：源码 Ve=SHINY_RATE*(regionDone?2:1)，regionDone=该地区图鉴全捉到（不是异色图鉴）；再乘 buffMult("shiny")
// P-11: 按区缓存 maps（当 next.at、时段、潮汐、昼夜、本地/巴黎日、树果、天气、异色图鉴与当前持有异色全部未变时 O(1) 复用，仅更新 next.left）
function shinyArrSig(arr){if(!arr||!arr.length)return '0';let h=arr.length;for(let i=0;i<arr.length;i++){const x=+arr[i]|0;h=(Math.imul(h^x,16777619))>>>0}return arr.length+':'+h.toString(36)}
function shinySetSig(set){if(!set||!set.size)return '0';const arr=[...set].sort((a,b)=>a-b);return shinyArrSig(arr)}
// 0.4.27 三色状态索引（对照 src-live/app.js Mt()/na()/an()）：
// - dexShiny：异色图鉴曾点亮的精确形态 id（S.dex[id].shiny / slim.dexShiny）
// - monShiny：当前仍拥有的精确形态异色 id（S.mons 含箱子+队伍+糖果工厂，叠加培育屋 pension.mons 与地下 under.slots；slim.mons 已合并全部）
// 按 snap 对象 WeakMap 缓存，避免渲染/筛选/帧刷新重复遍历 mons
const wildShinyIdxCache=new WeakMap();
function wildShinyIndex(snap,force){
  if(!snap||typeof snap!=='object'){
    const dexShiny=new Set(),monShiny=new Set();
    return {dexShiny,monShiny,dexSig:'0',monSig:'0',sig:'0|0',stateOf:()=>'miss'};
  }
  const monsArr=Array.isArray(snap.mons)?snap.mons:null;
  const dexArr=Array.isArray(snap.dexShiny)?snap.dexShiny:null;
  const rawDex=snap.dex&&typeof snap.dex==='object'?snap.dex:null;
  const penArr=snap.pension&&Array.isArray(snap.pension.mons)?snap.pension.mons:null;
  const undSlots=snap.under&&Array.isArray(snap.under.slots)?snap.under.slots:null;
  const sigTag=typeof snap._sig==='string'?snap._sig:'';
  if(!force){
    const hit=wildShinyIdxCache.get(snap);
    if(hit&&hit.sigTag===sigTag&&hit.monsArr===monsArr&&hit.monsLen===(monsArr?monsArr.length:0)&&hit.dexArr===dexArr&&hit.dexLen===(dexArr?dexArr.length:0)&&hit.rawDex===rawDex&&hit.penArr===penArr&&hit.penLen===(penArr?penArr.length:0)&&hit.undSlots===undSlots&&hit.undLen===(undSlots?undSlots.length:0)){
      return hit.val;
    }
  }
  const dexShiny=new Set(),monShiny=new Set();
  if(dexArr){for(let i=0;i<dexArr.length;i++){const id=+dexArr[i];if(id>0)dexShiny.add(id)}}
  else if(snap.dexShiny instanceof Set){for(const v of snap.dexShiny){const id=+v;if(id>0)dexShiny.add(id)}}
  if(rawDex){for(const [k,d] of Object.entries(rawDex)){if(d&&d.shiny){const id=+k;if(id>0)dexShiny.add(id)}}}
  const addMon=m=>{
    if(!m||typeof m!=='object'||m.lent||m.borrowed)return;
    const sh=m.s!==undefined?!!m.s:!!m.shiny;
    if(!sh||String(m.u??m.uid).startsWith('f:'))return;
    const id=+(m.i??m.id);if(id>0)monShiny.add(id);
  };
  if(monsArr)for(let i=0;i<monsArr.length;i++)addMon(monsArr[i]);
  if(Array.isArray(snap.team))for(let i=0;i<snap.team.length;i++){if(snap.team[i]&&typeof snap.team[i]==='object')addMon(snap.team[i])}
  if(penArr)for(let i=0;i<penArr.length;i++){const x=penArr[i];addMon(x&&x.mon?x.mon:x)}
  if(undSlots)for(let i=0;i<undSlots.length;i++){const ms=undSlots[i]&&undSlots[i].mons;if(Array.isArray(ms))for(let j=0;j<ms.length;j++)addMon(ms[j])}
  const dexSig=shinySetSig(dexShiny),monSig=shinySetSig(monShiny);
  const val={dexShiny,monShiny,dexSig,monSig,sig:dexSig+'|'+monSig,stateOf:id=>wildShinyState(id,val)};
  wildShinyIdxCache.set(snap,{sigTag,monsArr,monsLen:monsArr?monsArr.length:0,dexArr,dexLen:dexArr?dexArr.length:0,rawDex,penArr,penLen:penArr?penArr.length:0,undSlots,undLen:undSlots?undSlots.length:0,val});
  return val;
}
// 精确按当前形态 id 判定三色状态：have（红：当前持有该形态异色）、gone（黄：异色图鉴曾点亮但 mons 已不再拥有）、miss（绿：异色图鉴从未点亮）
function wildShinyState(id,idxOrSnap){
  const fid=+id;
  if(!(fid>0)||!idxOrSnap)return 'miss';
  const idx=(idxOrSnap.dexShiny instanceof Set&&idxOrSnap.monShiny instanceof Set)?idxOrSnap:wildShinyIndex(idxOrSnap);
  if(idx.monShiny.has(fid))return 'have';
  if(idx.dexShiny.has(fid))return 'gone';
  return 'miss';
}
const WILD_FILTERS=['all','miss','gone','unowned','have','keep2'];
function wildFilterNorm(f){return WILD_FILTERS.includes(f)?f:'all'}
function wildFilterMatch(itemOrState,filter,keepOk){
  const f=wildFilterNorm(filter);
  if(f==='all')return true;
  if(f==='keep2')return keepOk!==undefined?!!keepOk:(typeof itemOrState==='object'&&itemOrState!==null&&'canKeep679' in itemOrState?!!itemOrState.canKeep679:wildFilterMatch(itemOrState,'unowned'));
  const st=typeof itemOrState==='string'?itemOrState:((itemOrState&&itemOrState.shinyState)||(itemOrState&&itemOrState.own?'have':'miss'));
  if(f==='miss')return st==='miss';
  if(f==='gone')return st==='gone';
  if(f==='unowned')return st==='miss'||st==='gone';
  if(f==='have')return st==='have';
  return true;
}
// A chapter shares one roll. Only non-default routes need a climate mask.
// For a repeated name, a trainer-only step must not override the encounter route.
const routeClimate={"0|Route 1":"rain storm","0|Route 2":"rain storm","0|Forêt de Jade":"rain storm","1|Route 3":"rain snow storm","1|Mont Sélénite":"","1|Route 4":"rain storm","1|Pont Pépite":"rain storm","2|Route 5":"rain storm","2|Route 6":"rain storm","2|Océane":"","2|Route 11":"rain storm","2|Grotte Taupiqueur":"","3|Route 9":"rain snow storm","3|Route 10":"rain snow storm","3|Grotte":"","3|Route 8":"rain storm","3|Route 7":"rain storm","4|Tour Pokémon":"","4|Route 12-13":"rain storm","4|Route 14-15":"rain storm","4|Parc Safari":"rain storm","5|Piste Cyclable":"rain storm","5|Repaire Rocket":"","5|Routes 7-8":"rain storm","5|Sylphe SARL":"","6|Routes 19-20":"rain storm","6|Centrale":"","6|Îles Écume":"","6|Manoir Pokémon":"","7|Route 21":"rain storm","7|Route 1":"rain storm","7|Forêt de Jade":"rain storm","7|Route 22":"rain storm","8|Route 23":"rain snow storm","8|Route Victoire":"","9|Salle":"","10|Salle":"","11|Salle":"","12|Salle":"","13|Salle":"","14|Route 29":"rain storm","14|Routes 30-31":"rain storm","14|Tour Chétiflor":"","15|Route 32":"rain storm","15|Ruines d'Alpha":"rain storm","15|Caves Jumelles":"","15|Route 33":"rain storm","15|Puits Ramoloss":"","16|Bois aux Chênes":"rain storm","16|Route 34":"rain storm","16|Route 35":"rain storm","17|Parc Naturel":"rain storm","17|Route 36":"rain storm","17|Route 37":"rain storm","17|Tour Cendrée":"","18|Route 38":"rain storm","18|Route 39":"rain storm","18|Routes 40-41":"rain storm","19|Îles Tourbillon":"","19|Route 39":"rain storm","19|Phare d'Oliville":"","20|Route 42":"rain snow storm","20|Mont Creuset":"","20|Route 43":"rain storm","20|Lac Colère":"rain storm","21|Route 43":"rain storm","21|Repaire Rocket":"","21|Repaire Rocket B2":"","22|Doublonville":"rain","22|Sous-sol":"","22|Tour Radio":"","23|Route 44":"rain snow storm","23|Route de Glace":"","23|Routes 45-46":"rain snow storm","23|Antre du Dragon":"","24|Route 26":"rain snow storm","24|Route 27":"rain snow storm","24|Route Victoire":"","25|Salle":"","26|Salle":"","27|Salle":"","28|Salle":"","29|Salle":"","30|Route 22":"rain storm","30|Route 28":"rain snow storm","30|Mont Argenté":"","30|Sommet":"snow storm","32|Tunnel Mérazon":"","32|Grotte Granite":"","33|Épave":"","34|Chemin Ardent":"","34|Route 113":"ash sun","35|Chutes Météore":"rain storm","35|Mont Chimnée":"storm sun","36|Désert de la Route 111":"sand sun","36|Tour Mirage":"sand sun","36|New Lavandia":"","36|Tunnel Mérazon":"","37|Institut Météo":"","38|Mont Mémoria":"","38|Sommet du Mont Mémoria":"fog rain snow","38|Planque Aqua":"","39|Grotte Tréfonds":"","39|Salle de glace":"","39|Centre Spatial":"","40|Planque Magma":"","40|Fonds marins":"","40|Caverne Fondmer":"","41|Grotte Origine":"","42|Route Victoire":"","43|Salle":"","44|Salle":"","45|Salle":"","46|Salle":"","47|Salle":"","48|Entrée de Charbourg":"","48|Mine de Charbourg":"","49|Vieux Château":"","49|Bâtiment Galaxie de Vestigion":"","50|Route 206":"rain snow storm sun","50|Grotte Revêche":"","50|Route 207":"rain snow storm sun","50|Mont Couronné":"","50|Square Paisible":"rain sun","51|Tour Perdue":"","51|Route 215":"fog rain","52|Hangar Galaxie":"","52|Tunnel du Ruinemaniac":"","52|Grand Marais":"fog rain","52|Route 212 (sud)":"fog rain","53|Route 210 (nord)":"fog rain","53|Route 211":"rain snow storm sun","53|Mont Couronné (Route 211)":"","54|Île de Fer":"","55|Mont Couronné (Route 216)":"","55|Route 216":"blizzard snow","55|Route 217":"blizzard snow","55|Rive du Lac Savoir":"blizzard snow","55|Lac Savoir":"blizzard snow","56|QG Galaxie":"","57|Mont Couronné":"","57|Mont Couronné enneigé":"blizzard fog snow","59|Route Victoire":"","60|Salle":"","61|Salle":"","62|Salle":"","63|Salle":"","64|Salle":"","65|Route 225":"rain snow storm sun","65|Route 227":"ash sun","65|Route 228":"sand sun","65|Mont Abrupt":"","66|Ogoesse":"rain sun","66|Vestiges du Rêve":"fog rain sun","67|Veine Souterraine":"","67|Maillard":"rain sun","68|Pont Sagiciel":"rain storm","68|Volucité":"rain sun","69|Route 4":"sand sun","69|Désert Délassant":"sand sun","69|Château Enfoui":"","70|Route 4 (nord)":"sand sun","70|Méanville":"rain sun","71|Pont Yoneuve":"rain storm","71|Port Yoneuve":"rain sun","71|Hangar Frigorifique":"","72|Grotte Électrolithe":"","72|Grotte Parsemille":"","73|Route 7":"blizzard rain snow","73|Tour des Cieux":"","73|Route 7 (nord)":"blizzard rain snow","73|Mont Foré":"","73|Flocombe":"rain sun","74|Tourbière Flocombe":"fog rain","74|Route 8":"fog rain","74|Tour Dragospire":"blizzard rain snow","75|Janusia":"rain sun","76|Route Victoire":"","77|Salle":"","78|Salle":"","79|Salle":"","80|Salle":"","81|Palais de N":"","82|Palais de N":"","83|Pont du Hameau":"rain storm","83|Ville Noire":"rain sun","83|Bois des Illusions":"fog rain","83|Grotte Cyclopéenne":"","85|Illumis":"rain sun","85|Illumis (Avenue)":"rain sun","85|Illumis (Tour Prismatique)":"rain sun","86|Fort-Vanitas":"rain sun","86|Cave Connecterre":"","87|Route 9":"sand sun","87|Grotte Étincelante":"","88|Grotte Miroitante":"","89|Port Tempères":"rain sun","90|Route 13":"sand sun","90|Illumis":"rain sun","90|Route 13 (nord)":"sand sun","90|Centrale de Kalos":"","90|Illumis (Tour Prismatique)":"rain sun","91|Route 14":"fog rain storm","91|Usine de Poké Balls":"","92|Hôtel Désolation":"","92|La Frescale":"rain sun","92|Caverne Gelée":"","92|Route 17":"blizzard snow","92|Flusselles":"rain sun","93|Illumis":"rain sun","93|Labos Lysandre":"","93|Cromlac’h":"rain sun","93|Repaire Team Flare":"","93|Repaire Team Flare (fond)":"","94|Route 18":"rain snow storm sun","94|Route 19":"fog rain snow","94|Route 19 (ouest)":"fog rain snow","94|Auffrac-les-Congères":"rain sun","95|Route 20":"fog rain","95|Route Victoire":"","95|Route Victoire (sommet)":"","96|Salle":"","97|Salle":"","98|Salle":"","99|Salle":"","100|Salle":"","101|Batisques":"rain sun","101|Maison de Combat":"","101|Grotte Coda":"","101|Grotte Coda (fond)":""};
const raidSkies={
 '0|Route 1':['pidgeotite','gale'],'0|Route 2':['pidgeotite','gale'],
 '4|Route 12-13':['slowbronite','rain'],'20|Lac Colère':['gyaradosite','storm'],
 '33|Route 110':['manectite','storm'],'35|Route 114':['altarianite','gale'],
 '37|Route 120':['absolite','storm'],'38|Sommet du Mont Mémoria':['glalitite','snow'],
 '39|Route 124':['sharpedonite','rain'],'55|Route 216':['abomasite','blizzard'],'55|Route 217':['abomasite','blizzard']
};
let tableTime739,tableEpoch739;
function wxEpoch739(t0){
  if(t0!==tableTime739){
    tableEpoch739=Date.parse(String(t0).replace(' ','T')+':00+08:00');
    tableTime739=t0;
  }
  return tableEpoch739;
}
function wildSky(ci,name,indoor,t,roam,table){
  if(indoor)return null;
  const slot=Math.floor(t/3600000);
  if(ci===40)return slot%2?'sun':'storm';
  const override=wildRoamWeather(roam,ci,t);
  if(override)return override;
  const key=ci+'|'+name,raid=raidSkies[key];
  // Legacy calls without a snapshot use the post-league weather table.
  const active=raid&&ci<=(roam?.megaThrough??(roam?-1:Infinity));
  if(active&&raidHour(raid[0],t,roam))return raid[1];
  const calm=sky=>active&&sky===raid[1]?(sky==='storm'?'rain':sky==='blizzard'?'snow':sky):sky;
  const rec=table?.ch?.[ci]?.nodes?.[name];
  const series=raid?rec?.nat:rec?.eff;
  if(series&&table.t0){
    const i=slot-Math.floor(wxEpoch739(table.t0)/3600000);
    if(i>=0&&i<series.length)return calm(series[i]||null);
  }
  return calm(routeSky(ci,key,slot,t));
}
const skyTranslations={rain:['snow'],storm:['rain','snow'],snow:['rain','blizzard'],blizzard:['snow','rain']};
function routeSky(ci,key,slot,time=slot*3600000){
  const climate=zoneClimates[ci],allowed=routeClimate[key]??'rain sun storm';
  if(!climate||!allowed)return null;
  const raw=chapterSky(ci,slot,wildIsNight(time),climate);
  if(!raw)return null;
  const types=allowed.split(' ');
  return types.includes(raw)?raw:skyTranslations[raw]?.find(x=>types.includes(x))||null;
}
// Split the shiny stream at the exact expiry. Never infer extra boosted
// encounters beyond the measured pace, or apply a future rate to earlier rolls.
function wildForecast(R,n,W,snap,pace,now=Date.now()){
  const timed=!!(pace&&pace.n===n&&pace.owner===ugOwner(snap)&&wildEta(pace,100,now));
  const timeOf=left=>timed?Math.max(now,pace.at+pace.ms*left):now;
  const boosted=wildShinyBuff(snap,now)>1;
  const cut=boosted&&timed?Math.max(n,n+Math.ceil((snap.buffs.shiny.until-pace.at)/pace.ms)-1):Infinity;
  const cache=new Map();
  function hits(rate,count){
    const old=cache.get(rate);
    if(old&&old.length>=count)return old.slice(0,count);
    const points=predictWildShinies(R,n,rate,count).filter(p=>p.at<cut);
    if(points.length<count&&Number.isFinite(cut)){
      const base=rate/2;
      for(const p of predictWildShinies(R,cut,base,count-points.length))
        points.push({at:p.at,left:p.at-n+1});
    }
    for(const p of points){p.time=timeOf(p.left);p.rate=p.at<cut?rate:rate/2}
    cache.set(rate,points);
    return points;
  }
  return {hits,timeOf,timed,cut};
}
// Return actual shiny reservations that can be shown in the fixed 48-hour strip.
// The encounter number is converted with the current measured pace. Without a
// trustworthy pace we keep the reservation visible as unknown instead of
// claiming that it falls inside a wall-clock window.
function wildBookingStrip883(items,opt={}){
  const n0=Number.isSafeInteger(opt.n0)?opt.n0:0, now=Number.isFinite(+opt.now)?+opt.now:Date.now();
  const forecast=opt.forecast, horizon=Number.isFinite(+opt.horizon)?Math.max(0,+opt.horizon):48*60*60*1000;
  const periodOf=typeof opt.periodOf==='function'?opt.periodOf:()=>null;
  const out=[];
  for(const item of Array.isArray(items)?items:[]){
    if(!item||item.normal506||!Number.isSafeInteger(+item.at)||+item.at<n0)continue;
    const left=+item.at-n0+1;
    const timed=!!forecast?.timed&&typeof forecast.timeOf==='function';
    const eta=timed?Number(forecast.timeOf(left)):null;
    const within48=Number.isFinite(eta)&&eta>=now&&eta<=now+horizon;
    if(timed&&!within48)continue;
    out.push({...item,left,eta:Number.isFinite(eta)?eta:null,within48,unknown:!timed,period:periodOf(item)});
  }
  return out.sort((a,b)=>(a.eta??Infinity)-(b.eta??Infinity)||a.at-b.at||String(a.uid).localeCompare(String(b.uid)));
}
function wildForecastEntry(routes,i,left,forecast){
  const route=routes[i];
  if(!route)return null;
  if(!forecast.timed)return wildEntryWindow(routes,route.nm,left,forecast.timeOf(0),i+1);
  let max=0;
  for(let j=0;j<=i;j++)max+=+routes[j].wild||0;
  const floor=Math.max(0,left-max),last=Math.max(0,left-1);
  for(let step=floor;step<=last;step++){
    const win=wildEntryWindow(routes,route.nm,left,forecast.timeOf(step),i+1);
    if(win&&step>=win.wait&&left-step>=win.min)return win;
  }
  return null;
}
const vivGroups={cn:[[66603,66616],[66605,66619],[66615,66608]],east:[[66610],[66612],[66614]],am:[[66606],[66618],[66607]],sea:[[66601],[66611],[66617]],eu:[[666],[66602],[66609]]};
// The game keeps its local pattern for 30 days after a time-zone change.
let localPattern508;
function patternZone508(S){
  if(!localPattern508){
    let tz='';
    try{tz=Intl.DateTimeFormat().resolvedOptions().timeZone||''}catch(_){tz=''}
    localPattern508=/^(Asia\/(Shanghai|Chongqing|Chungking|Harbin|Urumqi|Kashgar)|PRC)$/.test(tz)?'cn':
      /^(Asia\/(Hong_Kong|Macau|Macao|Tokyo|Seoul|Pyongyang)|Hongkong|Japan|ROK)$/.test(tz)?'east':
      /^(America\/.*|US\/.*|Canada\/.*|Brazil\/.*|Chile\/.*|Mexico\/.*|Cuba|Jamaica|Navajo|Pacific\/(Honolulu|Johnston)|Atlantic\/(Bermuda|South_Georgia|Stanley)|EST5EDT|CST6CDT|MST7MDT|PST8PDT|EST|MST|HST)$/.test(tz)?'am':
      /^(Asia\/(Ho_Chi_Minh|Saigon|Bangkok|Phnom_Penh|Vientiane|Taipei|Singapore|Kuala_Lumpur|Kuching|Jakarta|Makassar|Jayapura|Pontianak|Manila|Brunei|Dili)|ROC|Singapore|Australia\/.*|Pacific\/.*|NZ)$/.test(tz)?'sea':'eu';
  }
  const {z,at}=S.vivz||{};
  return vivGroups[z]&&(z===localPattern508||Date.now()-(at||0)<30*864e5)?z:localPattern508;
}
function wildPattern(R,at,zone){
  const groups=vivGroups[zone];
  if(!Array.isArray(groups))return null;
  const x=R('vivillon',at,0),group=groups[x<.6?0:x-.6<.3?1:2];
  return group[Math.min(group.length-1,Math.floor(R('vivillon',at,1)*group.length))];
}
// Mark only conditions that actually change availability in this map.
// A mere probability adjustment is not a requirement.
function wildRestriction(rt,id,phase,sky,time,W,details=false){
  if(details){
    const labels=[];
    if(rt.tide)labels.push(rt.tide==='low'?'退潮':'涨潮');
    const cb=(rt.cbs&&rt.cbs[wildVariantKey(rt,time,W)])||rt.cb;
    const wx=rt.indoor?'clear':sky||'clear';
    const phases=['morning','day','night'].filter(p=>rt.night?p==='night':rt.day?p!=='night':true);
    const phaseName={morning:'清晨',day:'白天',night:'夜间'};
    if(cb&&rt.pools){
      const memo=new Map();
      const has=(p,w)=>{
        const k=cb[p+'|'+w]??cb[p+'|clear']??0;
        if(!memo.has(k))memo.set(k,!!rt.pools[k]?.some(x=>+x[0]===+id&&x[1]>0));
        return memo.get(k);
      };
      const allowed=phases.filter(p=>has(p,wx));
      if(allowed.length&&allowed.length<3)labels.push('限'+allowed.map(p=>phaseName[p]).join('/'));
      if(!rt.indoor){
        const skies=Object.keys(cb).filter(k=>k.startsWith(phase+'|')).map(k=>k.split('|')[1]);
        const valid=skies.filter(w=>has(phase,w));
        const names={rain:'雨',clear:'晴',fog:'雾',sun:'大晴天',storm:'雷雨',snow:'雪',gale:'大风',blizzard:'暴雪',sand:'沙暴',ash:'火山灰'};
        const fmt=ws=>ws.map(w=>names[w]||w).join('/');
        if(valid.length&&valid.length<skies.length)labels.push(valid.length<=skies.length/2?'限'+fmt(valid):'排除'+fmt(skies.filter(w=>!valid.includes(w))));
      }
      if(!has(phase,wx)&&phases.some(p=>Object.keys(cb).some(k=>has(p,k.split('|')[1]))))labels.push('本时段或天气不符');
    }
    if(phases.length<3&&!labels.some(x=>/^限(清晨|白天|夜间)/.test(x)))labels.push(rt.night?'限夜间':'限清晨/白天');
    return labels.join(' · ');
  }
  if(rt.tide)return rt.tide==='low'?'退潮':'涨潮';
  if(rt.day||rt.night)return rt.day?'非夜间':'夜间';
  if(!rt.cb||!rt.pools)return '';
  const vk=rt.cbs&&wildVariantKey(rt,time,W);
  const cb=rt.cbs?.[vk]||rt.cb;
  const has=(p,w)=>rt.pools[cb[p+'|'+w]??cb[p+'|clear']??0]?.some(x=>x[0]===id&&x[1]>0);
  const wx=sky||'clear';
  if(!has(phase,wx))return '';
  if(wx!=='clear'&&!has(phase,'clear'))return '天气限定';
  if(!has(phase==='night'?'day':'night',wx))return '昼夜限定';
  if(rt.dims?.season&&!Object.values(rt.cbs||{}).every(t=>rt.pools[t[phase+'|'+wx]]?.some(x=>x[0]===id)))return '季节轮换';
  return rt.dims?.safari?'好友狩猎区':'';
}
const zhCollator561=typeof Intl!=='undefined'&&Intl.Collator?new Intl.Collator('zh'):null;
function predictWildRegions(R,wildN,W,opt){const out=[];if(!R||!W||!W.ch)return out;
  opt=opt||{};
  const base=+(W.shinyRate||1/2048);const buff=+opt.buff||1;const phase=opt.phase||'day';
  const caught=opt.registered||new Set(Array.from(opt.caught||[],Number));
  let dexSet,monSet,shinySig,ownedSig,hasOwned=false;
  if(opt.shinyState&&opt.shinyState.dexShiny instanceof Set&&opt.shinyState.monShiny instanceof Set){
    dexSet=opt.shinyState.dexShiny;monSet=opt.shinyState.monShiny;
    shinySig=opt.shinyState.dexSig||shinySetSig(dexSet);
    ownedSig=opt.shinyState.monSig||shinySetSig(monSet);
    hasOwned=true;
  }else if(opt.ownedShiny||opt.mons){
    const shinyArr=opt.shiny||[];
    dexSet=new Set(Array.from(shinyArr,Number));
    shinySig=shinySetSig(dexSet);
    if(opt.ownedShiny){
      monSet=new Set(Array.from(opt.ownedShiny,Number));
    }else{
      monSet=new Set();
      for(const m of opt.mons||[]){if(!m||typeof m!=='object')continue;const sh=m.s!==undefined?!!m.s:!!m.shiny;if(!sh)continue;const id=+(m.i!=null?m.i:m.id);if(id>0)monSet.add(id)}
    }
    ownedSig=shinySetSig(monSet);
    hasOwned=true;
  }else{
    const shinyArr=opt.shiny||[];
    dexSet=new Set(Array.from(shinyArr,Number));
    monSet=dexSet;
    shinySig=shinyArrSig(Array.isArray(shinyArr)?shinyArr:[...dexSet]);
    ownedSig='legacy';
  }
  const regs=opt.regs||['kanto','johto','hoenn','sinnoh','unova','kalos'];
  const rmeta=opt.regions||{};
  const enterT=Number.isFinite(+opt.enterAt)?+opt.enterAt:Date.now();

  const seedTag=R._seedTag||'';
  const period=Number.isInteger(+opt.period)&&+opt.period>0?Math.min(19,+opt.period):0;
  const stOrd=s=>s==='miss'?0:s==='gone'?1:2;
  const frontier=Number.isInteger(opt.unlocked)?opt.unlocked:Infinity;
  const sameRate=new Map(),questKey=frontier+'|'+JSON.stringify(wildQuests)+'|';
  for(const reg of regs){
    const done=wildRegionDone(rmeta[reg],caught);
    const rate=wildRate(base,done,buff);
    if(!sameRate.has(rate))sameRate.set(rate,(opt.forecast?opt.forecast.hits(rate,period+1):predictWildShinies(R,wildN,rate,period+1))[period]||null);
    const point=sameRate.get(rate);
    const next=point&&{...point};
    let maps=[];
    if(next){
      const at0=next.time??opt.timeOf?.(next.left)??enterT;
      const buffs=opt.buffOf?opt.buffOf(at0):WBUFF;
      const localDay=wDayLocal(at0),parisDay=wDayParis(at0);
      const pp0=frontier===0?'day':at0&&opt.phaseOf?opt.phaseOf(at0):phase;
      const buffKey=buffs?(buffs.keys.join(',')+':'+(buffs.dexMult>1&&buffs.here&&buffs.here[reg]?[...buffs.here[reg]].join(','):0)):'';
      let wxKey=questKey+(opt.patternZone||'')+'|';
      const regChs=[];
      for(const C of W.ch){
        if(C.reg!==reg||C.i>frontier)continue;
        const steps=[];
        // Phase/tide gates are evaluated at chapter entry, pool at encounter.
        let gated=false;
        let loopWild=0;
        for(const [i,rr] of (C.routes||[]).entries()){
          let before=loopWild,active=wildRouteActive(rr,enterT);
          gated=gated||rr.tide||rr.day||rr.night;
          if(opt.forecast?.timed&&gated){
            const win=wildForecastEntry(C.routes,i,next.left,opt.forecast);
            active=!!win;
            if(active)before=win.min-1;
          }
          if(!active)continue;
          const wx=opt.wxOf?opt.wxOf(C.i,rr.nm,rr.indoor,at0):(rr.wxNow||null);
          wxKey+=i+':'+before+':'+(wx||'')+',';
          steps.push({rr,wx,part:i+1,before});
          loopWild+=+rr.wild||0;
        }
        wxKey+=';';regChs.push({C,steps,loopWild});
      }
      const light=!!opt.light;
      const cacheKey=seedTag?(reg+'|'+seedTag+'|'+next.at+'|'+pp0+'|'+localDay+'|'+parisDay+'|'+buffKey+'|'+shinySig+'|'+ownedSig+'|'+wxKey):'';
      const hit=cacheKey?(wildMapsCache.get(cacheKey)||(light?wildMapsCache.get('L|'+cacheKey):null)):null;
      if(hit&&hit.W===W){
        maps=hit.maps;
      }else{
        for(const {C,steps,loopWild} of regChs){
          const myth=C.myth||W.myth?.[reg]||null;
          for(const {rr,wx,part,before} of steps){
            const pool=wildPoolOf(rr,pp0,wx,reg,at0,buffs,wildQuests,W);
            const sp=pickWildAt(R,next.at,pool,myth,W.mew||3e-4);if(!sp)continue;
            wildDecorate(R,W,sp,next.at,reg,buffs,opt.patternZone);
            const formId=+(sp.stages&&sp.stages.length&&sp.stages[0].id!=null?sp.stages[0].id:sp.id);
            const shinyState=hasOwned?(monSet.has(formId)?'have':dexSet.has(formId)?'gone':'miss'):(dexSet.has(formId)?'have':'miss');
            maps.push({part,phase:pp0,wx,restriction:light||sp.myth?null:wildRestriction(rr,sp.id,pp0,wx,at0,W),nm:rr.nm,zh:light?'':(rr.zh&&!/Route\s*\d+|号道路|道路\s*\d+/i.test(rr.zh)?rr.zh:''),label:C.label,ci:C.i,id:sp.id,formId,myth:!!sp.myth,shinyState,own:shinyState==='have',share:sp.share||0,indoor:!!rr.indoor,stages:sp.stages,lv:sp.lv,wildBefore:before,wildCount:+rr.wild||0,loopWild});
          }
        }
        if(!light)maps.sort((a,b)=>(stOrd(a.shinyState)-stOrd(b.shinyState))||((b.myth|0)-(a.myth|0))||((a.share||1)-(b.share||1))||(zhCollator561?zhCollator561.compare(String(a.label),String(b.label)):String(a.label).localeCompare(String(b.label),'zh')));
        if(cacheKey){const slot=light?'L|'+cacheKey:cacheKey;if(wildMapsCache.size>=192)wildMapsCache.clear();wildMapsCache.set(slot,{W,maps})}
      }
    }
    out.push({reg,done,rate:next?.rate??rate,next,maps});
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
const STORY_REG_ZH={kanto:'关都',johto:'城都',hoenn:'丰缘',sinnoh:'神奥',unova:'合众',kalos:'卡洛斯'};
function storyTargets(data,s,live){
  const cs=data&&data.chapters;if(!Array.isArray(cs)||!cs.length)return [];
  const a=s&&s.story||null;
  const badges=a&&Array.isArray(a.badges)?a.badges:[];
  const paid=a&&Array.isArray(a.paid)?a.paid:[];
  const hasB=b=>b&&badges.includes(b);
  const st=a?storyState(s,data,live):null;
  let lastCi=-1,lastGi=-1;
  for(let ci=cs.length-1;ci>=0&&lastCi<0;ci--){
    const gs=cs[ci].gyms||[];
    for(let gi=gs.length-1;gi>=0;gi--){if(gs[gi].champion&&gs[gi].badge){lastCi=ci;lastGi=gi;break}}
  }
  const curCi=st&&!st.cleared?(st.atGym?a.chapter:Math.min(Math.max(0,+a.unlocked||0),lastCi>=0?lastCi:cs.length-1)):-1;
  const curLeader=st&&!st.cleared&&st.target?st.target.leader:null;
  const regCnt={};const out=[];
  for(let ci=0;ci<cs.length;ci++){
    const c=cs[ci],reg=c.reg||'kanto';
    regCnt[reg]=(regCnt[reg]||0)+1;
    const chNo=c.chNo||regCnt[reg];
    const regZh=c.regZh||STORY_REG_ZH[reg]||reg;
    const liveTitle=live&&live.ch&&live.ch[c.i]&&live.ch[c.i][0]||'';
    const mTitle=/「([^」]+)」/.exec(liveTitle);
    const nameZh=c.nameZh||(mTitle&&mTitle[1])||'';
    const gyms=c.gyms||[];
    for(let gi=0;gi<gyms.length;gi++){
      const g=gyms[gi];if(!g||!Array.isArray(g.team)||!g.team.length)continue;
      const key=c.i+':'+(g.leader||gi);
      const leaderZh=g.leaderZh||g.leader||'';
      const badgeZh=g.badgeZh||null;
      const titleZh=nameZh||badgeZh||leaderZh;
      let suffix=titleZh;
      if(leaderZh&&!titleZh.includes(leaderZh))suffix+=' · '+leaderZh;
      else if(g.champion&&badgeZh&&!titleZh.includes('冠军')&&!titleZh.includes(badgeZh))suffix+=' · '+badgeZh;
      const label=`${regZh} 第 ${chNo} 章 ${suffix}`;
      const passed=a?(!!(g.badge&&hasB(g.badge))||paid.includes(key)||c.i<(+a.unlocked||0)):false;
      const current=!!(st&&!st.cleared&&c.i===curCi&&(!curLeader||g.leader===curLeader));
      const isFinalChampion=(ci===lastCi&&gi===lastGi);
      const target={...g,ch:c.i,reg,league:!!c.league,key};
      out.push({key,id:key,ci:c.i,gi,reg,regZh,chNo,nameZh:titleZh,badge:g.badge||null,badgeZh,leader:g.leader,leaderZh,league:!!c.league,champion:!!g.champion,double:!!g.double,isFinalChampion,label,shortLabel:`${regZh}第${chNo}章「${titleZh}」`,cleared:passed,passed,current,unlocked:a?(c.i<=(+a.unlocked||0)):true,target});
    }
  }
  return out;
}
// Only observed changes of the wild encounter counter count toward the rate.
function wildMeter(){
  let points=[],owner='',lastTime=0;
  const reset=()=>{points=[];lastTime=0};
  function sample(s,now){
    if(!s?.seed||!Number.isInteger(s.wildN)){reset();return null}
    const id=ugOwner(s),n=s.wildN;
    let prev=points.at(-1);
    if(id!==owner||now<lastTime||prev&&(n<prev.n||now-prev.t>90000||n-prev.n>30)){
      reset();prev=null;owner=id;
    }
    lastTime=now;
    if(!prev||n!==prev.n){
      points.push({n,t:now});
      while(points.length>100||now-points[0].t>300000)points.shift();
    }
    const a=points[0],b=points.at(-1),count=b.n-a.n,span=b.t-a.t;
    if(points.length<3||count<3||span<5000)return null;
    const trend=[];
    for(let i=Math.max(1,points.length-8);i<points.length;i++){
      const t=points[i].t-points[i-1].t;
      if(t>0)trend.push(Math.round(3600000*(points[i].n-points[i-1].n)/t));
    }
    return {ms:span/count,at:b.t,n,count,owner,trend};
  }
  return {reset,sample};
}
function wildEta(p,n,now=Date.now()){
  if(!p||!Number.isInteger(n)||n<=0||!(p.ms>0)||!Number.isFinite(p.ms)||now<p.at||now-p.at>90000)return null;
  const ms=p.ms*n,end=p.at+ms;
  if(!Number.isFinite(end)||end<=now||end>8640000000000000)return null;
  const sec=Math.ceil((end-now)/1000),mins=Math.ceil(sec/60),hours=Math.floor(mins/60);
  const duration=sec<60?sec+'秒':sec<600?Math.floor(sec/60)+'分'+(sec%60?sec%60+'秒':''):mins<60?mins+'分':hours<24?hours+'小时'+(mins%60?mins%60+'分':''):Math.floor(hours/24)+'天'+hours%24+'小时';
  const bj=t=>new Date(t+28800000).toISOString(),d=bj(end);
  const clock=(d.slice(0,10)===bj(now).slice(0,10)?'':d.slice(5,10)+' ')+d.slice(11,sec<600?19:16);
  return {duration,clock,text:'约'+duration+'（'+clock+'）'};
}
// Game.bestMoveAgainst with neutral effectiveness. Keep the first tie, and
// ignore the ban list only if it disables every learned damaging move.
function careDefault(m,snap,careData){
  const {moves,bloc}=careData,row=moves?.learn?.[m.i],form=bloc?.sp?.[m.i];
  const [base,types]=form||[],lv=m.l||1;
  let best=null,score=-1,open=null,openScore=-1,enabled=false,activeCats=0,allCats=0;
  if(row&&base)for(let j=0;j<row.length;j+=2){
    if(row[j]>lv)continue;
    const mv=moves.mv[row[j+1]];
    if(!mv||mv[3]<=0)continue;
    const allowed=!m.b?.includes(mv[0]);
    if(allowed)enabled=true;
    if(mv[5])continue;
    const cat=mv[2]==='phys'?1:2;
    allCats|=cat;if(allowed)activeCats|=cat;
    const v=mv[3]*mv[4]/100*(types.includes(mv[1])?1.5:1)*base[mv[2]==='phys'?1:3];
    if(v>openScore){open=mv;openScore=v}
    if(allowed&&v>score){best=mv;score=v}
  }
  if(!enabled)best=open;
  const fallback=careData.taste?.by?.[m.i]?.up||(base?.[1]>base?.[3]?'atk':'spa');
  let plus=best?(best[2]==='phys'?'atk':'spa'):fallback;
  let minus=plus==='atk'?'spa':'atk';
  let why=best?.[6]||best?.[0]||'';
  const canon=careData.endgame565?.tastes?.[m.i];
  if(canon&&Array.isArray(canon)&&canon.length>=2){
    const otherFed=trainingOther874(m,canon[0]);
    if(otherFed&&!(m.taste?.h!==canon[0]&&m.taste?.up?.[canon[0]]>=25-1e-6)){
      plus=otherFed.k;minus=m.taste.h||(plus==='atk'?'spa':'atk');
      why=(why?why+' · ':'')+'保留已喂口味';
    }else{
      plus=canon[0];minus=canon[1];
      why=(why?why+' · ':'')+'通用参考';
    }
  }
  const cats=enabled?activeCats:allCats;
  if(m.taste?.h==='spe'&&plus!=='spe')minus='spe';
  return {plus,minus,cats,move:best?.[0],why,idle:!!moves&&!best};
}
// Check the saved direction and the set of requested switches without running a battle.
function careStatus95(m,snap,data,plan){
  const goal=careDefault(m,snap,data),t=m.taste;
  const amount=+(t?.up?.[goal.plus]||0),minus=t?.h===goal.minus;
  const flavor=!goal.idle&&t?.h!==goal.plus&&amount>0,full=flavor&&amount>=(data.taste.rules.MAX||25)-1e-6;
  const known=!!plan&&plan.id===m.i&&Array.isArray(plan.moves);
  const left=known?plan.moves.filter(x=>!x.optional&&!!m.b?.includes(x.key)===x.enable).length:null;
  const clean=known&&left===0&&(!plan.target||JSON.stringify([...new Set(m.b||[])].filter(k=>!plan.moves.some(x=>x.optional&&x.key===k)).sort())===JSON.stringify(plan.target));
  return {goal,minus,flavor,full,known,left,clean,ready:flavor&&clean};
}
function careTaste(m,snap,goal,careData,show=true){
  const type={atk:'spicy',def:'sour',spa:'dry',spd:'bitter',spe:'sweet'};
  const {plus,minus}=goal,{flavors:f,stats:s,MAX}=careData.taste.rules;
  const rainbow=+snap.items?.['mystery-candy']||0,color=+snap.items?.['taste-'+type[plus]]||0;
  const level=+(m.taste?.up?.[plus]||0),full=level>=(MAX||25)-1e-6&&m.taste?.h!==plus;
  const keep=!!goal.idle||m.taste?.h===minus||level>0&&m.taste?.h!==plus;
  const options=[];
  if(show&&!keep&&goal.cats){
    for(const k of [plus,plus==='atk'?'spa':'atk']){
      if(!(goal.cats&(k==='atk'?1:2)))continue;
      for(const h of [k==='atk'?'spa':'atk','spe']){
        if(k===plus&&h===minus)continue;
        options.push({plus:k,minus:h,have:+snap.items?.['taste-'+type[k]]||0});
      }
    }
  }
  const {first,both,preview=[]}=G.PCC.tasteRoute(m,snap.seed,careData.live?.key,plus,minus,show?3:0,keep,false,options.length?options:null)||{};
  // The first matching penalty reaches the same final pair with colour candy.
  // Spend more rainbows only if the earlier stop cannot be finished from stock.
  const exact=both?.fill!=null&&both.n<=rainbow&&both.fill<=color&&first?.fill>color;
  const route=goal.idle?null:keep?(first||{n:0,fill:full?0:G.PCC.tasteCandies(m,plus).n}):exact?both:first;
  const need=(name,n,have)=>name+' × '+n+(n>have?'（缺 '+(n-have)+'）':'');
  const pair='加'+s[plus]+'、减'+s[minus];
  let short;
  if(goal.idle)short='保留口味，暂无攻击招式';
  else if(full)short=s[plus]+'已满，保留口味';
  else if(keep)short='保留口味 · 补'+s[plus];
  else if(route)short=pair+' · '+need('彩虹糖',route.n,rainbow);
  else short=pair+' · '+(preview.length?'256 颗内未命中':'彩虹糖数量待核对');
  const tip=short+(route?.fill?' → '+need(f[plus]+'糖',route.fill,color):'');
  const detail=show?[goal.why&&'按'+goal.why,!keep&&both&&both.n!==route?.n?'两项同中在第 '+both.n+' 颗':'',goal.idle?'':'库存 彩虹糖 '+rainbow+'、'+f[plus]+'糖 '+color,saveLabel435(snap)].filter(Boolean).join(' · '):'';
  const builds=[];
  if(options.length&&route&&preview.length){
    for(const row of [{plus,minus,first,both,have:color},...options]){
      const a=row.first,b=row.both;
      const hit=b?.fill!=null&&b.n<=rainbow&&b.fill<=row.have&&a?.fill>row.have?b:a;
      if(hit?.fill==null)continue;
      const cost=need('彩虹',hit.n,rainbow)+' ＋ '+need(f[row.plus]+'糖',hit.fill,row.have);
      builds.push({plus:row.plus,minus:row.minus,n:hit.n,fill:hit.fill,label:'↑'+s[row.plus]+' ↓'+s[row.minus],cost});
    }
  }
  return {builds,short,lines:[tip],tip,detail,preview,keep,near:!!route?.n&&route.n<=2,route,first,both,rainbow,color};
}
// The planner and the game strip use the same observed samples. Never infer a
// start counter for older reservations, or show 100% before settlement.
function instruments(s,lock,now){
  const n=s?.wildN,p=s?.wildPace;
  if(!Number.isSafeInteger(n)||!s.seed)return null;
  if(lock?.seed&&lock.seed!==s.seed.since+':'+s.seed.id)lock=null;
  const fresh=p&&p.owner===ugOwner(s)&&n===p.n&&p.count>=3&&p.ms>0&&Number.isFinite(p.ms)&&now>=p.at&&now-p.at<=90000;
  const left=Number.isSafeInteger(lock?.at)?lock.at-n+1:null;
  const total=left>0&&Number.isSafeInteger(lock.startN)&&n>=lock.startN?lock.at-lock.startN+1:0;
  return {left,pct:total>0?Math.floor(100*(n-lock.startN)/total):null,
    eta:fresh&&left>0?wildEta(p,left,now):null,rate:fresh?Math.round(3600000/p.ms):null,
    seconds:fresh?(p.ms/1000).toFixed(1):null,count:fresh?Math.floor(p.count):0,
    trend:fresh&&Array.isArray(p.trend)?p.trend.slice(-8).filter(v=>Number.isFinite(v)&&v>=0):[]};
}
function instrumentHTML(d){
  if(!d)return '';
  const ring=d.pct!=null,hi=Math.max(1,...d.trend);
  const bars=d.trend.map((rate,i)=>`<i title="${rate} 只/小时" style="flex:1;max-width:8px;height:${Math.max(2,Math.round(24*rate/hi))}px;border-radius:2px;background:${i===d.trend.length-1?'#ffd889':'linear-gradient(#63f9df,#4384df)'}"></i>`).join('');
  return `<span data-pcp-gauge style="box-sizing:border-box;display:flex;align-items:center;gap:9px;flex-wrap:wrap;width:100%;padding:7px 9px;border:1px solid #436889;border-radius:13px;background:radial-gradient(ellipse at 85% 0,#243d63,transparent 80%),#0a1c33;color:#eaf7ff;font:600 12px/1.35 system-ui;font-variant-numeric:tabular-nums;text-align:left">
    ${ring?`<span role="progressbar" aria-label="预约以来的遇怪进度" aria-valuenow="${d.pct}" aria-valuemin="0" aria-valuemax="100" style="display:grid;place-items:center;width:52px;height:52px;border-radius:50%;background:radial-gradient(circle,#102640 56%,transparent 58%),conic-gradient(#65f6d8 ${d.pct}%,#324766 0);color:#92ffea;font-size:14px">${d.pct}%</span>`:''}
    <span style="flex:1 1 104px;min-width:0;overflow-wrap:anywhere"><span style="display:block;color:#abcae6">${ring?'预约进度 · ':''}野生遇怪</span>
    <b style="font-size:18px;color:#8bfcea">${d.rate??'测速中'}</b>${d.rate!=null?' 只/小时':''}
    <span style="display:block;color:#c8dcf0">${d.count?'近 '+d.count+' 只 · '+d.seconds+' 秒/只':'连续遇怪后更新'}</span></span>
    ${bars?`<span style="min-width:62px;max-width:86px;flex:1 1 62px;font-size:11px;color:#bfd8f3"><span style="display:flex;align-items:end;height:25px;gap:3px;margin-bottom:4px">${bars}</span>最近 ${d.trend.length} 段速度</span>`:''}</span>`;
}
// Inventory and collection history are distinct. Never spend a historical stone.
function form103(s,id,sh,reserved){
  return (s.mons||[]).filter(m=>+m.i===+id&&!!m.s===!!sh&&!reserved?.has(String(m.u)))
    .sort((a,b)=>Number(b.w==='box')-Number(a.w==='box')||b.r-a.r||b.l-a.l)[0]||null;
}
function stone103(s,st,sh){
  const k=sh?'s':'g',ready=s.mega?.ready?.[k];
  return ready==null?null:ready[st.k]||0;
}
function raidPriority105(s,day,zone){
  const event=s?.client640?G.PCP.megaEvent417(s.program8,day,s):null;
  const id=s?.client640?event?.slot===day?event.id||0:0:s?.program8?.day===day?Number(s.program8.mega):0;
  const stage=event?.slot===day&&!id?(event.left?.length?'先在游戏里选择首领':'本期暂无可挑战首领'):
    event?.slot===day&&!event.left.includes(id)?(s.elite?.[id]?.cx?.caught?'异色已捕获':'需先持有基础形态'):raidStage103(s,day,s?.client640?id:zone||id);
  const active=G.PCP.megaIds417.includes(id)&&!s?.lockOnly&&(!s?.story||!G.PCP.stoneCheck(null,'',s).block)&&/^(精英|普通捕获|异色捕获)/.test(stage);
  return {id,stage,active};
}
function raidStage103(s,day,zone){
  if(!day)return '等待日期同步';
  if(!tuesday494(day))return '本日未开放';
  if(s?.program8?.day!==day||!s.program8.mega||!s.elite&&!s.client640)return '等待活动与存档同步';
  const v=s.elite?.[zone];
  if(v?.cx?.caught)return '异色已捕获';
  if(!v?.mcCaught)return '普通捕获';
  return v.t>=5?'异色捕获':'精英 '+['I','II','III','IV','V'][v.t||0];
}
// Firefox can stop sequential injection between core.js and the feature
// modules. Keep their exports and the references held by the active page.
// Read-only comparison. One open card owns the worker and its results.
function tasteCompare680(fold,m,snap,plan,spawn,base,dayInfo,current){
  fold._stopTaste680?.();
  fold.querySelector('[data-taste680]')?.remove();
  if(plan.builds.length<2)return;
  const box=document.createElement('section');box.dataset.taste680='';
  box.style.cssText='font:12px/1.55 system-ui;max-height:min(32vh,240px);overflow:auto;overflow-wrap:anywhere;margin:5px 0;touch-action:pan-y';
  fold.append(box);
  function line(text,tag='div'){
    const el=document.createElement(tag);el.textContent=text;box.append(el);return el;
  }
  line('按当前等级和阶位，分别喂满后比较。','strong');
  const rows=plan.builds.map(x=>{
    const r=line(x.label+'  ·  '+x.cost);
    r.style.cssText='border-bottom:1px solid #899abb42;padding:4px 0';
    const score=document.createElement('b');score.style.cssText='display:block;color:#83dfcb';r.append(score);return score;
  });
  line('减速度 20% 可能丢先手。方块出手间隔不变。每行单独算，彩虹糖别累加。');
  const day=ugDate(),has=ids=>ids?.some(u=>String(u)===String(m.u)),teams=snap.eventTeams||{};
  const modes=[['bloc','方块'],['candy','糖厂'],['tower','对战塔'],['boss','首领'],['under','地下']];
  let active;
  const status=document.createElement('div');
  function stop(){
    const job=active;if(!job)return;
    active=null;clearTimeout(job.timer);job.worker?.terminate();job.cancel?.();
    job.button.textContent=job.text;
  }
  const onToggle=()=>{if(!fold.open&&active){stop();status.textContent='已停止试算。'}};
  fold.addEventListener('toggle',onToggle);
  fold._stopTaste680=()=>{stop();fold.removeEventListener('toggle',onToggle);fold._stopTaste680=null};
  for(const [mode,text] of modes){
    const button=line(text,'button');button.type='button';
    button.style.cssText='font:inherit;cursor:pointer;border:1px solid #879db466;color:inherit;background:#7195b41a;margin:3px 3px 3px 0;padding:6px;border-radius:6px;min-height:34px';
    button.onclick=async e=>{
      e.preventDefault();e.stopPropagation();
      const cancel=active?.button===button;stop();
      if(cancel){status.textContent='已停止试算。';return}
      rows.forEach(r=>r.textContent='');
      const job=active={button,text};button.textContent='停止';
      const valid=()=>active===job&&box.isConnected&&fold.open&&day===ugDate()&&current();
      const fail=msg=>{if(active===job){stop();status.textContent=msg}};
      status.textContent='正在试算'+text+'…';
      try{
        const cfg=await dayInfo(),file=snap.program8?.day===day?snap.program8:null;
        const theme=cfg?.candy?.day===day?cfg.candy.type:file?.candy;
        const bloc=cfg?.bloc?.day===day?cfg.bloc:file?.bloc;
        if(!valid())return fail('存档已变，请重新打开口味。');
        if((mode==='candy'||mode==='bloc')&&!has(teams[mode]))return fail('这只不在'+text+'预设队里。');
        if(mode==='candy'&&!theme||mode==='bloc'&&(!bloc?.boss||!bloc.taste))return fail('今天的'+text+'资料还没同步。');
        const check=()=>{if(!valid()){fail('已停止，请重新打开口味。');return}job.timer=setTimeout(check,800)};
        check();
        let result;
        if(mode==='candy'){
          const by=G.PCF.byUid681(snap),team=teams.candy.map(u=>by.get(String(u)));
          if(team.length!==6||team.some(x=>!x)||!G.PCF.TYPES.includes(theme)||!G.PCF.legal(team))return fail('请先核对糖厂六人队和今日属性。');
          // Use the same ordered replay as training. These are hypothetical
          // tastes, so only store trial receipts, never a picker proof.
          const trialTeams=plan.builds.map(x=>({team:team.map(a=>String(a.u)===String(m.u)?
            {...a,taste:{h:x.minus,up:{[x.plus]:25},sw:{},n:25}}:a)}));
          const control=new AbortController(),store=(G.browser||G.chrome)?.storage?.local;
          const timeout=setTimeout(()=>fail('本次试算未完成，请重试。'),60000);
          job.cancel=()=>{clearTimeout(timeout);control.abort()};
          try{
            await G.PCGraduateView.replay416({snap,day,arg:theme},null,12,{
              trialTeams,store,makeWorker:spawn,signal:control.signal,valid
            });
          }finally{clearTimeout(timeout)}
          const scores=trialTeams.map(r=>r.score.toFixed(1)+' 层 · 神奇糖果 '+Math.round(r.pay['rare-candy']*10)/10+' 颗');
          result={scores,note:'今日糖厂预设队 · 12 趟模拟均值'};
        }else{
          const w=await spawn('evtworker.js');
          if(!valid()){w.terminate();return fail('请重新打开口味。')}
          job.worker=w;
          result=await new Promise((resolve,reject)=>{
            const timeout=setTimeout(()=>reject(Error('timeout')),60000);
            job.cancel=()=>{clearTimeout(timeout);reject(Error('cancel'))};
            w.onerror=w.onmessageerror=()=>{clearTimeout(timeout);reject(Error('worker'))};
            w.onmessage=({data:r})=>{
              if(r.partial||r.t==='progress')return;
              clearTimeout(timeout);if(r.err||r.t==='fail')reject(Error('trial'));else resolve(r);
            };w.postMessage({t:'run',taste680:true,base,snap,mode,day,bloc,uid:m.u,builds:plan.builds});
          });
        }
        if(!valid())return fail('请重新打开口味。');
        if(result.scores?.length===rows.length)rows.forEach((r,i)=>r.textContent=result.scores[i]);
        status.textContent=result.note||'缺少试算资料。';stop();
      }catch(_){fail('本次试算未完成，请重试。')}
    };
  }
  status.textContent='点玩法试算，不会消耗糖果。';box.append(status);
}
const exports512={mapEvents216,ugWindow216,clientRules,pensionRequest893,tasteCompare680,berryVisible510,berryGain510,berryStart510,berryReceipt510,huntActive,wildRoamSlim,patternZone508,normalCaught508,manualHunt506,wildWorkerSnapshot,ordinaryPlan506,ordinaryRecord506,ordinaryOverlap506,wildPreflight505,wildRescue516,wildCatcher505,wildChance505,wildShakes505,wildReason505,battleTaste403,checkedTeam403,savedCandy495,ugPeak308:r=>r?.trials308?' · 样本最高到 '+r.peak+' 层 · 到达 390 层 '+r.hits390+'/'+r.trials308+' 次':'',roamTarget222,roamStep222,ugAudit218,ugBranch218,resetAt479,UG_PREP479,ugReset479,ugDayLabel483,ugDisplay535,ugPickMatches,spotForecast2111,candyStamp150,candyRecent150,fieldMeter123,panelGate123,eventArrival,programKey106,raidGuard106,raidPriority105,shinyTier105,eventOpen104,wildRestriction,form103,stone103,raidStage103,wildGemDry,wildGemChance,wildGemStats,spotChance,raidChance,autoTargets,autoPref,setAutoPref,syncAuto,shinyOwned,huntRescue,rescueReason102,wildFamily102,encounterBest,instruments,instrumentHTML,careDefault,careTaste,careStatus95,huntWish,wildForecastEntry,wildForecast,wildBookingStrip883,wildSky,wildPattern,vivGroups,ugSelection201,ugStartFloors602,ugStartPref602,ugStart,ugStartSelection602,ugGoals,ugGoal,ugAmount,ugPayout161,wildProgress,raidBattle207,wildBattleSource,wildShinyEnemy,spotWindows,wildMeter,wildEta,unlockRule,huntGate,firstEvents,firstEventPlan,wildRouteAt,huntRoutes,huntIds,huntNames,huntBerry,huntCatch,huntBlock,huntMove,huntSearch,wildRegistered,wildRegionDone,lockSnapshot,wildPriority,wildSpecialNames,setWildRareIndex,rotomRoutes,rotomActive,wildGifts,SAVE_KEY,unpack,slim,validTime435,saveLabel435,saveClock435,applyClock435,ugDate,ugRoster,ugRuleStamp736,ugOwner,ugTeamKey,ugPair,ugSelection,ugDexLimit,eventSignature,inputHash,storyState,storyTargets,readLocalSave,mkRoll,predictGem,predictSpot,predictRaid,ownCnt,wildRate,wildActivePool,wildPoolOf,setWildMeta,wildVariantKey,wildRouteActive,wildLowTide,wildRoamWeather,wildBuffCtx,setWildBuff,getWildBuff,wildBuffPool,pickWildAt,wildStages,predictWildShiny,predictWildShinies,upcomingWild,upcomingWildNodes,wildShinyIndex,wildShinyState,WILD_FILTERS,wildFilterNorm,wildFilterMatch,predictWildRegions,wildEntryWindow,wildMinEntry,wildMaxEntry,wildLockTargetSpecies,wildLockGuide,wildLockHandoff,wildLockNormalize,wildLockReconcile,wildLockQueueNormalize,wildLockQueueActive,wildQueueOrder31,wildLockQueueMerge,wildLockQueueAdd,wildLockQueueRemove,wildLockQueueClear,wildLockQueueReconcile};
if(G.PCP?.ugOwner&&G.PCP?.unpack&&G.PCP?.slim)Object.assign(G.PCP,exports512);
else G.PCP=exports512;
G.PCP.penUntil836=penUntil836;
// A comparison must leave the other helpers (including twins) in place.
// Cache only the shortlist. Recheck the team and free slots on every view.
const shinyDittos880=new WeakMap();
G.PCP.dittoCompare880=s=>{
  const x=s?.pen734;
  if(!s?.client641||!x||x.returning||s.lockOnly||s.eggEstimated165||s.eggWait165||s.eggServer||s.johtoEgg183===false)return 0;
  if(x.mult>1)return 1;
  if(!x.lay||!(x.aid.length<x.open)||!s.mons)return 0;
  let batch=shinyDittos880.get(s.mons);
  if(!batch){
    batch=s.mons.filter(m=>+m.i===132&&m.s);
    shinyDittos880.set(s.mons,batch);
  }
  let rank=-1;
  for(const m of batch){
    if(m.u==null||m.link89||m.lent||m.borrowed||String(m.u).startsWith('f:')||
       !(m.w==='box'||m.w==='pension'&&m.penLay&&x.lay.shiny)||s.team?.includes(m.u))continue;
    rank=Math.max(rank,Math.min(5,Math.max(0,Math.floor(+m.r||0))));
  }
  return rank<0?0:penBoost836.eggs[rank+Number(x.aid.some(a=>a.id===494))];
};
// Only the visible nursery needs the best Jirachi. A stable roster can
// reuse it while the game day or the wish receipt changes independently.
const wishes836=new WeakMap();
G.PCP.wish836=(s,now=Date.now())=>{
  if(!s?.client641||!s.mons||s.lockOnly)return null;
  let best=wishes836.get(s.mons);
  if(best===undefined){
    best=null;
    for(const m of s.mons)if(m.i===385&&!m.borrowed&&!m.lent&&!String(m.u).startsWith('f:')&&
      (!best||m.r>best.r||m.r===best.r&&m.s>best.s))best=m;
    wishes836.set(s.mons,best);
  }
  return best&&{rank:best.r,shiny:!!best.s,ready:!s.wishAt836||ugDate(Math.min(now,s.wishAt836))!==ugDate(now)};
};
G.PCP.penReturn749=x=>x?.dittoMove==='aid'?'异色百变怪将转到辅助位，预报已计入加成。':
  x?.dittoMove==='box'?'辅助位已满或效果冲突，异色百变怪将回电脑。':
  x?.returning?x.returning+(x.migrating?' 只原辅助待退回电脑，预报已扣除加成。':' 只超级进化宝可梦待退回电脑，预报已扣除辅助加成。'):'';
G.PCP.wxEpoch739=wxEpoch739;
// Quest gifts unlock shiny trades even without a normal dex entry. Evolved
// forms inherit the original quest when they have no separate quest record.
G.PCP.tradeQuest736=(id,S)=>!!S.adv?.gifts?.[questById.get(id===637?636:id===612?610:id)];
Object.assign(G.PCP,{colourGod422,godStamp422,isGod736,worldState736,wbDay736,worldCalendar866,worldTips866,refreshGod736,godBonus736,trainingIndex874,trainingSnapshot874,trainingOwn874,trainingOther874,trainingFull874,ugStudy874});

Object.assign(G.PCP,{wildFind842,sameSaveOwner702,loanTaste677,friendPage662,normalizePriorityFriends633,priorityGroups633,ugWallSeconds620,ugPeak611,tradePaidFee611,tradeCancelNote611,ugLendSave440,ugLendOffers440,ugLendPayout440,ugLendTotals689,raidLoan422,lendOffers472,slotMembers689,syncedEventSlots560,ugResolveSlots,lowTide555,questItems,resetBox672,quickBox693,sameMonNoXp583,itemResetRules555,itemResetRows555,itemResetPlan555,wildOrdinalInfo556});
G.PCP.casinoStone='通关卡洛斯后 · 密阿雷市游戏城推币机：每 3,300 次合资格投币排入中央展示位，推入有效奖槽后获得';
// The game tests teamMons().map(baseOf) when building the map.
const stoneTeams=new WeakMap();
// Older queue notices treated combat completion as a catch.
G.PCP.captureNotice=(n,s)=>{
  if(n?.seed&&s?.seed&&n.seed!==s.seed.since+':'+s.seed.id)return null;
  return n&&!n.checked&&/已抓到 |已遇到并结算目标异色|途中已捕获队列中更晚一期/.test(n.msg||'')
    ?{...n,kind:'result',msg:'旧版战斗已结束，捕获结果请查看狙击战报',sub:'点这里核对捕获记录'}:n;
};
G.PCP.stoneCheck=function(live,key,s){
  const r=live?.spots?.find(x=>x.gem===key),a=s?.adv||s?.story||{},m=s?.mega||{};
  const ready=a.unlocked>100||a.badges?.includes?.('Maître Kalos')||a.badges?.['Maître Kalos']||a.paidLeaders?.['100:Dianthéa']||a.paid?.includes?.('100:Dianthéa');
  const gate=ready?'':'先通关卡洛斯联盟';
  if(!r)return {block:gate};
  const waiting=!!(Object.hasOwn(m.wait||{},key)||m.spot?.key===key||a.nodes?.some(n=>n?.find?.gem===key));
  const uids=new Set((s.team||[]).map(String)),team=new Set();
  const tag=JSON.stringify(s.team),cached=stoneTeams.get(s);
  const party=s.stoneParty||s.mons||s.mz?.m;
  if(cached?.tag===tag&&cached?.mons===party&&cached)for(const id of cached.ids)team.add(id);
  else for(const mon of party||[])if(mon&&uids.has(String(mon.uid??mon.u??mon[0]))){
    const id=+(mon.id??mon.i??mon[7]?.id??mon[1]);
    team.add(({70941:94,71811:181,73081:308,73231:323,73541:354,74751:475,72821:282})[id]||id);
  }
  stoneTeams.set(s,{tag,mons:party,ids:team});
  const names=ids=>ids.map(id=>live.fz[id]||'#'+id).join('和');
  const missing=r.team.filter(id=>!team.has(id));
  const need=names(r.team)+(r.team.length>1?'必须同时上场':'必须在出战队');
  const last=m.qb?.[key],count=s.stats?.battles??s.battles;
  const left=Number.isInteger(last)&&Number.isInteger(count)&&count>=last?Math.max(0,live.spotGap-count+last):0;
  const block=waiting?'':gate|| (missing.length?'还缺'+names(missing):'');
  const node=a.nodes?.findIndex(n=>n?.find?.gem===key)??-1;
  const text=waiting?'金色问号'+(node>=0?'在第 '+(node+1)+' 格':'已生成')+'，先去捡起来':need+' · '+(block|| (left?'没出金色问号，再打 '+left+' 场后重开，别的图也算':'队伍已齐，重新进图可判定'));
  return {block,waiting,need,left,text,team,node};
};
// An optional detour between map generation rolls. Use stats.battles,
// never the number of opponents or the number of times a map was opened.
G.PCP.spotTrip=function(live,job,s,condition){
  const c=s.adv?.chapter,here=c===job.home;
  if(!here&&c!==83)return {stop:'已切换到其他章节，停止往返'};
  if(s.trainer?.id!==job.id||s.trainer?.since!==job.since)return {stop:'训练家已切换'};
  const x=G.PCP.stoneCheck(live,job.key,s);
  if(x.waiting)return here?{stay:true}:{to:job.home,msg:'金色问号已出现，回去拾取'};
  if(x.block)return {stop:x.text};
  if(job.returned!=null&&here&&job.returned===(s.mega?.q?.[job.key]||0))return {stop:'返回后未触发新判定，请核对条件'};
  if(!condition.ok)return {msg:condition.text};
  if(here)return x.left?{to:83,msg:'没出金色问号，去巨人洞窟练级'}:{stay:true};
  return x.left?{msg:'巨人洞窟练级 · 再打 '+x.left+' 场回去看金色问号'}:{to:job.home,msg:'场次已够，回去查看金色问号'};
};
const weatherRaidRoutes565={
  slowbronite:{ci:4,name:'Route 12-13',when:'rain'},
  sharpedonite:{ci:39,name:'Route 124',when:'rain'},
  glalitite:{ci:38,name:'Sommet du Mont Mémoria',when:'snow'}
};
function naturalRaidSlot565(key,slot,time){
  const cfg=weatherRaidRoutes565[key];
  if(!cfg)return false;
  return routeSky(cfg.ci,cfg.ci+'|'+cfg.name,slot,time)===cfg.when;
}
function rawRaidSlot559(key,slot,time){
  let n=0;
  while(n<16&&zoneChance('mraid:'+key+'|'+(slot-n))<0.075)n++;
  return n%2===1||naturalRaidSlot565(key,slot,time);
}
function extractRoamBuff559(x){
  if(!x||typeof x!=='object')return null;
  if(x.roamBuff559)return x.roamBuff559;
  if(x.roam?.roamBuff559)return x.roam.roamBuff559;
  const q=x.buffs?.roam??(typeof x.until==='number'?x:null);
  if(!q||!Number.isFinite(+q.until))return null;
  const side=x.linkSide??x.link?.side;
  if(q.side==='from'&&side==='to')return null;
  return q;
}
function roamBuffSlot559(roamOrSnap,slot){
  const q=extractRoamBuff559(roamOrSnap);
  if(!q)return false;
  const O=slot*3600000,end=O+3600000,at=Number.isFinite(+q.at)?+q.at:+q.until-8*3600000;
  if(at<end&&+q.until>O)return true;
  const w=q.was;
  return !!(Array.isArray(w)&&w.length===2&&+w[0]<end&&+w[1]>O);
}
function roamBuffSig559(roamOrSnap){
  const q=extractRoamBuff559(roamOrSnap);
  if(!q)return '';
  const w=Array.isArray(q.was)&&q.was.length===2?q.was[0]+':'+q.was[1]:'';
  return (q.at??'')+'|'+q.until+'|'+w;
}
function raidHour(key,time,roamOrSnap){
  const slot=Math.floor(time/3600000);
  const raw=rawRaidSlot559(key,slot,time);
  const buff=extractRoamBuff559(roamOrSnap);
  if(!buff)return raw;
  // An extension consumes the following slot. If the next scheduled raid
  // follows that extension immediately, the client skips it. Consecutive
  // alternating slots therefore depend on the parity of prior extensions.
  let extended=false;
  for(let end=raw?slot-1:slot;roamBuffSlot559(buff,end-1);end-=2){
    if((end!==slot&&rawRaidSlot559(key,end))||!rawRaidSlot559(key,end-1))break;
    extended=!extended;
  }
  return raw!==extended;
}
// Public hourly event plus rain/snow on three routes. A non-integral
// timezone can change daylight within the same UTC weather slot.
const raidPhaseKey=(key,time,s)=>roamBuffSig559(s)+(weatherRaidRoutes565[key]&&wildIsNight(time)?'|night':'');
let hour445,key445,roamSig445,active445;
G.PCP.raidHour445=function(key,time,roamOrSnap){
  const hour=Math.floor(time/3600000),sig=raidPhaseKey(key,time,roamOrSnap);
  if(hour!==hour445||key!==key445||sig!==roamSig445){
    hour445=hour;key445=key;roamSig445=sig;active445=raidHour(key,time,roamOrSnap);
  }
  return active445;
};
G.PCP.raidEnd445=function(key,time,roamOrSnap){
  const slot=Math.floor(time/3600000);
  if(!raidHour(key,time,roamOrSnap))return null;
  let h=0;
  while(h<12&&raidHour(key,(slot+h+1)*3600000,roamOrSnap))h++;
  return (slot+h+1)*3600000;
};
G.PCP.raidSpanStart565=function(key,time,roamOrSnap){
  const slot=Math.floor(time/3600000);
  if(!raidHour(key,time,roamOrSnap))return null;
  let y=slot;
  while(slot-y<12&&raidHour(key,(y-1)*3600000,roamOrSnap))y--;
  return y*3600000;
};
G.PCP.roamBuffSlot559=roamBuffSlot559;
// Same conditions for the map, the catalogue and notifications. Encounter
// weather and a stone's extra drop rule are independent constraints.
function stonePhase(t){return wildIsNight(t)?'night':'day'}
function stoneWhen(when,phase,sky){
  return !when||when===(when==='day'||when==='night'?(phase==='night'?'night':'day'):sky);
}
G.PCP.stoneWhen=stoneWhen;
function stoneMatches(when,ci,name,indoor,t,roam,table){
  if(!when)return true;
  if(indoor)return false;
  const sky=when==='day'||when==='night'?null:wildSky(ci,name,false,t,roam,table);
  return stoneWhen(when,stonePhase(t),sky);
}
G.PCP.stoneMatches=stoneMatches;
G.PCP.stoneRouteChance=function(route,t,roam,table){
  if(!route.pc)return route.p||0;
  const last=route.nodes.at(-1),phase=stonePhase(t);
  const sky=wildSky(route.ci,last.nm,last.indoor,t,roam,table)||'clear';
  return route.pc[phase+'|'+sky]||0;
};
// A calendar contains public time intervals only. Do not retain an account,
// inventory or party. Keep at most one hour per route table, even across saves.
const stoneCalendars=new WeakMap();
const stoneWeatherLabel={rain:'下雨',storm:'雷暴',sun:'大晴天',fog:'起雾',snow:'下雪',gale:'刮大风',blizzard:'暴风雪',day:'白天',night:'夜间'};
function skyInputs(s){
  const r=s?.roam;
  return [r?.megaThrough,r?.at,r?.caught,roamBuffSig559(s)];
}
G.PCP.skyInputs=skyInputs;
function skyChanges(start,end,roam){
  const H=3600000;
  const changes=new Set();
  // Phase changes follow device time. Preserve half-hour offsets, DST and
  // mid-hour roaming expiries in addition to the game's hourly weather.
  for(let t=start;t<=end;t+=H)changes.add(t);
  for(let d=0;d<=Math.ceil((end-start)/(24*H));d++){
    const date=new Date(start);date.setDate(date.getDate()+d);
    for(const h of [8,20]){
      const at=date.setHours(h,0,0,0);
      if(at>start&&at<end)changes.add(at);
    }
  }
  for(const item of Object.values(roam?.at||{})){
    const at=+item?.until;
    if(at>start&&at<end)changes.add(at);
  }
  return [...changes].sort((a,b)=>a-b);
}
const nextStoneTimes=new Map();
G.PCP.stoneTiming=function(when,ci,name,now,roam,table){
  if(!when)return {ok:true};
  const weather=when!=='day'&&when!=='night';
  if(weather&&(!name||!zoneClimates[ci]&&ci!==40))return {ok:false,known:false,next:null};
  if(stoneMatches(when,ci,name,false,now,roam,table))return {ok:true};
  const H=3600000,hour=Math.floor(now/H)*H;
  const key=JSON.stringify([when,ci,name,hour,new Date(now).getTimezoneOffset(),roam?.at,
    roam?.caught,roam?.megaThrough,roamBuffSig559(roam)]);
  const cached=nextStoneTimes.get(key);
  if(cached&&cached.table===table&&cached.from<=now&&now<cached.until)return cached.result;
  let next=null;
  const times=skyChanges(hour,hour+193*H,roam);
  for(const t of times){
    if(t<=now||t>=now+192*H)continue;
    if(stoneMatches(when,ci,name,false,t,roam,table)){next=t;break}
  }
  const result={ok:false,known:true,next};
  if(nextStoneTimes.size>=32)nextStoneTimes.delete(nextStoneTimes.keys().next().value);
  // With no result, a previously out-of-range phase change may enter the
  // eight-day horizon between two scans inside the same weather slot.
  if(next!=null)nextStoneTimes.set(key,{from:now,until:next,table,result});
  return result;
};
G.PCP.stoneCalendar=function(data,snap,now=Date.now()){
  const source=data?.route?.r,stones=data?.mega?.stones,table=data?.wx;
  if(!source||!stones?.length||!Number.isFinite(now))return null;
  const H=3600000,hour=Math.floor(now/H)*H,end=hour+168*H;
  const sig=JSON.stringify(skyInputs(snap)),tz=new Date(now).getTimezoneOffset();
  const old=stoneCalendars.get(source);
  if(old?.hour===hour&&old.stones===stones&&old.table===table&&old.sig===sig&&old.tz===tz)return old;
  const slots=[],byKey=new Map(),roam=snap?.roam;
  const times=skyChanges(hour-14*H,end,roam);
  for(const stone of stones){
    const list=[];
    for(const route of source[stone.k]||[]){
      const raid=route.kind==='raid',node=route.nodes?.at(-1);
      let when=route.when||stone.when;
      if(!raid&&!when&&route.pc){
        const phases=new Set(Object.keys(route.pc).filter(k=>route.pc[k]>0).map(k=>k.split('|')[0]));
        if(phases.size===1)when=phases.values().next().value;
      }
      if(!raid&&(!node||!when))continue;
      const wx=raid?route.whenZh||stone.weatherZh||'团体战':stoneWeatherLabel[when]||when;
      let prev;
      const add=(s,e)=>{
        if(prev&&prev.e===s){prev.e=e;return}
        prev={s,e,ch:route.ch,ci:route.ci,wx,raid,stone};
        list.push(prev);
      };
      if(raid){
        for(let i=0;i<times.length-1;i++){
          const t=times[i];
          if(raidHour(stone.k,t,snap))add(t,times[i+1]);
        }
      }else{
        for(let i=0;i<times.length-1;i++){
          const t=times[i];
          if(stoneMatches(when,route.ci,node.nm,node.indoor&&route.kind!=='wild',t,roam,table))add(t,times[i+1]);
        }
      }
    }
    const active=list.filter(x=>x.e>hour).sort((a,b)=>a.s-b.s||a.e-b.e);
    byKey.set(stone.k,active);
    slots.push(...active);
  }
  slots.sort((a,b)=>a.s-b.s||a.e-b.e);
  const result={hour,end,sig,tz,stones,table,byKey,slots};
  stoneCalendars.set(source,result);
  return result;
};
// Chapter battles advance on a win or loss. Only a win of the matching
// color can change its stone counter. Old saves may lack both counters.
G.PCP.chapterOdds441=function(raid,mega,live){
  const key=raid?.key;
  if(!key||!mega||typeof mega!=='object'||Array.isArray(mega))return null;
  const attempts=mega.r?.[key]??0,base=live.raidShiny??.1,rate=raid.gem??live.raidGem??.03;
  if(!Number.isSafeInteger(attempts)||attempts<0||attempts>Number.MAX_SAFE_INTEGER-50000||
     !Number.isFinite(rate)||rate<0||rate>1||!Number.isFinite(base)||base<0||base>1)return null;
  const owned=ownCnt(mega,key,false)>0,forced=raid.shiny||owned;
  const counters=mega.dry?.[key];
  if(counters!=null&&(typeof counters!=='object'||Array.isArray(counters)||['n','s'].some(k=>counters[k]!=null&&(!Number.isSafeInteger(counters[k])||counters[k]<0))))return null;
  const color=sh=>{
    const recorded=counters?.[sh?'s':'n'];
    const dry=recorded??(sh?Math.floor(attempts*base):attempts);
    return {dry,legacy:recorded==null&&attempts>0,rate:raidChance(rate,dry,sh,raid.gem!=null)};
  };
  return {attempts,shiny:forced?1:base,n:forced?null:color(false),s:ownCnt(mega,key,true)>0?null:color(true)};
};
G.PCP.stoneSky=function(ci,name,time,roam,table){
  if(!zoneClimates[ci]&&ci!==40)return null;
  return wildSky(ci,name,false,time,roam,table)||'clear';
};
// Raid forecasts depend on the hour, stone and optional roam buff window.
let hour472;
const next472=new Map();
G.PCP.nextMegaHour=function(key,now,roamOrSnap){
  const hour=Math.floor(now/3600000);
  if(!Number.isSafeInteger(hour)||!Number.isSafeInteger(hour+168))return null;
  if(hour!==hour472){hour472=hour;next472.clear()}
  const cKey=key+'|'+raidPhaseKey(key,now,roamOrSnap);
  if(next472.has(cKey))return next472.get(cKey);
  let result=null;
  for(let slot=hour;slot<hour+168;slot++){
    if(raidHour(key,slot===hour?now:slot*3600000,roamOrSnap)){result=slot*3600000;break}
  }
  if(next472.size>=128)next472.clear();
  next472.set(cKey,result);
  return result;
};
Object.assign(G.PCP,{roamBuffSig559,kalosMegaOpen633,rotomSlots,rotomSchedule,rotomForecast,rotomWeather,wildPhaseAt,wildShinyBuff});
// ---- 0.5.7 游戏城投注助手（100% 复刻游戏源码 Mt / is / Yo / cl 与 fixedRoll） ----
const CS_HASH_KEY=[24348,41597,15337,49222];
// Local 0.6.252 expedition sequence. This is a modelling input, not an
// instruction to change or replay the save. Cloud-issued seeds are unknown.
G.PCP.ugDice252=(seed,seq,kind)=>{
  if(!seed||seed.id==null||seed.since==null||!Number.isSafeInteger(seq)||seq<0||!['plan','fight'].includes(kind))return null;
  const r=mkRoll(CS_HASH_KEY,seed.since,seed.id);
  let [a,b,c,d]=[0,1,2,3].map(j=>Math.floor(r('away','under|'+seq+'|'+kind,j)*4294967296)|0);
  return ()=>{const n=((a+b)|0)+d|0;d=d+1|0;a=b^(b>>>9);b=c+(c<<3)|0;c=((c<<21)|(c>>>11))+n|0;return (n>>>0)/4294967296};
};
G.PCP.ugKnownSettlement252=(s,order=[])=>{
  // Modern receipts already classify duplicates. Only an old, unclassified
  // plate needs the ownership fallback, which may involve an unindexed box.
  let fallbackOwned;
  const claimed=new Set(),duplicates=new Set();
  const slots=(s?.under?.slots||[]).filter(x=>x.trip&&x.rc==null&&x.loot);
  // A partial bay order leaves the remaining slots in snapshot order.
  if(Array.isArray(order)&&order.length){
    const rank=b=>{const i=order.indexOf(b);return i<0?Infinity:i};
    slots.sort((a,b)=>rank(a.bay)-rank(b.bay));
  }
  const amounts=()=>({money:0,shards:0,candy:0,items:Object.create(null)});
  const total={...amounts(),geo:[0,0,0,0,0],plates:[],fossils:0,min:amounts(),max:amounts()};
  const rows=slots.map(x=>{
    const geo=(x.loot.geodes||[0,0,0,0,0]).map(v=>+v||0),hasPlateGeo=Array.isArray(x.loot.plateGeodes);
    if(hasPlateGeo)for(let i=0;i<5;i++)geo[i]+=+x.loot.plateGeodes[i]||0;
    const plates=[];
    if(Array.isArray(x.loot.plates))for(const pair of x.loot.plates){
      if(!Array.isArray(pair)||pair[0]==null)continue;
      const type=String(pair[0]),t=Math.max(0,Math.min(4,+(pair[1]??0)|0));
      if(claimed.has(type))duplicates.add(type);
      if(claimed.has(type)||(!hasPlateGeo&&(fallbackOwned??=ownedPlates252(s?.under?.plates,s?.mons,s?.client640)).has(type)))geo[t]++;
      else{claimed.add(type);plates.push(type)}
    }
    const fb=Number.isFinite(x.fb)&&x.fb>0&&x.fb<=.5?x.fb:0;
    const base={money:+x.loot.money||0,shards:+x.loot.shards||0,items:{...x.loot.items}};
    if(x.loot.candy&&!Object.hasOwn(base.items,'rare-candy'))base.items['rare-candy']=x.loot.candy;
    base.candy=base.items['rare-candy']||0;
    const row={bay:x.bay,reach:x.trip.reach,last:x.trip.last,complete:x.trip.complete,end:x.end,geo,plates,
      fossils:+x.loot.fossils||0,fb,base,...amounts(),min:amounts(),max:amounts()};
    // Aggregate within a bay before rounding, then add independent bay bounds.
    const add=(key,n,item=false)=>{
      const expected=n*(1+fb);
      for(const [r,t,v] of [[row,total,expected],[row.min,total.min,Math.floor(expected)],[row.max,total.max,Math.ceil(expected)]]){
        const dest=item?r.items:r,sum=item?t.items:t;
        dest[key]=v;sum[key]=(sum[key]||0)+v;
      }
    };
    for(const k of ['money','shards','candy'])add(k,base[k]);
    for(const [k,n] of Object.entries(base.items))add(k,n,true);
    for(let i=0;i<5;i++)total.geo[i]+=geo[i]||0;
    total.plates.push(...plates);total.fossils+=row.fossils;
    return row;
  });
  return {rows,total,order:rows.map(r=>r.bay),orderSensitive:duplicates.size>0,duplicatePlates:[...duplicates]};
};
// The online game reports inventory and pity counters. These figures do
// not require advance access to loot or the order of future random draws.
G.PCP.ugOdds441=function(s,opened){
  const u=s?.under;
  if(!u)return null;
  const types='fire water grass electric ice fighting poison ground flying psychic bug rock ghost dragon dark steel fairy'.split(' ');
  const labels='火 水 草 电 冰 格斗 毒 地面 飞行 超能 虫 岩石 幽灵 龙 恶 钢 妖精'.split(' ');
  const lines=['升档率　普通 10% · 罕见 6% · 稀有 3%'];
  if(!G.PCP.stoneCheck(null,'',s).block&&s.mega){
    const keys=['aerodactylite','steelixite','sablenite'];
    const flags=keys.map(k=>Number(ownCnt(s.mega,k,false)>0)+2*Number(ownCnt(s.mega,k,true)>0));
    const dry=Number.isInteger(u.stoneDry)&&u.stoneDry>=0?u.stoneDry:flags.some(Boolean)?0:
      Number.isSafeInteger(opened)&&opened>=0?opened:null;
    if(flags.every(x=>x===3))lines.push('至尊晶洞　地下超级石已收齐');
    else if(dry!==null){
      const rate=Math.round(G.PCP.ugStoneChance252(dry)*1000)/10;
      lines.push('下一颗至尊　超级石 '+rate+'%'+(dry?' · 连续 '+dry+' 颗未出':''));
    }
  }
  if(u.plateOpen&&Array.isArray(u.plateAvailable441)&&u.plateRemaining252===u.plateAvailable441.length){
    const left=u.plateAvailable441.map(t=>labels[types.indexOf(t)]).filter(Boolean);
    if(left.length===u.plateAvailable441.length)lines.push(left.length?'派遣可掉石板　'+left.join('、'):'石板　已收齐或待领取');
  }
  return lines;
};
G.PCP.ugStoneChance252=dry=>Math.min(1,.1+Math.max(0,Math.max(0,+dry||0)+2-10)*.025);
const CS_REELS=[
  'seven berry psy koki pika bar magneti berry psy koki seven pika magneti berry koki psy bar pika magneti berry'.split(' '),
  'bar psy seven koki berry magneti pika koki psy bar berry magneti seven pika koki psy berry magneti pika koki'.split(' '),
  'koki seven psy berry magneti pika bar koki psy berry magneti psy pika koki bar berry magneti psy pika koki'.split(' ')
];
const CS_LINES=[[1,1,1],[0,0,0],[2,2,2],[0,1,2],[2,1,0]];
const CS_PAY={seven:220,bar:66,pika:15,magneti:12,psy:10,koki:8,berry:6};
const CS_MULTS=[1,5,10,50,100,250];
const CS_BASE_BET=2500;
const CS_BASE_EV=2.310625;
const CS_MYS_TABLE=[
  ['exp-candy-s',19],['berry-oran',17],['berry-pecha',9],['cheri-berry',8.5],
  ['exp-candy-m',10],['pinap-berry',5],['lansat-berry',5],['berry-sitrus',5],
  ['stone',4],['golden-razz-berry',3],['nanab-berry',3],['enigma-berry',3],['rowap-berry',3],
  ['rare-candy',1],['exp-candy-xl',0.5],['starf-berry',1.5],['belue-berry',2.5]
];
const CS_GAUGE=[
  {at:25000,id:137,name:'多边兽'},
  {at:50000,id:233,name:'多边兽Ⅱ'},
  {at:100000,id:474,name:'多边兽乙型'},
  {at:150000,id:556,name:'沙铃仙人掌'},
  {at:200000,id:707,name:'钥圈儿'}
];
const CS_CYCLE446=CS_GAUGE.map((_,i)=>CS_GAUGE.slice(0,i+1).reduce((n,g)=>n+g.at,0));
// Old saves lack got. Replay only purchases between tier unlocks. Whole
// cycles have the same cost from every starting tier, so skip them in O(1).
function pachiClaimed446(c){
  if(Array.isArray(c.got))return new Set(c.got);
  const got=new Set(),paid=c.paid||0;
  if(!paid)return got;
  const cuts=[0,c.zFrom??Infinity,c.mFrom??Infinity,c.kFrom??Infinity,paid];
  let stage=0,balance=0;
  for(let i=0;i<4;i++){
    const n=i+2,spent=Math.min(paid,cuts[i+1])-cuts[i];
    if(!(spent>0))continue;
    balance+=spent;
    const cycle=CS_CYCLE446[n-1];
    if(balance>=cycle){
      for(let k=0;k<n;k++)got.add(k);
      balance%=cycle;
    }
    while(balance>=CS_GAUGE[stage].at){
      got.add(stage);
      balance-=CS_GAUGE[stage].at;
      stage=(stage+1)%n;
    }
  }
  return got;
}
function pachiGauge446(c,unlocked){
  const maxStages=(c.kFrom!=null||unlocked>=84)?5:(c.mFrom!=null||unlocked>=66)?4:(c.zFrom!=null||unlocked>=48)?3:2;
  const saved=Math.max(0,Math.floor(+c.stage||0))%maxStages;
  let stageIdx=saved,complete=false;
  if(c.got?.length||!Array.isArray(c.got)&&c.paid){
    const got=pachiClaimed446(c);
    while(got.has(stageIdx)){
      stageIdx=(stageIdx+1)%maxStages;
      if(stageIdx===saved){complete=true;stageIdx=maxStages-1;break}
    }
  }
  const target=CS_GAUGE[stageIdx];
  const gauge=complete?target.at:stageIdx===saved?Math.min(target.at,Math.max(0,Math.floor(+c.gauge||0))):0;
  const needCoins=target.at-gauge;
  return {stageIdx,maxStages,target,complete,gauge,needCoins,needBalls:Math.ceil(needCoins/5)};
}
const CS_EVO_ITEMS=['kings-rock','metal-coat','dragon-scale','prism-scale','deep-sea-tooth','deep-sea-scale'];
const CS_GEM_TIERS=[0.6,0.28,0.1,0.02];
const CS_GEM_TYPES=['normal','fire','water','grass','electric','ice','fighting','poison','ground','flying','psychic','bug','rock','ghost','dragon','dark','steel','fairy'];
const CS_TYPE_ZH=G.PCPCombatCore569?.TYPE_ZH||{normal:'一般',fire:'火',water:'水',grass:'草',electric:'电',ice:'冰',fighting:'格斗',poison:'毒',ground:'地面',flying:'飞行',psychic:'超能力',bug:'虫',rock:'岩石',ghost:'幽灵',dragon:'龙',dark:'恶',steel:'钢',fairy:'妖精'};
const CS_TIER_ZH=['普通','少见','稀有','传说'];
const CS_ITEM_ZH={
  'exp-candy-s':'经验糖果S','exp-candy-m':'经验糖果M','exp-candy-xl':'经验糖果XL','exp-candy-big':'经验糖果大',
  'rare-candy':'神奇糖果','berry-oran':'橙橙果','berry-pecha':'桃桃果','cheri-berry':'樱子果','berry-sitrus':'文柚果',
  'pinap-berry':'凰梨果','lansat-berry':'兰萨果','golden-razz-berry':'金色蔓莓果','nanab-berry':'蕉香果',
  'enigma-berry':'谜芝果','rowap-berry':'雾莲果','pomeg-berry':'榴石果','starf-berry':'星桃果','belue-berry':'靛蓝果',
  'fire-stone':'火之石','water-stone':'水之石','thunder-stone':'雷之石','leaf-stone':'叶之石','moon-stone':'月之石',
  'sun-stone':'日之石','shiny-stone':'光之石','dusk-stone':'暗之石','dawn-stone':'觉醒之石','ice-stone':'冰之石',
  'kings-rock':'王者之证','metal-coat':'金属膜','dragon-scale':'龙之鳞片','prism-scale':'美丽鳞片',
  'deep-sea-tooth':'深海之牙','deep-sea-scale':'深海之鳞'
};
function csShopStones(unlocked,entered=()=>true){
  const u=Number.isFinite(+unlocked)?+unlocked:0;
  const out=['fire-stone','water-stone','thunder-stone','leaf-stone','moon-stone'];
  if(u>=14&&entered('johto'))out.push('sun-stone');
  if(u>=48&&entered('sinnoh'))out.push('shiny-stone','dusk-stone','dawn-stone','ice-stone');
  return out;
}
function csCandyDowngrade(item,badges){
  const order=['exp-candy-s','exp-candy-m','exp-candy-xl','exp-candy-big'];
  const req=[0,3,6,8];
  let idx=order.indexOf(item);
  if(idx<0)return item;
  const b=Number.isFinite(+badges)?+badges:99;
  while(idx>0&&b<req[idx])idx--;
  return order[idx];
}
// A five-line payout depends only on the 20³ visible stop triples, never on
// the player, multiplier or sequence. Build only entries actually encountered.
let slotTable484;
function slotPacked484(R,mult,seq,stops){
  const key=`${mult}x3:${seq}`;
  const a=Math.min(19,Math.floor(R('slot',key,0)*20)),b=Math.min(19,Math.floor(R('slot',key,1)*20)),c=Math.min(19,Math.floor(R('slot',key,2)*20));
  if(stops)stops.push(a,b,c);
  const table=slotTable484??=new Uint16Array(8000),index=(a*20+b)*20+c;
  if(table[index])return table[index]-1;
  let total=0,flags=0;
  for(const rows of CS_LINES){
    const x=CS_REELS[0][(a+rows[0])%20];
    if(x!==CS_REELS[1][(b+rows[1])%20])continue;
    if(x===CS_REELS[2][(c+rows[2])%20]){
      total+=CS_PAY[x]||0;
      if(x==='seven')flags|=1;
      else if(x==='bar')flags|=2;
    }else if(x==='berry')total+=2;
    else if(x==='koki')total++;
  }
  const packed=4*total+flags;
  table[index]=packed+1;
  return packed;
}
function csSlotEval(R,mult,seq){
  const stops=[],v=slotPacked484(R,mult,seq,stops),total=v>>2;
  return {stops,total,coins:total*mult,hasSeven:!!(v&1),hasBar:!!(v&2)};
}
function csMysPick(R,seq,stones,badges){
  let x=R('mys',seq,0)*100,raw='exp-candy-s';
  for(const [k,w] of CS_MYS_TABLE){if((x-=w)<0){raw=k;break}}
  const item=raw==='stone'?(stones[Math.floor(R('mys',seq,1)*stones.length)]||'fire-stone'):csCandyDowngrade(raw,badges);
  return {seq,item,raw,name:CS_ITEM_ZH[item]||item};
}
const GEM_SHARDS559=Object.freeze([5,10,20,50]);
function ugGemShards559(tierOrKey){
  const t=typeof tierOrKey==='string'?+(tierOrKey.split(/[:.]/)[1]):+tierOrKey;
  return Number.isInteger(t)&&t>=0&&t<4?GEM_SHARDS559[t]:0;
}
function ugGemUsable559(type,tier,mons){
  const t=+tier;
  if(!CS_GEM_TYPES.includes(type)||!Number.isInteger(t)||t<0||t>3)return false;
  if(t<3||type!=='poison')return true;
  return Array.isArray(mons)&&mons.some(m=>+(m?.i??m?.id)===49307);
}
const LEGEND_PITY559=Object.freeze({FROM:250,STEP:0.001});
// The full snapshot always supplies a dictionary, including before the first throw.
// Partial views without that dictionary cannot distinguish zero from unknown.
G.PCP.legendThrows=function(s,id){
  const tries=s?.legTries;
  if(!tries||typeof tries!=='object'||Array.isArray(tries))return null;
  if(!Object.hasOwn(tries,id))return 0;
  const n=tries[id];
  return Number.isSafeInteger(n)&&n>=0?n:null;
};
function legendPity658(t){return Math.max(0,t-LEGEND_PITY559.FROM+1)*LEGEND_PITY559.STEP}
function legendRate658(t,m){return Math.min(1,Math.min(.6,3/255+legendPity658(t))*m)}
// Normal and shiny forms have separate counters. Unlike ordinary legends,
// these throws ignore berries and the rate can rise all the way to 100%.
function megaRate640(t){return Math.min(1,.01+Math.max(0,t-249)*.001)}
function megaCapture640(s,id,shiny=false){
  const e=s?.elite?.[id],c=shiny?e?.cx:e?.mc;
  const t=(shiny?s?.cxTries:s?.mcTries)?.[id]?.tries??c?.tries??(!shiny&&e?.mcTries);
  return megaOddsFromTries640(t,!!s?.client640,!!(c?.caught||(!shiny&&e?.mcCaught)));
}
function megaOddsFromTries640(t,eligible=true,caught=false){
  const tries=Number.isFinite(+t)?Math.max(0,Math.floor(+t)):0;
  const rate=megaRate640(eligible?tries:0);
  return {tries,rate,pity:Math.max(0,rate-.01),caught,eligible,mega:true};
}
function legendCatch559(tries,mult=1,opts={}){
  const raw=Math.max(0,Math.floor(+tries||0)),m=Number.isFinite(+mult)&&+mult>0?+mult:1;
  const eligible=!(opts?.wb||opts?.shiny||opts?.mcap||opts?.elite||opts?.chroma||opts?.mega||opts?.roam);
  const pity=eligible?legendPity658(raw):0;
  const rate=eligible?legendRate658(raw,m):Math.min(.6*m,(opts?.mcap?15/255:3/255)*m);
  return {tries:raw,eligible,pity,rate:Math.min(1,Math.max(0,rate))};
}
Object.assign(G.PCP,{GEM_SHARDS559,ugGemShards559,ugGemUsable559,LEGEND_PITY559,legendCatch559,megaRate640,megaCapture640,megaOddsFromTries640});
// Since 0.6.40 the serial advances on either a hit or a miss. A route
// battle can change the time of a throw without changing its four rolls.
let bossMemo736;
G.PCP.bossForecast736=function(s,{mode='legend',tries=0,mult=1,rate=.01,limit=2048}={}){
  if(!s?.client640)return null;
  const seed=s.seed||s.trainer,n=s.bossN;
  if(!seed?.id||seed.since==null||!Number.isSafeInteger(n)||n<0||!Number.isSafeInteger(n+limit)||
     !Number.isSafeInteger(limit)||limit<1||limit>4096||!Number.isSafeInteger(tries)||tries<0||
     !['legend','mega','fixed'].includes(mode)||!(rate>0&&rate<=1)||![1,1.25,1.5].includes(mult))return null;
  if(mode!=='legend')mult=1;
  const key=JSON.stringify([seed.id,seed.since,n,mode,tries,mult,rate,limit]);
  if(key===bossMemo736?.key)return bossMemo736.value;
  const roll=mkRoll(CS_HASH_KEY,seed.since,seed.id);
  const odds=(t,m)=>mode==='legend'?legendRate658(t,m):mode==='mega'?megaRate640(t):rate;
  let first=0,base=0,shakes=0;
  for(let i=1;i<=limit&&!base;i++){
    const chance=Math.pow(odds(tries+i-1,mult),.25);
    let max=0,k=0;
    for(;k<4;k++){
      const v=roll('bosscatch',n+i,k);
      if(v>=chance)break;
      if(v>max)max=v;
    }
    if(i===1)shakes=Math.min(3,k);
    if(k!==4)continue;
    if(!first)first=i;
    if(mult===1||max<Math.pow(odds(tries+i-1,1),.25))base=i;
  }
  const value=Object.freeze({first,base,shakes,limit,serial:n+1,rate:odds(tries,mult)});
  bossMemo736={key,value};return value;
};
// One forecast string for the live view and the planner. Every number
// is relative to the next actual throw, not the next battle.
G.PCP.ballHint736=function(f){
  if(!f)return '投球序号待同步';
  const hit=n=>n===1?'下一球':n?'第 '+n+' 球':f.limit+' 球内未中';
  if(f.first!==f.base)return '果效持续时预计'+hit(f.first)+'，无果时'+hit(f.base);
  return f.first?'预计'+hit(f.first)+'命中':hit(0);
};
// A daily raid can spend the same serial as a fixed 1% legendary target.
// Its own capture can happen earlier, including via its separate pity counter.
G.PCP.padCue=function(s,now=Date.now()){
  const day=s?.rst?.padDay||padRaidDay(s?.adv);
  if(!day||!s.client640||day!==ugDate(now))return null;
  const f=G.PCP.bossForecast736(s,{mode:'fixed',limit:10});
  if(!f?.first)return null;
  const target=s.bossN+f.first;
  const key='pad|'+ugOwner(s.seed?s:{seed:s.trainer})+'|'+target;
  // Draw once per target, consistently across reloads, tabs and workers.
  const threshold=5+parseInt(inputHash(key).slice(0,6),36)%6;
  return f.first<=threshold?{key,balls:f.first}:null;
};
// Only two successive throws for this opponent give us a full interval.
// Defeats and animation time are already inside that interval. Never apply
// a win-rate correction twice or carry a sample across a missed save.
G.PCP.throwPace845=function(prev,{scope,serial,tries,now}){
  if(!scope||!Number.isSafeInteger(serial)||serial<0||!Number.isSafeInteger(tries)||tries<0||!Number.isFinite(now))return null;
  const fresh=()=>({scope,serial,tries,at:now,anchor:false,spans:[],n:0,ms:0});
  if(prev?.scope!==scope||now<prev.at||now-prev.at>=30*60000)return fresh();
  if(serial===prev.serial&&tries===prev.tries)return prev;
  if(serial!==prev.serial+1||tries!==prev.tries+1)return fresh();
  const elapsed=now-prev.at;
  if(!prev.anchor||elapsed<=1500)return {...fresh(),anchor:true};
  const spans=prev.spans.slice(-7);spans.push(elapsed);
  return {scope,serial,tries,at:now,anchor:true,spans,n:spans.length,ms:spans.reduce((a,b)=>a+b,0)/spans.length};
};
G.PCP.catchTime845=function(f,{now,pace,steps,speed,until,paused=false}){
  if(!Number.isSafeInteger(f?.first)||f.first<1)return null;
  const observed=pace?.ms>0&&Number.isFinite(pace.ms);
  const factor=speed===4?2.5:speed===1?1:0;
  const period=observed?pace.ms:factor&&Number.isFinite(steps)&&steps>0?steps*2800/factor:0;
  if(paused||!period||!Number.isFinite(now))return {balls:f.first,ms:null,measured:0};
  const spent=pace?.anchor?Math.max(0,now-pace.at):0;
  // The first boosted hit is the earliest possible hit. If the berry is
  // already gone by then, the first unboosted hit is the next possible one.
  const left=n=>Math.max(0,Math.round(n*period-spent));
  const expires=f.first!==f.base&&Number.isFinite(until)&&now+left(f.first)>=until;
  const balls=expires?f.base:f.first;
  return balls?{balls,ms:left(balls),measured:observed?pace.n:0,expires}:null;
};
function csPushSkyPick(R,k,stones,mons){
  let r0=R('pushsky',k,0),kind='gem';
  if(r0<0.55)kind='gem';else if(r0<0.85)kind='stone';else kind='evo';
  if(kind==='stone'&&stones.length){
    const item=stones[Math.floor(R('pushsky',k,3)*stones.length)];
    return {k,kind:'stone',item,tier:1,name:CS_ITEM_ZH[item]||item};
  }
  if(kind==='evo'){
    const item=CS_EVO_ITEMS[Math.floor(R('pushsky',k,3)*CS_EVO_ITEMS.length)];
    return {k,kind:'evo',item,tier:1,name:CS_ITEM_ZH[item]||item};
  }
  let r1=R('pushsky',k,1),tier=0;
  for(;tier<CS_GEM_TIERS.length-1&&(r1-=CS_GEM_TIERS[tier])>=0;)tier++;
  let type=CS_GEM_TYPES[Math.floor(R('pushsky',k,2)*CS_GEM_TYPES.length)];
  if(!ugGemUsable559(type,tier,mons)){
    const usable=CS_GEM_TYPES.filter(t=>ugGemUsable559(t,tier,mons));
    if(usable.length)type=usable[Math.floor(R('pushsky',k,4)*usable.length)];
  }
  return {k,kind:'gem',item:'gem',type,tier,g:type+'.'+tier,shards:ugGemShards559(tier),name:`${CS_TIER_ZH[tier]}${CS_TYPE_ZH[type]||type}宝石`};
}
// Each multiplier has its own cursor. A legal plan consumes prefixes, never skips spins.
const CS_RESALE=Object.freeze({
  'berry-oran':500,'berry-pecha':500,'berry-sitrus':1000,'cheri-berry':1000,
  'pinap-berry':1000,'razz-berry':1000,'bluk-berry':3000,'nanab-berry':3000,
  'lansat-berry':3000,'golden-razz-berry':3000,'enigma-berry':3000,'rowap-berry':3000,
  'pomeg-berry':3000,'belue-berry':10000,'starf-berry':10000,
  ...Object.fromEntries(csShopStones(999).map(k=>[k,25000]))
});
G.PCP.farmSale160=k=>Object.hasOwn(CS_RESALE,k)?CS_RESALE[k]:CS_EVO_ITEMS.includes(k)||["oval-stone","link-cable","soothe-bell","protector","electirizer","magmarizer","reaper-cloth","razor-claw","razor-fang","sachet","whipped-dream"].includes(k)?125000:0;
// Keep only prizes and their approximate side. Ordinary coins stay in the
// game's board, never in the extension's snapshot.
function pushTable426(tb){
  let hasMega=false,table=[],items=[];
  let lC=0,mC=0,rC=0,backHighZ=0,totC=0;
  for(const group of [tb?.c,tb?.a]){
    if(!Array.isArray(group))continue;
    const onDeck=group===tb.c;
    for(const row of group){
      const id=row?.[2];
      if(onDeck&&Number.isSafeInteger(row?.[0])&&Number.isSafeInteger(row?.[1])){
        const x10=row[0],y10=row[1],z=row[3]??0;
        totC++;
        if(x10<1040)lC++;else if(x10<1680)mC++;else rC++;
        if(y10<850&&z>=1)backHighZ++;
      }
      if(typeof id!=='string'||!id.startsWith('it:'))continue;
      const [,item,g]=id.split(':');
      if(item==='mega')hasMega=true;
      if(table.length<32&&Number.isFinite(row[0]))table.push([Math.round(row[0]/10),item,g||'']);
      if(onDeck&&items.length<32&&Number.isSafeInteger(row[0])&&Number.isSafeInteger(row[1])&&
         Number.isInteger(row[3]??0)&&id.length<80)items.push([row[0]/10,row[1]/10,id,row[3]??0]);
    }
  }
  const dens582=totC>0?[lC,mC,rC,backHighZ,totC]:undefined;
  return {hasMega,table,...(Number.isFinite(tb?.t)&&tb.t>=0?{board474:{t:tb.t,items,...(dens582?{dens582}:{})}}:{})};
}
function pushName426(item,g){
  if(item==='mega'||item==='alakazite')return '胡地进化石';
  if(item==='gem'){
    const [type,tier]=String(g).split('.');
    return (CS_TIER_ZH[tier]||'')+(CS_TYPE_ZH[type]||'')+'宝石';
  }
  if(item.startsWith('gem-'))return (CS_TYPE_ZH[item.slice(4)]||'')+'宝石';
  return Object.hasOwn(CS_ITEM_ZH,item)?CS_ITEM_ZH[item]:'其他道具';
}
function pushReport426(p,session){
  const count=n=>Number.isSafeInteger(n)&&n>=0?n:0;
  const tally=(bag,name,n)=>{if(n)bag.set(name,(bag.get(name)||0)+n)};
  const format=bag=>Array.from(bag,([k,v])=>k+(v>1?' ×'+v:'')).join('、');
  const board=new Map(),received=new Map();
  for(const [x,item,g] of (p?.table||[]).slice().sort((a,b)=>a[0]-b[0])){
    tally(board,(x<91?'左':x>181?'右':'中')+' · '+pushName426(item,g),1);
  }
  for(const [key,n] of Object.entries(session?.items||{}))tally(received,pushName426(key),count(n));
  const cash=count(session?.won),paid=count(session?.paid);
  let pieces=0;
  for(const n of received.values())pieces+=n;
  return {board:format(board),received:format(received),paid,cash,net:cash-paid,pieces};
}
// VX570: Official 0.6.332 unified coin-to-money & item sell-price economy (SELL.RATE=0.25, Slots EV=2500/2.310625).
const COIN_MONEY_EV570=CS_BASE_BET/CS_BASE_EV;
const SELL_PRICE570=Object.freeze({
  'kings-rock':125000,'metal-coat':125000,'dragon-scale':125000,'prism-scale':125000,
  'deep-sea-tooth':125000,'deep-sea-scale':125000,'link-cable':125000,'soothe-bell':125000,
  'oval-stone':125000,'protector':125000,'electirizer':125000,'magmarizer':125000,'reaper-cloth':125000,
  'razor-claw':125000,'razor-fang':125000,'sachet':125000,'whipped-dream':125000,
  'fire-stone':25000,'water-stone':25000,'thunder-stone':25000,'leaf-stone':25000,'moon-stone':25000,
  'sun-stone':25000,'shiny-stone':25000,'dusk-stone':25000,'dawn-stone':25000,'ice-stone':25000,
  'exp-candy-big':24000,'exp-candy-xl':12000,'exp-candy-m':1800,'exp-candy-s':300,
  'belue-berry':10000,'starf-berry':10000,'rare-candy':5000,
  'bluk-berry':3000,'nanab-berry':3000,'golden-razz-berry':3000,'lansat-berry':3000,
  'enigma-berry':3000,'rowap-berry':3000,'pomeg-berry':3000,
  'berry-sitrus':1000,'razz-berry':1000,'pinap-berry':1000,'cheri-berry':1000,
  'berry-oran':500,'berry-pecha':500,
  'helix-fossil':10000,'dome-fossil':10000,'old-amber':10000,'root-fossil':10000,'claw-fossil':10000,
  'skull-fossil':10000,'armor-fossil':10000,'cover-fossil':10000,'plume-fossil':10000,'jaw-fossil':10000,'sail-fossil':10000
});
// Only story trades are locked. The client tests dex registration, including
// an evolved member no longer in the box, rather than "seen" or ownership.
const tradeFossils736=Object.freeze({
  'dome-fossil':[140,141],'helix-fossil':[138,139],'old-amber':[142],
  'root-fossil':[345,346],'claw-fossil':[347,348],'skull-fossil':[408,409],
  'armor-fossil':[410,411],'cover-fossil':[564,565],'plume-fossil':[566,567]
});
function pushItemEconomy570(keyOrTag,snap){
  const raw=String(keyOrTag||'');
  const id=raw.startsWith('it:')?raw.slice(3):raw;
  // Preserve official unit prices, but never budget training candy as cash.
  if(id.startsWith('exp-candy-'))return {sellMoney:0,coinEq:0,mustKeep:false,kind:'training'};
  if(id==='mega:alakazite'||id==='mega'||id==='alakazite'){
    return {sellMoney:0,coinEq:999,mustKeep:true,kind:'mega-stone'};
  }
  if(id.startsWith('gem:')){
    const dot=id.lastIndexOf('.');
    const tier=dot>0?+id.slice(dot+1):-1;
    // Only orange (legend, tier 3) and super/mega (tier 4) gems are mandatory upgrade targets.
    if(tier===4)return {sellMoney:0,coinEq:260,mustKeep:true,kind:'mega-gem'};
    if(tier===3)return {sellMoney:0,coinEq:180,mustKeep:true,kind:'orange-gem'};
    return {sellMoney:0,coinEq:tier===2?2:0.5,mustKeep:false,kind:'low-gem'};
  }
  if(snap?.client640&&Object.hasOwn(tradeFossils736,id)){
    const [base,evolved]=tradeFossils736[id];
    const registered=i=>snap.dex?.[i]||snap.dexCaught?.includes(i)||snap.dexLost?.includes(i)||snap.dexShiny?.includes(i);
    // famIds only exposes evolutions whose region is open. The base
    // registration is tested independently even in a different region.
    const open=snap.capture505?.open||snap.travelTo||[];
    if(!registered(base)&&!(evolved&&registered(evolved)&&
        (base<=151||open.includes(base<=386?'hoenn':base<=493?'sinnoh':'unova'))))
      return {sellMoney:0,coinEq:0,mustKeep:false,kind:'story-fossil'};
  }
  const sellMoney=Object.hasOwn(SELL_PRICE570,id)?SELL_PRICE570[id]:0;
  return {sellMoney,coinEq:sellMoney/COIN_MONEY_EV570,mustKeep:false,kind:sellMoney?'sellable':'other'};
}
G.PCP.COIN_MONEY_EV570=COIN_MONEY_EV570;
G.PCP.SELL_PRICE570=SELL_PRICE570;
G.PCP.pushItemEconomy570=pushItemEconomy570;
G.PCP.ugVisibleGoals570=ugVisibleGoals570;
G.PCP.pushReport426=pushReport426;
G.PCP.pushTable426=pushTable426;
// Only the re-entry settlement uses fly[].n. A normal landing is physical.
function pachiState486(c){
  const n=c.n||{},out={prizes:slotCount481(n.prizes??0),shiny:slotCount481(n.shiny??0),
    totalMid:slotCount481(n.mid??0),totalRare:slotCount481(n.items?.['rare-candy']??0)};
  if(c.fly==null)return out;
  if(!Array.isArray(c.fly)||c.fly.length>192||c.fly.length&&!Number.isSafeInteger(c.shotN)){out.invalidFly=true;return out}
  if(!c.fly.length)return out;
  let prev=0;
  const fly=[];
  for(const f of c.fly){
    if(!Number.isSafeInteger(f?.n)||f.n<=prev||f.n>c.shotN||f.f!=null&&![true,false,0,1].includes(f.f)){out.invalidFly=true;return out}
    prev=f.n;fly.push({n:f.n,free:!!f.f});
  }
  out.fly=fly;return out;
}
function csLedger(session,source){
  const count=v=>Number.isSafeInteger(v)&&v>0?v:0;
  const paid=count(session?.paid),cash=count(session?.money);
  let sales=0,candy=0,unpriced=0;
  for(const [key,num] of Object.entries(session?.items||{})){
    if(key.includes('candy'))candy+=count(num);
    else if(Object.hasOwn(CS_RESALE,key))sales+=CS_RESALE[key]*count(num);
    else unpriced+=count(num);
  }
  const balls=count(session?.balls),rare=count(session?.items?.['rare-candy']);
  // The game counts paid purchases in the denominator but includes free wins
  // in the numerator. Keep receipts visible even when attribution is unknown.
  const mixed=!!source&&!!(balls||paid||rare||cash||sales||candy||unpriced)&&
    !!(!balls||paid!==5*balls||rare>balls||source.free||source.balls||source.fly?.length||
     !Number.isSafeInteger(source.n?.balls)||source.n.balls<balls||source.n.balls!==source.shotN);
  return {paid,cash,sales,candy,unpriced,drops:Object.fromEntries(Object.entries(session?.items||{}).filter(([,n])=>count(n))),balls,rare,mixed};
}
function slotLedger486(c){
  const l=c.ledger||csLedger(null);
  return l.mixed?{...l,paid:0}:l;
}
// Deterministic windows. The game and the extension have separate local stores.
// Only numerical data is accepted from the page. Keys include the trainer and rules.
const forecast100=(()=>{
  const slot='pcp-rolls100',rev='026-public',limit=48;
  let rows,timer,dirty=false;
  const stats={slots:0,frontHits:0,portfolios:0,eggs:0,floors:0,mys:0,sky:0};
  const valid=(v,d=0)=>Number.isSafeInteger(v)||(d<4&&Array.isArray(v)&&v.length<=1024&&v.every(x=>valid(x,d+1)));
  function init(){
    if(rows)return;
    rows=new Map();
    try{
      const str=G.localStorage?.getItem(slot);
      if(str&&str.length<=160000){
        for(const [key,v,hash] of JSON.parse(str).slice(-limit)){
          if(typeof key==='string'&&valid(v)&&G.PCP.inputHash(key+JSON.stringify(v))===hash)rows.set(key,v);
        }
      }
    }catch(_){return}
  }
  function flush(){
    clearTimeout(timer);timer=null;
    if(!dirty)return;
    dirty=false;
    try{
      const out=[];let bytes=2;
      for(const [k,v] of [...rows].reverse()){
        const line=JSON.stringify([k,v,G.PCP.inputHash(k+JSON.stringify(v))]);
        if((bytes+=line.length+1)>150000)break;
        out.push(line);
      }
      G.localStorage.setItem(slot,'['+out.reverse().join(',')+']');
    }catch(_){return}
  }
  function put(key,v){
    init();rows.delete(key);rows.set(key,v);
    // A different balance or spin count makes a new short-lived budget plan.
    // Keep at most 12 of those, so they cannot evict all the reusable sequences.
    if(key.includes(':combo:')){
      const plans=[];
      for(const k of rows.keys())if(k.includes(':combo:'))plans.push(k);
      for(let i=0;i<plans.length-12;i++)rows.delete(plans[i]);
    }
    while(rows.size>limit)rows.delete(rows.keys().next().value);
    try{if(!G.localStorage)return}catch(_){return}
    dirty=true;
    if(!timer)timer=setTimeout(flush,700);
  }
  function get(key){
    init();const v=rows.get(key);
    if(v){rows.delete(key);rows.set(key,v)}
    return v;
  }
  function windowOf(key,start,count,make){
    const row=get(key),old=Array.isArray(row?.[1])?row[1]:[],delta=start-row?.[0];
    if(delta>=0&&delta+count<=old.length)return old.slice(delta,delta+count);
    const values=[];
    for(let i=0;i<count;i++){
      const j=i+delta;
      values.push(j>=0&&j<old.length?old[j]:make(start+i));
    }
    put(key,[start,values]);return values;
  }
  G.addEventListener?.('pagehide',flush);
  G.document?.addEventListener('visibilitychange',()=>{if(G.document.hidden)flush()});
  return {stats,flush,get,put,windowOf,key:(s,k)=>rev+':'+G.PCP.ugOwner(s)+':'+k};
})();
G.PCP.forecastStats100=()=>({...forecast100.stats});
G.PCP.flushForecast100=forecast100.flush;
// 0.6.251 app.242da9ca97 · only store numeric outcomes, never save data.
// Each tier advances independently. Keep the original roll for variable pools.
const rolls174=G.PCP.rewardStats174={draws:0};
const streamKey174=(s,tag)=>forecast100.key(s,'251.174:'+tag);
function stream174(s,tag,start,n,make){
  const key=streamKey174(s,tag);
  let R;
  const roll=(...args)=>{rolls174.draws++;return (R??=mkRoll(CS_HASH_KEY,s.seed.since,s.seed.id))(...args)};
  return forecast100.windowOf(key,start,n,i=>make(roll,i));
}
G.PCP.tasteRoll174=(seed,key,uid,td,draw)=>{
  const scope=forecast100.key({seed},'251:taste:'+inputHash(JSON.stringify([key,uid])));
  const saved=forecast100.get(scope);
  let row=saved&&td>=saved[0]&&td<=saved[0]+saved[1].length?saved:[td,[]];
  return function append(n,k){
    const index=td+n-row[0];
    if(index>=512){row=[td,row[1].slice(td-row[0])];return append(n,k)}
    if(index>=row[1].length){
      row[1].push([draw(n,0)*2**53,draw(n,1)*2**53]);forecast100.put(scope,row);
    }
    return row[1][index][k]/2**53;
  };
};
function regions174(s,d){
  const done=[],open=new Set(['kanto',...s.travelTo||[]]);
  for(const [name,r] of Object.entries(d.by)){
    if(s.story.unlocked>r.last||r.badge&&s.story.badges?.includes(r.badge))done.push(name);
  }
  return {done,open};
}
const counter174=x=>Number.isSafeInteger(x)&&x>=0&&x<Number.MAX_SAFE_INTEGER-100000;
function fossilScan174(s,start,need=8){
  const minNeed=Math.max(8,Number.isSafeInteger(need)&&need>0?need:8);
  const key=forecast100.key(s,'251.174:fossil');
  const saved=forecast100.get(key);
  // Sorted, sparse [start, exclusiveEnd, ordinary hits, doubled hits].
  let [lo,end,normal,boost]=saved||[start,start,[],[]];
  if(start<lo||start>end){lo=end=start;normal=[];boost=[]}
  if(!saved||end<start+minNeed||normal.at(-1)<start||(!normal.length&&end<start+Math.max(32768,minNeed))){
    const R=mkRoll(CS_HASH_KEY,s.seed.since,s.seed.id);
    normal=normal.filter(i=>i>=start);boost=boost.filter(i=>i>=start);lo=start;
    const stop=start+Math.max(32768,minNeed);
    for(;end<stop&&(end<start+minNeed||normal.length<4);end++){
      const v=R('fossil',end);rolls174.draws++;
      if(v<1/1024)boost.push(end);
      if(v<1/2048)normal.push(end);
    }
    forecast100.put(key,[lo,end,normal,boost]);
  }
  return [lo,end,normal,boost];
}
function fossilOrder174(order,startN,baseDex,baseDouble,normalSet,boostSet,d){
  // Most entries cannot receive any bonus. Keep only new registrations in
  // this order instead of cloning the entire dex for each permutation.
  const seen=new Set(),regDone=new Set(baseDouble),has=i=>baseDex.has(i)||seen.has(i);
  let cur=startN,shinies=0;
  const bays=[],shinyAt=[],shinyIds=[];
  for(const [bay,list] of order){
    const from=cur,items=[];
    let bayShinies=0;
    for(const entry of list){
      const id=entry[0],k=entry[1];
      let hit=false;
      if(boostSet?.has(cur)){
        if(normalSet.has(cur)||regDone.has(k))hit=true;
        else if(k&&k!=='johto'&&d.by[k]?.ids.every(i=>has(i)||d.forms[i]?.some(has))){
          regDone.add(k);hit=true;
        }
      }
      items.push([id,hit]);
      if(hit){bayShinies++;shinies++;shinyAt.push(cur-startN);shinyIds.push(id)}
      seen.add(id);cur++;
    }
    bays.push({bay,from,to:cur,items,shinies:bayShinies});
  }
  return {order:order.map(t=>t[0]),total:cur-startN,next:cur,shinies,shinyAt,shinyIds,bays};
}
function fossilPerms174(trips){
  if(trips.length<=1)return [trips];
  if(trips.length>4){
    const byBay=[...trips].sort((a,b)=>(+a[0]||0)-(+b[0]||0)),rev=[...trips].reverse();
    const out=[trips],seen=new Set([trips.map(t=>t[0]).join(',')]);
    for(const cand of [byBay,rev]){
      const k=cand.map(t=>t[0]).join(',');
      if(!seen.has(k)){seen.add(k);out.push(cand)}
    }
    return out;
  }
  const out=[],used=Array(trips.length).fill(false),cur=[];
  (function walk(){
    if(cur.length===trips.length){out.push(cur.slice());return}
    for(let i=0;i<trips.length;i++){
      if(used[i])continue;
      used[i]=true;cur.push(trips[i]);walk();cur.pop();used[i]=false;
    }
  })();
  return out;
}
function geodeEvents174(s,t,a){
  const tag='geode'+t;
  return stream174(s,tag+':252',a,t===4?128:32,(R,i)=>{
    let tier=t;
    while(tier<3&&R(tag,i,tier)<[.1,.06,.03][tier])tier++;
    const v=[tier,R(tag,i,9)*2**53];
    if(t===4)v.push(R(tag,i,20)*2**53,R(tag,i,21)*2**53,Number(R(tag,i,22)<.1));
    return v;
  });
}
function gemChoice745(v){return CS_GEM_TYPES.includes(v)?v:''}
// 0.6.421 appends Arceus form types in native order, even before capture.
// The original nine keep their positions. Do not mutate shared rewards data.
function supremeGems(s,top){
  if(!s?.under?.allGemTypes||!top?.length)return top;
  return [...new Set([...top,...CS_GEM_TYPES.map(k=>k+':4')])];
}
function gemKey745(s){
  if(s?.ugGoal!=='mega'||!gemChoice745(s.ugGem745))return '';
  return [s.ugGem745,s.under?.opened4,s.under?.geodes?.[4]||0,s.under?.allGemTypes?18:9].join('/');
}
// Geode types belong to the opening sequence. A different cave can only
// change how many positions we reach, never the type at a given position.
function gemTarget745(s,top){
  const type=gemChoice745(s?.ugGem745),u=s?.under;
  if(!type||ugGoal(s)!=='mega'||!u)return null;
  const own=Math.max(0,Math.floor(+u.geodes?.[4]||0));
  const out={type,own,state:'unknown',hits:[]};
  if(!top?.length||!s.client640)return out;
  top=supremeGems(s,top);
  const at=top.indexOf(type+':4');
  if(at<0){out.state='other';return out}
  if(s.eggServer||!s.seed||!counter174(u.opened4))return out;
  const rolls=geodeEvents174(s,4,u.opened4);
  for(let i=0;i<rolls.length;i++)if(Math.floor(rolls[i][1]/2**53*top.length)===at)out.hits.push(i+1);
  out.state='local';
  return out;
}
function gemOptions745(selected){
  return [['','不限属性'],...CS_GEM_TYPES.map(k=>[k,CS_TYPE_ZH[k]||k])].map(([k,name])=>
    '<option value="'+k+'"'+(k===selected?' selected':'')+'>'+name+'</option>').join('');
}
function gemNote745(s,result,nowCount){
  const goal=gemChoice745(s?.ugGem745);
  if(!goal||ugGoal(s)!=='mega')return '';
  const p=result?.gem745,name=(CS_TYPE_ZH[goal]||goal)+'系至尊宝石';
  if(p?.type!==goal)return name+' · 计算后看还差几个晶洞';
  if(p.state==='other')return name+'不在地下奖池。请查首领精英奖励或阿尔宙斯当期可选属性。';
  if(p.state!=='local')return '开洞顺序未核实，只按至尊晶洞总数排队。';
  const first=p.hits[0];
  if(!first)return '接下来 128 个至尊晶洞未见'+name+'。';
  if(first<=p.own)return name+' · 现有 '+p.own+' 个，按顺序开到第 '+first+' 个可得。';
  const gap=first-p.own;
  const before=nowCount??p.batch;
  return name+' · 库存 '+p.own+'，还差 '+gap+' 个至尊晶洞'+
    (Number.isSafeInteger(before)?'。本批预计 '+before+' 个'+(before>=gap?'，够开到目标。':before?'，还差 '+(gap-before)+' 个。':'。'):'。按开洞顺序计算。');
}
Object.assign(G.PCP,{gemKey745,gemTarget745,gemOptions745,gemNote745});
function gemRegions174(s,d,{done,open}=regions174(s,d)){
  return done.length?done:Object.keys(d.by).filter(k=>open.has(k)&&s.story.unlocked>=d.by[k].first);
}
const gemPool174=(d,regions,t)=>[...new Set(regions.flatMap(k=>d.by[k].gems[t]))];
// Opening spends one position of the original tier, irrespective of the
// expedition, the order of collections, or upgrades from a lower tier.
// Keep only the numeric picks in the existing local cache. A new region can
// change their interpretation without consuming a position.
function geodeOrder867(s,t,start,pool){
  const tag='geode'+t,hits=new Map(pool.map(k=>[k,[]])),next=[];
  const prior=forecast100.get(streamKey174(s,tag+':252'));
  let missing=hits.size,i=0;
  for(let count=32;count<=2048;count*=2){
    const rolls=stream174(s,tag+':picks867',start,count,(R,n)=>prior?.[1]?.[n-prior[0]]?.[1]??R(tag,n,9)*2**53);
    for(;i<count;i++){
      const type=pool[Math.floor(rolls[i]/2**53*pool.length)],list=hits.get(type);
      if(i<10)next.push(type);
      if(list.length<3&&list.push(i+1)===3)missing--;
      if(!missing&&i>=9)return {hits,next};
    }
  }
  return {hits,next};
}
function geodeSupply867(s,t,result,options){
  const u=s.under,now=options.now??Date.now(),day=ugDate(now),delay=options.delay||0;
  const stock=Math.max(0,+u.geodes?.[t]||0),returns=new Map(),routes=new Map();
  const dayOf=end=>end<=now?1:1+(Date.parse(ugDate(end))-Date.parse(day))/86400000;
  const add=(map,when,n)=>{if(Number.isFinite(when)&&n>0)map.set(when,(map.get(when)||0)+n)};
  const slots=(u.slots||[]).filter(r=>r?.rc==null&&r.trip&&r.loot&&Number.isFinite(r.end)&&r.end>0);
  const order=slots.slice().sort((a,b)=>a.end-b.end).map(r=>r.bay);
  const pending=G.PCP.ugKnownSettlement252({...s,under:{...u,slots}},order);
  for(const r of pending.rows)add(returns,dayOf(r.end),r.geo[t]);
  const perDay=8+Math.min(2,u.extra||0),limit=Math.max(0,perDay-(u.sent||0));
  const step=t===4?'mega':'direct';
  // The native loan picker carries a classified loot receipt. Its public
  // panel projection exposes only the two numbers, with no player fields.
  const amount=r=>r?.current535?r.fixed252?.loot?.geo?.[t]??r[step]:r?.[step];
  const valid=result?.goal===ugGoal(s)&&!result.over&&!result.budgetLimited&&
    Array.isArray(result.route)&&result.route.length>0&&result.route.length<=limit&&
    (!result.gem745||result.gem745.type===s.ugGem745)&&
    result.route.every(r=>Number.isFinite(amount(r))&&amount(r)>=0&&Number.isFinite(r.floor)&&Number.isFinite(r.start));
  const reset=valid&&ugReset479(result,u,now,delay);
  let count=0,sum=0,duration=0,peak=0;
  function sample(floor,start,seconds){
    if(!Number.isFinite(floor)||!Number.isFinite(start)||!(seconds>0))return;
    const ev=G.PCC?.ugLootEV?.(floor,start,u,true)?.['geode'+t];
    if(Number.isFinite(ev)){
      count++;sum+=ev;duration+=seconds+Math.min(60,Math.max(0,delay))*60;
      peak=Math.max(peak,Math.ceil(floor));
    }
  }
  if(reset)for(const [i,r] of result.route.entries()){
    const dep=reset.departures[i];
    if(dep.delay==null)continue;
    if(dep.today)add(routes,dayOf(now+(dep.delay+r.seconds)*1000),amount(r));
    // Future themes are unknown. Use ordinary floor rates, not a fortunate
    // (or empty) fixed drop repeated over and over for every later day.
    sample(r.floor,r.start,r.seconds);
  }
  const exhausted=u.day===day&&!limit;
  if(exhausted)for(const r of slots)if(r.start>0)sample(r.trip.last,r.from,(r.end-r.start)/1000);
  const pace=count&&duration?Math.min(perDay,(1+(u.extra||0))*86400*count/duration):0;
  const manual=Number.isFinite(options.daily)&&options.daily>0&&options.daily<=10000;
  const daily=manual?options.daily:count?sum/count*pace:0;
  const today=routes.get(1)||0,first=manual&&!reset&&!exhausted?1:2;
  const arrivals=[...new Set([...returns.keys(),...routes.keys()])].sort((a,b)=>a-b);
  function estimate(at){
    const need=Math.max(0,at-stock);
    if(!need)return {at,need,day:0,source:'stock'};
    let left=need;
    const eta=()=>daily>0?first-1+Math.max(1,Math.ceil(left/daily-1e-10)):null;
    for(const day of arrivals){
      const earlier=eta();
      if(earlier&&earlier<day)return {at,need,day:earlier,source:'daily'};
      left-=returns.get(day)||0;
      if(left<=1e-9)return {at,need,day,source:'return'};
      left-=routes.get(day)||0;
      if(left<=1e-9)return {at,need,day,source:'route'};
      if(eta()&&eta()<=day)return {at,need,day,source:'daily'};
    }
    return {at,need,day:eta(),source:daily?'daily':'unknown'};
  }
  return {estimate,info:{stock,pending:pending.total.geo[t],returnToday:returns.get(1)||0,
    today,carry:[...routes.values()].reduce((a,b)=>a+b,0)-today,daily,manual,pace,
    planned:!!reset,exhausted,perDay,sample:count,peak,first,nextAt:reset?.nextAt??resetAt479(now,day)}};
}
G.PCP.geodePlan867=(s,d,t,result,options={})=>{
  const fail=issue=>({tier:t,issue,next:[],rows:[]});
  const u=s?.under,opened=u?.['opened'+t];
  if(!s?.client640||s.localUnder689!==true||s.eggServer||s.lockOnly)
    return fail('当前版本或服务器开洞顺序未核实，暂不预测。');
  if(!u||![3,4].includes(t)||!counter174(opened)||!ugOwner(s)||
    [s.seed.id,s.seed.since].some(v=>v==null||v==='')||!Array.isArray(u.geodes)||
    (u.geodes[t]!=null&&!counter174(u.geodes[t])))
    return fail('请打开地下通道，同步当前存档的晶洞库存和开洞次数。');
  if(!d?.by||!d.top||t===3&&!Number.isFinite(s.story?.unlocked))return fail('等待地区进度和晶洞奖池。');
  const keys=t===4?supremeGems(s,d.top):gemPool174(d,gemRegions174(s,d),t);
  const pool=keys.map(k=>k.split(':')[0]);
  if(!pool.length||pool.some(k=>!gemChoice745(k)))return fail('当前地区没有可核实的这档宝石。');
  const {hits,next}=geodeOrder867(s,t,opened,pool),{estimate,info}=geodeSupply867(s,t,result,options);
  const rows=CS_GEM_TYPES.map(type=>({type,name:CS_TYPE_ZH[type],available:hits.has(type),
    stock:Math.max(0,+u.gems?.[type+':'+t]||0),hits:(hits.get(type)||[]).map(estimate)}));
  return {tier:t,opened,next,rows,...info};
};
function rewardUnderground174(s,p,d){
  const info=regions174(s,d),{done}=info,regions=gemRegions174(s,d,info);
  const pool=[0,1,2,3].map(t=>gemPool174(d,regions,t));
  pool.push(supremeGems(s,d.top));
  if(!s.client640)for(const m of s.mons)for(const gem of d.arceus[m.i]||[])if(!pool[3].includes(gem))pool[3].push(gem);
  const bits=d.stones.map(k=>Number(!!s.mega?.g?.[k])+2*Number(!!s.mega?.s?.[k]));
  const unlocked=done.includes('kalos'),missing=bits.some(x=>x!==3);
  // 0.6.313 rolls for the stone after incrementing opened[4]. Our cursor is still pre-open.
  let dry=Number.isFinite(s.under?.stoneDry)?s.under.stoneDry:bits.some(Boolean)?0:Math.max(0,+p.opened?.[4]||0);
  const currentDry=dry;
  const rows=[],stones=[];
  for(let t=4;t>=0;t--){
    const a=p.opened?.[t]??0;
    if(!counter174(a))continue;
    const events=geodeEvents174(s,t,a);
    const gems=[];let nextUpgrade=null;
    for(let j=0;j<events.length;j++){
      const [up,r,roll,stone,shiny]=events[j];let tier=up;
      while(tier>0&&!pool[tier].length)tier--;
      if(!pool[tier].length)break;
      if(tier>t&&!nextUpgrade)nextUpgrade={at:j+1,tier};
      if(j<8)gems.push(pool[tier][Math.floor(r/2**53*pool[tier].length)]);
      if(stone==null||!unlocked)continue;
      const keys=[0,1,2].filter(i=>bits[i]!==3);
      if(!keys.length)continue;
      if(roll/2**53>=G.PCP.ugStoneChance252(dry)){dry++;continue}
      dry=0;
      const id=keys[Math.floor(stone/2**53*keys.length)],sh=bits[id]===1||(!bits[id]&&!!shiny);
      bits[id]|=sh?2:1;stones.push({at:j+1,id,sh});
    }
    rows.push({tier:t,have:s.under?.geodes?.[t]||0,gems,...(t<3?{nextUpgrade}: {})});
  }
  const dex=new Set([...s.dexCaught||[],...s.dexLost||[],...s.dexShiny||[]]);
  const double=Object.keys(d.by).filter(k=>k!=='johto'&&d.by[k].ids.every(id=>dex.has(id)||d.forms[id]?.some(i=>dex.has(i))));
  const trips=(Array.isArray(p.trips)?p.trips:[]).map(t=>[t[0],Array.isArray(t[1])?t[1]:[]]);
  const totalFossils=trips.reduce((n,[,list])=>n+list.length,0);
  const scan=counter174(p.fossil)?fossilScan174(s,p.fossil,Math.max(8,totalFossils)):null;
  const nextHit=a=>{const x=a.find(i=>i>=p.fossil);return x==null?null:x-p.fossil+1};
  const fossil=scan?{normal:nextHit(scan[2]),boost:nextHit(scan[3]),end:scan[1]-p.fossil}:null;
  const normalSet=scan&&trips.length?new Set(scan[2]):null,boostSet=normalSet?new Set(scan[3]):null;
  const active=trips.map(([bay,list])=>({
    bay,
    first:fossilOrder174([[bay,list]],p.fossil,dex,double,normalSet,boostSet,d).bays[0].items
  }));
  let fossilQueue=null;
  if(fossil&&trips.length){
    const orders=fossilPerms174(trips).map(ord=>fossilOrder174(ord,p.fossil,dex,double,normalSet,boostSet,d));
    const defaultRun=orders[0];
    const owned=new Set(s.dexShiny||[]);
    for(const order of orders)order.newShinies=new Set(order.shinyIds.filter(id=>!owned.has(id))).size;
    const betterOrder=(a,b)=>{
      if(a.newShinies!==b.newShinies)return a.newShinies>b.newShinies;
      if(a.shinies!==b.shinies)return a.shinies>b.shinies;
      for(let j=0;j<a.shinyAt.length;j++)if(a.shinyAt[j]!==b.shinyAt[j])return a.shinyAt[j]<b.shinyAt[j];
      return false;
    };
    let best=defaultRun;
    for(let i=1;i<orders.length;i++)if(betterOrder(orders[i],best))best=orders[i];
    const baseSig=defaultRun.shinyIds.join(',');
    const orderSensitive=orders.length>1&&orders.some(r=>r.shinies!==defaultRun.shinies||r.shinyIds.join(',')!==baseSig||r.shinyAt.join()!==defaultRun.shinyAt.join());
    fossilQueue={start:p.fossil,total:totalFossils,next:defaultRun.next,shinies:defaultRun.shinies,steps:defaultRun.bays,best,orderSensitive,orders};
  }
  return {rows,stones,missing,unlocked,fossil,double,active,fossilQueue,dry:currentDry,chance:G.PCP.ugStoneChance252(currentDry)};
}
// Tower.openEgg. Before the no-duplicates fallback, any absent species is
// necessarily eligible. Evaluate the expensive family-cap rule only if needed.
// Candidate IDs and their family roots are fixed for a given data object.
// Inventory, trading, link side and the pending queue stay per snapshot.
const towerLists487=new WeakMap();
function towerBase487(d,done){
  let cache=towerLists487.get(d);
  if(!cache){
    const baseOf=new Map();
    for(const table of [d.forms,d.megas]){
      for(const [base,forms] of Object.entries(table||{}))for(const id of forms)baseOf.set(id,+base);
    }
    cache={baseOf,lists:new Map()};towerLists487.set(d,cache);
  }
  const {lists,baseOf}=cache;
  const key=done.join('/');
  if(lists.has(key))return lists.get(key);
  const all=[...new Set(['kanto',...done])].flatMap(k=>d.by[k].eggs).sort((a,b)=>a-b);
  const families=new Map();
  for(const id of all){
    const r=d.roots[id]||id;
    if(!families.has(r))families.set(r,[]);
    families.get(r).push(id);
  }
  const info={all,families,baseOf};
  lists.set(key,info);return info;
}
function towerHistory174(version){return version==='0.6.351'||version==='0.6.353'||clientRules(version).native354===true}
G.PCP.towerHistory174=towerHistory174;
function tower174(s,p,d,week,version){
  // openEgg consumes FIFO. Only catchUp appends earned milestones to the queue.
  const paid=p.paid?.[week]??0,record=p.best?.week===week?p.best.floor:0;
  const keys=[],seen=new Set();
  for(const x of p.eggs||[]){
    if(!/^\d{4}-\d\d-\d\d$/.test(x?.w)||!Number.isInteger(x.f))continue;
    keys.push(x);if(x.w===week)seen.add(x.f);
  }
  const queued=keys.length;
  for(const f of d.floors)if(paid<f&&!seen.has(f))keys.push({w:week,f});
  if(!keys.length)return [];
  const {done,open}=regions174(s,d);
  const {all,families,baseOf}=towerBase487(d,done);
  const root=id=>d.roots[id]||id,group=k=>!!s.towerInput?.to&&(k==='kanto2'?'johto':k||'kanto')===s.towerInput.to?1:0;
  // The historical list includes shinies no longer owned. A loan is never
  // part of the owner's snapshot. Unown forms merge only in history.
  const history=towerHistory174(version);
  if(history&&(!Array.isArray(s.dexShiny)||!Array.isArray(s.mons)))return null;
  const got=history?new Set():null,ever=history?new Set():null;
  if(history)for(const id of s.dexShiny){
    const base=baseOf.get(id)??id;
    got.add(base);ever.add(root(base));
  }
  const index=[new Map(),new Map()],baseIndex=[new Set(),new Set()],family=[new Set(),new Set()];
  const add=(id,j)=>{
    const a=index[j],base=baseOf.get(id)??id;
    a.set(id,(a.get(id)||0)+1);
    if(history)ever.add(root(base));
    const local=history&&base===201?id:base;
    baseIndex[j].add(local);family[j].add(root(local));
  };
  for(const m of s.mons)if(m?.s)add(m.i,group(m.towerRegion||m.reg));
  for(const [id,reg] of p.trades||[])add(id,group(reg));
  const home=s.towerInput?.to&&Object.keys(d.by).find(k=>s.story.chapter>=d.by[k].first&&s.story.chapter<=d.by[k].last+1);
  const side=id=>!s.towerInput?.to?0:group(open.has(d.home[id])?d.home[id]:home);
  const reached=id=>open.has(d.reg[id]);
  const overflow=(id,extra)=>{
    const counts=index[side(id)],kids=x=>d.kids[x]||[];
    let first=root(id),lost=0;
    while(!reached(first)&&kids(first).length===1)first=kids(first)[0];
    const count=x=>(counts.get(x)||0)+Number(extra&&x===id);
    function rec(x,mega=false){
      let n=Number((mega?open.has('kalos'):reached(x))||!!count(x))+Number(x===first)-count(x);
      for(const y of kids(x))n+=rec(y);
      for(const y of d.megas[x]||[])if(open.has('kalos')||count(y))n+=rec(y,true);
      if(n<0)lost-=n;return Math.max(0,n);
    }
    rec(root(id));return Math.max(0,lost-Number(!reached(first)&&!count(first)));
  };
  const fits=id=>!d.only.includes(id)&&overflow(id,false)===overflow(id,true);
  let free=[],prefer=false,retained=true,capacity=false;
  function candidates(){
    // A missing family implies an empty exact slot. Avoid traversing duplicate
    // capacity trees unless both the family and the species are already known.
    if(history){
      const missing=all.filter(id=>!ever.has(root(id)));
      if(missing.length)return missing;
      const species=all.filter(id=>!got.has(id)&&(!index[side(id)].has(id)||fits(id)));
      if(species.length)return species;
    }
    const fresh=[];
    free=[];
    for(const id of all){
      const j=side(id);
      if(baseIndex[j].has(id))continue;
      free.push(id);
      if(!family[j].has(root(id)))fresh.push(id);
    }
    prefer=fresh.length>0;
    if(prefer||free.length)return prefer?fresh:free;
    capacity=true;
    const room=all.filter(id=>!index[side(id)].has(id)||fits(id));
    if(room.length)return room;
    retained=false;
    return all.length?all:[25];
  }
  const pool=candidates();
  // Preserve the single-egg preview. For sequential collection remove the
  // selected family on its own side, then fall back to missing species.
  // After the last missing species, retention depends on a real receipt.
  let sequence=pool.slice(),familyFirst=prefer;
  const kept=new Set(),scope=forecast100.key(s,'251.174:tower:');
  let rng;
  return keys.map(({w,f},i)=>{
    const key=w+':'+f;
    const [n]=forecast100.windowOf(scope+key,0,1,()=>{
      rolls174.draws++;
      return (rng??=mkRoll(CS_HASH_KEY,s.seed.since,s.seed.id))('tower',key)*2**53;
    });
    const roll=n/2**53,id=pool[Math.floor(roll*pool.length)],at=Math.floor(roll*sequence.length);
    const chainId=sequence[at]??null,chainSize=sequence.length;
    if(i<keys.length-1&&chainId!=null){
      if(history){
        if(!retained)sequence=[];
        else{
          got.add(chainId);add(chainId,side(chainId));
          // The other families retain both priority and capacity. Refresh
          // the pool only at a priority boundary or a shared/duplicate slot.
          if(capacity||sequence.length===1||families.get(root(chainId))?.length>1){
            sequence=candidates().slice();
          }else sequence.splice(at,1);
        }
      }else if(!free.length)sequence=[];
      else{
        sequence.splice(at,1);
        if(familyFirst){
          kept.add(chainId);
          const siblings=families.get(root(chainId));
          if(siblings?.length>1)for(const sibling of siblings){
            if(sibling===chainId||side(sibling)!==side(chainId))continue;
            const pos=sequence.indexOf(sibling);
            if(pos>=0)sequence.splice(pos,1);
          }
          if(!sequence.length){sequence=free.filter(x=>!kept.has(x));familyFirst=false}
        }
      }
    }
    return {w,f,id,size:pool.length,chainId,chainSize,waiting:i<queued,catchUp:i>=queued&&f<=record};
  });
}
G.PCP.rewards174=(s,p,d,week,version)=>{
  if(!s?.seed?.id&&s?.seed?.since==null||s.eggServer||!s.story||!p||d?.version!=='0.6.252'||!d.solo)return null;
  return week?tower174(s,p,d,week,version):rewardUnderground174(s,p,d);
};
G.PCP.eggRoll105=(key,seed,start)=>{
  const k=forecast100.key({seed},'pichu:'+JSON.stringify(key));
  const prev=forecast100.get(k);
  if(prev&&prev[0]<=start&&start<=prev[1])return prev[1];
  const roll=mkRoll(key,seed.since,seed.id);
  for(let i=start;i<start+100000;i++)if(roll('egg',i,2)<.01){
    forecast100.put(k,[start,i]);return i;
  }
  return null;
};
const front105=new Map();
function csPortfolio(lanes,balance,coins,ledger,signature,tokensOnly=false){
  // Pareto frontier: discard a prefix only if another cheaper one earns at least as many tokens.
  const zero={cost:0,out:0,turns:0,prev:null,pick:null};
  function frontier(group,scale){
  let states=[zero];
  let ceiling=0;
  for(const lane of group){
    if(lane.length<2)continue;
    ceiling=Math.min(Math.floor(balance/scale),ceiling+lane.at(-1).cost/scale);
    const gain=new Float64Array(ceiling+1).fill(-1);
    const from=new Int32Array(ceiling+1),choice=new Int32Array(ceiling+1);
    for(let i=0;i<states.length;i++){
      const prev=states[i];
      for(let j=0;j<lane.length;j++){
        const pick=lane[j],idx=(prev.cost+pick.cost)/scale;
        if(idx>ceiling)break;
        const out=prev.out+pick.coinsOut;
        if(out>gain[idx]||(out===gain[idx]&&prev.turns+pick.steps<states[from[idx]].turns+lane[choice[idx]].steps)){
          gain[idx]=out;from[idx]=i;choice[idx]=j;
        }
      }
    }
    const keep=[];let max=-1;
    for(let k=0;k<=ceiling;k++)if(gain[k]>max){
      const prev=states[from[k]],pick=lane[choice[k]];
      keep.push({cost:k*scale,out:gain[k],turns:prev.turns+pick.steps,prev,pick});
      max=gain[k];
    }
    states=keep;
  }
  return states;
  }
  // Only incremental batches of five can be spent. Existing tokens never count as profit.
  const roundDown=Math.floor,remainder=coins%5;
  const batch=out=>5*roundDown((remainder+out)/5);
  const score=x=>batch(x.out)*(ledger.cash+ledger.sales)-x.cost*ledger.paid;
  // A change smaller than a base bet cannot change the affordable set. Revalue
  // the chosen prefixes against the current cash balance and token remainder.
  const findNet=!tokensOnly&&!!ledger.paid;
  const key=signature&&(tokensOnly?signature+':tokens:'+Math.floor(balance/CS_BASE_BET):signature+':'+G.PCP.inputHash(JSON.stringify([Math.floor(balance/CS_BASE_BET),coins%5,ledger.paid,ledger.cash+ledger.sales])));
  if(key){
    const saved=forecast100.get(key);
    const restore=indices=>{
      if(!Array.isArray(indices)||indices.length>6)return null;
      const picks=[];
      for(const pair of indices){
        if(!Array.isArray(pair))return null;
        const [mult,steps]=pair,p=lanes[CS_MULTS.indexOf(mult)]?.find(x=>x.steps===steps&&steps>0);
        if(!p)return null;
        picks.push(p);
      }
      const x=picks.reduce((r,p)=>({cost:r.cost+p.cost,out:r.out+p.coinsOut,turns:r.turns+p.steps}),zero);
      return x.cost<=balance?price(x,picks):null;
    };
    if(saved){
      const tokens=restore(saved[0]),net=findNet?restore(saved[1]):null;
      if(tokens&&(!findNet||net))return {ledger,net,tokens};
    }
  }
  forecast100.stats.portfolios++;
  // High multipliers only produce multiples of five. Net scores are additive across these halves.
  function reuse(group,scale){
    const max=group.reduce((n,l)=>n+(l.at(-1)?.cost||0),0);
    const cap=Math.min(Math.floor(balance/scale),Math.floor(max/scale));
    const old=front105.get(scale);
    if(old?.cap===cap&&group.every((l,i)=>l.length===old.group[i]?.length&&l.at(-1)===old.group[i].at(-1))){
      forecast100.stats.frontHits++;return old.result;
    }
    const result=frontier(group,scale);
    front105.set(scale,{group,cap,result});return result;
  }
  const low=reuse(lanes.slice(0,3),CS_BASE_BET);
  const high=reuse(lanes.slice(3),50*CS_BASE_BET);
  const best=[zero];
  if(findNet)for(let i=1;i<high.length;i++)best.push(score(high[i])>score(best[i-1])?high[i]:best[i-1]);
  const join=(a,b)=>({cost:a.cost+b.cost,out:a.out+b.out,turns:a.turns+b.turns,parts:[a,b]});
  let top=zero,tokens=zero,j=high.length-1,topValue=score(zero);
  for(const a of low){
    while(j>0&&a.cost+high[j].cost>balance)j--;
    if(findNet){
      const b=best[j],v=score(a)+score(b);
      if(v>topValue||v===topValue&&a.cost+b.cost<top.cost){top=join(a,b);topValue=score(top)}
    }
    const d=high[j];
    if(a.out+d.out>tokens.out||a.out+d.out===tokens.out&&a.cost+d.cost<tokens.cost)tokens=join(a,d);
  }
  function report(x){
    let picks=[];
    for(const end of x.parts||[x])for(let p=end;p?.pick;p=p.prev)if(p.pick.steps)picks.push(p.pick);
    return price(x,picks);
  }
  function price(x,picks){
    picks.sort((a,b)=>b.unitYield-a.unitYield);
    const spent=batch(x.out),scale=ledger.paid?spent/ledger.paid:0;
    return {cost:x.cost,out:x.out,turns:x.turns,picks,remaining:balance-x.cost,balls:spent/5,
      coinsLeft:(coins+x.out)%5,cash:ledger.paid?Math.round(scale*ledger.cash):null,
      sales:ledger.paid?Math.round(scale*ledger.sales):null,candy:ledger.paid?scale*ledger.candy:null,
      net:ledger.paid?Math.round(score(x)/ledger.paid):null};
  }
  const solved={ledger,net:findNet?report(top):null,tokens:report(tokens)};
  if(key)forecast100.put(key,[solved.tokens,solved.net].map(r=>r?.picks.map(p=>[p.mult,p.steps])||[]));
  return solved;
}
// Game 0.6.244. Only show endgame drop bands where the complete item pool is known.
const ugWeights=[[800,765,730,709.5,653,617,617],[20,20,20,20,20,20,20],[2,2,6,6,12,12,12],[30,15,5,0,0,0,0],[0,15,15,10,5,0,0],[0,0,10,15,15,15,15],[0,0,0,0,10,15,15],[3,3,1.5,1.5,0.5,0.5,0.5],[0,2,2,2,0.7,0.7,0.7],[0,0,0.25,0.75,1,1,1],[0,0.3,1.4,2.6,3,3,3],[8,8,8,4,4,2,2],[0,5,10,10,20,20,20],[0,0,0,0.75,3,4.5,4.5],[3.2,2.8,2,2,1,1,1],[0.6,2,2.8,3.2,2.8,2.8,2.8],[0,0,1,1.6,2.8,3.4,3.4],[0,0,0,0,0.9,2.4,2.4],[0,0,0,0,0,0.1,0.3],[0,0,0,2,3,4,4],[0,0.15,0.6,0.6,1.2,1.2,1.2]];
// 0.6.40. Keep the old indices so projected totals and old sealed slots
// have one shape. No berries drop. Guardians now draw gold and use their
// own weights. Only supreme geodes get a further increase at floor 250.
const ugWall640=[
  [806,774.8,743.4,720.55,673.3,636.8,636.8,636.8], [20,20,20,20,20,20,20,20],
  [2.1,2.2,6.8,6.7,13.9,13.9,13.9,13.9], [31.9,16.5,5.6,0,0,0,0,0],
  [0,16.5,16.9,11.2,5.8,0,0,0], [0,0,11.3,16.8,17.4,17.4,17.4,17.4],
  [0,0,0,0,11.6,17.4,17.4,17.4], ...ugWeights.slice(7,11).map(v=>[...v,v[6]]),
  [],[],[], ...ugWeights.slice(14,18).map(v=>[...v,v[6]]),
  [0,0,0,0,0,.1,.3,.45], ...ugWeights.slice(19).map(v=>[...v,v[6]])
];
const ugBoss640=[
  [2,3.2,4.4,3.68,6.7,6.55,6.55,6.55], [],
  [2.3,2.5,8,7.9,17,16.9,16.9,16.9], [34.9,19,6.6,0,0,0,0,0],
  [0,19,19.9,13.1,7.1,0,0,0], [0,0,13.3,19.6,21.3,21.2,21.2,21.2],
  [0,0,0,0,14.2,21.2,21.2,21.2], ...ugWall640.slice(7,14),
  [3.87,3.56,2.62,2.43,1.36,1.27,1.27,1.27], [.73,2.54,3.67,3.89,3.81,3.56,3.55,3.55],
  [0,0,1.31,1.95,3.81,4.33,4.31,4.31], [0,0,0,0,1.22,3.06,3.04,3.04],
  [0,0,0,0,0,.13,.38,.57], ...ugWall640.slice(19)
];
function ugGate640(travel,unlocked){
  if(!Array.isArray(travel))return 7;
  const has=(region,start)=>travel.includes(region)&&(unlocked==null||unlocked>=start);
  const j=has('johto',14),h=has('hoenn',31),s=has('sinnoh',48);
  return (j||s?1:0)|(j||h||s?2:0)|(s?4:0);
}
const ugPreviewMemo252=new Map(),ugPreviewPaths252=new Map(),ugWeights252Memo=new Map();let ugPreviewOwner252=null;
// Keep one table for projected rolls and expected rewards. Underground
// fossils hatch directly. Geodes, plates and shards have no shop price.
const ugMoney252=Object.freeze([150,300,450,600,800,1000,1000,1000]),ugFight252=Object.freeze([100,150,200,250,300,350,350,350]);
const ugShards252=Object.freeze([1,1,1,1,2,2,2,2]),ugGuard252=Object.freeze([1,1,1,1,2,3,3,3]);
const ugSellPrices=Object.freeze([0,0,5000,300,1800,12000,24000,25000,25000,125000,125000,5000/3,3000,10000,0,0,0,0,0,0,0]);
G.PCP.ugDropRates=Object.freeze({money:ugMoney252,fight:ugFight252,shards:ugShards252,guard:ugGuard252,sellPrices:ugSellPrices});
G.PCP.ugPricedLoot=ugPricedLoot;
function ugLootGrid252(mask,open,modern=false,mega=true){
  const key=mask+(open?8:0)+(modern?16:0)+(mega?32:0);
  if(ugWeights252Memo.has(key))return ugWeights252Memo.get(key);
  const rows=Array.from({length:modern?8:7},(_,b)=>[0,1].map(guard=>{
    const table=modern?(guard?ugBoss640:ugWall640):ugWeights;
    const indices=[],weights=[];let total=0;
    for(let i=guard&&!modern?2:0;i<(open?21:20);i++){
      if(i>=8&&i<=10&&!(mask&(1<<(i-8)))||i===18&&!mega||!table[i][b])continue;
      indices.push(i);weights.push(table[i][b]);total+=table[i][b];
    }
    return {indices,weights,total};
  }));
  ugWeights252Memo.set(key,rows);return rows;
}
G.PCP.ugLootGrid640=(opts={})=>ugLootGrid252(opts.lootMask640??7,opts.plateOpen!==false,true,opts.megaReady!==false);
function ugPreview(s,start,last,offset=0,plateRemaining){
  if(!Number.isInteger(start)||start<1||start>1000||!Number.isFinite(last)||last<start-1)return null;
  if(!s?.seed||s.under?.seqKnown252===false||!Number.isSafeInteger(s.under?.seq)||s.under.seq<0||!Number.isSafeInteger(offset)||offset<0||!Number.isSafeInteger(s.under.seq+offset))return null;
  const open=!!s.under.plateOpen;
  let knownPlates;
  if(plateRemaining!==undefined){
    if(!Number.isSafeInteger(plateRemaining)||plateRemaining<0)return null;
    knownPlates=plateRemaining;
  }else{
    knownPlates=Number.isInteger(s.under.plateRemaining252)&&s.under.plateRemaining252>=0?s.under.plateRemaining252:null;
    // Earlier waves (0..offset-1) may exhaust the remaining plate pool and shift RNG on later floors.
    if(open&&(knownPlates===null||(offset>0&&knownPlates>0)))return null;
  }
  const seq=s.under.seq+offset,owner=JSON.stringify([s.seed.since,s.seed.id]);
  if(owner!==ugPreviewOwner252){ugPreviewMemo252.clear();ugPreviewPaths252.clear();ugPreviewOwner252=owner}
  // The save records actual opened regions separately from chapter progress.
  // Region-gated item categories change the denominator of every roll.
  const modern=!!(s.under.rules640||s.client640),mega=s.under.megaReady!==false;
  const gate=s.under.lootMask640??ugGate640(s.travelTo,modern?s.story?.unlocked:null);
  const poolKey=gate+(modern?8:0)+(mega?16:0);
  const memoKey=[seq,start,Math.min(1000,Math.floor(last)),String(open),knownPlates,poolKey].join(':');
  const cached=ugPreviewMemo252.get(memoKey);
  if(cached)return {...cached,geo:cached.geo.slice(),rare:cached.rare.map(x=>x.slice()),totals252:{...cached.totals252}};
  let R;
  const mult=1.2*({50:1.05,75:1.1,100:1.15,150:1.3}[start]||1);
  const totals=[0,0,0,0,0,0,0,0,0],geo=[0,0,0,0,0],rare=[];
  const end=Math.min(1000,Math.floor(last)),key=forecast100.key(s,'ug252-r4:'+seq+':'+start+':'+Number(!!open)+':'+knownPlates+':'+poolKey);
  let remaining=knownPlates;
  const prior=ugPreviewPaths252.get(key)||forecast100.get(key),grid=ugLootGrid252(gate,open,modern,mega);
  let from=start;
  // Sparse per-floor deltas support several teams sharing one departure number.
  const events=[];
  if(Array.isArray(prior?.[1])&&Number.isSafeInteger(prior[0])){
    from=prior[0]+1;
    for(const ev of prior[1]){
      if(ev[0]>end)break;
      events.push(ev);
      for(let j=0;j<totals.length;j++)totals[j]+=ev[j+1];if(remaining!=null)remaining=Math.max(0,remaining-ev[2]);
      for(let i=1+totals.length;i<ev.length;i++){geo[ev[i]]++;if(ev[i]>=3)rare.push([ev[0],ev[i]])}
    }
  }
  for(let f=from;f<=end;f++){
    forecast100.stats.floors++;
    const event=[f,0,0,0,0,0,0,0,0,0];
    const band=modern&&f>=250?7:f>=200?6:f>=150?5:f>=100?4:f>=75?3:f>=50?2:f>=25?1:0;
    let k=0;R??=mkRoll(CS_HASH_KEY,s.seed.since,s.seed.id);const tag=seq+':'+f,roll=()=>R('under',tag,k++);
    for(let guard=0;guard<=(f%10===0?1:0);guard++){
      const guaranteed=(guard?ugGuard252:ugFight252)[band]*mult;
      event[guard?4:3]+=Math.floor(guaranteed)+(roll()<guaranteed%1?1:0);
      const {indices,weights,total}=grid[band][guard];
      for(let draw=0;draw<2;draw++){
        for(let repeat=0;repeat<(roll()<mult-1?2:1);repeat++){
          let target=roll()*total,j=0;
          while(j<indices.length-1&&(target-=weights[j])>=0)j++;
          const index=indices[j];
          if(index===0)event[3]+=ugMoney252[band]*(guard?3:1);
          if(index===1)event[4]+=ugShards252[band]*(guard?3:1);
          if(index===2)event[1]++;
          if(index>=3&&index<=6)event[5]++;
          if(index>=7&&index<=10)event[6]++;
          if(index>=11&&index<=13)event[7]++;
          if(index===19)event[8]++;
          event[9]+=ugSellPrices[index];
          if(index>=2&&index<=13||index===19)roll();
          if(index>=14&&index<=18){event.push(index-14);geo[index-14]++;if(index>=17)rare.push([f,index-14])}
          if(index===20&&(remaining==null||remaining>0)){event[2]++;if(remaining!=null)remaining--;roll();roll()}
        }
      }
    }
    for(let j=0;j<totals.length;j++)totals[j]+=event[j+1];events.push(event);
  }
  if(end>=from){const row=[end,events];if(ugPreviewPaths252.size>=64)ugPreviewPaths252.delete(ugPreviewPaths252.keys().next().value);ugPreviewPaths252.set(key,row);forecast100.put(key,row);}
  const out={seq,geo,rare,itemValue:totals[8],candy:totals[0],plateRolls:totals[1],plateOpen:open,totals252:{rare:totals[0],plate:totals[1],money:totals[2],shards:totals[3],exp:totals[4],evo:totals[5],berry:totals[6],fossil:totals[7]}};
  if(ugPreviewMemo252.size>=160)ugPreviewMemo252.delete(ugPreviewMemo252.keys().next().value);
  ugPreviewMemo252.set(memoKey,out);
  return {...out,geo:geo.slice(),rare:rare.map(x=>x.slice()),totals252:{...out.totals252}};
}
function ugPreviewChain(s,steps){
  if(!Array.isArray(steps)||!s?.under||s.under.seqKnown252===false||!Number.isSafeInteger(s.under.seq)||s.under.seq<0)return null;
  const open=!!s.under.plateOpen;
  let remaining=open?s.under.plateRemaining252:0;
  if(open&&(!Number.isInteger(remaining)||remaining<0))return null;
  const out=[];
  for(let i=0;i<steps.length;i++){
    const step=steps[i];
    if(!step||!Number.isFinite(step.start)||!Number.isFinite(step.last))return null;
    const r=ugPreview(s,step.start,step.last,i,open?remaining:undefined);
    if(!r)return null;
    if(open)remaining=Math.max(0,remaining-r.plateRolls);
    out.push(r);
  }
  return out;
}
G.PCP.ugPreview=ugPreview;
G.PCP.ugClearedFloors=ugClearedFloors;
G.PCP.ugDrops499=ugDrops499;
G.PCP.ugPreviewChain=ugPreviewChain;
// Only the revealed, ordered departures have a fixed map. The same view is
// used in the game and in the planner. Nothing here starts a new simulation.
G.PCP.ugFloors745=(()=>{
  const size=10;
  function reason(s,plan,index){
    const u=s?.under;
    if(!u||s.lockOnly||u.day!==ugDate())return '进度已变，等当前路线核对后查看';
    if(s.eggServer||s.localUnder689!==true)return '服务器或未识别版本，无法预知逐层路线';
    if(u.seqKnown252===false||!Number.isSafeInteger(u.seq)||u.seq<0||s.seed?.id==null||s.seed.since==null||!ugDexLimit(s.story))return '派遣序号或地图资料不全';
    if(!Array.isArray(plan)||!Number.isInteger(index)||index<0||index>=plan.length)return '等待确认当前派遣顺序';
    for(let i=0;i<=index;i++){
      const row=plan[i],f=row?.fixed252;
      if(!row?.b||row.wave||!u.next?.[row.bay])return '地图尚未揭晓，抽到后再看逐层路线';
      if(u.next[row.bay]!==row.b||row.team?.length!==3||f?.seq!==u.seq+i||!Number.isInteger(row.start)||
         !Number.isInteger(f?.floor)||f.floor<row.start-1||f.floor>1000)return '地图、队伍或顺序待核对';
    }
    return '';
  }
  function page(s,plan,index,action='focus',at=0){
    const why=reason(s,plan,index);
    if(why)return {why};
    const {b,start,fixed252:f}=plan[index],last=Math.min(1000,f.floor+1);
    let loot=f.loot;
    if(loot?.seq!==f.seq||!Array.isArray(loot.rare)){
      const steps=plan.slice(0,index+1).map(r=>({start:r.start,last:r.fixed252.floor}));
      loot=ugPreviewChain(s,steps)?.[index];
    }
    const rare=new Map();
    for(const [floor,tier] of loot?.rare||[]){
      if(floor<start||floor>f.floor||tier!==3&&tier!==4)continue;
      if(!rare.has(floor))rare.set(floor,[]);
      rare.get(floor).push(tier);
    }
    const focus=[...rare.keys()];
    if(!focus.length)for(let n=Math.ceil(start/10)*10;n<=last;n+=10)focus.push(n);
    const first=focus[0]||start;
    let from=action==='next'?at+size:action==='prev'?at-size:action==='first'?start:
      action==='focus'&&at?focus.find(n=>n>at)||first:first;
    from=Math.max(start,Math.min(last,from));
    const end=Math.min(from+size-1,last);
    const rows=G.PCC?.ugPlan252?.(b,ugDexLimit(s.story),start,s.seed,f.seq,end,from);
    if(!rows)return {why:'地下对手资料暂不可用'};
    return {start,from,end,last,loot:!!loot,first,focus,rare:rare.size,rows:rows.map((r,i)=>({
      ...r,floor:from+i,stop:from+i>f.floor,drops:rare.get(from+i)||[]
    }))};
  }
  const style='font:600 13px/1.4 system-ui;min-height:44px;padding:4px 8px;touch-action:manipulation;color:#e4f1ff;background:#273c61;border:1px solid #7195c6;border-radius:8px;cursor:pointer';
  const button=(action,label,attrs='')=>'<button type="button" data-ug-page745="'+action+'" style="'+style+'" '+attrs+'>'+label+'</button>';
  function entry(s,plan,index,label=''){
    const why=reason(s,plan,index);
    if(why)return '<div style="opacity:.86;font-size:12px">'+why+'</div>';
    return '<div data-ug-floor745="'+index+'" style="margin-top:5px;white-space:normal">'+label+
      button('toggle','逐层查看','aria-expanded="false"')+'<div data-ug-list745 hidden></div></div>';
  }
  function show(btn,s,plan,name,esc){
    const box=btn.closest('[data-ug-floor745]'),list=box.querySelector('[data-ug-list745]'),toggle=box.querySelector('[data-ug-page745=toggle]');
    const action=btn.dataset.ugPage745,close=action==='toggle'&&!list.hidden;
    list.hidden=close;toggle.setAttribute('aria-expanded',String(!close));toggle.textContent=close?'逐层查看':'收起逐层';
    if(close){list.replaceChildren();return}
    const p=page(s,plan,+box.dataset.ugFloor745,action==='toggle'?'focus':action,action==='toggle'?0:+list.dataset.from);
    if(p.why){list.textContent=p.why;return}
    list.dataset.from=p.from;
    const mon=(id,rank)=>'<span style="display:inline-block"><img alt="" loading="lazy" width="18" height="18" style="vertical-align:middle;image-rendering:pixelated" src="https://pokecatch-online.app/assets/pokemon/'+(+id)+'.png">'+esc(name(id))+(rank?'·'+rank+'阶':'')+'</span>';
    const lines=p.rows.map(r=>{
      const foes=[];
      for(let i=0;i<r.foes.length;i+=2)foes.push(mon(r.foes[i],r.foes[i+1]));
      if(r.camp)foes.push('营地');
      if(r.guard!=null)foes.push('守卫前营地','守卫 '+mon(r.guard,r.guardRank));
      const drops=r.drops.map(t=>t===4?'至尊晶洞':'传说晶洞').join('、');
      return '<div data-ug-layer745="'+r.floor+'" style="border-top:1px solid #93b8e638;padding:4px 0;overflow-wrap:anywhere"><b>'+r.floor+' 层</b> '+
        (r.stop?'<strong style="color:#ffbc9e">预计止步 · 不计掉落</strong>':drops?'<strong style="color:#ffdf80">'+drops+'</strong>':'')+
        '<div>'+foes.join(' → ')+'</div></div>';
    });
    list.innerHTML='<div style="margin-top:4px;background:#17253f;color:#d7e6ff;border-radius:8px;padding:6px;font:500 13px/1.6 system-ui">'+
      '<div style="display:flex;gap:4px;flex-wrap:wrap">'+(p.from>p.start?button('first','首层')+button('prev','上页'):'')+
      (p.end<p.last?button('next','下页'):'')+
      (p.focus.length>1||p.from!==p.first?button('focus',p.rare?'看掉落':'看守卫'):'')+'</div>'+
      '<div aria-live="polite">'+(+plan[+box.dataset.ugFloor745].bay+1)+' 号位 · '+p.from+'–'+p.end+' 层 · 预计到 '+p.last+' 层'+
      (!p.loot?' · 石板余量未知，无法核对掉落':!p.rare?' · 无至尊或传说晶洞':'')+'</div>'+lines.join('')+'</div>';
    // Keep the controls visible in the native card's scroll area.
    box.scrollIntoView?.({block:'nearest',inline:'nearest'});
  }
  return {entry,show,page};
})();
let eggMemo167;
function eggWindows(s){
  if(!s?.seed||(!s.seed.since&&!s.seed.id)||!Number.isSafeInteger(s.eggLaid)||s.eggLaid<0)return [];
  const mult=s.pen734?.mult||1;
  if(s.eggServer||s.eggEstimated165||s.eggWait165||s.lockOnly)return [];
  if(eggMemo167&&eggMemo167.mult===mult&&eggMemo167.start===s.eggLaid&&eggMemo167.id===s.seed.id&&eggMemo167.since===s.seed.since)
    return eggMemo167.result.slice();
  const next=[null,null,null,null];
  const remember=()=>{
    eggMemo167={mult,start:s.eggLaid,id:s.seed.id,since:s.seed.since,result:next.slice()};
    return next;
  };
  const key=forecast100.key(s,mult===1?'egg':'egg-'+mult),saved=forecast100.get(key);
  let first=s.eggLaid;
  const events=[];
  function accept(seq,tier){
    events.push([seq,tier]);
    for(let j=tier;j<4;j++)if(next[j]===null)next[j]=seq-s.eggLaid+1;
  }
  if(saved&&saved[0]<=first&&first<=saved[1]&&Array.isArray(saved[2])){
    for(const [seq,tier] of saved[2])if(seq>=first)accept(seq,tier);
    first=saved[1]+1;
  }
  if(next[0]!==null)return remember();
  const R=mkRoll(CS_HASH_KEY,s.seed.since,s.seed.id);
  let seq=first;
  for(;seq<s.eggLaid+8192&&next[0]===null;seq++){
    forecast100.stats.eggs++;
    const v=R('egg',seq);
    if(v<mult/8)accept(seq,v<mult/512?0:v<mult/256?1:v<mult/16?2:3);
  }
  if(events.length<=1024)forecast100.put(key,[s.eggLaid,seq-1,events]);
  return remember();
}
Object.assign(G.PCP,{csLedger,csPortfolio,eggWindows});
// Each of the 8000 public reel positions has equal weight. Fixed-cap mode uses public averages. Round once across the complete budget, not once per spin.
// All multipliers scale both stake and payout. For independent public
// stops, variance is proportional to the sum of the squared multipliers.
// A split is a user-selectable stake limit, not a claim about the next spin.
const lanes100=new Map();
const policies213=['optimal','split','10','50','100','fast'];
const policyKey213=s=>'pcp-casino-policy216-'+G.PCP.ugOwner(s);
function slotPolicy213(s){
  try{const v=G.localStorage?.getItem(policyKey213(s));if(policies213.includes(v))return v}catch(_){return policies213[0]}
  return 'optimal';
}
G.PCP.slotPolicy213=slotPolicy213;
G.PCP.setSlotPolicy213=(s,v)=>{
  if(!policies213.includes(v))return false;
  try{G.localStorage.setItem(policyKey213(s),v);return slotPolicy213(s)===v}catch(_){return false}
};
// Cache only the optimal NUMBER of units, never the user's ledger, strategy,
// picks, counters or account. Rebuild every plan with current inputs.
let netUnits213;
function slotBudget210(budget,coins,ledger,length,policy){
  const units=Math.min(Math.floor(budget/CS_BASE_BET),416*length);
  const estimate=u=>Math.round(18485*u/8000);
  const ballSpend=u=>5*Math.floor((coins%5+estimate(u))/5);
  const score=u=>ballSpend(u)*(ledger.sales+ledger.cash)-u*CS_BASE_BET*ledger.paid;
  function plan(u){
    const cap=policy==='fast'?250:policy==='split'?Math.max(1,Math.min(100,Math.floor(u/10))):+policy;
    const picks=[];let left=u,turns=0;
    for(let i=CS_MULTS.length-1;i>=0&&left;i--){
      const mult=CS_MULTS[i];
      if(mult>cap)continue;
      // No per-multiplier horizon for a public EV. Keep the original total
      // batch limit, and the previous breakdown for users choosing speed.
      const steps=policy==='fast'?Math.min(length,Math.floor(left/mult)):Math.floor(left/mult);
      if(!steps)continue;
      const cost=steps*mult*CS_BASE_BET,coinsOut=estimate(left)-estimate(left-steps*mult);
      picks.push({mult,steps,cost,coinsOut,unitYield:CS_BASE_EV,costPerCoin:CS_BASE_BET/CS_BASE_EV});
      left-=steps*mult;turns+=steps;
    }
    const cost=u*CS_BASE_BET,out=estimate(u),spent=ballSpend(u),scale=spent/ledger.paid;
    return {policy,picks,cost,turns,out,remaining:budget-cost,balls:spent/5,coinsLeft:(coins+out)%5,
      cash:ledger.paid?Math.round(scale*ledger.cash):null,sales:ledger.paid?Math.round(scale*ledger.sales):null,
      candy:ledger.paid?scale*ledger.candy:null,net:ledger.paid?Math.round(score(u)/ledger.paid):null};
  }
  // At +8000 units exactly 18485 coins are added (a multiple of five).
  // Scores per residue are linear, so only the better endpoint is needed.
  let best=0;
  const prev=netUnits213,rem=coins%5,total=ledger.sales+ledger.cash;
  if(ledger.paid&&prev&&prev.units===units&&prev.rem===rem&&prev.total===total&&prev.paid===ledger.paid){
    best=prev.best;
  }else if(ledger.paid){
    // Net value is linear apart from rounding to a five-coin ball.
    // Across two quantities that rounding can change the gap by < 5 coins.
    // Beyond this distance even the most favourable rounding loses to the
    // endpoint. Near break-even retain the complete residue scan.
    const slope=score(8000),gross=ledger.sales+ledger.cash;
    const bound=slope&&gross>=0&&Number.isSafeInteger(slope)&&Number.isSafeInteger(gross*40000)
      ?Math.min(7999,Math.ceil(40000*gross/Math.abs(slope))+1):7999;
    const start=slope>0?Math.max(0,units-bound):0,end=slope>0?units:Math.min(units,bound);
    let bestScore=score(0);
    for(let i=start;i<=end;i++){
      const value=score(i);
      if(value>bestScore){best=i;bestScore=value}
    }
    netUnits213={units,rem,total,paid:ledger.paid,best};
  }
  return {ledger,tokens:plan(units),net:ledger.paid?plan(best):null};
}
function casinoAnalyze(snap,opts={}){
  if(!snap||!snap.seed||(!snap.seed.since&&!snap.seed.id))return null;
  const c=snap.casino||{};
  const sq=c.sq||{};
  const money=Number.isFinite(snap.money)?Math.max(0,Math.floor(snap.money)):0;
  const budget=Math.max(0,money-Math.max(0,Math.ceil(+opts.reserve||0)));
  const coins=Number.isFinite(+c.coins)?Math.max(0,Math.floor(+c.coins)):0;
  const unlocked=snap.story?.unlocked??0;
  const lookahead=Math.max(40,Math.min(400,opts.lookahead||200));
  const wantSlots=!opts.tab||opts.tab==='slots',length=Math.ceil(lookahead);
  const policy=wantSlots?(policies213.includes(opts.policy)?opts.policy:slotPolicy213(snap)):null;
  let streams=[],portfolio=null;
  if(policy==='optimal'){
    const R=mkRoll(CS_HASH_KEY,snap.seed.since,snap.seed.id),lanes=[],scope=forecast100.key(snap,'casino');
  if(wantSlots)for(const mult of CS_MULTS){
    const key=mult+'x3',start=Math.max(0,Math.floor(+sq[key]||0));
    const depth=opts.compact?Math.min(length,Math.floor(budget/(mult*CS_BASE_BET))):length;
    const stamp=scope+':'+start+':'+depth;
    let block=lanes100.get(mult);
    if(block?.stamp!==stamp){
      const lane=[{cost:0,coinsOut:0,steps:0}];
      let cumBase=0,nextSeven=null,nextBar=null,bestAll=null;
      const packed=forecast100.windowOf(scope+':'+mult,start,depth,seq=>{
        forecast100.stats.slots++;
        return slotPacked484(R,mult,seq);
      });
      for(let i=0;i<depth;i++){
        const v=packed[i],total=v>>2;
        if(i>0&&v===0)continue;
        const ev={total,coins:total*mult,hasSeven:v&1,hasBar:v&2};
        cumBase+=ev.total;
        const steps=i+1;
        if(!nextSeven&&ev.hasSeven)nextSeven={steps,seq:start+i,total:ev.total,coins:ev.coins,cumCoins:cumBase*mult,cost:steps*mult*CS_BASE_BET};
        if(!nextBar&&ev.hasBar)nextBar={steps,seq:start+i,total:ev.total,coins:ev.coins,cumCoins:cumBase*mult,cost:steps*mult*CS_BASE_BET};
        const unitYield=cumBase/steps;
        const cost=steps*mult*CS_BASE_BET;
        const coinsOut=cumBase*mult;
        const cand={mult,steps,coinsOut,cost,unitYield,costPerCoin:coinsOut>0?cost/coinsOut:Infinity,gainPct:Math.round((unitYield/CS_BASE_EV-1)*100),hitSeven:!!(nextSeven&&nextSeven.steps<=steps),hitBar:!!(nextBar&&nextBar.steps<=steps)};
        if(!bestAll||cand.unitYield>bestAll.unitYield)bestAll=cand;
        if(coinsOut>lane.at(-1).coinsOut){
          lane.push(cand);
        }
      }
      block={stamp,lane,nextSeven,nextBar,bestAll};
      lanes100.set(mult,block);
    }
    const {lane,nextSeven,nextBar,bestAll}=block;
    let best=null,end=1;
    while(end<lane.length&&lane[end].cost<=budget){
      const cand=lane[end++];
      if(!best||cand.unitYield>best.unitYield)best=cand;
    }
    lanes.push(lane.slice(0,end));
    streams.push({mult,key,start,nextSeven,nextBar,best,bestAll});
  }

    portfolio=csPortfolio(lanes,budget,coins,slotLedger486(c),scope+':combo:'+length+':'+streams.map(x=>x.start).join(','),opts.tokensOnly===true);
    for(const plan of [portfolio.tokens,portfolio.net])if(plan){
      plan.policy=policy;
    }
  }else if(wantSlots){
  streams=wantSlots?CS_MULTS.map(mult=>{
    const key=mult+'x3',start=Math.max(0,Math.floor(+sq[key]||0)),steps=Math.min(length,Math.floor(budget/(mult*CS_BASE_BET)));
    const best=steps?{mult,steps,cost:steps*mult*CS_BASE_BET,coinsOut:Math.round(steps*mult*CS_BASE_EV),unitYield:CS_BASE_EV,costPerCoin:CS_BASE_BET/CS_BASE_EV,gainPct:0}:null;
    return {key,start,mult,best,bestAll:best,nextSeven:null,nextBar:null};
  }):[];
    portfolio=slotBudget210(budget,coins,slotLedger486(c),length,policy);
  }
  if(portfolio&&c.ledger?.mixed)portfolio.ledger=c.ledger;
  const bestPick=portfolio?.tokens.picks[0]||null;
  const mysStart=Math.max(0,Math.floor(+c.mys||0));
  const mysNext=[],rareCount=null;
  const mysHighlights={rareCandy:null,belue:null,starf:null,xl:null,stone:null};
  const push=c.push||{k:0,mc:0,gg:0,hasMega:false,alakaziteDone:false};
  const skyStart=Math.max(0,Math.floor(+push.k||0));
  const skyNext=[];
  const megaLeft=push.alakaziteDone?0:Math.max(0,3300-Math.max(0,Math.floor(+push.mc||0)));
  const skyLeft=Math.max(1,50-Math.max(0,Math.floor(+push.gg||0)));
  return {
    money,coins,baseEv:CS_BASE_EV,baseCostPerCoin:Math.round(CS_BASE_BET/CS_BASE_EV),
    slots:wantSlots?{streams,bestPick,budget,lookahead,portfolio,policy}:null,
    pachi:{...pachiGauge446(c,unlocked),mysStart,mysNext,mysHighlights,rareCount},
    push:{k:skyStart,mc:Math.max(0,Math.floor(+push.mc||0)),gg:Math.max(0,Math.floor(+push.gg||0)),megaLeft,skyLeft,hasMega:!!push.hasMega,alakaziteDone:!!push.alakaziteDone,skyNext}
  };
}
G.PCP.casinoAnalyze=casinoAnalyze;
// Explicit local preview only. Never feeds the spending or action planner.
// Only the official recovery path for unfinished balls uses these rolls.
G.PCP.pachiRecovery446=s=>{
  const shot=s?.casino?s.casino.shotN:0,fly=s?.casino?.fly;
  if(!s?.seed?.id||!s.seed.since||s.linkSide||s.lockOnly||s.casino?.invalidFly||!Number.isSafeInteger(shot)||shot<0||shot>Number.MAX_SAFE_INTEGER-12)return [];
  const roll=mkRoll(CS_HASH_KEY,s.seed.since,s.seed.id);
  return Array.from({length:fly?.length?Math.min(12,fly.length):12},(_,i)=>{
    const f=fly?.[i],n=f?f.n:shot+i+1,r=roll('pachi',n,0);
    return {n,name:r<.012?'升级糖':r<.182?'神秘奖':r<.752?'奖金':'落空',...(f?{inFlight:true,free:f.free}:{})};
  });
};
G.PCP.prizePreview221=(s,tab)=>{
  if(!s?.seed?.id||!s.seed.since||s.linkSide||s.lockOnly||!['pachi','push'].includes(tab))return [];
  const push=tab==='push',start=push?s.casino?.push?.k:s.casino?s.casino.mys:0;
  if(!Number.isSafeInteger(start)||start<0||start>Number.MAX_SAFE_INTEGER-12||!Number.isSafeInteger(s.story?.unlocked)||s.story.unlocked<0)return [];
  const roll=mkRoll(CS_HASH_KEY,s.seed.since,s.seed.id);
  const entered=k=>!Array.isArray(s.travelTo)||s.travelTo.includes(k);
  const stones=csShopStones(s.story.unlocked,entered);
  // Shop thresholds count gyms in the most recently unlocked region.
  const gyms=[[0,1,2,3,4,5,6,7],[14,15,16,17,18,19,21,23],[31,32,33,34,36,37,39,41],
    [48,49,50,51,52,53,55,58],[66,67,68,70,71,72,73,75],[84,87,88,89,90,91,92,94]];
  const regions=['kanto','johto','hoenn','sinnoh','unova','kalos'];
  const badges=gyms.findLast((region,i)=>region[0]<=s.story.unlocked&&(!i||entered(regions[i])))?.filter(ch=>ch<s.story.unlocked).length;
  if(!Number.isInteger(badges))return [];
  return Array.from({length:push?8:12},(_,i)=>push?csPushSkyPick(roll,start+i,stones,s.mons):csMysPick(roll,start+i,stones,badges));
};
G.PCP._csSlotEval=csSlotEval;
G.PCP.slotWin164=(s,m,n)=>csSlotEval(mkRoll(CS_HASH_KEY,s.seed.since,s.seed.id),m,n).coins;
const CS_LANE_KEYS=Object.freeze(CS_MULTS.map(m=>m+'x3'));
function slotCount481(v){return typeof v==='number'&&Number.isSafeInteger(v)&&v>=0?v:null}
function slotCounts484(n){
  // Absent counters are valid on a first visit. Never round or reset a bad counter.
  if(n!=null&&(typeof n!=='object'||Array.isArray(n)))return {invalid:null};
  const raw=n?.sq;
  if(raw==null)return {};
  if(typeof raw!=='object'||Array.isArray(raw))return {invalid:null};
  const result={};
  for(const k of CS_LANE_KEYS)result[k]=slotCount481(raw[k]===undefined?0:raw[k]);
  for(const k of Object.keys(raw))if(!CS_LANE_KEYS.includes(k)&&raw[k]!==0)return {invalid:null};
  return result;
}
function slotOwner481(s){
  return s?.seed&&(s.seed.since!=null&&s.seed.since!==''||s.seed.id!=null&&s.seed.id!=='')?G.PCP.ugOwner(s):null;
}
function validSlotN481(n){
  return !!n&&typeof n==='object'&&!Array.isArray(n)&&
    slotCount481(n.spins)!==null&&slotCount481(n.spent)!==null&&slotCount481(n.won)!==null;
}
function waitSlotN481(w,bN){
  const hasObj=w.slotN!==undefined,hasFlat='spins' in w||'spent' in w||'won' in w;
  if(!hasObj&&!hasFlat)return bN||null;
  if(hasObj&&!validSlotN481(w.slotN))return false;
  const pick=k=>{
    const f=k in w?w[k]:undefined,o=hasObj?w.slotN[k]:undefined;
    if(f!==undefined&&o!==undefined&&f!==o)return null;
    const v=f!==undefined?f:o!==undefined?o:bN?.[k];
    return slotCount481(v);
  };
  const out={spins:pick('spins'),spent:pick('spent'),won:pick('won')};
  if(!validSlotN481(out))return false;
  if(bN&&(out.spins!==bN.spins||out.spent!==bN.spent||out.won!==bN.won))return false;
  return out;
}
// A single transaction boundary for the active screen and the idle pilot.
// Check only completed receipts. No RNG is evaluated before sequence advance.
G.PCP.slotBudget212=(s,budget,trim)=>{
  const owner=slotOwner481(s),c=s?.casino;
  if(!owner||s.lockOnly||!Number.isSafeInteger(s.money)||!Number.isSafeInteger(budget)||budget<2500||budget>s.money)return null;
  if(c!=null&&(typeof c!=='object'||Array.isArray(c)))return null;
  if(c?.bonus!==undefined&&c.bonus!==0||c?.coins!==undefined&&slotCount481(c.coins)===null)return null;
  if(c?.free!==undefined&&slotCount481(c.free)===null)return null;
  if(c?.slotN!=null&&!validSlotN481(c.slotN))return null;
  if(c?.sq!=null&&(typeof c.sq!=='object'||Array.isArray(c.sq)||Object.values(c.sq).some(v=>v!==undefined&&slotCount481(v)===null)))return null;
  const reserve=s.money-budget;
  const plan=G.PCP.casinoAnalyze(s,{tab:'slots',compact:true,tokensOnly:!trim,reserve,lookahead:slotPolicy213(s)==='optimal'?Math.max(40,Math.min(400,Math.ceil(budget/2500))):200})?.slots;
  const raw=plan?.portfolio?.tokens,pick=trim&&raw?trim(raw):raw;
  if(!pick?.turns||!(pick.out>0)||pick.cost>budget)return null;
  return {rules:216,policy:plan.policy,owner,reserve,turns:0,won:0,cost:pick.cost,out:pick.out,
    sq:Object.fromEntries(plan.streams.map(x=>[x.key,x.start])),
    picks:pick.picks.map(x=>({...x})).sort((a,b)=>b.unitYield-a.unitYield),
    ...(c==null?{fresh484:true}:{}),
    ...(c?.slotN?{slotN:Object.freeze({spins:c.slotN.spins,spent:c.slotN.spent,won:c.slotN.won})}:{}),
    ...(c?.free!==undefined?{free:c.free}:{}),
    ...(c?.bonus!==undefined?{bonus:c.bonus}:{}),
    ...(s.linkSide!=null?{linkSide:s.linkSide}:{})};
};
G.PCP.slotDebit212=(s,b)=>{
  const m=b?.picks?.[0]?.mult,steps=b?.picks?.[0]?.steps,owner=slotOwner481(s),c=s?.casino??(b?.fresh484?{}:null);
  if(!s||s.lockOnly||!owner||!c||typeof c!=='object'||Array.isArray(c)||!b?.sq||typeof b.sq!=='object'||
    b.policy&&b.policy!==slotPolicy213(s)||!CS_MULTS.includes(m)||!Number.isSafeInteger(steps)||!(steps>0)||
    !Number.isSafeInteger(s.money)||!Number.isSafeInteger(b.reserve)||b.reserve<0||s.money-m*CS_BASE_BET<b.reserve||
    b.owner&&b.owner!==owner||
    (b.linkSide!==undefined?(s.linkSide??null)!==b.linkSide:s.linkSide!=null)||
    slotCount481(b.sq[m+'x3'])===null)return null;
  if(c.coins!==undefined&&slotCount481(c.coins)===null||c.bonus!==undefined&&c.bonus!==0||b.bonus!==undefined&&b.bonus!==0)return null;
  if(c.free!==undefined&&slotCount481(c.free)===null||b.free!==undefined&&slotCount481(b.free)===null)return null;
  if(b.free!==undefined&&c.free!==b.free)return null;
  if(c.slotN!=null&&!validSlotN481(c.slotN)||b.slotN!=null&&!validSlotN481(b.slotN))return null;
  if(b.slotN!=null&&(!c.slotN||c.slotN.spins!==b.slotN.spins||c.slotN.spent!==b.slotN.spent||c.slotN.won!==b.slotN.won))return null;
  const sq=c.sq&&typeof c.sq==='object'&&!Array.isArray(c.sq)?c.sq:c.sq==null?{}:null;
  if(!sq)return null;
  for(const k of new Set([...CS_LANE_KEYS,...Object.keys(b.sq),...Object.keys(sq)])){
    const got=sq[k]===undefined?0:sq[k],want=b.sq[k]===undefined?0:b.sq[k];
    if(slotCount481(got)===null||slotCount481(want)===null||got!==want)return null;
  }
  return {m,key:m+'x3',cost:m*CS_BASE_BET};
};
// Buying, launching and landing are three different events. A wallet change
// alone can also be a shop purchase, so never advance on that signal alone.
G.PCP.pachiDebit486=(s,qty)=>{
  const c=s?.casino,owner=slotOwner481(s);
  if(!owner||s.lockOnly||s.linkSide==='to'||!c||c.invalidFly||![1,5,10,50,100].includes(qty)||
     slotCount481(c.coins)===null||c.coins<qty*5||slotCount481(c.paid)===null||slotCount481(c.paidBalls)===null||
     !Number.isSafeInteger(c.paid+qty*5)||!Number.isSafeInteger(c.paidBalls+qty))return null;
  return {owner,linkSide:s.linkSide??null,qty,cost:qty*5,coins:c.coins,paid:c.paid,paidBalls:c.paidBalls};
};
G.PCP.pachiReceipt486=(s,w)=>{
  const c=s?.casino;
  if(!w?.owner||s?.lockOnly||!c||c.invalidFly||s.linkSide==='to'||slotOwner481(s)!==w.owner||(s.linkSide??null)!==w.linkSide||
     ![1,5,10,50,100].includes(w.qty)||w.cost!==w.qty*5||w.coins<w.cost||
     [w.coins,w.paid,w.paidBalls,c.coins,c.paid,c.paidBalls].some(n=>slotCount481(n)===null))return 'invalid';
  if(c.coins===w.coins&&c.paid===w.paid&&c.paidBalls===w.paidBalls)return 'pending';
  return c.coins===w.coins-w.cost&&c.paid===w.paid+w.cost&&c.paidBalls===w.paidBalls+w.qty?'ok':'invalid';
};
G.PCP.slotReceipt212=(s,a,b)=>{
  const w=a?.wait,pick=b?.picks?.[0],owner=slotOwner481(s),c=s?.casino??(b?.fresh484?{}:null);
  if(!s||s.lockOnly||!owner||!c||typeof c!=='object'||Array.isArray(c)||
    !w||typeof w!=='object'||Array.isArray(w)||!pick||!b?.sq||typeof b.sq!=='object'||
    !CS_MULTS.includes(w.m)||pick.mult!==w.m||w.key!==w.m+'x3'||
    !Number.isSafeInteger(pick.steps)||!(pick.steps>0)||
    slotCount481(w.coins)===null||w.cost!=null&&w.cost!==w.m*CS_BASE_BET||
    b.owner&&b.owner!==owner||w.owner&&w.owner!==owner||
    (b.linkSide!==undefined?(s.linkSide??null)!==b.linkSide:s.linkSide!=null))return 'invalid';
  if(c.bonus!==undefined&&c.bonus!==0||b.bonus!==undefined&&b.bonus!==0||w.bonus!==undefined&&w.bonus!==0)return 'invalid';
  if(c.free!==undefined&&slotCount481(c.free)===null||b.free!==undefined&&slotCount481(b.free)===null||w.free!==undefined&&slotCount481(w.free)===null)return 'invalid';
  if(b.free!==undefined&&w.free!==undefined&&b.free!==w.free)return 'invalid';
  const baseFree=w.free!==undefined?w.free:b.free;
  if(baseFree!==undefined&&c.free!==baseFree)return 'invalid';
  if(b.slotN!=null&&!validSlotN481(b.slotN)||c.slotN!=null&&!validSlotN481(c.slotN))return 'invalid';
  const bN=b.slotN||null,curN=c.slotN||null;
  let baseN=waitSlotN481(w,bN);
  if(baseN===false||baseN&&!curN)return 'invalid';
  const sq=c.sq&&typeof c.sq==='object'&&!Array.isArray(c.sq)?c.sq:c.sq==null?{}:null;
  if(!sq)return 'invalid';
  const at=b.sq[w.key],next=sq[w.key]===undefined?0:sq[w.key],coins=c.coins===undefined?0:c.coins;
  if(slotCount481(at)===null||w.at!=null&&at!==w.at||slotCount481(next)===null||slotCount481(coins)===null)return 'invalid';
  let totalSqBefore=0;
  for(const k of new Set([...CS_LANE_KEYS,...Object.keys(b.sq),...Object.keys(sq)])){
    const got=sq[k]===undefined?0:sq[k],want=b.sq[k]===undefined?0:b.sq[k];
    if(slotCount481(got)===null||slotCount481(want)===null)return 'invalid';
    if(k!==w.key&&got!==want)return 'invalid';
    totalSqBefore+=want;
  }
  if(!baseN&&curN&&totalSqBefore===0)baseN={spins:0,spent:0,won:0};
  if(next===at){
    if(coins!==w.coins)return 'invalid';
    if(baseN&&(curN.spins!==baseN.spins||curN.spent!==baseN.spent||curN.won!==baseN.won))return 'invalid';
    return 'pending';
  }
  const cost=w.m*CS_BASE_BET,win=G.PCP.slotWin164(s,w.m,at);
  if(next!==at+1||coins!==w.coins+win)return 'invalid';
  if(curN){
    if(baseN){
      if(curN.spins!==baseN.spins+1||curN.spent!==baseN.spent+cost||curN.won!==baseN.won+win)return 'invalid';
    }else if(curN.spins<1||curN.spent<cost||curN.won<win)return 'invalid';
  }
  b.sq[w.key]=next;
  if(b.fresh484)delete b.fresh484;
  if(curN)b.slotN=Object.freeze({spins:curN.spins,spent:curN.spent,won:curN.won});
  if(c.free!==undefined&&b.free===undefined)b.free=c.free;
  a.turns=(a.turns||0)+1;a.won=(a.won||0)+win;
  if(--pick.steps===0)b.picks.shift();
  a.wait=null;return 'ok';
};

G.PCP._csMysPick=csMysPick;
G.PCP._csPushSkyPick=csPushSkyPick;
})(typeof window!=='undefined'?window:globalThis);

// Cross-region planning uses one row per encounter counter, even when several
// regions share a roll. Dummy columns let the matcher leave unusable rows blank.
(function(P){
'use strict';
function assign(edges,group=e=>e.formId){
  const rows=[...new Set(edges.map(e=>e.at))].sort((a,b)=>a-b);
  const ids=[...new Set(edges.map(group))];
  const pos=new Map(ids.map((id,i)=>[id,i+1])),table=new Map(rows.map(n=>[n,new Map()]));
  for(const e of edges){
    const r=table.get(e.at),j=pos.get(group(e));
    if(!r.has(j)||r.get(j).value<e.value)r.set(j,e);
  }
  const n=rows.length,m=ids.length+n,u=new Float64Array(n+1),v=new Float64Array(m+1);
  const pair=new Int32Array(m+1),prev=new Int32Array(m+1);
  for(let i=1;i<=n;i++){
    pair[0]=i;
    const dist=new Float64Array(m+1).fill(Infinity),used=new Uint8Array(m+1);
    let j=0;
    do{
      used[j]=1;
      const a=pair[j],r=table.get(rows[a-1]);
      let delta=Infinity,k=0;
      for(let b=1;b<=m;b++)if(!used[b]){
        const cost=-(r.get(b)?.value||0)-u[a]-v[b];
        if(cost<dist[b]){dist[b]=cost;prev[b]=j}
        if(dist[b]<delta){delta=dist[b];k=b}
      }
      for(let b=0;b<=m;b++)if(used[b]){u[pair[b]]+=delta;v[b]-=delta}else dist[b]-=delta;
      j=k;
    }while(pair[j]);
    do{const k=prev[j];pair[j]=pair[k];j=k}while(j);
  }
  const out=[];
  for(let j=1;j<=ids.length;j++)if(pair[j]){
    const r=table.get(rows[pair[j]-1]),e=r.get(j);
    if(e)out.push({...e,alternates:[...r.values()].filter(x=>x!==e).sort((a,b)=>b.value-a.value).slice(0,3).map(x=>x.formId)});
  }
  return out.sort((a,b)=>a.at-b.at);
}
function sniperScore72(p,cap,special,restriction,breed,myth){
  return Math.min(100,Math.round(15+Math.min(34,-Math.log10(p)*13)+Math.min(18,-Math.log10(cap)*12)
    +(restriction?12:0)+(special?8:0)+(breed?0:10)+(myth?25:0)));
}
P.sniperScore72=sniperScore72;
function flashPlan(s,W,species,wx,capture,q,mode='smart',now=Date.now(),count=20,eggs=[],stats={}){
  if(!s?.seed||!Number.isSafeInteger(s.wildN)||!Number.isInteger(s.story?.unlocked)||s.huntCapture===false)return {rows:[],blocked:true};
  const R=P.mkRoll(W.key,s.seed.since,s.seed.id),n=s.wildN,front=s.story.unlocked;
  const forecast=P.wildForecast(R,n,W,s,s.wildPace,now),owned=P.shinyOwned(s);
  const canCatch=P.wildCatcher505(s,W,species,capture,{R});
  const reserved=new Set((q.items||[]).map(x=>x.at));
  for(const x of q.items||[])if(!x.normal506)owned.add(x.formId||x.id);
  const family=P.wildFamily102(W,species),covered=new Set(Array.from(owned,family));
  const pref=P.autoPref(q,s),skip=new Set(pref.skip),manual=new Set(),queued=new Set();
  for(const w of q.wishes||[])if(w.owner===pref.owner){queued.add(w.id);if(!w.auto){skip.delete(w.id);manual.add(w.id)}}
  const breed=new Set(eggs),best=P.encounterBest(W,front),registered=P.wildRegistered(species,s);
  const edges=[],snapIndex=P.wildShinyIndex(s);
  P.setWildMeta(W,s.wildGifts);
  const options={unlocked:front,buff:P.wildShinyBuff(s,now),phase:P.wildPhaseAt(now),registered,shinyState:snapIndex,
    regions:species.regions,enterAt:now,forecast,phaseOf:P.wildPhaseAt,patternZone:s.patternZone,
    wxOf:(i,name,indoor,t)=>P.wildSky(i,name,indoor,t,s.roam,wx),buffOf:t=>P.wildBuffCtx({...s,now:t,W})};
  let rejected=0;
  for(let period=0;period<Math.min(20,count);period++){
    for(const region of P.predictWildRegions(R,n,W,{...options,period})){
      if(!region.next||reserved.has(region.next.at))continue;
      const {at,time}=region.next,t=time||now;
      for(const x of region.maps){
        const id=x.formId||x.id,base=species.sp[id]?.b||id;
        if(owned.has(id)||skip.has(id)||(!manual.has(id)&&(id===570||id===113||[1,4,7,152,155,158,252,255,258,387,390,393,495,498,501,650,653,656].includes(id)))||!x.wildCount||x.wildBefore>at-n)continue;
        const cr=capture[id]||capture[base];
        if(!cr||!canCatch(id,at,t,region.reg,true,undefined,x).ok){rejected++;continue}
        const p=best.get(x.id)||x.share||1,cap=cr[1]?3/255:cr[0]*.6/255;
        const tier=P.shinyTier105(id,covered.has(family(id)));
        const special=tier===0||P.autoTargets.includes(id),stage=x.stages?.find(r=>r.id===id)?.p??x.stages?.[0]?.p??1;
        const rarity=sniperScore72(p,cap,special,x.restriction,breed.has(id),x.myth);
        if(mode==='rare'&&!manual.has(id)&&!x.myth&&!special&&p>=.001)continue;
        if(mode==='queue'&&!queued.has(id))continue;
        const strength=(stats[id]||stats[base])?.[0]?.reduce((a,b)=>a+b,0)||0;
        const cost8=P.rarity8(p,cap,s.wildPace?.ms,W.shinyRate);
        const value=(rarity+(cost8?Math.min(14,Math.log2(1+cost8.hours)):0)+(manual.has(id)?85:0)+(mode==='dex'&&!registered.has(id)?150:0)+(mode==='forms'&&id!==base?70:0)
          +(mode==='fast'?170/(period+1):0)+(mode==='power'?strength/6:0)-(breed.has(id)&&mode==='smart'?18:0))*stage;
        if(value>0)edges.push({at,period,requireCatch505:true,ci:x.ci,reg:region.reg,nm:x.nm,label:x.label,part:x.part,id:x.id,formId:id,
          phase:x.phase,wx:x.wx,indoor:x.indoor,rate:region.rate,value,rarity,cost8,stage,restriction:x.restriction,p,time,priority:manual.has(id)});
      }
    }
  }
  let rows;
  if(['smart','rare','dex'].includes(mode)){
    // Spend one match on each new family before filling empty counters with siblings.
    // Explicit wishes and scarce forms always retain their own slots.
    const key=e=>{
      const id=e.formId,base=family(id),tier=P.shinyTier105(id,covered.has(base));
      return !e.priority&&tier===1?-base:id;
    };
    for(const e of edges){
      const tier=P.shinyTier105(e.formId,covered.has(family(e.formId)));
      e.value+=e.priority?4000:tier===0?2000:tier===1?1000:0;
    }
    rows=assign(edges,key);
    const used=new Set(rows.map(x=>x.at)),taken=new Set(rows.map(x=>x.formId));
    if(rows.length<count){
      rows.push(...assign(edges.filter(x=>!used.has(x.at)&&!taken.has(x.formId))));
      rows.sort((a,b)=>a.at-b.at);
    }
  }else rows=assign(edges);
  return {rows,timed:forecast.timed,rejected,options:edges.length};
}
function appendPlan(raw,s,W,rows){
  let q=raw,added=0;
  const owned=P.shinyOwned(s),reserved=new Set(q.items.map(x=>x.at));
  for(const i of q.items)if(!i.normal506)owned.add(i.formId||i.id);
  for(const r of rows){
    if(owned.has(r.formId)||reserved.has(r.at)||r.at<s.wildN||r.ci>s.story.unlocked||q.items.length>=20)continue;
    const add=P.wildLockQueueAdd(q,r,W,s,{automatic31:true});
    if(add.added&&!add.replaced){q=add.queue;added++;reserved.add(r.at);owned.add(r.formId)}
  }
  return {q,added};
}
Object.assign(P,{assign,flashPlan,appendPlan});
})(typeof window!=='undefined'?window.PCP:globalThis.PCP);

// Current-window Mega routes. Add the expected number of useful stone
// rolls per chapter, not a sum of independent probabilities of completion.
(function(P){
// Index static route membership once. Missing colours, weather and pools remain live.
const routeMaps105=new WeakMap();
function rockIndex105(rt){
  if(!rt?.r)return null;
  if(routeMaps105.has(rt))return routeMaps105.get(rt);
  const index=new Map();
  for(const [k,rr] of Object.entries(rt.r))for(const o of rr)if(o.kind==='wild'){
    if(!index.has(k))index.set(k,new Map());
    index.get(k).set(o.ci,{source:o,places:new Set(o.nodes.map(n=>n.nm))});
  }
  routeMaps105.set(rt,index);return index;
}
// Foreground chapter pace, in real milliseconds per battle including the path
// through trainers. Keep small rolling samples for the current party only.
P.stoneMeter108=function(){
  let scope='',prev=null,maps={},published={},moves={};
  let anchor=null,cycles={};
  const reset=()=>{prev=null;anchor=null;cycles={}};
  // Measure from one observed check to the next, including the return trip.
  // Ignore the first partial interval and nonconsecutive or interrupted runs.
  function sampleSpot(s,ci,b,at){
    const qb=s.mega?.qb;
    if(!qb)return;
    for(const key in qb){
      if(qb[key]!==b)continue;
      const q=s.mega.q?.[key];
      if(!Number.isSafeInteger(q)||anchor?.key===key&&anchor.q===q&&anchor.b===b)continue;
      const a=anchor;
      anchor={key,q,b,at,ci};
      if(!a||a.key!==key||a.ci!==ci||a.q+1!==q||b<=a.b){cycles={};continue}
      const gap=b-a.b,ms=(at-a.at)/gap;
      if(ms<400||ms>90000){cycles={};continue}
      const old=cycles[key];
      const n=old?.gap===gap&&old.last===a.b?Math.min(4,old.n):0;
      cycles={[key]:{gap,last:b,at,n:n+1,ms:n?(n*old.ms+ms)/(n+1):ms}};
    }
    if(anchor&&cycles[anchor.key])s.spotPace2111=cycles;
  }
  const push=(table,key,ms,n,at)=>{
    const old=table[key],weight=old&&at-old.at<1800000&&at>=old.at?Math.min(30,old.n):0;
    table[key]={ms:Math.round(((weight?weight*old.ms:0)+ms)/(weight+n)),n:weight+n,at};
  };
  function sample(s,t){
    const owner=P.ugOwner(s),ci=s?.story?.chapter,b=s?.battles;
    if(!owner||!Number.isInteger(ci)||!Number.isInteger(b)||s.lockOnly){reset();return}
    const key=JSON.stringify([owner,s.team,s.training?.speed,s.linkSide]);
    if(scope!==key){scope=key;reset();maps={};published={};moves={}}
    if(s.story.activity||s.story.pending||s.training?.paused||s.bloc?.run||s.candy?.run)reset();
    else{
      sampleSpot(s,ci,b,t);
      if(prev&&prev.ci===ci){
        const n=b-prev.b,ms=t-prev.t;
        if(n>0&&n<=6&&ms>=n*400&&ms<=90000){
          push(maps,ci,ms,n,t);
          if(maps[ci].n>=5&&(!published[ci]||t-published[ci].at>=30000))published[ci]=maps[ci];
        }
        if(n===0&&ms>=0&&ms<=90000){attach(s);return}
      }
      prev={ci,b,t};
    }
    attach(s);
  }
  function attach(s){
    s.stonePace108={maps:{...published},moves:{...moves}};
  }
  function moved(from,to,elapsed,t){
    prev=null;
    if(from&&to&&elapsed>0&&elapsed<=15000)push(moves,from===to?'same':'cross',elapsed,1,t);
  }
  return {sample,moved,reset};
};
function speedTable108(s,L){
  const rates=new Map(),raw=s.stonePace108||{},at=s.readAt||Date.now();
  const valid=x=>x&&at-x.at>=0&&at-x.at<1800000&&Number.isFinite(x.ms)&&x.ms>0;
  let total=0,n=0;
  for(const [ci,v] of Object.entries(raw.maps||{}))if(valid(v)&&v.n>=5&&v.ms>=400&&v.ms<=90000){
    rates.set(+ci,v);total+=v.ms*v.n;n+=v.n;
  }
  return (ci,eff)=>{
    const local=rates.get(ci),ms=local?.ms||(n?total/n:0);
    const here=s.story.chapter===ci,move=raw.moves?.[L.ch?.[ci]?.[1]===L.ch?.[s.story.chapter]?.[1]?'same':'cross'];
    const travel=here?0:valid(move)&&move.ms<=15000?move.ms:null;
    // First hour at unchanged encounter conditions. Charge the transfer once.
    const hour=ms?eff*(3600000-(travel||0))/ms:null;
    return {ms,travel,hour,observed:local?.n||0,score:hour??eff*100};
  };
}
const rankCache105=new Map();
// A faster team or a newly obtained stone changes the ranking, not the
// encounter weights. Retain one set of route probabilities per live context.
let profile110=null;
// v0.6.33 horde 5x Mega.drop("gem:"+tag) rolls for non-final evolutions once Kalos (ch >= 84) is unlocked
const HORDE_FINAL_EVOS559=new Set([3,6,9,12,15,18,20,22,24,26,28,31,34,36,38,40,45,47,49,51,53,55,57,59,62,65,68,71,73,76,78,80,85,87,89,91,94,97,99,101,103,105,106,107,110,119,121,122,124,130,134,135,136,139,141,143,149,154,157,160,162,164,166,168,169,171,178,181,182,184,185,186,189,192,195,196,197,199,202,205,208,210,212,217,219,224,226,229,230,232,237,242,248,254,257,260,262,264,267,269,272,275,277,279,282,284,286,289,291,292,295,297,301,306,308,310,317,319,321,323,326,330,332,334,340,342,344,346,348,350,354,358,362,365,367,368,373,376,389,392,395,398,400,402,405,407,409,411,413,414,416,419,421,423,424,426,428,429,430,432,435,437,445,448,450,452,454,457,460,461,462,463,464,465,466,467,468,469,470,471,472,473,475,476,477,478,497,500,503,505,508,510,512,514,516,518,521,523,526,528,530,534,537,542,545,547,549,553,555,558,560,563,565,567,569,571,573,576,579,581,584,586,589,591,593,596,598,601,604,606,609,612,614,617,620,623,625,628,630,635,637,652,655,658,660,663,666,668,671,673,675,678,681,683,685,687,689,691,693,695,697,699,700,706,709,711,713,715,41301,41302,42301,58601,58602,58603,59301,67101,67102,67103,67104,67801,68101,71101,71102,71103]);
function hordeBaseOf559(id){
  const n=+id;
  if(n>=70000&&n<90000)return Math.floor((n-70000)/10);
  if(n>=90000)return n%1000;
  return n>=10000?Math.floor(n/100):n;
}
function hordeBuffMult559(s,now){
  const q=s?.buffs?.horde;
  return q&&q.key==='pomeg-berry'&&+q.until>now&&!(q.side==='from'&&s?.linkSide==='to')?2:1;
}
function hordeProb559(id,unlocked,mult=1){
  if(!(+unlocked>=84))return 0;
  const n=+id;
  if(n===703)return 1;
  if(HORDE_FINAL_EVOS559.has(n)||HORDE_FINAL_EVOS559.has(hordeBaseOf559(n)))return 0;
  return Math.min(1,0.025*(mult||1));
}
P.hordeProb559=hordeProb559;
P.hordeBuffMult559=hordeBuffMult559;
function routeYield175(P,s,W,wx,c,d,route,source,now,ph,ctx,parts){
  let best;
        let expected=0;
        const nodeByName=new Map(),u559=s?.story?.unlocked??-1,hm559=hordeBuffMult559(s,now);
        for(const r of c.routes){
          if(!r.wild||!route.places.has(r.nm)||!P.wildRouteActive(r,now))continue;
          const sky=P.wildSky(c.i,r.nm,r.indoor,now,s.roam,wx);
          if(d.when&&r.indoor&&!d.inside&&d.gem!=='houndoominite')continue;
          if(d.when&&!P.stoneWhen(d.when,ph,sky))continue;
          const pool=P.wildPoolOf(r,ph,sky,c.reg,now,ctx,s.wildGifts,W);
          let sum=0,hit=0;
          for(const x of pool){sum+=x.w;if(d.fam.includes(x.id))hit+=x.w*(1+4*hordeProb559(x.id,u559,hm559))}
          if(sum>0&&hit>0)nodeByName.set(r.nm,hit/sum*d.rate);
        }
        for(const n of source.nodes){
          const p=(nodeByName.get(n.nm)||0)*n.wild;
          if(!p||!n.to)continue;
          expected+=p;
          const point={pos:n.pos,to:n.to,p,nm:n.nm};
          parts.push(point);
          if(!best||expected/n.to>best.eff)best={ci:c.i,label:c.label,expected,eff:expected/n.to,when:d.when,upto:n.pos,cost:n.to,names:parts.map(v=>v.nm)};
        }
  return best;
}
// HUD needs only the displayed chapter. Keep the exact fixed-roll distance,
// converting qualifying encounters to battles via the same pool as the planner.
const hudYield175=new Map();
P.stoneBattles175=function(s,W,L,wx,ci,x,left,now=Date.now()){
  const k=x.gems[0],rt=L.routes105;
  const route=rt?.r&&rockIndex105(rt)?.get(k)?.get(ci);
  if(!route||!s?.story||!W?.ch||!(left>0))return null;
  const ph=P.wildPhaseAt(now),dex=s.buffs?.dex,rare=s.buffs?.rare,horde=s.buffs?.horde;
  const key=JSON.stringify([ci,k,Math.floor(now/3600000),ph,s.seed,s.story.unlocked>=84,s.roam,
    Object.values(s.roam?.at||{}).map(v=>v?.until>now),s.wildGifts,rare,dex,horde,s.linkSide,
    rare?.until>now,dex?.until>now?s.dexHere:null,horde?.until>now]);
  let entry=hudYield175.get(key);
  if(!entry||entry.W!==W||entry.L!==L||entry.wx!==wx||entry.route!==route){
    const c=W.ch.find(r=>r.i===ci),source=route.source;
    const d=L.drops.find(r=>Array.isArray(r.gem)?r.gem.includes(k):r.gem===k);
    if(!c||!source||!(d?.rate>0))return null;
    const best=routeYield175(P,s,W,wx,c,d,route,source,now,ph,P.wildBuffCtx({...s,now,W}),[]);
    entry={W,L,wx,route,per:best?d.rate/best.eff:0};
    if(hudYield175.size>=12)hudYield175.clear();
    hudYield175.set(key,entry);
  }
  return entry.per?left*entry.per:null;
};
P.stoneSpeed175=(s,L,ci)=>s?.story?speedTable108(s,L)(ci,0).ms:0;
function stoneRanks105(s,W,L,wx,rt,now=Date.now()){
  const index=rockIndex105(rt);
  if(!index||!W?.ch||!L?.drops||!s?.story)return new Map();
  const date=new Date(now);
  const scope=JSON.stringify([Math.floor(now/3600000),date.getDate(),date.getHours(),P.wildPhaseAt(now),s.seed,s.story.unlocked,
    s.roam,Object.values(s.roam?.at||{}).map(v=>v?.until>now),s.wildGifts,s.buffs?.rare,s.buffs?.dex,s.buffs?.horde,s.linkSide,
    s.buffs?.rare?.until>now,s.buffs?.dex?.until>now,s.buffs?.horde?.until>now,s.buffs?.dex?.until>now?s.dexHere:null]);
  const at=s.readAt||now;
  const rates=new Map(L.drops.map(d=>{const gems=Array.isArray(d.gem)?d.gem:[d.gem],tag=d.tag||d.gem;return [d,P.wildGemChance(d.rate,P.wildGemDry(s.mega,tag,gems,s.mega?.n?.[tag]||0))]}));
  const key=JSON.stringify([scope,s.story.chapter,s.stonePace108,s.mega?.g,s.mega?.s,[...rates.values()],
    [s.stonePace108?.maps,s.stonePace108?.moves].flatMap(m=>Object.values(m||{}).map(v=>at>=v?.at&&at-v.at<1800000))]);
  const cached=rankCache105.get(key);
  if(cached&&cached.W===W&&cached.index===index&&cached.L===L&&cached.wx===wx)return cached.out;
  if(profile110?.scope!==scope||profile110.W!==W||profile110.index!==index||profile110.L!==L||profile110.wx!==wx)
    profile110={scope,W,index,L,wx,rows:new Map(),chapters:new Map(W.ch.map(c=>[c.i,c]))};
  const profiles=profile110.rows;
  const speed=speedTable108(s,L),out=new Map(),groups=new Map(),ph=P.wildPhaseAt(now),plans=[];
  let ctx;
  for(const d of L.drops){
    const gems=Array.isArray(d.gem)?d.gem:[d.gem],rows=[];
    const missing=gems.filter(k=>!P.ownCnt(s.mega,k,false)||!P.ownCnt(s.mega,k,true));
    const share=Math.max(1,missing.length);
    for(const [ci,route] of index.get(gems[0])||[]){
      const c=profile110.chapters.get(ci);
      if(!c||ci>s.story.unlocked)continue;
      const source=route.source,parts=[];
      let byChapter=profiles.get(d);
      if(!byChapter)profiles.set(d,byChapter=new Map());
      let best;
      if(byChapter.has(c.i)){
        const prev=byChapter.get(c.i);
        if(!prev)continue;
        best={...prev.best,names:prev.best.names.slice()};parts.push(...prev.parts);
      }else{
        if(ctx===undefined)ctx=P.wildBuffCtx({...s,now,W});
        best=routeYield175(P,s,W,wx,c,d,route,source,now,ph,ctx,parts);
        byChapter.set(c.i,best?{best:{...best,names:best.names.slice()},parts}:null);
      }
      if(!best)continue;
      const chance=rates.get(d),factor=chance/d.rate;
      best={...best,expected:best.expected*factor,eff:best.eff*factor,chance};
      const scaled=parts.map(p=>({...p,p:p.p*factor}));
      if(missing.length){
        if(!groups.has(c.i))groups.set(c.i,[]);
        groups.get(c.i).push({keys:missing,parts:scaled,o:source,share,chance});
      }
      rows.push(best);
    }
    plans.push({rows,missing,share});
    for(const k of gems)out.set(k,rows);
  }
  const combos=[],joint=[];
  for(const [ci,group] of groups){
    let best=null,mix=null;
    for(const end of group.flatMap(x=>x.parts)){
      const ds=[];let exp=0;
      for(const g of group){
        const parts=g.parts.filter(n=>n.pos<=end.pos);
        const p=parts.reduce((a,n)=>a+n.p,0);
        if(!p)continue;
        exp+=p;
        for(const k of g.keys)ds.push({k,o:g.o,p,names:parts.map(n=>n.nm),share:g.share,chance:g.chance});
      }
      const eff=exp/end.to;
      const row={...speed(ci,eff),ci,ch:ds[0].o.ch,label:ds[0].o.ch,ds,B:end.to,exp,eff,per100:eff*100,upto:end.pos,keys:ds.map(x=>x.k)};
      if(!best||eff>best.eff)best=row;
      if(new Set(ds.map(d=>d.o)).size>1&&(!mix||eff>mix.eff))mix=row;
    }
    if(best)combos.push(best);if(mix)joint.push(mix);
  }
  const byRate=(a,b)=>b.score-a.score||b.keys.length-a.keys.length||a.ci-b.ci;
  out.combos=combos.sort(byRate);out.joint=joint.sort(byRate);
  // Shared rolls (X/Y) have one route. A completed sibling must not overwrite
  // the other sibling's extras when both keys reference the same rows.
  for(const {rows,missing,share} of plans){
    for(const r of rows){
      const here=groups.get(r.ci)||[];
      r.extra=here.filter(g=>g.keys!==missing&&g.parts.some(n=>n.pos<=r.upto)).flatMap(g=>g.keys);
      r.share=share;
      Object.assign(r,speed(r.ci,r.eff/r.share));
    }
    rows.sort((a,b)=>b.score-a.score||b.extra.length-a.extra.length||a.ci-b.ci);
  }
  if(rankCache105.size>=16)rankCache105.delete(rankCache105.keys().next().value);
  rankCache105.set(key,{W,index,L,wx,out});return out;
}
P.stoneRanks105=stoneRanks105;
function routes7(s,W,L,wx,now=Date.now(),both=false){
  const by=new Map(),has=(k,sh)=>P.ownCnt(s.mega,k,sh)>0;
  for(const d of L.drops||[]){
    const gems=Array.isArray(d.gem)?d.gem:[d.gem],tag=d.tag||d.gem;
    const available=gems.filter(k=>!has(k,false)||!has(k,true));
    const want=both?available:available.filter(k=>!has(k,false)&&!has(k,true));
    if(!want.length||!d.fam?.length||!d.rate)continue;
    const dry=P.wildGemDry(s.mega,tag,gems,s.mega?.n?.[tag]||0);
    const rawChance=P.wildGemChance(d.rate,dry),shareRatio=want.length/available.length;
    const rule={d,want,rawChance,shareRatio,chance:rawChance*shareRatio,hordeChance:(1-Math.pow(1-rawChance,5))*shareRatio};
    for(const place of d.at||['*']){
      if(!by.has(place))by.set(place,[]);
      by.get(place).push(rule);
    }
  }
  const rows=[],ph=P.wildPhaseAt(now),ctx=P.wildBuffCtx({...s,now,W}),have=P.shinyOwned(s);
  const u559=s?.story?.unlocked??-1,hm559=hordeBuffMult559(s,now);
  for(const c of W.ch){
    if(c.i>s.story?.unlocked)continue;
    const keys=new Set();let total=0,expected=0,missingRolls=0;
    for(const r of c.routes){
      if(!r.wild||!P.wildRouteActive(r,now))continue;
      total+=r.wild;
      const rules=(by.get(c.reg+':'+r.nm)||[]).concat(by.get(r.nm)||[],by.get(c.reg+':*')||[],by.get('*')||[]);
      if(!rules.length)continue;
      const sky=P.wildSky(c.i,r.nm,r.indoor,now,s.roam,wx);
      const pool=P.wildPoolOf(r,ph,sky,c.reg,now,ctx,s.wildGifts,W);
      const sum=pool.reduce((a,b)=>a+b.w,0);
      if(!sum)continue;
      for(const {d,want,chance,hordeChance} of new Set(rules)){
        if(d.when&&r.indoor&&!d.inside&&d.gem!=='houndoominite')continue;
        if(d.when&&!P.stoneWhen(d.when,ph,sky))continue;
        let hitExp=0;
        for(const b of pool){
          if(!d.fam.includes(b.id))continue;
          const pH=hordeProb559(b.id,u559,hm559);
          hitExp+=b.w*((1-pH)*chance+pH*hordeChance);
        }
        if(hitExp<=0)continue;
        for(const key of want)keys.add(key);
        expected+=r.wild*hitExp/sum;
      }
      missingRolls+=r.wild*pool.reduce((a,b)=>a+(have.has(b.id)?0:b.w),0)/sum;
    }
    if(expected&&total)rows.push({ci:c.i,label:c.label,keys:[...keys],total,expected,per100:100*expected/total,missingRolls});
  }
  return rows.sort((a,b)=>b.per100-a.per100||b.keys.length-a.keys.length||a.ci-b.ci);
}
function passengers(s,lines,teamLegal){
  if(s.team?.length!==6)return null;
  const by=new Map(s.mons.map(x=>[x.u,x])),team=s.team.map(u=>by.get(u));
  if(team.some(x=>!x||x.w!=='box'))return null;
  const done=x=>x.l>=(lines?.[x.r]||100);
  const other=s.mons.filter(x=>x.w==='box'&&!s.team.includes(x.u)&&!done(x)&&!x.noEgg&&!x.protected&&
    (x.fav||x.r>0||x.s)).sort((a,b)=>Number(!!b.fav)-Number(!!a.fav)||b.r-a.r||b.l-a.l);
  const changes=[];
  for(let j=1;j<6;j++){
    if(!done(team[j]))continue;
    const prev=team[j];
    for(const x of other){
      if(team.includes(x))continue;
      team[j]=x;
      if(teamLegal(team)){changes.push({j,from:prev.i,to:x.i});break}
      team[j]=prev;
    }
  }
  return changes.length?{changes,team}:null;
}
function sessionStats(s){
  return {wild:s.wildN||0,battles:s.battles||0,shiny:P.shinyOwned(s).size,stones:['g','s'].reduce((a,k)=>a+Object.keys(s.mega?.[k]||{}).length,0),eggs:s.eggLaid||0};
}
function audit7(s,log,now){
  const owner=P.ugOwner(s);
  if(!owner||s.lockOnly)return null;
  if(!log||log.owner!==owner)log={owner,events:[],samples:[]};
  // Page changes still close pending events immediately. Only count the box
  // when the five-minute log actually needs a sample, including a rollback.
  const last=log.samples.at(-1),reset=last&&(last.time>now||last.wild>(s.wildN||0)+1);
  if(reset||!last||now-last.time>=300000){
    const cur={...sessionStats(s),time:now,chapter:s.story?.chapter,steps:s.training?.runs||0,tower:s.tower?.bestFloor||0};
    if(reset)return {owner,events:[],samples:[cur]};
    log.samples.push(cur);
  }
  for(const event of log.events){
    if(event.closed||event.t>now)continue;
    if(now-event.t>86400000){event.closed='expired';continue}
    if(event.kind==='story'){
      if(s.story?.unlocked>event.ch){event.closed='cleared';event.elapsed=now-event.t}
    }else if(event.kind==='tower'){
      if(event.week&&s.tower?.bestWeek&&s.tower.bestWeek!==event.week){
        event.closed='mismatch';event.reason='跨周重置，旧周预报停用';
      }else if(s.tower?.bestFloor>event.base&&(!event.week||!s.tower.bestWeek||s.tower.bestWeek===event.week)){
        event.closed='record';event.actual=s.tower.bestFloor;
        if(Number.isFinite(event.expected))event.deltaFloor=event.actual-event.expected;
        if(Array.isArray(event.range)&&event.range.length===2&&event.range[0]<=event.range[1])
          event.inBand=event.actual>=event.range[0]&&event.actual<=event.range[1];
        event.actualAt=now;
      }
    }else if(event.kind==='candy'&&s.candy?.last?.day&&(s.candy.last.at||s.candy.last.day)!==event.base){
      const sameDay=!event.day||event.day===s.candy.last.day;
      const sameType=s.candy.last.type===event.type;
      const sameTeam=JSON.stringify((s.candy.last.team||[]).map(String))===event.team;
      const runJump=Number.isInteger(event.runs)&&Number.isInteger(s.candy.runs)&&s.candy.runs>event.runs+1;
      if(sameDay&&sameType&&sameTeam&&!runJump){
        event.actualAt=s.candy.last.at||now;
        event.closed='result';event.actual=s.candy.last.floor;
        if(Number.isFinite(event.expected)&&Number.isFinite(event.actual))event.deltaFloor=event.actual-event.expected;
      }else if(!sameDay||runJump||sameType&&!sameTeam){
        event.actualAt=s.candy.last.at||now;
        event.closed='mismatch';
        event.reason=!sameDay?'跨日换场':runJump?'场次跳变':'上阵阵容已变';
      }
    }
  }
  log.events=log.events.slice(-60);log.samples=log.samples.slice(-300);
  return log;
}
const AUDITED_BUNDLES558=Object.freeze({
  '6dc1e3bcd9':{ver:'0.6.422',build:'fee7176d66',rewards:true,odds:true,solo:false},
  'f69a4c4cb9':{ver:'0.6.421',build:'7f173c6f82',rewards:true,odds:true,solo:false},
  '5af94fde34':{ver:'0.6.42',rewards:true,odds:true,solo:false},
  'b24eef4629':{ver:'0.6.41',build:'8d943327fc',rewards:true,odds:true,solo:false},
  '95b6422fe0':{ver:'0.6.401',build:'facbf5cb7b',rewards:true,odds:true,solo:false},
  '279cf4dacc':{ver:'0.6.40',build:'4e68b45bee',rewards:true,odds:true,solo:false},
  '89f6c77a6f':{ver:'0.6.40',build:'4e68b45bee',rewards:true,odds:true,solo:false},
  'a1d85fb417':{ver:'0.6.354',build:'94ea9c5723',rewards:true,odds:true,solo:false},
  'a8d6877e98':{ver:'0.6.353',rewards:true,odds:true,solo:false},
  'a01ad7ce1a':{ver:'0.6.351',rewards:true,odds:true,solo:false},
  '443c0fff1a':{ver:'0.6.35',rewards:true,odds:true,solo:false},
  'cd5ebdd3b7':{ver:'0.6.35',rewards:true,odds:true,solo:false},
  '9cd34683c1':{ver:'0.6.342',rewards:true,odds:true,solo:false},
  'c66a5bfb29':{ver:'0.6.332',rewards:true,odds:true,solo:false},
  '6c8ff59690':{ver:'0.6.332',rewards:true,odds:true,solo:false},
  '109dfe8b29':{ver:'0.6.33',rewards:true,odds:true,solo:false},
  '84d26a2ecc':{ver:'0.6.32',rewards:true,odds:true,solo:false},
  '9e78ef7b17':{ver:'0.6.313',rewards:true,odds:true,solo:false},
  'ed54d3cde5':{ver:'0.6.313',rewards:true,odds:true,solo:false},
  'd2ae51c7ab':{ver:'0.6.312',rewards:true,odds:false,solo:false},
  '2c1dc664ea':{ver:'0.6.27',rewards:false,odds:false,solo:false},
  'a209244c0e':{ver:'0.6.252',rewards:true,odds:false,solo:false},
  '4fd8e4e847':{ver:'0.6.252-solo',rewards:false,odds:false,solo:true},
  '7babe62851':{ver:'0.6.252-solo',rewards:false,odds:false,solo:true},
  'c278bcb03f':{ver:'0.6.252-solo',rewards:false,odds:false,solo:true},
  'a81aa0cb63':{ver:'0.6.252-solo',rewards:false,odds:false,solo:true}
});
// Early bootstrap tags were checked independently of the bundle URL.
const buildVersions558=new Map([
  ['fcec65bbe0','0.6.353'],['ab134b0fa7','0.6.351'],['4683d5b759','0.6.35'],
  ['e2057e16bb','0.6.332'],['2c808b8f01','0.6.33'],['9e78ef7b17','0.6.32']
]);
for(const row of Object.values(AUDITED_BUNDLES558))if(row.build)buildVersions558.set(row.build,row.ver);
function auditClient558(src='',buildTag='',domOk=true){
  const m=/(?:^|[/])app[.]([0-9a-zA-Z_-]+)[.]js(?:[?#]|$)/.exec(String(src||''));
  const hash=m?m[1]:'';
  const entry=hash&&Object.hasOwn(AUDITED_BUNDLES558,hash)?AUDITED_BUNDLES558[hash]:null;
  const tagVersion=buildVersions558.get(buildTag);
  const mismatch=buildTag&&(entry?.build?buildTag!==entry.build:tagVersion&&tagVersion!==entry?.ver);
  const rec=mismatch?null:entry;
  const buildVer=hash&&!rec?'':tagVersion||'';
  const knownBuild=!!buildVer;
  const known=!!rec||knownBuild;
  const driftBlock=!!hash&&!known&&domOk===false;
  return {
    hash,
    build:String(buildTag||''),
    version:rec?.ver||(buildVer||(hash?'未登记':'本地环境')),
    known,
    rewardsCurrent:!!rec?.rewards,
    rewardsAllowed:!!(rec?.rewards||rec?.solo),
    oddsKnown:!!rec?.odds,
    solo252:!!rec?.solo,
    domOk:domOk!==false,
    driftBlock,
    label:rec?`${rec.ver} (${hash})`:knownBuild?`${buildVer} (${buildTag})`:hash?`未核构建 (${hash})`:'离线环境'
  };
}
function selfCheck558(data,snap,health){
  const d=data||{};
  const spCount=d.species?.sp?Object.keys(d.species.sp).length:0;
  const biomes=d.ug?.biomes||{},themeKeys=Object.keys(globalThis.PCP_NAMES.biome);
  // Legacy catalogs contain the original six. Reject partially updated catalogs.
  const expected=Object.keys(biomes).length===6?themeKeys.slice(0,6):themeKeys;
  const checks=[
    ['species',spCount>=721],
    ['moves',!!(Array.isArray(d.moves?.mv)&&d.moves.mv.length>=400&&d.moves.learn&&Object.keys(d.moves.learn).length>=721)],
    ['bloc',!!(d.bloc&&(d.bloc.bosses||d.bloc.steps)&&d.bloc.sp&&Object.keys(d.bloc.sp).length>=721)],
    ['ug',expected.every(b=>Object.hasOwn(biomes,b))],
    ['wild',!!(Array.isArray(d.wild?.ch)&&d.wild.ch.length>=40)],
    ['wx',typeof P.wildSky==='function'&&typeof P.stoneCalendar==='function'&&(!d.wx||!!d.wx.ch)],
    ['taste',!!(d.taste?.rules?.stats&&Object.keys(d.taste.rules.stats).length>=5)],
    ['meta',!!(d.meta?.game&&Array.isArray(d.meta?.sources))]
  ];
  const passed=checks.filter(([,ok])=>ok).length;
  const yellow=globalThis.PCC?.YELLOW;
  const yellowOk=Array.isArray(yellow)&&yellow.join(',')==='98,91,85,79,73,67';
  const compat=health?.compat558||auditClient558('','',true);
  const ok=passed===checks.length&&yellowOk&&!compat.driftBlock;
  const failed=checks.filter(([,v])=>!v).map(([k])=>k);
  const fallback=compat.driftBlock?'检测到未核客户端且关键节点变动，已回退只读建议并暂停自动点击':
    !ok?`数据表缺项（${failed.join('、')||'黄线表'}），已启用安全回退`:
    compat.hash&&!compat.known?`客户端 ${compat.label} 未在预演白名单，确定性预演自动收起，基础建议与锁闪正常`:'只读校验通过，不执行任何远程脚本';
  return {
    ok,
    passed,
    total:checks.length,
    spCount,
    yellowOk,
    compat,
    failed,
    fallback,
    line:`自检 ${passed}/${checks.length} 表${ok?' ✓':' ⚠'} · 黄线 98–67 ${yellowOk?'✓':'⚠'} · 客户端 ${compat.label}`
  };
}
function rechainUgRoute558(snap,rows,overrides=null){
  if(!Array.isArray(rows)||!rows.length)return [];
  const u=snap?.under;
  const open=!!u?.plateOpen;
  const hasPool=open&&Number.isInteger(u?.plateRemaining252)&&u.plateRemaining252>0;
  const seqOk=u?.seqKnown252!==false&&Number.isSafeInteger(u?.seq)&&u.seq>=0;
  const byBay=overrides instanceof Map?overrides:overrides&&typeof overrides==='object'?new Map(Object.entries(overrides).map(([k,v])=>[+k,v])):null;
  const steps=[];
  let barrier=null;
  const meta=rows.map((row,ix)=>{
    const ov=row&&Number.isInteger(row.bay)&&byBay?byBay.get(+row.bay):null;
    const team=Array.isArray(ov?.team)?ov.team:row?.team;
    const start=Number.isInteger(ov?.start)&&ov.start>=1?ov.start:(row?.start||1);
    const b=ov?.b!==undefined?ov.b:row?.b;
    const edited=!!ov&&(ov.edited===true||start!==(row?.start||1)||
      Array.isArray(row?.team)&&Array.isArray(team)&&(team.length!==row.team.length||team.some((x,j)=>String(x)!==String(row.team[j]))));
    const hasLoan=!!row?.guest||Array.isArray(team)&&team.some(x=>String(x).startsWith('f:'));
    const floor=Number.isInteger(ov?.floor)?ov.floor:(!edited&&!hasLoan&&row?.fixed252?.seq===(seqOk?u.seq+ix:-1)&&Number.isInteger(row?.fixed252?.floor)?row.fixed252.floor:null);
    if(!barrier){
      if(!seqOk)barrier={at:ix,reason:'缺派遣序号'};
      else if(!b)barrier={at:ix,reason:'洞穴主题待抽'};
      else if(!Array.isArray(team)||team.length!==3)barrier={at:ix,reason:'队伍未排满'};
      else if(hasLoan)barrier={at:ix,reason:'含好友借宠，不套自有固定序列'};
      else if(!Number.isInteger(floor)||floor<start-1)barrier={at:ix,reason:edited?'改队或起始层待重算楼层':'缺确定楼层'};
      else steps.push({start,last:floor});
    }
    return {bay:row?.bay,ix,b,start,floor,edited,hasLoan};
  });
  const chain=seqOk&&steps.length?P.ugPreviewChain(snap,steps):null;
  let remaining=hasPool?u.plateRemaining252:0;
  return meta.map((m,ix)=>{
    if(chain&&ix<chain.length){
      const loot=chain[ix];
      const before=hasPool?remaining:null;
      if(hasPool)remaining=Math.max(0,remaining-loot.plateRolls);
      return {...m,chained:true,plateStopped:false,plateBefore:before,plateRolls:loot.plateRolls,plateAfter:hasPool?remaining:null,loot};
    }
    return {
      ...m,
      chained:false,
      plateStopped:!!(hasPool&&barrier&&ix>=barrier.at),
      barrierReason:barrier?.reason||'条件待核',
      plateBefore:null,
      plateRolls:null,
      plateAfter:null,
      loot:null
    };
  });
}
function guardMismatch558(snap,prevSnap=null,compat=null){
  const domains={ug:null,candy:null,bloc:null,tower:null,casino:null};
  let staleSave=false;
  if(snap&&prevSnap&&P.ugOwner(snap)&&P.ugOwner(snap)===P.ugOwner(prevSnap)){
    const curAt=+snap.updatedAt||0,oldAt=+prevSnap.updatedAt||0;
    if(curAt>0&&oldAt>0&&curAt+1000<oldAt)staleSave=true;
    if(snap.under&&prevSnap.under&&snap.under.day===prevSnap.under.day){
      if(Number.isInteger(snap.under.sent)&&Number.isInteger(prevSnap.under.sent)&&snap.under.sent<prevSnap.under.sent)
        domains.ug='地下已派次数回退，暂停本批自动派遣';
    }
    for(const k of ['candy','bloc']){
      const a=snap[k],b=prevSnap[k];
      if(a?.played&&b?.played&&a.played===b.played&&Number.isInteger(a.runs)&&Number.isInteger(b.runs)&&a.runs<b.runs)
        domains[k]=(k==='candy'?'糖果工厂':'宝可方块')+'场次记录回退，暂停自动填队';
    }
    if(snap.tower?.bestWeek&&prevSnap.tower?.bestWeek&&snap.tower.bestWeek<prevSnap.tower.bestWeek)
      domains.tower='对战塔周记录早于上次读数，暂停采用旧周缓存';
    if(Number.isInteger(snap.casino?.coins)&&Number.isInteger(prevSnap.casino?.coins)&&
       Number.isInteger(snap.casino?.slotN)&&Number.isInteger(prevSnap.casino?.slotN)&&snap.casino.slotN<prevSnap.casino.slotN)
      domains.casino='游戏城局数回退，暂停当前机台批处理';
  }
  const clientDrift=!!compat?.driftBlock;
  const active=Object.entries(domains).filter(([,v])=>v);
  const summary=clientDrift?'客户端关键节点变动：已暂停自动操作，保留只读建议与野闪提醒':
    staleSave?'检测到较早时间戳旧档：暂停自动扣费操作，不回滚新记录':
    active.length?active.map(([,v])=>v).join('；'):'';
  return {staleSave,clientDrift,domains,activeCount:active.length+(staleSave?1:0)+(clientDrift?1:0),summary};
}
const SAFARI_TYPES558=['normal','fire','water','electric','grass','ice','fighting','poison','ground','flying','psychic','bug','rock','ghost','dragon','dark','steel','fairy'];
const TYPE_ZH558=globalThis.PCPCombatCore569?.TYPE_ZH||{normal:'一般',fire:'火',water:'水',grass:'草',electric:'电',ice:'冰',fighting:'格斗',poison:'毒',ground:'地面',flying:'飞行',psychic:'超能力',bug:'虫',rock:'岩石',ghost:'幽灵',dragon:'龙',dark:'恶',steel:'钢',fairy:'妖精'};
function parisResetUtc558(dayStr){
  for(const h of [22,23,0]){
    const base=Date.parse(dayStr+'T00:00:00Z')+(h===0?0:(h-24)*3600000);
    for(const delta of [-3600000,0,3600000,7200000]){
      const t=base+delta;
      if(P.ugDate(t)===dayStr&&P.ugDate(t-1000)!==dayStr)return t;
    }
  }
  return Date.parse(dayStr+'T00:00:00Z')-3600000;
}
function weekForecast558(snap,data,weekMap,now=Date.now()){
  const today=P.ugDate(now);
  const baseMs=Date.parse(today+'T12:00:00Z');
  const nextReset=parisResetUtc558(P.ugDate(baseMs+86400000));
  const resetBj=new Date(nextReset+28800000).toISOString().slice(11,16);
  const leftMs=Math.max(0,nextReset-now);
  const pct=globalThis.PCT;
  const curWeek=pct?.weekKey?pct.weekKey(now):today;
  const towerInfo=pct?.week477?pct.week477(curWeek,snap?.tower||null,snap?.tower?.bestFloor||0):null;
  const getSynced=day=>{
    const m=typeof weekMap?.get==='function'?weekMap.get(day):weekMap?.[day];
    if(m?.type&&Object.hasOwn(TYPE_ZH558,m.type))return {candy:TYPE_ZH558[m.type]+'系',synced:true};
    if(day===today&&snap?.program8?.day===today&&Object.hasOwn(TYPE_ZH558,snap.program8.candy))
      return {candy:TYPE_ZH558[snap.program8.candy]+'系',synced:true};
    return {candy:null,synced:false};
  };
  const days=[];
  for(let i=0;i<7;i++){
    const date=new Date(baseMs+i*86400000).toISOString().slice(0,10);
    const wd=new Date(date+'T12:00:00Z').getUTCDay();
    const wdLabel=['周日','周一','周二','周三','周四','周五','周六'][wd];
    const sy=getSynced(date);
    const blocToday=i===0&&snap?.program8?.day===today&&snap.program8.bloc?.boss?
      (data?.species?.sp?.[snap.program8.bloc.boss]?.n||('#'+snap.program8.bloc.boss)):null;
    const confirmed=[`巴黎零点换日（北京 ${resetBj}）`];
    const unknown=[];
    if(wd===2)confirmed.push('周二传说超级团体战轮换日（留意留队保护）');
    if(wd===1)confirmed.push('UTC 08:00（北京）对战塔换周重置'+(towerInfo?.themeText&&towerInfo.nextWeek===date?' · '+towerInfo.themeText.replace(/^下周 [^·]+· /,''):''));
    if(sy.synced)confirmed.push('糖果工厂：'+sy.candy+'（已同步）');
    else unknown.push('糖果工厂属性：待官方当日公布');
    if(blocToday)confirmed.push('宝可方块：'+blocToday+'（今日已同步）');
    else unknown.push('宝可方块首领与口味：待官方当日公布');
    unknown.push('六区日常与每日异色团战：换日后服务端刷新及个人抽取');
    days.push({offset:i,date,wd,wdLabel,tag:['今天','明天','后天'][i]||wdLabel,confirmed,unknown,syncedCandy:sy.candy});
  }
  let weatherHint='地区每小时天气与野生超级石窗口可按本地时钟确定推算（详见超级石与地图页）。';
  if(data?.wild?.ch&&snap?.story?.unlocked!=null){
    const ch=data.wild.ch.find(c=>c.i===(snap.story.chapter??0))||data.wild.ch[0];
    const r=ch?.routes?.find(x=>x.wild);
    if(ch&&r){
      const skyNow=P.wildSky(ch.i,r.nm,r.indoor,now,snap.roam,data.wx)||'常规';
      const skyNext=P.wildSky(ch.i,r.nm,r.indoor,now+3600000,snap.roam,data.wx)||'常规';
      const zh={rain:'雨天',storm:'雷暴',sun:'晴天',snow:'下雪',breeze:'微风',gale:'强风',fog:'浓雾'};
      weatherHint=`当前章节（${ch.label}）本小时天气：${zh[skyNow]||skyNow} → 下小时：${zh[skyNext]||skyNext}（固定序列可确认）。`;
    }
  }
  const yellow=globalThis.PCC?.YELLOW||[98,91,85,79,73,67];
  const mons=Array.isArray(snap?.mons)?snap.mons:[];
  const trainCand=mons.filter(m=>m&&!String(m.u).startsWith('f:')&&Number.isInteger(m.r)&&m.r>=0&&m.r<=5&&(m.r<5||(m.l||1)<100))
    .sort((a,b)=>(b.r||0)-(a.r||0)||(b.l||1)-(a.l||1))[0];
  const spName=m=>data?.species?.sp?.[m.i]?.n||('#'+m.i);
  const trainLine=trainCand?
    `提前培养备战：优先储备高阶主力（如 ${(trainCand.s?'✨':'')+spName(trainCand)} 现 ${trainCand.r||0} 阶 Lv.${trainCand.l||1}，本阶黄线 ${yellow[trainCand.r||0]} 级），等当日糖厂/方块公布或周二团战核实阵容后再定向投糖，不盲喂未公布属性。`:
    '提前培养备战：主力已满阶满级或待同步，建议保留神奇糖预留额，待新一日属性公布后再按需分配。';
  const nearReset=leftMs<=3*3600000;
  const hasTueSoon=days.slice(0,2).some(d=>d.wd===2);
  const lendUsed=snap?.ugLend440?.counts?Object.values(snap.ugLend440.counts).reduce((a,b)=>a+(+b||0),0):0;
  const giftLine=(nearReset?`距巴黎换日仅剩约 ${Math.max(1,Math.ceil(leftMs/60000))} 分钟（北京 ${resetBj}）：`:hasTueSoon?'临近周二传说超级团体战：':'每日好友礼物与借宠额度提醒：')+
    `每位好友每日最多可借 3 次${lendUsed?`（今日已记录借用 ${lendUsed} 次）`:''}；建议优先保留好友礼物互动与高亲密好友借宠名额给高难团战（第 6 档异色捕捉/精英）或地下冲层，未确认阵容前勿提前耗尽同好友额度。`;
  const w736=snap?.world736;
  const arceusNote=snap?.client640?(!w736?.n||w736.stale?'阿尔宙斯 · 本期进度待同步，打开游戏内世界首领页后再查看。':
    '阿尔宙斯 · 第 '+w736.n+' 期 · '+(w736.left?(w736.two?'第二面':'第一面')+'护盾还可出战 '+w736.left+' 次':
    w736.stage==='capture'?(!w736.ready?'先完成普通捕获战':w736.second?'可查看精英和异色进度':'等待第二面护盾进展'):w736.stage==='shield'?'今日出战次数已用完':'本期已结束')):
    '世界首领（阿尔宙斯）· 以游戏世界首领页的当期进度为准。';
  return {
    today,
    resetBj,
    leftMs,
    weatherHint,
    towerTheme:towerInfo?.themeText||'对战塔下周主题按 UTC 周一规则推算',
    arceusNote,
    trainLine,
    giftLine,
    days
  };
}
Object.assign(P,{routes7,passengers,sessionStats,audit7,AUDITED_BUNDLES558,auditClient558,selfCheck558,rechainUgRoute558,guardMismatch558,weekForecast558});
})(typeof window!=='undefined'?window.PCP:globalThis.PCP);

// World trade v0.6.26. Public tier statistics and inventory only.
(function(P){
const MINUTE=60000,quest=new Set([442,479,47901,47902,47903,47904,47905,636,637,610,611,612,17201]);
const paris107=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Paris'});
// The four base-stat revisions also change normal NPC prices. Keep the
// verified old weights for the previous board and its existing forecasts.
const marketValues736={184:0.7115826906440617,289:4.178569794048356,308:0.782147812117377,660:0.7680020089204495};
const scores736=new WeakMap();
function marketScores736(score){
  if(!score)return score;
  if(!scores736.has(score)){
    const copy={...score};
    for(const id in marketValues736)if(id in copy)copy[id]=marketValues736[id];
    scores736.set(score,copy);
  }
  return scores736.get(score);
}
function marketTier736(id,tiers,modern){
  return (+id===287||+id===288)&&tiers?.[id]!=null?(modern?1:2):tiers?.[id];
}
Object.assign(P,{marketScores736,marketTier736});
function tradeState107(s,data,now=Date.now()){
  const day=paris107.format(now),state=s?.trade107||{},offers=state.offers||[];
  const caps=[2+['Maître Johto','Maître Sinnoh','Maître Kalos'].filter(k=>s?.story?.badges?.includes(k)).length,2,1];
  const counts=caps.map((_,i)=>state.day===day?Math.max(0,Math.floor(+state.used?.[i]||0)):0);
  const pending=[0,0,0],check=[];
  for(const o of offers){
    const b=data.sp?.[o.id]?.b||o.id,raw=marketTier736(b,data.market72?.tiers,s?.client640);
    if(!Number.isInteger(raw)||raw<0||raw>5){check.push(o.id);continue}
    const t=Math.min(2,raw);
    if(o.day&&o.day!==day)continue;
    pending[t]++;
    if(counts[t]+pending[t]>caps[t])check.push(o.id);
  }
  const wishes=state.wishes||[];
  const normal=wishes.filter(x=>!x.shiny),shiny=wishes.filter(x=>x.shiny);
  const patterns=offers.map(o=>o.want).filter(id=>id!==666&&data.sp?.[id]?.b===666);
  const shinyConcurrentUsed=offers.length,concurrentMax=3;
  const concurrentUsed=Number.isInteger(state.totalOffers)&&state.totalOffers>=0?Math.max(shinyConcurrentUsed,state.totalOffers):shinyConcurrentUsed;
  const concurrentLeft=Math.max(0,concurrentMax-concurrentUsed);
  return {day,caps,counts,pending,check,patterns,normal,shiny,concurrentMax,concurrentUsed,concurrentLeft,shinyConcurrentUsed,left:caps.map((n,i)=>Math.max(0,n-counts[i]-pending[i]))};
}
P.tradeState107=tradeState107;
// TRADE-MARKET / TRADE027 (0.6.332): separate public high-demand commitment from
// unknown/no-demand listings, and classify every posted order for quota
// accounting. active = provisional quota hold; completed = final consumed;
// expired = natural expiry (fee refunded); active withdrawals lose the paid
// fee. Sending is in transit and holds no quota. Never fabricate a future
// quote for a demand level that has no deterministic commitment window.
function tradeDemand107(dem,at,now=Date.now()){
  if(dem===3)return {demand:'high',commitMin:(Number.isFinite(at)&&at>=announcement563)?120:30,known:true};
  if(dem==null)return {demand:'unknown',commitMin:0,known:false};
  return {demand:['none','low','demand','high'][dem]||'unknown',commitMin:0,known:false};
}
function tradeLedger107(S,data,now=Date.now()){
  const day=paris107.format(now);
  const badges=(S&&S.adv&&Array.isArray(S.adv.badges))?S.adv.badges:[];
  const caps=[2+['Maître Johto','Maître Sinnoh','Maître Kalos'].filter(k=>badges.includes(k)).length,2,1];
  const tierOf=id=>{const b=data?.sp?.[id]?.b||id,raw=marketTier736(b,data?.market72?.tiers,S?.client640);return Number.isInteger(raw)&&raw>=0&&raw<=5?Math.min(2,raw):-1};
  const sameDay=(S&&S.worldDay&&S.worldDay.d)===day;
  const used=sameDay&&S&&S.worldReset1912&&Array.isArray(S.worldDay?.ns)?S.worldDay.ns.slice(0,3).map(x=>Math.max(0,Math.floor(+x||0))):[0,0,0];
  const active=[0,0,0],completed=[0,0,0],expired=[0,0,0],cancelled=[0,0,0],sending=[0,0,0];
  const offers=[];
  for(const o of [...(Array.isArray(S&&S.worldOuts)?S.worldOuts:[]),...(S&&S.tradeOut?[S.tradeOut]:[])]){
    if(!o||!o.mon||!Number.isInteger(o.mon.id))continue;
    const t=tierOf(o.mon.id),statusRaw=typeof o.status==='string'?o.status:'';
    let status;
    if(o.sending)status='sending';
    else if(o.settled||o.accepted||statusRaw==='settled'||statusRaw==='accepted')status='completed';
    else if(o.cancelled||o.rejected||['cancelled','canceled','rejected','declined','withdrawn'].includes(statusRaw))status='cancelled';
    else if(statusRaw==='expired'||(Number.isFinite(o.expires)&&o.expires>0&&o.expires<=now))status='expired';
    else status='active';
    if(t>=0){
      const oDay=typeof o.day==='string'?o.day:null;
      if(status==='active'){if(oDay==null||oDay===day)active[t]++}
      else if(status==='completed')completed[t]++;
      else if(status==='expired')expired[t]++;
      else if(status==='cancelled')cancelled[t]++;
      else sending[t]++;
    }
    const paidFee=P.tradePaidFee611(o);
    offers.push({id:o.id!=null?String(o.id):'',monId:o.mon.id,status,tier:t,day:o.day||null,expires:Number.isFinite(o.expires)?Math.round(+o.expires):0,
      paidFee,cancelLossFee:status==='active'?paidFee:null});
  }
  const left=caps.map((n,i)=>Math.max(0,n-used[i]-active[i]));
  return {day,caps,used,completed,active,expired,cancelled,sending,pending:active.slice(),left,offers,concurrentUsed:offers.filter(x=>x.status==='active').length};
}
P.tradeDemand107=tradeDemand107;
P.tradeLedger107=tradeLedger107;
function sequence221(key){
  let n=2166136261;
  for(let i=0;i<key.length;i++)n=Math.imul(n^key.charCodeAt(i),16777619);
  return ()=>{
    n=(n+0x6d2b79f5)|0;
    let x=Math.imul(n^(n>>>15),n|1);
    x^=x+Math.imul(x^(x>>>7),x|61);
    return ((x^(x>>>14))>>>0)/4294967296;
  };
}
function climate221(hour){
  if(hour===Date.UTC(2026,11,19,15)/3600000)return 3;
  let r=sequence221('mood:'+hour)();
  for(const [j,p] of [.15,.6,.2,.05].entries()){if(r<p)return j;r-=p}
  return 1;
}
// The hourly market and posted orders use the same board mood.
P.marketSequence221=sequence221;
P.marketClimate221=climate221;
// WebExtension storage and the userscript both round-trip JSON. Keep hour
// buckets of integers instead of retaining thousands of small offer objects.
const marketHour718=3600000;
// A length divisible by six alone misses whole lost rows and changed flags.
// Keep the check on each block so rolling the window doesn't re-pack it.
function marketCheck718(v){
  let check=v.length;
  for(let i=0;i<v.length;i++)check=(Math.imul(check,31)+v[i])|0;
  return check;
}
P.packMarket718=({now,until,rows})=>{
  const count=Math.ceil((until-now)/marketHour718);
  if(!Number.isSafeInteger(now)||!Number.isSafeInteger(until)||count<1||count>4)return null;
  const blocks=Array.from({length:count},(_,i)=>({at:now+i*marketHour718,values:[]}));
  for(const r of rows){
    const b=blocks[Math.floor((r.at-now)/marketHour718)];
    const flags=r.tier|(r.shiny<<2)|(r.wish<<3)|(r.any<<4)|(r.can<<5)|(r.missing<<6);
    b.values.push(r.at-b.at,r.end-r.at,r.id,r.want,flags,Math.round(r.minScore*100));
  }
  for(const b of blocks)b.check=marketCheck718(b.values);
  return {now,until,blocks};
};
P.marketBlocks718=(data,from,until)=>{
  if(!data||data.now!==from||data.until!==until||!Array.isArray(data.blocks)||
     data.blocks.length!==Math.ceil((until-from)/marketHour718)||data.blocks.length>4||!data.blocks.length)return false;
  for(let j=0;j<data.blocks.length;j++){
    const block=data.blocks[j],v=block?.values;
    if(block?.at!==from+j*marketHour718||!Array.isArray(v)||v.length%6)return false;
    for(let i=0;i<v.length;i+=6){
      for(let k=i;k<i+6;k++)if(!Number.isSafeInteger(v[k])||v[k]<0)return false;
      if(v[i]>=marketHour718||block.at+v[i]>=until||(i&&v[i]<v[i-6])||!v[i+1]||v[i+1]>4*marketHour718||
         v[i+4]>127||(v[i+4]&3)===3)return false;
    }
    if(block.check!==marketCheck718(v))return false;
  }
  return true;
};
// A rolled "wish" is a source of offers. The player's actual stars also
// include ordinary rolls of that exact form and colour, never mystery IDs.
P.marketWishes740=wishes=>{
  const keys=new Set();
  for(const w of wishes||[])if(Number.isSafeInteger(w?.id)&&w.id>0)keys.add(w.shiny?-w.id:w.id);
  return keys;
};
P.marketSlice718=(data,from,until,wishes)=>{
  const rows=[],hours=[];
  for(let h=Math.floor(from/marketHour718);h*marketHour718<until;h++)hours.push({at:h*marketHour718,level:climate221(h)});
  if(wishes?.size===0)return {now:from,until,hours,rows};
  for(const {at:base,values:v} of data.blocks){
    if(base>=until)break;
    for(let i=0;i<v.length;i+=6){
      const at=base+v[i],end=at+v[i+1],flags=v[i+4];
      if(at>=until)break;
      // Keep still-live listings from the beginning of this hour.
      if(end<=from||wishes&&!wishes.has(flags&4?-v[i+2]:v[i+2]))continue;
      rows.push({at,end,tier:flags&3,id:v[i+2],shiny:!!(flags&4),wish:!!(flags&8),
        want:v[i+3],any:!!(flags&16),can:!!(flags&32),minScore:v[i+5]/100,missing:!!(flags&64)});
    }
  }
  return {now:from,until,hours,rows};
};
const WORLD_SHINY563='gLWI9HhNPYPWXQSLLJVgVWaWYORSSLFfZWNLZWKLIJTQSYaVVZYZbMNdWdXeZZXULUTSZRXOOFL7URhgcdccdUVhkQVSQJnbYXZUWbgXXVVfTQfVcbXeZOWQMXSbeTdWABKnSQNSNTRSOZe---SFN--WNRIHCNFPZdXZcdbZFYaTMLbXZaedZXRPbNZVXbMSZckJQYVXgZeZabZdefiPUgUbUadUMUVXcZWggRWVAcadSVXUeS---WGV---aKMPFITKMSYTYdZWXgTPOcWYccKOYXZZXUaeFgUYaXXXWVOZSWfihebVOklYeeaUVabaVQXPZcZbYTJYVPKWZSQbXZgYWOMQKKHSabYaVLTeXcVPOSUWYfYaHLaDU----------ZLOJEAVHOTLLVaYgZRMSXeSLLaUVTXZLPaaUTWTMSNUXcYVfnRSWWWZgXFRXecYYVVQSXebRhdQbZcVVQaYRWOLIOUTZf---------------XIKOEEZMMVZbYZVYVVVVUVaaXMJWUcUSVTcPccaakQTOQdKTUNKOROKZMIIUWTbScfaQNPMYOMMMJLJNHJMLISdUQLYVXYoKRWUQVVejXRRdWUTSVXbaIMWPSYLbLRRYXdTTOOKXOXWDPVS------------VTTaRJdVVYTQUJWVVVWYVTTVaVUYVgWURTUSOPYVSKXVSRaRZUJTVUjWUTeZVSYWRN------';
const B62_563='0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
const KALOS_SINCE563=Date.parse('2026-12-07');
const shinyPop563=new Map();
function shinyLast563(now=Date.now()){
  const days=Math.max(0,Math.floor((now-KALOS_SINCE563)/864e5));
  return 1+2*Math.pow(.5,days/18);
}
function shinyScore563(baseId,now=Date.now()){
  const id=+baseId;
  if(!shinyPop563.has(id)){
    const idx=B62_563.indexOf(WORLD_SHINY563[id-1]||'-');
    shinyPop563.set(id,idx<0?1:Math.exp(idx/61*3.6-1.8));
  }
  return shinyPop563.get(id)*(id>=650&&id<=721?shinyLast563(now):1);
}
P.shinyLast563=shinyLast563;
P.shinyScore563=shinyScore563;
const speeds409=[.6,1,1.6,2.5],levels409=['冷清','平稳','活跃','火爆'];
P.tradeHours409=(now=Date.now())=>{
  const start=Math.floor(now/3600000);
  const hh=h=>String((h+8)%24).padStart(2,'0');
  const cells=[];
  let peak='';
  for(let n=0;n<24;n++){
    const h=start+n,level=climate221(h);
    if(n<6)cells.push({time:hh(h)+'–'+hh(h+1),level,name:levels409[level],speed:speeds409[level]});
    if(level===3&&!peak){
      const day=(start+8)%24+n>=24?'明天 ':'';
      peak=n===0?'现在火爆':day+hh(h)+':00 起火爆';
    }
    if(n>=5&&peak)break;
  }
  return {cells,peak};
};
function orderRoll409(id,step){
  let v=2166136261;
  for(const ch of id+':'+step)v=Math.imul(v^ch.charCodeAt(0),16777619);
  v=Math.imul(v^(v>>>15),2246822507);
  return ((v^(v>>>13))>>>0)/4294967296;
}
// A timestamp predicts the NPC decision only. Zero means no match before
// expiry. Null means the record does not contain a complete decision.
const orderMemo409=new Map();
function decision409(o){
  if(!o.world||o.sending||!o.mon||!Number.isSafeInteger(o.expires)||o.expires<=0)return null;
  if(o.no===true)return 0;
  if(o.ready){
    if(!Number.isFinite(o.ready)||o.ready<0||o.ready>=o.expires)return null;
    if(o.ask!=null&&o.no==null){
      if(!Number.isFinite(o.ask)||!Number.isFinite(o.roll))return null;
      const mood=[.3,1,2,3][climate221(Math.floor(o.ready/3600000))];
      if(o.roll>=Math.min(.95,o.ask*mood))return 0;
    }
    return o.ready;
  }
  if(!o.mon.shiny)return o.ready===0?0:null;
  if(o.no!=null||!o.id||!Number.isSafeInteger(o.at)||o.at<=0||o.at>=o.expires||
    !Number.isFinite(o.tx)||o.tx<=0||!Number.isFinite(o.tp)||o.tp<0||
    [o.t0,o.tf,o.tr,o.tt,o.ta].some(x=>x!=null&&(!Number.isFinite(x)||x<0)))return null;
  const key=JSON.stringify([o.id,o.at,o.expires,o.t0,o.tx,o.tp,o.tf,o.tr,o.tt,o.ta,o.sure]);
  if(orderMemo409.has(key))return orderMemo409.get(key);
  const limit=o.expires-5*MINUTE,goal=o.tt?o.at+o.tt*MINUTE:Infinity;
  let t=o.at,value=null;
  for(let step=0;step<1000;step++){
    const speed=speeds409[climate221(Math.floor(t/3600000))];
    t+=((step===0&&o.t0)||o.tx)*MINUTE/speed;
    if(o.sure&&t>Math.min(goal,limit)){value=Math.round(Math.min(goal,limit));break}
    if(t>limit){value=0;break}
    const p=Math.max(o.tp,(o.tf??o.tp)*(o.tr??0)**step)*(t>goal?o.ta??1:1);
    if(orderRoll409(o.id,step)<p){value=Math.round(t);break}
  }
  if(orderMemo409.size>=8)orderMemo409.delete(orderMemo409.keys().next().value);
  orderMemo409.set(key,value);
  return value;
}
P.npcTime409=decision409;
P.npcOrders409=function(S,s,data,now=Date.now()){
  const rows=[],active=new Set(),quota=new Map();
  for(const o of [...(Array.isArray(S.worldOuts)?S.worldOuts:[]),S.tradeOut]){
    if(!o?.world||!o.mon||o.sending||o.accepted||o.rejected||o.cancelled||o.settled||
      ['accepted','rejected','declined','cancelled','canceled','settled','expired'].includes(o.status)||
      !o.id||active.has(o.id))continue;
    active.add(o.id);
    const target=o.want===0?o.anyId:o.want,at=decision409(o);
    let state=at==null?'unknown':at===0?'none':'match';
    if(at>0){
      if(!target)state=o.want===0&&o.anyId===null?'target':'unknown';
      else if(!data?.sp?.[target])state='unknown';
    }
    rows.push({key:o===S.tradeOut?'':String(o.id),id:o.mon.id,shiny:!!o.mon.shiny,
      state,at,expires:o.expires,day:o.day||null,sourceAt:o.at});
  }
  if(!rows.some(r=>r.shiny&&r.state==='match'))return rows;
  const caps=tradeState107(s,data,now).caps;
  // Unprocessed orders that are already due are checked in their saved order.
  const queue=rows.filter(r=>r.shiny&&r.state==='match').sort((a,b)=>Math.max(now,a.at)-Math.max(now,b.at));
  for(const row of queue){
    const when=paris107.format(Math.max(now,row.at));
    if(row.day&&row.day!==when)continue;
    const base=data.sp[row.id]?.b||row.id,raw=marketTier736(base,data.market72?.tiers,s?.client640);
    if(!Number.isInteger(raw)||raw<0||raw>5){row.state='unknown';continue}
    const tier=Math.min(2,raw),key=when+'|'+tier,used=S.worldReset1912&&S.worldDay?.d===when?S.worldDay?.ns?.[tier]:0;
    if(!Number.isInteger(used)||used<0){row.state='unknown';continue}
    const n=quota.get(key)??used;
    if(n>=caps[tier])row.state='cap';
    else quota.set(key,n+1);
  }
  return rows;
};
const orderClock409=new Intl.DateTimeFormat('zh-CN',{timeZone:'Asia/Shanghai',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'});
P.npcText409=(row,now=Date.now())=>{
  if(!row)return '';
  // The game checks a due match before handling expiry, even after catch-up.
  if(row.expires>0&&now>=row.expires&&row.state!=='match')return '已到期，等游戏结算';
  if(row.state==='none')return '到期前不会有 NPC 接单';
  if(row.state==='cap')return '今天这档次数已用完，预计退回';
  if(row.state==='target')return '没有可换的目标，预计退回';
  if(row.state!=='match'||!(row.at>0))return '暂时算不出接单时间';
  const left=Math.ceil((row.at-now)/1000);
  if(left<=0)return '已到预计接单时间，等游戏结算';
  const wait=(left>=60?Math.floor(left/60)+' 分 ':'')+left%60+' 秒';
  const tomorrow=Math.floor((row.at+28800000)/86400000)>Math.floor((now+28800000)/86400000);
  return '预计 '+(tomorrow?'明天 ':'')+orderClock409.format(row.at)+' 接单 · 还剩 '+wait;
};

// Use only the posted label and clock. Older clients may remain open after the
// announcement, so even for newer timestamps this is a check, never a receipt.
const announcement221=Date.parse('2026-12-20T05:11:51+08:00');
const announcement563=Date.parse('2026-12-26T05:20:00+08:00');
P.tradeNotes221=(offers,now=Date.now())=>(offers||[]).map(({id,dem,tt,at,expires,npc409})=>{
  if(npc409)return {id,checkAt:0,late:false,mins:0,winTxt:'',text:P.npcText409(npc409,now)};
  const label=['无人需求','低需求','有需求','高需求'][dem]||'需求未知';
  const mins=Number.isFinite(tt)&&tt>0?tt:(at>=announcement563?120:30);
  const checkAt=dem===3&&at>=announcement221&&at<=now&&expires-at===180*MINUTE?at+mins*MINUTE:0;
  const expired=expires>0&&expires<=now,late=!!checkAt&&now>=checkAt&&!expired;
  const winTxt=mins===120?'2 小时':mins+' 分钟';
  const text=expired?'已到期，核对退回与手续费':late?'已满 '+winTxt+'，请核对成交记录':
    checkAt?'待成交 · 新版规则为 '+winTxt+'内成交':'待成交 · 用时未知';
  return {id,checkAt,late,mins,winTxt,text:label+' · '+text};
});
P.tradeQuota221=t=>t.left.map((v,i)=>(i+1)+' 档　剩 '+v+'/'+t.caps[i]+' · 成交 '+t.counts[i]+' · 暂占 '+t.pending[i]);
P.tradeRule221='巴黎零点刷新 · 最多同挂 3 笔（含普通），当日在途暂占额度，成交才扣次；撤回或到期退回不扣额度，跨日成交不占新日额度。';

// Compare mutually exclusive offers jointly. Search is bounded on large markets.
function choose140(entries,left,slots,now){
  const variants=new Map();
  for(const row of entries){
    if(row.end<=now||!left[row.t]||!row.give||row.addWish&&!slots)continue;
    const k=[row.id,row.give.uid,row.addWish||0].join('|');
    const old=variants.get(k);
    if(!old||old.at>row.at)variants.set(k,row);
  }
  const sorted=[...variants.values()].sort((a,b)=>b.weight-a.weight||a.at-b.at);
  let beam=[{picks:[],score:0}],partial=false;
  for(const r of sorted){
    const added=[];
    for(const state of beam){
      const a=state.picks;
      if(a.some(x=>x.id===r.id||x.give.uid===r.give.uid||x.key===r.key)||a.filter(x=>x.t===r.t).length>=left[r.t])continue;
      if(r.addWish&&new Set([...a.map(x=>x.addWish).filter(Boolean),r.addWish]).size>slots)continue;
      const family=r.first&&!a.some(x=>x.family===r.family);
      added.push({picks:[...a,r],score:state.score+r.weight+(family?500:0)});
    }
    if(!added.length)continue;
    beam.push(...added);beam.sort((a,b)=>b.score-a.score);
    if(beam.length>128){partial=true;beam.length=128}
  }
  return {partial,picks:beam[0].picks.sort((a,b)=>a.at-b.at)};
}
P.chooseTrade140=choose140;
function end140(now){
  let lo=Math.floor(now/MINUTE),hi=lo+26*60;
  const day=paris107.format(now);
  while(hi-lo>1){const mid=(lo+hi)>>1;if(paris107.format(mid*MINUTE)===day)lo=mid;else hi=mid}
  return hi*MINUTE;
}
P.marketEnd140=end140;
P.verifyTrade140=(log,real,now)=>{
  if(!real.key||real.group||!Number.isSafeInteger(real.id)||!Number.isSafeInteger(real.want))return false;
  const old=log.get(real.key);
  if(!old||old.checked||old.at>now||old.end<=now||old.forecast>=old.at)return false;
  old.checked=true;old.ok=old.id===real.id&&old.want===real.want&&old.any===real.any;
  return true;
};

// v0.6.272 aggregate base weight only. Eligibility is decided by the visible game offer.
P.tradeStats210=(ids,tier,recorded)=>{
  const groups=Array.from({length:3},()=>({size:0,seen:0,attempt:null}));
  for(const id of ids){
    const g=groups[tier(id)];if(!g)continue;
    g.size++;if(recorded.has(id))g.seen++;
  }
  for(const g of groups)if(g.size)g.attempt=.1*Math.max(.15,g.seen/g.size);
  return groups;
};
function market72(raw,D,now=Date.now(),minutes=60,radar=false,daily=false){
  const S=P.unpack(raw),data=D.species,{butterflies}=data.market72;
  const score=S.client640&&D.market221?.score?marketScores736(D.market221.score):data.market72.score;
  const sp=data.sp,base=id=>sp[id]?.b??id,tier=id=>marketTier736(base(id),data.market72.tiers,S.client640)??2;
  const snap=P.slim(S,{client640:S.client640}),owned=new Set(snap.dexShiny||[]);
  const normal=id=>S.dex?.[id]?.n===1||S.dex?.[base(id)]?.n===1;
  const unlocked=id=>!quest.has(id)||id!==17201&&(S.dex?.[id]?.n===1||S.client640&&P.tradeQuest736(id,S));
  // World offers include quest species even before the trainer may exchange them.
  const regions=new Set(['kanto',...(S.travel?.to||[])]);
  const region=id=>id<=151?'kanto':id<=251?'johto':id<=386?'hoenn':id<=493?'sinnoh':id<=649?'unova':'kalos';
  const ids=Object.keys(score).map(Number).filter(i=>regions.has(region(i)));
  const pool=new Set(ids);
  const forms=new Map();
  for(const [id,b] of data.forms){
    if(!pool.has(b)||sp[id]?.m&&b!==710&&b!==711||id===17201||b===666)continue;
    if(!forms.has(b))forms.set(b,[b]);forms.get(b).push(id);
  }
  forms.set(666,butterflies);
  const trade=tradeState107(snap,data,now),{day,caps,left}=trade,wishes=trade.shiny;

  const team=new Set(S.team||[]),held=new Set(),stock=new Map(),reserve=new Map();
  const monsters=[...(S.mons||[]),...(S.pension?.mons||[]).map(p=>p.mon).filter(Boolean)];
  const busy=new Set(snap.mons.filter(m=>m.w!=='box').map(m=>m.u));
  const reserved140=new Set([...Object.values(snap.eventTeams||{}).flat(),...team,S.buddy?.uid].filter(v=>v!=null).map(String));

  for(const m of monsters){
    if(!score[base(m.id)]||!unlocked(m.id)||sp[m.id]?.m&&![710,711].includes(base(m.id))||m.fav||m.shiny&&m.id===132||team.size===1&&team.has(m.uid))continue;
    held.add(m.id);
  }
  for(const m of S.mons||[]){
    if(!m.shiny||!m.uid||!held.has(m.id)||m.id===132||busy.has(m.uid)||m.where&&m.where!=='box')continue;
    reserve.set(m.id,(reserve.get(m.id)||0)+1);
    if(m.rank||m.fav||reserved140.has(String(m.uid))||m.locked||m.protected||m.noEgg||m.where&&m.where!=='box'||m.td>now||Object.values(m.taste||{}).some(Number)||Object.values(m.taste?.up||{}).some(Number))continue;
    const iv=Object.values(m.ivs||{}).map(Number);
    const quality=iv.length?iv.reduce((x,y)=>x+y,0)/iv.length:15.5;
    const cost=score[base(m.id)]*(1+m.level/100+quality/31);
    if(!stock.has(m.id)||stock.get(m.id).cost>cost)stock.set(m.id,{id:m.id,level:m.level,cost,uid:m.uid});
  }
  const safe=[...stock.values()].filter(m=>reserve.get(m.id)>1).sort((a,b)=>a.cost-b.cost);
  const spare=(id,want)=>safe.find(m=>want?m.id===want:tier(m.id)===tier(id)&&m.id!==id&&m.id!==base(id));
  // Forms count once toward tier coverage, individually for a wish.
  const seenBase=new Set([...owned].map(base));
  const stats=P.tradeStats210(ids,tier,seenBase);
  // Same predicate as shinyGot: a form registers its species, never siblings.
  for(const id of seenBase)owned.add(id);
  const targets=ids.flatMap(id=>forms.get(id)||[id]);
  const candidates=new Set(targets);
  const rows=[],ranked=[],until=end140(now);
  const wild=P.encounterBest(D.wild,snap.story?.unlocked??0);
  const parents=new Set();
  const root=id=>{for(let j=0;j<5;j++){const from=D.evo?.from?.[id]?.[0]?.from;if(!from)break;id=from}return id};
  for(const m of monsters)if(m.shiny&&!m.noEgg)parents.add(root(base(m.id)));
  const scores=new Map();
  const compare=id=>{
    if(scores.has(id))return scores.get(id);
    const b=base(id),family=root(b),rate=wild.get(id)||wild.get(b),egg=family===b&&!(D.breed.noEgg||[]).includes(b);
    const prob=egg?(parents.has(b)?D.breed.shinyParent:D.breed.shiny):0;
    const cr=D.capture?.[id]||D.capture?.[b]||[120,0],special=P.autoTargets.includes(id);
    const chance=rate||wild.get(family),rare=P.sniperScore72(chance||.0005,cr[1]?3/255:cr[0]*.6/255,special,quest.has(id)||special,parents.has(family),false);
    const common=[1,4,7,152,155,158,252,255,258,387,390,393,495,498,501,650,653,656,113,570].includes(b);
    const hard=!common&&(special||!!chance&&chance<.001||rare>=55&&(!chance||chance<.05));
    const cost8=P.rarity8(rate,cr[1]?3/255:cr[0]*.6/255,D.pace8,D.wild.shinyRate);
    const result={hard,rare,cost8,wild:rate?Math.round(1/(rate*D.wild.shinyRate)):null,eggs:prob?Math.ceil(Math.log(.5)/Math.log1p(-prob)):null};
    scores.set(id,result);return result;
  };
  const priority=id=>{
    const alt=compare(id);
    return 15*tier(id)+alt.rare+(alt.eggs&&alt.eggs<50?-35:0)+(quest.has(id)?20:0);
  };
  const wished=new Set(wishes.map(w=>w.id));
  const missing=targets.filter(id=>id!==132&&!owned.has(id)&&unlocked(id)&&left[tier(id)]);
  const priorityById=new Map(missing.map(id=>[id,priority(id)]));
  const recommend=missing.filter(id=>!wished.has(id)&&compare(id).hard).sort((a,b)=>priorityById.get(b)-priorityById.get(a)||a-b)
    .slice(0,Math.max(0,5-wishes.length)).map(id=>({id,shiny:true}));
  let dailyPlan;
  if(daily&&!S.link){
    const families=new Set([...owned].map(i=>root(base(i)))),children=new Map();
    for(const [id,ways] of Object.entries(D.evo.from||{}))for(const edge of ways){
      if(!children.has(edge.from))children.set(edge.from,[]);
      children.get(edge.from).push(+id);
    }
    const facts=new Map();
    function info(id){
      if(facts.has(id))return facts.get(id);
      const b=base(id),family=root(b),alt=compare(id),first=!families.has(family);
      const more=new Set(),expanded=new Set([b]),queue=[b];
      while(queue.length){
        for(const next of children.get(queue.shift())||[]){
          if(expanded.has(next))continue;
          expanded.add(next);queue.push(next);
          if(!owned.has(next)&&pool.has(next)&&!sp[next]?.m)more.add(next);
        }
      }
      const hatch=family!==b&&!owned.has(family)&&!sp[b]?.L&&!D.breed.noEgg?.includes(family);
      const factsForId={family,first,more:[...more],hatch,hours:alt.cost8?.hours||null};
      facts.set(id,factsForId);return factsForId;
    }
    const used=new Set(),room=left.slice(),list=[];
    const stockByTier=[[],[],[]];
    for(const g of safe)stockByTier[tier(g.id)]?.push(g);
    for(const id of missing)if(!families.has(root(base(id))))priorityById.set(id,priorityById.get(id)+500);
    const value=id=>priorityById.get(id);
    for(const id of missing.sort((a,b)=>value(b)-value(a)||a-b)){
      const t=tier(id);
      if(!room[t])continue;
      const give=stockByTier[t].find(g=>!used.has(g.uid)&&base(g.id)!==base(id));
      if(!give)continue;
      used.add(give.uid);room[t]--;list.push({id,give,t,...info(id)});
    }
    dailyPlan={until,actual:{picks:[]},joint:{picks:[]},add:recommend,list};
  }
  return {dailyPlan,stats,candidates,rows,ranked,left,caps,wishes,trade,recommend:dailyPlan?.add||recommend.slice(0,Math.max(0,5-wishes.length)),safe,compare,day,side:!!S.link,owned,normal,unlocked,spare,tier};
}
const dailyEvents488=[['candy','🍬','工厂'],['bloc','🧁','方块']];
let worldHour201;
P.dailyTiles=(s,now=Date.now())=>{
  if(!s||s.lockOnly)return [];
  const day=P.ugDate(now),badges=s.story?.badges||[],list=[];
  function add(key,tab,icon,name,value,max,detail){
    const pct=max?Math.round(100*Math.min(max,Math.max(0,value))/max):null;
    list.push({key,tab,icon,name,value,max,pct,detail});
  }
  for(let i=0;i<dailyEvents488.length;i++){
    const row=dailyEvents488[i],key=row[0],icon=row[1],name=row[2];
    const e=P.eventDaily(s,key,now,day);
    if(s[key]?.run)add(key,key,icon,name,'▶',0,e.text);
    else if(e.left)add(key,key,icon,name,e.left,e.max,e.text);
  }
  const raid=P.raidStatus488(s,day);
  if(raid.open&&!raid.count)add('raid','raids','⚔️','团战','待核',0,'异色团体战 · 当日开放地区以游戏为准');
  if(s.under){
    const u=s.under,max=8+Math.max(0,Math.min(2,Math.floor(+u.extra||0)));
    const known=u.day===day&&/^\d+$/.test(String(u.sent))&&+u.sent<=max;
    const left=known?max-Number(u.sent):null;
    let ready=0;
    for(const slot of u.slots||[])if(slot&&(slot.rc!=null||slot.end&&slot.end<=now))ready++;
    if(ready||left||!known)add('ug','ug','⛏️','地下',ready?'领'+ready:known?left:'待核',ready||!known?0:max,
      '地下通道 · 可领 '+ready+' 队 · '+(known?'还可派 '+left+' 趟':'派遣次数待同步'));
  }
  if(s.world736?.n&&!s.world736.stale&&(!s.world736.first||worldCalendar866(s.world736,null,now)?.valid)&&badges.includes('Maître Sinnoh')){
    const w=s.world736;
    if(w.left)add('world','raids','🌐',w.two?'二盾':'护盾',w.left,3,'阿尔宙斯 · '+(w.two?'第二面护盾':'第一面护盾')+'今天还可打 '+w.left+' 次');
    if(w.stage==='capture'&&!w.caught&&!(w.ready&&(w.two||w.second))&&w.captureEnd>now)add('worldCatch','raids','🌐','捕获','开放',0,'阿尔宙斯 · 距捕获结束约 '+Math.ceil((w.captureEnd-now)/60000)+' 分钟');
  }else if(s.worldLive&&badges.includes('Maître Sinnoh')){
    worldHour201 ||= new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Paris',hour:'2-digit',hourCycle:'h23'});
    const hour=worldHour201.format(now);
    const d=(new Date(day).getUTCDay()+2-(Number(hour)<18?1:0))%7;
    if(d<3)add('world','raids','🌐','世界','待核',0,'世界首领 · 请核对护盾和今日出战次数');
  }
  let ready=0;
  for(const egg of s.eggs||[])if(egg?.hatchAt&&egg.hatchAt<=now)ready++;
  if(ready)add('egg','breed','🥚','孵蛋','领'+ready,0,'可领 '+ready+' 枚蛋');
  return list;
};
P.dailyHTML=(s,now=Date.now(),home=false)=>{
  const tiles=P.dailyTiles(s,now);
  if(!tiles.length)return '';
  return '<span class="pcp-daily" aria-label="今日待办，数字为剩余次数">'+tiles.map(x=>{
    const tag=home?'button':'span',attr=home?'type="button" data-t':'tabindex="0" role="link" data-pcp-jump';
    const title=x.detail;
    return `<${tag} ${attr}="${x.tab}" data-daily="${x.key}" title="${title}" aria-label="${title}"><span aria-hidden="true">${x.icon}</span><b>${x.max?'余':''}${x.value}</b><small>${x.name}</small>${x.pct==null?'':'<i style="width:'+x.pct+'%"></i>'}</${tag}>`;
  }).join('')+'</span>';
};
P.market72=market72;
P.blocTaste81=(snap,id,entry)=>{
  const today=P.ugDate();
  const row=[entry,snap?.program8?.day===today?{...snap.program8.bloc,day:today}:null].find(x=>
    x?.day===today&&+x.boss===+id&&['atk','def','spa','spd','spe','all'].includes(x.taste));
  return row?.taste||'atk';
};
P.blocRound216=(snap,bid,entry)=>{
  const {day,used}=P.eventDaily(snap,'bloc'),attempt=Math.min(2,used+1);
  const taste=P.blocTaste81(snap,bid,entry);
  return {day,attempt,taste,key:[+bid,day,attempt,taste,P.eventSignature(snap,'bloc')].join('|')};
};
// CandyRun.newRun charges on start. A server reset reopens one exhausted entry.
P.factoryDay108=(s,now=Date.now(),day=P.ugDate(now))=>{
  const ev=s?.candy||{},story=s?.story||{},badges=story.badges||[];
  const max=badges.includes('Maître Kalos')||story.unlocked>100?2:1;
  const unlocked=!!(ev.ignoreLock||badges.includes('Maître Hoenn')||
    !Array.isArray(story.badges)&&(ev.played||ev.run||story.unlocked>47));
  const used=ev.played===day?Math.max(0,Math.trunc(ev.runs??1)||0):0;
  const reset=s?.program8?.day===day?+s.program8.candyReset:0;
  const bonus=!!(!ev.run&&used>=max&&ev.last?.day===day&&ev.last.at>0&&ev.last.at<reset);
  const remaining=unlocked?(bonus?1:Math.max(0,max-used)):0;
  const text='糖果工厂'+(ev.run?'进行中':!unlocked?'需丰缘冠军徽章':bonus?'额外开放 1 次':'今天还剩 '+remaining+' 次');
  return {day,used,max,left:ev.run?0:remaining,remaining,bonus,unlocked,text};
};
P.eventDaily=(snap,kind,now=Date.now(),day=P.ugDate(now))=>{
  if(kind==='candy')return P.factoryDay108(snap,now,day);
  const ev=snap?.[kind],badges=snap?.story?.badges||[];
  const max=badges.includes('Maître Kalos')||snap?.story?.unlocked>100?2:1;
  const unlocked=!!(ev?.ignoreLock||ev?.played||ev?.run||snap?.story?.unlocked>(kind==='candy'?47:82)||badges.includes(kind==='candy'?'Maître Hoenn':'Maître Unys'));
  const used=ev?.played===day?Math.min(max,Math.max(0,Number(ev.runs??1)||0)):0;
  const left=unlocked&&!ev?.run?max-used:0;
  const title=kind==='candy'?'糖果工厂':'方块首领';
  return {day,used,max,left,text:title+(ev?.run?'进行中':used?'今天还剩 '+left+' 次':'今天还没打'+(max>1?' · 可打 '+max+' 次':''))};
};
})(typeof window!=='undefined'?window.PCP:globalThis.PCP);
(function(P){
// Send only plain, local results to the content script. Never persist trainer data.
P.tradeReport72=(raw,D,now=Date.now())=>{
  const m=P.market72(raw,D,now,60,true,true);
  const compare={},eligible=[],missing=[];
  for(const key of Object.keys(D.species.sp)){
    const id=+key;
    if(!m.candidates.has(id))continue;
    if(!m.owned.has(id))missing.push(id);
    if(m.unlocked(id)&&id!==132)eligible.push(id);
  }
  // Live offer annotation only needs the selected shiny wishes. Daily
  // recommendations, quota and the manual preview keep their full pools.
  for(const {id} of m.wishes){
    if(!m.candidates.has(id)||m.owned.has(id)||id===132||!m.unlocked(id))continue;
    const c=m.compare(id);if(c.hard)compare[id]=c;
  }
  return {wishRates:{normal:.032,shiny:.032*.2},stats:m.stats,daily:m.dailyPlan,minute:Math.floor(now/60000),compare,eligible,missing,left:m.left,caps:m.caps,side:m.side,
    recommend:m.recommend,wishes:m.wishes,trade:m.trade,safe:m.safe,
    rows:m.rows.filter(x=>x.shiny&&compare[x.id]&&x.missing).sort((a,b)=>a.at-b.at)};
};
})(typeof window!=='undefined'?window.PCP:globalThis.PCP);

// 0.8. Estimates are conditional on a route being open. No trading odds inferred.
(function(P){
const presets8={
 story:['主线备战',false,false,false],flash:['异色补缺',true,false,false],
 mega:['超级石',false,true,false],xp:['练级',false,false,true],
 resources:['资源收益',false,false,false],
 mixed:['综合收集',true,true,true],custom:['自定义']
};
function rarity8(p,cap,ms,shiny=1){
 if(!(p>0&&cap>0&&ms>0&&shiny>0)||!Number.isFinite(ms))return null;
 const hours=ms/3600000/(p*cap*shiny);
 return {hours,grade:hours>=100?'SSS':hours>=30?'SS':hours>=10?'S':hours>=3?'A':hours>=1?'B':'C'};
}
function atlas8(s,D,now,night=null){
 const W=D.wild,ctx=P.wildBuffCtx({...s,now,W}),phase=P.wildPhaseAt(now);
 const seen=new Set(s.dexCaught||[]),shine=P.shinyOwned(s),maps=[],best=new Map();
 const registered=night?.flash&&P.wildRegistered(D.species,s),shinyRates=new Map();
 for(const c of W.ch){
  if(c.i>s.story.unlocked)continue;
  let total=0;const rates=new Map();
  for(const r of c.routes){
   if(!r.wild||!P.wildRouteActive(r,now))continue;
   const sky=P.wildSky(c.i,r.nm,r.indoor,now,s.roam,D.wx);
   const pool=P.wildPoolOf(r,phase,sky,c.reg,now,ctx,s.wildGifts,W);
   const sum=pool.reduce((a,b)=>a+b.w,0);
   if(!sum)continue;
   total+=r.wild;
   for(const {id,w} of pool)rates.set(id,(rates.get(id)||0)+r.wild*w/sum);
  }
  let count=0,expected=0,missing=0;
  const chance216=night?[]:null;
  if(registered&&!shinyRates.has(c.reg))shinyRates.set(c.reg,P.wildRate(W.shinyRate,P.wildRegionDone(D.species.regions[c.reg],registered),1));
  for(const [id,w] of rates){
   const p=w/total,cr=D.capture[id]||[120,0],cap=cr[1]?3/255:cr[0]*.6/255;
   if(!shine.has(id))missing+=p*cap;
   if(chance216){
     if(!seen.has(id))chance216.push(p*cap);
     if(registered&&!shine.has(id))chance216.push(p*cap*shinyRates.get(c.reg));
   }
   if(!seen.has(id)){count++;expected+=1-Math.pow(1-p*cap,100)}
   if(!best.has(id)||p>best.get(id).p)best.set(id,{p,ci:c.i,normal:rarity8(p,cap,s.wildPace?.ms),shiny:rarity8(p,cap,s.wildPace?.ms,W.shinyRate)});
  }
  if(count||missing)maps.push({ci:c.i,label:c.label,count,expected,missing,...(chance216?{chance216}:{})});
 }
 const regions=Object.values(D.species.regions).map(r=>({name:r.zh,n:r.ids.length,normal:r.ids.filter(i=>seen.has(i)).length,shiny:r.ids.filter(i=>shine.has(i)).length}));
 return {regions,maps:maps.sort((a,b)=>b.expected-a.expected||b.missing-a.missing),best};
}
// Keep aggregates only. Never attribute gaps, level resets or a chapter change to a route.
function record8(days,a,s,X,t){
 const day=P.ugDate(t),ci=s.story.chapter,team=new Set(s.team);
 const xp={};
 for(const m of s.mons)if(team.has(m.u))xp[m.u]=[m.r,(m.x||0)-(X.rem_r0[Math.max(5,m.l)]||0)*Math.pow(X.rank_xp,m.r||0)];
 const b={t,ci,day,xp,money:s.money,n:s.mons.length,...P.sessionStats(s)};
 const cutoff=P.ugDate(t-6*86400000);days=days.filter(x=>x.day<=day&&x.day>=cutoff);
 if(!a||a.day!==day||a.ci!==ci||t-a.t>150000||t<=a.t||b.wild<a.wild)return {days,b};
 let d=days.find(x=>x.day===day&&x.ci===ci);
 if(!d){d={day,ci,ms:0,xp:0,gold:0,wild:0,n:0,shiny:0,stones:0};days.push(d)}
 d.ms+=t-a.t;
 for(const k of ['wild','n','shiny','stones'])d[k]+=b[k]-a[k];
 if(Number.isFinite(b.money-a.money))d.gold+=b.money-a.money;
 for(const [u,[r,v]] of Object.entries(xp))if(a.xp[u]?.[0]===r&&Number.isFinite(v))d.xp+=Math.max(0,v-a.xp[u][1]);
 return {days,b};
}
function rank8(days,metric){
 const sum=new Map();
 for(const d of days){
  const r=sum.get(d.ci)||{ci:d.ci,ms:0,v:0,wild:0};
  r.ms+=d.ms;r.v+=d[metric];r.wild+=d.wild;sum.set(d.ci,r);
 }
 return [...sum.values()].map(r=>({...r,rate:r.v*3600000/r.ms})).sort((a,b)=>b.rate-a.rate);
}
function choice8(days,s,metric){
 const rows=rank8(days,metric).filter(x=>x.ms>=600000&&x.wild>=20&&x.ci<=s.story.unlocked);
 const cur=rows.find(x=>x.ci===s.story.chapter);
 if(cur&&rows[0].rate>0&&rows[0].rate>cur.rate*1.2)return rows[0].ci;
 return null;
}
const tasks83={mega:'💎 补超级石',dex:'📖 补普通图鉴',xp:'🌱 练级',resources:'🪙 刷金币',home:'🏠 原图训练'};
function schedule83(list,minutes){
 const tasks=Array.isArray(list)?list.slice(0,4).filter(k=>typeof k==='string'&&Object.hasOwn(tasks83,k)):[];
 return {tasks:tasks.length?tasks:['mega','dex','xp','resources'],minutes:[15,30,60,120].includes(+minutes)?+minutes:30};
}
// A slot is skipped when it cannot currently produce its intended reward.
// Keep the same chapter on near ties, except when returning from a hunt.
function next83(p,s,days,stones,maps,now,training){
 const {tasks,minutes}=schedule83(p.tasks,p.minutes),span=minutes*60000;
 const slot=Math.max(0,Math.floor((now-p.start)/span)),until=Math.min(p.end,p.start+(slot+1)*span);
 const cur=s.story.chapter,valid=i=>Number.isInteger(i)&&i>=0&&i<=s.story.unlocked;
 const skipped=[],cache={};
 const material=(key,val)=>cache[key]??=(typeof val==='function'?val():val);
 let reason='';
 const pick=(rows,key)=>{
   const top=rows.find(x=>valid(x.ci)&&x[key]>0);
   if(!top)return null;
   const here=rows.find(x=>x.ci===cur);
   return !p.resume&&here?.[key]>0&&here[key]*1.2>=top[key]?cur:top.ci;
 };
 for(let n=0;n<tasks.length;n++){
   const index=(slot+n)%tasks.length,task=tasks[index];
   let ci;
   if(task==='mega'){
     const routes=material(task,stones);
     ci=routes[0]?.score>0&&valid(routes[0].ci)?routes[0].ci:pick(routes,'per100');
   }
   if(task==='dex'&&s.huntCapture!==false)ci=pick(material(task,maps),'expected');
   if(task==='home')ci=p.home;
   if(task==='xp'||task==='resources'){
     const pick162=training?.(p.start+slot*span,until,task);
     if(pick162&&valid(pick162.ci)&&pick162.until>now)
       return {...pick162,task,index,slot,skipped,until:Math.min(until,pick162.until)};
     const rows=rank8(days,task==='xp'?'xp':'gold').filter(r=>r.ms>=600000&&r.wild>=20&&valid(r.ci)&&r.rate>0);
     if(rows.length<2&&task==='xp')reason=valid(p.farm)?'实测不足，使用推荐练级图':'实测不足，留在原图训练';
     ci=rows.length>=2?pick(rows,'rate'):task==='xp'?(valid(p.farm)?p.farm:p.home):null;
   }
   if(valid(ci))return {task,ci,until,index,slot,skipped,reason};
   skipped.push({task,why:({mega:'暂无可刷的缺石路线',dex:s.huntCapture===false?'捕捉已关闭':'暂无可补的普通图鉴',resources:'不足两张有效金币实测图'})[task]||'地图未解锁'});
   reason='';
 }
 return {task:'home',ci:valid(p.home)?p.home:cur,until,index:-1,slot,skipped,reason:"本班无可用目标，原图训练"};
}
function nightConditions216(s,now){
 const sky=[];
 if(s.roam?.at){
   const caught=new Set(s.roam.caught||[]);
   for(const [id,row] of Object.entries(s.roam.at)){
     if(row?.until>now&&!caught.has(+id))sky.push([id,row.ch,row.until]);
   }
 }
 const buff=name=>{
   const x=s.buffs?.[name];
   return x?.until>now?[x.key,x.side,x.until]:null;
 };
 return JSON.stringify([sky,buff('shiny'),buff('rare'),buff('dex'),s.wildGifts,s.huntCapture,s.linkSide]);
}
function nightKey216(s,now){
 // Mirror carry reservations and berry inputs without walking the roster
 // or invalidating on every encounter, XP tick or projected egg.
 const slots=s.under?.slots||[],day=P.ugDate(now),raid=P.raidPriority105(s,day);
 return P.inputHash(JSON.stringify([day,P.wildPhaseAt(now),Math.floor(now/3600000),
   raid.active?[raid.id,raid.stage,s.eventTeams?.['zone:'+raid.id],s.release106]:null,
   s.candy?.run?.mons,s.towerInput?.to??s.link?.to,s.linkSide??s.link?.side,s.autoSwitch??s.training?.autoSwitch,
   s.belue,s.eggEstimated165?null:s.eggLaid,
   s.story?.chapter,s.story?.unlocked,s.team,s.huntCapture,s.dexCaught?.length,s.dexShiny?.length,
   slots.map(x=>x&&[x.bay,x.end,x.end<=now,x.mons]),s.items?.['starf-berry'],s.items?.['belue-berry'],
   nightConditions216(s,now)]));
}
// Only compare adjacent observations of the same route, team and game hour.
// Keep this evidence out of saved preferences and discard it after a reload.
const paceWindows216=new WeakMap();
function nightPace216(p,s,at){
 const ci=s?.story?.chapter,team=s?.team,n=s?.wildN;
 if(!p.saved216||!p.on||p.resume||!p.plan?.rolling216||p.plan.ci!==ci||
    !Number.isInteger(ci)||team?.length!==6||!Number.isSafeInteger(n)||n<0||
    s.story.activity||s.rst?.why||s.candy?.run||s.bloc?.run||P.ugOwner(s)!==p.owner){
   paceWindows216.delete(p);return;
 }
 const w=paceWindows216.get(p),hour=Math.floor(at/3600000);
 if(!w||at<w.last||at-w.last>45000||n<w.n||hour!==w.hour||w.ci!==ci||
    w.intent!==p.revision216||team.some((id,i)=>w.team[i]!==id)){
   paceWindows216.set(p,{ci,hour,team:team.slice(),intent:p.revision216,last:at,n,start:at,from:n});
   return;
 }
 w.last=at;w.n=n;
 const elapsed=at-w.start,count=n-w.from;
 if(elapsed<(w.normal?150000:600000))return;
 w.start=at;w.from=n;
 const rate=count*3600000/elapsed;
 if(!w.normal){
   if(count>=20)w.normal=rate;
   return;
 }
 // Two slow intervals prevent a single settlement or notification from
 // triggering travel. A complete stop belongs to the stall watchdog.
 if(!count){w.slow=null;return}
 if(rate<=w.normal*.6){
   if(!w.slow){w.slow={elapsed,count};return}
   if(count+w.slow.count<10){w.slow=null;return}
   const observed=(count+w.slow.count)*3600000/(elapsed+w.slow.elapsed);
   w.slow=null;
   if(w.observed)return;
   w.observed=observed;
 }else{
   w.slow=null;
   if(rate<w.normal*.85||!w.observed)return;
   w.observed=0;
 }
 p.nextMap=0;
}
function paceHere216(p,s,at){
 const w=paceWindows216.get(p);
 if(w?.observed&&w.intent===p.revision216&&at>=w.last&&at-w.last<=45000&&
    w.hour===Math.floor(at/3600000)&&w.ci===s.story.chapter&&P.ugOwner(s)===p.owner&&
    s.team?.length===6&&w.team.every((id,i)=>s.team[i]===id))return w.observed;
 return 0;
}
function nightRoute216(p,s,days,stones,maps,now,training,limit=p.end){
 const {tasks}=schedule83(p.tasks,p.minutes),cur=s.story.chapter;
 const end=Math.min(p.end,limit),left=Math.max(0,end-now);
 const hour=(Math.floor(now/3600000)+1)*3600000;
 const until=Math.min(hour,end),skipped=[];
 const key=nightKey216(s,now),observed=paceHere216(p,s,now);
 const valid=ci=>Number.isInteger(ci)&&ci>=0&&ci<=s.story.unlocked;
 const loss=Math.min(3600000,Math.max(0,(Number(p.earn162?.switchSec)||0)*1000));
 const move=x=>x.ci===cur?0:loss+(x.travel>0&&x.travel<=15000?x.travel:8000);
 const usable=x=>Math.max(0,left-move(x));
 const finish=(r,task)=>({...r,task,index:tasks.indexOf(task),slot:0,skipped,rolling216:key,
   until:Math.min(until,r.until??until),cost216:move(r)});
 const stay=why=>finish({ci:cur,reason:why},'home');
 if(!left)return stay('等待下一次预约');
 const load=x=>typeof x==='function'?x():x;
 // Compare only quantities with the same units. XP and gold never enter a
 // Pokédex score, and gold is not added again as hypothetical candy.
 function choose(rows,score){
   let best,here;
   for(const r of rows||[]){
     if(!valid(r.ci)||!usable(r))continue;
     const value=score(r,usable(r));
     if(!Number.isFinite(value)||value<=0)continue;
     const opt={ci:r.ci,travel:r.travel,value};
     if(!best||value>best.value)best=opt;
     if(r.ci===cur&&(!here||value>here.value))here=opt;
   }
   if(here&&best.value<=here.value*1.2)return here;
   return best;
 }
 // Use at least ten minutes and twenty encounters for map-specific pace.
 // With no measured pace, compare the same 100 encounters on each route.
 let speeds;
 const trials=(r,ms)=>{
   speeds??=new Map(rank8(days,'wild').filter(x=>x.ms>=600000&&x.wild>=20).map(x=>[x.ci,x.rate]));
   const rate=r.ci===cur&&observed||speeds.get(r.ci);
   if(rate>0)return ms*rate/3600000;
   if(P.wildEta(s.wildPace,100,now))return ms/s.wildPace.ms;
   return 100*ms/left;
 };
 const dex=(r,ms)=>{
   const n=Math.floor(trials(r,ms));
   if(!r.chance216)return Number(r.expected)*ms/left;
   let v=0;
   for(const prob of r.chance216)v-=Math.expm1(n*Math.log1p(-prob));
   return v;
 };
 const missed=(task,why)=>skipped.push({task,why});
 // Respect an explicit goal. For an automatic list, prefer missing entries
 // before fungible rewards. A selected home route remains a fixed destination.
 const order=p.goal216?[p.goal216]:tasks[0]==='home'?tasks:
   [...new Set(['dex',...tasks])].filter(t=>tasks.includes(t));
 for(const task of order){
   if(!tasks.includes(task))continue;
   if(task==='home'&&valid(p.home))return finish({ci:p.home,reason:'按已选原图训练'},task);
   if(task==='dex'){
     if(s.huntCapture===false){missed(task,'捕捉已关闭');continue}
     const row=choose(load(maps),dex);
     if(row){
       const reason=row.ci===cur?'当前图鉴收益接近，保留队伍':'优先补缺，已扣切图时间';
       return finish({...row,reason,pace216:observed||undefined},task);
     }
     missed(task,'没有可补的图鉴');continue;
   }
   if(task==='mega'){
     const rows=load(stones)||[];
     const timed=rows.some(r=>r.ms>0);
     const row=choose(rows,(r,ms)=>timed?r.per100*Math.floor(ms/r.ms)/100:r.per100*ms/left);
     if(row)return finish({...row,reason:row.ci===cur?'继续当前刷石路线':'按剩余时间比较刷石收益'},task);
     missed(task,'没有可刷的缺石路线');continue;
   }
   if(task==='xp'||task==='resources'){
     const measured=rank8(days,task==='xp'?'xp':'gold').filter(x=>valid(x.ci)&&x.ms>=600000&&x.wild>=20&&x.rate>0);
     const row=measured.length>=2&&choose(measured,(r,ms)=>r.rate*ms/3600000);
     if(row&&task==='resources')return finish({...row,reason:'按实测净金币择图'},task);
     const plan=training?.(now,end,task);
     if(plan&&valid(plan.ci)&&plan.until>now&&usable(plan)>0)return finish(plan,task);
     if(row)return finish({...row,reason:'按实测有效经验择图'},task);
     if(task==='xp')return stay('经验样本不足，保留原图');
     missed(task,'金币样本不足');
   }
 }
 return stay('已选目标暂不可用，保留原图');
}
Object.assign(P,{nightRoute216,nightKey216,nightPace216,nightConditions216});
Object.assign(P,{tasks83,schedule83,next83});
Object.assign(P,{presets8,rarity8,record8,rank8,choice8,atlas8});
})(typeof window!=='undefined'?window.PCP:globalThis.PCP);

// The ordinary published day file is already cached by the game. Never request a draw.
(function(P){
 const regions=['kanto','johto','hoenn','sinnoh','unova','kalos'];
 const names=['关都','城都','丰缘','神奥','合众','卡洛斯'];
 const medals=['Maître','Maître Johto','Maître Hoenn','Maître Sinnoh','Maître Unys','Maître Kalos'];
 const last=[13,29,47,64,82,100];
 const megaIds417=Object.freeze([71501,73801,73821,77191,71502,73841,73811,73831]);
 function megaSlot417(day){
   const date=Date.parse(day+'T12:00:00Z');
   if(!Number.isFinite(date))return null;
   return new Date(date+((9-new Date(date).getUTCDay())%7)*86400000).toISOString().slice(0,10);
 }
 // 0.6.40 announces a group via a single poster ID. The poster is not a pick.
 const megaGroups640=[[71501,71502],[77191],[73801,73811],[73821,73831,73841]].map(x=>Object.freeze(x));
 const megaBases640={71501:150,71502:150,77191:719,73801:380,73811:381,73821:382,73831:383,73841:384};
 const megaOwned640=new WeakMap(),megaBaseIds640=new Set(Object.values(megaBases640));
 function megaEvent417(program,day=P.ugDate(),s=null){
   if(!day||program?.day!==day)return null;
   const slot=megaSlot417(day);
   const id=+(slot===day?program.mega:program.preview304?.day===slot?program.preview304.id:0);
   if(!slot||!megaIds417.includes(id))return null;
   if(!s?.client640)return {id,slot};
   const ids=megaGroups640.find(g=>g.includes(id));
   const mons=s.mons||[];
   let owned=megaOwned640.get(mons);
   if(!owned){
     owned=new Set();
     for(const m of mons)if(megaBaseIds640.has(+m.i)&&!m.lent&&!m.borrowed&&
         !(typeof m.u==='string'&&m.u.startsWith('f:'))){
       owned.add(+m.i);
       if(owned.size===megaBaseIds640.size)break;
     }
     megaOwned640.set(mons,owned);
   }
   const ready=ids.filter(k=>owned.has(megaBases640[k]));
   const left=ready.filter(k=>{
     const e=s.elite?.[k];
     return !e?.mcCaught||(+e.t||0)<5||!e.cx?.caught;
   });
   const pick=s.megaPick640,live=slot===day?+s.cur?.zone:0;
   const chosen=ids.length===1?ids[0]:ids.includes(live)?live:
     slot===day&&pick?.w===slot&&left.includes(pick.id)?pick.id:left.length===1?left[0]:null;
   return {id:chosen,slot,ids,left,ready,poster:id};
 }
 function day8(data,day=P.ugDate()){
   if(!day||data?.v!==1||data.day!==day)return null;
   const f=data.raids,ids=f?.days?.[day]||{},bosses={};
   for(const k of regions)if(Number.isSafeInteger(ids[k])&&ids[k]>0)bosses[k]=ids[k];
   const seed=f?.drawFrom&&day>=f.drawFrom&&typeof f.seed==='string'?f.seed:null;
   const candy=data.candy?.day===day?data.candy.type:null,bloc=data.bloc?.day===day?data.bloc:null;
   // The live roster and the teaser are different records. Tuesday uses
   // the current event. A future week in mega is the legacy file format.
   const slot=megaSlot417(day),current=data.mega;
   const mega=slot&&current?.week<=day&&Date.parse(day)-Date.parse(current.week)<604800000&&
     new Date(current.week+'T12:00Z').getUTCDay()===2&&megaIds417.includes(+current.boss)?+current.boss:null;
   const next=slot===day?current:(data.megaNext??current);
   const preview304=slot&&next?.week===slot&&megaIds417.includes(+next.boss)?{day:slot,id:+next.boss}:null;
   const gift=data.noel?.boxes?.[day]?.k;
   return {day,bosses,seed,candy,...(candy&&+data.candy.reset>0?{candyReset:+data.candy.reset}:{}),bloc:bloc&&{boss:bloc.boss,taste:bloc.taste},mega,gift,...(preview304?{preview304}:{})};
 }
 function order8(pool,seed,id,again=false){
   const weight=k=>{
     let n=2166136261;
     for(const c of [seed,id,k].join('|')+(again?'|reroll':''))n=Math.imul(n^c.charCodeAt(0),16777619);
     return n>>>0;
   };
   return pool.slice().sort((a,b)=>weight(a)-weight(b)||a.localeCompare(b))[0]||null;
 }
 const graph8=new WeakMap();
 function family8(evo,id){
   let edges=graph8.get(evo);
   if(!edges){
     edges=new Map();
     for(const [child,paths] of Object.entries(evo.from||{}))for(const {from} of paths){
       if(!(from>0&&from<=721&&+child<=721))continue;
       for(const [a,b] of [[+child,+from],[+from,+child]]){
         if(!edges.has(a))edges.set(a,new Set());
         edges.get(a).add(b);
       }
     }
     graph8.set(evo,edges);
   }
   const ids=new Set([id]);for(const i of ids)for(const j of edges.get(i)||[])ids.add(j);
   return [...ids].sort((a,b)=>a-b);
 }
 // A confirmed daily draw replaces the regional checklist. A forecast alone
 // must not collapse an unfinished card. Ignore rerolls from another draw.
 function raidStatus488(s,day=P.ugDate()){
   const r=s?.raidDaily,badges=Array.isArray(s?.story?.badges)?s.story.badges:[];
   const open=!!r?.open||badges.includes(medals[0]);
   const draw=r?.draw?.day===day?r.draw:null,re=r?.reroll?.day===day?r.reroll:null;
   const reroll=re?.to&&(!draw||!re.from||draw.reg===re.from||draw.reg===re.to)?re:null;
   const key=reroll?.to||draw?.reg,current=regions.includes(key)?key:null;
   const done=r?.day===day&&Array.isArray(r.done)?r.done:[];
   let count=0;
   if(current){if(done.includes(current))count=1}
   else if(!draw&&!reroll&&done.length){
     // Older files allow a raid in each unlocked region.
     for(let i=0;i<regions.length;i++)if(badges.includes(medals[i])){
       if(!done.includes(regions[i])){count=0;break}
       count++;
     }
   }
   return {open,draw,reroll,current,count};
 }
 // A predicted region or an old capture receipt is not a remaining attempt.
 function dailyTarget727(s,day=P.ugDate()){
   const r=s?.raidDaily,bosses=s?.program8?.bosses;
   if(!bosses||s.program8.day!==day||r?.day!==day||!Array.isArray(r.done)||r.done.length)return 0;
   const state=raidStatus488(s,day);
   const id=state.open&&state.current?Number(bosses[state.current]):0;
   return Number.isSafeInteger(id)&&id>0?id:0;
 }
 const keepGraph601=new WeakMap();
 const regionDex601={kanto:[1,151],johto:[152,251],hoenn:[252,386],sinnoh:[387,493],unova:[494,649],kalos:[650,721]};
 // The species flag alone also covers size variants, costumes and Hoopa.
 const isMegaId601=(id,info)=>!!(info?.m&&info.b&&id>=70000&&id<80000&&Math.floor((id-70000)/10)===+info.b);
 function openRegions601(s){
   const open=new Set(['kanto']);
   const list=Array.isArray(s.capture505?.open)?s.capture505.open:Array.isArray(s.travelTo)&&s.travelTo.length?s.travelTo:null;
   if(list){for(const k of list)if(regions.includes(k))open.add(k)}
   else for(let i=0;i<regions.length;i++)if(s.story?.badges?.includes(medals[i])||s.story?.unlocked>last[i])open.add(regions[i]);
   return open;
 }
 function keepRules601(D){
   if(D?.wild?.catch505)return D.wild.catch505;
   const sp=D?.species?.sp;if(!sp)return null;
   let cached=keepGraph601.get(sp);
   if(cached&&cached.from===D.evo?.from)return cached.rules;
   const parent={},kids={},mega={},other={},legend=[];
   const addEdge=(from,to)=>{
     if(!sp[from]||!sp[to])return;
     if(parent[to]==null)parent[to]=from;
     (kids[from]||(kids[from]=[])).includes(to)||kids[from].push(to);
   };
   for(const [toStr,ways] of Object.entries(D?.evo?.from||{})){
     const to=+toStr;
     for(const w of ways||[])addEdge(+w.from,to);
   }
   addEdge(233,474);
   for(const [f,t] of [[41201,41301],[41202,41302],[42201,42301],[59201,59301]])addEdge(f,t);
   const rootOf=id=>{let x=isMegaId601(id,sp[id])?sp[id].b:id;while(parent[x]!=null)x=parent[x];return x};
   const roots={};
   for(const [idStr,info] of Object.entries(sp)){
     const id=+idStr;if(!info)continue;
     if(info.b)other[id]=info.b;
     if(info.L)legend.push(id);
     if(isMegaId601(id,info)&&!sp[info.b]?.L)(mega[info.b]||(mega[info.b]=[])).push(id);
     const r=rootOf(id);if(r!==id)roots[id]=r;
   }
   for(const [k,arr] of Object.entries(kids)){
     const rk=rootOf(+k),filt=arr.filter(c=>rootOf(c)===rk);
     if(filt.length)kids[k]=filt;else delete kids[k];
   }
   cached={roots,kids,mega,other,one:[489,17201],legend};
   keepGraph601.set(sp,{from:D.evo?.from,rules:cached});
   return cached;
 }
 // Reward and trade receipts both use isDup (not the wild-only overRoom check).
 // Index one color once. An offered specimen leaves before a trade is received.
 function receiptRoom601(s,D,shiny,giveId){
   const unknown={canKeep:null,keepTag:null,keepLabel:'',ownCopies:null};
   const rules=keepRules601(D);
   if(!rules||!s||!Array.isArray(s.mons)||(!s.mons.length&&(s.dexShiny?.length||0)>0))return unknown;
   const cfg=s.capture505;
   const open=openRegions601(s);
   const ranges=[];
   for(const k of open)if(regionDex601[k])ranges.push(regionDex601[k]);
   const reached=i=>{
     const num=rules.other?.[i]||i;
     for(let r=0;r<ranges.length;r++)if(num>=ranges[r][0]&&num<=ranges[r][1])return true;
     return false;
   };
   const megaOpen=open.has('kalos');
   const to=cfg?.to??s.league89?.link??s.towerInput?.to??null;
   const side=k=>!!to&&(k==='kanto2'?'johto':k||'kanto')===to?1:0;
   const hold=new Map();
   const add=(mid,z)=>{if(mid>0){const key=mid*2+z;hold.set(key,(hold.get(key)||0)+1)}};
   for(const m of s.mons){
     if(!m||m.lent||m.borrowed||!!(m.s||m.shiny)!==shiny||String(m.u??m.uid).startsWith('f:'))continue;
     add(+m.i,to&&m.link89!=null?+m.link89:side(m.towerRegion));
   }
   if(giveId){
     const key=giveId*2;
     if(!hold.has(key))return unknown;
     hold.set(key,hold.get(key)-1);
   }
   for(const tr of cfg?.trades||[])if(tr&&!!tr[1]===shiny)add(+tr[0],side(tr[2]));
   const keep=shiny?null:new Set(cfg?.keep);
   const evalOne=(mid,rk)=>{
     if(!mid||!Number.isInteger(+mid))return unknown;
     mid=+mid;
     const z=side(rk),n=i=>hold.get(i*2+z)||0,ownCopies=n(mid);
     if(ownCopies===0)return {canKeep:true,keepTag:'copy',keepLabel:'可+1·箱0只',ownCopies:0};
     const only=!!rules.one?.includes(mid);
     if(only)return {canKeep:false,keepTag:'candy',keepLabel:'拿不了·变糖',ownCopies};
     const legend=!!(rules.legend?.includes(mid)||D?.species?.sp?.[mid]?.L);
     if(legend)return {canKeep:true,keepTag:'legend',keepLabel:'可+1',ownCopies};
     const root=rules.roots?.[mid]||mid;
     const kids=i=>rules.kids?.[i]||[];
     let head=root;
     while(!reached(head)&&kids(head).length===1)head=kids(head)[0];
     const outside=(plus,useMega,useRootSpare)=>{
       let spare=0;
       const visit=(i,isMega)=>{
         const copies=n(i)+(plus&&i===mid?1:0);
         let space=((isMega?useMega:reached(i))||copies)?1:0;
         if(useRootSpare&&i===head)space++;
         for(const child of kids(i))space+=visit(child,false);
         for(const mg of rules.mega?.[i]||[])if(useMega||n(mg)||(plus&&mg===mid))space+=visit(mg,true);
         space-=copies;
         if(space<0)spare-=space;
         return Math.max(0,space);
       };
       visit(root,false);
       return Math.max(0,spare-(useRootSpare&&!reached(head)&&!n(head)&&!(plus&&head===mid)?1:0));
     };
     const spare=shiny||root===132||keep.has(root);
     const fits=outside(true,megaOpen,spare)===outside(false,megaOpen,spare);
     if(!fits)return {canKeep:false,keepTag:'candy',keepLabel:'拿不了·变糖',ownCopies};
     if(!shiny)return {canKeep:true,ownCopies};
     if(megaOpen&&outside(true,false,true)!==outside(false,false,true)){
       return {canKeep:true,keepTag:'mega',keepLabel:'可+1·留超级',ownCopies};
     }
     if(outside(true,megaOpen,false)===outside(false,megaOpen,false)){
       return {canKeep:true,keepTag:'evo',keepLabel:'可+1·可进化',ownCopies};
     }
     return {canKeep:true,keepTag:'spare',keepLabel:'可+1·余位',ownCopies};
   };
   return evalOne;
 }
 function shinyKeep601(s,D,id,reg){
   const evalOne=receiptRoom601(s,D,true);
   return id!=null&&typeof evalOne==='function'?evalOne(id,reg):evalOne;
 }
 function tradeRoom688(s,D,shiny,giveId){
   if(!s||s.linkSide||s.capture505?.to||s.towerInput?.to||!D?.wild?.catch505||!D.evo?.from)return null;
   const check=receiptRoom601(s,D,shiny,giveId);
   if(typeof check!=='function')return null;
   // A link-cable evolution with room is accepted first. Otherwise the game
   // tries to keep the original form. Never call tradePreview on the live save.
   const cable=new Map();
   for(const [to,ways] of Object.entries(D.evo.from))
     for(const w of ways)if(w.item==='link-cable')cable.set(w.from,+to);
   const {kids,other}=D.wild.catch505;
   return id=>{
     if(check(id).canKeep===true)return true;
     const next=cable.get(other[id]||id);
     return !!next&&!!kids[id]?.some(to=>(other[to]||to)===next&&check(to).canKeep===true);
   };
 }
 function raids8(s,D,day=P.ugDate()){
   const f=s?.program8;if(!f?.bosses||f.day!==day||!D?.evo||!D.species?.sp)return null;
   const have=P.shinyOwned(s),uid=s.seed?.id;
   const state=raidStatus488(s,day),{draw,reroll}=state;
   const eligible=regions.filter((k,i)=>s.story?.badges?.includes(medals[i])||s.story?.unlocked>last[i]);
   const pool=draw?regions.filter(k=>draw.regs?.includes(k)):eligible;
   const ready=!!(uid&&f.seed&&pool.length);
   const first=draw?.rerolled||reroll?.from||draw?.reg||(ready?order8(pool,f.seed,uid):null);
   const used=!!(draw?.rerolled||reroll),current=state.current||(draw||reroll?null:first);
   const finished=!!(state.count&&current);
   const next=!used&&!finished&&ready&&pool.includes(current)?order8(pool.filter(k=>k!==current),f.seed,uid,true):null;
   const keepEval=shinyKeep601(s,D);
   const evalKeep=typeof keepEval==='function'?keepEval:()=>keepEval;
   const rows=regions.map((k,i)=>{
     const id=f.bosses[k],known=!!D.species.sp[id],family=known?family8(D.evo,id):[];
     const missing=family.filter(x=>!have.has(x)),has=have.has(id);
     const keep=known?evalKeep(id,k):{canKeep:null,keepTag:null,keepLabel:'',ownCopies:null};
     const score=!known?-1:!has?(missing.length===family.length?40:30):missing.length?(keep.canKeep===true?20:15):(keep.canKeep===true?10:0);
     return {k,region:names[i],id:known?id:null,has,missing,family,score,eligible:pool.includes(k),
       canKeep:keep.canKeep,keepTag:keep.keepTag,keepLabel:keep.keepLabel,ownCopies:keep.ownCopies};
   });
   const a=rows.find(x=>x.k===current),b=rows.find(x=>x.k===next);
   const label=x=>x?.id?D.species.sp[x.id].n:'待同步';
   let action='等游戏同步今日抽取名单';
   if(finished)action='本日已完成';
   else if(a?.id){
     if(used)action='已重抽，保留当前结果'+(a.has&&a.canKeep===true?'（'+a.keepLabel+'）':a.has&&a.canKeep===false?'（已满会变糖）':'');
     else if(!b?.id)action=pool.length===1?'仅一个地区可抽':'重抽结果待同步';
     else if(b.score>a.score){
       action='建议重抽 · '+(b.score===40?'可补全新家族':b.score===30?'可补缺失本体':b.score===20?'家族未齐且可+1':b.score===15?'可补家族缺口':'可+1多拿一只（本次会变糖）');
     }else if(a.score>b.score){
       action='建议保留 · '+(a.score===10&&b.score===0&&b.canKeep===false?'本次可+1（重抽会变糖）':'当前更能补缺');
     }else{
       action='建议保留 · '+(a.score===10?'两侧均可+1':a.score===0&&a.canKeep===false&&b.canKeep===false?'两侧均已满会变糖':'补缺价值相同');
     }
   }
   const keepRows=rows.filter(x=>x.id&&x.canKeep===true);
   const candyRows=rows.filter(x=>x.id&&x.canKeep===false);
   return {rows,current,next,first,used,finished,action,locked:!!draw,keepRows,candyRows,
     text:(used?'已重抽 ':draw?'本次 ':'首抽预计 ')+label(a)+(b?.id?' → 重抽 '+label(b):'')};
 }
 Object.assign(P,{day8,order8,raids8,raidStatus488,dailyTarget727,family8,megaIds417,megaEvent417,shinyKeep601,tradeRoom688});
 // VX575: Explicit #evt-pick difficulty parser (精英✦ vs 精英 I..V) + statistically rigorous win-rate auditor.
 const ROMAN575={I:1,II:2,III:3,IV:4,V:5,'Ⅰ':1,'Ⅱ':2,'Ⅲ':3,'Ⅳ':4,'Ⅴ':5};
 function parsePickerMode575(h2,marked,elite){
   const txt=String(h2||'').trim();
   if(!txt&&!marked&&!elite)return null;
   if(/精英\s*[✦✨★⭐]|(?:Élite|Elite)\s*[✦✨★⭐]|(?:异色|闪光|Chroma|Shiny)\s*(?:精英|团体战|捕捉|Capture)?/i.test(txt)){
     return {tier:5,chroma:true,label:'精英✦'};
   }
   const m=/(?:精英|Élite|Elite)\s*(IV|III|II|I|V|[ⅠⅡⅢⅣⅤ]|[1-5])(?![A-Za-z0-9])/i.exec(txt);
   if(m){
     const raw=m[1].toUpperCase();
     const tier=ROMAN575[raw]||Number(raw)||0;
     if(tier>=1&&tier<=5)return {tier,chroma:false,label:'精英 '+['','I','II','III','IV','V'][tier]};
   }
   return null;
 }
 function simPct575(x,n=4000){
   x=Number(x)||0;
   if(x>=1)return '100%';
   if(x<=0)return '0%';
   const y=x*100;
   if(y<0.05)return '<0.1%';
   if(y>=99.95)return n>=2000?(y>=99.995?'>99.99%':(Math.round(y*100)/100).toFixed(2)+'%'):'>99.9%';
   return (Math.round(y*10)/10)+'%';
 }
 function logFact575(k){
   if(k<=1)return 0;
   let s=0;for(let i=2;i<=k;i++)s+=Math.log(i);return s;
 }
 function binomLowerP575(w,n,p){
   if(!(n>0&&p>0&&p<1))return p>=1?(w<n?0:1):1;
   if(w>=n)return 1;
   if(w<0)return 0;
   const lfN=logFact575(n),lp=Math.log(p),lq=Math.log(1-p);
   let sum=0;
   for(let k=0;k<=w;k++){
     const logP=lfN-logFact575(k)-logFact575(n-k)+k*lp+(n-k)*lq;
     if(logP>-700)sum+=Math.exp(logP);
   }
   return Math.min(1,sum);
 }
 function winAudit575(w,n,sim){
   w=Math.max(0,Math.floor(+w||0));
   n=Math.max(0,Math.floor(+n||0));
   if(w>n)w=n;
   const obs=n>0?w/n:null;
   let ciLo=0,ciHi=1;
   if(n>0){
     const z=1.96,z2=z*z,ph=w/n,den=1+z2/n;
     const ctr=(ph+z2/(2*n))/den;
     const rad=z*Math.sqrt((ph*(1-ph)+z2/(4*n))/n)/den;
     ciLo=Math.max(0,ctr-rad);ciHi=Math.min(1,ctr+rad);
   }
   const hasSim=Number.isFinite(sim)&&sim>=0&&sim<=1;
   const pVal=hasSim&&n>=5?binomLowerP575(w,n,Math.min(0.9995,Math.max(0.0005,sim))):1;
   const mismatch=Boolean(hasSim&&n>=5&&sim>=0.5&&obs!==null&&obs<sim-0.10&&pVal<0.005);
   // Empirical-Bayes smoothed rate for small samples (k=6 prior weight) unless mismatch detected.
   const effRate=n===0?(hasSim?sim:1):(mismatch||n>=25||!hasSim)?obs:(w+6*sim)/(n+6);
   return {w,n,obs,ciLo,ciHi,sim:hasSim?sim:null,pVal,mismatch,effRate};
 }
 Object.assign(P,{
   parsePickerMode575,simPct575,winAudit575,
   // PLAN678: Pension one-click Ditto & leveling candidate pickers (pure, read-only).
   pickPensionDitto678(snap,residents){
     if(!snap?.mons)return {status:'none',open:1,used:0,free:0,mon:null};
     const open=snap.pen734?.open??Math.min(4,Math.max(1,+snap.penSlots107||1));
     if(snap.pen734)residents=snap.mons.filter(m=>m?.penSupport);
     let used=(residents?.length||0)-Number(!!snap.pen734?.lay),existing=residents?.find(m=>+m.i===132),best=null;
     if(snap.pen734?.dittoMove)return {status:'moving',open,used:snap.pen734.aid.length,free:0,mon:null};
     const layFree=snap.client641&&!snap.pen734?.lay;
     if(!existing&&(used<open||layFree)){
       const teamSet=new Set((snap.team||[]).map(String));
       const compare=(a,b)=>Number(!!b.s)-Number(!!a.s)||(+b.r||0)-(+a.r||0)||(+b.l||0)-(+a.l||0)||String(a.u).localeCompare(String(b.u));
       for(const m of snap.mons){
         if(!m)continue;
         if(!residents&&m.w==='pension'){
           used++;if(+m.i===132)existing??=m;
         }
         if(existing||+m.i!==132||used>=open&&(!layFree||m.s)||(m.w&&m.w!=='box')||m.link89||m.lent||m.borrowed||
            m.u==null||String(m.u)===''||String(m.u).startsWith('f:')||teamSet.has(String(m.u)))continue;
         if(!best||compare(m,best)<0)best=m;
       }
     }
     const free=Math.max(0,open-used);
     return {status:existing?'present':best?'ready':!free?'full':'none',open,used,free,mon:existing||best||null};
   },
   pickPensionLevelers678(snap,D,limit,opts){
     if(!snap?.mons)return {open:1,used:0,free:0,picks:[]};
     const open=Math.min(4,Math.max(1,+snap.penSlots107||1));
     const pen=opts?.pen||snap.mons.filter(m=>m&&m.w==='pension'&&!m.penSupport);
     const free=Math.max(0,open-pen.length);
     const want=limit!=null?Math.min(free,Math.max(0,limit)):free;
     if(want<=0)return {open,used:pen.length,free,picks:[]};
     const teamSet=new Set((snap.team||[]).map(String));
     // Only score the levels competing for an open slot. Ranks take priority,
     // then level. Within a level keep the existing daily and family preferences.
     const levels=new Array(60);
     for(const m of snap.mons){
       if(!m||m.u==null||String(m.u).startsWith('f:')||m.lent||m.borrowed||m.link89||
          (m.w&&m.w!=='box')||teamSet.has(String(m.u))||+m.i===132||
          !Number.isInteger(+m.l)||+m.l<70||+m.l>=100)continue;
       (levels[(+m.r>0?30:0)+(+m.l-70)]??=[]).push(m);
     }
     if(!levels.some(Boolean))return {open,used:pen.length,free,picks:[]};
     const sp=D?.species?.sp||{};
     const evoFrom=D?.evo?.from||{};
     const typeZh=globalThis.PCPCombatCore569?.TYPE_ZH||{normal:'一般',fire:'火',water:'水',grass:'草',electric:'电',ice:'冰',fighting:'格斗',poison:'毒',ground:'地面',flying:'飞行',psychic:'超能力',bug:'虫',rock:'岩石',ghost:'幽灵',dragon:'龙',dark:'恶',steel:'钢',fairy:'妖精'};
     const today=P.ugDate();
     const candyLeft=P.eventDaily?.(snap,'candy')?.left||0;
     const blocLeft=P.eventDaily?.(snap,'bloc')?.left||0;
     const todayCandy=candyLeft>0&&snap.program8?.day===today?snap.program8.candy:null;
     const todayBoss=blocLeft>0&&snap.program8?.day===today&&snap.program8.bloc?.boss?+snap.program8.bloc.boss:0;
     const nextUg=new Set(Array.isArray(snap.under?.next)?snap.under.next:[]);
     // Synced upcoming 7-day Candy Factory types (confirmed only; never fabricate unannounced days).
     const upcomingCandy=new Set();
     const rawWeek=opts?.weekCandy||snap.candyWeek679;
     if(Array.isArray(rawWeek)){
       for(const t of rawWeek)if(t&&t!==todayCandy&&typeZh[t])upcomingCandy.add(t);
     }else if(rawWeek&&typeof rawWeek==='object'){
       for(const [d,v] of (typeof rawWeek.entries==='function'?rawWeek.entries():Object.entries(rawWeek))){
         const t=typeof v==='string'?v:v?.type;
         if(d>today&&t&&t!==todayCandy&&typeZh[t])upcomingCandy.add(t);
       }
     }
     const nursery=opts?.nursery||D?.nursery||null;
     const hasDitto=nursery&&(opts?.ditto||P.pickPensionDitto678(snap,pen)).mon;
     const shinySet=hasDitto?(opts?.owned?.()||P.shinyOwned(snap)):null;
     const coreMap=new Map();
     for(const row of (D?.endgame565?.cores||[])){
       const [i,s,,,candy,bloc,ug]=row;
       coreMap.set(i+':'+Number(!!s),{
         tot:(candy?.length||0)+(bloc?.length||0)+(ug?.length||0),
         candy:candy||[],bloc:bloc||[],ug:ug||[]
       });
     }
     const baseOf=id=>id>=70000?Math.floor((id-70000)/10):id>=1000?Math.floor(id/100):id;
     const famCache=new Map();
     const famRoot=id=>{
       const b=baseOf(+id||0);
       if(famCache.has(b))return famCache.get(b);
       let cur=b,guard=0;
       while(guard++<6){
         const prev=evoFrom[cur]?.[0]?.from;
         if(!prev||+prev===cur)break;
         cur=+prev;
       }
       famCache.set(b,cur);return cur;
     };
     const penFams=new Set(pen.filter(m=>+m.i!==132).map(m=>famRoot(m.i)));
     const picks=[],usedFams=new Set(penFams),usedUids=new Set();
     for(let level=levels.length-1;level>=0&&picks.length<want;level--){
       if(!levels[level])continue;
       const rows=[];
       for(const m of levels[level]){
         const k=m.i+':'+Number(!!m.s),coreInfo=coreMap.get(k),coreTot=coreInfo?.tot||0;
         const r=+m.r||0,lv=+m.l||1;
         const maxTaste=Math.max(0,...Object.values(m.taste?.up||{}).map(Number));
         const isMega=+m.i>=70000,isLeg=!!sp[m.i]?.L;
         let sc=0;
         const tags=[];
         if(todayCandy&&coreInfo?.candy.includes(todayCandy)){
           sc+=45000;tags.push('今日'+typeZh[todayCandy]+'糖厂');
         }else if(upcomingCandy.size&&coreInfo?.candy.some(t=>upcomingCandy.has(t))){
           const hitT=coreInfo.candy.find(t=>upcomingCandy.has(t));
           sc+=28000;tags.push('近期'+typeZh[hitT]+'糖厂');
         }
         if(todayBoss&&coreInfo?.bloc.includes(todayBoss)){
           sc+=35000;if(tags.length<2)tags.push('今日方块主力');
         }
         if(nextUg.size&&coreInfo?.ug.some(b=>nextUg.has(b))){
           sc+=18000;if(tags.length<2)tags.push('今日地下');
         }
         if(coreTot>0){sc+=100000+coreTot*500;if(tags.length<2)tags.push('终极核心')}
         if(nursery&&shinySet&&hasDitto&&!m.noEgg&&!m.protected&&+m.i!==90225){
           const baby=nursery.pairs?.[m.i];
           if(baby){
             const extra=nursery.variants?.[baby]||[];
             const missShiny=!shinySet.has(+baby)||extra.some(n=>!shinySet.has(+n))||((+m.i===25||+m.i===26)&&!shinySet.has(17201));
             if(missShiny){sc+=15000+(m.s?6000:0);if(tags.length<2)tags.push('缺闪蛋')}
           }
         }
         if(r>=5){sc+=25000;if(tags.length<2)tags.push('5阶')}
         else if(r>0){sc+=r*4000;if(tags.length<2)tags.push(r+'阶')}
         if(maxTaste>=24.5){sc+=12000;if(tags.length<2)tags.push('满口味')}
         else if(maxTaste>9.5){sc+=4000}
         if(m.s){sc+=8000;if(!tags.length)tags.push('闪光')}
         if(isMega||isLeg){sc+=6000;if(tags.length<2)tags.push(isMega?'超级':'传说')}
         if(m.fav)sc+=3000;
         sc+=Math.min(95,lv)*10;
         rows.push({mon:m,score:sc,fam:famRoot(m.i),reason:tags.slice(0,2).join('·')||'高潜力待满级'});
       }
       rows.sort((a,b)=>b.score-a.score||String(a.mon.u).localeCompare(String(b.mon.u)));
       for(const otherFamily of [true,false]){
         for(const row of rows){
           if(picks.length>=want)break;
           const uid=String(row.mon.u);
           if(usedUids.has(uid)||otherFamily&&usedFams.has(row.fam))continue;
           usedFams.add(row.fam);usedUids.add(uid);
           picks.push({mon:row.mon,reason:row.reason});
         }
       }
     }
     return {open,used:pen.length,free,picks};
   },
   // PLAN679: Pick breedable non-Ditto parents whose egg family still lacks shiny dex,
   // prioritizing shiny parents (official 1/16 shiny egg rate) and under-Lv100 parents (leveling + shiny eggs).
   pickPensionShinyParents679(snap,D,limit,opts){
     const nursery=D?.nursery;
     if(!snap?.mons||!nursery?.pairs)return {open:1,used:0,free:0,hasDitto:false,ditto:null,needDitto:false,picks:[]};
     const open=Math.min(4,Math.max(1,+snap.penSlots107||1));
     const pen=opts?.pen||snap.mons.filter(m=>m&&m.w==='pension'&&!m.penSupport);
     const free=Math.max(0,open-pen.length);
     const hasDitto=snap.pen734?!!snap.pen734.lay||snap.pen734.aid.some(m=>m.id===132):pen.some(m=>+m.i===132);
     const dittoRes=hasDitto?null:opts?.ditto||P.pickPensionDitto678(snap,pen);
     const needDitto=!hasDitto&&dittoRes?.status==='ready';
     const slotsForParents=Math.max(0,free-(needDitto&&!snap.pen734?1:0));
     const want=limit!=null?Math.min(slotsForParents,Math.max(0,limit)):Math.min(slotsForParents,2);
     if(want<=0||(!hasDitto&&!needDitto))return {open,used:pen.length,free,hasDitto,ditto:dittoRes?.mon||null,needDitto,picks:[]};
     const shinySet=opts?.owned?.()||P.shinyOwned(snap);
     if(Array.isArray(nursery.forms))for(const [i,b] of nursery.forms)if(shinySet.has(+i))shinySet.add(+b);
     const teamSet=new Set((snap.team||[]).map(String));
     const penBabies=new Set(pen.filter(m=>+m.i!==132).map(m=>nursery.pairs[m.i]).filter(Boolean));
     const sp=D?.species?.sp||{};
     const rows=[];
     for(const m of snap.mons){
       if(!m||m.u==null||String(m.u)===''||String(m.u).startsWith('f:')||m.lent||m.borrowed)continue;
       if((m.w&&m.w!=='box')||m.link89||teamSet.has(String(m.u)))continue;
       if(+m.i===132||+m.i===90225||m.noEgg||m.protected)continue;
       const baby=nursery.pairs[m.i];
       if(!baby||penBabies.has(baby))continue;
       const extra=nursery.variants?.[baby]||[];
       const child=!shinySet.has(+baby)?+baby:extra.find(n=>!shinySet.has(+n))||((+m.i===25||+m.i===26)&&!shinySet.has(17201)?17201:0);
       if(!child)continue;
       const under100=(+m.l||1)<100;
       let sc=0;
       const tags=[];
       // Official rule: shiny non-Ditto parent gives 1/16 shiny egg odds vs 1/512 normal!
       if(m.s){sc+=50000;tags.push(snap.pen734?'异色亲本':'闪亲1/16')}
       else tags.push('缺闪#'+(sp[child]?.n||child));
       if(under100){sc+=20000;tags.push('顺带升级')}
       if(child===+baby)sc+=4000;
       sc+=(+m.r||0)*500+Math.min(99,+m.l||1)*5;
       rows.push({mon:m,baby,child,score:sc,reason:tags.slice(0,2).join('·')});
     }
     rows.sort((a,b)=>b.score-a.score||a.child-b.child||String(a.mon.u).localeCompare(String(b.mon.u)));
     const picks=[],usedBabies=new Set(penBabies);
     for(const row of rows){
       if(picks.length>=want)break;
       if(usedBabies.has(row.baby))continue;
       usedBabies.add(row.baby);
       picks.push({mon:row.mon,child:row.child,reason:row.reason});
     }
     return {open,used:pen.length,free,hasDitto,ditto:needDitto?dittoRes.mon:null,needDitto,picks};
   },
   TYPE_ZH:globalThis.PCPCombatCore569?.TYPE_ZH||{normal:'一般',fire:'火',water:'水',grass:'草',electric:'电',ice:'冰',fighting:'格斗',poison:'毒',ground:'地面',flying:'飞行',psychic:'超能力',bug:'虫',rock:'岩石',ghost:'幽灵',dragon:'龙',dark:'恶',steel:'钢',fairy:'妖精'},
   TASTE_ITEM:globalThis.PCPCombatCore569?.TASTE_ITEM||{atk:'红色宝可方块',def:'黄色宝可方块',spa:'蓝色宝可方块',spd:'绿色宝可方块',spe:'粉红色宝可方块',all:'所有颜色宝可方块',rb:'彩虹宝可方块'},
   esc:s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
 });
 // PLAN679: Late-game Living Shiny Bag Planner (1-copy / 2-copy full spare) +
 // Surplus Shiny Reverse 120m Trade Matcher + Move/Family Search Index.
 const livingCache679=new WeakMap();
 const searchCache679=new WeakMap();
 function searchHelper679(D,modern){
   const sp=D?.species?.sp;
   if(!sp)return null;
   const s98=globalThis.PCP.skillsFor736(modern),hit=searchCache679.get(sp);
   if(hit&&hit.moves===D?.moves&&hit.skills===s98&&hit.helper.hasEvo===!!D?.evo?.from)return hit.helper;
   const rules=keepRules601(D)||{roots:{},kids:{},mega:{},other:{},one:[489,17201],legend:[]};
   const famMembers=new Map(),famOrderMap=new Map();
   const rootOf=id=>{
     const b=rules.other?.[id]||sp[id]?.b||id;
     return rules.roots?.[id]||rules.roots?.[b]||b;
   };
   const addMember=(root,id,ord)=>{
     let arr=famMembers.get(root);
     if(!arr){arr=[];famMembers.set(root,arr)}
     if(!arr.includes(id))arr.push(id);
     if(!famOrderMap.has(id))famOrderMap.set(id,ord);
   };
   for(const k of Object.keys(sp)){
     const id=+k;if(!id||!sp[id])continue;
     const root=rootOf(id);
     let stage=0,cur=sp[id]?.b||id;
     const seen=new Set();
     while(rules.roots?.[cur]&&cur!==root&&!seen.has(cur)){
       seen.add(cur);
       const ways=D?.evo?.from?.[cur];
       const prev=ways?.[0]?.from;
       if(!prev)break;
       stage++;cur=+prev;
     }
     const isMega=!!(sp[id]?.m&&id>=70000);
     addMember(root,id,root*100+(isMega?50+(id%10):stage*10+(id===cur?0:5)));
   }
   const famText=new Map();
   for(const [root,ids] of famMembers){
     const txt=ids.map(i=>sp[i]?.n||'').join(' ').toLowerCase().normalize('NFKC');
     famText.set(root,txt);
   }
   const moves=globalThis.PCPCombatCore569?.moveData736?.(D?.moves,!!s98?.client640)??D?.moves;
   const mvList=moves?.mv,learnMap=moves?.learn;
   const labels=(list,n)=>(list||[]).map(m=>{
     const key=String(m[0]).toLowerCase(),zh=String(m[n]||key);
     return [key,zh,zh.toLowerCase().normalize('NFKC')];
   });
   const skills=labels(s98?.dict,1),attacks=labels(mvList,6);
   // Status and attack indices diverge near the end of these dictionaries.
   function matchMove(id,qNorm){
     if(!qNorm||qNorm.length<2)return '';
     const base=sp[id]?.b;
     for(let pass=0;pass<2;pass++){
       const arr=pass?(learnMap?.[id]??learnMap?.[base]):(s98?.rows[id]?.[1]??s98?.rows[base]?.[1]);
       const moveDict=pass?attacks:skills;
       for(let j=0;j<(arr?.length||0);j+=2){
         const lv=arr[j],ix=arr[j+1],mv=moveDict[ix];
         if(!mv||!mv[1])continue;
         if(mv[2].includes(qNorm)||mv[0].includes(qNorm)){
           return 'Lv.'+lv+' '+mv[1];
         }
       }
     }
     return '';
   }
   function matchMon(id,rawQuery){
     const q=String(rawQuery||'').trim().replace(/^#/,'').toLowerCase().normalize('NFKC');
     if(!q)return {ok:true,kind:'',hint:''};
     const name=String(sp[id]?.n||'').toLowerCase().normalize('NFKC');
     // A number is a Pokédex ID. Never match substrings in other families' IDs.
     if(/^\d+$/.test(q))return +id===+q?{ok:true,kind:'direct',hint:''}:{ok:false,kind:'',hint:''};
     if(name.includes(q))return {ok:true,kind:'direct',hint:''};
     const root=rootOf(id);
     if((famText.get(root)||'').includes(q))return {ok:true,kind:'family',hint:'同家族'};
     const mvHint=matchMove(id,q);
     if(mvHint)return {ok:true,kind:'move',hint:mvHint};
     return {ok:false,kind:'',hint:''};
   }
   const helper={hasMoves:!!mvList,hasEvo:!!D?.evo?.from,rootOf,famOrder:id=>famOrderMap.get(+id)||(+id*100),famMembers,matchMove,matchMon};
   searchCache679.set(sp,{moves:D?.moves,skills:s98,helper});
   return helper;
 }
 // Totals are static for a given roster, evolution table and set of open regions.
 // Only the expanded collection needs them. The team's surplus filter just needs a cap.
 const livingCatalog729=new WeakMap();
 function livingPlan729(D,rules,open){
   const sp=D.species.sp,ids=D.obtainable?.ids,megas=D.obtainable?.megas;
   let cache=livingCatalog729.get(sp);
   if(!cache||cache.rules!==rules||cache.ids!==ids||cache.idsN!==ids?.length||
      cache.megas!==megas||cache.megasN!==megas?.length){
     cache={rules,ids,megas,idsN:ids?.length,megasN:megas?.length,plans:new Map()};
     livingCatalog729.set(sp,cache);
   }
   const keys=regions.filter(k=>open.has(k)),key=keys.join('|');
   if(cache.plans.has(key))return cache.plans.get(key);
   const megaOpen=open.has('kalos');
   const base=id=>+(sp[id]?.b||rules.other?.[id]||id);
   const region=id=>{
     const n=base(id);
     for(const k of keys)if(n>=regionDex601[k][0]&&n<=regionDex601[k][1])return k;
     return '';
   };
   const reached=id=>!!region(id);
   const headOf=mid=>{
     let h=rules.roots?.[mid]||mid;
     while(!reached(h)&&rules.kids?.[h]?.length===1)h=rules.kids[h][0];
     return h;
   };
   const limits=new Map();
   function limit(id){
     if(limits.has(id))return limits.get(id);
     const info=sp[id];if(!info)return null;
     const isOne=!!rules.one?.includes(id),isLeg=!!(info.L||rules.legend?.includes(id));
     const isMega=isMegaId601(id,info),head=headOf(isMega?base(id):id);
     const slotCap=isOne||isMega?1:isLeg||id===head?2:1;
     const x={isOne,isLeg,isMega,head,slotCap};
     limits.set(id,x);return x;
   }
   const hasList=!!(ids?.length||megas?.length);
   let available;
   function listed(id){
     if(!sp[id]||id===90125||id===90225||!reached(id))return false;
     if(id===base(id))return true;
     if(isMegaId601(id,sp[id])&&!megaOpen)return false;
     if(!available){
       // Same sources as dexForms. The raid and Arceus lists supplement the stone catalogue.
       available=new Set([...(ids||[]),...(megas||[]),...megaIds417].map(Number));
       if(!hasList)for(const list of Object.values(rules.mega||{}))for(const mg of list)available.add(+mg);
     }
     return available.has(id)||hasList&&base(id)===493;
   }
   let totals;
   function regionsBlank(){
     if(!totals){
       totals={};
       for(const k of keys)totals[k]={dexTotal:0,dexCount:0,live1Have:0,live1Total:0,live2Have:0,live2Total:0,
         formTotal:0,formHave:0,exactDexCount:0,goneCount:0};
       for(const raw in sp){
         const id=+raw;if(!listed(id))continue;
         const r=totals[region(id)];
         if(id===base(id))r.dexTotal++;else r.formTotal++;
         r.live1Total++;r.live2Total+=limit(id).slotCap;
       }
     }
     return Object.fromEntries(keys.map(k=>[k,{...totals[k]}]));
   }
   const plan={base,region,reached,headOf,megaOpen,limit,listed,hasList,regionsBlank};
   cache.plans.set(key,plan);return plan;
 }
 function livingShiny679(snap,D){
   const sp=D?.species?.sp;
   if(!snap||!sp||!Array.isArray(snap.mons))return null;
   const rules=keepRules601(D);
   if(!rules)return null;
   const cfg=snap.capture505,prev=livingCache679.get(snap);
   const inputs=[sp,rules,D.obtainable?.ids,D.obtainable?.ids?.length,D.obtainable?.megas,D.obtainable?.megas?.length,
     snap.seed?.id,snap.seed?.since,snap._sig,snap.mons,snap.mons.length,snap.dexShiny,snap.dexShiny?.length,
     cfg?.open,cfg?.open?.length,cfg?.to,snap.travelTo,snap.travelTo?.length,snap.story?.unlocked,
     snap.story?.badges,snap.story?.badges?.length,cfg?.trades,cfg?.trades?.length,snap.league89?.link,snap.towerInput?.to];
   if(prev&&inputs.every((v,i)=>v===prev.inputs[i]))return prev.res;
   const plan=livingPlan729(D,rules,openRegions601(snap));
   const {base,region,reached,headOf,megaOpen,limit,listed}=plan;
   const ownById=new Map(),specimensById=new Map();
   for(const m of snap.mons){
     if(!m||!(m.s??m.shiny)||m.lent||m.borrowed||String(m.u??m.uid).startsWith('f:'))continue;
     const id=+m.i;if(!id)continue;
     ownById.set(id,(ownById.get(id)||0)+1);
     let arr=specimensById.get(id);
     if(!arr){arr=[];specimensById.set(id,arr)}
     arr.push(m);
   }
   const dexSet=new Set(Array.from(snap.dexShiny||[],Number));
   // Receiving an extra for a later evolution does not make this form a missing copy.
   // Use the actual receipt rule separately, including the outgoing trade or the wild roll.
   function missing(id,goal){
     id=+id;
     const n=ownById.get(id)||0;
     if(goal!=='live2'&&n||goal==='fam1'&&dexSet.has(id)||!listed(id))return false;
     return n<(goal==='live2'?limit(id).slotCap:1);
   }
   const evalCache=new Map();
   let evalKeep;
   function evalId(id,reg){
     const mid=+id,cKey=mid+'|'+(reg||'');
     if(evalCache.has(cKey))return evalCache.get(cKey);
     const spec=limit(mid);if(!spec)return null;
     const own=ownById.get(mid)||0,inDex=dexSet.has(mid);
     if(!evalKeep){
       const check=shinyKeep601(snap,D);
       evalKeep=typeof check==='function'?check:()=>check;
     }
     const keep=evalKeep(mid,reg),canAdd=keep?.canKeep===true;
     const out={id:mid,own,inDex,keep,...spec,goneInBag:inDex&&!own,needLive1:!own,
       needLive2:canAdd&&own<spec.slotCap,canAdd,candyTrap:own>0&&keep?.canKeep===false&&!spec.isOne};
     evalCache.set(cKey,out);return out;
   }
   let summary;
   function summarize(){
     const byRegion=plan.regionsBlank(),national=new Set(),goneSample=[];
     const eligible=id=>id!==90125&&id!==90225&&sp[id]&&reached(id);
     for(const [id,n] of ownById){
       if(!eligible(id))continue;
       const r=byRegion[region(id)],cap=limit(id).slotCap;
       // Keep an already owned special form visible even when the catalogue is incomplete.
       if(!listed(id)){r.formTotal++;r.live1Total++;r.live2Total+=cap}
       r.live1Have++;r.live2Have+=Math.min(n,cap);
       if(id!==base(id))r.formHave++;
     }
     for(const id of dexSet){
       if(!eligible(id))continue;
       const r=byRegion[region(id)],b=base(id);
       if(!national.has(b)){national.add(b);r.dexCount++}
       if(!listed(id)&&!ownById.has(id))continue;
       r.exactDexCount++;
       if(!ownById.has(id)){r.goneCount++;if(goneSample.length<24)goneSample.push(id)}
     }
     const sum={};
     for(const row of Object.values(byRegion))for(const k in row)sum[k]=(sum[k]||0)+row[k];
     let spareReady;
     return {...sum,byRegion,goneSample,hasList:plan.hasList,get spareReady(){
       if(spareReady==null){
         spareReady=0;
         for(const id of ownById.keys())if(missing(id,'live2')&&evalId(id).canAdd)spareReady++;
       }
       return spareReady;
     }};
   }
   const res={ownById,specimensById,dexSet,megaOpen,reached,headOf,evalId,missing,
     get summary(){return summary??=summarize()}};
   livingCache679.set(snap,{inputs,res});
   return res;
 }
 function surplusShinyTrade679(snap,D,opts={}){
   const sp=D?.species?.sp,tiersMap=D?.species?.market72?.tiers;
   if(!snap||!sp||!tiersMap||!Array.isArray(snap.mons))return null;
   // The team filter only needs the owned extras. Only live2 needs species
   // caps. The complete ledger and matching offers belong to the trade panel.
   const needLiving=!opts.surplusOnly||opts.goalMode==='live2';
   const living=needLiving?livingShiny679(snap,D):null;
   if(needLiving&&!living)return null;
   const now=opts.now||Date.now();
   const goalMode=['fam1','live1','live2'].includes(opts.goalMode)?opts.goalMode:'live1';
   const protectRank=[1,3,5,99].includes(+opts.protectRank)?+opts.protectRank:1;
   const protectFav=opts.protectFav!==false;
   const protectTaste=opts.protectTaste!==false;
   const teamSet=new Set((snap.team||[]).map(String));
   for(const slot of snap.under?.slots||[])for(const um of slot?.mons||[])teamSet.add(String(um?.u??um?.uid??um));
   for(const pm of snap.pension?.mons||[])teamSet.add(String(pm?.mon?.u??pm?.mon?.uid??pm?.u??pm?.uid??pm));
   const helper=searchHelper679(D);
   const baseOf=id=>sp[id]?.b||id;
   const hasTaste=m=>{
     const up=m?.taste?.up;
     return !!(up&&Object.values(up).some(v=>Number(v)>0.5));
   };
   const isProtected=m=>teamSet.has(String(m.u))||(!!m.w&&m.w!=='box')||(protectFav&&m.fav)||((m.r||0)>=protectRank)||(protectTaste&&hasTaste(m));
   const tierNames=['常见','少见','稀有'];
   // Group all owned shinies to pick protected keepers first, then expose true surplus specimens.
   const byGroup=new Map();
   for(const m of snap.mons){
     if(!m||m.lent||m.borrowed||String(m.u).startsWith('f:')||!(m.s||m.shiny))continue;
     const id=+m.i,info=sp[id];
     if(!info||id===132||info.L||info.x||info.m)continue;
     const bId=baseOf(id),tier=P.marketTier736(bId,tiersMap,snap.client640);
     if(!Number.isInteger(tier)||tier<0||tier>2)continue;
     const gKey=goalMode==='fam1'?('fam:'+helper.rootOf(id)):('id:'+id);
     let list=byGroup.get(gKey);
     if(!list){list=[];byGroup.set(gKey,list)}
     list.push(m);
   }
   const surplusMons=[];
   for(const [gKey,list] of byGroup){
     // Sort strongest/protected keepers first so keepers stay in the bag and weakest duplicates become trade candidates.
     const ordered=list.slice().sort((a,b)=>
       Number(isProtected(b))-Number(isProtected(a))||
       ((b.fav?1:0)-(a.fav?1:0))||
       ((b.r||0)-(a.r||0))||
       (Number(hasTaste(b))-Number(hasTaste(a)))||
       ((b.l||1)-(a.l||1))||
       ((b.iv??0.5)-(a.iv??0.5))
     );
     const sampleId=+ordered[0].i;
     const ev=living?.evalId(sampleId);
     const keepMin=goalMode==='fam1'?1:goalMode==='live2'?(ev?.slotCap||2):1;
     const extras=ordered.slice(keepMin).filter(m=>!isProtected(m));
     for(const m of extras){
       const id=+m.i,bId=baseOf(id),tier=Math.min(2,P.marketTier736(bId,tiersMap,snap.client640));
       const iv=Number.isFinite(+m.iv)?Math.max(0,Math.min(1,+m.iv)):0.5;
       const rawScore=P.shinyScore563(bId,now);
       const effScore=rawScore*(0.9+0.2*iv);
       surplusMons.push({
         uid:String(m.u),id,baseId:bId,name:sp[id]?.n||('#'+id),level:m.l||1,rank:m.r||0,iv,
         tier,tierTxt:tierNames[tier],rawScore,effScore,groupTotal:ordered.length,keepMin,surplusCount:extras.length
       });
     }
   }
   surplusMons.sort((a,b)=>b.effScore-a.effScore||b.tier-a.tier||a.id-b.id);
   if(opts.surplusOnly)return {surplusMons};
   const ledger=snap.trade107?globalThis.PCTradeView590?.ledger?.(snap,D.species,now):null;
   const allowance=opts.allowance||(snap.trade107&&P.tradeState107?.(snap,D.species,now));
   const sel=surplusMons.find(x=>x.uid===String(opts.selectedUid||''))||
     surplusMons.find(x=>allowance?.left?.[x.tier]>0)||surplusMons[0]||null;
   if(!sel)return {goalMode,protectRank,protectFav,protectTaste,surplusMons,selected:null,band3:[],band2:[],evoAdvice:null,living,ledger};
   const onlyMissing=opts.onlyMissing!==false;
   const tReg=opts.targetReg&&opts.targetReg!=='all'?opts.targetReg:'';
   const tQ=String(opts.targetQuery||'').trim().toLowerCase().normalize('NFKC');
   const room=P.tradeRoom688?.(snap,D,true,sel.id);
   // A named trade must match the exact rarity. Keep the other tiers only for
   // a possible evolution into that tier. Skip inaccessible and full targets.
   const regRanges=Object.entries(regionDex601);
   const regOf=id=>{
     for(const [rk,[lo,hi]] of regRanges)if(id>=lo&&id<=hi)return rk;
     return '';
   };
   const targetPool=[];
   for(let id=1;id<=721;id++){
     const info=sp[id];
     if(!info||id===132||info.L||info.x)continue;
     const tier=P.marketTier736(id,tiersMap,snap.client640);
     if(!Number.isInteger(tier)||tier<0||tier>2)continue;
     const reg=regOf(id);
     if(!living.reached(id)||tReg&&reg!==tReg||tQ&&!info.n.toLowerCase().normalize('NFKC').includes(tQ)&&String(id)!==tQ)continue;
     const missingForGoal=living.missing(id,goalMode);
     if(onlyMissing&&!missingForGoal||room&&!room(id))continue;
     const ev=living.evalId(id);
     targetPool.push({
       id,name:info.n,reg,tier,tierTxt:tierNames[tier],
       score:P.shinyScore563(id,now),inDex:ev.inDex,own:ev.own,goneInBag:ev.goneInBag,
       keepLabel:ev.keep?.keepLabel||'',canAdd:ev.canAdd,missingForGoal
     });
   }
   let band3=[],band2=[],evoAdvice=null;
   {
     const matchTargets=(effScore,giveId,giveTier)=>{
       const b3=[],b2=[];
       for(const t of targetPool){
         if(t.id===giveId||t.tier!==giveTier)continue;
         const ratio=effScore/t.score;
         if(ratio>=2.5)b3.push({...t,ratio});
         else if(ratio>=0.8)b2.push({...t,ratio});
       }
       b3.sort((a,b)=>b.score-a.score||a.id-b.id);
       b2.sort((a,b)=>b.ratio-a.ratio||b.score-a.score);
       return {b3,b2};
     };
     const curRes=matchTargets(sel.effScore,sel.baseId,sel.tier);
     band3=curRes.b3;band2=curRes.b2;
     // Check direct & downstream evolutions for trade value gain OR loss trap!
     const rules=keepRules601(D);
     const kids=rules?.kids?.[sel.baseId]||[];
     if(kids.length){
       const desc=[];
       const walk=arr=>{for(const c of arr){if(c>=1&&c<=721&&sp[c]&&!desc.includes(c)){desc.push(c);walk(rules?.kids?.[c]||[])}}};
       walk(kids);
       let bestUp=null,worstDrop=null;
       for(const cid of desc){
         const cTier=P.marketTier736(cid,tiersMap,snap.client640);
         if(!Number.isInteger(cTier)||cTier<0||cTier>2)continue;
         const cRaw=P.shinyScore563(cid,now),cEff=cRaw*(0.9+0.2*sel.iv);
         const cRes=matchTargets(cEff,cid,cTier);
         const ways=D?.evo?.from?.[cid]||[];
         const wayTxt=ways[0]?.level?('Lv.'+ways[0].level):(ways[0]?.item||'条件进化');
         const item={id:cid,name:sp[cid].n,wayTxt,rawScore:cRaw,effScore:cEff,tier:Math.min(2,cTier),tierTxt:tierNames[Math.min(2,cTier)],b3Count:cRes.b3.length,b2Count:cRes.b2.length};
         if((cRes.b3.length>band3.length||(cRes.b3.length===band3.length&&cRes.b2.length>band2.length)||cEff>sel.effScore*1.05)&&(!bestUp||item.b3Count>bestUp.b3Count||item.effScore>bestUp.effScore))bestUp=item;
         if(cEff<sel.effScore*0.85&&(!worstDrop||item.effScore<worstDrop.effScore))worstDrop=item;
       }
       if(bestUp){
         const gainTxt=(bestUp.b3Count>band3.length||band3.length>0)?`预计高需求目标 ${band3.length} → ${bestUp.b3Count} 只`:`有需求目标 ${band2.length} → ${bestUp.b2Count} 只`;
         evoAdvice={kind:'up',text:`💡 进化升值：先进化成「${bestUp.name}」（${bestUp.wayTxt}），身价 ${sel.rawScore.toFixed(2)} → ${bestUp.rawScore.toFixed(2)}（${sel.tierTxt}→${bestUp.tierTxt}额度），${gainTxt}`};
       }else if(worstDrop){
         evoAdvice={kind:'keep_base',text:`想拿来交换，建议先别进化。${sel.name}身价 ${sel.rawScore.toFixed(2)}，进化成${worstDrop.name}后约 ${worstDrop.rawScore.toFixed(2)}。`};
       }
     }
   }
   return {goalMode,protectRank,protectFav,protectTaste,surplusMons,selected:sel,band3,band2,evoAdvice,living,ledger,roomKnown:!!room};
 }
 Object.assign(P,{searchHelper679,livingShiny679,surplusShinyTrade679});
})(typeof window!=='undefined'?window.PCP:globalThis.PCP);
// The panel and the running hunt use the same evidence for a retained shiny.
// Cache only the static relationships. Space, capture settings and weather are live.
(function(P){
'use strict';
// Direct helpers in the 0.6.401 pension. Do not inherit abilities from a
// relative or a Mega. Only this static table is shared between players.
const support753=new Map(),geode753=new Set([50,74,95,299,302,524,659]);
for(const [ids,action] of [
  [[132],'提高孵出异色的概率'],[[113,242,440],'缩短孵化时间，有机会产双蛋'],
  [[115,241,517],'提高幼崽的初始等级'],[[213,357,420,669,66901,66902,66903,66904],'提高树果的效果'],
  [[263,446],'带回随机树果'],[[531],'增加寄养经验'],[[52,198,325,366,509,707],'带回金币'],
  [[108,316],'带回神奇糖果'],[[415,582,684],'带回经验糖果'],
  [geode753,'带回晶洞'],[[151],'让另一只辅助的效果翻倍'],
  [[251],'延长离线获得经验的时间'],[[385],'许愿获得奖励'],[[492,49201],'自动喂树果'],
  [[494],'让另一只辅助的效果提高一阶'],[[719],'提高带回的晶洞的稀有度']
])for(const id of ids)support753.set(id,action);
for(const [id,types] of [[36,'妖精、一般、龙'],[200,'幽灵、恶、电'],[226,'水、冰、飞行'],
  [307,'格斗、超能力、钢'],[322,'火、岩石、地面'],[682,'草、虫、毒']])
  support753.set(id,'增加'+types+'系的寄养经验');
for(const [id,fruit] of [[19,'樱子果'],[43,'靛莓果'],[120,'星桃果'],[161,'兰萨果'],[163,'橙橙果'],
  [167,'金色蔓莓果'],[177,'谜芝果'],[190,'蕉香果'],[216,'文柚果'],[272,'凰梨果'],[276,'墨莓果'],
  [278,'雾莲果'],[396,'榴石果'],[399,'橙橙果'],[417,'桃桃果'],[504,'文柚果']])
  support753.set(id,'带回'+fruit);
function wildSupport753(s,id){
  if(!s?.client640&&!s?.pen734)return '';
  if(s.client641&&+id===385)return '';
  const effect=support753.get(+id);
  if(!effect)return '';
  const badges=s.story?.badges;
  if((geode753.has(+id)||+id===719)&&!badges?.includes('Forêt'))return '';
  if(+id===278&&!badges?.some(b=>['Maître Johto','Maître Hoenn','Maître Sinnoh','Maître Unys'].includes(b)))return '';
  if(+id===396&&!(s.story?.unlocked>=84&&(s.travelTo||s.capture505?.open)?.includes('kalos')))return '';
  return effect;
}
const wildIndexes690=[new WeakMap(),new WeakMap()];
function wildUses690(D,now=Date.now(),snap){
  const S=D.species,sp=S.sp,rules=D.wild?.catch505,eg=D.endgame565;
  const modern=snap?.client640===true,indexes=wildIndexes690[+modern];
  const totals=globalThis.PCPCombatCore569?.statTotal735?.(S.statTotal,modern)??S.statTotal;
  let index=indexes.get(S);
  if(!index||index.eg!==eg||index.rules!==rules||index.totals!==totals){
    const teams=new Map(),forms=new Set(),mega=new Set();
    for(const ids of Object.values(rules?.mega||{}))for(const id of ids)mega.add(+id);
    for(const [id,base] of S.forms||S.shinyForms251||[])if(!mega.has(id)&&id<90000)forms.add(base);
    for(const [key,label] of [['candy','糖厂'],['bloc','方块'],['ug','地下']]){
      for(const group of Object.values(eg?.[key]||{}))for(const [id,shiny] of group){
        if(!shiny)continue;
        if(!teams.has(id))teams.set(id,new Set());
        teams.get(id).add(label);
      }
    }
    index={eg,rules,teams,forms,totals,paths:new Map()};indexes.set(S,index);
  }
  const climate=P.shinyLast563(now);
  if(index.climate!==climate){index.values=new Map();index.climate=climate}
  const cache=index.values;
  return id=>{
    if(cache.has(id))return cache.get(id);
    let path=index.paths.get(id);
    if(!path){
      // Walk forward only. An evolved branch cannot be trained into its sibling.
      const children=new Set([id]),megas=new Set();
      for(const i of children){
        for(const to of rules?.kids?.[i]||[])if(sp[to])children.add(to);
        for(const to of rules?.mega?.[i]||[])if(sp[to])megas.add(to);
      }
      const targets=[...children,...megas].filter(i=>index.teams.has(i));
      const grad=targets.includes(id)?id:targets.sort((a,b)=>index.teams.get(b).size-index.teams.get(a).size)[0];
      const power=i=>totals?.[i]||0;
      // A different evolution branch's stats do not describe the team member.
      const strong=megas.has(grad)?[...children].find(i=>rules.mega[i]?.includes(grad)):
        grad||[...children].sort((a,b)=>power(b)-power(a))[0];
      path={grad,teams:[...(index.teams.get(grad)||[])],mega:megas.size>0,megaGrad:megas.has(grad),
        multi:index.forms.has(sp[id]?.b||id)||children.has(676)||children.has(666),
        strong,bst:power(strong)};
      index.paths.set(id,path);
    }
    const info=sp[id],base=info?.b||id,tier=S.market72?.tiers?.[base];
    const tradable=info&&id!==132&&!info.L&&!info.x&&!info.m&&Number.isInteger(tier)&&tier>=0&&tier<=2;
    const heat=tradable?P.shinyScore563(base,now):0;
    const {grad,teams,mega,megaGrad,multi,strong,bst}=path,reasons=[];
    const title=i=>sp[i]?.n||('#'+i);
    if(grad)reasons.push((grad===id?'':'进化成'+title(grad)+' · ')+teams.join('、')+'毕业队');
    if(mega)reasons.push(megaGrad?'需 Mega 进化':rules.mega[id]?.length?'可 Mega 进化':'进化后可 Mega');
    if(bst>=500)reasons.push((strong===id||grad===strong?'':title(strong)+' ')+'种族值 '+bst);
    if(multi)reasons.push('多形态');
    if(heat>=2)reasons.push('交换热度 ×'+heat.toFixed(1));
    // Rank by practical uses, then by strength and demand within the group.
    const uses=Number(mega)+Number(multi)+Number(heat>=2)+Number(bst>=500);
    const result={...path,heat,uses,reasons};
    cache.set(id,result);return result;
  };
}
// The same collection and route order drives the cards, the expanded list
// and nearby automatic choices. A support effect is a label, never a tier.
function wildOrder842(s,D,now=Date.now(),idx=P.wildShinyIndex(s),planned=new Set()){
  const {species:S,wild:W}=D,sp=S.sp,root=P.wildFamily102(W,S,D.evo),use=wildUses690(D,now,s);
  const best=P.encounterBest(W,s.story.unlocked),cache=new Map(),known=new Set(),living=new Set(),bases=new Set();
  const register=id=>{known.add(root(id));bases.add(sp[id]?.b||id)};
  for(const id of idx.dexShiny)register(id);
  for(const id of idx.monShiny){register(id);living.add(root(id))}
  for(const id of planned)register(id);
  const missing=id=>idx.stateOf(id)==='miss'&&!planned.has(id);
  function goal(id){
    if(cache.has(id))return cache.get(id);
    const state=idx.stateOf(id),info=use(id),base=sp[id]?.b||id,family=root(id);
    let tier,reason;
    if(state==='miss'){
      tier=P.shinyTier105(id,known.has(family));
      reason=tier===0?'稀有形态':tier===1?'家族首闪':bases.has(base)?'补缺形态':'补家族图鉴';
    }else if(state==='have'){
      tier=7;reason='可留 +1';
    }else if(id===676&&Array.from({length:9},(_,i)=>67601+i).some(missing)){
      tier=3;reason='补回后可改造型';
    }else if((id===664||id===665)&&P.vivGroups?.[s.patternZone]?.some(g=>g.some(missing))){
      tier=3;reason='进化有机会补花纹';
    }else if(info.grad||info.bst>=500){
      tier=4;reason=info.grad?'补回毕业队成员':'补回强力异色';
    }else if(!living.has(family)&&!W.catch505?.roots?.[id]&&!W.catch505?.roots?.[base]&&base===id){
      tier=5;reason='家族已空 · 补回基础形态';
    }else{
      tier=6;reason='补回曾有异色';
    }
    const rate=D.capture?.[id]||D.capture?.[base],cap=rate?.[1]?3/255:rate?.[0]*.6/255;
    const result={tier,reason,info,cap,state};
    cache.set(id,result);return result;
  }
  function rank(id,m,prob=1){
    const {tier,info,cap}=goal(id);
    const chance=best.get(m.id)??m.share??1;
    const hard=m.myth||chance<.01?0:chance<.05||cap<.15?1:2;
    const gate=m.restriction||'';
    const when=gate==='天气限定'?0:/昼夜|夜间|白天|清晨/.test(gate)?1:2;
    return [tier,prob>=.999999?0:1,hard,when,info.mega?0:1,
      tier>=4&&info.grad?0:1,tier>=4?-info.teams.length:0,
      chance*(cap||1),-prob,tier>=4?-info.bst:0,tier>=4?-info.heat:0];
  }
  return {goal,rank,best};
}
function compareWild842(a,b){
  for(let i=0;i<a.length;i++)if(a[i]!==b[i])return a[i]-b[i];
  return 0;
}
function wildPicks690(s,D,q,rows,opt={}){
  if(!s?.seed||!D?.species?.sp||!D.wild||!Number.isSafeInteger(s.wildN)||!Number.isInteger(s.story?.unlocked)||
    s.capture505?.on===false||s.capture505?.full||s.huntCapture===false||s.rst?.battleShiny)return [];
  const now=opt.now??Date.now(),pref=P.autoPref(q,s),skip=new Set(pref.skip),seed=s.seed.since+':'+s.seed.id;
  const bookings=(q.items||[]).filter(x=>!x.candy561&&(!x.seed||x.seed===seed));
  const reserved=new Set(bookings.map(x=>x.at)),planned=new Set(bookings.filter(x=>!x.normal506).map(x=>x.formId||x.id));
  const idx=opt.shIdx||P.wildShinyIndex(s);
  const order=opt.order842||wildOrder842(s,D,now,idx,planned);
  const rewind=+(s.rst?.battleKind==='wild'&&s.rst?.battleWk===s.wildN-1);
  const compare=(a,b)=>compareWild842(a.rank,b.rank);
  const byId=new Map();
  let keep;
  for(const row of rows){
    const {entry:m,region}=row,at=region?.next?.at,left=at-s.wildN+1;
    if(!m||row.locked||m.ci>s.story.unlocked||!Number.isSafeInteger(at)||left<=0||!m.wildCount||
       left+rewind<=m.wildBefore||reserved.has(at)||opt.automatic&&(
         at===pref.skipAt690||pref.skipped690?.includes(at)||bookings.some(x=>P.ordinaryOverlap506({at,ci:m.ci,part:m.part,nm:m.nm},x,D.wild))))continue;
    const stages=m.stages?.length?m.stages:[{id:row.id,p:1}],eligible=[];
    for(const stage of stages){
      const {id,p}=stage;
      if(!(p>0)||!D.species.sp[id]||skip.has(id)||planned.has(id)||id===666&&!P.vivGroups?.[s.patternZone]||
         P.huntIds.includes(id)&&P.huntBlock(s,id))continue;
      const shot=id===row.id&&row.shot?row.shot:opt.shot?.(id,at,region.next.time??now,region.reg,true,undefined,m);
      if(!shot?.ok||shot.why!=='hit')continue;
      const state=idx.stateOf(id),miss=state==='miss';
      if(!miss){
        keep??=P.shinyKeep601(s,D);
        if(typeof keep!=='function'||keep(id,region.reg)?.canKeep!==true)continue;
      }
      eligible.push({id,prob:p,shot,state,miss});
    }
    const safe=eligible.reduce((sum,x)=>sum+x.prob,0);
    if(!eligible.length||opt.automatic&&safe<.999999)continue;
    for(const item of eligible){
      const {id,prob}=item,{tier,info,reason}=order.goal(id);
      const rank=order.rank(id,m,prob);
      rank.push(left,m.ci===s.rst?.ch?0:1,m.wildBefore,m.ci,m.part,id);
      const pick={...row,...item,rank,tier842:tier,info,reason,safe,alternates:eligible.map(x=>x.id)};
      if(!byId.has(id)||compare(pick,byId.get(id))<0)byId.set(id,pick);
    }
  }
  // The panel needs three cards. Keep only the best K after deduplication
  // instead of sorting every reachable map. Automatic route validation still
  // needs all fallback routes if the first one fails.
  const ranked=[];
  if(opt.limit>0&&opt.limit<=3){
    for(const candidate of byId.values()){
      let i=ranked.length;
      while(i>0&&compare(candidate,ranked[i-1])<0)i--;
      if(i<opt.limit)ranked.splice(i,0,candidate);
      if(ranked.length>opt.limit)ranked.pop();
    }
  }else{
    ranked.push(...byId.values());ranked.sort(compare);
    if(opt.limit>0)ranked.length=Math.min(ranked.length,opt.limit);
  }
  for(const pick of ranked){
    const info=pick.info;
    pick.support=wildSupport753(s,pick.id);
    pick.info=pick.support?{...info,reasons:['培育屋 · '+pick.support,...info.reasons]}:info;
  }
  return ranked;
}
// Only inspect nearby encounters. Even the longest current chapter has 25
// wild slots. Outside this horizon the existing special hunt keeps running.
function nearWild690(s,D,q,now=Date.now(),cache={}){
  const W=D?.wild,n=s?.wildN,a=s?.rst;
  if(!W?.key||!D.species?.regions||!D.capture||!s?.seed||!Number.isSafeInteger(n)||n<0||
      !a||a.why||a.battleShiny||s.lockOnly||!s.wildGifts||!Array.isArray(s.mons)||!s.mons.length||
      !Number.isInteger(s.story?.unlocked)||!s.capture505?.on||s.capture505.shiny===false||
      s.capture505.full||s.huntCapture===false||!q?.items||q.items.length>=20)return null;
  const pref=P.autoPref(q,s),seed=s.seed.since+':'+s.seed.id;
  if(pref.off||!pref.autoPriority441||q.items.some(x=>x.at<n||x.seenBattleAt||x.seed&&x.seed!==seed)||
     q.wishes?.some(w=>w.owner===pref.owner&&!w.auto))return null;
  const buff=P.wildShinyBuff(s,now),maxRate=P.wildRate(W.shinyRate,true,buff);
  const R=P.mkRoll(W.key,s.seed.since,s.seed.id),limit=Math.min(n+32,q.items[0]?.at??Infinity);
  // Retain every possible roll in the window. A boosted-only roll, a cancelled
  // opportunity or a failed capture must not mask the one directly after it.
  const reuse=cache.seed===seed&&cache.W===W&&cache.rate===maxRate&&cache.start<=n&&cache.end>=n&&Array.isArray(cache.slots);
  const slots=reuse?cache.slots.filter(at=>at>=n&&at<limit):[];
  for(let at=reuse?cache.end:n;at<limit;at++)if(R('wild',at,0)<maxRate)slots.push(at);
  Object.assign(cache,{seed,W,rate:maxRate,start:n,end:limit,slots});
  let registered,forecast,shIdx,shot,backup;
  for(const at of slots){
    if(at===pref.skipAt690||pref.skipped690?.includes(at)||q.items.some(it=>P.ordinaryOverlap506({at},it,W))||P.wildOrdinalInfo556(R,at)?.impossible)continue;
    forecast??=P.wildForecast(R,n,W,s,s.wildPace,now);
    registered??=P.wildRegistered(D.species,s);
    const left=at-n+1,time=forecast.timeOf(left),roll=R('wild',at,0);
    const regs=[...new Set(W.ch.filter(c=>c.i<=s.story.unlocked&&D.species.regions[c.reg]).map(c=>c.reg))]
      .filter(reg=>roll<P.wildRate(W.shinyRate,P.wildRegionDone(D.species.regions[reg],registered),P.wildShinyBuff(s,time)));
    if(!regs.length)continue;
    shIdx??=P.wildShinyIndex(s);
    shot??=P.wildCatcher505(s,W,D.species,D.capture,{R});
    const result=nearAt690(s,D,q,now,{R,regs,buff,registered,shIdx,shot,forecast,at,left,time,seed},cache.rejected?.snapshot===s?cache.rejected.head:null);
    if(result?.pick.tier842===0)return result;
    if(result&&(!backup||result.pick.tier842<backup.pick.tier842))backup=result;
  }
  return backup||null;
}
function nearAt690(s,D,q,now,{R,regs,buff,registered,shIdx,shot,forecast,at,left,time,seed},rejected){
  const W=D.wild;
  P.setWildMeta(W,s.wildGifts);
  const buffs=P.wildBuffCtx({...s,now:time,W,tierOf:id=>D.species.sp?.[id]?.y||0});
  const regions=P.predictWildRegions(R,s.wildN,W,{unlocked:s.story.unlocked,regs,buff,registered,shinyState:shIdx,
    regions:D.species.regions,enterAt:now,patternZone:s.patternZone,phaseOf:P.wildPhaseAt,
    forecast:{...forecast,hits:rate=>[{at,left,time,rate:at>=forecast.cut?rate/2:rate}]},
    wxOf:(ci,name,indoor,t)=>P.wildSky(ci,name,indoor,t,s.roam,D.wx),buffOf:()=>buffs});
  const rows=[];
  for(const region of regions)for(const entry of region.maps){
    if(rejected?.at===at&&rejected.ci===entry.ci&&rejected.part===entry.part&&rejected.nm===entry.nm)continue;
    rows.push({entry,region,id:entry.formId||entry.id,part:entry.part});
  }
  const picks=wildPicks690(s,D,q,rows,{now,shIdx,shot,automatic:true});
  for(const pick of picks){
    const {entry:m,region:r,id}=pick,ch=W.ch.find(x=>x.i===m.ci);
    const lock={ci:m.ci,part:m.part,nm:m.nm,label:m.label,reg:r.reg,rate:r.rate,id:m.id,formId:id,
      at,seed,smart690:true,rescue102:true,alternates102:pick.alternates,requireCatch505:true};
    const guide=P.wildLockGuide(lock,s,ch,now);
    if(guide.phenomWarn||!['wait','continue','continueToEnd','switch','restart'].includes(guide.state))continue;
    return {lock,pick};
  }
  return null;
}
Object.assign(P,{wildSupport753,wildUses690,wildOrder842,compareWild842,wildPicks690,nearWild690});
})(typeof window!=='undefined'?window.PCP:globalThis.PCP);
globalThis.PCP.skillsFor736=function(modern){
  const P=globalThis.PCP,table=P.skills98;
  if(typeof modern!=='boolean')modern=P.client640?.()??globalThis.PCC?.is640?.()??false;
  return modern?globalThis.PCPCombatCore569?.skillData736?.(table)??table:table;
};
// Expand a static default only for the open card or the current lineup.
globalThis.PCP.plan98=function(m,modern){
  if(!m)return null;
  const table=globalThis.PCP.skillsFor736(modern),entry=table.rows[m.i];
  if(!entry)return null;
  const [name,learn,initial]=entry,seen=new Map(),lv=Math.min(100,+m.l||1);
  const off=table.enabled.includes(+m.i)?initial:[];
  const book=globalThis.PCP.skillBook101,full=lv===100&&book?.rows[m.i];
  const t=m.taste,up=t?.up||{};
  // Exact trained builds only. For partial or unidentified builds use the intersection.
  const profile=!t||(!up.atk&&!up.spa&&!['atk','spa'].includes(t.h))?0:
    t.h==='spa'&&up.atk===25&&!up.spa?1:t.h==='atk'&&up.spa===25&&!up.atk?2:-1;
  const [spare,rare]=full?(full[profile]||full[3]):[[],[]];
  const override=lv===100&&book?.changes[m.i];
  for(let j=0;j<learn.length;j+=2){
    if(learn[j]>lv)continue;
    const ix=learn[j+1],[key,label]=table.dict[ix];
    // A full-HP comparison cannot justify disabling a conditional attack.
    const conditional=table.client640&&globalThis.PCPCombatCore569.dynamic736(key);
    const optional=conditional?'':spare.includes(ix)?'可关':rare.includes(ix)?'备用':'';
    const enable=override?!override.includes(key):!off.includes(ix);
    seen.set(key,{key,name:label||key,enable,optional});
  }
  const moves=[...seen.values()];
  return {uid:String(m.u),id:m.i,name,boss:'通用',general98:true,moves,
    target:moves.filter(x=>!x.enable).map(x=>x.key).sort()};
};
// Generated skills98
;globalThis.PCP.skills98={"enabled":[2,3,12,25,26,39,40,41,42,47,49,69,70,71,72,73,82,91,102,103,114,125,126,131,135,142,145,165,169,170,171,172,174,177,179,180,181,188,189,200,233,238,240,267,278,279,285,292,302,310,313,325,336,405,406,429,465,467,590,591,595,603,604,615,666,683,695,711,715,17201,47901,47903,47905,66601,66602,66603,66604,66605,66606,66607,66608,66609,66610,66611,66612,66613,66614,66615,66616,66617,66618,66619,70031,71002,71003,71101,71421,71501,71502,71811,72601,73101,73341],"dict":[["tackle","撞击"],["vine-whip","藤鞭"],["razor-leaf","飞叶快刀"],["acid-spray","酸液炸弹"],["magical-leaf","魔法叶"],["venoshock","毒液冲击"],["seed-bomb","种子炸弹"],["take-down","猛撞"],["giga-drain","终极吸取"],["grass-pledge","草之誓约"],["sludge-bomb","污泥炸弹"],["power-whip","强力鞭打"],["double-edge","舍身冲撞"],["solar-beam","日光束"],["leaf-storm","飞叶风暴"],["petal-blizzard","落英缤纷"],["poison-jab","毒击"],["petal-dance","花瓣舞"],["scratch","抓"],["ember","火花"],["dragon-breath","龙息"],["metal-claw","金属爪"],["flame-charge","蓄能焰袭"],["incinerate","烧尽"],["fury-swipes","乱抓"],["slash","劈开"],["flamethrower","喷射火焰"],["inferno","炼狱"],["fire-blast","大字爆炎"],["overheat","过热"],["air-slash","空气斩"],["hurricane","暴风"],["water-gun","水枪"],["rapid-spin","高速旋转"],["bite","咬住"],["water-pulse","水之波动"],["bubble-beam","泡沫光线"],["aqua-tail","水流尾"],["headbutt","头锤"],["hydro-pump","水炮"],["wave-crash","波动冲"],["skull-bash","火箭头锤"],["flash-cannon","加农光炮"],["bug-bite","虫咬"],["confusion","念力"],["struggle-bug","虫之抵抗"],["psybeam","幻象光线"],["gust","起风"],["silver-wind","银色旋风"],["bug-buzz","虫鸣"],["poison-sting","毒针"],["twineedle","双针"],["fury-attack","乱击"],["pursuit","追打"],["assurance","恶意追击"],["u-turn","急速折返"],["x-scissor","十字剪"],["outrage","逆鳞"],["swift","高速星星"],["pluck","啄食"],["twister","龙卷风"],["razor-wind","旋风刀"],["fly","飞翔"],["sky-attack","神鸟猛击"],["cut","居合斩"],["crunch","咬碎"],["super-fang","愤怒门牙"],["peck","啄"],["aerial-ace","燕返"],["drill-peck","啄钻"],["drill-run","直冲钻"],["wrap","紧束"],["poison-tail","毒尾"],["slam","摔打"],["mud-bomb","泥巴炸弹"],["gunk-shot","垃圾射击"],["belch","打嗝"],["thunder-shock","电击"],["quick-attack","电光一闪"],["double-kick","二连踢"],["electro-ball","电球"],["charge-beam","充电光束"],["electroweb","电网"],["shock-wave","电击波"],["spark","电光"],["thunder-punch","雷电拳"],["thunderbolt","十万伏特"],["wild-charge","疯狂伏特"],["iron-tail","铁尾"],["thunder","打雷"],["zap-cannon","电磁炮"],["rollout","滚动"],["fury-cutter","连斩"],["magnitude","震级"],["bulldoze","重踏"],["stomping-tantrum","跺脚"],["dig","挖洞"],["gyro-ball","陀螺球"],["earthquake","地震"],["crush-claw","撕裂爪"],["earth-power","大地之力"],["mud-slap","掷泥"],["sand-tomb","流沙地狱"],["mud-shot","泥巴射击"],["body-slam","泰山压顶"],["high-horsepower","十万马力"],["superpower","蛮力"],["horn-attack","角撞"],["megahorn","超级角击"],["thrash","大闹一番"],["pound","拍击"],["stored-power","辅助力量"],["double-slap","连环巴掌"],["disarming-voice","魅惑之声"],["draining-kiss","吸取之吻"],["wake-up-slap","唤醒巴掌"],["dazzling-gleam","魔法闪耀"],["meteor-mash","彗星拳"],["moonblast","月亮之力"],["payback","以牙还牙"],["feint-attack","出奇一击"],["hex","祸不单行"],["flame-burst","烈焰溅射"],["extrasensory","神通力"],["mystical-fire","魔法火焰"],["heat-wave","热风"],["covet","渴望"],["hyper-voice","巨声"],["play-rough","嬉闹"],["echoed-voice","回声"],["tera-blast","太晶爆发"],["absorb","吸取"],["wing-attack","翅膀攻击"],["astonish","惊吓"],["poison-fang","剧毒牙"],["leech-life","吸血"],["brave-bird","勇鸟猛攻"],["acid","溶解液"],["mega-drain","超级吸取"],["sludge-wave","污泥波"],["grass-knot","打草结"],["bullet-seed","种子机关枪"],["pounce","虫扑"],["skitter-smack","爬击"],["lunge","猛扑"],["zen-headbutt","意念头锤"],["psychic","精神强念"],["sucker-punch","突袭"],["tri-attack","三重攻击"],["fake-out","击掌奇袭"],["feint","佯攻"],["pay-day","聚宝功"],["night-slash","暗袭要害"],["power-gem","力量宝石"],["scald","热水"],["surf","冲浪"],["low-kick","踢倒"],["seismic-toss","地球上投"],["low-sweep","下盘踢"],["retaliate","报仇"],["cross-chop","十字劈"],["close-combat","近身战"],["rage","愤怒"],["rage-fist","愤怒之拳"],["flame-wheel","火焰轮"],["fire-fang","火焰牙"],["reversal","起死回生"],["flare-blitz","闪焰冲锋"],["extreme-speed","神速"],["chilling-water","泼冷水"],["waterfall","攀瀑"],["liquidation","水流裂破"],["dynamic-punch","爆裂拳"],["psywave","精神波"],["psyshock","精神冲击"],["night-shade","黑夜魔影"],["future-sight","预知未来"],["revenge","报复"],["knock-off","拍落"],["brick-break","劈瓦"],["submission","地狱翻滚"],["strength","怪力"],["dual-chop","二连劈"],["trailblaze","起草"],["grassy-glide","青草滑梯"],["energy-ball","能量球"],["leaf-blade","叶刃"],["constrict","缠绕"],["brine","盐水"],["rock-tomb","岩石封锁"],["rock-slide","岩崩"],["rock-blast","岩石爆击"],["stone-edge","尖石攻击"],["self-destruct","自爆"],["explosion","大爆炸"],["steamroller","疯狂滚压"],["heavy-slam","重磅冲撞"],["stomp","踩踏"],["bounce","弹跳"],["smart-strike","修长之角"],["psychic-noise","精神噪音"],["magnet-bomb","磁铁炸弹"],["sonic-boom","音爆"],["mirror-shot","镜光射击"],["acrobatics","杂技"],["double-hit","二连击"],["jump-kick","飞踢"],["icy-wind","冰冻之风"],["aurora-beam","极光束"],["ice-beam","冰冻光束"],["signal-beam","信号光束"],["avalanche","雪崩"],["icicle-spear","冰锥"],["ice-spinner","冰旋"],["blizzard","暴风雪"],["triple-axel","三旋击"],["sludge","污泥攻击"],["fling","投掷"],["ice-shard","冰砾"],["razor-shell","贝壳刃"],["spike-cannon","尖刺加农炮"],["icicle-crash","冰柱坠击"],["lick","舌舔"],["smog","浊雾"],["dark-pulse","恶之波动"],["shadow-ball","暗影球"],["dream-eater","食梦"],["shadow-punch","暗影拳"],["bind","绑紧"],["rock-throw","落石"],["synchronoise","同步干扰"],["vice-grip","夹住"],["flail","抓狂"],["dive","潜水"],["crabhammer","蟹钳锤"],["volt-switch","伏特替换"],["barrage","投球"],["uproar","吵闹"],["egg-bomb","炸蛋"],["wood-hammer","木槌"],["false-swipe","点到为止"],["bone-club","骨棒"],["bone-rush","骨棒乱打"],["bonemerang","骨头回力镖"],["blaze-kick","火焰踢"],["facade","硬撑"],["mega-kick","百万吨重踢"],["high-jump-kick","飞膝踢"],["mach-punch","音速拳"],["comet-punch","连续拳"],["bullet-punch","子弹拳"],["fire-punch","火焰拳"],["ice-punch","冰冻拳"],["dizzy-punch","迷昏拳"],["drain-punch","吸取拳"],["mega-punch","百万吨重拳"],["focus-punch","真气拳"],["hidden-power","觉醒力量"],["clear-smog","清除之烟"],["smack-down","击落"],["chip-away","逐步击破"],["hammer-arm","臂锤"],["last-resort","珍藏"],["ancient-power","原始之力"],["dragon-pulse","龙之波动"],["vacuum-wave","真空波"],["dual-wingbeat","双翼"],["powder-snow","细雪"],["frost-breath","冰息"],["discharge","放电"],["giga-impact","终极冲击"],["lava-plume","喷烟"],["hyper-beam","破坏光线"],["raging-bull","怒牛"],["whirlpool","潮旋"],["ice-fang","冰冻牙"],["dragon-rage","龙之怒"],["dragon-tail","龙尾"],["muddy-water","浊流"],["pin-missile","飞弹针"],["temper-flare","豁出去"],["aqua-jet","水流喷射"],["thunder-fang","雷电牙"],["iron-head","铁头"],["snore","打鼾"],["air-cutter","空气利刃"],["burning-jealousy","妒火"],["scale-shot","鳞射"],["dragon-rush","龙之俯冲"],["dragon-claw","龙爪"],["aura-sphere","波导弹"],["psystrike","精神击破"],["psycho-cut","精神利刃"],["psychic-fangs","精神之牙"],["solar-blade","日光刃"],["fire-pledge","火之誓约"],["eruption","喷火"],["flip-turn","快速折返"],["infestation","死缠烂打"],["shadow-sneak","影子偷袭"],["cross-poison","十字毒刃"],["fairy-wind","妖精之风"],["alluring-voice","魅诱之声"],["head-smash","双刃头锤"],["snarl","大声咆哮"],["thief","小偷"],["lash-out","泄愤"],["foul-play","欺诈"],["twin-beam","双光束"],["hyper-drill","强力钻"],["sky-uppercut","冲天拳"],["fell-stinger","致命针刺"],["steel-wing","钢翼"],["arm-thrust","猛推"],["throat-chop","地狱突刺"],["beat-up","围攻"],["bubble","泡沫"],["octazooka","章鱼桶炮"],["present","礼物"],["breaking-swipe","广域破坏"],["draco-meteor","流星群"],["rock-smash","碎岩"],["triple-kick","三连踢"],["sacred-fire","神圣之火"],["weather-ball","气象球"],["aeroblast","气旋攻击"],["fire-spin","火焰旋涡"],["leafage","树叶"],["shadow-claw","暗影爪"],["phantom-force","潜灵奇袭"],["boomburst","爆音波"],["force-palm","发劲"],["vital-throw","借力摔"],["smelling-salts","清醒"],["body-press","扑击"],["headlong-rush","突飞猛扑"],["meteor-beam","流星光束"],["secret-power","秘密之力"],["poltergeist","灵骚"],["axe-kick","下压踢"],["nuzzle","蹭蹭脸颊"],["water-spout","喷水"],["expanding-force","广域战力"],["power-trip","嚣张"],["freeze-dry","冷冻干燥"],["heart-stamp","爱心印章"],["mist-ball","薄雾球"],["luster-purge","洁净光芒"],["origin-pulse","根源波动"],["precipice-blades","断崖之剑"],["dragon-ascent","画龙点睛"],["doom-desire","破灭之愿"],["psycho-boost","精神突进"],["power-up-punch","增强拳"],["raging-fury","大愤慨"],["hyper-fang","必杀门牙"],["become-god","成为神"],["supercell-slam","闪电强袭"],["attack-order","攻击指令"],["chatter","喋喋不休"],["focus-blast","真气弹"],["rock-wrecker","岩石炮"],["ominous-wind","奇异之风"],["mystical-power","神秘之力"],["roar-of-time","时光咆哮"],["spacial-rend","亚空裂斩"],["magma-storm","熔岩风暴"],["rock-climb","攀岩"],["crush-grip","捏碎"],["shadow-force","暗影潜袭"],["seed-flare","种子闪光"],["judgment","制裁光砾"],["searing-shot","火焰弹"],["v-create","Ｖ热焰"],["leaf-tornado","青草搅拌器"],["round","轮唱"],["circle-throw","巴投"],["needle-arm","尖刺臂"],["night-daze","暗黑爆破"],["tail-slap","扫尾拍打"],["horn-leech","木角"],["gear-grind","齿轮飞盘"],["head-charge","爆炸头突击"],["fire-lash","火焰鞭"],["sacred-sword","圣剑"],["bleakwind-storm","枯叶风暴"],["sky-drop","自由落体"],["wildbolt-storm","鸣雷风暴"],["fusion-flare","交错火焰"],["blue-flare","青焰"],["fusion-bolt","交错闪电"],["bolt-strike","雷击"],["scorching-sands","热沙大地"],["sandsear-storm","热沙风暴"],["glaciate","冰封世界"],["secret-sword","神秘之剑"],["relic-song","古老之歌"],["techno-blast","高科技光炮"],["water-shuriken","飞水手里剑"],["darkest-lariat","ＤＤ金勾臂"],["clamp","贝壳夹击"],["karate-chop","空手劈"],["flying-press","飞身重压"],["parabolic-charge","抛物面充电"],["branch-poke","木枝突刺"],["oblivion-wing","归天之翼"],["thousand-arrows","千箭齐发"],["thousand-waves","千波激荡"],["lands-wrath","大地神力"],["core-enforcer","核心惩罚者"],["diamond-storm","钻石风暴"],["hyperspace-hole","异次元洞"],["steam-eruption","蒸汽爆炸"],["judgment-fire","制裁光砾（火）"],["judgment-water","制裁光砾（水）"],["judgment-grass","制裁光砾（草）"],["judgment-electric","制裁光砾（电）"],["judgment-ice","制裁光砾（冰）"],["judgment-fighting","制裁光砾（格斗）"],["judgment-poison","制裁光砾（毒）"],["judgment-ground","制裁光砾（地面）"],["judgment-flying","制裁光砾（飞行）"],["judgment-psychic","制裁光砾（超能力）"],["judgment-bug","制裁光砾（虫）"],["judgment-rock","制裁光砾（岩石）"],["judgment-ghost","制裁光砾（幽灵）"],["judgment-dragon","制裁光砾（龙）"],["judgment-dark","制裁光砾（恶）"],["judgment-steel","制裁光砾（钢）"],["freeze-shock","冰冻伏特"],["ice-burn","极寒冷焰"],["techno-blast-water","高科技光炮（水）"],["techno-blast-electric","高科技光炮（电）"],["techno-blast-fire","高科技光炮（火）"],["techno-blast-ice","高科技光炮（冰）"],["will-o-wisp","鬼火"],["toxic","剧毒"],["sleep-powder","催眠粉"],["spore","蘑菇孢子"],["hypnosis","催眠术"],["sing","唱歌"],["lovely-kiss","恶魔之吻"],["stun-spore","麻痹粉"],["thunder-wave","电磁波"],["glare","大蛇瞪眼"],["poison-powder","毒粉"],["poison-gas","毒瓦斯"],["confuse-ray","奇异之光"],["supersonic","超音波"],["sweet-kiss","天使之吻"],["judgment-fairy","制裁光砾（妖精）"],["dark-void","暗黑洞"],["hyperspace-fury","异次元猛攻"]],"rows":{"1":["妙蛙种子",[1,0,6,1,12,2,16,3,20,4,25,5,38,6,43,7,48,8,52,9,56,10,65,11,85,12,89,13,93,14,30,445,34,437],[437]],"2":["妙蛙草",[1,0,5,1,12,2,17,3,21,4,25,5,39,6,43,7,48,8,53,9,57,10,65,12,85,11,89,13,93,14,30,445,35,437],[437]],"3":["妙蛙花",[1,0,5,1,12,2,17,3,22,4,26,5,40,6,44,15,48,7,53,16,57,8,61,9,66,10,71,11,85,12,89,17,94,13,99,14,30,445,35,437],[437]],"4":["小火龙",[1,18,6,19,12,20,16,21,21,22,26,23,30,24,34,25,39,26,44,27,64,28,84,29],[]],"5":["火恐龙",[1,18,6,19,12,20,16,21,20,23,25,24,29,25,33,26,50,27,65,28,85,29],[]],"6":["喷火龙",[1,18,5,19,12,20,16,21,20,23,25,24,30,25,34,26,50,30,65,27,70,31,74,28,85,29],[]],"7":["杰尼龟",[1,0,5,32,10,33,15,34,19,35,23,36,28,37,36,38,56,39,76,40,85,41],[]],"8":["卡咪龟",[1,0,5,32,9,33,14,34,19,35,23,36,30,37,36,38,56,39,76,41,85,40],[]],"9":["水箭龟",[1,0,6,32,10,33,14,34,19,35,24,36,30,37,36,38,41,42,56,39,76,41,85,40],[]],"10":["绿毛虫",[1,0,9,43],[]],"11":["铁甲蛹",[1,0,9,43],[]],"12":["巴大蝶",[1,0,9,44,14,43,32,45,36,46,40,47,45,48,50,30,54,49,58,31,5,448,18,445,22,442,27,437],[448,442,437]],"13":["独角虫",[1,50,9,43],[]],"14":["铁壳蛹",[1,50,9,43],[]],"15":["大针蜂",[1,50,6,51,11,43,15,52,19,53,24,5,29,54,33,55,37,56,42,16,55,57],[]],"16":["波波",[1,0,9,47,15,58,20,59,24,60,29,61,34,38,45,62,49,7,65,12,85,63],[]],"17":["比比鸟",[1,0,9,47,15,58,20,59,25,60,29,61,33,38,45,62,49,7,65,31,85,12,90,63],[]],"18":["大比鸟",[1,0,9,47,15,58,19,59,24,60,29,61,45,62,50,7,65,31,85,12,89,63],[]],"19":["小拉达",[1,0,10,34,15,64,19,7,24,65,29,66,48,12,68,41],[]],"20":["拉达",[1,0,10,34,15,64,19,7,24,65,34,66,54,12,74,41],[]],"21":["烈雀",[1,67,8,54,13,52,18,68,22,7,36,69,45,62,65,12,85,63],[]],"22":["大嘴雀",[1,67,8,54,12,52,17,68,23,7,41,69,45,70,50,62,65,12,85,63],[]],"23":["阿柏蛇",[1,71,6,50,10,34,19,72,24,16,28,73,33,74,53,75,85,76,14,444,38,436],[]],"24":["阿柏怪",[1,71,6,50,11,34,19,65,24,72,29,16,33,73,38,74,53,75,85,76,15,444,43,436],[]],"25":["皮卡丘",[1,77,10,78,18,79,23,80,28,81,32,82,36,83,41,84,46,58,50,73,54,85,59,86,64,87,68,88,72,89,85,90,5,443,14,449],[443,449]],"26":["雷丘",[1,77,5,85,15,86,19,78,28,79,33,80,37,58,41,73,48,88,65,89,85,90,10,443,23,449],[443,449]],"27":["穿山鼠",[1,18,5,50,9,91,14,92,19,93,23,33,27,94,32,24,37,25,41,95,45,96,50,97,56,98],[]],"28":["穿山王",[1,18,6,50,10,91,14,92,19,93,24,33,28,94,32,24,37,95,42,70,46,25,50,99,55,97,65,98],[]],"29":["尼多兰",[1,50,6,0,15,5,19,24,25,79,30,66,35,34,39,16,50,65,55,100,43,436],[]],"30":["尼多娜",[1,50,5,0,15,24,20,5,27,66,31,79,36,16,41,34,56,65,71,100,50,436],[]],"31":["尼多后",[1,50,5,0,15,101,20,102,25,103,29,5,34,24,39,94,43,104,47,66,52,79,57,95,61,96,65,16,70,34,75,105,83,65,88,98,93,106,79,436],[]],"32":["尼多朗",[1,50,6,0,10,67,15,5,20,52,25,79,30,107,45,10,50,16,55,100,40,436],[]],"33":["尼多力诺",[1,50,6,0,10,67,15,52,20,5,29,79,36,107,45,10,64,16,71,100,50,436],[]],"34":["尼多王",[1,50,6,0,11,67,15,101,19,102,24,103,29,52,33,5,37,94,42,79,47,95,51,96,55,16,60,107,65,105,74,98,85,108,89,109,69,436],[]],"35":["皮皮",[1,110,5,111,19,112,23,113,28,114,33,4,37,115,41,104,46,116,51,117,55,118,10,440,15,449],[440,449]],"36":["皮可西",[1,110,5,111,19,112,23,113,27,114,32,4,37,115,41,104,46,116,51,117,55,118,9,440,14,449],[440,449]],"37":["六尾",[1,0,6,19,15,22,19,23,24,119,33,120,43,121,47,122,51,123,56,124,61,26,65,125,69,27,74,28,85,29,29,447,38,435],[]],"38":["九尾",[1,0,6,19,15,22,19,23,24,119,33,120,42,121,47,122,51,123,55,124,60,26,65,125,69,27,73,28,85,29,29,447,37,435],[]],"39":["胖丁",[1,110,11,126,19,113,24,114,29,91,33,104,37,115,42,116,47,97,51,127,55,128,60,12,80,41,6,440,15,449],[440,449]],"40":["胖可丁",[1,110,10,129,15,128,19,126,28,58,33,91,37,104,41,115,46,116,51,130,55,97,59,127,64,12,76,41,5,440,23,449],[440,449]],"41":["超音蝠",[1,131,9,132,14,133,19,58,23,134,33,34,45,10,49,62,58,135,75,136,5,448,28,436,53,447],[448,447]],"42":["大嘴蝠",[1,131,10,132,14,133,19,58,24,134,34,34,39,65,45,10,49,62,65,135,85,136,6,448,28,436,55,447],[448,447]],"43":["走路草",[1,131,6,137,12,138,20,4,25,5,39,8,48,118,52,10,65,17,85,14,16,445,30,442,34,437,44,436],[]],"44":["臭臭花",[1,131,5,137,12,138,21,4,26,5,39,8,49,118,53,10,65,17,85,14,17,445,31,442,35,437,44,436],[]],"45":["霸王花",[1,131,5,137,12,138,21,4,25,5,35,15,43,8,53,118,57,10,61,139,66,17,85,14,17,445,30,442,39,437,48,436],[]],"46":["派拉斯",[1,18,19,131,23,138,27,45,32,140,37,24,41,92,50,135,55,25,59,141,5,437,9,445,14,442,45,438],[442,438]],"47":["派拉斯特",[1,18,19,131,24,138,28,45,32,140,37,24,42,92,50,135,55,25,60,141,6,437,10,445,14,442,46,438],[442,438]],"48":["毛球",[1,45,6,0,15,44,24,3,29,5,33,142,37,43,42,46,51,138,55,49,64,143,68,144,73,145,78,134,82,10,11,448,19,445,47,442,60,437],[442,437]],"49":["摩鲁蛾",[1,0,5,45,15,44,23,3,28,48,33,5,37,46,47,138,51,49,60,30,65,10,69,139,73,146,10,448,19,445,42,442,55,437],[442,437]],"50":["地鼠",[1,18,8,133,12,101,17,93,22,24,26,94,31,147,36,25,40,95,44,96,52,98],[]],"51":["三地鼠",[1,18,8,133,12,148,17,101,22,102,26,93,30,24,35,94,40,147,44,25,48,95,53,96,58,98],[]],"52":["喵喵",[1,149,4,150,9,18,13,151,17,64,22,58,27,34,31,24,35,38,40,130,45,128,49,104,53,7,58,152,69,12,85,41],[]],"53":["猫老大",[1,149,4,150,9,18,14,151,18,64,22,58,27,34,32,153,36,38,40,130,45,104,50,7,54,152,58,128,74,12,85,41],[]],"54":["可达鸭",[1,18,5,32,10,44,15,24,19,35,23,36,28,145,33,37,37,46,41,154,46,155,56,39],[]],"55":["哥达鸭",[1,18,5,32,9,44,14,24,19,35,23,36,27,145,32,37,37,154,41,155,56,39],[]],"56":["猴怪",[1,18,6,126,10,101,14,156,19,53,24,157,28,158,32,159,37,54,41,55,45,95,60,160,80,109,85,161,89,57,94,41],[]],"57":["火暴猴",[1,162,6,18,11,126,15,101,19,156,24,53,28,157,32,158,37,159,42,54,46,55,50,163,55,95,65,160,85,109,89,161,94,57,99,41],[]],"58":["卡蒂狗",[1,19,8,34,13,164,24,165,28,125,33,159,38,65,42,7,48,128,53,166,72,57,85,167,89,29],[]],"59":["风速狗",[1,19,5,26,10,34,24,125,28,159,32,168,37,65,42,7,48,128,52,166,72,57,85,29,89,167],[]],"60":["蚊香蝌蚪",[1,32,9,110,14,103,19,169,23,35,27,112,32,36,37,156,41,170,45,104,50,115,55,100,59,39,76,12,5,439],[439]],"61":["蚊香君",[1,32,10,110,14,103,19,169,24,35,28,112,32,36,37,156,42,170,46,104,50,115,55,100,59,171,65,12,6,439],[439]],"62":["蚊香泳士",[1,32,11,110,15,103,19,169,24,35,29,36,33,112,37,156,42,170,46,104,50,115,55,100,60,171,65,172,85,106,90,12,6,439],[439]],"63":["凯西",[15,173,30,174,45,146],[]],"64":["勇基拉",[1,44,5,46,15,173,20,175,30,174,35,146,55,176],[]],"65":["胡地",[1,44,5,46,15,173,20,175,30,174,35,146,55,176],[]],"66":["腕力",[1,156,8,177,12,158,16,178,21,179,26,180,30,181,34,182,40,157,60,172,80,106,85,12],[]],"67":["豪力",[1,156,8,177,13,158,17,178,21,179,26,180,31,181,36,182,48,157,65,172,85,12,89,106],[]],"68":["怪力",[1,156,8,177,13,158,18,178,22,179,26,180,31,181,36,182,48,157,65,172,85,12,89,106],[]],"69":["喇叭芽",[1,1,11,71,20,3,25,183,29,184,33,4,38,5,51,178,56,8,60,141,64,6,69,16,74,10,78,185,82,139,87,73,92,11,96,14,15,437,42,445,46,442],[442]],"70":["口呆花",[1,1,11,71,19,3,24,183,28,184,32,4,37,5,50,178,55,8,60,141,64,6,68,10,73,185,78,139,82,73,86,11,91,14,15,437,42,445,46,442],[442]],"71":["大食花",[1,1,11,71,19,3,24,183,29,184,33,4,37,5,51,178,55,8,60,141,65,16,69,6,73,186,78,10,83,139,87,73,91,11,96,14,15,437,42,445,47,442],[442]],"72":["玛瑙水母",[1,50,6,32,11,187,15,137,19,71,29,169,33,188,37,5,42,121,47,154,51,155,55,139,64,39,84,75,24,448],[448]],"73":["毒刺水母",[1,50,5,32,10,187,15,137,19,71,28,169,33,188,37,5,41,121,46,154,51,16,55,155,59,139,65,39,85,75,23,448],[448]],"74":["小拳石",[1,0,10,91,14,94,19,93,24,189,28,7,32,190,37,95,42,191,46,96,50,98,65,192,85,193,85,194,85,12],[]],"75":["隆隆石",[1,0,10,91,14,94,18,93,23,189,28,7,32,190,36,95,41,96,45,191,54,98,65,192,85,193,85,194,85,12],[]],"76":["隆隆岩",[1,0,10,91,15,195,19,93,23,189,28,7,32,94,36,190,41,95,46,96,50,191,54,196,65,98,70,192,85,193,85,194,85,12],[]],"77":["小火马",[1,0,10,19,15,22,19,79,25,164,30,197,41,7,45,198,65,27,70,28,85,167],[]],"78":["烈焰马",[1,0,10,19,15,22,20,79,24,52,28,164,33,197,40,199,44,7,48,198,65,27,70,28,85,167],[]],"79":["呆呆兽",[1,0,6,32,12,44,17,169,22,46,26,36,30,38,35,145,40,155,44,170,48,171],[]],"80":["呆壳兽",[1,0,6,32,12,44,16,169,21,46,26,36,30,38,34,200,39,174,44,155,48,146,56,39,76,176],[]],"81":["小磁怪",[1,0,6,77,19,201,24,80,29,202,33,97,37,203,42,86,47,42,51,58,58,89,78,90,11,448,15,443],[448,443]],"82":["三合一磁怪",[1,0,5,77,19,201,23,80,28,202,33,97,37,203,42,86,47,42,51,58,55,148,63,89,83,90,10,448,15,443],[448,443]],"83":["大葱鸭",[1,150,5,67,9,78,14,16,18,92,22,2,27,64,32,204,36,59,40,178,45,38,50,152,54,104,58,7,63,186,75,136,85,12,89,41,94,63],[]],"84":["嘟嘟",[1,67,5,78,9,52,14,59,19,53,23,205,36,69,41,144,46,62,65,206,85,109,90,136,95,41,99,63],[]],"85":["嘟嘟利",[1,67,6,78,10,148,14,52,19,53,24,59,28,205,38,69,43,144,48,62,65,206,85,109,90,136,95,41,99,63],[]],"86":["小海狮",[1,38,7,32,12,207,16,169,20,35,25,36,30,208,34,170,38,7,43,37,48,209,65,39,85,12],[]],"87":["白海狮",[1,38,7,32,12,210,17,207,21,169,25,211,30,35,35,36,39,208,43,212,48,170,53,213,57,7,62,37,67,209,71,214,75,39,85,215,90,12],[]],"88":["臭泥",[1,110,9,101,15,216,20,103,24,74,28,217,38,10,42,16,50,75,85,76,5,446,33,436],[]],"89":["臭臭泥",[1,110,10,101,15,216,20,103,25,74,29,217,39,10,43,16,50,75,85,76,6,446,34,436],[]],"90":["大舌贝",[1,32,6,0,11,218,15,212,20,169,25,35,29,36,38,170,45,171,33,448],[448]],"91":["刺甲贝",[1,32,6,0,11,219,15,220,19,218,29,208,33,212,37,213,42,170,47,209,51,171,55,221,65,214,70,39,24,448],[448]],"92":["鬼斯",[1,222,5,223,23,119,33,3,37,5,46,121,51,175,55,147,59,224,64,225,65,226,69,10,73,139,10,447,15,439,19,446,28,435,41,436],[]],"93":["鬼斯通",[1,222,5,223,23,119,27,227,37,3,41,5,50,121,55,175,59,147,64,224,65,226,69,10,73,139,77,225,9,447,14,439,19,446,32,435,45,436],[]],"94":["耿鬼",[1,222,6,223,24,119,28,227,37,3,42,5,51,121,56,175,60,147,64,224,65,226,69,10,74,139,78,225,10,447,14,439,19,446,32,435,46,436],[]],"95":["大岩蛇",[1,228,6,0,11,229,15,189,19,20,24,101,29,94,33,97,38,190,43,95,47,191,51,70,56,73,61,98,65,88,69,192,85,12],[]],"96":["催眠貘",[1,110,10,44,15,38,24,46,29,115,33,145,37,146,57,176,65,226,85,230,5,439,19,446],[]],"97":["引梦貘人",[1,110,10,44,15,38,23,46,29,115,34,145,42,146,62,176,65,226,85,230,5,439,19,446],[]],"98":["大钳蟹",[1,32,5,231,9,21,14,103,19,35,23,188,27,197,32,232,37,233,41,73,56,234],[]],"99":["巨钳蟹",[1,32,6,231,10,21,14,103,19,35,24,188,28,197,32,233,37,232,42,73,52,261,62,234],[]],"100":["霹雳电球",[1,0,6,77,11,202,15,91,19,82,24,83,29,58,33,80,37,235,42,86,47,97,65,89,85,193,85,194,85,90],[]],"101":["顽皮雷弹",[1,0,5,77,10,202,15,84,19,91,23,82,28,83,33,58,37,80,42,235,47,86,51,97,65,89,85,193,85,194,85,90],[]],"102":["蛋蛋",[1,131,5,236,15,111,20,138,24,173,29,140,42,44,52,46,56,141,60,200,65,174,70,8,74,237,78,185,83,146,88,13,92,14,9,439,34,442,38,445,47,437],[437]],"103":["椰蛋树",[1,131,5,236,15,111,19,138,23,173,27,140,31,46,47,197,51,141,55,8,59,200,63,174,67,146,71,185,75,238,79,237,85,239,89,176,93,13,97,14,9,439,35,442,39,445,43,437],[437]],"104":["卡拉卡拉",[1,101,8,240,12,241,16,38,21,217,26,95,30,242,34,96,50,243,70,109],[]],"105":["嘎啦嘎啦",[1,101,8,240,13,241,17,38,21,217,26,95,31,96,50,243,70,109],[]],"106":["飞腿郎",[1,0,1,149,5,79,10,156,15,158,19,147,24,244,29,245,40,166,44,179,60,206,80,246,85,161,89,247],[]],"107":["快拳郎",[1,0,1,149,5,248,11,53,16,249,21,156,25,158,29,250,34,251,39,252,43,85,48,253,53,254,57,179,61,180,66,255,71,161,85,256],[]],"108":["大舌头",[1,222,6,91,10,137,19,162,24,64,28,257,33,197,38,38,42,255,46,178,56,109,76,11,85,41,14,448],[448]],"109":["瓦斯弹",[1,0,11,223,15,258,20,5,25,54,29,97,33,10,45,139,65,75,85,193,85,76,85,194,6,446,38,436],[]],"110":["双弹瓦斯",[1,0,11,223,15,205,19,258,24,5,29,54,33,97,37,10,47,139,55,125,65,75,85,193,85,76,85,194,6,446,42,436],[]],"111":["独角犀牛",[1,0,5,259,10,52,15,94,19,189,23,107,28,260,33,95,37,191,41,96,46,7,60,98,65,192,85,108],[]],"112":["钻角犀兽",[1,0,5,259,9,52,14,94,19,189,23,107,27,260,32,95,37,191,41,96,45,7,60,261,65,98,69,192,85,108],[]],"113":["吉利蛋",[1,110,6,126,10,113,19,129,24,257,32,217,37,130,45,237,85,262,14,449,28,440],[449,440]],"114":["蔓藤怪",[1,228,6,131,15,44,19,138,24,140,33,263,37,178,42,8,50,73,55,185,65,13,85,14,11,442,29,445,46,437],[437]],"115":["袋兽",[1,110,5,249,8,149,12,34,17,197,24,38,28,147,33,255,37,65,44,166,49,104,54,7,65,57,85,262,85,246,90,41],[]],"116":["墨海马",[1,32,10,60,15,169,20,188,24,20,30,154,40,264,60,39],[]],"117":["海刺龙",[1,32,10,60,15,169,20,188,25,20,30,154,44,264,64,39],[]],"118":["角金鱼",[1,67,10,35,14,78,19,36,24,107,30,232,34,233,50,108,6,448],[448]],"119":["金鱼王",[1,67,11,78,15,35,19,36,24,107,30,232,34,233,50,108,6,448],[448]],"120":["海星星",[1,0,5,32,10,173,19,33,23,35,28,58,33,97,37,46,41,36,46,154,50,153,54,146,59,155,64,39,15,447],[447]],"121":["宝石海星",[1,0,5,32,9,173,19,33,23,35,27,36,32,58,36,97,40,46,45,174,50,154,54,153,58,146,63,155,68,39,14,447],[447]],"122":["魔墙人偶",[1,110,11,112,15,44,22,4,28,46,32,174,40,147,45,116,50,146,68,176],[]],"123":["飞天螳螂",[1,265,6,78,10,92,14,53,19,132,24,142,28,43,32,205,37,55,42,144,46,266,50,152],[]],"124":["迷唇姐",[1,222,6,110,11,267,15,44,19,207,24,268,29,126,37,104,42,174,47,115,51,146,65,209,69,214,85,109,90,176,33,440,55,449,60,441],[440,449,441]],"125":["电击兽",[1,78,5,77,12,58,17,81,21,82,25,80,30,83,39,85,43,235,48,269,53,156,57,86,64,270,69,89,85,90,35,443],[443]],"126":["鸭嘴火兽",[1,223,5,19,12,258,17,120,22,22,26,23,35,122,40,251,44,271,48,156,53,125,64,272,68,28,85,167,90,29,30,447],[447]],"127":["凯罗斯",[1,231,12,157,16,92,20,43,25,179,30,205,34,56,38,181,44,180,64,109,84,106],[]],"128":["肯泰罗",[1,0,10,119,15,54,20,107,30,38,35,145,39,181,43,273,55,270,75,109,85,57],[]],"129":["鲤鱼王",[15,0,25,232,45,39],[]],"130":["暴鲤龙",[4,274,8,275,13,276,18,188,22,0,26,34,31,170,36,65,40,232,44,277,49,37,54,198,58,272,72,57,85,109],[]],"131":["拉普拉斯",[1,32,15,169,20,207,25,211,29,36,38,212,43,170,47,104,51,209,56,155,61,264,65,39,69,214,5,440,33,447],[440,447]],"132":["百变怪",[],[]],"133":["伊布",[1,0,6,126,11,79,25,34,30,38,40,7,60,12,80,41,85,262],[]],"134":["水伊布",[1,0,5,126,10,79,15,32,19,169,23,36,28,58,32,34,36,208,41,154,46,278,60,39,80,12,85,262,85,41],[]],"135":["雷伊布",[1,0,5,126,10,77,15,81,19,82,23,83,28,58,37,79,41,34,46,235,51,279,55,269,59,86,65,89,85,262,85,12,89,41,93,90,33,443],[443]],"136":["火伊布",[1,0,5,126,10,19,15,79,20,22,24,223,28,34,33,165,38,38,42,280,46,7,60,28,80,167,85,262,85,12,89,41],[]],"137":["多边兽",[1,0,15,77,19,58,23,46,33,210,37,130,41,269,46,272,60,12,80,90,28,443],[443]],"138":["菊石兽",[1,228,6,91,15,259,19,189,23,32,28,35,33,36,37,34,41,103,46,263,51,154,55,107,59,278,65,39],[]],"139":["多刺菊石兽",[1,228,5,91,15,259,20,189,24,32,28,35,33,36,38,220,42,34,46,103,51,65,56,263,60,154,65,107,70,278,74,39],[]],"140":["化石盔",[1,131,5,18,15,91,20,281,25,35,29,36,33,259,38,189,43,103,47,191,52,170,57,138,61,25,65,135,70,171,75,192],[]],"141":["镰刀盔",[1,131,6,18,10,25,15,91,20,35,24,36,28,281,33,259,38,189,42,103,46,191,51,170,56,138,60,135,64,171,70,192,75,152],[]],"142":["化石翼龙",[1,263,6,34,10,282,14,275,19,165,28,132,32,259,37,189,42,190,46,191,50,65,55,283,60,7,64,62,68,272,73,270,78,192,85,63,24,448],[448]],"143":["卡比兽",[1,222,6,0,11,232,15,217,19,126,20,284,24,34,29,260,33,65,37,104,42,196,47,91,51,105,55,7,60,270,65,261,85,262,85,12,85,76,89,106],[]],"144":["急冻鸟",[1,47,5,267,15,207,20,285,24,268,28,263,33,212,38,213,42,30,46,62,51,209,65,31,69,214,85,63],[]],"145":["闪电鸟",[1,67,9,77,15,59,20,81,24,285,28,83,33,263,38,235,42,86,46,62,65,89,70,31,85,90,5,443],[443]],"146":["火焰鸟",[1,47,6,19,15,132,19,285,25,263,30,23,34,266,38,286,43,124,48,26,52,30,57,125,65,31,85,63,89,13,94,29],[]],"147":["迷你龙",[1,71,6,60,15,276,19,277,25,73,30,287,34,37,51,272,65,288,85,57,11,443],[443]],"148":["哈克龙",[1,71,5,60,15,276,19,277,25,73,30,287,34,37,53,288,73,272,85,57,10,443],[443]],"149":["快龙",[1,71,5,60,15,276,19,277,25,73,30,287,35,289,39,37,45,31,65,62,70,288,80,272,85,57,10,443],[443]],"150":["超梦",[1,44,5,58,14,263,22,46,30,200,34,174,40,290,48,146,68,291,88,176,9,447],[447]],"151":["梦幻",[1,110,6,44,11,58,15,46,30,263,35,292,39,200,43,145,48,293,55,255,75,176,90,290],[]],"152":["菊草叶",[1,0,6,2,15,140,20,4,30,141,35,6,39,104,54,13,74,294,85,14,11,445],[]],"153":["月桂叶",[1,0,6,2,16,140,22,4,30,141,35,6,40,9,44,104,60,13,80,294,85,14,11,445],[]],"154":["大竺葵",[1,0,6,2,15,140,22,4,30,141,35,6,40,9,46,104,66,17,85,13,90,294,94,14,10,445],[]],"155":["火球鼠",[1,0,10,19,15,23,30,286,35,295,39,58,43,26,48,125,53,91,65,27,85,12,90,29,95,296],[]],"156":["火岩鼠",[1,0,10,19,15,23,30,286,35,295,40,58,45,125,57,91,65,27,85,12,89,29,93,296],[]],"157":["火暴兽",[1,0,10,19,15,23,30,286,34,295,39,58,45,125,61,91,65,27,85,12,90,29,94,296],[]],"158":["小锯鳄",[1,18,6,32,11,101,16,34,20,169,24,35,29,297,34,275,38,232,42,65,47,156,52,260,56,170,61,37,66,109,81,106],[]],"159":["蓝鳄",[1,18,6,32,10,101,15,34,20,169,24,35,28,297,33,275,38,232,42,156,47,260,52,65,56,170,60,37,67,109,85,106],[]],"160":["大力鳄",[1,18,6,32,10,101,14,34,19,169,24,35,28,297,33,275,38,232,42,156,46,260,51,170,56,65,60,37,72,109,85,106],[]],"161":["尾立",[1,18,13,24,18,66,25,73,31,147,42,166,62,12],[]],"162":["大尾立",[1,18,13,24,18,66,28,73,36,147,42,166,62,12],[]],"163":["咕咕",[1,67,5,0,10,129,15,44,19,204,23,58,28,285,33,145,37,30,41,123,46,7,51,237,55,118,64,31,65,226,85,230,59,439],[439]],"164":["猫头夜鹰",[1,67,5,0,9,129,14,44,19,204,23,58,27,285,32,30,37,123,41,237,45,118,63,31,65,226,85,230,50,439],[439]],"165":["芭瓢虫",[1,0,10,58,15,248,20,298,25,204,29,68,33,48,38,49,43,30,6,448],[448]],"166":["安瓢虫",[1,0,11,58,15,298,19,248,24,204,29,68,33,48,38,49,43,30,62,12,6,448],[448]],"167":["圆丝蛛",[1,187,5,50,10,131,15,298,19,3,24,45,29,175,33,5,37,142,42,43,47,299,51,24,55,147,60,135,65,146,69,16],[]],"168":["阿利多斯",[1,187,5,50,10,131,15,298,19,3,23,45,28,175,33,5,37,142,41,43,46,299,51,24,55,147,59,135,64,146,69,16],[]],"169":["叉字蝠",[1,131,9,132,14,133,19,58,23,134,34,34,39,65,45,10,49,62,54,300,69,135,85,136,5,448,28,436,59,447],[448,447]],"170":["灯笼鱼",[1,32,10,80,19,36,28,84,32,210,37,269,42,154,46,232,50,7,55,86,65,39,69,89,85,90,6,448,14,443,24,447],[448,443,447]],"171":["电灯怪",[1,32,11,80,19,36,29,84,33,210,37,269,42,154,47,232,51,86,55,7,65,39,69,89,85,90,6,448,15,443,24,447],[448,443,447]],"172":["皮丘",[1,77,15,81,20,82,24,83,33,235,38,85,45,86,49,87,65,89,85,90,8,449,28,443],[449,443]],"173":["皮宝宝",[1,110,14,113,19,114,23,4,30,116,5,440,9,449],[440,449]],"174":["宝宝丁",[1,110,14,113,19,129,23,114,27,58,32,116,37,130,45,237,6,440,10,449],[440,449]],"175":["波克比",[1,110,15,114,19,263,30,116,50,12,85,262,6,449],[449]],"176":["波克基古",[1,110,11,301,15,68,19,114,24,263,30,116,45,62,65,12,85,262,6,449],[449]],"177":["天然雀",[1,67,5,111,15,68,24,175,30,145,35,30,40,174,44,146,55,176,20,447],[447]],"178":["天然鸟",[1,67,5,111,15,68,25,175,29,30,33,145,38,174,43,146,61,176,20,447],[447]],"179":["咩利羊",[1,0,10,77,15,81,20,82,25,83,29,7,33,80,42,153,46,235,51,269,56,210,60,116,64,86,69,89,85,90,6,443,38,447],[443,447]],"180":["茸茸羊",[1,0,6,77,15,81,19,82,24,83,28,7,32,80,42,235,46,153,50,269,55,210,60,86,64,116,68,89,85,90,11,443,37,447],[443,447]],"181":["电龙",[1,0,6,77,15,85,19,81,24,82,29,83,33,7,37,80,47,235,51,153,55,210,60,269,65,86,69,116,73,264,78,89,85,90,11,443,42,447],[443,447]],"182":["美丽花",[1,131,5,137,12,138,21,4,25,5,39,8,48,118,53,10,57,15,73,17,85,14,17,445,30,442,35,437,43,436],[]],"183":["玛力露",[1,91,5,0,9,32,14,36,19,73,23,114,27,198,32,37,37,302,41,128,45,104,50,7,65,39,85,12,89,106],[]],"184":["玛力露丽",[1,91,6,0,10,32,14,36,19,73,24,114,28,198,32,37,37,128,42,302,46,104,50,7,65,39,85,12,89,106],[]],"185":["树才怪",[1,232,6,229,19,120,23,189,28,147,33,191,38,156,56,261,65,192,80,73,85,239,89,12,94,303],[]],"186":["蚊香蛙皇",[1,32,10,110,15,103,19,169,23,35,28,112,32,36,36,156,41,170,46,154,50,104,54,115,59,198,64,100,68,127,72,39,85,12,5,439],[439]],"187":["毽子草",[1,0,6,131,10,301,28,141,33,68,37,55,41,6,46,198,51,185,65,13,85,14,15,445,19,442,23,437],[442,437]],"188":["毽子花",[6,131,10,0,14,301,32,68,37,141,42,6,46,55,50,198,55,185,65,13,85,14,19,445,24,442,28,437],[442,437]],"189":["毽子棉",[6,131,11,0,15,301,33,68,37,141,42,6,47,55,51,185,55,198,69,13,85,14,19,445,24,442,29,437],[442,437]],"190":["长尾怪手",[1,18,8,133,15,64,19,24,30,38,35,181,40,217,45,7,65,12,85,262],[]],"191":["向日种子",[1,0,7,131,12,138,17,183,21,4,25,8,30,141,39,6,59,13,79,12,85,14],[]],"192":["向日花怪",[1,0,7,131,11,138,16,4,22,8,42,17,62,12,82,14],[]],"193":["蜻蜻蜓",[1,0,6,47,14,202,18,285,23,45,27,48,36,237,41,53,45,143,49,135,54,263,63,30,67,49,31,448,59,439],[448,439]],"194":["乌波",[1,32,8,103,15,169,19,35,24,94,29,73,33,37,37,95,42,96,51,98,47,436],[]],"195":["沼王",[1,32,8,103,15,169,19,35,23,94,28,73,33,37,37,95,41,96,51,98,46,436],[]],"196":["太阳伊布",[1,0,5,126,10,79,20,44,24,58,28,34,33,46,38,200,42,174,46,146,60,176,80,41,85,262],[]],"197":["月亮伊布",[1,0,5,126,10,304,15,79,20,305,30,38,35,306,40,65,44,7,48,307,65,12,85,262,85,41,24,447],[447]],"198":["黑暗鸦",[1,133,6,67,10,47,14,53,19,119,24,304,28,132,32,305,37,175,42,30,46,306,51,224,56,266,60,307,64,62,69,31,85,136],[]],"199":["呆呆王",[1,0,6,32,12,44,16,169,20,46,25,36,29,38,33,200,38,174,43,155,47,146,56,39,76,176],[]],"200":["梦妖",[1,44,10,133,19,175,23,121,28,46,37,119,41,225,50,153,15,447],[447]],"201":["未知图腾 A",[1,257],[]],"202":["果然翁",[1,44,21,146],[]],"203":["麒麟奇",[1,133,6,0,10,44,14,54,19,197,24,58,28,46,32,205,37,181,42,200,46,174,50,130,55,308,60,65,64,237,69,146,74,12,85,176],[]],"204":["榛果球",[1,0,9,43,14,7,20,91,30,144,35,119,42,97,62,12,85,193,85,194],[]],"205":["佛烈托斯",[1,0,9,43,14,7,20,91,30,144,34,196,39,119,46,97,66,12,85,194,85,90,85,193],[]],"206":["土龙弟弟",[1,232,5,101,9,91,14,53,23,257,28,263,33,70,37,38,41,181,46,30,63,309,67,288,85,12,19,444],[444]],"207":["天蝎",[1,50,10,178,14,78,19,102,24,68,28,94,32,92,37,72,42,25,46,55,50,96,55,266,60,56,64,310,68,234,73,98],[]],"208":["大钢蛇",[1,228,6,0,10,229,14,189,19,20,24,101,28,97,32,94,37,190,42,95,46,191,50,283,55,70,60,73,64,65,68,98,73,88,78,192,85,12],[]],"209":["布鲁",[1,0,6,282,11,275,15,165,19,34,24,222,29,38,33,116,37,128,42,7,49,65,85,262],[]],"210":["布鲁皇",[1,0,5,282,10,275,15,165,19,34,23,222,28,38,33,116,37,7,43,128,59,65,79,57,85,262],[]],"211":["千针鱼",[1,50,5,0,9,32,14,311,19,3,23,72,27,91,32,188,37,177,41,16,46,170,51,279,59,171,64,37,69,7,73,75,55,436],[]],"212":["巨钳螳螂",[1,265,6,78,10,92,14,250,19,53,24,21,28,132,33,142,38,43,42,205,46,312,51,55,56,144,60,266,64,283,69,152],[]],"213":["壶壶",[1,71,6,91,11,45,15,229,20,189,30,43,34,191,50,192,101,436],[]],"214":["赫拉克罗斯",[1,0,6,313,11,152,15,141,19,52,24,92,29,142,33,68,37,156,42,43,47,260,51,143,55,179,60,144,65,7,69,314,73,109,80,108,85,161],[]],"215":["狃拉",[1,18,10,120,15,211,20,178,24,21,30,24,35,252,40,306,44,212,48,314,53,315,58,307,62,25,80,215],[]],"216":["熊宝宝",[1,222,5,18,9,217,14,126,19,119,23,120,27,25,32,128,37,181,37,284,50,109],[]],"217":["圈圈熊",[1,222,6,18,10,217,14,126,19,119,24,120,28,25,32,128,37,181,41,284,48,105,65,261,85,109],[]],"218":["熔岩虫",[1,223,6,19,11,229,20,258,24,263,29,23,34,122,38,271,43,104,48,125,52,100,65,28,85,29],[]],"219":["熔岩蜗牛",[1,223,6,19,11,229,16,189,20,258,25,263,30,23,34,122,38,153,43,271,48,104,52,125,56,100,65,28,85,29],[]],"220":["小山猪",[1,101,5,0,10,267,15,232,19,102,23,218,28,211,33,94,37,275,41,95,46,212,51,96,55,7,60,98],[]],"221":["长毛猪",[1,101,5,0,9,267,14,232,19,102,23,218,27,211,32,94,37,52,41,275,45,95,50,212,55,96,59,7,64,98,84,109],[]],"222":["太阳珊瑚",[1,0,6,316,15,91,19,189,24,35,29,188,33,220,37,263,42,232,47,190,51,154,55,191,60,153,65,100,69,155,73,192,78,39],[]],"223":["铁炮鱼",[1,32,6,35,12,46,16,188,20,208,28,141,33,210,37,170,41,209,46,272,64,39],[]],"224":["章鱼桶",[1,32,5,35,10,187,15,46,19,188,23,208,28,317,33,210,37,141,42,170,47,209,54,272,65,39],[]],"225":["信使鸟",[1,318,15,204,19,207,24,285,29,268,33,69,38,252,43,212,47,213,51,30,56,62,61,209,65,214,85,136],[]],"226":["巨翅飞鱼",[1,0,6,132,10,141,15,32,20,46,33,35,38,188,42,38,46,154,51,30,56,7,60,155,65,39,70,31,24,448,28,447],[448,447]],"227":["盔甲鸟",[1,67,8,52,12,21,16,68,24,25,29,312,33,283,37,266,42,119,47,62,53,152,73,136],[]],"228":["戴鲁比",[1,19,8,223,15,119,19,304,23,23,28,315,33,306,37,286,41,224,46,26,51,125,65,27,69,28,85,29],[]],"229":["黑鲁加",[1,19,8,223,15,22,20,119,24,304,28,23,33,315,38,306,42,286,46,224,51,125,65,27,69,28,85,29],[]],"230":["刺龙王",[1,32,10,60,15,169,20,319,25,188,30,287,34,154,44,264,64,39,84,40,88,57,93,320],[]],"231":["小小象",[1,0,6,232,10,91,15,94,24,73,29,7,33,95,37,96,45,105,65,98,85,262,85,12],[]],"232":["顿甲",[1,0,6,52,11,232,15,33,19,91,24,54,28,94,32,178,37,73,42,7,46,189,50,95,55,96,60,105,64,270,68,98,85,262,85,12],[]],"233":["多边兽２型",[1,0,15,77,20,58,24,46,33,210,38,130,42,269,60,272,80,12,85,90,28,443],[443]],"234":["惊角鹿",[1,0,7,133,17,197,21,7,37,145,43,144,63,206,83,12,12,439,25,447],[439,447]],"235":["图图犬",[1,0,21,104],[]],"236":["无畏小子",[1,0,1,149,15,321,19,156,23,158,30,179],[]],"237":["战舞郎",[1,0,1,149,8,97,13,53,17,321,21,322,26,156,31,158,35,33,39,147,44,179,48,96,52,161],[]],"238":["迷唇娃",[1,222,5,110,10,267,15,44,19,207,23,268,28,126,36,174,41,146,50,209,65,214,32,440,46,449],[440,449]],"239":["电击怪",[1,78,5,77,12,58,17,81,21,82,25,80,30,83,39,85,43,269,48,156,53,86,60,89,80,90,35,443],[443]],"240":["鸭嘴宝宝",[1,223,5,19,12,258,17,120,22,22,26,23,30,164,40,122,44,251,48,156,53,26,58,125,65,28,85,167,90,29,35,447],[447]],"241":["大奶罐",[1,0,6,91,15,197,25,38,30,145,35,255,40,104,44,97,49,128,54,115,58,105,75,246],[]],"242":["幸福蛋",[1,110,6,126,11,113,19,129,24,257,33,217,37,130,45,237,85,262,15,449,29,440],[449,440]],"243":["雷公",[1,78,5,77,10,168,15,84,19,34,23,81,28,82,33,83,37,235,42,65,47,86,51,123,68,89,85,90],[]],"244":["炎帝",[1,19,5,197,9,168,14,164,19,34,30,165,42,65,48,123,65,323,85,296,90,167],[]],"245":["水君",[1,47,6,32,10,36,14,168,19,34,29,208,33,170,38,154,43,65,48,123,54,155,72,39,78,214],[]],"246":["幼基拉斯",[1,0,6,229,10,119,14,34,19,260,24,101,28,102,32,103,37,94,42,190,46,95,50,65,55,191,60,96,64,272,68,98,73,192,85,109],[]],"247":["沙基拉斯",[1,0,6,229,11,119,15,34,19,260,24,101,29,102,33,103,37,94,42,190,47,95,51,224,55,65,60,191,65,96,69,272,73,98,78,192,85,109],[]],"248":["班基拉斯",[1,0,5,229,10,119,15,34,19,260,23,101,28,102,33,103,37,94,41,178,46,190,51,95,55,65,59,191,64,96,68,307,72,272,77,270,82,98,86,192,90,109],[]],"249":["洛奇亚",[1,47,5,324,9,263,15,204,20,285,30,30,34,200,39,145,44,266,48,58,52,62,57,146,65,288,69,325,74,31,79,39,85,176,89,136,94,63],[]],"250":["凤王",[1,47,6,324,10,263,15,326,20,22,25,23,30,124,36,123,43,58,47,26,51,125,65,323,85,176,89,136,93,167,98,63],[]],"251":["时拉比",[1,44,10,4,30,263,34,292,38,8,43,6,47,145,51,146,56,186,65,176,85,13,89,294,94,14],[]],"252":["木守宫",[1,110,5,327,10,138,15,4,19,53,24,54,29,8,33,73,37,185,50,14],[]],"253":["森林蜥蜴",[1,110,5,327,10,138,15,4,19,53,23,54,28,8,33,73,37,185,41,92,46,56,63,14],[]],"254":["蜥蜴王",[1,110,5,327,9,138,15,4,20,53,24,54,28,186,33,8,38,73,42,185,46,182,51,92,56,56,63,14],[]],"255":["火稚鸡",[1,18,6,19,10,22,14,67,19,23,24,68,28,25,32,198,37,122,42,26,46,166,56,28,76,29],[]],"256":["力壮鸡",[1,18,6,19,11,22,15,79,19,67,24,23,29,158,33,68,37,25,42,122,47,179,51,198,56,26,61,166,65,310,69,28,85,167,90,161,94,29],[]],"257":["火焰鸡",[1,18,5,19,10,22,15,79,19,67,23,23,28,158,33,68,37,25,42,122,47,179,51,26,55,198,60,244,65,166,69,310,73,28,85,29,90,167,94,136,98,161],[]],"258":["水跃鱼",[1,0,5,32,9,321,14,101,18,229,22,169,32,35,36,190,40,7,45,155,50,170,54,171,27,448],[448]],"259":["沼跃鱼",[1,0,5,32,9,321,14,101,19,229,23,103,27,169,32,94,41,35,45,190,50,155,55,96,59,170,63,7,68,171,73,98,37,448],[448]],"260":["巨沼怪",[1,0,6,32,10,321,14,101,19,229,24,103,28,169,32,297,37,94,46,190,50,155,55,96,60,170,64,7,68,171,73,105,78,261,82,98,42,448],[448]],"261":["土狼犬",[1,0,10,34,15,101,28,38,32,306,37,65,42,7,46,128,50,307],[]],"262":["大狼犬",[1,0,5,304,10,34,15,101,28,38,32,306,37,65,45,307,49,7,56,128],[]],"263":["蛇纹熊",[1,0,9,126,13,38,18,279,24,7,28,217,32,232,50,12],[]],"264":["直冲熊",[1,0,9,126,13,38,18,279,23,25,28,7,33,217,38,232,58,12],[]],"265":["刺尾虫",[1,0,6,50,15,43],[]],"266":["甲壳茧",[1,0,6,50,15,43],[]],"267":["狩猎凤蝶",[1,0,5,50,10,47,15,131,19,68,23,43,28,45,37,285,41,138,46,135,51,48,55,8,59,49,33,442],[442]],"268":["盾甲茧",[1,0,5,50,15,43],[]],"269":["毒粉蛾",[1,0,6,50,10,47,14,44,19,43,28,5,32,46,37,135,46,49,51,10,24,445,42,436],[]],"270":["莲叶童子",[1,133,6,131,11,32,15,138,19,184,24,169,29,4,33,35,38,232,43,36,47,8,51,154,56,145,61,185,65,155,69,13],[]],"271":["莲帽小童",[1,133,5,131,10,32,15,138,16,149,19,184,24,169,29,4,33,35,37,232,42,24,47,36,51,154,55,237,60,178,65,8,69,155,73,145,78,185,83,39,87,13],[]],"272":["乐天河童",[1,133,5,131,10,32,15,138,16,149,19,184,23,169,28,4,33,35,37,232,41,24,46,36,51,154,55,237,59,178,64,8,69,155,73,145,77,185,82,39,87,13,91,14],[]],"273":["橡实果",[1,0,5,131,9,133,14,91,19,138,23,183,27,184,32,119,37,38,41,8,45,147,50,141,55,6,59,13,70,14,85,194],[]],"274":["长鼻叶",[1,0,5,131,9,133,12,149,13,91,17,315,21,217,25,304,29,183,33,184,37,305,41,178,45,61,49,38,53,2,57,8,61,306,65,141,69,6,73,123,77,307,81,186,85,194,85,13,89,14,93,294],[]],"275":["狡猾天狗",[1,0,5,131,9,133,12,149,13,91,17,315,21,217,25,304,29,183,33,184,37,305,41,178,45,61,49,2,53,8,57,306,61,141,65,314,69,6,73,123,77,307,81,186,85,31,85,194,89,13,93,14,97,294],[]],"276":["傲骨燕",[1,67,9,78,14,132,30,245,45,166,65,136],[]],"277":["大王燕",[1,67,9,78,13,132,18,257,30,245,34,30,53,166,73,136],[]],"278":["长翅鸥",[1,32,6,78,15,132,20,169,24,188,28,285,33,53,38,30,42,154,46,155,65,31,70,39,10,448],[448]],"279":["大嘴鸥",[1,32,6,78,15,132,20,169,25,285,29,188,33,119,38,30,43,154,47,217,51,155,65,31,70,39,10,448],[448]],"280":["拉鲁拉丝",[1,113,6,44,15,114,19,4,24,46,30,116,34,146,50,176,65,226,11,439],[439]],"281":["奇鲁莉安",[1,113,6,44,16,114,20,4,24,46,30,116,38,146,58,176,65,226,11,439],[439]],"282":["沙奈朵",[1,113,6,44,15,114,20,4,24,46,31,116,42,146,49,118,65,226,69,176,10,439],[439]],"283":["溜溜糖球",[1,32,6,78,15,298,19,45,24,169,29,35,33,36,38,154,45,155,49,49,65,39],[]],"284":["雨翅蛾",[1,32,6,78,15,298,19,204,24,68,29,45,33,169,37,35,42,47,47,36,51,285,60,154,65,48,69,30,78,8,83,49,87,155,91,31,96,39,55,442,73,448],[442,448]],"285":["蘑蘑菇",[1,131,6,0,15,138,19,4,24,38,33,8,37,141,47,6,55,185,65,13,11,442,29,445,42,436,51,438],[438]],"286":["斗笠菇",[1,131,5,0,15,248,19,138,23,4,28,156,33,158,37,38,46,8,51,254,55,141,64,310,73,6,77,172,84,161,85,256,10,442,41,445,59,436,69,438],[438]],"287":["懒人獭",[1,18,14,120,18,38,25,314,30,181,34,232,38,128,45,104,50,7],[]],"288":["过动猿",[1,18,9,237,14,120,18,38,27,314,32,181,36,232,40,128,45,166,50,104,54,7,65,12,85,256],[]],"289":["请假王",[1,18,9,237,14,24,18,120,22,38,27,314,32,181,38,128,42,232,47,166,51,217,55,104,60,7,65,261,85,246,85,256],[]],"290":["土居忍士",[1,18,5,135,15,101,21,131,25,21,30,24,40,96],[]],"291":["铁面忍者",[1,92,5,18,9,135,15,101,19,204,23,68,28,131,33,21,37,24,41,96,50,25],[]],"292":["脱壳忍者",[1,18,5,135,15,101,20,121,29,131,33,21,38,299,43,328,47,24,51,96,60,329,25,447],[447]],"293":["咕妞妞",[1,133,6,110,15,257,21,197,30,245,35,255,43,237,55,246,85,230,39,448],[448]],"294":["吼爆弹",[1,133,6,110,15,257,20,34,24,197,30,245,35,255,43,237,63,246,85,230,39,448],[448]],"295":["爆音怪",[1,133,5,110,15,257,20,34,24,197,28,65,33,245,38,255,46,237,65,272,85,230,85,246,89,330,42,448],[448]],"296":["幕下力士",[1,0,7,313,10,149,13,331,18,158,23,178,27,332,31,333,36,179,40,334,44,157,49,166,54,196,66,161,85,256],[]],"297":["铁掌力士",[1,0,7,313,10,149,13,331,17,158,22,178,26,332,30,333,35,179,40,334,44,157,50,166,55,196,74,161,85,256,85,335],[]],"298":["露力丽",[1,32,6,36,12,73,16,114,21,198,30,302,45,104,49,7],[]],"299":["朝北鼻",[1,0,10,229,19,189,23,84,28,190,33,153,37,269,41,100,57,192,77,90,85,336,15,443],[443]],"300":["向尾喵",[1,149,4,0,13,113,18,257,22,24,26,119,31,120,36,115,40,337,46,128,66,12,8,440],[440]],"301":["优雅猫",[1,149,4,0,13,113,18,257,23,24,27,119,31,120,36,115,41,337,45,181,49,128,66,12,8,440],[440]],"302":["勾魂眼",[1,18,6,133,12,149,14,299,19,217,24,119,28,121,32,305,37,175,41,24,45,178,50,306,55,314,59,328,63,153,68,145,73,329,77,307,81,338,10,447],[447]],"303":["大嘴娃",[1,133,6,301,12,34,16,114,20,231,25,147,29,65,33,42,38,283,48,128],[]],"304":["可可多拉",[1,0,5,101,10,21,14,189,18,38,24,190,29,283,36,7,52,196,65,88,85,12],[]],"305":["可多拉",[1,0,5,101,10,21,15,189,19,38,24,190,29,283,34,191,40,7,60,196,65,88,70,192,85,12],[]],"306":["波士可多拉",[1,0,5,101,9,21,14,189,19,38,24,190,28,283,33,191,40,7,60,88,65,192,72,196,85,12],[]],"307":["玛沙那",[1,110,6,44,10,156,15,158,20,257,25,46,29,145,39,166,45,146,65,247],[]],"308":["恰雷姆",[1,110,6,44,11,156,15,158,20,257,25,46,30,145,39,166,45,146,65,339,85,247],[]],"309":["落雷兽",[1,0,13,84,18,81,22,80,26,83,31,34,35,235,39,269,52,89,5,443],[443]],"310":["雷电兽",[1,0,13,84,18,81,22,80,26,83,31,34,36,235,40,269,56,89,5,443],[443]],"311":["正电拍拍",[1,340,5,78,14,84,19,81,23,82,27,83,32,58,37,80,41,235,45,269,51,89,85,262,9,443],[443]],"312":["負电拍拍",[1,340,6,78,14,84,19,81,24,82,28,83,32,58,37,80,42,235,46,269,51,89,85,262,10,443],[443]],"313":["电萤虫",[1,0,15,45,19,142,23,43,29,145,34,55,38,144,42,128,60,12,8,447],[447]],"314":["甜甜萤",[1,0,15,45,20,48,33,145,40,49,44,128,49,126],[]],"315":["毒蔷薇",[1,131,9,138,14,50,19,4,23,140,27,5,32,8,45,10,50,185,65,17,85,14,5,442,40,436],[]],"316":["溶食兽",[1,110,12,216,30,16,34,10,45,139,65,75,85,76,8,446,25,436],[]],"317":["吞食兽",[1,110,6,104,14,216,30,16,37,10,45,139,65,75,85,76,10,446,25,436],[]],"318":["利牙鱼",[1,281,6,162,11,134,15,35,19,188,24,54,29,275,33,170,37,65,42,171,47,7],[]],"319":["巨牙鲨",[1,281,5,162,10,134,15,35,19,188,23,54,28,275,33,25,37,224,41,170,46,65,51,171,55,7,65,39,85,41],[]],"320":["吼吼鲸",[6,133,10,91,14,32,19,35,24,196,28,188,32,233,37,198,42,104,56,39,76,341],[]],"321":["吼鲸王",[6,133,11,91,15,32,19,35,24,196,29,188,33,233,37,198,42,104,56,39,76,341],[]],"322":["呆火驼",[1,0,6,19,12,94,16,93,20,23,25,122,30,271,34,100,39,7,44,26,48,125,65,98,70,28,85,12,89,167,93,29],[]],"323":["喷火驼",[1,0,5,19,12,94,17,93,21,23,26,122,31,271,35,100,39,7,44,190,49,26,53,125,65,98,70,28,85,12,89,167,93,29,98,296],[]],"324":["煤炭龟",[1,223,5,19,10,33,15,22,19,23,23,258,28,271,33,104,40,26,48,125,65,27,85,296],[]],"325":["跳跳猪",[7,44,14,46,29,153,33,284,34,342,40,119,44,146,50,198,70,176,22,447],[447]],"326":["噗噗猪",[7,44,14,46,29,153,34,342,35,284,46,119,52,146,60,198,80,176,22,447],[447]],"327":["晃晃斑",[1,0,10,120,15,46,19,257,28,104,33,147,37,237,50,232,70,12,23,439],[439]],"328":["大颚蚁",[1,133,5,120,12,101,17,103,21,190,25,102,30,94,35,96,39,65,44,150,49,272,63,98,83,106],[]],"329":["超音波幼虫",[1,133,5,120,12,101,17,103,22,20,26,94,31,190,40,277,44,96,49,49,54,65,58,150,62,289,67,272,72,237,76,98,80,288,85,330,90,57,94,106,36,448],[448]],"330":["沙漠蜻蜓",[1,133,6,120,12,101,17,103,22,20,26,94,30,190,40,277,44,96,48,49,53,65,58,150,62,272,66,289,71,237,76,98,80,288,85,330,90,57,95,106,35,448],[448]],"331":["刺球仙人掌",[1,50,6,131,15,183,19,184,24,4,29,141,33,16,37,343,42,120,47,6,51,147,55,279,60,185,65,13,82,14],[]],"332":["梦歌仙人掌",[1,50,6,131,15,217,19,183,23,184,28,305,33,4,37,178,41,141,46,16,51,306,55,224,59,6,64,279,69,185,73,307,78,13,85,14],[]],"333":["青绵鸟",[1,67,5,133,10,113,15,52,19,204,23,58,28,68,33,20,41,245,46,266,51,130,55,7,60,264,65,118,69,62,73,31,85,136,37,440],[440]],"334":["七夕青鸟",[1,67,5,133,9,113,14,52,19,204,23,58,27,68,32,20,41,245,46,266,51,130,55,7,59,118,64,62,69,264,73,31,85,57,90,136,95,320,99,63,37,440],[440]],"335":["猫鼬斩",[1,18,8,92,12,53,16,21,21,68,26,25,30,177,35,99,40,181,44,56,48,104,53,7,65,161,85,12],[]],"336":["饭匙蛇",[1,71,6,34,11,222,15,72,20,150,29,5,33,152,38,16,43,65,47,139,65,75,85,76,25,444],[444]],"337":["月石",[1,0,6,229,11,44,15,153,19,118,29,174,33,146,50,176,85,194,24,439],[439]],"338":["太阳岩",[1,44,5,0,10,229,19,190,23,145,30,191,50,192,70,167,85,13,85,194,15,439],[439]],"339":["泥泥鳅",[1,101,5,32,6,284,12,35,17,74,22,93,26,37,30,95,50,98,65,39,85,176],[]],"340":["鲶鱼王",[1,101,6,32,6,284,12,35,16,74,21,93,26,37,30,95,34,145,50,98,65,39,85,176,90,109],[]],"341":["龙虾小兵",[1,32,7,231,12,36,16,178,20,205,28,152,33,170,40,65,60,234],[]],"342":["铁螯龙虾",[1,32,5,58,10,231,15,36,19,217,24,119,29,305,33,178,37,205,42,152,47,306,51,170,55,65,65,234],[]],"343":["天秤偶",[1,101,5,33,10,44,15,189,19,102,23,94,28,46,33,123,37,100,45,146,65,98,85,193,85,194],[]],"344":["念力土偶",[1,101,5,33,9,44,14,189,19,102,23,94,27,46,32,123,37,100,41,272,45,146,65,98,85,193,85,194,85,176],[]],"345":["触手百合",[1,71,6,133,10,137,19,259,24,189,28,140,32,263,37,138,42,188,46,8,50,185,64,13,14,447],[447]],"346":["摇篮百合",[1,71,6,133,11,137,19,259,24,189,29,140,33,138,37,188,42,190,47,141,51,191,55,6,60,185,65,192,85,13,15,447],[447]],"347":["太古羽虫",[1,92,5,18,10,32,15,259,19,21,23,189,28,43,33,188,37,25,41,190,46,99,50,191,54,56],[]],"348":["太古盔甲",[1,92,5,18,9,32,14,259,19,21,23,189,27,43,32,188,36,25,40,190,45,99,50,191,54,56,65,192],[]],"349":["丑丑鱼",[15,274,20,169,24,0,28,35,33,188,37,232,41,170],[]],"350":["美纳斯",[4,113,9,71,13,60,17,0,22,274,27,169,31,35,35,188,40,232,45,154,49,155,60,39],[]],"351":["飘浮泡泡",[1,0,10,19,15,32,19,267,23,38,35,39,55,214,65,28,69,31],[]],"352":["变隐龙",[1,222,5,18,10,305,15,299,19,24,23,46,28,263,33,25,37,181,41,328,46,147,51,307,85,230],[]],"353":["怨影娃娃",[1,133,5,178,9,175,21,299,25,121,30,225,38,147,48,329,65,338,16,435],[]],"354":["诅咒娃娃",[1,133,7,175,20,299,25,121,30,225,34,328,38,178,43,147,53,329,65,338,16,435],[]],"355":["夜巡灵",[1,133,8,299,17,175,21,119,32,121,40,225,45,329,65,338,85,176,13,447,26,435],[]],"356":["彷徨夜灵",[1,133,8,299,17,175,21,119,32,121,37,227,42,225,47,329,65,338,85,176,13,447,26,435],[]],"357":["热带龙",[1,47,5,2,10,197,15,285,19,4,30,266,41,104,46,62,65,31,85,57,90,13,95,14],[]],"358":["风铃铃",[1,71,5,133,9,44,15,46,20,7,24,123,32,237,45,146,65,176,85,230,85,262],[]],"359":["阿勃梭鲁",[1,78,10,178,25,25,30,152,35,314,40,292,45,307],[]],"360":["小果然",[1,44],[]],"361":["雪童子",[1,133,5,267,10,38,15,211,30,212,34,213,39,209,43,34,55,65,65,214],[]],"362":["冰鬼护",[1,133,5,267,9,38,15,211,23,344,30,212,35,213,40,209,44,34,55,65,68,214],[]],"363":["海豹球",[1,91,8,32,12,267,17,207,20,284,22,35,26,268,30,188,35,208,40,104,44,155,60,214],[]],"364":["海魔狮",[1,91,8,32,12,267,16,207,20,284,21,35,26,268,30,188,34,208,40,104,46,155,65,214],[]],"365":["帝牙海狮",[1,91,8,32,13,267,17,275,20,284,21,207,26,35,31,268,35,188,39,208,44,212,49,170,53,104,57,155,65,214,69,39],[]],"366":["珍珠贝",[1,274,5,32,15,35,20,188,30,170,34,154,45,155],[]],"367":["猎斑鱼",[1,274,5,32,9,34,14,35,19,275,23,188,27,147,32,233,36,65,40,37,59,39],[]],"368":["樱花鱼",[1,274,6,32,10,44,14,114,19,35,23,188,30,154,35,146,45,155,65,39],[]],"369":["古空棘鱼",[1,0,6,32,10,263,15,35,20,188,25,189,29,233,33,7,38,190,43,191,47,37,51,232,60,12,80,303],[]],"370":["爱心鱼",[1,0,6,32,15,297,19,35,23,345,28,114,33,188,37,232,41,154,51,7,55,155,65,39,46,449],[449]],"371":["宝贝龙",[1,162,5,19,10,34,15,20,19,277,23,38,28,65,33,289,37,145,45,26,65,57,85,12],[]],"372":["甲壳龙",[1,162,5,19,9,34,14,20,19,277,23,38,27,65,33,289,39,145,53,26,73,57,85,12],[]],"373":["暴飞龙",[1,162,6,19,10,34,14,20,19,277,24,38,28,65,33,289,39,145,50,62,55,26,75,57,85,12],[]],"374":["铁哑铃",[1,0,6,7,21,145,30,283],[]],"375":["金属怪",[1,44,5,0,10,145,14,21,18,97,23,42,28,53,32,7,36,283,50,117,70,272,85,176],[]],"376":["巨金怪",[1,44,5,0,10,145,15,21,19,97,23,42,28,53,33,7,37,283,45,293,52,117,65,261,82,272],[]],"377":["雷吉洛克",[1,81,5,229,9,94,15,189,20,197,24,190,30,191,50,261,65,192,72,272,85,90,85,194,90,106],[]],"378":["雷吉艾斯",[1,81,6,207,10,94,14,263,19,268,24,197,28,209,44,261,64,214,72,272,85,106,85,194,89,90],[]],"379":["雷吉斯奇鲁",[1,21,6,81,11,94,15,263,19,197,24,42,29,283,44,196,64,261,72,272,85,106,85,194,89,90],[]],"380":["拉帝亚斯",[1,111,5,173,15,319,20,44,25,20,30,292,35,174,40,346,45,264,65,57,85,176,89,320],[]],"381":["拉帝欧斯",[1,111,5,173,15,319,20,44,25,20,30,200,35,174,40,347,45,264,65,176,85,320],[]],"382":["盖欧卡",[1,104,6,263,10,35,21,278,36,209,56,348,76,12,90,341],[]],"383":["固拉多",[1,103,6,263,10,271,14,100,20,25,40,98,60,261,72,28,85,13,90,349,94,296],[]],"384":["烈空坐",[1,60,6,263,11,30,15,65,19,277,24,289,29,168,36,264,45,127,63,62,72,31,85,350,89,57,94,320,99,272],[]],"385":["基拉祈",[1,44,7,58,15,46,28,145,32,42,42,146,49,117,69,176,85,12,91,262,98,351],[]],"386":["代欧奇希斯",[1,71,7,175,15,111,20,46,25,178,29,174,33,146,51,272,71,352],[]],"387":["草苗龟",[1,0,6,327,13,2,21,34,30,141,35,6,39,65,57,14],[]],"388":["树林龟",[1,0,6,327,13,2,22,34,30,141,35,6,42,65,62,14],[]],"389":["土台龟",[1,0,6,327,13,2,22,34,30,141,35,6,45,65,65,98,70,14,75,239,90,335],[]],"390":["小火焰猴",[1,18,7,19,12,353,17,22,21,24,25,23,30,286,35,251,39,295,43,245,48,204,53,125,65,28,85,167,90,29],[]],"391":["猛火猴",[1,18,7,19,12,353,17,248,22,22,26,156,30,23,35,158,40,24,44,286,48,179,53,251,58,295,62,245,67,125,72,204,76,28,85,161,90,167,95,29],[]],"392":["烈焰猴",[1,18,7,19,12,353,16,248,21,22,26,156,30,23,34,158,39,24,44,55,48,286,53,179,58,251,62,295,66,245,71,125,76,204,80,28,85,161,90,167,95,354,99,29],[]],"393":["波加曼",[1,110,8,32,15,67,19,169,23,35,28,36,33,52,37,170,42,154,47,69,59,39],[]],"394":["波皇子",[1,110,8,32,15,67,20,169,24,35,29,21,34,36,38,52,42,170,47,154,52,69,65,39],[]],"395":["帝王拿波",[1,110,5,281,10,32,15,67,19,169,23,35,28,36,33,21,37,52,41,312,46,42,51,154,55,69,65,39],[]],"396":["姆克儿",[1,0,9,132,29,7,34,266,50,136,70,12],[]],"397":["姆克鸟",[1,0,9,132,29,266,33,7,53,136,73,12],[]],"398":["姆克鹰",[1,0,9,132,29,266,33,7,53,161,73,136,85,12],[]],"399":["大牙狸",[1,0,9,91,14,38,19,355,25,65,29,7,34,66,53,106,101,356],[]],"400":["大尾狸",[1,0,9,91,13,32,18,38,23,35,27,355,32,65,37,170,41,7,45,66,58,106],[]],"401":["圆法师",[1,0,6,45,16,43,30,143,35,144],[]],"402":["音箱蟀",[1,0,6,45,10,92,14,131,19,135,28,25,42,152,24,440],[440]],"403":["小猫怪",[1,0,6,77,12,34,16,81,20,82,25,83,30,282,38,65,48,87,34,443],[443]],"404":["勒克猫",[1,0,5,77,12,34,17,81,21,82,25,83,30,282,35,65,55,87,42,443],[443]],"405":["伦琴猫",[1,0,5,77,12,34,17,81,22,82,26,83,30,282,35,86,55,65,65,357,48,443],[443]],"406":["含羞苞",[1,131,13,138,17,140,22,5,30,8,45,10,49,185,65,13,85,14,6,442],[442]],"407":["罗丝雷朵",[1,131,11,138,15,50,19,4,24,140,28,5,32,8,45,10,49,185,65,17,85,14,6,442,40,436],[]],"408":["头盖龙",[1,38,10,321,15,53,19,259,23,189,28,7,33,54,37,190,41,191,46,145,57,303],[]],"409":["战槌龙",[1,38,10,321,15,53,20,259,24,189,28,7,33,54,38,190,42,191,46,145,63,303],[]],"410":["盾甲龙",[1,0,15,259,19,189,24,7,30,190,34,191,38,153,43,42,48,196,65,88,69,192],[]],"411":["护城龙",[1,0,15,259,19,189,23,7,30,153,35,42,39,190,43,191,50,283,58,196,65,88,69,192,85,336],[]],"412":["结草儿",[10,0,15,43,20,257],[]],"413":["结草贵妇",[10,0,15,43,20,45,25,140,29,257,33,44,38,2,42,8,46,46,51,232,56,146,60,185,64,49,70,14],[]],"414":["绅士蛾",[10,0,15,204,19,68,24,43,28,257,32,44,42,55,46,46,50,30,55,146,60,144,64,49,37,445],[]],"415":["三蜜蜂",[1,47,5,45,9,43,21,49],[]],"416":["蜂女王",[1,47,6,45,10,43,14,50,24,53,28,204,32,68,37,24,42,25,46,30,50,49,55,266,60,153,68,358,73,31,19,447,64,436],[]],"417":["帕奇利兹",[1,77,6,78,13,84,21,58,25,80,35,235,39,85,48,66,53,269,57,86,61,355,66,89,85,262,30,449,43,443],[449,443]],"418":["泳圈鼬",[1,0,15,32,20,169,25,35,29,297,33,34,38,58,43,205,47,170,51,61,56,171,60,37,64,39,78,40],[]],"419":["浮潜鼬",[1,0,15,32,19,169,24,35,29,297,33,34,37,58,42,65,46,205,50,170,55,171,60,37,66,40],[]],"420":["樱花宝",[1,0,6,327,15,140,20,4,30,7,34,8,50,13],[]],"421":["樱花儿",[1,0,6,327,15,140,20,4,30,8,35,7,54,13],[]],"422":["无壳海兔",[1,101,6,32,11,74,15,35,19,188,24,257,29,263,33,104,37,170,42,154,47,278,51,100,55,39],[]],"423":["海兔兽",[1,101,5,32,11,74,16,35,20,188,24,257,29,263,34,104,38,95,42,96,47,170,52,154,56,278,60,100,65,98,69,39],[]],"424":["双尾怪手",[1,18,8,133,15,64,20,24,30,38,34,181,38,217,45,7,65,12,85,262],[]],"425":["飘飘球",[1,187,6,133,10,47,14,119,19,204,24,175,28,285,32,121,37,225,41,62,85,193,85,194],[]],"426":["随风球",[1,187,6,133,11,47,15,119,19,204,24,175,28,285,32,121,37,225,42,329,46,30,50,62,85,193,85,194],[]],"427":["卷卷耳",[1,110,15,64,20,79,30,245,34,255,48,198,65,206,85,246],[]],"428":["长耳兔",[1,110,15,64,20,79,30,245,34,255,48,198,65,206,85,246,89,247],[]],"429":["梦妖魔",[1,44,10,133,19,175,24,121,28,46,32,225,37,119,50,153,14,447],[447]],"430":["乌鸦头头",[1,133,6,67,10,53,15,304,20,119,25,132,29,305,33,175,38,30,43,306,47,266,51,62,56,307,65,31,85,136],[]],"431":["魅力喵",[1,149,5,18,18,64,22,68,26,120,31,24,36,245,41,147,50,128,13,439],[439]],"432":["东施喵",[1,149,5,18,18,64,23,68,27,120,31,24,36,245,41,147,45,104,50,128,13,439],[439]],"433":["铃铛响",[1,71,7,133,11,44,30,200,34,174,38,237,45,146,65,176,85,262],[]],"434":["臭鼬噗",[1,18,9,3,14,24,19,72,23,119,27,305,32,178,37,25,45,147,50,306,55,65,59,16,63,307,68,75,85,76,85,194,5,446,41,436],[]],"435":["坦克臭鼬",[1,18,10,3,14,24,19,72,24,119,28,305,32,178,37,25,46,147,50,306,55,65,60,16,64,26,68,307,73,75,85,76,85,194,6,446,42,436],[]],"436":["铜镜怪",[1,0,6,44,15,119,19,97,29,120,33,123,37,42,42,196,52,176,11,447,24,439],[447,439]],"437":["青铜钟",[1,0,5,44,15,119,19,46,23,97,33,120,37,123,41,42,46,145,51,283,55,196,60,176,10,447,28,439],[447,439]],"438":["盆才怪",[4,232,8,229,15,73,20,120,25,189,29,147,33,191,38,156,56,192,76,12],[]],"439":["魔尼尼",[1,110,11,112,15,44,28,46,33,174,40,147,44,116,49,146,68,176],[]],"440":["小福蛋",[1,110,13,113,17,129,22,257,30,130,45,237,8,449],[449]],"441":["聒噪鸟",[1,359,6,127,85,230,13,440],[440]],"442":["花岩怪",[1,53,5,175,15,299,19,120,25,121,30,306,45,225,49,329,53,307,65,226,65,338,10,447,58,439],[447,439]],"443":["圆陆鲨",[1,102,5,0,9,276,14,20,19,277,23,94,27,34,32,25,37,287,41,289,45,96,54,7,65,288,69,98,85,57],[]],"444":["尖牙陆鲨",[1,102,6,0,10,276,14,20,19,277,24,94,28,34,32,287,37,25,42,289,50,96,58,182,65,98,69,7,74,288,85,57],[]],"445":["烈咬陆鲨",[1,102,6,0,11,276,15,20,19,277,24,94,29,34,33,95,38,287,43,65,47,25,51,289,56,96,62,182,66,98,72,7,82,288,87,57],[]],"446":["小卡比兽",[1,222,5,0,12,126,17,34,21,260,28,104,33,217,37,91,44,232,49,7,65,246,85,262],[]],"447":["利欧路",[1,78,8,21,15,353,20,156,24,158,30,179,50,166,70,161],[]],"448":["路卡利欧",[1,78,8,21,15,353,20,156,25,158,30,179,34,42,39,242,48,117,52,264,56,166,61,168,66,290,70,88,85,161,90,360],[]],"449":["沙河马",[1,0,6,34,12,102,16,94,21,96,26,65,30,7,48,98,68,12],[]],"450":["河马兽",[1,0,6,34,12,102,16,94,20,96,25,65,30,7,48,98,68,12],[]],"451":["钳尾蝎",[1,50,6,311,11,134,16,34,20,43,24,178,30,279,35,16,44,152,49,56,53,65,39,436],[]],"452":["龙王蝎",[1,50,6,311,10,134,15,34,20,43,24,178,30,279,35,314,39,16,48,56,43,436],[]],"453":["不良蛙",[1,50,6,101,10,133,15,53,20,166,24,3,28,177,33,158,38,156,42,120,46,5,51,147,56,74,60,179,64,16,74,10,78,139,82,360,85,76,87,75,69,436],[]],"454":["毒骷蛙",[1,50,6,101,10,133,15,3,20,53,25,166,29,177,33,158,38,156,43,120,47,5,51,147,56,74,61,300,65,179,69,16,79,360,83,161,85,76,87,75,74,436],[]],"455":["尖牙笼",[1,228,7,34,12,1,27,140,31,8,36,141,41,65,45,185,65,11],[]],"456":["荧光鱼",[1,110,6,32,15,169,20,297,24,188,28,47,33,170,42,55,46,198,50,155,65,39],[]],"457":["霓虹鱼",[1,110,6,32,15,169,20,297,25,188,29,47,33,170,45,155,50,55,54,198,65,39],[]],"458":["小球飞鱼",[1,0,6,32,14,132,24,35,28,36,33,38,38,154,42,30,46,7,51,155,65,39,10,448,19,447],[448,447]],"459":["雪笠怪",[1,267,6,327,15,183,19,184,24,4,29,211,33,252,37,8,42,141,47,212,51,6,55,213,60,214,70,239,85,14],[]],"460":["暴雪王",[1,267,6,327,15,183,19,184,23,4,28,211,33,252,37,8,41,141,46,212,51,6,55,213,59,214,70,239,85,14],[]],"461":["玛狃拉",[1,18,10,120,15,211,20,178,24,21,30,24,35,252,40,306,44,212,48,213,53,314,58,315,62,217,66,307,71,25,80,215],[]],"462":["自爆磁怪",[1,0,5,77,19,201,23,80,27,202,32,97,37,203,41,86,45,42,50,58,55,148,63,89,83,90,9,448,14,443],[448,443]],"463":["大舌舔",[1,222,6,91,10,137,19,162,24,64,28,257,32,197,37,38,42,255,46,178,56,97,76,109,85,11,89,41,14,448],[448]],"464":["超甲狂犀",[1,0,6,259,11,52,15,94,19,189,24,107,29,260,33,95,37,191,42,96,46,7,60,261,65,98,70,192,75,361,85,108],[]],"465":["巨蔓藤",[1,228,5,131,15,44,19,138,23,140,28,1,36,263,41,178,46,141,50,6,54,8,64,73,68,185,72,11,85,13,90,14,10,442,32,445,59,437],[437]],"466":["电击魔兽",[1,78,5,77,12,58,17,81,21,82,25,80,30,83,39,85,43,156,48,87,64,270,68,357,35,443],[443]],"467":["鸭嘴炎兽",[1,223,5,19,12,120,17,258,22,23,30,122,35,124,40,271,44,156,48,125,64,272,69,28,85,29,26,447],[447]],"468":["波克基斯",[1,110,10,301,15,68,20,114,25,263,30,116,40,290,45,62,50,30,70,12,85,262,6,449],[449]],"469":["远古巨蜓",[1,0,6,47,14,202,18,285,22,45,27,48,36,237,40,53,45,30,50,263,58,49,32,448,54,439],[448,439]],"470":["叶伊布",[1,0,5,126,10,79,25,4,29,34,33,2,38,38,43,141,47,6,51,7,56,186,70,12,85,262,85,294,90,41],[]],"471":["冰伊布",[1,0,5,126,10,79,15,207,20,268,24,58,28,34,40,344,45,209,65,214,85,262],[]],"472":["天蝎王",[1,50,13,78,17,102,21,68,26,94,30,92,34,72,39,178,44,152,48,25,52,55,57,96,62,266,66,56,70,310,75,234,80,98],[]],"473":["象牙猪",[1,101,6,0,10,267,14,232,19,102,24,218,28,211,32,94,37,52,42,275,46,95,50,212,55,96,60,205,64,7,68,98,84,109],[]],"474":["多边兽乙型",[1,0,15,77,20,58,24,46,33,210,38,130,42,269,46,237,65,272,85,90,28,443],[443]],"475":["艾路雷朵",[1,113,6,44,15,46,16,114,19,166,20,4,24,156,29,158,30,116,33,68,37,25,38,146,42,292,46,179,50,186,54,145,58,176,62,161,65,226,11,439],[439]],"476":["大朝北鼻",[1,0,6,148,10,229,15,201,24,189,28,84,33,190,38,153,42,42,46,269,51,100,55,334,70,90,85,336,20,443],[443]],"477":["黑夜魔灵",[1,133,8,299,16,175,21,119,32,121,42,225,47,227,51,329,65,338,85,176,12,447,26,435],[]],"478":["雪妖女",[1,133,6,267,11,38,15,211,19,275,24,114,30,212,34,213,39,121,44,209,48,34,57,115,66,65,70,225,75,338,80,214,85,215,52,447,62,435],[]],"479":["洛托姆",[1,133,5,77,15,81,19,82,24,175,29,80,37,362,42,83,47,235,51,225,55,86,60,237,65,89,10,447,33,443],[447,443]],"480":["由克希",[1,44,7,58,21,46,30,292,34,363,38,200,49,145,69,232,84,146,88,176],[]],"481":["艾姆利多",[1,44,7,58,21,46,30,292,35,363,39,200,49,145,69,146,85,176],[]],"482":["亚克诺姆",[1,44,7,58,21,46,30,292,35,363,49,145,56,237,76,146,85,176,85,262,85,194],[]],"483":["帝牙卢卡",[1,21,8,20,16,263,24,25,30,287,35,283,40,42,44,289,48,264,53,290,57,153,72,100,85,57,90,320,94,364],[]],"484":["帕路奇亚",[1,35,8,20,15,188,20,263,24,25,30,287,45,171,49,264,53,155,58,290,63,153,72,100,80,365,85,320,90,39],[]],"485":["席多蓝恩",[1,326,6,21,12,263,17,23,30,283,34,286,39,42,44,65,48,271,52,26,57,100,62,125,66,366,70,192,75,28,85,29],[]],"486":["雷吉奇卡斯",[1,110,5,253,9,251,14,252,19,85,27,119,32,177,37,178,41,181,45,334,50,104,55,367,59,145,63,196,68,261,73,270,78,368,85,106,23,447],[447]],"487":["骑拉帝纳",[1,299,6,362,10,20,14,263,21,121,28,25,32,225,45,264,50,329,56,290,65,338,70,100,85,369,90,57,94,320],[]],"488":["克雷色利亚",[1,44,12,208,18,46,30,25,34,145,39,174,50,146,60,118,80,176],[]],"489":["霏欧纳",[1,32,15,169,20,297,25,188,33,170,45,171,50,155,65,39,29,448],[448]],"490":["玛纳霏",[1,32,15,169,19,297,24,188,33,170,45,171,50,155,65,39,29,448],[448]],"491":["达克莱伊",[1,362,11,78,15,217,19,119,24,304,35,175,45,307,65,224,84,226,28,451],[]],"492":["谢米",[10,4,30,8,34,141,38,6,45,15,50,128,66,13,86,370,100,14,82,449],[449]],"493":["阿尔宙斯",[1,157,15,129,20,64,24,58,28,100,33,127,50,272,70,176,90,371],[]],"494":["比克提尼",[1,78,4,44,7,22,14,23,28,38,31,174,45,146,56,166,65,27,68,372,85,12,88,167,91,176,94,29,97,373],[]],"495":["藤藤蛇",[1,0,7,1,15,183,20,184,25,140,29,4,33,374,38,73,43,186,48,14],[]],"496":["青藤蛇",[1,0,7,1,15,183,19,184,24,140,29,4,33,374,37,73,42,186,52,14],[]],"497":["君主蛇",[1,0,7,1,15,183,19,184,23,140,28,4,33,374,37,73,42,186,52,14],[]],"498":["暖暖猪",[1,0,7,19,15,22,20,223,24,91,29,7,34,251,38,54,51,303,71,167],[]],"499":["炒炒猪",[1,0,7,19,12,313,17,22,21,156,25,158,30,223,35,91,39,7,43,179,48,251,53,54,57,303,76,167,85,161],[]],"500":["炎武王",[1,0,7,19,11,313,16,22,21,156,25,158,29,223,34,91,39,7,43,179,47,251,52,334,57,54,61,303,78,167,85,161],[]],"501":["水水獭",[1,0,7,32,15,169,19,297,24,219,29,92,33,68,37,177,42,170,47,154,51,159,57,39],[]],"502":["双刃丸",[1,0,7,32,15,169,19,297,23,219,28,92,33,177,37,68,41,170,46,154,51,37,55,159,65,39],[]],"503":["大剑鬼",[1,0,7,32,15,169,20,297,24,219,28,92,33,177,38,68,42,170,47,154,52,37,56,159,60,25,65,39,75,108],[]],"504":["探探鼠",[1,0,6,34,15,64,20,65,29,66,34,245,39,355,25,439],[439]],"505":["步哨鼠",[1,0,6,34,15,64,20,65,33,66,38,245,43,181,25,439,29,447],[439,447]],"506":["小约克",[1,0,8,34,12,159,20,128,25,65,30,7,36,166,48,270,85,262],[]],"507":["哈约克",[1,0,8,34,13,159,24,128,30,65,36,7,48,166,66,270,85,262],[]],"508":["长毛狗",[1,0,8,34,13,159,24,128,30,65,38,7,54,166,74,270,85,262],[]],"509":["扒手猫",[1,18,5,149,12,24,16,53,21,119,26,304,30,305,34,147,39,25,44,224,48,128,53,307],[]],"510":["酷豹",[1,18,5,149,12,24,16,53,20,119,25,304,30,305,34,25,39,224,45,307,52,128],[]],"511":["花椰猴",[1,18,7,222,12,1,16,24,21,34,26,6,30,217,34,204,39,140,44,65,48,185,65,13],[]],"512":["花椰猿",[1,18,7,222,12,1,16,24,20,140,25,34,30,6,34,217,38,204,43,65,48,185,65,13],[]],"513":["爆香猴",[1,18,7,222,12,23,17,24,21,34,25,122,30,217,35,204,43,65,63,28,83,29],[]],"514":["爆香猿",[1,18,7,222,11,23,16,24,21,34,25,122,29,217,34,204,43,65,63,28,83,29],[]],"515":["冷水猴",[1,18,7,222,11,32,15,24,20,34,25,154,29,217,33,204,43,65,48,155],[]],"516":["冷水猿",[1,18,7,222,12,32,16,24,20,34,25,154,30,217,34,204,43,65,48,155],[]],"517":["食梦梦",[1,111,5,173,15,46,28,174,36,146,41,118,60,176,65,226,85,230,10,439],[439]],"518":["梦梦蚀",[1,111,5,173,15,46,28,174,36,146,41,118,60,176,65,226,85,230,10,439],[439]],"519":["豆豆鸽",[1,47,8,78,15,68,30,337,50,63],[]],"520":["咕咕鸽",[1,47,8,78,15,68,30,337,50,63],[]],"521":["高傲雉鸡",[1,47,8,78,15,68,30,337,50,63],[]],"522":["斑斑马",[1,78,11,83,21,22,25,53,29,84,34,197,39,269,43,87,55,357,75,109,16,443],[443]],"523":["雷电斑马",[1,78,11,83,20,22,25,53,29,84,33,197,47,87,65,357,85,109,15,443],[443]],"524":["石丸子",[1,0,12,101,16,189,24,38,29,190,33,191,52,192,85,194],[]],"525":["地幔岩",[1,0,10,153,14,101,18,189,24,38,30,190,36,191,56,192,85,194],[]],"526":["庞岩怪",[1,0,10,153,15,101,19,189,24,38,30,190,36,191,56,192,85,194],[]],"527":["滚滚蝙蝠",[1,47,5,44,15,285,25,54,30,292,34,145,39,174,44,30,48,146,60,176],[]],"528":["心蝙蝠",[1,47,5,44,15,285,25,54,30,292,34,145,38,174,43,30,48,146,60,176],[]],"529":["螺钉地鼠",[1,101,6,33,12,24,16,102,21,94,26,21,30,99,34,190,39,95,43,96,52,98],[]],"530":["龙头地鼠",[1,101,6,33,12,24,16,102,20,94,25,21,29,99,33,190,38,199,43,95,47,283,51,96,56,98],[]],"531":["差不多娃娃",[1,110,5,113,15,257,19,112,23,145,28,337,33,255,37,7,52,12,85,262],[]],"532":["搬运小匠",[1,110,5,156,10,229,15,158,20,115,24,190,29,73,34,179,50,172,65,192,85,106,85,256],[]],"533":["铁骨土人",[1,110,5,156,9,229,15,158,20,115,24,190,28,73,33,179,50,172,65,192,85,106,85,256],[]],"534":["修建老匠",[1,110,6,156,10,229,15,158,20,115,25,190,29,73,33,179,50,172,65,192,85,106,85,256],[]],"535":["圆蝌蚪",[1,129,6,316,11,137,19,103,24,375,29,36,33,232,37,237,42,154,46,278,60,39,15,448],[448]],"536":["蓝蟾蜍",[1,129,5,316,10,137,19,103,23,94,28,375,32,36,36,232,41,154,46,237,50,100,54,278,65,39,15,448],[448]],"537":["蟾蜍王",[1,129,5,316,9,137,18,103,22,94,27,375,32,36,36,232,40,154,45,95,50,96,54,233,58,237,63,254,68,100,72,171,76,98,81,39,14,448],[448]],"538":["投摔鬼",[1,228,10,376,15,158,21,104,30,179,40,157,50,166,70,106],[]],"539":["打击鬼",[1,321,10,79,20,158,30,159,35,179,50,166,70,161],[]],"540":["虫宝包",[1,0,8,43,15,2,30,8,34,143,39,6,44,144,48,232,63,13],[]],"541":["宝包茧",[1,0,8,43,15,2,30,8,34,143,38,6,43,144,48,232,63,13],[]],"542":["保姆虫",[1,0,6,25,10,43,15,2,30,143,34,6,38,144,43,186,47,232],[]],"543":["百足蜈蚣",[1,50,6,91,12,53,16,72,21,298,25,45,29,43,34,7,39,279,43,16,52,12,47,436],[]],"544":["车轮球",[1,50,6,91,12,53,16,72,21,298,26,45,30,43,34,279,39,16,44,7,52,12,48,436],[]],"545":["蜈蚣王",[1,50,6,91,12,53,16,72,20,298,25,45,30,43,34,279,38,56,43,16,48,7,56,12,74,108,52,436],[]],"546":["木棉球",[1,131,5,301,15,138,19,2,23,140,33,8,37,116,41,185,56,13,10,442,28,445],[]],"547":["风妖精",[1,131,5,301,14,47,19,138,23,2,27,140,37,8,41,116,45,185,50,118,65,31,85,13,9,442,32,445],[]],"548":["百合根娃娃",[1,131,10,138,15,4,25,8,30,185,50,14,6,442,20,437],[442,437]],"549":["裙儿小姐",[1,131,6,4,22,8,30,185,50,17,70,14,11,442,18,437],[442,437]],"550":["野蛮鲈鱼",[1,32,5,237,10,232,14,281,18,169,23,35,28,297,32,34,36,170,41,65,46,7,56,40,76,109,85,303],[]],"551":["黑眼鳄",[1,343,5,162,10,102,15,34,19,94,23,96,28,65,33,307,53,98,73,109],[]],"552":["混混鳄",[1,343,5,162,9,102,15,34,20,94,24,178,28,96,33,65,38,307,55,98,75,109],[]],"553":["流氓鳄",[1,343,6,162,10,102,15,34,20,94,25,178,29,96,33,65,38,307,55,98,75,109,85,57],[]],"554":["火红不倒翁",[1,19,6,0,11,91,15,34,19,23,24,22,29,245,33,165,37,251,48,167,68,109,85,106],[]],"555":["达摩狒狒",[1,19,5,0,10,91,15,34,19,23,23,22,28,245,33,165,37,251,48,261,68,167,85,109,89,106],[]],"556":["沙铃仙人掌",[1,131,5,67,9,138,15,140,20,147,24,279,29,377,34,8,44,185,64,13,84,14],[]],"557":["石居蟹",[1,92,8,259,12,43,17,120,22,189,26,232,30,25,35,190,40,191,44,56,56,361],[]],"558":["岩殿居蟹",[1,92,8,259,12,43,16,120,21,189,26,232,30,25,34,190,39,191,44,56,58,361],[]],"559":["滑滑小子",[1,156,6,119,11,38,15,120,19,178,24,158,29,315,33,254,37,306,42,314,47,367,51,307,65,247,85,256,85,303],[]],"560":["头巾混混",[1,156,5,119,10,38,15,120,19,178,23,158,28,315,33,254,37,306,41,314,46,367,51,307,65,247,85,256,85,303],[]],"561":["象征鸟",[1,47,5,44,15,285,20,46,30,174,35,30,40,146,60,63,80,176,85,230,10,439],[439]],"562":["哭哭面具",[1,133,8,175,24,121,40,225,45,224,16,435],[]],"563":["迭失棺",[1,133,8,175,13,328,24,121,44,225,50,224,17,435],[]],"564":["原盖海龟",[1,32,6,91,11,281,15,259,19,34,24,189,29,188,33,190,37,65,42,191,47,170,51,37,56,192],[]],"565":["肋骨海龟",[1,32,5,91,10,281,15,259,19,34,23,189,28,188,33,190,37,65,41,191,46,170,51,37,56,192],[]],"566":["始祖小鸟",[1,78,5,229,9,132,14,20,19,189,23,55,27,190,32,191,37,65,41,289,45,198,65,192,85,109],[]],"567":["始祖大鸟",[1,78,6,229,10,132,14,20,19,189,24,55,28,190,32,191,37,65,42,289,46,198,51,62,65,192,85,109],[]],"568":["破破袋",[1,110,11,3,15,258,19,112,24,5,29,7,33,10,47,75,85,76,85,194,6,446,38,436],[]],"569":["灰尘山",[1,110,10,3,15,258,19,112,24,5,29,104,33,7,37,10,42,300,51,75,85,76,85,194,5,446,47,436],[]],"570":["索罗亚",[1,18,5,53,12,24,17,119,21,304,30,306,35,224,40,378],[]],"571":["索罗亚克",[1,18,5,53,12,24,17,119,22,304,26,178,30,152,35,306,40,224,46,378],[]],"572":["泡沫栗鼠",[1,110,16,112,20,66,25,58,30,245,34,115,38,379,43,73,48,7,85,262,12,440],[440]],"573":["奇诺栗鼠",[1,110,17,112,21,66,30,245,35,115,40,379,44,73,48,7,65,12,85,262,12,440],[440]],"574":["哥德宝宝",[1,110,5,44,12,46,17,112,21,174,25,120,36,146,56,176,30,439],[439]],"575":["哥德小童",[1,110,5,44,12,46,17,112,22,174,26,120,36,146,56,176,31,439],[439]],"576":["哥德小姐",[1,110,6,44,12,46,17,112,22,174,26,120,40,146,60,176,30,439],[439]],"577":["单卵细胞球",[1,44,7,91,12,46,16,257,21,174,36,146,56,176],[]],"578":["双卵细胞球",[1,44,7,91,12,46,16,257,20,174,40,146,60,176],[]],"579":["人造细胞卵",[1,44,7,91,12,46,17,257,21,174,40,146,45,253,60,176,68,261],[]],"580":["鸭宝宝",[1,32,9,132,13,35,19,36,27,30,31,233,45,171,50,155,65,31,85,136],[]],"581":["舞天鹅",[1,32,9,132,13,35,19,36,27,30,32,233,45,171,49,155,65,31,69,39,85,136],[]],"582":["迷你冰",[1,133,12,207,17,268,26,203,30,237,40,209,60,214],[]],"583":["多多冰",[1,133,12,207,17,268,24,212,28,203,33,237,44,209,64,214],[]],"584":["双倍多多冰",[1,133,12,207,17,268,24,212,28,203,32,237,44,209,64,214],[]],"585":["四季鹿",[1,0,10,79,15,183,20,184,25,120,29,141,33,7,38,145,43,6,50,206,70,12,85,14],[]],"586":["萌芽鹿",[1,0,10,79,15,64,19,183,24,184,29,120,33,380,37,141,42,7,47,145,51,6,55,15,65,206,85,12],[]],"587":["电飞鼠",[1,340,10,78,15,77,19,81,23,82,28,68,33,80,37,53,41,83,46,84,50,30,54,235,59,86,65,89],[]],"588":["盖盖虫",[1,67,5,92,12,240,17,3,21,52,25,38,30,232,34,56,40,7,60,12,80,108],[]],"589":["骑士蜗牛",[1,67,5,92,12,240,17,51,21,3,25,52,30,38,35,166,39,232,43,199,48,56,53,283,57,7,61,270,68,12,85,108],[]],"590":["哎呀球菇",[1,131,5,133,14,138,19,4,23,5,27,120,32,8,37,141,41,6,50,10,65,13,85,14,9,442,45,436,55,438],[438]],"591":["败露球菇",[1,131,6,133,14,138,19,4,24,5,28,120,32,8,37,141,42,6,50,10,65,13,85,14,10,442,46,436,55,438],[438]],"592":["轻飘飘",[1,131,6,32,11,50,15,175,19,35,24,36,29,121,33,154,37,225,52,39,72,341],[]],"593":["胖嘟嘟",[1,131,5,32,10,50,15,175,19,35,23,36,28,121,33,154,37,225,52,39,72,341],[]],"594":["保姆曼波",[1,110,9,281,13,112,18,297,29,115,33,170,45,171],[]],"595":["电电虫",[1,131,6,92,10,135,14,82,23,80,28,147,33,235,38,25,42,210,46,269,51,86,56,49,65,89,19,443],[443]],"596":["电蜘蛛",[1,131,6,92,10,135,14,82,24,80,28,147,32,235,37,25,42,210,46,269,50,86,56,49,65,89,19,443],[443]],"597":["种子铁球",[1,0,6,21,11,91,15,279,25,283,30,8,35,141,39,6,45,97,50,119,85,193,85,194],[]],"598":["坚果哑铃",[1,0,5,21,10,91,15,279,25,283,30,8,35,141,40,6,47,119,51,97,69,11,85,193,85,194],[]],"599":["齿轮儿",[1,77,5,231,12,81,24,269,30,42,48,272,65,381,85,90],[]],"600":["齿轮组",[1,77,6,231,12,81,24,269,30,42,50,272,65,381,85,90],[]],"601":["齿轮怪",[1,77,6,231,12,81,24,269,30,42,50,272,65,381,85,90],[]],"602":["麻麻小鱼",[1,0,5,81,10,84,14,443],[443]],"603":["麻麻鳗",[1,0,5,81,10,84,19,137,29,269,39,65,44,86,59,87,65,89,85,90,90,109,15,443],[443]],"604":["麻麻鳗鱼王",[1,0,5,81,9,84,19,87,23,137,39,65,59,89,79,90,85,109,14,443],[443]],"605":["小灰怪",[1,44,18,46,22,257,30,38,35,174,50,146,85,230],[]],"606":["大宇怪",[1,44,18,46,23,257,30,38,34,174,50,146,70,176,85,230],[]],"607":["烛光灵",[1,133,5,223,10,19,19,23,23,121,28,122,36,175,41,124,46,225,56,27,76,29,15,447,32,435],[]],"608":["灯火幽灵",[1,133,5,223,9,19,18,23,22,121,27,122,36,175,40,124,45,225,56,27,76,29,14,447,32,435],[]],"609":["水晶灯火灵",[1,133,5,223,9,19,19,175,23,23,27,121,32,122,41,124,45,225,50,27,70,29,14,447,37,435],[]],"610":["牙牙",[1,18,6,34,10,276,15,277,20,25,25,289,29,65,44,270,64,57],[]],"611":["斧牙龙",[1,18,6,34,11,276,15,277,19,25,24,289,29,65,44,270,64,57],[]],"612":["双斧战龙",[1,18,5,34,10,276,15,277,19,25,23,289,28,65,44,270,64,57],[]],"613":["喷嚏熊",[1,267,6,24,10,207,15,188,20,211,24,275,28,25,33,232,38,252,42,212,50,214,70,109],[]],"614":["冻原熊",[1,267,6,24,10,207,15,188,20,211,25,275,29,25,34,232,39,252,43,212,47,221,55,109,75,106],[]],"615":["几何雪花",[1,228,6,218,15,33,20,207,25,268,29,263,33,208,38,25,43,152,47,344,51,209,65,214,85,13,11,447],[447]],"616":["小嘴蜗",[1,131,6,135,11,137,15,138,28,8,36,104,44,49],[]],"617":["敏捷虫",[1,131,5,135,10,137,15,138,19,78,23,58,28,8,44,49,52,436],[]],"618":["泥巴鱼",[1,101,5,0,9,32,14,77,19,103,23,177,27,82,32,74,37,147,41,96,45,198,50,278,55,269,59,86,64,100,69,232,73,89],[]],"619":["功夫鼬",[1,110,5,149,10,166,15,24,19,156,24,158,30,55,34,179,50,198,65,206,85,247],[]],"620":["师父鼬",[1,110,5,149,10,166,15,24,19,156,23,158,30,55,35,179,50,198,65,206,85,247],[]],"621":["赤面龙",[1,18,5,34,10,277,15,21,25,25,30,289,35,177,40,65,45,283,50,367,69,57,85,106],[]],"622":["泥偶小人",[1,101,5,133,10,110,15,91,19,227,23,94,28,175,33,95,37,96,41,255,46,196,51,329,64,261,68,98,73,338,85,256],[]],"623":["泥偶巨人",[1,101,5,133,9,110,14,91,19,227,23,94,27,175,32,95,37,96,41,255,45,196,50,105,55,329,65,261,69,98,74,338,85,256],[]],"624":["驹刀小兵",[1,18,6,92,10,21,15,315,20,217,25,119,29,305,33,306,38,25,45,307,55,283],[]],"625":["劈斩司令",[1,18,6,92,11,21,15,315,19,217,24,119,29,305,33,306,37,314,42,25,47,307,57,283],[]],"626":["爆炸头水牛",[1,0,5,53,10,52,15,64,19,177,25,107,30,166,35,245,39,181,44,314,55,270,75,382,85,108],[]],"627":["毛头小鹰",[1,67,5,52,12,132,17,64,30,245,34,181,39,266,45,104,49,62,53,7,65,109,85,136],[]],"628":["勇士雄鹰",[1,67,6,52,12,132,17,64,30,245,34,181,38,266,45,104,50,62,54,7,65,106,85,109,90,136],[]],"629":["秃鹰丫头",[1,47,6,52,12,59,16,119,21,305,26,178,30,306,34,314,39,266,45,62,49,307,65,136],[]],"630":["秃鹰娜",[1,47,6,52,12,59,16,119,20,305,25,178,30,306,34,314,38,266,45,62,50,307,54,242,65,31,85,136],[]],"631":["熔蚁兽",[1,222,5,0,10,24,15,23,19,43,25,25,30,251,35,122,39,383,45,125,65,27,85,167,89,29],[]],"632":["铁蚁",[1,92,5,231,9,21,14,315,19,43,23,34,28,96,33,56,38,65,44,283],[]],"633":["单首龙",[1,0,6,276,10,20,14,34,19,277,24,38,28,73,33,65,44,104,64,288,84,57],[]],"634":["双首暴龙",[1,0,6,276,11,20,15,34,20,277,25,38,29,73,33,306,38,65,43,264,47,104,64,288,84,57],[]],"635":["三首恶龙",[1,0,6,276,11,20,15,34,19,304,24,38,29,73,33,306,37,287,42,224,47,264,51,104,55,127,68,272,85,57,89,320],[]],"636":["燃烧虫",[1,19,6,22,11,131,16,45,20,142,24,164,29,43,34,55,38,144,48,7,65,28,85,12,89,167],[]],"637":["火神蛾",[1,19,10,131,14,45,19,23,24,47,30,124,42,49,47,26,52,7,56,125,65,31,70,28,85,12,89,29],[]],"638":["勾帕路翁",[1,78,7,21,15,166,19,177,28,159,33,199,37,179,41,290,46,42,51,7,55,384,69,161],[]],"639":["代拉基翁",[1,78,7,259,15,166,19,177,23,189,28,159,33,179,37,191,42,7,49,384,65,192,85,161],[]],"640":["毕力吉翁",[1,78,7,4,15,166,20,177,28,159,32,179,37,141,41,290,45,6,50,7,55,185,59,384,69,161,85,13,90,294,94,14],[]],"641":["龙卷云",[1,133,5,47,13,177,18,204,22,34,26,68,31,285,36,30,40,65,45,123,50,62,55,237,65,261,69,385,74,224,79,31,85,109],[]],"642":["雷电云",[1,133,5,77,13,177,18,81,23,204,27,82,31,34,36,386,41,80,45,83,49,85,54,235,59,65,63,269,67,62,72,86,77,237,81,261,85,387,90,224,94,89,98,109],[]],"643":["莱希拉姆",[1,165,6,20,10,263,14,25,19,23,24,65,28,123,32,287,37,289,42,124,46,264,50,26,55,125,60,127,65,388,69,28,85,57,89,29,93,320,98,389],[]],"644":["捷克罗姆",[1,20,6,263,11,282,15,25,19,277,24,65,29,145,33,85,37,287,42,289,47,87,56,127,65,390,85,57,89,391],[]],"645":["土地云",[1,102,5,259,10,103,15,94,20,189,30,392,35,95,40,96,44,190,48,100,53,123,57,62,65,393,70,192,75,261,80,98,85,57],[]],"646":["酋雷姆",[1,20,5,263,9,394,14,25,24,264,30,344,34,212,40,127,60,209,80,214,85,57,90,320],[]],"647":["凯路迪欧",[1,281,6,395,10,36,27,159,32,154,42,7,46,155,65,39,85,360],[]],"648":["美洛耶塔",[1,78,6,44,10,375,21,204,30,396,34,174,43,55,50,115,55,130,59,146,64,127,84,161,14,440],[440]],"649":["盖诺赛克特",[1,78,6,92,14,21,18,45,22,201,28,22,33,25,37,55,41,135,46,42,51,148,56,49,73,272,85,90,90,397,91,193],[]],"650":["哈力栗",[1,0,5,1,10,91,15,34,19,183,23,184,28,279,33,7,37,8,41,141,46,6,51,103,55,239],[]],"651":["胖胖哈力",[1,0,5,1,9,91,14,34,19,183,23,184,27,377,32,6,37,279,41,7,45,103,54,239],[]],"652":["布里卡隆",[1,0,6,1,10,91,14,34,19,166,24,183,28,184,32,156,37,158,41,279,45,377,50,7,55,179,59,141,63,334,68,6,73,103,77,261,81,270,86,239,91,161],[]],"653":["火狐狸",[1,18,6,19,15,23,19,46,30,286,35,295,39,174,43,26,53,146,57,125,65,28,85,29,48,435],[]],"654":["长尾火狐",[1,18,5,19,15,23,19,46,30,286,35,295,40,174,44,26,48,125,58,146,65,28,85,29,53,435],[]],"655":["妖火红狐",[1,18,5,19,15,111,20,23,24,46,30,286,35,124,40,200,44,342,48,295,53,26,58,125,66,146,74,28,85,176,89,29,62,435],[]],"656":["呱呱泡蛙",[1,110,5,32,10,222,15,35,21,375,25,217,29,259,34,170,39,154,43,198,47,155,65,39],[]],"657":["呱头蛙",[1,110,6,32,10,222,14,35,23,375,28,217,32,170,36,154,41,259,46,198,50,155,65,39],[]],"658":["甲贺忍蛙",[1,110,6,32,11,222,15,398,19,35,24,217,29,305,33,299,37,375,42,170,46,224,50,154,55,259,60,68,64,198,68,155,73,123,78,39],[]],"659":["掘掘兔",[1,101,5,0,10,112,15,103,19,232,23,64,28,257,32,79,36,94,41,96,46,198,50,7,54,66,59,98],[]],"660":["掘地兔",[1,101,5,0,10,112,15,103,19,232,23,64,28,257,33,79,37,94,41,96,46,198,51,7,55,66,65,98,70,261,85,246],[]],"661":["小箭雀",[1,67,5,0,10,19,15,232,20,58,24,285,28,204,33,61,38,68,42,245,46,266,51,22,56,312,60,7,64,62,70,12,85,136],[]],"662":["火箭雀",[1,67,6,0,10,19,15,232,20,58,25,285,29,22,33,204,38,61,43,245,47,280,51,266,56,7,61,312,65,62,69,28,85,167,90,12,94,136],[]],"663":["烈箭鹰",[1,67,6,0,11,19,15,22,19,232,24,23,29,58,33,285,37,204,42,61,47,280,51,266,55,26,60,125,65,7,69,312,74,31,79,28,85,136,89,167,94,12],[]],"664":["粉蝶虫",[1,0,15,43,6,442],[442]],"665":["粉蝶蛹",[1,0,15,43,20,45,6,442],[442]],"666":["彩粉蝶",[1,0,10,47,15,43,20,45,24,285,28,46,38,114,42,30,46,49,55,31,6,442,33,448],[442,448]],"667":["小狮狮",[1,0,6,19,11,38,15,58,20,7,25,165,30,130,36,26,41,65,46,127,50,125,65,29],[]],"668":["火炎狮",[1,0,6,19,11,38,15,58,23,165,30,286,35,130,39,26,43,65,48,125,53,127,68,29],[]],"669":["花蓓蓓",[1,0,5,1,10,301,15,2,19,114,23,4,30,116,36,8,41,118,54,185,74,17],[]],"670":["花叶蒂",[1,0,5,1,9,301,15,2,20,114,25,4,30,116,36,8,46,118,54,185,74,17],[]],"671":["花洁夫人",[1,0,6,1,10,301,15,2,20,114,25,4,30,116,36,8,46,118,54,185,74,17],[]],"672":["坐骑小羊",[1,0,7,1,13,2,17,4,22,7,27,94,32,6,45,186,65,12,85,13,89,14],[]],"673":["坐骑山羊",[1,0,7,1,13,2,18,4,22,7,27,94,32,6,36,68,52,186,65,98,85,13,89,12,93,14],[]],"674":["顽皮熊猫",[1,0,5,313,12,376,17,249,21,158,25,25,30,332,35,179,39,65,43,104,48,310,68,106],[]],"675":["霸道熊猫",[1,0,5,313,12,376,17,249,22,158,26,25,30,152,35,332,40,179,44,314,48,250,53,104,58,399,62,307,66,310,71,261,85,106],[]],"676":["多丽米亚",[1,0,12,38,22,34,35,7,42,147],[]],"677":["妙喵",[1,18,3,149,6,113,11,44,18,126,22,46,30,200,35,342,45,146],[]],"678":["超能妙喵",[1,18,3,149,6,113,11,44,18,126,22,46,26,147,31,200,36,342,50,146],[]],"679":["独剑鞘",[1,0,5,92,9,299,14,68,19,53,23,97,28,25,33,152,37,328,41,283,48,384],[]],"680":["双剑鞘",[1,0,6,92,10,299,15,68,20,53,24,97,28,25,33,152,38,328,42,283,56,384],[]],"681":["坚盾剑怪",[1,0,6,92,10,299,14,68,19,53,24,97,28,25,32,152,37,328,42,225,46,42,50,384],[]],"682":["粉香香",[1,301,11,129,15,114,21,232,27,146,32,116,36,118,6,449],[449]],"683":["芳香精",[1,301,10,129,15,114,21,232,27,146,32,116,37,118,5,449],[449]],"684":["绵绵泡芙",[1,0,6,301,12,114,18,375,27,185,31,116],[]],"685":["胖甜妮",[1,0,6,301,12,114,18,375,27,185,32,116,36,128],[]],"686":["好啦鱿",[1,67,6,0,15,119,20,59,25,173,29,46,33,305,38,178,43,25,47,152,51,292,56,306,61,307,65,106,73,176,11,439],[439]],"687":["乌贼王",[1,67,6,0,15,119,19,59,24,173,29,46,33,305,37,178,42,25,47,152,51,292,55,306,60,314,65,307,69,106,77,176,11,439],[439]],"688":["龟脚脚",[1,101,5,18,10,32,15,92,19,259,23,189,28,24,33,400,37,25,41,154,46,190,51,191,55,219,59,152,64,171,69,160,73,192],[]],"689":["龟足巨铠",[1,101,5,18,9,32,14,92,19,259,23,189,27,24,32,400,37,25,41,154,45,190,50,191,55,233,59,152,64,171,69,160,73,192,85,41],[]],"690":["垃垃藻",[1,0,6,137,10,120,14,32,19,169,24,297,28,5,32,170,42,264,46,37,51,139,65,39,85,75,37,436],[]],"691":["毒藻龙",[1,0,6,137,11,120,15,60,19,32,24,277,29,297,33,169,38,5,43,287,47,35,51,170,61,264,65,37,69,139,74,39,85,57,89,320,56,436],[]],"692":["铁臂枪虾",[1,32,5,231,10,232,15,169,19,297,24,259,29,36,33,170,37,154,42,290,47,198,51,155,65,234,70,39],[]],"693":["钢炮臂虾",[1,32,5,231,10,232,15,169,20,259,24,36,30,154,42,290,46,155,50,198,57,224,63,264,67,39],[]],"694":["伞电蜥",[1,101,5,110,9,77,15,64,20,81,24,82,28,58,33,80,38,94,42,61,46,235,56,86,60,89,51,443],[443]],"695":["光电伞蜥",[1,101,6,110,10,77,15,64,20,81,25,82,29,58,33,80,38,94,43,61,47,235,56,86,61,127,65,89,51,443],[443]],"696":["宝宝暴龙",[1,0,8,263,15,189,19,34,23,277,28,197,33,190,37,191,41,65,46,289,56,98,65,192,85,109,90,57],[]],"697":["怪颚龙",[1,0,8,263,15,319,20,189,24,34,28,197,33,190,38,191,42,65,46,289,56,270,65,98,69,192,85,109,90,57,94,303],[]],"698":["冰雪龙",[1,267,8,263,12,207,17,268,22,7,26,208,35,190,39,191,43,344,48,209,56,272,65,192,69,214,30,443],[443]],"699":["冰雪巨龙",[1,267,8,263,12,207,17,268,22,7,26,208,35,191,40,344,44,209,62,214,67,192,72,272,30,443],[443]],"700":["仙子伊布",[1,0,6,126,10,79,20,58,25,34,30,113,34,114,38,116,50,118,70,12,85,262,85,41],[]],"701":["摔角鹰人",[1,0,6,401,11,132,15,156,19,158,24,217,29,179,33,180,37,198,45,62,65,402,85,247,89,63],[]],"702":["咚咚鼠",[1,340,5,0,15,77,20,81,24,114,28,82,33,80,35,284,42,403,46,235,51,116,56,269,60,86,64,66,69,89,38,443],[443]],"703":["小碎钻",[1,0,5,229,15,232,20,189,30,191,34,116,45,153,55,118,65,192,85,336],[]],"704":["黏黏宝",[1,131,6,0,10,316,14,20,20,232,25,35,35,264,45,104,50,278,70,57,85,320],[]],"705":["黏美儿",[1,131,6,0,11,316,15,20,20,232,25,35,35,264,40,3,49,104,56,278,76,57,85,320],[]],"706":["黏美龙",[1,131,5,0,10,316,14,20,20,232,25,35,30,289,35,264,40,3,45,37,50,104,58,278,78,11,85,57,90,320],[]],"707":["钥圈儿",[1,133,5,0,10,301,24,114,30,116,34,203,39,42,44,128,48,307,85,262],[]],"708":["小木灵",[1,133,5,0,9,404,19,175,23,183,27,184,37,120,41,121,45,380,50,328,55,6,59,329,63,338,76,239,14,447,32,435],[]],"709":["朽木妖",[1,133,6,0,10,404,19,175,24,183,28,184,37,120,42,121,46,328,50,380,55,6,59,329,63,338,76,239,14,447,32,435],[]],"710":["南瓜精",[1,133,6,299,15,2,19,121,24,141,32,6,36,225,11,447],[447]],"711":["南瓜怪人",[1,133,5,299,15,2,19,121,23,141,32,6,36,225,48,329,68,11,85,194,10,447],[447]],"712":["冰宝",[1,33,6,267,12,207,17,268,21,211,25,34,30,275,35,212,39,213,43,65,48,7,56,12],[]],"713":["冰岩怪",[1,33,6,267,12,207,17,268,22,211,26,104,30,34,35,275,40,212,44,213,48,65,53,7,58,221,71,12,85,41],[]],"714":["嗡蝠",[1,131,6,0,10,47,14,135,24,34,28,285,32,289,37,61,42,66,46,30,50,264,65,31,85,320,19,448],[448]],"715":["音波龙",[1,131,6,0,11,47,15,135,24,68,29,34,33,285,37,289,42,61,47,66,51,30,56,264,65,31,85,320,89,330,19,448],[448]],"716":["哲尔尼亚斯",[1,0,10,208,15,114,20,152,30,116,35,380,45,128,50,7,60,118,80,108,85,270,89,161,93,57],[]],"717":["伊裴尔塔尔",[1,47,5,61,10,304,15,204,20,305,24,68,28,147,35,30,40,224,45,405,50,146,55,62,59,329,63,307,68,288,73,31,85,272,89,360,94,63],[]],"718":["基格尔德",[1,228,6,20,10,34,14,94,19,406,23,407,27,65,40,264,45,408,49,105,65,409,80,98,88,168,92,57,56,444],[444]],"719":["蒂安希",[1,0,14,259,18,114,22,232,28,263,33,116,45,128,49,190,63,153,68,410,77,118,85,336],[]],"720":["胡帕",[1,44,6,133,19,46,30,200,34,174,39,329,55,225,75,411,85,146,90,176],[]],"721":["波尔凯尼恩",[1,326,5,32,12,324,17,165,24,35,36,23,42,197,47,26,51,125,55,104,60,154,65,7,69,412,73,28,85,29,90,194],[]],"17201":["皮丘 (Troizépi)",[1,77,15,81,20,82,25,83,33,235,38,85,45,86,49,87,65,89,85,90,8,449,29,443],[449,443]],"20101":["未知图腾 B",[1,257],[]],"20102":["未知图腾 C",[1,257],[]],"20103":["未知图腾 D",[1,257],[]],"20104":["未知图腾 E",[1,257],[]],"20105":["未知图腾 F",[1,257],[]],"20106":["未知图腾 G",[1,257],[]],"20107":["未知图腾 H",[1,257],[]],"20108":["未知图腾 I",[1,257],[]],"20109":["未知图腾 J",[1,257],[]],"20110":["未知图腾 K",[1,257],[]],"20111":["未知图腾 L",[1,257],[]],"20112":["未知图腾 M",[1,257],[]],"20113":["未知图腾 N",[1,257],[]],"20114":["未知图腾 O",[1,257],[]],"20115":["未知图腾 P",[1,257],[]],"20116":["未知图腾 Q",[1,257],[]],"20117":["未知图腾 R",[1,257],[]],"20118":["未知图腾 S",[1,257],[]],"20119":["未知图腾 T",[1,257],[]],"20120":["未知图腾 U",[1,257],[]],"20121":["未知图腾 V",[1,257],[]],"20122":["未知图腾 W",[1,257],[]],"20123":["未知图腾 X",[1,257],[]],"20124":["未知图腾 Y",[1,257],[]],"20125":["未知图腾 Z",[1,257],[]],"20126":["未知图腾 !",[1,257],[]],"20127":["未知图腾 ?",[1,257],[]],"35101":["飘浮泡泡 (太阳的样子)",[1,0,10,19,15,32,19,267,23,38,35,39,55,214,65,28,69,31],[]],"35102":["飘浮泡泡 (雨水的样子)",[1,0,10,19,15,32,20,267,24,38,35,39,55,214,65,28,69,31],[]],"35103":["飘浮泡泡 (雪云的样子)",[1,0,10,19,14,32,19,267,24,38,35,39,55,214,65,28,70,31],[]],"38601":["代欧奇希斯 (攻击形态)",[1,71,7,175,15,111,19,46,23,178,28,174,33,146,51,272,71,352],[]],"38602":["代欧奇希斯 (防御形态)",[1,71,7,175,15,111,20,46,24,178,28,174,33,146,51,272,71,352],[]],"38603":["代欧奇希斯 (速度形态)",[1,71,7,175,15,111,20,46,25,178,29,174,33,146,51,272,71,352],[]],"41201":["结草儿 (砂土蓑衣)",[10,0,15,43,20,257],[]],"41202":["结草儿 (垃圾蓑衣)",[10,0,15,43,20,257],[]],"41301":["结草贵妇 (砂土蓑衣)",[10,0,15,45,20,140,24,43,28,257,33,44,38,2,42,8,47,46,52,232,56,146,60,185,65,49,70,14],[]],"41302":["结草贵妇 (垃圾蓑衣)",[10,0,15,45,20,140,25,43,29,257,34,44,39,2,43,8,47,46,52,232,57,146,61,185,65,49,70,14],[]],"42101":["樱花儿 (晴天形态)",[1,0,6,327,15,140,20,4,30,8,35,7,54,13],[]],"42201":["无壳海兔 (东海)",[1,101,5,32,11,74,16,35,20,188,24,257,29,263,34,104,38,170,42,154,47,278,51,100,55,39],[]],"42301":["海兔兽 (东海)",[1,101,5,32,11,74,16,35,20,188,24,257,29,263,34,104,38,95,42,96,47,170,52,154,56,278,60,100,65,98,70,39],[]],"47901":["洛托姆 (加热形态)",[1,133,5,77,15,81,19,82,23,175,28,80,37,362,41,83,46,235,51,225,55,86,59,237,65,89,85,29,10,447,33,443],[447,443]],"47902":["洛托姆 (清洗形态)",[1,133,5,77,15,81,20,82,24,175,28,80,38,362,42,83,46,235,51,225,56,86,60,237,65,89,70,39,10,447,33,443],[447,443]],"47903":["洛托姆 (结冰形态)",[1,133,6,77,15,81,20,82,25,175,29,80,38,362,43,83,47,235,51,225,56,86,61,237,65,89,70,214,10,447,33,443],[447,443]],"47904":["洛托姆 (旋转形态)",[1,133,6,77,15,81,19,82,24,175,29,80,37,362,42,83,47,235,51,225,56,86,61,30,65,237,69,89,11,447,33,443],[447,443]],"47905":["洛托姆 (切割形态)",[1,133,5,77,15,81,19,82,23,175,28,80,37,362,42,83,47,235,51,225,55,86,60,237,65,89,85,14,10,447,33,443],[447,443]],"48701":["骑拉帝纳 (起源形态)",[1,299,6,362,10,20,15,263,21,121,28,25,32,225,45,264,50,329,56,290,65,338,70,100,85,369,89,57,94,320],[]],"49201":["谢米 (天空形态)",[10,4,30,141,35,6,40,8,45,15,49,128,54,30,70,185,87,13,92,370,100,14,82,449],[449]],"49301":["阿尔宙斯 (火)",[1,157,15,129,20,64,25,58,29,100,33,127,50,272,70,176,90,413],[]],"49302":["阿尔宙斯 (水)",[1,157,15,129,19,64,24,58,29,100,33,127,50,272,70,176,90,414],[]],"49303":["阿尔宙斯 (草)",[1,157,15,129,19,64,23,58,28,100,33,127,50,272,70,176,90,415],[]],"49304":["阿尔宙斯 (电)",[1,157,15,129,20,64,24,58,28,100,33,127,50,272,70,176,90,416],[]],"49305":["阿尔宙斯 (冰)",[1,157,15,129,20,64,25,58,29,100,33,127,50,272,70,176,90,417],[]],"49306":["阿尔宙斯 (格斗)",[1,157,15,129,19,64,24,58,29,100,33,127,50,272,70,176,90,418],[]],"49307":["阿尔宙斯 (毒)",[1,157,15,129,19,64,24,58,29,100,33,127,50,272,70,176,90,419],[]],"49308":["阿尔宙斯 (地面)",[1,157,15,129,19,64,23,58,28,100,33,127,50,272,70,176,90,420],[]],"49309":["阿尔宙斯 (飞行)",[1,157,15,129,20,64,24,58,28,100,33,127,50,272,70,176,90,421],[]],"49310":["阿尔宙斯 (超能力)",[1,157,15,129,20,64,25,58,29,100,33,127,50,272,70,422,90,176],[]],"49311":["阿尔宙斯 (虫)",[1,157,15,129,19,64,24,58,29,100,33,127,50,272,70,176,90,423],[]],"49312":["阿尔宙斯 (岩石)",[1,157,15,129,19,64,23,58,28,100,33,127,50,272,70,176,90,424],[]],"49313":["阿尔宙斯 (幽灵)",[1,157,15,129,20,64,24,58,29,100,34,127,50,272,70,176,90,425],[]],"49314":["阿尔宙斯 (龙)",[1,157,15,129,20,64,24,58,28,100,33,127,50,272,70,176,90,426],[]],"49315":["阿尔宙斯 (恶)",[1,157,15,129,20,64,25,58,29,100,33,127,50,272,70,176,90,427],[]],"49316":["阿尔宙斯 (钢)",[1,157,15,129,19,64,24,58,29,100,33,127,50,272,70,176,90,428],[]],"49317":["阿尔宙斯 (妖精)",[1,157,15,129,19,64,23,58,28,100,33,127,50,272,70,176,90,450],[]],"52101":["高傲雉鸡 (雌性的样子)",[1,47,8,78,15,68,30,337,50,63],[]],"55001":["野蛮鲈鱼 (蓝条纹的样子)",[1,32,5,237,9,232,14,281,19,169,23,35,27,297,32,34,37,170,41,65,45,7,56,40,76,109,85,303],[]],"55501":["达摩狒狒 (达摩模式)",[1,44,12,23,20,122,25,46,29,123,33,237,38,26,44,146,64,28,84,360],[]],"58501":["四季鹿 (夏天的样子)",[1,0,10,79,15,183,20,184,25,120,29,141,33,7,38,145,43,6,50,206,70,12,85,14],[]],"58502":["四季鹿 (秋天的样子)",[1,0,10,79,15,183,19,184,24,120,29,141,33,7,38,145,43,6,50,206,70,12,85,14],[]],"58503":["四季鹿 (冬天的样子)",[1,0,10,79,15,183,19,184,24,120,29,141,33,7,37,145,42,6,50,206,70,12,85,14],[]],"58601":["萌芽鹿 (夏天的样子)",[1,0,10,79,15,64,20,183,25,184,29,120,33,380,38,141,43,7,47,145,51,6,56,15,65,206,85,12],[]],"58602":["萌芽鹿 (秋天的样子)",[1,0,10,79,15,64,19,183,24,184,29,120,33,380,37,141,42,7,47,145,51,6,55,15,65,206,85,12],[]],"58603":["萌芽鹿 (冬天的样子)",[1,0,10,79,15,64,19,183,23,184,28,120,33,380,37,141,41,7,46,145,51,6,55,15,65,206,85,12],[]],"59201":["轻飘飘 (雌性的样子)",[1,131,5,32,9,50,14,175,19,35,23,36,27,121,32,154,37,225,52,39,72,341],[]],"59301":["胖嘟嘟 (雌性的样子)",[1,131,5,32,9,50,14,175,19,35,23,36,27,121,32,154,37,225,52,39,72,341],[]],"64101":["龙卷云 (灵兽形态)",[1,133,5,47,13,177,18,204,23,34,27,68,31,285,36,30,41,65,45,123,50,62,55,237,65,261,69,385,74,224,79,31,85,109],[]],"64201":["雷电云 (灵兽形态)",[1,133,5,77,13,177,18,204,23,34,27,386,31,81,36,82,41,80,45,83,49,235,54,65,59,62,63,269,67,86,72,237,77,261,81,387,85,224,90,89],[]],"64501":["土地云 (灵兽形态)",[1,102,6,103,11,259,15,392,20,189,30,94,35,393,39,190,45,123,50,62,65,95,69,96,73,192,78,261,83,98,87,57],[]],"64601":["暗黑酋雷姆",[1,20,5,263,10,394,15,25,24,264,30,344,50,390,65,212,80,214,85,320,90,57,94,429],[]],"64602":["焰白酋雷姆",[1,20,5,263,9,394,14,25,24,264,32,344,40,127,60,388,65,209,80,214,85,320,90,430],[]],"64801":["美洛耶塔 (舞步形态)",[1,44,5,375,9,78,21,204,30,396,34,174,43,55,50,130,54,115,59,146,64,127,84,161,14,440],[440]],"64901":["盖诺赛克特 (水流卡带)",[1,78,5,92,14,21,19,45,24,201,28,22,32,25,37,55,42,135,46,42,50,148,56,49,73,272,85,90,89,431,91,193],[]],"64902":["盖诺赛克特 (闪电卡带)",[1,78,6,92,14,21,18,45,23,201,28,22,32,25,36,55,41,135,46,42,50,148,56,49,73,272,85,90,89,432,91,193],[]],"64903":["盖诺赛克特 (火焰卡带)",[1,78,6,92,14,21,18,45,22,201,28,22,33,25,37,55,41,135,46,42,51,148,56,49,73,272,85,90,89,433,91,193],[]],"64904":["盖诺赛克特 (冰冻卡带)",[1,78,5,92,14,21,19,45,23,201,28,22,33,25,38,55,42,135,46,42,51,148,56,49,73,272,85,90,90,434,91,193],[]],"66601":["彩粉蝶 (群岛花纹)",[1,0,11,47,15,43,19,45,24,285,29,46,37,114,42,30,47,49,55,31,6,442,33,448],[448]],"66602":["彩粉蝶 (大陆花纹)",[1,0,11,47,16,43,20,45,24,285,29,46,38,114,42,30,47,49,55,31,6,442,34,448],[448]],"66603":["彩粉蝶 (高雅花纹)",[1,0,10,47,15,43,20,45,24,285,28,46,37,114,41,30,46,49,55,31,6,442,33,448],[448]],"66604":["彩粉蝶 (幻彩花纹)",[1,0,10,47,15,43,20,45,24,285,28,46,38,114,42,30,46,49,55,31,6,442,33,448],[448]],"66605":["彩粉蝶 (庭园花纹)",[1,0,10,47,15,43,20,45,25,285,29,46,38,114,43,30,47,49,55,31,6,442,33,448],[448]],"66606":["彩粉蝶 (荒野花纹)",[1,0,11,47,15,43,19,45,24,285,29,46,37,114,42,30,47,49,55,31,6,442,33,448],[448]],"66607":["彩粉蝶 (冰雪花纹)",[1,0,11,47,16,43,20,45,24,285,29,46,38,114,42,30,47,49,55,31,6,442,34,448],[448]],"66608":["彩粉蝶 (热带雨林花纹)",[1,0,10,47,15,43,20,45,24,285,28,46,38,114,42,30,46,49,55,31,6,442,33,448],[448]],"66609":["彩粉蝶 (大海花纹)",[1,0,10,47,15,43,20,45,25,285,29,46,38,114,42,30,46,49,55,31,6,442,33,448],[448]],"66610":["彩粉蝶 (摩登花纹)",[1,0,11,47,15,43,19,45,24,285,28,46,37,114,42,30,46,49,55,31,6,442,32,448],[448]],"66611":["彩粉蝶 (骤雨花纹)",[1,0,11,47,15,43,19,45,24,285,29,46,37,114,42,30,47,49,55,31,6,442,33,448],[448]],"66612":["彩粉蝶 (大洋花纹)",[1,0,11,47,16,43,20,45,24,285,29,46,38,114,42,30,47,49,55,31,6,442,34,448],[448]],"66613":["彩粉蝶 (球球花纹)",[1,0,10,47,15,43,20,45,24,285,28,46,38,114,42,30,46,49,55,31,6,442,33,448],[448]],"66614":["彩粉蝶 (雪国花纹)",[1,0,10,47,15,43,20,45,25,285,29,46,38,114,43,30,47,49,55,31,6,442,33,448],[448]],"66615":["彩粉蝶 (大河花纹)",[1,0,11,47,15,43,19,45,24,285,29,46,37,114,42,30,47,49,55,31,6,442,33,448],[448]],"66616":["彩粉蝶 (沙尘花纹)",[1,0,11,47,16,43,20,45,24,285,29,46,38,114,43,30,48,49,55,31,6,442,34,448],[448]],"66617":["彩粉蝶 (热带草原花纹)",[1,0,10,47,15,43,20,45,24,285,29,46,38,114,42,30,47,49,55,31,6,442,34,448],[448]],"66618":["彩粉蝶 (太阳花纹)",[1,0,10,47,15,43,20,45,24,285,28,46,38,114,42,30,46,49,55,31,6,442,33,448],[448]],"66619":["彩粉蝶 (雪原花纹)",[1,0,10,47,15,43,20,45,25,285,29,46,38,114,43,30,47,49,55,31,6,442,33,448],[448]],"66801":["火炎狮 (雌性的样子)",[1,0,5,19,11,38,16,58,23,165,30,286,35,130,40,26,44,65,48,125,53,127,68,29],[]],"66901":["花蓓蓓 (黄花)",[1,0,5,1,9,301,15,2,20,114,24,4,30,116,36,8,41,118,54,185,74,17],[]],"66902":["花蓓蓓 (橙花)",[1,0,6,1,10,301,15,2,20,114,24,4,30,116,36,8,41,118,54,185,74,17],[]],"66903":["花蓓蓓 (蓝花)",[1,0,6,1,10,301,15,2,20,114,25,4,30,116,36,8,41,118,54,185,74,17],[]],"66904":["花蓓蓓 (白花)",[1,0,6,1,11,301,15,2,19,114,24,4,30,116,36,8,41,118,54,185,74,17],[]],"67001":["花叶蒂 (黄花)",[1,0,5,1,9,301,15,2,20,114,25,4,30,116,36,8,46,118,54,185,74,17],[]],"67002":["花叶蒂 (橙花)",[1,0,6,1,10,301,15,2,20,114,25,4,30,116,36,8,46,118,54,185,74,17],[]],"67003":["花叶蒂 (蓝花)",[1,0,6,1,11,301,15,2,19,114,25,4,30,116,36,8,46,118,54,185,74,17],[]],"67004":["花叶蒂 (白花)",[1,0,5,1,10,301,15,2,19,114,25,4,30,116,36,8,46,118,54,185,74,17],[]],"67101":["花洁夫人 (黄花)",[1,0,6,1,10,301,15,2,20,114,25,4,30,116,36,8,46,118,54,185,74,17],[]],"67102":["花洁夫人 (橙花)",[1,0,6,1,11,301,15,2,19,114,25,4,30,116,36,8,46,118,54,185,74,17],[]],"67103":["花洁夫人 (蓝花)",[1,0,5,1,10,301,15,2,19,114,25,4,30,116,36,8,46,118,54,185,74,17],[]],"67104":["花洁夫人 (白花)",[1,0,5,1,10,301,15,2,19,114,25,4,30,116,36,8,46,118,54,185,74,17],[]],"67601":["多丽米亚 (心形造型)",[1,0,12,38,22,34,35,7,42,147],[]],"67602":["多丽米亚 (星形造型)",[1,0,12,38,22,34,35,7,42,147],[]],"67603":["多丽米亚 (菱形造型)",[1,0,12,38,22,34,35,7,42,147],[]],"67604":["多丽米亚 (淑女造型)",[1,0,12,38,22,34,35,7,42,147],[]],"67605":["多丽米亚 (贵妇造型)",[1,0,12,38,22,34,35,7,42,147],[]],"67606":["多丽米亚 (绅士造型)",[1,0,12,38,22,34,35,7,42,147],[]],"67607":["多丽米亚 (女王造型)",[1,0,12,38,22,34,35,7,42,147],[]],"67608":["多丽米亚 (歌舞伎造型)",[1,0,12,38,22,34,35,7,42,147],[]],"67609":["多丽米亚 (国王造型)",[1,0,12,38,22,34,35,7,42,147],[]],"67801":["超能妙喵 (雌性的样子)",[1,18,3,149,6,113,10,44,18,126,23,46,28,147,32,200,36,342,50,146],[]],"68101":["坚盾剑怪 (刀剑形态)",[1,0,5,92,10,299,15,68,19,53,24,97,29,25,33,152,37,328,42,225,47,42,51,384],[]],"70031":["超级妙蛙花",[1,0,5,1,12,2,17,3,21,4,25,5,39,6,44,15,49,7,53,16,57,8,62,9,67,10,71,11,85,12,90,17,95,13,99,14,30,445,35,437],[437]],"70061":["超级喷火龙X",[1,18,5,19,12,20,17,21,22,22,26,23,30,24,35,165,40,25,44,26,48,289,60,30,65,27,69,288,73,31,78,28,85,167,89,57,94,29],[]],"70062":["超级喷火龙Y",[1,18,6,19,12,20,16,21,21,23,26,24,30,25,34,26,50,30,65,27,69,31,73,28,85,29],[]],"70091":["超级水箭龟",[0,42,5,0,10,32,14,33,19,34,24,35,28,36,32,37,37,38,56,39,76,41],[]],"70151":["超级大针蜂",[0,52,4,50,8,51,13,43,18,53,26,54,30,55,35,56,40,16,55,57],[]],"70181":["超级大比鸟",[1,0,9,47,15,58,22,60,29,61,45,62,62,30,66,31],[]],"70651":["超级胡地",[1,44,5,46,15,173,20,175,30,174,35,146,55,176],[]],"70801":["超级呆壳兽",[1,0,6,32,12,44,16,169,20,46,25,36,30,38,34,200,38,174,43,155,48,146,56,39,76,176],[]],"70941":["超级耿鬼",[1,222,5,223,23,119,27,227,37,3,41,5,50,121,55,175,59,147,63,224,65,226,68,10,73,139,77,225,9,447,14,439,19,446,32,435,45,436],[]],"71001":["南瓜精 (小尺寸)",[1,133,5,299,15,2,19,121,23,141,32,6,37,225,10,447],[447]],"71002":["南瓜精 (大尺寸)",[1,133,5,299,14,2,19,121,23,141,32,6,37,225,9,447],[447]],"71003":["南瓜精 (特大尺寸)",[1,133,6,299,14,2,19,121,24,141,32,6,36,225,10,447],[447]],"71101":["南瓜怪人 (小尺寸)",[1,133,5,299,14,2,19,121,23,141,32,6,37,225,48,329,68,11,85,194,9,447],[447]],"71102":["南瓜怪人 (大尺寸)",[1,133,6,299,14,2,20,141,32,6,36,225,48,329,68,11,85,194,10,447],[447]],"71103":["南瓜怪人 (特大尺寸)",[1,133,6,299,14,2,20,141,32,6,36,225,48,329,68,11,85,194,10,447],[447]],"71151":["超级袋兽",[1,110,6,249,8,149,12,34,16,197,24,38,29,147,34,255,38,65,44,166,49,104,54,7,65,57,85,262,85,246,90,41],[]],"71271":["超级凯罗斯",[1,231,12,157,16,92,21,43,25,179,29,132,34,205,39,56,43,181,47,69,52,180,64,109,84,106,88,136],[]],"71301":["超级暴鲤龙",[4,274,9,275,13,276,17,188,22,0,27,34,31,170,35,65,40,232,45,277,49,37,54,198,59,272,72,57,85,109],[]],"71421":["超级化石翼龙",[1,263,6,34,11,282,15,275,19,165,29,132,33,259,37,189,42,190,47,191,51,65,55,283,60,7,65,62,69,272,73,270,78,192,85,63,24,448],[448]],"71501":["超级超梦X",[1,44,6,58,15,263,19,292,36,290,41,310,48,146,68,291,85,161,90,176,11,447],[447]],"71502":["超级超梦Y",[1,44,5,58,15,263,19,292,23,46,30,200,35,174,40,290,48,146,68,291,88,176,10,447],[447]],"71811":["超级电龙",[1,0,6,77,15,85,20,81,24,82,28,83,33,7,38,80,46,20,51,235,56,153,60,210,64,269,69,86,73,116,77,264,82,89,87,90,10,443,42,447],[443,447]],"72001":["解放胡帕",[1,44,6,133,19,46,30,200,35,174,40,329,50,224,65,452,75,411,85,146,89,176],[]],"72081":["超级大钢蛇",[1,228,6,0,10,229,15,189,20,20,24,101,28,97,33,94,38,190,42,95,46,191,51,283,56,70,60,73,64,65,69,98,74,88,78,192,85,12],[]],"72121":["超级巨钳螳螂",[1,265,6,78,11,92,15,250,19,53,24,21,29,132,33,142,37,43,42,205,47,312,51,55,55,144,60,266,65,283,69,152],[]],"72141":["超级赫拉克罗斯",[1,0,5,313,10,152,15,141,19,52,23,92,28,142,33,68,37,156,41,43,46,260,51,143,55,179,59,144,64,7,69,314,73,109,80,108,85,161],[]],"72291":["超级黑鲁加",[1,19,8,223,15,119,19,304,23,23,28,315,33,286,37,224,45,125,65,27,70,28,85,29],[]],"72481":["超级班基拉斯",[1,0,5,229,10,119,15,34,19,260,23,101,28,103,33,102,37,94,42,178,47,190,51,95,55,65,60,191,65,96,69,307,73,272,78,270,83,98,87,192,91,109],[]],"72541":["超级蜥蜴王",[1,110,6,327,11,138,15,4,20,53,25,54,29,186,33,8,38,73,43,185,47,182,51,92,56,264,61,56,65,14,83,320],[]],"72571":["超级火焰鸡",[1,18,5,19,10,22,15,79,19,67,23,158,28,68,33,25,37,122,41,26,46,179,50,198,54,244,59,166,64,310,68,28,85,29,90,167,95,136,99,161],[]],"72601":["超级巨沼怪",[1,0,5,32,9,321,14,101,19,229,23,103,27,169,32,297,37,94,45,190,50,96,55,170,59,7,63,171,68,105,73,261,77,98,41,448],[448]],"72821":["超级沙奈朵",[1,113,6,44,15,114,19,4,24,46,31,116,42,146,49,118,65,226,69,176,11,439],[439]],"73021":["超级勾魂眼",[1,18,5,133,12,149,15,299,19,217,23,119,28,305,33,121,37,175,41,24,46,178,51,306,55,314,59,328,64,153,69,145,73,225,77,329,82,307,87,338,10,447],[447]],"73031":["超级大嘴娃",[1,133,5,301,12,34,17,114,22,231,26,147,30,65,35,42,40,283,48,128],[]],"73061":["超级波士可多拉",[1,0,6,101,10,21,14,189,19,38,24,190,28,283,32,191,40,7,60,88,65,192,72,196,85,12],[]],"73081":["超级恰雷姆",[1,44,6,110,11,156,15,158,20,257,25,46,30,145,39,166,59,339,79,247],[]],"73101":["超级雷电兽",[1,0,13,84,18,81,22,80,26,83,31,34,36,235,40,269,56,89,5,443],[443]],"73191":["超级巨牙鲨",[1,281,5,162,10,134,15,35,19,188,23,54,28,275,33,25,37,224,41,170,46,65,51,171,55,7,65,39,85,41],[]],"73231":["超级喷火驼",[0,190,5,0,9,19,13,94,18,93,23,23,27,122,31,271,36,100,41,7,45,26,49,125,65,28,85,12,89,29,94,296],[]],"73341":["超级七夕青鸟",[1,67,6,133,11,113,15,52,19,204,24,58,29,68,33,20,42,245,47,266,51,130,55,7,60,118,65,62,69,264,74,31,85,57,89,136,93,320,98,63,37,440],[440]],"73541":["超级诅咒娃娃",[1,133,7,175,21,299,30,225,34,328,39,178,44,147,53,329,65,338,16,435],[]],"73591":["超级阿勃梭鲁",[1,78,10,178,25,25,30,152,35,314,40,292,45,307,65,176],[]],"73621":["超级冰鬼护",[1,133,5,267,10,38,15,211,23,344,30,212,35,213,40,209,44,34,55,65,68,214],[]],"73731":["超级暴飞龙",[0,62,4,162,8,19,13,34,18,20,22,277,26,38,31,65,36,289,40,145,55,26,75,57,85,12],[]],"73761":["超级巨金怪",[1,44,6,0,10,145,14,21,19,97,24,42,28,53,32,7,37,283,45,293,52,117,65,261,82,272,87,176],[]],"73801":["超级拉帝亚斯",[1,111,5,173,15,319,20,44,25,20,30,174,35,346,45,264,65,57,85,176,90,320],[]],"73811":["超级拉帝欧斯",[1,111,5,173,15,319,20,44,25,20,30,200,35,174,40,347,45,264,65,176,85,320],[]],"73821":["原始盖欧卡",[1,263,5,35,9,104,14,37,27,278,36,209,56,348,76,12,90,341],[]],"73831":["原始固拉多",[1,103,6,263,10,271,15,100,20,25,40,98,60,261,72,28,85,13,89,349,93,296],[]],"73841":["超级烈空坐",[1,60,6,263,10,30,14,65,19,277,24,289,28,168,36,264,45,127,63,62,72,31,85,350,90,57,94,320,98,272],[]],"74281":["超级长耳兔",[1,110,15,64,20,79,30,245,35,255,40,254,48,198,65,206,85,246,90,247],[]],"74451":["超级烈咬陆鲨",[1,102,6,0,10,276,14,20,19,277,24,94,28,34,32,95,37,287,41,65,45,25,50,289,55,96,62,182,66,98,72,7,82,288,86,57],[]],"74481":["超级路卡利欧",[1,78,8,21,15,353,19,156,23,158,30,179,35,42,39,242,48,117,53,264,58,166,62,168,66,290,71,88,85,360,89,161],[]],"74601":["超级暴雪王",[1,267,5,327,15,183,20,184,25,4,29,211,33,252,38,8,42,141,46,212,51,6,56,213,60,214,70,239,85,14],[]],"74751":["超级艾路雷朵",[1,113,6,44,16,114,20,150,25,92,30,46,34,166,38,156,43,158,48,4,50,186,52,68,56,240,61,25,65,226,66,116,70,179,74,145,79,161,11,439],[439]],"75311":["超级差不多娃娃",[1,110,5,113,15,257,20,112,25,114,29,145,33,337,38,255,43,7,47,116,51,127,56,118,85,262],[]],"77191":["超级蒂安希",[1,0,14,259,19,114,23,232,28,263,33,116,45,128,49,190,63,153,68,410,77,118,85,336],[]],"90025":["皮卡丘",[8,78,12,79,17,80,22,84,26,58,30,73,35,269,40,86,56,88,65,89,4,443],[443]],"90125":["圣诞皮卡丘",[1,77,5,267,14,78,19,80,23,207,27,84,32,208,37,269,41,86,45,209,60,88,65,89,69,214,9,443],[]],"90225":["插画家皮卡丘",[9,78,13,79,17,80,22,84,27,58,31,73,35,269,40,86,56,88,65,89,4,443],[443]]}};
// Generated skills101
;globalThis.PCP.skillBook101={"changes":{"66":["superpower"],"67":["superpower"],"114":[],"131":[],"171":["confuse-ray","supersonic"],"234":["confuse-ray"],"287":["take-down"],"465":[],"683":[],"71002":[],"73081":["high-jump-kick"]},"rows":{"3":[[[13],[]],[[13],[]],[[13],[]],[[13],[]]],"4":[[[24],[]],[[24],[]],[[24],[]],[[24],[]]],"5":[[[24],[]],[[24],[]],[[24],[]],[[24],[]]],"6":[[[24],[]],[[24],[]],[[24],[]],[[24],[]]],"12":[[[],[]],[[],[]],[[],[43]],[[],[]]],"23":[[[76],[]],[[76],[]],[[76],[]],[[76],[]]],"24":[[[76],[]],[[76],[]],[[76],[]],[[76],[]]],"25":[[[83],[]],[[83],[]],[[83],[]],[[83],[]]],"27":[[[24],[]],[[24],[]],[[24],[]],[[24],[]]],"28":[[[24],[]],[[24],[]],[[24],[]],[[24],[]]],"29":[[[24],[]],[[24],[]],[[24],[]],[[24],[]]],"30":[[[24],[]],[[24],[]],[[24],[]],[[24],[]]],"31":[[[24],[]],[[24],[101]],[[24],[]],[[24],[]]],"32":[[[52],[]],[[52],[]],[[52],[]],[[52],[]]],"33":[[[52],[]],[[52],[]],[[52],[]],[[52],[]]],"34":[[[52],[]],[[52],[101]],[[52],[]],[[52],[]]],"35":[[[112],[]],[[112],[]],[[112],[]],[[112],[]]],"36":[[[112],[]],[[112],[]],[[112],[]],[[112],[]]],"43":[[[131],[]],[[131],[]],[[131],[]],[[131],[]]],"44":[[[131],[]],[[131],[]],[[131],[]],[[131],[]]],"45":[[[131],[]],[[131],[]],[[131],[]],[[131],[]]],"46":[[[131,24],[]],[[131,24],[]],[[131,24],[]],[[131,24],[]]],"47":[[[131,24],[]],[[131,24],[]],[[131,24],[]],[[131,24],[]]],"48":[[[],[]],[[],[5]],[[],[]],[[],[]]],"50":[[[24],[]],[[24],[]],[[24],[]],[[24],[]]],"51":[[[24],[101]],[[24],[101]],[[24],[]],[[24],[]]],"52":[[[149,150,151,24],[]],[[149,150,151,24],[]],[[149,150,151,24],[]],[[149,150,151,24],[]]],"53":[[[149,150,151],[]],[[149,150,151],[]],[[149,150,151],[]],[[149,150,151],[]]],"54":[[[24],[]],[[24],[]],[[24],[]],[[24],[]]],"55":[[[24],[]],[[24],[]],[[24],[]],[[24],[]]],"56":[[[157],[]],[[157],[]],[[157],[]],[[157],[]]],"57":[[[162,157],[]],[[162,157],[]],[[162,157],[]],[[162,157],[]]],"60":[[[112],[]],[[112],[]],[[112],[]],[[112],[]]],"61":[[[112],[]],[[112],[]],[[112],[]],[[112],[]]],"62":[[[112],[]],[[112],[]],[[112],[]],[[112],[]]],"64":[[[173],[]],[[173],[]],[[173],[]],[[173],[]]],"65":[[[173],[]],[[173],[]],[[173],[]],[[173],[]]],"66":[[[177,157],[]],[[177,157],[]],[[177,157],[]],[[177,157],[]]],"67":[[[177,157],[]],[[177,157],[]],[[177,157],[]],[[177,157],[]]],"68":[[[177,157],[]],[[177,157],[]],[[177,157],[]],[[177,157],[]]],"69":[[[141],[]],[[141],[]],[[141],[]],[[141],[]]],"70":[[[141],[]],[[141],[]],[[141],[]],[[141],[]]],"71":[[[141],[]],[[141],[]],[[141],[]],[[141],[]]],"72":[[[187],[]],[[187],[]],[[187,71],[]],[[187],[]]],"73":[[[187],[]],[[187],[]],[[187,71],[]],[[187],[]]],"74":[[[191,193,194],[]],[[191,193,194],[]],[[191,193,194],[]],[[191,193,194],[]]],"75":[[[191,193,194],[]],[[191,193,194],[]],[[191,193,194],[]],[[191,193,194],[]]],"76":[[[191,193,194],[]],[[191,193,194],[]],[[191,193,194],[]],[[191,193,194],[]]],"78":[[[52],[]],[[52],[]],[[52],[]],[[52],[]]],"81":[[[97],[]],[[97],[]],[[97],[]],[[97],[]]],"82":[[[97],[]],[[97],[]],[[97],[]],[[97],[]]],"83":[[[150],[]],[[150],[]],[[150],[]],[[150],[]]],"84":[[[52],[]],[[52],[]],[[52],[]],[[52],[]]],"85":[[[52],[]],[[52],[]],[[52],[]],[[52],[]]],"87":[[[212],[]],[[212],[]],[[212],[]],[[212],[]]],"88":[[[76],[]],[[76],[]],[[76],[]],[[76],[]]],"89":[[[76],[]],[[76],[]],[[76],[]],[[76],[]]],"91":[[[],[]],[[],[]],[[],[212]],[[],[]]],"92":[[[226],[147]],[[226],[]],[[226],[147]],[[226],[]]],"93":[[[226],[]],[[226],[]],[[226],[147]],[[226],[]]],"94":[[[226],[]],[[226],[224]],[[226],[147]],[[226],[]]],"95":[[[228,191],[]],[[228,191],[]],[[228,191],[]],[[228,191],[]]],"96":[[[226,230],[]],[[226,230],[]],[[226,230],[]],[[226,230],[]]],"97":[[[226,230],[]],[[226,230],[]],[[226,230],[]],[[226,230],[]]],"100":[[[80,193,194],[]],[[80,193,194],[]],[[80,193,194],[]],[[80,193,194],[]]],"101":[[[80,193,194],[]],[[80,193,194],[]],[[80,193,194],[]],[[80,193,194],[]]],"102":[[[131],[236]],[[131],[]],[[131],[236,141]],[[131],[]]],"103":[[[131],[]],[[131],[]],[[131],[236,197,141,238]],[[131],[]]],"104":[[[242],[]],[[242],[]],[[242],[]],[[242],[]]],"106":[[[149,156],[]],[[149,156],[]],[[149,156],[]],[[149,156],[]]],"107":[[[149,249,179,256],[]],[[149,249,179,256],[]],[[149,249,179,256],[]],[[149,249,179,256],[]]],"109":[[[193,76,194],[]],[[193,76,194],[]],[[193,76,194],[]],[[193,76,194],[]]],"110":[[[193,76,194],[]],[[193,76,194],[]],[[193,76,194],[]],[[193,76,194],[]]],"111":[[[52,191],[]],[[52,191],[]],[[52,191],[]],[[52,191],[]]],"112":[[[52,191],[]],[[52,191],[]],[[52,191],[]],[[52,191],[]]],"113":[[[262],[126]],[[262],[126]],[[262],[126]],[[262],[126]]],"114":[[[131],[]],[[131],[]],[[131],[]],[[131],[]]],"115":[[[249,149,262],[]],[[249,149,262],[]],[[249,149,262],[]],[[249,149,262],[]]],"118":[[[232],[]],[[232],[]],[[232],[]],[[232],[]]],"119":[[[232],[]],[[232],[]],[[232],[]],[[232],[]]],"120":[[[],[]],[[],[]],[[],[33]],[[],[]]],"121":[[[],[]],[[],[]],[[],[33]],[[],[]]],"122":[[[112],[]],[[112],[]],[[112],[]],[[112],[]]],"125":[[[83],[]],[[83],[]],[[83],[]],[[83],[]]],"128":[[[270],[]],[[270],[]],[[270],[]],[[270],[]]],"129":[[[232],[]],[[232],[]],[[232],[]],[[232],[]]],"130":[[[232,109],[272]],[[232,272,109],[]],[[232,109],[272]],[[232,109],[272]]],"131":[[[],[]],[[],[]],[[],[212]],[[],[]]],"133":[[[262],[]],[[262],[]],[[262],[]],[[262],[]]],"134":[[[262],[]],[[262],[]],[[262],[12,41]],[[262],[]]],"135":[[[262],[]],[[262],[]],[[262],[]],[[262],[]]],"136":[[[262],[]],[[262],[]],[[262],[]],[[262],[]]],"138":[[[228],[]],[[228],[]],[[228],[]],[[228],[]]],"139":[[[228,220],[]],[[228,220],[]],[[228,220],[]],[[228,220],[]]],"140":[[[131,191],[]],[[131,191],[]],[[131,191],[]],[[131,191],[]]],"141":[[[131,191],[]],[[131,191],[]],[[131,191],[]],[[131,191],[]]],"142":[[[191,7,270],[]],[[191,7,272,270],[]],[[191,7,270],[]],[[191,7,270],[]]],"143":[[[232,284,270,262,76],[]],[[232,284,270,262,76],[]],[[232,284,270,262,76],[]],[[232,284,270,262,76],[]]],"144":[[[],[]],[[],[]],[[],[212]],[[],[]]],"147":[[[287],[272]],[[287],[272]],[[287],[]],[[287],[]]],"148":[[[287],[272]],[[287],[272]],[[287],[]],[[287],[]]],"149":[[[287,272],[]],[[287,272],[]],[[287],[272]],[[287],[272]]],"152":[[[4,141],[]],[[4,141],[]],[[4,141],[]],[[4,141],[]]],"153":[[[4,141],[]],[[4,141],[]],[[4,141],[]],[[4,141],[]]],"154":[[[4,141,13],[]],[[4,141,13],[]],[[4,141,13],[]],[[4,141,13],[]]],"158":[[[232],[]],[[232],[]],[[232],[]],[[232],[]]],"159":[[[232],[]],[[232],[]],[[232],[]],[[232],[]]],"160":[[[232],[]],[[232],[]],[[232],[]],[[232],[]]],"161":[[[24],[]],[[24],[]],[[24],[]],[[24],[]]],"162":[[[24],[]],[[24],[]],[[24],[]],[[24],[]]],"163":[[[226,230],[]],[[226,230],[]],[[226,230],[]],[[226,230],[]]],"164":[[[226,230],[]],[[226,230],[]],[[226,230],[]],[[226,230],[]]],"166":[[[],[]],[[],[]],[[],[12]],[[],[]]],"167":[[[187,24],[]],[[187,24],[]],[[187,24],[]],[[187,24],[]]],"168":[[[187,24],[]],[[187,24],[]],[[187,24],[]],[[187,24],[]]],"175":[[[262],[]],[[262],[]],[[262],[]],[[262],[]]],"176":[[[262],[]],[[262],[]],[[12,262],[]],[[262],[]]],"179":[[[80],[]],[[80],[]],[[80],[]],[[80],[]]],"180":[[[80],[]],[[80],[]],[[80],[]],[[80],[]]],"181":[[[80],[]],[[80],[]],[[80],[]],[[80],[]]],"182":[[[131],[]],[[131],[]],[[131],[]],[[131],[]]],"185":[[[191],[]],[[191],[]],[[191],[]],[[191],[]]],"186":[[[112],[]],[[112],[127]],[[112],[]],[[112],[]]],"190":[[[24,262],[]],[[24,262],[]],[[24,262],[]],[[24,262],[]]],"191":[[[131,141],[]],[[131,141],[]],[[131,141],[]],[[131,141],[]]],"192":[[[131],[]],[[131],[]],[[131],[]],[[131],[]]],"193":[[[],[237]],[[237],[202]],[[],[237]],[[],[237]]],"196":[[[262],[]],[[262],[]],[[262],[]],[[262],[]]],"197":[[[262],[]],[[262],[]],[[262],[]],[[262],[]]],"198":[[[],[133]],[[],[175]],[[],[133]],[[],[]]],"203":[[[308],[]],[[308],[]],[[308],[]],[[308],[]]],"204":[[[193,194],[]],[[193,194],[]],[[193,194],[]],[[193,194],[]]],"205":[[[194,193],[]],[[194,193],[]],[[194,193],[]],[[194,193],[]]],"208":[[[228,191],[]],[[228,191],[]],[[228,191],[]],[[228,191],[]]],"209":[[[262],[]],[[262],[]],[[262],[]],[[262],[]]],"210":[[[262],[]],[[262],[]],[[262],[]],[[262],[]]],"213":[[[71,191],[]],[[71,191],[]],[[71,191],[]],[[71,191],[]]],"214":[[[52],[]],[[52],[]],[[52],[]],[[52],[]]],"215":[[[24,212],[]],[[24,212],[]],[[24,212],[]],[[24,212],[]]],"216":[[[284],[]],[[284],[]],[[284],[]],[[284],[]]],"217":[[[284],[]],[[284],[]],[[284],[]],[[284],[]]],"220":[[[232],[]],[[232],[101]],[[232],[]],[[232],[]]],"221":[[[232,52],[]],[[232,52],[101]],[[232,52],[]],[[232,52],[]]],"222":[[[220,232,191],[]],[[220,232,191],[]],[[220,232,191],[]],[[220,232,191],[]]],"224":[[[317],[187]],[[317],[272]],[[317],[187]],[[317],[]]],"225":[[[212],[]],[[212],[]],[[212],[]],[[212],[]]],"226":[[[38],[]],[[],[]],[[38,7],[]],[[],[]]],"230":[[[287],[]],[[287],[]],[[287],[]],[[287],[]]],"231":[[[232,262],[]],[[232,262],[]],[[232,262],[]],[[232,262],[]]],"232":[[[52,232,270,262],[]],[[52,232,270,262],[]],[[52,232,270,262],[]],[[52,232,270,262],[]]],"236":[[[149],[]],[[149],[]],[[149],[]],[[149],[]]],"237":[[[149,156],[]],[[149,156],[]],[[149,156],[]],[[149,156],[]]],"239":[[[83],[]],[[83],[]],[[83],[]],[[83],[]]],"242":[[[262],[126]],[[262],[126]],[[262],[126]],[[262],[126]]],"246":[[[191],[]],[[191],[101]],[[191],[]],[[191],[]]],"247":[[[191],[]],[[191],[101]],[[191],[]],[[191],[]]],"248":[[[191],[]],[[191],[101]],[[191],[]],[[191],[]]],"249":[[[],[]],[[58],[]],[[],[]],[[],[]]],"250":[[[58],[]],[[58],[]],[[58],[]],[[58],[]]],"263":[[[232],[]],[[232],[]],[[232],[]],[[232],[]]],"264":[[[25,232],[]],[[25,232],[]],[[25,232],[]],[[25,232],[]]],"267":[[[131],[]],[[131],[]],[[131],[]],[[131],[]]],"270":[[[131],[]],[[131],[]],[[131],[]],[[131],[]]],"271":[[[131,149,24],[]],[[131,149,24],[]],[[131,149,24],[]],[[131,149,24],[]]],"272":[[[131,149,24],[]],[[131,149,24],[]],[[131,149,24],[]],[[131,149,24],[]]],"273":[[[131,141,194],[]],[[131,141,194],[]],[[131,141,194],[]],[[131,141,194],[]]],"274":[[[149,315,2,141,194],[]],[[149,315,2,141,194],[61]],[[149,315,2,141,194],[]],[[149,315,2,141,194],[]]],"275":[[[149,315,2,141,194],[]],[[149,315,2,141,194],[]],[[149,315,2,141,194],[]],[[149,315,2,141,194],[]]],"280":[[[226],[]],[[226],[]],[[226],[]],[[226],[]]],"281":[[[226],[]],[[226],[]],[[226],[]],[[226],[]]],"282":[[[226],[]],[[226],[]],[[226],[]],[[226],[]]],"284":[[[],[]],[[],[]],[[],[204]],[[],[]]],"285":[[[131],[]],[[131],[]],[[131],[141]],[[131],[]]],"286":[[[131,256],[]],[[131,256],[]],[[131,256],[]],[[131,256],[]]],"287":[[[232],[]],[[232],[]],[[232],[]],[[232],[]]],"288":[[[232,256],[]],[[232,256],[]],[[232,256],[]],[[232,256],[]]],"289":[[[24,232,256],[]],[[24,232,256],[]],[[24,232,256],[]],[[24,232,256],[]]],"291":[[[24],[]],[[24],[]],[[24],[]],[[24],[]]],"292":[[[24],[]],[[24],[101]],[[24],[]],[[24],[]]],"293":[[[230],[]],[[230],[]],[[230],[]],[[230],[]]],"294":[[[230],[]],[[230],[]],[[230],[]],[[230],[]]],"295":[[[272,230],[]],[[272,230],[]],[[272,230],[]],[[272,230],[]]],"296":[[[313,149,157,256],[]],[[313,149,157,256],[]],[[313,149,157,256],[]],[[313,149,157,256],[]]],"297":[[[313,149,157,256],[]],[[313,149,157,256],[]],[[313,149,157,256],[]],[[313,149,157,256],[]]],"300":[[[149,24],[]],[[149,24],[]],[[149,24],[]],[[149,24],[]]],"301":[[[149,24],[]],[[149,24],[]],[[149,24],[]],[[149,24],[]]],"302":[[[133,149,24],[]],[[133,149,24],[]],[[133,149,24],[]],[[133,149,24],[]]],"304":[[[196],[]],[[196],[]],[[196],[]],[[196],[]]],"305":[[[191,196],[]],[[191,196],[]],[[191,196],[]],[[191,196],[]]],"306":[[[191,196],[]],[[191,196],[]],[[191,196],[]],[[191,196],[]]],"309":[[[83],[]],[[83],[]],[[83],[]],[[83],[]]],"310":[[[83],[]],[[83],[]],[[83],[]],[[83],[]]],"311":[[[80,262],[]],[[80,262],[]],[[80,262],[]],[[80,262],[]]],"312":[[[80,262],[]],[[80,262],[]],[[80,262],[]],[[80,262],[]]],"315":[[[131,140],[]],[[131,140],[]],[[131,140],[]],[[131,140],[]]],"316":[[[76],[]],[[76],[]],[[76],[]],[[76],[]]],"317":[[[76],[]],[[76],[]],[[76],[]],[[76],[]]],"323":[[[],[]],[[],[]],[[7,12],[]],[[],[]]],"325":[[[284],[]],[[284],[]],[[284],[]],[[284],[]]],"326":[[[284],[]],[[284],[]],[[284],[]],[[284],[]]],"327":[[[232],[]],[[232],[]],[[232],[]],[[232],[]]],"328":[[[],[101]],[[101],[272]],[[],[]],[[],[]]],"329":[[[272,237],[]],[[272,237],[]],[[237],[272]],[[237],[272]]],"330":[[[237],[272]],[[272,237],[]],[[237],[272]],[[237],[272]]],"331":[[[141],[]],[[141],[]],[[141],[]],[[141],[]]],"332":[[[141],[]],[[141],[]],[[141],[]],[[141],[]]],"334":[[[],[52,130,7]],[[130],[52]],[[52],[245,130,7]],[[],[52,130]]],"336":[[[71,76],[]],[[71,76],[]],[[71,76],[]],[[71,76],[]]],"337":[[[194],[]],[[194],[]],[[194],[]],[[194],[]]],"338":[[[191,194],[]],[[191,194],[]],[[191,194],[]],[[191,194],[]]],"339":[[[284],[]],[[284],[]],[[284],[]],[[284],[]]],"340":[[[284],[]],[[284],[]],[[284],[]],[[284],[]]],"342":[[[],[58]],[[],[58]],[[],[]],[[],[]]],"343":[[[193,194],[]],[[193,194],[]],[[193,194],[]],[[193,194],[]]],"344":[[[193,194],[]],[[193,194],[272]],[[193,194],[]],[[193,194],[]]],"346":[[[191],[]],[[191],[]],[[191],[141]],[[191],[]]],"348":[[[191],[]],[[191],[]],[[191],[]],[[191],[]]],"349":[[[232],[]],[[232],[]],[[232],[]],[[232],[]]],"350":[[[71,232],[]],[[71,232],[]],[[71,232],[]],[[71,232],[]]],"352":[[[24,230],[]],[[24,230],[]],[[24,230],[]],[[24,230],[]]],"353":[[[133],[]],[[133],[]],[[133],[]],[[133],[]]],"354":[[[133],[]],[[133],[]],[[133],[]],[[133],[]]],"355":[[[133],[]],[[133],[]],[[133],[]],[[133],[]]],"356":[[[133],[]],[[133],[]],[[133],[]],[[133],[]]],"358":[[[230,262],[]],[[230,262],[]],[[230,262],[]],[[230,262],[]]],"361":[[[212],[]],[[212],[]],[[212],[]],[[212],[]]],"362":[[[212],[]],[[212],[]],[[212],[]],[[212],[]]],"363":[[[284],[]],[[284],[]],[[284],[]],[[284],[]]],"364":[[[284],[]],[[284],[]],[[284],[]],[[284],[]]],"365":[[[284],[]],[[284],[]],[[284],[212]],[[284],[]]],"366":[[[274],[]],[[274],[]],[[274],[]],[[274],[]]],"367":[[[274],[]],[[274],[]],[[274],[]],[[274],[]]],"368":[[[274],[]],[[274],[]],[[274],[]],[[274],[]]],"369":[[[191,232],[]],[[191,232],[]],[[191,232],[]],[[191,232],[]]],"370":[[[232],[]],[[232],[]],[[232],[]],[[232],[]]],"377":[[[191,194],[]],[[191,194],[272]],[[191,194],[]],[[191,194],[]]],"378":[[[194],[197]],[[272,194],[]],[[194],[197]],[[194],[]]],"379":[[[196,194],[]],[[196,194],[272]],[[196,194],[197]],[[196,194],[]]],"382":[[[341],[]],[[341],[]],[[341],[]],[[341],[]]],"384":[[[127,272],[]],[[127,272],[]],[[272],[168]],[[272],[]]],"385":[[[262],[]],[[262],[]],[[262],[]],[[262],[]]],"387":[[[141],[]],[[141],[]],[[141],[]],[[141],[]]],"388":[[[141],[]],[[141],[]],[[141],[]],[[141],[]]],"389":[[[141],[]],[[141],[]],[[141],[]],[[141],[]]],"390":[[[24],[]],[[24],[]],[[24],[]],[[24],[]]],"391":[[[248,24],[]],[[248,24],[]],[[248,24],[]],[[248,24],[]]],"392":[[[248,24,354],[]],[[248,24,354],[]],[[248,24,354],[]],[[248,24,354],[]]],"393":[[[52],[]],[[52],[]],[[52],[]],[[52],[]]],"394":[[[52],[]],[[52],[]],[[52],[]],[[52],[]]],"395":[[[52],[]],[[],[]],[[52],[]],[[],[]]],"399":[[[356],[]],[[356],[]],[[356],[]],[[356],[]]],"406":[[[131],[]],[[131],[]],[[131],[]],[[131],[]]],"407":[[[131,140],[]],[[131,140],[]],[[131,140],[]],[[131,140],[]]],"408":[[[191],[]],[[191],[]],[[191],[]],[[191],[]]],"409":[[[191],[]],[[191],[]],[[191],[]],[[191],[]]],"410":[[[191],[]],[[191],[]],[[191],[]],[[191],[]]],"411":[[[191,196],[]],[[191,196],[]],[[191,196],[]],[[191,196],[]]],"413":[[[232],[]],[[232],[]],[[232],[]],[[232],[]]],"414":[[[],[]],[[],[257]],[[],[]],[[],[]]],"416":[[[24],[]],[[24],[]],[[24],[]],[[24],[]]],"417":[[[262],[]],[[262],[]],[[262],[]],[[262],[]]],"418":[[[],[]],[[],[58]],[[],[]],[[],[]]],"419":[[[],[]],[[],[58]],[[],[]],[[],[]]],"420":[[[4],[]],[[4],[]],[[4],[]],[[4],[]]],"421":[[[4],[]],[[4],[]],[[4],[]],[[4],[]]],"424":[[[24,262],[]],[[24,262],[]],[[24,262],[]],[[24,262],[]]],"425":[[[193,194],[]],[[193,194],[]],[[193,194],[]],[[193,194],[]]],"426":[[[193,194],[]],[[193,194],[]],[[193,194],[]],[[193,194],[]]],"430":[[[],[133]],[[],[175]],[[],[]],[[],[]]],"431":[[[149,24],[]],[[149,24],[]],[[149,24],[]],[[149,24],[]]],"432":[[[149,24],[]],[[149,24],[]],[[149,24],[]],[[149,24],[]]],"433":[[[262],[]],[[262],[]],[[262],[]],[[262],[]]],"434":[[[24,76,194],[]],[[24,76,194],[]],[[24,76,194],[]],[[24,76,194],[]]],"435":[[[24,76,194],[]],[[24,76,194],[]],[[24,76,194],[]],[[24,76,194],[]]],"437":[[[196],[]],[[196],[]],[[196],[]],[[196],[]]],"438":[[[191],[]],[[191],[]],[[191],[]],[[191],[]]],"439":[[[112],[]],[[112],[]],[[112],[]],[[112],[]]],"441":[[[230],[]],[[230],[]],[[230],[]],[[230],[]]],"442":[[[226],[]],[[226],[]],[[226],[]],[[226],[]]],"443":[[[287],[]],[[287],[]],[[287],[]],[[287],[]]],"444":[[[287,182],[]],[[287,182],[]],[[287,182],[]],[[287,182],[]]],"445":[[[287,182],[]],[[287,182],[]],[[287,182],[]],[[287,182],[]]],"446":[[[232,262],[]],[[232,262],[]],[[232,262],[]],[[232,262],[]]],"447":[[[166],[]],[[166],[]],[[166],[]],[[166],[]]],"448":[[[166],[]],[[166],[]],[[166],[]],[[166],[]]],"451":[[[279],[]],[[279],[]],[[279],[]],[[279],[]]],"452":[[[279],[]],[[279],[]],[[279],[]],[[279],[]]],"453":[[[156,76],[]],[[156,76],[]],[[156,76],[]],[[156,76],[]]],"454":[[[156,76],[]],[[156,76],[]],[[156,76],[]],[[156,76],[]]],"458":[[[38,7],[]],[[],[]],[[38,7],[]],[[],[]]],"459":[[[141,212],[]],[[141,212],[]],[[141,212],[]],[[141,212],[]]],"460":[[[141,212],[]],[[141,212],[]],[[141,212],[]],[[141,212],[]]],"461":[[[24,212,315],[]],[[24,212,315],[]],[[24,212,315],[]],[[24,212,315],[]]],"462":[[[97],[]],[[97],[]],[[97],[]],[[97],[]]],"464":[[[52,191,361],[]],[[52,191,361],[]],[[52,191,361],[]],[[52,191,361],[]]],"465":[[[131],[]],[[131],[]],[[131],[141]],[[131],[]]],"466":[[[83],[]],[[83],[]],[[83],[]],[[83],[]]],"468":[[[12,262],[]],[[262],[]],[[12,262],[62]],[[262],[]]],"469":[[[],[237]],[[],[237]],[[],[237]],[[],[237]]],"470":[[[141,262],[]],[[141,262],[]],[[141,262],[]],[[141,262],[]]],"471":[[[262],[]],[[262],[]],[[262],[126]],[[262],[]]],"472":[[[25],[]],[[25],[]],[[25],[]],[[25],[]]],"473":[[[232,52],[101]],[[232,52],[101]],[[232,52],[]],[[232,52],[]]],"474":[[[272],[]],[[272],[]],[[272],[]],[[272],[]]],"475":[[[226],[]],[[226],[]],[[226],[]],[[226],[]]],"477":[[[133],[]],[[133],[]],[[133],[]],[[133],[]]],"478":[[[212],[]],[[212],[]],[[212],[]],[[212],[]]],"479":[[[362,83],[]],[[362,83],[]],[[362,83],[]],[[362,83],[]]],"482":[[[262,194],[]],[[262,194],[]],[[262,194],[]],[[262,194],[]]],"483":[[[],[]],[[],[]],[[],[287]],[[],[]]],"484":[[[],[]],[[],[]],[[],[287]],[[],[]]],"486":[[[270],[]],[[270],[]],[[270],[]],[[270],[]]],"491":[[[175,226],[]],[[175,226],[]],[[175,226],[]],[[175,226],[]]],"492":[[[370],[]],[[370],[]],[[370],[141]],[[370],[]]],"493":[[[272],[]],[[272],[]],[[272],[]],[[272],[]]],"495":[[[4],[]],[[4],[]],[[4],[]],[[4],[]]],"496":[[[4],[]],[[4],[]],[[4],[]],[[4],[]]],"497":[[[4],[]],[[4],[]],[[4],[]],[[4],[]]],"503":[[[25],[]],[[25],[]],[[25],[]],[[25],[]]],"506":[[[270,262],[]],[[270,262],[]],[[270,262],[]],[[270,262],[]]],"507":[[[270,262],[]],[[270,262],[]],[[270,262],[]],[[270,262],[]]],"508":[[[270,262],[]],[[270,262],[]],[[270,262],[]],[[270,262],[]]],"509":[[[149,24],[]],[[149,24],[]],[[149,24],[]],[[149,24],[]]],"510":[[[149,24],[]],[[149,24],[]],[[149,24],[]],[[149,24],[]]],"511":[[[24],[]],[[24],[]],[[24],[]],[[24],[]]],"512":[[[24],[]],[[24],[]],[[24],[]],[[24],[]]],"517":[[[226,230],[]],[[226,230],[]],[[226,230],[]],[[226,230],[]]],"518":[[[226,230],[]],[[226,230],[]],[[226,230],[]],[[226,230],[]]],"524":[[[191,194],[]],[[191,194],[]],[[191,194],[]],[[191,194],[]]],"525":[[[191,194],[]],[[191,194],[153]],[[191,194],[]],[[191,194],[]]],"526":[[[191,194],[]],[[191,194],[153]],[[191,194],[]],[[191,194],[]]],"529":[[[24],[101]],[[101,24],[]],[[24],[101]],[[24],[101]]],"530":[[[24],[101]],[[101,24],[]],[[24],[101]],[[24],[101]]],"531":[[[112,262],[]],[[112,262],[]],[[112,262],[]],[[112,262],[]]],"532":[[[256],[]],[[256],[]],[[256],[]],[[256],[]]],"533":[[[256],[]],[[256],[]],[[256],[]],[[256],[]]],"534":[[[256],[]],[[256],[]],[[256],[]],[[256],[]]],"537":[[[],[]],[[],[237]],[[],[]],[[],[]]],"538":[[[157],[]],[[157],[]],[[157],[]],[[157],[]]],"539":[[[166],[]],[[166],[]],[[166],[]],[[166],[]]],"540":[[[232],[]],[[232],[]],[[232],[]],[[232],[]]],"541":[[[232],[]],[[232],[]],[[232],[]],[[232],[]]],"542":[[[232],[]],[[232],[]],[[232],[]],[[232],[]]],"545":[[[279],[]],[[279],[298]],[[279],[]],[[279],[]]],"546":[[[131],[]],[[131],[]],[[131],[]],[[131],[]]],"547":[[[131],[]],[[131],[]],[[131],[]],[[131],[]]],"548":[[[131],[]],[[131],[]],[[131],[]],[[131],[]]],"550":[[[],[]],[[],[237]],[[],[]],[[],[]]],"554":[[[],[23]],[[23],[]],[[],[23]],[[],[23]]],"555":[[[],[23]],[[23],[]],[[],[]],[[],[]]],"556":[[[131],[]],[[131],[]],[[131],[]],[[131],[]]],"557":[[[191],[]],[[191],[]],[[191],[]],[[191],[]]],"558":[[[191],[]],[[191],[]],[[191],[]],[[191],[]]],"559":[[[256],[]],[[256],[]],[[256],[]],[[256],[]]],"560":[[[256],[]],[[256],[]],[[256],[]],[[256],[]]],"561":[[[230],[]],[[230],[]],[[230],[]],[[230],[]]],"563":[[[],[]],[[],[]],[[],[328]],[[],[]]],"564":[[[191],[]],[[191],[]],[[191],[]],[[191],[]]],"565":[[[191],[]],[[191],[]],[[191],[]],[[191],[]]],"566":[[[191],[]],[[191],[]],[[191],[]],[[191],[]]],"567":[[[191],[]],[[191],[]],[[191],[]],[[191],[]]],"568":[[[112,76,194],[]],[[112,76,194],[]],[[112,76,194],[]],[[112,76,194],[]]],"569":[[[112,76,194],[]],[[112,76,194],[]],[[112,76,194],[]],[[112,76,194],[]]],"572":[[[112,379,262],[]],[[112,379,262],[]],[[112,379,262],[]],[[112,379,262],[]]],"573":[[[112,379,262],[]],[[112,379,262],[]],[[112,379,262],[]],[[112,379,262],[]]],"583":[[[],[]],[[],[]],[[],[212]],[[],[]]],"585":[[[141],[]],[[141],[]],[[141],[]],[[141],[]]],"586":[[[141],[]],[[141],[]],[[141],[]],[[141],[]]],"587":[[[83],[]],[[83],[]],[[83],[]],[[83],[]]],"588":[[[52,232],[]],[[52,232],[]],[[52,232],[]],[[52,232],[]]],"589":[[[52,232,270],[]],[[52,232,270],[]],[[52,232,270],[]],[[52,232,270],[]]],"590":[[[131],[]],[[131],[]],[[131],[141]],[[131],[]]],"591":[[[131],[]],[[131],[]],[[131],[141]],[[131],[]]],"594":[[[112],[]],[[112],[]],[[112],[]],[[112],[]]],"597":[[[193,194],[]],[[193,194],[]],[[193,194],[]],[[193,194],[]]],"598":[[[193,194],[]],[[193,194],[]],[[193,194],[]],[[193,194],[]]],"605":[[[230],[]],[[230],[]],[[230],[]],[[230],[]]],"606":[[[230],[]],[[230],[]],[[230],[38]],[[230],[]]],"613":[[[24],[]],[[24],[]],[[24],[]],[[24],[]]],"614":[[[24,212],[]],[[24,212],[]],[[24,212],[]],[[24,212],[]]],"616":[[[131],[]],[[131],[]],[[131],[]],[[131],[]]],"617":[[[131],[]],[[131],[]],[[131],[]],[[131],[]]],"618":[[[232],[]],[[232],[]],[[232],[]],[[232],[]]],"619":[[[149,24],[]],[[149,24],[]],[[149,24],[]],[[149,24],[]]],"620":[[[149,24],[]],[[149,24],[]],[[149,24],[]],[[149,24],[]]],"622":[[[256],[]],[[256],[175]],[[256],[]],[[256],[]]],"623":[[[256],[]],[[256],[175]],[[256],[]],[[256],[]]],"624":[[[315],[]],[[315],[]],[[315],[]],[[315],[]]],"625":[[[315],[]],[[315],[]],[[315],[]],[[315],[]]],"626":[[[52],[]],[[52],[]],[[52],[]],[[52],[]]],"631":[[[24],[]],[[24],[]],[[24],[]],[[24],[]]],"635":[[[272],[]],[[272],[127]],[[272],[38,287]],[[272],[]]],"639":[[[191],[]],[[191],[]],[[191],[]],[[191],[]]],"641":[[[],[]],[[],[237]],[[],[]],[[],[]]],"642":[[[83],[]],[[83],[237]],[[83],[]],[[83],[]]],"643":[[[],[]],[[],[]],[[],[25,287]],[[],[]]],"644":[[[287],[127]],[[287],[127]],[[287],[25]],[[287],[]]],"646":[[[],[127]],[[127],[]],[[],[25]],[[],[]]],"649":[[[193],[]],[[193],[]],[[193],[]],[[193],[]]],"650":[[[141],[]],[[141],[]],[[141],[]],[[141],[]]],"652":[[[141,270],[]],[[141,270],[]],[[141,270],[]],[[141,270],[]]],"658":[[[398],[]],[[398],[375]],[[398],[]],[[398],[]]],"659":[[[112,232],[]],[[112,232],[]],[[112,232],[]],[[112,232],[]]],"660":[[[112,232],[]],[[112,232],[]],[[112,232],[]],[[112,232],[]]],"661":[[[232],[]],[[232],[]],[[232],[]],[[232],[]]],"662":[[[232],[]],[[232],[58,61]],[[232],[7]],[[232],[]]],"663":[[[232],[]],[[232],[]],[[232],[7,12]],[[232],[]]],"666":[[[],[]],[[],[]],[[],[43]],[[],[]]],"674":[[[249],[]],[[249],[]],[[249],[]],[[249],[]]],"675":[[[249],[]],[[249],[]],[[249],[]],[[249],[]]],"677":[[[149],[]],[[149],[]],[[149],[]],[[149],[]]],"678":[[[149],[]],[[149],[]],[[149],[]],[[149],[]]],"679":[[[53],[]],[[53],[]],[[53],[]],[[53],[]]],"680":[[[53],[]],[[53],[]],[[53],[]],[[53],[]]],"681":[[[53],[]],[[53],[]],[[53],[]],[[53],[]]],"682":[[[],[]],[[],[]],[[],[232]],[[],[]]],"683":[[[],[]],[[],[]],[[],[232]],[[],[]]],"688":[[[24,191],[]],[[24,191],[]],[[24,191],[]],[[24,191],[]]],"689":[[[24,191],[]],[[24,191],[]],[[24,191],[]],[[24,191],[]]],"691":[[[287],[]],[[287],[]],[[287],[]],[[287],[]]],"696":[[[197,191,109],[]],[[197,191,109],[]],[[197,191,109],[]],[[197,191,109],[]]],"697":[[[197,191,270,109],[]],[[197,191,270,109],[]],[[197,191,270,109],[]],[[197,191,270,109],[]]],"698":[[[191],[]],[[191],[272]],[[191],[]],[[191],[]]],"699":[[[],[]],[[],[272]],[[],[7,191]],[[],[]]],"700":[[[262],[]],[[262],[]],[[262],[]],[[262],[]]],"702":[[[284],[]],[[284],[]],[[284],[]],[[284],[]]],"703":[[[232,191],[]],[[232,191],[]],[[232,191],[]],[[232,191],[]]],"704":[[[232],[]],[[232],[]],[[232],[]],[[232],[]]],"705":[[[232],[]],[[232],[]],[[232],[]],[[232],[]]],"706":[[[232],[]],[[232],[]],[[232],[]],[[232],[]]],"707":[[[262],[]],[[262],[]],[[262],[]],[[262],[]]],"710":[[[133,141],[]],[[133,141],[]],[[133,141],[]],[[133,141],[]]],"711":[[[133,141,194],[]],[[133,141,194],[]],[[133,141,194],[]],[[133,141,194],[]]],"712":[[[212],[]],[[212],[]],[[212],[]],[[212],[]]],"713":[[[212],[]],[[212],[]],[[212],[]],[[212],[]]],"714":[[[],[61,66]],[[],[61,66]],[[66],[]],[[],[66]]],"715":[[[],[61,66,330]],[[],[61,66,330]],[[66],[330]],[[],[66,330]]],"716":[[[270],[]],[[270],[]],[[270],[]],[[270],[]]],"717":[[[272],[]],[[61,272],[]],[[272],[]],[[272],[]]],"718":[[[407,408],[]],[[407,408],[]],[[407,408],[]],[[407,408],[]]],"719":[[[232],[]],[[232],[]],[[232],[]],[[232],[]]],"720":[[[411],[]],[[411],[]],[[411],[]],[[411],[]]],"721":[[[194],[]],[[194],[]],[[194],[]],[[194],[]]],"41301":[[[232],[]],[[232],[257]],[[232],[]],[[232],[]]],"41302":[[[232],[]],[[232],[]],[[232],[]],[[232],[]]],"47901":[[[362,83],[]],[[362,83],[]],[[362,83],[]],[[362,83],[]]],"47902":[[[362,83],[]],[[362,83],[]],[[362,83],[]],[[362,83],[]]],"47903":[[[362,83],[]],[[362,83],[]],[[362,83],[]],[[362,83],[]]],"47904":[[[362,83],[]],[[362,83],[]],[[362,83],[]],[[362,83],[]]],"47905":[[[362,83],[]],[[362,83],[]],[[362,83],[]],[[362,83],[]]],"49201":[[[370],[]],[[370],[]],[[370],[141]],[[370],[]]],"49301":[[[272],[]],[[272],[]],[[272],[]],[[272],[]]],"49302":[[[272],[]],[[272],[]],[[272],[]],[[272],[]]],"49303":[[[272],[]],[[272],[]],[[272],[]],[[272],[]]],"49304":[[[272],[]],[[272],[]],[[272],[]],[[272],[]]],"49305":[[[272],[]],[[272],[]],[[272],[]],[[272],[]]],"49306":[[[272],[]],[[272],[]],[[272],[]],[[272],[]]],"49307":[[[272],[]],[[272],[]],[[272],[]],[[272],[]]],"49308":[[[272],[]],[[272],[]],[[272],[]],[[272],[]]],"49309":[[[272],[]],[[272],[]],[[272],[]],[[272],[]]],"49310":[[[272],[]],[[272],[]],[[272],[]],[[272],[]]],"49311":[[[272],[]],[[272],[]],[[272],[]],[[272],[]]],"49312":[[[272],[]],[[272],[]],[[272],[]],[[272],[]]],"49313":[[[272],[]],[[272],[]],[[272],[]],[[272],[]]],"49314":[[[272],[]],[[272],[]],[[272],[]],[[272],[]]],"49315":[[[272],[]],[[272],[]],[[272],[]],[[272],[]]],"49316":[[[272],[]],[[272],[]],[[272],[]],[[272],[]]],"55001":[[[],[]],[[],[237]],[[],[]],[[],[]]],"58501":[[[141],[]],[[141],[]],[[141],[]],[[141],[]]],"58502":[[[141],[]],[[141],[]],[[141],[]],[[141],[]]],"58503":[[[141],[]],[[141],[]],[[141],[]],[[141],[]]],"58601":[[[141],[]],[[141],[]],[[141],[]],[[141],[]]],"58602":[[[141],[]],[[141],[]],[[141],[]],[[141],[]]],"58603":[[[141],[]],[[141],[]],[[141],[]],[[141],[]]],"64101":[[[],[]],[[],[237]],[[],[]],[[],[]]],"64201":[[[83],[]],[[83],[]],[[83],[]],[[83],[]]],"64602":[[[],[127]],[[],[127]],[[],[25]],[[],[]]],"64901":[[[193],[]],[[193],[]],[[193],[]],[[193],[]]],"64902":[[[432,193],[]],[[432,193],[]],[[432,193],[]],[[432,193],[]]],"64903":[[[193],[]],[[193],[]],[[193],[]],[[193],[]]],"64904":[[[193],[]],[[193],[]],[[193],[]],[[193],[]]],"67801":[[[149],[]],[[149],[]],[[149],[]],[[149],[]]],"68101":[[[53],[]],[[53],[]],[[53],[]],[[53],[]]],"70031":[[[13],[]],[[13],[]],[[13],[]],[[13],[]]],"70061":[[[24],[]],[[24],[]],[[24],[]],[[24],[]]],"70062":[[[24],[]],[[24],[]],[[24],[]],[[24],[]]],"70651":[[[173],[]],[[173],[]],[[173],[]],[[173],[]]],"70941":[[[226],[147]],[[226],[]],[[226],[147]],[[226],[]]],"71001":[[[133,141],[]],[[133,141],[]],[[133,141],[]],[[133,141],[]]],"71002":[[[133,141],[]],[[133,141],[]],[[133,141],[]],[[133,141],[]]],"71003":[[[133,141],[]],[[133,141],[]],[[133,141],[]],[[133,141],[]]],"71101":[[[133,141,194],[]],[[133,141,194],[]],[[133,141,194],[]],[[133,141,194],[]]],"71102":[[[133,141,194],[]],[[133,141,194],[]],[[133,141,194],[]],[[133,141,194],[]]],"71103":[[[133,141,194],[]],[[133,141,194],[]],[[133,141,194],[]],[[133,141,194],[]]],"71151":[[[249,149,262],[]],[[249,149,262],[]],[[249,149,262],[]],[[249,149,262],[]]],"71301":[[[232],[272]],[[232,272],[]],[[232],[272]],[[232],[272]]],"71421":[[[191,7,270],[]],[[191,7,272,270],[]],[[191,7,270],[]],[[191,7,270],[]]],"71502":[[[],[]],[[],[]],[[],[292]],[[],[]]],"71811":[[[80],[]],[[80],[]],[[7,80],[]],[[80],[]]],"72001":[[[411],[]],[[411],[]],[[411],[]],[[411],[]]],"72081":[[[228,191],[]],[[228,191],[]],[[228,191],[]],[[228,191],[]]],"72141":[[[52],[]],[[52],[]],[[52],[]],[[52],[]]],"72481":[[[191],[101]],[[191],[101,272]],[[191],[]],[[191],[]]],"72821":[[[226],[]],[[226],[]],[[226],[]],[[226],[]]],"73021":[[[133,149,24],[]],[[133,149,24],[]],[[133,149,24],[]],[[133,149,24],[]]],"73061":[[[191,196],[]],[[191,196],[]],[[191,196],[]],[[191,196],[]]],"73101":[[[83],[]],[[83],[]],[[83],[]],[[83],[]]],"73231":[[[],[]],[[],[]],[[7],[]],[[],[]]],"73341":[[[52],[130]],[[],[52,130]],[[52],[245,7]],[[],[52]]],"73541":[[[133],[]],[[133],[]],[[133],[]],[[133],[]]],"73621":[[[212],[]],[[212],[]],[[212],[]],[[212],[]]],"73821":[[[341],[]],[[341],[]],[[341],[]],[[341],[]]],"73841":[[[127,272],[]],[[127,272],[]],[[272],[168]],[[272],[]]],"74451":[[[287,182],[]],[[287,182],[]],[[287,182],[]],[[287,182],[]]],"74481":[[[166],[]],[[166],[]],[[166],[]],[[166],[]]],"74601":[[[141,212],[]],[[141,212],[]],[[141,212],[]],[[141,212],[]]],"74751":[[[150,226],[]],[[150,226],[]],[[150,226],[]],[[150,226],[]]],"75311":[[[112,262],[]],[[112,262],[]],[[112,262],[]],[[112,262],[]]],"77191":[[[232],[]],[[232],[]],[[232],[]],[[232],[]]]}};
