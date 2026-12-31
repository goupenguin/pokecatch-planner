'use strict';
// Real worker scripts and reward settlement, with no waiting between work slices.
// --full uses the large synthetic box and all 114 events instead of a short smoke run.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{Worker}=require('node:worker_threads');
const dir=path.resolve(process.env.CHROME515||'chrome');
global.self=global.window=global;
for(const f of ['combat-core569','core','calc','bloc','cf','graduation403','grad-view403','idle416','view140'])require(dir+'/'+f+'.js');
const D=Object.fromEntries('species ug rewards story xp live taste evo bloc moves shortlist403 whole403 endgame565 candy-best'.split(' ').map(n=>[n,require(dir+'/data/'+n+'.json')]));
PCC.setData(D);PCB.set(D.bloc);PCB.setMoves(D.moves);PCF.set(D.bloc,D.moves,D.species,D.evo);
const V=PCGraduateView,full=process.argv.includes('--full');
let now=Date.parse('2026-12-29T00:00:00+08:00');
Date.now=()=>now;
const mons=Array.from({length:full?1544:60},(_,j)=>({u:'u'+j,i:1+j*317%721,s:+(j%3===0),l:j<90?100:45+j%55,r:j<60?5:j%5,
  w:j>=100&&j<106?'team':'box',x:0,taste:j<90?{n:3,h:'spe',up:{atk:20},sw:{}}:null}));
const snap={seed:{id:'fixture689',since:1700000000000},lastTick:now,dexCaught:Array.from({length:721},(_,i)=>i+1),dexShiny:mons.filter(m=>m.s).map(m=>m.i),
  mons,team:mons.slice(100,106).map(m=>m.u),story:{unlocked:101,chapter:100,badges:['Maître Hoenn','Maître Kalos']},under:{slots:[]},eventTeams:{},items:{},candy:{},bloc:{},buddy:mons[0].u};
let starts=0,stops=0,trials=0,reads=0,writes=0,boxes=0,events=0;
if(process.argv.includes('--640')){
  snap.client640=true;
  PCB.useClient736(snap);PCF.useClient736(snap);PCC.setTiers(null,undefined,snap);
}
function runner(){
  const {parentPort,workerData:{dir,file,now}}=require('node:worker_threads');
  global.self=global;global.postMessage=m=>parentPort.postMessage(m);
  global.importScripts=(...files)=>files.forEach(f=>require('node:vm').runInThisContext(require('node:fs').readFileSync(dir+'/'+f,'utf8'),{filename:f}));
  global.fetch=async file=>({ok:true,json:async()=>JSON.parse(require('node:fs').readFileSync(dir+'/'+file))});
  Date.now=()=>now;global.onmessage=null;
  require(dir+'/'+file);parentPort.on('message',data=>global.onmessage({data}));
}
function makeWorker(file){
  starts++;
  const w=new Worker('('+runner+')()',{eval:true,workerData:{dir,file,now}});
  const port={postMessage(m){
    if(m.experiment)trials+=m.experiment.paired403;
    if(m.night689){events++;if(m.snap?.mons)boxes++}
    w.postMessage(m);
  },terminate(){stops++;return w.terminate()}};
  w.on('error',err=>{console.error(err);port.onerror?.(err)});w.on('message',data=>port.onmessage?.({data}));
  return port;
}
const rows={},store={get:async keys=>{reads++;return Object.fromEntries([keys].flat().map(k=>[k,rows[k]]))},
  set:async patch=>{writes++;Object.assign(rows,structuredClone(patch))},remove:async keys=>[keys].flat().forEach(k=>delete rows[k])};
