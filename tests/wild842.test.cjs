'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
global.self=global;require('../chrome/core.js');
const P=global.PCP,D=Object.fromEntries(['species','wild','evo','capture','endgame565','wx'].map(k=>[k,require('../chrome/data/'+k+'.json')]));
const now=Date.UTC(2026,11,28,2);
const snap=(dexShiny=[],live=[],patch={})=>({seed:{id:'offline',since:42},wildN:10,client640:true,client641:true,
 story:{unlocked:101,badges:['Forêt','Maître Johto']},wildGifts:{'rotom-tv':true,'rotom-fan':true},travelTo:['kalos'],
 mons:[{i:80,s:0},...live.map(i=>({i,s:1}))],dexShiny,patternZone:'cn',rst:{ch:83,node:0},buffs:{},
 capture505:{on:true,shiny:true,open:Object.keys(D.species.regions)},...patch});
const row=(id,restriction='',at=29)=>({id,entry:{ci:2,id,part:1,nm:'test',wildCount:3,wildBefore:0,restriction},
 part:1,region:{next:{at,left:at-9,time:now},reg:'kanto'},shot:{ok:true,why:'hit'}});
const picks=(s,rows,extra={},q={items:[]})=>P.wildPicks690(s,D,q,rows.map(x=>typeof x==='number'?row(x):x),{now,...extra});
const order=(...args)=>picks(...args).map(x=>x.id);
test('only unregistered rare forms go first. A useful duplicate is always last',()=>{
 const s=snap([201,710,149,10,19,20,123,120,479],[201,20,123,120,479]);
 for(const automatic of [true,false]){
  const rows=[123,120,10,19,20101,149,16,20126,20127,71003,47904];
  const all=picks(s,rows,{automatic}),ids=all.map(x=>x.id);
  assert.deepEqual(new Set(ids.slice(0,4)),new Set([20126,20127,71003,47904]));
  assert.deepEqual(ids.slice(4,9),[16,20101,149,10,19]);
  assert.deepEqual(new Set(ids.slice(-2)),new Set([123,120]));
  assert.equal(all.at(-1).state,'have');assert.match(all.find(x=>x.id===120).info.reasons.join(' '),/培育屋/);
  assert.deepEqual(picks(s,rows,{automatic,limit:3}),all.slice(0,3));
 }
});
test('exact form, family and usable living specimens have different meanings',()=>{
 const s=snap([201,20126,71003,10,13,11,25,172,676,664,66603],[201,11,25],{seenShiny:[19],
  pension:{mons:[{mon:{id:14,shiny:true}}]},under:{slots:[{mons:[{i:15,s:1}]}]}});
 const rows=picks(s,[19,20101,20126,71003,10,13,172,676,664,66616]);
 const find=id=>rows.find(x=>x.id===id);
 assert.equal(find(19).state,'miss');assert.equal(find(20126).state,'gone');
 assert.equal(find(20101).reason,'补缺形态');assert.equal(find(66616).reason,'补缺形态');
 for(const id of [10,13,172])assert.doesNotMatch(find(id).reason,/空缺|全家|家族已空/);
 assert.match(find(676).reason,/造型/);assert.match(find(664).reason,/花纹/);
 assert(rows.indexOf(find(66616))<rows.indexOf(find(664)));
 assert.equal(order(snap([676,664],[676,664]),[676,664,10])[0],10);
 const all=snap([664,665,...P.vivGroups.cn.flat(),676,...Array.from({length:9},(_,i)=>67601+i)]);
 for(const x of picks(all,[664,665,676]))assert.doesNotMatch(x.reason,/花纹|造型/);
 assert.equal(order(snap([16],[],{mons:[{i:17,s:1,borrowed:true},{i:18,s:1,u:'f:1'}]}),[16])[0],16);
});
test('same collection priority uses genuine rarity, weather, time and forward Mega potential',()=>{
 const s=snap();
 const pair=(a,b)=>order(s,[a,b])[0];
 assert.equal(pair(row(10,'夜间'),row(13,'天气限定')),13);
 assert.equal(pair(row(10),row(13,'昼夜限定')),13);
 assert.equal(pair(row(10,'天气限定'),row(83)),83);
 assert.equal(pair(row(10),row(16)),16);
 assert.equal(pair(row(276),row(83)),83);
 assert(!P.wildUses690(D,now)(134).mega);
 const q={items:[{at:100,formId:10,id:10,seed:'42:offline'}]};
 assert.deepEqual(order(s,[10,11,19],{},q),[19,11]);
 const skipped=P.setAutoPref({items:[]},s,{skip:[20126]});
 assert.deepEqual(order(s,[20126,16],{},skipped),[16]);
});
test('retired candy reservations cannot route or displace a catch. Keep a sighting for settlement',()=>{
 const s=snap(),base={at:29,id:10,formId:10,ci:0,nm:'Route 1',reg:'kanto',part:1,seed:'42:offline'};
 const old={...base,candy561:true,uid:'old',updatedAt:4};
 const valid={...base,requireCatch505:true,uid:'manual',updatedAt:1};
 const clean=items=>P.wildLockQueueNormalize({items},D.wild,s,old);
 assert.deepEqual(clean([old]).items,[]);
 assert.equal(clean([valid,old]).items[0].uid,'manual');
 assert.equal(P.wildLockNormalize(old,D.wild,s),null);
 assert(!P.wildLockQueueAdd({items:[]},old,D.wild,s).added);
 assert(P.wildPreflight505(old,s,D.wild,D.species,D.capture,now));
 assert.equal(clean([{...old,seenBattleAt:now,seenEnemy:10}]).items.length,0,'rewound');
 const seen=P.wildLockQueueNormalize({items:[{...old,seenBattleAt:now,seenEnemy:10}]},D.wild,{...s,wildN:30}).items[0];
 assert(seen?.seenBattleAt&&!seen.candy561&&seen.requireCatch505);
 assert.equal(P.wildDeadCandy561,undefined);
});
