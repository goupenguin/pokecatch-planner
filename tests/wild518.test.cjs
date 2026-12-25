'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const CHROME=path.resolve(__dirname,'..','chrome');
const HOUR=3600000;

function loadEnv(){
  const env={console,Math,JSON,Array,Object,Number,String,Map,Set,Date,Promise,WeakMap,WeakSet,
    BigInt,Uint32Array,Int32Array,Float64Array,RegExp,Error,TypeError,Infinity,NaN,isFinite,isNaN,
    parseInt,parseFloat,encodeURIComponent,decodeURIComponent,Intl};
  env.globalThis=env;env.window=env;env.self=env;
  vm.runInNewContext(fs.readFileSync(path.join(CHROME,'core.js'),'utf8'),env,{filename:'core.js'});
  return env;
}

const env=loadEnv();
const {PCP}=env;
const W=JSON.parse(fs.readFileSync(path.join(CHROME,'data/wild.json'),'utf8'));
const SP=JSON.parse(fs.readFileSync(path.join(CHROME,'data/species.json'),'utf8'));
const CAP=JSON.parse(fs.readFileSync(path.join(CHROME,'data/capture.json'),'utf8'));
const WX=JSON.parse(fs.readFileSync(path.join(CHROME,'data/wx.json'),'utf8'));

const SEED={since:651,id:498};
const R=PCP.mkRoll(W.key,SEED.since,SEED.id);
const needOf=at=>Math.pow(Math.max(R('wildcatch',at,0),R('wildcatch',at,1),R('wildcatch',at,2),R('wildcatch',at,3)),4);
const wxOf=(ci,nm,indoor,t)=>PCP.wildSky(ci,nm,indoor,t,null,WX);

function mkSnap(extra={}){
  return {
    seed:SEED,wildN:10,story:{unlocked:101,badges:['Maître Kalos']},
    dexCaught:[],dexShiny:[],dexHere:{},mons:[],items:{},buffs:{},
    patternZone:'cn',capture505:{on:true,shiny:true,target:'new',full:false},
    ...extra
  };
}

function mkPace(snap,now,ms){
  return {owner:PCP.ugOwner(snap),n:snap.wildN,at:now,ms};
}

function buildRows(snap,wData,regs,period,now,pace){
  const forecast=PCP.wildForecast(R,snap.wildN,wData,snap,pace,now);
  const registered=PCP.wildRegistered(SP,snap);
  const shIdx=PCP.wildShinyIndex(snap);
  const shot=PCP.wildCatcher505(snap,wData,SP,CAP,{R});
  const tierOf=id=>+(SP.sp[id]?.y||0);
  const bctx=t=>PCP.wildBuffCtx({buffs:snap.buffs||{},dexHere:snap.dexHere||{},tierOf,linkSide:snap.linkSide||'',W:wData,now:t});
  const phaseOf=t=>PCP.wildPhaseAt(t,snap.story.unlocked);
  const pred=PCP.predictWildRegions(R,snap.wildN,wData,{
    unlocked:snap.story.unlocked,buff:PCP.wildShinyBuff(snap,now),phase:phaseOf(now),
    registered,shiny:snap.dexShiny||[],shinyState:shIdx,regions:SP.regions||{},regs,
    enterAt:now,period,wxOf,forecast,phaseOf,patternZone:snap.patternZone,buffOf:bctx
  });
  const rows=[];
  for(const region of pred){
    if(!region.next)continue;
    const t=region.next.time??forecast.timeOf(region.next.left);
    for(const entry of region.maps||[]){
      const id=entry.formId??entry.id;
      const state=PCP.wildShinyState(id,shIdx);
      rows.push({region,entry,id,part:entry.part,state,shot:shot(id,region.next.at,t,region.reg,true,undefined,entry)});
    }
  }
  return {forecast,registered,shIdx,shot,bctx,phaseOf,pred,rows};
}

