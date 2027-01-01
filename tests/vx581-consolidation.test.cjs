'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.resolve(__dirname, '..');
const ch = p => path.join(root, 'chrome', p);
const read = p => fs.readFileSync(path.join(root, p), 'utf8');

// 1. 3-Engine deduplication & single-source engine-data570.js factories
{
  const ed = read('chrome/engine-data570.js');
  const ce = read('chrome/candy-engine.js');
  const ge = read('chrome/giant-engine.js');
  const te = read('chrome/tower-engine.js');
  const combined = Buffer.byteLength(ed) + Buffer.byteLength(ce) + Buffer.byteLength(ge) + Buffer.byteLength(te);
  assert.ok(combined < 2100000, '3 engines + engine-data570 must be < 2.1 MB (was 2.505 MB), got ' + combined);
  for (const fn of ['__pcpEngineHabitats570', '__pcpEngineChapters570', '__pcpEngineKalos581', '__pcpEngineTypes581', '__pcpEngineStatus581', '__pcpEngineMega581', '__pcpEngineBlocBoss581']) {
    assert.ok(ed.includes(fn + '='), 'engine-data570.js must define ' + fn);
    assert.ok(ce.includes(fn), 'candy-engine.js must delegate to ' + fn);
    assert.ok(ge.includes(fn), 'giant-engine.js must delegate to ' + fn);
    assert.ok(te.includes(fn), 'tower-engine.js must delegate to ' + fn);
  }
  // Ensure SaveWire dead code stubbed in all 3 engines
  assert.ok(ce.includes('a.SaveWire=null') && !ce.includes('SaveWire=function('), 'candy-engine.js must stub dead SaveWire');
  assert.ok(ge.includes('a.SaveWire=null') && !ge.includes('SaveWire=function('), 'giant-engine.js must stub dead SaveWire');
  assert.ok(te.includes('a.SaveWire=null') && !te.includes('SaveWire=function('), 'tower-engine.js must stub dead SaveWire');
  // Ensure fresh-factory isolation (calling twice returns distinct objects)
  const g = { setTimeout: () => 0, setInterval: () => 0, performance: { now: () => 0 } };
  g.globalThis = g;
  vm.runInNewContext(ed, g);
  const a1 = { setTimeout: () => 0, setInterval: () => 0, performance: { now: () => 0 } };
  const a2 = { setTimeout: () => 0, setInterval: () => 0, performance: { now: () => 0 } };
  g.__pcpEngineTypes581(a1, x => x);
  g.__pcpEngineTypes581(a2, x => x);
  assert.ok(a1.TYPES && a2.TYPES && a1.TYPES !== a2.TYPES, 'factory must return isolated instances per engine');
  console.log('PASS 1/6 engine deduplication & factory isolation (' + combined + ' B)');
}

