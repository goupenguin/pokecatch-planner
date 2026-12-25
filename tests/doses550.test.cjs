'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),cp=require('node:child_process');
global.self=global;
require('../chrome/core.js');require('../chrome/calc.js');
const C=PCC,live=require('../chrome/data/live.json');
const source=fs.readFileSync('chrome/game.js','utf8');
const order=['big','xl','m','s'],keys=[...order,'rare'];
function load(s){
  const body=s.slice(s.indexOf('function doses503('),s.indexOf('async function run503('));
  return new Function('calc','reserve429',body+';return doses503')(C,{n:3});
}
const dose=load(source);
const old=load(cp.execFileSync('git',['show','e55029c:chrome/game.js'],{encoding:'utf8',maxBuffer:16e6}));
const rules=C.candyRules({story:{unlocked:101,badges:['Maître Kalos']},travelTo:['kalos']},{live});
const mon=(need,r=3,l=88)=>({l,x:C.candyXpTo({l,x:0,r},l+1,rules)-need,r});
const mk=(gap,stock,candyBig=false)=>({s:{candyBig},stock:{big:0,xl:0,m:0,s:0,rare:0,...stock},cur:mon(gap)});
const {big,xl,m,s}=rules.amount;
const all={big:12,xl:100,m:100,s:2000,rare:6};
const check=(xp,stock,expect)=>{
  for(const prefer of [true,false]){
    const arg=mk(xp,stock,prefer),saved=structuredClone(arg);
    const list=dose(arg,89,rules,true);
    assert.deepEqual(list,expect.map(([k,n])=>({k,n})),String(xp)+' '+prefer);
    assert.deepEqual(saved,arg);
    const display=C.candyToTarget(arg.cur,89,rules,arg.stock);
    for(const k of order)assert.equal(list.find(row=>row.k===k)?.n||0,display.dose[k]);
    assert.deepEqual(dose(arg,89,rules,false),list.filter(x=>x.k!=='rare'));
  }
};
const mix=big+2*xl+3*m+s+1;
check(mix,all,[['big',1],['xl',2],['m',3],['s',2],['rare',3]]);
check(1,all,[['s',1],['rare',3]]);
check(big,all,[['big',1],['rare',3]]);
check(big-1,all,[['big',1],['rare',3]]);
check(2*xl+1,{big:1,xl:2,m:1,s:2},[['xl',2],['s',1]]);
check(2*m+3*s,{big:1,m:2,s:2},[['big',1]]);
check(m+3*s,{big:1,m:2,s:1},[['m',2]]);
check(2*big,{xl:1,m:1,s:1,rare:50},[['xl',1],['m',1],['s',1]]);
check(xl-s,{xl:1,m:17},[['xl',1]]);
check(xl+5*s,{xl:1,m:17},[['xl',1],['m',1]]);
check(big+5*s,{big:1,m:67},[['big',1],['m',1]]);
check(xl+5*s,{xl:1,m:17,s:5},[['xl',1],['s',5]]);
check(1,{rare:6},[]);
check(1,{m:3,rare:3},[['m',1]]);
check(s,{s:2,rare:1},[['s',1]]);
const count=rows=>rows.reduce((n,d)=>n+d.n,0);
console.log('PASS doses550 big to small',count(old(mk(mix,all),89,rules,true)),count(dose(mk(mix,all),89,rules,true)));
let seed=591;
const rand=n=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)%n);
for(const mult of [1,1.25,1.35]){
  const amount=Object.fromEntries(order.map((k,i)=>[k,[600000,150000,9000,600][i]*mult]));
  const R={cap:100,amount,mult};
  for(let t=0;t<2000;t++){
    const stock=Object.fromEntries(keys.map(k=>[k,rand(13)]));
    const l=50+rand(49),cur={l,x:0,r:rand(6)},line=l+1+rand(100-l),use=!!rand(2);
    cur.x=rand(C.candyXpTo(cur,l+1,R));
    const xp=C.candyXpTo(cur,line,R),input={s:{candyBig:!!rand(2)},stock,cur};
    const rows=dose(input,line,R,use),screen=C.candyToTarget(cur,line,R,stock);
    const unlimited={big:1e8,xl:1e8,m:1e8,s:1e8};
    assert.deepEqual(screen.ideal,C.candyFill550(xp,unlimited,R));
    const next={...cur};
    let last=-1,used=0;
    for(const {k,n} of rows){
      assert(keys.indexOf(k)>last&&n<=stock[k]&&n>0);last=keys.indexOf(k);
      if(k==='rare'){assert(use&&next.l>=line);assert(n<=stock.rare-3);continue}
      assert.equal(n,screen.dose[k]);
      for(let i=0;i<n;i++){assert(next.l<line);assert(C.feedCandy(next,k,R));used+=R.amount[k]}
    }
    const available=order.reduce((acc,k)=>acc+stock[k]*R.amount[k],0);
    assert.equal(next.l>=line,available>=xp);assert.equal(used>=xp,screen.enough);
    assert.equal(next.l,screen.endLv);assert.equal(next.x,screen.endXp);
    if(available<xp)assert.equal(used,available);
    else for(const {k} of rows)if(k!=='rare')assert(used-R.amount[k]<xp);
  }
}
console.log('PASS 6000 inventories, actual order, reserve, shortfall and target parity');

// Reference plays one whole candy at a time. Compare every possible
// finishing click along that path, including scarce S and ties.
for(let t=0;t<3600;t++){
  const stock={big:rand(7),xl:rand(8),m:rand(76),s:rand(22)};
  const cap=stock.big*big+stock.xl*xl+stock.m*m+stock.s*s;
  const gap=1+rand(cap+2*s);
  let best=Infinity,expected={...stock,rare:0},remaining=gap;
  const used={big:0,xl:0,m:0,s:0,rare:0};
  for(const k of order){
    const unit=rules.amount[k];
    while(used[k]<stock[k]&&remaining>unit){used[k]++;remaining-=unit}
    if(used[k]<stock[k]&&unit-remaining<best){
      best=unit-remaining;expected={...used,[k]:used[k]+1};
    }
  }
  assert.deepEqual(C.candyFill550(gap,stock,rules),expected,JSON.stringify({gap,stock}));
}
assert.deepEqual(C.candyFill550(810000000+xl+m+1,{big:1e9,xl:1e9,m:1e9,s:1e9},rules),
  {big:1000,xl:1,m:1,s:1,rare:0});
console.log('PASS 3600 stepwise comparisons, XP waste and largest first');
for(let r=0;r<=5;r++){
  const cur={l:5,r,x:0},gap=C.candyXpTo(cur,80,rules);
  const fill=C.candyFill550(gap,{big:1e4,xl:1e4,m:1e4,s:1e4},rules);
  for(const key of order){
    for(let i=0;i<fill[key];i++){
      assert.ok(cur.l<80);assert.ok(C.feedCandy(cur,key,rules));
    }
    if(cur.l<80)assert.ok(C.candyXpTo(cur,80,rules)<rules.amount[key]);
  }
  assert.equal(cur.l,80);assert.ok(cur.x<s);
  if(r===3)console.log('PASS level 5 to 80',JSON.stringify(fill),'remaining XP',cur.x);
}
