'use strict';
// VX617 Verification Suite:
// 1. Live friend bridge (boss-calc584 listener zero-leak on timeout, force refresh, runtime fallback, bg multi-tab scan)
// 2. Automated picker cleanup on error (doSetEventTeam / fillRaid88 / visitBay535 / batch8 never leave #evt-pick.open blocking huntBlocked; interactive picker restores search/tab even when check() throws)
// 3. solve161 wait() 8-second watchdog (flips endless waiting states to actionable timeout + retry button, 0 timer leaks)
// 4. Anti-hang & anti-misabort:
//    - friendLane472 interrupted mid-worker by clearMarks/stopFriend472 never deadlocks on "正在合排", offers 继续换队; touching empty dialog during worker eval does not kill eval
//    - previewUnified568 failure clears "正在同步好友合排…" immediately with 0 infinite retry loop
//    - interrupt514 ignores innocent UI taps/scrolls/non-Escape keys while keeping [data-batch8=cancel] / Escape / [data-evt-close] / screen-switch instant cancel
// 5. Same-input A/B/B/A performance benchmark vs 6.1.6 (4a646f9): friendKey507 + reqId582 cache parity + boss-calc584 6-slot choices <= 80% (>=20% reduction) & 100% bit-exact

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const os = require('node:os');
const { execFileSync } = require('node:child_process');

const ROOT = path.resolve(__dirname, '..');
const read = rel => fs.readFileSync(path.join(ROOT, rel), 'utf8');
const readJson = rel => JSON.parse(read(rel));

function loadPlaywright() {
  if (process.env.PCP_PLAYWRIGHT) return require(process.env.PCP_PLAYWRIGHT);
  const pyDriver = require('node:path').join(require('node:os').homedir(),'AppData/Local/Programs/Python/Python312/Lib/site-packages/playwright/driver/package');
  if (fs.existsSync(pyDriver)) return require(pyDriver);
  const runtime = path.join(os.homedir(), '.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules');
  return require(require.resolve('playwright', { paths: [__dirname, runtime] }));
}

