'use strict';
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const { performance } = require('node:perf_hooks');

const root = path.resolve(__dirname, '..');
const dir = path.join(root, 'chrome');

function loadCtx(withSpecies = true) {
  const ctx = {
    console, Math, Date, Number, String, Boolean, Array, Object, Map, Set,
    Float64Array, Int32Array, Uint32Array, JSON, Error, TypeError, RegExp,
    isNaN, isFinite, parseInt, parseFloat, performance,
    setTimeout, clearTimeout,
  };
  ctx.window = ctx;
  ctx.self = ctx;
  ctx.globalThis = ctx;
  vm.createContext(ctx);
  for (const f of ['combat-core569.js', 'core.js', 'calc.js', 'giant.js']) {
    vm.runInContext(fs.readFileSync(path.join(dir, f), 'utf8'), ctx, { filename: f });
  }
  if (withSpecies) {
    const species = JSON.parse(fs.readFileSync(path.join(dir, 'data/species.json'), 'utf8'));
    ctx.PCC.setData({ species });
    ctx.__ids = Object.keys(species.sp).map(Number);
  }
  return ctx;
}

const basePassengers = () => [1, 4, 7, 10, 13].map((id, i) => ({
  u: String(i + 1), i: id, w: 'box', l: 50, r: 0, s: false, fav: false, b: [],
}));

const makeSnap = (extraMons, opts = {}) => ({
  seed: { id: 103, since: 123 },
  dexShiny: opts.dexShiny ?? [],
  story: { unlocked: opts.unlocked ?? 101, badges: ['Maître Kalos'] },
  team: opts.team ?? ['1', '2', '3', '4', '5'],
  mons: [...basePassengers(), ...extraMons],
  under: opts.under ?? { slots: [] },
  candy: opts.candy ?? {},
  zoneTeam218: opts.zoneTeam218 ?? [],
  link: opts.link,
  towerInput: opts.towerInput,
  linkSide: opts.linkSide,
});

// 1. Yunye scenario: no rank-5 mons on the 23-species list; picks Rank-3 White Kyurem (64602) over weaker list mons.
{
  const ctx = loadCtx(true);
  const fullShiny = ctx.__ids;
  const s = makeSnap([
    { u: '10', i: 64602, w: 'box', l: 100, r: 3, s: true, fav: false, b: [] },   // 3阶异色焰白酋雷姆
    { u: '11', i: 72571, w: 'box', l: 100, r: 2, s: true, fav: false, b: [] },   // 2阶异色超级火焰鸡
    { u: '12', i: 373,   w: 'box', l: 100, r: 3, s: true, fav: false, b: [] },   // 3阶异色暴飞龙
    { u: '13', i: 643,   w: 'box', l: 80,  r: 4, s: true, fav: false, b: [] },   // 80级4阶莱希拉姆
    { u: '14', i: 150,   w: 'box', l: 100, r: 5, s: true, fav: true,  b: [] },   // 不在23只列表内的满培养超梦
  ], { dexShiny: fullShiny });
  const pick = ctx.PCGIANT.carry503(s);
  assert.ok(pick, 'must pick rank-3 White Kyurem');
  assert.equal(pick.carry, 64602);
  assert.equal(pick.leadUid, '10');
  assert.equal(pick.index, 1);
  assert.equal(pick.full, false);
  assert.deepEqual(Array.from(pick.team, m => m.u), ['10', '1', '2', '3', '4', '5']);

  // Also works when White Kyurem is non-shiny 3阶 (no shiny on list at all).
  const sNonShiny = makeSnap([
    { u: '20', i: 64602, w: 'box', l: 100, r: 3, s: false, fav: false, b: [] },
    { u: '21', i: 373,   w: 'box', l: 100, r: 2, s: false, fav: false, b: [] },
  ], { dexShiny: [] });
  const p2 = ctx.PCGIANT.carry503(sNonShiny);
  assert.ok(p2, 'must allow non-shiny candidate from carryResults');
  assert.equal(p2.carry, 64602);
  assert.equal(p2.leadUid, '20');
  assert.equal(p2.full, false);

  // bestCarry585 agrees with carry503 for planner display
  const best = ctx.PCGIANT.bestCarry585(s, false);
  assert.equal(best.carry, 64602);
  assert.equal(best.full, false);
  console.log('PASS 1/7 Yunye non-rank-5 & non-shiny lead selection');
}

