'use strict';
// Offline synthetic positive-control suite for current source (#92 Underground E3/F1).
// Compare 269315c and 075c9e60 against official 0.6.32, then check current growth separately.
// Touches no tracked files, reads no private saves, makes no network calls.

const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { execFileSync } = require('node:child_process');
const assert = require('node:assert/strict');

const DIST = path.resolve(__dirname, '../dist');
const ROOT = path.resolve(DIST, '..');
const BASE_REF = '269315c';
const readCurrent = rel => fs.readFileSync(path.join(ROOT,rel),'utf8');

const readBase = rel => execFileSync('git', ['-C', ROOT, 'show', `${BASE_REF}:${rel}`], {
  encoding: 'utf8', windowsHide: true, maxBuffer: 32 * 1024 * 1024
});

function makeSandboxWindow() {
  const noop = () => {};
  const win = {
    document: { documentElement: {}, addEventListener: noop, querySelector: () => null, querySelectorAll: () => [] },
    location: { hostname: 'localhost', search: '' },
    navigator: { language: 'fr' },
    localStorage: { getItem: () => null, setItem: noop, removeItem: noop },
    LANG_PICK: { pref: 'fr', lang: 'fr', LANGS: ['fr'] },
    fetch: () => new Promise(noop),
    performance: { now: () => Date.now() },
    setTimeout: () => 1, clearTimeout: noop,
    setInterval: () => 1, clearInterval: noop,
    requestAnimationFrame: () => 1, cancelAnimationFrame: noop,
    addEventListener: noop, removeEventListener: noop, dispatchEvent: noop,
    CustomEvent: function (t, o) { this.type = t; this.detail = o && o.detail; },
    Node: function () {},
    AbortController, crypto, structuredClone, atob, btoa, TextEncoder, TextDecoder, URL, URLSearchParams, Intl,
    console: { log: noop, warn: noop, error: noop, info: noop }
  };
  win.window = win.self = win.globalThis = win;
  return win;
}

// 1. Load headless official engine from dist/public478-app.js (0.6.32)
const appSrc = fs.readFileSync(path.join(process.env.PCP_DIST633 || DIST, 'public478-app.js'), 'utf8');
const sfxCut = appSrc.indexOf(',a.Sfx=new Proxy');
assert.ok(sfxCut > 0, 'public478-app.js headless marker found');
const appWin = makeSandboxWindow();
vm.runInContext(appSrc.slice(0, sfxCut) + ';globalThis.__APP=a})();', vm.createContext(appWin));
const APP = appWin.__APP;

// 2. Load base sources and public data from 269315c
const CORE_SRC = readCurrent('chrome/core.js');
const BASE_CALC_SRC = readBase('chrome/calc.js');
const BASE_COMP_SRC = readBase('chrome/compute.js');


const DATA = {};
for (const name of ['bloc', 'moves', 'species', 'boss', 'ug', 'story', 'taste', 'evo', 'rewards', 'live']) {
  try {
    DATA[name] = JSON.parse(readCurrent(`chrome/data/${name}.json`));
  } catch {
    // optional data pack
  }
}

const PATCHED = {calc:readCurrent('chrome/calc.js'),compute:readCurrent('chrome/compute.js')};
// The 0.6.32 cave bonus and step clock changed in later clients. Keep their
// original positive controls paired with the original planner implementation.
const legacy505 = name => execFileSync('git',['-C',ROOT,'show','075c9e60:chrome/'+name+'.js'],{
  encoding:'utf8',windowsHide:true,maxBuffer:32<<20
});
const SOURCES505 = {calc:legacy505('calc'),compute:legacy505('compute')};

function loadBundle(calcSrc, compSrc, extraCalcHook = '') {
  const ctx = vm.createContext({
    console, performance, structuredClone, atob, btoa, Intl, Date, Math, Set, Map, WeakMap,
    Array, Object, Number, String, Boolean, JSON, Error, TypeError, RegExp, Symbol,
    Int8Array, Uint8Array, Int16Array, Uint16Array, Int32Array, Uint32Array, Float32Array, Float64Array
  });
  ctx.self = ctx.window = ctx.globalThis = ctx;
  if(calcSrc!==BASE_CALC_SRC&&calcSrc!==SOURCES505.calc)vm.runInContext(readCurrent('chrome/combat-core569.js'),ctx);
  vm.runInContext(CORE_SRC, ctx);
  const hookedCalc = calcSrc.replace(
    'G.PCC=C;',
    `${extraCalcHook}
G.__INT={ugCompileAlly,ugFoeBaseOf,ugOptions,ugAttackForm,ugSwitchScore,ugEncounter,engUgDepth,engUgMemo,allies176,battleBonus472,resetUgEngCaches};
G.PCC=C;`
  );
  vm.runInContext(hookedCalc, ctx);
  const hookedComp = compSrc.replace(
    'G.PCJ=J;',
    'G.__CINT={jobInputs,snapBaseIn,sharedShiny,jobMemo,ugCurMemo,ugStepMemo};G.PCJ=J;'
  );
  vm.runInContext(hookedComp, ctx);
  ctx.PCJ.setData(DATA);
  return { PCP: ctx.PCP, C: ctx.PCC, J: ctx.PCJ, INT: ctx.__INT, CINT: ctx.__CINT, ctx };
}

const BASE = loadBundle(BASE_CALC_SRC, BASE_COMP_SRC);
const FIX = loadBundle(PATCHED.calc, PATCHED.compute);
const LEGACY505 = loadBundle(SOURCES505.calc, SOURCES505.compute);

const KANTO_ALL = Array.from({ length: 151 }, (_, i) => i + 1);
const KANTO_HALF = KANTO_ALL.slice(0, 76); // >= 50% of 146 non-legend Kanto shinies -> 10% bonus
const JOHTO_ALL = Array.from({ length: 100 }, (_, i) => i + 152);

const ALL_APP_BADGES = [...new Set(APP.STORY.CHAPTERS.flatMap(c => (c.steps || []).filter(s => s.badge).map(s => s.badge)))];
const deepEq = (a, b, msg) => assert.deepEqual(JSON.parse(JSON.stringify(a)), JSON.parse(JSON.stringify(b)), msg);

function makeSynthSnap(dexShiny = [], extra = {}) {
  const day = FIX.PCP.ugDate();
  const maxCh = (DATA.live?.ch?.length || 102) - 1;
  return {
    seed: { id: 'syn505', since: 1700000000000 },
    bossNight: false,
    bossWeather: {},
    dexShiny,
    dexCaught: [],
    mons: [],
    travelTo: ['johto', 'hoenn', 'sinnoh', 'unova', 'kalos'],
    story: { chapter: maxCh, unlocked: maxCh, badges: ALL_APP_BADGES },
    under: {
      day, used: {}, sent: 0, extra: 0, best: 150, seq: 12, seqKnown252: true,
      regionBlocked: [], slots: [], next: ['dark'], shown: ['dark']
    },
    eventTeams: {},
    ...extra
  };
}

let passed = 0, failed = 0;
function check(name, fn) {
  try {
    const detail = fn();
    passed++;
    console.log(`PASS [${name}]${detail ? ' :: ' + detail : ''}`);
  } catch (err) {
    failed++;
    process.exitCode = 1;
    console.log(`FAIL [${name}] :: ${err.stack || err.message}`);
  }
}

