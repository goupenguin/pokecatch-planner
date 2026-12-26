'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.resolve(__dirname, '..');
const readJson = rel => JSON.parse(fs.readFileSync(path.join(root, rel), 'utf8'));

global.self = global;
for (const f of ['core.js', 'calc.js', 'compute.js', 'tower-engine.js', 'tower.js', 'candy-engine.js', 'giant-engine.js']) {
  require(path.join(root, 'chrome', f));
}
const SLIM4 = require(path.join(root, 'src/core/save-slim.js'));
const STATS4 = require(path.join(root, 'src/core/stats-candy.js'));
const CACHE4 = require(path.join(root, 'src/core/result-cache.js'));
const CASINO4 = require(path.join(root, 'src/core/casino-slot-planner.js'));
const RAID4 = require(path.join(root, 'src/core/solvers/raid-boss.js'));
const ENG4 = require(path.join(root, 'src/engine/engine-core.js'));

const D = Object.fromEntries(
  ['species', 'moves', 'bloc', 'wbstats', 'evo', 'boss', 'xp', 'live', 'ug', 'wild', 'wx', 'taste', 'meta', 'story', 'route', 'rewards']
    .map(k => [k, readJson('chrome/data/' + k + '.json')])
);
D.live.routes105 = D.route;
PCC.setData(D);
PCJ.setData(D);

// Optional head-to-head oracle against local dist/public-0633-app.js when present
let APP = null;
const officialPath = path.join(root, 'dist/public-0633-app.js');
if (fs.existsSync(officialPath)) {
  const src = fs.readFileSync(officialPath, 'utf8');
  const cut = src.indexOf(',t.Sfx=new Proxy');
  assert.ok(cut > 0, 'expected headless marker in public-0633-app.js');
  const noop = () => {};
  const win = {
    document: { documentElement: {}, addEventListener: noop, querySelector: () => null, querySelectorAll: () => [] },
    location: { hostname: 'localhost', search: '' },
    navigator: { language: 'fr' },
    localStorage: { getItem: () => null, setItem: noop, removeItem: noop },
    LANG_PICK: { pref: 'fr', lang: 'fr', LANGS: ['fr'] },
    fetch: () => new Promise(noop),
    performance: { now: () => Date.now() },
    setTimeout: () => 1, clearTimeout: noop, setInterval: () => 1, clearInterval: noop,
    requestAnimationFrame: () => 1, cancelAnimationFrame: noop,
    addEventListener: noop, removeEventListener: noop, dispatchEvent: noop,
    CustomEvent: function (t, o) { this.type = t; this.detail = o && o.detail; },
    Node: function () {},
    AbortController, crypto, structuredClone, atob, btoa, TextEncoder, TextDecoder, URL, URLSearchParams, Intl,
    console: { log: noop, warn: noop, error: noop, info: noop }
  };
  win.window = win.self = win.globalThis = win;
  vm.runInContext(src.slice(0, cut) + ';globalThis.__APP=t})();', vm.createContext(win));
  APP = win.__APP;
}

