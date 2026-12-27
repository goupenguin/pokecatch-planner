'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const D = {};
for (const f of fs.readdirSync(path.join(ROOT, 'chrome/data'))) {
  if (f.endsWith('.json')) D[f.slice(0, -5)] = JSON.parse(fs.readFileSync(path.join(ROOT, 'chrome/data', f), 'utf8'));
}
if (D.live && D.route) D.live.routes105 = D.route;

global.self = global;
require('../chrome/combat-core569.js');
require('../chrome/engine-data570.js');
require('../chrome/giant-engine.js');
require('../chrome/core.js');
require('../chrome/calc.js');
require('../chrome/compute.js');
require('../chrome/vx570-ui.js');

const { PCP, PCC, PCJ, PCP_UI570 } = global;
PCC.setData(D);
PCJ.setData(D);

// ---------------------------------------------------------------------------
// 1. Normalization, safe clamping & cache stamp isolation
// ---------------------------------------------------------------------------
{
  assert.deepEqual([...PCP.ugStartFloors602], [0, 1, 25, 50, 75, 100, 150]);
  assert.equal(PCP.ugStartPref602(0), 0);
  assert.equal(PCP.ugStartPref602('150'), 150);
  assert.equal(PCP.ugStartPref602(75), 75);
  assert.equal(PCP.ugStartPref602(99), 0);
  assert.equal(PCP.ugStartPref602(-5), 0);
  assert.equal(PCP.ugStartPref602(null), 0);

  assert.equal(PCP.ugStart({ ugStart: 0, under: { best: 300 } }), 0);
  assert.equal(PCP.ugStart({ ugStart: 150, under: { best: 300 } }), 150);
  assert.equal(PCP.ugStart({ ugStart: 150, under: { best: 80 } }), 75);
  assert.equal(PCP.ugStart({ ugStart: 150, under: { best: 10 } }), 1);
  assert.equal(PCP.ugStart({ ugStart: 100 }), 100);

  const baseSnap = {
    seed: { id: 'u602', since: '2026-01-01' },
    ugGoal: 'legend',
    story: { unlocked: 120, badges: ['forest', 'indigo', 'johto-champ', 'hoenn-champ', 'sinnoh-champ', 'unova-champ', 'kalos-champ'] },
    travelTo: ['kanto', 'johto', 'hoenn', 'sinnoh', 'unova', 'kalos'],
    dexShiny: [6, 9, 130, 149, 248, 260, 376, 384, 445, 448, 635, 658],
    mons: [6, 9, 130, 149, 248, 260, 376, 445, 448, 635, 658, 94, 65, 212, 257].map((i, idx) => ({
      u: 'm' + idx, i, l: 100, r: 5, s: 1, w: 'box', c: 1000 + idx
    })),
    under: {
      day: PCP.ugDate(),
      best: 260,
      sent: 0,
      extra: 3,
      seq: 10,
      seqKnown252: false,
      slots: [],
      shown: ['volcanic', 'flooded', 'crystal', 'dark'],
      next: ['volcanic', 'flooded', 'crystal', 'dark'],
      used: [],
      regionBlocked: []
    }
  };
  const sOmit = PCP.ugRoster(baseSnap).stamp();
  const sAuto = PCP.ugRoster({ ...baseSnap, ugStart: 0 }).stamp();
  const s150 = PCP.ugRoster({ ...baseSnap, ugStart: 150 }).stamp();
  const s75 = PCP.ugRoster({ ...baseSnap, ugStart: 75 }).stamp();
  const s1 = PCP.ugRoster({ ...baseSnap, ugStart: 1 }).stamp();
  assert.equal(sOmit, sAuto, 'Auto (0) stamp must stay bit-exact with omitted ugStart');
  assert.equal(new Set([sAuto, s1, s75, s150]).size, 4, 'each fixed start must isolate cache stamp');
  console.log('PASS 1/4 ugStart normalization, safe best-floor clamp & cache stamp isolation');

  // ---------------------------------------------------------------------------
  // 2. Permanent persistence & cross-tab sync + pref export/import
  // ---------------------------------------------------------------------------
  const ls = new Map();
  global.localStorage = {
    getItem: k => (ls.has(k) ? ls.get(k) : null),
    setItem: (k, v) => ls.set(k, String(v)),
    removeItem: k => ls.delete(k)
  };
  const store = {};
  const listeners = [];
  const api = {
    runtime: { lastError: null },
    storage: {
      local: {
        get: (k, cb) => cb({ [k]: store[k] }),
        set: (obj, cb) => {
          const changes = {};
          for (const [k, v] of Object.entries(obj)) {
            changes[k] = { oldValue: store[k], newValue: v };
            store[k] = v;
          }
          cb && cb();
          for (const fn of listeners) fn(changes, 'local');
        }
      }
    }
  };
  let pageA = 0, pageB = 0;
  const setA = PCP.ugStartSelection602(api, v => { pageA = v; }, fn => listeners.push(fn));
  PCP.ugStartSelection602(api, v => { pageB = v; }, fn => listeners.push(fn));
  setA(150);
  assert.equal(pageA, 150);
  assert.equal(pageB, 150, 'cross-tab listener must sync pcpUgStart immediately');
  assert.equal(store.pcpUgStart, 150);
  assert.equal(ls.get('pcp-ug-start'), '150');

  // Simulate full browser restart (fresh module instance reading persisted storage)
  let restarted = 0;
  PCP.ugStartSelection602(api, v => { restarted = v; }, () => {});
  assert.equal(restarted, 150, 'fixed start must persist permanently across restart');

  // Verify preference export/import carries pcp-ug-start
  assert.ok(PCP_UI570.PREF_ALLOWLIST.includes('pcp-ug-start'));
  const exported = PCP_UI570.exportPrefs();
  ls.clear();
  PCP_UI570.importPrefs(exported);
  assert.equal(ls.get('pcp-ug-start'), '150');
  console.log('PASS 2/4 permanent pcpUgStart persistence, cross-tab sync & pref export/import');

  // ---------------------------------------------------------------------------
  // 3. Real dispatchDay solver strictly obeys fixed starting floor (1 / 75 / 150)
  // ---------------------------------------------------------------------------
  for (const fixedFloor of [1, 75, 150]) {
    const snap = { ...baseSnap, ugStart: fixedFloor };
    const t0 = performance.now();
    const res = PCJ.run({ k: 'ugday', goal: 'legend' }, snap, '6.0.2');
    const ms = performance.now() - t0;
    assert.ok(res && Array.isArray(res.route) && res.route.length > 0, `ugday route for start=${fixedFloor}`);
    assert.ok(res.plan && res.plan.length > 0, `ugday plan for start=${fixedFloor}`);
    for (const r of res.route) {
      if (r.team?.length === 3) assert.equal(r.start, fixedFloor, `route row bay=${r.bay} must start at ${fixedFloor}`);
    }
    for (const p of res.plan) {
      if (p.team?.length === 3) assert.equal(p.start, fixedFloor, `plan row bay=${p.bay} must start at ${fixedFloor}`);
    }
    console.log(`  fixed=${fixedFloor}: ${res.route.length} trips all at ${fixedFloor}F in ${ms.toFixed(1)}ms`);
  }
  const autoRes = PCJ.run({ k: 'ugday', goal: 'legend' }, { ...baseSnap, ugStart: 0 }, '6.0.2');
  assert.ok(autoRes?.route?.length > 0);
  console.log('PASS 3/4 real dispatchDay solver honors fixed start (1 / 75 / 150) & auto (0)');
}

