'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const source=fs.readFileSync(__dirname+'/game.js','utf8');
function section(a,b){
  const i=source.indexOf(a),j=source.indexOf(b,i+1);
  assert(i>=0&&j>i,a);return source.slice(i,j);
}
let now=100;
const lock={Date:{now:()=>now},conflict103:()=>false,navigator:{onLine:true},tabOwner:{tick:()=>true}};
vm.runInNewContext(section('const AUTO={who:', 'let tickClockAFK')+';this.runtime=control20',lock);
for(const who of ['travel','set-team','wild','loops','reset','ug-dispatch','hunt','manualRaid90','mega87','slots164','trade72','cycle166']){
  const a=lock.autoTake(who,500);
  assert(a);assert(!lock.autoTake(who,500));assert(!lock.autoTake('wild',500));
  now+=501;
  const b=lock.autoTake(who,100);
  assert(!lock.autoFree(who,a));assert(lock.runtime.valid(b));assert(!lock.runtime.valid(a));
  assert(lock.autoFree(who,b));assert(!lock.autoFree(who,b));
}
assert(lock.runtime.history().length<=64);
const writes=[],observed=[];
const bridge={paused:false,pureAFK:false,economy110:false,panelActive:false,nightStats:null,
  navigator:{userAgent:'sim'},document:{querySelector:()=>null},program8:()=>null,CustomEvent:class{},
  setTimeout:()=>1,clearTimeout(){},window:{dispatchEvent(){observed.push(bridge.view()?.stamp)}},
  worker:{postMessage:m=>writes.push(m)}};
vm.runInNewContext(section('let saveWorker=null','const parsedSave=')+
  ';saveWorker=worker;this.view=snapshot20;this.busy=()=>saveBusy;this.sequence=()=>saveSequence',bridge);
const offer=raw=>bridge.offerSave('pick',true,raw);
const finish=id=>bridge.saveResult({id,type:'result',save:{},snapshot:{stamp:id,mons:[]}});
assert(offer('A'));
for(let i=0;i<100;i++)assert(!offer('A'));
assert.equal(bridge.sequence(),1);
assert(offer('B'));assert(offer('C'));finish(1);
assert.deepEqual(writes.map(x=>x.raw),['A','C']);
bridge.saveResult({type:'error',id:-1});finish(1);assert(bridge.busy());assert.equal(bridge.view(),null);
finish(3);assert.equal(bridge.view().stamp,3);
bridge.saveResult({type:'timeTickResult',id:-1,wild:{}});assert.deepEqual(observed,[3]);
assert(offer('C'));bridge.pureAFK=true;assert(offer('C'));finish(4);
assert(writes.at(-1).lockOnly);
bridge.saveResult({id:5,type:'result',save:{},snapshot:{lockOnly:true,mons:[]}});
assert.equal(bridge.view(),null);assert(bridge.view(false).lockOnly);
// Extension workers can expose read-only replies, notably in Firefox.
assert(offer('locked'));
const compact=Object.freeze({lockOnly:true,stamp:6});
bridge.saveResult(Object.freeze({id:6,type:'result',save:{},snapshot:compact,lockRef:5}));
assert(!bridge.busy());assert(bridge.view(false).mons);assert(!('mons' in compact));
bridge.pureAFK=false;
assert(offer('base'));
const base=Object.freeze({mons:Object.freeze([{l:1},{l:2}]),stamp:7});
bridge.saveResult(Object.freeze({id:7,type:'result',save:{},snapshot:base}));
for(let i=8;i<108;i++){
 assert(offer('delta'+i));
 const snapshot=Object.freeze({stamp:i});
 bridge.saveResult(Object.freeze({id:i,type:'result',save:{},snapshot,delta:{ref:i-1,changes:[[0,{l:i}]]}}));
 assert(!bridge.busy());assert.equal(bridge.view().mons[0].l,i);assert.equal(bridge.view().mons[1].l,2);
 assert(!('mons' in snapshot));assert.equal(base.mons[0].l,1);
}
// Execute production route arbitration at each simulated second.
const program=section('function wildDomGuard207','// Shared by foreground actions')+section('let pending105=', 'mapActions={idleTick:');
for(const hours of [24,72]){
  let calls=0,restores=0,available=false;
  const t={Date:{now:()=>now},window:{__pcpResume105:()=>{calls++;if(available){restores++;return true}return false}},
    document:{hidden:false,querySelector:q=>q==='#screen-adventure.active'},navigator:{onLine:true},
    saveSnapshot:{owner:1,story:{chapter:31}},saveObject:{adv:{}},PCP:{ugOwner:s=>s.owner},
    travelling:false,pilot7:null,paused:false,pureAFK:false,dead:()=>false,wildFresh:()=>true,conflict103:()=>false,
    hunt:null,huntBusy:false,wildNav:false,wildLockRec:null,wildLock:null,tabOwner:{tick:()=>true},onWin(){},pilotBusy7:false,AUTO:{},
    travelToChapter(){assert.fail('Unexpected idle move')},idleReceipt164(){}};
  vm.runInNewContext(program,t);
  for(let i=0;i<hours*3600;i++){
    now+=1000;
    const sec=i%3600;
    if(!sec){available=false;t.home105('接管','stone',{queued:true});t.wildLock={uid:i}}
    if(sec===45){t.wildLock=null;t.home105(i%7200===45?'已捕获':'本期已结束')}
    if(sec===100)t.navigator.onLine=false;
    if(sec===150)t.navigator.onLine=true;
    if(sec===180)t.document.hidden=true;
    if(sec===240)t.document.hidden=false;
    if(sec===300){assert(t.stoneBusy106());available=true}
    t.idleTick105();
    if(sec===350)assert(!t.stoneBusy106());
    if(sec===400){t.home105('再次接管','stone',{kind:'drop'});t.cancel105()}
    if(sec===500){t.home105('切换账号','stone',{kind:'drop'});t.saveSnapshot.owner++}
  }
  assert.equal(restores,hours);assert(calls>hours*10);
  console.log('PASS',hours,'h',hours*3600,'ticks',restores,'restores');
}
console.log('PASS CORE20 stale lease, late replies, 101 identical requests -> 1, mode isolation');
// Changing a reservation while its navigation receipt is in flight cannot
// attach the first target's arrival to the next target at the same index.
(async()=>{
 const orig={seed:'1:1',uid:'slot',id:297,at:50,ci:5,reg:'test',nm:'route',part:1};
 const traces=[],env={window:{setTimeout(){}},saveSnapshot:{story:{unlocked:7},seed:{id:1,since:1},rst:{ch:2},wildN:47},
   saveObject:{adv:{}},wildLockQueue:{edit31:1},wildLock:orig,wildNav:false,wildLast:0,
   control20:lock.runtime,autoTake:lock.autoTake,autoFree:lock.autoFree,dead:()=>false,paused:false,document:{hidden:false},
   noteLockTrail:(_a,_b,_c,_d,status)=>traces.push(status),
   wlClickMapChapter:async(_a,_b,_c,valid)=>{
     assert(valid());env.wildLock={...orig,id:170};env.wildLockQueue.edit31++;assert(!valid());return {ok:true}
   }};
 vm.runInNewContext(section('let wildPending84=false;', '// 0.4.24（POK-17）'),env);
 await env.wildTakeover(orig,{i:5,reg:'test'},'switch');
 assert.deepEqual(traces,['try']);assert.equal(env.wildNav,false);
 assert.equal(env.wildLock.id,170);console.log('PASS W31 late arrival discarded');
})().catch(e=>{console.error(e);process.exitCode=1});
