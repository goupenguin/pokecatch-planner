'use strict';
const NOW = Date.parse('2026-12-25T12:00:00Z');
// Offline synthetic parity with the public 0.6.32 underground roster and day rollover.
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const DIST = path.resolve(__dirname,'../dist');
const ROOT = path.resolve(DIST, '..');
const BASE_REV = 'cc2e04e';
const readGit = rel => execFileSync('git', ['-C', ROOT, 'show', `${BASE_REV}:${rel}`], {
  encoding: 'utf8', maxBuffer: 32 * 1024 * 1024
});

function loadCore(src) {
  const ctx = {};
  ctx.window = ctx.self = ctx.globalThis = ctx;
  vm.runInNewContext(src, ctx);
  return ctx.PCP;
}

function loadOfficialPublic509() {
  const appSrc = fs.readFileSync(process.env.PCP_PUBLIC_APP || path.join(DIST, 'public509-app.js'), 'utf8');
  const cut = appSrc.indexOf(',a.Sfx=new Proxy');
  assert.ok(cut > 0, 'public509 headless cut marker');
  const noop = () => {};
  // The fixture expedition ends an hour after NOW, regardless of test date.
  const win = {
    Date: class extends Date {
      static now(){return NOW}
      constructor(...args){super(...(args.length?args:[NOW]))}
    },
    document: { documentElement: {}, addEventListener: noop, querySelector: () => null, querySelectorAll: () => [] },
    location: { hostname: 'localhost', search: '' },
    navigator: { language: 'fr' },
    LANG_PICK: { pref: 'fr', lang: 'fr', LANGS: ['fr'] },
    localStorage: { getItem: () => null, setItem: noop, removeItem: noop },
    fetch: () => new Promise(noop),
    performance: { now: () => Date.now() },
    setTimeout: noop, clearTimeout: noop, setInterval: noop, clearInterval: noop,
    requestAnimationFrame: noop, cancelAnimationFrame: noop,
    addEventListener: noop, removeEventListener: noop, dispatchEvent: noop,
    CustomEvent: function () {}, Node: function () {},
    AbortController, crypto, structuredClone, atob, btoa, TextEncoder, TextDecoder, URL, URLSearchParams, Intl
  };
  win.window = win.self = win.globalThis = win;
  vm.runInNewContext(appSrc.slice(0, cut) + ';window.api=a})();', win);

  // Extract pure H(bay) bay-occupancy resolver from official #screen-underground for exact parity.
  const hStart = appSrc.indexOf('function H(Pe){const qa=g().slots()');
  const hEnd = appSrc.indexOf('function _(){', hStart);
  assert.ok(hStart > 0 && hEnd > hStart, 'official H(Pe) bay resolver');
  const officialBaySlot = vm.runInNewContext(
    '(ug)=>{const g=()=>ug;' + appSrc.slice(hStart, hEnd) + ';return H}',
    {}
  );
  return { api: win.api, officialBaySlot, appSrc };
}

const baseSrc = readGit('chrome/core.js');
const patchedSrc = fs.readFileSync(path.join(ROOT,'chrome/core.js'),'utf8');
const speciesData = JSON.parse(fs.readFileSync(path.join(ROOT,'chrome/data/species.json'),'utf8'));
const SP = speciesData.sp;

const BASE = loadCore(baseSrc);
const FIXED = loadCore(patchedSrc);
const { api: OFF, officialBaySlot } = loadOfficialPublic509();
const { Game: G, Underground: UG, STORY } = OFF;


const DAY = FIXED.ugDate(NOW);
assert.equal(DAY, '2026-12-25');

function makeMons(count = 12) {
  const ids = [1, 4, 7, 25, 65, 94, 130, 149, 248, 376, 445, 635];
  return Array.from({ length: count }, (_, idx) => ({
    u: 'm' + (idx + 1),
    i: ids[idx % ids.length],
    l: 100,
    r: 3,
    s: 0,
    w: 'box',
    c: 1700000000000 + idx,
    o: 0,
    taste: null
  }));
}

function makeSnap(over = {}) {
  return {
    seed: { id: 'synth', since: 100 },
    story: { chapter: 100, unlocked: 101, badges: ['Forêt', 'Maître Sinnoh', 'Maître Kalos'], paid: [] },
    travelTo: ['kanto', 'johto', 'hoenn', 'sinnoh', 'unova', 'kalos'],
    linkSide: null,
    bossNight: false,
    ugGoal: 'legend',
    dexShiny: [],
    dexCaught: [],
    mons: makeMons(),
    eventTeams: {},
    zoneTeam218: [],
    under: {
      day: DAY,
      used: {},
      sent: 0,
      extra: 1,
      slots: [],
      next: { 0: 'flooded', 1: 'volcanic' },
      regionBlocked: [],
      seq: 5,
      seqKnown252: true,
      plateOpen: true,
      plateRemaining252: 17,
      best: 100,
      shown: null
    },
    ...over
  };
}

