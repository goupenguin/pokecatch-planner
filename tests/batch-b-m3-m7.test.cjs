/**
 * Poke'Catch Planner v4.0.0 — Batch B Comprehensive Verification Suite (M3–M7 + Frozen Addendum Sections 6–20)
 */
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const ACTIONS = require('../src/bridge/actions.js');
const RNG = require('../src/core/rng.js');
const SLIM = require('../src/core/save-slim.js');
const BLOC = require('../src/core/solvers/pokeblock.js');
const CANDY = require('../src/core/solvers/candy-factory.js');
const RAID_BOSS = require('../src/core/solvers/raid-boss.js');
const FORECAST = require('../src/core/solvers/forecast.js');
const CULTIVATION = require('../src/core/solvers/cultivation.js');
const IDLE = require('../src/core/idle-scheduler.js');
const LOCAL_VAULT = require('../src/storage/local-vault.js');
const REMOTE_CFG = require('../src/core/remote-config.js');
const MON_ICON = require('../src/ui/mon-icon.js');
const SIM_WORKER = require('../src/workers/sim-worker.js');
const { buildAll } = require('../scripts/build.cjs');
const { verifyRelease } = require('../scripts/verify-release.cjs');

test('BatchB.1: Concrete reward deltas (Pokéblock Red/Blue+Mystery, CandyRun 5-floor Rare/XP, Boss marginal win-rate ROI)', async () => {
  const data = await SIM_WORKER.ensureStaticData();

  // 1. Pokéblock concrete reward delta (Weekday & Weekend)
  const weekdayDelta = BLOC.calcBlocRewardDelta(data.bloc, 'atk', 2, 8);
  assert.ok(weekdayDelta.blocks > 0, 'Weekday steps 3..8 must yield concrete Red Pokéblocks');
  assert.equal(weekdayDelta.mysteryCandies, 3, 'Clearing step 8 (Rank V) on weekday must yield +3 Mystery Candies');
  assert.match(weekdayDelta.summary, /红方块/);
  assert.match(weekdayDelta.summary, /神秘糖果/);

  const weekendDelta = BLOC.calcBlocRewardDelta(data.bloc, 'all', 1, 5);
  assert.ok(weekendDelta.blocks > 0 && weekendDelta.mysteryCandies >= 2);

  // 2. Candy Factory concrete 5-floor milestone delta (floors 15 -> 30 crosses 20 & 30 -> +10 Rare Candies!)
  const cfDelta = CANDY.calcCandyRewardDelta(15, 30);
  assert.equal(cfDelta.rareCandy, 10, 'Crossing floors 20 and 30 must award +10 Rare Candies (+5 each)');
  assert.ok(cfDelta.expCandyXl > 0 && cfDelta.expCandyBig > 0);
  assert.match(cfDelta.summary, /神奇糖果/);

  // 3. Boss / Mega Raid marginal win-rate ROI ("当前胜率 X% → ... → 胜率 Y% (+Z%)") + 6-tier "一队通吃"
  const snap = {
    today: '2026-12-23',
    seed: { since: 12, id: 34 },
    story: { unlocked: 101, badges: ['Maître', 'Maître Kalos'] },
    doneRegions: ['kanto', 'johto', 'hoenn', 'sinnoh', 'unova', 'kalos'],
    mons: [
      { u: 'w1', i: 382, l: 72, r: 3, s: 0, w: 'box' },
      { u: 'w2', i: 130, l: 75, r: 3, s: 1, w: 'team', inParty: true },
      { u: 'w3', i: 260, l: 74, r: 3, s: 0, w: 'box' },
      { u: 'w4', i: 350, l: 76, r: 2, s: 0, w: 'box' },
      { u: 'w5', i: 484, l: 78, r: 2, s: 0, w: 'box' },
      { u: 'w6', i: 134, l: 75, r: 2, s: 0, w: 'box' }
    ]
  };
  const roi = RAID_BOSS.solveBossMarginalRoi(snap, data, { bid: 73831, trials: 24, checkAllSixTiers: true });
  assert.equal(roi.kind, 'boss_marginal_roi');
  assert.ok(roi.upgrades.length > 0, 'Should identify concrete win-rate / damage upgrades against Primal Groudon');
  assert.match(roi.upgrades[0].concreteText, /当前胜率 .* → 练 .* → 胜率 .*/);
  assert.ok(roi.oneTeamAllTiers && roi.oneTeamAllTiers.tiers.length === 6, '6-tier "一队通吃" applies to 6-tier Mega/Legend Raids');
});

