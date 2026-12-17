'use strict';
// Run the bundled fallback parser and the real queue together without a game account.
const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
const game=fs.readFileSync(__dirname+'/game.js','utf8');
const source=game.slice(game.indexOf('let saveWorker=null'),game.indexOf('const parsedSave='));
const received=[];
const ctx={paused:false,pureAFK:false,economy110:false,panelActive:false,nightStats:null,
 navigator:{userAgent:'Android'},document:{addEventListener(){},querySelector:()=>null},program8:()=>null,CustomEvent:class{},
 setTimeout,clearTimeout,console:{warn(){}},window:{dispatchEvent:()=>received.push(ctx.view(false)?.seed?.id)},
 createPCPWorker:()=>Promise.reject(Error('offline')),chrome:{runtime:{getURL:()=>''}},
 fetch:async name=>({ok:true,json:async()=>require('./'+name)})};
ctx.dispatchEvent=ctx.window.dispatchEvent;ctx.window=ctx;ctx.self=ctx;vm.createContext(ctx);
for(const n of ['core','calc','save-worker'])vm.runInContext(fs.readFileSync(__dirname+'/'+n+'.js','utf8'),ctx);
vm.runInContext(source+';this.view=snapshot20;this.busy=()=>saveBusy',ctx);
const raw=id=>JSON.stringify({trainer:{id,since:1},adv:{chapter:1,unlocked:1},money:100,mons:[{uid:'u1',id:25,level:42,rank:2}],team:['u1'],stats:{battles:42}});
const send=txt=>ctx.offerSave('auto',true,txt);
const settle=()=>new Promise(r=>setImmediate(r));
(async()=>{
 send(raw(1));send(raw(2));send(raw(3));await settle();
 assert.deepEqual(received,[3]);assert.equal(ctx.view().mons[0].i,25);
 send('{');await settle();assert(!ctx.busy());assert.equal(ctx.view(),null);
 ctx.pureAFK=true;send(raw(4));await settle();assert(ctx.view(false).lockOnly);assert.equal(ctx.view(),null);
 ctx.pureAFK=false;send(raw(4));await settle();assert.equal(ctx.view().mons[0].l,42);
 assert.deepEqual(received,[3,4,4]);assert(!ctx.busy());
 console.log('PASS packaged parser, latest trainer, malformed save, lock-only and full restore');
})().catch(e=>{console.error(e);process.exitCode=1});
