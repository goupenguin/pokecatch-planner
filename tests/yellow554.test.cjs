'use strict';
// The UI, team worker, savings estimate and farm projections must accept a
// legacy preference without silently switching back to its old thresholds.
const assert=require('node:assert/strict');
global.self=global;
require('../chrome/core.js');require('../chrome/calc.js');require('../chrome/farm150.js');
const {make,sample,packet}=require('./worker547.bench.cjs');
const C=PCC,lines=[98,91,85,79,73,67],D=Object.fromEntries(['live','species','xp'].map(n=>[n,require('../chrome/data/'+n+'.json')]));
C.setData(D);
const snapshot={seed:{id:1,since:42},team:[1,2],story:{unlocked:101,badges:['Maître Kalos']},travelTo:['johto','hoenn','sinnoh','unova','kalos'],items:{'rare-candy':200},mons:[]};
const rules=C.candyRules(snapshot,D);
assert.deepEqual(C.YELLOW,lines);
for(const mode of ['red','yellow','smart',null,undefined]){
  for(const [r,line] of lines.entries()){
    const mon={u:2,i:6,w:'box',r,l:line-1,x:0,fav:1,s:0};
    const s={...snapshot,mons:[mon]};
    const low=C.candyPlan(s,D,mode);
    assert.deepEqual(low.lines,lines);
    assert.equal(low.rows[0].start,line);assert.equal(low.rows[0].ready,false);
    assert.equal(C.candyPlan(s,D,mode,true).rows.length,0);
    mon.l=line;
    const at=C.candyPlan(s,D,mode,true);
    assert.equal(at.rows[0].rare,100-line);assert.equal(at.rows[0].ready,true);
    assert.equal(C.candyPlan(s,D,mode,true,200).rows.length,0);
    assert.equal(C.trainingPrice172([mon],s).rare,lines.slice(r).reduce((n,l)=>n+100-l,0));
    assert.equal(C.trainingPrice172([mon],s,197).rare,3);
  }
}
console.log('PASS yellow554 six tiers, old preferences, stock and reserve');
for(const old of [undefined,67,77,80,'80']){
  const goal=PCFarm150.target(old);
  assert.deepEqual(goal.lines,lines.slice(1));
  assert.deepEqual(goal.xp,lines.slice(1).map((l,i)=>C.candyXpTo({r:i+1,l:5,x:0},l,rules)));
  assert.equal(goal.need,294028218);assert.equal(goal.count,105);
  assert.equal(PCFarm150.config162({level:old}).level,67);
  assert.deepEqual(PCFarm150.rank({level:old},[]).goal,goal);
}
console.log('PASS yellow554 farm tiers, 105 rare and 294028218 XP');
(async()=>{
  const test=make(1),s=sample(80);
  s.team=[1,2,3,4,5,6];s.items={'rare-candy':200};
  s.travel={to:snapshot.travelTo};s.travelTo=snapshot.travelTo;s.adv.badges=['Maître Kalos'];
  let id=0;
  for(const mode of ['red','yellow',undefined,'red']){
    for(const shift of [0,1]){
      s.trainer.id++;s.updatedAt+=100;
      for(const u of s.team){
        const row=s.mz.m[u-1];row[2]=10;row[7].rank=Math.max(0,u-2+shift);
      }
      const req=packet(s,++id,{candy429:{mode,n:5,owner:PCP.ugOwner({seed:s.trainer})}});
      const {lv,type}=await test.run(req);assert.equal(type,'result');assert.equal(lv.mode,'yellow');
      for(const m of lv.list){assert.equal(m.green?.L??null,m.lead?null:lines[m.r])}
    }
  }
  console.log('PASS yellow554 worker six tiers, legacy account, lead and passengers');
})().catch(e=>{console.error(e.stack);process.exitCode=1});
