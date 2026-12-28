'use strict';
// Independent full runs, including difficult mid-camp KOs and exact damage ties.
const assert=require('node:assert/strict');
const {DATA:D}=require('./candy493.fixture.cjs');
global.self=global;
for(const f of ['combat-core569','core','cf'])require('../chrome/'+f+'.js');
const F=PCF;
F.set(D.bloc,D.moves,D.species,D.evo);
let seed=641,count=0,hit=0;
const roll=limit=>((seed=Math.imul(seed,1664525)+1013904223>>>0)>>>8)%limit;
const ids=Object.keys(D.bloc.sp).map(Number).filter(i=>i<=721&&F.supports140({i}));
const day='2026-12-28';
function verify(type,date,team,start,cap,chance,maxDex,rounds){
  F.DOUBLE=chance;
  const orders={},waves=[],batch=F.campBatch637(date,type,maxDex,waves);
  const units=team.map((m,index)=>({...F._ally(m,()=>.2),index,id641:index,table176:[]}));
  const copy=team.map(m=>F._ally(m,()=>.2));
  const perm=units.map(a=>a.index);
  for(let j=0;j<rounds;j++){
    for(let k=perm.length-1;k>0;k--){const l=roll(k+1);[perm[k],perm[l]]=[perm[l],perm[k]]}
    const us=perm.map(i=>units[i]),raw=perm.map(i=>copy[i]);
    const size=()=>Number(orders.fixed?.length||0)+Number(orders.free?.length||0);
    const before=size(),actual=batch(us,start,cap,orders);
    hit+=2-(size()-before);
    const expected=Array.from({length:12},(_,i)=>F.run(raw,date,type,{maxDex,safeStart:start,cap,shift:i/12,sticky:!(i&1)}));
    assert.deepEqual(actual,expected,[type,date,start,cap,chance,maxDex,j,perm].join('/'));
    count++;
  }
}
for(const [i,type] of F.TYPES.entries()){
  for(let j=0;j<12;j++){
    const team=Array.from({length:j<8?6:j-7},(_,u)=>({
      u,i:ids[roll(ids.length)],l:j<4?100:45+roll(56),r:j<4?5:roll(6),s:!!roll(2)
    }));
    if(j%3===0&&team.length>=2)team[1]={...team[0],u:1};
    verify(type,j%2?day:'2027-01-03',team,[1,5,41,56,63,71][j%6],[300,70,83,101][j%4],[0,.3,1,.5][(i+j)%4],[151,251,386,493,649,721][(i+j)%6],18);
  }
  const legends=[384,483,635,6,248,9].map((i,u)=>({i,u,l:100,r:5,s:true}));
  verify(type,day,legends,1,300,.3,721,40);
}
assert.ok(hit>count/2);
console.log('PASS VX641',count,'teams',count*12,'independent runs,',hit,'reused groups, ties, ranks, partial camps, singles, doubles, changes of day and region');
