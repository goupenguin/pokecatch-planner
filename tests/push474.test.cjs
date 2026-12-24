'use strict';
const assert=require('node:assert/strict');
global.self=global;require('../chrome/core.js');require('../chrome/push425.js');
const gem='it:gem:water.2',stone='it:fire-stone';
const push=(t,c,a=[])=>PCP.pushTable426({t,c,a});
const aim=(x,y=150,prev=null,t=4)=>PCP.pushAim474(push(t,[[x*10,y*10,gem]]),prev);
const first=aim(82),shift=aim(98,158,first,8);
assert(first.left&&first.green&&first.target<136);
assert.equal(shift.drift,16);assert(shift.target>first.target);
assert.equal(aim(98,158,first,14).drift,0);
assert.equal(aim(86,220).green,true);assert.equal(aim(131,205),null);
assert.equal(PCP.pushAim474(push(1,[],[[150,0,gem]])),null);
assert.equal(PCP.pushAim474(push(1,[[1210,450,'it:mega:alakazite']])),null);
assert.equal(PCP.pushAim474(push(5,[[860,1550,gem],[870,1650,gem]]),first).drift,0);
assert.equal(PCP.pushAim474(push(8,[[1070,1540,stone]]),first).drift,0);
assert.equal(PCP.pushAim474(push(0,[])),null);
for(const [g,s] of [[0,0],[1,0],[0,1],[1,1]]){
 const tiny=PCP.slim({trainer:{id:1,since:1},mons:[],casino:{push:{mc:7,tb:{t:1,c:[],a:[]}}},
    mega:{g:{alakazite:[0,g]},s:{alakazite:[s,0]}}}).casino.push;
 assert.equal(tiny.alakaziteNormal,!!g);assert.equal(tiny.alakaziteShiny,!!s);
 assert.equal(tiny.alakaziteDone,!!(g&&s));
}
// Independently enumerate 256 paths at each integer launch. The live
// scorer groups equal offsets and performs only 9 weighted reads per lane.
for(const items of [[{aim:106,weight:118}],[{aim:169,weight:77},{aim:140,weight:63}],[{aim:136,weight:100}]]){
 let best=-Infinity,want=0;
 for(let x=9;x<=263;x++){
  let value=0;
  for(let bits=0;bits<256;bits++){
   let p=x;for(let k=0;k<8;k++)p+=bits>>k&1?7:-7;
   if(p<7)p=14-p;else if(p>265)p=530-p;
   value+=(p>=24&&p<104||p>=168&&p<248?1:0)-.014*Math.max(0,Math.abs(p-136)-44)**2;
   for(const q of items)value+=q.weight*Math.max(0,1-Math.abs(p-q.aim)/42);
  }
  if(value>best+1e-7||Math.abs(value-best)<1e-7&&Math.abs(x-136)<Math.abs(want-136)){best=value;want=x}
 }
 assert.equal(PCP.lane474(items),want);
}
console.log('PASS four Mega states, board drift, blocked lanes, duplicate objects and 255 x 256 weighted search');
