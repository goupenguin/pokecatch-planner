'use strict';
// VX583 Overnight & AFK 90% Computational Load Reduction — Safety & Parity Regression Suite.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.resolve(__dirname, '..');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const core = {};
core.self = core;
vm.runInNewContext(read('chrome/core.js'), core);
const DATA = Object.fromEntries(
  ['live', 'species', 'wx', 'xp', 'wild'].map(n => [
    'data/' + n + '.json',
    JSON.parse(read('chrome/data/' + n + '.json'))
  ])
);

const NIGHT_NOW = Date.UTC(2026, 11, 26, 15, 0, 0); // 23:00 Beijing
const DAY_NOW = Date.UTC(2026, 11, 26, 6, 0, 0);    // 14:00 Beijing

// Helper to run game.js's VX583 deep-idle + syncWatch block in isolation
function makeWatchHarness(overrides = {}) {
  const gameSrc = read('chrome/game.js');
  const start = gameSrc.indexOf('const monoNow583=');
  const end = gameSrc.indexOf('// Visuals and speculative work can yield.', start);
  assert.ok(start > 0 && end > start, 'VX583 syncWatch block present in chrome/game.js');
  const state = {
    now: NIGHT_NOW,
    idleMs: 600000,
    paused: false,
    pureAFK: false,
    economy110: false,
    panelActive: false,
    lite: true,
    autoWho: '',
    autoUntil: 0,
    wildFastTimer: 0,
    wildNav: false,
    hunt: null,
    huntBusy: false,
    travelling: false,
    roamJob222: null,
    battleShiny: false,
    autoReset: false,
    stoneTravel: false,
    casinoHold: false,
    bossZone: false,
    raidBattle: false,
    idle105: '',
    storyPending: false,
    modalOpen: false,
    wildLock: null,
    wildLockRec: null,
    wildPaceMs: 2500,
    pilot7: null,
    saveRawChanged: false,
    ...overrides
  };
  let period = 0;
  let offers = 0;
  const listeners = new Map();
  const events = [];
  const attrs = new Set();
  if (state.lite) attrs.add('data-pcp-quiet');
  const FakeDate = class extends Date {
    constructor(...args) { if (args.length) super(...args); else super(state.now); }
    static now() { return state.now; }
  };
  const ctx = {
    Date: FakeDate,
    CustomEvent: class { constructor(type, init) { this.type = type; this.detail = init?.detail; } },
    performance: { now: () => state.now },
    Math, Number, Object, Array, Set, Map,
    watchTimer: 0,
    watchPeriod: 0,
    dead: () => false,
    get paused() { return state.paused; },
    get pureAFK() { return state.pureAFK; },
    get economy110() { return state.economy110; },
    saving110: () => !!(state.pureAFK || state.economy110),
    get panelActive() { return state.panelActive; },
    get AUTO() { return { who: state.autoWho, until: state.autoUntil, serial: 1 }; },
    get roamJob222() { return state.roamJob222; },
    get wildFastTimer() { return state.wildFastTimer; },
    get wildNav() { return state.wildNav; },
    wildPending84: false,
    get hunt() { return state.hunt; },
    get huntBusy() { return state.huntBusy; },
    get travelling() { return state.travelling; },
    get wildLock() { return state.wildLock; },
    get wildLockRec() { return state.wildLockRec; },
    get wildPace() { return state.wildPaceMs ? { ms: state.wildPaceMs, at: state.now } : null; },
    wildData: { ch: [{ i: 83, routes: [{ nm: 'Route 1' }] }] },
    wlFindCh: () => ({ i: 83, routes: [{ nm: 'Route 1' }] }),
    WL_MARGIN: 12,
    PCP: { wildMaxEntry: () => 20, raidBattle207: core.PCP.raidBattle207 },
    get saveSnapshot() { return { wildN: 5000, rst: { battleShiny: state.battleShiny }, story: { pending: state.storyPending } }; },
    get saveObject() { return { adv: { zone: state.bossZone ? { id: 150 } : null, battle: state.raidBattle ? { raid: true } : null } }; },
    get pilot7() { return state.pilot7; },
    saveBusy: false,
    saveRaw: 'old',
    rawSave: () => (state.saveRawChanged ? 'new' : 'old'),
    offerSave: () => { offers++; return true; },
    tabOwner: { leave() {}, tick: () => true, blocked: false },
    window: {
      __pcpWildLockOn: () => !!(state.wildLock || state.hunt),
      __pcpAutoResetState: () => ({ on: state.autoReset }),
      __pcpStoneTravel105: () => state.stoneTravel,
      __pcpFlow108: { waiting: () => false },
      __pcpIdle105: () => state.idle105,
      __pcpScheduled110: () => !!state.pilot7?.on,
      addEventListener(ev, fn) { (listeners.get(ev) || listeners.set(ev, []).get(ev)).push(fn); },
      dispatchEvent(ev) { events.push(ev); }
    },
    __pcpCasinoHold164: () => state.casinoHold,
    document: {
      hidden: false,
      documentElement: {
        hasAttribute: a => attrs.has(a),
        toggleAttribute: (a, on) => { if (on) attrs.add(a); else attrs.delete(a); }
      },
      getElementById(id) {
        if (id === 'evt-pick' || id === 'modal-root') {
          const open = id === 'evt-pick' ? state.pickOpen : state.modalOpen;
          return { classList: { contains: k => k === 'open' && !!open } };
        }
        if (id === 'screen-casino') return {
          classList: { contains: k => k === 'active' && !!state.casinoActive },
          querySelector(sel) {
            assert.equal(sel, '[data-stop425]:not([style*="display: none"])');
            state.casinoQueries = (state.casinoQueries || 0) + 1;
            return state.stopVisible ? {} : null;
          }
        };
        return null;
      },
      querySelector(sel) {
        state.globalQueries = (state.globalQueries || 0) + 1;
        return state.modalOpen && sel.includes('modal-root') ||
          state.pickOpen && sel.includes('evt-pick') ||
          state.casinoActive && state.stopVisible && sel.includes('data-stop425') ? {} : null;
      }
    },
    candyOwns166: () => false,
    casinoBatch164: () => null,
    wildDomGuard207: () => state.battleShiny,
    automation212: {
      stop() {},
      start(_k, ms) { period = ms; return 1; }
    },
    watchTick() {}
  };
  ctx.globalThis = ctx;
  const bindings657 = gameSrc.indexOf('pilotState657=()=>pilot7;');
  const watch657 = bindings657 < 0 ? '' : gameSrc.slice(bindings657,gameSrc.indexOf('function roamOwner222(',bindings657));
  vm.runInNewContext(
    gameSrc.slice(start, end) + watch657 +
      '\nthis.__setInput = t => { lastUserInput583 = t; }; this.__sync = syncWatch; this.__isDeep = isDeepIdle583;',
    ctx
  );
  ctx.__setInput(state.now - state.idleMs);
  ctx.__sync();
  return {
    state,
    ctx,
    getPeriod: () => period,
    getOffers: () => offers,
    getEvents: () => events,
    sync: () => { ctx.__sync(); return period; },
    touch: () => {
      for (const fn of listeners.get('pointerdown') || []) fn({ isTrusted: true });
    }
  };
}

