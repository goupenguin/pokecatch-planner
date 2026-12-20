'use strict';
const assert=require('node:assert/strict');
require('./native-fixture216.cjs')(async(page,errors)=>{
 const box=page.locator('#pcp-night216'),alert=box.locator('.finder216 small');
 const quick=page.locator('[data-pcp=quick105]');
 const tap=async sel=>{
   const button=page.locator(sel);
   assert.equal(await button.count(),1,sel);
   await button.click();
 };
 const shortcuts=id=>tap('[data-shortcut216="'+id+'"]');
 const screen=page.locator('div.active[id^=screen-]');
 const route=async(id,selector)=>{
   const nav=screen.locator('nav[data-pcp=routes169]');
   const button=nav.locator('[data-native216="'+id+'"]');
   assert.equal(await button.count(),1,id);
   await button.click();
   if(selector)try{await screen.locator(selector).first().waitFor()}
   catch(e){console.error(id,await alert.textContent(),await screen.getAttribute('id'));throw e}
   assert.equal(await page.locator('iframe').count(),0);
 };
 const save=()=>page.evaluate(()=>localStorage.getItem('gachamon-save-v1'));
 const close=async()=>{
   await box.locator(':scope>summary').click();await box.waitFor({state:'hidden'});
 };
 await page.waitForFunction(()=>window.__pcpFastSave?.(['stats'])?.stats);
 const before=await save();
 await page.evaluate(()=>{
   window.plannerCalls=[];
   window.__pcpOpen=()=>plannerCalls.push(window.__pcpOpenJump);
   document.querySelector('#screen-team').insertAdjacentHTML('beforeend','<div id="pc-grid"></div>');
 });
 for(const [width,height] of [[280,680],[760,360],[320,800]]){
   await page.setViewportSize({width,height});
   await page.evaluate(()=>scrollTo(0,369));
   assert.equal(await quick.locator('button').count(),6);
   await quick.locator('[data-shortcut216=find]').evaluate(n=>n.click());
   assert(!await box.isVisible());
   await shortcuts('find');
   await box.getByRole('searchbox').waitFor();
   assert.equal(await box.locator('[data-find216]:not([data-find216=skills],[data-find216=wishes])').count(),57);
   assert.equal(await box.locator('[data-find216]').count(),59);
   assert(await box.getByRole('searchbox').evaluate(n=>n===document.activeElement));
   await close();assert.equal(await page.evaluate(()=>scrollY),369);
   await screen.locator('nav[data-pcp=routes169]').evaluate(n=>n.remove());
   await screen.locator('nav[data-pcp=routes169]').waitFor();
   assert.equal(await screen.locator('details[data-planner216]').count(),1);
   assert(await screen.locator('nav[data-pcp=routes169]').evaluate(n=>n.scrollWidth<=n.clientWidth+1));
 }
 // A pointer may slide within a wide button, or the HUD may move while
 // its key is held. Only a deliberate, stationary tap should navigate.
 const key=quick.locator('[data-shortcut216=find]');
 await key.scrollIntoViewIfNeeded();
 const rect=await key.boundingBox();
 const point=[rect.x+rect.width/2,rect.y+rect.height/2];
 await page.mouse.move(...point);await page.mouse.down();
 await page.mouse.move(point[0]+15,point[1]);await page.mouse.move(...point);await page.mouse.up();
 assert(!await box.isVisible(),'slide activated shortcut');
 await page.mouse.down();
 await key.evaluate(b=>b.style.transform='translateX(-160px)');
 await page.mouse.up();await key.evaluate(b=>b.style.transform='');
 await box.waitFor();await close();
 await route('shift');await box.waitFor();
 assert.equal(await page.evaluate(()=>document.activeElement.dataset.nightAction),'start');
 await close();await route('routes');
 assert.equal(await box.locator('[data-routes216]').evaluate(n=>n===document.activeElement),true);
 await close();
 await route('story','[data-pcp=review216] select');
 assert.equal(await screen.locator('[data-review216=story]').count(),1);
 await screen.locator('[data-review216=story]').click();
 await shortcuts('wild');await screen.locator('[data-pcp=map216] input').waitFor();
 await route('gaps','[data-pcp=gaps216] li');
 assert.equal(await screen.locator('[data-gaps216=open]').count(),1);
 await shortcuts('stone');await screen.locator('[data-pcp=map-targets][open]').waitFor();
 await shortcuts('improve');await screen.locator('[data-pcp=improve216]>button[aria-expanded=true]').waitFor();
 await route('box','[data-pcp=box216] input');
 await route('improve','[data-pcp=improve216]>button[aria-expanded=true]');
 await route('balance');await alert.getByText(/开启智能挂机/).waitFor();await close();
 await shortcuts('egg');await screen.locator('[data-pcp=eggs171][open]').waitFor();
 await route('parents','[data-pcp=parents216] input');
 await route('training');assert(await box.locator('[data-training216]').evaluate(n=>n===document.activeElement));await close();
 await tap('#tabs [data-screen=team]');
 await shortcuts('route');await screen.locator('[data-pcp-ug-route]').waitFor();
 await route('under','[data-pcp-maximize] select');
 await route('improve','[data-pcp=improve216]>button[aria-expanded=true]');
 await tap('#tabs [data-screen=casino]');
 await route('slots','[data-mode225]');await route('forecast','[data-pcp=casino-helper]');
 await route('shift');await box.waitFor();await close();
 await tap('#tabs [data-screen=raid]');
 await route('candy','[data-pcp=training-fold][open]');
 await route('tower');await alert.getByText(/请先打开对战塔/).waitFor();await close();
 const replace=html=>page.locator('#raid-root').evaluate((r,html)=>{
   r.innerHTML=html;
   for(const b of r.querySelectorAll('button'))b.onclick=()=>resources++;
   dispatchEvent(new Event('pcp-save-ready'));
 },html);
 await replace('<div id="tower-root"><div class="tw-body"><div class="tw-card"></div></div></div>');
 await route('tower','button[data-tower216=start]');
 await replace('<div id="bloc-root"><div class="bb-body"><div class="bb-boss"></div><button data-bb-team>队伍</button></div></div>');
 await route('bloc','[data-pcp=training-fold][open]');
 await replace('<div class="rh-hbw"><button data-raid-draw>抽取</button></div>');
 await route('raid-team','[data-pcp=raidChoices216]>button[aria-expanded=true]');
 await tap('#tabs [data-screen=shop]');
 await route('routes');await box.waitFor();await close();
 await route('slots','[data-mode225]');
 assert.equal(await page.locator('iframe').count(),0);
 assert.deepEqual(await page.evaluate(()=>[plannerCalls,resources,bets,sessionStorage.getItem('pcp-pilot-07')]),[[],0,0,null]);
 assert.equal(await save(),before);
 // Exercise the optional original entry explicitly, after the native-only journey.
 const details=screen.locator('details[data-planner216]');
 await details.locator('summary').click();
 await details.locator('[data-detail216="home:rare"]').click();
 assert.deepEqual(await page.evaluate(()=>plannerCalls),['home:rare']);
 await shortcuts('find');
 await box.locator('[data-planner216=hud]>button').click();
 assert.equal(await box.locator('#pcp-advanced216 button').count(),6);
 await box.locator('#pcp-advanced216 button').last().click();
 assert.deepEqual(await page.evaluate(()=>plannerCalls),['home:rare','find218']);
 assert.deepEqual(errors,[]);
 console.log('PASS 6 HUD and 20 page shortcuts, missing target and both explicit planner links, zero spends or shifts');
},require('./shortcut-host216.cjs')).catch(e=>{console.error(e);process.exitCode=1});
