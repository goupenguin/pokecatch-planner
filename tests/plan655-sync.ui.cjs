'use strict';
// Local-only state, synthetic pairing settings. Never load a live page.
const assert=require('node:assert/strict'),pw=require(process.env.PCP_PLAYWRIGHT||'playwright');
async function check(browser,engine,legacy){
  const page=await browser.newPage({viewport:{width:390,height:844}});
  page.setDefaultTimeout(4000);
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  try{
    await page.route('**/*',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><p><span id="ver">test</span></p>'}));
    await page.goto('https://fixture.invalid/#pair');
    await page.evaluate(legacy=>{
      window.PCR={norm:o=>o||{}};
      const state=window.store655={pcpSync:{on:true,relay:'x'.repeat(24)},pcpSyncState:{okAt:Date.now()}};
      window.fail655=true;
      const runtime={id:'test',getManifest:()=>({permissions:['https://fixture.test/pcp-sync/v1/*'],version:'6.5.5'}),onMessage:{addListener(){}},
        sendMessage:async()=>{throw Error('offline')}};
      const api={runtime,storage:{onChanged:{addListener(){}},local:{
        get:(k,cb)=>{if(legacy){queueMicrotask(()=>cb(structuredClone(state)));return}return Promise.resolve(structuredClone(state))},
        set:(o,cb)=>{
          if(legacy){queueMicrotask(()=>{if(fail655)runtime.lastError={message:'quota'};else Object.assign(state,structuredClone(o));cb();delete runtime.lastError});return}
          if(fail655)return Promise.reject(Error('quota'));
          Object.assign(state,structuredClone(o));return Promise.resolve();
        }
      }}};
      if(legacy)window.chrome=api;
      else window.browser=api;
    },legacy);
    await page.addScriptTag({path:'chrome/sync-targets.js'});
  await page.addScriptTag({path:'chrome/glue.js'});
    const on=page.locator('#rlon'),msg=page.locator('#pairmsg');
    await on.waitFor();assert(await on.isChecked());
    await on.click();await page.waitForFunction(()=>document.getElementById('pairmsg').textContent.includes('没保存'));
    assert(await on.isChecked());assert(await page.evaluate(()=>store655.pcpSync.on));
    await page.evaluate(()=>window.fail655=false);
    await on.click();await page.waitForFunction(()=>!store655.pcpSync.on);
    assert.match(await msg.innerText(),/已关闭/);
    await on.click();await page.waitForFunction(()=>store655.pcpSync.on);
    await page.locator('#pairnow').click();
    await page.waitForFunction(()=>document.getElementById('pairmsg').textContent.includes('没能开始同步'));
    assert(!await page.evaluate(()=>document.body.innerText.includes(store655.pcpSync.relay)));
    assert.deepEqual(errors,[]);
    console.log('PASS',engine,legacy?'callback':'promise','rollback, acknowledgement, manual disconnect');
  }catch(e){console.error(errors);throw e}finally{await page.close()}
}
(async()=>{
  for(const engine of ['chromium','firefox']){
    const b=await pw[engine].launch({headless:true});
    try{await check(b,engine,false);await check(b,engine,true)}
    finally{await b.close()}
  }
})().catch(e=>{console.error(e);process.exitCode=1});
