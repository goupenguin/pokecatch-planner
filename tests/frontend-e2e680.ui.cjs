'use strict';
// FEED680 real-client interactive frontend E2E suite (Chromium + Firefox x 3 viewports).
// Runs entirely offline against the verified local 0.6.354 client bundle with synthetic saves.
// Covers:
//   1. Large-box (1,400 mons) fmt:2 & plain feeding: zero stalls, >=95% fast-receipt hit rate,
//      0 careTaste calls & 0 pcp-save-ready storms during feeding, 0 direct plugin save writes.
//   2. Rank-up UX & visibility: 0ms click on plugin [data-pcp=feed503] ("升阶") + double-tap
//      safety + stale candy stock resilience + native .rk-btn visibility/clickability on
//      390x844 / 820x1180 / 1280x800 + insufficient gems + badge-capped Lv.<100 guard.
//   3. Post-feed & post-rank-up drag-and-drop matrix (0ms/50ms after close, 4x slow CPU, lite mode):
//      #team-slots mouse & touch-hold reorder (0px vertical bounce), post-rank-up reorder,
//      #team-mini reorder, #pc-grid -> #team-slots drag, and #screen-adventure #team-rail reorder.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const play = require(process.env.PCP_PLAYWRIGHT || 'playwright');
const { selected: client, expose } = require('./client673.cjs');

assert(client, 'PCP_CLIENT must be set (e.g. 06354)');
const dist633 = process.env.PCP_DIST633 || path.resolve(__dirname, '../dist');
const fixture = name => fs.readFileSync(path.join(dist633, 'public-' + client.id + name), 'utf8');
const boot = fixture('-boot.js').replaceAll('\r\n', '\n');
const htmlStart = boot.indexOf('d=`\n  <div id="app"') + 3;
assert(htmlStart > 2, 'unexpected boot html marker');
const appHtml = boot.slice(htmlStart, boot.indexOf('`', htmlStart));
const appCss = fixture('.css');
const appZh = fixture('-zh.js');
const appJs = expose(fixture('-app.js'), 'real440')
  .replace(/,(?:Ia\(\)\.catch\(Lt\)|Ua\(\)\.catch\(Aa\)|ft\(\)\.catch\(Ga\))\}\(\)\}\)\(\);\s*$/, ',window.real440=t}()})();')
  + '\n//# sourceURL=official-06354-app.js';
const manifestScripts = require('../chrome/manifest.json').content_scripts[0].js;
const PNG_1X1 = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+ip1sAAAAASUVORK5CYII=', 'base64');
const shotDir = path.resolve(__dirname, '../dist/e2e680-shots');
fs.mkdirSync(shotDir, { recursive: true });

