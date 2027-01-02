'use strict';
// No browser profile, account, remote service or actual game writes.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),test=require('node:test');
const game=fs.readFileSync('chrome/game.js','utf8');
const part=(a,b)=>{const i=game.indexOf(a),j=game.indexOf(b,i+1);assert(i>=0&&j>i,a);return game.slice(i,j)};
global.self=global;
require('../chrome/core.js');require('../chrome/reminders.js');
const save=(id,readAt=1000000)=>({...PCP.slim({trainer:{id,since:3},mons:[{uid:1,id:25,level:10}],team:[1],items:{candy:5},under:{slots:[]}}),readAt});
test('cloud account dialogs stay open even without warning or save list',async()=>{
  for(const kind of ['cl-modal','cl-wiped','wipe-modal','tab-modal','merge-dlg','regular','opt-modal','na-modal','tk-modal','manual']){
    let clicks=0,open=true;
    const root={classList:{contains:()=>open},querySelector(s){
      if(s==='.modal')return modal;
      return s.split(',').some(k=>k==='.'+kind||k==='.tab-modal:not(.merge-dlg)'&&kind==='tab-modal')?modal:null;
    }};
    const modal={classList:{contains:s=>s===kind},querySelector:()=>({click(){clicks++;open=false}})};
    const qs=s=>s==='#modal-root.open'&&open?root:null;
    const ctx=vm.createContext({el588:()=>root,qs588:qs,document:{querySelector:qs},rawSleep:async()=>{},manualBackupAt:kind==='manual'?Date.now()+1000:0});
    vm.runInContext(part('function conflict103(){','const INST=')+part('async function dismissBlockingOverlays(','\n}')+'\n}',ctx);
    const stop=['cl-modal','cl-wiped','wipe-modal','tab-modal'].includes(kind);
    assert.equal(ctx.conflict103(),stop,kind);
    const blocked=kind!=='regular';
    assert.equal((await ctx.dismissBlockingOverlays(()=>true)).blocked,blocked,kind);
    assert.equal(clicks,blocked?0:1,kind);
  }
});
test('a cross-device warning cancels automatic continuation after an update',()=>{
  let clicks=0,taken=true,until=1200;
  const go={textContent:'继续游戏',getClientRects:()=>[1],click(){clicks++}};
  const ctx=vm.createContext({paused:false,dead:()=>false,tabOwner:{tick:()=>true},AUTO:{},rawSave:()=>true,
    sessionStorage:{getItem:k=>k==='pcp.continueUntil'?until:null,removeItem:()=>{until=0}},
    document:{querySelectorAll:()=>[],querySelector:s=>s.includes('.ti-taken')?taken?{}:null:s.includes('.ti-go')?go:null},
    getComputedStyle:()=>({visibility:'visible'}),swallow588(_,e){throw e}});
  vm.runInContext(part('function checkGameUpdate(now){','\n}')+'\n}',ctx);
  ctx.checkGameUpdate(1);taken=false;ctx.checkGameUpdate(2);
  assert.equal(clicks,0);
  until=1200;ctx.checkGameUpdate(3);ctx.checkGameUpdate(4);
  assert.equal(clicks,1);
});
test('two-step conflict does not resume between dialogs',()=>{
  let modal=true;const tasks=[],read=[];
  const ctx=vm.createContext({paused:false,dead:()=>false,tabOwner:{tick:()=>true},document:{},navigator:{onLine:true},
    conflict103:()=>modal,conflictMsg103:'wait',boundary200(){},syncWatch(){},
    rawTimer588(fn){tasks.push(fn)},readPanel655:why=>read.push(why)});
  vm.runInContext(part('let dialog,slot,blocked=false','  const dialogs=observe588'),ctx);
  const show=value=>{modal=value;ctx.dialogChanged()};
  show(true);show(false);show(true);tasks.splice(0).forEach(f=>f());
  assert.deepEqual(read,[]);
  show(false);tasks.splice(0).forEach(f=>f());
  assert.deepEqual(read,['conflict-end']);
});
function adapter(){
  const values={},writes=[],reads=[],pending=[];
  const ctx=vm.createContext({PCR,PCP,window:{__pcpOnCh(){}},onVis(){},onWin(){},swallow588(tag,e){throw e},
    pureAFK:false,paused:false,dead:()=>false,document:{hidden:false},tabOwner:{blocked:false,tick(){return !this.blocked}},
    conflict103:()=>false,saveSnapshot:save(1),saveApplied:2,saveSequence:2,saveRaw:'x',rawSave:()=>ctx.saveRaw,
    saveReason:'test',saveSig:'s',saveCalcSig:'c',program8:()=>null,panelActive:false,
    deepIdleActive583:false,economy110:false,pauseReady889:true,feedBusy576:false,
    stGet:async key=>{reads.push(key);if(ctx.hold)await new Promise(resolve=>pending.push(resolve));return structuredClone(values)},
    stSet:o=>{writes.push(...Object.keys(o));Object.assign(values,structuredClone(o))}});
  vm.runInContext(part('const logTimes110=', 'readPanel655=read;'),ctx);
  const settle=async()=>{ctx.hold=false;for(const release of pending.splice(0))release();await new Promise(resolve=>setImmediate(resolve))};
  return {ctx,values,writes,reads,settle};
}
const blocked={paused:c=>c.paused=true,hidden:c=>c.document.hidden=true,dead:c=>c.dead=()=>true,
  lease:c=>c.tabOwner.blocked=true,dialog:c=>c.conflict103=()=>true,newer:c=>c.saveSequence++};
for(const [name,apply] of Object.entries(blocked)){
  test(name+' stops both the forced snapshot and delayed history writes',async()=>{
    const a=adapter();
    apply(a.ctx);a.ctx.publishSnapshot(true);await a.settle();assert.deepEqual(a.writes,[]);
    const b=adapter();
    b.ctx.hold=true;b.ctx.publishSnapshot(true);assert.deepEqual(b.writes,['pcpSnap']);
    apply(b.ctx);await b.settle();assert.deepEqual(b.writes,['pcpSnap']);
  });
}
test('history belongs to one trainer, throttles per owner and protects late replies',async()=>{
  const {ctx:c,values:v,writes,reads,settle}=adapter();
  const advance=async s=>{c.saveSig+='x';c.saveSequence++;c.saveApplied=c.saveSequence;c.saveSnapshot=s;c.publishSnapshot(true);await settle()};
  const keys=['pcpXpLog','pcpGainLog'];
  c.hold=true;c.publishSnapshot(true);c.saveSnapshot=save(2);await settle();
  assert.deepEqual(writes,['pcpSnap']);
  const legacy={v:1,s:[{t:7}]};
  for(const k of keys)v[k]=legacy;
  await advance(save(2));
  const n=reads.length;
  await advance(save(2,1000010));
  assert.equal(reads.length,n,'same-trainer cooldown does not read storage');
  for(const k of keys){
    assert.equal(v[k].owner,PCP.ugOwner(save(2)));assert.equal(v[k].s.length,1);
    assert.deepEqual(v[k+'Legacy'],legacy);
  }
  await advance(save(3,1000020));
  for(const k of keys){assert.equal(v[k].owner,PCP.ugOwner(save(3)));assert.equal(v[k].s.length,1)}
  await advance(save(2,1400000));
  for(const k of keys){assert.equal(v[k].owner,PCP.ugOwner(save(2)));assert.deepEqual(v[k].s.map(r=>r.t),[1000000,1400000])}
});