let passed = 0;
function check(name, fn) {
  fn();
  passed++;
  console.log('PASS', name);
}

// ---------------------------------------------------------------------------
// 1. Bay occupancy (占位) parity with official H(Pe) across ugRoster & ugReset479
// ---------------------------------------------------------------------------
check('1. Unassigned, duplicate, and out-of-range slot.bay occupancy parity with official H(Pe)', () => {
  const cases = [
    { extra: 0, slots: [{ theme: 'flooded', mons: ['m1', 'm2', 'm3'], end: NOW + 600000 }] },
    { extra: 1, slots: [
      { bay: 0, theme: 'flooded', mons: ['m1', 'm2', 'm3'], end: NOW + 600000 },
      { bay: 0, theme: 'volcanic', mons: ['m4', 'm5', 'm6'], end: NOW + 900000 }
    ] },
    { extra: 1, slots: [
      { bay: 3, theme: 'flooded', mons: ['m1', 'm2', 'm3'], end: NOW + 600000 },
      { bay: 1, theme: 'volcanic', mons: ['m4', 'm5', 'm6'], end: NOW + 900000 }
    ] }
  ];

  for (const tc of cases) {
    // Ground truth from official public509 H(Pe)
    const st = G.freshState();
    st.adv = { unlocked: 101, badges: ['Forêt', 'Maître Sinnoh'] };
    st.under = { day: DAY, sent: 0, used: {}, extra: tc.extra, slots: structuredClone(tc.slots) };
    const offOccupied = [];
    G.sandbox(st, () => {
      const H = officialBaySlot(UG);
      for (let b = 0; b < UG.slotsMax(); b++) if (H(b)) offOccupied.push(b);
    });
    assert.deepEqual(offOccupied, Array.from({ length: tc.extra + 1 }, (_, i) => i));

    const snap = makeSnap({
      eventTeams: { 'under:0': ['m7', 'm8', 'm9'], 'under:1': ['m10', 'm11', 'm12'] },
      under: { ...makeSnap().under, extra: tc.extra, slots: structuredClone(tc.slots) }
    });

    // BASE reproduces bug: wrongly allows canPick on fallback-occupied bay(s).
    const rBase = BASE.ugRoster(snap, DAY);
    assert.ok(offOccupied.some(b => rBase.canPick(snap.under.next[b], b)), 'BASE must reproduce missed bay occupancy');

    // PATCHED matches official H(Pe): every occupied bay is blocked for canPick & bayOf & ignored for reserved.
    const rFix = FIXED.ugRoster(snap, DAY);
    for (const b of offOccupied) {
      assert.equal(rFix.canPick(snap.under.next[b], b), false, 'occupied bay ' + b + ' cannot be picked');
    }
    assert.equal(rFix.bayOf('flooded'), null);
    assert.equal(rFix.bayOf('volcanic'), null);
    // m7..m12 from occupied bays' stale eventTeams must NOT be treated as reserved on other bays.
    assert.equal(rFix.reason('m7', null), null);
    assert.equal(rFix.reason('m10', null), null);
  }

  // ugReset479 duplicate bay: slot 1 (bay:0 dup) occupies bay 1, so a route on bay 1 must wait for slot 1!
  const at = FIXED.resetAt479(NOW, DAY);
  const nearEnd = at - 60000;
  const route = [{ bay: 1, seconds: 30, value: 10, team: ['m7', 'm8', 'm9'] }];
  const dupUnder = {
    day: DAY, extra: 1,
    slots: [
      { bay: 0, end: at + 300000, rc: null },
      { bay: 0, end: at + 600000, rc: null }
    ]
  };
  assert.equal(BASE.ugReset479({ route }, dupUnder, nearEnd).count, 1, 'BASE must miss duplicate-bay occupancy in ugReset479');
  const fixReset = FIXED.ugReset479({ route }, dupUnder, nearEnd);
  assert.equal(fixReset.count, 0, 'PATCHED blocks bay 1 because duplicate slot occupies it past midnight');
  assert.deepEqual(Array.from(fixReset.occupied), [0, 1]);
  assert.equal(fixReset.freeAt, 600);
});

