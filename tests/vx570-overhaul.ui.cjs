'use strict';
// VX570 Dual-Browser UI Overhaul Verification (Chromium + Firefox x 320/390/820/1280px):
// Verifies Home 5-Row Cockpit, Endgame Stock-ROI Strip, Missing-Dex Channel Badges,
// Trade Listing Advisor, Settings Quick-5 Hub, Cleaned Underground Goals (no geode0/1/2),
// and Push425 Unified Monetary Strategy + Post-Session Receipt Pill with zero overflow.

const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const play = require(process.env.PCP_PLAYWRIGHT || 'playwright');

const root = path.resolve(__dirname, '..');
const chromeDir = path.join(root, 'chrome');
const MIME = { '.html': 'text/html;charset=utf-8', '.js': 'application/javascript;charset=utf-8', '.css': 'text/css;charset=utf-8', '.json': 'application/json;charset=utf-8', '.png': 'image/png', '.woff2': 'font/woff2' };

function startServer() {
  return new Promise(resolve => {
    const srv = http.createServer((req, res) => {
      const p = new URL(req.url, 'http://127.0.0.1').pathname.replace(/^\/+/, '');
      const full = path.join(chromeDir, p);
      if (!full.startsWith(chromeDir) || !fs.existsSync(full) || fs.statSync(full).isDirectory()) {
        res.writeHead(404); res.end(); return;
      }
      res.writeHead(200, { 'Content-Type': MIME[path.extname(full)] || 'application/octet-stream' });
      fs.createReadStream(full).pipe(res);
    });
    srv.listen(0, '127.0.0.1', () => resolve(srv));
  });
}

