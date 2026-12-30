'use strict';
// Synthetic only. Exercise the worker after the message boundary, independently
// of the caller's storage lookup. No dependency on a particular signature field.
global.self=global;
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
require('../chrome/core.js');require('../chrome/cf.js');
const e=vm.createContext(vm.constants.DONT_CONTEXTIFY);
const load=f=>vm.runInContext(fs.readFileSync(path.join(__dirname,'../chrome',f),'utf8'),e,{filename:f});
Object.assign(e,{self:e,onmessage:null,CustomEvent,structuredClone,performance,console,importScripts:(...files)=>files.forEach(load)});
load('candy-worker.js');
const mons=[6,9,3,25,94,130].map((i,j)=>({u:'mock'+j,i,l:92,r:4,s:j%2,b:[],taste:{up:{spa:12},h:'atk'}}));
const day='2026-12-23',type='water',snap={seed:{id:7,since:1},mons,autoSwitch:true,
  story:{chapter:100,unlocked:101,badges:['Maître Kalos']},dexCaught:[],dexShiny:[]};
const input=(n=12,prefix)=>PCF.experiment414(snap,mons,day,type,n,prefix);
const adventure=vm.runInContext('Adventure',e),start=adventure.startTower;
let trials=0;
adventure.startTower=function(...args){trials++;return start.apply(this,args)};
function run(q){
  trials=0;
  const chunks=[];
  e.postMessage=x=>chunks.push(structuredClone(x));
  e.onmessage({data:{experiment:structuredClone(q)}});
  const result=chunks.pop();
  assert.ok(result&&!result.err,'worker failed');
  return {result,trials,chunks};
}
const base=run(input()),full=run(input(32));
assert.equal(base.trials,12);assert.equal(full.trials,32);
const saved={},cp=PCF.replay404(snap,mons,day,type,32,{set:row=>Object.assign(saved,structuredClone(row))});
assert.ok(cp.record(base.chunks[0]));
const partial=structuredClone(cp.prefix);
assert.equal(partial.floors.length,4);
assert.ok(cp.record(base.result));
const restored=PCF.replay404(snap,mons,day,type,32);
assert.equal(restored.load(saved),12);
const errors=[];
function check(label,q,reference,expected){
  const {result,trials}=run(q);
  const diff=['floors','receipts'].filter(k=>!require('node:util').isDeepStrictEqual(result[k],reference[k]));
  if(trials!==expected||diff.length)errors.push(label+' ran '+trials+'/'+expected+', changed '+(diff.join(',')||'nothing'));
}
check('partial',input(12,partial),base.result,8);
for(const [name,prefix] of [['worker',base.result],['record',cp.prefix],['load',restored.prefix]])
  check(name,input(32,prefix),full.result,20);
const changed=mons.map(m=>({...m,l:5}));
for(const [name,patch] of [
  ['lineup',{mons:changed}],['order',{mons:[...mons].reverse(),team:[...input().team].reverse()}],
  ['day',{day:'2026-12-24'}],['type',{type:'dragon'}],['switch',{autoSwitch:false}],
  ['owner',{seed:{id:8,since:1}}],['dex',{dexShiny:[6]}]
]){
  const q={...input(),...patch};
  check(name,{...q,prefix404:partial},run(q).result,12);
}
check('unmarked',input(12,{floors:partial.floors,receipts:partial.receipts}),base.result,12);
assert.deepEqual(errors,[]);
// One account, one ordered six. A 256-trial manual comparison consumes only
// the 224 trials missing from its 32-trial record. Reopening costs no trials.
const manual=PCF.replay404(snap,mons,day,type,256,{set:o=>Object.assign(saved,structuredClone(o))});
assert(manual.record(full.result));
const cached=PCF.replay404(snap,mons,day,type,256,{set:o=>Object.assign(saved,structuredClone(o))});
assert.equal(cached.load(saved),32);
const later=run(input(256,cached.prefix)),direct=run(input(256));
assert.equal(later.trials,224);assert.equal(direct.trials,256);
for(const key of ['floors','receipts','doubles'])assert.deepEqual(later.result[key],direct.result[key]);
assert(cached.record(later.result));
for(const n of [12,32,256]){
  const row=PCF.replay404(snap,mons,day,type,n);
  assert.equal(row.load(saved),n);
  const measured=row.settled||PCF.settle314(mons,row.prefix,n);
  assert.deepEqual(measured.floors,direct.result.floors.slice(0,n));
  assert.deepEqual(row.prefix.receipts,direct.result.receipts.slice(0,n));
}
const key=(s=snap,t=mons,d=day,a=type)=>PCF.replay404(s,t,d,a,32).name;
assert.equal(key({...snap,readAt:22,money:333},mons.map(m=>({...m,x:2098}))),cached.name);
for(const update of [{seed:{id:99,since:1}},{seed:{id:7,since:2}},{buddy:mons[0].u},
  {story:{...snap.story,unlocked:47}},{dexCaught:[6]},{dexShiny:[6]}]){
  assert.notEqual(key({...snap,...update}),cached.name);
}
assert.notEqual(key(snap,mons,day,'steel'),cached.name);
assert.notEqual(key(snap,mons,'2026-12-24'),cached.name);
assert.notEqual(key(snap,mons.slice().reverse()),cached.name);
for(const change of [{l:93},{r:5},{s:1},{b:['test']},{taste:{h:'spe',up:{spa:12}}},{taste:{h:'atk',up:{spa:13}}}]){
  assert.notEqual(key(snap,mons.with(0,{...mons[0],...change})),cached.name);
}
console.log('PASS CF725 32 + 224 = 256, all receipts and doubles, 12/32/256 warm, day/owner/theme/difficulty/buddy/dex/team changes');
console.log('PASS prefix450: 4→12, 12→32, storage round trip, foreign and unmarked prefixes');
