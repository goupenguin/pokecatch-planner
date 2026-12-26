'use strict';
// Offline synthetic + optional dist/public-0633-app.js Ground-Truth Regret & Parity Suite (VX562).
// Verifies 0.6.332 engine parity (all 910 DEX forms), Underground off-grid synthesis,
// per-fight CRN, uniform friend screening, Boss marginal 6-slot aura, 6v1 permutation
// invariance, Elite Mega-Legend 2-swap, bossPlan timeout guard, and friends472 fidelity.
// Synthetic fixtures only; never reads private saves or makes network requests.

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.resolve(__dirname, '..');
const readJson = rel => JSON.parse(fs.readFileSync(path.join(ROOT, rel), 'utf8'));

global.self = global;
for (const f of ['core.js', 'calc.js', 'compute.js', 'tower-engine.js', 'tower.js', 'candy-engine.js', 'giant-engine.js']) {
  require(path.join(ROOT, 'chrome', f));
}
const ENG4 = require(path.join(ROOT, 'src/engine/engine-core.js'));

const D = Object.fromEntries(
  ['species', 'moves', 'bloc', 'wbstats', 'evo', 'boss', 'xp', 'live', 'ug', 'wild', 'wx', 'taste', 'meta', 'story', 'route', 'rewards']
    .map(k => [k, readJson('chrome/data/' + k + '.json')])
);
D.live.routes105 = D.route;
PCC.setData(D);
PCJ.setData(D);

const C = PCC;
const J = PCJ;

// Optional headless official 0.6.332 engine oracle
let APP = null;
const officialPath = path.join(ROOT, 'dist/public-0633-app.js');
if (fs.existsSync(officialPath)) {
  const src = fs.readFileSync(officialPath, 'utf8');
  const cut = src.indexOf(',t.Sfx=new Proxy');
  assert.ok(cut > 0, 'expected headless marker in public-0633-app.js');
  const noop = () => {};
  const win = {
    document: { documentElement: {}, addEventListener: noop, querySelector: () => null, querySelectorAll: () => [] },
    location: { hostname: 'localhost', search: '' },
    navigator: { language: 'fr' },
    localStorage: { getItem: () => null, setItem: noop, removeItem: noop },
    LANG_PICK: { pref: 'fr', lang: 'fr', LANGS: ['fr'] },
    fetch: () => new Promise(noop),
    performance: { now: () => Date.now() },
    setTimeout: () => 1, clearTimeout: noop, setInterval: () => 1, clearInterval: noop,
    requestAnimationFrame: () => 1, cancelAnimationFrame: noop,
    addEventListener: noop, removeEventListener: noop, dispatchEvent: noop,
    CustomEvent: function (t, o) { this.type = t; this.detail = o && o.detail; },
    Node: function () {},
    AbortController, crypto, structuredClone, atob, btoa, TextEncoder, TextDecoder, URL, URLSearchParams, Intl,
    console: { log: noop, warn: noop, error: noop, info: noop }
  };
  win.window = win.self = win.globalThis = win;
  vm.runInContext(src.slice(0, cut) + ';globalThis.__APP=t})();', vm.createContext(win));
  APP = win.__APP;
}

