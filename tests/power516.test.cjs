'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const CHROME=path.resolve(__dirname,'..','chrome');
function loadEnv(){
  const env={console,Math,JSON,Array,Object,Number,String,Map,Set,Date,Promise,WeakMap,WeakSet,
    BigInt,Uint32Array,Int32Array,Float64Array,RegExp,Error,TypeError,Infinity,NaN,isFinite,isNaN,
    parseInt,parseFloat,encodeURIComponent,decodeURIComponent,Intl,fetch:async u=>{
      const rel=String(u).replace(/^.*data\//,'');
      return {ok:true,json:async()=>JSON.parse(fs.readFileSync(path.join(CHROME,'data',rel),'utf8'))};
    }};
  env.globalThis=env;env.window=env;env.self=env;
  for(const f of ['core.js','calc.js','save-worker.js']){
    vm.runInNewContext(fs.readFileSync(path.join(CHROME,f),'utf8'),env,{filename:f});
  }
  return env;
}
(async()=>{
  const env=loadEnv();
  const {PCP,PCC}=env;
  const W=JSON.parse(fs.readFileSync(path.join(CHROME,'data/wild.json'),'utf8'));
  const SP=JSON.parse(fs.readFileSync(path.join(CHROME,'data/species.json'),'utf8'));
  const CAP=JSON.parse(fs.readFileSync(path.join(CHROME,'data/capture.json'),'utf8'));
  const WX=JSON.parse(fs.readFileSync(path.join(CHROME,'data/wx.json'),'utf8'));

  // 1. save-worker calcSig invariance across battle/money/xp/casino ticks + pcpLvPace deduplication
  const replies=[];
  const scope={PCP,PCC,__PCP_BASE:'',fetch:env.fetch,postMessage:m=>replies.push(m)};
  const proc=env.__pcpCreateSaveProcessor(scope);
  const mkSave=(battles,money,xp)=>JSON.stringify({
    updatedAt:1766640000000+battles*3000,
    trainer:{id:498,since:651,name:'Demo'},money,team:[1,2,3,4,5,6],
    adv:{chapter:0,unlocked:101,badges:['Forêt','Maître Kanto'],nodes:[{name:'Route 1',type:'wild'}],node:0,gifts:{}},
    stats:{battles},under:{best:150,extra:1,used:{},slots:[],sent:0,seq:1},
    mons:Array.from({length:20},(_,i)=>({id:[1,4,7,25,65,130,149][i%7],uid:i+1,level:80,xp:i===0?xp:100,rank:3,shiny:i%5===0})),
    casino:{bonus:0,balls:0,free:0,push:{played:8,k:1}}
  });
  await proc({data:{type:'save',id:1,raw:mkSave(100,50000,1000),active:true,delta174:true,patch123:true,ack123:0,device:'test',why:'auto',pageHour221:12}});
  await proc({data:{type:'save',id:2,raw:mkSave(101,50400,1450),active:true,delta174:true,patch123:true,ack123:1,device:'test',why:'auto',pageHour221:12}});
  await proc({data:{type:'save',id:3,raw:mkSave(102,50800,1900),active:true,delta174:true,patch123:true,ack123:2,device:'test',why:'auto',pageHour221:12}});
  assert.equal(replies.length,3);
  assert.equal(replies[0].calcSignature,replies[1].calcSignature,'calcSig must ignore battle/money/xp/casino ticks');
  assert.equal(replies[1].calcSignature,replies[2].calcSignature,'calcSig must stay stable on consecutive battles');
  assert.ok(replies[0].pace,'initial save emits pcpLvPace');
  assert.equal(replies[1].pace,null,'xp-only battle must not re-emit pcpLvPace');
  assert.equal(replies[2].pace,null,'subsequent xp-only battle must not re-emit pcpLvPace');
  // panelGate123 defers unchanged battles when quiet=true
  const gate=PCP.panelGate123();
  const t0=1766640000000;
  assert.equal(gate(replies[0].snapshot,replies[0].calcSignature,'prog',t0,true),false);
  assert.equal(gate(replies[1].snapshot,replies[1].calcSignature,'prog',t0+3000,true),true);
  assert.equal(gate(replies[2].snapshot,replies[2].calcSignature,'prog',t0+6000,true),true);
  console.log('PASS 1/3 calcSig invariance, pcpLvPace dedup, panelGate123 defer');

  // 2. Boss 100%-win fastest clear time (bossTime514 / bossFaster514 / bossUpgrade514)
  const slow={win:1,streams:[1,1],trial:{n:512,wins:512,meanWinSteps:18.5}};
  const fast={win:1,streams:[1,1],trial:{n:512,wins:512,meanWinSteps:12.0}};
  assert.equal(PCC.bossFaster514(fast,slow,512),true);
  assert.equal(PCC.bossFaster514(slow,fast,512),false);
  assert.ok(PCC.bossTime514(fast,4)<PCC.bossTime514(slow,4));
  const slow2={win:1,streams:[1,1],stepStreams:[18,19],trial:{n:4000,wins:4000,meanWinSteps:18.5}};
  const fast2={win:1,streams:[1,1],stepStreams:[11,13],trial:{n:4000,wins:4000,meanWinSteps:12.0}};
  assert.equal(PCC.bossUpgrade514(fast2,slow2),true,'100%-win faster team upgrades');
  assert.equal(PCC.bossUpgrade514(slow2,fast2),false,'slower 100%-win team never replaces faster');
  console.log('PASS 2/3 bossTime514, bossFaster514, bossUpgrade514');

  // 3. wildRescue516 official wild catch rescue advisor
  const R=PCP.mkRoll(W.key,651,498);
  const now=Date.UTC(2026,11,25,10,0,0);
  const wxOf=(ci,nm,indoor,t=now)=>PCP.wildSky(ci,nm,indoor,t,null,WX);
  // Find three distinct ordinals: (a) razz/gold rescuable (0.62 <= need < 0.74), (b) gold-only (0.76 <= need < 0.89), (c) impossible (need >= 0.91)
  let atRazz=null,atGold=null,atImp=null;
  for(let at=100;at<50000&&(!atRazz||!atGold||!atImp);at++){
    const need=Math.pow(Math.max(R('wildcatch',at,0),R('wildcatch',at,1),R('wildcatch',at,2),R('wildcatch',at,3)),4);
    if(!atRazz&&need>=0.62&&need<0.74)atRazz=at;
    if(!atGold&&need>=0.76&&need<0.89)atGold=at;
    if(!atImp&&need>=0.91)atImp=at;
  }
  assert.ok(atRazz&&atGold&&atImp,'found test ordinals');
  const snap={seed:{since:651,id:498},wildN:10,story:{unlocked:101,badges:['Maître Kalos']},dexCaught:[],dexShiny:[],mons:[],
    items:{'razz-berry':5,'golden-razz-berry':3,'starf-berry':2},capture505:{on:true,shiny:true,target:'new',full:false}};
  const mkRow=(at,id=16,ci=0,nm='Route 1',reg='kanto')=>({
    id,state:'miss',entry:{ci,nm,label:'关都第1章',wildBefore:0,wildCount:5},
    region:{reg,next:{at,left:at-snap.wildN+1}},shot:{ok:false,why:'escape'}
  });
  // (a) Razz berry rescues atRazz for Pidgey (captureRate=255 -> base 0.6, razz 0.75 > need)
  const r1=PCP.wildRescue516(snap,W,SP,CAP,{R,rows:[mkRow(atRazz,16)],now,filter:'miss'});
  assert.equal(r1.impossibleAt,false);
  assert.ok(r1.options.some(o=>o.kind==='berry'&&o.berry==='razz-berry'&&o.bag===5),'razz rescues atRazz');
  // (b) Gold razz rescues atGold, razz does not
  const r2=PCP.wildRescue516(snap,W,SP,CAP,{R,rows:[mkRow(atGold,16)],now,filter:'miss'});
  assert.equal(r2.impossibleAt,false);
  assert.ok(!r2.options.some(o=>o.berry==='razz-berry'),'razz cannot rescue atGold');
  assert.ok(r2.options.some(o=>o.kind==='berry'&&o.berry==='golden-razz-berry'&&o.bag===3),'gold razz rescues atGold');
  // (c) Impossible at >= 0.90 -> flagged impossibleAt=true, no capture berry suggested, starf checked
  const r3=PCP.wildRescue516(snap,W,SP,CAP,{R,rows:[mkRow(atImp,16)],openRegs:['kanto'],wxOf,now,filter:'miss'});
  assert.equal(r3.impossibleAt,true,'need >= 0.90 is impossible for same ordinal');
  assert.ok(!r3.options.some(o=>o.kind==='berry'),'no capture berry wasted on impossible ordinal');
  // (d) Capture off blocker
  const r4=PCP.wildRescue516({...snap,capture505:{on:false,shiny:true}},W,SP,CAP,{R,rows:[mkRow(atRazz,16)],now});
  assert.equal(r4.options[0].kind,'off');
  console.log('PASS 3/3 wildRescue516 official math & rescue advisor');
})().catch(e=>{console.error(e);process.exitCode=1});
