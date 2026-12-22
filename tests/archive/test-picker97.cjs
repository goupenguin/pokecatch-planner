const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const source=name=>fs.readFileSync(__dirname+'/'+name+'.js','utf8');
const game=source('game'),bg=source('bg');
const f={k:'boss',key:'boss|73821',bid:73821,mega:true};
const jobs=[],timers=new Set(),team=[1,2,3,4,5,6];
const ctx={local36:null,ASKED:{},PREF:{mark:true},cur:{f},PKEL:{},visible:()=>true,paused:false,pureAFK:false,
  PCP:{ugOwner:()=>1},SNAP:{mons:team.map(u=>({u}))},legend91:new Set(),byTag:()=>null,
  ensure:async()=>{},kick(){},B:{runtime:{sendMessage:(m,done)=>jobs.push({m,done})}},
  setTimeout:(fn,ms)=>{const t={fn,ms};timers.add(t);return t},clearTimeout:t=>timers.delete(t)};
vm.createContext(ctx);
vm.runInContext(game.slice(game.indexOf('  function forget97'),game.indexOf('  // 有宝可梦在培育屋'))+
 game.slice(game.indexOf('  function recOf('),game.indexOf('    const roster=f.roster'))+'}',ctx);
const fire=limit=>{const t=[...timers].sort((a,b)=>a.ms-b.ms).find(x=>x.ms>=limit);assert(t);timers.delete(t);t.fn()};
(async()=>{
 ctx.askPlan(f);ctx.askPlan(f);assert.equal(jobs.length,1);
 fire(28000);assert.equal(ctx.ASKED[f.key].error,'配队超时');
 ctx.forget97(f.key);ctx.askPlan(f);
 await jobs[0].done({ok:1});assert(!ctx.ASKED[f.key].done);
 await jobs[1].done({ok:1});fire(0);
 assert.equal(jobs.length,3);assert(jobs[2].m.available88);assert.equal(jobs[2].m.deadline,jobs[1].m.deadline);
 await jobs[2].done({ok:1,team,owner:1,win:.8});assert.deepEqual(ctx.recOf(f).team,team);
 ctx.forget97(f.key);ctx.askPlan(f);await jobs[3].done({err:'roster'});
 assert.match(ctx.ASKED[f.key].error,/不足/);assert.equal(timers.size,0);
 const q={BG_READY:Promise.resolve(),BG_COMPUTE_TAIL:Promise.resolve(),BG_PAUSED:false,BG_REV:0,simRequests:new Set(),BG_WORKERS:new Set(),setTimeout,clearTimeout};
 vm.createContext(q);vm.runInContext(bg.slice(bg.indexOf('async function queueBackgroundCompute'),bg.indexOf('B.runtime.onMessage.addListener',bg.indexOf('async function queueBackgroundCompute'))),q);
 const run=q.queueBackgroundCompute;
 const a=run(()=>new Promise(()=>{}),{},Date.now()+30);
 const b=run(()=>42,{},Date.now()+400);
 assert.equal((await a).err,'timeout');assert.equal(await b,42);assert.equal(q.simRequests.size,0);
 assert(!game.includes('if(c.pcpSnap)for(const k of Object.keys(ASKED))'));
 console.log('PASS picker timeout, late reply, available roster, duplicate requests and queue recovery');
})().catch(e=>{console.error(e);process.exitCode=1});