// ---------------------------------------------------------------------------
// 2. ugRoster canPick non-integer bay bypass & extra/sent numeric clamping
// ---------------------------------------------------------------------------
check('2. ugRoster canPick rejects string/float/boolean bays and clamps extra/sent', () => {
  const snap = makeSnap({
    under: {
      ...makeSnap().under,
      extra: 1.9,
      sent: -3,
      slots: [{ bay: 0, theme: 'flooded', mons: ['m1', 'm2', 'm3'], end: NOW + 600000 }]
    }
  });
  const rBase = BASE.ugRoster(snap, DAY);
  // BASE reproduces bugs: string '0' bypasses active.has(0), float 0.5 accepted, extra/sent unfloored/unclamped.
  assert.equal(rBase.canPick('flooded', '0'), true, 'BASE must reproduce string bay "0" bypassing active.has(0)');
  assert.equal(rBase.canPick('flooded', 0.5), true, 'BASE must reproduce float bay 0.5');
  assert.ok(rBase.perDay > 9 && !Number.isInteger(rBase.perDay), 'BASE must reproduce non-integer perDay');
  assert.ok(rBase.runs > rBase.perDay, 'BASE must reproduce negative sent inflating runs > perDay');

  const rFix = FIXED.ugRoster(snap, DAY);
  assert.equal(rFix.size, 2);
  assert.equal(rFix.perDay, 9);
  assert.equal(rFix.runs, 9);
  for (const badBay of ['0', '1', 0.5, '', false, -1, 2, NaN]) {
    assert.equal(rFix.canPick('flooded', badBay), false, 'reject bad bay: ' + String(badBay));
  }
  assert.equal(rFix.canPick('volcanic', 1), true);
  assert.equal(rFix.canPick('flooded', 1), false);
});

// ---------------------------------------------------------------------------
// 3. Dispatch / release / recall (派出释放) & cache invalidation (缓存)
// ---------------------------------------------------------------------------
check('3. Recalling an expedition (slot.rc) invalidates ugRoster.stamp() & matches(); slim() auto-recalls stuck Ya() slots', () => {
  const activeSnap = makeSnap({
    under: {
      ...makeSnap().under,
      sent: 1,
      slots: [{ bay: 0, theme: 'flooded', mons: ['m1', 'm2', 'm3'], from: 1, start: NOW - 60000, end: NOW + 3600000, rc: null }]
    }
  });
  const recalledSnap = structuredClone(activeSnap);
  recalledSnap.under.slots[0].rc = NOW;

  // Verify official Underground.recall() preserves bay/theme/mons/from/end and only sets recalled.
  const st = G.freshState();
  st.under = {
    day: DAY, sent: 1, used: {}, extra: 1,
    slots: [{ id: 's1', bay: 0, theme: 'flooded', mons: [], from: 1, start: NOW - 60000, end: NOW + 3600000, res: { floors: 10, at: [10] } }]
  };
  G.sandbox(st, () => {
    assert.equal(UG.recall('s1'), true);
    assert.equal(st.under.slots[0].end, NOW + 3600000);
    assert.ok(Number.isFinite(st.under.slots[0].recalled) && st.under.slots[0].recalled > 0);
  });

  // BASE reproduces bug: stamp() identical before & after recall!
  const baseStampBefore = BASE.ugRoster(activeSnap, DAY).stamp();
  const baseStampAfter = BASE.ugRoster(recalledSnap, DAY).stamp();
  assert.equal(baseStampBefore, baseStampAfter, 'BASE must reproduce stale stamp after recall');

  // PATCHED invalidates stamp() and matches() immediately upon recall.
  const rBefore = FIXED.ugRoster(activeSnap, DAY);
  const rAfter = FIXED.ugRoster(recalledSnap, DAY);
  assert.notEqual(rBefore.stamp(), rAfter.stamp(), 'PATCHED stamp must change when slot.rc is set');
  const staleEntry = { tag: 'ugday', res: { ugSig: rBefore.stamp(), none: 1 } };
  assert.equal(rBefore.matches(staleEntry, 'ugday'), true);
  assert.equal(rAfter.matches(staleEntry, 'ugday'), false);

  // Official Va(We) auto-recalls stuck slots (!res.floors && res.steps > 200000) when recalled == null.
  const rawStuck = {
    trainer: { id: 'synth', since: 100 },
    mons: [],
    under: {
      day: DAY, sent: 1, used: {}, extra: 0,
      slots: [{ id: 'stuck', bay: 0, theme: 'flooded', mons: [], start: NOW - 5000, end: NOW + 900000, res: { floors: 0, steps: 200001, at: [] } }]
    }
  };
  const stVa = G.freshState();
  stVa.under = structuredClone(rawStuck.under);
  G.sandbox(stVa, () => {
    const sl = UG.slots()[0];
    assert.equal(sl.recalled, rawStuck.under.slots[0].start);
    assert.equal(UG.progress(sl, NOW).done, true);
  });

  // BASE slim() leaves rc=null, so dailyTiles fails to mark ready & ugReset479 waits for end.
  const baseSlim = BASE.slim(rawStuck);
  assert.equal(baseSlim.under.slots[0].rc, null, 'BASE slim must miss Va() auto-recall');
  const fixSlim = FIXED.slim(rawStuck);
  assert.equal(fixSlim.under.slots[0].rc, rawStuck.under.slots[0].start, 'PATCHED slim mirrors Va() auto-recall');
  const tiles = FIXED.dailyTiles(fixSlim, NOW);
  assert.equal(tiles.find(t => t.key === 'ug')?.value, '领1');
});

