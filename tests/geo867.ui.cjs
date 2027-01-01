'use strict';
// The shared fixture blocks external requests and uses an isolated synthetic
// game profile. Count game writes and dispatch attempts after setup.
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const play=require(process.env.PCP_PLAYWRIGHT||'playwright');
const {native,panel}=require('./ug745-target.ui.cjs');
const engine=process.argv[2]||'chromium',shots=process.env.SHOTS715;
const prefs={pcpUgGoal:'mega',pcpUgGem745:'dragon'};
const types='normal fire water grass electric ice fighting poison ground flying psychic bug rock ghost dragon dark steel fairy'.split(' ');
async function check(page,which,s){
  const $=x=>page.locator(x),geo=$('[data-pcp-geodes867]');
  const read=()=>geo.locator('[data-geo-next] b').allTextContents();
  const mode=async n=>geo.locator('[data-geo-tier="'+n+'"]').tap();
  const visible=async()=>geo.locator('[data-geo-next="10"]').waitFor({timeout:4500});
  try{
    await $('[data-geo-page867="1"]').tap();await visible();
    const first=await read();
    assert.equal(first.length,10);
    const actual=await geo.locator('[data-geo-type]').evaluateAll(nodes=>nodes.map(n=>n.dataset.geoType));
    assert.deepEqual(actual.sort(),types.slice().sort());
    assert.equal(await geo.locator('td[data-geo-at]').count(),27);
    assert.match(await geo.locator('[data-geo-type="poison"]').textContent(),/开不到/);
    await page.waitForFunction(()=>document.querySelector('.pcp-geo867 .figures')?.textContent.includes('≈'),null,{timeout:16000});
    for(const [width,height] of [[390,844],[820,1180],[1280,800]]){
      await page.setViewportSize({width,height});
      await page.waitForTimeout(160);
      await geo.evaluate(el=>el.scrollIntoView({block:'start'}));
      await page.waitForTimeout(150);
      const size=await geo.evaluate(el=>{
        const r=el.getBoundingClientRect(),v=el.querySelector('button'),b=v.getBoundingClientRect();
        const hit=document.elementFromPoint(b.left+b.width/2,b.top+b.height/2);
        const widths=[el,...el.querySelectorAll('th,td,button,input,.sequence,.figures,table')].map(x=>x.scrollWidth-x.clientWidth);
        return {left:r.left,right:r.right,overflow:Math.max(...widths),visible:hit===v||v.contains(hit),hit:hit?.tagName,height:b.height};
      });
      console.log(which,engine,width,size);
      if(shots){
        fs.mkdirSync(shots,{recursive:true});
        await page.screenshot({path:path.join(shots,'geo867-'+engine+'-'+which+'-'+width+'.png')});
      }
      assert(size.left>=-1&&size.right<=width+1&&size.overflow<=2&&size.visible&&size.height>=32);
    }
    await mode(3);
    assert.equal(await geo.locator('td[data-geo-at]').count(),51);
    const legend=await read();assert.notDeepEqual(legend,first);
    await mode(4);assert.deepEqual(await read(),first);
    const details=geo.locator('[data-geo-details]');
    if(!await details.evaluate(el=>el.open))await details.locator('summary').tap();
    await geo.locator('[data-geo-rate]').fill('2.5');
    await geo.locator('[data-geo-apply]').tap();
    assert.match(await details.textContent(),/自定日均 2.5/);
    await mode(3);assert.doesNotMatch(await details.textContent(),/自定日均 2.5/);
    await mode(4);assert.match(await details.textContent(),/自定日均 2.5/);
    await geo.locator('[data-geo-auto]').tap();
    assert.doesNotMatch(await details.textContent(),/自定日均/);
    await $('[data-geo-page867="0"]').tap();
    await geo.waitFor({state:'hidden'});
    if(which==='native'){
      const goal=$('[data-ug-goal-sel]');
      await goal.selectOption('legend');
      await page.waitForFunction(()=>store633.pcpUgGoal==='legend');
    }else{
      await $('[data-ug-goal="legend"]').tap();
      await page.waitForFunction(()=>store633.pcpUgGoal==='legend');
    }
    await $('[data-geo-page867="1"]').tap();await visible();
    assert.deepEqual(await read(),first);
    await page.waitForFunction(()=>document.querySelector('.pcp-geo867')?.innerText.includes('当前目标 · 传说宝石'));
    if(which==='panel'){
      async function update(x){
        await page.evaluate(x=>{x.readAt=Date.now();delete x._sig;PCP_APP.setSnap(x,'live572')},x);
      }
      const next=structuredClone(s);
      next.under.opened3++;next.under.geodes[4]=1;next.under.gems={'fire:4':2};
      await update(next);
      await page.waitForFunction(()=>document.querySelector('[data-geo-type=fire] small')?.textContent==='2 颗');
      assert.deepEqual(await read(),first);
      await geo.locator('[data-geo-total="1"]').tap();
      assert.equal(await geo.locator('[data-geo-type=fire] td').first().textContent(),'已够');
      await mode(3);assert.deepEqual((await read()).slice(0,9),legend.slice(1));
      await mode(4);
      next.under.opened4++;next.under.geodes[4]=0;
      await update(next);
      await page.waitForFunction(()=>document.querySelector('.pcp-geo867')?.innerText.includes('已开 1 个'));
      assert.deepEqual((await read()).slice(0,9),first.slice(1));
      await update({...next,localUnder689:false,eggServer:true});
      await page.waitForFunction(()=>document.querySelector('.pcp-geo867')?.textContent.includes('暂不预测'));
      assert.deepEqual(await read(),[]);
      await update({...s,seed:{...s.seed,id:'different-client-867'}});
      await visible();assert.notDeepEqual(await read(),first);
      assert.equal(await geo.locator('[data-geo-total="0"]').getAttribute('aria-pressed'),'true');
    }
    assert.deepEqual(await page.evaluate(()=>[audit745.writes,audit745.sends]),[0,0]);
    if(which==='native')assert(await page.evaluate(()=>initial745===localStorage.getItem(client633.CONFIG.SAVE_KEY)));
    assert.deepEqual(page.errors,[]);
    console.log('PASS',engine,which,'both tiers, strategy, manual pace, zero game writes and dispatches');
    return first;
  }catch(e){
    console.error(engine,which,page.errors,await page.evaluate(()=>[document.querySelector('[data-pcp-geodes867]')?.innerText.slice(0,450),document.querySelector('#main')?.innerText.slice(0,220),audit745.results]));
    if(shots)await page.screenshot({path:path.join(shots,'geo867-'+engine+'-'+which+'-failed.png')});
    throw e;
  }
}
(async()=>{
  const browser=await play[engine].launch({headless:true});
  try{
    const game=await native(browser,prefs,engine==='firefox');
    if(engine==='firefox')assert(await game.evaluate(()=>!window.PCInvestView));
    const s=await game.evaluate(()=>{publish745();return store633.pcpSnap});
    const seq=await check(game,'native',s);await game.close();
    const page=await panel(browser,s,prefs);
    assert.deepEqual(await check(page,'panel',s),seq);
    await page.close();
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
