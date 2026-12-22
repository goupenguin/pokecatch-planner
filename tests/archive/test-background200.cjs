'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const src=fs.readFileSync(__dirname+'/bg.js','utf8'),tick=()=>new Promise(r=>setImmediate(r));
const injection=src.slice(src.indexOf('function gameFiles200('),src.indexOf('async function ensureAll('));
const queue=src.slice(src.indexOf('let BG_COMPUTE_TAIL='),src.indexOf('let CALCD='));
(async()=>{
 for(const name of ['chrome','firefox']){
  const m=require('../'+name+'/manifest.json'),tab={id:7,url:'https://pokecatch-online.app/'};
  let files=[],alive=false,probes=0;
  const ctx={BG_REV:0,BG_PAUSED:false,bgActive:async()=>true,B:{runtime:{getManifest:()=>m},
    tabs:{async sendMessage(){probes++;return alive?{v:m.version}:null},async executeScript(id,o){files.push(o.file);if(o.file==='hud-perf.js')alive=true}}}};
  if(name==='chrome')ctx.B.scripting={async executeScript(o){files.push(...o.files);alive=true}};
  vm.runInNewContext(injection,ctx);
  assert((await Promise.all(Array.from({length:40},()=>ctx.ensureTab(tab)))).every(Boolean));
  assert.equal(probes,2);assert.deepEqual(files,m.content_scripts[0].js);
  for(const mod of ['farm150.js','giant.js','hud-perf.js'])assert(files.includes(mod));
  assert(!await ctx.ensureTab({...tab,url:'https://example.com/'}));
  assert(await ctx.ensureTab(tab));assert.equal(probes,3);
  alive=false;files=[];const next=ctx.ensureTab(tab);ctx.BG_REV++;assert(!await next);assert.equal(files.length,0);
 }
 let receive,cancelled=0,other=0;
 const ctx={BG_REV:0,BG_PAUSED:false,BG_READY:Promise.resolve(),BG_WORKERS:new Set([()=>other++]),clearTimeout,setTimeout,
   B:{runtime:{onMessage:{addListener:f=>receive=f}}},killBgWorkers(){}};
 vm.runInNewContext(queue+';this.count=()=>simRequests.size',ctx);
 const add=(id,run)=>ctx.queueBackgroundCompute(run,{tab:{id}},Date.now()+1000);
 const first=add(1,req=>new Promise(()=>{req.cancelWorker=()=>cancelled++}));
 const skipped=add(1,()=>assert.fail('cancelled work started'));const last=add(2,()=>42);
 await tick();receive({pcp:'stop-tab-simulations'},{tab:{id:1}});
 assert.equal((await first).err,'paused');assert.equal((await skipped).err,'paused');assert.equal(await last,42);
 assert.equal(cancelled,1);assert.equal(other,0);assert.equal(ctx.count(),0);
 console.log('PASS both injection APIs, 40 concurrent events, pause, tab-specific cancellation, queue drained');
})().catch(e=>{console.error(e);process.exitCode=1});