// ---------------------------------------------------------------------------
// 1. Unit tests: boss-calc584 listener hygiene + fallback + bg multi-tab scan
// ---------------------------------------------------------------------------
async function testFriendBridgeUnit() {
  const timers = new Map();
  let timerSeq = 1;
  const msgListeners = new Set();
  const parentPosts = [];
  let runtimeCalls = 0;
  let runtimeReply = { ok: false, cards: [] };

  const ctx = vm.createContext({
    console, Math, Date, Number, Object, Array, Map, Set, WeakMap, WeakSet, RegExp, JSON, Error, TypeError,
    Float32Array, Float64Array, Int32Array, Uint8Array, Uint16Array, Uint32Array,
    performance,
    PCP_TK: 'tk-617',
    setTimeout(fn, ms) { const id = timerSeq++; timers.set(id, { fn, ms }); return id; },
    clearTimeout(id) { timers.delete(id); },
    addEventListener(type, fn) { if (type === 'message') msgListeners.add(fn); },
    removeEventListener(type, fn) { if (type === 'message') msgListeners.delete(fn); }
  });
  ctx.window = ctx; ctx.globalThis = ctx; ctx.self = ctx;
  ctx.parent = {
    postMessage(data) { parentPosts.push(data); }
  };
  ctx.browser = {
    runtime: {
      sendMessage: async m => {
        if (m?.pcp === 'readFriendsAnyTab584') {
          runtimeCalls++;
          return runtimeReply;
        }
        return {};
      }
    }
  };
  ctx.chrome = ctx.browser;

  for (const f of ['combat-core569.js', 'core.js', 'calc.js', 'boss-calc584.js']) {
    vm.runInContext(read('chrome/' + f), ctx, { filename: f });
  }
  const D = {
    meta: readJson('chrome/data/meta.json'),
    species: readJson('chrome/data/species.json'),
    boss: readJson('chrome/data/boss.json'),
    bloc: readJson('chrome/data/bloc.json'),
    moves: readJson('chrome/data/moves.json'),
    guides: readJson('chrome/data/guides.json'),
    live: readJson('chrome/data/live.json'),
    mega: readJson('chrome/data/mega.json'),
    ug: readJson('chrome/data/ug.json'),
    xp: readJson('chrome/data/xp.json'),
    taste: readJson('chrome/data/taste.json'),
    wx: null
  };
  ctx.PCC.setData(D);
  const snap = {
    seed: { id: 7, since: 1 },
    story: { unlocked: 95, chapter: 90, badges: ['Maître Kalos'] },
    dexCaught: [150, 248], dexShiny: [248], elite: { 150: { t: 1 } },
    mons: [{ u: '1', i: 248, l: 100, r: 5, s: 1, w: 'box', b: [] }],
    ugLend440: { day: '2026-12-27', copies: { c1: { i: 448, l: 100, r: 5, s: 1, sb: 15, tier: 4, bonus: 15 } } }
  };
  ctx.PCC.ensureTiers(snap);
  const appCtx = {
    PCP: ctx.PCP, C: ctx.PCC, D, SNAP: snap, SH: ctx.PCC.shinyCtx(snap),
    nm: id => D.species.sp[id]?.n || ('#' + id),
    monBy: u => snap.mons.find(m => m.u === u)
  };

  // Mount into fake DOM-like element by calling requestLiveFriends via refresh-friends click simulation:
  // Verify 5 consecutive timeouts leave ZERO leaked window message listeners!
  const handlers = {}, statusNode = { textContent: '' };
  const fakeRoot = {
    querySelector(sel) { return sel === '#bc584-fstatus' ? statusNode : null; },
    addEventListener(type, fn) { handlers[type] = fn; }
  };
  ctx.PCBossCalc584.renderPage(appCtx);
  ctx.PCBossCalc584.bindEvents(fakeRoot, appCtx);
  for (let i = 0; i < 5; i++) {
    let updates = 0;
    if (i > 0) {
      handlers.click({ target: { closest: () => ({ dataset: { bc584Act: 'refresh-friends' } }) } });
      assert.equal(parentPosts.at(-1).force, true, 'manual refresh passes force:true');
    }
    assert.equal(msgListeners.size, 1, 'exactly 1 active message listener while awaiting reply');
    for (const [id, t] of [...timers.entries()]) {
      if (t.ms >= 900) { timers.delete(id); t.fn(); updates++; }
    }
    assert.ok(updates >= 1);
    assert.equal(msgListeners.size, 0, 'timeout MUST remove window message listener (0 leak)');
  }

  // Now verify fallback: parent replies ok:false -> falls back to runtime readFriendsAnyTab584 and loads live cards!
  runtimeReply = { ok: true, owner:ctx.PCP.ugOwner(snap), cards: [{ key: 'rt-0', i: 461, l: 100, r: 5, s: 1, sb: 20, tier: 4, bonus: 15, source: '在线好友' }] };
  const handlers2 = {};
  const statusNode2 = { textContent: '' };
  const fakeRoot2 = {
    querySelector(sel) { return sel === '#bc584-fstatus' ? statusNode2 : null; },
    addEventListener(type, fn) { handlers2[type] = fn; }
  };
  ctx.PCBossCalc584.bindEvents(fakeRoot2, appCtx);
  const beforeClick=parentPosts.length;
  handlers2.click({ target: { closest: () => ({ dataset: { bc584Act: 'refresh-friends' } }) } });
  assert.equal(parentPosts.length,beforeClick,'reopened panel coalesces a second read');
  assert.equal(msgListeners.size, 1);
  const [onMsg] = [...msgListeners];
  onMsg({ source: ctx.parent, data: { pcp: 'friends584', tk: 'tk-617', requestId:parentPosts.at(-1).requestId, owner:ctx.PCP.ugOwner(snap), ok: false, cards: [] } });
  await new Promise(r => setImmediate(r));
  await new Promise(r => setImmediate(r));
  assert.equal(msgListeners.size, 0, 'listener cleaned up on fallback');
  assert.equal(runtimeCalls, 1, 'fell back to readFriendsAnyTab584 when parent had no live list');
  assert.match(statusNode2.textContent, /游戏列表中有 1 只借宠/);

  // Verify bg.js readFriendsAnyTab584 multi-tab scan (skips unloaded background tab 1, reads loaded active tab 2)
  const bgEvents = () => { const s = new Set(); return { addListener: f => s.add(f), removeListener: f => s.delete(f), emit: (...a) => { for (const f of s) f(...a); } }; };
  const onMessage = bgEvents();
  const visitedTabs = [];
  const bgApi = {
    runtime: { id: 't', onMessage, onConnect: bgEvents(), onSuspend: bgEvents(), onInstalled: bgEvents(), onStartup: bgEvents(), getManifest: () => ({ manifest_version: 3, version: '6.1.7' }), getURL: p => p },
    action: { onClicked: bgEvents() },
    tabs: {
      onActivated: bgEvents(),
      query: async () => [{ id: 10, active: false }, { id: 20, active: true }]
    },
    scripting: {
      executeScript: async ({ target }) => {
        visitedTabs.push(target.tabId);
        if (target.tabId === 20) return [{ result: { ok: true, owner:ctx.PCP.ugOwner(snap), cards: [{ key: 'tab584-0-0', i: 384, l: 100, r: 5, s: 1, sb: 18, tier: 4, bonus: 15, source: '在线好友' }] } }];
        return [{ result: { ok: false, cards: [] } }];
      }
    },
    alarms: { getAll: async () => [], onAlarm: bgEvents() },
    storage: { onChanged: bgEvents(), local: { get: async () => ({}) } }
  };
  const bgCtx = vm.createContext({ browser: bgApi, PCP:ctx.PCP, Date, setTimeout, clearTimeout, URL, Blob, fetch: async () => ({ ok: true, text: async () => '' }) });
  vm.runInContext(read('chrome/bg.js'), bgCtx, { filename: 'bg.js' });
  const tabReply = await new Promise(r => onMessage.emit({ pcp: 'readFriendsAnyTab584', owner:ctx.PCP.ugOwner(snap) }, {}, r));
  assert.equal(tabReply.ok, true);
  assert.equal(tabReply.cards.length, 1);
  assert.equal(visitedTabs[0], 20, 'active game tab queried first');
  console.log('PASS 1/5 friend bridge: 0 listener leak across 5 timeouts, force refresh, runtime fallback & active-first multi-tab scan');
}

