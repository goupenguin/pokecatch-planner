'use strict';
const assert=require('node:assert/strict');
require('./native-fixture216.cjs')(async(page,errors)=>{
 const team=page.locator('#screen-team.active');
 const panel=team.locator('[data-pcp=night216]');
 const review=panel.locator('[data-swap216=review]'),apply=panel.locator('[data-swap216=apply]');
 const cancel=panel.locator('[data-swap216=cancel]'),msg=panel.locator('.swap216 small');
 const receipt=()=>page.evaluate(()=>[...window.drops216]);
 const draft=async()=>{
   await review.click();
   try{await apply.waitFor()}catch(e){console.error(await msg.textContent());throw e}
   assert.match(await msg.textContent(),/第 2 位.*96 级线.*练到 77 级/);
 };
 const status=async label=>{
   try{await page.waitForFunction(label=>document.querySelector('#screen-team .swap216 small').innerText.includes(label),label)}
   catch(e){console.error('actual',await msg.textContent(),await receipt());throw e}
 };
 await page.waitForFunction(()=>window.__pcpFastSave?.(['stats'])?.stats);
 const read=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('gachamon-save-v1')));
 const start=await read();
 await page.evaluate(()=>scrollTo(0,400));
 await page.locator('[data-pcp=hud-night]').click();
 const box=page.locator('#pcp-night216');
 await box.getByRole('searchbox').fill('单次 换乘客');
 await box.locator('[data-find216=passenger]').click();
 await review.waitFor();assert.equal(await page.locator('iframe').count(),0);
 await draft();await apply.evaluate(b=>b.click());assert.deepEqual(await receipt(),[]);
 await cancel.click();assert(!await apply.isVisible());
 for(const [width,height] of [[280,660],[760,360],[320,844]]){
   await page.setViewportSize({width,height});
   await page.evaluate(()=>window.showTeam216(false));
   await panel.waitFor({state:'detached'});
   await page.evaluate(()=>window.showTeam216(true));
   await panel.waitFor();
   if(!await panel.evaluate(n=>n.open))await panel.locator('summary').click();
   assert.equal(await review.count(),1);
   await draft();
   assert(await panel.evaluate(n=>n.scrollWidth<=n.clientWidth+1));
   await cancel.click();
 }
 await draft();
 await page.evaluate(()=>browser.storage.local.set({'pcp.earn164.bwxf6k6oveyf':{level:80}}));
 await apply.click();await status('重新检查');assert.deepEqual(await receipt(),[]);
 await page.evaluate(()=>browser.storage.local.set({'pcp.earn164.bwxf6k6oveyf':{level:77}}));
 // No response from the native host. Never resend a drag against the same signature.
 await draft();await apply.click();await status('不重复拖动');
 assert.deepEqual(await receipt(),[[150,1]]);assert.deepEqual(await read(),start);
 // A DOM-only change is not proof of a persisted six-seat result.
 await page.evaluate(()=>window.mode216='dom');
 await draft();await apply.click();await status('尚未确认');
 assert.deepEqual(await receipt(),[[150,1],[150,1]]);assert.deepEqual(await read(),start);
 await page.evaluate(()=>{
   document.querySelector('#team-slots').children[1].dataset.uid='4';window.mode216='save';
 });
 await draft();
 await apply.scrollIntoViewIfNeeded();
 const scroll=()=>page.evaluate(()=>[scrollY,document.querySelector('#screen-team').scrollTop]);
 const y=await scroll();assert(y[0]>0);
 await apply.click();await status('已核对 6 位');
 assert.deepEqual(await receipt(),[[150,1],[150,1],[150,1]]);
 assert.deepEqual(await read(),{...start,team:[1,150,7,12,15,25]});
 assert.deepEqual(await scroll(),y);
 assert.equal(await team.locator('#pc-search').inputValue(),'原筛选');
 await review.click();await status('暂无可替换');
 assert(!await apply.isVisible());
 assert.equal(await page.locator('iframe').count(),0);
 assert.deepEqual(errors,[]);
 console.log('PASS native team passenger selection, no replay, host and save receipts, cancel, remount, search and scroll');
},async()=>{
 const q={v:1,updatedAt:1,edit31:1,items:[],wishes:[],prefs:[{owner:JSON.stringify({since:123,id:45}),off:true,skip:[]}]};
 localStorage.setItem('pcp-wild-lock-queue',JSON.stringify(q));
 await browser.storage.local.set({pcpWildLockQueue:q});
 const key='gachamon-save-v1',s=JSON.parse(localStorage.getItem(key));
 for(const m of s.mons){m.level=m.id===4?96:50;m.rank=2}
 s.mons.push({uid:150,id:150,rank:5,level:45});
 localStorage.setItem(key,JSON.stringify(s));
 const team=document.querySelector('#screen-team'),home=document.querySelector('#screen-adventure');
 window.showTeam216=on=>{home.classList.toggle('active',!on);team.classList.toggle('active',on)};
 document.body.insertAdjacentHTML('afterbegin','<style>body{margin:0;padding-top:410px;min-height:2100px}div[id^=screen-]:not(.active){display:none}#team-slots{display:flex}.slot{width:15%;height:40px}.pc-cell{height:40px;width:60px}</style><nav id="tabs"><button data-screen="team">队伍</button></nav>');
 document.querySelector('[data-screen=team]').onclick=()=>showTeam216(true);
 team.innerHTML='<div id="team-slots">'+s.team.map(u=>'<div class="slot" data-uid="'+u+'">'+u+'</div>').join('')+
   '</div><input id="pc-search" value="原筛选"><div id="pc-grid"><div class="pc-cell" data-uid="150">150</div></div>';
 window.mode216='silent';window.drops216=[];
 // Only this isolated game double can acknowledge a native pointer gesture.
 let drag;
 team.addEventListener('pointerdown',e=>{if(e.target.matches('.pc-cell'))drag=e.target.dataset.uid});
 document.addEventListener('pointercancel',()=>drag=null);
 document.addEventListener('pointerup',e=>{
   if(!drag)return;
   const slots=Array.from(document.querySelectorAll('#team-slots > .slot'));
   const i=slots.findIndex(n=>{const r=n.getBoundingClientRect();return r.left<=e.clientX&&e.clientX<r.right&&r.top<=e.clientY&&e.clientY<r.bottom});
   drops216.push([Number(drag),i]);
   if(i>=0&&mode216!=='silent')slots[i].dataset.uid=drag;
   if(i>=0&&mode216==='save'){
     s.team[i]=Number(drag);localStorage.setItem(key,JSON.stringify(s));
   }
   drag=null;
 });
}).catch(e=>{console.error(e);process.exitCode=1});
