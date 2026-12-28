'use strict';
// VX583 Overnight & AFK Computational Load A/B Benchmark (offline synthetic 800-mon save).
// Measures real save-worker CPU, watch/poll cadence, wild encounter sim work,
// panelGate123 storage writes, hud-health paints, and 8-hour idleQueue416 worker launches.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const cp = require('node:child_process');
const vm = require('node:vm');

const ROOT = path.resolve(__dirname, '..');
const BASE_REF = process.argv[2] || 'origin/main';

function readSource(file, useBase) {
  if (!useBase) return fs.readFileSync(path.join(ROOT, file), 'utf8');
  return cp.execFileSync('git', ['show', BASE_REF + ':' + file], {
    cwd: ROOT,
    encoding: 'utf8',
    maxBuffer: 16e6
  });
}

const DATA = Object.fromEntries(
  ['live', 'species', 'wx', 'xp', 'wild'].map(n => [
    'data/' + n + '.json',
    JSON.parse(fs.readFileSync(path.join(ROOT, 'chrome/data/' + n + '.json'), 'utf8'))
  ])
);

const START_NOW = Date.UTC(2026, 11, 26, 15, 0, 0); // 23:00 Beijing time (overnight)

function buildBaseSave(count = 800) {
  const ch = DATA['data/wild.json'].ch.find(c => c.i === 83) || DATA['data/wild.json'].ch[0];
  const routeName = ch.routes[0].nm;
  const nodes = Array.from({ length: 40 }, () => ({ name: routeName, type: 'wild' }));
  return {
    fmt: 2,
    trainer: { id: 72, since: 33000 },
    stats: { battles: 1000 },
    wildN: 5000,
    team: [1, 2, 3, 4, 5, 6],
    updatedAt: START_NOW,
    money: 500000,
    items: Object.fromEntries(Array.from({ length: 80 }, (_, k) => ['item-' + k, k + 1])),
    adv: {
      chapter: ch.i,
      unlocked: 101,
      gifts: {},
      badges: ['Maître Kalos'],
      nodes,
      node: 0
    },
    mz: {
      r: ['kanto', 'johto', 'hoenn', 'sinnoh', 'unova', 'kalos'],
      w: ['box', 'team'],
      dx: 1,
      m: Array.from({ length: count }, (_, i) => [
        i + 1,
        (i % 640) + 1,
        i < 6 ? 72 : 55,
        100 + i,
        i % 6,
        i < 6 ? 1 : 0,
        null,
        { rank: i % 5, shiny: i % 9 === 0, fav: i % 73 === 0, taste: { n: 1, h: 'atk' }, ivs: { hp: 27, atk: 25 } }
      ])
    },
    dex: Object.fromEntries(Array.from({ length: 640 }, (_, i) => [i + 1, [1, 0, 1, i % 9 === 0]])),
    candy: { run: { mons: [{ src: 4 }] } },
    pension: { mons: [{ mon: { id: 81, uid: count + 1 }, candy: 3 }] },
    under: { slots: [{ mons: [{ uid: count + 2, id: 19, level: 100 }] }] }
  };
}

function makeWorkerEnv(useBase, clockRef) {
  let reply = null;
  let upcomingCalls = 0;
  let upcomingSteps = 0;
  const scope = {
    Math,
    JSON,
    Array,
    Object,
    Number,
    String,
    Map,
    Set,
    postMessage: m => { reply = m; },
    __PCP_BASE: ''
  };
  const FakeDate = class extends Date {
    constructor(...args) {
      if (args.length) super(...args);
      else super(clockRef.now);
    }
    static now() { return clockRef.now; }
  };
  const fakeFetch = async url => ({ ok: true, json: async () => DATA[url] });
  for (const f of ['chrome/combat-core569.js', 'chrome/core.js', 'chrome/calc.js', 'chrome/save-worker.js']) {
    const src = readSource(f, useBase);
    new Function('self', 'globalThis', 'fetch', 'Date', src)(scope, scope, fakeFetch, FakeDate);
  }
  const origUp = scope.PCP.upcomingWildNodes;
  scope.PCP.upcomingWildNodes = function (...args) {
    upcomingCalls++;
    upcomingSteps += Number(args[8] || 0);
    return origUp.apply(this, args);
  };
  const handler = scope.__pcpCreateSaveProcessor(scope);
  return {
    scope,
    stats: () => ({ upcomingCalls, upcomingSteps }),
    resetStats: () => { upcomingCalls = 0; upcomingSteps = 0; },
    async run(job) {
      reply = null;
      await handler({ data: job });
      assert.ok(reply && reply.type === 'result', 'worker result expected: ' + JSON.stringify(reply?.message));
      return reply;
    }
  };
}

