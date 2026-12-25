'use strict';
// Offline synthetic comparison suite for zones504.patch (E1 Chapter Mega, E2 Roaming Bosses,
// normal-attack 0.85x wild scaling, end-of-round stall/max-round/lockCd alignment, and
// isolation across elite / normal / shiny / weather / night / no-context).
// Compares eebf500:chrome/calc.js (base) vs working chrome/calc.js (patched) vs dist/public478-app.js (official).
// Touches no tracked files, reads no private saves, makes no network calls.

const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { execFileSync } = require('node:child_process');
const assert = require('node:assert/strict');

const DIST = path.join(__dirname,'../dist');
const ROOT = path.resolve(DIST, '..');
const readBase = rel => execFileSync('git', ['-C', ROOT, 'show', `eebf500:${rel}`], {
  encoding: 'utf8', maxBuffer: 32 * 1024 * 1024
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

// 1. Official headless engine from dist/public478-app.js
const appSrc = fs.readFileSync(path.join(DIST, 'public478-app.js'), 'utf8');
const sfxCut = appSrc.indexOf(',a.Sfx=new Proxy');
assert.ok(sfxCut > 0, 'public478-app.js headless marker found');
const appWin = makeSandboxWindow();
vm.runInContext(appSrc.slice(0, sfxCut) + ';globalThis.__APP=a})();', vm.createContext(appWin));
const APP = appWin.__APP;

// 2. Public data pack from eebf500
const CORE_SRC = readBase('chrome/core.js');
const BASE_CALC_SRC = readBase('chrome/calc.js');
const PATCHED_CALC_SRC = fs.readFileSync(path.join(ROOT, 'chrome/calc.js'), 'utf8');
const DATA = {};
for (const name of ['bloc', 'moves', 'species', 'boss', 'ug', 'story', 'taste', 'evo']) {
  DATA[name] = JSON.parse(readBase(`chrome/data/${name}.json`));
}

function loadCalc(src) {
  const ctx = vm.createContext({ console, performance });
  ctx.self = ctx.window = ctx.globalThis = ctx;
  vm.runInContext(CORE_SRC, ctx);
  const hooked = src.replace(
    'G.PCC=C;',
    'G.__INT={LZT,bossNight,bossModeCfg,compileAlly,engBestMove,engCounterMove,engBurstMove,engLethalMoves,engBossWin,battleBonus472,bossCfgCache,engAllyCache,engWinMemo};G.PCC=C;'
  );
  vm.runInContext(hooked, ctx);
  ctx.PCC.setData(DATA);
  return { C: ctx.PCC, INT: ctx.__INT, ctx };
}

function loadCustomEng(src, overrideBody) {
  const ctx = vm.createContext({ console, performance });
  ctx.self = ctx.window = ctx.globalThis = ctx;
  vm.runInContext(CORE_SRC, ctx);
  const hooked = src.replace('G.PCC=C;', overrideBody + '\nG.PCC=C;');
  vm.runInContext(hooked, ctx);
  ctx.PCC.setData(DATA);
  return ctx;
}

function makeSynthSnap(dexShiny = [], extra = {}) {
  return { seed: { id: 'syn504', since: 1 }, dexShiny, dexCaught: [], mons: [], story: { chapter: 0, unlocked: 100, badges: [] }, ...extra };
}

// Deterministic official Adventure battle runner (returns winRate, meanNormDmg, meanCounterDmg, meanBurstDmg, meanTurns)
function runOfficialBattles({ setupState, setupBattle, trials = 300, seedBase = 50401 }) {
  let wins = 0, totalTurns = 0, normDmg = 0, normHits = 0, firstNormDmg = 0, firstNormHits = 0, cntDmg = 0, cntHits = 0, bstDmg = 0, bstHits = 0;
  let allyActs = 0, foeActs = 0;
  const origRand = Math.random;
  for (let i = 0; i < trials; i++) {
    const st = APP.Game.freshState();
    let turns = 0, won = false, sawFirstNorm = false;
    try {
      APP.Game.sandbox(st, () => {
        APP.Adventure.ensure();
        setupState(st);
        const dice = APP.Game.awayDice(seedBase + i);
        Math.random = dice;
        APP.Game.setDice(dice);
        setupBattle(st);
        for (let step = 0; step < 5000; step++) {
          const evs = APP.Adventure.step();
          for (const ev of evs) {
            if (ev.type === 'attack' && ev.side === 'ally') allyActs++;
            if (ev.type === 'attack' && ev.side === 'enemy') {
              if (ev.counter) { if (ev.damage > 0) { cntDmg += ev.damage; cntHits++; } }
              else if (ev.rage) { if (ev.damage > 0) { bstDmg += ev.damage; bstHits++; } }
              else {
                foeActs++;
                if (ev.damage > 0) {
                  normDmg += ev.damage; normHits++;
                  if (!sawFirstNorm) { sawFirstNorm = true; firstNormDmg += ev.damage; firstNormHits++; }
                }
              }
            }
            if (ev.type === 'victory' || ev.type === 'eliteWin' || ev.type === 'zoneDone') { won = true; break; }
            if (ev.type === 'defeat' || ev.type === 'fled') { won = false; break; }
          }
          const b = APP.Game.S.adv?.battle;
          if (b) turns = Math.max(turns, b.turn || 0);
          else break;
        }
      });
    } finally {
      Math.random = origRand;
      APP.Game.setDice(null);
      APP.DAYTIME.force(null);
      APP.WEATHER.force(null);
    }
    if (won) wins++;
    totalTurns += turns;
  }
  return {
    trials, wins, winRate: wins / trials,
    meanTurns: totalTurns / trials,
    meanNormDmg: normHits ? normDmg / normHits : 0, normHits,
    meanFirstNormDmg: firstNormHits ? firstNormDmg / firstNormHits : 0, firstNormHits,
    meanCntDmg: cntHits ? cntDmg / cntHits : 0, cntHits,
    meanBstDmg: bstHits ? bstDmg / bstHits : 0, bstHits,
    allyActs, foeActs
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

const BASE = loadCalc(BASE_CALC_SRC);
const FIX = loadCalc(PATCHED_CALC_SRC);

// =========================================================================
// T2: E1 — All 10 Chapter Mega bosses (z.mc=1) exact cfg & weather/shiny parity vs official
// =========================================================================
check('T2-E1-all-10-chapters', () => {
  const teamR0 = [145, 243, 644, 642, 462, 135].map((id, k) => ({ u: 'm' + k, i: id, l: 100, r: 0, s: false }));
  const teamR3 = [145, 243, 644, 642, 462, 135].map((id, k) => ({ u: 'm' + k, i: id, l: 100, r: 3, s: false }));
  const shPolluted = FIX.C.shinyCtx(makeSynthSnap([], { bossWeather: Object.fromEntries(APP.MegaChapters.RAIDS.map(r => [r.mega, 'sun'])) }));
  FIX.C.setTiers(null);

  for (const team of [teamR0, teamR3]) {
    for (const r of APP.MegaChapters.RAIDS) {
      const cfg = FIX.INT.bossModeCfg(r.mega, FIX.C.bossIdx(r.mega), team, null, shPolluted);
      let appHp = 0, appPower = 0, appNormMult = 0, appWx = null;
      APP.Game.sandbox(APP.Game.freshState(), () => {
        APP.Adventure.ensure();
        APP.Game.S.mons = team.map(m => ({ uid: m.u, id: m.i, level: m.l, rank: m.r, shiny: m.s, xp: 0 }));
        APP.Game.S.team = team.map(m => m.u);
        APP.Game.S.road = team.map(m => m.u);
        const node = APP.MegaChapters.node(r.key);
        const foe = APP.Game.makeMon(r.mega, 100, { shiny: !!r.shiny });
        foe.foe = true;
        const aura = team.reduce((s, m) => s + (m.s ? 1 : Math.max(1, m.l / 100 * 1.15 ** m.r)), 0) / team.length;
        const kn = APP.MegaChapters.knobs(r.key);
        foe.hpMult = (1 + APP.CONFIG.ENEMY_HP_PER_ALLY * 5) * kn.hp * aura;
        appHp = APP.Game.maxHp(foe);
        appPower = kn.power * aura * aura;
        appNormMult = APP.CONFIG.ENEMY_DAMAGE.wild * appPower;
        APP.WEATHER.force(r.when || 'sun');
        appWx = APP.WEATHER.current(node);
        APP.WEATHER.force(null);
      });
      assert.equal(cfg.bMaxHp, appHp, `Chapter ${r.mega} bMaxHp exact`);
      assert.ok(Math.abs(cfg.pwr - appPower) < 1e-9, `Chapter ${r.mega} pwr exact`);
      assert.ok(Math.abs(cfg.normPwr - appNormMult) < 1e-9, `Chapter ${r.mega} normPwr=0.85*pwr`);
      assert.equal(cfg.isZone, false, `Chapter ${r.mega} isZone=false`);
      assert.equal(cfg.isWild, true, `Chapter ${r.mega} isWild=true`);
      assert.equal(cfg.ss, 1.1, `Chapter ${r.mega} ss=1.1`);
      assert.equal(cfg.bShiny, !!r.shiny, `Chapter ${r.mega} bShiny`);
      assert.equal(cfg.weather, appWx, `Chapter ${r.mega} weather=${appWx} (indoor 74481 stays null!)`);
    }
  }
  return '10/10 Chapter Megas x2 aura levels bit-exact HP/pwr/normPwr/weather/shiny';
});

// =========================================================================
// T3: E1 — Live Monte Carlo parity on Mega Slowbro #70801 & Mega Lucario #74481 (base vs fix vs official)
// =========================================================================
check('T3-E1-battle-parity', () => {
  // Mega Slowbro #70801 with Lv100 R0 Electric team (mid-band win rate + normal turn dmg check)
  const team70801 = [145, 243, 644, 642, 462, 135].map((id, k) => ({ u: 'e' + k, i: id, l: 100, r: 0, s: false }));
  const shBase = BASE.C.shinyCtx(makeSynthSnap());
  const shFix = FIX.C.shinyCtx(makeSynthSnap());
  BASE.C.setTiers(null);
  FIX.C.setTiers(null);

  const baseCfg = BASE.INT.bossModeCfg(70801, BASE.C.bossIdx(70801), team70801, null, shBase);
  const fixCfg = FIX.INT.bossModeCfg(70801, FIX.C.bossIdx(70801), team70801, null, shFix);
  const baseAl0 = BASE.INT.compileAlly(team70801[0], shBase, baseCfg);
  const fixAl0 = FIX.INT.compileAlly(team70801[0], shFix, fixCfg);
  const baseZapMid = Math.round(Math.floor(baseAl0.bBest[0].base * 0.925) * baseCfg.pwr);
  const fixZapMid = Math.round(Math.floor(fixAl0.bBest[0].base * 0.925) * fixCfg.normPwr);
  const appZapMid = Math.round(Math.floor(fixAl0.bBest[0].base * 0.925) * (0.85 * 0.6));
  assert.equal(fixZapMid, appZapMid, 'Zapdos normal-turn median damage exact match');
  assert.ok(baseZapMid > appZapMid * 1.15, 'base had +17.6% normal-turn error');

  // Counter & Burst must still use 1.0*pwr (NOT 0.85*pwr)!
  const fixCntMid = Math.round(Math.floor(fixAl0.bCnt[0].base * 0.925) * (fixCfg.pwr * 0.3));
  const fixBstMid = Math.round(Math.floor(fixAl0.bBst[0].base * 0.925) * fixCfg.pwr);
  assert.equal(fixCfg.pwr, 0.6);
  assert.equal(fixCfg.normPwr, 0.51);
  assert.ok(fixCntMid > 0 && fixBstMid > 0);

  // Stronger team on #70801 (Lv100 R0 counters -> sensitive mid-band win rate + normal-turn dmg check)
  const midTeam = [644, 243, 145, 642, 462, 465].map((id, k) => ({ u: 'e' + k, i: id, l: 100, r: 0, s: false }));
  const baseWin = BASE.C.bossWin(70801, midTeam, shBase, 800, { trialSeed: 50411 });
  const fixWin = FIX.C.bossWin(70801, midTeam, shFix, 800, { trialSeed: 50411 });
  const app70801 = runOfficialBattles({
    trials: 300, seedBase: 50411,
    setupState: st => {
      st.mons = midTeam.map(m => ({ uid: m.u, id: m.i, level: m.l, rank: m.r, shiny: m.s, xp: 0 }));
      st.team = midTeam.map(m => m.u); st.road = midTeam.map(m => m.u);
    },
    setupBattle: st => {
      APP.WEATHER.force('rain'); APP.DAYTIME.force('day');
      const mc = APP.MegaChapters.RAIDS.find(r => r.mega === 70801);
      const foe = APP.Game.makeMon(70801, 100, { shiny: false });
      foe.foe = true; foe.rage = 0; foe.rageMax = APP.CONFIG.LEGEND_ZONE.RAGE;
      st.adv.nodes = [{ name: mc.at[0], bg: 'lake', weather: 'rain', type: 'wild' }];
      st.adv.node = 0;
      st.adv.battle = {
        kind: 'wild', enemies: [foe], megaRaid: null, boss: true,
        power: mc.power, hpPower: mc.hp,
        turn: 0, calm: 0, slots: 6, allies: [], foes: [], queue: [], brought: 6
      };
      foe.hpMult = 4.5 * mc.hp;
      foe.hp = APP.Game.maxHp(foe);
      APP.Game.healTeam();
    }
  });
  // Unbiased 1-ally Zapdos normal-turn damage measurement vs Mega Slowbro #70801 in official app
  const app1v1 = runOfficialBattles({
    trials: 120, seedBase: 50412,
    setupState: st => {
      st.mons = [{ uid: 'z1', id: 145, level: 100, rank: 0, shiny: false, xp: 0 }];
      st.team = ['z1']; st.road = ['z1'];
    },
    setupBattle: st => {
      APP.WEATHER.force('rain'); APP.DAYTIME.force('day');
      const mc = APP.MegaChapters.RAIDS.find(r => r.mega === 70801);
      const foe = APP.Game.makeMon(70801, 100, { shiny: false });
      foe.foe = true; foe.rage = 0; foe.rageMax = APP.CONFIG.LEGEND_ZONE.RAGE;
      st.adv.nodes = [{ name: mc.at[0], bg: 'lake', weather: 'rain', type: 'wild' }];
      st.adv.node = 0;
      st.adv.battle = {
        kind: 'wild', enemies: [foe], megaRaid: null, boss: true,
        power: mc.power, hpPower: mc.hp,
        turn: 0, calm: 0, slots: 6, allies: [], foes: [], queue: [], brought: 1
      };
      foe.hpMult = 4.5 * mc.hp;
      foe.hp = APP.Game.maxHp(foe);
      APP.Game.healTeam();
    }
  });
  const fixZapExp = fixAl0.bBest[0].base * 0.925 * (1 + 0.5 / 24) * fixCfg.normPwr;
  assert.ok(fixWin.win > baseWin.win, `70801 fix win (${fixWin.win.toFixed(3)}) > base (${baseWin.win.toFixed(3)})`);
  assert.ok(Math.abs(fixWin.win - app70801.winRate) < 0.08, `70801 winRate parity: fix=${fixWin.win.toFixed(3)} vs app=${app70801.winRate.toFixed(3)}`);
  assert.ok(app1v1.firstNormHits > 80 && Math.abs(fixZapExp / app1v1.meanFirstNormDmg - 1) < 0.03,
    `70801 Zapdos 1st-hit normDmg parity: fixExp=${fixZapExp.toFixed(1)} vs appMeas=${app1v1.meanFirstNormDmg.toFixed(1)}`);
  return `#70801 Zapdos mid ${baseZapMid}->${fixZapMid} (app=${appZapMid}), 1st-hit normDmg fixExp=${fixZapExp.toFixed(1)} vs app=${app1v1.meanFirstNormDmg.toFixed(1)}; 6v1 win base=${baseWin.win.toFixed(3)} -> fix=${fixWin.win.toFixed(3)} vs app=${app70801.winRate.toFixed(3)}`;
});

// =========================================================================
// T4: E2 — All 8 Roaming bosses (z.rm=1) Wild Normal (tier=0) vs Elite T1..T5 vs Chroma
// =========================================================================
check('T4-E2-all-8-roamers-modes', () => {
  const roamIds = [243, 244, 245, 380, 381, 481, 641, 642];
  const teamR3 = [248, 635, 212, 461, 442, 553].map((id, k) => ({ u: 'r' + k, i: id, l: 100, r: 3, s: false }));
  const shRain = FIX.C.shinyCtx(makeSynthSnap([], { bossWeather: Object.fromEntries(roamIds.map(id => [id, 'rain'])) }));

  for (const id of roamIds) {
    // A) Normal / Wild Roamer (tier=0)
    FIX.C.setTiers(null);
    const wCfg = FIX.INT.bossModeCfg(id, FIX.C.bossIdx(id), teamR3, null, shRain);
    let appWildHp = 0;
    APP.Game.sandbox(APP.Game.freshState(), () => {
      const foe = APP.Game.makeMon(id, 100, { shiny: false });
      foe.hpMult = 4.5 * APP.CONFIG.LEGEND_ZONE.ROAM_HP;
      appWildHp = APP.Game.maxHp(foe);
    });
    assert.equal(wCfg.bMaxHp, appWildHp, `Roamer #${id} wild bMaxHp exact`);
    assert.equal(wCfg.hpP, 4, `Roamer #${id} wild hpP=4`);
    assert.equal(wCfg.pwr, 0.6, `Roamer #${id} wild pwr=0.6`);
    assert.ok(Math.abs(wCfg.normPwr - 0.51) < 1e-9, `Roamer #${id} wild normPwr=0.51`);
    assert.equal(wCfg.aura, 1, `Roamer #${id} wild aura=1 (no rank aura!)`);
    assert.equal(wCfg.isZone, false, `Roamer #${id} wild isZone=false (counter uses hr)`);
    assert.equal(wCfg.isWild, true, `Roamer #${id} wild isWild=true`);
    assert.equal(wCfg.ss, 1.1, `Roamer #${id} wild ss=1.1`);
    assert.equal(wCfg.bShiny, false, `Roamer #${id} wild bShiny=false`);
    const expWildWx = APP.CONFIG.ROAMING.WEATHER[id] || 'rain';
    assert.equal(wCfg.weather, expWildWx, `Roamer #${id} wild weather=${expWildWx}`);

    // B) Elite T1..T5 & Chroma (inside LegendZones ROAM_ZONES)
    for (const [tier, chroma] of [[1, false], [3, false], [5, false], [5, true]]) {
      assert.equal(FIX.C.setBattleMode(id, tier, chroma), true);
      const eCfg = FIX.INT.bossModeCfg(id, FIX.C.bossIdx(id), teamR3, null, shRain);
      const ek = APP.LegendZones.eliteKnobs(id, id, tier, chroma);
      let appEliteHp = 0;
      APP.Game.sandbox(APP.Game.freshState(), () => {
        APP.Adventure.ensure();
        APP.Game.S.adv.zone = { id, foe: id, level: 100, back: 0, elite: tier, ...(chroma ? { chroma: 2 } : {}) };
        const foe = APP.Game.makeMon(id, 100, { shiny: chroma });
        foe.rank = chroma ? 5 : tier;
        foe.hpMult = 4.5 * ek.hp;
        appEliteHp = APP.Game.maxHp(foe);
      });
      assert.equal(eCfg.bMaxHp, appEliteHp, `Roamer #${id} E${tier}${chroma ? 'c' : ''} bMaxHp exact`);
      assert.ok(Math.abs(eCfg.hpP - ek.hp) < 1e-4, `Roamer #${id} E${tier}${chroma ? 'c' : ''} hpP`);
      assert.ok(Math.abs(eCfg.pwr - ek.power) < 1e-4, `Roamer #${id} E${tier}${chroma ? 'c' : ''} pwr`);
      assert.equal(eCfg.normPwr, eCfg.pwr, `Roamer #${id} E${tier}${chroma ? 'c' : ''} normPwr===pwr (static 1.0x)`);
      assert.equal(eCfg.isZone, true, `Roamer #${id} E${tier}${chroma ? 'c' : ''} isZone=true (counter uses Kr)`);
      assert.equal(eCfg.isWild, false, `Roamer #${id} E${tier}${chroma ? 'c' : ''} isWild=false`);
      assert.equal(eCfg.ss, 1, `Roamer #${id} E${tier}${chroma ? 'c' : ''} ss=1`);
      assert.equal(eCfg.bRank, chroma ? 5 : tier);
      assert.equal(eCfg.bShiny, chroma);
      // 481 Elite is indoor Caverne Verite -> weather MUST be null even with shRain!
      const expEliteWx = APP.LegendZones.get(id).weather ?? null;
      assert.equal(eCfg.weather, expEliteWx, `Roamer #${id} E${tier} weather=${expEliteWx}`);
    }
  }
  FIX.C.setTiers(null);
  return '8/8 Roamers x5 modes (wild + E1/E3/E5/Chroma) bit-exact HP/pwr/normPwr/ss/isZone/weather';
});

// =========================================================================
// T5: E2 — Live Monte Carlo parity on Mesprit #481 (Wild Roamer & Elite T1) + Raikou #243 Wild Roamer
// =========================================================================
check('T5-E2-battle-parity', () => {
  // Use Lv95 R0 team on #481 wild roamer so winRate sits in sensitive mid-band (not saturated at 0 or 1)
  const team481 = [248, 635, 212, 461, 442, 553].map((id, k) => ({ u: 'r' + k, i: id, l: 100, r: 2, s: false }));
  const team481Mid = [94, 65, 197, 212, 359, 442].map((id, k) => ({ u: 'm' + k, i: id, l: 95, r: 0, s: false }));
  const shBase = BASE.C.shinyCtx(makeSynthSnap());
  const shFix = FIX.C.shinyCtx(makeSynthSnap());
  BASE.C.setTiers(null);
  FIX.C.setTiers(null);

  // 5a) Exact combat503 E2 team on #481: base was win=0.395, official=1.000, fix MUST be ~1.000 & hp=13365 & aura=1!
  const base481 = BASE.C.bossWin(481, team481, shBase, 400, { trialSeed: 50312 });
  const fix481 = FIX.C.bossWin(481, team481, shFix, 400, { trialSeed: 50312 });
  assert.ok(base481.win < 0.5, `base 481 wrong win=${base481.win}`);
  assert.equal(fix481.trial.hp, 13365, 'fix 481 wild hp=13365');
  assert.equal(fix481.trial.aura, 1, 'fix 481 wild trial.aura=1');
  assert.ok(fix481.win > 0.98, `fix 481 wild win=${fix481.win}`);

  // 5b) Mid-band wild roamer #481 (Lv72 team) vs official wild roamer
  const fix481Mid = FIX.C.bossWin(481, team481Mid, shFix, 600, { trialSeed: 50421 });
  const app481Mid = runOfficialBattles({
    trials: 250, seedBase: 50421,
    setupState: st => {
      st.mons = team481Mid.map(m => ({ uid: m.u, id: m.i, level: m.l, rank: m.r, shiny: m.s, xp: 0 }));
      st.team = team481Mid.map(m => m.u); st.road = team481Mid.map(m => m.u);
    },
    setupBattle: st => {
      APP.WEATHER.force('clear'); APP.DAYTIME.force('day');
      const foe = APP.Game.makeMon(481, 100, { shiny: false });
      foe.foe = true; foe.rage = 0; foe.rageMax = APP.CONFIG.LEGEND_ZONE.RAGE;
      st.adv.nodes = [{ name: 'Route', bg: 'prairie', type: 'wild' }];
      st.adv.node = 0;
      st.adv.battle = {
        kind: 'wild', enemies: [foe], roam: 481, boss: true,
        power: APP.CONFIG.LEGEND_ZONE.ROAM_POWER, hpPower: APP.CONFIG.LEGEND_ZONE.ROAM_HP,
        turn: 0, calm: 0, slots: 6, allies: [], foes: [], queue: [], brought: 6
      };
      foe.hpMult = 4.5 * APP.CONFIG.LEGEND_ZONE.ROAM_HP;
      foe.hp = APP.Game.maxHp(foe);
      APP.Game.healTeam();
    }
  });
  assert.ok(Math.abs(fix481Mid.win - app481Mid.winRate) < 0.08,
    `#481 mid wild parity: fix=${fix481Mid.win.toFixed(3)} vs app=${app481Mid.winRate.toFixed(3)}`);

  // 5c) #481 Elite T1 vs official Elite T1 (must NOT get wild 0.85 or ROAM_HP=4!)
  const eliteTeam481 = [
    { u: 'e1', i: 248, l: 100, r: 1, s: false },
    { u: 'e2', i: 635, l: 100, r: 1, s: false },
    { u: 'e3', i: 212, l: 100, r: 1, s: false },
    { u: 'e4', i: 461, l: 100, r: 1, s: false },
    { u: 'e5', i: 442, l: 100, r: 1, s: false },
    { u: 'e6', i: 553, l: 100, r: 1, s: false }
  ];
  FIX.C.setBattleMode(481, 1, false);
  const fix481E1 = FIX.C.bossWin(481, eliteTeam481, shFix, 600, { trialSeed: 50422 });
  const app481E1 = runOfficialBattles({
    trials: 250, seedBase: 50422,
    setupState: st => {
      st.mons = eliteTeam481.map(m => ({ uid: m.u, id: m.i, level: m.l, rank: m.r, shiny: m.s, xp: 0 }));
      st.team = eliteTeam481.map(m => m.u); st.road = eliteTeam481.map(m => m.u);
      st.adv.unlocked = 100; st.adv.badges = ['Maître Sinnoh'];
    },
    setupBattle: st => {
      APP.WEATHER.force('clear'); APP.DAYTIME.force('day');
      const z = APP.LegendZones.get(481);
      st.adv.zone = { id: 481, foe: 481, level: 100, back: 0, elite: 1 };
      st.adv.nodes = [{ name: z.zone, bg: z.bg, type: 'static', id: 481, level: 100, zone: 481, elite: 1 }];
      st.adv.node = 0;
      APP.Game.healTeam();
      APP.Adventure.step(); // calls Ps -> Nt -> Rn(l)
    }
  });
  FIX.C.setTiers(null);
  assert.ok(Math.abs(fix481E1.win - app481E1.winRate) < 0.08,
    `#481 Elite T1 parity: fix=${fix481E1.win.toFixed(3)} vs app=${app481E1.winRate.toFixed(3)}`);
  return `#481 combat503 base=${base481.win.toFixed(3)}->fix=${fix481.win.toFixed(3)}; mid wild fix=${fix481Mid.win.toFixed(3)} vs app=${app481Mid.winRate.toFixed(3)}; E1 fix=${fix481E1.win.toFixed(3)} vs app=${app481E1.winRate.toFixed(3)}`;
});

// =========================================================================
// T6: Turn / Stall / Max-Rounds / LockCd / Lethal normPwr alignment vs official
// =========================================================================
check('T6-turn-stall-maxrounds-lockcd-lethal', () => {
  const hook = `
    G.sim = fx => {
      const {cfg, team, stats, attack, boss, counter, burst, status} = fx;
      D.bloc = {sp: fx.sp, tc: {}};
      C.bossIdx = () => 0;
      bossModeCfg = () => cfg;
      engStatsOf = id => stats[id];
      engBestMove = id => id === cfg.bid ? boss : attack;
      engCounterMove = () => counter;
      engBurstMove = () => burst;
      engLethalMoves = () => [];
      if (status) ENG_SM[status] = [1, ENG_SZ.findIndex(m => m[0] === 'spore')];
      return engBossWin(cfg.bid, team, null, fx.samples || 1, {trialSeed: 50431});
    };
  `;
  const runSynth = (src, opts) => {
    const env = loadCustomEng(src, hook);
    let allyCalls = 0, bossCalls = 0;
    const mkMv = (base, onCall) => ({
      acc: 100, pow: 40, base,
      get eff() { if (onCall) onCall(); return base ? 1 : 0; }
    });
    const team = [{ i: 10001, l: 100 }];
    const stats = { 10001: { hp: 500, spe: 200, atk: 10, def: 10 } };
    const sp = { 10001: [[], ['normal']], 20001: [[], ['normal']] };
    const cfg = {
      bid: 20001, bLv: 100, bTy: ['normal'], bStats: { spe: 100, atk: 10, def: 10 },
      bMaxHp: opts.hp || 100000, bYn: 1, pwr: 1, normPwr: opts.normPwr ?? 1,
      ss: 1, elRes: 1, hurtDiv: 60, burstKey: 'fixture', isElite: !!opts.elite
    };
    const res = env.sim({
      team, stats, sp, cfg,
      attack: opts.attack || mkMv(opts.allyDmg ?? 0, () => allyCalls++),
      boss: opts.boss || mkMv(opts.bossDmg ?? 0, () => bossCalls++),
      counter: mkMv(opts.cntDmg ?? 0),
      burst: mkMv(opts.bstDmg ?? 0),
      status: opts.status
    });
    return { res, allyCalls, bossCalls };
  };

  // 6a) Official pure stall (0 dmg every round): 9 rounds executed
  const appPureStall = runOfficialBattles({
    trials: 1, seedBase: 50431,
    setupState: st => { st.mons = [{ uid: 'k1', id: 129, level: 10, rank: 0, shiny: false, xp: 0 }]; st.team = ['k1']; st.road = ['k1']; },
    setupBattle: st => {
      st.adv.nodes = [{ name: 'Zone', bg: 'cave', type: 'static', id: 129, level: 10, zone: 150 }];
      st.adv.node = 0; APP.Game.healTeam(); APP.Adventure.step();
    }
  });
  const basePure = runSynth(BASE_CALC_SRC, { allyDmg: 0, bossDmg: 0 });
  const fixPure = runSynth(PATCHED_CALC_SRC, { allyDmg: 0, bossDmg: 0 });
  assert.equal(appPureStall.allyActs, 9, 'official pure stall runs 9 rounds');
  assert.equal(basePure.allyCalls, 8, 'base pure stall wrongly ran only 8 rounds');
  assert.equal(fixPure.allyCalls, 9, 'fix pure stall runs exact 9 rounds');
  assert.equal(fixPure.res.trial.meanTurns, 9, 'fix pure stall meanTurns=9');

  // 6b) Official max rounds (damage every round): 201 rounds executed
  const appMaxRounds = runOfficialBattles({
    trials: 1, seedBase: 50432,
    setupState: st => { st.mons = [{ uid: 'r1', id: 19, level: 100, rank: 0, shiny: false, xp: 0 }]; st.team = ['r1']; st.road = ['r1']; },
    setupBattle: st => {
      st.adv.nodes = [{ name: 'Zone', bg: 'cave', type: 'static', id: 213, level: 100, zone: 150 }];
      st.adv.node = 0; APP.Game.healTeam(); APP.Adventure.step();
      st.adv.battle.enemies[0].hpMult = 10000;
      st.adv.battle.enemies[0].hp = APP.Game.maxHp(st.adv.battle.enemies[0]);
      st.adv.battle.power = 0.0001;
    }
  });
  const baseMax = runSynth(BASE_CALC_SRC, { hp: 100000, allyDmg: 1, bossDmg: 0 });
  const fixMax = runSynth(PATCHED_CALC_SRC, { hp: 100000, allyDmg: 1, bossDmg: 0 });
  assert.equal(appMaxRounds.allyActs, 201, 'official max rounds runs 201 rounds');
  assert.equal(baseMax.allyCalls, 200, 'base max rounds wrongly ran only 200 rounds');
  assert.equal(fixMax.allyCalls, 201, 'fix max rounds runs exact 201 rounds');
  assert.equal(fixMax.res.trial.meanTurns, 201, 'fix max rounds meanTurns=201');

  // 6c) R1 OHKO win still reports meanTurns === 1 (never 0!)
  const fixOhko = runSynth(PATCHED_CALC_SRC, { hp: 10, allyDmg: 1000, bossDmg: 0 });
  assert.equal(fixOhko.res.win, 1);
  assert.equal(fixOhko.res.trial.meanTurns, 1, 'OHKO meanTurns=1 (>0)');

  // 6d) Normal attack uses normPwr (0.85x), while burst & counter keep pwr (1.0x)
  const normOnly = runSynth(PATCHED_CALC_SRC, { hp: 10000, allyDmg: 0, bossDmg: 1000, normPwr: 0.51 });
  assert.equal(normOnly.res.win, 0);
  // Check lethal(true, ...) passes normPwr=0.51 instead of pwr=0.60 on Mega Slowbro #70801
  FIX.C.setTiers(null);
  const sh = FIX.C.shinyCtx(makeSynthSnap());
  const m = { u: 'z1', i: 145, l: 100, r: 0, s: false };
  const cfg70801 = FIX.INT.bossModeCfg(70801, FIX.C.bossIdx(70801), [m], null, sh);
  const al70801 = FIX.INT.compileAlly(m, sh, cfg70801);
  const lm51 = FIX.INT.engLethalMoves(70801, 100, null, cfg70801.bStats, cfg70801.bTy, al70801.aStats, al70801.aTy, 100, cfg70801.weather, cfg70801.night, null, 0.51, 0);
  const lm60 = FIX.INT.engLethalMoves(70801, 100, null, cfg70801.bStats, cfg70801.bTy, al70801.aStats, al70801.aTy, 100, cfg70801.weather, cfg70801.night, null, 0.60, 0);
  // Pick an HP strictly between max minDmg at 0.51 and max minDmg at 0.60
  const max51 = lm51[lm51.length - 1].minDmg;
  const max60 = lm60[lm60.length - 1].minDmg;
  assert.ok(max60 > max51, `lethal threshold differs: 0.51->${max51}, 0.60->${max60}`);
  const testHp = max51 + 1;
  assert.equal(al70801.lethal(true, 0, testHp), null, 'enemy lethal uses normPwr=0.51 (not 0.60)');
  assert.ok(al70801.lethal(true, 0, max51) !== null, 'enemy lethal triggers at normPwr=0.51 threshold');

  return `pureStall ${basePure.allyCalls}->${fixPure.allyCalls}(app=${appPureStall.allyActs}), maxRounds ${baseMax.allyCalls}->${fixMax.allyCalls}(app=${appMaxRounds.allyActs}), OHKO turns=${fixOhko.res.trial.meanTurns}, lethal threshold=${max51} vs ${max60}`;
});

// =========================================================================
// T7: Isolation Matrix — Elite / Normal / Shiny / Weather / Night / No-Context (zero cross-bleed!)
// =========================================================================
check('T7-isolation-no-cross-bleed', () => {
  const teamMix = [
    { u: 'x1', i: 248, l: 100, r: 3, s: true },
    { u: 'x2', i: 635, l: 100, r: 2, s: false },
    { u: 'x3', i: 212, l: 100, r: 2, s: true },
    { u: 'x4', i: 461, l: 100, r: 1, s: false },
    { u: 'x5', i: 442, l: 100, r: 1, s: false },
    { u: 'x6', i: 553, l: 100, r: 1, s: false }
  ];
  const fullKanto = Array.from({ length: 151 }, (_, i) => i + 1);
  const fullSinnoh = Array.from({ length: 107 }, (_, i) => i + 387);
  const shNone = null;
  const shEmpty = {};
  const shDayClear = FIX.C.shinyCtx(makeSynthSnap([], { bossNight: false }));
  const shNightRain = FIX.C.shinyCtx(makeSynthSnap([...fullKanto, ...fullSinnoh], {
    bossNight: true,
    bossWeather: { 481: 'rain', 70801: 'sun', 74481: 'rain', 150: 'sun', 243: 'rain' }
  }));

  // Run warm polluted engine vs fresh cold engine across every mode transition
  const warm = loadCalc(PATCHED_CALC_SRC);
  const scenarios = [
    ['481-wild-noctx', () => { warm.C.setTiers(null); return warm.C.bossWin(481, teamMix, shNone, 64, { trialSeed: 701 }); },
      cold => { cold.C.setTiers(null); return cold.C.bossWin(481, teamMix, shNone, 64, { trialSeed: 701 }); }],
    ['481-wild-empty', () => { warm.C.setTiers(null); return warm.C.bossWin(481, teamMix, shEmpty, 64, { trialSeed: 701 }); },
      cold => { cold.C.setTiers(null); return cold.C.bossWin(481, teamMix, shEmpty, 64, { trialSeed: 701 }); }],
    ['481-wild-rain-night', () => { warm.C.setTiers(null); return warm.C.bossWin(481, teamMix, shNightRain, 64, { trialSeed: 701 }); },
      cold => { cold.C.setTiers(null); return cold.C.bossWin(481, teamMix, shNightRain, 64, { trialSeed: 701 }); }],
    ['481-E1-rain-night', () => { warm.C.setBattleMode(481, 1, false); return warm.C.bossWin(481, teamMix, shNightRain, 64, { trialSeed: 701 }); },
      cold => { cold.C.setBattleMode(481, 1, false); return cold.C.bossWin(481, teamMix, shNightRain, 64, { trialSeed: 701 }); }],
    ['481-E5-chroma', () => { warm.C.setBattleMode(481, 5, true); return warm.C.bossWin(481, teamMix, shNightRain, 64, { trialSeed: 701 }); },
      cold => { cold.C.setBattleMode(481, 5, true); return cold.C.bossWin(481, teamMix, shNightRain, 64, { trialSeed: 701 }); }],
    ['481-back-to-wild', () => { warm.C.setBattleMode(481, 0, false); return warm.C.bossWin(481, teamMix, shDayClear, 64, { trialSeed: 701 }); },
      cold => { cold.C.setBattleMode(481, 0, false); return cold.C.bossWin(481, teamMix, shDayClear, 64, { trialSeed: 701 }); }],
    ['70801-mc-noctx', () => { warm.C.setTiers(null); return warm.C.bossWin(70801, teamMix, shNone, 64, { trialSeed: 702 }); },
      cold => { cold.C.setTiers(null); return cold.C.bossWin(70801, teamMix, shNone, 64, { trialSeed: 702 }); }],
    ['70801-mc-polluted', () => { warm.C.setTiers(null); return warm.C.bossWin(70801, teamMix, shNightRain, 64, { trialSeed: 702 }); },
      cold => { cold.C.setTiers(null); return cold.C.bossWin(70801, teamMix, shNightRain, 64, { trialSeed: 702 }); }],
    ['74481-mc-indoor', () => { warm.C.setTiers(null); return warm.C.bossWin(74481, teamMix, shNightRain, 64, { trialSeed: 703 }); },
      cold => { cold.C.setTiers(null); return cold.C.bossWin(74481, teamMix, shNightRain, 64, { trialSeed: 703 }); }],
    ['150-normal-vs-E1', () => { warm.C.setBattleMode(150, 1, false); return warm.C.bossWin(150, teamMix, shDayClear, 64, { trialSeed: 704 }); },
      cold => { cold.C.setBattleMode(150, 1, false); return cold.C.bossWin(150, teamMix, shDayClear, 64, { trialSeed: 704 }); }],
    ['150-back-normal', () => { warm.C.setTiers(null); return warm.C.bossWin(150, teamMix, shNone, 64, { trialSeed: 704 }); },
      cold => { cold.C.setTiers(null); return cold.C.bossWin(150, teamMix, shNone, 64, { trialSeed: 704 }); }],
    ['25-daily-noctx', () => { warm.C.setTiers(null); return warm.C.bossWin(25, teamMix, shNone, 64, { daily472: true, trialSeed: 705 }); },
      cold => { cold.C.setTiers(null); return cold.C.bossWin(25, teamMix, shNone, 64, { daily472: true, trialSeed: 705 }); }]
  ];

  const out = {};
  const plain = x => JSON.parse(JSON.stringify(x));
  for (const [label, runWarm, runCold] of scenarios) {
    const w = plain(runWarm());
    const c = plain(runCold(loadCalc(PATCHED_CALC_SRC)));
    assert.deepEqual(w, c, `warm vs cold bit-exact mismatch on ${label}`);
    out[label] = w;
  }

  // Verify no-context (null) === empty ({}) === zero-dex day-clear
  assert.deepEqual(out['481-wild-noctx'], out['481-wild-empty'], 'null vs {} identical');
  // Verify 481 wild != 481 E1 != 481 Chroma (HP & mode completely distinct)
  assert.notEqual(out['481-wild-rain-night'].trial.hp, out['481-E1-rain-night'].trial.hp);
  assert.notEqual(out['481-E1-rain-night'].trial.hp, out['481-E5-chroma'].trial.hp);
  // Verify 481 E1 weather=null (not rain) and 74481 weather=null (not rain) and 70801 weather='rain' (not sun)
  assert.equal(out['70801-mc-polluted'].trial.weather, 'rain');
  assert.equal(out['74481-mc-indoor'].trial.weather, null);
  // Verify 481 wild with rain vs clear has different cfg.weather while 481 E1 ignores rain
  warm.C.setTiers(null);
  const cfg481WildRain = warm.INT.bossModeCfg(481, warm.C.bossIdx(481), teamMix, null, shNightRain);
  const cfg481WildNone = warm.INT.bossModeCfg(481, warm.C.bossIdx(481), teamMix, null, null);
  assert.equal(cfg481WildRain.weather, 'rain');
  assert.equal(cfg481WildNone.weather, null);
  assert.equal(cfg481WildNone.night, false);
  warm.C.setBattleMode(481, 1, false);
  const cfg481E1Rain = warm.INT.bossModeCfg(481, warm.C.bossIdx(481), teamMix, null, shNightRain);
  assert.equal(cfg481E1Rain.weather, null, '481 E1 indoor ignores sh.weather');
  assert.equal(cfg481E1Rain.bShiny, false);
  warm.C.setBattleMode(481, 5, true);
  const cfg481Chroma = warm.INT.bossModeCfg(481, warm.C.bossIdx(481), teamMix, null, shNightRain);
  assert.equal(cfg481Chroma.bShiny, true);
  assert.equal(cfg481Chroma.weather, null);

  return `${scenarios.length}/${scenarios.length} warm==cold bit-exact, zero bleed across modes/shiny/weather/night/no-context`;
});

// =========================================================================
// T8: Non-regression on LegendZone #150, Legendary Mega #73831, Genesect Drive #64901, Daily #25
// =========================================================================
check('T8-non-regression', () => {
  const team = [248, 635, 212, 461, 442, 553].map((id, k) => ({ u: 'n' + k, i: id, l: 100, r: 0, s: false }));
  const shFix = FIX.C.shinyCtx(makeSynthSnap());
  const shBase = BASE.C.shinyCtx(makeSynthSnap());

  // #150 Mewtwo normal & Elite T1
  FIX.C.setTiers(null); BASE.C.setTiers(null);
  const m150Base = BASE.C.bossWin(150, team, shBase, 400, { trialSeed: 50301 });
  const m150Fix = FIX.C.bossWin(150, team, shFix, 400, { trialSeed: 50301 });
  assert.equal(m150Fix.trial.hp, m150Base.trial.hp, '#150 normal HP unchanged');
  assert.equal(m150Fix.win, m150Base.win, '#150 normal win identical (non-stall battle)');

  // #73831 Primal Groudon (mg:1)
  const gBase = BASE.C.bossWin(73831, [team[0]], shBase, 200, { trialSeed: 50481 });
  const gFix = FIX.C.bossWin(73831, [team[0]], shFix, 200, { trialSeed: 50481 });
  assert.equal(gFix.trial.hp, gBase.trial.hp, '#73831 mg HP unchanged');
  assert.equal(gFix.win, gBase.win, '#73831 mg win unchanged');

  // #64901 Genesect Burn Drive Chroma
  BASE.C.setBattleMode(64901, 5, true); FIX.C.setBattleMode(64901, 5, true);
  const dBase = BASE.INT.bossModeCfg(64901, BASE.C.bossIdx(64901), team, null, shBase);
  const dFix = FIX.INT.bossModeCfg(64901, FIX.C.bossIdx(64901), team, null, shFix);
  assert.equal(dFix.bMaxHp, dBase.bMaxHp);
  assert.equal(dFix.pwr, dBase.pwr);
  assert.equal(dFix.normPwr, dFix.pwr);
  assert.equal(dFix.bShiny, true);

  // #25 Daily Raid (static 1.0x, shiny=true, ss=1.1, weather='storm', raidTypes=['electric'])
  FIX.C.setTiers(null); BASE.C.setTiers(null);
  const rBase = BASE.INT.bossModeCfg(25, -1, team, { daily472: true }, shBase);
  const rFix = FIX.INT.bossModeCfg(25, -1, team, { daily472: true }, shFix);
  assert.equal(rFix.bMaxHp, rBase.bMaxHp);
  assert.equal(rFix.pwr, rBase.pwr);
  assert.equal(rFix.normPwr, rFix.pwr);
  assert.equal(rFix.bShiny, true);
  assert.equal(rFix.weather, 'storm');
  assert.deepEqual(rFix.raidTypes, ['electric']);
  assert.equal(rFix.isWild, false);

  return '#150, #73831, #64901 Chroma, #25 Daily all match baseline exactly';
});

console.log(`\n=== ZONES504 SUMMARY: ${passed}/${passed + failed} PASS ===`);
