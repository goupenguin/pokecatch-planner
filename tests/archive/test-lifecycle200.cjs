'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const game=fs.readFileSync(process.argv[2]||__dirname+'/game.js','utf8');
function section(a,b){const i=game.indexOf(a),j=game.indexOf(b,i);assert(i>=0&&j>i,a);return game.slice(i,j)}
let now=100,id=0,posts=[],stops=0,clock=new Map(),events=new Map(),workers=[];
const win={setTimeout(f,ms){clock.set(++id,f);return id},clearTimeout:k=>clock.delete(k),
 setInterval:f=>++id,clearInterval(){},dispatchEvent(e){for(const f of events.get(e.type)||[])f(e)},
 addEventListener(k,f){if(!events.has(k))events.set(k,[]);events.get(k).push(f)}};
const emit=(type,detail)=>win.dispatchEvent({type,detail}),drain=()=>new Promise(r=>setImmediate(r));
let raw='',pulses=0;
const ctx={queueMicrotask,localStorage:{getItem:()=>raw},syncWatch(){},watchPeriod:1000,smooth74:{tick(){}},afkCheck:200,
 backupTick(){},tickPilot:()=>pulses++,mapActions:null,saveHour:0,saveBuffUntil:Infinity,Date:class extends Date{constructor(){super(now)}static now(){return now}},window:win,document:{...win,querySelector:()=>null,hidden:false},paused:false,pureAFK:false,
 economy110:false,panelActive:false,nightStats:null,navigator:{onLine:true,userAgent:''},dead:()=>false,
 tabOwner:{tick:()=>true},onWin:win.addEventListener,onVis:f=>win.addEventListener('visibilitychange',f),conflict103:()=>false,program8:()=>null,
 CustomEvent:class{constructor(type){this.type=type}},PCP:{ugOwner:s=>s.seed.id},
 createPCPWorker:async()=>{const w={postMessage:m=>posts.push(m),terminate(){stops++}};workers.push(w);return w}};
vm.runInNewContext(section('const AUTO={who:', 'let tickClockAFK')+section('const timers=new Map()', 'function setPaused(')+
 section('const schedule=(hud','const requestAnimationFrame=')+section('let saveWorker=null','const parsedSave=')+
 section('let deferredWatch200=',"window.addEventListener('pcp-afk',syncWatch)")+section('function boundary200(', "window.addEventListener('pcp-pause',syncWatch)")+
 ';this.ctrl=control20;this.busy=()=>saveBusy;this.view=snapshot20;',ctx);
const read=raw=>ctx.offerSave('auto',false,raw);
const complete=(worker,job,id)=>worker.onmessage({data:{type:'result',id:job.id,save:{},snapshot:{seed:{id},mons:[]}}});
(async()=>{
 const c=ctx.ctrl;
 for(let i=0;i<100;i++){
  assert(read('A'+i));await drain();
  const old=workers.at(-1),prev=posts.at(-1);
  assert(ctx.busy());read('pending'+i);
  const lease=c.take('reset',5000);assert(lease);
  const wait=c.wait(100);let interrupted=0;c.deadline(29000,()=>interrupted++);
  ctx.paused=true;ctx.invalidateSave();emit('pcp-pause',true);
  assert.equal(await wait,false);assert.equal(interrupted,1);assert(!c.valid(lease));
  assert(!ctx.busy());assert.equal(clock.size,0);
  ctx.paused=false;assert(read('B'+i));await drain();complete(old,prev,1);
  assert(ctx.busy());assert.equal(ctx.view(),null);complete(workers.at(-1),posts.at(-1),2);
  assert.equal(ctx.view().seed.id,2);assert.equal(clock.size,0);
 }
 assert.equal(stops,100);
 for(const evt of ['offline','pagehide','visibilitychange','pcp-afk']){
  const a=c.take('set-team',3000);assert(a);ctx.document.hidden=true;emit(evt,true);ctx.document.hidden=false;
  const b=c.take('set-team',3000);assert(b);assert(!c.valid(a));assert(!c.free('set-team',a));assert(c.valid(b));c.free('set-team',b);
 }
 const a=c.take('hunt',3000);read('switched');await drain();complete(workers.at(-1),posts.at(-1),10);
 assert(!c.valid(a));assert.equal(c.history().length,0);assert.equal(c.state().waiting,0);
 ctx.economy110=true;read('quiet');await drain();assert(posts.at(-1).quiet110);
 ctx.panelActive=true;assert(ctx.offerSave('panel',false,'quiet'));complete(workers.at(-1),posts.at(-1),10);
 assert(!posts.at(-1).quiet110);complete(workers.at(-1),posts.at(-1),10);
 for(let i=0;i<100;i++){
  raw='live'+i;ctx.watchTick();ctx.watchTick();assert.equal(pulses,i);
  complete(workers.at(-1),posts.at(-1),10);await drain();assert.equal(pulses,i+1);
 }
 raw='';ctx.watchTick();assert.equal(ctx.view(),null);assert.equal(pulses,100);
 console.log('PASS quiet -> full, continuous saves coalesced, missing save');
 console.log('PASS 100 pause/resume cycles, no leaked timers, old replies, tab/connection changes and trainer switch');
})().catch(e=>{console.error(e);process.exitCode=1});
