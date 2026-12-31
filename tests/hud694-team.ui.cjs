'use strict';
// Local 0.6.354 game, synthetic team. The normal HUD is enabled and untouched.
const assert=require('node:assert/strict'),path=require('node:path');
const setup=require('./heat515.ui.cjs'),play=require(process.env.PCP_PLAYWRIGHT||'playwright');
const hud='[data-pcp=minbar]',quick='[data-qtab679=surplus]';
const settle=page=>page.waitForTimeout(350); // Includes the native 150 ms mini-team transition.
async function check(browser,width){
  const engine=browser.browserType().name();
  await setup(browser,width,async page=>{
    const bar=page.locator(hud),button=page.locator(quick);
    const pref=()=>page.evaluate(()=>localStorage.getItem('pcpHudMini'));
    const shot=name=>page.screenshot({path:path.join('dist','hud694-'+engine+'-'+width+'-'+name+'.png')});
    await button.waitFor({state:'attached'});await bar.waitFor({state:'visible'});await settle(page);
    const snapshots=async(label,points)=>{
      const hit=await page.evaluate(({hud,points})=>{
        const bar=document.querySelector(hud),b=bar.getBoundingClientRect();
        const failed=[];
        for(const key of points){
          const elements=document.querySelectorAll(key);
          if(!elements.length)failed.push('missing '+key);
          for(const el of elements){
            const r=el.getBoundingClientRect();
            if(!r.width||!r.height||r.bottom<=0||r.top>=innerHeight)continue;
            if(r.top<b.bottom&&r.bottom>b.top&&r.left<b.right&&r.right>b.left)failed.push([key,r.x,r.y,r.width,r.height]);
          }
        }
        return {failed,rect:[b.x,b.y,b.width,b.height],mini:bar.classList.contains('mini'),lights:bar.querySelectorAll('[data-pcp=hud-tl]').length};
      },{hud,points});
      assert.deepEqual(hit.failed,[],engine+' '+width+' '+label+' '+JSON.stringify(hit));
      assert.ok(hit.mini&&hit.lights===3&&hit.rect[0]>=0&&hit.rect[0]+hit.rect[2]<=page.viewportSize().width,JSON.stringify(hit));
      return hit.rect;
    };
    const top=['#topbar #trainer-btn','#topbar .tb-acts','#topbar > :not(.tb-sep)'];
    const controls=['#team-sum','#team-slots > .slot','[data-pcp=team-eta]'];
    const start=await snapshots('initial',[...top,...controls,'#pc-search',quick]);
    assert.equal(await pref(),null);await shot('start');
    await button.scrollIntoViewIfNeeded();await settle(page);
    const target=await button.evaluate(el=>{
      const r=el.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;
      return {x,y,owned:el.contains(document.elementFromPoint(x,y))};
    });
    assert.ok(target.owned,'native pointer must reach the quick filter before the click');
    await page.touchscreen.tap(target.x,target.y);await settle(page);
    assert.equal(await button.getAttribute('aria-pressed'),'true');
    await snapshots('open',[...top,'#pc-search',quick,'.pcp-q679-tray']);
    await page.evaluate(()=>scrollTo(0,980));await page.locator('#team-mini.show').waitFor({state:'visible'});
    await settle(page);
    await snapshots('sticky',[...top,'#team-mini.show','#pc-search',quick,'.pcp-q679-tray']);
    await shot('sticky');
    // A real tap while the native mini team and search row are both sticky.
    await page.locator('[data-qtab679=train]').tap();
    await page.waitForFunction(()=>document.querySelectorAll('[data-quid679]').length>0);
    assert.ok(await page.locator('[data-quid679]').count()<=36);
    await page.locator('[data-quid679]').first().tap();
    assert.ok((await page.locator('#pc-search').inputValue()).length>0);
    await page.locator('[data-qtab679=clear]').tap();
    assert.equal(await page.locator('#pc-search').inputValue(),'');
    await page.evaluate(()=>scrollTo(0,0));await settle(page);
    assert.deepEqual(await snapshots('return',[...top,...controls]),start);
    const saved=await page.evaluate(async()=>{
      const b=document.querySelector('[data-pcp=minbar]'),pos=()=>[b.style.left,b.style.top,document.body.style.getPropertyValue('--pcp-gap694')];
      const before=pos(),observer=new MutationObserver(()=>{});
      observer.observe(b,{attributes:true,attributeFilter:['style']});
      for(let i=0;i<16;i++)window.dispatchEvent(new Event('pcp-save-ready'));
      const writes=observer.takeRecords().length;observer.disconnect();
      return {before,after:pos(),writes};
    });
    assert.deepEqual(saved.before,saved.after);assert.equal(saved.writes,0);
    await bar.locator('.pcp-mini-time').tap();await settle(page);
    assert.equal(await bar.evaluate(el=>el.classList.contains('mini')),false);
    await page.evaluate(()=>{real440.Screens.team.render();for(let n=0;n<5;n++)dispatchEvent(new Event('pcp-save-ready'))});
    await settle(page);
    assert.equal(await bar.evaluate(el=>el.classList.contains('mini')),false,'do not collapse a manual expansion');
    await bar.locator('[data-pcp=hud-tl]').first().tap();await settle(page);
    assert.equal(await pref(),null,'temporary controls do not rewrite preferences');
    await page.evaluate(()=>document.getElementById('screen-team').classList.remove('active'));
    await settle(page);
    assert.equal(await bar.evaluate(el=>el.classList.contains('mini')),false,'restore original size on exit');
    assert.equal(await page.evaluate(()=>document.body.hasAttribute('data-pcp-dock694')),false);
    await page.evaluate(()=>document.getElementById('screen-team').classList.add('active'));await settle(page);
    await snapshots('re-enter',[...top,...controls]);
    if(width===390){
      await page.setViewportSize({width:820,height:1180});await settle(page);
      await snapshots('rotate',[...top,...controls,quick]);
      assert.equal(await page.evaluate(()=>document.body.hasAttribute('data-pcp-dock694')),false);
      await page.setViewportSize({width:390,height:844});await settle(page);
      await snapshots('rotate back',[...top,...controls]);
    }
    // A narrow top bar moves the mini HUD below the bar. It needs a
    // reserved strip on every game-centre tab, including the first paint.
    await page.evaluate(()=>{
      real440.Game.S.adv.badges.push('Maître Kalos');
      if(real440.CoinPusher3D)real440.CoinPusher3D.webgl=()=>false;
      real440.Game.save();scrollTo(0,0);visit515('casino');
    });
    await page.locator('#cs-name').waitFor({state:'visible'});
    for(const tab of ['slots','pachi','push','shop']){
      const btn=page.locator('[data-cs-tab="'+tab+'"]');
      await btn.tap();await settle(page);
      await snapshots('casino '+tab,[...top,'#screen-casino .map-head','#cs-name','#cs-sum','#screen-casino .cs-tabs button']);
      assert.equal(await page.locator('#screen-casino').getAttribute('data-tab'),tab);
    }
    await shot('casino');
    console.log('PASS HUD694',engine,width,'quick, sticky, search, restore, casino tabs, 16 saves no style writes');
  });
}
(async()=>{
  for(const engine of process.env.ENGINE407?[process.env.ENGINE407]:['chromium','firefox']){
    const browser=await play[engine].launch({headless:true});
    try{
      for(const width of [390,820,1280])await check(browser,width);
      await setup(browser,390,async page=>{
        await page.locator(quick).waitFor({state:'attached'});await settle(page);
        const point=await page.locator(hud).boundingBox();
        assert.equal(point.x,24);assert.equal(point.y,320);
        assert.equal(await page.evaluate(()=>document.body.hasAttribute('data-pcp-dock694')),false);
        console.log('PASS HUD694',engine,'manual position retained');
      },page=>page.evaluate(()=>{
        localStorage.setItem('pcpHudMini','1');
        return browser.storage.local.set({pcpToastPos:{x:24,y:320}});
      }));
    }finally{await browser.close()}
  }
})().catch(err=>{console.error(err);process.exitCode=1});
