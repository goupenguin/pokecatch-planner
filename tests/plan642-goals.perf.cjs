// Run via plan642-goals.test.cjs --bench.
module.exports=function bench(files,D,setup){
const assert=require('node:assert/strict');
global.self=global;
for(const f of files)require('../chrome/'+f+'.js');
const {snap,event,tower,info}=setup(D);
for(let i=0;i<1277;i++)snap.mons.push({i:149,u:'bench'+i,w:'box',l:74,r:4,s:0});
event('candy');event('bloc');tower();
const read=s=>PCInvestView.readGoals642(s,info);
const now=read(snap);
assert.equal(now.length,3);
function sample(n,fresh){
  const t=performance.now();
  for(let i=0;i<n;i++){
    const row=read(fresh?{...snap,readAt:i}:snap);
    if(row.length!==now.length)throw Error('changed');
  }
  return +((performance.now()-t)/n*1000).toFixed(1);
}
for(const cold of [true,false]){
  const a=Array.from({length:7},()=>sample(cold?8:40,cold));
  console.log(cold?'fresh':'reopen',snap.mons.length,'median us',a.sort((a,b)=>a-b)[3]);
}
};
