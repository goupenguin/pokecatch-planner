'use strict';
// #89. Synthetic teams only. Run with node tests/skillview496.test.cjs [previous archive].
// Supply PCP_BUNDLE496 to additionally check the public 0.6.32 rule references.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const vm=require('node:vm'),{execFileSync}=require('node:child_process');
const repo=path.resolve(__dirname,'..');
const read=rel=>fs.readFileSync(path.join(repo,'chrome',rel),'utf8');
// Baseline (pre-fix) archive is optional: pass `node tests/skillview496.test.cjs <prev-archive>` to diff against a
// previous checkout. Otherwise we try `git show cca80ec` with a hard 5s timeout; if git is unavailable (pipe-
// restricted sandboxed runner) or a partial clone would fetch from the network, we skip the baseline diff instead
// of hanging — the patched-side assertions below remain the release gate.
const prior=rel=>{
  if(process.argv[2])return fs.readFileSync(path.join(process.argv[2],'chrome',rel),'utf8');
  try{return execFileSync('git',['-C',repo,'show','cca80ec:chrome/'+rel],{encoding:'utf8',maxBuffer:32<<20,timeout:5000,windowsHide:true});}
  catch{return null;}
};
const patchedCalc=read('calc.js'),baseCalc=require.main===module&&prior('calc.js'),coreSrc=read('core.js'),computeSrc=read('compute.js');
const patchedApp=read('app.js'),baseApp=require.main===module&&prior('app.js');
const giantSrc=read('giant.js'),decisionsSrc=read('decisions.js'),raidSrc=read('raid417.js');
new vm.Script(patchedApp, { filename: 'chrome/app.js (patched)' });
new vm.Script(patchedCalc, { filename: 'chrome/calc.js (patched)' });

const dataNames = ['meta', 'species', 'boss', 'xp', 'taste', 'evo', 'live', 'bloc', 'moves', 'ug', 'guides', 'mega', 'capture'];
const baseData = Object.fromEntries(dataNames.map(n => [n, JSON.parse(read('data/' + n + '.json'))]));
const LZT = JSON.parse(patchedCalc.match(/const LZT=(\{.*?\});/)[1]);

const tStart = performance.now();
const norm = v => JSON.parse(JSON.stringify(v));

function createAppRuntime(appSource, calcSource) {
  const storage = new Map();
  const docListeners = new Map();
  const winListeners = new Map();
  const timers = new Set();

  const localStorage = {
    getItem: k => (storage.has(k) ? storage.get(k) : null),
    setItem: (k, v) => { storage.set(String(k), String(v)); },
    removeItem: k => { storage.delete(String(k)); },
    clear: () => { storage.clear(); }
  };

  const mkEl = () => ({
    innerHTML: '',
    textContent: '',
    hidden: false,
    open: false,
    value: '',
    dataset: {},
    style: { setProperty() {}, removeProperty() {} },
    classList: { add() {}, remove() {}, toggle() {}, contains: () => false },
    children: [],
    childElementCount: 0,
    querySelector: () => null,
    querySelectorAll: () => [],
    appendChild() {}, append() {},
    replaceChildren() {},
    prepend() {},
    setAttribute() {},
    getAttribute: () => null,
    removeAttribute() {},
    getBoundingClientRect: () => ({ top: 0, bottom: 0, left: 0, right: 0, width: 0, height: 0 })
  });
  const elMap = new Map([['#tabs', mkEl()], ['#main', mkEl()], ['#hdr', mkEl()]]);
  // The planner keeps the group bar and replaces only its sibling tab row.
  const tabs=elMap.get('#tabs');
  const bar=tabs.firstElementChild=mkEl();
  bar.insertAdjacentHTML=(_,html)=>{
    const row=bar.nextElementSibling=mkEl();
    row.dataset.group86=html.match(/data-group86=["']?([\w-]+)/)?.[1];
    row.remove=()=>{bar.nextElementSibling=null};
  };
  tabs.appendChild=row=>{bar.nextElementSibling=row};
  const document = {
    hidden: false,
    readyState: 'complete',
    styleSheets: [], createElement: mkEl,
    body: mkEl(),
    documentElement: mkEl(),
    querySelector: s => elMap.get(s) || null,
    querySelectorAll: () => [],
    getElementById: id => elMap.get('#' + id) || null,
    addEventListener(type, fn) {
      if (!docListeners.has(type)) docListeners.set(type, []);
      docListeners.get(type).push(fn);
    },
    removeEventListener() {}
  };

  let workerCalls = 0;
  let lastWorkerSpec = null;
  let workerError = null;
  const ctx = {
    console, Math, Date, JSON, Object, Array, Map, Set, WeakMap,
    Number, String, Boolean, RegExp, Error, TypeError, RangeError,
    Int32Array, Uint8Array, Uint16Array, Float64Array, Float32Array,
    Promise, URL, URLSearchParams, encodeURIComponent, decodeURIComponent,
    structuredClone, performance, parseInt, parseFloat, isNaN, isFinite,
    setTimeout: (fn) => { const id = Symbol('t'); timers.add(id); return id; },
    clearTimeout: id => { timers.delete(id); },
    setInterval: () => Symbol('i'),
    clearInterval: () => {},
    requestAnimationFrame: () => 0,
    cancelAnimationFrame: () => {},
    localStorage,
    document,
    navigator: { userAgent: 'synthetic-test' },
    location: { href: 'http://localhost/planner.html', search: '', hash: '', hostname: 'localhost' },
    innerWidth: 1280,
    innerHeight: 800,
    scrollY: 0,
    scrollTo: () => {},
    matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {} }),
    ResizeObserver: class { observe() {} unobserve() {} disconnect() {} },
    MutationObserver: class { observe() {} disconnect() {} },
    IntersectionObserver: class { observe() {} unobserve() {} disconnect() {} },
    getComputedStyle: () => ({ getPropertyValue: () => '' }),
    history: { replaceState() {}, pushState() {} },
    addEventListener(type, fn) {
      if (!winListeners.has(type)) winListeners.set(type, []);
      winListeners.get(type).push(fn);
    },
    removeEventListener() {},
    fetch: () => Promise.reject(new Error('offline-test-no-fetch')),
    PCP_VERSION: '4.0.68-test',
    PCP_DATA_BASE: 'data/',
    PCR: { BJ: () => '00:00', bjWhen: () => '00:00', resetHM: () => '07:00', nextParis: () => Date.now() + 3600000 }
  };
  ctx.queueMicrotask = queueMicrotask;
  ctx.window = ctx;
  ctx.global = ctx;
  ctx.globalThis = ctx;
  ctx.self = ctx;
  ctx.parent = ctx;
  ctx.Worker = class SyntheticWorker {
    constructor(url) {
      this.url = url;
      this.terminated = false;
    }
    postMessage(msg) {
      if (this.terminated) return;
      if (msg.t === 'skillAudit') {
        workerCalls++;
        lastWorkerSpec = structuredClone(msg.spec);
        workerError = null;
        try {
          const res = ctx.PCC.skillAudit(msg.spec);
          this.onmessage?.({ data: { t: 'skillResult', res } });
        } catch (err) {
          workerError = err;
          this.onmessage?.({ data: { t: 'fail', err: err.message } });
        }
      }
    }
    terminate() { this.terminated = true; }
  };

  for (const src of [read('combat-core569.js'), coreSrc, calcSource, computeSrc, giantSrc, decisionsSrc, raidSrc]) {
    vm.runInNewContext(src, ctx);
  }
  const data = structuredClone(baseData);
  ctx.PCC.validateCombat(data);
  ctx.PCC.setData(data);
  ctx.PCJ.setData(data);

  // Inject read/test harness hook strictly in memory right before closing IIFE of app.js
  const closing = '\n})();';
  const lastIdx = appSource.lastIndexOf(closing);
  assert(lastIdx > 0, 'failed to locate app.js IIFE end');
  const hookedApp = appSource.slice(0, lastIdx) + `
window.__TEST_HOOK = {
  setEnv(d, snap) { D = d; SNAP = snap; SH = snap ? C.shinyCtx(snap) : null; C.setTiers(snap); BLC = null; },
  setPicked(p) { picked94 = p; },
  setBopen(b) { BOPEN = b; },
  skill93: (...a) => skill93(...a),
  skillCard: (...a) => skillCard(...a),
  stored94: (...a) => stored94(...a),
  shelf94: (...a) => shelf94(...a),
  bossTier: (...a) => bossTier(...a),
  legStage: (...a) => legStage(...a),
  legendCaptureInfo: (...a) => legendCaptureInfo(...a),
  bossList0: (...a) => bossList0(...a),
  skillSpecs,
  skillResults,
  getFailed: () => skillFailed,
  clearCaches() { skillSpecs.clear(); skillResults.clear(); skillFailed = ''; }
};` + appSource.slice(lastIdx);

  vm.runInNewContext(hookedApp, ctx);
  const hook = ctx.__TEST_HOOK;

  function clickSkillButton(html) {
    const m = /data-skill="([^"]+)"/.exec(html);
    assert(m, 'expected data-skill button in HTML: ' + html);
    const key = m[1];
    const target = {
      dataset: { skill: key },
      closest: sel => (sel === '[data-skill]' ? target : null)
    };
    for (const fn of docListeners.get('click') || []) {
      fn({ target });
    }
    return key;
  }

  return {
    ctx,
    hook,
    data,
    storage,
    PCC: ctx.PCC,
    PCP: ctx.PCP,
    PCDecisions: ctx.PCDecisions,
    clickSkillButton,
    getWorkerStats: () => ({ workerCalls, lastWorkerSpec, workerError }),
    setSnap(snap) { hook.setEnv(data, snap); }
  };
}

