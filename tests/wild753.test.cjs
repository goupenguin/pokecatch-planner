'use strict';
const assert=require('node:assert/strict'),test=require('node:test');
global.self=global;
require('../chrome/core.js');
const P=global.PCP,D=Object.fromEntries(['species','wild','evo','capture','endgame565'].map(k=>[k,require('../chrome/data/'+k+'.json')]));
const snap=(extra={})=>({seed:{id:'offline',since:42},client640:true,story:{unlocked:101,badges:['Forêt','Maître Johto']},travelTo:['kalos'],
  wildN:10,wildGifts:{},rst:{ch:0,node:0},buffs:{},capture505:{on:true,shiny:true,open:Object.keys(D.species.regions)},dexShiny:[],mons:[{i:80,s:0}],...extra});
const row=(id,at=29)=>({id,entry:{id,ci:2,nm:'test',part:1,wildCount:4,wildBefore:0},part:1,
  region:{reg:'kanto',next:{at,left:at-9}},shot:{ok:true,why:'hit'}});
const now=Date.UTC(2026,11,28,2),empty={items:[]};
const pick=(s,rows,automatic=false,q=empty,limit=0)=>P.wildPicks690(s,D,q,rows,{now,automatic,limit});
test('nursery ability belongs to this exact form and to the current player',()=>{
 const role=(id,s=snap())=>P.wildSupport753(s,id);
 for(const [id,name] of [[132,'异色'],[108,'神奇糖果'],[120,'星桃果'],[113,'双蛋'],[66904,'树果'],[49201,'喂'],[200,'经验'],[50,'晶洞'],[278,'雾莲果'],[396,'榴石果']])assert(role(id)?.includes(name),String(id));
 for(const id of [71151,73021,75311,77191,20,35,114,765,0])assert(!role(id),String(id));
 for(const id of [50,719,278,396])assert(!role(id,snap({story:{badges:[],unlocked:1},travelTo:[]})));
 assert(!role(132,snap({client640:false})));
 assert(role(132,snap({client640:undefined,pen734:{open:1}})));
});
test('manual and automatic label eligible helpers without moving them ahead of collection gaps',()=>{
 for(const auto of [false,true]){
  const s=snap({seenShiny:[120]});
  const rows=[row(149),row(123),row(120),row(151),row(108),row(25),row(120)];
  const all=pick(s,rows,auto);
  assert.equal(all.length,6);
  assert.deepEqual(new Set(all.filter(p=>p.support).map(p=>p.id)),new Set([120,151,108]));
  assert(all.filter(p=>p.support).every(p=>p.info.reasons[0].includes('培育屋')));
  assert.deepEqual(all.map(x=>x.id),pick(snap({client640:false}),rows,auto).map(x=>x.id));
  assert.deepEqual(pick(s,rows,auto,empty,3),all.slice(0,3));
  assert(!pick(snap({client640:false}),rows,auto).some(p=>p.info.reasons.join('').includes('培育屋')));
  const late=row(108);late.entry.wildBefore=20;
  const banned=[late,...['candy','off','escape','full'].map(why=>({...row(132),shot:{ok:false,why}}))];
  assert.deepEqual(pick(s,[...banned,row(25)],auto).map(p=>p.id),[25]);
  const q=P.setAutoPref({items:[]},s,{skip:[120]});
  assert.equal(pick(s,[row(120),row(25)],auto,q)[0].id,25);
  assert.deepEqual(pick(s,rows,auto,{items:[{id:25,at:29,seed:'42:offline'}]}),[]);
 }
});
test('auto rechecks a real predicted route and leaves a reservation alone',()=>{
 const s=snap({wildN:5005,rst:{ch:0,node:0,nodes:[{type:'wild',name:'Route 1'}]}});
 const q=P.setAutoPref({items:[]},s,{autoPriority441:true});
 const n=P.nearWild690(s,D,q,now);
 assert(n?.lock.smart690&&n.pick.miss);
 assert.equal(n.lock.formId,P.nearWild690({...s,client640:false},D,q,now)?.lock.formId);
 assert.equal(P.wildPreflight505(n.lock,s,D.wild,D.species,D.capture,now),'');
 const booked=P.wildLockQueueAdd(q,{...n.lock,smart690:false},D.wild,s,{now});
 assert(booked.added);
 assert.equal(P.nearWild690(s,D,booked.queue,now),null);
 assert(!booked.queue.items[0].smart690);
 console.log('safe automatic target',n.lock.formId,n.lock.at);
});
