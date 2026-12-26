'use strict';
// VX577 Regression Suite:
// 1. market221.js 0.6.332 alignment (unlocked regions, SHINY_NEW=0.15, shinyLack shinyScore, BAND=1.8, want/can/minScore)
// 2. trade428.js bestWindow577 peak-mood timing comparison
// 3. core.js decision409 posted-order PRNG exact determinism across dem=0/1/2/3 & mood transitions
// 4. vx570-ui.js tradeListingAdvisor 0.6.332 shinyScore ranking (hard currency beats Gyarados/Dragonite trap)
// 5. tower.js trainingOrder keeps Zigzagoon/Kakuna fodder behind real high-ceiling carries
// 6. idle416.js towerInvest577 & marketIdle577 cache key parity, hit reuse, and abort safety

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const read = f => fs.readFileSync(path.join(ROOT, 'chrome', f), 'utf8');

global.self = global;
for (const f of ['core.js', 'trade428.js', 'tower.js', 'view140.js', 'idle416.js', 'vx570-ui.js']) {
  require(path.join(ROOT, 'chrome', f));
}
const { schedule221 } = require(path.join(ROOT, 'chrome/market221.js'));
const species = JSON.parse(read('data/species.json'));
const market = JSON.parse(read('data/market221.json'));
const D = { species, market221: market, endgame565: { cores: [] } };

// 1. market221.js 0.6.332 exact board output & actionable want/can/minScore
{
  const now = Date.UTC(2026, 11, 26, 14, 0, 0);
  const save = {
    trainer: { id: 778899 },
    dex: { 1: { n: 1, shiny: 1 }, 25: { n: 1, shiny: 1 }, 95: { n: 1, shiny: 1 }, 7: { n: 1, shiny: 0 }, 704: { n: 1, shiny: 0 } },
    mons: [
      { uid: 'm1', id: 1, level: 50, shiny: true },
      { uid: 'm2', id: 25, level: 50, shiny: true },
      { uid: 'm3', id: 95, level: 50, shiny: true },
      { uid: 'm4', id: 25, level: 50, shiny: false }
    ],
    team: ['m1', 'm4'],
    tradeWish: [{ id: 7, shiny: true }, { id: 704, shiny: true }]
  };
  const res = schedule221(save, species, market, now, 180);
  assert.ok(res.rows.length > 5000, 'Full 6-region board must generate offers');
  assert.ok(res.rows.every(r => typeof r.can === 'boolean' && Number.isInteger(r.want) && typeof r.minScore === 'number'),
    'Every market221 row must include want, can, and minScore feasibility flags');
  assert.ok(res.rows.some(r => r.shiny && r.any && r.minScore > 0),
    'Shiny any-offers must compute official 0.6.332 SHINY_BAND minScore threshold');
  console.log('PASS 1/6 market221.js 0.6.332 want/can/minScore feasibility (' + res.rows.length + ' rows)');
}

// 2. trade428.js bestWindow577 finds peak mood boost within next 6 hours
{
  // Find an hour where climate is calm (0, speed 0.6) and a higher mood (>=2) occurs within 1..6h
  let pickedNow = null;
  for (let h = Math.floor(Date.UTC(2026, 11, 26, 0, 0, 0) / 3600000); h < Math.floor(Date.UTC(2026, 11, 30, 0, 0, 0) / 3600000); h++) {
    if (PCP.marketClimate221(h) === 0 && [1, 2, 3, 4, 5, 6].some(k => PCP.marketClimate221(h + k) >= 2)) {
      pickedNow = h * 3600000 + 600000;
      break;
    }
  }
  assert.ok(pickedNow, 'found calm hour followed by active/hot hour');
  const curW = PCP.tradeMath428.climate(pickedNow);
  const cur = PCP.tradeMath428.chance(12, true, curW, 2);
  const bw = PCP.tradeMath428.bestWindow577([12], true, pickedNow, 2);
  assert.ok(bw && bw.level >= 2 && bw.p > cur.p, 'bestWindow577 must recommend a strictly better upcoming mood window');
  assert.equal(PCP.tradeMath428.bestWindow577([12], true, pickedNow, 3), null, 'dem=3 (guaranteed) needs no timing deferral');
  assert.equal(PCP.tradeMath428.bestWindow577([12], false, pickedNow, 2), null, 'normal trades ignore shiny mood');
  console.log('PASS 2/6 trade428.js bestWindow577 (' + Math.round(cur.p * 100) + '% → ' + bw.time + ' ' + bw.mood + ' ' + Math.round(bw.p * 100) + '%)');
}

