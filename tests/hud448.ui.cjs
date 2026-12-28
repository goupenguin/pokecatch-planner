'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),run=require('./page407.cjs');
const src=fs.readFileSync('chrome/app.js','utf8');
const busEnd=src.indexOf('// One clock drives visible-page recurring work.');
const start=src.indexOf('let RESETMSG=null;'),end=src.indexOf('const plannerNotes=',start);
assert(busEnd>0&&start>busEnd&&end>start);
assert.equal((src.match(/\bresetCard\(\)/g)||[]).length,2,'definition and one mount');
async function check(page,errors){
  const bar=page.locator('[data-pcp=minbar]');
  await bar.locator('.pcp-mini-ic').tap();
  assert.equal(await page.locator('[data-pcp=minbar].mini').count(),0);
  assert.ok(await page.locator("[data-pcp=resetbtn]:visible,#pcpreset:visible").count()<=1);
  assert.equal(await bar.locator('[data-pcp=autorst] [data-a=go]').count(),1);
  assert.equal(await page.evaluate(()=>!!window.__pcpAutoResetState()?.on),false);
  await page.evaluate(()=>{
    const root=document.createElement('div');
    root.id='modal-root';root.className='open';
    root.style.cssText='display:flex;justify-content:center;position:fixed;inset:0';
    root.innerHTML='<div class="pcp-native-slot" data-pcp-slot="taste-modal" style="width:650px">旧口味</div>'+
      '<div class="mon-modal" style="width:380px;max-width:95%"><div class="mon-card"><div class="dc-head"><h2>超梦</h2></div>'+
      '<div class="dc-hero"><img class="art" width="80" height="80" alt="头像" src="data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%2280%22 height=%2280%22%3E%3Ccircle cx=%2240%22 cy=%2240%22 r=%2240%22/%3E%3C/svg%3E"></div>'+
      '<button>提升等阶</button></div></div>';
    document.body.append(root);
    for(let i=0;i<40;i++)window.__pcpBarRefresh();
  });
  await bar.waitFor({state:'hidden'});
  assert.equal(await page.locator('[data-pcp-slot=taste-modal]').isVisible(),false);
  await page.waitForFunction(()=>document.querySelector('.dc-hero img')?.naturalWidth);
  for(const s of ['h2','img','button']){
    assert(await page.locator('.mon-card '+s).evaluate(el=>{
      const r=el.getBoundingClientRect();
      return r.width>0&&r.height>0&&r.left>=0&&r.right<=innerWidth&&r.bottom<=innerHeight&&
        el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
    }),s);
  }
  await page.evaluate(()=>{document.querySelector('#modal-root').remove();window.__pcpBarRefresh()});
  await bar.waitFor({state:'visible'});
  assert.deepEqual(errors,[]);
  // Separate blank parent captures messages without loading the game listener.
  const host=await page.context().browser().newPage({hasTouch:true,viewport:page.viewportSize()});
  await host.setContent('<iframe style="width:95%;height:350px"></iframe>');
  await host.evaluate(()=>{window.calls=[];onmessage=e=>calls.push(e.data.pcp)});
  const frame=host.frames()[1];
  await frame.addStyleTag({path:'chrome/style.css'});
  await frame.addScriptTag({content:src.slice(0,busEnd)+'let SNAP={rst:{}},esc=s=>s;\n'+src.slice(start,end)+
    '\nwindow.mount=why=>{SNAP.rst.why=why;document.body.innerHTML="<main>"+resetCard()+"</main>"};mount("");'});
  await frame.locator('#pcp-auto-settings').tap();
  await frame.locator('#pcpreset').tap();
  await host.waitForFunction(()=>calls.length>=2);
  assert.deepEqual(await host.evaluate(()=>calls),['show-autoreset','reset']);
  await frame.evaluate(()=>mount('活动'));
  const btn=frame.locator('#pcpreset');
  assert.equal(await btn.getAttribute('aria-disabled'),'true');
  const r=await btn.boundingBox();
  await host.touchscreen.tap(r.x+r.width/2,r.y+r.height/2);
  await frame.evaluate(()=>parent.postMessage({pcp:'done'},'*'));
  await host.waitForFunction(()=>calls.includes('done'));
  const calls=await host.evaluate(()=>calls);
  console.log(process.env.ENGINE407,page.viewportSize().width,'HUD/detail OK, messages',calls);
  return calls.filter(c=>c==='reset').length;
}
(async()=>{
  const results=[];
  for(const [width,height] of [[390,844],[820,1180],[1280,800]])
    await run(async(...args)=>results.push(await check(...args)),{width,height,mini:true});
  assert.deepEqual(results,[1,1,1],'disabled reset must not send a second request');
})().catch(e=>{console.error(e);process.exitCode=1});
