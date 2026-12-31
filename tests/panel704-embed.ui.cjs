'use strict';
// Use the actual bundled frame and the public client with isolated synthetic
// data. All requests are intercepted in heat515. Never change game storage.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const pw=require(process.env.PCP_PLAYWRIGHT||'playwright'),setup=require('./heat515.ui.cjs');
const script=process.env.SCRIPT704,dir=path.resolve(process.env.CHROME515||'chrome');
if(script)process.env.REF515='off';
process.env.BOX515='1544';
async function check(page){
  page.setDefaultTimeout(18000);
  // The public client otherwise performs its own rank migration from a
  // delayed adventure refresh mid-check. Finish fixture setup first.
  await page.evaluate(()=>{real440.Mega?.rankBack?.()});
  if(script){
    await page.evaluate(()=>{delete window.browser});
    await page.addScriptTag({path:script});
  }else{
    const html=fs.readFileSync(path.join(dir,'planner.html'),'utf8');
    const body=html.replace('<head>','<head><script>window.browser=parent.browser;</script>');
    assert.notEqual(html,body);
    await page.route('**/planner.html*',r=>r.fulfill({contentType:'text/html',body}));
    await page.evaluate(()=>{browser.storage.local.getKeys=async()=>['pcpSnap','pcpRem','pcpRaidCycleV2:r:6']});
  }
  await page.waitForFunction(()=>window.__pcpFastSave?.(['stats'])?.stats&&!document.documentElement.hasAttribute('data-pcp-waiting'));
  const tag='iframe[data-pcp=panel]';
  const input=await page.evaluate(()=>localStorage.getItem('gachamon-save-v1'));
  async function open(checkSource=false){
    await page.evaluate(()=>window.__pcpOpen(true));
    const frame=await (await page.waitForSelector(tag+'[data-health=ok]')).contentFrame();
    await frame.waitForFunction(()=>window.PCP_APP?.data()?.moves);
    await frame.waitForFunction(async()=>(await browser.storage.local.get('pcpSnap')).pcpSnap?.mons?.length===1544);
    if(checkSource){
      // A Dex evolution link intentionally narrows the box to one form and color.
      await frame.locator('#tabs .main-tabs [data-t=dex]').click();
      // Daily priorities can put Ivysaur beyond the first 36 entries.
      // Search for it through the same control before opening the source box.
      await frame.locator('#dex-find').fill('#002');
      await frame.locator('.chan570[data-prev699="1"][data-shiny699="0"]').first().click();
      await frame.locator('#boxg .bcard').first().waitFor();
      assert.equal(await frame.locator('#boxf').inputValue(),'source699');
      assert.match(await frame.locator('#box-pages').innerText(),/\b147\s*只/);
      await frame.locator('#tabs .main-tabs [data-t=home]').click();
    }
    await frame.locator('#tabs .main-tabs [data-t=lv]').click();
    await frame.locator('#tabs .subtabs [data-t=box]').click();
    await frame.waitForFunction(()=>document.querySelector('#box-pages')?.textContent.replace(/[,\s]/g,'').includes('1544')&&
      document.querySelector('#boxg .bcard'));
    return frame;
  }
  async function close(f,kind,reopen=true){
    // In the userscript the command can detach its own frame synchronously.
    // Return from the evaluation first and verify removal from the host.
    await f.evaluate(k=>{setTimeout(()=>PCP_PANEL_CMD(k),30)},kind);
    await page.waitForSelector(tag,{state:'detached'});
    assert.ok(f.isDetached());
    // Same click-through guard used by an actual close or minimize action.
    if(reopen)await page.waitForTimeout(1350);
  }
  let frame=await open(true);
  const first=await frame.evaluate(async()=>{
    const api=browser.storage.local;
    const value=(await api.get('pcpSnap')).pcpSnap;
    const haveKeys=typeof api.getKeys==='function'&&(await api.getKeys()).includes('pcpSnap');
    await api.set({pcpSnap:null});
    return [value.seed.id,haveKeys];
  });
  assert.deepEqual(first,[498,true]);
  await close(frame,'collapse');
  frame=await open();
  assert.deepEqual(await frame.evaluate(async()=>{
    const api=browser.storage.local,copy=(await api.get('pcpSnap')).pcpSnap;
    await api.set({pcpSnap:{...copy,seed:{...copy.seed,id:708},mons:[]}});
    return [copy.seed.id,copy.mons.length];
  }),[498,1544]);
  await close(frame,'close');
  frame=await open();
  assert.deepEqual(await frame.evaluate(async()=>{
    const copy=(await browser.storage.local.get('pcpSnap')).pcpSnap;
    return [copy.seed.id,copy.mons.length];
  }),[498,1544]);
  assert.equal(await page.evaluate(()=>localStorage.getItem('gachamon-save-v1')),input);
  assert.equal(await page.locator(tag).count(),1);
  await close(frame,'close',false);
  console.log('PASS',page.context().browser().browserType().name(),page.viewportSize().width,script?'userscript':'extension',
    '3 opens 1544 rows, collapse, clear, replace, close, no game writes');
}
(async()=>{
  for(const engine of (process.env.ENGINE704||'chromium,firefox').split(',')){
    const b=await pw[engine].launch({headless:true});
    try{for(const width of (process.env.WIDTH704||'390,820,1280').split(',').map(Number))await setup(b,width,check)}
    finally{await b.close()}
  }
})().catch(e=>{console.error(e);process.exitCode=1});
