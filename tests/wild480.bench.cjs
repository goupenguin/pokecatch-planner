'use strict';
// Run on the same snapshots as the previous release. No game or network access.
const fs=require('node:fs'),assert=require('node:assert/strict'),cp=require('node:child_process');
const W={ch:[{i:0,reg:'kanto',label:'A',routes:[{nm:'field',wild:4}]}]};
const queue=Array.from({length:20},(_,i)=>({uid:'book'+i,ci:0,nm:'field',part:1,id:25,at:1180+i,createdAt:101}));
const mons=Array.from({length:1200},(_,i)=>({i:25,wk:i,s:1}));
const s={seed:{id:'A',since:1},wildN:1200,mons,rst:{ch:0,battle:false},story:{unlocked:1}};
function load(old){
 const read=n=>old?cp.execFileSync('git',['show','908648f:chrome/'+n+'.js'],{encoding:'utf8',maxBuffer:8<<20}):fs.readFileSync('chrome/'+n+'.js','utf8');
 const P=Function('self','globalThis',read('core')+'\nreturn globalThis.PCP')({},{});
 const g=read('game');
 const rows=Function('PCP','lockTrail',g.slice(g.indexOf('function snipeRows('),g.indexOf('function saveSnipeResults('))+'\nreturn snipeRows')(P,null);
 const book=P.wildLockQueueNormalize(queue,W,s);
 return x=>rows(x,P.wildLockQueueReconcile(book,x,W,null,{now:900,reuseReceipts:true}),900);
}
const a=load(true),b=load(false),runs=[[],[]],calls=[a,b];
let count=0;
const counted={...s,mons:s.mons.map(m=>({...m,get s(){count++;return 1}}))};
const visits=calls.map(f=>{count=0;const data=f(counted);return {data,count}});
assert.deepEqual(visits[0].data,visits[1].data);assert.equal(visits[0].data.length,20);
assert(visits[1].count<=visits[0].count*.8);
for(let r=-3;r<9;r++)for(const j of r%2?[1,0]:[0,1]){
 const f=calls[j],t=performance.now();
 let n=0;for(let k=0;k<150;k++)n+=f(s).length;
 assert.equal(n,3000);if(r>=0)runs[j].push(performance.now()-t);
}
console.log('Same 1200 members, 20 late receipts. Reads, median ms per 150 reconciliations:',runs.map((l,i)=>[visits[i].count,l.sort((a,b)=>a-b)[4]]));
