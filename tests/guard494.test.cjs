'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const {makeStorage,makeClock,createEnv,makeSnap,makeStubWorkerFactory,newCounters,DATA,DAY,TYPE}=require('./candy493.fixture.cjs');
const storage=makeStorage(),clock=makeClock(),env=createEnv(storage,clock);
const {PCP:P,PCF:F}=env;
const base=makeSnap({program8:{day:DAY,candy:TYPE,mega:71501},elite:{71501:{mcCaught:false}},
  eventTeams:{candy:['u2','u3','u4','u5','u6','u9'],'zone:71501':['u1']}});
const token=P.raidGuard106(base).token,released={...base,release106:token};
const sig=s=>P.eventSignature(s,'candy');
const src=fs.readFileSync('chrome/bg.js','utf8'),worker=fs.readFileSync('chrome/evtworker.js','utf8');
const read=(a,b)=>{const i=src.indexOf(a),j=src.indexOf(b,i+1);assert(i>0&&j>i);return src.slice(i,j)};
const tick=()=>new Promise(resolve=>setImmediate(resolve));
const local={pcpSnap:base,pcpEvtDay:{candy:{day:DAY,type:TYPE}}};
const listeners=new Set(),messages=[],calls=[],writes=[];
const B={runtime:{id:'test',getURL:n=>n,getManifest:()=>({version:'test'}),onMessage:{addListener:f=>messages.push(f)}},
  storage:{onChanged:{addListener:f=>listeners.add(f),removeListener:f=>listeners.delete(f)},
    local:{get(){},set(o){Object.assign(local,structuredClone(o));writes.push(Object.keys(o));}}}};