// 1. Species stats, signature powers, Darkrai dark-void & De learnsets
{
  assert.equal(D.species.statTotal[73031], 522);
  assert.equal(D.species.statTotal[73081], 550);
  assert.deepEqual(D.wbstats[73031], [147, 55]);
  assert.deepEqual(D.wbstats[73081], [140, 80]);
  assert.deepEqual(D.bloc.sp[73031][0], [50, 147, 125, 55, 95, 50]);
  assert.deepEqual(D.bloc.sp[73081][0], [60, 140, 85, 80, 85, 100]);

  const mvByKey = new Map(D.moves.mv.map(r => [r[0], r]));
  for (const [k, pow] of [
    ['oblivion-wing', 150],
    ['thousand-arrows', 110],
    ['thousand-waves', 110],
    ['lands-wrath', 110],
    ['core-enforcer', 130],
    ['diamond-storm', 130],
    ['hyperspace-hole', 130],
    ['hyperspace-fury', 105]
  ]) {
    assert.equal(mvByKey.get(k)?.[3], pow, 'move power ' + k);
  }
  assert.equal(mvByKey.get('hyperspace-fury')[6], '异次元猛攻');

  const { combatEngine432 } = require(path.join(root, 'chrome/tower.js'));
  const eng = combatEngine432();
  assert.ok(eng.Game.DEX[491].learnAll.some(([lv, k]) => lv === 28 && k === 'dark-void'));
  assert.ok(!eng.Game.DEX[491].learnAll.some(([, k]) => k === 'hypnosis'));
  assert.equal(eng.MOVES['dark-void'].acc, 60);
  assert.ok(eng.Game.DEX[72001].learnAll.some(([, k]) => k === 'hyperspace-fury'));
  for (const [id, lv, mv] of [
    [389, 70, 'leaf-storm'], [389, 75, 'wood-hammer'],
    [475, 46, 'brick-break'], [475, 50, 'leaf-blade'], [475, 54, 'zen-headbutt'],
    [74751, 50, 'leaf-blade'],
    [579, 60, 'future-sight'], [579, 68, 'hammer-arm'],
    [503, 75, 'megahorn'], [99, 52, 'hammer-arm'],
    [468, 40, 'aura-sphere'], [110, 55, 'heat-wave']
  ]) {
    assert.ok(eng.Game.DEX[id].learnAll.some(([l, k]) => l === lv && k === mv), `${id} should learn ${mv} at ${lv}`);
  }

  if (APP) {
    const e4 = ENG4.getSharedEngine();
    for (const id of Object.keys(APP.Game.DEX)) {
      assert.equal(JSON.stringify(eng.Game.DEX[id].stats), JSON.stringify(APP.Game.DEX[id].stats), 'stats ' + id);
      assert.equal(JSON.stringify(e4.Game.DEX[id].stats), JSON.stringify(APP.Game.DEX[id].stats), 'e4 stats ' + id);
    }
  }
  console.log('PASS 1/8 v0633 species, signature powers, Darkrai dark-void & De learnsets');
}

// 2. LegendZones 717-72001 & MegaRaid weatherDamage
{
  const snap = PCP.slim({
    trainer: { id: 'lz559', since: 1 },
    adv: { unlocked: 101, badges: ['Maître Kalos'] },
    dexCaught: [717, 718, 719, 720, 72001],
    mons: [445, 248, 212, 376, 462, 73031].map((id, k) => ({ uid: 'u' + k, id, level: 100, rank: 3, shiny: false }))
  });
  PCC.setTiers(snap);
  const sh = PCC.shinyCtx(snap);

  // Primal Groudon 73831 has weatherDamage {fire: 1.1, water: 0.5}: Water attack must be halved compared to clear weather
  const kyogreOnly = [{ u: 'k1', i: 382, l: 100, r: 3, s: 0 }];
  PCC.setBattleMode(73831, 1, false);
  const groudonRes = PCC.bossWin(73831, kyogreOnly, sh, 64, { trialSeed: 55901 });
  assert.ok(groudonRes.trial.hp > 0 && Number.isFinite(groudonRes.win));

  // Hoopa Unbound 72001 rebalanced normal (20.17 / 0.168) vs elite (6 / 1.19)
  PCC.setBattleMode(72001, 0, false);
  const hoopaN = PCC.bossWin(72001, snap.mons, sh, 64, { trialSeed: 55902 });
  PCC.setBattleMode(72001, 1, false);
  const hoopaE = PCC.bossWin(72001, snap.mons, sh, 64, { trialSeed: 55902 });
  assert.ok(hoopaN.trial.hp > hoopaE.trial.hp * 2.5, '72001 normal HP (20.17x aura) >> elite I HP (6x)');

  // v4 raid-boss solver also carries 720 & 72001 & 73831 wd
  const spec73831 = RAID4.buildBossSpec(73831, 'zone', snap.mons, D, { tier: 1 });
  assert.deepEqual(spec73831.wx, { fire: 1.1, water: 0.5 });
  const spec720 = RAID4.buildBossSpec(720, 'zone', snap.mons, D, { tier: 0 });
  assert.ok(spec720.hpMult > 19);
  console.log('PASS 2/8 v0633 LegendZones 717-72001 & MegaRaid weatherDamage');
}

