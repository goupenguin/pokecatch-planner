'use strict';
// Offline synthetic regression suite for friend lend activation/expiry/.i,
// Paris cross-day fl.day handling, omitted friend pts, account/offline/refresh
// guards, daily quotas, selected loans and zero redundant computation.
// Strictly synthetic fixtures only; never reads real saves or network.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.resolve(__dirname, '..');
const CHROME = path.join(ROOT, 'chrome');
const sp = JSON.parse(fs.readFileSync(path.join(CHROME, 'data', 'species.json'), 'utf8')).sp;
const coreSrc = fs.readFileSync(path.join(CHROME, 'core.js'), 'utf8');
const gameSrc = fs.readFileSync(path.join(CHROME, 'game.js'), 'utf8');

function sliceGame(startMarker, endMarker) {
  const start = gameSrc.indexOf(startMarker);
  const end = gameSrc.indexOf(endMarker, start);
  assert(start >= 0 && end > start, 'Missing game.js slice: ' + startMarker);
  return gameSrc.slice(start, end);
}

function loadCore() {
  const ctx = vm.createContext({
    console, performance, Date, Intl, Math, JSON, Map, Set, WeakMap,
    Array, Object, Number, String, Boolean, RegExp, Error,
    setTimeout, clearTimeout
  });
  ctx.self = ctx.window = ctx.globalThis = ctx;
  vm.runInContext(coreSrc, ctx, { filename: 'core.js' });
  return ctx.PCP;
}

function loadGameFriendHelpers(env = {}) {
  const { window: customWin, ...rest } = env;
  const ctx = vm.createContext({
    console, performance, Date, Intl, Math, JSON, Map, Set, WeakMap,
    Array, Object, Number, String, Boolean, RegExp, Error, Promise,
    setTimeout, clearTimeout,
    swallow588() {},
    ...rest
  });
  ctx.self = ctx.window = ctx.globalThis = ctx;
  vm.runInContext(coreSrc, ctx, { filename: 'core.js' });
  if (customWin) ctx.window = customWin;
  const parts = [
    sliceGame('const busyCell620=', 'let fillOpenPicker='),
    'let bridgeFriends570=null,bridgePromise570=null,bridgeState709=null;',
    sliceGame('function bridgeOwner570(', 'async function refreshFriendBridge570('),
    sliceGame('function cloudLiveList566(', '// A missing badge is not a zero.'),
    sliceGame('function cloudRead566(', 'verifyLoansMem566='),
    'globalThis.__h773 = { friendCard472, friendOffers677, cloudFriendTier555, canBorrow472, verifyOffer472, cloudLiveList566, cloudRead566, sameFriend472, setBridge: b => { bridgeFriends570 = b; } };'
  ].join('\n');
  vm.runInContext(parts, ctx, { filename: 'game-friend-helpers.js' });
  return { PCP: ctx.PCP, ctx, h: ctx.__h773 };
}
const plain = v => JSON.parse(JSON.stringify(v));

function makeSnap(day, seed = { id: 'syn-owner-a', since: 100 }, extra = {}) {
  const mons = [1, 4, 7, 25, 130, 149].map((i, k) => ({ u: 'own' + k, i, l: 100, r: 5, s: 0, w: 'box' }));
  return {
    seed,
    mons,
    team: mons.map(m => m.u),
    eventTeams: {},
    story: { chapter: 101, unlocked: 101, badges: ['Maître Kalos'] },
    under: { day, slots: [], used: {}, sent: 0, extra: 1, next: ['flooded'], regionBlocked: [], best: 150 },
    ...extra
  };
}

function makeLiveRoot({
  trainer = { id: 'syn-owner-a', since: 100 },
  now = Date.parse('2026-12-31T00:05:00Z'),
  fl = { day: '2026-12-31', used: {}, under: {}, raid: 0, fp: {} },
  list = [],
  loaded = true,
  user = { id: 'syn-owner-a' },
  onLine = true,
  ONLINE = 1,
  isTest = false
} = {}) {
  return {
    navigator: { onLine },
    ONLINE,
    Game: {
      S: { trainer, fl },
      time: () => now,
      isLegend: id => !!sp[id]?.L
    },
    Cloud: {
      user,
      friends: { loaded, nextIn: 3600000, list, ...(isTest ? { isTest: true } : {}) }
    },
    FriendLend: { regionOk: id => id !== 150 },
    FriendGifts: { level: pts => [1, 15, 40, 80].filter(n => pts >= n).length }
  };
}

