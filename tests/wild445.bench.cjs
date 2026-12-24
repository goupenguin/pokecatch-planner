'use strict';
const assert=require('node:assert/strict');
const src=require('node:fs').readFileSync('chrome/core.js','utf8');
const old=require('node:child_process').execFileSync('git',['show','cee36f1:chrome/core.js'],{encoding:'utf8',maxBuffer:4<<20});
const load=code=>Function('self','globalThis',code+'\nreturn globalThis.PCP;')({},{});
const W={ch:[{i:0,reg:'kanto',label:'A',routes:[{nm:'field',wild:4}]}]};
const mons=Array.from({length:1200},(_,i)=>({i:i%151+1,wk:i,s:1}));
const base={wildN:1300,mons,rst:{ch:1},story:{unlocked:2}};
const make=(n,at)=>Array.from({length:n},(_,j)=>({ci:0,nm:'field',id:25,at:at+j,createdAt:100}));
const inputs=[[make(1,1400),true],[make(20,1400),true],[make(20,1400),false],[make(20,1250),true]];
function measure(P,loops){
  const start=performance.now(),cpu=process.cpuUsage();let check=0;
  for(let i=0;i<loops;i++)for(const [q,allowUnlock] of inputs){
    const r=P.wildLockQueueReconcile(q,{...base,wildN:base.wildN+i%4},W,null,{now:1000,allowUnlock});
    check+=r.missed.length+r.settled.length+r.queue.items.length;
  }
  const us=process.cpuUsage(cpu);
  return {ms:performance.now()-start,cpu:(us.user+us.system)/1000,check};
}
const A=load(old),B=load(src);
let visits=0;
const counted=mons.map(m=>({get o(){visits++;return false},...m}));
const cost=[];
for(const P of [A,B]){
  visits=0;
  const results=inputs.map(([q,allowUnlock])=>P.wildLockQueueReconcile(q,{...base,mons:counted},W,null,{now:1000,allowUnlock}));
  cost.push({results,visits});
  measure(P,50);
}
assert.deepEqual(cost[0].results,cost[1].results);
assert.ok(cost[1].visits<cost[0].visits*.8);
const runs=[[],[]];
for(let i=0;i<7;i++)for(const k of i%2?[1,0]:[0,1])runs[k].push(measure(k?B:A,180));
const median=xs=>xs.sort((a,b)=>a-b)[3];
console.log(runs.map((r,i)=>({visits:cost[i].visits,ms:median(r.map(x=>x.ms)),cpu:median(r.map(x=>x.cpu))})));