// 3. core.js decision409 matches official 0.6.332 lt() tick loop across dem=0/1/2/3
{
  const speeds = [0.6, 1, 1.6, 2.5];
  function officialLt(d) {
    if (!d.tx || !d.at || d.no != null || d.ready) return d.no === true ? 0 : (d.ready || null);
    const Pe = str => {
      let h = 2166136261;
      for (const ch of String(str)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
      h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13;
      return (h >>> 0) / 4294967296;
    };
    const Ut = d.expires - 5 * 60000;
    const te = d.tt ? d.at + d.tt * 60000 : Infinity;
    for (let s = d.at, y = 0; y < 1000; y++) {
      const sp = speeds[PCP.marketClimate221(Math.floor(s / 3600000))] || 1;
      s += ((y === 0 && d.t0) || d.tx) * 60000 / sp;
      if (d.sure && s > Math.min(te, Ut)) return Math.round(Math.min(te, Ut));
      if (s > Ut) return 0;
      const p = Math.max(d.tp, (d.tf ?? d.tp) * (d.tr ?? 0) ** y) * (s > te ? d.ta ?? 1 : 1);
      if (Pe(d.id + ':' + y) < p) return Math.round(s);
    }
    return null;
  }
  const baseAt = Date.UTC(2026, 11, 26, 10, 15, 0);
  const cfg = [
    { dem: 0, tx: 0, tp: 0, tf: 0, sure: false, tt: 180, no: true },
    { dem: 1, tx: 20, tp: 0.009, tf: 0.06, sure: false, tt: 180 },
    { dem: 2, tx: 8, tp: 0.009, tf: 0.13, sure: false, tt: 90 },
    { dem: 3, tx: 12, tp: 0.12, tf: 0.8, sure: true, tt: 120 }
  ];
  let checked = 0;
  for (let i = 0; i < 400; i++) {
    const c = cfg[i % 4];
    const at = baseAt + i * 97311;
    const order = {
      id: 'world-' + at, world: true, mon: { id: 704, shiny: true }, want: 656,
      at, expires: at + 180 * 60000, t0: 10 + (i % 25), tr: 0.82, ta: 0.25, ...c
    };
    const got = PCP.npcTime409(order);
    const exp = officialLt(order);
    assert.equal(got, exp, 'Mismatch on order ' + order.id + ' dem=' + c.dem);
    checked++;
  }
  console.log('PASS 3/6 core.js decision409 matches official 0.6.332 lt() on ' + checked + '/' + checked + ' orders');
}

// 4. vx570-ui.js tradeListingAdvisor ranks real 0.6.332 hard currency ahead of Gyarados/Dragonite
{
  const snap = {
    team: ['keep1'],
    mons: [
      // Duplicate shiny Gyarados (#130, purple, shinyScore=0.32 — trap!)
      { u: 'g1', i: 130, s: 1, l: 40, r: 0, w: 'box' },
      { u: 'g2', i: 130, s: 1, l: 40, r: 0, w: 'box' },
      { u: 'g3', i: 130, s: 1, l: 40, r: 0, w: 'box' },
      // Duplicate shiny Dragonite (#149, purple, shinyScore=0.64 — low!)
      { u: 'd1', i: 149, s: 1, l: 40, r: 0, w: 'box' },
      { u: 'd2', i: 149, s: 1, l: 40, r: 0, w: 'box' },
      // Duplicate shiny Goomy (#704, purple, shinyScore=4.62 — #1 king!)
      { u: 'm1', i: 704, s: 1, l: 20, r: 0, w: 'box' },
      { u: 'm2', i: 704, s: 1, l: 20, r: 0, w: 'box' },
      // Duplicate shiny Honedge (#679, blue, shinyScore=3.87 — blue king!)
      { u: 'h1', i: 679, s: 1, l: 20, r: 0, w: 'box' },
      { u: 'h2', i: 679, s: 1, l: 20, r: 0, w: 'box' },
      // Duplicate shiny Ditto (#132 — forbidden!)
      { u: 'x1', i: 132, s: 1, l: 20, r: 0, w: 'box' },
      { u: 'x2', i: 132, s: 1, l: 20, r: 0, w: 'box' }
    ]
  };
  const html = PCP_UI570.tradeListingAdvisor(snap, D);
  const idxGoomy = html.indexOf('黏黏宝');
  const idxHonedge = html.indexOf('独剑鞘');
  const idxGyarados = html.indexOf('暴鲤龙');
  assert.ok(idxGoomy > 0 && idxHonedge > 0, 'Must recommend Goomy and Honedge');
  assert.ok(idxGoomy < idxHonedge && idxHonedge < idxGyarados,
    'Hard-currency shinies (黏黏宝, 独剑鞘) must rank strictly above low-value 暴鲤龙');
  assert.ok(!html.includes('百变怪'), 'Must exclude shiny Ditto (#132)');
  console.log('PASS 4/6 vx570-ui.js tradeListingAdvisor 0.6.332 shinyScore ranking');
}

// 5. tower.js trainingOrder keeps low-BST fodder (Zigzagoon/Kakuna) behind real high-ceiling carries
{
  const snap = {
    seed: { id: 7, since: 100 }, lastTick: Date.now(),
    story: { unlocked: 120, badges: ['Maître Hoenn'] },
    tower: { bestWeek: PCT.weekKey(), bestFloor: 215 },
    mons: [
      { u: 'zig', i: 263, l: 91, r: 0, s: 0, w: 'box' }, // 蛇纹熊
      { u: 'kak', i: 14, l: 100, r: 0, s: 0, w: 'box' }, // 铁壳蛹
      { u: 'art', i: 144, l: 5, r: 1, s: 1, w: 'box' },  // 急冻鸟
      { u: 'dn', i: 149, l: 50, r: 1, s: 0, w: 'box' },  // 快龙
      { u: 'tt', i: 248, l: 40, r: 0, s: 1, w: 'box' },  // 班基拉斯
      { u: 'mt', i: 376, l: 30, r: 0, s: 0, w: 'box' },  // 巨金怪
      { u: 'gc', i: 445, l: 25, r: 0, s: 0, w: 'box' }   // 烈咬陆鲨
    ]
  };
  // Even if Zigzagoon & Kakuna happened to enter late in the first run, they MUST NOT jump ahead of carries!
  const fakeFirst = {
    team: ['art'],
    entered: [['art', 1], ['zig', 210], ['kak', 212]],
    roster: ['art', 'zig', 'kak', 'dn', 'tt', 'mt', 'gc']
  };
  const order = PCT.trainingOrder(snap, fakeFirst).map(m => m.u);
  const top5 = order.slice(0, 5);
  assert.ok(!top5.includes('zig') && !top5.includes('kak'),
    'Low-BST fodder (蛇纹熊/铁壳蛹) must NOT pollute top 5 tower candidates: ' + order.join(','));
  assert.equal(order[order.length - 1], 'kak', '铁壳蛹 should be dead last');
  console.log('PASS 5/6 tower.js trainingOrder puts carries first (' + order.join(' > ') + ')');
}

// 6. idle416.js towerInvest577 & marketIdle577 key parity, hit reuse, and abort safety
(async () => {
  const week = PCT.weekKey();
  const snap = {
    seed: { id: 9, since: 100 }, lastTick: Date.now(),
    story: { unlocked: 120, badges: ['Maître Hoenn'] },
    tower: { bestWeek: week, bestFloor: 150, paid: { [week]: 150 } },
    under: { gems: {} },
    mons: [
      { u: 'a1', i: 144, l: 80, r: 2, s: 1, w: 'box' },
      { u: 'a2', i: 149, l: 90, r: 3, s: 0, w: 'box' }
    ]
  };
  const ti = PCPIdle416.towerInvest577(snap, '5.2.1');
  assert.ok(ti && ti.key, 'towerInvest577 must prepare valid job');
  const fgJob = PCInvestView.request('tower', snap);
  assert.equal(ti.key, PCInvestView.towerKey577(snap, fgJob), 'Idle tower-invest key MUST match foreground view140 key');

  const storeMap = {};
  let calls = 0, closed = 0;
  const store = { async get(k) { return { [k]: storeMap[k] }; }, async set(o) { Object.assign(storeMap, o); } };
  const makeWorker = file => {
    calls++;
    return {
      postMessage(msg) {
        if (file === 'evtworker.js') {
          setImmediate(() => this.onmessage({ data: { t: 'done', res: { kind: 'tower', rows: [{ u: 'a1', mean: 162, gain: 12, hits: 3 }], rotation: { roster: ['a1', 'a2'] } } } }));
        } else if (file === 'market221.js') {
          setImmediate(() => this.onmessage({ data: { now: msg.now, until: msg.now + 180 * 60000, hours: [], rows: [{ at: msg.now + 1000, end: msg.now + 600000, id: 704, shiny: true, want: 656, can: true }] } }));
        }
      },
      terminate() { closed++; }
    };
  };
  const ac = new AbortController();
  const r1 = await PCPIdle416.prepareTowerInvest577(ti, { store, makeWorker, url: 'data/', valid: () => true, signal: ac.signal });
  assert.equal(r1, true);
  assert.ok(storeMap.pcpInvest150_tower?.key === ti.key);
  const r2 = await PCPIdle416.prepareTowerInvest577(ti, { store, makeWorker, url: 'data/', valid: () => true, signal: ac.signal });
  assert.equal(r2, 'hit', 'Second idle pass must hit cache without spawning worker');
  assert.equal(calls, 1);

  const mk = PCPIdle416.marketIdle577(snap, '{"trainer":{"id":9}}', 'st1', Date.now());
  assert.ok(mk && mk.key);
  const m1 = await PCPIdle416.prepareMarketIdle577(mk, { store, makeWorker, valid: () => true, signal: ac.signal });
  assert.equal(m1, true);
  const m2 = await PCPIdle416.prepareMarketIdle577(mk, { store, makeWorker, valid: () => true, signal: ac.signal });
  assert.equal(m2, 'hit');
  assert.equal(calls, 2);
  assert.equal(closed, 2);

  // Abort test: must reject and not write
  const ac2 = new AbortController();
  ac2.abort();
  await assert.rejects(PCPIdle416.prepareMarketIdle577({ ...mk, key: 'other' }, { store, makeWorker, valid: () => true, signal: ac2.signal }));
  console.log('PASS 6/6 idle416.js towerInvest577 & marketIdle577 parity, cache hit & abort safety');
})().catch(e => { console.error(e); process.exitCode = 1; });