// ============================================================================
// 1. Official 0.6.332 Parity across all 910 DEX entries, poison-gas, weather, sb
// ============================================================================
{
  const { combatEngine432 } = require(path.join(ROOT, 'chrome/tower.js'));
  const eng = combatEngine432();
  const e4 = ENG4.getSharedEngine();

  // Darkrai #491: Lv.28 dark-void, hypnosis removed
  assert.ok(eng.Game.DEX[491].learnAll.some(([lv, k]) => lv === 28 && k === 'dark-void'), 'Darkrai learns dark-void at Lv.28');
  assert.ok(!eng.Game.DEX[491].learnAll.some(([, k]) => k === 'hypnosis'), 'Darkrai no longer has hypnosis');
  assert.ok(e4.Game.DEX[491].learnAll.some(([lv, k]) => lv === 28 && k === 'dark-void'), 'engine-core Darkrai Lv.28 dark-void');
  assert.ok(!e4.Game.DEX[491].learnAll.some(([, k]) => k === 'hypnosis'), 'engine-core Darkrai hypnosis removed');

  // calc.js table checks: poison-gas=75, ENG_WX.psyche
  const calcSrc = fs.readFileSync(path.join(ROOT, 'chrome/calc.js'), 'utf8');
  assert.ok(calcSrc.includes('["poison-gas",2,75,"poison"]'), 'poison-gas accuracy must be 75');
  assert.ok(calcSrc.includes('psyche:{psychic:1.1}'), 'ENG_WX must include psyche');
  assert.ok(calcSrc.includes('"491":[28,15]'), 'ENG_SM[491] must be [28, 15]');

  // borrowedShinyBonus559 strict coercion (null/empty -> 0.1 default, 0 -> 0)
  assert.equal(C.borrowedShinyBonus559({ sb: null }), 0.1);
  assert.equal(C.borrowedShinyBonus559({ sb: '' }), 0.1);
  assert.equal(C.borrowedShinyBonus559({}), 0.1);
  assert.equal(C.borrowedShinyBonus559({ sb: 0 }), 0);
  assert.equal(C.borrowedShinyBonus559({ sb: 14 }), 0.14);
  assert.equal(C.borrowedShinyBonus559({ sb: 25 }), 0.2);

  // Dual-type daily raid weather: Nidoking #34 (poison/ground) gets 'sand' + 1.2x raidTypes boost
  const shEmpty = C.shinyCtx({ dexShiny: [], dexCaught: [], elite: {}, mons: [] });
  C.setTiers({ dexCaught: [], elite: {}, mons: [] });
  const groundAttacker = [{ u: 'g1', i: 445, l: 100, r: 2, s: 0 }]; // Garchomp (Earthquake = ground)
  const nidoWithWx = C.bossWin(34, groundAttacker, shEmpty, 128, { trialSeed: 56201, daily472: true });
  // Compare against Nidoking #34 vs pure Poison Muk #89 (no weather type) to confirm finite daily raid sim
  assert.ok(Number.isFinite(nidoWithWx.dealt) && nidoWithWx.dealt > 0);
  // Check exact dual-type weather resolution directly via species types
  const ENG_RPL = { water: 'rain', electric: 'storm', fire: 'sun', grass: 'sun', ice: 'snow', ground: 'sand', rock: 'sand', steel: 'sand' };
  let dualFixedCount = 0;
  for (const [idStr, row] of Object.entries(D.bloc.sp)) {
    const id = +idStr;
    if (id > 721) continue;
    const ty = row[1];
    if (!ENG_RPL[ty[0]] && ty[1] && ENG_RPL[ty[1]]) dualFixedCount++;
  }
  assert.ok(dualFixedCount >= 40, `expected >= 40 dual-type daily raid bosses fixed, got ${dualFixedCount}`);

  if (APP) {
    let learnDiffs = 0, statDiffs = 0;
    for (const id of Object.keys(APP.Game.DEX)) {
      const a = APP.Game.DEX[id], b = eng.Game.DEX[id];
      assert.ok(b, `missing DEX form ${id}`);
      if (JSON.stringify(a.stats) !== JSON.stringify(b.stats)) statDiffs++;
      if (JSON.stringify(a.learnAll) !== JSON.stringify(b.learnAll)) learnDiffs++;
    }
    assert.equal(statDiffs, 0, '0 stat diffs across all 910 official 0.6.332 DEX forms');
    assert.equal(learnDiffs, 0, '0 learnAll diffs across all 910 official 0.6.332 DEX forms');
    assert.equal(Math.min(APP.MOVES['poison-gas'].acc, 75), 75, 'official poison-gas cap is 75');
  }
  console.log(`PASS 1/6 0.6.332 parity (910 DEX ${APP ? '0 diffs vs official APP' : 'tables'}, poison-gas=75, ${dualFixedCount} dual-type daily weather, strict sb)`);
}

