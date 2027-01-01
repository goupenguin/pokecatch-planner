'use strict';
// Virtual time and battery events. The browser and save are synthetic.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.resolve(__dirname, '..');
function readSource(file){return fs.readFileSync(path.join(ROOT,file),"utf8").replace(/\r/g,"")}
function sliceBetween(src, startNeedle, endNeedle, includeEnd = false) {
  const i = src.indexOf(startNeedle);
  assert(i >= 0, `start not found: ${startNeedle}`);
  const j = src.indexOf(endNeedle, i + startNeedle.length);
  assert(j > i, `end not found: ${endNeedle}`);
  return src.slice(i, includeEnd ? j + endNeedle.length : j);
}

const flush = () => new Promise(ok => setImmediate(ok));

// Virtual event target tracking add/remove listener counts cleanly.
function makeTarget() {
  const map = new Map();
  let added = 0, removed = 0;
  return {
    addEventListener(type, fn, opts) {
      if (!map.has(type)) map.set(type, new Set());
      const set = map.get(type);
      if (!set.has(fn)) { set.add(fn); added++; }
    },
    removeEventListener(type, fn) {
      const set = map.get(type);
      if (set && set.delete(fn)) removed++;
    },
    dispatchEvent(ev) {
      const type = typeof ev === 'string' ? ev : ev.type;
      const obj = typeof ev === 'string' ? { type, isTrusted: true } : ev;
      const list = [...(map.get(type) || [])];
      for (const fn of list) fn(obj);
      return true;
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

// Deterministic virtual clock supporting wall-clock jumps and monotonic time.
function makeClock(startWall = 1766620800000) {
  const timers = new Map();
  let seq = 0, wall = startWall, mono = 1000;
  return {
    now: () => wall,
    sleep(deltaMs) { wall += deltaMs; mono += deltaMs; },
    schedule(fn, delay) {
      const id = ++seq;
      timers.set(id, { fn, due: mono + Math.max(0, Number(delay) || 0), repeat: false, period: 0 });
      return id;
    },
    clear(id) { timers.delete(id); },
    count: () => timers.size,
    async advance(ms, maxSteps = 50000) {
      const end = mono + ms;
      for (let i = 0; i < maxSteps; i++) {
        let bestId = null, best = null;
        for (const [id, t] of timers) {
          if (!best || t.due < best.due) { bestId = id; best = t; }
        }
        if (!best || best.due > end) {
          const step = end - mono;
          mono = end;
          wall += step;
          await flush();
          return;
        }
        if (best.due > mono) {
          const step = best.due - mono;
          mono = best.due;
          wall += step;
        }
        if (best.repeat) best.due = mono + best.period;
        else timers.delete(bestId);
        best.fn();
        await flush();
      }
      throw Error('virtual clock step budget exceeded');
    }
  };
}

// Minimal DOM stub for hud-health.js, wake-lock.js, hud-perf.js.
function makeDom(inst = 'inst-1') {
  const winT = makeTarget();
  const docT = makeTarget();
  const childrenOf = (el) => el._children;
  function makeEl(tag) {
    const attrs = new Map();
    const classes = new Set();
    const styleMap = {};
    const el = {
      tagName: tag.toUpperCase(),
      dataset: {},
      style: styleMap,
      _children: [],
      parentNode: null,
      textContent: '',
      hidden: false,
      offsetParent: {},
      get isConnected() {
        let cur = this;
        while (cur) {
          if (cur === doc.documentElement || cur === doc.body) return true;
          cur = cur.parentNode;
        }
        return false;
      },
      append(...nodes) {
        for (const n of nodes) {
          if (n && typeof n === 'object') { n.parentNode = this; this._children.push(n); }
        }
      },
      appendChild(n) { this.append(n); return n; },
      remove() {
        if (!this.parentNode) return;
        const arr = this.parentNode._children;
        const i = arr.indexOf(this);
        if (i >= 0) arr.splice(i, 1);
        this.parentNode = null;
      },
      setAttribute(k, v) {
        attrs.set(k, String(v));
        if (k.startsWith('data-')) {
          const camel = k.slice(5).replace(/-([a-z])/g, (_, c) => c.toUpperCase());
          this.dataset[camel] = String(v);
        }
      },
      getAttribute(k) { return attrs.has(k) ? attrs.get(k) : null; },
      toggleAttribute(k, force) {
        const has = attrs.has(k);
        const on = force === undefined ? !has : !!force;
        if (on) this.setAttribute(k, '');
        else { attrs.delete(k); if (k.startsWith('data-')) delete this.dataset[k.slice(5)]; }
        return on;
      },
      classList: {
        add: c => classes.add(c),
        remove: c => classes.delete(c),
        contains: c => classes.has(c)
      },
      querySelector(sel) {
        const m = sel.match(/^\[data-pcp=([^\]]+)\]$/);
        if (!m) return null;
        const want = m[1];
        const stack = [...childrenOf(this)];
        while (stack.length) {
          const cur = stack.shift();
          if (cur.dataset?.pcp === want || cur.getAttribute?.('data-pcp') === want) return cur;
          if (cur._children?.length) stack.push(...cur._children);
        }
        return null;
      },
      showModal() {},
      close() { this.onclose?.(); }
    };
    return el;
  }
  const root = makeEl('html');
  root.dataset.pcpInst = inst;
  const body = makeEl('body');
  root.append(body);
  const minbar = makeEl('div');
  minbar.setAttribute('data-pcp', 'minbar');
  root.append(minbar);

  const doc = {
    hidden: false,
    documentElement: root,
    body,
    createElement: makeEl,
    getElementById: () => null,
    querySelector: sel => root.querySelector(sel),
    addEventListener: docT.addEventListener, removeEventListener: docT.removeEventListener,
    removeEventListener: docT.removeEventListener,
    dispatchEvent: docT.dispatchEvent,
    _target: docT
  };
  const win = {
    document: doc,
    addEventListener: winT.addEventListener, removeEventListener: winT.removeEventListener,
    removeEventListener: winT.removeEventListener,
    dispatchEvent: winT.dispatchEvent,
    _target: winT
  };
  return { win, doc, root, body, minbar };
}


const SRC={game:readSource('chrome/game.js'),grad:readSource('chrome/grad-view403.js'),health:readSource('chrome/hud-health.js'),idle:readSource('chrome/idle416.js')};
async function testLowBatteryAndCharging() {
  // Load real idle416.js + readBattery220 + idleQueue416 block from chrome/game.js
  const readBatSrc = sliceBetween(SRC.game, 'let battery123;', 'let saveHour=');
  const idleWireStart = SRC.game.indexOf('  if(globalThis.PCPIdle416&&globalThis.PCGraduateView?.precompute416){');
  const idleWireEnd = SRC.game.lastIndexOf('\n})();');
  assert(idleWireStart > 0 && idleWireEnd > idleWireStart);
  const idleWireSrc = SRC.game.slice(idleWireStart, idleWireEnd);

  // --- C1: Async navigator.getBattery() race on 12% discharging phone ---
  {
    const clk = makeClock();
    const winT = makeTarget(), docT = makeTarget(), batT = makeTarget();
    let resolveBattery;
    const batObj = {
      level: 0.12,
      charging: false,
      addEventListener: batT.addEventListener,
      removeEventListener: batT.removeEventListener,
      dispatchEvent: batT.dispatchEvent
    };
    let healthPings = 0, jobStarted = 0, jobAborted = 0, jobFinished = 0, finishJob = null;
    const root = { dataset: {} };
    const idleCtx = {
      Date: { now: clk.now },
      setTimeout: clk.schedule,
      clearTimeout: clk.clear,
      AbortController,
      Promise,
      Map,
      Set,
      Math,
      Error
    };
    idleCtx.globalThis = idleCtx;
    vm.runInNewContext(SRC.idle, idleCtx);

    const ctx = {
      Date: { now: clk.now },
      PCPIdle416: idleCtx.PCPIdle416,
      PCGraduateView: {
        signature: () => 'sig-bloc',
        precompute416(job, { signal }) {
          jobStarted++;
          return new Promise((resolve, reject) => {
            let done = false;
            const onAbort = () => { if (!done) { done = true; jobAborted++; reject(new Error('interrupted')); } };
            signal.addEventListener('abort', onAbort, { once: true });
            finishJob = () => { if (!done) { done = true; signal.removeEventListener('abort', onAbort); jobFinished++; resolve(true); } };
          });
        }
      },
      PCInvestView: { request: (k) => (k === 'bloc' ? { kind: 'bloc', snap: {} } : null) },
      PCP: { ugOwner: () => 'trainer-1', ugDate: () => '2026-12-25' },
      B: { storage: { local: {} }, runtime: { getURL: x => x, getManifest: () => ({ version: '4.0.61' }) } },
      navigator: { getBattery: () => new Promise(r => { resolveBattery = r; }) },
      window: {
        addEventListener: winT.addEventListener, removeEventListener: winT.removeEventListener,
        __pcpHealth220: (_time,force) => { assert.equal(force,true);healthPings++; },
        __pcpOnCh: f => ctx.ONCH.push(f)
      },
      document: {
        documentElement: root,
        hidden: false,
        addEventListener: docT.addEventListener, removeEventListener: docT.removeEventListener,
        querySelector: () => null
      },
      onWin: (ev, fn) => winT.addEventListener(ev, fn),
      dead: () => false,
      paused: false,
      saving110: () => false,
      tabOwner: { blocked: false },
      panelActive: false,
      towerBusy: false,
      roamBusy222: false,
      wildFastTimer: 0,
      AUTO: {},
      conflict103: () => false,
      saveSnapshot: { mons: [{ u: 1 }], rst: {}, seed: { id: 1, since: 1 } },
      dayL: () => '2026-12-25',
      program8: () => ({ day: '2026-12-25' }),
      DAY: {},
      PLAN: {},
      createPCPWorker: () => { throw Error('unexpected'); },
      ONCH: [], idleQueue416: null,
      smooth74: { limited: () => true, noPrecompute: () => false }
    };
    ctx.globalThis = ctx;
    vm.runInNewContext(readBatSrc + '\n' + idleWireSrc, ctx);

    // Battery access is lazy. The first eligible idle tick must request it,
    // but may not launch a job before the answer arrives.
    const after=ctx.PCPIdle416.AFTER;
    assert.equal(after,10*60*1000);
    await clk.advance(after-1);
    assert.equal(resolveBattery,undefined);
    assert.equal(jobStarted,0);
    await clk.advance(1);
    assert.equal(typeof resolveBattery,'function');
    assert.equal(jobStarted, 0, 'wait for pending battery before precomputation');
    // getBattery() resolves 10ms later with 12% discharging!
    await clk.advance(10);assert.equal(jobStarted,0);
    resolveBattery(batObj);
    await flush();

    assert.equal(healthPings,1);
    assert.equal(jobAborted,0);
    assert.equal(batT.listenerCount(),2);
    assert.equal(ctx.idleQueue416.state().running,'');
    assert.equal(jobFinished,0);
    // Positive control: once battery123 is resolved, next tick sees 12% -> blocks & binds listeners.
    await clk.advance(60000);
    assert.equal(batT.listenerCount('levelchange'), 1);
    assert.equal(batT.listenerCount('chargingchange'), 1);
    assert.equal(jobStarted, 0, 'blocked at 12% discharging after resolution');

    // Plug in charger -> unblocks on RECHECK and starts bloc; unplug at 25% -> immediately aborts!
    batObj.charging = true;
    batObj.dispatchEvent('chargingchange');
    for (let i = 0; i < 65 && jobStarted < 1; i++) await clk.advance(1000);
    assert.equal(jobStarted, 1, 'charging=true at 12% allowed precompute');
    assert.equal(ctx.idleQueue416.state().running, 'bloc', 'bloc is actively running when charging');
    batObj.charging = false;
    batObj.level = 0.25; // boundary: <= 0.25 must abort
    batObj.dispatchEvent('chargingchange');
    await flush();
    assert.equal(jobAborted, 1, 'boundary 25% discharging immediately aborted running job');
    assert.equal(ctx.idleQueue416.state().running, '', 'running cleared immediately on abort');

    // Hiding a tab cancels idle work and timers. Show starts a fresh idle interval.
    ctx.document.hidden=true;docT.dispatchEvent('visibilitychange');
    assert.equal(clk.count(),0);
    batObj.charging=true;batObj.dispatchEvent('chargingchange');
    await clk.advance(3600000);assert.equal(jobStarted,1);
    ctx.document.hidden=false;docT.dispatchEvent('visibilitychange');
    await clk.advance(after-1);assert.equal(jobStarted,1);
    await clk.advance(1);assert.equal(jobStarted,2);
    winT.dispatchEvent('pagehide');assert.equal(jobAborted,2);
    assert.equal(clk.count(),0);
    winT.dispatchEvent('pageshow');await clk.advance(after-1);
    assert.equal(jobStarted,2);await clk.advance(1);assert.equal(jobStarted,3);
    ctx.wildFastTimer=1;ctx.idleQueue416.changed();
    assert.equal(jobAborted,3);
    ctx.wildFastTimer=0;
    await clk.advance(60000);
    assert.equal(jobStarted,4);
    finishJob();await flush();
    assert.equal(jobFinished,1);
    assert.equal(ctx.idleQueue416.state().running,'');
    // --- C2: BatteryManager listener leak on dead() / reinjection ---
    assert.equal(ctx.ONCH.length,1); ctx.dead = () => true;
    batObj.dispatchEvent('levelchange');

    assert.equal(batT.listenerCount(),0);
    assert.equal(ctx.ONCH.length,0);
    assert.equal(docT.listenerCount()+winT.listenerCount(),0);
  }
  // --- C3: grad-view403.js lanes440() + async getBattery() dual-lane race on low battery ---
  {
    const lanesSrc = sliceBetween(SRC.grad, 'function lanes440(', 'async function replay416(');
    const lctx = {};
    vm.runInNewContext(lanesSrc + '; this.lanes440 = lanes440;', lctx);
    // Exact boundary check on lanes440
    assert.equal(lctx.lanes440(32, 800, true, { level: 0.25, charging: false }, 8), 1, '25% discharging -> 1 lane');
    assert.equal(lctx.lanes440(32, 800, true, { level: 0.26, charging: false }, 8), 2, '26% discharging -> 2 lanes');
    assert.equal(lctx.lanes440(32, 800, true, { level: 0.10, charging: true }, 8), 2, '10% charging -> 2 lanes');
    assert.equal(lctx.lanes440(32, 800, false, { level: 1.0, charging: true }, 8), 1, 'background idle -> always 1 lane');

    assert.equal(lctx.lanes440(32,800,true,undefined,8),1);
    assert.equal(lctx.lanes440(32,800,true,null,8),2);
    for(const mode of ['low','charging','stalled','denied']){
    const batchSrc = sliceBetween(SRC.grad, 'function lanes440(', 'function fromPlan416(');
    let resolveBat, maxConcurrentWorkers = 0, activeWorkers = 0;
    const pendingJobs = [];
    const targets = Array.from({ length: 20 }, (_, i) => ({ team: [{ u: i + 1 }] }));
    const gctx = {
      Date, Math, Error, Promise, Set, Array, Object,
      PCP: { ugDate: () => '2026-12-25', ugOwner: () => 'trainer-1' },
      nightSlot689: () => 'pcpNight689',
      readTrials689: () => null,
      navigator: {
        hardwareConcurrency: 8,
        getBattery: () => new Promise((r,j) => { resolveBat = mode==="denied"?j:r; })
      },
      PCF: {
        replay404: () => ({ name: 'cp', count: 0, load() {}, record() {} }),
        experiment414: (s, t) => ({ t }),
        settle314: () => ({ avg: 10, floors: [10], payout: { mean: 1, low: 1 } })
      },
      PCGraduate: {
        compare405: () => ({ targets, before: new Set([targets[0]]), current: () => targets[0], finish: () => ({}) }),
        candyPay: () => 1
      }
    };
    gctx.globalThis = gctx;
    vm.runInNewContext(`const G = globalThis;\n${batchSrc}\nG._run = replay416;`, gctx);

    const ac = new AbortController();
    const runPromise = gctx._run(
      { kind: 'candy', day: '2026-12-25', arg: 'fire', snap: { mons: [] } },
      {},
      32,
      {
        store: { get: async () => ({}) }, // resolves immediately before getBattery()
        signal: ac.signal,
        progress: () => {},
        valid: () => true,
        makeWorker() {
          activeWorkers++;
          maxConcurrentWorkers = Math.max(maxConcurrentWorkers, activeWorkers);
          return {
            onmessage: null,
            onerror: null,
            postMessage(msg) {
              pendingJobs.push(() => this.onmessage({ data: { floors: [10], receipts: [1] } }));
            },
            terminate() { activeWorkers--; }
          };
        }
      }
    );
    await flush();
    await flush();

    assert.equal(maxConcurrentWorkers,1);
    assert.equal(pendingJobs.length,1);
    if(mode!=='stalled')resolveBat({level:.15,charging:mode==='charging'});
    await flush();
    assert.equal(maxConcurrentWorkers,['charging','denied'].includes(mode)?2:1);
    while(pendingJobs.length){pendingJobs.shift()();await flush()}
    await runPromise;
    assert.equal(activeWorkers,0);
    assert(targets.every(t=>t.score===10));
    }
  }
  // --- C4 & C5: hud-health.js fuel-gauge jitter + sleep charging/unplug attribution ---
  {
    const clk = makeClock();
    const dom = makeDom('inst-health-1');
    const batT = makeTarget();
    const bat = {
      level: 0.80,
      charging: false,
      addEventListener: batT.addEventListener,
      removeEventListener: batT.removeEventListener,
      dispatchEvent: batT.dispatchEvent
    };
    let battles = 100;
    const hctx = {
      Date: { now: clk.now },
      Math, Number, String, Array, JSON, Infinity,
      Event: class Event { constructor(t) { this.type = t; } },
      localStorage: { getItem: () => null, setItem: () => {} },
      document: dom.doc,
      window: dom.win
    };
    dom.win.__pcpHealthInput220 = () => ({
      battery: bat, owner: 'u1', count: battles, node: 1, chapter: 1,
      blocked: null, active: true, battle: true, start: 0, end: 0, plan: 0,
      reset: false, lock: false, team: 6, deadlines: () => []
    });
    vm.runInNewContext(SRC.health, hctx);
    const btn = dom.minbar.querySelector('[data-pcp=health220]');
    assert(btn, 'health220 button mounted');
    // Open modal so details exposes full energy lines
    btn.onclick({ stopPropagation() {} });
    const getDetails = () => dom.body._children[0]._children[1].textContent;

    // Positive control: steady discharge 80% -> 77% over 12 minutes => 15.0%/时, 估余 5.1 小时
    for (let m = 1; m <= 12; m++) {
      clk.sleep(60000);
      if (m === 4) bat.level = 0.79;
      if (m === 8) bat.level = 0.78;
      if (m === 12) bat.level = 0.77;
      dom.win.__pcpHealth220(clk.now(), true);
    }
    assert(getDetails().includes('本次观测掉电 3 个百分点'), 'steady 3% drain');
    assert(getDetails().includes('15.0%/时'), 'accurate 15.0%/h discharge rate');

    // C4: 5x 1% fuel-gauge jitter (77% <-> 78%) while discharging
    for (let k = 0; k < 5; k++) {
      clk.sleep(10000);
      bat.level = 0.78;
      dom.win.__pcpHealth220(clk.now(), true);
      clk.sleep(10000);
      bat.level = 0.77;
      dom.win.__pcpHealth220(clk.now(), true);
    }

    assert(getDetails().includes('本次观测掉电 3 个百分点'));
    assert(getDetails().includes('%/时'));

    // C5: plug in -> sleep 60 min -> unplugged 30 min ago -> wake
    bat.charging = true; bat.level = 0.50;
    dom.win.__pcpHealth220(clk.now(), true);
    assert(btn.textContent.includes('50% ⚡充电'));
    dom.doc.hidden = true;
    dom.doc.dispatchEvent('visibilitychange');
    // 60 minutes hidden: charged to 100%, unplugged 30 min ago, now 85% discharging
    clk.sleep(60 * 60000);
    bat.charging = false; bat.level = 0.85;
    dom.doc.hidden = false;
    dom.doc.dispatchEvent('visibilitychange');

    assert(!btn.textContent.includes('充电已断开'));
    assert(getDetails().includes('本次观测掉电 3 个百分点'));
    bat.charging=true;bat.dispatchEvent('chargingchange');
    bat.charging=false;bat.dispatchEvent('chargingchange');
    assert(btn.textContent.includes('充电已断开'));
    clk.sleep(121000);dom.win.__pcpHealth220(clk.now(),true);
    assert(!btn.textContent.includes('充电已断开'));
    // Firefox can have no battery API. Pace and stall warnings still accumulate.
    const prior=dom.win.__pcpHealthInput220;
    dom.win.__pcpHealthInput220=()=>({...prior(),battery:null});
    dom.win.__pcpHealth220(clk.now(),true);
    for(let j=0;j<5;j++){clk.sleep(15000);battles+=3;dom.win.__pcpHealth220(clk.now(),true)}
    assert(getDetails().includes('12.0场/分'),getDetails());
    for(let j=0;j<9;j++){clk.sleep(15000);dom.win.__pcpHealth220(clk.now(),true)}
    assert(getDetails().includes('疑似卡住'),getDetails());
    clk.sleep(300000);dom.win.__pcpHealth220(clk.now(),true);
    assert(!getDetails().includes('疑似卡住')&&!getDetails().includes('场/分'));
    dom.root.dataset.pcpInst='replacement';
    dom.win.dispatchEvent('pcp-probe441');
    assert.equal(batT.listenerCount(),0);
    assert.equal(dom.win._target.listenerCount()+dom.doc._target.listenerCount(),0);
  }
}
const watchdog=setTimeout(()=>{throw Error('hung')},5000);
testLowBatteryAndCharging().then(()=>{clearTimeout(watchdog);console.log('PASS power492 C1-C5')});
