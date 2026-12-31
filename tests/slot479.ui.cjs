'use strict';
// Native picker with delayed synthetic saves. No live account or requests.
const {setup}=require('./friends472.ui.cjs');
const assert=require('node:assert/strict'),play=require(process.env.PCP_PLAYWRIGHT||'playwright');
const width=Number(process.argv[2]||390),engine=process.env.ENGINE407||'chromium';
(async()=>{
 const browser=await play[engine].launch({headless:true});
 try{
  for(const action of (process.argv[3]||'friend,quick,slow,manual,close,owner,shiny,timeout').split(',')){
    const fixture=action==='friend'?{}:{solo:true,saveOnDrop:true,saveDelay:action==='quick'?90:action==='timeout'?2400:420};
    const {page,errors,state}=await setup(browser,'under',width,'',{...fixture,current:!!process.env.PCP_CLIENT});
    try{
      const pick=page.locator('#evt-pick.open'),chip=page.locator('[data-pcp=picker-marks] .pm-chip');
      const snapshot=()=>page.evaluate(()=>[...document.querySelectorAll('#evt-team >.slot[data-uid]')].map(x=>x.dataset.uid).filter(Boolean));
      if(action==='friend'){
        await page.waitForFunction(()=>document.querySelector('[data-friend472]')?.textContent.includes('未出发'),null,{timeout:28000});
        const room=()=>page.evaluate(()=>document.getElementById('evt-pick').style.getPropertyValue('--pcp-room'));
        const before=await room();
        assert(before);
        await pick.locator('[data-tab=lend]').tap();
        await pick.locator('[data-tab=lend].on').waitFor({timeout:1700});
        await page.waitForTimeout(400);
        assert.equal(await room(),before);
        await pick.locator('[data-evt-close]').first().tap();
        await pick.waitFor({state:'hidden',timeout:1700});
      }else{
        await page.waitForFunction(()=>window.drop479===1,null,{timeout:17000});
        if(action==='manual')await pick.locator('#evt-search').tap();
        if(action==='close')await pick.locator('[data-evt-close]').first().tap();
        if(action==='owner'||action==='shiny')await page.evaluate(action=>{
          const g=real440.Game;
          if(action==='owner')g.S.trainer.id++;
          else g.S.adv.battle={kind:'wild',wk:7,enemies:[{uid:'enemy',id:25,shiny:true,hp:90}]};
          g.save();
        },action);
        if(['quick','slow'].includes(action)){
          await page.waitForFunction(()=>document.querySelector('.pm-chip')?.textContent.includes('尚未出发'),null,{timeout:9000});
          assert.equal(await page.evaluate(()=>window.drop479),3,action);
          const [actual,saved]=await state();
          assert.equal(actual.length,3);assert.deepEqual(await snapshot(),actual);assert.deepEqual(actual,saved);
        }else{
          await page.waitForTimeout(action==='timeout'?2900:1200);
          assert.equal(await page.evaluate(()=>window.drop479),1,action);
          const [actual,saved]=await state();
          assert.equal(actual.length,1,action);assert.deepEqual(actual,saved);
          if(action==='timeout')assert.match(await chip.textContent(),/超时/);
        }
      }
      assert.equal((await state())[2],0);assert.deepEqual(errors,[]);
      console.log('PASS',engine,width,action);
    }catch(e){
      console.error('FAIL',action,await page.evaluate(()=>[window.drop479,document.querySelector('.pm-chip')?.textContent,gestures]),errors);
      throw e;
    }finally{await page.close()}
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
