'use strict';
// Offline client and synthetic save. Observe delivery errors without filtering
// messages, preventing default, or replacing the client's ResizeObserver.
const assert=require('node:assert/strict');
const setup=require('./heat515.ui.cjs');
const pw=require(process.env.PCP_PLAYWRIGHT||'playwright');
const trace=process.env.TRACE701==='1',script=process.env.SCRIPT701;
if(script)process.env.REF515='off';
const off=!script&&process.env.REF515==='off';
process.env.BOX515||='1544';
async function start(page){
  await page.addInitScript(()=>{
    const obs=window.grid701={errors:[],sizes:[],writes:[]};
    window.addEventListener('error',e=>obs.errors.push(e.message));
    // No forced layout inside either observer.
    window.watch701=()=>{
      const g=document.getElementById('pc-grid');
      const ro=new ResizeObserver(entries=>{
        for(const {contentRect:r} of entries)
          obs.sizes.push([r.width,r.height]);
      });
      ro.observe(g);
      const mo=new MutationObserver(list=>{
        for(const {target} of list)if(target.classList.contains('vg-fill'))obs.writes.push(target.style.height);
      });
      mo.observe(g,{subtree:true,attributes:true,attributeFilter:['style']});
    };
  });
}
async function before(page){
  await page.evaluate(()=>watch701());
  await page.waitForFunction(()=>grid701.sizes.length>0);
}
async function inspect(page){
  if(script||off)await before(page);
  if(script){
    await page.evaluate(()=>{delete window.browser});
    await page.addScriptTag({path:script});
  }
  const wait=async mode=>{
    if(!off)await page.waitForFunction(mode=>document.querySelector('#screen-team')?.dataset.pcpGrid697===mode,mode,{timeout:20000});
    await page.evaluate(()=>new Promise(ok=>{
      let n=0;
      const f=()=>++n===6?ok():requestAnimationFrame(f);
      requestAnimationFrame(f);
    }));
    const v=await page.evaluate(()=>{
      const g=document.getElementById('pc-grid'),a=g.querySelector('.pc-cell[data-uid]');
      const first=a?.parentElement;
      const rows=Array.from(first?.children||[]).filter(x=>x.matches('.pc-cell[data-uid]'));
      const r=a?.getBoundingClientRect(),lower=rows.find(x=>x.getBoundingClientRect().top>r.bottom);
      const gap=lower?.getBoundingClientRect().top-r?.bottom;
      const groups=Array.from(g.children).filter(x=>x.firstElementChild?.classList.contains('pc-cell'));
      const step=groups[1]&&parseFloat(groups[1].style.top)-parseFloat(groups[0].style.top);
      return {h:g.clientHeight,w:g.clientWidth,box:[r.width,r.height,step,first.getBoundingClientRect().height],
        held:g.style.getPropertyValue('--pcp-row701'),spacer:g.querySelector('.vg-fill')?.style.height,
        gap,css:parseFloat(getComputedStyle(g).rowGap),cols:getComputedStyle(g).gridTemplateColumns.split(' ').length,
        applied:parseFloat(getComputedStyle(first).rowGap),errors:grid701.errors.length,
        height:g.querySelector('.vg-fill')?.getBoundingClientRect().height,
        renders:real440.VGrid.stats.renders,added:real440.VGrid.stats.added};
    });
    if(process.env.DETAIL701)console.log('row',JSON.stringify(v));
    assert.ok(v.h>0&&v.w>0&&v.spacer&&v.cols>0,JSON.stringify(v));
    assert.equal(v.held,'','native sizing restored');
    assert.ok(Math.abs(v.height-parseFloat(v.spacer))<1,JSON.stringify(v));
    if(!off){
      assert.equal(v.applied,v.css,'native rows must measure the requested gap');
      assert.ok(Math.abs(v.gap-v.css)<1,JSON.stringify(v));
      if(!trace&&v.box[2])assert.ok(Math.abs(v.box[2]-v.box[3]-v.css)<1,'spacing between native blocks '+JSON.stringify(v));
    }
    return v;
  };
  const width=page.viewportSize().width,engine=page.context().browser().browserType().name();
  const values=[await wait('score')];
  if(!off){
    const bar=page.locator('[data-qtab679=tb]');
    for(let n=0;n<4;n++){
      await bar.tap();
      const v=await wait(n%2?'score':'taste');
      values.push(v);
    }
    assert.ok(values[1].h>values[0].h);
    // Real screen visibility changes, without re-initialising the native
    // team's observers. The cached quick filter must survive a second visit.
    for(let n=0;n<2;n++){
      await page.evaluate(()=>document.getElementById('screen-team').classList.remove('active'));
      await bar.waitFor({state:'detached'});
      await page.waitForTimeout(100);
      await page.evaluate(()=>document.getElementById('screen-team').classList.add('active'));
      await bar.waitFor();
      const v=await wait('score');
      assert.equal(v.css,values[0].css);
      if(!trace)assert.ok(Math.abs(v.h-values[0].h)<=1+v.h*.001,'height changed on return');
    }
  }
  const {sizes,errors,writes}=await page.evaluate(()=>grid701);
  const count=errors.filter(e=>/ResizeObserver/i.test(e)).length;
  console.log(engine,width,off?'off':script?'script':'extension',JSON.stringify({count,sizes:sizes.slice(0,4),
    reports:sizes.length,writes:writes.length,states:values.map(x=>[x.css,x.errors,x.renders,x.added,x.w,x.h])}));
  assert.deepEqual(errors.filter(e=>!/ResizeObserver/i.test(e)),[]);
  if(!trace){
    assert.equal(count,0,'ResizeObserver loop during startup or taste toggle');
    // The client's first measurement keeps the prior aspect ratio within
    // 0.001. Fractional CSS pixels can therefore accumulate over hundreds of rows.
    for(let i=2;i<values.length;i++){
      const tolerance=i===2?1+values[i].h*.001:1;
      assert.ok(Math.abs(values[i].h-values[i-2].h)<=tolerance,'height drift after toggle');
    }
  }
}
(async()=>{
  for(const name of (process.env.ENGINE407||'chromium,firefox').split(',')){
    const browser=await pw[name].launch({headless:true});
    try{
      for(const w of (process.env.WIDTH701||'390,820,1280').split(',').map(Number))
        await setup(browser,w,inspect,before,start);
    }finally{await browser.close()}
  }
  console.log(trace?'TRACE':'PASS','GRID701');
})().catch(e=>{console.error(e);process.exitCode=1});