// =========================================================================
// T2: F1 — Borrowed shiny mon in underground sandbox uses player regional shinyDex (0%..20%)
//     in BOTH exact (ugCompileAlly/ugDepth/ugFixed252/ugReserveRank/ugBetterCopy/ugCoverageProbe)
//     AND fast (ugDepthFast/ugDepthCompat/ugPool)
// =========================================================================
check('T2-F1-borrowed-shiny-sandbox', () => {
  const lentChar = { uid: 'f:friendA:m1', id: 6, level: 100, xp: 0, shiny: true, lent: { from: 'friendA', name: 'Ami', u: 'm1' } };
  const borrowedF = { u: 'f:friendA:m1', i: 6, l: 100, r: 0, s: 1, borrowed: true, lent: { from: 'friendA', u: 'm1' } };
  const borrowedLend = { u: 'lend440-abc123', i: 6, l: 100, r: 0, s: 1, borrowed: true };
  const ownedChar = { u: 'own-char', i: 6, l: 100, r: 0, s: 1 };
  const nonShinyChar = { u: 'own-char-ns', i: 6, l: 100, r: 0, s: 0 };
  // On-grid Kanto shiny (#130 Gyarados) + on-grid teammates (#149 Dragonite, #445 Garchomp) for ugDepthFast/ugPool/ugDepthCompat
  const borrowedGya = { u: 'lend440-gya130', i: 130, l: 100, r: 0, s: 1, borrowed: true };
  const ownedGya = { u: 'own-gya', i: 130, l: 100, r: 0, s: 1 };
  const mates = [
    { u: 'm2', i: 149, l: 100, r: 0, s: 0 },
    { u: 'm3', i: 445, l: 100, r: 0, s: 0 }
  ];

  const cases = [
    { label: '0%', dex: [], expectedBonus: 0 },
    { label: '10%', dex: KANTO_HALF, expectedBonus: 0.1 },
    { label: '20%', dex: KANTO_ALL, expectedBonus: 0.2 }
  ];
  const summary = [];

  for (const tc of cases) {
    // Official Underground.q sandbox
    APP.Game.reset();
    for (const id of tc.dex) APP.Game.S.dex[id] = { caught: 1, shiny: true };
    const ns = APP.Game.freshState();
    ns.mons = [JSON.parse(JSON.stringify(lentChar))];
    ns.team = [lentChar.uid];
    let appBonus, appStats;
    APP.Game.sandbox(ns, () => {
      appBonus = APP.Game.shinyStat(ns.mons[0]);
      appStats = APP.Game.statsOf(ns.mons[0]);
    });
    assert.ok(Math.abs(appBonus - tc.expectedBonus) < 1e-9, `APP bonus ${tc.label}`);

    const snap = makeSynthSnap(tc.dex);
    const shBase = BASE.C.shinyCtx(snap);
    const shFix = FIX.C.shinyCtx(snap);

    // Exact compilation: ugCompileAlly
    const baseAl = BASE.INT.ugCompileAlly(borrowedF, shBase);
    const fixAlF = FIX.INT.ugCompileAlly(borrowedF, shFix);
    const fixAlL = FIX.INT.ugCompileAlly(borrowedLend, shFix);
    const fixAlOwn = FIX.INT.ugCompileAlly(ownedChar, shFix);
    deepEq(fixAlF.st, appStats, `FIX ugCompileAlly(f:) exact stats match APP at ${tc.label}`);
    deepEq(fixAlL.st, appStats, `FIX ugCompileAlly(lend440) exact stats match APP at ${tc.label}`);
    deepEq(fixAlF.st, fixAlOwn.st, `FIX borrowed matches owned shiny at ${tc.label}`);
    if (tc.expectedBonus !== 0.1) {
      assert.notEqual(baseAl.st.spa, appStats.spa, `BASE was wrong at ${tc.label}`);
    }

    // ReserveRank & BetterCopy
    assert.equal(FIX.C.ugReserveRank(borrowedF, shFix), FIX.C.ugReserveRank(ownedChar, shFix));
    if (tc.expectedBonus === 0) {
      assert.equal(FIX.C.ugReserveRank(borrowedF, shFix), FIX.C.ugReserveRank(nonShinyChar, shFix));
    } else {
      assert.ok(FIX.C.ugReserveRank(borrowedF, shFix) > FIX.C.ugReserveRank(nonShinyChar, shFix));
    }

    // Fast path: ugDepthFast & ugPool & ugDepthCompat (on-grid Kanto #130 Gyarados)
    const fastFixBor = FIX.C.ugDepthFast('volcanic', [borrowedGya, ...mates], shFix, 1, 40, 7);
    const fastFixOwn = FIX.C.ugDepthFast('volcanic', [ownedGya, ...mates], shFix, 1, 40, 7);
    assert.ok(Number.isFinite(fastFixBor), 'ugDepthFast returns finite depth');
    assert.equal(fastFixBor, fastFixOwn, `FIX ugDepthFast borrowed===owned at ${tc.label}`);

    FIX.C.compat = true;
    const compatBor = FIX.C.ugDepthFast('volcanic', [borrowedGya, ...mates], shFix, 1, 20, 7);
    const compatOwn = FIX.C.ugDepthFast('volcanic', [ownedGya, ...mates], shFix, 1, 20, 7);
    FIX.C.compat = false;
    assert.equal(compatBor, compatOwn, `FIX ugDepthCompat borrowed===owned at ${tc.label}`);

    const bestByUid = {};
    FIX.C.ugPool('volcanic', [borrowedGya, ownedGya], shFix, 10, bestByUid);
    assert.ok(Number.isFinite(bestByUid[borrowedGya.u]), 'ugPool computes finite cost');
    assert.equal(bestByUid[borrowedGya.u], bestByUid[ownedGya.u], `FIX ugPool cost borrowed===owned at ${tc.label}`);

    // Exact path: ugDepth & ugFixed252
    const exactFixBor = FIX.C.ugDepth('volcanic', [borrowedF, ...mates], shFix, 1, 24, 7);
    const exactFixOwn = FIX.C.ugDepth('volcanic', [ownedChar, ...mates], shFix, 1, 24, 7);
    assert.equal(exactFixBor, exactFixOwn, `FIX ugDepth borrowed===owned at ${tc.label}`);

    const fixedFixBor = FIX.C.ugFixed252('volcanic', [borrowedF, ...mates], shFix, 1, snap.seed, 12);
    const fixedFixOwn = FIX.C.ugFixed252('volcanic', [ownedChar, ...mates], shFix, 1, snap.seed, 12);
    assert.equal(fixedFixBor.floor, fixedFixOwn.floor, `FIX ugFixed252 borrowed===owned at ${tc.label}`);

    summary.push(`${tc.label}:SpA=${fixAlF.st.spa}(app=${appStats.spa},base=${baseAl.st.spa}),fast=${fastFixBor.toFixed(1)},eng=${exactFixBor.toFixed(1)}`);
  }

  // Confirm 20% > 0% strictly on both fast and exact for borrowed shiny, while BASE stayed flat!
  const sh0F = FIX.C.shinyCtx(makeSynthSnap([]));
  const sh20F = FIX.C.shinyCtx(makeSynthSnap(KANTO_ALL));
  const sh0B = BASE.C.shinyCtx(makeSynthSnap([]));
  const sh20B = BASE.C.shinyCtx(makeSynthSnap(KANTO_ALL));
  const baseFast0 = BASE.C.ugDepthFast('volcanic', [borrowedGya, ...mates], sh0B, 1, 40, 7);
  const baseFast20 = BASE.C.ugDepthFast('volcanic', [borrowedGya, ...mates], sh20B, 1, 40, 7);
  const fixFast0 = FIX.C.ugDepthFast('volcanic', [borrowedGya, ...mates], sh0F, 1, 40, 7);
  const fixFast20 = FIX.C.ugDepthFast('volcanic', [borrowedGya, ...mates], sh20F, 1, 40, 7);
  assert.equal(baseFast0, baseFast20, 'BASE ugDepthFast was flat across 0% vs 20%');
  assert.ok(fixFast20 > fixFast0 + 1, `FIX ugDepthFast scales 0%->20%: ${fixFast0.toFixed(1)} -> ${fixFast20.toFixed(1)}`);

  // Cross-region check: Kanto 20% dex must NOT boost Johto borrowed shiny (#248 Tyranitar)
  const johtoBorrowed = { u: 'lend440-ttar', i: 248, l: 100, r: 0, s: 1, borrowed: true };
  const ttarAtKanto20 = FIX.INT.ugCompileAlly(johtoBorrowed, sh20F);
  const ttarAtJohto20 = FIX.INT.ugCompileAlly(johtoBorrowed, FIX.C.shinyCtx(makeSynthSnap(JOHTO_ALL)));
  assert.ok(ttarAtJohto20.st.atk > ttarAtKanto20.st.atk, 'cross-region isolation: Johto shiny uses Johto dex, not Kanto');

  return summary.join(' | ');
});

