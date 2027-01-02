'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.resolve(__dirname, '..');
const renderSrc = fs.readFileSync(path.join(ROOT, 'chrome/render-mode.js'), 'utf8');
const ui570Src = fs.readFileSync(path.join(ROOT, 'chrome/vx570-ui.js'), 'utf8');
const appSrc = fs.readFileSync(path.join(ROOT, 'chrome/app.js'), 'utf8');
const gameSrc = fs.readFileSync(path.join(ROOT, 'chrome/game.js'), 'utf8');

// 1. Strict safety redlines: never write gachamon-save-v1, never touch rAF/setTimeout/setInterval/performance.now
{
  assert.ok(!/gachamon-save-v1/.test(renderSrc), 'render-mode.js must never reference gachamon-save-v1');
  assert.ok(!/requestAnimationFrame\s*=|setTimeout\s*=|setInterval\s*=|performance\.now\s*=/.test(renderSrc),
    'render-mode.js must never monkey-patch native timing APIs');
  assert.ok(!renderSrc.includes('\r\n'), 'render-mode.js must use LF');
  console.log('PASS 1/5 safety redlines: zero save writes, zero native timing patches, LF clean');
}

// 2. syncNativePerf579 merges only the 5 background decor keys, backs up prior setting, and restores cleanly
{
  const store = new Map();
  const localStorage = {
    getItem: k => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => {
      assert.notEqual(k, 'gachamon-save-v1', 'must never write save key');
      store.set(k, String(v));
    },
    removeItem: k => store.delete(k)
  };
  const ctx = {
    globalThis: null,
    PCP: {},
    localStorage,
    document: { documentElement: {} }
  };
  ctx.globalThis = ctx;
  vm.runInNewContext(renderSrc, ctx);
  const sync = ctx.PCP.syncNativePerf579;
  assert.equal(typeof sync, 'function');

  // Case A: player already had custom pokecatch-perf (e.g. atk=true, evo=false, sleep=300000, weather=true, glint=true)
  const original = JSON.stringify({
    atk: true, capture: true, evo: false, intro: true, reward: true,
    weather: true, glint: true, alive: true, banner: true, bg: true, glass: true, sleep: 300000
  });
  store.set('pokecatch-perf', original);

  const r1 = sync(true);
  assert.equal(r1.synced, true);
  assert.equal(r1.changed, true);
  const patched = JSON.parse(store.get('pokecatch-perf'));
  // Only the 5 background decor keys disabled
  assert.equal(patched.weather, false);
  assert.equal(patched.glint, false);
  assert.equal(patched.bg, false);
  assert.equal(patched.glass, false);
  assert.equal(patched.banner, false);
  // Gameplay/combat prefs untouched
  assert.equal(patched.atk, true);
  assert.equal(patched.capture, true);
  assert.equal(patched.evo, false);
  assert.equal(patched.alive, true);
  assert.equal(patched.sleep, 300000);
  const backup=JSON.parse(store.get('pcp-perf-backup579'));
  assert.equal(backup.pcpDecor,2);
  assert.equal(backup.before,original);
  assert.equal(backup.applied,store.get('pokecatch-perf'));

  // Idempotent second call: no redundant change
  const r2 = sync(true);
  assert.equal(r2.synced, true);
  assert.equal(r2.changed, false);

  // Disable -> exact byte-for-byte restore
  const r3 = sync(false);
  assert.equal(r3.synced, false);
  assert.equal(r3.restored, true);
  assert.equal(store.get('pokecatch-perf'), original);
  assert.equal(store.has('pcp-perf-backup579'), false);

  // Case B: player had NO pokecatch-perf before -> absent restored on disable
  store.clear();
  const r4 = sync(true);
  assert.equal(r4.synced, true);
  assert.equal(JSON.parse(store.get('pcp-perf-backup579')).before,null);
  const r5 = sync(false);
  assert.equal(r5.restored, true);
  assert.equal(store.has('pokecatch-perf'), false);
  assert.equal(store.has('pcp-perf-backup579'), false);
  console.log('PASS 2/5 syncNativePerf579 backup/merge/restore verified (both existing and absent cases)');
}

