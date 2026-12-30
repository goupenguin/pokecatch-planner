'use strict';
// PLAN679 dual-browser (Chromium + Firefox) x 3-viewport (390x844, 820x1180, 1280x800) UI verification:
// 1. Native .mon-card pixel-art [data-pcp="workshop679"] below .dc-candies (zero overlap with [data-pcp="feed503"], strict 涩=spa/dry mapping, evo/taste button triggers, 0 save writes).
// 2. Native #screen-team [data-pcp="pc-quick679"] quick-filter capsules, tray search driving #pc-search, opt-in [data-pcp-taste679] badges.
// 3. Planner panel: wild [data-pcp="living-shiny679"] goal switch & filter sync, trade [data-pcp="trade-rev679"] reverse 120-min matcher, dex & box move search ("暗黑洞") + family search ("小火龙") + family sort.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const os = require('node:os');
const path = require('node:path');

function loadPlaywright() {
  const candidates = [
    process.env.PCP_PLAYWRIGHT,
    path.join(os.homedir(), 'Documents/MI3-Pack-Trial/node_modules/playwright'),
    path.join(os.homedir(), 'mikemeng-live272/node_modules/playwright'),
    path.join(os.homedir(), '.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright')
  ].filter(Boolean);
  for (const p of candidates) {
    try { return require(p); } catch (_) {}
  }
  return require('playwright');
}

const pw = loadPlaywright();
const root = path.resolve(process.env.CHROME515 || path.resolve(__dirname, '../chrome'));
const distDir = path.resolve(__dirname, '../dist');
fs.mkdirSync(distDir, { recursive: true });

function startChromeStaticServer() {
  const mime = { '.html': 'text/html; charset=utf-8', '.js': 'application/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.woff2': 'font/woff2', '.png': 'image/png' };
  const srv = http.createServer((req, res) => {
    const p = decodeURIComponent(new URL(req.url, 'http://127.0.0.1').pathname);
    const rel = p === '/' ? '/planner.html' : p;
    const fp = path.resolve(root, '.' + rel);
    if (!fp.startsWith(root) || !fs.existsSync(fp) || fs.statSync(fp).isDirectory()) {
      res.writeHead(404); return res.end();
    }
    res.writeHead(200, { 'Content-Type': mime[path.extname(fp)] || 'application/octet-stream' });
    res.end(fs.readFileSync(fp));
  });
  return new Promise(resolve => srv.listen(0, '127.0.0.1', () => resolve(srv)));
}

const PNG_1X1 = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+ip1sAAAAASUVORK5CYII=', 'base64');

