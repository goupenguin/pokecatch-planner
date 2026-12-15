// Compare identical gym replays with and without move reuse.
'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),vm=require('node:vm');
const dir=path.resolve(process.argv[2]||'chrome');
const code=f=>fs.readFileSync(path.join(dir,f),'utf8');
function runtime(cached){
 const ctx=vm.createContext({console,performance,CustomEvent,postMessage(){},setTimeout,clearTimeout,structuredClone});
 ctx.self=ctx;
 ctx.importScripts=(...files)=>files.forEach(f=>vm.runInContext(code(f),ctx,{filename:f}));
 const raw=code('worker.js');
 const clean=raw.replace('Game.pcpReplay123={objects:new WeakMap(),ids:new Map(),table:[]};','');
 assert.notEqual(clean,raw);
 vm.runInContext(cached?raw:clean,ctx);
 return ctx.PCC.verifyStory;
}
const a=runtime(false),b=runtime(true);
const D=require(path.join(dir,'data/story.json'));
let scenarios=0;
const examples=[[132,65,25,68,149,94],[445,130,6,376,3,9],[658,26,85,110,111,230]];
for(let ch=0;ch<D.chapters.length;ch+=3){
 const target=D.chapters[ch]?.gyms?.[0];if(!target)continue;
 const ids=examples[scenarios%examples.length];
 const mons=ids.map((i,j)=>({i,u:j+1,r:j%2,s:j%3===0,b:j%2?['tackle','growl']:[]}));
 const snap={dexCaught:ids,dexShiny:[ids[0]],story:{badges:[],chapter:ch,unlocked:ch}};
 const level=Math.max(...target.team.map(x=>x[1]));
 const lv=mons.map((m,i)=>Math.min(100,Math.max(5,level+i-5)));
 for(const auto of [true,false]){
  const args=[{...target,ch},snap,mons,lv,auto,.8,{n:12,offset:91100+ch*100}];
  const left=a(...args),right=b(...args);
  assert(left&&right);assert.equal(JSON.stringify(left),JSON.stringify(right),'chapter '+ch);
  scenarios++;
 }
}
assert(scenarios>=20);console.log('PASS cached vs live move selection',scenarios,'gym scenarios',scenarios*12,'trials per engine');
