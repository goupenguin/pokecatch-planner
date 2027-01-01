'use strict';
const assert=require('node:assert/strict');
global.self=global.window=global;
require('../chrome/core.js');require('../chrome/calc.js');
const pace=PCP.throwPace845,time=PCP.catchTime845;
const record={scope:'local-a|boss|party|4',serial:325,tries:11,now:1000};
let h=pace(null,record);
assert.equal(h.ms,0,'a partial first interval is not a sample');
const sample=patch=>h=pace(h,Object.assign(record,patch));
sample({serial:326,tries:12,now:5000});
assert.equal(h.ms,0);
sample({now:17000}); // A loss does not consume a ball.
assert.equal(h.ms,0);
sample({serial:327,tries:13,now:25000});assert.equal(h.ms,20000);
sample({serial:328,tries:14,now:35000});assert.equal(h.ms,15000);
assert.equal(h.n,2);
const f={first:5,base:8,limit:2048};
const read=(more={})=>time(f,{now:37000,until:1e6,pace:h,steps:10,speed:4,...more});
assert.deepEqual([read().balls,read().ms,read().measured],[5,73000,2]);
assert.equal(read({until:110000}).balls,8,'fruit expires at the projected throw');
assert.equal(read({until:110001}).balls,5);
assert.equal(read({until:109999}).ms,118000);
assert.equal(read({pace:null}).ms,56000);
assert.equal(read({pace:null,speed:1}).ms,140000);
assert.equal(read({pace:null,speed:0}).ms,null);
assert.equal(read({pace:null,steps:NaN}).ms,null);
assert.equal(read({pace:null,steps:0}).ms,null);
assert.equal(read({paused:true}).ms,null);
assert.equal(time({first:0,base:0},{}),null);
assert.equal(time({...f,base:0},{now:1,until:3,steps:6,speed:4}),null);
const previous=h;
for(const patch of [{scope:'local-b'},{serial:330,tries:16},{serial:329},{tries:15},{now:50},{now:3600000}]){
  const next=pace(previous,{...record,...patch});
  assert.equal(next.ms,0,JSON.stringify(patch));
}
assert.equal(previous.ms,15000,'updates must not mutate the original history');
const daily={scope:'a/raid',serial:1,tries:1,now:100};
let d=pace(null,daily);
for(let i=2;i<18;i++)d=pace(d,{...daily,serial:i,tries:i,now:100+(i-1)*16000});
assert.equal(d.n,8);assert.equal(d.ms,16000);
assert.equal(time({first:1,base:1},{pace:d,now:d.at+7000}).ms,9000);
assert.equal(time({first:1,base:1},{pace:d,now:d.at+17000}).ms,0);
const trial={wins:4,n:8,meanWinSteps:10,lossSteps:20};
assert.equal(PCC.throwSteps845({trial,win:.5}),15,'include defeated battles');
for(const patch of [{wins:0},{lossSteps:undefined},{n:0},{meanWinSteps:0},{lossSteps:-1}]){
  assert.equal(PCC.throwSteps845({win:.5,trial:{...trial,...patch}}),null);
}
assert.equal(PCC.throwSteps845({win:1,trial:{wins:8,n:8,meanWinSteps:7}}),7);
console.log('PASS BOSS845 first partial, losses, 1x/4x, berry expiry, pity, account/team/serial breaks and no ETA without time evidence');
