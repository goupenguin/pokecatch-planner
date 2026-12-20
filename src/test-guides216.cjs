'use strict';
const assert=require('node:assert/strict');
require('./native-fixture216.cjs')(async(page,errors)=>{
 const drawer=page.locator('#pcp-night216');
 const open=async(id,keywords)=>{
   await page.locator('[data-pcp=hud-night]').click();
   await drawer.getByRole('searchbox').fill(keywords);
   await drawer.locator('[data-find216='+id+']').click();
   try{await drawer.waitFor({state:'hidden'})}catch(e){console.error(await drawer.locator('.finder216 small').textContent());throw e}
 };
 const card=page.locator('.active #pcp-wishes216,.active #pcp-skills216');
 const rows=card.locator('li'),filter=card.locator('select');
 const route=id=>page.locator('.active [data-native216='+id+']');
 const trial=async(k)=>{
   await route(k).click();
   await card.waitFor();
   await rows.first().waitFor();
   assert.equal(await card.count(),1);
   assert.equal(await page.locator('iframe').count(),0);
   assert(await card.evaluate(n=>n.scrollWidth<=n.clientWidth+1));
 };
 const save=()=>page.evaluate(()=>localStorage.getItem('gachamon-save-v1'));
 const before=await save();
 await page.waitForFunction(()=>window.__pcpFastSave?.(['stats'])?.stats);
 await open('skills','技能 主队');
 for(const [width,height] of [[280,700],[760,360],[320,740]]){
   await page.setViewportSize({width,height});
   await rows.first().waitFor();
   assert.equal(await rows.count(),6);
   assert.match(await rows.last().innerText(),/皮卡丘.*Lv.88[\s\S]*建议恢复.*电击/);
   await filter.selectOption('adjust');
   assert.match(await rows.allInnerTexts().then(r=>r.join()),/皮卡丘/);
   await filter.selectOption('missing');
   assert.equal(await rows.first().innerText(),'没有符合条件的记录');
   await card.getByText('收起',{exact:true}).click();
   assert(!await card.isVisible());
   await trial('skills');
   assert.equal(await filter.inputValue(),'');
   await card.getByText('收起',{exact:true}).click();
   await open('wishes','心愿 指定花纹');
   await rows.first().waitFor();
   assert.match(await card.innerText(),/普通 5\/5 · 异色 1\/5/);
   assert.match(await card.innerText(),/1 档 2\/2.*2 档 1\/2.*3 档 0\/1/);
   assert.match(await card.innerText(),/指定花纹/);
   assert.equal(await rows.count(),6);
   await filter.selectOption('shiny');assert.equal(await rows.count(),1);
   assert.match(await rows.first().innerText(),/异色.*#10/);
   await filter.selectOption('normal');assert.equal(await rows.count(),5);
   await card.getByText('刷新',{exact:true}).click();
   await rows.first().waitFor();assert.equal(await rows.count(),5);
   await page.evaluate(()=>scrollTo(0,386));
   const y=await page.evaluate(()=>scrollY);
   assert.equal(y,386);
   await page.locator('#screen-trade.active').evaluate(root=>{
     const fresh=root.cloneNode(false);
     for(const n of [...root.children])if(!n.dataset.pcp)fresh.append(n);
     root.replaceWith(fresh);
   });
   await route('wishes').waitFor();
   assert.equal(await page.evaluate(()=>scrollY),y);
   assert.equal(await rows.count(),0);assert(!await card.isVisible());
   await trial('wishes');
   assert.equal(await rows.count(),6);
   assert.equal(await card.locator('button').count(),2);
   await card.getByText('收起',{exact:true}).click();
   await page.locator('#tabs [data-screen=raid]').click();
   await trial('skills');
 }
 assert.equal(await save(),before);
 await page.evaluate(()=>{
   const k='gachamon-save-v1',s=JSON.parse(localStorage.getItem(k));
   s.mons.at(-1).ban=[];localStorage.setItem(k,JSON.stringify(s));dispatchEvent(new Event('storage'));
 });
 await card.getByText(/记录有变化/).waitFor();
 assert.equal(await rows.count(),0);
 await card.getByText('刷新',{exact:true}).click();
 assert.doesNotMatch(await rows.last().innerText(),/建议恢复.*电击/);
 await page.evaluate(()=>{
   const k='gachamon-save-v1',s=JSON.parse(localStorage.getItem(k));
   s.trainer.id++;localStorage.setItem(k,JSON.stringify(s));dispatchEvent(new Event('storage'));
 });
 await card.waitFor({state:'hidden'});assert.equal(await rows.count(),0);
 assert.deepEqual(await page.evaluate(()=>[actions,document.querySelectorAll('iframe').length]),[0,0]);
 assert.deepEqual(errors,[]);
 console.log('PASS skills and wishes: actual bans, both wish lists, caps, forms, filter, refresh, replacing screen, account switch, zero trade / move clicks');
},async()=>{
 document.body.style.cssText='min-height:2400px;padding-top:420px;margin:0';
 const key='gachamon-save-v1',s=JSON.parse(localStorage.getItem(key));
 s.mons.at(-1).ban=['thunder-shock'];
 s.adv.badges=[];
 s.tradeWish=[1,2,3,4,5].map(id=>({id,shiny:false})).concat({id:10,shiny:true});
 s.worldDay={d:new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Paris'}).format(Date.now()),ns:[0,1,0]};
 s.worldOuts=[{mon:{shiny:true,id:1},want:66603,ready:Date.now()-1}];
 localStorage.setItem(key,JSON.stringify(s));
 document.body.insertAdjacentHTML('afterbegin','<style>[id^=screen-]:not(.active){display:none}</style><nav id="tabs"><button data-screen="raid">活动</button><button data-screen="trade">交换</button></nav>');
 document.querySelector('#trade-root').innerHTML='<button data-ot-tab="0" class="on">普通</button><button data-wish="10">心愿</button><button data-trade>交换</button>';
 window.actions=0;
 document.addEventListener('click',e=>{
   if(e.target.closest('[data-trade],[data-wish],[data-ot-tab],[data-cr-team],.mvd-mv'))actions++;
   if(!e.target.matches('#tabs [data-screen]'))return;
   document.querySelector('div.active').className='';
   document.querySelector('#screen-'+e.target.dataset.screen).className='active';
 });
}).catch(e=>{console.error(e);process.exitCode=1});
