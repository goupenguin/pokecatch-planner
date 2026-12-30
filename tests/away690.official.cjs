'use strict';
const assert=require('node:assert/strict');
global.window=global.self=global;
for(const f of ['combat-core569','core','calc'])require('../chrome/'+f+'.js');
const {official,worker,verify}=require('./boss677.official.cjs');
const {make,cold,ids}=official();
let cases=0,events=0,hits=0,balls=0;
for(const id of ids){
 for(const chroma of [false,true]){
  const predict=worker();
  for(const step of [0,2,5]){
   const x=make({id,chroma,step,variant:step%2,tries:step===2?820:0});
   if(step===2&&chroma&&x.adv.battle)x.adv.battle.enemies[0].hp=1;
   if(step)x.buffs.capture={key:step===2?'golden-razz-berry':'razz-berry',until:x.lastTick+(step===2?12000:257600)};
   const minutes=step===5?10:5;
   const raw=JSON.stringify(x),anchor=x.lastTick-[35,70,210,335,445,1500][step];
   const expected=cold(raw,minutes*60000,true,anchor);
   const actual=predict(raw,minutes,false,true,true,anchor);
   verify(expected,actual,id+' '+step+' '+chroma);
   events+=actual.events.length;cases++;balls+=actual.balls;hits+=+(actual.elapsed!==null);
   assert.equal(raw,JSON.stringify(x));
  }
 }
}
const run=worker(),input=make({id:150,tries:820}),raw=JSON.stringify(input);
for(const when of [0,NaN,1,input.lastTick+1])assert.throws(()=>run(raw,5,false,false,true,when));
const before=run(raw,5,false,true,true);run(raw,5,false,false,true,input.lastTick-100);
assert.deepEqual(run(raw,5,false,true,true),before);
console.log('PASS AWAY690 warm return',ids.length,'zones',cases,'cases',events,'events',balls,'balls',hits,'hits');
