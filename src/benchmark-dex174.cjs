'use strict';
const path=require('path'),assert=require('assert/strict');
const ids=Array.from({length:721},(_,i)=>i+1);
const mons=ids.map(i=>({i,u:i,s:i%3===0})),snap={mons,dexCaught:ids,dexShiny:ids.filter(i=>i%3===0)};
const pair=process.argv.slice(2).map(d=>{
  const dir=path.resolve(d);require(path.join(dir,'calc.js'));
  const C=global.PCC;C.setData({species:require(path.join(dir,'data/species.json'))});
  return ()=>C.shinyCtx({...snap,dexShiny:[...snap.dexShiny]}).reg;
});
assert.deepEqual(pair[0](),pair[1]());
const times=[[],[]];
for(let i=0;i<11;i++)for(const j of i%2?[1,0]:[0,1]){
 const t=performance.now();
 for(let k=0;k<500;k++)pair[j]();
 if(i>1)times[j].push(performance.now()-t);
}
const [a,b]=times.map(x=>x.sort((a,b)=>a-b)[4]);
console.log('dex',a.toFixed(3),b.toFixed(3),(b/a*100).toFixed(1)+'%');
