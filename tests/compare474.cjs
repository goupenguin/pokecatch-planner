'use strict';
const {isMainThread, Worker, workerData, parentPort}=require('node:worker_threads');
const {simulate,pulse,center}=require('./push474sim.cjs');
const assert=require('node:assert/strict');
global.PCP={};require('../chrome/push425.js');
// Three strategies by default. For the 12-way run: node tests/compare474.cjs 36 240 10000 all
const all=['guided','pulse','center','follow','contra','near','slot','fan','split','evade','bridge','tap'];
const modes=process.argv[5]==='all'?all:process.argv[5]?.split(',')||all.slice(0,3);
assert(modes.length&&modes.every(m=>all.includes(m)));
const count=Number(process.argv[2]||1),shots=Number(process.argv[3]||96);
assert(Number.isSafeInteger(count)&&count>=1&&count<=10000&&Number.isSafeInteger(shots)&&shots>0&&shots<3300);
const rich=require('node:fs').readFileSync(require.resolve('../chrome/push425.js'),'utf8');
assert(rich.includes('(raw-136)*.14'));
const choices={follow:.36,contra:-.25,near:.065,slot:.62};
const alt=Object.fromEntries(Object.entries(choices).filter(([k])=>k===workerData?.mode).map(([k,v])=>{const c={}; new Function('PCP',rich.replace('(raw-136)*.14','(raw-136)*'+v))(c);return [k,c]}));
function adaptive(mode){
  let prev,at=-1;
  return function guided({coins,paid,t}){
    const time=Math.floor(t/4)*4;
    if(time!==at){
      const items=coins.filter(c=>c.item).map(c=>[c.x,c.y,'it:'+c.item,c.z||0]);
      prev=(alt[mode]||PCP).pushAim474({board474:{t:time,items}},prev);at=time;
    }
    if(mode==='fan')return [103,120,136,152,169][paid%5];
    if(mode==='split')return prev?(prev.left?104:168):pulse({paid});
    if(mode==='evade')return prev?(prev.left?168:104):pulse({paid});
    if(mode==='bridge')return prev?136+(prev.left?-27:27)*(paid%2):pulse({paid});
    if(mode==='tap')return 136+(paid%2?33:-33);
    return prev?.target??pulse({paid});
  };
}
if(isMainThread){
 const rows=[],jobs=[];
 for(let i=0;i<count;i++)for(const mode of modes)jobs.push({seed:i+1+(+process.argv[4]||0),mode,total:shots});
 function next(){
   if(!jobs.length)return;
   const w=new Worker(__filename,{workerData:jobs.shift()});
   w.on('message',r=>{rows.push(r);console.log(JSON.stringify(r));next()});
 }
 for(let i=0;i<Math.max(1,Math.min(6,require('os').availableParallelism()>>1));i++)next();
 process.on('beforeExit',()=>{assert.equal(rows.length,count*modes.length);let sums={};for(const r of rows)for(const k of ['paid','items','lostItems','lostCoins','won','net','sec','holes']){let q=sums[r.strategy]??={};q[k]=(q[k]||0)+r[k]}console.log(JSON.stringify(sums))});
}else {
 const {seed,mode,total}=workerData;
 parentPort.postMessage({...simulate(seed,['center','pulse'].includes(mode)?mode:adaptive(mode),total,seed*.153),strategy:mode});
}
