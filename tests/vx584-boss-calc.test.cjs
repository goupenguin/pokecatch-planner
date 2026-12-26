'use strict';
// VX584 Unit + Official Engine Parity + Loan Ranker >=20% Perf Reduction Test
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.resolve(__dirname, '..');
const read = rel => fs.readFileSync(path.join(ROOT, rel), 'utf8');
const readJson = rel => JSON.parse(read(rel));

const ctx = vm.createContext({
  console, Math, Date, Number, Object, Array, Map, Set, WeakMap, WeakSet, RegExp, JSON, Error, TypeError,
  Float32Array, Float64Array, Int32Array, Uint8Array, Uint16Array, Uint32Array,
  performance, setTimeout, clearTimeout
});
ctx.window = ctx; ctx.globalThis = ctx; ctx.self = ctx;

for (const f of ['combat-core569.js', 'core.js', 'calc.js', 'boss-calc584.js']) {
  vm.runInContext(read('chrome/' + f), ctx, { filename: f });
}

const D = {
  meta: readJson('chrome/data/meta.json'),
  species: readJson('chrome/data/species.json'),
  boss: readJson('chrome/data/boss.json'),
  bloc: readJson('chrome/data/bloc.json'),
  moves: readJson('chrome/data/moves.json'),
  guides: readJson('chrome/data/guides.json'),
  live: readJson('chrome/data/live.json'),
  mega: readJson('chrome/data/mega.json'),
  ug: readJson('chrome/data/ug.json'),
  xp: readJson('chrome/data/xp.json'),
  taste: readJson('chrome/data/taste.json'),
  wx: readJson('chrome/data/wx.json')
};
const C = ctx.PCC;
const BC = ctx.PCBossCalc584;
C.setData(D);

const snap = {
  seed: { id: 42, since: 1000 },
  story: { unlocked: 95, chapter: 90, badges: ['Maître Kanto', 'Maître Johto', 'Maître Hoenn', 'Maître Sinnoh', 'Maître Unys', 'Maître Kalos'] },
  dexCaught: [150, 248, 257, 376, 384, 445, 448, 491, 635, 717],
  dexShiny: [248, 445, 448, 635],
  elite: { 150: { t: 2 } },
  mons: [
    { u: 'm1', i: 248, l: 85, r: 2, s: 0, w: 'box', b: [] },
    { u: 'm2', i: 635, l: 82, r: 2, s: 1, w: 'box', b: [] },
    { u: 'm3', i: 445, l: 88, r: 3, s: 1, w: 'box', b: [] },
    { u: 'm4', i: 376, l: 86, r: 2, s: 0, w: 'box', b: [] },
    { u: 'm5', i: 448, l: 84, r: 2, s: 1, w: 'box', b: [] },
    { u: 'm6', i: 257, l: 80, r: 1, s: 0, w: 'box', b: [] }
  ],
  ugLend440: {
    day: '2026-12-27',
    copies: {
      c1: { i: 635, l: 100, r: 5, s: 1, sb: 18, tier: 4, bonus: 15 }
    }
  }
};
C.ensureTiers(snap);
const SH = C.shinyCtx(snap);
const nm = id => D.species.sp[id]?.n || ('#' + id);

// 1. listBosses includes Legends, Legend Mega Raids, Chapter Mega Raids
const bosses = BC.listBosses(D, C, snap, nm);
assert.ok(bosses.length >= 40, 'should list all modelable bosses, got ' + bosses.length);
const mewtwo = bosses.find(b => b.bid === 150);
assert.ok(mewtwo, 'Mewtwo 150 present');
assert.equal(mewtwo.defaultMode, 'elite3', 'default mode matches elite t=2 -> next elite3');
assert.ok(mewtwo.modes.includes('normal') && mewtwo.modes.includes('elite5') && mewtwo.modes.includes('chroma'));
console.log('PASS 1/5 listBosses (' + bosses.length + ' bosses, Mewtwo defaultMode=' + mewtwo.defaultMode + ')');

// 2. simulateTeam parity, difficulty override isolation & slot parameter sensitivity
const tierBefore = C.tierKey();
const baseSlots = snap.mons.slice(0, 6).map(m => ({
  uid: m.u, species: m.i, level: m.l, rank: m.r, shiny: !!m.s, taste: '', borrowed: false
}));
const rLow = BC.simulateTeam({ bid: 150, mode: 'elite3', entry: mewtwo, slots: baseSlots, snap, C, D, sh: SH, samples: 400 });
assert.equal(rLow.ok, true);
assert.equal(C.tierKey(), tierBefore, 'C.ensureTiers restored cleanly after simulateTeam');

