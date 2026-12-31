'use strict';
// Offline only. Reuse the synthetic Frost DOM and reinstall the manifest after a real reload.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const play=require(process.env.PCP_PLAYWRIGHT||'playwright');
const src=fs.readFileSync('tests/archive/test-frost-rotom312.cjs','utf8');
const fixture=src.slice(src.indexOf('function html()'),src.indexOf('(async()=>{'))
 // Mock wall time only. Playwright's clock also hides real navigation entries.
 .replace(/await page.clock.install.*?;/,`
   await page.addInitScript(()=>{
     const RealDate=Date;
     let offset=RealDate.parse('2026-12-21T00:15:00+08:00')-RealDate.now();
     window.setTime452=ms=>{offset=ms-RealDate.now();sessionStorage.offset452=offset};
     if(sessionStorage.offset452)offset=Number(sessionStorage.offset452);
     window.Date=class extends RealDate{
       constructor(...args){super(...(args.length?args:[RealDate.now()+offset]))}
       static now(){return RealDate.now()+offset}
     };
   });
 `)
 .replace('const store={};','const store=JSON.parse(sessionStorage.fixtureStore||"{}");')
 .replace('set:async o=>Object.assign(store,o),remove:async()=>{}',
  'set:async o=>{sessionStorage.fixtureStore=JSON.stringify(Object.assign(store,o))},remove:async keys=>{for(const k of [keys].flat())delete store[k];sessionStorage.fixtureStore=JSON.stringify(store)}')
 .replace("await page.goto('http://localhost/');",`
   await page.goto('http://localhost/');
   async function mount(){
 `)
 .replace('window.clicks=0;save(100);',`
   window.clicks=0;
   Object.assign(s,JSON.parse(localStorage.getItem('gachamon-save-v1')||'{}'));
   save();
 `)
 .replace('return {page,errors};','} await mount();return {page,errors,mount};');
const boot=Function('fs','path','ROOT',fixture+';return boot')(fs,path,process.cwd());
async function run(browser,mode){
 const {page,errors,mount}=await boot(browser);
 try{
  page.setDefaultTimeout(12000);
  await page.evaluate(()=>{state.adv.chapter=83;state.adv.nodes=[{type:'wild',name:'Square Paisible'}];save(110)});
  await page.selectOption('[data-a=tgt]','rotom:47903');
  await page.evaluate(()=>{save(112);document.querySelector('[data-a=go]').click()});
  await page.waitForFunction(()=>__pcpArMetrics().on&&state.adv.chapter===55);
  await page.waitForTimeout(400);
  assert.deepEqual(await page.evaluate(()=>visits),[55]);
  const queued=mode.startsWith('queued'),active=mode.startsWith('active'),reload=queued||active;
  async function remount(){
   await page.reload();
   assert.equal(await page.evaluate(()=>!!sessionStorage.getItem('pcp.return452')),true,mode+' exit receipt');
   if(mode==='queuedCopy')await page.goto('http://localhost/index.html');
   await mount();
   assert.deepEqual(await page.evaluate(()=>[state.adv.chapter,__pcpArMetrics().on,sessionStorage.getItem('pcp.return452')]),[55,false,null]);
  }
  if(active){
   await remount();
   if(mode==='activeManual')await page.locator('[data-screen=friends]').click();
   if(mode==='activeOwner')await page.evaluate(()=>{state.trainer.id++;save(116)});
   if(mode==='activeOpen')await page.waitForTimeout(5500);
  }
  if(mode!=='activeOpen')await page.evaluate(()=>setTime452(Date.parse('2026-12-21T01:00:01+08:00')));
  await page.evaluate(()=>{state.adv.node=1;save(120)});
  if(!active)await page.waitForFunction(()=>!__pcpArMetrics().on&&!!__pcpIdle105());
  if(queued){
   // The queue can become visible before the worker acknowledges the last
   // node change. Page exit deliberately exports only a confirmed snapshot.
   await page.waitForFunction(()=>{
    const d=__pcpDiagnostics20();
    return d.applied===d.requested&&!d.busy&&__pcpFastSave(['adv'])?.adv?.node===1&&!!__pcpIdle105();
   });
   await remount();
  }
  if(mode==='owner'||mode==='queuedOwner')await page.evaluate(()=>{state.trainer.id++;save(121)});
  if(mode==='manual'||mode==='queuedManual'){
    await page.locator('[data-screen=friends]').click();
    await page.locator('[data-screen=adventure]').click();
  }
  if(mode==='queuedMove')await page.evaluate(()=>{state.adv.chapter=72;save(121)});
  if(mode==='queuedExpired')await page.evaluate(()=>{setTime452(Date.now()+9*3600000);save(121)});
  if(mode==='queuedOff')await page.evaluate(()=>window.dispatchEvent(new CustomEvent('pcp-afk',{detail:true})));
  const shiny=mode==='shiny'||mode==='queuedShiny';
  if(shiny)await page.evaluate(()=>{state.adv.battle={kind:'wild',enemies:[{id:25,shiny:true}]};save(121)});
  await page.waitForTimeout(7500);
  const actual=await page.evaluate(()=>({chapter:state.adv.chapter,on:__pcpArMetrics().on,idle:__pcpIdle105(),visits,clicks}));
  const go=['active','queued','control'].includes(mode);
  assert.deepEqual(actual.visits,[...(reload?[]:[55]),...(go?[83]:[])],mode);
  assert.equal(actual.chapter,go?83:mode==='queuedMove'?72:55,mode);
  if(reload){assert.equal(actual.on,false,mode);assert.equal(actual.clicks,0,mode)}
  if(shiny){
   await page.evaluate(()=>{delete state.adv.battle;save(122)});
   await page.waitForFunction(()=>state.adv.chapter===83);
   assert.deepEqual(await page.evaluate(()=>visits),reload?[83]:[55,83]);
  }else if(!go)assert.equal(actual.idle,'',mode);
  assert.deepEqual(errors,[]);
  console.log('PASS',mode);
 }finally{await page.close()}
}
(async()=>{
 const browser=await play[process.env.ENGINE407||'chromium'].launch({headless:true});
 try{
  const modes=process.argv.length>2?process.argv.slice(2):['control','manual','owner','shiny','active','queued','activeOpen','activeOwner','activeManual','queuedOwner','queuedManual','queuedShiny','queuedMove','queuedOff','queuedExpired','queuedCopy'];
  for(let i=0;i<modes.length;i+=5){
   const batch=modes.slice(i,i+5);
   for(const r of await Promise.allSettled(batch.map(m=>run(browser,m))))if(r.status==='rejected'){
    console.error(r.reason.stack);process.exitCode=1;
   }
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
