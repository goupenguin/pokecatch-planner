'use strict';
const assert=require('node:assert/strict');
require('./native-fixture216.cjs')(async(page,errors)=>{
 const box=page.locator('#pcp-night216'),host=page.locator('[id^=screen-].active [data-pcp=routes169]');
 const panel=host.locator('[data-pcp=review216]'),result=panel.locator('li'),status=panel.locator('[aria-live]');
 const mode=panel.getByLabel('比较条件'),target=panel.getByLabel('模拟目标');
 const go=panel.getByText('试算',{exact:true}),stop=panel.getByText('停止试算');
 const save=()=>page.evaluate(()=>localStorage.getItem('gachamon-save-v1'));
 const before=await save();
 const open=async(id,text)=>{
   await page.locator('[data-pcp=hud-night]').click();
   await box.getByRole('searchbox').fill(text);
   await box.locator('[data-find216='+id+']').click();
   await box.waitFor({state:'hidden'});
   await panel.waitFor();assert.equal(await panel.count(),1);
   await page.waitForFunction(()=>document.querySelector('.active .review216 select')?.options.length>0);
   assert.equal(await page.locator('iframe').count(),0);
 };
 const done=async()=>{
   try{await stop.waitFor({state:'hidden',timeout:30000});await result.first().waitFor()}
   catch(e){console.error('worker',await panel.innerText(),await page.evaluate(()=>window.sent),errors);throw e}
   assert(await panel.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
 };
 await page.waitForFunction(()=>window.__pcpFastSave?.(['stats'])?.stats);
 await page.evaluate(()=>scrollTo(0,401));
 await open('story','主线 道馆');
 assert(await target.locator('option').count()>50);
 await target.selectOption({index:0});
 await go.click();await stop.click();
 assert.match(await status.textContent(),/已停止/);
 assert.equal(await result.count(),0);
 await mode.selectOption('solo');await go.click();await done();
 assert.match(await status.textContent(),/现队 .*推荐当前 .*达标复核/);
 assert.equal(await result.count(),6);
 assert.match(await result.allTextContents().then(x=>x.join(' ')),/禁用 1 招/);
 const first=await target.inputValue();
 await target.selectOption({index:1});assert.notEqual(await target.inputValue(),first);
 assert.equal(await result.count(),0);
 await mode.selectOption('team');await go.click();await done();
 assert.equal(await result.count(),6);
 assert.equal(await save(),before);
 await page.setViewportSize({width:760,height:360});
 await open('league','联盟 连战');
 assert.equal(await target.inputValue(),'johto');
 assert.equal(await mode.locator('option').count(),5);
 await target.selectOption('kanto');await mode.selectOption('2');
 await go.click();await done();
 assert.equal(await result.count(),6);
 assert.match(await status.textContent(),/整轮 .*最弱场/);
 assert.equal(await page.evaluate(()=>nativeCount),0);
 assert.equal(await save(),before);
 // Stop while dependencies are still loading. A late ready signal must
 // release the worker without sending a snapshot or starting a new trial.
 const sent=await page.evaluate(()=>{window.delayReady216=true;return window.sent.length});
 await go.click();
 await page.waitForFunction(()=>!!window.releaseReady216);
 await stop.click();
 assert.match(await status.textContent(),/已停止/);
 await page.evaluate(()=>releaseReady216());
 await page.waitForFunction(()=>window.finishedReady216);
 assert.equal(await page.evaluate(()=>window.sent.length),sent);
 assert.equal(await result.count(),0);
 // Invalidate the first job before the host supplies its response.
 await page.evaluate(()=>{window.delay216=true});
 await go.click();
 await page.waitForFunction(()=>!!window.release216);
 await target.selectOption('hoenn');
 await page.evaluate(()=>release216());
 assert.equal(await result.count(),0);assert.match(await status.textContent(),/改目标/);
 await page.evaluate(()=>{window.delay216=true;window.release216=null});
 await go.click();await page.waitForFunction(()=>!!window.release216);
 await page.evaluate(()=>{document.querySelector('#screen-map').classList.remove('active');release216()});
 await page.waitForFunction(()=>!document.querySelector('#screen-map .review216'));
 await page.evaluate(()=>document.querySelector('#screen-map').classList.add('active'));
 await host.waitFor();assert.equal(await panel.count(),1);assert(!await panel.isVisible());
 await page.setViewportSize({width:280,height:660});
 await open('giant','车头 榴石果');
 assert.equal(await result.count(),10);
 assert.match(await result.first().textContent(),/焰白酋雷姆.*740\.5 万.*160\/160/);
 assert.match(await panel.innerText(),/0\.6\.232 历史模拟/);
 await mode.selectOption('2');assert.match(await result.first().textContent(),/737\.5 万/);
 await target.selectOption('mine');assert.equal(await result.count(),1);
 await target.selectOption('all');assert.equal(await result.count(),10);
 assert(await panel.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
 await panel.getByText('收起').click();
 assert.equal(await result.count(),0);assert(!await panel.isVisible());
 for(let i=0;i<3;i++){
   await host.evaluate(n=>n.remove());await host.waitFor();
   assert.equal(await panel.count(),1);
 }
 await host.locator('[data-review216=league]').click();
 await go.scrollIntoViewIfNeeded();
 assert(await go.evaluate(n=>{const r=n.getBoundingClientRect();return n.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2))}),"试算入口不可被 HUD 挡住");
 const y=await page.evaluate(()=>scrollY);assert(y>0);
 await go.click();await done();
 assert.equal(await page.evaluate(()=>scrollY),y);
 assert.equal(await page.evaluate(()=>nativeCount),0);
 assert.equal(await save(),before);
 await page.evaluate(()=>{
   const k='gachamon-save-v1',s=JSON.parse(localStorage.getItem(k));
   s.trainer.id++;localStorage.setItem(k,JSON.stringify(s));
 });
 await panel.waitFor({state:'hidden'});
 assert.equal(await result.count(),0);
 assert.equal(await page.locator('iframe').count(),0);
 assert.deepEqual(errors,[]);
 console.log('PASS native adventure and map workers, manual changes, solo and team, league, stop, stale replies, carry ranking, remount and scroll');
},()=>{
 const key='gachamon-save-v1',s=JSON.parse(localStorage.getItem(key));
 s.mons=s.mons.map((m,i)=>({...m,id:[64602,6,9,3,25,12][i],shiny:true,level:100,rank:5,ban:i?[]:['test']}));
 localStorage.setItem(key,JSON.stringify(s));
 window.nativeCount=0;
 document.body.insertAdjacentHTML('afterbegin','<style>body{margin:0;min-height:2200px;padding-top:410px}[id^=screen-]:not(.active){display:none}</style><nav id="tabs"><button data-screen="map">地图</button></nav><div id="screen-map"><div class="rg open active" data-rg="johto"></div><button data-league="johto">挑战</button><button data-lg-team="johto">编队</button></div>');
 document.querySelector('[data-screen=map]').onclick=()=>{
   document.querySelector('#screen-adventure').classList.remove('active');
   document.querySelector('#screen-map').classList.add('active');
 };
 document.querySelectorAll('[data-league],[data-lg-team]').forEach(n=>n.onclick=()=>nativeCount++);
 window.sent=[];
 const Original=Worker;
 window.Worker=class extends Original{
   constructor(...args){
     super(...args);
     this.addEventListener('message',e=>{
       if(!window.delayReady216||!e.data?.pcpReady216)return;
       window.delayReady216=false;
       e.stopImmediatePropagation();
       this.held216=true;
       window.releaseReady216=()=>this.dispatchEvent(new MessageEvent('message',{data:e.data}));
     });
   }
   terminate(){
     if(this.held216)window.finishedReady216=true;
     super.terminate();
   }
   postMessage(m,...args){
     if(m?.t==='league89'||m?.jobs?.[0]?.job?.k==='story'){
       sent.push([m.t,m.region,m.tier,m.jobs?.[0]?.job?.solo]);
       if(window.delay216){
         window.delay216=false;
         const cb=this.onmessage;
         window.release216=()=>cb({data:{result:{team:[],rows:[],win:1}}});return;
       }
     }
     return super.postMessage(m,...args);
   }
 };
}).catch(e=>{console.error(e);process.exitCode=1});