async function bootRealPage(browser, opts = {}, gameSource) {
  const width = opts.width || 390;
  const height = opts.height || 844;
  const page = await browser.newPage({
    viewport: { width, height },
    hasTouch: opts.hasTouch !== undefined ? opts.hasTouch : width <= 820,
    serviceWorkers: 'block'
  });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.setDefaultTimeout(12000);
  await page.route('**/*', r => {
    const u = new URL(r.request().url());
    if (r.request().url() === 'https://pokecatch-online.app/') {
      return r.fulfill({ contentType: 'text/html; charset=utf-8', body: '<!doctype html><html lang="zh-Hans" class="px"><head><meta charset="utf-8"></head><body>' + appHtml + '</body></html>' });
    }
    if (/^\/(?:data\/)?[\w.-]+\.(js|css|json)$/.test(u.pathname) && fs.existsSync(path.join(__dirname, '../chrome', u.pathname))) {
      return r.fulfill({ path: path.join(__dirname, '../chrome', u.pathname) });
    }
    if (/\.(?:png|gif|webp)$/.test(u.pathname)) {
      return r.fulfill({ contentType: 'image/png', body: PNG_1X1 });
    }
    return r.abort();
  });
  await page.goto('https://pokecatch-online.app/', { waitUntil: 'domcontentloaded' });
  await page.evaluate(({ build, lite }) => {
    const sub = [], store = {};
    window.browser = {
      runtime: { id: 'e2e680', getURL: x => location.origin + '/' + x, getManifest: () => ({ version: '6.5.36' }), sendMessage: async () => ({}), onMessage: { addListener() {} }, onConnect: { addListener() {} } },
      storage: {
        onChanged: { addListener(f) { sub.push(f); }, removeListener() {} },
        local: {
          get: async k => Object.fromEntries([].concat(k || Object.keys(store)).map(key => [key, store[key]])),
          set: async values => { Object.assign(store, values); for (const f of sub) f(Object.fromEntries(Object.entries(values).map(([k, v]) => [k, { newValue: v }])), 'local'); },
          remove: async () => {}
        }
      }
    };
    const day = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris' }).format(Date.now());
    localStorage.setItem('pokecatch.dayfile', JSON.stringify({ v: 1, day, candy: { day, type: 'rock' }, bloc: { day, boss: 71, taste: 'atk' } }));
    localStorage.setItem('pcpHudMini', '1');
    if (lite) localStorage.setItem('pcp-render74', 'lite');
    sessionStorage.setItem('pcp.afk', 'active');
    window.ONLINE = 1;
    window.BUILD = build;
    window.LANG_PICK = { pref: 'zh-Hans', lang: 'zh-Hans', LANGS: ['zh-Hans', 'fr'] };
    window.Theme = { on() {}, get() { return 'dark'; }, pref: 'dark', apply() {} };
  }, { build: client.build, lite: !!opts.lite });
  await page.addStyleTag({ content: appCss });
  await page.addScriptTag({ content: appZh });
  if (opts.stalledRank) await page.evaluate(step => {
    // Delay only the official detail-card refresh. Reopening builds it synchronously.
    const interval = window.setInterval;
    window.setInterval = (fn, ms, ...args) => {
      if (step && ms === 500) (window.ticks693 ||= []).push(() => fn(...args));
      return interval(fn, ms === 500 ? 60000 : ms, ...args);
    };
  }, opts.stalledRank === 'step');
  await page.addScriptTag({ content: appJs });
  await page.evaluate(cfg => {
    const a = real440, E = a.Game, s = E.load();
    // Skip multi-second rank-up firework animation in headless E2E while keeping real RankUp logic
    if (a.Perf && !cfg.reward) a.Perf.on = () => false;
    const mons = [];
    const teamIds = cfg.teamIds || [6, 130, 150, 248, 383, 490];
    const teamLvs = cfg.teamLvs || [100, cfg.slot1Lv || 78, cfg.slot2Lv || 100, 100, 100, 100];
    const teamRanks = cfg.teamRanks || [3, cfg.slot1Rank ?? 3, 3, 4, 4, 3];
    for (let i = 0; i < 6; i++) {
      const m = E.makeMon(teamIds[i], teamLvs[i], { shiny: i === 1 });
      m.rank = teamRanks[i];
      m.uid = cfg.numericUids ? (100000 + i + 1) : ('m' + (i + 1) + 'a2b3c4d5');
      mons.push(m);
    }
    const extra = cfg.boxCount ?? 1400;
    // Repeated species may be merged on load, awarding XP to the family.
    // Keep those old stress fixtures, and allow exact XP tests to opt out.
    const distinct = cfg.distinctBox && Object.keys(E.DEX).map(Number).filter(id => !teamIds.includes(id));
    for (let i = 0; i < extra; i++) {
      const id = distinct ? distinct[Math.floor(i / 2)] : (i % 700) + 1;
      const m = E.makeMon(id, (i % 99) + 1, { shiny: distinct ? i % 2 === 1 : i % 20 === 0 });
      m.rank = i % 6;
      m.uid = cfg.numericUids ? (200000 + i) : ('b' + i + 'a2b3c4d5');
      mons.push(m);
    }
    Object.assign(s, {
      trainer: { id: 103, since: 123, name: 'E2E680' },
      adv: {
        // Chapter numbers below use the current map. A missing layout makes
        // the first Adventure.state read migrate 101 to 94 mid-test (cap 67).
        layout: 6,
        chapter: cfg.chapter ?? 81,
        unlocked: cfg.unlocked ?? 101,
        gifts: {},
        badges: cfg.badges ?? ['Maître', 'Maître Johto', 'Maître Hoenn', 'Maître Sinnoh', 'Maître Unys', 'Maître Kalos'],
        nodes: [{ name: 'Route 1', type: 'wild' }],
        node: 0
      },
      travel: { to: ['johto', 'hoenn', 'sinnoh', 'unova', 'kalos'] },
      travelTo: ['johto', 'hoenn', 'sinnoh', 'unova', 'kalos'],
      team: mons.slice(0, 6).map(m => m.uid),
      mons,
      candyBig: true,
      candyRare: true,
      items: cfg.items || { 'exp-candy-s': 1520, 'exp-candy-m': 412, 'exp-candy-xl': 350, 'exp-candy-big': 220, 'rare-candy': 230 }
    });
    if (cfg.boxed) s.team[1] = mons[6].uid;
    s.under ??= {};
    const rKey = a.Underground.rankOf(E.getMon(mons[1].uid)).key;
    s.under.gems = cfg.noGems ? {} : { [rKey]: 10 };
    const loadFixture = state => {
      const serialized = JSON.stringify(cfg.plainJson ? state : a.SaveWire.pack(state));
      localStorage.setItem('gachamon-save-v1', serialized);
      E.load();
    };
    loadFixture(s);
    // XP costs depend on the loaded game's travel and story progress.
    if (cfg.slot1XpGap) {
      const m = mons[1];
      m.xp = Math.max(0, E.xpForNext(m.level, m) - cfg.slot1XpGap);
      loadFixture(s);
    }
    document.querySelectorAll('.screen.active').forEach(el => el.classList.remove('active'));
    document.getElementById(cfg.screen || 'screen-team').classList.add('active');
    a.App.refresh = () => { a.Screens.team.render(); a.Screens.adventure?.refreshTeam?.(); };
    a.Screens.team.init(); a.Screens.team.enter(); a.Screens.team.render();
    if (cfg.screen === 'screen-adventure') {
      const savedAdv = { chapter: s.adv.chapter, unlocked: s.adv.unlocked, badges: [...s.adv.badges] };
      a.Screens.adventure.init?.();
      a.Screens.adventure.enter?.();
      // Preserve synthetic unlocked/badges if adventure.enter() re-seeded from empty progression
      Object.assign(E.S.adv, savedAdv);
      E.save();
      a.Screens.adventure.refreshTeam?.();
    }
    // Verify every write to gachamon-save-v1 originates directly from official-06354-app.js, never plugin code
    window.__illegalSaveWrites = [];
    const origSetItem = Storage.prototype.setItem;
    Storage.prototype.setItem = function (k, v) {
      if (k === 'gachamon-save-v1') {
        const caller = String(new Error().stack || '').split('\n').slice(1, 4).join(' | ');
        if (caller.includes('pcp-plugin-') && !caller.includes('official-06354-app.js')) {
          window.__illegalSaveWrites.push(caller);
        }
      }
      return origSetItem.call(this, k, v);
    };
    const origUse = E.useItem;
    window.__doses680 = [];
    E.useItem = function (...args) {
      const ok = origUse.apply(this, args);
      if (ok) window.__doses680.push([performance.now(), ...args]);
      return ok;
    };
  }, opts);
  for (const f of manifestScripts) {
    const src = (f === 'game.js' && gameSource || fs.readFileSync(path.join(__dirname, '../chrome', f), 'utf8')) + '\n//# sourceURL=pcp-plugin-' + f;
    await page.addScriptTag({ content: src });
  }
  await page.waitForFunction(() => window.__pcpFastSave?.(['stats'])?.stats, null, { timeout: 12000 });
  // Instrument heavy functions to detect any background churn during feeding
  await page.evaluate(() => {
    window.__m680 = { careTaste: 0, unpack: 0, slim: 0, saveReady: 0, saveReadyMid: 0 };
    const wrap = (obj, fn, key) => {
      if (!obj || typeof obj[fn] !== 'function') return;
      const orig = obj[fn];
      obj[fn] = function (...args) { window.__m680[key]++; return orig.apply(this, args); };
    };
    wrap(PCP, 'careTaste', 'careTaste');
    wrap(PCP, 'unpack', 'unpack');
    wrap(PCP, 'slim', 'slim');
    window.addEventListener('pcp-save-ready', () => {
      window.__m680.saveReady++;
      const uid = real440.Game.S.team[1];
      const curLv = real440.Game.getMon(uid)?.level ?? 100;
      if (document.querySelector('[data-pcp=feed503]')?.textContent === '取消喂糖' && curLv < 100) window.__m680.saveReadyMid++;
    });
  });
  let cdp = null;
  if (opts.slowCpu && opts.engine === 'chromium') {
    cdp = await page.context().newCDPSession(page);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: opts.slowCpu });
  }
  return { page, errors, cdp };
}

