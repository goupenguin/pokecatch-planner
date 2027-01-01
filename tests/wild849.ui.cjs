'use strict';
// Use actual planner buttons. All data is synthetic, the fixture blocks save writes.
const assert=require('node:assert/strict'),path=require('node:path');
const pw=require(process.env.PCP_PLAYWRIGHT||'playwright'),openWild=require('./wild690.ui.cjs');
const engine=process.env.ENGINE407||'chromium',shots=process.env.PCP_SHOTS;
const base=process.env.MEASURE849==='1';
async function check(browser,width,height){
  const {page,errors,fixture,loc,tap}=await openWild(browser,width,height);
  const first='.ws-lead [data-wq-add]',follow='[data-ws-follow]',next=follow+' [data-wq-add]';
  const q=()=>page.evaluate(()=>testStore.pcpWildLockQueue?.items||[]);
  const counts=()=>page.evaluate(()=>({...work849}));
  const wait=s=>loc(s).waitFor();
  const pic=async name=>{if(shots)await page.screenshot({path:path.join(shots,'follow-'+engine+'-'+width+'-'+name+'.png')})};
  try{
    await fixture('new');
    await page.evaluate(()=>{
      window.work849={ranks:0,regions:0,clicks:0};
      for(const [name,key] of [['wildPicks690','ranks'],['predictWildRegions','regions']]){
        const original=PCP[name];PCP[name]=function(...a){
          work849[key]++;
          const result=original.apply(this,a);
          if(key==='ranks'&&result.length){
            const {entry:m,part,id,region}=result[0];
            window.recommend849={ci:m.ci,part,nm:m.nm,label:m.label,reg:region.reg,formId:id,at:region.next.at};
          }
          return result;
        };
      }
      document.addEventListener('click',e=>{if(e.isTrusted)work849.clicks++},true);
    });
    await tap('[data-t=wild]:visible');await wait(first);
    const initial=await counts();assert.equal(initial.ranks,1);assert.equal(initial.regions,7);
    await tap(first);await wait('.wq-row.active');await wait('[data-ws-first] [data-wperiod="1"]');
    const [one]=await q();assert.equal(one.at,5034);assert.equal(one.formId,83);
    const before=await counts();
    await pic('booked');
    if(base){
      await tap('[data-ws-first] [data-wperiod="1"]');await wait('#ws-sort');
      await tap('.wild-grid [data-wq-add]');await wait('.ws-board');
      assert.equal((await q()).length,2);
      console.log('BASE',engine,width,'second booking', (await counts()).clicks-before.clicks,'taps',before);return;
    }
    assert.equal(await page.locator(next).count(),1,'missing next recommendation');
    const info=await loc(follow).evaluate(n=>{
      const btn=n.querySelector('[data-wq-add]'),r=btn.getBoundingClientRect();
      return {id:+n.dataset.wid,t:+n.dataset.hitPeriod,at:+n.dataset.wsFollow,
        visible:r.x>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight&&btn.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)),
        spill:n.scrollWidth-n.clientWidth};
    });
    assert(info.visible&&info.spill<=1);assert.equal(info.t,1);assert.equal(info.at,6021);
    assert.equal(+await loc('.ws-board [data-wperiod="1"] [data-ws-preview]').getAttribute('data-ws-preview'),info.id);
    assert.match(await loc(follow).innerText(),/第 2 期.*还差 1017 只/s);
    assert.match(await loc(next).innerText(),/预约.+/);
    const expected=await page.evaluate(()=>recommend849);
    assert.equal(info.id,expected.formId);assert.equal(info.at,expected.at);
    const display=await loc(follow).innerText();
    assert(display.includes(expected.label+' · 第 '+expected.part+' 段'),display);
    for(const state of await page.locator('.ws-board [data-state=free] .ws-state').all()){
      assert(await state.evaluate(n=>n.offsetHeight<=parseFloat(getComputedStyle(n).lineHeight)+1&&n.scrollWidth<=n.clientWidth+1),'free status wraps');
    }
    assert.equal(before.regions,initial.regions,'recalculated region previews on first booking');
    assert.equal(before.ranks-initial.ranks,1,'rank only one free period');
    await page.waitForTimeout(320);
    assert.deepEqual(await counts(),before,'idle recommendation work');
    await tap(next);await wait('.ws-board [data-wperiod="1"][data-state="booked"]');
    const booked=await q(),after=await counts();
    assert.equal(after.clicks-before.clicks,1);
    assert.equal(booked.length,2);assert.deepEqual(booked.map(it=>it.at),[5034,6021]);
    assert.equal(booked[0].uid,one.uid);
    for(const [key,value] of Object.entries(expected))assert.equal(booked[1][key],value,'booked '+key);
    assert.equal(booked[1].requireCatch505,true);assert(!booked[1].normal506&&!booked[1].smart690);
    assert.equal(after.regions,initial.regions);assert(after.ranks-before.ranks<=1);
    assert.equal(+await loc(follow).getAttribute('data-hit-period'),5,'skip non-catchable periods');
    assert.equal(await page.locator('[data-wq-toast]').count(),0,'duplicated receipt');
    assert.match(await loc('[data-ws-booked]').innerText(),/已排/);
    await pic('two');
    await tap(follow+' [data-wperiod]');await wait('#ws-sort');
    assert.equal(await loc('.ws-period [aria-pressed=true]').getAttribute('data-wperiod'),'5');
    assert.equal(await page.locator(follow).count(),0);
    assert.deepEqual(await q(),booked,'viewing alternatives changed queue');
    await tap('[data-ws-home]');await wait('.ws-board');
    await tap('[data-ws-toggle=ws-queue]');await wait('#ws-queue .wq-row');
    assert.equal(await page.locator(follow).count(),0);assert.deepEqual(await q(),booked);
    await tap('[data-ws-toggle=ws-queue]');await wait('.ws-board');
    await tap('.ws-board [data-wperiod="0"]');await wait('[data-ws-booked]');
    assert.equal(await page.locator(follow).count(),0,'manual view unexpectedly books another period');
    await tap('[data-ws-home]');await wait('.ws-board');
    await page.fill('#wild-search','大葱鸭');await page.waitForTimeout(330);
    assert.equal(await page.locator(follow).count(),0,'recommendation covered search');
    await page.fill('#wild-search','');
    await page.evaluate(()=>{
      const s={...current690,capture505:{...current690.capture505,shiny:false},huntCapture:false};
      PCP_APP.setSnap(s,'manual');
    });
    await wait('.ws-empty');assert.match(await loc('.ws-empty').innerText(),/异色捕捉/);
    assert.equal(await page.locator('[data-ws-follow],[data-wq-add]').count(),0);
    assert.deepEqual(await q(),booked,'shiny off changed previous orders');
    for(const kind of ['full','off']){
      await fixture(kind);await wait('.ws-empty');
      assert.match(await loc('.ws-empty').innerText(),kind==='full'?/仓库已满/:/已关闭捕捉/);
      assert.deepEqual(await q(),booked,'blocked state changed existing orders');
      assert.equal(await page.locator(follow).count(),0);assert.equal(await page.locator('[data-wq-add]').count(),0);
    }
    await fixture('other');await page.waitForTimeout(330);
    assert.equal(await page.locator('[data-ws-follow],.wq-row.active,[data-ws-booked]').count(),0,'stale reservations after switch');
    assert.equal(await page.evaluate(()=>saveWrites),0);assert.deepEqual(errors,[]);
    console.log('PASS',engine,width,'second booking 1 tap, form',info.id,initial,before,after);
  }finally{await page.close()}
}
(async()=>{
  const browser=await pw[engine].launch({headless:true});
  try{for(const pair of [[390,844],[820,1180],[1280,800]])await check(browser,...pair)}
  finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
