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
function gitShow(relPath, rev = BASE_REV) {
  return cp.execFileSync('git', ['show', `${rev}:${relPath}`], {
    cwd: ROOT, windowsHide: true,
    encoding: 'utf8',
    maxBuffer: 32 << 20
  }).replace(/\r\n/g, '\n');
}

function vx588VmStubs(win, doc, Obs) {
  return {
    onGlobal588(t, ev, fn, o) { t?.addEventListener?.(ev, fn, o); },
    offGlobal588(t, ev, fn, o) { t?.removeEventListener?.(ev, fn, o); },
    observe588(Type, fn) { return new (Type || Obs)(fn); },
    rawTimer588(fn, ms) { return win.setTimeout(fn, ms); },
    cancelRaw588(id) { win.clearTimeout(id); },
    rawFrame588(fn) { return win.requestAnimationFrame ? win.requestAnimationFrame(fn) : win.setTimeout(fn, 16); },
    cancelFrame588(id) { win.cancelAnimationFrame ? win.cancelAnimationFrame(id) : win.clearTimeout(id); },
    swallow588() {},
    cleanup588() { return () => {}; },
    el588(id) { return doc.getElementById(id); },
    qs588(sel) { return doc.querySelector(sel); },
    pcpGameLifecycle588: { options: {} }
  };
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
    this.cancelable = !!(init && init.cancelable);
    this.defaultPrevented = false;
    this.detail = init && 'detail' in init ? init.detail : undefined;
  }
  preventDefault() {
    if (this.cancelable) this.defaultPrevented = true;
  }
}

function makeTarget() {
  const map = new Map();
  let added = 0, removed = 0;
  return {
    addEventListener(type, fn) {
      if (!map.has(type)) map.set(type, new Set());
      const set = map.get(type);
      if (!set.has(fn)) { set.add(fn); added++; }
    },
    removeEventListener(type, fn) {
      const set = map.get(type);
      if (set && set.delete(fn)) removed++;
    },
    dispatchEvent(ev) {
      const obj = typeof ev === 'string' ? new FakeEvent(ev) : ev;
      const list = [...(map.get(obj.type) || [])];
      for (const fn of list) fn(obj);
      return !obj.defaultPrevented;
    },
    listenerCount(type) {
      if (type) return map.get(type)?.size || 0;
      let total = 0;
      for (const s of map.values()) total += s.size;
      return total;
    },
    stats: () => ({ added, removed })
  };
}

function makeClock(startWall = Date.parse('2026-12-25T10:00:00.000Z')) {
  const timers = new Map();
  let seq = 0, wall = startWall, mono = 0, wakes = 0;
  return {
    now: () => wall,
    mono: () => mono,
    wakes: () => wakes,
    count: () => timers.size,
    setTimeout(fn, delay) {
      const id = ++seq;
      const dt = Math.max(0, Number(delay) || 0);
      timers.set(id, { fn, at: mono + dt, repeat: 0 });
      return id;
    },
    setInterval(fn, period) {
      const id = ++seq;
      const p = Math.max(1, Number(period) || 1);
      timers.set(id, { fn, at: mono + p, repeat: p });
      return id;
    },
    clear(id) { timers.delete(id); },
    async advance(ms, maxSteps = 50000) {
      const end = mono + ms;
      for (let i = 0; i < maxSteps; i++) {
        let bestId = null, best = null;
        for (const [id, t] of timers) {
          if (!best || t.at < best.at) { bestId = id; best = t; }
        }
        if (!best || best.at > end) {
          const step = end - mono;
          mono = end;
          wall += step;
          await flush(2);
          return;
        }
        if (best.at > mono) {
          const step = best.at - mono;
          mono = best.at;
          wall += step;
        }
        wakes++;
        if (best.repeat) best.at = mono + best.repeat;
        else timers.delete(bestId);
        best.fn();
        await flush(2);
      }
      throw new Error('clock budget exceeded');
    }
  };
}

