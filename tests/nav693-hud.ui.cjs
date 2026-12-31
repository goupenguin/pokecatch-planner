'use strict';
// Real client layout, isolated trainer, no dispatch or save edits.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const setup=require('./heat515.ui.cjs'),play=require(process.env.PCP_PLAYWRIGHT||'playwright');
async function inspect(page,stage){
  await page.waitForFunction(()=>document.querySelector('#ug-root .map-region.ug')&&
    document.querySelector('[data-pcp=minbar].mini'));
  await page.waitForTimeout(350);
  const result=await page.evaluate(()=>{
    const hud=document.querySelector('[data-pcp=minbar]'),bar=hud.getBoundingClientRect();
    const panel=document.querySelector('#ug-root .map-region.ug'),first=panel.getBoundingClientRect();
    const controls=[...document.querySelectorAll('#ug-root :is(button,.info-tip,select),#topbar button')];
    const covered=controls.filter(node=>{
      const r=node.getBoundingClientRect();
      return r.width&&r.height&&r.top<bar.bottom&&r.bottom>bar.top&&r.left<bar.right&&r.right>bar.left;
    });
    return {top:first.top,bottom:bar.bottom,covered:covered.length,lights:hud.querySelectorAll('[data-pcp=hud-tl]').length,
      over:document.documentElement.scrollWidth-innerWidth,offset:scrollY,saved:localStorage.getItem('pcpHudMini')};
  });
  if(process.env.PCP_SHOTS)await page.screenshot({path:path.join(process.env.PCP_SHOTS,stage+'.png')});
  assert.equal(result.offset,0,stage);
  assert(result.top>=result.bottom,stage+' clock overlaps title '+JSON.stringify(result));
  assert.equal(result.covered,0,stage);
  assert.equal(result.lights,3,stage);
  assert(result.over<=1,stage);
  assert.equal(result.saved,null,stage);
  console.log('PASS',stage,JSON.stringify(result));
}
(async()=>{
  if(process.env.PCP_SHOTS)fs.mkdirSync(process.env.PCP_SHOTS,{recursive:true});
  for(const engine of process.env.ENGINE407?[process.env.ENGINE407]:['chromium','firefox']){
    const browser=await play[engine].launch({headless:true});
    try{
      for(const width of [390,820,1280])await setup(browser,width,async page=>{
        const enter=()=>page.evaluate(()=>{visit515('underground');scrollTo(0,0)});
        await enter();await inspect(page,engine+'-'+width);
        if(width!==390)return;
        await page.setViewportSize({width:844,height:390});
        await inspect(page,engine+'-landscape');
        await page.setViewportSize({width:390,height:844});
        await page.evaluate(()=>{visit515('team');scrollTo(0,0)});
        await page.waitForFunction(()=>document.querySelector('#screen-team.active [data-qtab679]'));
        await enter();await inspect(page,engine+'-return');
      });
    }finally{await browser.close()}
  }
})().catch(e=>{console.error(e);process.exitCode=1});
