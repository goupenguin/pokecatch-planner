/**
 * Poke'Catch Planner v4.0.0 — Global Performance, Combat-Tick Isolation & Auto Slot Machine Benchmark Suite
 * Verifies Sections 8.1, 8.2, 11.1:
 *   1. Cold-start static precompute lookup & fine-grained cache latency.
 *   2. Combat-tick overhead: 30 volatile battle ticks (`money`, `battles`, `wildN`, intra-level `xp`)
 *      trigger ZERO redundant solver recomputations (`0` misses after warm-up!).
 *   3. Auto Slot Machine cross-`bet × lines` deterministic lookahead EV gain over naive flat betting
 *      AND Quick-Stop (`ds?.()`) runtime reduction (~20–30% of naive spin runtime!).
 *   4. Battle Tower P0 sanity, 4-week theme determinism, and realistic lowest XP-candy plans.
 */
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { performance } = require('node:perf_hooks');

const ACTIONS = require('../src/bridge/actions.js');
const CACHE = require('../src/core/result-cache.js');
const SLOT_PLANNER = require('../src/core/casino-slot-planner.js');
const FORECAST = require('../src/core/solvers/forecast.js');
const SIM_WORKER = require('../src/workers/sim-worker.js');

test('Perf 1: Cold-start precompute lookup & 30 volatile battle ticks produce ZERO redundant solver recomputes', async () => {
  const t0 = performance.now();
  const data = await SIM_WORKER.ensureStaticData();
  const coldLoadMs = performance.now() - t0;
  assert.ok(data.bloc && data.species && data.precomputedCandy, 'Static & precomputed tables must load cleanly');
  assert.ok(coldLoadMs < 1500, `Cold static data load too slow: ${coldLoadMs.toFixed(1)}ms`);

  const baseSnap = {
    today: '2026-12-23',
    seed: { since: 1001, id: 2002 },
    money: 520000,
    battles: 1200,
    wildN: 4500,
    items: { 'exp-candy-xl': 60, 'rare-candy': 15 },
    story: { unlocked: 101, badges: ['Maître', 'Maître Johto', 'Maître Hoenn', 'Maître Sinnoh', 'Maître Unys', 'Maître Kalos'] },
    doneRegions: ['kanto', 'johto', 'hoenn', 'sinnoh', 'unova', 'kalos'],
    team: ['u1', 'u2'],
    mons: [
      { u: 'u1', i: 445, l: 100, x: 0, r: 5, s: 1, w: 'team', inParty: true, taste: { h: 'spa', up: { atk: 25 } } },
      { u: 'u2', i: 376, l: 88, x: 1200, r: 4, s: 0, w: 'team', inParty: true },
      { u: 'u3', i: 462, l: 95, x: 500, r: 4, s: 1, w: 'box' },
      { u: 'u4', i: 382, l: 92, x: 400, r: 3, s: 0, w: 'box' }
    ],
    borrowedMons: [
      { u: 'f:f1:10', i: 130, l: 100, r: 5, s: 1, borrowed: true, unlocked: true, friendUid: 'f1', friendName: 'Kai', friendshipLevel: 4, statMult: 1.15, lootBonus: 0.15 }
    ]
  };

  // Warm initial cache
  const r0 = await SIM_WORKER.handleRequest(ACTIONS.createRequest(ACTIONS.ACTIONS.COMPUTE_CANDY_LIGHT, { snap: baseSnap, type: 'water' }));
  assert.equal(r0.ok, true);
  assert.equal(r0.cached, false);

  // Simulate 30 rapid combat ticks mutating volatile fields (`money`, `battles`, `wildN`, `readAt`, intra-level `x`)
  let cachedHits = 0;
  const tickStart = performance.now();
  for (let tick = 1; tick <= 30; tick++) {
    const volatileSnap = {
      ...baseSnap,
      readAt: Date.now() + tick * 2000,
      money: baseSnap.money + tick * 1850,
      battles: baseSnap.battles + tick,
      wildN: baseSnap.wildN + tick,
      mons: baseSnap.mons.map(m => (m.u === 'u2' ? { ...m, x: m.x + tick * 4500 } : m))
    };
    const resp = await SIM_WORKER.handleRequest(ACTIONS.createRequest(ACTIONS.ACTIONS.COMPUTE_CANDY_LIGHT, { snap: volatileSnap, type: 'water' }));
    assert.equal(resp.ok, true);
    if (resp.cached) cachedHits++;
  }
  const totalTickMs = performance.now() - tickStart;
  assert.equal(cachedHits, 30, 'All 30 volatile combat ticks MUST hit cache with 0 solver recomputations!');
  assert.ok(totalTickMs < 60, `30 cached combat ticks must take < 60ms total (took ${totalTickMs.toFixed(2)}ms)`);
});

