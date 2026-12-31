'use strict';
// The paid record is deliberately above all simulated floors. The real
// automatic switch checker must finish without attempting an options click.
const assert=require('node:assert/strict'),cp=require('node:child_process'),fs=require('node:fs');
global.self=global;
for(const file of ['core','tower-engine','idle416','view140'])require('../chrome/'+file+'.js');
const version='739',now=Math.floor(Date.now()/86400000)*86400000+43200000,idle=PCPIdle416;
const read=(ref,file)=>ref?cp.execFileSync('git',['show',ref+':chrome/'+file+'.js'],{encoding:'utf8',windowsHide:true,maxBuffer:16<<20}):
  fs.readFileSync('chrome/'+file+'.js','utf8');
function part(src,start,end){
  const i=src.indexOf(start),j=src.indexOf(end,i+1);
  assert(i>=0&&j>i,start);return src.slice(i,j);
}
function setup(ref,meter){
  let source=read(ref,'tower');
  const i=source.indexOf('function trial176('),j=source.indexOf('{',i);
  assert(i>0&&j>i);
  source=source.slice(0,j+1)+'++meter.trials;if(live)++meter.live;'+source.slice(j+1);
  new Function('globalThis','meter',source)(global,meter);
  const game=read(ref,'game');
  const code=part(game,'  function gain706(','  function floor721(');
  return new Function('meter','assert',`
    const document={hidden:false,querySelector:()=>null},window={},tabOwner={};
    const B={runtime:{getURL:x=>x}},cleanup588=()=>{},onGlobal588=()=>{},dead=()=>false,paused=false;
    const conflict103=()=>false,saving110=()=>false,swallow588=(tag,e)=>{throw e};
    const host={isConnected:true,closest:()=>true,querySelector:q=>q==='[data-tw-go]:enabled'};
    let current;
    const snapshot20=()=>current,rawSave=()=>{throw Error('unexpected click')};
    const createPCPWorker=async file=>({terminate(){},postMessage(q){
      assert.equal(file,'evtworker.js');
      meter.auto++;
      const res=PCT.compare184(q.snap,q.arg,null,Infinity,null,null,q.pairedOnly706);
      assert.equal(res.n,11);
      meter.receipt=this.onmessage({data:{t:'done',res}});
    }});
    `+code+`
    return async s=>{
      current=s;tower706(host,s,PCT.weekKey(now739()));
      await Promise.resolve();await meter.receipt;
      assert(!pending706);
    };
    function now739(){return meter.now}
  `)(meter,assert);
}
function trainer(week){
  const mons=Array.from({length:1544},(_,j)=>({i:1+j*317%721,u:'test'+j,l:j<15?100:5,r:j<15?4:0,
    w:'box',s:j%3===0,b:[],x:10}));
  return {client640:true,seed:{id:736,since:17},lastTick:now,autoSwitch:false,mons,
    dexShiny:mons.filter(m=>m.s).map(m=>m.i),towerInput:{chapter:83,unlocked:100,to:null},
    tower:{top:310,bestWeek:week,bestFloor:301,bp:800,bestMs:300,paid:{[week]:301},history:[]}};
}
async function measure(ref){
  const meter={auto:0,idle:0,trials:0,live:0,now},auto=setup(ref,meter),T=global.PCT;
  const week=T.weekKey(now),s=trainer(week),busy=structuredClone(s);
  busy.mons[0].w='candy';busy.candy={run:{mons:[busy.mons[0].u],floor:7}};
  const tick={...s,money:123,battles:19,readAt:now+5000,lastTick:now+5000,items:{potion:20},
    mons:s.mons.map(x=>({...x,x:900})),wildN:12,program8:{day:'irrelevant'}};
  const spent={...s,tower:{...s.tower,bp:10,bestMs:201,history:[{floor:20,ko:1}]}};
  const store={set:async()=>{}},options={store,signal:new AbortController().signal,valid:()=>true,
    makeWorker:()=>({terminate(){},postMessage(q){
      meter.idle++;
      this.onmessage({data:{t:'done',res:T.plan(q.snap,q.arg,q.pace,11)}});
    }}),accept:report=>options.idle=report};
  const item=x=>idle.tower418(x,version);
  async function cycle(x){
    const start=performance.now();
    await idle.prepareTower418(item(x),options);
    const report=options.idle;
    assert(T.complete418(report.res,x,week));
    const plans={[report.key]:report,['last|tower|'+week]:{key:report.key}};
    const card=T.weeks721(x,week,version,plans,report,315);
    assert.equal(card[0].report,report.res);
    assert.equal(T.report418(x,week,version,plans),report.res);
    await auto(x);
    return +(performance.now()-start).toFixed(2);
  }
  const cold=await cycle(s),floors=options.idle.res.floors.slice();
  assert.deepEqual([meter.idle,meter.auto,meter.trials],[1,1,33]);
  const hot=await cycle(tick);
  assert.deepEqual([meter.idle,meter.auto,meter.trials],[1,1,33]);
  for(const snap of [busy,s,spent]){
    await cycle(snap);
    assert.deepEqual(options.idle.res.floors,floors);
  }
  const counts=[meter.idle,meter.auto,meter.trials];
  console.log(ref||'candidate',{cold,hot,counts});
  if(ref)return {counts,floors};
  assert.deepEqual(counts,[1,1,33]);
  const view=read('','view140');
  const check=new Function('job','res',part(view,'    const by=new Map(job.snap.mons.map(x=>[String(x.u),x]));','    if(!changed&&job.kind')+'return changed;');
  for(const [before,after] of [[s,busy],[busy,s]]){
    assert.equal(check({kind:'tower',snap:after},{members:[before.mons[0]]}),false);
    assert.equal(check({kind:'candy',snap:after},{members:[before.mons[0]]}),true);
    assert.equal(idle.towerInvest577(before,version).key,idle.towerInvest577(after,version).key);
  }
  const price=new Function('s','job',part(view,'      const priceStamp=','      if(priceStamp!==')+'return priceStamp');
  const job=PCInvestView.request('tower',s);
  assert.notEqual(price(s,job),price(busy,job),'occupation must repaint the status');
  assert.equal(price(tick,job),price(s,job),'unrelated items must not repaint it');
  const viewModel={signature:T.signature(s),base:{values:[10],mean:10},next:{f:job.target635},
    rows:[{u:s.mons[0].u,hits:1,mean:job.target635}]};
  PCInvestView.towerGoals642(job,viewModel,new Map(s.mons.map(m=>[m.u,m])));
  const goals=x=>PCInvestView.readGoals642(x).filter(g=>g.kind==='tower').length;
  assert.deepEqual([goals(s),goals(busy),goals(s)],[1,0,1],'busy training goals cannot carry over');
  const changed=delta=>({...s,mons:[{...s.mons[0],...delta},...s.mons.slice(1)]});
  for(const delta of [{w:'pension'},{w:'under0'},{towerLocked:true},{l:99},{r:5},{b:['bite']},{taste:{h:'spe',up:{atk:20}}}]){
    const other=changed(delta);
    assert.notEqual(item(other).key,item(s).key);
    assert.equal(T.report418(other,week,version,null,options.idle),null);
    if(delta.w)assert.equal(check({kind:'tower',snap:other},{members:[s.mons[0]]}),true);
  }
  assert.notEqual(item({...s,client640:false}).key,item(s).key);
  assert(!item({...s,lastTick:now+604800000}));
  await cycle(changed({r:5}));
  await cycle({...s,seed:{id:737,since:1}});
  assert.deepEqual([meter.idle,meter.auto,meter.trials],[3,3,99]);
  await auto({...s,tower:{...s.tower,runFloor:90}});
  assert.equal(meter.auto,3);
  await auto(s);
  await auto({...s,tower:{...s.tower,bestFloor:302}});
  await auto({...s,tower:{...s.tower,bestFloor:302,paid:{[week]:302}}});
  assert.equal(meter.auto,6);
  const input={...s,tower:{...s.tower,runFloor:221}};
  const point={run:{floor:221,week,mons:s.mons.slice(0,6).map(m=>({uid:'t:'+m.u,src:m.u,id:m.i,level:100,rank:4}))},
    mode:'suspended'};
  const live=T.compare184(input,week,point);
  assert.equal(live.n,11);assert.equal(live.eligibleAlive,6);
  point.run.mons[0].hp=0;
  const next=T.compare184(input,week,point);
  assert.equal(next.eligibleAlive,5);assert.equal(meter.live,44);
  assert.throws(()=>T.compare184(input,week,{...point,run:{...point.run,floor:222}}),/invalid checkpoint/);
  console.log('PASS rank, owner and reward invalidation, active run guard and 44 independent resumes');
  return {counts,floors};
}
(async()=>{
  const previous=await measure('46b2b6bb'),current=await measure('');
  assert.deepEqual(previous.floors,current.floors);
  assert(current.counts[2]<=previous.counts[2]*.8);
})().catch(e=>{console.error(e);process.exitCode=1});
