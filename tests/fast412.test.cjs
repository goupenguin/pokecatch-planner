'use strict';
// No save or real IDs. The UI compacts slots on removal and uses insertion
// (not a two-way swap) when a member is dragged within the team.
const assert=require('node:assert/strict');
require('../chrome/team-switch630.js');
const {planEventOps}=PCTeamSwitch630;
function run(before,goal,swap=false){
 const a=before.map(String),b=goal.map(String),by=new Map([...a,...b].map(u=>[u,{i:u}]));
 let count=0;
 for(;;){
   const [move]=planEventOps(a,b,by,{}, {legalTeam:()=>true,swap});
   if(!move)break;
   const {uid,to}=move,from=a.indexOf(uid);
   assert(to>=0&&to<a.length);
   if(move.type==='remove'){
     assert(swap&&from===to&&!b.includes(uid),'only an outgoing party member may leave');
     a.splice(from,1);a.push('');
   }else if(from<0){
     assert(b.includes(uid)&&!b.includes(a[to]),'do not remove a wanted member');
     if(!a[to])assert.equal(a.indexOf(''),to,'append must use first empty slot');
     a[to]=uid;
   }else if(swap){
     [a[from],a[to]]=[a[to],a[from]];
   }else{
     a.splice(from,1);a.splice(to,0,uid);
   }
   if(move.type==='move')assert.notEqual(to,from);
   for(const u of before.map(String))if(b.includes(u))assert(a.includes(u));
   if(move.expected)assert.deepEqual(a,move.expected);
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
 assert(run(picked,team,true)<=n);
}
console.log('PASS FAST412',moves,'moves after blockers, 8000 mixed native insert/swap edits');

// A slot swap instead of a native insertion is an unexpected edit. The old
// standalone helper simulated another protocol. The live picker must stop.
(async()=>{
 const target=['b','c','d','a'],current=['a','b','c','d'];
 const members=new Map(current.map(u=>[u,{u}]));
 let drags=0;
 await assert.rejects(PCTeamSwitch630.runEvent({
   read:()=>current.slice(),target,members,legalTeam:()=>true,check:()=>{},progress:()=>{},
   slots:()=>current.map(uid=>({dataset:{uid},matches:()=>false,isConnected:true})),
   drag:async(cell,to)=>{
     const from=current.indexOf(cell.dataset.uid);
     [current[from],current[to]]=[current[to],current[from]];
     drags++;
   }
 }),/换队途中变了/);
 assert.equal(drags,1);
 console.log('PASS unexpected two-slot swap stops after the first gesture');
})().catch(e=>{console.error(e);process.exitCode=1});