// 1. Cadence & all 10 real-time safety guards
{
  // Overnight unattended (no lock) -> 40s
  const h1 = makeWatchHarness({ now: NIGHT_NOW, idleMs: 600000 });
  assert.equal(h1.getPeriod(), 40000, 'overnight unattended without lock should poll at 40s');
  assert.equal(h1.ctx.window.__pcpDeepIdle583(), true);

  // Daytime unattended (>=90s) -> 15s
  const h2 = makeWatchHarness({ now: DAY_NOW, idleMs: 120000 });
  assert.equal(h2.getPeriod(), 15000, 'daytime unattended should poll at 15s');

  // Daytime active (<90s) -> 2500ms in lite, 1000ms in full
  const h3 = makeWatchHarness({ now: DAY_NOW, idleMs: 10000, lite: true });
  assert.equal(h3.getPeriod(), 2500, 'daytime active lite stays 2.5s');
  const h4 = makeWatchHarness({ now: DAY_NOW, idleMs: 10000, lite: false });
  assert.equal(h4.getPeriod(), 1000, 'daytime active full stays 1s');

  // Economy110 stays snappy for 30s after interaction, then enters 40s overnight/deep-idle
  const h5a = makeWatchHarness({ now: DAY_NOW, idleMs: 1000, economy110: true });
  assert.equal(h5a.getPeriod(), 2500, 'economy110 stays responsive during first 30s after page load/click');
  const h5 = makeWatchHarness({ now: DAY_NOW, idleMs: 35000, economy110: true });
  assert.equal(h5.getPeriod(), 40000, 'economy110 safe without lock polls at 40s after 30s idle');

  // pureAFK without wildLock -> 5s initially, 40s after 30s idle; with boss zone -> 5s
  const h6a = makeWatchHarness({ now: NIGHT_NOW, idleMs: 1000, pureAFK: true });
  assert.equal(h6a.getPeriod(), 5000, 'pureAFK stays 5s for first 30s after click/switch');
  const h6 = makeWatchHarness({ now: NIGHT_NOW, idleMs: 35000, pureAFK: true });
  assert.equal(h6.getPeriod(), 40000, 'pureAFK idle polls at 40s after 30s untouched');
  h6.state.bossZone = true;
  assert.equal(h6.sync(), 5000, 'pureAFK in boss zone stays 5s');

  // Far-away wildLock -> 35s overnight; approaching wildLock -> IMMEDIATELY snaps to 1s!
  const h7 = makeWatchHarness({
    now: NIGHT_NOW,
    idleMs: 600000,
    wildLock: { at: 5600, ci: 83, nm: 'Route 1' },
    wildLockRec: { status: 'free', left: 600, wait: 580 }
  });
  assert.equal(h7.getPeriod(), 35000, 'far-away wildLock (wait=580) polls at 35s');
  h7.state.wildLockRec = { status: 'free', left: 85, wait: 70 }; // <= WL_MARGIN + 60 (72)
  assert.equal(h7.sync(), 1000, 'approaching wildLock (wait<=72) MUST snap to 1s');
  h7.state.wildLockRec = { status: 'free', left: 600, wait: 580 };
  assert.equal(h7.sync(), 35000, 'far again -> 35s');
  h7.state.wildLockRec = { status: 'handoff', left: 600, wait: 580 };
  assert.equal(h7.sync(), 1000, 'non-free wildLock status MUST snap to 1s');

  // Safety guards: battleShiny, autoReset, casinoHold, bossZone, modalOpen, panelActive, pilot deadline
  for (const [label, patch] of [
    ['battleShiny', { battleShiny: true }],
    ['autoReset', { autoReset: true }],
    ['casinoHold', { casinoHold: true }],
    ['bossZone', { bossZone: true }],
    ['raidBattle', { raidBattle: true }],
    ['idle105 return', { idle105: '返回巨人洞窟' }],
    ['modalOpen', { modalOpen: true }],
    ['panelActive', { panelActive: true }],
    ['wildFastTimer', { wildFastTimer: 1 }],
    ['pilot imminent deadline', { pilot7: { on: true, end: NIGHT_NOW + 30000, nextMap: NIGHT_NOW + 30000 } }]
  ]) {
    const hg = makeWatchHarness({ now: NIGHT_NOW, idleMs: 600000, ...patch });
    assert.equal(hg.getPeriod(), 1000, `safety guard "${label}" must stay 1s`);
  }

  // Exercise live changes in both directions, including the 2.5s foreground
  // path. No document-wide scans on screens that do not contain the stop button.
  const watch = makeWatchHarness({ now: DAY_NOW, idleMs: 10000 });
  for (let i = 0; i < 600; i++) {
    watch.state.pickOpen = i % 11 === 0;
    watch.state.modalOpen = i % 7 === 0;
    watch.state.stopVisible = i % 5 === 0;
    assert.equal(watch.sync(), watch.state.pickOpen || watch.state.modalOpen ? 1000 : 2500);
  }
  assert.equal(watch.state.casinoQueries || 0, 0);
  console.log('watch 600 checks, document selectors', watch.state.globalQueries || 0);
  assert.equal(watch.state.globalQueries || 0, 0, 'watch does not traverse the full page');
  Object.assign(watch.state, { pickOpen: false, modalOpen: false, casinoActive: true, stopVisible: true });
  assert.equal(watch.sync(), 1000);
  watch.state.stopVisible = false;
  assert.equal(watch.sync(), 2500);
  watch.state.stopVisible = true;
  watch.state.casinoActive = false;
  assert.equal(watch.sync(), 2500);

  // Pilot deadline clamp: if nextMap is 35s away (between 30s and 45s -> already 1s; if 48s away -> clamped!)
  const hp = makeWatchHarness({
    now: NIGHT_NOW,
    idleMs: 600000,
    pilot7: { on: true, end: NIGHT_NOW + 3600000, nextMap: NIGHT_NOW + 42000, plan: { until: NIGHT_NOW + 600000 } }
  });
  assert.equal(hp.getPeriod(), 1000, 'pilot deadline <=45s snaps to 1s');

  // Instant wake on trusted user touch!
  const hw = makeWatchHarness({ now: NIGHT_NOW, idleMs: 600000, saveRawChanged: true, lite: false });
  assert.equal(hw.getPeriod(), 40000);
  hw.touch();
  assert.equal(hw.getPeriod(), 1000, 'trusted user touch immediately wakes to 1s');
  assert.equal(hw.getOffers(), 1, 'wake immediately offers stale save');
  console.log('PASS 1/6 deep-idle cadence + 10 real-time safety guards + instant touch wake');
}

