'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync(__dirname+'/game.js','utf8');
const a=source.indexOf('function teamBlock216('),b=source.indexOf('let travelling=false;',a);
assert(a>0&&b>a);
let launched=0;
let now=Date.parse('2026-12-20T16:12:15Z'),reason='',reads=0,conflict=false;
const s={seed:{id:1},wildN:100,battles:10,team:[1,2,3,4,5,6]};
const ctx={Date:{now:()=>now},saveSnapshot:s,PCP:{ugOwner:s=>s?.seed?.id,sessionStats:()=>({wild:s.wildN,battles:s.battles})},
 pilotLast7:0,pilotBusy7:false,pilotNote7:n=>ctx.pilot7.note=n,pilotSave7(){},pilotSend7(){},
 pilotStop7(){ctx.pilot7.on=false},pilotReady7:()=>!reason,stoneBusy106:()=>false,
 conflict103:()=>conflict,window:{},document:{hidden:false},fr:null,wildData:{ch:[]},AUTO:{},gap83:()=>true,
 queuedRaid87:async()=>{launched++;return false},offerSave(why,force){assert.equal(why,'pilot-review');assert(force);reads++},
 paused:false,pureAFK:false,mapActions:{},wildLock:null,hunt:null,
 wildFresh:()=>true,tabOwner:{tick:()=>true},wait96:()=>reason};
vm.runInNewContext(source.slice(a,b),ctx);
const session=()=>ctx.pilot7={start:now,on:true,owner:1,saved216:['home'],objective:'auto',active:now,saved:now,nextMap:Infinity,end:now+28800000};
const tick=async(ms=5000)=>{now+=ms;await ctx.pilotTick7()};
(async()=>{
 let p=session();
 await tick();s.wildN++;s.battles++;await tick();await tick();
 const m=p.clock216;
 assert.equal(m.run,5000);assert.equal(m.idle,5000);assert.equal(m.fights,1);
 reason='等待网络恢复';
 for(let i=0;i<20;i++){s.battles++;await tick()}
 assert.equal(m.wait,95000);
 reason='';s.wildN+=1000;await tick(2*3600000);
 assert.equal(m.run,5000);assert.equal(m.wild,1);
 conflict=true;await tick();conflict=false;s.battles+=20;await tick();
 assert.equal(m.fights,1);assert.equal(m.run,5000);
 ctx.interruptClock216(p,now);
 s.battles++;await tick();assert.equal(m.fights,1);
 s.battles=1;await tick();assert.equal(m.fights,1);
 s.battles++;await tick();assert.equal(m.fights,2);assert.equal(m.run,10000);
 await tick(p.end-now+40000);assert(!p.on);
 const report=ctx.clockReport216(p,now);
 assert.match(report,/本轮到点.*有进度 10秒.*等待 1分.*无进度 5秒.*暂停或未核实 478分.*2 战/);
 now+=300000;assert.equal(ctx.clockReport216(p,now),report);
 p=session();reason='等待游戏进度同步';
 for(let i=0;i<16;i++)await tick();
 assert.equal(reads,1);
 reason='等待游戏回到前台';await tick();
 reason='等待游戏进度同步';
 for(let i=0;i<12;i++)await tick();
 assert.equal(reads,1);
 await tick(900000);assert.equal(reads,1);
 for(let i=0;i<37;i++)await tick();
 assert(!p.on&&p.interrupted);assert.match(p.alert216,/同步超时/);assert.equal(reads,3);
 await tick(900000);assert.equal(reads,3);
 p=session();conflict=true;await tick(28805000);assert(!p.on);
 conflict=false;reason='';p=session();p.earn162={switchSec:75};
 assert.equal(ctx.handoffBudget216(p),195000);
 const initial=launched;
 await tick(28800000-195000);
 assert.equal(launched,initial);assert.match(p.note,/临近到点/);
 await tick(195000);assert(!p.on);
 p=session();s.candy={run:{mons:[6]}};
 await tick();assert(!p.on&&p.interrupted);assert.match(p.alert216,/工厂/);
 s.candy=null;
 // Neither a partial nor an absent save can turn into an unbounded wait.
 const prior=launched;
 for(const stalled of [null,{seed:s.seed,lockOnly:true}]){
   ctx.saveSnapshot=stalled;const before=reads;p=session();
   for(let i=0;i<40;i++)await tick();
   assert.equal(reads-before,2);assert(!p.on&&p.interrupted);assert.equal(p.clock216.run,0);
   assert.equal(launched,prior);
 }
 ctx.saveSnapshot={seed:{id:2},lockOnly:true};p=session();await tick();assert(!p.on);
 ctx.saveSnapshot=null;p=session();const snapshotReads=reads;
 ctx.window.__pcpFlow108={blocked:()=>true};
 for(let i=0;i<40;i++)await tick();
 assert.equal(reads,snapshotReads);assert(p.on);
 ctx.window.__pcpFlow108=null;ctx.saveSnapshot=s;
 await tick();assert(p.on);assert.equal(p.sync216,null);
 // Manual pursuit owns the foreground, including at expiry.
 ctx.window.__pcpRoamActive222=()=>true;
 const sent=launched;
 p=session();await tick();s.battles++;await tick();
 assert.equal(p.clock216.run,0);assert.equal(p.clock216.wait,5000);
 assert.equal(p.nextMap,0);assert.equal(launched,sent);
 await tick(p.end-now);assert(!p.on);assert.equal(launched,sent);
 p=session();ctx.saveSnapshot={...s,seed:{id:2}};await tick();assert(!p.on);
 ctx.saveSnapshot=s;delete ctx.window.__pcpRoamActive222;
 // A late wakeup must end the session even with a retry pending.
 p=session();ctx.pilotLast7=p.end+30000;await tick(28800000);assert(!p.on);
 console.log('PASS measured intervals, offline, conflicts, freeze, reset counters, bounded sync retries, deadline');
})().catch(e=>{console.error(e);process.exitCode=1});
