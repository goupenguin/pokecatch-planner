'use strict';
// VX566: TRADE027-REM (multi-slot 3-offer trade reminders & 0.6.332 2h HUD wording)
// & TRADE271 (mixed normal+shiny OFFERS=3 cap, posted occupancy vs completion-day quota, refund/withdraw non-counting).
const assert = require('node:assert/strict');
global.self = global;
require('../chrome/core.js');
require('../chrome/reminders.js');
const species = require('../chrome/data/species.json');

const MIN = 60000;
const DAY1 = '2026-12-26';
const DAY2 = '2026-12-27';
const NOW = Date.parse('2026-12-26T15:00:00+08:00');
const data = { species };

// 1. Multi-slot mixed normal + shiny offers (OFFERS=3), dedup, settled/sending exclusion, float timestamp rounding
{
  const rawSave = {
    trainer: { id: 101, since: 500 },
    adv: { badges: ['Maître Johto', 'Maître Sinnoh', 'Maître Kalos'] },
    worldReset1912: 1,
    worldDay: { d: DAY1, ns: [1, 0, 0] },
    worldOuts: [
      { id: 'world-1', world: true, mon: { id: 25, uid: 'm1', shiny: true }, want: 133, day: DAY1, dem: 3, at: NOW - 130 * MIN, expires: NOW + 50 * MIN + 0.4 },
      { id: 'world-2', world: true, mon: { id: 133, uid: 'm2', shiny: false }, want: 25, expires: NOW + 20 * MIN },
      { id: 'world-3', world: true, mon: { id: 149, uid: 'm3', shiny: true }, want: 248, day: DAY1, dem: 2, at: NOW - 10 * MIN, expires: NOW + 50 * MIN },
      { id: 'world-done', world: true, mon: { id: 1, uid: 'm4', shiny: true }, want: 4, day: DAY1, dem: 3, settled: true, expires: NOW + 90 * MIN },
      { id: 'world-send', world: true, mon: { id: 4, uid: 'm5', shiny: true }, want: 7, day: DAY1, dem: 3, sending: true, expires: NOW + 95 * MIN }
    ],
    tradeOut: { id: 'online-done', mon: { id: 7, uid: 'm6', shiny: false }, settled: true, expires: NOW + 120 * MIN }
  };
  const snap = PCP.slim(rawSave);
  // Settled & sending offers excluded; tradeExp must be null because tradeOut is settled
  assert.equal(snap.tradeExp, null, 'settled tradeOut must not leak into tradeExp');
  assert.deepEqual(snap.tradeDeadlines214, [NOW + 20 * MIN, NOW + 50 * MIN, NOW + 50 * MIN], '3 active deadlines sorted & rounded');
  assert.equal(snap.trade107.offers.length, 2, 'shiny offers kept shiny-only');
  assert.equal(snap.trade107.totalOffers, 3, 'totalOffers counts mixed normal + shiny = 3');

  const st = PCP.tradeState107(snap, species, NOW);
  assert.equal(st.concurrentMax, 3);
  assert.equal(st.concurrentUsed, 3, 'mixed 2 shiny + 1 normal fills OFFERS=3');
  assert.equal(st.concurrentLeft, 0);
  assert.equal(st.shinyConcurrentUsed, 2);
  // Tier 0 (Pikachu #25): cap=5, completed=1, pending=1 -> left=3
  // Tier 2 (Dragonite #149): cap=1, completed=0, pending=1 -> left=0
  assert.deepEqual(st.counts, [1, 0, 0]);
  assert.deepEqual(st.pending, [1, 0, 1]);
  assert.deepEqual(st.left, [3, 2, 0]);
  console.log('PASS 1/4 trade566 mixed OFFERS=3, settled/sending exclusion & rounded tradeDeadlines214');
}

