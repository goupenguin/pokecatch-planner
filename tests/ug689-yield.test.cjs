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
  assert.deepEqual([res.search.reset.scheduled,res.search.reset.count],outcomes[0],'prefer available payout, then coverage');
  assert.equal(res.fixedPlan252.day226.scheduled,res.search.reset.scheduled);
  assert.equal(res.search.scheduled,res.search.reset.scheduled);
}
PCC.ugFixed252=battle;PCP.ugPreview=preview;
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
console.log('PASS UG689 day payout, equal-value coverage, ordered plates, final replay and reset');