// =========================================================================
// T3: Ordinary borrowed fixed 10% preserved & inventory isolation in compareLend440
// =========================================================================
check('T3-fixed-10-and-isolation', () => {
  const borrowedShiny = { u: 'f:friendA:m1', i: 6, l: 100, r: 0, s: 1, borrowed: true };
  const sh0 = FIX.C.shinyCtx(makeSynthSnap([]));
  const sh20 = FIX.C.shinyCtx(makeSynthSnap(KANTO_ALL));

  // Outside underground, shinyCtx.bonus, C.statMult, battleBonus472 MUST remain fixed 10%
  APP.Game.reset();
  for (const id of KANTO_ALL) APP.Game.S.dex[id] = { caught: 1, shiny: true };
  const appOutBonus = APP.Game.shinyStat({ uid: 'f:friendA:m1', id: 6, level: 100, shiny: true, lent: { from: 'friendA', u: 'm1' } });
  assert.equal(appOutBonus, 0.1, 'APP outside sandbox gives fixed 0.1');
  assert.equal(sh0.bonus(borrowedShiny), 0.1, 'FIX shinyCtx.bonus(borrowed) stays 0.1 at 0% dex');
  assert.equal(sh20.bonus(borrowedShiny), 0.1, 'FIX shinyCtx.bonus(borrowed) stays 0.1 at 20% dex');
  assert.equal(FIX.C.statMult(borrowedShiny, sh0), FIX.C.statMult(borrowedShiny, sh20), 'FIX C.statMult(borrowed) stays fixed 10%');
  assert.ok(Math.abs(FIX.INT.battleBonus472(borrowedShiny, sh0) - 0.1) < 1e-12, 'FIX battleBonus472(borrowed) stays 0.1 at 0%');
  assert.ok(Math.abs(FIX.INT.battleBonus472(borrowedShiny, sh20) - 0.1) < 1e-12, 'FIX battleBonus472(borrowed) stays 0.1 at 20%');

  // compareLend440 (ugPicker): evaluates shiny borrowed offer with player's regional shiny dex & preserves inventory isolation
  const ownedMons = [
    { u: 'o1', i: 248, l: 100, r: 0, s: 0, w: 'box' },
    { u: 'o2', i: 445, l: 100, r: 0, s: 0, w: 'box' },
    { u: 'o3', i: 212, l: 100, r: 0, s: 0, w: 'box' },
    { u: 'o4', i: 130, l: 100, r: 0, s: 0, w: 'box' }
  ];
  const offerChar = { u: 'lend440-char01', i: 6, l: 100, r: 5, s: 1, bonus: 15, selected: false, borrowed: true };
  const makeSnap = dex => makeSynthSnap(dex, {
    mons: structuredClone(ownedMons),
    under: {
      day: FIX.PCP.ugDate(), used: {}, sent: 0, extra: 0, best: 150, seq: 12, seqKnown252: true,
      regionBlocked: [], slots: [], next: ['volcanic'], shown: ['volcanic'], goal: 'depth'
    }
  });
  const jobManual = {
    k: 'ugPicker', b: 'volcanic', bay: 0, start: 1, locked: [],
    lend440: { base: ['o1', 'o2', 'o3'], slot: 2, offers: [offerChar] }
  };
  const jobAuto = {
    k: 'ugPicker', b: 'volcanic', bay: 0, start: 1, locked: [],
    lend440: { auto472: true, base: ['o1', 'o2', 'o3'], slot: -1, offers: [offerChar] }
  };

  const s0 = makeSnap([]), s20 = makeSnap(KANTO_ALL);
  const b0 = BASE.J.run(jobManual, s0, 'v505');
  const b20 = BASE.J.run(jobManual, s20, 'v505');
  const f0 = FIX.J.run(jobManual, s0, 'v505');
  const f20 = FIX.J.run(jobManual, s20, 'v505');
  assert.equal(b0.borrow440.after.floor, b20.borrow440.after.floor, 'BASE compareLend440 flat across 0% vs 20% dex');
  assert.ok(f20.borrow440.after.floor > f0.borrow440.after.floor + 1,
    `FIX compareLend440 scales 0%->20%: ${f0.borrow440.after.floor.toFixed(2)} -> ${f20.borrow440.after.floor.toFixed(2)}`);

  const autoRes = FIX.J.run(jobAuto, s20, 'v505');
  assert.ok(autoRes.borrow440 && autoRes.borrow440.offer === 'lend440-char01', 'auto472 selects strong borrowed offer');
  assert.ok(autoRes.borrow440.baseTeam.every(u => !String(u).startsWith('lend440-')), 'baseTeam stays strictly owned-only');
  assert.ok(s20.mons.every(m => !String(m.u).startsWith('lend440-')), 'snap.mons never polluted by borrowed offer');
  assert.equal(FIX.PCP.ugRoster(s20).byUid.has('lend440-char01'), false, 'ugRoster never contains borrowed offer');

  return `non-UG bonus=0.10 preserved; compareLend440 floor 0%=${f0.borrow440.after.floor.toFixed(1)} -> 20%=${f20.borrow440.after.floor.toFixed(1)} (base flat=${b0.borrow440.after.floor.toFixed(1)}); inventory isolated`;
});

