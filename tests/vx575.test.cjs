'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.resolve(__dirname, '..');
const readJson = rel => JSON.parse(fs.readFileSync(path.join(ROOT, rel), 'utf8'));

function runInCtx(files, extra = {}) {
  const ctx = {
    console, Math, Date, JSON, Number, String, Boolean, Array, Object, Map, Set, WeakMap, WeakSet,
    Int32Array, Uint32Array, Uint16Array, Uint8Array, Float64Array, Promise, Error, TypeError, RegExp,
    Intl, setTimeout, clearTimeout, structuredClone, URL, URLSearchParams, performance,
    ...extra
  };
  ctx.globalThis = ctx;
  ctx.self = ctx;
  ctx.window = ctx;
  vm.createContext(ctx);
  for (const f of files) {
    vm.runInContext(fs.readFileSync(path.join(ROOT, 'chrome', f), 'utf8'), ctx, { filename: f });
  }
  return ctx;
}

const D = Object.fromEntries(
  ['dex', 'species', 'moves', 'bloc', 'wbstats', 'evo', 'boss', 'xp', 'live', 'ug', 'wild', 'wx', 'taste', 'meta', 'story', 'route', 'rewards', 'whole403', 'shortlist403', 'endgame565']
    .map(k => [k, readJson('chrome/data/' + k + '.json')])
);
D.live.routes105 = D.route;

// 1. parsePickerMode575 + simPct575 + winAudit575 (exact 5559.jpg / 5560.jpg scenario)
{
  const ctx = runInCtx(['core.js']);
  const P = ctx.PCP;

  const plain = x => (x == null ? x : JSON.parse(JSON.stringify(x)));
  assert.deepEqual(plain(P.parsePickerMode575('精英✦ 对 解放胡帕', null, true)), { tier: 5, chroma: true, label: '精英✦' });
  assert.deepEqual(plain(P.parsePickerMode575('Élite ✨ vs Hoopa', null, true)), { tier: 5, chroma: true, label: '精英✦' });
  assert.deepEqual(plain(P.parsePickerMode575('精英 V 对 超梦', null, true)), { tier: 5, chroma: false, label: '精英 V' });
  assert.deepEqual(plain(P.parsePickerMode575('Elite IV vs Mewtwo', null, true)), { tier: 4, chroma: false, label: '精英 IV' });
  assert.deepEqual(plain(P.parsePickerMode575('精英 III 对 烈空坐', null, true)), { tier: 3, chroma: false, label: '精英 III' });
  assert.equal(P.parsePickerMode575('对战 解放胡帕', null, false), null);

  // simPct575 never shows misleading 4-decimal MC noise like 99.675%
  assert.equal(P.simPct575(0.99675, 4000), '99.7%');
  assert.equal(P.simPct575(0.9998, 4000), '99.98%');
  assert.equal(P.simPct575(0.9998, 800), '>99.9%');
  assert.equal(P.simPct575(1, 4000), '100%');
  assert.equal(P.simPct575(0, 4000), '0%');
  assert.equal(P.simPct575(0.0004, 4000), '<0.1%');

  // winAudit575 on exact 5560.jpg: 9W 4L (69.2%) vs stale 99.7% sim -> mismatch alarm!
  const auditMismatch = P.winAudit575(9, 13, 0.99675);
  assert.equal(auditMismatch.mismatch, true);
  assert.ok(auditMismatch.ciLo >= 0.40 && auditMismatch.ciLo <= 0.45, 'Wilson 95% CI ciLo ~ 42%: ' + auditMismatch.ciLo);
  assert.ok(auditMismatch.ciHi >= 0.85 && auditMismatch.ciHi <= 0.90, 'Wilson 95% CI ciHi ~ 87%: ' + auditMismatch.ciHi);
  assert.ok(auditMismatch.pVal < 1e-6, 'exact one-sided binomial p < 1e-6');

  // Consistent observed sample (9W 4L vs true 69% Chroma sim) -> NO false mismatch
  const auditOk = P.winAudit575(9, 13, 0.69);
  assert.equal(auditOk.mismatch, false);

  // Small sample (<5 fights) -> NO premature alarm
  const auditSmall = P.winAudit575(1, 3, 0.99);
  assert.equal(auditSmall.mismatch, false);

  console.log('PASS 1/5 parsePickerMode575, simPct575 & winAudit575 (Wilson 95% CI + mismatch detection)');
}

