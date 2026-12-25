'use strict';
const assert=require('node:assert/strict'),test=require('node:test');
global.self=global;require('../chrome/core.js');
const P=PCP,W=require('../chrome/data/wild.json'),SP=require('../chrome/data/species.json'),wx=require('../chrome/data/wx.json'),cap=require('../chrome/data/capture.json');
const now=Date.parse('2026-12-25T04:00:00Z');
function seed(n=32000,opts={}){
 return {trainer:{id:'test-506',since:9},wildN:n,mons:[],dex:{},stats:{throws:40,caught:20},
   adv:{capture:{on:true,target:'new',shiny:true},chapter:0,unlocked:101,nodes:[{type:'wild',name:'Route 1'}]},...opts};
}
const snap=o=>P.slim(seed(32000,o)),book={items:[]},plan=(s,opts,q=book)=>P.ordinaryPlan506(s,W,SP,wx,cap,q,{now,...opts});
const run=(s,q,opt={})=>P.wildLockQueueReconcile(q,s,W,SP,{now,capture:cap,...opt});
test('ordinary: never match a shiny, failed roll, conversion or locked route',()=>{
 const s=snap(),R=P.mkRoll(W.key,9,'test-506');
 const result=plan(s,{mode:'new'}),seen=new Set();
 assert(result.rows.length>3,result.why);
 for(const r of result.rows){
   assert(!seen.has(r.formId));seen.add(r.formId);
   const ch=W.ch.find(c=>c.i===r.ci),rt=ch.routes[r.part-1];assert.equal(rt.nm,r.nm);
   assert(R('wild',r.at,0)>=W.shinyRate);
   const cr=cap[r.formId]||cap[SP.sp[r.formId]?.b];
   assert(P.huntCatch(R,r.formId,r.at,1,cr[1]?5:cr[0]));
   assert.equal(r.normal506,'new');assert(r.requireCatch505);
   assert(r.at-s.wildN+1===r.left&&r.left>=5);
 }
 const first=result.rows[0],target=first.formId;
 assert.equal(plan(s,{query:String(target)}).rows[0].formId,target);
 const again=snap({dex:{[target]:{caught:1}}});
 assert.equal(plan(again,{mode:'add',query:String(target)}).rows[0]?.formId,target);
 assert.equal(plan(again,{mode:'new',query:String(target)}).rows.length,0);
 s.capture505.on=false;assert.deepEqual(plan(s,{}).rows,[]);
 console.log('rows, scanned',result.rows.length,result.scanned);
});

