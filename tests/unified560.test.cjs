'use strict';
// Regression suite for VX560:
// 1. Unified scientific Boss / Chapter Mega / Legend Mega solver between Planner Panel (PCJ.run)
//    and Native Auto-Picker (worker.js friends472 + 4,000-trial dual-stream raidReplay91).
// 2. Chapter Mega Raids (e.g. 70801 Mega Slowbro) allow multiple Legendaries (BOSSRULE.plain),
//    matching 0.6.332 EventTeam.open & Planner Panel instead of wrongly applying BOSSRULE.elite.
// 3. compute.js folds owned bossUps swaps in background worker (swapApplied560), eliminating
//    divergent main-thread Hero Card rewrites.
// 4. PCP.syncedEventSlots560, ugRoster chapter invariance, bayStamp560 slot-edit invariance,
//    and 0.6.331/0.6.332 client audit recognition.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.resolve(__dirname, '..');
const CHROME = path.join(ROOT, 'chrome');
const readChrome = rel => fs.readFileSync(path.join(CHROME, rel), 'utf8');
const DATA_KEYS = ['species', 'boss', 'bloc', 'moves', 'taste', 'live', 'evo', 'xp'];
const DATA = Object.fromEntries(DATA_KEYS.map(k => [k, JSON.parse(readChrome(`data/${k}.json`))]));

function makeGlobals(extra = {}) {
  const ctx = {
    console, Math, JSON, Array, Object, Number, String, Boolean, Map, Set, Date,
    Promise, WeakMap, WeakSet, BigInt, Uint8Array, Uint16Array, Uint32Array,
    Int32Array, Float32Array, Float64Array, RegExp, Error, TypeError, RangeError,
    Infinity, NaN, isFinite, isNaN, parseInt, parseFloat, encodeURIComponent,
    decodeURIComponent, Intl, structuredClone, setTimeout, clearTimeout,
    ...extra
  };
  ctx.globalThis = ctx;
  ctx.window = ctx;
  ctx.self = ctx;
  return ctx;
}

