'use strict';
// Offline only: synthetic seeds, no real bets, no private data, no checkout modifications.
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.resolve(__dirname, '..');
const OFFICIAL_PATH = process.argv[2]
  ? path.resolve(process.argv[2])
  : path.join(ROOT, 'dist', 'public478-app.js');
const OFFICIAL_SHA256 = 'a209244c0ee7265284ae49e44d7bfd1a301a923fc2432ec23890ff89291ccbf5';
const MULTS = [1, 5, 10, 50, 100, 250];
const BASE_BET = 2500;
const laneKey = m => m + 'x3';
const copy = structuredClone;
const plain = v => (v && typeof v === 'object' ? JSON.parse(JSON.stringify(v)) : v);

function loadCore(coreSource) {
  const store = new Map();
  const ctx = vm.createContext({
    console,
    Date,
    Math,
    JSON,
    Number,
    String,
    Object,
    Array,
    Map,
    Set,
    WeakMap,
    RegExp,
    Int32Array,
    Float64Array,
    Uint8Array,
    structuredClone,
    setTimeout: () => 0,
    clearTimeout: () => {},
    localStorage: {
      getItem: k => (store.has(k) ? store.get(k) : null),
      setItem: (k, v) => { store.set(k, String(v)); },
      removeItem: k => { store.delete(k); }
    }
  });
  ctx.self = ctx;
  ctx.window = ctx;
  vm.runInContext(coreSource, ctx, { filename: 'chrome/core.js' });
  return { PCP: ctx.PCP, store };
}

const currentCore = fs.readFileSync(path.join(ROOT,'chrome/core.js'),'utf8');
{
  const slimCasino = currentCore.slice(
    currentCore.indexOf('casino:S.casino&&'),
    currentCore.indexOf('trainer:S.trainer&&')
  );
  assert(slimCasino.includes('.free'), 'slim() must capture S.casino.free');
  assert(slimCasino.includes('.bonus'), 'slim() must capture S.casino.bonus');
  assert(
    slimCasino.includes('.spins') && slimCasino.includes('.spent') && slimCasino.includes('.won'),
    'slim() must capture S.casino.n.{spins,spent,won}'
  );
}

const { PCP } = loadCore(currentCore);

function expectReceipt(s, a, b, expected, msg) {
  const before = plain([s, a, b]);
  assert.equal(PCP.slotReceipt212(s, a, b), expected, msg);
  if (expected !== 'ok') {
    assert.deepEqual(plain([s, a, b]), before, 'non-ok receipt must not mutate s/a/b: ' + (msg || ''));
  }
}

// ============================================================================
// 1. Official 0.6.32 (dist/public478-app.js) live VM differential + slim/receipt
// ============================================================================
function buildOfficial0632Sim(filePath, seed, initialSave) {
  const bytes = fs.readFileSync(filePath);
  assert.equal(crypto.createHash('sha256').update(bytes).digest('hex'), OFFICIAL_SHA256, '0.6.32 sha256');
  const source = bytes.toString('utf8');
  const cut = (a, b, from = 0) => {
    const i = source.indexOf(a, from);
    const j = source.indexOf(b, i);
    assert(i >= 0 && j > i, 'marker not found: ' + a);
    return source.slice(i, j);
  };
  const start = source.indexOf('const sa=()=>V.S.casino||=');
  const defs =
    cut('const sa=()=>V.S.casino||=', ';let y=0', start) + ';' +
    cut('const we={seven:{pay:', ',k={1:5', start) + ';' +
    cut('function Ut(){', 'let Zt=null,Ts=0;', start) + ';';
  const spinPrefix = cut('async function Qs(){', 'const vt=fe()*Ne', start).replace(/^async /, '') + '}';
  assert(!spinPrefix.includes('free'), '0.6.32 Qs() must not touch free');
  assert(!spinPrefix.includes('bonus'), '0.6.32 Qs() must not touch bonus');

  const HASH_KEY = [24348, 41597, 15337, 49222];
  const prefix = `${seed.since ?? ''}:${seed.id ?? ''}`;
  function fixedRoll(stream, key, slot = 0) {
    const str = `${prefix}|${stream}|${key}|${slot}`;
    let k = 1779033703 ^ ((HASH_KEY[0] << 16) | HASH_KEY[1]);
    let p = 3144134277 ^ ((HASH_KEY[2] << 16) | HASH_KEY[3]);
    for (let i = 0; i < str.length; i++) {
      const c = str.charCodeAt(i);
      k = Math.imul(k ^ c, 2654435761);
      p = Math.imul(p ^ c, 1597334677);
    }
    k = Math.imul(k ^ (k >>> 16), 2246822507) ^ Math.imul(p ^ (p >>> 13), 3266489909);
    p = Math.imul(p ^ (p >>> 16), 2246822507) ^ Math.imul(k ^ (k >>> 13), 3266489909);
    return (4294967296 * (2097151 & p) + (k >>> 0)) / 9007199254740992;
  }

  const factory = vm.runInNewContext(`(function(V){
    let Zt=null,be=3,Ne=1,Ja=false,Za=null,na=0,Cs=false,Ts=0;
    const g=(a,b)=>((a%b)+b)%b,noop=()=>{},Be={unlock:noop},
      Nt=noop,dn=noop,zn=noop,nt=noop,Oe=noop,D=noop,e=x=>x,clearTimeout=noop,Sn=noop,
      G={CASINOS:[{regions:['kanto'],bet:2500}]},se=()=>({bet:2500});
    ${defs}
    ${spinPrefix}
    return (m,busy=false)=>{Ne=m;Ja=busy;let stops=0;const before=V.S.money;Zt=()=>stops++;Qs();return [before-V.S.money,stops]};
  })`);

  const V = {
    S: copy(initialSave),
    shopRegion: () => ({ key: 'kanto' }),
    fixedRoll,
    spend: (n, reason) => {
      assert.equal(reason, 'casino');
      V.S.money -= n;
    },
    coinIn: n => {
      V.S.items = V.S.items || {};
      V.S.items.coin = (V.S.items.coin || 0) + n;
      V.S.stats = V.S.stats || {};
      V.S.stats.coinIn = (V.S.stats.coinIn || 0) + n;
    }
  };
  const spin = factory(V);
  return { V, spin };
}

