'use strict';
const assert=require('node:assert/strict');
require('./native-fixture216.cjs')(async(page,errors)=>{
 const root=page.locator('#screen-raid.active #raid-root');
 const fold=root.locator('[data-pcp=training-fold]');
 const box=fold.locator('[data-pcp=training140]');
 const summary=fold.locator(':scope > summary');
 const save=()=>page.evaluate(()=>localStorage.getItem('gachamon-save-v1'));
 const count=()=>page.evaluate(()=>jobs216.length);
 const init=await save();
 await page.waitForFunction(()=>window.__pcpFastSave?.(['stats'])?.stats);
 for(const [kind,cls] of [['candy','.cr-body'],['bloc','.bb-body']]){
   await root.evaluate((n,k)=>mount216(k),kind);
   await summary.waitFor();
   assert.equal(await root.locator(cls+' > [data-pcp=training-fold]').count(),1);
   assert(!await fold.evaluate(n=>n.open));
   const n=await count();
   await summary.click();
   const card=box.locator('[data-first216='+kind+']');
   await card.waitFor();
   assert.equal(await count(),n+1);
   const txt=await card.innerText();
   assert.match(txt,/五阶 100 级/);
   assert.match(txt,/先练|合练/);assert.match(txt,/升阶宝石/);
   assert.match(txt,/余 2 趟预计/);assert.match(txt,kind==='bloc'?/档（\+/:/层（\+/);
   assert(await card.evaluate(n=>n.getBoundingClientRect().top<n.closest('section').getBoundingClientRect().bottom));
   const more=box.getByText(/^全部单练排名/);
   await more.click();assert(await box.getByText(/潜力/).first().isVisible());
   const station=box.getByText('查看培养后站位').first();
   await station.click();assert.match(await station.evaluate(el=>el.parentElement.innerText),/第 1 趟/);
   const view=()=>page.evaluate(()=>[scrollY,document.querySelector('[data-pcp=training140]').scrollTop]);
   await box.evaluate(el=>{scrollTo(0,185);el.scrollTop=89});
   const before=await view();assert(before[0]>0&&before[1]>0);
   await page.evaluate(()=>{for(let i=0;i<5;i++)dispatchEvent(new Event('pcp-save-ready'))});
   await page.waitForTimeout(220);
   assert.deepEqual(await view(),before);assert.equal(await count(),n+1);
   for(const [width,height] of [[280,650],[760,360],[320,780]]){
     await page.setViewportSize({width,height});
     assert(await box.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
     await summary.click();await box.waitFor({state:'hidden'});
     await summary.click();await card.waitFor();
     assert.equal(await count(),n+1);assert.equal(await fold.count(),1);
   }
   await page.evaluate(()=>{window.hold216=true});
   await box.getByRole('button',{name:'按当前阵容重算',exact:true}).click();
   await page.waitForFunction(()=>!!window.reply216);
   await box.getByText('停止模拟').click();
   assert.match(await box.innerText(),/已停止/);
   await page.evaluate(()=>reply216());
   assert.match(await box.innerText(),/已停止/);assert.equal(await card.innerText(),txt);
   await box.getByRole('button',{name:'按当前阵容重算',exact:true}).click();
   await card.waitFor();assert.equal(await count(),n+3);
   assert.equal(await save(),init);
   if(kind==='bloc'){
     await page.evaluate(()=>{
       const k='gachamon-save-v1',s=JSON.parse(localStorage.getItem(k));
       s.items={'rare-candy':7};s.stats.battles++;localStorage.setItem(k,JSON.stringify(s));
     });
     await box.getByText(/库存已变化/).waitFor();
     assert.equal(await card.count(),0);assert.equal(await count(),n+3);
     await box.getByRole('button',{name:'按当前阵容重算',exact:true}).click();await card.waitFor();
     assert.equal(await count(),n+4);
   }
   for(let i=0;i<2;i++){
     if(i){await summary.click();await box.waitFor({state:'hidden'})}
     await root.evaluate(n=>n.replaceChildren());await fold.waitFor({state:'detached'});
     await root.evaluate((n,k)=>mount216(k),kind);
     await summary.waitFor();
     if(i)assert(!await fold.evaluate(el=>el.open));
     if(!await fold.evaluate(el=>el.open))await summary.click();
     await card.waitFor();
     assert.equal(await fold.count(),1);
     assert.equal(await count(),n+(kind==='bloc'?4:3));
   }
   await root.evaluate(n=>n.replaceChildren());await fold.waitFor({state:'detached'});
 }
 assert.equal(await page.evaluate(()=>realClicks216),0);
 assert.equal(await page.locator('iframe').count(),0);assert.deepEqual(errors,[]);
 console.log('PASS native candy/bloc calculation, price, lineups, stop and late worker, stale stock, rotation and remount');
},()=>{
 document.querySelector('#screen-adventure').classList.remove('active');
 document.querySelector('#screen-raid').classList.add('active');
 document.querySelector('#raid-root').replaceChildren();
 document.body.insertAdjacentHTML('afterbegin','<style>body{margin:0;min-height:2000px;padding-top:305px}[id^=screen-]:not(.active){display:none}</style>');
 window.realClicks216=0;window.jobs216=[];
 window.mount216=k=>{
   const host=document.querySelector('#raid-root');
   host.innerHTML=k==='candy'?'<div id="candy-root"><div class="cr-body"><div class="cr-hero"><span class="type" data-type="rock"></span></div><button data-cr-team>队伍</button></div></div>':'<div id="bloc-root"><div class="bb-body"><div class="bb-boss"></div><button data-bb-team>队伍</button></div></div>';
   host.querySelector('button').onclick=()=>realClicks216++;
 };
 const Native=Worker;
 window.Worker=class extends Native{
   postMessage(job,...args){
     if(job?.invest){
       jobs216.push(job.kind);
       if(window.hold216){
         window.hold216=false;
         const send=this.onmessage;
         window.reply216=()=>{window.reply216=null;send({data:{t:'done',res:null}})};
         return;
       }
     }
     super.postMessage(job,...args);
   }
 };
}).catch(e=>{console.error(e);process.exitCode=1});