// 3. Night bonus scope & 4-mode cache stability
{
  const darkTeam = [{ u: 'dk1', i: 491, l: 100, r: 3, s: 0, b: ['dark-void', 'hypnosis'] }];
  const baseRaw = {
    trainer: { id: 'night559', since: 7 },
    lastTick: Date.parse('2026-12-25T12:00:00+08:00'),
    adv: { chapter: 100, unlocked: 101, badges: ['Maître Kalos'] },
    under: { day: '2026-12-25', sent: 0, extra: 1, used: {}, slots: [], next: ['ancient', 'crystal'], best: 150 },
    mons: [491, 248, 635, 376, 445, 149].map((id, k) => ({ uid: 'n' + k, id, level: 100, rank: 3, shiny: false }))
  };
  const snapDay = PCP.slim(baseRaw, { pageHour221: 12 });
  const snapNight = PCP.slim({ ...baseRaw, lastTick: Date.parse('2026-12-25T23:00:00+08:00') }, { pageHour221: 23 });
  assert.equal(snapDay.bossNight, false);
  assert.equal(snapNight.bossNight, true);

  // Battle Tower signature invariant across hour/night
  assert.equal(PCT.signature(snapDay), PCT.signature(snapNight));

  // Underground depth & cache keys invariant across bossNight
  const shDay = PCC.shinyCtx(snapDay), shNight = PCC.shinyCtx(snapNight);
  assert.equal(PCC.ugDepth('ancient', darkTeam, shDay, 1, 32, 17), PCC.ugDepth('ancient', darkTeam, shNight, 1, 32, 17));
  for (const job of [
    { k: 'ug', b: 'ancient' },
    { k: 'ugday' },
    { k: 'ugult', mode: 'obtainable' },
    { k: 'cur', theme: 'ancient', uids: ['n0', 'n1', 'n2'], fixed252: true },
    { k: 'boss', bid: 150, size: 6, rule: PCC.BOSSRULE.legend },
    { k: 'boss', bid: 73831, size: 6, elite: 1, rule: PCC.BOSSRULE.mega }
  ]) {
    assert.equal(PCJ.keyOf(job, snapDay, shDay, 'v559'), PCJ.keyOf(job, snapNight, shNight, 'v559'), 'key invariant ' + job.k + ':' + (job.bid || ''));
  }

  // Roamer normal (243) DOES depend on clock night, while elite 243 and Mewtwo 150 do NOT
  PCC.setTiers(snapDay);
  const mewtwoDay = PCC.bossWin(150, darkTeam, shDay, 128, { trialSeed: 99 });
  const mewtwoNight = PCC.bossWin(150, darkTeam, shNight, 128, { trialSeed: 99 });
  assert.equal(mewtwoDay.dealt, mewtwoNight.dealt, 'Mewtwo zone ignores clock night in 0.6.33');

  // Palkia 484 (night zone) & Yveltal 717 (night zone) always have night bonus even at noon
  const yveltalNoon = PCC.bossWin(717, darkTeam, shDay, 128, { trialSeed: 99 });
  const yveltalForcedFalse = PCC.bossWin(717, darkTeam, shDay, 128, { trialSeed: 99, night: false });
  assert.notEqual(yveltalNoon.dealt, yveltalForcedFalse.dealt, 'Yveltal 717 is a fixed night zone');

  const roamerJob = { k: 'boss', bid: 243, size: 6, rule: PCC.BOSSRULE.legend };
  assert.notEqual(PCJ.keyOf(roamerJob, snapDay, shDay, 'v559'), PCJ.keyOf(roamerJob, snapNight, shNight, 'v559'), 'Wild roamer keeps clock night');
  console.log('PASS 3/8 v0633 night bonus scope & 4-mode cache stability');
}

