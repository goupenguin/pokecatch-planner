const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
global.self=global;
require('./core.js');
const W=require('./data/wild.json'),species=require('./data/species.json');
PCP.setWildMeta(W);
const s=PCP.lockSnapshot({trainer:{since:1234,id:'case0'},adv:{chapter:20,unlocked:100,nodes:[]},wildN:30,items:{},mons:[],dex:{}});
const code=fs.readFileSync(path.join(__dirname,'game.js'),'utf8');
const logic=code.slice(code.indexOf('const HUNT_KEY='),code.indexOf('function wildLockTick()'));
let q=PCP.huntWish({items:[]},s,479,1000).queue;
q=PCP.huntWish(q,s,446,1000).queue;
assert.ok(PCP.huntWish(q,s,479).error);
const ctx={PCP,tabOwner:{tick:()=>true},sessionStorage:{getItem(){},setItem(){},removeItem(){}},window:{setTimeout:()=>1,clearTimeout(){}},document:{hidden:false},
 syncWatch(){},dead:()=>false,paused:false,fr:null,wildLock:{at:50},wildNav:false,wildData:W,wildSpecies:species,
 onWin(){},offerSave:()=>true,saveSnapshot:s,saveSequence:1,saveApplied:1,wildLockQueue:q,
 persistWildLockQueue(x){ctx.wildLockQueue=PCP.wildLockQueueNormalize(x,W,s)}};
vm.runInNewContext(logic,ctx);
ctx.saveSnipeResults=()=>{};
const tick=()=>vm.runInContext('huntTick();hunt?.id',ctx);
assert.equal(tick(),undefined);
ctx.wildLock=null;
ctx.saveSnapshot={...s,seed:{id:'other',since:100}};
assert.equal(tick(),undefined);
ctx.saveSnapshot={...s,rst:{...s.rst,battleShiny:true}};
assert.equal(tick(),undefined);
ctx.saveSnapshot=s;
assert.equal(tick(),479);
ctx.wildLock={at:60};
assert.equal(tick(),undefined);
assert.equal(ctx.wildLockQueue.wishes.length,2);
ctx.wildLock=null;
assert.equal(tick(),479);
ctx.saveSnapshot={...s,mons:[{i:479,wk:61,s:1}]};
assert.equal(tick(),undefined);
assert.equal(ctx.wildLockQueue.wishes.length,1);
assert.equal(tick(),446);
ctx.wildLockQueue={items:[]};
assert.equal(tick(),undefined);
console.log('PASS timed priority, trainer change, shiny battle, interruption, receipt, next target and cancellation');
