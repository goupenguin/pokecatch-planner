'use strict';
// Synthetic weekly queues, ordered collection and changing pools.
const assert=require('node:assert/strict');
global.self=global;
require('../chrome/core.js');require('../chrome/tower.js');
const data=require('../chrome/data/rewards.json'),names=Object.keys(data.by);
const all=names.flatMap(k=>data.by[k].eggs);
const week='2026-12-28',old='2026-12-21';
const draw=(s,p)=>PCP.rewards174(s,p,data,week);
const held=id=>({i:id,s:true,reg:data.home[id]});
const state=i=>({seed:{since:5,id:1000+i},story:{unlocked:101,chapter:95},travelTo:names,mons:[]});
const keys=()=>[old,week].flatMap(w=>data.floors.map(f=>({w,f})));
let rows=0;
for(let i=0;i<1000;i++){
  const s=state(i),p={eggs:keys(),paid:{[week]:200},trades:[[4,'kanto']]};
  s.mons=all.filter((_,j)=>(j*7+i)%11<i%10).map(held);
  if(i%4===2)s.towerInput={to:names[i%6]};
  if(i%4===3){s.story.unlocked=47;s.story.chapter=35;s.travelTo=names.slice(0,3)}
  const init=JSON.stringify([s,p]),ref=draw(s,p);
  assert.equal(init,JSON.stringify([s,p]));
  for(const x of ref){
    const head=draw(s,p)[0];
    assert.equal(head.id,x.chainId);assert.equal(head.size,x.chainSize);
    assert.equal(head.w,x.w);assert.equal(head.f,x.f);assert(x.waiting);
    assert.equal(head.catchUp,false);
    s.mons.push(held(head.id));p.eggs.shift();rows++;
  }
  assert.deepEqual(draw(s,p),[]);
}
const s=state(1);
s.mons=all.filter(id=>id!==233&&id!==474&&id!==1).map(held);
const p={eggs:keys(),paid:{[week]:200}};
const first=draw(s,p);
assert.deepEqual(first.map(r=>r.chainSize),[3,first[0].id===1?2:1,1,0,0,0]);
for(const row of first.slice(0,3)){
  assert.equal(row.chainId,draw(s,p)[0].id);
  p.eggs.shift();s.mons.push(held(row.chainId));
}
assert.equal(draw(s,p)[1].chainId,null,'do not invent retention for duplicates');
const weekly=PCT.week477(week,{bestWeek:week,bestFloor:150},80,150);
assert.equal(weekly.catchUp.eggs,2);assert.match(weekly.rewardText,/待补发.*补发后通关 80 层预计新增 0BP.*比 150 层 0BP/);
assert.equal(PCT.week477(week,{bestWeek:week,bestFloor:150,paid:{[week]:80}},200).catchUp.eggs,1);
assert.equal(PCT.week477(week,{bestWeek:old,bestFloor:200},80).catchUp.eggs,0);
console.log('PASS',rows,'sequential ID/size checks, same family, held, link sides, fallback, weekly summary');
