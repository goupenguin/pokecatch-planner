const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
global.window=global.self=global;
global.onmessage=null;
global.importScripts=file=>vm.runInThisContext(fs.readFileSync(`${__dirname}/${file}`,'utf8'),{filename:file});
importScripts('calc.js');
importScripts('giant-worker.js');
const species=require('./data/species.json');
PCC.setData({species});
const sample={u:'test',i:25,r:3,l:73,s:0,w:'box'};
const state=prepare({mons:[sample,{...sample,u:'other'}],team:[],dexCaught:[],dexShiny:[],badges:[],unlocked:83,items:{},buffs:{}});
Game.sandbox(state,()=>{
  const {Underground}=giantEngine;
  for(const id of Object.keys(species.sp)){
    const info=Underground.rankOf({id:+id,rank:0,level:100});
    assert.deepEqual(PCC.gemKeys(id),info.kinds.map(entry=>entry.key),id);
  }
  const stock={'bug:1':3,'flying:1':6};
  const first=PCC.reserveRanks({i:12,r:3},stock);
  assert.deepEqual(first.paid,{'flying:1':6,'bug:1':3});
  assert.equal(PCC.reserveRanks({i:12,r:4},stock).missing,5);
  const cold=scoreRoster(state),warm=scoreRoster(state,cold);
  assert.equal(cold.stats.prepared,1);
  assert.equal(cold.stats.computed,2);
  assert.equal(warm.stats.computed,0);
  assert.deepEqual(cold.rows,warm.rows);
  state.mons[0].level++;
  const delta=scoreRoster(state,cold);
  assert.equal(delta.stats.computed,1);
  assert.deepEqual(delta.rows,scoreRoster(state).rows);
  for(const change of [{taste:{h:'def',up:{atk:4}}},{ban:['thunderbolt']},{shiny:true},{rank:4},{id:26}]){
    Object.assign(state.mons[0],change);
    assert.deepEqual(scoreRoster(state,cold).rows,scoreRoster(state).rows);
  }
});
console.log('PASS: gem keys, shared inventory, duplicate scores and incremental invalidation');
