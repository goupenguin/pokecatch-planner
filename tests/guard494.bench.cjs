'use strict';
// node tests/guard494.bench.cjs dist/base494
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const {makeClock,makeSnap,DAY,TYPE}=require('./candy493.fixture.cjs');
const tick=()=>new Promise(resolve=>setImmediate(resolve));
const base=makeSnap({program8:{day:DAY,candy:TYPE,mega:71501},elite:{71501:{mcCaught:false}},eventTeams:{'zone:71501':['u1']}});
async function trial(root){
  const read=name=>fs.readFileSync(path.join(root,'chrome',name+'.js'),'utf8');
  const src=read('bg'),clock=makeClock();
  const ctx=vm.createContext({Date:clock.Date,console});vm.runInContext('this.self=this;'+read('core'),ctx);
  const P=ctx.PCP,token=P.raidGuard106(base).token;
  const signature=P.eventSignature(base,'candy'),entry={at:1,res:{pending314:true,type:TYPE,eventSignature:signature}};
  const cache={k:entry,['last|candy|'+TYPE]:{key:'k'}};
  let changed,posts=0,wrote=0,active=true;
  const n=14,worker={postMessage(){posts++},terminate(){active=false}};
  const state={pcpSnap:base,pcpEvtPlan:cache};
  const B={storage:{onChanged:{addListener:f=>changed=f,removeListener(){}},local:{set(o){if(o.pcpEvtPlan)wrote++}}},
    runtime:{getURL:()=>''}};
  Object.assign(ctx,{entry,B,P:async keys=>state,BG_WORKERS:new Set(),BG_PAUSED:false,completed315:new Map(),calcData:async()=>{},
    setTimeout:()=>1,clearTimeout:()=>{},fetch:async()=>({json:()=>({})}),candyWorker412:()=>worker,
    PCF:{shortlist314:()=>base.mons.map(m=>[m.u]),experiment414:()=>({}),replay404:()=>({load:()=>0,record(){}}),
      settle314:(team,r)=>({team,n:r.n}),final314:b=>({...b,pending314:false})}});
  vm.runInContext('let active314=null;'+src.slice(src.indexOf('function verify314('),src.indexOf('async function applyDeep314(')),ctx);
  // Use six valid members for the final team so the old completion can stamp it.
  entry.res.team=base.mons.slice(1,7).map(x=>x.u);
  ctx.verify314('k',entry,base,1);await tick();assert.equal(posts,1);
  state.pcpRaidRelease106=token;changed({pcpRaidRelease106:{newValue:token}},'local');
  for(let i=0;i<n&&active;i++)worker.onmessage({data:{n:12}});
  await tick();
  return {posts,wrote,hot(s){const start=performance.now();for(let i=0;i<5000;i++)P.eventSignature(s,'candy');return performance.now()-start}};
}
(async()=>{
  const A=await trial(process.argv[2]||'dist/base494'),B=await trial('.');
  console.log('released during run, 14 candidates, first already started',A.posts,B.posts,'plan writes',A.wrote,B.wrote);
  assert.deepEqual([A.posts,B.posts,A.wrote,B.wrote],[14,1,1,0]);
  const median=a=>a.sort((a,b)=>a-b)[a.length>>1].toFixed(2);
  for(const s of [base,{...base,program8:{day:DAY,candy:TYPE}}]){
    const a=[],b=[];A.hot(s);B.hot(s);
    for(let i=0;i<9;i++){if(i%2){a.push(A.hot(s));b.push(B.hot(s))}else{b.push(B.hot(s));a.push(A.hot(s))}}
    console.log('5000 hot calls (ms)',s.program8.mega?'active raid':'no raid',median(a),median(b));
  }
})().catch(e=>{console.error(e);process.exitCode=1});
