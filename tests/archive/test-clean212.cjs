'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
global.self=global;
require('./core');require('./calc');
const snap={team:[1,2,3,4,5,6],seed:{id:10,since:4},mons:Array.from({length:8},(_,j)=>({i:j+1,u:j+1,w:'box',l:j===1?100:10,r:j===6?4:1}))};
const lines=[100,100,96,89,83,77],choose=s=>PCC.pilotPassengers162(s,lines,()=>true)?.changes[0]?.to;
assert.equal(choose(snap),7);
for(const edit of [{fav:true},{l:100},{l:5,w:'pension'},{w:'box',protected:true},{protected:false,fav:false,r:5},{r:4,l:60},{noEgg:true}]){
 Object.assign(snap.mons[7],edit);
 assert.equal(choose(snap),choose(structuredClone(snap)),JSON.stringify(edit));
}
console.log('PASS mutable passenger eligibility');
const game=fs.readFileSync(__dirname+'/game.js','utf8');
const makeClock=new Function(game.slice(game.indexOf('function makeClock212('),game.indexOf('const automation212='))+';return makeClock212')();
const timers=new Set(),trace=[];
let ver=0,t=0;
const clock=makeClock({setTimeout(fn,ms){const h={fn,at:t+ms};timers.add(h);return h},clearTimeout(h){timers.delete(h)}},()=>t,()=>ver);
function advance(){assert.equal(timers.size,1);const [h]=timers;timers.delete(h);t=h.at;h.fn()}
const w=clock.start('watch',100,()=>trace.push('watch')),a=clock.start('reset',100,()=>trace.push('stale'));
const b=clock.start('reset',100,()=>trace.push('reset'));clock.stop(a);
const l=clock.start('lock',100,()=>{ver++;trace.push('lock')});
advance();assert.deepEqual(trace,['lock','watch']);assert.equal(t,100);
advance();assert.equal(t,150);assert.deepEqual(trace,['lock','watch','reset']);
for(const h of [w,b,l])clock.stop(h);
assert.equal(timers.size,0);
const s={seed:{id:23,since:17},money:5000,casino:{sq:{'1x3':3,'5x3':0},coins:10}};
const plan={owner:PCP.ugOwner(s),picks:[{mult:1,steps:2}],sq:{...s.casino.sq},reserve:2500};
const act={wait:{m:1,key:'1x3',coins:10},turns:0,won:0};
let reads=0;PCP.slotWin164=()=>{reads++;return 7};
assert.equal(PCP.slotDebit212(s,plan).cost,2500);
assert.equal(PCP.slotDebit212({...s,money:4999},plan),null);
const receipt=()=>PCP.slotReceipt212(s,act,plan);
assert.equal(receipt(),'pending');s.casino.sq['1x3']=5;assert.equal(receipt(),'invalid');
assert.equal(reads,0);s.casino.sq['1x3']=4;assert.equal(receipt(),'invalid');
s.casino.coins=17;assert.equal(receipt(),'ok');assert.equal(receipt(),'invalid');
assert.equal(act.turns,1);assert.equal(plan.picks[0].steps,1);
console.log('PASS scheduler, stale handles, interruptions and receipt accounting');
