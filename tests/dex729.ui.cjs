'use strict';
// Actual panel and predictions, synthetic trainer. No request to a live game.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const play=require(process.env.PCP_PLAYWRIGHT||'playwright'),openWild=require('./wild690.ui.cjs');
const engine=process.env.ENGINE407||'chromium',shots=process.env.PCP_SHOTS;
const card='[data-pcp="living-shiny679"]',region=card+' [data-fold="living-regions729"]';
const setStock=async (page,stock,dex,other={})=>await page.evaluate(({stock,dex,other})=>{
  const base=current690,mons=stock.map((m,j)=>({u:100+j,r:0,l:23,w:'box',s:1,...(typeof m==='number'?{i:m}:m)}));
  const s={...base,team:[],mons,dexShiny:dex,...other};window.current690=s;PCP_APP.setSnap(s,'manual')
},{stock,dex,other});
async function run(browser,width,height){
  const {page,errors,fixture,loc,tap}=await openWild(browser,width,height);
  const stock=[79,79,70,116,47901,47902,20101,73831],dex=[79,70,116,47901,47902,25,73831];
  const wait=sel=>loc(sel).waitFor(),waitGoal=mode=>wait(card+' [data-goal679="'+mode+'"][aria-pressed=true]');
  const frame=()=>page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))));
  const point=async sel=>{
    const el=loc(sel);
    await el.waitFor();
    // The collection is below the results. Scroll to the section first and then only tap the verified point.
    await el.evaluate(e=>e.scrollIntoView({block:'center',behavior:'instant'}));
    await frame();
    const [x,y,ok]=await el.evaluate(b=>{
      const r=b.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;
      return [x,y,r.left>=-1&&r.right<=innerWidth+1&&r.top>=0&&r.bottom<=innerHeight&&b.contains(document.elementFromPoint(x,y))];
    });
    assert.ok(ok,sel+' blocked at '+x+','+y);
    if(width<1000)await page.touchscreen.tap(x,y);else await page.mouse.click(x,y);
  };
  const geometry=()=>loc(card).evaluate(node=>{
    const visible=[...node.querySelectorAll('summary,button,td,th')].filter(b=>{
      if(!b.offsetHeight||!b.offsetWidth)return false;
      return !(b.tagName==='SUMMARY'?b.parentElement.parentElement:b).closest('details:not([open])');
    });
    const rects=visible.map(b=>b.getBoundingClientRect());
    const overlap=rects.some((a,i)=>rects.slice(i+1).some(b=>a.left<b.right-1&&b.left<a.right-1&&a.top<b.bottom-1&&b.top<a.bottom-1));
    return {overflow:Math.max(node.scrollWidth-node.clientWidth,document.documentElement.scrollWidth-innerWidth),
      overlap,rects:rects.map(b=>[b.x,b.y,b.width,b.height])};
  });
  const audit=async(name,section)=>{
    if(section)await loc(section).evaluate(e=>e.scrollIntoView({block:'center',behavior:'instant'}));
    await page.waitForTimeout(145);
    const a=await geometry();
    assert.ok(a.overflow<=1&&!a.overlap,name+JSON.stringify(a));
    await page.waitForTimeout(180);assert.deepEqual(await geometry(),a,'stable '+name);
    if(shots){
      fs.mkdirSync(shots,{recursive:true});
      await page.screenshot({path:path.join(shots,[engine,width,'dex729',name].join('-')+'.png')});
    }
  };
  const search=async id=>{await loc('#wild-search').fill('#'+id);await frame()};
  const queue=()=>page.evaluate(()=>testStore.pcpWildLockQueue?.items||[]);
  try{
    await fixture('new');await setStock(page,stock,dex);
    await tap('[data-t=wild]:visible');await wait('.ws-lead');
    assert.equal(await page.locator(card+' [data-goal679]').count(),0,'lazy until opened');
    await point(card+'>summary');await waitGoal('live1');
    assert.match(await loc(card+'>summary').innerText(),/图鉴 6\/721 · 活体 7\/907/);
    await point(card+' [data-goal679=live2]');await waitGoal('live2');
    assert.match(await loc('[data-goal679=live2]').innerText(),/8\/1387/);
    await audit('goals',card+' [data-goal679=live2]');
    await point(region+'>summary');await wait(region+' table');
    assert.equal(await page.locator(region+' tbody tr').count(),6);
    assert.ok((await loc(region+' table').boundingBox()).height<300,'six regions remain a compact table');
    const row=await loc('[data-region729=sinnoh]').innerText();
    assert.match(row,/神奥\s+1\/107\s+2\/\d+\s+2\/\d+\s+2\/\d+/);
    await audit('regions',region);
    // The collection card remains available while browsing ordinary catches.
    await point('[data-normal506=open]');await wait('#query506');
    await point(card+' [data-wid729="111"]');await wait('#wild-search');await wait('.ws-chosen');await wait('.wild-grid [data-wq-add]');
    assert.equal(await loc('#wild-owned').inputValue(),'goal');
    assert.equal(await loc('#wild-search').inputValue(),'#111');
    assert.match(await loc('.wild-grid [data-wq-add]').getAttribute('aria-label'),/独角犀牛/);
    await point('[data-normal506=open]');await wait('#query506');
    await point(card+' [data-wfilt679=goal]');await wait('#wild-search');
    await page.waitForFunction(()=>document.querySelector('#wild-search').value==='');
    for(const id of [79,70]){
      await search(id);await wait('.ws-empty [data-wfilt=keep2]');
      assert.equal(await page.locator('#wild-results [data-wq-add]').count(),0);
    }
    await search(116);await wait('.wild-grid [data-wq-add]');
    assert.match(await loc('.wild-grid [data-wq-add]').getAttribute('aria-label'),/墨海马/);
    await setStock(page,[...stock,116],dex);
    await wait('.ws-empty [data-wfilt=keep2]');
    assert.match(await loc('[data-goal679=live2]').innerText(),/9\/1387/);
    assert.equal(await loc('#wild-search').inputValue(),'#116');
    await audit('complete','#wild-results .ws-empty');
    await point('.ws-empty [data-wfilt=keep2]');await wait('.wild-grid [data-wq-add]');
    assert.equal(await loc('#wild-owned').inputValue(),'keep2');
    assert.match(await loc('.wild-grid [data-wq-add]').getAttribute('aria-label'),/墨海马/);
    await point(card+' [data-goal679=live1]');await waitGoal('live1');
    await point(card+' [data-wfilt679=goal]');await page.waitForFunction(()=>document.querySelector('#wild-owned')?.value==='goal');
    await search(116);await wait('.ws-empty');
    await setStock(page,stock.filter(i=>i!==116),dex);
    await wait('.wild-grid [data-wq-add]');
    await point(card+' [data-goal679=fam1]');await waitGoal('fam1');await wait('.ws-empty');
    await search(111);await wait('.wild-grid [data-wq-add]');
    assert.deepEqual(await queue(),[]);
    await point('.wild-grid [data-wq-add]');
    await page.waitForFunction(()=>testStore.pcpWildLockQueue?.items?.length===1);
    const booked=await queue();
    assert.equal(booked[0].formId||booked[0].id,111);
    await frame();
    await point(card+' [data-goal679=live2]');await waitGoal('live2');
    assert.deepEqual(await queue(),booked,'changing the goal must not touch an existing reservation');
    await fixture('other');await frame();
    if(!await loc(card).evaluate(n=>n.open))await point(card+'>summary');
    await waitGoal('live1');
    assert.equal(await page.evaluate(()=>saveWrites),0);assert.deepEqual(errors,[]);
    console.log('PASS DEX729',engine,width,height,'6 regions, exact form, 2/2 removed, +1 manual, 1/1, dex, queue and owner');
  }finally{await page.close()}
}
(async()=>{
  const browser=await play[engine].launch({headless:true});
  try{for(const [w,h] of [[390,844],[820,1180],[1280,800]])await run(browser,w,h)}
  finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
