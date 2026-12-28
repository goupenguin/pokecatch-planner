'use strict';
const assert=require('node:assert/strict');
global.self=global.window=global;
for(const f of ['core','calc','compute'])require('../chrome/'+f+'.js');
const D=Object.fromEntries('species boss ug rewards xp live taste evo bloc moves'.split(' ').map(k=>[k,require('../chrome/data/'+k+'.json')]));
const C=PCC,J=PCJ;
J.setData(D);
const mon=(i,k)=>({u:'q'+k,i,l:100,r:5,w:'box',s:false});
const start=[248,473,461,464,471,131].map(mon),bench=[409,142,376].map((i,j)=>mon(i,6+j));
const own=start.concat(bench);
const s={seed:{id:'sim647',since:1},mons:own,dexCaught:[],dexShiny:[],elite:{},team:start.map(x=>x.u)};
const sh=C.shinyCtx(s),rule=C.BOSSRULE.plain;
C.setTiers(s);
const sim=(n,meanWinSteps,wins=n)=>({win:wins/n,dealt:1,trial:{wins,n,meanWinSteps,meanTurns:5}});
const real=C.bossWin;
const prefer=(pool=own)=>C.raidTempo(145,pool,sh,rule,start,sim(2000,40));
{
  // A pair can be strong even when neither isolated replacement is faster.
  let calls=0;
  C.bossWin=(id,t,sh,n,opt)=>{
    calls++;
    const a=t.includes(bench[0]),b=t.includes(bench[1]),c=t.includes(bench[2]);
    if(c)return sim(n,5,opt?.trialSeed===9713291?n-1:n);
    return sim(n,a&&b?15:a||b?41:40);
  };
  const pick=prefer();
  assert(pick.team.includes(bench[0])&&pick.team.includes(bench[1]),'two linked replacements must be tested');
  assert(!pick.team.includes(bench[2]),'a single independent loss disqualifies the faster squad');
  assert.equal(pick.result.trial.meanWinSteps,15);
  assert.equal(pick.result.trial.n,2000);
  assert.equal(pick.result.win,1);
  console.log('PASS linked swaps with 3999/4000 decoy, calls',calls);
}
{
  const variants=[...start,{...bench[0],s:true},bench[0]];
  C.bossWin=(_,t,sh,n)=>sim(n,t.filter(m=>m.i===409).length===2?4:40);
  assert(prefer(variants).team.filter(m=>m.i===409).length<=1,'no duplicate UID even if forms differ');
  variants[6]={...variants[6],u:'different'};
  assert.equal(prefer(variants).team.filter(m=>m.i===409).length,2,'ordinary and shiny can both be used');
  for(const kind of ['cut','loss','slow stream','incomplete']){
    C.bossWin=(_,t,sh,n,opt)=>{
      if(t.every(m=>start.includes(m)))return sim(n,40);
      if(kind==='loss'&&n===2000)return sim(n,4,n-1);
      if(kind==='cut'&&n===2000)return {...sim(n,4),cut:true};
      if(kind==='incomplete'&&n===2000)return sim(96,4);
      return sim(n,opt?.trialSeed===9713291?42:4);
    };
    assert.deepEqual(prefer().team,start,kind);
  }
  C.bossWin=(_,t,sh,n)=>sim(n,40);
  assert.deepEqual(prefer().team,start,'ties keep the starting six');
}
{
  const a=sim(4000,60),b=sim(4000,50);
  assert.match(C.bossRace647(a,b),/各 4000 场全胜.*67\.2 → 56\.0 秒.*省 11\.2 秒/);
  assert.match(C.bossRace647(b,a),/原队快 11\.2/);
  assert.match(C.bossRace647(a,b,false),/两轮没有一致提速/);
  assert.match(C.bossRace647(a,a),/用时相同/);
  for(const z of [sim(4000,40,3999),sim(2000,40),{...a,cut:true},sim(4000,0)])
    assert.equal(C.bossRace647(a,z),'');
  assert.equal(C.bossRace647(sim(96,60),sim(96,40)),'');
  // A full preset is sent through the speed search even when the previous
  // recommendation missed a win. Borrowed, unavailable and invalid ones stay out.
  C.bossWin=(_,t,sh,n)=>sim(n,t.includes(bench[1])&&t.includes(bench[2])?15:t.includes(bench[0])?50:40);
  const rec=[...start.slice(0,5),bench[0]];
  const result=C.raidTempo(145,own,sh,rule,rec,sim(2000,50,1999),start);
  assert.equal(result.tempo647.initial,40);
  assert.equal(result.result.trial.meanWinSteps,15);
  for(const bad of [{borrowed:true},{w:'under'},{u:start[1].u}]){
    const current=[{...start[0],...bad},...start.slice(1)];
    assert.equal(C.bossSeed647(145,sh,rule,rec,sim(2000,50,1999),current).team,rec);
  }
  C.bossWin=(_,t,sh,n,opt)=>sim(n,10,opt?.trialSeed===7353323?n-1:n);
  assert.equal(C.bossSeed647(145,sh,rule,rec,sim(2000,50,1999),start).team,rec);
}
C.bossWin=real;
const job={k:'boss',bid:145,size:6,rule,noUps:1};
const reference=C.bossWin(145,start,sh,2000);
const before=JSON.stringify(s);
const pick=C.raidTempo(145,own,sh,rule,start,reference);
const replay=C.raidReplay91(145,pick.team,sh);
const prior=C.raidReplay91(145,start,sh);
assert(C.bossPerfect514(pick.result,2000)&&C.bossPerfect514(replay,4000));
assert(C.bossUpgrade514(replay,prior));
assert.equal(JSON.stringify(s),before);
const solved=J.run(job,s,'plan647');
assert(C.bossPerfect514(solved,2000));
assert.equal(solved.team.length,6);
assert.deepEqual(J.run(job,s,'plan647'),JSON.parse(JSON.stringify(solved)));
const refreshed=own.map((m,j)=>({...m,x:j+50}));
const again=C.raidTempo(145,refreshed,sh,rule,refreshed.slice(0,6),reference);
assert(again.team.every(m=>refreshed.includes(m)),'cache must return current objects');
assert.deepEqual(again.team.map(m=>m.u),pick.team.map(m=>m.u));
const oldKey=J.keyOf(job,s,sh,'plan647');
const other={...s,team:pick.team.map(m=>m.u)};
assert.notEqual(J.keyOf(job,other,sh,'plan647'),oldKey);
assert.equal(J.keyOf(job,{...s,team:s.team.slice().reverse()},sh,'plan647'),oldKey);
assert(C.bossMatches('boss|145|6',s,solved));
assert(!C.bossMatches('boss|145|6',other,solved));
const noTeam=J.run(job,{...s,team:[]},'plan647');
assert(!C.bossMatches('boss|145|6',s,noTeam),'a previously empty preset now has a full team');
const mark=C.raidTempo(145,own,sh,rule,start,reference);
const weaker=own.map(m=>m.i===409?{...m,l:1,r:0}:m);
const after=C.raidTempo(145,weaker,sh,rule,start,reference);
const cold=C.raidTempo(145,weaker,C.shinyCtx(s),rule,start,reference);
assert.deepEqual(after,cold,'a changed rank and level must agree with a cold search');
assert.notEqual(after.result.trial.meanWinSteps,mark.result.trial.meanWinSteps);
assert(after.team.every(m=>weaker.includes(m)));
console.log('PASS real Zapdos',prior.trial.meanWinSteps,'to',replay.trial.meanWinSteps,'steps',pick.team.map(m=>m.i).join(','));