test('empty first date, calendar boundaries and isolated page bridge', () => {
  const P=loadCore();
  assert.equal(P.isParisDay773(''),false);
  for(const s of ['2027-02-29','2026-11-31','bad',null,undefined,0])assert.equal(P.isParisDay773(s),false);
  assert.equal(P.isParisDay773('2028-02-29'),true);
  assert.deepEqual(plain(P.friendLendNow773({length:1,0:{u:42}},'2028-02-29')),[]);
  const trainer={id:'sample',since:12}, owner=P.ugOwner({seed:trainer});
  const root=makeLiveRoot({trainer,now:Date.parse('2026-12-30T23:00:01Z'),list:[
    {status:'accepted',uid:'demo',since:11,lend:[{u:1,i:9,level:82,f:'2026-12-31'},{u:2,id:6,level:91,e:'2026-12-31'}]}
  ]});
  const read=vm.runInNewContext('('+P.friendPage662.toString()+')',{window:root});
  assert.deepEqual(plain(read(owner,'cards').cards.map(m=>m.i)),[9]);
});

test('D2: legacy & 0.6.401 lend activation (f), expiry (e), .i mapping across Paris midnight', () => {
  const PCP = loadCore();
  const seed = { id: 'syn-d2', since: 50 };
  const owner = PCP.ugOwner({ seed });
  const legacyOffer = { u: 'keep1', id: 94, level: 100, rank: 5, shiny: false };
  const expiringOffer = { u: 'old1', id: 6, level: 100, rank: 5, shiny: true, sb: 18, e: '2026-12-31' };
  const activatingOffer = { u: 'new1', i: 9, level: 100, rank: 4, shiny: true, sb: 16, taste: { h: 'atk', up: { spa: 25 } }, f: '2026-12-31' };
  const futureOffer = { u: 'fut1', i: 130, level: 100, rank: 5, shiny: false, f: '2027-01-01' };
  const badDateOffer = { u: 'bad1', i: 149, level: 100, rank: 5, f: '2026-02-29' };
  const badExpOffer = { u: 'bad2', id: 149, level: 100, rank: 5, e: '' };
  const friend = {
    uid: 'alice', status: 'accepted', name: 'Alice#0001', pts: 80, since: 100,
    lend: [expiringOffer, activatingOffer, legacyOffer, futureOffer, badDateOffer, badExpOffer]
  };

  // Shared helper: Day 1 (2026-12-30, 23:59:59 CET)
  const day1 = PCP.friendLendNow773(friend.lend, '2026-12-30');
  assert.deepEqual(plain(day1.map(o => [o.u, o.id])), [['old1', 6], ['keep1', 94]]);
  assert.equal(day1[1], legacyOffer, 'legacy offer without .i is not redundantly cloned');

  // Shared helper: Day 2 (2026-12-31, 00:00:00 CET)
  const day2 = PCP.friendLendNow773(friend.lend, '2026-12-31');
  assert.deepEqual(plain(day2.map(o => [o.u, o.id])), [['new1', 9], ['keep1', 94]]);
  assert.equal(day2[0].sb, 16);
  assert.equal(day2[0].taste.up.spa, 25);

  // Shared helper: invalid target day returns empty
  assert.deepEqual(plain(PCP.friendLendNow773(friend.lend, 'invalid')), []);

  // friendPage662 on Day 1 vs Day 2 (cards, local, directory) — also check serialized execution
  const serializedRead = (o, k, r) => vm.runInNewContext('(' + PCP.friendPage662.toString() + ')(o,k,r)', { o, k, r, Intl, Date, Math, Map, Set, Array, Object, Number, String, JSON });

  const rootDay1 = makeLiveRoot({
    trainer: seed,
    now: Date.parse('2026-12-30T22:59:59Z'), // 23:59:59 CET -> 2026-12-30
    fl: { day: '2026-12-30', used: {}, under: {}, raid: 0, fp: {} },
    list: [friend]
  });
  const beforeDay1 = JSON.stringify(rootDay1);
  assert.deepEqual(plain(serializedRead(owner, 'cards', rootDay1).cards.map(c => c.i)), [6, 94]);
  assert.deepEqual(plain(serializedRead(owner, 'local', rootDay1).list[0].lend.map(o => o.id)), [6, 94]);
  assert.equal(serializedRead(owner, 'directory', rootDay1).friends[0].lendCount, 2);
  assert.equal(JSON.stringify(rootDay1), beforeDay1, 'friendPage662 must never mutate Game.S');

  const rootDay2 = makeLiveRoot({
    trainer: seed,
    now: Date.parse('2026-12-30T23:00:00Z'), // 00:00:00 CET -> 2026-12-31
    fl: { day: '2026-12-31', used: {}, under: {}, raid: 0, fp: {} },
    list: [friend]
  });
  assert.deepEqual(plain(serializedRead(owner, 'cards', rootDay2).cards.map(c => c.i)), [9, 94]);
  assert.deepEqual(plain(serializedRead(owner, 'local', rootDay2).list[0].lend.map(o => o.id)), [9, 94]);
  assert.equal(serializedRead(owner, 'directory', rootDay2).friends[0].lendCount, 2);

  // game.js friendOffers677, friendCard472, verifyOffer472, cloudRead566
  const snapDay2 = makeSnap('2026-12-31', seed);
  const { h } = loadGameFriendHelpers({
    navigator: rootDay2.navigator,
    ONLINE: 1,
    saveSnapshot: snapDay2,
    window: rootDay2
  });
  const offersMap = h.friendOffers677();
  assert.deepEqual([...offersMap.keys()].sort(), ['f:alice:keep1', 'f:alice:new1']);
  assert.equal(offersMap.get('f:alice:new1').id, 9);

  // friendCard472 matches newly activated .i offer and recovers sb & taste
  const header = { matches: () => true, querySelector: () => ({ textContent: '4' }) };
  const grid = { previousElementSibling: header };
  const cell = {
    dataset: { uid: 'f:alice:new1' },
    hidden: false,
    matches: () => false,
    closest: q => q === '.evt-lend-grid' ? grid : null,
    getAttribute: () => null,
    querySelector: q => q === '.lvl' ? { textContent: 'Lv.100', querySelector: () => ({}) }
      : q.includes('img') ? { dataset: { id: '9' } }
      : q === '.rk-n' ? { textContent: 'IV' } : null
  };
  const parsedCard = h.friendCard472(cell, offersMap);
  assert.equal(parsedCard.i, 9);
  assert.equal(parsedCard.sb, 16);
  assert.equal(parsedCard.taste.up.spa, 25);

  // verifyOffer472 accepts newly active .i offer, rejects expired & future
  const verified = h.verifyOffer472([friend], { u: 'f:alice:new1', i: 9, l: 100, r: 4, s: 1, sb: 16, taste: { h: 'atk', up: { spa: 25 } } }, '2026-12-31');
  assert.equal(verified.id, 9);
  assert.throws(() => h.verifyOffer472([friend], { u: 'f:alice:old1', i: 6, l: 100, r: 5, s: 1, sb: 18 }, '2026-12-31'), /好友借用状态已变化/);
  assert.throws(() => h.verifyOffer472([friend], { u: 'f:alice:fut1', i: 130, l: 100, r: 5, s: 0 }, '2026-12-31'), /好友借用状态已变化/);
  // On Day 1, old1 is valid and new1 throws
  assert.equal(h.verifyOffer472([friend], { u: 'f:alice:old1', i: 6, l: 100, r: 5, s: 1, sb: 18 }, '2026-12-30').id, 6);
  assert.throws(() => h.verifyOffer472([friend], { u: 'f:alice:new1', i: 9, l: 100, r: 4, s: 1, sb: 16 }, '2026-12-30'), /好友借用状态已变化/);

  // cloudRead566 filters e/f and maps .i -> i
  const mem = h.cloudRead566([friend], snapDay2, [], '2026-12-31');
  assert.deepEqual(plain(mem.allCards.map(c => [c.uid, c.i, c.sb ?? null])), [
    ['f:alice:new1', 9, 16],
    ['f:alice:keep1', 94, null]
  ]);
});

