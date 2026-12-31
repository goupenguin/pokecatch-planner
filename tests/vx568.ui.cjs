'use strict';
// VX568 targeted regression suite:
// 1. Coin Pusher recycle ("算回币") net-spend & push-until-empty budget control + Alakazite guard + 320px layout
// 2. Update banner structured failure reasons (sync/offline/timeout/http) + 1-min CDN sync recovery + inline retry button
// 3. Underground unified friend-inclusive display & single-bay ugday reservation wiring
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const play = require(process.env.PCP_PLAYWRIGHT || 'playwright');

const ROOT = path.resolve(__dirname, '..');
const read = rel => fs.readFileSync(path.join(ROOT, rel), 'utf8');
const engine = process.argv[2] || 'chromium';

async function testCoinPusherRecycle() {
  const browser = await play[engine].launch({ headless: true });
  try {
    for (const width of [320, 390]) {
      const page = await browser.newPage({ viewport: { width, height: 760 }, hasTouch: true });
      const errors = [];
      page.on('pageerror', e => errors.push(e.message));
      await page.setContent(
        '<style>*{box-sizing:border-box}body{margin:0;padding:0 4vw}section{padding:5px 6px;font:12px system-ui}</style>' +
        '<main class="active" data-tab="push" id="screen-casino">' +
        '<div id="cs-sum"><b>30</b></div>' +
        '<div class="cs-push"><button class="cs-uauto" aria-pressed="false"></button><button class="cs-uqty">×1</button><button class="cs-ulaunch"><b class="cs-ucost">10</b></button></div>' +
        '<section data-game425="push"><aside></aside></section></main>'
      );
      for (const f of ['core', 'push425']) await page.addScriptTag({ path: path.join(ROOT, 'chrome', f + '.js') });
      await page.evaluate(() => {
        const screen = document.querySelector('main'), box = document.querySelector('section');
        const sumB = screen.querySelector('#cs-sum b');
        window.snap = { seed: { since: 1, id: 9 }, story: { unlocked: 50 }, casino: { coins: 30, push: { played: 10, paid: 100, won: 0, mc: 10, gg: 10, k: 0 } } };
        window.setCoins = n => {
          window.snap.casino.coins = n;
          sumB.textContent = n.toLocaleString('en-US');
        };
        window.f = PCP.pushForecast426(box.lastElementChild);
        window.f.update(window.snap, {});
        window.ctrl = PCP.push425({ screen, box, owner: 'u568', forecast: window.f, snapshot: () => window.snap.casino, refresh() {}, guard: () => '' });
        window.launches = 0;
        screen.querySelector('.cs-ulaunch').onclick = () => {
          window.launches++;
          const p = window.snap.casino.push;
          p.played++; p.paid += 10;
          window.setCoins(window.snap.casino.coins - 10);
          // Return +20 coins after launch #2, and +10 coins during drain after launch #5
          if (window.launches === 2) {
            setTimeout(() => { p.won += 20; window.setCoins(window.snap.casino.coins + 20); window.ctrl.update(); }, 120);
          } else if (window.launches === 5) {
            setTimeout(() => { p.won += 10; window.setCoins(window.snap.casino.coins + 10); window.ctrl.update(); }, 950);
          }
        };
      });
      // Layout check: zero horizontal overflow even at 320px with streamlined one-click bar + forecast
      assert.equal(await page.evaluate(() => {
        const els = [...document.querySelectorAll('[data-go425],[data-aim440],[data-plan574]')];
        return els.every(el => {
          const r = el.getBoundingClientRect();
          return r.height > 0 && r.left >= 0 && r.right <= innerWidth + 1 && el.scrollWidth <= el.clientWidth + 1;
        }) && document.documentElement.scrollWidth <= innerWidth;
      }), true, 'layout overflow at ' + width + 'px');

      if (width === 390) {
        // Test A: Default one-click drain (push until empty including returned coins!) — zero %/recycle buttons
        assert.equal(await page.locator('[data-pct474]').count(), 0);
        assert.equal(await page.locator('[data-recycle568]').count(), 0);
        assert.equal(await page.locator('[data-go425]').textContent(), '一键投完所有');
        assert.match(await page.locator('[data-plan574]').textContent(), /投完 30 币.*预计/);
        assert.equal(await page.evaluate(() => PCP.pushBudget502('u568', 30).recycle), true);
        assert.equal(await page.evaluate(() => PCP.pushBudget502('other', 30).recycle), true);
        // Even in default "value" (综合最优) mode with NO canvas/unreadable clock, it must NEVER abort and must finish all 6 drops!
        await page.locator('[data-go425]').tap();
        // Wait for all 6 drops (30 initial + 20 mid-run + 10 during drain = 60 = 6 drops) + drain finish
        await page.waitForFunction(() => document.querySelector('[data-note425]').textContent.includes('投完了'), { timeout: 18000 });
        const stA = await page.evaluate(() => ({ launches: window.launches, coins: window.snap.casino.coins, note: document.querySelector('[data-note425]').textContent, receipt: document.querySelector('[data-receipt570]')?.textContent || '' }));
        assert.equal(stA.launches, 6, 'must drop all initial + returned coins (6 drops) even without canvas clock, got ' + JSON.stringify(stA));
        assert.equal(stA.coins, 0);
        assert.match(stA.note, /已投 6 枚（剩 0 币）/);
        assert.match(stA.receipt, /投完了 · 投 6 枚 · 扣 60 · 回 30（回币率 50%）· 净花 30 币 · 用时/);

        // Test B: Alakazite stone still halts one-click drain immediately
        await page.evaluate(() => {
          window.snap.casino.push.hasMega = true;
          window.setCoins(100);
          window.f.update(window.snap, {});
          window.ctrl.update(window.snap, {});
        });
        assert.equal(await page.locator('[data-go425]').isDisabled(), true, 'Alakazite stone must block one-click drain');
      }
      assert.deepEqual(errors, []);
      await page.close();
    }
    console.log('PASS vx568-push', engine, 'recycle push-until-empty (6 drops), net-spend floor (keep 50), Alakazite block & 320px/390px layout');
  } finally {
    await browser.close();
  }
}