// ---------- Test 1: 0-stock rejection & real capture berry duration (1h..8h cap, top-up, already-active) ----------
{
  const now=Date.UTC(2026,11,25,10,0,0);
  let atRazz=null,atGold=null;
  for(let at=100;at<50000&&(!atRazz||!atGold);at++){
    const need=needOf(at);
    if(!atRazz&&need>=0.62&&need<0.74)atRazz=at;
    if(!atGold&&need>=0.76&&need<0.89)atGold=at;
  }
  assert.ok(atRazz&&atGold,'found razz and gold ordinals');
  const mkRow=(at,left)=>({
    id:16,state:'miss',entry:{ci:0,nm:'Route 1',part:1,label:'关都第1章',wildBefore:0,wildCount:5},
    region:{reg:'kanto',next:{at,left}},shot:{ok:false,why:'escape'}
  });

  // 1a. Zero stock -> never recommend capture berry
  const rZero=PCP.wildRescue516(mkSnap({items:{'razz-berry':0,'golden-razz-berry':0}}),W,SP,CAP,{
    R,rows:[mkRow(atRazz,20)],now,filter:'miss',arrival:()=>now+15*60000
  });
  assert.equal(rZero.options.some(o=>o.kind==='berry'),false,'0 stock must not recommend capture berries');

  // 1b. 1 razz-berry lasts 1h: 45m ok, 75m expired
  const r1hOk=PCP.wildRescue516(mkSnap({items:{'razz-berry':1}}),W,SP,CAP,{
    R,rows:[mkRow(atRazz,20)],now,filter:'miss',arrival:()=>now+45*60000
  });
  assert.ok(r1hOk.options.some(o=>o.kind==='berry'&&o.berry==='razz-berry'&&o.bag===1),'1 razz covers 45m');
  const r1hExp=PCP.wildRescue516(mkSnap({items:{'razz-berry':1}}),W,SP,CAP,{
    R,rows:[mkRow(atRazz,20)],now,filter:'miss',arrival:()=>now+75*60000
  });
  assert.equal(r1hExp.options.some(o=>o.kind==='berry'),false,'1 razz expires before 75m');

  assert.equal(r1hExp.later?.berry,'razz-berry');
  assert.equal(r1hOk.options[0].samples[0].count,1);
  assert.equal(rZero.later,undefined);
  // 1c. 3 razz-berries stack to 3h: 2.5h ok, 3.5h expired
  const r3hOk=PCP.wildRescue516(mkSnap({items:{'razz-berry':3}}),W,SP,CAP,{
    R,rows:[mkRow(atRazz,20)],now,filter:'miss',arrival:()=>now+2.5*HOUR
  });
  assert.ok(r3hOk.options.some(o=>o.kind==='berry'&&o.berry==='razz-berry'),'3 razz covers 2.5h');
  assert.equal(r3hOk.options[0].samples[0].count,3);
  const r3hExp=PCP.wildRescue516(mkSnap({items:{'razz-berry':3}}),W,SP,CAP,{
    R,rows:[mkRow(atRazz,20)],now,filter:'miss',arrival:()=>now+3.5*HOUR
  });
  assert.equal(r3hExp.options.some(o=>o.kind==='berry'),false,'3 razz expires before 3.5h');

  // 1d. 20 gold-razz caps at 8h (NEVER 24h!): 7.5h ok, 8.5h expired
  const r8hOk=PCP.wildRescue516(mkSnap({items:{'golden-razz-berry':20}}),W,SP,CAP,{
    R,rows:[mkRow(atGold,20)],now,filter:'miss',arrival:()=>now+7.5*HOUR
  });
  assert.ok(r8hOk.options.some(o=>o.kind==='berry'&&o.berry==='golden-razz-berry'),'20 gold covers 7.5h');
  const r8hExp=PCP.wildRescue516(mkSnap({items:{'golden-razz-berry':20}}),W,SP,CAP,{
    R,rows:[mkRow(atGold,20)],now,filter:'miss',arrival:()=>now+8.5*HOUR
  });
  assert.equal(r8hExp.options.some(o=>o.kind==='berry'),false,'20 gold caps at 8h, must not cover 8.5h');

  // 1e. Same-berry top-up rescues arrival after current buff expires (30m active + 1 bag = 90m > 60m)
  const rTopUp=PCP.wildRescue516(mkSnap({
    items:{'razz-berry':1},buffs:{capture:{key:'razz-berry',until:now+30*60000}}
  }),W,SP,CAP,{
    R,rows:[mkRow(atRazz,20)],now,filter:'miss',arrival:()=>now+60*60000
  });
  assert.ok(rTopUp.options.some(o=>o.kind==='berry'&&o.berry==='razz-berry'),'top-up extends active razz past arrival');

  // 1f. Already active at arrival -> not recommended again
  const rActive=PCP.wildRescue516(mkSnap({
    items:{'razz-berry':5},buffs:{capture:{key:'razz-berry',until:now+2*HOUR}}
  }),W,SP,CAP,{
    R,rows:[mkRow(atGold,20)],now,filter:'miss',arrival:()=>now+1*HOUR
  });
  assert.equal(rActive.options.some(o=>o.berry==='razz-berry'),false,'active razz at arrival must not be re-recommended');
  console.log('PASS 1/5 capture berry stock, 1h..8h real duration, top-up');
}

