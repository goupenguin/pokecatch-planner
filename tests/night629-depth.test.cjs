// Compare every sampled floor to the former three-prefix algorithm, including
// switches of caller order, rank, shiny bonus, loan status, seed and start.
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const base=path.resolve(__dirname,'../chrome');
const data={};
for(const key of ['species','bloc','boss','xp','evo','live','moves','taste','ug','farm','story','mega','wild','guides','rewards'])
  data[key]=require(path.join(base,'data',key+'.json'));
global.self=global;
for(const key of ['combat-core569','core','calc'])require(path.join(base,key+'.js'));
const fresh=PCC;
const src=fs.readFileSync(path.join(base,'calc.js'),'utf8');
const step='let cp=Math.max(sc0[r],sc1[r],sc2[r]);';
assert.equal(src.split(step).length,2);
const reference=src.replace(step,'let cp=Math.max(ensureSafeCp(e0,r,run,nO,lq),ensureSafeCp(e1,r,run,nO,lq),ensureSafeCp(e2,r,run,nO,lq));');
const old=process.argv[2]?fs.readFileSync(path.join(process.argv[2],'calc.js'),'utf8'):reference;
Function(old)();
const before=PCC;
assert.notEqual(before,fresh);
for(const c of [before,fresh])c.setData(data);
let total=0;
const sh={bonus:()=>.12};
for(const b of fresh.ugBiomes()){
 const pool=Object.keys(data.species.sp).map(Number).filter(id=>fresh.ugSupports(b,id));
 assert(pool.length>=12);
 for(const [seed,start] of [[5,1],[7,150]]){
  const mons=Array.from({length:12},(_,j)=>({i:pool[j*17%pool.length],u:'m'+j,l:100-j,r:j%6,s:j%2===0,borrowed:j===4,sb:15}));
  for(const [a,x,y,n] of [[0,1,2,40],[3,1,2,80],[3,4,2,120],[5,4,3,80],[6,3,7,80],[7,8,9,40],[11,8,10,200],[2,0,1,120],[1,2,0,40]]){
   const t=[mons[a],mons[x],mons[y]],one=[],two=[];
   const ref=before.ugDepthFast(b,t,sh,start,n,seed,one);
   assert.equal(fresh.ugDepthFast(b,t,sh,start,n,seed,two),ref);
   assert.equal(one.length,n);
   assert.deepEqual(two,one);
   total+=n;
  }
 }
}
assert.equal(fresh.ugBiomes().length,12);
console.log('PASS 12 caves, exact floor samples',total);