function extractWatchCadence(useBase) {
  const gameSrc = readSource('chrome/game.js', useBase);
  const hasDeepIdle = gameSrc.includes('isDeepIdle583');
  const m = gameSrc.match(/function syncWatch\(\)\{[\s\S]*?\n\}/);
  assert.ok(m, 'syncWatch not found');
  return { hasDeepIdle, syncWatchSrc: m[0], gameSrc };
}

function measureWatchPeriod(useBase, scenario) {
  const { gameSrc } = extractWatchCadence(useBase);
  if (!gameSrc.includes('isDeepIdle583')) {
    // Baseline 5.5.0 exact formula from syncWatch():
    // pureAFK && !wildLockOn ? 5000 : lite && !pureAFK && !watchBusy516() ? 2500 : 1000
    if (scenario.pureAFK && !scenario.wildLockOn) return 5000;
    const busy = scenario.panelActive || scenario.wildLockOn || scenario.autoReset || scenario.pilotActive;
    if (scenario.lite && !scenario.pureAFK && !busy) return 2500;
    return 1000;
  }
  // Extract actual syncWatch + deepIdle helper from game.js via VM
  const start = gameSrc.indexOf('const monoNow583=');
  const end = gameSrc.indexOf('// Visuals and speculative work can yield.', start);
  assert.ok(start > 0 && end > start, 'VX583 watch block not found');
  let chosen = 0;
  const FakeDate = class extends Date {
    constructor(...args) { if (args.length) super(...args); else super(scenario.now); }
    static now() { return scenario.now; }
  };
  const ctx = {
    Date: FakeDate,
    CustomEvent: class { constructor(type, init) { this.type = type; this.detail = init?.detail; } },
    watchTimer: 0,
    watchPeriod: 0,
    performance: { now: () => scenario.now },
    Math, Number, Object, Array, Set, Map,
    dead: () => false,
    paused: false,
    pureAFK: !!scenario.pureAFK,
    economy110: !!scenario.economy110,
    saving110: () => !!(scenario.pureAFK || scenario.economy110),
    panelActive: !!scenario.panelActive,
    AUTO: { who: scenario.autoWho || '', until: 0, serial: 1 },
    roamJob222: null,
    wildFastTimer: scenario.wildFastTimer ? 1 : 0,
    wildNav: false,
    wildPending84: false,
    hunt: null,
    huntBusy: false,
    travelling: false,
    wildLock: scenario.wildLockOn ? { at: scenario.wildLockAt || 5600, ci: 83, nm: 'Route 1' } : null,
    wildLockRec: scenario.wildLockOn ? {
      status: scenario.wildStatus || 'free',
      left: scenario.wildLeft ?? 600,
      wait: scenario.wildWait ?? 580
    } : null,
    wildPace: { ms: 2500, at: scenario.now },
    wildData: { ch: [{ i: 83, routes: [{ nm: 'Route 1' }] }] },
    wlFindCh: () => ({ i: 83, routes: [{ nm: 'Route 1' }] }),
    WL_MARGIN: 12,
    PCP: { wildMaxEntry: () => 20 },
    saveSnapshot: { wildN: 5000, rst: { battleShiny: !!scenario.battleShiny }, story: { pending: false } },
    saveObject: { adv: { zone: scenario.bossZone ? { id: 150 } : null } },
    pilot7: scenario.pilotActive ? {
      on: true,
      night301: !!scenario.night301,
      end: scenario.now + 7 * 3600000,
      nextMap: scenario.now + 120000,
      plan: { task: 'home', until: scenario.now + 1200000 }
    } : null,
    tabOwner: { leave() {}, tick: () => true, blocked: false },
    window: {
      __pcpWildLockOn: () => !!scenario.wildLockOn,
      __pcpAutoResetState: () => ({ on: !!scenario.autoReset }),
      __pcpStoneTravel105: () => false,
      __pcpFlow108: { waiting: () => false },
      __pcpScheduled110: () => !!scenario.pilotActive,
      addEventListener() {},
      dispatchEvent() {}
    },
    globalThis: { __pcpCasinoHold164: () => false },
    document: {
      hidden: false,
      documentElement: {
        hasAttribute: a => a === 'data-pcp-quiet' ? !!scenario.lite : false,
        toggleAttribute() {}
      },
      getElementById: () => null,
      querySelector: () => null
    },
    candyOwns166: () => false,
    casinoBatch164: () => null,
    wildDomGuard207: () => !!scenario.battleShiny,
    automation212: {
      stop() {},
      start(_k, ms) { chosen = ms; return 1; }
    },
    watchTick() {}
  };
  ctx.globalThis = ctx;
  const bindings657 = gameSrc.indexOf('pilotState657=()=>pilot7;');
  const watch657 = bindings657 < 0 ? '' : gameSrc.slice(bindings657,gameSrc.indexOf('function roamOwner222(',bindings657));
  const snippet = gameSrc.slice(start, end) + watch657;
  vm.runInNewContext(snippet + '\nlastUserInput583=' + (scenario.now - (scenario.idleMs || 0)) + ';syncWatch();', ctx);
  return chosen;
}