// ---------- Test 2: Pool berry real duration (no 24h), 0-stock, and only genuinely new hits ----------
{
  const now=Date.UTC(2026,11,25,10,0,0);
  // Synthesize a single-chapter mini wild dataset with two species: low-catch (id 150, rate 3 -> 0.0118) vs high-catch (id 16, rate 255 -> 0.6)
  // Using tier: 150 is tier 2 (rare), 16 is tier 0 (common) -> cheri-berry (only tier 0) forces id 16!
  const miniW={
    key:W.key,shinyRate:W.shinyRate,dexHi:W.dexHi,evo:{},stageOdds:[70,25,5],
    tier:{150:2,16:0},
    ch:[{
      i:0,reg:'kanto',label:'合成第1章',
      routes:[{
        nm:'Route 1',wild:5,indoor:true,
        cb:{'day|clear':0,'morning|clear':0,'night|clear':0},
        pools:[[[150,999,5,5],[16,1,5,5]]]
      }]
    }]
  };
  // Find a wildN whose period-0 shiny `at` rolls 150 without berry (need in [0.15, 0.55] so 150 escapes and 16 catches!)
  let wildN=null,at0=null;
  const baseRate=PCP.wildRate(miniW.shinyRate,false,1);
  for(let n=1;n<60000;n++){
    const pt=PCP.predictWildShinies(R,n,baseRate,1)[0];
    if(!pt||pt.left<=5)continue;
    const nd=needOf(pt.at);
    if(nd>=0.15&&nd<=0.55){
      const sp0=PCP.pickWildAt(R,pt.at,[{id:150,w:999,min:5,max:5},{id:16,w:1,min:5,max:5}],null,0);
      if(sp0&&sp0.id===150){wildN=n;at0=pt.at;break;}
    }
  }
  assert.ok(wildN&&at0,'found pool-berry test ordinal');

  // 2a. Zero stock cheri-berry -> not recommended
  const sZero=mkSnap({wildN,items:{'cheri-berry':0}});
  const bZero=buildRows(sZero,miniW,['kanto'],0,now,null);
  assert.equal(bZero.rows.some(r=>r.shot.ok),false,'base state escapes');
  const resZero=PCP.wildRescue516(sZero,miniW,SP,CAP,{
    R,rows:bZero.rows,regs:bZero.pred,openRegs:['kanto'],period:0,forecast:bZero.forecast,pace:null,
    arrival:()=>now+20*60000,wxOf,phaseOf:bZero.phaseOf,bctx:bZero.bctx,shot:bZero.shot,now,filter:'miss'
  });
  assert.equal(resZero.options.some(o=>o.kind==='pool'),false,'0 stock must not recommend pool berry');

  // 2b. 1 cheri-berry: arrival 30m -> recommended; arrival 2h -> expired (NOT recommended)
  const sOne=mkSnap({wildN,items:{'cheri-berry':1}});
  const left=at0-wildN+1;
  const pace30m=mkPace(sOne,now,(30*60000)/left);
  const b30m=buildRows(sOne,miniW,['kanto'],0,now,pace30m);
  const res30m=PCP.wildRescue516(sOne,miniW,SP,CAP,{
    R,rows:b30m.rows,regs:b30m.pred,openRegs:['kanto'],period:0,forecast:b30m.forecast,pace:pace30m,
    arrival:n=>b30m.forecast.timeOf(n),wxOf,phaseOf:b30m.phaseOf,bctx:b30m.bctx,shot:b30m.shot,now,filter:'miss'
  });
  const poolHit=res30m.options.find(o=>o.kind==='pool'&&o.berry==='cheri-berry');
  assert.ok(poolHit&&poolHit.total===1&&poolHit.bag===1,'1 cheri-berry rescues at 30m');

  const pace2h=mkPace(sOne,now,(2*HOUR)/left);
  const b2h=buildRows(sOne,miniW,['kanto'],0,now,pace2h);
  const res2h=PCP.wildRescue516(sOne,miniW,SP,CAP,{
    R,rows:b2h.rows,regs:b2h.pred,openRegs:['kanto'],period:0,forecast:b2h.forecast,pace:pace2h,
    arrival:n=>b2h.forecast.timeOf(n),wxOf,phaseOf:b2h.phaseOf,bctx:b2h.bctx,shot:b2h.shot,now,filter:'miss'
  });
  assert.equal(res2h.options.some(o=>o.kind==='pool'&&o.berry==='cheri-berry'),false,'1 cheri-berry must not rescue at 2h');

  // 2c. 20 cheri-berries cap at 8h: arrival 9h -> expired (exposes old 24h bug!)
  const s20=mkSnap({wildN,items:{'cheri-berry':20}});
  const pace9h=mkPace(s20,now,(9*HOUR)/left);
  const b9h=buildRows(s20,miniW,['kanto'],0,now,pace9h);
  const res9h=PCP.wildRescue516(s20,miniW,SP,CAP,{
    R,rows:b9h.rows,regs:b9h.pred,openRegs:['kanto'],period:0,forecast:b9h.forecast,pace:pace9h,
    arrival:n=>b9h.forecast.timeOf(n),wxOf,phaseOf:b9h.phaseOf,bctx:b9h.bctx,shot:b9h.shot,now,filter:'miss'
  });
  assert.equal(res9h.options.some(o=>o.kind==='pool'&&o.berry==='cheri-berry'),false,'20 cheri-berries cap at 8h, must not rescue at 9h');

  // 2d. Vivillon (666) form decoration in pool rescue does not throw and resolves pattern form
  let vivWildN=null;
  for(let n=1;n<80000;n++){
    const pt=PCP.predictWildShinies(R,n,baseRate,1)[0];
    if(!pt||pt.left<=5)continue;
    const nd=needOf(pt.at);
    if(nd>=0.02&&nd<=0.10){
      const sp0=PCP.pickWildAt(R,pt.at,[{id:150,w:999,min:5,max:5},{id:666,w:1,min:5,max:5}],null,0);
      if(sp0&&sp0.id===150){vivWildN=n;break;}
    }
  }
  assert.ok(vivWildN,'found Vivillon pool test ordinal');
  const vivW={
    key:W.key,shinyRate:W.shinyRate,dexHi:W.dexHi,evo:{},stageOdds:[70,25,5],
    tier:{150:2,666:0},
    ch:[{
      i:0,reg:'kalos',label:'卡洛斯合成章',
      routes:[{nm:'Route 2',wild:5,indoor:true,cb:{'day|clear':0,'morning|clear':0,'night|clear':0},pools:[[[150,999,5,5],[666,1,5,5]]]}]
    }]
  };
  const sViv=mkSnap({wildN:vivWildN,items:{'cheri-berry':2}});
  const bViv=buildRows(sViv,vivW,['kalos'],0,now,null);
  const resViv=PCP.wildRescue516(sViv,vivW,SP,CAP,{
    R,rows:bViv.rows,regs:bViv.pred,openRegs:['kalos'],period:0,forecast:bViv.forecast,pace:null,
    arrival:()=>now,wxOf,phaseOf:bViv.phaseOf,bctx:bViv.bctx,shot:bViv.shot,now,filter:'miss'
  });
  const vivOpt=resViv.options.find(o=>o.kind==='pool'&&o.berry==='cheri-berry');
  assert.ok(vivOpt&&vivOpt.samples[0].id>=66600,'Vivillon 666 resolves formId cleanly without crash');

  // 2e. Same pool berry already active at arrival -> not re-recommended
  const sSamePool=mkSnap({wildN,items:{'cheri-berry':2},buffs:{rare:{key:'cheri-berry',until:now+2*HOUR}}});
  const bSamePool=buildRows(sSamePool,miniW,['kanto'],0,now,pace30m);
  const resSamePool=PCP.wildRescue516(sSamePool,miniW,SP,CAP,{
    R,rows:bSamePool.rows,regs:bSamePool.pred,openRegs:['kanto'],period:0,forecast:bSamePool.forecast,pace:pace30m,
    arrival:n=>bSamePool.forecast.timeOf(n),wxOf,phaseOf:bSamePool.phaseOf,bctx:bSamePool.bctx,shot:bSamePool.shot,now,filter:'miss'
  });
  assert.equal(resSamePool.options.some(o=>o.berry==='cheri-berry'),false,'already-active cheri-berry at arrival must not be re-recommended');
  console.log('PASS 2/5 pool berry stock, 1h..8h real duration, Vivillon form, already-active');
}

