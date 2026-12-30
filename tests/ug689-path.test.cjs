'use strict';
// Exercise the shared statistical route against the independent, step-by-step
// route used for uncached battles. No real player data or online service.
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
global.self=global.window=global;
for(const f of ['core','combat-core569','engine-data570'])require('../chrome/'+f+'.js');
const D=Object.fromEntries(['species','ug','rewards','xp','live','taste','evo','bloc','moves'].map(k=>[k,require('../chrome/data/'+k+'.json')]));
const src=fs.readFileSync(path.join(__dirname,'../chrome/calc.js'),'utf8');
const map='const map=sharedFixed?fixedMap218';
assert.equal(src.split(map).length,2);
const prepare=code=>{
  vm.runInThisContext(code,{filename:'calc.js'});
  PCC.setData(D);
  return PCC;
};
const ref=prepare(src.replace(map,'const map=!fixed?null:sharedFixed?fixedMap218'));
const fast=prepare(src);
let comparisons=0,trials=0;
function compare(b,team,sh,start,n,seed){
  const go=c=>{
    const samples=[],meta={};
    const result=c.ugDepth(b,team,sh,start,n,seed,samples,meta);
    return {result,samples,meta};
  };
  const got=go(fast),expected=go(ref);
  assert.deepEqual(got,expected,b+' start '+start+' n '+n+' team '+team.map(m=>m.i));
  assert.equal(got.samples.length,n);
  comparisons++;trials+=n;
  return got;
}
const sh={ugLimit:721,bonus:m=>m.s ? .12 : 0};
const make=(i,j)=>({i,l:100,r:5,s:j%2,u:'m'+j,w:'box',b:[]});
const teams=[[64602,384,149],[132,91,214],[149,149,6],[130,65,68],[25,129,201],[644,150,149],[64602,384,445]].map(ids=>ids.map(make));
teams[1][2].b=['pin-missile'];
teams[2][1].s=0; // identical combat stats to exercise tie order
teams[3][1]={...teams[3][1],borrowed:true,sb:8,statMult:1.1,bonus:10};
teams[4].forEach((m,j)=>Object.assign(m,{l:j+1,r:0}));
teams[5][0].taste={up:{atk:25},h:'spe'};
const themes=Object.keys(D.ug.biomes);
for(const [i,b] of themes.entries()){
  for(const [j,team] of teams.entries()){
    const start=[1,25,75,100,150][(i+j)%5];
    for(const n of [4,17,11])compare(b,team,sh,start,n,i%2?7:0);
  }
}
// A shared path can be extended by a later, stronger team. Include one
// fight whose pre-shuffle generator would be zero without the fallback.
const zero=(Math.imul(1,2654435761)^Math.imul(1,2246822519)^Math.imul(1,3266489917))>>>0;
for(const seed of [zero,-1,4027])for(const team of [teams[4],teams[0],teams[6],teams[2]])compare('dark',team,sh,1,32,seed);
for(const team of [teams[0],teams[6],teams[1]])compare('ancient',team,sh,75,256,23);
const growth={...sh,ugXp123:{mult:1,cap:100}},growing=teams[3].map(m=>({...m,l:74,x:100}));
compare('volcanic',growing,growth,1,8,23);
for(const seq of [0,1,2,3]){
  const fixed=c=>c.ugFixed252('dark',growing,growth,1,{id:'synthetic',since:2},seq,true);
  assert.deepEqual(fixed(fast),fixed(ref));
}
let ticks=0;
fast.tick=()=>{if(++ticks===2)throw Error('cancelled')};
assert.throws(()=>fast.ugDepth('dark',teams[6],sh,25,64,16,[],{}),/cancelled/);
fast.tick=null;
compare('dark',teams[6],sh,25,64,16);
// Force several buffer expansions, two extra opponents, every camp and
// guard, and the terminal wall. Increasing the level again must clear the map.
const easy=structuredClone(D.ug);
Object.assign(easy.rules,{LV0:1,STEP:0,CAMP:1});
easy.rules.FOE_RANKS.AFTER=0;
easy.biomes.dark.wild=[129];easy.biomes.dark.guards=[129];
for(const c of [fast,ref])c.setData({ug:easy});
assert.equal(compare('dark',teams[0],sh,1,3,0).result,1000);
assert.equal(compare('dark',teams[1],sh,25,2,9).result,1000);
for(const c of [fast,ref])c.setData({ug:D.ug});
assert(compare('dark',teams[0],sh,1,3,0).result<1000);
console.log('PASS',themes.length,'themes',comparisons,'comparisons',trials,'trials, fixed growth, cancel and resume');
