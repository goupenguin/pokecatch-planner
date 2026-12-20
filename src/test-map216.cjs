const assert=require('node:assert/strict');
require('./native-fixture216.cjs')(async(page,errors)=>{
 const nav=page.locator('#screen-map.active [data-pcp=routes169]');
 const panel=nav.locator('[data-pcp=map216]');
 const cmd=a=>panel.locator('[data-map216='+a+']');
 const queue=()=>page.evaluate(()=>window.__pcpWildLockQueueState());
 const owner=JSON.stringify({since:123,id:45});
 const wishes=async()=>((await queue()).wishes||[]).filter(w=>w.owner===owner);
 const search=panel.locator('input');
 const target=async id=>{
   await search.fill(String(id));assert.equal(await panel.locator('select').inputValue(),String(id));
 };
 const save=()=>page.evaluate(()=>localStorage.getItem('gachamon-save-v1'));
 const baseline=await save();
 const show=async()=>{
   await nav.locator('[data-route2113="wild:hunt"]').click();
   await panel.waitFor();
 };
 await show();
 await page.waitForFunction(()=>document.querySelector('[data-map216=auto]')?.getAttribute('aria-pressed')==='false');
 await target(390);
 await page.locator('#modal-root').evaluate(el=>{el.className='open';el.innerHTML='<div class="cl-modal cl-warn"></div>'});
 await cmd('add').click();assert.equal((await wishes()).length,0);
 await page.locator('#modal-root').evaluate(el=>{el.className='';el.replaceChildren()});
 // User dismisses the editor while extension storage is busy.
 const delay=()=>page.evaluate(()=>{
   const st=window.browser.storage.local,read=st.get;
   window.releaseMap=null;
   st.get=k=>k==='pcpWildLockQueue'?new Promise(done=>{window.releaseMap=()=>{st.get=read;done({})}}):read(k);
 });
 await delay();await cmd('add').click();await page.waitForFunction(()=>window.releaseMap);
 await cmd('close').click();await page.evaluate(()=>releaseMap());
 assert.equal((await wishes()).length,0);
 await show();await target(390);
 const message=panel.locator('[role=status]');
 // A failed extension read or a separate tab ahead of the local snapshot must fail closed.
 await page.evaluate(()=>{
   const st=browser.storage.local,read=st.get;
   st.get=k=>{if(k!=='pcpWildLockQueue')return read(k);st.get=read;return Promise.reject(Error('read unavailable'))};
 });
 await cmd('add').click();
 assert.match(await message.innerText(),/无法核对/);
 assert.equal((await wishes()).length,0);
 await page.evaluate(()=>{
   const q=window.__pcpWildLockQueueState();
   localStorage.setItem('pcp-wild-lock-queue',JSON.stringify({...q,edit31:q.edit31+1}));
 });
 await cmd('add').click();
 assert.match(await message.innerText(),/已变化/);
 assert.equal((await wishes()).length,0);
 await page.evaluate(()=>localStorage.setItem('pcp-wild-lock-queue',JSON.stringify(window.__pcpWildLockQueueState())));
 await cmd('add').click();
 assert.deepEqual((await wishes()).map(w=>w.id),[390]);
 assert(await cmd('add').isDisabled());
 assert.match(await message.innerText(),/已加入/);
 const stored=()=>page.evaluate(async()=>(await browser.storage.local.get('pcpWildLockQueue')).pcpWildLockQueue);
 assert.deepEqual(await stored(),await queue());
 await target(420);await cmd('add').click();
 assert.deepEqual((await wishes()).map(w=>w.id),[390,420]);
 await cmd('first').click();assert.deepEqual((await wishes()).map(w=>w.id),[420,390]);
 const stale=await queue();
 await cmd('remove').first().click();
 assert.deepEqual((await wishes()).map(w=>w.id),[390]);
 await page.evaluate(q=>browser.storage.local.set({pcpWildLockQueue:{...q,updatedAt:Date.now()+50000}}),stale);
 assert.deepEqual((await wishes()).map(w=>w.id),[390]);
 await cmd('auto').click();assert((await wishes()).some(w=>w.auto));
 const skip=panel.locator('[data-map216=remove][aria-label*="自动"]').first();
 const before=await wishes();
 await skip.click();
 assert.equal((await wishes()).length,before.length-1);
 assert((await queue()).prefs.find(p=>p.owner===owner).skip.length===1);
 await cmd('restore').click();
 assert.equal((await queue()).prefs.find(p=>p.owner===owner).skip.length,0);
 const promoted=(await wishes()).find(w=>w.auto).id;
 await target(promoted);assert.equal(await cmd('add').innerText(),'改为指定');
 await cmd('add').click();assert(!(await wishes()).find(w=>w.id===promoted).auto);
 await cmd('auto').click();assert.deepEqual((await wishes()).map(w=>w.id),[390,promoted]);
 await cmd('remove').last().click();assert.deepEqual((await wishes()).map(w=>w.id),[390]);
 assert((await queue()).wishes.some(w=>w.owner==='other'&&w.id===1));
 // A delayed request for a previous queue cannot remove a newer wish.
 await delay();await cmd('remove').first().click();await page.waitForFunction(()=>window.releaseMap);
 await page.evaluate(async()=>{
   const q=window.__pcpWildLockQueueState();
   const wishes=q.wishes.map(w=>w.id===390?{...w,id:420,created:w.created+1}:w);
   await browser.storage.local.set({pcpWildLockQueue:{...q,wishes,edit31:q.edit31+1,updatedAt:q.updatedAt+1}});
   releaseMap();
 });
 assert.deepEqual((await wishes()).map(w=>w.id),[420]);
 // A second appointment must survive cancellation of the first, even after an old write.
 const previous=await queue();
 await page.evaluate(async q=>{
   const items=[1574,5131].map(at=>({at,seed:'123:45',id:19,uid:'slot'+at,ci:0,nm:'Route 1',part:1,createdAt:1}));
   await browser.storage.local.set({pcpWildLockQueue:{...q,items,edit31:q.edit31+1,updatedAt:q.updatedAt+1}});
 },previous);
 await panel.locator('[aria-label*="1574"]').click();
 assert.deepEqual((await queue()).items.map(i=>i.at),[5131]);
 assert.deepEqual((await stored()).items.map(i=>i.at),[5131]);
 await panel.locator('[aria-label*="5131"]').click();
 assert.deepEqual((await queue()).items,[]);
 await page.evaluate(()=>{document.body.style.minHeight='2300px';document.body.style.paddingTop='500px';scrollTo(0,500)});
 await target(390);await cmd('add').click();await cmd('first').click();
 assert.equal(await page.evaluate(()=>scrollY),500);
 await cmd('remove').first().click();assert.equal(await page.evaluate(()=>scrollY),500);
 await page.evaluate(()=>{document.body.style.paddingTop='';document.body.style.minHeight='';scrollTo(0,0)});
 for(const width of [760,320,390,280]){
   await page.setViewportSize({width,height:width>500?360:740});
   await page.evaluate(()=>{
     const host=document.getElementById('screen-map');
     host.replaceChildren(document.createElement('section'));
   });
   await nav.waitFor();if(!await panel.isVisible())await show();
   assert.equal(await panel.count(),1);
   assert(await panel.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
   assert.match(await panel.innerText(),/樱花宝/);
   await target(390);await cmd('add').click();
   assert.deepEqual((await wishes()).map(w=>w.id),[420,390]);
   await cmd('remove').last().click();assert.deepEqual((await wishes()).map(w=>w.id),[420]);
 }
 await cmd('remove').first().click();assert.deepEqual(await wishes(),[]);
 await page.evaluate(()=>{
   document.getElementById('screen-map').className='';
   document.getElementById('screen-pension').className='active';
 });
 const pen=page.locator('#screen-pension.active');
 const eggs=pen.locator('[data-pcp=eggs171]');
 for(const width of [320,760,390]){
   await page.setViewportSize({width,height:width>500?360:740});
   await pen.evaluate(el=>{const old=el.querySelector('.pen-panel');const fresh=old.cloneNode(false);fresh.innerHTML='<div class="pen-top">饲育屋</div><div id="pen-eggs"><button class="pen-egg" data-egg="6"></button></div>';old.replaceWith(fresh)});
   await eggs.waitFor();
   await pen.locator('[data-route2113="breed:eggs"]').click();
   await eggs.locator('[data-egg-sequence]').waitFor();
   assert.equal(await eggs.count(),1);
   assert.match(await eggs.innerText(),/下一颗 #25/);
   assert(await eggs.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
   await pen.locator('[data-route2113="breed:eta"]').click();
   await pen.locator('[data-pcp=pension-eta]').getByText('待同步',{exact:true}).waitFor();
   assert.equal(await pen.locator('[data-pcp-pen-toggle]').getAttribute('aria-expanded'),'true');
   assert.doesNotMatch(await pen.locator('[data-pcp=pension-eta]').innerText(),/可立即孵化/);
 }
 assert.equal(await page.locator('iframe').count(),0);
 assert.equal(await save(),baseline);
 assert.deepEqual(errors,[]);
 console.log('PASS native queue edits, stale reads and writes, auto controls, daycare egg/ETA, remount and no game writes');
},async()=>{
 document.querySelector('.active').className='';
 document.body.insertAdjacentHTML('afterbegin','<div id="screen-map" class="active"><section></section></div><div id="screen-pension"><div class="pen-panel"><div class="pen-top">饲育屋</div><div id="pen-eggs"><button class="pen-egg" data-egg="6"></button></div></div></div>');
 const s=JSON.parse(localStorage.getItem('gachamon-save-v1'));
 s.pension={laid:24,open:{eggs:2},eggs:[{uid:6,id:172,k:23,sp:2,hatchAt:Date.now()+600000},{uid:7,id:172,k:24,sp:2}]};
 localStorage.setItem('gachamon-save-v1',JSON.stringify(s));
 const q={v:1,updatedAt:1,edit31:1,items:[],wishes:[{id:1,owner:'other',from:0,created:1}],prefs:[{owner:JSON.stringify({since:123,id:45}),off:true,skip:[]}]};
 localStorage.setItem('pcp-wild-lock-queue',JSON.stringify(q));
 await browser.storage.local.set({pcpWildLockQueue:q});
}).catch(e=>{console.error(e);process.exitCode=1});