test('Perf 2: Auto Slot Machine cross-bet×lines lookahead beats naive EV & Quick-Stop cuts runtime to 20–30%', () => {
  // Evaluate across 20 deterministic trainer seeds to prove robust EV uplift & ~20-30% quick-stop runtime
  let totalOptYield = 0;
  let totalNaiveYield = 0;
  let sampleRatio = 0;

  for (let s = 1; s <= 20; s++) {
    const snap = {
      seed: { since: 202600 + s, id: 9000 + s * 17 },
      money: 8_000_000,
      casino: { sq: { '1x3': s, '5x3': s * 2, '10x3': 0, '50x3': s, '100x3': 0, '250x3': 0 } }
    };
    const plan = SLOT_PLANNER.planOptimalCrossBucketSpins(snap, {
      budgetPct: 100,
      lineChoices: [3],
      horizon: 35,
      maxSpins: 50
    });
    assert.ok(plan.totalSpins > 0, 'Planner must pick valid spins within budget');
    totalOptYield += plan.coinsPer1kMoney;
    totalNaiveYield += plan.naiveBaseline.coinsPer1kMoney;
    sampleRatio = plan.timing.runtimeRatio;
  }

  assert.ok(totalOptYield > totalNaiveYield * 1.15, `Cross-bucket lookahead yield (${totalOptYield.toFixed(2)}) must beat naive flat betting (${totalNaiveYield.toFixed(2)}) by >15%!`);
  assert.ok(sampleRatio >= 0.15 && sampleRatio <= 0.30, `Quick-Stop runtime ratio (${sampleRatio}) must cut spin wall-clock runtime to ~20–30%!`);
});

test('Perf 3: Battle Tower P0 sanity, realistic lowest-candy plan & 4-week forecast determinism', async () => {
  const weeksA = FORECAST.forecastBattleTower4Weeks(Date.parse('2026-12-23T12:00:00Z'));
  const weeksB = FORECAST.forecastBattleTower4Weeks(Date.parse('2026-12-23T18:00:00Z'));
  assert.equal(weeksA.length, 4);
  assert.deepEqual(weeksA, weeksB, '4-week Battle Tower forecast must be 100% deterministic for the same week');
  assert.equal(weeksA[0].weekKey, '2026-12-21');
  assert.equal(weeksA[1].weekKey, '2026-12-28');

  const snap = {
    today: '2026-12-23',
    seed: { since: 77, id: 88 },
    items: { 'exp-candy-xl': 100, 'exp-candy-big': 20, 'rare-candy': 25 },
    story: { unlocked: 101, badges: ['Maître', 'Maître Johto', 'Maître Hoenn', 'Maître Sinnoh'] },
    doneRegions: ['kanto', 'johto', 'hoenn', 'sinnoh'],
    mons: [
      { u: 't1', i: 445, l: 55, r: 4, s: 1, w: 'box' },
      { u: 't2', i: 376, l: 54, r: 4, s: 0, w: 'box' },
      { u: 't3', i: 373, l: 53, r: 3, s: 0, w: 'box' },
      { u: 't4', i: 248, l: 52, r: 3, s: 0, w: 'box' },
      { u: 't5', i: 130, l: 52, r: 3, s: 0, w: 'box' },
      { u: 't6', i: 462, l: 51, r: 3, s: 0, w: 'box' }
    ]
  };

  const resp = await SIM_WORKER.handleRequest(
    ACTIONS.createRequest(ACTIONS.ACTIONS.COMPUTE_TOWER_CANDY, { snap, samples: 2, maxCandidates: 6, maxComboSize: 3 })
  );
  assert.equal(resp.ok, true);
  const res = resp.result;
  assert.ok(res.baseline.medianFloor >= 0 && res.baseline.medianFloor <= 200);
  assert.equal(res.targetFloor % 10, 0, 'Target floor must be an exact 10-floor reward tier');
  assert.ok(Number.isFinite(res.plan.totalXlEquivalent) && res.plan.totalXlEquivalent >= 0 && res.plan.totalXlEquivalent < 10000);
});
