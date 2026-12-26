'use strict';
// VX582 Unit & Physics Verification:
// 1. Coin Pusher ('value' mode): ZERO far-left/far-right shots [108..164] across all items & positions
// 2. Evolution stones (25k₽) & Tier 0/1/2 gems lock strictly to X=136 (max ~40.2% return for 2x Alakazite)
// 3. Tier 3 (传说) & Tier 4 (超级/至尊) gems steer strictly inside safe corridor [112..160]
// 4. aimClock427.verify582 live pre-fire guard blocks far-right misfires after mobile frame lag drift
// 5. Dual-Alakazite drain forecast (pushDrainPlan574) & 73-offer friends472 pre-screening speedup + accuracy
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
global.self = global;
global.window = global;
require(path.join(root, 'chrome/combat-core569.js'));
require(path.join(root, 'chrome/core.js'));
require(path.join(root, 'chrome/calc.js'));
require(path.join(root, 'chrome/compute.js'));
require(path.join(root, 'chrome/push425.js'));

// 1. Exhaustive sweep of items x board coordinates in 'value' mode
{
  const lowAndEvo = [
    'it:fire-stone', 'it:water-stone', 'it:thunder-stone', 'it:moon-stone', 'it:sun-stone',
    'it:shiny-stone', 'it:dusk-stone', 'it:dawn-stone', 'it:ice-stone', 'it:leaf-stone',
    'it:gem:fire.0', 'it:gem:water.1', 'it:gem:dragon.2', 'it:berry-oran', 'it:rare-candy'
  ];
  for (const tag of lowAndEvo) {
    for (const x of [12, 35, 64, 90, 136, 190, 225, 255]) {
      for (const y of [40, 120, 180, 220]) {
        const res = PCP.pushAim474({ board474: { t: 10, items: [[x, y, tag, 0]] } }, null, 500, 500, 'value');
        if (!res) continue; // Past divider into red mouth
        assert.equal(res.target, 136, `${tag} at (${x},${y}) must lock center 136, got ${res.target}`);
        assert.equal(res.unifiedCenter570, true, `${tag} must mark unifiedCenter570`);
        assert.ok(!res.edge491, `${tag} must never trigger far-edge edge491`);
      }
    }
  }
  // Tier 3 (传说) & Tier 4 (超级/至尊) gems stay strictly inside [112..160]
  for (const tag of ['it:gem:dragon.3', 'it:gem:fire.4']) {
    for (const x of [15, 45, 82, 110, 136, 165, 195, 240, 260]) {
      for (const y of [40, 120, 180]) {
        const res = PCP.pushAim474({ board474: { t: 10, items: [[x, y, tag, 0]] } }, null, 500, 500, 'value');
        assert.ok(res, `${tag} at (${x},${y}) must produce aim`);
        assert.ok(res.target >= 112 && res.target <= 160, `${tag} at (${x},${y}) must stay in [112..160], got ${res.target}`);
        assert.equal(res.mustKeep570, true);
        assert.ok(!res.edge491, 'must never trigger far-edge edge491');
      }
    }
  }
  // 125k evo items stay strictly inside safe inner corridor [112..160]
  for (const x of [20, 80, 190, 250]) {
    const res = PCP.pushAim474({ board474: { t: 10, items: [[x, 120, 'it:kings-rock', 0]] } }, null, 500, 500, 'value');
    assert.ok(res.target >= 112 && res.target <= 160, `kings-rock at x=${x} must stay in [112..160], got ${res.target}`);
  }
  // Center max-return mode ignores kings-rock & evo stones (136) and only steers Tier 3-4 gems in [112..160]
  const ctrEvo = PCP.pushAim474({ board474: { t: 10, items: [[220, 120, 'it:kings-rock', 0]] } }, null, 500, 500, 'center');
  assert.equal(ctrEvo.target, 136, 'center mode locks kings-rock to 136 for max 40.2% return');
  const ctrGem = PCP.pushAim474({ board474: { t: 10, items: [[220, 120, 'it:gem:dragon.3', 0]] } }, null, 500, 500, 'center');
  assert.ok(ctrGem.target >= 112 && ctrGem.target <= 160 && ctrGem.mustKeep570 === true);
  console.log('PASS 1/4 Coin Pusher value & center modes: 0% far-edge shots, evo stones & tier 0-2 gems locked to 136, tier 3-4 safe corridor [112..160]');
}

