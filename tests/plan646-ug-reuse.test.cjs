'use strict';
const assert=require('node:assert/strict');
global.self=global.window=global;
for(const f of ['combat-core569','engine-data570','turn-order','core','calc','compute'])require('../chrome/'+f+'.js');
// Same 480-member workload as vx600, with the current 12-theme engine.
const gameData = Object.fromEntries(
  'dex species moves bloc wbstats evo boss xp live ug wild taste meta story route rewards whole403 shortlist403 endgame565 special'
    .split(' ').map(k => [k, require('../chrome/data/'+k+'.json')]));
const now=Date.parse('2026-12-27T02:00:00Z'),day=PCP.ugDate(now);
let clock=now;
Date.now=()=>clock;
// Synthetic late-game roster, deliberately spread across all six regions.
function fixture() {
  const mons = Array.from({length:480}, (_,j) => ({
    u:'u'+j, i:1+(j*317)%721, s:+(j%3===0), l:j<90?100:45+j%55, r:j<60?5:j%5, w:'box',
    taste:j<90?{n:3,h:'spe',up:{atk:20},sw:{}}:null
  }));
  return {
    seed:{id:'vx600d',since:1700000000000}, lastTick:now,
    dexCaught:Array.from({length:721},(_,i)=>i+1), dexShiny:mons.filter(m=>m.s).map(m=>m.i),
    mons, team:mons.slice(0,6).map(m=>m.u), autoSwitch:true,
    story:{unlocked:101,chapter:100,badges:['Maître Hoenn','Maître Kalos']},
    under:{day,sent:0,seq:123,extra:3,used:[],regionBlocked:[],slots:[],plates:8,gems:{}},
    elite:{150:{t:5,cx:{won:0,caught:0}}}, tower:{top:60,bp:500,paid:{}}, eventTeams:{}, items:{}
  };
}

const C=PCC,J=PCJ;
gameData.live.routes105=gameData.route;
C.setData(gameData); J.setData(gameData);
let count=0;
const pool=C.ugPool;
C.ugPool=function(...args){count++;return pool.apply(this,args)};
const job={k:'ugday',goal:'legend'};
function run(s,opts={},ver='test'){
  const t=performance.now(),n=count,r=J.run({...job,...opts},s,ver);
  const ms=performance.now()-t,calls=count-n;
  assert(r&&!r.err&&!r.over&&!r.budgetLimited&&r.route?.length===10);
  assert(PCP.ugRoster(s).matches({tag:'ugday',res:r},'ugday'));
  return {r,ms,calls};
}
const s=fixture(),base=run(s);
assert(base.calls>0);
console.log('cold',base.ms.toFixed(2),'ms',base.calls,'shortlists');
let extra=0;
for(const kind of ['same','money','xp','sugar']){
  const times=[];
  let calls=0;
  for(let i=0;i<6;i++){
    const a=structuredClone(s);
    if(kind==='money')a.money=i+1;
    if(kind==='xp')a.mons[90].x=i+1;
    if(kind==='sugar')a.items['exp-candy-s']=i+1;
    const out=run(a);
    times.push(out.ms);calls+=out.calls;
    assert.deepEqual(out.r,base.r,'same daily plan for '+kind);
  }
  extra+=calls;
  console.log(kind,times.sort((a,b)=>a-b)[3].toFixed(2),'ms median',calls,'shortlists');
}
assert.equal(extra,0,'irrelevant changes must not rerun dispatch or training');

