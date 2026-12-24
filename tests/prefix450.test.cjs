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
console.log('PASS prefix450: 4→12, 12→32, storage round trip, foreign and unmarked prefixes');