// 2. Unsorted & duplicate timestamps + legacy fallback + owner isolation in reminders.js
{
  const pref = { ...PCR.DEFAULTS(), leadMin: 15 };
  const snapA = {
    seed: { id: 10, since: 100 },
    tradeDeadlines214: [NOW + 40 * MIN, NOW + 10 * MIN, NOW + 40 * MIN],
    trade107: { offers: [] }
  };
  const snapB = { ...snapA, seed: { id: 11, since: 100 } };
  const evA = PCR.events(snapA, data, pref, NOW).filter(e => e.kind === 'trade');
  const evB = PCR.events(snapB, data, pref, NOW).filter(e => e.kind === 'trade');
  assert.equal(evA.length, 3, 'all 3 concurrent trade deadlines produce distinct events');
  assert.equal(new Set(evA.map(e => e.key)).size, 3, 'unsorted duplicate timestamps must produce 3 unique keys');
  assert.ok(evA.every((e, i) => e.key !== evB[i].key), 'different accounts must have distinct reminder keys');
  assert.equal(evA[0].endMs, NOW + 10 * MIN);
  assert.equal(evA[1].endMs, NOW + 40 * MIN);
  assert.equal(evA[2].endMs, NOW + 40 * MIN);
  // Legacy snapshot without tradeDeadlines214 falls back to tradeExp + trade107.offers deduped
  const legacy = {
    seed: { id: 10, since: 100 },
    tradeExp: NOW + 12 * MIN,
    trade107: { offers: [{ id: 25, expires: NOW + 12 * MIN }, { id: 150, expires: NOW + 25 * MIN }] }
  };
  const evLeg = PCR.events(legacy, data, pref, NOW).filter(e => e.kind === 'trade');
  assert.equal(evLeg.length, 2, 'legacy fallback dedupes tradeExp & includes additional offer deadlines');
  console.log('PASS 2/4 trade566 unsorted/duplicate keys, account isolation & legacy fallback');
}

// 3. 0.6.332 120m (2h) vs legacy 30m high-demand late wording in tradeNotes221 & PCR.hud
{
  const pref = PCR.DEFAULTS();
  const snap06332 = {
    seed: { id: 1, since: 1 },
    trade107: {
      offers: [{ id: 25, dem: 3, at: NOW - 130 * MIN, expires: NOW + 50 * MIN }]
    }
  };
  const notesNew = PCP.tradeNotes221(snap06332.trade107.offers, NOW);
  assert.equal(notesNew[0].late, true);
  assert.equal(notesNew[0].mins, 120);
  assert.equal(notesNew[0].winTxt, '2 小时');
  const hudNew = PCR.hud(snap06332, data, NOW, pref);
  assert.ok(hudNew.some(x => x.kind === 'trade' && x.txt.includes('已满 2 小时，请核对成交')), '0.6.332 HUD uses 2小时 wording: ' + JSON.stringify(hudNew));

  const oldNow = Date.parse('2026-12-22T12:00:00+08:00');
  const snapOld = {
    seed: { id: 1, since: 1 },
    trade107: {
      offers: [{ id: 25, dem: 3, at: oldNow - 40 * MIN, expires: oldNow + 140 * MIN }]
    }
  };
  const hudOld = PCR.hud(snapOld, data, oldNow, pref);
  assert.ok(hudOld.some(x => x.kind === 'trade' && x.txt.includes('已满 30 分钟，请核对成交')), 'pre-0.6.332 HUD preserves 30分钟 wording');
  console.log('PASS 3/4 trade566 0.6.332 2h vs legacy 30m HUD late wording');
}

// 4. TRADE271: cross-Paris-midnight exemption & withdraw/refund non-counting
{
  const nextDayNow = Date.parse('2026-12-27T12:00:00+08:00');
  const crossDaySave = {
    trainer: { id: 1, since: 1 },
    adv: { badges: [] },
    worldReset1912: 1,
    worldDay: { d: DAY1, ns: [2, 2, 1] },
    worldOuts: [
      { id: 'world-yday', world: true, mon: { id: 149, uid: 'm1', shiny: true }, want: 248, day: DAY1, dem: 2, at: nextDayNow - 20 * MIN, expires: nextDayNow + 160 * MIN }
    ]
  };
  const snapCross = PCP.slim(crossDaySave);
  const stCross = PCP.tradeState107(snapCross, species, nextDayNow);
  assert.deepEqual(stCross.counts, [0, 0, 0], 'new Paris day resets completed counts');
  assert.deepEqual(stCross.pending, [0, 0, 0], 'yesterday offer does not occupy new Paris day quota');
  assert.deepEqual(stCross.left, [2, 2, 1], 'full daily quota available on new Paris day');
  assert.equal(stCross.concurrentUsed, 1, 'still occupies 1 of 3 active concurrent slots');
  assert.equal(stCross.concurrentLeft, 2);

  // After withdraw/expiry (removed from worldOuts, worldDay.ns unchanged): quota restored
  const refundedSave = { ...crossDaySave, worldDay: { d: DAY2, ns: [0, 0, 0] }, worldOuts: [] };
  const stRef = PCP.tradeState107(PCP.slim(refundedSave), species, nextDayNow);
  assert.deepEqual(stRef.left, [2, 2, 1]);
  assert.equal(stRef.concurrentLeft, 3);
  console.log('PASS 4/4 trade566 cross-Paris-midnight exemption & withdraw/expiry quota release');
}
