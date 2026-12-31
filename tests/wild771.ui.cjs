'use strict';
// A result may outlive its lock. Changing the loaded trainer must hide that result.
const assert = require('node:assert/strict');
const pw = require(process.env.PCP_PLAYWRIGHT || 'playwright');
const openWild = require('./wild690.ui.cjs');
const engine = process.env.ENGINE407 || 'chromium';
async function check(browser, w, h) {
  const {page, fixture, tap, loc, errors} = await openWild(browser,w,h);
  try {
    const notice = loc('[data-wlock-notice]');
    const send = (seed,msg,pcp='wild-lock-sync') => page.evaluate(({seed,msg,pcp})=>{
      const data={pcp,done:true,msg,queue:{v:1,updatedAt:Date.now(),items:[]},
        notice:{kind:'result',msg,seed,checked:true,at:Date.now()}};
      window.dispatchEvent(new MessageEvent('message',{source:window,data}));
    },{seed,msg,pcp});
    await fixture('new');
    await tap('[data-t=wild]:visible');
    await loc('#wildcard').waitFor();
    const started=Date.now();
    await send('42:offline','离线样本甲');
    await notice.waitFor();
    assert.match(await notice.innerText(),/离线样本甲/);
    await fixture('other');
    await loc('#wildcard').waitFor();
    assert.equal(await notice.count(),0,'previous trainer result shown after switch');
    await send('42:offline','迟到的样本甲','wild-lock-status');
    assert.equal(await notice.count(),0,'late result shown for another trainer');
    const stored=(seed,msg)=>page.evaluate(({seed,msg})=>{
      for(const cb of storageListeners690)cb({pcpWildLockNotice:{newValue:{seed,msg,at:Date.now(),checked:true,kind:'result'}}},'local');
    },{seed,msg});
    await stored('42:offline','延迟的存储事件');
    assert.equal(await notice.count(),0);
    await stored('53:other','样本乙存储事件');
    await notice.waitFor();
    assert.match(await notice.innerText(),/样本乙存储事件/);
    await fixture('new');
    await send('42:offline','当前样本甲','wild-lock-status');
    await notice.waitFor();
    assert.match(await notice.innerText(),/当前样本甲/);
    await send('53:other','样本乙');
    assert.equal(await notice.count(),0,'foreign sync message');
    await fixture('other');
    await send('53:other','当前样本乙');
    await notice.waitFor();
    assert.match(await notice.innerText(),/当前样本乙/);
    await tap('[data-wlock-notice-x]');
    await notice.waitFor({state:'detached'});
    assert.equal(await page.evaluate(()=>testStore.pcpWildLockNotice===null),true,'dismissal saved by the panel');
    await fixture('new');
    await tap('.ws-lead [data-wq-add]');await loc('.wq-row.active').waitFor();
    await tap('.wq-row.active [data-wq-del]');await loc('[data-wq-toast]').waitFor();
    await fixture('other');
    assert.equal(await page.locator('[data-wq-toast]').count(),0,'old cancellation notice after switching');
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
    assert.equal(await page.evaluate(()=>window.saveWrites),0);
    assert.deepEqual(errors,[]);
    console.log('PASS',engine,w,h,'trainer switch, delayed status, reverse switch',Date.now()-started,'ms');
  } finally { await page.close(); }
}
(async()=>{
  const browser=await pw[engine].launch({headless:true});
  try { for(const [w,h] of [[390,844],[820,1180],[1280,800]]) await check(browser,w,h); }
  finally { await browser.close(); }
})().catch(e=>{ console.error(e);process.exitCode=1; });
