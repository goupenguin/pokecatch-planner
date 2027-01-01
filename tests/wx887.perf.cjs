'use strict';
// Synthetic trainer. Separate first use, unchanged views and a changed sky.
const assert=require('node:assert/strict');
global.self=global;require('../chrome/core.js');require('../chrome/reminders.js');
const d=Object.fromEntries(['mega','route','wild','live'].map(k=>[k,require('../chrome/data/'+k+'.json')]));
const now=Date.parse('2027-01-02T10:12:00+08:00');
const snap={seed:{id:1,since:1},story:{unlocked:101,chapter:31},roam:{megaThrough:101},mega:{g:{},s:{}},
  mons:Array.from({length:1500},(_,i)=>({i:i%605+1,u:i+1,x:i*10,s:i%3===0,l:80,r:2}))};
const timing=fn=>{const start=performance.now();fn();return performance.now()-start};
const mid=a=>a.sort((a,b)=>a-b)[Math.floor(a.length/2)];
const pick=()=>PCP.stoneCalendar(d,snap,now);
const baseline=pick(),rows=c=>c.slots.map(x=>[x.stone.k,x.s,x.e,x.ci,x.raid]);
const expected=rows(baseline);
const cold=[],hot=[],sky=[],alarms=[];
const per=1500;
for(let i=0;i<11;i++){
  PCP.stoneCalendar(d,snap,now+3600000);
  let a;
  cold.push(timing(()=>{a=pick()}));
  assert.deepEqual(rows(a),expected);
  hot.push(timing(()=>{
    for(let j=0;j<per;j++){
      snap.money=j;snap.wildN=j;snap.mons[j].x++;snap.readAt=now+j;
      assert.equal(pick(),a);
    }
  })/per);
  let n;
  alarms.push(timing(()=>{n=PCR.events(snap,{on:{mega:true}},d,now).filter(e=>e.kind==='mega').length}));
  assert(n>0);
  snap.roam.at={245:{ch:31,until:now+77*1000}};
  let b;sky.push(timing(()=>{b=pick()}));
  assert.notEqual(a,b);
  assert(b.slots.some(w=>w.stone.k==='swampertite'&&w.ci===31&&w.s<=now&&w.e>now));
  delete snap.roam.at;
}
console.log('PASS 11 cold,',11*per,'unrelated saves,',baseline.slots.length,'identical slots. Median ms',JSON.stringify({
  cold:mid(cold),warm:mid(hot),changedWeather:mid(sky),events:mid(alarms)
}));