async function dragMouse(page, fromLoc, toLoc, steps = 10) {
  const a = await fromLoc.boundingBox();
  const b = await toLoc.boundingBox();
  assert(a && b, 'drag source/target missing boundingBox');
  const x0 = a.x + a.width / 2, y0 = a.y + a.height / 2;
  const x1 = b.x + b.width / 2, y1 = b.y + b.height / 2;
  await page.mouse.move(x0, y0);
  await page.mouse.down();
  for (let i = 1; i <= steps; i++) {
    await page.mouse.move(x0 + (x1 - x0) * i / steps, y0 + (y1 - y0) * i / steps);
    await page.waitForTimeout(18);
  }
  await page.mouse.up();
}

async function dragTouch(page, cdp, fromLoc, toLoc, holdMs = 340, steps = 10) {
  const a = await fromLoc.boundingBox();
  const b = await toLoc.boundingBox();
  assert(a && b, 'touch drag source/target missing boundingBox');
  const x0 = Math.round(a.x + a.width / 2), y0 = Math.round(a.y + a.height / 2);
  const x1 = Math.round(b.x + b.width / 2), y1 = Math.round(b.y + b.height / 2);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: x0, y: y0, id: 1 }] });
  await page.waitForTimeout(holdMs);
  for (let i = 1; i <= steps; i++) {
    await cdp.send('Input.dispatchTouchEvent', {
      type: 'touchMove',
      touchPoints: [{ x: Math.round(x0 + (x1 - x0) * i / steps), y: Math.round(y0 + (y1 - y0) * i / steps), id: 1 }]
    });
    await page.waitForTimeout(18);
  }
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
}

