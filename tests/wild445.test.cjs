'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
global.self=global;
require('../chrome/core.js');
const P=global.PCP;
const now=Date.parse('2026-12-24T22:59:55Z'); // Winter game-day rollover in 5 seconds.
const makeTrainer=x=>({id:'mock-'+x});
const chapter={i:0,reg:'kanto',label:'A',routes:[{nm:'field',wild:4}]};
const world={ch:[chapter]};
const lock={id:25,ci:0,nm:'field',part:1,at:7};
function state(wildN,owner='A',battle=null,mons=[]){
  return {trainer:makeTrainer(owner),wildN,mons,stats:{battles:300},
    adv:{chapter:1,unlocked:1,nodes:[{name:'road',type:'wild'}],battle}};
}
const battle={kind:'wild',wk:7,enemies:[{id:16}]};
const receipt={id:25,shiny:true,wk:8,uid:'mock'};

test('79/81 only the latest pending map encounter can be rewound',()=>{
  const guide=n=>P.wildLockGuide(lock,P.lockSnapshot(state(n,'A',battle)),chapter,now);
  assert.equal(guide(8).rescue,true);
  assert.equal(guide(9).state,'passed');
  assert.equal(guide(20).state,'passed');
  const restart=P.wildLockGuide(lock,P.lockSnapshot(state(7)),chapter,now);
  assert.equal(restart.state,'switch');
  assert.equal(restart.eff,1);
});

test('81 a matching later receipt must belong to the trainer who booked it',()=>{
  const source=P.lockSnapshot(state(5));
  const queue=P.wildLockQueueNormalize([lock,{...lock,at:8}],world,source);
  const read=(name,mon=receipt)=>P.wildLockQueueReconcile(queue,P.lockSnapshot(state(9,name,null,[mon])),world,null,{now});
  assert.equal(read('A').settledLater.length,1);
  assert.equal(read('A',{...receipt,ot:'foreign'}).settledLater.length,0);
  const other=read('B');
  assert.equal(other.settledLater.length,0);
  assert.equal(other.settled.length,0);
  assert.equal(other.missed.length,2);
  assert.ok(other.missed.every(x=>x.reason.includes('其他训练家')));
});

test('81 unread counters and unarmed locks must not turn into encounter zero',()=>{
  for(const pack of [P.lockSnapshot,P.slim]){
    for(const n of [null,undefined,false,'',-1,1.5,'7',Number.MAX_SAFE_INTEGER+1])
      assert.equal(pack(state(n)).wildN,null);
    assert.equal(pack(state(0)).wildN,0);
  }
  const blank=P.wildLockNormalize({...lock,at:0},world);
  assert.equal(P.wildLockNormalize(blank,world).armedWildN,null);
  assert.equal(P.wildLockNormalize({...blank,armedWildN:0},world).armedWildN,0);
});

test('79 an encounter alone is not a throw or a capture receipt',()=>{
  const raw=state(8,'A',{...battle,enemies:[{id:25,shiny:true}]});
  raw.adv.chapter=0;raw.adv.nodes[0].name='field';
  const seen=P.wildLockReconcile(lock,P.lockSnapshot(raw),world,null,{now});
  assert.equal(seen.status,'encountered');
  assert.equal(seen.blockManualReset,true);
  raw.adv.battle=null;
  const check=(items,patch=seen.lockPatch)=>P.wildLockReconcile({...lock,...patch},P.lockSnapshot({...raw,mons:items}),world,null,{now});
  assert.equal(check([]).outcome,'uncaught');
  assert.equal(check([],{armedWildN:7}).outcome,'pending');
  assert.equal(check([receipt]).outcome,'uncaught');
  assert.equal(check([{...receipt,wk:7,ot:'foreign'}]).outcome,'uncaught');
  assert.equal(check([{...receipt,wk:7}]).outcome,'caught');
  assert.equal(P.lockSnapshot({...raw,adv:{...raw.adv,capture:{on:false}}}).huntCapture,false);
  assert.equal(P.lockSnapshot({...raw,adv:{...raw.adv,capture:{on:true,shiny:false}}}).huntCapture,false);
});
