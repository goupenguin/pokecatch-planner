'use strict';
const assert = require('node:assert/strict');
const { performance } = require('node:perf_hooks');

global.self = global;
for (const f of ['core', 'calc', 'compute']) require('../chrome/' + f + '.js');
const data = Object.fromEntries(
  ['species', 'boss', 'ug', 'rewards', 'xp', 'live', 'taste', 'evo', 'bloc', 'moves'].map(k => [
    k,
    require('../chrome/data/' + k + '.json'),
  ])
);
PCJ.setData(data);

const sh = { ugLimit: 721, weather: {}, bonus: m => (m?.s ? 0.12 : 0) };

// 1. Exact uint32 accuracy threshold parity for every move in moves.json + Struggle + extremes
{
  const accs = new Set([0, 30, 50, 55, 60, 70, 75, 80, 85, 90, 95, 100, 100 - 20 * (50 - 40) / 110]);
  for (const mv of data.moves.mv) if (Number.isFinite(mv[4])) accs.add(mv[4]);
  for (const acc of accs) {
    let lim;
    if (acc >= 100) lim = 4294967295;
    else if (acc <= 0) lim = acc < 0 ? -1 : 0;
    else {
      lim = Math.floor(acc * 42949672.96);
      if (lim > 4294967295) lim = 4294967295;
      while (lim < 4294967295 && ((lim + 1) * 2.3283064365386963e-10) * 100 <= acc) lim++;
      while (lim >= 0 && (lim * 2.3283064365386963e-10) * 100 > acc) lim--;
    }
    const probes = [0, 1, lim - 1, lim, lim + 1, 4294967294, 4294967295].filter(v => v >= 0 && v <= 4294967295);
    for (const u of probes) {
      const legacyMiss = (u / 4294967296) * 100 > acc;
      const fastMiss = acc >= 100 ? false : u > lim;
      assert.equal(fastMiss, legacyMiss, `accU32 mismatch at acc=${acc}, u=${u}, lim=${lim}`);
    }
  }
}

// 2. Exact smaller-N sub-checkpoint cache hit (N=2000 -> N=800/400/160/64)
//    Must match fresh cold runs bit-for-bit across win, dealt, wins, meanWinSteps, meanTurns.
{
  const team = [
    { u: 's1', i: 384, w: 'box', l: 100, r: 5, s: 1, b: [] },
    { u: 's2', i: 382, w: 'box', l: 96, r: 4, s: 0, b: [] },
    { u: 's3', i: 150, w: 'box', l: 92, r: 5, s: 1, b: [] },
    { u: 's4', i: 250, w: 'box', l: 88, r: 3, s: 0, b: [] },
    { u: 's5', i: 483, w: 'box', l: 100, r: 4, s: 0, b: [] },
    { u: 's6', i: 94, w: 'box', l: 90, r: 2, s: 0, b: [] },
  ];
  const subNs = [64, 160, 400, 800];
  const cold = {};
  for (const n of subNs) {
    PCJ.setData(data);
    cold[n] = PCC.bossWin(250, team, sh, n);
  }
  PCJ.setData(data);
  const full = PCC.bossWin(250, team, sh, 2000);
  assert.equal(full.samples, 2000);
  const t0 = performance.now();
  for (const n of subNs) {
    const hit = PCC.bossWin(250, team, sh, n);
    assert.equal(hit.samples, n);
    assert.equal(hit.win, cold[n].win, `sub-ckpt win mismatch for N=${n}`);
    assert.equal(hit.dealt, cold[n].dealt, `sub-ckpt dealt mismatch for N=${n}`);
    assert.deepEqual(hit.trial, cold[n].trial, `sub-ckpt trial mismatch for N=${n}`);
  }
  const dt = performance.now() - t0;
  assert.ok(dt < 50, `sub-checkpoint hits should be near-instant, got ${dt.toFixed(1)}ms`);
}

