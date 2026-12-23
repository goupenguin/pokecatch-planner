'use strict';
// No save or real IDs. The UI compacts slots on removal and uses insertion
// (not a two-way swap) when a member is dragged within the team.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const code=fs.readFileSync('chrome/game.js','utf8');
const next=vm.runInNewContext(code.slice(code.indexOf('  function nextEventMove'),code.indexOf('  function bossBlocker'))+';nextEventMove');
function run(before,goal,swap=false){
 const a=before.map(String),b=goal.map(String),by=new Map([...a,...b].map(u=>[u,{i:u}]));
 let count=0,simple=false;
 for(;;){
   const move=next(a,b,by,simple);
   if(!move)break;
   const {uid,to}=move,from=a.indexOf(uid);
   assert(to>=0&&to<a.length&&b.includes(uid)&&to!==from);
   if(from<0){
     assert(!b.includes(a[to]),'do not remove a wanted member');
     if(!a[to])assert.equal(a.indexOf(''),to,'append must use first empty slot');
     a[to]=uid;
   }else if(swap){
     [a[from],a[to]]=[a[to],a[from]];
     if(Math.abs(from-to)>1)simple=true;
   }else{
     a.splice(from,1);a.splice(to,0,uid);
   }
   assert(++count<=b.length*2,'must converge');
 }
 assert.deepEqual(a,b);
 return count;
}
const a=[1,3,4,6,7,8,9,'','',''],b=[10,11,13,8,14,15,16,9,1,12];
const moves=run(a,b);
assert(moves<=10,'ten slots should not need '+moves+' drags after removing conflicts');
assert.equal(run(b,b),0);
assert.equal(run(b.slice(1).concat(b[0]),b),1);
assert.equal(run([b.at(-1),...b.slice(0,-1)],b),1);
assert.equal(run(Array(10).fill(''),b),10);
let seed=412;
const rand=n=>((seed=Math.imul(1664525,seed)+1013904223>>>0)>>>8)%n;
for(const n of [2,3,6,10])for(let i=0;i<1000;i++){
 const team=b.slice(0,n),all=[...team,...Array.from({length:n},(_,j)=>100+j)];
 const picked=Array.from({length:n},()=>all.splice(rand(all.length),1)[0]);
 if(i%2)picked.fill('',rand(n));
 assert(run(picked,team)<=n);
 run(picked,team,true);
}
console.log('PASS FAST412',moves,'moves after blockers, 8000 mixed insert/swap cases');
