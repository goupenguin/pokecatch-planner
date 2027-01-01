'use strict';
const assert=require('node:assert/strict');
global.self=global;
for(const f of ['core','calc','compute'])require('../chrome/'+f+'.js');
const data=Object.fromEntries(['species','ug','rewards','xp','live','taste','evo','bloc','moves'].map(k=>[k,require('../chrome/data/'+k+'.json')]));
PCJ.setData(data);
const ids=['a','b','c'],day=PCP.ugDate();
const s={seed:{id:1,since:5},story:{unlocked:101,badges:[]},ugGoal:'money',eventTeams:{'under:0':ids},
  under:{day,used:{},sent:1,slots:[],next:['flooded','flooded'],extra:1,regionBlocked:[],best:150},
  mons:[1,4,7,65,130].map((i,j)=>({i,u:'abcde'[j],w:'box',l:20,r:1,s:0}))};
const offer={u:'lend440-x',i:149,l:100,r:5,s:1,bonus:15};
const run=(edit={},job={},snap=s)=>PCJ.run({k:'ugPicker',bay:0,b:'flooded',start:1,locked:[],
  lend440:{auto472:true,base:ids,slot:-1,offers:[offer],...edit},...job},snap,'ug472');
const original=JSON.stringify(s),real=run();
assert.equal(real.team,undefined);
const r=real.borrow440;
assert(r.better&&r.after.value>r.before.value);
assert.equal(r.team[r.slot],offer.u);
for(const [team,bonus,result] of [[r.team,15,r.after],[r.baseTeam,0,r.before]]){
  const samples=[],mons=team.map(u=>[...s.mons,offer].find(v=>v.u===u));
  assert(PCC.teamLegal(mons,PCC.BOSSRULE.ug));
  PCC.ugDepth('flooded',mons,PCC.shinyCtx(s),1,96,7,samples);
  assert.equal(samples.length,96);
  assert.equal(samples.reduce((sum,f)=>sum+PCP.ugLendPayout440('money',PCC.ugLootEV(f,1),f,bonus),0)/96,result.value);
}
assert.equal(JSON.stringify(s),original);
assert.equal(run({auto472:false}).borrow440.team,undefined);
assert.deepEqual(run({base:['a','b',null],slot:2},{locked:['c','d','e']}).borrow440.team,['a','b',offer.u]);
for(const edit of [{base:['a','b',null],slot:2},{base:['a','a','c']},{offers:[{...offer,bonus:20}]},{offers:[]}] )
  assert.equal(run(edit).none,1);
