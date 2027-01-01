'use strict';
// Compare against the last release before CF681. Identical 18-type input
// without alternate colors must produce the same complete training output.
const assert=require('node:assert/strict'),fs=require('node:fs'),cp=require('node:child_process');
const {makeSnap,DATA}=require('./candy493.fixture.cjs');
const D={...DATA,endgame565:require('../chrome/data/endgame565.json')};
function load(old){
  const env={};
  for(const name of ['combat-core569','core','calc','bloc','cf','graduation403']){
    const file='chrome/'+name+'.js';
    const src=old&&['core','cf','graduation403'].includes(name)?
      cp.execFileSync('git',['show','85849a45:'+file],{encoding:'utf8',windowsHide:true,maxBuffer:16<<20}):fs.readFileSync(file,'utf8');
    const keys=Object.keys(env);
    new Function('module','self','window','globalThis',...keys,src)(undefined,env,env,env,...keys.map(k=>env[k]));
  }
  env.PCC.setData(D);env.PCB.set(D.bloc);env.PCB.setMoves(D.moves);
  env.PCF.set(D.bloc,D.moves,D.species,D.evo);
  return env;
}
const prior=load(true),current=load(false),snap=makeSnap(),day='2026-12-29';
function compare(arg,delta={}){
  const job={kind:'candy',arg,day,snap,used:0,left:2,...delta};
  const a=prior.PCGraduate.candy(structuredClone(job),D);
  const b=current.PCGraduate.candy(structuredClone(job),D);
  assert.deepEqual(b,a,arg+' unchanged control');
  return a;
}
for(const arg of current.PCF.TYPES)compare(arg);
const ordinary=compare('normal');
for(const delta of [{left:0},{held:[ordinary.search440.team[0]]},{includeFuture:true},{deep:true},
  {picks:['638:1','376:0'],search440:ordinary.search440},{day:'2026-12-21',snap:{...snap,autoSwitch:false}}])compare('normal',delta);
console.log('PASS 6.5.38 unchanged 18 types and six controls');
const team=snap.mons.slice(0,6),ids=team.map(m=>m.u),F=current.PCF;
let checks=0;
for(const chance of [0,.3,1])for(const size of [1,2,5,6]){
  F.DOUBLE=chance;
  const waves=[],batch=F.campBatch637(day,'water',721,waves),units=team.slice(0,size).map(m=>F._ally(m,()=>.2));
  for(const start of [1,5,6,66,121])for(const cap of [1,4,5,9,60,88,300]){
    const want=Array.from({length:12},(_,i)=>F.run(units,day,'water',{waves,safeStart:start,maxDex:721,shift:i/12,sticky:!(i&1),cap}));
    assert.deepEqual(batch(units,start,cap),want);checks++;
  }
}
F.DOUBLE=.3;
console.log('PASS',checks,'camp batches vs individual simulations');
// A changed world-map preference does not affect native candy's automatic switching.
for(const f of [prior.PCF,F]){
  const changed={...snap,autoSwitch:false};
  assert.equal(f.experiment414(changed,team,day,'steel').autoSwitch,true);
  assert.deepEqual(f.experiment414(changed,team,day,'steel'),f.experiment414(snap,team,day,'steel'));
  assert.equal(f.replay404(changed,team,day,'steel',12).key,f.replay404(snap,team,day,'steel',12).key);
}
assert.notEqual(current.PCP.eventSignature(snap,'candy'),prior.PCP.eventSignature(snap,'candy'));
const blocSig=current.PCP.eventSignature(snap,'bloc');
assert.notEqual(blocSig,prior.PCP.eventSignature(snap,'bloc'));
assert.equal(blocSig.replace('|bloc846|','|'),prior.PCP.eventSignature(snap,'bloc'));
assert.equal(F.replay404(snap,team,day,'steel',12).key,prior.PCF.replay404(snap,team,day,'steel',12).key);
console.log('PASS old candy and bloc decisions retired, exact replay inputs retained');
function profile(env){
  let scans=0;
  const box=Array.from({length:1500},(_,i)=>i<6?team[i]:{...snap.mons[6],u:'bench'+i});
  const watch=a=>new Proxy(a,{get(target,k){if(typeof k==='string'&&/^\d+$/.test(k))scans++;return target[k]}});
  const s={...snap,mons:watch(box)},stamp=t=>env.PCP.candyStamp150(t,ids);
  const cold=stamp(s),first=scans;
  assert(cold);
  const start=performance.now(),cpu=process.cpuUsage();
  for(let j=0;j<100;j++)assert.equal(stamp(s),cold);
  const delta=process.cpuUsage(cpu),time=performance.now()-start,warm=scans-first;
  assert.equal(stamp({...s,mons:watch(box.with(0,{...box[0],w:'pension'}))}),null);
  const changed=scans-first-warm;
  assert.notEqual(stamp({...s,mons:box.with(1,{...box[1],r:0})}),cold);
  assert.notEqual(stamp({...s,seed:{...s.seed,id:888}}),cold);
  assert.equal(stamp({...s,money:1,mons:box.with(1,{...box[1],x:123})}),cold);
  const copy=box.slice(),local={...s,mons:copy};assert.equal(stamp(local),cold);
  copy[1]={...copy[1],u:'replacement'};assert.equal(stamp(local),null);
  return {cold:first,warm,changed,wallMs:+time.toFixed(2),cpuMs:(delta.user+delta.system)/1000};
}
const a=profile(prior),b=profile(current);
assert(b.warm<a.warm*.8);
console.log('PASS roster lookups, cold / 100 same-snapshot reads / change',JSON.stringify({previous:a,current:b}));
