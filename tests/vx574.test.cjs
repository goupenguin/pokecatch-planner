'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

// 1. Unit tests for pushDrainPlan574, pushBudget502 & cue427 Display-P3 WebGL fallback
{
  const ctx = vm.createContext({
    console, Math, Date, Number, Object, Array, Map, Set, WeakMap, WeakSet, RegExp, JSON, Error, TypeError, Uint8ClampedArray,
    performance: { now: () => 1000 },
    PCP: {},
  });
  ctx.window = ctx;
  ctx.globalThis = ctx;
  ctx.self = ctx;
  vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'chrome', 'core.js'), 'utf8'), ctx, { filename: 'core.js' });
  vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'chrome', 'push425.js'), 'utf8'), ctx, { filename: 'push425.js' });

  const { PCP } = ctx;
  assert.equal(typeof PCP.pushDrainPlan574, 'function', 'pushDrainPlan574 exported');
  assert.equal(typeof PCP.pushBudget502, 'function', 'pushBudget502 exported');
  assert.equal(typeof PCP.cue427, 'function', 'cue427 exported');

  // Default budget is always 100% full-drain with recycle
  const b = PCP.pushBudget502('owner-1', 11006);
  assert.equal(b.pct, 100);
  assert.equal(b.recycle, true);
  assert.equal(b.count, 1100);
  assert.equal(b.keep, 0);
  assert.equal(b.spend, 11006);

  // User's iPad scenario: 11,006 coins, Alakazite ~1,623 drops away
  const snap = {
    seed: { id: 1, since: 1 },
    casino: { coins: 11006, push: { played: 1709, mc: 1709, gg: 26, k: 0, alakaziteNormal: false, alakaziteShiny: false } },
  };
  const planVal = PCP.pushDrainPlan574(11006, snap, null, 'value');
  assert.ok(planVal.remainShots >= 1600 && planVal.remainShots <= 1900, `expected ~1725 recycled drops, got ${planVal.remainShots}`);
  assert.ok(planVal.estReturnCoins >= 5000 && planVal.estReturnCoins <= 8000, `expected ~6250 returned coins, got ${planVal.estReturnCoins}`);
  assert.ok(planVal.etaSec > 400 && planVal.etaSec < 1200, `expected ~11m ETA in VX582 smart value mode, got ${planVal.etaSec}s`);
  assert.ok(planVal.skyDrops >= 30, `expected >=30 sky drops, got ${planVal.skyDrops}`);
  assert.ok(planVal.estItems >= 10, `expected >=10 pushed items, got ${planVal.estItems}`);
  assert.ok(planVal.estSellMoney >= 250000, `expected >=250k ₽ sell value, got ${planVal.estSellMoney}`);
  assert.ok(planVal.estHighGems >= 0.5, `expected >=0.5 tier 2-3 gems, got ${planVal.estHighGems}`);
  assert.equal(planVal.mega.remainToMega, 1623, 'Alakazite remaining drops');
  assert.equal(planVal.mega.willTrigger, true, 'Alakazite triggers within full drain');
  assert.ok(planVal.mega.etaText.length > 0, 'Alakazite ETA text present');

  // Mode speed ordering: VX582 smart value < direct < center < items
  const planDir = PCP.pushDrainPlan574(11006, snap, null, 'direct');
  const planCtr = PCP.pushDrainPlan574(11006, snap, null, 'center');
  const planItm = PCP.pushDrainPlan574(11006, snap, null, 'items');
  assert.ok(planVal.etaSec < planDir.etaSec && planDir.etaSec < planCtr.etaSec && planCtr.etaSec < planItm.etaSec, 'value < direct < center < items ETA');

  // Live session Bayesian return-rate blending: higher live return -> more projected total drops
  const hotSession = { paid: 2000, won: 1100 }; // 55% live return vs 36.2% prior
  const planHot = PCP.pushDrainPlan574(11006, snap, hotSession, 'value');
  assert.ok(planHot.remainShots > planVal.remainShots, `live high return (${planHot.remainShots}) should exceed prior (${planVal.remainShots})`);
  assert.ok(planHot.estReturnCoins > planVal.estReturnCoins);

  // Already-finished both Alakazites -> no mega pause predicted
  const doneSnap = { casino: { coins: 500, push: { played: 5000, mc: 100, gg: 0, alakaziteNormal: true, alakaziteShiny: true, alakaziteDone: true } } };
  const planDone = PCP.pushDrainPlan574(500, doneSnap, null, 'value');
  assert.equal(planDone.mega, null);

  // Less than 10 coins -> 0 shots
  const planEmpty = PCP.pushDrainPlan574(9, snap, null, 'value');
  assert.equal(planEmpty.remainShots, 0);
  assert.equal(planEmpty.etaSec, 0);

  // cue427 Display-P3 ±5 RGB tolerance on WebGL (gl=true) + blank & noise rejection
  const blank = new Uint8ClampedArray(380 * 4);
  assert.equal(PCP.cue427(blank, true), null, 'blank WebGL row rejected');
  const shifted = new Uint8ClampedArray(380 * 4);
  // Exact WebGL color is (255, 90, 90); simulate Display-P3 shift (252, 87, 93) across 4px cluster at x=190
  for (let px = 188; px <= 191; px++) {
    shifted[px * 4] = 252; shifted[px * 4 + 1] = 87; shifted[px * 4 + 2] = 93; shifted[px * 4 + 3] = 255;
  }
  const cx = PCP.cue427(shifted, true);
  assert.ok(cx !== null && Math.abs(cx - 136) < 2, `Display-P3 shifted cue should decode near center (got ${cx})`);
  // Multi-cluster noise must still be rejected
  shifted[50 * 4] = 252; shifted[50 * 4 + 1] = 87; shifted[50 * 4 + 2] = 93; shifted[50 * 4 + 3] = 255;
  assert.equal(PCP.cue427(shifted, true), null, 'multi-cluster noise still rejected');
}

