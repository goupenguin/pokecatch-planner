'use strict';
// A save can arrive before the species table finishes loading. The NPC
// status row must degrade to numeric labels and keep the planner alive.
const assert=require('node:assert/strict');
global.self=global;
for(const file of ['core','view140','vx570-ui'])require('../chrome/'+file+'.js');

const now=Date.parse('2027-01-01T08:00:00+08:00');
const snap={
  story:{badges:[]},
  trade107:{day:'2027-01-01',used:[0,0,0],offers:[{
    id:25,dem:3,at:now-60000,expires:now+179*60000
  }]}
};

assert.doesNotThrow(()=>PCP_UI570.tradeStatus590(snap,undefined,now,null,[]));
const missing=PCP_UI570.tradeStatus590(snap,{sp:null},now,null,[]);
assert.match(missing,/异色#25/);
assert.doesNotThrow(()=>PCP_UI570.tradeStatus590({trade107:{day:'2027-01-01',offers:[]}},undefined,now,null,[]));
console.log('PASS NPC884 partial species data does not crash trade status');