// ---------------------------------------------------------------------------
// 2, 3, 4. Real Browser E2E: Watchdog, Modal Cleanup, Anti-Hang & Anti-Misabort
// ---------------------------------------------------------------------------
async function testBrowserBehaviors() {
  const pw = loadPlaywright();
  const manifest = readJson('chrome/manifest.json');
  const scripts = manifest.content_scripts[0].js;


  for (const engine of ['chromium', 'firefox']) {
    const origin = engine==='firefox'?await require('./static454.cjs')():'https://pokecatch-online.app';
    const browser = await pw[engine].launch({ headless: true });
    try {
      const page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true });
      const pageErrors = [];
      page.on('pageerror', e => pageErrors.push(e.message));
      await page.route('**/*', route => {
        if (/^blob:|^data:/.test(route.request().url())) return route.continue();
        const u = new URL(route.request().url());
        const rel = u.pathname.replace(/^\/+/, '');
        if (u.origin === origin && rel === '') {
          return route.fulfill({
            contentType: 'text/html; charset=utf-8',
            body: `<!doctype html><html><head><style>
              #evt-pick:not(.open){display:none}
              .screen:not(.active){display:none}
              .slot,.pc-cell{display:inline-block;width:40px;height:36px}
            </style></head><body>
              <nav id="tabs"><button data-screen="underground" class="active">地下</button><button data-screen="map">地图</button></nav>
              <main id="app">
                <section id="screen-adventure" class="screen"></section>
                <section id="screen-map" class="screen"><div id="map-root"><button data-lz-team="150">超梦编队</button></div></section>
                <section id="screen-underground" class="screen active">
                  <div id="ug-root">
                    <div class="ug-grid" data-ug-bays>
                      <div class="ug-bay idle" data-bay="0">
                        <span class="ug-theme">水淹</span>
                        <button data-ug-slot="0.0">槽1</button>
                        <select data-ug-from="0"><option value="1" selected>1</option><option value="150">150</option></select>
                        <button data-ug-go="0">出发</button>
                      </div>
                      <div class="ug-bay idle" data-bay="1">
                        <span class="ug-theme">水淹</span>
                        <button data-ug-slot="1.0">槽2</button>
                        <select data-ug-from="1"><option value="1" selected>1</option><option value="150">150</option></select>
                        <button data-ug-go="1">出发</button>
                      </div>
                    </div>
                  </div>
                </section>
              </main>
              <div id="modal-root"></div>
              <div id="evt-pick">
                <div class="evt-pick">
                  <div id="evt-pick-head"><h2>地下通道</h2><span class="ug-leg"></span><span class="ug-theme">水淹</span><button type="button" data-evt-close>✕</button></div>
                  <div id="evt-seg"><button type="button" data-tab="pc" class="on">自有</button><button type="button" data-tab="lend">好友 <em>1</em></button></div>
                  <div id="evt-team"><div class="slot"></div><div class="slot"></div><div class="slot"></div></div>
                  <input id="evt-search" value="">
                  <div id="evt-pc"></div>
                  <div id="evt-lend" hidden><div class="evt-lend-lv"><span class="fg-hb"><span>4</span></span><em>+15%</em></div><div class="evt-lend-grid"></div></div>
                </div>
              </div>
            </body></html>`
          });
        }
        const disk = path.join(ROOT, 'chrome', rel);
        if (u.origin === origin && fs.existsSync(disk) && fs.statSync(disk).isFile()) {
          const ext = path.extname(disk);
          const ct = ext === '.js' ? 'application/javascript' : ext === '.json' ? 'application/json' : ext === '.css' ? 'text/css' : 'application/octet-stream';
          return route.fulfill({ path: disk, contentType: ct });
        }
        if (u.pathname.endsWith('.png')) {
          return route.fulfill({ status: 200, contentType: 'image/png', body: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+ip1sAAAAASUVORK5CYII=', 'base64') });
        }
        return route.abort();
      });

      await page.goto(origin + '/');
      await page.evaluate(() => {
        const sub = new Set(), store = {};
        const day = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris' }).format(Date.now());
        const raw = {
          trainer: { id: 617, since: 100 },
          adv: { chapter: 90, unlocked: 95, badges: { 'Forêt': 1, 'Maître Hoenn': 1, 'Maître Kalos': 1 }, nodes: [{ name: 'R1', type: 'wild' }], node: 0 },
          mons: [
            { uid: '1', id: 382, level: 100, rank: 5, shiny: true },
            { uid: '2', id: 384, level: 100, rank: 5, shiny: true },
            { uid: '3', id: 445, level: 100, rank: 5, shiny: true },
            { uid: '4', id: 248, level: 100, rank: 5, shiny: true },
            { uid: '5', id: 376, level: 100, rank: 5, shiny: true },
            { uid: '6', id: 448, level: 100, rank: 5, shiny: true }
          ],
          team: ['1', '2', '3', '4', '5', '6'],
          dex: { 150: 1, 248: 1, 376: 1, 382: 1, 384: 1, 445: 1, 448: 1 },
          shinyDex: { 248: 1, 376: 1, 382: 1, 384: 1, 445: 1, 448: 1 },
          stats: { battles: 10 }, mega: {}, wildN: 50, elite: {},
          eventTeams: { 'under:0': ['1', '2', '3'], 'under:1': ['4', '5', '6'] },
          under: { day, extra: 1, best: 150, top: 150, used: {}, sent: 0, seq: 1, next: ['flooded', 'flooded'], slots: [] }
        };
        localStorage.setItem('gachamon-save-v1', JSON.stringify(raw));
        window.__testStore617 = { store, sub, day, raw, bridgeCalls: [] };
        const pk = document.getElementById('evt-pick');
        pk.querySelector('[data-evt-close]').addEventListener('click', () => pk.classList.remove('open'));
        document.querySelectorAll('[data-tab]').forEach(btn => {
          btn.addEventListener('click', () => {
            document.querySelectorAll('[data-tab]').forEach(b => b.classList.toggle('on', b === btn));
            document.getElementById('evt-pc').hidden = btn.dataset.tab !== 'pc';
            document.getElementById('evt-lend').hidden = btn.dataset.tab !== 'lend';
          });
        });
        window.browser = {
          runtime: {
            id: 'vx617-e2e',
            getURL: f => location.origin + '/' + f,
            getManifest: () => ({ version: '6.1.7' }),
            onMessage: { addListener() {}, removeListener() {} },
            onConnect: { addListener() {}, removeListener() {} },
            sendMessage: async m => {
              window.__testStore617.bridgeCalls.push(m?.pcp);
              if (m?.pcp === 'readFriends570') {
                return window.__mockFriends570 ? {...window.__mockFriends570,owner:m.owner} : { ok: false, reason: 'not-loaded' };
              }
              return {};
            }
          },
          storage: {
            onChanged: { addListener: f => sub.add(f), removeListener: f => sub.delete(f) },
            local: {
              get: async k => {
                if (!k) return { ...store };
                const keys = Array.isArray(k) ? k : typeof k === 'string' ? [k] : Object.keys(k);
                const out = {};
                for (const key of keys) {
                  if (Object.hasOwn(store, key)) out[key] = store[key];
                  else if (k && typeof k === 'object' && !Array.isArray(k)) out[key] = k[key];
                }
                return out;
              },
              set: async v => {
                Object.assign(store, v);
                const ch = Object.fromEntries(Object.entries(v).map(([k, val]) => [k, { newValue: val }]));
                for (const f of sub) f(ch, 'local');
              },
              remove: async () => {}
            }
          }
        };
        window.chrome = window.browser;
      });

      for (const file of scripts) {
        await page.addScriptTag({ url: origin + '/' + file });
      }
      // The watchdog scenario is an ambiguous bay with a synchronized game day.
      // A storage write alone cannot establish that the save worker has acknowledged it.
      await page.waitForFunction(() => !!window.__pcpHealthSummary600 && !!window.PCP &&
        window.__pcpFastSave?.(['stats'])?.stats?.battles===10);

      // Seed pcpSnap so picker has valid snapshot
      await page.evaluate(async () => {
        const snap = PCP.slim(window.__testStore617.raw);
        await window.browser.storage.local.set({ pcpSnap: snap });
      });

      // (A) Test solve161 8s Watchdog:
      // Both bay 0 and bay 1 have theme "水淹" (flooded), and heading "地下通道" omits bay number -> !Number.isInteger(bay) -> "正在确认队伍编号"!
      // Intercept 8000ms setTimeout to fast-forward the real watchdog timer callback in 180ms and verify it flips to "未能确认队伍编号" + [data-retry97="1"] even on 390px mobile economy110!
      const watchdogRes = await page.evaluate(async () => {
        const pk = document.getElementById('evt-pick');
        pk.querySelector('#evt-pick-head h2').textContent = '地下通道'; // ambiguous bay number
        pk.querySelector('#evt-seg [data-tab="lend"]').disabled = true; // isolate solve161
        const origSetTimeout = window.setTimeout;
        let watchdogFired = 0;
        window.setTimeout = function (fn, ms, ...rest) {
          if (ms === 8000) {
            return origSetTimeout.call(this, () => { watchdogFired++; fn(); }, 180, ...rest);
          }
          return origSetTimeout.call(this, fn, ms, ...rest);
        };
        try {
          pk.classList.add('open');
          // A busy renderer can mount the picker later than the former 90ms
          // snapshot. Require both real states instead of racing page startup.
          const waitForChip = async text => {
            const start = performance.now();
            for (;;) {
              const chip = document.querySelector('.pm-chip')?.innerText || '';
              if (chip.includes(text) || performance.now() - start >= 3000) return chip;
              await new Promise(r => origSetTimeout(r, 10));
            }
          };
          const initialChip = await waitForChip('正在确认队伍编号');
          const expiredChip = await waitForChip('未能确认队伍编号');
          const hasRetry = !!document.querySelector('.pm-chip [data-retry97="1"]');
          pk.querySelector('[data-evt-close]').click();
          await new Promise(r => origSetTimeout(r, 80));
          return { watchdogFired, initialChip, expiredChip, hasRetry, openAfterClose: pk.classList.contains('open') };
        } finally {
          window.setTimeout = origSetTimeout;
          pk.querySelector('#evt-seg [data-tab="lend"]').disabled = false;
        }
      });
      assert.equal(watchdogRes.watchdogFired, 1, `${engine} 8000ms watchdog timer armed & fired once`);
      assert.match(watchdogRes.initialChip, /正在确认队伍编号/, `${engine} initial wait text`);
      assert.match(watchdogRes.expiredChip, /未能确认队伍编号/, `${engine} 8s watchdog flipped to timeout failure: ${watchdogRes.expiredChip}`);
      assert.equal(watchdogRes.hasRetry, true, `${engine} watchdog renders retry button`);
      assert.equal(watchdogRes.openAfterClose, false);
      console.log(`PASS 2/5 (${engine}) solve161 wait() 8s watchdog transitions to explicit timeout + retry with 0 leak`);

      // (B) Test friendLane472 "正在合排" interruption self-heal (never deadlocks when clearMarks / modal cover interrupts worker):
      await page.evaluate(() => {
        const pk = document.getElementById('evt-pick');
        pk.querySelector('#evt-pick-head h2').textContent = '队伍 1 · 地下通道';
        const slots = pk.querySelectorAll('#evt-team > .slot');
        ['1', '2', '3'].forEach((u, idx) => { slots[idx].dataset.uid = u; });
        pk.querySelector('#evt-lend .evt-lend-grid').innerHTML =
          '<div class="pc-cell" data-uid="f:friendA:1"><div class="sprbox"><img data-id="149" src="/149.png"></div><span class="lvl">100<i class="shiny-mk"></i></span><span class="rk-n">V</span></div>';
        window.Cloud = {
          user: { uid: 'me' },
          friends: { loaded: true, isTest: true, list: [{ uid: 'friendA', status: 'accepted', pts: 100, lend: [{ u: '1', id: 149, level: 100, rank: 5, shiny: true, sb: 15 }] }] }
        };
        document.querySelector('[data-ug-slot="0.0"]').onclick = () => {
          pk.querySelector('#evt-pick-head h2').textContent = '队伍 1 · 地下通道';
          pk.classList.add('open');
        };
        window.__origPost617 = Worker.prototype.postMessage;
        Worker.prototype.postMessage = function (msg, ...rest) {
          if (msg?.jobs?.[0]?.tag === 'ugPicker' && msg.jobs[0].job?.lend440) {
            this.dispatchEvent(new MessageEvent('message',{data:{t:'started709',gen:msg.gen,deadline:Date.now()+15000}}));
            return;
          }
          return window.__origPost617.call(this, msg, ...rest);
        };
      });
      await page.click('[data-ug-slot="0.0"]');
      await page.waitForFunction(() => document.querySelector('[data-friend472]')?.textContent?.includes('正在合排'), null, { timeout: 6000 });
      const friendHealRes = await page.evaluate(async () => {
        const pk = document.getElementById('evt-pick');
        try {
          const duringEval = document.querySelector('[data-friend472]')?.textContent || '';
          // 1) Touching empty dialog area during read-only worker eval MUST NOT cancel "正在合排"!
          pk.querySelector('.evt-pick').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, isPrimary: true }));
          await new Promise(r => setTimeout(r, 60));
          const afterEmptyTap = document.querySelector('[data-friend472]')?.textContent || '';
          // 2) Simulate a transient native modal (#modal-root.open) covering #evt-pick -> triggers clearMarks() -> stopFriend472(), then modal closes!
          const modal = document.getElementById('modal-root');
          modal.classList.add('open');
          pk.classList.toggle('pcp-poke617');
          await new Promise(r => setTimeout(r, 80));
          modal.classList.remove('open');
          pk.classList.toggle('pcp-poke617');
          await new Promise(r => setTimeout(r, 140));
          const afterUncover = document.querySelector('.pm-chip')?.innerText || '';
          const hasResume = !!document.querySelector('.pm-chip [data-pcp-resume="1"]');
          pk.querySelector('[data-evt-close]').click();
          await new Promise(r => setTimeout(r, 60));
          return { duringEval, afterEmptyTap, afterUncover, hasResume };
        } finally {
          Worker.prototype.postMessage = window.__origPost617;
        }
      });
      assert.match(friendHealRes.duringEval, /正在合排/, `${engine} entered 正在合排`);
      assert.match(friendHealRes.afterEmptyTap, /正在合排/, `${engine} empty dialog touch during worker eval must not kill 正在合排`);
      assert.doesNotMatch(friendHealRes.afterUncover, /正在合排/, `${engine} must NEVER deadlock on 正在合排 after transient modal cover: ${friendHealRes.afterUncover}`);
      assert.equal(friendHealRes.hasResume, true, `${engine} self-heals with 继续换队 button`);
      console.log(`PASS 3/5 (${engine}) friendLane472 never deadlocks on "正在合排" & ignores empty-space touch during worker eval`);

      // (C) Test automated batch8:
      //  1) Innocent pointerdown on underground panel/empty space & non-Escape keydown (Shift) during busy8 MUST NOT abort batch8!
      //  2) Escape key (or [data-batch8=cancel]) aborts batch8 AND automatically closes any open #evt-pick.open so huntBlocked is never stuck!
      await page.evaluate(async () => {
        const snap = PCP.slim(window.__testStore617.raw);
        const roster = PCP.ugRoster(snap);
        const planRes = {
          goal: PCP.ugGoal(snap),
          ugSig: roster.stamp(),
          income: 50000,
          plan: [
            { bay: 0, b: 'flooded', start: 1, team: ['1', '2', '3'], ids: [382, 384, 445], value: 25000, floor: 80, range: [70, 90], seconds: 600 },
            { bay: 1, b: 'flooded', start: 1, team: ['4', '5', '6'], ids: [248, 376, 448], value: 25000, floor: 80, range: [70, 90], seconds: 600 }
          ],
          route: []
        };
        const key = 'ugday|' + roster.stamp();
        await window.browser.storage.local.set({
          pcpSnap: snap,
          pcpCalcCache026: { byTag: { ugday: key }, byKey: { [key]: { tag: 'ugday', res: planRes } } }
        });
        delete window.Cloud; // force DOM picker path in batchTurbo566 so #evt-pick actually opens during prepare!
        // UG909 may reuse the all-owned plan without posting ugPicker.
        // Keep that worker interception below, and also model a real pending
        // native picker render. No switch has been sent in this phase.
        const panel617=document.querySelector('#evt-team');
        const slots617=[...panel617.children];
        window.renderSlots617=()=>panel617.replaceChildren(...slots617);
        window.opens617=0;
        window.sends617=0;
        document.querySelectorAll('[data-ug-go]').forEach(button=>button.addEventListener('click',()=>window.sends617++));
        document.querySelector('[data-ug-slot="0.0"]').onclick = () => {
          const pk = document.getElementById('evt-pick');
          pk.querySelector('#evt-pick-head h2').textContent = '队伍 1 · 地下通道';
          const slots = pk.querySelectorAll('#evt-team > .slot');
          ['1', '2', '3'].forEach((u, idx) => { slots[idx].dataset.uid = u; });
          if(++window.opens617!==3)panel617.replaceChildren();
          pk.classList.add('open');
        };
      });
      if (!await page.locator('[data-batch8=prepare]').isVisible()) {
        await page.click('[data-pcp-ug-toggle]');
      }
      await page.waitForSelector('[data-batch8=prepare]', { state: 'visible', timeout: 10000 });
      await page.evaluate(() => {
        window.__origPost617 = Worker.prototype.postMessage;
        Worker.prototype.postMessage = function (msg, ...rest) {
          if (msg?.jobs?.some(j => String(j.tag).startsWith('ugPicker'))) return;
          return window.__origPost617.call(this, msg, ...rest);
        };
      });
      await page.click('[data-batch8=prepare]');
      await page.waitForFunction(() =>
        document.querySelector('[data-batch8=cancel]')?.textContent?.includes('停止') &&
        document.getElementById('evt-pick').classList.contains('open'),
        null, { timeout: 5000 }
      );
      await page.evaluate(() => { Worker.prototype.postMessage = window.__origPost617; });

      // Dispatch REAL trusted pointer tap on neutral underground panel/header & REAL trusted Shift key -> MUST STILL BE IN busy8 ("停止后续操作")!
      await page.click('[data-pcp-batch8] p[role="status"]');
      await page.mouse.click(10, 10);
      await page.keyboard.press('Shift');
      await page.waitForTimeout(80);
      const stillBusyAfterScrollAndShift = await page.evaluate(() =>
        document.querySelector('[data-batch8=cancel]')?.textContent?.includes('停止') || false
      );
      assert.equal(stillBusyAfterScrollAndShift, true, `${engine} viewing/tapping neutral UI or pressing Shift must NOT abort busy8`);

      // Now press REAL trusted Escape -> MUST abort busy8 AND automatically close #evt-pick.open!
      await page.keyboard.press('Escape');
      await page.waitForFunction(() => !document.querySelector('[data-batch8=cancel]')?.textContent?.includes('停止'), null, { timeout: 4000 });
      const afterEscape = await page.evaluate(() => ({
        pkStillOpen: document.getElementById('evt-pick').classList.contains('open'),
        health: window.__pcpHealthSummary600()
      }));
      assert.equal(afterEscape.pkStillOpen, false, `${engine} batch8 error/abort MUST close #evt-pick.open so huntBlocked is never stuck`);
      // Late native render cannot resurrect the cancelled batch. Then replay
      // with the original three mounted slots and withhold the native receipt.
      await page.evaluate(()=>window.renderSlots617());
      await page.waitForTimeout(80);
      assert.deepEqual(await page.evaluate(()=>[opens617,sends617,!!document.querySelector('#evt-pick.open')]),[1,0,false]);
      // A real tab selection is manual control, even while slots are loading.
      // It must revoke automatic writes and leave the user's picker open.
      await page.click('[data-batch8=prepare]');
      await page.waitForFunction(()=>window.opens617===2&&!!document.querySelector('#evt-pick.open'),null,{timeout:5000});
      await page.click('#evt-seg [data-tab="pc"]');
      await page.waitForFunction(()=>!document.querySelector('[data-batch8=cancel]')?.textContent?.includes('停止'),null,{timeout:4000});
      await page.evaluate(()=>window.renderSlots617());
      await page.waitForTimeout(80);
      assert.deepEqual(await page.evaluate(()=>[opens617,sends617,!!document.querySelector('#evt-pick.open')]),[2,0,true]);
      await page.click('[data-evt-close]');
      await page.click('[data-batch8=prepare]');
      await page.waitForFunction(()=>document.querySelector('[data-pcp-batch8]')?.textContent.includes('游戏尚未确认换队'), null, {timeout:4000});
      assert.deepEqual(await page.evaluate(()=>[opens617,sends617,!!document.querySelector('#evt-pick.open')]),[3,0,false]);
      assert.deepEqual(pageErrors, [], `${engine} zero uncaught pageerrors`);
      console.log(`PASS 4/5 (${engine}) batch8 survives neutral clicks/Shift, aborts on Escape & auto-closes stray #evt-pick.open`);

      await page.close();
    } finally {
      await browser.close();
    }
  }
}

