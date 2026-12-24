'use strict';
const assert=require('node:assert/strict');
global.self=global;
require('../chrome/core.js');
require('../chrome/calc.js');
const C=PCC,D=Object.fromEntries(['live','species','xp'].map(n=>[n,require('../chrome/data/'+n+'.json')]));
C.setData(D);
const types=['big','xl','m','s','rare'];
const items=(rare=0,big=0,xl=0,m=0,s=0)=>({'rare-candy':rare,'exp-candy-big':big,'exp-candy-xl':xl,'exp-candy-m':m,'exp-candy-s':s});
const mon=(u,r,l,x=0)=>({u,i:6,s:u%2,fav:0,w:'box',r,l,x});
function make(mons,stock,buddy){
  const all=[mon(1,4,99),...mons];
  return {team:all.map(m=>m.u),mons:all,items:stock,buddy,story:{unlocked:101,badges:['Maître Kalos']},travelTo:['johto','hoenn','sinnoh','unova','kalos']};
}
const solve=(s,reserve=0)=>C.candyPlan(s,D,'smart',false,reserve);
function inspect(s,p,reserve=0){
  const raw=s.items,spent={...p.left};
  const seen=new Set();
  for(const row of p.rows){
    assert.ok(row.uid!==1,'skip the lead');
    assert(!seen.has(row.uid));seen.add(row.uid);
    const m=s.mons.find(m=>m.u===row.uid),state={l:row.start,x:row.start===m.l?m.x:0,r:row.rank};
    for(const key of types){
      assert(Number.isInteger(row[key])&&row[key]>=0);
      spent[key]+=row[key]+(row.prep?.[key]||0);
      for(let j=0;j<row[key];j++)assert(C.feedCandy(state,key,p.rules),'wasted '+key);
    }
    assert.equal(state.l,100);assert.equal(state.x,0);
    if(row.party){
      assert.equal(row.ready,m.l===row.start);
      assert.equal(C.candyLine429(p,m),row.start);
      assert(row.start>=m.l);
      if(!m.r)assert(row.start>=98,'zero rank protection');
    }
  }
  for(const key of types){
    assert(p.left[key]>=0);
    assert.equal(spent[key],key==='rare'?Math.max(0,raw['rare-candy']-reserve):raw['exp-candy-'+key],key);
  }
  for(const u of s.team.slice(1)){
    const m=s.mons.find(m=>m.u===u);
    if(!m||m.l>=100||m.w!=='box')continue;
    const target=C.candyLine429(p,m);
    assert(target>=m.l&&target<=100);
    assert.equal(target<100,seen.has(u));
  }
}
const two=[mon(2,4,99),mon(3,4,99)];
const one=make(two,items(1),2);
const single=solve(one);
assert.deepEqual(single.rows.map(r=>r.uid),[3],'the slower passenger should get the last candy, even behind the lead');
inspect(one,single);
assert.deepEqual(solve({...one,buddy:3}).rows.map(r=>r.uid),[2]);
assert.equal(solve(one,1).rows.length,0);
assert.equal(solve(make(two,items())).rows.length,0);
const spare=make([mon(2,0,12),mon(3,4,86)],items(200,200));
const rich=solve(spare);inspect(spare,rich);
assert.equal(C.candyLine429(rich,spare.mons[1]),98);
assert.equal(C.candyLine429(rich,spare.mons[2]),86);
const small=make([mon(2,5,99)],items(0,0,0,0,1)),rules=solve(small).rules;
const need=C.candyXpTo(small.mons[1],100,rules);
small.mons[1].x=need-rules.amount.s;
inspect(small,solve(small));assert.equal(solve(small).rows[0].s,1);
small.mons[1].x-=1;assert.equal(solve(small).rows.length,0);
// Historical comparisons must explicitly request the old dynamic solver.
const historicalCache=()=>{
  const read=C.smartCandyCache();
  return (snap,data,reserve)=>read(snap,data,reserve,'smart');
};
const cache=historicalCache();
const same=cache(one,D);
assert.equal(cache({...one,money:700},D),same);
assert.notEqual(cache({...one,buddy:3},D),same);
assert.equal(cache(one,D,1).rows.length,0);
assert.equal(cache(one,D,0).rows.length,1);
assert.equal(solve({...one,linkSide:'to'}).blocked,true);
assert.equal(solve({...one,story:{unlocked:0}}).rows.length,0);
assert.deepEqual(C.candyPlan(one,D,'yellow').lines,C.YELLOW);
assert.deepEqual(C.candyPlan(one,D,'red').lines,[null,null,96,89,83,77]);
const external=Array.from({length:1600},(_,i)=>mon(100+i,4,99));
const crowded=solve({...one,mons:[...one.mons,...external]});
assert.deepEqual(crowded.rows.map(r=>r.uid),[3],'boxed candidates cannot spend party stock first');
// Independent brute force on small instances. Only rare candies, so each level has unit cost.
let seed=371729;
function rand(n){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed%n}
for(let i=0;i<180;i++){
  const mons=[2,3,4].map(u=>mon(u,rand(5)+1,95+rand(5))),n=rand(15),s=make(mons,items(n),rand(4)+2),p=solve(s);
  inspect(s,p);
  let best=Infinity;
  const waits=mons.map((m,j)=>Array.from({length:101-m.l},(_,k)=>C.candyXpTo(m,m.l+k,rules)/C.xpRate(rules.region,j+1,s.buddy===m.u,D.xp)));
  for(let a=0;a<waits[0].length;a++)for(let b=0;b<waits[1].length;b++)for(let c=0;c<waits[2].length;c++){
    if(300-mons[0].l-mons[1].l-mons[2].l-a-b-c<=n)best=Math.min(best,Math.max(waits[0][a],waits[1][b],waits[2][c]));
  }
  assert(Math.abs(best-Math.max(...mons.map((m,j)=>waits[j][C.candyLine429(p,m)-m.l])))<1e-8);
}
for(let i=0;i<400;i++){
  const mons=[2,3,4,5,6].map(u=>mon(u,rand(6),5+rand(95)));
  for(const m of mons)m.x=rand(C.candyXpTo(m,m.l+1,rules));
  const s=make(mons,items(rand(125),rand(172),rand(122),rand(23),rand(75)),2+rand(5));
  const reserve=rand(35);inspect(s,solve(s,reserve),reserve);
}
console.log('PASS party candy 180 exhaustive rare-only, 400 mixed batches, shared inventory, XP, rank zero, lead, reserve, buddy and cache');

