// Exercise the shipped shift/raid guards with a synthetic clock and no live game.
'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
global.self=global;
require('../chrome/core.js');
const source=fs.readFileSync(require.resolve('../chrome/game.js'),'utf8');
function take(a,b){
 const start=source.indexOf(a),end=source.indexOf(b,start+1);
 assert(start>=0&&end>start,a);
 return source.slice(start,end);
}
function fixture(){
 const start=Date.UTC(2026,11,30,14),now={t:start};
 const p={owner:'A',on:true,saved216:['xp'],objective:'auto',end:start+28800000,earn162:{switchSec:45},revision216:1};
 const s={owner:'A',seed:{},wildN:10,wildPace:{n:10,at:start,count:12,ms:1000,owner:'A'},story:{chapter:2}};
 const key={k:'stone',ci:4,zone:9000123,reg:'region',name:'raid',until:p.end};
 const h={Date:{now:()=>now.t},pilot7:p,saveSnapshot:s,PCP:{wildEta:PCP.wildEta,ugOwner:x=>x.owner,
   ugDate:t=>PCP.ugDate(t??now.t),stoneCheck:()=>({}),wildShinyEnemy:()=>false},
   wildLock:{uid:'test',at:310},wildLockRec:{status:'free',wait:300},hunt:null,
   slotsFree182:()=>true,__pcpWildHandoff:()=>({yield:false,gap:220}),
   readQueue87:()=>[key],raidTarget87:()=>key,loadDataOnce:async()=>({}),
   parsedSave:()=>({adv:{}}),AUTO:{},control20:{valid:()=>true},stoneBusy106:()=>false,
   pilotLive7:()=>p.on&&now.t<p.end,pilotReady7:()=>true,travelling:false,
   autoTake:()=>1,autoFree(){},pilotNote7:m=>h.notes.push(m),pilotSave7:()=>true,notes:[],
   hold216:(x,why)=>{x.on=false;x.interrupted=true;h.notes.push(why)},
   recommend88:async()=>[1,2,3,4,5,6],wlClickMapChapter:async(_ci,_r,_k,guard)=>{
     if(!guard('final'))return {ok:false,aborted:true};
     assert(p.pendingRaid631);h.clicks++;return {ok:true};
   },
   clicks:0,wlWaitDom:async()=>false,offerSave(){},document:{querySelector:()=>null}};
 h.window=h;h.opening454=null;h.onWin=(_event,fn)=>h.interrupt=fn;h.interruptClock216=()=>{};
 vm.runInNewContext(take("onWin('pcp-interrupt200',()=>{\n  opening454?.cancel();",'// A manual casino visit')+
   take('async function dispatch83(', 'function stoneGap301('),h);
 vm.runInNewContext(take('function gap83(', 'function routes87(')+
   take('function handoffBudget216(', 'function hold216(')+
   take('async function queuedRaid87(', '// A foreground slot batch'),h);
 return {h,p,s,now,key,run:()=>h.queuedRaid87(p,s,now.t)};
}
(async()=>{
 for(const [reason,change] of [
   ['switch allowance',h=>h.wildLockRec.wait=153],
   ['exact boundary',h=>h.wildLockRec.wait=165],
   ['fresh guide earlier',h=>h.__pcpWildHandoff=()=>({yield:false,gap:149})],
   ['handoff',h=>h.__pcpWildHandoff=()=>({yield:true,gap:0})],
   ['account',h=>h.saveSnapshot.wildPace.owner='B'],
   ['counter',h=>h.saveSnapshot.wildN++],
   ['seen',h=>h.wildLock.seenBattleAt=1],
   ['stale rate',h=>h.saveSnapshot.wildPace.at-=90001]]){
   const {h,p}=fixture();
   assert.equal(h.gap83(p),true);change(h);
   assert.equal(h.gap83(p),false,reason);
 }
 const old=fixture();old.p.saved216=null;old.h.wildLockRec.wait=150;
 assert(old.h.gap83(old.p));old.h.wildLockRec.wait=120;assert(!old.h.gap83(old.p));
 console.log('PASS current rate, countdown, switch cost, active encounter, legacy threshold');
 for(const scenario of ['goal','deadline','day','revoked','expired-zone']){
   const {h,p,now,key,run}=fixture();h.wildLock=null;
   if(scenario==='day'){
     now.t=Date.UTC(2026,11,30,22,59,55);
     key.until=p.end=now.t+3600000;
   }
   h.recommend88=async()=>{
     if(scenario==='goal')h.pilot7={...p};
     if(scenario==='deadline')now.t=p.end-1000;
     if(scenario==='day')now.t+=10000;
     if(scenario==='revoked')p.revision216++;
     if(scenario==='expired-zone')now.t=key.until;
     return [1,2,3,4,5,6];
   };
   await run();assert.equal(h.clicks,0,scenario);
 }
 for(const scenario of ['lost','late-success']){
   const {h,p,now,key,run}=fixture();h.wildLock=null;
   now.t=Date.UTC(2026,11,30,22,59,58);
   key.until=p.end=now.t+3600000;
   h.wlWaitDom=async()=>{now.t+=3500;return scenario==='late-success'};
   await run();
   assert.equal(h.clicks,1);assert.equal(p.on,false,scenario);assert(!p.resume);
   // A continuous raid can span Paris midnight. A stale receipt may not
   // resume it, and resuming the shift cannot charge that same span twice.
   p.skipRaid631=p.pendingRaid631;delete p.pendingRaid631;
   p.on=true;now.t+=60000;
   await run();assert.equal(h.clicks,1,'same raid window after midnight');
   now.t=key.until+1000;key.until=p.end=now.t+3600000;
   await run();assert.equal(h.clicks,2,'another window');
 }
 const cancel=fixture();cancel.h.wildLock=null;
 cancel.h.wlClickMapChapter=async()=>({ok:false,aborted:true});
 await cancel.run();assert(!cancel.p.preflight631&&cancel.p.on);
 const lost=fixture();lost.h.wildLock=null;
 await lost.run();assert.equal(lost.h.clicks,1);assert.equal(lost.p.on,false);
 assert.match(lost.h.notes.at(-1),/未确认/);
 lost.now.t+=120000;await lost.run();assert.equal(lost.h.clicks,1);
 const retry=fixture();retry.h.wildLock=null;
 let errors=0;retry.h.recommend88=async()=>{errors++;throw Error('team unavailable')};
 for(let i=0;i<4;i++){await retry.run();retry.now.t+=90000}
 assert.equal(errors,3);assert.equal(retry.p.on,false);assert.equal(retry.h.clicks,0);
 const interrupted=fixture();interrupted.h.wildLock=null;
 interrupted.h.wlWaitDom=async()=>{interrupted.h.interrupt();return true};
 await interrupted.run();assert(!interrupted.p.on&&!interrupted.p.resume);
 assert.match(interrupted.h.notes.at(-1),/中断/);
 interrupted.p.skipRaid631=interrupted.p.pendingRaid631;
 delete interrupted.p.pendingRaid631;
 interrupted.p.on=true;interrupted.now.t+=60000;
 await interrupted.run();assert.equal(interrupted.h.clicks,1);
 const full=fixture();full.h.wildLock=null;full.h.pilotSave7=()=>false;
 await full.run();assert(!full.p.on&&!full.h.clicks);
 const pending=fixture();pending.h.wildLock=null;
 pending.h.recommend88=async()=>{pending.h.interrupt();return [1,2,3,4,5,6]};
 await pending.run();assert(!pending.h.clicks);assert.notEqual(pending.h.pilot7,pending.p);
 const dispatch=fixture();dispatch.h.wildLock=null;
 dispatch.p.goal216='xp';dispatch.h.owner8=null;
 dispatch.h.PCP.schedule83=()=>({tasks:['xp','mega','dex']});
 dispatch.h.PCP.nightRoute216=()=>({ci:2,until:dispatch.p.end,task:'xp'});
 const deps=[];dispatch.h.loadDataOnce=async k=>deps.push(k);
 Object.defineProperty(dispatch.h,'__pcpWX',{get(){deps.push('wx');return {}}});
 dispatch.h.move83=(_,plan)=>plan.task;
 assert.equal(await dispatch.h.dispatch83(dispatch.p,dispatch.now.t),'xp');
 assert.deepEqual(deps,[]);
 dispatch.p.goal216=null;
 await dispatch.h.dispatch83(dispatch.p,dispatch.now.t);
 assert.deepEqual(deps,['live','wx','capture','species']);
 const arrived=fixture();arrived.h.wildLock=null;arrived.h.wlWaitDom=async()=>true;
 await arrived.run();assert.equal(arrived.h.clicks,1);assert(arrived.p.on&&arrived.p.resume&&!arrived.p.pendingRaid631);
 console.log('PASS raid stale intent/day, final margin, no blind repeat, bounded preflight, acknowledged arrival');
})().catch(e=>{console.error(e);process.exitCode=1});