module.exports={createAppRuntime:()=>createAppRuntime(patchedApp,patchedCalc),mkSnap,extractKey};
if (require.main!==module) return;
const rt = createAppRuntime(patchedApp, patchedCalc);
const baseRt = (baseApp && baseCalc) ? createAppRuntime(baseApp, baseCalc) : null;

function extractKey(html) {
  const m = /data-(?:skill|tip93)="([^"]+)"/.exec(html);
  return m ? m[1] : null;
}

function mkSnap(extra = {}) {
  return {
    seed: { id: 'syn492', since: 1700000000000 },
    dexCaught: [],
    dexShiny: [],
    mons: [],
    team: [],
    elite: {},
    eventTeams: {},
    bossNight: false,
    bossWeather: {},
    story: { unlocked: 100, chapter: 100, badges: [] },
    readAt: 1766600000000,
    ...extra
  };
}

// =========================================================================
// SUITE 1: 保留客席 (Guest Preservation — Legal & Illegal + Baseline Diff)
// =========================================================================
let suite1 = 0;
{
  const baseIds = [644, 74601, 71, 465, 598, 470];
  const shiny70 = Object.values(baseData.species.regions).flatMap(r => r.ids.slice(0, Math.ceil(r.ids.length * 0.7)));
  const snapMegaChroma = mkSnap({
    // This guest fixture predates the 0.6.354 rage and shiny stat changes.
    legacyBoss677: true,
    dexCaught: [73821],
    dexShiny: shiny70,
    elite: { 73821: { mcCaught: true, t: 5 } }
  });
  rt.setSnap(snapMegaChroma);
  if (baseRt) baseRt.setSnap(snapMegaChroma);

  const mkTeam = patchSlot2 => baseIds.map((i, u) => ({
    i, u: 'own-' + u, l: 99, r: 5, s: true, b: [], ...(u === 2 ? patchSlot2 : {})
  }));

  // With the archived raid HP the level-100 control already wins over 98%.
  // No change can satisfy the two-point rule. Keep that case and also try
  // level 99, where the same move still provides a measurable improvement.
  rt.hook.clearCaches();
  const maxTeam = mkTeam({}).map(m => ({ ...m, l: 100 }));
  const maxOpts = { bid: 73821, live: { tier: 5, chroma: true } };
  const maxKey = rt.clickSkillButton(rt.hook.skill93(maxTeam, maxOpts));
  const maxResult = rt.hook.skillResults.get(maxKey);
  assert(maxResult.current.win > .98 && maxResult.current.win < 1);
  assert.equal(maxResult.changes.length, 0);
  assert.match(rt.hook.skill93(maxTeam, maxOpts), /保留当前招式/);
  assert.equal(rt.getWorkerStats().workerError, null);
  suite1++;

  // Control: owned slot 2 (71 Victreebel) SHOULD ban stun-spore vs 73821 T5 Chroma
  rt.hook.clearCaches();
  const ownedTeam = mkTeam({});
  const btnCtrl = rt.hook.skill93(ownedTeam, { bid: 73821, live: { tier: 5, chroma: true } });
  const keyCtrl = rt.clickSkillButton(btnCtrl);
  const resCtrl = rt.hook.skillResults.get(keyCtrl);
  assert(resCtrl && resCtrl.changes.some(c => c.i === 2 && c.key === 'stun-spore' && !c.enable),
    'control: owned slot 2 must ban stun-spore');
  const htmlCtrl = rt.hook.skill93(ownedTeam, { bid: 73821, live: { tier: 5, chroma: true } });
  assert(htmlCtrl.includes('原始盖欧卡 · 闪光档'), 'control: must display chroma target');
  assert(htmlCtrl.includes('3. 异色大食花 · <strong>关 麻痹粉</strong>'), 'control: must display slot 2 ban');
  assert(!htmlCtrl.includes('客席/盟友仅参与模拟'), 'control: no guest note when no guests');
  suite1++;

  // Baseline failure proof: unpatched app.js strips borrowed flag so slot 2 gets illegally edited!
  if (baseRt) {
    baseRt.hook.clearCaches();
    const borrowedTeam = mkTeam({ borrowed: true, u: 'f:secretFriendAlice', statMult: 1.08 });
    const baseBtn = baseRt.hook.skill93(borrowedTeam, { bid: 73821, live: { tier: 5, chroma: true } });
    const baseKey = extractKey(baseBtn);
    const baseSpec = baseRt.hook.skillSpecs.get(baseKey);
    assert.equal(baseSpec.team[2].borrowed, undefined, 'baseline bug: strips borrowed');
    assert.equal(baseSpec.team[2].u, '2', 'baseline bug: strips f: prefix');
    assert.equal(baseSpec.team[2].statMult, undefined, 'baseline bug: strips statMult');
    const baseRes = baseRt.PCC.skillAudit(baseSpec);
    assert(baseRes.changes.some(c => c.i === 2), 'baseline bug: illegally edits guest slot 2');
    suite1++;
  }

  // Patched: ALL 8 guest markers + statMult preserved, raw friend IDs sanitized, ZERO guest edits!
  const guestCases = [
    ['borrowed', { borrowed: true, statMult: 1.08 }, r => r.borrowed === true && r.statMult === 1.08],
    ['lent', { lent: true }, r => r.lent === true],
    ['bot', { bot: true }, r => r.bot === true],
    ['npc', { npc: true, statMult: 1.05 }, r => r.npc === true && r.statMult === 1.05],
    ['uid-f:', { u: 'f:secretAlice' }, r => r.u === 'f:2' && !JSON.stringify(r).includes('secretAlice')],
    ['uid-f-', { u: 'f-secretBob-0' }, r => r.u === 'f-2' && !JSON.stringify(r).includes('secretBob')],
    ['uid-rl-', { u: 'rl-secretCarol-1' }, r => r.u === 'rl-2' && !JSON.stringify(r).includes('secretCarol')],
    ['uid-npc472:', { u: 'npc472:secretBot' }, r => r.u === 'npc472:2' && r.npc === true && !JSON.stringify(r).includes('secretBot')]
  ];
  for (const [tag, patch, checkRow] of guestCases) {
    rt.hook.clearCaches();
    const team = mkTeam(patch);
    const btn = rt.hook.skill93(team, { bid: 73821, live: { tier: 5, chroma: true } });
    const key = rt.clickSkillButton(btn);
    const spec = rt.hook.skillSpecs.get(key);
    assert(checkRow(spec.team[2]), `${tag}: spec.team[2] guest metadata failed: ${JSON.stringify(spec.team[2])}`);
    assert(!JSON.stringify(spec).includes('own-0'), `${tag}: owned UID must stay canonical slot index`);
    const res = rt.hook.skillResults.get(key);
    assert(res, `${tag}: worker skillAudit must succeed`);
    assert(!res.changes.some(c => c.i === 2), `${tag}: must NEVER recommend change on guest slot 2`);
    assert(res.count < resCtrl.count, `${tag}: guest slot must add 0 choices`);
    const html = rt.hook.skill93(team, { bid: 73821, live: { tier: 5, chroma: true } });
    assert(html.includes('data-tip93="' + key + '"'), `${tag}: must render result card`);
    assert(!html.includes('3. 异色大食花'), `${tag}: HTML must never show change on guest slot 2`);
    assert(html.includes('客席/盟友仅参与模拟，不改其招式。'), `${tag}: must display guest protection note`);
    suite1++;
  }

  // All-guest team: succeeds cleanly with 0 choices & renders keep-current
  rt.hook.clearCaches();
  const allGuests = baseIds.map((i, u) => ({ i, u: 'f:friend' + u, l: 100, r: 5, s: true, borrowed: true, b: [] }));
  const agBtn = rt.hook.skill93(allGuests, { bid: 73821, live: { tier: 5, chroma: true } });
  const agKey = rt.clickSkillButton(agBtn);
  const agRes = rt.hook.skillResults.get(agKey);
  assert.equal(agRes.count, 0);
  assert.equal(agRes.changes.length, 0);
  const agHtml = rt.hook.skill93(allGuests, { bid: 73821, live: { tier: 5, chroma: true } });
  assert(agHtml.includes('保留当前招式'), 'all-guest team must render keep-current');
  assert(agHtml.includes('客席/盟友仅参与模拟，不改其招式。'));
  suite1++;

  // stored94 ignores guest mons
  assert.equal(rt.hook.stored94({ i: 71, l: 100, u: 'f:alice', b: [] }), '');
  assert.equal(rt.hook.stored94({ i: 71, l: 100, u: '1', borrowed: true, b: [] }), '');
  assert.equal(rt.hook.stored94({ i: 71, l: 100, u: '1', npc: true, b: [] }), '');
  assert(rt.hook.stored94({ i: 71, l: 100, u: 'own1', b: [] }).includes('大食花'));
  suite1++;

  // skillCard underground (biome) preserves guest flags & rejects illegal ug mode/team
  rt.hook.clearCaches();
  const ugTeam = [
    { i: 254, u: 'own0', l: 100, r: 5, s: false, b: [] },
    { i: 71, u: 'own1', l: 100, r: 5, s: false, borrowed: true, b: ['power-whip'] },
    { i: 382, u: 'f:secretBuddy', l: 100, r: 5, s: false, b: ['water-spout'] }
  ];
  const ugBtn = rt.hook.skillCard(ugTeam, { biome: 'flooded', start: 1 });
  const ugKey = rt.clickSkillButton(ugBtn);
  const ugSpec = rt.hook.skillSpecs.get(ugKey);
  assert.equal(ugSpec.team[1].borrowed, true);
  assert.equal(ugSpec.team[2].u, 'f:2');
  assert(!JSON.stringify(ugSpec).includes('secretBuddy'));
  const ugRes = rt.hook.skillResults.get(ugKey);
  assert(ugRes && ugRes.changes.every(c => c.i === 0), 'ug skillCard must never change guest slots');
  assert.equal(rt.hook.skillCard(ugTeam, { biome: 'flooded', start: 1, mode: { tier: 1 } }), '', 'ug rejects mode.tier');
  assert.equal(rt.hook.skillCard([...ugTeam, { i: 465, u: 'own3', l: 100, r: 5, b: [] }], { biome: 'flooded', start: 1 }), '', 'ug rejects 4 mons');
  assert.equal(rt.hook.skillCard([{ i: 70031, u: 'a', l: 100 }, { i: 70061, u: 'b', l: 100 }, { i: 149, u: 'c', l: 100 }], { biome: 'flooded', start: 1 }), '', 'ug rejects 2 megas');
  suite1++;
}