// ---------------------------------------------------------------------------
// 4. Stale/used/ghost eventTeams reservations & cache stability (占位 + 派出释放 + 缓存)
// ---------------------------------------------------------------------------
check('4. Stale used/ghost UIDs in eventTeams do not misreport reason() or thrash stamp(); linkSide invalidates stamp()', () => {
  // Official _() prunes today().used[uid] and Ro() prunes missing/away mons from eventTeams['under:'+bay].
  const snapWithGhosts = makeSnap({
    eventTeams: { 'under:1': ['m1', 'ghost-deleted', 'f:friend:1', 'm4'] },
    under: { ...makeSnap().under, used: { m1: 1 } }
  });
  const snapAfterGamePrune = makeSnap({
    eventTeams: { 'under:1': ['m4'] },
    under: { ...makeSnap().under, used: { m1: 1 } }
  });

  // BASE reproduces both bugs: wrong reason ('已在地下队伍 2 中' instead of '今天已经出发过了') and spurious stamp thrash.
  const rBaseG = BASE.ugRoster(snapWithGhosts, DAY);
  const rBaseP = BASE.ugRoster(snapAfterGamePrune, DAY);
  assert.equal(rBaseG.reason('m1', 0), '已在地下队伍 2 中', 'BASE must misreport used mon in other bay');
  assert.notEqual(rBaseG.stamp(), rBaseP.stamp(), 'BASE must spuriously change stamp when game prunes dead/used UIDs');

  // PATCHED reports exact reason and keeps stamp stable across game pruning, slot reordering, and under.next key order.
  const rFixG = FIXED.ugRoster(snapWithGhosts, DAY);
  const rFixP = FIXED.ugRoster(snapAfterGamePrune, DAY);
  assert.equal(rFixG.reason('m1', 0), '今天已经出发过了');
  assert.equal(rFixG.reason('m4', 0), '已在地下队伍 2 中');
  assert.equal(rFixG.reason('m4', 1), null);
  assert.equal(rFixG.stamp(), rFixP.stamp(), 'PATCHED stamp stable when dead/used UIDs are pruned');

  // Reordering under.next keys or same-bay team order keeps stamp canonical.
  const reordered = makeSnap({
    eventTeams: { 'under:1': ['m5', 'm4'] },
    under: { ...makeSnap().under, next: { 1: 'volcanic', 0: 'flooded' } }
  });
  const canonical = makeSnap({
    eventTeams: { 'under:1': ['m4', 'm5'] },
    under: { ...makeSnap().under, next: { 0: 'flooded', 1: 'volcanic' } }
  });
  assert.notEqual(BASE.ugRoster(reordered, DAY).stamp(), BASE.ugRoster(canonical, DAY).stamp(), 'BASE stamp sensitive to key/slot order');
  assert.equal(FIXED.ugRoster(reordered, DAY).stamp(), FIXED.ugRoster(canonical, DAY).stamp(), 'PATCHED stamp canonical');

  // Changing linkSide (affects candyRules/ugXp123) MUST invalidate ugRoster.stamp().
  const linked = makeSnap({ linkSide: 'to' });
  assert.equal(BASE.ugRoster(makeSnap(), DAY).stamp(), BASE.ugRoster(linked, DAY).stamp(), 'BASE stamp misses linkSide');
  assert.notEqual(FIXED.ugRoster(makeSnap(), DAY).stamp(), FIXED.ugRoster(linked, DAY).stamp(), 'PATCHED stamp includes linkSide');
});

