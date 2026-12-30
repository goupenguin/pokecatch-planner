'use strict';
// Exercise the installed userscript entry and its own planner document.
const assert=require('node:assert/strict'),path=require('node:path');
const play=require(process.env.PCP_PLAYWRIGHT||'playwright');
const {snapshot699}=require('./slim699.ui.cjs');
const engine=process.env.ENGINE407||'chromium';
async function run(browser,w,h){
  const page=await browser.newPage({viewport:{width:w,height:h},hasTouch:w<1000,serviceWorkers:'block'});
  const errors=[],origin='https://pokecatch-online.app/';
  page.on('pageerror',e=>errors.push(e.message));
  page.setDefaultTimeout(9500);
  await page.route('**/*',r=>r.request().url()===origin?r.fulfill({contentType:'text/html',body:'<!doctype html><div id="app"></div>'}):r.abort());
  try{
    await page.goto(origin);
    await page.addScriptTag({path:path.resolve('pcplanner.user.js')});
    await page.locator('[data-pcp=btn]').evaluate(b=>b.click());
    const p=await(await page.waitForSelector('iframe[data-pcp=panel][data-health=ok]')).contentFrame();
    await p.waitForFunction(()=>window.PCP_APP?.data()?.capture&&PCP_APP.data().endgame565);
    const click=sel=>p.locator(sel).first()[w<1000?'tap':'click']();
    const today=async()=>{
      await click('header [data-today2112]');
      await p.locator('dialog[open] [data-today-list]').waitFor();
    };
    await p.evaluate(snapshot699,'draw');
    await p.waitForSelector('.home105');
    await click('#tabs [data-t=dex]');
    await click('[data-dex-mode=normal]');
    await click('.dex-filter699>summary');
    await p.selectOption('#dex-region','johto');
    if(await p.locator('.dex-filter699').evaluate(n=>n.open))await click('.dex-filter699>summary');
    await page.waitForTimeout(250);
    await p.evaluate(()=>scrollTo(0,770));await page.waitForTimeout(180);
    const before=await p.evaluate(()=>scrollY);
    assert(before>200);
    await today();
    await click('dialog[open] [data-today-list] [data-t=raids]');
    await p.locator('#dailydet[open]').waitFor();
    assert.match(await p.locator('#dailydet>summary').innerText(),/今日还能捕获 1 只/);
    await click('#tabs [data-t=dex]');
    await p.waitForFunction(y=>document.querySelector('#dex-region')?.value==='johto'&&Math.abs(scrollY-y)<=3,before);
    await p.evaluate(snapshot699,'done');await today();
    assert.equal(await p.locator('dialog[open] [data-todo727=daily]').count(),0);
    assert.equal(await page.evaluate(()=>localStorage.getItem('gachamon-save-v1')),null);
    assert.deepEqual(errors,[]);
    console.log('PASS',engine,w,'daily raid, restore johto',before,'done hidden');
  }finally{await page.close()}
}
(async()=>{
  const browser=await play[engine].launch({headless:true});
  try{for(const [w,h] of [[390,844],[820,1180],[1280,800]])await run(browser,w,h)}
  finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
