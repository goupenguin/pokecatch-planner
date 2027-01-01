'use strict';
// Directly exercise the current extension in a synthetic browser against the last
// release that used per-screen listeners and unconditional foreground parses.
const assert = require('node:assert/strict');
const cp = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const { performance } = require('node:perf_hooks');
const vm = require('node:vm');
const ROOT = path.resolve(__dirname, '..');
const BASE_REV = '8939c39';
const current = file => fs.readFileSync(path.join(ROOT,'chrome',file),'utf8').replace(/\r\n/g,'\n');
function gitShow(relPath) {
  return cp.execFileSync('git', ['show', `${BASE_REV}:${relPath}`], {
    cwd: ROOT,
    encoding: 'utf8',
    maxBuffer: 32 << 20
  }).replace(/\r\n/g, '\n');
}

function sliceBetween(src, startNeedle, endNeedle, includeEnd = false) {
  const i = src.indexOf(startNeedle);
  assert(i >= 0, `start not found: ${startNeedle}`);
  const j = src.indexOf(endNeedle, i + startNeedle.length);
  assert(j > i, `end not found: ${endNeedle}`);
  return src.slice(i, includeEnd ? j + endNeedle.length : j);
}

const flush = async (n = 4) => {
  for (let i = 0; i < n; i++) await new Promise(ok => setImmediate(ok));
};

class FakeEvent {
  constructor(type, init) {
    this.type = type;
    this.persisted = !!(init && init.persisted);
    this.detail = init && 'detail' in init ? init.detail : undefined;
    this.cancelable = !!(init && init.cancelable);
    this.defaultPrevented = false;
  }
  preventDefault() {
    if (this.cancelable) this.defaultPrevented = true;
  }
}

// Browser-faithful event bus: window capture -> document target -> window bubble.
function makeBrowserEvents() {
  const winCap = new Map(), winBub = new Map(), docCap = new Map(), docBub = new Map();
  const reg = (map, type, fn) => {
    if (!map.has(type)) map.set(type, new Set());
    map.get(type).add(fn);
  };
  const unreg = (map, type, fn) => {
    map.get(type)?.delete(fn);
  };
  const isCap = opts => opts === true || !!(opts && opts.capture);
  const fireMap = (map, ev) => {
    for (const fn of [...(map.get(ev.type) || [])]) fn(ev);
  };
  const doc = {
    documentElement: { hasAttribute: () => false },
    hidden: false,
    _query: () => null,
    querySelector(sel) { return this._query(sel); },
    addEventListener(type, fn, opts) { reg(isCap(opts) ? docCap : docBub, type, fn); },
    removeEventListener(type, fn, opts) { unreg(isCap(opts) ? docCap : docBub, type, fn); },
    dispatchEvent(ev) {
      const obj = typeof ev === 'string' ? new FakeEvent(ev) : ev;
      // Real DOM: visibilitychange fires on document with bubbles=true
      fireMap(winCap, obj);
      fireMap(docCap, obj);
      fireMap(docBub, obj);
      fireMap(winBub, obj);
      return !obj.defaultPrevented;
    }
  };
  const win = {
    document: doc,
    addEventListener(type, fn, opts) { reg(isCap(opts) ? winCap : winBub, type, fn); },
    removeEventListener(type, fn, opts) { unreg(isCap(opts) ? winCap : winBub, type, fn); },
    dispatchEvent(ev) {
      const obj = typeof ev === 'string' ? new FakeEvent(ev) : ev;
      fireMap(winCap, obj);
      fireMap(winBub, obj);
      return !obj.defaultPrevented;
    }
  };
  return { win, doc };
}

function loadPCP(coreSrc) {
  const ctx = {
    Date, Math, Number, String, Array, Object, Set, Map, JSON, Intl, RegExp, Error,
    localStorage: { getItem: () => null },
    navigator: { userAgent: 'SynthMobile/1.0' }
  };
  ctx.globalThis = ctx;
  ctx.self = ctx;
  ctx.window = ctx;
  vm.runInNewContext(coreSrc, ctx);
  return ctx.PCP;
}

function makeSyntheticSaveObject({ trainerId = 1001, since = 1700000000000, chapter = 44, node = 8, wildN = 500, battles = 9000, monCount = 1200, updatedAt = 1766620800000 } = {}) {
  return {
    trainer: { id: trainerId, since, name: 'Synth' + trainerId },
    updatedAt,
    money: 500000,
    wildN,
    stats: { battles, wins: battles, playMs: 36000000 },
    adv: {
      unlocked: 101,
      chapter,
      node,
      speed: 1,
      paused: false,
      capture: { on: true, shiny: true },
      battle: { kind: 'wild', wk: wildN - 1 }
    },
    team: ['u0', 'u1', 'u2', 'u3', 'u4', 'u5'],
    items: { coin: 1000, 'master-ball': 2, 'exp-candy-xl': 10 },
    mons: Array.from({ length: monCount }, (_, i) => ({
      uid: 'u' + i,
      id: (i % 720) + 1,
      level: 100,
      rank: 5,
      xp: 999999,
      shiny: i % 10 === 0,
      caughtAt: since + i * 1000,
      ban: ['tackle', 'surf', 'ice-beam', 'recover'],
      taste: { h: 'spa', n: 5, up: { spa: 5, spe: 5 }, sw: { atk: 5 } }
    })),
    dex: {},
    mega: { g: {}, s: {}, n: {}, q: {}, r: {}, dry: {} },
    raids: { done: {} }
  };
}

