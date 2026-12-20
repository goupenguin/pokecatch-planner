'use strict';
const assert=require('node:assert/strict');
global.self=global;require('./core');
const D=Object.fromEntries(['wild','wx','species','capture'].map(k=>[k,require('./data/'+k+'.json')]));
const at=Date.parse('2026-12-19T20:30:00Z'),hour=3600000;
const s={story:{chapter:1,unlocked:8},mons:[],seed:{id:1,since:45},team:[1,2,3,4,5,6],wildPace:{at,ms:10000}};
const p={start:at,end:at+8*hour,home:1,minutes:30,tasks:['mega','dex','xp','resources'],earn162:{switchSec:32}};
const old=PCP.atlas8(s,D,at),plain=PCP.atlas8(s,D,at,{flash:false}),full=PCP.atlas8(s,D,at,{flash:true});
assert(old.maps.length>0);
for(const [i,r] of old.maps.entries()){
 assert(!('chance216' in r));
 const q=plain.maps[i],sh=full.maps[i];
 assert.equal(r.ci,q.ci);assert.equal(q.chance216.length,r.count);
 assert(Math.abs(q.chance216.reduce((a,x)=>a+1-(1-x)**100,0)-r.expected)<1e-10);
 assert(sh.chance216.length>q.chance216.length);
 assert(sh.chance216.every(x=>x>0&&x<=1));
}
const maps=[{ci:1,chance216:[.003]},{ci:2,chance216:[.02,.01]},{ci:9,chance216:Array(5).fill(.1)}];
let reads=0;
const stones=()=>{reads++;return [{ci:1,per100:.02,ms:10000},{ci:3,per100:.04,ms:11000}]};
const choose=(patch={},input=maps,frame=s,limit=p.end)=>PCP.nightRoute216({...p,...patch},frame,[],stones,input,at,null,limit);
assert.equal(choose().ci,2);assert.equal(reads,0);
assert.equal(choose({goal216:'mega'}).ci,3);assert.equal(reads,1);
assert.equal(choose({tasks:['home']}).ci,1);
assert.equal(choose({tasks:['resources']}).ci,1);
assert.equal(choose({},maps,{...s,huntCapture:false}).ci,3);
assert.equal(choose({},maps,s,at+40000).ci,1);
assert.equal(choose({},maps,s,at+48000).ci,1);
assert.equal(choose({},maps,s,at+180000).ci,2);
assert.equal(choose({},[{ci:1,chance216:[.03]},{ci:2,chance216:[.04]}]).ci,1);
assert.equal(choose({},[{ci:2,chance216:[.03]}]).cost216,40000);
assert.equal(choose().until,at+hour/2);
const days=[{ci:1,ms:hour,gold:2000,wild:300},{ci:2,ms:hour,gold:2600,wild:300}];
const coins=()=>PCP.nightRoute216({...p,tasks:['resources']},s,days,[],[],at);
assert.equal(coins().ci,2);days[1].gold=2250;assert.equal(coins().ci,1);
days[1].gold=1000000;days[1].wild=2;assert.equal(coins().ci,1);
const key=PCP.nightKey216(s,at);
assert.equal(key,PCP.nightKey216({...s,wildN:50,battles:500},at+6000));
for(const edit of [{team:[6,2,3,4,5,1]},{dexCaught:[37]},{items:{'starf-berry':1}},{under:{slots:[{bay:0,end:at+5000,mons:[7,8,9]}]}}])
 assert.notEqual(key,PCP.nightKey216({...s,...edit},at));
assert.notEqual(key,PCP.nightKey216(s,at+hour));
for(const patch of [{candy:{run:{mons:[7,8,9]}}},{linkSide:'a'},{towerInput:{to:4}},{belue:2},{eggLaid:45},{buffs:{shiny:{until:at+1000}}}])
 assert.notEqual(key,PCP.nightKey216({...s,...patch},at),JSON.stringify(patch));
