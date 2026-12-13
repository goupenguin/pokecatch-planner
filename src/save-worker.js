/* Parses the save and computes live predictions away from the game page. */
'use strict';
if(typeof importScripts==='function')importScripts((self.__PCP_BASE||'')+'core.js',(self.__PCP_BASE||'')+'calc.js');
function pcpCreateSaveProcessor(self){
const PCP=self.PCP;
let LIVE=null,WILD=null,XPD=null,lvPace=null;
const B={storage:{local:{set:o=>{lvPace=o.pcpLvPace||null}}}};
let candyData,candyPlan,smartPlan;
let loadedData,retryDataAt=0;const dataReady=()=>Date.now()<retryDataAt?null:loadedData ||= Promise.all(['live','wild','species','wx','xp'].map(n=>fetch((self.__PCP_BASE||'')+'data/'+n+'.json').then(r=>r.ok===false?null:r.json()).catch(()=>null))).then(([live,wild,sp,wx,xp])=>{LIVE=live;WILD=wild;self.__pcpSP=sp;self.__pcpWX=wx;XPD=xp;candyData={live,species:sp};
  if(!live||!wild||!sp||!wx||!xp){loadedData=null;retryDataAt=Date.now()+15000}
  wildReady=false;lvKey=null;
});
  function phaseNow(){try{const h=+new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Shanghai',hour:'2-digit',hourCycle:'h23'}).format(new Date());if(h>=20||h<8)return 'night';if(h<10)return 'morning';return 'day'}catch(_){return 'day'}}
  function weatherNow0(ci,nm){try{const wx=self.__pcpWX;if(!wx||!wx.ch)return null;const n=(wx.ch[String(ci)]||wx.ch[ci]||{}).nodes||{};const rec=n[nm];if(!rec||!rec.eff)return null;const t0=Date.parse(String(wx.t0).replace(' ','T')+':00+08:00');if(!Number.isFinite(t0))return null;const i=Math.floor((Date.now()-t0)/3600e3);if(i<0||i>=rec.eff.length)return null;const e=rec.eff[i];return e||null}catch(_){return null}}
  function shinyBuff(S){try{const b=S.buffs||{};for(const v of Object.values(b)){if(v&&v.key==='starf-berry'&&+v.until>Date.now())return 2}}catch(_){}return 1}
  function wildNOf(S){return S.wildN!=null&&Number.isFinite(+S.wildN)?Math.max(0,Math.floor(+S.wildN)):Math.max(0,Math.floor(+((S.stats&&S.stats.battles)||0)))}
  function regionCaughtDone(S,reg){
    const registered=PCP.wildRegistered(self.__pcpSP,{dexCaught:Object.keys(S.dex||{}).filter(id=>S.dex[id]).map(Number)});
    return PCP.wildRegionDone(self.__pcpSP?.regions?.[reg],registered);
  }
  // The last search proved there was no earlier hit between start and at.
  // Advancing within that interval can therefore reuse the exact same hit.
  let wildHit=null;
  function nextWildHit(R,n,rate,tr){const key=JSON.stringify([tr.since??'',tr.id??'',rate]);
    if(wildHit&&wildHit.key===key&&n>=wildHit.start&&n<=wildHit.at)return {left:wildHit.at-n+1,at:wildHit.at};
    const hit=PCP.predictWildShiny(R,n,rate);wildHit=hit?{key,start:n,at:hit.at}:null;return hit}
  function wildPredict(S0,done){if(!WILD||!self.__pcpSP?.regions||!S0||!self.PCP)return null;const S=PCP.unpack?PCP.unpack(S0):S0;if(PCP.setWildMeta)PCP.setWildMeta(WILD,S.adv?.gifts||{});const weatherNow=(ci,nm)=>(PCP.wildRoamWeather&&PCP.wildRoamWeather(S.roam,ci))||weatherNow0(ci,nm);const tr=S.trainer;if(!tr)return null;
    const R=PCP.mkRoll(WILD.key||(LIVE&&LIVE.key),tr.since,tr.id);if(!R)return null;
    if(PCP.setWildBuff){
      const now=Date.now(),b=S.buffs||{};
      const hasDex=b.dex&&+b.dex.until>now&&b.dex.key==='enigma-berry'&&!(b.dex.side==='from'&&S.link&&S.link.side==='to');
      const hasRare=b.rare&&+b.rare.until>now&&!(b.rare.side==='from'&&S.link&&S.link.side==='to');
      if(hasDex||hasRare){
        const dexHere={};
        if(hasDex)for(const [id,d] of Object.entries(S.dex||{}))if(d&&d.regs)for(const rg of Object.keys(d.regs))if(d.regs[rg])(dexHere[rg]||(dexHere[rg]=[])).push(+id);
        const SP=self.__pcpSP&&self.__pcpSP.sp||{};
        PCP.setWildBuff(PCP.wildBuffCtx({buffs:b,dexHere,tierOf:id=>{const s=SP[id];return s?(+s.y||0):0},linkSide:S.link&&S.link.side,W:WILD,now}));
      }else PCP.setWildBuff(null);
    }
    const ch=+((S.adv&&S.adv.chapter)||0);const C=(WILD.ch||[]).find(x=>x.i===ch);if(!C)return null;
    const nodes=((S.adv&&S.adv.nodes)||[]).map(n=>n&&n.name);const cur=nodes[+((S.adv&&S.adv.node)||0)]||(C.routes[0]&&C.routes[0].nm);
    const route=C.routes.find(r=>r.nm===cur)||C.routes[0];if(!route)return null;
    const ph=phaseNow(),wx=route.indoor?null:weatherNow(C.i,route.nm);
    // 源码 Ve：SHINY_RATE × (该地区图鉴全捉到 ? 2 : 1)，再 × buffMult("shiny")
    const base=+(WILD.shinyRate||(LIVE&&LIVE.k&&LIVE.k.SHINY_RATE)||1/2048);done??=regionCaughtDone(S,C.reg);const rate=PCP.wildRate(base,done,shinyBuff(S));
    const n0=wildNOf(S);const next=nextWildHit(R,n0,rate,tr);
    const A=S.adv||{};const start=(+A.node||0)+(A.battle?1:0);const rawNodes=Array.isArray(A.nodes)?A.nodes:[];
    const up=PCP.upcomingWildNodes(R,n0,rawNodes,start,C,ph,r=>weatherNow(C.i,r.nm),rate,24,WILD);
    // P-12：先数剩余野生格数量，next.left<=up.length 直接 O(1) 复用，超出剩余格数直接 null，不再整章重算 next.left 格，且删除无用的死代码 maps 循环
    let curSp=null;
    if(next){
      if(next.left<=up.length){
        const cand=up[next.left-1];curSp=cand&&cand.step===next.left?cand:null;
      }else{
        let wCnt=0,hitNodeIdx=-1;
        for(let ni=Math.max(0,start|0);ni<rawNodes.length;ni++){
          const nd=rawNodes[ni];if(!nd||nd.type!=='wild'||nd.roamer)continue;
          wCnt++;if(wCnt===next.left){hitNodeIdx=ni;break}
        }
        if(hitNodeIdx>=0){
          const nd=rawNodes[hitNodeIdx],rr=(C.routes||[]).find(r=>r.nm===nd.name);
          if(rr){
            const pp=PCP.wildPoolOf?PCP.wildPoolOf(rr,ph,rr.indoor?null:weatherNow(C.i,rr.nm),C.reg):PCP.wildActivePool(rr.pool,ph,rr.indoor?null:weatherNow(C.i,rr.nm));
            const myth=C.myth||(WILD.myth&&WILD.myth[C.reg])||null;
            const sp=PCP.pickWildAt(R,next.at,pp,myth,WILD.mew||3e-4);
            if(sp){
              try{PCP.wildStages&&!sp.myth&&(sp.stages=PCP.wildStages(WILD,sp.id,sp.lv,C.reg))}catch(_){}
              curSp={step:next.left,at:next.at,id:sp.id,myth:!!sp.myth,shiny:R('wild',next.at,0)<rate,share:sp.share,lv:sp.lv,stages:sp.stages,node:hitNodeIdx};
            }
          }
        }
      }
    }
    return {n0,rate,next,up,maps:[],cur:curSp,label:C.label,routeZh:(route.zh&&!/Route\s*\d+|号道路|道路\s*\d+/i.test(route.zh)?route.zh:''),route,ph,wx,ci:C.i,reg:C.reg,done}}
  const LVY=self.PCC.YELLOW,LVR=self.PCC.RED;
  let lvObservation=null;function noteLv(b,team){lvObservation={b,team}}
  function teamLv(S,by){if(!XPD||!S)return null;const ids=Array.isArray(S.team)?S.team:[];
    const buddy=S.buddy&&S.buddy.uid;const team=[];ids.forEach((u,i)=>{const m=by.get(u);if(m&&(+m.level||1)<100)team.push({uid:u,id:+m.id,sh:!!m.shiny,level:+m.level||1,xp:+m.xp||0,r:Math.max(0,Math.min(5,Math.floor(+m.rank||0))),slot:i,buddy:buddy===u})});
    if(!team.length)return {list:[]};noteLv(S.stats&&S.stats.battles,team);const out={},list=[];
    for(const m of team){const meas=null;const rate=self.PCC.xpRate(candyPlan.rules?.region,m.slot,m.buddy,XPD);
      const t=L=>{if(L==null)return null;if(m.level>=L)return {done:1,L};const xp=self.PCC.candyXpTo({l:m.level,x:m.xp,r:m.r},L,candyPlan.rules);return xp==null?{L,blocked:true}:{L,h:xp/rate}};
      const o={uid:m.uid,id:m.id,sh:m.sh,l:m.level,r:m.r,est:!meas,rate,green:t(candyPlan.lines[m.r]),dose:candyPlan.rows.find(row=>row.uid===m.uid),y:t(LVY[m.r]),red:t(m.r>=2?LVR[m.r]:null)};list.push(o);out[m.uid]={rate,est:!meas}}
    try{B.storage.local.set({pcpLvPace:{at:Date.now(),r:out}})}catch(_){}
    return {list,mult:candyPlan.rules?.mult}}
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
  // P-04: 字符串完全未变时 O(1) 立即复用，零切片、零正则、零 JSON.parse
  if(raw===previousRaw&&previousSave)return previousSave;
  // Validate key depth only when the prefix could be a timestamp-only edit.
  // Most gameplay changes occur earlier; no JS traversal of the whole save.
  if(previousRaw!==null&&updatedSpan===undefined){
    const pos=previousRaw.indexOf('"updatedAt"');
    if(pos>=0&&raw.startsWith(previousRaw.slice(0,pos+11)))updatedSpan=updatedAtSpan(previousRaw);
  }
  if(previousRaw!==null&&updatedSpan){
    const [a,b]=updatedSpan, suffix=previousRaw.slice(b), end=raw.length-suffix.length;
    if(end>=a&&raw.startsWith(previousRaw.slice(0,a))&&raw.endsWith(suffix)&&
       /^-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?$/.test(raw.slice(a,end))){
      previousRaw=raw;updatedSpan=[a,end];return previousSave;
    }
  }
  const save=JSON.parse(raw);previousRaw=raw;previousSave=save;updatedSpan=undefined;return save;
}
// slim() and its signature depend only on the parsed save and device, apart
// from readAt. parseSave() preserves object identity only after an exact
// byte-for-byte comparison excluding validated root updatedAt.
let slimSave=null,slimDevice=null,slimSnapshot=null,slimSignature=null,slimCalcSig=null;
// 0.4.21 轻量内容指纹 + 0.4.25 P-21 拆分 calcSig（剔除仅影响显示的 XP/钱/场次/节点，避免挂机练级触发重算调度）
const strH=new Map();
function hs(s){let h=strH.get(s);if(h!==undefined)return h;let a=0x811c9dc5,b=0x9e3779b1;for(let i=0;i<s.length;i++){const c=s.charCodeAt(i);a=Math.imul(a^c,16777619);b=Math.imul(b^c,2246822519)}h=[a>>>0,b>>>0];if(strH.size>20000)strH.clear();strH.set(s,h);return h}
function snapSig(snap){let a=0x12345678,b=0x9abcdef0;const mix=(x,y)=>{a=Math.imul(a^x,16777619)+y|0;b=Math.imul(b^y,2246822519)+x|0;b^=b>>>15};
  const mons=snap.mons||[];mix(mons.length,7);
  for(const m of mons){for(const k in m){const v=m[k];const kh=hs(k);if(typeof v==='number'){const lo=v|0,hi=Math.floor(v/4294967296)|0;mix(kh[0]^lo,kh[1]^hi);if(v!==Math.floor(v)){const h=hs(String(v));mix(h[0],h[1])}}else if(typeof v==='string'){const h=hs(v);mix(kh[0]^h[0],kh[1]^h[1])}else if(v==null){mix(kh[0],kh[1]^(v===null?1:2))}else{const h=hs(JSON.stringify(v));mix(kh[0]^h[0],kh[1]^h[1])}}mix(0x55,0xaa)}
  const rest={};for(const k in snap)if(k!=='mons'&&k!=='readAt'&&k!=='src'&&k!=='_sig'&&k!=='_calcSig')rest[k]=snap[k];
  return (a>>>0).toString(36)+'.'+(b>>>0).toString(36)+'|'+JSON.stringify(rest)}
function calcSig(snap){let a=0x23456789,b=0x89abcdef;const mix=(x,y)=>{a=Math.imul(a^x,16777619)+y|0;b=Math.imul(b^y,2246822519)+x|0;b^=b>>>15};
  const mons=snap.mons||[];mix(mons.length,11);
  for(const m of mons){for(const k in m){if(k==='x')continue;const v=m[k];const kh=hs(k);if(typeof v==='number'){const lo=v|0,hi=Math.floor(v/4294967296)|0;mix(kh[0]^lo,kh[1]^hi)}else if(typeof v==='string'){const h=hs(v);mix(kh[0]^h[0],kh[1]^h[1])}else if(v==null){mix(kh[0],kh[1]^(v===null?1:2))}else{const h=hs(JSON.stringify(v));mix(kh[0]^h[0],kh[1]^h[1])}}mix(0x55,0xaa)}
  const skip=new Set(['mons','readAt','src','_sig','_calcSig','money','battles','lastTick','pace','rst','wildN','items','buffs','eggs','eggLaid','eggProgress','eggTick','legTries']);
  const rest={};for(const k in snap)if(!skip.has(k))rest[k]=snap[k];
  if(snap.story)rest.story={u:snap.story.unlocked,b:(snap.story.badges||[]).length,p:(snap.story.paid||[]).length,g:snap.story.gymLeader,a:snap.story.activity};
  return (a>>>0).toString(36)+'.'+(b>>>0).toString(36)+'|'+JSON.stringify(rest)}
self.__pcpSnapSig=snapSig;
self.__pcpCalcSig=calcSig;
// The packed format otherwise expands the same roster several times per job.
// Reuse only while parseSave() returns that exact same immutable object.
let decodedSource,decodedValue,decodedReady=false;
function decodedSave(save){
  if(!decodedReady||decodedSource!==save){decodedSource=save;decodedValue=PCP.unpack?PCP.unpack(save):save;decodedReady=true}
  return decodedValue;
}
let lvKey=null,lvCached=null,lvCachedObservation=null,lvCachedPace=null;
// P-12: 按真实依赖子集缓存 wildPredict（非野生战/仅涨 XP 时 O(1) 命中，不重跑 wildPredict）
let wildDepKey=null,wildHour=null,wildBuff=null,wildCached=null,wildReady=false;
function wildSubKey(unpacked,hour,buff,done){
  const A=unpacked.adv||{},tr=unpacked.trainer||{},b=unpacked.buffs||{};
  const now=Date.now();
  const rareK=b.rare&&+b.rare.until>now?b.rare.key:'';
  const dexK=b.dex&&+b.dex.until>now?b.dex.key:'';
  const ch=+A.chapter||0;
  const roamW=PCP.wildRoamWeather?PCP.wildRoamWeather(unpacked.roam,ch):'';
  const nodes=Array.isArray(A.nodes)?A.nodes:[];
  const nd=+A.node||0;
  const region=WILD?.ch?.find(chapter=>chapter.i===ch)?.reg;
  const dex=unpacked.dex||{};
  const caughtHere=dexK&&region?Object.keys(dex).filter(id=>dex[id]?.regs?.[region]).join(','):'';
  const routeKey=nodes.slice(nd).filter(node=>node?.type==='wild'&&!node.roamer).map(node=>node.name).join(',');
  return [routeKey,caughtHere,JSON.stringify(PCP.wildGifts(A.gifts)),tr.since??'',tr.id??'',ch,nd,A.battle?1:0,nodes.length,nodes[nd]&&nodes[nd].name||'',wildNOf(unpacked),hour,buff,rareK,dexK,unpacked.link&&unpacked.link.side||'',roamW||'',done,b.dex?.side,b.rare?.side].join('|');
}
function cachedWild(save){
  const unpacked=decodedSave(save),hour=Math.floor(Date.now()/3600000),buff=shinyBuff(unpacked);
  const region=WILD?.ch?.find(chapter=>chapter.i===(+unpacked.adv?.chapter||0))?.reg;
  const done=regionCaughtDone(unpacked,region);
  const dk=wildSubKey(unpacked,hour,buff,done);
  if(wildReady&&wildDepKey===dk&&wildHour===hour&&wildBuff===buff)return wildCached;
  const result=wildPredict(unpacked,done);
  wildDepKey=dk;wildHour=hour;wildBuff=buff;wildCached=result;
  // Do not reuse a result computed across a weather/phase or buff boundary.
  wildReady=hour===Math.floor(Date.now()/3600000)&&buff===shinyBuff(unpacked);
  return result;
}
self.onmessage=async event=>{
  const m=event.data||{};
  // P-04: 轻量时间心跳（存档原串未变时只检查天气/树果整点变化，免传 411KB 与 structuredClone 整包快照）
  if(m.type==='timeTick'){
    if(!previousSave){self.postMessage({type:'timeTickResult',id:m.id,unchanged:true});return}
    try{
      await dataReady();
      const prevWild=wildCached;
      const wild=m.active?cachedWild(previousSave):null;
      if(wild===prevWild){self.postMessage({type:'timeTickResult',id:m.id,unchanged:true});return}
      self.postMessage({type:'timeTickResult',id:m.id,unchanged:false,wild});
    }catch(error){self.postMessage({type:'error',id:m.id,message:String(error&&error.message||error)})}
    return;
  }
  if(m.type!=='save')return;
  try{
    const save=parseSave(m.raw);let snapshot,signature,calcSignature;
    if(m.lockOnly){
      decodedReady=wildReady=false;
      decodedSource=decodedValue=slimSnapshot=slimSave=slimSignature=slimCalcSig=null;
      wildCached=smartPlan=candyPlan=null;
      const state=save,snapshot=PCP.lockSnapshot(state);
      self.postMessage({type:'result',id:m.id,why:m.why,snapshot,
        save:{adv:state.adv,trainer:state.trainer,stats:state.stats,buffs:state.buffs}});
      return;
    }
    if(save===slimSave&&m.device===slimDevice&&slimSnapshot){
      snapshot={...slimSnapshot,readAt:Date.now()};signature=slimSignature;calcSignature=slimCalcSig;
    }else{
      snapshot=PCP.slim(decodedSave(save),{device:m.device});
      signature=snapSig(snapshot);calcSignature=calcSig(snapshot);
      slimSave=save;slimDevice=m.device;slimSnapshot=snapshot;slimSignature=signature;slimCalcSig=calcSignature;
    }
    let wild=null,lv=null,observation=null,pace=null;
    if(m.active){await dataReady();lvObservation=null;lvPace=null;try{wild=cachedWild(save)}catch(_){}try{
      smartPlan??=self.PCC.smartCandyCache();
      candyPlan=smartPlan(snapshot,candyData);
      const unpacked=decodedSave(save)||{},ids=Array.isArray(unpacked.team)?unpacked.team:[];
      const members=new Map();
      for(const m of unpacked.mons||[])if(m&&ids.includes(m.uid)){members.set(m.uid,m);if(members.size===ids.length)break}
      const key=JSON.stringify([candyPlan.rules,candyPlan.lines,candyPlan.rows.filter(row=>ids.includes(row.uid)),unpacked.buddy&&unpacked.buddy.uid,ids.map(u=>{const m=members.get(u);return m?[u,m.uid,m.id,m.shiny,m.level,m.xp,m.rank]:[u]})]);
      // P-04: lvKey 未变时 pace 返回 null，避免每分钟重复写 pcpLvPace 触发全扩展 storage.onChanged 广播
      if(key===lvKey){lv=lvCached;observation=lvCachedObservation?{b:save.stats&&save.stats.battles,team:lvCachedObservation.team}:null;pace=null}
      else{lv=teamLv(unpacked,members);observation=lvObservation;pace=lvPace;lvKey=key;lvCached=lv;lvCachedObservation=observation;lvCachedPace=pace}
    }catch(_){}}
    let D0=save;try{D0=decodedSave(save)||save}catch(_){}const cxTries={};try{for(const [z,v] of Object.entries(D0.elite||{})){if(v&&v.cx&&typeof v.cx==='object')cxTries[z]={tries:Math.max(0,Math.floor(+v.cx.tries||0)),caught:!!v.cx.caught,won:!!v.cx.won}}}catch(_){}
    // 0.4.20：悬浮条传说统计要读捕捉次数、树果和活动队伍；异色精英捕捉战的次数记在 elite[区域].cx.tries
    const pageSave={adv:save.adv,road:save.adv?.zone?D0.road?.slice(0,6):null,mega:save.mega,trainer:save.trainer,stats:save.stats,legTries:D0.legTries||save.legTries||{},buffs:D0.buffs||save.buffs||null,eventTeams:D0.eventTeams||save.eventTeams||null,cxTries};
    pageSave.casinoCount=D0.casino?.push?.mc||0;
    pageSave.towerRecord=Math.max(D0.tower?.top||0,D0.tower?.best?.floor||0);
    self.postMessage({type:'result',id:m.id,why:m.why,save:pageSave,snapshot,signature,calcSignature,wild,lv,observation,pace});
  }catch(error){self.postMessage({type:'error',id:m.id,message:String(error&&error.message||error)})}
};

return self.onmessage;
}
if(typeof importScripts==='function')pcpCreateSaveProcessor(self);
else self.__pcpCreateSaveProcessor=pcpCreateSaveProcessor;