test('D3: Paris cross-day fl.day rollover (winter CET & summer CEST) vs missing/corrupt/future & actual-borrow guard', () => {
  const seed = { id: 'syn-d3', since: 77 };
  const snapWinter = makeSnap('2026-12-31', seed);
  const { PCP, h } = loadGameFriendHelpers({ saveSnapshot: snapWinter });
  const owner = PCP.ugOwner(snapWinter);

  // Yesterday's fl maxed out alice (3/3 used) with a saved copy of keep1
  const rawYesterday = {
    day: '2026-12-30',
    used: { 'f:alice:keep1': 1, 'f:alice:m2': 1, 'f:alice:m3': 1 },
    under: { alice: 1 },
    raid: 1,
    fp: {},
    copies: {
      'f:alice:keep1': { uid: 'f:alice:keep1', id: 94, level: 100, rank: 5, shiny: false, lent: { from: 'alice', u: 'keep1' } }
    }
  };
  const flYesterday = PCP.ugLendSave440(rawYesterday);

  // 1) friendPage662 on Paris 2026-12-31 00:05 CET (and summer CEST 2027-07-01 00:00)
  const friend = { uid: 'alice', status: 'accepted', name: 'Alice', pts: 80, since: 100, lend: [{ u: 'keep1', id: 94, level: 100, rank: 5 }] };
  const rootWinter = makeLiveRoot({ trainer: seed, now: Date.parse('2026-12-30T23:05:00Z'), fl: rawYesterday, list: [friend] });
  const cardsW = PCP.friendPage662(owner, 'cards', rootWinter);
  const dirW = PCP.friendPage662(owner, 'directory', rootWinter);
  assert.equal(cardsW.ok, true, 'Paris midnight rollover must not false-offline cards');
  assert.deepEqual(plain(cardsW.cards.map(c => c.i)), [94], 'yesterday 3/3 quota clears on new Paris day');
  assert.deepEqual(plain(dirW.friends[0].today746), { day: '2026-12-31', used: 0, under: false, raid: false });

  // Summer CEST midnight (UTC+2: 2027-06-30T22:00:00Z = 2027-07-01 00:00 CEST)
  const rootSummer = makeLiveRoot({
    trainer: seed,
    now: Date.parse('2027-06-30T22:00:00Z'),
    fl: { ...rawYesterday, day: '2027-06-30' },
    list: [friend]
  });
  const dirS = PCP.friendPage662(owner, 'directory', rootSummer);
  assert.equal(PCP.friendPage662(owner, 'cards', rootSummer).ok, true);
  assert.deepEqual(plain(dirS.friends[0].today746), { day: '2027-07-01', used: 0, under: false, raid: false });

  // 2) lendOffers472 & ugLendOffers440: rolled-over complete fl clears yesterday's 3/3 cap for unselected rows
  const liveRow = { uid: 'f:alice:keep1', i: 94, l: 100, r: 5, s: 0, tier: 4, bonus: 15 };
  const zoneOffers = PCP.lendOffers472(snapWinter, 'zone:145', flYesterday, [liveRow], [], sp, '2026-12-31');
  assert.equal(zoneOffers.length, 1);
  const raidOffers = PCP.lendOffers472(snapWinter, 'raid:kanto', flYesterday, [liveRow], [], sp, '2026-12-31');
  assert.equal(raidOffers.length, 1);
  assert.equal(raidOffers[0].quota, 3, 'daily raid quota resets to 3 after Paris midnight');
  const ugOffers = PCP.ugLendOffers440(snapWinter, 0, flYesterday, [liveRow], [], sp, '2026-12-31');
  assert.equal(ugOffers.length, 1);

  // 3) Selected borrowed mon on rolled-over fl MUST BE REJECTED (never trust stale copies!)
  const snapSelected = makeSnap('2026-12-31', seed, { eventTeams: { 'zone:145': ['own0', 'own1', 'own2', 'own3', 'own4', 'f:alice:keep1'] } });
  const selRow = { ...liveRow, selected: true };
  assert.deepEqual(plain(PCP.lendOffers472(snapSelected, 'zone:145', flYesterday, [selRow], snapSelected.eventTeams['zone:145'], sp, '2026-12-31')), []);

  // Same-day fl with valid copy and quota < 3 accepts selected mon, while 3/3 quota blocks
  const flToday = PCP.ugLendSave440({ ...rawYesterday, day: '2026-12-31', used: { 'f:alice:m2': 1 } });
  const selToday = PCP.lendOffers472(snapSelected, 'zone:145', flToday, [selRow], snapSelected.eventTeams['zone:145'], sp, '2026-12-31');
  assert.equal(selToday.length, 1);
  assert.equal(selToday[0].selected, true);
  const flCapped = PCP.ugLendSave440({ ...rawYesterday, day: '2026-12-31' });
  assert.deepEqual(plain(PCP.lendOffers472(snapWinter, 'zone:145', flCapped, [liveRow], [], sp, '2026-12-31')), []);

  // 4) Actual-borrow execution guards MUST stay strict: cannot drive real borrow from stale fl.day < day
  assert.equal(h.canBorrow472('f:alice:keep1', flYesterday, '2026-12-31'), false, 'canBorrow472 blocks actual borrow on unsynced fl.day < day');
  assert.equal(h.canBorrow472('f:alice:keep1', flToday, '2026-12-31'), true);
  assert.equal(h.canBorrow472('f:alice:keep1', flCapped, '2026-12-31'), false);

  // cloudRead566 read-only (allowRollover=true) vs execution (allowRollover=false)
  const snapWithStaleFl = { ...snapWinter, ugLend440: flYesterday };
  assert.equal(h.cloudRead566([friend], snapWithStaleFl, [], '2026-12-31', true).allCards.length, 1);
  assert.throws(() => h.cloudRead566([friend], snapWithStaleFl, [], '2026-12-31', false), /好友记录换日/);
  // Even in read-only mode, rowsFor rejects a held guest backed only by yesterday's copies
  const memRo = h.cloudRead566([friend], snapWithStaleFl, [0], '2026-12-31', true);
  assert.throws(() => memRo.rowsFor(['own0', 'own1', 'f:alice:keep1']), /原队借宠或加成已变化/);

  // 5) Missing / incomplete / corrupt / future fl.day ALWAYS rejected
  for (const badFl of [
    { day: '2026-12-30' }, // incomplete (missing used/counts/copies)
    { ...flYesterday, day: 'old' },
    { ...flYesterday, day: '2026-02-29' },
    { ...flYesterday, day: '2027-01-01' }, // future date
    { day: '2026-12-31', used: [], counts: {}, copies: {} }
  ]) {
    assert.equal(PCP.lendDayState773(badFl, '2026-12-31', true), null);
    assert.deepEqual(plain(PCP.lendOffers472(snapWinter, 'zone:145', badFl, [liveRow], [], sp, '2026-12-31')), []);
    assert.equal(h.canBorrow472('f:alice:keep1', badFl, '2026-12-31'), false);
  }
  for (const badLiveFl of [
    { day: 'old', used: {} },
    { day: '2027-01-01', used: {} },
    { day: '2026-12-31', used: null },
    { day: '2026-12-31', used: [] },
    { used: { 'f:alice:keep1': 1 } } // missing day with non-empty used
  ]) {
    const r = makeLiveRoot({ trainer: seed, now: Date.parse('2026-12-31T00:05:00Z'), fl: badLiveFl, list: [friend] });
    assert.equal(PCP.friendPage662(owner, 'cards', r).ok, false);
    assert.equal(PCP.friendPage662(owner, 'directory', r).friends[0].today746, undefined);
  }
  // Fresh player with fl === undefined: cards ok, directory omits today746
  const freshRoot = makeLiveRoot({ trainer: seed, now: Date.parse('2026-12-31T00:05:00Z'), list: [friend] });
  delete freshRoot.Game.S.fl;
  assert.equal(PCP.friendPage662(owner, 'cards', freshRoot).ok, true);
  assert.equal(PCP.friendPage662(owner, 'directory', freshRoot).friends[0].today746, undefined);
});