// 1. Large-box feeding stress test (fmt:2 string UID, fmt:2 numeric UID, plain JSON)
async function testLargeBoxFeed(browser, engine) {
  for (const variant of [
    { label: 'fmt2-1400', plainJson: false, numericUids: false, slot1Lv: 50, slot1Rank: 4, slowCpu: 4 },
    { label: 'fmt2-numuid', plainJson: false, numericUids: true, slot1Lv: 78, slot1Rank: 3, slowCpu: 0 },
    { label: 'plain-1400', plainJson: true, numericUids: false, slot1Lv: 78, slot1Rank: 3, slowCpu: 0 }
  ]) {
    const { page, errors } = await bootRealPage(browser, { ...variant, engine, width: 390, height: 844 });
    try {
      await page.locator('#team-slots > .slot').nth(1).click();
      await page.waitForSelector('[data-pcp=feed503]:enabled');
      const stateBefore = await page.locator('[data-pcp=feed503]').getAttribute('data-state');
      assert.equal(stateBefore, 'feed', variant.label + ' pre-feed state');
      await page.evaluate(() => { window.__m680 = { careTaste: 0, unpack: 0, slim: 0, saveReady: 0, saveReadyMid: 0 }; window.__doses680 = []; });
      const t0 = Date.now();
      await page.locator('[data-pcp=feed503]').click();
      await page.waitForFunction(() => document.querySelector('[data-pcp=feed503]')?.textContent === '升阶', null, { timeout: 35000 });
      const elapsed = Date.now() - t0;
      const res = await page.evaluate(() => {
        const uid = real440.Game.S.team[1];
        const m = real440.Game.getMon(uid);
        return {
          lv: m.level,
          doses: window.__doses680.length,
          m680: { ...window.__m680 },
          btnState: document.querySelector('[data-pcp=feed503]')?.getAttribute('data-state'),
          illegalWrites: window.__illegalSaveWrites
        };
      });
      assert.equal(res.lv, 100, variant.label + ' did not reach Lv.100');
      assert.equal(res.btnState, 'rank', variant.label + ' post-feed button state');
      assert.equal(res.illegalWrites.length, 0, variant.label + ' illegal save writes: ' + JSON.stringify(res.illegalWrites));
      assert.equal(res.m680.careTaste, 0, variant.label + ' careTaste churn during feed: ' + JSON.stringify(res.m680));
      assert.equal(res.m680.saveReadyMid, 0, variant.label + ' mid-feed pcp-save-ready storm: ' + JSON.stringify(res.m680));
      assert(res.m680.saveReady <= 1, variant.label + ' excessive pcp-save-ready: ' + JSON.stringify(res.m680));
      // fastReceipt576 should avoid full unpack on >=95% of doses (only <=2 initial/finish parses allowed)
      const fullParseRatio = res.m680.unpack / Math.max(1, res.doses);
      assert(res.m680.unpack <= 3 && fullParseRatio <= 0.08, variant.label + ' fastReceipt missed: ' + JSON.stringify(res));
      assert.deepEqual(errors, [], variant.label + ' pageerrors');
      console.log(`PASS [${engine}] feed/${variant.label}: doses=${res.doses} ms=${elapsed} unpack=${res.m680.unpack} careTaste=${res.m680.careTaste} saveReady=${res.m680.saveReady}`);
    } finally { await page.close(); }
  }
}

