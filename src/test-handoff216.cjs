'use strict';
// Exercise the same chapter dispatcher as the two native panels, no game or live storage.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
global.self=global;require('./core.js');
const code=fs.readFileSync(__dirname+'/game.js','utf8');
const part=(from,to)=>{
 const i=code.indexOf(from),j=code.indexOf(to,i+from.length);
 assert(i>=0&&j>i);return code.slice(i,j);
};
let now=1800000000000,clicks=0,reply=()=>{};
const s={seed:{id:1,since:1},team:[1,2,3,4,5,6],story:{chapter:1,unlocked:8},wildPace:{at:now,ms:1000}};
const start=()=>({on:true,start:now,end:now+28800000,objective:'auto',minutes:30,home:4,
 owner:PCP.ugOwner(s),tasks:['home'],saved216:['home'],earn162:{switchSec:60}});
const c={Date:{now:()=>now},PCP,saveSnapshot:s,pilot7:start(),pilotReady7:()=>c.pilot7.on,
 pilotLive7:()=>c.pilot7.on&&c.pilot7.end>now,owner8:null,wildData:{ch:[{i:4,label:'四'}]},
 pilotNote7:note=>c.pilot7.note=note,pilotSave7(){},pilotSend7(){},
 wildLock:{},wildLockRec:{status:'free',wait:180},hunt:null,parsedSave:()=>({adv:s.story,trainer:s.seed,team:s.team}),
 travelToChapter:async(ci,allowed)=>{assert.equal(ci,4);assert(allowed());clicks++;reply(allowed)}};
vm.runInNewContext(part('function gap83(','// Queue order wins')+part('function teamBlock216(','async function pilotTick7()'),c);
(async()=>{
 assert(!c.gap83(c.pilot7));assert(c.gap83({objective:'auto'}));
 c.wildLockRec.wait=181;assert(c.gap83(c.pilot7));
 s.wildPace.at-=91000;assert(!c.gap83(c.pilot7));
 c.wildLock=null;
 for(let i=1;i<=3;i++){
   await c.dispatch83(c.pilot7,now);
   assert.equal(clicks,i);
   if(i<3){assert(c.pilot7.on);now=c.pilot7.nextMap}
 }
 assert(!c.pilot7.on&&c.pilot7.interrupted);assert.match(c.pilot7.alert216,/三次/);
 await c.dispatch83(c.pilot7,now);assert.equal(clicks,3);
 c.pilot7=start();c.pilot7.end=now+175000;
 await c.dispatch83(c.pilot7,now);assert.equal(clicks,3);
 c.pilot7=start();reply=allowed=>{c.pilot7.on=false;assert(!allowed())};
 await c.dispatch83(c.pilot7,now);assert.equal(clicks,4);
 assert(!c.pilot7.failMap83&&!c.pilot7.note);
 c.pilot7=start();reply=()=>{s.story.chapter=4};
 await c.dispatch83(c.pilot7,now);assert.equal(clicks,5);assert.equal(c.pilot7.failMap83,0);
 assert(!c.pilot7.resume);assert.match(c.pilot7.note,/四/);
 s.story.chapter=1;c.pilot7=start();
 reply=allowed=>{c.pilot7.tasks=['xp'];assert(!allowed());s.story.chapter=4};
 await c.dispatch83(c.pilot7,now);assert.equal(clicks,6);
 assert(!c.pilot7.note&&!c.pilot7.failMap83);
 s.story.chapter=1;c.pilot7=start();
 reply=allowed=>{c.pilot7.revision216=1;assert(!allowed());s.story.chapter=4};
 await c.dispatch83(c.pilot7,now);assert.equal(clicks,7);
 assert(!c.pilot7.note&&!c.pilot7.failMap83);
 s.story.chapter=1;c.pilot7=start();
 reply=()=>{c.parsedSave=()=>({trainer:{id:2,since:1},adv:{chapter:4}})};
 await c.dispatch83(c.pilot7,now);assert.equal(clicks,8);
 assert(!c.pilot7.on&&c.pilot7.interrupted);assert.match(c.pilot7.alert216,/其他训练家/);
 const lead={auto163:true,carry:10,leadUid:7,until:now+90000,reason:'旧路线'};
 c.PCFarm150={teams163:()=>new Map([[10,[7,2,3,4,5,6].map(u=>({u}))]])};
 let stops=0;c.pilotStop7=()=>stops++;
 for(const result of [{ok:true},{ok:false,msg:'过期'},{ok:false,unknown216:true}]){
   const p=c.pilot7=start();p.fails163=2;
   c.pilotTeam7=async()=>{p.tasks=['xp'];p.revision216=1;p.note='只练级';p.nextMap=123;return result};
   assert.equal(await c.lead163(p,{...lead},s,now),false);
   assert.equal(p.note,'只练级');assert.equal(p.nextMap,123);assert.equal(p.fails163,2);assert.equal(stops,0);
   assert.equal(!!p.pendingTeam216,!!result.unknown216);
 }
 console.log('PASS superseded lead response does not affect the new goal');
 console.log('PASS reservation budget, stale pace, stop on three missing receipts, end, cancel and arrival');
})().catch(e=>{console.error(e);process.exitCode=1});
