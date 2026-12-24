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
// The 4.0.41 dynamic solver and its exhaustive tests remain available at
// acbf4b1. Run node tests/candy442.compare.cjs to replay that exact pair.
const rules=C.candyRules(make([],items()),D);
const solve=(s,mode,reserve=0)=>C.candyPlan(s,D,mode,false,reserve);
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
      assert.equal(Math.max(m.l,C.candyLine429(p,m)),row.start);
      assert(row.start>=m.l);
      if(!m.r)assert(row.start>=98,'zero rank protection');
    }
  }
  for(const key of types){
    assert(p.left[key]>=0);
    assert.equal(spent[key],key==='rare'?Math.max(0,raw['rare-candy']-reserve):raw['exp-candy-'+key],key);
  }
  for(const m of s.mons.slice(1)){
    const line=C.candyLine429(p,m);
    assert.equal(line,p.mode==='red'?(m.r<2?null:C.RED[m.r]):C.YELLOW[m.r]);
    if(line===null)assert(!seen.has(m.u));
  }
}
let seed=371729;
function rand(n){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed%n}
for(const mode of ['red','yellow']){
  const two=[mon(2,4,99),mon(3,4,99)],one=make(two,items(1),2);
  const single=solve(one,mode);
  inspect(one,single);
  assert.equal(single.rows.length,1);
  assert.equal(solve(one,mode,1).rows.length,0);
  assert.equal(solve(make(two,items()),mode).rows.length,0);
  const external=Array.from({length:1600},(_,i)=>mon(100+i,4,99));
  assert.deepEqual(solve({...one,mons:[...one.mons,...external]},mode).rows,single.rows);
  assert.equal(solve({...one,linkSide:'to'},mode).blocked,true);
  assert.equal(solve({...one,story:{unlocked:0}},mode).rows.length,0);
  const cache=C.smartCandyCache(),same=cache(one,D,0,mode);
  assert.equal(cache({...one,money:700},D,0,mode),same);
  assert.notEqual(cache({...one,buddy:3},D,0,mode),same);
  assert.equal(cache(one,D,1,mode).rows.length,0);
  assert.equal(cache(one,D,0,mode).rows.length,1);
  const small=make([mon(2,5,99)],items(0,0,0,0,1));
  small.mons[1].x=C.candyXpTo(small.mons[1],100,rules)-rules.amount.s;
  inspect(small,solve(small,mode));assert.equal(solve(small,mode).rows[0].s,1);
  small.mons[1].x--;assert.equal(solve(small,mode).rows.length,0);
  // Every fixed-line recipe with only rare candies consumes exactly the level gap.
  for(let i=0;i<180;i++){
    const mons=[2,3,4].map(u=>mon(u,rand(5)+1,95+rand(5)));
    const s=make(mons,items(rand(15)),rand(4)+2),p=solve(s,mode);
    inspect(s,p);
    for(const row of p.rows)assert.equal(row.rare,100-row.start);
    for(const m of mons){
      const line=C.candyLine429(p,m);
      if(line!==null&&!p.rows.some(r=>r.uid===m.u))assert(p.left.rare<100-Math.max(line,m.l));
    }
  }
  for(let i=0;i<400;i++){
    const mons=[2,3,4,5,6].map(u=>mon(u,rand(6),5+rand(95)));
    for(const m of mons)m.x=rand(C.candyXpTo(m,m.l+1,rules));
    const s=make(mons,items(rand(125),rand(172),rand(122),rand(23),rand(75)),2+rand(5));
    const reserve=rand(35);inspect(s,solve(s,mode,reserve),reserve);
  }
  let reused=0,refresh=0;
  for(let i=0;i<100;i++){
    const mons=[2,3,4,5,6].map(u=>mon(u,rand(5)+1,46+rand(38)));
    const s=make(mons,items(rand(80),rand(53),rand(31),rand(6),rand(15)),rand(5)+2);
    const read=C.smartCandyCache(),max=mons.map(m=>C.candyXpTo(m,m.l+1,rules));
    let old=null;
    for(let j=0;j<24;j++){
      mons.forEach((m,k)=>{m.x=Math.floor(max[k]*(k%2?j/24:j/72))});
      const view=C.partyView429(s);
      const p=read(view,D,0,mode),cold=solve(s,mode);
      assert.deepEqual(p,cold,'warm vs cold '+i+'/'+j);
      if(old===p)reused++;else refresh++;
      old=p;
    }
  }
  assert(reused>500);
  console.log('PASS',mode,'180 rare-only, 400 mixed inventory, 2400 party ticks',reused,'reused',refresh,'planned');
  const bundle=make([mon(2,3,96)],items(2,55,14,0,0));
  const row=solve(bundle,mode).rows[0],cur=bundle.mons[1],before=solve(bundle,mode).stock;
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
}
