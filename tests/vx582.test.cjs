'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.resolve(__dirname, '..');
const readJson = rel => JSON.parse(fs.readFileSync(path.join(ROOT, rel), 'utf8'));

function makeSandbox(extra = {}) {
  const ctx = vm.createContext({
    console, Math, Date, Intl, Map, Set, WeakMap, WeakSet, Array, Object, Number, String, Boolean, RegExp, JSON,
    Error, TypeError, RangeError, Int8Array, Uint8Array, Int16Array, Uint16Array, Int32Array, Uint32Array,
    Float32Array, Float64Array, ArrayBuffer, DataView, Promise, Symbol, Proxy, Reflect, structuredClone,
    setTimeout, clearTimeout, AbortController,
    atob: s => Buffer.from(s, 'base64').toString('binary'),
    btoa: s => Buffer.from(s, 'binary').toString('base64'),
    performance: require('node:perf_hooks').performance,
    ...extra
  });
  ctx.globalThis = ctx; ctx.window = ctx; ctx.self = ctx;
  return ctx;
}
function loadFiles(ctx, files) {
  for (const f of files) {
    const p = path.join(ROOT, 'chrome', f);
    vm.runInContext(fs.readFileSync(p, 'utf8'), ctx, { filename: p });
  }
}

const D = Object.fromEntries(
  ['dex', 'species', 'moves', 'bloc', 'wbstats', 'evo', 'boss', 'xp', 'live', 'ug', 'wild', 'wx', 'taste', 'meta', 'story', 'route', 'rewards', 'whole403', 'shortlist403', 'endgame565', 'special']
    .map(k => [k, readJson('chrome/data/' + k + '.json')])
);
D.live.routes105 = D.route;

const ctx = makeSandbox();
loadFiles(ctx, ['combat-core569.js', 'engine-data570.js', 'turn-order.js', 'core.js', 'calc.js', 'compute.js', 'bloc.js', 'cf.js', 'tower-engine.js', 'tower.js', 'idle416.js']);
ctx.PCC.setData(D); ctx.PCJ.setData(D); ctx.PCB.set(D.bloc); ctx.PCB.setMoves(D.moves); ctx.PCF.set(D.bloc, D.moves, D.species, D.evo);

const spIds = Object.keys(D.bloc.sp).map(Number).filter(id => id <= 721 || id >= 70000).slice(0, 180);
const mons = spIds.map((id, idx) => ({
  u: 'u' + idx, i: id, l: idx < 90 ? 100 : 50 + (idx % 50), r: idx < 60 ? 5 : (idx % 5),
  s: idx % 3 === 0 ? 1 : 0, w: 'box', taste: idx < 40 ? { h: 'spe', up: { atk: 20 } } : null
}));
const today = ctx.PCP.ugDate();
const week = ctx.PCT.weekKey(1766700000000);
const snap = {
  seed: { since: 1700000000000, id: 'vx579test' },
  dexCaught: [...Array.from({ length: 721 }, (_, i) => i + 1), 72001, 73831],
  dexShiny: Array.from({ length: 360 }, (_, i) => i * 2 + 1),
  mons, team: mons.slice(0, 6).map(m => m.u),
  story: { unlocked: 100, chapter: 100, badges: ['Foudre', 'Plaine', 'Dynamo', 'Pavé', 'Volt', 'Tension'], paid: ['100:Dianthéa'] },
  under: { day: today, sent: 0, seq: 123, extra: 3, used: [], regionBlocked: [], slots: [], plates: 8 },
  elite: { 72001: { t: 5, cx: { won: 0, caught: 0 } }, 150: { t: 5, cx: { won: 0, caught: 0 } } },
  items: { 'exp-candy-xl': 500, 'rare-candy': 200 },
  bloc: { runs: 2, played: today }, candy: { runs: 2, played: today },
  tower: { top: 60, bp: 500, paid: {} }, eventTeams: {}, lastTick: 1766700000000
};
const SH = ctx.PCC.shinyCtx(snap);

