'use strict';
// Synthetic large PC and mobile-sized native picker. No account, network or real save.
const assert=require('node:assert/strict'),pw=require(process.env.PCP_PLAYWRIGHT||'playwright');
const {open}=require('./vx633-all-teamswitch-matrix.test.cjs');
const {setup}=require('./audit677-primal.ui.cjs');
async function load(page){
 await setup(page);
 await page.evaluate(()=>{
  const a=client633,E=a.Game,s=E.S;
  // 1,400 legal owned identities. Only the requested six participate in the edit.
  s.mons=[];
  for(let id=1;id<=700;id++)for(const shiny of [false,true])
    s.mons.push({id,uid:(shiny?'s':'m')+id,rank:id===226?4:id===114?0:2,level:100,xp:0,shiny});
  s.team=s.mons.slice(0,6).map(m=>m.uid);
  window.metrics677={scroll:0,search:0};
  document.addEventListener('input',e=>{if(e.target.id==='evt-search')metrics677.search++},true);
  document.addEventListener('scroll',e=>{if(e.target.id==='evt-pc')metrics677.scroll++},true);
  E.save();test633.refresh();
 });
}
async function stress(browser,rate){
 const page=await open(browser,390,844);
 try{
  await load(page);
  if(rate>1){
   const cdp=await page.context().newCDPSession(page);
   await cdp.send('Emulation.setCPUThrottlingRate',{rate});
  }
  const own=[9,130,134,230,272,226].map(n=>'m'+n);
  const tail=[693,691,700,689,692,660].map((n,i)=>(i===4?'s':'m')+n);
  const guest='f:guest5:p0';
  const cases=[
    {tag:'no-change',before:own,after:own},
    {tag:'single',before:own,after:own.with(5,'m114')},
    {tag:'tail',before:own,after:own.with(0,tail[0])},
    {tag:'tail-x6',before:own,after:tail},
    {tag:'filtered',before:own,after:tail,query:'NoMatch677'},
    {tag:'empty',before:[],after:own},
    {tag:'guest',before:own,after:own.with(2,guest)},
    {tag:'rotation',before:own.with(0,guest),after:[...own.slice(1),guest]},
    {tag:'keep-and-fill',before:[guest,...own.slice(1,4)],after:[...own.slice(1),guest]},
    {tag:'abort',before:own,after:tail,abortAfter:1},
    {tag:'withdrawn',before:own,after:own.with(0,'f:guest7:p1'),removeGuest:'guest7'}
  ];
  for(const item of cases){
    const r=await page.evaluate(async item=>{
      metrics677.scroll=metrics677.search=0;
      let last=performance.now(),maxPause=0;
      const clock=()=>{const t=performance.now();maxPause=Math.max(maxPause,t-last);last=t};
      const id=setInterval(clock,16);
      try{const r=await run677(item);clock();return {...r,...metrics677,maxPause:Math.round(maxPause)}}
      finally{clearInterval(id)}
    },item);
    console.log([browser.browserType().name(),rate,r.tag,r.taps.length,r.ms,r.search,r.scroll,r.maxPause,r.err||'ok'].join(' '));
    if(item.abortAfter||item.removeGuest){
      assert(r.err,r.tag);
      assert.deepEqual(r.actual,item.before,r.tag);
      assert.deepEqual(r.saved,item.before,r.tag);
      continue;
    }
    assert.equal(r.err,'',JSON.stringify(r));
    for(const list of [r.actual,r.active,r.saved])assert.deepEqual(list,item.after,r.tag);
    assert.equal(r.query,item.query||'');
    if(r.tag==='no-change')assert.equal(r.taps.length,0);
    if(r.tag==='single'||r.tag==='tail'){
      assert.equal(r.taps.length,1);
      assert(r.scroll<=2,'unexpected full-box scroll before search');
    }
  }
  assert.deepEqual(page.errors,[]);
 }finally{await page.close()}
}
module.exports={load,stress};
if(require.main===module)(async()=>{
 for(const name of process.env.ENGINE407?[process.env.ENGINE407]:['chromium','firefox']){
  const b=await pw[name].launch({headless:true});
  try{for(const rate of name==='chromium'?[1,4]:[1])await stress(b,rate)}
  finally{await b.close()}
 }
})().catch(e=>{console.error(e);process.exitCode=1});
