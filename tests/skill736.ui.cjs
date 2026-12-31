'use strict';
// No live account or browser profile. Exercise the actual skill button + worker.
const {prepare699}=require('./slim699.ui.cjs');
const assert=require('node:assert/strict'),path=require('node:path');
const play=require(process.env.PCP_PLAYWRIGHT||'playwright');
const engine=process.env.ENGINE407||'chromium';
async function run(browser,width,height){
 const {page,load,errors}=await prepare699(browser,width,height);
 try{
  await load();
  await page.evaluate(end=>{
   const mons=[383,74451,473].map((id,i)=>({uid:i+1,id,level:100,rank:5,shiny:true,ban:[]}));
   const snap=PCP.slim({mons,team:[1,2,3],trainer:{since:1,id:736},
    adv:{unlocked:101,chapter:1,node:0,nodes:[{type:'wild',name:'Route 1'}]},mega:{},elite:{},wildN:100},{client640:true});
   snap.world736={n:3,stage:'capture',captureEnd:end,second:true,caught:true,ready:true,
    types:['ghost','electric','fire'],hpx:[1.28,1.64,1.18,1.27]};
   snap.elite={493:{ed:3,t:4}};
   window.sample736=snap;PCP_APP.setSnap(snap,'manual');
  },Math.max(Date.now(),Date.UTC(2026,11,31))+864e5);
  const tap=locator=>locator[width<1000?'tap':'click']();
  await tap(page.locator('#tabs [data-t=lv]').first());
  await tap(page.locator('#tabs [data-t=box]').first());
  const shelf=page.locator('#skills94');
  for(const sel of ['#skills94','[data-fold=compare99]']){
   if(!await page.locator(sel).evaluate(el=>el.open))await tap(page.locator(sel+'>summary'));
  }
  await shelf.locator('#foe94').selectOption('493');
  await tap(shelf.locator('[data-skill]'));
  const result=shelf.locator('[data-tip93]');
  await result.waitFor({state:'visible',timeout:20000});
  assert.match(await result.innerText(),/第 3 期 · 精英 5 档/);
  await result.scrollIntoViewIfNeeded();
  const dims=await result.evaluate(el=>{
    const r=el.getBoundingClientRect();
    return [el.scrollWidth-el.clientWidth,r.left,r.right-innerWidth,r.height,document.documentElement.scrollWidth-innerWidth];
  });
  assert.ok(dims[0]<=1&&dims[1]>=-1&&dims[2]<=1&&dims[3]>30&&dims[4]<=1,JSON.stringify(dims));
  if(process.env.SHOTS715)await page.screenshot({path:path.join(process.env.SHOTS715,engine+'-'+width+'-skill736.png')});
  await page.evaluate(()=>PCP_APP.setSnap({...sample736,world736:{...sample736.world736,stale:true}},'manual'));
  await shelf.getByText('请先打开世界首领页同步本期进度').waitFor();
  assert.equal(await result.count(),0);
  assert.equal(await shelf.locator('[data-skill]').count(),0);
  assert.deepEqual(await page.evaluate(()=>[saveWrites,localStorage.getItem('gachamon-save-v1')]),[0,null]);
  assert.deepEqual(errors,[]);
  console.log('PASS skill736',engine,width,height,'real worker, expiry, zero save writes');
 }catch(err){console.error(errors,await page.locator('#skills94').innerText().catch(()=>''));throw err}
 finally{await page.close()}
}
(async()=>{
 const browser=await play[engine].launch({headless:true});
 try{for(const size of [[390,844],[820,1180],[1280,800]])await run(browser,...size)}
 finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
