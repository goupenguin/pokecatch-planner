'use strict';
// VX588B — official 0.6.332 economic/planning P1 gaps (read-only planning & calculation):
//  UG-SALVAGE-633 (geode gem salvage -> purchasable legendary gem shards),
//  TRADE-MARKET / TRADE027 (high-demand commitment & active/completed/expired/cancelled),
//  LEAGUE029 (league trainer 1.8x first-clear vs 0.5x repeat money).
// No writes to any save, trade or game state. Preserves all existing tests & default goals.
const assert = require('node:assert/strict');
global.self = global;
for (const f of ['core', 'calc', 'compute']) require('../chrome/' + f + '.js');
const data = Object.fromEntries(['species', 'ug', 'rewards', 'xp', 'live', 'taste', 'evo', 'bloc', 'moves'].map(k => [k, require('../chrome/data/' + k + '.json')]));
PCJ.setData(data);
const species = data.species;
const MIN = 60000;
const NOW = Date.parse('2026-12-26T15:00:00+08:00');
const DAY1 = '2026-12-26';
const near = (a, b, msg) => assert.ok(Math.abs(a - b) < 1e-9, `${msg}: ${a} != ${b}`);

// ---------------------------------------------------------------------------
// UG-SALVAGE-633
// ---------------------------------------------------------------------------
{
  // 1. 999 / 1000 / 1001 shard thresholds -> purchasable legendary gem equivalents.
  for (const [sh, int, rem] of [[999, 0, 999], [1000, 1, 0], [1001, 1, 1]]) {
    const r = PCC.ugSalvageCompare({}, [{ geo: [0, 0, 0, 0, 0], shards: sh }], { color: 'fire', shop: ['fire', 'water'] });
    assert.equal(r.purchasableInt, int, 'shards=' + sh);
    assert.equal(r.shardRemainder, rem, 'shards=' + sh);
    assert.equal(r.totalShardsEV, sh, 'direct-only total equals input shards');
  }

  // 2. Shop colour unavailable -> 'unknown'; absent colour -> 'unknown'; listed -> true, unlisted -> false.
  assert.equal(PCC.ugSalvageCompare({}, [{ geo: [0, 0, 0, 0, 0], shards: 500 }], { color: 'fire' }).shopAvailable, 'unknown');
  assert.equal(PCC.ugSalvageCompare({}, [{ geo: [0, 0, 0, 0, 0], shards: 500 }], { color: 'fire', shop: ['water'] }).shopAvailable, false);
  assert.equal(PCC.ugSalvageCompare({}, [{ geo: [0, 0, 0, 0, 0], shards: 500 }], { color: 'fire', shop: ['fire', 'water'] }).shopAvailable, true);
  assert.equal(PCC.ugSalvageCompare({}, [{ geo: [0, 0, 0, 0, 0], shards: 500 }], {}).shopAvailable, 'unknown');

  // 3. Preserve needed lower gems: with a target colour only 17/18 of lower-tier gems are salvaged.
  const all = PCC.ugSalvageCompare({}, [{ geo: [100, 0, 0, 0, 0], shards: 0 }], {});
  const fire = PCC.ugSalvageCompare({}, [{ geo: [100, 0, 0, 0, 0], shards: 0 }], { color: 'fire' });
  near(all.salvageShardsEV, 90 * 5 + 9.4 * 10 + 0.582 * 20, 'no target colour salvages every lower-tier gem at its final tier');
  near(fire.salvageShardsEV, all.salvageShardsEV * (17 / 18), 'target colour lower gems are preserved');
  assert.equal(fire.targetFraction, 1 / 18);

  // 4. Supreme (tier 4) gems are never salvaged or bought.
  const noSup = PCC.ugSalvageCompare({}, [{ geo: [0, 0, 0, 0, 0], shards: 0 }], { color: 'fire', shop: ['fire'] });
  const withSup = PCC.ugSalvageCompare({}, [{ geo: [0, 0, 0, 0, 10], shards: 0 }], { color: 'fire', shop: ['fire'] });
  assert.equal(noSup.salvageShardsEV, 0);
  assert.equal(withSup.salvageShardsEV, 0, 'supreme gems add no shards');
  assert.equal(withSup.supremeNonSalvageable, 10);
  assert.equal(withSup.directLegEV, 0);

  // 5. Multi-slot aggregation: 4 slots vs 3 slots scale the day-plan totals.
  const slot = { geo: [10, 0, 0, 0, 0], shards: 20 };
  const one = PCC.ugSalvageCompare({}, [slot], {});
  const r4 = PCC.ugSalvageCompare({}, [slot, slot, slot, slot], {});
  const r3 = PCC.ugSalvageCompare({}, [slot, slot, slot], {});
  assert.equal(r4.directShardsEV, 80);
  assert.equal(r3.directShardsEV, 60);
  near(r4.salvageShardsEV, 4 * one.salvageShardsEV, 'salvage scales with slot count');
  near(r3.salvageShardsEV, 3 * one.salvageShardsEV, 'salvage scales with slot count');
  // Object form {route:[...]} and {plan:[...]} are accepted too.
  assert.deepEqual(PCC.ugSalvageCompare({}, { route: [slot, slot, slot] }, {}), r3);
  assert.deepEqual(PCC.ugSalvageCompare({}, { plan: [slot, slot, slot] }, {}), r3);
  // floor/start recomputation matches the explicit geo row for the same reach.
  const ev = PCC.ugLootEV(100, 1);
  const fromFloor = PCC.ugSalvageCompare({}, { route: [{ floor: 100, start: 1 }] }, {});
  const explicit = PCC.ugSalvageCompare({}, [{ geo: [ev.geode0, ev.geode1, ev.geode2, ev.geode3, ev.geode4], shards: ev.shards }], {});
  near(fromFloor.directLegEV, explicit.directLegEV, 'floor recompute directLeg');
  near(fromFloor.salvageShardsEV, explicit.salvageShardsEV, 'floor recompute salvage');
  near(fromFloor.directShardsEV, explicit.directShardsEV, 'floor recompute shards');

  // 6. Friendship multiplier applies only to boostable shards/cash/items, never to
  //    shards derived from geodes (salvage). Geodes get no friend multiplier.
  const noFb = PCC.ugSalvageCompare({}, [{ geo: [100, 0, 0, 0, 0], shards: 100 }], {});
  const fb = PCC.ugSalvageCompare({}, [{ geo: [100, 0, 0, 0, 0], shards: 100, fb: 0.15 }], {});
  assert.equal(noFb.directShardsEV, 100);
  near(fb.directShardsEV, 115, 'direct shards boosted by friendship');
  assert.equal(fb.salvageShardsEV, noFb.salvageShardsEV, 'salvage shards (from geodes) are NOT boosted');

  // 7. An upgraded gem is counted once at its final tier, never again as its lower tier.
  const up = PCC.ugSalvageCompare({}, [{ geo: [100, 0, 0, 0, 0], shards: 0 }], {});
  // final tier distribution from 100 tier-0 geodes:
  //   tier0 = 90, tier1 = 9.4, tier2 = 0.582, tier3 = 0.018, tier4 = 0
  near(up.finalTiers[0], 90, 'final tier0');
  near(up.finalTiers[1], 9.4, 'final tier1');
  near(up.finalTiers[2], 0.582, 'final tier2');
  near(up.finalTiers[3], 0.018, 'final tier3');
  assert.equal(up.finalTiers[4], 0);
  near(up.finalTiers.reduce((a, b) => a + b, 0), 100, 'gem conservation: 100 geodes -> 100 gems, counted once each');
  const expected = 90 * 5 + 9.4 * 10 + 0.582 * 20;
  near(up.salvageShardsEV, expected, 'upgraded gem contributes final-tier shards, not lower-tier');
  near(up.salvageShardsEV, up.finalTiers[0] * 5 + up.finalTiers[1] * 10 + up.finalTiers[2] * 20, 'salvage = sum over final tiers 0..2');

  // 8. Strategy A vs Strategy B reporting matches the existing upgrade EV model.
  const mixed = PCC.ugSalvageCompare({}, [{ geo: [10, 20, 30, 40, 0], shards: 1500 }], { color: 'fire', shop: ['fire'] });
  assert.equal(mixed.directLegEV, 40);
  near(mixed.strategyALegendary, 40 + 0.03 * (30 + 0.06 * (20 + 0.10 * 10)), 'strategy A = existing direct + upgrade legendary EV');
  assert.equal(mixed.upgradeLegEV, mixed.strategyALegendary - 40);
  near(mixed.strategyBLegendary, mixed.strategyALegendary + mixed.purchasableInt, 'strategy B keeps all final legendary gems (direct + upgraded) plus shop-bought gems');

  // 9. Read-only: inputs are never mutated.
  const inputRows = [{ geo: [10, 0, 0, 0, 0], shards: 20, fb: 0.1 }];
  const before = JSON.stringify(inputRows);
  PCC.ugSalvageCompare({}, inputRows, { color: 'fire', shop: ['fire'] });
  assert.equal(JSON.stringify(inputRows), before);
}
console.log('PASS UG-SALVAGE-633 thresholds, shop unknown, preservation, supreme, slots, friendship scope, no double-count');