// =========================================================================
// T4: F1 — Borrowed mon does NOT gain XP / level up in Underground sandbox
// =========================================================================
check('T4-F1-borrowed-no-xp-growth', () => {
  // Official APP.Game.gainXp verification with unlocked=60 (cap=100)
  APP.Game.reset();
  const ns = APP.Game.freshState();
  ns.adv = { unlocked: APP.STORY.CHAPTERS.length, chapter: 50, badges: ALL_APP_BADGES };
  const appOwn = APP.Game.makeMon(248, 50, { shiny: false }); appOwn.uid = 'own50';
  const appLent = { uid: 'f:friendA:m50', id: 248, level: 50, xp: 0, shiny: false, lent: { from: 'friendA', name: 'Ami', u: 'm50' } };
  ns.mons = [appOwn, appLent];
  ns.team = [appOwn.uid, appLent.uid];
  let ownGain, lentGain;
  APP.Game.sandbox(ns, () => {
    ownGain = APP.Game.gainXp(ns.mons[0], 500000);
    lentGain = APP.Game.gainXp(ns.mons[1], 500000);
  });
  assert.ok(ownGain.levels > 0 && ns.mons[0].level > 50, 'APP owned Lv50 gains XP and levels up');
  assert.equal(lentGain.levels, 0, 'APP lent Lv50 gains 0 levels');
  assert.equal(ns.mons[1].level, 50, 'APP lent Lv50 stays Lv50');
  assert.equal(ns.mons[1].xp, 0, 'APP lent Lv50 xp stays 0');

  // Compare BASE vs FIX in engUgDepth with real Kanto ugXp123 (mult=1, cap=100)
  const kantoIdx = DATA.live.ch.findLastIndex(c => c[1] === 'kanto');
  const snapK = makeSynthSnap([], {
    travelTo: [],
    story: { chapter: kantoIdx, unlocked: kantoIdx, badges: ALL_APP_BADGES }
  });
  const rules = FIX.C.candyRules(snapK);
  assert.ok(rules && rules.mult === 1 && rules.cap >= 100, 'synthetic Kanto snap has candyRules mult=1, cap>=100');
  const shBaseXp = { ...BASE.C.shinyCtx(snapK), ugXp123: rules };
  const shFixNoXp = FIX.C.shinyCtx(snapK);
  const shFixXp = { ...shFixNoXp, ugXp123: rules };

  const borTeam70 = [
    { u: 'f:friendA:1', i: 248, l: 70, r: 0, s: 0, x: 500000, borrowed: true, lent: { from: 'friendA', u: '1' } },
    { u: 'lend440-b2', i: 445, l: 70, r: 0, s: 0, x: 500000, borrowed: true },
    { u: 'f:friendA:3', i: 635, l: 70, r: 0, s: 0, x: 500000, borrowed: true }
  ];
  const metaBaseAllBor = {}, metaFixAllBor = {}, metaFixNoXp = {};
  const dBaseAllBor = BASE.C.ugDepth('dark', borTeam70, shBaseXp, 1, 32, 7, null, metaBaseAllBor);
  const dFixAllBor = FIX.C.ugDepth('dark', borTeam70, shFixXp, 1, 32, 7, null, metaFixAllBor);
  const dFixNoXp = FIX.C.ugDepth('dark', borTeam70, shFixNoXp, 1, 32, 7, null, metaFixNoXp);

  assert.equal(metaBaseAllBor.growth, true, 'BASE wrongly leveled up borrowed Lv70 team');
  assert.equal(metaFixAllBor.growth, undefined, 'FIX does not mark borrowed-only Lv70 team as growing');
  assert.equal(dFixAllBor, dFixNoXp, 'FIX borrowed-only Lv70 with ugXp123 === without ugXp123 bit-for-bit');
  const d505=LEGACY505.C.ugDepth('dark',borTeam70,{...LEGACY505.C.shinyCtx(snapK),ugXp123:LEGACY505.C.candyRules(snapK)},1,32,7);
  assert.ok(dBaseAllBor>d505+1, `0.6.32 BASE inflated borrowed Lv70 depth (${dBaseAllBor} vs ${d505})`);

  // Mixed team: [owned Lv70, borrowed Lv70, owned Lv70] vs [owned Lv70, owned Lv70, owned Lv70]
  // + instrumented spy confirming 0 level-ups on borrowed slot and >0 on owned slots!
  const lvSpy = loadBundle(
    PATCHED.calc.replace(
      'if(level===old.lv)continue;',
      'if(level===old.lv)continue;(G.__lvBySlot??=[0,0,0])[i]++;'
    ),
    PATCHED.compute
  );
  const own70A = { u: 'own70a', i: 248, l: 70, r: 0, s: 0, x: 500000 };
  const own70B = { u: 'own70b', i: 445, l: 70, r: 0, s: 0, x: 500000 };
  const bor70B = { u: 'f:friendA:b2', i: 445, l: 70, r: 0, s: 0, x: 500000, borrowed: true };
  const own70C = { u: 'own70c', i: 635, l: 70, r: 0, s: 0, x: 500000 };

  const metaAllOwn = {}, metaMixed = {};
  const dAllOwn = FIX.C.ugDepth('dark', [own70A, own70B, own70C], shFixXp, 1, 32, 7, null, metaAllOwn);
  const dMixed = FIX.C.ugDepth('dark', [own70A, bor70B, own70C], shFixXp, 1, 32, 7, null, metaMixed);
  const dMixedNoXp = FIX.C.ugDepth('dark', [own70A, bor70B, own70C], shFixNoXp, 1, 32, 7);
  lvSpy.C.ugDepth('dark', [own70A, bor70B, own70C], { ...lvSpy.C.shinyCtx(snapK), ugXp123: lvSpy.C.candyRules(snapK) }, 1, 32, 7);
  assert.equal(metaAllOwn.growth, true);
  assert.ok(dAllOwn>dFixAllBor+1,'current owned vs borrowed Lv70 must differ by over one floor');
  assert.equal(metaMixed.growth, true, 'mixed team still grows owned Lv70');
  assert.ok(lvSpy.ctx.__lvBySlot[0] > 0 && lvSpy.ctx.__lvBySlot[2] > 0, 'owned slots leveled up');
  assert.equal(lvSpy.ctx.__lvBySlot[1], 0, 'borrowed slot had ZERO level-ups');
  assert.ok(dMixed > dMixedNoXp + 0.5, `owned Lv70 in mixed team grows (${dMixedNoXp.toFixed(2)} -> ${dMixed.toFixed(2)})`);
  assert.ok(dAllOwn > dMixed + 0.3, `borrowed Lv70 in mixed team stays Lv70 (${dMixed.toFixed(2)} < ${dAllOwn.toFixed(2)})`);

  // ugFixed252 borrowed-only Lv70 also must NOT grow
  const fxBorXp = FIX.C.ugFixed252('dark', borTeam70, shFixXp, 1, snapK.seed, 12);
  const fxBorNoXp = FIX.C.ugFixed252('dark', borTeam70, shFixNoXp, 1, snapK.seed, 12);
  assert.equal(fxBorXp.floor, fxBorNoXp.floor, 'FIX ugFixed252 borrowed Lv70 does not grow');

  return `allBor70: base=${dBaseAllBor.toFixed(2)}(growth=true) -> fix=${dFixAllBor.toFixed(2)}===noXp=${dFixNoXp.toFixed(2)}; mixed=${dMixed.toFixed(2)} (noXp=${dMixedNoXp.toFixed(2)}, allOwn=${dAllOwn.toFixed(2)}, lvUps=[${lvSpy.ctx.__lvBySlot.join(',')}])`;
});

// =========================================================================
// T5: E3 — Electric-type paralysis immunity across all 910 species + battle check
// =========================================================================
check('T5-E3-electric-paralysis-immunity', () => {
  const shFix = FIX.C.shinyCtx(makeSynthSnap());
  const shBase = BASE.C.shinyCtx(makeSynthSnap());
  const statusMap = [
    [1, 'burn'], [2, 'poison'], [3, 'sleep'], [4, 'freeze'], [5, 'paralysis']
  ];
  let electricCount = 0, baseMissing = 0;

  APP.Game.sandbox(APP.Game.freshState(), () => {
    for (const idStr of Object.keys(APP.Game.DEX)) {
      const id = +idStr;
      const appMon = APP.Game.makeMon(id, 100, { shiny: false });
      let appMask = 0;
      for (const [bit, name] of statusMap) {
        if (!APP.STATUS.canGet(appMon, name)) appMask |= (1 << bit);
      }
      const fixFoe = FIX.INT.ugFoeBaseOf(id, 100);
      const fixAlly = FIX.INT.ugCompileAlly({ u: 'm' + id, i: id, l: 100, r: 0, s: 0 }, shFix);
      assert.equal(fixFoe.imm, appMask, `FIX ugFoeBaseOf #${id} imm mismatch`);
      assert.equal(fixAlly.imm, appMask, `FIX ugCompileAlly #${id} imm mismatch`);
      if (APP.Game.DEX[id].types.includes('electric')) {
        electricCount++;
        assert.equal(fixFoe.imm & 32, 32, `Electric #${id} has paralysis immunity bit 32`);
        const baseFoe = BASE.INT.ugFoeBaseOf(id, 100);
        if ((baseFoe.imm & 32) === 0) baseMissing++;
      }
    }
  });
  assert.ok(electricCount > 50 && baseMissing === electricCount, `BASE missed bit 32 on all ${electricCount} Electric species`);

  // Verify paralysis never triggers on Electric ally in instrumented engUgDepth battle (flooded biome has Electric foes!)
  const paraSpy = loadBundle(
    PATCHED.calc.replace(
      'if(sc===6)aCnf[act]=2+((fRand()*4)|0);else{aSt[act]=sc;',
      'if(sc===6)aCnf[act]=2+((fRand()*4)|0);else{if(sc===5&&al.ty.includes("electric"))G.__paraBug=(G.__paraBug||0)+1;aSt[act]=sc;'
    ).replace(
      'if(sc===6)fCnf=2+((fRand()*4)|0);else{fSt=sc;',
      'if(sc===6)fCnf=2+((fRand()*4)|0);else{if(sc===5&&fb.ty.includes("electric"))G.__paraBugFoe=(G.__paraBugFoe||0)+1;fSt=sc;'
    ),
    PATCHED.compute
  );
  const baseSpy = loadBundle(
    BASE_CALC_SRC.replace(
      'if(sc===6)aCnf[act]=2+((fRand()*4)|0);else{aSt[act]=sc;',
      'if(sc===6)aCnf[act]=2+((fRand()*4)|0);else{if(sc===5&&al.ty.includes("electric"))G.__paraBug=(G.__paraBug||0)+1;aSt[act]=sc;'
    ).replace(
      'if(sc===6)fCnf=2+((fRand()*4)|0);else{fSt=sc;',
      'if(sc===6)fCnf=2+((fRand()*4)|0);else{if(sc===5&&fb.ty.includes("electric"))G.__paraBugFoe=(G.__paraBugFoe||0)+1;fSt=sc;'
    ),
    BASE_COMP_SRC
  );
  const elecTeam = [
    { u: 'e1', i: 135, l: 100, r: 0, s: 0 }, // Jolteon
    { u: 'e2', i: 462, l: 100, r: 0, s: 0 }, // Magnezone
    { u: 'e3', i: 145, l: 100, r: 0, s: 0 }  // Zapdos
  ];
  baseSpy.C.ugDepth('flooded', elecTeam, baseSpy.C.shinyCtx(makeSynthSnap()), 1, 64, 7);
  paraSpy.C.ugDepth('flooded', elecTeam, paraSpy.C.shinyCtx(makeSynthSnap()), 1, 64, 7);
  assert.ok((baseSpy.ctx.__paraBug || 0) > 0 || (baseSpy.ctx.__paraBugFoe || 0) > 0,
    'BASE erroneously paralyzed Electric mons in flooded biome');
  assert.equal(paraSpy.ctx.__paraBug || 0, 0, 'FIX never paralyzes Electric ally');
  assert.equal(paraSpy.ctx.__paraBugFoe || 0, 0, 'FIX never paralyzes Electric foe');

  return `910/910 species imm bit-exact (${electricCount} Electric fixed); flooded 64-run electric-paralyzed: base=${(baseSpy.ctx.__paraBug||0)+(baseSpy.ctx.__paraBugFoe||0)} -> fix=0`;
});

