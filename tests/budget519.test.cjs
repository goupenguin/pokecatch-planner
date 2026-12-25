'use strict';
// Budget previews may reuse an affordable set. Never carry a simulated
// reserve, an outdated receipt, or altered picks into a real action.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const game=fs.readFileSync('chrome/game.js','utf8');
const section=(a,b)=>{const i=game.indexOf(a),j=game.indexOf(b,i);assert(i>=0&&j>i);return game.slice(i,j)};
global.self=global;
const kv=new Map();
global.localStorage={getItem:k=>kv.get(k),setItem:(k,v)=>kv.set(k,v)};
require('../chrome/core.js');
const ctx={PCP};
vm.runInNewContext(section('  function slotState484(','  // 0.6.32, 1,000 synthetic')+
 section('  const budgetMemo424=','  const recent217='),ctx);
let calls=0,checked=0;
const calc=PCP.slotBudget212;
PCP.slotBudget212=(...args)=>{calls++;return calc(...args)};
function check(s,b){
 const raw=calc(s,b),memo=ctx.budget424(s,b);
 assert.equal(JSON.stringify(memo),JSON.stringify(raw),'memo differs at '+s.money+' / '+b);
 if(memo)assert.equal(memo.reserve,s.money-b);
 checked++;
}
for(const id of [41,76]){
 const s={seed:{id,since:2019},money:0,casino:{coins:52,slotN:{spins:12,spent:125000,won:52},free:0,bonus:0,sq:{'1x3':10}}};
 for(const policy of ['fast','10','50','100','split','optimal']){
  assert(PCP.setSlotPolicy213(s,policy));
  for(const n of [2500,25000,100000,102500,997500,1000000,4567500]){
   for(const delta of [-1,0,1,2,99,2499,2500]){
    const b=n+delta;s.money=b+(delta+1)*7;
    check(s,b);
   }
  }
 }
 for(const c of [{bonus:1},{free:2},{coins:0},{sq:{'1x3':11}},{slotN:{spins:13,spent:127500,won:52}},{free:-1},{sq:{'1x3':null}}]){
   check({...s,casino:{...s.casino,...c}},4500012);
 }
 check({...s,lockOnly:true},4500012);check({...s,linkSide:'from'},4500012);
 check({...s,money:4500011},4500012);check({...s,money:4500011.1},4500011);
}
const s={seed:{id:42,since:2019},casino:{coins:8,free:0,bonus:0,sq:{'1x3':11}}};
const start=calls;
for(let i=0;i<100;i++)check({...s,money:4567000+3*i},4567000+i);
assert.equal(calls-start,1);
console.log('PASS',checked,'live reserves, first/last stakes, cutoffs, owners, ledgers and 100 previews -> 1 solve');
