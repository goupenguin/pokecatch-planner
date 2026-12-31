'use strict';
// Exercise one native FIFO entry on the public offline client. No live account.
// The fixture starts with exactly ten tokens and blocks any second launch.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const setup=require('./heat515.ui.cjs'),play=require(process.env.PCP_PLAYWRIGHT||'playwright');
const engine=process.env.ENGINE407||'chromium';
process.env.PCP_CLIENT||='06354';
async function run(browser,width){
  await setup(browser,width,async p=>{
    p.setDefaultTimeout(13000);
    const center=async selector=>p.locator(selector).evaluate(el=>{
      const b=el.getBoundingClientRect(),x=b.x+b.width/2,y=b.y+b.height/2;
      return {x,y,visible:b.width>0&&b.height>0&&b.left>=0&&b.right<=innerWidth+1&&b.top>=0&&b.bottom<=innerHeight&&
        el.contains(document.elementFromPoint(x,y))};
    });
    const tap=async selector=>{
      const pt=await center(selector);assert.ok(pt.visible,selector+' '+JSON.stringify(pt));
      await p.touchscreen.tap(pt.x,pt.y);
    };
    await p.evaluate(()=>{
      real440.Game.S.adv.badges.push('Maître Kalos');
      if(!real440.Game.regionDone('kalos'))throw Error('pusher must be unlocked');
      real440.Game.save();
      visit515('underground');visit515('casino');
      document.querySelector('[data-cs-tab="push"]').click();
      window.launched717=0;
      document.addEventListener('click',e=>{if(e.target.closest('.cs-ulaunch'))launched717++},true);
      window.read717=()=>{
        const s=real440.Game.S,n=s.casino.n?.push||{};
        return {launches:launched717,count:n.coins||0,paid:n.paid||0,won:n.won||0,coins:s.items.coin||0};
      };
    });
    await p.locator('[data-go425]:enabled').waitFor();
    await p.locator('[data-aim440]').selectOption('direct');
    await p.waitForTimeout(450);
    for(const selector of ['[data-aim440]','[data-pcp-cs-toggle]','.cs-ulaunch','.cs-uqty','.cs-uauto']){
      const pt=await center(selector);
      assert.ok(pt.visible,selector+' '+JSON.stringify(pt));
    }
    assert.deepEqual(await p.evaluate(()=>read717()),{launches:0,count:0,paid:0,won:0,coins:10});
    if(width===390){
      const link=async locked=>{
        await p.evaluate(locked=>{
          const game=real440.Game;
          if(locked)game.S.link={side:'to'};else delete game.S.link;
          game.save();
          document.dispatchEvent(new Event('visibilitychange'));
        },locked);
        await p.waitForTimeout(1150);
      };
      await link(true);
      await tap('[data-go425]');
      await p.waitForTimeout(600);
      assert.equal((await p.evaluate(()=>read717())).launches,0);
      assert.match(await p.locator('[data-note425]').textContent(),/请核对训练家/);
      await link(false);
    }
    await tap('[data-go425]');
    await p.waitForFunction(()=>document.querySelector('[data-receipt570]')?.textContent.includes('回币率'));
    const info=await p.evaluate(()=>{
      const get=q=>document.querySelector(q);
      return {native:read717(),note:get('[data-note425]').textContent,receipt:get('[data-receipt570]').textContent,
        qty:get('.cs-uqty').textContent.trim(),cost:Number(get('.cs-ucost').textContent),visible:get('[data-receipt570]').scrollWidth<=get('[data-receipt570]').clientWidth+1};
    });
    assert.deepEqual(info.native,{launches:1,count:1,paid:10,won:0,coins:0});
    assert.equal(info.qty,'×1');assert.equal(info.cost,10);
    assert.ok(info.visible);
    assert.match(info.note,/投完了.*已投 1.*已扣 10.*净花 10/);
    assert.match(info.receipt,/投 1 枚.*扣 10.*回 0.*回币率 0%.*净花 10/);
    assert.ok(await p.locator('[data-note425]').isHidden());
    assert.ok((await center('.cs-ulaunch')).visible,'native launch covered after receipt');
    if(process.env.SHOTS717){
      fs.mkdirSync(process.env.SHOTS717,{recursive:true});
      await p.screenshot({path:path.join(process.env.SHOTS717,'native-'+engine+'-'+width+'.png')});
    }
    await tap('[data-receipt570] button');
    await p.waitForFunction(()=>!document.querySelector('[data-receipt570]'));
    assert.ok(await p.locator('[data-note425]').isVisible());
    await p.evaluate(()=>{
      const tab=name=>document.querySelector('[data-cs-tab="'+name+'"]').click();
      tab('slots');tab('push');
      if(document.getElementById('screen-casino').dataset.tab!=='push')throw Error('native push tab did not reopen');
      window.dispatchEvent(new Event('pcp-save-ready'));
    });
    await p.waitForTimeout(1100);
    assert.deepEqual(await p.evaluate(()=>read717()),info.native);
    assert.equal(await p.locator('[data-go425]').count(),1);
    assert.equal(await p.locator('[data-receipt570]').count(),0);
    console.log('PASS native push',require('./client673.cjs').selected.version,engine,width,JSON.stringify(info.native));
  },null,null,{oneOfflinePush:true});
}
(async()=>{
  const browser=await play[engine].launch({headless:true});
  try{for(const width of [390,820,1280])if(!process.env.VIEW717||+process.env.VIEW717===width)await run(browser,width)}
  finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
