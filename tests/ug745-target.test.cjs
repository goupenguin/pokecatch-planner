'use strict';
const assert=require('node:assert/strict');
global.self=global.window=global;
for(const file of ['combat-core569','engine-data570','core','calc','compute','idle416'])require('../chrome/'+file);
const data=Object.fromEntries('species ug rewards story xp live taste evo bloc moves'.split(' ').map(k=>[k,require('../chrome/data/'+k+'.json')]));
const now=Date.parse('2026-12-30T19:00:00+08:00');
Date.now=()=>now;
const s={client640:true,localUnder689:true,seed:{id:'yield-test',since:12},story:{chapter:100,unlocked:101,badges:['Maître Kalos']},
 travelTo:['kanto','johto','hoenn','sinnoh','unova','kalos'],dexShiny:[],eventTeams:{},ugGoal:'mega',ugStart:150,
 under:{day:PCP.ugDate(),sent:7,seq:123,seqKnown252:true,extra:1,used:{},best:392,regionBlocked:[],
  opened4:0,geodes:[0,0,0,0,6],slots:[{bay:1,theme:'dark',end:now+120000,mons:['q','w','e']}],next:['ossuary','meteor']},
 mons:[445,149,373,248,376,289].map((i,j)=>({u:'m'+j,i,l:100,r:5,s:0,w:'box',x:0}))};
