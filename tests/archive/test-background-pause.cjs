const fs=require('fs'),vm=require('vm'),assert=require('assert');
const code=fs.readFileSync(require('node:path').join(__dirname,'bg.js'),'utf8');let state={pcpPaused:true,pcpSnap:{mons:[{u:'a',i:1,l:1,r:0}]},pcpRem:{}};
let changes=[],alarms=new Map([['pcp|tick',{}],['pcp-upd',{}],['pcp-pubver',{}]]),timers=new Map(),next=0,workers=[];
const event=()=>({addListener:()=>{}});const B={browserAction:{onClicked:event()},tabs:{onActivated:event(),query:async()=>[],create:()=>{}},runtime:{onMessage:event(),onInstalled:event(),onStartup:event(),getURL:x=>x,getManifest:()=>({version:'1'})},storage:{onChanged:{addListener:f=>changes.push(f)},local:{get:(k,cb)=>{let o={};for(const x of Array.isArray(k)?k:[k])if(x in state)o[x]=state[x];if(cb)cb(o);return Promise.resolve(o)},set:o=>{Object.assign(state,o);return Promise.resolve()},remove:()=>{}}},alarms:{onAlarm:event(),create:(n,v)=>alarms.set(n,v),getAll:async()=>[...alarms.keys()].map(name=>({name})),clear:async n=>alarms.delete(n)},notifications:{create:()=>{}}};
class Worker{constructor(url){this.url=url;this.terminated=false;workers.push(this)}postMessage(){}terminate(){this.terminated=true}}
const ctx={chrome:B,console,Promise,Worker,URL,Date,Math,Number,Map,Set,Array,Object,String,Error,JSON,fetch:async()=>({ok:true,json:async()=>({sp:{}})}),PCR:{norm:()=>({notify:false}),events:()=>[],due:()=>[]},PCF:{TYPES:['fire']},PCB:{},PCC:{},PCJ:{},setTimeout:(f)=>{const i=++next;timers.set(i,f);return i},clearTimeout:i=>timers.delete(i)};ctx.globalThis=ctx;
vm.createContext(ctx);vm.runInContext(code,ctx);
const turn=()=>new Promise(r=>setImmediate(r));
(async()=>{await turn();await turn();assert.equal(timers.size,0);assert.equal(alarms.size,0);let result=await vm.runInContext("evtPlan({kind:'candy',type:'fire'})",ctx);assert.equal(result.err,'paused');
changes.forEach(f=>f({pcpPaused:{newValue:false}},'local'));await turn();await turn();assert(alarms.has('pcp-upd')&&alarms.has('pcp-pubver'));assert(timers.size>=2);
const pending=vm.runInContext("evtPlan({kind:'candy',type:'fire'})",ctx);await turn();assert.equal(workers.length,1);assert.equal(workers[0].url,'evtworker.js');
changes.forEach(f=>f({pcpPaused:{newValue:true}},'local'));result=await pending;await turn();assert.equal(result.err,'paused');assert(workers[0].terminated);assert.equal(timers.size,0);assert.equal(alarms.size,0);
console.log('PASS: persisted pause, alarm and timer restoration, event-worker cancellation, and paused request gate');})().catch(e=>{console.error(e);process.exitCode=1});