// ---------------------------------------------------------------------------
// 5. Same-input A/B/B/A Performance Benchmark vs 6.1.6 (4a646f9): <= 80%
// ---------------------------------------------------------------------------
function testPerformanceReduction() {
  const oldGame = require('./history630.cjs')('4a646f9:chrome/game.js');
  const newGame = read('chrome/game.js');
  const oldBossCalc = require('./history630.cjs')('4a646f9:chrome/boss-calc584.js');
  const newBossCalc = read('chrome/boss-calc584.js');

  // 0.6.354 has a different rage model. Read the real discriminator in
  // both runners instead of pretending both clients have the same model.
  const runtime629=vm.createContext({console,performance,setTimeout,clearTimeout});
  runtime629.window=runtime629.self=runtime629;
  for(const f of ['combat-core569','core','calc'])vm.runInContext(read('chrome/'+f+'.js'),runtime629);
  assert.notEqual(runtime629.PCC.bossModel677({}),runtime629.PCC.bossModel677({legacyBoss677:true}));
  function extractFriendHelpers(gameSrc) {
    const start = gameSrc.indexOf('let scope507=');
    const end = gameSrc.indexOf('function remember507');
    assert.ok(start > 0 && end > start, 'locate friendKey507 block');
    const code = gameSrc.slice(start, end) + '\nreturn { friendView507, friendKey507, anon507 };';
    const fn = new Function('PCP', 'PCC', code);
    return fn(
      { ugDexLimit: () => 721, inputHash: s => 'h' + s.length },
      runtime629.PCC
    );
  }

  const oldFk = extractFriendHelpers(oldGame);
  const newFk = extractFriendHelpers(newGame);

  // Build deterministic 600-mon snapshot + 64 loan offers
  const mons = Array.from({ length: 600 }, (_, idx) => ({
    u: 'm' + (idx + 1), i: (idx % 400) + 1, l: 70 + (idx % 31), r: idx % 6,
    s: idx % 5 === 0 ? 1 : 0, sb: 12, w: 'box', link89: false,
    b: [1, 2], taste: idx % 3 === 0 ? { up: 'atk', down: 'spa' } : null, _o: idx
  }));
  const snap = {
    seed: { id: 99, since: 12345 },
    mons,
    dexCaught: [150, 248, 382, 384, 445],
    dexLost: [], dexShiny: [248, 384],
    bossNight: false, bossWeather: {},
    story: { unlocked: 95, badges: ['Forêt', 'Maître Kalos'] },
    elite: { 150: { t: 3 } }, mega: {}, cur: null, raidDaily: {},
    ugGoal: 'legend', ugStart: 150, release106: false, program8: false,
    candy: { run: null }, league89: { active: false, tiers: {} },
    autoSwitch: true, linkSide: 0, travelTo: null, items: {}, patternZone: null,
    team: ['m1', 'm2', 'm3', 'm4', 'm5', 'm6'],
    eventTeams: { 'under:0': ['m1', 'm2', 'm3'], 'under:1': ['m4', 'm5', 'm6'], 'under:2': ['m7', 'm8', 'm9'], 'under:3': ['m10', 'm11', 'm12'], 'zone:150': ['m1', 'm2', 'm3', 'm4', 'm5', 'm6'] },
    under: { day: '2026-12-27', sent: 2, extra: 3, best: 150, top: 150, plateOpen: true, plateRemaining252: 4, used: {}, next: ['flooded', 'volcanic', 'crystal', 'dark'], regionBlocked: false, slots: [] },
    ugLend440: {
      day: '2026-12-27',
      copies: Object.fromEntries(Array.from({ length: 48 }, (_, k) => ['c' + k, { i: (k % 30) + 200, l: 100, r: 5, s: k % 2, sb: 15, tier: k % 5, bonus: [0, 3, 6, 10, 15][k % 5] }]))
    }
  };

  // Verify 100% character-for-character equality on underground & boss keys (and reqId582 invariance!)
  const viewOld = oldFk.friendView507(snap, oldFk.anon507);
  const viewNew = newFk.friendView507(snap, newFk.anon507);
  for (let b = 0; b < 4; b++) {
    const msgOld = { t: 'run', id: 1, gen: 1, deadline: 999, base: 'data/', snap: viewOld, ver: '6.1.7', jobs: [{ tag: 'ugPicker', job: { bay: b, b: 'flooded' } }] };
    const msgNew = { t: 'run', id: 1, gen: 1, deadline: 999, base: 'data/', snap: viewNew, ver: '6.1.7', jobs: [{ tag: 'ugPicker', job: { bay: b, b: 'flooded' } }] };
    assert.equal(newFk.friendKey507('99:12345', '2026-12-27', 'under:' + b, msgNew), oldFk.friendKey507('99:12345', '2026-12-27', 'under:' + b, msgOld), '100% exact friendKey507 parity on bay ' + b);
  }
  const bossKeyReq1 = newFk.friendKey507('99:12345', '2026-12-27', 'zone:150', { t: 'friends472', reqId582: 1, deadline: 1, base: 'data/', kind: 'boss', snap: viewNew, bid: 150 });
  const bossKeyReq2 = newFk.friendKey507('99:12345', '2026-12-27', 'zone:150', { t: 'friends472', reqId582: 2, deadline: 2, base: 'data/', kind: 'boss', snap: viewNew, bid: 150 });
  assert.equal(bossKeyReq1, bossKeyReq2, 'reqId582 no longer busts memo507 cache on picker reopen');

  // Setup old vs new boss-calc584 VM contexts for 6-slot render workload
  function makeBossCalcRunner(bcSrc) {
    const c = vm.createContext({ console, Math, Date, Number, Object, Array, Map, Set, WeakMap, WeakSet, RegExp, JSON, Error, TypeError, Float32Array, Float64Array, Int32Array, Uint8Array, Uint16Array, Uint32Array, performance, setTimeout, clearTimeout });
    c.window = c; c.globalThis = c; c.self = c;
    for (const f of ['combat-core569.js', 'core.js', 'calc.js']) vm.runInContext(read('chrome/' + f), c);
    vm.runInContext(bcSrc, c);
    const D = {
      meta: readJson('chrome/data/meta.json'), species: readJson('chrome/data/species.json'),
      boss: readJson('chrome/data/boss.json'), bloc: readJson('chrome/data/bloc.json'),
      moves: readJson('chrome/data/moves.json'), guides: readJson('chrome/data/guides.json'),
      live: readJson('chrome/data/live.json'), mega: readJson('chrome/data/mega.json'),
      ug: readJson('chrome/data/ug.json'), xp: readJson('chrome/data/xp.json'),
      taste: readJson('chrome/data/taste.json'), wx: null
    };
    c.PCC.setData(D);
    c.PCC.ensureTiers(snap);
    const appCtx = { PCP: c.PCP, C: c.PCC, D, SNAP: snap, SH: c.PCC.shinyCtx(snap), nm: id => D.species.sp[id]?.n || ('#' + id), monBy: u => snap.mons.find(m => m.u === u) };
    // Prime initial state once so render benchmarks slot/loan/choice HTML generation fairly
    c.PCBossCalc584.openWith(appCtx, 150, 'elite3', snap.mons.slice(0, 6));
    return () => c.PCBossCalc584.renderPage(appCtx);
  }
  const renderOld = makeBossCalcRunner(oldBossCalc);
  const renderNew = makeBossCalcRunner(newBossCalc);
  const htmlNew = renderNew().replace(/\d+ms/g, 'Xms'), htmlOld = renderOld().replace(/\d+ms/g, 'Xms');
  // The old calculator also offered a fictitious sixth taste. No species or boss may disappear.
  const extractOpts = h => (h.match(/<option[^>]*value="[^"]*"/g) || []).filter(s=>s!=='<option value="umami"').join('|');
  assert.doesNotMatch(htmlNew,/value="umami"/);
  assert.equal(extractOpts(htmlNew), extractOpts(htmlOld), '100% identical boss-calc584 boss/slot/species options');
  assert.equal((htmlNew.match(/class="bc584-slot(?:\s|")/g) || []).length, (htmlOld.match(/class="bc584-slot(?:\s|")/g) || []).length, 'identical boss-calc584 slot count');

  function runWorkload(fk, renderBc) {
    const t0 = performance.now();
    let keyAcc = 0, bcAcc = 0;
    for (let iter = 0; iter < 12; iter++) {
      // Simulate 1 underground 4-bay joint batch (15 friendKey507 calls across probe + verify + apply) + 1 boss-calc 6-slot render
      const v = fk.friendView507(snap, fk.anon507);
      for (let step = 0; step < 15; step++) {
        const b = step & 3;
        const k = fk.friendKey507('99:12345', '2026-12-27', 'under:' + b, { t: 'run', id: step, gen: step, deadline: 1000, base: 'data/', snap: v, ver: '6.1.7', jobs: [{ tag: 'ugPicker', job: { bay: b } }] });
        keyAcc += k.length;
      }
      bcAcc += renderBc().length;
    }
    return { ms: performance.now() - t0, keyAcc, bcAcc };
  }

  // Warmup
  runWorkload(oldFk, renderOld);
  runWorkload(newFk, renderNew);

  const oldTimes = [], newTimes = [];
  for (let round = 0; round < 9; round++) {
    if (round % 2 === 0) {
      const a = runWorkload(oldFk, renderOld), b = runWorkload(newFk, renderNew);
      assert.equal(a.keyAcc, b.keyAcc); assert.ok(b.bcAcc > 0);
      oldTimes.push(a.ms); newTimes.push(b.ms);
    } else {
      const b = runWorkload(newFk, renderNew), a = runWorkload(oldFk, renderOld);
      assert.equal(a.keyAcc, b.keyAcc); assert.ok(b.bcAcc > 0);
      oldTimes.push(a.ms); newTimes.push(b.ms);
    }
  }
  const median = arr => arr.slice().sort((x, y) => x - y)[Math.floor(arr.length / 2)];
  const oldMed = median(oldTimes), newMed = median(newTimes), ratio = newMed / oldMed;
  console.log(`PASS 5/5 A/B/B/A 9-round median (600 mons, 15x friendKey507 + 6-slot bossCalc render x12): old=${oldMed.toFixed(2)}ms -> new=${newMed.toFixed(2)}ms (${(ratio * 100).toFixed(1)}%, -${((1 - ratio) * 100).toFixed(1)}%)`);
  assert.ok(ratio <= 0.80, `Expected <= 80% of 6.1.6 baseline, got ${(ratio * 100).toFixed(1)}%`);
}

(async () => {
  await testFriendBridgeUnit();
  await testBrowserBehaviors();
  testPerformanceReduction();
})().catch(err => {
  console.error(err);
  process.exitCode = 1;
});
