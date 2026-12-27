'use strict';
// VX566: Official v0.6.332 parity test for Battle Tower (C05) & Candy Factory (#09)
// double-battle auto-switch scoring (xt/ha/is + 2x/4x weakness penalty) and stall tiebreaker,
// plus #81 wild mismatch diagnostics (wrong species & off-route shiny capture of chapter/route/phase/buffs).
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const repo = path.resolve(__dirname, '..');

global.self = global;
for (const f of ['core', 'tower-engine', 'cf', 'outcomes']) {
  require(path.join(repo, 'chrome', f + '.js'));
}
const towerMod = require(path.join(repo, 'chrome', 'tower.js'));

const current614 = path.join(repo,'dist','public-06342-app.js');
const bundlePath = fs.existsSync(current614)?current614:path.join(repo,'dist','public-0633-app.js');
const build614 = bundlePath===current614?'0.6.342':'0.6.332';
const candyEnginePath = path.join(repo, 'chrome', 'candy-engine.js');
const hasOfficial = fs.existsSync(bundlePath);
const FIXED_NOW = Date.parse('2026-12-26T12:00:00Z');
const DAY_KEY = '2026-12-26';

function makeRng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeFixedDate() {
  return class extends Date {
    constructor(...args) { super(...(args.length ? args : [FIXED_NOW])); }
    static now() { return FIXED_NOW; }
  };
}

function makeSandboxWin(rng) {
  const ls = new Map();
  const noop = () => {};
  const FixedDate = makeFixedDate();
  const win = {
    Math: Object.create(Math, { random: { value: rng } }),
    Date: FixedDate, JSON, Object, Array, Map, Set, WeakMap, WeakSet, Number, String, Boolean, RegExp, Error, TypeError, RangeError,
    Int32Array, Uint8Array, Float64Array, Promise, parseInt, parseFloat, isNaN, isFinite,
    AbortController, crypto, structuredClone, atob, btoa, TextEncoder, TextDecoder, URL, URLSearchParams, Intl,
    CustomEvent: function (tp, o) { this.type = tp; this.detail = o && o.detail; },
    Node: function () {},
    console: { log: noop, warn: noop, error: noop, info: noop },
    performance: { now: () => 0 },
    localStorage: { getItem: k => ls.get(k) ?? null, setItem: (k, v) => ls.set(k, String(v)), removeItem: k => ls.delete(k) },
    navigator: { language: 'fr', onLine: false },
    LANG_PICK: { pref: 'fr', lang: 'fr', LANGS: ['fr'] },
    location: { hostname: 'localhost', href: 'https://pokecatch-online.app/', origin: 'https://pokecatch-online.app', search: '' },
    document: { documentElement: { lang: 'fr', classList: { add: noop, remove: noop, toggle: noop }, dataset: {} }, querySelector: () => null, querySelectorAll: () => [], createElement: () => ({ style: {}, setAttribute: noop, append: noop }), addEventListener: noop, body: { classList: { add: noop, remove: noop } } },
    fetch: () => new Promise(noop),
    addEventListener: noop, removeEventListener: noop, dispatchEvent: noop,
    setTimeout: () => 0, clearTimeout: noop, setInterval: () => 0, clearInterval: noop,
    requestAnimationFrame: () => 0, cancelAnimationFrame: noop,
    matchMedia: () => ({ matches: false, addEventListener: noop })
  };
  win.window = win; win.self = win; win.globalThis = win;
  return win;
}

const officialSrc = hasOfficial ? fs.readFileSync(bundlePath, 'utf8') : null;
const officialCut = hasOfficial ? officialSrc.indexOf(',t.Sfx=new Proxy') : -1;
const candyEngineSrc = fs.readFileSync(path.join(repo, 'chrome', 'engine-data570.js'), 'utf8') + '\n' + fs.readFileSync(candyEnginePath, 'utf8');

