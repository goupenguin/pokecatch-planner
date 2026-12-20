'use strict';
const assert=require('node:assert/strict');
require('./native-fixture216.cjs')(async(page,errors)=>{
 const hud=page.locator('[data-pcp=hud-night]'),box=page.locator('#pcp-night216');
 const card=page.locator('#screen-team.active [data-pcp=improve216]');
 const status=card.locator('[aria-live]'),pick=card.getByLabel('培养目标');
 const go=card.getByText('试算提升',{exact:true}),stop=card.getByText('停止试算'),rows=card.locator('li');
 const save=()=>page.evaluate(()=>localStorage.getItem('gachamon-save-v1'));
 await page.waitForFunction(()=>window.__pcpFastSave?.(['stats'])?.stats);
 const before=await save();
 async function open(){
   await hud.click();await box.getByRole('searchbox').fill('队伍 升阶');
   await box.locator('[data-find216=improve]').click();
   await box.waitFor({state:'hidden'});await pick.waitFor();
   await page.waitForFunction(()=>document.querySelector('[data-pcp=improve216] select')?.options.length>7);
   assert.equal(await card.count(),1);
   assert.equal(await page.locator('iframe').count(),0);
 }
 async function finish(){
   await go.click();
   await stop.waitFor({state:'hidden',timeout:30000});
   assert.match(await status.innerText(),/按单只增益|未找到有明显提升/);
   const receipt=await page.evaluate(()=>window.lvReply);
   assert.equal(receipt.meta.goal,await pick.inputValue());
   const good=receipt.c.filter(x=>x.g>.0005);
   assert.equal(await rows.count(),good.length);
   for(const [i,x] of good.entries()){
     const text=await rows.nth(i).innerText();
     const id=+x.u;
     assert(text.startsWith(require('./data/species.json').sp[id].n+' ✨ · '),text);
     assert(text.includes(x.mode==='rank'?'升到五阶并重新练满':'练到 100 级'));
     if(x.mode==='rank'){
       const mon=JSON.parse(before).mons.find(m=>m.uid===id);
       const tier=await page.evaluate(i=>PCC.gemTier(i),id);
       const types=require('./data/species.json').sp[id].t.map(t=>t.toLowerCase());
       const need=15-mon.rank*(mon.rank+1)/2;
       const stock=tier===3&&types.includes('psychic')?6:0;
       assert(text.endsWith('宝石需 '+need+'，缺 '+Math.max(0,need-stock)),text);
     }
     assert(text.includes(x.kind==='ug'?x.why:x.dw>.005?(x.dw*100).toFixed(1)+' 个百分点':(x.dp*100).toFixed(1)+'%'));
   }
   assert(await card.evaluate(n=>n.scrollWidth<=n.clientWidth+1));
   return good.length;
 }
 await page.setViewportSize({width:280,height:660});
 await page.evaluate(()=>scrollTo(0,402));
 await open();
 assert.equal(await pick.inputValue(),'ug:all');
 await go.click();
 await page.waitForFunction(()=>window.held216);
 await stop.click();
 await page.evaluate(()=>{held216();window.hold216=false});assert.match(await status.innerText(),/已停止/);
 assert.equal(await rows.count(),0);
 await pick.selectOption('ug:flooded');
 const a=await finish();
 assert.match(await status.innerText(),/各洞独立/);
 await page.setViewportSize({width:768,height:360});
 await pick.selectOption('boss:144');
 assert.equal(await rows.count(),0);
 assert.match(await status.innerText(),/已改目标/);
 const b=await finish();
 assert.match(await status.innerText(),/六人培养/);
 assert(a+b>0);
 await page.setViewportSize({width:320,height:844});
 await pick.selectOption('ug:all');await go.click();await pick.selectOption('boss:145');
 assert.equal(await rows.count(),0);
 assert.match(await status.innerText(),/已改目标/);
 await page.evaluate(()=>window.rebuild());
 await page.waitForFunction(()=>document.querySelector('[data-pcp=improve216] section')?.hidden);
 await open();assert.equal(await rows.count(),0);
 const y=await page.evaluate(()=>scrollY);
 await finish();
 assert.equal(await page.evaluate(()=>scrollY),y);
 assert.equal(await save(),before);
 await page.evaluate(()=>{
   const k='gachamon-save-v1',s=JSON.parse(localStorage.getItem(k));
   s.under.used={'130':true};localStorage.setItem(k,JSON.stringify(s));
 });
 await card.getByText('成员或派遣变化，请重算').waitFor();
 assert.equal(await rows.count(),0);
 await page.evaluate(()=>{
   const k='gachamon-save-v1',s=JSON.parse(localStorage.getItem(k));
   s.trainer.id++;s.under.used=[];localStorage.setItem(k,JSON.stringify(s));
 });
 await pick.waitFor({state:'hidden'});
 await open();await go.click();
 assert.match(await status.innerText(),/同步今天的记录/);
 assert.equal(await rows.count(),0);
 assert.equal(await page.evaluate(()=>window.nativeClicks),0);
 assert.deepEqual(errors,[]);
 console.log('PASS lv Worker, cancel, UG and legend, remount and rotations',a,b,y);
},()=>{
 const k='gachamon-save-v1',s=JSON.parse(localStorage.getItem(k));
 s.under={day:JSON.parse(localStorage.getItem('pokecatch.dayfile')).day,slots:[],best:300,gems:{'psychic:3':6},extra:3,sent:0,used:{}};
 s.mons=[1,4,7,12,15,25,130,131,134,149,150,184,195,260,350,382,445,448,460,484,530,635,658].map((id,i)=>({uid:id,id,rank:i%5,level:70+i,shiny:true}));
 localStorage.setItem(k,JSON.stringify(s));
 document.body.insertAdjacentHTML('afterbegin','<style>body{margin:0;padding-top:410px;min-height:2200px}div[id^=screen-]:not(.active){display:none}</style><nav id="tabs"><button data-screen="team">队伍</button></nav>');
 const team=document.querySelector('#screen-team');
 window.nativeClicks=0;
 window.rebuild=()=>{team.innerHTML='<div id="team-slots">'+s.team.map(uid=>'<button class="slot" data-uid="'+uid+'">成员</button>').join('')+'</div>'};
 rebuild();
 document.addEventListener('click',e=>{if(e.target.closest('.slot'))nativeClicks++});
 document.querySelector('#tabs').onclick=()=>{
   document.querySelector('[id^=screen-].active').classList.remove('active');
   team.classList.add('active');
 };
 const Raw=window.Worker;
 window.hold216=true;
 window.Worker=class extends Raw{
   constructor(...args){
     super(...args);
     this.addEventListener('message',e=>{
       const d=e.data;
       if(d.t!=='done'||!d.tag?.startsWith('lv|'))return;
       window.lvReply=d.res;
       if(window.hold216){
         e.stopImmediatePropagation();
         const reply=this.onmessage;
         window.held216=()=>reply({data:d});
       }
     });
   }
 };
}).catch(e=>{console.error(e);process.exitCode=1});
