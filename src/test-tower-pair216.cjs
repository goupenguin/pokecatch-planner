'use strict';
const assert=require('node:assert/strict');
global.self=global;
require('./core');require('./tower');
const time=Date.parse('2026-12-16T14:13Z');
const {Game:g,Tower:t,Adventure:a}=createTowerEngine(Math,class extends Date{static now(){return time}});
const s=g.freshState();
s.trainer={id:222,since:101};s.autoSwitch=false;s.lastTick=time;
s.mons=Array.from({length:64},(_,i)=>({id:i+1,uid:i+1,level:100,rank:5,shiny:true}));
s.team=[1,2,3,4,5,6];
g.sandbox(s,()=>{
 a.ensure();t.newRun();t.run().floor=195;
 for(const m of t.run().mons.slice(0,60))m.hp=0;
 a.startTower(true);a.tick();
});
const paused=structuredClone(s);
g.sandbox(paused,()=>a.leaveTower(true));
paused.adv.event={raid:true};
paused.adv.battle={turn:987,enemies:[{id:382,shiny:true,hp:100}],allies:['raid-ally']};
require('./native-fixture216.cjs')(async(page,errors)=>{
 const panel=page.locator('#screen-raid.active #tower-root .tw-body [data-pcp=tower-advice] [data-tower-pair216]');
 const btn=panel.locator('button'),msg=panel.locator('[role=status]');
 const raw=()=>page.evaluate(()=>localStorage.getItem('gachamon-save-v1'));
 let seq=100;
 const load=async state=>{
   state.stats={...state.stats,battles:++seq};
   await page.evaluate(v=>{
     localStorage.setItem('gachamon-save-v1',JSON.stringify(v));
     window.dispatchEvent(new StorageEvent('storage',{key:'gachamon-save-v1'}));
   },state);
   await page.waitForFunction(n=>window.__pcpFastSave?.(['stats'])?.stats?.battles===n,seq);
 };
 await page.setViewportSize({width:280,height:710});
 await panel.waitFor();
 const saved=await raw();
 await btn.evaluate(el=>el.click());assert.equal(await msg.innerText(),'');
 await btn.click();
 await msg.getByText(/50 层起开 · 中位/).waitFor({timeout:29000});
 assert.equal((await msg.innerText()).match(/\/11/g).length,3);
 assert.equal(await raw(),saved);
 await page.evaluate(()=>document.querySelector('.tw-card').replaceWith(document.querySelector('.tw-card').cloneNode(true)));
 assert.equal(await panel.count(),1);
 assert(await panel.evaluate(n=>n.scrollWidth<=n.clientWidth+1));
 await load(s);
 await btn.getByText(/战况续算/).waitFor();
 const active=await raw();
 await btn.click();
 await msg.getByText(/195 层战况续算/).waitFor({timeout:29000});
 const reference=PCT.compare184(PCP.slim(s),PCT.weekKey(time),PCT.checkpoint184(s));
 const text=await msg.innerText();
 assert(text.includes('存活 '+reference.alive+'/'+reference.roster));
 assert(text.includes('换人开 · 中位 '+reference.other.median+' 层'));
 assert(text.includes('换人关 · 中位 '+reference.current.median+' 层'));
 assert.equal((text.match(/\/11/g)||[]).length,2);
 assert(!text.includes('50 层起开'));assert.equal(await raw(),active);
 await page.setViewportSize({width:760,height:360});
 await load(paused);await msg.getByText(/战况续算/).waitFor({state:'hidden'});
 await btn.click();
 await msg.getByText(/195 层暂停记录重试/).waitFor({timeout:29000});
 assert(!(await msg.innerText()).includes('987'));
 // Hold an actual worker response across stop, a same-floor HP change and a new account.
 await page.evaluate(()=>{
   const Worker0=window.Worker;
   window.queued216=[];
   window.Worker=class extends Worker0{
     postMessage(m,...rest){
       if(m.compare184){
         const handler=this.onmessage;
         this.onmessage=e=>{
           if(e.data.t==='done')queued216.push(()=>handler(e));
           else handler(e);
         };
       }
       return super.postMessage(m,...rest);
     }
   };
 });
 for(const mode of ['stop','hp','owner']){
   await btn.click();
   await page.waitForFunction(()=>queued216.length===1,null,{timeout:29000});
   if(mode==='stop')await btn.click();
   else{
     if(mode==='hp')paused.tower.run.mons.at(-1).hp=1;
     else paused.trainer.id++;
     await load(paused);
   }
   await btn.getByText(/停止换人对比/).waitFor({state:'hidden'});
   await page.evaluate(()=>queued216.shift()());
   assert.equal(await msg.innerText(),'');
 }
 paused.tower.run.mons[0].src=null;
 await load(paused);

 await btn.click();
 await msg.getByText(/未同步或无效/).waitFor();
 await page.evaluate(()=>window.dispatchEvent(new Event('pcp-save-ready')));
 assert.match(await msg.innerText(),/未同步或无效/);
 paused.tower.run.floor=0;
 await load(paused);
 await btn.click();
 await msg.getByText(/未同步或无效/).waitFor();
 assert.equal(await page.evaluate(()=>queued216.length),0);
 assert.equal(await page.locator('iframe').count(),0);
 assert.deepEqual(errors,[]);
 console.log('Native tower fresh 3×11, active and suspended 195 2×11, stop, invalid checkpoint, stale HP and account OK');
},()=>{
 const f=JSON.parse(localStorage.getItem('gachamon-save-v1'));
 f.mons=Array.from({length:24},(_,i)=>({uid:i+1,id:i+1,rank:5,level:100,shiny:true}));
 f.team=[1,2,3,4,5,6];f.lastTick=Date.parse('2026-12-16T14:13Z');
 localStorage.setItem('gachamon-save-v1',JSON.stringify(f));
 document.getElementById('screen-adventure').classList.remove('active');
 document.getElementById('screen-raid').classList.add('active');
 document.getElementById('raid-root').innerHTML='<section id="tower-root"><div class="tw-body"><div class="tw-card">对战塔</div></div></section>';
});
