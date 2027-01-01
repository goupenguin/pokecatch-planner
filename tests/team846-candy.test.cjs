'use strict';
const assert=require('node:assert/strict');
global.self=global;
for(const name of ['combat-core569','core','calc','bloc','cf','graduation403'])require('../chrome/'+name+'.js');
const {PCF:F,PCB:B,PCC:C,PCGraduate:G}=global;
const D=Object.fromEntries(['species','bloc','moves','evo','whole403','endgame565'].map(k=>[k,require('../chrome/data/'+k+'.json')]));
const eg=D.endgame565,base=require('../scripts/endgame-controls846.json');
const {makeReplay,days}=require('../scripts/team-replay846.cjs');
const {snap,compare}=makeReplay(F,D);
F.useClient736(snap);F.set(D.bloc,D.moves,D.species,D.evo);
const mon=([i,s])=>G.target({i,s,u:i+':'+s,w:'box'},...eg.tastes[i],snap);
// Reproduce the reported lineup. Never require a Mega by name. A team
// beaten by an available same-slot swap should not be the training target.
const old=base.candy[0].electric.map(mon),challenger=old.map(m=>m.i===383?mon([73831,1]):m);
const dates=days('2026-12-30',4);
const picked=eg.candy.electric.map(mon);
const rows=compare([old,challenger,picked],'electric',dates);
const score=t=>rows.find(r=>r.team===t);
console.log(rows.map(r=>[r.team.map(m=>m.i).join(','),r.avg,F.predictRewardsAvg(r.floors)]));
assert(score(challenger).payout.mean>score(old).payout.mean);
assert(score(picked).payout.mean>score(old).payout.mean,'electric graduation still loses to a simple legal upgrade');
for(const [i,tier] of [eg,eg.allMega].entries())for(const [type,team] of Object.entries(tier.candy)){
  const mons=team.map(mon);
  assert.equal(mons.length,6);assert(F.legal(mons));
  assert(mons.every(m=>G.open408(m,D.whole403,!!i,snap)));
  const ref=F.graduation654(mons,eg,type);
  assert.deepEqual(i?ref.other||ref.team:ref.team,mons.map(m=>m.u));
}
console.log('PASS TEAM846 candy graduation, forms and ordered picker references');

// Every reported average must have a legal control on the other side of
// the Mega decision, including unavailable forms in the planning-only tier.
for(const [all,tier] of [eg,eg.allMega].entries())for(const mode of ['candy','bloc']){
  const proof=tier.proof846[mode];
  assert.deepEqual(Object.keys(proof).sort(),Object.keys(tier[mode]).sort());
  const isMega=team=>team.some(([i])=>C.isMegaForm(i));
  for(const [key,row] of Object.entries(proof)){
    const team=tier[mode][key],control=row.alternative;
    assert(row.checked>=2);
    if(row.backup){
      assert.deepEqual(row.backup,base.withoutShinyArceus[all][key]);
      const reserve=row.backup.map(mon);
      assert(F.legal(reserve));
      assert(reserve.every(m=>G.open408(m,D.whole403,!!all)));
      const ref=F.graduation654(reserve,tier,key);
      assert([ref.team,ref.other,...(ref.checks846||[])].some(t=>F.same654(t,reserve)));
    }
    assert.equal(control.length,team.length);
    assert.notEqual(isMega(control),isMega(team));
    assert((mode==='candy'?F:B).legal(control.map(mon)));
    assert(control.every(([i,s])=>G.open408({i,s},D.whole403,!!all,snap)));
    for(const pair of [row.best,row.old,row.other])assert(pair.length===2&&pair.every(Number.isFinite));
    assert(row.best[0]>=row.old[0]&&row.best[0]>=row.other[0],mode+' '+key+' payout');
    if(all)assert(row.best[0]>=eg.proof846[mode][key].best[0],mode+' '+key+' expanded scope');
  }
}
assert.equal(eg.samples846.candy,require('../scripts/team-search846.cjs').confirmation.length*32);
assert.equal(eg.samples846.bloc,6*256);
console.log('PASS both scopes, 68 paid comparisons, legal Mega and non-Mega controls');
