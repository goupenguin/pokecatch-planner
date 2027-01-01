'use strict';
const assert=require('node:assert/strict');
global.self=global;
require('../chrome/core.js');
require('../chrome/ug-batch.js');
const B=PCP.ugBatch,trainer={id:'case',since:27},owner=PCP.ugOwner({seed:trainer}),day='2027-01-01';
{
  const members=[{i:7,l:100,x:3},{i:8,l:91,x:9},{i:9,l:85,x:2}];
  const row={bay:1,team:['a','b','c'],ids:members.map(m=>m.i),labels:['A','B','C'],
    stats514:members.map(B.stats),xp689:members.map(B.xp)};
  const roster={byUid:new Map(row.team.map((u,i)=>[u,members[i]])),reason:()=>'',valid:()=>true};
  members[0].x++;
  B.checkMembers(row,roster);
  members[1].x++;
  assert.throws(()=>B.checkMembers(row,roster),/2 号位第 2 只（B）经验已变化/);
  members[1].x--;
  members[2].l++;
  assert.throws(()=>B.checkMembers(row,roster),/第 3 只（C）等级/);
  roster.reason=u=>u==='c'?'在培育屋':'';
  assert.throws(()=>B.checkMembers(row,roster),/第 3 只（C）在培育屋/);
}
const rows=Array.from({length:4},(_,bay)=>({bay,start:bay+1,b:'dark',team:[0,1,2].map(i=>'m'+(3*bay+i))}));
const offer={owner,day,sent:2,quick:true,rows};
const state=n=>({trainer,under:{day,sent:offer.sent+n,slots:rows.slice(0,n).map(r=>({
  bay:r.bay,from:r.start,mons:r.team.map(uid=>({uid}))
}))}});
const batch=B.createBatch();
const prepare=(quick=false)=>{
  const job=batch.begin(offer,quick);
  assert.equal(batch.begin(offer),null);
  assert.equal(batch.busy,true);
  assert.throws(()=>batch.send(job));
  batch.ready(job);
  if(!quick){assert.equal(batch.busy,false);batch.send(job)}
  assert.throws(()=>batch.send(job));
  return job;
};
for(const quick of [true,false]){
  const job=prepare(quick);
  assert.throws(()=>batch.finish(job));
  for(const [i,row] of job.rows.entries()){
    assert.throws(()=>batch.launch(job,job.rows[(i+1)%4]));
    batch.launch(job,row);
    assert.throws(()=>batch.launch(job,row));
    assert(!batch.acknowledge(job,state(i)));
    const bad=state(i+1);bad.under.slots[i].mons.reverse();
    assert(!batch.acknowledge(job,bad));
    assert(batch.acknowledge(job,state(i+1)));
    assert(!batch.acknowledge(job,state(i+1)));
    assert.equal(job.done,i+1);
  }
  batch.finish(job);
  assert(batch.busy);
  assert(batch.finishing);
  if(quick){batch.cancel();assert(!batch.owns(job));assert(!batch.finishing)}
  assert.equal(batch.begin(offer),null);
  assert.throws(()=>batch.send(job));
  batch.end(job);
}
for(const completed of [0,1,2,3]){
  const job=prepare(true);
  for(let i=0;i<completed;i++){
    batch.launch(job,job.rows[i]);
    assert(batch.acknowledge(job,state(i+1)));
  }
  batch.launch(job,job.rows[completed]);
  batch.cancel();
  assert(!batch.owns(job));
  assert.throws(()=>batch.launch(job,job.rows[completed]));
  batch.end(job);
  assert(batch.late);
  let reads=0;
  const slim=n=>({seed:trainer,under:{day,sent:offer.sent+n}});
  const read=()=>{reads++;return state(completed+1)};
  for(let i=0;i<100;i++)assert.equal(batch.reconcile(slim(completed),read),null);
  assert.equal(reads,0);
  assert.equal(batch.reconcile(slim(completed+1),read),completed+1);
  assert.equal(reads,1);
  assert(!batch.late);
  assert.equal(batch.reconcile(state(completed+1)),null);
}
for(const patch of [s=>s.trainer={...trainer,id:'new'},s=>s.under.day='next',s=>s.under.slots[0].from++,s=>s.under.sent++]){
  const job=prepare();
  batch.launch(job,job.rows[0]);
  batch.cancel();batch.end(job);
  const stale=state(1);patch(stale);
  assert.equal(batch.reconcile(stale),null);
  const next=batch.begin(offer);
  assert.equal(batch.acknowledge(job,state(1)),false);
  batch.end(job);
  assert(batch.owns(next));
  next.rows[0].team[0]='changed';
  assert.equal(rows[0].team[0],'m0');
  assert(!next.runNow224);
  batch.cancel();batch.end(next);
}
const job=prepare();
batch.launch(job,job.rows[0]);
batch.cancel();
assert(batch.acknowledge(job,state(1)));
assert(!batch.owns(job));
assert.throws(()=>batch.launch(job,job.rows[1]));
batch.end(job);
assert(!batch.late);
const guest={u:'f:test:a',i:9,bonus:15},r={bay:0,start:1,team:['m0','m1',guest.u],guest};
const valid=state(1),slot=valid.under.slots[0];
slot.fb=.15;slot.mons[2]={uid:guest.u,id:9,lent:{from:'test',u:'a'}};
assert(B.receipt({...offer,done:0},r,valid));
for(const change of [x=>x.fb=.1,x=>x.fb='invalid',x=>x.mons[2].id++,x=>x.mons[2].lent.u='b']){
  const bad=structuredClone(valid);change(bad.under.slots[0]);
  assert.throws(()=>B.receipt({...offer,done:0},r,bad),/好友加成/);
}
const infos=rows.map((r,i)=>({r,tag:'b'+i}));
const replies=new Map(infos.map(({tag})=>[tag,{res:{actors82:['reserve','m2']}}]));
assert.deepEqual(new Set(B.actors(infos,replies)),new Set([...rows.flatMap(r=>r.team),'reserve']));
replies.delete('b3');
assert.equal(B.actors(infos,replies),null);
for(const invalid of [null,'',{},true,NaN]){
  replies.set('b3',{res:{actors82:[invalid]}});
  assert.equal(B.actors(infos,replies),null);
}
assert.deepEqual(B.fixedSupport({under:{seq:8},localUnder689:true},rows,rows[2]),{fixed252:true,offset252:2,turns689:4});
for(const extra of [{eggServer:true},{under:{seq:-1}},{under:{seq:Number.MAX_SAFE_INTEGER}},{under:{seq:3,seqKnown252:false}}])
  assert.deepEqual(B.fixedSupport({under:{seq:8},localUnder689:true,...extra},rows,rows[2]),{});
console.log('PASS prepare, quick, duplicates, cancelled and late receipts, owner, day, wrong loan, actor scope');