// ---------- Test 3: rt.wild wildBefore reachability, Tide gate (Salle de glace), and Day/Night gate (Forêt Blanche) ----------
{
  const lowTideNow=Date.UTC(2026,11,25,0,30,0);
  const highTideNow=Date.UTC(2026,11,25,3,30,0);
  assert.equal(PCP.wildLowTide(lowTideNow),true,'lowTideNow is low tide');
  assert.equal(PCP.wildLowTide(highTideNow),false,'highTideNow is high tide');

  const dayNow=new Date(2026,11,25,12,0,0).getTime();
  const nightNow=new Date(2026,11,25,22,0,0).getTime();
  assert.equal(PCP.wildPhaseAt(dayNow,101),'day','dayNow is day');
  assert.equal(PCP.wildPhaseAt(nightNow,101),'night','nightNow is night');

  const baseRate=PCP.wildRate(W.shinyRate,false,1);
  // Find a shiny ordinal `at` with need in [0.15, 0.55] where pool [150:999, 16:1] rolls 150
  let targetAt=null;
  for(let at=200;at<80000;at++){
    if(R('wild',at,0)<baseRate){
      const nd=needOf(at);
      if(nd>=0.15&&nd<=0.55){
        const sp0=PCP.pickWildAt(R,at,[{id:150,w:999,min:5,max:5},{id:16,w:1,min:5,max:5}],null,0);
        if(sp0&&sp0.id===150){targetAt=at;break;}
      }
    }
  }
  assert.ok(targetAt,'found tide/day-night test ordinal');

  // 3a. Hoenn ch 39 layout: 14 wilds before Salle de glace (tide: 'low', wild: 4)
  // Earlier routes only have 150 (never rescued by cheri); ONLY Salle de glace has [150:999, 16:1] (rescued by cheri!)
  const tideW={
    key:W.key,shinyRate:W.shinyRate,dexHi:W.dexHi,evo:{},stageOdds:[70,25,5],
    tier:{150:2,16:0},
    ch:[{
      i:39,reg:'hoenn',label:'丰缘第9章「心灵徽章」',
      routes:[
        {nm:'Route 124',wild:5,indoor:true,cb:{'day|clear':0,'morning|clear':0,'night|clear':0},pools:[[[150,100,5,5]]]},
        {nm:'Route 125',wild:4,indoor:true,cb:{'day|clear':0,'morning|clear':0,'night|clear':0},pools:[[[150,100,5,5]]]},
        {nm:'Grotte Tréfonds',wild:5,indoor:true,cb:{'day|clear':0,'morning|clear':0,'night|clear':0},pools:[[[150,100,5,5]]]},
        {nm:'Salle de glace',wild:4,tide:'low',indoor:true,cb:{'day|clear':0,'morning|clear':0,'night|clear':0},pools:[[[150,999,5,5],[16,1,5,5]]]}
      ]
    }]
  };

  // left = 10 <= wildBefore(14) during LOW tide -> Salle de glace is UNREACHABLE (old rt.wc bug saw wildBefore=0!)
  const sShort=mkSnap({wildN:targetAt-9,items:{'cheri-berry':3}});
  const bShort=buildRows(sShort,tideW,['hoenn'],0,lowTideNow,null);
  assert.equal(bShort.pred[0].next.at,targetAt);
  assert.equal(bShort.pred[0].next.left,10);
  const rShort=PCP.wildRescue516(sShort,tideW,SP,CAP,{
    R,rows:bShort.rows,regs:bShort.pred,openRegs:['hoenn'],period:0,forecast:bShort.forecast,pace:null,
    arrival:()=>lowTideNow,wxOf,phaseOf:bShort.phaseOf,bctx:bShort.bctx,shot:bShort.shot,now:lowTideNow,filter:'miss'
  });
  assert.equal(rShort.options.some(o=>o.kind==='pool'),false,'left=10 <= wildBefore=14 must NOT claim Salle de glace rescue (rt.wc fix)');

  // left = 16 > wildBefore(14) during HIGH tide -> Salle de glace is CLOSED by tide!
  const sHigh=mkSnap({wildN:targetAt-15,items:{'cheri-berry':3}});
  const bHigh=buildRows(sHigh,tideW,['hoenn'],0,highTideNow,null);
  assert.equal(bHigh.pred[0].next.at,targetAt);
  const rHigh=PCP.wildRescue516(sHigh,tideW,SP,CAP,{
    R,rows:bHigh.rows,regs:bHigh.pred,openRegs:['hoenn'],period:0,forecast:bHigh.forecast,pace:null,
    arrival:()=>highTideNow,wxOf,phaseOf:bHigh.phaseOf,bctx:bHigh.bctx,shot:bHigh.shot,now:highTideNow,filter:'miss'
  });
  assert.equal(rHigh.options.some(o=>o.kind==='pool'),false,'HIGH tide must close low-tide Salle de glace');

  // left = 16 > wildBefore(14) during LOW tide -> Salle de glace IS reachable and open!
  const bLow=buildRows(sHigh,tideW,['hoenn'],0,lowTideNow,null);
  const rLow=PCP.wildRescue516(sHigh,tideW,SP,CAP,{
    R,rows:bLow.rows,regs:bLow.pred,openRegs:['hoenn'],period:0,forecast:bLow.forecast,pace:null,
    arrival:()=>lowTideNow,wxOf,phaseOf:bLow.phaseOf,bctx:bLow.bctx,shot:bLow.shot,now:lowTideNow,filter:'miss'
  });
  assert.ok(rLow.options.some(o=>o.kind==='pool'&&o.berry==='cheri-berry'&&o.total===1),'LOW tide with left=16 rescues Salle de glace');

  // 3b. Unova ch 83 day/night gate: Forêt Blanche (day:true, wild:2) after 8 wilds, followed by Route 16 (wild:1)
  const dayNightW={
    key:W.key,shinyRate:W.shinyRate,dexHi:W.dexHi,evo:{},stageOdds:[70,25,5],
    tier:{150:2,16:0},
    ch:[{
      i:83,reg:'unova',label:'合众第18章「巨人洞窟」',
      routes:[
        {nm:'Route 11',wild:8,indoor:true,cb:{'day|clear':0,'morning|clear':0,'night|clear':0},pools:[[[150,100,5,5]]]},
        {nm:'Forêt Blanche',wild:2,day:true,indoor:true,cb:{'day|clear':0,'morning|clear':0,'night|clear':0},pools:[[[150,999,5,5],[16,1,5,5]]]},
        {nm:'Route 16',wild:1,indoor:true,cb:{'day|clear':0,'morning|clear':0,'night|clear':0},pools:[[[150,100,5,5]]]}
      ]
    }]
  };
  // At night with left=10 (> 8): Forêt Blanche is closed -> no pool rescue
  const sDN=mkSnap({wildN:targetAt-9,items:{'cheri-berry':3}});
  const bNight=buildRows(sDN,dayNightW,['unova'],0,nightNow,null);
  const rNight=PCP.wildRescue516(sDN,dayNightW,SP,CAP,{
    R,rows:bNight.rows,regs:bNight.pred,openRegs:['unova'],period:0,forecast:bNight.forecast,pace:null,
    arrival:()=>nightNow,wxOf,phaseOf:bNight.phaseOf,bctx:bNight.bctx,shot:bNight.shot,now:nightNow,filter:'miss'
  });
  assert.equal(rNight.options.some(o=>o.kind==='pool'),false,'NIGHT must close day-only Forêt Blanche');

  // During day with left=10 (> 8): Forêt Blanche is open -> pool rescue succeeds
  const bDay=buildRows(sDN,dayNightW,['unova'],0,dayNow,null);
  const rDay=PCP.wildRescue516(sDN,dayNightW,SP,CAP,{
    R,rows:bDay.rows,regs:bDay.pred,openRegs:['unova'],period:0,forecast:bDay.forecast,pace:null,
    arrival:()=>dayNow,wxOf,phaseOf:bDay.phaseOf,bctx:bDay.bctx,shot:bDay.shot,now:dayNow,filter:'miss'
  });
  assert.ok(rDay.options.some(o=>o.kind==='pool'&&o.berry==='cheri-berry'&&o.total===1),'DAY opens Forêt Blanche for pool rescue');

  // Also test shifted wildBefore after Forêt Blanche: put the rescuable pool on Route 16 (wildBefore=8 at night, 10 at day) with left=9!
  const shiftW={
    key:W.key,shinyRate:W.shinyRate,dexHi:W.dexHi,evo:{},stageOdds:[70,25,5],
    tier:{150:2,16:0},
    ch:[{
      i:83,reg:'unova',label:'合众第18章「巨人洞窟」',
      routes:[
        {nm:'Route 11',wild:8,indoor:true,cb:{'day|clear':0,'morning|clear':0,'night|clear':0},pools:[[[150,100,5,5]]]},
        {nm:'Forêt Blanche',wild:2,day:true,indoor:true,cb:{'day|clear':0,'morning|clear':0,'night|clear':0},pools:[[[150,100,5,5]]]},
        {nm:'Route 16',wild:1,indoor:true,cb:{'day|clear':0,'morning|clear':0,'night|clear':0},pools:[[[150,999,5,5],[16,1,5,5]]]}
      ]
    }]
  };
  const sShift=mkSnap({wildN:targetAt-8,items:{'cheri-berry':3}}); // left = 9
  const bShiftDay=buildRows(sShift,shiftW,['unova'],0,dayNow,null);
  const rShiftDay=PCP.wildRescue516(sShift,shiftW,SP,CAP,{
    R,rows:bShiftDay.rows,regs:bShiftDay.pred,openRegs:['unova'],period:0,forecast:bShiftDay.forecast,pace:null,
    arrival:()=>dayNow,wxOf,phaseOf:bShiftDay.phaseOf,bctx:bShiftDay.bctx,shot:bShiftDay.shot,now:dayNow,filter:'miss'
  });
  assert.equal(rShiftDay.options.some(o=>o.kind==='pool'),false,'DAY: left=9 <= wildBefore=10, Route 16 unreachable');

  const bShiftNight=buildRows(sShift,shiftW,['unova'],0,nightNow,null);
  const rShiftNight=PCP.wildRescue516(sShift,shiftW,SP,CAP,{
    R,rows:bShiftNight.rows,regs:bShiftNight.pred,openRegs:['unova'],period:0,forecast:bShiftNight.forecast,pace:null,
    arrival:()=>nightNow,wxOf,phaseOf:bShiftNight.phaseOf,bctx:bShiftNight.bctx,shot:bShiftNight.shot,now:nightNow,filter:'miss'
  });
  assert.ok(rShiftNight.options.some(o=>o.kind==='pool'&&o.berry==='cheri-berry'),'NIGHT: Forêt Blanche skipped so wildBefore=8 < left=9, Route 16 reachable');
  console.log('PASS 3/5 rt.wild wildBefore, tide gate, and day/night gate');
}