{
  // Fresh 0.6.32 save: casino.n is initially undefined, casino.free = 7, casino.bonus = 0
  const seed = { since: 2026, id: 'slot481-official' };
  const sim = buildOfficial0632Sim(OFFICIAL_PATH, seed, {
    trainer: { ...seed, name: 'TestA' },
    money: 5000000,
    items: { coin: 12 },
    casino: { bonus: 0, balls: 2, free: 7 }
  });
  const s0 = PCP.slim(sim.V.S);
  assert.equal(s0.casino.free, 7);
  assert.equal(s0.casino.bonus, 0);
  assert.equal(s0.casino.slotN, null);

  // Run all 6 multipliers in sequence via real 0.6.32 Qs(), with passive income +777₽ mid-spin
  const picks = [1, 5, 10, 50, 100, 250, 5, 1];
  const b = {
    rules: 216,
    policy: 'optimal',
    owner: PCP.ugOwner(s0),
    reserve: 1000,
    turns: 0,
    won: 0,
    sq: Object.fromEntries(MULTS.map(m => [laneKey(m), 0])),
    picks: picks.map(mult => ({ mult, steps: 1 })),
    free: s0.casino.free,
    bonus: s0.casino.bonus
  };
  assert(PCP.setSlotPolicy213(s0, 'optimal'));
  let expectedSpins = 0;
  let expectedSpent = 0;
  let expectedWon = 0;
  let curSnap = s0;
  for (const mult of picks) {
    const debit = PCP.slotDebit212(curSnap, b);
    assert.deepEqual(plain(debit), { m: mult, key: laneKey(mult), cost: mult * BASE_BET });
    b.wait = { key: debit.key, coins: curSnap.casino.coins, m: mult }; // unmodified game.js shape
    expectReceipt(curSnap, b, b, 'pending', 'before Qs()');

    const [charged, stops] = sim.spin(mult, false);
    assert.equal(charged, mult * BASE_BET);
    assert.equal(stops, 0);
    // Simulate passive adventure battle gold arriving before save snapshot
    sim.V.S.money += 777;
    const nextSnap = PCP.slim(sim.V.S);
    const deltaWin = nextSnap.casino.coins - curSnap.casino.coins;
    expectedSpins += 1;
    expectedSpent += mult * BASE_BET;
    expectedWon += deltaWin;

    assert.deepEqual(plain(nextSnap.casino.slotN), {
      spins: expectedSpins,
      spent: expectedSpent,
      won: expectedWon
    });
    assert.equal(nextSnap.casino.free, 7);
    assert.equal(nextSnap.casino.bonus, 0);
    expectReceipt(nextSnap, b, b, 'ok', 'official 0.6.32 spin x' + mult);
    assert.deepEqual(plain(b.slotN), plain(nextSnap.casino.slotN));
    assert.equal(b.wait, null);
    curSnap = nextSnap;
  }
  assert.equal(b.turns, picks.length);
  assert.equal(b.won, expectedWon);
  assert.equal(b.picks.length, 0);
  assert.equal(PCP.slotDebit212(curSnap, b), null);
  console.log('PASS 1: 0.6.32 official Qs() differential (fresh save -> 8 multi-mult spins + passive gold + free=7)');
}

