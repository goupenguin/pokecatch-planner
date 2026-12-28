'use strict';
// Synthetic candy roster, DOM, storage and clock. The worker returns
// deterministic floors and receipts from the normal reward calculator.
const fs=require('node:fs'),assert=require('node:assert/strict');
const path = require('node:path');
const vm = require('node:vm');

const REPO = path.resolve(__dirname, '..');
const DAY = '2026-12-22'; // Tuesday (UTC day === 2) so raidGuard106 is active natively.
const DAY_MS = Date.parse(DAY + 'T12:00:00Z');
const TYPE = 'normal';

const read=rel=>fs.readFileSync(path.join(REPO,rel),'utf8');
const readJSON=rel=>JSON.parse(read(rel));
const DATA = {
  species: readJSON('chrome/data/species.json'),
  evo: readJSON('chrome/data/evo.json'),
  bloc: readJSON('chrome/data/bloc.json'),
  moves: readJSON('chrome/data/moves.json'),
  live: readJSON('chrome/data/live.json'),
  taste: readJSON('chrome/data/taste.json'),
  whole403: readJSON('chrome/data/whole403.json'),
  shortlist403: readJSON('chrome/data/shortlist403.json'),
  candyBest: readJSON('chrome/data/candy-best.json')
};

// Minimal deterministic DOM & storage harness for grad-view403 + view140 + idle416.
class FakeEl {
  constructor(tag = 'div') {
    this.tagName = tag.toUpperCase();
    this.dataset = {};
    this.style = {
      cssText: '',
      setProperty() {},
      removeProperty() {},
      getPropertyValue() { return ''; }
    };
    this.children = [];
    this.parentNode = null;
    this.isConnected = true;
    this.open = false;
    this.hidden = false;
    this.disabled = false;
    this.checked = false;
    this.scrollTop = 0;
    this.offsetHeight = 20;
    this._text = '';
    this._attrs = new Map();
    this._listeners = new Map();
    this._flashes = 0;
  }
  get textContent() { return this._text; }
  set textContent(v) { this._text = String(v ?? ''); }
  get childElementCount() { return this.children.length; }
  get firstChild() { return this.children[0] || null; }
  get lastElementChild() { return this.children[this.children.length - 1] || null; }
  get nextElementSibling() { return this.nextSibling; }
  get nextSibling() {
    if (!this.parentNode) return null;
    const i = this.parentNode.children.indexOf(this);
    return i >= 0 ? this.parentNode.children[i + 1] || null : null;
  }
  _setConnected(flag) {
    this.isConnected = flag;
    for (const c of this.children) c._setConnected(flag);
  }
  append(...nodes) {
    for (const n of nodes) {
      if (!n) continue;
      if (n.parentNode) n.parentNode.children = n.parentNode.children.filter(x => x !== n);
      n.parentNode = this;
      this.children.push(n);
      n._setConnected(this.isConnected);
    }
  }
  prepend(...nodes) {
    for (let i = nodes.length - 1; i >= 0; i--) {
      const n = nodes[i];
      if (!n) continue;
      if (n.parentNode) n.parentNode.children = n.parentNode.children.filter(x => x !== n);
      n.parentNode = this;
      this.children.unshift(n);
      n._setConnected(this.isConnected);
    }
  }
  insertBefore(n, ref) {
    if (!ref) return this.append(n);
    if (n.parentNode) n.parentNode.children = n.parentNode.children.filter(x => x !== n);
    n.parentNode = this;
    const idx = this.children.indexOf(ref);
    if (idx < 0) this.children.push(n);
    else this.children.splice(idx, 0, n);
    n._setConnected(this.isConnected);
  }
  before(n) {
    if (this.parentNode && n !== this) this.parentNode.insertBefore(n, this);
  }
  after(n) {
    if (!this.parentNode) return;
    const idx = this.parentNode.children.indexOf(this);
    if (n.parentNode) n.parentNode.children = n.parentNode.children.filter(x => x !== n);
    n.parentNode = this.parentNode;
    this.parentNode.children.splice(idx + 1, 0, n);
    n._setConnected(this.parentNode.isConnected);
  }
  replaceWith(n) {
    if (!this.parentNode) return;
    const p = this.parentNode;
    const idx = p.children.indexOf(this);
    if (idx >= 0) {
      this.parentNode = null;
      this._setConnected(false);
      if (n.parentNode) n.parentNode.children = n.parentNode.children.filter(x => x !== n);
      n.parentNode = p;
      p.children[idx] = n;
      n._setConnected(p.isConnected);
    }
  }
  replaceChildren(...nodes) {
    this._flashes++;
    for (const c of this.children) { c.parentNode = null; c._setConnected(false); }
    this.children = [];
    if (nodes.length) this.append(...nodes);
  }
  remove() {
    if (this.parentNode) {
      this.parentNode.children = this.parentNode.children.filter(x => x !== this);
      this.parentNode = null;
    }
    this._setConnected(false);
  }
  setAttribute(k, v) { this._attrs.set(k, String(v)); }
  getAttribute(k) { return this._attrs.has(k) ? this._attrs.get(k) : null; }
  removeAttribute(k) { this._attrs.delete(k); }
  addEventListener(type, fn, capture = false) {
    const key = type + ':' + (capture ? '1' : '0');
    if (!this._listeners.has(key)) this._listeners.set(key, []);
    this._listeners.get(key).push(fn);
  }
  removeEventListener(type, fn, capture = false) {
    const key = type + ':' + (capture ? '1' : '0');
    const arr = this._listeners.get(key);
    if (arr) this._listeners.set(key, arr.filter(x => x !== fn));
  }
  dispatchCapture(type, event) {
    const chain = [];
    for (let p = event.target; p; p = p.parentNode) chain.unshift(p);
    for (const node of chain) {
      const arr = node._listeners.get(type + ':1') || [];
      for (const fn of arr.slice()) {
        fn(event);
        if (event._stoppedImmediate) return;
      }
    }
  }
  _matches(sel) {
    for (const part of sel.split(',').map(s => s.trim())) {
      if (['button','input','select'].includes(part)) {if(this.tagName===part.toUpperCase())return true}
      else if (part === 'button,input,select') {
        if (['BUTTON', 'INPUT', 'SELECT'].includes(this.tagName)) return true;
      } else if (part === 'button:enabled') {
        if (this.tagName === 'BUTTON' && !this.disabled) return true;
      } else if (part === 'input:enabled') {
        if (this.tagName === 'INPUT' && !this.disabled) return true;
      } else if (part === 'select:enabled') {
        if (this.tagName === 'SELECT' && !this.disabled) return true;
      } else if (part === 'button' || part === 'input' || part === 'select' || part === 'details') {
        if (this.tagName === part.toUpperCase()) return true;
      } else if (part.startsWith('[data-')) {
        const m = /^\[data-([a-z0-9-]+)(?:=([^\]]+))?\]$/.exec(part);
        if (m) {
          const prop = m[1].replace(/-([a-z0-9])/g, (_, c) => c.toUpperCase());
          if (prop in this.dataset && (!m[2] || String(this.dataset[prop]) === m[2].replace(/^['"]|['"]$/g, ''))) {
            return true;
          }
        }
      }
    }
    return false;
  }
  closest(sel) {
    for (let n = this; n; n = n.parentNode) {
      if (n._matches(sel)) return n;
    }
    return null;
  }
  querySelectorAll(sel) {
    const out = [];
    const walk = node => {
      for (const c of node.children) {
        if (c._matches(sel)) out.push(c);
        walk(c);
      }
    };
    walk(this);
    return out;
  }
  querySelector(sel) {
    return this.querySelectorAll(sel)[0] || null;
  }
}

function makeStorage() {
  const data = Object.create(null);
  const stats = { gets: 0, sets: 0, removes: 0, keySets: Object.create(null), getKeys: 0 };
  const listeners = [];
  return {
    data,
    stats,
    onChanged(fn) { listeners.push(fn); },
    async get(keys) {
      stats.gets++;
      const list = Array.isArray(keys) ? keys : typeof keys === 'string' ? [keys] : Object.keys(data);
      stats.getKeys += list.length;
      const out = {};
      for (const k of list) if (Object.hasOwn(data, k)) out[k] = structuredClone(data[k]);
      return out;
    },
    async set(obj) {
      stats.sets++;
      const changes = {};
      for (const [k, v] of Object.entries(obj)) {
        stats.keySets[k] = (stats.keySets[k] || 0) + 1;
        changes[k] = { oldValue: data[k], newValue: structuredClone(v) };
        data[k] = structuredClone(v);
      }
      for (const fn of listeners) fn(changes, 'local');
    },
    async remove(keys) {
      stats.removes++;
      const list = Array.isArray(keys) ? keys : [keys];
      for (const k of list) delete data[k];
    },
    resetStats() {
      stats.gets = stats.sets = stats.removes = stats.getKeys = 0;
      for (const k of Object.keys(stats.keySets)) delete stats.keySets[k];
    }
  };
}

function makeClock(startMs = DAY_MS) {
  let now = startMs;
  let seq = 0;
  const timers = new Map();
  class FakeDate extends Date {
    constructor(...args) {
      if (!args.length) super(now);
      else super(...args);
    }
    static now() { return now; }
  }
  const flush = async (rounds = 60) => {
    for (let i = 0; i < rounds; i++) await new Promise(r => setImmediate(r));
  };
  return {
    Date: FakeDate,
    now: () => now,
    setTimeout(fn, ms = 0) {
      const id = ++seq;
      timers.set(id, { fn, at: now + Math.max(0, Number(ms) || 0) });
      return id;
    },
    clearTimeout(id) { timers.delete(id); },
    count: () => timers.size,
    async advance(ms) {
      const end = now + ms;
      for (let guard = 0; guard < 500; guard++) {
        await flush();
        let nextId = null, nextAt = Infinity;
        for (const [id, t] of timers) {
          if (t.at <= end && t.at < nextAt) { nextAt = t.at; nextId = id; }
        }
        if (nextId == null) { now = end; await flush(); return; }
        const t = timers.get(nextId);
        timers.delete(nextId);
        now = t.at;
        t.fn();
      }
      throw new Error('clock loop guard');
    },
    flush
  };
}

function createEnv(storage, clock) {
  const doc = {
    hidden: false,
    createElement: tag => new FakeEl(tag),
    addEventListener() {},
    removeEventListener() {}
  };
  const env = vm.createContext({
    console,
    Date: clock.Date,
    setTimeout: clock.setTimeout,
    clearTimeout: clock.clearTimeout,
    performance: { now: () => clock.now() },
    AbortController,
    Event: class Event { constructor(t) { this.type = t; } },
    structuredClone,
    navigator: { hardwareConcurrency: 4 },
    document: doc,
    dispatchEvent() {},
    addEventListener() {},
    chrome: {
      storage: { local: storage },
      runtime: { getManifest: () => ({ version: '4.0.65' }) }
    }
  });
  vm.runInContext('this.self = this; this.window = this;', env);
  for (const file of [
    'chrome/core.js',
    'chrome/calc.js',
    'chrome/bloc.js',
    'chrome/cf.js',
    'chrome/graduation403.js',
    'chrome/grad-view403.js',
    'chrome/view140.js',
    'chrome/idle416.js'
  ]) {
    vm.runInContext(read(file), env, { filename: file });
  }
  env.PCC.setData(DATA);
  env.PCB.set(DATA.bloc);
  env.PCB.setMoves(DATA.moves);
  env.PCF.set(DATA.bloc, DATA.moves, DATA.species, DATA.evo);
  return env;
}

// Synthetic, non-private 14-mon roster (real species IDs, synthetic UIDs).
function makeSnap(overrides = {}) {
  const taste = k => ({ h: k === 'atk' ? 'spa' : 'atk', up: { [k]: 25 }, sw: {}, n: 25 });
  const mons = [
    { u: 'u1', i: 74481, l: 100, r: 5, s: 1, w: 'box', taste: taste('atk'), b: [] },
    { u: 'u2', i: 64601, l: 100, r: 5, s: 1, w: 'box', taste: taste('atk'), b: [] },
    { u: 'u3', i: 464,   l: 100, r: 5, s: 1, w: 'box', taste: taste('atk'), b: [] },
    { u: 'u4', i: 639,   l: 100, r: 5, s: 1, w: 'box', taste: taste('atk'), b: [] },
    { u: 'u5', i: 48701, l: 100, r: 5, s: 1, w: 'box', taste: taste('spa'), b: [] },
    { u: 'u6', i: 485,   l: 100, r: 5, s: 1, w: 'box', taste: taste('spa'), b: [] },
    { u: 'u7', i: 638,   l: 92,  r: 4, s: 1, w: 'box', taste: taste('atk'), b: [] },
    { u: 'u8', i: 448,   l: 90,  r: 4, s: 0, w: 'box', taste: taste('atk'), b: [] },
    { u: 'u9', i: 248,   l: 95,  r: 4, s: 1, w: 'box', taste: taste('atk'), b: [] },
    { u: 'u10', i: 376,  l: 88,  r: 3, s: 0, w: 'box', taste: taste('atk'), b: [] },
    { u: 'u11', i: 612,  l: 85,  r: 3, s: 0, w: 'box', taste: taste('atk'), b: [] },
    { u: 'u12', i: 149,  l: 82,  r: 3, s: 0, w: 'box', taste: taste('atk'), b: [] },
    // Low-rank bench mons simulating AFK leveling passengers
    { u: 'u13', i: 19,   l: 18,  r: 0, s: 0, w: 'team', taste: null, b: [] },
    { u: 'u14', i: 16,   l: 70,  r: 3, s: 0, w: 'team', taste: null, b: [] }
  ];
  const base = {
    seed: { id: 48801, since: 1700000000 },
    mons,
    team: ['u1', 'u13', 'u14'],
    buddy: 'u1',
    autoSwitch: true,
    story: { chapter: 83, unlocked: 101, badges: ['Maître Kanto', 'Maître Johto', 'Maître Hoenn', 'Maître Sinnoh', 'Maître Unys', 'Maître Kalos'], paid: ['100:Dianthéa'] },
    dexCaught: [16, 19, 149, 248, 376, 448, 464, 485, 487, 612, 638, 639, 646],
    dexShiny: [248, 464, 485, 487, 638, 639, 646],
    items: { 'exp-candy-big': 500, 'exp-candy-xl': 500, 'rare-candy': 100 },
    under: { gems: {}, slots: [] },
    candy: { played: DAY, runs: 0, run: null, last: null },
    eventTeams: { candy: ['u2', 'u3', 'u4', 'u5', 'u6', 'u9'] },
    program8: { day: DAY, candy: TYPE },
    elite: {},
    release106: '',
    money: 10000,
    readAt: DAY_MS,
    savedAt435: DAY_MS,
    lastTick: DAY_MS
  };
  return { ...base, ...overrides };
}

// Fast deterministic candy-worker stub for high-level orchestration counts
// (returns real PCF.predictRewards receipts so PCF.settle314 passes natively).
function makeStubWorkerFactory(env, counters, options = {}) {
  const { asyncEvt = false, asyncCandy = false, onCandyMsg = null } = options;
  const pendingEvt = [];
  const pendingCandy = [];
  function scoreTeam(mons) {
    let base = 85;
    for (let i = 0; i < mons.length; i++) {
      const m = mons[i];
      if (m.i === 74481) base += 5;
      if (m.i === 638 && m.l >= 100 && m.r >= 5) base += 3;
      if (m.l >= 100 && m.r >= 5) base += 1;
    }
    return Math.min(100, base);
  }
  function makeWorker(file) {
    counters.workers++;
    counters.byFile[file] = (counters.byFile[file] || 0) + 1;
    const w = {
      dead: false,
      onmessage: null,
      onerror: null,
      terminate() { this.dead = true; counters.terminates++; },
      postMessage(msg) {
        if (this.dead) return;
        if (file === 'evtworker.js') {
          counters.evtJobs++;
          const deliver = () => {
            if (this.dead) return;
            const res = env.PCGraduate[msg.kind]({ ...msg, boss: +msg.arg }, DATA);
            counters.evtSims += res.simulations || 0;
            this.onmessage?.({ data: { t: 'done', res } });
          };
          if (asyncEvt) pendingEvt.push(deliver);
          else setImmediate(deliver);
          return;
        }
        if (file === 'candy-worker.js') {
          const exp = msg.experiment;
          const n = exp.deep224 ? 256 : exp.light224 || exp.paired403 === 12 ? 12 : 32;
          const prev = exp.prefix404;
          const start = prev?.floors?.length || 0;
          const ran = n - start;
          counters.candyPosts++;
          counters.candyTrials += ran;
          const baseF = scoreTeam(exp.mons);
          const floors = prev?.floors ? prev.floors.slice() : [];
          const receipts = prev?.receipts ? prev.receipts.slice() : [];
          for (let s = start + 1; s <= n; s++) {
            const f = baseF + (s % 3);
            floors.push(f);
            receipts.push(env.PCF.predictRewards(f));
          }
          const payload = {
            floors,
            receipts,
            n,
            average: floors.reduce((a, b) => a + b, 0) / n,
            source450: 'stub-' + exp.chapter,
            doubles: 0
          };
          const deliver = () => {
            if (this.dead) return;
            if (onCandyMsg) onCandyMsg(w, exp, payload);
            else this.onmessage?.({ data: payload });
          };
          if (asyncCandy) pendingCandy.push(deliver);
          else setImmediate(deliver);
          return;
        }
        throw new Error('Unexpected worker: ' + file);
      }
    };
    return w;
  }
  return { makeWorker, pendingEvt, pendingCandy };
}

function newCounters() {
  return { workers: 0, terminates: 0, evtJobs: 0, evtSims: 0, candyPosts: 0, candyTrials: 0, byFile: {} };
}


module.exports={FakeEl,makeStorage,makeClock,createEnv,makeSnap,makeStubWorkerFactory,newCounters,DATA,DAY,TYPE,DAY_MS};
