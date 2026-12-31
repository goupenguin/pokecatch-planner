'use strict';
// ARC779 Dual-Browser (Chromium + Firefox) x 3 Viewports (390x844, 820x1180, 1280x800) UI Regression:
// Verifies .gs569-card ([data-global569="1"]) in planner.html across:
// 1. Legacy (<0.6.40) client mode (event preview + Rowap +1h / 2h total / chainable)
// 2. Modern (0.6.40+) pre-start (2027-01-02 01:00 Beijing / 2027-01-01 18:00 Paris + Rowap >=1h gap)
// 3. Modern crossing START_UTC via Date.now() with stale pre-start snap.readAt (cache invalidation + pending sync)
// 4. Modern Summer DST (2027-07-03 00:00 Beijing / 2027-07-02 18:00 Paris, Edition 27) with partial unrevealed types
// Zero network, zero private save, zero horizontal overflow, zero page errors.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const play = require(process.env.PCP_PLAYWRIGHT || 'playwright');

const ROOT = path.resolve(__dirname, '..');
const origin = 'http://localhost';
const engines = process.argv[2] ? [process.argv[2]] : ['chromium', 'firefox'];
const viewports = [[390, 844], [820, 1180], [1280, 800]];

async function runEngine(engine) {
  const browser = await play[engine].launch({ headless: true });
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true });
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.route('**/*', r => {
      const u = new URL(r.request().url());
      const file = path.join(ROOT, 'chrome', u.pathname.replace(/^\//, ''));
      if (u.origin === origin && fs.existsSync(file) && fs.statSync(file).isFile()) return r.fulfill({ path: file });
      if (r.request().resourceType() === 'image') {
        return r.fulfill({ contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 30 30"><circle cx="15" cy="15" r="12" fill="#5acaca"/></svg>' });
      }
      return r.abort();
    });
    await page.addInitScript(version => {
      const mem = {};
      window.__arc779Now = null;
      const realNow = Date.now.bind(Date);
      Date.now = () => (window.__arc779Now != null ? window.__arc779Now : realNow());
      window.chrome = window.browser = {
        runtime: { id: 'pcp-arc779', getURL: x => location.origin + '/' + x, getManifest: () => ({ version }), sendMessage: async () => ({}), onMessage: { addListener() {} } },
        storage: { local: { get: async () => mem, set: async o => Object.assign(mem, o), remove: async () => {} }, onChanged: { addListener() {} } }
      };
    }, require('../chrome/manifest.json').version);

    await page.goto(origin + '/planner.html');
    await page.waitForFunction(() => window.PCP_APP?.data()?.eventRules569 && window.PCPStore569 && window.PCP?.ugDate);

    const openGlobalCard = async () => {
      await page.locator('#tabs .main-tabs button[data-t="lv"]').click();
      const card = page.locator('[data-global569="1"]');
      await card.waitFor();
      if (!await card.evaluate(el => el.open)) await card.locator('summary').click();
      return card;
    };

    const setScenario = async (scenario) => {
      await page.evaluate(sc => {
        window.__arc779Now = sc.now;
        if (sc.sameSnapOnly) {
          PCP_APP.render();
          return;
        }
        const snap = {
          v: 1,
          client640: !!sc.client640,
          seed: { id: 'arc779', since: 1 },
          updatedAt: sc.readAt,
          readAt: sc.readAt,
          world736: sc.world736,
          story: { chapter: 100, unlocked: 101, badges: ['Maître', 'Maître Sinnoh', 'Maître Kalos'] },
          program8: { day: PCP.ugDate(sc.now), candy: 'dark', bloc: { boss: 306 }, bosses: { kanto: 150 } },
          under: { day: PCP.ugDate(sc.now), sent: 2, gems: { 'dark:2': 6 }, slots: [] },
          items: { 'rare-candy': 12, 'exp-candy-big': 30, 'taste-dry': 25, 'mystery-candy': 3 },
          mons: [
            { u: 'u1', i: 717, s: 0, l: 100, r: 4, w: 'box', taste: { h: 'atk', up: {} } },
            { u: 'u2', i: 717, s: 1, l: 100, r: 4, w: 'box', taste: { h: 'atk', up: {} } }
          ],
          team: ['u1', 'u2'],
          mega: { g: {}, s: {} }
        };
        PCP_APP.setSnap(snap, 'manual');
      }, scenario);
    };

    const START = Date.parse('2027-01-01T17:00:00Z');
    const DST27 = Date.parse('2027-07-02T16:00:00Z');
    const scenarios = [
      {
        name: 'legacy',
        client640: false,
        now: Date.parse('2026-12-31T15:05:00+08:00'),
        readAt: Date.parse('2026-12-31T15:00:00+08:00'),
        expect: [/旧客户端 · 未开放预告/, /旧版可接续下一场/]
      },
      {
        name: 'modern-pre',
        client640: true,
        now: Date.parse('2027-01-02T00:30:00+08:00'),
        readAt: Date.parse('2027-01-02T00:25:00+08:00'),
        world736: { stage: 'calm', n: 0, first: START, stale: true, left: 0 },
        expect: [/首次开放/, /2027-01-02 01:00（北京时间）/, /共 2 小时/, /至少间隔 1 小时/, /异色每球 1%/]
      },
      {
        name: 'modern-crossed-clock',
        sameSnapOnly: true,
        now: START + 60000, // advance real Date.now() on the exact same pre-start snap!
        expect: [/第 1 期 · 进度待同步/, /2027-01-02 01:00/, /精英 I 至 IV/]
      },
      {
        name: 'modern-summer-dst',
        client640: true,
        now: DST27 + 5 * 60000,
        readAt: DST27 + 4 * 60000,
        world736: { stage: 'capture', n: 27, day: 0, first: START, stale: false, two: true, second: false, left: 2, captureEnd: DST27 + 24 * 3600000, types: ['fire', null, null] },
        expect: [/第 27 期 · 第二面护盾/, /2027-07-03 00:00（北京时间）/, /当期属性 火 \/ 未知 \/ 未知/, /今天还可挑战 2 次/]
      }
    ];

    for (const sc of scenarios) {
      await setScenario(sc);
      const card = await openGlobalCard();
      await page.waitForFunction(pat => {
        const el = document.querySelector('[data-global569="1"]');
        return !!el && new RegExp(pat).test(el.textContent || '');
      }, sc.expect[0].source);
      if (!await card.evaluate(el => el.open)) await card.locator('summary').click();
      const txt = await card.innerText();
      for (const re of sc.expect) assert.match(txt, re, engine + ' ' + sc.name + ' missing ' + re);
      for (const [width, height] of viewports) {
        await page.setViewportSize({ width, height });
        if (process.env.PCP_QA_736) {
          await card.scrollIntoViewIfNeeded();
          const dir=process.env.PCP_QA_736;
          fs.mkdirSync(dir,{recursive:true});
          await page.screenshot({path:path.join(dir,'arc779-'+engine+'-'+sc.name+'-'+width+'.png')});
        }
        const ov = await page.evaluate(() => {
          const cardEl = document.querySelector('[data-global569="1"]');
          return {
            doc: document.documentElement.scrollWidth - innerWidth,
            card: cardEl ? cardEl.scrollWidth - cardEl.clientWidth : 0
          };
        });
        assert.ok(ov.doc <= 1 && ov.card <= 1, engine + ' ' + sc.name + ' ' + width + 'x' + height + ' overflow ' + JSON.stringify(ov));
      }
    }
    assert.deepEqual(errors, [], engine + ' page errors: ' + errors.join('; '));
    await page.close();
    console.log('PASS arc779-ui', engine, '4 scenarios x 3 viewports (390x844, 820x1180, 1280x800), 0 overflow, 0 errors');
  } finally {
    await browser.close();
  }
}

(async () => {
  for (const engine of engines) await runEngine(engine);
})().catch(e => { console.error(e); process.exitCode = 1; });