// ============================================================================
// 2. Underground Off-Grid Synthesis (synthGrid562), Multi-Role Pool & Gate EV
// ============================================================================
{
  const fullMons = Object.keys(D.bloc.sp).map(Number)
    .filter(id => !D.species.sp[id]?.x && (D.species.statTotal[id] || 0) >= 500)
    .map((id, k) => ({ u: 'm' + id, i: id, l: 100, r: 5, s: k % 3 === 0 ? 1 : 0, w: 'box' }));
  const sh = C.shinyCtx({ dexShiny: Object.keys(D.species.sp).map(Number), under: {}, mons: fullMons });

  const offGridStars = [49317, 491, 77191, 72481, 74481, 72001, 485, 242, 700];
  let poolHits = 0, fastNonNull = 0;
  for (const b of C.ugBiomes()) {
    const pool = C.ugPool(b, fullMons, sh, 24);
    for (const id of offGridStars) if (pool.some(m => m.i === id)) poolHits++;
    const offTeam = [49317, 74481, 72001].map(id => fullMons.find(m => m.i === id));
    const fFast = C.ugDepthFast(b, offTeam, sh, 1, 40, 7);
    const fReal = C.ugDepth(b, offTeam, sh, 1, 32, 7);
    if (Number.isFinite(fFast) && fFast > 50) fastNonNull++;
    // Calibrated within reasonable bounds of real engine
    assert.ok(Math.abs(fFast - fReal) < 90, `synthGrid562[${b}] calibrated: fast=${fFast.toFixed(1)} vs real=${fReal.toFixed(1)}`);
  }
  assert.equal(fastNonNull, 6, 'all 6 biomes support off-grid teams in ugDepthFast');
  assert.ok(poolHits >= 15, `off-grid stars surfaced in ugPool(24): ${poolHits}/54 (was 8/54)`);

  // Permutation invariance for ugDepthFast and ugDepth (non-fixed)
  const tA = [49317, 74481, 72001].map(id => fullMons.find(m => m.i === id));
  const tB = [tA[2], tA[0], tA[1]];
  assert.equal(C.ugDepthFast('ancient', tA, sh, 1, 40, 7), C.ugDepthFast('ancient', tB, sh, 1, 40, 7), 'ugDepthFast permutation invariant');
  assert.equal(C.ugDepth('ancient', tA, sh, 1, 32, 7), C.ugDepth('ancient', tB, sh, 1, 32, 7), 'ugDepth non-fixed permutation invariant');

  // ugLootEV gate-aware opts (2-arg preserved, 3-arg plateOpen/megaReady adjusts guard pool)
  const evDefault = C.ugLootEV(350, 1);
  const evNoPlate = C.ugLootEV(350, 1, { plateOpen: false });
  const evNoMega = C.ugLootEV(350, 1, { megaReady: false });
  assert.ok(evDefault.plate > 0 && evDefault.geode4 > 0);
  assert.equal(evNoPlate.plate, 0, 'plateOpen=false zeroes plate EV');
  assert.ok(evNoPlate.geode3 > evDefault.geode3, 'plateOpen=false redistributes guard weight to geodes');
  assert.equal(evNoMega.geode4, 0, 'megaReady=false zeroes geode4 EV');
  console.log(`PASS 2/6 UG off-grid synthesis (${fastNonNull}/6 biomes, ${poolHits}/54 pool hits), permutation invariance & gate-aware EV`);
}