// Simulate 8 hours of idleQueue416 with periodic level-ups & hourly ticks
function simulateIdleQueue8Hours(useBase) {
  const idleSrc = readSource('chrome/idle416.js', useBase);
  const gameSrc = readSource('chrome/game.js', useBase);
  const clock = {
    t: START_NOW,
    seq: 0,
    timers: new Map(),
    now: () => clock.t,
    schedule(fn, ms) { const id = ++clock.seq; clock.timers.set(id, { fn, due: clock.t + ms }); return id; },
    clear(id) { clock.timers.delete(id); }
  };
  const scope = { globalThis: null, self: null, AbortController };
  scope.globalThis = scope.self = scope;
  vm.runInNewContext(idleSrc, scope);

  const hasPassGate = gameSrc.includes('idlePassDoneAt583');
  let idlePassDoneAt583 = 0;
  let workerLaunches = 0;
  let prepareScans = 0;
  let level = 72;
  const hourOf = t => Math.floor(t / 3600000);
  const allow = idleMs => {
    if (hasPassGate && idlePassDoneAt583 > 0) return false;
    return true;
  };
  const notify = status => {
    if (status === 'idle') idlePassDoneAt583 = clock.now();
  };
  const jobs = ['ugday', 'bloc', 'candy', 'raid', 'boss', 'tower', 'tower-invest', 'market'].map(kind => ({
    kind,
    prepare() {
      prepareScans++;
      const k = kind === 'market' ? kind + '|' + hourOf(clock.t) + '|' + level : kind + '|' + level;
      return { key: k };
    },
    async run() {
      workerLaunches++;
      return true;
    }
  }));
  const q = scope.PCPIdle416.create({
    now: clock.now,
    schedule: clock.schedule,
    clear: clock.clear,
    allow,
    snapshot: () => ({ cycle: 'owner|2026-12-26', snap: level, info: 1, program: 1, selection: 0 }),
    jobs,
    notify,
    limited: () => true
  });
  return (async () => {
    const end = START_NOW + 8 * 3600000;
    let nextLevelUp = START_NOW + 15 * 60000; // party mon levels up every 15 min
    for (let guard = 0; guard < 50000; guard++) {
      const next = [...clock.timers.entries()].sort((a, b) => a[1].due - b[1].due)[0];
      const nextEvt = Math.min(end, next ? next[1].due : end, nextLevelUp);
      if (nextEvt >= end) break;
      clock.t = nextEvt;
      if (clock.t >= nextLevelUp) {
        level++;
        nextLevelUp += 15 * 60000;
        q.changed();
      }
      if (next && next[1].due <= clock.t) {
        clock.timers.delete(next[0]);
        next[1].fn();
        await new Promise(r => setImmediate(r));
      }
    }
    q.stop();
    return { workerLaunches, prepareScans };
  })();
}

