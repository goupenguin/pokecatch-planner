'use strict';
// Real worker scripts and reward settlement, with no waiting between work slices.
// --full uses the large synthetic box and all 114 events instead of a short smoke run.
// Add --compare-change for an independent second run after a harmless capture.
// --bloc-refresh checks one block case against a fresh worker after each change.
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
let starts=0,stops=0,trials=0,reads=0,writes=0,boxes=0,events=0,blocHits=0;
if(process.argv.includes('--640')||process.argv.includes('--641')){
  snap.client640=true;
  if(process.argv.includes('--641'))snap.client641=true;
  PCB.useClient736(snap);PCF.useClient736(snap);PCC.setTiers(null,undefined,snap);
}
function runner(){
  const {parentPort,workerData:{dir,file,now}}=require('node:worker_threads');
  global.self=global;global.postMessage=m=>parentPort.postMessage(m);
  global.importScripts=(...files)=>files.forEach(f=>require('node:vm').runInThisContext(require('node:fs').readFileSync(dir+'/'+f,'utf8'),{filename:f}));
  global.fetch=async file=>({ok:true,json:async()=>JSON.parse(require('node:fs').readFileSync(dir+'/'+file))});
  Date.now=()=>now;global.onmessage=null;
  require(dir+'/'+file);
  if(file==='candy-worker.js'){
    const game=require('node:vm').runInThisContext('giantEngine.Adventure'),start=game.startTower;
    let n=0;
    game.startTower=function(...args){n++;return start.apply(this,args)};
    global.postMessage=m=>{
      if(!m.partial){m.actualTrials689=n;n=0}
      parentPort.postMessage(m);
    };
  }
  parentPort.on('message',data=>global.onmessage({data}));
}
function makeWorker(file){
  starts++;
  const w=new Worker('('+runner+')()',{eval:true,workerData:{dir,file,now}});
  const port={postMessage(m){
    if(m.night689){events++;if(m.snap?.mons)boxes++}
    w.postMessage(m);
  },terminate(){stops++;return w.terminate()}};
  w.on('error',err=>{console.error(err);port.onerror?.(err)});w.on('message',data=>{
    if(data.res?.reused752)blocHits++;
    if(data.actualTrials689!==undefined){trials+=data.actualTrials689;delete data.actualTrials689}
    port.onmessage?.({data});
  });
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
    // The reference replay must not see the overnight comparisons.
    const exact=await V.replay416(job,res,12,{...opts,store:{get:async()=>({})},refine448:true,joint453:true});
    const take=e=>e.rows.map(x=>[x.team.map(m=>m.u),x.floors,x.receipts,x.score,x.pay]);
    assert.deepEqual(json(take(hit.exact)),json(take(exact)));
  }
}
async function archives689(which,raw,morning){
  const {gzipSync,gunzipSync}=require('node:zlib'),card=raw.saved,archive=card.trials689;
  const unpack=data=>JSON.parse(gunzipSync(Buffer.from(data,'base64')));
  const pack=value=>gzipSync(JSON.stringify(value)).toString('base64');
  const records=unpack(archive.data);
  assert.ok(records.length>1&&records.length<=512&&archive.data.length<=65536);
  assert.ok(records.every(row=>Object.keys(row).every(k=>['key','floors','receipts','source450','doubles'].includes(k))));
  const then=now;
  now=morning.reset+10000;
  const job=live(which),team=raw.entry.exact.rows[0].team;
  const cp=PCF.replay404(job.snap,team,job.day,job.arg,12);
  const rec=records.find(row=>row.key===cp.key);
  assert.ok(rec,'winning team must be in overnight history');
  const manual=async (n,cached,expected,existing)=>{
    const target={team},before=trials;
    const get=keys=>Array.isArray(keys)?{[cp.name]:existing}:{[keys]:{trials689:cached}};
    await V.replay416(job,null,n,{...opts,trialTeams:[target],store:{get}});
    assert.equal(trials-before,expected,'actual battles in '+n+' trials');
    return [target.floors,target.receipts,target.score,target.pay];
  };
  const fast=await manual(12,archive,0);
  for(const n of [32,256])assert.deepEqual(await manual(n,archive,n-12),await manual(n,null,n));
  for(const cached of [
    {...archive,scope:archive.scope+'-stale'},{...archive,data:'*'},
    {...archive,data:pack('x'.repeat(2*1024*1024))},
    {...archive,data:pack([{...rec,receipts:rec.receipts.map(x=>({...x,'rare-candy':-1}))}])}
  ])assert.deepEqual(await manual(12,cached,12),fast);
  const early={...rec,floors:rec.floors.slice(0,4),receipts:rec.receipts.slice(0,4)};
  assert.deepEqual(await manual(12,archive,0,early),fast);
  const deeper=await manual(32,null,32);
  assert.deepEqual(await manual(32,archive,0,{...rec,floors:deeper[0],receipts:deeper[1]}),deeper);
  now=then;
  console.log('PASS NIGHT-UG689-U verified manual 12/32/256, larger and smaller histories, quota, corrupt receipt, gzip, scope');
}
async function refresh689(){
  const morning=V.nightItem689(snap),which=V.nightCases689(morning,null)[0];
  assert.equal(which.kind,'candy');
  const run=async (s,options={})=>{
    const abort=new AbortController(),begin=performance.now(),before=trials;
    const conf={...opts,signal:abort.signal,resume:{},bosses:null,...options};
    const backend=conf.store;
    let saved;
    conf.store={...backend,set:async patch=>{
      await backend.set(patch);
      saved=Object.values(patch)[0];abort.abort();
    }};
    await assert.rejects(V.warmNight689(V.nightItem689(s),conf),/night expired|interrupted/);
    assert.ok(saved?.data);
    const entry=JSON.parse(require('node:zlib').gunzipSync(Buffer.from(saved.data,'base64')));
    assert.equal(entry.res.kind,'candy');
    const ms=Math.round(performance.now()-begin);
    const count=trials-before;
    console.log('refresh',count,'trials',ms,'ms',Buffer.byteLength(JSON.stringify(saved)),'bytes');
    return {entry,count,ms,saved};
  };
  const base=await run(snap);
  if(process.argv.includes('--archive')){
    let attempts=0;
    const quota=await run(snap,{store:{get:async()=>({}),set:async patch=>{
      if(++attempts===1){assert.ok(Object.values(patch)[0].trials689);throw Error('full')}
    }}});
    assert.equal(attempts,2);assert.equal(quota.saved.trials689,undefined);
    assert.deepEqual(base.entry,quota.entry);
    return archives689(which,base,morning);
  }
  const next=structuredClone(snap);
  const bench={u:'tiny',i:10,l:1,r:0,s:0,w:'box',x:0};
  next.mons.push(bench);
  assert.notEqual(V.nightItem689(next).key,morning.key);
  const after=await run(next);
  assert.notEqual(base.entry.key,after.entry.key);
  assert.ok(base.count>0);
  assert.equal(after.count,0,'unrelated new member replayed unchanged candy teams');
  const cold=await run(next,{store:{get:async()=>({}),set:async()=>{}}});
  assert.equal(cold.count,base.count);
  assert.deepEqual(after.entry,cold.entry);
  const promoted=structuredClone(next);
  const active=after.entry.exact.rows[0].team[0].u;
  const mon=promoted.mons.find(m=>m.u===active);
  assert.ok(mon);
  mon.l-=3;
  const delta=await run(promoted);
  assert.ok(delta.count>0,'changed member must be simulated');
  const all=await run(promoted,{store:{get:async()=>({}),set:async()=>{}}});
  assert.deepEqual(delta.entry,all.entry);
  const foreign={...promoted,seed:{id:'unrelated',since:9}};
  const other=await run(foreign);
  assert.ok(other.count>0);
  console.log('PASS NIGHT-UG689-U fresh rankings, verified teams, changed member, new owner');
}
async function blocRefresh752(){
  const {gunzipSync}=require('node:zlib');
  const box={...snap,candy:{run:{}}},bosses=D.bloc.bosses;
  const unpack=card=>JSON.parse(gunzipSync(Buffer.from(card.data,'base64')));
  async function run(input,old,expectHit=false,mode=''){
    const signal=new AbortController(),before=blocHits;
    let saved,attempts=0;
    const storage={get:async keys=>Object.fromEntries([keys].flat().map(name=>[name,name.includes('_advice_')?undefined:old])),set:async patch=>{
      attempts++;
      const [card,advice]=Object.values(patch);
      if(mode==='quota'&&attempts===1){assert.ok(card.rank752);throw Error('full')}
      saved={card,entry:unpack(card),advice:unpack(advice)};
      signal.abort();
    }};
    const rest=async()=>{if(mode==='cancel')signal.abort()};
    await assert.rejects(V.warmNight689(V.nightItem689(input),{...opts,resume:{},store:storage,
      bosses,signal:signal.signal,rest}),/night expired|interrupted/);
    assert.equal(blocHits-before,+expectHit);
    assert.equal(attempts,mode==='quota'?2:mode==='cancel'?0:1);
    if(mode!=='cancel')assert.equal(!!saved?.card.rank752,mode!=='quota');
    return saved;
  }
  const base=await run(box),next=structuredClone(box);
  next.mons.push({u:'tiny',i:10,l:1,r:0,s:0,w:'box',x:0});
  const hit=await run(next,base.card,true),cold=await run(next);
  assert.notEqual(hit.entry.key,base.entry.key);
  assert.deepEqual(hit,cold);
  assert.equal(hit.entry.summary689.rows.length,6);
  const active=hit.entry.res.now.team[0].u;
  for(const change of [{l:1},{w:'pension'},{b:['tackle']},{taste:{h:'spa',up:{spd:20}}}]){
    const changed=structuredClone(next);
    Object.assign(changed.mons.find(m=>m.u===active),change);
    assert.deepEqual(await run(changed,base.card),await run(changed));
  }
  const missing=hit.entry.res.sources.concat(hit.entry.res.rows).find(x=>!x.now);
  assert.ok(missing);
  const captured={...next,mons:next.mons.concat({u:'wanted',i:missing.i,l:1,r:0,s:missing.s,w:'box',x:0})};
  assert.deepEqual(await run(captured,base.card),await run(captured));
  for(const change of [{seed:{id:'other',since:9}},{client640:!box.client640},{dexShiny:[]},
    {eventTeams:{bloc:hit.entry.res.now.team.map(m=>m.u).reverse()}}])await run({...next,...change},base.card);
  global.chrome={runtime:{getManifest:()=>({version:'new-release'})}};
  try{await run(next,base.card)}finally{delete global.chrome}
  const then=now;
  now+=2*86400000; // the same storage slot on a different game day
  try{await run(next,base.card)}finally{now=then}
  for(const bad of [{rank752:undefined},{data:'*'},{id:'foreign'},{rank752:{...base.card.rank752,key:'stale'}}])
    assert.deepEqual(await run(next,{...base.card,...bad}),cold);
  const quota=await run(next,base.card,true,'quota');
  assert.deepEqual(quota.entry,cold.entry);
  assert.deepEqual(quota.advice,cold.advice);
  assert.equal(await run(next,base.card,true,'cancel'),undefined);
  console.log('PASS PERF752 full rankings, same results, training, party, account, rules, day, version, dex, corruption, quota and cancellation');
}
async function compareChange689(night,bosses){
  const original=snap.mons,saved=structuredClone(rows);
  const {createHash}=require('node:crypto'),{gunzipSync}=require('node:zlib');
  snap.mons=original.concat({u:'tiny',i:10,l:1,r:0,s:0,w:'box',x:0});
  const changed=V.nightItem689(snap);
  assert.notEqual(changed.key,night.key);
  async function run(tag){
    const then=performance.now(),before=trials;
    assert.equal(await V.warmNight689(changed,{...opts,bosses,resume:{}}),true);
    const count=trials-before,ms=Math.round(performance.now()-then);
    console.log(tag,count,'trials',ms,'ms');
    const digest=Object.fromEntries(Object.entries(rows).map(([k,v])=>[k,
      createHash('sha256').update(gunzipSync(Buffer.from(v.data,'base64'))).digest('hex')]));
    return {digest,count};
  }
  const before=blocHits,hit=await run('reused');
  assert.equal(hit.count,0);
  assert.equal(blocHits-before,96);
  for(const key of Object.keys(rows))delete rows[key];
  const cold=await run('independent');
  assert.equal(blocHits-before,96);
  assert.ok(cold.count>0);assert.equal(Object.keys(cold.digest).length,115);
  assert.deepEqual(hit.digest,cold.digest);
  for(const key of Object.keys(rows))delete rows[key];
  Object.assign(rows,saved);snap.mons=original;
}
async function growth689(){
  const bosses=D.bloc.bosses,slots=[],sent=[],cases=V.nightCases689(V.nightItem689(snap),bosses);
  const firstCandy=cases.findIndex(j=>j.kind==='candy');
  const limit=full?cases.length:firstCandy+3,begin=performance.now();
  const before=structuredClone(snap),middle=structuredClone(snap);
  before.mons[0].l=99;
  before.mons[1].l=middle.mons[1].l=99;
  const first=V.nightItem689(before),second=V.nightItem689(middle),latest=V.nightItem689(snap);
  const expOnly=structuredClone(snap);expOnly.mons[4].x++;
  const valid=()=>true,abort=new AbortController();
  const conf={...opts,bosses,signal:abort.signal,valid,resume:{},makeWorker(file){
    const worker=makeWorker(file),post=worker.postMessage;
    worker.postMessage=m=>{
      if(m.night689){
        sent.push(m.nightKey689);
        if(sent.length===1)valid.item=second;
        if(sent.length===2)valid.item=latest;
        if(sent.length===3)valid.item=V.nightItem689(expOnly);
      }
      return post(m);
    };
    return worker;
  },store:{...store,set:async patch=>{
    slots.push(Object.keys(patch)[0]);await store.set(patch);
    if(!full&&slots.length===limit)abort.abort();
  }}};
  const work=V.warmNight689(first,conf);
  if(full)assert.equal(await work,true);
  else await assert.rejects(work,/night expired|interrupted/);
  assert.deepEqual(sent,[first.key,second.key,...Array(limit-2).fill(latest.key)]);
  assert.equal(boxes,3);assert.equal(starts,2);assert.equal(stops,2);
  console.log('growth pass',limit,'cards,',boxes,'transfers,',trials,'trials,',Math.round(performance.now()-begin),'ms');
  const then=now;
  now=first.reset+1;
  for(let i=0;i<limit;i++){
    const hit=await V.adoptNight689(live(cases[i]),store,valid);
    assert.equal(!!hit,i>=2,'only exact roster inputs can be adopted, case '+i);
    if(i===3)assert.ok(Array.isArray(hit.summary689?.adv));
  }
  now=then;
  const stop=new AbortController(),read=[],initial=events,oldTrials=trials;
  const refresh=V.warmNight689(latest,{...opts,bosses,resume:{},signal:stop.signal,store:{...store,
    async get(slot){
      // The short run stops before the first unprepared slot. Exercise
      // single-key fallback here and native batch reads in the full pass.
      if(!full&&Array.isArray(slot))throw Error('single key');
      if(!full&&!slot.includes('advice')&&!slots.includes(slot))stop.abort();
      return store.get(slot);
    },
    async set(patch){read.push(Object.keys(patch)[0]);await store.set(patch)}
  }});
  if(full)assert.equal(await refresh,true);
  else await assert.rejects(refresh,/night expired|interrupted/);
  assert.deepEqual(read,slots.slice(0,2));assert.equal(events-initial,2);
  console.log('night growth',slots.length,'cards,',initial,'events,',read.length,'refreshed,',trials-oldTrials,'new trials');
  if(full){
    const {gunzipSync}=require('node:zlib'),{createHash}=require('node:crypto');
    const digests=()=>Object.fromEntries(Object.keys(rows).filter(k=>k.startsWith('pcpNight689_')).map(k=>[k,
      createHash('sha256').update(gunzipSync(Buffer.from(rows[k].data,'base64'))).digest('hex')]));
    const saved=structuredClone(rows),expected=digests(),beforeTrials=trials;
    assert.equal(Object.keys(expected).length,115);
    for(const key of Object.keys(rows))delete rows[key];
    assert.equal(await V.warmNight689(latest,{...opts,bosses,resume:{}}),true);
    assert.deepEqual(digests(),expected);
    console.log('PASS NIGHT689-Y 115 unpacked results vs independent run,',trials-beforeTrials,'trials');
    Object.assign(rows,saved);
  }
  now=first.reset+1;
  for(const i of [0,1,firstCandy,firstCandy+1]){
    const job=live(cases[i]),hit=await V.adoptNight689(job,store,valid);
    assert.ok(hit);await cold(job,hit);
  }
  console.log('PASS NIGHT689-Y two mid-card level-ups, XP, stale rejection, selective repair, exact teams, rewards and advice');
}
async function resume775(){
  const {gunzipSync}=require('node:zlib'),bosses={[71]:D.bloc.bosses[71]};
  const before=structuredClone(snap);
  before.mons.push({u:'tiny',i:10,l:1,r:0,s:0,w:'box',x:0});
  const next=structuredClone(before);next.mons.at(-1).l++;
  assert.notEqual(V.nightItem689(before).key,V.nightItem689(next).key);
  const resume={},arg=PCF.TYPES[1],matches=k=>k.endsWith('_candy_'+arg+'_');
  const first=PCF.TYPES[0],unpack=v=>JSON.parse(gunzipSync(Buffer.from(v.data,'base64')));
  async function run(input,mode){
    const stop=new AbortController(),start=trials,begin=performance.now();
    let mark,entry;
    await assert.rejects(V.warmNight689(V.nightItem689(input),{...opts,signal:stop.signal,
      bosses:mode==='cold'?null:bosses,resume:mode==='cold'?{}:resume,
      rest:async()=>{if(mode==='pause'&&trials-mark>=240)stop.abort()},
      store:{get:mode==='cold'?async()=>({}):store.get,set:async patch=>{
        const name=Object.keys(patch)[0];
        if(mode!=='cold')await store.set(patch);
        if(name.endsWith('_candy_'+first+'_'))mark=trials;
        if(mode==='block'&&name.includes('_bloc_'))stop.abort();
        if(matches(name)){entry=unpack(patch[name]);stop.abort()}
      }}
    }),/night expired|interrupted|中断/);
    const count=trials-(mark??start);
    console.log('resume',mode,'target',count,'total',trials-start,'ms',Math.round(performance.now()-begin));
    return {count,entry};
  }
  const partial=await run(before,'pause');
  assert.equal(partial.count,240);assert.equal(partial.entry,undefined);
  assert.ok(Object.keys(resume.night.candy.rows).length);
  await run(next,'block');
  const after=await run(next,'resume'),cold=await run(next,'cold');
  assert.ok(after.entry&&cold.entry);
  assert.deepEqual(after.entry,cold.entry);
  assert.equal(after.count+partial.count,cold.count,'unchanged trials replayed after a second interruption');
  assert.equal(starts,stops);
  console.log('PASS NIGHT775-R interrupted factory, level up, second interruption, full receipts');
}
async function restart843(){
  // Drop all in-memory state between launches. Only planner storage survives.
  const next=structuredClone(snap);
  next.mons.push({u:'bench',i:10,l:1,r:0,s:0,w:'box',x:0});
  const run=async(input,mode,db)=>{
    const item=V.nightItem689(input,now,new WeakMap(),'candy');
    assert.ok(item.jobs.candy&&!item.jobs.bloc);
    const stop=new AbortController(),begin=trials;
    let first,stored,attempts=0;
    const storage={
      get:async keys=>Object.fromEntries([keys].flat().map(k=>[k,structuredClone(db[k])])),
      set:async patch=>{
        assert.ok(!Object.keys(patch).some(k=>/Checked|Graduate|Replay404/.test(k)));
        if(patch.pcpNightWork843){
          attempts++;
          if(mode==='quota')throw Error('full storage');
          stored=structuredClone(patch.pcpNightWork843);
        }
        Object.assign(db,structuredClone(patch));
        const slot=Object.keys(patch).find(k=>k.includes('_candy_'));
        if(slot){
          first=JSON.parse(require('node:zlib').gunzipSync(Buffer.from(db[slot].data,'base64')));
          stop.abort();
        }
      }
    };
    const rest=async()=>{if(mode==='pause'&&trials-begin>=384)stop.abort()};
    await assert.rejects(V.warmNight689(item,{...opts,durable:true,signal:stop.signal,resume:{},store:storage,rest}),/night expired|interrupted|中断|已停止/);
    console.log(mode,'trials',trials-begin,'checkpoint writes',attempts);
    return {n:trials-begin,first,stored,attempts};
  };
  const disk={},pause=await run(snap,'pause',disk);
  assert.equal(pause.n,384);assert.equal(pause.first,undefined);
  assert.ok(pause.stored,'need a durable checkpoint before restarting');
  assert.equal(Object.keys(disk).length,1);
  const draft=disk.pcpNightWork843;
  assert.ok(draft.trials689.data.length<=65536);
  const rows=JSON.parse(require('node:zlib').gunzipSync(Buffer.from(draft.trials689.data,'base64')));
  assert.ok(rows.every(r=>r.floors.length===12&&r.receipts.length===12&&!('team'in r)));
  const after=await run(next,'restart',disk);
  assert.equal(disk.pcpNightWork843,null);
  const cold=await run(next,'cold',{});
  assert.deepEqual(after.first,cold.first);
  assert.equal(after.n+rows.length*12,cold.n,'restart must skip exactly the settled lineups');
  assert.ok(after.n<cold.n);
  const corrupt=await run(next,'corrupt',{pcpNightWork843:{trials689:{...draft.trials689,data:'*'}}});
  assert.equal(corrupt.n,cold.n);assert.deepEqual(corrupt.first,cold.first);
  const quota=await run(next,'quota',{});
  assert.equal(quota.n,cold.n);assert.deepEqual(quota.first,cold.first);assert.equal(quota.attempts,1);
  const other=await run({...next,seed:{id:'other',since:1}},'pause',{pcpNightWork843:draft});
  assert.notEqual(other.stored.trials689.scope,draft.trials689.scope);
  assert.equal(starts,stops);
  console.log('PASS NIGHT843 interrupted factory, reload, unchanged battles, owner, quota, corruption, independent rewards');
}
async function main(){
  if(process.argv.includes('--restart'))return restart843();
  if(process.argv.includes('--resume'))return resume775();
  if(process.argv.includes('--growth'))return growth689();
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
  const firstCandy=cases.findIndex(j=>j.kind==='candy');
  assert.equal(firstCandy,96);
  assert.ok(cases.slice(firstCandy).every(j=>j.kind==='candy'));
  const limit=full?114:firstCandy+2;
  const ops={...opts,bosses,signal:abort.signal,store:{...store,set:async patch=>{
    await store.set(patch);
    if(writes===firstCandy)assert.equal(trials,0,'factory must not delay the last block');
    if(writes===limit&&!full)abort.abort();
  }}};
  const split=full&&process.argv.includes('--split');
  const run=async(options)=>{
    if(!split)return V.warmNight689(night,options);
    let hit=true,checkpoints=0;
    const progress={bloc:0,candy:0};
    for(const kind of ['bloc','candy']){
      const item=V.nightItem689(snap,now,new WeakMap(),kind);
      assert.deepEqual(Object.keys(item.jobs),[kind]);
      const other=kind==='bloc'?'candy':'bloc';
      assert.equal(V.nightItem689({...snap,[other]:{run:{mons:['other']}}},now,undefined,kind).key,item.key);
      const result=await V.warmNight689(item,{...options,durable:true,onCard:(k,n,key)=>{
        assert.equal(k,kind);assert.equal(key,item.key);assert.equal(n,k==='bloc'?96:18);progress[k]++;
      },store:{...options.store,set:async patch=>{
        if(patch.pcpNightWork843){checkpoints++;rows.pcpNightWork843=structuredClone(patch.pcpNightWork843);return}
        await options.store.set(patch);
        if(patch.pcpNightWork843===null)delete rows.pcpNightWork843;
      }}});
      if(result!=='hit'){assert.equal(result,true);hit=false}
    }
    assert.deepEqual(progress,{bloc:96,candy:18});
    if(hit)assert.equal(checkpoints,0);
    console.log('split',progress,'checkpoint writes',checkpoints);
    return hit?'hit':true;
  };
  if(full)assert.equal(await run(ops),true);
  else await assert.rejects(run(ops),/night expired|interrupted/);
  assert.equal(starts,split?3:2);assert.equal(stops,starts);
  assert.equal(writes,limit);assert.equal(Object.keys(rows).length,limit+1);
  assert.ok(Object.keys(rows).every(k=>k.startsWith('pcpNight689_')));
  assert.equal(events,limit);assert.equal(boxes,split?2:1);
  console.log('night',{cases:limit,workers:starts,trials,boxes,ms:Math.round(performance.now()-begin),bytes:Buffer.byteLength(JSON.stringify(rows))});
  if(full){
    const hash=require('node:crypto').createHash('sha256');
    for(const k of Object.keys(rows).sort())hash.update(k).update(require('node:zlib').gunzipSync(Buffer.from(rows[k].data,'base64')));
    console.log('unpacked digest',hash.digest('hex'));
    assert.equal(await run({...ops,makeWorker(){throw Error('unexpected worker')}}),'hit');
  }
  assert.equal(starts,split?3:2);
  if(full&&process.argv.includes('--compare-change'))await compareChange689(night,bosses);
  const beforeMorning=starts;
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
    if(samples.filter(s=>s.job.kind===kind).length<2)samples.push({job,hit});
  }
  assert.equal(starts,beforeMorning);
  assert.equal(samples.length,4);
  console.log('morning',{hits:limit,workers:starts-beforeMorning,avgMs:(latency/limit).toFixed(2),reads});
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
(process.argv.includes('--bloc-refresh')?blocRefresh752():
  process.argv.includes('--refresh')||process.argv.includes('--archive')?refresh689():main()).catch(err=>{console.error(err);process.exitCode=1});
