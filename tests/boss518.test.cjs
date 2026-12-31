'use strict';
// Offline synthetic regression & counterexample test suite for boss 100%-win tempo
// (C.bossTime514, C.bossFaster514, C.bossUpgrade514, C.raidTempo, C.bossPlan,
//  C.friends472, compute.js boss quick-path, worker.js compare91 & friends472).
//
// Portable across dist/boss518.test.cjs and tests/boss518.test.cjs (no cwd dependency).
// Synthetic data only; never reads private saves, makes network calls, or edits source.
// Usage:
//   node tests/boss518.test.cjs (all counterexamples are blocking)

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.resolve(__dirname, '..');
const CHROME = path.join(ROOT, 'chrome');

const readChrome = rel => fs.readFileSync(path.join(CHROME, rel), 'utf8');
const DATA_KEYS = ['species', 'boss', 'bloc', 'moves', 'taste', 'live', 'evo', 'xp'];
const DATA = Object.fromEntries(
  DATA_KEYS.map(k => [k, JSON.parse(readChrome(`data/${k}.json`))])
);

function makeGlobals(extra = {}) {
  const ctx = {
    console, Math, JSON, Array, Object, Number, String, Boolean, Map, Set, Date,
    Promise, WeakMap, WeakSet, BigInt, Uint8Array, Uint16Array, Uint32Array,
    Int32Array, Float32Array, Float64Array, RegExp, Error, TypeError, RangeError,
    Infinity, NaN, isFinite, isNaN, parseInt, parseFloat, encodeURIComponent,
    decodeURIComponent, Intl, structuredClone, setTimeout, clearTimeout,
    ...extra
  };
  ctx.globalThis = ctx;
  ctx.window = ctx;
  ctx.self = ctx;
  return ctx;
}

function loadCalc(withCompute = false) {
  const ctx = vm.createContext(makeGlobals());
  vm.runInContext(readChrome('combat-core569.js'), ctx, { filename: 'combat-core569.js' });
  vm.runInContext(readChrome('core.js'), ctx, { filename: 'core.js' });
  vm.runInContext(readChrome('calc.js'), ctx, { filename: 'calc.js' });
  if (withCompute) {
    vm.runInContext(readChrome('compute.js'), ctx, { filename: 'compute.js' });
    ctx.PCJ.setData(DATA);
  } else {
    ctx.PCC.setData(DATA);
  }
  return ctx;
}

