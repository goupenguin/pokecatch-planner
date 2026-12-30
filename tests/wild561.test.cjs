'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const CHROME=path.resolve(__dirname,'..','chrome');
const ENGINE=path.resolve(__dirname,'..','chrome','candy-engine.js');

const env={console,Math,JSON,Array,Object,Number,String,Map,Set,Date,Promise,WeakMap,WeakSet,
  BigInt,Uint32Array,Int32Array,Float64Array,RegExp,Error,TypeError,Infinity,NaN,isFinite,isNaN,
  parseInt,parseFloat,encodeURIComponent,decodeURIComponent,Intl};
env.globalThis=env;env.window=env;env.self=env;
vm.runInNewContext(fs.readFileSync(path.join(CHROME,'core.js'),'utf8'),env,{filename:'core.js'});
const {PCP}=env;

const W=JSON.parse(fs.readFileSync(path.join(CHROME,'data/wild.json'),'utf8'));
const SP=JSON.parse(fs.readFileSync(path.join(CHROME,'data/species.json'),'utf8'));
const CAP=JSON.parse(fs.readFileSync(path.join(CHROME,'data/capture.json'),'utf8'));
const WX=JSON.parse(fs.readFileSync(path.join(CHROME,'data/wx.json'),'utf8'));

const SEED={since:651,id:498};
const R=PCP.mkRoll(W.key,SEED.since,SEED.id);
const wxOf=(ci,nm,indoor,t)=>PCP.wildSky(ci,nm,indoor,t,null,WX);
const now=Date.UTC(2026,11,25,10,0,0);

// Find a guaranteed-flee (>=92%) dead shiny ordinal and a normal catchable (<50%) ordinal under 2x region-done rate
const rate2x=PCP.wildRate(W.shinyRate,true,1);
let deadAt=null,lowAt=null;
for(let at=200;at<200000;at++){
  if(R('wild',at,0)<rate2x){
    const nd=PCP.wildOrdinalInfo556(R,at).need;
    if(!deadAt&&nd>=0.92)deadAt=at;
    if(!lowAt&&nd<0.45)lowAt=at;
    if(deadAt&&lowAt)break;
  }
}
assert.ok(deadAt&&lowAt,'found dead (>=92%) and low (<45%) shiny ordinals');

// 1. Official 0.6.33 engine parity: verify dead ordinal escapes with golden razz for non-dup,
//    but skips 4-shake roll for completed shiny family (giving rise or 1 family candy XP, NOT 30).
{
  const engineSrc=fs.readFileSync(ENGINE,'utf8');
  assert.match(engineSrc,/DUPLICATE_CANDIES:1\b/,'0.6.33 wild DUPLICATE_CANDIES is 1');
  assert.match(engineSrc,/if\(!w&&X\(\)\.capture\.on&&\(o\.isDup\(c,na\)\|\|o\.overRoom\(c,na\)\)\)/,'0.6.33 he() runs isDup before wildcatch roll');
  assert.match(engineSrc,/const Zt=c\.wk!=null&&!We\?xe\(c\.wk,"wildcatch"\):oa/,'0.6.33 wildcatch roll only runs after isDup check');
  // Verify wildCatcher505 agrees: Pidgey family (16,17,18 + Mega Pidgeot 70181 when Kalos is open) needs 5 shiny slots (3 evolutions + 1 Mega + 1 extra root).
  const allDex=Object.keys(SP.sp).map(Number).filter(id=>id<=721);
  const fullPidgeyMons=[
    {u:1,i:16,l:20,r:0,s:1},{u:2,i:16,l:100,r:0,s:1},{u:3,i:17,l:100,r:0,s:1},{u:4,i:18,l:100,r:0,s:1},{u:5,i:70181,l:100,r:0,s:1}
  ];
  const sDup={
    seed:SEED,wildN:deadAt-15,story:{unlocked:101,badges:['Maître Kalos']},
    dexCaught:allDex,dexShiny:[16,17,18],dexHere:{},mons:fullPidgeyMons,
    items:{'golden-razz-berry':5},buffs:{capture:{key:'golden-razz-berry',until:now+3600000}},
    patternZone:'cn',capture505:{on:true,shiny:true,target:'new',full:false}
  };
  const shotDup=PCP.wildCatcher505(sDup,W,SP,CAP,{R});
  // Unowned species (19 Rattata) escapes even with Golden Razz on deadAt
  const escRes=shotDup(19,deadAt,now,'kanto',true);
  assert.equal(escRes.ok,false);
  assert.equal(escRes.why,'escape');
  // Completed shiny Pidgey family converts directly to candy on deadAt
  const dupRes=shotDup(16,deadAt,now,'kanto',true);
  assert.equal(dupRes.why,'candy');
  console.log('PASS 1/4 official 0.6.33 engine parity & wildCatcher505 dead-ordinal dup-to-candy');
}