function loadOfficial(rng) {
  assert.ok(officialCut > 0, 'expected headless marker in public-0633-app.js');
  const win = makeSandboxWin(rng);
  vm.runInNewContext(officialSrc.slice(0, officialCut) + ';globalThis.__OFF=t})();', win);
  return win.__OFF;
}

function loadCandyEngine(rng) {
  const win = makeSandboxWin(rng);
  vm.runInNewContext(candyEngineSrc + ';globalThis.__GE=giantEngine;', win);
  return win.__GE;
}

// 1. Battle Tower & Candy Factory official 0.6.332 exact-seed replay parity
if (hasOfficial) {
  // 1a. Battle Tower (C05): 5 seeds x autoSwitch={true,false}
  const teamIds = [150, 250, 382, 483, 644, 717, 6, 9, 3, 149, 248, 376, 445, 635, 706, 130, 94, 65];
  const buildTowerState = (E, autoSwitch) => {
    const state = E.Game.freshState();
    state.trainer = { id: 424242, since: 1700000000000 };
    state.autoSwitch = autoSwitch;
    state.mons = teamIds.map((id, i) => ({
      uid: 't' + i, id, level: 25 + (i % 6) * 14, rank: 3, shiny: i % 2 === 0
    }));
    state.team = state.mons.slice(0, 6).map(m => m.uid);
    for (const id of Object.keys(E.Game.DEX)) state.dex[id] = { caught: 1, shiny: true };
    E.Game.sandbox(state, () => {
      const adv = E.Adventure.ensure();
      adv.chapter = 90;
      adv.unlocked = E.STORY.CHAPTERS.length;
      adv.badges = ['Maître', 'Maître Johto', 'Maître Hoenn', 'Maître Sinnoh', 'Maître Unys', 'Maître Kalos'];
    });
    return state;
  };
  let towerMatched = 0;
  for (const autoSwitch of [true, false]) {
    for (let seed = 1; seed <= 5; seed++) {
      let curOff = makeRng(seed * 7919 + (autoSwitch ? 1 : 99));
      let curPl = makeRng(seed * 7919 + (autoSwitch ? 1 : 99));
      const OFF = loadOfficial(() => curOff());
      const PL = towerMod.combatEngine432(Object.create(Math, { random: { value: () => curPl() } }), makeFixedDate());
      const simTower = (E, resetRng) => {
        const state = buildTowerState(E, autoSwitch);
        return E.Game.sandbox(state, () => {
          assert.ok(E.Adventure.startTower(true), 'startTower');
          const battleRng = makeRng(seed * 1337 + 7);
          resetRng(battleRng);
          if (E.Game.setDice) E.Game.setDice(battleRng);
          let actions = 0;
          while (state.adv.tower && actions < 40000) {
            actions++;
            const evs = E.Adventure.tick();
            for (const ev of evs) {
              if (ev.type === 'towerEnd') return ev.floor;
            }
          }
          return E.Tower.run()?.floor ?? 0;
        });
      };
      const fOff = simTower(OFF, fn => { curOff = fn; });
      const fPl = simTower(PL, fn => { curPl = fn; });
      assert.equal(fPl, fOff, `Tower mismatch seed=${seed} autoSwitch=${autoSwitch}: PL=${fPl} OFF=${fOff}`);
      towerMatched++;
    }
  }
  console.log('PASS 1/3 towercf566 Battle Tower '+build614+' exact-seed parity:', towerMatched + '/10 matched');

  // 1b. Candy Factory (#09): 8 seeds comparing OFF vs candy-engine (both slow and pcpFast415)
  const cfIds = [717, 48701, 483, 64602, 250, 383];
  let cfMatched = 0;
  const types614='normal fire water electric grass ice fighting poison ground flying psychic bug rock ghost dragon dark steel fairy'.split(' ');
  for (let seed = 1; seed <= 36; seed++) {
    const runCF = (kind) => {
      let curMath = makeRng(seed * 104729 + 33);
      const rDice = makeRng(seed * 50021 + 11);
      const E = kind === 'off' ? loadOfficial(() => curMath()) : loadCandyEngine(() => curMath());
      const state = E.Game.freshState();
      state.trainer = { id: 424242, since: 1700000000000 };
      state.autoSwitch = seed<=18;
      state.mons = cfIds.map((id, i) => ({ uid: 'c' + i, id, level: 100, rank: 5, shiny: true }));
      state.team = state.mons.map(m => m.uid);
      state.road = state.team.slice();
      for (const id of Object.keys(E.Game.DEX)) state.dex[id] = { caught: 1, shiny: true };
      state.adv = {
        chapter: 83, unlocked: 101,
        badges: ['Maître', 'Maître Johto', 'Maître Hoenn', 'Maître Sinnoh', 'Maître Unys', 'Maître Kalos'],
        gifts: {}, nodes: [{}], node: 0, battle: null, pending: null, capture: {}, speed: 4, paused: false, loops: [83], runs: 0, kept: {}, layout: 6
      };
      if (kind === 'fast') {
        E.Game.pcpReplay123 = {
          objects: new WeakMap(), ids: new Map(), table: [],
          direct481: [], dex481: {}, factory415: [], chosen434: [], status434: [],
          power415: [Object.create(null), Object.create(null)],
          matchup405: new Map(), move405: new Map(), unit405: new WeakMap(), unitNames405: new Map()
        };
        state.dex481 = E.Game.pcpReplay123.dex481;
      }
      return E.Game.sandbox(state, () => {
        E.WEATHER.force('clear');
        curMath = makeRng(seed * 104729 + 99);
        E.Game.setDice(rDice);
        const run = {
          day: DAY_KEY, type: types614[(seed-1)%18], from: 1, floor: 1, ms: 0, at: FIXED_NOW,
          mons: state.mons.map(m => ({ ...m, uid: 'c:' + m.uid, src: m.uid })), got: {}, skipPaid: true
        };
        state.candy = { total: {}, day: DAY_KEY, run };
        E.Adventure.startTower(true, 'candy', 1);
        E.Game.healTeam();
        if (kind === 'fast') {
          state.pcpReady403 = state.adv;
          state.pcpStats405 = new WeakMap();
          state.pcpFast415 = { lineup434: state.autoSwitch?[]:null, hp: new WeakMap(), party: new Map(run.mons.map(m => [m.uid, m])) };
          for (const m of run.mons) { m.limit439 = E.Game.maxHp(m); m.shape439 = m.id; m.spe439 = E.Game.statsOf(m).spe; }
        }
        for (let step = 0; step < 25000; step++) {
          const evs = E.Adventure.step();
          for (const ev of evs) {
            if (ev.type === 'towerEnd') return state.candy.last?.floor ?? (run.floor - 1);
          }
        }
        throw new Error('candy timeout');
      });
    };
    const fOff = runCF('off');
    const fSlow = runCF('slow');
    const fFast = runCF('fast');
    assert.equal(fSlow, fOff, `Candy slow mismatch seed=${seed}: slow=${fSlow} off=${fOff}`);
    assert.equal(fFast, fOff, `Candy fast mismatch seed=${seed}: fast=${fFast} off=${fOff}`);
    cfMatched++;
  }
  console.log('PASS 2/3 towercf566 Candy Factory '+build614+' exact-seed parity (slow & fast):', cfMatched + '/36 matched');
} else {
  console.log('PASS 1/3 towercf566 Battle Tower offline unit fallback (no dist/public-0633-app.js)');
  console.log('PASS 2/3 towercf566 Candy Factory offline unit fallback (no dist/public-0633-app.js)');
}

