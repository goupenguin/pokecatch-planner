'use strict';
const assert=require('node:assert/strict');
const path=require('node:path');
const fs=require('node:fs');
const {chromium}=require(process.env.PCP_PLAYWRIGHT||'playwright');
const root=path.resolve(__dirname,'../chrome');
const raw={trainer:{id:88,since:2000},story:{unlocked:95,chapter:90},money:500000,
  mons:[248,635,445,448,150,376].map((id,i)=>({uid:'m'+i,id,level:82,rank:2})),items:{},mega:{g:{},s:{}}};
async function verify(browser,width,height){
  const page=await browser.newPage({viewport:{width,height}});
  page.setDefaultTimeout(8000);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>{
    const url=new URL(r.request().url()),file=path.resolve(root,'.'+decodeURIComponent(url.pathname));
    if(url.origin==='https://planner.test'&&file.startsWith(root+path.sep)&&fs.existsSync(file)&&fs.statSync(file).isFile())return r.fulfill({path:file});
    return r.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg"/>'});
  });
  await page.addInitScript(()=>{
    window.browser={runtime:{id:'sim630',getURL:x=>location.origin+'/'+x,getManifest:()=>({version:'6.2.1'}),onMessage:{addListener(){}},sendMessage:async()=>({})},
      storage:{onChanged:{addListener(){}},local:{get:async()=>({}),set:async()=>{},remove:async()=>{}}}};
    window.chrome=window.browser;
  });
  await page.goto('https://planner.test/planner.html');
  await page.waitForFunction(()=>window.PCP_APP?.data()?.boss);
  await page.evaluate(raw=>{
    window.PCMegaShinyGuide630=undefined;
    PCP_APP.setSnap(PCP.slim(raw),'local');
  },raw);
  await page.click('#tabs [data-t=raids]');
  const hub='.hub-nav567 [data-t=megashiny630]';
  assert.equal(await page.textContent(hub),'闪光攻略');
  assert.equal(await page.getAttribute(hub,'aria-label'),'传说超级闪光攻略');
  await page.click(hub);
  const guide=page.locator('#megashiny630-root');
  await guide.waitFor();
  assert.match(await guide.innerText(),/攻略还没加载好/);
  await page.evaluate(()=>{
    window.calls=0;
    window.PCMegaShinyGuide630={render(el,snap,D,C,opts){
      window.calls++;window.opts=opts;window.snap=snap;
      el.textContent=opts.nm(opts.selectedBid);
    }};
    PCP_APP.render();
  });
  await page.waitForFunction(()=>window.calls===1);
  await page.click('.hub-nav567 [data-t=raids]');
  await page.selectOption('#foe304','71501');
  await page.click('[data-mega630="71501"]');
  await page.waitForFunction(()=>window.calls===2);
  assert.equal(await page.evaluate(()=>opts.selectedBid),71501);
  await page.evaluate(raw=>{
    opts.onSelect(73831);
    PCP_APP.setSnap(PCP.slim({...raw,money:1000}),'local');
    PCP_APP.render();
  },raw);
  await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
  assert.deepEqual(await page.evaluate(()=>[calls,localStorage.getItem('pcp-bopen')]),[2,'73831']);
  async function checkLayout(){
    const shot=await page.screenshot();
    assert.equal(shot.readUInt32BE(16),width);
    assert.equal(shot.readUInt32BE(20),height);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  }
  await checkLayout();
  await page.evaluate(()=>opts.onOpenCalc(73831,[snap.mons[0]]));
  await page.waitForSelector('#bc584-root');
  assert.deepEqual(await page.evaluate(()=>{const s=PCBossCalc584._state;return [s.bid,s.mode,s.slots[0]?.uid]}),[73831,'chroma','m0']);
  await page.click(hub);
  await page.waitForFunction(()=>window.calls===3);
  assert.equal(await page.evaluate(()=>opts.selectedBid),73831);
  await page.evaluate(()=>{window.oldOpts=opts});
  await page.evaluate(raw=>PCP_APP.setSnap(PCP.slim({...raw,trainer:{id:99,since:2000}}),'local'),raw);
  await page.waitForFunction(()=>window.calls===4);
  assert.equal(await page.evaluate(()=>{
    oldOpts.onSelect(71501);
    oldOpts.onOpenCalc(71501,[]);
    return localStorage.getItem('pcp-bopen');
  }),'73831');
  await page.click('#tabs [data-t=ug]');
  await page.click('[data-fold=theory84] > summary');
  const zones=page.locator('[data-theo-ug]');
  await zones.first().waitFor();
  assert.equal(await zones.count(),12);
  assert.match(await page.innerText('[data-fold=theory84]'),/地下毕业配队 · 12 个主题/);
  await zones.evaluateAll(rows=>rows.forEach(row=>{row.open=true}));
  await page.waitForFunction(()=>document.querySelectorAll('[data-theo-ug][open]').length===12&&[...document.querySelectorAll('[data-theo-ug][open]')].every(el=>el.querySelector('h4')));
  assert.equal(await zones.locator('.slot.theo').count(),36);
  await checkLayout();
  assert.deepEqual(errors,[]);
  await page.close();
  console.log('PASS VX630D '+width+'x'+height+' fallback, selection, refresh, owner switch, chroma team, 12 underground themes');
}
(async()=>{
  for(const name of ['app','view140','vx570-ui','endgame-view565','boss-calc584','trade428','grad-view403','push425']){
    const src=fs.readFileSync(path.join(root,name+'.js'),'utf8');
    assert.doesNotMatch(src,/\r|设为对照基线|与基线持平|旧快照请|后台静默算完|实帧校验|成交单平均耗时|图鉴满配参考|已持有终极核心全毕业|本体与 Mega 分开统计/);
  }
  const browser=await chromium.launch();
  try{for(const [w,h] of [[390,844],[820,1180],[1280,800]])await verify(browser,w,h)}
  finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
