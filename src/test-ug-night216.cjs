'use strict';
const assert=require('node:assert/strict');
require('./native-fixture216.cjs')(async(page,errors)=>{
 const night=page.locator('[data-pcp=night216]');
 const action=k=>night.locator('[data-night-action='+k+']');
 await night.locator('summary').click();
 await action('start').click({timeout:12000});
 await page.waitForFunction(()=>JSON.parse(sessionStorage.getItem('pcp-pilot-07'))?.on);
 const root=page.locator('#ug-root'),notice=root.locator('[data-pcp-batch8] [data-reserve216]');
 const go=bay=>root.locator('[data-ug-go="'+bay+'"]');
 const receipts=()=>page.evaluate(()=>window.receipts);
 const mount=async width=>{
   await page.setViewportSize({width,height:width>500?360:780});
   await page.evaluate(()=>{
     document.querySelector('#screen-adventure').classList.remove('active');
     const host=document.querySelector('#screen-underground');host.classList.add('active');
     const grid=document.createElement('div');grid.dataset.ugBays='';
     for(let i=0;i<3;i++){
       const bay=document.createElement('div');bay.className='ug-bay idle';
       bay.innerHTML='<span class="ug-theme">洞穴</span><button data-ug-go="'+i+'">出发</button>';
       bay.querySelector('button').onclick=()=>window.receipts.push(i);
       grid.append(bay);
     }
     host.querySelector('#ug-root').replaceChildren(grid);
     window.dispatchEvent(new Event('pcp-save-ready'));
   });
   await root.locator('[data-pcp-batch8]').waitFor({state:'attached'});
   assert.equal(await root.locator('[data-pcp-batch8]').count(),1);
   assert.equal(await notice.count(),1,'current six must be held at the live underground bay');
   assert.match(await notice.innerText(),/智能挂机.*6 只/);
   assert(await notice.evaluate(n=>n.scrollWidth<=n.clientWidth+1));
 };
 const alert=page.locator('[role=alert]').filter({hasText:'智能挂机'});
 for(const [width,bay] of [[280,0],[760,1],[320,0]]){
   await mount(width);
   await go(bay).scrollIntoViewIfNeeded();
   await page.waitForFunction(bay=>{
     const b=document.querySelector('[data-ug-go="'+bay+'"]'),r=b.getBoundingClientRect();
     return document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)===b;
   },bay);
   const y=await page.evaluate(()=>scrollY);
   assert(y>0);
   await go(bay).click();
   await alert.waitFor();
   assert.deepEqual(await receipts(),[]);
   assert.match(await alert.innerText(),bay===0?/车头/:/乘客/);
   assert.equal(await alert.getByText('仍要出发').count(),0);
   await alert.getByText('知道了').click();
   assert.equal(await page.evaluate(()=>scrollY),y);
 }
 await go(2).click();
 assert.deepEqual(await receipts(),[2],'free reserves must remain usable');
 await go(0).evaluate(n=>n.click());
 await alert.waitFor();
 assert.deepEqual(await receipts(),[2]);
 assert.equal(await alert.locator('[data-end-shift216]').count(),0);
 await alert.getByText('知道了').click();
 await go(0).click();
 const stop=alert.locator('[data-end-shift216]');
 await stop.evaluate(n=>n.click());
 assert(await page.evaluate(()=>JSON.parse(sessionStorage.getItem('pcp-pilot-07')).on));
 await stop.click();
 await notice.waitFor({state:'detached'});
 assert.deepEqual(await receipts(),[2],'stopping must not silently send a team');
 const p=await page.evaluate(()=>JSON.parse(sessionStorage.getItem('pcp-pilot-07')));
 assert(!p.on&&!p.interrupted);
 await go(0).click();assert.deepEqual(await receipts(),[2,0]);
 assert.equal(await page.locator('iframe').count(),0);
 assert.deepEqual(errors,[]);
 console.log('Native underground guard, leader/passenger, stop, free team, remount and scroll OK');
},()=>{
 const s=JSON.parse(localStorage.getItem('gachamon-save-v1'));
 const day=JSON.parse(localStorage.getItem('pokecatch.dayfile')).day;
 s.under={day,extra:3,sent:0,used:{},slots:[],next:['flooded','ancient','crystal','dark']};
 s.eventTeams={'under:0':['1',2,3],'under:1':[25,5,6],'under:2':[8,9,10]};
 for(const id of [2,3,5,6,8,9,10])s.mons.push({id,uid:id,level:85,rank:3});
 localStorage.setItem('gachamon-save-v1',JSON.stringify(s));
 window.receipts=[];
 document.body.insertAdjacentHTML('beforeend','<div id="screen-underground"><div style="height:850px"></div><div id="ug-root"></div><div style="height:800px"></div></div>');
});