// 2. Full-trained backward compatibility & busy fallback (identical to lead503.ui.cjs).
{
  const ctx = loadCtx(true);
  const s = makeSnap([
    { u: '6', i: 64602, w: 'under', l: 100, r: 5, s: true, fav: false, b: [] },
    { u: '7', i: 72571, w: 'box',   l: 100, r: 5, s: true, fav: false, b: [] },
    { u: '8', i: 643,   w: 'box',   l: 100, r: 5, s: true, fav: false, b: [] },
  ], { under: { slots: [{ mons: ['6'] }] } });
  const pick = ctx.PCGIANT.carry503(s);
  assert.ok(pick);
  assert.equal(pick.carry, 72571);
  assert.equal(pick.leadUid, '7');
  assert.equal(pick.index, 2);
  assert.equal(pick.full, true);
  console.log('PASS 2/7 Full-trained priority & busy fallback');
}

// 3. Real combat ordering across level, rank, shiny, taste, and hated stat.
{
  const ctx = loadCtx(true);
  const fullShiny = ctx.__ids;
  // Lv.100 R3 White Kyurem > Lv.80 R5 White Kyurem (level gap)
  const pLv = ctx.PCGIANT.carry503(makeSnap([
    { u: '10', i: 64602, w: 'box', l: 100, r: 3, s: true, b: [] },
    { u: '11', i: 64602, w: 'box', l: 80,  r: 5, s: true, b: [] },
  ], { dexShiny: fullShiny }));
  assert.equal(pLv.leadUid, '10');

  // Lv.100 R3 shiny max-taste White Kyurem > Lv.100 R5 shiny unfed Salamence (#23)
  const pTaste = ctx.PCGIANT.carry503(makeSnap([
    { u: '10', i: 64602, w: 'box', l: 100, r: 3, s: true, taste: { up: { spa: 25, spe: 25 } }, b: [] },
    { u: '11', i: 373,   w: 'box', l: 100, r: 5, s: true, b: [] },
  ], { dexShiny: fullShiny }));
  assert.equal(pTaste.leadUid, '10');

  // Lv.100 R5 shiny unfed Salamence > Lv.100 R3 non-shiny unfed White Kyurem (when full shiny dex +20%)
  const pShiny = ctx.PCGIANT.carry503(makeSnap([
    { u: '10', i: 64602, w: 'box', l: 100, r: 3, s: false, b: [] },
    { u: '11', i: 373,   w: 'box', l: 100, r: 5, s: true,  b: [] },
  ], { dexShiny: fullShiny }));
  assert.equal(pShiny.leadUid, '11');

  // Hated SpA on White Kyurem loses to neutral White Kyurem of same level/rank
  const pHate = ctx.PCGIANT.carry503(makeSnap([
    { u: '10', i: 64602, w: 'box', l: 100, r: 3, s: true, taste: { h: 'spa' }, b: [] },
    { u: '11', i: 64602, w: 'box', l: 100, r: 3, s: true, taste: { h: 'atk' }, b: [] },
  ], { dexShiny: fullShiny }));
  assert.equal(pHate.leadUid, '11');

  // Exact tie prefers current slot 0, then fav, then shiny (when shiny bonus is 0%)
  const pTie0 = ctx.PCGIANT.carry503(makeSnap([
    { u: '10', i: 64602, w: 'box', l: 100, r: 3, s: true, fav: true,  b: [] },
    { u: '11', i: 64602, w: 'box', l: 100, r: 3, s: true, fav: false, b: [] },
  ], { team: ['11', '1', '2', '3', '4', '5'], dexShiny: [] }));
  assert.equal(pTie0.leadUid, '11');

  const pTieShiny = ctx.PCGIANT.carry503(makeSnap([
    { u: '10', i: 64602, w: 'box', l: 100, r: 3, s: false, fav: true,  b: [] },
    { u: '11', i: 64602, w: 'box', l: 100, r: 3, s: true,  fav: false, b: [] },
  ], { dexShiny: [] }));
  assert.equal(pTieShiny.leadUid, '11');
  console.log('PASS 3/7 Real combat ranking & tie-breakers');
}

