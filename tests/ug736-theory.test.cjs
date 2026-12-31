'use strict';
// Verify the shipped graduation references against the same full battle
// solver, without requiring a local game client, trainer or network.
const assert=require('node:assert/strict');
global.self=global;
for(const f of ['core','combat-core569','engine-data570','calc','compute','strategy'])require('../chrome/'+f);
const D=Object.fromEntries(['species','ug','boss','xp','taste','evo','bloc','moves','live','obtainable']
  .map(f=>[f,require('../chrome/data/'+f+'.json')]));
D.ugUlt=require('../chrome/data/ug-ult.json');PCJ.setData(D);
const ids=Object.keys(D.species.sp).map(Number);
PCC.setTiers({client640:true});
for(const mode of ['obtainable','all']){
  const pool=PCJ.ultimateIds(mode,ids),saved=PCJ.ugUltTheory(mode,pool,false);
  assert.equal(pool.filter(PCP.isGod736).length,18);
  assert.equal(saved.precomp,true);
  assert.deepEqual(Object.keys(saved.zone).sort(),PCC.ugBiomes().sort());
  assert.equal(saved.trips.length,10);
  const seen=new Set();
  for(const row of saved.trips){
    assert.equal(row.ids.length,3);assert(PCC.teamLegal(PCJ.theoMons(row.ids),PCC.BOSSRULE.ug));
    for(const id of row.ids){
      const species=D.species.sp[id],key=species.L?species.b||id:id;
      assert(pool.includes(id));assert(!seen.has(key));seen.add(key);
    }
    const loot=PCC.ugLootEV(row.floor,1,{rules640:true});
    assert.equal(loot.berry,0);assert(loot.geode4>0);
  }
  const fresh=PCJ.ugUltTheory(mode,pool,true);
  assert.deepEqual(fresh.zone,saved.zone);assert.deepEqual(fresh.trips,saved.trips);
  console.log('PASS',mode,'12 themes, 18 forms, 10 disjoint trios, stored vs fresh battle results');
}
const build=(rank,duplicate=false)=>{
  const s={trainer:{id:1,since:2},adv:{unlocked:101,chapter:101,badges:['Forêt']},
    travel:{to:['kanto','johto','hoenn','sinnoh','unova','kalos']},
    under:{n:2,sent:0,day:PCP.ugDate(),used:{},extra:3,slots:[],best:150,next:['dark','crystal','ancient','frozen']},
    mons:[493,...Array.from({length:17},(_,i)=>49301+i),373,716,64602].map((id,i)=>({
      id,uid:'m'+i,level:100,rank:i===0?rank:5,reg:'sinnoh',shiny:false}))};
  if(duplicate)s.mons.push({...s.mons[0],uid:'duplicate',shiny:true,rank:5});
  return PCP.slim(s,{client640:true});
};
const low=build(4),high=build(5),duplicate=build(4,true);
assert.equal(low.god736.count,17);assert.equal(low.god736.bonus,.17);
assert.equal(high.god736.count,18);assert.equal(high.god736.bonus,.20);
assert.equal(duplicate.god736.bonus,.20);
const promote=s=>PCP.refreshGod736(s,[{...s.mons[0],r:5}]);
const promoted=promote(low);
assert.deepEqual({...promoted,mastered:[...promoted.mastered].sort((a,b)=>a-b)},high.god736);
assert.equal(promote(duplicate).count,18);
const party=s=>[s.mons[0],s.mons[18],s.mons[19]];
const projected=party(low);projected[0]={...projected[0],_o:{rank:5,level:100}};
const replay=(s,team,b)=>PCC.ugFixed252(b,team,PCC.shinyCtx(s),150,s.seed,2,true);
let changed=0;
for(const b of ['dark','ancient','industrial','lush']){
  const before=replay(low,party(low),b),after=replay(high,party(high),b);
  if(before.floor!==after.floor)changed++;
  assert.deepEqual(replay(low,projected,b),after,b+' fifth-rank propagation');
  assert.deepEqual(replay(low,party(low),b),before,b+' original actor cache');
}
assert(changed>0);
const job={k:'ugult',mode:'obtainable',ids};
const key=s=>PCJ.keyOf(job,s,PCC.shinyCtx(s),'736');
assert.notEqual(key(low),key(high));
assert.notEqual(key(low),key({...low,under:{...low.under,lootMask640:0}}));
assert.notEqual(key(low),key({...low,under:{...low.under,plateOpen:true}}));
// A fresh worker has no in-memory result from the cold comparison.
PCJ.setData({...D});
const result=PCJ.run(job,high,'736');
assert(result.precomp&&result.allocation.length===10);
for(const row of result.allocation)assert.deepEqual(row.loot,PCC.ugLootEV(row.floor,1,high.under));
for(const step of result.steps)assert.equal(step.gain,
  PCC.ugLootEV(step.after,1,high.under).value-PCC.ugLootEV(step.before,1,high.under).value);
assert.equal(low.god736.bonus,.17);assert.equal(low.mons[0].r,4);
PCC.setTiers({client640:false});
assert(!PCJ.ultimateIds('obtainable',ids).includes(49317));
assert.equal(PCC.ugLootEV(260).berry>0,true);
PCC.setTiers({client640:true});
assert.deepEqual(replay(low,projected,'ancient'),replay(high,party(high),'ancient'));
console.log('PASS same individual at rank four and five, bonus 17% to 20%, duplicate color, pricing and old/new switching');
