// W7's section reader moved from game.js to save-worker.js in Wave 5.
// Exercise the current path while retaining the old no-reparse requirement.
const fs=require('fs'),vm=require('vm'),assert=require('assert'),path=require('path');
const dir=__dirname, game=fs.readFileSync(path.join(dir,'game.js'),'utf8');
const fixture=JSON.parse(fs.readFileSync(path.join(dir,'..','save','save-real.json'),'utf8'));
let raw=JSON.stringify(fixture), fullParses=0, result;
const worker={console,Date,Intl,Math,Map,Set,Array,Object,String,Number,Promise,
  JSON:{parse(s,...rest){fullParses++;return JSON.parse(s,...rest)},stringify:JSON.stringify},
  fetch:async url=>({ok:true,json:async()=>JSON.parse(fs.readFileSync(path.join(dir,'data',path.basename(url)),'utf8'))}),importScripts:()=>{},postMessage:m=>{result=m}};
worker.self=worker;worker.globalThis=worker;vm.createContext(worker);
vm.runInContext(fs.readFileSync(path.join(dir,'core.js'),'utf8'),worker);vm.runInContext(fs.readFileSync(path.join(dir,'calc.js'),'utf8'),worker);
vm.runInContext(fs.readFileSync(path.join(dir,'save-worker.js'),'utf8'),worker);

let instance,posts=0;
class FakeWorker {
  constructor(){instance=this}
  postMessage(job){posts++;this.pending=worker.onmessage({data:job})}
  async finish(){await this.pending;this.onmessage({data:result})}
  terminate(){}
}
const ctx={console,onWin:()=>{},program8:()=>null,nightStats:null,createPCPWorker:()=>({then(f){f(new FakeWorker());return {catch(){}}}}),Worker:FakeWorker,navigator:{userAgent:'test'},localStorage:{getItem:()=>raw},
  setTimeout,clearTimeout,document:{addEventListener(){},querySelector:()=>null,hidden:false},pureAFK:false,economy110:false,paused:false,panelActive:false,window:{dispatchEvent(){}},CustomEvent:class{},
  browser:{runtime:{getURL:x=>x},storage:{local:{set(){}}}}};
ctx.globalThis=ctx;vm.createContext(ctx);
const start=game.indexOf('let saveWorker=null'),end=game.indexOf('window.__pcpFastSave=fastSave;',start);
assert(start>=0&&end>start,'save handoff implementation was not found');
vm.runInContext(game.slice(start,end)+'this.offerSave=offerSave;this.fastSave=fastSave;',ctx);
const plain=x=>JSON.parse(JSON.stringify(x));

(async()=>{
  assert(ctx.offerSave('test',false));await instance.finish();
  const initial=ctx.fastSave(['adv','mega','stats']);
  for(const k of ['adv','mega','stats'])assert.deepStrictEqual(plain(initial[k]),fixture[k]);
  const initialParses=fullParses,initialPosts=posts;
  for(let i=0;i<20000;i++)assert.equal(ctx.offerSave('test',false),false);
  assert.equal(posts,initialPosts,'unchanged raw must not be sent to the worker');
  assert.equal(fullParses,initialParses,'unchanged raw must not be parsed again');

  const prefix=raw.lastIndexOf('"updatedAt":');assert(prefix>=0);
  for(let i=0;i<100;i++){
    const v=raw.slice(0,prefix)+raw.slice(prefix).replace(/^("updatedAt":)\d+/,`$1${1000000000000+i}`);
    const prior=raw;raw=v;assert(ctx.offerSave('test',false));await instance.finish();raw=prior;
    for(const k of ['adv','mega'])assert.deepStrictEqual(plain(ctx.fastSave([k])[k]),fixture[k]);
  }
  const unrelatedParses=fullParses-initialParses;
  const updated=structuredClone(fixture);updated.adv.node=(+updated.adv.node||0)+1;raw=JSON.stringify(updated);
  assert(ctx.offerSave('test',false));await instance.finish();
  assert.equal(ctx.fastSave(['adv']).adv.node,updated.adv.node,'changed section must update');
  updated.extra={adv:{bogus:true}};raw=JSON.stringify(updated);
  assert(ctx.offerSave('test',false));await instance.finish();
  assert.equal(ctx.fastSave(['adv']).adv.node,updated.adv.node,'nested key cannot shadow root');
  const missing={extra:{adv:{chapter:88,node:3}},note:'escaped "adv":{}'};raw=JSON.stringify(missing);
  assert(ctx.offerSave('test',false));await instance.finish();
  assert.equal(ctx.fastSave(['adv']).adv,undefined,'nested and escaped keys cannot impersonate root');

  const check=require('child_process').spawnSync(process.execPath,[path.join(dir,'test-farm-worker.cjs')],{encoding:'utf8'});
  assert.equal(check.status,0,check.stderr||check.stdout);
  const calc=fs.readFileSync(path.join(dir,'calc.js'),'utf8');
  const a=calc.indexOf('function plan(b,start,n,seed)'),b=calc.indexOf('function planFastInit',a);
  const planCtx={C:{compat:1},planCompat:(_b,_s,n)=>({runs:Array.from({length:n},(_,i)=>i)})};vm.createContext(planCtx);
  vm.runInContext('const plans=new Map();'+calc.slice(a,b)+';this.plan=plan;this.plans=plans;',planCtx);
  for(let i=0;i<10000;i++)planCtx.plan('zone'+i%5,0,1+i%180,1);
  // The production bound deliberately changed from 2 to 8 in Wave 4.
  assert(planCtx.plans.size<=8);for(const all of planCtx.plans.values())assert(!all.sliceN||all.sliceN.size<=8);
  assert.equal(unrelatedParses,0,`unrelated field changes must not reparse the save or its unchanged sections (observed ${unrelatedParses} full parses)`);
  console.log('W7 performance: unchanged and unrelated changes avoid parses; changed and missing sections correct; caches bounded');
})().catch(e=>{console.error(e.stack||e);process.exitCode=1});