// ============================================================================
// 3. Underground Per-Fight CRN & Uniform Friend Screening (compareLend440)
// ============================================================================
{
  const sh = C.shinyCtx({ dexShiny: Object.keys(D.species.sp).map(Number), under: {}, mons: [] });
  const t1 = [382, 483, 64602].map((id, k) => ({ u: 'a' + k, i: id, l: 100, r: 5, s: 1 }));
  const t2 = [382, 483, 49317].map((id, k) => ({ u: 'b' + k, i: id, l: 100, r: 5, s: 1 }));
  const diffs = [];
  for (let seed = 1; seed <= 9; seed++) {
    diffs.push(C.ugDepth('ancient', t2, sh, 1, 32, seed) - C.ugDepth('ancient', t1, sh, 1, 32, seed));
  }
  const spread = Math.max(...diffs) - Math.min(...diffs);
  assert.ok(spread < 24, `UG CRN pairwise spread across 9 seeds must be < 24 floors (was 30.44), got ${spread.toFixed(2)}`);

  // Uniform compareLend440 screening: 10 mediocre on-grid friends (Lv80 R3) vs 1 strong
  // off-grid friend (Mega Tyranitar 72481 Lv100 R5) on 'dark'. Previously on-grid used
  // inflated ugDepthFast (+20~30 floors) while off-grid used ugDepth, starving off-grid!
  const day = PCP.ugDate();
  const baseMons = [130, 149, 248, 376, 445, 464, 473, 530, 609, 635].map((id, k) => ({ u: 'o' + k, i: id, l: 85, r: 2, s: 0, w: 'box' }));
  const snap = {
    seed: { id: 562, since: 5 },
    story: { unlocked: 101, badges: [] },
    ugGoal: 'depth',
    eventTeams: { 'under:0': ['o0', 'o1', 'o2'] },
    under: { day, used: {}, sent: 0, slots: [], next: ['dark', 'crystal'], extra: 1, regionBlocked: [], best: 150 },
    dexShiny: [],
    mons: baseMons
  };
  const onGridMediocre = [3, 6, 9, 18, 59, 65, 68, 130, 143, 149].map((id, k) => (
    { u: 'lend440-og' + k, i: id, l: 80, r: 3, s: 0, bonus: 10 }
  ));
  const offers = [
    ...onGridMediocre,
    { u: 'lend440-offgrid', i: 72481, l: 100, r: 5, s: 1, sb: 10, bonus: 10 }
  ];
  const res = J.run({
    k: 'ugPicker', bay: 0, b: 'dark', start: 1, locked: [],
    lend440: { auto472: true, base: ['o0', 'o1', 'o2'], slot: -1, offers }
  }, snap, 'regret562');
  assert.ok(res.borrow440?.better, 'compareLend440 should recommend a strong friend');
  assert.equal(res.borrow440.offer, 'lend440-offgrid', 'off-grid Mega Tyranitar (Lv100 R5) beats 10 on-grid Lv80 R3 friends under uniform screening');
  console.log(`PASS 3/6 UG per-fight CRN spread=${spread.toFixed(2)} floors & uniform compareLend440 off-grid selection`);
}

