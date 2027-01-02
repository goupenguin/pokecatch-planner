'use strict';
const assert = require('node:assert/strict');

global.self = global.window = global;
for (const f of ['combat-core569', 'core', 'calc', 'compute', 'idle416', 'tower']) {
  require('../chrome/' + f + '.js');
}

let storageChanged;
const dispatched = [];
global.browser = {
  storage: {
    onChanged: { addListener(fn) { storageChanged = fn; } },
    local: { async get() { return {}; }, async set() {} },
  },
  runtime: {
    async sendMessage() { return { ok: true }; },
  },
};
global.Worker = class {
  postMessage(msg) {
    if (msg?.t === 'run') dispatched.push(structuredClone(msg));
  }
  terminate() {}
};
require('../chrome/cache.js');

const I = PCPIdle416;
const T = PCT;
const cache = PCP_CACHE;
const ver = 'ug664-night-cache-test';
const meta = { game: { version: 'test' } };
const FIXED_CASES = [
  { dx: 0, expectHit: true, expectTotal: 671 },
  { dx: 100, expectHit: false, expectTotal: 671 },
  { dx: 33537960, expectHit: false, expectTotal: 694 },
];

PCC.ugRouteStage689 = () => {};

let now = Date.parse('2026-12-31T23:59:59+08:00');
Date.now = () => now;

const D = Object.fromEntries(
  'species ug rewards story xp live taste evo bloc moves'
    .split(' ')
    .map(k => [k, require('../chrome/data/' + k + '.json')])
);

function cloneTables() {
  return Object.fromEntries(
    Object.entries(D).map(([k, v]) => [
      k,
      Array.isArray(v) ? v.slice() : v && typeof v === 'object' ? { ...v } : v,
    ])
  );
}

// Reset both calc (PCC) and compute (PCJ) engine caches before a cold run.
function resetBothEngines() {
  PCC.setData(cloneTables());
  PCJ.setDeadline(0);
  PCJ.setData(cloneTables());
}

function make(count = 45) {
  return {
    client640: false,
    seed: { id: 1, since: 123 },
    lastTick: now,
    dexShiny: [149],
    dexCaught: [149, 384],
    towerInput: { chapter: 100, unlocked: 101, to: null },
    tower: { top: 97, bestWeek: T.weekKey(), bestFloor: 78 },
    story: { chapter: 100, unlocked: 101, badges: ['Maître Kalos'] },
    travelTo: ['kanto', 'johto', 'hoenn', 'sinnoh', 'unova', 'kalos'],
    ugGoal: 'mega',
    ugStart: 150,
    eventTeams: {},
    under: {
      day: PCP.ugDate(),
      sent: 10,
      used: { m2: true, m3: true },
      regionBlocked: [],
      seqKnown252: true,
      seq: 54,
      slots: [],
      extra: 3,
      best: 330,
      next: ['dark', 'frozen', 'galleries', 'volcanic'],
      plateOpen: true,
      plateRemaining252: 5,
    },
    mons: Array.from({ length: count }, (_, j) => ({
      u: 'm' + j,
      i: 1 + (j * 317) % 721,
      l: 90 + (j % 10),
      r: 3 + (j % 3),
      s: j % 2 === 0,
      x: 0,
      w: 'box',
      b: [],
    })),
  };
}

function makeHarness(initialDb = {}) {
  const c = new AbortController();
  const db = structuredClone(initialDb);
  const seen = [];
  const stats = { ug: 0, created: 0, closed: 0 };
  const store = {
    async get(keys) {
      return Object.fromEntries([keys].flat().map(k => [k, structuredClone(db[k])]));
    },
    async set(patch) {
      Object.assign(db, structuredClone(patch));
    },
  };
  return {
    db,
    seen,
    stats,
    opts: {
      store,
      signal: c.signal,
      url: 'data/',
      valid: () => true,
      accept: entry => seen.push(structuredClone(entry)),
      makeWorker(file) {
        assert.equal(file, 'worker.js');
        stats.created++;
        return {
          postMessage(msg) {
            const r = structuredClone(msg);
            assert(r.deadline > now);
            stats.ug++;
            resetBothEngines();
            PCJ.setDeadline(r.deadline);
            const res = PCJ.run(r.jobs[0].job, r.snap, r.ver, { snapshot: r.snap });
            setImmediate(() => this.onmessage?.({ data: { t: 'done', res } }));
          },
          terminate() {
            stats.closed++;
          },
        };
      },
    },
  };
}

