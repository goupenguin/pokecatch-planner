'use strict';
// VX578: Dual-browser (Chromium + Firefox) anti-flicker & UI stability verification
// across 390x844, 820x1180, 1280x800 viewports.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const play = require(process.env.PCP_PLAYWRIGHT || 'playwright');

const engines = process.argv[2] ? [process.argv[2]] : ['chromium', 'firefox'];
const viewports = [[390, 844], [820, 1180], [1280, 800]];

async function testPlannerStability(browser, engine, [width, height]) {
  const page = await browser.newPage({ viewport: { width, height }, hasTouch: width < 900 });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.setDefaultTimeout(12000);
  try {
    await page.route('**/*', r => {
      const u = new URL(r.request().url());
      const file = 'chrome' + u.pathname;
      if (u.origin !== 'http://localhost' || !/^\/[\w./-]+$/.test(u.pathname) || !fs.existsSync(file) || !fs.statSync(file).isFile()) return r.abort();
      return r.fulfill({ path: file });
    });
    await page.addInitScript(version => {
      const memory = {};
      window.__pcpStore578 = memory;
      window.browser = {
        runtime: { id: 'sim578', getURL: x => location.origin + '/' + x, getManifest: () => ({ version }), sendMessage: async () => ({}), onMessage: { addListener() {} } },
        storage: {
          local: {
            get: async k => {
              if (k == null) return { ...memory };
              const ks = Array.isArray(k) ? k : typeof k === 'string' ? [k] : Object.keys(k);
              return Object.fromEntries(ks.map(key => [key, memory[key]]));
            },
            set: async o => Object.assign(memory, o),
            remove: async () => {}
          },
          onChanged: { addListener() {} }
        }
      };
    }, require('../chrome/manifest.json').version);

    await page.goto('http://localhost/planner.html');
    await page.waitForFunction(() => window.PCP_APP?.data()?.endgame565);

    // Build realistic snapshot and feed via setSnap
    const res = await page.evaluate(async () => {
      const day = PCP.ugDate();
      const now = Date.now();
      const makeSnap = step => {
        const s = PCP.slim({
          trainer: { id: 88, since: 123 },
          adv: { chapter: 83, unlocked: 101, badges: ['Maître', 'Maître Johto', 'Maître Hoenn', 'Maître Sinnoh', 'Maître Unys', 'Maître Kalos'], nodes: [{ name: 'Grotte Cyclopéenne', type: 'wild' }], node: 0 },
          mons: [6, 150, 384, 483, 716, 445, 248, 376].map((id, i) => ({ uid: i + 1, id, level: i === 0 ? 100 : 85, rank: i === 0 ? 5 : 2, shiny: i < 2 })),
          team: [1, 2, 3, 4, 5, 6],
          stats: { battles: 100 + step },
          money: 50000 + step * 1000,
          wildN: 500 + step,
          eggs: [{ uid: 'e1', hatchAt: now + 18 * 60000 }],
          under: { day, extra: 2, sent: 3, best: 180, slots: [{ bay: 0, theme: 'flooded', mons: [4, 5, 6], start: now - 60000, end: now + 3600000 }] },
          items: { 'rare-candy': 40, 'exp-candy-big': 20 }
        });
        s._calcSig = 'stable-calc-578';
        s._sig = 'sig-step-' + step;
        s.readAt = now + step * 1000;
        return s;
      };

      const sleep = ms => new Promise(r => setTimeout(r, ms));
      PCP_APP.setSnap(makeSnap(0), 'init');
      await sleep(80);

      // 1. Home tab: 10 rapid live save ticks -> cockpit570 & dashboard stay mounted without full rebuild
      const ckBefore = document.querySelector('[data-cockpit570]');
      const dashBefore = document.querySelector('.dashboard');
      assertOk(ckBefore && dashBefore, 'home cockpit & dashboard mounted');
      let homeDetached = 0;
      for (let i = 1; i <= 10; i++) {
        PCP_APP.setSnap(makeSnap(i), 'live572');
        await sleep(15);
        if (!ckBefore.isConnected || !dashBefore.isConnected) homeDetached++;
      }

      // 2. Box tab: open via lv group -> box sub-tab (or dex), open [data-box-care], send 6 live battle saves -> stays open!
      for (const g of ['lv', 'dex', 'home']) {
        document.querySelector('#tabs button[data-t="' + g + '"]')?.click();
        await sleep(40);
        const bx = document.querySelector('#tabs [data-t="box"]');
        if (bx) { bx.click(); break; }
      }
      await sleep(80);
      const care = document.querySelector('details[data-box-care]');
      assertOk(care, 'box care details present');
      care.open = true;
      const qInput = document.querySelector('#q');
      qInput.focus();
      for (let i = 11; i <= 16; i++) {
        PCP_APP.setSnap(makeSnap(i), 'live572');
        await sleep(15);
      }
      const boxCareStillOpen = !!document.querySelector(`details[data-box-care="${care.dataset.boxCare}"]`)?.open;
      const boxInputKept = document.querySelector('#q') === qInput;

      // 3. Settings Quick Hub: clicking render mode persists pcpRender74 to storage.local
      document.querySelector('[data-t="rem"]').click();
      await sleep(80);
      const liteBtn = document.querySelector('[data-s570-render="lite"]');
      assertOk(liteBtn, 'settings render mode button present');
      liteBtn.click();
      await sleep(50);
      const savedRender = window.__pcpStore578.pcpRender74;

      // 4. Endgame tab: repeated renders do not wipe DOM or collapse open details
      document.querySelector('[data-t="lv"]').click();
      await sleep(80);
      const egBtn = document.querySelector('[data-lv-view="endgame"]');
      if (egBtn) { egBtn.click(); await sleep(80); }
      const egCard = document.querySelector('#endgame565-card');
      const heroBefore = egCard?.firstElementChild;
      for (let i = 17; i <= 20; i++) {
        PCP_APP.setSnap(makeSnap(i), 'live572');
        await sleep(15);
      }
      const egHeroKept = !!heroBefore && heroBefore.isConnected;

      return { homeDetached, boxCareStillOpen, boxInputKept, savedRender, egHeroKept };

      function assertOk(cond, msg) { if (!cond) throw Error(msg); }
    });

    assert.equal(res.homeDetached, 0, `${engine} ${width}x${height} home cards detached`);
    assert.equal(res.boxCareStillOpen, true, `${engine} ${width}x${height} box care collapsed on live save`);
    assert.equal(res.boxInputKept, true, `${engine} ${width}x${height} box search input rebuilt`);
    assert.equal(res.savedRender, 'lite', `${engine} ${width}x${height} render mode synced to storage.local`);
    assert.equal(res.egHeroKept, true, `${engine} ${width}x${height} endgame hero rebuilt on live save`);
    assert.deepEqual(errors, [], `${engine} ${width}x${height} page errors: ${errors.join('; ')}`);
    console.log(`PASS vx578-flicker planner ${engine} ${width}x${height}`);
  } finally {
    await page.close();
  }
}

