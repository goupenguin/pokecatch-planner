'use strict';
// Native offline picker. Keep the same six slots on a second visit.
const assert=require('node:assert/strict'),{setup}=require('./friends472.ui.cjs');
const play=require(process.env.PCP_PLAYWRIGHT||'playwright'),engine=process.env.ENGINE407||'chromium';
async function run(browser,change){
  const {page,state,errors}=await setup(browser,'legend',390,'defer');
  try{
    const wait=()=>page.waitForFunction(()=>document.querySelector('[data-friend472]')&&!document.querySelector('[data-friend472]').textContent.includes('正在'),null,{timeout:17000});
    await wait();
    const before=await state();
    assert.equal(before[0].length,6);
    assert.equal(before[0].filter(x=>x.startsWith('f:')).length,1);
    await page.locator('#evt-pick [data-evt-close]').first().click();
    await page.locator('#evt-pick.open').waitFor({state:'detached'});
    await page.waitForTimeout(450);
    await page.locator('#try472').click();
    await page.waitForFunction(()=>comparisons>=2);
    const gesturesBefore=await page.evaluate(()=>gestures);
    await page.evaluate(change=>{
      if(!change)return;
      const k=real440.CONFIG.SAVE_KEY,s=JSON.parse(localStorage.getItem(k));
      const id=s.eventTeams['zone:150'].find(u=>u.startsWith('f:'));
      if(change==='used')s.fl.used[id]=1;
      if(change==='copy')s.fl.copies[id].level--;
      if(change==='switch')s.trainer.id++;
      localStorage.setItem(k,JSON.stringify(s));
    },change);
    if(change==='switch'){
      // Rebinding the save can discard the entire stale picker controller.
      await page.waitForTimeout(2300);
    }else await wait();
    const text=await page.evaluate(()=>document.querySelector('[data-friend472]')?.textContent||'');
    if(change!=='switch')assert(text);
    assert.doesNotMatch(text,/正在/);
    if(change)assert.doesNotMatch(text,/已核对|优势不足|已借入/);
    else assert.match(text,/已核对|优势不足|异色捕捉/);
    assert.deepEqual(await state(),before);
    assert.equal(await page.evaluate(()=>gestures),gesturesBefore);
    assert.deepEqual(errors,[]);
    console.log('PASS',engine,change||'same',text);
  }finally{await page.close()}
}
(async()=>{
  const browser=await play[engine].launch({headless:true});
  try{for(const change of process.argv[2]?[process.argv[2]]:['','copy','used','switch'])await run(browser,change)}
  finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
