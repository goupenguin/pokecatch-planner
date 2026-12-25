'use strict';
const assert=require('node:assert/strict');
global.self=global;require('../chrome/raid417');
const f=u=>String(u).startsWith('f:'),own=['a','b','c'],guests=['f:r:1','f:r:2','f:s:3','f:s:4','f:t:5'];
function perms(r,n,p=[]){
  if(!n)return [p];
  return r.flatMap((x,i)=>perms([...r.slice(0,i),...r.slice(i+1)],n-1,[...p,x]));
}
let total=0,longest=0;
for(const mine of [0,1,2].flatMap(n=>perms(own,n)))for(const loans of [0,1,2,3,4].flatMap(n=>perms(guests,n)))
for(const goal of [0,1,2,3,4]){
 const a=mine.concat(loans),wanted=own.slice(0,2).concat(guests.slice(0,goal));
 let steps=0;
 for(;steps<32;steps++){
   assert(a.length<=6&&new Set(a).size===a.length);
   const extra=a.length>wanted.length?a.findIndex(u=>f(u)&&!wanted.includes(u)):-1;
   if(extra>=0){a.splice(extra,1);continue}
   const next=PCMega417.raidMove530([...a,...Array(6-a.length).fill('')],wanted);
   if(!next)break;
   const {uid,to}=next;
   assert(to>=0&&to<6&&uid);
   if(a.includes(uid)){
     a.splice(a.indexOf(uid),1);a.splice(to,0,uid);
   }else{
     const seats=a.filter(x=>f(x)===f(uid));
     if(seats.length===(f(uid)?4:2)){
       assert.equal(to,a.indexOf(seats.at(-1)),'native forces the last seat on this side');
       a[to]=uid;
     }else if(a[to]&&f(a[to])===f(uid))a[to]=uid;
     else a.push(uid);
     a.sort((x,y)=>Number(f(x))-Number(f(y)));
   }
 }
 assert.deepEqual(a,wanted);
 longest=Math.max(longest,steps);total++;
}
assert(total>10000&&longest<=12);
console.log('PASS split moves',total,'longest',longest);
const mon=(i,loan=false,npc=false)=>({u:'k'+i,i,l:100,r:2,borrowed:loan,npc});
const pair=[mon(1),mon(2)],options={npcs:[mon(3,false,true),mon(4,false,true),mon(5,false,true),mon(6,false,true)]};
const pool=[mon(7,true),mon(8,true),mon(9,true)];
let fastest=2;
global.PCC={BOSSRULE:{daily:{}},teamLegal:()=>true,canAdd:()=>true,shinyCtx:()=>({}),isLegend:()=>false,
 bossWin:(id,t,sh,n)=>{
   const count=t.filter(x=>x.borrowed).length;
   return {win:count===3?.99:1,trial:{meanWinSteps:count>=fastest?50:60,meanTurns:10},dealt:100+count,samples:n};
 }};
const run=()=>PCMega417.friends472({},1,pair,pool,options);
assert.equal(run().team.length,2);assert.equal(run().meanWinSteps,50);
fastest=0;assert.equal(run().team.length,0);
console.log('PASS full wins prefer speed and equal speed saves quota');
