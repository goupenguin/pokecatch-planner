'use strict';
// Both old and current board parameters run on the same synthetic roster.
// The current calculation is a local estimate, never a trade receipt.
const assert=require('node:assert/strict');
const {schedule221,keepNew332,schedule332}=require('./market-legacy627.cjs');
const {schedule221:live}=require('../chrome/market221.js');
const species=require('../chrome/data/species.json'),market=require('../chrome/data/market221.json');
const ids=Object.keys(market.score).map(Number),now=Date.UTC(2026,11,24,3,24,1,123);
for(const share of [0,.15,.24,.4,.75,.9,1])assert.equal(keepNew332(share),.15);
for(const share of [0,10,35,90,100]){
  const dex={},mons=[];
  for(const id of ids){
    const shiny=id%100<share;
    dex[id]={n:1,shiny};
    if(shiny)mons.push({id,uid:'sim'+id,shiny:true});
  }
  const sample={trainer:{id:'offline'},dex,mons,team:[],tradeWish:[]};
  const prior=JSON.stringify(sample);
  const current=schedule332(sample,species,market,now,60);
  const legacy=schedule221(sample,species,market,now,60);
  const normal=r=>r.rows.filter(x=>!x.shiny);
  assert.deepEqual(normal(current),normal(legacy));
  if(share===35)assert.notDeepEqual(current.rows,legacy.rows);
  assert.deepEqual(current.rows,[...schedule332(sample,species,market,now,30).rows,
    ...schedule332(sample,species,market,now+1800000,30).rows]);
  const actual=live(sample,species,market,now,60);
  assert.ok(actual.rows.length);
  assert.deepEqual(actual.rows,[...live(sample,species,market,now,30).rows,
    ...live(sample,species,market,now+1800000,30).rows]);
  assert.equal(JSON.stringify(sample),prior);
}
console.log('PASS NPC 0.6.332 retention, split windows, normal offers and input integrity');
