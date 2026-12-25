'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const CHROME=path.resolve(__dirname,'..','chrome');
const HOUR=3600000;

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

function mkSnap(extra={}){
  return {
    seed:SEED,wildN:10,story:{unlocked:101,badges:['Maître Kalos']},
    dexCaught:[],dexShiny:[],dexHere:{},mons:[],items:{},buffs:{},
    patternZone:'cn',capture505:{on:true,shiny:true,target:'new',full:false},
    ...extra
  };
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

// 1. wildOrdinalInfo556 exact 4-shake threshold & band classification
{
  let seen={low:0,mid:0,razz:0,gold:0,dead:0};
  for(let at=1;at<=2000;at++){
    const info=PCP.wildOrdinalInfo556(R,at);
    assert.ok(info&&info.rolls.length===4);
    const expectedNeed=Math.pow(Math.max(...info.rolls),4);
    assert.ok(Math.abs(info.need-expectedNeed)<1e-12);
    assert.equal(info.impossible,info.need>=0.9);
    seen[info.band]++;
    if(info.impossible){
      assert.equal(info.minRateNone,null);
      assert.equal(info.minRateRazz,null);
      assert.equal(info.minRateGold,null);
    }else if(info.need>=0.75){
      assert.equal(info.minRateNone,null);
      assert.equal(info.minRateRazz,null);
      assert.ok(info.minRateGold>=1&&info.minRateGold<=255);
    }
  }
  assert.ok(seen.low>0&&seen.mid>0&&seen.razz>0&&seen.gold>0&&seen.dead>0,'all 5 threshold bands occur');
  console.log('PASS 1/3 wildOrdinalInfo556 4-shake threshold math & bands',seen);
}

// 2. Active Starf expiry rescue (5499.jpg: active Starf hits 2x-only >=90% dead ordinal; expiring Starf shifts to catchable 1x ordinal)
{
  const now=Date.UTC(2026,11,25,10,0,0);
  const baseRate=PCP.wildRate(W.shinyRate,false,1);
  const starfRate=PCP.wildRate(W.shinyRate,false,2);
  const simpleW={
    key:W.key,shinyRate:W.shinyRate,dexHi:W.dexHi,evo:{},stageOdds:[70,25,5],
    ch:[{i:0,reg:'kanto',label:'关都第1章',routes:[{nm:'Route 1',wild:5,indoor:true,cb:{'day|clear':0,'morning|clear':0,'night|clear':0},pools:[[[16,100,5,5]]]}]}]
  };
  let dead2xPair=null,dead1xSingle=null;
  const hits=[];
  for(let at=1;at<500000&&hits.length<500;at++){
    const v=R('wild',at,0);
    if(v<starfRate)hits.push({at,is1x:v<baseRate,need:PCP.wildOrdinalInfo556(R,at).need});
  }
  for(let i=0;i+1<hits.length;i++){
    const a=hits[i],b=hits[i+1];
    const minStart=i>0?hits[i-1].at+1:1;
    const start=Math.max(minStart,a.at-35);
    if(a.at-start+1<=8)continue;
    if(!dead2xPair&&!a.is1x&&a.need>=0.92&&b.is1x&&b.need<0.55){
      dead2xPair={wildN:start,deadAt:a.at,rescueAt:b.at};
    }
    if(!dead1xSingle&&a.is1x&&a.need>=0.92&&b.is1x&&b.need<0.55){
      dead1xSingle={wildN:start,deadAt:a.at,nextAt:b.at};
    }
    if(dead2xPair&&dead1xSingle)break;
  }
  assert.ok(dead2xPair&&dead1xSingle,'found 2x-only dead ordinal and 1x dead ordinal');

  // 2a. Active Starf hitting 2x-only dead ordinal + queuedWarn + nextCatchable
  const s2x=mkSnap({wildN:dead2xPair.wildN,buffs:{shiny:{key:'starf-berry',until:now+22*60000}}});
  const pace2x={owner:PCP.ugOwner(s2x),n:s2x.wildN,at:now,ms:2000};
  const b2x=buildRows(s2x,simpleW,['kanto'],0,now,pace2x);
  assert.equal(b2x.pred[0].next.at,dead2xPair.deadAt);
  const qByAtMap=new Map([[dead2xPair.deadAt,{idx:0,item:{uid:'q1',ci:0,nm:'Route 1',part:1,reg:'kanto',id:16,formId:16,at:dead2xPair.deadAt}}]]);
  const res2x=PCP.wildRescue516(s2x,simpleW,SP,CAP,{
    R,rows:b2x.rows,allRows:b2x.rows,regs:b2x.pred,openRegs:['kanto'],period:0,
    forecast:b2x.forecast,pace:pace2x,arrival:n=>b2x.forecast.timeOf(n),
    wxOf,phaseOf:b2x.phaseOf,bctx:b2x.bctx,shot:b2x.shot,now,filter:'miss',qByAtMap
  });
  assert.equal(res2x.impossibleAt,true);
  assert.ok(res2x.queuedWarn&&res2x.queuedWarn.at===dead2xPair.deadAt&&res2x.queuedWarn.impossible===true,'reports doomed reservation on >=90% ordinal');
  const expOpt=res2x.options.find(o=>o.kind==='starf_expire');
  assert.ok(expOpt&&expOpt.at===dead2xPair.rescueAt&&expOpt.waitMin===22,'starf_expire shifts dead 2x ordinal to catchable 1x ordinal');
  assert.ok(res2x.nextCatchable&&res2x.nextCatchable.period===1&&res2x.nextCatchable.at===dead2xPair.rescueAt,'nextCatchable points to Period 2');

  // 2b. Active Starf hitting a 1x dead ordinal -> expiring Starf does NOT change ordinal, so starf_expire is NOT recommended!
  const s1x=mkSnap({wildN:dead1xSingle.wildN,buffs:{shiny:{key:'starf-berry',until:now+22*60000}}});
  const pace1x={owner:PCP.ugOwner(s1x),n:s1x.wildN,at:now,ms:2000};
  const b1x=buildRows(s1x,simpleW,['kanto'],0,now,pace1x);
  assert.equal(b1x.pred[0].next.at,dead1xSingle.deadAt);
  const res1x=PCP.wildRescue516(s1x,simpleW,SP,CAP,{
    R,rows:b1x.rows,allRows:b1x.rows,regs:b1x.pred,openRegs:['kanto'],period:0,
    forecast:b1x.forecast,pace:pace1x,arrival:n=>b1x.forecast.timeOf(n),
    wxOf,phaseOf:b1x.phaseOf,bctx:b1x.bctx,shot:b1x.shot,now,filter:'miss'
  });
  assert.equal(res1x.options.some(o=>o.kind==='starf_expire'),false,'1x dead ordinal must not recommend starf_expire');
  console.log('PASS 2/3 starf_expire rescue, 1x dead rejection, queuedWarn & nextCatchable');
}

// 3. Waiting 1..6h for day/night or weather shift on a <90% ordinal (and never on >=90%)
{
  // 17:00 local -> +1h or +2h crosses into night! Find an hour where phase changes within 2h
  let t0=Date.UTC(2026,11,25,10,0,0);
  while(PCP.wildPhaseAt(t0,101)==='night'||PCP.wildPhaseAt(t0+2*HOUR,101)===PCP.wildPhaseAt(t0,101))t0+=HOUR;
  const curPhase=PCP.wildPhaseAt(t0,101),laterPhase=PCP.wildPhaseAt(t0+2*HOUR,101);
  assert.notEqual(curPhase,laterPhase);

  const baseRate=PCP.wildRate(W.shinyRate,false,1);
  let skyAt=null;
  for(let at=200;at<100000;at++){
    if(R('wild',at,0)<baseRate){
      const nd=PCP.wildOrdinalInfo556(R,at).need;
      if(nd>=0.20&&nd<=0.50){skyAt=at;break;}
    }
  }
  assert.ok(skyAt,'found <60% ordinal for wait_sky');
  // Current phase spawns Mewtwo (150, rate 3 -> 0.7% < 20% -> escape); laterPhase spawns Pidgey (16, 60% > 50% -> hit!)
  const skyW={
    key:W.key,shinyRate:W.shinyRate,dexHi:W.dexHi,evo:{},stageOdds:[70,25,5],
    ch:[{
      i:0,reg:'kanto',label:'关都昼夜测试章',
      routes:[{
        nm:'Route 1',wild:5,indoor:false,
        cb:{[curPhase+'|clear']:0,[laterPhase+'|clear']:1},
        pools:[[[150,100,5,5]],[[16,100,5,5]]]
      }]
    }]
  };
  const sSky=mkSnap({wildN:skyAt-12});
  const bSky=buildRows(sSky,skyW,['kanto'],0,t0,null);
  assert.equal(bSky.rows.every(r=>!r.shot.ok),true,'currently uncatchable before phase change');
  const resSky=PCP.wildRescue516(sSky,skyW,SP,CAP,{
    R,rows:bSky.rows,allRows:bSky.rows,regs:bSky.pred,openRegs:['kanto'],period:0,
    forecast:bSky.forecast,pace:null,arrival:()=>t0,
    wxOf,phaseOf:bSky.phaseOf,bctx:bSky.bctx,shot:bSky.shot,now:t0,filter:'miss'
  });
  const waitOpt=resSky.options.find(o=>o.kind==='wait_sky');
  assert.ok(waitOpt&&waitOpt.hours>=1&&waitOpt.hours<=2&&waitOpt.at===skyAt&&waitOpt.samples[0].id===16,'wait_sky recommends waiting 1-2h for phase shift');
  console.log('PASS 3/3 wait_sky hourly weather/day-night shift rescue (waitHours='+waitOpt.hours+')');
}