test('BatchB.2: Mystery Candy taste reroll predictor, 1–2 Candy Red/Blue snipe list, and Candy Factory shiny preservation', async () => {
  const data = await SIM_WORKER.ensureStaticData();
  const seed = { since: 8888, id: 9999 };

  // Find a uid whose 1st or 2nd Mystery Candy hits atk or spa
  let snipeMon = null;
  for (let n = 1; n <= 40; n++) {
    const cand = { u: 'mon_taste_' + n, i: 376, l: 95, r: 4, s: 0, td: 0, taste: null };
    const pred = BLOC.predictMysteryCandyTaste(cand, seed, { targetUp: 'atk', targetHate: 'spa', maxRerolls: 2 });
    if (pred.hitTargetUpAt && pred.hitTargetUpAt <= 2) {
      snipeMon = cand;
      break;
    }
  }
  assert.ok(snipeMon, 'Deterministic fixedRoll("taste", uid:td) must find 1–2 candy Red/Blue hits');

  const snap = {
    today: '2026-12-23',
    seed,
    items: { 'mystery-candy': 4 },
    story: { unlocked: 101, badges: ['Maître', 'Maître Hoenn', 'Maître Kalos'] },
    doneRegions: ['kanto', 'johto', 'hoenn', 'sinnoh', 'unova', 'kalos'],
    mons: [
      snipeMon,
      { u: 'owned_shiny_keep', i: 462, l: 96, r: 4, s: 1, w: 'team', inParty: true },
      { u: 'non_shiny_1', i: 466, l: 100, r: 4, s: 0, w: 'box' },
      { u: 'non_shiny_2', i: 407, l: 100, r: 4, s: 0, w: 'box' },
      { u: 'non_shiny_3', i: 254, l: 99, r: 4, s: 0, w: 'box' },
      { u: 'non_shiny_4', i: 598, l: 99, r: 4, s: 0, w: 'box' },
      { u: 'non_shiny_5', i: 135, l: 99, r: 4, s: 0, w: 'box' },
      { u: 'non_shiny_6', i: 460, l: 99, r: 4, s: 0, w: 'box' }
    ]
  };

  const snipes = BLOC.findMysteryCandySnipes(snap, data, { maxCandies: 2 });
  assert.ok(snipes.some(s => s.uid === snipeMon.u && s.candiesNeeded <= 2));

  const cfToday = CANDY.solveCandyTodayBest(snap, data, { type: 'water', day: '2026-12-23', mode: 'light' });
  assert.ok(cfToday.team.some(m => m.uid === 'owned_shiny_keep'), 'Candy Factory solver MUST NEVER drop player owned shiny Pokémon');
});

