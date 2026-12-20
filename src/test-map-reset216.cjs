const assert=require('node:assert/strict');
require('./native-fixture216.cjs')(async(page,errors)=>{
 const root=page.locator('#screen-map.active'),card=root.locator('[data-pcp=map-targets]');
 const go=root.locator('.mp-act .mp-go[data-go="38"]');
 const action=cmd=>card.locator('[data-reset216='+cmd+']');
 const select=v=>card.locator('[data-target="'+v+'"]');
 const state=()=>page.evaluate(()=>({
   ...window.__pcpAutoResetState(),visits:window.visits,
   ticket:JSON.parse(sessionStorage.getItem('pcp-route-108')||'{}').ticket?.resume,
   save:localStorage.getItem('gachamon-save-v1')
 }));
 const original=(await state()).save;
 assert.equal(await page.evaluate(()=>PCP.stoneSky(38,"Sommet du Mont Mémoria",Date.now())),"fog");
 const reveal=async()=>{
   await root.locator('[data-route2113=mega]').click();
   await root.locator('[data-pcp=map-targets][open]').waitFor();
   assert.equal(await page.locator('iframe').count(),0);
 };
 const choose=async v=>{
   await select(v).click();
   await card.locator('[data-target="'+v+'"][aria-pressed=true]').waitFor();
   assert.equal((await state()).target,v);assert(!(await state()).on);
 };
 const stop=async()=>{
   await action('stop').click();
   assert(!(await state()).on);assert(!(await state()).ticket);
   await action('start').waitFor();
 };
 await go.waitFor();
 await card.waitFor();
 await reveal();
 await choose('loop');
 await page.locator('#modal-root').evaluate(n=>{n.className='open';n.innerHTML='<div class="cl-modal cl-warn"></div>'});
 await action('start').click();assert(!(await state()).on);
 await page.locator('#modal-root').evaluate(n=>{n.className='';n.replaceChildren()});
 await action('start').click();assert((await state()).on);
 await stop();
 await choose('m:medichamite');
 assert.equal(await card.getAttribute('data-state'),null);
 // A freshly read raw save can be newer than the parsed snapshot.
 await action('start').evaluate(b=>b.addEventListener('click',()=>{
   const s=JSON.parse(localStorage.getItem('gachamon-save-v1'));s.adv.chapter=39;
   localStorage.setItem('gachamon-save-v1',JSON.stringify(s));
 },{capture:true,once:true}));
 await action('start').click();
 const rejected=await state();
 assert.equal(JSON.parse(rejected.save).adv.chapter,39);
 assert(!rejected.on);assert(!rejected.ticket);
 await page.evaluate(raw=>localStorage.setItem('gachamon-save-v1',raw),original);
 await choose('m:medichamite');
 await action('start').click();
 assert.equal((await state()).ticket,'medichamite');
 assert((await state()).on);
 assert.match(await card.innerText(),/恰雷姆/);
 assert(await select('loop').isDisabled());
 await page.evaluate(()=>{document.body.style.minHeight='2200px';document.body.style.paddingTop='400px';scrollTo(0,400)});
 for(const [width,height] of [[760,360],[280,640],[390,820],[320,740]]){
   await page.setViewportSize({width,height});
   await root.evaluate(n=>{
     const act=n.querySelector('.mp-act');
     n.replaceChildren(act.cloneNode(true));
   });
   await action('stop').waitFor();
   assert.equal(await card.count(),1);
   assert.equal(await page.evaluate(()=>scrollY),400);
   assert(await card.evaluate(n=>n.clientWidth+1>=n.scrollWidth));
   assert.equal((await state()).ticket,'medichamite');
 }
 await stop();
 assert.equal(await page.evaluate(()=>scrollY),400);
 // Choosing another chapter in the game must remove the local automation controls.
 await go.evaluate(b=>b.parentElement.innerHTML='<button class="mp-go" data-go="39">前往</button>');
 await card.waitFor({state:'detached'});
 assert(!await page.evaluate(()=>document.documentElement.classList.contains('pcp-reset216')));
 await root.locator('.mp-act').evaluate(n=>n.innerHTML='<button class="mp-go" data-go="38">前往</button>');
 await card.waitFor();
 if(!await card.evaluate(n=>n.open))await reveal();
 await choose('loop');
 await action('start').click();assert((await state()).on);await stop();
 // Move away without reselecting the target. The same HUD can stop a
 // live operation or cancel only its pending return, even while offline.
 const hud=page.locator('[data-pcp=hud-night]');
 const drawer=page.locator('[data-pcp=nightHud216]');
 const cancel=drawer.locator('[data-stopreset216]');
 const leave=()=>page.evaluate(()=>{
   document.querySelector('#screen-map').classList.remove('active');
   document.querySelector('#screen-team').classList.add('active');
 });
 const back=async()=>{
   await drawer.locator('summary').click();
   await page.evaluate(()=>{
     document.querySelector('#screen-team').classList.remove('active');
     document.querySelector('#screen-map').classList.add('active');
   });
   await card.waitFor();if(!await card.evaluate(n=>n.open))await reveal();
 };
 await action('start').click();assert((await state()).on);
 await leave();await hud.click();assert.match(await cancel.innerText(),/停止自动重置/);
 await cancel.click();assert(!(await state()).on);assert(!(await state()).ticket);
 await back();
 await choose('m:medichamite');await action('start').click();
 assert.equal((await state()).ticket,'medichamite');
 await leave();await hud.click();
 await drawer.getByRole('searchbox').fill('停止 刷石');
 await drawer.locator('[data-find216=stone]').click();
 assert(await cancel.evaluate(n=>n===document.activeElement));
 assert((await state()).on);assert.match(await cancel.innerText(),/停止刷石/);
 // Pause in capture phase between pointerdown and click. A stale stop on
 // the old live run must not silently discard a new reservation ticket.
 await cancel.evaluate(b=>b.addEventListener('click',()=>window.__pcpPauseARForWildLock('预约优先'),{capture:true,once:true}));
 await cancel.click();
 assert(!(await state()).on);assert.equal((await state()).ticket,'medichamite');
 assert.match(await cancel.innerText(),/取消恢复刷石/);
 await cancel.click();assert(!(await state()).ticket);assert(!await cancel.isVisible());
 await back();
 await choose('m:medichamite');await action('start').click();await leave();
 await page.context().setOffline(true);
 await page.waitForFunction(()=>!navigator.onLine&&!window.__pcpAutoResetState().on);
 await hud.click();assert.match(await cancel.innerText(),/离线刷石/);
 assert.equal((await state()).ticket,'medichamite');
 await cancel.click();assert(!(await state()).ticket);
 await page.context().setOffline(false);
 await page.waitForFunction(()=>navigator.onLine);
 await page.evaluate(()=>window.__pcpFlow108.pulse());
 assert(!await cancel.isVisible());assert(!(await state()).on);assert(!(await state()).ticket);
 assert.equal((await state()).visits,0);
 assert.equal((await state()).save,original);
 assert.equal(await page.locator('iframe').count(),0);
 assert.deepEqual(errors,[]);
 console.log('PASS native map chapter action, target, guard, start, remount, scroll, live stop, interrupted and offline return cancellation');
},()=>{
 document.querySelector('.active').className='';
 document.body.insertAdjacentHTML('afterbegin','<div id="screen-map" class="active"><div class="mp-act"><button class="mp-go" data-go="38">前往</button></div></div>');
 window.visits=0;
 document.addEventListener('click',e=>{if(e.target.closest('.mp-go,.mp-restart'))window.visits++},true);
 const s=JSON.parse(localStorage.getItem('gachamon-save-v1'));
 s.adv.chapter=38;s.adv.nodes=[{name:'Sommet du Mont Mémoria',type:'wild'}];
 s.stats.battles=100;s.team[0]=308;s.mons[0]={uid:308,id:308,level:88,rank:4};
 s.mega={q:{medichamite:1},qb:{medichamite:100}};
 localStorage.setItem('gachamon-save-v1',JSON.stringify(s));
},'2026-12-20T06:04:00Z').catch(e=>{console.error(e);process.exitCode=1});
