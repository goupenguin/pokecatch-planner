'use strict';
// Same data, trials and Node process. Separate closures prevent shared memo hits.
const assert = require('node:assert/strict');
const {execFileSync} = require('node:child_process');
const fs = require('node:fs'), path = require('node:path');
const root = path.resolve(__dirname, '..');
global.self = global;
require('../chrome/core.js');
const data = Object.fromEntries(['species','boss','xp','taste','evo','live','bloc','moves','ug','rewards']
  .map(k => [k, require('../chrome/data/' + k + '.json')]));
const ids = [248,376,445,149,373,130,6,9,3,94,65,68,131,143,212,214,229,254,257,260];
const own = ids.map((i,j) => ({u:'m'+j, i, l:100, r:5, s:1, w:'box'}));
const snap = {seed:{id:1,since:1}, mons:own, dexCaught:ids, dexShiny:ids};
function load(src) {
  const page = {PCP};
  new Function('window','globalThis','self',src)(page,page,page);
  const C = page.PCC;
  C.setData(data);
  C.setTiers(snap);
  assert(C.setBattleMode(150,0,false));
  return {C, sh:C.shinyCtx(snap)};
}
const historical = ref => load(execFileSync('git',['show',ref+':chrome/calc.js'],{cwd:root,encoding:'utf8',windowsHide:true}));
// The 5.9 benchmark predates the official change in boss counterattacks.
// Compare its two implementations under the same rules. Test live rules below.
const old = historical('5a072b3fd8ce46c86c4cd5316adea94a044b1f87');
const now = historical('d49acc12c925d7ecf57a92de4f07c4e6db355209');
const live = load(fs.readFileSync(path.join(root,'chrome/calc.js'),'utf8'));

// Poison/status-heavy offers crowd a low-BST, super-effective Sableye out
// of the original top 24. No selected flag or special bonus tier can save it.
const five = [248,6,143,149,131].map((i,j) => ({...own[j],i,s:0,r:4}));
const starters = five.map(m => m.u);
const loan = (i,l,u) => ({u,i,l,r:5,s:0,borrowed:true,statMult:1.1});
const others = Array.from({length:72},(_,j) => loan([45,71,82,181][j%4],100-(j>>2),'f'+j));
const counter = loan(302,99,'g111');
const list = others.concat(counter);
const challenge = ({C,sh},rows) => C.friends472(150,five,rows,sh,C.BOSSRULE.legend,starters);
const start = performance.now();
const fixed = challenge(now,list);
const cold = performance.now()-start;
const missed = challenge(old,list);
assert.equal(now.C.unitsOf([counter],now.C.bossIdx(150),now.sh)[0].eff,2);
assert.notEqual(missed.borrowed,counter.u);
assert.equal(fixed.borrowed,counter.u);
assert.equal(fixed.eligible,73);
assert(fixed.screened<=50 && cold<200,'cold '+cold+'ms, screened '+fixed.screened);
assert(fixed.win>missed.win && fixed.win>fixed.baseWin);
const replay = challenge(old,[counter]);
assert.deepEqual(fixed.team,replay.team);
assert.deepEqual(fixed.trial,replay.trial);
assert.equal(fixed.trial.n,512);
console.log('PASS 73 offers, g111: '+missed.trial.wins+' -> '+fixed.trial.wins+'/512 wins, '+fixed.screened+' screens, cold '+cold.toFixed(2)+' ms');

// With the current rules the best counter wins zero of the first 48.
// It must still reach the 512-fight screen, with no duplicate placements.
const previous = historical('9622819b66ed0a684e518790feba91acbcfda579');
const rightNow = challenge(live,list),prior = challenge(previous,list);
const verify = (engine,pick) => engine.C.raidReplay91(150,pick.team.map(uid=>five.concat(list).find(x=>x.u===uid)),engine.sh);
assert.equal(rightNow.eligible,73);
assert.equal(rightNow.checked,24);
assert.equal(rightNow.screened,24);
assert.equal(rightNow.borrowed,counter.u);
assert.deepEqual(rightNow.trial,challenge(live,[counter]).trial);
assert.equal(rightNow.trial.n,512);
const prevFull=verify(previous,prior),liveFull=verify(live,rightNow);
assert.equal(prevFull.trial.wins,58);assert.equal(liveFull.trial.wins,176);
assert.equal(liveFull.trial.n,4000);
assert.deepEqual(challenge(live,[...list].reverse()).team,rightNow.team);
console.log('PASS LOAN679 73 offers, 24 unique screens, verified wins',prevFull.trial.wins,liveFull.trial.wins);

// An unchanged winner is the parity case, independent of the regret fixture.
const six = own.slice(0,6), base = six.map(m=>m.u), three = own.slice(0,3);
const offers = Array.from({length:73},(_,j)=>({
  u:'g'+j, i:ids[j%ids.length], l:70+j%31, r:j%6, s:j%2, borrowed:true, statMult:1.15
}));
const sort = ({C,sh}) => C.friends472(150,own,offers,sh,C.BOSSRULE.legend,base);
const before = sort(old), after = sort(now);
assert(before.borrowed && before.trial.wins===512);
assert.deepEqual(after,before);
console.log('PASS identical 73-offer result, '+after.borrowed+', '+after.trial.wins+'/512 wins, '+after.screened+' screens');

// In-place changes must invalidate serialized slots, including bans and bonuses.
const changing = {...offers[9],b:[]}, team = [changing,...six.slice(1)];
for (const change of [{},{sb:17},{statMult:1.03},{r:5,l:100},{_o:{rank:3,level:93}},{s:0}]) {
  Object.assign(changing,change);
  if (change.r) changing.b.push('shadow-ball');
  const sim = ({C,sh})=>C.bossWin(150,team,sh,64);
  assert.deepEqual(sim(now),sim(old));
}
for (const [b,n,seed] of [['flooded',64,7],['flooded',32,7],['dark',32,5],['flooded',80,7]]) {
  const depth = ({C,sh})=>{
    const samples=[];
    return [C.ugDepthFast(b,three,sh,1,n,seed,samples),samples,C.ugDepthFast(b,three,sh,1,n,seed)];
  };
  assert.deepEqual(depth(now),depth(old));
}
console.log('PASS boss slot changes and underground prefix samples match 5a072b3');

// Alternate order, exclude warmup and take medians to limit GC/scheduling noise.
function bench(name,fn,n) {
  const a=[],b=[];
  function batch(engine) {
    const t=performance.now();
    for(let i=0;i<n;i++) fn(engine);
    return (performance.now()-t)*1000/n;
  }
  for(let i=0;i<12;i++) {
    if(i%2){b.push(batch(now));a.push(batch(old))}
    else {a.push(batch(old));b.push(batch(now))}
  }
  const median=xs=>xs.slice(3).sort((x,y)=>x-y)[4];
  const prev=median(a), next=median(b);
  console.log(name+' warm median vs 5a072b3: '+prev.toFixed(3)+' -> '+next.toFixed(3)+' us/call, '+(100-100*next/prev).toFixed(1)+'% less time');
  assert(next<=prev*0.8,name+' needs at least 20% less time');
}
bench('friends472 (73)',sort,120);
bench('bossWin',({C,sh})=>C.bossWin(150,six,sh,512),10000);
bench('ugDepthFast',({C,sh})=>C.ugDepthFast('flooded',three,sh,1,32,7),100000);
