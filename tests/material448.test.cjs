'use strict';
const assert=require('node:assert/strict');
require('../chrome/calc.js');
require('../chrome/grad-view403.js');
const {ranked419,stock406}=global.PCGraduateView;
const data={species:{sp:{384:{t:['Dragon','Flying']}}}};
const C={gemKeys:i=>PCC.gemKeys(i,data),gemTier:PCC.gemTier,
  reserveRanks:(m,bag)=>PCC.reserveRanks(m,bag,data)};
const gemUsers=[0,1].map(s=>({i:384,s,r:4}));
const input={'exp-candy-xl':7,'taste-dry':11,'mystery-candy':2,gems:10};
const detail=snap=>stock406({input,gemUsers},snap,C,m=>m.s?'异色':'普通');
const snap={items:{'exp-candy-xl':3,'taste-dry':11},under:{gems:{
  'dragon:3':4,'flying:3':3,'dragon:2':99,'water:3':99}}};
const before=structuredClone(snap);
assert.deepEqual(detail(snap),[
  'XL 糖要 7，有 3，缺 4','蓝·涩要 11，有 11，够了','彩虹要 2，有 0，缺 2',
  '普通 · 龙或飞行传说宝石要 5，有 7，够了','异色 · 龙或飞行传说宝石要 5，有 2，缺 3']);
assert.deepEqual(snap,before);
assert.equal(detail({}).filter(s=>s.includes('还没读到库存')).length,5);
snap.under.gems['dragon:3']=0;
assert.match(detail(snap)[4],/有 0，缺 5$/);
snap.items['exp-candy-xl']=8;
assert.match(detail(snap)[0],/有 8，够了$/);
for(const candy of [true,false]){
  for(const rich of [false,true]){
    const rows=Array.from({length:12},(_,j)=>{
      const i=j+1,ok=rich===(i%2===0);
      return {i,s:0,keys:[i+':0'],paid:ok,cost:{ok},input:ok?{}:input,
        baseline:{reward:0},after:{team:[{i,s:0}],score:i,gain:i,reward:i,rainbow:0}};
    });
    const {top,rest}=ranked419(rows,candy);
    assert.deepEqual(top.map(x=>x.i),[12,11,10,9,8,7,6,5,4,3]);
    assert.deepEqual(rest.map(x=>x.i),[2,1]);
  }
}
console.log('PASS 47 ranking, inventory refresh, shared gems, missing stock, snapshot integrity');