// ============================================================================
// 2. Late & out-of-order snapshots (迟到乱序) + torn / partial / zero-win cases
// ============================================================================
{
  const seed = { since: 77, id: 'order481' };
  const makeRaw = (sq, coins, slotN, money = 2000000, free = 3, bonus = 0) => ({
    trainer: { ...seed },
    money,
    items: { coin: coins },
    casino: { free, bonus, n: { ...slotN, sq: { ...sq } } }
  });
  // Find a 0-coin spin position and a winning spin position on 5x3 / 10x3
  const dummy = { seed };
  let zeroSeq = -1, winSeq = -1;
  for (let i = 0; i < 100 && (zeroSeq < 0 || winSeq < 0); i++) {
    const w = PCP.slotWin164(dummy, 5, i);
    if (w === 0 && zeroSeq < 0) zeroSeq = i;
    if (w > 0 && winSeq < 0) winSeq = i;
  }
  assert(zeroSeq >= 0 && winSeq >= 0);

  const sq0 = { '1x3': 0, '5x3': zeroSeq, '10x3': 2, '50x3': 0, '100x3': 0, '250x3': 0 };
  const s0 = PCP.slim(makeRaw(sq0, 40, { spins: 20, spent: 100000, won: 40 }));
  assert(PCP.setSlotPolicy213(s0, '10'));
  const b = {
    rules: 216,
    policy: '10',
    owner: PCP.ugOwner(s0),
    reserve: 500,
    turns: 0,
    won: 0,
    sq: copy(s0.casino.sq),
    slotN: Object.freeze(copy(s0.casino.slotN)),
    free: s0.casino.free,
    bonus: s0.casino.bonus,
    picks: [{ mult: 5, steps: 2 }, { mult: 10, steps: 1 }]
  };
  const a = { turns: 0, won: 0 };

  // Spin 1 (0-coin spin at 5x3:zeroSeq)
  const d1 = PCP.slotDebit212(s0, b);
  assert.deepEqual(plain(d1), { m: 5, key: '5x3', cost: 12500 });
  a.wait = { m: 5, key: '5x3', at: zeroSeq, coins: 40, cost: 12500, spins: 20, spent: 100000, won: 40, free: 3, owner: b.owner };

  // Duplicate pre-spin snapshot -> pending
  expectReceipt(s0, a, b, 'pending', 'duplicate pre-spin');

  // Torn pending snapshots (sq unchanged, but coins or slotN changed!) -> MUST be invalid, not pending
  const tornCoins = copy(s0); tornCoins.casino.coins += 5;
  expectReceipt(tornCoins, a, b, 'invalid', 'pending with external coin change');
  const tornSpins = copy(s0); tornSpins.casino.slotN.spins += 1;
  expectReceipt(tornSpins, a, b, 'invalid', 'pending with slotN.spins ahead');
  const tornSpent = copy(s0); tornSpent.casino.slotN.spent += 12500;
  expectReceipt(tornSpent, a, b, 'invalid', 'pending with slotN.spent ahead');
  const tornBack = copy(s0); tornBack.casino.slotN.spins -= 1;
  expectReceipt(tornBack, a, b, 'invalid', 'pending with regressed slotN.spins');

  // Out-of-order: spin 2 arrives before spin 1 (sq +2, spins +2)
  const oooDouble = copy(s0);
  oooDouble.casino.sq['5x3'] = zeroSeq + 2;
  oooDouble.casino.slotN = { spins: 22, spent: 125000, won: 40 + PCP.slotWin164(dummy, 5, zeroSeq + 1) };
  oooDouble.casino.coins = 40 + PCP.slotWin164(dummy, 5, zeroSeq + 1);
  expectReceipt(oooDouble, a, b, 'invalid', 'out-of-order spin 2 before spin 1');

  // Out-of-order: wrong lane (10x3) advanced before 5x3
  const oooLane = copy(s0);
  const w10 = PCP.slotWin164(dummy, 10, 2);
  oooLane.casino.sq['10x3'] = 3;
  oooLane.casino.slotN = { spins: 21, spent: 125000, won: 40 + w10 };
  oooLane.casino.coins = 40 + w10;
  expectReceipt(oooLane, a, b, 'invalid', 'out-of-order 10x3 before 5x3');

  // Lagged/downgraded slotN on 0-coin spin (sq advanced, coins matched +0, but slotN lagged or disappeared!)
  const laggedN = copy(s0);
  laggedN.casino.sq['5x3'] = zeroSeq + 1;
  expectReceipt(laggedN, a, b, 'invalid', '0-coin spin with lagged slotN');
  const droppedN = copy(laggedN);
  droppedN.casino.slotN = null;
  expectReceipt(droppedN, a, b, 'invalid', 'downgraded missing slotN');

  // Valid spin 1 receipt (0-coin win, exact slotN increment)
  const s1 = PCP.slim(makeRaw({ ...sq0, '5x3': zeroSeq + 1 }, 40, { spins: 21, spent: 112500, won: 40 }, 2000000)); // money unchanged due to +12500 passive gold
  expectReceipt(s1, a, b, 'ok', 'valid 0-coin spin 1');
  assert.equal(a.turns, 1);
  assert.equal(a.won, 0);
  assert.deepEqual(plain(b.slotN), { spins: 21, spent: 112500, won: 40 });

  // Duplicate delivery of s1 after ok (a.wait is null) -> invalid
  expectReceipt(s1, a, b, 'invalid', 'duplicate delivery after ok');
  // Late stale s0 before debiting spin 2 -> slotDebit212 MUST return null
  assert.equal(PCP.slotDebit212(s0, b), null, 'stale s0 rejected before spin 2');

  // Spin 2 starts on s1
  const d2 = PCP.slotDebit212(s1, b);
  assert.deepEqual(plain(d2), { m: 5, key: '5x3', cost: 12500 });
  a.wait = { m: 5, key: '5x3', at: zeroSeq + 1, coins: 40, cost: 12500, slotN: copy(s1.casino.slotN) };

  // Late s0 arrives mid-spin 2 (regression!) -> invalid, preserves a.wait & b
  expectReceipt(s0, a, b, 'invalid', 'late s0 during spin 2');
  assert.ok(a.wait, 'wait preserved after late s0');
  // Stale w.spins disagreeing with b.slotN -> invalid
  const staleWaitA = { turns: 1, won: 0, wait: { ...a.wait, spins: 20 } };
  const s2 = PCP.slim(makeRaw(
    { ...sq0, '5x3': zeroSeq + 2 },
    40 + PCP.slotWin164(dummy, 5, zeroSeq + 1),
    { spins: 22, spent: 125000, won: 40 + PCP.slotWin164(dummy, 5, zeroSeq + 1) },
    1975000
  ));
  expectReceipt(s2, staleWaitA, b, 'invalid', 'mismatched flat wait.spins vs b.slotN');
  // Contradictory wait.slotN vs wait.spent -> invalid
  const badWaitA = { turns: 1, won: 0, wait: { ...a.wait, spent: 99999 } };
  expectReceipt(s2, badWaitA, b, 'invalid', 'contradictory wait.slotN vs wait.spent');
  // Valid s2 confirms ok
  expectReceipt(s2, a, b, 'ok', 'valid spin 2');
  assert.equal(a.turns, 2);
  assert.equal(b.picks.length, 1);
  assert.equal(b.picks[0].mult, 10);

  // Spin 3 switches lane to 10x3; late s1 arrives during spin 3 -> invalid; valid s3 -> ok
  const d3 = PCP.slotDebit212(s2, b);
  assert.deepEqual(plain(d3), { m: 10, key: '10x3', cost: 25000 });
  a.wait = { m: 10, key: '10x3', coins: s2.casino.coins };
  expectReceipt(s1, a, b, 'invalid', 'late s1 during lane-switched spin 3');
  const s3 = PCP.slim(makeRaw(
    { ...sq0, '5x3': zeroSeq + 2, '10x3': 3 },
    s2.casino.coins + w10,
    { spins: 23, spent: 150000, won: s2.casino.slotN.won + w10 },
    1950000
  ));
  expectReceipt(s3, a, b, 'ok', 'valid spin 3 after lane switch');
  assert.equal(a.turns, 3);
  assert.equal(b.picks.length, 0);
  console.log('PASS 2: late, stale, duplicate, torn-pending, out-of-order, and 0-coin receipt checks');
}

