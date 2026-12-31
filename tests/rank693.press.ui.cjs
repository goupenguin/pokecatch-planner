'use strict';
// A native detail refresh can happen between pressing and releasing Rank.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const play=require(process.env.PCP_PLAYWRIGHT || 'playwright');
const {bootRealPage}=require('./frontend-e2e680.ui.cjs');
const game=process.env.FEED698_SOURCE && fs.readFileSync(process.env.FEED698_SOURCE,'utf8');
const feed='[data-pcp=feed503]',uid='m2a2b3c4d5';
const out=path.resolve(process.env.PCP_SHOTS||'dist/rank693');
fs.mkdirSync(out,{recursive:true});
async function check(browser,engine,width,kind){
  const touch=kind.startsWith('touch'),cancel=kind==='drag'||kind==='touchCancel';
  const {page,errors}=await bootRealPage(browser,{engine,width,height:({390:844,820:1180,1280:800})[width],
    hasTouch:touch,boxCount:28,slot1Lv:99,slot1Rank:3,stalledRank:'step'},game);
  try{
    await page.locator('#team-slots > .slot').nth(1).click();
    await page.locator(feed+':enabled').click();
    await page.locator(feed+'[data-state=rank]:enabled').waitFor();
    await page.evaluate(()=>{
      window.presses693=[];
      for(const ev of ['pointerdown','pointerup','click'])document.addEventListener(ev,e=>{
        const b=e.target.closest('button');
        presses693.push([e.type,b?.dataset.pcp||b?.className||e.target.tagName,e.isTrusted]);
      },true);
    });
    assert.equal(await page.locator('.rk-btn').count(),0);
    await page.locator(feed).scrollIntoViewIfNeeded();
    const {x,y,width:w,height:h}=await page.locator(feed).boundingBox(),cx=x+w/2,cy=y+h/2;
    const cdp=touch&&await page.context().newCDPSession(page);
    if(touch)await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:cx,y:cy,id:1}]});
    else{await page.mouse.move(cx,cy);await page.mouse.down()}
    await page.evaluate(()=>{for(const tick of window.ticks693)tick()});
    await page.locator('.rk-btn:enabled').waitFor({timeout:1200});
    await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(()=>done())))));
    const dy=Math.round((await page.locator(feed).boundingBox()).y-y);
    if(kind==='mouse')await page.screenshot({path:path.join(out,engine+'-'+width+'-press.png')});
    if(touch)await cdp.send('Input.dispatchTouchEvent',{type:cancel?'touchCancel':'touchEnd',touchPoints:[]});
    else{
      if(cancel)await page.mouse.move(cx,cy+85,{steps:4});
      await page.mouse.up();
    }
    await page.waitForTimeout(260);
    const result=await page.evaluate(uid=>({
      events:presses693,dialogs:document.querySelectorAll('.rk-modal').length,rank:real440.Game.getMon(uid).rank,
      doses:__doses680.length,writes:__illegalSaveWrites,locked:!!document.querySelector('.mon-modal')?.style.getPropertyValue('--pcp-feed-height')
    }),uid);
    console.log(engine,width,kind,'shift',dy,JSON.stringify(result));
    assert.equal(result.dialogs,cancel?0:1);
    assert(Math.abs(dy)<=1,'Rank moved under pointer by '+dy+'px');
    assert.equal(result.locked,false);
    assert.equal(result.rank,3);
    assert.equal(result.doses,1);
    assert.deepEqual(result.writes,[]);
    assert.equal(result.events.filter(([ev,name])=>ev==='click'&&name==='feed503').length,cancel?0:1);
    assert.equal(result.events.filter(([ev,name])=>ev==='click'&&name.includes('rk-btn')).length,cancel?0:1);
    if(cancel)return;
    await page.locator('.rk-modal .modal-actions button.ghost').click();
    await page.locator('.mon-modal .rk-btn:enabled').waitFor();
    assert.equal(await page.evaluate(uid=>real440.Game.getMon(uid).rank,uid),3);
  }finally{await page.close();assert.deepEqual(errors,[])}
}
(async()=>{
  for(const engine of process.env.ENGINE407?[process.env.ENGINE407]:['firefox','chromium']){
    const browser=await play[engine].launch({headless:true});
    try{
      for(const width of [1280,390,820]){
        const cases=['mouse'];
        if(width===820)cases.push('drag');
        if(engine==='chromium'&&width!==1280)cases.push('touch','touchCancel');
        for(const kind of cases){
          try{await check(browser,engine,width,kind)}
          catch(e){console.error('FAIL',engine,width,kind,e);process.exitCode=1}
        }
      }
    }finally{await browser.close()}
  }
})().catch(e=>{console.error(e);process.exitCode=1});
