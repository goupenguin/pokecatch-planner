'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const { chromium, firefox } = require('playwright');

global.self = global;
require('../chrome/combat-core569.js');
require('../chrome/core.js');

// 1. BUILD-DRIFT #56: 0.6.342 bundle hash 9cd34683c1 audited, unknown stays unverified
const audited = PCP.auditClient558('https://pokecatch-online.app/bundle/app.9cd34683c1.js', '', true);
assert.equal(audited.hash, '9cd34683c1');
assert.equal(audited.version, '0.6.342');
assert.equal(audited.known, true);
assert.equal(audited.driftBlock, false);

const unknown = PCP.auditClient558('https://pokecatch-online.app/bundle/app.deadbeef00.js', '', false);
assert.equal(unknown.known, false);
assert.equal(unknown.version, '未登记');
assert.equal(unknown.driftBlock, true);
console.log('PASS 1/3 BUILD-DRIFT #56: 9cd34683c1 -> 0.6.342 audited, unknown hash safe-degraded');

// 2. PCP.slim() conditional manaphy616: omitted on legacy saves, preserved when questFrom present
const baseSave = {
  trainer: { id: 'vx616-t1', since: 1700000000000 },
  adv: { unlocked: 101, chapter: 59, badges: ['Maître Sinnoh', 'Maître Unys'], gifts: {} },
  stats: { hatched: 173 },
  mons: [],
  team: [],
  dex: {},
  under: { best: 0, top: 150, slots: [], used: {}, sent: 0, extra: 3, day: '2026-12-27' }
};
const legacySlim = PCP.slim(structuredClone(baseSave));
assert.equal('manaphy616' in legacySlim, false, 'legacy save without questFrom must omit manaphy616');
assert.equal(legacySlim.under.top, 150);
assert.equal(PCP.ugPeak611(legacySlim.under), 150);

const qSave = structuredClone(baseSave);
qSave.adv.questFrom = { 'egg:490': 100, 'egg:490:shiny': 100 };
const qSlim = PCP.slim(qSave);
assert.deepEqual(qSlim.manaphy616, { hatched: 173, q1: 100, q2: 100 });
console.log('PASS 2/3 PCP.slim manaphy616 conditional pass-through (zero legacy bloat) & under.top=150');

// 3. Dual-browser UI check: Manaphy 2nd egg progress, breed fixed-color note, UG 0.6.34 dual-baseline note
const rootDir = path.join(__dirname, '..', 'chrome');
const mime = { '.html': 'text/html; charset=utf-8', '.js': 'application/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.png': 'image/png' };
const server = http.createServer((req, res) => {
  const clean = decodeURIComponent(req.url.split('?')[0]).replace(/^\/+/, '');
  const fp = path.join(rootDir, clean || 'planner.html');
  if (!fp.startsWith(rootDir) || !fs.existsSync(fp) || fs.statSync(fp).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': mime[path.extname(fp)] || 'application/octet-stream' });
  fs.createReadStream(fp).pipe(res);
});

async function runBrowser(name, launcher) {
  const browser = await launcher.launch({ headless: true });
  try {
    for (const [w, h] of [[390, 844], [820, 1180], [1280, 800]]) {
      const ctx = await browser.newContext({ viewport: { width: w, height: h }, timezoneId: 'Asia/Shanghai' });
      const page = await ctx.newPage();
      const errors = [];
      page.on('pageerror', e => errors.push(e.message));
      const snap = {
        ...qSlim,
        wildN: 100,
        seed: { id: 'vx616-t1', since: 1700000000000 },
        dexCaught: [1, 490],
        dexShiny: [1],
        mons: [{ u: 'm490', i: 490, l: 80, r: 0, s: 0, w: 'team', x: 0 }],
        team: ['m490'],
        wildGifts: { 'egg:490': true },
        eggs: [{ uid: 'e490', id: 490, laidAt: Date.now() - 60000, hatchAt: Date.now() + 3600000, shiny: true, known: true }],
        incubators: 2,
        readAt: Date.now()
      };
      await page.addInitScript(s => {
        const store = { pcpSnap: s };
        window.chrome = {
          runtime: {
            id: 'vx616-test',
            getManifest: () => ({ version: '6.1.6' }),
            getURL: p => '/' + String(p || '').replace(/^\/+/, ''),
            sendMessage: (m, cb) => { if (typeof cb === 'function') cb({ ok: false }); },
            onMessage: { addListener() {}, removeListener() {} }
          },
          storage: {
            local: {
              get: (k, cb) => {
                const out = typeof k === 'string' ? { [k]: store[k] } : { ...store };
                if (typeof cb === 'function') cb(out);
                return Promise.resolve(out);
              },
              set: (o, cb) => { Object.assign(store, o); if (typeof cb === 'function') cb(); return Promise.resolve(); }
            },
            onChanged: { addListener() {}, removeListener() {} }
          }
        };
      }, snap);
      await page.goto(`http://127.0.0.1:${server.address().port}/planner.html`);
      await page.waitForSelector('#main[data-page]');
      // Check Breed page: Manaphy fixed-color note
      await page.click('#tabs .main-tabs button[data-t="lv"]');
      await page.click('#tabs .subtabs button[data-t="breed"]');
      await page.waitForSelector('#main[data-page="breed"]');
      const breedTxt = await page.locator('#main').innerText();
      assert.match(breedTxt, /任务蛋固定颜色/, `${name} ${w}x${h} breed Manaphy fixed-color note`);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), `${name} ${w}x${h} breed overflow`);
      // Check Wild / Special quest tracker: Manaphy 2nd egg 73 / 100
      await page.click('#tabs .main-tabs button[data-t="dex"]');
      await page.click('#tabs .subtabs button[data-t="wild"]');
      await page.waitForSelector('#main[data-page="wild"] button[data-guide105]');
      await page.click('#main[data-page="wild"] button[data-guide105]');
      await page.waitForSelector('details[data-fold="quest-tracker"]');
      const wildHtml = await page.locator('#main').innerHTML();
      assert.match(wildHtml, /玛纳霏第二颗蛋/, `${name} ${w}x${h} wild Manaphy 2nd egg row`);
      assert.match(wildHtml, /73 \/ 100/, `${name} ${w}x${h} wild Manaphy 2nd egg 73/100 counter`);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), `${name} ${w}x${h} wild overflow`);
      // Check Underground page: 0.6.34 dual-baseline note
      await page.click('#tabs .main-tabs button[data-t="home"]');
      await page.click('#tabs .subtabs button[data-t="ug"]');
      await page.waitForSelector('#main[data-page="ug"]');
      const ugTxt = await page.locator('#main').innerText();
      assert.match(ugTxt, /新纪录 0 层（0\.6\.34 前历史最高 150 层 · 已保留起点）/, `${name} ${w}x${h} UG dual-baseline note`);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), `${name} ${w}x${h} ug overflow`);
      assert.deepEqual(errors, [], `${name} ${w}x${h} page errors`);
      await ctx.close();
    }
  } finally {
    await browser.close();
  }
}

(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  try {
    await runBrowser('chromium', chromium);
    await runBrowser('firefox', firefox);
    console.log('PASS 3/3 Chromium & Firefox 390/820/1280px Manaphy 2nd egg, breed note & UG 0.6.34 dual-baseline (0 overflow, 0 errors)');
  } finally {
    server.close();
  }
})().catch(e => { console.error(e); process.exitCode = 1; });