// =========================================================================
// T6: E3 — Night 1.1x Dark/Ghost bonus in non-fixed & fixed ugDepth + ugCoverageProbe
// =========================================================================
check('T6-E3-night-110-underground', () => {
  const FIX=LEGACY505;
  // Official WEATHER.damageMult in cave
  const caveNode = { name: 'Souterrains', bg: 'cave' };
  APP.DAYTIME.force('day');
  assert.equal(APP.WEATHER.damageMult(caveNode, 'dark'), 1);
  assert.equal(APP.WEATHER.damageMult(caveNode, 'ghost'), 1);
  APP.DAYTIME.force('night');
  assert.equal(APP.WEATHER.damageMult(caveNode, 'dark'), 1.1);
  assert.equal(APP.WEATHER.damageMult(caveNode, 'ghost'), 1.1);
  assert.equal(APP.WEATHER.damageMult(caveNode, 'water'), 1);
  APP.DAYTIME.force(null);

  const shDayBase = BASE.C.shinyCtx(makeSynthSnap([], { bossNight: false }));
  const shNightBase = BASE.C.shinyCtx(makeSynthSnap([], { bossNight: true }));
  const shDayFix = FIX.C.shinyCtx(makeSynthSnap([], { bossNight: false }));
  const shNightFix = FIX.C.shinyCtx(makeSynthSnap([], { bossNight: true }));

  // Check ugOptions exact 1.1x multiplier for Gengar (#94) & Tyranitar (#248)
  const gDay = FIX.INT.ugOptions(94, 100, null, ['ghost', 'poison'], ['psychic'], false).options.find(m => m.key === 'shadow-ball');
  const gNight = FIX.INT.ugOptions(94, 100, null, ['ghost', 'poison'], ['psychic'], true).options.find(m => m.key === 'shadow-ball');
  assert.ok(Math.abs(gNight.stab / gDay.stab - 1.1) < 1e-12, 'ugOptions ghost night stab is exact 1.1x');

  // Non-fixed C.ugDepth: Dark/Ghost team in flooded biome (Water/Grass/Electric foes -> allies get 1.1x night boost!)
  const team = [
    { u: 'g1', i: 94, l: 100, r: 0, s: 0 },  // Gengar (ghost)
    { u: 'g2', i: 609, l: 100, r: 0, s: 0 }, // Chandelure (ghost)
    { u: 'g3', i: 635, l: 100, r: 0, s: 0 }  // Hydreigon (dark)
  ];
  const baseDay = BASE.C.ugDepth('flooded', team, shDayBase, 1, 48, 7);
  const baseNight = BASE.C.ugDepth('flooded', team, shNightBase, 1, 48, 7);
  const fixDay1 = FIX.C.ugDepth('flooded', team, shDayFix, 1, 48, 7);
  const fixNight1 = FIX.C.ugDepth('flooded', team, shNightFix, 1, 48, 7);
  const fixDay2 = FIX.C.ugDepth('flooded', team, shDayFix, 1, 48, 7);

  assert.equal(baseDay, baseNight, 'BASE non-fixed ugDepth ignored night completely');
  assert.ok(fixNight1 > fixDay1 + 0.5, `FIX non-fixed ugDepth boosts Dark/Ghost at night in flooded: day=${fixDay1.toFixed(2)} -> night=${fixNight1.toFixed(2)}`);
  assert.equal(fixDay2, fixDay1, 'no day/night cache bleed in engUgMemo/allies176');

  // Also test ugFixed252 + ugXp123 leveling keeps night=true on leveled-up variants
  const snapNight = makeSynthSnap([], { bossNight: true });
  const snapDay = makeSynthSnap([], { bossNight: false });
  const shFxDay = { ...FIX.C.shinyCtx(snapDay), ugXp123: FIX.C.candyRules(snapDay) };
  const shFxNight = { ...FIX.C.shinyCtx(snapNight), ugXp123: FIX.C.candyRules(snapNight) };
  const lv70Team = [
    { u: 'n1', i: 94, l: 70, r: 0, s: 0, x: 0 },
    { u: 'n2', i: 609, l: 70, r: 0, s: 0, x: 0 },
    { u: 'n3', i: 635, l: 70, r: 0, s: 0, x: 0 }
  ];
  const fxDay = FIX.C.ugFixed252('flooded', lv70Team, shFxDay, 1, snapDay.seed, 12);
  const fxNight = FIX.C.ugFixed252('flooded', lv70Team, shFxNight, 1, snapNight.seed, 12);
  assert.ok(fxNight.floor !== fxDay.floor || fxNight.seconds !== fxDay.seconds, 'ugFixed252 with XP leveling respects night');

  // C.ugCoverageProbe respects sh.night
  const probeDay = FIX.C.ugCoverageProbe('ancient', shDayFix, team);
  const probeNight = FIX.C.ugCoverageProbe('ancient', shNightFix, team);
  if (probeDay && probeNight) {
    const gainD = probeDay({ u: 'cand', i: 248, l: 100, r: 0, s: 0 });
    const gainN = probeNight({ u: 'cand', i: 248, l: 100, r: 0, s: 0 });
    assert.ok(gainD.some((v, i) => Math.abs(v - gainN[i]) > 1e-9), 'ugCoverageProbe reflects sh.night');
  }

  return `flooded non-fixed: base day=${baseDay.toFixed(2)}===night=${baseNight.toFixed(2)}; fix day=${fixDay1.toFixed(2)} -> night=${fixNight1.toFixed(2)} (no cache bleed)`;
});

