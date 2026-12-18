global.self=global;require('./core.js');
const assert=require('assert/strict');
const budgets=[1000000,5000000,10000000,20000000,30000000],max=12000;
for(const id of [1,10,500,555,777]){
const seed={id,since:12345},coins=id%17,ledger={paid:300,cash:1234123,sales:11111,candy:55},casino={coins,sq:{'5x3':13},ledger};
// Public expectation, verified independently against every reel combination.
let total=0;
for(let i=0;i<8000;i++)total+=PCP._csSlotEval((k,v,j)=>((Math.floor(i/20**j)%20)+.5)/20,1,0).coins;
assert.equal(total,18485);
const a=Array.from({length:max+1},(_,u)=>Math.round(total*u/8000));
for(const money of budgets){
 const r=PCP.casinoAnalyze({seed,money,casino},{tab:'slots',lookahead:200}).slots.portfolio;
 let maxo=0,maxv=0;
 for(let i=0;i<=money/2500;i++){
  if(a[i]<0)continue;
  maxo=Math.max(maxo,a[i]);maxv=Math.max(maxv,5*Math.floor((coins%5+a[i])/5)*(ledger.cash+ledger.sales)-2500*i*ledger.paid);
 }
 assert.equal(maxo,r.tokens.out); assert.equal(Math.round(maxv/ledger.paid),r.net.net);assert(r.tokens.cost<=money&&r.net.cost<=money);
}
}
console.log("Exhaustive public EV passed 25 scenarios");
