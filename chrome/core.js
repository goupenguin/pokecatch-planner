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
    if(!Array.isArray(a)){o.dex[id]=a;continue}const d={};if(a[0]!=null)d.caught=a[0];if(a.length>3&&a[3]!==null)d.shiny=a[3];o.dex[id]=d}}
  return o;
}
// 树果加成：只挑 key / until 两个字段
function slimBuffs(b){const o={};if(b&&typeof b==='object')for(const [fam,v] of Object.entries(b)){if(v&&typeof v==='object'&&typeof v.key==='string'&&Number.isFinite(+v.until))o[fam]={key:v.key,until:+v.until}}return o}
// ---- 只挑规划需要的字段（白名单），其余一概不带 ----
function slim(raw,meta){
  const S=unpack(raw)||{};const mons=[];
  const add=(m,where)=>{if(m&&m.uid&&m.id)mons.push({u:m.uid,i:m.id,l:m.level||1,x:m.xp||0,s:m.shiny?1:0,r:Math.max(0,Math.min(5,Math.floor(+m.rank||0))),c:m.caughtAt||0,w:where,taste:m.taste||null,fav:m.fav?1:0,...(m.ot?{o:1}:{}),...(Array.isArray(m.ban)&&m.ban.length?{b:m.ban.filter(x=>typeof x==='string').slice(0,40)}:{})})};
  (S.mons||[]).forEach(m=>add(m,'box'));
  ((S.pension&&S.pension.mons)||[]).forEach(x=>add(x&&x.mon,'pension'));
  ((S.under&&S.under.slots)||[]).forEach((sl,j)=>(sl&&sl.mons||[]).forEach(m=>add(m,'under'+j)));
  const dexShiny=[],dexCaught=[];for(const [id,d] of Object.entries(S.dex||{})){if(d&&d.shiny)dexShiny.push(+id);if(d&&((d.caught||0)>0||d.shiny))dexCaught.push(+id)}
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
  return {v:1,readAt:Date.now(),money:Number.isFinite(+S.money)?+S.money:null,lastTick:S.lastTick||null,device:(meta&&meta.device)||'',mons,dexShiny,dexCaught,mega,battles,wildN,items,
    team:S.team||[],teamSets:S.teamSets||null,buddy:(S.buddy&&S.buddy.uid)||null,buffs:slimBuffs(S.buffs),tradeExp:(S.tradeOut&&Number.isFinite(+S.tradeOut.expires))?+S.tradeOut.expires:null,belue:Math.max(0,Math.min(4,+((S.pension&&S.pension.bx)||0))),eggs:((S.pension&&S.pension.eggs)||[]).map(e=>({id:e.id||e.mon&&e.mon.id,hatchAt:e.hatchAt,laidAt:e.laidAt,shiny:!!(e.shiny||e.mon&&e.mon.shiny)})),under,
    pace:S.stats&&+S.stats.playMs>0&&(+S.stats.battles>0||+S.stats.wins>0)?{b:+S.stats.battles||+S.stats.wins,ms:+S.stats.playMs}:null,
    rst:S.adv?{ch:+S.adv.chapter||0,why:S.adv.event?'活动':S.adv.zone?'传说区域':S.adv.tower?'对战塔':S.adv.league?'精英联盟':''}:null,
    badges:S.adv&&S.adv.badges?Object.keys(S.adv.badges).length:null,cur:(S.adv&&S.adv.zone&&typeof S.adv.zone==='object')?{zone:String(S.adv.zone.id==null?'':S.adv.zone.id),foe:String(S.adv.zone.foe==null?'':S.adv.zone.foe),elite:Math.max(0,Math.min(9,Math.floor(+S.adv.zone.elite||0)))}:null,elite:(S.elite&&typeof S.elite==='object')?Object.fromEntries(Object.entries(S.elite).filter(([k,v])=>v&&typeof v==='object').map(([k,v])=>[k,{t:Math.max(0,Math.min(5,+((v.r&&typeof v.r==='object')?v.r.t:v.t)||0)),cx:v.cx&&typeof v.cx==='object'?{won:!!v.cx.won,caught:!!v.cx.caught}:null}])):null,bloc:S.bloc&&typeof S.bloc==='object'?{played:typeof S.bloc.played==='string'?S.bloc.played:null}:null,trainer:S.trainer&&S.trainer.name||null,seed:(S.trainer&&(S.trainer.since!=null||S.trainer.id!=null))?{since:S.trainer.since??'',id:S.trainer.id??''}:null};
}
function readLocalSave(){const s=localStorage.getItem(SAVE_KEY);if(!s)return null;return slim(JSON.parse(s),{device:navigator.userAgent.slice(0,60)})}
// 游戏 fixedRoll 同款算法。seed（since/id）只进私有同步白名单，方便盒子端算进度；绝不进公开仓库，也不含登录信息
function mkRoll(K,since,id){const seed=`${since??''}:${id??''}`;const h=f=>{let ye=1779033703^(K[0]<<16|K[1]),la=3144134277^(K[2]<<16|K[3]);for(let i=0;i<f.length;i++){const c=f.charCodeAt(i);ye=Math.imul(ye^c,2654435761);la=Math.imul(la^c,1597334677)}
  ye=Math.imul(ye^ye>>>16,2246822507)^Math.imul(la^la>>>13,3266489909);la=Math.imul(la^la>>>16,2246822507)^Math.imul(ye^ye>>>13,3266489909);return (4294967296*(2097151&la)+(ye>>>0))/9007199254740992};
  return (f,n,i=0)=>h(`${seed}|${f}|${n}|${i}`)}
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
  const ph=phase==='morning'?'day':phase;const tok=(!times.length)||times.includes(ph)||(phase==='morning'&&times.includes('morning'));
  const wok=(!ws.length)||(weather&&ws.includes(weather));if(tok&&wok)out.push(r)}return out.length?out:pool||[]}
