'use strict';
// Poke'Catch Planner 5.0 · Official Bundle Automated Structural Auditor (audit-official569)
// Parses any official Poke'Catch public bundle (app.<hash>.js) in a read-only VM sandbox
// and diffs all core tables (species, moves, type chart, weather, MegaChapters, WorldTrade,
// Tower/CF double-battle rules, GEM_SHARDS, LEGEND_PITY) against local chrome/data + engines.
// Usage: node scripts/audit-official569.cjs --bundle dist/public-0633-app.js [--check] [--json]
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.resolve(__dirname, '..');
const read = rel => fs.readFileSync(path.join(ROOT, rel), 'utf8');
const readJson = rel => JSON.parse(read(rel));

function loadOfficialBundle(bundlePath, { timeout = () => 1, random, instrument = s => s } = {}) {
  const src = instrument(fs.readFileSync(bundlePath, 'utf8'));
  const noop = () => {};
  const fakeCtx = () => ({
    fillStyle: '', strokeStyle: '', globalAlpha: 1, font: '', textAlign: '', textBaseline: '', imageSmoothingEnabled: false,
    fillRect: noop, strokeRect: noop, clearRect: noop, drawImage: noop, beginPath: noop, closePath: noop,
    moveTo: noop, lineTo: noop, arc: noop, rect: noop, fill: noop, stroke: noop, clip: noop,
    save: noop, restore: noop, translate: noop, scale: noop, rotate: noop, setTransform: noop,
    fillText: noop, strokeText: noop, measureText: () => ({ width: 0 }),
    createLinearGradient: () => ({ addColorStop: noop }), createRadialGradient: () => ({ addColorStop: noop }),
    getImageData: () => ({ data: new Uint8ClampedArray(4) }), putImageData: noop
  });
  const mkEl = () => ({
    style: { setProperty: noop, removeProperty: noop }, dataset: {},
    classList: { add: noop, remove: noop, toggle: noop, contains: () => false },
    setAttribute: noop, getAttribute: () => null, removeAttribute: noop,
    appendChild: noop, append: noop, prepend: noop, remove: noop, replaceChildren: noop,
    addEventListener: noop, removeEventListener: noop, querySelector: () => null,
    querySelectorAll: () => [], getBoundingClientRect: () => ({ width: 0, height: 0, top: 0, left: 0 }),
    getContext: fakeCtx, innerHTML: '', textContent: '', value: '', width: 0, height: 0
  });
  const doc = {
    documentElement: mkEl(), head: mkEl(), body: mkEl(), readyState: 'loading', hidden: false,
    createElement: mkEl, createDocumentFragment: mkEl, createTextNode: () => ({}),
    getElementById: () => null, querySelector: () => null, querySelectorAll: () => [],
    addEventListener: noop, removeEventListener: noop
  };
  const ls = new Map();
  const storage = {
    getItem: k => (ls.has(k) ? ls.get(k) : null),
    setItem: (k, v) => ls.set(k, String(v)),
    removeItem: k => ls.delete(k),
    clear: () => ls.clear()
  };
  const win = {
    document: doc,
    location: { hostname: 'pokecatch-online.app', origin: 'https://pokecatch-online.app', pathname: '/', search: '', hash: '', href: 'https://pokecatch-online.app/' },
    navigator: { language: 'fr', languages: ['fr'], userAgent: 'audit569', onLine: false },
    LANG_PICK: { pref: 'fr', lang: 'fr', LANGS: ['fr'] },
    localStorage: storage, sessionStorage: storage,
    performance, Date, Math: random ? Object.assign(Object.create(Math), {random}) : Math, console: { log: noop, warn: noop, error: noop, info: noop, debug: noop },
    setTimeout: timeout, clearTimeout: noop, setInterval: () => 1, clearInterval: noop,
    requestAnimationFrame: () => 1, cancelAnimationFrame: noop,
    addEventListener: noop, removeEventListener: noop, dispatchEvent: noop,
    matchMedia: () => ({ matches: false, addEventListener: noop, removeEventListener: noop }),
    ResizeObserver: class { observe() {} disconnect() {} },
    MutationObserver: class { observe() {} disconnect() {} },
    IntersectionObserver: class { observe() {} disconnect() {} },
    AbortController, AbortSignal, URL, URLSearchParams, TextEncoder, TextDecoder,
    Headers, Request, Response, Blob, crypto: globalThis.crypto,
    BroadcastChannel: class { postMessage() {} close() {} addEventListener() {} },
    MessageChannel: class { constructor() { this.port1 = { onmessage: null }; this.port2 = { postMessage() {} }; } },
    fetch: () => new Promise(noop),
    Audio: class { play() { return Promise.resolve(); } pause() {} },
    Image: class {},
    Node: class {},
    Element: class {},
    HTMLElement: class {},
    SVGElement: class {},
    DocumentFragment: class {},
    CSS: { escape: s => String(s) },
    getComputedStyle: () => ({ getPropertyValue: () => '' }),
    CustomEvent: class { constructor(t, o) { this.type = t; this.detail = o?.detail; } },
    Event: class { constructor(t) { this.type = t; } }
  };
  win.window = win;
  win.self = win;
  win.globalThis = win;
  const ctx = vm.createContext(win);
  const cutMatch = /,([A-Za-z_$][\w$]*)\.Sfx=new Proxy/.exec(src);
  if (cutMatch) {
    vm.runInContext(src.slice(0, cutMatch.index) + ';globalThis.__OFF=' + cutMatch[1] + '})();', ctx, { filename: path.basename(bundlePath) });
  } else {
    vm.runInContext(src, ctx, { filename: path.basename(bundlePath) });
  }
  return { win: win.__OFF || win, src, storage };
}