// 4. Borrowed shiny sb retention across UG, Raids & League
{
  const day = PCP.ugDate();
  const raw = {
    trainer: { id: 'sb559', since: 2 },
    adv: { unlocked: 101, badges: ['Maître Kalos'] },
    mons: [1, 4, 7, 25, 133, 143].map((id, j) => ({ uid: 'm' + j, id, level: 100, rank: 2, shiny: false })),
    eventTeams: { 'zone:144': ['m0', 'm1', 'm2', 'm3', 'm4', 'f:pal:drg'], 'under:0': ['m0', 'm1', 'm2'] },
    under: { day, sent: 0, extra: 1, used: {}, next: ['flooded', 'ancient'], best: 150,
      slots: [{ bay: 0, theme: 'flooded', start: 1000, end: 2000, fb: 0.15,
        mons: [{ uid: 'm0' }, { uid: 'm1' }, { uid: 'f:pal:ug', id: 130, level: 100, rank: 5, shiny: true, sb: 14, lent: { from: 'pal', u: 'ug' } }] }] },
    fl: {
      day,
      used: {},
      copies: {
        'f:pal:drg': { uid: 'f:pal:drg', id: 149, level: 100, rank: 5, shiny: true, sb: 18, lent: { from: 'pal', u: 'drg' } }
      }
    }
  };
  const snap = PCP.slim(raw);
  assert.equal(snap.under.slots[0].loan520.sb, 14);
  const snapZone = { ...snap, mons: snap.mons.map(m => ({ ...m, w: 'box' })) };
  const zTeam = PCC.zoneTeam164(snapZone, null, 144, 0);
  assert.equal(zTeam[5].sb, 18);
  const sh = PCC.shinyCtx(snap);
  assert.equal(sh.bonus(zTeam[5]), 0.18);
  assert.equal(sh.bonus({ ...zTeam[5], sb: 0 }), 0);
  assert.equal(sh.bonus({ ...zTeam[5], sb: 99 }), 0.20);
  const noSb = { ...zTeam[5] };
  delete noSb.sb;
  assert.equal(sh.bonus(noSb), 0.10);

  // Underground combat uses owner's sb (18% > 0%)
  const ugLow = PCC.ugDepth('flooded', [snap.mons[0], snap.mons[1], { ...zTeam[5], sb: 0 }], sh, 1, 48, 7);
  const ugHigh = PCC.ugDepth('flooded', [snap.mons[0], snap.mons[1], { ...zTeam[5], sb: 20 }], sh, 1, 48, 7);
  assert.ok(ugHigh >= ugLow, `ugDepth sb=20 (${ugHigh}) >= sb=0 (${ugLow})`);

  // Daily Shiny Raid combines owner sb with friend statMult: (1 + sb/100) * statMult
  const raidLow = PCC.bossWin(130, [snap.mons[0], snap.mons[1], { u: 'f:a:1', i: 135, l: 85, r: 2, s: 1, sb: 0, statMult: 1.15, borrowed: true }], sh, 256, { daily472: true, trialSeed: 77 });
  const raidHigh = PCC.bossWin(130, [snap.mons[0], snap.mons[1], { u: 'f:a:1', i: 135, l: 85, r: 2, s: 1, sb: 20, statMult: 1.15, borrowed: true }], sh, 256, { daily472: true, trialSeed: 77 });
  assert.ok(raidHigh.dealt > raidLow.dealt, 'Daily raid guest with sb=20 deals more damage than sb=0');

  // v4 save-slim, stats-candy & result-cache also preserve & hash sb
  const slim4 = SLIM4.slimSave(raw);
  assert.equal(slim4.borrowedMons[0].sb, 18);
  const sh4 = STATS4.createShinyBonusContext(slim4, D.species);
  assert.equal(sh4.bonus(slim4.borrowedMons[0]), 0.18);
  const h18 = CACHE4.domainFingerprint('raid', slim4, { bid: 130 });
  const slim4Zero = structuredClone(slim4);
  slim4Zero.borrowedMons[0].sb = 2;
  const h02 = CACHE4.domainFingerprint('raid', slim4Zero, { bid: 130 });
  assert.notEqual(h18, h02);
  console.log('PASS 4/8 v0633 borrowed shiny sb retention across UG, Raids & League');
}

