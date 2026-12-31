'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const source=fs.readFileSync('chrome/game.js','utf8');
const take=(a,b)=>{
  const start=source.indexOf(a),end=source.indexOf(b,start);
  assert(start>=0&&end>start,a);
  return source.slice(start,end);
};
const screen='#screen-underground.active',seed={id:44,since:77};
const ctx={saveSnapshot:{seed,wildN:10,rst:{}},hunt:{owner:JSON.stringify(seed)},huntBusy:false,huntCache:{},
  wildNav:false,wildPending84:false,wildLock:null,WL_MARGIN:7,document:{querySelector:s=>s===screen}};
vm.runInNewContext(take('function queuedHunt423(', 'reason169=')+take('function savedSlots440(','function readFullSaveForTeam()'),ctx);
assert(!ctx.queuedHunt423());
assert(ctx.queuedHunt423(screen));
for(const patch of [{hunt:{owner:'other'}},{huntBusy:true},{wildLock:{}},{wildNav:true},{wildPending84:true},
  {hunt:{...ctx.hunt,pending:{}}},{saveSnapshot:{seed,rst:{battleShiny:true}}},{huntCache:{hit:{rule:{},at:14,entry:{max:3}}}}]){
  const prev={...ctx};Object.assign(ctx,patch);assert(!ctx.queuedHunt423(screen));Object.assign(ctx,prev);
}
const pk=ids=>({querySelectorAll:()=>ids.map(uid=>({dataset:{uid}}))});
assert(ctx.savedSlots440(pk(['1','2','']),[1,2]));
assert(ctx.savedSlots440(pk(['1','2','3']),['1','2','3']));
for(const data of [null,{},[],[1,2],[2,1,3],[1,2,3,4],[1,2,4]])assert(!ctx.savedSlots440(pk(['1','2','3']),data));
assert(!ctx.savedSlots440(pk(['1','2']),[1,2]));
assert(!ctx.savedSlots440(pk(['','','']),[]));
const run=vm.runInNewContext('(async()=>{'+take('const settle214=target.startsWith','if(!keep){')+'await settle214()})',ctx);
(async()=>{
  let checks=0,waits=0;
  Object.assign(ctx,{target:'under:0',owner:'a',friend472:{},picker:pk(['1','','']),saveApplied:10,saveSequence:11,
    arReadSave:()=>({trainer:'a',eventTeams:{'under:0':[1]}}),owner179:s=>s?.trainer,
    dead:()=>false,conflict103:()=>false,control20:{valid:()=>true},lease20:1,PCP:{wildShinyEnemy:()=>false},
    valid:()=>{checks++;return true},sleep:async()=>{waits++}});
  const guard=take('  fillOpenPicker=async(', 'const settle214=target.startsWith');
  const makeCheck=vm.runInNewContext(take('function canBorrow472(', 'let fillOpenPicker=null')+
    '(friend472,team,keep=false)=>{'+guard.slice(guard.indexOf('const byFriend='),guard.indexOf('    try{'))+'return check}',ctx);
  ctx.check=makeCheck();
  const uid='f:demo:one',day='2026-12-25';
  const core={};core.window=core.self=core;
  vm.runInNewContext(fs.readFileSync('chrome/core.js','utf8'),core);
  ctx.PCP.lendDayState773=core.PCP.lendDayState773;
  ctx.PCP.inputHash=u=>u;ctx.PCP.ugDate=()=>day;
  const checkLoan=makeCheck({day,local:new Map()},[{u:uid,borrowed:true}]);
  const read=ctx.arReadSave;
  for(const fl of [{day,used:{[uid]:1}},{day,counts:{demo:3}},{day:'2026-12-24'}]){
    ctx.arReadSave=()=>({...read(),ugLend440:fl});
    assert.throws(checkLoan,/好友借用状态已变化/);
    ctx.check();
  }
  ctx.arReadSave=()=>({...read(),ugLend440:{day,counts:{demo:2}}});
  checkLoan();
  ctx.arReadSave=read;
  await run();assert(checks);assert.equal(waits,0);
  ctx.arReadSave=()=>({trainer:'b',eventTeams:{'under:0':[1]}});
  await assert.rejects(run(),/存档已切换/);
  ctx.arReadSave=()=>({trainer:'a',eventTeams:{'under:0':[2]}});
  ctx.sleep=async()=>{if(++waits===2)ctx.saveApplied++};
  await run();assert.equal(waits,2);
  ctx.saveSequence++;ctx.check=()=>{throw Error('stopped')};
  await assert.rejects(run(),/stopped/);
  // Without a loan the roster guard needs a fully decoded save. Its own
  // previous drop cannot cancel the next drop during the wait.
  ctx.friend472=null;
  Object.assign(ctx.picker,{isConnected:true,classList:{contains:k=>k==='open'}});
  waits=checks=0;
  ctx.check=()=>{checks++;assert.equal(ctx.saveApplied,ctx.saveSequence)};
  ctx.waitSave479=async()=>{if(++waits===3)ctx.saveApplied=ctx.saveSequence};
  await run();assert.equal(waits,3);assert.equal(checks,1);
  ctx.saveSequence++;ctx.waitSave479=async()=>{waits++};
  await assert.rejects(run(),/同步超时/);assert.equal(checks,1);
  ctx.picker.isConnected=false;await assert.rejects(run(),/已停止自动选队/);
  console.log('PASS underground queued hunt, loan receipt, solo delay, mismatch, timeout, owner and stop');
})().catch(e=>{console.error(e);process.exitCode=1});