function loadWorker() {
  const replies = [];
  const ctx = vm.createContext(makeGlobals({
    __PCP_BASE: '',
    navigator: { userAgent: 'node-offline-test' },
    postMessage: msg => { if (msg?.t !== 'prog') replies.push(msg); },
    importScripts: (...files) => {
      for (const f of files) {
        vm.runInContext(readChrome(f), ctx, { filename: f });
      }
    },
    fetch: async url => {
      const name = String(url).replace(/^.*data\//, '');
      return {
        ok: true,
        json: async () => JSON.parse(readChrome(`data/${name}`))
      };
    }
  }));
  vm.runInContext(readChrome('worker.js'), ctx, { filename: 'worker.js' });
  async function send(data) {
    const before = replies.length;
    await ctx.onmessage({ data });
    assert.equal(replies.length, before + 1, `worker must post one reply for ${data.t}`);
    return replies[before];
  }
  return { ctx, send };
}

const mon = (i, u, l = 100, r = 5, s = false) => ({ u: String(u), i, l, r, s });
const sim = (n, meanWinSteps, wins = n, extra = {}) => ({
  win: wins / n,
  dealt: wins === n ? 1 : 0.99,
  samples: n,
  trial: { n, wins, meanTurns: 4, meanWinSteps, ...(extra.trial || {}) },
  ...extra
});
const replay = (meanWinSteps, wins = 4000, streams = null, extra = {}) => {
  const s = streams || [
    Math.min(2000, wins) / 2000,
    Math.max(0, wins - 2000) / 2000
  ];
  return {
    win: wins / 4000,
    dealt: wins === 4000 ? 1 : 0.99,
    samples: 4000,
    streams: s,
    trial: { n: 4000, wins, meanTurns: 4, meanWinSteps },
    ...extra
  };
};

// Shared synthetic squads against Zapdos (145) normal mode (no private saves).
const BASE_SNAP = { client640: true, dexCaught: [], elite: {}, mons: [] };
// Both slowTeam and fastTeam win 2000/2000 & 4000/4000 & 512/512; fastTeam swaps Lapras (131) -> Rampardos (409).
const SLOW_TEAM = [248, 473, 461, 464, 471, 131].map((i, k) => mon(i, 'm' + k, 100, 5));
const FAST_TEAM = [248, 473, 461, 464, 471, 409].map((i, k) => mon(i, k === 5 ? 'm10' : 'm' + k, 100, 5));
// Exact 3999/4000 team on Zapdos (145) normal (0.6.401 streams [1, 0.9995], faster meanWinSteps than SLOW_TEAM!).
const TEAM_3999 = [
  mon(248, 't0', 100, 5),
  mon(473, 't1', 100, 5),
  mon(461, 't2', 100, 5),
  mon(464, 't3', 51, 5),
  mon(471, 't4', 51, 5),
  mon(131, 't5', 95, 0)
];
// Sub-100% real engine teams on Zapdos (145) normal for 2% protection (+1.6% blocked, +2.375% allowed).
const SUB_TEAM = lv => [
  mon(248, `s${lv}_0`, 100, 5),
  mon(473, `s${lv}_1`, 100, 5),
  mon(461, `s${lv}_2`, lv, 4),
  mon(464, `s${lv}_3`, lv, 4),
  mon(471, `s${lv}_4`, lv, 4),
  mon(131, `s${lv}_5`, 50, 0)
];

(async () => {
  const { PCC: C } = loadCalc();
  C.setTiers(BASE_SNAP);
  const sh = C.shinyCtx(BASE_SNAP);

  // =========================================================================
  // 1. C.bossTime514 & C.bossFaster514 unit contracts and boundaries
  // =========================================================================
  assert.equal(C.bossTime514(sim(2000, 10)), 28000);
  assert.equal(C.bossTime514(sim(2000, 10), 4), 11200);
  for (const bad of [
    null,
    undefined,
    { win: 1 },
    sim(2000, 0),
    sim(2000, -1),
    sim(2000, NaN),
    sim(2000, Infinity),
    sim(2000, 10, 0),
    { ...sim(2000, 10), cut: true },
    { ...sim(2000, 10), invalid: true }
  ]) {
    assert.equal(C.bossTime514(bad), null, `bossTime514 rejects invalid input: ${JSON.stringify(bad)}`);
  }

  // Both full wins: strictly faster wins; slower or equal loses.
  assert.equal(C.bossFaster514(sim(2000, 12), sim(2000, 15)), true);
  assert.equal(C.bossFaster514(sim(2000, 15), sim(2000, 12)), false);
  assert.equal(C.bossFaster514(sim(2000, 12), sim(2000, 12)), false);
  assert.equal(C.bossFaster514(sim(512, 12), sim(512, 15), 512), true);
  assert.equal(C.bossFaster514(sim(4000, 12), sim(4000, 15), 4000), true);

  // Non-full wins (3999/4000, 1999/2000, 511/512) NEVER treated as full win,
  // even when faster or even when win:1 is spoofed with wins:n-1!
  assert.equal(C.bossFaster514(sim(4000, 5, 3999), sim(4000, 20, 4000), 4000), false);
  assert.equal(C.bossFaster514(sim(4000, 20, 4000), sim(4000, 5, 3999), 4000), false);
  assert.equal(C.bossFaster514(sim(4000, 5, 3999), sim(4000, 20, 3999), 4000), false);
  assert.equal(C.bossFaster514({ win: 1, trial: { n: 4000, wins: 3999, meanWinSteps: 5 } }, sim(4000, 20, 4000), 4000), false);
  assert.equal(C.bossFaster514(sim(2000, 5, 1999), sim(2000, 20, 2000)), false);
  assert.equal(C.bossFaster514(sim(512, 5, 511), sim(512, 20, 512), 512), false);
  // Sample mismatch / non-positive n / cut / invalid rejected.
  assert.equal(C.bossFaster514(sim(2000, 5), sim(4000, 20), 4000), false);
  assert.equal(C.bossFaster514(sim(2000, 5), sim(2000, 20), 0), false);
  assert.equal(C.bossFaster514({ ...sim(2000, 5), cut: true }, sim(2000, 20)), false);
  console.log('PASS 1/6 C.bossTime514 & C.bossFaster514 boundaries');

  // =========================================================================
  // 2. C.bossUpgrade514: real raidReplay91 (4000/4000, exact 3999/4000, 2% guard)
  // =========================================================================
  const rSlow91 = C.raidReplay91(145, SLOW_TEAM, sh);
  const rFast91 = C.raidReplay91(145, FAST_TEAM, sh);
  const r3999 = C.raidReplay91(145, TEAM_3999, sh);

  assert.equal(rSlow91.win, 1);
  assert.equal(rSlow91.trial.wins, 4000);
  assert.equal(rSlow91.trial.n, 4000);
  assert.equal(rFast91.win, 1);
  assert.equal(rFast91.trial.wins, 4000);
  assert.equal(rFast91.trial.n, 4000);
  assert.ok(rFast91.trial.meanWinSteps < rSlow91.trial.meanWinSteps - 5,
    `expected fastTeam (${rFast91.trial.meanWinSteps}) significantly faster than slowTeam (${rSlow91.trial.meanWinSteps})`);

  assert.equal(C.bossUpgrade514(rFast91, rSlow91), true, 'faster 4000/4000 replaces slower 4000/4000');
  assert.equal(C.bossUpgrade514(rSlow91, rFast91), false, 'slower 4000/4000 never replaces faster 4000/4000');

  // Real EXACT 3999/4000 from engBossWin/raidReplay91!
  assert.equal(r3999.trial.n, 4000);
  assert.equal(r3999.trial.wins, 3999, 'synthetic TEAM_3999 must hit exact 3999/4000');
  assert.equal(r3999.win, 3999 / 4000);
  assert.ok(r3999.trial.meanWinSteps < rSlow91.trial.meanWinSteps,
    `TEAM_3999 (${r3999.trial.meanWinSteps}) is faster than SLOW_TEAM (${rSlow91.trial.meanWinSteps}) yet not 4000/4000`);
  assert.equal(C.bossFaster514(r3999, rSlow91, 4000), false, '3999/4000 is NOT full win in bossFaster514');
  assert.equal(C.bossUpgrade514(r3999, rSlow91), false, 'faster 3999/4000 must NOT replace 4000/4000');
  assert.equal(C.bossUpgrade514(rSlow91, r3999), false, '4000/4000 over 3999/4000 (+0.025% < 2%) keeps 2% anti-false-swap guard');

  // Unit 2% anti-false-swap checks:
  // (a) +1.9% with both streams improving -> blocked (< 2%)
  assert.equal(C.bossUpgrade514(
    replay(10, 3276, [0.819, 0.819]),
    replay(20, 3200, [0.800, 0.800])
  ), false, '+1.9% below 2% threshold must not upgrade');
  // (b) +3.0% overall, but only ONE stream improves -> blocked
  assert.equal(C.bossUpgrade514(
    replay(10, 3320, [0.870, 0.790]),
    replay(20, 3200, [0.800, 0.800])
  ), false, 'single-stream improvement must not upgrade');
  // (c) +3.0% overall, BOTH streams strictly improve -> allowed (even if slower)
  assert.equal(C.bossUpgrade514(
    replay(30, 3320, [0.820, 0.840]),
    replay(10, 3200, [0.790, 0.810])
  ), true, '+3.0% on both streams upgrades even with slower steps');
  // (d) 3999/4000 vs 3999/4000 unit -> never upgrades on speed
  assert.equal(C.bossUpgrade514(
    replay(5, 3999, [1, 1999 / 2000]),
    replay(25, 3999, [1, 1999 / 2000])
  ), false, '3999/4000 vs 3999/4000 never uses full-win speed tiebreak');

  // Real engine sub-100% 2% protection check on Zapdos (145) normal:
  const rSub85 = C.raidReplay91(145, SUB_TEAM(85), sh);
  const rSub86 = C.raidReplay91(145, SUB_TEAM(86), sh);
  const rSub88 = C.raidReplay91(145, SUB_TEAM(88), sh);
  assert.ok(rSub86.win - rSub85.win > 0.01 && rSub86.win - rSub85.win < 0.02,
    `expected +1%..+2% real gain, got ${(rSub86.win - rSub85.win).toFixed(5)}`);
  assert.ok(rSub86.streams.every((v, i) => v > rSub85.streams[i]), 'both streams improve for lv86 vs lv85');
  assert.equal(C.bossUpgrade514(rSub86, rSub85), false, 'real +1.6% gain on both streams blocked by 2% guard');
  assert.ok(rSub88.win - rSub85.win >= 0.02 && rSub88.streams.every((v, i) => v > rSub85.streams[i]));
  assert.equal(C.bossUpgrade514(rSub88, rSub85), true, 'real +2.375% gain on both streams allowed');
  console.log(
    `PASS 2/6 C.bossUpgrade514 real 4000/4000 (${rSlow91.trial.meanWinSteps.toFixed(2)} -> ${rFast91.trial.meanWinSteps.toFixed(2)}), ` +
    `real 3999/4000 (${r3999.trial.meanWinSteps.toFixed(2)}), real 2% guard (+${((rSub86.win - rSub85.win) * 100).toFixed(2)}% blocked, +${((rSub88.win - rSub85.win) * 100).toFixed(2)}% allowed)`
  );

  // =========================================================================
  // 3. C.raidTempo, engBossWin prefix cache, C.bossPlan & compute.js quick-path
  // =========================================================================
  const rSlow2000 = C.bossWin(145, SLOW_TEAM, sh, 2000);
  assert.equal(rSlow2000.win, 1);
  assert.equal(rSlow2000.trial.wins, 2000);

  const bench = [mon(409, 'm10', 100, 5), mon(142, 'm11', 100, 5), mon(376, 'm12', 100, 5)];
  const pool = [...SLOW_TEAM, ...bench];
  const tempo = C.raidTempo(145, pool, sh, C.BOSSRULE.plain, SLOW_TEAM, rSlow2000);
  assert.equal(tempo.result.win, 1);
  assert.equal(tempo.result.trial.wins, 2000);
  assert.equal(tempo.result.trial.n, 2000);
  assert.ok(tempo.result.trial.meanWinSteps < rSlow2000.trial.meanWinSteps - 5,
    `raidTempo must find faster 2000/2000 squad (${tempo.result.trial.meanWinSteps} vs ${rSlow2000.trial.meanWinSteps})`);
  assert.ok(tempo.team.some(m => m.u === 'm10'), 'raidTempo should bring in Rampardos (m10)');

  // Verify engBossWin 96->2000 prefix cache produces bit-for-bit identical meanWinSteps as cold 2000 run.
  const coldEnv = loadCalc();
  coldEnv.PCC.setTiers(BASE_SNAP);
  const coldFast = coldEnv.PCC.bossWin(145, tempo.team, coldEnv.PCC.shinyCtx(BASE_SNAP), 2000);
  assert.equal(tempo.result.win, coldFast.win);
  assert.equal(tempo.result.trial.wins, coldFast.trial.wins);
  assert.equal(tempo.result.trial.meanWinSteps, coldFast.trial.meanWinSteps, '96->2000 prefix cache matches cold 2000');

  // Real C.bossPlan starting from SLOW_TEAM reaches C.raidTempo and picks the faster 2000/2000 team.
  const planned = C.bossPlan(145, pool, sh, 6, C.BOSSRULE.plain, { team: SLOW_TEAM });
  assert.equal(planned.win, 1);
  assert.equal(planned.trial.wins, 2000);
  assert.ok(planned.trial.meanWinSteps < rSlow2000.trial.meanWinSteps - 5,
    `bossPlan must optimize 100%-win clear steps via raidTempo (${planned.trial.meanWinSteps})`);

  // Real compute.js boss quick-path (q1.win >= 0.9995 -> Cc.raidTempo).
  const compEnv = loadCalc(true);
  const compSnap = {
    ...BASE_SNAP,
    mons: [...SLOW_TEAM, mon(409, 'm10', 100, 5)]
  };
  compEnv.PCC.setTiers(compSnap);
  let tempoHits = 0;
  const origCompTempo = compEnv.PCC.raidTempo;
  compEnv.PCC.raidTempo = (...args) => { tempoHits++; return origCompTempo(...args); };
  const compRes = compEnv.PCJ.run({ k: 'boss', bid: 145, size: 6, rule: C.BOSSRULE.plain, noUps: 1 }, compSnap, 'test');
  compEnv.PCC.raidTempo = origCompTempo;
  assert.equal(tempoHits, 1, 'compute.js boss quick-path must invoke Cc.raidTempo');
  assert.equal(compRes.win, 1);
  assert.equal(compRes.trial.wins, 2000);
  assert.ok(compRes.team.includes('m10'), 'compute.js quick-path must include Rampardos (m10)');
  assert.ok(compRes.trial.meanWinSteps < rSlow2000.trial.meanWinSteps - 5,
    `compute.js quick-path must return faster 2000/2000 team (${compRes.trial.meanWinSteps} vs ${rSlow2000.trial.meanWinSteps})`);

  // Targeted raidTempo non-full boundaries:
  // (a) Non-mc boss with 1999/2000 initialResult is NOT treated as full win -> returns fallback immediately.
  const realBossWin = C.bossWin;
  let calls = 0;
  C.bossWin = (...args) => { calls++; return realBossWin(...args); };
  const fb1999 = C.raidTempo(145, pool, sh, C.BOSSRULE.plain, SLOW_TEAM, sim(2000, 80, 1999));
  assert.deepEqual(fb1999.team, SLOW_TEAM);
  assert.equal(calls, 0, 'raidTempo on non-mc boss must not run perfect-speed search for 1999/2000');
  // (b) 2000/2000 initialResult is NEVER replaced by a faster candidate that drops to 1999/2000 at n=2000.
  C.bossWin = (id, t, _sh, n) => {
    const N = Math.min(2000, n);
    const hasFast = t.some(m => m.u === 'm10');
    return hasFast
      ? sim(N, 10, N === 2000 ? 1999 : N) // passes 96-screen at 96/96, drops 1/2000 at full verify
      : sim(N, 80, N);
  };
  const guarded = C.raidTempo(145, pool, sh, C.BOSSRULE.plain, SLOW_TEAM, sim(2000, 80, 2000));
  assert.deepEqual(guarded.team, SLOW_TEAM, 'faster 1999/2000 candidate must not replace 2000/2000 team');
  assert.equal(guarded.result.trial.wins, 2000);
  C.bossWin = realBossWin;
  console.log(
    `PASS 3/6 C.raidTempo, C.bossPlan, compute.js quick-path & prefix cache ` +
    `(${rSlow2000.trial.meanWinSteps.toFixed(2)} -> ${tempo.result.trial.meanWinSteps.toFixed(2)})`
  );

  // =========================================================================
  // 4. C.friends472 real engine path + 511/512 non-full boundaries
  // =========================================================================
  const gFast = { ...mon(409, 'g_409', 100, 5), borrowed: true };
  const gSlow = { ...mon(131, 'g_131', 100, 5), borrowed: true };

  // Real engine: both base (SLOW_TEAM) and guest (g_409) win 512/512; faster guest wins.
  const frFast = C.friends472(145, SLOW_TEAM, [gFast], sh, C.BOSSRULE.legend, SLOW_TEAM.map(m => m.u));
  assert.equal(frFast.baseWin, 1);
  assert.equal(frFast.baseTrial.wins, 512);
  assert.equal(frFast.win, 1);
  assert.equal(frFast.trial.wins, 512);
  assert.equal(frFast.borrowed, 'g_409', 'friends472 must pick faster 512/512 guest');
  assert.ok(frFast.trial.meanWinSteps < frFast.baseTrial.meanWinSteps - 5);

  // Real engine: base is FAST_TEAM (512/512), guest g_131 is slower 512/512 -> keep base.
  const frKeep = C.friends472(145, FAST_TEAM, [gSlow], sh, C.BOSSRULE.legend, FAST_TEAM.map(m => m.u));
  assert.equal(frKeep.baseWin, 1);
  assert.equal(frKeep.win, 1);
  assert.equal(frKeep.borrowed, null, 'friends472 must never replace faster 512/512 base with slower guest');
  assert.deepEqual(frKeep.team, FAST_TEAM.map(m => m.u));

  // Targeted 511/512 boundaries in C.friends472:
  // (a) faster 511/512 guest must NOT replace 512/512 base.
  // (b) faster 511/512 guest must NOT replace 511/512 base either.
  for (const baseWins of [512, 511]) {
    C.bossWin = (id, t, _sh, n) => {
      const hasGuest = t.some(m => m.borrowed);
      if (n === 48) return sim(48, hasGuest ? 10 : 80, 48);
      return sim(n, hasGuest ? 10 : 80, hasGuest ? n - 1 : baseWins);
    };
    const r = C.friends472(145, SLOW_TEAM, [gFast], sh, C.BOSSRULE.legend, SLOW_TEAM.map(m => m.u));
    assert.equal(r.borrowed, null, `511/512 faster guest must not replace ${baseWins}/512 base`);
    assert.deepEqual(r.team, SLOW_TEAM.map(m => m.u));
  }
  C.bossWin = realBossWin;
  console.log(
    `PASS 4/6 C.friends472 real 512/512 speed preference ` +
    `(${frFast.baseTrial.meanWinSteps.toFixed(2)} -> ${frFast.trial.meanWinSteps.toFixed(2)}) & 511/512 guards`
  );

  // =========================================================================
  // 5. chrome/worker.js real end-to-end: compare91 & friends472 (kind:'boss')
  // =========================================================================
  const worker = loadWorker();
  const sub85 = SUB_TEAM(85), sub86 = SUB_TEAM(86), sub88 = SUB_TEAM(88);
  const wSnap = {
    ...BASE_SNAP,
    mons: [...SLOW_TEAM, mon(409, 'm10', 100, 5), ...TEAM_3999, ...sub85, ...sub86, ...sub88]
  };
  const cmp91 = (current, plan) => worker.send({
    t: 'compare91',
    base: 'data/',
    bid: 145,
    snap: wSnap,
    current: current.map(m => m.u),
    plan: plan.map(m => m.u)
  });

  // 5a. compare91: 4000/4000 faster vs slower
  const cFast = await cmp91(SLOW_TEAM, FAST_TEAM);
  assert.equal(cFast.error, undefined);
  assert.equal(cFast.result.current, 1);
  assert.equal(cFast.result.plan, 1);
  assert.equal(cFast.result.upgrade, true, 'worker compare91 upgrades to faster 4000/4000 plan');
  assert.ok(cFast.result.planTrial.meanWinSteps < cFast.result.currentTrial.meanWinSteps - 5);

  const cSlow = await cmp91(FAST_TEAM, SLOW_TEAM);
  assert.equal(cSlow.result.upgrade, false, 'worker compare91 rejects slower 4000/4000 plan');

  // 5b. compare91: 4000/4000 vs real 3999/4000 (faster) -> false in BOTH directions
  const cTo3999 = await cmp91(SLOW_TEAM, TEAM_3999);
  assert.equal(cTo3999.result.planTrial.wins, 3999);
  assert.equal(cTo3999.result.upgrade, false, 'worker compare91 rejects faster 3999/4000 over 4000/4000');

  const cFrom3999 = await cmp91(TEAM_3999, SLOW_TEAM);
  assert.equal(cFrom3999.result.currentTrial.wins, 3999);
  assert.equal(cFrom3999.result.planTrial.wins, 4000);
  assert.equal(cFrom3999.result.upgrade, false, 'worker compare91 keeps 2% guard on 3999/4000 -> 4000/4000');

  // 5c. compare91: real sub-100% 2% protection (+1.6% blocked, +2.375% allowed)
  const cSubSmall = await cmp91(sub85, sub86);
  assert.equal(cSubSmall.result.upgrade, false, 'worker compare91 blocks +1.6% gain');
  const cSubBig = await cmp91(sub85, sub88);
  assert.equal(cSubBig.result.upgrade, true, 'worker compare91 allows +2.375% gain on both streams');

  // 5d. worker friends472 (kind:'boss'):
  const wf = (current, baseTeam, offers, snapObj) => worker.send({
    t: 'friends472',
    kind: 'boss',
    base: 'data/',
    bid: 145,
    snap: snapObj,
    rule: C.BOSSRULE.legend,
    current: current.map(m => m.u),
    team: baseTeam.map(m => m.u),
    offers
  });

  // Both 4000/4000: faster guest upgrades through worker friends472 + raidReplay91 + bossUpgrade514
  const wfUp = await wf(SLOW_TEAM, SLOW_TEAM, [gFast], { ...BASE_SNAP, mons: SLOW_TEAM });
  assert.equal(wfUp.error, undefined);
  assert.equal(wfUp.result.retained, undefined, 'faster 4000/4000 guest should not be retained away');
  assert.equal(wfUp.result.borrowed, 'g_409');
  assert.equal(wfUp.result.win, 1);
  assert.equal(wfUp.result.trial.wins, 4000);
  assert.ok(wfUp.result.trial.meanWinSteps < wfUp.result.currentTrial.meanWinSteps - 5);

  // An open picker may send its current six without a previous search.
  const fromPreset = await wf(SLOW_TEAM, SLOW_TEAM, [], { ...BASE_SNAP, mons: pool });
  assert(!fromPreset.error, fromPreset.error);
  assert.equal(fromPreset.result.win, 1);
  assert.equal(fromPreset.result.currentTrial.wins, 4000);
  assert.equal(fromPreset.result.trial.wins, 4000);
  assert(fromPreset.result.trial.meanWinSteps < fromPreset.result.currentTrial.meanWinSteps);
  const matching = fromPreset.result.team.map(u=>pool.find(m=>m.u===u));
  assert.deepEqual({...fromPreset.result.trial},{...C.raidReplay91(145,matching,sh).trial},'receipt matches actual six');
  const capture = await worker.send({t:'friends472',kind:'boss',base:'data/',bid:145,capture:true,
    snap:{...BASE_SNAP,mons:pool},rule:C.BOSSRULE.legend,current:SLOW_TEAM.map(m=>m.u),
    team:FAST_TEAM.map(m=>m.u),offers:[]});
  assert.equal(capture.result.retained,true);
  assert.deepEqual(capture.result.team,SLOW_TEAM.map(m=>m.u));
  assert.equal(capture.result.trial.meanWinSteps,capture.result.currentTrial.meanWinSteps);
  const lockedSlow = await worker.send({t:'friends472',kind:'boss',base:'data/',bid:145,
    snap:{...BASE_SNAP,mons:pool},rule:C.BOSSRULE.legend,current:FAST_TEAM.map(m=>m.u),
    team:FAST_TEAM.map(m=>m.u),offers:[{...gSlow,group:'pinned'}],
    priorityFriends:{mode:'prefer',groups:['pinned']}});
  assert.equal(lockedSlow.result.win,1);
  assert(!lockedSlow.result.priorityFriend633);
  assert.deepEqual(lockedSlow.result.team,FAST_TEAM.map(m=>m.u));
  // Both 4000/4000: slower guest retained
  const wfKeepSlow = await wf(FAST_TEAM, FAST_TEAM, [gSlow], { ...BASE_SNAP, mons: FAST_TEAM });
  assert.equal(wfKeepSlow.result.retained, true);
  assert.equal(wfKeepSlow.result.borrowed, null);
  assert.deepEqual(wfKeepSlow.result.team, FAST_TEAM.map(m => m.u));

  // Current is exact 3999/4000; guest upgrades to 4000/4000 (+0.025% < 2%):
  // worker MUST retain current due to 2% protection (3999/4000 is not full win)!
  const wfKeep3999 = await wf(TEAM_3999, TEAM_3999, [gFast], { ...BASE_SNAP, mons: TEAM_3999 });
  assert.equal(wfKeep3999.result.retained, true, 'worker friends472 keeps 3999/4000 when 4000/4000 gain is < 2%');
  assert.equal(wfKeep3999.result.borrowed, null);
  assert.equal(wfKeep3999.result.currentTrial.wins, 3999);
  assert.equal(wfKeep3999.result.trial.wins, 3999, 'retained trial must restore old.trial');
  console.log('PASS 5/6 worker.js compare91 & friends472 end-to-end (4000/4000, 3999/4000, 2% guard)');

  // =========================================================================
  // 6. Independent Counterexamples Audit (reproducible on ddce349)
  // =========================================================================
  assert.equal(C.bossPace514(r3999), '');
  assert.match(C.bossPace514(rFast91), /4×约 .*秒/);
  assert.equal(C.bossPace514({...r3999,win:1}), '');
  const findings = [];

  // CE-1: Identical 6 Pokemon in reversed slot order on Zapdos (145) normal.
  // With 6v1 canonical ally ordering (VX562), both streams are strictly identical
  // (0-step delta), and neither bossUpgrade514 nor compare91 can ever false-upgrade!
  const FAST_REV = FAST_TEAM.slice().reverse();
  const s1Fwd = C.bossWin(145, FAST_TEAM, sh, 2000, { trialSeed: 7353323 });
  const s2Fwd = C.bossWin(145, FAST_TEAM, sh, 2000, { trialSeed: 9713291 });
  const s1Rev = C.bossWin(145, FAST_REV, sh, 2000, { trialSeed: 7353323 });
  const s2Rev = C.bossWin(145, FAST_REV, sh, 2000, { trialSeed: 9713291 });
  const rFwd91 = C.raidReplay91(145, FAST_TEAM, sh);
  const rRev91 = C.raidReplay91(145, FAST_REV, sh);
  assert.equal(rFwd91.trial.wins, 4000);
  assert.equal(rRev91.trial.wins, 4000);
  assert.equal(s1Rev.trial.meanWinSteps, s1Fwd.trial.meanWinSteps, 'stream 1 is strictly order-invariant');
  assert.equal(s2Rev.trial.meanWinSteps, s2Fwd.trial.meanWinSteps, 'stream 2 is strictly order-invariant');
  const ce1Direct = C.bossUpgrade514(rRev91, rFwd91);
  const ce1Worker = (await cmp91(FAST_TEAM, FAST_REV)).result.upgrade;
  if (ce1Direct || ce1Worker) {
    findings.push(
      `[CE-1] bossUpgrade514/compare91 false-upgrade on identical reordered squad with disagreeing streams: ` +
      `s1 ${s1Fwd.trial.meanWinSteps.toFixed(4)}->${s1Rev.trial.meanWinSteps.toFixed(4)}, ` +
      `s2 ${s2Fwd.trial.meanWinSteps.toFixed(4)}->${s2Rev.trial.meanWinSteps.toFixed(4)}, ` +
      `avg ${rFwd91.trial.meanWinSteps.toFixed(4)}->${rRev91.trial.meanWinSteps.toFixed(4)} ` +
      `(diff ${(rFwd91.trial.meanWinSteps - rRev91.trial.meanWinSteps).toFixed(4)} steps), ` +
      `bossUpgrade514=${ce1Direct}, compare91.upgrade=${ce1Worker}`
    );
  }

  // CE-2: Exact +2.00% (+80/4000) IEEE-754 subtraction cliff in C.bossUpgrade514:
  // 3280/4000 - 3200/4000 = 0.82 - 0.80 = 0.019999999999999907 < 0.02 -> false,
  // while 3360/4000 - 3280/4000 = 0.84 - 0.82 = 0.020000000000000018 >= 0.02 -> true.
  const ce2Low = C.bossUpgrade514(replay(20, 3280, [0.82, 0.82]), replay(20, 3200, [0.80, 0.80]));
  const ce2High = C.bossUpgrade514(replay(20, 3360, [0.84, 0.84]), replay(20, 3280, [0.82, 0.82]));
  if (ce2Low !== true || ce2Low !== ce2High) {
    findings.push(
      `[CE-2] bossUpgrade514 IEEE-754 exact +2.00% (+80/4000) cliff: ` +
      `0.82-0.80=${(0.82 - 0.80)} -> ${ce2Low}, 0.84-0.82=${(0.84 - 0.82)} -> ${ce2High}`
    );
  }

  // CE-3: C.raidTempo on an LZT[id].mc boss (70181) freezes `perfect = false` when initialResult is 1999/2000.
  // Once candidate A upgrades best to 2000/2000 (meanWinSteps=40, turns=10.00), candidate B (2000/2000,
  // SLOWER meanWinSteps=50, turns=9.95) still runs the stale `!perfect` turns branch and replaces A!
  {
    const mcPool = [...SLOW_TEAM, mon(409, 'candA', 100, 5), mon(142, 'candB', 100, 5)];
    const init1999 = {
      win: 1999 / 2000,
      dealt: 0.999,
      samples: 2000,
      trial: { n: 2000, wins: 1999, meanTurns: 10.5, turns: 10.5, meanWinSteps: 60 }
    };
    C.bossWin = (id, t, _sh, n) => {
      const N = Math.min(2000, n);
      if (t[5].u === 'candA') {
        // Only slot 5 hits 100% win so candA (#1) and candB (#2) both enter .slice(0,3).
        return { win: 1, dealt: 1, samples: N, trial: { n: N, wins: N, meanTurns: 10.00, turns: 10.00, meanWinSteps: 40 } };
      }
      if (t[5].u === 'candB') {
        // Lower turns (9.95 < 10.00 - 0.02) but SLOWER meanWinSteps=50 at n=2000;
        // 10.01 at n=96 ensures candA is verified before candB.
        const turns = N === 96 ? 10.01 : 9.95;
        return { win: 1, dealt: 1, samples: N, trial: { n: N, wins: N, meanTurns: turns, turns, meanWinSteps: 50 } };
      }
      return { win: 0.9, dealt: 0.95, samples: N, trial: { n: N, wins: Math.floor(N * 0.9), meanTurns: 12, turns: 12, meanWinSteps: 70 } };
    };
    const mcRes = C.raidTempo(70181, mcPool, sh, C.BOSSRULE.plain, SLOW_TEAM, init1999);
    C.bossWin = realBossWin;
    if (mcRes.team.some(m => m.u === 'candB')) {
      findings.push(
        `[CE-3] raidTempo stale perfect=false on mc boss 70181: after upgrading 1999/2000 -> 2000/2000 ` +
        `(candA steps=40, turns=10.00), slower 2000/2000 candB (steps=50, turns=9.95) overwrote candA`
      );
    }
  }

  // CE-4: (a) C.raidTempo `perfect` checks `win===1` without `trial.wins===ENG_MAX_N` (spends screening work on spoofed 1999/2000);
  //       (b) chrome/game.js shows 4x clear time at `q >= .9995` (including 3999/4000 = 0.99975), inconsistent with app.js `p.win >= 1`.
  {
    let spoofCalls = 0;
    C.bossWin = () => {
      spoofCalls++;
      return sim(96, 10, 96);
    };
    C.raidTempo(145, pool, sh, C.BOSSRULE.plain, SLOW_TEAM, {
      win: 1,
      dealt: 1,
      trial: { n: 2000, wins: 1999, meanWinSteps: 80 }
    });
    C.bossWin = realBossWin;
    const gameSrc = readChrome('game.js');
    const gameUses9995 = /sec514=!ug&&q>=\.9995&&PCC\.bossTime514/.test(gameSrc);
    if (spoofCalls > 0 || gameUses9995) {
      findings.push(
        `[CE-4] non-full consistency gaps: raidTempo(spoofed win=1,wins=1999) ran ${spoofCalls} screening calls; ` +
        `game.js gates sec514 on q>=.9995 (includes 3999/4000)=${gameUses9995}`
      );
    }
  }

  console.log(`PASS 6/6 independent counterexample audit completed (${findings.length} finding(s))`);
  for (const f of findings) console.log('FINDING', f);
  {
    assert.equal(findings.length, 0, `Strict counterexample gate failed:\n${findings.join('\n')}`);
  }
  console.log('boss518 OK');
})().catch(err => {
  console.error(err);
  process.exitCode = 1;
});