// ---------------------------------------------------------------------------
// 5. ugRoster.matches() route bay bounds & duplicate plan bay validation (缓存 + 占位)
// ---------------------------------------------------------------------------
check('5. ugRoster.matches() rejects out-of-range route.bay and duplicate plan.bay', () => {
  const snap = makeSnap({ under: { ...makeSnap().under, sent: 7, extra: 1 } }); // runs = 2, size = 2
  const rBase = BASE.ugRoster(snap, DAY);
  const rFix = FIXED.ugRoster(snap, DAY);

  const badRouteEntry = stamp => ({
    tag: 'ugday',
    res: {
      ugSig: stamp,
      route: [
        { bay: 99, team: ['m1', 'm2', 'm3'] },
        { bay: 1, team: ['m4', 'm5', 'm6'] }
      ],
      plan: [{ b: 'flooded', bay: 0, team: ['m1', 'm2', 'm3'] }]
    }
  });
  assert.equal(rBase.matches(badRouteEntry(rBase.stamp()), 'ugday'), true, 'BASE accepts out-of-range route.bay=99');
  assert.equal(rFix.matches(badRouteEntry(rFix.stamp()), 'ugday'), false, 'PATCHED rejects out-of-range route.bay=99');

  const dupPlanBayEntry = stamp => ({
    tag: 'ugday',
    res: {
      ugSig: stamp,
      route: [
        { bay: 0, team: ['m1', 'm2', 'm3'] },
        { bay: 1, team: ['m4', 'm5', 'm6'] }
      ],
      plan: [
        { b: 'flooded', bay: 0, team: ['m1', 'm2', 'm3'] },
        { b: 'flooded', bay: 0, team: ['m4', 'm5', 'm6'] }
      ]
    }
  });
  assert.equal(rBase.matches(dupPlanBayEntry(rBase.stamp()), 'ugday'), true, 'BASE accepts duplicate plan bay=0');
  assert.equal(rFix.matches(dupPlanBayEntry(rFix.stamp()), 'ugday'), false, 'PATCHED rejects duplicate plan bay=0');

  const goodEntry = {
    tag: 'ugday',
    res: {
      ugSig: rFix.stamp(),
      route: [
        { bay: 0, team: ['m1', 'm2', 'm3'] },
        { bay: 1, team: ['m4', 'm5', 'm6'] }
      ],
      plan: [
        { b: 'flooded', bay: 0, team: ['m1', 'm2', 'm3'] },
        { b: 'volcanic', bay: 1, team: ['m4', 'm5', 'm6'] }
      ]
    }
  };
  assert.equal(rFix.matches(goodEntry, 'ugday'), true);
});

// ---------------------------------------------------------------------------
// 6. Day rollover & Paris midnight cache poisoning (换日 + 缓存)
// ---------------------------------------------------------------------------
check('6. resetAt479() never poisons midnight479 cache on mismatched/NaN inputs and matches official Underground.dayEnds()', () => {
  const t24 = Date.parse('2026-12-24T12:00:00Z');
  const t25 = Date.parse('2026-12-25T12:00:00Z');
  const expectedMidnight25 = Date.parse('2026-12-25T23:00:00Z');

  // Official public509 dayEnds parity across normal, spring DST (23h), and autumn DST (25h) days.
  for (const [iso, expectedEndIso] of [
    ['2026-12-25T12:00:00Z', '2026-12-25T23:00:00Z'],
    ['2026-03-29T12:00:00Z', '2026-03-29T22:00:00Z'],
    ['2026-10-25T12:00:00Z', '2026-10-25T23:00:00Z']
  ]) {
    const ms = Date.parse(iso), want = Date.parse(expectedEndIso);
    assert.equal(UG.dayEnds(ms), want, 'official dayEnds ' + iso);
    assert.equal(FIXED.resetAt479(ms), want, 'PATCHED resetAt479 ' + iso);
  }

  // Poison attempt 1: mismatched (now=Dec24, day='2026-12-25') on fresh instances
  const B1 = loadCore(baseSrc), F1 = loadCore(patchedSrc);
  const badBase = B1.resetAt479(t24, '2026-12-25');
  assert.notEqual(badBase, expectedMidnight25);
  assert.equal(B1.resetAt479(t25, '2026-12-25'), badBase, 'BASE cache is poisoned for 2026-12-25');

  assert.ok(Number.isNaN(F1.resetAt479(t24, '2026-12-25')));
  assert.equal(F1.resetAt479(t25, '2026-12-25'), expectedMidnight25, 'PATCHED cache unpoisoned after mismatch');

  // Poison attempt 2: NaN now with valid day
  const B2 = loadCore(baseSrc), F2 = loadCore(patchedSrc);
  assert.ok(Number.isNaN(B2.resetAt479(NaN, '2026-12-25')));
  assert.ok(Number.isNaN(B2.resetAt479(t25, '2026-12-25')), 'BASE cache poisoned with NaN');

  assert.ok(Number.isNaN(F2.resetAt479(NaN, '2026-12-25')));
  assert.equal(F2.resetAt479(t25, '2026-12-25'), expectedMidnight25, 'PATCHED cache unpoisoned after NaN');
});

