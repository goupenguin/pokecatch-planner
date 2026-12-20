'use strict';
// The expected result is from the unmodified 2.1.15 Chrome archive.
// Exercise the cold and repeated rows in a different order on each ally.
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
const dir=path.resolve(process.argv[2]||__dirname);
const sha=require('node:crypto').createHash('sha256');
global.self=global;require(dir+'/core.js');
let code=fs.readFileSync(dir+'/calc.js','utf8');
assert(code.includes('G.PCC=C;'));
code=code.replace('G.PCC=C;','G.PCC=C;G.inspect216={compileAlly,compileLite,bossModeCfg};');
vm.runInThisContext(code,{filename:'calc.js'});
const d=Object.fromEntries(['species','bloc','boss','xp','evo','live','moves','taste','ug','farm','story','mega','wild','guides','rewards'].map(k=>[k,require(dir+'/data/'+k+'.json')]));
PCC.setData(d);
const {compileAlly,compileLite,bossModeCfg}=inspect216;
const ids=[3,6,9,132,65,212,445,143,376,149,468,306];
let compared=0,cold=0;
for(const night of [false,true]){
 const s={dexCaught:ids,dexShiny:[3,6,9],bossNight:night,bossWeather:{645:'rain'}},sh=PCC.shinyCtx(s);
 const team=ids.map((i,j)=>({i,u:j+1,l:100-j,r:j%6,s:j%2,w:'box',b:j%3?[]:['tackle']}));
 for(const bid of [71501,73821,493,645,143,214]){
   const cfg=bossModeCfg(bid,PCC.bossIdx(bid),team.slice(0,6),null,sh);
   for(const [j,m] of team.entries()){
     const a=compileAlly(m,sh,cfg),lite=compileLite(m,sh,cfg);
     const keys=['aBest','bBest','bCnt','bBst'];
     assert.deepEqual(keys.map(k=>lite[k][0]),keys.map(k=>a[k][0]));
     cold+=a.aBest.filter(Boolean).length;
     const order=Array.from({length:9},(_,k)=>(k*5+j)%9);
     for(const idx of order){
       // Counter/burst can be selected before this ally acts.
       const burst=!!(idx%2),row=burst?a.bBst:a.bCnt;
       const chosen=row[idx]??a.reaction(burst,idx);
       const normal=a.lethal(false,idx,47),enemy=a.lethal(true,idx,19);
       assert.equal(chosen,row[idx]);assert.equal(a.lethal(false,idx,47),normal);
       const moves=keys.map(k=>a[k][idx]);
       assert(moves.every(Boolean));
       sha.update(JSON.stringify([bid,m.i,idx,...moves,normal,enemy])+'\n');
       compared++;
     }
   }
 }
}
const result=sha.digest('hex');
console.log({compared,cold,result});
assert.equal(compared,1296);
assert.equal(result,'d378e69ae7b11222184e807c9d8ee94ab04c6f373e5f4ede040231596abb1842');
