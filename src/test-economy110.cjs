// Offline fixtures. Optional 2nd argument is the extracted 1.2.1 extension.
'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),vm=require('node:vm');
const dir=path.resolve(process.argv[2]||__dirname),base=process.argv[3]&&path.resolve(process.argv[3]);
const read=(d,f)=>fs.readFileSync(path.join(d,f+'.js'),'utf8');
const cut=(s,a,b)=>{const i=s.indexOf(a),j=s.indexOf(b,i);assert(i>=0&&j>i,a);return s.slice(i,j)};
const game=read(dir,'game'),now=Date.parse('2026-12-15T14:00:00Z');
function toggle(active,rotation){
 const messages=[],store=new Map(),w={__pcpAutoResetState:()=>({on:active}),__pcpScheduled110:()=>rotation,
  __pcpPauseARForWildLock(){throw Error('reset cancelled')},dispatchEvent:e=>messages.push(e.type)};
 const c={window:w,paused:false,pureAFK:false,fr:null,sampleNight(){},offerSave(){},afkBtn:{firstChild:{},setAttribute(){}},
   document:{documentElement:{classList:{toggle(){}}}},sessionStorage:{getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)},
   CustomEvent:class{constructor(type){this.type=type}},stopScheduler(){},obsEach(){},invalidateSave(){},saveObject:null,saveSnapshot:null};
 vm.runInNewContext(cut(game,'let economy110=false;','window.__pcpPaused=')+cut(game,'function paintAFK(){',"afkBtn.addEventListener('click'"),c);
 c.setAFK(true);
 assert.equal(w.__pcpEconomy110(),active||rotation);
 assert.equal(c.pureAFK,!active&&!rotation);
 if(active||rotation){
   assert.equal(store.get('pcp.afk'),'active');assert.equal(c.afkBtn.firstChild.nodeValue,'省电挂机');
   c.setAFK(false);assert(!w.__pcpEconomy110());assert.deepEqual(messages,['pcp-economy110','pcp-economy110']);
 }
}
toggle(true,false);toggle(false,true);toggle(false,false);
const touch={pilot7:{slots164:null},pilotLive7:()=>true,pilotUntil7:0,pilotNote7(){}};
vm.runInNewContext(cut(game,'function pilotHuman7(', "onWin('pointerdown',pilotHuman7"),touch);
touch.pilotHuman7({isTrusted:true,target:{closest:k=>k==='[data-pcp=afk]'}});
assert.equal(touch.pilotUntil7,0);
touch.pilotHuman7({isTrusted:true,target:{closest:()=>false}});
assert(touch.pilotUntil7>Date.now()+88000);
async function logTest(d){
 const src=read(d,'game'),store={},hits={},w={__pcpOnCh:f=>w.cb=f},writes=[];
 const stGet=async k=>{hits[k]=(hits[k]||0)+1;return structuredClone(store)};
 const stSet=o=>{for(const [k,v] of Object.entries(o)){
  writes.push([k,v.s.at(-1).t]);store[k]=v;w.cb?.({[k]:{newValue:v}},'local');
 }};
 const PCR={gainPush(l,s){l??={s:[]};if(s.readAt-l.s.at(-1)?.t<240000)return null;l.s.push({t:s.readAt});return l}};
 const code=cut(src,src.includes('const logTimes110')?'const logTimes110':'function logXp(s)','// 0.2.9.3 省电：存档');
 const run=Function('window','stGet','stSet','PCR',code+';return s=>{logXp(s);logGain(s)}')(w,stGet,stSet,PCR);
 for(let i=0;i<9600;i++){run({readAt:now+i*3000,mons:[]});await Promise.resolve()}
 assert.equal(writes.length,240);
 const reads=Object.values(hits).reduce((n,x)=>n+x,0);
 delete store.pcpXpLog;w.cb?.({pcpXpLog:{}},'local');
 run({readAt:now+28799000,mons:[]});await Promise.resolve();assert.equal(writes.length,241);
 return {reads,writes};
}
function ranks(d){
 const ctx={console};ctx.self=ctx;vm.runInNewContext(read(d,'core'),ctx);
 const P=ctx.PCP;
 const [W,L,wx,rt]=['wild','live','wx','route'].map(k=>require(path.join(dir,'data',k+'.json')));
 const pool=P.wildPoolOf;let calls=0;P.wildPoolOf=(...a)=>{calls++;return pool(...a)};
 const output=[];
 for(let j=0;j<80;j++){
   const t=now+j*30000,s={seed:{id:1,since:99},readAt:t,story:{chapter:73,unlocked:101},wildGifts:{},mega:{g:{},s:{}},stonePace108:{maps:{52:{at:t,n:10,ms:5000+j}}}};
   const r=P.stoneRanks105(s,W,L,wx,rt,t);
   output.push(JSON.stringify([[...r],r.combos,r.joint]));
 }
 return {calls,output};
}
async function snapshots(d,quiet){
 const ctx={console,Date:{},self:null,fetch:async url=>({json:async()=>require(path.join(dir,url))})};
 ctx.Date=class extends Date{static now(){return now}};ctx.self=ctx;
 for(const f of ['core','calc','save-worker'])vm.runInNewContext(read(d,f),ctx);
 let reply,plans=0;const cache=ctx.PCC.smartCandyCache;
 ctx.PCC.smartCandyCache=()=>{const fn=cache();return (...a)=>{plans++;return fn(...a)}};
 ctx.postMessage=x=>{reply=x};const run=ctx.__pcpCreateSaveProcessor(ctx);
 const raw={trainer:{id:42,since:123},adv:{chapter:0,unlocked:101,node:0,nodes:[{type:'wild',name:'Route 1'}]},team:[1,2,3,4,5,6],
   travel:{to:['kanto']},mons:Array.from({length:721},(_,i)=>({id:i+1,uid:i+1,level:50,xp:0,rank:1,ban:['tackle'],shiny:i%2===0})),dex:{},stats:{},mega:{},under:{slots:[]},elite:{}};
 const out=[];
 for(let i=0;i<60;i++){
  raw.stats.battles=i;raw.wildN=200+i;raw.mons[0].xp=i+.5;
  if(i===20)raw.mons[2].level++;if(i===35)raw.trainer.id++;if(i===40)raw.mega.g={charizardite:1};
  await run({data:{type:'save',id:i+1,active:true,quiet110:quiet,raw:JSON.stringify(raw)}});
  assert.equal(reply.type,'result',reply.message);assert(reply.wild&&reply.wild.n0===raw.wildN);
  out.push(JSON.stringify([reply.signature,reply.calcSignature,reply.snapshot,reply.wild,reply.save]));
 }
 return {plans,out};
}
(async()=>{
 const l=await logTest(dir),r=ranks(dir),a=await snapshots(dir,true),normal=await snapshots(dir,false);
 assert.equal(a.plans,0);assert.equal(normal.plans,60);assert.deepEqual(normal.out,a.out);
 assert(l.reads<=242);assert(r.calls>0);
 if(base){
   const old=await logTest(base),before=ranks(base),b=await snapshots(base,false);
   assert.deepEqual(l.writes,old.writes);assert.equal(r.output.length,before.output.length);
   r.output.forEach((x,i)=>assert(x===before.output[i],'route mismatch '+i));
   a.out.forEach((x,i)=>assert(x===b.out[i],'save mismatch '+i));
   assert(r.calls<before.calls*.1);
   console.log('baseline',old.reads,before.calls,b.plans);
 }
 console.log('PASS 8h history reads, 80 rankings pool calls, 60 optional candy recalculations',l.reads,r.calls,a.plans);
})().catch(e=>{console.error(e);process.exitCode=1});