// 2. wildDeadCandy561 ranking: certain > partial, rise > inTeam > maxRank > wildLv > full-Lv100, capture OFF blocked
{
  const allDex=Object.keys(SP.sp).map(Number).filter(id=>id<=721);
  // Build 4 completed shiny families:
  // - Rattata (19,20): 3 shiny slots -> 19 Lv.10 r0 (will RISE to wild Lv.45!)
  // - Pidgey (16,17,18 + Mega 70181): 5 shiny slots -> 18 Lv.80 r3 in team (uncapped + inTeam + high rank)
  // - Caterpie (10,11,12): 4 shiny slots -> all Lv.100 (hasGain = false, overflow)
  // - Spearow (21,22): 3 shiny slots -> only own 21+21+21 (full slots on 21, NOT holding 22 -> multi-stage [21:0.7, 22:0.3] is partial!)
  const mons=[
    {u:1,i:19,l:10,r:0,s:1},{u:2,i:19,l:100,r:0,s:1},{u:3,i:20,l:100,r:0,s:1},
    {u:4,i:16,l:100,r:0,s:1},{u:5,i:16,l:100,r:0,s:1},{u:6,i:17,l:100,r:0,s:1},{u:7,i:18,l:80,r:3,s:1},{u:15,i:70181,l:100,r:0,s:1},
    {u:8,i:10,l:100,r:0,s:1},{u:9,i:10,l:100,r:0,s:1},{u:10,i:11,l:100,r:0,s:1},{u:11,i:12,l:100,r:0,s:1},
    {u:12,i:21,l:50,r:0,s:1},{u:13,i:21,l:100,r:0,s:1},{u:14,i:21,l:100,r:0,s:1}
  ];
  const s={
    seed:SEED,wildN:deadAt-20,story:{unlocked:101,badges:['Maître Kalos']},
    team:[7],buddy:{uid:7},dexCaught:allDex,dexShiny:[10,11,12,16,17,18,19,20,21],dexHere:{},mons,
    items:{},buffs:{},patternZone:'cn',capture505:{on:true,shiny:true,target:'new',full:false}
  };
  const shot=PCP.wildCatcher505(s,W,SP,CAP,{R});
  const mkRow=(id,ci,lv,stages)=>({
    region:{reg:'kanto',rate:rate2x,next:{at:deadAt,left:21,time:now}},
    entry:{ci,nm:'Route '+ci,label:'测试章'+ci,part:1,id,formId:id,lv,wildBefore:0,wildCount:5,stages:stages||[{id,p:1}]},
    id,part:1,state:'have',shot:shot(id,deadAt,now,'kanto',true)
  });
  const rows=[
    mkRow(10,1,30), // full Lv100
    mkRow(16,2,35), // uncapped inTeam r3
    mkRow(19,3,45), // r0 rise Lv.10 -> Lv.45
    mkRow(21,4,40,[{id:21,p:0.7},{id:22,p:0.3}]) // partial multi-stage (22 not owned -> escapes 30%)
  ];
  const dc=PCP.wildDeadCandy561(s,W,SP,CAP,{R,rows,shot,now,unlocked:101});
  assert.equal(dc.blocked,'');
  assert.equal(dc.total,4);
  assert.equal(dc.certainCount,3);
  assert.equal(dc.gainCount,3);
  assert.equal(dc.items[0].formId,19,'r0 direct level rise ranks #1');
  assert.ok(dc.items[0].rise&&dc.items[0].rise.from===10&&dc.items[0].rise.to===45);
  assert.match(dc.items[0].summary,/直升 Lv\.10 → Lv\.45/);
  assert.equal(dc.items[1].formId,16,'inTeam r3 uncapped ranks #2');
  assert.equal(dc.items[1].inTeam,true);
  assert.match(dc.items[1].summary,/1 份同族经验糖.*含在队\/伙伴/);
  assert.equal(dc.items[2].formId,10,'certain full-Lv100 ranks ahead of uncertain partial');
  assert.equal(dc.items[2].hasGain,false);
  assert.equal(dc.items[3].formId,21,'partial multi-stage ranks last');
  assert.equal(dc.items[3].certain,false);
  assert.ok(Math.abs(dc.items[3].candyProb-0.7)<1e-6);

  // Capture OFF -> blocked
  const dcOff=PCP.wildDeadCandy561({...s,capture505:{on:false,shiny:true}},W,SP,CAP,{R,rows,now,unlocked:101});
  assert.equal(dcOff.blocked,'off');
  assert.equal(dcOff.total,0);

  // Non-dead ordinal -> ignored by default
  const lowRows=[{...rows[0],region:{reg:'kanto',rate:rate2x,next:{at:lowAt,left:21,time:now}}}];
  const dcLow=PCP.wildDeadCandy561(s,W,SP,CAP,{R,rows:lowRows,shot,now,unlocked:101});
  assert.equal(dcLow.total,0);
  console.log('PASS 2/4 wildDeadCandy561 ranking, multi-stage certainty, rise/XP gain & capture-off guard');
}

