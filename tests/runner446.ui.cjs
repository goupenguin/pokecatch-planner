'use strict';
// Only synthetic DOM, storage and events. No player data or game assets.
const assert=require('node:assert/strict');
const {waitForPlanner,storageFrame,bossReady}=require('./picker441.ui.cjs');
const play=require(process.env.PCP_PLAYWRIGHT||'playwright');
async function run(engine){
  const browser=await play[engine].launch({headless:true,proxy:{server:'http://127.0.0.1:9'}});
  try{
    const page=await browser.newPage({hasTouch:true});
    await page.route('**/*',route=>route.abort());
    await page.setContent('<iframe></iframe><div class="pm-chip">胜率 80% <button data-pcp-min>展开</button></div><div id="evt-pick"><div class="evt-pick"><button data-evt-close>X</button></div></div>');
    const start=Date.now();
    await page.evaluate(()=>{
      document.documentElement.dataset.pcpInst='stale';
      window.addEventListener('pcp-probe441',e=>{
        window.probed=(window.probed||0)+1;
        if(window.probed>=2)e.preventDefault();
      });
    });
    await waitForPlanner(page);
    assert.equal(await page.evaluate(()=>window.probed),2);
    const url='data:text/html,'+encodeURIComponent('<script>setTimeout(()=>window.browser={storage:{local:{ok:true}}},60)</script>');
    const view=await storageFrame(page,url);
    assert.equal(await view.evaluate(()=>window.browser.storage.local.ok),true);
    const toggle=page.locator('[data-pcp-min]');
    await toggle.evaluate(b=>b.onclick=()=>setTimeout(()=>b.innerText=b.innerText==='展开'?'收起':'展开',60));
    let label=await bossReady(page);
    assert.equal(label,'展开');
    for(const expected of ['收起','展开']){
      await toggle.tap();
      label=await bossReady(page,label);
      assert.equal(label,expected);
    }
    console.log('PASS',engine,'probe, delayed storage, two HUD changes ms',Date.now()-start);
  }finally{await browser.close()}
}
(async()=>{for(const engine of ['chromium','firefox'])await run(engine)})().catch(e=>{console.error(e);process.exitCode=1});