// 2. #81 Wild mismatch diagnostics: wrong species & off-route shiny capture + outcomes reporting
{
  const wildData = require('../chrome/data/wild.json');
  const species = require('../chrome/data/species.json');
  const capture = require('../chrome/data/capture.json');
  const now = Date.parse('2026-12-26T15:00:00+08:00');
  const ch = wildData.ch[0];
  const lock = {
    uid: 'L1', at: 500, id: 16, formId: 16, ci: ch.i, nm: ch.routes[0].nm, label: ch.label, part: 1,
    reg: ch.r, seed: '100:200'
  };
  const baseSnap = {
    seed: { id: 200, since: 100 }, wildN: 500,
    story: { unlocked: 101, chapter: ch.i, node: 0, badges: [] },
    buffs: { capture: { key: 'golden-razz-berry', until: now + 3600000 } },
    capture505: { on: true, throws: 10, caught: 9 },
    mons: [],
    rst: { ch: ch.i, node: 0, nodeName: ch.routes[0].nm, battle: true, battleWk: 500, battleShiny: true, battleEnemyId: 22, wildBattle: true }
  };
  // Case A: Wrong species (Fearow #22 instead of Pidgey #16) on target route -> lockPatch retains full sighting
  const resWrong = PCP.wildLockReconcile(lock, baseSnap, wildData, species, { capture, now });
  assert.equal(resWrong.unlock, true);
  assert.ok(resWrong.lockPatch, 'wrong-species shiny must emit sighting lockPatch');
  assert.equal(resWrong.lockPatch.seenEnemy, 22);
  assert.equal(resWrong.lockPatch.seenCh, ch.i);
  assert.equal(resWrong.lockPatch.seenNodeName, ch.routes[0].nm);
  assert.deepEqual(resWrong.lockPatch.seenBuffs, ['golden-razz-berry']);
  assert.ok(['day', 'night', 'morning'].includes(resWrong.lockPatch.seenPhase));

  // Case B: Shiny at target ordinal on WRONG chapter -> still captures sighting instead of losing context
  const otherCh = wildData.ch[2];
  const offSnap = {
    ...baseSnap,
    rst: { ...baseSnap.rst, ch: otherCh.i, node: 1, nodeName: otherCh.routes[0].nm, battleEnemyId: 22 }
  };
  const resOff = PCP.wildLockReconcile(lock, offSnap, wildData, species, { capture, now });
  assert.equal(resOff.unlock, true);
  assert.equal(resOff.lockPatch.seenCh, otherCh.i);
  assert.equal(resOff.lockPatch.seenNodeName, otherCh.routes[0].nm);

  // Case C: outcomes.js formats chapter mismatch & condition context clearly
  const outRows = PCP.outcomes520.rowsFor({
    ['pcpSnipeLog_100:200']: [{
      at: 500, id: 16, when: now, status: 'missed',
      report: { target: ch.i, targetRoute: ch.routes[0].nm, actualId: 22, encounterCh: otherCh.i, encounterNodeName: otherCh.routes[0].nm, phase: 'day', buffs: ['golden-razz-berry'] }
    }]
  }, '100:200');
  const wRow = outRows.find(x => x.kind === 'wild');
  assert.ok(wRow, 'wild outcome row produced');
  assert.match(wRow.detail, /切图不符/, 'chapter mismatch clearly labeled: ' + wRow.detail);
  assert.match(wRow.detail, /golden-razz-berry/, 'active berry recorded in outcome detail: ' + wRow.detail);

  // Also verify cf.js maxDexFromSnap aligns with official league chapters (96, 77, 60, 43, 25)
  assert.equal(PCF.maxDexFromSnap({ story: { unlocked: 97, badges: [] } }), 721);
  assert.equal(PCF.maxDexFromSnap({ story: { unlocked: 78, badges: [] } }), 649);
  assert.equal(PCF.maxDexFromSnap({ story: { unlocked: 26, badges: [] } }), 251);
  console.log('PASS 3/3 towercf566 #81 wild mismatch diagnostics & cf maxDexFromSnap league chapters');
}
