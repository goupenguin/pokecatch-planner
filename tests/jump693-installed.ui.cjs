'use strict';
// Run from the build directory with EXT669 pointing at the unpacked Chrome ZIP.
// Only the installed add-on supplies the content script and planner.
const assert=require('node:assert/strict'),path=require('node:path');
const pw=require(process.env.PCP_PLAYWRIGHT||'playwright');
const setup=require('./heat515.ui.cjs'),{freePort,install}=require('./plan669-extensions.ui.cjs');
const engine=process.argv[2]||'chromium',ff=engine==='firefox';
const ext=path.resolve(process.env.EXT669||'chrome');
process.env.REF515='off';
process.env.BOX515='1544';
async function check(page){
  page.setDefaultTimeout(14000);
  let wrongOrigin=0;
  page.on('console',m=>{
    if(m.type()==='error'&&/postMessage.*target origin/i.test(m.text()))wrongOrigin++;
  });
  const panel='iframe[data-pcp=panel]',quick=page.locator('[data-pcp=quick105] button');
  const action=label=>quick.filter({hasText:label});
  await action('地下').waitFor({state:'attached'});
  await page.waitForFunction(()=>real440.Game.S.adv.capture!=null&&real440.Game.S.adv.layout!=null);
  const save=()=>page.evaluate(()=>{
    const s=JSON.parse(localStorage.getItem('gachamon-save-v1'));
    delete s.updatedAt;
    return JSON.stringify(s);
  });
  const before=await save();
  // Send to the extension through real host controls, including a second
  // request before the cross-origin frame can complete its handshake.
  await quick.evaluateAll(buttons=>{
    for(const caption of ['超级石','闪光','地下'])buttons.find(b=>b.textContent.includes(caption)).click();
  });
  const frame=async()=>{
    const f=await (await page.waitForSelector(panel+'[data-health=ok]')).contentFrame();
    assert.ok(f.url().startsWith(ff?'moz-extension://':'chrome-extension://'));
    return f;
  };
  const at=(f,dest)=>f.locator('main[data-page="'+dest+'"]').waitFor({state:'attached'});
  const f=await frame();
  await at(f,'ug');
  await f.waitForFunction(async()=>
    window.browser?.runtime?.id!=='simulation'&&(await chrome.storage.local.get('pcpSnap')).pcpSnap?.mons?.length===1544);
  await page.waitForTimeout(750);
  await at(f,'ug');
  if(process.env.PCP_SHOTS)await page.screenshot({path:path.join(process.env.PCP_SHOTS,
    'jump693-'+engine+'-'+page.viewportSize().width+'-underground.png')});
  await action('闪光').evaluate(b=>b.click());
  await at(f,'wild');
  await action('找功能').evaluate(b=>b.click());
  await f.locator('dialog[open] [data-tasks]').waitFor();
  await f.evaluate(()=>document.querySelector('dialog[open]').close());
  await action('地下').evaluate(b=>b.click());
  await at(f,'ug');
  await f.locator('#tabs .main-tabs [data-t=lv]').click();
  await page.waitForTimeout(920);
  await at(f,'lv');
  assert.equal(await page.locator(panel).count(),1);
  await f.locator('#closepanel').evaluate(b=>b.click());
  await page.waitForSelector(panel,{state:'detached'});
  await action('闪光').evaluate(b=>b.click());
  assert.equal(await page.locator(panel).count(),0);
  await page.waitForTimeout(1370);
  await action('找功能').evaluate(b=>b.click());
  const reopened=await frame();
  await reopened.locator('dialog[open] [data-tasks]').waitFor();
  if(process.env.PCP_SHOTS)await page.screenshot({path:path.join(process.env.PCP_SHOTS,
    'jump693-'+engine+'-'+page.viewportSize().width+'-search.png')});
  assert.equal(await page.locator(panel).count(),1);
  assert.ok(await save()===before,'native save changed');
  assert.equal(wrongOrigin,0,'layout or hunt state sent to a frame before it was ready');
  console.log('PASS',engine,page.viewportSize().width,'installed, latest request, warm jump, manual tab, close guard, cold search');
}
(async()=>{
  const port=ff?await freePort():0;
  const opts=ff?{args:['--remote-debugging-port='+port]}:
    {channel:'chromium',args:['--disable-extensions-except='+ext,'--load-extension='+ext]};
  const ctx=await pw[engine].launchPersistentContext('',{headless:true,hasTouch:true,
    proxy:{server:'http://127.0.0.1:9'},...opts});
  let ws;
  try{
    if(ff)ws=await install(port);
    else if(!ctx.serviceWorkers().length)await ctx.waitForEvent('serviceworker',{timeout:12000});
    const browser={newPage:async({viewport})=>{
      const p=await ctx.newPage();await p.setViewportSize(viewport);
      return p;
    }};
    for(const width of (process.env.WIDTH704||'390,820,1280').split(',').map(Number)){
      await setup(browser,width,check);
    }
  }finally{ws?.close();await ctx.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
