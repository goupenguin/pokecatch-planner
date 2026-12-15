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
// Underground records the absolute last cleared floor on departure.
// Keep it separate from the live floor, personal best and estimates.
function ugTripResult(slot){
  const last=slot?.res?.floors,from=slot?.from??1;
  if(slot?.recalled!=null||!Number.isInteger(from)||from<1||from>1000||
     !Number.isInteger(last)||last<from-1||last>1000||(!last&&slot.res.steps>200000))return null;
  return {last,passed:last-from+1,reach:Math.min(1000,last+1),complete:last===1000};
}
function wildDex(S){
  const dexShiny=[],dexCaught=[],dexLost=[],dexHere={};for(const [id,d] of Object.entries(S.dex||{})){if(d&&d.shiny)dexShiny.push(+id);if(d&&((d.caught||0)>0||d.shiny))dexCaught.push(+id);else if(d)dexLost.push(+id);if(d&&d.regs&&typeof d.regs==='object')for(const rg of Object.keys(d.regs))if(d.regs[rg])(dexHere[rg]||(dexHere[rg]=[])).push(+id)}
  return {dexShiny,dexCaught,dexLost,dexHere};
}
function wildProgress(S){return S.adv?{ch:+S.adv.chapter||0,nodeName:S.adv.nodes?.[+S.adv.node||0]?.name||null,node:+S.adv.node||0,nodes:(S.adv.nodes||[]).map(n=>({name:n.name,type:n.type,...(n.roamer?{roamer:true}:{}),...(n.phenom?{phenom:true}:{})})),battle:!!S.adv.battle,battleKind:S.adv.battle?.kind||null,battleWk:Number.isInteger(S.adv.battle?.wk)?S.adv.battle.wk:null,battleShiny:!!S.adv.battle?.enemies?.some(e=>e.shiny),battleEnemyId:S.adv.battle?.enemies?.find(e=>e.shiny)?.id??S.adv.battle?.enemies?.[0]?.id??null,why:S.adv.event?'活动':S.adv.zone?'传说区域':S.adv.tower?'对战塔':S.adv.league?'精英联盟':''}:null}
function questItems(S){return {'axew-fang':+S.items?.['axew-fang']||0,'zygarde-cell':(+S.items?.['zygarde-cell']||0)+(+S.link?.stash?.items?.['zygarde-cell']||0)}}
function lockSnapshot(S){
  const packed=S.fmt===2&&S.mz,mons=[];
  let dexShiny=[],dexCaught=[],dexLost=[],dexHere={};
  if(packed?.dx===1){
    const regions=Array.isArray(packed.r)?packed.r:[];
    for(const [key,row] of Object.entries(S.dex||{})){
      if(!row)continue;
      const id=+key;
      if(Array.isArray(row)){
        if(row[3])dexShiny.push(id);
        ((row[0]||0)>0||row[3]?dexCaught:dexLost).push(id);
        const mask=row[2];
        if(Number.isSafeInteger(mask)&&mask>0)for(let i=0;i<regions.length;i++){
          if(mask&(1<<i))(dexHere[regions[i]]||=[]).push(id);
        }
      }else{
        if(row.shiny)dexShiny.push(id);
        ((row.caught||0)>0||row.shiny?dexCaught:dexLost).push(id);
        for(const rg of Object.keys(row.regs||{}))if(row.regs[rg])(dexHere[rg]||=[]).push(id);
      }
    }
  }else({dexShiny,dexCaught,dexLost,dexHere}=wildDex(S));
  function seen(m){
    if(m?.shiny&&m.wk!=null&&Number.isInteger(+m.wk))mons.push({i:m.id,s:1,wk:+m.wk,...(m.ot?{o:1}:{})});
  }
  // No caughtAt parsing, XP, levels or full box allocations in lock mode.
  for(const m of (packed?packed.m:S.mons)||[]){
    if(!packed||!Array.isArray(m)){seen(m);continue}
    const extra=m[7];
    if(extra?.shiny&&!Array.isArray(extra)&&extra.wk!=null&&Number.isInteger(+extra.wk))
      mons.push({i:Object.prototype.hasOwnProperty.call(extra,'id')?extra.id:m[1],s:1,wk:+extra.wk,...(extra.ot?{o:1}:{})});
  }
  for(const row of S.pension?.mons||[])seen(row?.mon);
  for(const row of S.under?.slots||[])for(const m of row?.mons||[])seen(m);
  const items=questItems(S);
  for(const key of [...Object.keys(huntBerry),'soul'])if(S.items?.[key]>0)items[key]=S.items[key];
  return {lockOnly:true,items,story:{unlocked:+S.adv?.unlocked||0},huntCapture:S.adv?.capture?.on!==false&&S.adv?.capture?.shiny!==false,mons,dexShiny,dexCaught,dexLost,dexHere,rst:wildProgress(S),readAt:Date.now(),
    seed:S.trainer&&(S.trainer.since!=null||S.trainer.id!=null)?{since:S.trainer.since??'',id:S.trainer.id??''}:null,
    wildN:Number.isFinite(+S.wildN)?Math.max(0,Math.floor(+S.wildN)):null,
    buffs:slimBuffs(S.buffs),wildGifts:wildGifts(S.adv?.gifts),roam:wildRoamSlim(S.roam),linkSide:S.link?.side||null};
}
function slim(raw,meta){
  const S=unpack(raw)||{};const mons=[];
  const add=(m,where)=>{if(m&&m.uid&&m.id)mons.push({u:m.uid,i:m.id,...(S.link?.to?{link89:(m.reg==='kanto2'?'johto':m.reg||'kanto')===S.link.to}:{}),...(m.noEgg?{noEgg:true}:{}),l:m.level||1,x:m.xp||0,s:m.shiny?1:0,r:Math.max(0,Math.min(5,Math.floor(+m.rank||0))),c:m.caughtAt||0,w:where,td:Math.max(0,Math.floor(+m.td||0)),taste:m.taste||null,fav:m.fav?1:0,...(m.shiny&&m.wk!=null&&Number.isInteger(+m.wk)?{wk:+m.wk}:{}),...(Number.isFinite(+m.penCandy)?{penCandy:+m.penCandy}:{}),...(m.ot?{o:1}:{}),...(Number.isFinite(+m.tries)&&+m.tries>0?{tries:Math.floor(+m.tries)}:{}),...(Array.isArray(m.ban)&&m.ban.length?{b:m.ban.filter(x=>typeof x==='string')}:{})})};
  const candyAway=new Set(((S.candy&&S.candy.run&&S.candy.run.mons)||[]).map(m=>String(m&&m.src)).filter(x=>x!=='undefined'&&x!=='null'));
  (S.mons||[]).forEach(m=>add(m,candyAway.has(String(m.uid))?'candy':'box'));
  ((S.pension&&S.pension.mons)||[]).forEach(x=>{const m=x&&x.mon;if(!m)return;const mm={...m};if(Number.isFinite(+x.candy))mm.penCandy=+x.candy;add(mm,'pension')});
  ((S.under&&S.under.slots)||[]).forEach((sl,j)=>(sl&&sl.mons||[]).forEach(m=>add(m,'under'+j)));
  const towerRows=new Map([...(S.mons||[]),...(S.under?.slots||[]).flatMap(slot=>slot?.mons||[])].filter(Boolean).map(mon=>[mon.uid,mon]));
  for(const mon of mons){
    const source=towerRows.get(mon.u);
    if(source?.reg)mon.towerRegion=source.reg;
    if(source?.ban?.length>40)mon.towerBan=source.ban.slice();
  }
  const {dexShiny,dexCaught,dexLost,dexHere}=wildDex(S);
  const mega={g:{},s:{},n:{},q:{},r:{}};for(const t of ['g','s'])for(const [k,v] of Object.entries((S.mega&&S.mega[t])||{})){const n=Array.isArray(v)?(+v[0]||0)+(+v[1]||0):(+v||0);if(n>0)mega[t][k]=n}
  // 只读：超级石判定次数。n = 打倒对应家族时的判定次数（Mega.drop），q = 拾取点石头判定次数。不读登录信息。
  for(const [k,v] of Object.entries((S.mega&&S.mega.n)||{})){const n=Math.max(0,Math.floor(+v||0));if(n>0)mega.n[k]=n}
  for(const [k,v] of Object.entries((S.mega&&S.mega.q)||{})){const n=Math.max(0,Math.floor(+v||0));if(n>0)mega.q[k]=n}
  for(const [k,v] of Object.entries((S.mega&&S.mega.r)||{})){const n=Math.max(0,Math.floor(+v||0));if(n>0)(mega.r||={})[k]=n}
  mega.qd={...S.mega?.qd};mega.dry=Object.fromEntries(Object.entries(S.mega?.dry||{}).map(([k,v])=>[k,{n:+v?.n||0,s:+v?.s||0}]));mega.qb={...S.mega?.qb};mega.wait={...S.mega?.wait};
  if(S.mega?.spot?.key)mega.wait[S.mega.spot.key]=Number(!!S.mega.spot.shiny);
  const battles=Math.max(0,Math.floor(+((S.stats&&S.stats.battles)||0)));const wildN=Number.isFinite(+S.wildN)?Math.max(0,Math.floor(+S.wildN)):null;
  const items=questItems(S);for(const [k,v] of Object.entries(S.items||{}))if(/candy|berry|ball|gem|shard|geode|taste|^soul$/i.test(k))items[k]=v;
  for(const k of ["water-stone","thunder-stone","fire-stone","leaf-stone","moon-stone","sun-stone","shiny-stone","dusk-stone","dawn-stone","ice-stone","oval-stone","kings-rock","metal-coat","dragon-scale","protector","electirizer","magmarizer","reaper-cloth","up-grade","dubious-disc","prism-scale","sachet","whipped-dream","razor-claw","razor-fang","deep-sea-tooth","deep-sea-scale","link-cable","soothe-bell","shed-shell","peat-block","black-augurite"])if(+S.items?.[k]>0)items[k]=+S.items[k];
  const ownPlates=S.under&&S.under.plates&&typeof S.under.plates==='object'?Object.keys(S.under.plates).filter(k=>S.under.plates[k]):[];
  const sumLoot=(s)=>{const geo=[0,0,0,0,0];let shards=0,direct=0;const loot=s&&s.res&&Array.isArray(s.res.loot)?s.res.loot:null;if(!loot)return null;
    for(const floor of loot){if(!Array.isArray(floor))continue;for(const it of floor){if(!it||typeof it!=='object')continue;
      if(it.k==='geode'&&it.t!=null){const t=Math.max(0,Math.min(4,+it.t|0));geo[t]++;direct++}
      else if(it.k==='shards')shards+=Math.max(0,+it.n||0);
      else if(it.k==='plate'&&it.type!=null){const t=Math.max(0,Math.min(4,+(it.t!=null?it.t:0)|0));if(ownPlates.includes(String(it.type)))geo[t]++}}}
    return {geodes:geo,shards,direct}};
  const under=S.under?{seq:Number.isInteger(S.under.n)&&S.under.n>=0?S.under.n:0,plateOpen:!!(S.wb?.live||S.seen?.[493]||S.dex?.[493]),geodes:Array.isArray(S.under.geodes)?S.under.geodes.map(x=>+x||0):null,used:S.under.used&&typeof S.under.used==='object'&&!Array.isArray(S.under.used)?S.under.used:null,sent:S.under.sent||0,extra:Math.max(0,Math.min(3,+S.under.extra||0)),day:S.under.day||null,plates:ownPlates,slots:(S.under.slots||[]).map(s=>{const lo=sumLoot(s);return {trip:ugTripResult(s),theme:s&&(s.theme||s.key),bay:s?.bay,mons:(s&&s.mons||[]).map(m=>m.uid),floor:s&&(s.floor||s.best||(s.res&&s.res.floors)),from:s&&s.from||1,end:s&&s.end||null,start:s&&s.start||null,rc:s&&s.recalled!=null?+s.recalled||1:null,...(lo?{loot:lo}:{})}}),next:S.under.next||null,gems:S.under.gems||{},shown:S.under.shown||null,best:S.under.best||null}:null;
  if(under){
    const size=Math.max(1+under.extra,under.slots.length),taken=new Set(),unassigned=[];
    for(const slot of under.slots){
      if(Number.isInteger(slot.bay)&&slot.bay>=0&&slot.bay<size&&!taken.has(slot.bay))taken.add(slot.bay);
      else unassigned.push(slot);
    }
    for(let bay=0;bay<size&&unassigned.length;bay++)if(!taken.has(bay))unassigned.shift().bay=bay;
    const region=reg=>reg==='kanto2'?'johto':['johto','hoenn','sinnoh','unova','kalos'].includes(reg)?reg:'kanto';
    under.regionBlocked=S.link?(S.mons||[]).filter(mon=>(region(mon.reg)===S.link.to)!==('sinnoh'===S.link.to)).map(mon=>mon.uid):[];
  }
  const zone=S.adv?.zone, battle=S.adv?.battle;
  const zoneBattle=!!(zone&&battle&&battle.zone!=null&&String(battle.zone)===String(zone.id));
  const cur=zone&&typeof zone==='object'?{zone:String(zone.id??''),foe:String((zoneBattle&&battle.enemies?.[0]?.id)??zone.foe??zone.id??''),elite:Math.max(0,Math.min(5,Math.floor(+(zoneBattle?battle.elite:zone.elite)||0))),chroma:Math.max(0,Math.min(2,Math.floor(+(zoneBattle?battle.chroma:zone.chroma)||0))),inBattle:zoneBattle}:null;
  const readAt=Date.now(),hour=new Date(readAt).getHours();
  const bossNight=(hour>=20||hour<8)&&!(S.adv?.chapter===0&&!S.adv?.unlocked);
  const bossWeather=zoneWeather(S.adv?.zone?.back??S.adv?.chapter??0,readAt,bossNight,S.roam);
  return {v:1,patternZone:['cn','east','am','sea','eu'].includes(S.vivz?.z)?S.vivz.z:null,huntCapture:S.adv?.capture?.on!==false&&S.adv?.capture?.shiny!==false,towerInput:{chapter:S.adv?.chapter??0,unlocked:S.adv?.unlocked??0,to:S.link?.to||null},autoSwitch:S.autoSwitch!==false,readAt,bossNight,bossWeather,money:Number.isFinite(+S.money)?+S.money:null,lastTick:S.lastTick||null,device:(meta&&meta.device)||'',mons,dexShiny,dexCaught,dexLost,dexHere,linkSide:(S.link&&S.link.side)||null,travelTo:Array.isArray(S.travel?.to)?S.travel.to.slice():[],roam:wildRoamSlim(S.roam),mega,battles,wildN,items,
    giantContext:{gifts:S.adv?.gifts||{},stones:S.stonesFound||{},townAt:S.adv?.townAt,townAny:S.adv?.townAny,keepDup:S.keepDup,buddyKo:S.buddy?.ko||0},
    wildGifts:wildGifts(S.adv?.gifts),
    eggProgress:Number.isFinite(S.pension?.egg)&&Number.isFinite(S.pension.eggGoal)&&S.pension.eggGoal>0?Math.min(1,Math.max(0,S.pension.egg/S.pension.eggGoal)):null,
    eggTick:S.pension?.tick||S.updatedAt||S.lastTick||null,
    eggLaid:Number.isFinite(S.pension?.laid)?Math.max(0,Math.floor(S.pension.laid)):Math.max(0,(+S.stats?.hatched||0)+(S.pension?.eggs||[]).length),incubators:Math.min(4,Math.max(S.pension?.open?.eggs??1,(S.pension?.eggs||[]).length,1)),team:S.team||[],teamSets:S.teamSets||null,buddy:(S.buddy&&S.buddy.uid)||null,buffs:slimBuffs(S.buffs),tradeExp:(S.tradeOut&&Number.isFinite(+S.tradeOut.expires))?+S.tradeOut.expires:null,belue:Math.max(0,Math.min(4,+((S.pension&&S.pension.bx)||0))),eggs:((S.pension&&S.pension.eggs)||[]).map(e=>({id:e.id||e.mon&&e.mon.id,hatchAt:e.hatchAt,laidAt:e.laidAt,shiny:!!(e.shiny||e.mon&&e.mon.shiny)})),under,
    story:S.adv?{unlocked:Math.max(0,+S.adv.unlocked||0),chapter:Math.max(0,+S.adv.chapter||0),node:Math.max(0,+S.adv.node||0),nodeType:S.adv.nodes?.[+S.adv.node||0]?.type||null,gymLeader:S.adv.nodes?.[+S.adv.node||0]?.gym?.leader||null,battleKind:S.adv.battle?.kind||null,activity:S.adv.event?'event':S.adv.zone?'zone':S.adv.tower?'tower':S.adv.league?'league':null,pending:!!S.adv.pending,badges:Array.isArray(S.adv.badges)?S.adv.badges.slice():[],paid:Object.keys(S.adv.paidLeaders||{}).filter(k=>S.adv.paidLeaders[k])}:null,
    training:S.adv?{speed:+S.adv.speed||1,paused:!!S.adv.paused,loops:Array.isArray(S.adv.loops)?S.adv.loops.map(String).slice(0,100):(S.adv.repeat?[String(S.adv.chapter)]:[]),runs:Math.max(0,+S.adv.runs||0),autoSwitch:S.autoSwitch!==false}:null,
    pace:S.stats&&+S.stats.playMs>0&&(+S.stats.battles>0||+S.stats.wins>0)?{b:+S.stats.battles||+S.stats.wins,ms:+S.stats.playMs}:null,
    league89:{link:S.link?.to||null,active:S.adv?.league?.reg||null,tiers:Object.fromEntries(['kanto','johto','hoenn','sinnoh','unova','kalos'].map(k=>[k,+S.eliteLeague?.[k]?.t||0]))},
    rst:wildProgress(S),
    zoneRoad:zone&&Array.isArray(S.road)&&S.road.length?S.road.slice(0,6):null,
    worldLive:!!S.wb?.live,
    raidDaily:{day:ugDate(),draw:S.dayDraw?.reg?{day:S.dayDraw.day,reg:S.dayDraw.reg,regs:Array.isArray(S.dayDraw.regs)?S.dayDraw.regs.slice(0,6):[],rerolled:S.dayDraw.rerolled}:null,
      reroll:S.raids?.reroll?.to?{day:S.raids.reroll.day,from:S.raids.reroll.from,to:S.raids.reroll.to}:null,open:!!S.raids?.ignoreLock,done:['kanto','johto','hoenn','sinnoh','unova','kalos'].filter(k=>S.raids?.done?.[k+'|'+ugDate()])},
    wbUsed:Object.keys(S.wb?.used||{}).filter(uid=>S.wb.used[uid]),
    eventTeams:S.eventTeams&&typeof S.eventTeams==='object'?Object.fromEntries(Object.entries(S.eventTeams).filter(([k,v])=>/^(league:[a-z]+|zone:\d+|under:\d+|raid:[a-z]+|wb|bloc)$/.test(k)&&Array.isArray(v)).map(([k,v])=>[k,v.slice(0,k.startsWith('under:')?3:10)])): {},
    legTries:Object.fromEntries(Object.entries(S.legTries||{}).filter(([k,v])=>/^\d+$/.test(k)&&Number.isFinite(+v)&&+v>=0).map(([k,v])=>[k,Math.floor(+v)])),
    badges:S.adv&&S.adv.badges?Object.keys(S.adv.badges).length:null,cur,elite:(S.elite&&typeof S.elite==='object')?Object.fromEntries(Object.entries(S.elite).filter(([k,v])=>v&&typeof v==='object').map(([k,v])=>[k,{mcCaught:!!v.mc?.caught||v.got?.[1]==='capture',t:Math.max(0,Math.min(5,+((v.r&&typeof v.r==='object')?v.r.t:v.t)||0)),cx:v.cx&&typeof v.cx==='object'?{won:!!v.cx.won,caught:!!v.cx.caught}:null}])):null,bloc:S.bloc&&typeof S.bloc==='object'?{runs:S.bloc.runs??null,ignoreLock:!!S.bloc.ignoreLock,played:typeof S.bloc.played==='string'?S.bloc.played:null,best:Number.isFinite(+S.bloc.best)?+S.bloc.best:null,last:S.bloc.last&&typeof S.bloc.last==='object'?{day:S.bloc.last.day||null,boss:+S.bloc.last.boss||null,taste:S.bloc.last.taste||null,step:+S.bloc.last.step||0}:null}:null,candy:S.candy&&typeof S.candy==='object'?{runs:S.candy.runs??null,ignoreLock:!!S.candy.ignoreLock,played:typeof S.candy.played==='string'?S.candy.played:null,best:+S.candy.best||0,run:S.candy.run?{day:S.candy.run.day||null,type:S.candy.run.type||null,floor:+S.candy.run.floor||0,ms:Math.max(0,Math.round(+S.candy.run.ms||0)),mons:(S.candy.run.mons||[]).map(m=>m.src).filter(x=>x!=null)}:null,last:S.candy.last&&typeof S.candy.last==='object'?{at:+S.candy.last.at||0,day:S.candy.last.day||null,type:S.candy.last.type||null,floor:+S.candy.last.floor||0,from:+S.candy.last.from||1,ms:Math.max(0,Math.round(+S.candy.last.ms||0)),got:S.candy.last.got&&typeof S.candy.last.got==='object'?Object.fromEntries(['exp-candy-xl','exp-candy-big','rare-candy'].map(k=>[k,+S.candy.last.got[k]||0])):null,team:Array.isArray(S.candy.last.team)?S.candy.last.team.map(String):[]}:null}:null,tower:S.tower&&typeof S.tower==='object'?{top:Math.max(0,Math.floor(+S.tower.top||0)),bestFloor:S.tower.best&&S.tower.best.week?Math.max(0,Math.floor(+S.tower.best.floor||0)):0,bestMs:S.tower.best&&Number.isFinite(+S.tower.best.ms)?Math.round(+S.tower.best.ms):null,bestWeek:S.tower.best&&S.tower.best.week||null,bp:Math.max(0,Math.floor(+S.tower.bp||0)),runFloor:S.tower.run?Math.max(0,Math.floor(+S.tower.run.floor||0)):0}:null,casino:S.casino&&typeof S.casino==='object'?{ledger:csLedger(S.casino.sess?.pachi),coins:Math.max(0,Math.floor(+((S.items&&S.items.coin)||0))),sq:S.casino.n&&S.casino.n.sq&&typeof S.casino.n.sq==='object'?Object.fromEntries(['1x3','5x3','10x3','50x3','100x3','250x3'].map(k=>[k,Math.max(0,Math.floor(+S.casino.n.sq[k]||0))])): {},mys:Math.max(0,Math.floor(+S.casino.n?.mys||0)),paid:Math.max(0,Math.floor(+S.casino.n?.paid||0)),gauge:Math.max(0,Math.floor(+S.casino.gauge||0)),stage:Math.max(0,Math.floor(+S.casino.stage||0)),got:Array.isArray(S.casino.got)?S.casino.got.slice(0,10):null,zFrom:S.casino.zFrom!=null?+S.casino.zFrom:null,mFrom:S.casino.mFrom!=null?+S.casino.mFrom:null,kFrom:S.casino.kFrom!=null?+S.casino.kFrom:null,push:{k:Math.max(0,Math.floor(+S.casino.push?.k||0)),mc:Math.max(0,Math.floor(+S.casino.push?.mc||0)),gg:Math.max(0,Math.floor(+S.casino.push?.tb?.gg||0)),hasMega:!!((S.casino.push?.tb?.c||[]).some(it=>typeof it?.[2]==='string'&&it[2].startsWith('it:mega'))||(S.casino.push?.tb?.a||[]).some(it=>typeof it?.[2]==='string'&&it[2].startsWith('it:mega'))),alakaziteDone:!!(ownCnt(mega,'alakazite',false)>0&&ownCnt(mega,'alakazite',true)>0)}}:null,trainer:S.trainer&&S.trainer.name||null,seed:(S.trainer&&(S.trainer.since!=null||S.trainer.id!=null))?{since:S.trainer.since??'',id:S.trainer.id??''}:null};
}
function readLocalSave(){const s=localStorage.getItem(SAVE_KEY);if(!s)return null;return slim(JSON.parse(s),{device:navigator.userAgent.slice(0,60)})}
// 游戏 fixedRoll 同款算法。seed（since/id）只进私有同步白名单，方便盒子端算进度；绝不进公开仓库，也不含登录信息
function mkRoll(K,since,id){const seed=`${since??''}:${id??''}`;const prefixes=new Map();
  // fixedRoll is a deterministic hash, not a geometric random draw. Preserve
  // every exact roll while hashing the unchanged seed and tag only once.
  const fn=(f,n,i=0)=>{let p=prefixes.get(f);if(!p){let y=1779033703^(K[0]<<16|K[1]),l=3144134277^(K[2]<<16|K[3]);const prefix=`${seed}|${f}|`;
      for(let j=0;j<prefix.length;j++){const c=prefix.charCodeAt(j);y=Math.imul(y^c,2654435761);l=Math.imul(l^c,1597334677)}p=[y,l];prefixes.set(f,p)}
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
            for(let j=0;j<digits.length;j++){const c=digits.charCodeAt(j);ye=Math.imul(ye^c,2654435761);la=Math.imul(la^c,1597334677)}
          }
          p[5]=hundreds;p[6]=ye;p[7]=la;
        }
        const d=48+tens-hundreds*10;
        ye=tens?Math.imul(p[6]^d,2654435761):p[6];
        la=tens?Math.imul(p[7]^d,1597334677):p[7];
        p[2]=tens;p[3]=ye;p[4]=la;
      }
      const digit=48+n-tens*10;
      ye=Math.imul(p[3]^digit,2654435761);la=Math.imul(p[4]^digit,1597334677);
      ye=Math.imul(ye^124,2654435761);la=Math.imul(la^124,1597334677);
      ye=Math.imul(ye^(48+i),2654435761);la=Math.imul(la^(48+i),1597334677);
    }else{
      ye=p[0];la=p[1];const suffix=`${n}|${i}`;
      for(let j=0;j<suffix.length;j++){const c=suffix.charCodeAt(j);ye=Math.imul(ye^c,2654435761);la=Math.imul(la^c,1597334677)}
    }
    ye=Math.imul(ye^ye>>>16,2246822507)^Math.imul(la^la>>>13,3266489909);la=Math.imul(la^la>>>16,2246822507)^Math.imul(ye^ye>>>13,3266489909);return (4294967296*(2097151&la)+(ye>>>0))/9007199254740992};
  fn._seedTag=K.join(',')+'|'+seed;return fn;}

