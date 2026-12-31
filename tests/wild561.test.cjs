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

// 2. A duplicate can still be converted by the game. It must not be a travel target.
assert.equal(PCP.wildDeadCandy561,undefined);
console.log('PASS 2/4 no candy-only ranking');

// 3. Old bookings expire. An actual sighting remains until the native receipt.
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
  const old={ci:0,reg:'kanto',label:'关都第1章',nm:'Route 1',part:1,id:16,formId:16,at:deadAt,candy561:true};
  assert.equal(PCP.wildLockNormalize(old,simpleW,s),null);
  assert(!PCP.wildLockQueueAdd({items:[]},old,simpleW,s).added);
  assert.match(PCP.wildPreflight505(old,s,simpleW,SP,CAP,now),/停止/);
  const res=PCP.wildRescue516(s,simpleW,SP,CAP,{
    R,rows,allRows:rows,regs:[rows[0].region],openRegs:['kanto'],period:0,
    wxOf,shot,now,filter:'miss',qByAtMap:new Map()
  });
  assert.equal(rows[0].shot.why,'candy');
  assert.equal(res.impossibleAt,true);
  assert(!res.deadCandy&&!res.options.some(o=>o.kind==='dead_candy'));

  // Reconcile encountered & settled (converted: balls=0, caught=+1)
  const encSnap={...s,wildN:deadAt+1,rst:{ch:0,node:0,nodeName:'Route 1',battle:true,battleKind:'wild',battleWk:deadAt,battleShiny:true,battleEnemyId:16,nodes:[{type:'wild',name:'Route 1'}]}};
  const norm=PCP.wildLockNormalize({...old,seenBattleAt:now},simpleW,encSnap);
  assert(norm.requireCatch505&&!norm.candy561);
  const recEnc=PCP.wildLockReconcile(norm,encSnap,simpleW,SP,{now,capture:CAP});
  assert.equal(recEnc.status,'encountered');
  assert.match(recEnc.hudText,/等待结算/);
  assert.equal(recEnc.action,'none');

  const seenLock={...norm,...recEnc.lockPatch};
  const setSnap={...s,wildN:deadAt+1,capture505:{...s.capture505,throws:10,caught:11},rst:{ch:0,node:1,nodeName:'Route 1',battle:false,nodes:[{type:'wild',name:'Route 1'},{type:'wild',name:'Route 1'}]}};
  const recSet=PCP.wildLockReconcile(seenLock,setSnap,simpleW,SP,{now:now+5000,capture:CAP});
  assert.equal(recSet.status,'settled');
  assert.equal(recSet.outcome,'converted');
  assert.match(recSet.result,/已换经验糖/);
  console.log('PASS 3/4 no candy dispatch, retain observed receipt');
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
