'use strict';
const assert=require('node:assert/strict');
require('./native-fixture216.cjs')(async(page,errors)=>{
 const hud=page.locator('[data-pcp=hud-night]'),drawer=page.locator('#pcp-night216');
 const team=page.locator('#screen-team.active [data-pcp=night216]');
 const state=()=>page.evaluate(()=>JSON.parse(sessionStorage.getItem('pcp-pilot-07')));
 const fixed='pcp.earn164.bwxf6k6oveyf',custom='pcp.training216.bwxf6k6oveyf';
 const cmd=k=>drawer.locator('[data-night-action='+k+']');
 const original={level:77,switchSec:9,spent:1000,back:100,big:1,flag:'retain'};
 const set=v=>page.evaluate(v=>browser.storage.local.set(v),v);
 const get=k=>page.evaluate(async k=>(await browser.storage.local.get(k))[k],k);
 const controls=panel=>{
   const section=panel.locator('.training216');
   const button=panel.locator('[data-training216]');
   const line=section.locator('[name=feed216]'),cost=section.locator('[name=cost216]');
   const note=section.locator('[aria-live]');
   const open=async()=>{
     if(await section.isVisible())await button.click();
     await button.click();await section.locator('select:enabled').waitFor();
   };
   const check=async(l,c)=>{
     assert.equal(await line.inputValue(),String(l));assert.equal(await cost.inputValue(),String(c));
   };
   const write=async(l,c)=>{
     await line.selectOption(String(l));await cost.fill(String(c));await section.locator('[data-apply216]').click();
   };
   return {button,section,line,cost,note,open,check,write};
 };
 await page.waitForFunction(()=>window.__pcpFastSave?.(['stats'])?.stats);
 const old=await page.evaluate(()=>{document.body.style.minHeight='2400px';scrollTo(0,412);return localStorage.getItem('gachamon-save-v1')});
 await set({[fixed]:original,'pcp.schedule216.bwxf6k6oveyf':{tasks:['home']}});
 await hud.click();await drawer.getByRole('searchbox').fill('五阶 切换成本');
 await drawer.locator('[data-find216=training]').click();
 const d=controls(drawer),t=controls(team);
 assert(await d.button.evaluate(n=>document.activeElement===n));
 await d.open();await d.check(77,9);
 await d.write(80,-1);assert.match(await d.note.innerText(),/0 至 3600/);
 await d.write(80,3601);assert.match(await d.note.innerText(),/0 至 3600/);
 await d.write(80,'');assert.match(await d.note.innerText(),/0 至 3600/);
 assert.equal(await get(custom),undefined);
 await d.write(80,35.5);assert.match(await d.note.innerText(),/已应用/);
 assert.deepEqual(await get(custom),{level:80,switchSec:35.5});
 await drawer.locator('[name=rotate]').check();
 await drawer.press('Escape');
 await page.locator('[data-quick216=start]').click();
 await page.locator('[data-quick216=pause]').click();
 const p=await state();
 assert.deepEqual(p.lines,[100,100,96,89,83,80]);assert.equal(p.earn162.switchSec,35.5);
 assert.equal(p.earn162.big,1);assert.equal(p.earn162.spent,1000);
 assert(!p.slots164&&!p.cap&&p.interrupted);
 await page.evaluate(()=>{
   document.querySelector('#screen-adventure').className='';
   document.querySelector('#screen-team').className='active';
 });
 await team.locator('summary').click();await t.open();await t.check(80,35.5);
 for(const [width,height] of [[280,630],[760,360],[330,830]]){
   await page.setViewportSize({width,height});
   assert(await team.evaluate(n=>n.scrollWidth<=n.clientWidth+1));
   assert.equal(await t.button.count(),1);
 }
 await t.write(77,0);assert.match(await t.note.innerText(),/已应用/);
 const changed=await state();
 assert.equal(changed.lines[5],77);assert.equal(changed.earn162.switchSec,0);
 assert(changed.interrupted&&!changed.on&&changed.end===p.end&&changed.earn162.big===1);
 await team.locator('summary').click();await page.evaluate(()=>scrollTo(0,412));
 await hud.click();await d.open();await d.check(77,0);
 await d.section.locator('[data-inherit216]').click();await d.check(77,9);
 assert.deepEqual(await get(fixed),original);assert.equal(await get(custom),null);
 await cmd('resume').click();await cmd('pause').waitFor();
 assert.equal((await state()).end,p.end);assert.equal((await state()).earn162.switchSec,9);
 await cmd('stop').click();await cmd('start').waitFor();
 await set({[custom]:{level:78,switchSec:30}});
 await cmd('start').click();assert(!((await state()).on));
 assert.match(await drawer.locator('.night216-body [role=status]').innerText(),/喂糖线/);
 await d.open();assert.match(await d.note.innerText(),/损坏/);
 await d.section.locator('[data-inherit216]').click();await d.check(77,9);
 assert.equal(await page.evaluate(()=>scrollY),412);
 assert.equal(await page.locator('iframe').count(),0);assert.deepEqual(errors,[]);
 assert.equal(await page.evaluate(()=>localStorage.getItem('gachamon-save-v1')),old);
 console.log('PASS five-rank line, switching loss, active choices and fixed forecast isolation across team and HUD');
}).catch(e=>{console.error(e);process.exitCode=1});