test('BatchB.3: Centerpiece 「培养指南」, Candy Budget Allocator, Max-Level Relay, Auto-Hide Registry & Honest Forecast', async () => {
  const data = await SIM_WORKER.ensureStaticData();
  const allGemKeys = Object.keys(data.live.gz);
  const fullMegaG = Object.fromEntries(allGemKeys.map(k => [k, 1]));

  const snap = {
    today: '2026-12-23',
    seed: { since: 42, id: 99 },
    fossilN: 5,
    items: { 'exp-candy-big': 8, 'exp-candy-xl': 60, 'rare-candy': 9, 'mystery-candy': 3 },
    story: { unlocked: 101, badges: ['Maître', 'Maître Johto', 'Maître Hoenn', 'Maître Sinnoh', 'Maître Unys', 'Maître Kalos'] },
    doneRegions: ['kanto', 'johto', 'hoenn', 'sinnoh', 'unova', 'kalos'],
    dexCaught: [17201, 377, 378, 379, 486, 647, 645],
    dexShiny: [445],
    under: {
      day: '2026-12-23',
      sent: 5,
      extra: 0,
      plates: ['fire','water','grass','electric','ice','fighting','poison','ground','flying','psychic','bug','rock','ghost','dragon','dark','steel','fairy'],
      geodes: [2, 1, 0, 0, 1],
      opened: [10, 4, 2, 0, 1],
      gems: { 'steel.2': 5 }
    },
    mega: { g: fullMegaG, s: {}, r: { pidgeotite: 3 }, dry: {} },
    candy: { played: '2026-12-23' },
    sentGiftToday: true,
    serverDaily: {
      candyToday: 'water',
      blocToday: { boss: 143, taste: 'atk' },
      megaNext: { week: '2026-12-29', foe: 73831, zh: '原始固拉多' }
    },
    team: ['carry_100', 'passenger_100', 'passenger_80'],
    mons: [
      { u: 'carry_100', i: 445, l: 100, r: 5, s: 1, w: 'team', inParty: true, taste: { h: 'spa', up: { atk: 25 } } },
      { u: 'passenger_100', i: 376, l: 100, r: 3, s: 0, w: 'team', inParty: true },
      { u: 'passenger_80', i: 373, l: 80, r: 3, s: 0, w: 'team', inParty: true },
      { u: 'multi_star', i: 462, l: 82, r: 4, s: 0, w: 'box' },
      { u: 'water_ace', i: 382, l: 84, r: 4, s: 0, w: 'box' },
      { u: 'fight_ace', i: 534, l: 85, r: 4, s: 0, w: 'box' }
    ],
    borrowedMons: [
      { u: 'f:friendA:1', i: 130, l: 100, r: 5, s: 1, borrowed: true, unlocked: true, friendUid: 'friendA', friendName: 'Misty', friendshipLevel: 4, statMult: 1.15, lootBonus: 0.15 }
    ]
  };

  const guide = CULTIVATION.solveCultivationGuide(snap, data, { mode: 'light' });
  assert.equal(guide.pillars.length, 5, 'Cultivation Guide must expose all 5 single-row pillars');
  assert.ok(guide.budgetAllocator.reserveWarning.includes('原始固拉多'), 'Next-week Rare Candy reserve warning must flag megaNext');
  assert.equal(guide.relayPrompt.active, true, 'Passenger at Lv100 (non-carry slot 2) must trigger Idle Max-Level Relay Prompt');
  assert.ok(guide.relayPrompt.suggestedNextTrainee, 'Relay prompt must recommend next box trainee');
  assert.equal(guide.completionRegistry.completedCount, 4, 'Plates, Mega Stones, Spiky Pichu, and Riddles are all 100% complete -> auto-hide count = 4');

  const fore = FORECAST.solveForecastOverview(snap, data);
  assert.equal(fore.megaNext.foe, 73831);
  assert.equal(fore.battleTower4Weeks.length, 4);
  assert.equal(fore.wildWeatherComparison.length, 3, 'Must compare Now, +1h, and +2h weather windows');
  assert.ok(fore.fixedRollBadges.fossil && fore.fixedRollBadges.geodes.length === 5);
  // Honest Daily Shiny Raid check: zero fabricated future dates (> today)!
  for (const h of fore.dailyShinyRaids.history) {
    assert.ok(h.date <= '2026-12-23', `Daily Shiny Raid must NEVER fabricate future dates, saw ${h.date}`);
  }
});