// Mounts real save pipeline (offerSave + saveResult) + line 1233 visibilitychange
// + recheck220 + routeSession108 + wildLock visibilitychange + wildFastTimer
// from a given chrome/game.js variant.
function createIntegratedHarness(gameSrc, PCP, opts = {}) {
  const hasOff494 = gameSrc.includes('const visPre494=');
  const bus = makeBrowserEvents();
  const sessionMap = new Map();
  let now = opts.startNow ?? Date.parse('2026-12-25T10:00:00+01:00');
  let rawInStorage = opts.initialRaw ?? '';
  let isDead = false;
  let workerAutoFinish = opts.autoFinish !== false;

  const stats = {
    rawReads: 0,
    offerCalls: [],
    workerPosts: [],
    jsonParses: 0,
    slimCalls: 0,
    lockSnapCalls: 0,
    saveReadyEvents: 0,
    lockReadyEvents: 0,
    wildLockTicks: 0,
    wildFastStarts: 0,
    wildFastStops: 0,
    wildFastTicks: 0,
    pilotTicks: 0,
    homeCalls: []
  };

  let timerSeq = 0;
  const pendingTimeouts = new Map();
  const pendingJobs = [];

  const FakeDate = class extends Date {
    constructor(...args) {
      if (args.length === 0) super(now);
      else super(...args);
    }
    static now() { return now; }
  };

  // Build slices verbatim from gameSrc
  const visHubSlice = hasOff494
    ? sliceBetween(gameSrc, 'const onWin=', '// One visible tab drives')
    : "const onWin=(t,f,o)=>window.addEventListener(t,e=>{if(!dead())f(e)},o);\n";
  const saveSlice = sliceBetween(gameSrc, 'let saveWorker=null', 'function snapshot20(');
  const vis1233Slice = sliceBetween(gameSrc, "document.addEventListener('visibilitychange',()=>{\n  syncWatch();", '\nsyncWatch();');
  const recheckStart = hasOff494 ? 'function recheck220(fromVis=false){' : 'function recheck220(){';
  const recheckSlice = sliceBetween(gameSrc, recheckStart, '\nfunction pilotLive7(){');
  const fastBlock = sliceBetween(gameSrc, 'function wildFresh(){', '\nfunction readRawWildLive(){');
  const wildFastSlice = fastBlock.includes('function stopWildFastTimer(') ? fastBlock :
    sliceBetween(gameSrc, 'function stopWildFastTimer(', '\nlet watchTimer=') + '\n' + fastBlock;
  const routeSlice = sliceBetween(gameSrc, 'function routeSession108(){', '\n// One small numeric receipt');
  const suspendSlice = sliceBetween(gameSrc, 'function suspendRoute108(){', '\nfor(const event of');
  const wildVisLine = "onWin('visibilitychange',()=>{if(!document.hidden&&wildLock)wildLockTick()},true);\n";

  // Instrumented offerSave wrapper (preserves exact real offerSave logic while recording every call)
  const wrappedSaveSlice = saveSlice.replace(
    'function offerSave(why,force,raw=rawSave()){',
    'function offerSave(why,force,raw=rawSave()){__recordOffer(why,force,raw);'
  );

  // Sync fake worker that runs real JSON.parse + real PCP.slim / PCP.lockSnapshot
  const fakeWorker = {
    onmessage: null,
    onerror: null,
    onmessageerror: null,
    terminate() {},
    postMessage(job) {
      stats.workerPosts.push({ id: job.id, why: job.why, lockOnly: job.lockOnly, quiet110: job.quiet110, rewards174: job.rewards174, rawLen: job.raw.length });
      const complete = () => {
        if (opts.failNextWorker) {
          opts.failNextWorker = false;
          this.onmessage?.({ data: { type: 'error', id: job.id, message: 'synthetic-error' } });
          return;
        }
        stats.jsonParses++;
        const parsed = JSON.parse(job.raw);
        let snap;
        if (job.lockOnly) {
          stats.lockSnapCalls++;
          snap = ctx.PCP.lockSnapshot(parsed);
        } else {
          stats.slimCalls++;
          snap = ctx.PCP.slim(parsed, { device: job.device, pageHour221: job.pageHour221 });
        }
        this.onmessage?.({
          data: {
            type: 'result',
            id: job.id,
            why: job.why,
            save: { adv: parsed.adv, trainer: parsed.trainer, stats: parsed.stats, buffs: parsed.buffs || null },
            snapshot: snap,
            signature: 'sig-' + job.id,
            calcSignature: 'csig-' + job.id,
            wild: null,
            lv: null,
            quiet110: !!job.quiet110
          }
        });
      };
      if (workerAutoFinish) complete();
      else pendingJobs.push({ job, complete });
    }
  };

  let fastCb = null;
  const cleanups = new Set();
  const ctx = {
    Date: FakeDate,
    Math, Number, String, Array, Object, Set, Map, JSON, Promise, Infinity, Error,
    console: { warn() {}, error() {}, log() {} },
    CustomEvent: FakeEvent,
    Event: FakeEvent,
    window: bus.win,
    document: bus.doc,
    cleanup588(fn) { cleanups.add(fn); return () => cleanups.delete(fn); },
    navigator: { onLine: true, userAgent: 'SynthMobile/1.0' },
    localStorage: {
      getItem(k) {
        if (k === 'gachamon-save-v1') { stats.rawReads++; return rawInStorage; }
        return null;
      }
    },
    sessionStorage: {
      getItem: k => sessionMap.has(k) ? sessionMap.get(k) : null,
      setItem: (k, v) => sessionMap.set(k, String(v))
    },
    setTimeout(fn, ms) {
      const id = ++timerSeq;
      pendingTimeouts.set(id, { fn, ms });
      return id;
    },
    clearTimeout(id) { pendingTimeouts.delete(id); },
    browser: { storage: { local: { set() {} } }, runtime: { getURL: x => x } },
    PCP: {
      ugOwner: PCP.ugOwner,
      ugDate: (t = now) => PCP.ugDate(t),
      slim: (s, m) => {
        const out = PCP.slim(s, m);
        out.readAt = now;
        if (out.raidDaily) out.raidDaily.day = PCP.ugDate(now);
        return out;
      },
      lockSnapshot: (s) => {
        const out = PCP.lockSnapshot(s);
        out.readAt = now;
        return out;
      }
    },
    program8: () => ({ day: PCP.ugDate(now) }),
    nightStats: null,
    dead: () => isDead,
    paused: false,
    pureAFK: !!opts.pureAFK,
    economy110: !!opts.economy110,
    deepIdleActive583: !!opts.deepIdleActive583,
    panelActive: !!opts.panelActive,
    queueReady: true,
    conflict103: () => false,
    tabOwner: { tick: () => true },
    AUTO: { who: '', serial: 0, until: 0 },
    pending105: null,
    wildLock: null,
    wildLockRec: null,
    wildFastTimer: 0,
    hunt: null,
    roamJob222: null,
    wlLastTickSig: '',
    wlHandoffSig: '',
    pilot7: null,
    pilotBusy7: false,
    pilotLast7: 0,
    pilotReady7: () => false,
    tickPilot: () => { stats.pilotTicks++; },
    watchPeriod: 1000,
    syncWatch() {
      ctx.watchPeriod = ctx.dead() || ctx.paused || bus.doc.hidden ? 0 : (ctx.pureAFK && !ctx.wildLock ? 5000 : 1000);
    },
    startScheduler() {},
    stopScheduler() {},
    cancelRoute106() { ctx.pending105 = null; },
    home105(reason, resume, detail) {
      stats.homeCalls.push({ reason, resume, detail });
      ctx.pending105 = { owner: ctx.PCP.ugOwner(ctx.getState().saveSnapshot), reason, resume, detail, after: now + 4500 };
    },
    automation212: {
      start(key, ms, fn) {
        if (key === 'lock') { stats.wildFastStarts++; fastCb = fn; }
        return ++timerSeq;
      },
      stop(h) {
        if (h) { stats.wildFastStops++; fastCb = null; }
      }
    },
    wildLockTick() {
      stats.wildLockTicks++;
      if (ctx.wildLock && ctx.wildLockRec) ctx.syncWildFastTimer(ctx.wildLockRec);
    },
    idleQueue416: { changed() {} },
    control20: { note() {} },
    createPCPWorker: () => ({
      then(fn) { fn(fakeWorker); return { catch() {} }; }
    }),
    __recordOffer(why, force, raw) {
      stats.offerCalls.push({ why, force: !!force, hasRaw: raw !== undefined });
    }
  };
  ctx.globalThis = ctx;
  bus.win.addEventListener('pcp-save-ready', () => { stats.saveReadyEvents++; });
  bus.win.addEventListener('pcp-lock-ready', () => { stats.lockReadyEvents++; });

  const combined = [
    visHubSlice,
    wrappedSaveSlice,
    // The historical benchmark predates this guard. Use the actual closure for current saves.
    gameSrc.includes('const syncInFlight578=') ?
      sliceBetween(gameSrc, 'const syncInFlight578=', ';', true) + 'this.syncInFlight578=syncInFlight578;' : '',
    wildFastSlice,
    vis1233Slice,
    recheckSlice,
    wildVisLine,
    routeSlice,
    suspendSlice,
    'this.offerSave = offerSave;',
    'this.saveResult = saveResult;',
    'this.syncWildFastTimer = syncWildFastTimer;',
    'this.stopWildFastTimer = stopWildFastTimer;',
    'this.wildFresh = wildFresh;',
    'this.flow = window.__pcpFlow108;',
    'this.getState = () => ({ saveRaw, saveBusy, saveSequence, saveApplied, saveSnapshot, saveObject, quietTeam34, failedRaw200, retryAt200, savePending, saveCurrent, wildFastTimer });',
    'this.setSaveState = (patch) => {',
    '  if ("saveRaw" in patch) saveRaw = patch.saveRaw;',
    '  if ("saveBusy" in patch) saveBusy = patch.saveBusy;',
    '  if ("saveSequence" in patch) saveSequence = patch.saveSequence;',
    '  if ("saveApplied" in patch) saveApplied = patch.saveApplied;',
    '  if ("saveSnapshot" in patch) saveSnapshot = patch.saveSnapshot;',
    '  if ("saveObject" in patch) saveObject = patch.saveObject;',
    '  if ("failedRaw200" in patch) failedRaw200 = patch.failedRaw200;',
    '  if ("retryAt200" in patch) retryAt200 = patch.retryAt200;',
    '};'
  ].join('\n');

  vm.runInNewContext(combined, ctx);

  // Run initial startup read if requested
  if (opts.bootRead !== false && rawInStorage) {
    ctx.offerSave('startup', false);
  }

  return {
    ctx,
    bus,
    stats,
    pendingJobs,
    setNow(t) { now = t; },
    getNow: () => now,
    setRaw(r) { rawInStorage = r; },
    setDead(v) { isDead = v; },
    setAutoFinish(v) { workerAutoFinish = v; },
    setQuerySelector(fn) { bus.doc._query = fn; },
    fireWildFastTick() {
      assert(fastCb, 'wildFastTimer must be active');
      stats.wildFastTicks++;
      fastCb();
    },
    drainJobs() {
      let n = 0;
      while (pendingJobs.length) { pendingJobs.shift().complete(); n++; }
      return n;
    },
    resetStats() {
      stats.rawReads = 0;
      stats.offerCalls.length = 0;
      stats.workerPosts.length = 0;
      stats.jsonParses = 0;
      stats.slimCalls = 0;
      stats.lockSnapCalls = 0;
      stats.saveReadyEvents = 0;
      stats.lockReadyEvents = 0;
      stats.wildLockTicks = 0;
      stats.wildFastStarts = 0;
      stats.wildFastStops = 0;
      stats.wildFastTicks = 0;
      stats.pilotTicks = 0;
      stats.homeCalls.length = 0;
    },
    hideAndShow() {
      bus.doc.hidden = true;
      bus.doc.dispatchEvent('visibilitychange');
      bus.doc.hidden = false;
      bus.doc.dispatchEvent('visibilitychange');
    },
    offlineAndOnline() {
      ctx.navigator.onLine = false;
      bus.win.dispatchEvent('offline');
      ctx.navigator.onLine = true;
      bus.win.dispatchEvent('online');
    },
    pageshowPersisted() {
      bus.win.dispatchEvent(new FakeEvent('pageshow', { persisted: true }));
    }
  };
}

