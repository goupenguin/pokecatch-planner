'use strict';
// #89. Synthetic teams only. Run with node tests/skill496.test.cjs [previous archive].
// Supply PCP_BUNDLE496 to additionally check the public 0.6.32 rule references.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const vm=require('node:vm'),{execFileSync}=require('node:child_process');
const repo=path.resolve(__dirname,'..');
const read=rel=>fs.readFileSync(path.join(repo,'chrome',rel),'utf8');
const prior=rel=>process.argv[2]?fs.readFileSync(path.join(process.argv[2],'chrome',rel),'utf8'):
  execFileSync('git',['-C',repo,'show','cca80ec:chrome/'+rel],{encoding:'utf8',maxBuffer:32<<20});
const baseCalc=prior('calc.js'),patchedCalc=read('calc.js'),coreSrc=read('core.js'),computeSrc=read('compute.js');
const data=Object.fromEntries(['species','boss','xp','taste','evo','live','bloc','moves','ug'].map(n=>[n,JSON.parse(read('data/'+n+'.json'))]));
function createRuntime(calcSource) {
  const ctx = {
    console, Math, Date, JSON, Object, Array, Map, Set, WeakMap,
    Number, String, Boolean, RegExp, Error, TypeError, RangeError,
    Int32Array, Uint8Array, Uint16Array, Float64Array, Float32Array,
    structuredClone, performance, parseInt, parseFloat, isNaN, isFinite
  };
  ctx.global = ctx;
  ctx.globalThis = ctx;
  ctx.self = ctx;
  for (const source of [coreSrc, calcSource, computeSrc])
    vm.compileFunction(source, ['globalThis','self','PCP','PCC','PCP_NAMES'])(ctx,ctx,ctx.PCP,ctx.PCC,ctx.PCP_NAMES);
  const d = structuredClone(data);
  ctx.PCC.validateCombat(d);
  ctx.PCJ.setData(d);
  return { PCC: ctx.PCC, PCP: ctx.PCP, PCJ: ctx.PCJ, data: d };
}

const rt = createRuntime(patchedCalc);
const refRt = createRuntime(baseCalc);
const { PCC, PCP, PCJ } = rt;

const LZT = JSON.parse(baseCalc.match(/const LZT=(\{.*?\});/)[1]);
const SEEDS = [7353323, 9713291];
const sh0 = { bonus: m => m.bonus || 0 };
const tStart = performance.now();
const norm = v => JSON.parse(JSON.stringify(v));

function replayWith(runtime, bid, team, spec, optExtra = null) {
  const C = runtime.PCC;
  const ctx = { night: !!spec.night, weather: { [bid]: spec.weather }, bonus: m => m.bonus || 0 };
  const z = LZT[+bid];
  const isDaily = !z;
  const baseOpt = optExtra ?? (isDaily ? { daily472: true } : null);
  C.setTiers(null);
  if (spec.mode?.tier) {
    assert(C.setBattleMode(bid, spec.mode.tier, !!spec.mode.chroma));
  }
  const streams = SEEDS.map(trialSeed => {
    const r = C.bossWin(bid, team, ctx, 2000, baseOpt ? { ...baseOpt, trialSeed } : { trialSeed });
    assert.equal(r.trial?.n, 2000, `replay incomplete for bid=${bid}`);
    assert(!r.invalid, `replay invalid for bid=${bid}`);
    return r.win;
  });
  return { streams, win: (streams[0] + streams[1]) / 2, n: 4000 };
}

function isGuestFor(m, i, isDaily) {
  return !!(m?.npc || m?.borrowed || m?.lent || m?.bot || /^(?:f:|f-|rl-|npc\d*:)/.test(String(m?.u ?? '')) || isDaily && i >= 2);
}

function verifyAudit(spec, label) {
  const before = structuredClone(spec);
  const beforeTierKey = PCC.tierKey();
  const r = PCC.skillAudit(spec);
  assert.deepEqual(spec, before, `${label}: mutated input spec`);
  assert.equal(PCC.tierKey(), beforeTierKey, `${label}: leaked ZMODE tierKey`);

  const id = +spec.bid;
  const isDaily = !LZT[id];
  const applied = structuredClone(spec.team);
  for (const { i, key, enable, name } of r.changes) {
    const m = applied[i];
    assert(!isGuestFor(m, i, isDaily), `${label}: unauthorized change on guest slot ${i}`);
    assert.notEqual(m.i, 132, `${label}: unauthorized change on Ditto slot ${i}`);
    const moves = PCP.plan98(m).moves;
    assert(moves.some(x => x.key === key && x.name === name), `${label}: unknown move ${key}`);
    assert.equal((m.b || []).includes(key), enable, `${label}: toggle mismatch on ${key}`);
    m.b = enable ? (m.b || []).filter(x => x !== key) : (m.b || []).concat(key);
    assert(
      data.moves.learn[m.i].some((ix, j, a) => j % 2 && a[j - 1] <= m.l && !data.moves.mv[ix][5] && !m.b.includes(data.moves.mv[ix][0])),
      `${label}: lost all usable damage moves on slot ${i}`
    );
  }
  const openTeam = spec.team.map((m, i) => isGuestFor(m, i, isDaily) || m.i === 132 ? m : { ...m, b: [] });
  const genTeam = spec.team.map((m, i) => isGuestFor(m, i, isDaily) || m.i === 132 ? m : { ...m, b: PCP.plan98(m).target });
  // Only replay non-time-locked or T0 with raw replayWith (time-locked elite verified separately in Suite 2)
  assert.equal(r.search.n, 4000, `${label}: search n`);
  assert.equal(r.from, r.current.win, `${label}: from != current.win`);
  assert.equal(r.to, r.best.win, `${label}: to != best.win`);
  if (r.changes.length) {
    assert(r.to - r.from >= 0.02 - 1e-12, `${label}: gain below 2pp gate`);
    assert(r.best.streams.every((v, k) => v > r.current.streams[k]), `${label}: not improved on both streams`);
  } else {
    assert.equal(r.from, r.to, `${label}: no changes yet from != to`);
  }
  assert(r.checked <= 100 && r.simulated <= r.checked, `${label}: search budget`);
  return { r, applied, openTeam, genTeam };
}

