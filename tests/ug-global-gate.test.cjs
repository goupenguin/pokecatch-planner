'use strict';
const assert=require('node:assert/strict');
global.self=global.window=global;
global.PCP={inputHash:x=>String(x)};
require('../chrome/joint-loans.js');

const pools=[[
  {team:['a','b','c'],group:'',gain:0,floors:0,loot:0,retained:true},
  {team:['a','b','d'],group:'',gain:100,floors:20,loot:30,retained:false},
  {team:['a','b','f:friend:x'],group:'friend',gain:100,floors:20,loot:30,retained:false}
]];

for(const opts of [null,{priorityGroups:['friend']}]){
  const tie=PCP.jointLoans535(pools,{},opts);
  assert.equal(tie.borrow,0);
  assert.equal(tie.gain,100);
  for(const gain of [99,101]){
    const live=structuredClone(pools);
    live[0][2].gain=gain;
    const result=PCP.jointLoans535(live,{},opts);
    assert.equal(result.gain,Math.max(100,gain));
    assert.equal(result.borrow,+(gain>100));
  }
}
console.log('PASS underground owned fallback cannot be overridden by a legacy preferred lender');

// End-to-end batch solve: the gate must compare the complete batch, not each bay.
const mk=(name,gain,group='')=>({
  team:group?[`f:${name}:loan`,`${name}:b`,`${name}:c`]:[`${name}:a`,`${name}:b`,`${name}:c`],
  group,gain,floors:0,loot:0,retained:gain===0
});
const batchPools=[
  [mk('A',10),mk('A-own',11),mk('A-friend',20,'friend')],
  [mk('B',10),mk('B-own',11),mk('B-friend',20,'friend')]
];
const batch=PCP.jointLoans535(batchPools,{});
assert.equal(PCP.jointLoans535(batchPools.map(pool=>pool.filter(row=>!row.group))).gain,22);
assert.equal(batch.gain,40);
assert.equal(batch.borrow,2);

const tiePools=[
  [mk('C',10),mk('C-own',11),mk('C-friend',11,'friend')],
  [mk('D',10),mk('D-own',11),mk('D-friend',11,'friend')]
];
const tieBatch=PCP.jointLoans535(tiePools,{});
assert.equal(tieBatch.gain,22);
assert.equal(tieBatch.borrow,0);
assert.deepEqual(tieBatch.picks.map(p=>p.team),[['C-own:a','C-own:b','C-own:c'],['D-own:a','D-own:b','D-own:c']]);

console.log('PASS end-to-end batch solver compares total owned vs mixed output and rejects friend ties');