function pickWildAt(R,wildN,pool,myth,mew){if(!R||!pool||!pool.length)return null;let i=0;const roll=()=>R('wildsp',wildN,i++);
  if(myth&&myth.id){if(roll()<mew)return {id:+myth.id,myth:1,share:mew}}
  const tot=pool.reduce((s,p)=>s+(+p.w||0),0)||1;let x=roll()*tot;for(const p of pool){x-=(+p.w||0);if(x<=0)return {id:+p.id,myth:0,share:(+p.w||0)/tot}}
  return {id:+pool[0].id,myth:0,share:(+pool[0].w||0)/tot}}
function predictWildShiny(R,wildN,rate,max=200000){if(!R||!(rate>0))return null;for(let k=0;k<max;k++){if(R('wild',wildN+k,0)<rate)return {left:k+1,at:wildN+k}}return null}
function upcomingWild(R,wildN,pool,myth,mew,rate,n=24){const out=[];if(!R||!pool)return out;for(let k=0;k<n;k++){const at=wildN+k;const sp=pickWildAt(R,at,pool,myth,mew);if(!sp)break;out.push({step:k+1,at,id:sp.id,myth:!!sp.myth,shiny:R('wild',at,0)<rate,share:sp.share})}return out}
// 按地区算下一只野生异色：源码 Ve=SHINY_RATE*(regionDone?2:1)，regionDone=该地区图鉴全捉到（不是异色图鉴）；再乘 buffMult("shiny")
// maps: 该地区所有章节地点在「下一只异色序号」时会出谁
function predictWildRegions(R,wildN,W,opt){const out=[];if(!R||!W||!W.ch)return out;
  const base=+(W.shinyRate||1/2048);const buff=+(opt&&opt.buff)||1;const phase=(opt&&opt.phase)||'day';const caught=new Set((opt&&opt.caught)||[]);const shiny=new Set((opt&&opt.shiny)||[]);
  const regs=opt&&opt.regs||['kanto','johto','hoenn','sinnoh','unova','kalos'];
  const rmeta=(opt&&opt.regions)||{};
  for(const reg of regs){const ids=(rmeta[reg]&&rmeta[reg].ids)||[];const done=ids.length>0&&ids.every(id=>caught.has(+id)||caught.has(String(id)));
    const rate=wildRate(base,done,buff);const next=predictWildShiny(R,wildN,rate);const maps=[];
    if(next){for(const C of W.ch){if(C.reg!==reg)continue;const myth=C.myth||(W.myth&&W.myth[reg])||null;
      for(const rr of C.routes||[]){const pool=wildActivePool(rr.pool,phase,null);const sp=pickWildAt(R,next.at,pool,myth,W.mew||3e-4);if(!sp)continue;
        maps.push({nm:rr.nm,zh:(rr.zh&&!/Route\s*\d+|号道路|道路\s*\d+/i.test(rr.zh)?rr.zh:''),label:C.label,ci:C.i,id:sp.id,myth:!!sp.myth,own:shiny.has(+sp.id)||shiny.has(String(sp.id)),share:sp.share||0,indoor:!!rr.indoor})}}
      maps.sort((a,b)=>(a.own-b.own)||((b.myth|0)-(a.myth|0))||((a.share||1)-(b.share||1))||String(a.label).localeCompare(String(b.label),'zh'))}
    out.push({reg,done,rate,next,maps})}
  return out}
G.PCP={SAVE_KEY,unpack,slim,readLocalSave,mkRoll,predictGem,predictSpot,predictRaid,ownCnt,wildRate,wildActivePool,pickWildAt,predictWildShiny,upcomingWild,predictWildRegions};

})(typeof window!=='undefined'?window:globalThis);
