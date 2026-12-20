'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const game=fs.readFileSync(__dirname+'/game.js','utf8');
const block=(a,b)=>{const i=game.indexOf(a),j=game.indexOf(b,i);assert(i>=0&&j>i);return game.slice(i,j)};
const code=block('async function queuedRaid87(','// A foreground slot batch')+block('function teamBlock216(','async function pilotTick7(');
function environment(){
 let now=1e8,day='d1',queue=[{k:'a'}],stored={},calls=0,pressed=0;
 const team=[1,2,3,4,5,6];
 const s={seed:{id:8},team,mons:team.map(u=>({u,i:u,w:'box'}))};
 const state={trainer:s.seed,adv:{},stats:{battles:12,wins:2},eventTeams:{'zone:9000123':team}};
 const p={owner:'8',on:true,saved216:['mega','home'],tasks:['mega'],start:now,end:now+28800000};
 const c={pilot7:p,saveSnapshot:s,saveObject:state,PCP:{wildShinyEnemy:()=>false,ugDate:()=>day,ugOwner:s=>String(s.seed.id),stoneCheck:()=>({})},
   Date:{now:()=>now},window:{},document:{hidden:false,querySelector:()=>null},navigator:{onLine:true},
   parsedSave:()=>state,readQueue87:()=>queue,loadDataOnce:async()=>({}),pilotReady7:()=>p.on,pilotLive7:()=>p.on,
   pilotNote7:n=>p.note=n,pilotSend7(){},pilotSave7(){stored=JSON.parse(JSON.stringify(p))},pilotKey7:'pilot',
   sessionStorage:{getItem:()=>JSON.stringify(stored)},offerSave(){},tabOwner:{tick:()=>true},
   raidTarget87:q=>q[0]&&{k:q[0].k,ci:1,zone:9000123,reg:'kanto',name:'test',until:101000000},
   stoneBusy106:()=>false,AUTO:{},control20:{valid:()=>true},autoTake:()=>true,autoFree(){},
   hunt:null,wildLock:null,travelling:false,conflict103:()=>false,wildFresh:()=>true,paused:false,pureAFK:false,
   pilotUntil7:0,recommend88:async()=>{calls++;return team.map(String)},
   wlClickMapChapter:async(ci,reg,who,guard)=>{
     if(!guard('final')||guard.beforeRaid216&&!guard.beforeRaid216())return {ok:false,aborted:true};
     pressed++;
     if(c.beforeReceipt)c.beforeReceipt();
     return {ok:true};
   },wlWaitDom:async fn=>!!fn()};
 vm.runInNewContext(code,c);
 return {c,s,p,state,run:()=>c.queuedRaid87(p,s,now),advance:(n=31000)=>now+=n,nextDay:()=>day='d2',
   setQueue:q=>queue=q,counts:()=>[calls,pressed],stored:()=>stored};
}
(async()=>{
 for(const mode of ['disabled','deadline','missing','pension','candy','under','repeat']){
   const e=environment(),{s,p}=e;
   if(mode==='disabled')p.tasks=['home'];
   if(mode==='deadline')p.end=p.start+10000;
   if(mode==='missing')s.mons.pop();
   if(mode==='repeat')s.mons.push({...s.mons[0]});
   if(['pension','candy','under'].includes(mode))s.mons[0].w=mode;
   if(!['disabled','deadline'].includes(mode))assert(e.c.teamBlock216(s));
   await e.run();assert.deepEqual(e.counts(),[0,0],mode);
 }
 for(const mode of ['changed','owner','day','hour','paused','short','offline','queue']){
   const e=environment(),{c,p}=e,prior=c.recommend88;
   c.recommend88=async()=>{
     const t=await prior();
     if(mode==='changed')p.revision216=1;
     if(mode==='owner')e.s.seed.id=9;
     if(mode==='day')e.nextDay();
     if(mode==='hour')e.advance(3600001);
     if(mode==='paused')p.on=false;
     if(mode==='short')e.s.mons.pop();
     if(mode==='offline')c.navigator.onLine=false;
     if(mode==='queue')e.setQueue([{k:'a',want:'s'}]);
     return t;
   };
   await e.run();assert.deepEqual(e.counts(),[1,0],mode);
 }
 {
   const e=environment();await e.run();
   assert.deepEqual(e.counts(),[1,1]);assert(e.p.interrupted&&!e.p.on);
   assert.match(e.p.alert216,/未确认/);assert(e.stored().raidPending216);
   e.advance();await e.run();assert.deepEqual(e.counts(),[1,1]);
 }
 {
   const e=environment();e.c.sessionStorage.getItem=()=>null;
   await e.run();assert.deepEqual(e.counts(),[1,0]);assert(e.p.interrupted);
 }
 {
   const e=environment();e.c.recommend88=async()=>{throw Error('no team')};
   await e.run();assert(e.p.on);e.advance();await e.run();
   assert(!e.p.on&&e.p.interrupted);assert.match(e.p.alert216,/两次/);
 }
 for(const mode of ['loss','win','skipped','freeze','phase','owner','day','leave','team','noWins','wrongReceipt','duplicate']){
   const e=environment(),{c,p,state}=e;
   const z={id:9000123,foe:123,mch:'a',tries:1};
   const battle=()=>{state.stats.battles++;state.adv.battle={zone:z.id,megaRaid:'a',enemies:[{uid:state.stats.battles,id:z.foe}]}};
   c.beforeReceipt=()=>{state.adv.zone=z;battle();if(mode==='wrongReceipt')p.revision216=2};
   await e.run();
   if(mode==='wrongReceipt'){assert(!p.resume);continue}
   assert(p.resume&&!p.raidPending216);
   const sample=()=>{e.advance(1000);c.watchRaid216()};
   sample();
   for(let i=0;i<3;i++){
     state.adv.battle=null;sample();sample();
     if(i===1){
       if(mode==='win')state.stats.wins++;
       if(mode==='skipped')state.stats.battles++;
       if(mode==='freeze')e.advance(120000);
       if(mode==='phase')z.elite=2;
       if(mode==='owner')state.trainer.id=11;
       if(mode==='day')e.nextDay();
       if(mode==='leave'){state.adv.zone=null;sample();state.adv.zone=z}
       if(mode==='team')state.eventTeams['zone:9000123']=[2,1,3,4,5,6];
       if(mode==='noWins')delete state.stats.wins;
     }
     if(mode!=='duplicate')z.tries++;
     sample();battle();sample();sample();
     if(i<2&&mode==='loss')assert(p.on);
   }
   if(mode==='loss'){
     assert(p.interrupted&&!p.on);assert.match(p.alert216,/连败/);
   }else assert(!/连败/.test(p.alert216||''),mode);
   assert.deepEqual(e.counts(),[1,1]);
 }
 console.log('PASS smart raid guard: six live members, disabled, stale intent/day/queue, write ahead, bounded retries and verified loss streak');
})().catch(err=>{console.error(err);process.exitCode=1});
