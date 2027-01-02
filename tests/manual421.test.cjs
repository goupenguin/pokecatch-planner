'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const src=fs.readFileSync('chrome/game.js','utf8'),code=src.slice(src.indexOf('let backupDue='),src.indexOf('// Idle watch needs only'));
for(const fx of [false,true]){
 let now=1900000000000,marker=null,conflict=false,owner=true,raw='A',open=false,click;
 const sent=[],toasts=[],timers=[];
 const runtime={id:'tester',sendMessage:(m,cb)=>{
   const item={...m};
   sent.push(item);
   if(fx)return new Promise(ok=>item.done=ok);
   item.done=cb;
 }};
 const document={hidden:false,body:{classList:{contains:()=>false},append(){}},
   getElementById:id=>id==='modal-root'?{classList:{contains:()=>open}}:null,
   createElement:()=>({setAttribute(){},style:{},set textContent(t){toasts.push(t)},remove(){}}),
   addEventListener:(type,fn)=>{if(type==='click')click=fn}};
 const c={Date:class extends Date{static now(){return now}},dead:()=>false,pauseReady889:true,paused:false,document,tabOwner:{tick:()=>owner},
   onGlobal588:(t,k,fn,o)=>t?.addEventListener?.(k,fn,o),swallow588:()=>{},el588:id=>document.getElementById(id),qs588:s=>document.querySelector?.(s)||null,
   conflict103:()=>conflict,wildFastTimer:0,rawSave:()=>raw,saving110:()=>false,nightStats:null,localStorage:{getItem:()=>marker},
   [fx?'browser':'chrome']:{runtime},setTimeout:(fn,ms)=>{if(ms<1500)timers.push(fn);return 1},clearTimeout(){}};
 vm.createContext(c);vm.runInContext(code,c);
 const press=(s,trusted=true)=>click({isTrusted:trusted,target:{closest:k=>k===s}});
 const flush=()=>{while(timers.length)timers.shift()()};
 const pulse=()=>vm.runInContext('backupTick(Date.now())',c);
 const settle=async(i,nextMs,cloud='confirmed')=>{sent[i].done({ok:true,nextMs,cloud});await Promise.resolve()};
 async function check(){
   press('#save-btn',false);flush();assert.equal(sent.length,0);
   press('#save-btn');open=true;flush();
   press('#modal-root');open=false;flush();assert.equal(sent.length,0,'cancel cannot upload');
   press('#save-btn');open=true;flush();assert.equal(sent.length,0,'a pending confirmation must not upload the previous save');
   press('#modal-root');marker='m1';raw='B';open=false;flush();
   assert.deepEqual(sent.map(v=>[v.raw,v.manual]),[['B',true]]);
   await settle(0,480000);now+=479999;pulse();assert.equal(sent.length,1);now++;raw='C';pulse();
   assert.deepEqual(sent.map(v=>v.raw),['B','C'],'cloud due time lost');
   press('#save-btn');raw='D';flush();assert.equal(sent[2].raw,'D');
   await settle(2,60000,'error');await settle(1,900000);
   now+=59999;pulse();assert.equal(sent.length,3);now++;pulse();assert.equal(sent.length,4,'late reply postponed retry');
   await settle(3,900000);
   for(const key of ['paused','hidden','conflict','owner']){
     c.paused=key==='paused';document.hidden=key==='hidden';conflict=key==='conflict';owner=key!=='owner';
     press('#save-btn');flush();assert.equal(sent.length,4,key);
   }
   owner=true;document.hidden=false;c.paused=false;conflict=false;
   press('#save-btn');press('#save-btn');flush();assert.equal(sent.length,5);
   await settle(4,900000,'older');assert.match(toasts.at(-1),/旧|较早|较新/);
   runtime.id='pcplanner-userscript';press('#save-btn');flush();now+=900001;pulse();
   assert.equal(sent.length,5,'no full save through an unsupported script bridge');
   console.log('PASS',fx?'Firefox':'Chrome','native save, delayed ack, retry, cadence, disabled, deduplication');
 }
 globalThis.tests421??=[];tests421.push(check());
}
Promise.all(tests421).catch(e=>{console.error(e);process.exitCode=1});
