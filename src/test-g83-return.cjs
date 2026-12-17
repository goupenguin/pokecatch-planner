'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const src=fs.readFileSync(__dirname+'/game.js','utf8');
const part=(a,b)=>src.slice(src.indexOf(a),src.indexOf(b,src.indexOf(a)+a.length));
const code=part('function wildDomGuard207','// Shared by foreground actions')+part('let pending105=','mapActions={idleTick:');
function build(chapter=44,unlocked=101){
 const s={owner:'trainer',story:{chapter,unlocked}},moves=[],events={};let plans=0,receipts=0;
 const t={saveSnapshot:s,saveObject:{adv:{}},Date:{now:()=>t.now},now:100000,PCP:{ugOwner:s=>s.owner,ugDate:()=>1,wildPhaseAt:()=>'day'},
  window:{},navigator:{onLine:true},document:{hidden:false,querySelector:q=>q==='#screen-adventure.active'},
  onWin:(k,fn)=>events[k]=fn,dead:()=>false,paused:false,pureAFK:false,wildFresh:()=>true,conflict103:()=>false,tabOwner:{tick:()=>true},
  hunt:null,huntBusy:false,wildNav:false,wildLock:null,pilotBusy7:false,travelling:false,AUTO:{},
  pilot7:{on:true,owner:'trainer'},pilotLive7:()=>true,pilotSave7:()=>{},idleReceipt164:()=>{receipts++},
  PCFarm150:{home164:()=>{plans++;return {ci:101,until:t.now+60000,day:1,h:12}}},
  travelToChapter:async(ci,valid)=>{assert(valid());moves.push(ci);s.story.chapter=ci;return true}};
 vm.runInNewContext(code,t);return {t,s,moves,events,plans:()=>plans,receipts:()=>receipts,step:async()=>{t.now+=5000;t.idleTick105();await new Promise(r=>setImmediate(r))}};
}
(async()=>{
 for(const reason of ['闪光已捕获','闪光已结算','本期已结束','刷石完成','天气或时段已结束']){
  const q=build();q.t.home105(reason,null,{giant83:true});assert(q.t.stoneBusy106());assert(q.t.pilot7.giantReturn83);
  await q.step();await q.step();assert.deepEqual(q.moves,[83]);assert.equal(q.plans()+q.receipts(),0);assert(!q.t.stoneBusy106());
 }
 const q=build();q.t.home105('刷石完成',null,{giant83:true});q.t.saveObject.adv.event={active:true};await q.step();assert.deepEqual(q.moves,[]);
 q.t.saveObject.adv.event=null;q.t.wildLock={};q.t.wildLockRec={status:'near'};await q.step();assert.deepEqual(q.moves,[]);q.t.wildLock=null;await q.step();assert.deepEqual(q.moves,[83]);
 const z=build(44,82);z.t.home105('刷石完成',null,{giant83:true});await z.step();assert.deepEqual(z.moves,[]);assert.equal(z.t.giantPlan83(z.s,999999).ci,44);
 const r=build();r.t.home105('接管','stone',{queued:true});r.t.home105('闪光已捕获',null,{giant83:true});r.t.window.__pcpResume105=()=>true;await r.step();assert.deepEqual(r.moves,[]);
 for(const result of ['expired','finished']){const f=build();f.t.home105('恢复','stone',{});f.t.window.__pcpResume105=()=>result;await f.step();assert.deepEqual(f.moves,[83]);assert.equal(f.plans()+f.receipts(),0)}
 const k=build();k.t.home105('闪光已结算',null,{giant83:true});k.s.owner='different';await k.step();assert.deepEqual(k.moves,[]);
 const a=build(83);a.t.home105('刷石完成',null,{giant83:true});await a.step();assert.deepEqual(a.moves,[]);assert.equal(a.plans()+a.receipts(),0);
 console.log('PASS G83 task exits/active pilot/dex + raid guards/locked/account/resume/zero ranking & receipt reads');
})().catch(e=>{console.error(e);process.exit(1)});
