'use strict';
// Only fabricated UI states and preselected candidates. No encounter forecasting.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
global.self=global;
require('../chrome/core.js');
const src=fs.readFileSync('chrome/game.js','utf8');
function part(a,b){const i=src.indexOf(a),j=src.indexOf(b,i+a.length);assert(i>=0&&j>i,a);return src.slice(i,j)}
const seed={since:10,id:'test'},owner=JSON.stringify(seed),snap={seed,wildN:10,rst:{ch:44},story:{chapter:44,unlocked:101}};
const original={id:25,nm:'A',uid:'manual',ci:1,part:1,reg:'kanto',at:19,seed:'10:test'};
const alt={...original,id:26,ci:2,nm:'B',uid:'auto'},following={...original,at:80,uid:'next',id:7};
const manual={items:[original,following],edit31:1};
const enabled=PCP.setAutoPref(manual,snap,{autoPriority441:true});
function checkModes(){
 const round=q=>PCP.wildLockQueueNormalize(JSON.parse(JSON.stringify(q)),null,snap);
 assert.equal(PCP.autoPref(round(enabled),snap).autoPriority441,true,'explicit full-auto preference must survive queue sync');
 assert(!PCP.autoPref(round(enabled),{seed:{since:9,id:'other'}}).autoPriority441);
 assert(!PCP.autoPref(round(PCP.setAutoPref(enabled,snap,{off:true})),snap).autoPriority441);
 assert(!PCP.autoPref(round(PCP.setAutoPref(manual,snap,{off:false})),snap).autoPriority441);
}
function review(q,n=10){
 let scans=0,timer=null,buttons=[];
 const s={...snap,wildN:n,rst:{...snap.rst}};
 const env={PCP:{...PCP,huntRescue(...args){scans++;args.at(-1).set(alt.id,{rank:[0],pick:alt})}},
  tabOwner:{tick:()=>true},dead:()=>false,wildFresh:()=>true,wildNav:false,huntBusy:false,wildNm:String,
  wildLockQueue:q,wildLock:q.items[0],saveSnapshot:s,wildData:null,wildSpecies:{},huntRates:{},huntEvo:{},
  window:{},document:{hidden:false,querySelector:()=>null,body:{append(){}},createElement:()=>({dataset:{},style:{},setAttribute(){},append(b){buttons.push(b)},remove(){}})},
  wildLast:0,wildLockTick(){},setTimeout(fn){timer=fn},clearTimeout(){},persistWildLockQueue(x){env.wildLockQueue=x;env.wildLock=x.items[0]}};
 vm.runInNewContext(part('let review306=','function wildLockTick()'),env);
 return {env,s,run:()=>env.reviewNear306(env.wildLock,s,100),fire:()=>timer?.(),click:i=>buttons.at(i).onclick({stopPropagation(){}}),scans:()=>scans};
}
function checkReview(){
 const a=review(manual);a.run();a.fire();
 assert.equal(a.env.wildLock.id,25,'default setting changed an explicit reservation');
 assert.equal(a.scans(),0,'default last 12 should not scan alternate species');
 const b=review(enabled);b.run();assert.equal(b.env.wildLock.id,26);assert.equal(b.env.wildLockQueue.items[1].id,7);
 const c=review(enabled,0);c.run();c.env.wildLockQueue=manual;c.fire();assert.equal(c.env.wildLock.id,25,'mode changed before timer');
 const d=review(enabled,0);d.run();d.s.rst.battleShiny=true;d.fire();assert.equal(d.env.wildLock.id,25);
 const e=review(enabled,0);e.run();e.click(-1);e.fire();assert.equal(e.env.wildLock.id,25);
 const f=review(enabled,0);f.run();f.fire();assert.equal(f.env.wildLock.id,26);
 const g=review(manual,0);g.run();g.fire();assert.equal(g.env.wildLock.id,25);g.click(0);assert.equal(g.env.wildLock.id,26);
 const h=review(enabled,0);h.run();h.env.wildLockQueue={...enabled,edit31:2};h.fire();assert.equal(h.env.wildLock.id,25);
 let scans=0;for(let j=0;j<50;j++){const i=review(manual);i.run();scans+=i.scans()}
 assert.equal(scans,0);console.log('50 default near-reservation updates, alternate scans:',scans);
}
function checkReceipt(){
 const s={...snap,mons:[{i:25,wk:19,s:true,ot:'borrowed'},{i:25,wk:20,s:true}]};
 const env={PCP,lockTrail:null};vm.runInNewContext(part('function snipeRows(','function saveSnipeResults('),env);
 const status=()=>env.snipeRows(s,{settled:[{item:original}]},123)[0]?.status;
 assert.equal(status(),'pending');s.mons.push({i:25,wk:19,s:true});assert.equal(status(),'caught');
 s.mons[2].i=26;assert.equal(status(),'pending');
}
function checkRescue(){
 for(const [q,choice,expected] of [[manual,alt,false],[manual,{...alt,id:25},true],[enabled,alt,true]]){
   let updated;
   const e={PCP:{...PCP,huntRescue:()=>({...choice}),shinyTier105:()=>1},huntRates:{},huntEvo:{},wildData:null,wildSpecies:{},
     wildLockQueue:q,wildLock:original,wildFresh:()=>true,saveSnapshot:snap,document:{hidden:false},tabOwner:{tick:()=>true},
     wildNav:false,huntBusy:false,hunt:null,wildNm:String,noteLockTrail(){},persistWildLockQueue(x){updated=x}};
   vm.runInNewContext(part('let lastRescue102=','function huntTick(')+part('let review306=','function wildLockTick()'),e);
   assert.equal(e.tryRescue(original,snap,1000),expected);
   if(expected){assert.equal(updated.items[0].id,choice.id);assert.equal(updated.items[1].id,7)}
   else assert.equal(updated,undefined);
 }
}
for(const fn of [checkReview,checkModes,checkReceipt,checkRescue]){
 try{fn();console.log('PASS',fn.name)}catch(e){console.error('FAIL',fn.name,e.message);process.exitCode=1}
}
