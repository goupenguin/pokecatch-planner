'use strict';
const assert=require('node:assert/strict');
global.self=global;require('./core.js');
const owner=PCP.ugOwner({seed:{since:123,id:45}});
const fixed='pcp.schedule216.'+owner,custom='pcp.routes216.'+owner;
const original={tasks:['home','xp'],minutes:60,cap:7,slotIdle164:true};
require('./native-fixture216.cjs')(async(page,errors)=>{
 const box=page.locator('#pcp-night216'),hud=page.locator('[data-pcp=hud-night]');
 const toggle=box.locator('[data-routes216]'),editor=box.locator('#pcp-routes216');
 const fields=editor.locator('select'),note=editor.locator('[aria-live]');
 const apply=editor.locator('[data-apply216]'),reset=editor.locator('[data-inherit216]');
 const cmd=k=>box.locator('[data-night-action='+k+']');
 const list=()=>fields.evaluateAll(ns=>ns.map(n=>n.value));
 const state=()=>page.evaluate(()=>JSON.parse(sessionStorage.getItem('pcp-pilot-07')));
 const read=k=>page.evaluate(async k=>(await browser.storage.local.get(k))[k],k);
 const set=values=>page.evaluate(v=>browser.storage.local.set(v),values);
 const fill=async tasks=>{for(let i=0;i<4;i++)await fields.nth(i).selectOption(tasks[i]||'')};
 const open=async()=>{
   if(!await box.isVisible())await hud.click();
   if(await editor.isVisible())await toggle.click();
   await toggle.click();await editor.locator('[data-apply216]:enabled').waitFor();
 };
 const expect=async text=>page.waitForFunction(t=>document.querySelector('#pcp-routes216 [aria-live]').textContent.includes(t),text);
 const clean=async()=>{
   assert.equal(await page.locator('iframe').count(),0);
   assert.equal(await page.evaluate(()=>scrollY),423);
   assert.deepEqual(await read(fixed),original);
   assert.equal(await editor.count(),1);
 };
 await page.waitForFunction(()=>window.__pcpFastSave?.(['stats'])?.stats);
 const old=await page.evaluate(()=>{
   document.body.style.minHeight='2200px';scrollTo(0,423);
   return localStorage.getItem('gachamon-save-v1');
 });
 await set({[fixed]:original});
 await hud.click();await box.getByRole('searchbox').fill('空档 顺序');
 await box.locator('[data-find216=routes]').click();
 assert(await toggle.evaluate(n=>document.activeElement===n));assert(!await editor.isVisible());
 await open();assert.deepEqual(await list(),['home','xp','','']);
 await fill([]);await apply.click();await expect('至少选');
 await fill(['xp','xp']);await apply.click();await expect('不能重复');
 assert.equal(await read(custom),undefined);
 await fill(['resources','xp']);
 await apply.evaluate(b=>b.click());assert.equal(await read(custom),undefined);
 await set({[custom]:['mega']});await apply.click();await expect('设置已变化');
 assert.deepEqual(await read(custom),['mega']);
 await open();assert.deepEqual(await list(),['mega','','','']);
 await fill(['home','resources']);
 for(const [width,height] of [[280,640],[760,360],[320,844]]){
   await page.setViewportSize({width,height});
   assert(await box.evaluate(n=>n.scrollWidth<=n.clientWidth+1&&n.getBoundingClientRect().bottom<=innerHeight));
   assert.deepEqual(await list(),['home','resources','','']);
   await clean();
 }
 await page.evaluate(()=>{
   const s=browser.storage.local,set=s.set;
   s.set=async v=>{if(Object.keys(v).some(k=>k.startsWith('pcp.routes216.'))){s.set=set;throw Error('quota')}return set(v)};
 });
 await apply.click();await expect('读写未确认');
 assert.deepEqual(await read(custom),['mega']);assert.equal(await state(),null);
 await open();await fill(['home','resources']);await apply.click();await expect('已应用');
 assert.deepEqual(await read(custom),['home','resources']);
 await box.press('Escape');
 const quick=page.locator('[data-pcp=shift216]');
 await quick.locator('[data-quick216=start]').click();
 await quick.locator('[data-quick216=pause]').click();
 const paused=await state();
 assert(!paused.on&&paused.interrupted&&!paused.cap&&!paused.slots164&&!paused.cycle166);
 assert.deepEqual(paused.tasks,['home','resources']);assert.equal(paused.minutes,60);
 await open();await fill(['xp','mega']);await apply.click();await expect('已应用');
 const changed=await state();assert.deepEqual(changed.tasks,['xp','mega']);
 assert.equal(changed.end,paused.end);assert(changed.interrupted&&!changed.on);
 const goal=box.locator('[name=goal216]');
 await goal.focus();await goal.press('Home');await goal.press('ArrowDown');await goal.press('ArrowDown');await goal.press('Enter');
 assert.deepEqual((await state()).tasks,['dex']);
 await reset.click();await expect('已恢复固定设置');
 assert.equal(await read(custom),null);assert.deepEqual((await state()).tasks,['dex']);
 assert.deepEqual((await state()).saved216,original.tasks);
 await goal.focus();await goal.press('Home');await goal.press('Enter');
 await cmd('resume').click();assert.deepEqual((await state()).tasks,original.tasks);
 await open();await fill(['home']);await apply.click();await expect('已应用');
 assert.deepEqual((await state()).tasks,['home']);assert.equal((await state()).end,paused.end);
 // Stop while the settings read is in flight. Its reply cannot change a stopped run.
 await fill(['resources']);await page.evaluate(()=>{
   const s=browser.storage.local,get=s.get;
   s.get=k=>Array.isArray(k)&&k.some(x=>x.startsWith('pcp.routes216.'))?new Promise(r=>{
     window.releaseRoutes=()=>{s.get=get;r(get(k))};
   }):get(k);
 });
 await apply.click();await page.waitForFunction(()=>window.releaseRoutes);
 await cmd('stop').click();await page.evaluate(()=>window.releaseRoutes());
 assert(!(await state()).on&&!(await state()).interrupted);
 assert.deepEqual(await read(custom),['home']);
 await set({[custom]:[]});
 await cmd('start').click();
 assert.match(await box.locator('.night216-body [role=status]').innerText(),/设置无效/);
 assert(!(await state()).on);
 await open();assert.match(await note.innerText(),/损坏/);
 await reset.click();await expect('已恢复固定设置');
 await clean();
 assert.equal(await page.evaluate(()=>localStorage.getItem('gachamon-save-v1')),old);
 assert.deepEqual(errors,[]);
 console.log('PASS HUD route eligibility, isolation, invalid/failed/stale writes, paused and running edits, stop race, fixed restoration');
}).catch(e=>{console.error(e);process.exitCode=1});