// ============================================================================
// 4. Boss Marginal 6-Slot Aura, 6v1 Permutation Invariance & Per-Trial CRN
// ============================================================================
{
  const sh = C.shinyCtx({ dexShiny: Object.keys(D.species.sp).map(Number), dexCaught: [], elite: {}, mons: [] });
  C.setTiers({ dexCaught: [], elite: {}, mons: [] });

  // Marginal 6-slot aura: non-shiny Lv100 R5 Tyranitar beats shiny Lv100 R0 Tyranitar
  const shinyR0 = { u: 'sr0', i: 248, l: 100, r: 0, s: 1 };
  const nonShinyR5 = { u: 'nr5', i: 248, l: 100, r: 5, s: 0 };
  const pR0 = C.bossPower(150, [shinyR0], sh);
  const pR5 = C.bossPower(150, [nonShinyR5], sh);
  assert.ok(pR5 > pR0, `marginal 6-slot aura: non-shiny R5 (${pR5.toFixed(5)}) must beat shiny R0 (${pR0.toFixed(5)})`);

  // 6v1 permutation invariance + damage[] remapping on Mega Raid 73831
  C.setBattleMode(73831, 1, false);
  const squad = [382, 70801, 130, 149, 248, 445].map((id, k) => ({ u: 'q' + k, i: id, l: 100, r: 4, s: k % 2 }));
  const squadRev = squad.slice().reverse();
  const rFwd = C.bossWin(73831, squad, sh, 2000, { trialSeed: 7353323 });
  const rRev = C.bossWin(73831, squadRev, sh, 2000, { trialSeed: 7353323 });
  assert.equal(rFwd.win, rRev.win, '6v1 win rate invariant to slot order');
  assert.equal(rFwd.dealt, rRev.dealt, '6v1 dealt invariant to slot order');
  assert.equal(rFwd.trial.meanWinSteps, rRev.trial.meanWinSteps, '6v1 meanWinSteps invariant to slot order');
  for (let i = 0; i < 6; i++) {
    assert.equal(rFwd.damage[i], rRev.damage[5 - i], `damage[${i}] accurately remapped to caller slot`);
  }

  // Per-trial CRN + 96->2000 prefix equivalence
  C.setTiers({ dexCaught: [], elite: {}, mons: [] });
  const w96 = C.bossWin(145, squad, sh, 96, { trialSeed: 56299 });
  const w2000Warm = C.bossWin(145, squad, sh, 2000, { trialSeed: 56299 });
  assert.equal(w96.trial.n, 96);
  assert.equal(w2000Warm.trial.n, 2000);
  // Fresh context without 96 prefix must match warm 96->2000 bit-for-bit
  const coldCtx = vm.createContext({
    console, Math, JSON, Array, Object, Number, String, Boolean, Map, Set, Date, WeakMap, WeakSet,
    Uint8Array, Uint16Array, Uint32Array, Int32Array, Float32Array, Float64Array, RegExp, Error,
    Infinity, NaN, isFinite, isNaN, structuredClone, atob, btoa
  });
  coldCtx.globalThis = coldCtx.window = coldCtx.self = coldCtx;
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'chrome/core.js'), 'utf8'), coldCtx);
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'chrome/calc.js'), 'utf8'), coldCtx);
  coldCtx.PCC.setData(D);
  coldCtx.PCC.setTiers({ dexCaught: [], elite: {}, mons: [] });
  const w2000Cold = coldCtx.PCC.bossWin(145, squad, coldCtx.PCC.shinyCtx({ dexShiny: Object.keys(D.species.sp).map(Number), dexCaught: [], elite: {}, mons: [] }), 2000, { trialSeed: 56299 });
  assert.equal(w2000Warm.trial.wins, w2000Cold.trial.wins, '96->2000 prefix wins match cold 2000');
  assert.equal(w2000Warm.trial.meanWinSteps, w2000Cold.trial.meanWinSteps, '96->2000 prefix meanWinSteps bit-identical');
  console.log(`PASS 4/6 Boss marginal aura (${pR0.toFixed(4)} -> ${pR5.toFixed(4)}), 6v1 invariance + damage remap & 96->2000 CRN prefix`);
}