// =========================================================================
// SUITE 2: 传 daily472 (Daily Raid — Legal & Illegal + Baseline Diff)
// =========================================================================
let suite2 = 0;
{
  rt.setSnap(mkSnap());
  if (baseRt) baseRt.setSnap(mkSnap());

  // Baseline failure proof: unpatched app.js omits daily472 so bloc-overlap daily 297 throws in skillAudit
  const dailyTeam297 = [
    { i: 150, u: 'o0', l: 60, r: 0, s: false, b: ['psystrike', 'psychic'] },
    { i: 282, u: 'o1', l: 60, r: 0, s: false, b: [] },
    { i: 196, u: 'npc472:0', l: 60, r: 0, s: false, npc: true, b: ['psychic'] },
    { i: 65, u: 'f:ally1', l: 60, r: 0, s: false, borrowed: true, b: ['psychic'] },
    { i: 475, u: 'bot4', l: 60, r: 0, s: false, bot: true, b: [] },
    { i: 149, u: 'lent5', l: 60, r: 0, s: false, lent: true, b: [] }
  ];
  if (baseRt) {
    baseRt.hook.clearCaches();
    const base297Btn = baseRt.hook.skill93(dailyTeam297, { bid: 297, daily472: true });
    const base297Spec = baseRt.hook.skillSpecs.get(extractKey(base297Btn));
    assert.equal(base297Spec.daily472, undefined, 'baseline bug: never passes daily472');
    assert.throws(() => rt.PCC.skillAudit(base297Spec), /模型不可用/, 'ambiguous old daily 297 spec must be rejected');
    suite2++;
  }

  // Patched: 297 WITH daily472:true succeeds end-to-end; 297 WITHOUT daily472 is rejected!
  rt.hook.clearCaches();
  assert.equal(rt.hook.skill93(dailyTeam297, { bid: 297 }), '', 'bloc 297 without daily472 must be rejected');
  assert.equal(rt.hook.skillSpecs.size, 0, 'rejected call must not pollute skillSpecs');
  const btn297 = rt.hook.skill93(dailyTeam297, { bid: 297, daily472: true });
  const key297 = rt.clickSkillButton(btn297);
  const spec297 = rt.hook.skillSpecs.get(key297);
  assert.equal(spec297.daily472, true);
  assert.equal(spec297.mode, null);
  assert.equal(spec297.team[2].npc, true);
  assert.equal(spec297.team[3].borrowed, true);
  assert.equal(spec297.team[3].u, 'f:3');
  assert.equal(spec297.team[4].bot, true);
  assert.equal(spec297.team[5].lent, true);
  const res297 = rt.hook.skillResults.get(key297);
  assert(res297 && res297.changes.every(c => c.i < 2), 'daily 297 must only adjust owned slots 0..1');
  const html297 = rt.hook.skill93(dailyTeam297, { bid: 297, daily472: true });
  assert(html297.includes('铁掌力士 · 每日团战'), 'daily 297 HTML must show 每日团战');
  assert(html297.includes('客席/盟友仅参与模拟，不改其招式。'));
  suite2++;

  // Regular Daily Raid 75 (Graveler): both with and without explicit daily472 pass daily472:true
  const dailyTeam75 = [
    { i: 382, u: 'o0', l: 100, r: 0, s: false, b: ['water-pulse', 'aqua-tail', 'water-spout', 'hydro-pump', 'origin-pulse'] },
    { i: 25, u: 'o1', l: 100, r: 0, s: false, b: [] },
    // NPC intentionally duplicates species 25 (legal in daily472 because bossWin excludes npc from teamLegal!)
    { i: 25, u: 'npc472:0', l: 100, r: 0, s: false, b: ['thunderbolt'] },
    // Guest slot 3 has its grass attacks banned, yet MUST NOT be modified!
    { i: 71, u: 'f:ally', l: 100, r: 0, s: false, borrowed: true, b: ['leaf-blade', 'power-whip', 'razor-leaf', 'stun-spore'] },
    { i: 19, u: 'plain4', l: 100, r: 0, s: false, b: [] },
    { i: 10, u: 'plain5', l: 100, r: 0, s: false, b: [] }
  ];
  for (const extraOpts of [{ daily472: true }, {}]) {
    rt.hook.clearCaches();
    const btn75 = rt.hook.skill93(dailyTeam75, { bid: 75, ...extraOpts });
    const key75 = rt.clickSkillButton(btn75);
    const spec75 = rt.hook.skillSpecs.get(key75);
    assert.equal(spec75.daily472, true);
    assert.equal(spec75.team[2].npc, true, 'npc472: prefix must normalize npc:true for bossWin legality');
    const res75 = rt.hook.skillResults.get(key75);
    assert(res75 && res75.changes.every(c => c.i < 2), 'daily 75 must never change slots >= 2');
    assert(res75.changes.some(c => c.i === 0 && c.enable), 'daily 75 must restore owned slot 0 water move');
    const html75 = rt.hook.skill93(dailyTeam75, { bid: 75, ...extraOpts });
    assert(html75.includes('隆隆石 · 每日团战'));
    assert(html75.includes('1. 普通盖欧卡 · <strong>开 '));
    suite2++;
  }

  // All 16 bloc bosses rejected without daily472, accepted with daily472:true
  const legalDaily6 = [382, 254, 71, 465, 598, 470].map((i, u) => ({ i, u: 'd' + u, l: 60, r: 0, s: false, b: [] }));
  const blocIds = rt.data.boss.bosses.filter(id => rt.data.boss.kind[id] === 'bloc');
  assert.equal(blocIds.length, 16);
  for (const bid of blocIds) {
    rt.hook.clearCaches();
    assert.equal(rt.hook.skill93(legalDaily6, { bid }), '', `bloc ${bid} must reject without daily472`);
    assert.equal(rt.hook.skillSpecs.size, 0);
    const btn = rt.hook.skill93(legalDaily6, { bid, daily472: true });
    const spec = rt.hook.skillSpecs.get(extractKey(btn));
    assert.equal(spec.daily472, true, `bloc ${bid} with daily472:true must pass daily472`);
  }
  suite2++;

  // Illegal Daily Raid combinations: ALL rejected, zero skillSpecs leakage
  rt.hook.clearCaches();
  const sixLegends = [150, 384, 382, 383, 644, 643].map((i, u) => ({ i, u: 'L' + u, l: 100, r: 5, b: [] }));
  const twoOwnLegendsNpc = [
    { i: 382, u: '0', l: 100, r: 5, b: [] },
    { i: 150, u: '1', l: 100, r: 5, b: [] },
    { i: 71, u: '2', l: 100, r: 5, npc: true, b: [] },
    { i: 465, u: '3', l: 100, r: 5, npc: true, b: [] },
    { i: 598, u: '4', l: 100, r: 5, npc: true, b: [] },
    { i: 470, u: '5', l: 100, r: 5, npc: true, b: [] }
  ];
  const twoMegas = [70031, 70061, 71, 465, 598, 470].map((i, u) => ({ i, u: 'M' + u, l: 100, r: 5, b: [] }));
  assert.equal(rt.hook.skill93(sixLegends, { bid: 75, daily472: true }), '', 'reject 6 legends in daily');
  assert.equal(rt.hook.skill93(twoOwnLegendsNpc, { bid: 75, daily472: true }), '', 'reject 2 own legends in daily');
  assert.equal(rt.hook.skill93(twoMegas, { bid: 75, daily472: true }), '', 'reject 2 megas in daily');
  for (const badBid of [382, 64901, 73821, 493, 70801, 137, 233, 556, 707, 412, 415, 420, 421, 442, 446, 70031, 90125, 49301, 0, -1, '', true, null, undefined, '75x']) {
    assert.equal(rt.hook.skill93(legalDaily6, { bid: badBid, daily472: true }), '', `reject daily472 with bid=${String(badBid)}`);
  }
  for (const badMode of [{ tier: 1, chroma: false }, { tier: 5, chroma: true }, { tier: 0, chroma: true }, 'elite']) {
    assert.equal(rt.hook.skill93(legalDaily6, { bid: 75, daily472: true, live: badMode }), '', `reject daily with mode=${JSON.stringify(badMode)}`);
  }
  assert.equal(rt.hook.skillSpecs.size, 0, 'no rejected daily call may enter skillSpecs');
  suite2++;
}

