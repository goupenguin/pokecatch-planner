'use strict';
// Exercise the actual 4.0.1 overlay writers, without starting their global timers.
const assert = require('node:assert/strict');
const page407 = require('./page407.cjs');

async function run(economy) {
  await page407(async (page, errors) => {
    for (const file of ['boss-hud','auto-team-frames'])
      await page.addScriptTag({path:'src/content/'+file+'.js'});
    await page.evaluate(async () => {
      mock.eventTeams.candy = [4,5,9,11,13,16];
      mock.eventTeams.bloc = [...mock.eventTeams.candy,17,18,19,20];
      mock.eventTeams[486] = mock.eventTeams.candy.slice();
      store161();
      await browser.storage.local.set({pcpSnap:PCP.slim(mock),pcpRem:{mark:true,bossTip:true}});
      document.body.insertAdjacentHTML('afterbegin', '<style>.evt-pick-back.open{position:fixed;inset:0;display:flex;z-index:60;margin:0!important}.evt-pick{width:100%;background:#222;color:white}.toasts{position:fixed;top:16px;z-index:60;pointer-events:none}</style>'+
        '<section id="screen-raid" class="active"></section><div id="toasts" class="toasts"><div class="toast reward"><span>获得糖果</span></div></div>');
      picker.querySelector('.evt-pick').insertAdjacentHTML('beforeend',
        '<div class="evt-foot" id="evt-foot"></div><p class="evt-hint">拖动宝可梦调整顺序</p>');
      window.show456 = kind => {
        const title = {candy:'糖果工厂',bloc:'宝可方块首领',486:'队伍 对 雷吉奇卡斯'}[kind];
        picker.querySelector('#evt-pick-head').innerHTML =
          '<span class="evt-leg">'+(kind==='486'?'<img data-id="486">剩余 2 次 · 捕捉 20%':'<img alt="">')+
          '</span><h2>'+title+'</h2>'+(kind==='candy'?'<span class="type" data-type="rock"></span>':'');
        picker.querySelector('#evt-team').innerHTML = mock.eventTeams[kind].map(uid =>
          '<div class="slot filled" data-uid="'+uid+'">'+uid+'</div>').join('');
        picker.querySelector('#evt-foot').textContent = title+'原生说明';
        picker.className = 'evt-pick-back open';
      };
      window.legacy456=()=>PCP_BOSS_HUD.summarize({boss:{name:'雷吉奇卡斯',catchProb:.2}});
      legacy456();
      window.legacyClicks=0;
      picker.addEventListener('click',e=>{if(e.target.closest('[data-uid]'))legacyClicks++},true);
    });
    const strip=page.locator('#pcp-boss-hud-strip[data-pcp-owner="boss-hud"]');
    assert.equal(await strip.innerText(),'雷吉奇卡斯 · 捕捉 20%');
    assert.ok(await strip.isVisible());
    const leaks = [];
    for (const kind of ['candy','bloc','486']) {
      await page.evaluate(k => show456(k),kind);
      await page.waitForSelector(economy?'#evt-pick.open':'.pm-chip');
      if (kind==='bloc') await page.evaluate(() => legacy456());
      await page.waitForTimeout(350);
      assert.equal(await page.locator('#evt-team .filled').count(),kind==='bloc'?10:6);
      assert.equal(await page.locator('#evt-foot').innerText(),(await page.locator('#evt-pick-head h2').innerText())+'原生说明');
      assert.ok(await page.locator('#evt-foot').isVisible() && await page.locator('.evt-hint').isVisible());
      assert.ok(await page.locator('#toasts .reward').isVisible());
      if (kind==='486') {
        assert.equal(await page.locator('.evt-leg').innerText(),'剩余 2 次 · 捕捉 20%');
        assert.ok(await page.locator('.evt-leg').isVisible());
      } else {
        const visible = await page.locator('#evt-pick,.pm-chip,[data-pcp=bosstip],#pcp-boss-hud-strip,#toasts .toast').evaluateAll(nodes =>
          nodes.filter(n=>n.checkVisibility({opacityProperty:true,visibilityProperty:true})).map(n=>n.innerText));
        if (visible.some(t=>/捕捉\s*20\s*%/.test(t))) leaks.push(kind);
        assert.equal(await page.evaluate(()=>{
          const current=document.querySelector('.pm-chip');
          PCP_AUTO_TEAM_FRAMES.markFrames([{uid:'4'}],['4'],{force:true});
          return !!current&&current.isConnected;
        }),true,'4.0.1 cleared the current picker');
        assert.equal(await page.locator('[data-pcp=mark] .pm-box:visible').count(),0);
        await page.evaluate(()=>{
          PCP_AUTO_TEAM_FRAMES.tryAutoSwitch({team:[]},['1','2']);
          picker.querySelector('.pc-cell[data-uid="1"]').click();
        });
        assert.equal(await page.evaluate(()=>legacyClicks),0,'legacy programmatic click');
        assert.equal(await strip.isVisible(),false);
        assert.equal(await page.locator('#evt-foot').innerText(),(await page.locator('#evt-pick-head h2').innerText())+'原生说明');
        assert.equal(await page.locator('#evt-pick [data-pcp=feed503],#evt-pick [data-pcp=candy-green]').count(),0);
      }
      await page.evaluate(()=>picker.classList.remove('open'));
      await page.waitForFunction(()=>!document.querySelector('.pm-chip'));
      assert.ok(await strip.isVisible(),'closing restores the previous screen');
    }
    assert.deepEqual(errors,[]);
    assert.deepEqual(leaks,[], 'Visible legacy boss strip in '+leaks.join(', ')+' economy='+economy);
    console.log('PASS 4.0.1 coexistence, economy='+economy);
  },{economy});
}
(async()=>{for(const economy of [false,true])try{await run(economy)}catch(e){console.error(e);process.exitCode=1}})();