// The fixed route can level up between floors. A small XP-only change keeps
// the warm plan. A level transition invalidates the full plan and idle route.
require('../chrome/idle416.js');
const I=PCPIdle416,version='test',normal={k:'ugday',routeOnly:true},fixed={...normal,fixed252:true};
const key=(snap,opts)=>J.keyOf(opts,snap,C.shinyCtx(snap),version);
const idle=(snap,mode=true)=>I.route418(snap,PCP.ugRoster(snap),'standard',mode,version);
const ordinary=J.run(normal,s,version);
const f=fixture();
f.travelTo=['kanto','johto','hoenn','sinnoh','unova','kalos'];
f.under.sent=6;f.under.next=['flooded','crystal','volcanic','dark'];
f.under.seqKnown252=true;
f.mons=f.mons.slice(0,72).map(m=>({...m,l:65,x:0}));
const fr=J.run(fixed,f,version);
assert(Array.isArray(fr.fixedPlan252?.xpWindows689),'fixed route must persist XP interval proof');
assert(fr.fixedPlan252.xpWindows689.length>0,'fixed route proof must cover at least one growth actor');
const safeWindow=fr.fixedPlan252.xpWindows689.find(w=>w.lo<=1&&(w.hi==null||w.hi>=1));
assert(safeWindow,'fixture must expose a positive safe XP interval');
const safeXp=structuredClone(f),safeMon=safeXp.mons.find(m=>String(m.u)===String(safeWindow.u));
safeMon.x=1;
assert(!PCP.ugRoster(safeXp).matches({tag:'ugday',res:fr},'ugday'),'any checked XP change invalidates fixed route');
const safeCalls=count,safeRun=J.run({...fixed,warm:fr},safeXp,version);
assert(count>safeCalls,'checked XP change must rerun dispatch even inside the old proof window');
assert(safeRun.route?.length===fr.route.length);
const unsafeXp=structuredClone(f),unsafeMon=unsafeXp.mons.find(m=>String(m.u)===String(safeWindow.u));
unsafeMon.x=(safeWindow.hi??1)+1;
assert(!PCP.ugRoster(unsafeXp).matches({tag:'ugday',res:fr},'ugday'),'XP outside proof window invalidates route');
const unsafeCalls=count;J.run({...fixed,warm:fr},unsafeXp,version);
assert(count>unsafeCalls,'XP outside proof window must recalculate');
// Idle bays, same day, plenty of time. Only the actors the solver actually
// sent into a fixed battle can affect its level-ups. Do not guess from rank.
{
  const extra=structuredClone(f);
  extra.mons.push({u:'newbie',i:10,l:1,r:0,w:'box',x:0});
  const start=J.run(fixed,extra,version);
  assert(start.fixedPlan252?.day226&&!start.search.reset.miss);
  assert(!start.search.checkedXp689.some(([u])=>u==='newbie'));
  const selected=new Set(start.route.flatMap(row=>row.team||[]).map(String));
  const reserve=start.search.checkedXp689.find(row=>!selected.has(String(row[0])));
  assert(reserve,'fixture must include a checked reserve candidate');
  assert(Object.prototype.hasOwnProperty.call(start.search.checkedXpValue689,String(reserve[0])),
    'reserve candidates must persist their baseline XP');
  const reserveProof=start.fixedPlan252.xpWindows689.find(row=>String(row.u)===String(reserve[0]));
  assert(reserveProof,'every simulated reserve must carry an XP proof interval');
  if(Number.isFinite(reserveProof.hi)){
    const outside=structuredClone(extra),member=outside.mons.find(m=>String(m.u)===String(reserve[0]));
    member.x=reserveProof.hi+1;
    assert(!PCP.ugRoster(outside).matches({tag:'ugday',res:start},'ugday'),
      'reserve XP outside its proof interval must invalidate the cached route');
  }
  const times=[],begin=count;
  for(let i=1;i<=8;i++){
    const next=structuredClone(extra);
    next.mons.at(-1).x=i;clock=now+i*61000;
    const t=performance.now(),out=J.run(fixed,next,version);
    times.push(performance.now()-t);
    assert.deepEqual(out.route,start.route);
    assert.deepEqual(out.search.reset,PCP.ugReset479(start,next.under,clock));
    assert.equal(out.ugXp646,PCP.ugRoster(next).fixedStamp646());
  }
  console.log('eight idle XP changes',count-begin,'shortlists',times.reduce((n,v)=>n+v,0).toFixed(2),'ms');
  assert.equal(count,begin,'unrelated XP and a minute between reads cannot expire a fully open route');
  extra.mons.at(-1).x=8;
  const check=J.run(fixed,extra,'independent');
  assert.deepEqual(check.route,start.route);
  assert.deepEqual(check.search.checkedXp689,start.search.checkedXp689);
  const before=count;clock=now;
  J.run(fixed,extra,'independent');
  assert(count>before,'clock reversal requires a fresh search');
}
// The search may legitimately skip an arbitrary box index. Use an actor
// that can actually level up on this route for the mandatory invalidation.
const xp=structuredClone(f),actor=xp.mons.find(m=>m.u===fr.route[0].team[0]);
assert(actor&&actor.l<100&&fr.search.checkedXp689.some(([u])=>u===actor.u));
actor.l++;
const extraSugar=structuredClone(f);extraSugar.items['exp-candy-s']=100;
assert(C.candyRules(f)?.cap>65,'level-up fixture is live');
assert.notEqual(key(f,normal),key(xp,normal),'a level transition changes normal eligibility');
assert.notEqual(key(f,fixed),key(xp,fixed),'fixed worker key must include member level');
assert.notEqual(key(f,job),key(f,{...job,fixed252:true}),'full jobs must distinguish statistical and fixed modes');
assert.equal(key(f,fixed),key(extraSugar,fixed));
assert.notEqual(idle(f,false).key,idle(xp,false).key);
assert.notEqual(idle(f).key,idle(xp).key,'idle key must include member level');
const xpTick=structuredClone(f),xpTickMon=xpTick.mons.find(m=>m.u===fr.route[0].team[0]);
xpTickMon.x=1;
assert.notEqual(idle(xpTick).key,idle(f).key,'fixed idle key must include exact XP for worker identity');
assert.equal(idle(xpTick).basis,idle(f).basis,'exact XP changes keep the reusable route basis stable');
const inFlight=structuredClone(f),inFlightUid=fr.route[0].team[0];
inFlight.mons.find(m=>m.u===inFlightUid).l=100;
inFlight.mons.find(m=>m.u===inFlightUid).w='under0';
inFlight.under.used={[inFlightUid]:1};
inFlight.under.slots=[{bay:0,theme:'flooded',mons:[inFlightUid],end:now+600000}];
assert.notEqual(idle(inFlight).key,idle(f).key,'in-flight Lv100 transition must change fixed idle identity');
assert(!I.usable418(idle(inFlight),{tag:'ugday',res:fr}),'in-flight Lv100 transition must reject the old route');
assert.equal(fr.fixedPlan252?.count,4);
assert(I.usable418(idle(f),{tag:'ugday',res:fr}));
assert(!I.usable418(idle(xp),{tag:'ugday',res:fr}),'fixed route must expire after a level transition');
assert(I.usable418(idle(extraSugar),{tag:'ugday',res:fr}));
const nFixed=count;
const nextFixed=J.run({...fixed,warm:fr},xp,version);
assert(count>nFixed,'stale warm route must recalculate');
assert.deepEqual(nextFixed,J.run(fixed,xp,'cold646'));
assert(!I.usable418(idle(f,false),{tag:'ugday',res:fr}));
const sample=J.run(normal,f,version);
assert.deepEqual(J.run({...normal,warm:fr},f,version),sample,'fixed warm answer must not leak into statistics');
assert(!PCP.ugRoster(xp).matches({tag:'ugday',res:sample},'ugday'),'level transition invalidates a prior statistical route');
const warmOther=J.run({...normal,warm:{...sample,search:{...sample.search,mode:'fast'},income:-1}},f,version);
assert.deepEqual(warmOther,sample,'search setting mismatch');
console.log('PASS fixed route, XP, warm, statistical, worker and idle');
const originalKey=key(s,normal);
for(const [name,change] of [
  ['rank',x=>x.mons[1].r--],['level',x=>x.mons[3].l--],
  ['flavour',x=>x.mons[2].taste.up.atk=25],['moves',x=>x.mons[12].b=['tackle']],
  ['used',x=>x.under.used={u4:1}],['reserved',x=>x.eventTeams['under:0']=['u7']],
  ['out',x=>x.mons[0].w='pension'],['boss',x=>x.zoneTeam218=['u8']],
  ['capacity',x=>x.under.sent=1],['owner',x=>x.seed.id+='x'],
  ['theme',x=>x.under.next=['ancient']],['visibility',x=>x.under.shown=1],
  ['candy factory',x=>x.candy={run:{mons:['u6']}}],['slot',x=>x.under.slots=[{bay:0,mons:['u1','u2','u3'],theme:'flooded',end:now+60000}]],
  ['regional rule',x=>x.under.regionBlocked=['u5']],['game day',x=>x.under.day='2026-12-26'],
  ['friend',x=>Object.assign(x.mons[3],{borrowed:true,sb:.18})],
  ['shiny bonus',x=>x.mons[3].sb=.14],['override',x=>x.mons[8]._o={rank:1}],
  ['sequence',x=>x.under.seq++],['start',x=>{x.under.top=100;x.ugStart602=50}],
]){
  const next=structuredClone(s);change(next);
  assert.notEqual(key(next,normal),originalKey,name);
  assert(!PCP.ugRoster(next).matches({tag:'ugday',res:ordinary},'ugday'),name);
}
assert.notEqual(key({...s,ugSearch:'fast'},normal),originalKey);
assert.deepEqual(J.run(normal,{...s,money:5,items:{'exp-candy-s':20}},'cold-check'),ordinary);
console.log('PASS daily eligibility, current day, owner, search and battle invalidations');