// 4. All safety guards: list membership, busy/dup-uid, borrowed, protected, link region, Mega rule, unlocked<83.
{
  const ctx = loadCtx(true);
  // Only non-list species -> null
  assert.equal(ctx.PCGIANT.carry503(makeSnap([
    { u: '10', i: 150, w: 'box', l: 100, r: 5, s: true, b: [] },
  ])), null);
  // Unlocked < 83 -> null
  assert.equal(ctx.PCGIANT.carry503(makeSnap([
    { u: '10', i: 64602, w: 'box', l: 100, r: 5, s: true, b: [] },
  ], { unlocked: 82 })), null);
  // Duplicate UID where one copy is away -> excluded
  assert.equal(ctx.PCGIANT.carry503(makeSnap([
    { u: '10', i: 64602, w: 'box',   l: 100, r: 5, s: true, b: [] },
    { u: '10', i: 64602, w: 'under', l: 100, r: 5, s: true, b: [] },
  ])), null);
  // Protected / borrowed / f: prefix -> excluded
  assert.equal(ctx.PCGIANT.carry503(makeSnap([
    { u: '10',  i: 64602, w: 'box', l: 100, r: 5, s: true, protected: true, b: [] },
    { u: '11',  i: 643,   w: 'box', l: 100, r: 5, s: true, borrowed: true,  b: [] },
    { u: 'f:1', i: 484,   w: 'box', l: 100, r: 5, s: true, b: [] },
  ])), null);
  // Mega conflict with a Mega passenger falls through to next legal non-Mega lead
  const megaSnap = makeSnap([
    { u: '10', i: 72571, w: 'box', l: 100, r: 5, s: true, b: [] }, // Mega Blaziken (conflicts with Mega passenger)
    { u: '11', i: 643,   w: 'box', l: 100, r: 4, s: true, b: [] }, // Reshiram (legal!)
  ]);
  megaSnap.mons[0].i = 70062; // passenger 1 is Mega Charizard Y
  const pMega = ctx.PCGIANT.carry503(megaSnap);
  assert.ok(pMega);
  assert.equal(pMega.leadUid, '11');
  assert.equal(pMega.carry, 643);
  // Link region isolation
  const linkSnap = makeSnap([
    { u: '10', i: 64602, w: 'box', l: 100, r: 5, s: true, reg: 'unova', b: [] },
    { u: '11', i: 146,   w: 'box', l: 100, r: 3, s: true, reg: 'kanto', b: [] },
  ], { link: { to: 'unova', side: 'from' } });
  linkSnap.mons.slice(0, 5).forEach(m => { m.reg = 'kanto'; });
  const pLink = ctx.PCGIANT.carry503(linkSnap);
  assert.ok(pLink);
  assert.equal(pLink.leadUid, '11');
  console.log('PASS 4/7 Safety guards (list-only, busy, dup-uid, Mega, link)');
}

// 5. Cold startup safety without D.species loaded.
{
  const ctx = loadCtx(false);
  const pick = ctx.PCGIANT.carry503(makeSnap([
    { u: '10', i: 64602, w: 'box', l: 100, r: 3, s: true, b: [] },
  ]));
  assert.ok(pick);
  assert.equal(pick.carry, 64602);
  console.log('PASS 5/7 Cold startup without D.species');
}

// 6. Streaming PCGIANT.fingerprint is 100% bit-exact vs original stable() serializer.
{
  const ctx = loadCtx(true);
  const origFp = (snapshot, count) => {
    const stable = v => Array.isArray(v) ? '[' + v.map(stable).join(',') + ']'
      : v && typeof v === 'object' ? '{' + Object.keys(v).sort().map(k => JSON.stringify(k) + ':' + stable(v[k])).join(',') + '}'
      : JSON.stringify(v === undefined ? null : v);
    let value = 2166136261;
    const fields = snapshot.mons.slice(0, count).map(mon => [mon.u, mon.i, mon.s, mon.l, mon.r, mon.x, mon.taste, mon.b, mon.fav ? 1 : 0]);
    for (const character of stable([snapshot.team, fields])) value = Math.imul(value ^ character.charCodeAt(0), 16777619);
    return value >>> 0;
  };
  const tricky = {
    team: ['1', 'a"b\\c', '🔥'],
    mons: [
      { u: '1', i: 64602, s: true, l: 100, r: 3, x: 12345, taste: { up: { spe: 25, spa: 25 }, h: 'atk' }, b: ['ice-burn'], fav: true },
      { u: '2', i: 72571, s: false, l: 85, r: 0, x: undefined, taste: null, b: [], fav: false },
      { u: '🔥', i: 643, s: 1, l: 100, r: 5, x: NaN, taste: { z: 1, a: [null, true, false, 'x\ny'] }, b: undefined, fav: 0 },
    ],
  };
  for (const c of [0, 1, 2, 3, 10, undefined]) {
    assert.equal(ctx.PCGIANT.fingerprint(tricky, c), origFp(tricky, c), 'bit-exact mismatch for count=' + c);
  }
  console.log('PASS 6/7 PCGIANT.fingerprint 100% BIT-EXACT');
}