const goal=(snap=s)=>PCP.gemTarget745(snap,data.rewards.top);
const solve=(v,local=true)=>{
  const input={...s,ugGem745:v,localUnder689:local,eggServer:!local};
  PCJ.setData({...data});
  const res=PCJ.run({k:'ugday',fixed252:local,routeOnly:true},input,'test');
  assert(res.route&&!res.over&&!res.budgetLimited);
  assert(PCP.ugRoster(input).matches({tag:'ugday',res},'ugday'));
  return res;
};
assert.equal(goal(),null);
s.ugGem745='dragon';
const original=goal();
assert.equal(original.hits[0],7);
assert.deepEqual(goal({...s,under:{...s.under,opened4:1}}).hits.filter(i=>i<128),original.hits.map(i=>i-1));
assert.notDeepEqual(goal({...s,seed:{...s.seed,id:'different'}}).hits,original.hits);
assert.equal(goal({...s,eggServer:true}).state,'unknown');
assert.equal(goal({...s,under:{...s.under,opened4:-1}}).state,'unknown');
assert.equal(goal({...s,ugGem745:'poison'}).state,'other');
const newPool={...s,ugGem745:'poison',under:{...s.under,allGemTypes:true}};
assert.equal(goal(newPool).state,'local');
assert.notEqual(PCP.gemKey745(s),PCP.gemKey745({...newPool,ugGem745:s.ugGem745}));
assert.equal(data.rewards.top.length,9,'no shared data changes');
assert.equal(goal({...s,ugGem745:'poison'}).state,'other','old tab keeps the original types');
assert.equal(goal({...s,ugGem745:'not-a-type'}),null);
assert.equal(goal({...s,ugGoal:'legend'}),null);
const real=solve('dragon'),entry={tag:'ugday',res:real};
for(const edit of [a=>a.ugGem745='fire',a=>a.under.opened4++,a=>a.under.geodes[4]++,a=>a.under.allGemTypes=true,a=>a.seed.id+='x']){
  const other=structuredClone(s);edit(other);
  const roster=PCP.ugRoster(other);
  assert(!roster.matches(entry,'ugday')&&!roster.review739(entry,true));
  assert.notEqual(PCPIdle416.route418(other,roster,'standard',true,'test').key,
    PCPIdle416.route418(s,PCP.ugRoster(s),'standard',true,'test').key);
}
assert.equal(solve('dragon',false).gem745.state,'unknown');
assert.equal(solve('poison').gem745.state,'other');
// A separate oracle enumerates all 24 x 24 ways to send the four
// chosen trios to four known caves. Reprice every prefix with its true
// remaining plate count. Never infer global roster optimality from this.
const perm=xs=>xs.length?xs.flatMap(v=>perm(xs.filter(x=>x!==v)).map(t=>[v,...t])):[[]];
const orders=perm([0,1,2,3]);
for(const [seq,currency,remaining] of [[0,'mega',0],[9,'money',3],[63,'legend',1],[121,'mega',7]]){
  const x=structuredClone(s);x.ugGoal=currency;x.ugGem745='';
  Object.assign(x.under,{extra:3,sent:6,slots:[],seq,plateOpen:!!remaining,plateRemaining252:remaining,
    next:['ossuary','meteor','flooded','ancient']});
  for(const id of [143,462,468,350,130,466])x.mons.push({...x.mons[0],i:id,u:'v'+id});
  PCJ.setData({...data});
  const ans=PCJ.run({k:'ugday',fixed252:true,routeOnly:true},x,'oracle');
  const known=ans.search.knownBatch745;
  assert(known&&known.teams===4&&known.caves===4&&known.starts&&!ans.over);
  assert.equal(known.cells,64);
  const sh={...PCC.shinyCtx(x),ugLimit:721,ugXp123:PCC.candyRules(x)};
  const trios=ans.route.map(row=>row.team.map(id=>x.mons.find(m=>m.u===id)));
  const matrix=orders[0].map(i=>trios.map(team=>x.under.next.map(b=>
    PCC.ugFixed252(b,team,sh,150,x.seed,seq+i).floor)));
  let best=-Infinity;
  for(const teams of orders)for(const caves of orders){
    const path=PCP.ugPreviewChain(x,teams.map((team,i)=>({start:150,last:matrix[i][team][caves[i]]})));
    const sum=path.reduce((v,loot)=>{
      const g=loot.geo;
      return v+(currency==='money'?loot.totals252.money:currency==='mega'?g[4]:g[3]+.03*(g[2]+.06*(g[1]+.1*g[0])));
    },0);
    best=Math.max(best,sum);
  }
  assert(Math.abs(best-known.value)<1e-7,JSON.stringify({seq,best,known}));
  assert(ans.search.scheduled>=best-1e-7);
}
console.log('PASS four selected trios vs 2304 exhaustive schedules with changing plate supply');
// Search every ordered choice of four trios out of ten and all four known
// caves. The fifth planned team can reach a second geode before the next
// unknown map, securing the selected seventh draw without counting a guess.
{
  const x=structuredClone(s);
  x.ugGem745='dragon';
  const ids=[445,149,373,248,376,289,143,462,468,350,130,466,473,461,464,471,131,132,65,68,94,59,34,18,
    3,6,9,25,150,644,643,386,38601,201,409,142,286,282,212,214,472,526,485,609,648,681,700,720];
  x.mons=ids.map((i,j)=>({u:'m'+j,i,l:j<9?100:50+j%45,r:j<9?5-Number(j%7===0):j%4,s:0,w:'box',x:0}));
  Object.assign(x.under,{extra:3,sent:0,slots:[],seq:76,geodes:[0,0,0,0,5],next:['ossuary','meteor','flooded','ancient']});
  PCJ.setData({...data});
  const ans=PCJ.run({k:'ugday',fixed252:true,routeOnly:true},x,'ten-trios');
  assert(!ans.over&&!ans.budgetLimited);
  assert.equal(ans.route.length,10);
  assert.equal(new Set(ans.route.flatMap(r=>r.team)).size,30);
  assert(PCP.ugRoster(x).matches({tag:'ugday',res:ans},'ugday'));
  const sh={...PCC.shinyCtx(x),ugLimit:721,ugXp123:PCC.candyRules(x)};
  const matrix=orders[0].map(i=>ans.route.map(r=>x.under.next.map(b=>{
    const team=r.team.map(u=>x.mons.find(m=>m.u===u));
    const f=PCC.ugFixed252(b,team,sh,150,x.seed,x.under.seq+i);
    return PCP.ugPreview(x,150,f.floor,i).geo[4];
  })));
  let best=0,trials=0;
  function visit(i,caves,used,total){
    if(i===4){trials++;best=Math.max(best,total);return}
    for(let j=0;j<10;j++)if(!(used&(1<<j)))visit(i+1,caves,used|(1<<j),total+matrix[i][j][caves[i]]);
  }
  for(const caves of orders)visit(0,caves,0,0);
  assert.equal(trials,120960);
  assert.equal(best,2);
  assert.equal(ans.gem745.batch,best);
  assert.equal(ans.gem745.earned,1);
  assert.equal(ans.plan.reduce((n,r)=>n+r.fixed252.loot.geo[4],0),best);
  assert.equal(ans.search.knownBatch745.value,best);
  assert.equal(ans.search.knownBatch745.candidates,10);
  console.log('PASS tenth-trip pool, selected type and 120960 exhaustive known departures');
  x.ugStart=0;
  Object.assign(x.under,{seq:30,plateOpen:true,plateRemaining252:4});
  const free=PCJ.run({k:'ugday',fixed252:true,routeOnly:true},x,'free-starts');
  assert(!free.over&&!free.budgetLimited);
  assert.equal(free.search.knownBatch745.candidates,10);
  assert(free.search.knownBatch745.starts);
  assert(PCP.ugRoster(x).matches({tag:'ugday',res:free},'ugday'));
  const drops=PCP.ugPreviewChain(x,free.plan.map(r=>({start:r.start,last:r.floor})));
  assert.deepEqual(free.plan.map(r=>r.fixed252.loot),drops);
  assert.equal(free.gem745.batch,drops.reduce((a,f)=>a+f.geo[4],0));
}
// Waiting for bay 2 pays four geodes later. Bay 1 can secure the missing
// seventh draw now, but it cannot secure two more. No future roll is counted.
PCC.ugFixed252=(b,t,sh,start,seed,seq,trace)=>({floor:b==='ossuary'?152:160,seconds:30,seq,...(trace?{trace:[]}:{})});
PCP.ugPreview=(snap,start,floor,i=0)=>({seq:snap.under.seq+i,geo:[0,0,0,0,i?0:floor>=160?4:1],plateRolls:0});
const regular=solve(''),fav=solve('dragon');
assert.equal(regular.route[0].bay,1);assert.equal(regular.search.scheduled,4);
assert.equal(fav.route[0].bay,0);assert.equal(fav.gem745.batch,1);assert.equal(fav.gem745.earned,1);
assert.equal(fav.search.scheduled,1);
assert.match(PCP.gemNote745(s,fav),/还差 1 个.*本批预计 1 个.*够开到目标/);
assert.match(PCP.gemNote745(s,fav,0),/还差 1 个.*本批预计 0 个/);
assert.match(PCP.gemNote745(s,fav,3),/本批预计 3 个.*够开到目标/);
s.under.geodes[4]=5;
assert.equal(solve('dragon').route[0].bay,1);
s.under.geodes[4]=7;
assert.match(PCP.gemNote745(s,solve('dragon')),/现有 7 个.*第 7 个/);
console.log('PASS UG745 favorite changes dispatch only for reachable new draws, including reserve stock, loan delta, owner, server and cache isolation');
