'use strict';
const assert=require('node:assert/strict');
require('./native-fixture216.cjs')(async(page,errors)=>{
 const night=page.locator('[data-pcp=night216]');
 await night.locator('summary').click();
 await night.locator('[data-night-action=start]').click({timeout:12000});
 await page.waitForFunction(()=>JSON.parse(sessionStorage.getItem('pcp-pilot-07'))?.on);
 const open=page.locator('[data-ug-slot]');
 await open.click();
 await page.waitForFunction(()=>window.jobs216.length);
 assert.deepEqual(await page.evaluate(()=>window.jobs216),[[1,2,3,4,5,6]]);
 await page.waitForFunction(()=>window.fill216.length===3,null,{timeout:17000});
 assert.deepEqual((await page.evaluate(()=>window.fill216)).sort((a,b)=>a-b),[7,8,9]);
 assert.equal(await page.locator('iframe').count(),0);
 assert.deepEqual(errors,[]);
 console.log('Native picker worker and three independent member receipts exclude all six active fighters');
},()=>{
 const s=JSON.parse(localStorage.getItem('gachamon-save-v1'));
 const day=JSON.parse(localStorage.getItem('pokecatch.dayfile')).day;
 s.mons=[182,308,149,644,65,103,64602,383,384].map((id,j)=>({uid:j+1,id,level:100,rank:4}));
 s.team=[1,2,3,4,5,6];
 s.under={day,extra:1,sent:1,used:{},slots:[],next:['flooded','flooded'],best:150};
 s.eventTeams={};
 localStorage.setItem('gachamon-save-v1',JSON.stringify(s));
 document.body.insertAdjacentHTML('beforeend','<style>#evt-pick:not(.open){display:none} #evt-pick{margin-top:12px} .slot,.pc-cell{display:inline-block;width:38px;height:32px;border:1px solid} .slot{width:80px}</style>'+
 '<div id="ug-root"><div class="ug-bay idle" data-bay="1"><button data-ug-slot="1.0">队伍2</button><select data-ug-from="1"><option>150</option></select></div></div>'+
 '<div id="evt-pick"><div class="evt-pick"><div id="evt-pick-head"><h2>队伍2 · 地下通道</h2><span class="ug-theme">水淹</span></div><div id="evt-team"><div class="slot"></div><div class="slot"></div><div class="slot"></div></div><input id="evt-search"><div id="evt-pc"></div></div></div>');
 document.querySelector('#evt-pc').innerHTML=s.mons.map(m=>'<div class="pc-cell" data-uid="'+m.uid+'">'+m.uid+'</div>').join('');
 document.querySelector('[data-ug-slot]').onclick=()=>document.querySelector('#evt-pick').classList.add('open');
 window.jobs216=[];window.fill216=[];
 window.Worker=class extends Worker{
   postMessage(d,...args){
     if(d?.jobs?.[0]?.job?.k==='ugPicker')window.jobs216.push(d.snap.nightTeam216);
     return super.postMessage(d,...args);
   }
 };
 let from=null;
 document.addEventListener('pointerdown',e=>{from=e.target.closest('.pc-cell')?.dataset.uid});
 document.addEventListener('pointerup',e=>{
   if(!from)return;
   const slot=document.elementFromPoint(e.clientX,e.clientY)?.closest('.slot');
   if(slot){
     slot.dataset.uid=from;window.fill216.push(+from);
     s.eventTeams['under:1']=[...document.querySelectorAll('#evt-team .slot')].map(n=>n.dataset.uid).filter(Boolean).map(Number);
     localStorage.setItem('gachamon-save-v1',JSON.stringify(s));
   }
   from=null;
 });
});