async function testNativeWildGridReuse(browser, engine) {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.setDefaultTimeout(12000);
  try {
    await page.route('**/*', r => {
      const p = new URL(r.request().url()).pathname;
      if (p === '/') return r.fulfill({ contentType: 'text/html', body: '<!doctype html><html><body><div id="screen-adventure" class="active"></div><div id="modal-root"></div></body></html>' });
      if (/^\/(?:data\/)?[\w.-]+\.(js|css|json)$/.test(p) && fs.existsSync('chrome' + p)) return r.fulfill({ path: 'chrome' + p });
      return r.abort();
    });
    await page.goto('http://127.0.0.1/');
    await page.evaluate(() => {
      const store = {};
      window.browser = {
        runtime: { id: 'sim578', getURL: x => location.origin + '/' + x, getManifest: () => ({ version: '5.3.1' }), sendMessage: async () => ({}), onMessage: { addListener() {} } },
        storage: { local: { get: async () => ({ ...store }), set: async o => Object.assign(store, o), remove: async () => {} }, onChanged: { addListener() {} } }
      };
      const s = { trainer: { id: 5, since: 9 }, adv: { chapter: 0, unlocked: 10, badges: {}, nodes: [{ name: 'R1', type: 'wild' }], node: 0 }, mons: [{ uid: 1, id: 25, level: 50, rank: 0 }], team: [1], stats: { battles: 1 }, wildN: 1 };
      localStorage.setItem('gachamon-save-v1', JSON.stringify(s));
    });
    for (const f of require('../chrome/manifest.json').content_scripts[0].js) {
      await page.addScriptTag({ path: 'chrome/' + f });
    }
    await page.waitForFunction(() => typeof window.__pcpPaintWildGrid === 'function');
    const reused = await page.evaluate(() => {
      const line = document.createElement('div');
      line.setAttribute('data-pcp', 'minbar');
      const foot = document.createElement('div');
      foot.setAttribute('data-pcp', 'foot');
      line.append(foot);
      document.body.append(line);
      window.__pcpWild = { up: [{ step: 1, id: 25, shiny: false }, { step: 2, id: 133, shiny: true }, { step: 3, id: 150, shiny: false }] };
      window.__pcpPaintWildGrid(line);
      const grid = line.querySelector('[data-pcp=wgrid]');
      const firstSpan = grid.children[0], firstImg = firstSpan.querySelector('img');
      for (let k = 1; k <= 10; k++) {
        window.__pcpWild = { up: [{ step: 1, id: 25 + k, shiny: k % 2 === 0 }, { step: 2, id: 133, shiny: true }, { step: 3, id: 150, shiny: false }] };
        window.__pcpPaintWildGrid(line);
      }
      return { sameSpan: grid.children[0] === firstSpan, sameImg: grid.children[0].querySelector('img') === firstImg, count: grid.children.length };
    });
    assert.equal(reused.sameSpan, true, 'wgrid cell span must be reused in-place');
    assert.equal(reused.sameImg, true, 'wgrid img node must be reused in-place');
    assert.equal(reused.count, 3);
    assert.deepEqual(errors, [], `${engine} native errors: ${errors.join('; ')}`);
    console.log(`PASS vx578-flicker native wgrid reuse ${engine}`);
  } finally {
    await page.close();
  }
}

(async () => {
  for (const engine of engines) {
    const browser = await play[engine].launch({ headless: true });
    try {
      for (const vp of viewports) await testPlannerStability(browser, engine, vp);
      await testNativeWildGridReuse(browser, engine);
    } finally {
      await browser.close();
    }
  }
})().catch(e => { console.error(e); process.exitCode = 1; });
