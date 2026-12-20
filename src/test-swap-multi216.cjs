'use strict';
const assert=require('node:assert/strict');
require('./native-fixture216.cjs')(async(page,errors)=>{
 const panel=page.locator('#screen-team.active [data-pcp=night216]');
 const btn=k=>panel.locator('[data-swap216='+k+']');
 const note=panel.locator('.swap216 small');
 const hits=()=>page.evaluate(()=>drops.slice());
 const save=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('gachamon-save-v1')));
 const wait=async pattern=>{
   try{await note.filter({hasText:pattern}).waitFor()}
   catch(e){console.error(await note.innerText(),await hits());throw e}
 };
 const open=async mode=>{
   await page.evaluate(m=>{window.mode=m;window.drops=[]},mode);
   await btn('review').click();
   await wait(/第 2 位.*第 3 位/);
   await btn('apply').click();
 };
 await page.waitForFunction(()=>window.__pcpFastSave?.(['stats'])?.stats);
 await panel.locator('summary').click();
 const before=await save();
 // A manual interruption before pointerup must cancel the synthetic drag.
 await page.clock.pauseAt(new Date('2026-12-20T04:02:00+08:00'));
 await open('takeover');
 await page.clock.runFor(35);
 assert.equal(await page.evaluate(()=>window.entered),true);
 await btn('cancel').click();
 await wait(/已取消/);
 await page.clock.runFor(600);
 await page.clock.resume();
 assert.equal(await page.evaluate(()=>window.cancelled),true);
 assert.deepEqual(await hits(),[]);assert.deepEqual(await save(),before);
 // Simulated host substitutes a different legal passenger at the first drop.
 // That is an external change and must not be overwritten by the next step.
 await open('other');await wait(/变化|不一致/);
 assert.equal((await hits()).length,1);assert.equal((await save()).team[1],80);
 const reset=async()=>{
   await page.evaluate(()=>window.resetTeam());
   await page.waitForFunction(()=>window.__pcpFastSave?.(['team'])?.team?.[1]===4);
 };
 await reset();
 // The next candidate reaches the feeding line while the first drag settles.
 await open('level');await wait(/成员状态已变化/);
 assert.equal((await hits()).length,1);
 assert.equal((await save()).team[2],7);
 await reset();
 await page.setViewportSize({width:280,height:660});
 await open('late');
 await wait(/已核对 6 位/);
 const sends=await hits();
 assert.deepEqual(sends.map(x=>x.index),[1,2]);
 assert.notEqual(sends[0].id,sends[1].id);
 assert(sends[1].at>=sends[0].at+320,'wait for the first persisted receipt');
 const after=await save();
 assert.deepEqual(after.team,[1,sends[0].id,sends[1].id,12,15,25]);
 assert.deepEqual(new Set(sends.map(x=>x.id)),new Set([150,149]));
 await reset();
 // Paris day changes after drop 1. The previous plan cannot send drop 2.
 await open('midnight');await wait(/状态已变化/);
 assert.equal((await hits()).length,1);
 assert.equal((await save()).team[2],7);
 assert.equal(await page.locator('iframe').count(),0);
 assert.deepEqual(errors,[]);
 console.log('PASS manual cancel, unrelated team change, changed level, rollover, delayed native two-seat acknowledgement and one drop per seat');
},async()=>{
 const key='gachamon-save-v1',s=JSON.parse(localStorage.getItem(key));
 for(const m of s.mons){m.level=[4,7].includes(m.id)?96:20;m.rank=2}
 for(const id of [150,149,80])s.mons.push({uid:id,id,level:20,rank:id===80?0:5});
 const q={v:1,updatedAt:1,edit31:1,items:[],wishes:[],prefs:[{owner:JSON.stringify({since:123,id:45}),off:true,skip:[]}]};
 localStorage.setItem('pcp-wild-lock-queue',JSON.stringify(q));await browser.storage.local.set({pcpWildLockQueue:q});
 localStorage.setItem(key,JSON.stringify(s));
 const root=document.querySelector('#screen-team');
 document.querySelector('#screen-adventure').className='';root.className='active';
 root.innerHTML='<style>#team-slots{display:flex}.slot{width:15%;height:40px}.pc-cell{height:40px;width:60px}</style><div id="team-slots"></div><input id="pc-search"><div id="pc-grid"></div>';
 const slots=root.querySelector('#team-slots'),grid=root.querySelector('#pc-grid');
 const draw=()=>{
   slots.innerHTML=s.team.map(uid=>'<div class="slot" data-uid="'+uid+'">'+uid+'</div>').join('');
   grid.innerHTML=s.mons.filter(m=>!s.team.includes(m.uid)).map(m=>'<div class="pc-cell" data-uid="'+m.uid+'">'+m.uid+'</div>').join('');
 };
 const commit=()=>{localStorage.setItem(key,JSON.stringify(s));window.dispatchEvent(new Event('storage'))};
 window.resetTeam=()=>{s.mons.find(m=>m.id===149).level=20;s.team=[1,4,7,12,15,25];draw();commit()};
 draw();let drag;
 window.cancelled=false;window.entered=false;
 grid.addEventListener('pointerdown',e=>{
   if(!e.target.matches('.pc-cell'))return;
   drag=Number(e.target.dataset.uid);window.entered=true;
 });
 document.addEventListener('pointercancel',()=>{window.cancelled=true;drag=null});
 document.addEventListener('pointerup',e=>{
   if(!drag||e.isTrusted)return;
   const i=Array.from(slots.children).findIndex(n=>{const b=n.getBoundingClientRect();return b.left<e.clientX&&e.clientX<b.right});
   drops.push({id:drag,index:i,at:performance.now()});
   s.team[i]=mode==='other'?80:drag;drag=null;draw();
   if(mode==='level')s.mons.find(m=>m.id===149).level=77;
   if(mode==='midnight'){
     const now=Date.now;
     Date.now=()=>now()+86400000;
   }
   if(mode==='late')setTimeout(commit,320);else commit();
 });
},'2026-12-20T04:00:00+08:00').catch(e=>{console.error(e);process.exitCode=1});