// Synthetic regression for the historical stale-XP failure. This fixture is
// deliberately offline and does not represent a player save. Keeping the
// team at Lv56 makes one member's XP cross a level-up during the expedition.
// The old cache could retain the 39-floor row, while a cold replay reached 52.
{
  const syntheticMons=Array.from({length:72},(_,j)=>({
    u:'u'+j,i:1+(j*317)%721,s:+(j%3===0),l:56,r:0,w:'box',x:0
  }));
  const synthetic={
    seed:{id:'vx600d',since:1700000000000},lastTick:now,
    dexCaught:Array.from({length:721},(_,i)=>i+1),
    dexShiny:syntheticMons.filter(m=>m.s).map(m=>m.i),mons:syntheticMons,
    team:syntheticMons.slice(0,6).map(m=>m.u),autoSwitch:true,
    story:{unlocked:101,chapter:100,badges:['Maître Hoenn','Maître Kalos']},
    travelTo:['kanto','johto','hoenn','sinnoh','unova','kalos'],
    under:{day,sent:6,seq:123,extra:3,used:[],regionBlocked:[],slots:[],
      plates:8,gems:{},next:['flooded','crystal','volcanic','dark'],seqKnown252:true},
    elite:{150:{t:5,cx:{won:0,caught:0}}},tower:{top:60,bp:500,paid:{}},
    eventTeams:{},items:{}
  };
  const syntheticBase=J.run(fixed,synthetic,'plan646-synthetic-base');
  const syntheticFloors=syntheticBase.route.map(row=>Math.round(row.floor));
  assert.deepEqual(syntheticFloors,[43,48,39,46],'synthetic baseline floors');
  const actor=syntheticBase.route[0].team[0];
  assert.equal(actor,'u5','synthetic actor must be the XP-sensitive lead');
  const proof=syntheticBase.fixedPlan252?.xpWindows689?.find(row=>String(row.u)===actor);
  assert(proof&&proof.hi!=null&&proof.hi<5000000,'synthetic proof must bound the XP change');

  const safe=structuredClone(synthetic);
  safe.mons.find(m=>String(m.u)===actor).x=proof.hi;
  assert(!PCP.ugRoster(safe).matches({tag:'ugday',res:syntheticBase},'ugday'),
    'XP at the proof upper bound must still reject exact-XP cache reuse');
  const safeRun=J.run({...fixed,warm:syntheticBase},safe,'plan646-synthetic-safe');
  assert(safeRun.route?.length===syntheticBase.route.length,
    'changed XP must force a complete fixed replay');

  const changed=structuredClone(synthetic);
  changed.mons.find(m=>String(m.u)===actor).x=5000000;
  assert(!PCP.ugRoster(changed).matches({tag:'ugday',res:syntheticBase},'ugday'),
    'XP outside the proof window must reject the cached route');
  const coldChanged=J.run(fixed,changed,'plan646-synthetic-cold-changed');
  const changedFloors=coldChanged.route.map(row=>Math.round(row.floor));
  assert.deepEqual(changedFloors,[52,45,39,49],
    'synthetic cold replay must expose the 39-to-52 stale-cache difference');
  assert.notDeepEqual(changedFloors,syntheticFloors,
    'outside-window XP must change the computed route floors');
  const warmChanged=J.run({...fixed,warm:syntheticBase},changed,'plan646-synthetic-warm-changed');
  assert.deepEqual(warmChanged.route.map(row=>Math.round(row.floor)),changedFloors,
    'stale warm result must be discarded before returning the changed route');
  console.log('PASS synthetic XP stale-cache 39→52 regression',JSON.stringify({actor,proof,syntheticFloors,changedFloors}));
}

