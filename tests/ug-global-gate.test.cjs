'use strict';
const assert=require('node:assert/strict');
global.self=global.window=global;
global.PCP={inputHash:x=>String(x)};
require('../chrome/joint-loans.js');

const own={gain:100,floors:20,loot:30,borrow:0};
const mixedTie={gain:100,floors:20,loot:30,borrow:1};
const mixedBetter={gain:101,floors:20,loot:30,borrow:1};
const pools=[[
  {team:['a','b','c'],group:'',gain:0,floors:0,loot:0,retained:true},
  {team:['a','b','d'],group:'',gain:100,floors:20,loot:30,retained:false},
  {team:['a','b','f:friend:x'],group:'friend',gain:100,floors:20,loot:30,retained:false}
]];

const tie=PCP.globalOwnedGate535(pools,{},null,{...mixedTie,picks:[]});
// A mixed tie is rejected because the all-owned route spends no friend card.
assert.equal(tie.globalGate535,'owned');
assert.equal(tie.borrow,0);
assert.equal(tie.ownedBaseline535.gain,100);
assert.equal(tie.mixedCandidate535.gain,100);

const better=PCP.globalOwnedGate535(pools,{},null,{...mixedBetter,picks:[]});
assert.equal(better.globalGate535,'mixed');

const preferred=PCP.globalOwnedGate535(pools,{},
  {priorityGroups:['friend']},{...mixedTie,picks:[]});
assert.equal(preferred.globalGate535,undefined,'explicit friend priority bypasses the maximize-output gate');

console.log('PASS underground all-owned baseline gate, strict improvement and explicit priority override');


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
assert.equal(batch.globalGate535,'mixed');
assert.equal(batch.ownedBaseline535.gain,22);
assert.equal(batch.mixedCandidate535.gain,40);
assert.equal(batch.borrow,2);

const tiePools=[
  [mk('C',10),mk('C-own',11),mk('C-friend',11,'friend')],
  [mk('D',10),mk('D-own',11),mk('D-friend',11,'friend')]
];
const tieBatch=PCP.jointLoans535(tiePools,{});
assert.equal(tieBatch.globalGate535,'owned');
assert.equal(tieBatch.borrow,0);
assert.deepEqual(tieBatch.picks.map(p=>p.team),[['C-own:a','C-own:b','C-own:c'],['D-own:a','D-own:b','D-own:c']]);

console.log('PASS end-to-end batch solver compares total owned vs mixed output and rejects friend ties');