// 7. Performance benchmark (alternating old baseline vs new on 480-mon box).
{
  const oldCode = require('node:child_process').execFileSync('git', ['show', 'a9f4851319a78bdcdf5953a0b2c059d0c0f0799e:chrome/giant.js'], { cwd: root, encoding: 'utf8' });
  const makeEnv = (giantSrc) => {
    const ctx = {
      console, Math, Date, Number, String, Boolean, Array, Object, Map, Set,
      Float64Array, Int32Array, Uint32Array, JSON, Error, TypeError, RegExp,
      isNaN, isFinite, parseInt, parseFloat, performance, setTimeout, clearTimeout,
    };
    ctx.window = ctx; ctx.self = ctx; ctx.globalThis = ctx;
    vm.createContext(ctx);
    for (const f of ['combat-core569.js', 'core.js', 'calc.js']) {
      vm.runInContext(fs.readFileSync(path.join(dir, f), 'utf8'), ctx, { filename: f });
    }
    vm.runInContext(giantSrc, ctx, { filename: 'giant.js' });
    const species = JSON.parse(fs.readFileSync(path.join(dir, 'data/species.json'), 'utf8'));
    ctx.PCC.setData({ species });
    ctx.__ids = Object.keys(species.sp).map(Number);
    return ctx;
  };
  const oldCtx = makeEnv(oldCode);
  const newCtx = makeEnv(fs.readFileSync(path.join(dir, 'giant.js'), 'utf8'));
  const ids = newCtx.__ids;
  const carryIds = newCtx.PCGIANT.carryResults.map(r => r[0]);
  const mons = [];
  for (let i = 0; i < 480; i++) {
    const id = i < 12 ? carryIds[i] : ids[i % ids.length];
    mons.push({
      u: String(i + 1), i: id, w: 'box',
      l: i < 12 ? 100 : 50 + (i % 50), r: i < 12 ? 5 : (i % 6),
      s: i < 12 ? true : (i % 4 === 0), x: i * 1000, fav: i % 10 === 0,
      taste: i >= 12 && i % 3 === 0 ? { up: { atk: 15, spe: 10 } } : null, b: [],
    });
  }
  const snap = {
    seed: { id: 103, since: 123 }, dexShiny: ids,
    story: { unlocked: 101, badges: ['Maître Kalos'] },
    team: ['20', '21', '22', '23', '24'], mons,
    under: { slots: [{ mons: ['1'] }] }, candy: { run: { mons: ['2'] } },
  };
  // Sanity: same pick & exact same fingerprint on baseline case
  assert.equal(newCtx.PCGIANT.carry503(snap).carry, oldCtx.PCGIANT.carry503(snap).carry);
  assert.equal(newCtx.PCGIANT.fingerprint(snap, 480), oldCtx.PCGIANT.fingerprint(snap, 480));
  // Warmup
  for (let i = 0; i < 100; i++) {
    oldCtx.PCGIANT.carry503(snap); newCtx.PCGIANT.carry503(snap);
    oldCtx.PCGIANT.fingerprint(snap, 480); newCtx.PCGIANT.fingerprint(snap, 480);
  }
  const rounds = 5, N = 1000, M = 200;
  let oldCarry = 0, newCarry = 0, oldFp = 0, newFp = 0;
  for (let r = 0; r < rounds; r++) {
    const first = r % 2 === 0;
    const runOldC = () => { const t = performance.now(); for (let i = 0; i < N; i++) oldCtx.PCGIANT.carry503(snap); oldCarry += performance.now() - t; };
    const runNewC = () => { const t = performance.now(); for (let i = 0; i < N; i++) newCtx.PCGIANT.carry503(snap); newCarry += performance.now() - t; };
    const runOldF = () => { const t = performance.now(); for (let i = 0; i < M; i++) oldCtx.PCGIANT.fingerprint(snap, 480); oldFp += performance.now() - t; };
    const runNewF = () => { const t = performance.now(); for (let i = 0; i < M; i++) newCtx.PCGIANT.fingerprint(snap, 480); newFp += performance.now() - t; };
    if (first) { runOldC(); runNewC(); runOldF(); runNewF(); }
    else { runNewC(); runOldC(); runNewF(); runOldF(); }
  }
  const cRatio = newCarry / oldCarry, fRatio = newFp / oldFp;
  const totalRatio = (newCarry + newFp) / (oldCarry + oldFp);
  console.log(`PERF carry503: ${oldCarry.toFixed(2)} -> ${newCarry.toFixed(2)} ms (${(cRatio * 100).toFixed(1)}%)`);
  console.log(`PERF fingerprint: ${oldFp.toFixed(2)} -> ${newFp.toFixed(2)} ms (${(fRatio * 100).toFixed(1)}%)`);
  console.log(`PERF combined: ${(oldCarry + oldFp).toFixed(2)} -> ${(newCarry + newFp).toFixed(2)} ms (${(totalRatio * 100).toFixed(1)}%)`);
  assert.ok(cRatio <= 0.80, `carry503 ratio ${(cRatio * 100).toFixed(1)}% > 80%`);
  assert.ok(fRatio <= 0.80, `fingerprint ratio ${(fRatio * 100).toFixed(1)}% > 80%`);
  console.log('PASS 7/7 Performance >=20% reduction verified');
}
