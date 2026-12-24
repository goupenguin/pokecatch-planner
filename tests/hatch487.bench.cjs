'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const data=require('../chrome/data/rewards.json'),names=Object.keys(data.by);
function load(base){
  const ctx={console,performance,setTimeout,clearTimeout};
  ctx.self=ctx;
  vm.runInNewContext(fs.readFileSync(base+'/chrome/core.js','utf8'),ctx);
  return ctx.PCP;
}
const a=load(process.argv[2]||'dist/base487'),b=load('.');
const week='2026-12-28',old='2026-12-21',seeds=Array.from({length:10},(_,i)=>({id:'test'+i,since:444}));
const base={story:{unlocked:101,chapter:95},travelTo:names,mons:Array.from({length:800},(_,i)=>({i:i%620+1,s:i%3===0,reg:'kanto'}))};
const fixtures=seeds.map(seed=>({...base,seed}));
const queues=[{paid:{[week]:200}},{paid:{[week]:0}},{eggs:[old,week].flatMap(w=>data.floors.map(f=>({w,f}))),paid:{[week]:200}}];
for(const p of queues){
  const project=xs=>JSON.stringify(xs.map(({id,w,f,size,waiting})=>[id,w,f,size,waiting]));
  for(const s of fixtures)assert.equal(project(a.rewards174(s,p,data,week)),project(b.rewards174(s,p,data,week)));
  const run=pcp=>{
    let n=0;
    const t=performance.now();
    for(let i=0;i<1000;i++){const r=pcp.rewards174(fixtures[i%10],p,data,week);n+=(r[0]?.id||0)+r.length}
    return [performance.now()-t,n];
  };
  const times=[[],[]];
  for(let k=0;k<9;k++){
    const v=(k%2?[a,b]:[b,a]).map(run);
    if(!(k%2))v.reverse();assert.equal(v[0][1],v[1][1]);
    if(k>=2)v.forEach(([ms],i)=>times[i].push(ms));
  }
  const [before,after]=times.map(v=>v.sort((x,y)=>x-y)[3]);
  console.log('1000 ×',a.rewards174(fixtures[0],p,data,week).length,'eggs',before.toFixed(2),after.toFixed(2),'ratio',(after/before).toFixed(3));
}
