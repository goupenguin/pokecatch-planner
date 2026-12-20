'use strict';
const assert=require('node:assert/strict');
require('./native-fixture216.cjs')(async(page,errors)=>{
 const pk=page.locator('#evt-pick.open');
 const panel=pk.locator('.evt-pick > [data-pcp=world216]');
 const button=key=>panel.locator('[data-world216="'+key+'"]');
 const status=panel.locator('[role=status]');
 const hits=()=>page.evaluate(()=>window.writes.length);
 const open=async (phase,replace=false)=>{
   await page.evaluate(([phase,replace])=>prepareWorld(phase,replace),[phase,replace]);
   await page.locator(phase==='wb'?'[data-wb-pick]':'[data-wbz-team]').click();
   await panel.waitFor();assert.equal(await panel.count(),1);
   assert((await panel.textContent()).includes(phase==='wb'?'护盾':'捕获'));
 };
 const verified=async key=>{
   await status.getByText(/已核对出战队伍/).waitFor();
   const after=await page.evaluate(k=>[mock.eventTeams[k],[...document.querySelectorAll('#evt-team > .slot')].map(e=>+e.dataset.uid),writes.slice(-6)],key);
   assert.equal(new Set(after[0]).size,6);assert.deepEqual(after[0],after[1]);assert.deepEqual(after[1],after[2]);
   return after[0];
 };
 await page.waitForFunction(()=>window.__pcpFastSave?.(['stats'])?.stats);
 await open('wb');
 const shield=await verified('wb');
 assert.deepEqual(shield,[4,12,28,27,19,3]);assert.equal(await hits(),6);
 await button('auto').uncheck();
 await open('wb',true);
 assert.equal(await button('auto').isChecked(),false);
 await button('apply').evaluate(b=>b.click());
 await page.waitForTimeout(400);assert.equal(await hits(),6);
 await button('apply').click();await button('stop').click();
 await status.getByText(/已停止/).waitFor();
 const n=await hits();await page.waitForTimeout(400);assert.equal(await hits(),n);
 await button('apply').click();
 assert.deepEqual(await verified('wb'),shield);
 await open('zone:493');
 assert.equal(await button('auto').isChecked(),true);
 assert.deepEqual(await verified('zone:493'),[8,29,4,12,28,27]);
 await button('auto').uncheck();
 // Reopen while the host is synchronizing the same account. A pending
 // snapshot must neither erase the opt-out nor lose the new picker.
 await page.evaluate(()=>{window.pulse216=true});
 await open('zone:493',true);
 assert.equal(await page.evaluate(()=>window.pulse216),'pending');
 assert.equal(await button('auto').isChecked(),false);
 const before=await hits();
 await page.evaluate(()=>document.querySelector('#evt-pick-head img').dataset.id=150);
 await panel.waitFor({state:'detached'});
 await page.waitForTimeout(350);assert.equal(await hits(),before);
 await open('wb',true);
 await page.evaluate(()=>{window.inject='used'});
 await button('apply').click();
 await page.waitForFunction(()=>window.inject==='fired');
 await page.waitForTimeout(450);assert.equal(await hits(),before+1);
 assert(!/已核对出战队伍/.test(await status.textContent()));
 await page.evaluate(()=>{mock.wb.used={8:1,9:1};publishWorld()});
 await open('zone:493',true);
 await page.evaluate(()=>{window.inject='conflict'});
 await button('apply').click();
 await page.waitForFunction(()=>window.inject==='fired');
 await page.waitForTimeout(450);assert.equal(await hits(),before+2);
 assert(!/已核对出战队伍/.test(await status.textContent()));
 await page.evaluate(()=>{document.querySelector('#modal-root').className='';window.inject=null});
 await open('wb',true);
 await page.evaluate(()=>{window.inject='manual'});
 await button('apply').click();
 await page.waitForFunction(()=>window.inject==='fired');
 await pk.locator('#evt-search').press('a');
 const manual=await hits();await page.waitForTimeout(500);
 assert.equal(await hits(),manual);assert(manual<before+8);
 for(const [width,height] of [[280,600],[320,720],[760,360],[390,820]]){
   await page.setViewportSize({width,height});
   await open('wb',true);
   assert.equal(await button('auto').isChecked(),false);
   await pk.locator('#evt-pc').evaluate(n=>n.scrollTop=75);
   await page.evaluate(()=>{for(let i=0;i<8;i++)window.dispatchEvent(new Event('pcp-save-ready'))});
   await page.waitForTimeout(100);
   assert.equal(await panel.count(),1);
   assert.equal(await pk.locator('#evt-pc').evaluate(n=>n.scrollTop),75);
   assert(await panel.evaluate(n=>n.scrollWidth<=n.clientWidth+1&&n.getBoundingClientRect().right<=innerWidth));
   await button('apply').click();assert.deepEqual(await verified('wb'),shield);
 }
 await open('wb',true);
 await page.evaluate(()=>{document.querySelectorAll('.pc-cell').forEach((el,i)=>el.classList.toggle('evt-lock',i>=5))});
 await status.getByText(/不足六人/).waitFor();assert(await button('apply').isDisabled());
 await page.evaluate(()=>document.querySelectorAll('.pc-cell').forEach(el=>el.classList.remove('evt-lock')));
 await page.waitForFunction(()=>!document.querySelector('[data-world216=apply]').disabled);
 const prev=await hits();
 await page.evaluate(()=>{window.inject='away'});
 await button('apply').click();
 await page.waitForFunction(()=>window.inject==='fired');
 await page.waitForTimeout(500);assert.equal(await hits(),prev+1);
 assert(!/已核对出战队伍/.test(await status.textContent()));
 await page.evaluate(()=>{delete mock.candy;publishWorld()});
 await open('wb',true);
 const stale=await page.evaluate(()=>{
   // Rendering and its five-second polling fallback cannot be safety gates.
   window.__pcpPerfTrip('picker change',4500);
   mock.trainer.id++;publishWorld();
   const el=document.querySelector('[data-pcp=world216]');
   return el?[el.querySelector('[data-world216=apply]').disabled,el.querySelector('input').disabled]:[true,true];
 });
 const start=await hits();
 await page.waitForFunction(()=>{const b=document.querySelector('[data-world216=apply]');return !b||b.disabled});
 await page.waitForTimeout(450);
 assert.deepEqual(stale,[true,true],'stale recommendations must be blocked synchronously');
 await page.waitForFunction(()=>window.__pcpFastSave?.(['trainer'])?.trainer?.id===mock.trainer.id);
 assert.equal(await panel.count(),0,'a different account must not see the prior roster');
 assert.equal(await hits(),start);assert.equal(await page.locator('iframe').count(),0);
 assert.equal(await page.evaluate(()=>window.battles),0);assert.deepEqual(errors,[]);
 console.log('PASS native world pick, exact shield & capture order, opt out, stop and apply, lockout mid-drag, conflict, manual, remount and scroll');
},async()=>{
 window.addEventListener('click',e=>{
   if(window.pulse216!==true||!e.target.matches('[data-wbz-team]'))return;
   mock.stats.battles++;
   localStorage.setItem('gachamon-save-v1',JSON.stringify(mock));
   document.dispatchEvent(new Event('visibilitychange'));
   const d=window.__pcpDiagnostics20();
   window.pulse216=d.applied!==d.requested?'pending':'already applied';
 },true);
 const ids=[182,308,149,644,65,103,598,64602,485,460,260,384,405,244,646,3,6,383,609,249,487,484,493,59,145,445,150,376,448,381];
 window.mock=JSON.parse(localStorage.getItem('gachamon-save-v1'));
 Object.assign(mock,{wb:{used:{8:1,9:1}},eventTeams:{},team:[1,2,3,4,5,6],
   mons:ids.map((id,j)=>({uid:j+1,id,level:j===1?96:100,rank:j%4,shiny:j===0}))});
 window.publishWorld=()=>{localStorage.setItem('gachamon-save-v1',JSON.stringify(mock));window.dispatchEvent(new Event('storage'))};
 publishWorld();window.writes=[];window.battles=0;
 document.body.insertAdjacentHTML('beforeend','<style>body{margin:0}#evt-pick:not(.open){display:none}#evt-pick{position:fixed;inset:0;background:white;z-index:2147483646;overflow:auto}#evt-team{display:flex}.slot,.pc-cell{display:inline-block;width:38px;height:32px;border:1px solid}#evt-pc{height:90px;overflow:auto;padding-bottom:0}#evt-pc:after{content:"";display:block;height:480px}h2{font-size:14px;margin:0}</style><button data-wb-pick>护盾</button><button data-wbz-team>捕获</button><div id="evt-pick"></div>');
 for(const b of document.querySelectorAll('[data-wb-pick],[data-wbz-team]')){
   b.style='position:relative;z-index:2147483646;margin-top:80px';
   b.onclick=()=>document.querySelector('#evt-pick').classList.add('open');
 }
 window.prepareWorld=(key,replace)=>{
   let pk=document.querySelector('#evt-pick');
   pk.className='';
   if(replace){const next=pk.cloneNode(false);pk.replaceWith(next);pk=next}
   window.target=key;
   mock.eventTeams[key]=[];publishWorld();
   pk.innerHTML='<div class="evt-pick"><div id="evt-pick-head">'+(key==='wb'?'<span class="wb-leg"></span><h2>护盾</h2>':'<span class="evt-leg"><img data-id="493"></span><h2>阿尔宙斯</h2>')+'</div><div id="evt-team">'+'<div class="slot"></div>'.repeat(6)+'</div><input id="evt-search"><div id="evt-pc">'+ids.map((_,i)=>'<div class="pc-cell" data-uid="'+(i+1)+'">'+(i+1)+'</div>').join('')+'</div><button data-wb-atk>开战</button></div>';
   pk.querySelector('[data-wb-atk]').onclick=()=>battles++;
 };
 let from;
 document.addEventListener('pointerdown',e=>{from=e.target.closest('.pc-cell')?.dataset.uid});
 document.addEventListener('pointerup',e=>{
   if(!from)return;
   const slot=document.elementFromPoint(e.clientX,e.clientY)?.closest('.slot');
   if(slot){
     slot.dataset.uid=from;writes.push(+from);
     mock.eventTeams[target]=[...document.querySelectorAll('#evt-team > .slot')].map(s=>s.dataset.uid).filter(Boolean).map(Number);
     if(window.inject==='away'){mock.candy={run:{mons:[{src:12}]}};window.inject='fired'}
     if(window.inject==='used'){mock.wb.used[12]=1;window.inject='fired'}
     if(window.inject==='conflict'){const m=document.querySelector('#modal-root');m.className='open';m.innerHTML='<div class="cl-modal cl-warn"></div>';window.inject='fired'}
     if(window.inject==='manual')window.inject='fired';
     publishWorld();
   }
   from=null;
 });
}).catch(e=>{console.error(e);process.exitCode=1});