function ownCnt(mega,g,sh){const v=((mega||{})[sh?'s':'g']||{})[g];return Array.isArray(v)?(+v[0]||0)+(+v[1]||0):(+v||0)}
function predictGem(R,prefix,tag,gems,rate,n,mega,shinyFirst,slotShiny,maxHits=2){
  if(!R)return null;const open=gems.filter(g=>!(ownCnt(mega,g,false)&&ownCnt(mega,g,true)));if(!open.length)return null;
  const hits=[];let simG={...(mega&&mega.g||{})},simS={...(mega&&mega.s||{})};
  const own=(g,sh)=>ownCnt({s:simS,g:simG},g,sh)>0;
  for(let k=n;k<n+50000&&hits.length<maxHits;k++){
    if(R(prefix+tag,k,0)>=rate)continue;
    const pool=open.filter(g=>!(own(g,false)&&own(g,true)));if(!pool.length)break;
    const g=pool[Math.min(pool.length-1,Math.floor(R(prefix+tag,k,1)*pool.length))];
    const sh=own(g,false)?true:own(g,true)?false:R(prefix+tag,k,slotShiny)<shinyFirst;
    hits.push({left:k-n+1,at:k,g,sh});
    if(sh)simS[g]=(simS[g]|0)+1;else simG[g]=(simG[g]|0)+1;
  }
  return hits.length?{n,hits,next:hits[0],after:hits[1]||null}:null}
function spotChance(rate,dry){return Math.min(1,rate+Math.max(0,dry+1-30)*.005)}
function raidChance(rate,dry,sh,fixed){return fixed?rate:Math.min(1,rate+Math.max(0,dry+1-(sh?5:30))*.01)}
function predictSpot(R,gem,rate,n,mega,shinyFirst){
  if(!R)return null;if(ownCnt(mega,gem,false)&&ownCnt(mega,gem,true))return null;
  const hits=[];let hasN=ownCnt(mega,gem,false)>0,hasS=ownCnt(mega,gem,true)>0;
  let dry=mega?.qd?.[gem]??(hasN||hasS?0:n);
  for(let k=n;k<n+50000&&hits.length<(ownCnt(mega,gem,false)||ownCnt(mega,gem,true)?1:2);k++){
    if(R('spot:'+gem,k,0)>=spotChance(rate,dry)){dry++;continue}
    dry=0;
    const sh=hasN?true:hasS?false:R('spot:'+gem,k,1)<shinyFirst;
    hits.push({left:k-n+1,at:k,g:gem,sh});
    if(sh)hasS=true;else hasN=true;
  }
  return hits.length?{n,hits,next:hits[0],after:hits[1]||null}:null}