// 2. Combat-core569 single-source primitives & worker wiring
{
  const K = require('../chrome/combat-core569.js');
  assert.equal(K.TYPE_ZH.psychic, '超能力');
  assert.equal(K.TASTE_ITEM.rb, '彩虹宝可方块');
  assert.ok(K.EV_SB.has(493) && K.EV_MEGA.has(71501));
  assert.equal(K.evSingle(64602), 646);
  assert.equal(K.evKey({ i: 71501, s: 1 }), 'mega');
  assert.equal(K.evLegal([{ i: 643, s: 0 }, { i: 64602, s: 0 }]), false, 'Reshiram + White Kyurem illegal');
  assert.equal(K.evLegal([{ i: 643, s: 0 }, { i: 646, s: 0 }]), true, 'Reshiram + base Kyurem legal');
  assert.equal(K.evLegal([{ i: 70061, s: 0 }, { i: 70062, s: 0 }]), false, 'Two Megas illegal');
  assert.equal(K.fnv1a('candy|2026-12-27|1'), 4255075123);
  const r1 = K.pmRng(12345), r2 = K.pmRng(12345);
  assert.equal(r1(), r2());
  assert.ok(Math.abs(K.tasteCurve(25) - 0.2) < 1e-12);
  assert.ok(Math.abs(K.tasteMult({ up: { atk: 25 }, h: 'spa' }, 'atk', 0.2) - 1.2) < 1e-12);
  assert.ok(Math.abs(K.tasteMult({ up: { atk: 25 }, h: 'spa' }, 'spa', 0.2) - 0.8) < 1e-12);

  // Workers import combat-core569.js before calc.js/bloc.js
  for (const wf of ['chrome/save-worker.js', 'chrome/strategy.js', 'chrome/evtworker.js', 'chrome/worker.js']) {
    assert.ok(read(wf).includes('combat-core569.js'), wf + ' must import combat-core569.js');
  }
  // planner.html loads combat-core569.js before cf.js, and no config.js
  const html = read('chrome/planner.html');
  assert.ok(html.indexOf('combat-core569.js') < html.indexOf('cf.js'), 'combat-core569.js must load before cf.js');
  assert.ok(!html.includes('config.js'), 'dead config.js must be removed from planner.html');
  // app.js routes bloc worker through evtworker.js
  const app = read('chrome/app.js');
  assert.ok(app.includes("spawnWorker588('evtworker.js?") && app.includes("t:'blocSummary581'"));
  for (const file of ['chrome/app.js','chrome/game.js','chrome/bg.js'])
    assert.ok(!read(file).includes('blocworker.js'), file + ' must not dispatch the retired worker');
  assert.ok(read('chrome/evtworker.js').includes("m.t==='blocSummary581'"), 'evtworker.js must handle blocSummary581');
  console.log('PASS 2/6 combat-core569 shared primitives & worker consolidation');
}

// 3. Dead files deleted, manifests identical & clean, userscript pack slimmed
{
  for (const dead of ['hud-perf.js', 'config.js', 'icon-128.png', 'blocworker.js', 'away306.js', 'away309.html', 'away309.js', 'away310.html', 'away310.js']) {
    assert.equal(fs.existsSync(ch(dead)), false, 'dead file must be deleted: ' + dead);
  }
  const cm = JSON.parse(read('chrome/manifest.json'));
  const fm = JSON.parse(read('manifests/firefox-classic.json'));
  assert.deepEqual(cm.content_scripts, fm.content_scripts, 'chrome & firefox content_scripts must match');
  const cs = cm.content_scripts[0].js;
  assert.equal(new Set(cs).size, cs.length, 'each page script must be injected once');
  assert.ok(cs.indexOf('team-switch630.js') >= 0 && cs.indexOf('team-switch630.js') < cs.indexOf('game.js'));
  for (const removed of ['hud-perf.js', 'action-guard569.js', 'planner-store569.js']) {
    assert.ok(!cs.includes(removed), removed + ' must not be injected on game pages');
  }
  assert.equal(cm.web_accessible_resources.length, 1, 'chrome web_accessible_resources deduplicated');
  assert.ok(!fm.web_accessible_resources.includes('save-worker.js'), 'firefox web_accessible_resources deduplicated');
  const cb = read('scripts/classic-build.cjs');
  assert.ok(cb.includes("'recovery.js'") && cb.includes("'backup.html'"), 'classic-build.cjs must exclude extension-only files from userscript pack');
  console.log('PASS 3/6 dead files deleted & manifests/userscript pack cleaned');
}

