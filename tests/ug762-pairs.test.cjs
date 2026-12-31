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
  console.log(s.ugGoal,s.under.seq,o,r.totals);
}