test('D4: omitted/null friend pts defaults to 0 (Lv0) while corrupt pts is rejected', () => {
  const seed = { id: 'syn-d4', since: 20 };
  const snap = makeSnap('2026-12-31', seed);
  const friendNew = { uid: 'newbie', status: 'accepted', name: 'Newbie', since: 101, lend: [{ u: 'n1', id: 130, level: 100, rank: 3 }] };
  const friendNullPts = { uid: 'nullp', status: 'accepted', name: 'NullP', pts: null, since: 102, fpIn: [1, 102], lend: [{ u: 'n2', id: 94, level: 100, rank: 4 }] };
  const friendBob = { uid: 'bob', status: 'accepted', name: 'Bob', pts: 80, since: 100, lend: [{ u: 'b1', id: 6, level: 100, rank: 5 }] };
  const friendCorrupt = { uid: 'bad', status: 'accepted', name: 'Bad', pts: 'oops', since: 103, lend: [{ u: 'x1', id: 9, level: 100, rank: 5 }] };
  const friendNeg = { uid: 'neg', status: 'accepted', name: 'Neg', pts: -3, since: 104, lend: [{ u: 'x2', id: 9, level: 100, rank: 5 }] };

  const liveRoot = makeLiveRoot({
    trainer: seed,
    fl: { day: '2026-12-31', used: {}, under: {}, raid: 0, fp: {} },
    list: [friendBob, friendNew, friendNullPts]
  });
  const { PCP, h } = loadGameFriendHelpers({
    navigator: liveRoot.navigator,
    ONLINE: 1,
    saveSnapshot: snap,
    window: liveRoot,
    rawSave: () => JSON.stringify({ fl: { fp: {} } })
  });
  const owner = PCP.ugOwner(snap);

  assert.equal(h.cloudFriendTier555('newbie'), 0);
  assert.equal(h.cloudFriendTier555('nullp'), 1, 'null pts + fpIn=1 -> Lv1');
  assert.equal(h.cloudFriendTier555('bob'), 4);
  assert.equal(h.cloudFriendTier555('bad', friendCorrupt), -1);
  assert.equal(h.cloudFriendTier555('neg', friendNeg), -1);

  const read = h.cloudRead566([friendBob, friendNew, friendNullPts], snap, [], '2026-12-31');
  assert.ok(read);
  assert.deepEqual(plain(read.allCards.map(c => [c.uid, c.tier, c.bonus])), [
    ['f:bob:b1', 4, 15],
    ['f:newbie:n1', 0, 0],
    ['f:nullp:n2', 1, 3]
  ]);
  // Corrupt pts still aborts cloudRead566 safely instead of coercing garbage to 0
  assert.equal(h.cloudRead566([friendBob, friendCorrupt], snap, [], '2026-12-31'), null);

  // friendPage662('local') normalizes omitted pts to 0 and skips corrupt pts
  const local = PCP.friendPage662(owner, 'local', {
    ...liveRoot,
    Cloud: { ...liveRoot.Cloud, friends: { ...liveRoot.Cloud.friends, list: [friendBob, friendNew, friendCorrupt] } }
  });
  assert.equal(local.ok, true);
  assert.deepEqual(plain(local.list.map(f => [f.uid, f.pts, f.tier570])), [
    ['bob', 80, 4],
    ['newbie', 0, 0]
  ]);
});

