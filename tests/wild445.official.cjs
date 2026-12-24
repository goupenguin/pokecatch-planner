'use strict';
// Optional local reference run. No network, saved games or bundled original code.
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const src=fs.readFileSync(process.argv[2]||'../guide403/dist/official/game440.js','utf8');
assert.equal(require('node:crypto').createHash('sha256').update(src).digest('hex'),
  'ed54d3cde596c9e0a5de48061fb86935bd22705a10fcb1f356622d1901241d35');
global.self=global;
require('../chrome/core.js');
const P=global.PCP;
// Select a few version-pinned functions from the local file, supply only mock dependencies.
function section(start,stop,at=0){
  const left=src.indexOf(start,at),right=src.indexOf(stop,left+start.length);
  assert.ok(left>=0&&right>left&&right-left<9000,start);
  return src.slice(left,right);
}
const pack={
  counter:section('function On()','function ho(',1138000),
  cancel:section('function te()','function ga(',1207900),
  pool:section('function Ce(','const he=',1185400),
  capture:section('function Kn(','function Ca(',1229900),
  offline:section('function gr()','function Cr(',1273700)
};
const base=Date.parse('2026-12-24T22:59:55Z');
const config={CAPTURE_MAX:.6,CAPTURE_BONUS:.6,LEGENDARY_CAPTURE_RATE:3,OFFLINE_STEP_MS:1120,
  OFFLINE_MAX_MS:8*3600000,ACTION_MS:650};
function engine(){
  const adv={chapter:0,node:0,nodes:[{name:'field',type:'wild'}],capture:{on:true,shiny:true}};
  const raw={stats:{battles:90,throws:0,caught:0},team:[],mons:[],adv,lastTick:base};
  let dice=null,time=null,end=base,bonus=1,hasRoom=true,ball='poke-ball',dup=false,rolls=[],used=[];
  const n={S:raw,DEX:{25:{captureRate:45}},tierOf:()=>({ball}),buffMult:()=>bonus,
    isDup:()=>dup,overRoom:()=>false,ownsHere:()=>true,fitsFamily:()=>false,
    hasRoom:()=>hasRoom,isLegend:()=>false,tally(){},teamMons:()=>[{}],
    receive(mon){if(!dup)raw.mons.push(mon);return {mon,dup:dup?1:null,isNew:!dup}},
    setClock:x=>time=x,time:()=>end,setAway(){},setDice:x=>dice=x,
    awayDice:last=>{assert.equal(last,base);return ()=>.98}};
  const harness={n,k:raw,t:config,H:()=>adv,La:()=>adv,a:{},e:x=>x,Mr:()=>1,
    ia:()=>dice?dice():.02,he:(wk,tag)=>{let i=0;return ()=>{used.push([tag,wk,i]);return rolls[i++]}},
    Be:null,Wr:null,Er:false,jo:false,jn:{now:()=>1}};
  const api=vm.runInNewContext(Object.values(pack).join('\n')+'\n;({On,te,Ce,Pa,Fr})',harness,
    {timeout:1000,contextCodeGeneration:{strings:false,wasm:false}});
  const enemy={id:25,level:10,uid:'mock',shiny:true};
  const start=()=>{const wk=api.On();adv.battle={kind:'wild',wk,enemies:[{...enemy,wk}]};return wk};
  const capture=(values,opts={})=>{
    bonus=opts.mult||1;ball=opts.ball||'poke-ball';hasRoom=!opts.full;dup=!!opts.dup;rolls=values;used=[];
    const result=api.Pa(opts.normal?{...enemy,shiny:false}:{...enemy,wk:7});
    return {result,used};
  };
  // Real offline clock, resume guard and summary. The step itself is scripted.
  const steps=[];
  harness.Ir=()=>{
    steps.push(time);
    if(steps.length===2)return [capture([],{normal:true}).result];
    start();
    return [{type:'victory'}];
  };
  return {api,raw,start,capture,steps,run(ms){end=base+ms;return api.Fr(ms)},idle:()=>time===null&&dice===null};
}
{
  const {api,raw,start}=engine();
  assert.equal(P.lockSnapshot(raw).wildN,null);
  assert.equal(start(),90);
  assert.equal(P.lockSnapshot(raw).wildN,91);
  api.te();assert.equal(raw.wildN,90);
  start();raw.wildN++;api.te();assert.equal(raw.wildN,92);
  for(const kind of ['boss','raid','trainer']){
    raw.adv.battle={kind,wk:91};api.te();assert.equal(raw.wildN,92);
  }
  const route={nm:'field',wild:1,pools:[[[16,2,2,3],[25,1,3,5]],[[7,4,2,3],[25,1,3,5]]],
    cb:{'day|clear':0,'day|rain':1}};
  for(const weather of ['clear','rain']){
    const pool=P.wildPoolOf(route,'day',weather,'kanto',base,null);
    for(let i=0;i<101;i++){
      const values=[i/101,(100-i)/101];let slot=0;
      const ref=api.Ce(pool,()=>values[slot++]);
      const pick=P.pickWildAt((tag,at,j)=>{assert.equal(tag,'wildsp');assert.equal(at,7);return values[j]},7,pool);
      assert.deepEqual([pick.id,pick.lv],[ref.id,ref.level]);
    }
  }
}
{
  const {capture,raw}=engine();
  let matched=0;
  for(const mult of [1,1.25,1.5])for(const ball of ['poke-ball','great-ball','ultra-ball']){
    const edge=Math.pow(45*.6/255*mult,.25);
    for(const x of [0,edge-1e-10,edge,edge+1e-10,.999])for(let j=0;j<4;j++){
      const values=[0,0,0,0];values[j]=x;
      const {result,used}=capture(values,{mult,ball});
      const trace=[];
      const ok=P.huntCatch((tag,at,i)=>{trace.push([tag,at,i]);return values[i]},25,7,mult,45);
      assert.equal(result.success,ok);assert.equal(result.ball,ball);
      assert.deepEqual(used,trace);matched++;
    }
  }
  assert.equal(matched,180);
  assert.equal(capture([],{full:true}).result.type,'captureSkip');
  assert.ok(capture([],{dup:true}).result.candy);
  raw.adv.capture.on=false;assert.equal(capture([]).result,null);
  raw.adv.capture={on:true,target:'new',shiny:false};assert.equal(capture([]).result,null);
}
{
  const sim=engine();
  assert.equal(sim.capture([],{normal:true}).result.success,true);
  const span=7*1120,job=sim.run(span);
  assert.equal(job.run(0),false);
  assert.equal(job.run(),true);
  assert.equal(job.sum.steps,4);
  assert.equal(job.sum.battles,3);
  assert.equal(job.sum.captures.length,0);
  assert.deepEqual(sim.steps.map(t=>t-base),[0,1120,5600,6720]);
  assert.equal(P.lockSnapshot(sim.raw).wildN,93);
  assert.ok(sim.idle());assert.equal(job.run(),true);
  assert.equal(P.lockSnapshot(sim.raw).wildN,93);
  assert.equal(sim.capture([],{normal:true}).result.success,true);
}
console.log('PASS game440 counter, cancellation, 202 pool selections, 180 throw comparisons, capture gates, offline pause/resume and repeat');