// ---------------------------------------------------------------------------
// 7. Preselection (预选) ugSelection() & ugDexLimit() parity with public509
// ---------------------------------------------------------------------------
check('7. ugSelection() enforces unlocked start floor & integer bay; ugDexLimit() matches public509 chapter-101 Kalos rule', () => {
  const snap = makeSnap({
    eventTeams: { 'under:0': ['m1', 'm2', 'm3'] },
    under: { ...makeSnap().under, best: 40 }
  });
  const rBase = BASE.ugRoster(snap, DAY);
  const rFix = FIXED.ugRoster(snap, DAY);

  // Official starts() with best=40 only allows [1, 25], NOT 50/100/150.
  const st = G.freshState();
  st.under = { day: DAY, sent: 0, used: {}, slots: [], best: 40 };
  G.sandbox(st, () => {
    assert.deepEqual(Array.from(UG.starts()), [1, 25]);
  });

  // BASE accepts locked start=100 and crashes when plan lacks team array.
  assert.ok(BASE.ugSelection(snap, rBase, 0, 'flooded', 100, null), 'BASE must accept locked start=100');
  assert.throws(() => BASE.ugSelection(snap, rBase, 0, 'flooded', 1, { b: 'flooded', start: 1 }), { name: 'TypeError' });

  // PATCHED rejects locked start floors, non-integer bay, and handles missing plan.team cleanly.
  assert.equal(FIXED.ugSelection(snap, rFix, 0, 'flooded', 50, null), null);
  assert.equal(FIXED.ugSelection(snap, rFix, 0, 'flooded', 100, null), null);
  assert.equal(FIXED.ugSelection(snap, rFix, null, 'flooded', 1, null), null);
  assert.ok(FIXED.ugSelection(snap, rFix, 0, 'flooded', 25, null));
  assert.ok(FIXED.ugSelection(snap, rFix, 0, 'flooded', 1, { b: 'flooded', start: 1 }));
  assert.equal(FIXED.ugSelection(snap, rFix, 0, 'flooded', 1, { b: 'flooded', start: 1, team: ['m1', 'm2', 'm3'] }), null);

  // ugDexLimit vs official Game.regionDone('kalos') at unlocked=100 with paidLeaders['100:Dianthéa'] (no Maître Kalos badge)
  const stKalos = G.freshState();
  stKalos.adv = { unlocked: 100, badges: [], paidLeaders: { '100:Dianthéa': 1 } };
  let offCap = 0;
  G.sandbox(stKalos, () => {
    assert.equal(STORY.CHAPTERS.length, 102);
    assert.equal(G.regionDone('kalos'), false);
    const doneRegs = STORY.REGIONS.filter(r => r.dex && !r.follows && G.regionDone(r.key));
    offCap = Math.max(151, ...doneRegs.map(r => r.dex[1]));
  });
  assert.equal(offCap, 649);
  const story = { unlocked: 100, badges: [], paid: ['100:Dianthéa'] };
  assert.equal(BASE.ugDexLimit(story), 721, 'BASE wrongly grants 721 for chapter-100 paidLeader');
  assert.equal(FIXED.ugDexLimit(story), 649, 'PATCHED matches public509 cap=649');
  assert.equal(FIXED.ugDexLimit({ unlocked: 100, badges: ['Maître Kalos'], paid: [] }), 721);
  assert.equal(FIXED.ugDexLimit({ unlocked: 101, badges: [], paid: [] }), 721);
});

