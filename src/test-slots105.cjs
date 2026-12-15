global.self=global;require('./core.js');
const assert=require('assert/strict');
const budgets=[1000000,5000000,10000000,20000000,30000000],max=12000;
for(const id of [1,10,500,555,777]){
const seed={id,since:12345},coins=id%17,ledger={paid:300,cash:1234123,sales:11111,candy:55},casino={coins,sq:{'5x3':13},ledger};
const R=PCP.mkRoll([24348,41597,15337,49222],seed.since,id);
let a=new Int32Array(max+1).fill(-1); a[0]=0;
for(const mult of [1,5,10,50,100,250]){
 let b=a.slice(),sum=0;
 for(let t=1;t<=200;t++){
  sum+=PCP._csSlotEval(R,mult,(casino.sq[mult+'x3']||0)+t-1).coins;
  for(let i=0;i<=max-t*mult;i++)if(a[i]>=0)b[i+t*mult]=Math.max(b[i+t*mult],a[i]+sum);
 }
 a=b;
}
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
console.log("Independent DP passed 25 scenarios");
