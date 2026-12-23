#!/usr/bin/env node
/**
 * Poke'Catch Planner v4.0.0 — Comprehensive M0 + M1 + M2 Verification Suite
 * Verifies 100% of Batch A architectural, mechanical (v0.6.30 / v0.6.31), optimality,
 * caching, worker protocol, and performance requirements.
 */
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const ROOT = path.resolve(__dirname, '..');
const SRC_DIR = path.join(ROOT, 'src');
const DIST_CHROME = path.join(ROOT, 'dist', 'chrome');
const DIST_FIREFOX = path.join(ROOT, 'dist', 'firefox');

const BUILD = require('../scripts/build.cjs');
const ACTIONS = require('../src/bridge/actions.js');
const RNG = require('../src/core/rng.js');
const SLIM = require('../src/core/save-slim.js');
const CACHE = require('../src/core/result-cache.js');
const STATS = require('../src/core/stats-candy.js');
const ENGINE_MOD = require('../src/engine/engine-core.js');
const SOLVERS = require('../src/core/solvers/index.js');
const SIM_WORKER = require('../src/workers/sim-worker.js');

// ============================================================================
// M0: Clean Modular Directory Structure, Build Pipeline & Typed Action Bridge
// ============================================================================

test('M0.1: src/ contains zero legacy duplicated engines, monoliths, or test/benchmark pollution', () => {
  const srcFiles = BUILD.walkFiles(SRC_DIR);
  assert.ok(srcFiles.length >= 40, `Expected modular src/ tree, found ${srcFiles.length} files`);
  assert.doesNotThrow(() => BUILD.auditSourceTree(srcFiles));

  const forbiddenNames = [
    'candy-engine.js', 'giant-engine.js', 'tower-engine.js', 'sim-engine.js',
    'game.js', 'hitech319.js', 'app.js', 'away306.js', 'away309.js', 'away310.js',
    'evtworker.js', 'blocworker.js', 'candy-worker.js', 'giant-worker.js', 'farm-worker.js', 'worker.js'
  ];
  const presentNames = new Set(srcFiles.map(f => f.name));
  for (const bad of forbiddenNames) {
    assert.equal(presentNames.has(bad), false, `Legacy parallel file must not exist in src/: ${bad}`);
  }

  // Legacy duplicate chrome/ tree must be gone; tests/archive & benchmarks/archive must exist
  assert.equal(fs.existsSync(path.join(ROOT, 'chrome')), false, 'Duplicate chrome/ source tree must be removed');
  assert.ok(fs.readdirSync(path.join(ROOT, 'tests', 'archive')).length > 300, 'Archived tests must reside in tests/archive/');
  assert.ok(fs.readdirSync(path.join(ROOT, 'benchmarks', 'archive')).length >= 40, 'Archived benchmarks must reside in benchmarks/archive/');
});

test('M0.2: Dual-target build produces valid Chrome MV3 v4.0.0 & Firefox MV2 v4.0.0 packages', () => {
  const chromeManifest = JSON.parse(fs.readFileSync(path.join(DIST_CHROME, 'manifest.json'), 'utf8'));
  const firefoxManifest = JSON.parse(fs.readFileSync(path.join(DIST_FIREFOX, 'manifest.json'), 'utf8'));
  const versionJson = JSON.parse(fs.readFileSync(path.join(ROOT, 'version.json'), 'utf8'));

  assert.equal(chromeManifest.manifest_version, 3);
  assert.equal(chromeManifest.version, '4.0.0');
  assert.ok(chromeManifest.permissions.includes('offscreen'), 'Chrome MV3 must declare offscreen permission for Worker');
  assert.equal(chromeManifest.background.service_worker, 'background/bg-service.js');

  assert.equal(firefoxManifest.manifest_version, 2);
  assert.equal(firefoxManifest.version, '4.0.0');
  assert.equal(firefoxManifest.browser_specific_settings.gecko.strict_min_version, '142.0');
  assert.equal(fs.existsSync(path.join(DIST_FIREFOX, 'workers', 'offscreen.html')), false, 'Firefox MV2 build should omit Chrome-only offscreen.html');

  // Verify single engine in both unpacked dist trees
  assert.equal(fs.existsSync(path.join(DIST_CHROME, 'engine', 'engine-core.js')), true);
  assert.equal(fs.existsSync(path.join(DIST_FIREFOX, 'engine', 'engine-core.js')), true);

  const zipPath = path.join(ROOT, 'pcplanner-chrome.zip');
  const xpiPath = path.join(ROOT, 'pcplanner-firefox-android-nightly.xpi');
  assert.equal(fs.existsSync(zipPath), true);
  assert.equal(fs.existsSync(xpiPath), true);

  const zipSha = crypto.createHash('sha256').update(fs.readFileSync(zipPath)).digest('hex');
  const xpiSha = crypto.createHash('sha256').update(fs.readFileSync(xpiPath)).digest('hex');
  assert.equal(versionJson.version, '4.0.0');
  assert.equal(versionJson.sha256, zipSha);
  assert.equal(versionJson.firefoxSha256, xpiSha);
});

test('M0.3: src/bridge/actions.js enforces strong-typed request/response/progress protocol', () => {
  assert.throws(() => ACTIONS.createRequest('deepVerify313', {}), /Unknown action/);
  const req = ACTIONS.createRequest(ACTIONS.ACTIONS.COMPUTE_CANDY_LIGHT, { type: 'water' });
  assert.deepEqual(ACTIONS.validateRequest(req), { valid: true, reason: '' });
  assert.equal(ACTIONS.validateRequest({ protocol: 'wrong' }).valid, false);

  const res = ACTIONS.createResponse(req, { avgFloor: 65 }, { cached: true, cacheKey: 'k1', elapsedMs: 1.2 });
  assert.equal(res.ok, true);
  assert.equal(res.id, req.id);
  assert.equal(res.cached, true);

  const prog = ACTIONS.createProgressEvent(req, { completed: 8, total: 32, label: '8/32' });
  assert.equal(prog.kind, 'progress');
  assert.equal(prog.completed, 8);
});

// ============================================================================
// M1: Unified v0.6.30 / v0.6.31 Engine Core & Precomputed Static JSON Tables
// ============================================================================

test('M1.1: Unified engine-core.js eliminates 3x1.4MB duplication and enforces Electric paralysis immunity', () => {
  const engineBytes = fs.statSync(path.join(SRC_DIR, 'engine', 'engine-core.js')).size;
  assert.ok(engineBytes > 1_200_000 && engineBytes < 1_750_000, `Unexpected engine-core.js size: ${engineBytes}`);

  const eng = ENGINE_MOD.createGameEngine();
  assert.ok(String(eng.VERSION_ALIGNED).startsWith('0.6.31'));

  // v0.6.30+: Electric types are immune to paralysis!
  assert.equal(eng.STATUS.canGet({ id: 25 }, 'paralysis'), false, 'Pikachu (Electric) must be immune to paralysis');
  assert.equal(eng.STATUS.canGet({ id: 47903 }, 'paralysis'), false, 'Frost Rotom (Electric/Ice) must be immune to paralysis');
  assert.equal(eng.STATUS.canGet({ id: 644 }, 'paralysis'), false, 'Zekrom (Dragon/Electric) must be immune to paralysis');
  assert.equal(eng.STATUS.canGet({ id: 6 }, 'paralysis'), true, 'Charizard must NOT be immune to paralysis');
});

