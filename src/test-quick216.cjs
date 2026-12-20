'use strict';
const assert=require('node:assert/strict');
global.self=global;require('./core.js');
const owner=PCP.ugOwner({seed:{since:123,id:45}});
require('./native-fixture216.cjs')(async(page,errors)=>{
 const row=page.locator('[data-pcp=minbar] [data-pcp=shift216]');
 const cmd=k=>row.locator('[data-quick216="'+k+'"]');
 const session=()=>page.evaluate(()=>JSON.parse(sessionStorage.getItem('pcp-pilot-07')));
 const drawer=page.locator('#pcp-night216'),open=page.locator('[data-pcp=hud-night]');
 const unplanned=async()=>{
   assert.equal(await page.locator('iframe').count(),0);
   assert(!await drawer.evaluate(d=>d.open));
   assert.equal(await row.count(),1);
   assert.equal(await page.evaluate(()=>scrollY),410);
 };
 await page.waitForFunction(()=>window.__pcpFastSave?.(['stats'])?.stats);
 const save=await page.evaluate(async owner=>{
   document.body.style.minHeight='2400px';scrollTo(0,410);
   await window.browser.storage.local.set({['pcp.schedule216.'+owner]:{tasks:['home','xp'],minutes:60}});
   return localStorage.getItem('gachamon-save-v1');
 },owner);
 await cmd('start').waitFor();
 await cmd('start').evaluate(b=>b.click());assert.equal(await session(),null);
 const delay=async()=>page.evaluate(()=>{
   const api=window.browser.storage.local,get=api.get;
   window.release216=null;
   api.get=k=>Array.isArray(k)&&k.some(name=>name.startsWith('pcp.schedule216.'))?new Promise(resolve=>{
     window.release216=()=>{api.get=get;resolve({})}
   }):get(k);
 });
 // A game modal hides the HUD. Open it between the real click and the
 // async preferences receipt, then verify the start was refused.
 await delay();await cmd('start').click();
 await page.waitForFunction(()=>window.release216);
 await page.locator('#modal-root').evaluate(n=>{n.className='open';window.release216()});
 assert(!await row.isVisible());assert.equal(await session(),null);
 await page.locator('#modal-root').evaluate(n=>n.className='');
 assert.match(await row.innerText(),/弹窗/);
 await delay();
 await cmd('start').click();
 await page.waitForFunction(()=>window.release216);
 await cmd('cancel').click();
 await page.evaluate(()=>window.release216());
 assert.equal(await session(),null);
 await unplanned();
 const start=await page.evaluate(()=>Date.now());
 await cmd('start').click();
 await cmd('pause').waitFor();
 const s=await session();
 assert(s.on&&s.saved216&&s.start>=start&&s.end-s.start===28800000&&s.minutes===60);
 assert.deepEqual(s.tasks,['home','xp']);
 assert(!s.cap&&!s.cycle166&&!s.slots164);
 await unplanned();
 await cmd('pause').click();
 assert(!(await session()).on&&(await session()).interrupted);
 for(const [width,height] of [[280,640],[760,360],[320,800],[390,844]]){
   await page.setViewportSize({width,height});
   await unplanned();
   assert(await row.evaluate(n=>n.clientWidth>0&&n.scrollWidth<=n.clientWidth+1));
   assert(await cmd('resume').isVisible()&&await cmd('stop').isVisible());
 }
 // Force a delayed layout change between down and up. Taps survive,
 // while moving the finger away cancels the gesture.
 await open.scrollIntoViewIfNeeded();
 await open.hover();
 await page.mouse.down();
 const point=await open.boundingBox();
 await page.mouse.move(point.x+point.width/2+26,point.y+point.height/2);
 await page.mouse.up();await unplanned();
 await open.hover();
 await page.mouse.down();
 await open.evaluate(n=>n.style.transform='translateY(-90px)');
 await page.mouse.up();
 await open.evaluate(n=>n.style.removeProperty('transform'));
 await drawer.waitFor();
 assert(!await row.isVisible(),'one visible control surface at a time');
 const goal=drawer.locator('select[name=goal216]');
 await goal.focus();await goal.press('Home');await goal.press('ArrowDown');await goal.press('ArrowDown');await goal.press('Enter');
 await drawer.press('Escape');
 await cmd('resume').click();await unplanned();
 assert.deepEqual((await session()).tasks,['dex']);
 assert((await session()).on&&(await session()).end===s.end);
 await cmd('stop').click();await unplanned();
 assert(!(await session()).on&&!(await session()).interrupted);
 await cmd('start').click();
 assert.deepEqual((await session()).tasks,['dex']);
 await cmd('stop').click();
 assert.equal(await page.evaluate(()=>localStorage.getItem('gachamon-save-v1')),save);
 assert.deepEqual(errors,[]);
 console.log('Closed HUD one-tap start, cancel pending, pause, edit goal via drawer, resume and stop OK');
});