// 4. Single PerformanceObserver('longtask') hub across render-mode, diag569, hud-health
{
  const diagSrc = read('chrome/diag569.js');
  assert.ok(!/\n  startObserver\(\);\n/.test(diagSrc), 'diag569.js must not eagerly start a PerformanceObserver on load');
  const rmSrc = read('chrome/render-mode.js');
  assert.ok(rmSrc.includes('onLongTask581'), 'render-mode.js must expose shared PCP.onLongTask581 hub');
  const hhSrc = read('chrome/hud-health.js');
  assert.ok(hhSrc.includes("perfRow.setAttribute('data-pcp','perfline')"), 'hud-health.js must host merged perfline');
  assert.ok(hhSrc.includes('onLongTask581'), 'hud-health.js must subscribe to shared longtask hub');

  // Simulate loading diag569 + render-mode + hud-health in a shared context and count PerformanceObserver constructions
  let poCount = 0;
  let poCb = null;
  class MockPO {
    constructor(cb) { poCount++; poCb = cb; }
    observe() {}
    disconnect() {}
  }
  MockPO.supportedEntryTypes = ['longtask'];
  const subs = [];
  const ctx = {
    Math, Date, Number, String, Array, Object, Set, Map, JSON, Infinity, Error, RegExp,
    setTimeout: () => 1, clearTimeout: () => {},
    PerformanceObserver: MockPO,
    performance: { now: () => 100 },
    navigator: { userAgent: 'Chrome/130' },
    PCP: {}
  };
  ctx.globalThis = ctx;
  ctx.window = ctx;
  ctx.self = ctx;
  vm.runInNewContext(diagSrc, ctx);
  assert.equal(poCount, 0, 'diag569 load must construct 0 PerformanceObservers');
  // Simulate shared hub registration (as render-mode.js does)
  ctx.PCP.onLongTask581 = fn => { subs.push(fn); return () => {}; };
  ctx.PCPDiag569.exportBundle({ version: '5.5.0' });
  assert.equal(poCount, 0, 'diag569 exportBundle must reuse shared hub (0 new PerformanceObservers)');
  assert.equal(subs.length, 1, 'diag569 subscribed to shared longtask hub');
  subs[0](120);
  assert.equal(ctx.PCPDiag569.stats().longTasks, 1);
  assert.equal(ctx.PCPDiag569.stats().maxLongTaskMs, 120);
  const samp = ctx.PCP_DIAG570.createSampler(10000);
  samp.start();
  assert.equal(poCount, 0, 'sampler must reuse shared hub (0 new PerformanceObservers)');
  subs[1](85);
  assert.equal(samp.status().longTasks, 1);
  samp.stop();
  console.log('PASS 4/6 single PerformanceObserver hub verified (0 extra observers)');
}

// 5. UI consolidation static invariants
{
  const app = read('chrome/app.js');
  assert.ok(!app.includes('function display162('), 'redundant display162 wrapper removed');
  assert.ok(!app.includes('data-boost579='), 'duplicate boost toggle removed from health74');
  assert.ok(!app.includes('data-fold="home-level"'), 'duplicate home-level drawer removed from moreHome300');
  assert.ok(!app.includes("feed:'单宠喂糖'"), 'duplicate feed tab removed from trainingAdv567');
  assert.ok(app.includes("node.innerHTML=dexForms(exact)+'<p class=\"sub\""), 'duplicate tradeGuide107 removed from dex collection-advanced');
  assert.ok(!app.includes('function gainOverview162(){return `    <section class="card access86"><details class="secondary84" data-fold="overview84"><summary>收获记录与地图排行</summary>${focus8()}'), 'duplicate focus8/homeFlight removed from gainOverview162');
  const eg = read('chrome/endgame-view565.js');
  assert.ok(eg.includes("spot.dataset.roi570='1'") && eg.includes("spot.dataset.endgameToday565='1'"), 'endgame-view565 merges today spotlight & stock ROI into 1 card');
  const ps = read('chrome/planner-store569.js');
  assert.ok(!ps.includes('class="gs569-list"'), 'planner-store569 omits redundant 3rd top-5 list');
  const game = read('chrome/game.js');
  assert.ok(!game.includes("['dex:trade','交换心愿']"), 'nativeRoutes169 removes redundant dex:trade jump');
  console.log('PASS 5/6 UI card consolidation static invariants verified');
}

// 6. All chrome/*.js files remain strict LF and syntax-valid
{
  const dir = path.join(root, 'chrome');
  let jsCount = 0;
  for (const f of fs.readdirSync(dir)) {
    if (!f.endsWith('.js')) continue;
    const src = fs.readFileSync(path.join(dir, f), 'utf8');
    assert.ok(!src.includes('\r\n'), f + ' must use LF');
    new vm.Script(src, { filename: f });
    jsCount++;
  }
  console.log('PASS 6/6 all ' + jsCount + ' chrome/*.js files LF-clean & syntax-valid');
}