// ---------------------------------------------------------------------------
// TRADE-MARKET / TRADE027
// ---------------------------------------------------------------------------
{
  // 1. High-demand 30m (pre-announcement) vs 120m (post-announcement) commitment;
  //    unknown/no-demand listings never fabricate a future quote.
  assert.deepEqual(PCP.tradeDemand107(3, Date.parse('2026-12-22T12:00:00+08:00'), NOW), { demand: 'high', commitMin: 30, known: true });
  assert.deepEqual(PCP.tradeDemand107(3, NOW - 130 * MIN, NOW), { demand: 'high', commitMin: 120, known: true });
  assert.deepEqual(PCP.tradeDemand107(null, 0, NOW), { demand: 'unknown', commitMin: 0, known: false });
  assert.deepEqual(PCP.tradeDemand107(0, 0, NOW), { demand: 'none', commitMin: 0, known: false });

  // 2. active (provisional) vs completed (final) vs expired (fee refund) vs cancelled.
  const raw = {
    adv: { badges: ['Maître Johto', 'Maître Sinnoh', 'Maître Kalos'] },
    worldReset1912: 1,
    worldDay: { d: DAY1, ns: [1, 0, 0] },
    worldOuts: [
      { id: 'act', world: true, mon: { id: 25, shiny: true }, want: 133, day: DAY1, dem: 3, at: NOW - 130 * MIN, expires: NOW + 50 * MIN },
      { id: 'done', world: true, mon: { id: 149, shiny: true }, want: 248, day: DAY1, dem: 2, settled: true, expires: NOW + 50 * MIN },
      { id: 'cancel', world: true, mon: { id: 25, shiny: true }, want: 248, day: DAY1, dem: 1, cancelled: true, expires: NOW + 50 * MIN },
      { id: 'expired', world: true, mon: { id: 25, shiny: true }, want: 248, day: DAY1, dem: 3, expires: NOW - 10 * MIN },
      { id: 'send', world: true, mon: { id: 25, shiny: true }, want: 248, day: DAY1, dem: 3, sending: true, expires: NOW + 50 * MIN }
    ]
  };
  const led = PCP.tradeLedger107(raw, species, NOW);
  assert.deepEqual(led.caps, [5, 2, 1]);
  assert.deepEqual(led.used, [1, 0, 0], 'completed quota from worldDay.ns');
  assert.deepEqual(led.active, [1, 0, 0], 'one active tier-0 provisional hold');
  assert.deepEqual(led.completed, [0, 0, 1], 'settled offer is final-consumed tier 2');
  assert.deepEqual(led.expired, [1, 0, 0], 'natural expiry is refunded, not consumed');
  assert.deepEqual(led.cancelled, [1, 0, 0], 'cancelled offer is refunded, not consumed');
  assert.deepEqual(led.sending, [1, 0, 0]);
  assert.deepEqual(led.left, [3, 2, 1], 'left = caps - used - active; expired/cancelled hold nothing');
  assert.deepEqual(led.pending, led.active);
  assert.equal(led.concurrentUsed, 1);
  const byStatus = Object.fromEntries(led.offers.map(o => [o.id, o.status]));
  assert.deepEqual(byStatus, { act: 'active', done: 'completed', cancel: 'cancelled', expired: 'expired', send: 'sending' });

  // 3. Paris midnight rollover: yesterday's completions reset, yesterday's active
  //    offers no longer hold today's quota.
  const nextDay = Date.parse('2026-12-27T12:00:00+08:00');
  const crossDay = {
    adv: { badges: [] },
    worldReset1912: 1,
    worldDay: { d: DAY1, ns: [2, 2, 1] },
    worldOuts: [
      { id: 'yday', world: true, mon: { id: 149, shiny: true }, want: 248, day: DAY1, dem: 2, at: nextDay - 20 * MIN, expires: nextDay + 160 * MIN }
    ]
  };
  const ledCross = PCP.tradeLedger107(crossDay, species, nextDay);
  assert.deepEqual(ledCross.used, [0, 0, 0], 'new Paris day resets completed counts');
  assert.deepEqual(ledCross.active, [0, 0, 0], 'yesterday offer does not hold today quota');
  assert.deepEqual(ledCross.left, [2, 2, 1], 'full daily quota on new Paris day');

  // 4. Account switch isolation: a pure function of its save, independent per account.
  const rawA = { adv: { badges: [] }, worldReset1912: 1, worldDay: { d: DAY1, ns: [0, 0, 0] }, worldOuts: [{ id: 'a', world: true, mon: { id: 25, shiny: true }, want: 133, day: DAY1, dem: 3, at: NOW - 130 * MIN, expires: NOW + 50 * MIN }] };
  const rawB = { ...rawA, worldOuts: [] };
  const ledA1 = PCP.tradeLedger107(rawA, species, NOW);
  const ledB = PCP.tradeLedger107(rawB, species, NOW);
  assert.equal(ledA1.active[0], 1);
  assert.equal(ledB.active[0], 0);
  assert.deepEqual(ledA1.left, [1, 2, 1]);
  assert.deepEqual(ledB.left, [2, 2, 1]);
  assert.deepEqual(PCP.tradeLedger107(rawA, species, NOW), ledA1, 'deterministic & isolated (no shared state)');
}
console.log('PASS TRADE-MARKET high-demand commitment, active/completed/expired/cancelled, Paris rollover, account isolation');

