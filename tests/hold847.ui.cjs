'use strict';
// Standalone planner with synthetic snapshots. The trusted entry button cannot
// reach a game, but its actual feedback and the navigation actions still run.
const {prepare699}=require('./slim699.ui.cjs');
const assert=require('node:assert/strict'),path=require('node:path');
const pw=require(process.env.PCP_PLAYWRIGHT||'playwright');
const engine=process.env.ENGINE407||'chromium',base=process.env.MEASURE847==='1';
async function run(browser,width,height){
  const {page,load,fixture,errors}=await prepare699(browser,width,height);
  try{
    await load();await fixture('normal');
    await page.evaluate(()=>{
      window.set847=(i,src='live572',owner='offline')=>{
        const s=structuredClone(sample699);
        s._sig='wallet-'+i;s._calcSig='same-box';
        s.money=2000+i;s.casino={coins:100+i};s.battles=i;
        s.mons[0].xp=i;s.seed.id=owner;s.readAt=Date.now();
        PCP_APP.setSnap(s,src);
      };
      set847(0,'manual');
    });
    const go=async tab=>{
      await page.evaluate(to=>postMessage({pcp:'jump',to},location.origin),tab);
      await page.waitForFunction(t=>document.querySelector('main')?.dataset.page===t,tab);
      await page.waitForTimeout(200);
    };
    await go('casino');
    const open=page.locator('main [data-game2111]');
    await open.waitFor();
    const balance=()=>page.locator('main p').first().innerText();
    const hold=async (locator,from,to)=>{
      const original=await locator.elementHandle(),xy=await locator.boundingBox();
      await page.mouse.move(xy.x+xy.width/2,xy.y+xy.height/2);
      await page.mouse.down();
      // Measure like for like. The existing :active press effect changes
      // the button's visual scale without changing its layout box.
      const pressed=await locator.boundingBox();
      const box=()=>original.evaluate(n=>[n.offsetLeft,n.offsetTop,n.offsetWidth,n.offsetHeight]);
      const layout=await box();
      for(let i=from;i<=to;i++){
        await page.evaluate(i=>set847(i),i);
        await page.waitForTimeout(65);
      }
      await page.waitForTimeout(280);
      const current=await locator.boundingBox(),after=await box();
      const out={same:await original.evaluate(n=>n.isConnected),moved:JSON.stringify(current)!==JSON.stringify(pressed),balance:await balance()};
      if(out.moved)console.log({xy,pressed,current,layout,after});
      if(!base)assert.deepEqual(after,layout,'layout changed while pressed');
      await page.mouse.up();
      return out;
    };
    await open.evaluate(n=>{
      window.paint847={detach:0,clicks:0};
      new MutationObserver(changes=>{
        for(const c of changes)for(const node of c.removedNodes)if(node.nodeType===1&&(node.matches('[data-game2111]')||node.querySelector('[data-game2111]')))paint847.detach++;
      }).observe(document.querySelector('main'),{subtree:true,childList:true});
      document.addEventListener('click',e=>{if(e.isTrusted&&e.target.closest('[data-game2111]'))paint847.clicks++},true);
    });
    const first=await hold(open,1,20);
    const measure=await page.evaluate(()=>({...paint847,feedback:!!document.querySelector('main [data-game-note]')?.textContent}));
    console.log(base?'before':'after',engine,width,first,measure);
    if(base)return;
    assert.deepEqual(measure,{detach:0,clicks:1,feedback:true});
    assert(first.same&&!first.moved);assert.match(first.balance,/2,?020.*120/);
    if(process.env.PCP_SHOTS)await page.screenshot({path:path.join(process.env.PCP_SHOTS,'casino-'+engine+'-'+width+'.png')});
    const back=await hold(page.locator('main [data-t="home"]').first(),21,24);
    assert(back.same&&!back.moved);assert.match(back.balance,/2,?024.*124/);
    await page.waitForFunction(()=>document.querySelector('main').dataset.page==='home');
    await page.evaluate(()=>set847(25));await page.waitForTimeout(240);
    assert.equal(await page.locator('main [data-game-note]').count(),0);
    await go('casino');
    assert.match(await balance(),/2,?025.*125/);
    assert.equal(await page.locator('main [data-game-note]').innerText(),'');
    const xy=await open.boundingBox();
    await page.mouse.move(xy.x+xy.width/2,xy.y+xy.height/2);
    await page.mouse.down();
    await page.evaluate(()=>set847(37,'live572','other'));
    await page.waitForTimeout(250);await page.mouse.up();
    assert.match(await balance(),/2,?037.*137/);
    assert.equal(await page.locator('main [data-game-note]').innerText(),'','owner change must cancel stale click');
    assert.equal(await page.evaluate(()=>saveWrites),0);
    assert.deepEqual(errors,[]);
    console.log('PASS',engine,width,'balance, feedback, navigation and account change');
  }finally{await page.close()}
}
(async()=>{
  const b=await pw[engine].launch({headless:true});
  try{for(const wh of [[390,844],[820,1180],[1280,800]])await run(b,...wh)}
  finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
