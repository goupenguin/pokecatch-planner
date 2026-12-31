'use strict';
// A native save replaces the wallet's text node. Check whether each change
// dirties the *document* as well as the game's own container in Chromium.
const assert=require('node:assert/strict');
const play=require(process.env.PCP_PLAYWRIGHT||'playwright');
const setup=require('./heat515.ui.cjs');
(async()=>{
 const browser=await play.chromium.launch();
 try{
  await setup(browser,390,async page=>{
   await page.evaluate(()=>{visit515('underground');visit515('casino');document.querySelector('[data-cs-tab=slots]').click()});
   await page.locator('[data-strip166]').waitFor({state:'visible'});
   await page.waitForTimeout(1150);
   const cdp=await page.context().newCDPSession(page),events=[];
   cdp.on('Tracing.dataCollected',e=>events.push(...e.value.filter(v=>v.name==='ScheduleStyleInvalidationTracking'||v.name==='UpdateLayoutTree')));
   await cdp.send('Tracing.start',{categories:'devtools.timeline,disabled-by-default-devtools.timeline.invalidationTracking',transferMode:'ReportEvents'});
   const result=await page.evaluate(async()=>{
    const game=real440.Game,el=document.querySelector('.cs-mwallet .cs-money'),money=game.S.money;
    const updates=[];
    // A text-only wallet change no longer necessarily invalidates styles.
    // Keep all six amounts and add six real affordability changes. Observe
    // each wallet mutation directly, independently of Chromium's trace.
    const observer=new MutationObserver(records=>{changed+=records.length});
    let changed=0;
    observer.observe(el,{subtree:true,childList:true,characterData:true});
    for(const n of [999999,1000000,money+1,money+2,money+3,money+4,2499,money,1,money,0,money]){
     changed=0;
     game.S.money=n;game.save();
     // The game refreshes its balance on a separate native tick.
     const until=performance.now()+2600;
     while(el.textContent.replace(/\D/g,'')!==String(n)&&performance.now()<until)
       await new Promise(r=>requestAnimationFrame(r));
     updates.push([n,el.textContent.replace(/\D/g,''),el.getBoundingClientRect().width>0,getComputedStyle(el).visibility,changed+observer.takeRecords().length]);
    }
    observer.disconnect();
    return updates;
   });
   const done=new Promise(resolve=>cdp.once('Tracing.tracingComplete',resolve));
   await cdp.send('Tracing.end');await done;
   assert.equal(result.length,12);
   for(const [n,v,shown,state,changes] of result){
    assert.equal(v,String(n));assert.ok(shown);assert.equal(state,'visible');assert.ok(changes>0,'missing native wallet mutation '+n);
   }
   const entries=events.filter(e=>e.name==='ScheduleStyleInvalidationTracking'&&e.args.data.changedPseudo==='has');
   const game=entries.filter(e=>e.args.data.nodeName.includes("id='app'")).length;
   const documentRoot=entries.filter(e=>e.args.data.nodeName.startsWith('HTML')).length;
   const counts=events.filter(e=>e.name==='UpdateLayoutTree').map(e=>e.args.elementCount).filter(x=>x>0);
   assert.ok(counts.length>=6,'missing style updates at affordability boundaries');
   console.log('wallet540',result.length,'native',game,'root',documentRoot,'elements',Math.max(...counts));
   assert.equal(documentRoot,0);
   // 0.6.354 moved panel state onto .pn-on. Older sheets use the planner's
   // sibling selectors. Neither may leave the broad :has() rule active.
   const selectors=await page.evaluate(()=>{
     const out=[];
     function scan(rules){
       for(const r of rules){
         if(r.media&&!matchMedia(r.conditionText).matches)continue;
         if(r.selectorText?.includes('#raid-root')&&r.style.display==='none')out.push(r.selectorText);
         if(r.cssRules)scan(r.cssRules);
       }
     }
     for(const sheet of document.styleSheets)try{scan(sheet.cssRules)}catch(_){}
     return out;
   });
   assert.ok(!selectors.some(s=>s.includes('#raid-root:has(')),JSON.stringify(selectors));
   const expected=['06354','0640'].includes(process.env.PCP_CLIENT)?'#raid-root.pn-on > :not(.rh-pn)':'#raid-root > .rh-pn ~ :not(.rh-pn)';
   assert.ok(selectors.some(s=>s.includes(expected)),JSON.stringify(selectors));
   console.log('PASS casino540 native wallet changes without document invalidation');
  });
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