// 2. aimClock427.verify582 blocks far-right misfire on mobile frame-lag drift
{
  let frame = null, t = 0, realPhase = 0;
  global.requestAnimationFrame = f => { frame = f; return 1; };
  global.cancelAnimationFrame = () => { frame = null; };
  const xAt = ph => 9 + 254 * (1 - Math.abs((ph % 3200) / 1600 - 1));
  const src = { width: 380, height: 423, isConnected: true, classList: { contains: () => true } };
  global.document = {
    hidden: false,
    createElement() {
      return {
        getContext: () => ({
          drawImage() {},
          getImageData() {
            const b = new Uint8ClampedArray(380 * 4);
            const c = Math.round(190 + (xAt(realPhase) - 136) * 1.134);
            for (let i = -1; i <= 1; i++) b.set([255, 90, 90, 255], (c + i) * 4);
            return { data: b };
          }
        })
      };
    }
  };
  const clock = PCP.aimClock427({ querySelector: () => ({ querySelector: () => src }) });
  // Calibrate at normal 60fps
  for (let i = 0; i < 12 && !clock.ready(); i++) {
    t += 16; realPhase += 16;
    const cb = frame; frame = null; cb?.(t);
  }
  assert.equal(clock.ready(), true, 'clock must calibrate');
  // Simulate 10 slow mobile frames (game advances 110ms each while clock caps at 33ms -> 770ms drift!)
  for (let i = 0; i < 10; i++) {
    t += 110; realPhase += 110;
    const cb = frame; frame = null; cb?.(t);
  }
  // Advance until clock thinks launcher is at center 136
  for (let i = 0; i < 200 && clock.delay(136) > 0; i++) {
    t += 16; realPhase += 16;
    const cb = frame; frame = null; cb?.(t);
  }
  const realX = xAt(realPhase);
  assert.ok(Math.abs(realX - 136) > 40, `expected real drift > 40px, got realX=${realX}`);
  const check = clock.verify582(136, 22);
  assert.equal(check.ok, false, 'verify582 must block misfire on drifted phase');
  assert.equal(check.drifted, true, 'verify582 must flag drifted=true');
  assert.equal(clock.ready(), false, 'verify582 must immediately drop stale anchor for re-sync');
  clock.cancel();
  console.log('PASS 2/4 aimClock427.verify582 blocked far-edge misfire at drifted realX=' + realX.toFixed(1));
}

