'use strict';
// Synthetic game clock. No profile or extension state is loaded.
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const source=fs.readFileSync('chrome/game.js','utf8');
const code=source.slice(source.indexOf('let backupDue='),source.indexOf('// Idle watch needs only'));
async function run(fx){
  let now=Date.parse('2026-12-23T15:59:00Z'),marker=null,raw='A',open=false,click;
  const sent=[],toasts=[],timers=[],listeners={};
  const runtime={id:'mock',sendMessage:(m,cb)=>{
    const item={...m,done:cb};sent.push(item);
    if(fx)return new Promise(resolve=>item.done=resolve);
  }};
  const document={hidden:false,body:{classList:{contains:()=>false},append(){}},
    getElementById:()=>({classList:{contains:()=>open}}),
    createElement:()=>({setAttribute(){},style:{},set textContent(t){toasts.push(t)},remove(){}}),
    addEventListener:(kind,fn)=>{if(kind==='click')click=fn}};
  const env={pauseReady889:false,Date:class extends Date{static now(){return now}},paused:false,dead:()=>false,document,tabOwner:{tick:()=>true},
    onWin:(t,f)=>listeners[t]=f,onGlobal588:(t,k,fn,o)=>t?.addEventListener?.(k,fn,o),swallow588:()=>{},el588:id=>document.getElementById(id),qs588:s=>document.querySelector?.(s)||null,
    saveSnapshot:{seed:{id:1,since:2}},wildFastTimer:0,rawSave:()=>raw,conflict103:()=>false,
    saving110:()=>false,nightStats:null,localStorage:{getItem:()=>marker},[fx?'browser':'chrome']:{runtime},
    setTimeout:(fn,ms)=>{if(ms<1500)timers.push(fn);return 1},clearTimeout(){}};
  vm.createContext(env);vm.runInContext(code,env);
  const press=s=>click({isTrusted:true,target:{closest:t=>s===t}});
  const flush=()=>{while(timers.length)timers.shift()()};
  const pulse=()=>vm.runInContext('backupTick(Date.now())',env);
  const finish=async(item,reply={})=>{item.done({ok:true,cloud:'confirmed',nextMs:900000,...reply});await Promise.resolve()};
  listeners['pcp-save-ready']?.();
  press('#save-btn');pulse();flush();
  assert.equal(sent.length,0,'startup cannot send before the stored pause decision');
  env.pauseReady889=true;
  press('#save-btn');open=true;press('#modal-root');open=false;flush();
  assert.equal(sent.length,0,'cancel inside 250 ms must never back up a previous save');
  press('#save-btn');open=true;press('#modal-root');open=false;raw='A2';marker='saved';flush();
  assert.deepEqual(sent.map(x=>x.raw),['A2']);
  const beforeSleep=now;
  document.hidden=true;now+=3600000;pulse();assert.equal(sent.length,1);
  await finish(sent[0],{nextAt:beforeSleep+900000});
  document.hidden=false;raw='A3';pulse();pulse();
  assert.deepEqual(sent.map(x=>x.raw),['A2','A3'],'a late reply cannot postpone the check after sleep');
  await finish(sent[1]);now+=1;listeners['pcp-save-ready']?.();pulse();assert.equal(sent.length,2,'same trainer does not re-arm');
  press('#save-btn');open=true;flush();
  env.saveSnapshot={seed:{id:1,since:7}};raw='B';listeners['pcp-lock-ready']?.();
  press('#modal-root');open=false;marker='different account';flush();pulse();
  assert.deepEqual(sent.slice(2).map(x=>[x.raw,x.manual]),[['B',false]],'new trainer gets a fresh automatic check only');
  await finish(sent[2]);press('#save-btn');flush();assert.equal(sent.at(-1).manual,true);
  const old=sent.at(-1),count=toasts.length;
  env.saveSnapshot={seed:{id:2,since:7}};listeners['pcp-save-ready']?.();raw='C';
  await finish(old);assert.equal(toasts.length,count,'late receipt from previous trainer');
  pulse();assert.equal(sent.at(-1).raw,'C');
  console.log('PASS',fx?'Firefox':'Chrome','fast cancel, native confirmation, sleeping reply, switch by id/since, ignored old receipt');
}
Promise.all([run(false),run(true)]).catch(e=>{console.error(e);process.exitCode=1});