// 2. Rank-up reliability + 3-viewport layout/visibility + edge cases + screenshots
async function testRankUpAndViewports(browser, engine) {
  for (const [width, height] of [[390, 844], [820, 1180], [1280, 800]]) {
    const { page, errors } = await bootRealPage(browser, { engine, width, height, boxCount: 200, slot1Lv: 78, slot1Rank: 3 });
    try {
      await page.locator('#team-slots > .slot').nth(1).click();
      await page.waitForSelector('[data-pcp=feed503]:enabled');
      await page.waitForTimeout(280);
      if (engine === 'chromium') {
        await page.screenshot({ path: path.join(shotDir, `${engine}-${width}x${height}-prefeed.png`) });
      }
      // Layout checks before feed
      const preGeom = await page.evaluate(() => {
        const btn = document.querySelector('[data-pcp=feed503]');
        const row = document.querySelector('[data-pcp=feed514]');
        const candies = document.querySelector('.dc-candies');
        const ws = document.querySelector('[data-pcp=workshop679]');
        const body = document.querySelector('.mon-modal .modal-body');
        const br = btn.getBoundingClientRect(), cr = candies.getBoundingClientRect();
        const wr = ws?.getBoundingClientRect(), mbr = body?.getBoundingClientRect();
        return {
          btnH: br.height, btnBottom: br.bottom, candiesTop: cr.top,
          rowOverflow: row.scrollWidth - row.clientWidth,
          wsTop: wr?.top ?? null, candiesBottom: cr.bottom,
          wsOverflow: ws ? ws.scrollWidth - ws.clientWidth : 0,
          mbHeight: mbr?.height ?? null, vh: window.innerHeight
        };
      });
      assert(preGeom.btnH >= 44, `${engine} ${width}x${height} feed503 height ${preGeom.btnH} < 44`);
      assert(preGeom.btnBottom <= preGeom.candiesTop + 1, `${engine} ${width}x${height} feed503 overlaps candies`);
      assert(preGeom.rowOverflow <= 1, `${engine} ${width}x${height} feed514 overflow ${preGeom.rowOverflow}`);
      assert(preGeom.wsOverflow <= 1, `${engine} ${width}x${height} workshop679 overflow ${preGeom.wsOverflow}`);
      if (preGeom.wsTop !== null) assert(preGeom.wsTop >= preGeom.candiesBottom - 1, `${engine} ${width}x${height} workshop overlaps candies`);
      if (preGeom.mbHeight !== null) assert(preGeom.mbHeight <= preGeom.vh + 2, `${engine} ${width}x${height} modal-body exceeds viewport: ${preGeom.mbHeight} > ${preGeom.vh}`);

      // Feed to Lv.100
      await page.locator('[data-pcp=feed503]').click();
      await page.waitForFunction(() => document.querySelector('[data-pcp=feed503]')?.textContent === '升阶', null, { timeout: 15000 });
      // On 1280x800: test TRUE 0ms click + double-click BEFORE the official 500ms interval mounts .rk-btn!
      if (width === 1280) {
        await page.locator('[data-pcp=feed503]').click();
        await page.waitForTimeout(20);
        await page.locator('[data-pcp=feed503]').click().catch(() => {});
        await page.waitForSelector('.rk-modal', { timeout: 5000 });
        await page.locator('.rk-modal button').first().click();
        await page.waitForFunction(() => !document.querySelector('.rk-modal'), null, { timeout: 4000 });
        if (!(await page.locator('.mon-modal .more-actions .rk-btn').count())) {
          await page.locator('#team-slots > .slot').nth(1).click();
          await page.waitForSelector('.mon-modal .more-actions .rk-btn:not(.disabled)', { timeout: 4000 });
          await page.waitForTimeout(260);
        }
      }
      // Wait for official 500ms interval to mount native .rk-btn and capture clean rank-ready screenshot
      await page.waitForSelector('.mon-modal .more-actions .rk-btn:not(.disabled)', { timeout: 4000 });
      await page.waitForTimeout(180);
      if (engine === 'chromium') {
        await page.screenshot({ path: path.join(shotDir, `${engine}-${width}x${height}-rankready.png`) });
      }
      const rkBtn = page.locator('.mon-modal .more-actions .rk-btn');
      await page.waitForFunction(() => {
        const b=document.querySelector('.mon-modal .more-actions .rk-btn')?.getBoundingClientRect();
        return b && b.top>=0 && b.bottom<=innerHeight;
      },null,{timeout:3000});
      const rkBox = await rkBtn.boundingBox();
      assert(rkBox && rkBox.width > 40 && rkBox.height > 24, `${engine} ${width}x${height} native .rk-btn missing/collapsed`);
      assert(rkBox.y >= 0 && rkBox.y + rkBox.height <= height + 2, `${engine} ${width}x${height} native .rk-btn outside viewport after scroll: ${JSON.stringify(rkBox)}`);
      await rkBtn.click();
      await page.waitForSelector('.rk-modal', { timeout: 4000 });

      // Test stale candy stock resilience on 820x1180: mutate candy count while Lv.100, plugin 升阶 still works!
      if (width === 820) {
        await page.locator('.rk-modal button').first().click();
        await page.waitForFunction(() => !document.querySelector('.rk-modal'), null, { timeout: 4000 });
        await page.evaluate(() => { real440.Game.S.items['exp-candy-s'] -= 5; real440.Game.save(); });
        await page.locator('[data-pcp=feed503]').click();
        await page.waitForSelector('.rk-modal', { timeout: 4000 });
      }
      assert.deepEqual(errors, [], `${engine} ${width}x${height} pageerrors`);
      console.log(`PASS [${engine}] rank+viewport ${width}x${height}: btnH=${Math.round(preGeom.btnH)} rkBtn=(${Math.round(rkBox.x)},${Math.round(rkBox.y)},${Math.round(rkBox.width)}x${Math.round(rkBox.height)})`);
    } finally { await page.close(); }
  }

  // Edge case A: Insufficient gems disables 升阶 with gem message
  {
    const { page, errors } = await bootRealPage(browser, { engine, width: 390, height: 844, boxCount: 40, slot1Lv: 100, slot1Rank: 3, noGems: true });
    try {
      await page.locator('#team-slots > .slot').nth(1).click();
      await page.waitForSelector('[data-pcp=feed503]');
      await page.waitForTimeout(700);
      const info = await page.evaluate(() => ({
        text: document.querySelector('[data-pcp=feed503]')?.textContent,
        disabled: document.querySelector('[data-pcp=feed503]')?.disabled,
        row: document.querySelector('[data-pcp=feed514]')?.innerText
      }));
      assert.equal(info.text, '升阶');
      assert.equal(info.disabled, true, 'insufficient gems must disable 升阶: ' + JSON.stringify(info));
      assert.match(info.row, /不足|石/, 'insufficient gems message: ' + info.row);
      assert.deepEqual(errors, []);
      console.log(`PASS [${engine}] edge/no-gems: disabled=${info.disabled}`);
    } finally { await page.close(); }
  }

  // Edge case B: Badge-capped mon (< Lv.100) cleanly disables with badge cap message
  {
    const { page, errors } = await bootRealPage(browser, { engine, width: 390, height: 844, boxCount: 40, slot1Lv: 67, slot1Rank: 2, badges: [], unlocked: 50, chapter: 10 });
    try {
      await page.locator('#team-slots > .slot').nth(1).click();
      await page.waitForSelector('[data-pcp=feed503]');
      await page.waitForTimeout(400);
      const info = await page.evaluate(() => ({
        disabled: document.querySelector('[data-pcp=feed503]')?.disabled,
        row: document.querySelector('[data-pcp=feed514]')?.innerText
      }));
      assert.equal(info.disabled, true, 'badge-capped mon must disable feed: ' + JSON.stringify(info));
      assert.match(info.row, /徽章上限|上限/, 'badge-cap reason: ' + info.row);
      assert.deepEqual(errors, []);
      console.log(`PASS [${engine}] edge/badge-cap: disabled=${info.disabled}`);
    } finally { await page.close(); }
  }
}

