'use strict';
const assert=require('node:assert/strict');
const width=Number(process.argv[2])||390;
require('./page407.cjs')(async(page,errors)=>{
 await page.evaluate(()=>{
  const root=document.createElement('div');root.id='modal-root';root.className='open';
  document.body.append(root);
  root.innerHTML='<div class="modal mon-modal"><div class="mon-card" data-uid="2"><div class="dc-head"><h2>成长测试</h2></div><div class="dc-hero"><img class="art" src="/art/716.png"><span class="rk-n">I</span></div><div class="dc-facts"><span class="lvl">Lv.30</span></div><div class="dc-sec dc-xp"><div class="xpbar"><span>0 / 0</span></div><div class="dc-candies"><button class="dc-candy"><img src="/items/exp-candy-xl.png"><i>400</i></button></div></div></div></div>';
  window.setLevel413=(l,x,n)=>{
    root.querySelector('.lvl').textContent='Lv.'+l;
    root.querySelector('.xpbar span').textContent=l===100?'Max level':x+' / 0';
    root.querySelector('.dc-candy i').textContent=n;
  };
 });
 const read=()=>page.locator('[data-pcp=candy-green]').allTextContents();
 await page.waitForFunction(()=>document.querySelector('.dc-head h2 + [data-pcp=candy-green]')?.textContent==='红线 100 级',null,{timeout:4500});
 const initial=await read();assert.equal(initial.length,1);
 const label=await page.locator('[data-pcp=candy-green]').elementHandle();
 const action=page.locator('[data-pcp=feed503]');assert.equal(await action.innerText(),'一键喂糖');
 await page.evaluate(()=>setLevel413(31,55,399));await page.waitForTimeout(190);
 const next=await read();assert.deepEqual(next,initial);
 await page.evaluate(()=>setLevel413(31,55,0));await page.waitForTimeout(190);
 const empty=await read();assert.deepEqual(empty,next,'manual feeding must not recalculate a recipe per candy');
 assert(await label.evaluate(el=>el.isConnected));
 await page.evaluate(()=>document.querySelector('.dc-hero .rk-n').textContent='III');
 await page.waitForFunction(()=>document.querySelector('[data-pcp=candy-green]')?.textContent==='红线 89 级');
 assert.equal(await action.innerText(),'一键喂糖');
 await page.evaluate(()=>{for(let i=32;i<=100;i++)setLevel413(i,0,0)});await page.waitForTimeout(230);
 const last=await read();assert.deepEqual(last,['红线 89 级']);assert.equal(await action.innerText(),'升阶');
 assert(await action.isDisabled(),'wrong rank and missing native rank-up cannot trigger a promotion');
 assert(await label.evaluate(el=>el.isConnected));
 await page.evaluate(()=>{const root=document.querySelector('#modal-root');root.classList.remove('open');root.replaceChildren()});
 await page.waitForTimeout(200);
 assert.deepEqual(await read(),[]);
 assert.equal(await page.locator('.pm-chip:visible,.pm-box:visible,[data-pcp=bosstip]:visible').count(),0);
 assert.deepEqual(errors,[]);console.log('PASS candy',width,'same card level, stock, hold, close');
},{width,height:width===390?844:width===820?1180:800,mini:width<1200}).catch(e=>{console.log('FAIL',e.stack.slice(0,455));process.exitCode=1});