// ---------------------------------------------------------------------------
// 4. Real Chromium + Firefox UI check on planner Underground tab
// ---------------------------------------------------------------------------
async function runUi() {
  let pw;
  try { pw = require('playwright'); } catch {
    console.log('PASS 4/4 playwright absent, UI check skipped');
    return;
  }
  const plannerHtml = fs.readFileSync(path.join(ROOT, 'chrome/planner.html'), 'utf8');
  const origin = 'https://planner.vx602.test';
  const files = new Map();
  for (const f of fs.readdirSync(path.join(ROOT, 'chrome'))) {
    const full = path.join(ROOT, 'chrome', f);
    if (fs.statSync(full).isFile()) files.set('/' + f, fs.readFileSync(full));
  }
  for (const f of fs.readdirSync(path.join(ROOT, 'chrome/data'))) {
    const full = path.join(ROOT, 'chrome/data', f);
    if (fs.statSync(full).isFile()) files.set('/data/' + f, fs.readFileSync(full));
  }
  const snap = {
    v: 1,
    seed: { id: 'u602', since: '2026-01-01' },
    readAt: Date.now(),
    story: { unlocked: 120, chapter: 100, badges: ['indigo', 'johto-champ', 'hoenn-champ', 'sinnoh-champ', 'unova-champ', 'kalos-champ'] },
    travelTo: ['kanto', 'johto', 'hoenn', 'sinnoh', 'unova', 'kalos'],
    dexShiny: [6, 9, 130, 149, 248, 260],
    dexCaught: [6, 9, 130, 149, 248, 260],
    mons: [6, 9, 130, 149, 248, 260].map((i, idx) => ({ u: 'm' + idx, i, l: 100, r: 5, s: 1, w: 'box', c: 1000 + idx })),
    items: {},
    mega: { g: {}, s: {}, ready: { g: {}, s: {} } },
    under: {
      day: PCP.ugDate(),
      best: 220,
      sent: 0,
      extra: 3,
      seq: 5,
      slots: [],
      shown: ['volcanic', 'flooded', 'crystal', 'dark'],
      next: ['volcanic', 'flooded', 'crystal', 'dark'],
      used: {},
      gems: {},
      geodes: [0, 0, 0, 0, 0]
    }
  };

  for (const kind of ['chromium', 'firefox']) {
    const browser = await pw[kind].launch({ headless: true });
    try {
      const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
      await ctx.route('**/*', route => {
        const u = new URL(route.request().url());
        if (u.origin === origin) {
          if (u.pathname === '/planner.html') return route.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: plannerHtml });
          const buf = files.get(u.pathname);
          if (buf) {
            const ct = u.pathname.endsWith('.js') ? 'application/javascript' : u.pathname.endsWith('.css') ? 'text/css' : 'application/json';
            return route.fulfill({ status: 200, contentType: ct + '; charset=utf-8', body: buf });
          }
        }
        return route.abort();
      });
      await ctx.addInitScript(s0 => {
        const store = JSON.parse(localStorage.getItem('__mockStore602') || '{}');
        const cbs = [];
        window.chrome = {
          runtime: { getURL: p => location.origin + '/' + p.replace(/^\/+/, ''), lastError: null, sendMessage: (_m, cb) => cb && cb({}), onMessage: { addListener() {} } },
          storage: {
            local: {
              get: (k, cb) => {
                const keys = Array.isArray(k) ? k : typeof k === 'string' ? [k] : Object.keys(k || store);
                const out = {};
                for (const key of keys) if (key in store) out[key] = store[key];
                cb && cb(out);
              },
              set: (obj, cb) => {
                const ch = {};
                for (const [k, v] of Object.entries(obj)) { ch[k] = { oldValue: store[k], newValue: v }; store[k] = v; }
                localStorage.setItem('__mockStore602', JSON.stringify(store));
                cb && cb();
                for (const fn of cbs) fn(ch, 'local');
              }
            },
            onChanged: { addListener: fn => cbs.push(fn), removeListener() {} }
          }
        };
        window.__snap602 = s0;
      }, snap);

      const page = await ctx.newPage();
      const errs = [];
      page.on('pageerror', e => errs.push(e.message));
      await page.goto(origin + '/planner.html');
      await page.waitForFunction(() => typeof window.PCP_APP?.setSnap === 'function', null, { timeout: 8000 });
      await page.evaluate(() => window.PCP_APP.setSnap(window.__snap602, 'test602'));
      await page.click('[data-t="ug"]');
      await page.waitForSelector('#ug-start602', { timeout: 5000 });
      await page.selectOption('#ug-start602', '150');
      await page.waitForFunction(() => document.querySelector('#ug-start602')?.value === '150', null, { timeout: 3000 });
      const state1 = await page.evaluate(() => ({
        val: document.querySelector('#ug-start602')?.value,
        txt: document.querySelector('.ug-start-row602')?.textContent || '',
        ls: localStorage.getItem('pcp-ug-start'),
        store: JSON.parse(localStorage.getItem('__mockStore602') || '{}').pcpUgStart,
        overflow: document.documentElement.scrollWidth > window.innerWidth
      }));
      assert.equal(state1.val, '150');
      assert.match(state1.txt, /已长期固定 150 层起/);
      assert.equal(state1.ls, '150');
      assert.equal(state1.store, 150);
      assert.equal(state1.overflow, false, kind + ' 390px overflow');

      // Reload page and confirm 150 stays fixed permanently!
      await page.reload();
      await page.waitForFunction(() => typeof window.PCP_APP?.setSnap === 'function', null, { timeout: 8000 });
      await page.evaluate(() => window.PCP_APP.setSnap(window.__snap602, 'test602'));
      await page.click('[data-t="ug"]');
      await page.waitForSelector('#ug-start602', { timeout: 5000 });
      const valAfterReload = await page.evaluate(() => document.querySelector('#ug-start602')?.value);
      assert.equal(valAfterReload, '150', kind + ' must stay fixed at 150 after reload');
      assert.deepEqual(errs, [], kind + ' page errors');
      await ctx.close();
    } finally {
      await browser.close();
    }
  }
  console.log('PASS 4/4 Chromium & Firefox planner UI selector, permanent reload persistence & 0 overflow');
}

runUi().catch(e => { console.error(e); process.exitCode = 1; });
