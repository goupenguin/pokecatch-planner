'use strict';
const assert=require('node:assert/strict');
require('../chrome/team-switch630.js');
const {runEvent,planEventOps}=globalThis.PCTeamSwitch630;
const before=['a','b','c','d','e','f'],target=['a','b','c','x','e','f'];
const members=new Map([...before,'x'].map(u=>[u,{u}]));
const direct={type:'replace',uid:'x',to:3};
assert.deepEqual(planEventOps(before,target,members),[direct]);
assert(!planEventOps([...before.slice(0,3),'f:friend:1','e','f'],target,members).some(o=>o.type==='replace'));
assert(!planEventOps(before,[...target.slice(0,3),'f:friend:1','e','f'],members).some(o=>o.type==='replace'));
assert(!planEventOps(before,['a','b','c','x','z','f'],members).some(o=>o.type==='replace'));
assert.deepEqual(planEventOps(before,before,members),[]);
async function run(mode){
  const current=before.slice(),ops=[];
  const cell={dataset:{uid:'x'},isConnected:true,matches:()=>false};
  const promise=runEvent({read:()=>current.slice(),target,members,check:()=>{},slots:()=>[],
    progress:op=>ops.push(op),locate:async uid=>{assert.equal(uid,'x');return cell},
    drag:async(src,to,step,receipt,type)=>{
      assert.equal(type,'replace');assert.equal(to,3);assert.equal(src,cell);
      if(mode==='timeout')return false;
      current[to]='x';
      assert(receipt());
    },
    settle:async()=>{if(mode==='foreign')current[5]='z';if(mode==='moved')[current[1],current[2]]=[current[2],current[1]]}
  });
  if(mode==='ok'){await promise;assert.deepEqual(current,target)}
  else await assert.rejects(promise,mode==='timeout'?/未能调整/:/换队途中变了/);
  assert.deepEqual(ops,mode==='timeout'?[direct,direct]:[direct]);
}
(async()=>{for(const k of ['ok','foreign','moved','timeout'])await run(k);
console.log('PASS single replacement, borrowed parties, reordered and unrelated edits, no destructive fallback')})().catch(e=>{console.error(e);process.exitCode=1});