// ---------- Test 4: Starf berry on Period 2 (period=1) must NOT report Period 1 (old 1x period 0) as new ----------
{
  const now=Date.UTC(2026,11,25,10,0,0);
  const baseRate=PCP.wildRate(W.shinyRate,false,1);
  const starfRate=PCP.wildRate(W.shinyRate,false,2);
  // Single-route high-catch chapter (Pidgey id 16 -> base odds 0.6) so any at with need < 0.55 is catchable and need >= 0.91 is impossible
  const starfW={
    key:W.key,shinyRate:W.shinyRate,dexHi:W.dexHi,evo:{},stageOdds:[70,25,5],
    ch:[{
      i:0,reg:'kanto',label:'关都第1章',
      routes:[{nm:'Route 1',wild:5,indoor:true,cb:{'day|clear':0,'morning|clear':0,'night|clear':0},pools:[[[16,100,5,5]]]}]
    }]
  };

  // Collect all 2x shinies up to 400000 and classify 1x vs 2x-only
  const stream2=PCP.predictWildShinies(R,1,starfRate,20);
  // Scan directly for exact patterns:
  // Pattern A (No 2x-only between start and at1, or exactly 1 2x-only X0 < at0 so 2x slot 1 == at0!):
  //   base period 0 = at0 (catchable!), base period 1 = at1 (impossible need >= 0.91),
  //   starf period 1 == at0 (old period 0, NOT genuinely new!).
  // Pattern B (Genuine new starf ordinal at slot 1):
  //   base period 1 = at1 (impossible need >= 0.91),
  //   starf period 1 = X (baseRate <= R < starfRate, catchable need < 0.55!).
  let caseShiftedOldP0=null,caseNoExtra=null,caseGenuineP1=null;
  const all2x=[];
  for(let at=1;at<400000&&all2x.length<400;at++){
    const v=R('wild',at,0);
    if(v<starfRate)all2x.push({at,is1x:v<baseRate,nd:needOf(at)});
  }
  for(let i=0;i+2<all2x.length;i++){
    const a=all2x[i],b=all2x[i+1],c=all2x[i+2];
    const start=i>0?all2x[i-1].at+1:1;
    // Pattern A1: [X0 (2x-only), at0 (1x, catchable), at1 (1x, impossible)] -> 2x slot 1 is at0 (old Period 0)!
    if(!caseShiftedOldP0&&!a.is1x&&b.is1x&&b.nd<0.55&&c.is1x&&c.nd>=0.91&&b.at-start+1>5){
      caseShiftedOldP0={wildN:start,x0:a.at,at0:b.at,at1:c.at};
    }
    // Pattern A2: [at0 (1x, catchable), at1 (1x, impossible)] -> 2x slot 0 is at0, 2x slot 1 is at1 (no extra 2x)!
    if(!caseNoExtra&&a.is1x&&a.nd<0.55&&b.is1x&&b.nd>=0.91&&a.at-start+1>5){
      caseNoExtra={wildN:start,at0:a.at,at1:b.at};
    }
    // Pattern B: [a (1x), X (2x-only, catchable), c (1x, impossible)] -> base period 1 is c (impossible), 2x slot 1 is X (genuine new)!
    if(!caseGenuineP1&&a.is1x&&!b.is1x&&b.nd<0.55&&c.is1x&&c.nd>=0.91&&b.at-start+1>5){
      caseGenuineP1={wildN:start,at0:a.at,x1:b.at,at1:c.at};
    }
    if(caseShiftedOldP0&&caseNoExtra&&caseGenuineP1)break;
  }
  assert.ok(caseShiftedOldP0&&caseNoExtra&&caseGenuineP1,'found all three period-1 starf patterns');

  // 4a. Pattern A1: 2x stream is [X0, at0, at1]. Viewing period=1 (base at1). Slot 1 under 2x is at0 (old Period 0)!
  // Must NOT report starf!
  {
    const s=mkSnap({wildN:caseShiftedOldP0.wildN,items:{'starf-berry':5}});
    const pace=mkPace(s,now,1000); // fast pace: all within 1h
    const b=buildRows(s,starfW,['kanto'],1,now,pace);
    assert.equal(b.pred[0].next.at,caseShiftedOldP0.at1,'base period 1 is at1');
    const res=PCP.wildRescue516(s,starfW,SP,CAP,{
      R,rows:b.rows,regs:b.pred,openRegs:['kanto'],period:1,forecast:b.forecast,pace,
      arrival:n=>b.forecast.timeOf(n),wxOf,phaseOf:b.phaseOf,bctx:b.bctx,shot:b.shot,now,filter:'miss'
    });
    assert.equal(res.impossibleAt,true);
    assert.equal(res.options.some(o=>o.kind==='starf'),false,'shifted old Period 0 in 2x slot 1 must NOT be reported as new Period 2 starf hit');
  }

  // 4b. Pattern A2: 2x stream is [at0, at1]. Viewing period=1 (base at1). Old buggy code queried period:0 and returned at0!
  // Must NOT report starf!
  {
    const s=mkSnap({wildN:caseNoExtra.wildN,items:{'starf-berry':5}});
    const pace=mkPace(s,now,1000);
    const b=buildRows(s,starfW,['kanto'],1,now,pace);
    assert.equal(b.pred[0].next.at,caseNoExtra.at1,'base period 1 is at1');
    const res=PCP.wildRescue516(s,starfW,SP,CAP,{
      R,rows:b.rows,regs:b.pred,openRegs:['kanto'],period:1,forecast:b.forecast,pace,
      arrival:n=>b.forecast.timeOf(n),wxOf,phaseOf:b.phaseOf,bctx:b.bctx,shot:b.shot,now,filter:'miss'
    });
    assert.equal(res.options.some(o=>o.kind==='starf'),false,'old Period 0 must NEVER be reported when viewing Period 2');
  }

  // 4c. Pattern B: base period 1 is at1 (impossible), 2x slot 1 is genuinely new X1 (catchable)
  {
    const leftX1=caseGenuineP1.x1-caseGenuineP1.wildN+1;
    // Set pace so X1 arrives at exactly 1.5h from now!
    const ms=(1.5*HOUR)/leftX1;

    // 0 starf -> NOT recommended
    const s0=mkSnap({wildN:caseGenuineP1.wildN,items:{'starf-berry':0}});
    const p0=mkPace(s0,now,ms),b0=buildRows(s0,starfW,['kanto'],1,now,p0);
    const r0=PCP.wildRescue516(s0,starfW,SP,CAP,{
      R,rows:b0.rows,regs:b0.pred,openRegs:['kanto'],period:1,forecast:b0.forecast,pace:p0,
      arrival:n=>b0.forecast.timeOf(n),wxOf,phaseOf:b0.phaseOf,bctx:b0.bctx,shot:b0.shot,now,filter:'miss'
    });
    assert.equal(r0.options.some(o=>o.kind==='starf'),false,'0 stock starf must not be recommended');

    // 1 starf (1h duration < 1.5h arrival) -> NOT recommended!
    const s1=mkSnap({wildN:caseGenuineP1.wildN,items:{'starf-berry':1}});
    const p1=mkPace(s1,now,ms),b1=buildRows(s1,starfW,['kanto'],1,now,p1);
    const r1=PCP.wildRescue516(s1,starfW,SP,CAP,{
      R,rows:b1.rows,regs:b1.pred,openRegs:['kanto'],period:1,forecast:b1.forecast,pace:p1,
      arrival:n=>b1.forecast.timeOf(n),wxOf,phaseOf:b1.phaseOf,bctx:b1.bctx,shot:b1.shot,now,filter:'miss'
    });
    assert.equal(r1.options.some(o=>o.kind==='starf'),false,'1 starf (1h) expires before 1.5h X1 arrival');

    // 2 starf (2h duration > 1.5h arrival) -> RECOMMENDED with exact leftX1!
    const s2=mkSnap({wildN:caseGenuineP1.wildN,items:{'starf-berry':2}});
    const p2=mkPace(s2,now,ms),b2=buildRows(s2,starfW,['kanto'],1,now,p2);
    const r2=PCP.wildRescue516(s2,starfW,SP,CAP,{
      R,rows:b2.rows,regs:b2.pred,openRegs:['kanto'],period:1,forecast:b2.forecast,pace:p2,
      arrival:n=>b2.forecast.timeOf(n),wxOf,phaseOf:b2.phaseOf,bctx:b2.bctx,shot:b2.shot,now,filter:'miss'
    });
    const stOpt=r2.options.find(o=>o.kind==='starf');
    assert.ok(stOpt&&stOpt.bag===2&&stOpt.left===leftX1,'2 starf (2h) unlocks genuine Period 2 hit X1 at exact left');

    // 20 starf caps at 8h (NEVER 24h!): pace putting X1 at 9h -> NOT recommended!
    const ms9h=(9*HOUR)/leftX1;
    const s20=mkSnap({wildN:caseGenuineP1.wildN,items:{'starf-berry':20}});
    const p20=mkPace(s20,now,ms9h),b20=buildRows(s20,starfW,['kanto'],1,now,p20);
    const r20=PCP.wildRescue516(s20,starfW,SP,CAP,{
      R,rows:b20.rows,regs:b20.pred,openRegs:['kanto'],period:1,forecast:b20.forecast,pace:p20,
      arrival:n=>b20.forecast.timeOf(n),wxOf,phaseOf:b20.phaseOf,bctx:b20.bctx,shot:b20.shot,now,filter:'miss'
    });
    assert.equal(r20.options.some(o=>o.kind==='starf'),false,'20 starf caps at 8h, must not reach 9h X1');

    // 4d. Active starf expiring at 30m (cut before 1.5h X1) + 2 starf in bag -> top-up to 2.5h unlocks X1!
    const sTop=mkSnap({wildN:caseGenuineP1.wildN,items:{'starf-berry':2},buffs:{shiny:{key:'starf-berry',until:now+30*60000}}});
    const pTop=mkPace(sTop,now,ms),bTop=buildRows(sTop,starfW,['kanto'],1,now,pTop);
    assert.equal(bTop.pred[0].next.at,caseGenuineP1.at1,'expiring 30m starf misses X1 at 1.5h, base period 1 is still at1');
    const rTop=PCP.wildRescue516(sTop,starfW,SP,CAP,{
      R,rows:bTop.rows,regs:bTop.pred,openRegs:['kanto'],period:1,forecast:bTop.forecast,pace:pTop,
      arrival:n=>bTop.forecast.timeOf(n),wxOf,phaseOf:bTop.phaseOf,bctx:bTop.bctx,shot:bTop.shot,now,filter:'miss'
    });
    const stTop=rTop.options.find(o=>o.kind==='starf');
    assert.ok(stTop&&stTop.bag===2&&stTop.left===leftX1,'starf top-up extends cut past 1.5h and unlocks genuine Period 2 hit X1');
  }
  console.log('PASS 4/5 starf period-1 isolation, real duration cut, 8h cap, top-up, 0 stock');
}

