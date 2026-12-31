'use strict';
// Real game navigation markup and CSS, offline synthetic page407 storage. No live game or account.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),run=require('./page407.cjs');
const official=file=>fs.readFileSync(path.resolve(process.env.PCP_OFFICIAL||'dist/official',file),'utf8');
const boot=official('fetch440-boot.js'),css=official('game440.css');
const aside=boot.match(/<aside class="side" id="side">[\s\S]*?<\/aside>/)?.[0];
const friends=boot.match(/<section class="screen" id="screen-friends">[\s\S]*?<\/section>/)?.[0];
assert.ok(aside&&friends);
const engine=process.env.ENGINE407||'chromium';
if(process.env.PCP_SHOTS)fs.mkdirSync(process.env.PCP_SHOTS,{recursive:true});
async function check(page,errors){
 const width=page.viewportSize().width;
 page.setDefaultTimeout(5800);
 await page.route('**/planner.html*',r=>r.fulfill({path:'chrome/planner.html'}));
 await page.addInitScript(()=>{if(parent!==window)window.browser=parent.browser});
 await page.addStyleTag({content:css});
 await page.evaluate(({aside,friends})=>{
  document.documentElement.className='px';
  document.querySelector('#ug-root').remove();picker.remove();
  const app=document.createElement('div');app.id='app';
  app.innerHTML=aside+'<main id="main">'+friends+'</main>';
  const btn=app.querySelector('[data-screen=friends]'),screen=app.querySelector('#screen-friends');
  screen.querySelector('#friends-root').innerHTML='<span>离线好友列表</span>';
  window.friend444={btn,screen,clicks:0,initial:btn.outerHTML,content:screen.innerHTML};
  btn.onclick=()=>{friend444.clicks++;screen.classList.add('active')};
  document.body.prepend(app);
  window.save444=localStorage.getItem('gachamon-save-v1');
  setup407.pcpSnap=PCP.slim(mock);
  const get=browser.storage.local.get;
  browser.storage.local.get=async keys=>keys==null?setup407:get(keys);
 },{aside,friends});
 const head=page.locator('#tabs [aria-controls=pcp-tech408]'),list=page.locator('#pcp-tech408');
 const tap=locator=>width<1200?locator.tap():locator.click();
 await head.waitFor();
 assert.equal(await head.count(),1);
 assert.equal(await head.getAttribute('aria-expanded'),'false');
 assert.equal(await list.isVisible(),false);
 const shot=async name=>{if(process.env.PCP_SHOTS)await page.screenshot({path:path.join(process.env.PCP_SHOTS,'nav444-'+engine+'-'+width+'-'+name+'.png')})};
 const bottom=page.locator('#tabs > button:not(.locked):visible,#tabs > div > .nav-grp-h:visible');
 assert.equal(await bottom.count(),width===390?10:9);
 const checkIcons=async()=>{
  for(const icon of await bottom.all())await icon[width<1200?'tap':'click']({trial:true,timeout:1800});
 };
 if(width===390){
  // #tabs arrived after the HUD had restored its bottom-right position.
  // Simulate the native dock growing and then returning to normal.
  const fits=()=>page.waitForFunction(()=>{
   const bar=document.querySelector('[data-pcp=minbar]'),tabs=document.querySelector('#tabs');
   return bar&&bar.getBoundingClientRect().bottom<=tabs.getBoundingClientRect().top;
  },null,{timeout:2400});
  await fits();
  const dock=page.locator('#tabs');
  const height=await dock.evaluate(t=>t.getBoundingClientRect().height);
  await dock.evaluate((t,h)=>t.style.setProperty('height',h+'px','important'),height+24);
  assert(await dock.evaluate(t=>t.getBoundingClientRect().height)>height);
  await fits();await dock.evaluate(t=>t.style.removeProperty('height'));await fits();
 }
 await checkIcons();
 await shot('closed');
 await tap(head);
 assert.equal(await head.getAttribute('aria-expanded'),'true');
 assert.equal(await list.isVisible(),true);
 assert.deepEqual(await list.locator('button').evaluateAll(els=>els.map(b=>b.dataset.pcpNav)),['candy','bloc','ug','wild','casino','rem','legacy']);
 await shot('open');
 if(width>640){
  // Verify that scrolling reaches the native footer. Trial actions do not follow links.
  const footer=page.locator('#side .side-foot :is(button,a):visible');
  assert.equal(await footer.count(),2);
  for(const icon of await footer.all())await icon[width<1200?'tap':'click']({trial:true});
 }
 for(const [key,target] of [['rem','rem'],['legacy','home'],['wild','wild']]){
  if(!await list.isVisible())await tap(head);
  await tap(list.locator('[data-pcp-nav='+key+']'));
  const frame=page.locator('iframe[data-pcp=panel]');
  await frame.waitFor();
  assert.equal(new URL(await frame.getAttribute('src')).searchParams.get('jump'),target);
  const panel=page.frameLocator('iframe[data-pcp=panel]');
  await panel.locator('#main').waitFor();
  const view=await (await frame.elementHandle()).contentFrame();
  await view.waitForFunction(()=>window.PCP_APP?.data()?.moves);
  await view.waitForFunction(t=>document.querySelector('[data-t="'+t+'"][aria-current=page]')&&document.querySelector('#main')?.innerText.length>12,target);
  await shot(key);
  const minimize=key==='legacy';
  await tap(page.locator('[data-pcp=tl]').nth(minimize?1:0));
  await frame.waitFor({state:'detached'});
  // A browser may deliver a late touchend / compatibility mouse event
  // after the title bar disappears. None of these is a fresh press.
  const bar=page.locator('[data-pcp=minbar]');
  await bar.waitFor({state:'visible'});
  assert.equal(await bar.evaluate(el=>el.classList.contains('mini')),!minimize);
  assert.deepEqual(await bar.evaluate(el=>{
   const out=[];
   el.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,isPrimary:true,button:0}));
   for(const type of ['touchend','mousedown','mouseup','click']){
    const ev=new MouseEvent(type,{bubbles:true,cancelable:true,detail:1});
    out.push(el.dispatchEvent(ev));
   }
   return out;
  }),[false,false,false,false]);
  assert.equal(await frame.count(),0);
  // A fresh trusted tap must work on the first try, including outside the HUD.
  if(key==='rem'){
   await tap(bar.locator('.pcp-mini-ic'));
   assert.equal(await bar.evaluate(el=>el.classList.contains('mini')),false);
  }else if(key==='legacy'){
   const open=await list.isVisible();
   if(width===1280)await head.press('Enter');
   else await tap(head);
   assert.equal(await list.isVisible(),!open);
   assert.equal(await head.getAttribute('aria-expanded'),String(!open));
  }else{
   await tap(page.locator('#tabs [data-screen=friends]'));
   assert.equal(await page.evaluate(()=>friend444.clicks),1);
  }
 }
 if(await list.isVisible())await tap(head);
 await checkIcons();
 assert(await page.evaluate(()=>{
  const {btn,screen,initial,content,clicks}=friend444;
  return btn===document.querySelector('#tabs [data-screen=friends]')&&btn.outerHTML===initial&&clicks===1&&
   screen===document.querySelector('#screen-friends.active')&&screen.innerHTML===content&&
   save444===localStorage.getItem('gachamon-save-v1');
 }));
 assert.deepEqual(errors,[]);
 console.log('PASS',engine,width);
}
(async()=>{
 for(const [width,height] of [[390,844],[820,1180],[1280,800]])await run(check,{width,height,mini:true,economy:false});
})().catch(e=>{console.error(e);process.exitCode=1});
