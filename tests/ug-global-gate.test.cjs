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
