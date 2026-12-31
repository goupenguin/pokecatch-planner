'use strict';
// GAME761 offline dual-browser (Chromium + Firefox) A/B comparison & safety suite
// on official 0.6.401 client (v401). Synthetic saves only; zero network or real save access.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const play = require(process.env.PCP_PLAYWRIGHT || 'playwright');

process.env.PCP_CLIENT = '0640';
const ROOT = path.resolve(__dirname, '..');
const CHROME_DIR = path.resolve(process.env.PCP_CHROME_DIR || path.join(ROOT, 'chrome'));
const DIST_DIR = path.resolve(process.env.PCP_DIST633 || path.join(ROOT, 'dist'));
process.env.PCP_DIST633 = DIST_DIR;

const { selected: client, expose } = require('./client673.cjs');
assert.equal(client?.version, '0.6.401', 'expected pinned official 0.6.401 client');

function loadBaseGameJs(ref = '74ec2332') {
  if (process.env.GAME761_BASE_FILE) return fs.readFileSync(process.env.GAME761_BASE_FILE, 'utf8');
  if (!/^[0-9a-f]{7,40}$/i.test(ref)) throw new Error('GAME761_BASE must be a commit hash');
  return execFileSync('git', ['show', ref + ':chrome/game.js'], {
    cwd: ROOT, encoding: 'utf8', maxBuffer: 16 * 1024 * 1024, windowsHide: true
  });
}

const BASE_GAME_JS = loadBaseGameJs(process.env.GAME761_BASE || '74ec2332');
const PATCHED_GAME_JS = fs.readFileSync(path.join(CHROME_DIR, 'game.js'), 'utf8');
const MANIFEST = JSON.parse(fs.readFileSync(path.join(CHROME_DIR, 'manifest.json'), 'utf8'));
const fixture = name => fs.readFileSync(path.join(DIST_DIR, 'public-' + client.id + name), 'utf8');
const BOOT_HTML = (() => {
  const boot = fixture('-boot.js').replaceAll('\r\n', '\n');
  const a = boot.indexOf('d=`\n  <div id="app"') + 3;
  const html = boot.slice(a, boot.indexOf('`', a));
  assert.ok(a > 3 && html.includes('id="screen-casino"'), 'unsupported 0.6.401 boot fixture');
  return html;
})();
const GAME_CSS = fixture('.css');
const GAME_ZH = fixture('-zh.js');
const GAME_APP = expose(fixture('-app.js'), 'real440');