// =========================================================================
// SUITE 1: Unauthorized Move Bans (禁招越权)
// =========================================================================
let suite1 = 0;

// 1a. Daily Raid with NPC & borrowed slots (moves482 GAP-2)
{
  const npcTeam = [
    { i: 382, u: '0', l: 45, r: 0, s: false, bonus: 0, b: ['water-pulse'] },
    { i: 254, u: '1', l: 45, r: 0, s: false, bonus: 0, b: [] },
    { i: 71,  u: '2', l: 45, r: 0, s: false, bonus: 0, npc: true, b: ['stun-spore', 'razor-leaf'] },
    { i: 465, u: '3', l: 45, r: 0, s: false, bonus: 0, borrowed: true, b: ['sleep-powder'] },
    { i: 598, u: '4', l: 45, r: 0, s: false, bonus: 0, bot: true, b: ['power-whip'] },
    { i: 470, u: '5', l: 45, r: 0, s: false, bonus: 0, lent: true, b: ['leaf-blade'] }
  ];
  const { r, openTeam, genTeam, applied } = verifyAudit(
    { team: npcTeam, bid: 75, status93: true, moves440: true, mode: null },
    'daily-npc-status93'
  );
  assert(r.changes.every(c => c.i < 2), 'daily npc/borrowed/bot/lent slots must never change');
  assert.deepEqual(norm(r.current), norm(replayWith(rt, 75, npcTeam, { mode: null })));
  assert.deepEqual(norm(r.open), norm(replayWith(rt, 75, openTeam, { mode: null })));
  assert.deepEqual(norm(r.general), norm(replayWith(rt, 75, genTeam, { mode: null })));
  assert.deepEqual(norm(r.best), norm(replayWith(rt, 75, applied, { mode: null })));
  // Verify count only covers owned slots 0..1 (not 2..5)
  const onlyOwn = PCC.skillAudit({ team: npcTeam.slice(0, 2), bid: 75, status93: true, moves440: true, mode: null });
  assert.equal(r.count, onlyOwn.count, 'guest slots must contribute 0 choices');
  suite1++;

  // Non-saturated Daily Raid: owned slot 0 has mis-banned main attack AND NPC slot 2 has mis-banned main attack.
  // skillAudit MUST restore slot 0 (owned) and MUST NOT touch slot 2 (npc)!
  const midDaily = [
    { i: 382, u: '0', l: 60, r: 0, s: false, bonus: 0, b: ['water-spout', 'hydro-pump', 'origin-pulse', 'aqua-tail'] },
    { i: 254, u: '1', l: 60, r: 0, s: false, bonus: 0, b: [] },
    { i: 71,  u: '2', l: 60, r: 0, s: false, bonus: 0, npc: true, b: ['leaf-blade', 'power-whip', 'razor-leaf', 'stun-spore'] },
    { i: 465, u: '3', l: 60, r: 0, s: false, bonus: 0, borrowed: true, b: ['power-whip'] },
    { i: 598, u: '4', l: 60, r: 0, s: false, bonus: 0, bot: true, b: ['power-whip'] },
    { i: 470, u: '5', l: 60, r: 0, s: false, bonus: 0, lent: true, b: ['leaf-blade'] }
  ];
  const midRes = verifyAudit({ team: midDaily, bid: 75, status93: true, moves440: true, mode: null }, 'daily-mid-causal');
  assert(midRes.r.changes.every(c => c.i < 2), 'mid-daily must never touch guest slots');
  assert.deepEqual(norm(midRes.r.current), norm(replayWith(rt, 75, midDaily, { mode: null })));
  assert.deepEqual(norm(midRes.r.open), norm(replayWith(rt, 75, midRes.openTeam, { mode: null })));
  assert.deepEqual(norm(midRes.r.best), norm(replayWith(rt, 75, midRes.applied, { mode: null })));
  suite1++;

  // Same team in non-status93 single-switch mode
  const single = PCC.skillAudit({ team: npcTeam, bid: 75, mode: null });
  assert(single.changes.every(c => c.i < 2), 'non-status93 daily must not touch guest slots');
  suite1++;
}

// 1b. Daily Raid with 6 plain slots (no npc/borrowed flags): slots >= 2 are ALWAYS allies (CONFIG.RAID.MINE=2)
{
  const plainDaily = [
    { i: 382, u: '0', l: 50, r: 0, s: false, bonus: 0, b: [] },
    { i: 71,  u: '1', l: 50, r: 0, s: false, bonus: 0, b: [] },
    { i: 465, u: '2', l: 50, r: 0, s: false, bonus: 0, b: ['power-whip'] },
    { i: 598, u: '3', l: 50, r: 0, s: false, bonus: 0, b: ['gyro-ball'] },
    { i: 470, u: '4', l: 50, r: 0, s: false, bonus: 0, b: ['leaf-blade'] },
    { i: 254, u: '5', l: 50, r: 0, s: false, bonus: 0, b: ['leaf-blade'] }
  ];
  const { r } = verifyAudit({ team: plainDaily, bid: 75, status93: true, moves440: true, mode: null }, 'daily-mine2');
  assert(r.changes.every(c => c.i < 2), 'daily raid slots >= 2 must never be edited');
  const only2 = PCC.skillAudit({ team: plainDaily.slice(0, 2), bid: 75, status93: true, moves440: true, mode: null });
  assert.equal(r.count, only2.count, 'daily raid slots >= 2 must produce 0 choices');
  suite1++;
}