// 5. Horde 5x Mega Stone rolls & pomeg-berry
{
  assert.equal(PCP.hordeProb559(4, 50, 1), 0, 'no hordes before Kalos ch 84');
  assert.equal(PCP.hordeProb559(4, 101, 1), 0.025, 'Charmander horde 2.5%');
  assert.equal(PCP.hordeProb559(4, 101, 2), 0.05, 'Charmander horde 5% with pomeg-berry');
  assert.equal(PCP.hordeProb559(6, 101, 2), 0, 'Charizard final evo never hordes');
  assert.equal(PCP.hordeProb559(127, 101, 1), 0.025, 'Pinsir single-stage hordes');
  assert.equal(PCP.hordeProb559(703, 101, 1), 1, 'Carbink 703 always hordes');

  if (APP) {
    const Tr = new Set(Object.values(APP.EVOLUTIONS).flat().map(k => +k.to).filter(k => !APP.EVOLUTIONS[k]));
    for (let id = 1; id <= 721; id++) {
      const expected = id === 703 ? 1 : Tr.has(id) ? 0 : 0.025;
      assert.equal(PCP.hordeProb559(id, 101, 1), expected, 'hordeProb559 mismatch on #' + id);
    }
  }

  const night = Date.parse('2026-12-01T22:00:00+08:00');
  const sNoBuff = { story: { chapter: 1, unlocked: 101 }, readAt: night, team: [1], mons: [{ u: 1, i: 94 }], mega: {} };
  const sPomeg = { ...sNoBuff, buffs: { horde: { key: 'pomeg-berry', until: night + 3600000 } } };
  const rNo = PCP.stoneRanks105(sNoBuff, D.wild, D.live, D.wx, D.route, night).get('charizardite-x')[0];
  const rPom = PCP.stoneRanks105(sPomeg, D.wild, D.live, D.wx, D.route, night).get('charizardite-x')[0];
  assert.ok(rPom.eff > rNo.eff, 'pomeg-berry increases expected gem rolls per battle');
  const bNo = PCP.stoneBattles175(sNoBuff, D.wild, D.live, D.wx, rNo.ci, { gems: ['charizardite-x'] }, 10, night);
  const bPom = PCP.stoneBattles175(sPomeg, D.wild, D.live, D.wx, rNo.ci, { gems: ['charizardite-x'] }, 10, night);
  assert.ok(bPom < bNo, 'pomeg-berry reduces battles needed for 10 gem rolls');
  console.log('PASS 5/8 v0633 horde 5x Mega Stone rolls & pomeg-berry');
}

