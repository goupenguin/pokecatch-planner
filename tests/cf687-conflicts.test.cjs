'use strict';
// Ten newcomers, one departing twin of each. Ten edits can only replace
// each twin in place. With one extra action we may either move one member
// or remove one old twin. Try each such choice independently of the planner.
const assert=require('node:assert/strict');
global.self=global;
require('../chrome/core.js');
require('../chrome/calc.js');
require('../chrome/team-switch630.js');
const {planEventOps}=PCTeamSwitch630,rule=PCC.BOSSRULE.plain;
const target=[...'abcdefghij'],older=target.map(u=>u.toUpperCase());
const members=new Map(target.concat(older).map(u=>[u,{u,i:57+target.indexOf(u.toLowerCase())}]));
const tapKey=m=>PCC.teamKey(m.i,false,rule);
function lowerBound(start){
 const order=start.map(u=>u.toLowerCase());
 if(order.join()===target.join())return 10;
 for(let i=0;i<10;i++){
  const left=order.toSpliced(i,1);
  if(left.join()===target.filter(u=>u!==order[i]).join())return 11;
  // Removing one twin frees exactly one new member to use elsewhere.
  // Replacing it frees the next one. A closed cycle cannot move.
  let free=order[i];
  while(free){
   const seat=target.indexOf(free);
   if(left[seat]===free)break;
   [left[seat],free]=[free,left[seat]];
  }
  if(left.join()===target.join())return 11;
 }
 return 12;
}
let seed=687,cases=0,checks=0,peak=0,total=0;
function test(start){
 const legalTeam=ms=>{checks++;return PCC.teamLegal(ms,rule)};
 const prev=checks;
 let row=start.slice(),n=0;
 let route=[];
 while(row.join()!==target.join()){
  if(!route.length)route=planEventOps(row,target,members,rule,{legalTeam,tapKey,path:process.argv.includes('--path')});
  const op=route.shift();
  const {type,uid,to}=op;
  assert(++n<=12);
  if(type==='remove'){
   assert(older.includes(uid)&&row[to]===uid);
   row.splice(to,1);row.push('');
  }else if(type==='move'){
   const from=row.indexOf(uid);assert(from>=0&&from!==to);
   row.splice(to,0,row.splice(from,1)[0]);
  }else{
   assert(target.includes(uid)&&!row.includes(uid)&&!target.includes(row[to]));
   const twin=row.indexOf(uid.toUpperCase());
   if(twin>=0)assert.equal(to,twin);
   if(type==='add')assert.equal(to,row.indexOf(''));
   else assert.equal(type,'replace');
   row[to]=uid;
  }
  assert.deepEqual(op.expected,row);
  assert(legalTeam(row.filter(Boolean).map(u=>members.get(u))));
 }
 assert.equal(n,lowerBound(start),start.join(''));
 const work=checks-prev;peak=Math.max(peak,work);
 cases++;total+=n;
 if(cases<=3)console.log(start.join(''),n,'gestures',work,'legality checks');
}
for(const s of ['BACDJEGIHF','DCBAHJIEGF','JIHGFEDCBA','ABCDEFGHIJ','BCDEFGHIJA'])test([...s]);
for(let k=0;k<64;k++){
 const pool=older.slice();
 test(target.map(()=>pool.splice(((seed=Math.imul(seed,1664525)+1013904223>>>0)>>>8)%pool.length,1)[0]));
}
console.log(cases,'ten-slot twin cases',total,'gestures',checks,'checks, peak',peak);
assert(peak<27609*.8,'same-form search still checks too many impossible placements');
