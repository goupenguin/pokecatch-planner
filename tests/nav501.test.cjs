'use strict';
// Offline synthetic verification for nav501 (945151d wildTakeover / wlClickMapChapter / wildLockTick).
// Zero private saves, zero network, zero writes to tracked files.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { execFileSync } = require('node:child_process');

const repoRoot = path.resolve(__dirname, '..');
const gitShow = rel => execFileSync('git', ['show', '945151d:' + rel], {
  cwd: repoRoot, encoding: 'utf8', maxBuffer: 32 << 20
});

const baseGame=gitShow('chrome/game.js');
const read=f=>fs.readFileSync(path.join(repoRoot,'chrome',f),'utf8');
const coreSrc=read('core.js'),wildData=JSON.parse(read('data/wild.json')),patchedGame=read('game.js');

const CH88 = wildData.ch.find(c => c.i === 88);
assert.equal(CH88.reg, 'kalos');
assert.deepEqual(CH88.routes.map(r => [r.nm, r.wild]), [
  ['Route 10', 3],
  ['Route 11', 3],
  ['Grotte Miroitante', 4],
  ['Yantreizh', 2],
]);

function kalos5Nodes(opts = {}) {
  const nodes = [
    { name: 'Route 10', type: 'wild' },
    { name: 'Route 10', type: 'wild' },
    { name: 'Route 10', type: 'wild' },
    { name: 'Route 10', type: 'trainer' },
    { name: 'Route 10', type: 'trainer' },
    { name: 'Route 10', type: 'trainer' },
    { name: 'Route 10', type: 'item' },
    { name: 'Cromlac\u2019h', type: 'heal' },
    { name: 'Route 11', type: 'wild' },
    { name: 'Route 11', type: 'wild' },
    { name: 'Route 11', type: 'wild' },
    { name: 'Route 11', type: 'trainer' },
    { name: 'Route 11', type: 'trainer' },
    { name: 'Route 11', type: 'trainer' },
    { name: 'Route 11', type: 'item' },
    { name: 'Grotte Miroitante', type: 'wild' },
    { name: 'Grotte Miroitante', type: 'wild' },
    { name: 'Grotte Miroitante', type: 'wild' },
    { name: 'Grotte Miroitante', type: 'wild' },
    { name: 'Grotte Miroitante', type: 'trainer' },
    { name: 'Grotte Miroitante', type: 'trainer' },
    { name: 'Grotte Miroitante', type: 'item' },
    { name: 'Yantreizh', type: 'heal' },
    { name: 'Yantreizh', type: 'wild' },
    { name: 'Yantreizh', type: 'wild' },
    { name: 'Yantreizh', type: 'trainer' },
    { name: 'Ar\u00e8ne de Yantreizh', type: 'gym' },
  ];
  if (opts.phenomAt != null) nodes[opts.phenomAt].phenom = true;
  if (opts.roamerAt != null) nodes[opts.roamerAt].roamer = 144;
  return nodes;
}

function otherNodes(name = 'Grotte Cyclop\u00e9enne') {
  return Array.from({ length: 6 }, () => ({ name, type: 'wild' }));
}

function sliceBetween(src, start, end) {
  const a = src.indexOf(start);
  const b = src.indexOf(end, a + start.length);
  assert(a >= 0 && b > a, 'slice not found: ' + start + ' -> ' + end);
  return src.slice(a, b);
}

