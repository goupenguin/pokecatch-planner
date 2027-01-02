'use strict';
// Use the actual native Pokédex and its VGrid, including offscreen measurements.
// The plugin's own collection page has a different test (dex729).
const assert=require('node:assert/strict'),path=require('node:path');
const play=require(process.env.PCP_PLAYWRIGHT||'playwright'),setup=require('./heat515.ui.cjs');
const engine=process.env.ENGINE407||'chromium',shots=process.env.PCP_SHOTS;
const region='.dex-region[data-region=kalos]',cells=region+' .dex-cell';
const missing=[66601,66602,66604,66606,66607,66608,66609,66610,66611,66612,66613,66614,
  67601,67602,67603,67605,67606,67607,67608,67609];
async function enter(page){
  await page.evaluate(gaps=>{
    const a=real440,G=a.Game,s=G.S;
    s.adv.unlocked=a.STORY.CHAPTERS.length-1;
    for(const r of a.STORY.REGIONS)if(s.travel.to.includes(r.key))r.open=true;
    const ids=new Set([...a.POKEDEX.map(v=>v.id),...a.FORMS.LIST.map(v=>v.id),...a.UNOWN.ids]);
    s.mons=[...ids].map((id,i)=>({...G.makeMon(id,88),uid:i+1,id,
      shiny:!gaps.includes(id)&&(id>=650||id%3===0)}));
    s.dex=Object.fromEntries(s.mons.map(v=>[v.id,{caught:1,firstAt:1,shiny:v.shiny}]));
    s.seenShiny={};
  },missing);
  // Wait out the game's 300 ms ownership memo used by the preceding Team page.
  await page.waitForFunction(()=>real440.Game.dexState(650,true)==='caught');
  await page.evaluate(()=>visit515('pokedex'));
  await page.locator('#dex-shiny').click();
  await page.locator('#dex-sf .sf-f').click();
  await page.locator('#dex-sf [data-t=missing]').click();
  const done=page.locator('#dex-sf .sf-ok');
  if(await done.isVisible())await done.click();else await page.keyboard.press('Escape');
  await page.locator('#dex-active [data-clear=status]').waitFor();
  await page.waitForFunction(()=>!document.querySelector('#dex-regions .vg-flat'));
}
async function check(page,stage,expected=missing){
  await page.mouse.move(5,5);
  await page.locator(region).evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}));
  await page.waitForFunction(({sel,n})=>document.querySelectorAll(sel).length===n,{sel:cells,n:expected.length});
  await page.waitForTimeout(360); // Native filter/size transitions.
  const result=await page.locator(region).evaluate(el=>{
    const rect=b=>b.getBoundingClientRect(),grid=el.querySelector('.dex-grid'),g=rect(grid);
    const style=getComputedStyle(grid),cols=style.gridTemplateColumns.split(' ').length,gap=parseFloat(style.rowGap);
    const rows=[],ids=[],bad=[];
    const bar=rect(document.querySelector('[data-pcp=minbar]'));
    for(const node of document.querySelectorAll('#dex-search,#dex-shiny,#dex-sf .sf-f,#dex-active [data-clear]')){
      const r=rect(node);
      if(r.width>0&&r.height>0&&r.left<bar.right&&r.right>bar.left&&r.top<bar.bottom&&r.bottom>bar.top)bad.push(node.id||node.outerHTML.slice(0,60));
    }
    for(const card of el.querySelectorAll('.dex-cell')){
      const i=ids.length,r=rect(card),j=Math.floor(i/cols);
      const number=rect(card.querySelector('.num'));
      ids.push(+card.dataset.id);
      if(i%cols===0)rows.push({top:r.top,bottom:r.bottom});
      if(!r.width||!r.height||r.left<g.left-1||r.right>g.right+1||
         Math.abs(rows[j].top-r.top)>1||number.bottom>r.bottom+1||number.top<r.top-1)bad.push('card '+ids[i]);
    }
    const gaps=rows.slice(1).map((r,i)=>r.top-rows[i].bottom);
    return {ids,cols,gap,gaps,bad,end:g.bottom-rows.at(-1).bottom,
      active:document.documentElement.hasAttribute('data-pcp-boost579'),
      onScreen:g.bottom>0&&g.top<innerHeight,mini:document.querySelector('[data-pcp=minbar]').classList.contains('mini')};
  });
  console.log(engine,stage,JSON.stringify(result));
  if(shots)await page.screenshot({path:path.join(shots,'dex904-'+engine+'-'+stage+'.png')});
  assert.deepEqual(result.ids,expected,stage+' id order');
  assert(result.active&&result.onScreen&&result.mini,stage+' page, acceleration and HUD');
  assert.deepEqual(result.bad,[],stage+' misaligned card or blocked control');
  assert(result.gaps.every(n=>Math.abs(n-result.gap)<1)&&Math.abs(result.end)<1,stage+' row gaps and last row');
  if(page.viewportSize().width===760)assert.equal(result.cols,3);
}
async function detail(page,id){
  const cell=page.locator(cells+'[data-id="'+id+'"]'),num=await cell.locator('.num').innerText();
  await cell.tap();
  const card=page.locator('.dexcard .dc-head');
  await card.waitFor();
  // The heading prints the base number. The native art URL identifies the precise form.
  assert.equal(await card.locator('.dc-sum span').first().innerText(),num.split('-')[0]);
  const art=await page.locator('.dexcard .dc-hero img.art').first().getAttribute('src');
  assert.equal(/\/shiny\/(\d+)\.(?:png|gif)$/.exec(new URL(art,page.url()).pathname)?.[1],String(id),'expected the tapped shiny form '+art);
  await card.locator('button.dc-x').click();
  await card.waitFor({state:'hidden'});
}
async function run(browser,width){
  await setup(browser,width,async page=>{
    await enter(page);
    await check(page,String(width));
    if(width!==760)return;
    await detail(page,66614);
    await detail(page,67601);
    for(const [w,h] of [[1180,760],[390,844],[760,1180]]){
      await page.setViewportSize({width:w,height:h});
      await page.waitForTimeout(350);
      await check(page,'rotate-'+w);
    }
    await page.locator('#dex-search').fill('676');
    await page.waitForFunction(()=>document.querySelector('#dex-active [data-clear=q]')&&!document.querySelector('#dex-regions .vg-flat'));
    await check(page,'search',missing.filter(id=>id>67000));
    await page.locator('#dex-active [data-clear=q]').click();
    await page.waitForFunction(()=>!document.querySelector('#dex-regions .vg-flat'));
    await page.locator('#dex-shiny').click();
    await page.locator('#dex-empty').waitFor();
    await page.locator('#dex-shiny').click();
    await check(page,'back');
    await page.evaluate(()=>{document.querySelector('#screen-pokedex').classList.remove('active')});
    await page.waitForFunction(()=>!document.body.hasAttribute('data-pcp-dock694')&&!document.querySelector('[data-pcp=minbar]').classList.contains('mini'));
    assert.equal(await page.evaluate(()=>localStorage.getItem('pcpHudMini')),null,'temporary HUD must not persist');
  });
}
async function positioned(browser){
  await setup(browser,760,async page=>{
    await enter(page);
    await page.locator(region).evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}));
    await page.waitForFunction(()=>!!document.querySelector('.dex-region[data-region=kalos] .dex-cell'));
    const r=await page.locator('[data-pcp=minbar]').boundingBox();
    assert.deepEqual([r.x,r.y],[16,338],'keep manually placed HUD');
    assert.equal(await page.evaluate(()=>document.body.hasAttribute('data-pcp-dock694')),false);
  },page=>page.evaluate(()=>{
    localStorage.setItem('pcpHudMini','1');
    return browser.storage.local.set({pcpToastPos:{x:16,y:338}});
  }));
}
(async()=>{
  const browser=await play[engine].launch({headless:true});
  try{
    for(const width of [760,390,820,1280])await run(browser,width);
    await positioned(browser);
  }
  finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
