'use strict';
// Only local objects. Exercise dispatch, the actual navigation callback and
// acknowledgement path together, including the gap after the native click.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
global.self=global;require('./core.js');
const game=fs.readFileSync(__dirname+'/game.js','utf8');
const part=(a,b)=>{const i=game.indexOf(a),j=game.indexOf(b,i+1);assert(i>=0&&j>i);return game.slice(i,j)};
async function run(change,stage='ack'){
 let now=Date.parse('2026-12-20T22:59:35Z'),clicked=0,returned=0,refreshed=0,freed=0;
 const s={seed:{since:1,id:1},team:[1,2,3,4,5,6],story:{chapter:1,unlocked:8},mons:[1,2,3,4,5,6].map(u=>({u,w:'box'}))};
 const raw={trainer:{...s.seed},team:[...s.team],adv:{...s.story}};
 const p={on:true,start:now,end:now+28800000,owner:PCP.ugOwner(s),objective:'auto',home:4,tasks:['home'],saved216:['home'],minutes:30};
 const mutate=()=>change(p,s,raw,c,ms=>now+=ms);
 const c={PCP,performance,Date:{now:()=>now},saveSnapshot:s,pilot7:p,
   owner8:0,routeId106:0,window:{},document:{hidden:false,querySelector:q=>q.startsWith('#tabs')?{click(){returned++}}:null},
   fr:null,dead:()=>false,routeFree106:()=>true,paused:false,pureAFK:false,control20:{valid:()=>true},
   autoTake:()=>true,autoFree:()=>freed++,AUTO:{},stoneMeter108:{moved(){}},
   pilotReady7:()=>p.on&&!c.manual,pilotLive7:()=>p.on&&p.end>now,pilotNote7:x=>p.note=x,pilotSave7(){},pilotSend7(){},
   wildData:{ch:[{i:1,reg:'kanto'},{i:4,reg:'kanto',label:'四'}]},hunt:null,wildLock:null,wildLockRec:null,
   parsedSave:()=>raw,rawSave:()=>JSON.stringify(raw),offerSave:()=>refreshed++,
   wlClickMapChapter:async(ci,reg,kind,ok)=>{
     assert.equal(ci,4);if(stage==='before')mutate();
     if(!ok())return {ok:false};
     clicked++;raw.adv.chapter=4;return {ok:true};
   },
   wlWaitDom:async fn=>{assert(fn());if(stage==='ack')mutate();return true}
 };
 vm.runInNewContext(part('function gap83(','// Queue order wins')+part('function teamBlock216(','async function pilotTick7()')+
   part('let travelling=false','const PANEL_IDS='),c);
 await c.dispatch83(p,now);
 assert.equal(freed,1);
 return {clicked,returned,refreshed,note:p.note||'',miss:p.failMap83||0,plan:p.plan,paused:!!p.interrupted};
}
(async()=>{
 const ok=await run(()=>{});assert.equal(ok.clicked,1);assert.equal(ok.returned,1);assert.equal(ok.refreshed,1);assert.match(ok.note,/四/);
 for(const [reason,change] of [
   ['cancel',p=>p.on=false],['goal',p=>p.revision216=1],['manual',(p,s,r,c)=>c.manual=true],
   ['lease',(p,s,r,c)=>c.control20.valid=()=>false],
   ['weather',(p,s)=>s.roam={at:{245:{ch:4,until:p.end}}}],
   ['berry',(p,s)=>s.buffs={rare:{key:'starf-berry',until:p.end}}],
   ['route',(p,s,r,c)=>c.routeId106++],
   ['wild at arrival',(p,s,r)=>r.adv.battle={kind:'wild',enemies:[{shiny:true}]}],
   ['team',(p,s)=>s.team.reverse()],['missing',(p,s)=>s.team.pop()],['day',(p,s,r,c,advance)=>advance(30000)],
   ['late',(p,s,r,c,advance)=>advance(8*3600000-90000)],['wild',(p,s,r,c)=>c.wildLock={}],
 ]){
   const result=await run(change);
   assert.equal(result.clicked,1);assert.equal(result.returned,0,reason);assert.equal(result.refreshed,0,reason);
   assert.doesNotMatch(result.note,/轮班.*四|原图训练/,reason);assert.equal(result.miss,0,reason);
   const before=await run(change,'before');assert.equal(before.clicked,0,reason);
   assert.equal(before.miss,0,reason);
 }
 const other=await run((p,s,r)=>r.trainer.id++);
 assert.equal(other.returned,0);assert(other.paused);assert.match(other.note,/其他训练家/);
 const rawEdit=await run((p,s,r)=>r.team.reverse(),'before');
 assert.equal(rawEdit.clicked,0);assert.equal(rawEdit.miss,0);
 const partial=await run((p,s,r)=>delete r.team);
 assert.equal(partial.returned,0);assert.equal(partial.refreshed,0);assert.doesNotMatch(partial.note,/轮班.*四|原图训练/);
 const mismatch=await run((p,s,r)=>r.team.reverse());
 assert.equal(mismatch.returned,0);assert.equal(mismatch.miss,0);
 console.log('PASS chapter approval and late receipts, changed team, manual takeover, cancel, day, wild, time budget and account');
})().catch(e=>{console.error(e);process.exitCode=1});
