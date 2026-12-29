'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { legendaryMegaChromaRules } = require('../scripts/audit-official569.cjs');

const root = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, 'chrome', file), 'utf8');
const calc = read('calc.js');
const lzt = JSON.parse(calc.match(/const LZT=(\{.*\});/)[1]);
const ctx = vm.createContext({ console, performance, setTimeout, clearTimeout });
ctx.self = ctx.window = ctx;
for (const file of ['combat-core569.js', 'core.js', 'calc.js', 'boss-calc584.js']) {
  vm.runInContext(read(file), ctx, { filename: file });
}
const C = ctx.PCC, BC = ctx.PCBossCalc584;
const D = {};
for (const name of 'meta species boss bloc moves guides live mega ug xp taste wx'.split(' ')) {
  D[name] = JSON.parse(read('data/' + name + '.json'));
}
C.setData(D);

// id, normal, Chroma, official power multiplier, Elite I–V if distinct
const rows = [
  [71501, [3, .925], [2.4, .892625], .965, [[3, .96], [3, .95], [3, .945], [3, .935], [3, .925]]],
  [71502, [3.6, .87], [2.88, .8439], .97, [[3.6, .925], [3.6, .91], [3.6, .9], [3.6, .885], [3.6, .87]]],
  [73801, [3.9, .89], [3.12, .8633], .97],
  [73811, [4.2, .875], [3.36, .8575], .98],
  [73821, [3.9, .64], [3.12, .6144], .96],
  [73831, [3.6, .55], [2.88, .528], .96],
  [73841, [3.6, .615], [2.88, .5904], .96],
  [77191, [4.5, 1.225], [3.6, 1.176], .96]
];
C.setTiers({legacyBoss677:true});
for (const [id, n, c, power, e = n] of rows) {
  const row = lzt[id];
  assert.deepEqual(row.n,n,'normal '+id);
  for(let j=1;j<=5;j++){
    assert(C.setBattleMode(id,j,false));
    const {hp,pwr}=C.zoneInfo(id);
    assert.deepEqual([hp,pwr],Array.isArray(e[0])?e[j-1]:e,'Elite '+id+' #'+j);
  }
  assert.deepEqual([row.c[0],row.p353[1]],c,'Chroma '+id);
  assert.ok(C.setBattleMode(id, 5, true));
  const [hs, ps, aura, tier, shiny] = C.tierScaleOf(id);
  // Division of stored decimal pairs can differ by one floating-point step.
  assert.ok(Math.abs(hs - .8) <= Number.EPSILON && Math.abs(ps - power) <= Number.EPSILON, 'scale ' + id);
  assert.deepEqual([aura, tier, shiny], [0, 5, 1]);
  assert.ok(C.setBattleMode(id, 5, false));
  assert.deepEqual([...C.tierScaleOf(id)], [1, 1, 0, 5, 0], 'Elite V ' + id);
}
console.log('PASS VX611A 8/8 LZT normal, Elite I-V, Chroma and mode scales');

const legacy = 've={144:[.83,1],145:[.9,1.05],150:[.85,1]}';
assert.deepEqual(legendaryMegaChromaRules(legacy, calc), {});
const fixture = legacy.slice(0, -1) + ',' + rows.map(([id, , , p]) => id + ':[.8,' + p + ']').join(',') + '}';
const checks = legendaryMegaChromaRules(fixture, calc);
assert.equal(Object.keys(checks).length, 8);
assert.ok(Object.values(checks).every(Boolean));
const stale = calc.replace('"p353":[0.55,0.528]', '"p353":[0.55,0.55]');
assert.notEqual(stale,calc);
assert.equal(legendaryMegaChromaRules(fixture, stale).legendaryMegaChroma73831, false);
assert.equal(legendaryMegaChromaRules(fixture.replace(',71501:[.8,0.965]', ''), calc).legendaryMegaChroma71501, false);
console.log('PASS VX611A audit skips legacy and rejects stale values or partial tables');