test('M1.2: BT & CF stuck-battle tie-break counts fainted slots (k=6) and stalled tower/candy trainer = defeat', () => {
  const eng = ENGINE_MOD.getSharedEngine();
  // 3 living allies at 100/100 HP (3 fainted missing from active array) vs 6 enemies at 50/100 HP (enemy ratio = 0.5)
  const playerAlive3 = [
    { curHp: 100, maxHp: 100 },
    { curHp: 100, maxHp: 100 },
    { curHp: 100, maxHp: 100 }
  ];
  const enemy6Half = Array.from({ length: 6 }, () => ({ curHp: 50, maxHp: 100 }));

  // Outside Tower/Candy (k = n = 3): playerRatio = 300 / 300 = 1.0 > 0.5 -> victory
  const outRes = eng.evalStallTieBreak(playerAlive3, enemy6Half, { inTower: false, isTrainer: true });
  assert.equal(outRes.outcome, 'victory');
  assert.equal(outRes.playerRatio, 1.0);

  // Inside Battle Tower / Candy Factory (k = 6): playerRatio = 300 / (300 * 6/3) = 0.5; strict `>` fails!
  // And stalled Tower/Candy trainer battle is DEFEAT ("stall"), NEVER "fled"!
  const twRes = eng.evalStallTieBreak(playerAlive3, enemy6Half, { inTower: true, isTrainer: true });
  assert.equal(twRes.playerRatio, 0.5);
  assert.equal(twRes.enemyRatio, 0.5);
  assert.equal(twRes.outcome, 'defeat');
  assert.equal(twRes.reason, 'stall');

  // Outside tower when player ratio < enemy ratio against a route trainer -> fled
  const routeStall = eng.evalStallTieBreak([{ curHp: 20, maxHp: 100 }], enemy6Half, { inTower: false, isTrainer: true });
  assert.equal(routeStall.outcome, 'fled');
});

test('M1.3: Battle Tower >floorLevel+10 reserve rule (CONFIG.TOWER.ABOVE = 10, lowest over-level first)', () => {
  const eng = ENGINE_MOD.createGameEngine({ now: Date.parse('2026-12-23T12:00:00Z') });
  assert.equal(eng.CONFIG.TOWER.ABOVE, 10);

  const state = eng.Game.freshState();
  state.adv = { chapter: 0, unlocked: 65, badges: ['Maître', 'Maître Johto', 'Maître Hoenn'], nodes: [{}], node: 0 };
  // Floor 1 floorLevel = 50 -> within-band is <= 60; Lv80 and Lv100 are over-leveled!
  state.mons = [
    { uid: 'u100', id: 149, level: 100, rank: 5, shiny: true },
    { uid: 'u80', id: 130, level: 80, rank: 3, shiny: false },
    { uid: 'w1', id: 3, level: 55, rank: 1, shiny: false },
    { uid: 'w2', id: 6, level: 56, rank: 1, shiny: false },
    { uid: 'w3', id: 9, level: 57, rank: 1, shiny: false },
    { uid: 'w4', id: 26, level: 58, rank: 1, shiny: false },
    { uid: 'w5', id: 65, level: 59, rank: 1, shiny: false },
    { uid: 'w6', id: 94, level: 60, rank: 1, shiny: false }
  ];

  eng.Game.sandbox(state, () => {
    eng.Tower.newRun();
    const initialSrcs = eng.Tower.team().map(u => eng.Tower.runMon(u).src);
    assert.equal(initialSrcs.length, 6);
    assert.equal(initialSrcs.includes('u100'), false, 'Lv100 mon must wait in reserve on Floor 1 when 6 <=Lv60 mons are alive');
    assert.equal(initialSrcs.includes('u80'), false, 'Lv80 mon must wait in reserve on Floor 1 when 6 <=Lv60 mons are alive');

    // Faint 1 within-band mon -> Lv80 (lowest over-leveled) MUST enter before Lv100!
    const firstWithinRunMon = state.tower.run.mons.find(m => m.src === initialSrcs[0]);
    firstWithinRunMon.hp = 0;
    const afterOneKo = eng.Tower.team().map(u => eng.Tower.runMon(u).src);
    assert.equal(afterOneKo.includes('u80'), true, 'Lowest over-leveled mon (Lv80) must fill empty slot first');
    assert.equal(afterOneKo.includes('u100'), false, 'Higher over-leveled mon (Lv100) must remain in reserve behind Lv80');
  });
});