// 1c. Mega Raid / Elite with borrowed, lent, bot, f:/f-/rl-/npc472: friend slots
// Slot 2 (71 Victreebel) normally gives +30pp when banning stun-spore vs 73821 Primal Kyogre Chroma!
// When marked borrowed / lent / f: / f- / rl- / npc472:, skillAudit MUST NOT touch slot 2!
{
  const baseIds = [644, 74601, 71, 465, 598, 470];
  const mk = patchSlot2 => baseIds.map((i, u) => ({
    i, u: String(u), l: 100, r: 5, s: true, bonus: 0.14, b: [], ...(u === 2 ? patchSlot2 : {})
  }));
  // Control: owned slot 2 DOES ban stun-spore
  const owned = verifyAudit({ team: mk({}), bid: 73821, status93: true, moves440: true, mode: { tier: 5, chroma: true } }, 'mega-owned-slot2');
  assert(owned.r.changes.some(c => c.i === 2 && c.key === 'stun-spore' && !c.enable), 'control: owned slot 2 should ban stun-spore');

  for (const [tag, patch] of [
    ['borrowed', { borrowed: true }],
    ['lent', { lent: true }],
    ['bot', { bot: true }],
    ['npc', { npc: true }],
    ['uid-f:', { u: 'f:friend1' }],
    ['uid-f-', { u: 'f-friend1-0' }],
    ['uid-rl-', { u: 'rl-f-1-0' }],
    ['uid-npc472:', { u: 'npc472:0' }]
  ]) {
    const team = mk(patch);
    const res = verifyAudit({ team, bid: 73821, status93: true, moves440: true, mode: { tier: 5, chroma: true } }, 'mega-guest-' + tag);
    assert(!res.r.changes.some(c => c.i === 2), `${tag}: must never change guest slot 2`);
    assert(res.r.count < owned.r.count, `${tag}: guest slot must not add choices`);
    // Also verify single-switch non-status93 branch
    const single = PCC.skillAudit({ team, bid: 73821, mode: { tier: 5, chroma: true } });
    assert(!single.changes.some(c => c.i === 2), `${tag}: non-status93 must never change guest slot 2`);
    suite1++;
  }

  // All-guest team: returns 0 choices, 0 changes, no throw
  const allGuests = baseIds.map((i, u) => ({ i, u: 'f:' + u, l: 100, r: 5, s: true, bonus: 0.14, borrowed: true, b: [] }));
  const ag = verifyAudit({ team: allGuests, bid: 73821, status93: true, moves440: true, mode: { tier: 5, chroma: true } }, 'all-guest');
  assert.equal(ag.r.count, 0);
  assert.equal(ag.r.changes.length, 0);
  assert.equal(ag.r.from, ag.r.to);
  suite1++;
}

// 1d. Underground (biome) with borrowed/lent friend slot
{
  const ugTeam = [
    { i: 254, u: '0', l: 100, r: 5, s: false, bonus: 0, b: [] },
    { i: 71,  u: '1', l: 100, r: 5, s: false, bonus: 0, borrowed: true, b: ['power-whip'] },
    { i: 382, u: 'f:2', l: 100, r: 5, s: false, bonus: 0, b: ['water-spout'] }
  ];
  const ugRes = PCC.skillAudit({ team: ugTeam, biome: 'flooded', start: 1, limit: 721 });
  assert(ugRes.changes.every(c => c.i === 0), 'underground must not recommend changes for borrowed/f: slots');
  const ugSolo = PCC.skillAudit({ team: [ugTeam[0]], biome: 'flooded', start: 1, limit: 721 });
  assert.equal(ugRes.count, ugSolo.count, 'underground guest slots must produce 0 tests');
  suite1++;
}

// 1e. Ditto (132), blacklisted moves (focus-punch on 534), single damage move, unlearned moves
{
  // Ditto in team must not crash or generate choices
  const dittoTeam = [
    { i: 132, u: '0', l: 100, r: 5, s: false, bonus: 0, b: [] },
    { i: 534, u: '1', l: 100, r: 5, s: false, bonus: 0, b: ['focus-punch'] },
    { i: 620, u: '2', l: 100, r: 5, s: false, bonus: 0, b: [] },
    { i: 475, u: '3', l: 100, r: 5, s: false, bonus: 0, b: [] },
    { i: 214, u: '4', l: 100, r: 5, s: false, bonus: 0, b: [] },
    { i: 448, u: '5', l: 100, r: 5, s: false, bonus: 0, b: [] }
  ];
  const dr = verifyAudit({ team: dittoTeam, bid: 483, status93: true, moves440: true, mode: { tier: 5, chroma: false } }, 'ditto-blacklist');
  assert(!dr.r.changes.some(c => c.i === 0), 'Ditto must never get move changes');
  assert(!dr.r.changes.some(c => c.key === 'focus-punch'), 'blacklisted focus-punch must never be toggled');
  // Non-status93 with Ditto + blacklisted move
  const ds = PCC.skillAudit({ team: dittoTeam, bid: 483, mode: { tier: 5, chroma: false } });
  assert(!ds.changes.some(c => c.i === 0), 'non-status93 Ditto must never get move changes');
  suite1++;

  // Single usable damage move mon (Lv 1 Bulbasaur only knows tackle) must never ban its sole damage move
  const lowTeam = [
    { i: 1, u: '0', l: 1, r: 0, s: false, bonus: 0, b: [] },
    { i: 644, u: '1', l: 100, r: 5, s: true, bonus: 0.14, b: [] }
  ];
  const lr = verifyAudit({ team: lowTeam, bid: 382, status93: true, moves440: true, mode: null }, 'single-dmg-move');
  assert(!lr.r.changes.some(c => c.i === 0), 'sole damage move must never be banned');
  suite1++;
}

