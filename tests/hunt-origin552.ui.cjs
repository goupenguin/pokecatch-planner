'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path'),play=require(process.env.PCP_PLAYWRIGHT||'playwright');
const engine=process.env.ENGINE407||'chromium';
// Reuse the archived, browser-only Frost fixture with a local runtime. No game site.
const text=fs.readFileSync('tests/archive/test-frost-rotom312.cjs','utf8');
const body=text.slice(text.indexOf('function html()'),text.indexOf('(async()=>{'));
const hook="window.origin552=()=>[parsedSave()?.adv?.chapter,AR.tgt];";
const monitor=body.replace("await page.addScriptTag({path:path.join(ROOT,'chrome',f)})",
  "await page.addScriptTag({content:fs.readFileSync(path.join(ROOT,'chrome',f),'utf8').replace('function arPaint(prepared){',"+JSON.stringify(hook)+"+'function arPaint(prepared){')})");
assert.notEqual(monitor,body);
const boot=new Function('fs','path','ROOT','serve',monitor.replace("'http://localhost/'","(await serve())+'/'")+
  ';return boot')(fs,path,process.cwd(),require('./static454.cjs'));

(async()=>{
 const browser=await play[engine].launch({headless:true});
 try{
  const {page,errors}=await boot(browser);
  page.setDefaultTimeout(12500);
  // On 0.6.351 Kalos is open. The original time is snow, not the
  // Abomasite blizzard. Check the closed window, then enter the real one.
  const open=()=>page.evaluate(()=>PCP.eventOpen104(PCP.rotomRoutes.find(r=>r.id===47903),PCP.slim(state),Date.now()));
  assert.equal(await open(),false);
  assert.equal(await page.locator('option[value="rotom:47903"]').count(),0);
  await page.clock.setSystemTime(new Date('2026-12-21T00:15:00+08:00'));
  assert.equal(await open(),true);
  await page.waitForSelector('option[value="rotom:47903"]',{state:'attached'});
  await page.selectOption('[data-a=tgt]','loop');
  const before=await page.evaluate(()=>{
    state.adv.chapter=83;state.adv.nodes=[{type:'wild',name:'Road'}];
    localStorage.setItem('gachamon-save-v1',JSON.stringify(state));
    const sel=document.querySelector('[data-a=tgt]');
    sel.value='rotom:47903';sel.dispatchEvent(new Event('change',{bubbles:true}));
    return origin552();
  });
  assert.deepEqual(before,[55,'rotom:47903']);
  await page.waitForFunction(()=>origin552()[0]===83);
  await page.waitForTimeout(600);
  assert.deepEqual(await page.evaluate(()=>origin552()),[83,'rotom:47903']);
  assert.equal(await page.locator('[data-a=tgt]').inputValue(),'rotom:47903');
  await page.locator('[data-a=go]').click();
  await page.waitForFunction(()=>__pcpArMetrics().on&&state.adv.chapter===55);
  assert.deepEqual(await page.evaluate(()=>visits),[55]);
  assert.deepEqual(errors,[]);
  console.log('PASS',engine,'manual chapter change before worker receipt preserves explicit Rotom selection');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
