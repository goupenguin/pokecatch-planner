'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
global.self=global;require('./core');
const src=fs.readFileSync(__dirname+'/game.js','utf8');
const begin=src.indexOf('function balanceSample216('),end=src.indexOf('function waitForSync216(',begin);
assert(begin>0&&end>begin);
const ctx={PCP};vm.runInNewContext(src.slice(begin,end),ctx);
const start=Date.parse('2026-12-19T20:02:00Z');
const maps=[{ci:1,chance216:[.0005]},{ci:2,chance216:[.0005]}];
const days=[{ci:1,wild:360,ms:3600000},{ci:2,wild:300,ms:3600000}];
const make=()=>{
 const s={story:{chapter:1,unlocked:3},team:[1,2,3,4,5,6],seed:{id:1,since:2},wildN:100,battles:50};
 let now=start;
 const p={owner:PCP.ugOwner(s),on:true,saved216:['dex'],tasks:['dex'],start,end:start+28800000,
   nextMap:Infinity,earn162:{switchSec:45},plan:{ci:1,rolling216:'initial'}};
 const choose=()=>PCP.nightRoute216(p,s,days,[],maps,now);
 const step=(inc=3,ms=30000,wait='')=>{
   s.wildN+=inc;s.battles+=inc;now+=ms;
   ctx.measure216(p,now,wait?null:s,wait);
 };
 ctx.measure216(p,now,s);
 for(let i=0;i<20;i++)step();
 for(let i=0;i<5;i++)step(1);
 assert.equal(p.nextMap,Infinity);assert.equal(choose().ci,1);
 return {p,s,step,choose,now:()=>now};
};
{
 const {p,s,step,choose,now}=make();
 for(let i=0;i<5;i++)step(1);
 assert.equal(p.nextMap,0);
 const r=choose();assert.equal(r.ci,2);assert.equal(r.pace216,120);
 assert.equal(r.cost216,53000);
 p.nextMap=Infinity;
 for(let i=0;i<10;i++)step(1);
 assert.equal(p.nextMap,Infinity);
 p.goal216='home';p.tasks=['home','dex'];p.home=1;
 assert.equal(choose().ci,1,'an explicit target has precedence');
 delete p.goal216;p.tasks=['dex'];
 assert.equal(PCP.nightRoute216(p,s,days,[],maps,now(),null,now()+53000).ci,1);
 for(let i=0;i<5;i++)step(3);
 assert.equal(p.nextMap,0);assert.equal(choose().ci,1);
}
for(const change of [
 ({s})=>s.team[1]=91,({s})=>s.seed.id++,({s})=>s.story.chapter=2,
 ({s})=>s.wildN=0,({s})=>s.battles=0,({step})=>step(1,60000),
 ({step})=>step(1,30000,'等待同步'),({p})=>p.revision216=1,
 ({p,now})=>ctx.interruptClock216(p,now()),({p})=>p.saved216=null,({p})=>p.resume=true,
 ({s})=>s.story.activity='raid',({step})=>step(1,3600000)
]){
 const test=make();change(test);
 for(let i=0;i<5;i++)test.step(1);
 assert.equal(test.p.nextMap,Infinity,String(change));assert.equal(test.choose().pace216,undefined);
}
const sparse=make();
for(let i=0;i<5;i++)sparse.step(i===4?1:0);
assert.equal(sparse.p.nextMap,Infinity);
assert.equal(days[0].wild,360);
console.log('PASS sustained slowdown, recovery, explicit goal, no repeated invalidation and 14 sparse/boundary cases');
