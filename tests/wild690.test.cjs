'use strict';
// Offline fixtures: no game client, network, player data or writes to a save.
const assert=require('node:assert/strict'),test=require('node:test');
global.self=global;require('../chrome/core.js');
const P=global.PCP,D=Object.fromEntries(['species','wild','evo','capture','endgame565'].map(k=>[k,require('../chrome/data/'+k+'.json')]));
const now=Date.UTC(2026,11,28,2),seed={id:'offline',since:42},owner=JSON.stringify(seed);
const snap=(ids=[],extra={})=>({seed,wildN:10,story:{unlocked:101},wildGifts:{},rst:{ch:0,node:0},buffs:{},
  capture505:{on:true,shiny:true,open:Object.keys(D.species.regions)},dexShiny:ids,mons:[{i:80,s:0},...ids.map(i=>({i,s:1}))],...extra});
const row=(id,ci=2,at=29)=>({entry:{id,ci,nm:'test',label:'第 '+ci+' 章',wildCount:4,wildBefore:0,part:1},id,part:1,
  region:{reg:'kanto',next:{at,left:at-9,time:now},rate:.001},shot:{ok:true,why:'hit'}});
const pick=(s,rows,q={items:[]},extra={})=>P.wildPicks690(s,D,q,rows,{now,...extra});
test('graduation uses the open shiny teams, with directional evolution and no unrelated siblings',()=>{
  const info=P.wildUses690(D,now);
  assert(info(103).reasons.some(x=>x.includes('方块毕业队')));
  assert(info(102).reasons.some(x=>x.includes('椰蛋树')&&x.includes('方块')));
  assert(!info(134).reasons.some(x=>x.includes('雷伊布')));
  const normalOnly={...D,endgame565:{candy:{normal:[[25,0]]},allMega:{ug:{dark:[[25,1]]}}}};
  assert(!P.wildUses690(normalOnly,now)(25).reasons.join('').includes('毕业队'));
  assert(info(149).reasons.join('').includes('600'));
  assert(info(1).reasons.join('').includes('Mega'));
  assert(info(20127).reasons.join('').includes('多形态'));
  assert.equal(info(132).heat,0);assert.equal(info(150).heat,0);
  assert.equal(info(149).heat,P.shinyScore563(149,now));
});
test('a new shiny wins, then a useful retainable copy. Seen-only is not owned',()=>{
  const s=snap([10,102,149],{seenShiny:[13]});
  const rows=[row(10),row(149),row(102),row(13)];
  const picks=pick(s,rows);assert.equal(picks[0].id,13);assert.equal(picks[0].state,'miss');
  assert.equal(picks[1].id,102);assert.equal(picks[1].state,'have');
  assert.equal(picks.at(-1).id,10);
  assert(!picks.some(x=>x.id===149),'an occupied final-stage slot cannot be kept again');
  assert.equal(pick(s,[row(16),row(16,3)]).length,1);
  assert.equal(pick(snap([],{dexShiny:[102]}),[row(102)])[0].state,'gone');
});
test('no copy for candy, escape, full box, disabled capture, unknown flower pattern, wrong owner, or unreachable location',()=>{
  const blocked=['candy','escape','off','full','unknown','target'].map((why,i)=>({...row(i+1),shot:{ok:false,why}}));
  const late=row(48);late.entry.wildBefore=20;
  assert.equal(pick(snap(),[...blocked,late,row(666),row(25,102),row(25,5,9)]).length,0);
  for(const capture505 of [{on:false},{on:true,full:true}])assert.equal(pick(snap([],{capture505}),[row(25)]).length,0);
  assert.equal(pick(snap([16,16,17,18,16,16]),[row(16)]).length,0);
  const q={items:[],prefs:[{owner,off:false,skip:[412]}]};
  assert.equal(pick(snap(),[row(412)],q).length,0);
  assert.equal(pick(snap([],{seed:{id:'b',since:43}}),[row(412)],q).length,1);
});
test('respect reservations, skip a cancelled auto opportunity and preserve manual preferences on round-trip',()=>{
  const s=snap(),q=P.setAutoPref({items:[{...row(7).entry,at:29,uid:'manual',seed:'42:offline'}]},s,{autoPriority441:true});
  assert.equal(pick(s,[row(25)],q).length,0);
  assert.equal(pick(s,[row(25,1,25)],q,{automatic:true}).length,0);
  const next=P.setAutoPref({...q,items:[]},s,{skipAt690:29});
  const norm=P.wildLockQueueNormalize(JSON.parse(JSON.stringify(next)),null,s);
  assert.equal(pick(s,[row(25)],norm,{automatic:true}).length,0);
  assert.equal(pick(s,[row(25,1,30)],norm,{automatic:true}).length,1);
  assert.equal(pick(s,[row(25)],norm).length,1);
});
test('prefer the known stage to a lottery and never automate a possible conversion',()=>{
  const s=snap([17,17,17,17]),mix=row(16);
  mix.entry.stages=[{id:16,p:.7},{id:17,p:.3}];
  const shot=id=>id===17?{ok:false,why:'candy'}:{ok:true,why:'hit'};
  const manual=pick(s,[mix,row(13)],undefined,{shot});
  assert.equal(manual[0].id,13);assert.equal(manual[1].prob,.7);
  assert.equal(pick(s,[mix],undefined,{shot,automatic:true}).length,0);
});
const full=()=>snap([123],{wildN:5005,dexShiny:Object.keys(D.species.sp).map(Number),
  rst:{ch:0,node:0,nodes:[{type:'wild',name:'Route 1'}]}});
