'use strict';
const assert=require('node:assert/strict');
const width=+(process.argv[2]||390),height=width===390?844:width===820?1180:800,prev=process.env.BEFORE424==='1';
require('./page407.cjs')(async(page,errors)=>{
  await page.evaluate(()=>{
    window.solved424=0;window.rolled424=0;
    const analyze=PCP.casinoAnalyze,win=PCP.slotWin164;
    PCP.casinoAnalyze=(...args)=>{if(args[1]?.tab==='slots')solved424++;return analyze(...args)};
    PCP.slotWin164=(...args)=>{rolled424++;return win(...args)};
    const host=document.createElement('section');
    host.innerHTML='<div id="screen-casino" class="screen" data-tab="slots" style="margin:120px auto 0;max-width:660px">'+
      '<div id="cs-root"><div class="cs-tabs"><button data-cs-tab="slots">老虎机</button><button data-cs-tab="pachi">弹珠</button></div>'+
      '<div class="cs-slots"><button class="cs-auto" aria-pressed="false">自动</button><button class="cs-mult">×1</button>'+
      '<button class="cs-start"><small class="cs-betv">2500</small></button></div></div>'+
      '<div class="cs-side"><div class="cs-gains"></div></div></div>';
    document.querySelectorAll('.active').forEach(el=>el.classList.remove('active'));
    document.body.prepend(host);
    Object.assign(mock,{money:5000000,casino:{n:{sq:{}}},items:{coin:11}});
    window.screen424=host.firstChild;
    store161();document.dispatchEvent(new Event('visibilitychange'));
    window.started424=0;
    host.querySelector('.cs-start').onclick=()=>started424++;
  });
  await page.waitForFunction(()=>setup407.pcpSnap?.money===5000000,null,{timeout:7500});
  await page.evaluate(()=>{
    solved424=0;rolled424=0;screen424.classList.add('active');
  });
  const root=page.locator('#screen-casino'),btn=page.locator('[data-fast166]'),pct=page.locator('[data-pct166]'),strip=page.locator('[data-strip166]');
  const stats=async()=>page.evaluate(()=>({
    calls:solved424,rolls:rolled424,count:document.querySelectorAll('[data-pcp=casino-helper],[data-strip166]').length,
    duplicate:document.querySelectorAll('[data-pcp-budget]').length,
    status:document.querySelector('[data-result166]')?.textContent,odds:document.querySelector('[data-odds213]')?.textContent,
    h:Math.round(document.querySelector('[data-strip166]').getBoundingClientRect().height),overflow:document.querySelector('[data-strip166]').scrollWidth>document.querySelector('[data-strip166]').clientWidth+2
  }));
  await btn.waitFor({timeout:4500});await page.waitForTimeout(200);
  const cold=await stats();
  for(let i=0;i<4;i++)await pct.click();
  await page.waitForTimeout(320);
  const hot=await stats();
  console.log('arc',process.env.ENGINE407,width,JSON.stringify([cold,hot]));
  assert.equal(cold.status,hot.status);assert.equal(cold.odds,hot.odds);
  if(prev)return;
  assert.equal(cold.count,1);assert.equal(cold.duplicate,0);
  assert(!cold.overflow);
  assert.equal(hot.status,'花费 3,000,000 ₽ → 2,200 枚');
  assert.match(hot.odds,/×100 .*12 把/);
  assert(hot.calls<=36,'more than 80 percent of the 45 calls on 4.0.23');
  await page.evaluate(()=>{window.saved424=localStorage.getItem('gachamon-save-v1');window.old424=document.querySelector('[data-fast166]');for(let i=0;i<40;i++)dispatchEvent(new Event('pcp-save-ready'))});
  assert.equal((await stats()).calls,hot.calls);
  assert(await btn.evaluate(b=>b===old424));
  const details=strip.locator('[data-settings303]'),selector=strip.locator('[data-policy213]');
  assert.equal(await strip.locator('[data-preview105]').count(),0);
  await details.locator(':scope > summary').click();
  await strip.locator('[data-preview105="10000000"]').click();
  assert(await btn.isDisabled());assert.equal(await pct.innerText(),'现有余额');
  await pct.click();assert(!await btn.isDisabled());
  await selector.selectOption('split');assert.equal(await selector.inputValue(),'split');
  await selector.selectOption('optimal');
  assert.equal(await strip.locator('table tbody tr').count(),6);
  await strip.locator('[data-preview105="5000000"]').click();
  await details.locator(':scope > summary').click();
  await page.waitForFunction(()=>document.querySelector('[data-fast166]:enabled'));
  await page.evaluate(()=>{
    window.forecasts424=window.released424=0;
    const original=PCP.pushForecast426;
    PCP.pushForecast426=(...args)=>{
      forecasts424++;
      const result=original(...args),destroy=result.destroy552;
      result.destroy552=()=>{released424++;destroy()};
      return result;
    };
    screen424.dataset.tab='push';
  });
  await page.locator('[data-pcp=casino-helper]').waitFor({timeout:2100});
  assert.equal(await strip.count(),0);
  await page.locator('[data-pcp-cs-toggle]').click();
  assert.equal(await root.locator('[data-pcp-cs-tab]').count(),0);
  assert.equal(await root.locator('[data-go425]').count(),0);
  await page.evaluate(()=>{
    screen424.querySelector('#cs-root').insertAdjacentHTML('beforeend','<div id="cs-sum"><b>11</b></div>');
    window.dispatchEvent(new CustomEvent('pcp-save-ready'));
  });
  assert.equal(await root.locator('[data-go425]').count(),0);
  assert.deepEqual(await page.evaluate(()=>[forecasts424,released424]),[1,0]);
  await page.evaluate(()=>{screen424.dataset.tab='slots'});
  await btn.waitFor();
  assert.deepEqual(await page.evaluate(()=>[forecasts424,released424]),[1,1]);
  await page.evaluate(()=>{screen424.dataset.tab='push'});
  await page.locator('[data-pcp=casino-helper]').waitFor({timeout:2100});
  await page.evaluate(()=>screen424.querySelector('#cs-root').insertAdjacentHTML('beforeend',
    '<div class="cs-push"><button class="cs-uauto" aria-pressed="false"></button><button class="cs-ulaunch"></button></div>'));
  await root.locator('[data-go425]').waitFor({state:'attached',timeout:3000});
  assert.equal(await root.locator('[data-go425]').count(),1);
  assert.equal(await root.locator('[data-pcp-cs-toggle]').count(),1);
  await page.evaluate(()=>{screen424.dataset.tab='pachi'});
  await page.waitForFunction(()=>document.querySelector('[data-pcp=casino-helper]')?.textContent.includes('球'));
  assert.deepEqual(await page.evaluate(()=>[forecasts424,released424]),[2,2]);
  await page.evaluate(()=>{screen424.dataset.tab='shop'});
  await page.locator('[data-pcp=casino-helper]').waitFor({state:'detached',timeout:1500});
  await page.evaluate(()=>{screen424.dataset.tab='slots'});
  await btn.waitFor();assert.equal(await strip.count(),1);assert.equal(await page.locator('[data-pcp=casino-helper]').count(),0);
  await page.evaluate(()=>{const old=screen424.querySelector('#cs-root');old.replaceWith(old.cloneNode(true))});
  await page.waitForFunction(()=>typeof document.querySelector('[data-fast166]')?.onclick==='function',null,{timeout:2200});
  await details.locator(':scope > summary').click();
  await root.locator('[data-preview105="10000000"]').click();
  assert(await btn.isDisabled());
  assert.equal(await page.evaluate(()=>started424),0);
  assert(await page.evaluate(()=>saved424===localStorage.getItem('gachamon-save-v1')));
  assert.deepEqual(errors,[]);
  console.log('PASS one slot panel, preview, budget, policy, tabs, saved state');
},{width,height,mini:width!==1280}).catch(e=>{console.error(String(e).slice(0,260),e.stack?.split('\n').slice(1,3));process.exitCode=1});
