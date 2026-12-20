'use strict';
const assert=require('node:assert/strict');
require('./native-fixture216.cjs')(async(page,errors)=>{
 const row=page.locator('[data-pcp=shift216]'),drawer=page.locator('#pcp-night216');
 const status=row.locator('[data-inspect216]'),cmd=k=>row.locator('[data-quick216="'+k+'"]');
 const state=()=>page.evaluate(()=>JSON.parse(sessionStorage.getItem('pcp-pilot-07')));
 const advance=async ms=>{
   await page.clock.fastForward(ms);
   await page.evaluate(()=>window.dispatchEvent(new Event('pcp-save-ready')));
 };
 await page.waitForFunction(()=>window.__pcpFastSave?.(['stats'])?.stats);
 await page.setViewportSize({width:280,height:640});
 const original=await page.evaluate(()=>{
   document.body.style.minHeight='2600px';scrollTo(0,410);
   return localStorage.getItem('gachamon-save-v1');
 });
 await cmd('start').click();await cmd('pause').waitFor();
 await status.click();await drawer.waitFor();
 assert(await drawer.locator('[name=goal216]').isVisible());
 await drawer.press('Escape');
 await cmd('pause').click();
 const before=await state();
 assert(before.interrupted&&!before.on);
 await advance(28805000);
 await cmd('start').waitFor();
 assert(!await cmd('resume').isVisible());
 assert.match(await status.innerText(),/已到点.*有进度 0分/);
 await status.evaluate(n=>n.click());
 assert(!await drawer.isVisible());
 for(const [width,height] of [[280,640],[760,360],[320,840]]){
   await page.setViewportSize({width,height});
   assert(await row.evaluate(n=>n.scrollWidth<=n.clientWidth+1));
   await status.click();
   await drawer.waitFor();
   const report=drawer.locator('[data-report216]');
   assert.match(await report.innerText(),/本轮到点.*有进度 0秒.*暂停或未核实 480分/);
   assert(await report.evaluate(n=>n.getBoundingClientRect().top>=0&&n.getBoundingClientRect().bottom<=innerHeight));
   assert(await drawer.locator('[data-balance216] + small').isVisible());
   assert.equal(await page.evaluate(()=>scrollY),410);
   await drawer.press('Escape');
 }
 assert.equal((await state()).start,before.start);
 assert.equal((await state()).end,before.end);
 await cmd('start').click();await cmd('pause').waitFor();
 await cmd('stop').click();await cmd('start').waitFor();
 await advance(9000);
 await status.click();
 assert.match(await drawer.locator('[data-report216]').innerText(),/本轮结束/);
 assert.equal(await page.locator('iframe').count(),0);
 assert.equal(await page.evaluate(()=>localStorage.getItem('gachamon-save-v1')),original);
 assert.deepEqual(errors,[]);
 console.log('PASS compact HUD status and report, frozen pause through deadline, manual stop, rotation and scroll');
},null,'2026-12-20T04:00:00+08:00').catch(e=>{console.error(e);process.exitCode=1});