// ---------------------------------------------------------------------------
// LEAGUE029
// ---------------------------------------------------------------------------
{
  // Uncleared first clear = 1.8x; repeat (paid) = 0.5x; cleared region = 0.5x;
  // missing story.paid = 'unknown' unless the chapter alone proves it cleared.
  assert.equal(PCC.leagueMoneyMult({ paid: [], unlocked: 10 }, 10, 'Olga'), 1.8);
  assert.equal(PCC.leagueMoneyMult({ paid: ['10:Olga'], unlocked: 10 }, 10, 'Olga'), 0.5);
  assert.equal(PCC.leagueMoneyMult({ paid: [], unlocked: 11 }, 10, 'Olga'), 0.5);
  assert.equal(PCC.leagueMoneyMult({ unlocked: 10 }, 10, 'Olga'), 'unknown');
  assert.equal(PCC.leagueMoneyMult({ unlocked: 11 }, 10, 'Olga'), 0.5);
  assert.equal(PCC.leagueMoneyMult({ paid: ['100:Dianthéa'], unlocked: 101 }, 100, 'Dianthéa'), 0.5);
  // Full-key form and object-form paid both resolve.
  assert.equal(PCC.leagueMoneyMult({ paid: ['10:Olga'], unlocked: 10 }, null, '10:Olga'), 0.5);
  assert.equal(PCC.leagueMoneyMult({ paid: { '10:Olga': true }, unlocked: 10 }, 10, 'Olga'), 0.5);
  // Never treats the one-time 1.8x first-clear as repeatable per-hour income.
  const repeat = PCC.leagueMoneyMult({ paid: ['10:Olga'], unlocked: 10 }, 10, 'Olga');
  assert.equal(repeat, 0.5);
  assert.notEqual(repeat, 1.8);
}
console.log('PASS LEAGUE029 first-clear 1.8x vs repeat 0.5x, cleared region, missing paid unknown');
console.log('PASS vx588-econ-06332');