// =========================================================================
// SUITE 3: 核合法解锁 (Unlocks & Stage Display — Official Rules Cross-Check)
// =========================================================================
let suite3 = 0;
{
  // Cross-check official public478-app.js rules
  if(process.env.PCP_BUNDLE496){
  const pub = fs.readFileSync(process.env.PCP_BUNDLE496, 'utf8');
  for (const frag of ['id:64901+ga', 'noElite:!0,chromaOf:649', 'aa(Tt.chromaOf)===3&&ue(Tt)==="done"?2:0']) {
    assert(pub.includes(frag), 'public478-app.js missing fragment: ' + frag);
  }
  }

  const fire1Leg = [250, 6, 609, 59, 136, 38].map((i, u) => ({ i, u: 'f' + u, l: 100, r: 5, s: false, b: [] }));
  const fire2Leg = [250, 643, 609, 59, 136, 38].map((i, u) => ({ i, u: 'g' + u, l: 100, r: 5, s: false, b: [] }));

  // Baseline bug proof on 64901: owning base 649 falsely shows Elite 1 in bossTier/legStage and ignores chroma unlock!
  if (baseRt) {
    baseRt.setSnap(mkSnap({
      dexCaught: [649, 64901],
      mons: [...fire1Leg, { i: 64901, u: 'drv', l: 100, r: 0, s: false, b: [] }],
      elite: { 649: { t: 5, cx: { caught: true } } }
    }));
    assert.equal(baseRt.hook.bossTier(64901).elite, 5); // baseline fell back to E[649] with done:1!
    assert.equal(baseRt.hook.bossTier(64901).done, 1, 'baseline bug: falsely treated 64901 as done from 649');
    baseRt.hook.clearCaches();
    const baseDrvBtn = baseRt.hook.skill93(fire1Leg, { bid: 64901 });
    assert.equal(baseRt.hook.skillSpecs.get(extractKey(baseDrvBtn)).mode, null, 'baseline bug: 64901 chroma sent mode:null');
    suite3++;
  }

  // Test ALL 4 Genesect Drives (64901..64904) across ALL 5 save states
  for (const bid of [64901, 64902, 64903, 64904]) {
    const driveMon = { i: bid, u: 'own-' + bid, l: 100, r: 0, s: false, b: [] };

    // State 1: normal (base 649 caught, drive NOT caught)
    rt.setSnap(mkSnap({ dexCaught: [649], mons: fire2Leg, elite: { 649: { t: 2 } } }));
    rt.hook.clearCaches();
    assert.equal(rt.hook.bossTier(bid).drive, 'normal');
    assert.equal(rt.hook.bossTier(bid).elite, 0);
    assert.equal(rt.hook.legStage(bid).lab, '普通捕捉');
    const bNorm = rt.hook.bossList0().find(x => x.bid === bid);
    assert.equal(bNorm.cleared, undefined);
    // Normal allows 2 legends (plain rule), rejects all elite & chroma
    const normBtn = rt.hook.skill93(fire2Leg, { bid });
    const normKey = extractKey(normBtn);
    assert.equal(rt.hook.skillSpecs.get(normKey).mode, null);
    assert(rt.hook.skill93(fire2Leg, { bid, live: { tier: 0, chroma: 0 } }).includes('data-skill='));
    for (const bad of [{ tier: 1, chroma: false }, { tier: 5, chroma: false }, { tier: 5, chroma: true }, { tier: 4, chroma: true }]) {
      assert.equal(rt.hook.skill93(fire1Leg, { bid, live: bad }), '', `drive ${bid} normal must reject ${JSON.stringify(bad)}`);
    }
    if (bid === 64901) {
      rt.clickSkillButton(normBtn);
      assert(rt.hook.skillResults.get(normKey), '64901 normal end-to-end skillAudit must succeed');
    }

    // State 2: locked (drive caught & owned, base 649 chroma NOT caught)
    rt.setSnap(mkSnap({
      dexCaught: [649, bid],
      mons: [...fire1Leg, driveMon],
      team: fire1Leg.map(m => m.u),
      elite: { 649: { t: 5, cx: { won: true, caught: false } } }
    }));
    rt.hook.clearCaches();
    const tLocked = rt.hook.bossTier(bid);
    assert.equal(tLocked.drive, 'locked');
    assert.equal(tLocked.elite, 0);
    assert.equal(rt.hook.legStage(bid).lab, '待本体异色');
    assert(rt.hook.legendCaptureInfo({ bid }, tLocked).includes('需先捕获本体盖诺赛克特异色'));
    assert.equal(rt.hook.skill93(fire1Leg, { bid }), '', `drive ${bid} locked rejects implicit`);
    assert.equal(rt.hook.skill93(fire1Leg, { bid, live: { tier: 5, chroma: true } }), '', `drive ${bid} locked rejects chroma`);
    assert.equal(rt.hook.skill93(fire1Leg, { bid, live: { tier: 0, chroma: false } }), '', `drive ${bid} locked rejects normal`);
    assert.equal(rt.hook.skillCard(fire1Leg, { bid, elite: true }), '', `drive ${bid} locked rejects skillCard`);
    assert.equal(rt.hook.skillSpecs.size, 0);
    rt.hook.setPicked({ owner: rt.PCP.ugOwner(mkSnap()), bid, ids: null });
    const shelfLocked = rt.hook.shelf94();
    assert(!shelfLocked.includes('data-skill='), `drive ${bid} locked shelf94 must not emit button`);
    assert(shelfLocked.includes('未解锁可复核的合法档位'), `drive ${bid} locked shelf94 must explain`);

    // State 3: released (dexCaught has bid & base 649 chroma caught, but mons does NOT own bid -> zone NOT done -> normal!)
    rt.setSnap(mkSnap({
      dexCaught: [649, bid],
      mons: fire1Leg,
      elite: { 649: { t: 5, cx: { caught: true } } }
    }));
    rt.hook.clearCaches();
    assert.equal(rt.hook.bossTier(bid).drive, 'normal', `drive ${bid} released must revert to normal`);
    assert.equal(rt.hook.skill93(fire1Leg, { bid, live: { tier: 5, chroma: true } }), '', `drive ${bid} released rejects chroma`);
    assert(rt.hook.skill93(fire1Leg, { bid }).includes('data-skill='), `drive ${bid} released allows normal`);

    // State 4: chroma unlocked (dexCaught + owned + base 649 chroma caught + drive chroma NOT caught)
    rt.setSnap(mkSnap({
      dexCaught: [649, bid],
      mons: [...fire2Leg, driveMon],
      team: fire2Leg.map(m => m.u),
      elite: { 649: { t: 5, cx: { caught: true } } }
    }));
    rt.hook.clearCaches();
    const tChroma = rt.hook.bossTier(bid);
    assert.equal(tChroma.drive, 'chroma');
    assert.equal(tChroma.elite, 5);
    assert.equal(rt.hook.legStage(bid).lab, '异色捕获 · 1%');
    const bChroma = rt.hook.bossList0().find(x => x.bid === bid);
    assert.equal(bChroma.cleared, false);
    assert.equal(bChroma.rule.maxLeg, 1);
    // Reject 2 legends in drive chroma (elite rule!), reject non-chroma tiers
    assert.equal(rt.hook.skill93(fire2Leg, { bid }), '', `drive ${bid} chroma must reject 2 legends`);
    for (const bad of [{ tier: 0, chroma: false }, { tier: 1, chroma: false }, { tier: 5, chroma: false }, { tier: 4, chroma: true }]) {
      assert.equal(rt.hook.skill93(fire1Leg, { bid, live: bad }), '', `drive ${bid} chroma rejects ${JSON.stringify(bad)}`);
    }
    // Legal implicit + explicit live:{tier:5, chroma:2}
    const chBtn = rt.hook.skill93(fire1Leg, { bid });
    const chKey = extractKey(chBtn);
    assert.deepEqual(norm(rt.hook.skillSpecs.get(chKey).mode), { tier: 5, chroma: true });
    assert(rt.hook.skill93(fire1Leg, { bid, live: { tier: 5, chroma: 2 } }).includes('data-skill='));
    // shelf94 filters 2-legend source team down to 1 legend and emits chroma spec!
    rt.hook.setPicked({ owner: rt.PCP.ugOwner(mkSnap()), bid, ids: null });
    const shelfChroma = rt.hook.shelf94();
    const shelfKey = extractKey(shelfChroma);
    assert(shelfKey, `drive ${bid} chroma shelf94 must emit skill93 button`);
    assert.deepEqual(norm(rt.hook.skillSpecs.get(shelfKey).mode), { tier: 5, chroma: true });
    assert.equal(rt.hook.skillSpecs.get(shelfKey).team.length, 5, 'shelf94 must filter 2nd legend out via elite limit');
    if (bid === 64901) {
      rt.clickSkillButton(chBtn);
      const chRes = rt.hook.skillResults.get(chKey);
      assert(chRes && chRes.current.n === 4000, '64901 chroma end-to-end skillAudit must succeed');
      const chHtml = rt.hook.skill93(fire1Leg, { bid });
      assert(chHtml.includes('盖诺赛克特 (水流卡带) · 闪光档'), '64901 chroma HTML must display 闪光档');
    }

    // State 5: done (drive chroma already caught)
    rt.setSnap(mkSnap({
      dexCaught: [649, bid],
      mons: [...fire1Leg, driveMon],
      elite: { 649: { t: 5, cx: { caught: true } }, [bid]: { cx: { caught: true } } }
    }));
    rt.hook.clearCaches();
    assert.equal(rt.hook.bossTier(bid).drive, 'done');
    assert.equal(rt.hook.bossTier(bid).done, 1);
    assert.equal(rt.hook.legStage(bid).lab, '已通关');
    assert.equal(rt.hook.bossList0().find(x => x.bid === bid).cleared, true, `drive ${bid} done must mark cleared:true`);
    assert.equal(rt.hook.skill93(fire1Leg, { bid }), '', `drive ${bid} done rejects implicit`);
    assert.equal(rt.hook.skill93(fire1Leg, { bid, live: { tier: 5, chroma: true } }), '', `drive ${bid} done rejects chroma`);
    suite3++;
  }
  rt.hook.setPicked(null);

  // Regular Legends: 382 (uncaught -> T3 -> Chroma -> done) + Deoxys 38601 shared zone 386
  const leg1Team = [644, 74601, 598, 470, 254, 389].map((i, u) => ({ i, u: 'l' + u, l: 100, r: 5, s: true, b: [] }));
  const leg2Team = [644, 384, 598, 470, 254, 389].map((i, u) => ({ i, u: 'm' + u, l: 100, r: 5, s: true, b: [] }));

  // Uncaught 382
  rt.setSnap(mkSnap({ dexCaught: [], mons: leg2Team }));
  rt.hook.clearCaches();
  assert.equal(rt.hook.skillSpecs.get(extractKey(rt.hook.skill93(leg2Team, { bid: 382 }))).mode, null);
  assert.equal(rt.hook.skill93(leg1Team, { bid: 382, live: { tier: 1, chroma: false } }), '');

  // Caught 382, best=2 -> ONLY tier 3 unlocked!
  rt.setSnap(mkSnap({ dexCaught: [382], mons: leg2Team, team: leg2Team.map(m => m.u), elite: { 382: { t: 2 } } }));
  rt.hook.clearCaches();
  assert.deepEqual(norm(rt.hook.skillSpecs.get(extractKey(rt.hook.skill93(leg1Team, { bid: 382 }))).mode), { tier: 3, chroma: false });
  assert(rt.hook.skill93(leg1Team, { bid: 382, live: { tier: 3, chroma: 0 } }).includes('data-skill='));
  assert.equal(rt.hook.skill93(leg2Team, { bid: 382 }), '', '382 T3 must reject 2 legends');
  for (const bad of [{ tier: 0, chroma: false }, { tier: 2, chroma: false }, { tier: 4, chroma: false }, { tier: 5, chroma: true }]) {
    assert.equal(rt.hook.skill93(leg1Team, { bid: 382, live: bad }), '', `382 best=2 rejects ${JSON.stringify(bad)}`);
  }
  // shelf94 filters 2-legend source team for 382 T3!
  rt.hook.setPicked({ owner: rt.PCP.ugOwner(mkSnap()), bid: 382, ids: null });
  const shelf382 = rt.hook.shelf94();
  const s382Key = extractKey(shelf382);
  assert.deepEqual(norm(rt.hook.skillSpecs.get(s382Key).mode), { tier: 3, chroma: false });
  assert.equal(rt.hook.skillSpecs.get(s382Key).team.length, 5);
  rt.hook.setPicked(null);

  // Caught 382, best=5 -> ONLY tier 5 chroma unlocked; cx.caught -> done (rejected)
  rt.setSnap(mkSnap({ dexCaught: [382], elite: { 382: { t: 5 } } }));
  rt.hook.clearCaches();
  assert.deepEqual(norm(rt.hook.skillSpecs.get(extractKey(rt.hook.skill93(leg1Team, { bid: 382 }))).mode), { tier: 5, chroma: true });
  assert.equal(rt.hook.skill93(leg1Team, { bid: 382, live: { tier: 5, chroma: false } }), '');
  rt.setSnap(mkSnap({ dexCaught: [382], elite: { 382: { t: 5, cx: { caught: true } } } }));
  assert.equal(rt.hook.skill93(leg1Team, { bid: 382 }), '');
  assert.equal(rt.hook.skill93(leg1Team, { bid: 382, live: { tier: 5, chroma: true } }), '');

  // Deoxys Attack 38601 follows shared zone 386!
  rt.setSnap(mkSnap({ dexCaught: [386], elite: { 386: { r: { t: 3 } } } }));
  rt.hook.clearCaches();
  assert.deepEqual(norm(rt.hook.skillSpecs.get(extractKey(rt.hook.skill93(leg1Team, { bid: 38601 }))).mode), { tier: 4, chroma: false });
  assert.equal(rt.hook.skill93(leg1Team, { bid: 38601, live: { tier: 5, chroma: false } }), '');
  suite3++;

  // Mega Raid 73821: initial -> T4 -> Chroma -> done, plus preview:true (actions440)
  rt.setSnap(mkSnap({ elite: {} }));
  rt.hook.clearCaches();
  assert.deepEqual(norm(rt.hook.skillSpecs.get(extractKey(rt.hook.skill93(leg1Team, { bid: 73821 }))).mode), { tier: 1, chroma: false });
  assert.equal(rt.hook.skill93(leg1Team, { bid: 73821, live: { tier: 0, chroma: false } }), '', 'mega rejects T0');
  assert.equal(rt.hook.skill93(leg1Team, { bid: 73821, live: { tier: 0, chroma: false }, preview: true }), '', 'mega preview still rejects T0');
  assert.equal(rt.hook.skill93(leg1Team, { bid: 73821, live: { tier: 5, chroma: true } }), '', 'mega initial rejects chroma without preview');
  assert.deepEqual(norm(rt.hook.skillSpecs.get(extractKey(rt.hook.skill93(leg1Team, { bid: 73821, live: { tier: 5, chroma: true }, preview: true }))).mode), { tier: 5, chroma: true });
  rt.setSnap(mkSnap({ elite: { 73821: { mcCaught: true, t: 3 } } }));
  assert.deepEqual(norm(rt.hook.skillSpecs.get(extractKey(rt.hook.skill93(leg1Team, { bid: 73821 }))).mode), { tier: 4, chroma: false });
  assert.equal(rt.hook.skill93(leg1Team, { bid: 73821, live: { tier: 5, chroma: false } }), '');
  rt.setSnap(mkSnap({ elite: { 73821: { mcCaught: true, t: 5, cx: { caught: true } } } }));
  assert.equal(rt.hook.skill93(leg1Team, { bid: 73821 }), '', 'mega done rejects without preview');
  assert(rt.hook.skill93(leg1Team, { bid: 73821, live: { tier: 3, chroma: false }, preview: true }).includes('data-skill='), 'mega done allows preview');

  // Chapter Mega 70801 & World Boss 493: normal only
  const plainTeam = [534, 620, 475, 214, 448, 68].map((i, u) => ({ i, u: 'p' + u, l: 100, r: 5, s: false, b: [] }));
  rt.setSnap(mkSnap());
  for (const bid of [493, 70801]) {
    rt.hook.clearCaches();
    assert.equal(rt.hook.skillSpecs.get(extractKey(rt.hook.skill93(plainTeam, { bid }))).mode, null);
    assert.equal(rt.hook.skill93(plainTeam, { bid, live: { tier: 1, chroma: false } }), '');
    assert.equal(rt.hook.skill93(plainTeam, { bid, live: { tier: 5, chroma: true } }), '');
  }
  suite3++;
}