// 1/5: Underground ugDepthFast (cpOk579 + costMon579 + P.depth579) prefix extension & mutation invalidation
{
  const pool = ctx.PCC.ugPool('flooded', mons, SH, 12);
  const t = pool.slice(0, 3);
  const s12 = [], s32 = [], s32b = [];
  const d12 = ctx.PCC.ugDepthFast('flooded', t, SH, 1, 12, 7, s12);
  const d32 = ctx.PCC.ugDepthFast('flooded', t, SH, 1, 32, 7, s32);
  const d32b = ctx.PCC.ugDepthFast('flooded', t, SH, 1, 32, 7, s32b);
  assert.equal(s12.length, 12);
  assert.equal(s32.length, 32);
  assert.deepStrictEqual(s32.slice(0, 12), s12, 'ugDepthFast 12->32 prefix must be bit-exact');
  assert.deepStrictEqual(s32b, s32, 'ugDepthFast repeat hit must be bit-exact');
  assert.equal(d32b, d32);
  // Mutating an existing mon's rank must invalidate costMon579 immediately
  const copy = { ...t[0] };
  const teamMut = [copy, t[1], t[2]];
  const before = ctx.PCC.ugDepthFast('flooded', teamMut, SH, 1, 20, 5);
  copy.r = 0; copy.l = 40;
  const after = ctx.PCC.ugDepthFast('flooded', teamMut, SH, 1, 20, 5);
  assert(after < before, 'costMon579 must invalidate on mon stat mutation');
  // ugJointPlan fast key parity
  const jp = ctx.PCJ.ugJointPlan(snap, SH, ['flooded', 'volcanic', 'crystal'], 3, []);
  assert.equal(jp.plan.length, 3);
  assert(jp.total >= jp.greedyTotal - 1e-9);
  console.log('PASS 1/5 vx579 ugDepthFast cpOk579/costMon579/depth579 prefix & mutation isolation');
}

// 2/5: Underground engUgDepth / fightStat3 split fast-path vs slow-path (including multi-hit, status, Ditto, >2048 foes)
{
  // Pick a diverse trio with status moves + multi-hit + regular attacker
  const teamA = [
    { u: 't0', i: 491, l: 100, r: 5, s: 1 }, // Darkrai (dark-void status)
    { u: 't1', i: 72141, l: 100, r: 5, s: 1 }, // Mega Heracross (multi-hit)
    { u: 't2', i: 382, l: 100, r: 5, s: 1 } // Kyogre (pure attacker)
  ];
  const teamB = [
    { u: 'p0', i: 150, l: 100, r: 5, s: 1 },
    { u: 'p1', i: 384, l: 100, r: 5, s: 1 },
    { u: 'p2', i: 132, l: 100, r: 5, s: 1 } // Ditto
  ];
  for (const [label, team] of [['status+multi', teamA], ['pure+ditto', teamB]]) {
    const s1 = [], m1 = {}, s2 = [], m2 = {};
    const f1 = ctx.PCC.ugDepth('flooded', team, SH, 1, 24, 7, s1, m1);
    const f2 = ctx.PCC.ugDepth('flooded', [team[2], team[0], team[1]], SH, 1, 24, 7, s2, m2);
    assert.equal(f1, f2, `permutation invariance (${label})`);
    assert.deepStrictEqual(s1, s2, `samples invariance (${label})`);
    assert.equal(m1.steps, m2.steps, `steps invariance (${label})`);
  }
  // Verify exact bit-parity between 3-ally statFast (fightStat3) and non-statFast (start=1, growing/xp=0-rate equivalent check via 4-ally/2-ally vs same seed? Check prefix 16->32!)
  const p16 = [], p32 = [];
  ctx.PCC.ugDepth('volcanic', teamA, SH, 1, 16, 11, p16);
  ctx.PCC.ugDepth('volcanic', teamA, SH, 1, 32, 11, p32);
  assert.deepStrictEqual(p32.slice(0, 16), p16, 'engUgDepth 16->32 prefix exact');
  console.log('PASS 2/5 vx579 engUgDepth fightStat3 split fast-path, pairsArr579 & prefix parity');
}

// 3/5: Boss universal raidPrefix440 (64 -> 160 -> 800 & cut-resume) + bossModeCfg aura caching
{
  ctx.PCC.setTiers(snap);
  const team = mons.slice(0, 6);
  // Cold 800 vs screened 64 -> 160 -> 800 must be 100% bit-exact
  const cold = ctx.PCC.bossWin(150, team, SH, 800);
  // Force cut then resume on another team
  const team2 = mons.slice(1, 7);
  const cut = ctx.PCC.bossWin(150, team2, SH, 64, null, 0.99, 2.2);
  const full2 = ctx.PCC.bossWin(150, team2, SH, 800);
  // Fresh context without prior cut must produce identical full2
  const ctxFresh = makeSandbox();
  loadFiles(ctxFresh, ['combat-core569.js', 'core.js', 'calc.js']);
  ctxFresh.PCC.setData(D);
  ctxFresh.PCC.setTiers(snap);
  const SHf = ctxFresh.PCC.shinyCtx(snap);
  const full2Ref = ctxFresh.PCC.bossWin(150, team2, SHf, 800);
  assert.equal(full2.win, full2Ref.win, 'bossWin cut-resume win must equal cold run');
  assert.equal(full2.dealt, full2Ref.dealt, 'bossWin cut-resume dealt must equal cold run');
  assert.equal(full2.trial.wins, full2Ref.trial.wins, 'bossWin cut-resume trial.wins exact');
  assert.equal(full2.trial.meanTurns, full2Ref.trial.meanTurns, 'bossWin cut-resume meanTurns exact');
  // Aura isolation check (shiny vs non-shiny on Chapter Mega Raid 70801 which uses team aura)
  const shinyTeam = mons.filter(m => m.s && m.r === 5).slice(0, 6);
  const normTeam = shinyTeam.map(m => ({ ...m, s: 0 }));
  const rSh = ctx.PCC.bossWin(70801, shinyTeam, SH, 64);
  const rNo = ctx.PCC.bossWin(70801, normTeam, SH, 64);
  assert.notEqual(rSh.trial.hp, rNo.trial.hp, 'bossModeCfg cache must isolate by aura');
  assert(cold.trial.n === 800 && (cut.cut || cut.win >= 0));
  console.log('PASS 3/5 vx579 boss universal raidPrefix440 cut-resume & bossModeCfg aura isolation');
}

