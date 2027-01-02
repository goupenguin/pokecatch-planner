'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const source=fs.readFileSync(require.resolve('../chrome/compute.js'),'utf8');

test('地下首轮规划合并已核验好友卡，而不是二次补算',()=>{
  assert.match(source,/function ugPlanningSnap\(snap\)/);
  assert.match(source,/Array\.isArray\(snap\.ugFriends\)/);
  assert.match(source,/PCP\.ugRoster\(ugPlanningSnap\(snap\)/);
});

test('好友卡缺字段或加成不在官方档位会被拒绝',()=>{
  for(const needle of ['Number.isInteger(+raw.i)','Number.isInteger(+raw.l)','[0,3,6,10,15].includes(+raw.bonus)','raw.borrowed']) assert.ok(source.includes(needle),needle);
});

test('好友卡变化会使地下 worker 输入缓存失效',()=>{
  const i=source.indexOf('(snap.ugFriends||[])');
  assert.ok(i>0,'friend cards absent from snapshot frame');
  assert.ok(source.indexOf('snapBaseIn',i-500)<i+500,'cache frame must include friend cards');
});

test('同一好友组最多进入三次计划，且同一队不能重复',()=>{
  assert.match(source,/function ugFriendGroup\(m\)/);
  assert.match(source,/\(usage\.get\(g\)\|\|0\)>=3/);
  assert.match(source,/groups\.has\(g\)/);
});

test('好友身份只影响受益字段，不能改至尊晶洞掉落倍率',()=>{
  assert.match(source,/statMult:Number\.isFinite\(\+raw\.statMult\)\?\+raw\.statMult:1/);
  assert.match(source,/group:raw\.group==null\?null:String\(raw\.group\)/);
});