assert.equal(key,PCP.nightKey216({...s,eggEstimated165:true,eggLaid:42},at));
const boost={...s,buffs:{shiny:{until:at+9000}}};
assert.equal(PCP.nightKey216(boost,at),PCP.nightKey216(boost,at+6000));
assert.notEqual(PCP.nightKey216(boost,at),PCP.nightKey216(boost,at+9000));
// Same hour and same number of active roamers, but a different route
// or sky. An expired or caught roamer must stop affecting the itinerary.
const weather=(id,ch,until,caught=[])=>({...s,roam:{at:{[id]:{ch,until}},caught}});
const rain=weather(245,1,at+9000);
const rainKey=PCP.nightKey216(rain,at);
assert.notEqual(rainKey,PCP.nightKey216(weather(245,2,at+9000),at));
assert.notEqual(rainKey,PCP.nightKey216(weather(244,1,at+9000),at));
assert.equal(key,PCP.nightKey216(weather(245,1,at+9000,[245]),at));
assert.equal(key,PCP.nightKey216(rain,at+9000));
assert.equal(rainKey,PCP.nightKey216(rain,at+8000));
const buff=(key,side)=>({...s,buffs:{rare:{key,side,until:at+20000}}});
assert.notEqual(PCP.nightKey216(buff('starf-berry'),at),PCP.nightKey216(buff('belue-berry'),at));
assert.notEqual(PCP.nightKey216(buff('starf-berry','from'),at),PCP.nightKey216(buff('starf-berry','to'),at));
assert.notEqual(key,PCP.nightKey216({...s,wildGifts:{quest:true}},at));
const tue=Date.parse('2026-12-22T12:00:00Z'),zone=71501;
const event={...s,story:{chapter:1,unlocked:101},program8:{day:PCP.ugDate(tue),mega:zone},elite:{[zone]:{}},eventTeams:{['zone:'+zone]:[7,8,9]}};
const before=PCP.nightKey216(event,tue);
assert.notEqual(before,PCP.nightKey216({...event,release106:PCP.raidGuard106(event,PCP.ugDate(tue)).token},tue));
event.eventTeams['zone:'+zone][0]=10;
assert.notEqual(before,PCP.nightKey216(event,tue));
const pending=PCP.nightKey216(event,tue);
event.elite[zone].mcCaught=true;
assert.notEqual(pending,PCP.nightKey216(event,tue));
assert.notEqual(PCP.ugDate(at),PCP.ugDate(p.end));
// Matched synthetic opportunity trace. Each ten-second slot has its own
// exogenous samples, so skipping one action never shifts the next draw.
// Exercises route choice only. No raid or underground openings in this trace.
function replay(seed,strategy){
 let state=seed;
 const rand=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);
 const rolls=Array.from({length:2880},()=>[rand(),rand(),rand(),rand()]);
 const save=structuredClone(s),owned=new Set(),limited=new Set();
 const windows=[[250,286,2],[950,986,3],[1800,1836,2],[2500,2536,3]];
 const out={strategy,dex:0,miss:0,stones:0,xp:0,candy:0,starf:0,belue:0,idleSec:0,switchSec:0};
 const xp=[0,8,4,5,10],candy=[0,.04,.01,.02,.03];
 let arrive=0,ci=1,next=0;
 for(let i=0;i<rolls.length;i++){
   const now=at+i*10000,[a,b,c,d]=rolls[i];
   if(i<arrive)continue;
   save.story.chapter=ci;save.wildPace.at=now;
   const current=windows.find(([lo,hi])=>i>=lo&&i<hi);
   if(i>=next||current?.[0]===i||windows.some(w=>w[1]===i)){
     const atlas=[1,2,3].map(j=>{
       const r=[0,1,2,3].filter(x=>!owned.has(j*10+x)).map(()=>.004);
       return {ci:j,chance216:r,expected:r.length*(1-(1-.004)**100)};
     }).sort((x,y)=>y.expected-x.expected);
     const mine=out.stones<2?[{ci:3,per100:.5,ms:10000}]:[];
     const train=(_,until)=>({ci:4,until});
     // Same timed opportunity and preemption policy across both schedulers.
     const dest=strategy==='fixed'?1:current?current[2]:
       (strategy==='rolling'?PCP.nightRoute216:PCP.next83)(p,save,[],mine,atlas,now,train).ci;
     next=i+12;
     if(dest!==ci){ci=dest;arrive=i+4;out.switchSec+=10*Math.min(4,rolls.length-i);continue}
   }
   if(current&&ci===current[2])limited.add(current[0]);
   if(a<.02){out.idleSec+=10;continue}
   out.xp+=xp[ci];
   if(b<candy[ci])out.candy++;
   if(c<.016&&ci!==4)owned.add(ci*10+Math.floor(c/.004));
   if(ci===3&&d<.005)out.stones++;
   if(i%120===0){out.starf--;out.belue--}
   if(d>.99&&ci===4)out.starf++;
   if(d>.99&&ci===1)out.belue++;
 }
 out.dex=owned.size;out.miss=windows.length-limited.size;
 return out;
}
const names=['fixed','shift','rolling'];
const rows=names.map(k=>replay(216,k));
assert.deepEqual(rows,names.map(k=>replay(216,k)));
assert.equal(rows[0].switchSec,0);assert.equal(rows[0].miss,4);
assert.equal(rows[2].miss,0);assert(rows[2].dex>rows[0].dex);
assert(rows[2].switchSec<rows[1].switchSec);
console.log(JSON.stringify(rows));
console.log('PASS 8-hour synthetic routes, deadlines, diminishing returns, sample guards, event keys and unchanged atlas');