test('M1.4: Mega Pidgeot nerf (0.896 / 7.4), Pokéblock cardStats zone isolation, and Duplicate-Catch XP (1.5)', () => {
  const eng = ENGINE_MOD.createGameEngine({ now: Date.parse('2026-12-23T12:00:00Z') });

  // 1. Mega Pidgeot nerf
  const pidgeotKnobs = eng.MegaChapters.knobs('pidgeotite');
  assert.equal(pidgeotKnobs.power, 0.896);
  assert.equal(pidgeotKnobs.hp, 7.4);
  const liveJson = JSON.parse(fs.readFileSync(path.join(SRC_DIR, 'data', 'live.json'), 'utf8'));
  const livePidgeot = liveJson.raids.find(x => x.mega === 70181);
  assert.equal(livePidgeot.power, 0.896);
  assert.equal(livePidgeot.hp, 7.4);

  // 2. Pokéblock cardStats full-strength isolation during active Deoxys Elite zone
  const makeBlocState = (withDeoxysZone) => {
    const s = eng.Game.freshState();
    s.mons = [
      { uid: 'm1', id: 445, level: 100, rank: 5, shiny: true, taste: { h: 'spa', up: { atk: 25 } } },
      { uid: 'm2', id: 376, level: 100, rank: 5, shiny: true, taste: { h: 'spa', up: { atk: 25 } } }
    ];
    s.eventTeams = { bloc: ['m1', 'm2'] };
    eng.Game.sandbox(s, () => {
      eng.Adventure.ensure();
      if (withDeoxysZone) {
        s.adv.zone = { id: 386, level: 70, elite: 2, back: 0 };
      }
    });
    return s;
  };
  let dmgClean = 0, dmgInZone = 0;
  const daySpec = { day: '2026-12-23', boss: 143, taste: 'atk' };
  const stClean = makeBlocState(false);
  const stZone = makeBlocState(true);
  eng.Game.sandbox(stClean, () => { dmgClean = eng.BlocBoss.plan(stClean.mons, daySpec).dmg; });
  eng.Game.sandbox(stZone, () => { dmgInZone = eng.BlocBoss.plan(stZone.mons, daySpec).dmg; });
  assert.ok(dmgClean > 0);
  assert.equal(dmgInZone, dmgClean, 'Pokéblock boss damage must be 100% isolated from active Deoxys/Elite adv.zone');

  // 3. Duplicate-catch XP formula (DUP_XP_GAP_POW = 1.5)
  const makeDupState = () => {
    const s = eng.Game.freshState();
    s.mons = [{ uid: 'rai20', id: 26, level: 20, xp: 0, rank: 0, shiny: false, reg: 'kanto' }];
    s.dex = { 26: { caught: 1, regs: { kanto: 1 } } };
    eng.Game.sandbox(s, () => {
      eng.Adventure.ensure();
      s.adv.unlocked = 100;
    });
    return s;
  };
  let caughtGapXp = 0;
  let uncaughtOldXp = 0;
  const sCaught = makeDupState();
  eng.Game.sandbox(sCaught, () => {
    const res = eng.Game.receive({ uid: 'dup90c', id: 26, level: 90, shiny: false, caught: true, reg: 'kanto' }, { rise: false });
    caughtGapXp = res.dup?.fed?.[0]?.amount || 0;
  });
  const sUncaught = makeDupState();
  eng.Game.sandbox(sUncaught, () => {
    const res = eng.Game.receive({ uid: 'dup90u', id: 26, level: 90, shiny: false, caught: false, reg: 'kanto' }, { rise: false });
    uncaughtOldXp = res.dup?.fed?.[0]?.amount || 0;
  });
  // v0.6.30 caught D>R uses (D/R)^1.5 * bt (30,642 XP), whereas uncaught D>R uses baseXp(90)*3 = floor(0.8*90^2.4+10)*3 = 117,624 XP!
  const expectedUncaught = STATS.calcDuplicateCatchXp({ dupId: 26, dupLevel: 90, receiverLevel: 20, caught: false }).perMemberXp;
  assert.ok(caughtGapXp > 20000 && caughtGapXp < 60000, `Expected v0.6.30 DUP_XP_GAP_POW=1.5 XP (~30642), got ${caughtGapXp}`);
  assert.equal(uncaughtOldXp, expectedUncaught, `Expected uncaught fallback XP === ${expectedUncaught}, got ${uncaughtOldXp}`);
  assert.ok(uncaughtOldXp > 100000 && uncaughtOldXp > caughtGapXp * 3, `Expected uncaught fallback XP > 100000, got ${uncaughtOldXp}`);
  const formula20 = STATS.calcDuplicateCatchXp({ dupId: 25, dupLevel: 90, receiverLevel: 20, caught: true, baseExpTable: eng.BASE_EXP, familyIds: [172, 25, 26] });
  const formula50 = STATS.calcDuplicateCatchXp({ dupId: 25, dupLevel: 90, receiverLevel: 50, caught: true, baseExpTable: eng.BASE_EXP, familyIds: [172, 25, 26] });
  assert.ok(formula50.perMemberXp > formula20.perMemberXp && formula20.perMemberXp > 8000);
});

test('M1.5: v0.6.31 FriendLend tiers (1/15/40/80), Underground fb loot bonus, Raid statMult & Precomputed JSONs', () => {
  assert.deepEqual([...SLIM.FRIENDS_CONFIG.LEVELS], [1, 15, 40, 80]);
  assert.deepEqual([...SLIM.FRIENDS_CONFIG.BONUS], [1.03, 1.06, 1.10, 1.15]);
  assert.deepEqual([...SLIM.FRIENDS_CONFIG.LOOT], [0.03, 0.06, 0.10, 0.15]);

  assert.equal(SLIM.friendshipLevelOfPoints(0), 0);
  assert.equal(SLIM.friendshipLevelOfPoints(1), 1);
  assert.equal(SLIM.friendshipLevelOfPoints(15), 2);
  assert.equal(SLIM.friendshipLevelOfPoints(40), 3);
  assert.equal(SLIM.friendshipLevelOfPoints(80), 4);

  // SaveWire fmt:2 + FriendLend extraction + Paris-day reset check
  const rawSave = {
    fmt: 2,
    mz: {
      r: ['kanto', 'hoenn'],
      w: ['box'],
      m: [
        ['00000001', 25, 100, 0, 0, 0, 0, { rank: 5, shiny: true }],
        ['00000002', 384, 100, 0, 1, 0, 0, { rank: 5, shiny: false }]
      ]
    },
    team: ['00000001'],
    fgDay: '2026-12-23',
    giftsGot: ['g1', 'g2'],
    adv: { unlocked: 101, badges: ['Maître', 'Maître Johto', 'Maître Hoenn', 'Maître Sinnoh', 'Maître Unys', 'Maître Kalos'] },
    fl: {
      day: '2026-12-22', // Yesterday -> used/under/raid MUST reset on 2026-12-23!
      fp: { fr80: [20, 100], fr15: [5, 200] },
      used: { 'f:fr80:orig1': 1 },
      copies: {
        'f:fr80:orig1': { id: 445, level: 100, rank: 5, shiny: true, lent: { from: 'fr80', name: 'Alice', u: 'orig1' } }
      }
    },
    friends: [
      { uid: 'fr80', name: 'Alice', status: 'accepted', pts: 65, since: 100, lend: [] },
      { uid: 'fr15', name: 'Bob', status: 'accepted', pts: 12, since: 200, lend: [{ uid: 'orig2', id: 376, level: 100, rank: 4, shiny: false }] }
    ],
    under: {
      sent: 1,
      slots: [{ bay: 0, theme: 'ancient', fb: 0.15, mons: ['00000002'], recalled: 1 }]
    }
  };

  const slim = SLIM.slimSave(rawSave, { todayParis: '2026-12-23' });
  assert.equal(slim.mons.find(m => m.u === '00000001').w, 'team');
  assert.equal(slim.mons.find(m => m.u === '00000001').inParty, true);
  assert.equal(slim.sentGiftToday, true);
  assert.equal(Object.keys(slim.fl.used).length, 0, 'Yesterday fl.used must reset at Paris midnight');

  const aliceCopy = slim.borrowedMons.find(m => m.u === 'f:fr80:orig1');
  const bobCopy = slim.borrowedMons.find(m => m.u === 'f:fr15:orig2');
  assert.equal(aliceCopy.friendshipPoints, 85); // 65 + 20 -> Lv4 (80+)
  assert.equal(aliceCopy.friendshipLevel, 4);
  assert.equal(aliceCopy.statMult, 1.15);
  assert.equal(aliceCopy.lootBonus, 0.15);
  assert.equal(aliceCopy.unlocked, true);
  assert.equal(bobCopy.friendshipPoints, 17); // 12 + 5 -> Lv2 (15+)
  assert.equal(bobCopy.statMult, 1.06);
  assert.equal(bobCopy.lootBonus, 0.06);

  // Verify engine-core.js scales BOTH stats and MaxHP of 'f:' copy by statMult (1.15)
  const eng = ENGINE_MOD.createGameEngine();
  const st = eng.Game.freshState();
  st.fl = {
    copies: {
      'f:fr80:base': { uid: 'f:fr80:base', id: 445, level: 100, rank: 5, shiny: false, statMult: 1 },
      'f:fr80:boost': { uid: 'f:fr80:boost', id: 445, level: 100, rank: 5, shiny: false, statMult: 1.15 }
    }
  };
  eng.Game.sandbox(st, () => {
    const sBase = eng.Game.statsOf(eng.Game.getMon('f:fr80:base'));
    const sBoost = eng.Game.statsOf(eng.Game.getMon('f:fr80:boost'));
    const hpBase = eng.Game.maxHp(eng.Game.getMon('f:fr80:base'));
    const hpBoost = eng.Game.maxHp(eng.Game.getMon('f:fr80:boost'));
    assert.ok(sBoost.atk > sBase.atk && Math.abs(sBoost.atk / sBase.atk - 1.15) < 0.01);
    assert.ok(hpBoost > hpBase && Math.abs(hpBoost / hpBase - 1.15) < 0.01);
  });

  // Verify stochastic rounding guard (0 < fb <= 0.5)
  assert.equal(SLIM.applyUndergroundLootFb(10, 0.6, () => 0.1), 10, 'fb > 0.5 must be rejected by guard');
  let sumLoot = 0;
  const r = RNG.mulberry32(42);
  for (let i = 0; i < 4000; i++) sumLoot += SLIM.applyUndergroundLootFb(7, 0.15, r);
  assert.ok(Math.abs(sumLoot / 4000 - 7 * 1.15) < 0.05, 'Stochastic rounding mean must converge to x*(1+fb)');

  // Verify all static precomputed JSON tables exist and are populated
  const preDir = path.join(SRC_DIR, 'data', 'precomputed');
  for (const fn of ['ug-best.json', 'bloc-best.json', 'candy-best.json', 'giant-carry.json', 'skills.json', 'meta.json']) {
    assert.equal(fs.existsSync(path.join(preDir, fn)), true, `Missing precomputed table: ${fn}`);
  }
  const ugBest = JSON.parse(fs.readFileSync(path.join(preDir, 'ug-best.json'), 'utf8'));
  const blocBest = JSON.parse(fs.readFileSync(path.join(preDir, 'bloc-best.json'), 'utf8'));
  const candyBest = JSON.parse(fs.readFileSync(path.join(preDir, 'candy-best.json'), 'utf8'));
  assert.equal(Object.keys(ugBest.obtainable.byBiome).length, 6);
  assert.deepEqual(blocBest.obtainable.priorityOrder, ['red', 'blue']);
  assert.equal(blocBest.obtainable.bosses.length, 16);
  assert.equal(Object.keys(candyBest.obtainable['721']).length, 18);
});