test('Safety guards: account switch, unknown trainer, unrefreshed list, and offline fail closed', () => {
  const seedA = { id: 'acct-a', since: 10 }, seedB = { id: 'acct-b', since: 11 };
  const snapA = makeSnap('2026-12-31', seedA);
  const friend = { uid: 'alice', status: 'accepted', name: 'Alice', pts: 40, since: 100, lend: [{ u: 'k1', id: 94, level: 100, rank: 5 }] };
  const root = makeLiveRoot({ trainer: seedA, list: [friend] });
  const { PCP, ctx, h } = loadGameFriendHelpers({
    navigator: root.navigator,
    ONLINE: 1,
    saveSnapshot: snapA,
    window: root
  });
  const ownerA = PCP.ugOwner(snapA);

  // Baseline OK
  assert.equal(PCP.friendPage662(ownerA, 'cards', root).ok, true);
  assert.equal(h.cloudLiveList566().length, 1);
  assert.equal(h.friendOffers677().size, 1);
  assert.equal(h.cloudFriendTier555('alice'), 3);

  // Install a valid bridge to prove live unloaded / wrong-account / offline NEVER fall back to stale bridge
  h.setBridge({ at: Date.now(), owner: ownerA, day: PCP.ugDate(), list: [friend] });

  // 1) Unrefreshed (Cloud.friends.loaded === false): local reports status='loading' ONLY for verified owner
  root.Cloud.friends.loaded = false;
  assert.deepEqual(plain(PCP.friendPage662(ownerA, 'local', root)), { ok: false, status: 'loading' });
  assert.equal(PCP.friendPage662(ownerA, 'cards', root).ok, false);
  assert.equal(PCP.friendPage662(ownerA, 'directory', root).ok, false);
  assert.equal(h.cloudLiveList566(), null);
  assert.equal(h.friendOffers677().size, 0);
  assert.equal(h.cloudFriendTier555('alice'), -1);

  // Wrong account while loading must NOT return status='loading'
  root.Game.S.trainer = seedB;
  assert.deepEqual(plain(PCP.friendPage662(ownerA, 'local', root)), { ok: false });

  // 2) Account switched while loaded
  root.Cloud.friends.loaded = true;
  assert.equal(PCP.friendPage662(ownerA, 'cards', root).ok, false);
  assert.equal(h.cloudLiveList566(), null);
  assert.equal(h.friendOffers677().size, 0);
  assert.equal(h.cloudFriendTier555('alice'), -1);

  // 3) Unknown trainer (empty trainer object)
  root.Game.S.trainer = {};
  assert.equal(PCP.friendPage662(ownerA, 'cards', root).ok, false);
  assert.equal(h.cloudLiveList566(), null);
  assert.equal(h.friendOffers677().size, 0);
  assert.equal(h.cloudFriendTier555('alice'), -1);

  // 4) Missing Cloud.user (not test mode)
  root.Game.S.trainer = seedA;
  root.Cloud.user = null;
  assert.equal(PCP.friendPage662(ownerA, 'cards', root).ok, false);
  assert.equal(h.cloudLiveList566(), null);
  assert.equal(h.friendOffers677().size, 0);
  root.Cloud.user = { id: 'acct-a' };

  // 5) Offline
  root.navigator.onLine = false;
  assert.deepEqual(plain(PCP.friendPage662(ownerA, 'local', root)), { ok: false });
  assert.equal(PCP.friendPage662(ownerA, 'cards', root).ok, false);
  assert.equal(h.cloudLiveList566(), null);
  assert.equal(h.friendOffers677().size, 0);
  assert.equal(h.cloudFriendTier555('alice'), -1);
  root.navigator.onLine = true;

  // 6) Missing saveSnapshot (unknown owner)
  ctx.saveSnapshot = null;
  assert.equal(h.cloudLiveList566(), null);
  assert.equal(h.friendOffers677().size, 0);
});

