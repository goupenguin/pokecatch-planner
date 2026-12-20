'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const src=fs.readFileSync(__dirname+'/game.js','utf8');
const part=(a,b)=>{const i=src.indexOf(a),j=src.indexOf(b,i);assert(i>=0&&j>i);return src.slice(i,j)};
const owner=JSON.stringify({id:1}),wish={id:4,owner,created:1,auto:true};
let now=10000,stop=0,sent=0;
const s={seed:{id:1},wildN:10,rst:{}};
const c={Date:{now:()=>now},hunt:wish,huntBusy:false,huntCache:{},wildNav:false,wildLock:null,
 saveSnapshot:s,wildLockQueue:{wishes:[wish]},onWin(){},huntStop(_,keep){assert(keep);c.hunt=null;stop++},
 stoneBusy106:()=>false,travelling:false,travellingHome105:false,wildData:{},wildSpecies:{},
 saveApplied:1,saveSequence:1,paused:false,dead:()=>false,document:{hidden:false},tabOwner:{tick:()=>true},
 autoSleep:new Map(),window:{},PCP:{huntGate:()=>false,shinyTier105:()=>1,unlockRule:()=>null},huntStart(){sent++}};
vm.runInNewContext(part('let manualHuntUntil222','function huntSoon(')+part('function autoMayYield106','function takeStone106'),c);
const event={isTrusted:true,target:{closest:()=>true}};
c.yieldAuto222({...event,isTrusted:false});assert.equal(stop,0);
c.yieldAuto222(event);assert.equal(stop,1);assert.deepEqual(c.wildLockQueue.wishes,[wish]);
now+=89999;c.nextHunt();assert.equal(sent,0);
now++;c.window.__pcpRoamActive222=()=>true;c.nextHunt();assert.equal(sent,0);
const explicit={...wish,auto:false};c.wildLockQueue.wishes=[explicit];c.nextHunt();assert.equal(sent,1);
c.hunt=explicit;c.yieldAuto222(event);assert.equal(stop,1);
c.hunt=wish;c.wildLockQueue.wishes=[wish];
c.huntCache.hit={at:20};c.yieldAuto222(event);assert.equal(stop,1);
c.huntCache.hit=null;c.huntBusy={job:wish,sent:true,cancel(){throw Error('already sent')}};
c.yieldAuto222(event);assert.equal(stop,1);
c.huntBusy=false;c.hunt={...wish,pending:{}};c.yieldAuto222(event);assert.equal(stop,1);
console.log('PASS manual priority, retained wish, pursuit, near target and in-flight berry');
