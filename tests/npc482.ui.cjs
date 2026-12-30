'use strict';
// Synthetic save. The actual worker and extension code run against local data.
const assert=require('node:assert/strict');
const width=Number(process.argv[2]||390);
require('./page407.cjs')(async(page,errors)=>{
  page.setDefaultTimeout(6500);
  const section=page.locator('[data-pcp="market72"] [data-market-preview]'),panel=section.locator(':scope > div');
  await page.evaluate(()=>{
    window.orders482=0;window.jobs482=[];
    const send=Worker.prototype.postMessage;
    Worker.prototype.postMessage=function(d,...a){
      if(d?.raw&&Number.isFinite(d.minutes))jobs482.push([d.now,d.minutes]);
      return send.call(this,d,...a);
    };
    document.body.insertAdjacentHTML('beforeend','<div id="screen-trade"><div id="trade-root"></div></div>');
    const trade=document.querySelector('#screen-trade');
    trade.querySelector('#trade-root').innerHTML='<div class="ot-tabs"><button class="on" data-ot-tab="1">异色</button></div><div class="ot-board"><button>接受</button></div>';
    trade.querySelector('#trade-root').onclick=()=>orders482++;
    trade.classList.add('active');
    mock.dex={25:{n:1},7:{n:0}};
    mock.tradeWish=[{id:25,shiny:true}];
    mock.adv.badges=['Maître','Maître Johto'];mock.travel={to:['johto','hoenn']};
    store161();dispatchEvent(new Event('pageshow'));
  });
  const open=section.locator(':scope > button');
  const next=panel.locator('[data-preview-seg=next]'),prev=panel.locator('[data-preview-seg=prev]');
  await open.click();
  await next.waitFor();assert.equal(await open.getAttribute('aria-expanded'),'true');
  const before=await panel.innerText();assert.match(before,/仅模拟 NPC/);
  assert.equal(await prev.isDisabled(),true);assert.ok(await panel.locator('img[data-id]').count()<=15);
  assert.ok(await panel.locator('img[data-id]').count()>0);
  const color=panel.getByLabel('全部颜色',{exact:true}),q=panel.getByLabel('名字或图鉴编号');
  await color.selectOption({index:1});await q.fill('25');
  await next.click();await panel.getByText(/第 2\/16 段/).waitFor();
  assert.equal(await color.evaluate(x=>x.selectedIndex),1);assert.equal(await q.inputValue(),'25');
  // The game replaces its tabs and quotes together. Reattach our existing
  // section once and keep the active controls usable through another redraw.
  const redraw=async()=>{
    await page.evaluate(()=>{
      const root=document.querySelector('#trade-root');
      window.original482??=root.querySelector('[data-pcp="market72"]');
      root.replaceChildren(...['.ot-tabs','.ot-board'].map(sel=>root.querySelector(sel).cloneNode(true)));
    });
    await page.waitForFunction(()=>document.querySelector('.ot-tabs + [data-pcp="hours409"] + [data-pcp="market72"]')===original482);
    assert.equal(await section.count(),1);
  };
  await redraw();
  assert.equal(await q.inputValue(),'25');
  await open.click();assert.equal(await panel.isVisible(),false);
  await redraw();
  await open.click();await panel.getByText(/第 2\/16 段/).waitFor();
  assert.equal(await color.evaluate(x=>x.selectedIndex),1);assert.equal(await q.inputValue(),'25');
  await prev.click();await next.waitFor();assert.equal(await q.inputValue(),'25');
  assert.deepEqual(await page.evaluate(()=>jobs482.map(x=>x[1])),[180,180],'only one worker per segment');
  assert.ok(await section.evaluate(s=>s.scrollWidth<=s.clientWidth+1&&s.parentElement.scrollWidth<=s.parentElement.clientWidth+1),'horizontal overflow');
  await page.evaluate(()=>{const now=Date.now;Date.now=()=>now()+3600000;dispatchEvent(new Event('pcp-save-ready'))});
  await page.waitForFunction(()=>jobs482.length>2||document.querySelector('[data-market-preview]>div')?.hidden);
  if(await panel.isVisible()){
    await next.waitFor();
    const calls=await page.evaluate(()=>jobs482);
    assert.equal(calls.length,3);
    assert.equal(calls[2][0],calls[0][0]+180*60000);
    assert.ok(calls[2][1]>=60&&calls[2][1]<61,'shift one hour without repeating retained hours');
    assert.notEqual((await panel.innerText()).split('\n')[0],before.split('\n')[0]);
  }
  await page.evaluate(()=>{mock.trainer.id=481;store161()});
  await page.waitForFunction(()=>document.querySelector('[data-market-preview]>div')?.hidden);
  await open.click();await next.waitFor();
  assert.equal(await q.inputValue(),'');assert.equal(await color.evaluate(x=>x.selectedIndex),0);
  await q.fill('25');
  await page.evaluate(()=>{
    mock.mons[0].xp=123;mock.mons[0].hp=32;mock.money=77;mock.stats.battles++;
    store161();window.__pcpFastSave(['stats']);
  });
  await page.waitForFunction(()=>window.__pcpFastSave(['stats'])?.stats?.battles===mock.stats.battles);
  await page.waitForTimeout(600);
  assert.equal(await q.inputValue(),'25','HP, XP and money do not clear an eligible board');
  await page.evaluate(()=>{
    for(const m of mock.mons.slice(1,6))m.hp=0;
    store161();window.__pcpFastSave(['stats']);
  });
  await page.waitForFunction(()=>document.querySelector('[data-market-preview]>div')?.hidden);
  await open.click();await next.waitFor();assert.equal(await q.inputValue(),'');
  await page.evaluate(()=>{mock.travel.to=['johto'];store161();window.__pcpFastSave(['stats'])});
  await page.waitForFunction(()=>document.querySelector('[data-market-preview]>div')?.hidden);
  await open.click();await next.waitFor();
  await page.evaluate(()=>{window.BUILD='94ea9c5723';dispatchEvent(new Event('pcp-save-ready'))});
  await page.waitForFunction(()=>document.querySelector('[data-market-preview]>div')?.hidden);
  await open.click();await next.waitFor();
  await open.click();assert.equal(await panel.isVisible(),false);
  await page.evaluate(()=>document.querySelector('#screen-trade').classList.remove('active'));
  await section.waitFor({state:'detached'});assert.equal(await page.evaluate(()=>orders482),0);
  assert.deepEqual(errors,[]);
  console.log('PASS NPC 48h',process.env.ENGINE407||'chromium',width,'real worker, filters, cache, hour, owner, teardown, zero trades');
},{width,height:width<=410?844:width<=820?1180:800,economy:false}).catch(e=>{console.error(e);process.exitCode=1});
