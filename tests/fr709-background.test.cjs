'use strict';
// Exercise both injection APIs, actual background checks, suspension and races.
// All clocks and extension storage below are private, synthetic fixtures.
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const src=fs.readFileSync('chrome/bg.js','utf8');
function part(a,b){
  const start=src.indexOf(a),end=src.indexOf(b,start+1);
  assert(start>=0&&end>start,a);return src.slice(start,end);
}
const manifest=require('../chrome/manifest.json'),url='https://pokecatch-online.app/';
const tab={id:7,url,status:'complete'};
const tick=()=>new Promise(r=>setImmediate(r));
function session(){
  let store={};
  return {store,get:async keys=>Object.fromEntries([keys].flat().map(k=>[k,store[k]])),
    set:async o=>Object.assign(store,o),remove:async k=>{delete store[k]}};
}
function boot(ff=false,state={}){
  const local=state.local||session(),sessionStore=state.sessionStore||session();
  let removed,updated;
  const t={current:'1.2.3',disk:'1.2.4',now:900000,reloads:0,files:[],pings:0,local,sessionStore,
    ping:'none',timers:new Map(),loads:0,
    remove:id=>removed(id),update:(id,status,tab)=>updated(id,{status},tab)};
  const B={storage:{local,...ff?{}:{session:sessionStore}},
    runtime:{getManifest:()=>({...manifest,manifest_version:ff?2:3,version:t.current}),getURL:x=>'mock:'+x,
      reload:()=>t.reloads++},
    tabs:{
      onRemoved:{addListener:fn=>removed=fn},onUpdated:{addListener:fn=>updated=fn},
      sendMessage:async()=>{
        t.pings++;
        if(t.ping==='slow')return new Promise(()=>{});
        if(t.ping==='missing')throw Error('Could not establish connection. Receiving end does not exist.');
        if(t.ping==='none')return undefined;
        return {v:t.ping==='old'?'0.2.3':t.current};
      },
      executeScript:async(_,{file})=>{t.files.push(file);if(t.accept)t.ping='alive'}
    }};
  if(!ff)B.scripting={executeScript:async({files})=>{t.files.push(...files);if(t.accept)t.ping='alive'}};
  const c={B,Date:{now:()=>t.now},console,BG_PAUSED:false,BG_REV:1,diskBuild431:!ff,
    bgActive:async()=>!c.BG_PAUSED,bgWatch588:(_,fn)=>fn(),bgSwallow588(){},
    setTimeout:(fn,ms)=>{t.timers.set(fn,ms);return fn},clearTimeout:fn=>t.timers.delete(fn),
    fetch:async()=>{t.loads++;return {ok:true,json:async()=>({version:t.disk,manifest_version:3})}},
    P:local.get};
  vm.runInNewContext(part('const validVersion431=', 'let publicCheckedAt=')+
    part('function gameFiles200(', 'async function ensureAll(')+
    part('let diskJob431=',"try{B.alarms&&B.alarms.onAlarm.addListener")+
    src.match(/function compareVer[^\n]+/)[0]+'\nthis.pending=()=>pendingTabs200.size',c);
  return Object.assign(t,{c});
}
async function check(ff){
  const s=boot(ff),c=s.c;
  const count=manifest.content_scripts[0].js.length;
  s.ping='missing';
  // 40 simultaneous activations are one attempt, including the final ping.
  assert((await Promise.all(Array.from({length:40},()=>c.ensureTab(tab)))).every(x=>!x));
  assert.equal(s.pings,2);assert.deepEqual(s.files,manifest.content_scripts[0].js);
  assert.equal(c.pending(),0);
  s.now+=60000;
  await c.ensureTab(tab);assert.equal(s.files.length,count);
  if(!ff){
    const b=boot(false,s);b.now=s.now;
    assert(!await b.c.ensureTab(tab));assert.equal(b.files.length,0,'MV3 restart remembers injection');
  }
  s.ping='slow';
  const call=c.ensureTab(tab);
  await tick();assert.equal(s.timers.size,1);
  const [[expire,ms]]=[...s.timers];
  assert(ms<=2000);expire();assert(!await call);
  assert.equal(s.files.length,count);assert.equal(s.timers.size,0);assert.equal(c.pending(),0);
  s.ping='none';s.now+=240000;
  await c.ensureTab(tab);assert.equal(s.files.length,2*count);
  s.current='1.2.4';s.ping='old';s.accept=true;
  assert(await c.ensureTab(tab));assert.equal(s.files.length,3*count);
  assert(await c.ensureTab(tab));assert.equal(s.files.length,3*count);
  s.update(7,'loading',tab);s.ping='none';assert(await c.ensureTab(tab));assert.equal(s.files.length,4*count);
  s.remove(7);s.ping='none';assert(await c.ensureTab(tab));assert.equal(s.files.length,5*count);
  assert(!await c.ensureTab({...tab,id:8,discarded:true}));
  assert(!await c.ensureTab({...tab,id:9,url:'https://example.com/'}));
  s.ping='none';const pending=c.ensureTab({...tab,id:10});c.BG_REV++;assert(!await pending);
  assert.equal(s.files.length,5*count);
  assert.equal(s.timers.size,0);
  console.log('PASS',ff?'Firefox':'Chrome','40 concurrent, 5 minutes, busy ping, actual missing, upgrade, navigation, closure and pause');
}
(async()=>{
  await check(false);await check(true);
  const s=boot();
  const results=await Promise.all(Array.from({length:30},()=>s.c.checkDisk()));
  assert(results.every(v=>v==='loading'));assert.equal(s.reloads,1);assert.equal(s.loads,1);
  const restart=boot(false,s);
  restart.now+=61000;
  assert.equal(await restart.c.checkDisk(),'attempted');assert.equal(restart.reloads,0);
  restart.now+=3600000;assert.equal(await restart.c.checkDisk(),'attempted');
  restart.disk='1.2.5';assert.equal(await restart.c.checkDisk(),'loading');assert.equal(restart.reloads,1);
  restart.current=restart.disk;
  assert.equal(await restart.c.checkDisk(),'unchanged');assert.equal(s.local.store.pcpReloadTarget709,undefined);
  assert.equal(s.local.store.pcpLastReload,restart.now);
  restart.disk='1.2.6';assert.equal(await restart.c.checkDisk(),'cooldown');
  restart.c.BG_PAUSED=true;assert.equal(await restart.c.checkDisk(),'paused');
  assert.equal(await boot(true).c.checkDisk(),'unsupported');
  console.log('PASS disk version persisted, no repeat after restart, next version only and success cleanup');
})().catch(e=>{console.error(e);process.exitCode=1});
