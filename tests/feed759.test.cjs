'use strict';
const assert=require('node:assert/strict');
global.self=global;
require('../chrome/core.js');require('../chrome/calc.js');
const D=Object.fromEntries(['live','species','xp'].map(k=>[k,require('../chrome/data/'+k+'.json')]));
const C=PCC,orange=[99,96,91,84,78,72],yellow=[98,91,85,79,73,67],red=[null,null,96,89,83,77];
C.setData(D);
assert.deepEqual(C.YELLOW,yellow);
assert.deepEqual(C.RED615,red);
assert.deepEqual(C.ORANGE759,orange);
assert(Object.isFrozen(C.ORANGE759));
const snap={seed:{id:1,since:2},story:{unlocked:101,badges:['Maître Kalos']},travelTo:['johto','hoenn','sinnoh','unova','kalos'],
  team:[1,2],mons:[],items:{'rare-candy':40}};
const plan=C.smartCandyCache('orange');
for(const [r,line] of orange.entries()){
  assert(yellow[r]<line&&line<(red[r]??100));
  const mon={u:2,i:6,w:'box',r,l:line-1,x:0,fav:1,s:0};
  snap.mons=[{...mon,u:1},mon];
  const pv=C.partyView429(snap);
  const before=plan(pv,D);
  assert.equal(before.mode,'orange');
  assert.deepEqual(before.lines,orange);
  assert.deepEqual(before.rows.map(x=>[x.uid,x.start,x.rare,x.ready]),[[2,line,100-line,false]]);
  mon.x++;
  assert.equal(plan(pv,D),before);
  mon.l++;mon.x=0;
  const at=plan(pv,D);
  assert.equal(at.rows[0].ready,true);
  assert.equal(at.rows[0].rare,100-line);
  assert.equal(plan(pv,D,40-(100-line)+1).rows.length,0);
  assert.equal(plan(pv,D,40-(100-line)).left.rare,0);
  mon.l++;
  assert.equal(plan(pv,D).rows[0]?.rare??0,99-line);
  assert.deepEqual(C.smartCandyCache('red')(pv,D).lines,red);
  assert.deepEqual(C.smartCandyCache('unknown')(pv,D).lines,yellow);
  assert.deepEqual(C.candyPlan(pv,D,'orange').lines,yellow,'legacy panel stays yellow');
}
console.log('PASS FEED759 six thresholds, leader excluded, cache, reserve, old settings');

// Compare fresh and indexed reads of the same roster. No stale mon references.
const positions=[],rows=Array.from({length:1544},(_,i)=>({u:i+1,i:6,r:3,l:83,x:0,w:'box',s:i%2,fav:0}));
const s={...snap,team:[1,1544,1250,1213,944,300],mons:rows};
function compare(label){
  let reads=0;
  const tracked={...s,mons:new Proxy(s.mons,{get(a,k){if(typeof k==='string'&&/^\d+$/.test(k))reads++;return a[k]}})};
  const full=C.partyView429(tracked),before=reads;
  reads=0;
  const cached=C.partyView429(tracked,positions);
  assert.deepEqual(cached,full);
  assert.deepEqual(C.candyPlanRed615(cached,D),C.candyPlanRed615(full,D));
  assert.deepEqual(plan(cached,D),C.candyPlanOrange759(full,D));
  console.log('PASS FEED759',label,'rows',before,reads);
  return reads;
}
assert.equal(compare('cold'),1544);
assert.equal(compare('reopen'),5);
rows[1543]={...rows[1543],l:85,x:129};
assert.equal(compare('level'),5);
[rows[943],rows[351]]=[rows[351],rows[943]];
compare('reordered');
s.team=[1,1544,1250,1213,null,300];
compare('empty slot');
s.team=[1544,1,300,1250,1213,5];s.items={'rare-candy':22};
compare('new leader and stock');
s.seed={id:11,since:22};s.mons=rows.map(m=>({...m,r:0,s:1-m.s}));
assert.equal(compare('new trainer'),5);
s.team=[1];
assert.equal(compare('solo'),0);