// ---------- Test 5: Real data/wild.json end-to-end smoke across periods 0..2 with period,forecast,pace,arrival ----------
{
  const now=Date.UTC(2026,11,25,10,0,0);
  const s=mkSnap({
    wildN:50,items:{'razz-berry':2,'golden-razz-berry':1,'cheri-berry':2,'bluk-berry':2,'nanab-berry':2,'enigma-berry':2,'starf-berry':2}
  });
  const pace=mkPace(s,now,4000);
  for(const period of [0,1,2]){
    const b=buildRows(s,W,['kanto','hoenn','unova'],period,now,pace);
    const res=PCP.wildRescue516(s,W,SP,CAP,{
      R,rows:b.rows,allRows:b.rows,regs:b.pred,openRegs:['kanto','hoenn','unova'],
      period,forecast:b.forecast,pace,arrival:n=>b.forecast.timeOf(n),
      wxOf,phaseOf:b.phaseOf,bctx:b.bctx,shot:b.shot,now,filter:'miss'
    });
    assert.ok(Array.isArray(res.options),'returns options array for period '+period);
    for(const o of res.options){
      if(['berry','pool','starf'].includes(o.kind))assert.ok(o.bag>0,'recommended berry must have positive bag');
    }
  }
  console.log('PASS 5/5 real wild.json multi-period smoke with period/forecast/pace/arrival');
}
