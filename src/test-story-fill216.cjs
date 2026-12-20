'use strict';
const assert=require('node:assert/strict');
require('./native-fixture216.cjs')(async(page,errors)=>{
 const pageTeam=page.locator('#screen-team.active');
 const open=pageTeam.locator('[data-review216=story]');
 const panel=pageTeam.locator('[data-pcp=review216]'),status=panel.locator('[aria-live]');
 const go=panel.getByText('试算',{exact:true}),apply=panel.getByText('放入主线队'),stop=panel.getByText('停止换队');
 const target=panel.getByLabel('模拟目标');
 const receipt=()=>page.evaluate(()=>drops.slice());
 const state=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('gachamon-save-v1')));
 const check=async re=>{
   try{await status.filter({hasText:re}).waitFor()}
   catch(e){console.error(await panel.innerText(),await receipt(),errors);throw e}
 };
 const trial=async(mode='save')=>{
   await page.evaluate(mode=>{window.mode=mode;window.drops=[]},mode);
   await target.selectOption({index:mode==='needs-levels'?0:2});
   await go.click();
   try{await panel.locator('li').first().waitFor({timeout:29000})}
   catch(e){console.error(await status.innerText(),errors);throw e}
   assert.equal(await panel.locator('li').count(),6);
   const result=await page.evaluate(()=>order216);
   assert.equal(result.length,6);
   assert.equal(await apply.isVisible(),mode!=='weak'&&mode!=='needs-levels',await status.innerText());
   assert.deepEqual(await receipt(),[]);
   return result;
 };
 const reset=async()=>{
   await page.evaluate(()=>reset216());
   await page.waitForFunction(()=>window.__pcpFastSave?.(['team'])?.team?.[0]===1);
 };
 await page.waitForFunction(()=>window.__pcpFastSave?.(['stats'])?.stats);
 await page.setViewportSize({width:280,height:720});
 await page.evaluate(()=>window.scrollTo(0,400));
 await page.locator('[data-pcp=hud-night]').click();
 const hud=page.locator('#pcp-night216');
 await hud.getByRole('searchbox').fill('主线 六人');
 await hud.locator('[data-find216=story-fill]').click();
 await panel.waitFor();assert.equal(await open.count(),1);
 const start=await state();
 await trial('needs-levels');assert(!await apply.isVisible());
 await trial('weak');assert(!await apply.isVisible());assert.match(await status.innerText(),/推荐当前 <80%/);
 // A running battle must not be reported as an active shift.
 await page.evaluate(()=>setBattle216(true));
 await page.waitForFunction(()=>window.__pcpFastSave?.(['adv'])?.adv?.battle);
 await trial('battle');await apply.click();await check(/请先退出战斗/);
 assert.deepEqual(await receipt(),[]);
 await page.evaluate(()=>setBattle216(false));
 await page.waitForFunction(()=>{const a=window.__pcpFastSave?.(['adv'])?.adv;return a&&!a.battle});
 await trial('silent');
 await apply.evaluate(b=>b.click());assert.deepEqual(await receipt(),[]);
 await apply.click();await check(/不重复拖动/);
 assert.equal((await receipt()).length,1);assert.deepEqual(await state(),start);
 await trial('conflict');await apply.click();
 await page.waitForFunction(()=>drops.length===1);
 await page.waitForTimeout(600);
 assert.equal((await receipt()).length,1);
 await page.evaluate(()=>{const el=document.querySelector('#modal-root');el.className='';el.replaceChildren()});
 await reset();
 await trial('late');await apply.click();
 await page.waitForFunction(()=>drops.length===1);
 await stop.click();await page.waitForTimeout(720);
 assert.equal((await receipt()).length,1);
 assert.equal(await pageTeam.locator('#pc-search').inputValue(),'原筛选');
 await reset();
 for(const [width,height] of [[760,360],[280,720]]){
   await page.setViewportSize({width,height});
   await open.click();await panel.waitFor({state:'hidden'});await open.click();
   const wanted=await trial();
   assert.notEqual(wanted[0],start.team[0]);
   assert(await panel.evaluate(n=>n.scrollWidth<=n.clientWidth+1));
   await apply.scrollIntoViewIfNeeded();
   const y=await page.evaluate(()=>scrollY);assert(y>0);
   await apply.click();await check(/已核对 6 只主线队员及出战顺序/);
   assert.equal(await page.evaluate(()=>scrollY),y);
   assert.equal(await pageTeam.locator('#pc-search').inputValue(),'原筛选');
   assert.deepEqual((await state()).team,wanted);
   assert.deepEqual(await pageTeam.locator('#team-slots .slot').evaluateAll(ns=>ns.map(n=>+n.dataset.uid)),wanted);
   assert((await receipt()).length>0);
   await reset();
 }
 // A same-id replacement is a new host, even when the tab never deactivates.
 await trial('late');await apply.click();
 await page.waitForFunction(()=>drops.length===1);
 await pageTeam.evaluate(root=>{
   const fresh=root.cloneNode(false);
   for(const n of [...root.children])if(!n.dataset.pcp)fresh.append(n);
   root.replaceWith(fresh);
 });
 await open.waitFor();
 await page.waitForTimeout(720);
 assert.equal(await open.count(),1);
 assert.equal(await panel.count(),1);
 assert(!await panel.isVisible(),'old trial survived host replacement');
 assert.equal((await receipt()).length,1);
 await open.click();await panel.waitFor();
 assert(!await apply.isVisible());assert.equal(await panel.locator('li').count(),0);
 assert.equal(await page.locator('iframe').count(),0);
 assert.deepEqual(errors,[]);
 console.log('PASS main-party preview and native apply, lead, threshold, stop, conflict, silent drop, scroll and search');
},async()=>{
 const key='gachamon-save-v1',s=JSON.parse(localStorage.getItem(key));
 s.mons=[1,4,7,12,15,25,64602,6,9,3,149,150].map((id,i)=>({uid:id,id,level:i<6?10:100,rank:i<6?1:5,shiny:true,ban:i===6?['test']:[]}));
 const original=s.team.slice();
 const q={v:1,updatedAt:1,edit31:1,items:[],wishes:[],prefs:[{owner:JSON.stringify({since:123,id:45}),off:true,skip:[]}]};
 localStorage.setItem('pcp-wild-lock-queue',JSON.stringify(q));await browser.storage.local.set({pcpWildLockQueue:q});
 const root=document.querySelector('#screen-team');
 document.body.insertAdjacentHTML('afterbegin','<style>body{margin:0;padding-top:410px;min-height:2400px}[id^=screen-]:not(.active){display:none}#team-slots{display:flex}.slot{width:15%;height:40px}.pc-cell{display:inline-block;width:55px;height:32px}</style><nav id="tabs"><button data-screen="team">队伍</button></nav>');
 document.querySelector('#tabs button').onclick=()=>{document.querySelector('#screen-adventure').className='';root.className='active'};
 root.innerHTML='<div id="team-slots"></div><input id="pc-search" value="原筛选"><div id="pc-grid"></div>';
 const slots=root.querySelector('#team-slots'),grid=root.querySelector('#pc-grid');
 const draw=()=>{
   slots.innerHTML=s.team.map(u=>'<div class="slot" data-uid="'+u+'">'+u+'</div>').join('');
   grid.innerHTML=s.mons.filter(m=>!s.team.includes(m.uid)).map(m=>'<div class="pc-cell" data-uid="'+m.uid+'">'+m.uid+'</div>').join('');
 };
 const save=()=>{localStorage.setItem(key,JSON.stringify(s));dispatchEvent(new Event('storage'))};
 window.setBattle216=on=>{
   if(on)s.adv.battle={kind:'wild',enemies:[{id:25,uid:42,hp:1,maxHp:3}]};
   else delete s.adv.battle;
   save();
 };
 window.reset216=()=>{s.team=original.slice();draw();save()};
 reset216();
 let drag;
 root.addEventListener('pointerdown',e=>{if(!e.isTrusted)drag=+e.target.dataset.uid});
 document.addEventListener('pointercancel',()=>drag=null);
 document.addEventListener('pointerup',e=>{
   if(!drag||e.isTrusted)return;
   const i=[...slots.children].findIndex(n=>{const r=n.getBoundingClientRect();return r.left<=e.clientX&&e.clientX<r.right&&r.top<=e.clientY&&e.clientY<r.bottom});
   const uid=drag;drag=null;drops.push([uid,i]);
   if(i<0||mode==='silent')return;
   const from=s.team.indexOf(uid);
   if(from>=0)s.team[from]=s.team[i];
   s.team[i]=uid;draw();
   if(mode==='conflict'){
     const m=document.querySelector('#modal-root');m.className='open';m.innerHTML='<div class="cl-modal cl-warn"></div>';
   }
   if(mode==='late')setTimeout(save,450);else save();
 });
 const Original=Worker;
 window.Worker=class extends Original{
   postMessage(m,...args){
     if(m?.jobs?.[0]?.job?.k==='story'){
       const handler=this.onmessage;
       this.onmessage=e=>{
         if(e.data.t==='done'){
           window.order216=e.data.res.recOrder;
           if(mode==='weak')e.data.res.recWin=.79999;
         }
         handler(e);
       };
     }
     return super.postMessage(m,...args);
   }
 };
});
