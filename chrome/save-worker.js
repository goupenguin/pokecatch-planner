/* Parses the save and computes live predictions away from the game page. */
'use strict';
if(typeof importScripts==='function')importScripts((self.__PCP_BASE||'')+'core.js');
function pcpCreateSaveProcessor(self){
const PCP=self.PCP;
let LIVE=null,WILD=null,XPD=null,lvPace=null;
const B={storage:{local:{set:o=>{lvPace=o.pcpLvPace||null}}}};
const dataReady=Promise.all(['live','wild','species','wx','xp'].map(n=>fetch((self.__PCP_BASE||'')+'data/'+n+'.json').then(r=>r.json()).catch(()=>null))).then(([live,wild,sp,wx,xp])=>{LIVE=live;WILD=wild;self.__pcpSP=sp;self.__pcpWX=wx;XPD=xp});
  function phaseNow(){try{const h=+new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Shanghai',hour:'2-digit',hourCycle:'h23'}).format(new Date());if(h>=20||h<8)return 'night';if(h<10)return 'morning';return 'day'}catch(_){return 'day'}}
  function weatherNow0(ci,nm){try{const wx=self.__pcpWX;if(!wx||!wx.ch)return null;const n=(wx.ch[String(ci)]||wx.ch[ci]||{}).nodes||{};const rec=n[nm];if(!rec||!rec.eff)return null;const t0=Date.parse(String(wx.t0).replace(' ','T')+':00+08:00');if(!Number.isFinite(t0))return null;const i=Math.floor((Date.now()-t0)/3600e3);if(i<0||i>=rec.eff.length)return null;const e=rec.eff[i];return e||null}catch(_){return null}}
  function shinyBuff(S){try{const b=S.buffs||{};for(const v of Object.values(b)){if(v&&v.key==='starf-berry'&&+v.until>Date.now())return 2}}catch(_){}return 1}
  function wildNOf(S){return S.wildN!=null&&Number.isFinite(+S.wildN)?Math.max(0,Math.floor(+S.wildN)):Math.max(0,Math.floor(+((S.stats&&S.stats.battles)||0)))}
  function ownShiny(U,id){id=+id;if(U.dex&&U.dex[id]&&U.dex[id].shiny)return true;if(U.dex&&U.dex[String(id)]&&U.dex[String(id)].shiny)return true;
    for(const m of U.mons||[]){if(!m)continue;const mid=m.id!=null?+m.id:(Array.isArray(m)?+m[1]:0);const sh=!!(m.shiny||(Array.isArray(m)&&m[7]&&m[7].shiny));if(mid===id&&sh)return true}return false}
  function regDone(U,reg){return regionCaughtDone(U,reg)}
  function regionCaughtDone(S,reg){try{const r=self.__pcpSP&&self.__pcpSP.regions&&self.__pcpSP.regions[reg];if(!r||!r.ids||!r.ids.length)return false;
    return r.ids.every(id=>{const d=S.dex&&(S.dex[id]||S.dex[String(id)]);if(d&&((+d.caught||0)>0||d.shiny))return true;return ownShiny(S,id)})}catch(_){return false}}
  // The last search proved there was no earlier hit between start and at.
  // Advancing within that interval can therefore reuse the exact same hit.
  let wildHit=null;
  function nextWildHit(R,n,rate,tr){const key=JSON.stringify([tr.since??'',tr.id??'',rate]);
    if(wildHit&&wildHit.key===key&&n>=wildHit.start&&n<=wildHit.at)return {left:wildHit.at-n+1,at:wildHit.at};
    const hit=PCP.predictWildShiny(R,n,rate);wildHit=hit?{key,start:n,at:hit.at}:null;return hit}
  function wildPredict(S0){if(!WILD||!S0||!self.PCP)return null;const S=PCP.unpack?PCP.unpack(S0):S0;if(PCP.setWildMeta)PCP.setWildMeta(WILD);const weatherNow=(ci,nm)=>(PCP.wildRoamWeather&&PCP.wildRoamWeather(S.roam,ci))||weatherNow0(ci,nm);const tr=S.trainer;if(!tr)return null;
    const R=PCP.mkRoll(WILD.key||(LIVE&&LIVE.key),tr.since,tr.id);if(!R)return null;
    if(PCP.setWildBuff){const dexHere={};for(const [id,d] of Object.entries(S.dex||{}))if(d&&d.regs)for(const rg of Object.keys(d.regs))if(d.regs[rg])(dexHere[rg]||(dexHere[rg]=[])).push(+id);const SP=self.__pcpSP&&self.__pcpSP.sp||{};PCP.setWildBuff(PCP.wildBuffCtx({buffs:S.buffs||{},dexHere,tierOf:id=>{const s=SP[id];return s?(+s.y||0):0},linkSide:S.link&&S.link.side,W:WILD}))}
    const ch=+((S.adv&&S.adv.chapter)||0);const C=(WILD.ch||[]).find(x=>x.i===ch);if(!C)return null;
    const nodes=((S.adv&&S.adv.nodes)||[]).map(n=>n&&n.name);const cur=nodes[+((S.adv&&S.adv.node)||0)]||(C.routes[0]&&C.routes[0].nm);
    const route=C.routes.find(r=>r.nm===cur)||C.routes[0];if(!route)return null;
    const ph=phaseNow(),wx=route.indoor?null:weatherNow(C.i,route.nm);const pool=PCP.wildPoolOf?PCP.wildPoolOf(route,ph,wx,C.reg):PCP.wildActivePool(route.pool,ph,wx);
    // 源码 Ve：SHINY_RATE × (该地区图鉴全捉到 ? 2 : 1)，再 × buffMult("shiny")
    const base=+(WILD.shinyRate||(LIVE&&LIVE.k&&LIVE.k.SHINY_RATE)||1/2048);const done=regionCaughtDone(S,C.reg);const rate=PCP.wildRate(base,done,shinyBuff(S));
    const n0=wildNOf(S);const myth=C.myth||(WILD.myth&&WILD.myth[C.reg])||null;const next=nextWildHit(R,n0,rate,tr);
    const A=S.adv||{};const start=(+A.node||0)+(A.battle?1:0);
    const up=PCP.upcomingWildNodes(R,n0,A.nodes,start,C,ph,r=>weatherNow(C.i,r.nm),rate,24,WILD);
    const target=next?PCP.upcomingWildNodes(R,n0,A.nodes,start,C,ph,r=>weatherNow(C.i,r.nm),rate,next.left,WILD).at(-1):null;const maps=[];let curSp=null;if(next){for(const rr of C.routes){const pp=PCP.wildPoolOf?PCP.wildPoolOf(rr,ph,rr.indoor?null:weatherNow(C.i,rr.nm),C.reg):PCP.wildActivePool(rr.pool,ph,rr.indoor?null:weatherNow(C.i,rr.nm));const sp=PCP.pickWildAt(R,next.at,pp,myth,WILD.mew||3e-4);if(!sp)continue;try{PCP.wildStages&&!sp.myth&&(sp.stages=PCP.wildStages(WILD,sp.id,sp.lv,C.reg))}catch(_){}
      const row={nm:rr.nm,zh:(rr.zh&&!/Route\s*\d+|号道路|道路\s*\d+/i.test(rr.zh)?rr.zh:''),label:C.label,id:sp.id,myth:!!sp.myth,own:ownShiny(S,sp.id),share:sp.share||0,stages:sp.stages};maps.push(row);if(rr.nm===route.nm)curSp=row}
      maps.sort((a,b)=>(a.own-b.own)||((b.myth|0)-(a.myth|0))||((a.share||1)-(b.share||1)))}
    curSp=target&&target.step===next.left?target:null;
    return {n0,rate,next,up,maps,cur:curSp,label:C.label,routeZh:(route.zh&&!/Route\s*\d+|号道路|道路\s*\d+/i.test(route.zh)?route.zh:''),route,ph,wx,ci:C.i,reg:C.reg,done}}
  const LVY=[98,91,85,79,73,67],LVR=[100,100,96,89,83,77];
  const remAt=(l,r)=>l>=100?0:(XPD.rem_r0[Math.max(5,l)]||XPD.rem_r0[5])*Math.pow(XPD.rank_xp,r);
  const cumOf=(l,x,r)=>(x||0)-remAt(l,r);
  const xpToL=(l,x,r,L)=>l>=L?0:Math.max(0,((XPD.rem_r0[Math.max(5,l)]||XPD.rem_r0[5])-(L>=100?0:(XPD.rem_r0[L]||0)))*Math.pow(XPD.rank_xp,r)-(x||0));
  let lvObservation=null;function noteLv(b,team){lvObservation={b,team}}
  function teamLv(S0){if(!XPD||!S0)return null;const S=PCP.unpack?PCP.unpack(S0):S0;const ids=Array.isArray(S.team)?S.team:[];const by=new Map((S.mons||[]).filter(m=>m&&m.uid).map(m=>[m.uid,m]));
    const buddy=S.buddy&&S.buddy.uid;const team=[];ids.forEach((u,i)=>{const m=by.get(u);if(m&&(+m.level||1)<100)team.push({uid:u,id:+m.id,sh:!!m.shiny,level:+m.level||1,xp:+m.xp||0,r:Math.max(0,Math.min(5,Math.floor(+m.rank||0))),slot:i,buddy:buddy===u})});
    if(!team.length)return {list:[]};noteLv(S.stats&&S.stats.battles,team);const out={},list=[];
    for(const m of team){const meas=null;const sm=(XPD.slot_mult&&XPD.slot_mult[Math.min(5,m.slot)])||1;const sim=XPD.rate_base*XPD.pinap*sm*(m.buddy?XPD.buddy:1);const rate=meas||sim;
      const t=L=>L==null?null:m.level>=L?{done:1,L}:{L,h:xpToL(m.level,m.xp,m.r,L)/rate};
      const o={uid:m.uid,id:m.id,sh:m.sh,l:m.level,r:m.r,est:!meas,rate,y:t(LVY[m.r]),red:t(m.r>=2?LVR[m.r]:null)};list.push(o);out[m.uid]={rate,est:!meas}}
    try{B.storage.local.set({pcpLvPace:{at:Date.now(),r:out}})}catch(_){}
    return {list}}
// Only reuse a parsed save if every byte outside the root updatedAt number is
// identical. A hash alone cannot safely establish that other fields are unchanged.
// The parser first validates the entire document; this scanner only locates an
// unescaped root key in that validated document. Other spellings fall back.
let previousRaw=null,previousSave=null,updatedSpan=null;
function updatedAtSpan(raw){
  let depth=0,inString=false,escape=false,start=-1;
  for(let i=0;i<raw.length;i++){
    const c=raw[i];
    if(inString){if(escape){escape=false;continue}if(c==='\\'){escape=true;continue}if(c==='"'){
      inString=false;
      if(depth===1&&raw.slice(start,i+1)==='"updatedAt"'){
        let j=i+1;while(/\s/.test(raw[j]||''))j++;if(raw[j]!==':')continue;j++;while(/\s/.test(raw[j]||''))j++;
        const match=/^-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?/.exec(raw.slice(j));
        if(match)return [j,j+match[0].length];
      }
    }continue}
    if(c==='"'){inString=true;start=i}else if(c==='{'||c==='[')depth++;else if(c==='}'||c===']')depth--;
  }return null;
}
function parseSave(raw){
  if(previousRaw!==null&&updatedSpan){
    const [a,b]=updatedSpan, suffix=previousRaw.slice(b), end=raw.length-suffix.length;
    if(end>=a&&raw.startsWith(previousRaw.slice(0,a))&&raw.endsWith(suffix)&&
       /^-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?$/.test(raw.slice(a,end))){
      previousRaw=raw;updatedSpan=[a,end];return previousSave;
    }
  }
  const save=JSON.parse(raw);previousRaw=raw;previousSave=save;updatedSpan=updatedAtSpan(raw);return save;
}
// slim() and its signature depend only on the parsed save and device, apart
// from readAt. parseSave() preserves object identity only after an exact
// byte-for-byte comparison excluding validated root updatedAt.
let slimSave=null,slimDevice=null,slimSnapshot=null,slimSignature=null;
// 0.4.21 轻量内容指纹：以前把整份快照（1288 只约 16 万字）拼成字符串当签名；现在宝可梦列表逐只按字段做 2 路 32 位哈希
// （字符串哈希按值缓存，不拼大字符串），其余小字段（金钱、道具、地下、当前战斗、精英、图鉴、捕捉次数、树果等）照旧逐字比较。
// 内容哪怕变 1 个字段签名都会变，只是不再每次分配十几万字的大字符串。
const strH=new Map();
function hs(s){let h=strH.get(s);if(h!==undefined)return h;let a=0x811c9dc5,b=0x9e3779b1;for(let i=0;i<s.length;i++){const c=s.charCodeAt(i);a=Math.imul(a^c,16777619);b=Math.imul(b^c,2246822519)}h=[a>>>0,b>>>0];if(strH.size>20000)strH.clear();strH.set(s,h);return h}
function snapSig(snap){let a=0x12345678,b=0x9abcdef0;const mix=(x,y)=>{a=Math.imul(a^x,16777619)+y|0;b=Math.imul(b^y,2246822519)+x|0;b^=b>>>15};
  const mons=snap.mons||[];mix(mons.length,7);
  for(const m of mons){for(const k in m){const v=m[k];const kh=hs(k);if(typeof v==='number'){const lo=v|0,hi=Math.floor(v/4294967296)|0;mix(kh[0]^lo,kh[1]^hi);if(v!==Math.floor(v)){const h=hs(String(v));mix(h[0],h[1])}}else if(typeof v==='string'){const h=hs(v);mix(kh[0]^h[0],kh[1]^h[1])}else if(v==null){mix(kh[0],kh[1]^(v===null?1:2))}else{const h=hs(JSON.stringify(v));mix(kh[0]^h[0],kh[1]^h[1])}}mix(0x55,0xaa)}
  const rest={};for(const k in snap)if(k!=='mons'&&k!=='readAt'&&k!=='src')rest[k]=snap[k];
  return (a>>>0).toString(36)+'.'+(b>>>0).toString(36)+'|'+JSON.stringify(rest)}
self.__pcpSnapSig=snapSig;
// The packed format otherwise expands the same roster several times per job.
// Reuse only while parseSave() returns that exact same immutable object.
let decodedSource,decodedValue,decodedReady=false;
function decodedSave(save){
  if(!decodedReady||decodedSource!==save){decodedSource=save;decodedValue=PCP.unpack?PCP.unpack(save):save;decodedReady=true}
  return decodedValue;
}
let lvKey=null,lvCached=null,lvCachedObservation=null,lvCachedPace=null;
// Wild predictions depend on the save, Shanghai time of day, hourly weather,
// and whether the shiny berry buff has expired. Reuse only the same validated
// parsed object and the same time-dependent inputs; clock changes are allowed.
let wildSave=null,wildHour=null,wildBuff=null,wildCached=null,wildReady=false;
function cachedWild(save){
  const unpacked=decodedSave(save),hour=Math.floor(Date.now()/3600000),buff=shinyBuff(unpacked);
  if(wildReady&&wildSave===save&&wildHour===hour&&wildBuff===buff)return wildCached;
  const result=wildPredict(unpacked);
  wildSave=save;wildHour=hour;wildBuff=buff;wildCached=result;
  // Do not reuse a result computed across a weather/phase or buff boundary.
  wildReady=hour===Math.floor(Date.now()/3600000)&&buff===shinyBuff(unpacked);
  return result;
}
self.onmessage=async event=>{
  const m=event.data||{};if(m.type!=='save')return;
  try{
    const save=parseSave(m.raw);let snapshot,signature;
    if(save===slimSave&&m.device===slimDevice&&slimSnapshot){
      snapshot={...slimSnapshot,readAt:Date.now()};signature=slimSignature;
    }else{
      snapshot=PCP.slim(decodedSave(save),{device:m.device});
      signature=snapSig(snapshot);
      slimSave=save;slimDevice=m.device;slimSnapshot=snapshot;slimSignature=signature;
    }
    let wild=null,lv=null,observation=null,pace=null;
    if(m.active){await dataReady;lvObservation=null;lvPace=null;try{wild=cachedWild(save)}catch(_){}try{
      // Key exactly the team fields read by teamLv. Battle HP and unrelated
      // roster changes do not alter advice, but XP, rank and membership do.
      const unpacked=decodedSave(save)||{},ids=Array.isArray(unpacked.team)?unpacked.team:[];
      const members=new Map((unpacked.mons||[]).filter(m=>m&&m.uid).map(m=>[m.uid,m]));
      const key=JSON.stringify([unpacked.buddy&&unpacked.buddy.uid,ids.map(u=>{const m=members.get(u);return m?[u,m.uid,m.id,m.shiny,m.level,m.xp,m.rank]:[u]})]);
      if(key===lvKey){lv=lvCached;observation=lvCachedObservation?{b:save.stats&&save.stats.battles,team:lvCachedObservation.team}:null;pace=lvCachedPace?{at:Date.now(),r:lvCachedPace.r}:null}
      else{lv=teamLv(decodedSave(save));observation=lvObservation;pace=lvPace;lvKey=key;lvCached=lv;lvCachedObservation=observation;lvCachedPace=pace}
    }catch(_){}}
    let D0=save;try{D0=decodedSave(save)||save}catch(_){}const cxTries={};try{for(const [z,v] of Object.entries(D0.elite||{})){if(v&&v.cx&&typeof v.cx==='object')cxTries[z]={tries:Math.max(0,Math.floor(+v.cx.tries||0)),caught:!!v.cx.caught,won:!!v.cx.won}}}catch(_){}
    // 0.4.20：悬浮条传说统计要读捕捉次数、树果和活动队伍；异色精英捕捉战的次数记在 elite[区域].cx.tries
    const pageSave={adv:save.adv,mega:save.mega,trainer:save.trainer,stats:save.stats,legTries:D0.legTries||save.legTries||{},buffs:D0.buffs||save.buffs||null,eventTeams:D0.eventTeams||save.eventTeams||null,cxTries};
    self.postMessage({type:'result',id:m.id,why:m.why,save:pageSave,snapshot,signature,wild,lv,observation,pace});
  }catch(error){self.postMessage({type:'error',id:m.id,message:String(error&&error.message||error)})}
};

return self.onmessage;
}
if(typeof importScripts==='function')pcpCreateSaveProcessor(self);
else self.__pcpCreateSaveProcessor=pcpCreateSaveProcessor;