// Simulate 1-hour overnight AFK battle stream (1,440 battles @ 2.5s/battle)
async function simulateOvernightHour(useBase, mode) {
  const clockRef = { now: START_NOW };
  const worker = makeWorkerEnv(useBase, clockRef);
  const { hasDeepIdle } = extractWatchCadence(useBase);
  const owner = worker.scope.PCP.ugOwner({ seed: { id: 72, since: 33000 } });
  const gate = worker.scope.PCP.panelGate123();

  const scenario = {
    now: START_NOW + 600000,
    idleMs: 600000,
    lite: true,
    panelActive: false,
    pureAFK: mode === 'pureAFK',
    economy110: mode === 'economy110',
    wildLockOn: mode !== 'plain',
    pilotActive: mode === 'night301',
    night301: mode === 'night301',
    wildLeft: 600,
    wildWait: 580
  };
  const periodMs = measureWatchPeriod(useBase, scenario);
  const battlesPerHour = 1440; // 1 battle every 2.5s
  const stepMs = 2500;
  const save = buildBaseSave(800);

  // Pre-build 240 battle frames (representative 10 minutes) OUTSIDE timed loop so we measure pure extension CPU.
  const sampleBattles = 240; // 600 seconds (10 min)
  const scale = battlesPerHour / sampleBattles;
  const raws = [];
  for (let b = 0; b < sampleBattles; b++) {
    const battleTime = START_NOW + b * stepMs;
    save.updatedAt = battleTime;
    save.stats.battles++;
    save.wildN++;
    save.money += 180;
    save.adv.node = b % save.adv.nodes.length;
    for (let slot = 0; slot < 6; slot++) save.mz.m[slot][3] += 15;
    if (b > 0 && b % 60 === 0) save.mz.m[0][2]++;
    if (b > 0 && b % 12 === 0) save.items['item-0']++;
    raws.push(JSON.stringify(save));
  }
  let nextPollAt = START_NOW;
  let polls = 0;
  let savesParsed = 0;
  let storageWrites = 0;
  let lastBattleWritten = -1;
  let id = 0;

  // Warmup 1 initial save
  await worker.run({
    type: 'save',
    candy429: { owner, mode: 'yellow', n: 0 },
    active: !scenario.pureAFK,
    lockOnly: scenario.pureAFK,
    quiet110: true,
    needWildUp: !hasDeepIdle,
    patch123: true,
    delta174: true,
    ref566: true,
    ack123: 0,
    id: ++id,
    device: 'Android Mobile',
    pageHour221: 23,
    raw: raws[0]
  });
  worker.resetStats();

  const t0 = performance.now();
  for (let b = 0; b < sampleBattles; b++) {
    const battleTime = START_NOW + b * stepMs;
    while (nextPollAt <= battleTime) {
      clockRef.now = nextPollAt;
      polls++;
      if (lastBattleWritten !== b) {
        lastBattleWritten = b;
        savesParsed++;
        const raw = raws[b];
        const res = await worker.run({
          type: 'save',
          candy429: { owner, mode: 'yellow', n: 0 },
          active: !scenario.pureAFK,
          lockOnly: scenario.pureAFK,
          quiet110: true,
          needWildUp: !hasDeepIdle,
          patch123: true,
          delta174: true,
          ref566: true,
          ack123: id,
          id: ++id,
          device: 'Android Mobile',
          pageHour221: 23,
          raw
        });
        if (!scenario.pureAFK) {
          const deferred = hasDeepIdle
            ? gate(res.snapshot, res.calcSignature, 'prog', nextPollAt, true, 300000, true)
            : gate(res.snapshot, res.calcSignature, 'prog', nextPollAt, true);
          if (!deferred) storageWrites++;
        }
      }
      nextPollAt += periodMs;
    }
  }
  const workerCpuMs = (performance.now() - t0) * scale;
  const st = worker.stats();
  return {
    mode,
    periodMs,
    pollsPerHour: Math.round(polls * scale),
    savesParsedPerHour: Math.round(savesParsed * scale),
    storageWritesPerHour: Math.round(storageWrites * scale),
    upcomingStepsPerHour: Math.round(st.upcomingSteps * scale),
    workerCpuMsPerHour: +workerCpuMs.toFixed(2)
  };
}

