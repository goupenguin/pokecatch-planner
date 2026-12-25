'use strict';
// Price the complete upgrade, including repeated promotions and a shared bag.
const assert=require('node:assert/strict');
global.self=global;
require('../chrome/core.js');require('../chrome/calc.js');require('../chrome/farm150.js');
const C=PCC,goal=PCFarm150.target(); // The content script has not loaded data here.
assert.deepEqual(goal.xp,[61894135,61367055,59859864,57290314,53616850]);
const D=Object.fromEntries(['live','species','xp'].map(k=>[k,require('../chrome/data/'+k+'.json')]));
C.setData(D);
const s={travelTo:['johto','hoenn','sinnoh','unova','kalos'],story:{unlocked:101,badges:['Maître Kalos']},items:{},under:{gems:{}}};
const keys=C.gemKeys(6),rules=C.candyRules(s),mon=(r,l,x=0)=>({i:6,r,l,x});
const bag=(rare=0,big=0,xl=0,m=0,small=0)=>({'rare-candy':rare,'exp-candy-big':big,'exp-candy-xl':xl,'exp-candy-m':m,'exp-candy-s':small});
function price(team,items,reserve=0,gems=0){
  const snap={...s,items,under:{gems:{[keys[0]]:gems}}},before=JSON.stringify({team,snap});
  const value=C.trainingPrice172(team,snap,reserve);
  assert.equal(JSON.stringify({team,snap}),before);
  return value;
}
const start=mon(5,66);
function gap(x){return {...start,x:C.candyXpTo(start,67,rules)-x}}
const line=mon(5,67);
assert.deepEqual(price([gap(12151)],bag(33,1,1,1,1)),{rare:33,big:0,xl:0,m:1,s:1,short:0,missing:0});
assert.deepEqual(price([gap(12151)],bag(33,0,0,1,0)),{rare:33,big:0,xl:0,m:1,s:0,short:1,missing:0});
assert.deepEqual(price([gap(12151),gap(12151)],bag(66,0,0,1,1)),{rare:66,big:0,xl:0,m:1,s:1,short:12151,missing:0});
assert.equal(price([line],bag(33),40).short,C.candyXpTo(line,100,rules));
assert.deepEqual(price([line,line],bag(39),5),{rare:34,big:0,xl:0,m:0,s:0,short:C.candyXpTo(line,99,rules),missing:0});
assert.deepEqual(price([mon(4,73),mon(4,100)],bag(100),7,6),{rare:93,big:0,xl:0,m:0,s:0,short:goal.xp[4]*2,missing:4});
assert.deepEqual(price([mon(1,5)],bag(105),0,14),{rare:105,big:0,xl:0,m:0,s:0,short:goal.need,missing:0});
assert.equal(price([mon(0,5)],bag(107)).short,goal.need+C.candyXpTo(mon(0,5),98,rules));
assert.equal(C.trainingPrice172([line],{...s,linkSide:'to'}),null);
assert.equal(C.trainingPrice172([line],{...s,story:{unlocked:0}}),null);
assert.equal(C.trainingPrice172([line],{...s,items:null}),null);
console.log('PASS feedcost554 shared XP, M/S, reserves, rank resets and gems');
