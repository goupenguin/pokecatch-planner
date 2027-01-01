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
test('ordinary: reject shinies and conversions without applying the shiny-only throw stream',()=>{
 const s=snap(),R=P.mkRoll(W.key,9,'test-506');
 const result=plan(s,{mode:'new'}),seen=new Set();
 assert(result.rows.length>3,result.why);
 for(const r of result.rows){
   assert(!seen.has(r.formId));seen.add(r.formId);
   const ch=W.ch.find(c=>c.i===r.ci),rt=ch.routes[r.part-1];assert.equal(rt.nm,r.nm);
   assert(R('wild',r.at,0)>=W.shinyRate);
   assert.equal(r.odds,P.wildChance505(s,r.formId,r.time,cap,SP));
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
test('ordinary: plain and full-width Pokédex numbers select the same forms without changing categories',()=>{
 const {s}=sample506('add');
 const read=query=>plan(s,{mode:'add',query,limit:1000});
 const regular=read('25');
 assert.equal(regular.rows[0].formId,25);
 for(const query of ['#25','＃２５','＃ ２５','皮卡丘'])assert.deepEqual(read(query),regular,query);
 assert.equal(read('#').rows.length,0);
 assert.match(plan(snap({dex:{10:{caught:1}}}),{mode:'new',query:'#10'}).why,/数量 \+1/);
 assert.match(plan(snap(),{mode:'add',query:'25'}).why,/首次收录/);
 assert.doesNotMatch(read('不存在的名字').why,/首次收录/);
});
test('ordinary: own count, live checks and both worker snapshots exclude borrowed individuals',()=>{
 const {s,row,id}=sample506('add'),mixed={...s,mons:[...s.mons,{u:'f:guest',i:id},{i:id,lent:true},{i:id,borrowed:true}]};
 const filtered=P.wildWorkerSnapshot(mixed,true),shiny=P.wildWorkerSnapshot(mixed);
 assert.equal(filtered.mons.length,s.mons.length);
 assert.deepEqual(shiny.mons,filtered.mons);
 assert.equal(P.wildLockQueueAdd(book,row,W,mixed,{now}).item.count506,1);
 const opts={mode:'add',query:'25',limit:1000};
 for(const check of [filtered,mixed])assert.deepEqual(plan(check,opts),plan(s,opts));
 const legacy={...mixed,dexNormal:undefined,dexShiny:[25],dexCaught:[25]};
 assert.deepEqual(plan(P.wildWorkerSnapshot(legacy,true),opts),plan(legacy,opts));
 assert.equal(plan(P.wildWorkerSnapshot({...s,lockOnly:true},true),opts).rows.length,0);
});
test('ordinary: recheck only the selected occurrence, route and form, and decline an obsolete row',()=>{
 for(const mode of ['new','add']){
   const {s,q,row}=sample506(mode);
   const verify=(only,patch={},queue=book)=>plan({...s,...patch},{mode,only},queue);
   assert.deepEqual(verify(row).rows,[row]);
   assert.equal(verify(row).scanned,1);
   for(const patch of [{part:0},{ci:-1},{reg:'elsewhere'},{nm:'other'},{formId:0},{at:NaN},{normal506:'unknown'}])
     assert.deepEqual(verify({...row,...patch}).rows,[],JSON.stringify(patch));
   for(const patch of [{lockOnly:true},{wildN:row.at+1},{capture505:{...s.capture505,on:false}},{capture505:{...s.capture505,full:true}},
     {story:{unlocked:-1}},{dexNormal:mode==='add'?[]:[row.formId]}])
     assert.deepEqual(verify(row,patch).rows,[],JSON.stringify(patch));
   assert.deepEqual(verify(row,{},q).rows,[]);
   assert.deepEqual(verify(row,{wildN:s.wildN-1}).rows.map(x=>x.left),[row.left+1]);
 }
});
test('ordinary: one-route recheck agrees with the full batch across seasons, day, night and speed',()=>{
 let checked=0;
 for(const [month,hour,pace] of [[0,2,0],[3,12,1300],[8,22,2200],[11,7,0]]){
   const time=Date.UTC(2027,month,1,hour),s=snap();
   if(pace)s.wildPace={owner:P.ugOwner(s),at:time,ms:pace,n:s.wildN};
   const opts={mode:'new',now:time},batch=plan(s,opts);
   assert(batch.rows.length>3);
   for(const row of batch.rows){
     const one=plan(s,{...opts,only:row});
     assert.deepEqual(one.rows,[row]);assert.equal(one.scanned,1);checked++;
   }
 }
 console.log('ordinary exact route checks',checked);
});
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
 assert.equal(run({...s,dexCaught:[id],dexNormal:[id]},q,{guide}).settled[0].rec.outcome,'registered');
});

// The release suite supplies the pinned client. Standalone unit runs stay offline.
if(process.env.PCP_CLIENT==='0640'&&process.env.PCP_DIST633)test('ordinary: native Adventure.tick and catchProb agree with the selected route',()=>{
 const file=require('node:path').join(process.env.PCP_DIST633,'public-0640-app.js');
 const build=require('./client673.cjs').client(file),{loadOfficialBundle}=require('../scripts/audit-official569.cjs');
 let rand=.99,time=Date.UTC(2027,0,1,2);
 const {win:A}=loadOfficialBundle(file,{random:()=>rand}),G=A.Game,B=A.Adventure;
 G.time=()=>time;
 for(const r of A.STORY.REGIONS)if(r.key)r.open=true;
 const st=G.freshState();
 st.trainer={id:'ord871',since:9};st.travel={to:A.STORY.REGIONS.map(x=>x.key).filter(Boolean)};
 st.mons=[{uid:'lead',id:150,level:100,shiny:false,reg:'kanto',hp:400}];st.team=['lead'];st.wildN=32000;
 G.sandbox(st,()=>{
  G.setClock(time);B.ensure();
  st.adv.unlocked=101;st.adv.capture={on:true,shiny:true,target:'new'};st.adv.gifts={};
  const cases=[['plain',{}],['golden',{capture:{key:'golden-razz-berry',until:time+3600000}}],['mixed',{capture:{key:'razz-berry',until:time+3600000},dex:{key:'enigma-berry',until:time+3600000},rare:{key:'nanab-berry',until:time+3600000}}],['rare',{rare:{key:'cheri-berry',until:time+3600000}}],['add',{}],['night',{}]];
  let rows=0;
  for (const [name,buffs] of cases){
   if(name==='night'){time+=11*3600000;G.setClock(time)}
   st.wildN=32000;st.buffs=structuredClone(buffs);
   const add=name==='add';
   st.dex=Object.fromEntries((add?[1,7,10,16,19,25,52,54,63,133]:[16]).map(id=>[id,{caught:1,regs:{kanto:1},n:1}]));
   const s=P.slim(st),opts={now:time,mode:add?'add':'new'},run=o=>P.ordinaryPlan506(s,W,SP,wx,cap,{items:[]},{...opts,...o});
   const batch=run({});
   if(add){
    assert(batch.rows.length>2);assert.deepEqual(run({query:'＃２５',limit:1000}).rows,run({query:'25',limit:1000}).rows);
   }else assert.equal(batch.rows.length,20,name);
   for (const row of batch.rows){
     const check=run({only:row});assert.equal(check.scanned,1);assert.deepEqual(check.rows,[row]);
     const chapter=W.ch.find(x=>x.i===row.ci);
     rand=.99;B.buildChapter(row.ci);
     const i=st.adv.nodes.findIndex((n,k)=>n.type==='wild'&&n.name===row.nm&&!n.roamer&&!n.phenom&&P.wildRouteAt(chapter,st.adv.nodes,k)===chapter.routes[row.part-1]);
     assert(i>=0,'missing route '+row.ci+' '+row.nm);
     let matched=false;
     for(const val of [.001,.72,.999]){
       st.wildN=row.at;st.adv.node=i;st.adv.battle=null;rand=val;B.tick();
       const foe=st.adv.battle?.enemies?.[0];
       if(foe?.id===row.formId){
         matched=true;
         const prob=B.catchProb({mon:{id:row.formId,level:20,shiny:false},level:20});
         assert(Math.abs(prob-row.odds)<1e-9,name+' '+row.formId+' '+prob+' vs '+row.odds);
       }
     }
     assert(matched,name+' '+row.ci+' '+row.nm+' form '+row.formId);
     rows++;
   }
  }
  console.log('Native ordinary routes and probabilities',build.version,rows);
 });
});
