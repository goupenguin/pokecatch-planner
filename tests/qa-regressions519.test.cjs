'use strict';
const {groups,tasks,check}=require('../scripts/qa-regressions519.cjs'),assert=require('node:assert/strict');
const start=tasks.map((t,i)=>'[START] #'+(i+1)+' '+t);
const log=groups.flatMap(([,items],i)=>items.map(p=>'[#'+(i+1)+'] '+p+' ...'));
const done=tasks.map((t,i)=>'[PASS] #'+(i+1)+' '+t+' 2000ms');
const batch=(logs,starts=start,ends=done)=>[...starts,...logs,...ends].join('\r\n');
assert.equal(check(batch(log.slice().reverse())),log.length);
for(const variant of [
 batch(log.filter(x=>!x.includes('PASS batch 820 prior1'))),
 batch(log.filter(x=>!x.includes('PASS joint guard priorGone'))),
 batch(log.slice(1)),batch([log[1],...log.slice(1)]),batch([...log,'[#1] SKIP fixture missing']),
 batch([...log,'[#2] FAIL diagnostic']),batch(log,start.slice(1)),batch(log,start,done.slice(1)),
 batch(log,start,[...done,done[0]]),batch(log).replace('batch514.ui.cjs chromium','batch514.ui.cjs firefox'),
 batch(log).replace('[#1] PASS batch 390 normal','[#2] PASS batch 390 normal')
])assert.throws(()=>check(variant));
console.log('PASS',log.length,'regression checks, reordered parallel logs, missing, duplicate, skipped and wrong-engine receipts');