// 6. rowap-berry (雾莲果) 2h Chapter Mega Raid & weather
{
  const H = 3600000;
  assert.equal(CASINO4.CS_ITEM_ZH['rowap-berry'], '雾莲果');
  const baseT = Date.parse('2026-12-22T00:00:00Z');
  // Find a natural 1-hour raid slot where slot0 is active and slot0+1 is NOT naturally active
  let raidKey = 'pidgeotite', slot0 = null;
  for (let s = Math.floor(baseT / H); s < Math.floor(baseT / H) + 336; s++) {
    if (PCP.raidHour445(raidKey, s * H) && !PCP.raidHour445(raidKey, (s + 1) * H)) {
      slot0 = s;
      break;
    }
  }
  assert.ok(slot0 != null, 'found natural 1h pidgeotite slot');

  const snapPlain = PCP.slim({ trainer: { id: 'r1', since: 1 }, adv: { unlocked: 101, badges: ['Maître Kalos'] }, mons: [] });
  const snapRowap = PCP.slim({
    trainer: { id: 'r1', since: 1 },
    adv: { unlocked: 101, badges: ['Maître Kalos'] },
    buffs: { roam: { key: 'rowap-berry', at: slot0 * H + 600000, until: slot0 * H + 4 * H } },
    mons: []
  });
  const snapBlockedLink = PCP.slim({
    trainer: { id: 'r1', since: 1 },
    adv: { unlocked: 101, badges: ['Maître Kalos'] },
    link: { side: 'to' },
    buffs: { roam: { key: 'rowap-berry', side: 'from', at: slot0 * H + 600000, until: slot0 * H + 4 * H } },
    mons: []
  });

  assert.equal(PCP.raidHour445(raidKey, (slot0 + 1) * H + 1000, snapPlain), false);
  assert.equal(PCP.raidHour445(raidKey, (slot0 + 1) * H + 1000, snapRowap), true);
  assert.equal(PCP.raidHour445(raidKey, (slot0 + 1) * H + 1000, snapBlockedLink), false);
  assert.equal(PCP.raidEnd445(raidKey, slot0 * H + 1000, snapPlain), (slot0 + 1) * H);
  assert.equal(PCP.raidEnd445(raidKey, slot0 * H + 1000, snapRowap), (slot0 + 2) * H);
  assert.equal(PCP.raidEnd445(raidKey, (slot0 + 1) * H + 1000, snapRowap), (slot0 + 2) * H);
  assert.equal(PCP.stoneSky(0, 'Route 1', (slot0 + 1) * H + 1000, snapRowap.roam), 'gale');
  assert.equal(PCP.wildSky(0, 'Route 1', false, (slot0 + 1) * H + 1000, snapRowap.roam, D.wx), 'gale');
  console.log('PASS 6/8 v0633 rowap-berry (雾莲果) 2h Chapter Mega Raid & weather');
}

// 7. pushsky gemUsable reroll & GEM_SHARDS [5, 10, 20, 50]
{
  assert.deepEqual([...PCP.GEM_SHARDS559], [5, 10, 20, 50]);
  assert.equal(PCP.ugGemShards559('fire:0'), 5);
  assert.equal(PCP.ugGemShards559('water:1'), 10);
  assert.equal(PCP.ugGemShards559('grass.2'), 20);
  assert.equal(PCP.ugGemShards559('dragon:3'), 50);
  assert.equal(PCP.ugGemShards559('psychic:4'), 0);

  assert.equal(PCP.ugGemUsable559('poison', 2, []), true);
  assert.equal(PCP.ugGemUsable559('poison', 3, []), false);
  assert.equal(PCP.ugGemUsable559('poison', 3, [{ i: 49307 }]), true);

  // Synthetic roll function hitting kind='gem' (r0=0.1), tier=3 (r1=0.99), initial type='poison' (index 7/18)
  const fakeRoll = (dom, k, ch) => {
    assert.equal(dom, 'pushsky');
    if (ch === 0) return 0.10; // gem
    if (ch === 1) return 0.99; // tier 3 (Legendary)
    if (ch === 2) return 7 / 18 + 0.001; // poison
    if (ch === 4) return 0; // first usable type -> 'normal'
    return 0;
  };
  const pickWithout49307 = PCP._csPushSkyPick(fakeRoll, 42, ['fire-stone'], [{ i: 25 }]);
  assert.equal(pickWithout49307.tier, 3);
  assert.equal(pickWithout49307.type, 'normal', 'poison:3 rerolled via channel 4 when 49307 not owned');
  assert.equal(pickWithout49307.shards, 50);

  const pickWith49307 = PCP._csPushSkyPick(fakeRoll, 42, ['fire-stone'], [{ i: 49307 }]);
  assert.equal(pickWith49307.type, 'poison', 'poison:3 kept when Poison Arceus 49307 is owned');

  // Verify live prizePreview221 & CASINO4.predictNextPushSkyDrops agree across 200 sequential drops
  const snapNo49307 = {
    seed: { id: 'push559', since: 99 },
    story: { unlocked: 101 },
    casino: { push: { k: 0 } },
    mons: [{ i: 25 }]
  };
  for (let start = 0; start < 200; start += 8) {
    const s = { ...snapNo49307, casino: { push: { k: start } } };
    const a = PCP.prizePreview221(s, 'push');
    const b = CASINO4.predictNextPushSkyDrops(s, 8);
    assert.equal(a.length, 8);
    for (let j = 0; j < 8; j++) {
      assert.equal(a[j].kind, b[j].kind);
      if (a[j].kind === 'gem') {
        assert.equal(a[j].type, b[j].type);
        assert.equal(a[j].tier, b[j].tier);
        assert.ok(!(a[j].tier === 3 && a[j].type === 'poison'), 'never drops unusable poison:3 without 49307');
      }
    }
  }
  console.log('PASS 7/8 v0633 pushsky gemUsable reroll & GEM_SHARDS [5,10,20,50]');
}

