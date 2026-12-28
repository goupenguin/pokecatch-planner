'use strict';
// The original five seeds must prove that every trained member actually entered.
const assert=require('node:assert/strict');
global.self=global;
for(const f of ['core','tower-engine','tower','cf','view140','training140'])require('../chrome/'+f+'.js');
global.PCB={};global.PCC={shinyCtx:()=>({bonus:()=>0})};
const week='2026-12-28',lastTick=Date.parse(week+'T06:10:00Z');
const mons=[{u:1,i:1,l:55,r:4},{u:2,i:2,l:50,r:5},{u:'3',i:3,l:50,r:5}];
const snap={seed:{id:640,since:7},mons,tower:{bestFloor:12,bestWeek:week,top:218},lastTick,autoSwitch:false};
const input={...PCInvestView.request('tower',snap),target635:240};
const seen=[],stages={'':[210,215,220,225,230],1:[231,231,231,231,231],2:[224,224,224,224,250],3:[224,224,225,226,227],12:[240,240,240,240,251],123:[280,280,280,280,280]};
let expiry='';
Object.assign(PCT,{trainingSession:()=>({}),trainingOrder:()=>mons,group184:i=>i,
  run:(s,w,n)=>{
    assert.equal(s.autoSwitch,true);assert.equal(s.towerSwitchAt,null);
    const id=mons.filter((_,i)=>s.mons[i].l===100).map(m=>m.u).join('');
    if(expiry===id+'/'+n)throw Error('timeout');
    seen.push(id+'/'+n);
    const roster=mons.map(m=>m.u);
    const entered=roster.filter(u=>!(id==='123'&&n===2&&u==='3')).map(u=>[u,1]);
    return {floor:stages[id][n-1],roster,entered,eligible:3,team:roster};
  }});
const calc=job=>PCInvest.calculate(job,Infinity);
const first=calc(input),copy=structuredClone(first);
assert.equal(first.path174.at(-1).hits,5);
assert.equal(seen.length,25);
const harder=calc({...input,target635:245,reuse635:first.samples635});
assert.deepEqual(seen.slice(25),['123/1','123/2'],'only the missing group runs, and stops at the first unused trainee');
assert.equal(harder.path174.at(-1).hits,1);
assert.deepEqual(first,copy,'a different goal cannot contaminate an older answer');
const n=seen.length;
const high=calc({...input,target635:260,reuse635:harder.samples635});
assert.equal(seen.length,n,'reversing the same two candidates and a failed entry check are both reusable');
assert.deepEqual(high.path174.map(x=>x.u),[1,2]);
assert.equal(high.path174.at(-1).hits,0);
assert.equal(high.done174,true);
assert.equal(PCT.retarget640(first,245,week),null,'incomplete evidence goes to the worker');
const direct=PCT.retarget640(harder,260,week);
assert.deepEqual(direct,high);
assert.equal(PCT.retarget640(harder,0,week),null);
assert.equal(PCT.retarget640(harder,260,'2027-01-04'),null);
assert.equal(seen.length,n);
const key=(s,j={})=>PCInvestView.towerKey577(s,{...input,snap:s,...j});
for(const s of [{...snap,seed:{...snap.seed,id:641}},{...snap,under:{gems:{steel:4}}},{...snap,mons:mons.map(x=>({...x,l:x.l+1}))},
  {...snap,lastTick:lastTick+86400000},{...snap,tower:{...snap.tower,paid:{[week]:14}}}]){
  assert.notEqual(key(s),key(snap));
}
assert.notEqual(key(snap,{quick:true}),key(snap));
assert.equal(key({...snap,mons:mons.map(x=>({...x,x:777}))}),key(snap));
expiry='12/3';
const partial=calc(input),partialCopy=structuredClone(partial);
assert.equal(partial.done174,false);assert.deepEqual(partial.partial174,[240,240]);
assert.equal(PCT.retarget640(partial,241,week),null);
expiry='';const before=seen.length;
const complete=calc({...input,route174:partial});
assert.deepEqual(seen.slice(before),['12/3','12/4','12/5']);
assert.deepEqual(partial,partialCopy,'continuation should not mutate cached partial evidence');
assert.equal(complete.done174,true);
assert.deepEqual(complete.path174,first.path174);
console.log('PASS VX640 paired floor samples, invalid entrants, permuted UID sets, reranking, keys and partial resume');
