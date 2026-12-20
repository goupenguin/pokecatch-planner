'use strict';
// The 24-member example is a family-filter regression, never a cap.
const assert=require('node:assert/strict');
global.self=global;
require('./tower');
const lastTick=Date.parse('2026-12-17T12:00Z'),week=PCT.weekKey(lastTick);
for(const n of [24,25,31]){
  const ids=[49317,49316,...Array.from({length:n-2},(_,i)=>i+1)];
  const mons=ids.map((i,j)=>({i,u:j+1,l:100,r:5,s:true,w:'box'}));
  const s={mons,lastTick,autoSwitch:true,towerInput:{chapter:100,unlocked:101}};
  const before=JSON.stringify(s);
  const r=PCT.run(s,week,1);
  assert.equal(r.roster.length,n-1);
  assert.equal(r.roster.filter(u=>u===1||u===2).length,1);
  assert.equal(new Set(r.roster.map(u=>PCT.group184(ids[u-1]))).size,n-1);
  assert.equal(r.team.length,6);
  assert.equal(new Set(r.team).size,6);
  assert(r.team.every(u=>r.roster.includes(u)));
  assert.equal(JSON.stringify(s),before);
  assert(r.entered.every(([u,f])=>r.roster.includes(u)&&Number.isInteger(f)&&f>0));
}
console.log('PASS tower input 24/25/31, alternate forms, six active and unchanged input');
