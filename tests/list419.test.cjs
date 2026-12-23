'use strict';
const assert=require('node:assert/strict');
require('../chrome/grad-view403.js');
const {ranked419,gain419}=PCGraduateView;
const row=(i,gain,reward=0,s=0,extra={})=>({
  i,s,key:i+':'+s,keys:[i+':'+s],baseline:{score:10.98,reward:20},
  after:{gain,score:10.98+gain,reward,rainbow:0,team:[{i,s}],...extra}
});
const first={...row(1,.16,1),now:null,can:false,modeled:true,improves:false,paid:false};
const less={...row(1,.14,1,1),cost:{ok:false}};
const far=row(2,.4,-1),level=row(3,.19),weak=row(4,-.12),none=row(5,0);
const many=Array.from({length:10},(_,i)=>row(i+7,.08+i*.001));
const data=[none,far,level,weak,...many,less,first],unchanged=JSON.stringify(data);
const {top,rest,paid}=ranked419(data,false);
assert(paid);assert.equal(top.length,10);assert.equal(top[0],first);assert.equal(top[1],less);assert.equal(top[2],level);
assert.equal(rest.length,data.length-top.length);
assert([weak,none,far].every(x=>rest.includes(x)));
assert.equal(unchanged,JSON.stringify(data));
assert(!ranked419([level],false).paid);
assert.deepEqual(ranked419([none,weak,far],false).top,[]);
assert.deepEqual(ranked419([row(1,.1,1,0,{screen:true}),row(3,.2,2,0,{team:[]})],false).top,[]);
assert.equal(ranked419([row(4,.2,2,0,{rainbow:-1})],false).top.length,0);
const candy=[row(8,.5,23,0,{improves:true}),row(6,0,22),row(6,.42,20,1),row(7,-.2,20),row(10,.25,26,1,{improves:false}),row(15,.2,28,1,{delta:{rare:-1}})];
assert.deepEqual(ranked419(candy,true).top,candy.slice(0,3));
assert.equal(gain419(0,'层'),'持平');assert.equal(gain419(.16,'档'),'+0.16 档');
assert(!gain419(.001,'层').includes('+0 '));
assert.equal(gain419(.128,'档',11.006,11.134),'+0.12 档');
assert.equal(gain419(.16,'档',10.98,11.14),'+0.16 档');
console.log('PASS list419 ten positive rows, no lost rewards, stock independent, paired forms, manual tail');