// ============================================================================
// M2: Result Cache, Unified Sim Worker & All 8 Optimal Solvers
// ============================================================================

test('M2.1: result-cache.js & sim-worker.js achieve ZERO redundant recomputes across 25 volatile battle ticks', async () => {
  await SIM_WORKER.handleRequest(ACTIONS.createRequest(ACTIONS.ACTIONS.CACHE_INVALIDATE, {}));

  const baseSnap = {
    today: '2026-12-23',
    seed: { since: 777, id: 888 },
    money: 150000,
    battles: 1200,
    wildN: 450,
    lastTick: 1700000000000,
    readAt: 1700000000000,
    story: { unlocked: 101, badges: ['Maître', 'Maître Hoenn', 'Maître Kalos'] },
    doneRegions: ['kanto', 'johto', 'hoenn', 'sinnoh', 'unova', 'kalos'],
    dexShiny: [382, 445],
    items: { 'rare-candy': 25, 'exp-candy-xl': 80 },
    mons: [
      { u: 'm1', i: 382, l: 100, x: 0, r: 5, s: 1, w: 'team', inParty: true },
      { u: 'm2', i: 445, l: 92, x: 1200, r: 4, s: 1, w: 'team', inParty: true },
      { u: 'm3', i: 376, l: 100, x: 0, r: 5, s: 0, w: 'box' },
      { u: 'm4', i: 635, l: 95, x: 500, r: 3, s: 0, w: 'box' },
      { u: 'm5', i: 462, l: 98, x: 100, r: 4, s: 0, w: 'box' },
      { u: 'm6', i: 609, l: 96, x: 300, r: 3, s: 0, w: 'box' }
    ]
  };

  let missCount = 0;
  let hitCount = 0;
  for (let tick = 0; tick < 25; tick++) {
    const volatileSnap = {
      ...baseSnap,
      money: baseSnap.money + tick * 2350,
      battles: baseSnap.battles + tick,
      wildN: baseSnap.wildN + tick,
      lastTick: baseSnap.lastTick + tick * 3500,
      readAt: baseSnap.readAt + tick * 3500,
      mons: baseSnap.mons.map(m => m.u === 'm2' ? { ...m, x: m.x + tick * 9500 } : m) // Intra-level XP gain only!
    };
    const res = await SIM_WORKER.handleRequest(
      ACTIONS.createRequest(ACTIONS.ACTIONS.COMPUTE_CANDY_LIGHT, { snap: volatileSnap, type: 'fire', day: '2026-12-23' })
    );
    assert.equal(res.ok, true);
    if (res.cached) hitCount++;
    else missCount++;
  }

  assert.equal(missCount, 1, 'First request computes once');
  assert.equal(hitCount, 24, 'All 24 volatile money/wildN/intra-level-XP ticks must be 100% cache hits');

  // Actual level-up (92 -> 93) MUST invalidate fingerprint and recompute!
  const leveledSnap = {
    ...baseSnap,
    mons: baseSnap.mons.map(m => m.u === 'm2' ? { ...m, l: 93, x: 0 } : m)
  };
  const afterLvUp = await SIM_WORKER.handleRequest(
    ACTIONS.createRequest(ACTIONS.ACTIONS.COMPUTE_CANDY_LIGHT, { snap: leveledSnap, type: 'fire', day: '2026-12-23' })
  );
  assert.equal(afterLvUp.ok, true);
  assert.equal(afterLvUp.cached, false, 'Real level-up must trigger fresh computation');
});

