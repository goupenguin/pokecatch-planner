'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const pw=require(process.env.PCP_PLAYWRIGHT||'playwright');
const {prepare699}=require('./slim699.ui.cjs');
const engine=process.env.ENGINE407||'chromium',shots=process.env.PCP_SHOTS;
const sizes=[[320,720],[360,780],[375,812],[390,844],[430,850],[466,824],[480,850],[540,930],[590,886],[600,900],[621,910],[768,1024],[820,1180],[1280,800]];
async function check(browser,embedded){
  const {page,load,fixture,errors}=await prepare699(browser,390,844,undefined,embedded);
  try{
    const p=await load();await fixture('normal');
    assert.equal(await p.locator('#minpanel').isVisible(),embedded);
    assert.equal(await p.locator('#closepanel').isVisible(),embedded);
    assert.equal(await p.locator('[data-pilot7],[data-fold="rare169"],[data-fold="v7-pilot"]').count(),0);
    assert.equal(await p.locator('header [data-pilot-jump105]').innerText(),'常用');
    await p.locator('.cockpit7 [data-game2111]').waitFor();
    const failures=[];
    for(const [width,height] of sizes){
      await page.setViewportSize({width,height});
      await page.waitForTimeout(110);
      for(const font of [100,130]){
        const result=await p.evaluate(async font=>{
          PCP_APPLY_PREF({fit:'auto',font224:font});
          await document.fonts.ready;
          await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
          const q=s=>document.querySelector(s);
          const names='header #buddy,header h1,header #ver,header #pcpclock,header>button,header .tools2111 button,header>details>summary,#tabs button';
          const nodes=[...document.querySelectorAll(names)].filter(n=>n.getClientRects().length&&n.offsetWidth);
          const label=n=>n.id||n.getAttribute('aria-label')||n.textContent.trim();
          const bad=[];
          for(const [i,n] of nodes.entries()){
            const {left:l,right:r,top:t,bottom:b}=n.getBoundingClientRect();
            const touch=n.matches('button,summary'),tab=n.closest('.subtabs');
            if((!tab&&(l< -1||r>innerWidth+1))||t< -1||n.scrollWidth>n.clientWidth+2)bad.push([label(n),'clipped',Math.round(l),Math.round(r),n.scrollWidth-n.clientWidth]);
            if(touch&&b-t<43)bad.push([label(n),'short',Math.round(b-t)]);
            for(const other of nodes.slice(i+1)){
              const x=other.getBoundingClientRect();
              if(l<x.right-1&&r>x.left+1&&t<x.bottom-1&&b>x.top+1)bad.push([label(n),'overlaps',label(other)]);
            }
          }
          if(document.documentElement.scrollWidth>innerWidth+1)bad.push(['page',document.documentElement.scrollWidth-innerWidth]);
          return {bad,y:Math.round(q('#tabs').getBoundingClientRect().bottom)};
        },font);
        if(result.bad.length)failures.push([width,font,result.bad]);
        if(shots&&([320,390,820,1280].includes(width)||result.bad.length)){
          fs.mkdirSync(shots,{recursive:true});
          await page.screenshot({path:path.join(shots,[engine,embedded?'embedded':'standalone',width,font].join('-')+'.png')});
        }
      }
    }
    console.log(engine,embedded?'embedded':'standalone',JSON.stringify(failures));
    await page.setViewportSize({width:390,height:844});
    await p.evaluate(()=>PCP_APPLY_PREF({fit:'auto',font224:100}));
    await p.locator('header [data-find218]').tap();await p.locator('dialog[open]').waitFor();
    await page.keyboard.press('Escape');
    await p.locator('header [data-today2112]').tap();await p.locator('dialog[open] [data-today-list]').waitFor();
    await page.keyboard.press('Escape');
    await p.locator('#tools>summary').tap();await p.locator('[data-zoom="1"]').tap();
    assert.equal(await p.locator('#zoom-value').textContent(),'91%');
    await p.locator('header [data-pilot-jump105]').tap();
    await p.locator('.cockpit7').waitFor();
    await p.locator('header [data-find218]').tap();
    const query=p.locator('dialog[open] input').first();
    await query.fill('挂机与轮班');
    const dest=p.locator('dialog[open] [data-dest2112="home:pilot"]');
    assert.equal(await dest.innerText(),'常用功能');
    await dest.tap();await p.locator('.cockpit7 [data-fold="guide96"]').waitFor();
    await p.locator('header [data-find218]').tap();await query.fill('挂机地点');
    await p.locator('dialog[open] [data-dest2112=farm]').tap();
    const back=p.locator('.farmLinks162 [data-pilot-jump105]');
    assert.equal(await back.innerText(),'‹ 常用功能');
    await back.tap();await p.locator('.cockpit7 [data-game2111]').waitFor();
    assert.equal(await p.locator('[data-pilot7]').count(),0);
    assert.deepEqual(errors,[]);assert.equal(await p.evaluate(()=>saveWrites),0);
    return failures.length;
  }finally{await page.close()}
}
(async()=>{
  const browser=await pw[engine].launch({headless:true});
  try{
    const n=await check(browser,false)+await check(browser,true);
    assert.equal(n,0);
    console.log('PASS',engine,sizes.length,'sizes, two font settings, both contexts, search, checklist, zoom and live shortcuts');
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
