'use strict';
// Exercise the real picker and its saves. Proposals and trainers are synthetic.
// A reference build must hit the recorded pre-fix counts, not merely finish.
const assert=require('node:assert/strict'),pw=require(process.env.PCP_PLAYWRIGHT||'playwright');
const fs=require('node:fs'),path=require('node:path');
const root=process.cwd();
function client(dir){
 const entry=require.resolve('./vx633-all-teamswitch-matrix.test.cjs');
 delete require.cache[entry];
 try{process.chdir(dir);return require(entry)}finally{process.chdir(root)}
}
const runs=[['current',client(root)]];
if(process.env.PCP_BASE687)runs.unshift(['baseline',client(path.resolve(process.env.PCP_BASE687))]);
async function run(b,which,harness,round,w,h){
 const {open,inject,scene,receipt,close}=harness;
 const p=await open(b,w,h),engine=b.browserType().name(),data=[];
 try{
  await inject(p,src=>src.replace('    fillOpenPicker(pk,f.k,team,valid,',
   '    window.trace687.start=performance.now();trace687.fills++;fillOpenPicker(pk,f.k,team,valid,')
   .replace('const finish=message=>{','const finish=message=>{trace687.ms=performance.now()-trace687.start;'));
  await p.evaluate(()=>{
   const g=client633.Game,save=g.save;
   for(let i=0;i<10;i++)g.S.mons.push({...g.S.mons[20+i],uid:'copy'+i,rank:0,level:80});
   g.save();test633.refresh();
   g.save=function(...args){
    const r=save.apply(this,args),t=window.trace687;
    if(t)t.snapshots.push(saved633().eventTeams[t.key].slice());
    return r;
   };
   document.addEventListener('pointerdown',e=>{
    if(e.target.closest?.('#evt-team .slot,#evt-pc .pc-cell'))trace687.ops.push(e.target.closest('[data-uid]').dataset.uid);
   },true);
   document.addEventListener('pointermove',e=>{if(!e.isTrusted&&window.trace687)trace687.drags++},true);
   document.addEventListener('click',e=>{if(e.target.closest?.('#evt-opt,#evt-go,[data-cr-go],[data-bb-go]'))trace687.unsafe++},true);
  });
  const cdp=engine==='chromium'?await p.context().newCDPSession(p):null;
  if(cdp)await cdp.send('Performance.enable');
  const cpu=async()=>cdp?(await cdp.send('Performance.getMetrics')).metrics.find(m=>m.name==='TaskDuration').value*1000:0;
  for(const [key,attr,n] of [['candy','cr-team',6],['bloc','bb-team',10]]){
   const own=Array.from({length:n},(_,i)=>'m'+(20+i)),copies=own.map((u,i)=>'copy'+i);
   for(const [name,before,old,steps,drags] of [
    ['cross',['copy2',own[1],'copy0',...own.slice(4)],6,4,3],
    ['replace-first',['copy1','copy0',...own.slice(3)],5,4,2],
    ['head-out',['m31',...own.slice(0,-1)],2,2,0],
    ['same-form',copies,n,n,0],
    ['same',own,0,0,0],
    ['one-slot',own.with(2,'m31'),1,1,1],
    ['short',own.slice(1),2,2,1],
    ['rotate',[own.at(-1),...own.slice(0,-1)],1,1,1],
    ['all',own.map((_,i)=>'m'+(30+i)),n,n,n]
   ]){
    await p.evaluate(({key,before})=>{
     window.trace687=null;
     const g=client633.Game;
     g.S.eventTeams[key]=before.slice();g.save();test633.refresh();
     window.trace687={key,ops:[],snapshots:[],drags:0,unsafe:0,fills:0,ms:-1};
    },{key,before});
    await p.waitForFunction(({key,before})=>test633.snapshot()?.eventTeams?.[key]?.join()===before.join(),{key,before});
    const c={key,attr,size:n,own,loans:[]},start=await cpu();
    await scene(p,c);const r=await receipt(p,c);
    const task=(await cpu())-start;
    const stats=await p.evaluate(()=>{const t=trace687;window.trace687=null;return t});
    assert.deepEqual(r.saved[key],own);assert.deepEqual(r.slots,own);
    const {ops,snapshots,unsafe,fills,ms}=stats;
    assert.equal(unsafe,0);assert.equal(fills,1);assert(ms>=0);
    assert.equal(snapshots.length,which==='baseline'?old:ops.length,JSON.stringify({which,key,name,stats}));
    const keep=before.filter(u=>own.includes(u)),seen=new Set([before.join()]);
    for(const row of snapshots){
     assert(row.length&&keep.every(u=>row.includes(u)),name+' dropped a retained member');
     assert.equal(new Set(row).size,row.length);assert(!seen.has(row.join()),'repeated roster');
     seen.add(row.join());
    }
    const row={engine,w,h,which,round,key,name,steps:ops.length,saves:snapshots.length,drags:stats.drags,ms:+ms.toFixed(2),cpu:+task.toFixed(2)};
    data.push(row);
    if(which==='baseline')assert(ops.length>=old,JSON.stringify(row));
    else{
     assert.equal(ops.length,steps,JSON.stringify(row));
     assert(stats.drags<=drags,JSON.stringify(row));
    }
    await close(p);
   }
  }
  assert.deepEqual(p.errors,[]);
  if(process.env.PCP_STATS687)fs.appendFileSync(process.env.PCP_STATS687,data.map(x=>JSON.stringify(x)).join('\n')+'\n');
  console.log(engine,w,which,round,data.map(x=>x.steps+'/'+x.drags).join(' '));
 }finally{await p.close()}
}
(async()=>{
 for(const engine of process.env.ENGINE407?[process.env.ENGINE407]:['chromium','firefox']){
  const b=await pw[engine].launch({headless:true});
  try{
   const dimensions=process.env.PCP_STATS687?[[390,844]]:[[390,844],[820,1180],[1280,800]];
   for(const [w,h] of dimensions)for(let i=1;i<=Number(process.env.PCP_ROUNDS687||1);i++)
    for(const [name,harness] of i%2?runs:runs.slice().reverse())await run(b,name,harness,i,w,h);
  }finally{await b.close()}
 }
})().catch(e=>{console.error(e);process.exitCode=1});
