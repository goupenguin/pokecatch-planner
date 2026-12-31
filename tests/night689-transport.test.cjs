'use strict';
// A failed worker must not make a subsequent event borrow another box.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const dir=path.resolve(__dirname,'../chrome');
global.self=global.window=global;
for(const f of ['combat-core569','core','calc','bloc','cf','graduation403','grad-view403','idle416'])require(path.join(dir,f+'.js'));
const now=Date.parse('2026-12-31T01:05:00+08:00');Date.now=()=>now;
const snap={client640:true,seed:{id:'worker-a',since:3},story:{unlocked:101,badges:['Maître Hoenn','Maître Kalos']},
  mons:Array.from({length:14},(_,i)=>({u:'x'+i,i:i+1,w:'box',l:85,r:3})),dexShiny:[],dexCaught:[],under:{slots:[]},eventTeams:{},items:{},candy:{run:{}},bloc:{}};
const V=PCGraduateView,night=V.nightItem689(snap),bosses={71:{},59:{}};
const tasks=V.nightCases689(night,bosses);
assert.equal(tasks.length,12);
assert.notEqual(tasks[0].arg,tasks[6].arg);
assert.equal(new Set(tasks.slice(0,6).map(x=>x.arg)).size,1);
assert.equal(new Set(tasks.slice(0,6).map(x=>x.taste)).size,6);
async function run(){
  const messages=[],out=[];
  let failOnce=true,stopped=0,workers=0;
  function create(){
    const which=++workers;
    const port={terminate(){stopped++},postMessage(m){
      messages.push([which,!!m.snap]);
      if(failOnce&&messages.length===2){failOnce=false;port.onerror(Error('forced disconnect'));return}
      port.onmessage({data:{t:'done',res:{kind:m.kind,now:{team:[]},left:m.left,used:m.used}}});
    }};
    return port;
  }
  const rows={},store={get:async keys=>Object.fromEntries([keys].flat().map(key=>[key,rows[key]])),set:async patch=>Object.assign(rows,patch)};
  const options={store,signal:new AbortController().signal,valid:()=>true,bosses,resume:{},url:'base/',rest:async()=>{},makeWorker:create};
  assert.equal(await V.warmNight689(night,options),false);
  assert.equal(messages.length,12);
  assert.deepEqual(messages.slice(0,4),[[1,true],[1,false],[2,true],[2,false]]);
  assert.equal(messages.filter(x=>x[1]).length,2);
  assert.equal(workers,2);assert.ok(stopped>=2);
  const scope={importScripts(){},postMessage:x=>out.push(x),Date,PCP,PCF:{},PCB:{},PCC:{},
    PCGraduate:{bloc:m=>({kind:'bloc',owner:m.snap.seed.id,boxBound:m.box689===m.snap})}};
  scope.self=scope;
  const src=fs.readFileSync(path.join(dir,'evtworker.js'),'utf8');
  vm.runInNewContext(src+'\nloaded=true;base="base/";tables403={shortlist403:{}};',scope,{filename:'evtworker.js'});
  const first={...tasks[0],base:'base/',graduate403:true,nightKey689:night.key};
  const again={...first,snap:undefined};
  async function run(m){
    await scope.onmessage({data:structuredClone(m)});return out.pop();
  }
  async function bind(){
    assert.equal((await run(first)).res.owner,'worker-a');
    assert.equal((await run(again)).res.boxBound,true);
  }
  assert.equal((await run(again)).t,'fail');
  for(const invalid of [{base:'other/'},{day:'2027-01-03'},{nightKey689:'other-key'},{night689:'2026-12-28'},{night689:null},{graduate403:false}]){
    await bind();
    assert.equal((await run({...again,...invalid})).t,'fail');
    assert.equal((await run(again)).t,'fail');
  }
  await bind();
  assert.equal((await run({...first,nightKey689:'b',snap:{...snap,seed:{...snap.seed,id:'worker-b'}}})).res.owner,'worker-b');
  assert.equal((await run(again)).t,'fail');
  console.log('PASS NIGHT-UG689-S worker reload, immutable input, day, account, source, role and base');
}
function compare(){
  const D=Object.fromEntries(['bloc','moves'].map(k=>[k,require('../chrome/data/'+k+'.json')]));
  function engine(){
    const w={n:0},scope={PCPCombatCore569};
    const src=fs.readFileSync(path.join(dir,'bloc.js'),'utf8'),hook='function unit(m,shb,btypes){';
    assert.equal(src.split(hook).length,2);
    new Function('self','window','globalThis','tally',src.replace(hook,hook+'tally.n++;'))(scope,scope,scope,w);
    const b=scope.PCB;
    b.set(structuredClone(D.bloc));b.setMoves(structuredClone(D.moves));return {w,b};
  }
  const old=engine(),fast=engine();
  const mons=Array.from({length:1544},(_,j)=>({u:'x'+j,i:j*317%721+1,w:'box',l:65+j%36,r:j%6,s:j%3===0,
    b:j%7===0?['tackle']:[],taste:{h:'spe',up:{atk:7.5,spa:15}}}));
  let count=0;
  for(const modern of [true,false,true]){
    for(const model of [old,fast])model.b.useClient736({client640:modern});
    const box={...snap,client640:modern,mons};
    const tasks=V.nightCases689(V.nightItem689(box),Object.fromEntries(Object.keys(D.bloc.bosses).slice(0,3).map(k=>[k,true])));
    for(const task of tasks){
      const go=({b},share)=>{
        const bonus=m=>m.i%3===0?.08:.1,box689=share?box:undefined;
        const best=(xs,o)=>b.best(task.arg,task.taste,xs,bonus,{...o,box689});
        const rank=best(mons,{rankOnly:true});
        const opts={owner:'synthetic',today:task.day,attempt:1};
        const pick=best(rank.slice(0,36),{...opts,cand:10});
        const summary=best(mons,{...opts,cand:14});
        return [rank.map(m=>m.u),pick.team.map(m=>m.u),pick.res,summary.team.map(m=>m.u),summary.res];
      };
      assert.deepEqual(go(fast,true),go(old,false));count++;
    }
  }
  assert.equal(count,54);
  assert.ok(fast.w.n<old.w.n*.1);
  console.log('PASS NIGHT-UG689-S',count,'boss and taste comparisons, unit builds',old.w.n,'to',fast.w.n);
}
run().then(compare).catch(e=>{console.error(e);process.exitCode=1});
