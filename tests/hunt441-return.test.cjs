'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const code=fs.readFileSync('chrome/game.js','utf8');
function part(a,b){const i=code.indexOf(a),j=code.indexOf(b,i+1);assert(i>=0&&j>i);return code.slice(i,j)}
function setup(chapter=44){
 const s={seed:{since:1,id:7},story:{chapter,unlocked:101},rst:{ch:chapter,battleShiny:false}},events={},moves=[];
 let screen='adventure';
 const e={saveSnapshot:s,saveObject:{adv:{chapter}},window:{},navigator:{onLine:true},document:{hidden:false,
   querySelector:q=>q.split(',').some(x=>x.trim()==='#screen-'+screen+'.active')?{}:null},
  PCP:{ugOwner:s=>s?.seed?.id},Date:{now:()=>e.now},now:100000,
  onWin:(k,fn)=>(events[k]??=[]).push(fn),onGlobal588:(t,k,fn,o)=>t?.addEventListener?.(k,fn,o),swallow588:()=>{},qs588:q=>e.document.querySelector(q),el588:id=>e.document.getElementById?.(id)||null,conflict103:()=>false,dead:()=>false,wildFresh:()=>true,paused:false,pureAFK:false,tabOwner:{tick:()=>true},
  hunt:null,huntBusy:false,wildNav:false,wildLock:null,pilot7:null,pilotBusy7:false,travelling:false,AUTO:{},pilotLive7:()=>false,
  idleReceipt164:()=>assert.fail('unexpected unrelated map ranking'),travelToChapter:async(ci,ready)=>{assert(ready());moves.push(ci);go(ci);return true}};
 const go=ci=>{e.saveObject.adv.chapter=s.story.chapter=s.rst.ch=ci};
 const user=(event='pointerdown',isTrusted=true)=>{for(const f of events[event])f({isTrusted,target:{closest:()=>null}})};
 const step=async()=>{e.now+=5000;e.idleTick105();await new Promise(r=>setImmediate(r))};
 vm.runInNewContext(part('function wildDomGuard207','// Shared by foreground actions')+part('let pending105=','mapActions={idleTick:'),e);
 const depart=(to=55,reset=false)=>{const t=e.captureStart441(s,to,reset);go(to);return t};
 const finish=t=>e.captureReturn441('本时段已结束',t);
 return {e,s,moves,depart,finish,go,step,user,screen:next=>{screen=next}};
}
(async()=>{
 // Missed shiny trips go back to the cave only if the planner actually
 // travelled and the trainer is still on the same trip.
 for(const [start,to,unlocked,manual,want] of [[72,55,101,false,[83]],[83,55,101,false,[83]],
    [72,83,101,false,[]],[72,55,80,false,[72]],[72,55,101,true,[]],[55,55,101,false,[]]]){
   const t=setup(start);t.s.story.unlocked=unlocked;const trip=t.depart(to);
   if(manual)t.user();
   t.e.captureReturn441('闪光未能入包',trip,true);await t.step();await t.step();
   assert.deepEqual(t.moves,want,'failed shiny trip '+[start,to,unlocked,manual]);
 }
 for(const [start,want] of [[72,72],[83,83],[55,83],[0,0]]){
  const t=setup(start);const trip=t.depart(55,true);t.finish(trip);assert(t.e.stoneBusy106());
  await t.step();await t.step();assert.deepEqual(t.moves,[want]);assert(!t.e.stoneBusy106());
 }
 for(const why of ['owner','manual','keyboard','screen','changed','locked','shiny','activity','pending','resume','mistimed']){
   const t=setup(83),trip=t.depart(55,true);
   if(why==='mistimed')t.user();
   if(why==='resume')t.e.home105('已有刷石任务','keep',{queued:true});
   t.finish(trip);
   if(why==='owner')t.s.seed.id=8;
   if(why==='manual')t.user();
   if(why==='keyboard')t.user('keydown');
   if(why==='screen')t.screen('casino');
   if(why==='changed')t.go(17);
   if(why==='locked')t.s.story.unlocked=60;
   if(why==='shiny')t.s.rst.battleShiny=true;
   if(why==='activity')t.s.story.activity='tower';
   if(why==='pending')t.e.saveObject.adv.pending={};
   await t.step();assert.deepEqual(t.moves,[],why);
   if(why==='screen'||why==='manual'||why==='changed'){
     t.screen('adventure');t.go(55);await t.step();assert.deepEqual(t.moves,[],'stale return '+why);
   }
   if(why==='shiny'){t.s.rst.battleShiny=false;await t.step();assert.deepEqual(t.moves,[83])}
 }
 const n=setup(55);n.finish(n.depart());await n.step();assert.deepEqual(n.moves,[],'same chapter should not restart');
 const chain=setup(72);
 for(const dest of [9,0,55,55]){
   const leg=chain.depart(dest);assert.equal(leg.from,72);
   chain.e.leg=leg;vm.runInNewContext('captureTrip441=leg',chain.e);
 }
 chain.e.captureReturn441('已结算');await chain.step();assert.deepEqual(chain.moves,[72]);
 chain.e.captureReturn441('重复回执');await chain.step();assert.deepEqual(chain.moves,[72]);
 const m=setup(26);m.screen('casino');assert(!m.e.captureStart441(m.s,55));
 const k=setup();const trip=k.depart();k.user('click',false);k.finish(trip);await k.step();assert.deepEqual(k.moves,[44]);
 const fast=setup(72);delete fast.s.story.chapter;fast.s.lockOnly=true;
 const ticket=fast.e.captureStart441(fast.s,55);assert.equal(ticket.from,72);
 fast.s.rst.ch=55;fast.finish(ticket);await fast.step();assert.deepEqual(fast.moves,[]);
 fast.s.lockOnly=false;fast.go(55);await fast.step();assert.deepEqual(fast.moves,[72]);
 for(const mode of ['auto','manual','interrupt','battle','casino','changed','sheet','sheet-interrupt']){
   const t=setup(72),{e,s,go}=t;
   const job={id:47903,owner:JSON.stringify(s.seed),created:1};
   const rule={id:47903,chapter:55,hint:'夜间暴风雪',place:'217号道路'};
   let current={act:'go'},sent=0,release=0;
   Object.assign(e,{hunt:job,huntCache:{},huntAfter:0,saveSequence:1,saveApplied:1,wildData:{ch:[{i:55,reg:'sinnoh'}]},
     huntSay(){},huntStop(msg,keep){assert(keep);e.hunt=null},deferAuto(){if(mode!=='auto')return false;e.hunt=null;return true},
     wildLockQueue:{wishes:[{...job,auto:mode==='auto'}]},control20:{valid:()=>true},autoTake:()=>({}),autoFree:()=>{release++},
     saveRaw:'same',rawSave:()=>e.saveRaw,readRawWildLive:()=>s.rst,rawSleep:async()=>{},offerSave(){},
     wlClickMapChapter:async(ci,region,kind,valid)=>{
       assert(valid());assert.equal(ci,55);assert.equal(kind,'switch');
       if(mode==='interrupt')t.user();
       if(mode==='sheet-interrupt'){
         const query=e.document.querySelector;
         e.document.querySelector=q=>q.includes('#tabs .nav-grp.sheet')?{}:query(q);
       }
       if(mode==='battle')s.rst.battleShiny=true;
       if(mode==='casino')t.screen('casino');
       if(mode==='changed')s.seed.id=22;
       if(!valid('final'))return {ok:false,aborted:true};
       go(ci);sent++;return {ok:true};
     }});
   e.saveObject.adv.nodes=[];e.PCP.firstEventPlan=()=>current;e.PCP.eventArrival=()=>current;
   vm.runInNewContext(part('async function huntUnlock(','const autoSleep='),e);
   if(mode==='sheet'){
     const query=e.document.querySelector;
     e.document.querySelector=q=>q.includes('#tabs .nav-grp.sheet')?{}:query(q);
     for(let i=0;i<8;i++)await e.huntUnlock(job,s,rule,e.now+i*1000);
     assert.deepEqual([sent,release,t.moves.length,e.wildLockQueue.wishes.length],[0,0,0,1],'native menu owns navigation');
     e.document.querySelector=query;
   }
   await e.huntUnlock(job,s,rule,e.now);
   assert.equal(release,1);assert.equal(sent,Number(['auto','manual','sheet'].includes(mode)),mode);
   current={act:'wait',why:'等夜间暴风雪 · 217号道路'};
   await e.huntUnlock(job,s,rule,e.now+3000);await t.step();
   assert.deepEqual(t.moves,sent?[72]:[],mode);assert.equal(e.wildLockQueue.wishes.length,1);
 }
 console.log('PASS manual and automatic unlock expiry, queue retained, lock-only snapshots and interrupted map clicks');
 console.log('PASS capture return to departure chapter, Frost fallback, manual, casino, battle, pending, unlocked and owner guards');
})().catch(e=>{console.error(e);process.exitCode=1});
