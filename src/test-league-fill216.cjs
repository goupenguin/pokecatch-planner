'use strict';
const assert=require('node:assert/strict');
require('./native-fixture216.cjs')(async(page,errors)=>{
 await page.waitForFunction(()=>window.__pcpFastSave?.(['stats'])?.stats);
 const panel=page.locator('#screen-map [data-pcp=review216]');
 const go=panel.getByText('试算',{exact:true}),fill=panel.getByText('放入联盟队');
 const status=panel.locator('[aria-live]'),pk=page.locator('#evt-pick.open');
 const notice=pk.locator('[data-pcp=league216]');
 const mode=panel.getByLabel('比较条件');
 const simulate=async()=>{
   await go.click();
   await panel.locator('li').first().waitFor({timeout:26000});
   assert.equal(await panel.locator('li').count(),6);
   assert(await panel.evaluate(n=>n.scrollWidth<=n.clientWidth+1));
 };
 const writes=()=>page.evaluate(()=>writes216.slice());
 const close=async()=>{
   await pk.getByText('关闭').click();
   await notice.waitFor({state:'detached'});
   await page.evaluate(()=>{
     writes216.length=0;
     const save=JSON.parse(localStorage.getItem(key216));
     save.eliteLeague={};save.eventTeams={};localStorage.setItem(key216,JSON.stringify(save));
     dispatchEvent(new Event('storage'));
   });
   await page.waitForFunction(()=>!window.__pcpFastSave?.(['eventTeams'])?.eventTeams?.['league:johto']?.length);
 };
 await page.setViewportSize({width:280,height:740});
 await page.locator('#screen-map [data-review216=league]').click();
 await mode.selectOption('2');await simulate();
 assert(!await fill.isVisible(),'a later tier is preview only');
 await mode.selectOption('1');await simulate();
 await fill.evaluate(b=>b.click());assert.equal(await page.evaluate(()=>edits216),0);
 await page.locator('[data-league]').evaluate(b=>b.dataset.tier='2');
 await fill.click();
 assert.match(await status.textContent(),/下一档/);assert.equal(await page.evaluate(()=>edits216),0);
 await page.locator('[data-league]').evaluate(b=>b.dataset.tier='1');
 await simulate();await fill.click();
 await page.waitForFunction(()=>writes216.length>=1).catch(async err=>{console.error(await status.innerText(),await page.evaluate(()=>[edits216,document.querySelector("#evt-pick").innerText]),errors);throw err});
 await notice.getByText('停止换队').click();
 await notice.getByText(/已停止/).waitFor();
 const n=(await writes()).length;assert(n>0&&n<6);
 await page.waitForTimeout(400);assert.equal((await writes()).length,n);
 await close();
 await page.setViewportSize({width:760,height:360});
 await simulate();
 await page.evaluate(()=>window.interrupt216='stage');
 await fill.click();
 await notice.getByText(/中断/).waitFor();
 assert.equal((await writes()).length,1);
 await close();
 for(const fault of ['drop','save']){
   await simulate();
   await page.evaluate(mode=>window.interrupt216=mode,fault);
   await fill.click();
   await notice.getByText(/未同步/).waitFor();
   assert.equal((await writes()).length,1,'uncertain drop must never repeat');
   await close();
 }
 await simulate();
 await fill.scrollIntoViewIfNeeded();
 const y=await page.evaluate(()=>scrollY);assert(y>0);
 await fill.click();await notice.waitFor();
 try{await notice.getByText(/已核对联盟六人/).waitFor({timeout:12000})}
 catch(e){console.error(await notice.innerText(),await writes(),errors);throw e}
 const expected=await page.evaluate(()=>window.leagueAnswer216);
 assert.equal(expected.length,6);
 assert.deepEqual(await writes(),expected);
 assert.deepEqual(await pk.locator('#evt-team>.slot').evaluateAll(nodes=>nodes.map(n=>+n.dataset.uid)),expected);
 assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem(key216)).eventTeams['league:johto']),expected);
 assert.equal(await page.evaluate(()=>scrollY),y);
 assert.equal(await page.evaluate(()=>edits216),5);
 assert.equal(await page.evaluate(()=>started216),0);
 assert.equal(await page.locator('iframe').count(),0);
 assert.deepEqual(errors,[]);
 console.log('PASS league preview, wrong tier, stop, live phase change, six exact worker slots, unchanged scroll, no battle');
},()=>{
 window.key216='gachamon-save-v1';
 const save=JSON.parse(localStorage.getItem(key216));
 save.mons=save.mons.map((m,i)=>({...m,id:[64602,6,9,3,25,12][i],shiny:true,level:100,rank:5,ban:i?[]:['test']}));
 save.eliteLeague={};save.eventTeams={};localStorage.setItem(key216,JSON.stringify(save));
 window.edits216=window.started216=0;window.writes216=[];
 document.querySelector('#screen-adventure').classList.remove('active');
 document.body.insertAdjacentHTML('afterbegin','<style>body{margin:0;min-height:2400px;padding-top:520px}#evt-pick:not(.open){display:none}#evt-pick{position:fixed;inset:0;background:white;z-index:2147483646;overflow:auto}#evt-team{display:flex}.slot,.pc-cell{display:inline-block;width:38px;height:32px;border:1px solid}</style>'+
   '<div id="screen-map" class="active"><div class="rg open active" data-rg="johto"></div><button data-league="johto" data-tier="1">挑战</button><button data-lg-team="johto">编队</button></div><div id="evt-pick"></div>');
 document.querySelector('[data-league]').onclick=()=>started216++;
 const pk=document.querySelector('#evt-pick');
 document.querySelector('[data-lg-team]').onclick=()=>{
   edits216++;
   pk.innerHTML='<div id="evt-pick-head">城都联盟</div><div id="evt-team">'+'<div class="slot"></div>'.repeat(6)+'</div><input id="evt-search"><div id="evt-pc">'+save.mons.map(m=>'<div class="pc-cell" data-uid="'+m.uid+'">'+m.uid+'</div>').join('')+'</div><button data-evt-close>关闭</button>';
   pk.querySelector('button').onclick=()=>pk.classList.remove('open');
   pk.classList.add('open');
 };
 const Worker0=Worker;
 window.Worker=class extends Worker0{
   postMessage(m,...args){
     if(m?.t==='league89')this.addEventListener('message',e=>{if(e.data?.result)window.leagueAnswer216=e.data.result.team.map(Number)});
     super.postMessage(m,...args);
   }
 };
 let from;
 document.addEventListener('pointerdown',e=>{from=e.target.closest('.pc-cell')?.dataset.uid});
 document.addEventListener('pointerup',e=>{
   if(!from)return;
   const slot=document.elementFromPoint(e.clientX,e.clientY)?.closest('.slot');
   if(slot){
     writes216.push(+from);
     if(window.interrupt216!=='drop')slot.dataset.uid=from;
     if(['drop','save'].includes(window.interrupt216)){window.interrupt216=from=null;return}
     const current=JSON.parse(localStorage.getItem(key216));
     current.eventTeams['league:johto']=[...pk.querySelectorAll('.slot')].map(n=>+n.dataset.uid).filter(Boolean);
     if(window.interrupt216==='stage'){window.interrupt216=null;current.eliteLeague={johto:{t:1}}}
     localStorage.setItem(key216,JSON.stringify(current));dispatchEvent(new Event('storage'));
   }
   from=null;
 });
}).catch(e=>{console.error(e);process.exitCode=1});