// =========================================================================
// SUITE 2: Context Cross-Contamination & State Isolation (上下文串用)
// =========================================================================
let suite2 = 0;

// 2a. ZMODE / panelTiers / ZMODE_SIG restored on success, on error, and untouched by ug
{
  const snap = {
    seed: 'skill496',
    dexCaught: [150, 382, 488, 483],
    elite: { 150: { r: { t: 2 } }, 382: { r: { t: 4 } }, 488: { r: { t: 5 } } }
  };
  PCC.ensureTiers(snap);
  PCC.setBattleMode(150, 3, false); // sets active: true on 150
  const keyBefore = PCC.tierKey();
  const z150Before = PCC.zoneInfo(150);
  const z382Before = PCC.zoneInfo(382);
  const z488Before = PCC.zoneInfo(488);
  const z73821Before = PCC.zoneInfo(73821);
  assert.equal(z150Before.tier, 3);
  assert.equal(z150Before.active, true);

  const t150 = [248, 70941, 609, 442, 477, 354].map((i, u) => ({ i, u: String(u), l: 100, r: 5, s: false, bonus: 0, b: [] }));
  const w150Before = PCC.bossWin(150, t150, { night: true, bonus: () => 0 }, 500, { trialSeed: 12345 });

  // Run skillAudit on a DIFFERENT boss/tier (73821 T5 Chroma)
  const tKyogre = [644, 74601, 598, 470, 254, 389].map((i, u) => ({ i, u: String(u), l: 100, r: 5, s: true, bonus: 0.14, b: [] }));
  PCC.skillAudit({ team: tKyogre, bid: 73821, status93: true, moves440: true, mode: { tier: 5, chroma: true } });

  assert.equal(PCC.tierKey(), keyBefore, 'tierKey mutated after successful skillAudit');
  assert.deepEqual(PCC.zoneInfo(150), z150Before, 'zoneInfo(150) mutated after skillAudit');
  assert.deepEqual(PCC.zoneInfo(382), z382Before, 'zoneInfo(382) mutated after skillAudit');
  assert.deepEqual(PCC.zoneInfo(488), z488Before, 'zoneInfo(488) mutated after skillAudit');
  assert.deepEqual(PCC.zoneInfo(73821), z73821Before, 'zoneInfo(73821) mutated after skillAudit');
  const w150After = PCC.bossWin(150, t150, { night: true, bonus: () => 0 }, 500, { trialSeed: 12345 });
  assert.deepEqual(w150After, w150Before, 'bossWin(150) shifted after unrelated skillAudit');
  suite2++;

  // Also test restoration when skillAudit THROWS (invalid mode, illegal team, mocked error)
  assert.throws(() => PCC.skillAudit({ team: tKyogre, bid: 64901, status93: true, moves440: true, mode: { tier: 5, chroma: false } }), /难度未知/);
  assert.throws(() => PCC.skillAudit({ team: [tKyogre[0], { ...tKyogre[0], u: 'x' }], bid: 73821, status93: true, moves440: true, mode: { tier: 5, chroma: true } }));
  assert.equal(PCC.tierKey(), keyBefore, 'tierKey mutated after throwing skillAudit');
  assert.deepEqual(PCC.zoneInfo(150), z150Before, 'zoneInfo(150) mutated after throwing skillAudit');
  assert.deepEqual(PCC.zoneInfo(73821), z73821Before, 'zoneInfo(73821) mutated after throwing skillAudit');
  suite2++;

  // Underground skillAudit leaves ZMODE completely untouched
  PCC.skillAudit({ team: tKyogre.slice(0, 3), biome: 'flooded', start: 1, limit: 721 });
  assert.equal(PCC.tierKey(), keyBefore, 'tierKey mutated after ug skillAudit');
  assert.deepEqual(PCC.zoneInfo(150), z150Before, 'zoneInfo(150) mutated after ug skillAudit');
  suite2++;
}

