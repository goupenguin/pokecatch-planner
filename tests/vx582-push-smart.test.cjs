'use strict';
// VX582: Unified Smart Adaptive Coin Pusher unit, accuracy, safety & >=20% perf regression tests.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const cp = require('node:child_process');

const ROOT = path.resolve(__dirname, '..');
function loadPCP(coreSrc, pushSrc) {
  const ctx = vm.createContext({
    console, Math, Date, Number, Object, Array, Map, Set, WeakMap, WeakSet, RegExp, JSON, Error, TypeError,
    Float64Array, Uint8ClampedArray,
    performance: { now: () => 1000 },
    PCP: {},
  });
  ctx.window = ctx; ctx.globalThis = ctx; ctx.self = ctx;
  vm.runInContext(coreSrc, ctx, { filename: 'core.js' });
  vm.runInContext(pushSrc, ctx, { filename: 'push425.js' });
  return ctx.PCP;
}

const coreCur = fs.readFileSync(path.join(ROOT, 'chrome', 'core.js'), 'utf8');
const pushCur = fs.readFileSync(path.join(ROOT, 'chrome', 'push425.js'), 'utf8');
const PCP = loadPCP(coreCur, pushCur);

// 1. pushTable426: emits compact 5-int dens582 without leaking raw coin coordinates
{
  const tb = {
    t: 12.5,
    c: [
      ...Array.from({ length: 120 }, (_, i) => [500 + (i % 40) * 10, 600 + (i % 10) * 20, 0, i < 15 ? 2 : 0]),
      ...Array.from({ length: 100 }, (_, i) => [1200 + (i % 40) * 10, 1200, 0, 0]),
      ...Array.from({ length: 140 }, (_, i) => [1900 + (i % 40) * 10, 1400, 0, 0]),
      [1120, 1750, 'it:kings-rock', 0],
    ],
    a: [[1360, 75, 0]]
  };
  const out = PCP.pushTable426(tb);
  assert.equal(out.hasMega, false);
  assert.equal(out.board474.items.length, 1, 'only prize items cross snapshot');
  assert.deepEqual(Array.from(out.board474.dens582), [120, 101, 140, 15, 361], '5-int deck density & backHighZ summary');
  // Empty board omits dens582 for backward compatibility
  const empty = PCP.pushTable426({ t: 5, c: [], a: [] });
  assert.equal(empty.board474.dens582, undefined);
}

// 2. pushAim474 VX582 accuracy upgrades in 'value' mode (mid582 rescue, dens582 bias, congestion flag, EV weighting)
{
  // 2a. Middle red-mouth rescue on left side (x=112, y=175 -> push from right side >= 134 to shove left into [24,104))
  const midL = PCP.pushAim474({ board474: { t: 10, items: [[112, 175, 'it:kings-rock', 0]] } }, null, 200, 400, 'value');
  assert.equal(midL.mid582, true, 'left mid-mouth danger triggers mid582');
  assert.equal(midL.urgent582, true);
  assert.ok(midL.target >= 134 && midL.target <= 160, `left mid rescue aims right of item (got ${midL.target})`);

  // 2b. Middle red-mouth rescue on right side (x=160, y=175 -> push from left side <= 138 to shove right into [168,248))
  const midR = PCP.pushAim474({ board474: { t: 10, items: [[160, 175, 'it:kings-rock', 0]] } }, null, 200, 400, 'value');
  assert.equal(midR.mid582, true, 'right mid-mouth danger triggers mid582');
  assert.ok(midR.target >= 112 && midR.target <= 138, `right mid rescue aims left of item (got ${midR.target})`);

  // 2c. Legacy mode='items' stays 100% untouched (no mid582 mutation)
  const legacy = PCP.pushAim474({ board474: { t: 10, items: [[112, 175, 'it:kings-rock', 0]] } }, null, 200, 400, 'items');
  assert.equal(legacy.mid582, undefined);

  // 2d. Density bias on center coin-return & congestion detection
  const junkLeftDense = PCP.pushAim474({
    board474: { t: 12, items: [[50, 180, 'it:berry-oran', 0]], dens582: [140, 90, 95, 14, 325] }
  }, null, 200, 400, 'value');
  assert.equal(junkLeftDense.unifiedCenter570, true);
  assert.equal(junkLeftDense.target, 131, 'denser left side pulls center coin aim slightly left');
  assert.equal(junkLeftDense.congested582, true, 'backHighZ>=12 flags congestion');

  const junkRightDense = PCP.pushAim474({
    board474: { t: 12, items: [[50, 180, 'it:berry-oran', 0]], dens582: [90, 90, 140, 4, 320] }
  }, null, 200, 400, 'value');
  assert.equal(junkRightDense.target, 141, 'denser right side pulls center coin aim slightly right');
  assert.equal(junkRightDense.congested582, false);
}