// Exercise the exact snapshot sent by the panel, not just direct calls.
const output=[];
global.Worker=class{postMessage(msg){if(msg.t==='run')output.push(structuredClone(msg))}terminate(){}};
require('../chrome/cache.js');
function posted(snap,job){
  output.length=0;
  try{
    const info=PCP_CACHE.schedule(snap,null,{game:{version:'test'}},'probe646',{jobs:[job],force:true});
    assert.equal(info.need,1);
    const m=output[0];assert(m?.snap);
    assert.equal(m.jobs[0].key,J.keyOf(job,m.snap,C.shinyCtx(m.snap),m.ver),'page and solver keys must agree');
    return m.snap;
  }finally{PCP_CACHE.stop()}
}
const preset=[248,473,461,464,471,131,409,142,376].map((i,k)=>({u:'a'+k,i,w:'box',l:100,r:5,s:false}));
const boss={...f,mons:preset,team:preset.slice(-6).map(m=>m.u),eventTeams:{'zone:145':preset.slice(0,6).map(m=>m.u),'zone:146':['unrelated']}};
const bj={k:'boss',bid:145,size:6,noUps:1,rule:C.BOSSRULE.legend};
const bs=posted(boss,bj);
assert.deepEqual(C.raidIds417(bs,145),boss.eventTeams['zone:145']);
assert(!bs.eventTeams['zone:146']);
const br=J.run(bj,bs,'probe646');
assert(C.bossMatches(J.tagOf(bj),boss,br));
assert(!C.bossMatches(J.tagOf(bj),{...boss,eventTeams:{}},br));
assert.notEqual(I.bossIdleKey579(J.tagOf(bj),boss,'probe646'),I.bossIdleKey579(J.tagOf(bj),{...boss,eventTeams:{}},'probe646'));
const task=structuredClone(f);
task.ugSearch='fast';task.ugStart=25;task.under.top=100;
Object.assign(task.mons[6],{sb:.15,borrowed:true,statMult:1.05});
Object.assign(task.mons[10],{_o:{rank:3}});
const sent=posted(task,fixed);
assert.equal(sent.ugSearch,'fast');
assert.equal(sent.ugStart,25);
assert(!sent.items);
assert.equal(PCP.ugRoster(task).fixedStamp646(),PCP.ugRoster(sent).fixedStamp646());
assert.equal(PCP.ugRoster(task).stamp(),PCP.ugRoster(sent).stamp());
const fromWorker=J.run(fixed,sent,'probe646');
assert(PCP.ugRoster(task).matches({tag:'ugday',res:fromWorker},'ugday'));
assert.deepEqual(fromWorker,J.run(fixed,task,'direct646'));
console.log('PASS panel worker snapshot, zone preset, idle and underground exact-route parity');

