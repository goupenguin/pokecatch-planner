'use strict';
// Offline, same native wallet and content scripts. No real slot click or account.
const assert=require('node:assert/strict'),setup=require('./heat515.ui.cjs');
const engine=process.env.ENGINE407||'chromium',pw=require(process.env.PCP_PLAYWRIGHT||'playwright');
const width=+process.argv[2]||390;
process.env.PCP_PUBLIC_APP||='dist/public-0635b-app.js';
process.env.BOX515||='1544';
async function probe(browser,ref){
 process.env.REF515=ref;
 let stats;
 await setup(browser,width,async page=>{
  await page.evaluate(()=>{visit515('underground');visit515('casino');document.querySelector('[data-cs-tab=slots]').click()});
  await page.locator('[data-strip166] [data-pct166]').waitFor({state:'visible'});
  await page.waitForTimeout(900);
  stats=await page.evaluate(()=>{
   const screen=document.getElementById('screen-casino'),el=Element.prototype.querySelector,doc=document.querySelector;
   const tick=()=>window.dispatchEvent(new CustomEvent('pcp-save-ready'));
   const strip=()=>el.call(screen,'[data-strip166]'),button=()=>el.call(strip(),'[data-pct166]');
   const find=()=>el.call(strip(),'[data-fast166]');
   const state=()=>[button().textContent,find().textContent,!!button().onclick,!!find().onclick];
   const counts={tree:0,raid:0},before=state(),old=strip();
   for(let i=0;i<5;i++)tick();
   Element.prototype.querySelector=function(sel){
    if(this===screen||screen.contains(this))counts.tree++;
    return el.call(this,sel);
   };
   document.querySelector=function(sel){
    if(sel.includes('#screen-raid.active')||sel.includes('#screen-tower.active'))counts.raid++;
    return doc.call(this,sel);
   };
   const times=[];
   try{
    for(let i=0;i<7;i++){
     const start=performance.now();
     for(let j=0;j<32;j++)tick();
     times.push(performance.now()-start);
    }
   }finally{Element.prototype.querySelector=el;document.querySelector=doc}
   const stable=state(),kept=old===strip(),ms=times.sort((a,b)=>a-b)[3];
   // Native re-renders may clone the strip without retaining its handlers.
   old.replaceWith(old.cloneNode(true));tick();
   const restored=state();
   find().onclick=null;tick();
   const repaired=state();
   button().click();const changed=state();tick();
   const settings=el.call(strip(),'[data-settings303]');
   settings.open=true;tick();settings.ontoggle?.();
   const details=el.call(strip(),'[data-plan424]').textContent;
   settings.open=false;settings.ontoggle?.();tick();
   strip().remove();tick();
   return {...counts,ms,kept,states:{before,stable,restored,repaired,changed,rebuilt:state(),details}};
  });
  const {before,stable,restored,repaired,changed,rebuilt,details}=stats.states;
  assert(stats.kept&&before[2]&&before[3]);assert.deepEqual(stable,before);
  assert.deepEqual(restored,before);assert.deepEqual(repaired,before);
  assert.notEqual(changed[0],before[0]);assert.deepEqual(rebuilt,changed);assert(details.length>0);
  console.log(engine,width,ref,JSON.stringify({tree:stats.tree,raid:stats.raid,ms:stats.ms}));
 });
 return stats;
}
(async()=>{
 const browser=await pw[engine].launch({headless:true});
 try{
  const baseline=await probe(browser,'fba21ff4'),candidate=await probe(browser,'working');
  assert.deepEqual(candidate.states,baseline.states);
  assert(baseline.tree>1000&&candidate.tree<=baseline.tree*.1,'avoid scanning the slot controls on identical saves');
  assert(baseline.raid>=224&&candidate.raid<=baseline.raid*.1,'avoid full-document raid scans');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
