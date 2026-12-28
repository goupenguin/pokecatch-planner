'use strict';
const assert=require('node:assert/strict'),run=require('./page407.cjs');
async function check(page,errors){
 const mini='[data-pcp=minbar].mini .pcp-mini-ic',bar='[data-pcp=minbar]';
 await page.waitForSelector(mini,{timeout:4000});
 await page.waitForTimeout(230);
 const hit=await page.locator(mini).boundingBox(),x=Math.round(hit.x+hit.width*.5),y=Math.round(hit.y+hit.height*.5);
 const found=await page.evaluate(({x,y})=>{
   const bar=document.querySelector('[data-pcp=minbar]');
   window.hit407=[];
   for(const e of ['pointerdown','pointerup','touchend','mousedown','mouseup','click','focus','change'])
     document.addEventListener(e,evt=>{if(evt.target.closest?.('[data-pcp=autorst]'))hit407.push(e)},true);
   window.__pcpSetMini(false);
   const ar=bar.querySelector('[data-pcp=autorst]');
   if(!ar)throw Error('Missing footer');
   // Put the real type of native control under the tap, as happens when the HUD
   // is docked, expanded or scrolled to the bottom. No game actions in this test.
   const overlap=document.createElement('select');overlap.dataset.test407='';overlap.innerHTML='<option>目标</option><option>候选</option>';
   const rect=ar.getBoundingClientRect();
   const native=!!ar.querySelector('select');
   ar.append(overlap);overlap.style.cssText='position:fixed!important;left:'+(x-20)+'px!important;top:'+(y-16)+'px!important;z-index:9999!important;min-width:40px!important;width:40px!important;height:32px!important;opacity:1!important;visibility:visible';
   // A contained HUD can be the fixed-position containing block. Align the
   // synthetic select to the actual tap in viewport coordinates in either case.
   const placed=overlap.getBoundingClientRect();
   overlap.style.setProperty('left',(x-20+x-placed.x-placed.width/2)+'px','important');
   overlap.style.setProperty('top',(y-16+y-placed.y-placed.height/2)+'px','important');
   const covered=document.elementFromPoint(x,y)===overlap;
   window.__pcpSetMini(true);
   return {native,covered,rect:[rect.x,rect.y],x,y};
 },{x,y});
 assert.ok(found.native&&found.covered,JSON.stringify(found));
 await page.touchscreen.tap(x,y);
 await page.waitForTimeout(250);
 const state=()=>page.evaluate(()=>({mini:document.querySelector('[data-pcp=minbar]').classList.contains('mini'),hit:hit407,active:document.activeElement.tagName,reset:!!window.__pcpAutoResetState?.()?.on}));
 let s=await state();assert.equal(s.mini,false);assert.equal(s.reset,false);assert.deepEqual(s.hit,[]);
 await page.evaluate(()=>document.querySelector('[data-test407]')?.remove());
 if(process.env.PCPQA)await page.screenshot({path:process.env.PCPQA+'/hud407-'+(process.env.ENGINE407||'chromium')+'-'+page.viewportSize().width+'.png'});
 await page.evaluate(()=>window.__pcpSetMini(true));
 await page.locator(mini).click();
 s=await state();assert.equal(s.mini,false);assert.deepEqual(s.hit,[]);
 await page.evaluate(()=>window.__pcpSetMini(true));
 await page.locator(mini).press('Enter');
 s=await state();assert.equal(s.mini,false);assert.deepEqual(s.hit,[]);
 await page.evaluate(()=>window.__pcpSetMini(true));
 const d=await page.locator(mini).boundingBox();
 await page.mouse.move(d.x+10,d.y+12);await page.mouse.down();await page.mouse.move(d.x-60,d.y-60,{steps:8});await page.mouse.up();
 await page.waitForTimeout(100);s=await state();assert.equal(s.mini,true);assert.deepEqual(s.hit,[]);
 await page.locator(mini).tap();await page.waitForTimeout(150);
 assert.equal((await state()).mini,false);
 assert.equal(await page.locator(bar).count(),1);
 const target=page.locator('[data-pcp=autorst] select');
 await target.focus();assert.ok((await state()).hit.includes('focus'));
 await page.addScriptTag({path:'chrome/game.js'});
 await page.waitForTimeout(250);
 assert.equal(await page.locator(bar).count(),1);
 await page.evaluate(()=>window.__pcpSetMini(true));await page.locator(mini).tap();
 assert.equal((await state()).mini,false);assert.equal((await state()).reset,false);
 assert.deepEqual(errors,[]);console.log('PASS clock',page.viewportSize());
}
(async()=>{for(const [width,height]of [[390,844],[820,1180],[1280,800]])await run(check,{width,height,mini:true})})().catch(e=>{console.error(e);process.exitCode=1});
