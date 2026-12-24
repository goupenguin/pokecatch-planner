'use strict';
const assert=require('node:assert/strict');
global.self=global;
for(const f of ['core','calc','compute'])require('../chrome/'+f+'.js');
const D=Object.fromEntries(['species','boss','xp','taste','evo','live','bloc','moves'].map(k=>[k,require('../chrome/data/'+k+'.json')]));
const C=PCC,J=PCJ,id=49317,bid=384;
J.setData(D);
const sh=J.theoSH(),mons=J.theoMons([id]);
assert(!D.boss.cand[id]);
assert.equal(C.bossTeam(bid,mons,sh,1).team[0].m.i,id);
assert(C.bossWin(bid,mons,sh,400).dealt>0);
let scored=0,batches=0;
const power=C.bossPower,make=J.theoMons;
C.bossPower=(b,t,s)=>{if(t[0].i===id)scored++;return power(b,t,s)};
J.theoMons=ids=>{batches+=ids.length;return make(ids)};
function run(ids){
  scored=batches=0;
  const result=J.run({k:'theo',scope:'boss',bid,size:1,ids}, {},'446');
  console.log({best:result.ids,open:result.ok?.ids,scored,batches});
  return result;
}
const all=Object.keys(D.species.sp).map(Number);
const single=run([id]),full=run(all);
assert.deepEqual(single.ok?.ids,[id]);
assert.equal(full.ids[0],single.ids[0]);
assert.deepEqual(full.ok.ids,full.ids);
assert.equal(batches,Object.keys(D.boss.cand).length+1);
run(all);assert.equal(batches,0);
const legacy=Object.keys(D.boss.cand).map(Number);
for(const b of D.boss.bosses){
  assert.deepEqual(C.theoBossIds(b,all),[...legacy,id].sort((a,b)=>a-b));
  assert(C.bossPower(b,mons,sh)>0);
}
assert.deepEqual(C.theoBossIds(-1,all),[]);
for(const patch of [
  {bloc:null,moves:null},
  {bloc:null},
  {moves:{...D.moves,learn:{...D.moves.learn,[id]:[]}}},
  {moves:{...D.moves,mv:{...D.moves.mv,435:null}}},
  {bloc:{...D.bloc,sp:{...D.bloc.sp,[id]:null}}}
]){
  C.setData(patch);
  assert.deepEqual(C.theoBossIds(bid,all),legacy);
  C.setData(D);
}
console.log('PASS',D.boss.bosses.length,'bosses, excluded forms, unknown boss and incomplete data');