// 3. pushSmartPlan582 unified adaptive speed state machine
{
  // 3a. Empty/low-value board, plenty of coins, far from Alakazite & sky -> x10 fast clear
  const p10 = PCP.pushSmartPlan582({
    mode: 'value', leftDrops: 120, remainToMega: 800, remainToSky: 25,
    target: { highVal582: false, mustKeep570: false, congested582: false, urgent582: false }
  });
  assert.equal(p10.qty, 10);
  assert.equal(p10.leadPx, 92);
  assert.equal(p10.waitLand, false);

  // 3b. Congested board automatically downshifts from x10 to x5 so pusher can clear stack
  const pJam = PCP.pushSmartPlan582({
    mode: 'value', leftDrops: 120, remainToMega: 800, remainToSky: 25,
    target: { highVal582: false, mustKeep570: false, congested582: true, urgent582: false }
  });
  assert.equal(pJam.qty, 5);
  assert.equal(pJam.leadPx, 63);
  assert.match(pJam.tag, /防叠降档/);

  // 3c. Top-value item (125k₽ evo item) safely in green lane -> x5 aimed lead burst (3.5-5x)
  const p5 = PCP.pushSmartPlan582({
    mode: 'value', leftDrops: 120, remainToMega: 800, remainToSky: 25,
    target: { highVal582: true, coinEq570: 115.5, mustKeep570: false, urgent582: false }
  });
  assert.equal(p5.qty, 5);
  assert.equal(p5.leadPx, 63);

  // 3d. Top-value item urgent (edge491/mid582) OR must-keep orange/mega gem -> x1 concurrent precision
  const p1Urg = PCP.pushSmartPlan582({
    mode: 'value', leftDrops: 120, remainToMega: 800, remainToSky: 25,
    target: { highVal582: true, coinEq570: 115.5, mustKeep570: false, urgent582: true, edge491: true }
  });
  assert.equal(p1Urg.qty, 1);
  assert.equal(p1Urg.waitLand, false);
  // Mid-tier evo stone (25k₽ ~23 coins) urgent -> x5 aimed burst (not stuck in slow x1)
  const p5Stone = PCP.pushSmartPlan582({
    mode: 'value', leftDrops: 120, remainToMega: 800, remainToSky: 25,
    target: { highVal582: true, coinEq570: 23.1, mustKeep570: false, urgent582: true, edge491: true }
  });
  assert.equal(p5Stone.qty, 5);
  const p1Must = PCP.pushSmartPlan582({
    mode: 'value', leftDrops: 120, remainToMega: 800, remainToSky: 25,
    target: { highVal582: true, coinEq570: 180, mustKeep570: true, urgent582: false }
  });
  assert.equal(p1Must.qty, 1);

  // 3e. Alakazite Mega guard: <=65 drops forces x1; <=20 drops forces serial waitLand=true!
  const pMega60 = PCP.pushSmartPlan582({ mode: 'value', leftDrops: 500, remainToMega: 60, remainToSky: 30, target: null });
  assert.equal(pMega60.qty, 1);
  assert.equal(pMega60.waitLand, false);
  const pMega15 = PCP.pushSmartPlan582({ mode: 'value', leftDrops: 500, remainToMega: 15, remainToSky: 30, target: null });
  assert.equal(pMega15.qty, 1);
  assert.equal(pMega15.waitLand, true);

  // 3f. Low balance tail (<10 drops) forces x1; <=3 forces waitLand
  assert.equal(PCP.pushSmartPlan582({ mode: 'value', leftDrops: 6, remainToMega: 500 }).qty, 1);
  assert.equal(PCP.pushSmartPlan582({ mode: 'value', leftDrops: 3, remainToMega: 500 }).waitLand, true);

  // 3g. Non-value legacy modes keep x1 serial behavior
  for (const m of ['items', 'center', 'pulse', 'direct']) {
    const pm = PCP.pushSmartPlan582({ mode: m, leftDrops: 500, remainToMega: 500 });
    assert.equal(pm.qty, 1);
    assert.equal(pm.waitLand, true);
  }
}