// Synthetic DOM + runtime harness extracting exact functions from game.js and core.js.
function createHarness(gameSrc, opts = {}) {
  const realm = { self: null };
  realm.self = realm;
  vm.createContext(realm);
  vm.runInContext(coreSrc, realm, { filename: 'core.js' });
  const PCP = realm.PCP;

  let now = opts.now ?? Date.parse('2026-12-25T12:00:00Z');
  const ls = new Map();
  const ss = new Map();
  const winEvents = new Map();
  const clicks = [];
  const trails = [];
  const panelMsgs = [];
  const scheduled = [];
  const offerSaves = [];
  let fastTimerId = 0;
  let activeFastTimer = null;

  const domState = {
    screen: opts.screen || 'adventure',
    casinoTab: opts.casinoTab || 'slots',
    casinoAuto: !!opts.casinoAuto,
    sleeping: !!opts.sleeping,
    mapRegion: opts.mapRegion || 'unova',
    mapSelected: opts.mapSelected ?? 83,
    mapChTab: opts.mapChTab || 'chapter',
    modalOpen: false,
    tabModal: false,
  };

  const elCache = new Map();
  function makeEl(desc) {
    const classes = new Set(desc.classes || []);
    const dataset = { ...(desc.dataset || {}) };
    let el = elCache.get(desc.tag);
    if (!el) {
      el = {
        id: desc.id || '',
        isConnected: true,
        disabled: !!desc.disabled,
        hidden: false,
        style: {},
        dataset,
        classList: {
          contains: c => el._classes.has(c),
          add: c => el._classes.add(c),
          remove: c => el._classes.delete(c),
        },
        getClientRects: () => [{ width: 40, height: 24 }],
        getBoundingClientRect: () => ({ width: 40, height: 24 }),
        scrollIntoView() {},
        matches(sel) {
          if (sel === '[data-restart="9"]') return el.dataset.restart === '9';
          return false;
        },
        click() {
          clicks.push(desc.tag);
          el._onClick?.();
        },
      };
      elCache.set(desc.tag, el);
    }
    el.id = desc.id || '';
    el.disabled = !!desc.disabled;
    el.dataset = dataset;
    el._classes = classes;
    el._onClick = desc.onClick;
    return el;
  }

  let saveObj = null;
  const hooks = {
    onMapOpen: null,
    onRegionClick: null,
    onRowClick: null,
    onGoClick: null,
    onRestartClick: null,
    onBeforeWaitStep: null,
    onAfterClickSave: null,
  };

  function writeSave(obj, syncSnap = true) {
    saveObj = structuredClone(obj);
    const raw = JSON.stringify(saveObj);
    ls.set('gachamon-save-v1', raw);
    if (syncSnap) applySaveToSnapshot();
    return raw;
  }

  function applySaveToSnapshot() {
    const raw = ls.get('gachamon-save-v1') || '';
    const parsed = JSON.parse(raw);
    const snap = PCP.lockSnapshot(parsed);
    snap.story = {
      chapter: parsed.adv.chapter,
      unlocked: parsed.adv.unlocked,
      activity: parsed.adv.tower ? 'tower' : parsed.adv.league ? 'league' : parsed.adv.event ? 'event' : parsed.adv.zone ? 'zone' : null,
    };
    snap.lockOnly = false;
    ctx.saveRaw = raw;
    ctx.saveObject = parsed;
    ctx.saveSnapshot = snap;
    ctx.saveSequence++;
    ctx.saveApplied = ctx.saveSequence;
  }

  function defaultGoChapter(ci) {
    const s = JSON.parse(ls.get('gachamon-save-v1'));
    const b = s.adv.battle;
    if (b?.kind === 'wild' && Number.isInteger(b.wk) && s.wildN === b.wk + 1) s.wildN = b.wk;
    s.adv.chapter = ci;
    s.adv.node = 0;
    s.adv.battle = null;
    s.adv.pending = null;
    s.adv.event = null;
    s.adv.zone = null;
    s.adv.tower = null;
    s.adv.league = null;
    s.adv.nodes = ci === 88 ? kalos5Nodes() : otherNodes('ch-' + ci);
    ls.set('gachamon-save-v1', JSON.stringify(s));
    domState.screen = 'adventure';
  }

  function querySelectorAll(sel) {
    const parts = sel.split(',').map(s => s.trim());
    const out = [];
    for (const p of parts) {
      if (p === '#screen-map.active' && domState.screen === 'map') out.push(makeEl({ tag: 'screen-map' }));
      else if (p === '#screen-adventure.active' && domState.screen === 'adventure') out.push(makeEl({ tag: 'screen-adventure' }));
      else if (p === '#screen-casino.active' && domState.screen === 'casino') out.push(makeEl({ tag: 'screen-casino', dataset: { tab: domState.casinoTab } }));
      else if (p === '#screen-raid.active' && domState.screen === 'raid') out.push(makeEl({ tag: 'screen-raid' }));
      else if (p === 'html.sleeping' && domState.sleeping) out.push(makeEl({ tag: 'sleeping' }));
      else if (p === '.sleep-fx' && domState.sleeping) out.push(makeEl({ tag: 'sleep-fx' }));
      else if (p === '#modal-root.open' && domState.modalOpen) out.push(makeEl({ tag: 'modal-root' }));
      else if (p === '#modal-root.open .tab-modal' && domState.tabModal) out.push(makeEl({ tag: 'tab-modal' }));
      else if (p === '[data-screen="map"]' || p === '#chapter-btn') {
        out.push(makeEl({
          tag: p === '#chapter-btn' ? 'chapter-btn' : 'tab-map',
          id: p === '#chapter-btn' ? 'chapter-btn' : '',
          onClick() {
            domState.screen = 'map';
            hooks.onMapOpen?.();
          },
        }));
      } else if (p === '#tabs [data-screen="adventure"]:not(.locked)' || p === '[data-screen="adventure"]:not(.locked)') {
        out.push(makeEl({
          tag: 'tab-adventure',
          onClick() { domState.screen = 'adventure'; },
        }));
      } else if (domState.screen === 'map') {
        if (p === '#screen-map.active .mp-row[data-ch]' || p === '#screen-map.active .rg.open[data-rg]') {
          out.push(makeEl({ tag: 'map-ready' }));
        }
        let m;
        if ((m = /^#screen-map\.active \.rg\.open\[data-rg="([^"]+)"\](\.active)?$/.exec(p))) {
          const rg = m[1], wantActive = !!m[2];
          if (!wantActive || domState.mapRegion === rg) {
            out.push(makeEl({
              tag: 'rg:' + rg,
              classes: domState.mapRegion === rg ? ['rg', 'open', 'active'] : ['rg', 'open'],
              dataset: { rg },
              onClick() {
                domState.mapRegion = rg;
                hooks.onRegionClick?.(rg);
              },
            }));
          }
        } else if ((m = /^#screen-map\.active \.mp-row(\.sel)?\[data-ch="([^"]+)"\]$/.exec(p))) {
          const wantSel = !!m[1], chKey = m[2], ci = Number(chKey);
          const chObj = wildData.ch.find(c => c.i === ci);
          if (chObj && chObj.reg === domState.mapRegion && (!wantSel || String(domState.mapSelected) === chKey)) {
            out.push(makeEl({
              tag: 'row:' + chKey,
              classes: String(domState.mapSelected) === chKey ? ['mp-row', 'sel'] : ['mp-row'],
              dataset: { ch: chKey },
              onClick() {
                domState.mapSelected = ci;
                hooks.onRowClick?.(ci);
              },
            }));
          }
        } else if (p === '#screen-map.active [data-ch-tab="chapter"]') {
          out.push(makeEl({
            tag: 'tab:chapter',
            classes: domState.mapChTab === 'chapter' ? ['on'] : [],
            onClick() { domState.mapChTab = 'chapter'; },
          }));
        } else if ((m = /^#screen-map\.active \.mp-restart\[data-restart="(\d+)"\]$/.exec(p))) {
          const ci = Number(m[1]);
          const cur = JSON.parse(ls.get('gachamon-save-v1') || '{}');
          const inAct = !!(cur.adv?.event || cur.adv?.zone || cur.adv?.tower || cur.adv?.league);
          if (domState.mapSelected === ci && domState.mapChTab === 'chapter' && cur.adv?.chapter === ci && !inAct) {
            out.push(makeEl({
              tag: 'restart:' + ci,
              dataset: { restart: String(ci) },
              onClick() {
                if (hooks.onRestartClick) hooks.onRestartClick(ci, defaultGoChapter);
                else defaultGoChapter(ci);
              },
            }));
          }
        } else if ((m = /^#screen-map\.active \.mp-go\[data-go="([^"]+)"\](:not\(\[disabled\]\))?$/.exec(p))) {
          const ci = Number(m[1]);
          const cur = JSON.parse(ls.get('gachamon-save-v1') || '{}');
          const inAct = !!(cur.adv?.event || cur.adv?.zone || cur.adv?.tower || cur.adv?.league);
          if (domState.mapSelected === ci && domState.mapChTab === 'chapter' && (cur.adv?.chapter !== ci || inAct)) {
            out.push(makeEl({
              tag: 'go:' + ci,
              dataset: { go: String(ci) },
              onClick() {
                if (hooks.onGoClick) hooks.onGoClick(ci, defaultGoChapter);
                else defaultGoChapter(ci);
              },
            }));
          }
        }
      }
    }
    return out;
  }

  const document = {
    hidden: false,
    querySelectorAll,
    querySelector: sel => querySelectorAll(sel)[0] || null,
    getElementById(id) {
      if (id === 'screen-casino') {
        return {
          dataset: { tab: domState.casinoTab },
          classList: { contains: c => c === 'active' && domState.screen === 'casino' },
          querySelector: sel => domState.casinoAuto && sel.includes('cs-auto') ? {} : null,
        };
      }
      return null;
    },
  };

  const ctx = {
    console,
    PCP,
    Date: class FakeDate extends Date {
      constructor(...a) { super(...(a.length ? a : [now])); }
      static now() { return now; }
    },
    window: {
      setTimeout(fn, ms = 0) {
        const id = scheduled.length + 1;
        scheduled.push({ id, fn, at: now + ms, cancelled: false });
        return id;
      },
      clearTimeout(id) {
        const item = scheduled.find(x => x.id === id);
        if (item) item.cancelled = true;
      },
    },
    setTimeout(fn, ms = 0) { return ctx.window.setTimeout(fn, ms); },
    clearTimeout(id) { return ctx.window.clearTimeout(id); },
    navigator: { onLine: true },
    document,
    qs588: selector=>document.querySelector(selector),
    swallow588(_where,error){throw error},
    getComputedStyle: () => ({ visibility: 'visible', display: 'block', opacity: '1' }),
    localStorage: {
      getItem: k => (ls.has(k) ? ls.get(k) : null),
      setItem: (k, v) => ls.set(k, String(v)),
      removeItem: k => ls.delete(k),
    },
    sessionStorage: {
      getItem: k => (ss.has(k) ? ss.get(k) : null),
      setItem: (k, v) => ss.set(k, String(v)),
      removeItem: k => ss.delete(k),
    },
    onWin(name, fn) {
      if (!winEvents.has(name)) winEvents.set(name, []);
      winEvents.get(name).push(fn);
    },
    dead: () => false,
    paused: false,
    pureAFK: false,
    deepIdleActive583: false,
    queueReady: true,
    conflict103: () => false,
    conflictMsg103: 'conflict',
    tabOwner: { tick: () => true, blocked: false },
    automation212: {
      start(name, ms, fn) {
        activeFastTimer = { id: ++fastTimerId, name, ms, fn };
        return activeFastTimer.id;
      },
      stop(id) {
        if (activeFastTimer?.id === id) activeFastTimer = null;
      },
    },
    wildFastTimer: 0,
    wildData,
    wildSpecies: { sp: { 133: { n: '伊布' }, 299: { n: '朝北鼻' }, 29: { n: '尼多兰' }, 524: { n: '石丸子' } }, regions: { kalos: { ids: [133] } } },
    MEGA: null,
    huntRates: null,
    huntEvo: null,
    wildLock: null,
    wildLockQueue: { v: 1, updatedAt: 1, edit31: 1, items: [] },
    wildLockRec: null,
    wildLockNotice: null,
    wildNav: false,
    wildLast: 0,
    wlLastTickSig: '',
    wlHandoffSig: '',
    wlStats: { ticks: 0, skips: 0, reconciles: 0, driftChecks: 0 },
    WL_MARGIN: 12,
    hunt: null,
    huntBusy: false,
    saveRaw: '',
    saveObject: null,
    saveSnapshot: null,
    saveSequence: 0,
    saveApplied: 0,
    saveBusy: false,
    rawSave: () => ls.get('gachamon-save-v1') || '',
    wlFindCh: (ci, reg, label) => wildData.ch.find(c => c.i === ci) || (reg && label ? wildData.ch.find(c => c.reg === reg && c.label === label) : null) || null,
    noteLockTrail(lock, s, text, when, ev) { trails.push({ ev, text, ch: s?.rst?.ch, node: s?.rst?.node, n: s?.wildN }); },
    syncWildLockToPanel(msg) { if (msg) panelMsgs.push(msg); },
    persistWildLockQueue(q, opts) {
      ctx.wildLockQueue = q;
      ctx.wildLock = PCP.wildLockQueueActive(q);
      if (opts && opts.rec !== undefined) ctx.wildLockRec = opts.rec;
    },
    saveSnipeResults() {},
    closeReview306() {},
    review306: null,
    reviewNear306: () => false,
    tryRescue: () => false,
    huntTick() {},
    wildLockDrift: () => null,
    wildNm: id => '#' + id,
    syncWatch() {},
    pilot7: null,
    pilotLast7: 0,
    travelling: false,
    idleReceipt164() {},
    roamJob222: null,
    cancelRoute106() {},
    cancel105() {},
    home105() {},
    offerSave(reason, force) {
      offerSaves.push({ reason, force });
      if (opts.autoApplyOfferSave) applySaveToSnapshot();
      return false;
    },
    rawSleep: async ms => {
      now += ms;
      hooks.onBeforeWaitStep?.(now);
      await Promise.resolve();
    },
  };
  ctx.globalThis = ctx;
  ctx.self = ctx;
  ctx.window.document = document;
  ctx.window.localStorage = ctx.localStorage;
  ctx.window.sessionStorage = ctx.sessionStorage;

  vm.createContext(ctx);

  // Load exact slices from game.js: control20/autoTake/autoFree, readRawWildLive..wildTakeover, wildLockTick, casinoHold164, routeSession108, capture441.
  const code = [
    'const rawTimers588=new Set(),stopped588=false;',
    gameSrc.includes('function rawTimer588(')?sliceBetween(gameSrc, 'function rawTimer588(', 'function rawFrame588('):'',
    gameSrc.match(/^function stopWildFastTimer\(\).*$/m)?.[0]||'',
    sliceBetween(gameSrc, 'const AUTO={who:', 'let tickClockAFK='),
    sliceBetween(gameSrc, 'function wildFresh(){', '// 0.4.24（POK-17）+ 0.4.26 修复'),
    sliceBetween(gameSrc, 'function wildLockTick(){', 'function targets212('),
    sliceBetween(gameSrc, 'globalThis.__pcpCasinoHold164=(who=\'\')=>{', 'const pilotKey7='),
    sliceBetween(gameSrc, 'function routeSession108(){', '// One small numeric receipt'),
    sliceBetween(gameSrc, 'let pending105=null', 'window.__pcpScheduled110='),
    'this.__nav501 = { getWildNav:()=>wildNav, getWildLast:()=>wildLast, setWildLast:v=>{wildLast=v}, getTrip:()=>captureTrip441, setTrip:v=>{captureTrip441=v}, getEpoch:()=>captureEpoch441, getFlow:()=>window.__pcpFlow108, getControl:()=>control20, getAuto:()=>AUTO, getRec:()=>wildLockRec, getLock:()=>wildLock, getFastTimer:()=>wildFastTimer, syncWildFastTimer, readRawWildLive, wildTakeover, wlClickMapChapter, wildLockTick, captureStart441, captureLive441 };',
  ].join('\n');

  vm.runInContext(code, ctx, { filename: 'game.js' });

  function fireWin(name, event = {}) {
    for (const fn of winEvents.get(name) || []) fn(event);
  }

  function advance(ms) { now += ms; }

  function runDueTimers() {
    const due = scheduled.filter(t => !t.cancelled && t.at <= now);
    for (const t of due) {
      t.cancelled = true;
      t.fn();
    }
  }

  return {
    PCP, ctx, domState, hooks, clicks, trails, panelMsgs, offerSaves,
    ls, ss, writeSave, applySaveToSnapshot, defaultGoChapter, fireWin, advance, runDueTimers,
    api: ctx.__nav501,
    getFastTimerObj: () => activeFastTimer,
    getNow: () => now,
  };
}

// Find a deterministic synthetic shiny ordinal for trainer {since:100, id:7} using core.js roll.
const shinyAt = (() => {
  const realm = { self: null };
  realm.self = realm;
  vm.createContext(realm);
  vm.runInContext(coreSrc, realm, { filename: 'core.js' });
  const R = realm.PCP.mkRoll(wildData.key, 100, 7);
  const hit = realm.PCP.predictWildShiny(R, 100, wildData.shinyRate || 1 / 2048);
  assert(hit && Number.isInteger(hit.at), 'synthetic shiny ordinal found');
  return hit.at;
})();

function makeSave({ chapter = 88, node = 8, wildN = shinyAt - 2, battle = null, trainer = { since: 100, id: 7 }, nodes = null, tower = null, event = null, unlocked = 101 } = {}) {
  return {
    trainer,
    wildN,
    mons: [],
    dex: {},
    buffs: {},
    items: {},
    adv: {
      chapter,
      unlocked,
      node,
      nodes: nodes || (chapter === 88 ? kalos5Nodes() : otherNodes('ch-' + chapter)),
      battle,
      tower,
      event,
      capture: { on: true, shiny: true },
    },
  };
}

function makeKalos5Lock({ part = 1, nm = 'Route 10', at = shinyAt, id = 133, seed = '100:7' } = {}) {
  return {
    v: 2, uid: 'wl-88-' + at + '-' + id, createdAt: 1, updatedAt: 1,
    seed, id, reg: 'kalos', ci: 88, label: CH88.label, nm, part, at,
  };
}

function armLock(h, lock) {
  h.ctx.wildLockQueue = { v: 1, updatedAt: 1, edit31: 1, items: [lock] };
  h.ctx.wildLock = lock;
}

(async () => {
  // =========================================================================
  // R1: Kalos Ch 5 Segment 1 bypassed by Segment 2 (Route 11) / Segment 3 (Grotte Miroitante)
  //     when .mp-restart click is dropped/delayed on attempt 1 -> unpatched 945151d
  //     falsely confirms arrival at t=0ms (node <= rb.node) AND locks out retries for 8s!
  // =========================================================================
  const N_LEFT3 = shinyAt - 2; // left = 3 (max of Segment 1 Route 10 [1..3])
  const N_LEFT4 = shinyAt - 3; // left = 4 (Segment 2 Route 11 [4..6])
  const N_LEFT5 = shinyAt - 4; // left = 5 (Segment 2 Route 11 [4..6])
  const N_LEFT1 = shinyAt;     // left = 1
  for (const [segLabel, startNode] of [['Segment 2 (Route 11)', 8], ['Segment 3 (Grotte Miroitante)', 15]]) {
    // 1) Reproduce bug on unpatched 945151d
    const bad = createHarness(baseGame);
    const lock = makeKalos5Lock({ part: 1, nm: 'Route 10', at: shinyAt });
    armLock(bad, lock);
    bad.writeSave(makeSave({ chapter: 88, node: startNode, wildN: N_LEFT3 }));
    let restartClicksBad = 0;
    bad.hooks.onRestartClick = () => {
      restartClicksBad++;
      // Attempt 1 dropped/no-op: save stays at Segment 2/3!
    };
    bad.api.wildLockTick();
    // Wait for async wildTakeover
    for (let i = 0; i < 40; i++) await Promise.resolve();
    assert.equal(restartClicksBad, 1, '945151d clicked restart once');
    // BUG REPRODUCED: 945151d falsely marks 'arrived' even though save is still at Segment 2/3!
    assert.equal(bad.trails.at(-1).ev, 'arrived', '945151d BUG: falsely reported arrived while still at ' + segLabel);
    assert.equal(JSON.parse(bad.ls.get('gachamon-save-v1')).adv.node, startNode, 'still stuck at ' + segLabel);
    // And retry 1 second later is BLOCKED by routeSession108's 8-second pending lockout!
    bad.advance(1000);
    bad.api.wildLockTick();
    for (let i = 0; i < 40; i++) await Promise.resolve();
    assert.equal(restartClicksBad, 1, '945151d BUG: retry blocked for 8s while auto-battle burns ' + segLabel);

    // 2) Verify fix on patched nav501
    const good = createHarness(patchedGame);
    armLock(good, makeKalos5Lock({ part: 1, nm: 'Route 10', at: shinyAt }));
    good.writeSave(makeSave({ chapter: 88, node: startNode, wildN: N_LEFT3 }));
    let restartClicksGood = 0;
    good.hooks.onRestartClick = (ci, go) => {
      restartClicksGood++;
      if (restartClicksGood === 1) return; // Attempt 1 dropped/no-op
      go(ci); // Attempt 2 resets chapter to node 0 (Route 10)
    };
    await good.api.wildTakeover(good.ctx.wildLock, CH88, 'restart', { state: 'restart', min: 1, max: 3 });
    assert.equal(restartClicksGood, 1);
    assert.equal(good.trails.at(-1).ev, 'unconfirmed', 'patched detects unconfirmed restart at ' + segLabel);
    assert.equal(good.api.getFlow().history(good.PCP.ugOwner(good.ctx.saveSnapshot))[0].outcome, '未确认', 'flow unlocked immediately for retry');
    assert.equal(good.api.getWildLast(), 0, 'wildLast cleared for immediate retry');

    // Immediate retry (only 50ms later, NOT blocked for 8s!) succeeds and verifies Route 10 Segment 1!
    good.advance(50);
    good.runDueTimers();
    for (let i = 0; i < 60; i++) await Promise.resolve();
    assert.equal(restartClicksGood, 2, 'patched retried immediately without 8s lockout');
    assert.equal(JSON.parse(good.ls.get('gachamon-save-v1')).adv.node, 0, 'restarted to Route 10 (Segment 1)');
    assert.equal(good.trails.at(-1).ev, 'arrived', 'patched verified target segment arrival');
    assert.equal(good.api.getFlow().history(good.PCP.ugOwner(good.ctx.saveSnapshot))[0].outcome, '已确认', 'flow confirmed arrival');
    assert.equal(good.domState.screen, 'adventure', 'returned to adventure after confirmed arrival');
  }
  console.log('PASS R1: Kalos Ch 5 Segment 1 no longer bypassed by Segment 2/3 on dropped/delayed restart');

  // =========================================================================
  // R2: Auto-AFK live battle progression during same-chapter restart
  //     (Route 10 node=1 earlyRestart AND Route 11 node=8 battle tick mid-click)
  // =========================================================================
  for (const [label, startNode] of [['Route 10 node=1 (inTarget=2<left=3)', 1], ['Route 11 node=8', 8]]) {
    // Unpatched 945151d aborts restart whenever wildN/rw ticks during map open!
    const bad = createHarness(baseGame);
    armLock(bad, makeKalos5Lock({ part: 1, nm: 'Route 10', at: shinyAt }));
    bad.writeSave(makeSave({ chapter: 88, node: startNode, wildN: N_LEFT3 }));
    let clicksBad = 0;
    bad.hooks.onRowClick = () => {
      // Auto-AFK starts next wild battle (wildN N_LEFT3 -> N_LEFT3+1, rw=true; eff still 3!) before saveSnapshot refreshes
      bad.writeSave(makeSave({
        chapter: 88, node: startNode, wildN: N_LEFT3 + 1,
        battle: { kind: 'wild', wk: N_LEFT3, enemies: [{ id: 299 }] },
      }), false);
    };
    bad.hooks.onRestartClick = (ci, go) => { clicksBad++; go(ci); };
    await bad.api.wildTakeover(bad.ctx.wildLock, CH88, 'restart', { state: 'restart', min: 1, max: 3 });
    assert.equal(clicksBad, 0, '945151d BUG: aborted restart on live battle start at ' + label);

    // Patched nav501 verifies live guide is still 'restart' (eff=3 in [1,3]), completes restart, rewinds battle -> lands on Route 10!
    const good = createHarness(patchedGame);
    armLock(good, makeKalos5Lock({ part: 1, nm: 'Route 10', at: shinyAt }));
    good.writeSave(makeSave({ chapter: 88, node: startNode, wildN: N_LEFT3 }));
    let clicksGood = 0;
    good.hooks.onRowClick = () => {
      good.writeSave(makeSave({
        chapter: 88, node: startNode, wildN: N_LEFT3 + 1,
        battle: { kind: 'wild', wk: N_LEFT3, enemies: [{ id: 299 }] },
      }), false);
    };
    good.hooks.onRestartClick = (ci, go) => { clicksGood++; go(ci); };
    await good.api.wildTakeover(good.ctx.wildLock, CH88, 'restart', { state: 'restart', min: 1, max: 3 });
    assert.equal(clicksGood, 1, 'patched completes restart despite live battle start at ' + label);
    const liveAfter = JSON.parse(good.ls.get('gachamon-save-v1'));
    assert.equal(liveAfter.adv.node, 0, 'restarted to node 0 (Route 10)');
    assert.equal(liveAfter.wildN, N_LEFT3, 'wildN rewound cleanly to N_LEFT3 (left=3 in Route 10)');
    assert.equal(good.trails.at(-1).ev, 'arrived');
  }
  console.log('PASS R2: Auto-AFK live battle progression during same-chapter restart handled cleanly');

  // =========================================================================
  // R3: Wrong-segment entry / unverified map entry (同章切错段 & 进图未验证)
  //     R3a: Cross-chapter switch lands on ch=88 with wrong node (Route 11) or roamerShift on Route 10
  //     R3b: Same-chapter restart from node=0 (phenom on Route 10 node 0)
  //     R3c: Targeting Segment 2 (Route 11) at node=8 (would spill into Segment 3 Grotte Miroitante)
  // =========================================================================
  // R3a: Cross-chapter switch lands on ch=88 with roamer on Route 10 (inTarget=2 < left=3 -> shiny would spill into Route 11!)
  {
    const bad = createHarness(baseGame);
    armLock(bad, makeKalos5Lock({ part: 1, nm: 'Route 10', at: shinyAt }));
    bad.writeSave(makeSave({ chapter: 83, node: 2, wildN: N_LEFT3 }));
    bad.hooks.onGoClick = () => {
      bad.writeSave(makeSave({ chapter: 88, node: 0, wildN: N_LEFT3, nodes: kalos5Nodes({ roamerAt: 1 }) }), false);
    };
    await bad.api.wildTakeover(bad.ctx.wildLock, CH88, 'switch', { state: 'switch', min: 1, max: 3 });
    assert.equal(bad.trails.at(-1).ev, 'arrived', '945151d BUG: falsely confirmed ch=88 arrival despite roamer pushing shiny to Route 11');

    const good = createHarness(patchedGame, { autoApplyOfferSave: true });
    armLock(good, makeKalos5Lock({ part: 1, nm: 'Route 10', at: shinyAt }));
    good.writeSave(makeSave({ chapter: 83, node: 2, wildN: N_LEFT3 }));
    good.hooks.onGoClick = () => {
      good.writeSave(makeSave({ chapter: 88, node: 0, wildN: N_LEFT3, nodes: kalos5Nodes({ roamerAt: 1 }) }), false);
    };
    let restarted = 0;
    good.hooks.onRestartClick = (ci, go) => { restarted++; go(ci); };
    await good.api.wildTakeover(good.ctx.wildLock, CH88, 'switch', { state: 'switch', min: 1, max: 3 });
    assert.equal(good.trails.at(-1).ev, 'unconfirmed', 'patched rejects misaligned roamer entry into Segment 1');
    assert.equal(good.api.getFlow().history(good.PCP.ugOwner(good.ctx.saveSnapshot))[0].outcome, '未确认');
    assert.equal(good.api.getWildLast(), 0);
    // Scheduled follow-up wildLockTick immediately restarts ch=88 cleanly without roamer!
    good.advance(50);
    good.runDueTimers();
    for (let i = 0; i < 60; i++) await Promise.resolve();
    assert.equal(restarted, 1, 'patched immediately restarted ch=88 to clear roamer shift');
    assert.equal(good.trails.at(-1).ev, 'arrived', 'confirmed clean Segment 1 alignment');
  }

  // R3a-2: Cross-chapter switch lands on ch=88 at wrong segment (node=8 Route 11 instead of node=0 Route 10)
  {
    const good = createHarness(patchedGame);
    armLock(good, makeKalos5Lock({ part: 1, nm: 'Route 10', at: shinyAt }));
    good.writeSave(makeSave({ chapter: 83, node: 2, wildN: N_LEFT3 }));
    good.hooks.onGoClick = () => {
      good.writeSave(makeSave({ chapter: 88, node: 8, wildN: N_LEFT3 }), false);
    };
    await good.api.wildTakeover(good.ctx.wildLock, CH88, 'switch', { state: 'switch', min: 1, max: 3 });
    assert.equal(good.trails.at(-1).ev, 'unconfirmed', 'patched rejects wrong-segment landing (Route 11 when targeting Route 10)');
    assert.equal(good.api.getTrip(), null, 'does not store captureTrip441 on unconfirmed landing');
  }

  // R3b: Same-chapter restart from node=0 (phenom on Route 10 node 0)
  {
    const bad = createHarness(baseGame);
    armLock(bad, makeKalos5Lock({ part: 1, nm: 'Route 10', at: shinyAt }));
    bad.writeSave(makeSave({ chapter: 88, node: 0, wildN: N_LEFT1, nodes: kalos5Nodes({ phenomAt: 0 }) }));
    bad.hooks.onRestartClick = () => {}; // dropped click: phenom still present!
    await bad.api.wildTakeover(bad.ctx.wildLock, CH88, 'restart', { state: 'restart', min: 1, max: 3, phenom: true });
    assert.equal(bad.trails.at(-1).ev, 'arrived', '945151d BUG: 0<=0 false-confirmed even though phenom remained');

    const good = createHarness(patchedGame);
    armLock(good, makeKalos5Lock({ part: 1, nm: 'Route 10', at: shinyAt }));
    good.writeSave(makeSave({ chapter: 88, node: 0, wildN: N_LEFT1, nodes: kalos5Nodes({ phenomAt: 0 }) }));
    let nClicks = 0;
    good.hooks.onRestartClick = (ci, go) => {
      nClicks++;
      if (nClicks === 1) return; // dropped
      go(ci); // regenerates nodes without phenom -> raw !== clickRaw & guide === 'continue'
    };
    await good.api.wildTakeover(good.ctx.wildLock, CH88, 'restart', { state: 'restart', min: 1, max: 3, phenom: true });
    assert.equal(good.trails.at(-1).ev, 'unconfirmed', 'patched rejects stale node=0 phenom save');
    good.advance(50);
    good.runDueTimers();
    for (let i = 0; i < 60; i++) await Promise.resolve();
    assert.equal(nClicks, 2);
    assert.equal(good.trails.at(-1).ev, 'arrived', 'patched confirms node=0 restart once phenom cleared');
    assert.equal(good.api.getFlow().history(good.PCP.ugOwner(good.ctx.saveSnapshot))[0].outcome, '已确认', 'routeSession108 confirms node=0 restart');
  }

  // R3c: Targeting Kalos Ch 5 Segment 2 (Route 11, part=2, win=[4,6]) while at node=8 (left=5 -> would spill to Segment 3)
  {
    const good = createHarness(patchedGame);
    armLock(good, makeKalos5Lock({ part: 2, nm: 'Route 11', at: shinyAt, id: 29 }));
    good.writeSave(makeSave({ chapter: 88, node: 8, wildN: N_LEFT5 }));
    await good.api.wildTakeover(good.ctx.wildLock, CH88, 'restart', { state: 'restart', min: 4, max: 6 });
    assert.equal(JSON.parse(good.ls.get('gachamon-save-v1')).adv.node, 0);
    assert.equal(good.trails.at(-1).ev, 'arrived', 'Segment 2 restart verified at node=0 (before=3, inTarget=3, left=5)');
  }
  console.log('PASS R3: Wrong-segment landing, roamerShift, node=0 phenom, and Segment 2 alignment verified');

  // =========================================================================
  // R4: Activity takeover (inActivity + needPivot + upper-bound window guard + idle slots vs manual casino)
  // =========================================================================
  // R4a: Battle Tower with adv.chapter === 88 (needPivot: 88 -> 84 -> 88)
  {
    const bad = createHarness(baseGame);
    armLock(bad, makeKalos5Lock({ part: 1, nm: 'Route 10', at: shinyAt }));
    bad.writeSave(makeSave({ chapter: 88, node: 0, wildN: N_LEFT3, tower: { back: 88 } }));
    await bad.api.wildTakeover(bad.ctx.wildLock, CH88, 'switch', { state: 'activity', inWindow: true, min: 1, max: 3 });
    assert.equal(bad.clicks.length, 0, '945151d BUG: captureStart441 returned null and killed inActivity/needPivot takeover');

    const good = createHarness(patchedGame);
    armLock(good, makeKalos5Lock({ part: 1, nm: 'Route 10', at: shinyAt }));
    good.writeSave(makeSave({ chapter: 88, node: 0, wildN: N_LEFT3, tower: { back: 88 } }));
    const visited = [];
    good.hooks.onGoClick = (ci, go) => { visited.push(ci); go(ci); };
    await good.api.wildTakeover(good.ctx.wildLock, CH88, 'switch', { state: 'activity', inWindow: true, min: 1, max: 3 });
    assert.deepEqual(visited, [84, 88], 'patched pivots 88 -> 84 (Kalos Ch 1) -> 88 cleanly');
    assert.equal(good.trails.at(-1).ev, 'arrived');
    assert.equal(good.api.getTrip(), null, 'activity takeover does not overwrite captureTrip441 return ticket');
    assert.equal(good.api.getFlow().history(good.PCP.ugOwner(good.ctx.saveSnapshot))[0].outcome, '已确认');
  }

  // R4b: inActivity upper-bound check: effNow=4 (> max=3 for Segment 1 Route 10) must NOT enter ch=88 (would land on Segment 2 Route 11!)
  {
    const good = createHarness(patchedGame);
    armLock(good, makeKalos5Lock({ part: 1, nm: 'Route 10', at: shinyAt }));
    good.writeSave(makeSave({ chapter: 83, node: 0, wildN: N_LEFT3, event: { seq: 1, back: 83 } }));
    let goClicks = 0;
    good.hooks.onRowClick = () => {
      // Live save shows wildN=N_LEFT4 (left=4 > max=3 -> would land in Route 11 Segment 2!)
      good.writeSave(makeSave({ chapter: 83, node: 0, wildN: N_LEFT4, event: { seq: 1, back: 83 } }), false);
    };
    good.hooks.onGoClick = (ci, go) => { goClicks++; go(ci); };
    await good.api.wildTakeover(good.ctx.wildLock, CH88, 'switch', { state: 'activity', inWindow: true, min: 1, max: 3 });
    assert.equal(goClicks, 0, 'patched blocks inActivity entry when effNow=4 exceeds Segment 1 max=3');
  }

  // R4c: Idle slots allowed during takeover vs manual casino blocked
  {
    const idleSlots = createHarness(patchedGame, { screen: 'casino', casinoTab: 'slots', casinoAuto: false });
    armLock(idleSlots, makeKalos5Lock({ part: 1, nm: 'Route 10', at: shinyAt }));
    idleSlots.writeSave(makeSave({ chapter: 83, node: 0, wildN: N_LEFT3 }));
    idleSlots.ctx.wildLockRec = { status: 'takeover', action: 'switch' };
    await idleSlots.api.wildTakeover(idleSlots.ctx.wildLock, CH88, 'switch', { state: 'switch', min: 1, max: 3 });
    assert.equal(JSON.parse(idleSlots.ls.get('gachamon-save-v1')).adv.chapter, 88, 'patched leaves idle slots to take over');

    const manualCasino = createHarness(patchedGame, { screen: 'casino', casinoTab: 'pusher', casinoAuto: false });
    armLock(manualCasino, makeKalos5Lock({ part: 1, nm: 'Route 10', at: shinyAt }));
    manualCasino.writeSave(makeSave({ chapter: 83, node: 0, wildN: N_LEFT3 }));
    manualCasino.ctx.wildLockRec = { status: 'takeover', action: 'switch' };
    await manualCasino.api.wildTakeover(manualCasino.ctx.wildLock, CH88, 'switch', { state: 'switch', min: 1, max: 3 });
    assert.equal(JSON.parse(manualCasino.ls.get('gachamon-save-v1')).adv.chapter, 83, 'patched never interrupts manual casino');
  }
  console.log('PASS R4: Activity pivot, upper-bound segment guard, idle slots & manual casino verified');

  // =========================================================================
  // R5: Manual intervention (手动干预: pointerdown/keydown mid-takeover, queue edit, post-click touch)
  // =========================================================================
  {
    // R5a: Trusted pointerdown during map navigation aborts immediately with 0 chapter clicks
    const h = createHarness(patchedGame);
    armLock(h, makeKalos5Lock({ part: 1, nm: 'Route 10', at: shinyAt }));
    h.writeSave(makeSave({ chapter: 83, node: 0, wildN: N_LEFT3 }));
    let goClicks = 0;
    h.hooks.onRegionClick = () => {
      h.fireWin('pointerdown', { isTrusted: true, target: { closest: () => null } });
    };
    h.hooks.onGoClick = (ci, go) => { goClicks++; go(ci); };
    const t0 = h.getNow();
    await h.api.wildTakeover(h.ctx.wildLock, CH88, 'switch', { state: 'switch', min: 1, max: 3 });
    assert.equal(goClicks, 0, 'manual pointerdown prevented chapter click');
    assert.equal(h.api.getWildNav(), false, 'wildNav released');
    assert.equal(h.api.getAuto().who, '', 'AUTO lease released');
    assert(h.getNow() - t0 < 200, 'aborted promptly without stalling for wlWaitDom timeout');

    // R5b: Manual lock edit (edit31++) mid-takeover aborts cleanly
    const h2 = createHarness(patchedGame);
    armLock(h2, makeKalos5Lock({ part: 1, nm: 'Route 10', at: shinyAt }));
    h2.writeSave(makeSave({ chapter: 83, node: 0, wildN: N_LEFT3 }));
    let goClicks2 = 0;
    h2.hooks.onRowClick = () => { h2.ctx.wildLockQueue.edit31++; };
    h2.hooks.onGoClick = (ci, go) => { goClicks2++; go(ci); };
    await h2.api.wildTakeover(h2.ctx.wildLock, CH88, 'switch', { state: 'switch', min: 1, max: 3 });
    assert.equal(goClicks2, 0, 'manual queue edit prevented chapter click');

    // R5c: Trusted keydown AFTER button.click() during post-click wait does not hijack screen back to adventure
    const h3 = createHarness(patchedGame);
    armLock(h3, makeKalos5Lock({ part: 1, nm: 'Route 10', at: shinyAt }));
    h3.writeSave(makeSave({ chapter: 83, node: 0, wildN: N_LEFT3 }));
    h3.hooks.onGoClick = () => {
      // Keep map open and simulate user pressing key while waiting for save
      h3.domState.screen = 'map';
      h3.fireWin('keydown', { isTrusted: true, target: { closest: () => null } });
    };
    const t3 = h3.getNow();
    await h3.api.wildTakeover(h3.ctx.wildLock, CH88, 'switch', { state: 'switch', min: 1, max: 3 });
    assert.equal(h3.domState.screen, 'map', 'did not force screen back to adventure after manual keydown');
    assert(h3.getNow() - t3 < 200, 'post-click wait exited immediately on manual intervention');
  }
  console.log('PASS R5: Manual intervention aborts cleanly pre-click and post-click');

  // =========================================================================
  // R6: Offscreen (离屏: hidden before tick, hidden mid-takeover, hidden post-click, resume on visible)
  // =========================================================================
  {
    const h = createHarness(patchedGame);
    armLock(h, makeKalos5Lock({ part: 1, nm: 'Route 10', at: shinyAt }));
    h.writeSave(makeSave({ chapter: 88, node: 8, wildN: N_LEFT3 }));

    // Hidden before wildLockTick -> blocked, 0 clicks
    h.ctx.document.hidden = true;
    h.api.wildLockTick();
    for (let i = 0; i < 10; i++) await Promise.resolve();
    assert.equal(h.clicks.length, 0, 'offscreen blocks wildLockTick');

    // Visible -> starts takeover, then goes hidden mid-selectChapter108
    h.ctx.document.hidden = false;
    let restartClicks = 0;
    h.hooks.onRegionClick = () => {
      h.ctx.document.hidden = true;
      h.api.getFlow().suspend();
    };
    h.hooks.onRestartClick = (ci, go) => { restartClicks++; go(ci); };
    const t0 = h.getNow();
    await h.api.wildTakeover(h.ctx.wildLock, CH88, 'restart', { state: 'restart', min: 1, max: 3 });
    assert.equal(restartClicks, 0, 'offscreen mid-navigation aborted before click');
    assert.equal(h.api.getWildNav(), false);
    assert.equal(h.api.getAuto().who, '');
    assert(h.getNow() - t0 < 200, 'aborted promptly when tab went hidden');

    // Return to foreground -> immediately succeeds with no 8-second lockout!
    h.ctx.document.hidden = false;
    h.hooks.onRegionClick = null;
    h.api.getFlow().wake('vis');
    h.api.wildLockTick();
    for (let i = 0; i < 60; i++) await Promise.resolve();
    assert.equal(restartClicks, 1, 'resumed cleanly after returning to foreground');
    assert.equal(JSON.parse(h.ls.get('gachamon-save-v1')).adv.node, 0, 'landed on Route 10 Segment 1 after resume');
  }
  console.log('PASS R6: Offscreen abort and foreground recovery verified');

  // =========================================================================
  // R7: Account switch (换号: localStorage trainer seed changes mid-takeover BEFORE saveSnapshot updates)
  // =========================================================================
  {
    // 1) Reproduce race on unpatched 945151d: Account B written to localStorage before saveSnapshot updates
    const bad = createHarness(baseGame);
    armLock(bad, makeKalos5Lock({ part: 1, nm: 'Route 10', at: shinyAt, seed: '100:7' }));
    bad.writeSave(makeSave({ chapter: 83, node: 0, wildN: N_LEFT3, trainer: { since: 100, id: 7 } }));
    let clicksOnAccountB_bad = 0;
    bad.hooks.onRowClick = () => {
      // Account B swapped in localStorage with same wildN, saveSnapshot STILL holds Account A (100:7)!
      bad.writeSave(makeSave({ chapter: 83, node: 0, wildN: N_LEFT3, trainer: { since: 200, id: 99 } }), false);
    };
    bad.hooks.onGoClick = (ci, go) => { clicksOnAccountB_bad++; go(ci); };
    await bad.api.wildTakeover(bad.ctx.wildLock, CH88, 'switch', { state: 'switch', min: 1, max: 3 });
    assert.equal(clicksOnAccountB_bad, 1, '945151d BUG: clicked into Ch 88 on Account B because readRawWildLive ignored trainer seed');

    // 2) Verify fix on patched nav501: aborts before click!
    const good = createHarness(patchedGame);
    armLock(good, makeKalos5Lock({ part: 1, nm: 'Route 10', at: shinyAt, seed: '100:7' }));
    good.writeSave(makeSave({ chapter: 83, node: 0, wildN: N_LEFT3, trainer: { since: 100, id: 7 } }));
    let clicksOnAccountB_good = 0;
    good.hooks.onRowClick = () => {
      good.writeSave(makeSave({ chapter: 83, node: 0, wildN: N_LEFT3, trainer: { since: 200, id: 99 } }), false);
    };
    good.hooks.onGoClick = (ci, go) => { clicksOnAccountB_good++; go(ci); };
    await good.api.wildTakeover(good.ctx.wildLock, CH88, 'switch', { state: 'switch', min: 1, max: 3 });
    assert.equal(clicksOnAccountB_good, 0, 'patched aborts before clicking when live localStorage switched to Account B');
    assert.equal(JSON.parse(good.ls.get('gachamon-save-v1')).adv.chapter, 83, 'Account B chapter untouched');

    // 3) Account B switches AFTER button.click() during post-click wait
    const good2 = createHarness(patchedGame);
    armLock(good2, makeKalos5Lock({ part: 1, nm: 'Route 10', at: shinyAt, seed: '100:7' }));
    good2.writeSave(makeSave({ chapter: 83, node: 0, wildN: N_LEFT3, trainer: { since: 100, id: 7 } }));
    good2.hooks.onGoClick = () => {
      good2.domState.screen = 'map';
      good2.writeSave(makeSave({ chapter: 88, node: 0, wildN: N_LEFT3, trainer: { since: 200, id: 99 } }), false);
    };
    await good2.api.wildTakeover(good2.ctx.wildLock, CH88, 'switch', { state: 'switch', min: 1, max: 3 });
    assert.equal(good2.domState.screen, 'map', 'did not hijack screen on Account B after post-click account switch');
    assert.equal(good2.api.getTrip(), null, 'did not attach Account A captureTrip441 to Account B');

    // 4) Account switch before wildLockTick expires Account A lock cleanly
    const good3 = createHarness(patchedGame);
    armLock(good3, makeKalos5Lock({ part: 1, nm: 'Route 10', at: shinyAt, seed: '100:7' }));
    good3.writeSave(makeSave({ chapter: 83, node: 0, wildN: N_LEFT3, trainer: { since: 200, id: 99 } }), true);
    good3.api.wildLockTick();
    assert.equal(good3.api.getLock(), null, 'Account A lock expired on Account B snapshot');
    assert.equal(good3.clicks.length, 0);
  }
  console.log('PASS R7: Account switch protection (pre-tick, mid-click race, post-click) verified');

  // =========================================================================
  // R8: Regression checks (normal captureTrip441 preserved, stale snapshot triggers offerSave, no regressions)
  // =========================================================================
  {
    const h = createHarness(patchedGame);
    armLock(h, makeKalos5Lock({ part: 1, nm: 'Route 10', at: shinyAt }));
    h.writeSave(makeSave({ chapter: 83, node: 0, wildN: N_LEFT3 }));
    await h.api.wildTakeover(h.ctx.wildLock, CH88, 'switch', { state: 'switch', min: 1, max: 3 });
    assert.equal(h.api.getTrip()?.from, 83, 'normal adventure departure still records captureTrip441.from=83');
    assert.equal(h.api.getTrip()?.to, 88, 'captureTrip441.to=88');
    assert.equal(h.trails.at(-1).ev, 'arrived');

    // Stale snapshot in wildLockTick triggers immediate offerSave('wild-fast', false)
    const h2 = createHarness(patchedGame);
    armLock(h2, makeKalos5Lock({ part: 1, nm: 'Route 10', at: shinyAt }));
    h2.writeSave(makeSave({ chapter: 83, node: 0, wildN: N_LEFT3 }), true);
    // Mutate localStorage without applying to saveSnapshot -> !wildFresh()
    h2.writeSave(makeSave({ chapter: 83, node: 1, wildN: N_LEFT3 }), false);
    h2.api.wildLockTick();
    assert(h2.offerSaves.some(x => x.reason === 'wild-fast'), 'stale snapshot during takeover triggers immediate offerSave');
  }
  console.log('PASS R8: Regression checks (captureTrip441, stale snapshot refresh, patch integrity) passed');
  console.log('ALL nav501 TESTS PASSED');
})().catch(err => {
  console.error(err);
  process.exitCode = 1;
});