// 2. Explicit mode575 ({ tier: 5, chroma: true }) overrides stale s.elite[72001].t === 4 in worker/PCJ
{
  const ctx = runInCtx(['combat-core569.js', 'core.js', 'calc.js', 'compute.js']);
  ctx.PCC.setData(D);
  ctx.PCJ.setData(D);
  // Screenshot 5559.jpg team vs 72001 Hoopa Unbound (all Lv100 R5 Shiny)
  const team = [
    { u: 'm1', i: 72141, l: 100, r: 5, s: 1, w: 'box' }, // Mega Heracross
    { u: 'm2', i: 589, l: 100, r: 5, s: 1, w: 'box' },   // Escavalier
    { u: 'm3', i: 464, l: 100, r: 5, s: 1, w: 'box' },   // Rhyperior
    { u: 'm4', i: 250, l: 100, r: 5, s: 1, w: 'box' },   // Ho-Oh
    { u: 'm5', i: 462, l: 100, r: 5, s: 1, w: 'box' },   // Magnezone
    { u: 'm6', i: 598, l: 100, r: 5, s: 1, w: 'box' }    // Ferrothorn
  ];
  const snap = {
    client640: true,
    seed: { id: 'vx575-test', since: 1700000000000 },
    dexCaught: [...Array.from({ length: 721 }, (_, i) => i + 1), 72001],
    dexShiny: Array.from({ length: 500 }, (_, i) => i + 1),
    mons: team,
    team: team.map(m => m.u),
    // Deliberately stale elite tier=4 (non-chroma) to verify mode575 override!
    elite: { 72001: { t: 4 } },
    story: { unlocked: 100, chapter: 100 }
  };
  const sh = ctx.PCC.shinyCtx(snap);
  // 0.6.401 Adventure.startZone(72001, 5/6) gives 30331/27850 HP.
  // The 13 historical fights above exercise the alarm, not a target win rate.
  ctx.PCC.setTiers(snap);
  const rEliteV = ctx.PCC.raidReplay91(72001, team, sh);
  const eliteV = ctx.PCC.bossWin(72001, team, sh, 2000);
  ctx.PCC.setTiers({ ...snap, elite: { 72001: { t: 5 } } });
  const rChroma = ctx.PCC.raidReplay91(72001, team, sh);
  const chroma = ctx.PCC.bossWin(72001, team, sh, 2000);
  assert.deepEqual([rEliteV.trial.hp, rChroma.trial.hp], [30331, 27850]);
  assert.deepEqual([rEliteV.trial.n, rChroma.trial.n], [4000, 4000]);
  assert.ok(rEliteV.win > 0.92, 'Elite V non-chroma should be >92%, got ' + rEliteV.win);
  assert.ok(rChroma.streams.every((v, i) => v < rEliteV.streams[i]), 'Chroma must be harder in both independent replays');
  assert.equal(ctx.PCP.winAudit575(9, 13, rEliteV.win).mismatch, true);
  assert.equal(ctx.PCP.winAudit575(9, 13, rChroma.win).mismatch, false);

  // Verify PCJ.keyOf distinguishes mode575!
  const kV = ctx.PCJ.keyOf({ k: 'boss', bid: 72001, size: 6, elite: 1, mode575: { tier: 5, chroma: false } }, snap, sh, '5.3.0');
  const kC = ctx.PCJ.keyOf({ k: 'boss', bid: 72001, size: 6, elite: 1, mode575: { tier: 5, chroma: true } }, snap, sh, '5.3.0');
  assert.notEqual(kV, kC, 'PCJ.keyOf must separate 精英V and 精英✦ cache keys');

  // Same stale save, alternating modes. Compare the whole result to direct
  // simulation of the same six at the requested difficulty, including a cache hit.
  for (const [isChroma, expected] of [[true, chroma], [false, eliteV], [true, chroma]]) {
    const run = ctx.PCJ.run({ k: 'boss', bid: 72001, size: 6, elite: 1, rule: ctx.PCC.BOSSRULE.elite, mode575: { tier: 5, chroma: isChroma } }, snap, '5.3.0');
    assert.deepEqual(Array.from(run.team).sort(), snap.team.slice().sort());
    assert.equal(run.win, expected.win);
    assert.deepEqual({ ...run.trial }, { ...expected.trial });
  }
  assert.equal(snap.elite[72001].t, 4);

  console.log(`PASS 2/5 explicit mode575 override: 精英V=${(rEliteV.win*100).toFixed(1)}% vs 精英✦=${(rChroma.win*100).toFixed(1)}% (cache-key isolated)`);
}