// 3. Slot-order invariance & exact per-slot remapping of damage (Mega Raid) and trial.moves (Chapter Mega)
{
  const team = [
    { u: 'r1', i: 384, w: 'box', l: 100, r: 5, s: 1, b: [] },
    { u: 'r2', i: 373, w: 'box', l: 95, r: 4, s: 0, b: [] },
    { u: 'r3', i: 149, w: 'box', l: 90, r: 3, s: 1, b: [] },
    { u: 'r4', i: 376, w: 'box', l: 85, r: 2, s: 0, b: [] },
    { u: 'r5', i: 248, w: 'box', l: 98, r: 5, s: 0, b: [] },
    { u: 'r6', i: 445, w: 'box', l: 92, r: 4, s: 1, b: [] },
  ];
  const permIdx = [3, 0, 5, 1, 4, 2];
  const shuffled = permIdx.map(i => team[i]);

  // Mega raid with damage tracking (seed 7353323) — must NOT bypass damage via sub-checkpoint
  PCJ.setData(data);
  const orig = PCC.bossWin(73841, team, sh, 400, { trialSeed: 7353323 });
  const shuf = PCC.bossWin(73841, shuffled, sh, 400, { trialSeed: 7353323 });
  assert.equal(shuf.win, orig.win);
  assert.equal(shuf.dealt, orig.dealt);
  assert.ok(Array.isArray(orig.damage) && orig.damage.length === 6);
  assert.ok(orig.damage.some(v => v > 0), 'mega raid damage must be populated');
  for (let i = 0; i < 6; i++) {
    assert.equal(shuf.damage[i], orig.damage[permIdx[i]], `damage remap slot ${i}`);
  }

  // Verify N=2000 followed by N=400 with damage seed still returns valid damage array
  PCJ.setData(data);
  const fullDmg = PCC.bossWin(73841, team, sh, 2000, { trialSeed: 7353323 });
  const subDmg = PCC.bossWin(73841, team, sh, 400, { trialSeed: 7353323 });
  assert.ok(Array.isArray(fullDmg.damage) && fullDmg.damage.length === 6);
  assert.ok(Array.isArray(subDmg.damage) && subDmg.damage.length === 6);
  assert.deepEqual(subDmg.damage, orig.damage, 'damage query must not return empty sub-checkpoint');
}

// 4. Cache isolation across elite tier, weather, night, and setTiers()
{
  const team = [
    { u: 'c1', i: 384, w: 'box', l: 100, r: 5, s: 1, b: [] },
    { u: 'c2', i: 373, w: 'box', l: 100, r: 5, s: 1, b: [] },
    { u: 'c3', i: 149, w: 'box', l: 100, r: 5, s: 1, b: [] },
    { u: 'c4', i: 248, w: 'box', l: 100, r: 5, s: 1, b: [] },
    { u: 'c5', i: 445, w: 'box', l: 100, r: 5, s: 1, b: [] },
    { u: 'c6', i: 376, w: 'box', l: 100, r: 5, s: 1, b: [] },
  ];
  PCJ.setData(data);
  PCC.setTiers({ dexCaught: [150], elite: { 150: { t: 0 } } });
  const t0Res = PCC.bossWin(150, team, sh, 160);
  PCC.setTiers({ dexCaught: [150], elite: { 150: { t: 3 } } });
  const t3Res = PCC.bossWin(150, team, sh, 160);
  assert.notEqual(t0Res.trial.hp, t3Res.trial.hp, 'elite tier change must invalidate boss caches');

  // Weather & night isolation
  const wDry = PCC.bossWin(250, team, { ...sh, weather: { 250: 'sun' } }, 160);
  const wRain = PCC.bossWin(250, team, { ...sh, weather: { 250: 'rain' } }, 160);
  const nDay = PCC.bossWin(250, team, sh, 160, { night: false });
  const nNight = PCC.bossWin(250, team, sh, 160, { night: true });
  assert.ok(Number.isFinite(wDry.dealt) && Number.isFinite(wRain.dealt));
  assert.ok(Number.isFinite(nDay.dealt) && Number.isFinite(nNight.dealt));
}