async function openCasinoPage(browser, variant, { money = 25000, coins = 0, sq = {} } = {}) {
  const errors = [];
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, serviceWorkers: 'block' });
  page.setDefaultTimeout(20000);
  page.on('pageerror', e => errors.push(e.message));

  await page.route('**/*', r => {
    const u = r.request().url();
    const p = new URL(u).pathname;
    if (u === 'https://pokecatch-online.app/') {
      return r.fulfill({ contentType: 'text/html', body: '<!doctype html><html lang="zh-Hans" class="px"><head><meta charset="utf-8"></head><body>' + BOOT_HTML + '</body></html>' });
    }
    if (/^blob:|^data:/.test(u)) return r.continue();
    if (/^\/(?:data\/)?[\w.-]+\.(js|css|json)$/.test(p) && fs.existsSync(CHROME_DIR + p)) return r.fulfill({ path: CHROME_DIR + p });
    if (/\.(png|gif|webp)$/.test(p)) {
      return r.fulfill({
        status: 200,
        body: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+ip1sAAAAASUVORK5CYII=', 'base64'),
        contentType: 'image/png'
      });
    }
    return r.abort();
  });

  await page.addInitScript(({ day, version, build }) => {
    if (['chrome-extension:', 'moz-extension:'].includes(location.protocol)) return;
    localStorage.setItem('pokecatch.dayfile', day);
    Object.defineProperty(navigator, 'onLine', { get: () => true });
    window.ONLINE = 1;
    window.BUILD = build;
    window.LANG_PICK = { pref: 'zh-Hans', lang: 'zh-Hans', LANGS: ['zh-Hans', 'fr'] };
    window.Theme = { on() {}, get() { return 'dark'; }, pref: 'dark', apply() {} };
    const sub = [], store = {};
    window.browser = {
      runtime: { id: 'simulation', getURL: x => location.origin + '/' + x, getManifest: () => ({ version }), sendMessage: async () => ({}), onMessage: { addListener() {} } },
      storage: {
        onChanged: { addListener(f) { sub.push(f); } },
        local: {
          get: async k => Object.fromEntries([].concat(k).map(key => [key, store[key]])),
          set: async values => {
            Object.assign(store, values);
            for (const f of sub) f(Object.fromEntries(Object.entries(values).map(([k, v]) => [k, { newValue: v }])), 'local');
          },
          remove: async () => {}
        }
      }
    };
  }, {
    version: MANIFEST.version,
    build: client.build,
    day: JSON.stringify({ day: new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris' }).format(Date.now()) })
  });

  await page.goto('https://pokecatch-online.app/', { waitUntil: 'domcontentloaded' });
  await page.addStyleTag({ content: GAME_CSS });
  await page.addScriptTag({ content: GAME_ZH });
  await page.evaluate(() => {
    localStorage.setItem('pcp-render74', 'auto');
    Object.defineProperty(navigator, 'maxTouchPoints', { get: () => 5 });
  });
  await page.addScriptTag({ content: GAME_APP + '\n;window.real440.Game.load();' });

  await page.evaluate(({ money, coins, sq }) => {
    const a = real440, E = a.Game, s = E.S;
    Object.assign(s, {
      trainer: { id: 498, since: 651, name: 'Demo761' },
      money,
      team: [1, 2, 3, 4, 5, 6],
      adv: { chapter: 0, unlocked: 101, badges: ['Forêt', 'Maître Kanto', 'Maître Sinnoh', 'Maître Kalos'], nodes: [{ name: 'Route 1', type: 'wild' }], node: 0, gifts: {} },
      travel: { to: ['johto', 'hoenn', 'sinnoh', 'unova', 'kalos'] },
      travelTo: ['johto', 'hoenn', 'sinnoh', 'unova', 'kalos'],
      under: { best: 150, extra: 1, used: {}, slots: [], sent: 0, seq: 1, next: ['flooded', 'dark'] },
      mons: Array.from({ length: 12 }, (_, i) => ({ ...E.makeMon([1, 4, 7, 65, 130, 149, 3, 6, 9][i % 9], 88, { shiny: i % 7 === 0 }), uid: i + 1, rank: 3 })),
      casino: { bonus: 0, balls: 0, free: 0, n: { spins: 0, spent: 0, won: 0, balls: 0, paid: 0, items: {}, sq: { ...sq } } }
    });
    if (a.CoinPusher) s.casino.push = { played: 8, k: 1, tb: a.CoinPusher.pack(a.CoinPusher.create({}, 474)) };
    s.items = s.items || {};
    s.items.coin = coins;
    a.CoinPusher3D.webgl = () => false;
    window.visit761 = id => {
      if (window.current761 && id !== window.current761) a.Screens[window.current761].leave?.();
      window.current761 = id;
      a.App.refresh = () => a.Screens[id].render();
      document.querySelectorAll('.screen.active').forEach(x => x.classList.remove('active'));
      document.getElementById('screen-' + id).classList.add('active');
      if (id !== 'underground') a.Screens[id].init();
      a.Screens[id].enter();
      a.Screens[id].render();
    };
    Object.defineProperty(a.App, 'current', { get: () => window.current761 });
    E.save();
    visit761('team');
  }, { money, coins, sq });

  const farmReady = page.waitForEvent('worker', {
    predicate: w => w.evaluate(() => typeof exactHits === 'function' && !!self.PCP),
    timeout: 15000
  });

  for (const f of MANIFEST.content_scripts[0].js) {
    if (f === 'game.js') {
      await page.addScriptTag({ content: variant === 'base' ? BASE_GAME_JS : PATCHED_GAME_JS });
    } else {
      await page.addScriptTag({ path: path.join(CHROME_DIR, f) });
    }
  }
  await page.waitForFunction(() => window.__pcpFastSave?.(['stats'])?.stats);
  await farmReady;
  await page.context().setOffline(true);

  await page.evaluate(() => {
    window.__m761 = {
      t0: 0,
      lastLaunchMs: 0,
      counts: {
        casinoAnalyze: 0, slotBudget212: 0, slotDebit212: 0, slotReceipt212: 0,
        pachiDebit486: 0, pachiReceipt486: 0, saveWrites: 0, saveReady: 0,
        slotClicks: 0, slotStops: 0, pachiClicks: 0
      },
      reset() {
        this.t0 = performance.now();
        this.lastLaunchMs = 0;
        for (const k of Object.keys(this.counts)) this.counts[k] = 0;
      }
    };
    for (const fn of ['casinoAnalyze', 'slotBudget212', 'slotDebit212', 'slotReceipt212', 'pachiDebit486', 'pachiReceipt486']) {
      const orig = PCP[fn];
      PCP[fn] = function (...args) {
        window.__m761.counts[fn]++;
        return orig.apply(this, args);
      };
    }
    const origSave = real440.Game.save.bind(real440.Game);
    real440.Game.save = function (...args) {
      window.__m761.counts.saveWrites++;
      return origSave(...args);
    };
    window.addEventListener('pcp-save-ready', () => { window.__m761.counts.saveReady++; });
    document.addEventListener('click', e => {
      if (e.target.closest('.cs-slots .cs-start')) {
        if (document.querySelector('.cs-slots .cs-mult')?.disabled) window.__m761.counts.slotStops++;
        else window.__m761.counts.slotClicks++;
      }
      if (e.target.closest('.cs-pachi .cs-launch')) {
        window.__m761.counts.pachiClicks++;
        window.__m761.lastLaunchMs = Math.round(performance.now() - window.__m761.t0);
      }
    }, true);
    visit761('casino');
    document.querySelector('[data-cs-tab="slots"]').click();
  });

  await page.locator('[data-fast166]').waitFor();
  return { page, errors };
}

async function syncSave(page) {
  await page.evaluate(() => {
    real440.Game.save();
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await page.waitForTimeout(1150);
}

async function runScenario(browser, variant, spec) {
  const { page, errors } = await openCasinoPage(browser, variant, { money: spec.money, coins: spec.coins });
  try {
    await page.evaluate(({ policy, autoBalls, loop }) => {
      const auto = document.querySelector('[data-auto222]');
      if (auto.checked !== autoBalls) auto.click();
      const lp = document.querySelector('[data-loop224]');
      if (autoBalls && lp.checked !== loop) lp.click();
      const pol = document.querySelector('[data-policy213]');
      if (pol.value !== policy) {
        pol.value = policy;
        pol.dispatchEvent(new Event('change', { bubbles: true }));
      }
    }, spec);
    await syncSave(page);
    await page.locator('[data-fast166]:enabled').waitFor();
    await page.evaluate(() => window.__m761.reset());
    await page.locator('[data-fast166]').click();
    await page.waitForFunction(
      autoBalls => {
        const sel = autoBalls ? '[data-report222]' : '[data-result166]';
        return /本批完成|省时收尾/.test(document.querySelector(sel)?.textContent || '');
      },
      spec.autoBalls,
      { timeout: 90000 }
    );
    const out = await page.evaluate(() => {
      const s = real440.Game.S, c = s.casino || {}, n = c.n || {}, p = c.sess?.pachi || {};
      return {
        elapsedMs: Math.round(performance.now() - window.__m761.t0),
        lastLaunchMs: window.__m761.lastLaunchMs,
        counts: { ...window.__m761.counts },
        money: s.money,
        coins: s.items?.coin || 0,
        spins: n.spins || 0,
        spent: n.spent || 0,
        won: n.won || 0,
        paidBalls: n.balls || 0,
        paidCoins: n.paid || 0,
        pachiMoney: p.money || 0,
        pachiRare: p.items?.['rare-candy'] || 0,
        pachiItems: Object.values(p.items || {}).reduce((a, b) => a + b, 0),
        bagRare: s.items?.['rare-candy'] || 0,
        flyLeft: c.fly?.length || 0,
        ballsLeft: c.balls || 0,
        msg: document.querySelector('[data-report222]')?.textContent || document.querySelector('[data-result166]')?.textContent || ''
      };
    });
    assert.deepEqual(errors, [], variant + ' ' + spec.name + ' pageerror');
    return out;
  } finally {
    await page.close();
  }
}

async function testPachiViewRedraw(browser) {
  const results = {};
  for (const variant of ['base', 'patched']) {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    try {
      const g = variant === 'base' ? BASE_GAME_JS : PATCHED_GAME_JS;
      const section = (a, b) => g.slice(g.indexOf(a), g.indexOf(b, g.indexOf(a)));
      await page.setContent('<main id="screen-casino" class="active" data-tab="pachi"><div id="cs-root"><div class="cs-tabs"></div></div></main>');
      await page.addScriptTag({ path: path.join(CHROME_DIR, 'core.js') });
      results[variant] = await page.evaluate(src => {
        const dead = () => false, paused = false, pureAFK = false, shop438 = null, push425 = null, forecast426 = null,
          forecastOwner645 = null, releasePush645 = () => {}, swallow588 = () => {}, MEM = {},
          manual166 = null, pending169 = null, casinoBatch164 = () => null, candyOwns166 = () => false,
          NativeObserver = MutationObserver, saveApplied = 1, saveSequence = 1;
        let recCalls = 0, muts = 0;
        const origRec = PCP.pachiRecovery446;
        PCP.pachiRecovery446 = (...a) => { recCalls++; return origRec(...a); };
        const raw = {
          trainer: { id: 1, since: 2 }, adv: { unlocked: 84 },
          travel: { to: ['johto', 'hoenn', 'sinnoh', 'unova', 'kalos'] },
          casino: { stage: 0, gauge: 500, got: [], shotN: 700, fly: Array.from({ length: 100 }, (_, i) => ({ n: 601 + i })), n: { mys: 6 }, sess: { pachi: { balls: 100, mid: 1, items: { 'rare-candy': 1 } } } }
        };
        let saveSnapshot = PCP.slim(raw);
        const render = eval('(()=>{' + src + ';return render})()');
        render();
        const box = document.querySelector('[data-game425=pachi]');
        box.querySelector('[data-pcp-cs-toggle]').click();
        box.querySelector('button:last-of-type:not([data-pcp-cs-toggle])').click();
        const mo = new MutationObserver(rs => { muts += rs.length; });
        mo.observe(box, { childList: true, characterData: true, subtree: true, attributes: true });
        recCalls = 0; muts = 0;
        const t0 = performance.now();
        // Simulate 50 balls at the tail (>12) landing while the first 12 in-flight balls stay identical
        for (let i = 0; i < 50; i++) {
          raw.casino.fly.pop();
          saveSnapshot = PCP.slim(raw);
          render();
        }
        const ms = +(performance.now() - t0).toFixed(2);
        mo.disconnect();
        return { ms, recCalls, muts, text: box.textContent };
      }, section('  function sugar225', '  function batch166') + section('  let preview105=0;', "  watchScreen('screen-casino'"));
    } finally {
      await page.close();
    }
  }
  assert.equal(results.patched.text, results.base.text, 'pachiView486 text must match baseline');
  assert.equal(results.base.recCalls, 50);
  assert.equal(results.patched.recCalls, 0, 'patched skips redundant pachiRecovery446 when first 12 fly unchanged');
  return results;
}

async function testSafetyAndStops(browser) {
  const { page, errors } = await openCasinoPage(browser, 'patched', { money: 500000, coins: 0 });
  try {
    // 1. Budget limit (25% of 100,000₽ = 25,000₽ -> reserve >= 75,000₽)
    await page.evaluate(() => {
      const auto = document.querySelector('[data-auto222]');
      if (auto.checked) auto.click();
      const pol = document.querySelector('[data-policy213]');
      pol.value = '10'; pol.dispatchEvent(new Event('change', { bubbles: true }));
      real440.Game.S.money = 100000;
    });
    await syncSave(page);
    const pct = page.locator('[data-pct166]');
    await pct.click(); // 10%
    await pct.click(); // 25%
    assert.equal(await pct.textContent(), '预算 25%');
    await page.locator('[data-fast166]:enabled').click();
    await page.waitForFunction(() => /本批完成|省时收尾/.test(document.querySelector('[data-result166]')?.textContent || ''), null, { timeout: 20000 });
    const afterBudget = await page.evaluate(() => ({ money: real440.Game.S.money, spent: real440.Game.S.casino.n.spent }));
    assert.ok(afterBudget.money >= 75000 && afterBudget.spent <= 25000, 'budget reserve respected: ' + JSON.stringify(afterBudget));
    // Reset to 100%
    await pct.click(); await pct.click();
    assert.equal(await pct.textContent(), '预算 100%');

    // 2. User stop mid-slot batch
    await page.evaluate(() => {
      const pol = document.querySelector('[data-policy213]');
      pol.value = '50'; pol.dispatchEvent(new Event('change', { bubbles: true }));
      real440.Game.S.money = 500000;
      window.__m761.reset();
    });
    await syncSave(page);
    await page.locator('[data-fast166]:enabled').click();
    await page.waitForFunction(() => window.__m761.counts.slotClicks >= 1, null, { timeout: 8000 });
    await page.locator('[data-fast166]').click(); // Stop button
    const stopClicks = await page.evaluate(() => window.__m761.counts.slotClicks);
    const stopMsg = await page.locator('[data-result166]').textContent();
    assert.match(stopMsg, /已停止/);
    await page.waitForTimeout(3500);
    assert.equal(await page.evaluate(() => window.__m761.counts.slotClicks), stopClicks, 'no extra spin after user stop');

    // 3. Trade lock disables entry
    await page.evaluate(() => { real440.Game.S.link = { side: 'to' }; });
    await syncSave(page);
    assert.equal(await page.locator('[data-fast166]').isDisabled(), true, 'trade lock disables slots');
    await page.evaluate(() => { delete real440.Game.S.link; });
    await syncSave(page);

    // 4. Owner switch mid-slot stops immediately
    await page.evaluate(() => { real440.Game.S.money = 500000; window.__m761.reset(); });
    await syncSave(page);
    await page.locator('[data-fast166]:enabled').click();
    await page.waitForFunction(() => window.__m761.counts.slotClicks >= 1, null, { timeout: 8000 });
    const ownerClicks = await page.evaluate(() => {
      real440.Game.S.trainer.id = 9999;
      real440.Game.save();
      return window.__m761.counts.slotClicks;
    });
    await page.waitForFunction(() => /已中断|核对训练家/.test(document.querySelector('[data-result166]')?.textContent || ''), null, { timeout: 8000 });
    await page.waitForTimeout(3400);
    assert.equal(await page.evaluate(() => window.__m761.counts.slotClicks), ownerClicks, 'no extra spin after owner switch');

    // Restore owner
    await page.evaluate(() => { real440.Game.S.trainer.id = 498; });
    await syncSave(page);

    // 5. Native auto mode mid-slot stops immediately
    await page.evaluate(() => { real440.Game.S.money = 500000; window.__m761.reset(); });
    await syncSave(page);
    await page.locator('[data-fast166]:enabled').click();
    await page.waitForFunction(() => window.__m761.counts.slotClicks >= 1, null, { timeout: 8000 });
    const autoClicks = await page.evaluate(() => {
      document.querySelector('.cs-slots .cs-auto').setAttribute('aria-pressed', 'true');
      return window.__m761.counts.slotClicks;
    });
    await page.waitForFunction(() => /游戏自动模式已开启/.test(document.querySelector('[data-result166]')?.textContent || ''), null, { timeout: 5000 });
    await page.waitForTimeout(3400);
    assert.equal(await page.evaluate(() => window.__m761.counts.slotClicks), autoClicks, 'no extra spin when native auto turns on');
    await page.evaluate(() => { document.querySelector('.cs-slots .cs-auto').setAttribute('aria-pressed', 'false'); });

    // 6. Pause (pcp-pause) stops immediately
    await page.evaluate(() => { real440.Game.S.money = 500000; window.__m761.reset(); });
    await syncSave(page);
    await page.locator('[data-fast166]:enabled').click();
    await page.waitForFunction(() => window.__m761.counts.slotClicks >= 1, null, { timeout: 8000 });
    const pauseClicks = await page.evaluate(() => {
      window.dispatchEvent(new CustomEvent('pcp-pause', { detail: true }));
      return window.__m761.counts.slotClicks;
    });
    await page.waitForTimeout(3400);
    assert.equal(await page.evaluate(() => window.__m761.counts.slotClicks), pauseClicks, 'no extra spin after pcp-pause');
    await page.evaluate(() => { window.dispatchEvent(new CustomEvent('pcp-pause', { detail: false })); });

    // 7. User stop mid-pachinko & tab switch mid-pachinko
    await page.evaluate(() => {
      const auto = document.querySelector('[data-auto222]');
      if (!auto.checked) auto.click();
      const loop = document.querySelector('[data-loop224]');
      if (loop.checked) loop.click();
      real440.Game.S.money = 125000;
      real440.Game.S.items.coin = 1500;
      window.__m761.reset();
    });
    await syncSave(page);
    await page.locator('[data-fast166]:enabled').click();
    await page.waitForFunction(() => window.__m761.counts.pachiClicks >= 1, null, { timeout: 12000 });
    await page.locator('[data-fast166]').click(); // Stop mid-pachinko
    const pachiStopClicks = await page.evaluate(() => window.__m761.counts.pachiClicks);
    await page.waitForTimeout(3500);
    assert.equal(await page.evaluate(() => window.__m761.counts.pachiClicks), pachiStopClicks, 'no extra pachi buy after user stop');

    // 8. Tampered slot receipt halts with 到账或进度异常
    await page.evaluate(() => {
      document.querySelector('[data-cs-tab="slots"]').click();
    });
    await page.locator('[data-auto222]').waitFor();
    await page.evaluate(() => {
      const auto = document.querySelector('[data-auto222]');
      if (auto.checked) auto.click();
      real440.Game.S.money = 500000;
      window.__m761.reset();
    });
    await syncSave(page);
    await page.locator('[data-fast166]:enabled').click();
    await page.waitForFunction(() => window.__m761.counts.slotClicks >= 1, null, { timeout: 8000 });
    const tamperClicks = await page.evaluate(() => {
      real440.Game.S.casino.n.sq['1x3'] = (real440.Game.S.casino.n.sq['1x3'] || 0) + 7;
      real440.Game.save();
      return window.__m761.counts.slotClicks;
    });
    await page.waitForFunction(() => /到账或进度异常/.test(document.querySelector('[data-result166]')?.textContent || ''), null, { timeout: 8000 });
    await page.waitForTimeout(1500);
    assert.equal(await page.evaluate(() => window.__m761.counts.slotClicks), tamperClicks, 'no extra spin after receipt anomaly');

    assert.deepEqual(errors, [], 'zero page errors during safety suite');
    return { budget: afterBudget, stopClicks, ownerClicks, autoClicks, pauseClicks, pachiStopClicks, tamperClicks };
  } finally {
    await page.close();
  }
}

const SCENARIOS = [
  { name: 'slots-x1-7spins', money: 25000, coins: 0, policy: 'optimal', autoBalls: false, loop: false, rounds: 1 },
  { name: 'slots-x50-4spins', money: 500000, coins: 0, policy: '50', autoBalls: false, loop: false, rounds: 1 },
  { name: 'slots+pachi-275balls', money: 125000, coins: 1325, policy: '50', autoBalls: true, loop: false, rounds: 3 }
];

const medianBy = (arr, fn) => [...arr].sort((a, b) => fn(a) - fn(b))[arr.length >> 1];

(async () => {
  const engines = (process.env.ENGINES761 || 'chromium,firefox').split(',').filter(Boolean);
  for (const engine of engines) {
    console.log('\n==============================');
    console.log('ENGINE:', engine, '| CLIENT:', client.version);
    console.log('==============================');
    const browser = await play[engine].launch({ headless: true });
    try {
      for (const spec of SCENARIOS) {
        if (process.env.CASE761 && !spec.name.includes(process.env.CASE761)) continue;
        const baseRuns = [], patchedRuns = [];
        for (let r = 0; r < spec.rounds; r++) {
          const pair = r % 2 === 0 ? ['base', 'patched'] : ['patched', 'base'];
          for (const v of pair) {
            const res = await runScenario(browser, v, spec);
            (v === 'base' ? baseRuns : patchedRuns).push(res);
          }
        }
        for (let r = 0; r < spec.rounds; r++) {
          const base = baseRuns[r], patched = patchedRuns[r];
          assert.equal(patched.spins, base.spins, `${engine} ${spec.name} spins parity`);
          assert.equal(patched.spent, base.spent, `${engine} ${spec.name} spent parity`);
          assert.equal(patched.won, base.won, `${engine} ${spec.name} slot coins won parity`);
          assert.equal(patched.paidBalls, base.paidBalls, `${engine} ${spec.name} paidBalls parity`);
          assert.equal(patched.paidCoins, base.paidCoins, `${engine} ${spec.name} paidCoins parity`);
          assert.equal(patched.coins, base.coins, `${engine} ${spec.name} final coins parity`);
          assert.equal(patched.flyLeft, 0, `${engine} ${spec.name} zero balls left in fly`);
          assert.equal(patched.ballsLeft, 0, `${engine} ${spec.name} zero balls left in hand`);
          if (!spec.autoBalls) {
            assert.equal(patched.money, base.money, `${engine} ${spec.name} exact final money parity`);
          } else {
            assert.equal(patched.pachiRare, patched.bagRare, `${engine} ${spec.name} rare-candy receipt parity`);
            assert.ok(patched.pachiMoney >= 0 && patched.money === spec.money - patched.spent + patched.pachiMoney, `${engine} ${spec.name} pachi cash receipt parity`);
            assert.ok(patched.counts.pachiReceipt486 < base.counts.pachiReceipt486, `${engine} ${spec.name} fewer pachiReceipt486 calls`);
          }
        }
        const base = medianBy(baseRuns, x => x.elapsedMs);
        const patched = medianBy(patchedRuns, x => x.elapsedMs);
        if (process.env.STRICT_TIME761) assert.ok(patched.elapsedMs < base.elapsedMs, `${engine} ${spec.name} median faster (${patched.elapsedMs}ms vs ${base.elapsedMs}ms)`);
        if (spec.autoBalls) {
          const baseLaunch = medianBy(baseRuns, x => x.lastLaunchMs).lastLaunchMs;
          const patchedLaunch = medianBy(patchedRuns, x => x.lastLaunchMs).lastLaunchMs;
          if (process.env.STRICT_TIME761) assert.ok(patchedLaunch < baseLaunch, `${engine} ${spec.name} median launch faster (${patchedLaunch}ms vs ${baseLaunch}ms)`);
        }

        const deltaMs = patched.elapsedMs - base.elapsedMs;
        const pct = ((deltaMs / base.elapsedMs) * 100).toFixed(1);
        const extra = spec.rounds > 1 ? ` (runs base=[${baseRuns.map(x => x.elapsedMs).join(',')}] patched=[${patchedRuns.map(x => x.elapsedMs).join(',')}], lastLaunch med ${medianBy(baseRuns, x => x.lastLaunchMs).lastLaunchMs}ms -> ${medianBy(patchedRuns, x => x.lastLaunchMs).lastLaunchMs}ms)` : '';
        console.log(`[${engine}] ${spec.name}:`);
        console.log(`  base   : ${base.elapsedMs}ms | slotRec=${base.counts.slotReceipt212} pachiRec=${base.counts.pachiReceipt486} saves=${base.counts.saveWrites} | spins=${base.spins} won=${base.won} balls=${base.paidBalls} cash=${base.money} pachiProceeds=${base.pachiMoney}`);
        console.log(`  patched: ${patched.elapsedMs}ms (${deltaMs}ms, ${pct}%) | slotRec=${patched.counts.slotReceipt212} pachiRec=${patched.counts.pachiReceipt486} saves=${patched.counts.saveWrites} | spins=${patched.spins} won=${patched.won} balls=${patched.paidBalls} cash=${patched.money} pachiProceeds=${patched.pachiMoney}${extra}`);
      }

      const viewRes = await testPachiViewRedraw(browser);
      console.log(`[${engine}] pachiView486 (50 tail landings): base recCalls=${viewRes.base.recCalls} (${viewRes.base.ms}ms) -> patched recCalls=${viewRes.patched.recCalls} (${viewRes.patched.ms}ms)`);

      const safety = await testSafetyAndStops(browser);
      console.log(`[${engine}] PASS safety/stops/anomalies:`, JSON.stringify(safety));
    } finally {
      await browser.close();
    }
  }
  console.log('\nALL GAME761 DUAL-BROWSER CHECKS PASSED');
})().catch(e => { console.error(e); process.exitCode = 1; });
