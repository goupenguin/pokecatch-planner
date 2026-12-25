'use strict';
// Synthetic editable team with a real native browser fixture, never starts a battle.
const assert=require('node:assert/strict'),play=require(process.env.PCP_PLAYWRIGHT||'playwright');
const {setup}=require('./friends472.ui.cjs');
const engine=process.env.ENGINE407||'chromium';
async function one(b,mode){
 const {page,state,errors}=await setup(b,mode,390);
 try{
   const stats=()=>page.evaluate(()=>({comparisons,started,gestures,sentPersonal,caption:document.querySelector('[data-friend472]')?.innerText}));
   const ready=async()=>{
     await page.waitForFunction(()=>document.querySelector('[data-friend472]')&&!document.querySelector('[data-friend472]').textContent.includes('正在'),null,{timeout:18000});
     const s=await stats();assert.equal(s.started,0);assert.equal(s.sentPersonal,false);
     return s;
   };
   const cycle=async change=>{
     await page.locator('#evt-pick [data-evt-close]').first().click();
     if(change)await page.evaluate(change);
     await page.locator('#try472').evaluate(b=>{document.documentElement.append(b);b.style.zIndex='2147483647'});
     const start=Date.now();await page.locator('#try472').click();
     const s=await ready();s.ms=Date.now()-start;return s;
   };
   const first=await ready();assert.match(first.caption,/已借入/);
   const pending=await state();
   const next=await cycle(),warm=await cycle();
   console.log(engine,mode,'cold',next,'warm',warm);
   assert.equal(warm.comparisons,next.comparisons);assert.equal(warm.gestures,next.gestures);
   assert.deepEqual(await state(),pending);
   if(mode==='raid'){
     // Every card from the second lender is selected, so this UI cannot
     // prove its tier. Retain the team and surface the missing evidence.
     assert.equal(warm.comparisons,1);assert.match(warm.caption,/倍率无法核实.*保留原队/);
     assert.deepEqual(errors,[]);return;
   }
   assert.match(warm.caption,/已核对|保留当前队|借宠待核实/);
   const changed=await cycle(()=>{const a=real440;a.Cloud.friends.list[0].lend.find(m=>m.u==='x').level--;});
   assert.equal(changed.comparisons,next.comparisons+1);
   const other=await cycle(()=>{const a=real440;a.Game.S.mons[0].level--;a.Game.save()});
   assert.equal(other.comparisons,changed.comparisons+1);
   assert.deepEqual(errors,[]);
 }finally{await page.close()}
}
(async()=>{
 const b=await play[engine].launch({headless:true});
 try{for(const mode of process.argv.slice(2).length?process.argv.slice(2):['legend','league','mega','under','short','raid'])await one(b,mode)}
 finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