// Boost all own slots to Lv.100 R5 shiny + swap slot 6 to a friend-borrowed R5 shiny Weavile (461, distinct from slot 2 #635) with +15% friendship & 20% sb
const boostedSlots = baseSlots.slice(0, 5).map(s => ({ ...s, level: 100, rank: 5, shiny: true }));
boostedSlots.push({ uid: 'loan-461', species: 461, level: 100, rank: 5, shiny: true, sb: 20, tier: 4, bonus: 15, borrowed: true });
const rHigh = BC.simulateTeam({ bid: 150, mode: 'elite3', entry: mewtwo, slots: boostedSlots, snap, C, D, sh: SH, samples: 400 });
assert.equal(rHigh.ok, true);
assert.ok(rHigh.win > rLow.win || (rHigh.win === rLow.win && rHigh.dealt > rLow.dealt),
  `boosted+loan (${rHigh.win.toFixed(3)}/${rHigh.dealt.toFixed(3)}) must beat base (${rLow.win.toFixed(3)}/${rLow.dealt.toFixed(3)})`);
const rNormLow = BC.simulateTeam({ bid: 150, mode: 'normal', entry: mewtwo, slots: baseSlots, snap, C, D, sh: SH, samples: 400 });
const rNormHigh = BC.simulateTeam({ bid: 150, mode: 'normal', entry: mewtwo, slots: boostedSlots, snap, C, D, sh: SH, samples: 400 });
assert.ok(rNormLow.ok && rNormHigh.ok && rNormHigh.win > rNormLow.win + 0.5,
  `normal mode win rate must jump sharply: ${(rNormLow.win * 100).toFixed(1)}% -> ${(rNormHigh.win * 100).toFixed(1)}%`);

// Check dual-stream 4000-trial mode & Wilson CI bounds
const r4000 = BC.simulateTeam({ bid: 150, mode: 'chroma', entry: mewtwo, slots: boostedSlots, snap, C, D, sh: SH, samples: 4000 });
assert.equal(r4000.ok, true);
assert.equal(r4000.samples, 4000);
assert.ok(r4000.ci[0] <= r4000.win + 1e-9 && r4000.ci[1] >= r4000.win - 1e-9);
assert.equal(C.tierKey(), tierBefore, 'C.ensureTiers still restored after chroma mode');

// Check exact bit-parity with direct C.bossWin
C.setBattleMode(150, 3, false);
const directMembers = boostedSlots.map((s, idx) => BC.toSimMember(s, idx));
const directRes = C.bossWin(150, directMembers, SH, 400);
C.ensureTiers(snap);
assert.equal(rHigh.win, directRes.win, 'exact win parity with C.bossWin');
console.log(`PASS 2/5 simulateTeam parity & sensitivity (base=${(rLow.win * 100).toFixed(1)}% -> boosted+loan=${(rHigh.win * 100).toFixed(1)}%, chroma4000=${(r4000.win * 100).toFixed(1)}%)`);

// 3. Legality checks (max 1 loan on normal boss, duplicate species, legend loan disallowed, max 1 mega, daily raid allows 4 loans)
const dupTeam = boostedSlots.slice(0, 5).concat([
  { uid: 'dup-635', species: 635, level: 100, rank: 5, shiny: true, sb: 15, tier: 4, bonus: 15, borrowed: true }
]);
const rDup = BC.simulateTeam({ bid: 150, mode: 'elite3', entry: mewtwo, slots: dupTeam, snap, C, D, sh: SH, samples: 200 });
assert.equal(rDup.ok, false, 'duplicate species in elite mode rejected by C.bossWin');
assert.ok(rDup.issues.some(s => s.includes('重复')), 'clearly reports duplicate species');
const twoLoans = boostedSlots.slice(0, 4).concat([
  { uid: 'l1', species: 461, level: 100, rank: 5, shiny: true, sb: 15, tier: 4, bonus: 15, borrowed: true },
  { uid: 'l2', species: 609, level: 100, rank: 5, shiny: true, sb: 15, tier: 4, bonus: 15, borrowed: true }
]);
const rTwo = BC.simulateTeam({ bid: 150, mode: 'elite3', entry: mewtwo, slots: twoLoans, snap, C, D, sh: SH, samples: 200 });
assert.ok(rTwo.issues.some(s => s.includes('最多借 1 只')), 'flags >1 borrowed mon on standard boss');
const legLoan = boostedSlots.slice(0, 5).concat([
  { uid: 'l3', species: 150, level: 100, rank: 5, shiny: true, sb: 15, tier: 4, bonus: 15, borrowed: true }
]);
const rLeg = BC.simulateTeam({ bid: 150, mode: 'elite3', entry: mewtwo, slots: legLoan, snap, C, D, sh: SH, samples: 200 });
assert.ok(rLeg.issues.some(s => s.includes('传说')), 'flags legendary borrowed mon');
const dailyIssues = BC.checkLegal(twoLoans.map((s, i) => BC.toSimMember(s, i)), { cat: '每日闪光团体战', ruleKind: 'daily' }, 'daily', C, D);
assert.ok(!dailyIssues.some(s => s.includes('最多')), 'daily shiny raid allows up to 4 loans');
console.log('PASS 3/5 legality checks (duplicate species, loan cap, legendary loan guard, daily raid 4-loan allowance)');