test('M2.2: Underground solver — normal+shiny same species, FriendLend fb bonus, own-only fallback & global B&B optimality', async () => {
  const data = await SIM_WORKER.ensureStaticData();

  // 1. Normal + Shiny of same species (445 Garchomp) + unlocked Lv4 friend lent mon (fb = +15%)
  const snap = {
    today: '2026-12-23',
    ugGoal: 'legend',
    dexShiny: [445],
    mons: [
      { u: 'own_garchomp_n', i: 445, l: 100, r: 5, s: 0, w: 'box' },
      { u: 'own_garchomp_s', i: 445, l: 100, r: 5, s: 1, w: 'team', inParty: true },
      { u: 'own_weak', i: 10, l: 20, r: 0, s: 0, w: 'box' }
    ],
    borrowedMons: [
      {
        u: 'f:alice:tyranitar',
        i: 248,
        l: 100,
        r: 5,
        s: 1,
        borrowed: true,
        unlocked: true,
        friendUid: 'alice',
        friendName: 'Alice',
        friendshipLevel: 4,
        friendshipPoints: 95,
        statMult: 1.15,
        lootBonus: 0.15
      }
    ]
  };

  const ugRes = (await SIM_WORKER.handleRequest(
    ACTIONS.createRequest(ACTIONS.ACTIONS.COMPUTE_UG_SOLVE, { snap, themes: ['volcanic'], exhaustive: true })
  )).result;

  assert.equal(ugRes.usedFriendLend, true);
  assert.equal(ugRes.optimal.trips.length, 1);
  const optTrip = ugRes.optimal.trips[0];
  assert.equal(optTrip.fb, 0.15);
  assert.equal(optTrip.lootMultiplier, 1.15);
  // Both normal Garchomp AND shiny Garchomp + Alice's lent Tyranitar form a legal optimal 3-mon team!
  const uids = optTrip.team.map(m => m.uid);
  assert.ok(uids.includes('own_garchomp_n') && uids.includes('own_garchomp_s'), 'Normal + Shiny of same species must be allowed together in Underground');
  assert.ok(uids.includes('f:alice:tyranitar'), 'Friend lent mon with +15% fb must be included in optimal team');
  assert.match(optTrip.team.find(m => m.borrowed).tag, /Alice.*\+15%/);

  // Own-only fallback must have 0 borrowed mons and strictly lower score
  assert.equal(ugRes.ownOnlyFallback.usedBorrowedCount, 0);
  assert.ok(ugRes.optimal.totalPayoutScore > ugRes.ownOnlyFallback.totalPayoutScore);

  // 2. Exact Optimality Proof vs Brute-Force Enumeration across 2 simultaneous disjoint trips (6 mons + 1 friend)
  const optSnap = {
    today: '2026-12-23',
    ugGoal: 'legend',
    dexShiny: [445, 376],
    mons: [
      { u: 'u1', i: 445, l: 100, r: 5, s: 1, w: 'box' },
      { u: 'u2', i: 376, l: 100, r: 5, s: 1, w: 'box' },
      { u: 'u3', i: 248, l: 98, r: 4, s: 0, w: 'box' },
      { u: 'u4', i: 373, l: 96, r: 4, s: 0, w: 'box' },
      { u: 'u5', i: 149, l: 95, r: 3, s: 0, w: 'box' },
      { u: 'u6', i: 635, l: 94, r: 3, s: 0, w: 'box' },
      { u: 'u7', i: 530, l: 92, r: 3, s: 0, w: 'box' }
    ],
    borrowedMons: [
      { u: 'f:bob:464', i: 464, l: 100, r: 5, s: 0, borrowed: true, unlocked: true, friendUid: 'bob', friendName: 'Bob', friendshipLevel: 3, statMult: 1.10, lootBonus: 0.10 }
    ]
  };
  const themes2 = ['volcanic', 'crystal'];
  const solved2 = SOLVERS.underground.solveUndergroundOptimal(optSnap, data, { themes: themes2, trials: 12, exhaustive: true }).optimal;

  // Brute-force all disjoint triples from the 8-mon pool
  const pool8 = [...optSnap.mons, ...optSnap.borrowedMons];
  const shCtx = STATS.createShinyBonusContext(optSnap, data.species);
  for (const m of pool8) m._shinyBonus = shCtx.bonus(m);

  function evalSingleTriple(biome, tripleMons) {
    const units = tripleMons.map(m => SOLVERS.underground.evaluateMonBiomeUnit(m, biome, shCtx, data));
    const sim = SOLVERS.underground.simulateTeamDepth(biome, units, data, 1, 12);
    const fb = SLIM.calcTeamUndergroundFb(tripleMons);
    const ev = SOLVERS.underground.calcUgLootEV(sim.expectedFloor, 1, fb);
    return +SOLVERS.underground.scoreUgPayout('legend', ev, sim.expectedFloor).toFixed(4);
  }

  const allLegalTriples = [];
  for (let i = 0; i < pool8.length; i++) {
    for (let j = i + 1; j < pool8.length; j++) {
      for (let k = j + 1; k < pool8.length; k++) {
        const t = [pool8[i], pool8[j], pool8[k]];
        if (SOLVERS.teamLegality.isTeamLegal(t, SOLVERS.teamLegality.RULESETS.UNDERGROUND)) {
          allLegalTriples.push({ idxMask: (1 << i) | (1 << j) | (1 << k), mons: t });
        }
      }
    }
  }
  const sB0 = allLegalTriples.map(t => ({ ...t, sc: evalSingleTriple(themes2[0], t.mons) }));
  const sB1 = allLegalTriples.map(t => ({ ...t, sc: evalSingleTriple(themes2[1], t.mons) }));
  let bruteBest = 0;
  for (const a of sB0) {
    for (const b of sB1) {
      if ((a.idxMask & b.idxMask) === 0) {
        if (a.sc + b.sc > bruteBest) bruteBest = +(a.sc + b.sc).toFixed(4);
      }
    }
  }
  assert.ok(Math.abs(solved2.totalPayoutScore - bruteBest) < 1e-3, `B&B (${solved2.totalPayoutScore}) must match brute-force global optimum (${bruteBest})`);
});

