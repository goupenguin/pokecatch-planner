'use strict';
const assert=require('node:assert/strict');
global.self=global;
require('../chrome/core.js');
require('../chrome/calc.js');
const C=PCC,D=Object.fromEntries(['live','species','xp'].map(n=>[n,require('../chrome/data/'+n+'.json')]));
C.setData(D);
const mon=(u,r,l)=>({u,i:6,s:0,fav:0,w:'box',r,l,x:0});
const make=(mons,rare=200)=>({
  seed:{id:1,since:12},team:[1,...mons.map(m=>m.u)],mons:[mon(1,4,99),...mons,mon(99,4,99)],
  items:{'rare-candy':rare},story:{unlocked:101,badges:['Maître Kalos']},
  travelTo:['johto','hoenn','sinnoh','unova','kalos']
});
const lines={red:[null,null,96,89,83,77],yellow:[98,91,85,79,73,67]};
const read=C.smartCandyCache();
assert.equal(C.partyCandy429,undefined);
for(const mode of ['red','yellow'])for(let rank=0;rank<=5;rank++){
  const line=lines[mode][rank];
  for(const l of [5,(line||100)-1,line||99,99]){
    const m=mon(2,rank,l),s=make([m]),v=C.partyView429(s);
    const plan=read(v,D,0,mode),full=C.candyPlan(s,D,mode);
    assert.equal(plan.mode,mode);assert.deepEqual(plan.lines,lines[mode]);
    assert.equal(C.candyLine429(plan,m),line);
    assert.deepEqual(full.party,plan.party);
    assert(!full.rows.some(r=>r.uid===1));
    assert.equal(plan.rows.length,line===null?0:1);
    if(line!==null){
      const row=plan.rows[0];
      assert.equal(row.start,Math.max(line,l));assert.equal(row.ready,l>=line);
      assert.equal(row.rare,100-row.start);assert.equal(plan.left.rare+row.rare,200);
    }
  }
}
const s=make([mon(2,0,99),mon(3,5,78)],2);
const red=read(s,D);
assert.equal(red.mode,'red');assert.equal(red.party.length,0);
assert.equal(read(s,D),red);
const yellow=read(s,D,1,'yellow');
assert.deepEqual(yellow.rows.map(r=>r.uid),[2]);assert.equal(yellow.left.rare,0);
assert.equal(read(s,D,2,'yellow').rows.length,0);
assert.equal(read(s,D,0,'red').party.length,0);
assert.equal(read(s,D,0,'invalid').mode,'red');
assert.deepEqual(read(s,D,0,'smart'),red);
assert.deepEqual(C.candyPlan(s,D,'smart'),red);
const rich=make([mon(2,3,80)]);
const first=read(rich,D);
rich.mons[1].x++;
assert.equal(read(rich,D),first);
rich.mons[1].l=89;
const reached=read(rich,D);
assert(reached.party[0].ready);
rich.mons[1].x++;
assert.notEqual(read(rich,D),reached);
const latest=read(rich,D);
rich.seed.id++;
assert.notEqual(read(rich,D),latest);
assert.equal(read({...rich,linkSide:'to'},D).blocked,true);
console.log('PASS fixed red/yellow thresholds, party, lead, reserve, cache, cross-region and owner changes');
