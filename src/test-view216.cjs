'use strict';
const assert=require('node:assert/strict');
require('./native-fixture216.cjs')(async(page,errors)=>{
 const launcher=page.locator('[data-pcp=hud-night]'),box=page.locator('#pcp-night216');
 const bar=page.locator('[data-pcp=minbar]'),display=box.locator('.view216');
 const range=display.locator('input'),mode=display.locator('select'),status=display.locator('small');
 const save=()=>page.evaluate(()=>localStorage.getItem('gachamon-save-v1'));
 const scroll=()=>page.evaluate(()=>scrollY);
 const disk=()=>page.evaluate(async()=>(await browser.storage.local.get('pcpHudOp')).pcpHudOp);
 const opacity=()=>bar.evaluate(el=>Number(el.style.getPropertyValue('--pcp-op')));
 const open=async(id,term)=>{
   if(!await box.isVisible())await launcher.click();
   await box.getByRole('searchbox').fill(term);
   await box.locator('[data-find216=hud-'+id+']').click();
   assert.equal(await page.locator('iframe').count(),0);
 };
 await page.waitForFunction(()=>window.__pcpFastSave?.(['stats'])?.stats);
 const before=await save();
 for(const [width,height] of [[280,660],[760,360],[320,844]]){
   await page.setViewportSize({width,height});
   await page.evaluate(()=>scrollTo(0,390));
   const y=await scroll();assert.equal(y,390);
   await open('size','信息量');
   assert.equal(await display.count(),1);
   assert.equal(await mode.evaluate(x=>x===document.activeElement),true);
   for(const [key,value,rank] of [['Home','small','0'],['End','large','2'],['Home','small','0'],['ArrowDown','medium','1']]){
     await mode.press(key);
     assert.equal(await bar.getAttribute('data-mode'),value);
     assert.equal(await page.evaluate(()=>localStorage.getItem('pcpHudMode')),rank);
     assert(await box.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
   }
   await open('opacity','悬浮条 透明');
   assert.equal(await range.evaluate(el=>el===document.activeElement),true);
   for(const [key,value] of [['Home',25],['End',95],['ArrowLeft',94]]){
     await range.press(key);
     await page.waitForFunction(n=>window.__pcpHudOp===n/100,value);
     assert.equal(await disk(),value/100);assert.equal(await opacity(),value/100);
     assert.equal(await display.locator('output').textContent(),value+'%');
   }
   await page.evaluate(()=>browser.storage.local.set({pcpHudOp:0.62}));
   assert.equal(await range.inputValue(),'62');
   assert.equal(await opacity(),0.62);
   await open('reset','复位');
   await display.locator('button').click();
   assert.equal(await page.evaluate(()=>localStorage.getItem('pcpHudMode')),null);
   assert.equal(await disk(),0.62);
   assert.equal(await scroll(),y);
   await page.keyboard.press('Escape');
   await box.waitFor({state:'hidden'});
 }
 await open('opacity','透明度');
 await page.evaluate(()=>{
   const api=browser.storage.local,set=api.set;
   api.set=async data=>{
     if('pcpHudOp' in data){api.set=set;throw Error('storage full')}
     return set(data);
   }
 });
 await range.press('Home');try{await status.getByText(/未确认/).waitFor()}catch(e){
   console.error('failed-write result',await status.textContent(),await disk(),await opacity(),await range.inputValue(),await range.isDisabled(),await display.evaluate(el=>!el.hidden));
   throw e
 }
 assert.equal(await disk(),0.62);assert.equal(await range.inputValue(),'62');
 assert.equal(await opacity(),0.62);
 const holdRead=()=>page.evaluate(()=>{
   window.releaseRead=null;
   const api=browser.storage.local,get=api.get;
   api.get=k=>k!=='pcpHudOp'?get(k):new Promise(resolve=>{window.releaseRead=async()=>{api.get=get;resolve(await get(k))}});
 });
 await holdRead();await range.press('End');
 await page.waitForFunction(()=>window.releaseRead);
 await page.evaluate(async()=>{await browser.storage.local.set({pcpHudOp:0.46});await window.releaseRead()});
 await status.getByText(/已变化/).waitFor();
 assert.equal(await disk(),0.46);assert.equal(await range.inputValue(),'46');
 await holdRead();await range.press('Home');
 await page.waitForFunction(()=>!!window.releaseRead);
 await page.keyboard.press('Escape');await box.waitFor({state:'hidden'});
 await open('opacity','透明度');
 await page.evaluate(()=>window.releaseRead());
 await page.waitForFunction(()=>!document.querySelector('[name=opacity216]').disabled);
 assert.equal(await disk(),0.46);assert.equal(await range.inputValue(),'46');
 for(const [id,term,attr,field] of [['tools','工具','hud-more','aria-expanded'],['power','省电','afk','aria-checked'],['pause','全局 暂停','pause','aria-pressed']]){
   const el=bar.locator('[data-pcp='+attr+']');
   const first=await el.getAttribute(field);
   await open(id,term);
   await box.waitFor({state:'hidden'});
   assert.equal(await el.evaluate(e=>e===document.activeElement),true);
   assert.equal(await el.getAttribute(field),first);
   await el.click();assert.equal(await el.getAttribute(field),String(first!=='true'));
   await el.click();assert.equal(await el.getAttribute(field),first);
 }
 assert.equal(await save(),before);
 assert.equal(await page.locator('iframe').count(),0);
 assert.deepEqual(errors,[]);
 console.log('PASS HUD sizes, reset, opacity receipts, write error, concurrent edit, power/pause/tools focus and manual toggles, rotate and scroll');
},()=>{
 document.body.style.height='2400px';
}).catch(e=>{console.error(e);process.exitCode=1});
