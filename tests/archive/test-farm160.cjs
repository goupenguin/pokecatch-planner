'use strict';
const assert=require('node:assert/strict');
global.self=global;
for(const f of ['core','calc','farm150'])require('./'+f+'.js');
const f=PCFarm150;
for(const level of [77,80]){
 const t=f.target(level);
 assert.equal(t.count,level===77?55:52);
 assert.deepEqual(t.xp,t.lines.map((l,i)=>PCC.candyXpTo({l:5,r:i+1},l,{cap:100,mult:1.35})));
}
assert.equal(f.daily.length,36);
assert.equal(f.cycleDay('2027-01-03'),0);
assert.equal(f.cycleDay('2026-12-15'),17);
assert.equal(f.cycleDay(null),null);
for(const h of [12,22]){
 const a=f.daily.filter(r=>r.h===h);
 assert.equal(new Set(a.map(x=>x.type)).size,18);
 assert.equal(a[0].type,'poison');
 for(let d=0;d<18;d++){
  const rows=f.phaseRows(new Date(Date.UTC(2026,11,16+d)).toISOString().slice(0,10),h);
  assert.equal(rows.find(r=>r.ch===101).day,d);
  assert.equal(new Set(rows.map(r=>r.ch)).size,rows.length);
  for(const rare of [0,2,7,10,20,40]){
   const {list}=f.rank({spent:1000,rare,big:10},rows);
   assert(list.every(r=>r.full<=r.ready&&r.full<=r.finish));
   const b=f.mix(list,true);
   assert(b.score>=list[0].full-1e-9);
   for(const x of list)for(const y of list)for(let i=0;i<=100;i++)
     assert(b.score>=Math.min(i*x.ready+(100-i)*y.ready,i*x.finish+(100-i)*y.finish)/100-1e-9);
  }
 }
}
const sample=(coins,out,got,items={},id=5)=>f.meter({seed:{id,since:2},money:100,items,casino:{coins,meter160:{out,in:got,battles:12}}});
const a=sample(1300,100,0),b=sample(400,1100,100,{'exp-candy-s':4,'rare-candy':10,'berry-oran':2,'water-stone':1,'metal-coat':1});
assert.deepEqual(f.measure(a,b),{s:4,m:0,xl:0,big:0,rare:10,spent:1000,back:100,sale:151000});
for(const change of [{owner:'other'},{battles:13},{other:'slot'},{coins:410}])assert(f.measure(a,{...b,...change}).err);
assert(!f.results({spent:1000,rare:2},101).includes('NaN'));
assert(!f.results({},29).includes('卡洛斯'));
console.log('PASS five ranks, 36 rotations, matching receipts and resource allocation');
