'use strict';
const assert=require('node:assert/strict');
global.self=global;require('./core');
let sum=0,squares=0,zero=0;
for(let i=0;i<8000;i++){
 const {coins}=PCP._csSlotEval((k,v,j)=>((Math.floor(i/20**j)%20)+.5)/20,1,0);
 sum+=coins;squares+=coins**2;zero+=coins===0;
}
assert.deepEqual([sum,squares,zero],[18485,1242951,5189]);
const s={money:625000,seed:{id:51,since:61},casino:{coins:11,sq:{'250x3':14}}};
const get=(balance,policy)=>PCP.casinoAnalyze({...s,money:balance},{tab:'slots',policy}).slots;
assert.equal(get(s.money,'split').portfolio.tokens.picks[0].mult,10);
assert.equal(get(s.money,'fast').portfolio.tokens.picks[0].mult,250);
const cache=new Map();
global.localStorage={getItem:k=>cache.get(k),setItem:(k,v)=>cache.set(k,v)};
const variance=p=>p.picks.reduce((x,m)=>x+m.steps*m.mult**2,0);
for(const n of [1,4,5,9,10,25,49,50,51,100,150,249,250,251,300,399,400,500,999,1000,2499,2500,10000,83200,90000]){
 const budget=n*2500+733;
 const full=get(budget,'fast').portfolio.tokens;
 for(const policy of ['split','10','50','100','fast']){
  const r=get(budget,policy),p=r.portfolio.tokens;
  assert.equal(r.bestPick.mult,p.picks[0].mult);
  assert.equal(p.cost,full.cost);assert.equal(p.out,full.out);
  assert.equal(p.picks.reduce((v,x)=>v+x.steps*x.mult*2500,0),p.cost);
  assert.equal(p.picks.reduce((v,x)=>v+x.coinsOut,0),p.out);
  assert.equal(p.picks.reduce((v,x)=>v+x.steps,0),p.turns);
  const cap=policy==='split'?Math.max(1,Math.min(100,n/10)):policy==='fast'?250:+policy;
  assert(p.picks.every(x=>x.mult<=cap));
  if(policy==='split'&&n===250)assert.equal(variance(p)*25,variance(full));
 }
}
const before=JSON.stringify(s),q=PCP.slotBudget212(s,s.money);
assert(PCP.slotDebit212(s,q));
PCP.setSlotPolicy213(s,'fast');
assert.equal(PCP.slotDebit212(s,q),null);
assert.equal(PCP.slotBudget212(s,s.money).picks[0].mult,250);
assert.equal(PCP.slotPolicy213({...s,seed:{id:12,since:61}}),'optimal');
assert.equal(JSON.stringify(s),before);
console.log('PASS 8000 public outcomes, 125 plans, equal EV, capped stake, owner and stale plan');
