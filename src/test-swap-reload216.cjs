'use strict';
const assert=require('node:assert/strict');
require('./native-fixture216.cjs')(async(page,errors)=>{
 const drawer=page.locator('#pcp-night216'),cmd=k=>drawer.locator('[data-night-action='+k+']');
 const read=()=>page.evaluate(()=>JSON.parse(sessionStorage.getItem('pcp-pilot-07')));
 const raw=()=>page.evaluate(()=>localStorage.getItem('gachamon-save-v1'));
 const start=await raw();await page.waitForFunction(()=>window.__pcpFastSave?.(['stats'])?.stats);
 await page.locator('[data-pcp=hud-night]').click();
 await cmd('resume').waitFor();
 const paused=await read();
 assert(!paused.on&&paused.interrupted&&paused.pendingTeam216);
 assert.match(await drawer.locator('.night216-body [role=status]').textContent(),/换队回执未确认/);
 await cmd('resume').click();
 assert.match(await drawer.locator('.night216-body [role=status]').textContent(),/名单与换队目标不符/);
 assert(!(await read()).on);
 // Only the synthetic game supplies a late six-seat receipt.
 await page.evaluate(()=>{
   const key='gachamon-save-v1',s=JSON.parse(localStorage.getItem(key));
   s.team=[1,150,7,12,15,25];localStorage.setItem(key,JSON.stringify(s));
   window.dispatchEvent(new Event('storage'));
 });
 await page.waitForFunction(()=>window.__pcpFastSave?.(['team'])?.team?.[1]===150);
 await cmd('resume').click();await cmd('pause').waitFor();
 const resumed=await read();assert(resumed.on&&!resumed.pendingTeam216&&resumed.end===paused.end);
 await cmd('stop').click();assert(!(await read()).on);
 assert.deepEqual(JSON.parse(await raw()),{...JSON.parse(start),team:[1,150,7,12,15,25]});
 assert.equal(await page.evaluate(()=>window.drags216),0);
 assert.equal(await page.locator('iframe').count(),0);assert.deepEqual(errors,[]);
 console.log('PASS reload pause, mismatched order blocked, late matching roster, original deadline, no duplicate drag');
},()=>{
 const now=Date.now();
 sessionStorage.setItem('pcp-pilot-07',JSON.stringify({v:1,on:true,objective:'auto',owner:'bwxf6k6oveyf',start:now-10000,
   end:now+28000000,home:0,saved:now,active:now,tasks:['home'],saved216:['home'],minutes:30,
   pendingTeam216:['1','150','7','12','15','25']}));
 const key='gachamon-save-v1',s=JSON.parse(localStorage.getItem(key));
 s.mons.push({uid:150,id:150,level:54,rank:5});localStorage.setItem(key,JSON.stringify(s));
 window.drags216=0;document.addEventListener('pointerdown',e=>{if(!e.isTrusted)window.drags216++},true);
}).catch(e=>{console.error(e);process.exitCode=1});