const auto=s=>P.setAutoPref({items:[]},s,{autoPriority441:true});
test('complete dex: restore a strong missing shiny before a keepable second Scyther',()=>{
  const s=full(),q=auto(s),cache={};
  assert.equal(P.nearWild690(s,D,{items:[]},now),null);
  const decision=P.nearWild690(s,D,q,now,cache),{pick,lock}=decision;
  assert.equal(lock.at,5034);assert.equal(lock.formId,628);assert.equal(pick.state,'gone');
  assert.equal(pick.reason,'补回强力异色');
  const [copy]=P.wildPicks690(s,D,q,[row(123,95,5034)],{now,automatic:true});
  assert.equal(copy.state,'have');
  // Membership in the live graduation table changes when stronger teams
  // are found. Retain the original two-mode example as an explicit input.
  const scyther={...D,endgame565:{candy:{grass:[[72121,1]]},ug:{lush:[[72121,1]]}}};
  const [prior]=P.wildPicks690(s,scyther,q,[row(123,95,5034)],{now,automatic:true});
  assert.equal(prior.state,'have');assert.deepEqual(prior.info.teams,['糖厂','地下']);assert.equal(prior.info.grad,72121);
  assert.equal(prior.tier842,7);
  const without={...D,endgame565:{candy:{grass:[[72121,0]]},ug:{lush:[]}}};
  const [removed]=P.wildPicks690(s,without,q,[row(123,95,5034)],{now,automatic:true});
  assert.equal(removed.info.grad,undefined);assert.deepEqual(removed.info.teams,[]);
  const modes=[['candy','糖厂'],['bloc','方块'],['ug','地下']];
  const expected=modes.filter(([k])=>Object.values(D.endgame565[k]).some(team=>
    team.some(([id,shiny])=>shiny&&[123,212,72121].includes(id))));
  assert.deepEqual(copy.info.teams,expected.map(([,label])=>label));
  assert.equal(copy.tier842,7);
  assert.equal(P.wildPreflight505(lock,s,D.wild,D.species,D.capture,now),'');
  const more=P.nearWild690({...s,dexShiny:[123]},D,q,now,cache);
  assert(more?.pick.miss);assert.notEqual(more.lock.formId,123);
  const add=P.wildLockQueueAdd(q,lock,D.wild,s,{now,automatic31:true});
  assert(add.added&&add.active.smart690&&add.active.requireCatch505);
  const off=P.setAutoPref(add.queue,s,{off:true});assert.equal(off.items.length,0);
  const noticed=P.setAutoPref({...add.queue,items:[{...add.active,seenBattleAt:now}]},s,{off:true});
  assert.equal(noticed.items.length,1);
  const cancelled=P.wildLockQueueRemove(add.queue,add.active.uid,D.wild,s,{now:now+10});
  assert.equal(P.nearWild690(s,D,cancelled.queue,now,cache),null);
  const foreign={...s,seed:{id:'other',since:43}};
  assert.equal(P.nearWild690(foreign,D,q,now,cache),null);
  for(const patch of [{lockOnly:true},{huntCapture:false},{rst:{battleShiny:true}},{rst:{why:'raid'}},
     {capture505:{on:true,full:true}},{capture505:{on:true,shiny:false}},{wildN:4900},{wildN:null},{mons:[]}]){
    assert.equal(P.nearWild690({...s,...patch},D,q,now),null);
  }
  assert.equal(P.nearWild690(s,D,{...q,wishes:[{id:479,owner}]},now),null);
  assert.equal(P.nearWild690(s,D,{...q,items:[{...lock,at:5035,normal506:'add'}]},now),null);
  assert.equal(P.nearWild690(s,D,{...q,items:[{...lock,at:5034}]},now),null);
  const other={...lock,id:16,formId:16,smart690:false,rescue102:false,at:5160,uid:'later'};
  const ahead=P.nearWild690(s,D,{...q,items:[other]},now,cache);
  assert.equal(ahead.lock.at,5034);
});
test('a raised-rate-only roll and an impossible roll never hide a nearby reachable shiny',()=>{
  for(const [start,blocked,winner] of [[459509,459528,459540],[676597,676626,676628]]){
    const s={...full(),wildN:start,dexShiny:[]},q=auto(s),cache={};
    const found=P.nearWild690(s,D,q,now,cache);
    assert.equal(found?.lock.at,winner);assert(cache.slots.includes(blocked));
    assert.equal(P.nearWild690({...s,wildN:start+1},D,q,now,cache)?.lock.at,winner);
    assert.equal(P.nearWild690({...s,wildN:start-1},D,q,now,cache),null);
    assert.equal(P.nearWild690(s,D,q,now,cache)?.lock.at,winner);
  }
});
test('repeated cancellation, a later manual booking and drift keep independent constraints',()=>{
  const s=full(),q=auto(s),first=P.nearWild690(s,D,q,now);
  const a=P.wildLockQueueAdd(q,first.lock,D.wild,s,{now,automatic31:true});
  const b=P.wildLockQueueAdd(a.queue,{...first.lock,at:5111,uid:'next',smart690:false,rescue102:false},D.wild,s,{now:now+1});
  const x=P.wildLockQueueRemove(b.queue,a.active.uid,D.wild,s,{now:now+2});
  assert.equal(x.active.uid,'next');
  const y=P.wildLockQueueRemove(x.queue,'next',D.wild,s,{now:now+3});
  const saved=P.wildLockQueueNormalize(JSON.parse(JSON.stringify(y.queue)),D.wild,s);
  assert.equal(P.nearWild690(s,D,saved,now),null);
  assert(P.autoPref(saved,s).skipped690.includes(5034));
  const replacement=P.nearWild690(s,D,q,now,{rejected:{snapshot:s,head:first.lock}});
  assert(replacement);
  assert.notDeepEqual([replacement.lock.ci,replacement.lock.part],[first.lock.ci,first.lock.part]);
  assert.equal(P.nearWild690({...s},D,q,now,{rejected:{snapshot:s,head:first.lock}}).lock.formId,first.lock.formId);
});
test('a missing or conflicting receipt is never counted as a successful catch',()=>{
  const s=full(),q=auto(s),{lock}=P.nearWild690(s,D,q,now);
  const a=P.wildLockQueueAdd(q,lock,D.wild,s,{now,automatic31:true});
  const observed={...s,wildN:lock.at+1,rst:{ch:lock.ci,nodeName:lock.nm,battle:true,battleKind:'wild',battleShiny:true,
    battleWk:lock.at,wildBattle:true,battleEnemyId:lock.formId}};
  const opt={now,capture:D.capture,allowUnlock:true};
  const pending=P.wildLockQueueReconcile(a.queue,observed,D.wild,D.species,opt);
  assert(pending.active.seenBattleAt);assert.equal(pending.settled.length,0);
  const end={...observed,rst:{ch:lock.ci,nodeName:lock.nm}};
  const miss=P.wildLockQueueReconcile(pending.queue,end,D.wild,D.species,opt);
  assert.equal(miss.settled[0].rec.outcome,'pending');
  const conflict=P.wildLockQueueReconcile(pending.queue,{...end,mons:[...end.mons,{i:5,s:1,wk:lock.at}]},D.wild,D.species,opt);
  assert.equal(conflict.settled.length,0);assert.equal(conflict.missed.length,1);
  const caught=P.wildLockQueueReconcile(pending.queue,{...end,mons:[...end.mons,{i:lock.formId,s:1,wk:lock.at}]},D.wild,D.species,opt);
  assert.equal(caught.settled[0].rec.outcome,'caught');
});
test('runtime accepts a single safe lock and does not interrupt a special or a player action',()=>{
  const vm=require('node:vm'),src=require('node:fs').readFileSync('chrome/game.js','utf8');
  const code=src.slice(src.indexOf('const nearby690='),src.indexOf('function huntTick()'));
  const s=full(),q=auto(s);
  function run(changes={}){
    const saved=[];
    const env={PCP:P,saveSnapshot:s,wildLockQueue:q,wildData:D.wild,wildSpecies:D.species,huntRates:D.capture,huntEvo:D.evo,
      paused:false,dead:()=>false,document:{hidden:false},navigator:{onLine:true},tabOwner:{tick:()=>true},wildFresh:()=>true,
      stoneBusy106:()=>false,autoMayYield106:()=>false,hunt:null,travelling:false,travellingHome105:false,
      saveApplied:1,saveSequence:1,wildNav:false,huntBusy:false,wildLock:null,window:{},wildLast:1,Date:{now:()=>now},
      wildNm:String,teams:D.endgame565,persistWildLockQueue(queue,opts){saved.push({queue,opts});env.wildLock=queue.items[0];env.wildLockQueue=queue},...changes};
    vm.runInNewContext(code+';huntTeams690=teams;',env);
    env.tryNearby690();env.tryNearby690();return saved;
  }
  const saved=run();assert.equal(saved.length,1);assert(saved[0].queue.items[0].smart690);
  assert.equal(saved[0].queue.items[0].formId,628);assert.match(saved[0].opts.msg,/补回强力异色/);
  for(const changes of [{hunt:{id:479,owner}},{wildFresh:()=>false},{tabOwner:{tick:()=>false}},{paused:true},{saveApplied:0},
    {travelling:true},{document:{hidden:true}},{navigator:{onLine:false}},{window:{__pcpFlow108:{blocked:()=>true}}},
    {huntBusy:true},{wildNav:true},{stoneBusy106:()=>true},{wildLock:{at:5034}},{wildLockQueue:{items:[]}}])
    assert.equal(run(changes).length,0);
});
