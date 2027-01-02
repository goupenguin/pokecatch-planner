// Exercise the live pre-dispatch guard independently of team recommendation caches.
'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm');
const src=require('node:fs').readFileSync(require.resolve('../chrome/game.js'),'utf8');
function section(start,end){
  const i=src.indexOf(start),j=src.indexOf(end,i+1);
  assert(i>=0&&j>i,start);
  return src.slice(i,j);
}
const ctx={PCP:{ugOwner:s=>s.owner},tabOwner:{failed:false,other:()=>false},
  pilot7:{owner:'A',end:200,on:false,objective:'auto'},Date:{now:()=>100}};
vm.runInNewContext('let activeShift216;'+section('activeShift216=s=>','candyOwns166=')+
  section('function guardShift874(', 'function check8(')+section('function leaseReason874(', 'function teamBlock216('),ctx);
const s={owner:'A',team:[1,2,3,4,5,6]};
const rows=[{team:[7,8,9]},{team:[10,11,'6']}];
ctx.guardShift874(s,rows);
ctx.pilot7.on=true;
assert.throws(()=>ctx.guardShift874(s,rows),/冲突/);
ctx.guardShift874(s,rows.slice(0,1));
s.team[0]='7';
assert.throws(()=>ctx.guardShift874(s,rows.slice(0,1)),/冲突/);
s.team[1]=7;
assert.throws(()=>ctx.guardShift874(s,rows),/缺员/);
ctx.pilot7.end=100;
ctx.guardShift874(s,rows);
assert.match(ctx.leaseReason874(),/待确认/);
ctx.tabOwner.other=()=>true;
assert.match(ctx.leaseReason874(),/其他标签页/);
ctx.tabOwner.failed=true;
assert.match(ctx.leaseReason874(),/存储/);
console.log('PASS live shift changes, late lead/passenger conflict, duplicate slots, expiry and lease reasons');