// Use the public client's own selectors for current encounters. Reading the
// old literal alone misses normal zones, form overrides, and every Elite tier.
function legendaryZoneRules(official, calcJs) {
  const { LegendZones:L, MegaChapters:M } = official;
  const rules = {}, ctx = {};
  vm.runInNewContext(calcJs, ctx, { filename: 'calc.js' });
  const C = ctx.PCC, zones = new Map();
  for (const z of [...L.ZONES, ...L.MEGA_ZONES, ...L.ROAM_ZONES, L.get(493)]) {
    for (const id of [z.id,...z.forms || []]) zones.set(id,z);
  }
  const ids = [...zones.keys(),...M.RAIDS.map(r=>r.mega)];
  C.setData({boss:{bosses:ids}});
  C.setTiers({client640:true,client641:['0.6.41','0.6.42','0.6.421'].includes(official.CONFIG.VERSION)});
  const same = (row,expected)=>!!row && row.hp === expected.hp && row.pwr === expected.power;
  for (const r of M.RAIDS) rules['chapterMega'+r.mega] = same(C.zoneInfo(r.mega),r);
  for (const [id,z] of zones) {
    rules['legendaryNormal'+id] = C.setBattleMode(id,0,false) && same(C.zoneInfo(id),L.knobs(z.id,id));
    for (let i=1;i<=6;i++) {
      const chroma=i===6, tier=Math.min(i,5);
      if (z.noElite && !(chroma && z.chromaOf)) continue;
      const prefix = z.mega ? 'legendaryMega' : 'legendary';
      const stage = chroma ? 'Chroma' : 'Elite'+tier+'-';
      rules[prefix+stage+id] = C.setBattleMode(id,tier,chroma) &&
        same(C.zoneInfo(id),L.eliteKnobs(z.id,id,tier,chroma));
    }
  }
  for (const id of Object.keys(L.ELITE_ADJ).map(Number).filter(k=>k>=49301&&k<=49317)) {
    for (let i=1;i<=6;i++) {
      const tier=Math.min(i,5),chroma=i===6;
      const pair=C.worldPair736(tier,chroma,null,null,id);
      const expected=L.eliteKnobs(493,id,tier,chroma);
      rules['worldForm'+id+'-'+i] = pair?.[0]===expected.hp && pair?.[1]===expected.power;
    }
  }
  return rules;
}

