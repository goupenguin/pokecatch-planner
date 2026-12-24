'use strict';
// Run from repository root with node tests/bg462.test.cjs. No worktree writes.
const assert=require('node:assert/strict'),vm=require('node:vm');
const base=require('node:child_process').execFileSync('git',['show','e4da195:chrome/bg.js'],{encoding:'utf8'});
const next=require('node:fs').readFileSync('chrome/bg.js','utf8');
new vm.Script(next);
async function run(src,mode,trials=32,step=20){
  let now=1000,listener,terminated=0;
  const display=[],events=[],timers=new Map(),worker={terminate(){terminated++},postMessage(){}};
  const snap={mons:[{u:1},{u:2}]},entry={at:100,res:{pending314:true,type:'a',eventSignature:'s',deep314:trials===32}};
  const cache={k:entry,'last|candy|a':{key:'k'}};
  const jobs=new Set();
  const ctx={entry,snap,
    Date:{now:()=>now},BG_PAUSED:false,BG_WORKERS:jobs,completed315:new Map(),
    setTimeout(fn,ms){const id={};timers.set(id,{fn,ms});events.push(['arm',ms,now]);return id},
    clearTimeout(id){timers.delete(id)},
    B:{runtime:{getURL:()=>''},storage:{local:{get(){},set(x){
      if(x.pcpCandyProgress)display.push({...x.pcpCandyProgress});
      else events.push(['plan',now,JSON.stringify(x)]);
    }},onChanged:{addListener(fn){listener=fn},removeListener(){listener=null}}}},
    P:async()=>({pcpEvtPlan:cache,pcpSnap:snap}),calcData:async()=>{},fetch:async()=>({json:()=>({})}),
    candyWorker412:()=>worker,PCP:{ugDate:()=>1,eventSignature:()=> 's',candyStamp150:()=> 'ok'},
    PCF:{shortlist314:()=>[[1],[2]],experiment414:()=>({}),
      replay404:()=>({name:'checkpoint',load:()=>mode==='resume'?4:0,record:r=>events.push(['record',r.n,now])}),
      settle314:(team,r)=>({team,n:r.n}),final314:(b,rows)=>({...b,rows,pending314:false})}
  };
  vm.runInNewContext('let active314=null;'+src.slice(src.indexOf('function verify314('),src.indexOf('async function applyDeep314('))+';verify314("k",entry,snap,1)',ctx);
  const tick=()=>new Promise(resolve=>setImmediate(resolve));
  await tick();
  const send=(n,partial=true)=>{now+=step;worker.onmessage({data:{partial,n}})};
  if(['cancel','timeout','deadline','invalid','error'].includes(mode)){
    send(4);send(8);
    if(mode==='cancel')[...jobs][0]();
    else if(mode==='invalid')listener({pcpSnap:{newValue:null}},'local');
    else if(mode==='error')worker.onerror();
    else {const ms=mode==='deadline'?180000:45000;now+=ms;[...timers.values()].find(t=>t.ms===ms).fn()}
  }else{
    for(let i=0;i<2;i++){
      await tick();
      for(let n=mode==='resume'?8:4;n<trials;n+=4)send(n);
      send(trials,false);
    }
  }
  await tick();
  assert.equal(jobs.size,0);assert.equal(timers.size,0);assert.equal(listener,null);assert.ok(terminated);
  const count=display.length;
  send(999);await tick();assert.equal(display.length,count);
  assert.equal(events.filter(e=>e[0]==='plan').length,mode==='invalid'?0:1);
  if(mode!=='invalid')assert.equal(!!cache.k.res.failed314,['cancel','timeout','deadline','error'].includes(mode));
  return {events,display};
}
(async()=>{
  for(const args of [['deep'],['light',12],['resume'],['slow',32,300],['cancel'],['timeout'],['deadline'],['error'],['invalid']]){
    const a=await run(base,...args),b=await run(next,...args);
    assert.deepEqual(b.events,a.events);
    assert.deepEqual(b.display[0],a.display[0]);
    if(args[0]!=='invalid')assert.deepEqual(b.display.at(-1),a.display.at(-1));
    if(args[0]==='slow')assert.deepEqual(b.display,a.display);
    if(['deep','light','resume'].includes(args[0]))assert.ok(b.display.length<=a.display.length*.8);
    console.log(args[0],a.display.length,'->',b.display.length,'records',b.events.filter(x=>x[0]==='record').length);
  }
})().catch(e=>{console.error(e);process.exitCode=1});
