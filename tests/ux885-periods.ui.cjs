'use strict';
// Offline queue, synthetic trainer and a real user interaction for each jump.
const assert=require('node:assert/strict'),path=require('node:path');
const play=require(process.env.PCP_PLAYWRIGHT||'playwright'),openWild=require('./wild690.ui.cjs');
async function check(b,w,h){
  const {page,fixture,tap,loc,errors}=await openWild(b,w,h);
  const engine=b.browserType().name();
  const bar='[data-ws-period-always883]',strip='[data-ws-bookings883]';
  const verify=async timed=>{
    const buttons=page.locator(bar+' button:visible');
    await buttons.first().waitFor();
    assert.equal(await buttons.count(),7);
    assert.equal(await page.locator(strip+':visible').count(),1);
    assert.match(await loc(strip).innerText(),timed?/未来 48 小时预约/:/闪光预约 · 待测速/);
    assert.match(await loc(strip+' button').innerText(),timed?/当前执行|已预约/:/测速后显示/);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1&&
      [...document.querySelectorAll('[data-ws-period-always883] button,[data-ws-bookings883] button')].every(el=>{
        const r=el.getBoundingClientRect();return r.width>0&&r.left>=0&&r.right<=innerWidth+1&&el.scrollWidth<=el.clientWidth+1;
      })));
    if(process.env.PCP_SHOTS){
      await loc(bar).scrollIntoViewIfNeeded();
      await page.screenshot({path:path.join(process.env.PCP_SHOTS,engine+'-'+w+'-queue-'+timed+'.png')});
    }
  };
  try{
    await fixture('new');
    await tap('[data-t=wild]:visible');
    await tap('.ws-lead [data-wq-add]');
    await loc('.wq-row.active').waitFor();
    const original=await page.evaluate(()=>structuredClone(testStore.pcpWildLockQueue.items));
    assert.equal(original.length,1);
    await tap('[data-ws-toggle=ws-queue]');
    await verify(true);
    await page.evaluate(()=>PCP_APP.setSnap({...current690,wildPace:null},'manual'));
    await verify(false);
    await tap(bar+' [data-wperiod="6"]');
    await loc('.ws-compact [data-wperiod="6"][aria-pressed=true]').waitFor();
    assert.ok(await loc('#ws-queue').isHidden());
    await tap('[data-ws-toggle=ws-queue]');
    await tap(strip+' [data-wperiod="0"]');
    await loc('.ws-compact [data-wperiod="0"][aria-pressed=true]').waitFor();
    assert.deepEqual(await page.evaluate(()=>testStore.pcpWildLockQueue.items),original);
    assert.deepEqual(errors,[]);
    assert.equal(await page.evaluate(()=>saveWrites),0);
    console.log('PASS',engine,w,'queue 7 periods, timed and unknown, jumps 7 then 1, no booking or save changes');
  }finally{await page.close()}
}
(async()=>{
  for(const engine of ['chromium','firefox']){
    const browser=await play[engine].launch({headless:true});
    try{for(const [w,h] of [[390,844],[820,1180],[1280,800],[320,680]])await check(browser,w,h)}
    finally{await browser.close()}
  }
})().catch(err=>{console.error(err);process.exitCode=1});