// 2b. Zone Day/Night lock preserved at Elite/Chroma tiers (GAP-1 / public478-app.js i(ha) & eliteOpen)
{
  const gTeam = [70941, 609, 429, 477, 442, 354].map((i, u) => ({ i, u: String(u), l: 100, r: 5, s: true, bonus: 0.14, b: [] }));
  const nightZones = [484, 488, 491, 492, 644, 64801, 717];
  const dayZones = [483, 643, 648, 716, 49201];

  for (const bid of nightZones) {
    const r0D = PCC.skillAudit({ team: gTeam, bid, status93: true, moves440: true, night: false, mode: null });
    const r0N = PCC.skillAudit({ team: gTeam, bid, status93: true, moves440: true, night: true, mode: null });
    const r1D = PCC.skillAudit({ team: gTeam, bid, status93: true, moves440: true, night: false, mode: { tier: 1, chroma: false } });
    const r1N = PCC.skillAudit({ team: gTeam, bid, status93: true, moves440: true, night: true, mode: { tier: 1, chroma: false } });
    assert.equal(r0D.open.win, r0N.open.win, `night-zone ${bid} T0 must lock night`);
    assert.equal(r1D.open.win, r1N.open.win, `night-zone ${bid} T1 must lock night`);
    // Verify it actually simulated at NIGHT (not day!) by comparing with unpatched setBattleMode + night:true
    assert.deepEqual(norm(r1D.open), norm(replayWith(refRt, bid, gTeam, { night: true, mode: { tier: 1, chroma: false } })), `night-zone ${bid} T1 must use night=true`);
    suite2++;
  }
  for (const bid of dayZones) {
    const r0D = PCC.skillAudit({ team: gTeam, bid, status93: true, moves440: true, night: false, mode: null });
    const r0N = PCC.skillAudit({ team: gTeam, bid, status93: true, moves440: true, night: true, mode: null });
    const r1D = PCC.skillAudit({ team: gTeam, bid, status93: true, moves440: true, night: false, mode: { tier: 1, chroma: false } });
    const r1N = PCC.skillAudit({ team: gTeam, bid, status93: true, moves440: true, night: true, mode: { tier: 1, chroma: false } });
    assert.equal(r0D.open.win, r0N.open.win, `day-zone ${bid} T0 must lock day`);
    assert.equal(r1D.open.win, r1N.open.win, `day-zone ${bid} T1 must lock day`);
    // Verify it actually simulated at DAY (not night!) by comparing with unpatched setBattleMode + night:false
    assert.deepEqual(norm(r1N.open), norm(replayWith(refRt, bid, gTeam, { night: false, mode: { tier: 1, chroma: false } })), `day-zone ${bid} T1 must use night=false`);
    suite2++;
  }
  // Open-time zone (150 Mewtwo) at T1 STILL respects spec.night!
  const openD = PCC.skillAudit({ team: gTeam, bid: 150, status93: true, moves440: true, night: false, mode: { tier: 1, chroma: false } });
  const openN = PCC.skillAudit({ team: gTeam, bid: 150, status93: true, moves440: true, night: true, mode: { tier: 1, chroma: false } });
  assert.notEqual(openD.open.win, openN.open.win, 'open-time zone 150 T1 must respect spec.night');
  assert.deepEqual(norm(openD.open), norm(replayWith(refRt, 150, gTeam, { night: false, mode: { tier: 1, chroma: false } })));
  assert.deepEqual(norm(openN.open), norm(replayWith(refRt, 150, gTeam, { night: true, mode: { tier: 1, chroma: false } })));
  suite2++;

  // 2c. Other entrypoints' battle semantics UNCHANGED:
  // Direct setBattleMode(488, 1, false) still sets active=true and matches unpatched 4.0.72 bit-for-bit!
  PCC.setTiers(null); refRt.PCC.setTiers(null);
  assert(PCC.setBattleMode(488, 1, false));
  assert(refRt.PCC.setBattleMode(488, 1, false));
  assert.equal(PCC.zoneInfo(488).active, true, 'direct setBattleMode must keep active=true semantics');
  const pDay = PCC.bossWin(488, gTeam, { night: false, bonus: m => m.bonus }, 2000, { trialSeed: 7353323 });
  const rDay = refRt.PCC.bossWin(488, gTeam, { night: false, bonus: m => m.bonus }, 2000, { trialSeed: 7353323 });
  const pNight = PCC.bossWin(488, gTeam, { night: true, bonus: m => m.bonus }, 2000, { trialSeed: 7353323 });
  const rNight = refRt.PCC.bossWin(488, gTeam, { night: true, bonus: m => m.bonus }, 2000, { trialSeed: 7353323 });
  for(const [kind,actual,reference] of [['day',pDay,rDay],['night',pNight,rNight]]){
    const result=norm(actual),steps=result.trial.meanWinSteps;
    assert.ok(Number.isFinite(steps)&&steps>0,'winning steps for '+kind);
    assert.ok(Math.abs(steps*result.trial.wins-Math.round(steps*result.trial.wins))<1e-8);
    // 4.0.72 has no action count. All pre-existing fields still match exactly.
    delete result.trial.meanWinSteps;
    assert.deepEqual(result,norm(reference),'patched bossWin(488, '+kind+') diverged from 4.0.72');
  }
  assert.notEqual(pDay.win, pNight.win, 'direct setBattleMode active override must remain intact for live-battle callers');
  PCC.setTiers(null); refRt.PCC.setTiers(null);
  suite2++;
}

// =========================================================================
// SUITE 3: Clearly Wrong Gameplay Rules (明确错误的玩法规则)
// =========================================================================
let suite3 = 0;

// 3a. Genesect drive forms (64901..64904, noElite:true) allow normal and T5 chroma only
{
  const fireTeam = [250, 6, 609, 59, 136, 38].map((i, u) => ({ i, u: String(u), l: 100, r: 5, s: false, bonus: 0, b: [] }));
  for (const bid of [64901, 64902, 64903, 64904]) {
    for (const badMode of [
      { tier: 1, chroma: false },
      { tier: 5, chroma: false },
      { tier: 4, chroma: true },
      { tier: 0, chroma: true }
    ]) {
      assert.throws(
        () => PCC.skillAudit({ team: fireTeam, bid, status93: true, moves440: true, mode: badMode }),
        /难度未知/,
        `Genesect ${bid} must reject ${JSON.stringify(badMode)}`
      );
    }
    const ok = verifyAudit({ team: fireTeam, bid, status93: true, moves440: true, mode: null }, `genesect-normal-${bid}`);
    assert.deepEqual(norm(ok.r.open), norm(replayWith(rt, bid, fireTeam, { mode: null })));
    const ok0 = verifyAudit({ team: fireTeam, bid, status93: true, moves440: true, mode: { tier: 0, chroma: false } }, `genesect-t0-${bid}`);
    assert.deepEqual(norm(ok0.r.open), norm(ok.r.open));
    suite3++;
  }
}

