'use strict';
// Run with node src/test-equivalence176.cjs ../previous/chrome chrome
const path=require('path'),assert=require('node:assert/strict'),{execFileSync}=require('child_process');
if(process.argv[2]!=='--run'){
 const run=d=>execFileSync(process.execPath,[__filename,'--run',path.resolve(d)],{encoding:'utf8',timeout:180000});
 const a=run(process.argv[3]||'chrome');
 if(process.argv[2])assert.equal(a===run(process.argv[2]),true,'simulation mismatch');
 console.log('PASS',a);
}else{
 global.self=global;
 const req=require('module').createRequire(process.argv[3]+'/worker.js');
 for(const k of ['core','calc','compute'])req('./'+k);
 const D=Object.fromEntries(['species','ug','boss','xp','taste','evo','live','bloc','moves','farm','story'].map(k=>[k,req('./data/'+k+'.json')]));
 PCJ.setData(D);
 const hash=require('crypto').createHash('sha256');
 const record=value=>hash.update(JSON.stringify(value));
 const team=[132,149,373,380,445,6,9,376,94,3,248,130].map((i,k)=>({u:k+1,i,l:100,r:k%6,s:k%2,b:k%2?['tackle']:[],w:'box'}));
 const sh=PCC.shinyCtx({dexShiny:[6,149,130]});
 let n=0;
 for(const b of Object.keys(D.ug.biomes))for(const start of [1,150])for(const seed of [5,17,7]){
  for(let k=0;k<4;k++){
   const members=[team[1],team[4],{...team[k*3],l:k===2?92:100}];
   for(const fn of [PCC.ugDepthFast,PCC.ugDepth]){
    let samples=[],meta={};
    const v=fn(b,members,sh,start,12,seed,samples,meta);
    record([v,samples,meta]);n+=samples.length;
   }
  }
 }
 let count=0;
 for(const double of [false,true])for(const autoSwitch of [false,true])for(const seed of [0,1,916,0xffffffff,0]){
  const options={double,autoSwitch,seed,power:1,hpMult:1.1,dmgMult:1};
  record(PCC.storyWin(team.slice(0,6),team.slice(6),sh,1000,options));count++;
 }
 assert(n>=1728);console.log('underground samples',n,'story scenarios',count,hash.digest('hex'));
}