test('M2.3: Daily Shiny Raid & Boss solver — 2 own + up to 4 lent with statMult, 1-Legend & 1-Mega cap, NPC/own fallback', async () => {
  const snap = {
    today: '2026-12-23',
    dexShiny: [145, 243],
    mons: [
      { u: 'own_leg1', i: 145, l: 100, r: 5, s: 1, w: 'team', inParty: true },   // Legendary #1 (Zapdos)
      { u: 'own_leg2', i: 243, l: 100, r: 5, s: 1, w: 'box' },                   // Legendary #2 (Raikou)
      { u: 'own_mega1', i: 73101, l: 100, r: 5, s: 0, w: 'box' },                // Mega #1 (Mega Manectric)
      { u: 'own_reg1', i: 462, l: 100, r: 5, s: 0, w: 'box' }                    // Regular (Magnezone)
    ],
    borrowedMons: [
      { u: 'f:f1:m1', i: 71811, l: 100, r: 5, s: 1, borrowed: true, unlocked: true, friendUid: 'f1', friendName: 'F1', friendshipLevel: 4, statMult: 1.15 }, // Lent Mega Ampharos
      { u: 'f:f2:m2', i: 466, l: 100, r: 5, s: 1, borrowed: true, unlocked: true, friendUid: 'f2', friendName: 'F2', friendshipLevel: 3, statMult: 1.10 },
      { u: 'f:f3:m3', i: 135, l: 100, r: 5, s: 0, borrowed: true, unlocked: true, friendUid: 'f3', friendName: 'F3', friendshipLevel: 2, statMult: 1.06 },
      { u: 'f:f4:m4', i: 604, l: 100, r: 5, s: 0, borrowed: true, unlocked: true, friendUid: 'f4', friendName: 'F4', friendshipLevel: 1, statMult: 1.03 },
      { u: 'f:f5:m5', i: 405, l: 100, r: 5, s: 0, borrowed: true, unlocked: true, friendUid: 'f5', friendName: 'F5', friendshipLevel: 4, statMult: 1.15 }
    ]
  };

  const raidRes = (await SIM_WORKER.handleRequest(
    ACTIONS.createRequest(ACTIONS.ACTIONS.COMPUTE_RAID_DAILY, { snap, bid: 130, region: 'kanto', trials: 32 })
  )).result;

  assert.equal(raidRes.usedFriendLend, true);
  assert.equal(raidRes.optimal.counts.own, 2, 'Daily Shiny Raid must pick at most 2 own Pokémon');
  assert.equal(raidRes.optimal.counts.borrowed, 4, 'Daily Shiny Raid must pick up to 4 lent friend Pokémon');
  assert.equal(raidRes.optimal.counts.npc, 0);
  assert.ok(raidRes.optimal.counts.legends <= 1, 'Must enforce max 1 Legendary across 6-mon raid team');
  assert.ok(raidRes.optimal.counts.megas <= 1, 'Must enforce max 1 Mega across 6-mon raid team');
  assert.equal(raidRes.optimal.fullTeam.length, 6);

  // Verify official engine FriendLend.validateRaidTeam agrees 100% with solver's lineup!
  const eng = ENGINE_MOD.getSharedEngine();
  const check = eng.FriendLend.validateRaidTeam(raidRes.optimal.ownTeam, raidRes.optimal.lentAllies);
  assert.equal(check.ok, true, `Engine validateRaidTeam failed: ${check.reason}`);

  // Verify ownOnlyFallback fills all 4 ally slots with regional NPC bots (Lv97-100, rank 1-3)
  assert.equal(raidRes.ownOnlyFallback.counts.own, 2);
  assert.equal(raidRes.ownOnlyFallback.counts.borrowed, 0);
  assert.equal(raidRes.ownOnlyFallback.counts.npc, 4);
  assert.ok(raidRes.ownOnlyFallback.npcAllies.every(b => b.level >= 97 && b.level <= 100 && b.rank >= 1 && b.rank <= 3));

  // Verify Boss solver uses nerfed Mega Pidgeot 70181 (0.896 / 7.4)
  const bossRes = (await SIM_WORKER.handleRequest(
    ACTIONS.createRequest(ACTIONS.ACTIONS.COMPUTE_BOSS_SOLVE, { snap, bid: 70181, trials: 24 })
  )).result;
  assert.deepEqual(bossRes.bossKnobs, { hp: 7.4, power: 0.896, weather: 'gale' });
});

test('M2.4: Pokéblock solver — 16 fixed bosses prioritizing Red & Blue + active zone isolation', async () => {
  const gradRes = (await SIM_WORKER.handleRequest(
    ACTIONS.createRequest(ACTIONS.ACTIONS.COMPUTE_BLOC_GRAD, { scope: 'obtainable' })
  )).result;

  assert.deepEqual(gradRes.priorityOrder, ['red', 'blue']);
  assert.equal(gradRes.redBest.taste, 'atk');
  assert.equal(gradRes.blueBest.taste, 'spa');
  assert.equal(gradRes.redBest.team.length, 10);
  assert.equal(gradRes.blueBest.team.length, 10);
  assert.equal(gradRes.fixedBossCount, 16);
  assert.equal(gradRes.bosses.length, 16);

  const snapBase = {
    today: '2026-12-23',
    mons: Array.from({ length: 12 }, (_, idx) => ({
      u: `bm_${idx}`,
      i: [445, 376, 248, 373, 149, 635, 530, 464, 306, 212, 214, 68][idx],
      l: 100,
      r: 5,
      s: 0,
      w: idx < 6 ? 'team' : 'box'
    }))
  };
  const cleanToday = (await SIM_WORKER.handleRequest(
    ACTIONS.createRequest(ACTIONS.ACTIONS.COMPUTE_BLOC_TODAY, { snap: snapBase, bid: 143, taste: 'atk', force: true })
  )).result;
  const zoneToday = (await SIM_WORKER.handleRequest(
    ACTIONS.createRequest(ACTIONS.ACTIONS.COMPUTE_BLOC_TODAY, {
      snap: { ...snapBase, cur: { zone: '386', foe: '386', elite: 3, chroma: 1 } },
      bid: 143,
      taste: 'atk',
      force: true
    })
  )).result;
  assert.equal(zoneToday.inLegendZoneWarning, true);
  assert.equal(zoneToday.zoneIsolatedCardStats, true);
  assert.equal(zoneToday.solution.dmg, cleanToday.solution.dmg);
});

test('M2.5: Candy Factory solver — Avg vs Today split, INCLUDES active party m.w==="team", <300ms light + deep verify', async () => {
  // 1. Average Best (static 0ms graduation lookup)
  const avgGrad = (await SIM_WORKER.handleRequest(
    ACTIONS.createRequest(ACTIONS.ACTIONS.COMPUTE_CANDY_AVG, { type: 'water', maxDex: 721, scope: 'obtainable' })
  )).result;
  assert.equal(avgGrad.solutionKind, '平均最优解');
  assert.equal(avgGrad.types.water.team.length, 6);

  // 2. Today Best — active 6-mon party (`m.w === 'team'`) MUST be included & light verify < 300ms!
  const snap = {
    today: '2026-12-23',
    seed: { since: 11, id: 22 },
    story: { unlocked: 101, badges: ['Maître', 'Maître Hoenn', 'Maître Kalos'] },
    doneRegions: ['kanto', 'johto', 'hoenn', 'sinnoh', 'unova', 'kalos'],
    dexShiny: [462, 644],
    mons: [
      // Strongest Electric/Grass counters placed in active 6-mon PARTY (`w: 'team'`)!
      { u: 'party_magnezone', i: 462, l: 100, r: 5, s: 1, w: 'team', inParty: true, taste: { h: 'atk', up: { spa: 25, spe: 25 } } },
      { u: 'party_ferrothorn', i: 598, l: 100, r: 5, s: 0, w: 'team', inParty: true, taste: { h: 'spa', up: { atk: 25, def: 25 } } },
      // Remaining box candidates
      { u: 'box_1', i: 466, l: 100, r: 4, s: 0, w: 'box' },
      { u: 'box_2', i: 407, l: 100, r: 4, s: 0, w: 'box' },
      { u: 'box_3', i: 254, l: 98, r: 3, s: 0, w: 'box' },
      { u: 'box_4', i: 135, l: 98, r: 3, s: 0, w: 'box' },
      { u: 'box_weak1', i: 10, l: 30, r: 0, s: 0, w: 'box' },
      { u: 'box_weak2', i: 13, l: 30, r: 0, s: 0, w: 'box' }
    ]
  };

  const t0 = performance.now();
  const lightResp = await SIM_WORKER.handleRequest(
    ACTIONS.createRequest(ACTIONS.ACTIONS.COMPUTE_CANDY_LIGHT, {
      snap,
      type: 'water',
      day: '2026-12-23',
      includeAverageSplit: true,
      force: true
    })
  );
  const wallMs = performance.now() - t0;

  assert.equal(lightResp.ok, true);
  const light = lightResp.result;
  assert.equal(light.solutionKind, '今日最优解');
  assert.ok(wallMs < 300, `Candy Light Verify must complete in < 300ms (took ${wallMs.toFixed(1)}ms)`);
  assert.equal(light.partyCandidatesIncluded, 2);
  assert.ok(light.includedPartyMons.includes('party_magnezone'), 'Active party Pokémon (m.w === "team") MUST be included in Candy Factory optimal team!');
  assert.ok(light.includedPartyMons.includes('party_ferrothorn'), 'Active party Pokémon (m.w === "team") MUST be included in Candy Factory optimal team!');
  assert.ok(light.averageBestSplit, 'Side-by-side player-box 平均最优解 split should be returned');

  // 3. Deep Verify via unified `engine-core.js` with progress streaming & receipt verification
  const progressEvents = [];
  const deepResp = await SIM_WORKER.handleRequest(
    ACTIONS.createRequest(ACTIONS.ACTIONS.COMPUTE_CANDY_DEEP, {
      snap,
      type: 'water',
      day: '2026-12-23',
      trials: 8,
      force: true
    }),
    (evt) => progressEvents.push(evt)
  );
  assert.equal(deepResp.ok, true);
  assert.equal(deepResp.result.mode, 'deep');
  assert.equal(deepResp.result.floors.length, 8);
  assert.equal(deepResp.result.receiptVerified, true);
  assert.equal(progressEvents.length, 8);
  assert.ok(deepResp.result.avgFloor > 0);
});