// 3. Post-feed & post-rank-up drag-and-drop matrix
async function testPostFeedDragMatrix(browser, engine) {
  // 3a. Immediate post-feed #team-slots reorder (both last-learner transition & remaining-learner, 4x slow CPU, mouse + touch)
  for (const cfg of [
    { label: 'last-learner-0ms-mouse', slot2Lv: 100, delayMs: 0, slowCpu: 4, touch: false },
    { label: '2-learners-0ms-mouse', slot2Lv: 70, delayMs: 0, slowCpu: 4, touch: false },
    ...(engine === 'chromium' ? [{ label: 'last-learner-0ms-touch', slot2Lv: 100, delayMs: 0, slowCpu: 4, touch: true }] : [])
  ]) {
    const { page, errors, cdp } = await bootRealPage(browser, {
      engine, width: 390, height: 844, boxCount: 600, slot1Lv: 82, slot1Rank: 3, slot2Lv: cfg.slot2Lv, slowCpu: cfg.slowCpu, hasTouch: cfg.touch
    });
    try {
      await page.locator('#team-slots > .slot').nth(1).click();
      await page.waitForSelector('[data-pcp=feed503]:enabled');
      await page.locator('[data-pcp=feed503]').click();
      await page.waitForFunction(() => document.querySelector('[data-pcp=feed503]')?.textContent === '升阶', null, { timeout: 25000 });
      await page.locator('.mon-modal .dc-x').click();
      if (cfg.delayMs) await page.waitForTimeout(cfg.delayMs);

      // Swap 1: drag newly fed slot 1 -> slot 0
      const tBefore = await page.evaluate(() => [...real440.Game.S.team]);
      if (cfg.touch) await dragTouch(page, cdp, page.locator('#team-slots > .slot').nth(1), page.locator('#team-slots > .slot').nth(0));
      else await dragMouse(page, page.locator('#team-slots > .slot').nth(1), page.locator('#team-slots > .slot').nth(0));
      await page.waitForTimeout(180);
      const tMid = await page.evaluate(() => ({
        team: [...real440.Game.S.team],
        dom: [...document.querySelectorAll('#team-slots > .slot')].map(el => el.dataset.uid),
        sorting: document.body.classList.contains('mon-sorting'),
        modalOpen: document.getElementById('modal-root').classList.contains('open'),
        slotY: Math.round(document.querySelector('#team-slots').getBoundingClientRect().y)
      }));
      assert.equal(tMid.team[0], tBefore[1], `${cfg.label} swap1 failed: ${JSON.stringify(tMid.team)} vs ${JSON.stringify(tBefore)}`);
      assert.deepEqual(tMid.dom, tMid.team, `${cfg.label} swap1 DOM/save mismatch`);
      assert.equal(tMid.sorting, false, `${cfg.label} body.mon-sorting stuck`);
      assert.equal(tMid.modalOpen, false, `${cfg.label} accidental modal open`);

      // Wait briefly and verify zero >12px fold-clear bounce across consecutive swap 2 (slot 0 -> slot 2)
      // Official slots use a 420 ms transform from the finger's lifted
      // position. Measure the grid itself while that animation is running.
      const y1 = tMid.slotY;
      await page.evaluate(() => {
        window.__dragBounce680 = 0;
        const s = document.querySelector('#team-slots');
        window.__yStart680 = s ? s.getBoundingClientRect().y : 0;
        window.__iv680 = setInterval(() => {
          const cur = s ? s.getBoundingClientRect().y : 0;
          window.__dragBounce680 = Math.max(window.__dragBounce680, Math.abs(cur - window.__yStart680));
        }, 16);
      });
      await page.waitForTimeout(60);
      if (cfg.touch) await dragTouch(page, cdp, page.locator('#team-slots > .slot').nth(0), page.locator('#team-slots > .slot').nth(2));
      else await dragMouse(page, page.locator('#team-slots > .slot').nth(0), page.locator('#team-slots > .slot').nth(2));
      const midDragBounce = await page.evaluate(() => { clearInterval(window.__iv680); return Math.round(window.__dragBounce680); });
      await page.waitForTimeout(260);
      const tAfter = await page.evaluate(() => ({
        team: [...real440.Game.S.team],
        dom: [...document.querySelectorAll('#team-slots > .slot')].map(el => el.dataset.uid),
        slotY: Math.round(document.querySelector('#team-slots').getBoundingClientRect().y),
        foldPresent: !!document.querySelector('[data-pcp=team-eta-fold]')
      }));
      assert.equal(tAfter.team[2], tMid.team[0], `${cfg.label} swap2 failed: ${JSON.stringify(tAfter.team)}`);
      assert.deepEqual(tAfter.dom, tAfter.team, `${cfg.label} swap2 DOM/save mismatch`);
      assert.equal(midDragBounce, 0, `${cfg.label} vertical shift during drag: ${midDragBounce}px`);
      assert(midDragBounce <= 12, cfg.label + ' grid moved during drag: ' + midDragBounce);
      assert.equal(tAfter.foldPresent, true, `${cfg.label} team-eta-fold vanished between swaps`);
      assert(Math.abs(tAfter.slotY - y1) <= 22, `${cfg.label} fold-clear bounce between swaps: y1=${y1} y2=${tAfter.slotY}`);
      if (engine === 'chromium' && cfg.label === 'last-learner-0ms-mouse') {
        await page.screenshot({ path: path.join(shotDir, `${engine}-390x844-team-after.png`) });
      }
      assert.deepEqual(errors, [], `${cfg.label} pageerrors`);
      console.log(`PASS [${engine}] drag/${cfg.label}: swap1+swap2 ok, dragShift=${midDragBounce}px, settleDelta=${Math.abs(tAfter.slotY - y1)}px`);
    } finally { await page.close(); }
  }

  // 3b. Full journey: feed -> 升阶 confirm -> close -> immediate drag reorder
  {
    const { page, errors } = await bootRealPage(browser, { engine, width: 390, height: 844, boxCount: 200, slot1Lv: 85, slot1Rank: 3, hasTouch: false });
    try {
      await page.locator('#team-slots > .slot').nth(1).click();
      await page.waitForSelector('[data-pcp=feed503]:enabled');
      await page.locator('[data-pcp=feed503]').click();
      await page.waitForFunction(() => document.querySelector('[data-pcp=feed503]')?.textContent === '升阶', null, { timeout: 15000 });
      await page.locator('[data-pcp=feed503]').click();
      await page.waitForSelector('.rk-modal', { timeout: 5000 });
      // Click confirm button inside .rk-modal (second button / primary)
      await page.locator('.rk-modal .btn-primary, .rk-modal button:last-of-type').first().click();
      await page.waitForFunction(() => real440.Game.getMon('m2a2b3c4d5').rank === 4, null, { timeout: 6000 });
      // Close any open modal
      await page.locator('.mon-modal .dc-x').click().catch(() => {});
      await page.waitForFunction(() => !document.getElementById('modal-root').classList.contains('open'), null, { timeout: 4000 });
      const before = await page.evaluate(() => [...real440.Game.S.team]);
      await dragMouse(page, page.locator('#team-slots > .slot').nth(1), page.locator('#team-slots > .slot').nth(0));
      await page.waitForTimeout(200);
      const after = await page.evaluate(() => [...real440.Game.S.team]);
      assert.equal(after[0], before[1], 'post-rank-up drag failed');
      assert.deepEqual(errors, []);
      console.log(`PASS [${engine}] drag/post-rank-up: rank=4 & reorder ok`);
    } finally { await page.close(); }
  }

  // 3c & 3d. #team-mini reorder + #pc-grid -> #team-slots drag in lite render mode
  {
    const { page, errors } = await bootRealPage(browser, { engine, width: 390, height: 844, boxCount: 120, lite: true, hasTouch: false });
    try {
      assert.equal(await page.evaluate(() => document.documentElement.hasAttribute('data-pcp-lite')), true, 'lite mode active');
      await page.evaluate(() => window.scrollTo(0, 520));
      await page.waitForTimeout(250);
      // #team-mini reorder (slot 0 -> slot 2)
      const bMini = await page.evaluate(() => [...real440.Game.S.team]);
      await dragMouse(page, page.locator('#team-mini > .slot').nth(0), page.locator('#team-mini > .slot').nth(2));
      await page.waitForTimeout(200);
      const aMini = await page.evaluate(() => [...real440.Game.S.team]);
      assert.equal(aMini[2], bMini[0], `${engine} #team-mini reorder failed`);

      // Pick a visible #pc-grid .pc-cell not obscured by HUD or bottom nav, and drag to #team-mini slot 5!
      const bPc = await page.evaluate(() => [...real440.Game.S.team]);
      const pickCellIdx = await page.evaluate(() => {
        const hud = document.querySelector('[data-pcp="hud"]')?.getBoundingClientRect();
        const mini = document.querySelector('#team-mini')?.getBoundingClientRect();
        const cells = [...document.querySelectorAll('#pc-grid .pc-cell')];
        for (let i = 0; i < cells.length; i++) {
          const r = cells[i].getBoundingClientRect();
          if (r.width < 20 || r.height < 20) continue;
          const cx = r.x + r.width / 2, cy = r.y + r.height / 2;
          if (cy < (mini ? mini.bottom + 30 : 160) || cy > window.innerHeight - 90) continue;
          if (hud && cx >= hud.left - 4 && cx <= hud.right + 4 && cy >= hud.top - 4 && cy <= hud.bottom + 4) continue;
          if (document.elementFromPoint(cx, cy)?.closest?.('.pc-cell') === cells[i]) return i;
        }
        return -1;
      });
      assert(pickCellIdx >= 0, `${engine} no unobstructed visible pc-cell found`);
      const pcCell = page.locator('#pc-grid .pc-cell').nth(pickCellIdx);
      const pcUid = await pcCell.getAttribute('data-uid');
      await dragMouse(page, pcCell, page.locator('#team-mini > .slot').nth(5));
      await page.waitForTimeout(200);
      const aPc = await page.evaluate(() => [...real440.Game.S.team]);
      assert.equal(aPc[5], pcUid, `${engine} lite pc->team-mini drag failed: ${aPc[5]} !== ${pcUid}`);
      assert.notEqual(aPc[5], bPc[5]);
      assert.deepEqual(errors, []);
      console.log(`PASS [${engine}] drag/lite-mini+pc-to-team: ok (cell#${pickCellIdx})`);
    } finally { await page.close(); }
  }

  // 3e. #screen-adventure #team-rail post-feed reorder
  {
    const { page, errors } = await bootRealPage(browser, { engine, width: 1280, height: 800, boxCount: 120, screen: 'screen-adventure', slot1Lv: 85, slot1Rank: 3, hasTouch: false });
    try {
      await page.waitForSelector('#team-rail .tr-row');
      await page.locator('#team-rail .tr-row').nth(1).click({ button: 'right' });
      await page.waitForSelector('[data-pcp=feed503]:enabled');
      await page.locator('[data-pcp=feed503]').click();
      await page.waitForFunction(() => document.querySelector('[data-pcp=feed503]')?.textContent === '升阶', null, { timeout: 15000 });
      await page.locator('.mon-modal .dc-x').click();
      await page.waitForFunction(() => !document.getElementById('modal-root').classList.contains('open'), null, { timeout: 4000 });
      const before = await page.evaluate(() => [...real440.Game.S.team]);
      await dragMouse(page, page.locator('#team-rail .tr-row').nth(1), page.locator('#team-rail .tr-row').nth(0));
      await page.waitForTimeout(200);
      const after = await page.evaluate(() => [...real440.Game.S.team]);
      assert.equal(after[0], before[1], `${engine} #team-rail post-feed drag failed`);
      assert.deepEqual(errors, []);
      console.log(`PASS [${engine}] drag/adventure-rail: ok`);
    } finally { await page.close(); }
  }
}

