'use strict';
// No device save. Use the actual panel ranking entry, then the real isolated worker.
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict'),test=require('node:test');
const read=f=>fs.readFileSync(path.resolve(__dirname,'../chrome/'+f),'utf8');
const mon=(u,i=64602,l=100)=>({u,i,l,x:0,r:5,w:'box',s:true,b:[],fav:true});
const sample=()=>({
  mons:[mon('a'),mon('b',643,83),mon('c',644)],seed:{since:4,id:12},autoSwitch:true,client640:true,travelTo:['kanto'],
  wildN:33,items:{'poke-ball':12,'ultra-ball':3},story:{unlocked:98,badges:[],paid:[]},giantContext:{gifts:{},stones:{}},
  buffs:{},roam:{at:{},caught:[]},dexCaught:[1,25,643],dexShiny:[643],buddy:'b'
});
function panel(){
  const app=read('app.js'),workers=[],db=new Map(),timers=new Set();
  const source=app.slice(app.indexOf('let giantUntil='),app.indexOf('pcpAppBus588.on',app.indexOf('function currentGiantRank(')));
  const c=vm.createContext(vm.constants.DONT_CONTEXTIFY);
  Object.assign(c,{window:c,SNAP:sample(),TAB:'giant',document:{hidden:false,querySelector(){return null}},
    PCP:{berryVisible510:(s,b)=>!b.off},localStorage:{getItem:k=>db.get(k)??null,setItem:(k,v)=>db.set(k,v)},
    structuredClone,setTimeout:(f,ms)=>{const t={f,ms};timers.add(t);return t},clearTimeout:t=>timers.delete(t),
    render(){},report588(tag,e){throw e},spawnWorker588:()=>{const w={postMessage:v=>{w.input=structuredClone(v)},terminate(){w.stopped=true}};workers.push(w);return w}});
  vm.runInContext(read('giant.js'),c);
  vm.runInContext(source+'\nglobalThis.rank=(force=false)=>currentGiantRank(SNAP.mons,[],force);globalThis.job=()=>giantJob;globalThis.drop=()=>{giantJob=null}',c);
  const start=()=>{c.rank();return workers.at(-1)};
  const completed={index:1,clean:28,down:3,wins:29,seconds:127.5,name:'B'};
  function done(w,partial=false){
    const rows=[completed,{index:0},{index:2}].map(r=>({...r,...(!partial&&r.clean==null?{clean:10}:{})}));
    w.onmessage({data:{rows,adjusted:[],total:3,signature:w.input.signature,completed:partial?1:3,partial,trials:32}});
  }
  return {c,start,done,workers,db,timers};
}
test('items, paid leaders, roaming state and available boosts invalidate both live and persisted results',()=>{
  for(const change of [s=>s.items['poke-ball']++,s=>s.story.paid.push('83:demo'),s=>s.roam.caught.push(21),
    s=>s.giantContext.buddyKo++,s=>s.buffs.speed={until:Date.now()+60000},s=>s.mons[1].r--,s=>s.seed.id++]){
    for(const disk of [false,true]){
      const p=panel(),a=p.start();p.done(a);
      if(disk)p.c.drop();
      p.c.SNAP=structuredClone(p.c.SNAP);change(p.c.SNAP);
      const b=p.start();assert.notEqual(b,a,String(change)+' disk='+disk);assert.equal(p.workers.length,2);
      p.done(b);p.c.drop();p.start();assert.equal(p.workers.length,2,'persisted hit');
    }
  }
});
test('equivalent battle serials and ordinary ticks stay quiet, a new session checks the actual encounter start',()=>{
  const p=panel(),a=p.start();p.done(a);
  const s=p.c.SNAP;
  s.rst={battleKind:'wild',battleWk:33};s.wildN=34;s.money=123;s.readAt=300;s.battles=12;
  s.items={'ultra-ball':3,'poke-ball':12};s.buffs.expired={until:1};
  p.start();p.c.drop();p.start();assert.equal(p.workers.length,1);
  s.rst=null;
  for(let i=0;i<40;i++){s.wildN++;s.mons[1].x++;p.start()}
  assert.equal(p.workers.length,1,'no loop of heavy work on passive battle updates');
  assert(p.c.rank().progressChanged,'show the original sampling point');
  p.c.drop();const b=p.start();assert.notEqual(b,a);assert.equal(b.input.wildN,s.wildN);p.done(b);
  s.wildN++;p.c.drop();const third=p.start();assert.notEqual(third,b,'different start must not hit a persisted ranking');
});
test('resume retains the completed rows before the first response and ignores stale callbacks after an account change',()=>{
  const p=panel(),a=p.start();p.done(a,true);p.c.job().resume=true;
  const b=p.start();assert.notEqual(a,b);assert.equal(b.input.completedRows.length,1);
  assert.equal(p.c.job().rank?.completed,1);
  b.onmessage({data:{signature:b.input.signature,pending:true,rows:[{index:0},{index:1},{index:2}],adjusted:[]}});
  assert.equal(p.c.job().rank.completed,1);
  assert.equal(p.c.job().rank.rows[0].seconds,127.5);
  p.c.SNAP={...p.c.SNAP,seed:{since:9,id:99}};
  const fresh=p.start();assert(b.stopped);assert.notEqual(b,fresh);
  assert.equal(fresh.input.completedRows.length,0);p.done(b);assert(!p.c.job().rank?.rows);
  p.done(fresh);assert.equal(p.c.rank().completed,3);assert.equal(p.timers.size,0);
});
function engine(){
  const messages=[],ctx=vm.createContext(vm.constants.DONT_CONTEXTIFY);
  Object.assign(ctx,{self:ctx,CustomEvent,performance,structuredClone,onmessage:null,postMessage:x=>messages.push(structuredClone(x)),
    importScripts:(...files)=>files.forEach(f=>vm.runInContext(read(f),ctx,{filename:f}))});
  vm.runInContext(read('giant-worker.js')+'\nself.engine=giantEngine',ctx);
  return {ctx,messages};
}
test('real worker merges before the first pending frame and counts only completed 32-trial rows',()=>{
  const p=panel(),w=p.start(),{ctx,messages}=engine();
  const rows=[{index:2,trials:32,clean:31,down:1,wins:32,seconds:107,why:'fav'}];
  ctx.onmessage({data:{...w.input,budget:0.00001,completedRows:rows}});
  assert.equal(messages[0].completed,1);
  assert.equal(messages[0].rows.find(r=>r.index===2)?.seconds,107);
  assert(messages.at(-1).partial);assert.equal(messages.at(-1).completed,1);
});
test('the solo shiny ranking uses every eligible same-colour plate and never creates extra rows from the replay pool',()=>{
  const p=panel(),{ctx}=engine(),s=p.c.SNAP;
  s.mons=[mon('god',493),mon('water',49301),mon('other',25)];
  s.god736={bonus:.12,faces:[...s.mons.slice(0,2),{...mon('normal',49302),s:false},{...mon('away',49303),w:'under'}]};
  const input=p.start().input,state=ctx.prepare(input);
  assert.deepEqual(state.mons.map(m=>m.uid).join(','),'god,water,other');
  assert.equal(ctx.engine.Game.sandbox(state,()=>ctx.engine.Game.godFaces(state.mons[0]).length),2);
  assert.equal(ctx.engine.Game.sandbox(state,()=>ctx.engine.Game.godStat(state.mons[0])),.12);
});
