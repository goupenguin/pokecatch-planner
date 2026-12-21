'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
global.self=global;require('./core');require('./farm150');
const code=fs.readFileSync(__dirname+'/game.js','utf8');
function part(a,b){const i=code.indexOf(a),j=code.indexOf(b,i+1);assert(i>=0&&j>i);return code.slice(i,j)}
const script=part('function gap83','// Queue order wins')+part('async function pilotTick7','let travelling=false;')+part('function giantPlan83','function home105');
const min=60000,start=Date.UTC(2026,11,20,16),L=require('./data/live.json');
async function run(unlocked=101,slots=true){
 const s={seed:{id:111,since:99},story:{chapter:41,unlocked},mons:[],team:[],mega:{},huntCapture:true,wildPace:{at:start,ms:1000}};
 let now=start,route=true,spins=0,flashes=0,scans=0,ended,arrive=true;
 const log=[],ctx={PCP,PCFarm150,saveSnapshot:s,pilot7:null,Date:class extends Date{static now(){return now}},
  window:{},document:{hidden:false},navigator:{onLine:true},tabOwner:{tick:()=>true},wildFresh:()=>true,pending105:null,
  pilotLast7:0,pilotAuto7:0,pilotUntil7:0,pilotBusy7:false,paused:false,pureAFK:false,pilotReady7:()=>true,pilotLive7:()=>!!ctx.pilot7?.on,
  pilotNote7:x=>assert(!x.includes('同步或计算'),x),pilotSend7(){},pilotSave7(){},pilotStop7(){ctx.pilot7.on=false},
  wildData:require('./data/wild.json'),wildLock:null,hunt:null,AUTO:{},stoneBusy106:()=>false,conflict103:()=>false,
  pilotFlash7:async()=>{flashes++},slotsFree182:()=>true,slots164:()=>{spins++;return true},queuedRaid87:async()=>false,
  loadDataOnce:async k=>k==='live'?L:{},owner8:'',mapActions:{home:(r,m,d)=>ended=d},offerSave(){},
  parsedSave:()=>({adv:s.story}),travelToChapter:async(i,valid)=>{assert(valid());log.push(i);if(arrive)s.story.chapter=i}};
 vm.runInNewContext(script,ctx);
 const real=ctx.routes87;
 ctx.readQueue87=()=>[];
 if(unlocked===101){
   const actual=real(s,L,require('./data/wx.json'),now,require('./data/route.json'));
   assert(actual.length&&actual[0].keys.length);
 }
 ctx.routes87=()=>{scans++;return route?[{ci:34,score:1,keys:['venusaurite']}]:[]};
 ctx.pilotCommand7({action:'start',objective:'sleep',night301:true,slotIdle164:slots,flash:true,cap:3,owner:PCP.ugOwner(s),hours:8,back:true});
 const p=ctx.pilot7;
 assert.equal(!!p.slots164,slots);assert.equal(p.cap,3);
 const tick=async t=>{now=start+t*min;p.active=now;await ctx.pilotTick7()};
 await tick(0);
 if(unlocked<83){await tick(20);assert.deepEqual(log,[]);return}
 assert.deepEqual(log,[83]);await tick(1);assert.equal(spins,slots?1:0);
 await tick(20);assert.equal(s.story.chapter,34);assert.equal(p.plan.task,'mega');
 await tick(20.2);assert.equal(spins,slots?1:0);
 route=false;await tick(21);assert.equal(s.story.chapter,83);
 route=true;await tick(50);assert.equal(s.story.chapter,34);
 ctx.wildLock={};ctx.wildLockRec={status:'takeover'};s.story.chapter=15;await tick(51);assert.equal(s.story.chapter,15);
 ctx.wildLock=null;await tick(52);assert.equal(s.story.chapter,83);
 ctx.wildLock={};ctx.wildLockRec={status:'free',wait:900};s.wildPace.at=start+80*min;
 await tick(80);assert.equal(s.story.chapter,34);ctx.wildLock=null;await tick(85);assert.equal(s.story.chapter,83);
 s.story.chapter=17;arrive=false;await tick(86);assert(p.resume);arrive=true;await tick(88);assert.equal(s.story.chapter,83);
 for(let i=89;i<=480;i++)await tick(i);
 assert(ended?.giant83);assert(!p.on);assert(flashes>5);assert(scans<110);assert.equal(s.story.chapter,83);
 console.log('PASS 8h, cave, stones, shiny takeover, travel retry, slots',slots,'route checks',scans);
}
(async()=>{await run();await run(101,false);await run(60)})().catch(e=>{console.error(e);process.exitCode=1});
