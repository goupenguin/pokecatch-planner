'use strict';
// A second oracle for ten-slot mixed teams. Try every possible subset of
// slots that stays in order. New cards and outgoing slots are interchangeable
// only in these unrestricted samples. There are at most 1,024 subsets.
const assert=require('node:assert/strict');
require('../chrome/team-switch630.js');
const {planEventOps,runEvent}=PCTeamSwitch630;
const goal=[...'abcdefghij'],pool=goal.concat([...'0123456789']);
const members=new Map(pool.map((u,i)=>[u,{u,i}]));
const legalTeam=ms=>new Set(ms.map(m=>m.i)).size===ms.length,tapKey=m=>m.i;
const sets=Array.from({length:1<<10},(_,mask)=>goal.flatMap((_,i)=>mask>>i&1?[i]:[]))
 .sort((a,b)=>b.length-a.length);
function distance(row){
 const old=row.map(u=>goal.includes(u)?u:'*'),dest=goal.map(u=>row.includes(u)?u:'*');
 const keep=sets.find(set=>{
   let cursor=-1;
   for(const i of set){
    cursor=dest.indexOf(old[i],cursor+1);
    if(cursor<0)return false;
   }
   return true;
 });
 return dest.filter(x=>x==='*').length+goal.length-keep.length;
}
let seed=687,steps=0,drags=0,worst=0,cases=0;
const random=n=>((seed=Math.imul(seed,1664525)+1013904223>>>0)>>>8)%n;
function test(start){
 const current=start.slice(),minimum=distance(start);
 let route=[];
 let n=0;
 for(;;){
  if(!route.length)route=planEventOps(current,goal,members,{},{legalTeam,tapKey,path:process.argv.includes('--path')});
  const op=route.shift();
  if(!op)break;
  const {type,uid,to}=op;
  const from=current.indexOf(uid);
  if(type==='remove'){
   assert(!goal.includes(uid)&&current[to]===uid);
   assert(op.preflight&&goal.includes(op.preflight)&&!current.includes(op.preflight));
   current.splice(to,1);current.push('');
  }else if(type==='move'){
   assert(from>=0&&from!==to);
   current.splice(from,1);current.splice(to,0,uid);drags++;
  }else{
   assert(from<0&&goal.includes(uid)&&!goal.includes(current[to]));
   if(type==='add')assert.equal(to,current.indexOf(''));
   else{assert.equal(type,'replace');drags++}
   current[to]=uid;
  }
  assert.deepEqual(op.expected,current);
  assert(++n<=minimum,JSON.stringify({start,minimum,n,current}));
 }
 assert.deepEqual(current,goal);assert.equal(n,minimum);
 steps+=n;worst=Math.max(n,worst);cases++;
}
for(let k=0;k<4096;k++){
 const choices=pool.slice(),size=k%2?10:random(11);
 test(goal.map((_,i)=>i<size?choices.splice(random(choices.length),1)[0]:''));
}
for(let i=0;i<10;i++){
 const row=goal.slice();row.splice(i,1);row.unshift('0');test(row);
}
console.log('PASS',cases,'mixed ten-slot transitions at the subset bound,',steps,'actions,',drags,'drags, max',worst);
(async()=>{
 const start=['0',...goal.slice(0,-1)];
 let calls=0;
 await assert.rejects(runEvent({read:()=>start.slice(),target:goal,members,legalTeam,tapKey,
   slots:()=>{throw Error('must not touch the outgoing card')},check(){},progress(){},
   locate:async uid=>{assert.equal(uid,'j');calls++;return null}
 }),/找不到可上场/);
 assert.equal(calls,1);
 console.log('PASS missing newcomer blocks the first tap');
})().catch(e=>{console.error(e);process.exitCode=1});
