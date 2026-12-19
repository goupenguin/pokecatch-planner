'use strict';
const assert=require('node:assert/strict');
require('./native-fixture216.cjs')(async(page,errors)=>{
 const drawer=page.locator('#pcp-night216'),hud=page.locator('[data-pcp=hud-night]');
 const action=k=>drawer.locator('[data-night-action='+k+']');
 const toggle=drawer.locator('[data-balance216]'),detail=drawer.locator('[data-balance216] + small');
 const find=async()=>{
   await drawer.getByRole('searchbox').fill('收支 在途');
   await drawer.locator('[data-find216=balance]').click();
 };
 await page.waitForFunction(()=>window.__pcpFastSave?.(['stats'])?.stats);
 await page.evaluate(()=>{document.body.style.minHeight='2000px';scrollTo(0,410)});
 await hud.click();await find();
 assert.match(await drawer.locator('.finder216 small').innerText(),/开启智能挂机/);
 assert(!await toggle.isVisible());
 await action('start').click();await action('pause').waitFor();
 const advance=async()=>{
   await page.clock.fastForward(7000);
   await page.evaluate(()=>window.dispatchEvent(new Event('pcp-save-ready')));
 };
 await advance();await advance();
 // Only the offline host writes a new synthetic settlement. No bridge or
 // planner postMessage supplies the balance displayed in the HUD.
 await page.evaluate(()=>{
   const key='gachamon-save-v1',s=JSON.parse(localStorage.getItem(key));
   s.items['rare-candy']+=2;s.items['starf-berry']--;
   s.stats.battles+=2;s.wildN+=2;
   localStorage.setItem(key,JSON.stringify(s));window.dispatchEvent(new Event('storage'));
 });
 await page.waitForFunction(()=>window.__pcpFastSave?.(['stats'])?.stats.battles===11);
 await advance();await advance();
 await action('pause').click();await find();
 assert(await toggle.evaluate(n=>document.activeElement===n));
 await toggle.click();assert(await detail.isVisible());
 assert.match(await detail.innerText(),/神奇糖 \+2/);assert.match(await detail.innerText(),/星桃 -1/);
 assert.match(await detail.innerText(),/在途 1.*跨截止 1/);
 for(const [width,height] of [[280,640],[760,360],[320,840]]){
   await page.setViewportSize({width,height});
   assert(await drawer.evaluate(n=>n.scrollWidth<=n.clientWidth+1));
   assert.equal(await page.evaluate(()=>scrollY),410);
 }
 await toggle.click();assert(!await detail.isVisible());
 await action('stop').click();await toggle.click();
 assert.match(await detail.innerText(),/神奇糖 \+2/);
 await drawer.press('Escape');await hud.click();
 assert.equal(await toggle.count(),1);assert.equal(await page.locator('iframe').count(),0);
 assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('gachamon-save-v1')).items['rare-candy']),12);
 assert.deepEqual(errors,[]);
 console.log('PASS native HUD actual synthetic stock difference, cross-deadline trips, pause/stop, no planner or scroll jump');
},async()=>{
 const key='gachamon-save-v1',s=JSON.parse(localStorage.getItem(key));
 s.items={'rare-candy':10,'starf-berry':4};
 const day=JSON.parse(localStorage.getItem('pokecatch.dayfile')).day;
 s.under={day,sent:1,extra:3,used:{},next:['flooded'],slots:[
   {theme:'flooded',bay:0,start:Date.now()-30000,end:Date.now()+36000000,mons:[{uid:77,id:77,level:88,rank:3}]}]};
 localStorage.setItem(key,JSON.stringify(s));
 const q={v:1,updatedAt:1,edit31:1,items:[],wishes:[],prefs:[{owner:JSON.stringify({since:123,id:45}),off:true,skip:[]}]};
 localStorage.setItem('pcp-wild-lock-queue',JSON.stringify(q));
 await browser.storage.local.set({pcpWildLockQueue:q,'pcp.schedule216.bwxf6k6oveyf':{tasks:['home'],minutes:60}});
},'2026-12-20T04:00:00+08:00').catch(e=>{console.error(e);process.exitCode=1});