// ============================================================================
// 3. Account switching (换号) & linkSide / lockOnly isolation
// ============================================================================
{
  const makeSnap = (id, since, linkSide = null) => PCP.slim({
    trainer: { id, since },
    money: 500000,
    link: linkSide ? { side: linkSide } : null,
    items: { coin: 20 },
    casino: { free: 2, bonus: 0, n: { spins: 5, spent: 12500, won: 20, sq: { '1x3': 5 } } }
  });
  const sA = makeSnap('acct-A', 100);
  const sB = makeSnap('acct-B', 100); // identical money/coins/sq/slotN/free, different id
  const sC = makeSnap('acct-A', 101); // different since
  assert(PCP.setSlotPolicy213(sA, 'optimal'));
  const b = PCP.slotBudget212(sA, 100000);
  assert(b && b.owner === PCP.ugOwner(sA));
  assert.deepEqual(plain(b.slotN), { spins: 5, spent: 12500, won: 20 });
  assert.equal(b.free, 2);
  assert.equal(b.bonus, 0);

  // Switch account before debit
  assert.equal(PCP.slotDebit212(sB, b), null, 'different id blocked on debit');
  assert.equal(PCP.slotDebit212(sC, b), null, 'different since blocked on debit');
  assert.equal(PCP.slotDebit212({ ...sA, seed: null }, b), null, 'null seed blocked on debit');
  assert.equal(PCP.slotDebit212({ ...sA, seed: { since: '', id: '' } }, b), null, 'empty seed blocked on debit');
  assert.equal(PCP.slotDebit212({ ...sA, lockOnly: true }, b), null, 'lockOnly blocked on debit');
  assert.equal(PCP.slotBudget212({ ...sA, seed: { since: '', id: '' } }, 10000), null, 'empty seed blocked on budget');
  assert.equal(PCP.slotBudget212({ ...sA, lockOnly: true }, 10000), null, 'lockOnly blocked on budget');

  // Switch account mid-spin (even if sq/coins/slotN match Account A's expected spin!)
  const d = PCP.slotDebit212(sA, b);
  assert(d);
  b.wait = { m: d.m, key: d.key, coins: sA.casino.coins, owner: b.owner };
  const winA = PCP.slotWin164(sA, d.m, b.sq[d.key]);
  const fakeNextB = copy(sB);
  fakeNextB.casino.sq[d.key] = b.sq[d.key] + 1;
  fakeNextB.casino.coins += winA;
  fakeNextB.casino.slotN = { spins: 6, spent: 12500 + d.cost, won: 20 + winA };
  expectReceipt(fakeNextB, b, b, 'invalid', 'account switch id mid-spin');
  expectReceipt({ ...fakeNextB, seed: { id: 'acct-A', since: 101 } }, b, b, 'invalid', 'account switch since mid-spin');
  expectReceipt({ ...fakeNextB, seed: null }, b, b, 'invalid', 'missing seed mid-spin');
  expectReceipt({ ...fakeNextB, seed: { since: '', id: '' } }, b, b, 'invalid', 'empty seed mid-spin');
  expectReceipt({ ...fakeNextB, lockOnly: true }, b, b, 'invalid', 'lockOnly mid-spin');

  // Explicit w.owner mismatch even if legacy b omitted b.owner
  const legacyNoOwnerB = { ...copy(b), owner: undefined, wait: undefined };
  const waitWithOwnerA = { turns: 0, won: 0, wait: { m: d.m, key: d.key, coins: sA.casino.coins, owner: b.owner } };
  expectReceipt(fakeNextB, waitWithOwnerA, legacyNoOwnerB, 'invalid', 'w.owner blocks account switch');

  // linkSide switch (null -> to, from -> to, from -> null)
  const sTo = makeSnap('acct-A', 100, 'to');
  const sFrom = makeSnap('acct-A', 100, 'from');
  assert.equal(PCP.slotDebit212(sTo, b), null, 'linkSide null->to blocked on debit');
  const fakeNextTo = copy(fakeNextB); fakeNextTo.seed = copy(sA.seed); fakeNextTo.linkSide = 'to';
  expectReceipt(fakeNextTo, b, b, 'invalid', 'linkSide null->to blocked on receipt');

  const bFrom = PCP.slotBudget212(sFrom, 100000);
  assert(bFrom && bFrom.linkSide === 'from');
  assert(PCP.slotDebit212(sFrom, bFrom), 'same linkSide from allowed');
  assert.equal(PCP.slotDebit212(sTo, bFrom), null, 'linkSide from->to blocked');
  assert.equal(PCP.slotDebit212(sA, bFrom), null, 'linkSide from->null blocked');
  console.log('PASS 3: account switch (id/since/empty/null/lockOnly/w.owner) and linkSide isolation');
}