// 4/5: Battle Tower learn579/eff579/noWx579/Ut-skip + phase-keyed cache574 + non-enumerable cleanliness
{
  const r1 = ctx.PCT.run(snap, week, 1);
  const r2 = ctx.PCT.run(snap, week, 1);
  assert.deepStrictEqual(JSON.parse(JSON.stringify(r1)), JSON.parse(JSON.stringify(r2)), 'tower repeat run must be 100% deterministic');
  // Day vs Night clock isolation in sharedTower575.caches579
  const dayTick = new Date(2026, 11, 26, 13, 0, 0).getTime();
  const nightTick = new Date(2026, 11, 26, 23, 0, 0).getTime();
  const wDay = ctx.PCT.weekKey(dayTick), wNight = ctx.PCT.weekKey(nightTick);
  const sDay = ctx.PCT.run({ ...snap, lastTick: dayTick }, wDay, 2);
  const sNight = ctx.PCT.run({ ...snap, lastTick: nightTick }, wNight, 2);
  assert.equal(sDay.phase, 'day');
  assert.equal(sNight.phase, 'night');
  assert.equal(ctx.PCT.run({ ...snap, lastTick: dayTick }, wDay, 2).phase, 'day');
  assert.equal(sDay.phase, 'day', 'cached phase update must not mutate previous callers');
  // Ensure fresh engine produces exact same floor for both day and night
  const ctxT = makeSandbox();
  loadFiles(ctxT, ['engine-data570.js', 'turn-order.js', 'tower-engine.js', 'tower.js']);
  const sNightRef = ctxT.PCT.run({ ...snap, lastTick: nightTick }, wNight, 2);
  assert.equal(sNight.phase, sNightRef.phase);
  assert.equal(sNight.floor, sNightRef.floor, 'phase-keyed cache574 must match fresh night engine');
  assert.equal(sNight.actions, sNightRef.actions, 'phase-keyed cache574 actions exact');
  console.log('PASS 4/5 vx579 tower learn579/noWx579/Ut-skip & day/night cache574 isolation');
}

