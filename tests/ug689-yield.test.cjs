'use strict';
const assert=require('node:assert/strict');
global.self=global.window=global;
for(const f of ['combat-core569','engine-data570','core','calc','compute','idle416'])require('../chrome/'+f);
const D=Object.fromEntries('species ug rewards story xp live taste evo bloc moves'.split(' ').map(k=>[k,require('../chrome/data/'+k+'.json')]));
const reset=Date.parse('2026-12-31T07:00:00+08:00');
let now=reset-60000;
Date.now=()=>now;
const make=(n=6,extra=0)=>({seed:{id:'yield-test',since:12},story:{chapter:100,unlocked:101,badges:['Maître Kalos']},
 travelTo:['kanto','johto','hoenn','sinnoh','unova','kalos'],dexShiny:[],eventTeams:{},ugGoal:'mega',ugStart:150,localUnder689:true,
 under:{day:PCP.ugDate(),sent:8+Math.min(2,extra)-Math.floor(n/3),seq:123,seqKnown252:true,extra,used:{},best:392,slots:[],regionBlocked:[],next:['ossuary','meteor','flooded','ancient'].slice(0,extra+1)},
 mons:[445,149,373,248,376,289,143,462,468,350,130,466].slice(0,n).map((i,j)=>({u:'m'+j,i,l:100,r:5,s:0,w:'box',x:0}))});
