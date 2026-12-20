'use strict';
const assert=require('node:assert/strict');
require('./native-fixture216.cjs')(async(page,errors)=>{
 const hud=page.locator('[data-pcp=hud-night]'),box=page.locator('[data-pcp=nightHud216]');
 const prefs=box.locator('[data-pcp=preferences216]');
 const find=async id=>{
   if(!await box.isVisible())await hud.click();
   await box.getByRole('searchbox').fill(id==='tip'?'首领战 换队':'提醒');
   await box.locator('[data-find216="rem-'+id+'"]').click();
   await prefs.locator('[data-pref216="'+id+'"]').waitFor();
   assert.equal(await page.evaluate(()=>document.activeElement.dataset.pref216),id);
 };
 const read=()=>page.evaluate(async()=>(await browser.storage.local.get('pcpRem')).pcpRem);
 const state=prefs.locator('[role=status]');
 const control=id=>prefs.locator('[data-pref216="'+id+'"]');
 const save=await page.evaluate(()=>localStorage.getItem('gachamon-save-v1'));
 await page.waitForFunction(()=>window.__pcpFastSave?.(['stats'])?.stats);
 await find('tip');
 await control('tip').evaluate(el=>el.click());
 assert.deepEqual(await read(),{on:{extra:true},other:42});
 const names={tip:'bossTip',mark:'mark',notify:'notify',banner:'banner',ring:'ring',berry:'on.berry',egg:'on.egg',daily:'on.daily',weekly:'on.weekly',world:'on.world',mega:'on.mega',trade:'on.trade'};
 const keys=Object.entries(names);
 assert.equal(await prefs.locator('[data-pref216]').count(),keys.length+1);
 for(const [id,path] of keys){
   await find(id);
   const check=control(id),was=await check.isChecked();
   const value=async()=>path.split('.').reduce((o,k)=>o[k],await read());
   await check.click();
   await state.getByText(/已保存/).waitFor();
   assert.equal(await value(),!was);
   await check.click();await state.getByText(/已保存/).waitFor();
   assert.equal(await value(),was);
 }
 await find('lead');
 for(const [v,key] of [[5,'Home'],[10,'ArrowDown'],[20,'ArrowDown'],[30,'End'],[20,'ArrowUp'],[10,'ArrowUp']]){
   await control('lead').press(key);
   await state.getByText(/已保存/).waitFor();assert.equal((await read()).leadMin,v);
 }
 assert.equal((await read()).on.extra,true);assert.equal((await read()).other,42);
 const delay=()=>page.evaluate(()=>{
   const api=browser.storage.local,get=api.get;
   window.done216=null;
   api.get=k=>k!=='pcpRem'?get(k):new Promise(resolve=>{window.done216=async()=>{api.get=get;resolve(await get(k))}});
 });
 await delay();
 await control('mark').click();await page.waitForFunction(()=>!!window.done216);
 await page.evaluate(async()=>{await browser.storage.local.set({pcpRem:{on:{egg:false},mark:true,other:43}});await done216()});
 await state.getByText(/变化/).waitFor();
 assert.deepEqual(await read(),{on:{egg:false},mark:true,other:43});
 assert.equal(await control('egg').isChecked(),false);
 await page.evaluate(()=>{
   const api=browser.storage.local,set=api.set;
   api.set=o=>{if(!o.pcpRem)return set(o);api.set=set;return Promise.reject(Error('no storage'))};
 });
 await control('mark').click();await state.getByText(/未确认/).waitFor();
 assert.equal(await control('mark').isChecked(),true);
 await delay();await control('mark').click();await page.waitForFunction(()=>!!window.done216);
 await box.locator(':scope > summary').click();await box.waitFor({state:'hidden'});
 await page.evaluate(()=>done216());
 assert.equal((await read()).mark,true);
 for(const [width,height] of [[280,600],[760,360],[390,780]]){
   await page.setViewportSize({width,height});await find('weekly');
   assert.equal(await prefs.count(),1);
   assert(await box.evaluate(n=>n.scrollWidth<=n.clientWidth+1));
   const offset=await box.evaluate(n=>n.scrollTop);
   await page.evaluate(()=>window.dispatchEvent(new Event('pcp-save-ready')));
   assert.equal(await box.evaluate(n=>n.scrollTop),offset);
   await control('weekly').click();await state.getByText(/已保存/).waitFor();
   assert.equal((await read()).on.weekly,await control('weekly').isChecked());
 }
 assert.equal(await page.locator('iframe').count(),0);
 assert.equal(await page.evaluate(()=>localStorage.getItem('gachamon-save-v1')),save);
 // Separate empty document: test optional settings mirroring without
 // opening a planner in the game host or loading any live data.
 const mirror=await page.context().browser().newPage();
 mirror.on('pageerror',e=>errors.push(e.message));
 await mirror.route('**/*',r=>r.abort());
 await mirror.setContent('<div id="holder" style="height:90px;overflow:auto"><details open><summary>设置</summary><input type="checkbox" id="r-mark"><input type="checkbox" id="r-bosstip"><input type="checkbox" data-rk="trade"><select id="leadmin"><option>10</option><option>30</option></select><span id="rem-count"></span><div style="height:850px"></div></details></div>');
 await mirror.evaluate(()=>{
   const events=[];
   window.browser={runtime:{getManifest:()=>({version:'test'})},storage:{local:{get:k=>k===null?new Promise(r=>window.release=()=>r({pcpRem:{mark:false}})):Promise.resolve({})},onChanged:{addListener:f=>events.push(f)}}};
   window.notify=p=>events.forEach(f=>f({pcpRem:{newValue:p}},'local'));
 });
 for(const file of ['reminders','glue'])await mirror.addScriptTag({path:'chrome/'+file+'.js'});
 await mirror.evaluate(()=>{
   document.querySelector('#r-mark').focus();document.querySelector('#holder').scrollTop=333;
   window.PCP_ONREADY();notify({mark:true,bossTip:false,on:{trade:false},leadMin:30});release();
 });
 assert.deepEqual(await mirror.evaluate(()=>[document.activeElement.id,document.querySelector('#holder').scrollTop,document.querySelector('details').open,
   document.querySelector('#r-mark').checked,document.querySelector('#r-bosstip').checked,document.querySelector('[data-rk]').checked,document.querySelector('#leadmin').value,
   document.querySelector('#rem-count').textContent]),['r-mark',333,true,true,false,false,'30','4 / 7']);
 await mirror.close();
 assert.deepEqual(errors,[]);
 console.log('PASS HUD search, 12 setting toggles both ways, 4 lead times, conflict/close/failed writes, rotate and scroll');
},async()=>{await browser.storage.local.set({pcpRem:{on:{extra:true},other:42}})}).catch(e=>{console.error(e);process.exitCode=1});
