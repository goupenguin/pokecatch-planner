// Run with Node from the project root. No live connection or save required.
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
global.self=global;
require('./core.js');require('../chrome/reminders.js');
for(const [t,deadline] of [['2026-12-15T17:00Z','2026-12-15T23:00Z'],['2027-06-15T17:00Z','2027-06-15T22:00Z']]){
  const day=PCP.ugDate(Date.parse(t));
  const ds={program8:{day,mega:73821},elite:{}};
  assert(PCP.raidPriority105(ds,day).active);
  const end=PCR.nextParis(null,0,0,Date.parse(t));
  assert.equal(end,Date.parse(deadline));
  assert(PCP.raidPriority105(ds,PCP.ugDate(end-1)).active);
  assert(!PCP.raidPriority105(ds,PCP.ugDate(end)).active);
  ds.elite[73821]={mcCaught:true,t:5};
  assert.equal(PCP.raidPriority105(ds,day).stage,'异色捕获');
  ds.elite[73821].cx={caught:true};
  assert(!PCP.raidPriority105(ds,day).active);
}
assert.equal(PCP.ugGoal({}),'legend');
assert.equal(PCP.ugGoal({ugGoal:'legend'}),'legend');
for(const i of [479,47905,71003,20126,20127,412,41201,41202])assert.equal(PCP.shinyTier105(i,true),0);
assert(PCP.shinyTier105(25,false)<PCP.shinyTier105(25,true));
const src=fs.readFileSync(__dirname+'/game.js','utf8');
const a=src.indexOf('let pending105='),b=src.indexOf('mapActions={idleTick:',a);
assert(a>0&&b>a);
const output=[];
function scenario(fields={},resume=null){
 const s={seed:{since:1,id:2},story:{unlocked:101,chapter:2}};
 const ctx={saveObject:s,pilot7:null,idleReceipt164:()=>null,PCFarm150:{home164:()=>({ci:101,reason:"测试普通空闲",until:160000,day:PCP.ugDate(),h:PCP.wildPhaseAt()==='night'?22:12})},PCP,Date:{now:()=>100000},saveSnapshot:s,onWin(){},wildFresh:()=>true,conflict103:()=>false,paused:false,pureAFK:false,
  dead:()=>false,navigator:{onLine:true},window:{},document:{hidden:false,querySelector:q=>q==='#screen-adventure.active'},
  travelling:false,hunt:null,huntBusy:false,wildNav:false,pilotBusy7:false,wildLock:null,tabOwner:{tick:()=>true},
  AUTO:{},pilotLive7:()=>false,travelToChapter:async (ci,valid)=>{if(valid())output.push(ci);return true},...fields,resume};
 vm.runInNewContext(src.slice(src.indexOf('function wildDomGuard207'),src.indexOf('// Shared by foreground actions'))+src.slice(a,b)+';home105("done",resume);pending105.after=0;idleTick105();',ctx);
}
for(const f of [{paused:true},{hunt:{}},{window:{__pcpAutoResetState:()=>({on:true})}},{pilotLive7:()=>true},{wildLock:{},wildLockRec:{status:'near'}},{conflict103:()=>true},{document:{hidden:true}},{navigator:{onLine:false}}])scenario(f);
assert.deepEqual(output,[]);
scenario({window:{__pcpResume105:key=>{output.push(key);return true}}},'houndoominite');
assert.deepEqual(output,['houndoominite']);
scenario();
assert.deepEqual(output,['houndoominite',101]);
console.log('PASS raid expiry, completion, default goal, priorities, idle guards and resume');
