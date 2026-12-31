'use strict';
// Exercise real worker replies on both sides of the save acknowledgement.
const assert=require('node:assert/strict');
const old=process.env.OLD740==='1';
require('./page407.cjs')(async(page,errors)=>{
  page.setDefaultTimeout(14000);
  const section=page.locator('[data-market-preview]'),panel=section.locator(':scope > div');
  const open=section.locator(':scope > button'),toggle=panel.locator('[data-wish-scope]');
  const ready=()=>panel.locator('[data-preview-seg=next]').waitFor();
  await page.evaluate(()=>{
    const time=Date.now();
    // Keep the test within a single minute even on the hour boundary.
    window.step740=0;
    Date.now=()=>Math.floor(time/3600000)*3600000+90000+step740;
    const post=Worker.prototype.postMessage;
    window.meter740={initial:0,previews:0,rows:[],saves:0,actions:0};
    window.hold740={initial:true,previews:true};
    window.release740={};
    Worker.prototype.postMessage=function(data,...args){
      const key=data?.t==='market72'?'initial':data?.raw&&Number.isFinite(data.minutes)?'previews':data?.type==='save'?'save':'';
      if(key==='initial'||key==='previews')meter740[key]++;
      if(key&&hold740[key]){
        hold740[key]=false;
        const fn=this.onmessage;
        this.onmessage=ev=>{
          this.onmessage=fn;
          release740[key]=()=>{delete release740[key];fn.call(this,ev)};
        };
      }
      return post.call(this,data,...args);
    };
    const slice=PCP.marketSlice718;
    PCP.marketSlice718=function(...args){
      const out=slice.apply(this,args);
      meter740.rows.push(out.rows.length);
      return out;
    };
    addEventListener('pcp-save-ready',()=>meter740.saves++);
    document.body.insertAdjacentHTML('beforeend','<div id="screen-trade"><div id="trade-root"></div></div>');
    const screen=document.getElementById('screen-trade');
    const board=screen.querySelector('#trade-root');
    board.innerHTML='<div class="ot-tabs"><button class="on" data-ot-tab="1">异色</button></div><div class="ot-board"><button>接受</button></div>';
    board.addEventListener('click',()=>meter740.actions++);
    mock.dex={25:{n:1},7:{n:0}};
    mock.adv.badges=['Maître','Maître Johto'];mock.travel={to:['johto','hoenn']};
    mock.tradeWish=[{id:25,shiny:true},{id:7,shiny:false},{id:47901,shiny:true}];
    for(let i=31;i<=1544;i++)mock.mons.push({uid:i,id:1+i%719,level:80,rank:i%5,shiny:i%11===0});
    mock.mons[1].xp=1000;
    store161();__pcpFastSave(['stats']);screen.classList.add('active');dispatchEvent(new Event('pageshow'));
  });
  const wait=key=>page.waitForFunction(key=>!!release740[key],key);
  const stats=()=>page.evaluate(()=>({...meter740}));
  const change=async(key,pause=false)=>{
    const before=await page.evaluate(({key,pause})=>{
      const n=meter740.saves;
      if(pause)hold740.save=true;
      if(key==='xp')mock.mons[1].xp+=1;
      if(key==='battle')mock.stats.battles++;
      if(key==='money')mock.money=(mock.money||0)+10;
      if(key==='clock')mock.updatedAt=(mock.updatedAt||Date.now())+500;
      if(key==='clear'){mock.tradeWish=[];step740+=6000}
      if(key==='switch')mock.trainer.id++;
      store161();__pcpFastSave(['stats']);return n;
    },{key,pause});
    if(pause)await wait('save');
    else await page.waitForFunction(n=>meter740.saves>n,before);
  };
  await wait('initial');
  await change('xp');
  await page.evaluate(()=>release740.initial());
  await open.click();await wait('previews');
  await change('battle',true);
  await page.evaluate(()=>release740.previews());
  assert.equal(await panel.innerText(),'等待本机存档同步');
  await page.evaluate(()=>release740.save());
  await ready();
  const result=await stats();
  console.log('PERF739 NPC',process.env.ENGINE407||'chromium',old?'baseline':'current',JSON.stringify(result));
  if(old){assert.equal(result.initial,2);assert.equal(result.previews,2);return}
  assert.equal(result.initial,1);assert.equal(result.previews,1);
  assert.equal(result.rows.length,1);
  const starCount=result.rows[0];assert.ok(starCount>0);
  assert.equal(await toggle.getAttribute('data-wish-scope'),'wishes');
  assert.deepEqual(await panel.locator('img').evaluateAll(imgs=>imgs.filter(n=>
    ![n.src.includes('/shiny/')?'25':'7',n.src.includes('/shiny/')?'47901':'7'].includes(n.dataset.id)).map(n=>n.src)),[]);
  const summary=panel.locator('[data-wish-totals]'),first=await summary.innerText();
  await toggle.click();const all=(await stats()).rows.at(-1);
  assert.ok(all>starCount*10);
  assert.equal(await summary.innerText(),first);
  await toggle.click();await toggle.click();await toggle.click();
  assert.deepEqual((await stats()).rows,[starCount,all],'manual browsing is lazy and cached');
  await page.evaluate(()=>{
    window.writes740=0;
    new MutationObserver(m=>writes740+=m.length).observe(document.querySelector('[data-market-preview]'),{childList:true,subtree:true});
  });
  for(const k of ['money','xp','battle','clock','xp','clock','money','battle'])await change(k);
  await page.waitForTimeout(850);
  assert.equal(await page.evaluate(()=>writes740),0);
  assert.equal((await stats()).previews,1);assert.equal((await stats()).initial,1);
  await change('clear');
  await summary.filter({hasText:'在架 0 · 待上架 0 · 已下架 0'}).waitFor();
  assert.equal(await panel.locator('img').count(),0);assert.equal((await stats()).previews,1);
  await toggle.click();await ready();
  assert.equal((await stats()).previews,2);assert.equal(await panel.locator('img').count(),15);
  assert.match(await summary.innerText(),/在架 0 · 待上架 0 · 已下架 0/);
  await toggle.click();
  assert.equal(await panel.locator('img').count(),0);
  await change('switch');await open.waitFor();await panel.waitFor({state:'hidden'});
  await open.click();await ready();assert.equal((await stats()).previews,2);
  assert.equal(await panel.locator('img').count(),0);
  assert.deepEqual(errors,[]);assert.equal((await stats()).actions,0);
  console.log('PASS NPC740',all,'full →',starCount,'starred rows decoded, 8 quiet saves, 0 preview updates, 0 automatic actions, empty wishes skip worker');
},{economy:false}).catch(e=>{console.error(e);process.exitCode=1});
