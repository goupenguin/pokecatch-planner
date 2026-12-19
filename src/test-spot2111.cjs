// Public expectation, independently summed as survival probabilities.
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
global.self=global;require('./core.js');
const live=require('./data/live.json'),key='gengarite';
function estimate(dry,b,snap){
 const s={mega:{qb:{[key]:100},q:{[key]:500},qd:{[key]:dry}},stats:{battles:100+b,playMs:(100+b)*4000}};
 return PCP.spotForecast2111(live,key,s,PCP.stoneCheck(live,key,s),snap,4);
}
let last=0,cases=0;
for(let d=1;d<=233;d++){
 if(d>231)last=0; // A miss after a 100% roll cannot occur. Check these as independent corrupt counters.
 let survival=1,tail=0;
 for(let i=d;i<240;i++){
  survival*=Math.max(0,1-(.01+Math.max(0,i-33)*.005));
  tail+=survival;
 }
 for(let b=0;b<=15;b++){
  const p=estimate(d,b);
  assert(Math.abs(p.remaining-(15-b+15*tail))<1e-8);
  assert(p.progress>=last&&p.progress<100,JSON.stringify({d,b,last,p}));
  if(b===0&&d>1&&d<=231)assert.equal(p.progress,last);
  last=p.progress;cases++;
 }
}
assert.equal(estimate(23,7).seconds,1441);
assert.equal(estimate(34,7).rate,.015);
assert.equal(estimate(231,15).battles,0);
assert.equal(estimate(2,-1).progress,undefined);
const meter=PCP.stoneMeter108();
function observe(n,b,at,id=1){
 const s={seed:{id,since:1},team:[94],story:{chapter:4},mega:{qb:{[key]:b},q:{[key]:n}},readAt:at,battles:b};
 meter.sample(s,at);return s;
}
observe(22,85,1000);meter.moved('kanto','unova',2500,5000);
const shot=observe(23,100,76000);
const p=estimate(23,7,shot);
assert.equal(p.seconds,Math.ceil(p.remaining*5));
assert.match(p.detail,/含重进/);
assert(!estimate(23,7,{...shot,readAt:2000000}).observed);
assert(!estimate(23,7,observe(23,100,76000,2)).observed);
const src=fs.readFileSync(__dirname+'/app.js','utf8');
const card=new Function('PCP','SNAP','D','esc',src.slice(src.indexOf('function spotCard2111('),src.indexOf('function megaNextOf('))+';return spotBar2111(spotCard2111("gengarite"))');
const html=card(PCP,{...shot,mega:{...shot.mega,qd:{[key]:23}},battles:107},{live},String);
assert.match(html,/48.2%/);assert.match(html,/预计还需/);
for(const f of ['app','game','farm-worker'])assert(!fs.readFileSync(__dirname+'/'+f+'.js','utf8').includes('predictSpot('));
console.log('PASS',cases,'cooldowns including re-entry, current rates, full cycles, reset, trainer and card');