const load=async keys=>structuredClone(Object.fromEntries(keys.filter(k=>k in local).map(k=>[k,local[k]])));
const fetch=async url=>({ok:true,json:()=>url==='data/endgame565.json'?require('../chrome/data/endgame565.json'):DATA[url.replace(/^data\//,'').replace('.json','')]||{}});
const origBest=F.best;
F.best=(box,...args)=>{calls.push(box.map(x=>String(x.u)));return origBest(box,...args)};
Object.assign(env,{B,P:load,calcData:async()=>{},bgActive:async()=>true,BG_PAUSED:false,BG_REV:1,
  BG_WORKERS:new Set(),fetch,importScripts(){},postMessage(){}});
vm.runInContext(read('const EVT_BUSY=',"try{B.runtime.onMessage.addListener((m,s,send)=>{if(m&&m.pcp==='evtPlan'"),env);
const {evtPlan,runEvtInline,applyDeep314}=env;
async function check(){
  assert.deepEqual([...P.raidGuard106(base).held],['u1']);
  assert.deepEqual([...P.raidGuard106(released).held],[]);
  const dry=async s=>runEvtInline('candy',TYPE,s);
  const locked=await dry(base),free=await dry(released);
  console.log('inline held',locked.team.includes('u1'),'released',free.team.includes('u1'),'stale key',sig(base)===sig(released));
  assert(!locked.team.includes('u1'));assert(free.team.includes('u1'));
  assert.notEqual(sig(base),sig(released));
  assert.equal(P.eventSignature(base,'bloc'),P.eventSignature(released,'bloc'));
  assert.equal(sig({...base,release106:'other'}),sig(base));
  const mutable=structuredClone(base);assert.equal(sig(mutable),sig(base));
  mutable.release106=token;assert.equal(sig(mutable),sig(released));
  mutable.elite[71501].mcCaught=true;assert.notEqual(sig(mutable),sig(released));
  assert(!P.raidGuard106(mutable).released);
  const prev=sig(mutable);mutable.eventTeams['zone:71501'][0]='u3';
  assert.notEqual(sig(mutable),prev);
  const moved=sig(mutable);mutable.seed.id=100;assert.notEqual(sig(mutable),moved);
  const changedOwner={...released,seed:{...released.seed,id:48802}};
  assert.equal(P.raidGuard106(changedOwner).released,false);assert.notEqual(sig(changedOwner),sig(released));
  assert.equal(sig({...base,program8:{day:'2000-01-01',mega:71501}}),sig(released));
  const job=env.PCInvestView.request('candy',base,local.pcpEvtDay);
  const {makeWorker}=makeStubWorkerFactory(env,newCounters());
  assert(await env.PCGraduateView.precompute416(job,{preparedSig:env.PCGraduateView.signature(job),plans:{},
    store:storage,url:'data/',makeWorker,signal:new AbortController().signal,valid:()=>true,resume:{}}));
  const proof=storage.data.pcpChecked403_candy;
  assert(P.checkedTeam403(base,'candy',TYPE,null,proof));
  assert(!P.checkedTeam403(released,'candy',TYPE,null,proof));
  const back={...base,eventTeams:{...base.eventTeams,candy:free.team},candy:{...base.candy,last:{day:DAY,type:TYPE,team:free.team}}};
  const shortlist=F.shortlist314(back,{...locked,top314:['u1',...locked.top314]},DATA.candyBest[721]?.[TYPE]?.obtainable,DAY);
  assert(shortlist.length&&!shortlist.some(t=>t.includes('u1')));
  assert.equal(F.shortlist314(back,free,{},DAY).length,0);
  const away=structuredClone(base);away.mons[11].w='under';calls.length=0;
  await dry(away);assert(calls.length>=2);assert(calls.every(group=>!group.includes('u1')));
  assert(calls.some(x=>x.includes('u12'))&&calls.some(x=>!x.includes('u12')));
  const req={kind:'candy',type:TYPE};
  let out=await evtPlan(req,{});assert(out.ok&&!out.res.team.includes('u1'),JSON.stringify(out.err));
  const heldKey=out.key;
  out=await evtPlan(req,{});assert(out.cached);
  local.pcpRaidRelease106=token;
  out=await evtPlan(req,{});assert(out.ok&&out.res.team.includes('u1'));assert.notEqual(out.key,heldKey);
  local.pcpSnap=released;delete local.pcpRaidRelease106;
  out=await evtPlan(req,{});assert(out.cached&&out.key===heldKey);
  const after=await checkWorker(req,heldKey);
  console.log('PASS candy guard, signed proof, release, restored hold, current/last/returning, '+shortlist.length+' alternatives',after);
}
check().catch(e=>{console.error(e.stack);process.exitCode=1});

async function checkWorker(req,key){
  const bridge={};
  let post,intercept,closed=0,sim;
  // Use the real standalone worker handler, with no core.js in its context.
  const w=vm.createContext({console,Date:clock.Date,fetch,importScripts(){},PCF:F,PCC:env.PCC,PCB:env.PCB,
    postMessage:x=>{if(x.t==='done')intercept?.(x);bridge.onmessage({data:x})}});
  vm.runInContext('this.self=this;'+worker,w);
  bridge.postMessage=msg=>{post=msg;w.onmessage({data:structuredClone(msg)})};
  env.BG_W_EVT={acquire:()=>bridge,drop(){},arm(){}};
  env.Worker=class{constructor(){sim=this}terminate(){closed++}postMessage(m){this.last=m}};
  const run=()=>evtPlan({...req,force:true},{});
  const pending=await run();await tick();
  assert(pending.ok&&pending.res.pending314&&!pending.res.team.includes('u1'),JSON.stringify(pending));
  assert.deepEqual([...post.held],['u1']);assert(sim?.last?.experiment);
  const before=writes.length;
  local.pcpRaidRelease106=token;
  for(const cb of listeners)cb({pcpRaidRelease106:{newValue:token}},'local');
  assert.equal(closed,1);assert.equal(listeners.size,0);
  sim.onmessage({data:{err:'late'}});await tick();assert.equal(writes.length,before);
  const releasedJob=await run();await tick();
  assert(releasedJob.ok&&releasedJob.res.team.includes('u1'));assert.deepEqual([...post.held],[]);
  local.pcpEvtDay={candy:{day:DAY,type:'fire'}};
  for(const cb of listeners)cb({pcpEvtDay:{newValue:local.pcpEvtDay}},'local');
  assert.equal(closed,2);assert.equal(listeners.size,0);
  assert(!(await run()).ok);
  local.pcpEvtDay={candy:{day:DAY,type:TYPE}};
  intercept=()=>{delete local.pcpRaidRelease106};
  assert.equal((await run()).err,'stage-changed');
  intercept=x=>{x.res.team[0]='u1'};
  assert.equal((await run()).err,'reserved');
  intercept=null;
  // A forged or stale deep replay must not reintroduce a held member.
  const plan=local.pcpEvtPlan,entry=plan[key];
  plan['last|candy|'+TYPE]={key};
  entry.res={...entry.res,trials314:12,pending314:false,rows314:[{team:entry.res.team}]};
  const floors=Array(256).fill(70),receipts=floors.map(f=>F.predictRewards(f));
  const row=team=>({team,floors,receipts,n:256});
  const deep=rows=>applyDeep314({day:DAY,type:TYPE,signature:sig(base),key,rows});
  const current=row(entry.res.team);
  assert.equal(await deep([current,row(releasedJob.res.team)]),false);
  assert.equal(await deep([current,current]),false);
  assert.equal(await deep([current,{...current,team:null}]),false);
  assert.equal(await deep([current]),true);
  // Even the lightweight shortlist can exceed 32 rows. A larger deep
  // receipt still needs every exact ordered lineup, once each.
  const perm=[];
  function build(left,prefix=[]){
    if(!left.length){perm.push(row(prefix));return}
    for(const u of left){
      if(perm.length===35)return;
      build(left.filter(x=>x!==u),[...prefix,u]);
    }
  }
  build([...current.team]);
  assert.equal(perm.length,35);
  assert.equal(await deep(perm),false,'reject unrelated extra rows');
  local.pcpEvtPlan[key].res.rows314=perm.map(({team})=>({team}));
  assert.equal(await deep(perm.slice(1)),false,'missing one required row');
  assert.equal(await deep([...perm.slice(1),perm[1]]),false,'duplicate cannot fill gap');
  assert.equal(await deep(perm),true,'all 35 rows at 256 trials');
  assert.equal(local.pcpEvtPlan[key].res.rows314.length,35);
  local.pcpRaidRelease106=token;
  assert.equal(await deep(perm),false);
  return 'worker, storage changes, stale completion, 256-trial proof';
}