// Reuse is allowed only when a cold plan selects exactly the same levels,
// quantities and finish times. Check drift inside a level and line crossings.
let reused=0,refresh=0;
for(let i=0;i<100;i++){
  const mons=[2,3,4,5,6].map(u=>mon(u,rand(5)+1,46+rand(38)));
  const s=make(mons,items(rand(80),rand(53),rand(31),rand(6),rand(15)),rand(5)+2);
  const read=historicalCache(),max=mons.map(m=>C.candyXpTo(m,m.l+1,rules));
  let old=null;
  for(let j=0;j<24;j++){
    mons.forEach((m,k)=>{m.x=Math.floor(max[k]*(k%2?j/24:j/72))});
    const view=C.partyView429(s);
    const p=read(view,D),cold=solve(s);
    const summary=a=>a.party.map(r=>[r.uid,r.start,r.hours,...types.map(k=>r[k])]);
    assert.deepEqual(summary(p),summary(cold),'warm vs cold '+i+'/'+j);
    if(old===p)reused++;else refresh++;
    old=p;
  }
}
assert(reused>500);console.log('PASS 2400 party ticks',reused,'reused',refresh,'planned');
const bundle=make([mon(2,3,96)],items(2,55,14,0,0));
const row=solve(bundle).rows[0],cur=bundle.mons[1],before=solve(bundle).stock;
const hold={row,cur:{...cur},stock:{...before}};
assert(row.ready&&row.big>0);
const bag={...before};
for(const key of types){
  for(let j=0;j<row[key];j++){
    assert(C.feedCandy(cur,key,rules));bag[key]--;
    const rem=C.remainingCandy429(hold,cur,bag,rules);
    if(cur.l===100){assert.equal(rem,null);continue}
    assert(rem);assert.equal(rem[key],row[key]-j-1);
    assert.equal(C.remainingCandy429(hold,cur,{...bag,m:9},rules),null);
  }
}
assert.equal(cur.l,100);
console.log('PASS press-and-hold keeps only the unpaid part of the recipe');