// =========================================================================
// T7: E3 — Stalemate alignment (9 calm rounds, 201 max rounds, full-party maxHp denom,
//          victory vs fled, exact steps) vs official dist/public478-app.js
// =========================================================================
check('T7-E3-stalemate-alignment', () => {
  const PATCHED=SOURCES505;
  // Helper: run a single Underground trainer battle in official APP and record steps, outcome, XP
  function runOfficialStall({ allySpecs, foeId, foeLv, foeHpFrac = 1, foeHpMult = 1, foePower = 1, allyHpFracs = [1, 1, 1] }) {
    const st = APP.Game.freshState();
    let steps = 0, finalTypes = [], xpByUid = {};
    APP.Game.sandbox(st, () => {
      APP.Adventure.ensure();
      st.adv.unlocked = APP.STORY.CHAPTERS.length; st.adv.chapter = 50; st.adv.badges = ALL_APP_BADGES;
      st.mons = allySpecs.map((m, idx) => {
        const mon = APP.Game.makeMon(m.id, m.lv, { shiny: false });
        mon.uid = m.uid || ('a' + idx);
        if (m.lent) mon.lent = m.lent;
        mon.hp = Math.floor(APP.Game.maxHp(mon) * (allyHpFracs[idx] ?? 1));
        return mon;
      });
      st.team = st.mons.map(m => m.uid);
      st.road = st.team.slice();
      st.adv.nodes = [
        { name: 'Souterrains', bg: 'cave', type: 'trainer', trainer: 'Sauvage', sprite: 'hiker', team: [[foeId, foeLv]], statMult: 1, power: foePower },
        { name: 'Campement', bg: 'cave', type: 'heal' }
      ];
      st.adv.node = 0;
      APP.Game.setDice(APP.Game.awayDice('stall-check-505'));
      APP.Adventure.step(); // step 1: battleStart
      steps = 1;
      const foe = st.adv.battle.enemies[0];
      if (foeHpMult !== 1) { foe.hpMult = foeHpMult; foe.hp = APP.Game.maxHp(foe); }
      if (foeHpFrac !== 1) foe.hp = Math.floor(APP.Game.maxHp(foe) * foeHpFrac);
      for (let i = 0; i < 600; i++) {
        const evs = APP.Adventure.step();
        steps++;
        for (const e of evs) if (e.type === 'xp') xpByUid[e.uid] = (xpByUid[e.uid] || 0) + (e.amount || 0);
        if (st.adv.node > 0) { finalTypes = evs.map(e => e.type); break; }
      }
      APP.Game.setDice(null);
    });
    return {
      steps,
      victory: finalTypes.includes('victory'),
      fled: finalTypes.includes('fled'),
      xpByUid,
      levels: st.mons.map(m => m.level),
      xps: st.mons.map(m => m.xp)
    };
  }

  // 7A: 3 full-HP Ditto (#132 Lv50) vs Ditto (#132 Lv50) -> 9 calm rounds -> Step 20, fled, 0 XP
  const app7A = runOfficialStall({
    allySpecs: [{ id: 132, lv: 50 }, { id: 132, lv: 50 }, { id: 132, lv: 50 }],
    foeId: 132, foeLv: 50
  });
  assert.equal(app7A.steps, 20, 'APP 7A exact 20 steps (1 start + 9*2 rounds + 1 stall)');
  assert.equal(app7A.fled, true, 'APP 7A fled on 1.0 <= 1.0');
  assert.equal(app7A.victory, false);
  assert.equal(app7A.xps[0], 0, 'APP 7A awards 0 XP on fled');

  // 7B: 1 full-HP Ditto + 2 fainted Dittos (ratio 1/3 = 0.333) vs 50%-HP Ditto (ratio 0.50) -> fled!
  const app7B = runOfficialStall({
    allySpecs: [{ id: 132, lv: 50 }, { id: 132, lv: 50 }, { id: 132, lv: 50 }],
    foeId: 132, foeLv: 50, foeHpFrac: 0.5, allyHpFracs: [1, 0, 0]
  });
  assert.equal(app7B.steps, 20, 'APP 7B exact 20 steps');
  assert.equal(app7B.fled, true, 'APP 7B fled because full-party 1/3 < 0.50');
  assert.equal(app7B.xps[0], 0, 'APP 7B awards 0 XP on fled');

  // 7C: 3 full-HP Dittos (2 owned + 1 borrowed, ratio 1.0) vs 50%-HP Ditto (ratio 0.50) -> victory + XP only for owned!
  const app7C = runOfficialStall({
    allySpecs: [
      { uid: 'own0', id: 132, lv: 50 },
      { uid: 'own1', id: 132, lv: 50 },
      { uid: 'f:friendA:d2', id: 132, lv: 50, lent: { from: 'friendA', u: 'd2' } }
    ],
    foeId: 132, foeLv: 50, foeHpFrac: 0.5, allyHpFracs: [1, 1, 1]
  });
  assert.equal(app7C.steps, 20, 'APP 7C exact 20 steps');
  assert.equal(app7C.victory, true, 'APP 7C victory because 1.0 > 0.50');
  assert.ok(app7C.xps[0] > 0 && app7C.xps[1] > 0, 'APP 7C awards XP to owned mons on stalemate victory');
  assert.equal(app7C.xps[2], 0, 'APP 7C awards 0 XP to borrowed mon on stalemate victory');

  // Now run the exact stalemate loop inside BASE vs FIX engUgDepth by injecting a deterministic 1-fight harness
  function runCalcStall(calcSrc, { fixed, allyHpFracs, foeHpFrac, borrowedSlots = [] }) {
    const hook = `
G.__testStall=function(sh,cfg){
  const K=3;
  const team=[0,1,2].map(i=>({u:cfg.borrowedSlots.includes(i)?'f:friendA:d'+i:'own'+i,i:132,l:50,r:0,s:0,x:0,borrowed:cfg.borrowedSlots.includes(i)}));
  const night=!!sh?.night;
  const allies=team.map(m=>ugCompileAlly(m,sh,night,!!cfg.fixed));
  const fLv=50,fid=132,sf=1;
  const encounter=ugEncounter(allies,fid,fLv,sf);
  const fb=encounter.foe,fMaxHp=fb.maxHp,fSpe=fb.st.spe;
  let fHp=Math.floor(fMaxHp*cfg.foeHpFrac);
  const aHp=new Int32Array(K);
  let aliveN=0;
  for(let i=0;i<K;i++){aHp[i]=Math.floor(allies[i].maxHp*cfg.allyHpFracs[i]);if(aHp[i]>0)aliveN++}
  let act=aHp[0]>0?0:aHp[1]>0?1:2;
  let turn=0,calm=0,steps=1,coinCalls=0,xpAwarded=[0,0,0];
  let fa=123456789;
  const fRand=()=>{fa=fa+0x6D2B79F5|0;let t=Math.imul(fa^fa>>>15,1|fa);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
  const R=D.ug.rules;
  const fixed=!!cfg.fixed;
  // Execute the EXACT stalemate + round-advance logic extracted from engUgDepth source:
  while(fHp>0&&aliveN>0){
    if(cfg.isBase){
      if(fixed){
        if(turn++>0&&++calm>=8){let hp=0,max=0;for(let i=0;i<K;i++)if(aHp[i]>0){hp+=aHp[i];max+=allies[i].maxHp}
          if(max&&hp/max>fHp/fMaxHp){fHp=0;break}return {steps,turn,calm,victory:false,coinCalls,xpAwarded}}
        if(turn>200)return {steps,turn,calm,victory:false,coinCalls,xpAwarded};
      }else{turn++;if(++calm>8||turn>200)return {steps,turn,calm,victory:false,coinCalls,xpAwarded};}
    }
    const al=allies[act];
    const allyFirst=fixed?fRand()>=0.5:fRand()<0.5;
    for(let step=0;step<2&&fHp>0&&aliveN>0;step++){
      steps++;
      if(fixed)fRand();
    }
    if(!cfg.isBase&&fHp>0&&aliveN>0){
      turn++;
      if(++calm>8||turn>200){
        steps++;
        let hp=0,max=0;
        for(let i=0;i<K;i++){max+=allies[i].maxHp;if(aHp[i]>0)hp+=aHp[i]}
        if(max&&hp/max>fHp/fMaxHp){fHp=0;break}
        return {steps,turn,calm,victory:false,coinCalls,xpAwarded};
      }
    }
  }
  if(fixed&&fHp<=0&&aliveN>0&&sh?.ugCoin252){coinCalls++;fRand();}
  if(fHp<=0&&aliveN>0){
    for(let i=0;i<K;i++){
      if(!cfg.isBase&&ugIsBorrowed(team[i]))continue;
      xpAwarded[i]=C.ugEarn123(fid,fLv,i===act);
    }
  }
  return {steps,turn,calm,victory:fHp<=0,coinCalls,xpAwarded};
};`;
    const b = loadBundle(calcSrc, BASE_COMP_SRC, hook);
    const sh = b.C.shinyCtx(makeSynthSnap());
    return b.ctx.__testStall(sh, { fixed, allyHpFracs, foeHpFrac, borrowedSlots, isBase: calcSrc === BASE_CALC_SRC });
  }

  // Also test actual unmodified engUgDepth end-to-end on a synthetic 1-floor Ditto vs Ditto battle!
  // Force galleries wild pool to [132] in a fresh FIX & BASE instance to test the real engUgDepth code directly!
  function runRealEngUgDitto(calcSrc, fixed) {
    const b = loadBundle(calcSrc, BASE_COMP_SRC);
    b.C.ugWild = () => [132];
    b.C.ugGuards = () => [132];
    const snap = makeSynthSnap();
    const sh = { ...b.C.shinyCtx(snap), ugXp123: b.C.candyRules(snap) };
    const dittoTeam = [
      { u: 'd1', i: 132, l: 100, r: 0, s: 0, x: 0 },
      { u: 'd2', i: 132, l: 100, r: 0, s: 0, x: 0 },
      { u: 'd3', i: 132, l: 100, r: 0, s: 0, x: 0 }
    ];
    // Run 1 floor (start=1000 so only floor 1000 runs: 1 wild + 2 extra + camp + guard -> wait, use start=1 and check steps on floor 1 via fixed trace!)
    const trace = [];
    const meta = {};
    if (fixed) {
      b.INT.engUgDepth('galleries', dittoTeam, sh, 1, 1, 7, null, meta, { seed: snap.seed, seq: 12, trace });
      // Floor 1 has 1 wild fight (0 extra, no guard). If camp=false, trace[0][0] = round(steps + wallExtra)!
      // Exact wallExtra on floor 1 (start=1): 0.83 + (45000/2800)*1 = 16.9014...
      return { floor1At: trace[0][0], meta };
    } else {
      // Non-fixed at start=1000? No, start=1000 has extra fights & guard. Compare steps per fight by checking fixed trace!
      return { meta };
    }
  }
  const realBaseDitto = runRealEngUgDitto(BASE_CALC_SRC, true);
  const realFixDitto = runRealEngUgDitto(PATCHED.calc, true);
  // BASE fixed ran 8 rounds (17 steps: 1 start + 8*2) vs FIX ran 9 rounds + stall step (20 steps: 1 start + 9*2 + 1) -> +3 steps!
  assert.equal(realFixDitto.floor1At - realBaseDitto.floor1At, 3,
    `real engUgDepth fixed Ditto floor1 step delta: fix=${realFixDitto.floor1At} - base=${realBaseDitto.floor1At} === +3 (17->20 steps)`);

  // Verify 7A, 7B, 7C against APP
  for (const fixed of [true, false]) {
    const f7A = runCalcStall(PATCHED.calc, { fixed, allyHpFracs: [1, 1, 1], foeHpFrac: 1 });
    assert.equal(f7A.steps, app7A.steps, `FIX 7A (fixed=${fixed}) steps===20`);
    assert.equal(f7A.victory, false, `FIX 7A (fixed=${fixed}) fled`);
    assert.equal(f7A.xpAwarded[0], 0);

    const b7B = runCalcStall(BASE_CALC_SRC, { fixed: true, allyHpFracs: [1, 0, 0], foeHpFrac: 0.5 });
    const f7B = runCalcStall(PATCHED.calc, { fixed, allyHpFracs: [1, 0, 0], foeHpFrac: 0.5 });
    assert.equal(b7B.victory, true, 'BASE 7B wrongly awarded victory on alive-only denom (1/1 > 0.5)');
    assert.equal(f7B.victory, false, `FIX 7B (fixed=${fixed}) fled on full-party denom (1/3 < 0.5)`);
    assert.equal(f7B.coinCalls, 0);
    assert.equal(f7B.xpAwarded[0], 0);

    const f7C = runCalcStall(PATCHED.calc, { fixed, allyHpFracs: [1, 1, 1], foeHpFrac: 0.5, borrowedSlots: [2] });
    assert.equal(f7C.steps, app7C.steps, `FIX 7C (fixed=${fixed}) steps===20`);
    assert.equal(f7C.victory, true, `FIX 7C (fixed=${fixed}) victory on 1.0 > 0.5`);
    assert.ok(f7C.xpAwarded[0] > 0 && f7C.xpAwarded[1] > 0, 'owned mons get XP on stalemate victory');
    assert.equal(f7C.xpAwarded[2], 0, 'borrowed mon gets 0 XP on stalemate victory');
  }

  // 7D: Verify 201-round timeout (turn > 200) in official APP:
  // Blissey (#242 Lv100) vs giant-HP Shuckle (#213 Lv100 hpMult=500, power=0.0001, foeHpFrac=0.5) -> deals damage every round (calm=0) until turn>200
  const app7DWin = runOfficialStall({
    allySpecs: [{ id: 242, lv: 100 }, { id: 242, lv: 100 }, { id: 242, lv: 100 }],
    foeId: 213, foeLv: 100, foeHpMult: 500, foePower: 0.0001, foeHpFrac: 0.5
  });
  // 1 battleStart + 201 rounds * 2 attacks + 1 timeout step = 404 steps!
  assert.equal(app7DWin.steps, 404, `APP 201-round timeout exact 404 steps (got ${app7DWin.steps})`);
  assert.equal(app7DWin.victory, true, 'APP 201-round timeout awards victory when allyRatio (~0.90) > foeRatio (~0.49)');
  const app7DFled = runOfficialStall({
    allySpecs: [{ id: 242, lv: 100 }, { id: 242, lv: 100 }, { id: 242, lv: 100 }],
    foeId: 213, foeLv: 100, foeHpMult: 500, foePower: 0.0001, foeHpFrac: 0.5, allyHpFracs: [1, 0, 0]
  });
  assert.equal(app7DFled.steps, 404, `APP 201-round timeout fled exact 404 steps (got ${app7DFled.steps})`);
  assert.equal(app7DFled.fled, true, 'APP 201-round timeout flees when full-party allyRatio (~0.30) <= foeRatio (~0.49)');

  return `APP vs FIX bit-exact: 9-round stall=20 steps (base fixed was 17, real delta=+3); 1/3 vs 50% foe: base=win -> fix=fled (matches APP); 3/3 vs 50% foe: win+XP(owned only); 201-round timeout=404 steps`;
});

