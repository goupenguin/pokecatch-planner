'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
global.self=global;
for(const f of ['core','calc','farm150'])require('./'+f+'.js');
const game=fs.readFileSync(__dirname+'/game.js','utf8');
const code=game.slice(game.indexOf('function wildDomGuard207'),game.indexOf('// Shared by foreground actions'))+game.slice(game.indexOf('let receipt164;'),game.indexOf('mapActions={idleTick:'));
const t0=new Date(2026,11,16,12).getTime(),F=PCFarm150;
function build(chapter=83){
 const s={seed:{id:8,since:11},story:{chapter,unlocked:101},team:[1,2,3,4,5,6],
  mons:[25,1,2,3,4,5,72571,74451,64602,484,382,483,409].map((i,j)=>({u:j+1,i,w:'box',s:true,l:j>=6?100:50,r:5})),
  under:{slots:[],used:{}}};
 const log=[],events={},saveObject={adv:{}};
 let checks=0;
 const ctx={PCP:{...PCP,ugDate:()=>PCP.ugDate(ctx.now),wildPhaseAt:()=>PCP.wildPhaseAt(ctx.now)},PCFarm150:{home164:(...a)=>{checks++;return F.home164(...a)}},
   Date:{now:()=>ctx.now},now:t0,window:{},onWin:(k,v)=>events[k]=v,
   navigator:{onLine:true},document:{hidden:false,querySelector:q=>q==='#screen-adventure.active'},
   saveSnapshot:s,saveObject,wildDomGuard207:()=>false,wildFresh:()=>true,conflict103:()=>false,paused:false,pureAFK:false,dead:()=>false,
   travelling:false,hunt:null,huntBusy:false,wildNav:false,pilotBusy7:false,wildLock:null,tabOwner:{tick:()=>true},
   AUTO:{},pilot7:null,pilotLive7:()=>false,
   idleTeam164:async(route,owner,valid)=>{
     assert(valid());assert.equal(owner,PCP.ugOwner(s));log.push('lead'+route.leadUid);
     if(ctx.fail)return {ok:false};
     if(ctx.switch)s.seed.id++;
     if(valid())s.team=route.team.map(m=>m.u);
     return {ok:true};
   },
   travelToChapter:async(ci,valid)=>{assert(valid());log.push('map'+ci);s.story.chapter=ci;return true}
 };
 vm.runInNewContext(code,ctx);ctx.home105('已完成');
 return {s,ctx,log,events,saveObject,checks:()=>checks,async step(ms=5000){ctx.now+=ms;ctx.idleTick105();await new Promise(r=>setImmediate(r))}};
}
(async()=>{
 const q=build(),s=q.s,orig=s.team.slice(1),first=F.home164(s,null,t0).leadUid;
 s.under.slots=[{mons:[String(first)]}];
 const next=F.home164(s,null,t0).leadUid;
 assert(next&&next!==first);await q.step();assert.deepEqual(q.log,['lead'+next]);assert.deepEqual(s.team.slice(1),orig);
 await q.step();await q.step();assert.deepEqual(q.log,['lead'+next,'map101']);
 const before=q.checks();for(let n=0;n<59;n++)await q.step(1000);assert.equal(q.checks(),before);
 s.under.slots=[];s.under.used[first]=1;await q.step(1000);assert.equal(s.team[0],first);
 await q.step();s.mons.find(m=>m.u===first).w='under0';s.team.shift();
 await q.step(60000);assert.equal(s.team[0],next);assert.deepEqual(s.team.slice(1),orig);
 await q.step();s.story.chapter=83;await q.step(60000);assert.equal(q.ctx.window.__pcpIdle105(),'');assert.equal(q.log.filter(x=>x.startsWith('map')).length,1);
 const fruit=build(101);fruit.s.items={'starf-berry':0,'belue-berry':0};await fruit.step();await fruit.step();await fruit.step();assert(fruit.log.includes('map83'));await fruit.step();fruit.s.items={'starf-berry':100,'belue-berry':100};await fruit.step(65000);await fruit.step();await fruit.step();assert(fruit.log.includes('map101'));
 const u=build();u.s.story.unlocked=100;await u.step();assert.deepEqual(u.log,[]);
 const v=build();v.s.mons.length=6;await v.step();assert.deepEqual(v.log,['map101']);assert.match(v.ctx.window.__pcpIdle105(),/保留原队/);
 const w=build();w.ctx.fail=true;for(let i=0;i<8;i++)await w.step(16000);assert.equal(w.log.length,3);assert(!w.log.includes('map101'));
 const x=build();x.ctx.switch=true;await x.step();await x.step();assert.equal(x.log.length,1);assert.equal(x.s.team[0],1);
 const y=build();y.saveObject.adv.battle={megaRaid:1};await y.step();assert.deepEqual(y.log,[]);y.saveObject.adv.battle=null;await y.step();assert.equal(y.s.team[0],first);
 const z=build(101);await z.step();await z.step();assert.deepEqual(z.log,['lead'+first]);
 let swaps=0;
 for(let n=0;n<36;n++){
   const time=new Date(2026,11,16+(n>>1),n%2?22:12).getTime(),p={spent:1000,rare:10,big:10};
   const rows=F.candidates163(PCP.ugDate(time),n%2?22:12).filter(r=>r.ch===101);
   const r=F.home164(z.s,p,time);assert.equal(r.ci,101);
   assert.equal(F.rank(p,rows).list.find(x=>x.id===r.carry).full,F.rank(p,rows).list[0].full);
   z.s.under.slots=[{mons:[r.leadUid]}];const backup=F.home164(z.s,p,time);assert.equal(backup.reason.split(' · ').at(-1),r.backup);z.s.under.slots=[];
   const old=z.s.team[0];await z.step(time-z.ctx.now+120000);await z.step();if(old!==z.s.team[0])swaps++;
   assert.equal(z.s.team[0],F.home164(z.s,null,time).leadUid);
 }
 assert(swaps>0);assert(!z.log.some(x=>x.startsWith('map')));
 const ids=[...new Set(F.maps.map(x=>x.id).concat([409,72571,70062,72141,74451,146,382,483,484,64602]))];
 const full=build().s;
 full.mons=full.mons.slice(0,6).concat(ids.map(i=>({u:100000+i,i,l:100,r:5,w:'box',s:true})));
 for(const sample of [{},{spent:1000,back:100,rare:8}])for(let i=0;i<36;i++){
   const now=new Date(2026,11,16+(i>>1),i%2?22:12).getTime(),p=F.config162(sample,'rare');
   const plan=F.smart163(p,full,now),route=F.route162(p,full,now,now,now+3600000);
   assert.equal(route.ci,93);assert.equal(route.leadUid,100000+plan.a.id);assert.equal(plan.minutes,60);
   assert(plan.rows.every(r=>r.hourly<=plan.a.hourly&&r.coins<=plan.a.coins));
   if(sample.rare)assert.equal(plan.a.hourly,plan.a.coins/900*8);
   else assert(!F.preview162(full,p,now).includes('颗/时'));
   full.under.slots=[{mons:[route.leadUid]}];assert.notEqual(F.route162(p,full,now,now,now+3600000).leadUid,route.leadUid);
   full.under.slots=[];
 }
 console.log('PASS Kalos 36 rotations, fallback & recovery, 5 passengers, no redundant travel, cancellation, limit, price, +59 idle ticks with 0 plans',swaps);
})().catch(e=>{console.error(e);process.exitCode=1});
