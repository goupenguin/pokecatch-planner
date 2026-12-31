'use strict';
// Count local storage round trips independently of worker scheduling. Actual
// compressed rewards, cold replays and mid-card changes run in night689.test.
const assert=require('node:assert/strict'),path=require('node:path');
const dir=path.resolve(process.env.CHROME515||'chrome');
global.self=global.window=global;
for(const name of ['combat-core569','core','calc','bloc','cf','graduation403','grad-view403','idle416'])require(dir+'/'+name+'.js');
const V=PCGraduateView,bosses=require(dir+'/data/bloc.json').bosses;
const t=Date.parse('2026-12-30T23:05:00+08:00');
Date.now=()=>t;
const base={client640:true,seed:{id:'fixture',since:11},story:{unlocked:101,badges:['Maître Hoenn','Maître Kalos']},
  mons:Array.from({length:1544},(_,i)=>({u:'u'+i,i:i%720+1,w:'box',l:50,r:2,x:i%20})),
  dexCaught:[],dexShiny:[],eventTeams:{},candy:{},bloc:{},under:{slots:[]}};
Object.assign(base.mons[1],{td:2});base.mons[6].pickType735=true;base.mons[9].protected=true;base.mons[51].link89=true;

function updates(){
  let reads=0;
  const observed=rows=>new Proxy(rows,{get(a,k,r){if(typeof k==='string'&&/^\d+$/.test(k))reads++;return Reflect.get(a,k,r)}});
  const boxes=new WeakMap();
  let s={...base,mons:observed(base.mons)};
  const prepare=s=>V.nightItem689(s,t,boxes);
  const first=prepare(s);
  const compare=()=>{
    const fast=prepare(s),count=reads;
    const exact=V.nightItem689({...s,mons:[...s.mons]},t);
    assert.deepEqual([fast.key,fast.reserved,fast.nightScope689],[exact.key,exact.reserved,exact.nightScope689]);
    return {fast,count};
  };
  const change=(index,patch)=>{
    const prev=s.mons,mon={...prev[index],...patch},rows=prev.slice();
    rows[index]=mon;s={...s,mons:observed(rows)};
    PCP.resetBox672(s.mons,prev,[[index,mon]]);
    reads=0;
  };
  let total=0;
  for(let i=1;i<=24;i++){
    change(100+i,{x:i});
    const {fast,count}=compare();
    total+=count;
    assert.equal(fast.key,first.key);
    assert.equal(fast.nightScope689,first.nightScope689);
  }
  console.log('XP refresh: 24 snapshots,',total,'row reads during preparation');
  if(!process.argv.includes('--baseline'))assert.equal(total,0);
  for(const [index,patch] of [[1,{td:0}],[6,{pickType735:false}],[9,{protected:false}],[51,{link89:false}],[55,{l:80}],[30,{w:'candy'}]]){
    const prior=prepare(s);change(index,patch);
    const {fast}=compare();
    assert.ok(fast.nightScope689!==prior.nightScope689||fast.key!==prior.key);
  }
  for(const patch of [{eventTeams:{candy:['u1']}},{under:{slots:[{mons:['u2']}]}},{seed:{id:'other',since:2}},{client640:false}]){
    const prior=prepare(s);
    s={...s,...patch};const {fast}=compare();
    assert.notEqual(fast.nightScope689,prior.nightScope689);
  }
  const mutable=structuredClone(base),old=V.nightItem689(mutable,t);
  mutable.mons[0].protected=true;
  assert.notEqual(V.nightItem689(mutable,t).nightScope689,old.nightScope689);
}
async function read(s,mode=''){
  const item=V.nightItem689(s,t),jobs=V.nightCases689(item,bosses);
  const parity=(Date.parse(item.day+'T00:00Z')/86400000)&1;
  const key=(kind,arg,taste)=>['pcpNight689',parity,kind,arg,taste].join('_');
  // Match the published cache format. No card is deserialized by this probe.
  const rows={},prefix='2|local|'+item.day+'|';
  for(const j of jobs)rows[key(j.kind,j.arg,j.taste)]={id:prefix+V.signature(j)+'|',data:'opaque'};
  if(item.jobs.bloc)rows[key('bloc','advice','')]={id:prefix+PCP.eventSignature(s,'bloc',undefined,item.day),data:'opaque'};
  let reads=0,multi=0,computed=0,sets=0;
  const cancel=new AbortController();
  const store={async get(keys){
    reads++;
    if(Array.isArray(keys)){
      multi++;
      assert.ok(keys.length>0&&keys.length<=12);
      if(mode==='fail')throw Error('batch read unavailable');
      if(mode==='cancel')cancel.abort();
    }
    return Object.fromEntries([keys].flat().map(k=>[k,rows[k]]));
  },async set(){sets++}};
  const opts={store,bosses,signal:cancel.signal,valid:()=>true,resume:{},makeWorker(){computed++;throw Error('unexpected worker')},rest:async()=>{}};
  const result=V.warmNight689(item,opts);
  if(mode==='cancel')await assert.rejects(result,/night expired|interrupted/);
  else assert.equal(await result,'hit');
  assert.equal(computed,0);assert.equal(sets,0);
  console.log(jobs.length,mode||'ready','storage',reads,'of which batched',multi);
  if(process.argv.includes('--baseline'))return;
  if(mode==='fail')assert.equal(multi,1);
  else if(mode==='cancel')assert.equal(reads,2);
  else assert.ok(reads<=Math.ceil(jobs.length/12)+Number(!!item.jobs.bloc));
}
(async()=>{
  updates();
  for(const s of [base,{...base,candy:{run:{}}},{...base,bloc:{run:{}}}])await read(s);
  if(!process.argv.includes('--baseline')){
    await read(base,'fail');await read(base,'cancel');
    console.log('PASS NIGHT689-Z storage, interruption, roster, loans, selection, owner and both rules');
  }
})().catch(e=>{console.error(e);process.exitCode=1});
