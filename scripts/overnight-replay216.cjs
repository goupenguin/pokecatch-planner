'use strict';
// Add an eight-hour comparison to the actual ten-trip solver regression.
// Exogenous synthetic encounters and item receipts are identical by slot.
// No casino, no automatic dispatch and no conversion of trip estimates to loot.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
module.exports=function compare216(box,route,initial){
 const src=fs.readFileSync(__dirname+'/../chrome/game.js','utf8');
 const a=src.indexOf('function balanceSample216('),b=src.indexOf('function waitForSync216(',a);
 assert(a>0&&b>a);
 const start=initial.end-28800000,step=10000;
 let seed=216;
 const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const trace=Array.from({length:2880},()=>[rand(),rand(),rand(),rand(),rand()]);
 const windows=[[285,321,2],[945,981,3],[1790,1826,2],[2540,2576,3]];
 const forecast=PCP.ugWindow216(box,initial,route,start).immediate;
 // Independent replay of launches, permitting simultaneous runs on separate bays.
 const bays=new Map(),trips=[];
 let ready=start;
 for(const row of route.route){
   const planned=row.wave?start+row.delay226*1000:start;
   ready=Math.max(ready,planned,bays.get(row.bay)||0)+5000;
   if(ready>=initial.end)continue;
   const end=ready+row.seconds*1000;
   bays.set(row.bay,end);
   trips.push({start:ready,end,bay:row.bay,mons:row.team,value:row.value});
 }
 const before=trips.filter(x=>x.end<=initial.end),after=trips.filter(x=>x.end>initial.end);
 const total=rows=>rows.reduce((n,x)=>n+x.value,0);
 assert.equal(before.length,forecast.count);assert.equal(after.length,forecast.road);
 assert.equal(total(before),forecast.value);assert.equal(total(after),forecast.after);
 const replay=strategy=>{
   const rolling=strategy==='rolling',fixed=strategy==='fixed';
   const p={...initial,start,saved216:rolling?['mega','dex','xp','resources']:null,
     home:1,minutes:30,tasks:['mega','dex','xp','resources'],earn162:{switchSec:32},lines:[100,100,96,89,83,77]};
   const s={seed:box.seed,team:box.team,story:{chapter:1,unlocked:101},under:{...box.under,slots:[]},
     items:{'starf-berry':60,'belue-berry':60,'rare-candy':27},dexCaught:[],dexShiny:[],wildN:0,battles:0,wildPace:{at:start,ms:step}};
   // The same six UIDs stay reserved. For the training leg model five
   // passengers below the line, independently of their underground stats.
   const members=s.team.slice(1).map((uid,i)=>({uid,slot:i+1,r:5,level:70,xp:0}));
   const ctx={PCP,PCC,saveSnapshot:s,saveLv:{mult:1,cap:100},saveLvObservation:{team:members}};
   vm.runInNewContext(src.slice(a,b),ctx);
   const goal=()=>members.reduce((v,m)=>v+PCC.candyXpTo({l:m.level,r:m.r,x:m.xp},77,ctx.saveLv),0);
   const initialNeed=goal(),visits=new Set(),xp=[0,8,4,5,10],sugar=[0,.04,.01,.02,.03];
   let dest=1,arrive=0,next=0,stones=0,switchSec=0,blocked=0,idleSec=0;
   ctx.measure216(p,start,s);
   for(let i=0;i<trace.length;i++){
     const now=start+i*step,[a,b,c,d,e]=trace[i];
     const timed=windows.find(([lo,hi])=>i>=lo&&i<hi);
     const future=windows.find(([lo])=>lo>i);
     s.under.slots=trips.filter(x=>x.start<=now+step&&x.end>now+step);
     s.wildPace.at=now;
     // Five-minute background freeze and three-minute network wait.
     if(i>=510&&i<540||i>=1980&&i<1998){
       if(i===510)ctx.interruptClock216(p,now);
       if(i>=1980)ctx.measure216(p,now+step,null,'等待网络');
       blocked+=10;next=i+1;continue;
     }
     if(i>=arrive){
       s.story.chapter=dest;
       if(i>=next||windows.some(([lo,hi])=>i===lo||i===hi)||rolling&&p.nextMap===0){
         const maps=[1,2,3].map(ci=>{
           const chances=[0,1,2,3].filter(k=>!s.dexCaught.includes(ci*10+k)).map(()=>.004);
           if(!s.dexShiny.includes(ci))chances.push(.0007);
           return {ci,chance216:chances,expected:chances.reduce((sum,v)=>sum+1-(1-v)**100,0)};
         }).sort((a,b)=>b.expected-a.expected);
         const mine=stones<2?[{ci:3,ms:step,per100:.5}]:[];
         const train=(_,until)=>({ci:4,until});
         const limit=future?start+future[0]*step-152000:p.end;
         p.plan=fixed?{ci:1}:timed?{ci:timed[2]}:rolling?
           PCP.nightRoute216(p,s,[],mine,maps,now,train,limit):PCP.next83(p,s,[],mine,maps,now,train);
         next=i+12;p.nextMap=start+next*step;
         if(p.plan.ci!==dest){
           dest=p.plan.ci;arrive=i+4;switchSec+=10*Math.min(4,trace.length-i);
         }
       }
     }
     if(i<arrive){ctx.measure216(p,now+step,null,'切图');continue}
     if(timed&&dest===timed[2])visits.add(timed[0]);
     if(a<.02)idleSec+=10;
     else{
       s.wildN++;s.battles++;
       for(const m of members)m.xp+=xp[dest];
       if(b<sugar[dest])s.items['rare-candy']++;
       const id=dest*10+Math.floor(c/.004);
       if(dest<=3&&c<.016&&!s.dexCaught.includes(id))s.dexCaught.push(id);
       if(dest<=3&&e<.0007&&!s.dexShiny.includes(dest))s.dexShiny.push(dest);
       if(dest===3&&d<.005)stones++;
       if(i%120===0){s.items['starf-berry']--;s.items['belue-berry']--}
       if(d>.99&&dest===4)s.items['starf-berry']++;
       if(d>.99&&dest===1)s.items['belue-berry']++;
     }
     ctx.measure216(p,now+step,s);
   }
   const clock=p.clock216,known=clock.received216,xpGain=initialNeed-goal();
   assert.equal(clock.balance216.underground.road,after.length);
   assert(known.xp>0&&known.xp<=xpGain);
   assert(known.counts[0]<=s.items['rare-candy']-27);
   assert(clock.run+clock.idle+clock.wait<=28800000-300000);
   return {strategy,dex:s.dexCaught.length,shiny:s.dexShiny.length,miss:windows.length-visits.size,
     stones,xp:xpGain,confirmedXp:known.xp,candy:s.items['rare-candy']-27,confirmedCandy:known.counts[0],
     starf:s.items['starf-berry']-60,belue:s.items['belue-berry']-60,idleSec,blocked,switchSec,
     ug:before.length,road:after.length,notSent:route.route.length-trips.length};
 };
 const rows=['fixed','shift','rolling'].map(replay);
 assert.deepEqual(rows,['fixed','shift','rolling'].map(replay));
 assert.equal(rows[0].miss,4);assert.equal(rows[0].switchSec,0);
 assert.equal(rows[2].miss,0);assert(rows[2].dex>rows[0].dex);
 assert(rows.every(r=>r.blocked===480&&r.ug+r.road+r.notSent===10));
 console.log('SIMULATED 8h seed 216',JSON.stringify(rows));
};