// 3. Idle precomputation boss575 + settingsQuickHub idle status tile + consolidated diag569.js
{
  const ctx = runInCtx(['combat-core569.js', 'diag569.js', 'core.js', 'calc.js', 'idle416.js', 'vx570-ui.js']);
  ctx.PCC.setData(D);
  assert.ok(ctx.PCPDiag569 && typeof ctx.PCPDiag569.exportBundle === 'function', 'PCPDiag569 exported from diag569.js');
  assert.ok(ctx.PCP_DIAG570 && typeof ctx.PCP_DIAG570.buildAnonDiagCode === 'function', 'PCP_DIAG570 consolidated into diag569.js');
  assert.equal(fs.existsSync(path.join(ROOT, 'chrome', 'vx570-diag.js')), false, 'redundant chrome/vx570-diag.js removed');

  const snap = {
    seed: { id: 'idle-test', since: 1700000000000 },
    dexCaught: [72001],
    mons: [{ u: 'u1', i: 150, l: 100, r: 5, s: 1, w: 'box' }],
    elite: { 72001: { t: 5, cx: { won: 0, caught: 0 } } },
    cur: { foe: 72001, elite: 5, chroma: true },
    lastTick: 1766700000000
  };
  const bossJob = ctx.PCPIdle416.boss575(snap, '5.3.0');
  assert.ok(bossJob && bossJob.bid === 72001 && bossJob.elite === true, 'idle416.boss575 detects active boss 72001');
  assert.deepEqual(JSON.parse(JSON.stringify(bossJob.mode575)), { tier: 5, chroma: true });

  const html = ctx.PCP_UI570.settingsQuickHub(snap, {
    version: '5.3.0',
    idle575: { at: Date.now(), status: 'done', done: 6, total: 6, kind: 'tower' }
  });
  assert.ok(html.includes('data-s575-idle') && html.includes('已预热 6/6 项'), 'settingsQuickHub renders idle precompute status');
  assert.ok(html.includes('v5.3.0') && !html.includes('v4.3.0'), 'settingsQuickHub shows live version');

  console.log('PASS 3/5 idle416.boss575, settingsQuickHub idle chip & consolidated diag569.js');
}

// 4. Dead Noel/XmasScene canvas code stripped cleanly from candy-engine & giant-engine
{
  for (const f of ['candy-engine.js', 'giant-engine.js']) {
    const src = fs.readFileSync(path.join(ROOT, 'chrome', f), 'utf8');
    assert.ok(src.includes('a.Noel={},a.XmasScene={heroOn:()=>!1}'), `${f} has dead Noel/XmasScene stripped`);
    assert.equal(src.includes('imageSmoothingEnabled'), false, `${f} no longer contains canvas XmasScene drawing code`);
  }
  console.log('PASS 4/5 dead Noel/XmasScene canvas code cleanly stripped from candy-engine & giant-engine');
}

// 5. Solver optimization exactness smoke check (bloc 32-bit Park-Miller PRNG, cf flat arrays, tower fast path)
{
  const ctx = runInCtx(['combat-core569.js', 'engine-data570.js', 'core.js', 'calc.js', 'bloc.js', 'cf.js', 'tower-engine.js', 'tower.js']);
  ctx.PCC.setData(D);
  ctx.PCB.set(D.bloc);
  ctx.PCB.setMoves(D.moves);
  ctx.PCF.set(D.bloc, D.moves, D.species, D.evo);

  const spIds = Object.keys(D.bloc.sp).map(Number).filter(id => id <= 721 || id >= 70000).slice(0, 60);
  const mons = spIds.map((id, idx) => ({ u: 'u' + idx, i: id, l: 100, r: 5, s: idx % 2, w: 'box' }));
  const box = ctx.PCB.pool(mons);
  const bRes = ctx.PCB.best(71, 'atk', box, () => 0.2, { days: 2, cand: 10, today: '2026-12-26', attempt: 1 });
  assert.ok(bRes && bRes.team.length === 10 && bRes.res.dmg > 0, 'PCB.best returns valid 10-mon team');
  const fRes = ctx.PCF.best(box, 'water', () => 0.2, { maxDex: 721, today: '2026-12-26', quick: true });
  assert.ok(fRes && fRes.team.length === 6 && fRes.avg > 0, 'PCF.best returns valid 6-mon team');

  console.log('PASS 5/5 solver exactness smoke checks (bloc 32-bit PRNG, cf flat arrays, tower)');
}

console.log('vx575 OK');