function predictRaid(R,key,n,gemRate,shinyRate,mega,forcedShiny,fixed=false){
  if(!R)return null;
  const hasN=ownCnt(mega,key,false)>0,hasS=ownCnt(mega,key,true)>0;
  let stone=null,nextN=null,nextS=null,shinyBoss=null;
  let normal=hasN,shiny=hasS;
  const dry={n:mega?.dry?.[key]?.n??n,s:mega?.dry?.[key]?.s??Math.floor(n*shinyRate)};
  for(let k=n;k<n+50000;k++){
    const sh=!!forcedShiny||normal||R('mraid:'+key,k,0)<shinyRate;
    if(sh&&!shinyBoss)shinyBoss={left:k-n+1,at:k};
    if((normal||forcedShiny)&&shiny&&shinyBoss)break;
    if(sh?shiny:normal)continue;
    const col=sh?'s':'n';
    if(R('mraid:'+key,k,1)>=raidChance(gemRate,dry[col],sh,fixed)){dry[col]++;continue}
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
    // Unown letters are separate special encounters. The size variants
    // and Hoopa Unbound are ordinary forms despite their high IDs.
    if(base!==201&&have.has(id)&&(!species.sp?.[id]?.m||base===710||base===711||base===720))have.add(base);
  }
  return have;
}
function wildRegionDone(region,registered){
  if(!region)return false;
  if(Number.isInteger(region.lo)&&Number.isInteger(region.hi)&&region.lo<=region.hi){
    for(let id=region.lo;id<=region.hi;id++)if(!registered.has(id))return false;
    return true;
  }
  return !!region.ids?.length&&region.ids.every(id=>registered.has(+id));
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
const questById=new Map(rotomRoutes.map(rule=>[rule.id,rule.key]).concat([[442,'spiritomb'],[636,'egg:636'],[610,'axew-nest'],[611,'axew-nest']]));
function wildGifts(gifts){return Object.fromEntries([...questById.values()].filter(key=>gifts?.[key]).map(key=>[key,true]))}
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
function eventSignature(snap,kind){
  if(!snap?.mons)return '';
  let row=eventInputs.get(snap);
  if(!row){
    const base=inputHash(JSON.stringify([snap.seed,snap.dexShiny,snap.dexCaught,
      snap.mons.map(m=>[m.u,m.i,m.l,m.r,!!m.s,m.taste,m.b,m.w||'box',m.s?m.c:null,m.s?m.o:null])]));
    row={bloc:base+'|'+(snap.bloc?.played||'')+'|'+(snap.bloc?.runs??''),candy:base+'|'+inputHash(JSON.stringify([snap.story?.unlocked,snap.story?.badges,
      snap.candy?.runs,snap.candy?.last,+snap.training?.speed||1]))};
    eventInputs.set(snap,row);
  }
  return row[kind]&&ugDate()+":10:"+row[kind];
}
function ugDexLimit(story){
  if(!story||!Number.isInteger(story.unlocked))return null;
  for(const [end,badge,cap] of [[100,'Maître Kalos',721],[82,'Maître Unys',649],[64,'Maître Sinnoh',493],[47,'Maître Hoenn',386],[29,'Maître Johto',251]]){
    if(story.unlocked>end||story.badges?.includes(badge)||end===100&&story.paid?.includes('100:Dianthéa'))return cap;
  }
  return 151;
}
// A bay may still be set to a different floor than the suggested trip.
// A dispatch can change between the preview and the save. Compare the
// ordered trio, combat stats, start floor and trainer before counting a run.
function ugOwner(s){
  return s?.seed?inputHash(JSON.stringify([s.seed.since,s.seed.id])):null;
}
function ugTeamKey(team){
  if(team.length!==3||team.some(m=>!m))return null;
  return inputHash(JSON.stringify(team.map(m=>[String(m.u),m.i,m.l,m.r,m.s,m.taste,m.b])));
}
function ugPair(row,slot,snap,now=Date.now()){
  if(!row||!row.owner||row.owner!==ugOwner(snap)||row.bay!==+slot?.bay||
     row.b!==slot.theme||row.from!==slot.from||slot.rc!=null||!slot.trip||
     !(slot.start>=row.at&&slot.start-row.at<900000&&slot.end>slot.start)||
     !Array.isArray(slot.mons)||slot.mons.length!==3||!row.team)return null;
  const team=slot.mons.map(u=>snap.mons.find(m=>String(m.u)===String(u)));
  if(row.team!==ugTeamKey(team))return null;
  const reach=slot.trip.reach;
  return {id:inputHash([row.owner,row.bay,slot.start,row.team].join('|')),b:row.b,from:row.from,
    end:slot.end,done:now>=slot.end,reach,complete:slot.trip.complete,passed:slot.trip.passed,
    ...(Number.isFinite(row.expectedGeodes)&&Number.isInteger(slot.loot?.direct)?
      {expectedGeodes:Math.round(row.expectedGeodes*10)/10,actualGeodes:slot.loot.direct}:{}),
    range:row.range,estimate:row.estimate,
    ...(row.seconds>0?{expectedSeconds:Math.round(row.seconds),actualSeconds:Math.round((slot.end-slot.start)/1000)}:{}),
    inside:reach>=row.range[0]&&reach<=row.range[1],delta:reach-row.estimate};
}
function ugSelection(snap,roster,bay,theme,start,plan){
  const ids=snap.eventTeams?.['under:'+bay];
  if(!theme||!roster.canPick(theme,bay)||!roster.valid(ids,bay)||![1,25,50,75,100,150].includes(start))return null;
  const uids=ids.map(u=>roster.byUid.get(String(u)).u);
  if(plan?.b===theme&&plan.start===start&&uids.every((u,i)=>String(u)===String(plan.team[i])))return null;
  const job={k:'cur',theme,uids,start,preview:true};
  return {job,key:roster.stamp()+'|'+JSON.stringify(job)};
}
const ugGoals=Object.freeze({legend:'传说宝石',direct:'传说晶洞',mega:'至尊晶洞',geode2:'稀有晶洞',geode1:'少见晶洞',geode0:'普通晶洞',
  shards:'碎片',money:'金币',rare:'神奇糖果',exp:'经验糖果',berry:'树果',evo:'进化道具',fossil:'化石',plate:'石板',value:'综合折价',depth:'冲层'});
const ugGoal=s=>s?.ugGoal==='mega'&&s.story&&G.PCP.stoneCheck(null,'',s).block?'legend':Object.hasOwn(ugGoals,s?.ugGoal)?s.ugGoal:'legend';
function ugAmount(goal,n){
  const value=Number(n)||0;
  return ['value','money'].includes(goal)?Math.round(value).toLocaleString('zh-CN'):goal==='depth'?value.toFixed(1)+' 层':(value>0&&value<.005?'不到 0.01':value.toFixed(2))+(['legend','rare','exp'].includes(goal)?' 颗':goal==='plate'?' 块':goal==='shards'?' 片':' 个');
}
function ugRoster(snap,day=ugDate()){
  const under=snap?.under||{},slots=under.slots||[],mons=snap?.mons||[];
  const current=!!day&&under.day===day&&!!under.used&&Array.isArray(under.regionBlocked);
  const extra=Math.max(0,Math.min(3,+under.extra||0)),size=Math.max(1+extra,slots.length);
  const perDay=8+Math.min(2,extra),runs=current?Math.max(0,perDay-(+under.sent||0)):0;
  const active=new Set(slots.map(slot=>slot.bay).filter(bay=>Number.isInteger(bay)&&bay>=0&&bay<size));
  const away=new Set(slots.flatMap(slot=>slot.mons||[]).map(String));
  const candy=new Set((snap?.candy?.run?.mons||[]).map(String)),blocked=new Set((under.regionBlocked||[]).map(String));
  const reserved=new Map(),themes=new Map();
  for(let bay=0;bay<size;bay++){
    if(active.has(bay))continue;
    const theme=under.next?.[bay];
    if(theme)themes.set(theme,themes.has(theme)?null:bay);
    for(const uid of snap?.eventTeams?.['under:'+bay]||[]){
      const key=String(uid),other=reserved.get(key);
      reserved.set(key,other!=null&&other!==bay?-1:bay);
    }
  }
  const byUid=new Map(mons.filter(mon=>mon.u!=null).map(mon=>[String(mon.u),mon]));
  const bayOf=theme=>themes.get(theme)??null;
  const canPick=(theme,bay)=>runs>0&&(bay==null||(bay>=0&&bay<size&&!active.has(bay)&&(!under.next?.[bay]||under.next[bay]===theme)));
  function reason(uid,bay){
    const key=String(uid),mon=byUid.get(key);
    if(!mon)return '存档里找不到';
    if(!current)return '等待今日地下记录同步';
    if(away.has(key)||/^under\d+$/.test(mon.w))return under.used[key]?'在地下通道 · 今天已经出发过了':'在地下通道，尚未领回';
    if(mon.w==='pension')return '在培育屋';
    if(mon.w==='candy'||candy.has(key))return '在糖果工厂';
    if(mon.w!=='box')return '外出中';
    if(blocked.has(key))return '地区联结限制';
    const owner=reserved.get(key);
    if(owner===-1)return '已在其他地下队伍中';
    if(owner!=null&&owner!==bay)return '已在地下队伍 '+(owner+1)+' 中';
    if(under.used[key])return '今天已经出发过了';
    return null;
  }
  const can=(uid,theme)=>runs>0&&!reason(uid,bayOf(theme));
  const pools=new Map();
  function pool(theme){
    const bay=bayOf(theme);
    if(!pools.has(bay))pools.set(bay,runs?[...byUid.values()].filter(mon=>!reason(mon.u,bay)):[]);
    return pools.get(bay);
  }
  const valid=(team,bay)=>runs>0&&Array.isArray(team)&&team.length===3&&new Set(team.map(String)).size===3&&team.every(uid=>!reason(uid,bay));
  let signature;
  function stamp(){
    if(!signature)signature='ug81:'+inputHash(JSON.stringify([ugGoal(snap),ugDexLimit(snap?.story),day,under.day,current,under.used,under.sent,extra,under.best,under.shown,under.next,
      slots.map(slot=>[slot.bay,slot.theme,slot.mons,slot.from||1]),[...reserved],[...candy],[...blocked],snap?.dexShiny||[],snap?.dexCaught||[],
      mons.map(mon=>[mon.u,mon.i,mon.l,mon.r,!!mon.s,mon.c,!!mon.o,mon.w,mon.taste,mon.b||null]) ]));
    return signature;
  }
  function matches(entry,tag){
    const result=entry?.res;
    if(!current||!result||result.err||entry.stale||entry.tag!==tag||result.ugSig!==stamp())return false;
    if(result.none)return true;
    if(tag.startsWith('ug|'))return valid(result.team,bayOf(tag.slice(3)));
    if(tag!=='ugday')return true;
    const plan=result.plan;
    if(result.route){
      const ids=result.route.flatMap(row=>row.team.map(String));
      if(result.route.length!==runs||new Set(ids).size!==ids.length||result.route.some(row=>row.team.length&&!valid(row.team,row.bay)))return false;
    }
    if(!Array.isArray(plan)||plan.length>runs||!plan.every(item=>item&&valid(item.team,bayOf(item.b))))return false;
    if(new Set(plan.flatMap(item=>item.team.map(String))).size!==3*plan.length)return false;
    return Object.entries(result.zoneExcl||{}).every(([theme,item])=>!item||valid(item.team,bayOf(theme)))&&
      (result.future||[]).every(step=>Object.values(step.teams||{}).every(item=>!item||valid(item.team,null)));
  }
  function itinerary(result,names,member,changeMinutes=0){
    const goal=result.goal||"value",reward=n=>ugAmount(goal,n);
    const route=result.route,rounds=new Map();let floors=0,seconds=0;
    const duration=value=>Math.floor(value/3600)+'时'+Math.floor(value%3600/60)+'分';
    const amount=value=>Math.round(value).toLocaleString('zh-CN');
    for(const slot of slots)rounds.set(0,Math.max(rounds.get(0)||0,slot.rc?0:((slot.end||0)-Date.now())/1000));
    const lines=route.map(row=>{
      const label='第'+row.number+'场 · '+(row.bay+1)+'号位 · '+(row.b?names[row.b]||row.b:'待抽（'+Object.keys(row.odds).map(key=>names[key]||key).join('/')+'）');
      if(!row.team.length)return label+' · 未排满，请检查可用队员、占用和模拟数据';
      floors+=row.cleared;seconds+=row.seconds;rounds.set(row.wave,Math.max(rounds.get(row.wave)||0,row.seconds));
      const clearedFloor=Math.round(row.floor),koFloor=Math.min(1000,clearedFloor+1),passed=Math.max(0,clearedFloor-row.start+1);
      const endTxt=row.range?'预计到 '+row.range[0]+'–'+row.range[1]+' 层（中间 80%）':clearedFloor>=1000?'预计打通 1000 层（通过 '+passed+' 层）':'预计第'+koFloor+'层倒下（通过 '+passed+' 层）';
      const alt=row.alternative;
      const rate=row.seconds>0?' · 每小时 '+reward(row.value*3600/row.seconds):'';
      const extra=alt?'\n按小时更高 · '+alt.start+' 层出发 · 每小时 '+reward(alt.value*3600/alt.seconds)+' · 约'+duration(alt.seconds):'';
      return label+'\n'+row.team.map((uid,i)=>member(byUid.get(String(uid)))+(row.copyNotes?.[i]?'（'+row.copyNotes[i]+'）':'')).join('、')+'\n从第'+row.start+'层出发 · '+endTxt+' · 预期 '+reward(row.value)+' · 约'+duration(row.seconds)+rate+extra;
    });
    const changes=Math.max(0,[...rounds.values()].filter(t=>t>0).length-1);
    const delay=changes*Math.min(60,Math.max(0,Number(changeMinutes)||0))*60;
    const elapsed=[...rounds.values()].reduce((sum,value)=>sum+value,0)+delay;
    const efficiency=elapsed?' · 每小时约 '+reward(result.income*3600/elapsed):'';
    return ['今天剩余 '+runs+' 场 · 已排 '+route.filter(row=>row.team.length===3).length+' 场 · 预计'+ugGoals[goal]+'合计 '+reward(result.income),'预计通过 '+amount(floors)+' 层 · 累计 '+duration(seconds)+' · 并行约 '+duration(elapsed)+(delay?'（含换队 '+delay/60+' 分）':'')+efficiency,...lines,'按轮收齐再派。待抽按概率估算，揭晓后重排。'].join('\n\n');
  }
  return {day,current,perDay,runs,byUid,bayOf,canPick,reason,can,pool,valid,stamp,matches,itinerary};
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
  if(route.pools&&route.cb){const ph=phase||'day';const wx=(route.indoor||!weather)?'clear':weather;const vk=route.cbs?wildVariantKey(route,t,meta):'';const CB=(vk&&route.cbs&&route.cbs[vk])||route.cb;
    let k=CB[ph+'|'+wx];if(k==null)k=CB[ph+'|clear'];if(k==null)k=0;const rows=questPool(route.pools[k]||[],route,ph,wx,reg,gifts);
    return wildBuffPool(rows.map(r=>({id:+r[0],w:+r[1],min:+r[2],max:+r[3]})),reg,buff)}
  return wildBuffPool(wildActivePool(route.pool,phase,weather),reg,buff)}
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
function upcomingWildNodes(R,wildN,nodes,start,chapter,phase,weather,rate,n=24,W){
  const out=[],pools=new Map(); if(!R||!chapter||!Array.isArray(nodes))return out;
  for(let i=Math.max(0,start|0);i<nodes.length&&out.length<n;i++){
    const node=nodes[i]; if(!node||node.type!=='wild')continue; if(node.roamer)continue; // 游走传说格不耗 nextWild（源码 Za 时 xt=null）
    const route=wildRouteAt(chapter,nodes,i);if(!route)break;
    if(!pools.has(route))pools.set(route,wildPoolOf(route,phase,route.indoor?null:weather(route),chapter.reg));
    const pool=pools.get(route);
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
  const memo=key&&wildNextCache.get(key);
  const ats=memo&&wildN>=memo.start?memo.ats.filter(at=>at>=wildN):[];
  let cur=ats.length?ats[ats.length-1]+1:wildN;
  while(ats.length<limit){
    let k=0;
    while(k<max&&!(R('wild',cur+k,0)<rate))k++;
    if(k>=max)break;
    ats.push(cur+k);
    cur+=k+1;
  }
  if(key&&ats.length){
    if(!memo&&wildNextCache.size>=64)wildNextCache.delete(wildNextCache.keys().next().value);
    wildNextCache.set(key,{start:wildN,ats});
  }
  return ats.slice(0,limit).map(at=>({left:at-wildN+1,at}));
}
// 从章节开头进入时，目标小地图所覆盖的野生序号；训练家不占野生序号。
// 0.4.24：游戏 Da() 进章时按当时的潮汐（每 3 小时涨落：floor(t/3h)%2===0 为退潮）和昼夜跳过 tide/day/night 段，
// 跳过的段不出野生格，不占野生序号。
function wildLowTide(t){return Math.floor((Number.isFinite(+t)?+t:Date.now())/(3*3600e3))%2===0}
function wildIsNight(t){const h=new Date(Number.isFinite(+t)?+t:Date.now()).getHours();return h>=20||h<8}
function wildRouteActive(r,t){if(!r)return false;if(r.tide&&(r.tide==='low')!==wildLowTide(t))return false;if((r.night||r.day)&&wildIsNight(t)!==!!r.night)return false;return true}
const zoneClimates=[{"rain":7,"storm":1.5},{"rain":7,"snow":1,"storm":2},{"rain":9,"storm":2.5},{"rain":8,"snow":2,"storm":2},{"rain":8,"storm":2},{"rain":7,"storm":1.5},{"rain":6,"storm":2},{"rain":10,"storm":2.5},{"rain":2,"snow":1,"storm":0.5},null,null,null,null,null,{"rain":4,"storm":1},{"rain":6,"storm":1.5},{"rain":7,"storm":1.5},{"rain":7,"storm":1.5},{"rain":7,"storm":2},{"rain":2,"storm":0.5},{"rain":7,"snow":1,"storm":2},{"rain":2,"storm":0.5},{"rain":2},{"rain":7,"snow":2,"storm":2},{"rain":4,"snow":2,"storm":1},null,null,null,null,null,{"rain":4,"storm":1.5,"snow":4},{"rain":8,"sun":8,"storm":2},{"rain":5,"sun":3,"storm":1.5},{"rain":6,"sun":6,"storm":2},{"rain":4,"sun":7,"storm":1.5,"ash":4},{"sun":3,"rain":5,"storm":1.5},{"sand":6,"sun":7,"rain":1,"storm":0.5},{"rain":15,"sun":5,"storm":4.5},{"rain":8,"sun":5,"storm":2,"fog":3,"snow":1},{"rain":6,"sun":5,"storm":1.5},{"rain":3,"sun":1,"storm":1},{"rain":12,"sun":4,"storm":4},{"sun":3,"rain":1,"storm":0.5},null,null,null,null,null,{"rain":9,"sun":3.5,"storm":2.5},{"rain":16,"sun":4.75,"storm":5},{"rain":8,"sun":2.5,"snow":4,"storm":1.5},{"rain":12,"sun":3,"storm":1.5,"fog":1},{"rain":20,"sun":5.5,"storm":3,"fog":2},{"fog":6,"rain":6,"sun":1,"snow":2,"storm":1.5},{"sun":2.5,"rain":7,"storm":2.5},{"snow":16,"blizzard":17},{"rain":2,"sun":0.5},{"snow":8,"blizzard":1,"fog":1,"rain":3,"sun":0.5,"storm":1},{"sun":5,"rain":6,"storm":2.5},{"rain":3,"sun":0.5,"storm":1},null,null,null,null,null,{"rain":5,"sun":2.5,"snow":2,"storm":1.5,"ash":3,"sand":4},{"rain":7,"sun":6,"storm":1,"fog":4},{"rain":6,"sun":5,"storm":1},{"rain":10,"sun":3,"storm":2},{"sand":9,"sun":2},{"sand":4,"sun":6,"rain":6,"storm":1},{"rain":4,"storm":1,"sun":1},{"rain":4,"sun":4,"storm":1},{"snow":6,"rain":6,"blizzard":0.6,"sun":1},{"rain":14,"fog":2,"snow":4,"blizzard":0.3,"sun":1,"storm":0.5},{"rain":6,"sun":5,"storm":1},{"rain":2,"sun":2,"storm":0.5},null,null,null,null,null,null,{"rain":19,"sun":19,"storm":5,"fog":4},{"rain":9,"sun":7,"storm":2},{"rain":8,"sun":5,"storm":0.5},{"rain":11,"sun":8,"storm":2.5},{"sun":6,"rain":7,"storm":2.5,"sand":4},{"rain":7,"sun":5,"storm":2},{"sun":7,"rain":4,"storm":1},{"sand":10,"sun":4,"rain":4},{"rain":7,"fog":2,"storm":2,"sun":1},{"rain":9,"sun":5,"storm":1,"snow":4,"blizzard":1},{"rain":4,"sun":2},{"rain":13,"sun":3,"snow":3,"storm":1.5,"fog":4},{"fog":3,"rain":6,"sun":3,"storm":1},null,null,null,null,null,{"rain":4,"sun":3,"storm":0.5}];
const zoneTerrain={forest:[151,251,386,640,492,49201],mountain:[250,483,484,643,644,384],beach:[494],prairie:[645,64101,64201,64501]};
function zoneChance(key){
  let hash=2166136261;
  for(const char of key)hash=Math.imul(hash^char.charCodeAt(0),16777619);
  hash=Math.imul(hash^(hash>>>16),2246822507);
  hash=Math.imul(hash^(hash>>>13),3266489909);
  return ((hash^(hash>>>16))>>>0)/4294967296}
function chapterSky(chapter,slot,night,climate){
  const key='ch'+chapter;
  let streak=0;
  while(streak<64&&zoneChance(key+'|'+(slot-streak))<0.54)streak++;
  if(streak%2===0)return null;
  const choices=Object.entries(climate).filter(([name])=>!night||name!=='sun');
  let roll=zoneChance(slot+'|'+key)*choices.reduce((total,entry)=>total+entry[1],0);
  return choices.find(entry=>(roll-=entry[1])<=0)?.[0]||null}
// DAYTIME uses the device clock. The UI always formats absolute times in UTC+8.
function wildPhaseAt(t=Date.now()){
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
const firstEvents=[...rotomRoutes,{...huntRoutes.find(r=>r.id===442),place:'灵魂之塔'}];
const soulDex=[92,93,94,200,429,302,353,354,355,356,477,292,425,426,478,479];
// A second '?' only matters next to the matching one-time encounter.
function eventPair(rule,nodes,i){
  if(![47901,47903,47904,47905].includes(rule.id))return false;
  return [nodes[i-1],nodes[i+1]].some(n=>n?.name===rule.route&&!n.chapterBoss&&!n.phenom&&!n.legend&&!n.raid&&
    (['item','berry','gift','static','riddle'].includes(n.type)||n.type==='wild'&&n.special));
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
  if(!repeat&&rule.id===442){
    if(soulDex.some(id=>!registered(id)))return stop('鬼盆栽还缺幽灵图鉴');
    if(!(s.items?.soul>=108))return stop('鬼盆栽需要 108 个灵魂');
  }else if(!repeat&&rule.id!==479&&!registered(479))return stop('先捕获普通洛托姆');
  const sky=rotomWeather(rule.chapter,rule.route,now,s.roam);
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
const huntNames=new Map([...spotNames,...gardenNames,...wildSpecialNames,...huntExtras.map(([id,name])=>[id,name]),[479,'普通洛托姆'],[20126,'未知图腾 ！'],[20127,'未知图腾 ？'],
  [71003,'特大南瓜精'],[71002,'大尺寸南瓜精'],[71001,'小尺寸南瓜精'],[113,'吉利蛋'],[235,'图图犬']]);
const huntBerry={'starf-berry':'shiny','nanab-berry':'rare','bluk-berry':'rare','enigma-berry':'dex','razz-berry':'capture','golden-razz-berry':'capture'};
function huntActive(s,fam,now){
  const b=s.buffs?.[fam];
  return b&&b.until>now&&!(b.side==='from'&&s.linkSide==='to')?b:null;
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
// Incremental exact scan. Cache only shiny rolls, so a weather or dex change
// rebuilds the affected pools without hashing millions of ordinary encounters.
function huntSearch(W,species,s,id,now,cache,budget=16000){
  const n=s.wildN;
  if(huntBlock(s,id))return {wait:true};
  if((cache.hit||cache.noOptions)&&cache.snapshot===s&&cache.id===id&&cache.n===n&&now>=cache.built&&now<cache.validUntil)return cache.hit||{wait:true};
  cache.noOptions=false;
  cache.snapshot=s;cache.id=id;cache.built=now;
  const R=mkRoll(W.key,s.seed.since,s.seed.id);
  const available=k=>s.items?.[k]>0||huntActive(s,huntBerry[k],now)?.key===k;
  const inventory=Object.keys(huntBerry).filter(available);
  const rules=huntRoutes.filter(r=>r.id===id&&r.chapter<=s.story.unlocked);
  const regs=[...new Set(rules.map(r=>W.ch.find(c=>c.i===r.chapter)?.reg))];
  const owned=wildRegistered(species,s);
  const rates=regs.map(reg=>wildRate(W.shinyRate,wildRegionDone(species.regions[reg],owned),1));
  const factor=available('starf-berry')?2:1,ceiling=Math.max(...rates)*factor;
  const token=R._seedTag+'|'+ceiling;
  if(cache.token!==token||n<cache.n||n>cache.next){
    Object.assign(cache,{token,next:n,rolls:[],signature:null});
  }
  cache.n=n;
  const signature=JSON.stringify([id,inventory,rates,rules.length,Math.floor(now/3600000),wildPhaseAt(now),new Date(now).getTimezoneOffset(),
    regs.map(reg=>s.dexHere?.[reg]),s.wildGifts,s.roam]);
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
      for(const win of rotomSlots(rule,start,s.roam,(end-start)/3600000,true)){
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
  if(now<win.start||now+90000>=win.end||rotomWeather(ch.i,rule.route,now,s.roam)!==win.sky||wildPhaseAt(now)!==win.phase)return hold();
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
function rotomWeather(chapter,name,time,roam){
  const rule=rotomByRoute.get(chapter+'|'+name);
  if(!rule||rule.chapter!==chapter)return undefined;
  if(!rule.climate.length)return 'clear';
  const override=wildRoamWeather(roam,chapter,time);
  if(override)return override;
  if(chapter===37&&name==='Route 120'&&raidHour('absolite',time))return 'storm';
  const raw=chapterSky(chapter,Math.floor(time/3600000),wildIsNight(time),zoneClimates[chapter]);
  if(rule.spot!=null&&raw==='storm'&&!rule.climate.includes('storm'))return 'rain';
  if((chapter===92||rule.spot!=null&&!rule.climate.includes('snow'))&&(raw==='snow'||raw==='blizzard'))return 'rain';
  return rule.climate.includes(raw)?raw:'clear';
}
function rotomSlots(rule,now,roam,hours,split,limit=Infinity){
  const rows=[],hour=3600000,until=now+hours*hour;
  const expires=Object.values(roam?.at||{}).filter(x=>+x?.ch===rule.chapter&&+x.until>now).map(x=>+x.until);
  for(let t=now;t<until;){
    let end=Math.min(until,(Math.floor(t/hour)+1)*hour);
    for(const due of expires)if(due>t&&due<end)end=due;
    const phase=wildPhaseAt(t),sky=rotomWeather(rule.chapter,rule.route,t,roam);
    if(rotomActive(rule,phase,sky)){
      const last=rows.at(-1);
      if(last&&last.end===t&&(!split||last.sky===sky&&last.phase===phase&&wDayParis(last.start)===wDayParis(t)))last.end=end;
      else rows.push({start:t,end,sky,phase});
    }else if(rows.length>=limit)break;
    t=end;
  }
  return rows;
}
function rotomSchedule(rule,now=Date.now(),roam){
  const slots=rotomSlots(rule,now,roam,90*24,false,4);
  const current=slots[0]?.start===now?{end:slots.shift().end}:null;
  return {current,upcoming:slots.slice(0,3).map(({start,end})=>({start,end}))};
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
  const key=JSON.stringify([R._seedTag,targets.map(r=>r.id),base,hour,new Date(now).getTimezoneOffset(),snap.wildGifts,snap.story?.unlocked,snap.dexHere?.sinnoh,snap.roam]);
  if(R._seedTag&&rotomCache?.key===key&&rotomCache.W===W&&rotomCache.n<=n&&n<=rotomCache.first&&now>=rotomCache.now&&now<rotomCache.until)return rotomCache.rows;
  const rows=targets.map(rule=>{
    const chapter=W.ch.find(c=>c.i===rule.chapter&&c.reg==='sinnoh');
    const route=chapter?.routes.find(r=>r.nm===rule.route);
    const status=!route?'unknown':snap.story?.unlocked<rule.chapter?'chapter':snap.wildGifts[rule.key]?'ready':'quest';
    const slots=rotomSlots(rule,now,snap.roam,14*24,true);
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
function zoneWeather(chapter,time,night,roam){
  const slot=Math.floor(time/3600000);
  const override=chapter===40?(slot%2?'sun':'storm'):wildRoamWeather(roam,chapter,time);
  const result={},sinnoh=chapter>=48&&chapter<66;
  for(const [terrain,ids] of Object.entries(zoneTerrain)){
    const local={forest:{rain:3,sun:1,storm:0.5},mountain:{rain:2,sun:1,snow:sinnoh?2:1,storm:0.5},beach:{sun:3,rain:1,storm:0.5},prairie:{rain:2,sun:2,storm:0.5}}[terrain];
    if(chapter<31)delete local.sun;else if(sinnoh)local.sun*=0.5;
    const picked=override||chapterSky(chapter,slot,night,zoneClimates[chapter]||local);
    if(!picked)return null;
    const translated={snow:['rain'],blizzard:['snow','rain'],storm:['rain','snow'],rain:['snow']};
    const weather=override||[picked,...(translated[picked]||[])].find(name=>local[name]&&!(night&&name==='sun'));
    if(weather)for(const id of ids)result[id]=weather}
  return Object.keys(result).length?result:null}
function wildRoamSlim(R){if(!R||typeof R!=='object')return null;const at={};for(const [id,v] of Object.entries(R.at||{}))if(v&&Number.isInteger(+v.ch)&&Number.isFinite(+v.until))at[id]={ch:+v.ch,until:+v.until};return {at,caught:Array.isArray(R.caught)?R.caught.map(Number):[]}}
// 游走传说停在这一章时，游戏天气被它覆盖（ROAMING.WEATHER，Roaming.weatherAt → WEATHER.Oa 的 ca()）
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
function wildLockTargetSpecies(R,W,ch,lock,phase,wx,t){
  if(!R||!W||!ch||!lock||!Number.isInteger(lock.at))return null;
  const routes=ch.routes||[];
  const rt=(Number.isInteger(lock.part)&&lock.part>=1&&routes[lock.part-1]&&routes[lock.part-1].nm===lock.nm)?routes[lock.part-1]:routes.find(r=>r.nm===lock.nm);
  if(!rt)return null;
  const pool=wildPoolOf(rt,phase||'day',rt.indoor?null:(wx||null),ch.reg,t);
  const sp=pickWildAt(R,lock.at,pool,ch.myth||(W.myth&&W.myth[ch.reg]),W.mew||3e-4);
  if(!sp)return null;
  wildDecorate(R,W,sp,lock.at,ch.reg);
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
    if(!a.why&&activeWild&&a.battleWk===at&&!(a.ch===lock.ci&&a.nodeName===lock.nm)&&win.min<=1){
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
function wildLockNormalize(raw,wildData,snap){
  if(!raw||typeof raw!=='object')return null;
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
    ...(Number.isInteger(raw.period)&&raw.period>=0&&raw.period<20?{period:raw.period}:{}),
    rate:Number.isFinite(+raw.rate)&&+raw.rate>0?+raw.rate:null,
    seenBattleAt:Number.isFinite(+raw.seenBattleAt)?+raw.seenBattleAt:null,
    armedWildN:Number.isInteger(+raw.armedWildN)?+raw.armedWildN:null
  };
}
function wildLockReconcile(rawLock,snap,wildData,speciesData,opt){
  opt=opt||{};
  const now=Number.isFinite(+opt.now)?+opt.now:Date.now();
  const margin=Math.max(1,(+opt.margin||3)|0);
  const lock=wildLockNormalize(rawLock,wildData,snap);
  if(!lock)return null;
  const spName=id=>(speciesData&&speciesData.sp&&speciesData.sp[id]&&speciesData.sp[id].n)||(typeof opt.nameOf==='function'&&opt.nameOf(id))||(id!=null?('#'+id):'目标异色');
  const who=spName(lock.id);
  const ch=wlFindChapter(wildData,lock.ci,lock.reg,lock.label);
  const chLabel=(ch&&ch.label)||lock.label||'目标章节';
  const place=chLabel+'第 '+lock.part+' 段野生区';
  if(!ch){
    return {status:'hold',action:'none',unlock:false,reason:'',guide:null,lockPatch:null,left:null,wait:null,gap:null,yieldAR:true,blockManualReset:false,
      hudText:'✨ 已锁定 '+who+'（等待章节数据…）',hudSub:place,panelText:'正在加载章节数据，锁定保持中。'};
  }
  if(!snap||!snap.rst||!Number.isInteger(snap.wildN)){
    return {status:'hold',action:'none',unlock:false,reason:'',guide:null,lockPatch:null,left:null,wait:null,gap:null,yieldAR:true,blockManualReset:false,
      hudText:'✨ 已锁定 '+who+'（等待存档同步…）',hudSub:place,panelText:'正在等待存档同步（通关/切图/刷新中），锁定保持中。'};
  }
  const snapSeed=snap.seed&&(snap.seed.since!==''||snap.seed.id!=='')?(snap.seed.since+':'+snap.seed.id):'';
  if(lock.seed&&snapSeed&&lock.seed!==snapSeed){
    const reason='检测到存档已切换为其他训练家，原野生异色锁定（'+who+'）已失效';
    return {status:'expired',action:'unlock_expired',unlock:true,reason,guide:null,lockPatch:null,left:null,wait:0,gap:0,yieldAR:false,blockManualReset:false,
      hudText:'⚠️ 锁定已解除：存档已切换',hudSub:reason,panelText:reason};
  }
  if(Number.isInteger(snap.story?.unlocked)&&ch.i>snap.story.unlocked){
    const reason=chLabel+'未解锁，已跳过'+who;
    return {status:'expired',action:'unlock_expired',unlock:true,reason,guide:null,lockPatch:null,left:null,wait:0,gap:0,yieldAR:false,blockManualReset:false,hudText:reason,hudSub:place,panelText:reason};
  }
  const a=snap.rst,at=lock.at,left=at-snap.wildN+1;
  const spMatch=actualId=>{if(actualId==null||lock.id==null)return true;const aid=+actualId,lid=+lock.id,lf=lock.formId!=null?+lock.formId:lid;if(aid===lid||aid===lf)return true;const sp=speciesData&&speciesData.sp;const b1=(sp&&sp[aid]&&sp[aid].b)||aid,b2=(sp&&sp[lid]&&sp[lid].b)||lid;return b1===b2};
  const caughtMon=Array.isArray(snap.mons)?snap.mons.find(m=>m&&!m.o&&!m.ot&&(m.s||m.shiny)&&m.wk===at):null;
  const inTargetShiny=!!(a.battleWk===at&&a.battleShiny&&a.ch===ch.i&&a.nodeName===lock.nm&&!a.why);
  const inWrongShiny=inTargetShiny&&a.battleEnemyId!=null&&!spMatch(a.battleEnemyId);
  if(inWrongShiny){
    const actualName=spName(a.battleEnemyId);
    const reason='⚠️ 当前遇到的异色是 '+actualName+'，不是原锁定的 '+who+'（'+place+'），锁定已自动解除';
    return {status:'expired',action:'unlock_expired',unlock:true,reason,guide:{state:'done',left},lockPatch:null,left:0,wait:0,gap:0,yieldAR:false,blockManualReset:false,
      hudText:'⚠️ 实出 '+actualName+'（非目标 '+who+'）',hudSub:place+' · 锁定已解除',panelText:reason};
  }
  const caughtTarget=!!caughtMon&&+caughtMon.i===+(lock.formId??lock.id);
  if(caughtMon&&!spMatch(caughtMon.i)){
    const actualName=spName(caughtMon.i);
    const reason='⚠️ 第 '+at+' 只野生异色实际出的是 '+actualName+'，不是原锁定的 '+who+'（'+place+'），锁定已解除';
    return {status:'expired',action:'unlock_expired',unlock:true,reason,guide:{state:'done',left},lockPatch:null,left:0,wait:0,gap:0,yieldAR:false,blockManualReset:false,
      hudText:'⚠️ 实出 '+actualName+'（非目标 '+who+'）',hudSub:place+' · 锁定已解除',panelText:reason};
  }
  const settledAfterSeen=!!(lock.seenBattleAt&&(!a.battle||a.battleWk!==at)&&snap.wildN>at);
  const settledAfterArmed=!!(lock.armedWildN===at&&a.ch===ch.i&&!a.why&&snap.wildN>at&&(!a.battle||a.battleWk!==at));
  if(inTargetShiny){
    return {status:'encountered',action:'none',unlock:false,reason:'',guide:{state:'done',left},
      lockPatch:{seenBattleAt:lock.seenBattleAt||now,armedWildN:at},left:0,wait:0,gap:0,yieldAR:true,blockManualReset:true,
      hudText:'✨ 目标异色 '+who+' 已出现！（战斗结算中）',hudSub:place+' · 请留在本章等待结算',
      panelText:'目标异色 '+who+' 已出现，正在战斗结算中，请留在本章，结算后将自动解除锁定。'};
  }
  if(caughtTarget||settledAfterSeen||settledAfterArmed){
    // A battle can finish without a successful throw. An armed route alone doesn't prove an encounter.
    const outcome=caughtTarget?'caught':settledAfterSeen&&Array.isArray(snap.mons)&&!caughtMon?'uncaught':'pending';
    const result=outcome==='caught'?'✅ 已捕获 '+who:outcome==='uncaught'?'⚠️ 遇到 '+who+'，未捕获':'🔎 '+who+' 捕获待确认';
    const reason=result+'（'+place+'）';
    return {status:'settled',outcome,result,action:'unlock_settled',unlock:true,reason,guide:{state:'done',left},lockPatch:null,left:0,wait:0,gap:0,yieldAR:false,blockManualReset:false,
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
  const basePatch=(!lock.seed&&snapSeed)||(lock.label!==ch.label)||(lock.reg!==ch.reg)?{seed:lock.seed||snapSeed,label:ch.label,reg:ch.reg,part:lock.part}:null;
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
      if(!prev||((+n.updatedAt||+n.createdAt||0)>=(+prev.updatedAt||+prev.createdAt||0)))byAt.set(n.at,n);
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
    owner:p.owner,off:p.off===true,skip:autoTargets.filter(id=>Array.isArray(p.skip)&&p.skip.includes(id))}));
  return {v:1,updatedAt,items,...(prefs.length?{prefs}:{}),...(wishes.length?{wishes}:{})};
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
  return (+b.updatedAt||0)>=(+a.updatedAt||0)?b:a;
}
function wildLockQueueAdd(rawQueue,rawItem,wildData,snap,opt){
  opt=opt||{};
  const now=Number.isFinite(+opt.now)?+opt.now:Date.now();
  const q=wildLockQueueNormalize(rawQueue,wildData,snap);
  const item=wildLockNormalize(rawItem,wildData,snap);
  const prevActive=wildLockQueueActive(q);
  if(!item)return {queue:q,added:false,duplicate:false,replaced:false,replacedItem:null,active:prevActive,activeChanged:false,index:-1,item:null,reason:'无效目标'};
  item.updatedAt=now;
  if(Number.isSafeInteger(snap?.wildN)&&snap.wildN>=0&&snap.wildN<=item.at)item.startN=snap.wildN;
  if(!item.createdAt)item.createdAt=now;
  const exactIdx=q.items.findIndex(x=>x.at===item.at&&x.ci===item.ci&&x.nm===item.nm&&(x.part||1)===(item.part||1)&&x.id===item.id&&(x.formId??x.id)===(item.formId??item.id));
  if(exactIdx>=0){
    return {queue:q,added:false,duplicate:true,replaced:false,replacedItem:null,active:prevActive,activeChanged:false,index:exactIdx,item:q.items[exactIdx],reason:'该目标已在队列第 '+(exactIdx+1)+' 期'};
  }
  const sameAtIdx=q.items.findIndex(x=>x.at===item.at);
  const nextItems=q.items.slice();
  let replacedItem=null;
  if(sameAtIdx>=0){
    replacedItem=nextItems[sameAtIdx];
    nextItems[sameAtIdx]=item;
  }else{
    nextItems.push(item);
  }
  const sorted=wildLockQueueTagStatus(wildLockQueueSort(nextItems));
  const nextQueue={...q,updatedAt:now,items:sorted};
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
  const nextQueue={...q,updatedAt:now,items:sorted};
  const nextActive=wildLockQueueActive(nextQueue);
  const activeChanged=prevActive?.uid!==nextActive?.uid||prevActive?.formId!==nextActive?.formId||prevActive?.part!==nextActive?.part;
  return {queue:nextQueue,removed,active:nextActive,activeChanged};
}
// Timed encounters keep their absolute positions. A target with no available
// period is a request to search after those encounters, never a fake counter.
// Queue preferences are trainer-specific. A manual request may intentionally
// repeat a shiny. Auto entries only cover the first shiny of each exact form.
const autoTargets=[479,47901,47902,47903,47904,47905,442,20126,20127,71003,71002,71001,636,610,412,41201,41202];
function shinyOwned(s){
  const a=new Set(s.dexShiny||[]);
  for(const m of s.mons||[])if(m.s||m.shiny)a.add(+m.i);
  return a;
}
function autoPref(q,s){
  return q.prefs?.find(p=>p.owner===JSON.stringify(s.seed))||{owner:JSON.stringify(s.seed),off:false,skip:[]};
}
function setAutoPref(q,s,patch){
  const p={...autoPref(q,s),...patch};
  return {...q,prefs:[...(q.prefs||[]).filter(x=>x.owner!==p.owner),p]};
}
const encounterCache=new WeakMap();
function encounterBest(W,front){
  let cached=encounterCache.get(W);
  if(cached?.front===front)return cached.best;
  const best=new Map();
  for(const c of W.ch)if(c.i<=front)for(const r of c.routes)if(r.wild){
    const rule=rotomRoutes.find(x=>x.band&&x.route===r.nm&&x.chapter===c.i);
    for(const rows of r.pools||[]){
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
  const eligible=id=>!off&&!skip.includes(id)&&!owned.has(id)&&!huntBlock(s,id);
  const manual=old.filter(w=>w.owner!==owner||!w.auto);
  const reserved=new Set(manual.filter(w=>w.owner===owner).map(w=>w.id));
  const auto=old.filter(w=>w.owner===owner&&w.auto&&eligible(w.id)&&!reserved.has(w.id));
  let created=Math.max(now,(q.updatedAt||0)+1,...old.map(w=>w.created+1));
  const best=encounterBest(W,s.story.unlocked);
  for(const id of autoTargets.slice().sort((a,b)=>(best.get(a)??1)-(best.get(b)??1))){
    if(eligible(id)&&!reserved.has(id)&&!auto.some(w=>w.id===id))
      auto.push({id,owner,auto:true,from:s.wildN,created:created++});
  }
  const wishes=manual.concat(auto.sort((a,b)=>(best.get(a.id)??1)-(best.get(b.id)??1)));
  if(wishes.length===old.length&&wishes.every((w,i)=>old[i]===w))return q;
  return {...q,wishes};
}
// Keep the encounter number fixed. Only consider reachable slots with a
// matching shiny roll and all four capture checks under the current buffs.
function huntRescue(q,s,W,species,head,now,weather,capture){
  if(!s?.seed||!s.rst||s.rst.why||s.rst.battleShiny||s.huntCapture===false||s.wildN>head.at||
     !W?.key||!species?.regions||!Number.isInteger(s.story?.unlocked))return null;
  const owner=JSON.stringify(s.seed),seed=s.seed.since+':'+s.seed.id;
  if(head.seed&&head.seed!==seed)return null;
  const owned=shinyOwned(s),ids=new Set();
  for(const w of q.wishes||[])if(w.owner===owner&&!huntBlock(s,w.id))ids.add(w.id);
  for(const x of q.items||[])if(x.at>head.at&&(!x.seed||x.seed===seed))ids.add(x.formId||x.id);
  for(const id of ids)if(owned.has(id)||id===(head.formId||head.id))ids.delete(id);
  if(!ids.size)return null;
  const R=mkRoll(W.key,s.seed.since,s.seed.id),at=head.at,roll=R('wild',at,0);
  const boost=huntActive(s,'capture',now)?.key;
  const mult=boost==='golden-razz-berry'?1.5:boost==='razz-berry'?1.25:1;
  const ctx=wildBuffCtx({...s,now,W}),phase=wildPhaseAt(now),rates=new Map();
  const registered=wildRegistered(species,s),best=encounterBest(W,s.story.unlocked);
  let choice=null,score=Infinity;
  for(const ch of W.ch){
    if(ch.i>s.story.unlocked||!species.regions[ch.reg])continue;
    if(!rates.has(ch.reg))rates.set(ch.reg,wildRate(W.shinyRate,wildRegionDone(species.regions[ch.reg],registered),wildShinyBuff(s,now)));
    const rate=rates.get(ch.reg);
    if(roll>=rate)continue;
    for(const [index,r] of ch.routes.entries()){
      if(!r.wild||!wildRouteActive(r,now))continue;
      const candidate={at,ci:ch.i,nm:r.nm,part:index+1,reg:ch.reg,label:ch.label,rate,seed};
      const guide=wildLockGuide(candidate,s,ch,now);
      if(!['continue','switch','restart'].includes(guide.state)||guide.phenomWarn)continue;
      const pool=wildPoolOf(r,phase,weather(ch,r),ch.reg,now,ctx,s.wildGifts,W);
      const sp=pickWildAt(R,at,pool,ch.myth||W.myth?.[ch.reg],W.mew);
      if(!sp||!ids.has(sp.id)||W.female?.[sp.id]||sp.id===666)continue;
      const id=sp.id,base=species.sp?.[id]?.b||id;
      const row=capture?.[id]||capture?.[base];
      if(!huntIds.includes(id)&&!row?.[0])continue;
      if(!huntCatch(R,id,at,mult,row?.[1]?5:row?.[0]))continue;
      const rarity=best.get(id)??1;
      if(rarity<score){choice={...candidate,id};score=rarity}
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
  return {v:1,updatedAt:now,items:[]};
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
  const caughtSet=new Set();
  for(const m of snap?.mons||[])if(m&&!m.o&&!m.ot&&(m.s||m.shiny)&&Number.isInteger(m.wk))caughtSet.add(m.wk+'/'+m.i);
  let items=q0.items.map(it=>({...it}));
  let changed=false,advanced=false,patchedActive=false,pendingUnlock=false;
  const settled=[],missed=[],settledLater=[];
  // 需求 5：途中遇到并抓了队列里更晚的一期——只移除那一期，绝不碰更早一期，active 保持最早未完成
  if(caughtSet.size&&items.length>1&&allowUnlock){
    const kept=[items[0]];
    for(let i=1;i<items.length;i++){
      if(caughtSet.has(items[i].at+'/'+(items[i].formId??items[i].id))){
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
    const guide0=(guardIter===1&&opt.guide)?opt.guide:(ch&&snap?wildLockGuide(head,snap,ch,now):null);
    let drift=null;
    if(guardIter===1&&opt.drift!==undefined)drift=opt.drift;
    else if(typeof opt.getDrift==='function'&&ch&&guide0&&(guide0.state==='switch'||guide0.state==='restart'||(guide0.state==='activity'&&guide0.inWindow)))drift=opt.getDrift(head,ch,guide0);
    const rec=wildLockReconcile(head,snap,wildData,speciesData,{now,margin,drift,guide:guide0,nameOf:opt.nameOf});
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
  const nextQueue={...q0,updatedAt:changed?now:q0.updatedAt,items:nextItems};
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
  if(notice)notice.checked=true;
  return {queue:nextQueue,active:nextActive,rec:activeRec,changed,advanced,patchedActive,pendingUnlock,settled,missed,settledLater,notice};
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
  const addMon=m=>{if(!m||typeof m!=='object')return;const sh=m.s!==undefined?!!m.s:!!m.shiny;if(!sh)return;const id=+(m.i!=null?m.i:m.id);if(id>0)monShiny.add(id)};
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
const WILD_FILTERS=['all','miss','gone','unowned','have'];
function wildFilterNorm(f){return WILD_FILTERS.includes(f)?f:'all'}
function wildFilterMatch(itemOrState,filter){
  const f=wildFilterNorm(filter);
  if(f==='all')return true;
  const st=typeof itemOrState==='string'?itemOrState:((itemOrState&&itemOrState.shinyState)||(itemOrState&&itemOrState.own?'have':'miss'));
  if(f==='miss')return st==='miss';
  if(f==='gone')return st==='gone';
  if(f==='unowned')return st==='miss'||st==='gone';
  if(f==='have')return st==='have';
  return true;
}
// Game 0.6.233. A chapter shares one roll, then each outdoor route
// translates unsupported weather. Most routes accept rain, sun and storm.
const routeClimate={"0|Route 1":"rain storm","0|Route 2":"rain storm","0|Forêt de Jade":"rain storm","1|Route 3":"rain snow storm","1|Mont Sélénite":"","1|Route 4":"rain storm","1|Pont Pépite":"rain storm","2|Route 5":"rain storm","2|Route 6":"rain storm","2|Route 11":"rain storm","2|Grotte Taupiqueur":"","3|Route 9":"rain snow storm","3|Route 10":"rain snow storm","3|Grotte":"","3|Route 8":"rain storm","3|Route 7":"rain storm","4|Tour Pokémon":"","4|Route 12-13":"rain storm","4|Route 14-15":"rain storm","4|Parc Safari":"rain storm","5|Piste Cyclable":"rain storm","5|Routes 7-8":"rain storm","6|Routes 19-20":"rain storm","6|Centrale":"","6|Îles Écume":"rain storm","6|Manoir Pokémon":"","7|Route 21":"rain storm","7|Route 1":"rain storm","7|Forêt de Jade":"rain storm","7|Route 22":"rain storm","8|Route 23":"rain snow storm","8|Route Victoire":"","14|Route 29":"rain storm","14|Routes 30-31":"rain storm","14|Tour Chétiflor":"","15|Route 32":"rain storm","15|Ruines d'Alpha":"rain storm","15|Caves Jumelles":"","15|Route 33":"rain storm","15|Puits Ramoloss":"","16|Bois aux Chênes":"rain storm","16|Route 34":"rain storm","16|Route 35":"rain storm","17|Parc Naturel":"rain storm","17|Route 36":"rain storm","17|Route 37":"rain storm","17|Tour Cendrée":"","18|Route 38":"rain storm","18|Route 39":"rain storm","18|Routes 40-41":"rain storm","19|Îles Tourbillon":"","19|Route 39":"rain storm","20|Route 42":"rain snow storm","20|Mont Creuset":"","20|Route 43":"rain storm","20|Lac Colère":"rain storm","21|Route 43":"rain storm","21|Repaire Rocket":"","21|Repaire Rocket B2":"","22|Doublonville":"rain","22|Sous-sol":"","23|Route 44":"rain snow storm","23|Route de Glace":"","23|Routes 45-46":"rain snow storm","23|Antre du Dragon":"rain storm","24|Route 26":"rain snow storm","24|Route 27":"rain snow storm","24|Route Victoire":"","30|Route 22":"rain storm","30|Route 28":"rain snow storm","30|Mont Argenté":"","30|Sommet":"snow storm","32|Tunnel Mérazon":"","32|Grotte Granite":"","33|Épave":"","34|Chemin Ardent":"","34|Route 113":"ash sun","35|Chutes Météore":"rain storm","36|Désert de la Route 111":"sand sun","36|Tour Mirage":"sand sun","36|New Lavandia":"","36|Tunnel Mérazon":"","38|Mont Mémoria":"","38|Sommet du Mont Mémoria":"fog rain snow","38|Planque Aqua":"","39|Grotte Tréfonds":"","39|Salle de glace":"","40|Planque Magma":"","40|Fonds marins":"","40|Caverne Fondmer":"","41|Grotte Origine":"","42|Route Victoire":"","48|Entrée de Charbourg":"","48|Mine de Charbourg":"","49|Vieux Château":"","50|Route 206":"rain sun snow storm","50|Grotte Revêche":"","50|Route 207":"rain sun snow storm","50|Mont Couronné":"","50|Square Paisible":"rain sun","51|Tour Perdue":"","51|Route 215":"rain fog","52|Tunnel du Ruinemaniac":"","52|Grand Marais":"rain fog","52|Route 212 (sud)":"rain fog","53|Route 210 (nord)":"fog rain","53|Route 211":"rain sun snow storm","53|Mont Couronné (Route 211)":"","54|Île de Fer":"","55|Mont Couronné (Route 216)":"","55|Route 216":"snow blizzard","55|Route 217":"blizzard snow","55|Rive du Lac Savoir":"blizzard snow","55|Lac Savoir":"blizzard snow","57|Mont Couronné":"","57|Mont Couronné enneigé":"snow blizzard fog","59|Route Victoire":"","65|Route 225":"rain sun snow storm","65|Route 227":"ash sun","65|Route 228":"sand sun","65|Mont Abrupt":"","66|Vestiges du Rêve":"fog rain sun","67|Veine Souterraine":"","69|Route 4":"sand sun","69|Désert Délassant":"sand sun","69|Château Enfoui":"","70|Route 4 (nord)":"sand sun","71|Pont Yoneuve":"rain storm","71|Hangar Frigorifique":"","72|Grotte Électrolithe":"","72|Grotte Parsemille":"","73|Route 7":"snow rain blizzard","73|Tour des Cieux":"","73|Route 7 (nord)":"snow rain blizzard","73|Mont Foré":"","74|Tourbière Flocombe":"rain fog","74|Route 8":"rain fog","74|Tour Dragospire":"snow rain blizzard","76|Route Victoire":"","83|Pont du Hameau":"rain storm","83|Bois des Illusions":"fog rain","83|Grotte Cyclopéenne":"","86|Cave Connecterre":"","87|Route 9":"sand sun","87|Grotte Étincelante":"","88|Grotte Miroitante":"","90|Route 13":"sand sun","90|Route 13 (nord)":"sand sun","91|Route 14":"rain fog storm","92|Caverne Gelée":"","92|Route 17":"snow blizzard","94|Route 18":"rain sun snow storm","94|Route 19":"rain fog snow","94|Route 19 (ouest)":"rain fog snow","95|Route 20":"fog rain","95|Route Victoire":"","95|Route Victoire (sommet)":"","101|Grotte Coda":"","101|Grotte Coda (fond)":""};
const raidSkies={
 '0|Route 1':['pidgeotite','gale'],'0|Route 2':['pidgeotite','gale'],
 '4|Route 12-13':['slowbronite','rain'],'20|Lac Colère':['gyaradosite','storm'],
 '33|Route 110':['manectite','storm'],'35|Route 114':['altarianite','gale'],
 '37|Route 120':['absolite','storm'],'38|Sommet du Mont Mémoria':['glalitite','snow'],
 '39|Route 124':['sharpedonite','rain'],'55|Route 216':['abomasite','blizzard'],'55|Route 217':['abomasite','blizzard']
};
function wildSky(ci,name,indoor,t,roam,table){
  if(indoor)return null;
  const slot=Math.floor(t/3600000);
  if(ci===40)return slot%2?'sun':'storm';
  const override=wildRoamWeather(roam,ci,t);
  if(override)return override;
  const rec=table?.ch?.[ci]?.nodes?.[name];
  if(rec?.eff&&table.t0){
    const i=slot-Math.floor(Date.parse(table.t0.replace(' ','T')+':00+08:00')/3600000);
    if(i>=0&&i<rec.eff.length)return rec.eff[i]||null;
  }
  const key=ci+'|'+name,raid=raidSkies[key];
  if(raid&&raidHour(raid[0],t))return raid[1];
  const climate=zoneClimates[ci],allowed=routeClimate[key]??'rain sun storm';
  if(!climate||!allowed)return null;
  const raw=chapterSky(ci,slot,wildIsNight(t),climate);
  if(!raw)return null;
  const translated={rain:['snow'],storm:['rain','snow'],snow:['rain','blizzard'],blizzard:['snow','rain']};
  const types=allowed.split(' ');
  return [raw,...(translated[raw]||[])].find(x=>types.includes(x))||null;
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
function wildPattern(R,at,zone){
  const groups=vivGroups[zone];
  if(!Array.isArray(groups))return null;
  const x=R('vivillon',at,0),group=groups[x<.6?0:x-.6<.3?1:2];
  return group[Math.min(group.length-1,Math.floor(R('vivillon',at,1)*group.length))];
}
// Mark only conditions that actually change availability in this map.
// A mere probability adjustment is not a requirement.
function wildRestriction(rt,id,phase,sky,time,W){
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
      const pp0=at0&&opt.phaseOf?opt.phaseOf(at0):phase;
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
      const cacheKey=seedTag?(reg+'|'+seedTag+'|'+next.at+'|'+pp0+'|'+localDay+'|'+parisDay+'|'+buffKey+'|'+shinySig+'|'+ownedSig+'|'+wxKey):'';
      const mapSlot=reg+'|'+next.at;
      const hit=cacheKey?wildMapsCache.get(mapSlot):null;
      if(hit&&hit.key===cacheKey&&hit.W===W){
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
            maps.push({part,phase:pp0,wx,restriction:sp.myth?null:wildRestriction(rr,sp.id,pp0,wx,at0,W),nm:rr.nm,zh:(rr.zh&&!/Route\s*\d+|号道路|道路\s*\d+/i.test(rr.zh)?rr.zh:''),label:C.label,ci:C.i,id:sp.id,formId,myth:!!sp.myth,shinyState,own:shinyState==='have',share:sp.share||0,indoor:!!rr.indoor,stages:sp.stages,lv:sp.lv,wildBefore:before,wildCount:+rr.wild||0,loopWild});
          }
        }
        maps.sort((a,b)=>(stOrd(a.shinyState)-stOrd(b.shinyState))||((b.myth|0)-(a.myth|0))||((a.share||1)-(b.share||1))||String(a.label).localeCompare(String(b.label),'zh'));
        if(cacheKey){if(wildMapsCache.size>96)wildMapsCache.clear();wildMapsCache.set(mapSlot,{key:cacheKey,W,maps})}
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
function careDefault(m,snap,careData,careGoal){
  const token=JSON.stringify([snap.seed,m.u,m.i]);
  if(careGoal?.token===token)return careGoal;
  const base=careData.bloc.sp[m.i]?.[0],guide=careData.taste.by[m.i];
  const plus=guide?.up||(base?.[1]>base?.[3]?'atk':'spa');
  return {token,plus,minus:plus==='atk'?'spa':'atk',why:guide?'按攻略预选':'按种族值预选'};
}
// Check the saved direction and the set of requested switches without running a battle.
function careStatus95(m,snap,data,plan,selected){
  const goal=careDefault(m,snap,data,selected),t=m.taste;
  const amount=+(t?.up?.[goal.plus]||0),minus=t?.h===goal.minus;
  const flavor=minus&&amount>0,full=flavor&&amount>=(data.taste.rules.MAX||25)-1e-6;
  const known=!!plan&&plan.id===m.i&&Array.isArray(plan.moves);
  const left=known?plan.moves.filter(x=>!!m.b?.includes(x.key)===x.enable).length:null;
  const clean=known&&left===0&&(!plan.target||JSON.stringify([...new Set(m.b||[])].sort())===JSON.stringify(plan.target));
  return {goal,minus,flavor,full,known,left,clean,ready:flavor&&clean};
}
function careTaste(m,snap,goal,careData){
  const careCandy={atk:'spicy',def:'sour',spa:'dry',spd:'bitter',spe:'sweet'};
  const {plus,minus}=goal,{flavors:f,stats:s}=careData.taste.rules;
  const {first,both,next}=G.PCC.tasteRoute(m,snap.seed,careData.live.key,plus,minus);
  const rainbow=+snap.items?.['mystery-candy']||0,color=+snap.items?.['taste-'+careCandy[plus]]||0;
  const gap=(n,have)=>n>have?'（缺 '+(n-have)+'）':'';
  const dose=r=>r.fill==null?'暂无法估算':r.fill?f[plus]+'味 × '+r.fill+gap(r.fill,color)+' 喂满':s[plus]+'已满';
  const route=r=>(r.n?'彩虹 × '+r.n+gap(r.n,rainbow):'保留现在的口味')+' → '+dose(r);
  const short=first?(first.n?'第 '+first.n+' 颗彩虹减'+s[minus]:'已减'+s[minus]+' · '+dose(first)):next?'前 256 颗未命中':'等待口味数据';
  const lines=[m.taste?'现在减'+s[m.taste.h]:'尚未揭晓', '库存　彩虹 '+rainbow+' · '+f[plus]+'味 '+color];
  if(first)lines.push('先减'+s[minus]+'　'+route(first));
  if(both&&both.n!==first.n)lines.push('同时加'+s[plus]+'、减'+s[minus]+'　'+route(both));
  if(next)lines.push('下一颗彩虹会加'+s[next.up]+'、减'+s[next.h]+'。'+(!both?'前 256 颗没有同时命中。':''));
  else lines.push('缺少个体重抽记录，暂不预测。');
  lines.push('彩虹会重置已喂的加成。先定减项，再连续喂同色，换色会挤掉其他加成。');
  return {short,lines,tip:first?route(first)+'（减'+s[minus]+'）':short};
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
G.PCP={spotChance,raidChance,autoTargets,autoPref,setAutoPref,syncAuto,shinyOwned,huntRescue,encounterBest,instruments,instrumentHTML,careDefault,careTaste,careStatus95,huntWish,wildForecastEntry,wildForecast,wildSky,wildPattern,vivGroups,ugGoals,ugGoal,ugAmount,wildProgress,spotWindows,wildMeter,wildEta,unlockRule,huntGate,firstEvents,firstEventPlan,wildRouteAt,huntRoutes,huntIds,huntNames,huntBerry,huntCatch,huntBlock,huntMove,huntSearch,wildRegistered,wildRegionDone,lockSnapshot,wildPriority,wildSpecialNames,setWildRareIndex,rotomRoutes,rotomActive,wildGifts,SAVE_KEY,unpack,slim,ugDate,ugRoster,ugOwner,ugTeamKey,ugPair,ugSelection,ugDexLimit,eventSignature,inputHash,storyState,storyTargets,readLocalSave,mkRoll,predictGem,predictSpot,predictRaid,ownCnt,wildRate,wildActivePool,wildPoolOf,setWildMeta,wildVariantKey,wildRouteActive,wildLowTide,wildRoamWeather,wildBuffCtx,setWildBuff,getWildBuff,wildBuffPool,pickWildAt,wildStages,predictWildShiny,predictWildShinies,upcomingWild,upcomingWildNodes,wildShinyIndex,wildShinyState,WILD_FILTERS,wildFilterNorm,wildFilterMatch,predictWildRegions,wildEntryWindow,wildMinEntry,wildMaxEntry,wildLockTargetSpecies,wildLockGuide,wildLockHandoff,wildLockNormalize,wildLockReconcile,wildLockQueueNormalize,wildLockQueueActive,wildLockQueueMerge,wildLockQueueAdd,wildLockQueueRemove,wildLockQueueClear,wildLockQueueReconcile};

G.PCP.casinoStone='通关卡洛斯后 · 密阿雷市游戏城推币机：每 3,300 次合资格投币排入中央展示位，推入有效奖槽后获得';
// The game tests teamMons().map(baseOf) when building the map.
const stoneTeams=new WeakMap();
// Older queue notices treated combat completion as a catch.
G.PCP.captureNotice=n=>n&&/已抓到 |已遇到并结算目标异色|途中已捕获队列中更晚一期/.test(n.msg||'')&&!n.checked
  ?{...n,kind:'result',msg:'旧版战斗已结束，捕获结果请查看狙击战报',sub:'点这里核对捕获记录'}:n;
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
  const text=waiting?'金色问号'+(node>=0?'在第 '+(node+1)+' 格':'已生成')+'，先去捡起来':need+' · '+(block|| (left?'没出金色问号，再打 '+left+' 场后重开，别的图也算':'队伍已齐，生成路线时有 1% 机会出现'));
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
function raidHour(key,time){
  let n=0,slot=Math.floor(time/3600000);
  while(n<16&&zoneChance('mraid:'+key+'|'+(slot-n))<0.075)n++;
  return n%2===1;
}
G.PCP.stoneSky=function(ci,name,time,roam){
  const override=wildRoamWeather(roam,ci,time);
  if(override)return override;
  if(ci===0&&name==='Route 1'&&raidHour('pidgeotite',time))return 'gale';
  if(ci===38&&name==='Sommet du Mont Mémoria'&&raidHour('glalitite',time))return 'snow';
  if(!zoneClimates[ci])return null;
  const raw=chapterSky(ci,Math.floor(time/3600000),wildIsNight(time),zoneClimates[ci]);
  if(ci===38)return raw==='storm'?'rain':['rain','fog','snow'].includes(raw)?raw:'clear';
  if(raw==='snow')return 'rain';
  return ['sun','rain','storm'].includes(raw)?raw:'clear';
};
G.PCP.nextMegaHour=function(key,now){
  const hour=Math.floor(now/3600000);
  for(let slot=hour;slot<hour+168;slot++){
    let streak=0;
    while(streak<16&&zoneChance('mraid:'+key+'|'+(slot-streak))<0.075)streak++;
    if(streak%2)return slot*3600000;
  }
  return null;
};
Object.assign(G.PCP,{rotomSlots,rotomSchedule,rotomForecast,rotomWeather,wildPhaseAt,wildShinyBuff});
// ---- 0.5.7 游戏城投注助手（100% 复刻游戏源码 Mt / is / Yo / cl 与 fixedRoll） ----
const CS_HASH_KEY=[24348,41597,15337,49222];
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
const CS_EVO_ITEMS=['kings-rock','metal-coat','dragon-scale','prism-scale','deep-sea-tooth','deep-sea-scale'];
const CS_GEM_TIERS=[0.6,0.28,0.1,0.02];
const CS_GEM_TYPES=['normal','fire','water','grass','electric','ice','fighting','poison','ground','flying','psychic','bug','rock','ghost','dragon','dark','steel','fairy'];
const CS_TYPE_ZH={normal:'一般',fire:'火',water:'水',grass:'草',electric:'电',ice:'冰',fighting:'格斗',poison:'毒',ground:'地面',flying:'飞行',psychic:'超能力',bug:'虫',rock:'岩石',ghost:'幽灵',dragon:'龙',dark:'恶',steel:'钢',fairy:'妖精'};
const CS_TIER_ZH=['普通','罕见','稀有','传说'];
const CS_ITEM_ZH={
  'exp-candy-s':'经验糖果S','exp-candy-m':'经验糖果M','exp-candy-xl':'经验糖果XL','exp-candy-big':'经验糖果大',
  'rare-candy':'神奇糖果','berry-oran':'橙橙果','berry-pecha':'桃桃果','cheri-berry':'樱子果','berry-sitrus':'文柚果',
  'pinap-berry':'凰梨果','lansat-berry':'兰萨果','golden-razz-berry':'金色蔓莓果','nanab-berry':'蕉香果',
  'enigma-berry':'谜芝果','rowap-berry':'嘉珍果','starf-berry':'星桃果','belue-berry':'靛蓝果',
  'fire-stone':'火之石','water-stone':'水之石','thunder-stone':'雷之石','leaf-stone':'叶之石','moon-stone':'月之石',
  'sun-stone':'日之石','shiny-stone':'光之石','dusk-stone':'暗之石','dawn-stone':'觉醒之石','ice-stone':'冰之石',
  'kings-rock':'王者之证','metal-coat':'金属膜','dragon-scale':'龙之鳞片','prism-scale':'美丽鳞片',
  'deep-sea-tooth':'深海之牙','deep-sea-scale':'深海之鳞'
};
function csShopStones(unlocked){
  const u=Number.isFinite(+unlocked)?+unlocked:999;
  const out=['fire-stone','water-stone','thunder-stone','leaf-stone','moon-stone'];
  if(u>=14)out.push('sun-stone');
  if(u>=48)out.push('shiny-stone','dusk-stone','dawn-stone','ice-stone');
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
function csSlotEval(R,mult,seq){
  const key=`${mult}x3:${seq}`;
  const stops=[0,1,2].map(j=>Math.min(19,Math.floor(R('slot',key,j)*20)));
  const grid=stops.map((st,col)=>[0,1,2].map(r=>CS_REELS[col][(st+r)%20]));
  let total=0,hasSeven=false,hasBar=false;
  for(const rows of CS_LINES){
    const a=grid[0][rows[0]],b=grid[1][rows[1]],c=grid[2][rows[2]];
    if(a===b&&b===c){
      total+=CS_PAY[a]||0;
      if(a==='seven')hasSeven=true;
      else if(a==='bar')hasBar=true;
    }else if(a==='berry'&&b==='berry')total+=2;
    else if(a==='koki'&&b==='koki')total+=1;
  }
  return {stops,total,coins:total*mult,hasSeven,hasBar};
}
function csMysPick(R,seq,stones,badges){
  let x=R('mys',seq,0)*100,raw='exp-candy-s';
  for(const [k,w] of CS_MYS_TABLE){if((x-=w)<0){raw=k;break}}
  const item=raw==='stone'?(stones[Math.floor(R('mys',seq,1)*stones.length)]||'fire-stone'):csCandyDowngrade(raw,badges);
  return {seq,item,raw,name:CS_ITEM_ZH[item]||item};
}
function csPushSkyPick(R,k,stones){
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
  const type=CS_GEM_TYPES[Math.floor(R('pushsky',k,2)*CS_GEM_TYPES.length)];
  return {k,kind:'gem',item:'gem',type,tier,g:type+'.'+tier,name:`${CS_TIER_ZH[tier]}${CS_TYPE_ZH[type]||type}宝石`};
}
// Each multiplier has its own cursor. A legal plan consumes prefixes, never skips spins.
const CS_RESALE=Object.freeze({
  'berry-oran':500,'berry-pecha':500,'berry-sitrus':1000,'cheri-berry':1000,
  'pinap-berry':1000,'razz-berry':1000,'bluk-berry':3000,'nanab-berry':3000,
  'lansat-berry':3000,'golden-razz-berry':3000,'enigma-berry':3000,'rowap-berry':3000,
  'pomeg-berry':3000,'belue-berry':10000,'starf-berry':10000,
  ...Object.fromEntries(csShopStones(999).map(k=>[k,25000]))
});
function csLedger(session){
  const count=v=>Number.isSafeInteger(v)&&v>0?v:0;
  const paid=count(session?.paid),cash=count(session?.money);
  let sales=0,candy=0,unpriced=0;
  for(const [key,num] of Object.entries(session?.items||{})){
    if(key.includes('candy'))candy+=count(num);
    else if(Object.hasOwn(CS_RESALE,key))sales+=CS_RESALE[key]*count(num);
    else unpriced+=count(num);
  }
  return {paid,cash,sales,candy,unpriced};
}
function csPortfolio(lanes,balance,coins,ledger){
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
  const batch=out=>5*Math.floor((coins%5+out)/5);
  const score=x=>batch(x.out)*(ledger.cash+ledger.sales)-x.cost*ledger.paid;
  // High multipliers only produce multiples of five. Net scores are additive across these halves.
  const low=frontier(lanes.slice(0,3),CS_BASE_BET);
  const high=frontier(lanes.slice(3),50*CS_BASE_BET);
  const best=[zero];
  for(let i=1;i<high.length;i++)best.push(score(high[i])>score(best[i-1])?high[i]:best[i-1]);
  const join=(a,b)=>({cost:a.cost+b.cost,out:a.out+b.out,turns:a.turns+b.turns,parts:[a,b]});
  let top=zero,tokens=zero,j=high.length-1;
  for(const a of low){
    while(j>0&&a.cost+high[j].cost>balance)j--;
    const b=best[j],v=score(a)+score(b);
    if(v>score(top)||v===score(top)&&a.cost+b.cost<top.cost)top=join(a,b);
    const d=high[j];
    if(a.out+d.out>tokens.out||a.out+d.out===tokens.out&&a.cost+d.cost<tokens.cost)tokens=join(a,d);
  }
  function report(x){
    let picks=[];
    for(const end of x.parts||[x])for(let p=end;p?.pick;p=p.prev)if(p.pick.steps)picks.push(p.pick);
    picks.sort((a,b)=>b.unitYield-a.unitYield);
    const spent=batch(x.out),scale=ledger.paid?spent/ledger.paid:0;
    return {cost:x.cost,out:x.out,turns:x.turns,picks,remaining:balance-x.cost,balls:spent/5,
      coinsLeft:(coins+x.out)%5,cash:ledger.paid?Math.round(scale*ledger.cash):null,
      sales:ledger.paid?Math.round(scale*ledger.sales):null,candy:ledger.paid?scale*ledger.candy:null,
      net:ledger.paid?Math.round(score(x)/ledger.paid):null};
  }
  return {ledger,net:ledger.paid?report(top):null,tokens:report(tokens)};
}
// Game 0.6.244. Only show endgame drop bands where the complete item pool is known.
const ugWeights=[[800,765,730,709.5,653,617,617],[20,20,20,20,20,20,20],[2,2,6,6,12,12,12],[30,15,5,0,0,0,0],[0,15,15,10,5,0,0],[0,0,10,15,15,15,15],[0,0,0,0,10,15,15],[3,3,1.5,1.5,0.5,0.5,0.5],[0,2,2,2,0.7,0.7,0.7],[0,0,0.25,0.75,1,1,1],[0,0.3,1.4,2.6,3,3,3],[8,8,8,4,4,2,2],[0,5,10,10,20,20,20],[0,0,0,0.75,3,4.5,4.5],[3.2,2.8,2,2,1,1,1],[0.6,2,2.8,3.2,2.8,2.8,2.8],[0,0,1,1.6,2.8,3.4,3.4],[0,0,0,0,0.9,2.4,2.4],[0,0,0,0,0,0.1,0.3],[0,0,0,2,3,4,4],[0,0.15,0.6,0.6,1.2,1.2,1.2]];
function ugPreview(s,start,last,offset=0){
  if(!s?.seed||!Number.isInteger(s.under?.seq)||G.PCP.stoneCheck(null,'',s).block)return null;
  const R=mkRoll(CS_HASH_KEY,s.seed.since,s.seed.id),seq=s.under.seq+offset;
  const mult=1.2*({50:1.05,75:1.1,100:1.15,150:1.3}[start]||1);
  const totals=[0,0,0,0],geo=[0,0,0,0,0],rare=[];
  const open=s.under.plateOpen;
  for(let f=start;f<=Math.min(1000,Math.floor(last));f++){
    const band=f>=200?6:f>=150?5:f>=100?4:f>=75?3:f>=50?2:f>=25?1:0;
    let k=0;const roll=()=>R('under',seq+':'+f,k++);
    for(let guard=0;guard<=(f%10===0?1:0);guard++){
      roll(); // stochastic rounding of the guaranteed money or shard award
      const first=guard?2:0,end=open?21:20;
      let total=0;for(let i=first;i<end;i++)total+=ugWeights[i][band];
      for(let draw=0;draw<2;draw++){
        for(let repeat=0;repeat<(roll()<mult-1?2:1);repeat++){
          let target=roll()*total,index=first;
          while(index<end-1&&(target-=ugWeights[index][band])>=0)index++;
          if(index===2)totals[0]++;
          if(index>=2&&index<=13||index===19)roll();
          if(index>=14&&index<=18){geo[index-14]++;if(index>=17)rare.push([f,index-14])}
          if(index===20){totals[1]++;roll();roll()}
        }
      }
    }
  }
  return {seq,geo,rare,candy:totals[0],plateRolls:totals[1],plateOpen:open};
}
G.PCP.ugPreview=ugPreview;
function eggWindows(s){
  if(!s?.seed||(!s.seed.since&&!s.seed.id)||!Number.isSafeInteger(s.eggLaid)||s.eggLaid<0)return [];
  const R=mkRoll(CS_HASH_KEY,s.seed.since,s.seed.id), next=[null,null,null,null];
  for(let i=0;i<8192&&next[0]===null;i++){
    const v=R('egg',s.eggLaid+i);
    for(const [j,d] of [512,256,16,8].entries())if(next[j]===null&&v<1/d)next[j]=i+1;
  }
  return next;
}
Object.assign(G.PCP,{csLedger,csPortfolio,eggWindows});
function casinoAnalyze(snap,opts={}){
  if(!snap||!snap.seed||(!snap.seed.since&&!snap.seed.id))return null;
  const R=mkRoll(CS_HASH_KEY,snap.seed.since,snap.seed.id);
  const c=snap.casino||{};
  const sq=c.sq||{};
  const money=Number.isFinite(snap.money)?Math.max(0,Math.floor(snap.money)):0;
  const budget=Math.max(0,money-Math.max(0,Math.ceil(+opts.reserve||0)));
  const lanes=[];
  const coins=Number.isFinite(+c.coins)?Math.max(0,Math.floor(+c.coins)):0;
  const unlocked=snap.story?.unlocked??999;
  const badges=Array.isArray(snap.story?.badges)?snap.story.badges.length:(Number.isFinite(+snap.badges)?+snap.badges:99);
  const stones=csShopStones(unlocked);
  const lookahead=Math.max(40,Math.min(400,opts.lookahead||200));
  const streams=[];
  for(const mult of CS_MULTS){
    const key=mult+'x3',start=Math.max(0,Math.floor(+sq[key]||0));
    const lane=[{cost:0,coinsOut:0,steps:0}];lanes.push(lane);
    let cumBase=0,nextSeven=null,nextBar=null,best=null,bestAll=null;
    for(let i=0;i<lookahead;i++){
      const ev=csSlotEval(R,mult,start+i);
      cumBase+=ev.total;
      const steps=i+1;
      if(!nextSeven&&ev.hasSeven)nextSeven={steps,seq:start+i,total:ev.total,coins:ev.coins,cumCoins:cumBase*mult,cost:steps*mult*CS_BASE_BET};
      if(!nextBar&&ev.hasBar)nextBar={steps,seq:start+i,total:ev.total,coins:ev.coins,cumCoins:cumBase*mult,cost:steps*mult*CS_BASE_BET};
      const unitYield=cumBase/steps;
      const cost=steps*mult*CS_BASE_BET;
      const coinsOut=cumBase*mult;
      const cand={mult,steps,coinsOut,cost,unitYield,costPerCoin:coinsOut>0?cost/coinsOut:Infinity,gainPct:Math.round((unitYield/CS_BASE_EV-1)*100),hitSeven:!!(nextSeven&&nextSeven.steps<=steps),hitBar:!!(nextBar&&nextBar.steps<=steps)};
      if(!bestAll||cand.unitYield>bestAll.unitYield)bestAll=cand;
      if(cost<=budget&&coinsOut>lane.at(-1).coinsOut){
        lane.push(cand);
        if(!best||cand.unitYield>best.unitYield)best=cand;
      }
    }
    streams.push({mult,key,start,nextSeven,nextBar,best,bestAll});
  }
  const ranked=[...streams].sort((a,b)=>(b.best?.unitYield||0)-(a.best?.unitYield||0));
  const bestPick=ranked[0]?.best||null;
  const maxStages=(c.kFrom!=null||unlocked>=84)?5:(c.mFrom!=null||unlocked>=66)?4:(c.zFrom!=null||unlocked>=48)?3:2;
  const stageIdx=(Math.max(0,Math.floor(+c.stage||0)))%maxStages;
  const target=CS_GAUGE[stageIdx]||CS_GAUGE[0];
  const gauge=Math.max(0,Math.floor(+c.gauge||0));
  const needCoins=Math.max(0,target.at-gauge);
  const mysStart=Math.max(0,Math.floor(+c.mys||0));
  const mysNext=[];
  const mysHighlights={rareCandy:null,belue:null,starf:null,xl:null,stone:null};
  for(let i=0;i<80;i++){
    const m=csMysPick(R,mysStart+i,stones,badges);
    if(i<8)mysNext.push({...m,step:i+1});
    if(!mysHighlights.rareCandy&&m.raw==='rare-candy')mysHighlights.rareCandy={...m,step:i+1};
    if(!mysHighlights.belue&&m.raw==='belue-berry')mysHighlights.belue={...m,step:i+1};
    if(!mysHighlights.starf&&m.raw==='starf-berry')mysHighlights.starf={...m,step:i+1};
    if(!mysHighlights.xl&&m.raw==='exp-candy-xl')mysHighlights.xl={...m,step:i+1};
    if(!mysHighlights.stone&&m.raw==='stone')mysHighlights.stone={...m,step:i+1};
  }
  const push=c.push||{k:0,mc:0,gg:0,hasMega:false,alakaziteDone:false};
  const skyStart=Math.max(0,Math.floor(+push.k||0));
  const skyNext=[];
  for(let i=0;i<10;i++)skyNext.push({...csPushSkyPick(R,skyStart+i,stones),step:i+1});
  const megaLeft=push.alakaziteDone?0:Math.max(0,3300-Math.max(0,Math.floor(+push.mc||0)));
  const skyLeft=Math.max(1,100-(Math.max(0,Math.floor(+push.gg||0))%100));
  return {
    money,coins,baseEv:CS_BASE_EV,baseCostPerCoin:Math.round(CS_BASE_BET/CS_BASE_EV),
    slots:{streams,bestPick,budget,lookahead,portfolio:csPortfolio(lanes,budget,coins,c.ledger||csLedger(null))},
    pachi:{stageIdx,maxStages,target,gauge,needCoins,needBalls:Math.ceil(needCoins/5),mysStart,mysNext,mysHighlights},
    push:{k:skyStart,mc:Math.max(0,Math.floor(+push.mc||0)),gg:Math.max(0,Math.floor(+push.gg||0)),megaLeft,skyLeft,hasMega:!!push.hasMega,alakaziteDone:!!push.alakaziteDone,skyNext}
  };
}
G.PCP.casinoAnalyze=casinoAnalyze;
G.PCP._csSlotEval=csSlotEval;
G.PCP._csMysPick=csMysPick;
G.PCP._csPushSkyPick=csPushSkyPick;
})(typeof window!=='undefined'?window:globalThis);

// Cross-region planning uses one row per encounter counter, even when several
// regions share a roll. Dummy columns let the matcher leave unusable rows blank.
(function(P){
'use strict';
function assign(edges){
  const rows=[...new Set(edges.map(e=>e.at))].sort((a,b)=>a-b);
  const ids=[...new Set(edges.map(e=>e.formId))];
  const pos=new Map(ids.map((id,i)=>[id,i+1])),table=new Map(rows.map(n=>[n,new Map()]));
  for(const e of edges){
    const r=table.get(e.at),j=pos.get(e.formId);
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
  const reserved=new Set((q.items||[]).map(x=>x.at));
  for(const x of q.items||[])owned.add(x.formId||x.id);
  const pref=P.autoPref(q,s),skip=new Set(pref.skip),manual=new Set();
  for(const w of q.wishes||[])if(w.owner===pref.owner){skip.delete(w.id);manual.add(w.id)}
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
      const b=s.buffs?.capture,bonus=b?.until>t&&!(b.side==='from'&&s.linkSide==='to')?b.key:'';
      const mult=bonus==='golden-razz-berry'?1.5:bonus==='razz-berry'?1.25:1;
      for(const x of region.maps){
        const id=x.formId||x.id,base=species.sp[id]?.b||id;
        if(owned.has(id)||skip.has(id)||(!manual.has(id)&&(id===570||id===113||[1,4,7,152,155,158,252,255,258,387,390,393,495,498,501,650,653,656].includes(id)))||!x.wildCount||x.wildBefore>at-n)continue;
        const cr=capture[id]||capture[base];
        if(!cr||!P.huntCatch(R,id,at,mult,cr[1]?5:cr[0])){rejected++;continue}
        const p=best.get(x.id)||x.share||1,cap=cr[1]?3/255:cr[0]*.6/255;
        const special=P.autoTargets.includes(id),stage=x.stages?.[0]?.p??1;
        const rarity=sniperScore72(p,cap,special,x.restriction,breed.has(id),x.myth);
        if(mode==='rare'&&!manual.has(id)&&!x.myth&&!special&&p>=.001)continue;
        if(mode==='queue'&&!manual.has(id))continue;
        const strength=(stats[id]||stats[base])?.[0]?.reduce((a,b)=>a+b,0)||0;
        const cost8=P.rarity8(p,cap,s.wildPace?.ms,W.shinyRate);
        const value=(rarity+(cost8?Math.min(14,Math.log2(1+cost8.hours)):0)+(manual.has(id)?85:0)+(mode==='dex'&&!registered.has(id)?150:0)+(mode==='forms'&&id!==base?70:0)
          +(mode==='fast'?170/(period+1):0)+(mode==='power'?strength/6:0)-(breed.has(id)&&mode==='smart'?18:0))*stage;
        if(value>0)edges.push({at,period,ci:x.ci,reg:region.reg,nm:x.nm,label:x.label,part:x.part,id:x.id,formId:id,
          rate:region.rate,value,rarity,cost8,stage,restriction:x.restriction,p,time,priority:manual.has(id)});
      }
    }
  }
  return {rows:assign(edges),timed:forecast.timed,rejected,options:edges.length};
}
function appendPlan(raw,s,W,rows){
  let q=raw,added=0;
  const owned=P.shinyOwned(s),reserved=new Set(q.items.map(x=>x.at));
  for(const i of q.items)owned.add(i.formId||i.id);
  for(const r of rows){
    if(owned.has(r.formId)||reserved.has(r.at)||r.at<s.wildN||r.ci>s.story.unlocked||q.items.length>=20)continue;
    const add=P.wildLockQueueAdd(q,r,W,s);
    if(add.added&&!add.replaced){q=add.queue;added++;reserved.add(r.at);owned.add(r.formId)}
  }
  return {q,added};
}
Object.assign(P,{assign,flashPlan,appendPlan});
})(typeof window!=='undefined'?window.PCP:globalThis.PCP);

// Current-window Mega routes. Add the expected number of useful stone
// rolls per chapter, not a sum of independent probabilities of completion.
(function(P){
function routes7(s,W,L,wx,now=Date.now(),both=false){
  const by=new Map(),missing=k=>both?!s.mega?.g?.[k]||!s.mega?.s?.[k]:!s.mega?.g?.[k]&&!s.mega?.s?.[k];
  for(const d of L.drops||[]){
    const want=[d.gem].flat().filter(missing);
    if(!want.length||!d.fam?.length||!d.rate)continue;
    for(const place of d.at||[]){
      if(!by.has(place))by.set(place,[]);
      by.get(place).push({d,want});
    }
  }
  const rows=[],ph=P.wildPhaseAt(now),ctx=P.wildBuffCtx({...s,now,W}),have=P.shinyOwned(s);
  for(const c of W.ch){
    if(c.i>s.story?.unlocked)continue;
    const keys=new Set();let total=0,expected=0,missingRolls=0;
    for(const r of c.routes){
      if(!r.wild||!P.wildRouteActive(r,now))continue;
      total+=r.wild;
      const rules=by.get(c.reg+':'+r.nm);if(!rules)continue;
      const sky=P.wildSky(c.i,r.nm,r.indoor,now,s.roam,wx);
      const pool=P.wildPoolOf(r,ph,sky,c.reg,now,ctx,s.wildGifts,W);
      const sum=pool.reduce((a,b)=>a+b.w,0);
      if(!sum)continue;
      for(const {d,want} of rules){
        if(d.when&&(['day','night'].includes(d.when)?(ph==='night'?'night':'day'):(P.stoneSky(c.i,r.nm,now,s.roam)??sky))!==d.when)continue;
        const share=pool.reduce((a,b)=>a+(d.fam.includes(b.id)?b.w:0),0)/sum;
        if(share<=0)continue;
        const available=[d.gem].flat().filter(k=>!s.mega?.g?.[k]||!s.mega?.s?.[k]).length;
        for(const key of want)keys.add(key);
        expected+=share*r.wild*d.rate*want.length/Math.max(1,available);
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
  const last=log.samples.at(-1),cur={...sessionStats(s),time:now,chapter:s.story?.chapter,steps:s.training?.runs||0,tower:s.tower?.bestFloor||0};
  if(last&&(last.time>now||last.wild>cur.wild+1))return {owner,events:[],samples:[cur]};
  if(!last||now-last.time>=300000)log.samples.push(cur);
  for(const event of log.events){
    if(event.closed||event.t>now)continue;
    if(now-event.t>86400000){event.closed='expired';continue}
    if(event.kind==='story'){
      if(s.story?.unlocked>event.ch){event.closed='cleared';event.elapsed=now-event.t}
    }else if(event.kind==='tower'&&s.tower?.bestFloor>event.base){
      event.closed='record';event.actual=s.tower.bestFloor;
    }else if(event.kind==='candy'&&s.candy?.last?.day&&(s.candy.last.at||s.candy.last.day)!==event.base&&s.candy.last.type===event.type&&
      JSON.stringify(s.candy.last.team)===event.team){
      event.closed='result';event.actual=s.candy.last.floor;
    }
  }
  log.events=log.events.slice(-60);log.samples=log.samples.slice(-300);
  return log;
}
Object.assign(P,{routes7,passengers,sessionStats,audit7});
})(typeof window!=='undefined'?window.PCP:globalThis.PCP);

// World market model for 0.6.242. Static weights derived from encounter
// fractions, non-baby evolution depth and stat totals. No network or save writes.
(function(P){
const MINUTE=60000,quest=new Set([442,479,47901,47902,47903,47904,47905,636,637,610,611,612,17201]);
function stream(key){
  let seed=2166136261;
  for(const ch of key)seed=Math.imul(seed^ch.charCodeAt(0),16777619);
  return ()=>{
    seed=(seed+0x6D2B79F5)|0;
    let v=Math.imul(seed^(seed>>>15),seed|1);
    v^=v+Math.imul(v^(v>>>7),v|61);
    return ((v^(v>>>14))>>>0)/4294967296;
  };
}
function table(ids,weight){
  let total=0;
  const ends=ids.map(id=>total+=weight(id));
  return rand=>{
    const ticket=rand()*total;
    let a=0,b=ids.length-1;
    while(a<b){const i=(a+b)>>1;if(ends[i]<ticket)a=i+1;else b=i}
    return ids[a];
  };
}
const pick=(a,r)=>a[Math.floor(a.length*r())];
const radarCache=new WeakMap();
function market72(raw,D,now=Date.now(),minutes=60,radar=false){
  const S=P.unpack(raw),data=D.species,{score,butterflies}=data.market72;
  const sp=data.sp,base=id=>sp[id]?.b??id,tier=id=>data.market72.tiers[base(id)]??2;
  const idKey=S.trainer?.id||'',snap=P.slim(S),owned=P.shinyOwned(snap);
  const normal=id=>S.dex?.[id]?.n===1||S.dex?.[base(id)]?.n===1;
  const unlocked=id=>!quest.has(id)||id!==17201&&S.dex?.[id]?.n===1;
  // World offers include quest species even before the trainer may exchange them.
  const regions=new Set(['kanto',...(S.travel?.to||[])]);
  const region=id=>id<=151?'kanto':id<=251?'johto':id<=386?'hoenn':id<=493?'sinnoh':id<=649?'unova':'kalos';
  const ids=Object.keys(score).map(Number).filter(i=>regions.has(region(i)));
  const pool=new Set(ids);
  const forms=new Map();
  for(const [id,b] of data.forms){
    if(!pool.has(b)||sp[id]?.m&&b!==710&&b!==711||id===17201||b===666||b===201)continue;
    if(!forms.has(b))forms.set(b,[b]);forms.get(b).push(id);
  }
  forms.set(666,butterflies);
  const day=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Paris'}).format(now);
  const used=S.worldDay?.d===day?S.worldDay.ns||[]:[];
  const caps=[2+['Maître Johto','Maître Sinnoh','Maître Kalos'].filter(x=>S.adv?.badges?.includes?.(x)).length,2,1];
  const left=caps.map((x,i)=>Math.max(0,x-(+used[i]||0)));
  const wishes=Array.isArray(S.tradeWish)?S.tradeWish:[];
  const team=new Set(S.team||[]),held=new Set(),stock=new Map(),reserve=new Map();
  const monsters=[...(S.mons||[]),...(S.pension?.mons||[]).map(p=>p.mon).filter(Boolean)];
  const busy=new Set(snap.mons.filter(m=>m.w!=='box').map(m=>m.u));
  for(const m of monsters){
    if(!score[base(m.id)]||!unlocked(m.id)||sp[m.id]?.m&&![710,711].includes(base(m.id))||m.fav||m.shiny&&m.id===132||team.size===1&&team.has(m.uid))continue;
    held.add(m.id);
  }
  for(const m of S.mons||[]){
    if(!m.shiny||!m.uid||!held.has(m.id)||m.id===132||busy.has(m.uid)||m.where&&m.where!=='box')continue;
    reserve.set(m.id,(reserve.get(m.id)||0)+1);
    if(m.rank||m.fav||team.has(m.uid)||m.uid===S.buddy?.uid||m.locked||m.protected||m.noEgg||m.where&&m.where!=='box'||m.td>now||Object.values(m.taste||{}).some(Number))continue;
    const iv=Object.values(m.ivs||{}).map(Number);
    const quality=iv.length?iv.reduce((x,y)=>x+y,0)/iv.length:15.5;
    const cost=score[base(m.id)]*(1+m.level/100+quality/31);
    if(!stock.has(m.id)||stock.get(m.id).cost>cost)stock.set(m.id,{id:m.id,level:m.level,cost,uid:m.uid});
  }
  const safe=[...stock.values()].filter(m=>reserve.get(m.id)>1).sort((a,b)=>a.cost-b.cost);
  const spare=(id,want)=>safe.find(m=>want?m.id===want:tier(m.id)===tier(id)&&m.id!==id&&m.id!==base(id));
  const median=ids.map(i=>score[i]).sort((a,b)=>a-b)[ids.length>>1];
  const weight=id=>Math.min(8,2*(median/score[id])**.8);
  const count=ids.reduce((a,id)=>a+weight(id),0)/30;
  const offer=table(ids,weight),groups=[0,1,2].map(t=>{
    const all=ids.filter(i=>tier(i)===t),other=all.filter(i=>!held.has(i));
    const have=[...held].filter(i=>pool.has(i)&&tier(i)===t);
    return {all:table(all,i=>score[i]),missing:table(other.length?other:all,i=>score[i]),have};
  });
  const taken=new Set((S.worldTaken||[]).map(x=>x.id)),rows=[],start=Math.floor(now/MINUTE);
  function generate(min,k,id,r,wish,save){
    const b=base(id),t=tier(b),g=groups[t];
    if(!g)return;
    if(id===666)id=pick(butterflies,r);
    const have=g.have.filter(x=>x!==b);
    let want=have.length&&r()<.1?pick(have,r):g.missing(r);
    for(let j=0;j<6&&want===b;j++)want=(j<3?g.missing:g.all)(r);
    const variants=forms.get(b),f=stream('form:'+min+':'+k+':'+b);
    if(variants&&b!==666)id=pick(variants,f);
    const swap=variants&&f()<.5;
    if(swap){
      const other=variants.filter(i=>i!==id),mine=other.filter(i=>held.has(i));
      want=pick(mine.length&&f()<.1?mine:other,f);
    }else if(want===b)return;
    const at=min*MINUTE+Math.floor(r()*MINUTE),end=Math.floor(at+Math.min(90,1-30*Math.log(1-r()))*MINUTE);
    const shiny=wish?!!wish.shiny:r()<.2;
    r(); // display level
    if(end<=now||radar&&!shiny)return;
    const key='world-'+min+'-'+k;
    if(taken.has(key))return;
    const name=min+':'+k+':'+id;
    const any=shiny&&!swap&&stream('any:'+name)()<.3;
    const mystery=shiny&&!swap&&!any&&!wish&&stream('myst:'+name)()<.02;
    const get=mystery?0:id;
    if(any)want=0;
    const give=shiny&&get?spare(get,want):null;
    save({key,id:get,want,shiny,at,end,t,any,mystery,wish:!!wish,give,missing:!!get&&!owned.has(get),
      eligible:!!get&&normal(get)&&unlocked(get)&&get!==132});
  }
  function wishRoll(min,w,save){
    const tag=w.id+(w.shiny?'s':''),r=stream('wish:'+min+'|'+tag+':'+idKey);
    if(r()<.032*(w.shiny ? .2 : 1))generate(min,'w'+tag,w.id,r,w,save);
  }
  const horizon=Math.min(120,Math.max(1,minutes));
  // A trainer's minute stream is independent of its neighbours.
  // Keep only shiny rows in the dedicated worker and invalidate on roster changes.
  let cache;
  if(radar){
    const signature=JSON.stringify([idKey,[...regions],[...held],wishes,[...taken],[...owned],safe,
      Object.keys(S.dex||{}).filter(normal),[...quest].filter(unlocked),S.link?.side]);
    cache=radarCache.get(D);
    if(!cache||cache.signature!==signature||start<cache.start){
      cache={signature,minutes:new Map()};radarCache.set(D,cache);
    }
    cache.start=start;
    for(const k of cache.minutes.keys())if(k<start-90||k>start+horizon)cache.minutes.delete(k);
  }
  for(let min=start-90;min<=start+horizon;min++){
    let minute=cache?.minutes.get(min);
    if(!minute){
      minute=[];
      const r=stream('world:'+min+':'+idKey),n=Math.floor(count)+(r()<count%1?1:0);
      const collect=x=>minute.push(x);
      for(let i=0;i<n;i++)generate(min,i,offer(r),r,null,collect);
      for(const w of wishes)if(pool.has(w.id))wishRoll(min,w,collect);
      cache?.minutes.set(min,minute);
    }
    for(const x of minute)if(x.end>now)rows.push(x);
  }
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
  const ranked=rows.filter(x=>x.shiny&&x.missing&&x.eligible&&x.give&&left[x.t]&&compare(x.id).hard);
  for(const x of ranked)x.value=priority(x.id)-x.give.cost*2;
  ranked.sort((a,b)=>b.t-a.t||b.value-a.value||a.at-b.at);
  const recommend=[];
  if(wishes.length<5)for(const id of ids){
    if(id===132||!unlocked(id)||!normal(id)||!left[tier(id)]||wishes.some(x=>x.id===id&&x.shiny))continue;
    if((forms.get(id)||[id]).every(x=>owned.has(x)||!compare(x).hard))continue;
    const w={id,shiny:true};let hit=null,first=null;
    for(let min=start;min<=start+30&&!hit;min++)wishRoll(min,w,x=>{
      if(!x.eligible||!x.missing||!compare(x.id).hard||x.at<now)return;
      first??=x;if(x.give)hit=x;
    });
    if(hit||first)recommend.push({id,offer:hit||first,value:priority(id)+(hit?100:0)-((hit||first).at-now)/MINUTE});
  }
  recommend.sort((a,b)=>b.value-a.value||a.id-b.id);
  return {rows,ranked,left,caps,wishes,recommend:recommend.slice(0,5),safe,compare,day,side:!!S.link,owned,normal,unlocked,spare,tier};
}
P.dailyTiles=(s,now=Date.now())=>{
  if(!s||s.lockOnly)return [];
  const day=P.ugDate(now),badges=s.story?.badges||[],list=[];
  function add(key,tab,icon,name,value,max,detail){
    const pct=max?Math.round(100*Math.min(max,Math.max(0,value))/max):null;
    list.push({key,tab,icon,name,value,max,pct,detail});
  }
  for(const [key,icon,name] of [['candy','🍬','工厂'],['bloc','🧁','方块']]){
    const e=P.eventDaily(s,key,now);
    if(s[key]?.run)add(key,key,icon,name,'▶',0,e.text);
    else if(e.left)add(key,key,icon,name,e.left,e.max,e.text);
  }
  if(badges.includes('Maître')||s.raidDaily?.open){
    const done=s.raidDaily?.day===day?s.raidDaily.done:[];
    const keys=['kanto','johto','hoenn','sinnoh','unova','kalos'].filter((k,i)=>badges.includes(['Maître','Maître Johto','Maître Hoenn','Maître Sinnoh','Maître Unys','Maître Kalos'][i]));
    const pending=keys.filter(k=>!done.includes(k));
    if(pending.length||!keys.length)add('raid','raids','⚔️','团战','待核',0,'异色团体战 · 当日开放地区以游戏为准');
  }
  if(s.under){
    const u=s.under,max=8+Math.min(2,+u.extra||0);
    const left=Math.max(0,max-(u.day&&u.day!==day?0:+u.sent||0));
    const ready=(u.slots||[]).filter(x=>x.rc||x.end&&x.end<=now).length;
    if(ready||left)add('ug','ug','⛏️','地下',ready?'领'+ready:left,ready?0:max,'地下通道 · 可领 '+ready+' 队 · 还可派 '+left+' 趟');
  }
  if(s.worldLive&&badges.includes('Maître Sinnoh')){
    const hour=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Paris',hour:'2-digit',hourCycle:'h23'}).format(now);
    const d=(new Date(day).getUTCDay()+2-(Number(hour)<18?1:0))%7;
    if(d<3)add('world','raids','🌐','世界','待核',0,'世界首领 · 请核对护盾和今日出战次数');
  }
  const ready=(s.eggs||[]).filter(e=>e?.hatchAt&&e.hatchAt<=now).length;
  if(ready)add('egg','breed','🥚','孵蛋','领'+ready,0,'可领 '+ready+' 枚蛋');
  return list;
};
P.dailyHTML=(s,now=Date.now(),home=false)=>{
  const tiles=P.dailyTiles(s,now);
  if(!tiles.length)return '';
  return '<span class="pcp-daily" aria-label="今日待办，数字为剩余次数">'+tiles.map(x=>{
    const tag=home?'button':'span',attr=home?'type="button" data-t':'tabindex="0" role="link" data-pcp-jump';
    const title=x.detail;
    return `<${tag} ${attr}="${x.tab}" data-daily="${x.key}" title="${title}" aria-label="${title}"><span aria-hidden="true">${x.icon}</span><b>${x.max?'余':''}${x.value}</b><small>${x.name}</small><i style="width:${x.pct??100}%"></i></${tag}>`;
  }).join('')+'</span>';
};
P.market72=market72;
P.blocTaste81=(snap,id,entry)=>{
  const today=P.ugDate();
  const row=[entry,snap?.program8?.day===today?{...snap.program8.bloc,day:today}:null].find(x=>
    x?.day===today&&+x.boss===+id&&['atk','def','spa','spd','spe','all'].includes(x.taste));
  return row?.taste||'atk';
};
P.eventDaily=(snap,kind,now=Date.now())=>{
  const day=P.ugDate(now),ev=snap?.[kind],badges=snap?.story?.badges||[];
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
  const m=P.market72(raw,D,now,60,true);
  const compare={},eligible=[],missing=[];
  for(const key of Object.keys(D.species.sp)){
    const id=+key;
    if(!m.owned.has(id))missing.push(id);
    if(m.normal(id)&&m.unlocked(id)&&id!==132)eligible.push(id);
  }
  for(const id of eligible){const c=m.compare(id);if(c.hard)compare[id]=c}
  return {minute:Math.floor(now/60000),compare,eligible,missing,left:m.left,caps:m.caps,side:m.side,
    recommend:m.recommend,wishes:m.wishes,safe:m.safe,
    rows:m.rows.filter(x=>x.shiny&&compare[x.id]&&x.missing).sort((a,b)=>a.at-b.at)};
};
})(typeof window!=='undefined'?window.PCP:globalThis.PCP);

// 0.8. Estimates are conditional on a route being open. No trading odds inferred.
(function(P){
const presets8={
 auto:['自主轮班',true,false,true],
 story:['主线备战',false,false,false],flash:['异色补缺',true,false,false],
 mega:['超级石',false,true,false],xp:['练级',false,false,true],
 resources:['资源收益',false,false,false],sleep:['睡前值守',true,false,true],
 mixed:['综合收集',true,true,true],custom:['自定义']
};
function rarity8(p,cap,ms,shiny=1){
 if(!(p>0&&cap>0&&ms>0&&shiny>0)||!Number.isFinite(ms))return null;
 const hours=ms/3600000/(p*cap*shiny);
 return {hours,grade:hours>=100?'SSS':hours>=30?'SS':hours>=10?'S':hours>=3?'A':hours>=1?'B':'C'};
}
function atlas8(s,D,now){
 const W=D.wild,ctx=P.wildBuffCtx({...s,now,W}),phase=P.wildPhaseAt(now);
 const seen=new Set(s.dexCaught||[]),shine=P.shinyOwned(s),maps=[],best=new Map();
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
  for(const [id,w] of rates){
   const p=w/total,cr=D.capture[id]||[120,0],cap=cr[1]?3/255:cr[0]*.6/255;
   if(!shine.has(id))missing+=p*cap;
   if(!seen.has(id)){count++;expected+=1-Math.pow(1-p*cap,100)}
   if(!best.has(id)||p>best.get(id).p)best.set(id,{p,ci:c.i,normal:rarity8(p,cap,s.wildPace?.ms),shiny:rarity8(p,cap,s.wildPace?.ms,W.shinyRate)});
  }
  if(count||missing)maps.push({ci:c.i,label:c.label,count,expected,missing});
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
function next83(p,s,days,stones,maps,now){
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
   if(task==='mega')ci=pick(material(task,stones),'per100');
   if(task==='dex'&&s.huntCapture!==false)ci=pick(material(task,maps),'expected');
   if(task==='home')ci=p.home;
   if(task==='xp'||task==='resources'){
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
Object.assign(P,{tasks83,schedule83,next83});
Object.assign(P,{presets8,rarity8,record8,rank8,choice8,atlas8});
})(typeof window!=='undefined'?window.PCP:globalThis.PCP);

// The ordinary published day file is already cached by the game. Never request a draw.
(function(P){
 const regions=['kanto','johto','hoenn','sinnoh','unova','kalos'];
 const names=['关都','城都','丰缘','神奥','合众','卡洛斯'];
 const medals=['Maître','Maître Johto','Maître Hoenn','Maître Sinnoh','Maître Unys','Maître Kalos'];
 const last=[13,29,47,64,82,100];
 function day8(data,day=P.ugDate()){
   if(!day||data?.v!==1||data.day!==day)return null;
   const f=data.raids,ids=f?.days?.[day]||{},bosses={};
   for(const k of regions)if(Number.isSafeInteger(ids[k])&&ids[k]>0)bosses[k]=ids[k];
   const seed=f?.drawFrom&&day>=f.drawFrom&&typeof f.seed==='string'?f.seed:null;
   const candy=data.candy?.day===day?data.candy.type:null,bloc=data.bloc?.day===day?data.bloc:null;
   const mega=data.mega?.week<=day&&Date.parse(day)-Date.parse(data.mega.week)<604800000?data.mega.boss:null;
   const gift=data.noel?.boxes?.[day]?.k;
   return {day,bosses,seed,candy,bloc:bloc&&{boss:bloc.boss,taste:bloc.taste},mega,gift};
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
 function raids8(s,D,day=P.ugDate()){
   const f=s?.program8;if(!f||f.day!==day||!D?.evo||!D.species?.sp)return null;
   const have=P.shinyOwned(s),uid=s.seed?.id;
   const draw=s.raidDaily?.draw?.day===day?s.raidDaily.draw:null;
   const reroll=s.raidDaily?.reroll?.day===day?s.raidDaily.reroll:null;
   const eligible=regions.filter((k,i)=>s.story?.badges?.includes(medals[i])||s.story?.unlocked>last[i]);
   const pool=draw?regions.filter(k=>draw.regs?.includes(k)):eligible;
   const ready=!!(uid&&f.seed&&pool.length);
   const first=draw?.rerolled||reroll?.from||draw?.reg||(ready?order8(pool,f.seed,uid):null);
   const used=!!(draw?.rerolled||reroll),current=reroll?.to||draw?.reg||first;
   const finished=s.raidDaily?.day===day&&s.raidDaily.done?.includes(current);
   const next=!used&&!finished&&ready&&pool.includes(current)?order8(pool.filter(k=>k!==current),f.seed,uid,true):null;
   const rows=regions.map((k,i)=>{
     const id=f.bosses[k],known=!!D.species.sp[id],family=known?family8(D.evo,id):[];
     const missing=family.filter(x=>!have.has(x)),has=have.has(id);
     const score=!known?-1:!has?(missing.length===family.length?4:3):missing.length?1:0;
     return {k,region:names[i],id:known?id:null,has,missing,family,score,eligible:pool.includes(k)};
   });
   const a=rows.find(x=>x.k===current),b=rows.find(x=>x.k===next);
   const label=x=>x?.id?D.species.sp[x.id].n:'待同步';
   let action='等游戏同步今日抽取名单';
   if(finished)action='本日已完成';
   else if(a?.id){
     if(used)action='已重抽，保留当前结果';
     else if(!b?.id)action=pool.length===1?'仅一个地区可抽':'重抽结果待同步';
     else action=b.score>a.score?'建议重抽 · '+(b.score===4?'可补全新家族':b.score===3?'可补缺失本体':'当前家族已齐'):
       a.score===b.score?'建议保留 · 补缺价值相同':'建议保留 · 当前更能补缺';
   }
   return {rows,current,next,first,used,finished,action,locked:!!draw,
     text:(used?'已重抽 ':draw?'本次 ':'首抽预计 ')+label(a)+(b?.id?' → 重抽 '+label(b):'')};
 }
 Object.assign(P,{day8,order8,raids8,family8});
})(typeof window!=='undefined'?window.PCP:globalThis.PCP);
