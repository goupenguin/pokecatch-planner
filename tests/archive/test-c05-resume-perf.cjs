'use strict';
const assert=require('node:assert/strict'),fs=require('fs');
global.self=global;require('./core');require('./tower-engine');
const src=fs.readFileSync(__dirname+'/tower.js','utf8');
const unshared=src.replaceAll('null,live,session);','null,live,null);').replaceAll('null,null,session);','null,null,null);').replace('    const session=sessionC05(snap,week);','');
assert.notEqual(src,unshared);
const time=Date.parse('2026-12-17T12:00Z'),week='2026-12-14';
const Engine=createTowerEngine, e=Engine(Math,class extends Date{static now(){return time}});
const {Game:g,Tower:t,Adventure:a}=e;
const state=g.freshState();state.trainer={id:222,since:101};state.autoSwitch=true;state.lastTick=time;
state.mons=Array.from({length:721},(_,i)=>({uid:'mon'+i,id:i+1,level:i%3===0?100:85+i%15,rank:i%6,shiny:!!(i%2),ban:[]}));
for(let i=1;i<=721;i+=2)state.dex[i]={caught:1,shiny:true};
g.sandbox(state,()=>{a.ensure();t.newRun();t.run().floor=195;for(const m of t.run().mons.slice(26))m.hp=0;a.startTower(true);for(let i=0;i<5;i++)a.tick()});
Function(src)();const active=PCT.checkpoint184(state),snap=PCP.slim(state);
const paused=structuredClone(state);g.sandbox(paused,()=>a.leaveTower(true));paused.adv.event={raid:true};paused.adv.battle={turn:99,enemies:[{id:382,shiny:true,hp:100}]};
const live=PCT.checkpoint184(paused);
assert.equal(live.mode,'suspended');
assert.equal(live.adv,null);
const baseSnap={...snap,mons:snap.mons.slice(0,24)};
const scenarios=[['active',snap,active],['paused',snap,live],['fresh',baseSnap,null]];
const timings=[[],[]];
for(const [name,sp,point] of scenarios){
 let reference;
 for(let i=0;i<4;i++){
   const version=i%2, code=version?src:unshared;
   let builds=0;global.createTowerEngine=(...args)=>{builds++;return Engine(...args)};
   Function(code)();
   const cpu=process.cpuUsage(),at=performance.now();
   const res=PCT.compare184(sp,week,point);
   const used=process.cpuUsage(cpu);const ms=(used.user+used.system)/1e3;
   assert.equal(res.n,11);
   if(!reference)reference=res;else assert.deepEqual(res,reference,name+' seeded results');
   timings[version].push(ms);
   console.log(name,version?'shared':'isolated',builds,'engines',Math.round(ms),'CPU ms',Math.round(performance.now()-at),'elapsed',res.pairedFloors);
 }
}
global.createTowerEngine=Engine;
console.log('PASS exact paired floors and summaries',timings.map(a=>Math.round(a.reduce((s,v)=>s+v,0))));
