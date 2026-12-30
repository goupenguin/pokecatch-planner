'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const { chromium, firefox } = require('playwright');

const root = path.resolve(__dirname, '..');
const chromeDir = path.join(root, 'chrome');
const MIME = { '.html': 'text/html;charset=utf-8', '.js': 'application/javascript;charset=utf-8', '.css': 'text/css;charset=utf-8', '.json': 'application/json;charset=utf-8', '.png': 'image/png', '.woff2': 'font/woff2' };

function startServer() {
  const srv = http.createServer((req, res) => {
    const clean = decodeURIComponent((req.url || '/').split('?')[0]).replace(/^\/+/, '');
    const file = path.join(chromeDir, clean);
    if (!file.startsWith(chromeDir) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
      res.writeHead(404); res.end('404'); return;
    }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream' });
    fs.createReadStream(file).pipe(res);
  });
  return new Promise(r => srv.listen(0, '127.0.0.1', () => r(srv)));
}

function makeSampleSave() {
  const eg = JSON.parse(fs.readFileSync(path.join(chromeDir, 'data', 'endgame565.json'), 'utf8'));
  const coreIds = eg.cores.slice(0, 20).map(([i, s]) => [i, s]);
  return {
    trainer: { id: 5811, since: 1700000000000, name: 'Demo581' },
    updatedAt: Date.now(),
    wildN: 1234,
    adv: { chapter: 100, unlocked: 101, badges: ['Maître', 'Maître Johto', 'Maître Hoenn', 'Maître Sinnoh', 'Maître Unys', 'Maître Kalos'], node: 0, nodes: [{ name: 'Route 1', type: 'wild' }], gifts: {}, capture: { on: true, shiny: true } },
    travel: { to: ['johto', 'hoenn', 'sinnoh', 'unova', 'kalos'] },
    team: [1, 2, 3, 4, 5, 6],
    mons: [
      ...coreIds.map(([i, s], idx) => ({ uid: idx + 1, id: i, level: idx < 3 ? 100 : 88, rank: idx < 3 ? 5 : 3, shiny: !!s, where: idx < 6 ? 'team' : 'box' })),
      { uid: 901, id: 25, level: 12, rank: 0, shiny: true, where: 'box' },
      { uid: 902, id: 25, level: 12, rank: 0, shiny: true, where: 'box' },
      { uid: 903, id: 25, level: 12, rank: 0, shiny: true, where: 'box' }
    ],
    dex: { '1': { caught: 1, shiny: 1 }, '25': { caught: 3, shiny: 1 }, '150': { caught: 1, shiny: 1 } },
    items: { 'exp-candy-big': 25, 'exp-candy-xl': 50, 'rare-candy': 40, 'taste-spicy': 60, 'taste-dry': 60, 'taste-sour': 60, 'taste-bitter': 60, 'taste-sweet': 60, 'mystery-candy': 15 },
    under: { best: 300, sent: 0, extra: 1, used: {}, slots: [], next: ['flooded', 'dark'], gems: { 'psychic:3': 15, 'dragon:3': 15, 'flying:3': 15, 'rock:2': 15, 'dark:2': 15 }, plates: [], geodes: [10, 5, 3, 4, 2] },
    mega: { g: {}, s: {} },
    eggs: [],
    buffs: {}
  };
}