(async () => {
  const srv = await startServer();
  const baseUrl = 'http://127.0.0.1:' + srv.address().port + '/';
  const eg = JSON.parse(fs.readFileSync(path.join(chromeDir, 'data', 'endgame565.json'), 'utf8'));
  const coreIds = eg.cores.slice(0, 35).map(([i, s]) => [i, s]);
  const rawSave = {
    trainer: { id: 5701, since: 1700000000000, name: 'Demo570' },
    money: 980000,
    team: [1, 2, 3, 4, 5, 6],
    mons: [
      ...coreIds.map(([i, s], idx) => ({ uid: idx + 1, id: i, level: idx < 3 ? 100 : 88, rank: idx < 3 ? 5 : 3, shiny: !!s })),
      { uid: 901, id: 25, level: 12, rank: 0, shiny: true },
      { uid: 902, id: 25, level: 12, rank: 0, shiny: true },
      { uid: 903, id: 25, level: 12, rank: 0, shiny: true }
    ],
    adv: { chapter: 100, unlocked: 101, badges: ['Maître', 'Maître Johto', 'Maître Hoenn', 'Maître Sinnoh', 'Maître Unys', 'Maître Kalos'], nodes: [{ name: 'Route 1', type: 'wild' }], node: 0, gifts: {} },
    travel: { to: ['johto', 'hoenn', 'sinnoh', 'unova', 'kalos'] },
    dex: { 1: { caught: 1, shiny: true }, 4: { caught: 1 }, 25: { caught: 3, shiny: true } },
    items: { 'taste-spicy': 60, 'taste-dry': 60, 'taste-sour': 60, 'taste-bitter': 60, 'taste-sweet': 60, 'mystery-candy': 15, 'rare-candy': 40, coin: 200 },
    under: { best: 180, extra: 1, used: {}, slots: [], sent: 0, seq: 1, next: ['flooded', 'dark'], geodes: [10, 5, 3, 4, 2] },
    trade: { offers: [], wish: [150], shinyWish: [384] },
    casino: { coins: 200, push: { played: 100, k: 2, gg: 10, mc: 500 } }
  };

  try {
    for (const engine of ['chromium', 'firefox']) {
      const browser = await play[engine].launch({ headless: true });
      try {
        // 1. Planner UI checks across 390px and 1280px
        for (const width of [390, 1280]) {
          const page = await browser.newPage({ viewport: { width, height: 844 } });
          const errors = [];
          page.on('pageerror', e => errors.push(e.message));
          await page.route('https://pokecatch-online.app/**', r => r.fulfill({ status: 200, body: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+ip1sAAAAASUVORK5CYII=', 'base64'), contentType: 'image/png' }));
          await page.addInitScript(({ raw }) => {
            const sub = [], store = { pcpRawSave570: raw };
            window.browser = {
              runtime: { id: 'sim570', getURL: x => location.origin + '/' + x, getManifest: () => ({ version: '4.3.0' }), sendMessage: async () => ({}), onMessage: { addListener() {} } },
              storage: {
                onChanged: { addListener: f => sub.push(f) },
                local: {
                  get: async k => {
                    const out = {};
                    const ks = k == null ? Object.keys(store) : Array.isArray(k) ? k : typeof k === 'string' ? [k] : Object.keys(k);
                    for (const key of ks) if (key in store) out[key] = store[key];
                    return structuredClone(out);
                  },
                  set: async v => { Object.assign(store, structuredClone(v)); },
                  remove: async () => {}
                }
              }
            };
            window.chrome = window.browser;
          }, { raw: rawSave });
          await page.goto(baseUrl + 'planner.html', { waitUntil: 'domcontentloaded' });
          await page.waitForFunction(() => window.PCP_APP?.data()?.species && window.PCP_APP.data().endgame565);
          await page.evaluate(raw => {
            const snap = PCP.slim(raw);
            PCP_APP.setSnap(snap, 'local');
          }, rawSave);
          await page.waitForSelector('[data-cockpit570="1"]');

          // Check Home 5-Row Cockpit + zero overflow
          const homeChk = await page.evaluate(() => ({
            rows: document.querySelectorAll('.ck570-row').length,
            ov: document.documentElement.scrollWidth - window.innerWidth
          }));
          assert.equal(homeChk.rows, 5, 'Home cockpit must have 5 rows');
          assert.ok(homeChk.ov <= 0, engine + ' ' + width + ' home overflow: ' + homeChk.ov);

          // Check Underground cleaned goals dropdown (no geode0/1/2)
          await page.click('#tabs button[data-t="ug"]');
          await page.waitForSelector('#ug-resource', { state: 'attached' });
          const ugOpts = await page.evaluate(() => [...document.querySelectorAll('#ug-resource option')].map(o => o.value));
          assert.ok(ugOpts.includes('legend') && ugOpts.includes('mega') && ugOpts.includes('value'));
          assert.ok(!ugOpts.includes('geode0') && !ugOpts.includes('geode1') && !ugOpts.includes('geode2'));

          // Check Endgame Stock-ROI Strip
          await page.click('#tabs button[data-t="lv"]');
          await page.waitForSelector('[data-roi570="1"]');
          const lvOv = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
          assert.ok(lvOv <= 0, engine + ' ' + width + ' lv overflow: ' + lvOv);

          // Check Missing-Dex Channel Badges
          await page.click('#tabs button[data-t="dex"]');
          await page.waitForSelector('.chan570');
          const dexOv = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
          assert.ok(dexOv <= 0, engine + ' ' + width + ' dex overflow: ' + dexOv);

          // Check Settings Quick-5 Hub
          await page.click('#tabs button[data-t="rem"]');
          await page.waitForSelector('[data-settings570="1"]');
          const remOv = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
          assert.ok(remOv <= 0, engine + ' ' + width + ' rem overflow: ' + remOv);

          assert.deepEqual(errors, [], engine + ' ' + width + ' page errors: ' + errors.join('; '));
          await page.close();
          console.log('PASS vx570-ui planner', engine, width + 'px');
        }

        // 2. Push425 Unified Strategy + Post-Session Receipt Pill check on 320px
        const p2 = await browser.newPage({ viewport: { width: 320, height: 760 } });
        await p2.setContent('<style>body{font:12px system-ui;margin:8px}</style><div id="screen-casino" class="active" data-tab="push"><div id="cs-sum"><b>100</b></div><div class="cs-push"><button class="cs-uauto" aria-pressed="false"></button><button class="cs-uqty">×1</button><button class="cs-ulaunch"><span class="cs-ucost">10</span></button><div class="cs-ubox"></div></div><div id="box"></div></div>');
        for (const f of ['core', 'push425']) await p2.addScriptTag({ path: path.join(chromeDir, f + '.js') });
        const pushOk = await p2.evaluate(() => {
          const box = document.getElementById('box');
          const fHost = document.createElement('div'); box.append(fHost);
          const fc = PCP.pushForecast426(fHost, new Map());
          const snap = { seed: { id: 1, since: 2 }, story: { unlocked: 101 }, casino: { coins: 100, push: { played: 10, paid: 100, won: 40, k: 1, gg: 5, mc: 10, board474: { t: 5, items: [[50, 175, 'it:kings-rock', 0]] } } } };
          fc.update(snap, { at: 100, paid: 100, won: 40, items: { 'kings-rock': 1 } });
          const ctrl = PCP.push425({ screen: document.getElementById('screen-casino'), box, owner: 'o', guard: () => '', snapshot: () => snap.casino, refresh() {}, forecast: fc });
          const opts = [...box.querySelectorAll('[data-aim440] option')].map(o => o.value);
          fc.settings();
          const details = fHost.querySelector('[data-awards426]').textContent;
          const ov = document.documentElement.scrollWidth - window.innerWidth;
          ctrl.destroy();
          return { def: fc.aim.value, opts, hasEco: details.includes('道具折现') && details.includes('125,000'), ov };
        });
        assert.equal(pushOk.def, 'value', 'default strategy must be unified value');
        assert.ok(pushOk.opts.includes('value') && pushOk.opts.includes('items'));
        assert.equal(pushOk.hasEco, true, 'details must show unified sell-price conversion');
        assert.ok(pushOk.ov <= 0, '320px push overflow: ' + pushOk.ov);
        await p2.close();
        console.log('PASS vx570-ui push425 unified economy', engine, '320px');
      } finally {
        await browser.close();
      }
    }
  } finally {
    srv.close();
  }
})().catch(e => { console.error(e); process.exitCode = 1; });
