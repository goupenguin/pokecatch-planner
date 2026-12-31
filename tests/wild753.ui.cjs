'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const play=require(process.env.PCP_PLAYWRIGHT||'playwright'),openWild=require('./wild690.ui.cjs');
const engine=process.env.ENGINE407||'chromium',shots=process.env.PCP_SHOTS;
async function check(browser,width,height){
 const {page,fixture,errors,tap,loc}=await openWild(browser,width,height);
 const items=()=>page.evaluate(()=>testStore.pcpWildLockQueue?.items||[]);
 const shot=async name=>{
   if(!shots)return;
   fs.mkdirSync(shots,{recursive:true});
   await page.screenshot({path:path.join(shots,'wild753-'+engine+'-'+width+'-'+name+'.png')});
 };
 const checkView=async name=>{
   const read=()=>page.evaluate(()=>{
     const root=document.querySelector('#wildcard');
     const boxes=[...root.querySelectorAll('.ws-lead,.ws-alt,.ws-icons,.ws-sort,.wild-grid,.ws-kicker')].filter(e=>e.offsetHeight);
     const button=boxes[0]?.querySelector('[data-wq-add]');
     const r=button?.getBoundingClientRect();
     const visible=!r||r.bottom<=innerHeight&&button.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
     const rects=boxes.map(e=>{const {x,y,width,height}=e.getBoundingClientRect();return [x,y,width,height]});
     const intersect=rects.some(([x,y,w,h],i)=>rects.slice(i+1).some(([l,t,a,b])=>l<x+w-1&&l+a>x+1&&t<y+h-1&&t+b>y+1));
     const overflow=Math.max(document.documentElement.scrollWidth-innerWidth,root.scrollWidth-root.clientWidth,...boxes.map(e=>e.scrollWidth-e.clientWidth));
     return {visible,rects,intersect,overflow};
   });
   await page.waitForTimeout(130);
   const before=await read();assert(before.overflow<=1&&!before.intersect,JSON.stringify(before));
   if(name==='lead')assert(before.visible);
   await page.waitForTimeout(200);assert.deepEqual(await read(),before);
   await shot(name);
 };
 try{
   await fixture('new');
   await page.evaluate(()=>{
     const s=structuredClone(current690);
     s.client640=true;s.story.badges=['Forêt','Maître Johto'];s.travelTo=['kalos'];
     s.pen734={open:1,aid:[],xp:[],mult:1};window.modern753=s;PCP_APP.setSnap(s,'manual');
   });
   await tap('[data-t=wild]:visible');
   const lead='.ws-lead[data-wid="83"]',grid='.wild-grid [data-wid]',row='.wq-row.active';
   await loc(lead).waitFor();
   assert.match(await loc(lead).innerText(),/家族首闪.*低捕获率/s);
   assert.doesNotMatch(await loc(lead).innerText(),/培育屋/);
   assert(await page.evaluate(()=>[...document.querySelectorAll('.ws-icons [data-ws-species]')].length===10&&
     [...document.querySelectorAll('.ws-icons [data-ws-species]')].some(node=>!PCP.wildSupport753(modern753,node.dataset.wsSpecies))));
   await checkView('lead');
   await tap('[data-hunt-priority=auto]');
   await loc('[data-hunt-priority=auto][aria-pressed=true]').waitFor();
   assert.equal(await page.evaluate(()=>PCP.nearWild690(modern753,PCP_APP.data(),testStore.pcpWildLockQueue,Date.now())?.lock.formId),83);
   await tap('[data-hunt-priority=manual]');
   await tap('[data-ws-more]');await loc(grid).waitFor();
   assert.equal(await loc('#ws-sort').inputValue(),'smart');
   assert.equal(await loc(grid).getAttribute('data-wid'),'83');
   assert((await page.locator('.wild-grid [data-ws-helper]').count())<12);
   await page.evaluate(()=>window.scrollTo(0,0));await checkView('manual');
   await page.selectOption('#ws-sort','number');
   await page.waitForFunction(()=>document.querySelector('.wild-grid [data-wid]')?.dataset.wid!=='83');
   assert(await page.locator('.wild-grid [data-wid]').evaluateAll(rs=>rs.some(e=>!e.querySelector('[data-ws-helper]'))));
   await page.selectOption('#ws-sort','smart');
   await page.fill('#wild-search','孵化屋');await loc('.wild-grid [data-ws-helper]').waitFor();
   await page.fill('#wild-search','墨莓果');await loc('.wild-grid [data-wid="276"]').waitFor();
   await tap('.wild-grid [data-wid="276"] [data-wq-add]');await loc(row).waitFor();
   const [first]=await items();assert(first.formId===276&&first.at===5034&&!first.smart690);
   await tap('[data-ws-toggle=ws-queue]');
   await loc('#ws-queue .wq-row.active .ws-reason').waitFor();
   assert.match(await loc('#ws-queue .wq-row.active').innerText(),/培育屋 · 带回墨莓果/);
   await tap(row+' [data-wq-open]');await loc('[data-wq-back]').waitFor();
   await tap('[data-wq-back]');assert.equal((await items())[0].uid,first.uid);
   await tap(row+' [data-wq-del]');await loc(row).waitFor({state:'detached'});assert.equal((await items()).length,0);
   if(await loc('[data-ws-toggle=ws-queue]').getAttribute('aria-expanded')==='true')await tap('[data-ws-toggle=ws-queue]');
   await tap('.switch105 [data-special]');
   await page.locator('.hunt-tabs [data-special]').filter({hasText:'甜甜蜜'}).first().click();
   await loc('.hunt-cards [data-special="446"]').waitFor();
   assert.deepEqual(await page.locator('.hunt-cards [data-special]').evaluateAll(rs=>rs.slice(0,4).map(r=>+r.dataset.special)),[412,41201,41202,446]);
   assert.match(await loc('.hunt-cards [data-special="415"]').innerText(),/带回经验糖果/);
   await tap('[data-pick-period]');
   await fixture('other');await loc('.ws-empty').waitFor();
   assert.equal(await page.locator('.ws-pick').count(),0);
   await fixture('keep');await loc('.ws-lead[data-wid="628"]').waitFor();
   assert.doesNotMatch(await loc('.ws-lead').innerText(),/培育屋/);
   assert.equal(await page.evaluate(()=>saveWrites),0);assert.deepEqual(errors,[]);
   console.log('PASS WILD753',engine,width,height,'auto, manual, labels, sort, search, queue, account, no save writes');
 }catch(err){console.error(errors,(await loc('#wildcard').innerText()).slice(0,550));await shot('failure');throw err}
 finally{await page.close()}
}
(async()=>{const b=await play[engine].launch({headless:true});try{
  for(const size of [[390,844],[820,1180],[1280,800]])await check(b,...size);
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