// 3b. World Boss (493) & Mega Chapters (mc) allow normal and T5 chroma only
{
  const wbTeam = [534, 620, 475, 214, 448, 68].map((i, u) => ({ i, u: String(u), l: 100, r: 5, s: false, bonus: 0, b: [] }));
  for (const bid of [493, 70801, 74601]) {
    for (const badMode of [{ tier: 1, chroma: false }, { tier: 5, chroma: true }, { tier: 0, chroma: true }]) {
      assert.throws(
        () => PCC.skillAudit({ team: wbTeam, bid, status93: true, moves440: true, mode: badMode }),
        /难度未知/,
        `bid ${bid} must reject ${JSON.stringify(badMode)}`
      );
    }
    const ok = verifyAudit({ team: wbTeam, bid, status93: true, moves440: true, mode: null }, `normal-${bid}`);
    assert.deepEqual(norm(ok.r.open), norm(replayWith(rt, bid, wbTeam, { mode: null })));
    suite3++;
  }
}

// 3c. Daily Raid enforces daily472 team legality (max 1 legend, max 1 mega) & rejects elite/chroma
{
  const sixLegends = [150, 384, 382, 383, 644, 643].map((i, u) => ({ i, u: String(u), l: 100, r: 5, s: false, bonus: 0, b: [] }));
  assert.throws(
    () => PCC.skillAudit({ team: sixLegends, bid: 75, status93: true, moves440: true, mode: null }),
    /战斗复核未完成/,
    'Daily Raid 75 must reject 6 legends via daily472'
  );
  assert.throws(
    () => PCC.skillAudit({ team: sixLegends, bid: 75, mode: null }),
    /战斗不可用/,
    'non-status93 Daily Raid 75 must reject 6 legends via daily472'
  );
  // 2 owned legends + 4 NPCs also illegal under C.BOSSRULE.daily (maxLeg:1)
  const twoOwnLegends = [
    { i: 382, u: '0', l: 100, r: 5, s: false, bonus: 0, b: [] },
    { i: 150, u: '1', l: 100, r: 5, s: false, bonus: 0, b: [] },
    { i: 71,  u: '2', l: 100, r: 5, s: false, bonus: 0, npc: true, b: [] },
    { i: 465, u: '3', l: 100, r: 5, s: false, bonus: 0, npc: true, b: [] },
    { i: 598, u: '4', l: 100, r: 5, s: false, bonus: 0, npc: true, b: [] },
    { i: 470, u: '5', l: 100, r: 5, s: false, bonus: 0, npc: true, b: [] }
  ];
  assert.throws(
    () => PCC.skillAudit({ team: twoOwnLegends, bid: 75, status93: true, moves440: true, mode: null }),
    /战斗复核未完成/,
    'Daily Raid 75 must reject 2 owned legends'
  );
  // Daily Raid rejects elite/chroma mode
  const legalDaily = [382, 71, 465, 598, 470, 254].map((i, u) => ({ i, u: String(u), l: 50, r: 0, s: false, bonus: 0, b: [] }));
  assert.throws(
    () => PCC.skillAudit({ team: legalDaily, bid: 75, status93: true, moves440: true, mode: { tier: 1, chroma: false } }),
    /难度未知/
  );
  // LZT boss with daily472:true rejected
  assert.throws(
    () => PCC.skillAudit({ team: legalDaily, bid: 382, daily472: true, status93: true, moves440: true, mode: null }),
    /模型不可用/
  );
  suite3++;
}

// 3d. Pokéblock (bloc) bosses rejected without daily472, non-boss/excluded IDs rejected
{
  const team6 = [534, 620, 475, 214, 448, 68].map((i, u) => ({ i, u: String(u), l: 100, r: 5, s: false, bonus: 0, b: [] }));
  const blocIds = data.boss.bosses.filter(id => data.boss.kind[id] === 'bloc');
  assert.equal(blocIds.length, 16);
  for (const bid of blocIds) {
    assert.throws(
      () => PCC.skillAudit({ team: team6, bid, status93: true, moves440: true, mode: null }),
      /模型不可用/,
      `bloc boss ${bid} must be rejected without daily472`
    );
  }
  // Eligible regional species (e.g. 297 Hariyama) CAN be audited as Daily Raid when daily472:true is explicit
  const okDaily297 = verifyAudit({ team: team6, bid: 297, daily472: true, status93: true, moves440: true, mode: null }, 'daily-explicit-297');
  assert.deepEqual(norm(okDaily297.r.open), norm(replayWith(rt, 297, team6, { mode: null }, { daily472: true })));
  // Non-boss / >721 / non-LZT legend / NO_BOSS / NO_SPECIAL / bad bid types rejected
  for (const badBid of [70031, 90125, 49301, 137, 233, 556, 707, 412, 415, 420, 421, 442, 446, 99999, 0, -1, '', true, null, undefined]) {
    assert.throws(
      () => PCC.skillAudit({ team: team6, bid: badBid, status93: true, moves440: true, mode: null }),
      /模型不可用/,
      `invalid bid ${String(badBid)} must be rejected`
    );
  }
  suite3++;
}