// 2. save-worker.js bit-exact sliding window & on-demand needWildUp=false
(async () => {
  let reply = null, upCalls = 0, upSteps = 0;
  const clockNow = NIGHT_NOW;
  const FakeDate = class extends Date {
    constructor(...args) { if (args.length) super(...args); else super(clockNow); }
    static now() { return clockNow; }
  };
  const makeW = () => {
    const scope = { Math, JSON, Array, Object, Number, String, Map, Set, postMessage: m => { reply = m; }, __PCP_BASE: '' };
    const fakeFetch = async url => ({ ok: true, json: async () => DATA[url] });
    for (const f of ['chrome/combat-core569.js', 'chrome/core.js', 'chrome/calc.js', 'chrome/save-worker.js']) {
      new Function('self', 'globalThis', 'fetch', 'Date', read(f))(scope, scope, fakeFetch, FakeDate);
    }
    const orig = scope.PCP.upcomingWildNodes;
    scope.PCP.upcomingWildNodes = function (...args) {
      upCalls++;
      upSteps += Number(args[8] || 0);
      return orig.apply(this, args);
    };
    const h = scope.__pcpCreateSaveProcessor(scope);
    return { scope, async run(job) { reply = null; await h({ data: job }); return reply; } };
  };
  const w = makeW();
  const ch = DATA['data/wild.json'].ch.find(c => c.i === 83);
  const save = {
    fmt: 2,
    trainer: { id: 72, since: 33000 },
    stats: { battles: 100 },
    wildN: 5000,
    team: [1, 2],
    updatedAt: clockNow,
    money: 1000,
    adv: {
      chapter: ch.i,
      unlocked: 101,
      gifts: {},
      badges: ['Maître Kalos'],
      nodes: Array.from({ length: 40 }, () => ({ name: ch.routes[0].nm, type: 'wild' })),
      node: 0
    },
    mz: {
      r: ['kanto'],
      w: ['box', 'team'],
      dx: 1,
      m: [
        [1, 25, 70, 100, 0, 1, null, { rank: 3, shiny: true }],
        [2, 6, 70, 100, 0, 1, null, { rank: 2, shiny: false }]
      ]
    },
    dex: { 25: [1, 0, 1, true] }
  };
  const owner = w.scope.PCP.ugOwner({ seed: save.trainer });
  const raw = JSON.stringify(save);

  // Deferred mode (needWildUp: false): 0 upcomingWildNodes calls, next still present, upDeferred583=true
  upCalls = 0; upSteps = 0;
  const rDef = await w.run({
    type: 'save', candy429: { owner, n: 0 }, active: true, quiet110: true, needWildUp: false,
    patch123: true, delta174: true, ref566: true, ack123: 0, id: 1, device: 'm', pageHour221: 23, raw
  });
  assert.equal(rDef.wild.upDeferred583, true);
  assert.equal(rDef.wild.up.length, 0);
  assert.ok(rDef.wild.next && rDef.wild.next.at >= 5000);
  assert.equal(upCalls, 0, 'needWildUp=false must not run 24-encounter simulation');

  // Immediately upgrading to needWildUp: true on SAME raw save returns full 24-item up
  const rFull = await w.run({
    type: 'save', candy429: { owner, n: 0 }, active: true, quiet110: false, needWildUp: true,
    patch123: true, delta174: true, ref566: true, ack123: 1, id: 2, device: 'm', pageHour221: 23, raw
  });
  assert.equal(rFull.wild.upDeferred583, undefined);
  assert.equal(rFull.wild.up.length, 24);
  assert.equal(rFull.wild.next.at, rDef.wild.next.at);

  // Advance 1 wild battle: sliding window computes ONLY 1 tail encounter (not 24!)
  upCalls = 0; upSteps = 0;
  save.updatedAt += 2500;
  save.stats.battles++;
  save.wildN++;
  save.adv.node = 1;
  const rNext = await w.run({
    type: 'save', candy429: { owner, n: 0 }, active: true, quiet110: false, needWildUp: true,
    patch123: true, delta174: true, ref566: true, ack123: 2, id: 3, device: 'm', pageHour221: 23, raw: JSON.stringify(save)
  });
  assert.equal(rNext.wild.up.length, 24);
  assert.equal(upSteps, 1, '1-step wild advance should compute only 1 tail encounter instead of 24');
  assert.equal(rNext.wild.up[0].at, rFull.wild.up[1].at);
  assert.equal(rNext.wild.up[0].id, rFull.wild.up[1].id);
  console.log('PASS 2/6 save-worker needWildUp=false (0 sims), instant upgrade, and 1-step sliding window (24 -> 1)');

  // 3. panelGate123 overnight 5-min batching + wild item drop tolerance + shiny/calc bypass
  {
    const gate = w.scope.PCP.panelGate123();
    const snap = {
      seed: { since: 33000, id: 72 },
      story: { chapter: 83 },
      items: { 'berry-oran': 1 },
      capture505: { on: true }
    };
    assert.equal(gate(snap, 'calc1', 'f1', NIGHT_NOW, true, 300000, true), false, 'first write publishes');
    snap.items = { 'berry-oran': 2 };
    assert.equal(gate(snap, 'calc1', 'f1', NIGHT_NOW + 60000, true, 300000, true), true, 'deep-idle ignores wild item churn inside 5m');
    assert.equal(gate(snap, 'calc1', 'f1', NIGHT_NOW + 299999, true, 300000, true), true, 'still deferred at 4m59s');
    assert.equal(gate(snap, 'calc1', 'f1', NIGHT_NOW + 300000, true, 300000, true), false, 'flushes at 5m');
    snap.rst = { battleShiny: true };
    assert.equal(gate(snap, 'calc1', 'f1', NIGHT_NOW + 301000, true, 300000, true), false, 'battleShiny bypasses immediately');
    console.log('PASS 3/6 panelGate123 5-min overnight batching & safety bypass');
  }

  // 4. idleQueue416 overnight single-pass gate (no 256-worker overnight storm)
  {
    const gameSrc = read('chrome/game.js');
    const start = gameSrc.indexOf('  if(globalThis.PCPIdle416&&');
    assert.ok(start > 0);
    let opts;
    const listeners = new Map();
    const ctx = {
      PCP: w.scope.PCP,
      saveSnapshot: {seed: save.trainer},
      PCPIdle416: { AFTER:600000, create(o) { opts = o; return { input() {}, changed() {}, state: () => ({ running: '', away: false, finished: [] }) }; } },
      PCGraduateView: { precompute416() {} },
      B: { storage: { local: {} }, runtime: { getURL: x => x } },
      idleQueue416: null,
      idleBattery416: null,
      pendingBattery489: false,
      dayL: () => '2026-12-26',
      window: { addEventListener(ev, fn) { (listeners.get(ev) || listeners.set(ev, []).get(ev)).push(fn); } },
      document: { documentElement: { dataset: {} }, hidden: false, addEventListener() {}, querySelector: () => null },
      onWin() {},
      dead: () => false,
      paused: false,
      pureAFK: false,
      saving110: () => false,
      tabOwner: { blocked: false },
      panelActive: false,
      towerBusy: false,
      roamBusy222: false,
      wildFastTimer: 0,
      AUTO: {},
      conflict103: () => false,
      readBattery220: () => ({ level: 0.9, charging: true, addEventListener() {}, removeEventListener() {} })
    };
    vm.runInNewContext(gameSrc.slice(start, gameSrc.lastIndexOf('\n})();')), ctx);
    assert.equal(opts.allow(599999), false, 'wait ten full minutes');
    assert.equal(opts.allow(600000), true, 'first idle pass allowed');
    opts.notify('idle');
    assert.equal(opts.allow(600000), false, 'after 1 completed pass, overnight re-thrashing is blocked');
    // Game day changes -> allows 1 fresh pass for new day
    ctx.dayL = () => '2026-12-27';
    assert.equal(opts.allow(600000), true, 'new game day unlocks 1 fresh pass');
    opts.notify('idle');
    assert.equal(opts.allow(600000), false, 'blocked again after new-day pass');
    // User touches screen -> unlocks
    for (const fn of listeners.get('pointerdown') || []) fn({ isTrusted: true });
    assert.equal(opts.allow(599999), false, 'input resets 10 min wait');
    assert.equal(opts.allow(600000), true, 'user interaction resets overnight pass gate');
    console.log('PASS 4/6 idleQueue416 single-pass overnight gate + day rollover + user input reset');
  }

  // 5. render-mode.js desktop auto-lite synergy on state.deepIdle
  {
    const renderSrc = read('chrome/render-mode.js');
    const attrs = new Set();
    const root = {
      classList: { contains: () => false, add() {}, remove() {} },
      hasAttribute: a => attrs.has(a),
      toggleAttribute: (a, on) => { if (on) attrs.add(a); else attrs.delete(a); },
      setAttribute: a => attrs.add(a),
      removeAttribute: a => attrs.delete(a),
      append() {}
    };
    let deepIdle = false;
    const winListeners = new Map();
    const ctx = {
      globalThis: null,
      PCP: {},
      Event: class { constructor(t) { this.type = t; } },
      navigator: { userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)', maxTouchPoints: 0, onLine: true },
      localStorage: { getItem: () => null, setItem() {}, removeItem() {} },
      document: {
        documentElement: root,
        head: root,
        body: { classList: { contains: () => false, add() {}, remove() {} } },
        hidden: false,
        readyState: 'complete',
        getElementById: () => null,
        createElement: () => ({ id: '', textContent: '' }),
        addEventListener() {},
        querySelector: () => null,
        querySelectorAll: () => []
      },
      window: {
        setTimeout: () => 1,
        clearTimeout() {},
        addEventListener(ev, fn) { (winListeners.get(ev) || winListeners.set(ev, []).get(ev)).push(fn); },
        dispatchEvent() {}
      },
      performance: { now: () => 1000 }
    };
    ctx.globalThis = ctx;
    vm.runInNewContext(renderSrc, ctx);
    const rm = ctx.PCP.renderMode519({
      dead: () => false,
      onVis() {},
      syncWatch() {},
      state: { paused: false, pureAFK: false, waiting: false, synced: true, get deepIdle() { return deepIdle; } }
    });
    assert.equal(rm.limited(), false, 'desktop auto starts non-limited');
    deepIdle = true;
    for (const fn of winListeners.get('pcp-deep-idle583') || []) fn();
    assert.equal(rm.limited(), true, 'desktop auto engages lite when deepIdle=true');
    assert.equal(attrs.has('data-pcp-lite'), true);
    rm.change('full');
    assert.equal(rm.limited(), false, 'explicit full mode still overrides deepIdle');
    console.log('PASS 5/6 render-mode.js desktop auto-lite deepIdle synergy & full-mode respect');
  }

  // 6. hud-health.js 30s quiet paint throttle & perfRow stop in deepIdle
  {
    const healthSrc = read('chrome/hud-health.js');
    let inputs = 0, textSets = 0, intervals = 0, cleared = 0;
    let deep = false, mini = false;
    const btn = {
      type: '',
      dataset: {},
      _txt: '',
      setAttribute() {},
      get textContent() { return this._txt; },
      set textContent(v) { textSets++; this._txt = v; }
    };
    const perfDiv = { style: {}, hidden: false, offsetParent: {}, setAttribute() {}, textContent: '' };
    const bar = {
      isConnected: true,
      dataset: {},
      classList: { contains: c => c === 'mini' && mini },
      hasAttribute: () => false,
      getAttribute: () => null,
      toggleAttribute() {},
      querySelector: () => null,
      append() {}
    };
    const root = { dataset: { pcpInst: 'i1' }, hasAttribute: () => false, getAttribute: () => null, append() {} };
    const winEv = new Map();
    const ctx = {
      document: {
        documentElement: root,
        hidden: false,
        querySelector: s => (s === '[data-pcp=minbar]' ? bar : null),
        createElement: tag => (tag === 'button' ? btn : tag === 'div' ? perfDiv : { dataset: {}, textContent: '' }),
        getElementById: () => null,
        addEventListener() {},
        removeEventListener() {}
      },
      window: {
        __pcpHealthInput220: () => { inputs++; return { owner: 'o', count: 10, deadlines: () => [], battle: true }; },
        __pcpDeepIdle583: () => deep,
        __pcpAFK: () => false,
        __pcpEconomy110: () => false,
        __pcpPaused: () => false,
        addEventListener(ev, fn) { (winEv.get(ev) || winEv.set(ev, []).get(ev)).push(fn); },
        removeEventListener() {}
      },
      localStorage: { getItem: () => null, setItem() {} },
      setInterval: () => ++intervals,
      clearInterval: () => { cleared++; },
      Date, performance
    };
    ctx.globalThis = ctx;
    vm.runInNewContext(healthSrc, ctx);
    assert.equal(intervals, 1, 'perfRow interval starts when active');
    const t0 = Date.now() + 35000;
    inputs = 0; textSets = 0;
    deep = true;
    for (const fn of winEv.get('pcp-deep-idle583') || []) fn();
    assert.equal(cleared, 1, 'perfRow 2s interval stops immediately on deepIdle');
    ctx.window.__pcpHealth220(t0, false);
    const iAfterFirst = inputs;
    assert.equal(iAfterFirst, 1, 'initial paint at t0 runs');
    ctx.window.__pcpHealth220(t0 + 10000, false);
    ctx.window.__pcpHealth220(t0 + 20000, false);
    assert.equal(inputs, iAfterFirst, 'deepIdle throttles hud-health paint to 30s');
    ctx.window.__pcpHealth220(t0 + 30000, false);
    assert.equal(inputs, iAfterFirst + 1, 'hud-health paints again at 30s');
    mini = true;
    const tBeforeMini = textSets;
    ctx.window.__pcpHealth220(t0 + 60000, false);
    assert.equal(textSets, tBeforeMini, 'mini HUD skips hidden button.textContent writes');
    console.log('PASS 6/6 hud-health.js 30s throttle, mini zero-DOM-write & perfRow stop in deepIdle');
  }
})().catch(e => {
  console.error(e);
  process.exitCode = 1;
});