// 2. Verify Proxy overhead removed from candy-engine.js & giant-engine.js, and tower.js non-enumerable cache safety
{
  const candySrc = fs.readFileSync(path.join(__dirname, '..', 'chrome', 'candy-engine.js'), 'utf8');
  const giantSrc = fs.readFileSync(path.join(__dirname, '..', 'chrome', 'giant-engine.js'), 'utf8');
  assert.ok(!/a=new Proxy\(Object\.create\(null\)/.test(candySrc), 'candy-engine.js must not wrap namespace a in Proxy');
  assert.ok(!/a=new Proxy\(Object\.create\(null\)/.test(giantSrc), 'giant-engine.js must not wrap namespace a in Proxy');

  // Verify tower.js cache properties are non-enumerable so JSON.stringify & Object.keys remain identical
  const root = global;
  root.self = root;
  require('../chrome/core.js');
  require('../chrome/engine-data570.js');
  require('../chrome/turn-order.js');
  require('../chrome/tower-engine.js');
  require('../chrome/tower.js');
  const mons = [384, 382, 383, 150, 249, 250].map((id, k) => ({ u: 't' + k, i: id, l: 100, r: 5, s: k % 2, w: 'box', b: [] }));
  const snap = {
    seed: { id: 3, since: 1 },
    story: { unlocked: 95, chapter: 90, badges: ['Maître Kanto', 'Maître Johto', 'Maître Hoenn', 'Maître Sinnoh', 'Maître Unys', 'Maître Kalos'] },
    dexCaught: [384, 382, 383, 150, 249, 250], dexShiny: [384, 383, 249], mons, tower: { best: { floor: 50 } }, autoSwitch: true, items: {},
  };
  const week = root.PCT.weekKey(Date.parse('2026-12-26T12:00:00Z'));
  const res = root.PCT.run(snap, week, 1);
  assert.ok(res && Number.isInteger(res.floor) && res.floor >= 10, `tower run floor=${res?.floor}`);
  const serialized = JSON.stringify(res);
  assert.ok(!serialized.includes('_cs574') && !serialized.includes('_u574'), 'internal tower cache fields must stay non-enumerable');
}

console.log('PASS vx574 pushDrainPlan574 + cue427 Display-P3 + engine Proxy removal + non-enumerable tower caches');