// 4. aimClock427.leadDelay582 symmetry & lead accuracy test
{
  let frame = null, t = 0, phase = 0;
  const ctx = vm.createContext({
    console, Math, Uint8ClampedArray, Float64Array, Map, Set, Array, Number, Object, String, Boolean, Error,
    performance: { now: () => t },
    requestAnimationFrame: f => { frame = f; return 1; },
    cancelAnimationFrame: () => { frame = null; },
    document: {
      hidden: false,
      createElement: () => ({
        getContext: () => ({
          drawImage() {},
          getImageData() {
            const x = 9 + 254 * (1 - Math.abs((phase % 3200) / 1600 - 1));
            const b = new Uint8ClampedArray(304 * 4);
            const c = Math.round(28 + x / 272 * 248);
            for (let i = -1; i <= 1; i++) b.set([255, 90, 90, 255], (c + i) * 4);
            return { data: b };
          }
        })
      })
    },
    PCP: {}
  });
  ctx.window = ctx; ctx.globalThis = ctx;
  vm.runInContext(pushCur, ctx, { filename: 'push425.js' });
  const src = { width: 304, height: 338, isConnected: true, classList: { contains: () => false } };
  const clock = ctx.PCP.aimClock427({ querySelector: () => ({ querySelector: () => src }) });
  const render = dt => { t += dt; phase += Math.min(33, dt); const cb = frame; frame = null; cb?.(t); };
  for (let i = 0; i < 12; i++) render(16.67);
  assert.equal(clock.ready(), true);
  let hits = 0;
  const target = 136, leadPx = 63;
  for (let step = 0; step < 600 && hits < 4; step++) {
    render(16.67);
    if (clock.leadDelay582(target, leadPx) === 0) {
      // Simulate 5-shot burst spaced 200ms apart starting 1 frame (16.67ms) later
      let sumX = 0;
      for (let k = 0; k < 5; k++) {
        const ph = phase + 16.67 + k * 200;
        sumX += 9 + 254 * (1 - Math.abs((ph % 3200) / 1600 - 1));
      }
      const meanX = sumX / 5;
      assert.ok(Math.abs(meanX - target) <= 8.5, `5-shot burst center ${meanX.toFixed(1)} must be near ${target}`);
      hits++;
      for (let skip = 0; skip < 65; skip++) render(16.67);
    }
  }
  assert.equal(hits, 4, 'fired 4 aimed x5 bursts in both sweep directions');
  clock.cancel();
}

// 5. Strict A/B performance reduction (>=20% faster than pre-VX583 5.5.1 baseline 50ed1ff on identical boards!)
{
  const baseline = '50ed1ff77d6f5f9c486ffdb194d99d573049f610';
  const corePrev = cp.execFileSync('git', ['show', baseline + ':chrome/core.js'], { cwd: ROOT, encoding: 'utf8' });
  const pushPrev = cp.execFileSync('git', ['show', baseline + ':chrome/push425.js'], { cwd: ROOT, encoding: 'utf8' });
  const oldPCP = loadPCP(corePrev, pushPrev);
  const newPCP = loadPCP(coreCur, pushCur);
  const tags = ['it:kings-rock', 'it:fire-stone', 'it:moon-stone', 'it:gem:water.2', 'it:gem:fire.3', 'it:gem:dragon.4', 'it:berry-oran', 'it:rare-candy'];
  let seed = 58201;
  const rnd = n => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) % n;
  const boards = [];
  for (let i = 0; i < 20000; i++) {
    const cnt = 1 + (i % 5);
    const items = Array.from({ length: cnt }, () => [20 + rnd(2320) / 10, 40 + rnd(1800) / 10, tags[rnd(tags.length)], rnd(4)]);
    boards.push({ board474: { t: 4 + (i % 10), items } });
  }
  const runBench = api => {
    const t0 = performance.now();
    let acc = 0;
    for (let i = 0; i < boards.length; i++) {
      const r = api.pushAim474(boards[i], null, 200, 400, 'value');
      if (r) acc += r.target;
    }
    return { ms: performance.now() - t0, acc };
  };
  // Warmup + alternating interleaved rounds
  for (let w = 0; w < 3; w++) { runBench(oldPCP); runBench(newPCP); }
  const oldMs = [], newMs = [];
  for (let r = 0; r < 9; r++) {
    if (r % 2 === 0) { oldMs.push(runBench(oldPCP).ms); newMs.push(runBench(newPCP).ms); }
    else { newMs.push(runBench(newPCP).ms); oldMs.push(runBench(oldPCP).ms); }
  }
  oldMs.sort((a, b) => a - b); newMs.sort((a, b) => a - b);
  const oldMed = oldMs[4], newMed = newMs[4], ratio = newMed / oldMed;
  console.log(`PERF pushAim474(value, 20k boards): old=${oldMed.toFixed(2)}ms new=${newMed.toFixed(2)}ms ratio=${(ratio * 100).toFixed(1)}% (-${((1 - ratio) * 100).toFixed(1)}%)`);
  assert.ok(ratio <= 0.80, `Expected >=20% perf reduction (ratio <= 0.80), got ${(ratio * 100).toFixed(1)}%`);
}

console.log('PASS vx582-push-smart unit + accuracy + state machine + leadDelay582 + perf >=20%');
