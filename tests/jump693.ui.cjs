'use strict';
// Public client and packaged planner, isolated synthetic save. See panel704.
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const pw=require(process.env.PCP_PLAYWRIGHT||'playwright'),setup=require('./heat515.ui.cjs');
const engine=process.env.ENGINE704||'chromium',script=process.env.SCRIPT704;
const base=process.argv.includes('--base'),dir=path.resolve(process.env.CHROME515||'chrome');
const tag='iframe[data-pcp=panel]';
process.env.BOX515='1544';
if(script)process.env.REF515='off';
async function check(page){
  page.setDefaultTimeout(14000);

  if(script){
    await page.evaluate(()=>{delete window.browser});
    await page.addScriptTag({path:path.resolve(script)});
  }else{
    const html=fs.readFileSync(path.join(dir,'planner.html'),'utf8');
    const body=html.replace('<head>','<head><script>window.browser=parent.browser;</script>');
    assert.notEqual(html,body);
    await page.route('**/planner.html*',r=>r.fulfill({contentType:'text/html',body}));
    await page.evaluate(()=>{browser.storage.local.getKeys=async()=>['pcpSnap','pcpRem']});
  }
  await page.waitForFunction(()=>window.__pcpFastSave?.(['stats'])?.stats&&!document.documentElement.hasAttribute('data-pcp-waiting'));
  // Let the public client finish its initial state normalization.
  await page.waitForFunction(()=>real440.Game.S.adv.capture!=null&&real440.Game.S.adv.layout!=null,null,{timeout:10000});
  await page.evaluate(()=>{
    const g=real440.Game;
    if(g.S.trainer.name!=='Demo'||g.S.mons[0].uid!==1)throw Error('unexpected fixture');
    g.save();
  });
  const save=()=>page.evaluate(()=>{
    const s=JSON.parse(localStorage.getItem('gachamon-save-v1'));
    // The native auto-save timer may update clock fields. All player
    // choices, inventory, identities and progress must be unchanged.
    delete s.updatedAt;
    return JSON.stringify(s);
  });
  const input=await save(),wait=ms=>page.waitForTimeout(ms);
  // Observe actual page replacements during startup, including intermediate tabs.
  await page.evaluate(()=>{
    document.addEventListener('load',e=>{
      if(!e.target.matches?.('iframe[data-pcp=panel]'))return;
      const w=e.target.contentWindow,main=w.document.getElementById('main');
      if(!main)return;
      const paints=w.paints693=[];
      function observe(){
        const key=main.dataset.page;
        if(key&&key!==paints.at(-1)?.[0])paints.push([key,performance.timeOrigin+performance.now()]);
      }
      observe();
      new w.MutationObserver(observe).observe(main,{attributes:true,attributeFilter:['data-page']});
    },true);
  });
  const open=to=>page.evaluate(to=>{
    const t=performance.timeOrigin+performance.now();
    if(to)window.__pcpOpenJump=to;
    window.__pcpOpen(true);
    return t;
  },to);
  async function frame(){
    const f=await (await page.waitForSelector(tag+'[data-health=ok]')).contentFrame();
    try{await f.waitForFunction(()=>document.querySelector('main')?.dataset.page&&window.paints693?.length,null,{timeout:6500})}
    catch(e){
      console.error('frame state',await f.evaluate(async()=>[document.querySelector('main')?.dataset.page,
        window.paints693,!!window.PCP_APP?.data()?.species,document.body?.innerText?.slice(0,96),
        (await browser.storage.local.get('pcpSnap'))?.pcpSnap?.mons?.length]));
      throw e;
    }
    return f;
  }
  const tab=f=>f.evaluate(()=>document.querySelector('main')?.dataset.page);
  const until=(f,to)=>f.waitForFunction(to=>document.querySelector('main')?.dataset.page===to,to);
  const pages=f=>f.evaluate(()=>paints693.map(row=>row[0]));
  const elapsed=async(f,t)=>Math.round((await f.evaluate(()=>paints693.at(-1)[1]))-t);
  const began=await open('rem');
  let f=await frame();
  await until(f,'rem');
  const cold=await elapsed(f,began),startup=await pages(f),warm=[];
  for(const to of ['dex','rem','box','home','rem','dex','rem','home']){
    const t=await open(to);
    await until(f,to);warm.push(await elapsed(f,t));
  }
  // A user who changes their mind must keep the last explicit selection.
  await open('rem');
  await wait(90);
  await f.locator('#tabs .main-tabs [data-t=lv]').click();
  await until(f,'lv');
  await wait(750);
  const manual=await tab(f);
  // Removing a panel invalidates every earlier request, even before a new
  // panel has its own document. This simulates immediate teardown on pause.
  await open('dex');
  await page.evaluate(()=>window.__pcpCloseForPause());
  await page.waitForSelector(tag,{state:'detached'});
  await open('ug');
  f=await frame();
  await wait(950);
  const reopened=await tab(f);
  // Do not leave a suppressed click waiting for next time.
  await f.evaluate(()=>{setTimeout(()=>PCP_PANEL_CMD('collapse'),20)});
  await page.waitForSelector(tag,{state:'detached'});
  await open('rem');
  assert.equal(await page.locator(tag).count(),0);
  await wait(1360);
  await open();
  f=await frame();
  await wait(500);
  const plain=await tab(f);
  // Multiple host clicks before load must share one frame. Keep the last
  // target and do not lose its subpage while waiting for the first snapshot.
  await page.evaluate(()=>{
    window.__pcpCloseForPause();
    for(const to of ['rem','box','ug:roster']){
      window.__pcpOpenJump=to;window.__pcpOpen(true);
    }
  });
  f=await frame();
  await until(f,'ug');
  await f.locator('details[data-fold=ug-pool301][open]').waitFor({state:'attached'});
  await wait(600);
  const queued=await pages(f);
  if(!base){
    assert.equal(queued.at(-1),'ug');
    assert.ok(!queued.includes('box'),JSON.stringify(queued));
    assert.equal(await f.locator('details[data-fold=ug-pool301][open]').count(),1);
  }
  await open('find218');
  const search=f.locator('dialog[open] [data-tasks]');
  await search.waitFor({state:'visible'});
  await f.evaluate(()=>document.querySelector('dialog[open]').close());
  await open('wild:candy561');
  await until(f,'wild');
  await wait(900);
  // This native fixture has no synchronized wild counter. The separate
  // wild690 candy case exercises the same link with an eligible encounter.
  await f.locator('#wildcard').waitFor({state:'attached'});
  assert.doesNotMatch(await f.locator('main').innerText(),/这一页算的时候出错了/);
  console.log('jump',engine,page.viewportSize().width,script?'userscript':'extension',
    JSON.stringify({startup,cold,warm,manual,reopened,plain,queued}));
  assert.ok((await save())===input,'unexpected change in native save');
  assert.equal(await page.locator(tag).count(),1);
  if(!base){
    assert.deepEqual(startup,['rem']);
    assert.deepEqual([manual,reopened,plain],['lv','ug','home']);
  }
  await page.evaluate(()=>window.__pcpCloseForPause());
  await page.waitForSelector(tag,{state:'detached'});
}
(async()=>{
  const b=await pw[engine].launch({headless:true});
  try{for(const width of (process.env.WIDTH704||'390,820,1280').split(',').map(Number))await setup(b,width,check)}
  finally{await b.close()}
  console.log(base?'BASE':'PASS',engine,'JUMP693');
})().catch(e=>{console.error(e);process.exitCode=1});
