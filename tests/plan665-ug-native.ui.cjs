'use strict';
// The public client runs only in disposable contexts with all network requests intercepted.
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const {open}=require('./vx633-all-teamswitch-matrix.test.cjs');
const play=require(process.env.PCP_PLAYWRIGHT||'playwright');
async function check(browser,width,height){
  const page=await open(browser,width,height),engine=browser.browserType().name();
  try{
    const before=await page.evaluate(()=>{
      const a=client633,S=a.Game.S;
      window.screen633='underground';
      S.adv.unlocked=92;S.adv.badges=S.adv.badges.filter(x=>x!=='Maître Kalos');
      S.under.sent=7;S.under.extra=2;
      a.App.refresh=()=>a.Screens.underground.render();
      document.querySelector('#screen-raid').classList.remove('active');
      document.querySelector('#screen-underground').classList.add('active');
      a.Screens.underground.enter();a.Screens.underground.render();a.Game.save();
      window.blocked=[];
      document.addEventListener('click',e=>{
        if(e.target.closest('#evt-go,[data-ug-go],[data-batch8],[data-go425]')){
          blocked.push(e.type);e.preventDefault();e.stopImmediatePropagation();
        }
      },true);
      return [a.Underground.unlocked(),a.Game.regionDone('kalos'),S.under.sent];
    });
    assert.deepEqual(before,[true,false,7]);
    for(const f of require('../chrome/manifest.json').content_scripts[0].js)
      await page.addScriptTag({path:path.resolve(__dirname,'../chrome',f)});
    const selector=page.locator('[data-pcp-maximize] select').first();
    await selector.waitFor({state:'attached'});
    const mega=selector.locator('[value="mega"]');
    assert.equal(await mega.count(),1);
    assert(await mega.isEnabled());
    await selector.selectOption('mega');
    await page.waitForFunction(()=>store633.pcpUgGoal==='mega');
    await page.evaluate(()=>client633.App.refresh());
    await page.waitForFunction(()=>document.querySelector('[data-pcp-maximize] select')?.value==='mega');
    assert.equal(await selector.inputValue(),'mega');
    assert.doesNotMatch(await page.locator('[data-pcp-maximize]').first().innerText(),/卡洛斯通关后解锁至尊/);
    assert.deepEqual(await page.evaluate(()=>[blocked,client633.Game.S.under.sent,client633.Game.S.under.slots.length]),[[],7,0]);
    const bad=await page.evaluate(()=>Array.from(document.querySelectorAll('[data-pcp-maximize],[data-pcp-ug-route]')).filter(x=>x.clientWidth&&x.scrollWidth>x.clientWidth+2).map(n=>n.className));
    assert.deepEqual(bad,[]);
    if(process.env.PCP_QA_665){
      fs.mkdirSync(process.env.PCP_QA_665,{recursive:true});
      await selector.evaluate(n=>n.scrollIntoView({block:'center'}));
      await page.screenshot({path:path.join(process.env.PCP_QA_665,'native-'+engine+'-'+width+'.png')});
    }
    assert.deepEqual(page.errors,[]);
    console.log('PASS',engine,width,height,'pre-league goal selector, persistence, unchanged dispatch');
  }finally{await page.close()}
}
(async()=>{
  for(const engine of ['chromium','firefox']){
    const browser=await play[engine].launch({headless:true});
    try{for(const [w,h] of [[390,844],[820,1180],[1280,800]])await check(browser,w,h)}finally{await browser.close()}
  }
})().catch(e=>{console.error(e);process.exitCode=1});
