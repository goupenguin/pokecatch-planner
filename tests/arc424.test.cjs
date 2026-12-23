'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),vm=require('node:vm');
const file=fs.readFileSync('chrome/game.js','utf8');
global.self=global;
const bank=new Map();
global.localStorage={getItem:k=>bank.get(k),setItem:(k,v)=>bank.set(k,v)};
require('../chrome/core.js');
function part(a,b){const i=file.indexOf(a),j=file.indexOf(b,i);assert(i>=0&&j>i,a);return file.slice(i,j)}
const code=part('  function batches222(','  function pending224(')+part('  const budgetMemo424=','  function wait217(');
function solver(withMemo){
  const env={PCP,rate217:()=>294,hourly217:()=>0};
  vm.runInNewContext(code+(withMemo?'':'\nbudget424=(s,b)=>PCP.slotBudget212(s,b);'),env);
  return env.select217;
}
const cached=solver(true),reference=solver(false);
let n=0;
for(const id of [21,75])for(const budget of [2499,2500,130000,372500,1200000]){
  const s={money:budget+3750,casino:{sq:{'1x3':id,'250x3':11},coins:12},seed:{since:111,id}};
  for(const policy of ['optimal','fast','10','50','100','split']){
    assert(PCP.setSlotPolicy213(s,policy));
    for(const [mode,balls,loop] of [['quick',false,false],['full',true,false],['quick',true,true],['value',true,true]]){
      const args=[s,budget,mode,balls,loop],ref=JSON.stringify(reference(...args)),result=cached(...args);
      assert.equal(JSON.stringify(result),ref);
      if(result){result.sq['1x3']++;result.picks.shift()}
      assert.equal(JSON.stringify(cached(...args)),ref,'active play changed a preview');
      n++;
    }
  }
}
console.log('PASS',n,'slot plans and replay isolation, 2 owners, 6 policies');
