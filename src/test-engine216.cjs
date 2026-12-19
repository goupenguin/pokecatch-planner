'use strict';
// Fixed synthetic combat replay. Generate the expected digest from the
// extracted 2.1.15 Chrome package, never from the implementation under test.
const assert=require('node:assert/strict'),path=require('node:path');
const digest=require('node:crypto').createHash('sha256');
const dir=path.resolve(process.argv[2]||__dirname);
global.self=global;
require(dir+'/core.js');require(dir+'/calc.js');
const data={};
for(const k of ['species','bloc','boss','xp','evo','live','moves','taste','ug','farm','story','mega','wild','guides','rewards'])data[k]=require(dir+'/data/'+k+'.json');
PCC.setData(data);
const seed={id:216,since:12345};
const ids=[3,6,9,149,130,448,214,306,473,405,376,132,445,65,59,468,212,143];
let fixed=0,trials=0,expeditions=0;
const add=r=>digest.update(JSON.stringify(r)+'\n');
const build=(tier,level)=>PCP.slim({trainer:seed,adv:{chapter:90,unlocked:101,badges:[]},
  mons:ids.map((id,i)=>({uid:i+1,id,level,rank:tier,shiny:i%3===1})),under:{n:1,extra:3}});
for(const tier of [0,5]){
 const s=build(tier,100);
 s.bossNight=tier===5;
 const sh={...PCC.shinyCtx(s),ugLimit:721};
 for(const b of ['flooded','volcanic','crystal','dark','ancient','galleries']){
   for(let j=0;j<6;j++){
     const team=s.mons.slice(j*3,j*3+3);
     for(const from of [1,75,150])for(const coin of [true,false]){
       const result=PCC.ugFixed252(b,team,{...sh,ugCoin252:coin},from,seed,tier*6+j,true);
       assert(result&&Number.isFinite(result.seconds)&&result.trace.length===result.floor-from+1,JSON.stringify([b,j,from,coin,result?.trace?.length,result?.floor,result?.seconds]));
       add(result);fixed++;
     }
     const meta={},floors=[];
     const score=PCC.ugDepth(b,team,sh,1,32,216,floors,meta);
     assert.equal(floors.length,32);assert.equal(score,floors.reduce((a,b)=>a+b,0)/32);
     add([score,floors,meta]);expeditions++;
   }
 }
 for(const id of [71501,73821,493,645])for(const start of [0,6,12]){
   const team=s.mons.slice(start,start+6);
   for(const trialSeed of [20261210,570141,7353323]){
     for(const n of [64,192,320,2000]){
       const result=PCC.bossWin(id,team,sh,n,{trialSeed});
       assert(!result.invalid&&result.trial?.n===n,JSON.stringify([id,start,n,result]));
       add(result);trials+=n;
     }
   }
 }
}
const actual=digest.digest('hex');
console.log({fixed,expeditions,trials,actual});
assert.equal(actual,'691bea7a49c8566fa18e5ba4155b1fe9bcfa0e8de344dad9c8f7d8f18325eaa0');
