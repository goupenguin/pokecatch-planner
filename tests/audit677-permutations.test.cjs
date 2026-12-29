'use strict';
// CPU-only switch stress test. Exhaust the six slots, never the player's box.
const assert=require('node:assert/strict');
require('../chrome/team-switch630.js');
const {planEventOps}=PCTeamSwitch630;
const a=['a','b','c','d','e','h'],b=['m','n','o','p','q','r'],g='f:x:0',h='f:y:0';
const members=new Map([...a,...b,g,h].map((u,i)=>[u,{u,i:i+1,borrowed:u.startsWith('f:')}]));
const legalZone=team=>team.filter(m=>m.borrowed).length<=1&&new Set(team.map(m=>m.i)).size===team.length;
const opts={legalTeam:legalZone};
const unique=a=>new Set(a).size===a.length;
const same=(a,b)=>a.length===b.length&&a.every((x,i)=>x===b[i]);
const perms=function*(arr){
  if(arr.length===0){yield [];return}
  for(let i=0;i<arr.length;i++)for(const tail of perms(arr.toSpliced(i,1)))yield [arr[i],...tail];
};
// Independent oracle by breadth-first search. All 720 arrangements on six slots.
const distance=new Map([[a.join(),0]]),queue=[a];
for(const line of queue)for(let from=0;from<6;from++)for(let to=0;to<6;to++){
 const test=line.toSpliced(from,1).toSpliced(to,0,line[from]);
 if(!distance.has(test.join())){distance.set(test.join(),1+distance.get(line.join()));queue.push(test)}
}
assert.equal(distance.size,720);
let cases=0,drags=0,max=0;
function run(initial,target,optimal){
 const cur=initial.slice();
 while(cur.length<6)cur.push('');
 const wanted=new Set(target),seen=new Set();
 let steps=0;
 for(;;){
   if(seen.has(cur.join())||steps>11)throw Error(JSON.stringify({initial,target,cur}));
   seen.add(cur.join());
   const [op]=planEventOps(cur,target,members,{},opts);
   if(!op)break;
   const {type,uid,to,expected}=op;
   assert(wanted.has(uid));assert(to>=0&&to<6);
   if(type==='move'){
     assert(cur.includes(uid));cur.splice(cur.indexOf(uid),1);cur.splice(to,0,uid);
   }else if(type==='replace'){
     assert(!wanted.has(cur[to]));assert(!cur.includes(uid));cur[to]=uid;
   }else{
     assert.equal(type,'add',JSON.stringify({initial,target,cur,op}));
     assert(!cur.includes(uid));assert.equal(to,cur.indexOf(''));cur[to]=uid;
   }
   if(expected)assert(same(cur,expected));
   const active=cur.filter(Boolean);
   assert(unique(active));assert(legalZone(active.map(u=>members.get(u))));
   steps++;
 }
 assert(same(cur,target),JSON.stringify({initial,cur,target}));
 if(optimal!=null)assert.equal(steps,optimal);
 max=Math.max(max,steps);drags+=steps;cases++;
}
for(const order of perms(a)){
 const d=distance.get(order.join());
 run(a,order,d);
 for(const key of a){
   const guest=u=>u===key?g:u;
   run(a.map(guest),order.map(guest),d);
 }
 // Every combination of retained/changed members, on a full team and after a partial fill.
 for(let mask=1;mask<64;mask++){
   const repl=order.map((u,i)=>mask>>i&1?b[i]:u);
   run(a,repl);
   run(a.slice(0,mask%6),repl);
 }
 for(let i=0;i<6;i++){
   const initial=a.with(i,g);
   for(let j=0;j<6;j++)run(initial,order.with(j,h));
 }
}
assert.throws(()=>planEventOps(a,[...a,a[0]],members,{},opts));
assert.throws(()=>planEventOps(a,a.with(0,a[2]),members,{},opts));
console.log('PASS',cases,'six-slot transitions,',drags,'drags, worst',max,'steps, 5040 shortest paths');
