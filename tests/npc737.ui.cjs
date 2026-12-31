'use strict';
// Synthetic save. The actual worker and extension code run against local data.
const assert=require('node:assert/strict');
const width=Number(process.argv[2]||390);
require('./page407.cjs')(async(page,errors)=>{
  page.setDefaultTimeout(11500);
  const section=page.locator('[data-pcp="market72"] [data-market-preview]'),panel=section.locator(':scope > div');
  await page.evaluate(()=>{
    window.orders737=0;window.jobs737=[];
    const send=Worker.prototype.postMessage;
    Worker.prototype.postMessage=function(d,...a){
      if(d?.raw&&Number.isFinite(d.minutes))jobs737.push([d.now,d.minutes]);
      return send.call(this,d,...a);
    };
    document.body.insertAdjacentHTML('beforeend','<div id="screen-trade"><div id="trade-root"></div></div>');
    const trade=document.querySelector('#screen-trade');
    trade.querySelector('#trade-root').innerHTML='<div class="ot-tabs"><button class="on" data-ot-tab="1">异色</button></div><div class="ot-board"><button>接受</button></div>';
    trade.querySelector('#trade-root').onclick=()=>orders737++;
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
      window.original737=root.querySelector('[data-pcp="market72"]');
      root.replaceChildren(...['.ot-tabs','.ot-board'].map(sel=>root.querySelector(sel).cloneNode(true)));
    });
    await page.waitForFunction(()=>document.querySelector('.ot-tabs + [data-pcp="hours409"] + [data-pcp="market72"]')===original737);
    assert.equal(await section.count(),1);
  };
  await redraw();
  await q.fill('');
  await page.evaluate(()=>{
    window.saved737=document.querySelector('[data-market-preview]');
    window.catch737=()=>{
      mock.mons.push({...mock.mons[1],uid:mock.mons.length+1,id:25});
      store161();window.__pcpFastSave(['stats']);
    };
    catch737();
  });
  await page.waitForFunction(()=>!saved737.isConnected||jobs737.length>=3);
  assert.equal(await open.getAttribute('aria-expanded'),'true','ordinary catch closed preview');
  await next.waitFor();
  await panel.getByText(/第 2\/16 段/).waitFor();
  assert.equal(await color.evaluate(x=>x.selectedIndex),1);
  await color.selectOption({index:0});
  const host=page.locator('[data-pcp=market72]');
  const offset=await host.evaluate(h=>new Promise(resolve=>{
    h.addEventListener('scroll',()=>resolve(h.scrollTop),{once:true});
    h.scrollTop=80;
  }));
  assert.ok(offset>0);
  await redraw();
  assert.equal(await host.evaluate(h=>h.scrollTop),offset);
  assert.ok(await host.evaluate(h=>h.scrollWidth<=h.clientWidth+1&&h.getBoundingClientRect().bottom<=document.querySelector('.ot-board').getBoundingClientRect().top));
  assert.ok((await host.screenshot()).length>1000);
  await page.evaluate(()=>{mock.stats.battles++;store161();window.__pcpFastSave(['stats'])});
  await page.waitForTimeout(850);
  assert.equal(await open.getAttribute('aria-expanded'),'true');
  await page.evaluate(()=>catch737());
  await panel.getByText(/正在更新/).waitFor();
  await open.click();
  await host.locator('summary').waitFor();
  assert.equal(await panel.isVisible(),false);
  await open.click();await next.waitFor();
  await page.evaluate(()=>document.querySelector('.ot-tabs button').classList.remove('on'));
  await section.waitFor({state:'detached'});
  await page.evaluate(()=>document.querySelector('.ot-tabs button').classList.add('on'));
  await open.waitFor();assert.equal(await panel.isVisible(),false);
  await open.click();await next.waitFor();
  await redraw();assert.equal(await host.count(),1);
  assert.equal(await page.locator('[data-pcp=hours409]').count(),1);
  assert.equal(await page.evaluate(()=>orders737),0);
  assert.deepEqual(errors,[]);
  console.log('PASS NPC737',process.env.ENGINE407,width);
},{width,height:width<=410?844:width<=820?1180:800,economy:false}).catch(e=>{console.error(e);process.exitCode=1});