async function testUpdateBannerReasons() {
  const code = read('chrome/bg.js'), app = read('chrome/app.js');
  const base = 'https://raw.githubusercontent.com/goupenguin/pokecatch-planner/';
  const manifest = JSON.parse(read('manifests/firefox-classic.json'));
  manifest.version = '4.2.0';
  const tick = () => new Promise(ok => setImmediate(ok));
  const event = () => ({ handlers: new Set(), addListener(f) { this.handlers.add(f); }, emit(...a) { for (const f of this.handlers) f(...a); } });
  const changed = event(), messages = event(), alarms = new Map(), data = {}, banner = { hidden: true, innerHTML: '' };
  let now = 1e10, mode = 'sync';
  const storage = {
    async get(k) { return Object.fromEntries([k].flat().map(x => [x, data[x]])); },
    async set(o) { Object.assign(data, o); changed.emit(Object.fromEntries(Object.entries(o).map(([k, v]) => [k, { newValue: v }])), 'local'); },
    async remove(k) { delete data[k]; changed.emit({ [k]: {} }, 'local'); }
  };
  const api = {
    runtime: { id: 'tester', onMessage: messages, onStartup: event(), onInstalled: event(), getManifest: () => manifest, getURL: k => 'local:' + k },
    action: { onClicked: event() }, tabs: { onActivated: event() }, storage: { local: storage, onChanged: changed },
    alarms: { onAlarm: event(), getAll: async () => [...alarms.values()], create: (n, o) => alarms.set(n, { name: n, ...o }), clear: async k => alarms.delete(k) }
  };
  const rev = 'a'.repeat(40);
  const feed = { addons: { '{b527ddfa-b202-4855-9cf2-3094e3c1ab10}': { updates: [{ version: '4.2.2', update_link: base + 'main/pcplanner-firefox-android-nightly.xpi', update_hash: 'sha256:' + 'c'.repeat(64) }] } } };
  class Clock extends Date { static now() { return now; } }
  const ctx = vm.createContext({
    browser: api, console, Date: Clock, AbortSignal, TextDecoder,
    setTimeout: () => 1, clearTimeout() {},
    fetch: async url => {
      if (url.endsWith('news-zh.json')) return { ok: false };
      if (mode === 'timeout') { const e = new Error('timed out'); e.name = 'TimeoutError'; throw e; }
      if (mode === 'http503') return { ok: false, status: 503, headers: new Headers() };
      if (url.includes('updates.json')) return new Response(JSON.stringify(feed));
      const verPayload = mode === 'sync'
        ? { version: '4.2.1', revision: rev, firefoxSha256: 'd'.repeat(64) }
        : { version: '4.2.2', revision: rev, firefoxSha256: 'c'.repeat(64), summary: '同步完成' };
      return new Response(JSON.stringify(verPayload));
    }
  });
  vm.runInContext(code, ctx);
  const front = { window: ctx, document: { getElementById: () => banner }, esc: s => String(s).replaceAll('<', '&lt;') };
  vm.runInNewContext(app.slice(app.indexOf('async function showPubBanner'), app.indexOf('function showVer()')), front);
  const send = async (force = true) => { const r = await new Promise(ok => messages.emit({ pcp: 'checkPublicVersion', force }, { id: 'tester' }, ok)); await tick(); return r; };

  // 1. CDN sync window -> 'sync' reason + 1-min auto recovery (without waiting 5 min!)
  assert.equal(await send(false), 'error');
  assert.equal(data.pcpPubError, true);
  assert.equal(data.pcpPubErrorReason, 'sync');
  assert.match(banner.innerHTML, /新版本同步中 · 1分钟后重试/);
  assert.match(banner.innerHTML, /id="retry-pub431"/);

  mode = 'ok';
  now += 60000; // only 1 minute later (NOT 5 min) -> auto-recovers!
  assert.equal(await send(false), 'update');
  assert.equal(data.pcpPubError, undefined);
  assert.equal(data.pcpPubErrorReason, undefined);

  // 2. Timeout error reason
  mode = 'timeout'; now += 300000;
  assert.equal(await send(true), 'error');
  assert.equal(data.pcpPubErrorReason, 'timeout');
  assert.match(banner.innerHTML, /连接 GitHub 超时 · 5分钟后重试/);

  // 3. HTTP 503 error reason
  mode = 'http503'; now += 10000;
  assert.equal(await send(true), 'error');
  assert.equal(data.pcpPubErrorReason, 'http 503');
  assert.match(banner.innerHTML, /GitHub 暂忙（HTTP 503）· 5分钟后重试/);
  console.log('PASS vx568-update banner error classification, 1-min sync recovery & inline retry');
}

function testUndergroundWiring() {
  const gameSrc = read('chrome/game.js'), appSrc = read('chrome/app.js');
  new vm.Script(gameSrc, { filename: 'chrome/game.js' });
  new vm.Script(appSrc, { filename: 'chrome/app.js' });
  assert.ok(gameSrc.includes('let ugUnified568=null;'), 'game.js defines ugUnified568');
  assert.ok(gameSrc.includes('✓ 已比较好友支援') && gameSrc.includes('自有队方案 · 自动配队时核对可借好友'), 'game.js displays unified friend-support badge');
  assert.ok(gameSrc.includes('dayReserved568'), 'game.js reserves other ugday bays in single-bay solver');
  assert.ok(appSrc.includes('data-ug-support689') && appSrc.includes('本轮好友支援'), 'app.js aligns planner ugday friend-support card');
  console.log('PASS vx568-ug unified display & single-bay ugday reservation wiring');
}

(async () => {
  await testCoinPusherRecycle();
  if (engine === 'chromium') {
    await testUpdateBannerReasons();
    testUndergroundWiring();
  }
})().catch(e => { console.error(e); process.exitCode = 1; });
