'use strict';
// Real dual-browser (Chromium + Firefox) rendering & FPS benchmark + E2E verification for VX579.
// Constructs an offline 0.6.332-accurate DOM/CSS stress harness (910-cell Pokedex, 160-cell Bag,
// 60-row Map, 80-row Friends, full-viewport backdrop-filter/drop-shadow/infinite animations,
// #battle-log + #death-counter rapid updates, and simulated ShinyGlint 100ms forced-reflow loop
// gated by pokecatch-perf). Compares baseline (no VX579) vs VX579 enabled on identical workload.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const play = require(process.env.PCP_PLAYWRIGHT || 'playwright');

const ROOT = path.resolve(__dirname, '..');
const renderSrc = fs.readFileSync(path.join(ROOT, 'chrome/render-mode.js'), 'utf8');

function buildHarnessHtml() {
  return `<!doctype html>
<html lang="zh-Hans"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<style id="game-css">
  @keyframes bgShift { from { transform: translate3d(0,0,0); } to { transform: translate3d(60px,60px,0); } }
  @keyframes bob { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-4px); } }
  body { margin:0; background:#10182f; color:#fff; font:14px/1.4 system-ui; }
  body::before { content:""; position:fixed; inset:-120px 0 0 -120px; z-index:-1; pointer-events:none;
    background:repeating-linear-gradient(45deg,#182342 0 16px,#131c36 16px 32px);
    will-change:transform; animation:bgShift 4s linear infinite; }
  #app:has(#screen-adventure.active) > .topbar { margin-bottom:0px; }
  #app:has(#screen-adventure.active) > main { padding-top:0px; }
  #screen-adventure > .adv-side:not(:has(> :not(#chapter-btn, :empty))) { display:none; }
  body:has(#badge-stats:not(.folded):not([hidden])) { padding-left:214px; }
  body:has(#badge-stats.folded:not([hidden])) { padding-left:38px; }
  .screen { padding:8px; }
  .screen:not(.active) { opacity:0.99; }
  .arena-hud { position:sticky; top:0; background:#0c0e1680; backdrop-filter:blur(8px) saturate(1.2); padding:8px; border-radius:10px; box-shadow:0 4px 16px #0008; }
  #battle-log { min-height:28px; padding:6px; background:#1a223a; border-radius:6px; }
  #death-counter { display:flex; gap:6px; flex-wrap:wrap; margin-top:4px; }
  .dex-grid { display:grid; grid-template-columns:repeat(6,1fr); gap:6px; }
  .dex-cell { height:84px; background:#1b2440; border-radius:8px; padding:4px; box-shadow:0 2px 10px #0007; }
  .dex-cell img, .bag-cell img, .fr-row img { width:40px; height:40px; filter:drop-shadow(0 2px 6px #000b); animation:bob 1.8s ease-in-out infinite; }
  .bag-grid { display:grid; grid-template-columns:repeat(8,1fr); gap:4px; }
  .bag-cell { height:48px; background:#1e2948; border-radius:6px; box-shadow:0 1px 6px #0006; }
  .mp-row { height:64px; background:#1b2440; margin:4px 0; border-radius:8px; box-shadow:0 2px 8px #0006; }
  .fr-row { height:60px; background:#1b2440; margin:4px 0; border-radius:8px; box-shadow:0 2px 8px #0006; }
  canvas.weather-fx, canvas.shiny-glint { position:fixed; inset:0; pointer-events:none; }
  .season-fx i { position:fixed; width:6px; height:6px; background:#fff; animation:bob 2s linear infinite; }
  .vg-block { will-change:opacity; }
</style></head>
<body>
<div id="app">
  <header class="topbar"><div id="tabs"><button data-screen="adventure" class="active">Adv</button></div></header>
  <main>
    <section class="screen active" id="screen-adventure">
      <div class="adv-side"><button id="chapter-btn">Ch</button></div>
      <div class="arena-hud">
        <div id="battle-log">Init</div>
        <div id="death-counter"></div>
      </div>
      <div class="season-fx">${'<i></i>'.repeat(40)}</div>
      <canvas class="weather-fx" width="390" height="600"></canvas>
      <div id="team-rail"><div class="sprbox"><img src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw=="></div></div>
    </section>
    <section class="screen active" id="screen-pokedex">
      <div id="dex-regions"></div>
    </section>
    <section class="screen active" id="screen-bag">
      <div id="bag-panel"><div class="bag-grid" id="bag-grid"></div></div>
    </section>
    <section class="screen active" id="screen-map">
      <div class="map-body" id="map-body"></div>
    </section>
    <section class="screen active" id="screen-friends">
      <div class="fr-list" id="fr-list"></div>
    </section>
  </main>
</div>
<canvas class="shiny-glint" width="195" height="300"></canvas>
<aside id="badge-stats" hidden></aside>
<div id="modal-root"></div>
<div id="evt-pick"></div>
<div data-pcp="minbar"></div>
<script>
(function(){
  const px = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==';
  // 910 Pokedex cells across 6 regions (non-VGrid, matching 0.6.332)
  const dex = document.getElementById('dex-regions');
  let dexHtml = '';
  for (let r = 0; r < 6; r++) {
    dexHtml += '<div class="dex-region"><div class="dex-grid">';
    for (let i = 0; i < 152; i++) {
      const idx = r * 152 + i + 1;
      dexHtml += '<div class="dex-cell"><img src="' + px + '" alt="#' + idx + '"><span>#' + idx + '</span></div>';
    }
    dexHtml += '</div></div>';
  }
  dex.innerHTML = dexHtml;
  document.getElementById('bag-grid').innerHTML = Array.from({length: 160}, (_, i) =>
    '<div class="bag-cell"><img src="' + px + '" alt="i' + i + '"></div>').join('');
  document.getElementById('map-body').innerHTML = Array.from({length: 60}, (_, i) =>
    '<div class="mp-row"><span>Chapter ' + i + '</span></div>').join('');
  document.getElementById('fr-list').innerHTML = Array.from({length: 80}, (_, i) =>
    '<div class="fr-row"><img src="' + px + '" alt="f' + i + '"><span>Friend ' + i + '</span></div>').join('');

  // Simulate 0.6.332 game's t.Perf reading pokecatch-perf on boot (same contract as app.c66a5bfb29.js)
  let perfCfg = { weather: true, glint: true, bg: true, glass: true, banner: true };
  try {
    const raw = localStorage.getItem('pokecatch-perf');
    if (raw) perfCfg = { ...perfCfg, ...JSON.parse(raw) };
  } catch (_) {}
  window.__GAME_PERF_BOOT = perfCfg;
  window.__GLINT_SCANS = 0;
  window.__WEATHER_DRAWS = 0;

  // Simulate battle-log + death-counter rapid mutation workload + game background glint/weather work
  window.runWorkload = async function(iterations) {
    const log = document.getElementById('battle-log');
    const dc = document.getElementById('death-counter');
    const wCanvas = document.querySelector('canvas.weather-fx');
    const wCtx = wCanvas.getContext('2d');
    const dexImgs = document.querySelectorAll('#dex-regions .dex-cell img');
    const t0 = performance.now();
    let totalStyleLayoutMs = 0;
    for (let step = 0; step < iterations; step++) {
      const s0 = performance.now();
      // 1. Battle turn DOM update (mirrors game oo() + Lo())
      log.innerHTML = '<b>Turn ' + step + '</b> Pikachu used Thunderbolt! (' + (step * 17 % 999) + ' dmg)';
      dc.innerHTML = '<div class="dc-row"><span>💀 <b>' + (step % 7) + '</b></span><span>' + step + 'm</span></div>';
      // 2. If native glint is active, mirror ShinyGlint forced rect/hit-test scan
      if (perfCfg.glint) {
        window.__GLINT_SCANS++;
        for (let k = 0; k < 24; k++) {
          const img = dexImgs[(step * 7 + k) % dexImgs.length];
          const rect = img.getBoundingClientRect();
          if (rect.width > 0 && rect.top >= 0 && rect.top < 800) {
            document.elementFromPoint(rect.left + 2, rect.top + 2);
          }
        }
      }
      // 3. If native weather is active, mirror WeatherFx 2D canvas particle pass
      if (perfCfg.weather) {
        window.__WEATHER_DRAWS++;
        wCtx.clearRect(0, 0, wCanvas.width, wCanvas.height);
        wCtx.fillStyle = 'rgba(180,210,255,0.4)';
        for (let p = 0; p < 120; p++) {
          wCtx.fillRect((p * 19 + step * 5) % 390, (p * 31 + step * 9) % 600, 2, 8);
        }
      }
      // 4. Force layout read (simulating browser frame commit + style recalc)
      void log.offsetHeight;
      totalStyleLayoutMs += performance.now() - s0;
      if (step % 4 === 3) await new Promise(r => requestAnimationFrame(r));
    }
    const wallMs = performance.now() - t0;
    return { wallMs, workMs: totalStyleLayoutMs, glintScans: window.__GLINT_SCANS, weatherDraws: window.__WEATHER_DRAWS };
  };
  // Pure layout/style benchmark (identical JS mutations, no glint/weather diff) to isolate CSS containment + content-visibility + :has() gains
  window.runCssOnlyWorkload = function(iterations) {
    const log = document.getElementById('battle-log');
    const dc = document.getElementById('death-counter');
    const app = document.getElementById('app');
    const dex = document.getElementById('dex-regions');
    const t0 = performance.now();
    for (let step = 0; step < iterations; step++) {
      log.innerHTML = '<b>CSS Turn ' + step + '</b> damage ' + (step * 13);
      dc.innerHTML = '<div class="dc-row"><b>' + step + '</b></div>';
      app.dataset.tick = String(step & 1);
      void log.offsetHeight;
      void dex.offsetHeight;
    }
    return performance.now() - t0;
  };
})();
</script></body></html>`;
}