test('BatchB.4: Idle Precomputation Scheduler immediate yield + battery guard, Local 3-Snapshot Vault & MV3 Remote JSON Config', async () => {
  // 1. Battery guard pauses deep precompute on low discharging battery
  const lowBatteryNav = { getBattery: async () => ({ charging: false, level: 0.15 }) };
  const chargingNav = { getBattery: async () => ({ charging: true, level: 0.15 }) };
  assert.equal(await IDLE.isBatterySafeToDeepCompute(lowBatteryNav), false);
  assert.equal(await IDLE.isBatterySafeToDeepCompute(chargingNav), true);

  // 2. Immediate yield on user activity
  let jobsExecuted = 0;
  let sched;
  const fakeSnap = { today: '2026-12-23', mons: [{ u: 'a', i: 25, l: 50, r: 1 }], borrowedMons: [] };
  sched = IDLE.createIdleScheduler({
    attachListeners: false,
    getSnapshot: () => fakeSnap,
    dispatchCompute: async () => {
      jobsExecuted++;
      // Simulate user touching screen right after job 1!
      sched.notifyUserActivity();
      return { ok: true, result: { warmed: true } };
    }
  });
  const finishedAll = await sched.triggerTier('brief');
  assert.equal(finishedAll, false, 'Scheduler must immediately abort remaining background jobs on user activity');
  assert.equal(jobsExecuted, 1);
  assert.equal(sched.status().yieldCount, 1);
  sched.destroy();

  // 3. Local 3-snapshot auto-backup vault (strictly 3 newest distinct snapshots, SHA-256 verified)
  const makeRaw = (n) => JSON.stringify({ trainer: { id: 'T1', since: 100, name: 'Ash' }, adv: { unlocked: n }, mons: [{ uid: 'u1', id: 25, level: n }] });
  await LOCAL_VAULT.maybeCaptureSnapshot(makeRaw(10), { force: true, now: 1000 });
  await LOCAL_VAULT.maybeCaptureSnapshot(makeRaw(20), { force: true, now: 2000 });
  await LOCAL_VAULT.maybeCaptureSnapshot(makeRaw(30), { force: true, now: 3000 });
  const r4 = await LOCAL_VAULT.maybeCaptureSnapshot(makeRaw(40), { force: true, now: 4000 });
  assert.equal(r4.snapshots.length, 3, 'Local vault must retain strictly the 3 newest snapshots');
  const exported = await LOCAL_VAULT.exportVerifiedSnapshot(r4.profileId, 1);
  assert.equal(exported.verified, true);
  assert.equal(JSON.parse(exported.raw).adv.unlocked, 40);

  // 4. Remote JSON Config MV3 safety (rejects executable keys, accepts safe data/theme tokens)
  assert.throws(() => REMOTE_CFG.sanitizeRemoteJson({ script: 'alert(1)' }), /Forbidden executable key/);
  const clean = REMOTE_CFG.sanitizeRemoteJson({
    version: '4.0.0',
    megaNext: { week: '2026-12-29', foe: 73831, zh: '原始固拉多' },
    themeTokens: { '--pcp-bg-card': '#1c2333', '--evil-url': 'url(javascript:1)' }
  });
  assert.equal(clean.themeTokens['--pcp-bg-card'], '#1c2333');
  assert.equal('--evil-url' in clean.themeTokens, false);
});

test('BatchB.5: Global Sprite Icon zero-CLS attributes, Z377 riddle fix, Single-Ownership & 3 Release Artifacts', () => {
  MON_ICON.setSpeciesMap({ 445: { n: '烈咬陆鲨' } });
  const html = MON_ICON.renderIconHtml(74451, { shiny: true, size: 28 });
  assert.match(html, /width="28" height="28"/);
  assert.match(html, /loading="lazy" decoding="async"/);
  assert.match(html, /assets\/pokemon\/shiny\/74451\.png/);
  assert.match(html, /data-fallback=".*445\.png"/, 'Mega/form sprites must include automatic base-species fallback');

  // Verify Z377 stage parsing & single-ownership duplicate guard in native-cards.js
  require('../src/content/native-cards.js');
  const NC = globalThis.PCP_NATIVE_CARDS;
  assert.deepEqual(NC.parseMapStageAttr('Z377'), { chapter: null, legend: 377 });
  assert.deepEqual(NC.parseMapStageAttr('36'), { chapter: 36, legend: null });
  assert.throws(() => NC.registerSlot('raid-hub', {}), /Duplicate slot ownership forbidden/);

  // Build & verify all 3 frozen-scope release artifacts!
  const buildReport = buildAll();
  assert.equal(buildReport.version, '4.0.0');
  assert.ok(fs.existsSync(path.join(ROOT, 'pcplanner-chrome.zip')));
  assert.ok(fs.existsSync(path.join(ROOT, 'pcplanner-firefox-android-nightly.xpi')));
  assert.ok(fs.existsSync(path.join(ROOT, 'pcplanner.user.js')));

  const gate = verifyRelease();
  assert.equal(gate.ok, true);
});