// ============================================================================
// 4. Special / Free rounds (特殊免费) & corrupted ledger rejection
// ============================================================================
{
  const seed = { since: 88, id: 'free481' };
  const baseRaw = {
    trainer: { ...seed },
    money: 500000,
    items: { coin: 30 },
    casino: { free: 7, bonus: 0, n: { spins: 10, spent: 25000, won: 30, sq: { '1x3': 10 } } }
  };
  const s0 = PCP.slim(baseRaw);
  assert.equal(s0.casino.free, 7);
  assert.equal(s0.casino.bonus, 0);
  assert(PCP.setSlotPolicy213(s0, 'optimal'));
  const b = PCP.slotBudget212(s0, 100000);
  assert(b);
  const d = PCP.slotDebit212(s0, b);
  assert(d);
  b.wait = { m: d.m, key: d.key, coins: s0.casino.coins };
  const at = b.sq[d.key];
  const win = PCP.slotWin164(s0, d.m, at);

  const validNext = () => {
    const s = copy(s0);
    s.money -= d.cost;
    s.casino.sq[d.key] = at + 1;
    s.casino.coins += win;
    s.casino.slotN = { spins: 11, spent: 25000 + d.cost, won: 30 + win };
    return s;
  };

  // 4a. Special free spin: 0₽ spent (spent unchanged)
  const freeSpinZeroSpent = validNext();
  freeSpinZeroSpent.casino.slotN.spent = 25000;
  expectReceipt(freeSpinZeroSpent, b, b, 'invalid', 'free spin with 0 spent');

  // 4b. Discounted / double-charged bet (wrong spent delta)
  const halfCost = validNext();
  halfCost.casino.slotN.spent = 25000 + d.cost / 2;
  expectReceipt(halfCost, b, b, 'invalid', 'discounted bet');
  const doubleCost = validNext();
  doubleCost.casino.slotN.spent = 25000 + d.cost * 2;
  expectReceipt(doubleCost, b, b, 'invalid', 'double-charged bet');

  // 4c. Special free re-spin (spins did not increment)
  const freeRespin = validNext();
  freeRespin.casino.slotN.spins = 10;
  expectReceipt(freeRespin, b, b, 'invalid', 'free respin without spins increment');

  // 4d. Special 2x bonus payout (won and coins both boosted, or diverged)
  const bonusPayout = validNext();
  const boost = win > 0 ? win : 10;
  bonusPayout.casino.coins += boost;
  bonusPayout.casino.slotN.won += boost;
  expectReceipt(bonusPayout, b, b, 'invalid', 'bonus boosted payout');
  const splitWon = validNext();
  splitWon.casino.slotN.won += 5;
  expectReceipt(splitWon, b, b, 'invalid', 'slotN.won diverged from coins');

  // 4e. Free ball count mutated during slot spin (7 -> 6 or 7 -> 8)
  const freeConsumed = validNext();
  freeConsumed.casino.free = 6;
  expectReceipt(freeConsumed, b, b, 'invalid', 'casino.free decremented mid-spin');
  const freeGranted = validNext();
  freeGranted.casino.free = 8;
  expectReceipt(freeGranted, b, b, 'invalid', 'casino.free incremented mid-spin');
  const freeDropped = validNext();
  delete freeDropped.casino.free;
  expectReceipt(freeDropped, b, b, 'invalid', 'casino.free dropped mid-spin');

  // 4f. Free ball count mutated EVEN on snapshot without slotN
  const bFreeOnly = { ...copy(b), slotN: undefined, wait: { m: d.m, key: d.key, coins: s0.casino.coins } };
  const sFreeOnlyBad = copy(freeConsumed);
  sFreeOnlyBad.casino.slotN = null;
  expectReceipt(sFreeOnlyBad, bFreeOnly, bFreeOnly, 'invalid', 'casino.free mutation caught even without slotN');

  // 4g. Special bonus flag non-zero (bonus: 1) blocks budget, debit, AND receipt
  const sBonusRaw = copy(baseRaw);
  sBonusRaw.casino.bonus = 1;
  const sBonus = PCP.slim(sBonusRaw);
  assert.equal(sBonus.casino.bonus, 1);
  assert.equal(PCP.slotBudget212(sBonus, 100000), null, 'bonus>0 blocked on budget');
  assert.equal(PCP.slotDebit212(sBonus, b), null, 'bonus>0 blocked on debit');
  const bonusMidSpin = validNext();
  bonusMidSpin.casino.bonus = 1;
  expectReceipt(bonusMidSpin, b, b, 'invalid', 'bonus>0 blocked on receipt');

  // 4h. Fresh save spin 1 with special free spin (0 spent) & torn pending caught via totalSqBefore===0 baseline
  const freshS0 = PCP.slim({
    trainer: { ...seed },
    money: 500000,
    items: { coin: 0 },
    casino: { free: 4, bonus: 0 }
  });
  const bFresh = PCP.slotBudget212(freshS0, 100000);
  assert(bFresh && bFresh.slotN === undefined && bFresh.free === 4);
  const dFresh = PCP.slotDebit212(freshS0, bFresh);
  bFresh.wait = { m: dFresh.m, key: dFresh.key, coins: 0 };
  const tornFreshPending = PCP.slim({
    trainer: { ...seed },
    money: 500000,
    items: { coin: 0 },
    casino: { free: 4, bonus: 0, n: { spins: 1, spent: dFresh.cost, won: 0, sq: {} } }
  });
  expectReceipt(tornFreshPending, bFresh, bFresh, 'invalid', 'fresh save torn pending with slotN ahead');
  const winFresh = PCP.slotWin164(freshS0, dFresh.m, 0);
  const badFreshS1 = PCP.slim({
    trainer: { ...seed },
    money: 500000,
    items: { coin: winFresh },
    casino: { free: 4, bonus: 0, n: { spins: 1, spent: 0, won: winFresh, sq: { [dFresh.key]: 1 } } }
  });
  expectReceipt(badFreshS1, bFresh, bFresh, 'invalid', 'fresh save spin 1 with 0 spent rejected');
  // Wrong w.cost & null/malformed arguments fail closed without throwing
  const badCostA = { turns: 0, won: 0, wait: { m: dFresh.m, key: dFresh.key, coins: 0, cost: dFresh.cost - 1 } };
  const okFreshS1 = PCP.slim({
    trainer: { ...seed },
    money: 500000 - dFresh.cost,
    items: { coin: winFresh },
    casino: { free: 4, bonus: 0, n: { spins: 1, spent: dFresh.cost, won: winFresh, sq: { [dFresh.key]: 1 } } }
  });
  expectReceipt(okFreshS1, badCostA, bFresh, 'invalid', 'mismatched w.cost rejected');
  assert.equal(PCP.slotDebit212(freshS0, null), null);
  assert.equal(PCP.slotReceipt212(okFreshS1, null, bFresh), 'invalid');
  assert.equal(PCP.slotReceipt212(okFreshS1, bFresh, null), 'invalid');
  assert.equal(PCP.slotReceipt212(null, bFresh, bFresh), 'invalid');

  // 4i. Corrupted raw fields (negative, NaN, float, string, partial n) fail closed
  for (const badCasino of [
    { free: -1, bonus: 0, n: { spins: 1, spent: 2500, won: 0, sq: { '1x3': 1 } } },
    { free: 1.5, bonus: 0, n: { spins: 1, spent: 2500, won: 0, sq: { '1x3': 1 } } },
    { free: 0, bonus: -1, n: { spins: 1, spent: 2500, won: 0, sq: { '1x3': 1 } } },
    { free: 0, bonus: 0, n: { spins: 1, spent: -2500, won: 0, sq: { '1x3': 1 } } },
    { free: 0, bonus: 0, n: { spins: NaN, spent: 2500, won: 0, sq: { '1x3': 1 } } },
    { free: 0, bonus: 0, n: { spins: 1, sq: { '1x3': 1 } } } // missing spent/won
  ]) {
    const badSnap = PCP.slim({ trainer: { ...seed }, money: 500000, items: { coin: 0 }, casino: badCasino });
    assert.equal(PCP.slotBudget212(badSnap, 100000), null, 'corrupted raw blocked on budget');
    assert.equal(PCP.slotDebit212(badSnap, b), null, 'corrupted raw blocked on debit');
    expectReceipt(badSnap, b, b, 'invalid', 'corrupted raw blocked on receipt');
  }

  // 4j. Valid spin with free=7 preserved passes!
  expectReceipt(validNext(), b, b, 'ok', 'valid spin with free=7 unchanged');
  console.log('PASS 4: special/free rounds (0 spent, wrong cost, respin, bonus payout, free mutation, bonus>0, corrupt n)');
}

