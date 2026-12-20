'use strict';
const assert=require('node:assert/strict');
require('./native-fixture216.cjs')(async(page,errors)=>{
 await page.waitForFunction(()=>window.__pcpFastSave?.(['stats'])?.stats);
 const pk=page.locator('#evt-pick.open'),panel=pk.locator('[data-pcp=event216]');
 const btn=a=>panel.locator('[data-event216='+a+']');
 const open=async(k,n)=>{
   await page.evaluate(async ([key,n])=>prepareEvent(key,n),[k,n]);
   await page.locator(k==='zone:71501'?'[data-mr-team]':k.startsWith('zone:')?'[data-lz-team="'+k.slice(5)+'"]':k.startsWith('raid:')?'[data-raid-edit]':k.startsWith('fete15:')?'[data-f15-edit]':k==='bloc'?'[data-bb-team]':'[data-cr-team]').click();
   await panel.waitFor();assert.equal(await panel.count(),1);
   assert(await panel.evaluate(n=>n.scrollWidth<=n.clientWidth+1));
 };
 const close=async()=>{await page.evaluate(()=>document.querySelector('#evt-pick').className='');await pk.waitFor({state:'hidden'})};
 const writes=()=>page.evaluate(()=>window.writes);
 for(const [k,n,width] of [['candy',6,280],['bloc',10,760]]){
   await page.setViewportSize({width,height:width>500?360:750});
   await open(k,n);
   assert(!await btn('auto').isChecked());
   await btn('apply').evaluate(b=>b.click());assert.deepEqual(await writes(),[]);
   await btn('apply').click();
   await page.waitForFunction(()=>writes.length>=1);
   await btn('stop').click();
   await page.waitForFunction(()=>document.querySelector('[data-event216=apply]')?.disabled===false);
   const len=(await writes()).length;assert(len<n&&len>0);
   await page.waitForTimeout(400);assert.equal((await writes()).length,len);
   await close();await open(k,n);
   await btn('apply').click();
   await panel.getByText(/已核对出战队伍/).waitFor({timeout:17000});
   const expected=Array.from({length:n},(_,i)=>i+1);
   assert.deepEqual(await writes(),expected);
   assert.deepEqual(await page.evaluate(k=>JSON.parse(localStorage.getItem('gachamon-save-v1')).eventTeams[k],k),expected);
   assert.deepEqual(await pk.locator('#evt-team > .slot').evaluateAll(nodes=>nodes.map(n=>+n.dataset.uid)),expected);
   await btn('auto').check();assert(await btn('auto').isChecked());await close();
   await open(k,n);
   assert(await btn('auto').isChecked());
   await panel.getByText(/已核对出战队伍/).waitFor({timeout:17000});
   assert.deepEqual(await writes(),expected);
   await btn('auto').uncheck();await close();
   await open(k,n);
   assert(!await btn('auto').isChecked());
   await pk.locator('#evt-pc [data-uid="1"]').evaluate(n=>n.classList.add('evt-lock'));
   await page.waitForFunction(()=>document.querySelector('[data-event216=apply]')?.disabled);
   assert.deepEqual(await writes(),[]);
   await pk.locator('#evt-pc [data-uid="1"]').evaluate(n=>n.classList.remove('evt-lock'));
   await page.waitForFunction(()=>document.querySelector('[data-event216=apply]')?.disabled===false);
   await page.evaluate(()=>window.halt216=true);
   await btn('apply').click();
   await page.waitForFunction(()=>window.halt216==='fired');
   await page.waitForTimeout(500);
   assert.deepEqual(await writes(),[1],'a conflict during drag must prevent every later write');
   await page.evaluate(()=>{const m=document.getElementById('modal-root');m.className='';m.replaceChildren()});
   const locked=await page.evaluate(()=>{
     const pk=document.querySelector('#evt-pick.open');
     mock.trainer.id++;
     localStorage.setItem('gachamon-save-v1',JSON.stringify(mock));
     window.dispatchEvent(new StorageEvent('storage',{key:'gachamon-save-v1'}));
     const p=pk.querySelector('[data-pcp=event216]');
     return !p||p.querySelector('input').disabled&&p.querySelector('[data-event216=apply]').disabled;
   });
   assert(locked);
   await panel.waitFor({state:'detached'});
   await page.evaluate(()=>{mock.trainer.id--;publishEvent()});
   await page.waitForFunction(()=>window.__pcpFastSave?.(['trainer'])?.trainer?.id===mock.trainer.id);
   assert.equal(await panel.count(),0,'the old session cannot return with the same account');
   assert.deepEqual(await writes(),[1]);
   await close();
 }
 for(const [key,width] of [['raid:kanto',280],['fete15:johto',760]]){
   await page.setViewportSize({width,height:width>500?360:740});
   await open(key,2);
   assert(!await btn('auto').isChecked());
   assert.equal(await btn('apply').textContent(),'应用 2 人');
   await pk.locator('#evt-pc').evaluate(grid=>[...grid.children].forEach((n,i)=>n.classList.toggle('evt-lock',i!==0)));
   await panel.getByText(/不足两只/).waitFor();
   assert(await btn('apply').isDisabled());
   await pk.locator('#evt-pc [data-uid="2"]').evaluate(n=>n.classList.remove('evt-lock'));
   await page.waitForFunction(()=>document.querySelector('[data-event216=apply]')?.disabled===false);
   assert.deepEqual(await writes(),[]);
   await btn('apply').click();
   await panel.getByText(/已核对出战队伍/).waitFor();
   const picked=await writes();
   assert.deepEqual(picked.slice().sort(),[1,2]);
   assert.deepEqual(await pk.locator('#evt-team>.slot').evaluateAll(ns=>ns.map(n=>+n.dataset.uid)),picked);
   assert.deepEqual(await page.evaluate(k=>JSON.parse(localStorage.getItem('gachamon-save-v1')).eventTeams[k],key),picked);
   await btn('auto').check();await close();await open(key,2);
   assert(await btn('auto').isChecked());
   await panel.getByText(/已核对出战队伍/).waitFor();
   assert.equal(new Set(await writes()).size,2);
   await btn('auto').uncheck();await close();await open(key,2);
   assert(!await btn('auto').isChecked());
   await btn('apply').click();await btn('stop').click();
   const n=(await writes()).length;
   await page.waitForTimeout(400);assert.equal((await writes()).length,n);assert(n<2);
   await pk.locator('#evt-pick-head img').evaluate(el=>el.dataset.id='42');
   await panel.waitFor({state:'detached'});
   assert.equal((await writes()).length,n);
   await close();
 }
 for(const [key,width] of [['zone:71501',760],['zone:144',280]]){
   await page.setViewportSize({width,height:width>500?360:740});
   await open(key,6);
   assert(!await btn('auto').isChecked());
   assert.deepEqual(await writes(),[]);
   await btn('apply').click();
   await panel.getByText(/已核对出战队伍/).waitFor({timeout:17000});
   const expected=[1,2,3,4,5,6];
   assert.deepEqual(await writes(),expected);
   assert.deepEqual(await page.evaluate(k=>JSON.parse(localStorage.getItem('gachamon-save-v1')).eventTeams[k],key),expected);
   assert.deepEqual(await pk.locator('#evt-team>.slot').evaluateAll(ns=>ns.map(n=>+n.dataset.uid)),expected);
   await close();
 }
 const zone='zone:9071501';
 await page.setViewportSize({width:320,height:740});
 await open(zone,6);
 assert(!await btn('auto').isChecked());
 await page.waitForFunction(()=>document.querySelector('[data-event216=apply]')?.disabled===false);
 assert.deepEqual(await writes(),[]);
 await btn('apply').click();await page.waitForFunction(()=>writes.length>=1);
 await btn('stop').click();
 const count=(await writes()).length;
 await page.waitForTimeout(350);assert.equal((await writes()).length,count);assert(count<6);
 await close();await open(zone,6);
 await btn('apply').click();
 await panel.getByText(/已核对出战队伍/).waitFor({timeout:17000});
 assert.deepEqual(await writes(),[1,2,3,4,5,6]);
 assert.deepEqual(await pk.locator('#evt-team>.slot').evaluateAll(ns=>ns.map(n=>+n.dataset.uid)),await writes());
 assert.deepEqual(await page.evaluate(k=>JSON.parse(localStorage.getItem('gachamon-save-v1')).eventTeams[k],zone),await writes());
 await btn('auto').check();await close();await open(zone,6);
 assert(await btn('auto').isChecked());
 await panel.getByText(/已核对出战队伍/).waitFor({timeout:17000});
 assert.deepEqual(await writes(),[1,2,3,4,5,6]);
 await close();
 // The other tab opts out between the first and second gestures.
 await page.evaluate(()=>window.interrupt216='tab');
 await open(zone,6);
 await panel.getByText(/其他页面已停止/).waitFor();
 await page.waitForTimeout(400);
 assert.deepEqual(await writes(),[1]);assert(!await btn('auto').isChecked());
 await close();await open(zone,6);
 assert(!await btn('auto').isChecked());
 await pk.locator('#evt-pick-head img').evaluate(n=>n.dataset.id='71502');
 await panel.waitFor({state:'detached'});
 assert.deepEqual(await writes(),[]);
 await close();
 // Same foe and same picker, but the confirmed phase has advanced.
 await open(zone,6);
 await page.evaluate(()=>window.interrupt216='phase');
 await btn('apply').click();
 await panel.waitFor({state:'detached'});
 await page.waitForTimeout(400);
 assert.deepEqual(await writes(),[1]);await close();
 // A missing DOM drop or a DOM-only change cannot authorize a second gesture.
 for(const [key,n,loss] of [['candy',6,'drop'],['bloc',10,'save'],['raid:kanto',2,'drop'],['zone:144',6,'save']]){
   await open(key,n);
   await page.evaluate(mode=>window.loss216=mode,loss);
   await btn('apply').click();
   await page.waitForFunction(()=>attempts216.length>0);
   await page.waitForTimeout(950);
   assert.equal(await page.evaluate(()=>attempts216.length),1,'uncertain '+loss+' repeated in '+key);
   await panel.getByText(/格子与保存未同步/).waitFor({timeout:4500});
   assert.equal(await page.evaluate(()=>attempts216.length),1);
   assert.equal((await writes()).length,loss==='drop'?0:1);
   assert.deepEqual(await page.evaluate(k=>JSON.parse(localStorage.getItem('gachamon-save-v1')).eventTeams[k],key),[]);
   await close();
 }
 // Wait for a slow receipt, then continue exactly once without reopening.
 await open('candy',6);
 await page.evaluate(()=>window.loss216='slow');
 await btn('apply').click();
 await page.waitForFunction(()=>attempts216.length>0);
 await page.waitForTimeout(400);
 assert.equal(await page.evaluate(()=>attempts216.length),1);
 await panel.getByText(/已核对出战队伍/).waitFor({timeout:17000});
 assert.deepEqual(await page.evaluate(()=>attempts216),[1,2,3,4,5,6]);
 assert.deepEqual(await writes(),[1,2,3,4,5,6]);await close();
 assert.equal(await page.evaluate(()=>window.battles),0);
 assert.equal(await page.locator('iframe').count(),0);assert.deepEqual(errors,[]);
 console.log('Candy six, bloc ten, two regional pairs and boss six, phase and tab interrupt, manual/automatic, stop in flight, reopen, exact receipt and zero battle clicks');
},()=>{
 const ids=[182,308,149,65,103,598,485,460,260,405,244,646,3,6,383,609,249,487,484,493,59,145,445,150];
 window.mock=JSON.parse(localStorage.getItem('gachamon-save-v1'));
 Object.assign(mock,{eventTeams:{},team:[1,2,3,4,5,6],mons:ids.map((id,j)=>({uid:j+1,id,level:100,rank:4}))});
 window.publishEvent=()=>{localStorage.setItem('gachamon-save-v1',JSON.stringify(mock));window.dispatchEvent(new Event('storage'))};
 publishEvent();window.writes=[];window.battles=0;
 for(const k of ['candy','bloc','raid:kanto','fete15:johto','zone:9071501','zone:144','zone:71501'])localStorage.setItem('pcp-team216-bwxf6k6oveyf-'+k,'0');
 document.querySelector('#raid-root').innerHTML='';
 document.body.insertAdjacentHTML('beforeend','<style>body{margin:0}#evt-pick:not(.open){display:none}#evt-pick{position:fixed;inset:0;background:white;z-index:2147483646;overflow:auto}#evt-team{display:flex}.slot,.pc-cell{display:inline-block;width:38px;height:32px;border:1px solid}#evt-pc{height:115px;overflow:auto;padding-bottom:0}#evt-pc:after{content:"";display:block;height:480px}h2{font-size:14px;margin:0}</style><button data-lz-team="144">传说</button><button data-mr-team="71501">超级</button><button data-lz-team="9071501">超级</button><button data-raid-edit="kanto">团战</button><button data-f15-edit="johto">节庆</button><button data-cr-team>糖厂配队</button><button data-bb-team>方块配队</button><div id="evt-pick"></div>');
 for(const b of document.querySelectorAll('[data-mr-team],[data-lz-team],[data-cr-team],[data-bb-team],[data-raid-edit],[data-f15-edit]')){
   b.style='position:relative;z-index:2147483646;margin-top:80px';
   b.onclick=()=>document.querySelector('#evt-pick').classList.add('open');
 }
 window.prepareEvent=async(key,n)=>{
   window.target=key;window.writes=[];window.attempts216=[];window.loss216='';mock.eventTeams[key]=[];publishEvent();
   const snap=PCP.slim(mock),tag='last|'+key+'|'+(key==='bloc'?71:'rock');
   await browser.storage.local.set({pcpSnap:snap,pcpEvtPlan:{[tag]:{key:'offline'},offline:{res:{avg:94,lo:90,hi:98,taste:'atk',team:mock.team.concat([7,8,9,10]).slice(0,n),eventSignature:PCP.eventSignature(snap,key)}}}});
   const pk=document.querySelector('#evt-pick');
   pk.innerHTML='<div class="evt-pick"><div id="evt-pick-head"><h2>'+(key==='candy'?'糖果工厂':'宝可方块首领')+'</h2><span class="type" data-type="rock"></span></div><div id="evt-team">'+'<div class="slot"></div>'.repeat(n)+'</div><input id="evt-search"><div id="evt-pc">'+ids.map((_,i)=>'<div class="pc-cell" data-uid="'+(i+1)+'">'+(i+1)+'</div>').join('')+'</div><button data-test-battle>开战</button></div>';
   if(key.startsWith('zone:')){
     const bid=Number(key.slice(5))%9000000,tag='boss|'+bid+'|6';
     pk.querySelector('#evt-pick-head').innerHTML='<h2>团战</h2><span class="evt-leg"><img data-id="'+bid+'"></span>';
     const res={team:[1,2,3,4,5,6],bossModel:5,win:.72,bossStage:PCC.bossStage(tag,snap),roster91:PCC.roster91(snap),bossWeather:snap.bossWeather?.[bid]||null,bossNight:!!snap.bossNight};
     await browser.storage.local.set({pcpCalcCache026:{byTag:{[tag]:'fixture'},byKey:{fixture:{res}}}});
   }
   if(n===2)pk.querySelector('#evt-pick-head').innerHTML='<h2>团体战</h2><span class="evt-leg"><img data-id="41"></span>';
   pk.querySelector('[data-test-battle]').onclick=()=>battles++;
 };
 let from;
 document.addEventListener('pointerdown',e=>{from=e.target.closest('.pc-cell')?.dataset.uid});
 document.addEventListener('pointerup',e=>{
   if(!from)return;
   const slot=document.elementFromPoint(e.clientX,e.clientY)?.closest('.slot');
   if(slot){
     attempts216.push(+from);
     if(loss216==='drop'){from=null;return}
     slot.dataset.uid=from;writes.push(+from);
     if(loss216==='save'){from=null;return}
     mock.eventTeams[target]=[...document.querySelectorAll('#evt-team > .slot')].map(s=>s.dataset.uid).filter(Boolean).map(Number);
     if(window.interrupt216==='tab'){
       const key='pcp-team216-bwxf6k6oveyf-'+target;
       localStorage.setItem(key,'0');
       dispatchEvent(new StorageEvent('storage',{key,newValue:'0',oldValue:'1'}));
     }
     if(window.interrupt216==='phase')mock.elite={71501:{t:3}};
     window.interrupt216=null;
     if(window.halt216===true){
       window.halt216='fired';
       const m=document.getElementById('modal-root');m.className='open';m.innerHTML='<div class="cl-modal cl-warn"></div>';
     }
     if(loss216==='slow'){window.loss216='';setTimeout(publishEvent,850)}
     else publishEvent();
   }
   from=null;
 });
});
