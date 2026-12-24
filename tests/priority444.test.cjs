'use strict';
const assert=require('node:assert/strict');
require('../chrome/grad-view403.js');
const {priority444:choose,ranked419}=PCGraduateView;
for(const kind of ['candy','bloc']){
  const candy=kind==='candy',job={kind,taste:'atk'},n=candy?12:2,gate=candy?85:8;
  const team=Array.from({length:candy?6:10},(_,i)=>({u:'id'+i,i:i+1,s:0}));
  const now={team,n,gate,score:gate-0.8,hits:0,pay:{'exp-candy-big':2,'rare-candy':1},reward:2,got:2,rb:1};
  function row(ids,d=0,q=0.2,other=0){
    const keys=ids.map(i=>(i+1)+':0'),m=team[ids[0]];
    return {key:keys[0],keys,now:m,can:true,i:m.i,s:0,paid:d>0,baseline:now,
      after:{...now,gain:q,score:now.score+q,hits:d>0?1:0,improves:d>0,
        reward:candy?2+d:d,got:2+d,rainbow:other,rb:1+other,
        delta:{'exp-candy-big':d,'rare-candy':other},pay:{'exp-candy-big':2+d,'rare-candy':1+other}}};
  }
  const rows=[row([0]),row([1]),row([2]),row([3])],paid=row([0],1,1),loser=row([3],2,1,-1);
  const rank=r=>{const x=ranked419(r,candy);return x.top.concat(x.rest)};
  const before=structuredClone(rows),combos=[row([0,1]),row([1,2],0,.67),row([1,3],0,.35)];
  const opt=(xs=rows,cs=combos)=>choose(job,now,n,gate,rank(xs),()=>cs);
  assert.equal(opt([],[]),undefined);
  assert.equal(opt(rows,[]),undefined);
  assert.deepEqual(opt().keys,['2:0','3:0']);
  assert.equal(opt().paid,false);
  assert.deepEqual(opt(rows,[...combos,row([0,1],1,1)]).keys,['1:0','2:0']);
  assert.equal(opt(rows,[row([1,2],0,-.3),row([1,2],1,.5,-1),row([1,2],-1,.5)]),undefined);
  assert.equal(opt([loser],[]),undefined);
  const skip=()=>assert.fail('a paid single must bypass combination lookup');
  const list=rank([paid,{...row([1],3,1),modeled:true},{...row([2],4,2),future:true},loser]);
  const best=choose(job,now,n,gate,list,skip);
  assert.deepEqual(best.keys,['1:0']);assert(best.paid);
  for(const patch of [{modeled:true},{future:true},{ready:true},{can:false},{now:null},{now:{...team[0],u:'other'}}])
    assert.equal(opt([{...paid,...patch}],[]),undefined);
  for(const patch of [{n:n+1},{gate:gate+1},{screen:true},{score:NaN},{team:team.slice(1)}])
    assert.equal(opt(rows,[{...combos[0],after:{...combos[0].after,...patch}}]),undefined);
  assert.deepEqual(rows,before);
}
console.log('PASS singles, real gains, nearest measured combinations, no result, losses, stale UID, sample and gate, unchanged input');
