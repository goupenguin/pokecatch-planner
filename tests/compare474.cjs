'use strict';
const {isMainThread, Worker, workerData, parentPort}=require('node:worker_threads');
const {simulate,pulse,center}=require('./push474sim.cjs');global.PCP={};require('../chrome/push425.js');
function adaptive(){
  let prev,at=-1;
  return function guided({coins,paid,t}){
    const time=Math.floor(t/4)*4;
    if(time!==at){
      const items=coins.filter(c=>c.item).map(c=>[c.x,c.y,'it:'+c.item,c.z||0]);
      prev=PCP.pushAim474({board474:{t:time,items}},prev);at=time;
    }
    return prev?.target??pulse({paid});
  };
}
if(isMainThread){
 const rows=[],jobs=[];
 const count=Number(process.argv[2]||1),shots=Number(process.argv[3]||96);
 require('node:assert/strict')(Number.isSafeInteger(count)&&count>=1&&count<=10000&&Number.isSafeInteger(shots)&&shots>0&&shots<3300);
 for(let i=0;i<count;i++)for(const mode of ['center','pulse','guided'])jobs.push({seed:i+1+(+process.argv[4]||0),mode,total:shots});
 function next(){
   if(!jobs.length)return;
   const w=new Worker(__filename,{workerData:jobs.shift()});
   w.on('message',r=>{rows.push(r);console.log(JSON.stringify(r));next()});
 }
 for(let i=0;i<Math.max(1,Math.min(6,require('os').availableParallelism()>>1));i++)next();
 process.on('exit',()=>{let sums={};for(const r of rows)for(const k of ['paid','items','lostItems','lostCoins','won','net','sec','holes']){let q=sums[r.strategy]??={};q[k]=(q[k]||0)+r[k]}console.log(JSON.stringify(sums))});
}else {
 const {seed,mode,total}=workerData;
 parentPort.postMessage(simulate(seed,mode==='guided'?adaptive():mode,total,seed*.153));
}
