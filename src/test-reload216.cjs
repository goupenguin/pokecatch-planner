'use strict';
const assert=require('node:assert/strict');
global.self=global;require('./core.js');
assert.equal(PCP.ugOwner({seed:{since:123,id:45}}),'bwxf6k6oveyf');
require('./native-fixture216.cjs')(async(page,errors)=>{
 const hud=page.locator('[data-pcp=hud-night]'),drawer=page.locator('#pcp-night216');
 const control=k=>drawer.locator('[data-night-action="'+k+'"]');
 const state=()=>page.evaluate(()=>JSON.parse(sessionStorage.getItem('pcp-pilot-07')));
 const before=await page.evaluate(()=>localStorage.getItem('gachamon-save-v1'));
 await page.waitForFunction(()=>window.__pcpFastSave?.(['stats'])?.stats);
 await hud.click();
 await control('resume').waitFor();
 const old=await state();assert(!old.on&&old.interrupted);
 assert.match(await drawer.locator('.night216-body [role=status]').textContent(),/回执未确认/);
 assert.equal(old.raidPending216.k,'slowbronite');
 await control('resume').click();
 await control('pause').waitFor();
 const next=await state();
 assert(next.on&&!next.interrupted);assert.equal(next.end,old.end);
 assert(!next.raidPending216);
 assert.deepEqual(next.skipRaid216,{k:'slowbronite',until:old.raidPending216.until});
 await control('pause').click();await control('stop').click();
 const ended=await state();assert(!ended.on&&!ended.interrupted);
 assert.equal(await page.locator('iframe').count(),0);
 assert.equal(await page.evaluate(()=>localStorage.getItem('gachamon-save-v1')),before);
 assert.equal(await page.evaluate(()=>window.sent216),0);assert.deepEqual(errors,[]);
 console.log('PASS HUD reload pauses uncertain raid, preserves deadline, excludes retry window and never submits');
},async()=>{
 const now=Date.now(),owner='bwxf6k6oveyf';
 sessionStorage.setItem('pcp-pilot-07',JSON.stringify({v:1,on:true,objective:'auto',owner,start:now-10000,end:now+28000000,home:0,
  saved:now,active:now,tasks:['mega'],saved216:['mega'],minutes:30,nextMap:now+100000,clock216:{at:now,run:0,wait:0,idle:0,fights:0,wild:0},
  raidPending216:{k:'slowbronite',until:now+120000,at:now-2000}}));
 window.sent216=0;
 document.addEventListener('click',e=>{if(e.target.closest('[data-zone],[data-mr-go],[data-wb-atk]'))window.sent216++});
 const q={v:1,updatedAt:1,edit31:1,items:[],wishes:[],prefs:[{owner:JSON.stringify({since:123,id:45}),off:true,skip:[]}]};
 localStorage.setItem('pcp-wild-lock-queue',JSON.stringify(q));
 await browser.storage.local.set({pcpWildLockQueue:q,pcpMegaQ:[{k:'slowbronite',want:'both'}]});
}).catch(e=>{console.error(e);process.exitCode=1});
