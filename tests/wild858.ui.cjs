'use strict';
// Screens use the shipped planner, the existing offline trainer and a fixed Beijing clock.
const assert=require('node:assert/strict'),path=require('node:path');
const openWild=require('./wild690.ui.cjs');
const play=require(process.env.PCP_PLAYWRIGHT||'playwright');
const engine=process.env.ENGINE407||'chromium',shots=process.env.PCP_SHOTS;
const start=Date.UTC(2026,11,31,15,30);
async function check(browser,width,height,timed){
 const {page,fixture,tap,loc,errors}=await openWild(browser,width,height);
 const count=()=>page.evaluate(()=>regions858);
 const hour=i=>'[data-hour312="'+i+'"]',diff=k=>'[data-diff312="'+k+'"]';
 const choose=async i=>{
   await tap(hour(i));await loc(hour(i)+'[aria-pressed=true]').waitFor({state:'attached'});
 };
 const rows=()=>page.evaluate(()=>({
   options:[...document.querySelectorAll('#wild-owned option')].map(el=>el.textContent),
   page:document.querySelector('.wild-result-head')?.textContent,
   rows:[...document.querySelectorAll('#wild-results .wild-row')].map(el=>[el.dataset.wid,el.dataset.hitPeriod,el.textContent])
 }));
 const shot=async label=>{if(shots)await page.screenshot({path:path.join(shots,engine+'-'+width+'-wait-'+label+'.png')})};
 try{
  await page.clock.setFixedTime(start);
  await fixture('new');
  await page.evaluate(timed=>{
    if(!timed)PCP_APP.setSnap({...current690,wildPace:null},'manual');
    window.regions858=0;
    const run=PCP.predictWildRegions;
    PCP.predictWildRegions=function(...args){regions858++;return run.apply(this,args)};
  },timed);
  await tap('[data-t=wild]:visible');await loc('.ws-board').waitFor();
  const first=await count();
  if(!timed)assert.match(await loc('[data-ws-bookings883]').innerText(),/闪光预约 · 待测速/);
  await tap('[data-ws-toggle=ws-filter]');await choose(1);await loc(diff('all')).waitFor();
  assert.equal(await page.locator('[data-ws-bookings883]:visible').count(),0,'current bookings are separate from a delayed departure');
  const ready=await count();
  assert.equal(ready,first+1);
  await shot(timed?'timed':'no-speed');
  assert.equal(await loc('#ws-filter').isHidden(),true,'opening wait view should reveal the results');
  assert.match(await loc(hour(1)).innerText(),/明天 00:30/);
  const cell=loc('.time312');
  assert.match(await cell.innerText(),timed?/明天\s*00:31/:/测速/);
  if(!timed){
    assert.doesNotMatch(await cell.innerText(),/00:30|预计/);
    assert.doesNotMatch(await loc('.wild-grid .wild-row').textContent(),/预计\s*00:30/);
  }
  const layout=await page.evaluate(()=>{
    const b=document.querySelector('[data-diff312=add]'),r=b.getBoundingClientRect(),row=document.querySelector('.wild-grid .wild-row');
    const label=row.querySelector('summary').getBoundingClientRect();
    const input=document.querySelector('#wild-search'),field=input.getBoundingClientRect();
    const departure=document.querySelector('[data-hour312="1"]'),hour=departure.getBoundingClientRect();
    return {visible:b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)),first:Math.round(innerHeight-label.top),
      clipped:Math.ceil(label.bottom-innerHeight),scroll:scrollY,
      input:input.contains(document.elementFromPoint(field.x+field.width/2,field.y+field.height/2)),
      hour:departure.contains(document.elementFromPoint(hour.x+hour.width/2,hour.y+hour.height/2)),
      overflow:Math.max(document.documentElement.scrollWidth-innerWidth,row.scrollWidth-row.clientWidth)};
  });
  assert.ok(layout.visible&&layout.overflow<=1,JSON.stringify(layout));
  assert.ok(layout.input&&layout.hour&&layout.clipped<=1,'first route, departure and search must be visible together '+JSON.stringify(layout));
  if(height>=800)assert.equal(layout.scroll,0,'do not move a page that already has space');
  assert.equal(await page.locator('#wild-results .ws-overview').count(),1);
  assert.match(await loc('.wild-result-head .ws-overview').innerText(),/门槛/);
  const all=await rows();
  await page.evaluate(()=>{window.compare858=document.querySelector('[data-diff312=add]')});
  for(const k of ['add','lost','all','all']){
    await tap(diff(k));
    assert.equal(await loc(diff(k)).getAttribute('aria-pressed'),'true');
    assert.equal(await page.locator('#wild-results [data-wq-add],#wild-results [data-wq-del]').count(),0);
    assert.equal(await count(),ready,'same departure should reuse the current preview');
    assert.ok(await page.evaluate(()=>compare858===document.querySelector('[data-diff312=add]')));
    const edge=await page.evaluate(()=>document.querySelector('.wild-grid .wild-row summary').getBoundingClientRect().bottom-innerHeight);
    assert.ok(edge<=1,k+' hides the first route by '+edge+'px');
  }
  assert.deepEqual(await rows(),all);
  await choose(2);assert.equal(await count(),ready+1);
  assert.match(await loc(hour(2)).innerText(),/明天 01:30/);
  await choose(1);assert.deepEqual(await rows(),all);
  await tap(diff('add'));
  const added=await rows();assert.ok(added.rows.length);
  await tap(diff('lost'));const lost=await rows();assert.ok(lost.rows.length);
  await choose(2);await choose(1);
  await tap(diff('lost'));assert.deepEqual(await rows(),lost);
  await tap(diff('add'));assert.deepEqual(await rows(),added);
  await tap(diff('all'));
  const query=loc('#wild-search');
  const yBefore=await page.evaluate(()=>scrollY);
  await query.fill('未知图腾');await loc('.wild-grid .wild-row').waitFor();
  assert.equal(await page.evaluate(()=>scrollY),yBefore,'typing must not move the page');
  assert.match(await loc('.wild-grid .wild-row').innerText(),/未知图腾/);
  const labels=()=>page.locator('[data-diff312]').allTextContents();
  const sizes=async()=>Array.from(await labels(),s=>Number(s.match(/(\d+) 种/)[1]));
  const unique=items=>new Set(items.rows.map(r=>r[0])).size;
  const filtered=await rows();
  assert.ok(unique(filtered)>1&&unique(filtered)<12);
  assert.equal((await sizes())[0],unique(filtered),'name search must count the displayed forms');
  assert.ok(await query.evaluate(el=>el===document.activeElement));
  assert.doesNotMatch(await query.getAttribute('placeholder'),/最近可抓/);
  await shot('search');
  const regionCalls=await count();
  const sample=String(filtered.rows[0][0]);
  for(const q of ['#'+sample,'＃'+sample.replace(/\d/g,n=>String.fromCharCode(n.charCodeAt(0)+65248))]){
    await query.fill(q);
    const result=await rows();
    assert.equal(unique(result),1);assert.equal(result.rows[0][0],sample);
    assert.equal((await sizes())[0],1);
  }
  await query.fill('不存在的目标');
  assert.deepEqual(await sizes(),[0,0,0]);assert.equal((await rows()).rows.length,0);
  assert.ok(await query.evaluate(el=>el===document.activeElement));
  await shot('empty');
  for(const [key,index,source] of [['add',1,added],['lost',2,lost]]){
    await query.fill('#'+source.rows[0][0]);
    const counts=await sizes();assert.ok(counts[index]>0);
    await tap(diff(key));
    const selected=await rows();
    assert.equal(unique(selected),counts[index]);
    assert.deepEqual(await sizes(),counts);
    assert.equal(await page.locator('#wild-results [data-wq-add],#wild-results [data-wq-del]').count(),0);
  }
  await tap(diff('all'));await query.fill('');assert.deepEqual(await rows(),all);
  const restored=await sizes();assert.ok(restored[0]>12&&restored[1]>0&&restored[2]>0);
  assert.equal(await count(),regionCalls);
  await choose(1);
  await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
  assert.equal(await count(),regionCalls,'same departure should not request another forecast');
  assert.deepEqual(await rows(),all);
  assert.deepEqual(await sizes(),restored);
  await tap('.wild-result-head [data-wpage="1"]');
  await page.waitForFunction(()=>document.querySelector('.wild-result-head')?.textContent.includes('2 /'));
  await tap(diff('all'));assert.deepEqual(await rows(),all);
  const beforeChange=await count();
  await page.clock.setFixedTime(start+120000);
  await choose(1);await page.waitForFunction(n=>regions858>n,beforeChange);assert.ok(await count()>beforeChange);
  const afterTime=await count();
  await page.clock.setFixedTime(start+180000);
  await tap(diff('add'));await page.waitForFunction(n=>regions858>n,afterTime);assert.ok(await count()>afterTime);
  assert.match(await loc(hour(1)).innerText(),/明天 00:33/);
  assert.doesNotMatch(await cell.innerText(),/\d\d:\d\d/,'stale pace must not show an ETA');
  await tap(hour(0));await loc('.ws-board').waitFor();
  assert.equal(await page.locator('[data-diff312]').count(),0);
  assert.deepEqual(await page.evaluate(()=>[testStore.pcpWildLockQueue?.items?.length||0,saveWrites]),[0,0]);
  await tap('[data-ws-toggle=ws-filter]');await choose(1);await loc(diff('all')).waitFor();
  await fixture('other');await loc('.ws-board').waitFor();
  assert.equal(await page.locator('[data-diff312]').count(),0);
  assert.deepEqual(errors,[]);
  console.log('PASS wait',engine,width,timed,{first,ready,layout,visibleRows:all.rows.length});
 }finally{await page.close()}
}
(async()=>{
 const browser=await play[engine].launch({headless:true});
 try{
   for(const [w,h] of [[357,556],[292,448],[390,844],[320,680],[820,1180],[1280,800]]){
     await check(browser,w,h,true);
     if(w===390)await check(browser,w,h,false);
   }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