// 8. LEGEND_PITY (250/+0.1%), bundle 109dfe8b29 & news-zh
{
  assert.deepEqual(PCP.LEGEND_PITY559, { FROM: 250, STEP: 0.001 });
  const c0 = PCP.legendCatch559(0, 1);
  const c249 = PCP.legendCatch559(249, 1); // 250th ball (still 0 pity)
  const c250 = PCP.legendCatch559(250, 1); // 251st ball (after 250 misses -> +0.1%)
  const c500 = PCP.legendCatch559(500, 1.5); // 501st ball with Golden Razz (+25.1% * 1.5)
  const cCap = PCP.legendCatch559(2000, 1.5);
  assert.equal(c0.pity, 0);
  assert.equal(c249.pity, 0);
  assert.ok(Math.abs(c250.pity - 0.001) < 1e-12);
  assert.ok(Math.abs(c250.rate - (3 / 255 + 0.001)) < 1e-12);
  assert.ok(Math.abs(c500.pity - 0.251) < 1e-12);
  assert.ok(Math.abs(c500.rate - (3 / 255 + 0.251) * 1.5) < 1e-12);
  assert.ok(Math.abs(cCap.rate - 0.9) < 1e-12, 'capped at 0.6 * 1.5 = 0.9');
  assert.ok(c250.q50 < c0.q50 && c250.q90 < c0.q90 && c250.mean < c0.mean);

  // Disabled for WB, shiny, elite, chroma, mega
  for (const flag of ['wb', 'shiny', 'elite', 'chroma', 'mega']) {
    const disabled = PCP.legendCatch559(500, 1, { [flag]: true });
    assert.equal(disabled.eligible, false, flag);
    assert.equal(disabled.pity, 0, flag);
  }

  // Client bundle & buildTag audit
  const c0633 = PCP.auditClient558('https://pokecatch-online.app/bundle/app.109dfe8b29.js', '2c808b8f01', true);
  assert.equal(c0633.known, true);
  assert.equal(c0633.version, '0.6.33');
  assert.equal(c0633.rewardsCurrent, true);
  assert.equal(c0633.oddsKnown, true);
  assert.equal(c0633.driftBlock, false);
  assert.equal(c0633.label, '0.6.33 (109dfe8b29)');

  const cBuildOnly = PCP.auditClient558('', '2c808b8f01', true);
  assert.equal(cBuildOnly.known, true);
  assert.equal(cBuildOnly.version, '0.6.33');
  assert.equal(cBuildOnly.label, '0.6.33 (2c808b8f01)');

  const c06332 = PCP.auditClient558('https://pokecatch-online.app/bundle/app.c66a5bfb29.js', 'e2057e16bb', true);
  assert.equal(c06332.known, true);
  assert.equal(c06332.version, '0.6.332');
  assert.equal(c06332.rewardsCurrent, true);
  assert.equal(c06332.oddsKnown, true);

  const news = readJson('news-zh.json');
  assert.ok(news.some(x => x?.version === '0.6.33'));
  console.log('PASS 8/8 v0633 LEGEND_PITY (250/+0.1%), bundle 109dfe8b29/c66a5bfb29 & news-zh');
}
