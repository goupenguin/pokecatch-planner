// First baseline with real score tables. No previous version provided this ranking.
global.window=global.self=global;
for(const file of ['core','calc','giant'])require('../chrome/'+file);
PCC.setData(Object.fromEntries(['species','bloc','evo'].map(n=>[n,require('../chrome/data/'+n+'.json')])));
const assert=require('node:assert/strict');
for(const n of [100,721]){
 const s={mons:Array.from({length:n},(_,i)=>({u:i+1,i:i+1,s:true,w:'box',r:2,l:i===1?100:40,reg:'kanto'})),team:[1,2,3,4,5,6],story:{unlocked:101},seed:{id:13,since:22},dexShiny:[],dexCaught:[],under:{slots:[]}};
 const run=()=>PCC.pilotPassengers162(s,[100,100,96,89,83,77],t=>PCC.teamLegal(t,PCC.BOSSRULE.plain),true);
 const start=performance.now(),first=run(),cold=performance.now()-start;
 assert.equal(first.changes.length,1);assert(Number.isFinite(first.changes[0].priority));
 const warm=[];
 for(let j=0;j<51;j++){
  const t=performance.now(),r=run();warm.push(performance.now()-t);
  assert.equal(r.team[1].u,first.team[1].u);
 }
 console.log(n,cold.toFixed(3),warm.sort((a,b)=>a-b)[25].toFixed(3));
}