// 3e. Invalid mode combinations & Mega Raid tier=0 rejection
{
  const tMega = [644, 74601, 598, 470, 254, 389].map((i, u) => ({ i, u: String(u), l: 100, r: 5, s: true, bonus: 0.14, b: [] }));
  // Chroma only valid at tier 5 (public478-app.js b===6 -> elite=5)
  for (const badMode of [
    { tier: 0, chroma: true },
    { tier: 1, chroma: true },
    { tier: 4, chroma: true },
    { tier: -1, chroma: false },
    { tier: 6, chroma: false },
    { tier: 1.5, chroma: false },
    { tier: '5', chroma: true },
    'elite'
  ]) {
    assert.throws(
      () => PCC.skillAudit({ team: tMega, bid: 382, status93: true, moves440: true, mode: badMode }),
      /难度未知/,
      `382 must reject bad mode ${JSON.stringify(badMode)}`
    );
  }
  // Mega Raid (z.mg) never has tier=0 (Normal aura)
  assert.throws(
    () => PCC.skillAudit({ team: tMega, bid: 73821, status93: true, moves440: true, mode: { tier: 0, chroma: false } }),
    /难度未知/,
    'Mega Raid 73821 must reject explicit tier:0'
  );
  // Mega Raid with mode:null still defaults to T1 (mcap)
  const mcap = verifyAudit({ team: tMega, bid: 73821, status93: true, moves440: true, mode: null }, 'mega-mcap-null');
  assert.deepEqual(norm(mcap.r.open), norm(replayWith(rt, 73821, tMega, { mode: { tier: 1, chroma: false } })));
  suite3++;
}

// 3f. Underground (biome) team size (>3), team legality (2 Megas / dupes), and mode rejection
{
  const ug4 = [254, 382, 465, 598].map((i, u) => ({ i, u: String(u), l: 100, r: 5, s: false, bonus: 0, b: [] }));
  assert.throws(() => PCC.skillAudit({ team: ug4, biome: 'flooded', start: 1, limit: 721 }), /模型不可用/, 'ug must reject >3 mons');
  const ug2Mega = [70031, 70061, 149].map((i, u) => ({ i, u: String(u), l: 100, r: 5, s: false, bonus: 0, b: [] }));
  assert.throws(() => PCC.skillAudit({ team: ug2Mega, biome: 'flooded', start: 1, limit: 721 }), /模型不可用/, 'ug must reject 2 megas');
  const ug3 = ug4.slice(0, 3);
  assert.throws(() => PCC.skillAudit({ team: ug3, biome: 'flooded', start: 1, limit: 721, mode: { tier: 1 } }), /难度未知/, 'ug must reject mode.tier');
  const ugOk = PCC.skillAudit({ team: ug3, biome: 'flooded', start: 1, limit: 721 });
  assert(Number.isFinite(ugOk.base.floor) && ugOk.count > 0, 'valid 3-mon ug audit must succeed');
  suite3++;
}

// =========================================================================
// SUITE 4: Core Regression (moves440 + moves482 invariants & reproducibility)
// =========================================================================
let suite4 = 0;
{
  const bid = 73821;
  const setup = (list, ban = [], chroma = false) => ({
    team: list.map((i, u) => ({ i, u: String(u), l: 100, s: true, r: 5, bonus: 0.14, b: u ? [] : ban })),
    bid, status93: true, moves440: true, mode: { tier: 5, chroma }
  });
  const plain = [644, 74601, 598, 470, 254, 389], mixed = [644, 74601, 71, 465, 598, 470];

  const wrong = setup(plain, ['bolt-strike']);
  const rWrong = verifyAudit(wrong, 'm440-wrong');
  assert.deepEqual(norm(rWrong.r.changes.map(x => [x.i, x.key, x.enable])), [[0, 'bolt-strike', true]]);
  assert(rWrong.r.to > rWrong.r.from + 0.5);
  assert.deepEqual(norm(rWrong.r.current), norm(replayWith(rt, bid, wrong.team, wrong)));
  assert.deepEqual(norm(rWrong.r.best), norm(replayWith(rt, bid, rWrong.applied, wrong)));
  assert.deepEqual(norm(PCC.skillAudit(wrong)), norm(rWrong.r), 'warm reproducibility');

  const fixed = verifyAudit(setup(mixed, ['bolt-strike'], true), 'm440-fixed');
  assert(fixed.r.changes.some(x => x.key === 'bolt-strike' && x.enable));
  assert(fixed.r.changes.some(x => x.key === 'stun-spore' && !x.enable));
  assert(fixed.r.to > 0.6);

  const clean = verifyAudit(setup(mixed, [], true), 'm440-clean');
  assert(clean.r.to > clean.r.from + 0.2);
  assert(clean.r.simulated < clean.r.checked, 'equivalent profiles should share simulation');

  const unknown = setup(plain, ['missing', 'bolt-strike']);
  unknown.team[0].l = 7;
  assert(!verifyAudit(unknown, 'm440-unknown-lv7').r.changes.some(x => x.i === 0));

  // Duplicate species rejected in elite raid
  const dup = setup([644, 74601, 71, 71, 598, 470], [], true);
  dup.team[3].s = false;
  assert.throws(() => PCC.skillAudit(dup), 'elite raids use one per species');
  const dup2 = structuredClone(dup); dup2.team[3].s = true;
  assert.throws(() => PCC.skillAudit(dup2));

  // Ban-order invariance + cold cache reset reproducibility
  const mkOrd = ord => ({
    team: mixed.map((i, u) => ({ i, u: String(u), l: 100, r: 5, s: true, bonus: 0.14, b: u === 2 ? ord.slice() : [] })),
    bid, status93: true, moves440: true, mode: { tier: 5, chroma: true }
  });
  const a1 = PCC.skillAudit(mkOrd(['stun-spore', 'sleep-powder']));
  const a2 = PCC.skillAudit(mkOrd(['sleep-powder', 'stun-spore']));
  assert.deepEqual(a2, a1, 'ban-order invariance failed');
  PCJ.setData({ moves: structuredClone(data.moves) });
  const aCold = PCC.skillAudit(mkOrd(['stun-spore', 'sleep-powder']));
  assert.deepEqual(aCold, a1, 'cold cache reproducibility failed');

  // Independent 2-stream holdout gate + incomplete trial rejection (with ZMODE restored even on mock throw!)
  const realBossWin = PCC.bossWin;
  PCC.setBattleMode(150, 2, false);
  const preMockKey = PCC.tierKey();
  try {
    for (const [a, b, accept] of [[0.49, 0.62, false], [0.51, 0.52, false], [0.52, 0.52, true]]) {
      PCC.bossWin = (_bid, t, _sh, n, { trialSeed }) => {
        const restored = !t[0].b.includes('bolt-strike');
        const win = !restored ? 0.5 : trialSeed === 7353323 ? a : trialSeed === 9713291 ? b : 0.95;
        return { win, trial: { n } };
      };
      assert.equal(!!PCC.skillAudit(wrong).changes.length, accept);
      assert.equal(PCC.tierKey(), preMockKey);
    }
    PCC.bossWin = () => ({ win: 1, trial: { n: 1 } });
    assert.throws(() => PCC.skillAudit(wrong), /复核未完成/);
    assert.equal(PCC.tierKey(), preMockKey, 'tierKey must restore after mock throw');
  } finally {
    PCC.bossWin = realBossWin;
    PCC.setTiers(null);
  }
  suite4++;
}

