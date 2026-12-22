'use strict';
const assert=require('node:assert/strict'),fs=require('fs');
require('./tower-engine');
const raw=createTowerEngine, code=fs.readFileSync(__dirname+'/tower.js','utf8');
const week='2026-12-14',lastTick=Date.parse('2026-12-17T12:00Z');
let engine;global.createTowerEngine=(...args)=>(engine=raw(...args));Function(code)();
const snap={lastTick,towerInput:{chapter:100,unlocked:101},autoSwitch:true,dexShiny:[1,2,3],mons:[
  {u:'fairy',i:49317,l:100,r:5,s:1,w:'box'},
  {u:'steel',i:49316,l:100,r:5,s:1,w:'box'},
  {u:'flower',i:67101,l:100,r:5,w:'box'},
  {u:'lion',i:66801,l:100,r:5,w:'box'},
  {u:'bench',i:6,l:100,r:5,w:'pension'}]};
const result=PCT.run(snap,week,1);
assert.ok(result.roster.includes('fairy')||result.roster.includes('steel'));
assert.equal(result.roster.filter(x=>x==='fairy'||x==='steel').length,1);
assert.equal(PCT.group184(49317),493);
assert.equal(engine.Game.DEX[49317].types[0],'fairy');
assert.equal(engine.Game.DEX[49317].learnAll.at(-1)[1],'judgment-fairy');
assert.ok(engine.Game.DEX[67101].learnAll.some(x=>x[1]==='moonblast'));
assert.ok(engine.Game.DEX[66801].learnAll.some(x=>x[1]==='heat-wave'));
const changed={...snap,mons:snap.mons.map(m=>m.u==='bench'?{...m,s:1}:m)};
assert.notEqual(PCT.signature(snap),PCT.signature(changed));
const many={...snap,mons:Array.from({length:100},(_,i)=>({u:'m'+i,i:i+1,l:100,r:i%6,s:i%2,w:'box'}))};
const batched=PCT.plan(many,week,2.5,5);
const isolated=code.replace('    cacheStats252(Game);','').replace('session||=sessionC05(snap,week)','null');
Function(isolated)();const plain=PCT.plan(many,week,2.5,5);
assert.deepEqual(batched.floors,plain.floors);
assert.deepEqual(batched.milestones,plain.milestones);
assert.equal(batched.max,Math.max(...batched.floors));
console.log('PASS fairy form, form skills, shiny reserve cache invalidation, batch/stat cache exact parity, milestone evidence');
