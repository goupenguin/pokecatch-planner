'use strict';
// Exercise the native virtualized grid, large friend roster and a missing identity.
// Synthetic 1,400-mon box. Keep the name and shiny variants distinct.
const assert=require('node:assert/strict'),pw=require(process.env.PCP_PLAYWRIGHT||'playwright');
const {open}=require('./vx633-all-teamswitch-matrix.test.cjs');
const {load}=require('./audit677-device.ui.cjs');
const perf=!!process.env.BENCH678;
async function run(browser,rate){
 const p=await open(browser,390,844);
 try{
  await load(p);
  if(rate>1)await (await p.context().newCDPSession(p)).send('Emulation.setCPUThrottlingRate',{rate});
  await p.evaluate(()=>{
   const before=test633.doSetEventTeam;
   test633.doSetEventTeam=async(...args)=>{
    const start=performance.now();let last=start,peak=0;
    const mark=()=>{const now=performance.now();peak=Math.max(peak,now-last);last=now};
    const timer=setInterval(mark,16);
    window.stats678={tabs:0,inputs:0,full:0,grid:0};
    try{return await before(...args)}
    finally{clearInterval(timer);mark();stats678.peak=Math.round(peak)}
   };
   document.addEventListener('click',e=>{if(window.stats678&&e.target.closest('#evt-seg [data-tab]'))stats678.tabs++},true);
   document.addEventListener('input',e=>{if(window.stats678&&e.target.id==='evt-search')stats678.inputs++},true);
   document.addEventListener('pointerdown',e=>{
    if(!window.stats678)return;
    if(e.target.closest('#evt-lend .pc-cell'))stats678.grid=document.querySelectorAll('#evt-lend .pc-cell').length;
    if(e.target.closest('#evt-pc .pc-cell')&&!document.querySelector('#evt-search').value)stats678.full++;
   },true);
  });
  const own=[9,130,134,230,272,226].map(n=>'m'+n),tail=[693,691,700,689,692,660].map((n,i)=>(i===4?'s':'m')+n);
  const g='f:guest5:p0',h='f:guest7:p1';
  const cases=[
   ['single',own,own.with(5,'m114')],['tail',own,own.with(0,tail[0])],
   ['x6',own,tail],['borrow',own,own.with(2,g)],['mixed',own,tail.with(3,h)],
   ['change',own.with(2,g),tail.with(2,h)],['different',own.with(0,g),tail.with(1,h)],
   ['keep',own.with(1,g),tail.with(4,g)],['from-lend',own,tail.with(2,h),{lend:true}],
   ['filtered',own,tail.with(4,h),{query:'NoMatch677'}],
   ['only-guest',own,own.with(3,g),{query:'NoMatch677',lend:true}]
  ];
  for(let iter=0;iter<Number(process.env.REPEAT678||1);iter++)for(const [tag,before,after,opts] of cases){
   const r=await p.evaluate(async args=>({...await run677(args),...stats678}),{tag,before,after,...opts});
   console.log(browser.browserType().name(),rate,iter,tag,r.ms,r.peak,r.tabs,r.inputs,r.grid,r.err||'ok');
   assert(!r.err,JSON.stringify(r));
   assert.deepEqual(r.saved,after);assert.deepEqual(r.active,after);assert.deepEqual(r.actual,after);assert.equal(r.query,opts?.query||'');
   if(!perf&&['borrow','mixed','change','from-lend'].includes(tag)){
     assert(r.tabs<=2,'switched tabs repeatedly '+r.tabs);
     assert(r.grid>0&&r.grid<=30,'expected native filter, got '+r.grid);
   }
  }
  if(rate===1){
   const m=await p.evaluate(async()=>{
    const a=client633;
    a.EventTeam.open(73831,{key:'zone:73831',zone:73831,size:6,elite:1,label:'Raid',cap:100,legends:1,borrow:a.FriendLend.stepBorrow(null,'hoenn')});
    const host=document.querySelector('#evt-pick.open'),grid=host.querySelector('#evt-pc'),input=host.querySelector('#evt-search');
    await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
    metrics677.scroll=0;
    const start=performance.now();
    const hit=await PCTeamSwitch630.findCell({host,grid,input,uid:'not-an-owned-uid',id:114,name:'Tangela'});
    const ms=Math.round(performance.now()-start);
    const scroll=metrics677.scroll;
    host.querySelector('[data-evt-close]').click();return {found:!!hit,ms,scroll};
   });
   console.log('missing',m);assert(!m.found);if(!perf)assert(m.scroll<8,'scanned full box after missing UID');
  }
  assert.deepEqual(p.errors,[]);
 }finally{await p.close()}
}
(async()=>{
 for(const engine of process.env.ENGINE407?[process.env.ENGINE407]:['chromium','firefox']){
   const b=await pw[engine].launch({headless:true});
   try{for(const rate of engine==='chromium'?[1,4]:[1])await run(b,rate)}finally{await b.close()}
 }
})().catch(e=>{console.error(e);process.exitCode=1});
