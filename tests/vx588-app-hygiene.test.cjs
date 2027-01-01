'use strict';
// No extension APIs, real account, remote data or browser installation needed.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const read=name=>fs.readFileSync(path.join(__dirname,'..','chrome',name+'.js'),'utf8');
const app=read('app'),diag=read('diag569');
const raw=(app.match(/\b(?:document|window)\.addEventListener\(/g)||[]).length;
const empty=(app.match(/\bcatch\s*(?:\([^)]*\))?\s*\{\s*\}/g)||[]).length;
assert.ok(raw<=20);
assert.ok(empty<=39);
assert.match(app,/\.removeEventListener\(/);
assert.equal(app.match(/new Worker\(/g).length,1);
const lanes588=[...app.matchAll(/spawnWorker588\([^\n]*?,'([\w-]+)'(,true)?\)/g)];
assert.equal(app.match(/spawnWorker588\(/g).length-1,lanes588.length);
assert.deepEqual(lanes588.map(m=>m[1]).sort(),
  ['bloc','boss-sizes','compare','duel','elite876','giant','invest','league','mega-guide','ordinary','pad881','raid','replay','skill','story','taste680','tower','trial','wild-find']);
assert.deepEqual(lanes588.filter(m=>m[2]).map(m=>m[1]).sort(),['invest','taste680']);
assert.equal(app.match(/spawnWorker588\('worker\.js','boss-sizes'\)/g).length,1);
assert.match(app,/if\(ownerChanged588\)\{(?:(?!\n  \})[\s\S])*\bstopJobs588\(\)/);
const appScript=new vm.Script(app,{filename:'chrome/app.js'});
const diagScript=new vm.Script(diag,{filename:'chrome/diag569.js'});
console.log('PASS VX588 syntax and static checks: raw listeners='+raw+', empty catches='+empty+', worker constructors=1 ('+lanes588.length+' callers)');

const noop=()=>{};
let now=0;
const errors=[];
const diagCtx=vm.createContext({Date:class extends Date {static now(){return now}},console:{error:e=>errors.push(e)}});
diagScript.runInContext(diagCtx);
const d=diagCtx.PCPD,events=()=>d.exportBundle().swallowed;
assert.equal(d,diagCtx.PCPDiag569);
d.swallow('storage',new TypeError('private snapshot'));
now=29999;
d.swallow('storage',new Error());
d.swallow('render',new Error());
assert.equal(events().length,2);
assert.equal(events()[0].name,'TypeError');
assert.ok(!JSON.stringify(events()).includes('private snapshot'));
now=30000;
d.swallow('storage',null);
assert.equal(events().length,3);
for(let i=0;i<75;i++)d.swallow('job.'+i,new Error());
d.swallow('job.0',new Error()); // already evicted, but still throttled
assert.equal(events().length,64);
assert.equal(events()[0].tag,'job.11');
assert.equal(events().at(-1).tag,'job.74');
events()[0].tag='changed';
assert.equal(events()[0].tag,'job.11');
assert.doesNotThrow(()=>d.swallow('failure',{get name(){throw Error('unreadable')}}));
d.clear();
assert.equal(events().length,0);
d.swallow('storage',null);
assert.equal(events().length,1);
assert.equal(errors.length,0);
console.log('PASS VX588 diagnostics: 30s per tag, 64 entries, scrubbed errors, reset, no console errors');

function target(){
  const roots=[];
  return {
    roots,
    addEventListener(type,fn,opts){roots.push({type,fn,capture:opts===true||!!opts?.capture})},
    removeEventListener(type,fn,capture=false){
      const i=roots.findIndex(r=>r.type===type&&r.fn===fn&&r.capture===capture);
      if(i!==-1)roots.splice(i,1);
    },
    fire(type,extra={}){
      const event={type,...extra};
      for(const r of roots.filter(r=>r.type===type).sort((a,b)=>b.capture-a.capture))r.fn.call(this,event);
    }
  };
}
function load(probe=false){
  // Keep loadData pending. Execute the complete production setup, including
  // the real pagehide registration, without allowing network or timer work.
  const element={style:{setProperty:noop},dataset:{},classList:{toggle:noop,add:noop,remove:noop},
    addEventListener:noop,querySelector:()=>null,querySelectorAll:()=>[],getAttribute:()=>null,setAttribute:noop,append:noop,remove:noop};
  const document={...target(),hidden:true,body:element,documentElement:element,querySelector:()=>null,
    getElementById:()=>null,querySelectorAll:()=>[],createElement:()=>element,styleSheets:[]};
  const ctx=vm.createContext({...target(),document,console,location:{hash:'',href:'https://example.org/'},
    localStorage:{getItem:()=>null,setItem:noop,removeItem:noop},navigator:{userAgent:''},
    setTimeout:()=>1,clearTimeout:noop,clearInterval:noop,fetch:()=>new Promise(noop),performance,URL,
    PCP_NAMES:{},ResizeObserver:class{observe(){}disconnect(){}},PCGIANT:{},PCC:{scoreIndex:noop},
    PCDecisions:{makeBudget:noop},PCP:{ugDate:()=>1,wbDay736:()=>1,ugOwner:s=>s?.owner,programKey106:()=>'',wildFilterNorm:()=>''},
    Worker:class{constructor(url){this.url=url;this.stopped=0}terminate(){this.stopped++}}});
  ctx.window=ctx.parent=ctx.self=ctx;
  diagScript.runInContext(ctx);
  vm.runInContext(read('panel-data'),ctx,{filename:'chrome/panel-data.js'});
  if(probe){
    // Expose private state only in this VM. Let setSnap run through the
    // actual identity and cancellation gates, then stop before painting.
    const hook='window.PCP_APP={setSnap,';
    const instrumented=app.replace(hook,`
      Object.assign(window,{spawnWorker588,terminateWorkers588,pcpWorkerPool588,
        pendingFind(){nearest842={timer:setTimeout(()=>{},15),worker:spawnWorker588('worker.js','wild-find')};return nearest842.worker},
        hasFind(){return !!nearest842},
        prime(){dataReady=true;SNAP={owner:'old',mons:[]};SNAPSIG='fixed|'}});
      `+hook);
    new vm.Script(instrumented,{filename:'chrome/app.js'}).runInContext(ctx);
  }else appScript.runInContext(ctx);
  return ctx;
}
const ctx=load(true),doc=ctx.document;
const {bus,pool}=vm.runInContext('({bus:pcpAppBus588,pool:pcpWorkerPool588})',ctx);
const roots=()=>doc.roots.length+ctx.roots.length;
for(const t of [doc,ctx]){
  assert.equal(new Set(t.roots.map(r=>r.type+':'+r.capture)).size,t.roots.length);
}
assert.deepEqual(doc.roots.filter(r=>r.type==='click').map(r=>r.capture).sort(),[false,true]);
assert.equal(doc.roots.filter(r=>r.type==='toggle'&&r.capture).length,1);
assert.equal(ctx.roots.filter(r=>r.type==='message').length,1);
const order=[];
function first(){order.push('first')}
bus.on(doc,'probe',first);
bus.on(doc,'probe',first);
bus.on(doc,'probe',()=>{throw new Error('expected')});
bus.on(doc,'probe',()=>order.push('last'));
bus.on(doc,'probe',()=>order.push('capture'),true);
doc.fire('probe');
assert.deepEqual(order,['capture','first','last']);
assert.ok(ctx.PCPD.exportBundle().swallowed.some(e=>e.tag==='doc:probe'));
console.log('PASS VX588 full VM load, one root per target/type/phase, ordered exception-isolated dispatch');

const spawn=ctx.spawnWorker588;
const old=spawn('worker.js','skill'),other=spawn('worker.js','league'),replacement=spawn('worker.js','skill');
assert.equal(old.stopped,1);
old.terminate();
assert.equal(old.stopped,1);
assert.equal(pool.size,2);
assert.equal(other.stopped,0);
const lanes=[spawn('candy-worker.js','invest',true),spawn('candy-worker.js','invest',true)];
assert.equal(pool.size,4);
ctx.terminateWorkers588('invest');
assert.ok(lanes.every(w=>w.stopped===1));
assert.equal(pool.size,2);
other.terminate();
assert.equal(pool.size,1);
const sizes=spawn('worker.js','boss-sizes'),newSizes=spawn('worker.js','boss-sizes');
assert.equal(sizes.stopped,1);
assert.equal(newSizes.stopped,0);
const tastes=[spawn('evtworker.js','taste680',true),spawn('candy-worker.js','taste680',true)];
assert.equal(pool.size,4);
assert.ok(tastes.every(w=>w.stopped===0));
const before=roots();
const find=ctx.pendingFind();
ctx.fire('pagehide',{persisted:true});
assert.equal(find.stopped,1);
assert.equal(ctx.hasFind(),false,'suspended search must not retain a dead worker and suppress the next query');
assert.ok(tastes.every(w=>w.stopped===1));
assert.equal(replacement.stopped,1);
assert.equal(newSizes.stopped,1);
assert.equal(pool.size,0);
assert.equal(roots(),1);
assert.equal(ctx.roots[0].type,'pageshow');
assert.throws(()=>spawn('worker.js','hidden'));
ctx.fire('pageshow',{persisted:true});
assert.equal(roots(),before);
doc.fire('probe');
assert.equal(order.length,6);
const last=spawn('worker.js','tower');
ctx.fire('pagehide');
assert.equal(last.stopped,1);
assert.equal(pool.size,0);
assert.equal(roots(),0);
doc.fire('probe');
assert.equal(order.length,6);
ctx.PCP_APP.destroyApp588();
assert.equal(roots(),0);
const second=load(true),w=second.spawnWorker588('worker.js','manual');
second.prime();
const snap=owner=>({owner,mons:[],_sig:'fixed',_calcSig:'fixed'});
second.PCP_APP.setSnap(snap('old'));
assert.equal(w.stopped,0);
let syncedOwner;
second.PCP.trainingSnapshot874=s=>{syncedOwner=s.owner};
const sentinel=new Error('reached shiny context');
second.PCC.shinyCtx=()=>{throw sentinel};
assert.throws(()=>second.PCP_APP.setSnap(snap('new')),e=>e===sentinel);
assert.equal(syncedOwner,'new');
assert.equal(w.stopped,1);
assert.equal(second.pcpWorkerPool588.size,0);
const manual=second.spawnWorker588('worker.js','manual');
second.PCP_APP.destroyApp588();
assert.equal(manual.stopped,1);
assert.equal(second.roots.length+second.document.roots.length,0);
const original=load();
original.fire('pagehide');
assert.equal(original.roots.length+original.document.roots.length,0);
console.log('PASS VX588 replacement, parallel workers, account switch, BFCache restore, pagehide and explicit destroy: 0 roots, 0 workers');