test('M2.6: Battle Tower cultivation solver & 4-Tab Cultivation Rankings excluding graduated Rank5+Lv100+maxed-taste mons', async () => {
  const snap = {
    today: '2026-12-23',
    seed: { since: 55, id: 66 },
    story: { unlocked: 101, badges: ['Maître', 'Maître Johto', 'Maître Hoenn', 'Maître Sinnoh', 'Maître Unys', 'Maître Kalos'] },
    doneRegions: ['kanto', 'johto', 'hoenn', 'sinnoh', 'unova', 'kalos'],
    items: { 'exp-candy-big': 25, 'exp-candy-xl': 120, 'exp-candy-m': 200, 'rare-candy': 40 },
    mons: [
      // Fully GRADUATED mon (Rank 5 + Lv100 + maxed recommended taste atk=25) -> MUST BE EXCLUDED!
      { u: 'grad_garchomp', i: 445, l: 100, r: 5, s: 1, w: 'team', inParty: true, taste: { h: 'spa', up: { atk: 25, spe: 25 } } },
      // Fully GRADUATED special attacker (Rank 5 + Lv100 + spa=25) -> MUST BE EXCLUDED!
      { u: 'grad_kyogre', i: 382, l: 100, r: 5, s: 1, w: 'team', inParty: true, taste: { h: 'atk', up: { spa: 25, spe: 25 } } },
      // Rank 5 + Lv100 BUT taste=0 -> NOT graduated yet, eligible ONLY for `taste_max`!
      { u: 'unfed_metagross', i: 376, l: 100, r: 5, s: 0, w: 'box', taste: null },
      // Under-leveled high-potential carries for Battle Tower & other tabs
      { u: 'train_salamence', i: 373, l: 54, r: 4, s: 0, w: 'box' },
      { u: 'train_tyranitar', i: 248, l: 53, r: 4, s: 0, w: 'box' },
      { u: 'train_dragonite', i: 149, l: 52, r: 4, s: 0, w: 'box' },
      { u: 'train_hydreigon', i: 635, l: 51, r: 3, s: 0, w: 'box' },
      { u: 'train_volcarona', i: 637, l: 50, r: 3, s: 0, w: 'box' }
    ]
  };

  // Check graduation predicate directly
  const data = await SIM_WORKER.ensureStaticData();
  assert.equal(STATS.isGraduatedForCultivation(snap.mons[0], data), true);
  assert.equal(STATS.isGraduatedForCultivation(snap.mons[1], data), true);
  assert.equal(STATS.isGraduatedForCultivation(snap.mons[2], data), false, 'Rank 5 + Lv100 without maxed taste is not yet graduated');

  // Verify all 4 cultivation tabs exclude `grad_garchomp` and `grad_kyogre` 100%!
  for (const tab of ['underground', 'pokeblock', 'candy', 'tower']) {
    const resp = await SIM_WORKER.handleRequest(
      ACTIONS.createRequest(ACTIONS.ACTIONS.COMPUTE_CULTIVATION, { snap, tab, samples: 2, maxCandidates: 6, force: true })
    );
    assert.equal(resp.ok, true, `Cultivation tab ${tab} failed: ${resp.error?.message}`);
    const res = resp.result;
    assert.ok(res.excludedGraduatedCount >= 2, `Tab ${tab} must exclude graduated Rank5+Lv100+maxed-taste mons`);
    const rankedUids = res.rankings.map(r => r.uid);
    assert.equal(rankedUids.includes('grad_garchomp'), false, `Graduated Garchomp leaked into ${tab} rankings!`);
    assert.equal(rankedUids.includes('grad_kyogre'), false, `Graduated Kyogre leaked into ${tab} rankings!`);
    assert.ok(res.rankings.length > 0, `Tab ${tab} should return valid ungraduated cultivation recommendations`);
  }

  // Verify Battle Tower lowest-candy plan structure
  const twPlanResp = await SIM_WORKER.handleRequest(
    ACTIONS.createRequest(ACTIONS.ACTIONS.COMPUTE_TOWER_CANDY, { snap, samples: 2, maxCandidates: 6, force: true })
  );
  assert.equal(twPlanResp.ok, true);
  const tw = twPlanResp.result;
  assert.ok(tw.targetFloor >= 10 && tw.targetFloor % 10 === 0);
  assert.ok(Number.isFinite(tw.plan.totalXlEquivalent));
  assert.equal(tw.plan.steps.some(s => s.uid === 'grad_garchomp' || s.uid === 'grad_kyogre'), false);
});

