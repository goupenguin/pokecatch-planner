/* 重计算（地下、首领、练级队列）：不碰界面。可在后台（扩展后台）、Web Worker 或页面里运行。
   只读：输入是存档的副本和攻略数据，输出是纯数据。结果按「输入指纹」缓存，输入没变就不重算。 */
(function(G){
'use strict';
// Count optional computation failures without recording inputs or exception details.
const J={optionalFailures:0};let D=null;const C=()=>G.PCC;const Cc0taste=(m,t)=>C().tasteTxt(m,t);
// Theoretical jobs depend on game data, job settings and boss tier, not clock or money.
const theoMemo=new Map(), jobMemo=new Map(), ugUltTheoMemo=new Map(), ugCurMemo=new Map(), ugStepMemo=new Map();
// 硬预算：每个后台计算都有截止时间，到点就用目前最好的结果，不再往下搜（不卡死）
let deadline=0,expired=false,partial176=false,route176;
// Both the daily advice and the route use the same ordered battle inputs.
// The statistical model does not level up mid-trip. The fixed simulation
// does, so validate XP separately against the actors in the completed search
// via roster.matches. The roster stamp already includes stone availability.
function dispatchInputs646(snap,fixed){
  const {money,readAt,savedAt435,lastTick,battles,wildN,pace,wildPace,stonePace108,
    casino,capture505,tradeDeadlines214,_sig,_calcSig,items,mons,...state}=snap;
  const party=fixed?(mons||[]).map(m=>m.x===undefined?m:{...m,x:undefined}):(mons||[]).map(m=>[m.u,m.i,m.l,m.s,m.sb,m.r,m.c,m.w,m.taste,m.fav,
    m.o,m.b,m._o,!!m.borrowed,!!m.lent,m.statMult]);
  return [state,party];
}
function reusableRoute176(snap,roster,sh,ver,fixed=false,planAt689){
  // Full ordered input for dispatch, including per-bay eligibility and
  // reserved fighters. A fixed schedule also depends on remaining time.
  // An overnight worker has one job. Keep the predicted clock out of both
  // live route caches and leave worker deadlines on the real wall clock.
  if(planAt689!==undefined||typeof structuredClone!=='function')return dispatchDay(snap,roster,sh,fixed,planAt689);
  const key=JSON.stringify([ver,J.MOBILE,C().compat,roster.stamp(),fixed,dispatchInputs646(snap,fixed)]);
  const now=Date.now();
  const fresh=!fixed||route176&&now>=route176.at&&(now<route176.until||now-route176.at<30000)&&
    !(snap.under.slots||[]).some(s=>s?.end>route176.at&&s.end<=now);
  if(fresh&&route176?.key===key&&route176.data===D&&!cancelFn?.()&&(!deadline||Date.now()<deadline)){
    const result=structuredClone(route176.result);
    if(roster.matches({tag:'ugday',res:{...result,ugSig:roster.stamp()}},'ugday'))return result;
  }
  const lifetime={},result=dispatchDay(snap,roster,sh,fixed,undefined,lifetime);
  if(result.fixedPlan252)result.ugXp646=roster.fixedStamp646();
  if(!result.over&&!partial176&&!expired&&!cancelFn?.()&&(!deadline||Date.now()<deadline)){
    const saved=refresh479(result,snap.under,result.fixedPlan252?.day226?.plannedAt??now);
    const until=saved.search?.reset?.miss===0?lifetime.until:undefined;
    route176={key,at:Date.now(),until,data:D,result:structuredClone(saved)};
  }
  return result;
}
J.setDeadline=at=>{deadline=at;expired=false};
let DL=0,checks=0,cancelFn=null;
const late=()=>((cancelFn&&cancelFn())?(partial176=true):false)||expired||(DL>0&&++checks>DL&&(partial176=true))||
  (!!deadline&&(checks&31)===0&&(expired=Date.now()>=deadline));J.setLate=()=>{C().late=late};J.setCancel=fn=>{cancelFn=typeof fn==='function'?fn:null};const budget=ms=>{checks=0;DL=ms*20};
const BIOME=PCP_NAMES.biome;
J.stat={passRun:0,passHit:0,eliteSkip:0};const passMemo=new Map();let passSource;
J.setData=d=>{if(D===d)return;D=d;route176=null;day211=frame211=null;memoChars211=0;memo.clear();theoMemo.clear();jobMemo.clear();passMemo.clear();ugUltTheoMemo.clear();ugCurMemo.clear();ugStepMemo.clear();trainingResults874.clear();C().setData(d);C().late=late};
const hash=PCP.inputHash;
J.usesUgRoster=job=>job.k==='ugPicker'||job.k==='ug'||job.k==='ugday'||(job.k==='lv'&&job.goal?.startsWith('ug:'));
const mk=m=>m.u+','+m.i+','+m.l+','+m.r+','+(m.s?1:0)+(m.sb!=null?':'+m.sb:'')+(m.taste?','+JSON.stringify(m.taste.up||{})+(m.taste.h||''):'');
// VX583: Domain-scoped boss pool hash. Ignore strictly dominated low-level
// unranked non-shiny box duplicates when the player already owns >=12 strong
// mons (>=Lv80) and a >=Lv50 copy of the same species, so routine AFK wild
// catches never invalidate all Boss/Raid caches.
const bossPoolHash=(snap,sh)=>{
  const mons=snap.mons||[];
  let strong=0;
  const bestLv=new Map();
  for(let i=0;i<mons.length;i++){
    const m=mons[i],lv=m.l||0;
    if(lv>=80)strong++;
    if(lv>(bestLv.get(m.i)||0))bestLv.set(m.i,lv);
  }
  const prune=strong>=12;
  const rows=[];
  for(let i=0;i<mons.length;i++){
    const m=mons[i];
    if(prune&&(m.l||0)<50&&!(m.r>0)&&!m.s&&!m.taste&&!(m.b&&m.b.length)&&!m._o&&m.sb==null&&(!m.w||m.w==='box')&&(bestLv.get(m.i)||0)>=50&&!D?.species?.sp?.[m.i]?.lg)continue;
    rows.push(C().bossMember739(m,sh));
  }
  rows.sort((a,b)=>String(a[0]).localeCompare(String(b[0])));
  return hash(JSON.stringify([rows,C().bossFaces739(sh)]));
};
function raidInput440(job,snap){
  if(job.k==='lv'&&job.goal?.startsWith('boss:'))return C().bossSideStamp671(snap,+job.goal.slice(5));
  if(job.k==='bossCur')return C().zoneStamp507(snap,job.bid)+C().bossSideStamp671(snap,job.bid);
  if(!['boss','bossAlt','bossUps'].includes(job.k))return '';
  if(!J.MEGA_RAID_IDS.includes(+job.bid))return job.size===6?C().bossOwnStamp647(snap,job.bid)+'|'+C().bossSideStamp671(snap,job.bid):'';
  return C().raidStamp440(snap,+job.bid);
}
const shKey=SH=>Object.entries(SH.reg).map(([k,r])=>k+r.step).join('');
function ownedBest(mons,SH){
  // Compare strength within the same form and colour only. One shiny
  // and one regular of the same species can both occupy a slot.
  const best=new Map();
  for(const m of mons){
    const key=2*m.i+Number(!!m.s),score=C().statMult(m,SH);
    if(score>(best.get(key)?.score??-Infinity))best.set(key,{m,score});
  }
  return Array.from(best.values(),row=>row.m);
}
const nm=id=>(D.species.sp[id]&&D.species.sp[id].n)||('#'+id);
// 版本指纹：游戏版本 + 游戏包 + 本扩展版本（算法一变就整体作废）
J.verOf=(meta,codeVer)=>['rules026',(meta&&meta.game&&meta.game.version)||'',(meta&&meta.game&&meta.game.bundle)||'',codeVer||''].join('|');
// ---- 任务清单（总览/后台预算用）----
function worldElite736(snap){
  const stage=C().bossStage('boss|493|6',snap);
  return !!stage&&!stage.endsWith(':normal');
}
// Jobs queued before the shield fell must pick up the new rules. A manual
// tier is a deliberate preview and remains authoritative for that request.
function worldJob736(job,snap){
  if(!snap?.client640||+job.bid!==493||!(job.k==='boss'||job.k==='bossAlt'||job.k==='bossUps'||
     job.k==='theo'&&job.scope==='boss'))return job;
  const elite=Number.isInteger(job.mode575?.tier)?job.mode575.tier>0:worldElite736(snap);
  const rule=elite?C().BOSSRULE.elite:C().BOSSRULE.plain;
  return !!job.elite===elite&&job.rule===rule?job:{...job,rule,elite:elite?1:0};
}
J.bossJobs=(g,only=null,tiers=null,snap=null)=>{
  const BR=C().BOSSRULE,out=[],dr=g.dailyRaids,today=dr?.days?.[dr.latest]||{};
  const matches=id=>only===null||+id===only;
  const add=(id,rule,size=6,elite=0)=>{
    const bid=+id;
    if(!matches(bid)||tiers&&!tiers.has(bid+'|'+size+'|'+elite))return;
    const j={k:'boss',bid,size,rule};if(elite)j.elite=1;out.push(j);
  };
  for(const id of Object.values(today))add(id,BR.plain);
  for(const b of g.megaRaids||[])add(b.foe,BR.mega);
  const seen=new Set(out.map(j=>j.bid));
  for(const r of D?.live?.raids||[]){const id=+r.mega;if(!id||!matches(id)||seen.has(id))continue;seen.add(id);add(id,BR.plain)}
  const legs=only===null?Object.keys(g.legends||{}):Object.hasOwn(g.legends||{},only)?[only]:[];
  for(const id of legs)add(id,BR.elite,6,1);
  for(const id of legs)add(id,BR.legend);
  if(!tiers)for(const b of g.bloc?.bosses||[])add(b.id,BR.plain,10);
  if(+g.world?.boss===493&&matches(493)){
    // Without a snapshot this is a catalogue lookup, not the run queue.
    const elite=snap?.client640&&worldElite736(snap);
    if(!snap||!elite)add(493,BR.plain);
    if(!snap||elite)add(493,BR.elite,6,1);
  }else if(g.world?.boss!=null)add(g.world.boss,BR.plain);
  return out;
};
// 已经打完的不再算（游戏源码 LegendZones）：精英档 eliteBest = S.elite[id].r.t（或 .t），5 档都打完后只剩异色捕捉；
// 超级团体战：chromaStage 在 cx.caught 时为 3（已抓），就算打完；普通传说：cx.caught 或已经抓到
J.MEGA_RAID_IDS=[71501,73801,73821,77191,71502,73841,73811,73831];
J.cleared=(snap,j)=>{if(!j||j.k!=='boss')return false;const E=(snap&&snap.elite)||{};const e=E[C().bossZone(j.bid)];const cx=e&&e.cx;
  if(snap?.client640&&+j.bid===493)return C().bossStage('boss|493|6',snap)?.endsWith(':done')||false;
  if(J.MEGA_RAID_IDS.includes(+j.bid))return !!(cx&&cx.caught);
  if(j.elite)return !!(e&&(+(e.r?.t??e.t)||0)>=5&&cx&&cx.caught);
  return false};
// Both full and visible schedules share the same source order, eligibility and clear checks.
J.battleJobs466=(snap,guides,only=null,tiers=null)=>{
  const cur=snap.cur,current=[];
  if(cur?.foe!=null&&(only===null||+cur.foe===only)){
    const uids=C().zoneTeam164(snap).map(m=>m.u);
    if(uids.length)current.push({k:'bossCur',bid:+cur.foe,uids,mode:{elite:cur.elite||0,chroma:cur.chroma||0}});
  }
  const ids=snap.dexCaught||[],caught=only===null?new Set(ids):null;
  const has=id=>caught?caught.has(id):ids.includes(id);
  let drives;
  const boss=J.bossJobs(guides,only,tiers,snap).filter(j=>{
    if(C().isDrive93(j.bid)){
      drives??=C().driveMask496(snap);
      const stage=C().driveStage496(j.bid,snap,drives);
      return stage===(j.elite?'capture':'normal');
    }
    if(Object.hasOwn(guides.legends||{},j.bid)){
      if(j.elite&&!has(j.bid)&&!has(+(D?.species?.sp?.[j.bid]?.b||j.bid))){J.stat.eliteSkip++;return false}
      if(!j.elite&&j.rule===C().BOSSRULE.legend&&has(j.bid))return false;
    }
    return !J.cleared(snap,j);
  });
  if(boss.length>1)boss.sort((a,b)=>(b.elite?1:0)-(a.elite?1:0));
  return {current,boss};
};
J.allJobs=(snap,guides)=>{const out=C().ugBiomes().map(b=>({k:'ug',b}));out.push(snap?.localUnder689&&!snap.eggServer&&snap.under?.seqKnown252!==false&&Number.isSafeInteger(snap.under?.seq)?{k:'ugday',fixed252:true}:{k:'ugday'});
  for(const s of (snap.under&&snap.under.slots)||[])if(s&&!s.trip&&s.rc==null&&s.mons&&s.mons.length)out.push({k:'cur',theme:s.theme,uids:s.mons,...(s.from&&s.from>1?{start:+s.from}:{})});
  const {current,boss}=J.battleJobs466(snap,guides);
  out.push(...current,{k:'lv',goal:'ug:all'});
  // 理论最强队（和存档无关，每个版本只算一次，排在最后慢慢算）
  const ids=(guides&&guides._theo)||null;const theo=[];
  if(ids&&ids.length){
    if(!J.ugStudy874(snap,'obtainable'))theo.push({k:'theo',scope:'ug',ids});
    for(const j of boss)theo.push({k:'theo',scope:'boss',bid:j.bid,size:j.size,rule:j.rule,elite:j.elite||0,ids})
  }
  return out.concat(boss,theo)};
// ---- 指纹（只算很便宜的东西）----
// 正在忙的宝可梦（游戏源码：在培育屋 S.pension.mons[].mon，或正在地下通道 S.under.slots[].mons；游戏里这两种都不能编进队伍）
J.busyOf=snap=>{const B=new Map();for(const m of (snap&&snap.mons)||[]){const w=m.w||'box';if(w==='pension')B.set(String(m.u),{where:'pension'});else if(w!=='box'&&!/^under\d+$/.test(w))B.set(String(m.u),{where:w});else if(/^under\d+$/.test(w)){const sl=((snap.under&&snap.under.slots)||[])[+w.slice(5)]||{};B.set(String(m.u),{where:'under',back:sl.end||null})}}return B};
// Keep unavailable members in the "when they return" plan, but never use
// that plan as the available lineup. Daily and block jobs have other rules.
function zoneJob671(job){return job.size===6&&C().isZoneBoss671(job.bid)}
function available671(job,snap){
  if(zoneJob671(job))return C().availableBoss496(snap,C().bossRoster670(snap,job.bid).pool,job.bid);
  const busy=J.busyOf(snap);
  return {...snap,mons:snap.mons.filter(m=>!busy.has(String(m.u)))};
}
function pool671(job,snap){
  if(!zoneJob671(job))return snap.mons;
  const roster=C().bossRoster670(snap,job.bid);
  return J.MEGA_RAID_IDS.includes(+job.bid)?roster.pool:roster.ideal;
}
// P-06: WeakMap(snap) 预哈希缓存——107 次 keyOf 主线程耗时从 134ms 压至 <2ms
const SNAP_KEY_WM=new WeakMap();
const obtIdsCache={src:null,ids:null,hash:''};
function obtainableIds(jobIds){
  const excluded=new Set(((D&&D.obtainable&&D.obtainable.excluded)||[]).map(x=>+(typeof x==='object'?x.id:x)));
  excluded.add(73841);
  if(D&&D.obtainable){
    if(obtIdsCache.src===D.obtainable&&obtIdsCache.ids)return obtIdsCache;
    const a=D.obtainable.obtainable||D.obtainable.included||D.obtainable.ids;
    if(Array.isArray(a)){
      const ids=a.map(x=>+(typeof x==='object'?x.id:x)).filter(i=>!excluded.has(i));
      obtIdsCache.src=D.obtainable;obtIdsCache.ids=ids;obtIdsCache.hash=hash(ids.join(','));
      return obtIdsCache;
    }
  }
  const ids=(jobIds||Object.keys((D&&D.species&&D.species.sp)||{}).map(Number)).map(Number).filter(i=>!excluded.has(i));
  return {ids,hash:hash(ids.join(','))};
}
function snapKeyCtx(snap,SH){
  const shK=shKey(SH);
  let c=SNAP_KEY_WM.get(snap);
  if(!c){c={};SNAP_KEY_WM.set(snap,c)}
  if(c.shK!==shK){
    c.shK=shK;
    c.allHash=null;c.nonPenHash=null;c.boxHash=null;c.ugPoolH=null;c.bossPool739=null;
  }
  if(c.busyHash==null){
    c.busyMap=J.busyOf(snap);
    c.busyHash=hash([...c.busyMap.entries()].map(([u,b])=>u+b.where).sort().join(','));
  }
  if(c.tierKey==null){
    try{C().setTiers(snap)}catch(e){J.optionalFailures++}
    c.tierKey=C().tierKey?C().tierKey():'';
  }
  return c;
}
function weatherFor(job,snap){
  const bid=job.goal?.startsWith('boss:')?job.goal.slice(5):job.bid;
  return snap.bossWeather?.[bid]||'';
}
function snapAllHash(snap,c){
  if(c.allHash==null)c.allHash=hash((snap.mons||[]).map(m=>mk(m)+JSON.stringify([m.b,m._o])).sort().join(';'));
  return c.allHash;
}
// The training comparison is independent of live dispatch reservations.
// Use one ordered input per index. Replacing a UID, move, friendship bonus
// or form invalidates it, while money, timestamps and in-level XP do not.
const trainingFrames874=new WeakMap(),trainingResults874=new Map();
function trainingMember874(m){
  return m&&[m.u,m.i,m.l,m.r,!!m.s,m.w,m.c,m.o,m.taste,m.b,m._o,m.sb,m.statMult,
    !!m.pickType735,!!m.borrowed,!!m.lent,m.link89,m.god736];
}
function trainingFrame874(snap){
  const index=PCP.trainingIndex874(snap);
  let frame=trainingFrames874.get(index);
  if(!frame){
    frame=JSON.stringify((snap.mons||[]).map(trainingMember874));
    trainingFrames874.set(index,frame);
  }
  return frame;
}
function snapBoxHash(snap,c){
  if(c.boxHash==null){
    const arr=[];
    for(const m of snap.mons||[]){if(m.w&&m.w!=='box')continue;arr.push(mk(m)+(m.b&&m.b.length?','+m.b.join('.'):''))}
    arr.sort();c.boxHash=hash(arr.join(';'));
  }
  return c.boxHash;
}
// A persistent worker can see several clients. Keep combat inputs in its
// memo and the page's cache keys without including battle counters or XP.
const target736=job=>+(job.goal?.startsWith('boss:')?job.goal.slice(5):job.bid);
J.usesWorld736=job=>target736(job)===493;
const bossJob739=job=>job.k.startsWith('boss')||job.goal?.startsWith('boss:')||job.scope==='boss';
// Upgrade advice also estimates an as-yet unowned shiny of a teammate.
// Keep those regions in the advice key, even if every candidate is ordinary.
const wishRegions739=new WeakMap();
function wishKey739(job,snap,sh){
  if(job.k!=='bossUps'&&(job.k!=='boss'||job.noUps))return '';
  if(!sh.regionOf)return shKey(sh);
  let regions=wishRegions739.get(snap);
  if(!regions){
    regions=new Set();
    for(const m of snap.mons||[])if(!m.s)regions.add(sh.regionOf(m.i));
    wishRegions739.set(snap,regions);
  }
  return [...regions].map(k=>k+(sh.reg[k]?.step||0)).join(',');
}
function clockBoss739(job,snap){
  const id=target736(job);
  const elite=job.mode575?.tier??job.mode?.elite??(job.k==='lv'?
    !C().bossStage(J.tagOf(job),snap)?.endsWith(':normal'):job.elite||job.rule?.elite);
  return !!C().bossUsesClockNight559?.(id,elite);
}
function rulesVersion736(job,snap,ver){
  if(bossJob739(job)){
    ver+='|owner:'+PCP.ugOwner(snap)+'|day:'+PCP.ugDate();
    if(job.k==='lv'){
      const id=target736(job),base=+(D.species.sp[id]?.b||id);
      ver+='|caught:'+Number(!!snap.dexCaught?.some(x=>+x===id||+x===base));
    }
  }
  if(!snap?.client640||J.usesUgRoster(job))return ver; // UG stamps include these inputs.
  const id=target736(job),stamp=id?C().battleStamp736(snap,id):snap.god736?.colourKey||snap.god736?.bonus||0;
  return ver+'|640|'+stamp+(id===493&&job.mode575?'|preview:'+job.mode575.tier+':'+Number(!!job.mode575.chroma):'');
}
// A worker for a different boss receives no world event. Ignore unrelated
// elite stages as well, as they cannot affect this individual fight.
function bossTierKey736(job,snap,legacy){
  const id=target736(job);
  return C().bossStage('boss|'+id+'|6|e',snap)??(snap.client640?'':legacy);
}
const isBloc216=job=>job.k==='boss'&&job.size===10;
J.keyOf=(job,snap,SH,ver,roster,batch={})=>{
  if(isBloc216(job))return 'bloc216|'+ver+'|'+PCP.blocRound216(snap,job.bid).key;
  job=worldJob736(job,snap);
  ver=rulesVersion736(job,snap,ver);
  const stage=C().bossStage(J.tagOf(job),snap);
  if(stage)ver+='|stage:'+stage;
  if(J.usesUgRoster(job)){
    const roster646=roster||PCP.ugRoster(snap);
    const mode=job.k==='ugday'&&snap.ugSearch&&snap.ugSearch!=='standard'?'|'+snap.ugSearch:'';
    const xp=job.k==='ugday'&&job.fixed252?'|fixed252|'+roster646.fixedStamp646():'';
    return J.tagOf(job)+mode+(job.routeOnly?'|route':'')+xp+'|'+roster646.stamp()+'|'+hash(ver+'|'+shKey(SH));
  }
  if(job.k==='theo'){try{C().setTiers(snap)}catch(e){J.optionalFailures++}return 'theo-eng-v1|'+job.scope+'|'+(job.bid||'')+'|'+hash(JSON.stringify(job.rule||{})+'|'+job.size+'|'+job.ids.join(',')+'|'+ver+(job.scope==='boss'?'|'+C().bossModel677(snap)+'|'+JSON.stringify(C().tierScaleOf?C().tierScaleOf(job.bid):''):''))}
  const c=snapKeyCtx(snap,SH);
  if(job.k==='ugult'){
    const mode=job.mode||'obtainable';
    const oh=mode==='all'?'all':obtainableIds(job.ids).hash;
    const extra=Math.max(0,Math.min(3,+(snap.under&&snap.under.extra)||0));
    const study=J.ugStudy874(snap,mode);
    const selected=study?study.order.join(',')+'|'+study.eg.ugTripKey+'|'+study.samples+'|'+study.keys.map(b=>study.zone[b].floor).join(','):'legacy';
    return 'ugult-v7|'+mode+'|'+hash([SH.ugLimit,ver,ugTrainingKey736(snap),c.shK,trainingFrame874(snap),extra,oh,selected].join('|'));
  }
  if(job.k==='story'){
    const t=job.target||{};
    const tid=job.tid||(t.key||((t.ch!=null?t.ch+':':'')+(t.leader||'')));
    const teamK=(snap.team||[]).slice(0,6).map(u=>{const m=(snap.mons||[]).find(x=>x.u===u);return m?mk(m)+(m.b&&m.b.length?','+m.b.join('.'):''):String(u)}).join(';');
    const st=snap.story||{};
    const asw=job.autoSwitch!=null?(job.autoSwitch?1:0):(snap.training&&snap.training.autoSwitch?1:0);
    return 'story-v14|'+(job.solo?1:0)+'|'+tid+'|'+hash(JSON.stringify([snap.seed,snap.dexCaught,t.ch])+'|'+C().storyRoster(snap).scope+'|'+ver+'|'+c.shK+'|'+teamK+'|'+snapBoxHash(snap,c)+'|'+(snap.buddy||'')+'|'+(st.unlocked||0)+'|'+JSON.stringify(st.badges||[])+'|'+tid+'|'+(t.leader||'')+'|'+(t.power||1)+'|'+(t.double?1:0)+'|'+asw+'|'+JSON.stringify(t.team||[])+'|'+(job.n||1000)+'|'+(job.gate||0.8));
  }
  const isElBoss=(job.k==='boss'||job.k==='bossAlt'||job.k==='bossUps')&&(job.elite||(job.rule&&job.rule.elite));
  const phaseNight=bossJob739(job)&&clockBoss739(job,snap)&&snap.bossNight?1:0;
  const phase=job.k.startsWith('boss')||job.goal?.startsWith('boss:')?'|boss-v'+C().bossModel677(snap)+':'+phaseNight+'|'+weatherFor(job,snap)+raidInput440(job,snap):'';
  const tierKey=isElBoss||job.k==='bossCur'||job.goal?.startsWith('boss:')?bossTierKey736(job,snap,c.tierKey):'';
  const shiny=bossJob739(job)?wishKey739(job,snap,SH):c.shK;
  const baseNoBusy=ver+'|boss-eng-v2-full-pool|availability-v2|ug-eng-v2|'+shiny+(isElBoss?'|t'+tierKey:'')+phase;
  const base=baseNoBusy+'|b'+c.busyHash;
  if(job.k==='boss'||job.k==='bossAlt'||job.k==='bossUps')batch.poolHash??=(c.bossPool739??=bossPoolHash(snap,SH));
  if(job.k==='boss'){
    // P-06: 拆出 busyOf！当 splitAlt 开启（页面调度）时主首领缓存不含 busyHash，地下收发不触发无关首领失效
    const m575=job.mode575?'|m'+job.mode575.tier+':'+(job.mode575.chroma?1:0):'';
    const bStr=(job.splitAlt?baseNoBusy:base)+(J.MEGA_RAID_IDS.includes(+job.bid)?'|'+C().roster91(snap):'')+m575;
    return 'boss|'+job.bid+'|'+job.size+(job.noUps?'|nu':'')+'|'+hash(JSON.stringify(job.rule||{})+batch.poolHash+bStr);
  }
  if(job.k==='bossAlt')return 'bossAlt|'+job.bid+'|'+job.size+'|'+hash(JSON.stringify(job.rule||{})+batch.poolHash+base+JSON.stringify(job.mode575||null));
  if(job.k==='bossUps')return 'bossUps|'+job.bid+'|'+job.size+'|'+hash(JSON.stringify(job.rule||{})+batch.poolHash+baseNoBusy+JSON.stringify(job.mode575||null));
  if(job.k==='cur')return 'cur|'+job.theme+(job.preview?'|preview':'')+(job.fixed252?'|local252:'+JSON.stringify([snap.seed,snap.under?.seq,job.offset252||0,!!SH.ugCoin252,snap.under?.plateOpen,snap.under?.plateRemaining252,snap.travelTo]):'')+(job.start&&job.start>1?'|s'+job.start:'')+'|'+hash(job.uids.map(u=>{const m=snap.mons.find(x=>x.u===u);return m?mk(m)+JSON.stringify([m.b,m._o,m.x,!!(m.borrowed||m.lent)]):u}).join(';')+baseNoBusy+'|'+SH.ugLimit+'|'+JSON.stringify(C().candyRules(snap)));
  if(job.k==='bossCur')return 'bossCur|'+job.bid+'|'+hash(job.uids.map(u=>{const m=snap.mons.find(x=>String(x.u)===String(u));return m?JSON.stringify([C().bossMember739(m,SH),m.w||'box']):String(u)}).join(';')+JSON.stringify(C().bossFaces739(SH))+base+'|t'+tierKey+'|mode:'+JSON.stringify(job.mode||null));
  if(job.k==='lv')return 'lv-eng-v1|'+job.goal+'|'+hash((bossJob739(job)?C().roster91(snap)+'|t'+tierKey:snapAllHash(snap,c))+base);
  return job.k+'|'+hash(JSON.stringify(job)+base)};
J.tagOf=job=>job.k==='ugult'?'ugult|'+(job.mode||'obtainable'):job.k==='story'?'story|'+(job.tid||(job.target&&(job.target.key||((job.target.ch!=null?job.target.ch+':':'')+(job.target.leader||''))))||'cur'):job.k==='bossUps'?'bossUps|'+job.bid+'|'+job.size+(job.elite?'|e':''):job.k==='bossAlt'?'bossAlt|'+job.bid+'|'+job.size+(job.elite?'|e':''):job.k==='theo'?'theo|'+job.scope+(job.scope==='boss'?'|'+job.bid+'|'+job.size+(job.elite?'|e':''):''):job.k==='ug'?'ug|'+job.b:job.k==='cur'?'cur|'+job.theme+'|'+job.uids.length:job.k==='bossCur'?'bossCur|'+job.bid:job.k==='boss'?'boss|'+job.bid+'|'+job.size+(job.elite?'|e':''):job.k==='ugday'?'ugday':'lv|'+job.goal;
// ---- 真正的计算 ----
const memo=new Map();
const ugWork874=new WeakMap();
function ugBestMemo(b,roster,SH,key,snap){
  if(key&&memo.has(key))return memo.get(key);
  let workspace=ugWork874.get(roster);
  if(!workspace)ugWork874.set(roster,workspace=new WeakMap());
  const r=trainingBest874(b,roster.pool(b),SH,trainingContext874(snap,SH),workspace);
  if(key&&completeTraining910()){
    if(memo.size>=24)memo.delete(memo.keys().next().value);
    memo.set(key,r);
  }
  return r;
}
function upgrades(b,team,all,SH){const Cc=C(),R=Cc.BOSSRULE.ug;const dep=t=>Cc.ugDepth(b,t,SH,1,48,5);const base=dep(team),out=[];
  const push=(kind,m,t,d,x)=>{if(d>0.3)out.push({kind,gu:m.u,i:m.i,t,d,...x})};
  team.forEach((m,i)=>{const rep=x=>team.map((y,j)=>j===i?x:y);
    if(m.r<5)push('rank',m,`${nm(m.i)} 升到 ${m.r+1} 阶${m.l<100?'（先练到 100 级）':''}（升完回到 5 级，要再练回 100 级）`,dep(rep({...m,_o:{rank:m.r+1,level:100}}))-base,{to:m.r+1});
    if(m.l<100)push('level',m,`${nm(m.i)} 练到 100 级`,dep(rep({...m,_o:{level:100}}))-base);
    const t=Cc.tasteOf(m);if(t&&t.left>0&&t.ratio>1.002&&(t.stat==='atk'||t.stat==='spa'))push('taste',m,Cc0taste(m,t),dep(rep({...m,_o:{...(m._o||{}),cm:1/t.ratio}}))-base,{left:t.left});
    if(!m.s){const sm=all.find(x=>x.i===m.i&&x.s&&x.u!==m.u);
      if(sm)push('shiny',sm,`${nm(m.i)} 换成你已有的异色`,dep(rep(sm))-base,{out:m.u});
      else push('shinyWish',m,`要是有同样等级阶数的异色 ${nm(m.i)}`,dep(rep({...m,s:1}))-base,{hypo:1})}});
  const pool=Cc.ugPool(b,all,SH,12).filter(p=>!team.some(t=>t.u===p.u)).slice(0,8);
  for(const p of pool){let bd=-1e9,slot=0;for(let i=0;i<3;i++){const t=team.slice();t[i]=p;if(!Cc.teamLegal(t,R))continue;const v=dep(t)-base;if(v>bd){bd=v;slot=i}}
    if(bd>0.3)out.push({kind:'swap',gu:p.u,i:p.i,t:`换进 ${nm(p.i)}，换下 ${nm(team[slot].i)}`,d:bd,outi:team[slot].i})}
  const seen=new Set(),res=[];for(const o of out.sort((a,b)=>b.d-a.d)){const k=o.kind+o.gu;if(seen.has(k))continue;seen.add(k);res.push(o)}return res.slice(0,8)}
// 练级：把每只没满级的宝可梦「练到 100 级」后代入目标的那支队伍重新模拟，算它对目标的提升（首领：胜率；地下：多打几层）
// 练级：每只没满级的宝可梦，算「练到 100 级」和「升一阶」两种做法对所选目标的提升（首领：胜率；胜率已满时看每回合多打多少；地下：多打几层）
// A full UG training pass and the six single-biome jobs use the same
// three legal substitutions, 80 paths and seed 5. Keep only exact deltas in
// the worker's current roster, never the entire battle grid or a partial job.
const training576=new WeakMap();
function levelCands(goal,snap,SH,roster){
  const Cc=C(),target=goal.startsWith('boss:')?+goal.slice(5):0;
  const all=target&&Cc.isZoneBoss671(target)?Cc.bossRoster670(snap,target).pool:snap.mons;
  const low=all.filter(m=>m.l<100||m.r<5);
  const meta={goal,n:low.length,nLv:all.filter(m=>m.l<100).length,nRk:all.filter(m=>m.r<5).length,tried:0,best:null};J._lvMeta=meta;if(!low.length)return [];const out=[];
  // 练级 = 练到 100 级；升阶 = 升一阶后回到 5 级、再练回 100 级，所以两种都按「练满以后」的样子算（升阶不再按刚升完的 5 级算）
  const opts=m=>{const o=[];if(m.l<100)o.push(['level',{...m,_o:{...(m._o||{}),level:100}}]);if(m.r<5)o.push(['rank',{...m,_o:{...(m._o||{}),rank:5,level:100}}]);return o};
  const note=(p,mode,v)=>{meta.tried++;if(!meta.best||v>meta.best.v)meta.best={u:p.u,i:p.i,mode,v}};
  if(goal.startsWith('ug:')){const bs=goal==='ug:all'?Cc.ugBiomes():[goal.slice(3)];const R=Cc.BOSSRULE.ug;
    const dep=Cc.ugDepthFast||Cc.ugDepth;
    const ctx=bs.map(b=>{const best=ugBestMemo(b,roster,SH,J.keyOf({k:'ug',b},snap,SH,J._ver,roster),snap);return best&&{b,team:best.team,base:dep(b,best.team,SH,1,80,5)}}).filter(Boolean);
    meta.zones=ctx.map(c=>({b:c.b,floor:c.base}));
    const allZones=goal==='ug:all';
    const saved=training576.get(roster);
    const usable=saved&&saved.snap===snap&&saved.data===D&&saved.dep===dep&&saved.ver===J._ver&&saved.sh===SH;
    for(const c of ctx){
      const prior=usable&&saved.zones.get(c.b);
      c.hit=!allZones&&prior&&prior.base===c.base&&prior.team.every((m,i)=>m===c.team[i]);
      c.gains=c.hit?prior.gains:new Map();
    }
    let checked=0;
    for(const p of low){
      Cc.ugStage?.(checked/low.length,(checked+1)/low.length,Math.max(1,ctx.length*3));
      checked++;
      if(!ctx.some(zone=>roster.can(p.u,zone.b)))continue;const res={};
      for(const [mode,pm] of opts(p)){let g=0,raw=0;const why=[];
        for(const c of ctx){if(!roster.can(p.u,c.b)||!Cc.ugSupports(c.b,pm.i))continue;let bd=c.hit?c.gains.get(p)?.[mode]:undefined;
          if(bd===undefined){
            bd=0;
            const k=c.team.findIndex(x=>x.u===p.u);
            for(let i=0;i<3;i++){
              if(k>=0&&k!==i)continue;
              const t=c.team.slice();t[i]=pm;
              if(!Cc.teamLegal(t,R))continue;
              bd=Math.max(bd,dep(c.b,t,SH,1,80,5)-c.base);
            }
            if(allZones){
              let row=c.gains.get(p);
              if(!row)c.gains.set(p,row={});
              row[mode]=bd;
            }
          }
          raw+=Math.max(0,bd);if(bd>0.3){g+=bd;why.push(`${BIOME[c.b]} +${bd.toFixed(1)} 层`)}}
        res[mode]={g,why:why.join('、'),to:mode==='rank'?5:100};note(p,mode,raw)}
      const lv=res.level||{g:0},rk=res.rank||{g:0};const mode=rk.g>lv.g?'rank':'level';const best=res[mode]||lv;
      out.push({u:p.u,g:best.g,kind:'ug',mode,why:best.why,to:mode==='rank'?5:100,lv:res.level||null,rk:res.rank||null})}
    if(allZones&&!expired&&!partial176&&!cancelFn?.()&&(!deadline||Date.now()<deadline))
      training576.set(roster,{snap,data:D,dep,ver:J._ver,sh:SH,zones:new Map(ctx.map(c=>[c.b,c]))});
  }
  else{const bid=+goal.slice(5);const kind=(D.boss.kind||{})[bid]||'legend';
    const caught=new Set((snap.dexCaught||[]).map(Number)),baseId=+(D.species.sp[bid]&&D.species.sp[bid].b||bid);
    const world=snap.client640&&bid===493;
    const elite=world?worldElite736(snap):kind==='legend'&&(Cc.isDrive93(bid)?Cc.driveStage496(bid,snap)==='capture':caught.has(bid)||caught.has(baseId));
    const R=world?(elite?Cc.BOSSRULE.elite:Cc.BOSSRULE.plain):
      kind==='legend'?(elite?Cc.BOSSRULE.elite:Cc.BOSSRULE.legend):(Cc.BOSSRULE[kind]||Cc.BOSSRULE.legend);
    // A first capture uses the ordinary legend fight, not the elite tier.
    if(kind==='legend'&&!elite)Cc.setTiers(null,undefined,snap);
    const plan=Cc.bossPlan(bid,ownedBest(all,SH),SH,6,R);
    const base=plan?Cc.bossWin(bid,plan.team,SH,200):null;const bp=plan?Cc.bossPower(bid,plan.team,SH):0;
    if(base){meta.win=base.win;meta.elite=elite?1:0}
    const needWin=!!(base&&base.win<0.9995);
    const teamPow=plan?plan.team.map(x=>Cc.bossPower(bid,[x],SH)):[];
    const minSlotPow=teamPow.length?Math.min(...teamPow):0;
    const lvWinMemo=new Map();
    for(const p of low){const res={};
      if(plan)for(const [mode,pm] of opts(p)){const team=plan.team;const k=team.findIndex(x=>x.u===p.u);
        const pmPow=Cc.bossPower(bid,[pm],SH);
        // Pre-filter: if not already in team and full 6-mon team, only run Monte Carlo when candidate is competitive with weakest slot
        const tryWin=needWin&&(k>=0||team.length<6||pmPow>=minSlotPow*0.65);
        const mkW=tryWin&&k<0?(pm.i+'|'+(pm.s?1:0)+'|'+(pm._o&&pm._o.rank||pm.r)+'|'+(pm._o&&pm._o.level||pm.l)+'|'+JSON.stringify([pm.taste,pm.b,pm._o?.taste])):null;
        const cachedW=mkW&&lvWinMemo.get(mkW);
        if(cachedW){res[mode]={dw:cachedW.dw,dp:cachedW.dp,to:mode==='rank'?5:100};note(p,mode,cachedW.dw+cachedW.dp*0.01);continue}
        const tries=k>=0?[team.map((x,j)=>j===k?pm:x)]:[...team.map((_,i)=>team.map((x,j)=>j===i?pm:x)),team.length<6?[...team,pm]:null].filter(Boolean);
        let dw=0,dp=0;for(const t of tries){if(!Cc.teamLegal(t,R))continue;const pp=Cc.bossPower(bid,t,SH);dp=Math.max(dp,bp>0?(pp-bp)/bp:0);if(tryWin&&(k>=0||pp>=bp*0.92)){const r=Cc.bossWin(bid,t,SH,200);dw=Math.max(dw,r.win-base.win)}}
        if(mkW)lvWinMemo.set(mkW,{dw,dp});
        res[mode]={dw,dp,to:mode==='rank'?5:100};note(p,mode,dw+dp*0.01)}
      const lv=res.level||{dw:0,dp:0},rk=res.rank||{dw:0,dp:0};const score=x=>(x.dw>0.005?x.dw:0)+(x.dp>0?x.dp*0.01:0);
      const mode=score(rk)>score(lv)?'rank':'level';const best=res[mode]||lv;
      out.push({u:p.u,g:score(best),kind:'boss',mode,dw:best.dw,dp:best.dp,w0:base?base.win:0,to:mode==='rank'?5:100,stable:base?base.win>=0.995:false,lv:res.level||null,rk:res.rank||null})}}
  return out.sort((a,b)=>b.g-a.g)}
// 地下：今天的派出计划。游戏规则：每只宝可梦每天只能派一次（variants/live.js 约 1262212「Déjà parti aujourd'hui」；出发时记 used，约 1275934），
// 每天巴黎时间 0 点重置（约 1260031 时区 Europe/Paris，约 1260328 换日清空 used）= 北京时间 07:00（冬令时）；每天 8 趟起（UNDERGROUND.PER_DAY，约 750576），买的位置再加。
// P-02 优化：跳过无用的 ugBest(seed=7/11) 起手、用坐标下降 lastImprovedSlot 停机、无交集区免重爬（严格等价不变性）。
function ugDayPlan(snap,SH,cur,runs,usedToday){const Cc=C(),R=Cc.BOSSRULE.ug;const bs=Cc.ugBiomes();
  const used=new Set((usedToday||[]).map(String));for(const u of (snap.candy&&snap.candy.run&&snap.candy.run.mons)||[])used.add(String(u));
  const all=snap.mons.filter(m=>(!m.w||m.w==='box')&&!used.has(String(m.u)));
  const depCache=new Map(),fastDep=Cc.ugDepthFast||Cc.ugDepth;
  const dep=(b,t)=>{const k=b+'|'+t[0].u+','+t[1].u+','+t[2].u;let v=depCache.get(k);if(v===undefined){v=fastDep(b,t,SH,1,60,5);depCache.set(k,v)}return v};
  const climb=(b,pool,seedTeam)=>{
    let team=seedTeam?seedTeam.filter(m=>!used.has(String(m.u))):[];
    for(const p of pool){if(team.length>=3)break;if(!team.some(t=>t.u===p.u)&&Cc.canAdd(team,p,R))team.push(p)}
    if(team.length<3)return null;
    let bv=dep(b,team),lastImp=-1,sinceImp=0,step=0;
    while(sinceImp<3&&step<9){
      const s=step%3;step++;
      if(s===lastImp&&sinceImp===2)break;
      let impHere=false;
      for(let pi=0;pi<pool.length;pi++){
        const p=pool[pi];if(team[0].u===p.u||team[1].u===p.u||team[2].u===p.u)continue;
        const t=team.slice();t[s]=p;if(!Cc.teamLegal(t,R))continue;
        const v=dep(b,t);if(v>bv+1e-9){team=t;bv=v;impHere=true}
      }
      if(impHere){lastImp=s;sinceImp=0}else sinceImp++;
    }
    return {team,v:bv};
  };
  const ctx=bs.map(b=>{
    const pool=Cc.ugPool(b,all,SH,40);
    const r=climb(b,pool,cur&&cur[b]&&cur[b].team);
    return r?{b,team:r.team,v:r.v,pool}:null;
  }).filter(Boolean);
  const plan=[];
  for(let k=0;k<runs&&ctx.length;k++){
    ctx.sort((a,b)=>b.v-a.v);const c=ctx[0];
    plan.push({b:c.b,team:c.team.map(m=>m.u),floor:Cc.ugDepth(c.b,c.team,SH,1,200,5)});
    const newlyUsed=new Set(c.team.map(m=>String(m.u)));
    for(const u of newlyUsed)used.add(u);
    for(const x of ctx){
      x.pool=x.pool.filter(m=>!newlyUsed.has(String(m.u)));
      // 无交集区免重爬：原局部最优队在缩小的候选池中依然合法且仍为局部最优
      if(!x.team.some(m=>newlyUsed.has(String(m.u))))continue;
      const r=climb(x.b,x.pool,null);
      if(!r){x.v=-1;continue}
      x.team=r.team;x.v=r.v;
    }
    for(let q=ctx.length-1;q>=0;q--)if(ctx[q].v<0)ctx.splice(q,1);
  }
  return plan}
function todayZones(snap){const U=snap.under||{};const set=[];const add=x=>{if(typeof x==='string'&&D.ug.biomes[x]&&!set.includes(x))set.push(x)};
  for(const sl of U.slots||[])add(sl&&sl.theme);
  const walk=o=>{if(!o)return;if(typeof o==='string')add(o);else if(Array.isArray(o))o.forEach(walk);else if(typeof o==='object')Object.values(o).forEach(walk)};
  walk(U.shown);walk(U.next);return set}
// 全天联合最优：今天可选的几个区，每只宝可梦全天最多用一次（游戏：used[uid]，巴黎 0 点 = 北京 07:00 重置）。
// 做法：每个区先取候选池，按「区 + 三只组合」枚举（每区保留前 K 个组合），再用分支限定找总层数最大的分配；最后和贪心结果比，取更好的。
function ugJointPlan(snap,SH,zones,runsLeft,usedToday,roster=PCP.ugRoster(snap)){const Cc=C(),R=Cc.BOSSRULE.ug;let over=false;
  const used=new Set((usedToday||[]).map(String));
  const Z=zones.filter(b=>D.ug.biomes[b]);const nRuns=Math.max(0,Math.min(runsLeft,roster.runs,Z.length));
  if(!Z.length||!nRuns)return {plan:[],total:0,greedyTotal:0,zones:Z,runs:nRuns};
  const fastDep=Cc.ugDepthFast||Cc.ugDepth;
  const pools={};for(const b of Z)pools[b]=Cc.ugPool(b,roster.pool(b).filter(mon=>!used.has(String(mon.u))),SH,24);
  // Ordered triples from the shortlisted zones only. Exchanges can move a
  // candidate outside its original pool, so all zones use the same uid index.
  const index=new Map(),zonesMemo=new Map();
  for(const b of Z){
    zonesMemo.set(b,{12:new Map(),24:new Map(),32:new Map()});
    for(const m of pools[b])if(!index.has(String(m.u)))index.set(String(m.u),index.size);
  }
  const radix=index.size;
  const depth=(b,t,n)=>{
    const key=(index.get(String(t[0].u))*radix+index.get(String(t[1].u)))*radix+index.get(String(t[2].u));
    const cache=zonesMemo.get(b)[n];
    let v=cache.get(key);
    if(v===undefined){v=fastDep(b,t,SH,1,n,5);cache.set(key,v)}
    return v;
  };
  const dep=(b,t)=>depth(b,t,24),qd=(b,t)=>depth(b,t,12);
  const climb=(b,pool,start)=>{let team=start.slice();while(team.length<3){const p=pool.find(x=>!team.some(t=>t.u===x.u)&&Cc.canAdd(team,x,R));if(!p)return null;team.push(p)}
    const shortlist=pool.slice(0,16);
    let bv=qd(b,team),imp=true,g=0;while(imp&&g++<4&&!late()){imp=false;for(let s=0;s<3;s++)for(const p of shortlist){if(team[0].u===p.u||team[1].u===p.u||team[2].u===p.u)continue;const t=team.slice();t[s]=p;if(!Cc.teamLegal(t,R))continue;const v=qd(b,t);if(v>bv+1e-9){team=t;bv=v;imp=true}}}
    return {b,team,v:dep(b,team)}};
  // 1) 贪心对照（每区最多一次）：每轮挑当前能排出最深的那个区，占用它的三只
  const greedy=()=>{const u=new Set();const left=Z.slice();const out=[];
    while(out.length<nRuns&&left.length){let best=null;for(const b of left){const pool=pools[b].filter(m=>!u.has(m.u));const c=climb(b,pool,[]);if(c&&(!best||c.v>best.v))best=c}
      if(!best)break;out.push(best);best.team.forEach(m=>u.add(m.u));left.splice(left.indexOf(best.b),1)}
    return out};
  const gChosen=greedy();const gTotal=gChosen.reduce((a,c)=>a+c.v,0);
  // 2) 每区候选组合：小候选池全枚举取前 K + 贪心那一队，保证搜索至少能找回贪心解
  const combos={};const lsum=c=>c.team.reduce((a,m)=>a+(m.l||0),0);const cmpV=(x,y)=>Math.abs(y.v-x.v)>1e-6?y.v-x.v:lsum(y)-lsum(x);// 层数相同的组合：等级更高的优先
  // 先用少量模拟粗排（快），再把每区前 50 名用正式的模拟数重算
  const quick=qd;
  for(const b of Z){if(late()){over=true;break}const P=pools[b].slice(0,10);let L=[];
    for(let i=0;i<P.length;i++)for(let j=i+1;j<P.length;j++)for(let k=j+1;k<P.length;k++){const t=[P[i],P[j],P[k]];if(!Cc.teamLegal(t,R))continue;L.push({b,team:t,v:quick(b,t)})}
    L.sort(cmpV);L=L.slice(0,24);for(const c of L)c.v=dep(b,c.team);
    const g=gChosen.find(c=>c.b===b);if(g)L.push({b,team:g.team.slice(),v:g.v});
    L.sort(cmpV);combos[b]=L.slice(0,60);if(g&&!combos[b].some(c=>c.team.every((m,i)=>m.u===g.team[i].u)))combos[b].push({b,team:g.team.slice(),v:g.v})}
  // 3) 分支限定：按区依次决定“派哪一队”或“不派”，最多派 nRuns 个区；上界 = 已得 + 剩下各区单独最好的前几名之和
  const order=Z.filter(b=>combos[b]).sort((x,y)=>(combos[y][0]?combos[y][0].v:0)-(combos[x][0]?combos[x][0].v:0));
  const top=order.map(b=>combos[b][0]?combos[b][0].v:0);
  const pre=[0];for(const v of top)pre.push(pre[pre.length-1]+v);// order 已按单区最好从大到小排，剩下几区的前 slots 名就是紧接着的几个
  const ub=(idx,slots)=>pre[Math.min(top.length,idx+slots)]-pre[idx];
  let best={total:gTotal,chosen:gChosen.map(c=>({...c,team:c.team.slice()}))};let nodes=0;const NMAX=3e6;
  const dfs=(idx,usedU,acc,chosen)=>{if(++nodes>NMAX||((nodes&255)===0&&late())){over=true;return}if(over)return;
    if((nodes&4095)===0)Cc.tick?.();
    const slots=nRuns-chosen.length;
    if(idx===order.length||slots===0){if(acc>best.total+1e-9)best={total:acc,chosen:chosen.map(c=>({...c,team:c.team.slice()}))};return}
    if(acc+ub(idx,slots)<=best.total+1e-9)return;
    const b=order[idx];
    for(const c of combos[b]){if(c.team.some(m=>usedU.has(m.u)))continue;if(acc+c.v+ub(idx+1,slots-1)<=best.total+1e-9)break;
      c.team.forEach(m=>usedU.add(m.u));chosen.push(c);dfs(idx+1,usedU,acc+c.v,chosen);chosen.pop();c.team.forEach(m=>usedU.delete(m.u))}
    dfs(idx+1,usedU,acc,chosen)};
  dfs(0,new Set(),0,[]);
  // 4) 局部改进：用大候选池里没用上的替换、两个区之间互换
  let improved=true,guard=0;
  while(improved&&guard++<3&&!late()){improved=false;
    for(const c of best.chosen){const inPlan=new Set(best.chosen.flatMap(x=>x.team.map(m=>m.u)));
      for(let s=0;s<3;s++)for(const p of pools[c.b]){if(late())break;if(inPlan.has(p.u))continue;const t=c.team.slice();t[s]=p;if(!Cc.teamLegal(t,R))continue;const v=dep(c.b,t);if(v>c.v+1e-9){inPlan.delete(c.team[s].u);inPlan.add(p.u);c.team=t;c.v=v;improved=true}}}
    for(let a=0;a<best.chosen.length;a++)for(let b2=a+1;b2<best.chosen.length;b2++){const A=best.chosen[a],B=best.chosen[b2];
      for(let i=0;i<3;i++)for(let j=0;j<3;j++){const ta=A.team.slice(),tb=B.team.slice();ta[i]=B.team[j];tb[j]=A.team[i];
        if(!roster.can(ta[i].u,A.b)||!roster.can(tb[j].u,B.b)||!Cc.teamLegal(ta,R)||!Cc.teamLegal(tb,R))continue;
        const va=dep(A.b,ta),vb=dep(B.b,tb);if(va+vb>A.v+B.v+1e-9){A.team=ta;A.v=va;B.team=tb;B.v=vb;improved=true}}}
    best.total=best.chosen.reduce((a,c)=>a+c.v,0)}
  const fin=list=>list.slice().sort((a,b)=>Z.indexOf(a.b)-Z.indexOf(b.b)).map(c=>({b:c.b,team:c.team.map(m=>m.u),floor:depth(c.b,c.team,32)}));
  let plan=fin(best.chosen);const gPlan=fin(gChosen);
  const sum=p=>p.reduce((a,x)=>a+x.floor,0);let total=sum(plan);const greedyTotal=sum(gPlan);let joint=1;
  // 只有覆盖的区不比贪心少、总层数不比贪心少时才用联合结果，否则退回贪心
  if(plan.length<gPlan.length||total<greedyTotal-1e-9){plan=gPlan;total=greedyTotal;joint=0}
  return {plan,total,greedyTotal,zones:Z,runs:nRuns,joint,nodes,over:over||late()}}
// ---- 理论最强队：图鉴里每只能拿到的宝可梦都按满级（100 级）、5 阶、异色（异色图鉴全齐，地区加成拉满 +20%）、口味糖喂满（25 点）算 ----
// 上限都按游戏源码：等级上限 100；阶数 0~5；异色加成每个地区按集齐比例最多 +20%；口味糖 TASTES.MAX 25 点、CAP +20%。
J.theoMons=ids=>{const tg=1+C().tasteGain(25);return ids.map(i=>({u:'T'+i,i:+i,l:100,r:5,s:true,x:0,_o:{taste:tg},theo:1}))};
J.theoSH=()=>C().shinyCtx({dexShiny:Object.keys(D.species.sp).map(Number)});
// 传说/幻兽每个家族（同一只的各种形态，比如固拉多和原始固拉多、阿尔宙斯各属性）只算一只：只留对这一项最有用的那个形态
function legendOnce(mons,score){const sp=D.species.sp;const best={};const out=[];
  for(const m of mons){const s=sp[m.i]||{};if(!s.L){out.push(m);continue}const f=s.b||m.i;const v=score(m);if(!best[f]||v>best[f].v)best[f]={m,v}}
  for(const k in best)out.push(best[k].m);return out}
// job.ids = 游戏里现在能拿到的（按游戏数据：野外、传说区域、游荡、超级石、传说超级团体战、团体战、进化、形态）；
// 池子里放图鉴全部有数据的宝可梦，拿不到的也算进去（标「还没开放」），同时单独算「能拿到的最强队」。
const famOf=i=>{const s=D.species.sp[i]||{};return s.L?'L'+(s.b||i):'S'+i};
function theoRun(job,ver){const Cc=C();const SHT=J.theoSH();const OK=new Set((job.ids||[]).map(Number));
  const allIds=Object.keys(D.species.sp).map(Number);const key=t=>t.map(m=>m.i).sort((a,b)=>a-b).join(',');
  if(job.scope==='boss'){
    // 493 is simulated from the live encounter and has no legacy matrix row.
    if(Cc.bossIdx(job.bid)<0&&!(+job.bid===493&&Cc.is640()))return {none:1};
    const R=job.rule||{};
    const powers=new Map();const pw=m=>{if(!powers.has(m.i))powers.set(m.i,Cc.bossPower(job.bid,[m],SHT));return powers.get(m.i)};
    const mk=mons=>{let p=legendOnce(mons,pw);return p.map(m=>({m,v:pw(m)})).sort((a,b)=>b.v-a.v).slice(0,40).map(x=>x.m)};
    const plan=pool=>{let r=null;budget(9000);try{r=Cc.bossPlan(job.bid,pool,SHT,job.size,R)}catch(e){r=null}
      if(!r||!r.team||!r.team.length){const q=Cc.bossTeam(job.bid,pool,SHT,job.size,[],R);if(!q||!q.team.length)return null;const t=q.team.map(x=>x.m||x);const w=Cc.bossWin(job.bid,t,SHT,2000);r={team:t,win:w.win,dealt:w.dealt}}return r};
    const mons=J.theoMons(Cc.theoBossIds(job.bid,allIds)),poolAll=mk(mons);const best=plan(poolAll);if(!best)return {none:1};
    const hasClosed=best.team.some(m=>!OK.has(m.i));const bestOk=hasClosed?plan(mk(mons.filter(m=>OK.has(m.i)))):best;
    // 前 10 套：从最强队和能拿到的最强队出发，一只只换人，按（胜率、平均打掉的血、总输出）排，不重复
    const seen=new Map();const add=(t,r)=>{const k=key(t);if(!seen.has(k))seen.set(k,{t,win:r.win,dealt:r.dealt,p:Cc.bossPower(job.bid,t,SHT)})};
    add(best.team,best);if(bestOk)add(bestOk.team,bestOk);
    for(const base of [best,bestOk].filter(Boolean)){const top=poolAll.slice(0,18);
      for(let s2=0;s2<base.team.length&&!late();s2++)for(const p of top){if(base.team.some(x=>famOf(x.i)===famOf(p.i)))continue;const t=base.team.slice();t[s2]=p;if(!Cc.teamLegal(t,R)||seen.has(key(t)))continue;const r=Cc.bossWin(job.bid,t,SHT,300);add(t,r)}}
    const alts=[...seen.values()].sort((a,b)=>(b.win-a.win)||(b.dealt-a.dealt)||(b.p-a.p)).slice(0,10).map(x=>({ids:x.t.map(m=>m.i),win:x.win,dealt:x.dealt}));
    return {ids:best.team.map(m=>m.i),win:best.win,dealt:best.dealt,ok:bestOk?{ids:bestOk.team.map(m=>m.i),win:bestOk.win,dealt:bestOk.dealt}:null,alts}}
  if(job.scope==='ug'){
    const current=J.ugStudy874({client640:Cc.is640?.()},job.mode);
    if(current)return {zone:current.zone,alts:current.eg.ugAlts,precomp:true,
      total:Object.values(current.zone).reduce((sum,z)=>sum+z.floor,0)};
    const bs=Cc.ugBiomes(),ub={},all=J.theoMons(allIds);
    // ugPool synthesizes missing grids for 0.6.35. Score once across all
    // themes before choosing a single form per legendary in each scope.
    for(const b of bs)Cc.ugPool(b,all,SHT,3,ub);
    const eligible=all.filter(m=>Number.isFinite(ub[m.u]));
    const joint=mons=>{
      const tm=legendOnce(mons,m=>-ub[m.u]),zone={};
      const snapT={mons:tm,dexShiny:allIds,under:{},dexCaught:[]};
      budget(9000);
      const roster=theoryRoster(tm,bs.length);
      const {plan}=ugJointPlan(snapT,SHT,bs,bs.length,[],roster);
      for(const b of bs){
        const z=ugZoneExcl(roster,SHT,plan,b);
        if(!z)continue;
        if(!z.inPlan)plan.push({b,team:z.team,floor:z.floor});
        zone[b]={ids:z.team.map(u=>+String(u).slice(1)),floor:z.floor};
      }
      return {zone,tm};
    };
    const A=joint(eligible);const anyClosed=Object.values(A.zone).some(z=>z.ids.some(i=>!OK.has(i)));const B=anyClosed?joint(eligible.filter(m=>OK.has(m.i))):A;
    // 每区前 10 套：别的区（按各区一起排的结果）已经派出去的不能再用；同一只传说的不同形态算一只
    const alts={};const mons=A.tm;
    for(const b of bs){const z=A.zone[b];if(!z)continue;const zo=B.zone[b];const other=new Set();for(const [b2,z2] of Object.entries(A.zone))if(b2!==b)z2.ids.forEach(i=>other.add(famOf(i)));
      const avail=mons.filter(m=>!other.has(famOf(m.i)));const P=Cc.ugPool(b,avail,SHT,14);const byI=i=>mons.find(m=>m.i===i)||J.theoMons([i])[0];
      const seen=new Map();const add=(t,f)=>{const k=key(t);if(!seen.has(k))seen.set(k,{t,f})};add(z.ids.map(byI),z.floor);if(zo)add(zo.ids.map(byI),zo.floor);
      for(const base of [z,zo].filter(Boolean)){const bt=base.ids.map(byI);for(let s2=0;s2<3&&!late();s2++)for(const p of P){if(bt.some(x=>famOf(x.i)===famOf(p.i)))continue;const t=bt.slice();t[s2]=p;if(!Cc.teamLegal(t,Cc.BOSSRULE.ug)||seen.has(key(t)))continue;add(t,Cc.ugDepth(b,t,SHT,1,80,5))}}
      alts[b]=[...seen.values()].sort((x,y)=>y.f-x.f).slice(0,10).map(x=>({ids:x.t.map(m=>m.i),floor:x.f}))}
    return {zone:A.zone,ok:anyClosed?B.zone:null,alts,total:Object.values(A.zone).reduce((a,z)=>a+z.floor,0)}}
  return {none:1}}
const theoryRoster=(mons,runs)=>({runs,perDay:runs,can:()=>true,pool:()=>mons});
const dispatchThemes=calc=>calc.ugBiomes?calc.ugBiomes():Object.keys(D.ug.biomes);
// With at least two themes per bay the exclusion pool cannot run out.
// Each fresh draw differs from every other live/queued draw, so for any
// theme the exclusion probabilities add. Track one distribution per draw
// instead of enumerating every joint outcome of up to eight draws.
function dispatchMarginals(themes,order,runs,live,next){
  const rows=[];
  function draw(excluded){
    const odds={},size=themes.length-excluded.size;
    for(const b of themes){
      let available=1;
      for(const x of excluded)available-=typeof x==='string'?+(x===b):(x[b]||0);
      if(available>0)odds[b]=available/size;
    }
    return odds;
  }
  for(let wave=0;rows.length<runs;wave++){
    for(const [i,bay] of order.entries()){
      if(live[i])continue;
      const excluded=new Set();
      let conflict=false;
      for(let j=0;j<order.length;j++)if(j!==i){
        const shown=live[j]||next[j];
        if(shown)excluded.add(shown);
        if(next[j])excluded.add(next[j]);
        if(shown===next[i]&&(live[j]||order[j]<bay))conflict=true;
      }
      const current=next[i]&&!conflict?next[i]:draw(excluded);
      const b=typeof current==='string'?current:null;
      rows.push({bay,wave,odds:b?{[b]:1}:current,b,offset252:rows.length});
      if(rows.length===runs)return rows;
      live[i]=current;
      excluded.add(current);
      next[i]=draw(excluded);
    }
    live.fill(null);
  }
  return rows;
}
function dispatchSlots(under,runs,order){
  const themes=dispatchThemes(C());
  const active=order.map(bay=>under.slots?.find(slot=>slot.bay===bay)?.theme||null);
  const next=order.map(bay=>under.next?.[bay]||null);
  if(themes.length>7&&themes.length>=2*order.length&&[...active,...next].every(b=>!b||themes.includes(b)))
    return dispatchMarginals(themes,order,runs,active,next);
  return dispatchEnumerated(themes,order,runs,active,next);
}
function dispatchEnumerated(themes,order,runs,active,initial){
  const calc=C(),rows=[];
  let states=[{next:initial,weight:1}],wave=0;
  // One 3-bit digit per live/queued bay. Preserve the general string path
  // for unfamiliar themes and larger layouts. Pool exclusions depend on
  // sets, but their successive fallback levels must stay distinct.
  const code=new Map(themes.map((b,i)=>[b,i+1]));
  const packed=order.length<=5&&themes.length>0&&themes.length<=7&&
    [...active,...states[0].next].every(b=>!b||code.has(b));
  const poolMemo=new Map();
  function themePool(shown,queued,biome){
    if(!packed)return biome?calc.ugThemePool([biome],shown,queued):calc.ugThemePool(shown,queued);
    let key=code.get(biome)||0;
    for(let i=0;i<shown.length;i++){
      if(shown[i])key|=1<<(3+code.get(shown[i]));
      if(queued[i])key|=1<<(11+code.get(queued[i]));
    }
    let pool=poolMemo.get(key);
    if(!pool){
      pool=biome?calc.ugThemePool([biome],shown,queued):calc.ugThemePool(shown,queued);
      poolMemo.set(key,pool);
    }
    return pool;
  }
  while(rows.length<runs){
    for(const [index,bay] of order.entries()){
      if(active[index])continue;
      const odds={},merged=new Map(),last=rows.length+1===runs;
      const others=order.map((_,pos)=>pos).filter(pos=>pos!==index);
      for(const state of states){
        const shown=[],queued=[],live=state.live||active,theme=state.next[index];
        let conflict=false,prefix=0;
        for(const pos of others){
          const next=state.next[pos],visible=live[pos]||active[pos]||next;
          shown.push(visible);queued.push(next);
          if(visible===theme&&(active[pos]||live[pos]||order[pos]<bay))conflict=true;
          if(packed)prefix=prefix*64+(code.get(next)||0)*8+(code.get(live[pos])||0);
        }
        const options=theme&&!conflict?[theme]:themePool(shown,queued);
        for(const biome of options){
          const weight=state.weight/options.length;
          odds[biome]=(odds[biome]||0)+weight;
          if(last)continue;
          const pool=themePool(shown,queued,biome);
          for(const rolled of pool){
            let key,entry;
            if(packed){
              key=prefix*64+code.get(rolled)*8+code.get(biome);
              entry=merged.get(key);
            }
            if(!entry){
              const next=state.next.slice(),updated=live.slice();
              next[index]=rolled;updated[index]=biome;
              if(!packed){key=next.join(',')+'|'+updated.join(',');entry=merged.get(key)}
              if(!entry)merged.set(key,entry={next,live:updated,weight:0});
            }
            entry.weight+=weight/pool.length;
          }
        }
      }
      states=[...merged.values()];
      const themes=Object.keys(odds);
      rows.push({bay,wave,odds,b:themes.length===1?themes[0]:null,offset252:rows.length});
      if(rows.length===runs)return rows;
    }
    const merged=new Map();
    for(const {next,weight} of states){const key=next.join(',');if(!merged.has(key))merged.set(key,{next,weight:0});merged.get(key).weight+=weight}
    states=[...merged.values()];active.fill(null);wave++;
  }
  return rows;
}
function depthStats308(samples){
  let peak=0,hits390=0;
  for(const cleared of samples){
    const reached=Math.min(1000,cleared+1);
    if(reached>peak)peak=reached;
    if(reached>=390)hits390++;
  }
  return {peak,hits390,trials308:samples.length};
}
function reachRange(samples){
  if(!samples?.length)return null;
  const sorted=samples.slice().sort((a,b)=>a-b);
  return [.1,.9].map(p=>Math.min(1000,sorted[Math.ceil(p*sorted.length)-1]+1));
}
function geodeAverage(calc,samples,start,getEV=calc.ugLootEV){
  if(!samples.length)return null;
  const counts=new Map();
  for(const floor of samples)counts.set(floor,(counts.get(floor)||0)+1);
  let sum=0;
  for(const [floor,n] of counts){
    const ev=getEV(floor,start);
    sum+=n*(ev.geode0+ev.geode1+ev.geode2+ev.geode3+ev.geode4);
  }
  return sum/samples.length;
}
// Only count lower geodes when opening them upgrades all the way to tier 3.
// The game stops upgrading at legendary. No price or Mega weight in this objective.
J.ugLegend=ev=>PCP.ugPayout161('legend',ev);
J.ugCopyReview=(rows,roster,shiny)=>{
  const calc=C(),groups=new Map(),assigned=new Map();
  const legal=(r,t)=>roster.valid(t.map(m=>m.u),r.bay)&&calc.teamLegal(t,calc.BOSSRULE.ug);
  for(const m of roster.byUid.values()){
    if(!groups.has(m.i))groups.set(m.i,[]);
    groups.get(m.i).push(m);
  }
  for(const row of rows)row.team.forEach((m,index)=>assigned.set(String(m.u),{row,index}));
  for(const row of rows)for(let i=0;i<row.team.length;i++){
    for(const other of groups.get(row.team[i].i)||[]){
      const orig=row.team[i],used=assigned.get(String(other.u));
      if(used&&used.row.wave<=row.wave||!calc.ugBetterCopy(other,orig,shiny))continue;
      const next=row.team.slice();next[i]=other;
      if(!legal(row,next))continue;
      if(!used&&roster.dailyKey&&roster.dailyKey(orig)!==roster.dailyKey(other)&&rows.some(r=>r!==row&&r.team.some(m=>roster.dailyKey(m)===roster.dailyKey(other))))continue;
      if(used){
        const later=used.row.team.slice();later[used.index]=orig;
        if(!legal(used.row,later))continue;
        used.row.team=later;assigned.set(String(orig.u),used);
      }else assigned.delete(String(orig.u));
      row.team=next;assigned.set(String(other.u),{row,index:i});
    }
  }
  for(const row of rows)row.copyNotes=row.team.map(m=>{
    const twins=(groups.get(m.i)||[]).filter(x=>x.s);
    if(m.s)return '异色加成 +'+Math.round(shiny.bonus(m)*100)+'%';
    if(!twins.length)return '';
    const other=twins.find(x=>!roster.reason(x.u,row.bay))||twins[0],use=assigned.get(String(other.u));
    const why=roster.reason(other.u,row.bay);
    if(why)return '异色'+why;
    if(use)return '异色已安排在 '+(use.row.bay+1)+' 号位第 '+(use.row.wave+1)+' 轮';
    if(calc.ugBetterCopy(m,other,shiny))return '普通版综合属性更高';
    return '异色 Lv.'+other.l+' '+other.r+' 阶 · 培养、招式或组队限制';
  });
};
// Maximum-weight perfect matching for one small party neighborhood.
// A bit denotes a donor already used, and a missing edge is illegal.
function assign218(matrix){
  const n=matrix.length,dp=Array(1<<n);
  dp[0]={value:0,order:[]};
  for(let mask=0;mask<dp.length;mask++){
    const s=dp[mask];if(!s||s.order.length===n)continue;
    const row=matrix[s.order.length];
    for(let j=0;j<n;j++){
      if(mask&(1<<j)||!Number.isFinite(row[j]))continue;
      const to=mask|(1<<j),value=s.value+row[j];
      if(!dp[to]||value>dp[to].value+1e-9)dp[to]={value,order:s.order.concat(j)};
    }
  }
  return dp.at(-1);
}
J.assign218=assign218;
J.ugReset479=PCP.ugReset479;
function refresh479(result,under,now){
  if(!result?.route||!result.search)return result;
  const reset=J.ugReset479(result,under,now),search={...result.search,reset};
  if(!reset||reset.miss)delete search.policy;
  const fixed=result.fixedPlan252,day=fixed?.day226;
  if(reset)search.scheduled=reset.scheduled;else delete search.scheduled;
  const out={...result,search};
  if(reset&&day&&(day.miss!==reset.miss||day.scheduled!==reset.scheduled))
    out.fixedPlan252={...fixed,day226:{...day,miss:reset.miss,scheduled:reset.scheduled}};
  // A local calculation itself can straddle a cutoff. Never publish a
  // longer actionable batch than the newly timed sequential prefix.
  if(reset&&fixed&&result.plan?.length>reset.count){
    const plan=out.plan=result.plan.slice(0,reset.count),exec=plan.map(r=>r.bay);
    out.total=plan.reduce((n,r)=>n+r.floor,0);
    out.fixedPlan252={...out.fixedPlan252};
    if(day)out.fixedPlan252.day226={...out.fixedPlan252.day226,exec,
      skipped:day.skipped.concat(day.exec.slice(plan.length)),beforeScheduled:undefined};
    if(fixed.order224)out.fixedPlan252.order224={...fixed.order224,bays:exec};
    const target=result.gem745;
    if(target?.state==='local'){
      const batch=plan.reduce((n,r)=>n+(r.fixed252?.loot?.geo?.[4]||0),0);
      out.gem745={...target,batch,earned:target.hits.filter(x=>x>target.own&&x<=target.own+batch).length};
    }
  }
  return out;
}
// A later trip only inherits a plate pool when every earlier dispatch,
// biome and floor is known. Never bridge an unknown trip with a guessed offset.
function linkLoot499(snap,route,score){
  const u=snap?.under;
  if(!u?.plateOpen||!(u.plateRemaining252>0)||u.seqKnown252===false||!Number.isSafeInteger(u.seq))return 0;
  const steps=[];
  for(const row of route){
    const f=row.fixed252;
    if(!row.b||row.team?.length!==3||!f||f.seq!==u.seq+steps.length||!Number.isInteger(f.floor))break;
    steps.push({start:row.start,last:f.floor});
  }
  if(steps.length<2)return 0;
  const chain=PCP.ugPreviewChain(snap,steps);
  if(!chain)return 0;
  for(let i=0;i<chain.length;i++){
    const row=route[i],loot=chain[i],geo=loot.geo;
    row.fixed252={...row.fixed252,loot};
    if(row.conditional252&&score){
      row.direct=geo[3];row.mega=geo[4];row.legend=geo[3]+.03*(geo[2]+.06*(geo[1]+.1*geo[0]));
      row.expectedGeodes=geo.reduce((a,b)=>a+b,0);
      row.value=score(row,loot);
      row.conditional252={...row.conditional252,geo:geo.slice(),value:row.value};
    }
  }
  return chain.length;
}
function dispatchDay(snap,roster,shiny,fixed=false,planAt689,lifetime){
  const dailyKey=roster.dailyKey||((m)=>String(m.u));
  const goal=PCP.ugGoal(snap);
  const fixedStart602=PCP.ugStart(snap),peak=PCP.ugPeak611(snap.under);
  // Optional weights are used only in the read-only comparison worker.
  const mix=!fixed&&snap.ugCompareWeights;
  const target=(ev,floor)=>mix?mix.legend*J.ugLegend(ev)+mix.mega*ev.geode4+
    mix.rare*ev.rare+mix.money*ev.money/10000:PCP.ugPayout161(goal,ev,floor);
  const calc=C(),under=snap.under,rule=calc.BOSSRULE.ug;
  const unlockedStarts=fixedStart602>0?[fixedStart602]:[1,...[25,50,75,100,150].filter(s=>s<=peak)];
  fixed=!!(fixed&&D.rewards?.solo&&D.rewards.version==='0.6.252'&&under.seqKnown252!==false&&PCP.ugDice252(snap.seed,under.seq,'plan'));
  const gem745=PCP.gemTarget745(snap,D.rewards?.top);
  if(gem745&&!fixed&&gem745.state==='local'){gem745.state='unknown';gem745.hits=[]}
  // Only newly earned geodes from a known, executable departure may
  // satisfy the selected type. Future themes keep their expected value.
  const prizes=gem745?.state==='local'?gem745.hits.filter(i=>i>gem745.own).map(i=>i-gem745.own):[];
  const bays=Array.from({length:Math.max(1+(+under.extra||0),under.slots?.length||0)},(_,index)=>index);
  const ranks=new Map(),memo=new Map(),prices=new Map(),pools=new Map(),poolInputs=new WeakMap();
  // Equal eligible rosters share biome ranks within this plan only.
  const rosters=new Map();
  for(const bay of bays){
    const list=[...roster.byUid.values()].filter(m=>!roster.reason(m.u,bay));
    const equal=[...rosters.values()].find(r=>r.list.length===list.length&&r.list.every((m,i)=>m===list[i]));
    rosters.set(bay,equal||{list,id:bay});
  }
  const payouts=new Map();
  function payout(level,start){
    let rows=payouts.get(start);
    if(!rows)payouts.set(start,rows=new Map());
    if(!rows.has(level))rows.set(level,calc.ugLootEV(level,start,under));
    return rows.get(level);
  }
  function loot(samples,start){
    let values=prices.get(start);
    if(!values)prices.set(start,values=[]);
    let sum=0;
    for(const level of samples)sum+=values[level]??(values[level]=target(payout(level,start),level));
    return sum;
  }
  // Rank uncertain teams by 90% mean and 10% worst observed payout.
  // Published expected values and fixed runs retain their original units.
  function robust(samples,start,sum){
    if(fixed||samples.length<2)return sum;
    const values=prices.get(start);let min=Infinity;
    for(const f of samples)min=Math.min(min,values[f]);
    return sum*.9+.1*min*samples.length;
  }
  // Copies of a dispatch row share immutable odds, even when their team or
  // start floor changes. Keep the derived data private to this plan.
  const oddsCache=new WeakMap();
  function oddsOf(row){
    let data=oddsCache.get(row.odds);
    if(!data){
      data={entries:Object.entries(row.odds),key:JSON.stringify(row.odds)};
      oddsCache.set(row.odds,data);
    }
    return data;
  }
  function pool(row){
    const eligible=rosters.get(row.bay),odds=oddsOf(row),stamp=eligible.id+'|'+odds.key;
    if(pools.has(stamp))return pools.get(stamp);
    const points=new Map();
    for(const [biome,weight] of odds.entries){
      const key=biome+'|'+eligible.id;
      if(!ranks.has(key))ranks.set(key,calc.ugPool(biome,eligible.list,shiny,54,null,poolInputs));
      ranks.get(key).forEach((mon,rank)=>points.set(mon,(points.get(mon)||0)+weight/(rank+5)));
    }
    const sorted=[...points.keys()].sort((left,right)=>points.get(right)-points.get(left));
    pools.set(stamp,sorted);return sorted;
  }
  // Per-plan caches only. Sequence, order, start and theme are significant.
  const battles210=new Map(),loot210=new Map(),allSeats762=new WeakSet();
  // The same member can enter thousands of local trials. Keep one compiled
  // actor per immutable member and record the entire field, including losers.
  const fixedMemo=new Map(),fixedSh={...shiny,ugXp123:calc.candyRules(snap),ugActors689:new Map()};
  let fixedChecks=0,fixedComplete=false;
  const reward218=(ev,floor,loot)=>target(PCP.ugPricedLoot(loot,ev),floor);
  // Local object identity includes every stat, loan and growth input in this
  // immutable plan. No result survives the request or a changed departure.
  const memberIds=new Map();
  function memberId(m){
    let id=memberIds.get(m);
    if(id===undefined){id=memberIds.size;memberIds.set(m,id)}
    return id;
  }
  const startPlates=under.plateOpen&&Number.isSafeInteger(under.plateRemaining252)&&under.plateRemaining252>0?
    under.plateRemaining252:undefined;
  // Conditional expectations follow the same cave probabilities as combat.
  // Keep all possible supplies after a hidden theme. A single balance is
  // exact again when all branches converge (typically at zero).
  const plateKey=p=>p?.key??p??'';
  function nextSupply(distribution){
    if(!distribution?.size)return;
    if(distribution.size===1)return distribution.keys().next().value;
    const rows=[...distribution].sort((a,b)=>a[0]-b[0]);
    return {rows,key:JSON.stringify(rows)};
  }
  const previewScore=(row,team,start,offset,plates)=>{
    const ids=team.map(memberId),seats=ids.join(','),turn=offset+'|'+start+'|';
    const odds=oddsOf(row),key=turn+seats+'|'+(row.b||'')+'|'+odds.key+'|'+plateKey(plates);
    if(fixedMemo.has(key))return fixedMemo.get(key);
    const supplies=plates?.rows||[[plates,1]],after=plates!=null?new Map():null;
    let value=0,seconds=0,floor=0,direct=0,mega=0,legend=0,expectedGeodes=0,geo=[0,0,0,0,0],allLoot=true,known=null;
    for(const [biome,probability] of odds.entries){
      const battleKey=turn+biome;
      let results=battles210.get(battleKey);
      if(!results)battles210.set(battleKey,results=new Map());
      let r=results.get(seats);
      if(!r){
        const proof={};
        r=calc.ugFixed252(biome,team,fixedSh,start,snap.seed,under.seq+offset,false,proof);
        if(r){
          results.set(seats,r);
          if(proof.mask===63)allSeats762.add(r);
          // Only permutations proven to pick the same actor on every tie.
          // The final positional HP trace is always simulated separately.
          for(let j=1;j<6;j++)if(proof.mask&(1<<j)){
            const [a,b,c]=calc.ugOrders689[j];
            results.set(ids[a]+','+ids[b]+','+ids[c],r);
          }
        }
      }
      if(!r)return null;
      seconds+=probability*r.seconds;floor+=probability*r.floor;
      const ev=payout(r.floor,start);
      for(const [left,chance] of supplies){
        const weight=probability*chance,lootKey=turn+r.floor+'|'+(left??'');
        if(!loot210.has(lootKey))loot210.set(lootKey,PCP.ugPreview(snap,start,r.floor,offset,left));
        const loot=loot210.get(lootKey),g=loot?.geo;
        if(g){for(let i=0;i<5;i++)geo[i]+=weight*g[i]}else allLoot=false;
        direct+=weight*(g?g[3]:ev.geode3);
        mega+=weight*(g?g[4]:ev.geode4);
        legend+=weight*(g?g[3]+.03*(g[2]+.06*(g[1]+.1*g[0])):J.ugLegend(ev));
        expectedGeodes+=weight*(g?g.reduce((n,x)=>n+x,0):ev.geode0+ev.geode1+ev.geode2+ev.geode3+ev.geode4);
        value+=weight*reward218(ev,r.floor,loot);
        if(after&&Number.isInteger(loot?.plateRolls)){
          const next=Math.max(0,left-loot.plateRolls);
          after.set(next,(after.get(next)||0)+weight);
        }
        if(row.b)known={...r,loot:supplies.length===1?loot:null};
      }
    }
    if(known)floor=known.floor;
    const out={value,seconds,floor,start,direct,mega,legend,expectedGeodes,geo:allLoot?geo:null,known,seq:under.seq+offset,
      supply:allLoot?nextSupply(after):undefined};
    fixedMemo.set(key,out);fixedChecks++;return out;
  };
  const better=(a,b)=>a&&(!b||a.value>b.value+1e-8||Math.abs(a.value-b.value)<=1e-8&&a.seconds<b.seconds);
  const fastDep=calc.ugDepthFast||calc.ugDepth;
  const teamKey570=team=>{
    if(team.length===3){
      let a=team[0].u,b=team[1].u,c=team[2].u;
      if(a>b){const t=a;a=b;b=t}if(b>c){const t=b;b=c;c=t}if(a>b){const t=a;a=b;b=t}
      return a+'|'+b+'|'+c;
    }
    return team.map(mon=>mon.u).join('|');
  };
  function score(row,team,count=row.b?12:8,start=fixedStart602||row.start||1,seed=5){
    let floor=0,value=0;
    const tk=teamKey570(team);
    const entries=oddsOf(row).entries;
    for(let ei=0;ei<entries.length;ei++){
      const biome=entries[ei][0],weight=entries[ei][1];
      const key=biome+'|'+count+'|'+start+'|'+seed+'|'+tk;
      let result=memo.get(key);
      if(!result){
        const samples=[],depth=fastDep(biome,team,shiny,start,count,seed,samples);
        const sum=loot(samples,start);
        result={floor:depth||0,value:samples.length?robust(samples,start,sum)/samples.length:0};
        memo.set(key,result);
      }
      floor+=weight*result.floor;value+=weight*result.value;
    }
    return {floor,value,start};
  }
  const exactMemo=new Map();
  function scoreExact(row,team,count,start,seed=5,useExact=true){
    let direct=0,mega=0,legend=0,floor=0,value=0,mean=0,seconds=0,hasSec=true,range=null,stats308=null,expectedGeodes=null;
    const tk=shiny?.ugXp123?team.map(mon=>mon.u).join('|'):teamKey570(team);
    const simFn=useExact?calc.ugDepth:fastDep;
    const modeTag=useExact?'E|':'F|';
    for(const [biome,weight] of oddsOf(row).entries){
      const key=modeTag+biome+'|'+count+'|'+start+'|'+seed+'|'+tk;
      if(!exactMemo.has(key)){
        const samples=[],meta={},depth=simFn(biome,team,shiny,start,count,seed,samples,meta);
        const sum=loot(samples,start);
        let direct=0,mega=0,legend=0;
        if(samples.length)for(const f of samples){
          const ev=payout(f,start);
          direct+=ev.geode3/samples.length;mega+=ev.geode4/samples.length;legend+=J.ugLegend(ev)/samples.length;
        }
        exactMemo.set(key,{direct,mega,legend,mean:samples.length?sum/samples.length:0,expectedGeodes:seed===7?geodeAverage(calc,samples,start,payout):null,stats308:seed===7?depthStats308(samples):null,range:seed===7?reachRange(samples):null,floor:depth||0,value:samples.length?(seed===7?sum:robust(samples,start,sum))/samples.length:0,seconds:meta.seconds||0});
      }
      const result=exactMemo.get(key);floor+=weight*result.floor;value+=weight*result.value;
      mean+=weight*result.mean;direct+=weight*result.direct;mega+=weight*result.mega;legend+=weight*result.legend;
      if(row.b){stats308=result.stats308;range=result.range;expectedGeodes=result.expectedGeodes}
      if(result.seconds>0)seconds+=weight*result.seconds;else hasSec=false;
    }
    return {direct,mega,legend,floor,value,mean,start,range,stats308,expectedGeodes,seconds:hasSec?seconds:0};
  }
  const legal=(row,team)=>team.length===3&&calc.teamLegal(team,rule)&&roster.valid(team.map(mon=>mon.u),row.bay);
  const baseSlots=dispatchSlots(under,roster.runs,bays);
  function seed(order,balanced=false){
    const taken=new Set(),rows=order===bays?baseSlots.map(row=>({...row})):dispatchSlots(under,roster.runs,order);
    for(const row of rows){row.pool=pool(row);row.team=[]}
    // Compare filling one team at a time with alternating lead picks.
    for(let turn=0;turn<(balanced?3:1);turn++){
      for(const row of turn===1?rows.slice().reverse():rows){
        for(const mon of row.pool){
          if(taken.has(dailyKey(mon))||!calc.canAdd(row.team,mon,rule))continue;
          row.team.push(mon);taken.add(dailyKey(mon));
          if(balanced||row.team.length===3)break;
        }
      }
    }
    for(const row of rows){
      if(!legal(row,row.team)){row.team=[];row.value=0;continue}
      row.team.forEach(mon=>taken.add(dailyKey(mon)));Object.assign(row,score(row,row.team));
      if(!fixedStart602)for(const start of [75,150])if(start<=peak){const trial=score(row,row.team,12,start);if(trial.value>row.value)Object.assign(row,trial)}
    }
    return rows;
  }
  const sum=rows=>rows.reduce((total,row)=>total+row.value,0);
  // Use the same coverage-first comparison as the independent final trials.
  const coverage=rows=>rows.filter(r=>r.team.length===3).length;
  const prefer=(a,b)=>coverage(a)!==coverage(b)?coverage(a)>coverage(b):sum(a)>sum(b);
  const report=calc.ugRouteStage689;
  report?.(0);
  let best=seed(bays);
  for(let offset=1;offset<Math.min(2,bays.length)&&!late();offset++){
    const candidate=seed(bays.slice(offset).concat(bays.slice(0,offset)));
    if(prefer(candidate,best))best=candidate;
  }
  // With two departures left, rotations omit the two diagonal pairs.
  if(roster.runs===2&&bays.length===4&&!under.slots?.length){
    for(const order of [[0,2,1,3],[1,3,0,2]]){
      if(late())break;
      const candidate=seed(order);
      if(prefer(candidate,best))best=candidate;
    }
  }
  const initial=best;
  const copies=rows=>rows.map(r=>({...r,team:r.team.slice()}));
  const candidates=[copies(initial)];
  const balanced=seed(bays,true);
  if(balanced.every(r=>r.team.length===3)){
    candidates.push(copies(balanced));
    if(prefer(balanced,best))best=balanced;
  }
  const filled=best.filter(row=>row.team.length),taken=new Set(filled.flatMap(row=>row.team.map(dailyKey)));
  report?.(1);
  for(let pass=0;pass<2&&!late();pass++){
    let moved583=false;
    for(const row of filled){
      for(let slot=0;slot<3&&!late();slot++){
        for(const mon of row.pool.slice(0,14)){
          if(taken.has(dailyKey(mon)))continue;
          const trial=row.team.slice();trial[slot]=mon;if(!legal(row,trial))continue;
          const result=score(row,trial);if(result.value<=row.value)continue;
          taken.delete(dailyKey(row.team[slot]));taken.add(dailyKey(mon));Object.assign(row,result,{team:trial});moved583=true;
        }
      }
    }
    for(const [index,left] of filled.entries()){
      report?.(1,pass*filled.length+index,2*filled.length);
      for(const right of filled.slice(index+1)){
        if(late())break;
        for(let first=0;first<3;first++)for(let second=0;second<3;second++){
          const one=left.team.slice(),two=right.team.slice();[one[first],two[second]]=[two[second],one[first]];
          if(!legal(left,one)||!legal(right,two))continue;
          const before=left.value+right.value,oneScore=score(left,one),twoScore=score(right,two);
          if(oneScore.value+twoScore.value>before){Object.assign(left,oneScore,{team:one});Object.assign(right,twoScore,{team:two});moved583=true}
        }
      }
    }
    if(!moved583)break;
  }
  report?.(2);
  // Reconsider starts after swapping members. Independently resample the entire
  // route, including probability-weighted future themes, before accepting it.
  if(!fixedStart602)for(const row of filled)for(const st of unlockedStarts){
    const trial=score(row,row.team,12,st);
    if(trial.value>row.value)Object.assign(row,trial);
  }
  candidates.push(best);
  const candSig583=new Set(),uniqCands583=[];
  for(const rows of candidates){
    const sig=rows.map(r=>(r.start||1)+':'+teamKey570(r.team)).join(';');
    if(!candSig583.has(sig)){candSig583.add(sig);uniqCands583.push(rows)}
  }
  const trials=uniqCands583.map(rows=>{
    const scores=[31,53].map(seed=>rows.reduce((n,r)=>n+(r.team.length?score(r,r.team,24,r.start,seed).value:0),0));
    return {rows,scores,total:scores[0]+scores[1],count:rows.filter(r=>r.team.length).length};
  });
  trials.sort((a,b)=>b.count-a.count||b.total-a.total);
  best=trials[0].rows;
  taken.clear();
  for(const row of best)for(const mon of row.team)taken.add(dailyKey(mon));
  // A compressed table is not an eligibility list. Only fill missing teams,
  // leaving every already scored assignment intact, including later waves.
  const reserves=new Map();
  for(const row of best){
    if(row.team.length||!calc.ugReserveRank)continue;
    const eligible=rosters.get(row.bay);
    if(!reserves.has(eligible.id)){
      const ranked=eligible.list.map(m=>[m,calc.ugReserveRank(m,shiny)]).filter(x=>x[1]>0);
      reserves.set(eligible.id,ranked.sort((a,b)=>b[1]-a[1]).map(x=>x[0]));
    }
    const team=[];
    for(const m of reserves.get(eligible.id)){
      if(taken.has(dailyKey(m))||!calc.canAdd(team,m,rule))continue;
      team.push(m);if(team.length===3)break;
    }
    if(!legal(row,team)||!Object.keys(row.odds).every(b=>calc.canEngUg(b,team)))continue;
    row.team=team;row.start=1;
    for(const m of team)taken.add(dailyKey(m));
  }
  // Validate the most promising replacements against the same battles.
  // Exclude everyone already assigned to any other trip, including future waves.
  for(const [rowIndex,row] of best.entries()){
    report?.(2,rowIndex,best.length);
    if(!row.team.length||late()||row.wave||!row.b)continue;
    const options=[];
    for(const mon of row.pool.slice(0,24)){
      if(taken.has(dailyKey(mon)))continue;
      for(let k=0;k<3;k++){
        const trial=row.team.slice();trial[k]=mon;
        if(!legal(row,trial))continue;
        const estimate=score(row,trial);
        options.push({team:trial,...estimate});
      }
    }
    const short=options.sort((a,b)=>b.value-a.value).slice(0,2);
    const probe=calc.ugCoverageProbe?.(row.b,shiny,row.team);
    const extra=[];
    if(probe){
      // Include eligible individuals outside the 54-member coarse pool.
      for(const mon of rosters.get(row.bay).list){
        if(late())break;
        if(taken.has(dailyKey(mon)))continue;
        const gains=probe(mon);if(!gains)continue;
        for(let k=0;k<3;k++){
          if(!(gains[k]>0)||short.some(x=>x.team[k]===mon))continue;
          const team=row.team.slice();team[k]=mon;
          if(legal(row,team))extra.push({team,gain:gains[k],mon});
        }
      }
    }
    if(!short.length&&!extra.length)continue;
    const validate=(team,n,seed)=>fixed&&row.b
      ?previewScore(row,team,row.start,row.offset252)||scoreExact(row,team,n,row.start,seed)
      :scoreExact(row,team,n,row.start,seed);
    const initial=validate(row.team,32,17);
    let win=initial,chosen=null;
    for(const option of short){
      if(late())break;
      const check=validate(option.team,32,17);
      if(check.value>win.value){win=check;chosen=option}
    }
    if(late())continue;
    // Retain the old winner if a challenger fails the independent replay.
    let verified=null;
    const verify=team=>validate(team,48,29);
    if(chosen){
      verified=verify(row.team);
      const test=verify(chosen.team);
      if(test.value>verified.value)verified=test;
      else {chosen=null;win=initial}
    }
    const tried=new Set();
    for(const option of extra.sort((a,b)=>b.gain-a.gain)){
      if(late()||tried.size===2)break;
      if(tried.has(option.mon.i))continue;
      tried.add(option.mon.i);
      const check=validate(option.team,32,17);
      if(check.value<=win.value)continue;
      verified??=verify(row.team);
      const test=verify(option.team);
      if(test.value<=verified.value)continue;
      verified=test;win=check;chosen={team:option.team,...score(row,option.team)};
    }
    if(!chosen)continue;
    row.team.forEach(m=>taken.delete(dailyKey(m)));
    chosen.team.forEach(m=>taken.add(dailyKey(m)));
    Object.assign(row,chosen);
  }
  // Re-evaluate starting floor and drops using final UIDs after copy selection.
  J.ugCopyReview(best,roster,shiny);
  report?.(3);
  // Evaluate actual local sequence for all scheduled departures, conditioned on
  // the cave weights; undisclosed later cave themes still use probability.
  // The original statistical samples are retained for reporting/model error.
  // Compare the ten disjoint parties by local sequence. Screen unknown
  // caves in alternate assignments, then check every start on the final one. Candidate orders/rosters are
  // inherited from the coverage-first statistical search rather than guessed.
  if(fixed&&!late()&&best.every(r=>r.team.length===3)){
    const options=[];
    for(const candidate of [best,...candidates]){
      if(late()||candidate.some(r=>r.team.length!==3))break;
      const rows=copies(candidate);let total=0,valid=true;
      for(const [i,row] of rows.entries()){
        if(late()){valid=false;break}
        const starts=candidate===best||row.b?unlockedStarts:[...new Set([row.start||1,unlockedStarts.at(-1),...unlockedStarts.map(st=>({st,v:score(row,row.team,12,st).value})).sort((a,b)=>b.v-a.v).slice(0,2).map(x=>x.st)])];
        let win=null;
        for(const st of starts){if(late())break;const res=previewScore(row,row.team,st,i);if(better(res,win))win=res}
        if(!win){valid=false;break}row.fixedChoice=win;row.start=win.start;total+=win.value;
      }
      if(valid&&!late())options.push({rows,total});
    }
    if(options.length&&!late()){
      options.sort((a,b)=>b.total-a.total||a.rows.reduce((n,r)=>n+r.fixedChoice.seconds,0)-b.rows.reduce((n,r)=>n+r.fixedChoice.seconds,0));best=options[0].rows;fixedComplete=true;
      // One local improvement pass on each conditional cave mixture; never duplicate a UID.
      const used=new Set(best.flatMap(r=>r.team.map(dailyKey)));
      for(const [i,row] of best.entries()){
        if(late())continue;
        let win=row.fixedChoice,winTeam=row.team;
        // All legal starts for the finally selected assignment, including unknown caves.
        for(const st of unlockedStarts){if(late())break;const v=previewScore(row,winTeam,st,i);if(better(v,win))win=v;}
        row.start=win.start;row.fixedChoice=win;
        const shortlist=[];
        for(const m of row.pool.slice(0,12))if(!used.has(dailyKey(m)))for(let k=0;k<3;k++){
          const t=row.team.slice();t[k]=m;if(!legal(row,t))continue;shortlist.push({t,value:score(row,t,12,row.start).value});
        }
        for(const {t} of shortlist.sort((a,b)=>b.value-a.value).slice(0,3)){
          if(late())break;const v=previewScore(row,t,row.start,i);if(better(v,win)){win=v;winTeam=t}
        }
        if(winTeam!==row.team){row.team.forEach(m=>used.delete(dailyKey(m)));winTeam.forEach(m=>used.add(dailyKey(m)));row.team=winTeam;row.copyNotes=[];row.fixedChoice=win;}
      }
    }
  }
  // Known, idle bays only. Keep later waves in their original positions.
  // Each (bay, departure index) cell is shared by up to six permutations.
  let order224=null;
  if(fixedComplete&&!late()){
    const count=best.findIndex(r=>r.wave||!r.b||!r.fixedChoice?.known);
    const rows=best.slice(0,count<0?best.length:count);
    const n=rows.length;
    if(n&&n<=4){
      const before=rows.reduce((s,r)=>s+r.fixedChoice.value,0);
      const matrix=rows.map((r,j)=>rows.map((_,i)=>{
        let f=i===j?r.fixedChoice:null;
        for(const st of unlockedStarts){
          if(late())break;
          const q=previewScore(r,r.team,st,i);
          if(better(q,f))f=q;
        }
        return f;
      }));
      let winner=null,checked=0;
      function visit(order,mask,total,wall,depth){
        const i=order.length;
        if(i===n){
          checked++;
          if(!winner||total>winner.total+1e-8||Math.abs(total-winner.total)<1e-8&&
            (wall<winner.wall||wall===winner.wall&&depth>winner.depth))winner={order:order.slice(),total,wall,depth};
          return;
        }
        for(let j=0;j<n;j++)if(!(mask&(1<<j))){
          const f=matrix[j][i];if(!f)continue;
          order.push(j);visit(order,mask|(1<<j),total+f.value,Math.max(wall,f.seconds),depth+f.floor);order.pop();
        }
      }
      visit([],0,0,0,0);
      if(winner&&winner.total>=before&&checked===[1,1,2,6,24][n]&&!late()){
        const used=new Set(best.flatMap(r=>r.team.map(dailyKey)));
        const selected=winner.order.map((j,i)=>{
          const row=rows[j];let win=matrix[j][i],team=row.team;
          const consider=t=>{
            if(late()||!legal(row,t))return;
            const v=previewScore(row,t,win.start,i);
            if(better(v,win)){win=v;team=t}
          };
          const [a,b,c]=row.team;
          for(const t of [[a,c,b],[b,a,c],[b,c,a],[c,a,b],[c,b,a]])consider(t);
          const base=team;
          for(const m of row.pool.filter(x=>!used.has(dailyKey(x))).slice(0,4)){
            for(let k=0;k<3;k++){const t=base.slice();t[k]=m;consider(t)}
          }
          if(team!==row.team){
            row.team.forEach(m=>used.delete(dailyKey(m)));team.forEach(m=>used.add(dailyKey(m)));
            for(const st of unlockedStarts){if(late())break;const v=previewScore(row,team,st,i);if(better(v,win))win=v}
          }
          return {...row,team,copyNotes:team===row.team?row.copyNotes:[],start:win.start,fixedChoice:win};
        });
        // Keep trace only for selected departures. Never duplicate it across all candidates.
        for(const [i,row] of selected.entries()){
          const f=row.fixedChoice;
          const v=calc.ugFixed252(row.b,row.team,fixedSh,f.start,snap.seed,under.seq+i,true);
          if(v?.trace&&v.floor===f.known.floor)row.fixedChoice={...f,known:{...f.known,trace:v.trace}};
        }
        best.splice(0,n,...selected);
        order224={checked,before,after:selected.reduce((s,r)=>s+r.fixedChoice.value,0),bays:selected.map(r=>r.bay)};
      }
    }
  }
  // Search the remaining day, including a deliberate wait instead of filling an idle bay.
  // Never put a future reservation in the immediate dispatch list.
  // Joint neighborhood for both execution models. Every move is atomic:
  // no temporary duplicate, incomplete or illegal party can become a plan.
  const mode=['fast','deep','max'].includes(snap.ugSearch)?snap.ugSearch:'standard';
  const rounds={fast:0,standard:1,deep:2,max:4}[mode];
  const search={mode,tested:0,accepted:0,states:0,model:fixedComplete?'local':'samples'};
  // Rebuild two complete parties. The other departures keep their members,
  // including once-per-day forms. Rank bench players by how they actually
  // fight beside two incumbents, not just by their individual biome rank.
  // Reserve time for the actionable trace, policy, and worker response.
  // An optional deeper search must never invalidate an already verified day.
  const finishReserve762=450,searchReserve762=2*finishReserve762;
  function soft762(reserve=searchReserve762){
    if(!(deadline&&Date.now()+reserve>=deadline||DL&&checks+4096>=DL))return false;
    stats762().limited=true;
    return true;
  }
  function field762(rows,i,j){
    const team=rows[i].team.concat(rows[j].team);
    const used=new Set(rows.flatMap(r=>r.team.map(dailyKey)));
    if(team.length!==6||used.size!==3*rows.length)return [];
    const cap=rows.length===2&&rounds>1?(rounds===4?12:10):8;
    const lists=[i,j].map(k=>{
      const row=rows[k],list=[];
      for(const m of pool(row)){
        if(used.has(dailyKey(m)))continue;
        list.push(m);
        if(list.length===6+2*rounds)break;
      }
      return list;
    });
    const add=m=>{
      if(m&&!used.has(dailyKey(m))){team.push(m);used.add(dailyKey(m))}
    };
    const all=new Set(lists.flat());
    if(rows.length===2&&cap>8){
      // Also consider the other revealed bays if only two tickets remain.
      for(const bay of bays){
        const b=under.next?.[bay];
        if(b&&!under.slots?.some(x=>x.bay===bay))for(const m of pool({b,bay,odds:{[b]:1}})){
          if(!used.has(dailyKey(m)))all.add(m);
          if(all.size>=cap)break;
        }
      }
    }
    if(all.size<=cap-6){all.forEach(add);return team}
    const ranks=[];
    for(const [h,k] of [i,j].entries()){
      const row=rows[k];
      const ranked=[];
      for(const m of lists[h]){
        if(late()||soft762())return [];
        let best=null;
        for(let x=0;x<3;x++){
          const party=row.team.slice();party[x]=m;
          if(!legal(row,party))continue;
          const f=score(row,party,6,row.start,137);
          if(!best||f.value>best.value||f.value===best.value&&f.floor>best.floor)best={m,...f};
        }
        if(best)ranked.push(best);
      }
      ranked.sort((a,b)=>b.value-a.value||b.floor-a.floor);
      ranks.push(ranked);
    }
    while(team.length<cap&&ranks.some(rank=>rank.length))for(const rank of ranks){
      while(rank.length&&used.has(dailyKey(rank[0].m)))rank.shift();
      if(team.length<cap)add(rank.shift()?.m);
    }
    for(const m of all)if(team.length<cap)add(m);
    return team;
  }
  function triples762(field,bay){
    const list=[];
    for(let x=0;x<field.length;x++)for(let y=x+1;y<field.length;y++)for(let z=y+1;z<field.length;z++){
      const team=[field[x],field[y],field[z]];
      if(legal({bay},team))list.push({team,mask:1<<x|1<<y|1<<z});
    }
    return list;
  }
  function stats762(){
    return search.pairs762??={groups:0,tested:0,replayed:0,wins:0};
  }
  function refine(rows,attempt,pass=0,track=false){
    const n=rows.length;
    // Count the actual groups traversed, including groups rejected as illegal.
    const pairs=n*(n-1)/2,total=pairs+n;
    let checked=pass*total;
    const advance=()=>{if(track)report?.(4,++checked,rounds*total)};
    const replace=(team,i,m)=>{const t=team.slice();t[i]=m;return t};
    const move=changes=>{
      if(late())return;
      const next=rows.slice();
      for(const [i,team,start=rows[i].start,bay=rows[i].bay] of changes){
        const row={...rows[i],team,start,bay,copyNotes:[]};
        if(!legal(row,team))return;
        next[i]=row;
      }
      if(new Set(next.flatMap(r=>r.team.map(dailyKey))).size!==3*n)return;
      search.tested++;
      if(attempt(next,changes.map(c=>c[0]),rows)){rows=next;search.accepted++}
    };
    for(let i=0;i<n&&!late();i++){
      const team=rows[i].team;
      for(const order of [[0,2,1],[1,0,2],[1,2,0],[2,0,1],[2,1,0]])
        move([[i,order.map(j=>team[j])]]);
    }
    // Rotate three parties together before pairwise descent. This can
    // cross a valley where no single two-party exchange improves the day.
    for(let i=0;n>=3&&i<n&&!late();i++)for(let k=0;k<3;k++){
      const group=[i,(i+1)%n,(i+2+pass%(n-2))%n];
      move(group.map((j,h)=>[j,replace(rows[j].team,k,rows[group[(h+1)%3]].team[k])]));
    }
    for(let gap=1;gap<n&&!late();gap++)for(let i=0;i+gap<n&&!late();i++){
      const j=i+gap;
      for(let k=0;k<9;k++){
        const x=k%3,y=Math.floor(k/3),a=rows[i].team,b=rows[j].team;
        move([[i,replace(a,x,b[y])],[j,replace(b,y,a[x])]]);
      }
      advance();
    }
    for(let i=0;i<n&&!late();i++){
      const used=new Set(rows.flatMap(r=>r.team.map(dailyKey)));
      const spare=rosters.get(rows[i].bay).list.filter(m=>!used.has(dailyKey(m)));
      // Include unranked reserves outside the compressed biome table.
      for(let j=0;j<Math.min(6,spare.length);j++){
        const m=spare[(pass+Math.floor(j*spare.length/Math.min(6,spare.length)))%spare.length];
        for(let k=0;k<3;k++)move([[i,replace(rows[i].team,k,m)]]);
      }
      if(fixedComplete)for(const bay of bays)for(const start of unlockedStarts){
        if(start!==rows[i].start||bay!==rows[i].bay)move([[i,rows[i].team,start,bay]]);
      }
      advance();
    }
    return rows;
  }
  // Reassign one seat per team simultaneously. Exact inside the frozen
  // matrix only. Reprice the resulting itinerary before accepting a move.
  function regroup(rows,price,accept){
    const n=rows.length;
    if(n<4||!rounds)return rows;
    const width=Math.min(n,4);
    search.blocks=0;search.blockWins=0;
    for(let p=0;p<rounds&&!late();p++){
      const order=rows.map((_,i)=>i);
      if(p%2)order.sort((a,b)=>price(rows[a],a)-price(rows[b],b));
      for(let q=0;q<Math.ceil(n/width)&&!late();q++){
        const ids=Array.from({length:width},(_,k)=>order[(q*width+k+p*3)%n]);
        const seats=ids.map((i,k)=>(p+(p%2?k:0))%3);
        const options=ids.map((i,x)=>ids.map((j,y)=>{
          const row=rows[i];
          if(i===j)return row;
          const team=row.team.slice();team[seats[x]]=rows[j].team[seats[y]];
          return legal(row,team)?{...row,team,copyNotes:[]}:null;
        }));
        const matrix=options.map((a,x)=>a.map(r=>r&&!late()?price(r,ids[x]):null));
        if(late())break;
        const opt=assign218(matrix);search.blocks++;
        if(!opt||opt.value<=matrix.reduce((s,a,x)=>s+a[x],0)+1e-8)continue;
        const next=rows.slice(),changed=[];
        opt.order.forEach((y,x)=>{if(x!==y){next[ids[x]]=options[x][y];changed.push(ids[x])}});
        if(!changed.length)continue;
        search.tested++;
        const improved=accept(next,changed);
        if(improved){rows=improved;search.accepted++;search.blockWins++}
      }
    }
    return rows;
  }
  // The first unrevealed theme is a decision point, never a dispatch.
  // Each branch keeps the same prefix and moves only whole unspent teams.
  function policy(rows,simulate){
    const i=rows.findIndex(r=>!r.b&&r.team.length===3&&Object.keys(r.odds).length>1);
    if(!rounds||i<0||i===rows.length-1||late())return;
    const choices=[];
    for(const [b,probability] of Object.entries(rows[i].odds)){
      if(late())return;
      const base=simulate(i,i,b);
      if(!base)return;
      let best=base,j=i;
      for(let k=i+1;k<rows.length&&!late();k++){
        if(!legal(rows[i],rows[k].team)||!legal(rows[k],rows[i].team))continue;
        const alt=simulate(i,k,b);
        if(alt&&(alt.value>best.value+1e-8||Math.abs(alt.value-best.value)<=1e-8&&alt.miss<best.miss)){best=alt;j=k}
      }
      if(late())return;
      choices.push({b,probability,swap:j,team:rows[j].team.map(m=>m.u),start:rows[i].start,
        base:base.value,after:best.value});
    }
    search.policy={index:i,bay:rows[i].bay,choices,
      gain:choices.reduce((s,c)=>s+c.probability*(c.after-c.base),0)};
  }
  let day226=null;
  if(fixedComplete&&best.length&&best.length<=10&&best.every(r=>r.fixedChoice)&&!late()){
    const now=planAt689??Date.now(),resetAt=PCP.resetAt479(now),left=(resetAt-now)/1000,n=best.length,all=dispatchThemes(calc),live= bays.map(b=>under.slots?.find(s=>s.bay===b));
    // With empty bays, absolute time enters only in the launch cutoffs.
    // Bound reuse by the slowest explored alternative, including ones that
    // lost and the known-batch gate. A live expedition can change bay order.
    const prep=PCP.UG_PREP479,limit=Math.max(0,Math.ceil(left/prep)-1);
    let latestStart=prep*n;
    const idle=bays.filter(b=>!live[b]),zero=bays.map(b=>{
      const slot=live[b];
      if(!slot||slot.rc!=null)return 0;
      return Number.isFinite(slot.end)&&slot.end>0?Math.max(0,(slot.end-now)/1000):Infinity;
    });
    const before=best.reduce((s,r)=>s+r.fixedChoice.value,0);
    const uniform=new Map();
    function weights(xs){
      const key=xs.join();
      if(!uniform.has(key))uniform.set(key,Object.fromEntries(xs.map(x=>[x,1/xs.length])));
      return uniform.get(key);
    }
    const seedState={batch:0,immediate:0,prizes:0,ready:zero,shown:live.map(x=>x?.theme||null),next:bays.map(b=>under.next?.[b]?[under.next[b]]:all),
      plates:startPlates,used:0,t:0,rows:[],scheduled:0,target:0,mega:0,layers:0,legend:0,miss:0,wall:0};
    const cmp=(a,b)=>b.prizes-a.prizes||(Math.abs(a.scheduled-b.scheduled)>1e-7?b.scheduled-a.scheduled:0)||a.miss-b.miss||(Math.abs(a.target-b.target)>1e-7?b.target-a.target:0)||
      (Math.abs(a.mega-b.mega)>1e-7?b.mega-a.mega:0)||b.immediate-a.immediate||Math.round(b.layers)-Math.round(a.layers)||
      b.legend-a.legend||a.wall-b.wall||a.t-b.t;
    const feasible=best.map(r=>bays.map(b=>legal({bay:b},r.team)));
    function step(state,i,j,bay,override,reveal){
      if((!override&&n>1&&!feasible[j][bay])||(state.used&(1<<j)))return;
      const t=Math.max(state.t,state.ready[bay]);
      // Never block every action on an unresolved theme in an already idle screen.
      if(!state.rows.length&&!live[bay]&&idle.some(b=>under.next?.[b]&&!live.some(s=>s?.theme===under.next[b]))&&
          (!under.next?.[bay]||live.some(s=>s?.theme===under.next[bay])||idle.some(b=>b<bay&&under.next[b]===under.next[bay])))return;
      const others=bays.filter(b=>b!==bay);
      const occupied=b=>state.ready[b]>t&&state.shown[b];
      const visible=others.map(b=>occupied(b)||(state.next[b].length===1?state.next[b][0]:null)).filter(Boolean);
      const queued=others.flatMap(b=>state.next[b].length===1?state.next[b]:[]);
      const choices=state.next[bay].filter(k=>!others.some(b=>occupied(b)===k||(!occupied(b)&&b<bay&&state.next[b].length===1&&state.next[b][0]===k)));
      const possible=choices.length?choices:calc.ugThemePool(visible,queued);
      if(reveal&&!possible.includes(reveal))return;
      const themes=reveal?[reveal]:possible;
      const b=themes.length===1?themes[0]:null;
      const dest={bay,b,odds:weights(themes)};
      let base=override||best[j];
      if(!override&&!feasible[j][bay]){
        // A preset locks individuals, never the entire destination.
        const team=[];
        for(const m of pool(dest)){
          if(calc.canAdd(team,m,rule))team.push(m);
          if(team.length===3)break;
        }
        if(!legal(dest,team))return;
        base={...base,team,copyNotes:[]};
      }
      const f=previewScore(dest,base.team,base.start,i,state.plates);
      if(!f)return;
      const ready=state.ready.slice(),shown=state.shown.slice(),next=state.next.slice();
      const wave=state.rows.some(r=>r.wave)||live[bay]||t>0||!b||under.next?.[bay]!==b?1:0;
      ready[bay]=t+f.seconds;shown[bay]=b;
      next[bay]=calc.ugThemePool(b?[b]:[],visible,queued);
      const r={...base,bay,b,wave,odds:dest.odds,fixedChoice:f,offset252:i,delay226:t,priorPlates:state.plates};
      const delay=t+prep*(i+1),today=delay<left;
      latestStart=Math.max(latestStart,delay);
      const batch=state.batch+(!wave&&today?(f.known?.loot?.geo?.[4]||0):0);
      let earned=state.prizes;
      while(earned<prizes.length&&prizes[earned]<=batch)earned++;
      return {batch,immediate:state.immediate+Number(!wave),prizes:earned,ready,shown,next,plates:f.supply,used:state.used|(1<<j),t,rows:state.rows.concat(r),
        scheduled:state.scheduled+(today?f.value:0),target:state.target+f.value,mega:state.mega+f.mega,layers:state.layers+Math.max(0,f.floor-f.start+1),
        legend:state.legend+f.legend,miss:state.miss+(today?0:1),wall:Math.max(state.wall,ready[bay])}
    }
    // Always keep the original order as a complete alternative. For the last three
    // runs examine all legal bay strings and every permutation of the chosen trios.
    let original=seedState;
    for(let i=0;i<n&&original;i++)original=step(original,i,i,best[i].bay);
    let beam=[seedState],examined=0;
    for(let i=0;i<n&&beam.length&&!late();i++){
      report?.(3,i,n*(n>3&&rounds?2:1));
      const next=[];
      for(const state of beam){
        const unused=best.map((_,j)=>j).filter(j=>!(state.used&(1<<j)));
        const choices=n<=3?unused:[...new Set([unused[0],unused[1],unused.at(-1)])].filter(Number.isInteger);
        for(const j of choices)for(const bay of bays){
          const option=step(state,i,j,bay);
          if(option){next.push(option);examined++}
        }
      }
      next.sort(cmp);
      if(n<=3)beam=next;
      else{
        const unique=new Set();beam=[];
        for(const s of next){
          const k=(prizes.length?s.batch+'|':'')+s.used+'|'+plateKey(s.plates)+'|'+s.next.map(a=>a.join()).join('/')+'|'+s.ready.map(t=>Math.round(t/300)).join();
          if(unique.has(k))continue;
          unique.add(k);beam.push(s);if(beam.length===12)break
        }
      }
    }
    if(beam[0]?.rows.length===n&&!late()){
      if(!original)original=beam[0];
      let winner=cmp(beam[0],original)<0?beam[0]:original;
      // Give the later sequences a chance to use the teams initially held for
      // the first wave. Recompute the timeline after each legal exchange.
      if(n>3){
        const byTeam=new Map(best.map((r,j)=>[r.team,j]));
        for(let i=0;i<n&&!late();i++)for(const j of new Set([i+1,n-1-i])){
          if(j<=i||j>=n||late())continue;
          let state=seedState;
          for(let k=0;k<n&&state;k++){
            const other=winner.rows[k===i?j:k===j?i:k];
            state=step(state,k,byTeam.get(other.team),winner.rows[k].bay);
          }
          if(state){examined++;if(cmp(state,winner)<0)winner=state}
        }
      }
      // A fractional geode means at least one possible theme misses a
      // reward. Test exchanging that trip with each earlier or later team.
      if(goal==='mega'&&n>3&&!late()){
        const byTeam=new Map(best.map((r,j)=>[r.team,j]));
        const targets=winner.rows.map((r,i)=>({i,v:r.fixedChoice.mega})).filter(x=>Math.abs(x.v-Math.round(x.v))>1e-6).slice(0,2);
        for(const {i} of targets)for(let j=0;j<n&&!late();j++){
          if(i===j)continue;
          let state=seedState;
          for(let k=0;k<n&&state;k++){
            const other=winner.rows[k===i?j:k===j?i:k];
            state=step(state,k,byTeam.get(other.team),winner.rows[k].bay);
          }
          if(state){examined++;if(cmp(state,winner)<0)winner=state}
        }
      }
      // Refit teams to their new sequence, including a reserved later departure.
      // Use spare legal members only; never borrow a member from another trip.
      const prefixes=new WeakMap();
      const fit=(state,tailOnly=false)=>{
        const occupied=new Set(state.rows.flatMap(r=>r.team.map(dailyKey)));
        let result=state;
        for(const {i} of state.rows.map((r,i)=>({i,priority:r.fixedChoice.value})).sort((a,b)=>a.priority-b.priority)){
          if(tailOnly&&i!==n-1)continue;
          const row=result.rows[i];
          if(late())continue;
          // Spend extra trials on uncertain trips only near a known Supreme Geode threshold.
          const uncertain=!row.b;
          const checkWhale=row.team.some(m=>m.i===73821&&m.r<5);
          if(!checkWhale&&(uncertain||n>3&&i>=4)){
            if(goal!=='mega'||!row.fixedChoice.geo)continue;
            const end=Math.min(1000,Math.ceil(row.fixedChoice.floor+60));
            const supplies=row.priorPlates?.rows||[[row.priorPlates,1]];
            if(!supplies.some(([p])=>PCP.ugPreview(snap,row.start,end,i,p)?.geo[4]>row.fixedChoice.mega+1e-7))continue;
          }
          let team=row.team,win=row.fixedChoice;
          const consider=t=>{
            if(late()||!legal(row,t))return;
            const v=previewScore(row,t,row.start,i,row.priorPlates);if(!v)return;
            if(v.value>win.value+1e-8||Math.abs(v.value-win.value)<1e-8&&
               (v.mega>win.mega+1e-8||Math.abs(v.mega-win.mega)<1e-8&&(v.floor>win.floor||v.floor===win.floor&&v.seconds<win.seconds))){team=t;win=v}
          };
          const [a,b,c]=team;
          for(const t of [[a,c,b],[b,a,c],[b,c,a],[c,a,b],[c,b,a]])consider(t);
          const spare=pool(row).filter(x=>!occupied.has(dailyKey(x)));
          if(checkWhale){
            const slot=row.team.findIndex(m=>m.i===73821&&m.r<5);
            const rivals=new Set(spare.filter(m=>m.r===5).slice(0,6));
            for(const m of rosters.get(row.bay).list)
              if((n===1||m.i===382||m.i===73821)&&m.r===5&&!occupied.has(dailyKey(m)))rivals.add(m);
            for(const m of rivals){
              const t=row.team.slice();t[slot]=m;consider(t);
            }
          }
          for(const m of spare.slice(0,uncertain?1:n<=3?6:2)){
            const base=team;
            for(let k=0;k<3;k++){const t=base.slice();if(t.some(x=>x.u===m.u))continue;t[k]=m;consider(t)}
          }
          if(n===1&&row.b&&goal==='mega'&&win.geo&&!late()&&
             PCP.ugPreview(snap,row.start,Math.min(1000,Math.ceil(win.floor+65)),i)?.geo[4]>win.mega){
            const anchor=team;
            for(const m of rosters.get(row.bay).list){
              if(late())break;
              if(m.r!==5||anchor.some(x=>x.u===m.u))continue;
              for(let k=0;k<3;k++){const t=anchor.slice();t[k]=m;consider(t)}
            }
          }
          if(team===row.team)continue;
          const rows=result.rows.slice();
          rows[i]={...row,team,copyNotes:[],fixedChoice:win};
          const next=replay(rows);
          if(next&&cmp(next,result)<0){
            row.team.forEach(m=>occupied.delete(dailyKey(m)));team.forEach(m=>occupied.add(dailyKey(m)));result=next
          }
        }
        return result;
      };
      if(!late()){
        // An immediate and a deferred route can tie before refitting, yet
        // only the deferred map may let a substitute cross the next payout.
        // Compare both finalists before breaking ties in favour of dispatch.
        const rival=n<=3&&(winner.rows[0].wave||live.some(Boolean))&&beam.find(s=>s.rows[0].wave!==winner.rows[0].wave);
        winner=fit(winner);
        if(rival&&!late()){
          const alternative=fit(rival);
          if(cmp(alternative,winner)<0)winner=alternative;
        }
      }

      // Refit the strongest schedule for each possible last bay, including
      // bays that are occupied now or reused after either early departure.
      const tailBays=[];
      if(n<=3&&!late()){
        const seen=new Set();
        for(const state of beam){
          const last=state.rows[n-1].bay;
          if(seen.has(last)||late())continue;
          seen.add(last);
          const alt=fit(state,true);
          if(late())break;
          tailBays.push(last);
          if(cmp(alt,winner)<0)winner=alt;
          if(seen.size===bays.length)break;
        }
      }
      search.before=winner.target;
      search.beforeScheduled=winner.scheduled;
      // Keep the old winner intact. Explore all unused teams at every depth,
      // merging only identical future resources and timelines.
      if(n>3&&rounds){
        let frontier=[seedState];
        for(let i=0;i<n&&!late();i++){
          report?.(3,n+i,2*n);
          const unique=new Map();
          for(const state of frontier)for(let j=0;j<n;j++){
            if(state.used&(1<<j)||late())continue;
            for(const bay of bays){
              const choice=step(state,i,j,bay);
              if(!choice||choice.miss&&choice.prizes<=winner.prizes&&choice.scheduled<winner.scheduled-1e-7)continue;
              search.states++;
              const key=JSON.stringify([choice.used,choice.ready,choice.next,choice.shown,choice.t,plateKey(choice.plates),prizes.length?choice.batch:0]);
              const old=unique.get(key);
              if(!old||cmp(choice,old)<0)unique.set(key,choice);
            }
          }
          frontier=[...unique.values()].sort(cmp).slice(0,J.MOBILE?12:24);
        }
        for(const state of frontier)if(state.rows.length===n&&cmp(state,winner)<0)winner=state;
      }
      // Rebuild the whole timeline after each change: a longer battle can
      // change both the visible themes and the number of trips before reset.
      // Share identical prefixes across neighbors. Keys use object identity:
      // a changed bay, start or party always has a new row object.
      function replay(rows){
        let state=seedState;
        for(const [i,r] of rows.entries()){
          const prefix=prefixes.get(r);
          if(prefix?.before===state)state=prefix.after;
          else{
            const before=state;
            state=step(before,i,i,r.bay,r);
            if(state)prefixes.set(r,{before,after:state});
          }
          // Fixed launches are sequential. After the first missed deadline,
          // no suffix can add to today's payout, even with a different bay.
          if(!state||state.miss&&state.prizes<=winner.prizes&&state.scheduled<winner.scheduled-1e-7)return null;
        }
        return state;
      }
      const rebuilt=rounds&&replay(winner.rows);
      if(rebuilt&&cmp(rebuilt,winner)<=0)winner=rebuilt;
      report?.(4);
      for(let pass=0;pass<rounds&&!late();pass++)refine(winner.rows,(rows)=>{
        const candidate=replay(rows);
        if(!candidate||late()||cmp(candidate,winner)>=0)return false;
        winner=candidate;return true;
      },pass,true);
      report?.(5);
      // For small final rosters, enumerate the entire modeled choice set.
      // Never report a certificate if a simulation was missing or interrupted.
      if(n===1&&rounds>=2&&bays.every(b=>rosters.get(b).list.length<=6)){
        let complete=true,count=0;
        for(const bay of bays){
          const list=rosters.get(bay).list;
          for(const a of list)for(const b of list)for(const c of list){
            const team=[a,b,c];
            if(a===b||a===c||b===c||!legal({bay},team))continue;
            for(const start of unlockedStarts){
              if(late()){complete=false;break}
              const option=step(seedState,0,0,bay,{...winner.rows[0],bay,start,team,copyNotes:[]});
              if(!option){complete=false;continue}
              count++;
              if(cmp(option,winner)<0)winner=option;
            }
          }
        }
        if(complete&&count&&!late())search.enumerated=count;
      }
      // A pre-existing refit could change a later cave. Discard any
      // improvement that fails the original coverage and payout ordering.
      if(cmp(winner,original)>0)winner=original;
      regroup(winner.rows,(r,i)=>previewScore(r,r.team,r.start,i,r.priorPlates)?.value,(rows)=>{
        const candidate=replay(rows);
        if(!candidate||late()||cmp(candidate,winner)>=0)return;
        winner=candidate;return winner.rows;
      });
      // A known batch has at most four unique idle caves. Optimize the
      // selected trios jointly, including a different cave AND departure
      // number. Earlier finish times of occupied bays cannot affect another
      // idle, already revealed cave. The tail is priced again before adoption.
      const open=idle.filter(b=>under.next?.[b]&&!live.some(r=>r?.theme===under.next[b])&&
        !idle.some(x=>x<b&&under.next?.[x]===under.next[b]));
      const width=Math.min(n,open.length,limit);
      // A later trio may secure the preferred draw before any new map is
      // revealed. Only compare the disjoint teams already selected for today.
      const extend=goal==='mega'&&n>width;
      function knownBatch745(){
        if(!rounds||width<(extend?1:2)||late())return;
        const rows=winner.rows,heads=extend?rows:rows.slice(0,width);
        const allStarts=rounds>=2||goal==='mega';
        const choices=heads.map(r=>open.filter(b=>legal({bay:b},r.team)));
        const destinations=bays.map(bay=>({bay,b:under.next?.[bay],odds:weights([under.next?.[bay]])}));
        const cells=new Set();
        let frontier=[{...seedState,mask:0}],tested=0,complete=true;
        for(let i=0;i<width&&!late();i++){
          // These idle caves are already revealed. Neither another cave's
          // finish time nor the team order so far changes this battle. Only
          // the departure index and the remaining plates affect its loot.
          const next=new Map(),prices=new Map();
          for(const state of frontier){
            if(late())break;
            let table=prices.get(state.plates);
            if(!table)prices.set(state.plates,table=[]);
            for(let j=0;j<heads.length;j++){
              if(state.used&(1<<j))continue;
              const used=state.used|(1<<j),base=heads[j];
              for(const bay of choices[j]){
                if(state.mask&(1<<bay))continue;
                const mask=state.mask|(1<<bay),cell=j*bays.length+bay;
                if(!table[cell]){
                  cells.add(i*heads.length*bays.length+cell);
                  const outcomes=new Map();
                  for(const start of allStarts?unlockedStarts:[base.start]){
                    if(late())break;
                    const f=previewScore(destinations[bay],base.team,start,i,state.plates);
                    if(!f?.known){complete=false;continue}
                    // Starts with the same remaining supply have exactly the
                    // same continuations. Keep only the best payout and ties.
                    // A tie on time can depend on a previous cave's duration.
                    const prior=outcomes.get(f.supply);
                    const rank={scheduled:f.value,target:f.value,mega:f.mega,layers:Math.max(0,f.floor-f.start+1),
                      legend:f.legend,wall:0,prizes:0,miss:0,immediate:0,t:0};
                    const order=prior?cmp(rank,prior.rank):-1;
                    if(order<0)outcomes.set(f.supply,{rank,list:[f]});
                    else if(!order&&f.seconds<prior.list.at(-1).seconds)prior.list.push(f);
                  }
                  table[cell]=[...outcomes.values()].flatMap(x=>x.list);
                }
                for(const f of table[cell]){
                  tested++;
                  const id=used+'/'+mask+'/'+plateKey(f.supply),old=next.get(id);
                  const scheduled=state.scheduled+f.value;
                  if(old&&scheduled<old.scheduled-1e-7)continue;
                  // Before reset all departures here are immediate. For a
                  // preferred type, more geodes can only unlock more draws.
                  const child={used,mask,plates:f.supply,scheduled,target:scheduled,mega:state.mega+f.mega,
                    layers:state.layers+Math.max(0,f.floor-f.start+1),legend:state.legend+f.legend,
                    wall:Math.max(state.wall,f.seconds),prizes:0,miss:0,immediate:i+1,t:0};
                  if(old&&cmp(child,old)>=0)continue;
                  child.parent=state;child.trio=j;child.bay=bay;child.start=f.start;
                  next.set(id,child);
                }
              }
            }
          }
          frontier=[...next.values()];
        }
        if(complete&&!late()&&frontier.length){
          const direct=frontier.reduce((a,b)=>cmp(a,b)<=0?a:b);
          search.knownBatch745={teams:width,candidates:heads.length,caves:open.length,starts:allStarts||unlockedStarts.length===1,
            cells:cells.size,transitions:tested,value:direct.scheduled};
          // Keep the previous first-wave alternatives. Move displaced trios
          // into the vacant tail slots, preserving a legal bay for each.
          const originalMask=(1<<width)-1;
          for(const state of frontier){
            if(late())break;
            if(state.used!==originalMask&&state!==direct)continue;
            const displaced=rows.slice(0,width).filter((_,j)=>!(state.used&(1<<j)));
            const tail=rows.slice(width).map((row,k)=>{
              if(!(state.used&(1<<(k+width))))return row;
              const spare=displaced.shift();
              return legal(row,spare.team)?{...spare,bay:row.bay}:spare;
            });
            const head=[];
            for(let p=state;p.parent;p=p.parent)head.push({...heads[p.trio],bay:p.bay,start:p.start});
            const option=replay(head.reverse().concat(tail));
            if(option&&cmp(option,winner)<0)winner=option;
          }
        }
      }
      knownBatch745();
      // On revealed caves, pair the disjoint trios by bitmask. Each fight
      // depends on its own departure index and start. Reprice the second
      // trip after the first trip and all intervening plate draws.
      if(rounds&&width>=2&&!soft762()&&!late()){
        const stats=stats762(),initial=winner;
        const head=winner.rows.findIndex(r=>r.wave);
        const size=Math.min(width,head<0?n:head);
        const pairs=[];
        for(let gap=1;gap<size;gap++)for(let i=0;i+gap<size;i++)pairs.push([i,i+gap]);
        if(!pairs.length&&n===2)pairs.push([0,1]);
        let incomplete=false;
        const dest=bay=>({bay,b:under.next[bay],odds:weights([under.next[bay]])});
        function certificate(field,top){
          if(!top||incomplete||soft762()||live.some(Boolean))return;
          const ids=new Set(field);
          if(open.every(bay=>rosters.get(bay).list.every(m=>ids.has(m)))){
            stats.allKnown=field.length;stats.bestKnown=top.scheduled;
          }
        }
        function pricesFor(field,starts,whole=false){
          stats.field=Math.max(stats.field||0,field.length);
          const table=new Map(),triples=new Map();
          return function line(k,bay,plates){
            const tag=k+'/'+bay+'/'+plateKey(plates);
            if(table.has(tag))return table.get(tag);
            const row=dest(bay),out=[];
            if(!triples.has(bay))triples.set(bay,triples762(field,bay));
            for(const {team,mask} of triples.get(bay)){
              // Once the simulation budget expires, the multi-team table may
              // combine already proven fights for half the remaining reserve.
              // Never start a new trial here or certify a partial table.
              if(soft762(whole?finishReserve762:searchReserve762)||late()){incomplete=true;return []}
              // For the same trio and remaining supply, retain its best
              // outcome and the strongest tradeoff in the other currency.
              const groups=new Map();
              for(const start of starts){
                const battleKey=k+'|'+start+'|'+row.b;
                let first,seen;
                for(const order of calc.ugOrders689){
                  const party=order===calc.ugOrders689[0]?team:[team[order[0]],team[order[1]],team[order[2]]];
                  const seat=memberId(party[0])+','+memberId(party[1])+','+memberId(party[2]);
                  const proven=battles210.get(battleKey)?.get(seat);
                  if(whole&&!proven&&soft762()){incomplete=true;continue}
                  if(proven&&(proven===first||seen?.has(proven)))continue;
                  const f=previewScore(row,party,start,k,plates);
                  if(!f?.known){incomplete=true;break}
                  if(!f.known.loot)incomplete=true;
                  const fight=proven||battles210.get(battleKey).get(seat);
                  if(!first)first=fight;else (seen??=new Set()).add(fight);
                  const item={mask,bay,team:party,start,f,scheduled:f.value,target:f.value,mega:f.mega,direct:f.direct,
                    layers:Math.max(0,f.floor-start+1),legend:f.legend,wall:f.seconds,t:0,miss:0,prizes:0,immediate:1};
                  const key=plateKey(f.supply);
                  let g=groups.get(key);
                  if(!g)groups.set(key,g={best:item,other:item,quick:item});
                  if(cmp(item,g.best)<0)g.best=item;
                  const alt=goal==='mega'?'direct':'mega';
                  if(item[alt]>g.other[alt]||item[alt]===g.other[alt]&&cmp(item,g.other)<0)g.other=item;
                  if(item.wall<g.quick.wall)g.quick=item;
                  // The combat engine proved every seat order picks the
                  // same active member, even at switches and knockouts.
                  if(allSeats762.has(fight))break;
                }
              }
              for(const g of groups.values()){
                out.push(g.best);
                if(whole)continue;
                if(g.other!==g.best)out.push(g.other);
                if(n>size&&g.quick!==g.other&&g.quick!==g.best)out.push(g.quick);
              }
            }
            table.set(tag,out);
            return out;
          };
        }
        const byRank=(a,b)=>cmp(a,b);
        function pair(i,j){
          const rows=winner.rows,first=rows[i],last=rows[j];
          const field=field762(rows,i,j);
          if(field.length<6||soft762()||late())return;
          stats.groups++;
          const starts=unlockedStarts.length===1||n===2||rounds>1?unlockedStarts:[...new Set([first.start,last.start])];
          const line=pricesFor(field,starts),middle=new Map();
          function bridge(p){
            if(j===i+1)return {p,value:0,mega:0,direct:0,layers:0,legend:0};
            const key=plateKey(p);
            if(middle.has(key))return middle.get(key);
            const v={p,value:0,mega:0,direct:0,layers:0,legend:0};
            for(let k=i+1;k<j;k++){
              const r=rows[k],f=previewScore(r,r.team,r.start,k,v.p);
              if(!f?.known)return null;
              v.value+=f.value;v.mega+=f.mega;v.direct+=f.direct;
              v.layers+=Math.max(0,f.floor-r.start+1);v.legend+=f.legend;v.p=f.supply;
            }
            middle.set(key,v);return v;
          }
          const available=n===2?open:[first.bay,last.bay];
          const leaders=[],count=2+rounds;
          let secondary,quick;
          const alt=goal==='mega'?'direct':'mega';
          for(const aBay of available)for(const bBay of available){
            if(aBay===bBay||soft762()||late())continue;
            for(const a of line(i,aBay,first.priorPlates)){
              if(soft762()||late())return;
              const mid=bridge(a.f.supply);
              if(!mid)continue;
              for(const b of line(j,bBay,mid.p)){
                if(a.mask&b.mask)continue;
                stats.tested++;
                const value=a.target+mid.value+b.target;
                const entry={a,b,scheduled:value,target:value,mega:a.mega+mid.mega+b.mega,
                  direct:a.direct+mid.direct+b.direct,layers:a.layers+mid.layers+b.layers,
                  legend:a.legend+mid.legend+b.legend,wall:Math.max(a.wall,b.wall),t:0,miss:0,prizes:0,immediate:2};
                if(!secondary||entry[alt]>secondary[alt]||entry[alt]===secondary[alt]&&cmp(entry,secondary)<0)secondary=entry;
                if(!quick||entry.wall<quick.wall||entry.wall===quick.wall&&cmp(entry,quick)<0)quick=entry;
                if(leaders.length>=count&&cmp(entry,leaders.at(-1))>=0)continue;
                const idx=leaders.findIndex(x=>a.bay===x.a.bay&&b.bay===x.b.bay&&a.mask===x.a.mask&&b.mask===x.b.mask);
                if(idx>=0&&cmp(entry,leaders[idx])>=0)continue;
                if(idx>=0)leaders.splice(idx,1);
                leaders.push(entry);leaders.sort(byRank);
                if(leaders.length>count)leaders.pop();
              }
            }
          }
          if(soft762()||late())return;
          for(const v of new Set([...leaders,secondary,quick])){
            if(!v||late())continue;
            const changed=rows.slice();
            for(const [k,t] of [[i,v.a],[j,v.b]])changed[k]={...rows[k],team:t.team,bay:t.bay,start:t.start,copyNotes:[]};
            const candidate=replay(changed);stats.replayed++;
            if(!candidate||late())continue;
            if(n===2&&v===leaders[0]&&candidate.immediate===n&&!candidate.miss&&
              Math.abs(candidate.scheduled-v.scheduled)<1e-7)certificate(field,v);
            if(cmp(candidate,winner)<0){winner=candidate;stats.wins++}
          }
        }
        for(let pass=0;pass<(n===2?1:rounds)&&!late();pass++){
          const prior=winner;
          for(const [i,j] of pairs){
            if(late())break;
            pair(i,j);
          }
          if(winner===prior)break;
        }
        // When the day can end entirely in known, idle caves, position and
        // remaining plate supply completely determine the next encounter.
        // Merge partial assignments only if they reserve the same members
        // and caves and leave the same supply. No formation is dispatched
        // from this table; the winning route still goes through replay().
        function endgame(){
          const rows=winner.rows,field=rows.flatMap(r=>r.team);
          const used=new Set(field.map(dailyKey));
          if(used.size!==3*n)return;
          const max=3*n+2;
          for(let p=0;p<54&&field.length<max;p++)for(const bay of open){
            const m=pool(dest(bay))[p];
            if(!m||used.has(dailyKey(m)))continue;
            field.push(m);used.add(dailyKey(m));
            if(field.length===max)break;
          }
          if(soft762())return;
          const line=pricesFor(field,unlockedStarts,true);
          let frontier=[{used:0,caves:0,plates:startPlates,scheduled:0,target:0,mega:0,layers:0,legend:0,wall:0}];
          let transitions=0;
          for(let k=0;k<n;k++){
            const next=new Map();
            let tick=0;
            for(const state of frontier){
              if(!(tick++&31)&&(late()||soft762(finishReserve762)))return;
              for(const bay of open){
                if(state.caves&1<<bay)continue;
                const caves=state.caves|1<<bay;
                const list=line(k,bay,state.plates);
                if(soft762(finishReserve762))return;
                for(const t of list){
                  if(t.mask&state.used)continue;
                  transitions++;
                  const used=state.used|t.mask,plates=t.f.supply;
                  // Each mask has at most 14 members and four caves.
                  const key=(plates??0)*262144+caves*16384+used;
                  const old=next.get(key),value=state.scheduled+t.target;
                  if(old&&value<old.scheduled-1e-7)continue;
                  const entry={used,caves,plates,scheduled:value,target:value,mega:state.mega+t.mega,
                    layers:state.layers+t.layers,legend:state.legend+t.legend,wall:Math.max(state.wall,t.wall),
                    prizes:0,miss:0,immediate:k+1,t:0,parent:state,pick:t};
                  if(!old||cmp(entry,old)<0)next.set(key,entry);
                }
              }
              if(next.size>65536)return;
            }
            if(!next.size||late()||soft762(finishReserve762))return;
            frontier=[...next.values()];
          }
          const top=frontier.reduce((a,b)=>cmp(a,b)<=0?a:b);
          const changed=rows.slice();
          let cursor=top;
          for(let k=n-1;k>=0;k--){
            const t=cursor.pick;
            changed[k]={...rows[k],team:t.team,bay:t.bay,start:t.start,copyNotes:[]};
            cursor=cursor.parent;
          }
          const candidate=replay(changed);
          if(!candidate||late()||candidate.immediate!==n||candidate.miss||Math.abs(candidate.scheduled-top.scheduled)>1e-7)return;
          stats.replayed++;stats.transitions=transitions;
          certificate(field,top);
          // A partial table may improve the requested reward. A tie on
          // that reward must not replace the previous route for floors alone.
          if(incomplete&&candidate.prizes<=winner.prizes&&candidate.scheduled<=winner.scheduled+1e-7)return;
          if(cmp(candidate,winner)<0){winner=candidate;stats.wins++}
        }
        if(rounds===4&&width===n&&n>2&&!late()&&!soft762())endgame();
        // Re-establish the whole-trio optimum for the new roster, including
        // any additional early gem draw. Never apply only part of a swap.
        if(winner!==initial&&!late()&&!soft762())knownBatch745();
        // With unrevealed trips left, speculative extra floors are a poor
        // reason to replace an equally rewarding first wave. Keep its loan
        // options unless the selected reward or actual launch window improves.
        if(n>width&&winner!==initial&&winner.prizes===initial.prizes&&
           winner.scheduled<=initial.scheduled+1e-7&&winner.miss>=initial.miss&&
           winner.target<=initial.target+1e-7&&winner.mega<=initial.mega+1e-7&&
           winner.immediate<=initial.immediate&&winner.legend<=initial.legend+1e-7){
          winner=initial;
          stats.wins=0;
          stats.keptTiedWave=true;
        }
      }
      policy(winner.rows,(i,j,b)=>{
        let state=seedState;
        for(let k=0;k<n;k++){
          const r=winner.rows[k],src=winner.rows[k===i?j:k===j?i:k];
          state=step(state,k,k,r.bay,r===src?r:{...r,team:src.team},k===i?b:null);
          if(!state)return;
        }
        return {value:state.scheduled,miss:state.miss};
      });
      const immediate=winner.rows.filter((r,i)=>!r.wave&&i<limit);
      const exec=immediate.map(r=>r.bay);
      const skipped=idle.filter(b=>!exec.includes(b));
      for(const r of immediate){
        const f=r.fixedChoice;
        if(!f.known.trace){
          const v=calc.ugFixed252(r.b,r.team,fixedSh,r.start,snap.seed,f.seq,true);
          if(v?.trace&&v.floor===f.known.floor)r.fixedChoice={...f,known:{...f.known,trace:v.trace}};
        }
      }
      best=winner.rows;
      if(gem745&&gem745.state==='local'){
        gem745.batch=winner.batch;
        gem745.earned=winner.prizes;
      }
      day226={tailBays,before:original.target,after:winner.target,beforeScheduled:original.scheduled,scheduled:winner.scheduled,prior:before,examined,skipped,exec,wait:winner.rows[0].delay226,
        wall:winner.wall,miss:winner.miss,mega:winner.mega,layers:winner.layers,legend:winner.legend,
        path:best.map(r=>r.bay),full:n<=3,plannedAt:now};
      if(lifetime&&!under.slots?.length&&latestStart<left)lifetime.until=resetAt-Math.ceil(latestStart*1000);
      if(!order224||exec.join()!==order224.bays.join())order224={checked:order224?.checked||[1,1,2,6,24][exec.length],bays:exec,before:original.target,after:winner.target,day:true};
    }
  }
  const evaluate=(row,index,finalReport=true,onlyStart=0)=>{
    const {bay,wave,odds,b,team}=row,number=roster.perDay-roster.runs+index+1;
    if(!team.length)return {number,bay,wave,b,odds,team:[],value:0,floor:0,seconds:0};
    // A verified local sequence has one modeled outcome per possible cave.
    // Aggregate these outcomes directly rather than simulating unrelated fight
    // seeds again. Unknown/online paths retain independent CRN screening and reporting.
    if(row.fixedChoice){
      const f=row.fixedChoice;
      return {number,bay,wave,b,odds,copyNotes:row.copyNotes,team:team.map(m=>m.u),
        delay226:row.delay226,fixed252:f.known||undefined,conditional252:{seq:f.seq,value:f.value,floor:f.floor,seconds:f.seconds,geo:f.geo},
        direct:f.direct,legend:f.legend,mega:f.mega,floor:f.floor,koFloor:Math.min(1000,f.floor+1),
        range:null,expectedGeodes:f.expectedGeodes,value:f.value,start:f.start,seconds:f.seconds,cleared:Math.max(0,f.floor-f.start+1)};
    }
    const known=wave===0&&!!b;
    let candStarts=onlyStart?[onlyStart]:unlockedStarts;
    if(!onlyStart&&unlockedStarts.length>2){
      const ranked=unlockedStarts.map(st=>({st,v:score(row,team,12,st).value})).sort((x,y)=>y.v-x.v);
      candStarts=finalReport
        ?(known?[...new Set([ranked[0].st,ranked[1].st,unlockedStarts[unlockedStarts.length-1]])]:[ranked[0].st])
        :(known?[ranked[0].st,ranked[1].st]:[ranked[0].st]);
    }
    // Screen starts separately with fast engine; reserve exact engine for winning known-bay report.
    const simN=finalReport?(known?24:16):12;
    let result=scoreExact(row,team,simN,candStarts[0],5,false);
    let fastest=result;const screened=[result];
    for(let si=1;si<candStarts.length;si++){
      const option=scoreExact(row,team,simN,candStarts[si],5,false);screened.push(option);
      if(option.value>result.value||option.value===result.value&&option.seconds>0&&option.seconds<result.seconds)result=option;
      if(option.seconds>0&&(!fastest.seconds||option.value/option.seconds>fastest.value/fastest.seconds))fastest=option;
    }
    if(known&&finalReport){
      // Validate both leading starting floors on a fresh batch; reserve seed 7 exact engine for reporting.
      const finalists=screened.sort((a,b)=>b.value-a.value||a.seconds-b.seconds).slice(0,2);
      const verified=finalists.length>1?finalists.map(x=>scoreExact(row,team,32,x.start,41,false)):finalists;
      result=verified.sort((a,b)=>b.value-a.value||a.seconds-b.seconds)[0];
      result=scoreExact(row,team,48,result.start,7,true);
    }
    let speed=known&&finalReport&&fastest.start!==result.start?scoreExact(row,team,48,fastest.start,7,true):null;
    // Both finalists use the same precision. A reversal must change the primary choice.
    if(speed&&speed.value>result.value)[result,speed]=[speed,result];
    const alternative=speed?.seconds>0&&result.seconds>0&&speed.value*result.seconds>result.value*speed.seconds?
      {start:speed.start,seconds:speed.seconds,value:speed.value}:null;
    const cleared=Math.max(0,result.floor-result.start+1),extra=level=>Math.max(0,Math.min(150,level-250))**2/150+2*Math.max(0,level-400);
    const fights=cleared+extra(result.floor)-extra(result.start-1)+Math.floor(result.floor/10)-Math.floor((result.start-1)/10);
    const fallbackSec=2.8*(1+Math.round(fights*6.5+cleared*.83))+PCP.ugWallSeconds620(result.start,result.floor,calc.UG_WALL);
    const seconds=result.seconds>0?result.seconds:fallbackSec;
    const koFloor=result.floor>=1000?1000:Math.min(1000,result.floor+1);
    return {number,bay,wave,b,odds,copyNotes:row.copyNotes,...(row.fixedChoice?{fixed252:row.fixedChoice.known||undefined,conditional252:{seq:row.fixedChoice.seq,value:row.fixedChoice.value,floor:row.fixedChoice.floor,seconds:row.fixedChoice.seconds,geo:row.fixedChoice.geo}}:{}),alternative,direct:result.direct,legend:result.legend,mega:result.mega,team:team.map(mon=>mon.u),floor:result.floor,koFloor,range:result.range,...result.stats308,expectedGeodes:result.expectedGeodes,value:result.mean,start:result.start,seconds,cleared};
  };
  if(!fixedComplete)report?.(4);
  const route=best.map((r,i)=>evaluate(r,i,!(rounds&&!fixedComplete)));
  if(fixedComplete||route.length>=2&&route[0]?.fixed252&&route[1]?.fixed252){
    const n=linkLoot499(snap,route,(r,loot)=>reward218(payout(r.floor,r.start),r.floor,loot));
    if(n)search.chained499=n;
  }
  if(rounds&&!fixedComplete&&best.length&&best.every(r=>r.team.length===3)&&!late()){
    search.before=sum(route);
    const screen=r=>score(r,r.team,r.b?8:4,r.start,83).value;
    const validate=r=>score(r,r.team,r.b?16:8,r.start,101).value;
    // Keep the prior pass-start screen as an incumbent. The second
    // descent uses updated teammates, but must beat the entire first plan.
    function descend(live){
      const report=route.slice();
      let rows=best.map((r,i)=>({...r,start:report[i].start}));
      const scores=rows.map(screen);
      let verified=0;
      for(let pass=0;pass<rounds&&!late();pass++){
        const reference=rows;
        rows=refine(rows,(next,indices,current)=>{
          if(verified>=6*(pass+1)){search.tested--;return false}
          if(indices.reduce((v,i)=>v+screen(next[i])-scores[i],0)<=1e-8)return false;
          const prior=live?current:reference;
          if(indices.reduce((v,i)=>v+validate(next[i])-validate(prior[i]),0)<=1e-8)return false;
          verified++;
          const proposed=indices.map(i=>evaluate(next[i],i,false));
          if(late()||sum(proposed)<=sum(indices.map(i=>report[i]))+1e-8)return false;
          indices.forEach((i,k)=>{
            report[i]=proposed[k];next[i].start=report[i].start;scores[i]=screen(next[i]);
          });
          return true;
        },pass,!live);
      }
      return {report,rows};
    }
    const incumbent=descend(false),count=search.accepted;
    let selected=incumbent;
    if(rounds>1&&count>0&&!late()){
      search.accepted=0;
      const live=descend(true);
      if(sum(live.report)>sum(incumbent.report)+1e-8)selected=live;
      else search.accepted=count;
    }
    let rows=selected.rows;
    const tmpRoute=selected.report.slice();
    rows=regroup(rows,screen,(next,indices)=>{
      const projected=indices.map(i=>evaluate(next[i],i,false));
      if(late()||sum(projected)<=sum(indices.map(i=>tmpRoute[i]))+1e-8)return;
      indices.forEach((i,k)=>{tmpRoute[i]=projected[k];next[i].start=tmpRoute[i].start});
      return next;
    });
    report?.(5);
    let finalRoute=rows.map((r,i)=>evaluate(r,i,true));
    // The online seed is unknown. Reassign the already validated parties to
    // parallel slots that can still depart, keeping the full original route
    // unless the independently timed, equally precise alternative wins.
    const now=planAt689??Date.now(),timed=route=>PCP.ugReset479({route},under,now);
    let window=timed(finalRoute);
    if(window?.miss&&window.count&&!late()){
      search.beforeScheduled=window.scheduled;
      const improve=(next,report)=>{
        if(late())return;
        const w=timed(report);
        if(w&&(w.scheduled>window.scheduled+1e-7||
           Math.abs(w.scheduled-window.scheduled)<=1e-7&&w.count>window.count)){
          window=w;rows=next;finalRoute=report;
        }
      };
      const base=rows,initial=finalRoute,open=window.departures.map(d=>d.today);
      const table=base.map((row,i)=>base.map((src,j)=>{
        if(i===j)return initial[i];
        if(late()||!legal(row,src.team))return null;
        if(!open[i])return {value:0};
        return evaluate({...row,team:src.team,copyNotes:[]},i,true);
      }));
      const match=assign218(table.map((line,i)=>line.map(v=>v&&(open[i]?v.value:0))));
      if(match&&!late()){
        const next=match.order.map((j,i)=>i===j?base[i]:{...base[i],team:base[j].team,copyNotes:[]});
        improve(next,match.order.map((j,i)=>i===j||open[i]?table[i][j]:evaluate(next[i],i,true)));
      }
      // A short first trip can unlock a later one in the same bay. Check
      // each legal swap with a missed departure, including its actual duration.
      for(let i=0;i<base.length&&!late();i++)if(open[i]){
        for(let j=0;j<base.length&&!late();j++)if(!open[j]&&table[i][j]&&table[j][i]){
          const next=base.slice(),report=initial.slice();
          next[i]={...base[i],team:base[j].team,copyNotes:[]};
          next[j]={...base[j],team:base[i].team,copyNotes:[]};
          report[i]=table[i][j];report[j]=evaluate(next[j],j,true);
          improve(next,report);
        }
      }
      if(unlockedStarts.length>1)for(let i=0;i<rows.length&&!late();i++){
        if(!window.departures[i].today||!rows.some((row,k)=>k>i&&row.bay===rows[i].bay&&!window.departures[k].today))continue;
        for(const start of unlockedStarts){
          if(late()||start===finalRoute[i].start)continue;
          const report=finalRoute.slice();
          report[i]=evaluate(rows[i],i,true,start);
          improve(rows,report);
        }
      }
      rows=rows.map((r,i)=>({...r,start:finalRoute[i].start}));
    }
    // No local dice in online mode. Screen on common random numbers, then
    // demand a gain on fresh exact samples and on the timed reporting batch.
    const known=rows.map((r,i)=>!r.wave&&r.b&&window?.departures[i]?.today?i:-1).filter(i=>i>=0);
    if(known.length>1&&!mix&&!soft762()&&!late()){
      const stats=stats762();
      for(const [pos,i] of known.entries())for(const j of known.slice(pos+1)){
        if(soft762()||late())break;
        const field=field762(rows,i,j);
        if(field.length<6)continue;
        stats.groups++;stats.field=Math.max(stats.field||0,field.length);
        const table=[i,j].map(k=>{
          const row=rows[k],start=finalRoute[k].start;
          const list=[];
          for(const {team,mask} of triples762(field,row.bay)){
            if(soft762()||late())break;
            const f=score(row,team,8,start,149);
            list.push({team,mask,start,value:f.value,floor:f.floor});
          }
          return list;
        });
        const leaders=[];
        for(const a of table[0])for(const b of table[1]){
          if(a.mask&b.mask)continue;
          stats.tested++;
          const entry={a,b,value:a.value+b.value,floor:a.floor+b.floor};
          leaders.push(entry);
        }
        leaders.sort((a,b)=>b.value-a.value||b.floor-a.floor);
        const prior=rows,priorRoute=finalRoute;
        const check=(k,team,start)=>scoreExact(prior[k],team,48,start,229,true).value;
        let reference;
        for(const {a,b} of leaders.slice(0,2+rounds)){
          if(soft762()||late())break;
          const next=prior.slice(),report=priorRoute.slice();
          for(const [k,v] of [[i,a],[j,b]]){
            next[k]={...prior[k],team:v.team,start:v.start,copyNotes:[]};
            report[k]=evaluate(next[k],k,true);
            next[k].start=report[k].start;
          }
          if(soft762()||late())break;
          stats.replayed++;
          const w=timed(report);
          if(!w||w.count<window.count)continue;
          if(w.scheduled<=window.scheduled+1e-7||!w.departures[i].today||!w.departures[j].today)continue;
          reference??=check(i,prior[i].team,priorRoute[i].start)+check(j,prior[j].team,priorRoute[j].start);
          const verified=check(i,a.team,report[i].start)+check(j,b.team,report[j].start);
          if(verified<=reference+1e-7||late())continue;
          rows=next;finalRoute=report;window=w;reference=verified;stats.wins++;
        }
      }
    }
    route.splice(0,route.length,...finalRoute);
    if(!window?.miss)policy(rows,(i,j,b)=>{
      const first=scoreExact({b,odds:{[b]:1}},rows[j].team,24,rows[i].start,7,false);
      const second=i===j?0:scoreExact(rows[j],rows[i].team,12,rows[j].start,5,false).mean-route[j].value;
      return {value:sum(route)-route[i].value+first.mean+second,miss:0};
    });
  }
  report?.(5);
  search.after=sum(route);
  // Relax team and timing constraints. Cumulative loot is nonnegative
  // and the local rolls form a prefix for each fixed start and sequence.
  // This is a ceiling for this scoring model, not a likely outcome.
  if(rounds===4&&!mix&&!late()&&route.length&&route.every(r=>r.team.length===3)){
    let upper=0;
    for(let i=0;i<route.length&&!late();i++){
      let ceiling=0;
      for(const start of unlockedStarts){
        const preview=fixedComplete&&(!under.plateOpen||under.plateRemaining252===0||i===0&&Number.isInteger(under.plateRemaining252))?
          PCP.ugPreview(snap,start,1000,i):null;
        ceiling=Math.max(ceiling,reward218(payout(1000,start),1000,preview));
      }
      upper+=ceiling;
    }
    if(!late()&&Number.isFinite(upper)&&upper>=search.after)search.ceiling=upper;
  }
  const plan=route.filter((row,i)=>!row.wave&&row.b&&row.team.length&&(!day226||i<day226.exec.length));
  if(fixedComplete){
    search.checkedXp689=[];
    search.checkedXpValue689={};
    for(const row of route){
      for(const p of row.fixed252?.xpWindow||[]){
        search.checkedXp689.push([p.u,p.l,p.i,p.r,!!p.s]);
      }
    }
    // Keep the complete local candidate set for conservative cache
    // invalidation. Candidates without an exact fixed-route proof are safe
    // to reuse only when their XP is unchanged from this completed search.
    for(const m of fixedSh.ugActors689.keys()){
      if(m.l<100){
        const uid=String(m.u);
        if(!search.checkedXp689.some(row=>String(row[0])===uid))
          search.checkedXp689.push([m.u,m.l,m.i,m.r,!!m.s]);
      }
    }
    search.checkedXp689.sort((a,b)=>String(a[0]).localeCompare(String(b[0])));
  }
  // Each exact fixed row carries the integer XP interval that preserves its
  // level-transition encounters. Intersect intervals when a member appears
  // in more than one departure. A missing proof intentionally rejects reuse.
  let xpWindows689;
  if(fixedComplete){
    const windows=new Map();
    for(const row of route){
      for(const p of row.fixed252?.xpWindow||[]){
        const key=String(p.u),old=windows.get(key);
        const next={u:p.u,l:p.l,i:p.i,r:p.r||0,s:!!p.s,lo:Number.isFinite(p.lo)?p.lo:0,hi:p.hi==null?Infinity:Number.isFinite(p.hi)?p.hi:-1};
        if(!old)windows.set(key,next);
        else if(old.l===next.l&&old.i===next.i&&old.r===next.r&&old.s===next.s){
          old.lo=Math.max(old.lo,next.lo);old.hi=Math.min(old.hi,next.hi);
        }else old.hi=-1;
      }
    }
    // Check only members in the selected fixed departures. Any selected
    // growth actor without a proof gets an impossible interval, forcing a
    // fresh calculation instead of silently trusting a partial receipt.
    // Only departures with a concrete fixed replay can reuse the XP proof.
    // Conditional/statistical rows may share the same day plan but have no
    // fixed route receipt, so their members must not make the whole plan stale.
    const selected=new Set(route.filter(row=>row.fixed252).flatMap(row=>row.team||[]).map(String));
    for(const uid of selected){
      const m=roster.byUid.get(String(uid));
      if(m&&m.l<100)search.checkedXpValue689[String(uid)]=Math.floor(+m.x||0);
      if(m&&m.l<100&&!windows.has(String(uid))){
        windows.set(String(uid),{u:m.u,l:m.l,i:m.i,r:m.r||0,s:!!m.s,lo:1,hi:0});
        search.checkedXp689.push([m.u,m.l,m.i,m.r,!!m.s]);
      }
    }
    xpWindows689=[...windows.values()].sort((a,b)=>String(a.u).localeCompare(String(b.u)));
  }
  const totals=Object.fromEntries(['direct','legend','mega'].map(k=>[k,route.reduce((a,r)=>a+(r[k]||0),0)]));
  return {goal,totals,search,...(gem745?{gem745}:{}),checks:trials[0].scores,...(fixedComplete?{fixedPlan252:{day226,order224,count:route.filter(r=>r.conditional252).length,value:route.reduce((n,r)=>n+(r.conditional252?.value||0),0),checks:fixedChecks,conditional:true,xpWindows689}}:{}),route,plan,total:plan.reduce((total,row)=>total+row.floor,0),income:sum(route),joint:true,over:late()};
}
// Exact dependencies avoid hash collisions. XP, battle counts and HP do not
// affect the simulated team stats; dropping them prevents unnecessary reruns.
const JOB_IN_WM=new WeakMap();
// Keep a single copy of the ordered combat roster shared by every job.
// Separate day-plan input also includes party reservations and progression.
let frame211,day211,memoChars211=0;
function dayKey211(snap,job,ver,roster){
  if(job.k!=='ugday'||job.fixed252||job.routeOnly||job.warm||
     !roster.current||typeof structuredClone!=='function'||cancelFn?.()||expired)return;
  return JSON.stringify([ver,job,J.MOBILE,C().compat,roster.stamp(),dispatchInputs646(snap,false)]);
}
function remember211(slot,key,r){
  const value=JSON.stringify(r),size=slot.length+key.length+value.length;
  if(size>1500000)return;
  if(jobMemo.has(slot)){memoChars211-=jobMemo.get(slot).size;jobMemo.delete(slot)}
  while(jobMemo.size>=144||memoChars211+size>1500000){
    const first=jobMemo.keys().next().value;
    memoChars211-=jobMemo.get(first).size;jobMemo.delete(first);
  }
  jobMemo.set(slot,{key,value,size});memoChars211+=size;
}
function snapBaseIn(snap){
  let s=JOB_IN_WM.get(snap);
  if(s===undefined){
    s=JSON.stringify([(snap.mons||[]).map(m=>[m.u,m.i,m.l,m.s,m.sb,m.r,m.c,m.w,m.taste,m.fav,m.o,m.b,m._o,!!(m.borrowed||m.lent)]),
      (snap.ugFriends||[]).map(m=>[m.u,m.i,m.l,m.s,m.r,m.bonus,m.group]),snap.dexShiny,snap.dexCaught]);
    JOB_IN_WM.set(snap,s);
  }
  return s;
}
// A new underground frame must not change which battle inputs are compared.
// Keep one exact, un-hashed roster per immutable snapshot and a small revision
// in each job key. The global job count / memory limits remain unchanged.
const bossFrames739=new WeakMap();
let lastBossFrame739,bossRevision739=0;
function bossFrameIn739(snap){
  let frame=bossFrames739.get(snap);
  if(frame===undefined){
    const sh=sharedShiny(snap),c=C();
    frame=JSON.stringify([(snap.mons||[]).map(m=>[c.bossMember739(m,sh),m.w||'box']),
      c.bossFaces739(sh),snap.under?.slots?.flatMap(s=>s?.mons||[])||[]]);
    bossFrames739.set(snap,frame);
  }
  return frame;
}
function jobInputs(job,snap,ver,roster,frameCache){return JSON.stringify([job,ver,C().compat,J.MOBILE,roster?.stamp(),job.k==='cur'?[PCP.ugDexLimit(snap.story),C().candyRules(snap),job.uids.map(u=>{const m=snap.mons.find(x=>x.u===u);return m?[m.x,!!(m.borrowed||m.lent),m.sb]:null}),job.fixed252?[snap.seed,snap.under?.seq,snap.under?.plateOpen,snap.under?.plateRemaining252,snap.travelTo,snap.story?.chapter,snap.story?.unlocked,snap.story?.badges]:null]:null,
  job.k==='bossAlt'||job.k==='boss'&&!job.splitAlt?
    (frameCache?(frameCache.busy??=[...J.busyOf(snap).keys()]):[...J.busyOf(snap).keys()]):null,
  (job.k==='boss'||job.k==='bossAlt'||job.k==='bossUps'||job.k==='bossCur'||job.k==='lv'&&job.goal&&job.goal.startsWith('boss:'))?
    bossTierKey736(job,snap,snap.elite):null,raidInput440(job,snap)])}

// P-02: 与存档无关的理论部分（分区终极队 + 10 趟出发顺序，占原 21.95s 的 81.6%）独立缓存，并支持构建期预计算 data/ug-ult.json 秒出。
function ugUltEngOn(){const Cc=C(),bs=Cc.ugBiomes();return !!(bs.length&&Cc.canEngUg&&Cc.canEngUg(bs[0],[{i:644,l:100,r:5,s:true}]))}
function ugTrainingKey736(snap){
  const u=snap.under;
  return JSON.stringify([PCP.ugOwner(snap),!!snap.client640,!!snap.client641,!!u?.rules640,
    PCP.ugRuleStamp736(snap),u?.megaReady,u?.plateOpen,u?.plateRemaining252===0])+'|';
}
function ugUltSig(mode,poolIds,modern=C().is640?.()){
  const bs=C().ugBiomes();
  return hash((modern?'daily-v5-640|':'daily-v4|')+(ugUltEngOn()?'eng|':'fast|')+mode+'|'+bs.join(',')+'|'+poolIds.join(',')+'|'+JSON.stringify(D.ug&&D.ug.rules||{}));
}
function ugUltTheory(mode,poolIds,noPrecomp,modern=C().is640?.()){
  const sig=ugUltSig(mode,poolIds,modern);
  const memoKey=mode+'|'+sig;
  let th=ugUltTheoMemo.get(memoKey);
  if(th&&!noPrecomp)return th;
  const preKey=mode+(modern?'640':'')+(ugUltEngOn()?'_eng':'');
  const preObj=D&&D.ugUlt&&(D.ugUlt[preKey]?.sig===sig?D.ugUlt[preKey]:D.ugUlt[mode]?.sig===sig?D.ugUlt[mode]:null);
  if(!noPrecomp&&preObj&&preObj.zone&&preObj.trips){
    th={sig,zone:preObj.zone,trips:preObj.trips,precomp:true};
    ugUltTheoMemo.set(memoKey,th);
    return th;
  }
  const Cc=C(),bs=Cc.ugBiomes(),SHT=J.theoSH();
  if(modern){
    const faces=J.theoMons(poolIds.filter(PCP.isGod736));
    for(const face of faces)face._o.cm=1/face._o.taste;
    SHT.god736={count:faces.length,bonus:PCP.godBonus736(faces.length),faces};
  }
  const hasCand=i=>modern&&PCP.isGod736(i)||bs.some(b=>D.ug.biomes[b].cand[i]);
  const allSpIds=Object.keys(D.species.sp).map(Number);
  // 1) 各区联合不重复终极队（直接调 ugJointPlan，跳过无用的另一模式、alts、ugJointUps、train、future）
  let tm=J.theoMons(poolIds.filter(hasCand));
  for(const m of tm)m._o.cm=1/m._o.taste;
  const ub={};
  for(const b of bs)Cc.ugPool(b,tm,SHT,9999,ub);
  tm=legendOnce(tm,m=>-(ub[m.u]??1e9));
  const snapT={mons:tm,dexShiny:allSpIds,under:{},dexCaught:[]};
  budget(12000);
  const roster=theoryRoster(tm,bs.length),jp=ugJointPlan(snapT,SHT,bs,bs.length,[],roster);
  const zone={};
  for(const p of jp.plan)zone[p.b]={ids:p.team.map(u=>+String(u).slice(1)),floor:p.floor};
  // 若有区未进联合解（极端情形），补齐
  for(const b of bs)if(!zone[b]){
    const z=ugZoneExcl(roster,SHT,jp.plan,b);
    if(!z)continue;
    zone[b]={ids:z.team.map(u=>+String(u).slice(1)),floor:z.floor};
    jp.plan.push({b,team:z.team});
  }
  // 2) 10 趟出发顺序（只算当前 mode，利用优化版 ugDayPlan）
  const tmAll=J.theoMons(poolIds.filter(hasCand));
  for(const m of tmAll)m._o.cm=1/m._o.taste;
  budget(12000);
  const eligible=legendOnce(tmAll,mon=>-(ub[mon.u]??1e9));
  const byUid=new Map(eligible.map(mon=>[mon.u,mon]));
  const trips=ugDayPlan({mons:eligible,under:{},dexShiny:poolIds},SHT,{},10,[]).map(trip=>({b:trip.b,floor:trip.floor,ids:trip.team.map(uid=>byUid.get(uid).i)}));
  const members=new Map(eligible.map(mon=>[mon.i,mon]));
  const rewardRules=modern?{rules640:true}:null;
  const value=floor=>Cc.ugLootEV(floor,1,rewardRules,true).value;
  const fastDep=Cc.ugDepthFast||Cc.ugDepth;
  const score=(biome,ids)=>{
    const team=ids.map(id=>members.get(id));
    if(!Cc.teamLegal(team,Cc.BOSSRULE.ug))return null;
    const floor=fastDep(biome,team,SHT,1,200,5);
    return floor>0?{b:biome,ids,floor}:null;
  };
  for(const trip of trips)trip.floor=fastDep(trip.b,trip.ids.map(id=>members.get(id)),SHT,1,200,5);
  for(let pass=0;pass<3;pass++){
    let changed=false;
    for(let first=0;first<trips.length;first++)for(let second=first+1;second<trips.length;second++){
      const left=trips[first],right=trips[second];
      let best=value(left.floor)+value(right.floor);
      for(let slot=0;slot<3;slot++)for(let other=0;other<3;other++){
        const one=left.ids.slice(),two=right.ids.slice();
        [one[slot],two[other]]=[two[other],one[slot]];
        const nextLeft=score(left.b,one),nextRight=score(right.b,two);
        if(!nextLeft||!nextRight)continue;
        const total=value(nextLeft.floor)+value(nextRight.floor);
        if(total>best){best=total;trips[first]=nextLeft;trips[second]=nextRight;changed=true}
      }
    }
    if(!changed)break;
  }
  for(const trip of trips)trip.floor=Cc.ugDepth(trip.b,trip.ids.map(id=>members.get(id)),SHT,1,64,5);
  trips.sort((left,right)=>value(right.floor)-value(left.floor));
  DL=0;
  th={sig,zone,trips,precomp:false};
  if(completeTraining910())ugUltTheoMemo.set(memoKey,th);
  return th;
}
function completeTraining910(){
  return !expired&&!partial176&&!cancelFn?.()&&(!deadline||Date.now()<deadline);
}
function trainingContext874(snap,sh){
  return ugTrainingKey736(snap)+shKey(sh)+'|'+sh.ugLimit+'|'+(sh.night?1:0)+'|'+Number(!!C().compat);
}
// Same shortlist, Mega swap and battle verification as the live page.
// Pass an already prepared pool so the twelve maps share their input scan.
function trainingBest874(b,mons,sh,shK,workspace){
  const c=C(),pool=c.ugPool(b,mons,sh,22,null,workspace);
  if(pool.length<3)return null;
  const key=JSON.stringify([b,shK,pool.map(trainingMember874)]);
  const cached=ugCurMemo.get(key);
  if(cached)return {team:cached.slots.map(i=>pool[i]),floor:cached.floor,pool};
  const result=c.ugBest(b,mons,sh,1,pool);
  if(result&&completeTraining910()){
    if(ugCurMemo.size>=48)ugCurMemo.delete(ugCurMemo.keys().next().value);
    ugCurMemo.set(key,{slots:result.team.map(m=>pool.indexOf(m)),floor:result.floor});
  }
  return result;
}
J.ultimateIds=(mode,ids,modern=C().is640?.())=>{
  const pool=mode==='all'?Object.keys(D.species.sp).map(Number):obtainableIds(ids).ids;
  // The legacy acquisition table ends with Steel. The current plate
  // pool also grants Fairy and completes the eighteenth distinct form.
  return modern&&D.species.sp[49317]&&pool.includes(49316)&&!pool.includes(49317)?[...pool,49317]:pool;
};
// Each exact form needs one shiny individual. Prefer rank, then level,
// since ranking up resets levels. Keep current strength estimates separate.
J.ugStudy874=(snap,mode)=>{
  if(!snap?.client640&&!snap?.under?.rules640)return null;
  const root=D?.endgame565;
  return PCP.ugStudy874(snap,mode==='all'?root?.allMega:root);
};
J.undergroundTargets=(mons,SH,snap)=>{
  const targets=new Map();
  for(const {m} of PCP.trainingIndex874(snap?.mons===mons?snap:{mons}).values()){
    if(m.s||!targets.has(m.i))targets.set(m.i,m);
  }
  return targets;
};
// Independent counterfactuals. Never add gains across different zones.
J.compareMissing=spec=>{
  const Cc=C(),result={},sh={ugLimit:spec.limit,bonus:m=>m.s?spec.bonus[m.i]||0:0};
  for(const {b,team,ids} of spec.zones){
    const run=t=>Cc.ugDepth(b,t,sh,1,96,31,[]);
    const before=run(team);
    if(!Number.isFinite(before))continue;
    const missing=[];
    for(const id of ids){
      const slot=team.findIndex(m=>m.i===id);
      const replacement={u:'new'+id,i:id,l:100,r:5,s:true,b:[]};
      let best=null;
      for(let k=0;k<3;k++){
        if(slot>=0&&slot!==k)continue;
        const trial=team.slice();trial[k]=replacement;
        if(!Cc.teamLegal(trial,Cc.BOSSRULE.ug))continue;
        const estimate=Cc.ugDepthFast(b,trial,sh,1,32,23);
        if(!best||estimate>best.estimate)best={estimate,trial,k};
      }
      if(!best)continue;
      const after=run(best.trial);
      if(Number.isFinite(after))missing.push({id,replace:team[best.k].i,before,after,delta:after-before});
    }
    result[b]={missing};
  }
  return result;
};
function ugUltimate(job,snap,ver){
  const Cc=C(),bs=Cc.ugBiomes(),SH=Cc.shinyCtx(snap),shK=trainingContext874(snap,SH);
  const loot=floor=>Cc.ugLootEV(floor,1,snap.under);
  const mode=job.mode==='all'?'all':'obtainable';
  const study=J.ugStudy874(snap,mode);
  // One answer per scope. Compare the entire battle input, never a short
  // hash. Save ticks and changes to the player's money don't affect it.
  const frame=study&&trainingFrame874(snap);
  const settings=study&&JSON.stringify([ver,shK,snap.under?.extra,study.order,study.samples,study.keys.map(b=>study.zone[b].floor)]);
  if(study&&!cancelFn?.()){
    for(const hit of trainingResults874.values())if(hit.settings===settings&&hit.frame===frame&&hit.eg.ugTripKey===study.eg.ugTripKey){
      const copy=structuredClone(hit.result);
      copy.mode=mode;
      return copy;
    }
  }
  const th=study||ugUltTheory(mode,J.ultimateIds(mode,job.ids,!!snap.client640),!!job.noPrecomp,!!snap.client640);
  const zone=th.zone,current={},steps=[];
  const availMons=(snap.mons||[]).filter(m=>PCP.trainingOwn874(m)&&m.w!=='pension'&&!m.pickType735);
  const targets=J.undergroundTargets(snap.mons||[],SH,snap);
  const workspace=new Map();
  for(const b of bs){
    if(!zone[b])continue;
    const r=trainingBest874(b,availMons,SH,shK,workspace);
    if(!r||!r.team||r.team.length<3)continue;
    const baseTeam=r.team;
    const zIds=zone[b].ids;
    const stepKey=JSON.stringify([b,shK,baseTeam.map(trainingMember874),zIds.map(id=>[id,trainingMember874(targets.get(id))])]);
    const stepHit=ugStepMemo.get(stepKey);
    if(stepHit){
      current[b]=stepHit.cur;
      for(let si=0;si<stepHit.steps.length;si++)steps.push(stepHit.steps[si]);
      continue;
    }
    let team=baseTeam.slice(),floor=Cc.ugDepth(b,team,SH,1,80,5);
    const curRec={ids:team.map(m=>m.i),uids:team.map(m=>m.u),floor},bSteps=[];
    // Include all eligible allies in the same controlled comparison.
    const fed=team.map(m=>{
      return Cc.ugFeedPlan(m)?.mon||m;
    });
    if(fed.some((m,i)=>m!==team[i]))curRec.fed=Cc.ugDepth(b,fed,SH,1,80,5);
    current[b]=curRec;
    for(const id of zIds){
      const slot=team.findIndex(member=>member.i===id);
      const target=targets.get(id);
      const own=target?.s?target:null;
      const m=own||{u:'new'+id,i:id,l:5,r:0,s:true};
      const trained={...m,_o:{rank:5,level:100}};
      let best=null;
      if(slot<0||team[slot].u!==m.u||m.l<100||m.r<5)for(let k=0;k<team.length;k++){
        if(slot>=0&&slot!==k)continue;
        const next=team.slice();next[k]=trained;
        if(!Cc.teamLegal(next,Cc.BOSSRULE.ug))continue;
        const f=Cc.ugDepth(b,next,SH,1,80,5);
        if(!best||f>best.f)best={next,f};
      }
      if(!own&&best&&best.f>floor+.01)bSteps.push({kind:'catch',id,b,before:floor,after:floor,gain:0,effort:3,ownShiny:true});
      if(best&&best.f>floor+.01){bSteps.push({kind:slot>=0&&team[slot].u===m.u?'rank':'replace',id,b,before:floor,after:best.f,gain:loot(best.f).value-loot(floor).value,effort:5,ownShiny:true});team=best.next;floor=best.f}
      const k=team.findIndex(x=>x.i===id&&x.s);if(k<0)continue;
      const feed=Cc.ugFeedPlan(team[k]);
      if(feed){
        const next=team.slice();next[k]=feed.mon;
        const f=Cc.ugDepth(b,next,SH,1,80,5),after=Math.max(floor,f);
        if(after>floor+0.01){bSteps.push({kind:'taste',label:feed.label,n:feed.n,id,b,before:floor,after,gain:loot(after).value-loot(floor).value,effort:2,ownShiny:!!team[k].s});team=next;floor=after}
      }
    }
    for(let k=0;k<team.length;k++){
      const m=team[k];if(m._o?.rank===5||m.l>=100&&m.r>=5||!m.s&&zIds.includes(m.i))continue;
      const next=team.slice();next[k]={...m,_o:{...(m._o||{}),level:100,rank:5}};
      const f=Cc.ugDepth(b,next,SH,1,80,5);
      if(f>floor+.01){bSteps.push({kind:'rank',id:m.i,b,before:floor,after:f,gain:loot(f).value-loot(floor).value,effort:5,ownShiny:!!m.s});floor=f;team=next}
    }
    if(completeTraining910()){
      if(ugStepMemo.size>=48)ugStepMemo.delete(ugStepMemo.keys().next().value);
      ugStepMemo.set(stepKey,{cur:curRec,steps:bSteps});
    }
    for(let si=0;si<bSteps.length;si++)steps.push(bSteps[si]);
  }
  const allocation=th.trips.map(p=>({b:p.b,floor:p.floor,ids:p.ids.slice(),loot:loot(p.floor)}));
  const route=allocation.map((trip,index)=>{
    const team=trip.ids.map(id=>targets.get(id));
    const baseline=team.every(m=>m?.s&&!m.pickType735&&m.w!=='pension')?Cc.ugDepth(trip.b,team,SH,1,200,5):0;
    const gain=trip.loot.value-loot(baseline).value;
    return {index,baseline,gain};
  }).sort((left,right)=>right.gain-left.gain);
  const result={mode,zone:study?Object.fromEntries(bs.map(b=>[b,{...zone[b],ids:zone[b].ids.slice()}])):zone,current,steps,allocation,route,runs:Math.min(10,8+[0,1,2,2][Math.max(0,Math.min(3,+(snap.under&&snap.under.extra)||0))]),approx:true,precomp:!!study||!!th.precomp,ugSamples:study?.samples};
  if(study&&completeTraining910()&&typeof structuredClone==='function')
    trainingResults874.set(mode,{frame,settings,eg:study.eg,result:structuredClone(result)});
  return result;
}
J.ugUltTheory=ugUltTheory;J.ugUltSig=ugUltSig;
// Worker jobs share the same immutable snapshot until a new generation.
let lastSource,lastData,lastShiny;
function sharedShiny(snap){
  if(snap!==lastSource||lastData!==D||lastShiny?.night!==snap?.bossNight){
    lastShiny=C().shinyCtx(snap);lastData=D;lastSource=snap;
  }
  return lastShiny;
}
// One native underground picker, one optional friend. Deliberately keep
// borrowed candidates out of the owned roster, route and dispatch ticket.
function compareLend440(job,snap,roster,c,sh,rule){
  const {bay,b,lend440:l}=job,start=job.start||1,goal=PCP.ugGoal(snap);
  const peak=PCP.ugPeak611(snap.under),fixedStart602=PCP.ugStart(snap);
  const autoStart888=snap.ugStart===0&&fixedStart602===0&&peak>=25;
  const unlockedStarts=autoStart888?[1,...[25,50,75,100,150].filter(s=>s<=peak)]:[start];
  const joint=l.auto472===true&&l.joint535===true,offset=job.offset252,seq=snap.under?.seq;
  // For a single editable bay the native slots are the comparison target.
  // Joint planning must retain its independent, disjoint owned fallbacks.
  const current=l.auto472===true&&!joint&&Array.isArray(l.current)&&l.current.length===3?l.current:null;
  const ownCurrent=current&&!current.some(u=>String(u).startsWith('lend440-'));
  const ids=ownCurrent?current:l.base,open=ownCurrent?-1:l.slot,locked=new Set((job.locked||[]).map(String));
  const fixed689=joint&&job.fixed252===true&&snap.localUnder689===true&&!snap.eggServer&&
    snap.under?.seqKnown252!==false&&Number.isSafeInteger(seq)&&seq>=0&&Number.isSafeInteger(offset)&&
    offset>=0&&offset<4&&Number.isSafeInteger(seq+offset)&&D.rewards?.solo&&D.rewards.version==='0.6.252';
  const turns=fixed689&&Number.isInteger(job.turns689)&&job.turns689>1&&job.turns689<=4&&offset<job.turns689&&
    Number.isSafeInteger(seq+job.turns689-1)?job.turns689:0;
  if(!Array.isArray(ids)||ids.length!==3||!Array.isArray(l.offers)||!turns&&!l.offers.length||
     !Number.isInteger(open)||open< -1||open>2)return {none:1};
  const unavailable=m=>!m||locked.has(String(m.u))||roster.reason(m.u,bay)||!c.ugSupports(b,m.i);
  if(current&&(new Set(current.map(String)).size!==3||
     current.some(u=>!String(u).startsWith('lend440-')&&unavailable(roster.byUid.get(String(u))))))
    return {none:1,unverified507:true};
  const owned=ids.map(u=>u==null?null:roster.byUid.get(String(u)));
  if(ids.some((u,i)=>u==null?open!==i:!owned[i]||roster.reason(u,bay)||locked.has(String(u)))||
     new Set(ids.map(String)).size!==3)return {none:1};
  const base=owned.every(Boolean)&&c.teamLegal(owned,rule);
  if(!base&&open<0)return ownCurrent?{none:1,unverified507:true}:{none:1};
  if(l.auto472&&!base&&(ids[open]!=null||roster.available(bay).filter(m=>!locked.has(String(m.u))).length!==2))
    return {none:1};
  // Underground uses the same resource objective for every trainer. Old
  // favorites remain useful to other modes, never to rank or filter this pool.
  const offers=l.offers.filter(m=>{
    const sp=D.species.sp[m?.i];
    return sp&&!sp.L&&sp.b<=sh.ugLimit&&/^lend440-[a-z0-9]+$/.test(m.u)&&
      [0,3,6,10,15].includes(m.bonus)&&Number.isInteger(m.l)&&m.l>=1&&m.l<=100&&
      Number.isInteger(m.r)&&m.r>=0&&m.r<=5&&[0,1].includes(m.s)&&
      (l.auto472||!m.selected||l.offers.length===1&&open>=0)&&c.ugSupports(b,m.i);
  });
  if(!offers.length&&(!turns||l.offers.length))
    return current?{none:1,unverified507:true}:{none:1};
  const legal=(m,i)=>{const team=owned.slice();team[i]=m;return c.teamLegal(team,rule)?team:null};
  // Preserve a representative of each lucrative tier and off-grid forms.
  const indices=open>=0?[open]:[0,1,2];
  const distinct=new Map(),twins=new Map();
  for(const m of offers){
    if(joint&&(locked.has(m.u)||roster.byUid.has(m.u)))continue;
    const key=JSON.stringify([m.i,m.l,m.r,m.s,m.s?c.ugShinyBonus689(m,sh):0,m.taste,m.b,joint?m.bonus:null]);
    // One full simulation can represent several identical offers. They still
    // use different cards and possibly different final lending allowances.
    if(joint){
      if(!distinct.has(key))distinct.set(key,m);
      const rep=distinct.get(key);
      if(!twins.has(rep))twins.set(rep,[]);
      twins.get(rep).push(m);
    }else if((distinct.get(key)?.bonus??-1)<m.bonus)distinct.set(key,m);
  }
  const prices=new Map(),simMemo568=l.auto472===true||autoStart888?new Map():null,payMemo568=new Map();
  let small568=false;
  sh={...sh,ugActors689:new WeakMap()};
  const fixedSh=fixed689?{...sh,ugActors689:new WeakMap(),ugXp123:c.candyRules(snap)}:null;
  const mono=new WeakMap(),known689=new Map();
  const monSig568=m=>{
    let k=mono.get(m);
    if(k===undefined){
      k=JSON.stringify([m.i,m.l,m.r,!!m.s,c.ugShinyBonus689(m,sh),m.taste,m.b,m._o,m.statMult,!!m.borrowed,!!m.lent]);
      mono.set(m,k);
    }
    return k;
  };
  const supply689=turns&&snap.under.plateOpen&&Number.isSafeInteger(snap.under.plateRemaining252)&&
    snap.under.plateRemaining252>0?snap.under.plateRemaining252:undefined;
  const expected689=(floor,st=start)=>{
    const k=autoStart888?st*1024+floor:floor;
    let ev=prices.get(k);
    if(!ev){ev=c.ugLootEV(floor,st,snap.under,true);prices.set(k,ev)}
    return ev;
  };
  const payout=(floor,samples,meta,bonus,full,st=start)=>{
    let value=0,loot=null;
    // Count every sample in its original order. Repeated finishes share
    // only the price of that exact floor and friendship tier.
    for(const f of samples){
      const key=autoStart888?(st*1024+f)*32+bonus:f*32+bonus;
      let row=payMemo568.get(key);
      if(!row){
        const ev=expected689(f,st);
        payMemo568.set(key,row={ev,value:PCP.ugLendPayout440(goal,ev,f,bonus)});
      }
      value+=row.value;
      if(full){
        const items=row.loot??=PCP.ugLendTotals689(row.ev,bonus);
        if(!loot)loot={...items};
        else for(const k in items)loot[k]+=items[k];
      }
    }
    const n=samples.length;
    if(loot)for(const k of Object.keys(loot))loot[k]/=n;
    return Number.isFinite(value)?{value:value/n,floor,...(autoStart888?{start:st}:{}),
      ...(loot?{loot,range:reachRange(samples),seconds:meta.seconds||null,...depthStats308(samples)}:{})}:null;
  };
  // Each floor has an independent local roll stream. Taking the last
  // available plate skips two rolls on later plate draws. Reprice those
  // drops without replaying the fight or changing its 96-trial reference.
  const fixedPrice689=(fixed,turn,bonus,estimate,left=supply689,st=start)=>{
    const floor=fixed.floor,key=autoStart888?((turn*256+st)*1024+floor)*32+(left??0):(turn*1001+floor)*32+(left??0);
    let row=known689.get(key);
    if(!row){
      const draw=PCP.ugPreview(snap,st,floor,turn,left);
      if(supply689&&!draw)return null;
      const ev=PCP.ugPricedLoot(draw,draw?.totals252&&Number.isFinite(draw.itemValue)?null:expected689(floor,st));
      known689.set(key,row={ev,draw,tiers:[]});
    }
    const result=row.tiers[bonus]??={value:PCP.ugLendPayout440(goal,row.ev,floor,bonus),loot:PCP.ugLendTotals689(row.ev,bonus)};
    return Number.isFinite(result.value)?{...result,floor,...(autoStart888?{start:st}:{}),seconds:fixed.seconds,estimate,
      fixed252:{...fixed,...(autoStart888?{start:st}:{}),night:!!sh.night,loot:row.draw}}:null;
  };
  // Never share results beyond this immutable picker request. Each turn
  // has a separate stream. Position-sensitive traces are never requested here.
  const fixedByTurn=fixed689?[]:null,identities=fixed689?new Map():null;
  const estimates689=turns||autoStart888&&fixed689?new WeakMap():null;
  const actorId=m=>{
    let id=identities.get(m);
    if(id===undefined){id=identities.size;identities.set(m,id)}
    return id;
  };
  // Local IDs are assigned only to shortlisted members. Pack three
  // 16-bit slots exactly, with an unbounded fallback for larger rosters.
  const seatKey=(a,b,c)=>a<65536&&b<65536&&c<65536?(a*65536+b)*65536+c:[a,b,c].join(',');
  const replay689=(team,turn,st=start)=>{
    const slot=autoStart888?turn*256+st:turn;
    const cache=fixedByTurn[slot]??=new Map();
    const ids=[actorId(team[0]),actorId(team[1]),actorId(team[2])];
    const key=seatKey(ids[0],ids[1],ids[2]),hit=cache.get(key);
    if(hit)return hit;
    const proof={};
    const result=c.ugFixed252(b,team,fixedSh,st,snap.seed,seq+turn,false,proof);
    if(!result)return null;
    cache.set(key,result);
    for(let j=1;j<6;j++)if(proof.mask&(1<<j)){
      const [a,b1,c1]=c.ugOrders689[j];
      cache.set(seatKey(ids[a],ids[b1],ids[c1]),result);
    }
    return result;
  };
  const simRun888=(team,full,st)=>{
    const n=full?96:16;
    if(simMemo568&&(!small568||turns&&full||autoStart888)){
      let a=monSig568(team[0]),d=monSig568(team[1]),v=monSig568(team[2]);
      // Statistical battles shuffle the same three compiled allies. Their
      // 96-sample comparison is shared even when we replay the six actual
      // lineups below. Never canonicalize a growing or fixed battle.
      if(!full||!sh?.ugXp123&&c.canEngUg?.(b,team)){
        if(a>d){const t=a;a=d;d=t}if(d>v){const t=d;d=v;v=t}if(a>d){const t=a;a=d;d=t}
      }
      const sk=(full?'1|':'0|')+(autoStart888?st+'|':'')+a+'|'+d+'|'+v;
      let hit=simMemo568.get(sk);
      if(!hit){
        const sArr=[],mObj=full?{}:null;
        const engine=full?c.ugDepth:c.ugDepthFast;
        const fl=engine(b,team,sh,st,n,full?7:13,sArr,mObj);
        if(!Number.isFinite(fl)||sArr.length!==n)return null;
        hit={floor:fl,samples:sArr,meta:mObj};
        simMemo568.set(sk,hit);
      }
      return hit;
    }
    const samples=[],meta=full?{}:null;
    const engine=full?c.ugDepth:c.ugDepthFast;
    const floor=engine(b,team,sh,st,n,full?7:13,samples,meta);
    if(!Number.isFinite(floor)||samples.length!==n)return null;
    return {floor,samples,meta};
  };
  const ensureEstimate888=(team,st)=>{
    let bySt=estimates689?.get(team);
    if(bySt){
      const cached=autoStart888?bySt[st]:bySt;
      if(cached)return cached;
    }
    const hit=simRun888(team,true,st);
    if(!hit)return null;
    const estimate=hit.estimate||{floor:hit.floor,range:reachRange(hit.samples),seconds:hit.meta.seconds};
    hit.estimate=estimate;
    if(estimates689){
      if(autoStart888){
        if(!bySt){bySt={};estimates689.set(team,bySt)}
        bySt[st]=estimate;
      }else estimates689.set(team,estimate);
    }
    return estimate;
  };
  const cleared888=x=>Math.max(0,x.floor-(x.start||start)+1);
  const betterStart888=(cand,best)=>{
    if(!best)return true;
    const cOk=cand.start===1||cand.floor>cand.start-1+1e-9;
    const bOk=best.start===1||best.floor>best.start-1+1e-9;
    if(cOk!==bOk)return cOk;
    if(Math.abs(cand.value-best.value)>1e-9)return cand.value>best.value;
    const cClr=cleared888(cand),bClr=cleared888(best);
    if(Math.abs(cClr-bClr)>1e-9)return cClr>bClr;
    const cLoot=cand.loot?.value||0,bLoot=best.loot?.value||0;
    if(Math.abs(cLoot-bLoot)>1e-9)return cLoot>bLoot;
    if((cand.start===start)!==(best.start===start))return cand.start===start;
    return (cand.seconds||0)<(best.seconds||0);
  };
  const scoreAt=(team,bonus,full,turn=offset,st=start)=>{
    // A fixed expedition uses the actual local plan and fight streams in the
    // proposed order. Keep the full statistical run for comparison and for
    // clients whose source of randomness cannot be established.
    if(full&&fixed689){
      const priorEstimate=estimates689?.get(team);
      const cached=autoStart888?priorEstimate?.[st]:priorEstimate;
      if(cached){
        const fixed=replay689(team,turn,st);
        return fixed&&fixedPrice689(fixed,turn,bonus,cached,supply689,st);
      }
      const estimate=ensureEstimate888(team,st);
      if(!estimate)return null;
      const fixed=replay689(team,turn,st);
      return fixed&&fixedPrice689(fixed,turn,bonus,estimate,supply689,st);
    }
    const hit=simRun888(team,full,st);
    if(!hit)return null;
    return payout(hit.floor,hit.samples,hit.meta,bonus,full,st);
  };
  const score=(team,bonus,full,turn=offset,measured=null)=>{
    if(!autoStart888)return scoreAt(team,bonus,full,turn,start);
    if(!full){
      // Probe base start and highest unlocked start; step down only on instant
      // wipes (0 floors cleared), keeping screening calls minimal.
      const probed=new Set();
      let best=null;
      const probe=st=>{
        if(probed.has(st))return null;
        probed.add(st);
        const x=scoreAt(team,bonus,false,turn,st);
        if(x&&betterStart888(x,best))best=x;
        return x;
      };
      probe(start);
      for(let idx=unlockedStarts.length-1;idx>=0;idx--){
        const st=unlockedStarts[idx];
        const x=probe(st);
        if(!x)continue;
        if(st===1||x.floor>st-1+1e-9)break;
      }
      if(start>1&&goal!=='mega'&&goal!=='depth')probe(1);
      return best;
    }
    if(fixed689){
      // Exact local replay across every unlocked start without paying 96-trial
      // statistical simulations on losing starts.
      const all=measured?[]:null;
      let best=null;
      for(const st of unlockedStarts){
        const fixed=replay689(team,turn,st);
        if(!fixed)return null;
        const x=fixedPrice689(fixed,turn,bonus,null,supply689,st);
        if(!x)return null;
        if(all)all.push(x);
        if(betterStart888(x,best))best=x;
      }
      if(!best)return null;
      const estimate=ensureEstimate888(team,best.start);
      if(!estimate)return null;
      const win={...best,estimate};
      if(all){
        const idx=all.indexOf(best);
        if(idx>=0)all[idx]=win;
        measured.set(team,all);
      }
      return win;
    }
    // Statistical full replay: screen all unlocked starts cheaply, then run
    // full 96-trial simulations only on the top 2 (+ highest start for mega).
    const fastRows=[];
    for(const st of unlockedStarts){
      const x=scoreAt(team,bonus,false,turn,st);
      if(x)fastRows.push(x);
    }
    if(!fastRows.length)return null;
    fastRows.sort((a,d)=>betterStart888(a,d)?-1:betterStart888(d,a)?1:0);
    const cands=[fastRows[0].start];
    if(fastRows.length>1)cands.push(fastRows[1].start);
    const topSt=unlockedStarts[unlockedStarts.length-1];
    if(goal==='mega'&&!cands.includes(topSt))cands.push(topSt);
    let best=null;
    for(const st of cands){
      const x=scoreAt(team,bonus,true,turn,st);
      if(!x)return null;
      if(betterStart888(x,best))best=x;
    }
    return best;
  };
  if(l.auto472===true&&owned.some(m=>m&&!c.ugSupports(b,m.i)))return {none:1};
  const before=base?scoreAt(owned,0,true,offset,start):null;
  if(base&&!before)return {none:1};
  // A selected card disappears from the grid and is appended after its
  // siblings. Keep this ordering change out of the search and replay the
  // complete current team even when it fell outside the screening shortlist.
  let prior=null;
  if(l.auto472&&l.current?.length===3&&l.current.some(u=>String(u).startsWith('lend440-'))){
    const old=offers.find(m=>m.selected&&l.current.includes(m.u));
    const team=l.current.map(u=>old&&u===old.u?old:roster.byUid.get(String(u)));
    if(!old||team.some(m=>m!==old&&unavailable(m))||
       !c.teamLegal(team,rule))return {none:1,unverified507:true};
    const x=score(team,old.bonus,true);
    if(!x||late())return {none:1,unverified507:true};
    prior={team,m:old,x};
  }
  if(l.auto472===true&&base){
    // Automatic advice requires a complete, legal owned fallback. Never put
    // a borrowed UID in the top-level dispatch team.
    const pool=roster.available(bay).filter(m=>!locked.has(String(m.u))&&c.ugSupports(b,m.i));
    if(!owned.every(m=>pool.includes(m)))return {none:1};
    let friends=[...distinct.values()].filter(m=>Number.isInteger(m.i)&&
      !roster.byUid.has(m.u)&&!locked.has(m.u)).sort((a,b)=>a.i-b.i||a.u.localeCompare(b.u));
    if(!friends.length&&!turns)return {none:1};
    // Large friend lists (e.g. 70-120 cards) previously exceeded the 3500-call
    // worker budget. Screen down to the biome-strongest 24 distinct offers plus
    // any currently selected loan so large rosters finish quickly and deterministically.
    if(friends.length>24){
      // Sort highest friendship bonus first so c.ugPool's per-species top-2
      // slots never drop a 15% card behind identical 0%/3% copies.
      const byBonus=friends.slice().sort((a,d)=>d.bonus-a.bonus||a.i-d.i||a.u.localeCompare(d.u));
      const biomeCost={};
      const picked=new Set(c.ugPool(b,byBonus,sh,14,biomeCost));
      for(const m of byBonus)if(m.selected)picked.add(m);
      // Reserve biome-strong slots for 15%-bonus friends so friendship-boosted
      // rewards are never crowded out by 0%-bonus cards.
      const bonus15=byBonus.filter(m=>m.bonus>=15);
      if(bonus15.length){
        for(const m of c.ugPool(b,bonus15,sh,6))picked.add(m);
      }
      // Keep on-grid (biome cost) and off-grid (reserve rank) scales separate.
      const onGrid=[],offGrid=[];
      for(const m of byBonus){
        const cost=biomeCost[m.u];
        if(Number.isFinite(cost)&&cost>0)onGrid.push({m,v:cost/(1+(m.bonus||0)/100)});
        else offGrid.push({m,v:c.ugReserveRank(m,sh)*(1+(m.bonus||0)/100)});
      }
      onGrid.sort((a,d)=>a.v-d.v||d.m.bonus-a.m.bonus||a.m.u.localeCompare(d.m.u));
      offGrid.sort((a,d)=>d.v-a.v||d.m.bonus-a.m.bonus||a.m.u.localeCompare(d.m.u));
      const byBiome=[...onGrid.map(x=>x.m),...offGrid.map(x=>x.m)];
      // Guarantee legal cross-team substitute donors for every owned slot
      // (e.g. non-Mega friends when owned already holds a Mega).
      for(const i of indices){
        let legalCount=0;
        for(const m of picked)if(legal(m,i)&&++legalCount>=2)break;
        if(legalCount<2){
          for(const m of byBiome){
            if(picked.has(m)||!legal(m,i))continue;
            picked.add(m);
            if(++legalCount>=2)break;
          }
        }
      }
      for(const {m} of offGrid.slice(0,2)){
        if(picked.size>=24)break;
        picked.add(m);
      }
      for(const m of byBiome){
        if(picked.size>=24)break;
        picked.add(m);
      }
      friends=friends.filter(m=>picked.has(m));
    }
    const seen=new Set(),own=[],lent=[],perFriend=new Map();
    const order=(a,b)=>b.x.value-a.x.value||
      (autoStart888?cleared888(b.x)-cleared888(a.x):b.x.floor-a.x.floor)||
      (b.x.loot?.value||0)-(a.x.loot?.value||0)||(a.x.seconds||0)-(b.x.seconds||0);
    const small=small568=pool.length<=5&&friends.length<=2;
    const consider=(team,m=null)=>{
      if(late()||!c.teamLegal(team,rule))return;
      const key=small?JSON.stringify(team.map(v=>v.u)):team.map(v=>String(v.u)).sort().join('|');
      if(seen.has(key))return;
      seen.add(key);
      const x=score(team,m?.bonus||0,false);
      if(!x)return;
      const rows=m?lent:own,row={team,m,x};
      if(m&&joint&&(!perFriend.has(m)||order(row,perFriend.get(m))<0))perFriend.set(m,row);
      rows.push(row);
      if(rows.length>24){rows.sort(order);rows.length=12}
    };
    const pair=(a,d,m)=>{
      if(small){
        for(const [x,y] of [[a,d],[d,a]])for(const i of indices){
          const t=[x,y];t.splice(i,0,m);consider(t,m);
        }
      }else{
        // Fast screening is slot-order invariant; place the borrowed mon in slot 2
        // (when slot isn't forced) so native pickers drag both owned mons on #evt-pc
        // first and switch to #evt-lend only once at the end.
        const t=[a,d];t.splice(open>=0?open:2,0,m);consider(t,m);
      }
    };
    // Screen by biome and include strong reserves outside the grid before
    // replaying swaps. Keep the verified owned team in every search.
    let eligible=pool,pool24=null;
    if(pool.length>36){
      pool24=c.ugPool(b,pool,sh,24);
      const short=new Set([...owned,...pool24]);
      const reserves=[];
      for(const m of pool)if(!short.has(m)){
        const score=c.ugReserveRank(m,sh);
        if(reserves.length===8&&score<=reserves[7].score)continue;
        let i=reserves.length;
        while(i&&reserves[i-1].score<score)i--;
        reserves.splice(i,0,{m,score});if(reserves.length>8)reserves.pop();
      }
      for(const {m} of reserves)short.add(m);
      eligible=[...short];
    }
    const anchors=small?pool:[...new Set([...owned,...(pool24?pool24.slice(0,3):c.ugPool(b,eligible,sh,3))])];
    if(small){
      for(const a of anchors)for(const d of anchors){
        if(late())return {none:1};
        if(a===d)continue;
        for(const v of anchors)if(v!==a&&v!==d)consider([a,d,v]);
      }
    }else{
      for(let i=0;i<anchors.length;i++)for(let j=i+1;j<anchors.length;j++){
        if(late())return {none:1};
        for(let k=j+1;k<anchors.length;k++)consider([anchors[i],anchors[j],anchors[k]]);
      }
    }
    // Screen each offer against legal owned pairs, including reserves when
    // the leading species conflicts with the friend.
    const ranked=[...new Set([...(own.sort(order)[0]?.team||owned),...anchors,...eligible])];
    for(const m of friends){
      let count=0;
      const limit=small?Infinity:friends.length>4?4:15;
      if(!small){
        // Always test direct single-slot swaps of the owned trio first so
        // freeing owned[0] (cross-team substitute donor) is never skipped.
        for(const i of indices){
          if(late())return {none:1};
          const a=owned[i===0?1:0],d=owned[i===2?1:2];
          if(c.canAdd([m],a,rule)&&c.canAdd([m,a],d,rule)){
            const beforeSeen=seen.size;
            pair(a,d,m);
            if(seen.size>beforeSeen)count++;
          }
        }
      }
      outer:for(let i=0;i<ranked.length;i++){
        if(count>=limit)break;
        if(late())return {none:1};
        const a=ranked[i];if(!c.canAdd([m],a,rule))continue;
        for(let j=i+1;j<ranked.length;j++){
          const d=ranked[j];if(!c.canAdd([m,a],d,rule))continue;
          if(late())return {none:1};
          const beforeSeen=seen.size;
          pair(a,d,m);
          if(seen.size>beforeSeen&&++count>=limit)break outer;
        }
      }
    }
    // Rebuild owned positions from the screened pool for own #1 and top-3 distinct friends.
    if(!small){
      const rebuildSeeds=[];
      const topOwn=own.sort(order)[0];
      if(topOwn)rebuildSeeds.push(topOwn);
      const seenF=new Set();
      for(const row of lent.sort(order)){
        if(seenF.has(row.m))continue;
        seenF.add(row.m);rebuildSeeds.push(row);
        if(seenF.size>=3)break;
      }
      const rebuildPool=eligible.length>14?[...new Set([...owned,...eligible.slice(0,14)])]:eligible;
      for(const seed0 of rebuildSeeds){
        let cur=seed0;
        for(let i=0;i<3;i++){
          if(cur.team[i]===cur.m)continue;
          for(const v of rebuildPool){
            if(late())return {none:1};
            if(v===cur.team[0]||v===cur.team[1]||v===cur.team[2])continue;
            const t=cur.team.slice();t[i]=v;consider(t,cur.m);
          }
          const rows=cur.m?lent:own;
          let next=null;
          for(const r of rows)if(r.m===cur.m&&(!next||order(r,next)<0))next=r;
          if(next)cur=next;
        }
      }
    }
    const ownSorted=own.sort(order);
    const ownedKey=owned.map(v=>String(v.u)).sort().join('|');
    const ownedFastRow=small?ownSorted.find(r=>r.team.every((m,i)=>m===owned[i])):
      ownSorted.find(r=>r.team.map(v=>String(v.u)).sort().join('|')===ownedKey);
    const batch689=joint&&Array.isArray(l.rebalance689);
    // Another bay can take the best reserve. In a batch, screen against
    // the original lineup so a useful loan survives that conflict.
    const ownFastFloor=batch689?(ownedFastRow?.x?.value||0):
      Math.max(ownedFastRow?.x?.value||0,ownSorted[0]?.x?.value||0);
    let finals;
    const lentSorted=lent.sort(order);
    if(joint){
      finals=[];
      const included=new Set(),seenKey=new Set();
      for(const alt of [...perFriend.values()].sort(order)){
        if(included.size>=5)break;
        if(finals.length>=2&&ownFastFloor>0&&alt.x.value<ownFastFloor*0.90)break;
        finals.push(alt);included.add(alt.m);seenKey.add(alt.team.map(v=>String(v.u)).sort().join('|'));
      }
      if(finals.length<5)for(const row of lentSorted){
        if(finals.length>=5)break;
        if(finals.length>=2&&ownFastFloor>0&&row.x.value<ownFastFloor*0.90)break;
        const k=row.team.map(v=>String(v.u)).sort().join('|');
        if(!seenKey.has(k)){finals.push(row);seenKey.add(k)}
      }
      // In multi-bay batches (non-small rosters), ensure each owned member has at
      // least one donor loan candidate in finalists so cross-team transfers
      // cannot be starved when limit=4/perFriend cuts off a slot.
      if(!small&&batch689&&l.rebalance689.length){
        for(const u of owned){
          if(finals.some(r=>!r.team.includes(u)))continue;
          const donor=lentSorted.find(r=>!r.team.includes(u));
          if(donor){
            const k=donor.team.map(v=>String(v.u)).sort().join('|');
            if(!seenKey.has(k)){finals.push(donor);seenKey.add(k)}
          }
        }
      }
    }else{
      finals=lentSorted.slice(0,3);
    }
    const upgrades=ownSorted.filter(r=>!ownedFastRow||order(r,ownedFastRow)<0);
    const ownTop=upgrades.slice(0,2);
    // In the small search, two orders of the same members can occupy both
    // places. Keep both measurements and one distinct fallback for the batch.
    if(batch689&&small&&ownTop.length===2){
      const other=r=>r.team.some(m=>!ownTop[0].team.includes(m));
      if(!other(ownTop[1])){
        const alternate=upgrades.find(other);
        if(alternate)ownTop.push(alternate);
      }
    }
    const finalists=[...ownTop,...finals];
    const orders689=c.ugOrders689;
    if(fixed689){
      const tested=new Set();
      // Order affects the deterministic shuffle. Recheck all six orders for
      // shortlisted trios and for the original owned trio, never the full box.
      for(const {team,m} of [...finalists,{team:owned,m:null}]){
        const key=JSON.stringify(team.map(v=>v.u).sort());
        if(tested.has(key))continue;
        tested.add(key);
        for(const [a,d,v] of orders689){
          if(!a&&d===1&&!team.every((x,i)=>x===owned[i]))continue;
          finalists.push({team:[team[a],team[d],team[v]],m});
        }
      }
    }
    const screen=[];
    if(batch689){
      const reserves=(l.rebalance689||[]).slice(0,9).map(u=>roster.byUid.get(String(u)))
        .filter(m=>m&&locked.has(String(m.u))&&!roster.reason(m.u,bay)&&c.ugSupports(b,m.i));
      for(const m of reserves){
        let best;
        for(let i=0;i<3;i++){
          const team=owned.slice();team[i]=m;
          if(!c.teamLegal(team,rule))continue;
          const x=score(team,0,false);
          if(x&&(!best||order({x},best)<0))best={team,x};
        }
        if(best)screen.push(best);
      }
    }
    // The release of a card by another bay changes our available trios.
    // Keep the same three shortlisted replacements. In a known local stream,
    // check every seating, with the original placement winning exact ties.
    const reserves689=screen.sort(order).slice(0,3).map(({team})=>fixed689?
      orders689.map(([a,b,c])=>[team[a],team[b],team[c]]):[team]);
    // Screen only once. The 96-trial baseline is shared, while actual
    // battles and item draws use this departure's own stream.
    const forTurn=(turn,before,prior,measure=(team,bonus)=>score(team,bonus,true,turn))=>{
      let baseline=before,baseTeam=ids,winner=prior;
      // A spare from the box can be the best replacement in several bays.
      // Keep the best measured ordering for each distinct owned trio.
      const ownedSets=batch689?new Map():null;
      const replayed=prior?[prior]:[];
      if(autoStart888){
        const ownAlt=measure(owned,0);
        if(!ownAlt||late())return {none:1};
        if(ownAlt.start!==before.start){
          if(ownedSets&&ownAlt.value>=before.value&&order({x:ownAlt},{x:before})<0){
            ownedSets.set(JSON.stringify(owned.map(v=>String(v.u)).sort()),{team:owned,x:ownAlt});
          }
          if(ownAlt.value>baseline.value||turns&&ownAlt.value===baseline.value&&order({x:ownAlt},{x:baseline})<0){
            baseline=ownAlt;baseTeam=ids;
          }
        }
      }
      for(const row of finalists){
        if(late())return {none:1};
        const {team,m}=row;
        if(!m&&team.every((v,i)=>v===owned[i])||prior&&team.every((v,i)=>v===prior.team[i]))continue;
        const x=measure(team,m?.bonus||0);
        if(!x||late())return {none:1};
        if(!m){
          if(ownedSets&&x.value>=before.value&&order({x},{x:before})<0){
            const key=JSON.stringify(team.map(v=>String(v.u)).sort());
            const old=ownedSets.get(key);
            if(!old||order({x},old)<0)ownedSets.set(key,{team,x});
          }
          if(x.value>baseline.value||turns&&x.value===baseline.value&&order({x},{x:baseline})<0){baseline=x;baseTeam=team.map(v=>v.u)}
        }else{
          const scored={team,m,x};
          if(!winner||order(scored,winner)<0)winner=scored;
          if(joint)replayed.push(scored);
        }
      }
      // Keep the original fallback and measured owned improvements in the
      // joint choice. A better owned trio must not disappear merely because it
      // was used to reject a loan. Other bays may free an unassigned member.
      const owned689=[];
      const baseChanged=baseTeam!==ids||autoStart888&&baseline.start!==before.start;
      if(ownedSets){
        if(baseChanged)owned689.push({team:baseTeam,...(baseline.start!=null?{start:baseline.start}:{}),planned:before,after:baseline});
        for(const arrangements of reserves689){
          let best;
          for(const team of arrangements){
            if(late())return {none:1,budgetLimited:true};
            const x=measure(team,0);
            if(!x&&turns)return {none:1,budgetLimited:true};
            if(x&&(!best||order({x},best)<0))best={team,x};
          }
          if(best&&order(best,{x:before})<0&&best.x.value>=before.value)
            owned689.push({team:best.team.map(m=>m.u),...(best.x.start!=null?{start:best.x.start}:{}),planned:before,after:best.x});
        }
      }
      // Keep the previous options first, staying within 21 choices including the original.
      const finish=out=>{
        if(ownedSets?.size){
          const limit=20-(out.alternatives535?.length||0);
          for(const {team,x} of [...ownedSets.values()].sort(order)){
            if(owned689.length>=limit)break;
            if(!owned689.some(r=>r.after===x))owned689.push({team:team.map(v=>v.u),...(x.start!=null?{start:x.start}:{}),planned:before,after:x});
          }
        }
        if(owned689.length)out.owned689=owned689;
        return out;
      };
      if(late())return {none:1,budgetLimited:true};
      // A saved loan is a candidate, never a reason to spend another use.
      const improves=(x,base)=>x.value>base.value+1e-9;
      const direct=winner&&improves(winner.x,baseline);
      const describe=(row,offer=row.m,original=false)=>{
        const {team,m,x}=row,slot=team.indexOf(m),base=original?ids:baseTeam;
        return {team:team.map(v=>v===m?offer.u:v.u),baseTeam:base,before:original?before:baseline,planned:before,checked:offers.length,
          ...(row===prior&&offer===m?{retained:true}:{}),...(x.start!=null?{start:x.start}:{}),
          after:x,slot,out:base[slot],offer:offer.u,
          bonus:offer.bonus,dex689:Math.round(c.ugShinyBonus689(offer,sh)*100),selected:offer.selected,better:true};
      };
      const out=direct?{bay,b,start,goal,borrow440:describe(winner)}:
        {none:1,compared514:{before:baseline,planned:before,after:winner?.x,checked:offers.length}};
      if(!joint&&current){
        // A tie never changes a complete lineup. Report the measured own
        // winner as well, so the UI cannot fall back to a stale suggestion.
        const best=direct?winner.x:baseline;
        const keep=prior&&!improves(best,prior.x);
        out.chosen535=keep?current:direct?out.borrow440.team:baseTeam;
        out.chosenStart=(keep?prior.x:best).start??start;
        if(keep&&direct)out.borrow440=describe(prior);
      }
      if(joint&&(direct||batch689&&baseChanged)){
        // A stronger owned replacement may be taken by another bay. Compare
        // every fallback with the original trio on that same departure.
        const expanded=[],seenGuests=new Set(),extra=[],trios=new Set();
        for(const row of replayed.sort(order)){
          const {x,m}=row,fallback=!improves(x,baseline);
          if(fallback&&(!batch689||!improves(x,before)))continue;
          for(const alt of row===prior?[m]:twins.get(m)||[m]){
            // For a given turn and the exact same three cards, a weaker
            // ordering cannot unlock any other team. Keep the held lineup too.
            if((turns||batch689)&&row!==prior){
              const key=JSON.stringify(row.team.map(v=>v===m?alt.u:String(v.u)).sort());
              if(trios.has(key))continue;
              trios.add(key);
            }
            if(seenGuests.has(alt.u)){if(extra.length<16)extra.push(describe(row,alt,fallback));continue}
            seenGuests.add(alt.u);expanded.push(describe(row,alt,fallback));
            if(expanded.length>=16)break;
          }
          if(expanded.length>=16)break;
        }
        if(prior&&direct&&improves(prior.x,baseline)&&!expanded.some(x=>x.retained))expanded.unshift(describe(prior));
        if(expanded.length)out.alternatives535=expanded.concat(extra).slice(0,16);
      }
      finish(out);
      // A weaker loan cannot win a single bay. It can still free an
      // original member for a better team elsewhere in this batch. Fill
      // only unused shortlist seats, without any new fight.
      if(batch689&&!prior&&l.rebalance689.length&&replayed.length){
        const n=out.alternatives535?.length||(out.borrow440?1:0);
        const room=Math.min(16,20-owned689.length)-n;
        if(room>0){
          const pairs=[],seen=new Set();
          if(!out.alternatives535)replayed.sort(order);
          for(const row of replayed){
            if(row.m.selected||improves(row.x,before))continue;
            const own=row.team.filter(m=>m!==row.m).map(m=>String(m.u)).sort();
            for(const alt of twins.get(row.m)||[row.m]){
              if(alt.selected)continue;
              const key=JSON.stringify([alt.u,...own]);
              if(seen.has(key))continue;
              seen.add(key);
              pairs.push({...describe(row,alt,true),better:false,transfer689:true});
              if(pairs.length===room)break;
            }
            if(pairs.length===room)break;
          }
          if(pairs.length)out.transfers689=pairs;
        }
      }
      return out;
    };
    // Include losing alternatives: levelling up during a replay can change
    // which one wins. The replay memo only contains shortlisted actors.
    const withActors=result=>fixed689?{...result,actors82:[...identities.keys()]
      .filter(m=>!m.borrowed&&m.l<100).map(m=>String(m.u))}:result;
    if(!turns)return withActors(forTurn(offset,before,prior));
    const departures689=[];
    for(let turn=0;turn<turns;turn++){
      if(late())return {none:1,budgetLimited:true};
      const original=turn===offset?before:scoreAt(owned,0,true,turn,start);
      const measured=turn&&supply689?new Map():null;
      const held=turn===offset||!prior?prior:{...prior,x:score(prior.team,prior.m.bonus,true,turn,measured)};
      if(!original||held&&!held.x)return {none:1,budgetLimited:true};
      const result=forTurn(turn,original,held,measured?(team,bonus)=>{
        const x=score(team,bonus,true,turn,measured);
        if(x&&!autoStart888)measured.set(team,x);
        return x;
      }:undefined);
      if(late()||!result.borrow440&&!result.compared514)return {none:1,budgetLimited:true};
      if(measured){
        // At or above the largest observed claim every draw is identical.
        // Only smaller balances can change the ranking.
        let max=original.fixed252.loot.plateRolls;
        if(held)max=Math.max(max,held.x.fixed252.loot.plateRolls);
        for(const v of measured.values()){
          if(Array.isArray(v))for(const x of v)max=Math.max(max,x.fixed252.loot.plateRolls);
          else max=Math.max(max,v.fixed252.loot.plateRolls);
        }
        const variants=[];
        for(let left=0;left<max;left++){
          if(late())return {none:1,budgetLimited:true};
          const priceOne=(x,bonus)=>x.fixed252.loot.plateRolls<=left?x:
            fixedPrice689(x.fixed252,turn,bonus,x.estimate,left,x.start??start);
          const priceTeam=(team,bonus)=>{
            const entry=measured.get(team);
            if(!Array.isArray(entry))return priceOne(entry,bonus);
            let best=null;
            for(const x of entry){
              const r=priceOne(x,bonus);
              if(!r)return null;
              if(betterStart888(r,best))best=r;
            }
            if(!best)return null;
            if(!best.estimate){
              const est=ensureEstimate888(team,best.start);
              if(!est)return null;
              best={...best,estimate:est};
            }
            return best;
          };
          const ref=priceOne(original,0),priorRow=held&&{...held,x:autoStart888?priceTeam(held.team,held.m.bonus):priceOne(held.x,held.m.bonus)};
          if(!ref||priorRow&&!priorRow.x)return {none:1,budgetLimited:true};
          const row=forTurn(turn,ref,priorRow,priceTeam);
          if(late()||!row.borrow440&&!row.compared514)return {none:1,budgetLimited:true};
          variants.push(row);
        }
        result.plates689=variants;
      }
      departures689.push(result);
    }
    return withActors({...departures689[offset],departures689,...(supply689?{supply689}:{})});
  }
  const list=[...distinct.values()].filter(m=>indices.some(i=>legal(m,i)));
  // The live borrow tab may contain hundreds of cards. A reserve score
  // alone does not establish the marginal value of the actual swap.
  const trials=[];
  for(const m of list)for(const i of indices){
    const team=legal(m,i);if(!team)continue;
    if(late())return {none:1};
    const fast=list.length<=2?{}:score(team,m.bonus,false);
    if(fast)trials.push({m,i,team,fast});
  }
  trials.sort((a,b)=>b.fast.value-a.fast.value||(autoStart888?cleared888(b.fast)-cleared888(a.fast):b.fast.floor-a.fast.floor));
  const ownRef=autoStart888&&base?score(owned,0,true,offset):before;
  const baseline=ownRef&&before&&betterStart888(ownRef,before)?ownRef:before;
  let best=null;
  const finalists=trials.slice(0,6);
  for(const {m,i,team} of finalists){
    if(late())return {none:1};
    const after=prior&&team.every((v,j)=>v===prior.team[j])?prior.x:score(team,m.bonus,true);if(!after)continue;
    const row={before:baseline,...(before?{planned:before}:{}),after,slot:i,out:ids[i],offer:m.u,bonus:m.bonus,selected:m.selected,
      ...(after.start!=null?{start:after.start}:{}),
      ...(l.auto472?{team:team.map(v=>v.u)}:{}),
      better:!baseline||after.value>baseline.value+1e-9};
    const beats=other=>!other||after.value>other.after.value||after.value===other.after.value&&
      (autoStart888?cleared888(after)>cleared888(other.after):after.floor>other.after.floor);
    if(beats(best))best=row;
  }
  if(prior&&(!best||best.after.value<=prior.x.value+1e-9)){
    const slot=prior.team.indexOf(prior.m);
    best={team:l.current,before:baseline,...(before?{planned:before}:{}),after:prior.x,slot,out:ids[slot],offer:prior.m.u,bonus:prior.m.bonus,selected:true,retained:true,
      ...(prior.x.start!=null?{start:prior.x.start}:{}),better:true};
  }
  if(best&&baseline)best.better=best.after.value>baseline.value+1e-9;
  return best?{bay,b,start,goal,borrow440:best}:{none:1};
}
// An opened bay can be planned independently of the optional full-day route.
// Restrict by the actual bay, not the first matching biome (two bays may match).
function picker161(job,snap,roster){
  const c=C(),b=job.b,bay=job.bay,sh=c.shinyCtx(snap),rule=c.BOSSRULE.ug;
  if(!Number.isInteger(bay)||!roster.canPick(b,bay)||!c.ugBiomes().includes(b)||!sh.ugLimit)return {none:1};
  const start=job.start||1;
  if(![1,25,50,75,100,150].includes(start)||start>1&&PCP.ugPeak611(snap.under)<start)return {none:1};
  const locked=new Set((job.locked||[]).map(String));
  if(job.lend440)return compareLend440(job,snap,roster,c,sh,rule);
  const list=roster.available(bay).filter(m=>!locked.has(String(m.u))&&c.ugSupports(b,m.i));
  const goal=PCP.ugGoal(snap),budgetPool=c.ugPool(b,list,sh,32);
  const seed=[];
  const fill=pool=>{
    for(const m of pool){
      if(seed.length===3)break;
      if(!seed.includes(m)&&c.canAdd(seed,m,rule))seed.push(m);
    }
  };
  fill(budgetPool);
  // A small box or a new form may have no entries in the precomputed grid.
  if(seed.length<3){
    const reserves=list.map(m=>[m,c.ugReserveRank(m,sh)]).filter(x=>x[1]>0).sort((a,b)=>b[1]-a[1]);
    fill(reserves.map(x=>x[0]));
  }
  if(seed.length!==3||!c.teamLegal(seed,rule))return {none:1};
  const scores=new Map(),prices=new Map();
  const evaluate=(team,final=false)=>{
    const ids=team.map(m=>m.u),key=JSON.stringify([final,ids]);
    if(scores.has(key))return scores.get(key);
    const samples=[],depth=final?c.ugDepth:c.ugDepthFast;
    const floor=depth(b,team,sh,start,final?128:32,final?7:13,samples);
    if(!samples.length||!Number.isFinite(floor))return null;
    let value=0;
    if(goal==='depth')value=floor*samples.length;
    else for(const level of samples){
      if(!prices.has(level)){
        const e=c.ugLootEV(level,start,snap.under);
        prices.set(level,PCP.ugPayout161(goal,e,level));
      }
      value+=prices.get(level);
    }
    const row={team:ids,goal,value:value/samples.length,floor,start,bay,b,solo161:true};
    if(final)Object.assign(row,{range:reachRange(samples)},depthStats308(samples));
    scores.set(key,row);
    return row;
  };
  const better=(a,b)=>a&&(!b||a.value>b.value+1e-12||Math.abs(a.value-b.value)<=1e-12&&a.floor>b.floor);
  const finalists=[seed];let team=seed,best=evaluate(seed);
  for(let pass=0;pass<2&&!late();pass++){
    let moved=false;
    for(let i=0;i<3&&!late();i++){
      let next=team;
      for(const mon of budgetPool.slice(0,20)){
        if(late()||team.includes(mon))continue;
        const trial=team.slice();trial[i]=mon;
        if(!c.teamLegal(trial,rule))continue;
        const x=evaluate(trial);
        if(better(x,best)){next=trial;best=x}
      }
      if(next!==team){finalists.push(team=next);moved=true}
    }
    if(!moved)break;
  }
  let winner=null;
  for(const candidate of finalists){
    const row=evaluate(candidate,true);
    if(better(row,winner))winner=row;
  }
  // Extend single-substitution polish across ALL goal modes (not just depth),
  // omitting redundant 5-permutation orderings that cannot change ugDepthFast.
  if(winner&&!late()){
    const byId=new Map(list.map(m=>[m.u,m]));
    const base=winner.team.map(u=>byId.get(u)),extra=new Map();
    const consider=t=>{
      if(late()||!c.teamLegal(t,rule))return;
      const key=t.map(m=>String(m.u)).sort().join('|');
      if(scores.has(JSON.stringify([true,t.map(m=>m.u)]))||extra.has(key))return;
      const x=evaluate(t);
      if(better(x,best))extra.set(key,{t,x});
    };
    for(const m of budgetPool.slice(20))if(!base.includes(m))for(let i=0;i<3;i++){
      const t=base.slice();t[i]=m;consider(t);
    }
    for(const {t} of [...extra.values()].sort((a,b)=>b.x.value-a.x.value||b.x.floor-a.x.floor).slice(0,2)){
      if(late())break;
      const row=evaluate(t,true);
      if(better(row,winner))winner=row;
    }
  }
  return winner||{none:1};
}

const run0=(job,snap,ver,roster)=>{const Cc=C();J._ver=ver;if(job.k==='theo')return theoRun(job,ver);if(job.k==='ugult')return ugUltimate(job,snap,ver);
  if(job.k==='story'){
    const SH=Cc.shinyCtx(snap),stop=Symbol('story stopped');
    const checkpoint=()=>{
      if(cancelFn?.())throw stop;
      if(deadline&&Date.now()>=deadline){expired=true;throw stop}
    };
    try{
      return Cc.storyPlan?Cc.storyPlan(snap,job.target,SH,{version:ver,checkpoint,solo:!!job.solo,
        n:job.n||1000,gate:job.gate||0.8,...(job.autoSwitch!=null?{autoSwitch:!!job.autoSwitch}:{})}):{err:'nostory'};
    }catch(e){
      if(e!==stop)throw e;
      return {err:expired?'主线复核已到时间，可重试':'主线模拟已取消',cancelled:!expired};
    }
  }
  // P-06: 拆出 bossAlt（只算排除忙碌成员的替补队）与 bossUps（P-05 展开首领卡才算升级建议）
  if(job.k==='bossAlt'){
    const s2=available671(job,snap);
    const a=run0({k:'boss',bid:job.bid,size:job.size,rule:job.rule,elite:job.elite,mode575:job.mode575,noUps:1,_a:1},s2,ver);
    return a&&a.team?{team:a.team,win:a.win,dealt:a.dealt,trial:a.trial,...(a.tempo647?{tempo647:a.tempo647}:{}),ups:[],quick:!!a.quick}:{none:1};
  }
  if(job.k==='bossUps'){
    const SH=sharedShiny(snap);
    const baseRes=run0({k:'boss',bid:job.bid,size:job.size,rule:job.rule,elite:job.elite,mode575:job.mode575,noUps:1,_a:1},snap,ver);
    if(!baseRes||!Array.isArray(baseRes.team)||!baseRes.team.length)return {ups:[]};
    if(baseRes.win>0.995)return {ups:[]};
    const byU=new Map((snap.mons||[]).map(m=>[String(m.u),m]));
    const team=baseRes.team.map(u=>byU.get(String(u))).filter(Boolean);
    const cand=(baseRes.cand||[]).map(u=>byU.get(String(u))).filter(Boolean);
    const pool=pool671(job,snap);
    let ups=[];try{ups=Cc.bossUps(job.bid,{team,win:baseRes.win,dealt:baseRes.dealt,cand},pool,SH,job.rule||{},160)}catch(e){ups=[]}
    for(const u of ups){if(u.w0==null||u.w1==null)continue;const d=u.w1-u.w0;u.w0=baseRes.win;u.w1=Math.min(1,Math.max(0,baseRes.win+d))}
    const slim=(ups||[]).map(u=>({kind:u.kind,u:u.u,i:u.i,txt:u.txt,w0:u.w0,w1:u.w1,d0:u.d0,d1:u.d1,dw:u.dw,dp:u.dp,dd:u.dd,hypo:!!u.hypo,slot:u.slot,out:u.out,need:u.need}));
    return {ups:slim,win:baseRes.win,dealt:baseRes.dealt,team:baseRes.team};
  }
  // 首领：方案一 = 算上正在忙的（等它回来）；若未启用 splitAlt 且最好的队里有正在忙的，再算方案二 = 只用现在就能上的
  if(job.k==='boss'&&!job._a){const r=run0({...job,_a:1},snap,ver);
    if(!job.splitAlt&&Array.isArray(r?.team)){
      const live=zoneJob671(job)?Cc.bossRoster670(snap,job.bid).byUid:null,B=live?null:J.busyOf(snap);
      if(r.team.some(u=>live?!live.has(String(u)):B.has(String(u)))){const s2=available671(job,snap);
        try{const a=run0({...job,_a:1},s2,ver);if(a&&a.team)r.alt={team:a.team,win:a.win,dealt:a.dealt,trial:a.trial,...(a.tempo647?{tempo647:a.tempo647}:{}),ups:a.ups||[],quick:!!a.quick}}catch(e){J.optionalFailures++}}}
    return r}const SH=sharedShiny(snap);
  if(job.k==='ugPicker'){budget(job.lend440?9000:5000);return picker161(job,snap,roster)}
  if(job.k==='ug'){Cc.ugStage?.(0,.72,32);budget(8000);const key=J.keyOf(job,snap,SH,ver,roster);const r=ugBestMemo(job.b,roster,SH,key,snap);if(!r)return {none:1};
    Cc.ugStage?.(.72,1,16);return {floor:r.floor,team:r.team.map(m=>m.u),up:upgrades(job.b,r.team,roster.pool(job.b),SH)}}
  if(job.k==='cur'){if(!D.ug.biomes[job.theme])return {none:1};const ms=job.uids.map(u=>snap.mons.find(m=>m.u===u)).filter(Boolean);if(!ms.length||ms.length!==job.uids.length||!SH.ugLimit)return {none:1};
    if(job.fixedOnly252){
      if(snap.under?.seqKnown252===false||D.rewards?.version!=='0.6.252'||!D.rewards?.solo)return null;
      const seq=snap.under?.seq,offset=job.offset252??0,sh={...SH,ugXp123:Cc.candyRules(snap)};
      if(!job.fixed252||!Number.isSafeInteger(seq)||seq<0||!Number.isSafeInteger(offset)||offset<0||!Number.isSafeInteger(seq+offset))return {none:1};
      const opts=[job.start||1,...(job.compare252&&job.compare252!==job.start?[job.compare252]:[])].map(start=>{
        const f=Cc.ugFixed252(job.theme,ms,sh,start,snap.seed,seq+offset);
        return f&&{...f,start,loot:(!snap.under.plateOpen||snap.under.plateRemaining252===0||offset===0&&Number.isInteger(snap.under.plateRemaining252))?PCP.ugPreview(snap,start,f.floor,offset):null};
      }).filter(Boolean);
      if(!opts.length)return {none:1};
      const base=opts[0],alt=opts[1];
      const score=(r)=>job.goal252==='depth'?r.floor-r.start+1:job.goal252==='mega'?r.loot?.geo[4]:job.goal252==='direct'?r.loot?.geo[3]:job.goal252==='rare'?r.loot?.candy:null;
      const preferred=alt&&Number.isFinite(score(base))&&Number.isFinite(score(alt))&&(score(alt)>score(base)||score(alt)===score(base)&&alt.seconds<base.seconds)?alt.start:null;
      return {fixed252:{...base,...(alt?{alt,preferred}: {})},fixedOnly252:true};
    }
    const meta={},samples=[],d=Cc.ugDepth(job.theme,ms,{...SH,ugXp123:Cc.candyRules(snap)},job.start||1,job.preview?128:200,7,samples,meta);
    if(d==null||!samples.length)return {none:1};
    const seq=snap.under?.seq,offset=job.offset252??0;
    const fixed=job.fixed252&&Number.isSafeInteger(offset)&&offset>=0&&seq>=0&&Number.isSafeInteger(seq+offset)&&D.rewards?.solo&&D.rewards.version==='0.6.252'&&snap.under?.seqKnown252!==false&&Number.isSafeInteger(seq)?Cc.ugFixed252(job.theme,ms,{...SH,ugXp123:Cc.candyRules(snap)},job.start||1,snap.seed,seq+(job.offset252||0),!!job.auditTrace):null;
    const loot=fixed&&(!snap.under.plateOpen||snap.under.plateRemaining252===0||offset===0&&Number.isInteger(snap.under.plateRemaining252))?PCP.ugPreview(snap,job.start||1,fixed.floor,offset):null;
    return {d,...(fixed?{fixed252:{...fixed,loot}}:{}),...(meta.growth?{growth:true}:{}),expectedGeodes:geodeAverage(Cc,samples,job.start||1),range:reachRange(samples),...depthStats308(samples),...(job.start&&job.start>1?{start:+job.start}:{}),...(meta.seconds?{seconds:meta.seconds}:{})}}
  if(job.k==='bossCur'){const ms=Cc.zoneTeam164(snap,+snap.cur?.foe===+job.bid?undefined:job.uids,job.bid,job.mode?.elite||0);
    const result=ms.length&&ms.length===job.uids.length&&ms.every((m,i)=>String(m.u)===String(job.uids[i]))?(J.MEGA_RAID_IDS.includes(+job.bid)&&ms.length===6?Cc.raidReplay91(job.bid,ms,SH):Cc.bossWin(job.bid,ms,SH,400)):null;return result&&!result.invalid?result:{none:1}}
  // 0.4.21 偷懒：每一遍首领模拟按「这一遍真正用到的输入」记住结果（不含 m.w：首领模拟不读它，忙不忙只在外层挑队时看）。
  // 挖矿派出去 / 回来时，全员那一遍结果原样复用，只有「排除打工」那一遍要真算；结果与不缓存时逐字节相同。
  if(job.k==='boss'&&!job._p){const isEl=!!(job.elite||(job.rule&&job.rule.elite));
    // Hold the full roster once instead of copying it into every boss key.
    const rosterKey=bossFrameIn739(snap);
    if(passSource!==rosterKey){passSource=rosterKey;passMemo.clear()}
    const pk=JSON.stringify([job.bid,job.size,job.rule||null,job.elite||0,job.mode575||null,job.noUps?1:0,!!job.checkBase,ver,Cc.compat,Cc.bossModel677(snap),J.MOBILE,!!(clockBoss739(job,snap)&&snap.bossNight),snap.bossWeather?.[job.bid],
      wishKey739(job,snap,SH),Cc.battleStamp736(snap,job.bid),
      isEl?bossTierKey736(job,snap,!snap.client640&&Cc.tierKey?Cc.tierKey():null):null,raidInput440(job,snap)]);
    const h=passMemo.get(pk);if(h){J.stat.passHit++;return JSON.parse(h)}J.stat.passRun++;const r=run0({...job,_p:1},snap,ver);
    if(r&&!r.err&&!r.quick&&!late()){if(passMemo.size>=256)passMemo.delete(passMemo.keys().next().value);passMemo.set(pk,JSON.stringify(r))}return r}
  if(job.k==='boss'&&job.size===6&&J.MEGA_RAID_IDS.includes(+job.bid)){
    budget(8000);
    const id=+job.bid,pool=pool671(job,snap),ids=Cc.raidIds417(snap,id);
    const current=Cc.zoneTeam164(snap,ids,id,1);
    const pick=Cc.raidPlanner440(id,pool,SH,current,snap,true)();
    if(!pick)return {none:1};
    const {roster:team,base,cand}=pick;
    const ups=job.noUps?[]:Cc.bossUps(id,{...base,team,cand},pool,SH,Cc.BOSSRULE.mega,160);
    for(const u of ups){const delta=u.w1-u.w0;u.w0=base.win;u.w1=Math.min(1,Math.max(0,base.win+delta))}
    return {team:team.map(m=>m.u),win:base.win,dealt:base.dealt,trial:base.trial,streams:base.streams,stepStreams:base.stepStreams,
      ...(pick.tempo647?{tempo647:pick.tempo647}:{}),
      ...(pick.useAlt&&pick.current?{prior647:{win:pick.current.win,trial:pick.current.trial}}:{}),
      ...(pick.savedBest?{savedBest:{win:pick.current.win,trial:pick.current.trial}}:{}),
      cand:cand.map(m=>m.u),ups,quick:false,sure:base.win===1?1:0};
  }
  if(job.k==='boss'){
    if(job.mode575&&Number.isInteger(job.mode575.tier))Cc.setBattleMode(job.bid,job.mode575.tier,!!job.mode575.chroma);
    const pool=pool671(job,snap);const quick=Cc.bossTeam(job.bid,pool,SH,job.size,[],job.rule||{});
    const ids647=job.size===6&&Cc.bossOwnIds647(snap,job.bid);
    const current647=ids647?Cc.zoneTeam164(snap,ids647,+job.bid,job.elite||job.rule?.elite||0):null;
    // P-09: 合并 400→2000 重复模拟为单次 2000 带精确 2 败早停（zc=999 禁用统计剪枝，与原逻辑 100% 等价）
    if(quick&&quick.team.length){const qt=quick.team.map(x=>x.m||x);const q1=Cc.bossWin(job.bid,qt,SH,2000,null,0.9995,999);if(!q1.cut&&q1.win>=0.9995){
      const {team,result:verified,tempo647}=Cc.raidTempo(job.bid,pool,SH,job.rule||{},qt,q1,current647);
      return {team:team.map(m=>m.u),win:verified.win,dealt:verified.dealt,trial:verified.trial,...(tempo647?{tempo647}:{}),cand:[],ups:[],quick:false,sure:verified.win===1?1:0}
    }}
    if(!quick||!quick.team.length)return {none:1};
    const qteam=quick.team.map(x=>x.m||x);budget(8000);
    let r=null;try{r=Cc.bossPlan(job.bid,pool,SH,job.size,job.rule||{},quick,!!job.quickProbe583,current647)}catch(e){r=null}
    // A change of difficulty can discard a good lineup. Use the first
    // tier only to generate another candidate, then replay it at today's
    // difficulty with exactly the same trial count as the final plan.
    if(r&&!job.checkBase&&r.win<.995&&job.size===6&&Cc.zoneInfo(job.bid)?.chroma&&!late()){
      let alternative;
      try{
        const first={...snap,elite:{...snap.elite,[Cc.bossZone(job.bid)]:{t:0}}};
        Cc.setTiers(first);
        const plan=run0({...job,noUps:1,checkBase:true,quickProbe583:true},first,ver);
        const byUid=new Map(pool.map(m=>[m.u,m]));
        const t=plan?.team?.map(u=>byUid.get(u));
        if(t?.length===6&&t.every(Boolean)&&Cc.teamLegal(t,job.rule||{}))alternative=t;
      }finally{Cc.setTiers(snap);if(job.mode575&&Number.isInteger(job.mode575.tier))Cc.setBattleMode(job.bid,job.mode575.tier,!!job.mode575.chroma)}
      if(alternative?.some((m,i)=>m.u!==r.team[i]?.u)){
        const probeN=r.win<0.01?400:2000;
        let replay=Cc.bossWin(job.bid,alternative,SH,probeN,null,r.win,2.0,true);
        if(probeN<2000&&!replay.cut&&!replay.invalid&&replay.win>=0.01)replay=Cc.bossWin(job.bid,alternative,SH,2000,null,r.win,2.0,true);
        if(!replay.cut&&!replay.invalid&&replay.win>r.win)r={...r,team:alternative,win:replay.win,dealt:replay.dealt,trial:replay.trial};
      }
    }
    const bad=!r||r.partial||(late()&&r.trial?.n!==2000);let team=bad?qteam:r.team;const cand=bad?[]:(r.cand||[]);
    let ups=null;
    if(!job.noUps){try{ups=Cc.bossUps(job.bid,{team,win:r&&r.win,dealt:r&&r.dealt,cand},pool,SH,job.rule||{},160)}catch(e){ups=[]}}
    let fin=(!bad&&r)?r:Cc.bossWin(job.bid,team,SH,1000);
    let swapApplied560=false;
    if(!bad&&r&&ups?.length&&!late()){
      const byUid560=new Map(pool.map(m=>[String(m.u),m]));
      const seen560=new Set(),swaps560=[];
      const maxSwaps583=fin.win<0.02?1:3;
      for(const u of ups){
        if(u.hypo||u.kind!=='swap'||u.slot==null)continue;
        const c=byUid560.get(String(u.u));
        if(!c)continue;
        const k='swap|'+c.i+'|'+(u.out||'');
        if(seen560.has(k))continue;
        seen560.add(k);
        if(fin.win<0.9995&&(u.w1-u.w0>=0.005||(u.w0<0.02&&u.w1<0.02&&(u.d1||0)-(u.d0||0)>=0.02))){
          swaps560.push({u,c});
          if(swaps560.length>=maxSwaps583)break;
        }
      }
      if(swaps560.length){
        const evN583=fin.trial?.n||2000;
        let best560={win:fin.win,dealt:fin.dealt,trial:fin.trial,team:null,used:null};
        for(let mask=1;mask<(1<<swaps560.length)&&!late();mask++){
          const pick560=swaps560.filter((_,i)=>mask>>i&1);
          const slots560=new Set(),us560=new Set(),t560=team.slice();
          let ok560=true;
          for(const {u,c} of pick560){
            if(slots560.has(u.slot)||us560.has(String(c.u))||team.some(x=>String(x.u)===String(c.u))){ok560=false;break}
            slots560.add(u.slot);us560.add(String(c.u));t560[u.slot]=c;
          }
          if(!ok560||!Cc.teamLegal(t560,job.rule||{}))continue;
          const ev560=Cc.bossWin(job.bid,t560,SH,evN583,null,best560.win,2.0);
          if(!ev560.cut&&!ev560.invalid&&(ev560.win>best560.win+1e-9||Math.abs(ev560.win-best560.win)<=1e-9&&ev560.dealt>best560.dealt*1.01)){
            best560={win:ev560.win,dealt:ev560.dealt,trial:ev560.trial,team:t560,used:new Set(pick560.map(x=>x.u))};
          }
        }
        if(best560.team){
          team=best560.team;
          fin={...fin,team,win:best560.win,dealt:best560.dealt,trial:best560.trial};
          ups=ups.filter(u=>!best560.used.has(u)&&!(u.kind==='swap'&&team.some(x=>String(x.u)===String(u.u))));
        }
      }
      swapApplied560=true;
    }
    // 建议里的「从 X% 升到 Y%」和上面队伍的胜率用同一个起点（建议是少量模拟算的，只取它的提升幅度）
    if(r&&ups)for(const u of ups){if(u.w0==null||u.w1==null)continue;const d=u.w1-u.w0;u.w0=fin.win;u.w1=Math.min(1,Math.max(0,fin.win+d))}

    const slim=ups?ups.map(u=>({kind:u.kind,u:u.u,i:u.i,txt:u.txt,w0:u.w0,w1:u.w1,d0:u.d0,d1:u.d1,dw:u.dw,dp:u.dp,dd:u.dd,hypo:!!u.hypo,slot:u.slot,out:u.out,need:u.need})):null;
    return {team:team.map(m=>m.u),win:fin.win,dealt:fin.dealt,trial:fin.trial,...(!bad&&r.tempo647&&fin.trial===r.trial?{tempo647:r.tempo647}:{}),cand:cand.map(m=>m.u),ups:slim,quick:!!bad,...(swapApplied560?{swapApplied560:true}:{})}}
  if(job.k==='lv'){const c=levelCands(job.goal,snap,SH,roster);return {c,meta:J._lvMeta||null}}
  if(job.k==='ugday'){
    const {perDay,runs}=roster;
    if(!runs)return {plan:[],zoneExcl:{},future:[],train:{},ups:[],total:0,runs,perDay};
    if(Object.values(snap.under?.next||{}).some(b=>b&&!D.ug.biomes[b])||
       snap.under?.slots?.some(s=>s?.theme&&!D.ug.biomes[s.theme]))return {none:1};
    const zones=todayZones(snap);
    Cc.ugStage?.(0,job.routeOnly?1:.54,750);budget(9000);
    const warm=job.warm?.route&&!!job.fixed252===!!job.warm.fixedPlan252&&
      (job.warm.search?.mode||'standard')===(snap.ugSearch||'standard')&&
      !job.warm.over&&!job.warm.budgetLimited&&roster.matches({tag:'ugday',res:job.warm},'ugday');
    const joint=warm?job.warm:roster.current?reusableRoute176(snap,roster,SH,ver,!!job.fixed252,job.planAt689):ugJointPlan(snap,SH,zones.length?zones:Cc.ugBiomes(),runs,[],roster);
    // In-game overlays only consume the dispatch route. The full planner
    // still computes alternate zones, upgrade advice and future branches.
    if(job.routeOnly&&joint.route){
      DL=0;
      if(job.fixed252&&D.rewards?.solo&&D.rewards.version==='0.6.252'&&snap.under?.seqKnown252!==false&&Number.isSafeInteger(snap.under?.seq)&&!joint.over&&!joint.fixedPlan252){
        const route=joint.route.map(row=>({...row}));let offset=0;
        const sh={...SH,ugXp123:Cc.candyRules(snap)};
        for(const row of route){
          if(row.wave||!row.b||row.team?.length!==3||late())break;
          const team=row.team.map(u=>roster.byUid.get(String(u)));
          if(team.some(m=>!m))break;
          const f=Cc.ugFixed252(row.b,team,sh,row.start,snap.seed,snap.under.seq+offset);
          if(f)row.fixed252={...f,loot:(!snap.under.plateOpen||snap.under.plateRemaining252===0||offset===0&&Number.isInteger(snap.under.plateRemaining252))?PCP.ugPreview(snap,row.start,f.floor,offset):null};
          offset++;
        }
        const goal=PCP.ugGoal(snap);
        linkLoot499(snap,route,(r,loot)=>PCP.ugPayout161(goal,
          PCP.ugPricedLoot(loot,Cc.ugLootEV(r.floor,r.start,snap.under)),r.floor));
        return {...joint,route,plan:route.filter(r=>!r.wave&&r.b&&r.team?.length),runs,perDay};
      }
      return {...joint,runs,perDay}
    }
    Cc.ugStage?.(.54,.65,100);budget(3000);const investments=[];let ups=ugJointUps(snap,SH,joint.plan,roster,investments);
    // 「换成你已有的异色」也是换人：能更深就直接换进计划里，不留成建议
    if(!joint.route){let ch=false;for(const u of ups.filter(x=>x.kind==='shiny')){if(late())break;const p=joint.plan.find(z=>z.team.some(x=>String(x)===String(u.u)));if(!p)continue;
      const inAll=new Set(joint.plan.flatMap(z=>z.team.map(String)));const sm=roster.pool(p.b).find(x=>x.i===u.i&&x.s&&!inAll.has(String(x.u)));if(!sm)continue;
      const t=p.team.map(x=>String(x)===String(u.u)?sm.u:x);const ms=t.map(x=>snap.mons.find(m=>String(m.u)===String(x)));if(ms.some(x=>!x)||!Cc.teamLegal(ms,Cc.BOSSRULE.ug))continue;
      const f=Cc.ugDepth(p.b,ms,SH,1,200,5);if(f>p.floor+0.3){p.team=t;joint.total+=f-p.floor;p.floor=f;ch=true}}
     if(ch)ups=ugJointUps(snap,SH,joint.plan,roster,investments)}
    ups=ups.filter(x=>x.kind!=='shiny');budget(3000);
    Cc.ugStage?.(.65,.88,450);const zoneExcl={};const extra=joint.plan.slice();
    // 先给计划里的区，再给今天可选但没排进计划的区，后者也不能和前面已经分出去的重复
    for(const b of Object.keys(D.ug.biomes)){if(late()&&!extra.some(p=>p.b===b)&&!(joint.plan.some(p=>p.b===b))){zoneExcl[b]=null;continue}const z=ugZoneExcl(roster,SH,extra,b);zoneExcl[b]=z;if(z&&!z.inPlan)extra.push({b,team:z.team,floor:z.floor})}
    Cc.ugStage?.(.88,.96,80);budget(3000);const train={};for(const b of Object.keys(zoneExcl)){const z=zoneExcl[b];if(!z||late())continue;try{train[b]=ugTrainOne(snap,SH,b,z.team,z.start)}catch(e){J.optionalFailures++}}
    Cc.ugStage?.(.96,1,100);budget(4000);let future=[];try{future=ugFutureTeams(snap,SH,extra,roster)}catch(e){future=[]}
    DL=0;return {...joint,over:!!joint.over,zonesKnown:zones.length>0,zoneExcl,train,future,ups,investments,runs,perDay}}

  return {none:1}};
// 全天计划的升级优先级：每一种升级（升阶、练级、换异色、口味糖）套到全天计划里，重新算各区队伍能不能因此更深，
// 如果这只不在计划里，就试着让它替换某个区的某一只（不违反“一天一次”和组队规则）。按全天合计多打的层数排。
function ugJointUps(snap,SH,plan,roster=PCP.ugRoster(snap),investments=[]){
  const Cc=C(),R=Cc.BOSSRULE.ug,loot=new Map(),paired=plan.some(p=>p.direct!=null);
  investments.length=0;
  // Compare the same 128 paths. Apply the loot curve to each outcome, never the mean depth.
  function dep(p,t,collect=false){
    const paths=collect?[]:null,start=p.start||1;
    const floor=collect&&paired?Cc.ugDepth(p.b,t,SH,start,128,7,paths):(Cc.ugDepthFast||Cc.ugDepth)(p.b,t,SH,start,80,5);
    if(!collect)return floor;
    let direct=0,legend=0,mega=0;
    for(const f of paths){
      const key=start+'|'+f;
      if(!loot.has(key))loot.set(key,Cc.ugLootEV(f,start,snap.under));
      const ev=loot.get(key);
      direct+=ev.geode3;legend+=J.ugLegend(ev);mega+=ev.geode4;
    }
    return {floor,n:paths.length,direct:direct/128,legend:legend/128,mega:mega/128};
  }
  const P=plan.map(p=>({b:p.b,bay:p.bay,start:p.start,floor:p.floor,team:p.team.map(u=>roster.byUid.get(String(u))).filter(Boolean)})).filter(p=>p.team.length===3);
  if(!P.length)return [];
  // 「之前」就用计划里显示的那个全天合计；每种升级只重算被改动的那一区，差值加上去，前后数字一致
  const baseTot=P.reduce((a,p)=>a+p.floor,0);const base105=P.map(p=>dep(p,p.team,true)),base80=paired?P.map(p=>dep(p,p.team,false)):base105.map(x=>x.floor);
  const usedU=new Set(P.flatMap(p=>p.team.map(m=>m.u)));
  const tryMon=(pm,kind,txt)=>{let bestD=0;
    const zi=P.findIndex(p=>p.team.some(m=>m.u===pm.u));
    if(zi>=0){const t=P[zi].team.slice();t[t.findIndex(m=>m.u===pm.u)]=pm;const before=base105[zi],after=dep(P[zi],t,true);
      if(before.n===128&&after.n===128&&kind!=='shiny')investments.push({u:pm.u,b:P[zi].b,bay:P[zi].bay,kind,txt,before,after});
      return baseTot+after.floor-before.floor}
    for(let z=0;z<P.length;z++){if(!roster.can(pm.u,P[z].b))continue;for(let s=0;s<3;s++){const t=P[z].team.slice();t[s]=pm;if(!Cc.teamLegal(t,R))continue;const d=dep(P[z],t)-base80[z];if(d>bestD)bestD=d}}
    return baseTot+bestD};
  const out=[];const seen=new Set();
  const cand=new Set(usedU);if(!paired)for(const p of P)try{for(const m of Cc.ugPool(p.b,roster.pool(p.b),SH,12))cand.add(m.u)}catch(e){J.optionalFailures++}
  for(const m of snap.mons){if(late())break;if(!cand.has(m.u))continue;
    const opts=[];
    if(m.r<5)opts.push(['rank',{...m,_o:{rank:m.r+1,level:100}},`给 ${nm(m.i)} 升到 ${m.r+1} 阶${m.l<100?'（先练到 100 级）':''}（升完回到 5 级，再练回 100 级）`]);
    if(m.l<100)opts.push(['level',{...m,_o:{level:100}},`把 ${nm(m.i)} 练到 100 级`]);
    const t=Cc.tasteOf(m);if(t&&t.left>0&&t.ratio>1.002&&(t.stat==='atk'||t.stat==='spa'))opts.push(['taste',{...m,_o:{...(m._o||{}),cm:1/t.ratio}},Cc0taste(m,t)]);
    if(!m.s&&usedU.has(m.u)){const zone=P.find(item=>item.team.includes(m));const sm=roster.pool(zone.b).find(x=>x.i===m.i&&x.s&&!usedU.has(x.u));if(sm)opts.push(['shiny',sm,`把 ${nm(m.i)} 换成你已有的异色`])}
    for(const [kind,pm,txt] of opts){const k=kind+'|'+pm.u;if(seen.has(k))continue;seen.add(k);
      // 只考虑计划里的，或者本来就不在计划里但有机会挤进去的强候选
      const after=tryMon(pm,kind,txt);const d=after-baseTot;if(d>0.3)out.push({kind,u:m.u,i:m.i,txt,before:baseTot,after,d,inPlan:usedU.has(m.u)})}}
  return out.sort((a,b)=>b.d-a.d).slice(0,8)}
// 单独看某一区时的推荐：不能用全天计划里已经派给别的区的宝可梦（一天一次）
function ugZoneExcl(roster,SH,plan,b,ban,noPlan){const Cc=C();const inPlan=noPlan?null:plan.find(p=>p.b===b);if(inPlan)return {team:inPlan.team.slice(),floor:inPlan.floor,range:inPlan.range,start:inPlan.start,inPlan:1};
  const banned=new Set(ban?[...ban].map(String):[]);for(const p of plan)for(const u of p.team)banned.add(String(u));
  const all=roster.pool(noPlan?null:b).filter(m=>!banned.has(String(m.u)));
  const fastDep=Cc.ugDepthFast||Cc.ugDepth;
  const P=Cc.ugPool(b,all,SH,10),L=[];
  // A Mega-heavy shortlist may have no legal trio despite a full bench.
  // Add at most three non-Megas and keep the usual team checks and trials.
  if(Cc.is640?.()&&P.filter(m=>!Cc.isMegaForm(m.i)).length<2){
    const bench=Cc.ugPool(b,all.filter(m=>!Cc.isMegaForm(m.i)),SH,3);
    for(const m of bench)if(!P.includes(m))P.push(m);
  }
  for(let i=0;i<P.length&&!late();i++)for(let j=i+1;j<P.length;j++)for(let k=j+1;k<P.length;k++){const t=[P[i],P[j],P[k]];if(!Cc.teamLegal(t,Cc.BOSSRULE.ug))continue;L.push({t,v:fastDep(b,t,SH,1,20,5)})}
  // 层数差不多（相差不到 0.5 层）时等级高的优先
  const ls=t=>t.reduce((a,m)=>a+(m.l||0),0);L.sort((x,y)=>Math.abs(y.v-x.v)>1e-6?y.v-x.v:ls(y.t)-ls(x.t));let best=null,bt=null;
  for(const c of L.slice(0,late()?1:4)){const v=fastDep(b,c.t,SH,1,24,5);if(!best||v>best.floor+0.5||(Math.abs(v-best.floor)<=0.5&&ls(c.t)>ls(bt))){best={team:c.t.map(m=>m.u),floor:v};bt=c.t}}
  // 再用更大的候选池一只只换人试（能让这一区更深的换人全部套上，不留给页面去「建议」）
  if(bt&&!late()){const P2=Cc.ugPool(b,all,SH,12);let t=bt.slice(),v=best.floor,imp=true,g=0;
    while(imp&&g++<2&&!late()){imp=false;for(let s2=0;s2<3;s2++)for(const p of P2){if(t.some(x=>x.u===p.u))continue;const t2=t.slice();t2[s2]=p;if(!Cc.teamLegal(t2,Cc.BOSSRULE.ug))continue;const v2=fastDep(b,t2,SH,1,24,5);if(v2>v+0.3){t=t2;v=v2;imp=true}}}
    best={team:t.map(m=>m.u),floor:fastDep(b,t,SH,1,32,5)}}
  else if(bt){best={team:bt.map(m=>m.u),floor:fastDep(b,bt,SH,1,32,5)}}
  return best}
// 一区一队：这支队伍里练谁最有用（只看他自己的宝可梦：升阶、练到 100 级、喂满口味糖），返回最好的那一条
function ugTrainOne(snap,SH,b,teamU,start=1){const Cc=C();const team=teamU.map(u=>snap.mons.find(m=>String(m.u)===String(u))).filter(Boolean);if(team.length!==3)return null;
  const dep=t=>(Cc.ugDepthFast||Cc.ugDepth)(b,t,SH,start,24,5);const base=dep(team);let best=null;
  team.forEach((m,i)=>{const rep=x=>team.map((y,j)=>j===i?x:y);const opts=[];
    if(m.r<5)opts.push([`把 ${nm(m.i)} 升到 ${m.r+1} 阶${m.l<100?'（先练到 100 级）':''}，再练回 100 级`,{...m,_o:{rank:m.r+1,level:100}},'rank']);
    if(m.l<100)opts.push([`把 ${nm(m.i)} 练到 100 级`,{...m,_o:{level:100}},'level']);
    const t=Cc.tasteOf(m);if(t&&t.left>0&&t.ratio>1.002&&(t.stat==='atk'||t.stat==='spa'))opts.push([Cc0taste(m,t),{...m,_o:{...(m._o||{}),cm:1/t.ratio}},'taste']);
    for(const [txt,pm,kind] of opts){if(late())return;const d=dep(rep(pm))-base;if(d>0.5&&(!best||d>best.d))best={txt,d,kind,u:m.u,i:m.i}}});
  return best}
// Forecasts describe mutually exclusive first departures. Do not reserve a
// hypothetical roster in a second branch or repeat a zone search for each bay.
function ugFutureTeams(snap,SH,known,roster){
  const forecast=C().ugThemeForecast?.(snap.under,snap);
  if(!forecast?.future?.length)return [];
  const ban=new Set(known.flatMap(p=>p.team.map(String))),cache=new Map();
  return forecast.future.map(f=>{
    const teams={};
    for(const b of f.pool){
      if(!cache.has(b)){
        if(late())continue;
        const z=ugZoneExcl(roster,SH,[],b,ban,1);
        let train=null;
        if(z&&!late())try{train=ugTrainOne(snap,SH,b,z.team)}catch(e){J.optionalFailures++}
        cache.set(b,z?{team:z.team,floor:z.floor,train}:null);
      }
      teams[b]=cache.get(b);
    }
    return {...f,teams};
  });
}
// 0.2.9.7 实战池隔离：图鉴收集用的宝可梦（同一物种多出来的低等级副本、没进化完又不是收藏/异色/升阶的）不进重计算。
// 同一物种（普通、异色分开算）只留最强 2 只（阶 > 等级），收藏和在地下/培育屋的全部保留；已经有进化后物种的未进化、未升阶副本只算图鉴。练级建议（lv）和理论队（theo）仍看全部。
const POOL=new WeakMap();
function combatPool(snap){if(!snap||!Array.isArray(snap.mons))return snap;const hit=POOL.get(snap);if(hit)return hit;const evoFrom=(D.evo&&D.evo.from)||{};
  // 已经有它进化后的物种（往上一层层都算）时，这只没进化、没升阶的就只算图鉴
  const canEvo=new Set();for(const m of snap.mons){let q=[+m.i],g=0;while(q.length&&g++<6){const nx=[];for(const id of q)for(const e of evoFrom[id]||[]){const f=+e.from;if(f&&!canEvo.has(f)){canEvo.add(f);nx.push(f)}}q=nx}}
  const keep=new Set(),by=new Map();
  for(const m of snap.mons){if(m.fav||(m.w&&m.w!=='box')){keep.add(m);continue}if(canEvo.has(+m.i)&&!(m.r>0))continue;const k=m.i+'|'+(m.s?1:0);let a=by.get(k);if(!a)by.set(k,a=[]);a.push(m)}
  for(const a of by.values()){a.sort((x,y)=>(y.r||0)-(x.r||0)||(y.l||0)-(x.l||0));for(const m of a.slice(0,2))keep.add(m)}
  const out={...snap,mons:snap.mons.filter(m=>keep.has(m)),_pool:{all:snap.mons.length}};out._pool.kept=out.mons.length;POOL.set(snap,out);return out}
J.combatPool=combatPool;
// The worker owns one structured clone until the next snapshot arrives.
// Page callers may edit their input and must rebuild on each invocation.
// Merge the already-verified friend cards into the first underground planning
// roster. The page supplies `ugFriends` only after checking owner, day, card
// fields, friendship tier and current lending quota. Keeping this merge here
// prevents the old two-pass behaviour where the first plan ignored friends and
// a later picker tried to repair it. Friend cards stay separate from the save
// roster and never become eligible for XP or permanent reservations.
function ugPlanningSnap(snap){
  if(!snap||!Array.isArray(snap.ugFriends)||!snap.ugFriends.length||!Array.isArray(snap.mons))return snap;
  const seen=new Set(snap.mons.map(m=>String(m?.u)));
  const friends=[];
  for(const raw of snap.ugFriends){
    if(!raw||raw.u==null||seen.has(String(raw.u))||!raw.borrowed)continue;
    // The foreground verifier is the authority for these fields. Reject an
    // incomplete card instead of inventing a strength or friendship bonus.
    if(!Number.isInteger(+raw.i)||!Number.isInteger(+raw.l)||+raw.l<1||+raw.l>100||
       !Number.isInteger(+raw.r)||+raw.r<0||+raw.r>5||![0,1].includes(+!!raw.s)||
       ![0,3,6,10,15].includes(+raw.bonus))continue;
    seen.add(String(raw.u));
    friends.push({...raw,u:String(raw.u),w:'box',borrowed:true,
      statMult:Number.isFinite(+raw.statMult)?+raw.statMult:1,
      // `group` is the stable lender key used by the daily three-loan quota.
      group:raw.group==null?null:String(raw.group)});
  }
  return friends.length?{...snap,mons:snap.mons.concat(friends)}:snap;
}
function ugFriendGroup(m){
  if(!m?.borrowed&&!m?.lent)return null;
  const g=m.group??m.friendGroup??m.lent?.from;
  return g==null||g===''?null:String(g);
}
function ugTeamFriendLegal(team,usage=new Map()){
  const groups=new Set();
  for(const m of team||[]){
    const g=ugFriendGroup(m);if(!g)continue;
    if(groups.has(g)||(usage.get(g)||0)>=3)return false;
    groups.add(g);
  }
  return true;
}
function ugAddFriendUsage(team,usage){
  for(const m of team||[]){const g=ugFriendGroup(m);if(g)usage.set(g,(usage.get(g)||0)+1)}
}
function roster212(snap,cache){
  if(!cache)return PCP.ugRoster(snap);
  const day=PCP.ugDate(),guard=PCP.raidGuard106(snap,day);
  const friendFrame=(snap.ugFriends||[]).map(m=>[m?.u,m?.i,m?.l,m?.r,!!m?.s,m?.bonus,m?.group,m?.statMult]);
  const key=JSON.stringify([day,guard.held,snap.zoneTeam218,snap.nightTeam216,PCP.ugGoal(snap),PCP.gemKey745(snap),PCP.ugStart(snap),PCP.ugPeak611(snap.under),!!PCP.stoneCheck(null,'',snap).block,friendFrame]);
  if(key!==cache.key){
    cache.roster=PCP.ugRoster(ugPlanningSnap(snap),day);
    cache.key=key;
  }
  return cache.roster;
}
let blocData216,blocEngine216;
function blocJob216(job,snap){
  const B=G.PCB,bid=+job.bid;
  if(!B||!D.bloc?.bosses?.[bid]||!D.moves)return {err:'方块首领数据未就绪'};
  if(blocData216!==D||blocEngine216!==B){
    B.set(D.bloc);B.setMoves(D.moves);blocData216=D;blocEngine216=B;
  }
  const {day,attempt,taste,key}=PCP.blocRound216(snap,bid);
  const stopped=()=>cancelFn?.()||deadline&&Date.now()>=deadline;
  const limited=()=>({err:'方块试算中断，请重算',budgetLimited:true});
  if(stopped())return limited();
  const sh=sharedShiny(snap),pool=B.pool(snap.mons);
  let plan;
  try{
    plan=B.best(bid,taste,pool,m=>sh.bonus(m)||0,{days:4,cand:14,today:day,attempt,deadline});
  }catch(e){if(e.message==='timeout')return limited();throw e}
  if(stopped())return limited();
  if(PCP.ugDate()!==day)return {err:'游戏日已变，请重算方块'};
  const context={kind:'bloc',roundKey:key,bid,day,attempt,taste};
  if(!plan)return {...context,none:1};
  if(!plan.res||!B.legal(plan.team))return {err:'方块阵容不可用'};
  return {...context,team:plan.team.map(m=>m.u),...plan.res,step:B.stepName(plan.res.medStep,taste)};
}
J.run=(job,snap,ver,cache)=>{DL=0;partial176=false;
  if(isBloc216(job))return blocJob216(job,snap);
  job=worldJob736(job,snap);
  ver=rulesVersion736(job,snap,ver);
  const frameCache=cache?.snapshot===snap&&snap?cache:null;
  const planned=job.planAt689!==undefined;
  if(planned&&(job.k!=='ugday'||!job.routeOnly||job.warm||job.planAt689!==PCP.resetAt479(Date.now())||
      snap?.under?.day!==PCP.ugDate(job.planAt689)||snap.under.sent!==0||!snap.under.used||Object.keys(snap.under.used).length))
    throw Error('Invalid underground planning day');
  const roster=planned?PCP.ugRoster(ugPlanningSnap(snap),snap.under.day):J.usesUgRoster(job)?roster212(snap,frameCache):null;
  const stage=C().bossStage(J.tagOf(job),snap);
  if(stage)ver+='|stage:'+stage;
  // Stale scheduled work may outlive a release, a capture or a save change.
  if(stage&&C().isDrive93(+stage.split(':')[0])){
    if(stage.endsWith(':locked')||stage.endsWith(':done')||
      job.k!=='lv'&&!!(job.elite||job.rule?.elite)!==stage.endsWith(':capture'))
      return {none:true,bossStage:stage};
  }
  const S=(roster||job.k==='lv'||job.k==='theo'||job.k==='cur'||job.k==='bossCur'||job.k==='ugult'||job.k==='story'||job.k==='boss'||job.k==='bossAlt'||job.k==='bossUps')?snap:combatPool(snap);
  try{
    const ordinary=(job.k==='boss'||job.k==='bossAlt'||job.k==='bossUps')&&!J.MEGA_RAID_IDS.includes(+job.bid)&&!job.elite&&!job.rule?.elite;
    C().setTiers(ordinary?null:S,undefined,snap);
    if(job.k==='bossCur'&&job.mode)C().setBattleMode(job.bid,job.mode.elite,job.mode.chroma);
    else if(snap.client640&&+job.bid===493&&Number.isInteger(job.mode575?.tier))C().setBattleMode(493,job.mode575.tier,!!job.mode575.chroma);
  }catch(e){J.optionalFailures++}
  // Use the complete job, version and actual tier rather than a save revision or
  // a lossy hash. Results are plain data, so callers cannot mutate the cache.
  let tk=null;if(job&&job.k==='theo'){tk=JSON.stringify([ver,job,job.scope==='boss'?C().bossModel677(snap):null,job.scope==='boss'&&C().tierScaleOf?C().tierScaleOf(job.bid):null]);
    if(theoMemo.has(tk))return JSON.parse(theoMemo.get(tk))}
  let jk=null,slot=null;if(job&&['ug','cur','boss','bossAlt','bossUps','bossCur','lv'].includes(job.k)){
    if(bossJob739(job)){
      const frame=bossFrameIn739(snap);
      if(frame!==lastBossFrame739){lastBossFrame739=frame;bossRevision739++}
      ver+='|wish:'+wishKey739(job,snap,sharedShiny(snap));
    }else{
      const frame=snapBaseIn(snap);
      if(frame!==frame211){frame211=frame;jobMemo.clear();memoChars211=0}
    }
    jk=(bossJob739(job)?bossRevision739+'|':'')+jobInputs(job,snap,ver,roster,frameCache);slot=JSON.stringify([ver,job,job.k.startsWith('boss')||job.goal?.startsWith('boss:')?[C().bossModel677(snap),!!(clockBoss739(job,snap)&&snap.bossNight),weatherFor(job,snap)]:null]);const hit=jobMemo.get(slot);if(hit&&hit.key===jk)return JSON.parse(hit.value)}
  // Do not retain a search that exhausted its work limit: the next request gets a fresh chance
  // to complete. Validate the whole daily plan even after an exact frame hit.
  const dk=dayKey211(snap,job,ver,roster);
  if(dk&&dk===day211?.key&&(!deadline||Date.now()<deadline)&&
     roster.matches({tag:'ugday',res:day211.value},'ugday'))return refresh479(structuredClone(day211.value),snap.under);
  try{let r=run0(job,S,ver,roster);if(job.k==='ugday')r=refresh479(r,snap.under,job.planAt689);if(r&&(expired||job.lend440&&partial176||
      (job.k==='ug'||job.k==='lv'&&job.goal?.startsWith('ug:'))&&
      (partial176||cancelFn?.()||deadline&&Date.now()>=deadline)))r.budgetLimited=true;if(roster)r.ugSig=roster.stamp();
    if(job.k==='ugday'&&r?.route&&!r.over&&!r.budgetLimited)r.ugPlan739=roster.planStamp739();
    if(job.k==='ugday'&&job.fixed252&&(r?.fixedPlan252||r?.route?.some(row=>row.fixed252)))r.ugXp646=roster.fixedStamp646();
    if(dk&&r&&!r.err&&!r.over&&!r.none&&!expired&&!partial176&&!cancelFn?.()&&(!deadline||Date.now()<deadline))
      day211={key:dk,value:structuredClone(r)};
    if(stage&&r){r.bossStage=stage;if(r.alt)r.alt.bossStage=stage}
    const lvBoss=job.k==='lv'&&job.goal?.startsWith('boss:');
    if(r&&(lvBoss||job.k.startsWith('boss')&&(job.size===6||job.k==='bossCur'))){
      const side=C().bossSideStamp671(snap,lvBoss?+job.goal.slice(5):job.bid);
      if(side){r.side671=side;if(r.alt)r.alt.side671=side}
    }
    if(r&&job.size===6&&(job.k==='boss'||job.k==='bossAlt')&&!J.MEGA_RAID_IDS.includes(+job.bid)){
      const stamp=C().bossOwnStamp647(snap,job.bid);
      r.ownStamp647=stamp;if(r.alt)r.alt.ownStamp647=stamp;
    }
    if(r&&J.MEGA_RAID_IDS.includes(+job.bid)&&['boss','bossAlt','bossUps'].includes(job.k))r.raidStamp440=raidInput440(job,snap);
    if(r&&(lvBoss||job.k.startsWith('boss')||job.k==='theo'&&job.scope==='boss')){
      r.bossModel=C().bossModel677(snap);
      r.bossOwner739=PCP.ugOwner(snap);
      r.bossClock739=clockBoss739(job,snap);
      if(r.alt){r.alt.bossOwner739=r.bossOwner739;r.alt.bossClock739=r.bossClock739}
      const stamp736=C().battleStamp736(snap,target736(job));
      if(stamp736){r.battleStamp736=stamp736;if(r.alt)r.alt.battleStamp736=stamp736}
      if(J.MEGA_RAID_IDS.includes(+job.bid)&&['boss','bossAlt','bossUps'].includes(job.k))r.roster91=C().roster91(snap);
      r.bossWeather=weatherFor(job,snap)||null;r.bossNight=!!snap.bossNight;
      if(r.alt){r.alt.bossModel=r.bossModel;r.alt.bossNight=r.bossNight;r.alt.bossWeather=r.bossWeather}
    }
    if(tk&&r&&!r.err&&!expired){if(theoMemo.size>=128)theoMemo.delete(theoMemo.keys().next().value);theoMemo.set(tk,JSON.stringify(r))}if(jk&&r&&!r.err&&!r.budgetLimited&&!late()&&!r.quick&&!(r.alt&&r.alt.quick)){remember211(slot,jk,r)}return r}finally{DL=0}};
// A saved helper can only be recovered from this encounter's active loan.
// Never use the "when they return" team for a pace prediction.
J.padTeam881=(s,{bid,shiny},ids)=>{
  const c=C(),rule=shiny?c.BOSSRULE.elite:c.BOSSRULE.legend;
  if(!Array.isArray(ids)||!ids.length||ids.length>6||new Set(ids.map(String)).size!==ids.length)return [];
  const allowed=c.bossRoster670(s,bid).byUid;
  const guest=ids.some(uid=>!allowed.has(String(uid)))?
    c.zoneTeam164(s,c.raidIds417(s,bid),bid,+shiny).find(m=>m.borrowed):null;
  const team=ids.map(uid=>allowed.get(String(uid))||(guest&&guest.u===uid?guest:null));
  return team.every(Boolean)&&c.teamLegal(team,rule)?team:[];
};
J.padTrial881=(s,entry,base)=>{
  const {bid,shiny}=entry,c=C(),sh=sharedShiny(s),mode575={tier:shiny?5:0,chroma:shiny};
  const rule=shiny?c.BOSSRULE.elite:c.BOSSRULE.legend;
  const setup=()=>{ c.setTiers(s); if(!c.setBattleMode(bid,mode575.tier,shiny))throw Error('当前阶段没有战斗资料'); };
  setup();
  try{
    if(base){
      const team=J.padTeam881(s,entry,base.team); if(team.length!==6)throw Error('请先核对六人队');
      const sizes=c.bossSizes667(bid,team,sh); if(!sizes)throw Error('精简队复核未完成');
      let best=base;
      for(const r of sizes.rows){ if(!r.omit.length||!(r.cost>0)||best.ms!=null&&r.cost*1000>=best.ms)continue;
        best={team:base.team.filter((u,i)=>!r.omit.includes(i)),wins:r.wins,n:4000,ms:r.cost*1000,saved:base.saved}; }
      return best;
    }
    const job={k:'boss',bid,size:6,rule,elite:+shiny,mode575,noUps:1,splitAlt:true};
    const p=J.run(job,available671(job,s),'pad881');
    if(p?.quick||p?.partial||p?.budgetLimited||p?.err||p?.invalid)throw Error('配队未算完');
    setup();
    const teams=[J.padTeam881(s,entry,p?.team),c.zoneTeam164(s,c.raidIds417(s,bid),bid,+shiny)]; let best=null;
    for(const [i,team] of teams.entries()){
      if(!team.length||team.length>6||!c.teamLegal(team,rule)||new Set(team.map(m=>String(m.u))).size!==team.length)continue;
      if(i&&team.length===teams[0].length&&team.every((m,k)=>m.u===teams[0][k].u))continue;
      const r=c.bossTrials661(bid,team,sh,4000,{lossSteps667:true}); const steps=c.throwSteps845(r),t=c.bossTrial674(r);
      if(t?.n!==4000||t.wins&&!steps)throw Error('计时样本不完整'); const ms=steps?c.bossTime514({trial:{wins:t.wins,meanWinSteps:steps}},4):null;
      if(!best||ms!=null&&(best.ms==null||ms<best.ms))best={team:team.map(m=>m.u),wins:t.wins,n:t.n,ms,saved:!!i};
    }
    if(!best)throw Error('暂无可用队伍'); return best;
  }finally{c.setTiers(s)}
};
J.ugJointPlan=ugJointPlan;J.ugJointUps=ugJointUps;J.todayZones=todayZones;J.ugPlanningSnap=ugPlanningSnap;J.ugFriendGroup=ugFriendGroup;J.ugTeamFriendLegal=ugTeamFriendLegal;J.ugAddFriendUsage=ugAddFriendUsage;G.PCJ=J;
})(typeof window!=='undefined'?window:globalThis);