// Regression coverage for XP proof edge boundaries:
// 1) Lv99->100 mid-run level-up must keep a finite upper bound (never NaN -> null).
// 2) Twin identical-stat copies must bind cached growthProof entries to their own UID.
// 3) Old proof-less row.fixed252 (without fixedPlan252), over/budgetLimited, empty
//    checkedXp689, and reserve baseline fallback must all fail closed.
{
  const rules99=C.candyRules(f);
  assert(rules99&&rules99.cap===100);
  const need99=C.candyXpTo({l:99,x:0,r:0},100,rules99);
  const sh99={...C.shinyCtx(f),ugXp123:rules99,ugActors689:new Map()};
  // Start slightly below Lv100 so the member levels up mid-run (not on fight 1).
  const mon99={u:'lv99a',i:149,s:0,l:99,r:0,w:'box',x:need99-80000};
  const mate1={u:'lv100a',i:384,s:0,l:100,r:5,w:'box',x:0};
  const mate2={u:'lv100b',i:248,s:0,l:100,r:5,w:'box',x:0};
  const proof99={};
  const run99=C.ugFixed252('dark',[mon99,mate1,mate2],sh99,1,f.seed,123,false,proof99);
  const win99=run99?.xpWindow?.find(w=>w.u==='lv99a');
  assert(win99&&win99.lo>0&&Number.isFinite(win99.hi)&&win99.hi>=mon99.x&&win99.hi<need99,
    'Lv99->100 mid-run level-up must have a finite upper bound: '+JSON.stringify(win99));
  const atHi=C.ugFixed252('dark',[{...mon99,x:win99.hi},mate1,mate2],sh99,1,f.seed,123,false,{});
  assert.equal(atHi.floor,run99.floor,'Lv99 XP at upper bound must match floor');
  assert.equal(atHi.seconds,run99.seconds,'Lv99 XP at upper bound must match seconds');

  // Twin identical-stat copies sharing repeated/engUgMemo keys must keep their own UID.
  const twinA={u:'twinA',i:149,s:0,l:65,r:0,w:'box',x:0};
  const twinB={u:'twinB',i:149,s:0,l:65,r:0,w:'box',x:0};
  const pA={},pB={};
  const rA=C.ugFixed252('dark',[twinA,mate1,mate2],sh99,1,f.seed,124,false,pA);
  const rB=C.ugFixed252('dark',[twinB,mate1,mate2],sh99,1,f.seed,124,false,pB);
  assert(rA.xpWindow.some(w=>w.u==='twinA')&&!rA.xpWindow.some(w=>w.u==='twinB'));
  assert(rB.xpWindow.some(w=>w.u==='twinB')&&!rB.xpWindow.some(w=>w.u==='twinA'),
    'repeated cache hit must remap growthProof UID to twinB');
  assert(pB.xpWindow.some(w=>w.u==='twinB')&&!pB.xpWindow.some(w=>w.u==='twinA'));
  // Also exercise engUgMemo (non-proof path) across twins.
  const mA=C.ugFixed252('dark',[twinA,mate1,mate2],{...C.shinyCtx(f),ugXp123:rules99},1,f.seed,125,false,null);
  const mB=C.ugFixed252('dark',[twinB,mate1,mate2],{...C.shinyCtx(f),ugXp123:rules99},1,f.seed,125,false,null);
  assert(mA.xpWindow.some(w=>w.u==='twinA')&&mB.xpWindow.some(w=>w.u==='twinB')&&!mB.xpWindow.some(w=>w.u==='twinA'),
    'engUgMemo hit must remap growthProof UID to twinB');

  // JSON round-trip must preserve xpWindows689 without Infinity->null drift.
  assert.deepEqual(JSON.parse(JSON.stringify(fr.fixedPlan252.xpWindows689)),fr.fixedPlan252.xpWindows689,
    'xpWindows689 must serialize cleanly without Infinity');

  // Fail-closed checks: over/budgetLimited, empty checkedXp689, reserve baseline fallback,
  // and proof-less fallback row.fixed252 without fixedPlan252.
  const rosterF=PCP.ugRoster(f);
  assert(!rosterF.freshXp646({...fr,over:true}),'over fixed plan must not pass freshXp646');
  assert(!rosterF.freshXp646({...fr,budgetLimited:true}),'budgetLimited fixed plan must not pass freshXp646');
  const emptyProof={...fr,fixedPlan252:{...fr.fixedPlan252,xpWindows689:[]},search:{...fr.search,checkedXp689:[],checkedXpValue689:{}}};
  assert(!rosterF.freshXp646(emptyProof),'truncated empty proof must not bypass freshXp646 for <100 teams');

  const selectedSet=new Set(fr.route.flatMap(row=>row.team||[]).map(String));
  const reserveRow=fr.search.checkedXp689.find(row=>!selectedSet.has(String(row[0])));
  assert(reserveRow,'fixture must include a reserve candidate');
  const reserveNoWindow={
    ...fr,
    fixedPlan252:{...fr.fixedPlan252,xpWindows689:fr.fixedPlan252.xpWindows689.filter(w=>String(w.u)!==String(reserveRow[0]))}
  };
  assert(!rosterF.freshXp646(reserveNoWindow),'missing reserve proof must fail closed');
  const reserveMoved=structuredClone(f);
  reserveMoved.mons.find(m=>String(m.u)===String(reserveRow[0])).x=1;
  assert(!PCP.ugRoster(reserveMoved).freshXp646(reserveNoWindow),
    'reserve without window must invalidate on +1 XP');

  // Fallback row.fixed252 without fixedPlan252 (e.g., routeOnly attachment or legacy 6.6.3 cache).
  const fallbackNoProof={
    ...fr,
    fixedPlan252:undefined,
    route:fr.route.map(row=>row.fixed252?{...row,fixed252:{...row.fixed252,xpWindow:undefined}}:row)
  };
  assert(!rosterF.freshXp646(fallbackNoProof),'legacy proof-less row.fixed252 without fixedPlan252 must fail closed');
  const fallbackWithProof={...fr,fixedPlan252:undefined};
  const firstFixedRow=fallbackWithProof.route.find(row=>row.fixed252?.xpWindow?.length);
  assert(firstFixedRow);
  const rowWin=firstFixedRow.fixed252.xpWindow.find(w=>w.l<100&&Number.isFinite(w.hi));
  assert(rowWin);
  assert(!rosterF.freshXp646(fallbackWithProof),'route-only fixed rows require a complete fixed plan envelope');
  const rowSafe=structuredClone(f);
  rowSafe.mons.find(m=>String(m.u)===String(rowWin.u)).x=rowWin.hi;
  assert(!PCP.ugRoster(rowSafe).freshXp646(fallbackWithProof),'route-only proof never authorizes reuse');
  const rowOutside=structuredClone(f);
  rowOutside.mons.find(m=>String(m.u)===String(rowWin.u)).x=rowWin.hi+1;
  assert(!PCP.ugRoster(rowOutside).freshXp646(fallbackWithProof),'row.fixed252 invalidates outside proof upper bound');
  console.log('PASS Lv99->100 upper bound, twin UID proof isolation, JSON parity and fail-closed bypass guards');
}