// ---------------------------------------------------------------------------
// 8. Borrowing (借宠): ugLendOffers440 & lendOffers472 bay/quota/size/occupied/taste/day checks
// ---------------------------------------------------------------------------
check('8. ugLendOffers440 & lendOffers472 enforce bay bounds, active bay, daily runs, team size 3, idle-only under occupied, and taste', () => {
  const today = FIXED.ugDate();
  const uid = 'f:alice:1';
  const rawFl = {
    day: today,
    used: {},
    copies: {
      [uid]: {
        uid, id: 149, level: 100, rank: 4, shiny: true,
        lent: { from: 'alice', u: '1', name: 'Alice' },
        taste: { h: 'atk', up: { atk: 10 } }
      }
    }
  };
  const fl = FIXED.ugLendSave440(rawFl);
  const row440 = { uid, i: 149, l: 100, r: 4, s: 1, bonus: 15 };
  const row472 = { uid, i: 149, l: 100, r: 4, s: 1, tier: 4 };

  const baseSnap = makeSnap({
    eventTeams: { 'under:0': ['m1', 'm2'] },
    under: { ...makeSnap().under, day: today, extra: 1, sent: 0, slots: [] }
  });

  // 8a. Active bay or out-of-range bay or exhausted daily runs must return [].
  const activeBay0 = {
    ...baseSnap,
    under: { ...baseSnap.under, slots: [{ bay: 0, theme: 'flooded', mons: ['m4', 'm5', 'm6'], end: NOW + 600000 }] }
  };
  assert.equal(BASE.ugLendOffers440(activeBay0, 0, fl, [row440], ['m1', 'm2'], SP).length, 1, 'BASE returns offers on active bay 0');
  assert.equal(BASE.lendOffers472(activeBay0, 'under:0', fl, [row472], ['m1', 'm2'], SP, today).length, 1, 'BASE 472 returns offers on active bay 0');
  assert.equal(FIXED.ugLendOffers440(activeBay0, 0, fl, [row440], ['m1', 'm2'], SP, today).length, 0);
  assert.equal(FIXED.lendOffers472(activeBay0, 'under:0', fl, [row472], ['m1', 'm2'], SP, today).length, 0);

  // Out-of-range bay (extra=1 => size=2, bay=2 invalid)
  const bay2Snap = { ...baseSnap, eventTeams: { 'under:2': ['m1', 'm2'] } };
  assert.equal(BASE.ugLendOffers440(bay2Snap, 2, fl, [row440], ['m1', 'm2'], SP).length, 1, 'BASE allows bay>=size');
  assert.equal(BASE.lendOffers472(bay2Snap, 'under:2', fl, [row472], ['m1', 'm2'], SP, today).length, 1, 'BASE 472 allows bay>=size');
  assert.equal(FIXED.ugLendOffers440(bay2Snap, 2, fl, [row440], ['m1', 'm2'], SP, today).length, 0);
  assert.equal(FIXED.lendOffers472(bay2Snap, 'under:2', fl, [row472], ['m1', 'm2'], SP, today).length, 0);

  // Exhausted daily runs (extra=1 => perDay=9, sent=9 => 0 runs left)
  const exhausted = { ...baseSnap, under: { ...baseSnap.under, sent: 9 } };
  assert.equal(BASE.ugLendOffers440(exhausted, 0, fl, [row440], ['m1', 'm2'], SP).length, 1, 'BASE allows offers at 0 runs');
  assert.equal(BASE.lendOffers472(exhausted, 'under:0', fl, [row472], ['m1', 'm2'], SP, today).length, 1, 'BASE 472 allows offers at 0 runs');
  assert.equal(FIXED.ugLendOffers440(exhausted, 0, fl, [row440], ['m1', 'm2'], SP, today).length, 0);
  assert.equal(FIXED.lendOffers472(exhausted, 'under:0', fl, [row472], ['m1', 'm2'], SP, today).length, 0);

  // 8b. lendOffers472 rejects selected.length > 3 on under:0, malformed f: duplicate loan, and missing day.
  const fourSnap = { ...baseSnap, eventTeams: { 'under:0': ['m1', 'm2', 'm3', 'm4'] } };
  assert.equal(BASE.lendOffers472(fourSnap, 'under:0', fl, [row472], ['m1', 'm2', 'm3', 'm4'], SP, today).length, 1, 'BASE 472 allows 4 mons in under:0');
  assert.equal(FIXED.lendOffers472(fourSnap, 'under:0', fl, [row472], ['m1', 'm2', 'm3', 'm4'], SP, today).length, 0);

  const badF = { ...baseSnap, eventTeams: { 'under:0': ['f:malformed', uid, 'm1'] } };
  assert.equal(BASE.lendOffers472(badF, 'under:0', fl, [{ ...row472, selected: true }], ['f:malformed', uid, 'm1'], SP, today).length, 1, 'BASE 472 misses malformed f: loan count');
  assert.equal(FIXED.lendOffers472(badF, 'under:0', fl, [{ ...row472, selected: true }], ['f:malformed', uid, 'm1'], SP, today).length, 0);

  assert.equal(BASE.lendOffers472(baseSnap, 'raid:kanto', null, [row472], [], SP, null).length, 1, 'BASE 472 ignores null day when fl is null');
  assert.equal(FIXED.lendOffers472(baseSnap, 'raid:kanto', null, [row472], [], SP, null).length, 0);

  // 8c. Stale eventTeams['under:1'] on an ACTIVE bay 1 must NOT block borrowing on idle bay 0 (matches official Tn(0)).
  const staleActiveOtherBay = {
    ...baseSnap,
    eventTeams: { 'under:0': ['m1', 'm2'], 'under:1': [uid] },
    under: { ...baseSnap.under, slots: [{ bay: 1, theme: 'volcanic', mons: ['m4', 'm5', 'm6'], end: NOW + 600000 }] }
  };
  assert.equal(BASE.ugLendOffers440(staleActiveOtherBay, 0, fl, [row440], ['m1', 'm2'], SP).length, 0, 'BASE wrongly blocked by active bay 1 stale eventTeam');
  assert.equal(BASE.lendOffers472(staleActiveOtherBay, 'under:0', fl, [row472], ['m1', 'm2'], SP, today).length, 0, 'BASE 472 wrongly blocked by active bay 1 stale eventTeam');
  assert.equal(FIXED.ugLendOffers440(staleActiveOtherBay, 0, fl, [row440], ['m1', 'm2'], SP, today).length, 1);
  assert.equal(FIXED.lendOffers472(staleActiveOtherBay, 'under:0', fl, [row472], ['m1', 'm2'], SP, today).length, 1);

  // Meanwhile an IDLE bay 1 holding uid MUST still block borrowing on bay 0.
  const idleOtherBay = { ...baseSnap, eventTeams: { 'under:0': ['m1', 'm2'], 'under:1': [uid] } };
  assert.equal(FIXED.ugLendOffers440(idleOtherBay, 0, fl, [row440], ['m1', 'm2'], SP, today).length, 0);
  assert.equal(FIXED.lendOffers472(idleOtherBay, 'under:0', fl, [row472], ['m1', 'm2'], SP, today).length, 0);

  // 8d. Corrupted taste in fl.copies rejected consistently with zoneCopies507.
  const badFl = FIXED.ugLendSave440({
    ...rawFl,
    copies: { [uid]: { ...rawFl.copies[uid], taste: { h: 'bogus', up: { atk: 5 } } } }
  });
  const selSnap = { ...baseSnap, eventTeams: { 'under:0': [uid, 'm1', 'm2'] } };
  assert.equal(BASE.ugLendOffers440(selSnap, 0, badFl, [{ ...row440, selected: true }], [uid, 'm1', 'm2'], SP).length, 1, 'BASE passes invalid copy.taste');
  assert.equal(BASE.lendOffers472(selSnap, 'under:0', badFl, [{ ...row472, selected: true }], [uid, 'm1', 'm2'], SP, today).length, 1, 'BASE 472 passes invalid copy.taste');
  assert.equal(FIXED.ugLendOffers440(selSnap, 0, badFl, [{ ...row440, selected: true }], [uid, 'm1', 'm2'], SP, today).length, 0);
  assert.equal(FIXED.lendOffers472(selSnap, 'under:0', badFl, [{ ...row472, selected: true }], [uid, 'm1', 'm2'], SP, today).length, 0);

  // Valid selected copy still passes cleanly.
  const ok440 = FIXED.ugLendOffers440(selSnap, 0, fl, [{ ...row440, selected: true }], [uid, 'm1', 'm2'], SP, today);
  const ok472 = FIXED.lendOffers472(selSnap, 'under:0', fl, [{ ...row472, selected: true }], [uid, 'm1', 'm2'], SP, today);
  assert.equal(ok440.length, 1);
  assert.equal(ok440[0].taste.h, 'atk');
  assert.equal(ok472.length, 1);
  assert.equal(ok472[0].taste.h, 'atk');
});

console.log(`ALL ${passed} UGTEAM513 VERIFICATION GROUPS PASSED (base bugs reproduced, patched parity with public509 verified)`);