async function testRankRecovery(browser, engine) {
  for (const stalledRank of [true, false]) {
    const touch = engine === 'chromium';
    const { page, errors } = await bootRealPage(browser, { engine, width: 390, height: 844, boxCount: 200,
      slot1Lv: 85, slot1Rank: 3, hasTouch: touch, reward: true, stalledRank });
    try {
      const slots = page.locator('#team-slots > .slot');
      const before = await page.evaluate(() => [...real440.Game.S.team]);
      // A lost release leaves the official sorter holding the old card through rank-up.
      if (!stalledRank) await page.evaluate(() => {
        document.querySelectorAll('#team-slots > .slot')[1].addEventListener('pointerup', e => e.stopPropagation(), {once:true});
      });
      if (touch) await slots.nth(1).tap(); else await slots.nth(1).click();
      const feed = page.locator('[data-pcp=feed503]');
      await feed.click();
      await page.waitForFunction(() => document.querySelector('[data-pcp=feed503]')?.textContent === '升阶');
      if (stalledRank) {
        assert.equal(await page.locator('.rk-btn').count(), 0);
        await feed.click();
        await page.waitForSelector('.rk-btn:enabled', {timeout: 4000});
      }
      const rank = page.locator('.rk-btn');
      await rank.waitFor();
      await page.waitForFunction(() => {
        const b=document.querySelector('.rk-btn')?.getBoundingClientRect();
        return b && document.elementFromPoint(b.x+b.width/2,b.y+b.height/2)?.closest('.rk-btn');
      });
      assert.equal(await page.locator('.rk-modal').count(), 0);
      await rank.click();
      await page.locator('.rk-modal button.gold').last().click();
      await page.locator('.rk-ok').click();
      await page.locator('.mon-modal .dc-x').click();
      if (touch) await dragTouch(page, await page.context().newCDPSession(page), slots.nth(1), slots.nth(0));
      else await dragMouse(page, slots.nth(1), slots.nth(0));
      await page.waitForTimeout(300);
      const result = await page.evaluate(() => [real440.Game.S.team, [...document.querySelectorAll('#team-slots > .slot')].map(x=>x.dataset.uid),
        real440.Game.getMon('m2a2b3c4d5').rank, window.__illegalSaveWrites]);
      const expected = [before[1],before[0],...before.slice(2)];
      assert.deepEqual(result, [expected,expected,4,[]]);
      assert.deepEqual(errors, []);
      console.log('PASS',engine,stalledRank?'delayed rank':'lost release');
    } finally { await page.close(); }
  }
}

module.exports = { bootRealPage };
if (require.main === module) (async () => {
  const engines = process.env.ENGINE407 ? [process.env.ENGINE407] : ['chromium', 'firefox'];
  for (const engine of engines) {
    const browser = await play[engine].launch({ headless: true });
    try {
      await testRankRecovery(browser, engine);
      if (process.env.RANK_ONLY) continue;
      await testLargeBoxFeed(browser, engine);
      await testRankUpAndViewports(browser, engine);
      await testPostFeedDragMatrix(browser, engine);
    } finally {
      await browser.close();
    }
  }
  console.log('ALL FRONTEND E2E680 CHECKS PASSED (' + engines.join(', ') + ')');
})().catch(e => {
  console.error(e);
  process.exitCode = 1;
});