function sample506(mode='new'){
 const s=mode==='new'?snap():snap({dex:{25:{caught:1}},mons:[{uid:'home',id:25,level:7}]});
 const result=plan(s,{mode,query:mode==='new'?'':'25',limit:1000});
 const row=result.rows[0];assert.ok(row,result.why);
 const a=P.wildLockQueueAdd(book,row,W,s,{now});assert.ok(a.added,a.reason);
 const q=P.wildLockQueueNormalize(JSON.parse(JSON.stringify(a.queue)),W,s);
 assert.equal(q.items[0].normal506,mode);assert.equal(q.items[0].count506,mode==='new'?0:1);
 return {s,q,row,id:row.formId,at:row.at};
}
function stage506(f,{live=true,id=f.id,shiny=false,on=true,throws=40,caught=20,mon,place='box'}={}){
 const {at,row}=f,mons=row.normal506==='add'?[{uid:'home',id:f.id,level:7}]:[];
 const adv={capture:{on,shiny:true,target:'new'},chapter:row.ci,node:0,nodes:[{name:row.nm,type:'wild'}],unlocked:101};
 if(live)adv.battle={kind:'wild',wk:at,rate:100,enemies:[{id,shiny}]};
 const raw=seed(at+1,{adv,mons,stats:{throws,caught},dex:mon?{[mon.id]:{caught:1}}:{}});
 if(mon){
   const m={uid:'arrival',level:6,wk:at,...mon};
   if(place==='pension')raw.pension={mons:[{mon:m}]};else if(place==='under')raw.under={slots:[{mons:[m]}]};else mons.push(m);
 }
 return P.slim(raw);
}
test('ordinary: new and +1 require exact same-trainer receipts, including game transfers',()=>{
 for(const mode of ['new','add']){
   const f=sample506(mode),{q,s,id,at}=f;
   const seen=run(stage506(f),q);
   assert.equal(seen.rec.status,'encountered');
   assert.equal(seen.active.seenOdds,100/255);
   for(const place of ['box','pension','under']){
     const done=run(stage506(f,{live:false,mon:{id},place}),seen.queue);
     assert.equal(done.active,null);assert.equal(done.settled[0].rec.outcome,'caught');
     assert.match(done.notice.msg,mode==='new'?/图鉴已收录/:/数量 \+1/);
   }
   for(const mon of [{id,shiny:true},{id,wk:at-1},{id,ot:'outside'},{id:id===25?10:25},{id,lent:{from:'other'}}]){
     const miss=run(stage506(f,{live:false,mon}),seen.queue);
     assert.notEqual(miss.settled[0]?.rec.outcome,'caught');
   }
   const wrong=run(stage506(f,{id:id===25?10:25}),q);
   assert.equal(wrong.missed.length,1);assert.match(wrong.notice.msg,/形态已变/);
   const shiny=run(stage506(f,{shiny:true}),q);
   assert.equal(shiny.missed.length,1);assert.match(shiny.notice.msg,/异色/);
   const other=run({...s,seed:{...s.seed,id:'other'}},q);
   assert.equal(other.active,null);assert.equal(other.missed.length,1);
   const rolled=run(s,seen.queue,{guide:{state:'wait',wait:20}});
   assert.equal(rolled.active.seenBattleAt,null);
   assert.equal(run(stage506(f,{live:false,throws:41}),rolled.queue).settled[0].rec.outcome,'pending');
   assert.equal(P.wildLockQueueRemove(q,q.items[0].uid,W,s,{now:now+1}).queue.items.length,0);
 }
});
test('ordinary: one native result at a time, rewinds and missing receipts never imply a loss',()=>{
 const f=sample506('add'),{q,id,at}=f;
 for(const [on,throws,caught,out] of [[true,41,20,'escaped'],[true,40,21,'converted'],[false,40,20,'disabled'],[true,41,21,'landed'],[true,40,20,'pending'],[true,42,20,'pending']]){
   const observed=run(stage506(f,{on}),q);
   const saved=stage506(f,{live:false,on,throws,caught});
   const res=run(saved,observed.queue);
   assert.equal(res.settled[0].rec.outcome,out);
   if(out==='escaped')assert.match(res.notice.msg,/39.2%/);
   assert.equal(run(saved,observed.queue,{now:now+120001}).settled[0].rec.outcome,'pending');
   assert.equal(run({...saved,wildN:at+2},observed.queue).settled[0].rec.outcome,'pending');
 }
 const base=stage506(f,{live:false,mon:{id}});base.mons=base.mons.filter(m=>m.u!=='home');
 const noGain=run(base,q);assert.match(noGain.notice.msg,/数量变化待核/);
 const deferred=run(base,q,{allowUnlock:false});
 assert(deferred.active&&deferred.pendingUnlock&&!deferred.advanced);
});
test('ordinary: active manual hunts, shiny reservations, events and owner take priority',()=>{
 const f=sample506(),{s,q,row,id,at}=f,guide={state:'switch'},wish={owner:JSON.stringify(s.seed),id:412,from:s.wildN,created:now};
 assert.equal(P.huntGate(s,412),'');
 const other={...row,normal506:undefined,requireCatch505:false,id:25,formId:25,uid:'explicit'};
 const high=P.wildLockQueueAdd(book,other,W,s,{now}).queue;
 assert(!P.wildLockQueueAdd(high,row,W,s,{now}).added);
 for(const items of [[q.items[0],high.items[0]],[high.items[0],q.items[0]]]){
   const normalized=P.wildLockQueueNormalize({items},W,s);
   assert.equal(normalized.items.length,1);assert.equal(normalized.items[0].uid,'explicit');
 }
 const later=P.wildLockQueueAdd(q,{...other,at:at+1},W,s,{now:now+2});
 const yieldToShiny=run(s,later.queue,{guide,checkNext:true});
 assert.equal(yieldToShiny.active.uid,'explicit');assert.equal(yieldToShiny.missed.length,1);
 const ownerWish={items:[],wishes:[wish]};
 assert.equal(P.wildLockQueueAdd(ownerWish,row,W,s,{now}).added,false);
 assert.equal(run(s,{...q,wishes:[wish]},{guide}).active,null);
 assert(P.wildLockQueueAdd({...ownerWish,wishes:[{...wish,auto:true}]},row,W,s,{now}).added);
 assert(!P.wildLockQueueAdd(book,{...row,seed:'9:other'},W,s,{now}).added);
 assert.equal(run(s,q,{guide}).rec.action,'switch');
 for(const patch of [{why:'活动'},{raidBattle:true},{battleShiny:true}]){
   const test=run({...s,rst:{...s.rst,...patch}},q,{guide});assert.equal(test.rec.action,'none');assert.equal(test.rec.status,'hold');
 }
 assert.equal(run(s,q,{guide,drift:{id:22}}).rec.status,'drift_pause');
 assert.equal(run(s,q,{guide,capture:null}).rec.action,'none');
 assert.equal(run({...s,capture505:{...s.capture505,on:false}},q,{guide:{state:'continue'}}).rec.status,'drift_pause');
 assert.equal(run({...s,dexCaught:[id]},q,{guide}).settled[0].rec.outcome,'registered');
});
