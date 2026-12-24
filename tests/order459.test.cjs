'use strict';
const assert=require('node:assert/strict');
require('../chrome/tower.js');
const week='2026-12-14',snap={lastTick:Date.parse(week+'T12:00Z')};
const {engine:e}=PCT.trainingSession(snap,week),g=e.Game;
const state=g.freshState();
const hp=m=>m.hp==null||m.hp>0, sum=m=>Object.values(g.statsOf(m)).reduce((s,n)=>s+n,0);
function reference(list,level){
 const seen=new Set();
 const live=list.filter(m=>{
   if(g.DEX[m.id]?.unique)return false;
   const k=g.singleOf(m.id)||m.id;
   if(seen.has(k))return false;
   seen.add(k);return m.level>=level-10&&hp(m);
 });
 const fit=live.filter(m=>m.level<=level+10);
 const over=live.filter(m=>m.level>level+10).sort((a,b)=>a.level-b.level||sum(a)-sum(b));
 return {left:live.length,team:[...fit,...over].slice(0,6).map(m=>m.uid)};
}
g.sandbox(state,()=>{
 state.adv={tower:{back:100}};
 const mons=[150,94,6,25,149,3,9,130,95,76,130,69,101,1,2,42].map((id,i)=>({
   id,uid:'t:'+i,level:[100,100,100,100,40,39,61,60,62,99,50,50,62,55,58,63][i],rank:i%4
 }));
 state.tower={run:{week,floor:1,mons,log:[],plated:1}};
 const check=()=>{
   const {team,left}=reference(mons,e.Tower.levelOf(state.tower.run.floor));
   assert.deepEqual(e.Tower.team(),team);
   assert.equal(e.Tower.left(),left);
 };
 check();
 for(const floor of [1,2,3,7,10,12,14,15,20,30,37,48,105]){
   state.tower.run.floor=floor;
   for(let n=0;n<=mons.length;n++){if(n)mons[(n*7)%mons.length].hp=0;check()}
   for(const m of mons)delete m.hp;
 }
 // Same floor, same run, but a form holder changes its stats.
 const flexible=[25,3,6,9,130,94,150,90125].map((id,i)=>({id,uid:'v'+i,level:100,rank:0}));
 flexible[0].forms=[25,493];
 state.tower.run={week,floor:1,mons:flexible,log:[],plated:1};
 for(const id of [25,493,25]){
   flexible[0].id=id;
   assert.deepEqual(e.Tower.team(),reference(flexible,50).team);
   assert.equal(e.Tower.left(),7);
 }
 let ops=0;const stats=m=>{ops++;return g.statsOf(m)};
 const big=Object.keys(g.DEX).map(Number).filter(id=>id>0&&id<=721).map((id,i)=>({id,level:100,uid:'t:'+i,rank:i%4}));
 const roster=PCT.roster459(big,stats,id=>g.singleOf(id)||id);
 for(let n=0;n<100;n++){
   const level=e.Tower.levelOf(n+1);
   for(const i of [n,n*2])big[i].hp=0;
   const want=reference(big,level);
   const rows=roster(level).filter(hp);
   assert.equal(rows.length,want.left);
   assert.deepEqual(rows.slice(0,6).map(m=>m.uid),want.team);
 }
 assert(ops<=big.length);
 console.log('PASS tower order mixed levels, duplicates and KO, 100 floors',big.length,'members, stat lookups',ops);
});