// 3. wildRescue516 emits dead_candy, skips queuedWarn for candy561 locks, and preflight/reconcile handle candy561 safely
{
  const allDex=Object.keys(SP.sp).map(Number).filter(id=>id<=721);
  const mons=[
    {u:1,i:16,l:100,r:0,s:1},{u:2,i:16,l:25,r:0,s:1},{u:3,i:17,l:100,r:0,s:1},{u:4,i:18,l:100,r:0,s:1},{u:5,i:70181,l:100,r:0,s:1}
  ];
  const simpleW={
    key:W.key,shinyRate:W.shinyRate,dexHi:W.dexHi,catch505:W.catch505,evo:W.evo,stageOdds:[70,25,5],
    ch:[{i:0,reg:'kanto',label:'关都第1章',routes:[{nm:'Route 1',wild:5,indoor:true,cb:{'day|clear':0,'morning|clear':0,'night|clear':0},pools:[[[16,100,40,40]]]}]}]
  };
  const s={
    seed:SEED,wildN:deadAt-15,story:{unlocked:101,badges:['Maître Kalos']},
    dexCaught:allDex,dexShiny:[16,17,18],dexHere:{},mons,items:{},buffs:{},
    patternZone:'cn',capture505:{on:true,shiny:true,target:'new',full:false,throws:10,caught:10},
    rst:{ch:0,node:0,nodeName:'Route 1',nodes:[{type:'wild',name:'Route 1'}]}
  };
  const shot=PCP.wildCatcher505(s,simpleW,SP,CAP,{R});
  const rows=[{
    region:{reg:'kanto',rate:rate2x,next:{at:deadAt,left:16,time:now}},
    entry:{ci:0,nm:'Route 1',label:'关都第1章',part:1,id:16,formId:16,lv:40,wildBefore:0,wildCount:5,stages:[{id:16,p:1}]},
    id:16,part:1,state:'have',shot:shot(16,deadAt,now,'kanto',true)
  }];
  // Normalize preserves candy561:true
  const norm=PCP.wildLockNormalize({ci:0,reg:'kanto',label:'关都第1章',nm:'Route 1',part:1,id:16,formId:16,at:deadAt,candy561:true},simpleW,s);
  assert.equal(norm.candy561,true);
  assert.equal(norm.requireCatch505,undefined);

  // wildRescue516 emits dead_candy and does NOT warn on a candy561 reservation
  const qByAtMap=new Map([[deadAt,{idx:0,item:norm}]]);
  const res=PCP.wildRescue516(s,simpleW,SP,CAP,{
    R,rows,allRows:rows,regs:[rows[0].region],openRegs:['kanto'],period:0,
    wxOf,shot,now,filter:'miss',qByAtMap
  });
  assert.equal(res.impossibleAt,true);
  assert.equal(res.queuedWarn,undefined,'candy561 lock must not trigger doomed-catch queuedWarn');
  const opt=res.options.find(o=>o.kind==='dead_candy');
  assert.ok(opt&&opt.total===1&&opt.top[0].formId===16,'wildRescue516 returns dead_candy recommendation');

  // Preflight passes while dup+capture ON, pauses if capture turned OFF or dup broken
  assert.equal(PCP.wildPreflight505(norm,s,simpleW,SP,CAP,now),'');
  assert.match(PCP.wildPreflight505(norm,{...s,capture505:{on:false,shiny:true}},simpleW,SP,CAP,now),/捕捉已关/);
  assert.match(PCP.wildPreflight505(norm,{...s,mons:[]},simpleW,SP,CAP,now),/这次不会换经验糖/);

  // Reconcile encountered & settled (converted: balls=0, caught=+1)
  const encSnap={...s,wildN:deadAt+1,rst:{ch:0,node:0,nodeName:'Route 1',battle:true,battleKind:'wild',battleWk:deadAt,battleShiny:true,battleEnemyId:16,nodes:[{type:'wild',name:'Route 1'}]}};
  const recEnc=PCP.wildLockReconcile(norm,encSnap,simpleW,SP,{now,capture:CAP});
  assert.equal(recEnc.status,'encountered');
  assert.match(recEnc.hudText,/重复异色 .*等待结算/);
  assert.match(recEnc.hudSub,/不投球、不入包，换同族经验糖/);

  const seenLock={...norm,...recEnc.lockPatch};
  const setSnap={...s,wildN:deadAt+1,capture505:{...s.capture505,throws:10,caught:11},rst:{ch:0,node:1,nodeName:'Route 1',battle:false,nodes:[{type:'wild',name:'Route 1'},{type:'wild',name:'Route 1'}]}};
  const recSet=PCP.wildLockReconcile(seenLock,setSnap,simpleW,SP,{now:now+5000,capture:CAP});
  assert.equal(recSet.status,'settled');
  assert.equal(recSet.outcome,'converted');
  assert.match(recSet.result,/🍬 已换经验糖/);
  console.log('PASS 3/4 wildRescue516 dead_candy, candy561 preflight & reconcile lifecycle');
}