// =========================================================================
// SUITE 4: 禁招显示与异常缓存防护 (Display & Corrupt Cache Rejection)
// =========================================================================
let suite4 = 0;
{
  const shiny70 = Object.values(baseData.species.regions).flatMap(r => r.ids.slice(0, Math.ceil(r.ids.length * 0.7)));
  const snap = mkSnap({
    dexShiny: shiny70,
    elite: { 73821: { mcCaught: true, t: 5 } }
  });
  rt.setSnap(snap);

  // 4a. Restore + ban display + label HTML escaping
  rt.hook.clearCaches();
  const mixedBan = [644, 74601, 71, 465, 598, 470].map((i, u) => ({
    i, u: 'x' + u, l: 99, r: 5, s: true, b: u === 0 ? ['bolt-strike'] : []
  }));
  const btn = rt.hook.skill93(mixedBan, { bid: 73821, label: '<b>推荐</b>' });
  const key = rt.clickSkillButton(btn);
  const html = rt.hook.skill93(mixedBan, { bid: 73821, label: '<b>推荐</b>' });
  assert(html.includes('&lt;b&gt;推荐&lt;/b&gt;'), 'label must be HTML-escaped');
  assert(html.includes('1. 异色捷克罗姆 · <strong>开 雷击</strong>'), 'must show restore on slot 0');
  assert(html.includes('3. 异色大食花 · <strong>关 麻痹粉</strong>'), 'must show ban on slot 2');
  assert(html.includes('当前 ') && html.includes('全开 ') && html.includes('通用 ') && html.includes('搜索 '));
  assert(html.includes('data-redo94="' + key + '"'));
  suite4++;

  // 4b. Same-mon restore + ban formats as "先开 X，再关 Y"
  const goodRes = structuredClone(rt.hook.skillResults.get(key));
  const sameMonTeam = [644, 74601, 71, 465, 598, 470].map((i, u) => ({
    i, u: 'y' + u, l: 100, r: 5, s: true, b: u === 2 ? ['leaf-blade'] : []
  }));
  const smBtn = rt.hook.skill93(sameMonTeam, { bid: 73821 });
  const smKey = extractKey(smBtn);
  const plan71 = rt.PCP.plan98(sameMonTeam[2]);
  const lb = plan71.moves.find(x => x.key === 'leaf-blade');
  const ss = plan71.moves.find(x => x.key === 'stun-spore');
  rt.hook.skillResults.set(smKey, {
    ...goodRes,
    current: { n: 4000, win: 0.40, streams: [0.39, 0.41] },
    best: { n: 4000, win: 0.72, streams: [0.71, 0.73] },
    from: 0.40, to: 0.72,
    changes: [
      { i: 2, key: lb.key, name: lb.name, enable: true },
      { i: 2, key: ss.key, name: ss.name, enable: false }
    ]
  });
  const smHtml = rt.hook.skill93(sameMonTeam, { bid: 73821 });
  assert(smHtml.includes('3. 异色大食花 · <strong>先开 ' + lb.name + '，再关 ' + ss.name + '</strong>'),
    'same-mon restore+ban must display 先开...，再关...');
  suite4++;

  // 4c. Corrupt / unauthorized cached results in skillResults MUST be rejected & purged!
  const withGuest = [644, 74601, 71, 465, 598, 470].map((i, u) => ({
    i, u: u === 2 ? 'f:ally' : 'g' + u, l: 100, r: 5, s: true, ...(u === 2 ? { borrowed: true } : {}), b: u === 0 ? ['bolt-strike'] : []
  }));
  const gKey = extractKey(rt.hook.skill93(withGuest, { bid: 73821 }));
  const baseValidRes = {
    current: { n: 4000, win: 0.50, streams: [0.50, 0.50] },
    open: { n: 4000, win: 0.60, streams: [0.60, 0.60] },
    general: { n: 4000, win: 0.60, streams: [0.60, 0.60] },
    search: { n: 4000, win: 0.65, streams: [0.65, 0.65] },
    best: { n: 4000, win: 0.65, streams: [0.65, 0.65] },
    from: 0.50, to: 0.65
  };
  const bsMove = rt.PCP.plan98(withGuest[0]).moves.find(x => x.key === 'bolt-strike');
  const corruptCases = [
    ['guest-slot-edit', { ...baseValidRes, changes: [{ i: 2, key: ss.key, name: ss.name, enable: false }] }],
    ['inverted-toggle', { ...baseValidRes, changes: [{ i: 0, key: bsMove.key, name: bsMove.name, enable: false }] }],
    ['unknown-move', { ...baseValidRes, changes: [{ i: 0, key: 'not-a-move', name: '假招式', enable: false }] }],
    ['duplicate-change', { ...baseValidRes, changes: [{ i: 0, key: bsMove.key, name: bsMove.name, enable: true }, { i: 0, key: bsMove.key, name: bsMove.name, enable: true }] }],
    ['below-2pp-gate', { ...baseValidRes, best: { n: 4000, win: 0.51, streams: [0.51, 0.51] }, to: 0.51, changes: [{ i: 0, key: bsMove.key, name: bsMove.name, enable: true }] }],
    ['stream-regressed', { ...baseValidRes, best: { n: 4000, win: 0.65, streams: [0.49, 0.81] }, changes: [{ i: 0, key: bsMove.key, name: bsMove.name, enable: true }] }],
    ['wrong-sample-n', { ...baseValidRes, current: { n: 2000, win: 0.50, streams: [0.50] }, changes: [{ i: 0, key: bsMove.key, name: bsMove.name, enable: true }] }]
  ];
  for (const [name, badRes] of corruptCases) {
    rt.hook.skillResults.set(gKey, badRes);
    const out = rt.hook.skill93(withGuest, { bid: 73821 });
    assert(out.includes('data-skill="' + gKey + '"'), `${name}: corrupt cache must fall back to button`);
    assert(!rt.hook.skillResults.has(gKey), `${name}: corrupt cache must be purged`);
    suite4++;
  }

  // Ditto & sole-damage-move corrupt cache rejection
  rt.setSnap(mkSnap({ dexCaught: [] }));
  const lowDittoTeam = [
    { i: 132, u: 'd0', l: 100, r: 5, s: false, b: [] },
    { i: 1, u: 'b1', l: 1, r: 0, s: false, b: [] },
    { i: 644, u: 'z2', l: 100, r: 5, s: false, b: [] }
  ];
  const ldKey = extractKey(rt.hook.skill93(lowDittoTeam, { bid: 382 }));
  rt.hook.skillResults.set(ldKey, { ...baseValidRes, changes: [{ i: 0, key: 'transform', name: '变身', enable: false }] });
  assert(rt.hook.skill93(lowDittoTeam, { bid: 382 }).includes('data-skill='), 'corrupt Ditto cache rejected');
  const tackle = rt.PCP.plan98(lowDittoTeam[1]).moves.find(x => x.key === 'tackle');
  rt.hook.skillResults.set(ldKey, { ...baseValidRes, changes: [{ i: 1, key: tackle.key, name: tackle.name, enable: false }] });
  assert(rt.hook.skill93(lowDittoTeam, { bid: 382 }).includes('data-skill='), 'corrupt sole-damage-move ban rejected');
  suite4++;
}

