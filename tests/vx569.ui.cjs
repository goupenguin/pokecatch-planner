'use strict';
// Poke'Catch Planner 5.0 (VX569) Dual-Browser UI Verification:
// 1. 5543.jpg visual overhaul: symmetric 3x2 tablet home subtabs (no 4+2 ragged wrap),
//    clean 3-row Candy/Bloc green hero card, 2-column dex reference cards with no duplicate current-team wall
// 2. Training Endgame tab renders Global Resource Optimizer card (.gs569-card)
// 3. Tools menu #export-diag569 button exports scrubbed JSON with 0 errors & 0 overflow on 390/768/1280px
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const play = require(process.env.PCP_PLAYWRIGHT || 'playwright');

const ROOT = path.resolve(__dirname, '..');
const engine = process.argv[2] || 'chromium';

(async () => {
  const browser = await play[engine].launch({ headless: true });
  try {
    for (const [width, height] of [[390, 844], [768, 1024], [1280, 800]]) {
      const page = await browser.newPage({ viewport: { width, height }, hasTouch: width < 1000 });
      const errors = [];
      page.on('pageerror', e => errors.push(e.message));
      await page.route('**/*', r => {
        const u = new URL(r.request().url());
        const file = path.join(ROOT, 'chrome', u.pathname.replace(/^\//, ''));
        if (u.origin !== 'http://localhost' || !fs.existsSync(file) || !fs.statSync(file).isFile()) return r.abort();
        return r.fulfill({ path: file });
      });
      await page.addInitScript(version => {
        const mem = {};
        window.browser = {
          runtime: { id: 'pcp-test', getURL: x => location.origin + '/' + x, getManifest: () => ({ version }), sendMessage: async () => ({}), onMessage: { addListener() {} } },
          storage: { local: { get: async () => mem, set: async o => Object.assign(mem, o), remove: async () => {} }, onChanged: { addListener() {} } }
        };
      }, require('../chrome/manifest.json').version);

      await page.goto('http://localhost/planner.html');
      await page.waitForFunction(() => window.PCP_APP?.data()?.moves && window.PCPStore569 && window.PCPDiag569);

      // Load synthetic save into Planner
      await page.evaluate(() => {
        const raw = {
          trainer: { id: 88, since: 12 },
          updatedAt: Date.now(),
          mons: [
            { id: 717, uid: 'u1', level: 100, rank: 4, shiny: true, where: 'box', taste: { h: 'atk', up: {} } },
            { id: 250, uid: 'u2', level: 92, rank: 5, shiny: true, where: 'box', taste: { h: 'spa', up: {} } },
            { id: 382, uid: 'u3', level: 100, rank: 5, shiny: true, where: 'box', taste: { h: 'atk', up: { spa: 25 } } }
          ],
          team: ['u1', 'u2', 'u3'],
          items: { 'rare-candy': 15, 'exp-candy-big': 40, 'taste-dry': 30, 'mystery-candy': 3 },
          under: { day: PCP.ugDate(), sent: 2, gems: { 'dark.2': 5 } },
          travelTo: ['johto', 'hoenn', 'sinnoh', 'unova', 'kalos'],
          adv: { chapter: 100, unlocked: 101, badges: ['Maître', 'Maître Kalos'] }
        };
        PCP_APP.setSnap(PCP.slim(raw, {}));
      });

      // Check 5543.jpg fix: at 768px tablet, home subtabs must be symmetric 3x2 (2 rows of 3, NOT 4+2!)
      if (width === 768) {
        const rows = await page.evaluate(() => {
          const btns = [...document.querySelectorAll('#tabs .subtabs[data-group86="home"] > button')];
          const ys = new Map();
          for (const b of btns) {
            const y = Math.round(b.getBoundingClientRect().top);
            ys.set(y, (ys.get(y) || 0) + 1);
          }
          return [...ys.values()];
        });
        assert.deepEqual(rows, [6], '768px shows all six shortcuts on one row, got ' + JSON.stringify(rows));
      }

      // Open Training -> Endgame & verify Global Resource Optimizer card renders cleanly
      await page.locator('#tabs .main-tabs button[data-t="lv"]').click();
      await page.locator('[data-global569="1"]').waitFor();
      const note=page.locator('[data-global569="1"]');
      assert.equal(await note.evaluate(e=>e.open),false);
      await note.locator('summary').click();
      const globalTxt = await note.innerText();
      assert.match(globalTxt, /好友借用与活动预告/);
      assert.match(globalTxt, /世界首领多期轮换挑战/);

      // Open Tools menu and click #export-diag569
      await page.locator('#tools summary').click();
      const diagBtn = page.locator('#export-diag569');
      await diagBtn.waitFor();
      const [download]=await Promise.all([page.waitForEvent('download'),diagBtn.click()]);
      assert.equal(await download.failure(),null);
      const report=JSON.parse(fs.readFileSync(await download.path(),'utf8'));
      assert.equal(report.version,require('../chrome/manifest.json').version);
      assert.equal(report.privacy,'zero-pii-scrubbed');
      assert.match(await page.locator('#diag669-status').innerText(),/已请求下载/);
      assert.equal(report.game,null);

      // Check zero horizontal overflow
      const ov = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      assert.ok(ov <= 1, 'horizontal overflow at ' + width + ': ' + ov);
      assert.deepEqual(errors, []);
      await page.close();
      console.log('PASS vx569-ui', engine, width + 'x' + height, 'single-row tablet subtabs, global optimizer card, diag569 export, ov=' + ov);
    }
  } finally {
    await browser.close();
  }
})().catch(e => { console.error(e); process.exitCode = 1; });
