'use strict';
const assert=require('node:assert/strict');
global.self=global;require('./tower.js');
require('./native-fixture216.cjs')(async(page,errors)=>{
 const box=page.locator('#tower-root .tw-body [data-pcp=tower-advice]');
 const button=box.locator('button[data-tower216]');
 const state=await page.evaluate(()=>PCP.slim(JSON.parse(localStorage.getItem('gachamon-save-v1'))));
 const before=await page.evaluate(()=>localStorage.getItem('gachamon-save-v1'));
 const week=PCT.weekKey(state.lastTick),result=PCT.plan(state,week);
 assert.equal(result.roster.length,24);
 assert.equal(result.roster.filter(uid=>[1,2].includes(uid)).length,1);
 assert.equal(result.samples,11);
 await page.evaluate(res=>{
   const send=browser.runtime.sendMessage;
   window.calls=[];window.done=[];
   browser.runtime.sendMessage=m=>{
     if(m.pcp==='stop-tower216'){calls.push(m);return Promise.resolve()}
     if(m.pcp!=='evtPlan'||m.kind!=='tower')return send(m);
     calls.push(m);
     return new Promise(resolve=>done.push((invalid=false)=>resolve({ok:1,key:'tower|'+res.week+'|offline',res:invalid?{...res,signature:0}:res})));
   };
 },result);
 await box.waitFor();
 const recv=()=>page.evaluate(()=>calls);
 await box.locator('button').first().click();
 assert.equal((await recv()).length,1);
 assert((await recv())[0].ticket216,'a tower request must be individually cancellable');
 assert.equal((await recv())[0].signature216,result.signature);
 assert.equal((await recv())[0].week,week);
 await button.click();
 const call=await recv();
 assert.equal(call[1].pcp,'stop-tower216');assert.equal(call[1].ticket216,call[0].ticket216);
 await button.click();
 await page.evaluate(()=>done[0]());
 assert.match(await button.innerText(),/停止/);
 await page.evaluate(()=>done[1](true));
 assert.match(await button.innerText(),/重试/);
 await button.click();
 await page.evaluate(()=>done[2]());
 const list=box.locator('[data-tower-list216]');
 const checks=async()=>{
   await list.waitFor();
   assert.equal(await box.count(),1);assert.equal(await list.count(),1);
   assert.equal(await list.locator('li').count(),24);
   // The roster must be viewable where the action completed, without a
   // scroll or a click through to the planner. Verify actual hit testing.
   const visible=await list.evaluate(n=>{
     const r=n.getBoundingClientRect();
     const left=Math.max(0,r.left),right=Math.min(innerWidth,r.right);
     const top=Math.max(0,r.top),bottom=Math.min(innerHeight,r.bottom);
     return right>left&&bottom-top>=18&&[top+9,(top+bottom)/2,bottom-9].some(y=>{
       const hit=document.elementFromPoint((left+right)/2,y);
       return hit&&n.contains(hit)&&!!hit.closest('li');
     });
   });
   assert(visible,'tower list obscured or outside the viewport');
   assert.equal(await list.locator('[data-opening216]').count(),result.team.length);
   assert.match(await box.innerText(),/24 只/);
   assert.match(await box.innerText(),/200层.*11 趟/);
   assert(await list.evaluate(n=>!n.closest('details')&&n.scrollWidth<=n.clientWidth+1));
   assert(await box.evaluate(n=>n.scrollWidth<=n.clientWidth+1));
 };
 await checks();
 assert(await list.locator('li').first().evaluate(n=>{
   const r=n.getBoundingClientRect();
   return r.top>=0&&r.bottom<=innerHeight&&n.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2));
 }),'first tower row obscured');
 await list.evaluate(n=>n.scrollTop=150);
 const position=await list.evaluate(n=>n.scrollTop);assert(position>0);
 await page.evaluate(()=>{for(let i=0;i<20;i++)window.dispatchEvent(new Event('pcp-save-ready'))});
 assert.equal(await list.evaluate(n=>n.scrollTop),position);
 for(const [width,height] of [[280,660],[760,360],[390,844]]){
   await page.setViewportSize({width,height});
   await page.evaluate(()=>document.querySelector('.tw-card').replaceWith(document.querySelector('.tw-card').cloneNode(true)));
   await checks();
   assert.equal(await list.evaluate(n=>n.scrollTop),position);
 }
 assert.equal((await recv()).length,4);
 assert.equal(await page.locator('iframe').count(),0);
 assert.equal(await page.evaluate(()=>localStorage.getItem('gachamon-save-v1')),before);
 assert.notEqual(result.signature,PCT.signature({...state,seed:{...state.seed,id:999}}));
 assert.deepEqual(errors,[]);
 console.log('Tower native simulation, scoped stop, stale receipt, 25→24 form filter, six opening, 11 runs, scroll and remount OK');
},()=>{
 const s=JSON.parse(localStorage.getItem('gachamon-save-v1'));
 const ids=[49317,49316,...Array.from({length:23},(_,j)=>j+1)];
 s.team=[3,4,5,6,7,8];s.mons=ids.map((id,i)=>({uid:i+1,id,rank:5,level:100,shiny:true}));
 s.adv.chapter=50;s.lastTick=Date.now();
 localStorage.setItem('gachamon-save-v1',JSON.stringify(s));
 document.getElementById('screen-adventure').classList.remove('active');
 document.getElementById('screen-raid').classList.add('active');
 document.getElementById('raid-root').innerHTML='<section id="tower-root"><div class="tw-body"><div class="tw-card">本周对战塔</div></div></section>';
});