// Active daytime 60-battle unfolded wild grid benchmark + bit-exact parity check
async function benchActiveDaytime(useBase, cachedWorker) {
  const clockRef = { now: START_NOW };
  const worker = cachedWorker || makeWorkerEnv(useBase, clockRef);
  const owner = worker.scope.PCP.ugOwner({ seed: { id: 72, since: 33000 } });
  const save = buildBaseSave(800);
  const raws = [];
  for (let b = 0; b < 70; b++) {
    save.updatedAt += 2500;
    save.stats.battles++;
    save.wildN++;
    save.money += 180;
    save.adv.node = b % save.adv.nodes.length;
    for (let slot = 0; slot < 6; slot++) save.mz.m[slot][3] += 15;
    raws.push(JSON.stringify(save));
  }
  const replies = [];
  let id = 0;

  const mkJob = raw => ({
    type: 'save',
    candy429: { owner, mode: 'yellow', n: 0 },
    active: true,
    lockOnly: false,
    quiet110: false,
    patch123: true,
    delta174: true,
    ref566: true,
    ack123: id,
    id: ++id,
    device: 'Desktop',
    pageHour221: 14,
    raw
  });

  // Warmup 10 battles
  for (let b = 0; b < 10; b++) await worker.run(mkJob(raws[b]));
  worker.resetStats();

  const t0 = performance.now();
  for (let b = 10; b < 70; b++) {
    const r = await worker.run(mkJob(raws[b]));
    replies.push({
      sig: r.signature,
      calcSig: r.calcSignature,
      next: r.wild?.next,
      cur: r.wild?.cur,
      up: r.wild?.up
    });
  }
  const ms = +(performance.now() - t0).toFixed(2);
  return { ms, stats: worker.stats(), replies };
}

async function main() {
  const modes = ['night301', 'economy110', 'pureAFK', 'plain'];
  console.log(`=== VX583 Overnight & AFK Benchmark: ${BASE_REF} (OLD) vs Working Tree (NEW) ===`);

  for (const mode of modes) {
    const samples = [[], []];
    let lastMeta = [null, null];
    for (let round = 0; round < 5; round++) {
      for (const idx of round % 2 ? [0, 1] : [1, 0]) {
        const res = await simulateOvernightHour(idx === 0, mode);
        lastMeta[idx] = res;
        if (round > 0) samples[idx].push(res.workerCpuMsPerHour);
      }
    }
    const med = arr => +arr.slice().sort((a, b) => a - b)[arr.length >> 1].toFixed(2);
    const oldCpu = med(samples[0]), newCpu = med(samples[1]);
    const ratio = oldCpu > 0 ? +((newCpu / oldCpu) * 100).toFixed(1) : 0;
    console.log(
      `[${mode}] period ${lastMeta[0].periodMs}→${lastMeta[1].periodMs}ms | ` +
      `polls/h ${lastMeta[0].pollsPerHour}→${lastMeta[1].pollsPerHour} | ` +
      `parses/h ${lastMeta[0].savesParsedPerHour}→${lastMeta[1].savesParsedPerHour} | ` +
      `upSims/h ${lastMeta[0].upcomingStepsPerHour}→${lastMeta[1].upcomingStepsPerHour} | ` +
      `snapWrites/h ${lastMeta[0].storageWritesPerHour}→${lastMeta[1].storageWritesPerHour} | ` +
      `CPU/h ${oldCpu}→${newCpu}ms (${ratio}%)`
    );
  }

  // 8-hour idleQueue416 worker launches
  const idleOld = await simulateIdleQueue8Hours(true);
  const idleNew = await simulateIdleQueue8Hours(false);
  console.log(
    `[idleQueue416 8h] workerLaunches ${idleOld.workerLaunches}→${idleNew.workerLaunches} ` +
    `(${((idleNew.workerLaunches / Math.max(1, idleOld.workerLaunches)) * 100).toFixed(1)}%) | ` +
    `prepareScans ${idleOld.prepareScans}→${idleNew.prepareScans}`
  );

  // Active daytime 60 battles + bit-exact parity check (clean workers per round, interleaved)
  const daySamples = [[], []];
  let dayOldRef = null, dayNewRef = null;
  for (let round = 0; round < 5; round++) {
    for (const idx of round % 2 ? [0, 1] : [1, 0]) {
      const r = await benchActiveDaytime(idx === 0, null);
      if (idx === 0) dayOldRef = r; else dayNewRef = r;
      if (round > 0) daySamples[idx].push(r.ms);
    }
  }
  assert.deepStrictEqual(dayNewRef.replies, dayOldRef.replies, 'Active daytime 60-battle output must be bit-exact identical');
  const medDay = arr => +arr.slice().sort((a, b) => a - b)[arr.length >> 1].toFixed(2);
  const dOld = medDay(daySamples[0]), dNew = medDay(daySamples[1]);
  console.log(
    `[daytime-60-battles] BIT-EXACT PASS | upSteps ${dayOldRef.stats.upcomingSteps}→${dayNewRef.stats.upcomingSteps} | ` +
    `CPU ${dOld}→${dNew}ms (${((dNew / dOld) * 100).toFixed(1)}%)`
  );
}

main().catch(err => {
  console.error(err);
  process.exitCode = 1;
});