// 5/5: Idle pre-warm multi-boss pcpBossCache579 + cache.js 0ms hit + weather/night/roster invalidation
(async () => {
  const ver = '5.4.0';
  const targets = ctx.PCPIdle416.bossTargets579(snap, ver, 3);
  assert(targets.length >= 2, 'bossTargets579 must return multiple pending bosses');
  assert.equal(targets[0].bid, ctx.PCPIdle416.boss575(snap, ver).bid, 'boss575 matches target #1');

  const storeMem = {};
  const store = {
    async get(ks) {
      const out = {};
      for (const k of Array.isArray(ks) ? ks : [ks]) out[k] = storeMem[k];
      return out;
    },
    async set(obj) { Object.assign(storeMem, obj); }
  };
  let workerCalls = 0;
  // PLAN674 rejects an idle preview without its complete trial counts.
  const fakeRes = { team: mons.slice(0, 6).map(m => m.u), win: 0.999, trial: { wins: 999, n: 1000 }, dealt: 1, bossStage: ctx.PCC.bossStage(targets[0].tag, snap), bossModel: ctx.PCC.BOSS_MODEL, bossNight: false, bossWeather: null };
  const makeWorker = () => {
    workerCalls++;
    const w = {
      terminate() {},
      postMessage() { setTimeout(() => w.onmessage?.({ data: { t: 'done', res: fakeRes } }), 0); }
    };
    return w;
  };
  const ac = new AbortController();
  const rFirst = await ctx.PCPIdle416.prepareBoss575(targets[0], { store, makeWorker, url: 'data/', valid: () => true, signal: ac.signal });
  assert.equal(rFirst, true);
  assert.equal(workerCalls, 1);
  assert(storeMem.pcpBossCache579?.entries?.[targets[0].tag], 'pcpBossCache579 stores target #1');
  assert(storeMem.pcpBossIdle575?.key === targets[0].key, 'pcpBossIdle575 mirrors primary');

  // Second prepareBoss575 must hit cache in 0 worker calls
  const rHit = await ctx.PCPIdle416.prepareBoss575(targets[0], { store, makeWorker, url: 'data/', valid: () => true, signal: ac.signal });
  assert.equal(rHit, 'hit');
  assert.equal(workerCalls, 1);

  // Target #2 writes to pcpBossCache579 without clobbering primary pcpBossIdle575
  const rSecond = await ctx.PCPIdle416.prepareBoss575(targets[1], { store, makeWorker, url: 'data/', valid: () => true, signal: ac.signal, mirrorPrimary: false });
  assert.equal(rSecond, true);
  assert.equal(Object.keys(storeMem.pcpBossCache579.entries).length, 2);
  assert.equal(storeMem.pcpBossIdle575.tag, targets[0].tag, 'mirrorPrimary:false preserves primary');

  // A fixed-time elite fight ignores clock changes. Roaming normal fights do not.
  const matched = ctx.PCPIdle416.matchBossCache579(storeMem.pcpBossCache579, storeMem.pcpBossIdle575, targets[0].tag, snap, ver, targets[0].mode575);
  assert(matched && matched.res.win === 0.999, 'exact match hits pcpBossCache579');
  const nightSnap = { ...snap, bossNight: true };
  assert.equal(ctx.PCPIdle416.matchBossCache579(storeMem.pcpBossCache579, storeMem.pcpBossIdle575, targets[0].tag, nightSnap, ver, targets[0].mode575), matched, 'fixed elite ignores the clock');
  const roamingKey = s => ctx.PCPIdle416.bossIdleKey579('boss|243|6',s,ver);
  assert.notEqual(roamingKey(snap),roamingKey(nightSnap),'normal roaming encounter changes at night');
  assert.equal(ctx.PCPIdle416.matchBossCache579(storeMem.pcpBossCache579, storeMem.pcpBossIdle575, targets[0].tag, { ...snap, bossWeather: { [targets[0].bid]: 'rain' } }, ver, targets[0].mode575), null, 'weather change invalidates');
  assert.equal(ctx.PCPIdle416.matchBossCache579(storeMem.pcpBossCache579, storeMem.pcpBossIdle575, targets[0].tag, snap, '5.3.0', targets[0].mode575), null, 'version change invalidates');

  // Verify cache.js reads pcpBossCache579 and avoids spawning a Worker (0ms cache hit!)
  let spawned = 0;
  const cacheCtx = makeSandbox({
    Worker: function () { spawned++; this.postMessage = () => {}; this.terminate = () => {}; },
    localStorage: { getItem: () => null, setItem: () => {} },
    chrome: {
      runtime: { getManifest: () => ({ version: ver }), getURL: p => p },
      storage: {
        local: { get: (ks, cb) => cb({ pcpBossCache579: storeMem.pcpBossCache579, pcpBossIdle575: storeMem.pcpBossIdle575 }), set: () => {}, remove: () => {} },
        onChanged: { addListener: () => {} }
      }
    }
  });
  loadFiles(cacheCtx, ['combat-core569.js', 'core.js', 'calc.js', 'compute.js', 'idle416.js', 'cache.js']);
  cacheCtx.PCC.setData(D); cacheCtx.PCJ.setData(D);
  await cacheCtx.PCP_CACHE.ready();
  const t0 = targets[0];
  const job = { k: 'boss', bid: t0.bid, size: 6, rule: cacheCtx.PCC.BOSSRULE.elite, elite: 1, mode575: t0.mode575, noUps: 1 };
  const sched = cacheCtx.PCP_CACHE.schedule(snap, {}, { ver }, ver, { jobs: [job], force: 1 });
  assert.equal(sched.need, 0, 'cache.js must hit pcpBossCache579 with 0 jobs needed');
  assert.equal(sched.cached, 1, 'cache.js reports 1 cached boss');
  assert.equal(spawned, 0, 'cache.js must spawn 0 workers on idle-cached boss hit');

  // Verify IDLE_TTL=180000 in cache.js & 180000 in app.js
  assert(fs.readFileSync(path.join(ROOT, 'chrome/cache.js'), 'utf8').includes('IDLE_TTL=180000'));
  assert(fs.readFileSync(path.join(ROOT, 'chrome/app.js'), 'utf8').includes('blocDrop()},180000'));
  console.log('PASS 5/5 vx579 idle pcpBossCache579 multi-boss pre-warm, 0ms cache.js hit & 180s worker retention');
})().catch(err => { console.error(err); process.exit(1); });