// Verify missing m.bonus on shiny mon doesn't produce NaN
{
  const noBonusTeam = [644, 74601, 598, 470, 254, 389].map((i, u) => ({ i, u: String(u), l: 100, r: 5, s: true, b: [] }));
  const r = verifyAudit({ team: noBonusTeam, bid: 73821, status93: true, moves440: true, mode: { tier: 5, chroma: false } }, 'shiny-no-bonus');
  assert(Number.isFinite(r.r.from) && r.r.from >= 0 && r.r.from <= 1);
  suite4++;
}

const elapsedMs = Math.round(performance.now() - tStart);
console.log(`PASS skill496 (${elapsedMs} ms) | suite1(auth)=${suite1} suite2(ctx)=${suite2} suite3(rules)=${suite3} suite4(reg)=${suite4}`);

// #89. Same boss inventory as moves482, every legal tier, independent replay.
if(process.env.PCP_BUNDLE496){
const pub=fs.readFileSync(process.env.PCP_BUNDLE496,'utf8');
for(const fragment of ['id:64901+ga','noElite:!0,chromaOf:649','ze[ga.chromaOf]','Ae[ga.chromaOf]',
  'aa(Tt.chromaOf)===3&&ue(Tt)==="done"?2:0','649:[[1.07,2.16]','649:[.8,1]',
  'BASE:{hp:6,power:1},HP:{1:1,2:1,3:1,4:1,5:1},POWER:{1:1,2:1,3:1,4:1,5:1}'])
  assert(pub.includes(fragment),fragment);
}
const drives=[64901,64902,64903,64904];
// The 4.0.72 reference above predates the verified wild roamer and
// chapter Mega rules (zones504). Replay the full matrix against 4.0.77.
const replayRt=createRuntime(execFileSync('git',['-C',repo,'show','cc2e04e:chrome/calc.js'],{encoding:'utf8',maxBuffer:32<<20}));
const ids=[...Object.keys(LZT).map(Number),...data.boss.bosses.filter(id=>data.boss.kind[id]==='raid')];
assert.equal(new Set(ids).size,98);
let cases=0,better=0,rejected=0,checked=0,simulated=0;
const stats={};
PCC.setTiers(null);
assert(PCC.setBattleMode(488,3,false));
for(const bid of ids){
  const z=LZT[bid],drive=drives.includes(bid);
  const group=drive?'drive':z?.mg?'mega':z?.mc?'chapter':z?.wb?'world':z?'legend':'daily';
  const team=(drive?[250,6,609,59,136,38]:[644,74601,71,465,598,470]).map((i,u)=>({
    i,u:String(u),l:100,r:5,s:!!z?.mg,bonus:z?.mg ? 0.14 : 0,b:u===0&&!drive?['bolt-strike']:[]
  }));
  for(let k=0;k<=6;k++){
    const mode={tier:Math.min(k,5),chroma:k===6};
    const spec={bid,mode,night:!!(k%2),team,status93:true,moves440:true};
    const label=group+' '+bid+' '+k;
    if(k===0?z?.mg:!z||z.mc||z.wb||drive&&k!==6){
      assert.throws(()=>PCC.skillAudit(spec),/难度未知/,label);
      if(drive)assert.equal(PCC.setBattleMode(bid,k,false),false);
      rejected++;
      continue;
    }
    const {r,applied,openTeam,genTeam}=verifyAudit(spec,label);
    const night=z?.ni||[488,491].includes(z?.z)?true:[483,643,648,716,49201].includes(z?.z)?false:spec.night;
    for(const [name,t] of Object.entries({current:team,open:openTeam,general:genTeam,best:applied}))
      assert.deepEqual(norm(r[name]),norm(replayWith(replayRt,bid,t,{mode,night})),label+' '+name);
    if(drive&&k===6){
      assert(PCC.setBattleMode(bid,5,true));
      const info=PCC.zoneInfo(bid);
      assert.deepEqual([info.hp,info.pwr,info.tier,info.bShiny],[5.136,2.16,5,true]);
      for(let tier=0;tier<5;tier++)assert.equal(PCC.setBattleMode(bid,tier,true),false);
      assert.deepEqual(PCC.zoneInfo(bid),info);
    }
    cases++; better+=Number(!!r.changes.length); checked+=r.checked; simulated+=r.simulated;
    stats[group]=(stats[group]||0)+1;
  }
}
assert.deepEqual(stats,{drive:8,mega:48,chapter:10,world:1,legend:441,daily:12});
assert.equal(cases,520);
assert.equal(rejected,166);
console.log('PASS matrix',JSON.stringify({cases,rejected,better,checked,simulated,stats,ms:Math.round(performance.now()-tStart)}));