test('BatchB.6: v0.6.311 combat formulas — RAID.AURA (wa()) & LEGEND_ZONE.RAGE_TEAM (6/brought)', () => {
  const ENG = require('../src/engine/engine-core.js');
  const eng = ENG.getSharedEngine();
  assert.equal(eng.VERSION_ALIGNED, '0.6.311');
  assert.equal(eng.CONFIG.RAID.AURA, 1);
  assert.equal(eng.CONFIG.LEGEND_ZONE.AURA, 1);
  assert.equal(eng.CONFIG.LEGEND_ZONE.RAGE_TEAM, true);

  // Verify engine helpers
  assert.equal(eng.calcRageStep(6), 1);
  assert.equal(eng.calcRageStep(3), 2);
  assert.equal(eng.calcRageStep(2), 3);
  assert.equal(eng.calcRageStep(1), 6);

  const nonShinyR5 = { i: 445, l: 100, r: 5, s: 0 };
  const shinyR5 = { i: 445, l: 100, r: 5, s: 1 };
  const lentR5 = { i: 445, l: 100, r: 5, s: 0, borrowed: true, statMult: 1.15 };
  const npcR3 = { i: 149, l: 100, r: 3, s: 0, npc: true };
  const expectedR5 = Math.pow(1.15, 5); // ~2.011357

  // Raid aura: shiny own + lent + npc all count as 1; non-shiny own counts as 1.15^5
  const teamAllOne = [shinyR5, shinyR5, lentR5, lentR5, npcR3, npcR3];
  assert.equal(eng.calcBossAura(teamAllOne, { isRaid: true }), 1);
  const teamWithNonShiny = [nonShinyR5, shinyR5, lentR5, lentR5, npcR3, npcR3];
  const expectedMixed = (expectedR5 + 5) / 6;
  assert.ok(Math.abs(eng.calcBossAura(teamWithNonShiny, { isRaid: true }) - expectedMixed) < 1e-9);

  // Verify raid-boss.js buildBossSpec applies wa() ONLY to hpMult (not pwrMult) for daily_raid
  const RB = require('../src/core/solvers/raid-boss.js');
  const bloc = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/data/bloc.json'), 'utf8'));
  const data = { bloc };
  const specAllOne = RB.buildBossSpec(150, 'daily_raid', teamAllOne, data);
  const specMixed = RB.buildBossSpec(150, 'daily_raid', teamWithNonShiny, data);
  assert.equal(specAllOne.aura, 1);
  assert.ok(Math.abs(specMixed.aura - expectedMixed) < 1e-9);
  assert.ok(specMixed.bMaxHp > specAllOne.bMaxHp, 'Non-shiny own mon must inflate Daily Shiny Raid boss HP via wa()');
  assert.equal(specMixed.pwrMult, specAllOne.pwrMult, 'Daily Shiny Raid pwrMult must NOT be inflated by RAID.AURA');
});

test('BatchB.7: slimFromRaw accepts object-shaped seenShiny/seen and array-shaped dex (real-save shapes)', () => {
  const mk = (extra) => JSON.stringify({
    trainer: { id: 'T1', since: 100, name: 'Ash' },
    mons: [{ uid: 'u1', id: 25, level: 30 }, { uid: 'u2', id: 4, level: 12 }],
    ...extra
  });

  // Real owner saves store dex/seen/seenShiny as object maps keyed by species id.
  const objSnap = SLIM.slimFromRaw(mk({
    dex: { 25: { caught: 1 }, 4: { caught: 1 }, 7: { caught: 0 } },
    seen: { 25: true, 4: true, 7: true },
    seenShiny: { 6: true, 9: false, 150: true }
  }));
  assert.equal(objSnap.mons.length, 2);
  assert.deepEqual([...objSnap.dexShiny].map(Number).sort((a, b) => a - b), [6, 150], 'object-shaped seenShiny must yield only truthy shiny ids');
  const objCaught = [...objSnap.dexCaught].map(Number);
  assert.ok(objCaught.includes(25) && objCaught.includes(4), 'object-shaped seen + caught dex entries must be registered');
  assert.ok(!objCaught.includes(7), 'seen-but-not-caught species must not be counted as caught');

  // Legacy array shapes must keep working.
  const arrSnap = SLIM.slimFromRaw(mk({
    dex: [0, 0, 0, 0, { caught: 1 }, { caught: 1 }],
    seen: [25, 4],
    seenShiny: [6, 150]
  }));
  assert.deepEqual([...arrSnap.dexShiny].map(Number).sort((a, b) => a - b), [6, 150], 'array-shaped seenShiny must still work');
  const arrCaught = [...arrSnap.dexCaught].map(Number);
  assert.ok(arrCaught.includes(4) && arrCaught.includes(5) && arrCaught.includes(25), 'array-shaped dex is keyed by index');

  // Mixed: array dex with object-shaped seen/seenShiny.
  const mixSnap = SLIM.slimFromRaw(mk({ dex: [{ caught: 1 }], seen: { 25: 1 }, seenShiny: { 6: 1 } }));
  assert.deepEqual([...mixSnap.dexShiny].map(Number), [6]);
  assert.ok([...mixSnap.dexCaught].map(Number).includes(25));
});
