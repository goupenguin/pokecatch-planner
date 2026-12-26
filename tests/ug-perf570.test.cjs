'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

global.self = global;
for (const f of ['core', 'calc', 'compute']) require('../chrome/' + f + '.js');
const data = Object.fromEntries(
  ['species', 'ug', 'rewards', 'xp', 'live', 'taste', 'evo', 'bloc', 'moves'].map(k => [
    k,
    require('../chrome/data/' + k + '.json'),
  ])
);
PCJ.setData(data);

const sh = { ugLimit: 721, bonus: m => (m?.s ? 0.12 : 0) };
const biomes = Object.keys(data.ug.biomes);

// 1. Prefix metaOut cache hit: running N=64 then N=24 with metaOut & samples
//    must hit cache (0 new simulations) and match a cold N=24 run bit-for-bit.
{
  const team = [
    { u: 'p1', i: 149, w: 'box', l: 88, r: 4, s: 1, b: [] },
    { u: 'p2', i: 130, w: 'box', l: 75, r: 3, s: 0, b: [] },
    { u: 'p3', i: 384, w: 'box', l: 100, r: 5, s: 1, b: [] },
  ];
  const coldS = [], coldM = {};
  const coldF = PCC.ugDepth('flooded', team, sh, 75, 24, 5, coldS, coldM);

  // Force fresh cache via setData, then run N=64 first, then query N=24 with metaOut
  PCJ.setData(data);
  const bigS = [], bigM = {};
  PCC.ugDepth('flooded', team, sh, 75, 64, 5, bigS, bigM);
  PCC.resetUgStats();
  const hitS = [], hitM = {};
  const hitF = PCC.ugDepth('flooded', team, sh, 75, 24, 5, hitS, hitM);

  assert.equal(PCC.ugStats.simulations, 0, 'prefix metaOut query must hit cache with 0 simulations');
  assert.equal(PCC.ugStats.hits, 1, 'prefix metaOut query must register a cache hit');
  assert.equal(hitF, coldF, 'prefix metaOut floor must be bit-for-bit equal');
  assert.deepEqual(hitS, coldS, 'prefix metaOut samples must be bit-for-bit equal');
  assert.equal(hitM.seconds, coldM.seconds, 'prefix metaOut seconds must be bit-for-bit equal');
  assert.equal(hitM.steps, coldM.steps, 'prefix metaOut steps must be bit-for-bit equal');
  assert.equal(hitM.koFloor, coldM.koFloor, 'prefix metaOut koFloor must be bit-for-bit equal');
  assert.equal(hitM.n, 24);
}

// 2. Slot-order invariance in statistical engUgDepth (fightStat3 + canonical ally sort)
{
  const a = { u: 'o1', i: 606, w: 'box', l: 93, r: 5, s: 0, b: [] };
  const b = { u: 'o2', i: 487, w: 'box', l: 87, r: 4, s: 0, b: [] };
  const c = { u: 'o3', i: 144, w: 'box', l: 89, r: 5, s: 0, b: [] };
  const s1 = [], m1 = {}, s2 = [], m2 = {};
  const d1 = PCC.ugDepth('dark', [a, b, c], sh, 1, 24, 5, s1, m1);
  PCC.resetUgStats();
  const d2 = PCC.ugDepth('dark', [c, a, b], sh, 1, 24, 5, s2, m2);
  assert.equal(PCC.ugStats.simulations, 0, 'permuted team must hit engUgMemo');
  assert.equal(d1, d2);
  assert.deepEqual(s1, s2);
  assert.equal(m1.seconds, m2.seconds);
}

// 3. Edge-case species: Ditto (#132), multi-hit users (#91 Cloyster, #214 Heracross,
//    #464 Rhyperior), low-level / Struggle / Nothing (#129 Magikarp Lv.1, #201 Unown Lv.10,
//    #90025 Cosplay Pikachu Lv.2), banned moves, and Lv.70..99 vs Lv.100 mix.
{
  const edgeTeams = [
    [
      { u: 'e1', i: 132, w: 'box', l: 100, r: 5, s: 1, b: [] },
      { u: 'e2', i: 91, w: 'box', l: 95, r: 4, s: 0, b: [] },
      { u: 'e3', i: 214, w: 'box', l: 82, r: 3, s: 0, b: ['pin-missile'] },
    ],
    [
      { u: 'e4', i: 129, w: 'box', l: 1, r: 0, s: 0, b: [] },
      { u: 'e5', i: 201, w: 'box', l: 10, r: 0, s: 0, b: [] },
      { u: 'e6', i: 464, w: 'box', l: 70, r: 2, s: 0, b: [] },
    ],
  ];
  for (let i = 0; i < edgeTeams.length; i++) {
    const b = biomes[i % biomes.length];
    const s = [], m = {};
    const d = PCC.ugDepth(b, edgeTeams[i], sh, 1, 12, 7, s, m);
    assert.ok(Number.isFinite(d) && d >= 0, 'edge team depth finite');
    assert.equal(s.length, 12);
    assert.ok(m.seconds > 0 && m.steps > 0);
  }
}

// 4. Fixed local252 path + growing XP path still execute cleanly and deterministically
{
  const team = [
    { u: 'g1', i: 6, w: 'box', l: 65, r: 2, s: 0, x: 100, b: [] },
    { u: 'g2', i: 9, w: 'box', l: 72, r: 3, s: 1, x: 50, b: [] },
    { u: 'g3', i: 3, w: 'box', l: 80, r: 4, s: 0, x: 0, b: [] },
  ];
  const fixedRes = PCC.ugFixed252('volcanic', team, sh, 1, { id: 498, since: 651 }, 1, true);
  assert.ok(fixedRes && Number.isFinite(fixedRes.floor) && fixedRes.seconds > 0 && Array.isArray(fixedRes.trace));

  const growSh = { ...sh, ugXp123: { mult: 1, cap: 100 } };
  const gMeta = {};
  const gFloor = PCC.ugDepth('volcanic', team, growSh, 1, 8, 5, [], gMeta);
  assert.ok(Number.isFinite(gFloor) && gMeta.growth === true && gMeta.seconds > 0);
}

// 5. Cross-biome & cross-start cache consistency (foePool570 + allies176 reuse)
{
  const team = [
    { u: 'x1', i: 606, w: 'box', l: 93, r: 5, s: 0, b: [] },
    { u: 'x2', i: 487, w: 'box', l: 87, r: 4, s: 0, b: [] },
    { u: 'x3', i: 144, w: 'box', l: 89, r: 5, s: 0, b: [] },
  ];
  const coldByBiome = {};
  for (const b of biomes) {
    PCJ.setData(data);
    coldByBiome[b] = PCC.ugDepth(b, team, sh, 1, 16, 5, []);
  }
  PCJ.setData(data);
  for (const start of [150, 100, 75, 50, 25, 1]) {
    for (const b of biomes) {
      const got = PCC.ugDepth(b, team, sh, start, 16, 5, []);
      if (start === 1) {
        assert.equal(got, coldByBiome[b], `warm cross-biome/start ${b} must equal cold exactly`);
      }
    }
  }
}

console.log('ug-perf570.test.cjs OK (5/5)');