(async () => {
  const srv = await startServer();
  const baseUrl = `http://127.0.0.1:${srv.address().port}/`;
  const rawSave = makeSampleSave();
  try {
    for (const [name, launcher] of [['chromium', chromium], ['firefox', firefox]]) {
      const browser = await launcher.launch({ headless: true });
      try {
        const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
        const errors = [];
        page.on('pageerror', e => errors.push(e.message));
        await page.route('https://pokecatch-online.app/**', r => r.fulfill({ status: 200, body: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+ip1sAAAAASUVORK5CYII=', 'base64'), contentType: 'image/png' }));
        await page.addInitScript(({ raw }) => {
          const store = { pcpRawSave570: raw };
          window.browser = {
            runtime: { id: 'sim581', getURL: x => location.origin + '/' + x, getManifest: () => ({ version: '5.5.0' }), sendMessage: async () => ({}), onMessage: { addListener() {} } },
            storage: {
              onChanged: { addListener() {} },
              local: {
                get: async k => {
                  const out = {};
                  const ks = k == null ? Object.keys(store) : Array.isArray(k) ? k : typeof k === 'string' ? [k] : Object.keys(k);
                  for (const key of ks) if (key in store) out[key] = store[key];
                  return structuredClone(out);
                },
                set: async v => Object.assign(store, structuredClone(v)),
                remove: async () => {}
              }
            }
          };
          window.chrome = window.browser;
        }, { raw: rawSave });

        await page.goto(baseUrl + 'planner.html', { waitUntil: 'domcontentloaded' });
        await page.waitForFunction(() => window.PCP_APP?.data()?.species && window.PCP_APP.data().endgame565);
        await page.evaluate(raw => {
          PCP_APP.setSnap(PCP.slim(raw), 'local');
        }, rawSave);
        await page.waitForSelector('[data-cockpit570="1"]');

        // 1. Home deduplication check (cockpit570 active -> no duplicate quick302/daily105, tiles105 at most 1 mega tile)
        const homeStats = await page.evaluate(() => ({
          cockpitRows: document.querySelectorAll('[data-cockpit570="1"] .ck570-row').length,
          quick302: document.querySelectorAll('.home105 .quick302').length,
          daily105: document.querySelectorAll('.home105 .daily105').length,
          tiles105: document.querySelectorAll('.home105 .tiles105 button').length,
          ov: document.documentElement.scrollWidth - window.innerWidth
        }));
        assert.equal(homeStats.cockpitRows, 5);
        assert.equal(homeStats.quick302, 0, 'Home omits duplicate quick302 when cockpit570 is active');
        assert.equal(homeStats.daily105, 0, 'Home omits duplicate daily105 when cockpit570 is active');
        assert.ok(homeStats.tiles105 <= 1, 'Home tiles105 only shows non-duplicated mega tile, got ' + homeStats.tiles105);
        assert.ok(homeStats.ov <= 0, name + ' home overflow: ' + homeStats.ov);

        // 2. Endgame / Training consolidation check (1 unified spotlight+ROI card, streamlined global569)
        await page.click('#tabs button[data-t="lv"]');
        await page.waitForSelector('[data-roi570="1"]');
        await page.locator('[data-global569="1"]>summary').click();
        const lvStats = await page.evaluate(() => ({
          todayCards: document.querySelectorAll('[data-endgame-today565="1"]').length,
          roiCards: document.querySelectorAll('[data-roi570="1"]').length,
          sameCard: document.querySelector('[data-endgame-today565="1"]') === document.querySelector('[data-roi570="1"]'),
          globalRows: document.querySelectorAll('[data-global569="1"] .gs569-row').length,
          globalText: document.querySelector('[data-global569="1"]')?.innerText || '',
          advButtons: [...document.querySelectorAll('[data-training]')].map(b => b.dataset.training),
          ov: document.documentElement.scrollWidth - window.innerWidth
        }));
        assert.equal(lvStats.todayCards, 1);
        assert.equal(lvStats.roiCards, 1);
        assert.equal(lvStats.sameCard, true, 'Today spotlight and Stock ROI must be unified into 1 card');
        assert.equal(lvStats.globalRows, 0, 'global569 must not repeat 3rd top-5 core list');
        assert.match(lvStats.globalText, /好友借用与活动预告/);
        assert.match(lvStats.globalText, /世界首领多期轮换挑战/);
        assert.ok(!lvStats.advButtons.includes('feed'), 'duplicate feed subtab removed');
        assert.ok(lvStats.ov <= 0, name + ' lv overflow: ' + lvStats.ov);

        // 3. Settings consolidation check (1 render-mode group, 1 boost group, folded upcoming, merged display)
        await page.click('#tabs button[data-t="rem"]');
        await page.waitForSelector('[data-settings570="1"]');
        const remStats = await page.evaluate(() => ({
          renderGroups: document.querySelectorAll('[data-s570-render="auto"]').length + document.querySelectorAll('[data-mode74="auto"]').length,
          boostGroups: document.querySelectorAll('[data-s570-boost="1"]').length + document.querySelectorAll('[data-boost579]').length,
          v7Style: document.querySelectorAll('[data-fold="v7-style"]').length,
          upcomingFold: document.querySelectorAll('details[data-fold="upcoming"]').length,
          nightInRem: document.querySelectorAll('[data-fold="night"]').length,
          backupBtns: document.querySelectorAll('#pcp-backups').length,
          skinSelects: document.querySelectorAll('[data-pref7="skin"]').length,
          ov: document.documentElement.scrollWidth - window.innerWidth
        }));
        assert.equal(remStats.renderGroups, 1, 'Settings must have exactly 1 render-mode selector group');
        assert.equal(remStats.boostGroups, 1, 'Settings must have exactly 1 game-boost selector group');
        assert.equal(remStats.v7Style, 0, 'Separate v7-style drawer merged into Display card');
        assert.equal(remStats.upcomingFold, 1, 'Upcoming reminders folded into details');
        assert.equal(remStats.nightInRem, 0, 'Duplicate night summary removed from Settings');
        assert.equal(remStats.backupBtns, 1, 'Backup button present once inside Settings Quick Hub');
        assert.equal(remStats.skinSelects, 1, 'Skin selector preserved inside Display card');
        assert.ok(remStats.ov <= 0, name + ' rem overflow: ' + remStats.ov);

        // 4. Dex collection-advanced no longer embeds duplicate tradeGuide107
        await page.click('#tabs button[data-t="dex"]');
        await page.locator('[data-fold=dex-filter699]>summary').click();
        await page.waitForSelector('details[data-fold="collection-advanced"]');
        await page.locator('details[data-fold="collection-advanced"] > summary').click();
        await page.waitForSelector('details[data-fold="collection-advanced"] [data-collection-lazy][data-ready="1"]');
        const dexAdv = await page.evaluate(() => ({
          dupTradeAdv: document.querySelectorAll('details[data-fold="collection-advanced"] [data-trade-adv570]').length,
          tradeLink: document.querySelectorAll('details[data-fold="collection-advanced"] button[data-t="trade"]').length
        }));
        assert.equal(dexAdv.dupTradeAdv, 0, 'Dex must not duplicate trade listing advisor');
        assert.equal(dexAdv.tradeLink, 1, 'Dex links cleanly to Trade tab');

        // 5. Gain page has no self-referential homeFlight jump button
        await page.click('#tabs button[data-t="farm"]');
        await page.waitForSelector('button[data-t="gain"]');
        await page.click('button[data-t="gain"]');
        await page.waitForSelector('details[data-fold="overview84"]');
        await page.locator('details[data-fold="overview84"] > summary').click();
        const gainSelf = await page.evaluate(() => document.querySelectorAll('details[data-fold="overview84"] button[data-t="gain"]').length);
        assert.equal(gainSelf, 0, 'Gain page overview must not render self-referential jump to Gain');

        // 6. Merged hud-health.js mounts both [data-pcp=health220] and [data-pcp=perfline] with 0 extra PerformanceObservers
        const p2 = await browser.newPage({ viewport: { width: 390, height: 844 } });
        await p2.setContent('<div data-pcp="minbar"></div>');
        const hudStats = await p2.evaluate(async ({ hhSrc }) => {
          document.documentElement.dataset.pcpInst = 'test581';
          let poCount = 0;
          window.PerformanceObserver = class { constructor() { poCount++; } observe() {} disconnect() {} };
          window.PCP = { onLongTask581: () => () => {}, hasLongTaskObs581: () => true };
          window.__pcpHealthInput220 = () => ({ owner: 't', count: 10, node: 1, chapter: 1, active: true, battle: true, deadlines: () => [] });
          const s = document.createElement('script');
          s.textContent = hhSrc;
          document.head.appendChild(s);
          return {
            health: document.querySelectorAll('[data-pcp=health220]').length,
            perfline: document.querySelectorAll('[data-pcp=perfline]').length,
            poCount
          };
        }, { hhSrc: fs.readFileSync(path.join(chromeDir, 'hud-health.js'), 'utf8') });
        assert.equal(hudStats.health, 1);
        assert.equal(hudStats.perfline, 1);
        assert.equal(hudStats.poCount, 0, 'Merged hud-health.js uses shared longtask hub (0 extra PerformanceObservers)');
        await p2.close();

        assert.deepEqual(errors, [], name + ' page errors: ' + errors.join('; '));
        await page.close();
        console.log('PASS vx581-ui', name, 'home/lv/rem/dex/gain/hud consolidated & zero overflow');
      } finally {
        await browser.close();
      }
    }
  } finally {
    srv.close();
  }
})().catch(e => { console.error(e); process.exitCode = 1; });
