'use strict';
// Exercise the content-script callback with frozen worker replies, including
// stale replies, old bases, a real XP change, reordering and account changes.
const assert=require('node:assert/strict'),fs=require('node:fs'),cp=require('node:child_process');
function harness(text){
  const body=text.slice(text.indexOf('function saveResult(m){'),text.indexOf('function useSaveFallback()'));
  assert(body.includes('m.delta.ref')&&body.includes('saveApplied=m.id'));
  const realm={};
  new Function('self','globalThis',fs.readFileSync('chrome/core.js','utf8'))(realm,realm);
  return new Function('CustomEvent','PCP',String.raw`
    let saveTimer97,saveBusy=true,savePending,saveCurrent,saveApplied=0,saveSequence=0,saveFallback=false,
      saveFailures20=0,saveError20='',failedRaw200,failCount200,paused=false,pureAFK=false,nightStats={},
      saveObject,saveSnapshot,saveReason,saveSig,saveCalcSig,saveWild,saveLv,saveLvObservation,quietTeam34,
      boxRevision522=0,lockBase=null,saveRaw,events=0,resync=0,feedBusy576=false,deferredSaveReady680=false;
    const window={dispatchEvent:e=>{events++}},eggSource422=s=>s,undergroundSnap106=s=>({...s});
    const offerSave=(why,force)=>{if(why!=='resync'||!force)throw Error(why);resync++};
    ${body}
    return (id,ref,changes=[],box=null,owner=1,late=0)=>{
      saveSequence=id+late;saveCurrent={id};saveBusy=true;
      const delta=ref&&Object.freeze({ref,changes:Object.freeze(changes)});
      const snapshot=Object.freeze({seed:{id:owner},money:id,mons:box||undefined});
      saveResult(Object.freeze({type:'result',id,delta,snapshot,save:{},wild:{n:id}}));
      return {snap:saveSnapshot,events,resync,boxRevision522,saveApplied,saveWild};
    };
  `)(class{},realm.PCP);
}
function play(code){
  const send=harness(code);
  let copies=0;
  const box=Array.from({length:1200},(_,u)=>Object.freeze({u,i:u%500,x:10}));
  box[Symbol.iterator]=function(){copies++;return Array.prototype.values.call(this)};
  const initial=send(1,null,[],Object.freeze(box));let carried=0;
  for(let id=2;id<=101;id++){
    const r=send(id,id-1);
    if(r.snap.mons===box)carried++;
    assert.notEqual(r.snap,initial.snap);assert.equal(r.snap.mons[4].x,10);
    assert.equal(r.snap.money,id);assert.equal(r.events,id);assert.equal(r.saveWild.n,id);
    assert.equal(r.boxRevision522,1);
  }
  const xp=send(102,101,[[4,Object.freeze({...box[4],x:11})]]);
  assert.notEqual(xp.snap.mons,box);assert.equal(xp.snap.mons[4].x,11);assert.equal(box[4].x,10);
  assert.equal(xp.boxRevision522,2);
  const swap=send(103,102,[[0,box[1]],[1,box[0]]]);
  assert.equal(swap.snap.mons[0].u,1);assert.equal(xp.snap.mons[0].u,0);
  assert.equal(send(104,102).resync,1);
  assert.equal(send(105,103,[],null,1,1).saveApplied,103);
  const other=send(106,null,[],Object.freeze([{u:4,x:5}]),2);
  assert.equal(other.snap.seed.id,2);assert.equal(other.snap.mons.length,1);
  return {copies,carried};
}
const a=play(cp.execFileSync('git',['show','e55029c:chrome/game.js'],{encoding:'utf8',maxBuffer:8e6}));
const b=play(fs.readFileSync('chrome/game.js','utf8'));
assert.equal(a.carried,0);assert.equal(b.carried,100);assert.equal(b.copies,1);
console.log('PASS 100 empty deltas, copied only on change, frozen replies, XP, order, resync and owner',a,b);

