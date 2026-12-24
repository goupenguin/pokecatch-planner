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
  const partial=P.lockSnapshot(state(9,'B',null,[receipt]));partial.seed=null;
  const waiting=P.wildLockQueueReconcile(queue,partial,world,null,{now});
  assert.equal(waiting.queue.items.length,2);
  assert.equal(waiting.rec.status,'hold');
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

test('79 weather, dex and berry state change the pool independently from shiny and throw checks',()=>{
  const rt={nm:'field',wild:1,pools:[[[16,1,3,3],[25,1,4,4]],[[7,1,5,5]]],cb:{'day|clear':0,'day|rain':1}};
  const W={tier:{25:2}},buffs={rare:{key:'nanab-berry',until:now+5000},dex:{key:'enigma-berry',until:now+5000}};
  const ctx=t=>P.wildBuffCtx({W,buffs,dexHere:{kanto:[25],johto:[16]},now:t});
  const choose=(reg,t,wx='clear')=>P.pickWildAt(()=>.49,7,P.wildPoolOf(rt,'day',wx,reg,t,ctx(t))).id;
  assert.equal(choose('kanto',now),16);
  assert.equal(choose('johto',now),25);
  assert.equal(choose('johto',now+5000),16);
  assert.equal(choose('johto',now,'rain'),7);
  const s=P.lockSnapshot({...state(7),buffs:{shiny:{key:'starf-berry',until:now+5000}}});
  const pace={owner:P.ugOwner(s),n:7,at:now,ms:2500};
  const R=(_,n)=>n===7?.3:n===8?.15:.05;
  const f=P.wildForecast(R,7,W,s,pace,now);
  assert.equal(f.cut,8);
  assert.deepEqual(f.hits(.4,3).map(x=>[x.at,x.rate]),[[7,.4],[8,.2],[9,.2]]);
  assert.deepEqual(f.hits(.2,2).map(x=>[x.at,x.rate]),[[9,.1],[10,.1]]);
  assert.equal(P.wildShinyBuff(s,now+5000),1);
  assert.equal(P.wildForecast(R,7,W,P.lockSnapshot(state(7,'B')),pace,now).timed,false);
});

test('81 repeated, skipped, rewound, cross-day and reloaded snapshots follow the observed counter',()=>{
  const meter=P.wildMeter();
  const read=(n,i,owner='A')=>meter.sample(P.lockSnapshot(state(n,owner)),now+i*3000);
  assert.equal(read(10,0),null);assert.equal(read(11,1),null);
  assert.equal(read(13,2).count,3);assert.equal(read(13,3).count,3);
  assert.equal(read(12,4),null);assert.equal(read(15,5,'B'),null);
  const make=(name,off)=>Object.assign((tag,n)=>(n+off)%4===0?.01:.99,{_seedTag:'mock-'+name});
  for(const [name,off,n] of [['A',0,7],['A',0,9],['A',0,9],['A',0,8],['B',1,8],['A',0,14]]){
    const R=make(name,off),fresh=(...args)=>R(...args);
    assert.deepEqual(P.predictWildShinies(R,n,.1,4),P.predictWildShinies(fresh,n,.1,4));
  }
  const nodes=[{name:'field',type:'wild'},{name:'field',type:'wild',roamer:true},{type:'gym'},{name:'field',type:'wild'}];
  const c={...chapter,routes:[{nm:'field',wild:3,pool:[{id:16,w:1,min:2,max:2}]}]};
  assert.deepEqual(P.upcomingWildNodes(make('A',0),7,nodes,0,c,'day',()=>null,.1,3,{}).map(x=>[x.at,x.shiny]),[[7,false],[8,true]]);
});
