'use strict';
const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
const read=f=>fs.readFileSync('chrome/'+f,'utf8');
const context={console,Intl,TextDecoder,TextEncoder,setTimeout,clearTimeout};
context.globalThis=context;context.window=context;
vm.createContext(context);
for(const f of ['core.js','reminders.js'])vm.runInContext(read(f),context);
(async()=>{
 const {PCP,PCR}=context;
 const now=Date.now();
 const snap={seed:{since:521,id:50},story:{chapter:3},capture505:{on:true,shiny:true,target:'new',full:false},
  linkSide:'to',buffs:{shiny:{key:'starf-berry',side:'from',until:now+1800000}}};
 const gate=PCP.panelGate123(),skip=()=>gate(snap,'calc','file',now,true);
 assert.equal(skip(),false);assert.equal(skip(),true);
 for(const [k,v] of [['target','all'],['on',false],['shiny',false],['full',true],['keep',[1,2]],['open',['johto']],['trades',[[1,true,'kanto']]],['to','johto']]){
  snap.capture505[k]=v;
  assert.equal(skip(),false,'publish '+k);assert.equal(skip(),true);
 }
 for(let i=0;i<240;i++){
  snap.money=i;snap.capture505.throws=i;
  assert.equal(skip(),true,'idle counters');
 }
 snap.rst={battleShiny:true};
 assert.equal(skip(),false);
 const prefs={notify:true,on:{berry:true,daily:false,egg:false,trade:false,mega:false,under:false,candy:false,bloc:false,raid:false},leadMin:5};
 const bg=read('bg.js');
 const start=bg.indexOf('let RSIG='),end=bg.lastIndexOf('\n',bg.indexOf('function bgNotify',start));
 assert.ok(start>=0&&end>start);
 const records=new Map();let computations=0;
  const sim={PCR:{...PCR,events(...args){computations++;return PCR.events(...args)}},BG_PAUSED:false,BG_REV:1,bgActive:async()=>true,
   load:async()=>({snap,prefs,data:{}}),
   B:{notifications:{create:async id=>id},alarms:{getAll:async()=>[...records.values()],create:(name,o)=>records.set(name,{name,scheduledTime:o.when}),clear:async key=>records.delete(key)}}};
 vm.runInNewContext(bg.slice(start,end),sim);
 await sim.reschedule();assert.equal([...records.keys()].filter(k=>k.includes("berry|")).length,0);
 for(let i=0;i<120;i++){snap.money++;await sim.reschedule()}
 assert.equal(computations,1);
 snap.linkSide='from';assert.equal(skip(),false);await sim.reschedule();
 assert.equal([...records.keys()].filter(k=>k.includes("berry|")).length,2);assert.equal(computations,2);
 snap.linkSide='to';await sim.reschedule();assert.equal([...records.keys()].filter(k=>k.includes("berry|")).length,0);
 const game=read('game.js'),i=game.indexOf('  function farmCached(S)'),j=game.indexOf('  let PACE=',i);
 assert(i>=0&&j>i);
 const state={trainer:{since:9,id:61},adv:{chapter:3,node:0,nodes:[{name:'A',type:'wild'},{name:'B',type:'wild'}]}};
 const slots=[{idx:[0]},{idx:[1]}];
 let runs=0,loops=0;for(const m of slots)m.idx.includes=function(k){loops++;return Array.prototype.includes.call(this,k)};
 const cached={list:slots,nodeNames:['A','B']},bench={farmSeq:0,paused:false,farmKey:'',farmPending:false,
  farmWorker:true,farmFallback:false,farmNext:null,F:null,farmValue:null,queueMicrotask:()=>{},farmSend(job){runs++;bench.farmKey=job.key;bench.farmValue=cached}};
 vm.runInNewContext(game.slice(i,j),bench);
 const step=()=>bench.F=bench.farmCached(state);
 step();assert.equal(slots[0].here,true);
 for(let k=0;k<240;k++){state.money=k;state.adv.battle={hp:k};step()}
 assert.equal(loops,2);assert.equal(runs,1);assert.equal(cached.battle.hp,239);
 state.adv.node=1;step();assert.equal(slots[1].here,true);assert.equal(slots[0].here,false);
 state.mega={dry:{x:2}};step();state.trainer.id++;step();assert.equal(runs,3);
 console.log('PASS 240 unchanged tile positions, 2 vs 482 membership checks, new tile, stone count and owner invalidation');
 console.log('PASS 8 capture settings, 240 battle ticks, 120 unchanged reminder updates, link-side 0/2/0, shiny bypass');
})().catch(e=>{console.error(e);process.exitCode=1});