// The Chroma table is closure-local (ve in 0.6.332, Le in 0.6.342).
// Match its numeric pairs, not the minified name shared with unrelated objects.
function legendaryMegaChromaRules(src, calcJs) {
  const ids = [71501, 71502, 73801, 73811, 73821, 73831, 73841, 77191];
  const table = src.match(/=\s*\{\s*144:\s*\[[\d.]+,[\d.]+\],145:\s*\[[^\]{}]+\],([^{}]+)\}/)?.[1];
  if (!table) return { legendaryMegaChromaTable: false };
  const scales = new Map();
  for (const [, id, hp, power] of table.matchAll(/(\d+):\[([\d.]+),([\d.]+)\]/g)) {
    scales.set(Number(id), [Number(hp), Number(power)]);
  }
  if (!ids.some(id => scales.has(id))) return {}; // Before 0.6.341
  const lzt = JSON.parse(calcJs.match(/const LZT=(\{.*\});/)?.[1] || '{}');
  const checks = {}, current=src.includes('ELITE.CHROMA.STAT');
  for (const id of ids) {
    const row = lzt[id], scale = scales.get(id);
    // Chroma is based on Elite V. In 0.6.354 that is no longer the
    // unranked pair. Preserve the old comparison for archived clients.
    const elite=Array.isArray(row?.e?.[0])?row.e[4]:row?.e;
    const base=current?elite:row?.n;
    const final=current||!row?.p353?row?.c:[row.c[0],row.p353[1]];
    checks['legendaryMegaChroma' + id] = !!scale && [0, 1].every(i =>
      Number.isFinite(final?.[i]) && Math.abs(final[i] - base?.[i] * scale[i]) <= 1e-6);
  }
  return checks;
}

// Older public builds legitimately have six themes and a different wall schedule.
function undergroundRules(official, calcJs, ug) {
  if (!official?.WALL_DEEP) return {};
  const ctx = {};
  vm.runInNewContext(calcJs, ctx, { filename: 'calc.js' });
  const { UG_THEMES, UG_WALL } = ctx.PCC;
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const keys = official.THEMES.map(t => t.key);
  const checks = {
    undergroundThemes: keys.length === 12 && same(keys, UG_THEMES) && same(keys, Object.keys(ug.biomes)),
    undergroundWallMs: official.WALL_MS === 30000 && UG_WALL?.WALL_MS === official.WALL_MS,
    undergroundWallFrom: same(official.WALL_FROM, UG_WALL?.WALL_FROM),
    undergroundWallSlow: same(official.WALL_SLOW, UG_WALL?.WALL_SLOW),
    undergroundWallDeep: official.WALL_DEEP.FROM === 250 && official.WALL_DEEP.MS === 5000 &&
      same(official.WALL_DEEP, UG_WALL?.WALL_DEEP)
  };
  return checks;
}