test('Performance: no redundant rawSave parses or box scans on unchanged inputs', () => {
  const day = '2026-12-31';
  const seed = { id: 'perf-773', since: 9 };
  const list = Array.from({ length: 70 }, (_, i) => ({
    uid: 'f' + i, status: 'accepted', since: i + 1,
    pts: i % 3 === 0 ? undefined : [0, 1, 15, 40, 79][i % 5],
    fpIn: [1, i + 1],
    lend: [
      { u: 'old', id: 6, level: 100, rank: 5, e: day },
      { u: 'act', i: 9, level: 100, rank: 4, shiny: true, sb: 18, f: day },
      { u: 'leg', id: 94, level: 100, rank: 5 }
    ]
  }));
  let rawParses = 0;
  const raw = JSON.stringify({ fl: { fp: { f0: [40, 1] } } });
  const snap = makeSnap(day, seed, {
    eventTeams: { 'under:0': ['own0', 'own1', 'own2'] }
  });
  const { PCP, h } = loadGameFriendHelpers({
    navigator: { onLine: true },
    ONLINE: 1,
    saveSnapshot: snap,
    rawSave: () => { rawParses++; return raw; },
    window: { Cloud: { user: { id: 'perf-773' }, friends: { loaded: true, list } } }
  });

  const mem1 = h.cloudRead566(list, snap, [0], day);
  assert.equal(rawParses, 1, 'cloudRead566 must parse rawSave at most once across 70 friends');
  assert.equal(mem1.allCards.length, 140, '70 friends x (1 active .i + 1 legacy) = 140 cards');

  // Identical selected slots must not enumerate snap.mons
  let boxVisits = 0;
  const watchedMons = Array.from({ length: 1500 }, (_, i) => ({
    get u() { boxVisits++; return i < 3 ? 'own' + i : 'm' + i; }
  }));
  const watchedSnap = { ...snap, mons: watchedMons };
  const flYesterday = PCP.ugLendSave440({ day: '2026-12-30', used: { 'f:f0:act': 1 }, copies: {} });
  const rows = mem1.allCards.slice(0, 12);
  const outA = PCP.lendOffers472(watchedSnap, 'under:0', flYesterday, rows, ['own0', 'own1', 'own2'], sp, day);
  const outB = PCP.lendOffers472(watchedSnap, 'under:0', flYesterday, rows, ['own0', 'own1', 'own2'], sp, day);
  assert.equal(boxVisits, 0, 'matching selected slots must trigger zero box reads');
  assert.equal(outA.length, 12);
  assert.deepEqual(plain(outA), plain(outB), 'repeated identical inputs produce deterministic output');
});