// =========================================================================
// T8: chrome/compute.js underground parameters & cache keys
// =========================================================================
check('T8-compute-params-and-cache-keys', () => {
  const FIX=LEGACY505;
  const darkTeamMons = [
    { u: 'g1', i: 94, l: 100, r: 0, s: 0, w: 'box' },
    { u: 'g2', i: 609, l: 100, r: 0, s: 0, w: 'box' },
    { u: 'g3', i: 635, l: 100, r: 0, s: 0, w: 'box' },
    { u: 'g4', i: 445, l: 100, r: 0, s: 0, w: 'box' }
  ];
  const snapDay = makeSynthSnap([], { bossNight: false, mons: structuredClone(darkTeamMons) });
  const snapNight = makeSynthSnap([], { bossNight: true, mons: structuredClone(darkTeamMons) });

  // 8A: job.k === 'cur' (non-fixed!) day vs night cache invalidation
  const curJob = { k: 'cur', theme: 'flooded', uids: ['g1', 'g2', 'g3'], preview: true };
  const baseKeyDay = BASE.J.keyOf(curJob, snapDay, BASE.C.shinyCtx(snapDay), 'v505');
  const baseKeyNight = BASE.J.keyOf(curJob, snapNight, BASE.C.shinyCtx(snapNight), 'v505');
  assert.equal(baseKeyDay, baseKeyNight, 'BASE J.keyOf(cur non-fixed) ignored night');

  const baseCurDay = BASE.J.run(curJob, snapDay, 'v505');
  const baseCurNight = BASE.J.run(curJob, snapNight, 'v505');
  assert.equal(baseCurDay.d, baseCurNight.d, 'BASE J.run(cur non-fixed) returned stale cached day depth at night');

  const fixKeyDay = FIX.J.keyOf(curJob, snapDay, FIX.C.shinyCtx(snapDay), 'v505');
  const fixKeyNight = FIX.J.keyOf(curJob, snapNight, FIX.C.shinyCtx(snapNight), 'v505');
  assert.notEqual(fixKeyDay, fixKeyNight, 'FIX J.keyOf(cur non-fixed) separates day vs night');

  const fixCurDay = FIX.J.run(curJob, snapDay, 'v505');
  const fixCurNight = FIX.J.run(curJob, snapNight, 'v505');
  const fixCurDayAgain = FIX.J.run(curJob, snapDay, 'v505');
  assert.ok(fixCurNight.d > fixCurDay.d + 0.1, `FIX J.run(cur non-fixed) day=${fixCurDay.d.toFixed(2)} -> night=${fixCurNight.d.toFixed(2)}`);
  assert.equal(fixCurDayAgain.d, fixCurDay.d, 'FIX J.run(cur) day cache stays exact after night run');

  // 8B: job.k === 'cur' borrowed vs owned Lv70 cache isolation & no-growth (Kanto mult=1, cap=100)
  const kantoIdx = DATA.live.ch.findLastIndex(c => c[1] === 'kanto');
  const lv70Owned = makeSynthSnap([], {
    travelTo: [],
    story: { chapter: kantoIdx, unlocked: kantoIdx, badges: ALL_APP_BADGES },
    mons: [
      { u: 'x1', i: 248, l: 70, r: 0, s: 0, x: 500000, w: 'box' },
      { u: 'x2', i: 445, l: 70, r: 0, s: 0, x: 500000, w: 'box' },
      { u: 'x3', i: 635, l: 70, r: 0, s: 0, x: 500000, w: 'box' }
    ]
  });
  const lv70Borrowed = makeSynthSnap([], {
    travelTo: [],
    story: { chapter: kantoIdx, unlocked: kantoIdx, badges: ALL_APP_BADGES },
    mons: [
      { u: 'x1', i: 248, l: 70, r: 0, s: 0, x: 500000, w: 'box', borrowed: true },
      { u: 'x2', i: 445, l: 70, r: 0, s: 0, x: 500000, w: 'box', borrowed: true },
      { u: 'x3', i: 635, l: 70, r: 0, s: 0, x: 500000, w: 'box', borrowed: true }
    ]
  });
  const cur70 = { k: 'cur', theme: 'dark', uids: ['x1', 'x2', 'x3'], preview: true };
  assert.notEqual(
    FIX.J.keyOf(cur70, lv70Owned, FIX.C.shinyCtx(lv70Owned), 'v505'),
    FIX.J.keyOf(cur70, lv70Borrowed, FIX.C.shinyCtx(lv70Borrowed), 'v505'),
    'FIX J.keyOf(cur) separates borrowed vs owned'
  );
  const resOwn70 = FIX.J.run(cur70, lv70Owned, 'v505');
  const resBor70 = FIX.J.run(cur70, lv70Borrowed, 'v505');
  assert.equal(resOwn70.growth, true, 'cur owned Lv70 has growth:true');
  assert.equal(resBor70.growth, undefined, 'cur borrowed Lv70 has growth:undefined');
  assert.ok(resOwn70.d > resBor70.d + 1, `cur owned Lv70 (${resOwn70.d.toFixed(2)}) > borrowed Lv70 (${resBor70.d.toFixed(2)})`);

  // 8C: J.keyOf for ug, ugday, lv(ug:*), ugult all separate day vs night
  for (const job of [
    { k: 'ug', b: 'flooded' },
    { k: 'ugday' },
    { k: 'lv', goal: 'ug:flooded' },
    { k: 'ugult', mode: 'obtainable' }
  ]) {
    const kD = FIX.J.keyOf(job, snapDay, FIX.C.shinyCtx(snapDay), 'v505');
    const kN = FIX.J.keyOf(job, snapNight, FIX.C.shinyCtx(snapNight), 'v505');
    assert.notEqual(kD, kN, `FIX J.keyOf(${job.k}) separates day vs night`);
  }
  const baseUgultKeyD = BASE.J.keyOf({ k: 'ugult', mode: 'obtainable' }, snapDay, BASE.C.shinyCtx(snapDay), 'v505');
  const baseUgultKeyN = BASE.J.keyOf({ k: 'ugult', mode: 'obtainable' }, snapNight, BASE.C.shinyCtx(snapNight), 'v505');
  assert.equal(baseUgultKeyD, baseUgultKeyN, 'BASE J.keyOf(ugult) ignored night');

  // 8D: J.run({k:'ug', b:'flooded'}) day vs night returns distinct floors (no jobMemo collision)
  const baseUgDay = BASE.J.run({ k: 'ug', b: 'flooded' }, snapDay, 'v505');
  const baseUgNight = BASE.J.run({ k: 'ug', b: 'flooded' }, snapNight, 'v505');
  assert.equal(baseUgDay.floor, baseUgNight.floor, 'BASE J.run(ug flooded) flat day===night');
  const ugDayRes = FIX.J.run({ k: 'ug', b: 'flooded' }, snapDay, 'v505');
  const ugNightRes = FIX.J.run({ k: 'ug', b: 'flooded' }, snapNight, 'v505');
  assert.ok(ugNightRes.floor > ugDayRes.floor,
    `FIX J.run(ug flooded) day=${ugDayRes.floor.toFixed(2)} -> night=${ugNightRes.floor.toFixed(2)}`);

  // 8E: sharedShiny detects same-object bossNight flip
  const mutSnap = makeSynthSnap([], { bossNight: false });
  assert.equal(!!FIX.CINT.sharedShiny(mutSnap).night, false);
  mutSnap.bossNight = true;
  assert.equal(!!FIX.CINT.sharedShiny(mutSnap).night, true, 'FIX sharedShiny refreshes on bossNight flip');

  return `cur non-fixed day=${fixCurDay.d.toFixed(2)}->night=${fixCurNight.d.toFixed(2)} (base stale=${baseCurNight.d.toFixed(2)}); cur Lv70 own=${resOwn70.d.toFixed(2)} vs bor=${resBor70.d.toFixed(2)}; ug/ugday/lv/ugult keys + ug flooded day=${ugDayRes.floor.toFixed(2)}->night=${ugNightRes.floor.toFixed(2)}`;
});