// 4. Shared wildCatcher505 _share equivalence check (performance optimization must produce identical verdicts!)
{
  const allDex=Object.keys(SP.sp).map(Number).filter(id=>id<=721);
  const mons=allDex.slice(0,200).map((id,i)=>({u:i+1,i:id,l:50,r:0,s:1}));
  const sBase={
    seed:SEED,wildN:lowAt-10,story:{unlocked:101,badges:['Maître Kalos']},
    dexCaught:allDex,dexShiny:allDex.slice(0,200),dexHere:{},mons,items:{},buffs:{},
    patternZone:'cn',capture505:{on:true,shiny:true,target:'new',full:false}
  };
  const sGold={...sBase,buffs:{capture:{key:'golden-razz-berry',until:now+3600000}}};
  const baseShot=PCP.wildCatcher505(sBase,W,SP,CAP,{R});
  const sharedGold=PCP.wildCatcher505(sGold,W,SP,CAP,{R,share:baseShot._share});
  const freshGold=PCP.wildCatcher505(sGold,W,SP,CAP,{R});
  for(const id of [1,16,19,25,133,150,249,445,658]){
    for(const at of [deadAt,lowAt]){
      assert.deepEqual(sharedGold(id,at,now,'kanto',true),freshGold(id,at,now,'kanto',true),'shared catcher exact match for id='+id+' at='+at);
    }
  }
  console.log('PASS 4/4 shared wildCatcher505 exact equivalence');
}