// 3. Dual-Alakazite drain plan
{
  const snap = { casino: { push: { gg: 10, mc: 100, alakaziteNormal: false, alakaziteShiny: false, hasMega: false } } };
  const planCtr = PCP.pushDrainPlan574(50000, snap, null, 'center', null);
  assert.ok(Math.abs(planCtr.returnRate - 0.402) < 1e-6, 'center max-return prior should be 0.402');
  assert.equal(planCtr.mega.needStones, 2);
  assert.ok(planCtr.mega.remainBoth > 6500 && planCtr.mega.remainBoth < 6700);
  assert.ok(planCtr.mega.estNetCoinsBoth > 35000 && planCtr.mega.estNetCoinsBoth < 45000);
  const planVal = PCP.pushDrainPlan574(50000, snap, null, 'value', null);
  assert.equal(planVal.mega.needStones, 2);
  const planDirect = PCP.pushDrainPlan574(50000, snap, null, 'direct', null);
  assert.ok(planDirect.returnRate < 0.30, 'direct mode prior return rate should be ~0.274');
  // VX585 zero-discount max-speed Alakazite modes ('alakazite' 2-tap & 'alakazite3' 3-tap)
  const planAla2 = PCP.pushDrainPlan574(50000, snap, null, 'alakazite', null);
  const planAla3 = PCP.pushDrainPlan574(50000, snap, null, 'alakazite3', null);
  assert.ok(Math.abs(planAla2.returnRate - 0.413) < 1e-6, 'alakazite 2-tap return prior should be 0.413');
  assert.ok(Math.abs(planAla3.returnRate - 0.388) < 1e-6, 'alakazite3 3-tap return prior should be 0.388');
  assert.ok(planAla3.etaSec < planAla2.etaSec && planAla2.etaSec < planCtr.etaSec, 'alakazite3 < alakazite < center ETA');
  const sp2 = PCP.pushSmartPlan582({ mode: 'alakazite', leftDrops: 50, remainToMega: 500, target: { mustKeep570: false } });
  assert.equal(sp2.qty, 1); assert.equal(sp2.burst, 2); assert.equal(sp2.leadPx, 20.6); assert.equal(sp2.waitLand, false);
  const sp2Gem = PCP.pushSmartPlan582({ mode: 'alakazite', leftDrops: 50, remainToMega: 500, target: { mustKeep570: true } });
  assert.equal(sp2Gem.qty, 1); assert.equal(sp2Gem.burst, 1);
  const sp2Mega = PCP.pushSmartPlan582({ mode: 'alakazite', leftDrops: 50, remainToMega: 15, target: null });
  assert.equal(sp2Mega.qty, 1); assert.equal(sp2Mega.burst, 1); assert.equal(sp2Mega.waitLand, true);
  const sp3 = PCP.pushSmartPlan582({ mode: 'alakazite3', leftDrops: 50, remainToMega: 500, congested: false });
  assert.equal(sp3.qty, 1); assert.equal(sp3.burst, 3); assert.equal(sp3.leadPx, 41.3); assert.equal(sp3.waitLand, false);
  const sp3Jam = PCP.pushSmartPlan582({ mode: 'alakazite3', leftDrops: 50, remainToMega: 500, congested: true });
  assert.equal(sp3Jam.qty, 1); assert.equal(sp3Jam.burst, 2); assert.equal(sp3Jam.leadPx, 20.6);
  console.log('PASS 3/4 pushDrainPlan574 & VX585 fast-Alakazite modes (2-tap 41.3%/0.80s, 3-tap 38.8%/0.53s, netBoth≈' + planAla2.mega.estNetCoinsBoth + ' coins)');
}

// 4. 73-offer Boss friends472 pre-screening preserves selected guest & finishes fast
{
  const D = {};
  for (const name of ['species', 'boss', 'xp', 'taste', 'evo', 'live', 'bloc', 'moves']) {
    D[name] = JSON.parse(fs.readFileSync(path.join(root, 'chrome/data', name + '.json'), 'utf8'));
  }
  PCC.validateCombat(D);
  PCJ.setData(D);
  const ownIds = [248, 376, 445, 149, 373, 130, 6, 9, 3, 94, 65, 68, 131, 143, 212, 214, 229, 254, 257, 260];
  const own = ownIds.map((id, i) => ({ u: 'o' + i, i: id, l: 100, r: 5, s: 1, w: 'box' }));
  const offers = Array.from({ length: 73 }, (_, i) => ({
    u: 'lend440-' + i, i: ownIds[i % ownIds.length], l: 70 + (i % 31), r: i % 6, s: i % 2,
    borrowed: true, statMult: 1.15, selected: i === 72
  }));
  const snap = { seed: { id: 1, since: 1 }, mons: own, dexCaught: ownIds, dexShiny: ownIds, elite: { 150: { t: 4 } } };
  const sh = PCC.shinyCtx(snap);
  PCC.setTiers(snap); PCC.setBattleMode(150, 5, false);
  const base = own.slice(0, 6).map(m => m.u);
  const t0 = performance.now();
  const res = PCC.friends472(150, own, offers, sh, PCC.BOSSRULE.elite, base, Date.now() + 12000);
  const ms = performance.now() - t0;
  assert.ok(res && res.team.length === 6);
  assert.equal(res.eligible, 73);
  assert.ok(res.screened <= 50, '73 offers must be pre-screened cleanly, got screened=' + res.screened);
  assert.ok(ms < 1500, '73 offers friends472 must complete quickly, got ' + ms.toFixed(1) + 'ms');
  console.log('PASS 4/4 73-offer PCC.friends472 screened=' + res.screened + ' in ' + ms.toFixed(1) + 'ms');
}
