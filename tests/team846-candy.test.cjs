'use strict';
const assert=require('node:assert/strict');
global.self=global;
for(const name of ['combat-core569','core','calc','bloc','cf','graduation403'])require('../chrome/'+name+'.js');
const {PCF:F,PCGraduate:G}=global;
const D=Object.fromEntries(['species','bloc','moves','evo','whole403','endgame565'].map(k=>[k,require('../chrome/data/'+k+'.json')]));
const eg=D.endgame565,base=require('../scripts/endgame-6589.json');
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
  assert(mons.every(m=>G.open408(m,D.whole403,!!i)));
  const ref=F.graduation654(mons,eg,type);
  assert.deepEqual(i?ref.other||ref.team:ref.team,mons.map(m=>m.u));
}
console.log('PASS TEAM846 candy graduation, forms and ordered picker references');
