'use strict';
const assert=require('node:assert/strict');
const play=require(process.env.PCP_PLAYWRIGHT||'playwright');
(async()=>{
  const browser=await play[process.env.ENGINE407||'chromium'].launch({headless:true});
  try{
    const page=await browser.newPage({hasTouch:true});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.setContent('<style>*{box-sizing:border-box}body{margin:0}section{width:min(620px,100vw - 62px);padding:5px 6px;border:1px solid;font:12px/1.5 system-ui;overflow-wrap:anywhere}</style>'+
      '<main id="screen-casino" class="active" data-tab="push"><span id="cs-sum"><b>200,000</b></span>'+
      '<div class="cs-push"><button class="cs-uauto" aria-pressed="false"></button><button class="cs-uqty">×1</button><button class="cs-ulaunch"><b class="cs-ucost">10</b></button></div>'+
      '<section data-game425="push"><div></div></section></main>');
    await page.addScriptTag({path:'chrome/core.js'});
    await page.addScriptTag({path:'chrome/push425.js'});
    await page.evaluate(()=>{
      const screen=document.querySelector('main'),box=screen.querySelector('section');
      const s={seed:{since:1,id:2},casino:{coins:200000,push:{played:350,paid:3500,won:120,gg:49,mc:3299,k:3}},story:{unlocked:48}};
      const forecast=PCP.pushForecast426(box.lastElementChild);
      forecast.update(s,{});
      window.fires=0;
      screen.querySelector('.cs-ulaunch').onclick=()=>fires++;
      window.controller=PCP.push425({screen,box,owner:'example',forecast,guard:()=>'',snapshot:()=>s.casino,refresh:()=>{}});
    });
    const toggle=page.locator('[data-pcp-cs-toggle]');
    for(const width of [320,360,375,390,412,430,540,820,1280]){
      await page.setViewportSize({width,height:844});
      const verify=async()=>page.evaluate(()=>{
        const box=document.querySelector('section');
        const row=Array.from(box.querySelectorAll('input,button,select')).filter(x=>x.getClientRects().length).map(x=>{
          const r=x.getBoundingClientRect();
          return [r.top,r.width,r.height,x.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))];
        });
        const active=box.querySelector('[data-budget474]').hidden;
        const bands=new Set(row.map(([y])=>Math.round(y)));
        return box.scrollWidth<=box.clientWidth+1&&row.length===(active?3:7)&&bands.size<=2&&
          (active||row.slice(0,4).every(([y])=>Math.abs(y-row[0][0])<=2))&&
          row.every(([,w,h,hit])=>w>=36&&h>=40&&hit)&&!box.querySelector('input:not([type=hidden])');
      });
      assert(await verify(),'fit '+width);
      await toggle.tap();assert.equal(await toggle.getAttribute('aria-expanded'),'true');
      assert(await page.locator('[data-awards426]').isVisible());assert(await verify(),'open '+width);
      await toggle.tap();assert.equal(await toggle.getAttribute('aria-expanded'),'false');
      await page.evaluate(()=>{
        document.querySelector('[data-all425]').click();
        document.querySelector('[data-go425]').click();
      });
      assert(await verify(),'active '+width);
      await page.locator('[data-stop425]').tap();
      assert(await verify(),'stopped '+width);
    }
    assert.equal(await page.evaluate(()=>{controller.destroy();return fires}),0);
    assert.equal(await page.locator('[data-push425], [data-pcp-cs-toggle]').count(),0);
    assert.deepEqual(errors,[]);
    console.log('PASS 437 / 9 widths, touch targets, one percentage row, at most two action rows, awards, max, stop, teardown, zero launches');
  }finally{await browser.close()}
})().catch(e=>{console.error(e.stack?.slice(0,430));process.exitCode=1});
