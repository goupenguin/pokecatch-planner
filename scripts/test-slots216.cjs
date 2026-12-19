global.window=global;global.self=global;
const assert=require('node:assert/strict');
require('./old/core.js');const old=PCP.casinoAnalyze;
global.PCP={};require('./n/core.js');
let dist={},total=0;
for(let i=1;i<=10;i++)for(let money of [0,2500,25000,125000,625000,1000000,5000000,10000000]){
 const s={seed:{since:123456,id:'test'+i},money,casino:{sq:{'5x3':i},coins:i}};
 const opt={tab:'slots',compact:true},x=old(s,opt).slots.portfolio.tokens,b=PCP.slotBudget212(s,money);
 assert.equal(b?.out||0,x.out);if(!b)continue;
 assert.deepEqual(b.picks,x.picks);assert.equal(b.cost,x.cost);assert.equal(PCP.slotDebit212({...s,money:0},b),null);assert.equal(PCP.slotDebit212({...s,casino:{sq:{"5x3":i+1}}},b),null);assert.deepEqual(PCP.casinoAnalyze(s,opt).slots.portfolio.tokens.picks,b.picks);
 dist[b.picks[0].mult]=(dist[b.picks[0].mult]||0)+1;
 while(b.picks.length){
 const {m,key,cost}=PCP.slotDebit212(s,b);
 b.wait={m,key,coins:s.casino.coins};s.money-=cost;s.casino.coins+=PCP.slotWin164(s,m,b.sq[key]);s.casino.sq[key]=b.sq[key]+1;
 assert.equal(PCP.slotReceipt212(s,b,b),'ok');total++;
 }
 assert.equal(b.won,x.out);assert.ok(s.money>=0)
}
console.log(dist,total)
