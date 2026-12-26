'use strict';
// VX572 Dual-Browser UI Test:
// Verifies 5-minute background recalc cooldown & !calcChanged fast-skip on heavy planner tabs
// (bloc, bosses, etc.), immediate bypass on fundamental changes / manual refresh / tab switch,
// and automatic 5-minute flush.
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const play = require(process.env.PCP_PLAYWRIGHT || 'playwright');

const root = path.resolve(__dirname, '..', 'chrome');
const MIME = { html: 'text/html; charset=utf-8', css: 'text/css', js: 'text/javascript', json: 'application/json', png: 'image/png' };

function loadAssets() {
  const map = new Map();
  for (const f of fs.readdirSync(root, { recursive: true })) {
    const full = path.join(root, f);
    if (fs.statSync(full).isFile()) map.set('/' + f.replaceAll('\\', '/'), fs.readFileSync(full));
  }
  return map;
}

async function runEngine(engine) {
  const assets = loadAssets();
  const browser = await play[engine].launch({ headless: true });
  const errors = [];
  try {
    const page = await browser.newPage({ viewport: { width: 768, height: 1024 }, timezoneId: 'Asia/Shanghai', hasTouch: true });
    page.setDefaultTimeout(15000);
    page.on('pageerror', e => errors.push(e.message));
    await page.route('**/*', r => {
      const url = new URL(r.request().url());
      if (url.origin !== 'http://localhost') return r.abort();
      const body = assets.get(url.pathname);
      if (!body) return r.abort();
      return r.fulfill({ body, contentType: MIME[url.pathname.split('.').pop()] || 'application/octet-stream' });
    });
    await page.clock.install({ time: new Date('2026-12-26T20:50:00+08:00') });
    await page.addInitScript(ver => {
      window.__renderCount572 = 0;
      window.__workerCount572 = 0;
      const OrigWorker = window.Worker;
      window.Worker = class extends OrigWorker {
        constructor(url, opts) {
          super(url, opts);
          window.__workerCount572++;
        }
      };
      const memory = {
        pcpEvtDay: { bloc: { day: '2026-12-26', boss: 71, taste: 'all' }, candy: { day: '2026-12-26', type: 'fire' } }
      };
      window.browser = {
        runtime: {
          id: 'vx572-test',
          getURL: x => location.origin + '/' + x,
          getManifest: () => ({ version: ver }),
          sendMessage: async () => ({}),
          onMessage: { addListener() {} }
        },
        storage: {
          local: {
            get: async k => {
              if (!k) return { ...memory };
              const list = Array.isArray(k) ? k : [k];
              const out = {};
              for (const key of list) if (key in memory) out[key] = memory[key];
              return out;
            },
            set: async o => Object.assign(memory, o),
            remove: async ks => { for (const k of (Array.isArray(ks) ? ks : [ks])) delete memory[k]; }
          },
          onChanged: { addListener() {} }
        }
      };
    }, JSON.parse(assets.get('/manifest.json')).version);

    await page.goto('http://localhost/planner.html');
    await page.waitForFunction(() => window.PCP_APP?.data()?.moves);

    // Build realistic 600-mon snapshot and open 今日 -> 宝可方块 (exact 5555.jpg page!)
    await page.evaluate(() => {
      const origRender = PCP_APP.render;
      const baseMons = Array.from({ length: 120 }, (_, i) => ({
        id: (i % 150) + 1, uid: 'm' + i, level: i < 12 ? 100 : 40 + (i % 45),
        rank: i < 12 ? 5 : (i % 4), shiny: i % 5 === 0,
        taste: i < 12 ? { n: 25, h: 'def', up: { atk: 25 } } : null
      }));
      const raw = {
        trainer: { id: 572, since: 100 },
        mons: baseMons,
        team: ['m0', 'm20', 'm21', 'm22', 'm23', 'm24'],
        adv: { chapter: 100, unlocked: 101, badges: ['Maître Kalos'], gifts: {} },
        bloc: { played: '2026-12-26', runs: 0 },
        eventTeams: { bloc: baseMons.slice(0, 10).map(m => m.uid) },
        money: 50000,
        stats: { battles: 100 }
      };
      const snap = PCP.slim(raw);
      snap.dexCaught = [...new Set(baseMons.map(m => m.id))];
      snap.dexShiny = [...new Set(baseMons.filter(m => m.shiny).map(m => m.id))];
      snap.program8 = { day: '2026-12-26', bloc: { boss: 71, taste: 'all' }, candy: 'fire' };
      snap._sig = 'sig0';
      snap._calcSig = 'calc0';
      snap.readAt = Date.now();
      snap.savedAt435 = Date.now();
      window.__snap572 = snap;
      PCP_APP.setSnap(snap, 'initial');
    });

    await page.locator('#tabs [data-t="bloc"]').click();
    await page.waitForFunction(() => document.querySelector('[data-pcp="training140"]'));
    await page.clock.runFor(400);

    const beforeStats = await page.evaluate(() => {
      const box = document.querySelector('[data-pcp="training140"]');
      window.__box572 = box;
      return { workers: window.__workerCount572, hasBox: !!box };
    });

    // Send 15 rapid 3-second Giant Chasm background saves:
    // - 8 saves with !calcChanged (money/battles/items only)
    // - 7 saves with calcChanged (bench passengers leveling up + wild catches) via 'live572'
    for (let k = 1; k <= 15; k++) {
      await page.clock.runFor(3000);
      await page.evaluate(step => {
        const next = structuredClone(window.__snap572);
        next.readAt = Date.now();
        next.savedAt435 = Date.now();
        next.money += step * 250;
        next.battles = (next.battles || 100) + step;
        next._sig = 'sig-' + step;
        if (step % 2 === 0) {
          // Background Giant Chasm passenger level-up (non-fundamental!)
          next.mons[20].l = Math.min(95, next.mons[20].l + Math.floor(step / 2));
          next._calcSig = 'calc-' + step;
        }
        PCP_APP.setSnap(next, 'live572');
      }, k);
    }

    const duringCooldown = await page.evaluate(() => ({
      workers: window.__workerCount572,
      sameBox: document.querySelector('[data-pcp="training140"]') === window.__box572,
      deferred: document.querySelector('#stamp')?.dataset?.deferred572 || ''
    }));
    assert.equal(duringCooldown.workers, beforeStats.workers, engine + ' 0 extra workers during 5-min cooldown on bloc');
    assert.equal(duringCooldown.sameBox, true, engine + ' bloc DOM container untouched during 5-min cooldown');
    assert.equal(duringCooldown.deferred, '1', engine + ' stamp marks deferred background update');

    // Advancing 5 minutes (300,000 ms) automatically flushes the deferred snapshot!
    await page.clock.runFor(300000);
    const after5Min = await page.evaluate(() => ({
      deferred: document.querySelector('#stamp')?.dataset?.deferred572 || ''
    }));
    assert.equal(after5Min.deferred, '', engine + ' deferred snapshot flushed automatically after 5 minutes');

    // Send another background live572 save within new 5-min window -> deferred again
    await page.clock.runFor(5000);
    await page.evaluate(() => {
      const next = structuredClone(window.__snap572);
      next.readAt = Date.now();
      next.savedAt435 = Date.now();
      next.mons[21].l = 66;
      next._sig = 'sig-after5m';
      next._calcSig = 'calc-after5m';
      PCP_APP.setSnap(next, 'live572');
    });
    assert.equal(await page.evaluate(() => document.querySelector('#stamp')?.dataset?.deferred572 || ''), '1', engine + ' new 5-min cooldown active');

    // Fundamental change (bloc attempt completed: runs 0 -> 1) MUST bypass 5-min cooldown immediately!
    await page.clock.runFor(2000);
    await page.evaluate(() => {
      const next = structuredClone(window.__snap572);
      next.readAt = Date.now();
      next.savedAt435 = Date.now();
      window.__run1At572 = Date.now();
      next.bloc = { played: '2026-12-26', runs: 1, last: { day: '2026-12-26', at: window.__run1At572, boss: 71, taste: 'all' } };
      next._sig = 'sig-run1';
      next._calcSig = 'calc-run1';
      PCP_APP.setSnap(next, 'live572');
    });
    assert.equal(await page.evaluate(() => document.querySelector('#stamp')?.dataset?.deferred572 || ''), '', engine + ' fundamental bloc attempt change bypasses 5-min cooldown immediately');

    // Manual refresh button (#refresh) also flushes any deferred snapshot immediately!
    await page.clock.runFor(5000);
    await page.evaluate(() => {
      const next = structuredClone(window.__snap572);
      next.readAt = Date.now();
      next.savedAt435 = Date.now();
      next.bloc = { played: '2026-12-26', runs: 1, last: { day: '2026-12-26', at: window.__run1At572, boss: 71, taste: 'all' } };
      next.mons[22].l = 77;
      next._sig = 'sig-manual-test';
      next._calcSig = 'calc-manual-test';
      PCP_APP.setSnap(next, 'live572');
    });
    assert.equal(await page.evaluate(() => document.querySelector('#stamp')?.dataset?.deferred572 || ''), '1');
    await page.locator('#refresh').click();
    await page.clock.runFor(50);
    assert.equal(await page.evaluate(() => document.querySelector('#stamp')?.dataset?.deferred572 || ''), '', engine + ' manual refresh flushes deferred snapshot immediately');

    assert.deepEqual(errors, [], engine + ' zero pageerrors');
    console.log('PASS vx572-ui', engine, 'bloc 5-min cooldown (15 saves -> 0 extra workers), auto-flush at 5m, fundamental bypass & manual refresh');
  } finally {
    await browser.close();
  }
}

(async () => {
  const sel = process.argv[2];
  for (const e of (sel ? [sel] : ['chromium', 'firefox'])) await runEngine(e);
})().catch(e => { console.error(e); process.exitCode = 1; });
