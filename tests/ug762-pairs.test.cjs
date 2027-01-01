'use strict';
const assert=require('node:assert/strict');
const {setup,make,solve,ids,now}=require('./ug762-cases.cjs');
const D=setup();
// Independent exhaustive oracle for two distinct, already revealed caves.
// Visit every ordered legal lineup, without using the planner's shortlist,
// dominance, battle proof, matching or route memo.
function oracle(s,starts=[150]){
  PCC.setTiers(s);
  const sh={...PCC.shinyCtx(s),ugLimit:721,ugXp123:PCC.candyRules(s),ugActors689:new Map()};
  const roster=PCP.ugRoster(s),members=[...roster.byUid.values()],u=s.under;
  const rows=[0,1].map(k=>u.next.map((b,bay)=>{
    const list=[];
    for(const a of members)for(const d of members)for(const e of members){
      const team=[a,d,e];
      if(new Set(team.map(roster.dailyKey)).size!==3||!PCC.teamLegal(team,PCC.BOSSRULE.ug)||!roster.valid(team.map(m=>m.u),bay))continue;
      const mask=team.reduce((n,m)=>n|1<<members.indexOf(m),0);
      for(const start of starts){
        const f=PCC.ugFixed252(b,team,sh,start,s.seed,u.seq+k);
        const g=PCP.ugPreview(s,start,f.floor,k).geo;
        list.push({mask,keys:team.map(roster.dailyKey),value:PCP.ugPayout161(s.ugGoal,
          {geode0:g[0],geode1:g[1],geode2:g[2],geode3:g[3],geode4:g[4]},f.floor)});
      }
    }
    return list;
  }));
  let best=-Infinity,count=0;
  for(let b=0;b<2;b++)for(const a of rows[0][b])for(const d of rows[1][1-b]){
    if((a.mask&d.mask)||a.keys.some(k=>d.keys.includes(k)))continue;
    best=Math.max(best,a.value+d.value);count++;
  }
  return {best,count};
}
const A=make(),B=make(['flooded','industrial'],92,'mega');
for(const [s,direct,mega] of [[A,6,0],[B,9,2],[{...B,ugGoal:'legend'},10,0]]){
  const o=oracle(s);
  assert.equal(o.count,40320);
  const r=solve(s);
  assert.equal(r.totals.direct,direct);
  assert.equal(r.totals.mega,mega);
  assert.equal(r.plan.length,2);
  assert(Math.abs(o.best-r.search.scheduled)<1e-7);
  assert.equal(r.plan[0].b,'industrial');
  assert.deepEqual(r.fixedPlan252.day226.exec,r.plan.map(x=>x.bay));
  assert.deepEqual(r.fixedPlan252.order224.bays,r.plan.map(x=>x.bay));
  assert.equal(new Set(r.route.flatMap(row=>row.team)).size,6);
  assert(!r.over&&!r.budgetLimited);
  for(const [i,row] of r.route.entries()){
    assert.equal(row.fixed252.seq,s.under.seq+i);
    assert(row.fixed252.trace?.length);
    assert.deepEqual(row.fixed252.loot,PCP.ugPreview(s,row.start,row.floor,i));
  }
  // Having a friend directory says nothing about loan availability.
  // The owned shortlist and its rewards must still be optimized.
  const withFriends=solve({...s,ugLoanAware:true});
  assert.deepEqual(withFriends.totals,r.totals);
  assert.deepEqual(withFriends.plan,r.plan);
  // A candidate being borrowable must never impose a minimum loan count.
  // Mark a bench member without changing species, combat stats or legal trios.
  const spare=s.mons.find(m=>!r.plan.some(row=>row.team.includes(m.u)));
  for(const tag of [{borrowed:true},{lent:true},{u:'f-'+spare.u}]){
    const marked={...s,mons:s.mons.map(m=>m===spare?{...m,...tag}:m)};
    const best=solve(marked);
    assert.equal(best.search.scheduled,r.search.scheduled,JSON.stringify([s.ugGoal,tag]));
    assert.deepEqual(best.plan.map(row=>row.team),r.plan.map(row=>row.team));
  }
  console.log(s.ugGoal,s.under.seq,o,r.totals);
}

// The worker still compares all shortlisted pairs, but only publishes the winner.
for(const mode of ['standard','deep','max']){
  const s={...B,ugSearch:mode},r=solve(s);
  assert.equal(r.totals.mega,2);
  const q=r.search.pairs762;
  assert(q.tested>=1120&&q.replayed<q.tested);
  assert.equal(q.alternatives,undefined);
  const roster=PCP.ugRoster(s);
  assert.equal(r.plan.length,2);
  assert(roster.unique(r.plan.flatMap(x=>x.team)));
  for(const x of r.plan)assert(roster.valid(x.team,x.bay));
  assert.deepEqual(r.plan.map(x=>x.team),r.route.map(x=>x.team));
}
assert(!solve({...A,ugSearch:'fast'}).search.pairs762);
const locked=structuredClone(A);
locked.eventTeams={'under:0':['m0','m1','m2']};locked.under.used.m7=1;
const lockedRoster=PCP.ugRoster(locked),l=solve(locked);
assert(lockedRoster.unique(l.plan.flatMap(r=>r.team)));
for(const r of l.plan)assert(lockedRoster.valid(r.team,r.bay));
const stamp=lockedRoster.stamp();locked.eventTeams['under:0'].reverse();
assert.notEqual(PCP.ugRoster(locked).stamp(),stamp);
// Different goals may reuse a fight, but not its reward or selected order.
PCJ.setData({...D});
const run=g=>{PCC.resetUgStats();const r=solve({...B,ugGoal:g});return [r,{...PCC.ugStats}]};
const [first,cold]=run('mega'),[second,warm]=run('legend');
assert.equal(first.totals.mega,2);assert.equal(second.totals.direct,10);
assert(warm.simulations<cold.simulations*.8);
PCJ.setData({...D});
assert.deepEqual(run('legend')[0],second);
console.log('same box, new goal',cold,warm);
const online=make(undefined,24,'legend','standard',false);
const original=PCC.ugFixed252,engine=PCC.ugDepth,seen=new Set();
try{
  PCC.ugFixed252=()=>assert.fail('online route used local dice');
  PCC.ugDepth=(b,t,sh,st,n,seed,...args)=>{seen.add(seed);return engine(b,t,sh,st,n,seed,...args)};
  const r=solve(online);
  assert(!r.fixedPlan252&&r.search.model==='samples');
  assert(r.search.pairs762.tested&&seen.has(7)&&seen.has(229));
  assert(r.route.every(x=>!x.fixed252&&x.trials308===48));
  assert.deepEqual(r.route,solve({...online,seed:{id:'unrelated',since:20},under:{...online.under,seq:903}}).route);
}finally{PCC.ugFixed252=original;PCC.ugDepth=engine}
console.log('PASS UG762 independent oracle, modes, reserves, seat order, clock and hidden server');