const opts={store,makeWorker,url:'data/',signal:new AbortController().signal,resume:{},valid:()=>true,rest:async()=>{}};
const json=x=>JSON.parse(JSON.stringify(x));
function live(event){
  const {kind,arg,taste,day}=event;
  const program8={day,candy:kind==='candy'?arg:'rock',bloc:kind==='bloc'?{boss:arg,taste}:{boss:71,taste:'atk'}};
  const input=structuredClone({...snap,program8,lastTick:now,money:41});
  input.mons[2].x++;
  return PCInvestView.request(kind,input);
}
async function cold(job,hit){
  const {kind,arg,taste,day,snap}=job;
  const res=PCGraduate[kind]({...job,boss:+arg,picks:[],deep:false},D);
  const view=r=>[r.now.team.map(m=>m.u),r.now.score,r.now.got,r.now.rb,r.rows.map(x=>[x.key,x.score,x.gain]),r.joint.map(x=>x.gain)];
  assert.deepEqual(json(view(hit.res)),json(view(res)));
  if(kind==='bloc'){
    const worker=makeWorker('evtworker.js'),sh=PCC.shinyCtx(snap);
    worker.postMessage({t:'data',bloc:D.bloc,moves:D.moves});
    const tastes=['atk','def','spa','spd','spe','all'].map(k=>[k]);
    const data=await PCPIdle416.execute(()=>worker,'evtworker.js',{t:'blocSummary581',bid:arg,taste,today:day,attempt:1,
      owner:PCP.ugOwner(snap),client640:snap.client640,mons:snap.mons,tastes,bonus:Object.fromEntries(snap.mons.map(m=>[m.u,sh.bonus(m)||0]))},opts.signal);
    assert.deepEqual(json(hit.summary689),json(data.r));
  }else{
    const exact=await V.replay416(job,res,12,{...opts,refine448:true,joint453:true});
    const take=e=>e.rows.map(x=>[x.team.map(m=>m.u),x.floors,x.receipts,x.score,x.pay]);
    assert.deepEqual(json(take(hit.exact)),json(take(exact)));
  }
}
async function main(){
  const night=V.nightItem689(snap),bosses=D.bloc.bosses;
  const cases=V.nightCases689(night,bosses);
  assert.equal(cases.length,114);assert.equal(new Set(cases.map(j=>[j.kind,j.arg,j.taste].join())).size,114);
  assert.equal(cases.filter(j=>j.kind==='candy').length,18);
  assert.equal(PCP.ugDate(night.reset-1),PCP.ugDate());assert.equal(PCP.ugDate(night.reset),night.day);
  for(const hour of ['2026-03-29T00:10:00+01:00','2026-10-25T00:10:00+02:00']){
    const t=Date.parse(hour),n=V.nightItem689(snap,t);
    assert.notEqual(n.day,PCP.ugDate(t));assert.equal(n.day,PCP.ugDate(n.reset));
  }
  assert.equal(V.nightItem689({...snap,lockOnly:true}),undefined);
  assert.equal(V.nightItem689({...snap,bloc:{run:{}},candy:{run:{}}}),undefined);
  assert.equal(await V.adoptNight689(cases[0],store,opts.valid),undefined);
  const begin=performance.now(),abort=new AbortController();
  const limit=full?114:4;
  const ops={...opts,bosses,signal:abort.signal,store:{...store,set:async patch=>{
    await store.set(patch);if(writes===limit&&!full)abort.abort();
  }}};
  if(full)assert.equal(await V.warmNight689(night,ops),true);
  else await assert.rejects(V.warmNight689(night,ops),/night expired|interrupted/);
  assert.equal(starts,2);assert.equal(stops,starts);
  assert.equal(writes,limit);assert.equal(Object.keys(rows).length,limit+1);
  assert.ok(Object.keys(rows).every(k=>k.startsWith('pcpNight689_')));
  assert.equal(events,limit);assert.equal(boxes,1);
  console.log('night',{cases:limit,workers:starts,trials,boxes,ms:Math.round(performance.now()-begin),bytes:Buffer.byteLength(JSON.stringify(rows))});
  if(full)assert.equal(await V.warmNight689(night,{...ops,makeWorker(){throw Error('unexpected worker')}}),'hit');
  assert.equal(starts,2);
  now=night.reset+10000;
  let latency=0;
  const samples=[];
  for(const record of cases.slice(0,limit)){
    const job=live(record),{kind,snap,arg,taste}=job,proof='pcpChecked403_'+kind;
    const a=performance.now(),hit=await V.adoptNight689(job,store,opts.valid);
    latency+=performance.now()-a;
    assert.ok(hit,[kind,arg,taste].join());
    const checked=PCP.checkedTeam403(snap,kind,arg,taste,rows[proof]);
    assert.ok(checked);
    if(kind==='candy')assert.equal(checked.trials314,12);
    else assert.ok(hit.summary689?.rows.length===6&&Array.isArray(hit.summary689.adv));
    const n=writes;
    assert.equal(await V.precompute416(job,{...opts,makeWorker:()=>assert.fail('warm worker')}),'hit');
    assert.equal(n,writes);
    if(samples.length<4)samples.push({job,hit});
  }
  console.log('morning',{hits:limit,workers:starts-2,avgMs:(latency/limit).toFixed(2),reads});
  for(const {job,hit} of samples){
    const {kind,snap}=job,proof='pcpChecked403_'+kind,slot='pcpGraduate403_'+kind;
    const copy=structuredClone(snap);
    copy.mons[0].l--;copy.mons[0].w='pension';
    for(const changed of [{...job,snap:copy},{...job,used:1},{...job,arg:'mismatch'},{...job,includeFuture:true},
      {...job,snap:{...snap,seed:{...snap.seed,id:'second'}}},{...job,snap:{...snap,program8:null}}]){
      assert.equal(await V.adoptNight689(changed,store,opts.valid),undefined);
    }
    delete rows[slot];delete rows[proof];
    const count=writes;
    let valid=0;
    assert.ok(!await V.adoptNight689(job,store,()=>++valid<3));
    assert.equal(writes,count);
    assert.equal(await V.precompute416(job,{...opts,makeWorker:()=>assert.fail('replayed')}),'hit');
    assert.equal(writes,count+1);
    delete rows[proof];
    assert.ok(await V.adoptNight689(job,store,opts.valid));assert.ok(rows[proof]);
    assert.equal(writes,count+2);
    await cold(job,hit);
  }
  console.log('PASS NIGHT689 live team order, rewards, summaries, advice, expiry, account, attempt, restored proof, cancellation');
}
main().catch(err=>{console.error(err);process.exitCode=1});