// ============================================================================
// 5. Multi-multiplier matrix (6 policies + 6x6 lanes + unexpected lane keys)
// ============================================================================
{
  let totalPolicySpins = 0;
  for (const policy of ['optimal', 'split', '10', '50', '100', 'fast']) {
    const raw = {
      trainer: { since: 42, id: 'mult481-' + policy },
      money: 2000000,
      items: { coin: 17 },
      casino: {
        free: 5,
        bonus: 0,
        n: {
          spins: 13,
          spent: 100000,
          won: 50,
          sq: { '1x3': 3, '5x3': 7, '10x3': 2, '50x3': 1, '100x3': 0, '250x3': 0 }
        }
      }
    };
    let s = PCP.slim(raw);
    assert(PCP.setSlotPolicy213(s, policy));
    const plan = PCP.slotBudget212(s, 1000000);
    assert(plan && plan.picks.length > 0 && plan.slotN);
    const startSpent = s.casino.slotN.spent;
    const startWon = s.casino.slotN.won;
    const startSpins = s.casino.slotN.spins;
    let spent = 0, won = 0, turns = 0;
    while (plan.picks.length) {
      const debit = PCP.slotDebit212(s, plan);
      assert(debit, 'debit failed for ' + policy);
      const at = plan.sq[debit.key];
      plan.wait = { m: debit.m, key: debit.key, coins: s.casino.coins };

      // Inject unexpected extra lane key (e.g. '5x1': 1) -> must be rejected
      const badLane = copy(s);
      badLane.casino.sq['5x1'] = 1;
      assert.equal(PCP.slotDebit212(badLane, plan), null, 'extra lane key rejected on debit');
      expectReceipt(badLane, plan, plan, 'invalid', 'extra lane key rejected on receipt');

      // Advance raw save like 0.6.32 Qs()
      const deltaWin = PCP.slotWin164(s, debit.m, at);
      raw.money -= debit.cost;
      raw.items.coin += deltaWin;
      raw.casino.n.sq[debit.key] = at + 1;
      raw.casino.n.spins += 1;
      raw.casino.n.spent += debit.cost;
      raw.casino.n.won += deltaWin;
      s = PCP.slim(raw);
      expectReceipt(s, plan, plan, 'ok', policy + ' spin #' + turns);
      spent += debit.cost;
      won += deltaWin;
      turns++;
      totalPolicySpins++;
    }
    assert.equal(s.casino.slotN.spins - startSpins, turns);
    assert.equal(s.casino.slotN.spent - startSpent, spent);
    assert.equal(s.casino.slotN.won - startWon, won);
    assert.equal(plan.won, won);
    assert.equal(plan.turns, turns);
    assert.equal(spent, plan.cost);
    assert.equal(s.casino.free, 5);
    if (policy === 'optimal') assert.equal(won, plan.out);
  }
  // Invalid multiplier & non-integer steps
  const sBad = PCP.slim({
    trainer: { since: 1, id: 'badm' },
    money: 100000,
    items: { coin: 0 },
    casino: { free: 0, bonus: 0, n: { spins: 0, spent: 0, won: 0, sq: {} } }
  });
  const bBadM = {
    owner: PCP.ugOwner(sBad), reserve: 0, turns: 0, won: 0,
    sq: { '7x3': 0 }, picks: [{ mult: 7, steps: 1 }],
    wait: { m: 7, key: '7x3', coins: 0 }
  };
  assert.equal(PCP.slotDebit212(sBad, bBadM), null);
  expectReceipt(sBad, bBadM, bBadM, 'invalid', 'invalid mult 7');
  const bFloatSteps = {
    owner: PCP.ugOwner(sBad), reserve: 0, turns: 0, won: 0,
    sq: { '5x3': 0 }, picks: [{ mult: 5, steps: 1.5 }],
    wait: { m: 5, key: '5x3', coins: 0 }
  };
  assert.equal(PCP.slotDebit212(sBad, bFloatSteps), null);
  expectReceipt(sBad, bFloatSteps, bFloatSteps, 'invalid', 'non-integer steps');
  console.log('PASS 5: all 6 policies multi-multiplier accounting (' + totalPolicySpins + ' spins) + invalid mult/lane guards');
}

