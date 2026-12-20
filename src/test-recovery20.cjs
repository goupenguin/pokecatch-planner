'use strict';
const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
const text=fs.readFileSync(__dirname+'/game.js','utf8');
const src=text.slice(text.indexOf('let saveWorker=null'),text.indexOf('const parsedSave='));
const settle=()=>new Promise(resolve=>setImmediate(resolve));
(async()=>{
 let t=0,index=0,tries=0;const timers=new Map(),seen=[],scopes=[],posted=[];
 const reply=(id,stamp)=>({type:'result',id,save:{},snapshot:{mons:[],stamp}});
 const ctx={Date:class extends Date{constructor(){super(t)}static now(){return t}},console:{warn(){}},paused:false,pureAFK:false,economy110:false,panelActive:false,
  document:{querySelector:()=>null},navigator:{userAgent:'test'},program8:()=>'',nightStats:null,
  window:{dispatchEvent:()=>seen.push(ctx.view().stamp)},CustomEvent:class{},chrome:{runtime:{getURL:()=>''}},
  setTimeout(fn,d){timers.set(++index,{fn,t:t+d});return index},clearTimeout(i){timers.delete(i)},
  createPCPWorker(){return Promise.resolve({postMessage:j=>posted.push(j),terminate(){}})},
  __pcpCreateSaveProcessor(scope){
   if(++tries===1)throw Error('init');
   scopes.push(scope);
   return ({data:j})=>{if(j.raw==='stall')return new Promise(()=>{});
    if(j.raw==='error')throw Error('bad content');
    scope.postMessage(reply(j.id,j.raw))};
  }};
 vm.runInNewContext(src+';this.view=snapshot20;this.busy=()=>saveBusy;this.worker=()=>saveWorker;',ctx);
 const read=raw=>ctx.offerSave('test',false,raw);
 const advance=async d=>{t+=d;for(const [id,e] of timers)if(e.t<=t){timers.delete(id);e.fn()}await settle()};
 read('init');await settle();const old=ctx.worker();
 await advance(2600);assert(!ctx.busy());assert.equal(ctx.view(),null);
 assert(!read('init'));await advance(1000);assert(read('init'));await settle();assert.deepEqual(seen,['init']);
 read('stall');await settle();read('middle');read('latest');await advance(2600);
 assert.deepEqual(seen,['init','latest']);assert(!ctx.busy());
 scopes[0].postMessage(reply(3,'stale'));assert.equal(ctx.view().stamp,'latest');
 read('error');await settle();assert.equal(ctx.view(),null);assert(!ctx.busy());
 await advance(60000);assert.equal(posted.length,1);
 read('fresh');await settle();const worker=ctx.worker();assert.notEqual(worker,old);
 old.onerror();old.onmessage({data:reply(7,'late')});assert(ctx.busy());assert.equal(ctx.view(),null);
 worker.onmessage({data:reply(7,'fresh')});assert.deepEqual(seen,['init','latest','fresh']);
 read('broken');worker.onmessage({data:{id:8,type:'result'}});assert(!ctx.busy());assert.equal(ctx.view(),null);
 assert(!read('broken'));assert(ctx.offerSave('manual',true,'broken'));ctx.paused=true;await advance(2600);assert(!ctx.busy());assert.equal(timers.size,0);
 ctx.paused=false;assert(read('broken'));await settle();assert.equal(ctx.view().stamp,'broken');
 await advance(300000);read('unreadable');await settle();
 const bad=ctx.worker(),id=posted.at(-1).id;
 bad.onmessage({data:{id,type:'result',save:{},get snapshot(){throw Error('protected')}}});
 await settle();assert(!ctx.busy());assert.equal(ctx.view().stamp,'unreadable');assert.equal(timers.size,0);
 console.log('PASS local init, stall, latest, rejection, retry, retired worker, malformed, paused');
})().catch(e=>{console.error(e);process.exitCode=1});