assert.equal(run({},{locked:['a']}).none,1);
assert.equal(run({},{bay:2}).none,1);
const depth=PCC.ugDepth,fast=PCC.ugDepthFast,loot=PCC.ugLootEV;
try{
  let mode=0;
  PCC.ugDepth=PCC.ugDepthFast=(b,t,sh,start,n,seed,samples)=>{
    assert.equal(seed,n===96?7:13);
    const key=t.map(m=>m.u).join(',');
    const f=mode===2?10+(key.includes('z')?20:0)+(key.includes('y')?10:0):mode===1?20:key==='d,lend440-x,e'?30:key==='d,e,a'?25:10;
    for(let i=0;i<n;i++)samples.push(f);
    return f;
  };
  PCC.ugLootEV=f=>({money:f});
  const v=run().borrow440;
  assert.deepEqual(v.team,['d',offer.u,'e']);
  assert.equal(v.before.value,25);
  assert.equal(v.after.value,34.5);
  assert.equal(run({slot:0}).none,1);
  for(const [job,snap] of [[{locked:['d']},s],[{},{...s,eventTeams:{'under:1':['e']}}]])
    assert(!run({},job,snap).borrow440?.team.includes(job.locked?'d':'e'));
  mode=2;
  const large={...s,mons:[...s.mons,...[18,94,3,6,9,376,445].map((i,j)=>({...s.mons[0],i,u:'fghijyz'[j]}))]};
  const pool=PCC.ugPool;
  try{
    PCC.ugPool=()=>large.mons.slice(0,3);
    const result=run({offers:Array.from({length:6},(_,i)=>({...offer,u:'lend440-'+i,l:90+i}))},{},large);
    assert(result.borrow440.team.includes('z')&&result.borrow440.team.includes('y'));
    assert.equal(result.borrow440.before.value,40);
    assert.equal(result.borrow440.after.value,46);
  }finally{PCC.ugPool=pool}
  // Repeated weak copies in a large box must not start a full replay per UID.
  const many={...s,mons:s.mons.concat(Array.from({length:1500},(_,k)=>({...s.mons[k%5],u:'weak'+k,l:1})))};
  let calls=0;const simulate=PCC.ugDepth;
  PCC.ugDepth=PCC.ugDepthFast=(...args)=>{calls++;return simulate(...args)};
  const capped=run({},{},many);
  assert(capped.borrow440?.better);assert(calls<500,'unbounded underground replays '+calls);
  console.log('1505 members screened, simulations',calls);
  mode=1;
  assert.equal(run({offers:[{...offer,bonus:0}]}).none,1);
  assert.equal(run().borrow440.after.value,23);
  calls=0;
  const multi=run({joint535:true,offers:[offer,{...offer,u:'lend440-twin'}]});
  const paired=calls;calls=0;
  const single=run({joint535:true,offers:[offer]});
  assert.equal(paired,calls,'identical loan must reuse all simulations');
  assert.equal(multi.borrow440.after.value,single.borrow440.after.value);
  assert.deepEqual([...new Set(multi.alternatives535.map(x=>x.offer))].sort(),['lend440-twin',offer.u]);
  for(const x of multi.alternatives535){
    assert.equal(x.team[x.slot],x.offer);assert(x.better);assert.equal(x.after.value,23);
  }
  const other=run({joint535:true,offers:[offer,{...offer,bonus:10,u:'lend440-low'}]});
  assert.equal(other.alternatives535.find(x=>x.offer==='lend440-low').after.value,22);
  assert.equal(other.alternatives535.find(x=>x.offer===offer.u).after.value,23);
  assert(!run({joint535:true,offers:[{...offer,bonus:0}]}).alternatives535);
  console.log('PASS joint aliases reuse',paired,'simulations, different bonus retained');
  const current=[offer.u,'b','d'],held={current,offers:[{...offer,selected:true}]};
  const tied=run(held).borrow440;
  assert.equal(tied.retained,true);assert.deepEqual(tied.team,current);
  const heldJoint=run({...held,joint535:true,offers:[...held.offers,{...offer,u:'lend440-2'}]});
  // A tie keeps the current selection. A different bay may still need
  // its teammate, so the joint solver also receives equal alternatives.
  assert.equal(heldJoint.borrow440.retained,true);
  assert.deepEqual(heldJoint.borrow440.team,current);
  assert.equal(heldJoint.alternatives535[0].retained,true);
  assert.deepEqual(heldJoint.alternatives535[0].team,current);
  assert(heldJoint.alternatives535.some(c=>c.offer==='lend440-2'&&c.after.value===23));
  assert(heldJoint.alternatives535.every(c=>c.better&&c.team[c.slot]===c.offer));
  assert.equal(tied.after.value,23);
  for(const [edit,job] of [[{current},{}],[held,{locked:['d']}],[{...held,current:[offer.u,'d','d']},{}]])
    assert.equal(run(edit,job).unverified507,true);
  assert.equal(run({},{},{...s,ugGoal:'depth'}).none,1);
}finally{PCC.ugDepth=depth;PCC.ugDepthFast=fast;PCC.ugLootEV=loot}
console.log('PASS ug472 joint teams, reward replay, bonus, locks, legal fallback, legacy picker');