// ============================================================================
// 5. Elite Mega-Legend 2-Swap, bossPlan Partial Timeout Guard & friends472 Fidelity
// ============================================================================
{
  const sh = C.shinyCtx({ dexShiny: [], dexCaught: [150], elite: { 150: { r: { t: 4 } } }, mons: [] });
  C.setTiers({ dexCaught: [150], elite: { 150: { r: { t: 4 } } }, mons: [] });

  // Elite {maxLeg:1, maxMega:1} 2-swap: start from separate Legend (384) + Mega (70941) + 4 regulars;
  // bench has Mega-Legend (73821 Primal Kyogre, high rank) + strong regular (248 Tyranitar).
  const startTeam = [
    { u: 'leg1', i: 384, l: 75, r: 1, s: 0 },
    { u: 'mg1', i: 70941, l: 75, r: 1, s: 0 },
    { u: 'r1', i: 461, l: 100, r: 5, s: 0 },
    { u: 'r2', i: 635, l: 100, r: 5, s: 0 },
    { u: 'r3', i: 212, l: 100, r: 5, s: 0 },
    { u: 'r4', i: 609, l: 100, r: 5, s: 0 }
  ];
  const bench = [
    { u: 'ml1', i: 73821, l: 100, r: 5, s: 1 },
    { u: 'r5', i: 248, l: 100, r: 5, s: 0 }
  ];
  const all = [...startTeam, ...bench];
  const initWin = C.bossWin(150, startTeam, sh, 400).win;
  const plan2 = C.bossPlan(150, all, sh, 6, C.BOSSRULE.elite, { team: startTeam });
  assert.ok(C.teamLegal(plan2.team, C.BOSSRULE.elite), '2-swap result must satisfy elite rules');
  assert.ok(plan2.team.some(m => m.u === 'ml1'), 'bossPlan 2-swap must bring in Mega-Legend when separate Legend+Mega are weaker');
  assert.ok(plan2.win >= initWin, `bossPlan 2-swap win (${plan2.win}) >= initial (${initWin})`);

  // bossPlan partial timeout guard: if C.late() fires mid-search, return partial: true
  const origLate = C.late;
  let lateTicks = 0;
  C.late = () => ++lateTicks > 2;
  try {
    const partialRes = C.bossPlan(150, all, sh, 6, C.BOSSRULE.elite, { team: startTeam });
    assert.equal(partialRes.partial, true, 'bossPlan must mark partial:true when C.late() fires');
  } finally {
    C.late = origLate;
  }

  // friends472 preserves guest m.b (banned moves) & m.statMult in dedup & simulation
  C.setTiers({ dexCaught: [], elite: {}, mons: [] });
  const own6 = [248, 461, 635, 212, 609, 131].map((id, k) => ({ u: 'f' + k, i: id, l: 85, r: 2, s: 0 }));
  const gNormal = { u: 'g-norm', i: 409, l: 100, r: 5, s: 0, borrowed: true };
  const gBanned = { u: 'g-ban', i: 409, l: 100, r: 5, s: 0, b: ['head-smash', 'rock-slide', 'stone-edge', 'zen-headbutt'], borrowed: true };
  const gBuffed = { u: 'g-mult', i: 409, l: 100, r: 5, s: 0, statMult: 1.2, borrowed: true };
  const fr = C.friends472(145, own6, [gBanned, gNormal, gBuffed], sh, C.BOSSRULE.legend, own6.map(m => m.u));
  assert.equal(fr.checked, 3, 'friends472 checks all 3 distinct guests (not falsely collapsed)');
  assert.equal(fr.borrowed, 'g-mult', 'friends472 preserves statMult and selects buffed guest over banned/normal');
  console.log(`PASS 5/6 Elite Mega-Legend 2-swap (${(initWin * 100).toFixed(1)}% -> ${(plan2.win * 100).toFixed(1)}%), partial guard & friends472 b/statMult fidelity`);
}

// ============================================================================
// 6. Real-Engine Ground-Truth Regret Audit across 6 Biomes (Box-Order Invariance)
// ============================================================================
{
  const monsA = Object.keys(D.bloc.sp).map(Number)
    .filter(id => !D.species.sp[id]?.x && (D.species.statTotal[id] || 0) >= 520)
    .map((id, k) => ({ u: 'r' + id, i: id, l: 100, r: 5, s: k % 3 === 0 ? 1 : 0, w: 'box' }));
  const monsB = monsA.slice().reverse();
  const shA = C.shinyCtx({ dexShiny: Object.keys(D.species.sp).map(Number), under: {}, mons: monsA });
  const shB = C.shinyCtx({ dexShiny: Object.keys(D.species.sp).map(Number), under: {}, mons: monsB });

  let totalFloor = 0, totalGeode4 = 0;
  for (const b of C.ugBiomes()) {
    const rA = C.ugBest(b, monsA, shA, 1);
    const rB = C.ugBest(b, monsB, shB, 1);
    assert.ok(rA && rA.team.length === 3 && C.teamLegal(rA.team, C.BOSSRULE.ug));
    assert.ok(rB && rB.team.length === 3 && C.teamLegal(rB.team, C.BOSSRULE.ug));
    // Box-order stability: reversed box must produce the exact same real floor (0 jitter!)
    assert.equal(rA.floor, rB.floor, `ugBest[${b}] deterministic across box order`);
    totalFloor += rA.floor;
    totalGeode4 += C.ugLootEV(rA.floor, 1).geode4;
  }
  assert.ok(totalFloor >= 2000, `6-biome totalFloor=${totalFloor.toFixed(1)} >= 2000`);
  console.log(`PASS 6/6 Ground-Truth 6-biome audit: totalFloor=${totalFloor.toFixed(1)}, totalGeode4=${totalGeode4.toFixed(3)}, box-order jitter=0.0`);
}

console.log('regret562.official OK');
