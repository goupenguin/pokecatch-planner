'use strict';
const assert=require('node:assert/strict');
const {setup,make,solve,ids,now}=require('./ug762-cases.cjs');
const D=setup();
// Exhaustive oracle for two departures among all revealed caves.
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
        list.push({mask,keys:team.map(roster.dailyKey),start,last:f.floor});
      }
    }
    return list;
  }));
  let best=-Infinity,count=0;
  const scores=new Map();
  for(const [i,first] of rows[0].entries())for(const [j,second] of rows[1].entries()){
    if(i===j)continue;
    for(const a of first)for(const d of second){
      if((a.mask&d.mask)||a.keys.some(k=>d.keys.includes(k)))continue;
      const key=[a.start,a.last,d.start,d.last].join('/');
      if(!scores.has(key)){
        const payout=PCP.ugPreviewChain(s,[a,d]).reduce((v,{geo:g},k)=>v+PCP.ugPayout161(s.ugGoal,
          {geode0:g[0],geode1:g[1],geode2:g[2],geode3:g[3],geode4:g[4]},k?d.last:a.last),0);
        scores.set(key,payout);
      }
      best=Math.max(best,scores.get(key));count++;
    }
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
  console.log(s.ugGoal,s.under.seq,o,r.totals);
}

// Vary the number of visible caves, starting floors, plate supply and XP.
let tested=0;
for(const [bays,g,seq,left,start,n] of [
  ['crystal industrial dark','legend',24,1,0,7],['flooded industrial','mega',92,1,0,6],
  ['frozen dark ancient crystal','depth',122,2,150,7],['volcanic ossuary','legend',45,4,0,7],
  ['frozen industrial','mega',82,3,75,7],['frozen flooded','legend',48,1,150,7]
]){
  const next=bays.split(' '),s=make(next,seq,g,'max',true,ids.slice(0,n));
  Object.assign(s.under,{plateOpen:true,plateRemaining252:left,sent:8+Math.min(2,next.length-1)-2});
  s.ugStart=start;
  if(seq===48)s.mons.forEach((m,i)=>Object.assign(m,{l:91+i,r:3+i%2,s:i%2}));
  const r=solve(s),o=oracle(s,start?[start]:[1,25,50,75,100,150]);
  assert(!r.over&&!r.budgetLimited&&r.route.length===2);
  assert.equal(r.search.pairs762.allKnown,n);
  assert(Math.abs(o.best-r.search.pairs762.bestKnown)<1e-7);
  assert(r.search.scheduled+1e-7>=o.best);
  tested+=o.count;
}
assert.equal(tested,1584000);
console.log('PASS automatic starts, order and plate carry-over',tested);

// An alternative must differ in membership, not just in seating. It must
// vanish at the cutoff and never overwrite the actionable recommendation.
for(const mode of ['standard','deep','max']){
  const s={...B,ugSearch:mode},r=solve(s);
  assert.equal(r.totals.mega,2);
  const q=r.search.pairs762;
  assert(q.tested>=1120&&q.replayed<q.tested);
  assert(q.alternatives.some(x=>x.direct===10&&x.mega===0));
  const keys=new Set(),roster=PCP.ugRoster(s);
  for(const head of [r.plan,...q.alternatives.map(o=>o.head)]){
    assert.equal(head.length,2);
    assert(roster.unique(head.flatMap(x=>x.team)));
    for(const x of head)assert(roster.valid(x.team,x.bay));
    keys.add(JSON.stringify(head.map(x=>[x.bay,x.team.slice().sort()]).sort()));
  }
  assert.equal(keys.size,3);
  const html=reset=>PCP.ugPairs762(r,reset,{},String,String);
  assert(html(r.search.reset).includes('直出传说 10'));
  assert.equal(html({...r.search.reset,miss:1}),'');
  assert.equal(html({...r.search.reset,plannedAt:r.search.reset.at}),'');
}
assert(!solve({...A,ugSearch:'fast'}).search.pairs762);
const locked=structuredClone(A);
locked.eventTeams={'under:0':['m0','m1','m2']};locked.under.used.m7=1;
const lockedRoster=PCP.ugRoster(locked),l=solve(locked);
for(const head of [l.plan,...(l.search.pairs762?.alternatives||[]).map(o=>o.head)]){
  assert(lockedRoster.unique(head.flatMap(r=>r.team)));
  for(const r of head)assert(lockedRoster.valid(r.team,r.bay));
}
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
