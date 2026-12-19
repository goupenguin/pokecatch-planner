'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const game=fs.readFileSync(__dirname+'/game.js','utf8');
const a=game.indexOf('function teamBlock216('),b=game.indexOf('let travelling=false;',a);
assert(a>0&&b>a);
const s={seed:{id:1},team:['1',2,3,4,5,6],under:{slots:[]},wildN:3};
let reads=0,homes=0,blocked=false,ready=true,now=1e6;
const c={saveSnapshot:s,Date:{now:()=>now},PCP:{ugOwner:()=>1,sessionStats:()=>({wild:s.wildN})},
 pilotLast7:0,pilotBusy7:false,pilotNote7:n=>c.pilot7.note=n,pilotSend7(){},pilotSave7(){},
 pilotStop7:()=>c.pilot7.on=false,pilotReady7:()=>ready,stoneBusy106:()=>false,
 conflict103:()=>blocked,window:{},document:{hidden:false},fr:null,wildData:{ch:[]},AUTO:{},gap83:()=>true,
 queuedRaid87:async()=>false,offerSave(why,force){assert.equal(why,'pilot-review');assert(force);reads++},
 paused:false,pureAFK:false,mapActions:{home:()=>homes++},wildLock:null,hunt:null,
 wildFresh:()=>true,tabOwner:{tick:()=>true},wait96:()=>''};
vm.runInNewContext(game.slice(a,b),c);
const start=()=>c.pilot7={on:true,owner:1,saved216:['home'],objective:'auto',active:now,saved:now,nextMap:Infinity,end:now+28800000};
const step=async(ms=5000)=>{now+=ms;await c.pilotTick7()};
(async()=>{
 let p=start();
 for(let i=0;i<55;i++)await step();
 blocked=true;await step();blocked=false;
 for(let i=0;i<55;i++)await step();
 ready=false;await step();ready=true;await step(720000);
 for(let i=0;i<55;i++)await step();
 assert.equal(reads,0);assert(p.on);
 s.wildN++;await step();
 for(let i=0;i<62;i++)await step();
 assert.equal(reads,1);assert(p.on);
 await step(30000);assert.equal(reads,2);
 await step(30000);assert(!p.on&&p.interrupted&&p.alert216);
 await step(60000);assert.equal(reads,2);
 p=start();s.under.slots=[{mons:[1]}];await step();assert(!p.on&&/地下/.test(p.alert216));
 s.under.slots=[];p=start();s.team.pop();await step();assert(!p.on&&/未满/.test(p.alert216));
 s.team.push(2);p=start();await step();assert(!p.on&&/重复/.test(p.alert216));
 s.team[5]=6;p=start();await step(28860000);assert(!p.on);assert.equal(homes,0);
 p=start();await step(28800000);assert(!p.on);assert.equal(homes,1);
 console.log('PASS paused / conflict / freeze / progress reset / bounded rereads / roster / expiry');
})().catch(e=>{console.error(e);process.exitCode=1});
