'use strict';
const a=require('node:assert/strict');global.self=global;
require('../chrome/core.js');require('../chrome/trade428.js');
const {chance,grade,delay,climate,label,shinyScore563,shinyQuote563}=PCP.tradeMath428;
a.equal(grade(5),3);a.equal(grade(20),2);a.equal(grade(60),1);a.equal(grade(60.001),0);
a.equal(delay(1,1,.5),8);a.equal(delay(1,1,null),null);a.equal(delay(undefined,1,.3),null);
a.ok(1===delay(300,1,.5));a.ok(delay(1,2,.8)<delay(1,2,.2));
a.equal(chance(61,false,{}).p,0);a.ok(Math.abs(chance(60,false,{}).p-.5)<1e-9);
a.equal(chance(3,true,climate(0),3).by,120);
a.ok(shinyScore563(650,Date.UTC(2026,11,25))>shinyScore563(650,Date.UTC(2027,5,1)),'Kalos shiny recency decay');
a.equal(shinyQuote563(2.5,1,.5).band,3);
a.equal(shinyQuote563(1,1,.5).band,2);
a.equal(shinyQuote563(.5,1,.5).band,1);
a.equal(shinyQuote563(.4,1,.5).band,0);
a.match(label(0,true,[],{},true),/不会成交/);
a.match(label(3,true,[2],climate(0),false),/2 小时内必成/);
a.match(label(3,true,[2],climate(0),true),/^100% · 均/);
a.match(label(1,false,[60],{},true),/50%/);
const wx={minute:0,speeds:[1.6,1,1.6,1]};
a.equal(label(1,true,[39.78],wx,false),'3 小时内约 22% 能成 · 平均等 1 小时 52 分');
a.equal(label(1,true,[39.78],wx,true),'22% · 均112分');
a.match(label(1,false,[60],wx,false),/1 小时内约 50% 能成 · 平均等 54 分钟/);
a.match(label(2,false,[8],wx,false),/^能成 · 预计等 6–10 分钟/);
a.match(label(1,true,[],wx,false),/^暂无法估算/);
a.match(label(1,false,[],wx,false),/^若成交约等 16–60 分钟/);
a.match(label(3,true,[],wx,false),/^2 小时内必成$/);
a.equal(label(0,true,[],wx,false),'3 小时内不会成交');
a.equal(label(1,true,[60],{minute:0,speeds:[.6,.6,.6,.6]},false),'到期前不会成交');
const M=60000;
// Independent stratified integration of the 0.6.332 native sequence of checks.
function reference(d,band,now,N=4096){
 const base=[0,20,8,12][band],slow=[0,3,3,12][band],min0=[0,3,3,12][band],first=[0,.06,.13,.8][band];
 const floor=band===3?.12:.009,goal=[0,180,90,120][band],speeds=[.6,1,1.6,2.5];
 const hours=Array.from({length:5},(_,j)=>speeds[PCP.marketClimate221(Math.floor(now/(60*M))+j)]);
 let total=0,moment=0;
 for(let i=0;i<N;i++){
   const jitter=.8+.4*(i+.5)/N;
   let t=now,survival=1;
   for(let j=0;j<1000;j++){
     t+=M*(j===0?Math.max(min0,slow*d)*jitter:base)/hours[Math.floor(t/(60*M))-Math.floor(now/(60*M))];
     const mins=(t-now)/M;
     if(band===3&&mins>120){total+=survival;moment+=120*survival;break}
     if(mins>175)break;
     const p=Math.max(floor,first*.82**j)*(mins>goal?.25:1);
     total+=p*survival;moment+=p*survival*mins;survival*=1-p;
   }
 }
 return {p:total/N,avg:total?moment/total:null};
}
let count=0,worstP=0,worstTime=0;
for(const hour of [2,6,9,12,15,17,22,23]){
 for(const minute of [0,50,59]){
  const now=Date.UTC(2026,11,19,hour,minute,44);
  const w=climate(now);
  for(const [band,d] of [[3,1],[3,4.5],[2,5],[2,13],[2,24.4],[1,25],[1,40],[1,55],[1,102.9]]){
    const x=chance(d,true,w,band),r=reference(d,band,now);
    a.ok(Number.isFinite(x.p)&&Math.abs(x.p-r.p)<.0005,JSON.stringify({now,band,d,x,r}));
    worstP=Math.max(worstP,Math.abs(x.p-r.p));
    if(x.p>.001){
      a.ok(Math.abs(x.avg-r.avg)<.06,JSON.stringify({now,band,d,x,r}));
      worstTime=Math.max(worstTime,Math.abs(x.avg-r.avg));
    }
    count++;
  }
 }
}
console.log('PASS NPC preview',count,'cases / 4096 strata, max p error',worstP.toFixed(6),'max avg error minutes',worstTime.toFixed(5));
