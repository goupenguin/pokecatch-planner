const assert=require('node:assert/strict');
require('./native-fixture216.cjs')(async(page,errors)=>{
 const panel=page.locator('[data-pcp=night216]');
 const button=k=>panel.locator('[data-night-action='+k+']');
 const state=()=>page.evaluate(()=>JSON.parse(sessionStorage.getItem('pcp-pilot-07')));
 await panel.locator('summary').click();
 await page.waitForFunction(()=>!document.querySelector('[data-night-action=start]')?.disabled,{},{timeout:12000});
 await page.locator('#modal-root').evaluate(el=>{el.className='open';el.innerHTML='<div class="cl-modal cl-warn"></div>'});
 await button('start').click();
 assert.equal(await state(),null);
 await page.locator('#modal-root').evaluate(el=>{el.className='';el.replaceChildren()});
 // A storage outage must not start a fallback schedule.
 await page.evaluate(()=>{
   const api=window.browser.storage.local,get=api.get;
   api.get=k=>{
     if(!Array.isArray(k)||!k.some(name=>name.startsWith('pcp.schedule216.')))return get(k);
     api.get=get;return Promise.reject(Error('read unavailable'));
   };
 });
 await button('start').click();assert.equal(await state(),null);
 assert.match(await panel.locator('[role=status]').innerText(),/未能确认/);
 // A cancelled or stale async preference read must never start a session.
 const delay=()=>page.evaluate(()=>{
   const api=window.browser.storage.local,get=api.get;
   window.releaseRead=null;
   api.get=k=>Array.isArray(k)&&k.some(name=>name.startsWith('pcp.schedule216.'))?new Promise(resolve=>{
     window.releaseRead=()=>{api.get=get;resolve({})}
   }):get(k);
 });
 await delay();await button('start').click();await page.waitForFunction(()=>window.releaseRead);
 await panel.locator('summary').click();await page.evaluate(()=>window.releaseRead());
 assert.equal(await state(),null);
 await panel.locator('summary').click();
 await delay();await button('start').click();await page.waitForFunction(()=>window.releaseRead);
 await page.evaluate(()=>{
   const raw=localStorage.getItem('gachamon-save-v1'),save=JSON.parse(raw);
   save.trainer.id++;localStorage.setItem('gachamon-save-v1',JSON.stringify(save));
   window.releaseRead();window.original=raw;
 });
 assert.equal(await state(),null);
 // Prove the worker actually applied the changed account, then the original.
 // An enabled button in an old panel does not mean the save is current.
 const ownerReady=id=>page.waitForFunction(expected=>
   window.__pcpFastSave?.(['trainer'])?.trainer?.id===expected,id);
 await ownerReady(46);
 assert.equal(await state(),null);
 await page.evaluate(()=>localStorage.setItem('gachamon-save-v1',window.original));
 await ownerReady(45);
 assert.equal(await state(),null);
 if(!await panel.evaluate(n=>n.open))await panel.locator('summary').click();
 await page.waitForFunction(()=>!document.querySelector('[data-night-action=start]')?.disabled);
 await panel.locator('[name=rotate]').check();
 await button('start').click();

 await page.waitForFunction(()=>JSON.parse(sessionStorage.getItem('pcp-pilot-07'))?.on);
 const p=await state();
 assert.equal(p.end-p.start,8*3600000);
 assert(p.rotate&&!p.flash&&!p.cap&&!p.slots164&&!p.cycle166);
 await button('pause').click();
 assert((await state()).interrupted&&!(await state()).on);
 for(const [name,width] of [['casino',760],['team',320],['team',760],['adventure',390],['adventure',320]]){
   await page.setViewportSize({width,height:width>500?360:740});
   await page.evaluate(n=>{
     document.querySelector('.active[id^=screen-]')?.classList.remove('active');
     const root=document.getElementById('screen-'+n);root.replaceChildren();root.classList.add('active');
   },name);
   await panel.locator('summary').waitFor();

   if(!await panel.evaluate(n=>n.open))await panel.locator('summary').click();
   assert.equal(await panel.count(),1);
   assert(await panel.evaluate(n=>n.scrollWidth<=n.clientWidth+1));
   assert(await button('resume').isVisible());
   if(name==='team'){
     assert.match(await panel.locator('summary').innerText(),/换乘客/);
     const turn=panel.locator('[name=rotate]');
     await turn.uncheck();assert(!(await state()).rotate&&!(await state()).lines);
     await turn.check();assert((await state()).rotate&&(await state()).lines.length===6);
     const fill=panel.locator('[name=flash]');
     await fill.check();assert((await state()).flash);
     await fill.uncheck();assert(!(await state()).flash);
     assert((await state()).interrupted&&!(await state()).on&&(await state()).end===p.end);
   }
 }
 await button('resume').click();assert((await state()).on);
 assert.equal((await state()).end,p.end);
 await button('stop').click();assert(!(await state()).on&&!(await state()).interrupted);
 assert.equal(await page.locator('iframe').count(),0);
 // Reuse the real HUD actions, with a scrolled native host and no planner frame.
 const hud=page.locator('[data-pcp=minbar] [data-pcp=hud-night]');
 const drawer=page.locator('[data-pcp=nightHud216]');
 const cmd=k=>drawer.locator('[data-night-action='+k+']');
 const goal=drawer.locator('select[name=goal216]');
 const coord=()=>page.evaluate(()=>scrollY);
 await page.evaluate(async owner=>{
   await window.browser.storage.local.set({['pcp.schedule216.'+owner]:{tasks:['home','xp'],minutes:60,cap:3,slotIdle164:true}});
   document.body.style.minHeight='2300px';scrollTo(0,560);
 },p.owner);
 const initialY=await coord();assert(initialY>0);
 await hud.click();
 assert(await drawer.evaluate(el=>el.open));
 assert(await drawer.locator('[name=rotate]').isChecked());
 await delay();await cmd('start').click();await page.waitForFunction(()=>window.releaseRead);
 await drawer.locator('summary').click();await page.evaluate(()=>window.releaseRead());
 assert(!(await state()).on);
 await hud.click();
 const startAt=await page.evaluate(()=>Date.now());
 await cmd('start').click();
 await page.waitForFunction(()=>JSON.parse(sessionStorage.getItem('pcp-pilot-07')).on);
 const h=await state();
 assert(h.start>=startAt&&h.end-h.start===28800000&&h.minutes===60);
 assert.deepEqual(h.tasks,['home','xp']);assert(!h.cap&&!h.slots164&&!h.cycle166);
 await cmd('pause').click();
 assert((await state()).interrupted);
 for(const [width,height] of [[320,680],[760,360],[390,844],[280,640]]){
   await page.setViewportSize({width,height});
   assert.equal(await hud.count(),1);assert.equal(await drawer.count(),1);
   assert(await drawer.evaluate(el=>el.scrollWidth<=el.clientWidth+1&&el.getBoundingClientRect().right<=innerWidth&&el.getBoundingClientRect().bottom<=innerHeight));
   assert.equal(await coord(),initialY);
 }
 await goal.focus();await goal.press('Home');await goal.press('ArrowDown');await goal.press('ArrowDown');await goal.press('Enter');
 assert.deepEqual((await state()).tasks,['dex']);
 assert((await state()).interrupted&&!(await state()).on);
 await drawer.press('Escape');
 await page.waitForFunction(()=>!document.getElementById('pcp-night216').open);
 await hud.click();
 assert.equal(await goal.inputValue(),'dex');
 await goal.focus();await goal.press('Home');await goal.press('Enter');
 assert.deepEqual((await state()).tasks,['home','xp']);
 await cmd('resume').click();assert((await state()).on);
 assert.equal((await state()).end,h.end);
 await cmd('stop').click();assert(!(await state()).on&&!(await state()).interrupted);
 const report=drawer.locator('[data-report216]');
 assert(await report.isVisible());
 assert.match(await report.innerText(),/本轮结束.*有进度.*等待.*无进度.*暂停或未核实/);
 assert.equal((await state()).stopped216<=h.end,true);
 assert.equal(await coord(),initialY);
 await drawer.locator('summary').click();
 assert.equal(await page.locator('iframe').count(),0);
 assert.deepEqual(errors,[]);
 console.log('PASS native adventure, casino, team and HUD: 8h, guards, pause, rotate, flash, goal, remount, resume, scroll, stop without planner');
}).catch(e=>{console.error(e);process.exitCode=1});