function routeView(res) {
  return {
    total: res.total,
    income: res.income,
    trips: (res.route || []).map(t => ({
      number: t.number,
      bay: t.bay,
      wave: t.wave,
      b: t.b,
      team: t.team,
      start: t.start,
      floor: t.conditional252?.floor ?? t.floor,
      koFloor: t.koFloor,
      cleared: t.cleared,
      seconds: t.seconds,
      value: t.value,
      direct: t.direct,
      legend: t.legend,
      mega: t.mega,
      expectedGeodes: t.expectedGeodes,
    })),
  };
}

function coldFixedRoute(snap, at, tag) {
  const prev = now;
  now = at;
  try {
    resetBothEngines();
    return PCJ.run({ k: 'ugday', fixed252: true, routeOnly: true }, snap, tag);
  } finally {
    now = prev;
  }
}

function withM8Xp(live, dx) {
  const next = structuredClone(live);
  const mon = next.mons.find(m => m.u === 'm8');
  assert(mon, 'synthetic roster must include m8');
  mon.x = dx;
  return next;
}

(async () => {
  // 1. Overnight preparation before daily reset (2026-12-31 23:59:59+08:00).
  now = Date.parse('2026-12-31T23:59:59+08:00');
  const save = make(45);
  const m8Start = save.mons.find(m => m.u === 'm8');
  assert.equal(m8Start.l, 98);
  assert.equal(m8Start.x, 0);
  const saveCopy = structuredClone(save);

  const target = I.nextRoute689(save, 'standard', true, ver);
  assert(target, 'overnight fixed underground target must be scheduled');

  const overnight = makeHarness();
  const prepStatus = await I.prepareRoute418(target, overnight.opts);
  assert.equal(prepStatus, true);
  assert.equal(overnight.stats.ug, 1);
  assert.equal(overnight.stats.created, overnight.stats.closed);
  assert.deepEqual(save, saveCopy, 'overnight preparation must not mutate save');

  const morningRecord = overnight.db.pcpMorningUg026;
  assert(morningRecord?.entry?.res, 'overnight preparation must persist pcpMorningUg026');
  assert.equal(morningRecord.entry.res.total, 671, 'baseline overnight route total must be 671');

  const liveBase = {
    ...structuredClone(save),
    under: {
      ...structuredClone(save.under),
      day: PCP.ugDate(target.reset),
      sent: 0,
      used: {},
    },
    lastTick: target.reset + 1000,
  };

  // 2. Real morning cache retrieval via PCPIdle416.prepareRoute418 + cold parity.
  const coldByDx = new Map();
  for (const { dx, expectHit, expectTotal } of FIXED_CASES) {
    now = target.reset + 1000;
    const snap = withM8Xp(liveBase, dx);
    const m8 = snap.mons.find(m => m.u === 'm8');
    assert.equal(m8.l, m8Start.l, `m8 must stay at level ${m8Start.l} for x=${dx}`);

    const cold = coldFixedRoute(snap, target.reset, `${ver}-cold-${dx}`);
    assert.equal(cold.total, expectTotal, `cold route total mismatch for x=${dx}`);
    coldByDx.set(dx, cold);

    const morning = makeHarness({ pcpMorningUg026: morningRecord });
    const item = I.route418(snap, PCP.ugRoster(snap), 'standard', true, ver);
    assert(item, `morning lookup item must exist for x=${dx}`);

    const status = await I.prepareRoute418(item, morning.opts);
    const served = morning.seen.at(-1)?.res;
    assert(served, `prepareRoute418 must accept a route for x=${dx}`);

    if (expectHit) {
      assert.equal(status, 'hit', `m8 x=${dx} must reuse morning cache`);
      assert.equal(morning.stats.ug, 0, `m8 x=${dx} must not rerun worker`);
    } else {
      assert.equal(status, true, `m8 x=${dx} must reject stale morning cache and recalculate`);
      assert.equal(morning.stats.ug, 1, `m8 x=${dx} must run worker once to recalculate`);
      assert(morning.db.pcpRoute176v026?.entry?.res, 'recalculated route must be stored');
      assert.equal(morning.db.pcpRoute176v026.entry.res.total, expectTotal);
      assert.equal(await I.prepareRoute418(item, morning.opts), 'hit', 'freshly computed 694 route must be reusable');
      assert.equal(morning.stats.ug, 1, 'second lookup for recalculated route must hit cache');
    }

    assert.equal(morning.stats.created, morning.stats.closed);
    assert.equal(served.total, expectTotal, `served route total mismatch for x=${dx}`);
    assert.deepEqual(routeView(served), routeView(cold), `served route must match cold calculation for x=${dx}`);
  }

  // 3. Real panel cache lookup via PCP_CACHE.schedule against stored morning cache.
  assert.equal(typeof storageChanged, 'function');
  storageChanged({ pcpRoute176v026: { newValue: null }, pcpMorningUg026: { newValue: morningRecord } }, 'local');
  for (const { dx, expectHit, expectTotal } of FIXED_CASES) {
    now = target.reset + 1000;
    const snap = withM8Xp(liveBase, dx);
    cache.byKey = {};
    cache.byTag = {};
    dispatched.length = 0;

    const job = { k: 'ugday', fixed252: true, routeOnly: true };
    const info = cache.schedule(snap, null, meta, ver, { jobs: [job], force: true });
    cache.stop();

    const cold = coldByDx.get(dx);
    if (expectHit) {
      assert.equal(info.need, 0, `panel cache must hit for m8 x=${dx}`);
      assert.equal(dispatched.length, 0, `panel cache must not dispatch worker for m8 x=${dx}`);
      const cached = cache.getTag('ugday', PCP.ugRoster(snap));
      assert(cached?.res, `panel cache must expose ugday entry for m8 x=${dx}`);
      assert.equal(cached.res.total, expectTotal);
      assert.deepEqual(routeView(cached.res), routeView(cold));
    } else {
      assert.equal(info.need, 1, `panel cache must reject stale 671 route for m8 x=${dx}`);
      assert.equal(dispatched.length, 1, `panel cache must dispatch recalculation for m8 x=${dx}`);
      const sentJob = dispatched[0].jobs[0].job;
      assert.equal(sentJob.warm, undefined, 'stale morning route must not be forwarded as warm seed');
      resetBothEngines();
      const workerRes = PCJ.run(sentJob, dispatched[0].snap, dispatched[0].ver);
      assert.equal(workerRes.total, expectTotal);
      assert.deepEqual(routeView(workerRes), routeView(cold));
    }
  }
  storageChanged({ pcpMorningUg026: { newValue: null } }, 'local');

  // 4. Solver warm/in-memory cache consistency across 0 -> 100 -> 33537960.
  now = target.reset;
  resetBothEngines();
  const mem0 = PCJ.run({ k: 'ugday', fixed252: true, routeOnly: true }, withM8Xp(liveBase, 0), ver);
  assert.equal(mem0.total, 671);
  assert.deepEqual(routeView(mem0), routeView(coldByDx.get(0)));

  const mem100 = PCJ.run({ k: 'ugday', fixed252: true, routeOnly: true }, withM8Xp(liveBase, 100), ver);
  assert.equal(mem100.total, 671);
  assert.deepEqual(routeView(mem100), routeView(coldByDx.get(100)));

  const memCross = PCJ.run({ k: 'ugday', fixed252: true, routeOnly: true }, withM8Xp(liveBase, 33537960), ver);
  assert.equal(memCross.total, 694, 'in-memory solver cache must reject stale 671 after m8 XP threshold');
  assert.deepEqual(routeView(memCross), routeView(coldByDx.get(33537960)));

  const warmCross = PCJ.run(
    { k: 'ugday', fixed252: true, routeOnly: true, warm: morningRecord.entry.res },
    withM8Xp(liveBase, 33537960),
    ver + '-warm'
  );
  assert.equal(warmCross.total, 694, 'warm route seed must be rejected after m8 XP threshold');
  assert.deepEqual(routeView(warmCross), routeView(coldByDx.get(33537960)));

  console.log(
    'PASS ug664 night cache XP threshold: 0/+100 reuse 671, m8 Lv98 x=33537960 rejects stale cache and computes 694 (idle, panel, solver & dual-engine cold parity)'
  );
})().catch(err => {
  console.error(err);
  process.exitCode = 1;
});