// ============================================================================
// 6. Backward compatibility with legacy snapshots & existing interfaces
// ============================================================================
{
  // 6a. Full tests/slots444.test.cjs legacy snapshot matrix (no slotN, no free, no bonus)
  const legacySnap = () => ({
    seed: { id: 'fixture444', since: 42 },
    money: 20000000,
    casino: { coins: 50, sq: Object.fromEntries(MULTS.map((m, i) => [laneKey(m), i * 13])) }
  });
  const legacyBatch = (s, picks) => ({
    owner: PCP.ugOwner(s),
    sq: { ...s.casino.sq },
    reserve: 500,
    turns: 0,
    won: 0,
    picks: picks.map(mult => ({ mult, steps: 1 }))
  });
  let legacySpins = 0;
  for (const pilot of [false, true]) {
    for (const m of MULTS) {
      for (const other of MULTS) {
        const s = legacySnap();
        const b = legacyBatch(s, [m, other, m]);
        const a = pilot ? { turns: 0, won: 0 } : b;
        const initial = copy(s);
        for (const mult of [m, other, m]) {
          const debit = PCP.slotDebit212(s, b);
          const cost = mult * BASE_BET;
          const k = laneKey(mult);
          const at = b.sq[k];
          const coins = s.casino.coins;
          assert.deepEqual(plain(debit), { m: mult, key: k, cost });
          for (const money of [b.reserve + cost - 1, NaN, Infinity, -1]) {
            assert.equal(PCP.slotDebit212({ ...s, money }, b), null);
          }
          assert.deepEqual(plain(PCP.slotDebit212({ ...s, money: b.reserve + cost }, b)), plain(debit));
          a.wait = { m: mult, key: k, coins, ...(pilot ? { at, cost } : {}) };
          for (let i = 0; i < 3; i++) expectReceipt(s, a, b, 'pending');
          const stale = copy(s);
          s.money -= cost;
          s.casino.sq[k]++;
          s.casino.coins += PCP.slotWin164(s, mult, at);
          for (const change of [-1, 1]) {
            const wrong = copy(s); wrong.casino.coins += change;
            expectReceipt(wrong, a, b, 'invalid');
            const jump = copy(s); jump.casino.sq[k] = at + 2 * change;
            expectReceipt(jump, a, b, 'invalid');
          }
          for (const alt of MULTS) if (alt !== mult) {
            const jumped = copy(s); jumped.casino.sq[laneKey(alt)]++;
            expectReceipt(jumped, a, b, 'invalid');
            jumped.casino.sq[k] = at;
            expectReceipt(jumped, a, b, 'invalid');
            assert.equal(PCP.slotDebit212(jumped, b), null);
          }
          expectReceipt({ ...s, seed: { id: 99, since: 42 } }, a, b, 'invalid');
          expectReceipt(s, a, b, 'ok');
          expectReceipt(s, a, b, 'invalid');
          expectReceipt(stale, a, b, 'invalid');
          assert.equal(a.wait, null);
          legacySpins++;
        }
        assert.equal(a.turns, 3);
        assert.equal(a.won, s.casino.coins - initial.casino.coins);
        assert.equal(initial.money - s.money, (2 * m + other) * BASE_BET);
        assert.equal(PCP.slotDebit212(s, b), null);
      }
    }
  }

  // 6b. Legacy UI mock shapes (tests/slot423.ui.cjs & tests/slot461.ui.cjs: casino.n has sq only)
  for (const [startSq, money, mult, key] of [[{}, 2500, 1, '1x3'], [{ '5x3': 1 }, 12500, 5, '5x3']]) {
    const rawMock = { trainer: { id: 45, since: 123 }, money, casino: { n: { sq: copy(startSq) } }, items: { coin: 0 } };
    const s0 = PCP.slim(rawMock);
    assert.equal(s0.casino.slotN, null);
    assert.equal(s0.casino.free, 0);
    assert.equal(s0.casino.bonus, 0);
    assert(PCP.setSlotPolicy213(s0, 'optimal'));
    const b = PCP.slotBudget212(s0, money);
    assert(b && b.picks[0].mult === mult);
    const d = PCP.slotDebit212(s0, b);
    assert.deepEqual(plain(d), { m: mult, key, cost: mult * BASE_BET });
    b.wait = { key, coins: 0, m: mult };
    expectReceipt(s0, b, b, 'pending');
    const at = s0.casino.sq[key] || 0;
    const win = PCP.slotWin164(s0, mult, at);
    rawMock.money -= d.cost;
    rawMock.items.coin += win;
    rawMock.casino.n.sq[key] = at + 1;
    const s1 = PCP.slim(rawMock);
    assert.equal(s1.casino.slotN, null);
    expectReceipt(s1, b, b, 'ok', 'legacy UI mock ' + key);
  }

  // 6c. Legacy batch (no b.slotN, non-zero sq) receiving new slim() snapshot upgrades cleanly
  {
    const raw = {
      trainer: { since: 42, id: 'upgrade481' },
      money: 500000,
      items: { coin: 10 },
      casino: { free: 2, bonus: 0, n: { spins: 10, spent: 25000, won: 10, sq: { '5x3': 10 } } }
    };
    const s0 = PCP.slim(raw);
    const b = {
      owner: PCP.ugOwner(s0),
      reserve: 0,
      turns: 0,
      won: 0,
      sq: copy(s0.casino.sq),
      picks: [{ mult: 5, steps: 2 }]
    };
    b.wait = { m: 5, key: '5x3', coins: 10 };
    expectReceipt(s0, b, b, 'pending', 'legacy batch pending with new snap');
    const w1 = PCP.slotWin164(s0, 5, 10);
    raw.money -= 12500; raw.items.coin += w1; raw.casino.n.sq['5x3'] = 11;
    raw.casino.n.spins = 11; raw.casino.n.spent = 37500; raw.casino.n.won = 10 + w1;
    const s1 = PCP.slim(raw);
    expectReceipt(s1, b, b, 'ok', 'legacy batch spin 1 ok & captures slotN/free');
    assert.deepEqual(plain(b.slotN), { spins: 11, spent: 37500, won: 10 + w1 });
    assert.equal(b.free, 2);
    // Spin 2 now strictly enforces slotN & free!
    b.wait = { m: 5, key: '5x3', coins: s1.casino.coins };
    const w2 = PCP.slotWin164(s1, 5, 11);
    const badS2 = copy(s1);
    badS2.casino.sq['5x3'] = 12;
    badS2.casino.coins += w2;
    badS2.casino.slotN = { spins: 12, spent: 37500, won: 10 + w1 + w2 }; // 0 spent!
    expectReceipt(badS2, b, b, 'invalid', 'upgraded batch enforces strict spent on spin 2');
  }

  // 6d. Existing select217 / budgetMemo424 compatibility (tests/arc424.test.cjs + slim() snapshots + loop=true)
  {
    const gameSrc = fs.readFileSync(path.join(ROOT,'chrome/game.js'),'utf8');
    const part = (a, b) => {
      const i = gameSrc.indexOf(a), j = gameSrc.indexOf(b, i);
      assert(i >= 0 && j > i, a);
      return gameSrc.slice(i, j);
    };
    const code = part('  function batches222(', '  function pending224(') +
      part('  const budgetMemo424=', '  function wait217(');
    const solver = (pcp, withMemo) => {
      const env = { PCP: pcp, rate217: () => 294, hourly217: () => 0 };
      vm.runInNewContext(code + (withMemo ? '' : '\nbudget424=(s,b)=>PCP.slotBudget212(s,b);'), env);
      return env.select217;
    };
    const cachedNew = solver(PCP, true);
    const refNew = solver(PCP, false);
    let checked = 0;
    for (const id of [21, 75]) {
      for (const budget of [2499, 2500, 130000, 372500, 1200000]) {
        const sLegacy = { money: budget + 3750, casino: { sq: { '1x3': id, '250x3': 11 }, coins: 12 }, seed: { since: 111, id } };
        for (const policy of ['optimal', 'fast', '10', '50', '100', 'split']) {
          assert(PCP.setSlotPolicy213(sLegacy, policy));
          for (const [mode, balls, loop] of [['quick', false, false], ['full', true, false], ['quick', true, true], ['value', true, true]]) {
            const args = [sLegacy, budget, mode, balls, loop];
            const res = cachedNew(...args);
            const ref = JSON.stringify(refNew(...args));
            assert.equal(JSON.stringify(res), ref);
            if (res) { res.sq['1x3']++; res.picks.shift(); }
            assert.equal(JSON.stringify(cachedNew(...args)), ref, 'legacy cache isolation');
            checked++;
          }
        }
      }
    }
    // Also verify select217 with NEW slim() snapshots (with slotN/free/bonus) and loop=true + active play isolation!
    const sSlim = PCP.slim({
      trainer: { id: 75, since: 111 },
      money: 500000,
      items: { coin: 12 },
      casino: { free: 4, bonus: 0, n: { spins: 20, spent: 50000, won: 40, sq: { '1x3': 10, '5x3': 10 } } }
    });
    assert(PCP.setSlotPolicy213(sSlim, 'optimal'));
    const pLoop = cachedNew(sSlim, 400000, 'value', true, true);
    assert(pLoop && pLoop.slotN && Object.isFrozen(pLoop.slotN));
    const snapBefore = JSON.stringify(pLoop);
    // Simulate a spin on pLoop via slotReceipt212 and verify cached select217 copy is untouched!
    const d0 = PCP.slotDebit212(sSlim, pLoop);
    assert(d0);
    pLoop.wait = { m: d0.m, key: d0.key, coins: sSlim.casino.coins };
    const win0 = PCP.slotWin164(sSlim, d0.m, pLoop.sq[d0.key]);
    const sSlim1 = copy(sSlim);
    sSlim1.money -= d0.cost;
    sSlim1.casino.sq[d0.key]++;
    sSlim1.casino.coins += win0;
    sSlim1.casino.slotN = { spins: 21, spent: 50000 + d0.cost, won: 40 + win0 };
    expectReceipt(sSlim1, pLoop, pLoop, 'ok', 'active spin on select217 slim plan');
    assert.equal(JSON.stringify(cachedNew(sSlim, 400000, 'value', true, true)), snapBefore, 'slotReceipt212 must not mutate cached select217 plan');

    // 6e. Real chrome/game.js spin166() stop/timeout/late-receipt path with the same PCP instance
    const sStart = gameSrc.indexOf('function spin166(){');
    const sEnd = gameSrc.indexOf('a.balance=coin;a.spinMs=', sStart);
    assert(sStart >= 0 && sEnd > sStart);
    const screen = {
      dataset: { tab: 'slots' },
      querySelector: q =>
        q === '.cs-slots .cs-mult' || q === '.cs-slots .cs-start'
          ? { disabled: false, getClientRects: () => [1] }
          : null
    };
    const state = copy(sSlim);
    const batch = {
      owner: PCP.ugOwner(state),
      sq: copy(state.casino.sq),
      slotN: Object.freeze(copy(state.casino.slotN)),
      free: state.casino.free,
      bonus: state.casino.bonus,
      reserve: 500,
      turns: 0,
      won: 0,
      at: 0,
      picks: [{ mult: 5, steps: 1 }],
      wait: { key: '5x3', coins: state.casino.coins, m: 5 }
    };
    const env = {
      PCP,
      manual166: batch,
      saveSnapshot: state,
      Date: { now: () => 2000 },
      dead: () => false,
      paused: false,
      pureAFK: false,
      panelActive: false,
      document: { querySelector: q => (q === '#screen-casino.active' ? screen : null), hasFocus: () => true },
      navigator: { onLine: true },
      tabOwner: { tick: () => true },
      conflict103: () => false,
      window: {},
      candyOwns166: () => false,
      wildDomGuard207: () => false,
      AUTO: {},
      reason169: () => '',
      end166: msg => { env.manual166 = null; return msg; }
    };
    env.qs588=q=>env.document.querySelector(q);
    vm.runInNewContext(
      gameSrc.slice(gameSrc.indexOf('function casinoBattle461('), gameSrc.indexOf('function pushGuard425(')) +
      gameSrc.slice(sStart, sEnd) + 'return "advanced"}throw Error("unexpected next spin")}',
      env
    );
    assert.equal(env.spin166(), undefined, 'spin166 pending');
    state.casino.free = 3; // free mutated mid-spin!
    assert.match(env.spin166(), /进度异常/, 'spin166 catches free mutation');
    assert.equal(env.manual166, null);
    state.casino.free = 4;
    env.manual166 = batch;
    env.Date.now = () => 60001;
    assert.match(env.spin166(), /超时/, 'spin166 timeout');
    const w5 = PCP.slotWin164(state, 5, state.casino.sq['5x3']++);
    state.casino.coins += w5;
    state.casino.slotN = { spins: 21, spent: 62500, won: 40 + w5 };
    assert.equal(env.spin166(), undefined, 'late receipt after timeout ignored');
    assert.equal(batch.turns, 0);

    console.log('PASS 6: legacy compat (' + legacySpins + ' slots444 spins + slot423/461 mocks + ' + checked + ' arc424 plans + slim select217 + spin166)');
  }
}

console.log('ALL PASS slots484 (0.6.32 differential + receipts)');