// Run exact dist/life483.test.cjs C6 slice against a game.js source
async function main() {
  const baseSrc=gitShow('chrome/game.js'),src=current('game.js');
  const PCP=loadPCP(current('core.js'));
  const label='current';
  new vm.Script(src);
  const rawA = JSON.stringify(makeSyntheticSaveObject({ trainerId: 1001, wildN: 500, monCount: 120 }));
  const rawA2 = JSON.stringify(makeSyntheticSaveObject({ trainerId: 1001, wildN: 501, monCount: 120 }));
  const rawB = JSON.stringify(makeSyntheticSaveObject({ trainerId: 2002, since: 1711111111111, wildN: 12, monCount: 120 }));

  {
    // --- S1: 野闪快探 (wild shiny quick probe) ---
    {
      const h = createIntegratedHarness(src, PCP, { initialRaw: rawA, pureAFK: true });
      h.ctx.wildLock = { uid: 'wl1', at: 503, id: 25 };
      h.ctx.wildLockRec = { status: 'handoff' };
      h.ctx.syncWildFastTimer(h.ctx.wildLockRec);
      assert(h.ctx.getState().wildFastTimer > 0, `${label}/S1: wildFastTimer started`);
      // Simulate hide stopping wildFastTimer
      h.bus.doc.hidden = true;
      h.fireWildFastTick();
      assert.equal(h.ctx.getState().wildFastTimer, 0, `${label}/S1: wildFastTimer stopped while hidden`);
      h.resetStats();
      // Return to foreground with unchanged save: line 3412 restarts wildFastTimer, 0 wasted parses
      h.bus.doc.hidden = false;
      h.bus.doc.dispatchEvent('visibilitychange');
      assert.equal(h.stats.wildLockTicks, 1, `${label}/S1: visibilitychange runs wildLockTick once (no double call)`);
      assert(h.ctx.getState().wildFastTimer > 0, `${label}/S1: wildFastTimer restarted immediately on visibilitychange`);
      assert.equal(h.stats.workerPosts.length, 0, `${label}/S1: 0 wasted worker parse on unchanged wild wake`);

      // Unchanged save on pageshow(persisted) & online: wake() triggers wildLockTick directly to restore wildFastTimer
      h.ctx.stopWildFastTimer();
      h.resetStats();
      h.pageshowPersisted();
      assert.equal(h.stats.wildLockTicks, 1, `${label}/S1: pageshow restores wildLockTick`);
      assert(h.ctx.getState().wildFastTimer > 0, `${label}/S1: wildFastTimer restarted on pageshow`);
      assert.equal(h.stats.workerPosts.length, 0, `${label}/S1: 0 wasted worker parse on pageshow`);

      // Changed save (wildN advanced) -> 250ms wildFastTimer immediately reads via wild-fast
      h.resetStats();
      h.setRaw(rawA2);
      h.fireWildFastTick();
      assert.equal(h.stats.workerPosts.length, 1, `${label}/S1: wildFastTimer 250ms catches changed wildN`);
      assert.equal(h.stats.workerPosts[0].why, 'wild-fast');

      // Changed save while hidden -> foreground wake reads immediately (1 job)
      const rawA3 = JSON.stringify(makeSyntheticSaveObject({ trainerId: 1001, wildN: 502, monCount: 120 }));
      h.resetStats();
      h.bus.doc.hidden = true; h.bus.doc.dispatchEvent('visibilitychange');
      h.setRaw(rawA3);
      h.bus.doc.hidden = false; h.bus.doc.dispatchEvent('visibilitychange');
      assert.equal(h.stats.workerPosts.length, 1, `${label}/S1: changed save during wild hide reads once`);
      assert.equal(h.ctx.getState().saveSnapshot.wildN, 502);
    }

    // --- S2: 变档 (save changed while away: visibilitychange / online / pageshow, normal & pureAFK) ---
    for (const pureAFK of [false, true]) {
      const h = createIntegratedHarness(src, PCP, { initialRaw: rawA, pureAFK });
      const raw1 = JSON.stringify(makeSyntheticSaveObject({ trainerId: 1001, wildN: 511, monCount: 120 }));
      const raw2 = JSON.stringify(makeSyntheticSaveObject({ trainerId: 1001, wildN: 512, monCount: 120 }));
      const raw3 = JSON.stringify(makeSyntheticSaveObject({ trainerId: 1001, wildN: 513, monCount: 120 }));

      h.resetStats();
      h.bus.doc.hidden = true; h.bus.doc.dispatchEvent('visibilitychange');
      h.setRaw(raw1);
      h.bus.doc.hidden = false; h.bus.doc.dispatchEvent('visibilitychange');
      assert.equal(h.stats.workerPosts.length, 1, `${label}/S2(afk=${pureAFK}): vis changed -> exactly 1 worker read`);
      assert.equal(h.ctx.getState().saveSnapshot.wildN, 511);

      h.resetStats();
      h.ctx.navigator.onLine = false; h.bus.win.dispatchEvent('offline');
      h.setRaw(raw2);
      h.ctx.navigator.onLine = true; h.bus.win.dispatchEvent('online');
      assert.equal(h.stats.workerPosts.length, 1, `${label}/S2(afk=${pureAFK}): online changed -> exactly 1 worker read`);
      assert.equal(h.ctx.getState().saveSnapshot.wildN, 512);

      h.resetStats();
      h.setRaw(raw3);
      h.pageshowPersisted();
      assert.equal(h.stats.workerPosts.length, 1, `${label}/S2(afk=${pureAFK}): pageshow changed -> exactly 1 worker read`);
      assert.equal(h.ctx.getState().saveSnapshot.wildN, 513);
    }

    // --- S3: 首次 (first read, failed initial read backoff bypass, lockOnly -> full upgrade) ---
    {
      // 3a: Booted without initial read
      const h1 = createIntegratedHarness(src, PCP, { initialRaw: rawA, bootRead: false });
      h1.resetStats();
      h1.bus.doc.hidden = false;
      h1.bus.doc.dispatchEvent('visibilitychange');
      assert.equal(h1.stats.workerPosts.length, 1, `${label}/S3a: first foreground read runs`);
      assert.equal(h1.ctx.getState().saveSnapshot.wildN, 500);

      // 3b: Startup failed with error -> backoff active -> foreground wake forces retry immediately
      const h2 = createIntegratedHarness(src, PCP, { initialRaw: rawA, failNextWorker: true });
      assert.equal(h2.ctx.getState().saveSnapshot, null, `${label}/S3b: startup error left snapshot null`);
      assert.equal(h2.ctx.getState().failedRaw200, rawA);
      h2.resetStats();
      h2.hideAndShow();
      assert.equal(h2.stats.workerPosts.length, 1, `${label}/S3b: wake forces retry past failedRaw200 backoff`);
      assert.equal(h2.ctx.getState().saveSnapshot.wildN, 500);

      // 3c: lockOnly snapshot while pureAFK=false -> wake upgrades to full snapshot
      const h3 = createIntegratedHarness(src, PCP, { initialRaw: rawA, pureAFK: true });
      assert.equal(h3.ctx.getState().saveSnapshot.lockOnly, true);
      h3.ctx.pureAFK = false;
      h3.resetStats();
      h3.pageshowPersisted();
      assert.equal(h3.stats.workerPosts.length, 1, `${label}/S3c: lockOnly->full upgrade forced on wake`);
      assert(!h3.ctx.getState().saveSnapshot.lockOnly);
    }

    // --- S4: 恢复票 (resume ticket across hide/show, offline/online, pageshow) ---
    {
      const h = createIntegratedHarness(src, PCP, { initialRaw: rawA });
      const owner = h.ctx.PCP.ugOwner(h.ctx.getState().saveSnapshot);
      const ticket = { owner, resume: 'houndoominite', detail: { kind: 'drop' } };
      h.ctx.window.__pcpResetTicket108 = () => ticket;
      h.ctx.flow.keep(ticket);
      h.resetStats();
      h.hideAndShow();
      assert.equal(h.stats.workerPosts.length, 1, `${label}/S4: sleeping resume ticket forces read on wake`);
      assert.equal(h.stats.workerPosts[0].why, 'resume-108');
      assert.equal(h.ctx.flow.waiting(), true);
      // pulse() -> recall() -> home105 restores stone task
      h.ctx.flow.pulse();
      assert.equal(h.stats.homeCalls.length, 1, `${label}/S4: recall invokes home105`);
      assert.equal(h.stats.homeCalls[0].resume, 'houndoominite');
      // After ticket cleared, subsequent unchanged wake does 0 worker reads
      h.ctx.window.__pcpResetTicket108 = () => null;
      h.ctx.pending105 = null;
      h.ctx.flow.keep(null);
      h.resetStats();
      h.hideAndShow();
      assert.equal(h.stats.workerPosts.length, 0, `${label}/S4: after ticket cleared, unchanged wake -> 0 reads`);
    }

    // --- S5: 在途 (in-flight save dedup, flag upgrade, newer save pending, seq gap, AUTO in-flight) ---
    {
      // 5a: Identical in-flight job -> deduped cleanly (0 duplicate worker posts), finishes cleanly
      const h = createIntegratedHarness(src, PCP, { initialRaw: rawA, autoFinish: false });
      assert.equal(h.stats.workerPosts.length, 1);
      assert.equal(h.ctx.getState().saveBusy, true);
      h.ctx.flow.wake('pageshow');
      assert.equal(h.ctx.getState().savePending, null, `${label}/S5a: identical in-flight job NOT duplicated into savePending`);
      assert.equal(h.drainJobs(), 1);
      assert.equal(h.stats.workerPosts.length, 1);

      // 5b: In-flight job had rewards174=false, now on #screen-underground.active -> queues upgraded savePending
      h.resetStats();
      h.setRaw(rawA2);
      h.ctx.offerSave('auto', false);
      assert.equal(h.ctx.getState().saveBusy, true);
      assert.equal(h.stats.workerPosts.length, 1);
      assert.equal(h.stats.workerPosts[0].rewards174, false);
      h.setQuerySelector(sel => sel === '#screen-underground.active' ? {} : null);
      h.ctx.flow.wake('vis');
      assert(h.ctx.getState().savePending, `${label}/S5b: flag-changed in-flight queues upgraded savePending`);
      assert.equal(h.ctx.getState().savePending.rewards174, true);
      h.drainJobs();
      assert.equal(h.stats.workerPosts.length, 2);
      assert.equal(h.stats.workerPosts[1].rewards174, true);
      h.setQuerySelector(() => null);

      // 5c: Newer raw arrives while job #1 is in-flight -> queued into savePending
      h.resetStats();
      const raw5c1 = JSON.stringify(makeSyntheticSaveObject({ trainerId: 1001, wildN: 520, monCount: 120 }));
      const raw5c2 = JSON.stringify(makeSyntheticSaveObject({ trainerId: 1001, wildN: 521, monCount: 120 }));
      h.setRaw(raw5c1);
      h.ctx.offerSave('auto', false);
      h.setRaw(raw5c2);
      h.ctx.flow.wake('online');
      assert.equal(h.ctx.syncInFlight578(), true, 'pending replacement keeps previous snapshot visible');
      assert.equal(h.ctx.getState().savePending.raw, raw5c2, `${label}/S5c: newer raw queued while in-flight`);
      h.drainJobs();
      assert.equal(h.ctx.getState().saveSnapshot.wildN, 521);
      assert.equal(h.ctx.syncInFlight578(), false, 'caught up after worker drain');

      // 5d: Orphaned sequence gap (saveBusy=false, saveApplied !== saveSequence) -> forces resync
      h.setAutoFinish(true);
      h.resetStats();
      h.ctx.setSaveState({ saveApplied: h.ctx.getState().saveSequence - 1, saveBusy: false });
      h.pageshowPersisted();
      assert.equal(h.stats.workerPosts.length, 1, `${label}/S5d: sequence gap forces resync`);
      assert.equal(h.ctx.getState().saveApplied, h.ctx.getState().saveSequence);

      // 5e: Action in-flight (AUTO.who active) on online -> forces confirmation read
      h.resetStats();
      h.ctx.AUTO.who = 'travel';
      h.ctx.AUTO.until = h.getNow() + 10000;
      h.bus.win.dispatchEvent('online');
      assert.equal(h.stats.workerPosts.length, 1, `${label}/S5e: active AUTO action forces confirmation read`);
      h.ctx.AUTO.who = ''; h.ctx.AUTO.until = 0;
    }

    // --- S6: 待结算 (route receipt '等待存档确认', wild sync31, hunt.pending, roamJob222.pending) ---
    {
      // 6a: routeSession108 history pending settlement
      const h = createIntegratedHarness(src, PCP, { initialRaw: rawA });
      h.ctx.AUTO.who = 'travel'; h.ctx.AUTO.until = h.getNow() + 15000;
      const req = h.ctx.flow.begin(53, 'switch');
      assert(req);
      req.sent();
      h.ctx.AUTO.who = ''; h.ctx.AUTO.until = 0;
      const owner = h.ctx.PCP.ugOwner(h.ctx.getState().saveSnapshot);
      assert.equal(h.ctx.flow.history(owner)[0].outcome, '等待存档确认');
      h.resetStats();
      h.hideAndShow();
      assert.equal(h.stats.workerPosts.length, 1, `${label}/S6a: pending route receipt forces read on wake`);
      // Settle the route (chapter arrived at 53)
      const rawArrived = JSON.stringify(makeSyntheticSaveObject({ trainerId: 1001, chapter: 53, wildN: 500, monCount: 120 }));
      h.setRaw(rawArrived);
      h.ctx.offerSave('auto', false);
      h.ctx.flow.pulse();
      assert.equal(h.ctx.flow.history(owner)[0].outcome, '已确认');
      h.resetStats();
      h.hideAndShow();
      assert.equal(h.stats.workerPosts.length, 0, `${label}/S6a: settled receipt -> subsequent unchanged wake 0 reads`);

      // 6b: wildLockRec sync31 (wild shiny pending unlock)
      h.ctx.wildLockRec = { status: 'sync31' };
      h.resetStats();
      h.pageshowPersisted();
      assert.equal(h.stats.workerPosts.length, 1, `${label}/S6b: wild sync31 forces read on wake`);
      h.ctx.wildLockRec = null;

      // 6c: hunt.pending & roamJob222.pending
      h.ctx.hunt = { pending: { key: 'lum', time: h.getNow() } };
      h.resetStats();
      h.pageshowPersisted();
      assert.equal(h.stats.workerPosts.length, 1, `${label}/S6c: hunt.pending forces read on wake`);
      h.ctx.hunt = null;

      h.ctx.roamJob222 = { pending: { at: h.getNow(), stock: 3 } };
      h.resetStats();
      h.pageshowPersisted();
      assert.equal(h.stats.workerPosts.length, 1, `${label}/S6d: roamJob222.pending forces read on wake`);
      h.ctx.roamJob222 = null;
    }

    // --- S7: 换号 (account switch: localStorage switch normal & pureAFK, owner mismatch, in-place mutation) ---
    {
      for (const pureAFK of [false, true]) {
        const h = createIntegratedHarness(src, PCP, { initialRaw: rawA, pureAFK });
        h.ctx.flow.pulse();
        h.resetStats();
        h.bus.doc.hidden = true; h.bus.doc.dispatchEvent('visibilitychange');
        h.setRaw(rawB);
        h.bus.doc.hidden = false; h.bus.doc.dispatchEvent('visibilitychange');
        assert.equal(h.stats.workerPosts.length, 1, `${label}/S7a(afk=${pureAFK}): account switch in localStorage reads once`);
        assert.equal(h.ctx.getState().saveSnapshot.seed.id, 2002);
        // Immediate follow-up unchanged wake (without pulse in between) must NOT do a redundant read
        h.resetStats();
        h.pageshowPersisted();
        assert.equal(h.stats.workerPosts.length, 0, `${label}/S7a(afk=${pureAFK}): follow-up unchanged wake after account switch -> 0 reads`);
      }

      // 7b: saveSnapshot.seed vs saveObject.trainer mismatch -> forces read
      const h2 = createIntegratedHarness(src, PCP, { initialRaw: rawA });
      h2.ctx.getState().saveObject.trainer = { id: 9999, since: 1799999999999 };
      h2.resetStats();
      h2.pageshowPersisted();
      assert.equal(h2.stats.workerPosts.length, 1, `${label}/S7b: snapshot/object trainer mismatch forces read`);

      // 7c: Synthetic in-place seed mutation without bumping saveApplied -> forces 1 read, no loop
      const h3 = createIntegratedHarness(src, PCP, { initialRaw: rawA });
      h3.ctx.flow.pulse();
      h3.ctx.getState().saveSnapshot.seed.id = 8888;
      h3.ctx.getState().saveObject.trainer.id = 8888;
      h3.resetStats();
      h3.ctx.flow.wake('pageshow');
      assert.equal(h3.stats.workerPosts.length, 1, `${label}/S7c: in-place owner change forces 1 read`);
      h3.resetStats();
      h3.ctx.flow.wake('pageshow');
      assert.equal(h3.stats.workerPosts.length, 0, `${label}/S7c: no repeat loop after resync`);
    }

    // --- S8: 跨日 (Paris game-day rollover, local midnight rollover, same-day multi-hour negative control, pureAFK) ---
    {
      // 8a: Paris game-day rollover (23:55 Paris -> 00:05 Paris, 0 bytes changed in localStorage!)
      for (const pureAFK of [false, true]) {
        const t1 = Date.parse('2026-12-24T23:55:00+01:00');
        const t2 = Date.parse('2026-12-25T00:05:00+01:00');
        const t3 = Date.parse('2026-12-25T00:10:00+01:00');
        const h = createIntegratedHarness(src, PCP, { initialRaw: rawA, startNow: t1, pureAFK });
        assert.equal(PCP.ugDate(h.ctx.getState().saveSnapshot.readAt), '2026-12-24');
        h.bus.doc.hidden = true; h.bus.doc.dispatchEvent('visibilitychange');
        h.setNow(t2);
        h.resetStats();
        h.bus.doc.hidden = false; h.bus.doc.dispatchEvent('visibilitychange');
        assert.equal(h.stats.workerPosts.length, 1, `${label}/S8a(afk=${pureAFK}): Paris cross-day forces refresh even when raw unchanged`);
        assert.equal(PCP.ugDate(h.ctx.getState().saveSnapshot.readAt), '2026-12-25');
        if (!pureAFK) assert.equal(h.ctx.getState().saveSnapshot.raidDaily.day, '2026-12-25');
        // Follow-up same-day unchanged wake -> 0 reads
        h.setNow(t3);
        h.resetStats();
        h.hideAndShow();
        assert.equal(h.stats.workerPosts.length, 0, `${label}/S8a(afk=${pureAFK}): same-day follow-up wake -> 0 reads`);
      }

      // 8b: Local calendar midnight rollover (same Paris day: 16:55 -> 17:05 Paris = 23:55 -> 00:05 UTC+8)
      const localMid1 = new Date(2026, 11, 24, 23, 55, 0).getTime();
      const localMid2 = new Date(2026, 11, 25, 0, 5, 0).getTime();
      const localMid3 = new Date(2026, 11, 25, 0, 10, 0).getTime();
      const hLoc = createIntegratedHarness(src, PCP, { initialRaw: rawA, startNow: localMid1 });
      hLoc.bus.doc.hidden = true; hLoc.bus.doc.dispatchEvent('visibilitychange');
      hLoc.setNow(localMid2);
      hLoc.resetStats();
      hLoc.bus.doc.hidden = false; hLoc.bus.doc.dispatchEvent('visibilitychange');
      assert.equal(hLoc.stats.workerPosts.length, 1, `${label}/S8b: local midnight rollover forces refresh`);
      hLoc.setNow(localMid3);
      hLoc.resetStats();
      hLoc.hideAndShow();
      assert.equal(hLoc.stats.workerPosts.length, 0, `${label}/S8b: same local day follow-up -> 0 reads`);

      // 8c: Hourly weather and day/night must refresh even with unchanged save bytes.
      const same1 = new Date(2026, 11, 25, 10, 0, 0).getTime();
      const same2 = new Date(2026, 11, 25, 12, 0, 0).getTime();
      const hSame = createIntegratedHarness(src, PCP, { initialRaw: rawA, startNow: same1 });
      assert.equal(PCP.ugDate(same1), PCP.ugDate(same2));
      hSame.bus.doc.hidden = true; hSame.bus.doc.dispatchEvent('visibilitychange');
      hSame.setNow(same2);
      hSame.resetStats();
      hSame.bus.doc.hidden = false; hSame.bus.doc.dispatchEvent('visibilitychange');
      assert.equal(hSame.stats.workerPosts.length, 1, 'cross-hour weather');
      hSame.resetStats();
      hSame.ctx.getState().saveSnapshot.program8={day:'2025-10-25'};
      hSame.hideAndShow();
      assert.equal(hSame.stats.workerPosts.length, 0, 'old schedule does not trigger a parse per resume');
      const hBuff=createIntegratedHarness(src,PCP,{initialRaw:rawA,startNow:same1});
      hBuff.ctx.getState().saveObject.buffs={atk:{until:same1+2000}};
      hBuff.setNow(same1+7000);
      hBuff.resetStats();
      hBuff.hideAndShow();
      assert.equal(hBuff.stats.workerPosts.length, 1, 'buff expired while hidden');
      hBuff.hideAndShow();
      assert.equal(hBuff.stats.workerPosts.length, 1, 'no repeat');
      hBuff.setNow(same1);
      hBuff.hideAndShow();
      assert.equal(hBuff.stats.workerPosts.length, 2, 'backwards clock');
      // 8d: Minimal snapshot lacking readAt/raidDaily/program8 falls back to seenDay/prior across midnight
      const tMin1 = Date.parse('2026-12-24T23:55:00+01:00');
      const tMin2 = Date.parse('2026-12-25T00:05:00+01:00');
      const hMin = createIntegratedHarness(src, PCP, { initialRaw: rawA, startNow: tMin1 });
      const stMin = hMin.ctx.getState();
      delete stMin.saveSnapshot.readAt;
      delete stMin.saveSnapshot.raidDaily;
      delete stMin.saveSnapshot.program8;
      hMin.ctx.flow.pulse();
      hMin.bus.doc.hidden = true; hMin.bus.doc.dispatchEvent('visibilitychange');
      hMin.setNow(tMin2);
      hMin.resetStats();
      hMin.bus.doc.hidden = false; hMin.bus.doc.dispatchEvent('visibilitychange');
      assert.equal(hMin.stats.workerPosts.length, 1, `${label}/S8d: fallback seenDay/prior catches cross-day without readAt/raidDaily`);
    }
  }

  // =========================================================================
  // T3: Workload-Reduction A/B Benchmark (1,200-mon synthetic save, warmup + 7 alternating rounds)
  // =========================================================================
  const bigSaveBase = JSON.stringify(makeSyntheticSaveObject({ trainerId: 7777, wildN: 1000, monCount: 1200 }));
  const bigSaveChanges = Array.from({ length: 5 }, (_, k) =>
    JSON.stringify(makeSyntheticSaveObject({ trainerId: 7777, wildN: 1001 + k, battles: 9001 + k, monCount: 1200 }))
  );
  const payloadKB = +(Buffer.byteLength(bigSaveBase, 'utf8') / 1024).toFixed(1);

  function runWorkload(src, mode) {
    const tDay1 = Date.parse('2026-12-24T14:00:00+01:00');
    const tDay2 = Date.parse('2026-12-25T00:05:00+01:00');
    const h = createIntegratedHarness(src, PCP, { initialRaw: bigSaveBase, startNow: tDay1 });
    h.resetStats();
    const t0 = performance.now();

    if (mode === 'unchanged20') {
      // 20 unchanged wake events: 15 visibilitychange + 2 online + 3 pageshow(persisted)
      for (let i = 0; i < 15; i++) h.hideAndShow();
      for (let i = 0; i < 2; i++) h.offlineAndOnline();
      for (let i = 0; i < 3; i++) h.pageshowPersisted();
    } else {
      // Mixed realistic 27-wake session:
      // 20 unchanged wakes + 5 changed-save wakes + 1 resume-ticket wake + 1 Paris cross-day wake
      for (let i = 0; i < 10; i++) h.hideAndShow();
      for (let k = 0; k < 5; k++) {
        h.bus.doc.hidden = true; h.bus.doc.dispatchEvent('visibilitychange');
        h.setRaw(bigSaveChanges[k]);
        h.bus.doc.hidden = false; h.bus.doc.dispatchEvent('visibilitychange');
      }
      // 1 resume ticket wake
      const owner = h.ctx.PCP.ugOwner(h.ctx.getState().saveSnapshot);
      const ticket = { owner, resume: 'houndoominite', detail: { kind: 'drop' } };
      h.ctx.window.__pcpResetTicket108 = () => ticket;
      h.ctx.flow.keep(ticket);
      h.hideAndShow();
      h.ctx.flow.pulse();
      h.ctx.window.__pcpResetTicket108 = () => null;
      h.ctx.pending105 = null;
      h.ctx.flow.keep(null);
      // 1 Paris cross-day wake (unchanged bytes)
      h.bus.doc.hidden = true; h.bus.doc.dispatchEvent('visibilitychange');
      h.setNow(tDay2);
      h.bus.doc.hidden = false; h.bus.doc.dispatchEvent('visibilitychange');
      // 10 more unchanged wakes (5 vis + 2 online + 3 pageshow) on day 2
      for (let i = 0; i < 5; i++) h.hideAndShow();
      for (let i = 0; i < 2; i++) h.offlineAndOnline();
      for (let i = 0; i < 3; i++) h.pageshowPersisted();
    }

    const ms = performance.now() - t0;
    return {
      ms,
      offers: h.stats.offerCalls.length,
      workers: h.stats.workerPosts.length,
      parses: h.stats.jsonParses,
      slims: h.stats.slimCalls,
      ready: h.stats.saveReadyEvents,
      rawReads: h.stats.rawReads
    };
  }

  const variants = [['base',baseSrc],['current',src]];
  const median = arr => {
    const s = [...arr].sort((a, b) => a - b);
    return s[Math.floor(s.length / 2)];
  };

  const bench = {};
  for (const mode of ['unchanged20', 'mixed27']) {
    // Warmup
    for (const [, src] of variants) runWorkload(src, mode);
    const times = Object.fromEntries(variants.map(([k]) => [k, []]));
    const counts = {};
    const ROUNDS = 7;
    for (let r = 0; r < ROUNDS; r++) {
      const order = r % 2 === 0 ? variants : [...variants].reverse();
      for (const [k, src] of order) {
        const res = runWorkload(src, mode);
        times[k].push(res.ms);
        counts[k] = { offers: res.offers, workers: res.workers, parses: res.parses, slims: res.slims, ready: res.ready, rawReads: res.rawReads };
      }
    }
    bench[mode] = {};
    const baseMs = median(times.base);
    for (const [k] of variants) {
      const medMs = median(times[k]);
      bench[mode][k] = {
        ...counts[k],
        medianMs: +medMs.toFixed(2),
        cpuRatioPct: +((medMs / baseMs) * 100).toFixed(1)
      };
    }
  }

  const {unchanged20:u,mixed27:m}=bench;
  for(const metric of ['workers','parses','ready']){
    assert.deepEqual([u.base[metric],u.current[metric],m.base[metric],m.current[metric]],[20,0,27,7],metric);
  }
  assert.equal(u.base.offers,52);
  // Visibility still checks all 15 times. Both unchanged online events use
  // the route session's existing read, without a second offer to the parser.
  assert.equal(u.current.offers,15);
  console.log(JSON.stringify({baseline:BASE_REV,payloadKB,bench},null,2));
  console.log('PASS foreground 8 scenario groups, wild probe, receipt and clock boundaries');
}
main().catch(e=>{console.error(e);process.exitCode=1});