// Lightweight DOM + synchronous MutationObserver harness for watchScreen / routes169 / bindPk / raid
function makeScreenDom() {
  const winT = makeTarget();
  const docT = makeTarget();
  const observers = new Set();

  function notifyObservers(record) {
    for (const obs of [...observers]) {
      for (const { node, opts } of obs._targets) {
        if (record.type === 'attributes') {
          if (opts.attributes && (!opts.attributeFilter || opts.attributeFilter.includes(record.attributeName))) {
            if (record.target === node || (opts.subtree && isDescendant(node, record.target))) {
              obs._deliver([record]);
              break;
            }
          }
        } else if (record.type === 'childList') {
          if (opts.childList && (record.target === node || (opts.subtree && isDescendant(node, record.target)))) {
            obs._deliver([record]);
            break;
          }
        }
      }
    }
  }

  function isDescendant(ancestor, node) {
    let cur = node;
    while (cur) {
      if (cur === ancestor) return true;
      cur = cur.parentElement;
    }
    return false;
  }

  class FakeObserver {
    constructor(cb) {
      this._cb = cb;
      this._targets = [];
    }
    observe(node, opts = {}) {
      if (!node) return;
      this._targets.push({ node, opts });
      observers.add(this);
    }
    disconnect() {
      this._targets = [];
      observers.delete(this);
    }
    _deliver(records) {
      if (this._targets.length) this._cb(records, this);
    }
  }

  function makeEl(tag, id = '') {
    const classes = new Set();
    const attrs = new Map();
    const listeners = makeTarget();
    let _text = '';
    const el = {
      tagName: tag.toUpperCase(),
      nodeType: 1,
      id,
      dataset: {},
      style: {},
      get textContent() { return _text; },
      set textContent(v) {
        _text = String(v);
        if (this._children.length) {
          for (const c of this._children) c.parentElement = null;
          this._children = [];
        }
      },
      hidden: false,
      _children: [],
      parentElement: null,
      get parentNode() { return this.parentElement; },
      get children() { return this._children; },
      get childElementCount() { return this._children.length; },
      insertBefore(n, ref) {
        if (ref == null) return this.appendChild(n);
        assert.equal(ref.parentElement, this);
        if (n !== ref) ref.before(n);
        return n;
      },
      get firstChild() { return this._children[0] || null; },
      get firstElementChild() { return this._children[0] || null; },
      get isConnected() {
        let cur = this;
        while (cur) {
          if (cur === doc.documentElement || cur === doc.body) return true;
          cur = cur.parentElement;
        }
        return false;
      },
      classList: {
        add(...cs) {
          let changed = false;
          for (const c of cs) if (!classes.has(c)) { classes.add(c); changed = true; }
          if (changed) notifyObservers({ type: 'attributes', target: el, attributeName: 'class', addedNodes: [], removedNodes: [] });
        },
        remove(...cs) {
          let changed = false;
          for (const c of cs) if (classes.delete(c)) changed = true;
          if (changed) notifyObservers({ type: 'attributes', target: el, attributeName: 'class', addedNodes: [], removedNodes: [] });
        },
        contains: c => classes.has(c),
        toggle(c, force) {
          const on = force === undefined ? !classes.has(c) : !!force;
          if (on) this.add(c); else this.remove(c);
          return on;
        }
      },
      setAttribute(k, v) {
        attrs.set(k, String(v));
        if (k.startsWith('data-')) {
          const camel = k.slice(5).replace(/-([a-z])/g, (_, c) => c.toUpperCase());
          this.dataset[camel] = String(v);
        }
      },
      getAttribute(k) { return attrs.has(k) ? attrs.get(k) : null; },
      removeAttribute(k) {
        attrs.delete(k);
        if (k.startsWith('data-')) {
          const camel = k.slice(5).replace(/-([a-z])/g, (_, c) => c.toUpperCase());
          delete this.dataset[camel];
        }
      },
      append(...nodes) {
        const added = [];
        for (const n of nodes) {
          if (!n || typeof n !== 'object') continue;
          if (n.parentElement) n.remove();
          n.parentElement = this;
          this._children.push(n);
          added.push(n);
        }
        if (added.length) notifyObservers({ type: 'childList', target: this, addedNodes: added, removedNodes: [] });
      },
      appendChild(n) { this.append(n); return n; },
      prepend(n) {
        if (n.parentElement) n.remove();
        n.parentElement = this;
        this._children.unshift(n);
        notifyObservers({ type: 'childList', target: this, addedNodes: [n], removedNodes: [] });
      },
      before(n) {
        if (!this.parentElement) return;
        if (n.parentElement) n.remove();
        const p = this.parentElement;
        const idx = p._children.indexOf(this);
        n.parentElement = p;
        p._children.splice(idx, 0, n);
        notifyObservers({ type: 'childList', target: p, addedNodes: [n], removedNodes: [] });
      },
      remove() {
        const p = this.parentElement;
        if (!p) return;
        const idx = p._children.indexOf(this);
        if (idx >= 0) p._children.splice(idx, 1);
        this.parentElement = null;
        notifyObservers({ type: 'childList', target: p, addedNodes: [], removedNodes: [this] });
      },
      replaceChildren(...nodes) {
        const removed = [...this._children];
        for (const c of removed) c.parentElement = null;
        this._children = [];
        const added = [];
        for (const n of nodes) {
          if (n && typeof n === 'object') {
            if (n.parentElement) n.remove();
            n.parentElement = this;
            this._children.push(n);
            added.push(n);
          }
        }
        notifyObservers({ type: 'childList', target: this, addedNodes: added, removedNodes: removed });
      },
      matches(sel) {
        return sel.split(',').some(part => {
          const s = part.trim();
          if (!s) return false;
          if (s === '[data-pcp]') return 'pcp' in this.dataset || attrs.has('data-pcp');
          const m = s.match(/^#([a-zA-Z0-9_-]+)(\.active)?$/);
          if (m) return this.id === m[1] && (!m[2] || classes.has('active'));
          if (s.startsWith('.')) return classes.has(s.slice(1));
          const attrM = s.match(/^\[data-pcp=([^\]]+)\]$/);
          if (attrM) return this.dataset.pcp === attrM[1];
          if (/^[a-zA-Z]+$/.test(s)) return this.tagName === s.toUpperCase();
          return false;
        });
      },
      closest(sel) {
        let cur = this;
        while (cur) {
          if (cur.matches?.(sel)) return cur;
          cur = cur.parentElement;
        }
        return null;
      },
      querySelector(sel) {
        return this.querySelectorAll(sel)[0] || null;
      },
      querySelectorAll(sel) {
        const out = [];
        const walk = (n) => {
          for (const c of n._children) {
            if (c.matches?.(sel)) out.push(c);
            walk(c);
          }
        };
        walk(this);
        return out;
      },
      getClientRects: () => (el.hidden ? [] : [{ width: 100, height: 40 }]),
      scrollIntoView() {},
      click() { this.onclick?.({ stopPropagation() {}, preventDefault() {}, target: this }); },
      addEventListener: listeners.addEventListener,
      removeEventListener: listeners.removeEventListener,
      dispatchEvent: listeners.dispatchEvent
    };
    return el;
  }

  const root = makeEl('html');
  const head = makeEl('head');
  const body = makeEl('body');
  const main = makeEl('main');
  root.append(head, body);
  body.append(main);

  const doc = {
    hidden: false,
    documentElement: root,
    head,
    body,
    createElement: tag => makeEl(tag),
    getElementById(id) {
      const stack = [root];
      while (stack.length) {
        const n = stack.shift();
        if (n.id === id) return n;
        stack.push(...n._children);
      }
      return null;
    },
    querySelector(sel) {
      for (const part of sel.split(',')) {
        const s = part.trim();
        const desc = s.match(/^#([a-zA-Z0-9_-]+)\.active\s+#([a-zA-Z0-9_-]+)$/);
        if (desc) {
          const p = doc.getElementById(desc[1]);
          if (p && p.classList.contains('active')) {
            const c = p.querySelector('#' + desc[2]);
            if (c) return c;
          }
          continue;
        }
        const hit = root.querySelector(s);
        if (hit) return hit;
      }
      return null;
    },
    querySelectorAll: sel => root.querySelectorAll(sel),
    addEventListener: docT.addEventListener,
    removeEventListener: docT.removeEventListener,
    dispatchEvent: docT.dispatchEvent,
    _target: docT
  };

  const win = {
    document: doc,
    addEventListener: winT.addEventListener,
    removeEventListener: winT.removeEventListener,
    dispatchEvent: winT.dispatchEvent,
    _target: winT
  };

  return { win, doc, root, body, main, makeEl, FakeObserver, observerCount: () => observers.size };
}

function inventorySource(src) {
  const docVisDirect = (src.match(/(?:document\.addEventListener\(|onGlobal588\(\s*document\s*,)\s*['"]visibilitychange['"]/g) || []).length;
  const winVisDirect = (src.match(/onWin\(\s*['"]visibilitychange['"]/g) || []).length;
  const watchScreenCalls = (src.match(/watchScreen\(/g) || []).length - 1;
  const rowsBlock = sliceBetween(src, 'const rows={', '};', true);
  const routeScreens = (rowsBlock.match(/^\s+[a-z]+:\[/gm) || []).length;
  const totalWatchScreens = watchScreenCalls - 1 + routeScreens;
  const hasHubWatchScreen = src.includes('watchScreen._hub494');
  // Exclude per-port candy replay listener and watchScreen's template registration
  // One-click feeding cancels on hide only for the lifetime of a pending dose.
  const feedNeedle = src.includes("onGlobal588(document,'visibilitychange',stop,opts);")
    ? "onGlobal588(document,'visibilitychange',stop,opts);"
    : "document.addEventListener('visibilitychange',stop,opts);";
  const feedDuringAction = src.includes(feedNeedle);
  if (feedDuringAction) {
    const run = sliceBetween(src, 'async function run503(view)', feedNeedle);
    assert(run.includes('opts={signal:controller.signal,capture:true}') && run.includes('view.job=job;'));
    assert(sliceBetween(src, 'function finish503(', 'async function run503(view)').includes('view.job?.controller.abort()'));
  }
  // The one-shot server-error handler and the normal game are mutually exclusive.
  const outage=src.includes("document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()},{once:true});");
  if(outage){
    const boot=sliceBetween(src,"if((()=>{","}else if(document.documentElement.dataset.pcpInst");
    assert(boot.includes("if(auto){")&&boot.includes("if(document.hidden)stop()},{once:true}"));
  }
  // The offline timer adds visibility guards only while settling, resuming,
  // or waiting for a live capture. Verify each matching teardown separately.
  let temporary = 0;
  if(src.includes('async function settleStart686(')){
    const settle=sliceBetween(src,'async function settleStart686(','async function start685(');
    assert(settle.includes("onGlobal588(document,'visibilitychange',stop)")&&
      settle.includes('finally{if(timer)cancelRaw588(timer);for(const remove of off)remove?.()}'));
    const resume=sliceBetween(src,'async function resume685(','function replayInput685(');
    assert(resume.includes("listeners.push(onGlobal588(document,'visibilitychange',()=>{")&&
      resume.includes('for(const off of listeners)off?.()'));
    const live=sliceBetween(src,'function close690(','function show306(');
    assert(live.includes("j.off=[onGlobal588(document,'visibilitychange',vis)")&&
      live.includes('for(const off of j.off)off?.()')&&live.includes('close690(j)'));
    temporary=3;
  }
  const permanentDocDirect = docVisDirect - 2 - Number(feedDuringAction) - Number(outage) - temporary;
  const watchScreenVisListeners = hasHubWatchScreen ? 1 : totalWatchScreens;
  const permanentTotal = permanentDocDirect + watchScreenVisListeners + winVisDirect;
  return {
    docVisDirect,
    winVisDirect,
    totalWatchScreens,
    permanentDocDirect,
    watchScreenVisListeners,
    permanentTotal,
    refreshBaysDup: src.includes("document.addEventListener('visibilitychange',refreshBays);"),
    queueRaid8Dup: src.includes("document.addEventListener('visibilitychange',queueRaid8);"),
    ugRewardDup: src.includes("document.addEventListener('visibilitychange',update);"),
    hasBindPkAlwaysInterval: src.includes('bindPk();hudInterval(()=>{bindPk();if(visible(PKEL))kick()},5000);'),
    hasRaidAlwaysInterval: src.includes("hudInterval(()=>{if(document.querySelector('#screen-raid.active'))renderRaid8()},15000);"),
    hasLoopAlwaysInterval: src.includes('hudInterval(refreshLoop,15000);'),
    hasBanner20sInterval: src.includes('setInterval(()=>tick().catch(()=>{}),20000);')
  };
}

async function main() {
  const baseSrc = gitShow('chrome/game.js');
  const remindersSrc = current('reminders.js');
  const patchedSrc = current('game.js');
  new vm.Script(baseSrc, { filename: '8939c39:chrome/game.js' });
  new vm.Script(patchedSrc, { filename: 'off494:chrome/game.js' });

  assert(patchedSrc.includes("onWin('visibilitychange',()=>{if(!document.hidden&&wildLock)wildLockTick()},true);"), 'T0: wild shiny visibilitychange untouched');
  assert.equal(
    sliceBetween(baseSrc, 'function syncWildFastTimer(', 'function readRawWildLive('),
    sliceBetween(patchedSrc, 'function syncWildFastTimer(', 'function readRawWildLive('),
    'T0: wildFastTimer 250ms must remain byte-for-byte untouched'
  );
  // BLOC758 adds an unrelated helper between mount224 and trainingNative140.
  // Compare the complete candy function and its original caller independently.
  const candyRef = gitShow('chrome/game.js', 'b6d2c82e');
  const mountSource = src => sliceBetween(src, 'function mount224(', 'function trainingNative140(');
  const mount = (src, ctx) => vm.runInNewContext(mountSource(src) + '\nmount224', ctx);
  const native = src => sliceBetween(src, 'function trainingNative140(', 'function raid304(');
  assert.equal(native(patchedSrc), native(candyRef), 'T0: candy mount/cleanup wiring');
  const ctx224 = {};
  const mount224 = mount(patchedSrc, ctx224);
  assert.equal(mount224.toString(), mount(candyRef, {}).toString(), 'T0: candy mount224 must remain byte-for-byte untouched');
  // PLAN679 return bar and SW708 live start floor. A jump must stop the
  // previous simulation without starting a new one or leaving old numbers.
  {
    const host = { setAttribute() {} }, s = { seed: { id: 1 }, eventTeams: { candy: [1] } };
    const card = { parentNode: host, children: Array.from({ length: 6 }, () => ({ textContent: 'old' })) };
    const calls = [];
    Object.assign(ctx224, {
      card224: card, context224: '', last224: false, TZH: { fire: '火' }, dayL: () => '2026-12-24',
      syncPenReturnBar679: (root, snap) => calls.push(['return', root, snap]),
      candyStart708: (root, day) => { assert.equal(root, host); return { day, type: 'fire', from: 41 }; },
      PCInvestView: { switchAdvice635: (...args) => calls.push(['advice', ...args]) },
      receipt441() {}, stop224: () => calls.push(['stop'])
    });
    mount224(host, s);
    assert.deepEqual(calls, [['return', host, s], ['advice', card, s, 'candy', true], ['stop']]);
    const [head, out, foot, , more] = card.children;
    assert.match(head.textContent, /火系.*按自动换人估算/);
    assert.equal(out.textContent, '跳层挑战暂不支持复算');
    assert.equal(foot.textContent, '');
    assert.equal(more.hidden, true);
  }
  assert.equal(
    sliceBetween(baseSrc, 'function previewFactory456(', '  const kick=()=>{').trimEnd(),
    sliceBetween(patchedSrc, 'function previewFactory456(', '  const kick=()=>{').trimEnd(),
    'T0: candy previewFactory456 must remain byte-for-byte untouched'
  );

  // T0a: Compatibility with tests/hidden441.test.cjs exact string slices
  {
    let next = 0, fire = 0, clock = 0, reads = 0, watches = 0;
    const timers = new Map();
    const doc = { hidden: false, addEventListener(name, cb) { assert.equal(name, 'visibilitychange'); this.changed = cb; } };
    const win = {
      setTimeout(fn, ms) { assert(ms > 0 && ms <= 1000); timers.set(++next, { fn, at: clock + ms }); return next; },
      clearTimeout(id) { timers.delete(id); }
    };
    const ctx = {
      window: win, document: doc, Date: { now: () => clock }, performance: { now: () => 0 }, PERF: { until: 0 },
      paused: false, pureAFK: false, panelActive: false, dead: () => false,
      conflict103: () => false, tabOwner: { tick: () => true },
      watchPeriod: 1000, syncWatch() { watches++; }, offerSave() { reads++; }, visibleTask: () => fire++
    };
    const scheduler = sliceBetween(patchedSrc, 'const timers=new Map(), observers=', 'function setPaused(');
    const change = sliceBetween(patchedSrc, "document.addEventListener('visibilitychange',()=>{\n  syncWatch();", '\nsyncWatch();');
    vm.runInNewContext(`${scheduler}\n${change}\ntimers.set(1,{key:1,hud:true,repeat:true,next:1000,period:1000,args:[],fn:visibleTask});startScheduler();`, ctx);
    const advance = (n) => { for (let i = 0; i < n; i++) { clock += 1000; for (const [id, { fn, at }] of [...timers]) if (at <= clock) { timers.delete(id); fn(); } } };
    advance(1); assert.equal(fire, 1);
    doc.hidden = true; doc.changed(); assert.equal(timers.size, 0);
    advance(300); assert.equal(fire, 1); assert.equal(reads, 0);
    doc.hidden = false; doc.changed(); assert.equal(reads, 1); assert.equal(timers.size, 1);
    advance(1); assert.equal(fire, 2);
    ctx.conflict103=()=>true;doc.changed();assert.equal(reads,1);
    ctx.conflict103=()=>false;ctx.tabOwner.tick=()=>false;doc.changed();assert.equal(reads,1);
  }

  // T0b: Compatibility with tests/archive/test-routes169.cjs exact slice (`function watchScreen(` .. `function nativeHint(`)
  {
    const runRoutes = (src) => {
      const dom = makeScreenDom();
      const names = 'adventure team pension underground raid trade map shop casino'.split(' ');
      for (const k of names) dom.main.append(dom.makeEl('div', 'screen-' + k));
      const jumps = [];
      dom.win.__pcpOpen = () => jumps.push(dom.win.__pcpOpenJump);
      const routesSlice = sliceBetween(src, 'function watchScreen(', 'function nativeHint(');
      const ctx = {
        window: dom.win, document: dom.doc, NativeObserver: dom.FakeObserver,
        paused: false, pureAFK: false, dead: () => false, raidHud416: null,
        Object, Array, Set, Map, JSON, Math, Number, String, Promise, Error,
        ...vx588VmStubs(dom.win, dom.doc, dom.FakeObserver)
      };
      vm.runInNewContext(routesSlice, ctx);
      for (const k of names) {
        const root = dom.doc.getElementById('screen-' + k);
        root.classList.add('active');
        assert.equal(root.querySelectorAll('[data-pcp=routes169]').length, 1, 'routes169 initial mount ' + k);
        root.replaceChildren(dom.makeEl('section'));
        const bars = dom.doc.querySelectorAll('[data-pcp=routes169]');
        assert.equal(bars.length, 1, 'routes169 reattached after redraw ' + k);
        assert.equal(bars[0].parentElement, root);
        for (const b of bars[0]._children) b.click();
        root.classList.remove('active');
        assert.equal(dom.doc.querySelector('[data-pcp=routes169]'), null, 'routes169 cleaned on leave ' + k);
      }
      return { jumps, visCount: dom.doc._target.listenerCount('visibilitychange') };
    };
    const rBase = runRoutes(baseSrc), rPatched = runRoutes(patchedSrc);
    // 5.5.0 merged trade. 6.5.85 removed pilot and away shortcuts,
    // retaining a single home link on the adventure page.
    assert.equal(rBase.jumps[0], 'home:pilot');
    const kept=rBase.jumps.slice(1).filter(route => !['dex:trade','home:rare','home:pilot'].includes(route));
    assert.deepEqual(rPatched.jumps, ['home', ...kept]);
    assert.ok(rPatched.jumps.includes('trade'));
    assert.equal(rBase.visCount, 10, 'baseline routes169 registers 9 watchScreen + 1 ug update = 10 visibilitychange listeners');
    assert.equal(rPatched.visCount, 1, 'patched routes169 shares 1 visibilitychange listener');
  }

  // =========================================================================
  // T1: Static Visibility Listener & Duplicate Polling Inventory (C14/C15)
  // =========================================================================
  const invBase = inventorySource(baseSrc);
  const invPatched = inventorySource(patchedSrc);
  assert.equal(invBase.permanentTotal, 40, 'baseline 8939c39 has 40 permanent visibilitychange listeners');
  assert.equal(invBase.refreshBaysDup, true);
  assert.equal(invBase.queueRaid8Dup, true);
  assert.equal(invBase.ugRewardDup, true);
  assert.equal(invBase.hasBindPkAlwaysInterval, true);
  assert.equal(invBase.hasRaidAlwaysInterval, true);
  assert.equal(invBase.hasLoopAlwaysInterval, true);
  assert.equal(invBase.hasBanner20sInterval, true);

  // Account separately for the two VX566 flushes and VX582 worker cleanup.
  const cleanupHooks = ['flushPace566()', 'flushLvh566()', 'dropFriendWorker582()', 'stop706()'];
  const stop=sliceBetween(patchedSrc,'function stop706(){','function manualSwitch708(');
  assert(stop.includes('clearTimeout(j.timer)')&&stop.includes('j.worker?.terminate()')&&stop.includes('cleanup588(stop706)'));
  for (const hook of cleanupHooks) {
    const guard = hook === 'dropFriendWorker582()' ? 'document.hidden&&!active472' : 'document.hidden';
    assert.ok(
      patchedSrc.includes("document.addEventListener('visibilitychange',()=>{if(" + guard + ")" + hook + "});") ||
      patchedSrc.includes("onGlobal588(document,'visibilitychange',()=>{if(" + guard + ")" + hook + "});")
    );
  }
  assert.equal(invPatched.permanentTotal - cleanupHooks.length, 7, 'off494 listener budget excluding verified cleanup hooks');
  assert.equal(invPatched.watchScreenVisListeners, 1);
  assert.equal(invPatched.refreshBaysDup, false);
  assert.equal(invPatched.queueRaid8Dup, false);
  assert.equal(invPatched.ugRewardDup, false);
  assert.equal(invPatched.hasBindPkAlwaysInterval, false);
  assert.equal(invPatched.hasRaidAlwaysInterval, false);
  assert.equal(invPatched.hasLoopAlwaysInterval, false);
  assert.equal(invPatched.hasBanner20sInterval, false);

  // =========================================================================
  // T2: watchScreen — First Render, Return to Foreground, Forced Refresh,
  //     Off-Screen Skip, No-Anchor AFK Sync, & Reinjection Teardown (C14)
  // =========================================================================
  function runWatchScreenSuite(source, isPatched) {
    const dom = makeScreenDom();
    const screens = ['screen-adventure', 'screen-team', 'screen-pension', 'screen-underground', 'screen-raid', 'screen-trade', 'screen-map', 'screen-shop', 'screen-casino', 'screen-tower'];
    for (const id of screens) {
      const el = dom.makeEl('div', id);
      if (id === 'screen-adventure') el.classList.add('active');
      dom.main.append(el);
    }
    const calls = new Map();
    const bump = k => calls.set(k, (calls.get(k) || 0) + 1);
    let isDead = false;
    const ctx = {
      window: dom.win, document: dom.doc, NativeObserver: dom.FakeObserver,
      paused: false, pureAFK: false, dead: () => isDead,
      Set, Map, Array, Object, Promise
    };
    const wsSrc = sliceBetween(source, 'function watchScreen(', '\n// Keep navigation outside');
    vm.runInNewContext(wsSrc + '\nthis.watchScreen = watchScreen;', ctx);

    // Register exact 20 watchScreen calls matching chrome/game.js (11 feature + 9 nav)
    const specs = [
      ['screen-raid', 'avoid-raid', '[data-raid-drawer]'],
      ['screen-map', 'avoid-map', '.mp-row'],
      ['screen-adventure', 'nav-adv', 'nav'],
      ['screen-team', 'nav-team', 'nav'],
      ['screen-map', 'nav-map', 'nav'],
      ['screen-pension', 'nav-pen', 'nav'],
      ['screen-underground', 'nav-ug', 'nav'],
      ['screen-raid', 'nav-raid', 'nav'],
      ['screen-trade', 'nav-trade', 'nav'],
      ['screen-shop', 'nav-shop', 'nav'],
      ['screen-casino', 'nav-cas', 'nav'],
      ['screen-pension', 'pen-render', '.pen-panel'],
      ['screen-underground', 'ug-bays', '#ug-root'],
      ['screen-casino', 'cas-render', '#cs-root'],
      ['screen-map', 'map-bind', undefined],
      ['screen-team', 'team-eta', undefined],
      ['screen-team', 'team-grid', '#pc-grid'],
      ['screen-trade', 'trade-bind', '.ot-tabs'],
      ['screen-raid', 'raid-bind', '#raid-root'],
      ['screen-tower', 'tower-bind', '#tower-root']
    ];
    for (const [id, tag, anchor] of specs) ctx.watchScreen(id, () => bump(tag), anchor);

    const listenerSnapshot = {
      vis: dom.doc._target.listenerCount('visibilitychange'),
      pause: dom.win._target.listenerCount('pcp-pause'),
      afk: dom.win._target.listenerCount('pcp-afk')
    };
    // Initial boot calls every entry once
    const initTotal = [...calls.values()].reduce((a, b) => a + b, 0);
    assert.equal(initTotal, 20, 'init registers and runs all 20 entries once');
    calls.clear();

    // T2b: 10 hide+show cycles (20 visibilitychange events) on #screen-adventure
    for (let i = 0; i < 10; i++) {
      dom.doc.hidden = true; dom.doc.dispatchEvent('visibilitychange');
      dom.doc.hidden = false; dom.doc.dispatchEvent('visibilitychange');
    }
    const vis20Total = [...calls.values()].reduce((a, b) => a + b, 0);
    const vis20Offscreen = vis20Total - (calls.get('nav-adv') || 0);
    assert.equal(calls.get('nav-adv'), 20, 'active #screen-adventure still runs on every hide/show');
    if (isPatched) {
      assert.equal(vis20Total, 20);
      assert.equal(vis20Offscreen, 0, 'patched: 0 off-screen refresh calls during 10 hide/show cycles');
    } else {
      assert.equal(vis20Total, 400);
      assert.equal(vis20Offscreen, 380, 'baseline counterexample: 380 wasted off-screen calls');
    }
    calls.clear();

    // Duplicate hidden=true event counterexample
    dom.doc.hidden = true; dom.doc.dispatchEvent('visibilitychange');
    dom.doc.dispatchEvent('visibilitychange');
    const dupHideCalls = [...calls.values()].reduce((a, b) => a + b, 0);
    if (isPatched) assert.equal(dupHideCalls, 1, 'patched: duplicate hidden=true skips 2nd cleanup');
    else assert.equal(dupHideCalls, 40, 'baseline: duplicate hidden=true fires all 20 screens twice');
    dom.doc.hidden = false; dom.doc.dispatchEvent('visibilitychange');
    calls.clear();

    // T2a/T2c: Navigate to #screen-underground -> first render -> forced refresh -> hide -> return to foreground
    dom.doc.getElementById('screen-adventure').classList.remove('active');
    dom.doc.getElementById('screen-underground').classList.add('active');
    assert.equal(calls.get('nav-adv'), 1, 'left adventure cleans up');
    assert.equal(calls.get('nav-ug'), 1, 'underground first render nav');
    assert.equal(calls.get('ug-bays'), 1, 'underground first render refreshBays');
    assert.equal(calls.get('raid-bind') || 0, 0, 'raid untouched');
    calls.clear();

    // Forced refresh while already visible (hidden=false)
    dom.doc.dispatchEvent('visibilitychange');
    assert.equal(calls.get('ug-bays'), 1, 'forced refresh updates active underground');
    assert.equal(calls.get('nav-ug'), 1, 'forced refresh updates active underground nav');
    if (isPatched) assert.equal(calls.get('raid-bind') || 0, 0, 'forced refresh skips off-screen raid');
    calls.clear();

    // Hide & return to foreground on #screen-underground
    dom.doc.hidden = true; dom.doc.dispatchEvent('visibilitychange');
    assert.equal(calls.get('ug-bays'), 1, 'hide cleans up underground once');
    dom.doc.hidden = false; dom.doc.dispatchEvent('visibilitychange');
    assert.equal(calls.get('ug-bays'), 2, 'return to foreground restores underground once');
    if (isPatched) assert.equal(calls.get('tower-bind') || 0, 0, 'off-screen tower skipped on return');
    calls.clear();

    // T2d: No-anchor screen (#screen-map) AFK toggle + hide counterexample
    dom.doc.getElementById('screen-underground').classList.remove('active');
    dom.doc.getElementById('screen-map').classList.add('active');
    calls.clear();
    ctx.pureAFK = true; dom.win.dispatchEvent('pcp-afk');
    dom.doc.hidden = true; dom.doc.dispatchEvent('visibilitychange');
    dom.doc.hidden = false; dom.doc.dispatchEvent('visibilitychange');
    ctx.pureAFK = false; dom.win.dispatchEvent('pcp-afk'); // map's own onWin('pcp-afk', bindMap) restores map here
    calls.clear();
    dom.doc.hidden = true; dom.doc.dispatchEvent('visibilitychange');
    assert.equal(calls.get('map-bind'), 1, 'no-anchor #screen-map MUST still clean up on hide after pureAFK off');
    dom.doc.hidden = false; dom.doc.dispatchEvent('visibilitychange');
    calls.clear();

    // T2e: Late-mounted screen (added to DOM after boot)
    const lateEl = dom.makeEl('div', 'screen-late');
    ctx.watchScreen('screen-late', () => bump('late-screen'), '#late-root');
    calls.clear();
    lateEl.classList.add('active');
    dom.main.append(lateEl);
    assert.equal(calls.get('late-screen'), 1, 'late-mounted screen renders on first appearance');
    calls.clear();

    // T2f: Reinjection / dead() cleanup
    isDead = true;
    dom.doc.dispatchEvent('visibilitychange');
    const afterDead = {
      vis: dom.doc._target.listenerCount('visibilitychange'),
      pause: dom.win._target.listenerCount('pcp-pause'),
      afk: dom.win._target.listenerCount('pcp-afk'),
      observers: dom.observerCount()
    };
    if (isPatched) {
      assert.deepEqual(afterDead, { vis: 0, pause: 0, afk: 0, observers: 0 }, 'patched: zero leaked listeners/observers after dead()');
    } else {
      assert.equal(afterDead.vis, 21, 'baseline leak: 21 visibilitychange listeners remain after dead()');
      assert.equal(afterDead.pause, 21, 'baseline leak: 21 pcp-pause listeners remain after dead()');
    }
    return { listenerSnapshot, vis20Total, vis20Offscreen, dupHideCalls, afterDead };
  }

  const wsBase = runWatchScreenSuite(baseSrc, false);
  const wsPatched = runWatchScreenSuite(patchedSrc, true);

  // =========================================================================
  // T3: onVis Ordering, recheck220 Dedup, refreshBays/queueRaid8 Dedup,
  //     Wild Shiny Preservation, & pcp-probe441 Reinjection Teardown (C14)
  // =========================================================================
  {
    const runVisOrder = (isPatched) => {
      const dom = makeScreenDom();
      const order = [];
      let isDead = false, watchPeriod = 1000, offers = [], pilots = 0, wildTicks = 0, arCleaned = 0, leftOwner = 0, stoppedSched = 0;
      const ctx = {
        window: dom.win, document: dom.doc, Event: FakeEvent,
        navigator: { onLine: true },
        dead: () => isDead,
        swallow588(_tag,error){throw error},
        paused: false, pureAFK: false, panelActive: false,
        wildLock: true,
        AUTO: { who: '' },
        pilot7: { on: true }, pilotBusy7: false,
        pilotReady7: () => true, saveBusy:false, saveApplied:1, saveSequence:1,
        saveSnapshot: { team: [1] },
        tabOwner: { tick: () => true, leave: () => { leftOwner++; } },
        conflict103: () => false,
        watchPeriod,
        syncWatch: () => { order.push('syncWatch'); ctx.watchPeriod = ctx.document.hidden ? 0 : 1000; },
        stopScheduler: () => { stoppedSched++; order.push('stopScheduler'); },
        startScheduler: () => { order.push('startScheduler'); },
        offerSave: (why, force) => { offers.push({ why, force }); order.push('offerSave:' + why); return true; },
        tickPilot: () => { pilots++; order.push('tickPilot'); },
        wildLockTick: () => { wildTicks++; order.push('wildLockTick'); },
        refreshOwner: () => order.push('refreshOwner'),
        nightEvent: () => order.push('nightEvent'),
        reset: () => order.push('smoothReset'),
        boundary200: () => order.push('boundary200'),
        field123: { reset: () => order.push('fieldReset') },
        resetWildMeter: () => order.push('wildMeterReset'),
        arObsOff: () => { arCleaned++; }, arIvOff: () => { arCleaned++; },
        watchScreen: { _hub494: { teardown() { order.push('watchHubTeardown'); } } }
      };
      if (isPatched) {
        const onVisCode = sliceBetween(patchedSrc, 'const onWin=', '// One visible tab drives');
        const l1233 = sliceBetween(patchedSrc, "document.addEventListener('visibilitychange',()=>{\n  syncWatch();", '\nsyncWatch();');
        const recheckCode = sliceBetween(patchedSrc, 'function recheck220(', 'function pilotLive7(')
          + sliceBetween(patchedSrc, 'let resumePilot220=null;', "onWin('pageshow',e=>{if(e.persisted)window.__pcpFlow108");
        dom.win.__pcpFlow108={wake:source=>order.push('wake:'+source)};
        const probeEnd = patchedSrc.lastIndexOf('\n  })();');
        const probeCode = patchedSrc.slice(patchedSrc.lastIndexOf('function onProbe441('), probeEnd > 0 ? probeEnd : patchedSrc.lastIndexOf('\n}'));
        vm.runInNewContext(`
          ${onVisCode}
          onVis(refreshOwner,{pre:true});
          onVis(nightEvent,{pre:true});
          onVis(reset,{pre:true});
          onVis(()=>{if(document.hidden)boundary200('页面已隐藏')},{pre:true});
          ${l1233}
          onVis(field123.reset);
          onVis(resetWildMeter);
          onWin('visibilitychange',()=>{if(!document.hidden&&wildLock)wildLockTick()},true);
          ${recheckCode}
          onVis(()=>{if(dead()){arObsOff();arIvOff();return}},{onDead:true});
          ${probeCode}
        `, ctx);
      } else {
        const onWinCode = 'const onWin=(t,f,o)=>window.addEventListener(t,e=>{if(!dead())f(e)},o);';
        const l1233 = sliceBetween(baseSrc, "document.addEventListener('visibilitychange',()=>{\n  syncWatch();", '\nsyncWatch();');
        const recheckCode = sliceBetween(baseSrc, 'function recheck220(', 'function pilotLive7(');
        const probeCode = baseSrc.slice(baseSrc.lastIndexOf("window.addEventListener('pcp-probe441'"), baseSrc.lastIndexOf('\n}'));
        vm.runInNewContext(`
          ${onWinCode}
          document.addEventListener('visibilitychange',refreshOwner);
          document.addEventListener('visibilitychange',nightEvent);
          document.addEventListener('visibilitychange',reset);
          document.addEventListener('visibilitychange',()=>{if(document.hidden)boundary200('页面已隐藏')});
          ${l1233}
          document.addEventListener('visibilitychange',field123.reset);
          document.addEventListener('visibilitychange',resetWildMeter);
          onWin('visibilitychange',()=>{if(!document.hidden&&wildLock)wildLockTick()},true);
          ${recheckCode}
          document.addEventListener('visibilitychange',()=>{if(dead()){arObsOff();arIvOff();return}});
          ${probeCode}
        `, ctx);
      }

      const docVisBefore = dom.doc._target.listenerCount('visibilitychange');
      // Hide -> Show cycle (also bubble to window for wildLock)
      dom.doc.hidden = true;
      dom.doc.dispatchEvent('visibilitychange');
      dom.win.dispatchEvent('visibilitychange');
      order.length = 0; offers.length = 0; pilots = 0; wildTicks = 0;

      dom.doc.hidden = false;
      dom.doc.dispatchEvent('visibilitychange');
      dom.win.dispatchEvent('visibilitychange');
      const showOrder = [...order];
      const showOffers = [...offers];
      const showPilots = pilots;
      const showWildTicks = wildTicks;

      // Reconnect first asks the route session to validate its save. The
      // visibility adapter must not issue a second unconditional raw read.
      offers.length = 0;
      dom.win.dispatchEvent('online');
      const onlineOffers = [...offers];
      if(isPatched)assert.deepEqual(order.filter(v=>v.startsWith('wake:')),['wake:online']);

      // Fallback counterexample: visibilitychange when watchPeriod === 0 MUST still call offerSave('resume220', false)
      offers.length = 0;
      ctx.syncWatch = () => { ctx.watchPeriod = 0; };
      dom.doc.dispatchEvent('visibilitychange');
      const zeroWatchOffers = [...offers];

      // Live probe must veto reinjection
      const liveEv = new FakeEvent('pcp-probe441', { cancelable: true });
      dom.win.dispatchEvent(liveEv);
      assert.equal(liveEv.defaultPrevented, true, 'live instance vetoes reinjection');

      // Dead probe must allow reinjection & clean up
      isDead = true;
      const deadEv = new FakeEvent('pcp-probe441', { cancelable: true });
      dom.win.dispatchEvent(deadEv);
      assert.equal(deadEv.defaultPrevented, false, 'dead instance allows reinjection');
      const docVisAfterProbe = dom.doc._target.listenerCount('visibilitychange');
      const probeAfter = dom.win._target.listenerCount('pcp-probe441');
      // After teardown, further visibilitychange must NOT run dead pre/post handlers
      order.length = 0;
      dom.doc.dispatchEvent('visibilitychange');
      const deadVisOrder = [...order];
      return {
        docVisBefore, showOrder, showOffers, showPilots, showWildTicks,
        onlineOffers, zeroWatchOffers, docVisAfterProbe, probeAfter, arCleaned, leftOwner, stoppedSched, deadVisOrder
      };
    };

    const rBase = runVisOrder(false);
    const rPatched = runVisOrder(true);
    assert.equal(rBase.docVisBefore, 9);
    assert.equal(rPatched.docVisBefore, 3, 'patched collapses 9 direct listeners to 3 (pre + literal-1233 + post)');
    // Exact ordering check: pre-1233 before syncWatch, post-1233 after startScheduler
    assert(rPatched.showOrder.indexOf('refreshOwner') < rPatched.showOrder.indexOf('syncWatch'));
    assert(rPatched.showOrder.indexOf('smoothReset') < rPatched.showOrder.indexOf('syncWatch'));
    assert(rPatched.showOrder.indexOf('startScheduler') < rPatched.showOrder.indexOf('fieldReset'));
    assert(rPatched.showOrder.indexOf('startScheduler') < rPatched.showOrder.indexOf('tickPilot'));
    // OfferSave dedup
    assert.deepEqual(rBase.showOffers.map(x => x.why), ['visible', 'resume220']);
    assert.deepEqual(rPatched.showOffers.map(x => x.why), ['visible'], 'patched skips duplicate rawSave/offerSave on visibility wake');
    assert.equal(rPatched.showPilots, 1, 'pilot recheck still runs');
    assert.equal(rPatched.showWildTicks, 1, 'wild shiny lock tick preserved');
    assert.deepEqual(rBase.onlineOffers.map(x => x.why), ['resume220']);
    assert.deepEqual(rPatched.onlineOffers, [], 'route wake handles the read once (see away783 for stale saves)');
    assert.deepEqual(rPatched.zeroWatchOffers.map(x => x.why), ['resume220'], 'watchPeriod=0 fallback still calls offerSave(resume220)');
    // Reinjection cleanup
    assert.equal(rBase.docVisAfterProbe, 9, 'baseline leaves all 9 doc listeners on reinjection');
    assert.equal(rPatched.docVisAfterProbe, 1, 'patched cleans up pre+post hubs on pcp-probe441 (only literal-1233 stays)');
    assert.equal(rPatched.probeAfter, 0, 'patched removes dead pcp-probe441 listener');
    assert.equal(rPatched.arCleaned, 2, 'patched runs onDead cleanup (arObsOff+arIvOff) during reinjection');
    assert.equal(rPatched.leftOwner, 1);
    assert(!rPatched.deadVisOrder.includes('refreshOwner') && !rPatched.deadVisOrder.includes('fieldReset'),
      'dead pre/post handlers never fire again after reinjection teardown');
  }

  // T3c: refreshBays & queueRaid8 deduplication + raidTimer8 cancellation on hide/leave
  {
    async function testRaidAndUgDedup(source, isPatched) {
      const dom = makeScreenDom();
      const adv = dom.makeEl('div', 'screen-adventure'); adv.classList.add('active');
      const ug = dom.makeEl('div', 'screen-underground'); ug.append(dom.makeEl('div', 'ug-root'));
      const raid = dom.makeEl('div', 'screen-raid'); raid.append(dom.makeEl('div', 'raid-root'));
      const tower = dom.makeEl('div', 'screen-tower'); tower.append(dom.makeEl('div', 'tower-root'));
      dom.main.append(adv, ug, raid, tower);

      const clk = makeClock();
      let isDead = false, bayCalls = 0, raidQueueCalls = 0, raidRenderCalls = 0, raidIntervalCount = 0;
      const hudTimers = new Map();
      let hseq = 0;
      const ctx = {
        window: dom.win, document: dom.doc, NativeObserver: dom.FakeObserver,
        paused: false, pureAFK: false, economy110: false,
        saving110: () => ctx.pureAFK || ctx.economy110,
        dead: () => isDead,
        setTimeout: clk.setTimeout, clearTimeout: clk.clear,
        hudInterval(fn, ms) {
          const id = ++hseq;
          const tid = clk.setInterval(fn, ms);
          hudTimers.set(id, tid);
          return id;
        },
        clearInterval(id) {
          const tid = hudTimers.get(id);
          if (tid != null) { clk.clear(tid); hudTimers.delete(id); }
        },
        raidHud416: () => {},
        pcpSlotRegistry600: { unmount(key) { assert.equal(key, 'bloc758'); } },
        showTower: () => {},
        scanRaid: () => {},
        clear224: () => {},
        clear304: () => {},
        invest140: { stop() {} },
        ASK: { clear() {} },
        raidBox8: null, towerBox: null,
        offerSave: () => {},
        renderRaid8: () => { raidRenderCalls++; },
        refreshBays: () => { bayCalls++; },
        Set, Map, Array, Object, Promise,
        ...vx588VmStubs(dom.win, dom.doc, dom.FakeObserver)
      };
      const onVisCode = isPatched
        ? sliceBetween(source, 'const onWin=', '// One visible tab drives')
        : 'const onWin=(t,f,o)=>window.addEventListener(t,e=>{if(!dead())f(e)},o);';
      const wsCode = sliceBetween(source, 'function watchScreen(', '\n// Keep navigation outside');
      const raidEnd = source.includes("  onGlobal588(document,'click',event=>{if(event.target.closest?.('#screen-raid'))")
        ? "  onGlobal588(document,'click',event=>{if(event.target.closest?.('#screen-raid'))"
        : "  document.addEventListener('click',event=>{if(event.target.closest?.('#screen-raid'))";
      const switchCode=source.includes('  let pending706,')?
        sliceBetween(source,'  let pending706,','  cleanup588(stop706);'):'';
      const blocCode = source.includes('let blocStage758=')
        ? sliceBetween(source, 'let blocStage758=', 'function trainingNative140(') : '';
      const raidCode = sliceBetween(source, '  function queueRaid8(){', raidEnd);
      const ugVisLine = source.includes("document.addEventListener('visibilitychange',refreshBays);")
        ? "document.addEventListener('visibilitychange',refreshBays);" : '';

      vm.runInNewContext(`
        ${onVisCode}
        ${wsCode}
        let raidTimer8=0;
        ${switchCode}
        ${blocCode}
        ${ugVisLine}
        watchScreen('screen-underground',()=>{raidHud416?.();refreshBays()},'#ug-root');
        ${raidCode.replace('function queueRaid8(){', 'function queueRaid8(){ __onQ();')}
        this._hudCount = () => hudTimers.size;
      `, Object.assign(ctx, { __onQ: () => { raidQueueCalls++; } }));

      // Reset boot counts
      bayCalls = 0; raidQueueCalls = 0; raidRenderCalls = 0;

      // 1) On #screen-adventure: hide + show + 10 min idle
      dom.doc.hidden = true; dom.doc.dispatchEvent('visibilitychange');
      dom.doc.hidden = false; dom.doc.dispatchEvent('visibilitychange');
      const advVisBays = bayCalls, advVisRaidQ = raidQueueCalls;
      await clk.advance(600000);
      const adv10mRaidRenders = raidRenderCalls;
      const advHudTimers = hudTimers.size;

      // 2) Switch to #screen-underground: hide + show
      bayCalls = 0; raidQueueCalls = 0;
      adv.classList.remove('active'); ug.classList.add('active');
      bayCalls = 0; raidQueueCalls = 0;
      dom.doc.hidden = true; dom.doc.dispatchEvent('visibilitychange');
      dom.doc.hidden = false; dom.doc.dispatchEvent('visibilitychange');
      const ugVisBays = bayCalls, ugVisRaidQ = raidQueueCalls;

      // 3) Switch to #screen-raid: verify 15s timer runs while active, and pending 140ms raidTimer8 cancels on hide!
      ug.classList.remove('active'); raid.classList.add('active');
      raidQueueCalls = 0; raidRenderCalls = 0;
      dom.doc.hidden = true; dom.doc.dispatchEvent('visibilitychange');
      await clk.advance(200); // > 140ms: pending raidTimer8 must NOT render while hidden
      const hiddenRaidRenderAfter140 = raidRenderCalls;
      dom.doc.hidden = false; dom.doc.dispatchEvent('visibilitychange');
      const raidVisQ = raidQueueCalls;
      await clk.advance(60000); // 1 min on active #screen-raid -> initial 140ms render + 4x 15s renders = 5
      const raid1mRenders = raidRenderCalls;

      // Economy mode on #screen-raid stops 15s timer; leaving economy mode restores it
      ctx.economy110 = true; dom.win.dispatchEvent('pcp-economy110');
      const raidEconTimers = hudTimers.size;
      ctx.economy110 = false; dom.win.dispatchEvent('pcp-economy110');
      const raidAfterEconTimers = hudTimers.size;

      // Leave #screen-raid -> 15s timer stops immediately
      raid.classList.remove('active'); adv.classList.add('active');
      const afterLeaveTimers = hudTimers.size;

      return {
        advVisBays, advVisRaidQ, adv10mRaidRenders, advHudTimers,
        ugVisBays, ugVisRaidQ, raidVisQ, hiddenRaidRenderAfter140, raid1mRenders,
        raidEconTimers, raidAfterEconTimers, afterLeaveTimers
      };
    }

    const rBase = await testRaidAndUgDedup(baseSrc, false);
    const rPatched = await testRaidAndUgDedup(patchedSrc, true);
    assert.equal(rBase.advVisBays, 4, 'baseline: 4 refreshBays calls on #screen-adventure hide+show');
    assert.equal(rBase.advVisRaidQ, 6, 'baseline: 6 queueRaid8 calls on #screen-adventure hide+show');
    assert.equal(rBase.advHudTimers, 1, 'baseline: always-on 15s renderRaid8 timer even on #screen-adventure');

    assert.equal(rPatched.advVisBays, 0, 'patched: 0 refreshBays calls on #screen-adventure');
    assert.equal(rPatched.advVisRaidQ, 0, 'patched: 0 queueRaid8 calls on #screen-adventure');
    assert.equal(rPatched.advHudTimers, 0, 'patched: 0 renderRaid8 timers on #screen-adventure');
    assert.equal(rPatched.ugVisBays, 2, 'patched: exactly 1 hide + 1 show refreshBays on #screen-underground');
    assert.equal(rPatched.ugVisRaidQ, 0, 'patched: 0 queueRaid8 on #screen-underground');
    assert.equal(rPatched.raidVisQ, 2, 'patched: exactly 1 hide + 1 show queueRaid8 on #screen-raid');
    assert.equal(rPatched.hiddenRaidRenderAfter140, 0, 'patched: pending 140ms raidTimer8 cancelled on hide');
    assert.equal(rPatched.raid1mRenders, 5, 'patched: active #screen-raid still runs 140ms + 4x 15s renders');
    assert.equal(rPatched.raidEconTimers, 0, 'patched: economy110 stops 15s raid timer');
    assert.equal(rPatched.raidAfterEconTimers, 1, 'patched: leaving economy110 restores 15s raid timer');
    assert.equal(rPatched.afterLeaveTimers, 0, 'patched: leaving #screen-raid clears 15s raid timer');
  }

  // =========================================================================
  // T4: C15 Timers — #evt-pick (C15.1), refreshLoop (C15.3), Banner 20s (C15.4)
  // =========================================================================
  // T4a: #evt-pick 5s timer & off-screen visibilitychange (C15.1)
  async function testEvtPick(source, isPatched) {
    const dom = makeScreenDom();
    const pk = dom.makeEl('div', 'evt-pick');
    dom.body.append(pk);
    const clk = makeClock();
    const hudTimers = new Map();
    let hseq = 0, intervalTicks = 0, rafCalls = 0, hideCalls = 0, clearCalls = 0, isDead = false;
    const ctx = {
      window: dom.win, document: dom.doc, NativeObserver: dom.FakeObserver,
      Date: { now: clk.now }, PERF: { until: 0 },
      paused: false, pureAFK: false, economy110: false, dead: () => isDead,
      opening: null, lastOpen: false, cur: null, chip: null, AFKN: null, tipEl: null,
      visit447: null, PKEL: null, raf: 0, perfT: 0, roomPicker414: null, css: { isConnected: true },
      switchingPicker679: null, switchingTeam679: false,
      layer: dom.makeEl('div'),
      setTimeout: clk.setTimeout, clearTimeout: clk.clear,
      requestAnimationFrame(fn) { rafCalls++; return clk.setTimeout(fn, 16); },
      hudInterval(fn, ms) {
        const id = ++hseq;
        const tid = clk.setInterval(() => { intervalTicks++; fn(); }, ms);
        hudTimers.set(id, tid);
        return id;
      },
      clearInterval(id) {
        const tid = hudTimers.get(id);
        if (tid != null) { clk.clear(tid); hudTimers.delete(id); }
      },
      visible: el => !!el?.isConnected && el.classList.contains('open') && !el.hidden,
      covered413: () => false,
      hidePicker413: () => { hideCalls++; },
      clearMarks: () => { clearCalls++; },
      previewNative440: () => {},
      preview414: () => false,
      previewFactory456: () => false,
      filling412: () => false,
      progress412: () => {},
      manualBoss20: () => false,
      afkNotice: () => {},
      defer447: () => false,
      frame: () => { ctx.raf = 0; },
      watchWake440: () => {},
      placeChip440: () => {},
      paint: () => {},
      CustomEvent: FakeEvent,
      ...vx588VmStubs(dom.win, dom.doc, dom.FakeObserver)
    };
    const onVisCode = isPatched
      ? sliceBetween(source, 'const onWin=', '// One visible tab drives')
      : 'const onWin=(t,f,o)=>window.addEventListener(t,e=>{if(!dead())f(e)},o);';
    const hideBlock = isPatched
      ? sliceBetween(source, '  let pkTimer494=0;', '  // Native event cards')
      : sliceBetween(source, '  function hidePicker413(){', '  // Native event cards');
    const pkBlock = sliceBetween(source, '  const kick=()=>{', '\n})();\n// 0.4.14：恢复');
    const instrumentedHide = hideBlock.replace('function hidePicker413(){', 'function hidePicker413(){ __onHide();');
    vm.runInNewContext(`${onVisCode}\n${instrumentedHide}\n${pkBlock}`, Object.assign(ctx, { __onHide: () => { hideCalls++; } }));

    // 1) Closed #evt-pick: 10 minutes idle + 5 hide/show cycles
    await clk.advance(600000);
    const closed10mTicks = intervalTicks;
    const closedTimers = hudTimers.size;
    rafCalls = 0; hideCalls = 0;
    for (let i = 0; i < 5; i++) {
      dom.doc.hidden = true; dom.doc.dispatchEvent('visibilitychange');
      dom.doc.hidden = false; dom.doc.dispatchEvent('visibilitychange');
    }
    const closedVisRaf = rafCalls, closedVisHide = hideCalls;

    // 2) Open #evt-pick (.open) -> arms 5s timer & renders
    intervalTicks = 0; rafCalls = 0;
    pk.classList.add('open');
    await clk.advance(30020);
    const open30sTicks = intervalTicks;
    const openTimers = hudTimers.size;
    const openRaf = rafCalls;

    // 3) Hide & return while #evt-pick.open -> stops timer on hide, restores on return
    dom.doc.hidden = true; dom.doc.dispatchEvent('visibilitychange');
    const hiddenOpenTimers = hudTimers.size;
    rafCalls = 0;
    dom.doc.hidden = false; dom.doc.dispatchEvent('visibilitychange');
    const returnOpenRaf = rafCalls;
    const returnOpenTimers = hudTimers.size;

    // 4) Close #evt-pick -> timer stops immediately
    pk.classList.remove('open');
    const afterCloseTimers = hudTimers.size;
    intervalTicks = 0;
    await clk.advance(600000);
    const afterClose10mTicks = intervalTicks;

    // 5) Open then detach #evt-pick from DOM -> timer stops immediately
    pk.classList.add('open');
    assert.equal(hudTimers.size, 1);
    pk.remove();
    const afterDetachTimers = hudTimers.size;

    return {
      closed10mTicks, closedTimers, closedVisRaf, closedVisHide,
      open30sTicks, openTimers, openRaf,
      hiddenOpenTimers, returnOpenRaf, returnOpenTimers,
      afterCloseTimers, afterClose10mTicks, afterDetachTimers
    };
  }

  const pkBase = await testEvtPick(baseSrc, false);
  const pkPatched = await testEvtPick(patchedSrc, true);
  assert.equal(pkBase.closed10mTicks, 120, 'baseline: 120 bindPk polls in 10m with closed #evt-pick');
  assert.equal(pkBase.closedVisHide, 10, 'baseline: closed #evt-pick calls hidePicker413 on every hide+show');
  assert.equal(pkPatched.closed10mTicks, 0, 'patched: 0 bindPk polls in 10m with closed #evt-pick');
  assert.equal(pkPatched.closedTimers, 0);
  assert.equal(pkPatched.closedVisRaf, 0, 'patched: 0 rAF kicks on visibility wake when #evt-pick closed');
  assert.equal(pkPatched.closedVisHide, 0, 'patched: 0 hidePicker413 calls when #evt-pick closed');
  assert.equal(pkPatched.open30sTicks, 6, 'patched: open #evt-pick still runs 5s polling (6x in 30s)');
  assert.equal(pkPatched.openTimers, 1);
  assert(pkPatched.openRaf >= 1, 'patched: open #evt-pick triggers rAF render');
  assert.equal(pkPatched.hiddenOpenTimers, 0, 'patched: hiding stops open #evt-pick timer');
  assert(pkPatched.returnOpenRaf >= 1 && pkPatched.returnOpenTimers === 1, 'patched: returning to foreground restores open #evt-pick');
  assert.equal(pkPatched.afterCloseTimers, 0, 'patched: closing #evt-pick stops timer immediately');
  assert.equal(pkPatched.afterClose10mTicks, 0);
  assert.equal(pkPatched.afterDetachTimers, 0, 'patched: detaching #evt-pick stops timer immediately');

  // T4c: refreshLoop event-driven verification (C15.3)
  {
    const dom = makeScreenDom();
    let loopTxt = '', refreshCalls = 0;
    const ctx = {
      window: dom.win, document: dom.doc,
      pcpDead: () => false, dead: () => false, paused: false,
      saveSnapshot: { seed: 1, under: {} },
      body: dom.makeEl('div'), HSIG: '', HIN: {}, loopSig: '',
      refresh: async () => { refreshCalls++; ctx.loopSig = loopTxt; },
      hudInterval: () => assert.fail('refreshLoop must not register a 15s hudInterval'),
      setTimeout: () => 0,
      MEMSUB: [],
      ...vx588VmStubs(dom.win, dom.doc, dom.FakeObserver)
    };
    dom.win.__pcpLoopWarning = () => (loopTxt ? { txt: loopTxt } : null);
    const onVisCode = sliceBetween(patchedSrc, 'const onWin=', '// One visible tab drives');
    const loopCode = sliceBetween(patchedSrc, '  function refreshLoop(){', '  MEMSUB.push(');
    vm.runInNewContext(`${onVisCode}\n${loopCode}`, ctx);

    // Prime initial resourceKey201 with unchanged loop
    dom.win.dispatchEvent('pcp-save-ready');
    refreshCalls = 0;

    // 1. Save changes adv.loops (same resourceKey201) -> pcp-save-ready fires -> refreshLoop updates immediately!
    loopTxt = '开了 2 个循环 · 1、2';
    dom.win.dispatchEvent('pcp-save-ready');
    assert.equal(refreshCalls, 1, 'pcp-save-ready triggers refresh on loop change');
    // Unchanged loop on next save -> no extra loop refresh
    dom.win.dispatchEvent('pcp-save-ready');
    assert.equal(refreshCalls, 1, 'unchanged loop skips extra refresh');
    // 2. Hidden loop change -> returning to foreground catches it via onVis
    dom.doc.hidden = true; dom.doc.dispatchEvent('visibilitychange');
    loopTxt = '开了 3 个循环 · 1、2、3';
    dom.doc.hidden = false; dom.doc.dispatchEvent('visibilitychange');
    assert.equal(refreshCalls, 2, 'return to foreground refreshes changed loop warning');
    // 3. Verify arStart, arStop, and live.json load all call window.__pcpBarRefresh?.()
    assert(patchedSrc.includes('arPaint();window.__pcpRetargetHUD?.();window.__pcpBarRefresh?.()}'), 'arStop calls __pcpBarRefresh');
    assert(patchedSrc.includes('window.__pcpRetargetHUD?.();window.__pcpBarRefresh?.();'), 'arStart calls __pcpBarRefresh');
    assert(
      patchedSrc.includes("loadDataOnce('live').then(d=>{chapters=d.ch||[];chapterRevision++;window.__pcpBarRefresh?.()}).catch(()=>{});") ||
      patchedSrc.includes("loadDataOnce('live').then(d=>{chapters=d.ch||[];chapterRevision++;window.__pcpBarRefresh?.()}).catch(err=>swallow588("),
      'live.json load calls __pcpBarRefresh'
    );
  }

  // T4d: Banner 20s setInterval -> Exact bannerTimer (C15.4) with real chrome/reminders.js
  async function testBannerTimer(source, isPatched) {
    const pcrCtx = { Date, Math, Number, String, Array, Object, Set, Map, Intl };
    pcrCtx.self = pcrCtx; pcrCtx.globalThis = pcrCtx;
    vm.runInNewContext(remindersSrc, pcrCtx);
    const PCR = pcrCtx.PCR;

    async function runScenario(opts) {
      const dom = makeScreenDom();
      const clk = makeClock(opts.startWall);
      const bar = dom.makeEl('div'), badge = dom.makeEl('span'), btn = dom.makeEl('button');
      dom.body.append(bar, badge, btn);
      let intervalRegs = 0, intervalWakes = 0;
      const stats = { remRun: 0, remSkip: 0 };
      dom.win.__pcpTickStats = stats;
      const ctx = {
        window: dom.win, document: dom.doc, PCR,
        Date: { now: clk.now }, Math, Number, String, Array, Object, Set, Map, Promise,
        MEMP: Promise.resolve({ pcpSnap: opts.snap, pcpRem: opts.rem || { banner: true, ring: true, leadMin: 15, on: { berry: true, egg: true, daily: false, weekly: false, world: false, mega: true } } }),
        MEMSUB: [],
        MEGA: opts.mega || null,
        DIS: {}, BMINI: {},
        bar, badge, btn, banner() {},
        panelActive: false, paused: false, dead: () => false,
        stSet: () => {},
        setTimeout: clk.setTimeout, clearTimeout: clk.clear,
        setInterval(fn, ms) { intervalRegs++; return clk.setInterval(() => { intervalWakes++; fn(); }, ms); },
        clearInterval: clk.clear,
        ...vx588VmStubs(dom.win, dom.doc, dom.FakeObserver)
      };
      const onVisCode = isPatched
        ? sliceBetween(source, 'const onWin=', '// One visible tab drives')
        : 'const onWin=(t,f,o)=>window.addEventListener(t,e=>{if(!dead())f(e)},o);';
      const bannerSlice = sliceBetween(source, "let TSIG='',bannerTimer=0,TIN={};", 'let catalogKey104,catalogRows104');
      vm.runInNewContext(`${onVisCode}\n${bannerSlice}`, ctx);
      await flush(4);
      const closedIntervalRegs = intervalRegs;

      // Open panel
      ctx.panelActive = true;
      dom.win.dispatchEvent('pcp-panel-change');
      await flush(6);
      const afterOpen = { wakes: clk.wakes(), remRun: stats.remRun, remSkip: stats.remSkip, badge: badge.textContent, bg: btn.style.background };

      // Advance scenario duration
      await clk.advance(opts.durationMs);
      const afterDur = {
        wakes: clk.wakes() - afterOpen.wakes,
        intervalWakes,
        remRun: stats.remRun - afterOpen.remRun,
        remSkip: stats.remSkip - afterOpen.remSkip,
        badge: badge.textContent,
        badgeDisplay: badge.style.display,
        toasts: bar._children.length,
        toastText: bar._children[0]?.title || bar._children[0]?._children?.[0]?.title || bar._children[0]?._children?.[0]?.textContent || '',
        bg: btn.style.background,
        timers: clk.count()
      };

      // Hide & return while panel open
      let hideWakes = 0;
      if (opts.checkHide) {
        const w0 = clk.wakes();
        dom.doc.hidden = true; dom.doc.dispatchEvent('visibilitychange');
        await clk.advance(120000);
        hideWakes = clk.wakes() - w0;
        dom.doc.hidden = false; dom.doc.dispatchEvent('visibilitychange');
        await flush(6);
      }

      // Dismiss first toast if requested
      let badgeAfterDismiss = null;
      if (opts.checkDismiss && bar._children[0]) {
        const closeBtn = bar._children[0]._children[1];
        if (closeBtn) {
          closeBtn.dispatchEvent({ type: 'click', stopPropagation() {} });
          await flush(6);
          badgeAfterDismiss = badge.textContent;
        }
      }

      return { closedIntervalRegs, afterOpen, afterDur, hideWakes, badgeAfterDismiss };
    }

    const t0 = Date.parse('2026-12-25T10:00:00.000Z');
    // Scenario 1: Next event 2h away (outside 60m ring window) -> 10 min open
    const far = await runScenario({
      startWall: t0,
      snap: { buffs: { atk: { key: 'razz-berry', until: t0 + 135 * 60000 } }, eggs: [] },
      durationMs: 600000
    });
    // Scenario 2: Next event 30m away (inside 60m ring window) -> 10 min open (+50ms for 10th minute boundary +10ms)
    const near = await runScenario({
      startWall: t0,
      snap: { buffs: { atk: { key: 'razz-berry', until: t0 + 45 * 60000 } }, eggs: [] },
      durationMs: 600050,
      checkHide: true
    });
    // Scenario 3: Exact boundary (egg hatches at +3m17s) + dismiss
    const exact = await runScenario({
      startWall: t0,
      snap: { buffs: {}, eggs: [{ id: 1, hatchAt: t0 + 197000 }, { id: 2, hatchAt: t0 + 197000 }] },
      durationMs: 198000,
      checkDismiss: true
    });
    // Scenario 4: Live active mega stone window countdown updates every minute without 20s setInterval
    const liveMega = await runScenario({
      startWall: t0,
      snap: { buffs: {}, eggs: [], mega: { g: {}, s: {} } },
      rem: { banner: true, ring: false, leadMin: 15, on: { berry: false, egg: false, daily: false, weekly: false, world: false, mega: true } },
      mega: {
        mega: {
          stones: [{ k: 'charizardite-x', zh: '喷火龙X' }],
          windows: [{ s: '2026-12-25 17:55', e: '2026-12-25 18:10', ch: 1, st: ['喷火龙X'] }]
        }
      },
      durationMs: 120050
    });
    const leadMega = await runScenario({
      startWall: t0,
      snap: {buffs:{},eggs:[],mega:{g:{},s:{}}},
      rem: {banner:true,ring:false,leadMin:15,on:{berry:false,egg:false,daily:false,weekly:false,world:false,mega:true}},
      mega:{mega:{stones:[{k:'stone',zh:'测试'}],windows:[{s:'2026-12-25 18:10',e:'2026-12-25 18:20',ch:1,st:['测试']}]}},
      durationMs:120050
    });
    return { far, near, exact, liveMega, leadMega };
  }

  const banBase = await testBannerTimer(baseSrc, false);
  const banPatched = await testBannerTimer(patchedSrc, true);

  assert.equal(banBase.far.closedIntervalRegs, 1, 'baseline registers permanent 20s setInterval');
  assert.equal(banBase.far.afterDur.intervalWakes, 30, 'baseline: 30 wakeups in 10m (far event)');
  assert.equal(banBase.far.afterDur.remSkip, 20, 'baseline: 20 wasted remSkip in 10m');

  assert.equal(banPatched.far.closedIntervalRegs, 0, 'patched: 0 permanent setInterval');
  assert.equal(banPatched.far.afterDur.wakes, 0, 'patched: 0 wakeups in 10m when next event > 60m away');
  assert.equal(banPatched.far.afterDur.remSkip, 0);
  assert.equal(banPatched.near.afterDur.wakes, 10, 'patched: 10 exact minute wakeups in 10m inside 60m ring (-66.7%)');
  assert.equal(banPatched.near.afterDur.remSkip, 0, 'patched: 0 remSkip inside 60m ring');
  assert.equal(banPatched.near.afterDur.bg, banBase.near.afterDur.bg, 'patched ring fill matches baseline');
  assert.equal(banPatched.near.hideWakes, 0, 'patched: 0 banner wakes while hidden');
  assert.equal(banPatched.exact.afterDur.toasts, 2, 'patched fires at exact +3m17s egg boundary');
  assert.equal(String(banPatched.exact.afterDur.badge), '2');
  assert.equal(String(banPatched.exact.badgeAfterDismiss), '1', 'patched updates badge immediately on dismiss');
  assert(banPatched.leadMega.afterDur.toastText.includes('8 分钟后开始'), 'count down before the window, ring disabled');
  assert(banPatched.liveMega.afterDur.toastText.includes('剩余 8 分钟'), 'patched live mega countdown reaches 剩余 8 分钟 at +2m');
  assert.equal(banPatched.liveMega.afterDur.toastText, banBase.liveMega.afterDur.toastText, 'patched live mega countdown matches baseline');
  assert(banPatched.liveMega.afterDur.wakes < banBase.liveMega.afterDur.wakes, 'patched live mega countdown wakes fewer times than 20s polling');

  // =========================================================================
  // T5: 10-Minute Equal-Input Foreground Idle & Alternating Benchmark
  //     (Real 4.0.74 runScheduler on BOTH baseline 8939c39 and patched off494)
  // =========================================================================
  function run10MinIdle(source, isPatched) {
    const schedSrc = sliceBetween(source, 'const timers=new Map(), observers=', 'function setPaused(') +
      sliceBetween(source, 'const schedule=(hud,f,t,', 'const setTimeout=(f,t,') +
      '\nthis._api = { startScheduler, stopScheduler, hudInterval, setInterval, clearInterval, timers };';
    let mono = 0, wall = 1000000, seq = 0, wakes = 0, scans = 0;
    const armed = new Map();
    const win = {
      setTimeout(fn, dt) { armed.set(++seq, { fn, at: mono + dt }); return seq; },
      clearTimeout(id) { armed.delete(id); }
    };
    const ctx = {
      window: win, document: { hidden: false }, Date: { now: () => wall + mono },
      performance: { now: () => mono }, PERF: { until: 0 },
      dead: () => false, paused: false, pureAFK: false, panelActive: false, console,
      perfTrip: () => {}
    };
    vm.runInNewContext(schedSrc, ctx);
    const api = ctx._api;
    const counts = { tickClock: 0, hudRefresh: 0, refreshLoop: 0, bindPk: 0, refreshReset: 0, farmTick: 0, renderRaid8: 0 };

    // Register exact foreground timers present on #screen-adventure (panel closed, #evt-pick closed)
    api.hudInterval(() => { counts.tickClock++; }, 5000);
    api.hudInterval(() => { counts.hudRefresh++; }, 30000);
    api.hudInterval(() => { counts.refreshReset++; }, 60000);
    api.hudInterval(() => { counts.farmTick++; }, 15000);
    if (!isPatched) {
      api.hudInterval(() => { counts.refreshLoop++; }, 15000);
      api.hudInterval(() => { counts.bindPk++; }, 5000);
      api.hudInterval(() => { counts.renderRaid8++; }, 15000);
      api.setInterval(() => {}, 20000); // banner 20s
    }
    api.setInterval(() => {}, 300000); // autoRead 5m (panelActive only)

    const t0 = performance.now();
    const end = 600000;
    while (armed.size) {
      const [id, job] = [...armed].sort((a, b) => a[1].at - b[1].at)[0];
      if (job.at > end) break;
      armed.delete(id);
      mono = job.at;
      wakes++;
      scans += api.timers.size;
      job.fn();
    }
    const ms = performance.now() - t0;
    const totalCallbacks = Object.values(counts).reduce((a, b) => a + b, 0);
    const offscreenNoops = counts.bindPk + counts.renderRaid8 + counts.refreshLoop;
    return { ms, wakes, scans, timerEntries: api.timers.size, totalCallbacks, offscreenNoops, counts };
  }

  // Warmup + 9 alternating rounds (exact methodology of scheduler492.test.cjs)
  run10MinIdle(baseSrc, false);
  run10MinIdle(patchedSrc, true);
  const benchMs = [[], []];
  let bRes, pRes;
  for (let r = 0; r < 9; r++) {
    for (const j of (r % 2 ? [1, 0] : [0, 1])) {
      const res = run10MinIdle(j ? patchedSrc : baseSrc, !!j);
      benchMs[j].push(res.ms);
      if (j) pRes = res; else bRes = res;
    }
  }
  const med = arr => +[...arr].sort((a, b) => a - b)[Math.floor(arr.length / 2)].toFixed(3);
  const baseMedMs = med(benchMs[0]), patchedMedMs = med(benchMs[1]);

  assert.equal(bRes.totalCallbacks, 390);
  assert.equal(pRes.totalCallbacks, 190);
  assert.equal(bRes.offscreenNoops, 200);
  assert.equal(pRes.offscreenNoops, 0);
  assert.equal(bRes.timerEntries, 9);
  assert.equal(pRes.timerEntries, 5);
  assert(pRes.totalCallbacks <= bRes.totalCallbacks * 0.8, 'must beat 20% reduction target on idle callbacks');

  const summary = {
    baseline: BASE_REV,
    file: 'chrome/game.js',
    c14_visibility: {
      permanentListeners: { base: invBase.permanentTotal, patched: invPatched.permanentTotal, ratioPct: +((invPatched.permanentTotal / invBase.permanentTotal) * 100).toFixed(1) },
      watchScreenListeners: { base: wsBase.listenerSnapshot, patched: wsPatched.listenerSnapshot },
      watchScreen20VisRefreshCalls: { base: wsBase.vis20Total, patched: wsPatched.vis20Total, ratioPct: +((wsPatched.vis20Total / wsBase.vis20Total) * 100).toFixed(1) },
      watchScreenLeakedAfterDead: { base: wsBase.afterDead.vis + wsBase.afterDead.pause + wsBase.afterDead.afk, patched: wsPatched.afterDead.vis + wsPatched.afterDead.pause + wsPatched.afterDead.afk }
    },
    c15_idle10m: {
      totalHudCallbacks: { base: bRes.totalCallbacks, patched: pRes.totalCallbacks, ratioPct: +((pRes.totalCallbacks / bRes.totalCallbacks) * 100).toFixed(1) },
      offscreenNoopCallbacks: { base: bRes.offscreenNoops, patched: pRes.offscreenNoops },
      timerMapEntriesScanned: { base: bRes.scans, patched: pRes.scans, ratioPct: +((pRes.scans / bRes.scans) * 100).toFixed(1) },
      bannerPanelOpen10mFar: { base: banBase.far.afterDur.intervalWakes, patched: banPatched.far.afterDur.wakes },
      bannerPanelOpen10mNear60m: { base: banBase.near.afterDur.intervalWakes, patched: banPatched.near.afterDur.wakes },
      medianVirtualMs9Rounds: { base: baseMedMs, patched: patchedMedMs, ratioPct: +((patchedMedMs / baseMedMs) * 100).toFixed(1) }
    }
  };

  console.log('=== OFF494 OFFLINE VERIFICATION (C14/C15 on 8939c39 chrome/game.js) ===');
  console.log(JSON.stringify(summary, null, 2));
  console.log('PASS off494: T0-T5 all assertions passed (baseline 8939c39 vs current game.js)');
}

main().catch(err => {
  console.error(err);
  process.exitCode = 1;
});