// 3. Full renderMode519 lifecycle in synthetic DOM: CSS rules, native classes restore, :has() rewrite, img async/lazy
{
  const store = new Map();
  const localStorage = {
    getItem: k => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => { assert.notEqual(k, 'gachamon-save-v1'); store.set(k, String(v)); },
    removeItem: k => store.delete(k)
  };
  function makeClassList(initial = []) {
    const s = new Set(initial);
    return {
      add: (...a) => a.forEach(x => s.add(x)),
      remove: (...a) => a.forEach(x => s.delete(x)),
      contains: x => s.has(x),
      toggle: (x, f) => { const on = f === undefined ? !s.has(x) : !!f; on ? s.add(x) : s.delete(x); return on; },
      list: () => [...s]
    };
  }
  const attrs = new Map();
  const root = {
    classList: makeClassList(['no-glass']), // Simulate player already having no-glass natively
    setAttribute: (k, v) => attrs.set(k, String(v)),
    removeAttribute: k => attrs.delete(k),
    hasAttribute: k => attrs.has(k),
    toggleAttribute: (k, f) => { const on = f === undefined ? !attrs.has(k) : !!f; on ? attrs.set(k, '') : attrs.delete(k); return on; }
  };
  const body = { classList: makeClassList() };
  let injectedStyle = null;
  const imgs = [
    { getAttribute: () => null, decoding: '', loading: '', complete: false },
    { getAttribute: k => (k === 'decoding' ? 'sync' : null), decoding: 'sync', loading: '', complete: true }
  ];
  const mockRules = [
    { type: 1, selectorText: '#app:has(#screen-adventure.active) > .topbar', style: { length: 1, marginBottom: '0px' } },
    { type: 1, selectorText: '#screen-adventure>.adv-side:not(:has(>:not(#chapter-btn,:empty)))', style: { length: 1, display: 'none' } }
  ];
  const ctx = {
    globalThis: null,
    PCP: {},
    localStorage,
    navigator: { userAgent: 'Mozilla/5.0 (Linux; Android 14; Mobile)', maxTouchPoints: 5, onLine: true },
    performance: { now: () => 5000 },
    CSS: { supports: () => true },
    URL,
    location: { origin: 'https://pokecatch-online.app' },
    Event: class Event { constructor(t) { this.type = t; } },
    window: {
      setTimeout: (fn) => { return 1; },
      clearTimeout: () => {},
      addEventListener: () => {},
      dispatchEvent: () => {}
    },
    document: {
      documentElement: root,
      body,
      head: { append: el => { injectedStyle = el; } },
      hidden: false,
      readyState: 'complete',
      styleSheets: [{ href: null, cssRules: mockRules }],
      createElement: tag => ({ tag, id: '', textContent: '' }),
      getElementById: () => null,
      querySelector: () => null,
      querySelectorAll: sel => (sel.includes('#dex-regions img') ? imgs : []),
      addEventListener: () => {}
    }
  };
  ctx.globalThis = ctx;
  vm.runInNewContext(renderSrc, ctx);

  let paused = false;
  const rm = ctx.PCP.renderMode519({
    dead: () => false,
    onVis: () => {},
    syncWatch: () => {},
    state: { get paused() { return paused; }, pureAFK: false, waiting: false, synced: true }
  });

  // Style rules include containment & non-VGrid large lists & pokedex
  assert.equal(store.has('pokecatch-perf'),false,'page acceleration alone cannot change native settings');
  assert.ok(injectedStyle && injectedStyle.textContent.includes('#battle-log'), 'battle-log containment injected');
  assert.deepEqual(injectedStyle.textContent.split(/[{}]/).filter(s=>s.includes('#dex-regions'))
    .map(s=>s.replace(/\/\*[\s\S]*?\*\//g,'').trim()),
    ['html[data-pcp-boost579] #dex-regions .dex-grid>.dex-cell'], 'never estimate heights on native VGrid cards or regions');
  assert.ok(injectedStyle.textContent.includes('.bag-grid .bag-cell'), 'bag-cell content-visibility injected');
  assert.ok(injectedStyle.textContent.includes('#screen-pokedex'), 'screen-pokedex selector fixed');
  assert.ok(injectedStyle.textContent.includes('will-change:auto!important'), 'will-change stripped in lite');
  // GRID697 only skips an unscored box block with no open tooltip. Compare
  // the entire selector so a global selector grouped with it also fails.
  const relational = injectedStyle.textContent.replace(/\/\*[\s\S]*?\*\//g, '')
    .split(/[{}]/).filter(rule => /:has\s*\(/i.test(rule)).map(rule => rule.trim());
  assert.deepEqual(relational, [
    'html[data-pcp-boost579] body:not(.mon-sorting) #screen-team[data-pcp-grid697] #pc-grid:not(.vg-flat)>.vg-block:not(:has(>[data-pcp-native-score],.tip-host:is(:hover,:focus-within,.open)))'
  ], 'only the GRID697 block may use :has()');

  // Scoped :has() rules rewritten including adv-side
  assert.equal(mockRules[0].selectorText, '#app[data-pcp-adv557] > .topbar');
  assert.equal(mockRules[1].selectorText, '#screen-adventure > .adv-side[data-pcp-advside-empty579]');
  assert.equal(rm.info().scopedRules, 2);

  // Native classes added, preserving pre-existing no-glass
  assert.ok(root.classList.contains('no-bg'));
  assert.ok(root.classList.contains('no-weather'));
  assert.ok(root.classList.contains('no-glass'));
  assert.ok(body.classList.contains('still-banners'));
  assert.equal(root.hasAttribute('data-pcp-boost579'), true);

  // Image enhancement: sets decoding=async & loading=lazy only on unset/incomplete images
  const n = rm.enhanceImages(true);
  assert.equal(n, 1);
  assert.equal(imgs[0].decoding, 'async');
  assert.equal(imgs[0].loading, 'lazy');
  assert.equal(imgs[1].decoding, 'sync');

  // Turning boost off restores ONLY plugin-added classes & restores pokecatch-perf, keeps player's no-glass!
  rm.changeBoost(false);
  assert.equal(root.hasAttribute('data-pcp-boost579'), false);
  assert.equal(root.classList.contains('no-bg'), false);
  assert.equal(root.classList.contains('no-weather'), false);
  assert.equal(root.classList.contains('no-glass'), true, 'player pre-existing no-glass must not be removed');
  assert.equal(body.classList.contains('still-banners'), false);
  assert.equal(store.has('pokecatch-perf'), false, 'pokecatch-perf restored to absent');

  // Switching back on + full mode disables lite/pokecatch-perf cleanly while keeping zero-risk CSS boost
  rm.changeBoost(true);
  rm.change('full');
  assert.equal(root.hasAttribute('data-pcp-lite'), false);
  assert.equal(root.hasAttribute('data-pcp-boost579'), true);
  assert.equal(store.has('pokecatch-perf'), false, 'full mode restores pokecatch-perf');
  console.log('PASS 3/5 renderMode519 lifecycle, :has() rewrite, class restoration, and async/lazy images verified');
}

// 4. Settings UI (vx570-ui.js) exposes pcp-game-boost579 in allowlist and renders boost controls
{
  const ctx = { globalThis: null, localStorage: { getItem: () => null } };
  ctx.globalThis = ctx;
  vm.runInNewContext(ui570Src, ctx);
  assert.ok(ctx.PCP_UI570.PREF_ALLOWLIST.includes('pcp-game-boost579'), 'boost pref in allowlist');
  const html = ctx.PCP_UI570.settingsQuickHub({}, { health74: { mode: 'lite', boost: true, nativePerfRestartHint: true }, version: '5.4.0' });
  assert.ok(html.includes('data-s570-boost="1"'), 'boost toggle rendered');
  assert.ok(html.includes('data-s570-render="safe"'), 'safe render button rendered');
  assert.ok(html.includes('刷新游戏后'), 'restart hint shown when pokecatch-perf synced');
  console.log('PASS 4/5 vx570-ui.js settings hub & PREF_ALLOWLIST verified');
}

// 5. Wire check: app.js dispatches display & boost postMessages; game.js handles both before seed check
{
  assert.ok(appSrc.includes("action:'display',mode,owner:owner7()"), 'settings render button posts display to game.js');
  assert.ok(appSrc.includes("action:'boost',on,owner:owner7()"), 'settings boost button posts boost to game.js');
  assert.ok(gameSrc.includes("if(m.action==='boost'){smooth74.changeBoost(m.on);return pilotSend7('boost')}"), 'game.js handles boost command');
  const idxBoost = gameSrc.indexOf("if(m.action==='boost')");
  const idxSeed = gameSrc.indexOf("if(!saveSnapshot?.seed||m.owner!==PCP.ugOwner(saveSnapshot))return;", idxBoost - 200);
  assert.ok(idxBoost > 0 && idxSeed > idxBoost, 'display and boost work immediately before saveSnapshot.seed');
  console.log('PASS 5/5 app.js <-> game.js boost & display message wiring verified');
}