const bundle = [
  path.join(root, 'dist', 'public-06342-app.js'),
  path.join(require('node:os').homedir(), 'Documents', 'ChatGPT', 'pokecatch planner', 'dist', 'public-06342-app.js')
].find(file => fs.existsSync(file));
if (bundle) {
  const src = fs.readFileSync(bundle, 'utf8');
  const le = src.match(/\bLe=\{(144:\[\.83,1\][^{}]*)\}/)[1];
  const audited = legendaryMegaChromaRules(src, calc);
  for (const [id, , , power] of rows) {
    const pair = le.match(new RegExp('\\b' + id + ':\\[([\\d.]+),([\\d.]+)\\]'));
    assert.deepEqual(pair?.slice(1).map(Number), [.8, power], 'Le ' + id);
    assert.equal(audited['legendaryMegaChroma' + id], true);
  }
  console.log('PASS VX611A official 0.6.342 Le parity 8/8');
} else console.log('SKIP VX611A public-06342-app.js absent');

const snap = { legacyBoss677:true, seed: { id: 42, since: 1000 }, dexCaught: [], dexShiny: [], elite: {}, mons: [] };
C.ensureTiers(snap);
const sh = C.shinyCtx(snap), samples = 400, trialSeed = 611;
const initial = C.tierKey();
// Fixed-seed results recorded on 812d2a5 before changing the Chroma table.
for (const [bid, ids, eliteHp, eliteWins, oldShinyHp, oldShinyWins] of [
  [73831, [73821, 130, 230, 149, 373, 445], 25231, 0, 27742, 0],
  [73821, [644, 598, 70031, 460, 230, 407], 27334, 396, 30054, 243]
]) {
  const slots = ids.map(species => ({
    species, level: 100, rank: 5, shiny: true,
    ...(bid === 73821 ? { taste: { up: { atk: 25 } }, borrowed: species === 230, tier: 4, sb: 20 } : {})
  }));
  const members = slots.map(BC.toSimMember);
  function simulate(mode) {
    assert.ok(C.setBattleMode(bid, 5, mode === 'chroma'));
    const direct = C.bossWin(bid, members, sh, samples, { trialSeed });
    C.ensureTiers(snap);
    const result = BC.simulateTeam({ bid, mode, slots, snap, C, D, sh, samples, trialSeed });
    assert.ok(result.ok, result.err);
    assert.equal(result.issues.length, 0);
    assert.equal(C.tierKey(), initial, 'panel must restore snapshot tiers');
    assert.deepEqual([result.hp, result.win, result.wins, result.samples],
      [direct.trial.hp, direct.win, direct.trial.wins, samples]);
    return result;
  }
  const elite = simulate('elite5'), shiny = simulate('chroma'), replay = simulate('elite5');
  // 812d2a5 added the daily-only friendship multiplier to the Kyogre guest.
  // Replay that historical input separately, then verify the real zone rules.
  if (bid === 73821) {
    assert.equal(members.find(m=>m.borrowed).statMult,1);
    C.setBattleMode(bid,5,false);
    const historical=members.map(m=>m.borrowed?{...m,statMult:1.15}:m);
    const previous=C.bossWin(bid,historical,sh,samples,{trialSeed});
    assert.deepEqual([previous.trial.hp,previous.trial.wins],[eliteHp,eliteWins]);
    C.setBattleMode(bid,5,true);
    const historicalShiny=C.bossWin(bid,historical,sh,samples,{trialSeed});
    assert.equal(historicalShiny.trial.wins,397);
    assert(historicalShiny.win>=previous.win&&historicalShiny.trial.wins>oldShinyWins);
    C.ensureTiers(snap);
  }
  for (const r of [elite, replay]) assert.deepEqual([r.hp, r.wins], [eliteHp, bid===73821?388:eliteWins]);
  // Chroma has an independent 10% shiny stat boost. Scale the old shiny HP,
  // allowing one point for flooring, and compare Elite V separately.
  assert.ok(Math.abs(shiny.hp - oldShinyHp * .8) < 1 && shiny.hp < elite.hp);
  assert.equal(shiny.wins,bid===73821?385:7);
  assert.ok(shiny.wins > oldShinyWins, 'win comparison ' + bid);
  if(bid===73831)assert(shiny.win>=elite.win);
  console.log('PASS VX611A ' + bid + ' bossWin=simulateTeam Chroma HP ' + oldShinyHp + ' -> ' + shiny.hp +
    ', wins ' + oldShinyWins + ' -> ' + shiny.wins + '/400, Elite V HP ' + elite.hp + ' wins ' + elite.wins + '/400');
}
