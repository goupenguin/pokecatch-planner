'use strict';
const assert=require('node:assert/strict');
const tips=require('./data/boss.json').officialTips026,sp=require('./data/species.json').sp;
require('./native-fixture216.cjs')(async(page,errors)=>{
 const root=page.locator('#screen-raid.active #raid-root'),card=root.locator('[data-pcp=raidChoices216]');
 const box=page.locator('#pcp-night216'),reader=card.locator('[aria-live]'),rows=card.locator('li');
 const target=card.getByLabel('团战首领'),scope=card.getByLabel('选队范围');
 const go=card.getByText('试算六人队'),stop=card.getByText('停止试算');
 const save=()=>page.evaluate(()=>localStorage.getItem('gachamon-save-v1'));
 await page.waitForFunction(()=>window.__pcpFastSave?.(['stats'])?.stats);
 const before=await save();
 async function show(){
   await page.locator('[data-pcp=hud-night]').click();
   await box.getByRole('searchbox').fill('团战 12只');
   await box.locator('[data-find216=raid-team]').click();await box.waitFor({state:'hidden'});
   await rows.first().waitFor();assert.equal(await card.count(),1);
   assert.equal(await page.locator('iframe').count(),0);
   assert.equal(await target.locator('option').count(),8);
   assert.equal(await root.locator('.rh-hbw [data-pcp]').count(),0);
 }
 async function finish(){
   await go.click();
   await stop.waitFor({state:'hidden',timeout:30000});
   const message=await reader.innerText(),r=await page.evaluate(()=>window.lastRaid216);
   assert.match(message,/模拟胜出 \d+\/4000/);
   assert.equal(r.trial.n,4000);assert.equal(r.trial.wins/4000,r.win);
   assert.equal(r.team.length,6);assert.equal(new Set(r.team).size,6);
   assert(!r.team.includes(249));assert(!r.team.includes(518));
   const pos=r.team.map(u=>message.indexOf(sp[u].n));
   assert(pos.every((x,i)=>x>=0&&(!i||x>pos[i-1])),message);
   return r;
 }
 await page.setViewportSize({width:280,height:620});
 await page.evaluate(()=>scrollTo(0,401));
 await show();
 for(const [id,group] of Object.entries(tips)){
   await target.selectOption(id);
   assert.deepEqual(await rows.allTextContents(),group.map(i=>sp[i].n+' · '+(i===249||i===518?'已占用或跨区':i===576?'未持有':'可用')));
   assert(await card.evaluate(n=>n.scrollWidth<=n.clientWidth+1));
 }
 await target.selectOption('71501');
 assert.match(await card.innerText(),/9\/12/);
 await go.click();
 await page.waitForFunction(()=>window.heldRaid216);
 await stop.click();await page.evaluate(()=>{heldRaid216();window.hold216=false});
 assert.match(await reader.innerText(),/已停止/);
 const a=await finish();
 assert(a.team.every(u=>tips[71501].includes(u)));
 await page.setViewportSize({width:760,height:360});
 await scope.selectOption('all');assert.match(await reader.innerText(),/条件已变/);
 const b=await finish();
 assert(await card.evaluate(n=>n.scrollWidth<=n.clientWidth+1));
 await page.evaluate(()=>{window.hold216=true;window.heldRaid216=null});
 await go.click();await page.waitForFunction(()=>window.heldRaid216);
 await target.selectOption('73801');await page.evaluate(()=>heldRaid216());
 assert.match(await reader.innerText(),/条件已变/);
 await page.setViewportSize({width:320,height:740});
 await page.evaluate(()=>{window.hold216=false;rebuild()});
 await card.locator('section').waitFor({state:'hidden'});
 await show();await target.selectOption('71501');
 const y=await page.evaluate(()=>scrollY);
 assert.deepEqual((await finish()).team,a.team);
 assert.equal(await page.evaluate(()=>scrollY),y);
 assert.equal(await save(),before);
 await page.evaluate(()=>{
   const k='gachamon-save-v1',s=JSON.parse(localStorage.getItem(k));
   s.mons=s.mons.slice(0,6);localStorage.setItem(k,JSON.stringify(s));
 });
 await card.getByText(/不足六只/).waitFor();
 assert(await go.isDisabled());assert.equal(await rows.count(),12);
 await page.evaluate(()=>{
   const k='gachamon-save-v1',s=JSON.parse(localStorage.getItem(k));
   s.trainer.id++;localStorage.setItem(k,JSON.stringify(s));
 });
 await target.waitFor({state:'hidden'});assert.equal(await rows.count(),0);
 assert.equal(await page.evaluate(()=>window.spent),0);
 assert.deepEqual(errors,[]);
 console.log('PASS eight twelve-species pools, six verified slots, late cancellation, goal and account change, no spend',a.trial.wins,b.trial.wins,y);
},async()=>{
 const tips=(await (await fetch('data/boss.json')).json()).officialTips026;
 const k='gachamon-save-v1',s=JSON.parse(localStorage.getItem(k));
 for(const id of new Set(Object.values(tips).flat()))if(![249,518,576].includes(id))
   s.mons.push({uid:id,id,level:100,rank:5,shiny:true});
 s.under={slots:[{mons:[{uid:249,id:249}]}]};
 s.pension={open:{slots:2},mons:[{mon:{uid:518,id:518}}]};
 localStorage.setItem(k,JSON.stringify(s));
 document.body.insertAdjacentHTML('afterbegin','<style>body{margin:0;padding-top:410px;min-height:2200px}div[id^=screen-]:not(.active){display:none}</style><nav id="tabs"><button data-screen="raid">团战</button></nav>');
 const raid=document.querySelector('#screen-raid');
 window.rebuild=()=>{raid.innerHTML='<div id="raid-root"><div class="rh-hbw"><button data-raid-draw>抽取</button></div></div>'};
 rebuild();window.spent=0;
 document.querySelector('#tabs').onclick=()=>{
   document.querySelector('[id^=screen-].active').classList.remove('active');raid.classList.add('active');
 };
 document.addEventListener('click',e=>{if(e.target.closest('[data-raid-draw]'))spent++});
 const Raw=window.Worker;
 window.hold216=true;
 window.Worker=class extends Raw{
   constructor(...args){
     super(...args);
     this.addEventListener('message',e=>{
       const d=e.data;
       if(d.t!=='done'||!d.tag?.startsWith('boss|'))return;
       window.lastRaid216=d.res;
       if(window.hold216){
         e.stopImmediatePropagation();
         const reply=this.onmessage;
         window.heldRaid216=()=>reply({data:d});
       }
     });
   }
 };
}).catch(e=>{console.error(e);process.exitCode=1});