// =========================================================================
// SUITE 5: 98 首领 + 16 方块合成矩阵 (Full Inventory Legal & Illegal Matrix)
// =========================================================================
let suite5 = { accepted: 0, rejected: 0, audited: 0, groups: {} };
{
  const drives = new Set([64901, 64902, 64903, 64904]);
  const ids = [...Object.keys(LZT).map(Number), ...rt.data.boss.bosses.filter(id => rt.data.boss.kind[id] === 'raid')];
  assert.equal(new Set(ids).size, 98);
  const fireTeam = [250, 6, 609, 59, 136, 38].map((i, u) => ({ i, u: 'mf' + u, l: 100, r: 5, s: false, b: [] }));
  const stdTeam = [644, 74601, 71, 465, 598, 470].map((i, u) => ({ i, u: 'ms' + u, l: 100, r: 5, s: true, b: u === 0 ? ['bolt-strike'] : [] }));
  // End-to-end skillAudit smoke tests are already covered for mega (73821), daily (297/75) and drive
  // (64901) in Suites 1-3; here we only run the full Monte Carlo for the three categories NOT covered
  // elsewhere (legend / world / chapter) to keep the 98x7 matrix fast. The 520-accepted + 166-rejected
  // spec-level matrix below still verifies every boss x stage combination.
  const auditReps = new Set([150, 493, 70801]);

  for (const bid of ids) {
    const z = LZT[bid], isDrive = drives.has(bid);
    const group = isDrive ? 'drive' : z?.mg ? 'mega' : z?.mc ? 'chapter' : z?.wb ? 'world' : z ? 'legend' : 'daily';
    const team = isDrive ? fireTeam : stdTeam;
    for (let k = 0; k <= 6; k++) {
      const mode = { tier: Math.min(k, 5), chroma: k === 6 };
      const legalCombo = k === 0 ? !z?.mg : !!(z && !z.mc && !z.wb && (!isDrive || k === 6));
      // Build a save state that unlocks stage k (if structurally legal) or max state (if illegal)
      const zone = rt.PCC.bossZone(bid);
      let snap;
      if (isDrive) {
        snap = k === 6
          ? mkSnap({ dexCaught: [649, bid], mons: [...team, { i: bid, u: 'own' + bid, l: 100, r: 0, b: [] }], elite: { 649: { t: 5, cx: { caught: true } } } })
          : mkSnap({ dexCaught: [649], mons: team, elite: { 649: { t: 5, cx: { caught: true } } } });
      } else if (z?.mg) {
        snap = k <= 1
          ? mkSnap({ elite: {} })
          : mkSnap({ elite: { [zone]: { mcCaught: true, t: k === 6 ? 5 : k - 1 } } });
      } else if (z && !z.mc && !z.wb) {
        snap = k === 0
          ? mkSnap({ dexCaught: [] })
          : mkSnap({ dexCaught: [zone, bid], elite: { [zone]: { t: k === 6 ? 5 : k - 1 } } });
      } else {
        snap = mkSnap();
      }
      rt.setSnap(snap);
      rt.hook.clearCaches();
      const out = rt.hook.skill93(team, { bid, live: mode, ...(group === 'daily' ? { daily472: true } : {}) });
      if (!legalCombo) {
        assert.equal(out, '', `${group} ${bid} k=${k} must be rejected`);
        assert.equal(rt.hook.skillSpecs.size, 0);
        suite5.rejected++;
      } else {
        const key = extractKey(out);
        assert(key, `${group} ${bid} k=${k} must be accepted`);
        const spec = rt.hook.skillSpecs.get(key);
        assert.deepEqual(norm(spec.mode), k === 0 ? null : mode);
        if (group === 'daily') assert.equal(spec.daily472, true);
        if (auditReps.has(bid) && (k === 0 || k === 3 || k === 6 || (z?.mg && k === 1))) {
          rt.clickSkillButton(out);
          const res = rt.hook.skillResults.get(key);
          assert(res && res.current.n === 4000, `end-to-end audit failed for ${group} ${bid} k=${k}`);
          const rendered = rt.hook.skill93(team, { bid, live: mode, ...(group === 'daily' ? { daily472: true } : {}) });
          assert(rendered.includes('data-tip93="' + key + '"'), `rendered card failed for ${group} ${bid} k=${k}`);
          suite5.audited++;
        }
        suite5.accepted++;
        suite5.groups[group] = (suite5.groups[group] || 0) + 1;
      }
    }
  }
  assert.deepEqual(suite5.groups, { drive: 8, mega: 48, chapter: 10, world: 1, legend: 441, daily: 12 });
  assert.equal(suite5.accepted, 520);
  assert.equal(suite5.rejected, 166);
}

const ms = Math.round(performance.now() - tStart);
console.log(`PASS skillview496 (${ms} ms) | suite1(guest)=${suite1} suite2(daily472)=${suite2} suite3(unlock)=${suite3} suite4(display)=${suite4} suite5(matrix)=${JSON.stringify(suite5)}`);
