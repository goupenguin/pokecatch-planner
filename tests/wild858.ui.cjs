'use strict';
const assert=require('node:assert/strict'),path=require('node:path');
const openWild=require('./wild690.ui.cjs');
const play=require(process.env.PCP_PLAYWRIGHT||'playwright');
const engine=process.env.ENGINE407||'chromium',shots=process.env.PCP_SHOTS;
async function check(browser,width,height,timed){
 const {page,fixture,tap,loc,errors}=await openWild(browser,width,height);
 try{
  await page.clock.setFixedTime(Date.UTC(2026,11,31,15,30));
  await fixture('new');
  await page.evaluate(timed=>{
    if(!timed)PCP_APP.setSnap({...current690,wildPace:null},'manual');
    window.regions858=0;
    const run=PCP.predictWildRegions;
    PCP.predictWildRegions=function(...args){regions858++;return run.apply(this,args)};
  },timed);
  await tap('[data-t=wild]:visible');await loc('.ws-board').waitFor();
  const read=()=>page.evaluate(()=>({
    calls:regions858,now:Date.now(),hours:document.querySelector('.hours312')?.textContent,
    hint:document.querySelector('.hint312')?.textContent,
    tab:document.querySelector('[data-diff312][aria-pressed=true]')?.dataset.diff312,
    actual:document.querySelector('.time312')?.innerText,
    first:document.querySelector('.wild-grid .wild-row')?.textContent?.trim().replace(/\s+/g,' ').slice(0,160),
    area:document.querySelector('#ws-filter')?.getBoundingClientRect().height,
    shown:!!document.querySelector('.hours312')?.offsetHeight,
    actions:document.querySelectorAll('.wild-grid [data-wq-add]').length
  }));
  await tap('[data-ws-toggle=ws-filter]');await loc('[data-hour312="1"]').waitFor();
  console.log('BEFORE',timed,await read());
  await tap('[data-hour312="1"]');await page.waitForTimeout(220);
  console.log('AFTER',timed,await read());
  if(shots)await page.screenshot({path:path.join(shots,engine+'-'+width+'-delay-'+timed+'.png')});
  for(const diff of ['add','lost','all','all']){
    if(!await loc('[data-diff312='+diff+']').isVisible())break;
    await tap('[data-diff312='+diff+']');await page.waitForTimeout(130);
    const c=await read();
    console.log('FILTER',diff,c.tab,c.calls,c.actual,c.shown);
  }
  assert.deepEqual(errors,[]);
 }finally{await page.close()}
}
(async()=>{
 const browser=await play[engine].launch({headless:true});
 try{for(const timed of [true,false])await check(browser,390,844,timed)}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