async function measureOne(browser, withBoost, engine) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: engine === 'chromium' });
  const page = await ctx.newPage();
  const html = buildHarnessHtml();
  await page.route('https://pokecatch-online.app/**', route =>
    route.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: html })
  );
  await page.goto('https://pokecatch-online.app/', { waitUntil: 'domcontentloaded' });

  if (withBoost) {
    // Exercise the optional decoration setting explicitly. Default boost is page-only.
    await page.evaluate(src => {
      window.PCP = {};
      (0, eval)(src);
      const line = document.querySelector('[data-pcp=minbar]');
      PCP.hudVisibility540({ line, dead: () => false, onVis: () => {} });
      window.__rm = PCP.renderMode519({
        dead: () => false, onVis: () => {}, syncWatch: () => {},
        state: { paused: false, pureAFK: false, waiting: false, synced: true }
      });
      if(localStorage.getItem('pokecatch-perf')!==null)throw Error('unsolicited native change');
      window.__rm.changeNative(true);
      window.__rm.enhanceImages(true);
    }, renderSrc);

    // Reload once so the game's boot picks up synced pokecatch-perf (real player session after reload)
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.evaluate(src => {
      window.PCP = {};
      (0, eval)(src);
      const line = document.querySelector('[data-pcp=minbar]');
      PCP.hudVisibility540({ line, dead: () => false, onVis: () => {} });
      window.__rm = PCP.renderMode519({
        dead: () => false, onVis: () => {}, syncWatch: () => {},
        state: { paused: false, pureAFK: false, waiting: false, synced: true }
      });
      window.__rm.enhanceImages(true);
    }, renderSrc);
  }

  // Warmup
  await page.evaluate(() => { window.runCssOnlyWorkload(8); return window.runWorkload(8); });
  const res = await page.evaluate(async () => {
    const cssOnlyMs = window.runCssOnlyWorkload(60);
    const m = await window.runWorkload(48);
    const info = window.__rm ? window.__rm.info() : null;
    const sampleDexImg = document.querySelector('#dex-regions .dex-cell img');
    const logContain = getComputedStyle(document.getElementById('battle-log')).contain;
    const dexCv = getComputedStyle(document.querySelector('#dex-regions .dex-cell')).contentVisibility;
    const hudBlur = getComputedStyle(document.querySelector('.arena-hud')).backdropFilter;
    const rafNative = /\[native code\]/.test(Function.prototype.toString.call(window.requestAnimationFrame));
    const saveUntouched = localStorage.getItem('gachamon-save-v1') === null;
    return {
      ...m, cssOnlyMs, info,
      imgDecoding: sampleDexImg?.decoding || '',
      logContain, dexCv, hudBlur, rafNative, saveUntouched,
      bootPerf: window.__GAME_PERF_BOOT
    };
  });
  await ctx.close();
  return res;
}

