'use strict';
// Run the current public game's own floor generator offline. No player data.
const assert=require('node:assert/strict'),path=require('node:path');
const A=require('../scripts/audit-official569.cjs').loadOfficialBundle(process.argv[2]||'dist/public-06351-app.js').win;
global.self=global;
require('../chrome/core.js');require('../chrome/combat-core569.js');require('../chrome/cf.js');
const F=PCF;
F.set(...['bloc','moves','species','evo'].map(k=>require('../chrome/data/'+k+'.json')));
const state=A.Game.freshState(),days=['2026-12-28','2026-12-29'];
const trainers=[{id:101,since:1},{id:202,since:1}];
// Compare like for like: change only trainer ID, keep account age fixed.
// A seeded offline battle sample can change even when the waves do not.
function rolls(trainer){
  const save=A.Game.freshState();save.trainer=trainer;
  return A.Game.sandbox(save,()=>Array.from({length:4},(_,i)=>A.Game.awayDice(1+i)()));
}
assert.deepEqual(rolls(trainers[0]),rolls(trainers[0]));
assert.notDeepEqual(rolls(trainers[0]),rolls(trainers[1]));
let count=0,progress=0;
A.Game.sandbox(state,()=>{
  const adv=A.Adventure.ensure(),caps=new Set();
  for(const badges of [[],...['Johto','Hoenn','Sinnoh','Unys','Kalos'].map(k=>['Maître '+k])]){
    for(let unlocked=0;unlocked<=101;unlocked++){
      Object.assign(adv,{badges,unlocked});
      const expected=A.CandyRun.maxDex();
      assert.equal(F.maxDexFromSnap({story:adv}),expected,'game progress '+unlocked+' / '+badges);
      progress++;
      if(caps.has(expected))continue;
      caps.add(expected);
      for(const type of A.CandyRun.TYPES){
        assert.deepEqual(F.pool(type,expected),Array.from(A.CandyRun.poolOf(type),m=>m.id),type+' pool '+expected);
        for(const day of days)for(let floor=1;floor<=125;floor++){
          if(floor%5===0){assert.equal(A.CandyRun.floorNode(floor).type,'candy');continue}
          const ids=F.foes(day,floor,type,expected);
          for(const trainer of trainers){
            state.trainer=trainer;
            const wave=A.CandyRun.floorOf(floor,{day,type});
            assert.deepEqual(ids,Array.from(wave.team,([id])=>id),[type,expected,day,floor].join('/'));
            assert.equal(F.levelOf(floor),wave.level);assert.equal(F.rankOf(floor),wave.rank);
            assert.equal(F.multOf(floor),wave.statMult);count++;
          }
        }
      }
    }
  }
  assert.equal(caps.size,6);
});
console.log('PASS public candy floors',count,'six-member waves including two synthetic trainer IDs and two dates,',progress,'progress checks');
