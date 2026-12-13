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
});
importScripts('giant.js');
const bloc=require('./data/bloc.json');
PCC.setData({species,bloc});
const index=PCC.scoreIndex(PCGIANT_GLOBAL);
const all=PCGIANT_GLOBAL.rows.map(({id,atkStat})=>({
  i:id,u:String(id),s:1,r:5,l:100,taste:{up:{[atkStat]:25,spe:25}}
}));
const full={bonus:()=>.2};
const cold=index(all,full);
assert.equal(cold.computed,Object.keys(species.sp).length);
for(const row of cold.scores.values()){
  assert(row.base>0&&row.base<=100);
  assert.equal(row.training,100);
}
assert.equal(index(all,full).computed,0);
const mons=[sample,{...sample,u:'other'}];
const first=index(mons,full);
assert.equal(first.scores.size,2);
assert.equal(first.scores.get('test').base,first.scores.get('other').base);
for(const [change,n] of [[{x:35},0],[{l:74},1],[{taste:{h:'def',up:{atk:4}}},1],[{s:1},1],[{r:4},1],[{i:26},1]]){
  Object.assign(mons[0],change);
  const delta=index(mons,full);
  assert.equal(delta.computed,n);
  assert.deepEqual(delta.scores,PCC.scoreIndex(PCGIANT_GLOBAL)(mons,full).scores);
}
assert.equal(index(mons,{bonus:()=>.18}).computed,1);
console.log('PASS: gem keys, inventory, 908 base scores, duplicate members and incremental training');