async function runEngine(engine) {
  const browser = await play[engine].launch();
  try {
    // Alternating A/B/A/B measurement to cancel thermal/scheduling jitter
    const baseRuns = [], boostRuns = [];
    for (let r = 0; r < 2; r++) {
      baseRuns.push(await measureOne(browser, false, engine));
      boostRuns.push(await measureOne(browser, true, engine));
    }
    const avg = (arr, k) => arr.reduce((s, x) => s + x[k], 0) / arr.length;
    const baseWork = avg(baseRuns, 'workMs');
    const boostWork = avg(boostRuns, 'workMs');
    const ratio = boostWork / baseWork;
    const baseCss = avg(baseRuns, 'cssOnlyMs');
    const boostCss = avg(boostRuns, 'cssOnlyMs');
    const cssRatio = boostCss / baseCss;
    const last = boostRuns[boostRuns.length - 1];

    // Functional & safety assertions
    assert.equal(last.rafNative, true, engine + ': rAF must remain [native code]');
    assert.equal(last.saveUntouched, true, engine + ': gachamon-save-v1 untouched');
    assert.equal(last.bootPerf.glint, false, engine + ': native glint disabled on reload');
    assert.equal(last.bootPerf.weather, false, engine + ': native weather disabled on reload');
    assert.equal(last.glintScans, 0, engine + ': 0 forced-reflow glint scans');
    assert.equal(last.weatherDraws, 0, engine + ': 0 weather canvas draws');
    assert.equal(last.imgDecoding, 'async', engine + ': dex images decoding=async');
    assert.ok(last.logContain === 'content' || (last.logContain.includes('layout') && last.logContain.includes('paint')), engine + ': battle-log contained, got ' + last.logContain);
    assert.equal(last.dexCv, 'auto', engine + ': dex-cell content-visibility=auto');
    assert.ok(last.hudBlur === 'none' || last.hudBlur === '', engine + ': arena-hud backdrop-filter disabled');
    assert.ok(last.info.scopedRules >= 5, engine + ': :has() rules scoped, got ' + last.info.scopedRules);
    assert.ok(ratio <= 0.80, `${engine}: workMs ratio ${ratio.toFixed(3)} exceeded 0.80 target (${baseWork.toFixed(1)} -> ${boostWork.toFixed(1)} ms)`);

    console.log(
      `PASS vx579-ui ${engine}: fullWork ${baseWork.toFixed(1)} -> ${boostWork.toFixed(1)} ms (${(ratio * 100).toFixed(1)}%, -${((1 - ratio) * 100).toFixed(1)}%) | ` +
      `cssLayoutOnly ${baseCss.toFixed(1)} -> ${boostCss.toFixed(1)} ms (${(cssRatio * 100).toFixed(1)}%, -${((1 - cssRatio) * 100).toFixed(1)}%) | ` +
      `glintScans ${baseRuns[0].glintScans}->${last.glintScans} | weatherDraws ${baseRuns[0].weatherDraws}->${last.weatherDraws} | ` +
      `scoped :has()=${last.info.scopedRules} | lazyImgs=${last.info.lazyImgs}`
    );
  } finally {
    await browser.close();
  }
}

(async () => {
  const targets = process.argv[2] ? [process.argv[2]] : ['chromium', 'firefox'];
  for (const eng of targets) await runEngine(eng);
})().catch(e => { console.error(e); process.exitCode = 1; });
