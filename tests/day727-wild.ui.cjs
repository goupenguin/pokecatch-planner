'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const play=require(process.env.PCP_PLAYWRIGHT||'playwright');
process.env.PCP_PANEL690=process.env.PCP_PANEL699||'chrome';
const openWild=require('./wild690.ui.cjs');
const engine=process.env.ENGINE407||'chromium',shots=process.env.PCP_SHOTS,base=!!process.env.DAY727_BASE;
async function run(browser,w,h){
  const {page,loc,tap,fixture,errors}=await openWild(browser,w,h);
  const wait=s=>loc(s).waitFor();
  const queue=()=>page.evaluate(()=>testStore.pcpWildLockQueue?.items.map(x=>[x.uid,x.at,x.formId]));
  const shot=async key=>{
    if(!shots)return;
    fs.mkdirSync(shots,{recursive:true});
    await page.screenshot({path:path.join(shots,engine+'-'+w+'-day727-'+key+'.png')});
  };
  try{
    await fixture('new');await tap('[data-t=wild]:visible');
    await tap('.ws-period [data-wperiod="1"]');
    await tap('.wild-grid [data-wq-add]');
    await wait('.ws-period [data-wperiod="1"][data-state=booked]');
    const booked=await queue();assert.equal(booked.length,1);
    await tap('#tabs .main-tabs [data-t=home]');await wait('main[data-page=home]');
    await tap('header [data-today2112]');await wait('dialog[open] [data-today-list]');
    const reminders=await page.locator('dialog[open] [data-t=wild]').count();
    if(!reminders&&base){console.log('baseline reminder hidden',engine,w);return}
    assert.equal(reminders,1);
    await tap('dialog[open] [data-t=wild]');await wait('main[data-page=wild] .ws-head');
    const expanded=await loc('[data-ws-toggle=ws-queue]').getAttribute('aria-expanded');
    console.log('queue expanded',engine,w,expanded);
    if(base)return;
    assert.equal(expanded,'true');
    const row='#ws-queue [data-wq-at="'+booked[0][1]+'"]';
    await wait(row);assert(await loc(row).evaluate(node=>{
      const b=node.getBoundingClientRect();return b.top>=document.querySelector('#tabs').getBoundingClientRect().bottom-2&&b.top<innerHeight;
    }));await shot('booked');assert.deepEqual(await queue(),booked);
    await tap('[data-ws-toggle=ws-queue]');
    await tap('.ws-period [data-wperiod="5"]');await wait('#ws-sort');
    await page.selectOption('#ws-sort','rare');await wait('.wild-grid .wild-row');
    await page.evaluate(()=>{
      const s=window.current690;PCP_APP.setSnap({...s,eggs:[{id:1,hatchAt:Date.now()-1000}]},'manual');
    });
    await wait('.ws-period [data-wperiod="5"][aria-pressed=true]');
    await page.evaluate(()=>scrollTo(0,490));await page.waitForTimeout(240);
    const y=await page.evaluate(()=>scrollY);assert(y>0);
    await tap('header [data-today2112]');await tap('dialog[open] [data-t=breed]');await wait('main[data-page=breed]');
    await tap('#tabs .main-tabs [data-t=dex]');await wait('main[data-page=dex]');
    await tap('#tabs .subtabs [data-t=wild]');await wait('main[data-page=wild] #ws-sort');
    assert.equal(await loc('#ws-sort').inputValue(),'rare');
    assert.equal(await loc('.ws-period [data-wperiod="5"]').getAttribute('aria-pressed'),'true');
    await page.waitForTimeout(250);const back=await page.evaluate(()=>scrollY);
    assert(Math.abs(y-back)<=3,[y,back]);await shot('return');
    assert.deepEqual(await queue(),booked);assert.equal(await page.evaluate(()=>saveWrites),0);
    await fixture('other');await tap('header [data-today2112]');await wait('dialog[open]');
    assert.equal(await page.locator('dialog[open] [data-t=wild]').count(),0);
    assert.deepEqual(errors,[]);
    console.log('PASS day727-wild',engine,w,y,back,'manual unchanged');
  }finally{await page.close()}
}
(async()=>{
  const browser=await play[engine].launch({headless:true});
  try{for(const [w,h] of [[390,844],[820,1180],[1280,800]])if(!process.env.DAY727_WIDTH||+process.env.DAY727_WIDTH===w)await run(browser,w,h)}
  finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
