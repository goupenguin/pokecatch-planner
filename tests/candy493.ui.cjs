'use strict';
// Run actual training card and local selectors. No game page, network, or real storage.
const {DATA,makeSnap,makeStubWorkerFactory,newCounters,DAY,DAY_MS}=require('./candy493.fixture.cjs');
const play=require(process.env.PCP_PLAYWRIGHT||'playwright'),assert=require('node:assert/strict');
const engine=process.env.ENGINE407||'chromium',width=Number(process.argv[2]||390);
(async()=>{
 const browser=await play[engine].launch({headless:true});
 try{
  const page=await browser.newPage({viewport:{width,height:820},hasTouch:true});
  const errors=[];page.on('pageerror',e=>errors.push(String(e)));
  await page.route('**/*',r=>r.abort());
  await page.setContent('<meta name=viewport content="width=device-width,initial-scale=1"><main><div id="anchor"></div></main>');
  await page.evaluate(({stamp,data})=>{
    const RealDate=Date;
    window.Date=class extends RealDate{constructor(...a){super(...(a.length?a:[stamp]))}static now(){return stamp}};
    window.DATA=data;window.setImmediate=f=>queueMicrotask(f);
    const state=window.local493={};
    window.browser={storage:{local:{
      get:async keys=>Object.fromEntries([].concat(keys).filter(k=>k in state).map(k=>[k,structuredClone(state[k])])),
      set:async o=>Object.assign(state,structuredClone(o))
    }},runtime:{getManifest:()=>({version:'fixture'})}};
  },{stamp:DAY_MS,data:DATA});
  for(const f of ['core','calc','bloc','cf','graduation403','grad-view403','view140','idle416'])
    await page.addScriptTag({path:'chrome/'+f+'.js'});
  await page.addScriptTag({content:makeStubWorkerFactory.toString()});
  await page.evaluate(({snap,c,day})=>{
    PCC.setData(DATA);PCB.set(DATA.bloc);PCB.setMoves(DATA.moves);PCF.set(DATA.bloc,DATA.moves,DATA.species,DATA.evo);
    const w=window.sim493=makeStubWorkerFactory(window,c,{asyncEvt:true});
    window.c493=c;
    const v=window.v493=PCInvestView.controller(w.makeWorker,'',id=>DATA.species.sp[id]?.n||'#'+id);
    const mount=window.mount493=s=>v.mount(document.querySelector('main'),'candy',s,{candy:{day,type:'normal'}},{},null,document.querySelector('#anchor'));
    window.original493=snap;mount(snap);
  },{snap:makeSnap(),c:newCounters(),day:DAY});
  await page.locator('summary').first().tap();
  await page.waitForFunction(()=>sim493.pendingEvt.length===1);
  await page.evaluate(()=>{
    const fold=document.querySelector('[data-pcp=training-fold]');fold.remove();
    sim493.pendingEvt.shift()();
    setTimeout(()=>{document.querySelector('main').append(fold);mount493(original493)},140);
  });
  await page.waitForFunction(()=>document.querySelector('[data-stage440="done"]'),null,{timeout:15000});
  const check=page.locator('[data-key403]:visible:enabled').first();
  await check.scrollIntoViewIfNeeded();
  await page.evaluate(()=>{
    const newer=structuredClone(original493);
    newer.mons.find(m=>m.u==='u13').l++;
    const el=document.querySelector('[data-pcp=training140]');
    const first=el.querySelector('[data-key403]');window.same493=first;
    for(let i=0;i<12;i++)mount493({...newer,money:10+i});
  });
  assert.equal(await page.locator('[data-reserve493]').count(),1);
  await check.tap({timeout:4000});
  assert(await check.isChecked());
  const r=await page.evaluate(()=>[c493.evtJobs,document.querySelector('[data-key403]')===same493,document.body.scrollWidth<=innerWidth+1]);
  assert.deepEqual(r,[1,true,true]);
  await page.evaluate(()=>{v493.stop()});
  assert.deepEqual(errors,[]);
  console.log('PASS native fold reattached, 12 updates keep row, first tap, width',width,engine);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
