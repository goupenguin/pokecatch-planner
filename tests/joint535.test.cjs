'use strict';
const assert=require('node:assert/strict');
global.PCP={};require('../chrome/joint-loans');
const solve=PCP.jointLoans535;
const row=(i,gain=0,x='',group='',res='')=>({team:[i+'a',res||i+'b',x?'f:'+group+':'+x:i+'c'],gain,group,floors:0,loot:0,seconds:12});
const A=row('A'),B=row('B'),X=row('A',1,'X','L'),Y=row('B',9,'Y','L');
const sum=(a,b,used={})=>solve([[A,a],[B,b]],used);
assert.equal(sum(X,Y).gain,10);
assert.deepEqual(sum(X,Y,{L:2}).picks,[A,Y]);
assert.deepEqual(sum(X,Y,{L:3}).picks,[A,B]);
assert.equal(sum(X,row('B',9,'X','L')).gain,9);
assert.equal(sum(X,row('B',9,'Y','L','Aa')).gain,1);
assert.equal(sum({...X,gain:0},Y).borrow,1);
assert.equal(solve([[X],[Y]],{L:2}),null);
assert.equal(solve([[{...A,team:['A','B','B']}]]),null);
assert.equal(solve([[{...X,team:'ABC'}]]),null);
assert.equal(solve([[{...X,gain:NaN}]]),null);
assert.equal(solve([[{...X,group:''}]]),null);
assert.equal(solve([[{...X,group:'L'}]],{L:-1}),null);
// UG535 compares the chosen goal first. Equal gain uses fewer loans
// even if a different, secondary statistic is higher on the borrowed team.
assert.deepEqual(solve([[A]]).picks,[A]);
assert.deepEqual(solve([[A,{...X,gain:0,floors:1}]]).picks[0].team,A.team);
assert.deepEqual(solve([[A,X]]).picks[0].team,X.team);
assert.equal(solve([[{...X,gain:2},{...X,gain:2,retained:true}]]).picks[0].retained,true);
const twin=row('A',1,'T','M');
assert.deepEqual(solve([[A,X,twin],[B,Y]],{L:2}).picks,[twin,Y]);
console.log('PASS joint last quota, aliases, conflict, invalid and ties');
let seed=19;
const rand=n=>{seed=(seed*1664525+1013904223)>>>0;return seed%n};
for(let trial=0;trial<500;trial++){
 const used={L:rand(4),M:rand(4)},pools=Array.from({length:1+rand(4)},(_,i)=>[row(i),...Array.from({length:1+rand(5)},()=>row(i,rand(20),'r'+rand(4),rand(3)?'L':'M',rand(3)?'':'b'+rand(3)))]);
 const snapshot=JSON.stringify({pools,used});
 const possibilities=pools.reduce((a,b)=>a.flatMap(c=>b.map(r=>c.concat(r))),[[]]);
 const valid=possibilities.filter(p=>new Set(p.flatMap(r=>r.team)).size===3*p.length&&['L','M'].every(k=>used[k]+p.filter(r=>r.group===k).length<=3));
 const ranked=valid.map(p=>[p.reduce((s,r)=>s+r.gain,0),p.filter(r=>r.group).length]).sort((a,b)=>b[0]-a[0]||a[1]-b[1]);
 const result=solve(pools,used);
 assert.deepEqual([result.gain,result.borrow],ranked[0]);assert.equal(JSON.stringify({pools,used}),snapshot);
}
console.log('PASS joint vs exhaustive 500 pools');