function loadEnv() {
  const replies = [];
  const ctx = vm.createContext(makeGlobals({
    __PCP_BASE: '',
    navigator: { userAgent: 'node-unified560' },
    postMessage: msg => { if (msg?.t !== 'prog') replies.push(msg); },
    importScripts: (...files) => {
      for (const f of files) vm.runInContext(readChrome(f), ctx, { filename: f });
    },
    fetch: async url => {
      const name = String(url).replace(/^.*data\//, '');
      return { ok: true, json: async () => JSON.parse(readChrome(`data/${name}`)) };
    }
  }));
  vm.runInContext(readChrome('worker.js'), ctx, { filename: 'worker.js' });
  ctx.PCJ.setData(DATA);
  async function send(data) {
    const before = replies.length;
    await ctx.onmessage({ data });
    assert.equal(replies.length, before + 1);
    return replies[before];
  }
  return { ctx, send };
}

const mon = (i, u, l = 100, r = 5, s = true) => ({ u: String(u), i, l, r, s: s ? 1 : 0, w: 'box' });

(async () => {
  const { ctx, send } = loadEnv();
  const { PCP, PCC, PCJ } = ctx;

  // 1. syncedEventSlots560, auditClient558 (0.6.331/0.6.332), and ugRoster stamp/bayStamp560 invariants
  const ownSet = new Set(['a', 'b', 'c']);
  assert.equal(PCP.syncedEventSlots560(['a', 'b', 'f:fr:old'], ['a', 'b'], ownSet), true);
  assert.equal(PCP.syncedEventSlots560(['f:fr:old', 'a', 'b'], ['a', 'b'], ownSet), true);
  assert.equal(PCP.syncedEventSlots560(['a', 'b', 'c'], ['a', 'b'], ownSet), false, 'unpruned owned mon mismatch must still reject');
  assert.equal(PCP.syncedEventSlots560(['a', 'b'], ['b', 'a'], ownSet), false, 'reordered owned slots must still reject');
  assert.equal(PCP.auditClient558('app.6c8ff59690.js', 'e2057e16bb', true).version, '0.6.332');
  assert.equal(PCP.auditClient558('app.c66a5bfb29.js', 'e2057e16bb', true).version, '0.6.332');

  const today = PCP.ugDate();
  const ugSnapA = {
    seed: { id: 560, since: 1 },
    story: { chapter: 83, unlocked: 101, badges: ['Maître Sinnoh'] },
    mons: [487, 485, 483, 484, 250, 717].map((i, k) => mon(i, 'u' + k)),
    eventTeams: { 'under:0': [], 'under:1': ['u3', 'u4'] },
    under: { day: today, extra: 1, best: 150, sent: 0, used: {}, regionBlocked: [], next: ['dark', 'crystal'], slots: [] }
  };
  const ugSnapChapterChanged = { ...ugSnapA, story: { ...ugSnapA.story, chapter: 12 } };
  const ugSnapBay0Edited = { ...ugSnapA, eventTeams: { 'under:0': ['u0'], 'under:1': ['u3', 'u4'] } };
  assert.equal(PCP.ugRoster(ugSnapA).stamp(), PCP.ugRoster(ugSnapChapterChanged).stamp(), 'chapter switch must not invalidate ugRoster.stamp()');
  assert.equal(PCP.ugRoster(ugSnapA).bayStamp560(0), PCP.ugRoster(ugSnapBay0Edited).bayStamp560(0), 'dropping #1 into under:0 must not invalidate bayStamp560(0)');
  console.log('PASS 1/4 syncedEventSlots560, 0.6.332 auditClient558 & ugRoster invariants');

  // 2. Chapter Mega Raid (70801 Mega Slowbro): both Planner Panel and cold Auto-Picker use BOSSRULE.plain (multi-Legendary allowed!)
  const legends6 = [145, 243, 382, 483, 644, 717].map((i, k) => mon(i, 'leg' + k, 100, 5, true));
  const fillers6 = [16, 19, 21, 23, 27, 29].map((i, k) => mon(i, 'fil' + k, 70, 1, false));
  const weakOffer = [{ u: 'lend440-w1', i: 10, l: 10, r: 0, s: 0, borrowed: true }];
  const chSnap = { seed: { id: 560, since: 1 }, dexCaught: [], dexShiny: [145, 243, 382, 483, 644, 717], elite: {}, mons: [...legends6, ...fillers6] };

  const panelCh = PCJ.run({ k: 'boss', bid: 70801, size: 6, rule: PCC.BOSSRULE.plain }, chSnap, 'v560');
  assert.ok(panelCh.team.filter(u => u.startsWith('leg')).length > 1, 'Chapter Mega Raid must allow multiple Legendaries (not capped at 1)');

  const pickerCh = await send({
    t: 'friends472', kind: 'boss', base: 'data/', bid: 70801, snap: chSnap,
    normal: false, rule: PCC.BOSSRULE.plain, current: [], team: [], offers: []
  });
  assert.equal(pickerCh.error, undefined);
  assert.deepEqual(pickerCh.result.team, panelCh.team, 'Cold Auto-Picker and Planner Panel must pick the exact same 6-Legendary team for Chapter Mega Raid');
  assert.equal(pickerCh.result.borrowed, null);
  assert.equal(pickerCh.result.trial.n, 4000, 'Auto-Picker must evaluate on canonical 4,000 dual-stream trials');
  // Compare the same inputs above. A low-level loan is not a proof of
  // slower completion. Validate the actual 4,000 results independently.
  const withOffer=await send({
    t:'friends472',kind:'boss',base:'data/',bid:70801,snap:chSnap,
    normal:false,rule:PCC.BOSSRULE.plain,current:[],team:[],offers:weakOffer
  });
  assert.equal(withOffer.error,undefined);
  const byId=new Map(chSnap.mons.concat(weakOffer).map(m=>[m.u,m]));
  const replay=ids=>PCC.raidReplay91(70801,ids.map(u=>byId.get(u)),PCC.shinyCtx(chSnap));
  const own=replay(panelCh.team),loan=replay(withOffer.result.team);
  assert.deepEqual(own.trial,withOffer.result.ownedTrial560);
  assert.deepEqual(loan.trial,withOffer.result.trial);
  if(withOffer.result.borrowed)assert(PCC.bossUpgrade514(loan,own));
  else assert.deepEqual(withOffer.result.team,panelCh.team);
  console.log('PASS 2/4 Chapter Mega Raid, same inputs match and loan checked against both streams');

  // 3. Legend Mega Raid (73831 Primal Groudon): cold Auto-Picker (team:[]) invokes PCJ.run -> raidPlanner440 -> legendRaid!
  const megaBox = [382, 130, 134, 350, 260, 484, 272, 9, 73821].map((i, k) => mon(i, 'mg' + k, 92, 4, false));
  const megaSnap = { seed: { id: 560, since: 1 }, dexCaught: [73831], dexShiny: [], elite: { 73831: { t: 2, mcCaught: true } }, mons: megaBox };
  const panelMega = PCJ.run({ k: 'boss', bid: 73831, size: 6, rule: PCC.BOSSRULE.mega }, megaSnap, 'v560');
  const pickerMega = await send({
    t: 'friends472', kind: 'boss', base: 'data/', bid: 73831, snap: megaSnap,
    normal: false, rule: PCC.BOSSRULE.mega, current: [], team: [], offers: weakOffer
  });
  assert.equal(pickerMega.error, undefined);
  assert.deepEqual(pickerMega.result.team, panelMega.team, 'Cold Auto-Picker and Planner Panel must pick identical Legend Mega Raid team');
  assert.equal(pickerMega.result.win, panelMega.win, 'Cold Auto-Picker and Planner Panel must report identical 4,000-trial win rate');
  console.log('PASS 3/4 Legend Mega Raid cold Auto-Picker == Planner Panel team & 4,000-trial win rate identity');

  // 4. Strong Friend Lent upgrade over Planner Panel owned team: upgrades cleanly and reports ownedWin560
  const weakOwn = [10, 13, 16, 19, 21, 23].map((i, k) => mon(i, 'wo' + k, 55, 0, false));
  const strongFriend = [{ u: 'lend440-tyr', i: 248, l: 100, r: 5, s: 1, sb: 20, borrowed: true }];
  const zSnap = { seed: { id: 560, since: 1 }, dexCaught: [], dexShiny: [], elite: {}, mons: weakOwn };
  const panelZone = PCJ.run({ k: 'boss', bid: 145, size: 6, rule: PCC.BOSSRULE.legend }, zSnap, 'v560');
  assert.equal(panelZone.swapApplied560, true);
  const pickerZone = await send({
    t: 'friends472', kind: 'boss', base: 'data/', bid: 145, snap: zSnap,
    normal: true, rule: PCC.BOSSRULE.legend, current: [], team: panelZone.team, offers: strongFriend
  });
  assert.equal(pickerZone.error, undefined);
  assert.equal(pickerZone.result.borrowed, 'lend440-tyr');
  assert.ok(pickerZone.result.win > pickerZone.result.ownedWin560, 'strong friend must upgrade over owned baseline');
  assert.equal(pickerZone.result.ownedTrial560.n, 4000);
  console.log('PASS 4/4 Unified Boss friend-upgrade with canonical 4,000-trial ownedWin560 baseline');
})().catch(e => {
  console.error(e);
  process.exitCode = 1;
});
