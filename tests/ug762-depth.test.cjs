'use strict';
const assert=require('node:assert/strict');
const {setup,make,solve,ids,now}=require('./ug762-cases.cjs');
const D=setup();
// An independent assignment oracle. All legal seat orders are simulated
// separately. No reuse of the planner's lineup frontier or tie proofs.
function oracle(s){
  const {next,seq}=s.under,n=next.length;
  const sh={...PCC.shinyCtx(s),ugLimit:721,ugXp123:PCC.candyRules(s)},roster=PCP.ugRoster(s);
  const teams=[];
  for(const [i,x] of s.mons.entries())for(const [j,y] of s.mons.entries())for(const [k,z] of s.mons.entries()){
    const t=[x,y,z];if(!roster.unique(t.map(m=>m.u))||!PCC.teamLegal(t,PCC.BOSSRULE.ug))continue;
    teams.push({t,mask:1<<i|1<<j|1<<k});
  }
  const grid=next.map((_,i)=>next.map((b,bay)=>{
    const table=new Map();
    for(const {t,mask} of teams){
      if(!roster.valid(t.map(m=>m.u),bay))continue;
      const f=PCC.ugFixed252(b,t,sh,150,s.seed,seq+i);
      const g=PCP.ugPreview(s,150,f.floor,i).geo;
      const value=PCP.ugPayout161(s.ugGoal,{geode0:g[0],geode1:g[1],geode2:g[2],geode3:g[3],geode4:g[4]},f.floor);
      table.set(mask,Math.max(table.get(mask)??-Infinity,value));
    }
    return [...table];
  }));
  const last=grid[n-1].map(list=>new Map(list)),full=(1<<s.mons.length)-1;
  let best=-Infinity,routes=0;
  function visit(i,used,bays,value){
    if(i===n){best=Math.max(best,value);routes++;return}
    for(let b=0;b<n;b++)if(!(bays&1<<b)){
      if(i===n-1&&s.mons.length===3*n){
        const v=last[b].get(full^used);
        if(v!=null)visit(n,full,bays|1<<b,value+v);
      }else for(const [mask,v] of grid[i][b])if(!(mask&used))visit(i+1,used|mask,bays|1<<b,value+v);
    }
  }
  visit(0,0,0,0);
  return {best,routes};
}
const bigger=ids.concat([130,350,462,143,466,248]);
for(const [next,n,mode,goal] of [
  [['flooded','industrial'],10,'deep','legend'],
  [['frozen','dark'],12,'max','depth'],
  [['volcanic','flooded','crystal'],9,'max','legend'],
  [['flooded','dark','galleries','ancient'],12,'max','legend']
]){
  const s=make(next,58,goal,mode,true,bigger.slice(0,n));
  const r=solve(s),o=oracle(s);
  console.log(mode,goal,n,r.search.scheduled,o,r.search.pairs762?.field,r.search.pairs762?.allKnown);
  assert(r.search.scheduled+1e-7>=o.best);
  assert(Math.abs(r.search.pairs762.bestKnown-o.best)<1e-7);
  assert.equal(r.search.pairs762.field,n);
  assert.equal(r.search.pairs762.allKnown,n);
  assert(!r.over&&!r.budgetLimited);
  assert(PCP.ugRoster(s).matches({tag:'ugday',res:r},'ugday'));
}
const s=make(['flooded','dark','galleries','ancient'],132,'mega','max',true,bigger.slice(0,12));
const r=solve(s);
assert(!r.over&&!r.budgetLimited);assert.equal(r.search.pairs762.allKnown,12);
assert.equal(new Set(r.route.flatMap(x=>x.team)).size,12);
// Simulate a worker near its launch deadline. Extra search must stand down
// before the main route or final replay loses its time budget.
PCJ.setData({...D});
PCJ.setDeadline(now+350);
try{
  const z=solve(s);
  assert(!z.over&&!z.budgetLimited&&z.route.length===4);
  assert(!z.search.pairs762?.allKnown);
  assert(PCP.ugRoster(s).matches({tag:'ugday',res:z},'ugday'));
}finally{PCJ.setDeadline(0)}
console.log('PASS UG762-B wider exact search and deadline');

// Preserve the same first wave when only speculative extra floors differ.
// A strict gain in the selected reward must still take precedence.
function partialDay(seq,goal){
  const q=make(['flooded','industrial'],seq,goal,'standard',true,bigger.slice(0,9));
  q.under.sent=6;
  const result=solve(q);
  assert.equal(result.plan.length,2);
  assert.equal(result.route.length,3);
  assert(PCP.ugRoster(q).matches({tag:'ugday',res:result},'ugday'));
  return result;
}
const tied=partialDay(72,'mega'),gain=partialDay(24,'legend');
assert(tied.search.pairs762.keptTiedWave);
assert.equal(tied.search.pairs762.wins,0);
assert.deepEqual(tied.plan.map(row=>row.team),[['m8','m2','m6'],['m0','m4','m7']]);
assert(!gain.search.pairs762.keptTiedWave&&gain.search.pairs762.wins>0);
console.log('PASS UG762-C tied opening and improved reward');