function auditBundle(bundlePath) {
  const { win, src } = loadOfficialBundle(bundlePath);
  const core569 = require('../chrome/combat-core569.js');
  const modern = win.CONFIG?.ARCEUS_ALL_STAT != null;
  const fullTables = modern || win.CONFIG?.VERSION === '0.6.354';
  // Compare the same version-specific data that the calculator consumes.
  const blocData = core569.bloc736(readJson('chrome/data/bloc.json'), modern);
  const movesData = core569.moveData736(readJson('chrome/data/moves.json'), modern);
  const speciesData = readJson('chrome/data/species.json');
  const liveData = readJson('chrome/data/live.json');
  const coreJs = read('chrome/core.js');
  const calcJs = read('chrome/calc.js');
  const combatCoreJs = read('chrome/combat-core569.js');

  const diffs = [];
  const summary = {};

  // 1. Species base stats & types parity (all POKEDEX + FORMS + MEGA)
  const officialSp = new Map();
  for (const p of (win.POKEDEX || [])) officialSp.set(String(p.id), p);
  for (const f of (win.FORMS?.LIST || win.FORMS?.list || [])) {
    if (f && f.id != null) officialSp.set(String(f.id), f);
  }
  for (const [id, m] of Object.entries(win.Game?.DEX || {})) {
    if (m && m.stats) officialSp.set(String(id), m);
  }
  const statOrder = ['hp', 'atk', 'def', 'spa', 'spd', 'spe'];
  let speciesChecked = 0, statDiffs = 0, typeDiffs = 0, missingSpecies = 0;
  const speciesIds = new Set(Object.keys(blocData.sp));
  if (fullTables) for (const id of officialSp.keys()) speciesIds.add(id);
  for (const id of speciesIds) {
    const off = officialSp.get(id), loc = blocData.sp[id];
    if (!off || !loc) {
      if (fullTables) {
        missingSpecies++;
        diffs.push({ area: 'species.missing', id, missing: !loc ? 'local' : 'official' });
      }
      continue;
    }
    speciesChecked++;
    const offStats = statOrder.map(k => off.stats?.[k]);
    if (offStats.every(Number.isFinite) && JSON.stringify(offStats) !== JSON.stringify(loc[0])) {
      statDiffs++;
      diffs.push({ area: 'species.stats', id, local: loc[0], official: offStats });
    }
    if (Array.isArray(off.types) && JSON.stringify(off.types) !== JSON.stringify(loc[1])) {
      typeDiffs++;
      diffs.push({ area: 'species.types', id, local: loc[1], official: off.types });
    }
  }
  summary.species = { localTotal: Object.keys(blocData.sp).length, officialMatched: speciesChecked, statDiffs, typeDiffs, missingSpecies };

  // 2. 18x18 Type Chart parity (official TYPE_CHART vs bloc.json vs combat-core569 DEFAULT_EFF)
  let chartDiffs = 0;
  const offTC = win.TYPE_CHART || {};
  for (let a = 0; a < 18; a++) {
    const at = core569.TYPES[a];
    for (let d = 0; d < 18; d++) {
      const dt = core569.TYPES[d];
      const offV = offTC[at]?.[dt] ?? 1;
      const locV = blocData.tc?.[at]?.[dt] ?? 1;
      const kV = core569.DEFAULT_EFF[a * 18 + d];
      if (offV !== locV || offV !== kV) {
        chartDiffs++;
        diffs.push({ area: 'type_chart', atk: at, def: dt, official: offV, local: locV, kernel: kV });
      }
    }
  }
  summary.typeChart = { pairs: 324, diffs: chartDiffs };

  // 3. Key move & status parity (patched move power + Darkrai #491 dark-void@28 & no hypnosis + poison-gas 75)
  const locMoveByKey = new Map(movesData.mv.map((m, idx) => [m[0], { idx, m }]));
  const offMoveOf = k => (typeof win.Game?.moveOf === 'function' ? win.Game.moveOf(k) : win.MOVES?.[k]);
  const moveChecks = [
    ['oblivion-wing', 150],
    ['hyperspace-fury', 105]
  ];
  let moveDiffs = 0, movesChecked = 0, learnsetsChecked = 0;
  if (fullTables) {
    // The compact table contains damaging, learnable moves only. Keep the
    // level and order, since both affect which move is selected in battle.
    const used = new Set();
    const keys = new Set([...Object.keys(win.Game.DEX), ...Object.keys(movesData.learn)]);
    for (const id of keys) {
      const row = win.Game.DEX[id], flat = movesData.learn[id];
      const official = row && (row.learnAll || []).filter(([, k]) => win.MOVES[k] && win.Game.movePower(k) > 0)
        .map(([level, k]) => { used.add(k); return [level, k]; });
      const local = flat && [];
      if (flat) for (let i = 0; i < flat.length; i += 2) local.push([flat[i], movesData.mv[flat[i + 1]]?.[0]]);
      if (JSON.stringify(local) !== JSON.stringify(official)) {
        moveDiffs++;
        diffs.push({ area: 'move.learn', id, local, official });
      }
      learnsetsChecked++;
    }
    for (const key of new Set([...used, ...locMoveByKey.keys()])) {
      const m = locMoveByKey.get(key)?.m, off = used.has(key) && win.MOVES[key];
      const local = m && [m[1], m[2], m[3], m[4], !!m[5]];
      const official = off && [off.type, off.cat, win.Game.movePower(key), win.Game.moveAcc(key), win.CONFIG.MOVE_BLACKLIST.includes(key)];
      if (!local || !official || !official.every((v, i) => i === 3 ? Math.abs(v - local[i]) < 1e-8 : v === local[i])) {
        moveDiffs++;
        diffs.push({ area: 'move.data', key, local, official });
      }
      movesChecked++;
    }
    if (locMoveByKey.size !== movesData.mv.length) {
      moveDiffs++;
      diffs.push({ area: 'move.duplicates', count: movesData.mv.length - locMoveByKey.size });
    }
  }
  for (const [key, expectedPow] of moveChecks) {
    const locEntry = locMoveByKey.get(key);
    const hasSrcOverride = new RegExp('["\']?' + key + '["\']?\\s*:\\s*\\{?[^}]{0,40}' + expectedPow).test(src);
    if (!locEntry || locEntry.m[3] !== expectedPow || !hasSrcOverride) {
      moveDiffs++;
      diffs.push({ area: 'move.power', key, hasSrcOverride, local: locEntry?.m[3], expected: expectedPow });
    }
  }
  // Darkrai #491 learnset check: official runtime movesOf(491,28) + calc.js ENG_SM["491"] + combat-core569.js
  const off491Lv28 = typeof win.Game?.movesOf === 'function' ? win.Game.movesOf(491, 28) : [];
  const offHasDarkVoid28 = off491Lv28.some(m => (m?.key || m) === 'dark-void') || src.includes('"dark-void"');
  const offHasHypnosis = off491Lv28.some(m => (m?.key || m) === 'hypnosis');
  const calcHasDarkVoid28 = calcJs.includes('"491":[28,15]');
  const fb491 = movesData.fallback432?.rows?.['491'];
  const fbOk = !fb491 || (String(fb491).includes('28') && !JSON.stringify(movesData.learn?.['491'] || []).includes('hypnosis'));
  if (!offHasDarkVoid28 || offHasHypnosis || !calcHasDarkVoid28 || !combatCoreJs.includes('dark-void') || !fbOk) {
    moveDiffs++;
    diffs.push({ area: 'darkrai.learnset', offHasDarkVoid28, offHasHypnosis, calcHasDarkVoid28, engineOk: combatCoreJs.includes('dark-void'), fbOk });
  }
  const offPoisonGasAcc = offMoveOf('poison-gas')?.acc ?? offMoveOf('poison-gas')?.accuracy;
  if (offPoisonGasAcc != null && Math.min(75, offPoisonGasAcc) !== core569.RULES.poisonGasAcc) {
    moveDiffs++;
    diffs.push({ area: 'poison-gas.acc', official: offPoisonGasAcc, kernel: core569.RULES.poisonGasAcc });
  }
  summary.moves = { localCount: movesData.mv.length, movesChecked, learnsetsChecked, darkraiDarkVoid28: offHasDarkVoid28 && !offHasHypnosis && calcHasDarkVoid28, diffs: moveDiffs };

  // 4. Outer rules parity, including Legendary Mega Chroma from 0.6.341.
  const megaData = readJson('chrome/data/mega.json');
  const rulesChecks = {
    naturalMegaChapters: coreJs.includes("'slowbronite'") && coreJs.includes("'glalitite'") && coreJs.includes("'sharpedonite'") && src.includes('slowbronite') && src.includes('glalitite') && src.includes('sharpedonite'),
    houndoominiteIndoor: JSON.stringify(megaData).includes('"houndoominite"') && (JSON.stringify(megaData).includes('"inside":true') || JSON.stringify(liveData).includes('"inside":true')) && coreJs.includes("d.gem!=='houndoominite'"),
    shinyOffers3: src.includes('SHINY_OFFERS:3') && core569.RULES.shinyOffersMax === 3,
    gemShards: src.includes('GEM_SHARDS:[5,10,20,50]') && JSON.stringify(core569.RULES.gemShards) === '[5,10,20,50]',
    legendPity250: src.includes('LEGEND_PITY') && core569.RULES.legendPityStart === 250,
    doubleSwitchHarmonic: src.includes('Math.log2') && read('chrome/tower-engine.js').includes('Pa566') && read('chrome/candy-engine.js').includes('Pa566'),
    towerAbove10: src.includes('ABOVE:10') && read('chrome/tower-engine.js').includes('ABOVE:10'),
    ...(modern ? legendaryZoneRules(win, calcJs) : legendaryMegaChromaRules(src, calcJs)),
    ...undergroundRules(win.CONFIG?.UNDERGROUND, calcJs, readJson('chrome/data/ug.json'))
  };
  let ruleDiffs = 0;
  for (const [k, ok] of Object.entries(rulesChecks)) {
    if (!ok) {
      ruleDiffs++;
      diffs.push({ area: 'rules.' + k, ok });
    }
  }
  summary.rules = { checked: Object.keys(rulesChecks).length, diffs: ruleDiffs, detail: rulesChecks };

  // 5. Build hash check
  const buildMatch = src.match(/BUILD\s*[:=]\s*["']([a-f0-9]{8,16})["']/);
  summary.bundle = {
    file: path.basename(bundlePath),
    bytes: src.length,
    buildId: buildMatch?.[1] || 'unknown',
    speciesCatalog: Object.keys(speciesData.sp).length
  };

  return { ok: diffs.length === 0, driftCount: diffs.length, summary, diffs };
}

if (require.main === module) {
  const args = process.argv.slice(2);
  const bIdx = args.indexOf('--bundle');
  const bundlePath = bIdx >= 0 ? args[bIdx + 1] : (process.env.PCP_PUBLIC_APP || path.join(ROOT, 'dist', 'public-0633-app.js'));
  const check = args.includes('--check');
  const asJson = args.includes('--json');
  if (!fs.existsSync(bundlePath)) {
    console.error('Official bundle not found:', bundlePath);
    process.exit(2);
  }
  const report = auditBundle(bundlePath);
  if (asJson) {
    console.log(JSON.stringify(report, null, 2));
  } else {
    console.log(
      (report.ok ? 'PASS' : 'FAIL') + ' audit-official569',
      'species=' + report.summary.species.officialMatched + '/' + report.summary.species.localTotal,
      'typeChart=324/324(diffs=' + report.summary.typeChart.diffs + ')',
      'moves=' + report.summary.moves.localCount + '(diffs=' + report.summary.moves.diffs + ')',
      'learnsets=' + report.summary.moves.learnsetsChecked,
      'rules=' + report.summary.rules.checked + '(diffs=' + report.summary.rules.diffs + ')',
      'drift=' + report.driftCount
    );
    if (!report.ok) console.error(JSON.stringify(report.diffs.slice(0, 20), null, 2));
  }
  if (check && !report.ok) process.exit(1);
}

module.exports = { auditBundle, loadOfficialBundle, legendaryMegaChromaRules, legendaryZoneRules, undergroundRules };
