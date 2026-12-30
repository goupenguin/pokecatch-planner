'use strict';
// Paired synthetic saves. Exercise the production worker and the actual page
// receiver. Deliberately corrupted messages never touch game storage.
const assert=require('node:assert/strict');
const {receiver,live}=require('./vx639-worker.test.cjs');
const {make,packet,sample}=require('./worker547.bench.cjs');
const copy=structuredClone;

async function run(){
  const errors=[],checks={};
  async function check(name,fn){
    try{await fn();checks[name]=1}catch(e){errors.push(name+': '+String(e.message).split('\n')[0].slice(0,110))}
  }
  const state=sample(1544),worker=make(1,true);
  await check('one decode for repeated requests with different views',async()=>{
    const w=make(1,true),apply=receiver();
    let n=0,prior;
    for(const opts of [{quiet110:true},{},{rewards174:true},{needWildUp:false},{needWildUp:true},{quiet110:true}]){
      const r=apply(copy(await w.run(live(packet(state,++n,opts)))));
      assert.equal(r.resync,0);assert.equal(r.saveApplied,n);
      assert.equal(r.saveObject.reward174.loaded,!!opts.rewards174);
      if(prior)assert.equal(r.snap.mons,prior.snap.mons);
      prior=r;
    }
    assert.equal(w.counts.big,1);assert.equal(w.counts.decoded,1544);
  });
  const send=async(id,opts={})=>copy(await worker.run(live(packet(state,id,opts))));
  const a=await send(1);
  const counts={...worker.counts};
  const b=await send(2);
  assert.equal(b.delta.changes.length,0);assert.equal(b.lvRef,1);assert.equal(b.wildRef,1);
  assert.deepEqual(worker.counts,counts);
  state.mz.m[12][3]++;state.dex[5][3]=222;
  const c=await send(3);
  assert.equal(c.delta.changes.length,1);assert.ok(!c.delta.dex639);
  const afterXP={...worker.counts};
  state.mz.m[15][2]++;
  const d=await send(4);
  assert.equal(d.delta.changes.length,1);assert.equal(d.delta.dex639,true);
  const afterLevel={...worker.counts};
  const recovered=await send(5,{patch123:false});
  const fresh=()=>{const fn=receiver();fn(copy(a));const current=fn(copy(b));return {fn,current}};
  const invalid=[
    ['changed id',v=>v.snapshot.seed.id++],
    ['changed since',v=>v.snapshot.seed.since++],
    ['mismatched trainer',v=>v.save.trainer.id++],
    ['missing owner',v=>v.snapshot.seed=null],
    ['stale base',v=>v.delta.ref=1],
    ['missing rows',v=>delete v.delta.changes],
    ['bad list',v=>v.delta.changes={}],
    ['bad row',v=>v.delta.changes[0]=null],
    ['missing member',v=>v.delta.changes[0].pop()],
    ['extra field',v=>v.delta.changes[0].push(5)],
    ['noninteger index',v=>v.delta.changes[0][0]=0.5],
    ['string index',v=>v.delta.changes[0][0]='0'],
    ['negative index',v=>v.delta.changes[0][0]=-1],
    ['past end',v=>v.delta.changes[0][0]=a.snapshot.mons.length],
    ['duplicate index',v=>v.delta.changes.push(copy(v.delta.changes[0]))],
    ['unordered index',v=>v.delta.changes.push([2,a.snapshot.mons[2]])],
    ['absent uid',v=>delete v.delta.changes[0][1].u],
    ['invalid uid',v=>v.delta.changes[0][1].u={}],
    ['missing species',v=>delete v.delta.changes[0][1].i],
    ['invalid species',v=>v.delta.changes[0][1].i=NaN],
    ['null member',v=>v.delta.changes[0][1]=null],
    ['lock mode',v=>v.snapshot.lockOnly=true],
    ['mixed modes',v=>v.lockRef=2],
    ['lost level',v=>v.lvRef=1],
    ['lost wild',v=>v.wildRef=1]
  ];
  function reject(fn,current,v){
    const out=fn(v);
    assert.equal(out.resync,current.resync+1,'request one full read');
    for(const k of ['events','saveApplied','snap','boxRevision522','saveObject','saveWild','saveLv','sig','calc'])
      assert.equal(out[k],current[k],'must not replace '+k);
    const next=fn(copy(recovered));
    assert.equal(next.events,current.events+1);assert.equal(next.saveApplied,5);assert.equal(next.resync,out.resync);
    assert.deepEqual(next.snap.mons,recovered.snapshot.mons);
  }
  for(const [name,damage] of invalid)await check(name,()=>{
    const {fn,current}=fresh(),v=copy(c);
    damage(v);reject(fn,current,v);
  });
  await check('damaged dex key',()=>{
    const {fn}=fresh(),current=fn(copy(c)),v=copy(d);v.signature=[-1,1,'',''];
    reject(fn,current,v);
  });
  await check('late reply then legal swap and zero IDs',()=>{
    const {fn,current}=fresh(),late=fn(copy(c),1);
    assert.equal(late.snap,current.snap);assert.equal(late.events,current.events);
    const v=copy(c),[m,n]=current.snap.mons;
    v.delta.changes=[[0,n],[1,{...m,u:0,i:0}]];
    const out=fn(v);assert.equal(out.resync,0);assert.equal(out.snap.mons[1].u,0);
    assert.equal(out.snap.mons[0].u,n.u);assert.equal(current.snap.mons[0],m);
    assert.equal(out.boxRevision522,current.boxRevision522+1);
  });
  const lock=await send(6,{lockOnly:true}),reuse=await send(7,{lockOnly:true,lockAck:6});
  assert.equal(reuse.lockRef,6);
  await check('keep same lock base across multiple saves',async()=>{
    const fn=receiver(),l=fn(copy(lock)),r=fn(copy(reuse));
    assert.equal(r.snap.mons,l.snap.mons);
    const next=fn(await send(8,{lockOnly:true,lockAck:6}));
    assert.equal(next.resync,0);assert.equal(next.saveApplied,8);assert.equal(next.snap.mons,l.snap.mons);
  });
  for(const [name,damage] of [
    ['lock base id',q=>q.lockRef=3],['lock owner',q=>q.snapshot.seed.since++],
    ['lock trainer',q=>q.save.trainer.id++],['lock on regular snapshot',q=>delete q.snapshot.lockOnly]
  ])await check(name,()=>{
    const fn=receiver(),current=fn(copy(lock)),v=copy(reuse);damage(v);
    const out=fn(v);assert.equal(out.resync,1);assert.equal(out.snap,current.snap);
    assert.equal(out.boxRevision522,current.boxRevision522);
  });
  state.trainer.since++;
  const switched=await send(9,{lockOnly:true,lockAck:6});
  await check('worker same species, changed lock owner',()=>{
    assert.equal(switched.lockRef,undefined);assert.ok(Array.isArray(switched.snapshot.mons));
  });
  await send(10);state.trainer.id++;
  const other=await send(11);
  await check('worker level and wild on account change',()=>{
    assert.ok(!other.delta&&!other.lvRef&&!other.wildRef&&other.lv&&other.wild);
  });
  delete state.trainer;await send(12);
  const anonymous=await send(13);
  await check('unknown owner sends complete data',()=>assert.ok(!anonymous.delta&&!anonymous.lvRef&&!anonymous.wildRef));
  await check('forced read does not require any old data',()=>{
    assert.ok(!recovered.delta&&!recovered.lvRef&&!recovered.wildRef&&recovered.lv&&recovered.wild);
  });
  assert.equal(counts.decoded,1544);assert.ok(afterXP.decoded-counts.decoded<=12);
  assert.ok(afterLevel.decoded-afterXP.decoded<=12);
  console.log('cold / identical / XP / level decoded rows',counts.decoded,0,afterXP.decoded-counts.decoded,afterLevel.decoded-afterXP.decoded);
  if(errors.length)throw Error(errors.length+' rejected checks failed\n'+errors.join('\n'));
  console.log('PASS',Object.keys(checks).length,'acknowledgements, owners, lock-only, malformed and stale replies, full recovery');
}
run().catch(e=>{console.error(e.message);process.exitCode=1});