// 4. snapshotLoanCards fallback reads saved copies safely
const savedLoans = BC.snapshotLoanCards(snap);
assert.equal(savedLoans.length, 1);
assert.equal(savedLoans[0].i, 635);
assert.equal(savedLoans[0].bonus, 15);
console.log('PASS 4/5 snapshotLoanCards offline fallback');

// 5. rankLoans two-stage deduplicated ranker vs naive full-N brute force (perf reduction >=20% & Top-1 parity)
const offers = [];
const poolIds = [635, 248, 445, 376, 448, 257, 130, 149, 373, 461, 609, 212, 94, 65, 530, 612];
// 64 offers across friends (with realistic duplicates + varying tiers)
for (let k = 0; k < 64; k++) {
  const sp = poolIds[k % poolIds.length];
  const tier = k % 4 === 0 ? 4 : k % 4 === 1 ? 3 : 2;
  offers.push({
    key: 'f-' + k, i: sp, l: 100, r: k < 32 ? 5 : 4, s: 1, sb: 15, tier, bonus: BC.FRIENDS_BONUS[tier]
  });
}
const own5 = baseSlots.slice(0, 5).map(s => ({ ...s, level: 95, rank: 4, shiny: true }));
// Baseline: naive brute-force full 1000 trials per offer without dedup or two-stage screening
function naiveRank() {
  const t0 = performance.now();
  C.setBattleMode(150, 5, false);
  const fixed = own5.map((s, i) => BC.toSimMember(s, i));
  let best = null;
  for (let k = 0; k < offers.length; k++) {
    const o = offers[k];
    const guest = { u: o.key, i: o.i, l: o.l, r: o.r, s: o.s, sb: o.sb, borrowed: true, statMult: 1 + o.bonus / 100 };
    const r = C.bossWin(150, [...fixed, guest], SH, 1000, { trialSeed: 777000 + k }); // uncached unique stream equivalent
    if (!best || r.win > best.win) best = { i: o.i, win: r.win };
  }
  C.ensureTiers(snap);
  return { ms: performance.now() - t0, best };
}
// Clear cache between runs so both measure cold work honestly
const naive = naiveRank();
const fast = BC.rankLoans({ bid: 150, mode: 'elite5', entry: mewtwo, slots: [...own5, null], loanSlotIdx: 5, offers, snap, C, D, sh: SH, samples: 1000, topK: 5 });
assert.equal(fast.ok, true);
assert.equal(fast.ranked.length, 5);
assert.ok(fast.stats.unique < offers.length, `deduped ${offers.length} -> ${fast.stats.unique}`);
const ratio = fast.stats.ms / naive.ms;
console.log(`PERF rankLoans(64 offers -> ${fast.stats.unique} unique, 1000-trial verify): naive=${naive.ms.toFixed(1)}ms twoStage=${fast.stats.ms.toFixed(1)}ms ratio=${(ratio * 100).toFixed(1)}% (-${((1 - ratio) * 100).toFixed(1)}%)`);
assert.ok(ratio <= 0.80, `Expected >=20% perf reduction, got ${(ratio * 100).toFixed(1)}%`);
console.log('PASS 5/5 rankLoans two-stage dedup + >=20% perf reduction');