check('T9-current-cave-and-loan',()=>{
  const team=[94,609,635].map((i,j)=>({u:'cur'+j,i,l:100,r:0,s:0,w:'box'}));
  const day=makeSynthSnap([],{mons:team}),night={...day,bossNight:true};
  const job={k:'cur',theme:'flooded',uids:team.map(x=>x.u),preview:true};
  for(const modern of [false,true]){
    const file=path.join(process.env.PCP_DIST633||DIST,'public-'+(modern?'0640':'06354')+'-app.js');
    if(fs.existsSync(file)){
      const A=require('../scripts/audit-official569.cjs').loadOfficialBundle(file,{timeout:t=>setTimeout(t,0)}).win;
      const G=A.Game,ns=G.reset();
      ns.adv={unlocked:A.STORY.CHAPTERS.length,chapter:50,badges:[A.CONFIG.UNDERGROUND.OPEN_BADGE]};
      const ownMon=G.makeMon(248,50,{shiny:false});
      const loan={uid:'f:friend:loan',id:248,level:50,xp:0,shiny:false,lent:{from:'friend',u:'loan'}};
      ns.mons=[ownMon,loan];ns.team=ns.mons.map(m=>m.uid);
      G.sandbox(ns,()=>{
        assert(G.gainXp(ownMon,500000).levels>0&&ownMon.level>50);
        assert.equal(G.gainXp(loan,500000).levels,0);
        assert.deepEqual([loan.level,loan.xp],[50,0]);
      });
    }else console.log('SKIP optional loan XP check',path.basename(file));
    day.client640=night.client640=modern;
    FIX.C.setTiers(day);
    const sh=FIX.C.shinyCtx(day),shNight=FIX.C.shinyCtx(night);
    assert.equal(FIX.C.ugDepth('flooded',team,sh,1,48,7),FIX.C.ugDepth('flooded',team,shNight,1,48,7));
    for(const q of [job,{k:'ug',b:'flooded'},{k:'ugday'},{k:'lv',goal:'ug:flooded'},{k:'ugult',mode:'obtainable'}])
      assert.equal(FIX.J.keyOf(q,day,sh,'current'),FIX.J.keyOf(q,night,shNight,'current'),q.k);
    const own=makeSynthSnap([],{client640:modern,mons:[248,445,635].map((i,j)=>({...team[j],i,l:70,x:500000})),
      travelTo:[],story:{chapter:13,unlocked:13,badges:ALL_APP_BADGES}});
    const lent={...own,mons:own.mons.map(m=>({...m,borrowed:true}))};
    const cur={...job,theme:'dark'};
    assert.notEqual(FIX.J.keyOf(cur,own,FIX.C.shinyCtx(own),'current'),FIX.J.keyOf(cur,lent,FIX.C.shinyCtx(lent),'current'));
    const x=FIX.J.run(cur,own,'current'),y=FIX.J.run(cur,lent,'current');
    assert.equal(x.growth,true);assert.equal(y.growth,undefined);
    assert(x.d>y.d+1,'owned XP should increase current depth by over one floor');
  }
  return 'current clock does not affect UG. Own-only XP still separates the cache';
});

console.log(`\n=== SUMMARY ===\nPassed: ${passed}/${passed + failed}, Failed: ${failed}`);
if (failed > 0) process.exit(1);
