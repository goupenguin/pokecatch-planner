'use strict';
// VX566 UI Architecture & 390px Mobile Polish Verification Suite
// Checks zero horizontal overflow across 320/390/820/1280px, single-row mobile header,
// Home Hero-first ordering (home105 above latest311), drawer-stack accessibility,
// single-row scrollable subtabs pill rail on mobile, and 40px touch targets on Endgame hub.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const pw = require(process.env.PCP_PLAYWRIGHT || 'playwright');

const engine = process.argv[2] || 'chromium';
const shotDir = process.env.PCP_UI566_SHOTS || '';

async function verifyViewport(browser, width, height) {
  const page = await browser.newPage({
    viewport: { width, height },
    hasTouch: width < 1000,
    timezoneId: 'Asia/Shanghai'
  });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.setDefaultTimeout(10000);

  const fixtureOrigin=browser.browserType().name()==='firefox'?await require('./static454.cjs')():'http://localhost';
  await page.route('**/*', r => {
    const u = new URL(r.request().url());
    const file = 'chrome' + u.pathname;
    if (u.origin === fixtureOrigin && /^\/(?:data\/)?[\w.-]+$/.test(u.pathname) && fs.existsSync(file)) {
      return r.fulfill({ path: file });
    }
    return r.abort();
  });

  await page.addInitScript(version => {
    const t = Date.parse('2026-12-26T14:00:00+08:00');
    Date.now = () => t + Math.floor(performance.now());
    const store = {};
    window.browser = {
      runtime: { id: 'offline', getURL: p => location.origin + '/' + p, getManifest: () => ({ version }), sendMessage: async () => ({}), onMessage: { addListener() {} } },
      storage: { local: { get: async () => store, set: async m => Object.assign(store, m), remove: async () => {} }, onChanged: { addListener() {} } }
    };
  }, require('../chrome/manifest.json').version);

  await page.goto(fixtureOrigin+'/planner.html');
  await page.waitForFunction(() => window.PCP_APP?.data()?.wild && PCP_APP.data().moves && PCP_APP.data().endgame565);

  await page.evaluate(() => {
    const day = PCP.ugDate();
    const mons = Array.from({ length: 18 }, (_, i) => ({
      uid: 'm' + (i + 1),
      id: [717, 384, 483, 48701, 250, 382, 644, 150, 6, 9, 3, 149, 248, 376, 445, 635, 706, 94][i],
      level: i < 4 ? 100 : 88, rank: i < 4 ? 5 : 4, shiny: i % 2 === 0,
      taste: i < 2 ? { h: 'atk', up: { spa: 25 }, sw: {}, n: 25 } : { h: 'atk', up: { def: 9.0377 }, sw: {}, n: 0 }
    }));
    const raw = {
      trainer: { id: 566, since: 1700000000000 },
      adv: { chapter: 83, unlocked: 101, badges: ['Maître', 'Maître Johto', 'Maître Hoenn', 'Maître Sinnoh', 'Maître Unys', 'Maître Kalos'] },
      mons, team: mons.slice(0, 6).map(m => m.uid),
      dex: Object.fromEntries(mons.map(m => [m.id, { caught: 1, shiny: m.shiny }])),
      items: { 'rare-candy': 30, 'exp-candy-xl': 80, 'taste-dry': 40, 'taste-spicy': 25, 'mystery-candy': 8 },
      candy: { played: day, runs: 1 }, bloc: { played: day, runs: 1 },
      under: { day, extra: 0, sent: 5, used: {}, slots: [], next: ['flooded', 'dark'] },
      updatedAt: Date.now()
    };
    const s = PCP.slim(raw);
    s.program8 = { day, candy: 'ghost', bloc: { boss: 71 }, mega: 73821 };
    PCP_APP.setSnap(s, 'local');
  });

  await page.locator('.home105').waitFor();

  // 1. Home: zero horizontal overflow, Hero-first above latest311, single-row header on <=560px
  const homeCheck = await page.evaluate(() => {
    const hdr = document.querySelector('header');
    const hero = document.querySelector('.home105');
    const latest = document.querySelector('details[data-fold=latest311]');
    const stack = document.querySelector('.drawer-stack');
    const todo = document.querySelector('[data-fold=todo164]');
    const goals = document.querySelector('[data-fold=goals164]');
    return {
      overflow: document.documentElement.scrollWidth - window.innerWidth,
      hdrH: hdr ? Math.round(hdr.getBoundingClientRect().height) : 0,
      heroTop: hero ? Math.round(hero.getBoundingClientRect().top) : -1,
      latestTop: latest ? Math.round(latest.getBoundingClientRect().top) : -1,
      hasStack: !!stack,
      hasTodo: !!todo,
      hasGoals: !!goals
    };
  });
  assert.ok(homeCheck.overflow <= 1, `Home horizontal overflow at ${width}: ${homeCheck.overflow}`);
  assert.ok(homeCheck.heroTop >= 0 && homeCheck.latestTop > homeCheck.heroTop,
    `home105 (${homeCheck.heroTop}) must render above latest311 (${homeCheck.latestTop})`);
  assert.ok(homeCheck.hasStack && homeCheck.hasTodo && homeCheck.hasGoals, 'Home drawer-stack, todo164, goals164 present');
  if (width <= 560) {
    assert.ok(homeCheck.hdrH <= 56, `Mobile single-row header height at ${width}px must be <=56px, got ${homeCheck.hdrH}px`);
  }
  if (shotDir && engine === 'chromium' && (width === 390 || width === 1280)) {
    fs.mkdirSync(shotDir, { recursive: true });
    await page.screenshot({ path: path.join(shotDir, `home-${width}.png`) });
  }

  // 2. Subtabs pill rail on mobile (navigate to a group with subtabs, e.g., Boss / Wild / Train)
  for (const tabBtn of ['[data-t=wild]', '[data-t=boss]', '[data-t=ug]', '[data-t=train]']) {
    const loc = page.locator('#tabs ' + tabBtn).first();
    if (await loc.count()) {
      await loc.click();
      await page.waitForTimeout(120);
      const ov = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      assert.ok(ov <= 1, `Overflow on ${tabBtn} at ${width}px: ${ov}`);
      if (width <= 620) {
        const subH = await page.evaluate(() => {
          const el = document.querySelector('#tabs .subtabs[data-group86]');
          return el && el.children.length ? Math.round(el.getBoundingClientRect().height) : 0;
        });
        if (subH > 0) assert.ok(subH <= 56, `Mobile subtabs pill rail at ${width}px should be single-row <=56px, got ${subH}px`);
      }
    }
  }

  // 3. Endgame hub touch targets & zero overflow
  const egHostCheck = await page.evaluate(() => {
    const host = document.createElement('section');
    host.className = 'card';
    document.getElementById('main').prepend(host);
    PCEndgameView565.render(host, PCP_APP.snap ? PCP_APP.snap() : null, PCP_APP.data(), { jump() {} });
    const btns = [...host.querySelectorAll('.eg565-tabs > button')];
    const minH = btns.length ? Math.min(...btns.map(b => Math.round(b.getBoundingClientRect().height))) : 0;
    const cssMinH = btns.length ? Math.min(...btns.map(b => parseFloat(getComputedStyle(b).minHeight) || 0)) : 0;
    return {
      hasStyle: !!document.getElementById('pcp-eg565-style'),
      btnCount: btns.length,
      minH,
      cssMinH,
      overflow: host.scrollWidth - host.clientWidth
    };
  });
  assert.ok(egHostCheck.hasStyle, 'endgame scoped style injected');
  if (egHostCheck.btnCount > 0) {
    assert.ok(egHostCheck.cssMinH >= 40, `Endgame tab CSS min-height >=40px, got ${egHostCheck.cssMinH}px`);
    assert.ok(egHostCheck.minH >= (width <= 360 ? 35 : 40), `Endgame tab touch target at ${width}px, got ${egHostCheck.minH}px`);
    assert.ok(egHostCheck.overflow <= 1, `Endgame host overflow at ${width}: ${egHostCheck.overflow}`);
  }
  if (shotDir && engine === 'chromium' && width === 390) {
    await page.screenshot({ path: path.join(shotDir, `endgame-${width}.png`) });
  }

  assert.deepEqual(errors, [], `Page errors at ${width}x${height}: ${errors.join('; ')}`);
  console.log(`PASS ui566 ${engine} ${width}x${height} hdr=${homeCheck.hdrH}px hero=${homeCheck.heroTop}<latest=${homeCheck.latestTop} ov=${homeCheck.overflow}`);
  await page.close();
}

(async () => {
  const browser = await pw[engine].launch({ headless: true });
  try {
    for (const [w, h] of [[320, 844], [390, 844], [820, 1180], [1280, 800]]) {
      await verifyViewport(browser, w, h);
    }
  } finally {
    await browser.close();
  }
})().catch(e => { console.error(e); process.exitCode = 1; });