async function verifyNativeOnViewport(browser, engine, width, height) {
  const page = await browser.newPage({ viewport: { width, height }, hasTouch: width <= 820 });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  try {
    await page.route('**/*', r => {
      const u = new URL(r.request().url());
      if (u.pathname === '/') {
        return r.fulfill({ contentType: 'text/html; charset=utf-8', body: '<!doctype html><html lang="zh-Hans"><head><meta charset="utf-8"></head><body><main id="app"></main></body></html>' });
      }
      if (/^\/(?:data\/)?[\w.-]+\.(js|css|json)$/.test(u.pathname) && fs.existsSync(path.join(root, u.pathname))) {
        return r.fulfill({ path: path.join(root, u.pathname) });
      }
      if (/\.(?:png|gif|webp)$/.test(u.pathname)) {
        return r.fulfill({ contentType: 'image/png', body: PNG_1X1 });
      }
      return r.abort();
    });
    await page.goto('https://pokecatch-online.app/', { waitUntil: 'domcontentloaded' });
    await page.evaluate(() => {
      const sub = [], store = {};
      window.browser = {
        runtime: { id: 'plan680-sim', getURL: x => location.origin + '/' + x, getManifest: () => ({ version: '6.5.33' }), sendMessage: async () => ({}), onMessage: { addListener() {} }, onConnect: { addListener() {} } },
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
      localStorage.setItem('pokecatch.dayfile', JSON.stringify({ v: 1, day, candy: { day, type: 'steel' }, bloc: { day, boss: 71, taste: 'atk' } }));
      localStorage.setItem('pcpHudMini', '1');
      const save = {
        trainer: { id: 679, since: 1700000000, name: 'Test679' },
        adv: { chapter: 81, unlocked: 101, badges: ['Maître Hoenn', 'Maître Kalos'], nodes: [{ name: 'Route 1', type: 'wild' }], node: 0 },
        travelTo: ['johto', 'hoenn', 'sinnoh', 'unova', 'kalos'],
        candyRare: true, candyBig: true,
        items: { 'exp-candy-s': 50, 'exp-candy-m': 40, 'exp-candy-xl': 30, 'exp-candy-big': 20, 'rare-candy': 40, 'taste-dry': 18, 'taste-spicy': 9, 'mystery-candy': 12 },
        under: { day, extra: 0, best: 150, used: {}, sent: 0, next: ['flooded'], slots: [], gems: { 'psychic:3': 8, 'grass:1': 5, 'poison:1': 5 } },
        dex: { 1: { caught: 3, shiny: 1 }, 25: { caught: 2, shiny: 1 }, 26: { caught: 1, shiny: 1 }, 150: { caught: 2, shiny: 1 }, 383: { caught: 1, shiny: 1 } },
        team: [101, 102],
        mons: [
          // 101: Mewtwo Lv100 R3 shiny (can rank up R3->R4 using 4 psychic:3 gems; recommended spa=涩, currently 10/25)
          { uid: 101, id: 150, level: 100, xp: 0, rank: 3, shiny: true, taste: { h: 'atk', up: { spa: 10 }, sw: {}, n: 10 } },
          // 102: Groudon Lv88 R5 shiny (5阶缺口味 + 有阶未满)
          { uid: 102, id: 383, level: 88, xp: 0, rank: 5, shiny: true, taste: { h: 'spa', up: { atk: 12 }, sw: {}, n: 12 } },
          // 103 & 104: 2x Shiny Bulbasaur Lv20 R0 (1 keeper, 1 surplus shiny!)
          { uid: 103, id: 1, level: 20, xp: 500, rank: 0, shiny: true, iv: 0.8, taste: null },
          { uid: 104, id: 1, level: 16, xp: 200, rank: 0, shiny: true, iv: 0.5, taste: null }
        ]
      };
      localStorage.setItem('gachamon-save-v1', JSON.stringify(save));
      window.__initSaveRaw679 = localStorage.getItem('gachamon-save-v1');
      window.__clicks679 = { evo: 0, taste: 0, rank: 0 };

      document.body.innerHTML = `
        <style>
          *{box-sizing:border-box}
          body{margin:0;background:#0f172a;color:#e2e8f0;font:14px system-ui,sans-serif}
          .screen{display:none;max-width:740px;margin:0 auto;padding:8px}
          .screen.active{display:block}
          .map-head{display:flex;align-items:center;gap:8px;padding:6px 8px;background:#1e293b;border-radius:10px}
          #team-slots{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;margin:8px 0}
          .slot{min-height:48px;padding:6px;border-radius:8px;background:#1e293b;border:1px solid #334155}
          .pc-sticky{background:#0f172a;padding:4px 0}
          .pc-filters{display:flex;gap:6px;align-items:center}
          #pc-search{flex:1;min-width:0;height:34px;padding:0 10px;border-radius:8px;border:1px solid #334155;background:#1e293b;color:#fff}
          #pc-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(84px,1fr));gap:6px;margin-top:6px}
          .pc-cell{min-height:58px;padding:6px;border-radius:8px;background:#1e293b;border:1px solid #334155;font-size:12px}
          #modal-root{display:none;position:fixed;inset:0;z-index:80;background:rgba(0,0,0,.65);align-items:center;justify-content:center;padding:8px}
          #modal-root.open{display:flex}
          .mon-modal{width:min(100%,420px);max-height:94vh;overflow-y:auto;background:#1a2138;border:2px solid #eab308;border-radius:12px;padding:10px}
          .dc-head{display:flex;align-items:center;gap:6px}
          .dc-head h2{margin:0;font-size:18px}
          .dc-hero{display:flex;align-items:center;gap:8px;margin:6px 0}
          .dc-facts{display:flex;gap:10px;margin:6px 0}
          .gt-tile{padding:4px 8px;border-radius:6px;background:#263252;cursor:pointer}
          .dc-candies{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:4px;margin-top:6px}
          .dc-candy{padding:4px 2px;border-radius:6px;background:#25304d;color:#fff;border:1px solid #3b4b75;font-size:11px}
        </style>
        <nav id="tabs"><button data-screen="adventure">冒险</button><button data-screen="team" class="on">队伍</button><button data-screen="friends">好友</button></nav>
        <section id="screen-adventure" class="screen"></section>
        <section id="screen-team" class="screen active">
          <div class="map-region team-panel">
            <div class="map-head"><h2>队伍</h2><div id="team-sets"></div><div id="team-sum"><span class="team-avg">Lv.94</span></div></div>
            <div id="team-slots">
              <div class="slot filled" data-uid="101"><div class="name">超梦</div></div>
              <div class="slot filled" data-uid="102"><div class="name">固拉多</div></div>
            </div>
          </div>
          <div class="pc-sticky">
            <div class="pc-filters">
              <input type="search" id="pc-search" placeholder="搜索宝可梦…">
              <button id="pc-shiny">✨</button><button id="pc-fav">★</button>
            </div>
          </div>
          <div id="pc-grid"></div>
        </section>
        <div id="modal-root"></div>
      `;
      const names = { 150: '超梦', 383: '固拉多', 1: '妙蛙种子' };
      const renderPc = () => {
        const q = (document.getElementById('pc-search').value || '').trim();
        const rows = save.mons.filter(m => !q || names[m.id].includes(q));
        document.getElementById('pc-grid').innerHTML = rows.map(m =>
          `<div class="pc-cell" data-uid="${m.uid}">✨${names[m.id]} Lv.${m.level}</div>`
        ).join('');
      };
      document.getElementById('pc-search').addEventListener('input', renderPc);
      renderPc();

      window.openMon679 = (uid) => {
        const m = save.mons.find(x => x.uid === uid);
        const rk = ['', 'I', 'II', 'III', 'IV', 'V'][m.rank] || '';
        const root = document.getElementById('modal-root');
        root.className = 'open';
        const isBulb = m.id === 1;
        root.innerHTML = `<div class="modal mon-modal"><div class="mon-card" data-uid="${m.uid}">
          <div class="dc-head"><h2>${names[m.id]}</h2><span class="shiny-mk">✨</span></div>
          <div class="dc-hero"><img class="art" src="/assets/pokemon/shiny/${m.id}.png">${rk ? `<span class="rk-n">${rk}</span>` : ''}</div>
          <div class="dc-facts"><span class="lvl">Lv.${m.level}</span><div class="gt-tile" data-gt="open">口味</div></div>
          <div class="more-actions">
            ${isBulb ? '<button class="evo-btn" title="进化为 妙蛙草">进化</button>' : ''}
            ${m.level === 100 && m.rank < 5 ? '<button class="rk-btn">升阶</button>' : ''}
          </div>
          <div class="dc-sec dc-xp">
            <div class="xpbar"><span>${m.level === 100 ? 'MAX' : '200 / 1,500'}</span></div>
            <div class="dc-candies">
              <button class="dc-candy"><img src="/items/exp-candy-s.png"><i>50</i></button>
              <button class="dc-candy"><img src="/items/exp-candy-m.png"><i>40</i></button>
              <button class="dc-candy"><img src="/items/exp-candy-xl.png"><i>30</i></button>
              <button class="dc-candy"><img src="/items/exp-candy-big.png"><i>20</i></button>
              <button class="dc-candy"><img src="/items/rare-candy.png"><i>40</i></button>
              <button class="dc-candy dc-candy-max">最大</button>
            </div>
          </div>
        </div></div>`;
        root.querySelector('.evo-btn')?.addEventListener('click', () => { window.__clicks679.evo++; });
        root.querySelector('.rk-btn')?.addEventListener('click', () => { window.__clicks679.rank++; });
        root.querySelector('.gt-tile')?.addEventListener('click', () => { window.__clicks679.taste++; });
      };
      window.closeMon679 = () => {
        const root = document.getElementById('modal-root');
        root.className = ''; root.replaceChildren();
      };
    });

    const scripts = JSON.parse(fs.readFileSync(path.join(root, 'manifest.json'), 'utf8')).content_scripts[0].js;
    for (const f of scripts) await page.addScriptTag({ path: path.join(root, f) });
    await page.waitForSelector('[data-pcp="pc-quick679"]');
    await page.waitForFunction(() => document.querySelector('[data-pcp="pc-quick679"]')?.textContent.includes('可升阶'));

    // Verify native #screen-team quick filter capsules & taste badges
    const qBar = page.locator('[data-pcp="pc-quick679"]');
    const qText = await qBar.innerText();
    assert.match(qText, /可升阶\s*1/, 'Mewtwo Lv100 R3 with 8 psychic gems is counted in 可升阶 1');
    assert.match(qText, /5阶缺口味\s*1/, 'Groudon R5 12/25 spicy is counted in 5阶缺口味 1');
    assert.match(qText, /多余闪\s*1/, '2nd shiny Bulbasaur is counted in 多余闪 1');
    const qBox = await qBar.boundingBox();
    assert.ok(qBox.x >= 0 && qBox.x + qBox.width <= width + 1, 'pc-quick679 fits viewport width');
    assert.ok(await qBar.evaluate(e => e.scrollWidth <= e.clientWidth + 1), 'pc-quick679 has zero horizontal overflow');

    // Toggle 口味标 ON -> verify visible cells get [data-pcp-taste679]
    await qBar.locator('[data-qtab679="tb"]').click();
    await page.waitForSelector('#pc-grid [data-pcp-taste679]');
    const tbTexts = await page.locator('#pc-grid [data-pcp-taste679]').allTextContents();
    assert.ok(tbTexts.some(t => t.includes('涩10/25')), 'Mewtwo taste badge strictly shows +涩10/25');
    assert.ok(tbTexts.some(t => t.includes('辣12/25')), 'Groudon taste badge strictly shows +辣12/25');

    // Open 可升阶 tray & click Mewtwo chip -> #pc-search filters to 超梦 and highlights [data-pcp-pick679="1"]
    await qBar.locator('[data-qtab679="rankup"]').click();
    await qBar.locator('[data-quid679="101"]').click();
    assert.equal(await page.locator('#pc-search').inputValue(), '超梦');
    assert.equal(await page.locator('#pc-grid .pc-cell[data-uid="101"]').getAttribute('data-pcp-pick679'), '1');
    await page.screenshot({ path: path.join(distDir, `plan679-team-${engine}-${width}.png`) });

    // Clear filter and toggle 口味标 OFF -> clean DOM
    await qBar.locator('[data-qtab679="clear"]').click();
    assert.equal(await page.locator('#pc-search').inputValue(), '');
    await qBar.locator('[data-qtab679="tb"]').click();
    // GRID701 applies the saved preference on the next layout frame.
    await page.locator('#pc-grid [data-pcp-taste679]').first().waitFor({state:'detached',timeout:2000});
    assert.equal(await page.locator('#pc-grid [data-pcp-taste679]').count(), 0);

    // Open Mewtwo detail card -> verify [data-pcp="workshop679"] below .dc-candies & strict 涩味方块库存 18
    await page.evaluate(() => window.openMon679(101));
    await page.waitForSelector('[data-pcp="workshop679"]');
    const feedBox = await page.locator('[data-pcp="feed503"]').boundingBox();
    const candiesBox = await page.locator('.dc-candies').boundingBox();
    const ws = page.locator('[data-pcp="workshop679"]');
    const wsBox = await ws.boundingBox();
    assert.ok(feedBox.y + feedBox.height <= candiesBox.y + 1, 'feed503 stays strictly above .dc-candies');
    assert.ok(candiesBox.y + candiesBox.height <= wsBox.y + 1, 'workshop679 sits strictly below .dc-candies');
    assert.ok(wsBox.x >= 0 && wsBox.x + wsBox.width <= width + 1, 'workshop679 fits viewport');
    assert.ok(await ws.evaluate(e => e.scrollWidth <= e.clientWidth + 1), 'workshop679 zero horizontal overflow');

    // Expand workshop679 -> verify 4 rows, strict 涩=特攻 & 涩味方块库存 18 颗, rank button click, taste button click
    await ws.locator('summary').click();
    await page.waitForFunction(() => document.querySelector('[data-pcp="workshop679"] .pcp-ws679-body')?.textContent.includes('涩味方块库存 18 颗'));
    const wsBodyTxt = await ws.locator('.pcp-ws679-body').innerText();
    assert.match(wsBodyTxt, /\+涩（特攻）/, 'Mewtwo recommends +涩（特攻）, never 苦');
    assert.match(wsBodyTxt, /超能力传说宝石.*现 8 颗.*库存够/, 'Mewtwo rank gem stock verified');
    await ws.locator('[data-ws679="rank"]').click();
    await ws.locator('[data-ws679="taste"]').click();
    assert.deepEqual(await page.evaluate(() => ({ r: window.__clicks679.rank, t: window.__clicks679.taste })), { r: 1, t: 1 });
    await page.screenshot({ path: path.join(distDir, `plan679-workshop-${engine}-${width}.png`) });

    // Switch to Shiny Bulbasaur (#1) -> verify evolution button & shiny trade devaluation warning inside workshop679
    await page.evaluate(() => window.openMon679(103));
    await page.waitForSelector('[data-pcp="workshop679"]');
    await page.locator('[data-pcp="workshop679"] summary').click();
    await page.waitForSelector('[data-pcp="workshop679"] [data-ws679="evo"]:not([disabled])');
    await page.locator('[data-pcp="workshop679"] [data-ws679="evo"]').click();
    assert.equal(await page.evaluate(() => window.__clicks679.evo), 1);

    // Close modal -> verify zero lingering workshop679 nodes and zero save tampering
    await page.evaluate(() => window.closeMon679());
    assert.equal(await page.locator('[data-pcp="workshop679"]').count(), 0);
    assert.equal(await page.evaluate(() => localStorage.getItem('gachamon-save-v1') === window.__initSaveRaw679), true, 'gachamon-save-v1 strictly untouched');
    assert.equal(await page.locator('#tabs [data-screen="friends"]').textContent(), '好友', 'Native Friends button untouched');
    assert.deepEqual(errors, [], `zero pageerrors on ${engine} ${width}x${height}`);
  } finally {
    await page.close();
  }
}

async function verifyPanelOnViewport(browser, srv, engine, width, height) {
  const port = srv.address().port;
  const page = await browser.newPage({ viewport: { width, height }, hasTouch: width <= 820 });
  const errors = [];
  page.on('pageerror', e => errors.push(e.stack || e.message));
  try {
    await page.goto(`http://127.0.0.1:${port}/planner.html`, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => window.PCP_APP?.setSnap);
    await page.evaluate(() => {
      const snap = {
        seed: { id: 679, since: 1700000000 },
        wildN: 120,
        story: { unlocked: 101, badges: ['Maître Hoenn', 'Maître Kalos'] },
        travelTo: ['johto', 'hoenn', 'sinnoh', 'unova', 'kalos'],
        dexShiny: [1, 25, 26, 129, 382],
        dexCaught: [1, 4, 5, 6, 25, 26, 129, 382],
        items: { 'rare-candy': 30, 'exp-candy-big': 20, 'mystery-candy': 10, 'taste-dry': 15 },
        under: { day: '2026-12-29', gems: {}, slots: [] },
        trade107: { day: '2026-12-29', used: [0, 0, 0], wish: [], shinyWish: [4], offers: [] },
        team: ['u_kyo'],
        mons: [
          { u: 'u_kyo', i: 382, l: 100, r: 5, s: true, iv: 0.9, w: 'team', taste: { h: 'atk', up: { spa: 25 } } },
          { u: 'u_bulb1', i: 1, l: 25, r: 1, s: true, iv: 0.8, w: 'box' },
          { u: 'u_bulb2', i: 1, l: 12, r: 0, s: true, iv: 0.7, w: 'box' },
          { u: 'u_bulb3', i: 1, l: 10, r: 0, s: true, iv: 0.5, w: 'box' },
          { u: 'u_rai', i: 26, l: 55, r: 0, s: true, iv: 0.5, w: 'box' },
          { u: 'u_char', i: 6, l: 100, r: 4, s: false, iv: 0.8, w: 'box' },
          { u: 'u_mchar', i: 70061, l: 100, r: 5, s: false, iv: 0.9, w: 'box' },
          { u: 'u_charm', i: 4, l: 15, r: 0, s: false, iv: 0.5, w: 'box' }
        ]
      };
      window.PCP_APP.setSnap(snap, 'test679');
    });
    await page.waitForFunction(() => document.querySelector('#tabs .main-tabs') && !document.querySelector('#main .busy'));

    // Open 收集 group (#tabs [data-t="dex"]) to reveal subtabs: dex, mega, wild, trade
    await page.locator('#tabs [data-t="dex"]').click();
    await page.waitForSelector('#dex-find');

    // 1. Dex move search ("暗黑洞") -> Darkrai Lv.28 暗黑洞
    await page.locator('#dex-find').fill('暗黑洞');
    await page.waitForFunction(() => document.querySelector('.dex-list')?.textContent.includes('达克莱伊'));
    assert.match(await page.locator('.dex-list').innerText(), /Lv\.28 暗黑洞/, 'Dex move search tags Lv.28 暗黑洞');

    // 2. Wild Shiny Sniper: living-shiny679 card & evolved-away Pikachu gap & goal toggle
    await page.locator('#tabs [data-t="wild"]').click();
    await page.waitForSelector('[data-pcp="living-shiny679"]');
    const wildCard = page.locator('[data-pcp="living-shiny679"]');
    await wildCard.locator('> summary').click();
    await wildCard.locator('[data-goal679="live2"]').waitFor();
    const goneFold = wildCard.locator('[data-fold="living-gone729"]');
    if (await goneFold.count()) await goneFold.locator('> summary').click();
    assert.match(await wildCard.innerText(), /皮卡丘/, 'Highlights Pikachu evolved-away (0 in bag despite shiny dex)');
    await wildCard.locator('[data-goal679="live2"]').click();
    await page.waitForSelector('[data-pcp="living-shiny679"] [data-goal679="live2"][aria-pressed="true"]', { state: 'attached' });
    const wildCard2 = page.locator('[data-pcp="living-shiny679"]');
    if (!(await wildCard2.evaluate(e => e.open))) await wildCard2.locator('> summary').click();
    await wildCard2.locator('[data-wfilt679="goal"]').click();
    await page.waitForFunction(() => document.querySelector('#wild-owned')?.value === 'goal');
    assert.equal(await page.locator('#wild-owned').inputValue(), 'goal', 'Show only unmet living targets');
    assert.equal(await page.locator('#wild-owned option[value="keep2"]').count(), 1, 'The independent +1 filter is still available');
    // Reset goalMode back to live1 so trade tab verifies live1 surplus (where 2nd/3rd Bulbasaurs are surplus)
    const wildCard3 = page.locator('[data-pcp="living-shiny679"]');
    if (!(await wildCard3.evaluate(e => e.open))) await wildCard3.locator('> summary').click();
    await wildCard3.locator('[data-goal679="live1"]').click();
    await page.waitForSelector('[data-pcp="living-shiny679"] [data-goal679="live1"][aria-pressed="true"]', { state: 'attached' });

    // 3. Trade tab: trade-rev679 surplus reverse 120-min matcher & Bulbasaur devaluation warning
    await page.locator('#tabs [data-t="trade"]').click();
    await page.waitForSelector('[data-pcp="trade-rev679"]');
    const trCard = page.locator('[data-pcp="trade-rev679"]');
    const trTxt = await trCard.innerText();
    assert.match(trTxt, /妙蛙种子/, 'Surplus shiny Bulbasaur listed');
    assert.match(trTxt, /建议先别进化/, 'Bulbasaur devaluation warning shown');
    assert.match(trTxt, /只有游戏标为高需求的指定挂单才适用 120 分钟承诺/, 'estimates distinguished from confirmed listings');
    assert.doesNotMatch(trTxt, /必成/);
    assert.equal(await page.locator('[data-trade-adv570="1"]').count(), 1, 'Existing tradeListingAdvisor wrapper preserved');
    await page.screenshot({ path: path.join(distDir, `plan679-trade-${engine}-${width}.png`) });

    // 4. Open 培养 group (#tabs [data-t="lv"]) -> Box (#tabs [data-t="box"]): family search ("小火龙") + family sort
    await page.locator('#tabs [data-t="lv"]').click();
    await page.waitForSelector('#tabs [data-t="box"]');
    await page.locator('#tabs [data-t="box"]').click();
    await page.waitForSelector('#q');
    await page.locator('#q').fill('小火龙');
    await page.waitForFunction(() => document.querySelector('#box-pages')?.textContent.includes('3 只'));
    const boxTxt = (await page.locator('#boxg').textContent()) || '';
    assert.ok(boxTxt.includes('小火龙') && boxTxt.includes('喷火龙'), 'Box family search finds entire Charmander + Charizard + Mega line: ' + boxTxt.slice(0, 120));
    await page.locator('#q').fill('');
    await page.locator('#boxsort').selectOption('family');
    await page.waitForTimeout(60);

    assert.deepEqual(errors, [], `zero panel pageerrors on ${engine} ${width}x${height}`);
  } finally {
    await page.close();
  }
}

(async () => {
  const engines = process.env.ENGINE407 ? [process.env.ENGINE407] : ['chromium', 'firefox'];
  const viewports = [[390, 844], [820, 1180], [1280, 800]];
  const srv = await startChromeStaticServer();
  try {
    for (const eng of engines) {
      const browser = await pw[eng].launch({ headless: true });
      try {
        for (const [w, h] of viewports) {
          await verifyNativeOnViewport(browser, eng, w, h);
          await verifyPanelOnViewport(browser, srv, eng, w, h);
          console.log(`PASS PLAN679 UI [${eng}] ${w}x${h}: workshop679 + pc-quick679 + wild/trade/dex/box`);
        }
      } finally {
        await browser.close();
      }
    }
  } finally {
    srv.close();
  }
})().catch(e => {
  console.error(e);
  process.exitCode = 1;
});