const solve=(s,fixed252=true)=>{
  PCJ.setData({...D});
  const r=PCJ.run({k:'ugday',fixed252,routeOnly:true},s,'test');
  assert(!r.over&&!r.budgetLimited);
  assert.equal(new Set(r.route.flatMap(row=>row.team)).size,r.route.length*3);
  assert(PCP.ugRoster(s).matches({tag:'ugday',res:r},'ugday'));
  assert.deepEqual(r.search.reset,PCP.ugReset479(r,s.under,now));
  return r;
};
// Exhaust all 6P3 first teams. A longer first trip can pay more than both
// shorter departures combined, even though it makes a second launch impossible.
const battle=PCC.ugFixed252,preview=PCP.ugPreview;
PCC.ugFixed252=(b,team,sh,start,seed,seq,trace)=>{
  const heavy=team.some(m=>m.u==='m0');
  return {floor:heavy?155:151,seconds:heavy?70:30,seq,...(trace?{trace:[]}:{})};
};
let second=0;
PCP.ugPreview=(s,start,floor,i=0)=>({seq:s.under.seq+i,geo:[0,0,0,0,i?second:floor>=155?3:1],plateRolls:0});
for(second of [0,2,4]){
  const s=make(),res=solve(s),outcomes=[];
  for(const a of s.mons)for(const b of s.mons)for(const c of s.mons){
    const t=[a,b,c];if(new Set(t).size!==3)continue;
    const run=PCC.ugFixed252('ossuary',t),first=PCP.ugPreview(s,150,run.floor).geo[4];
    const dispatch=run.seconds+10<60;
    outcomes.push([first+(dispatch?second:0),+dispatch+1]);
  }
  outcomes.sort((a,b)=>b[0]-a[0]||b[1]-a[1]);
  assert(Math.abs(res.search.reset.scheduled-outcomes[0][0])<1e-9,'prefer available payout');
  assert.equal(res.search.reset.count,outcomes[0][1],'equal payout prefers coverage');
  assert.equal(res.fixedPlan252.day226.scheduled,res.search.reset.scheduled);
  assert.equal(res.search.scheduled,res.search.reset.scheduled);
}
// The same cached roster crosses a real dispatch deadline within 30 seconds.
// The first party must now be short enough to collect the second prize.
{
  second=4;
  now=reset-85000;
  const s=make(),early=solve(s),roster=PCP.ugRoster(s),entry={tag:'ugday',res:early};
  const job={k:'ugday',fixed252:true,routeOnly:true};
  assert.equal(early.search.reset.count,2);assert.ok(Math.abs(early.search.scheduled-7)<1e-9);
  const request=PCPIdle416.route418(s,roster,'standard',true,'test');
  const saved=PCPIdle416.record418(request,entry);
  now=reset-80001;
  assert.ok(PCPIdle416.savedRoute689(request,saved));
  now=reset-80000;
  const stale=!!PCPIdle416.savedRoute689(request,saved);
  const late=PCJ.run(job,structuredClone(s),'test');
  const warm=PCJ.run({...job,warm:early},structuredClone(s),'test');
  const cold=solve(s);
  console.log('window',early.search.reset.scheduled,late.search.reset.scheduled,warm.search.reset.scheduled,cold.search.reset.scheduled,'stale',stale);
  assert.ok(Math.abs(cold.search.reset.scheduled-5)<1e-9);
  assert.equal(stale,false,'do not trust the old two-trip plan after its second departure expires');
  assert.deepEqual(late.route,cold.route);assert.deepEqual(warm.route,cold.route);
  assert.ok(Math.abs(early.search.reset.scheduled-7)<1e-9);
  now=reset-60000;
}
// The daily route is still inspectable. Only the prefix with enough time
// for native preparation may be offered for one-click dispatch.
{
  const s=make(12,3);
  for(const [seconds,allowed] of [[21,4],[20,3],[16,3],[15,2],[11,2],[10,1],[6,1],[5,0],[1,0]]){
    now=reset-seconds*1000;
    const out=solve(s),day=out.fixedPlan252.day226,rows=out.route;
    assert.equal(rows.length,4);
    assert.equal(out.search.reset.count,allowed);
    assert.equal(out.plan.length,allowed,'actionable teams with '+seconds+'s left');
    assert.deepEqual(out.plan,rows.slice(0,allowed));
    assert.deepEqual(day.exec,out.plan.map(r=>r.bay));
    assert.deepEqual(out.fixedPlan252.order224.bays,day.exec);
    assert.equal(day.skipped.length,4-allowed);
    assert.equal(out.total,out.plan.reduce((n,r)=>n+r.floor,0));
    assert.equal(out.search.scheduled,out.plan.reduce((n,r)=>n+r.value,0));
  }
  // A long solve may cross the last launch boundary before delivery.
  const time=PCJ.ugReset479;
  now=reset-21000;
  PCJ.ugReset479=(r,u,t)=>{
    if(t==null)now=reset-20000;
    return time(r,u,t);
  };
  const delayed=solve(s);
  PCJ.ugReset479=time;
  assert.equal(delayed.search.reset.count,3);
  assert.deepEqual(delayed.plan,delayed.route.slice(0,3));
  assert.deepEqual(delayed.fixedPlan252.day226.exec,delayed.plan.map(r=>r.bay));
  assert.deepEqual(delayed.fixedPlan252.order224.bays,delayed.fixedPlan252.day226.exec);
  now=reset-60000;
}
PCC.ugFixed252=battle;PCP.ugPreview=preview;
// Statistical plans cannot depend on a future server roll. Check a missed
// launch against the full-precision output of every shortlisted first trio.
const depth=PCC.ugDepth,fast=PCC.ugDepthFast;
PCC.ugDepthFast=PCC.ugDepth=(b,t,sh,start,n,seed,samples,meta)=>{
  const floor=t.some(m=>m.u===priority)?190:165;
  if(samples)for(let i=0;i<n;i++)samples.push(floor);
  if(meta)meta.seconds=90;
  return floor;
};
let priority;
for(priority of ['m0','m1','m2','m3','m4','m5']){
  const s=make();s.ugGoal='money';s.localUnder689=false;
  s.under.seqKnown252=false;
  const res=solve(s,false);
  assert(!res.fixedPlan252);
  assert.equal(res.search.reset.count,1);
  assert(res.route[0].team.includes(priority));
  assert.equal(res.search.scheduled,res.route[0].value);
}
PCC.ugDepth=depth;PCC.ugDepthFast=fast;
now=reset-12*3600000;
for(const [seq,remaining,goal] of [[0,1,'legend'],[31,7,'mega'],[9,2,'plate'],[17,3,'money']]){
  const s=make(9,3);
  Object.assign(s.under,{plateOpen:true,plateRemaining252:remaining,seq});
  s.ugGoal=goal;
  const res=solve(s),day=res.fixedPlan252.day226;
  const prefix=[];
  for(const row of res.route){if(!row.b)break;prefix.push({start:row.start,last:row.floor})}
  assert(prefix.length>=1);
  const chain=PCP.ugPreviewChain(s,prefix);
  for(const [i,v] of chain.entries()){
    assert.deepEqual(res.route[i].fixed252.loot,v);
    const ev={...v.totals252};
    v.geo.forEach((n,j)=>ev['geode'+j]=n);
    assert.equal(res.route[i].value,PCP.ugPayout161(goal,ev,prefix[i].last));
  }
  assert(Math.abs(day.after-res.income)<1e-7,'replayed rewards must equal chosen route');
  assert(Math.abs(day.scheduled-res.search.reset.scheduled)<1e-7);
  assert(day.scheduled>=day.beforeScheduled-1e-7);
  assert.equal(day.miss,res.search.reset.miss);
}
// Exhaust the hidden themes independently. A later known reward may depend
// on how many plates each earlier branch consumed, including zero.
{
  const s=make(9,0);s.ugGoal='money';
  Object.assign(s.under,{seq:11,plateOpen:true,plateRemaining252:3});
  const res=solve(s),sh={...PCC.shinyCtx(s),ugLimit:721,ugXp123:PCC.candyRules(s)};
  const possibilities=res.route.map((row,i)=>Object.entries(row.odds).map(([b,weight])=>{
    const t=row.team.map(uid=>s.mons.find(m=>m.u===uid));
    return {weight,start:row.start,last:battle(b,t,sh,row.start,s.seed,s.under.seq+i).floor};
  }));
  const totals=[0,0,0];
  for(const x of possibilities[0])for(const y of possibilities[1])for(const z of possibilities[2]){
    const path=PCP.ugPreviewChain(s,[x,y,z]);
    for(let i=0;i<3;i++)totals[i]+=x.weight*y.weight*z.weight*path[i].totals252.money;
  }
  assert(possibilities[1].length>1&&possibilities[2].length>1);
  for(const [i,row] of res.route.entries())assert(Math.abs(row.value-totals[i])<1e-6);
}
console.log('PASS UG689 day payout, equal-value coverage, ordered plates, final replay and reset');