test('M2.7: Shiny Sniping 2-mode solver — Full-Auto overrides reservation on arrival vs Default mode + form preservation', async () => {
  const snap = {
    today: '2026-12-23',
    seed: { since: 101, id: 202 },
    wildN: 500,
    story: { unlocked: 100 },
    // Owns base Rotom (479), Wash Rotom (47902), base Pumpkaboo (710), Small Pumpkaboo (71001), Plant Burmy (412), Eevee (133)!
    dexShiny: [479, 47902, 710, 71001, 412],
    mons: [
      { u: 'sh_eevee', i: 133, l: 20, r: 0, s: 1, w: 'box' }
    ]
  };

  // Window at n=502 (arrived: battlesLeft = 2!) offers owned 47902, owned 710, shiny-locked 90225, AND unowned Frost Rotom (47903) + Super Pumpkaboo (71003) + Trash Burmy (41202)!
  const arrivedWindows = [{
    n: 502,
    candidates: [
      { id: 47902, chapter: 49, region: 'sinnoh', route: '森之洋馆', rarityScore: 200 },  // OWNED -> must exclude!
      { id: 710, chapter: 92, region: 'kalos', route: '16号道路', rarityScore: 50 },       // OWNED -> must exclude!
      { id: 133, chapter: 4, region: 'kanto', route: '玉虹市', rarityScore: 80 },          // OWNED in mons -> must exclude!
      { id: 90225, chapter: 1, region: 'kanto', route: '特殊', rarityScore: 999 },         // SHINY-LOCKED -> must exclude!
      { id: 47903, chapter: 49, region: 'sinnoh', route: '森之洋馆(结冰)', rarityScore: 180 }, // UNOWNED distinct Rotom form!
      { id: 71003, chapter: 92, region: 'kalos', route: '16号道路(特大)', rarityScore: 140 },  // UNOWNED distinct Pumpkaboo size!
      { id: 41202, chapter: 50, region: 'sinnoh', route: '互动广场(垃圾蓑衣)', rarityScore: 110 } // UNOWNED distinct Burmy cloak!
    ]
  }];

  const userReservation = { id: 371, route: '流星瀑布(宝贝龙)', routeKey: '35:MeteorFalls' }; // Unowned Bagon manual reservation

  // 1. 全自动模式 (mode: 'auto') when window HAS ARRIVED (battlesLeft = 2 <= 5): MUST OVERRIDE manual reservation!
  const autoArrived = (await SIM_WORKER.handleRequest(
    ACTIONS.createRequest(ACTIONS.ACTIONS.COMPUTE_SNIPE_PLAN, {
      snap,
      mode: 'auto',
      reservations: [userReservation],
      windows: arrivedWindows,
      force: true
    })
  )).result;

  assert.equal(autoArrived.overrodeReservation, true, 'Full-Auto mode MUST override manual reservation when window arrives');
  assert.equal(autoArrived.activeDirective.source, 'full_auto_override');
  assert.equal(autoArrived.activeDirective.target.id, 47903, 'Must select unowned Frost Rotom 47903 while excluding owned 479/47902/710/133 and locked 90225');
  assert.equal(autoArrived.suspendedReservation.id, 371, 'Must preserve suspended manual reservation to resume after snipe');

  const missingIds = autoArrived.windows[0].missingOptions.map(x => x.id);
  assert.deepEqual(missingIds, [47903, 71003, 41202], 'Owned shinies and 90225 must be strictly excluded while preserving 47903, 71003, 41202');

  // 2. 全自动模式 (mode: 'auto') BEFORE window arrival (n = 540, battlesLeft = 40 -> pre-snipe popup active, reservation still running until arrival!)
  const autoPre = (await SIM_WORKER.handleRequest(
    ACTIONS.createRequest(ACTIONS.ACTIONS.COMPUTE_SNIPE_PLAN, {
      snap,
      mode: 'auto',
      reservations: [userReservation],
      windows: [{ n: 540, candidates: arrivedWindows[0].candidates }],
      force: true
    })
  )).result;

  assert.equal(autoPre.overrodeReservation, false, 'Before arrival, Full-Auto waits to override until arrival margin');
  assert.equal(autoPre.activeDirective.source, 'manual_reservation_until_arrival');
  assert.equal(autoPre.preSnipePopup.active, true, 'Persistent pre-snipe popup must activate minutes ahead of window');
  assert.equal(autoPre.preSnipePopup.persistent, true);
  assert.equal(autoPre.preSnipePopup.willOverrideReservation, true);

  // 3. 默认模式 (mode: 'default') EVEN WHEN WINDOW ARRIVES: MUST FOLLOW user's manual reservation!
  const defaultArrived = (await SIM_WORKER.handleRequest(
    ACTIONS.createRequest(ACTIONS.ACTIONS.COMPUTE_SNIPE_PLAN, {
      snap,
      mode: 'default',
      reservations: [userReservation],
      windows: arrivedWindows,
      force: true
    })
  )).result;

  assert.equal(defaultArrived.overrodeReservation, false, 'Default mode must NEVER override user manual reservation');
  assert.equal(defaultArrived.activeDirective.source, 'manual_reservation');
  assert.equal(defaultArrived.activeDirective.target.id, 371);
});

test('M2.8: Floating smart candy line calculator — floats dynamically with Rare Candy abundance/scarcity & excludes carry', async () => {
  const basePartySnap = {
    today: '2026-12-23',
    seed: { since: 1, id: 9 },
    travelTo: ['kanto', 'kalos'],
    story: { unlocked: 101, badges: ['Maître', 'Maître Kalos'] },
    team: ['carry_100', 'pass_r0', 'pass_r3', 'pass_r5'],
    mons: [
      { u: 'carry_100', i: 73821, l: 100, x: 0, r: 5, s: 1, w: 'team', inParty: true },
      { u: 'pass_r0', i: 371, l: 75, x: 0, r: 0, s: 0, w: 'team', inParty: true },
      { u: 'pass_r3', i: 443, l: 78, x: 0, r: 3, s: 1, w: 'team', inParty: true },
      { u: 'pass_r5', i: 633, l: 72, x: 0, r: 5, s: 1, w: 'team', inParty: true }
    ]
  };

  const emptyBag = (await SIM_WORKER.handleRequest(
    ACTIONS.createRequest(ACTIONS.ACTIONS.COMPUTE_SMART_CANDY, {
      snap: { ...basePartySnap, items: {} },
      force: true
    })
  )).result;

  const scarceRare = (await SIM_WORKER.handleRequest(
    ACTIONS.createRequest(ACTIONS.ACTIONS.COMPUTE_SMART_CANDY, {
      snap: { ...basePartySnap, items: { 'rare-candy': 3, 'exp-candy-xl': 5 } },
      force: true
    })
  )).result;

  const abundantRare = (await SIM_WORKER.handleRequest(
    ACTIONS.createRequest(ACTIONS.ACTIONS.COMPUTE_SMART_CANDY, {
      snap: { ...basePartySnap, items: { 'rare-candy': 160, 'exp-candy-big': 40, 'exp-candy-xl': 180 } },
      force: true
    })
  )).result;

  assert.equal(emptyBag.rareRegime, 'empty');
  assert.equal(scarceRare.rareRegime, 'scarce');
  assert.equal(abundantRare.rareRegime, 'abundant');

  // Every rank's floating green line MUST float strictly lower when Rare Candies & XP candies are abundant!
  for (let rank = 0; rank <= 5; rank++) {
    assert.ok(
      abundantRare.lines[rank] < scarceRare.lines[rank],
      `Rank ${rank} line must float lower when Rare Candies are abundant (${abundantRare.lines[rank]} vs ${scarceRare.lines[rank]})`
    );
    assert.ok(
      scarceRare.lines[rank] <= emptyBag.lines[rank],
      `Rank ${rank} scarce line (${scarceRare.lines[rank]}) must be <= empty bag line (${emptyBag.lines[rank]})`
    );
  }

  // Carry / driver Pokémon (`carry_100` in slot 0) MUST be excluded from passenger green-line ETA rows!
  const passengerUids = abundantRare.passengers.map(p => p.uid);
  assert.equal(passengerUids.includes('carry_100'), false, 'Carry/driver Pokémon must be excluded from green-line ETA rows');
  assert.deepEqual(passengerUids, ['pass_r0', 'pass_r3', 'pass_r5']);
});