// 5. Edge species, multi-hit, status moves, Tri Attack, Ditto, Struggle/Nothing, tie speeds, pruning
{
  PCJ.setData(data);
  const edgeTeam = [
    { u: 'e1', i: 132, w: 'box', l: 100, r: 5, s: 1, b: [] }, // Ditto (Transform)
    { u: 'e2', i: 91, w: 'box', l: 100, r: 5, s: 0, b: [] }, // Cloyster (multi-hit 2-5)
    { u: 'e3', i: 233, w: 'box', l: 100, r: 5, s: 0, b: [] }, // Porygon2 (Tri Attack stCode=7)
    { u: 'e4', i: 491, w: 'box', l: 100, r: 5, s: 0, b: [] }, // Darkrai (Dark Void sleep)
    { u: 'e5', i: 129, w: 'box', l: 1, r: 0, s: 0, b: [] }, // Magikarp Lv.1 (Nothing/Struggle)
    { u: 'e6', i: 214, w: 'box', l: 90, r: 3, s: 0, b: ['megahorn', 'close-combat'] }, // Banned moves
  ];
  // Run across Ho-Oh (non-fixed burstPool), Elite Mewtwo, Arceus, and daily raid (#6 Charizard)
  for (const bid of [250, 150, 493, 6]) {
    const r = PCC.bossWin(bid, edgeTeam, sh, 160);
    assert.ok(Number.isFinite(r.win) && r.win >= 0 && r.win <= 1, `valid win for bid=${bid}`);
    assert.ok(Number.isFinite(r.dealt) && r.dealt >= 0 && r.dealt <= 1, `valid dealt for bid=${bid}`);
    assert.equal(r.samples, 160);
  }
  // Tie-speed team (distinct === false -> bossBuildQueue571 path)
  const tieTeam = [
    { u: 't1', i: 384, w: 'box', l: 100, r: 5, s: 0, b: [] },
    { u: 't2', i: 384, w: 'box', l: 100, r: 5, s: 0, b: [] },
    { u: 't3', i: 382, w: 'box', l: 100, r: 5, s: 0, b: [] },
    { u: 't4', i: 383, w: 'box', l: 100, r: 5, s: 0, b: [] },
    { u: 't5', i: 483, w: 'box', l: 100, r: 5, s: 0, b: [] },
    { u: 't6', i: 484, w: 'box', l: 100, r: 5, s: 0, b: [] },
  ];
  // Note: teamLegal disallows duplicate species on elite, allow on plain or test with different same-speed mons (382 & 383 have identical base speed 90)
  const sameSpeTeam = [
    { u: 'ts1', i: 382, w: 'box', l: 100, r: 5, s: 0, b: [] }, // Kyogre spe 90
    { u: 'ts2', i: 383, w: 'box', l: 100, r: 5, s: 0, b: [] }, // Groudon spe 90
    { u: 'ts3', i: 250, w: 'box', l: 100, r: 5, s: 0, b: [] }, // Ho-Oh spe 90
    { u: 'ts4', i: 483, w: 'box', l: 100, r: 5, s: 0, b: [] }, // Dialga spe 90
    { u: 'ts5', i: 487, w: 'box', l: 100, r: 5, s: 0, b: [] }, // Giratina spe 90
    { u: 'ts6', i: 643, w: 'box', l: 100, r: 5, s: 0, b: [] }, // Reshiram spe 90
  ];
  const rTie = PCC.bossWin(250, sameSpeTeam, sh, 160);
  assert.equal(rTie.samples, 160);
  assert.ok(rTie.win >= 0 && rTie.dealt > 0);

  // Early pruning (floorWin) must prune impossible floor without caching partial estimate as real win
  const pruned = PCC.bossWin(493, edgeTeam, sh, 400, null, 0.99, 3.5);
  assert.equal(pruned.cut, true);
  const fullAfterPrune = PCC.bossWin(493, edgeTeam, sh, 400);
  assert.ok(!fullAfterPrune.cut && fullAfterPrune.samples === 400);
}

// 6. Prefix reuse on raid440 (64 -> 160 -> 320 -> 2000) matches clean 2000 run bit-for-bit
{
  const team = [
    { u: 'p1', i: 384, w: 'box', l: 100, r: 5, s: 1, b: [] },
    { u: 'p2', i: 373, w: 'box', l: 100, r: 5, s: 1, b: [] },
    { u: 'p3', i: 149, w: 'box', l: 100, r: 5, s: 0, b: [] },
    { u: 'p4', i: 248, w: 'box', l: 100, r: 5, s: 0, b: [] },
    { u: 'p5', i: 445, w: 'box', l: 100, r: 5, s: 0, b: [] },
    { u: 'p6', i: 376, w: 'box', l: 100, r: 5, s: 0, b: [] },
  ];
  PCJ.setData(data);
  const cold2000 = PCC.bossWin(73841, team, sh, 2000);

  PCJ.setData(data);
  PCC.bossWin(73841, team, sh, 64);
  PCC.bossWin(73841, team, sh, 160);
  PCC.bossWin(73841, team, sh, 320);
  const stepped2000 = PCC.bossWin(73841, team, sh, 2000);

  assert.equal(stepped2000.win, cold2000.win);
  assert.equal(stepped2000.dealt, cold2000.dealt);
  assert.deepEqual(stepped2000.trial, cold2000.trial);
}

console.log('boss-perf571 OK (6/6)');
