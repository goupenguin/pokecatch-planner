'use strict';
// node tests/chapter493.test.cjs [4.0.69 checkout]
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {makeStorage,createEnv,makeSnap,DAY,TYPE}=require('./candy493.fixture.cjs');
let root=process.argv[2]||'.';
const readSource=name=>fs.readFileSync(path.join(root,name),'utf8');
function runRealCandyWorker(experiment) {
  const ctx = vm.createContext(vm.constants.DONT_CONTEXTIFY);
  Object.assign(ctx, {
    self: ctx,
    onmessage: null,
    postMessage() {},
    CustomEvent: class CustomEvent {},
    structuredClone,
    performance,
    console,
    importScripts: (...files) => {
      for (const f of files) {
        vm.runInContext(readSource('chrome/' + f), ctx, { filename: f });
      }
    }
  });
  vm.runInContext(readSource('chrome/candy-worker.js'), ctx, { filename: 'candy-worker.js' });
  vm.runInContext(`
    var __sandboxCalls = 0;
    const __origSandbox = giantEngine.Game.sandbox;
    giantEngine.Game.sandbox = function (...args) {
      __sandboxCalls++;
      return __origSandbox.apply(this, args);
    };
  `, ctx);
  const result = ctx.replayTeam(experiment);
  return { ctx, result, sandboxCalls: ctx.__sandboxCalls };
}
const plain = obj => JSON.parse(JSON.stringify(obj));
async function check(patched){
  root=patched?'.':process.argv[2];
  const storage=makeStorage(), F=createEnv(storage,{Date,setTimeout,clearTimeout,now:Date.now}).PCF;
  const a=makeSnap(), b=structuredClone(a);
  b.story.chapter=84;
  const slot=(s,type=TYPE)=>F.replay404(s,s.mons.slice(0,6),DAY,type,32,storage);
  const exp=(s,n,prefix,type=TYPE)=>F.experiment414(s,s.mons.slice(0,6),DAY,type,n,prefix);
  const run=(s,n,prefix)=>runRealCandyWorker(exp(s,n,prefix));
  const first=run(a,12), cp=slot(a);
  assert.equal(first.sandboxCalls,12);
  assert.ok(cp.record(first.result));
  const load=async s=>{
    const c=slot(s);
    assert.equal(c.load(await storage.get(c.name)),12);
    return c.prefix;
  };
  const same=run(a,32,await load(a)), cross=run(b,32,await load(b));
  assert.equal(same.sandboxCalls,20);
  assert.equal(cross.sandboxCalls,patched?20:32);
  const clean=run(b,32);
  assert.equal(clean.sandboxCalls,32);
  assert.deepEqual(plain(cross.result),plain(clean.result));
  const content=({source450,...rest})=>plain(rest);
  assert.deepEqual(content(same.result),content(clean.result));
  assert.ok(F.settle314(b.mons.slice(0,6),clean.result,32));
  console.log({patched,first:first.sandboxCalls,same:same.sandboxCalls,cross:cross.sandboxCalls,full:clean.sandboxCalls,sum:clean.result.sum,doubles:clean.result.doubles});
  if(patched){
    const warm=first.ctx.replayTeam(exp(b,32,cp.prefix));
    assert.deepEqual(plain(warm),plain(clean.result));
    assert.equal(first.ctx.__sandboxCalls,32);
    // VX635 always forecasts with automatic replacement. Turning off the
    // in-game option changes the warning but must not discard the 12 trials.
    const off={...b,autoSwitch:false};
    assert.equal(slot(off).name,cp.name);
    assert.equal(exp(off,32).autoSwitch,true);
    const forecast=run(off,32,await load(off));
    assert.equal(forecast.sandboxCalls,20);
    assert.deepEqual(plain(forecast.result),plain(clean.result));
    assert.equal(off.autoSwitch,false);
    const changes={
      account:s=>s.seed.id++,since:s=>s.seed.since++,stat:s=>s.mons[0].taste.up.atk--,
      skill:s=>s.mons[0].b.push(1),order:s=>s.mons.unshift(s.mons.splice(1,1)[0]),
      member:s=>s.mons[0]=s.mons[6],rank:s=>s.mons[0].r--,level:s=>s.mons[0].l--,
      shiny:s=>s.mons[0].s=0,unlock:s=>s.story.unlocked--,badge:s=>s.story.badges.pop(),
      type:()=>{}
    };
    for(const [key,change] of Object.entries(changes)){
      const s=structuredClone(b),type=key==='type'?'fire':TYPE;
      change(s);
      const c=slot(s,type);
      assert.ok(c && c.name!==cp.name,key);
      assert.equal(c.load(await storage.get(cp.name)),0,key);
      const input=exp(s,12,cp.prefix,type);
      assert.notEqual(first.ctx.source450(input,first.ctx.batchKey415(input)),cp.prefix.source450,key);
      const before=first.ctx.__sandboxCalls;
      first.ctx.replayTeam(input);
      assert.equal(first.ctx.__sandboxCalls-before,12,key);
    }
    for(const chapter of [0,30,65,101]){
      const other=structuredClone(b);
      other.story.chapter=chapter;
      const full=run(other,32);
      assert.deepEqual(plain(full.result),plain(clean.result));
    }
    console.log('invalidated',Object.keys(changes).length);
    if(oldPrefix){
    const legacy=run(b,32,oldPrefix);
    assert.equal(legacy.sandboxCalls,32);
    assert.deepEqual(plain(legacy.result),plain(clean.result));
    }
  }
  return {prefix:cp.prefix,full:content(clean.result)};
}

let oldPrefix;
(async()=>{
  const before=process.argv[2]&&await check(false);
  oldPrefix=before?.prefix;
  const fresh=await check(true);
  if(before)assert.deepEqual(fresh.full,before.full);
  console.log('PASS same and changed return chapter, all 32 receipts, invalidation and legacy key');
})().catch(e=>{console.error(e);process.exitCode=1});
