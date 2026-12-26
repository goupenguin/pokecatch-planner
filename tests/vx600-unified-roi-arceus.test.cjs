'use strict';
// VX600 (Final v6.0.0): Unified ROI priority engine + 18-squad disjoint roster planner.
// 1. PCStore569.dailyPriority600 — concrete reward deltas, graceful missing/empty inputs,
//    deterministic ranking, zero mutation of `snap`.
// 2. PCStore569.planDisjointTeams600 — 18-team disjoint roster (zero duplicate UIDs),
//    mega+base conflict prevention, same-species shiny/normal rule, swap-pass improvement
//    over naive greedy, and exact gap reporting on undersized boxes.
// 3. PCEndgameView565 — rendering of the collapsible priority surface + memoization preserved.
const assert = require('node:assert/strict');

global.self = global;
require('../chrome/core.js');
require('../chrome/calc.js');
const store = require('../chrome/planner-store569.js');
require('../chrome/endgame-view565.js');

// ---------------------------------------------------------------------------
// 1. dailyPriority600: concrete deltas, graceful inputs, deterministic, no mutation
// ---------------------------------------------------------------------------
{
  const baseSnap = () => ({
    seed: { id: 1, since: 2 },
    program8: { day: '2026-12-26', candy: 'ghost', bloc: { boss: 71 } },
    under: { sent: 2, extra: 0, day: '2026-12-26' },
    candy: { left: 0, run: null },
    bloc: { left: 2, run: null }
  });

  // Concrete per-mode delta text (one mode at a time for exact assertions).
  const ug = store.dailyPriority600(baseSnap(), { ug: { runsLeft: 6, salvageLegendEv: 3 } });
  assert.equal(ug.items[0].mode, 'ug');
  assert.equal(ug.items[0].title, '地下通道还剩 6 趟未派');
  assert.equal(ug.items[0].delta, '预计打捞传说 EV ≈ +3 颗');

  const cf = store.dailyPriority600(baseSnap(), { cf: { floorNow: 12, floorNext: 15, reward: '多 1 颗稀有糖果' } });
  assert.equal(cf.items[0].mode, 'cf');
  assert.equal(cf.items[0].delta, '从 12 层再冲 3 层到 15 层 → 多 1 颗稀有糖果');

  const bloc = store.dailyPriority600(baseSnap(), { bloc: { tierGap: 2, reward: '红色方块 ×5' } });
  assert.equal(bloc.items[0].mode, 'bloc');
  assert.equal(bloc.items[0].delta, '再拿 2 档到 红色方块 ×5');

  const tower = store.dailyPriority600(baseSnap(), { tower: { winsNeeded: 4, nextTier: 'S', reward: '本周结算 +20 传说 EV' } });
  assert.equal(tower.items[0].mode, 'tower');
  assert.equal(tower.items[0].delta, '再赢 4 场到 S 档 → 本周结算 +20 传说 EV');

  const raid = store.dailyPriority600(baseSnap(), { raid: { unplayed: ['关都·每日团战'], mega: { name: '胡地超级石', proximity: true } } });
  assert.equal(raid.items[0].mode, 'raid');
  assert.match(raid.items[0].delta, /双连点/);
  const raidUnplayed = raid.items.find(i => i.id === 'raid-unplayed');
  assert.ok(raidUnplayed, 'unplayed raid window surfaces');
  assert.equal(raidUnplayed.delta, '打完拿到今日限定奖励');

  const push = store.dailyPriority600(baseSnap(), { push: { gap: 5, prize: '传说石板' } });
  assert.equal(push.items[0].mode, 'push');
  assert.equal(push.items[0].delta, '拿下奖品「传说石板」');

  // Deterministic ranking + envelope priority + zero mutation.
  const snap = baseSnap();
  const before = JSON.stringify(snap);
  const ctx = {
    ug: { runsLeft: 6, salvageLegendEv: 3 },
    raid: { mega: { name: '胡地超级石', proximity: true } },
    cf: [{ title: '手动候选', delta: '具体收益 +99 糖果', priority: 999 }]
  };
  const r1 = store.dailyPriority600(snap, ctx);
  const r2 = store.dailyPriority600(snap, ctx);
  assert.deepEqual(r2, r1, 'deterministic ranking across identical inputs');
  assert.equal(JSON.stringify(snap), before, 'snap must not be mutated');
  assert.equal(r1.items.length, 3);
  assert.equal(r1.items[0].title, '手动候选', 'explicit priority beats mode weights');
  assert.equal(r1.items[0].delta, '具体收益 +99 糖果');
  for (let i = 1; i < r1.items.length; i++) assert.ok(r1.items[i - 1].score >= r1.items[i].score, 'sorted by score desc');

  // `{ modes: {...} }` wrapper is equivalent to passing summaries directly.
  const wrapped = store.dailyPriority600(snap, { modes: { ug: { runsLeft: 6, salvageLegendEv: 3 } } });
  const direct = store.dailyPriority600(snap, { ug: { runsLeft: 6, salvageLegendEv: 3 } });
  assert.deepEqual(wrapped, direct, 'modes-wrapper and direct summaries agree');

  // Graceful missing / empty inputs (never throws, empty items).
  assert.deepEqual(store.dailyPriority600(null), { items: [], count: 0, summary: '' });
  assert.deepEqual(store.dailyPriority600(undefined, {}), { items: [], count: 0, summary: '' });
  assert.deepEqual(store.dailyPriority600({}, {}), { items: [], count: 0, summary: '' });
  assert.deepEqual(store.dailyPriority600(baseSnap(), { tower: { winsNeeded: 0 } }), { items: [], count: 0, summary: '' });
  // Envelopes with blank title/delta are silently skipped.
  assert.deepEqual(store.dailyPriority600(baseSnap(), { ug: [{ title: '', delta: 'x' }, { title: 'x', delta: '' }, null] }), { items: [], count: 0, summary: '' });
  console.log('PASS 1/3 dailyPriority600 concrete deltas, graceful inputs, deterministic ranking, zero mutation');
}

// ---------------------------------------------------------------------------
// 2. planDisjointTeams600: disjoint 18-team, legality, swap improvement, gaps
// ---------------------------------------------------------------------------
{
  // 2a. 18-team disjoint roster: zero duplicate UIDs across all squads.
  const mons = [];
  for (let t = 0; t < 18; t++) {
    for (let k = 0; k < 4; k++) {
      mons.push({ u: 'm' + t + '_' + k, i: 1 + t * 10 + k, s: k % 2, l: 50 + k * 10, r: k % 5 });
    }
  }
  const specs18 = [];
  for (let t = 0; t < 18; t++) specs18.push({ id: 'team' + t, label: '队伍' + t, size: 3 });
  const plan18 = store.planDisjointTeams600(mons, specs18);
  assert.equal(plan18.squads.length, 18);
  const allUids = plan18.squads.flatMap(s => s.members.map(m => m.u));
  assert.equal(new Set(allUids).size, allUids.length, 'ZERO duplicate UIDs across all 18 squads');
  assert.ok(plan18.squads.every(s => s.filled === 3), 'all 18 squads fully filled');
  assert.equal(plan18.unassignedCount, 18, 'exactly the overflow mons stay unassigned');
  assert.ok(Number.isFinite(plan18.totalScore));

  // 2b. Mega + base pair must never share a squad (strict default rule).
  const megaPlan = store.planDisjointTeams600(
    [
      { u: 'mega', i: 70061, s: 0, l: 100, r: 5 }, // Mega Charizard X -> base 6
      { u: 'base', i: 6, s: 0, l: 100, r: 1 }
    ],
    [{ id: 'mt', label: 'mega-test', size: 2 }]
  );
  assert.equal(megaPlan.squads[0].members.length, 1, 'mega + base cannot coexist');
  assert.equal(megaPlan.squads[0].members[0].u, 'mega');
  assert.equal(megaPlan.gaps.length, 1);
  assert.equal(megaPlan.gaps[0].missing, 1);

  // 2c. Same-species shiny/normal rule: at most 1 normal + 1 shiny per squad.
  const spPlan = store.planDisjointTeams600(
    [
      { u: 's1', i: 25, s: 1, l: 90, r: 4 },
      { u: 's2', i: 25, s: 1, l: 80, r: 3 },
      { u: 'n1', i: 25, s: 0, l: 70, r: 2 }
    ],
    [{ id: 'sp', label: 'species-test', size: 3 }]
  );
  assert.equal(spPlan.squads[0].members.length, 2, 'two shinies of one species conflict');
  assert.deepEqual(spPlan.squads[0].members.map(m => m.u).sort(), ['n1', 's1']);
  assert.equal(spPlan.gaps[0].missing, 1);

  // 2d. Swap pass improves over naive greedy (greedy: A→m1 + B→m2 = 10, swap → 109).
  const swapPlan = store.planDisjointTeams600(
    [
      { u: 'm1', i: 1, s: 0, vA: 10, vB: 100 },
      { u: 'm2', i: 2, s: 0, vA: 9, vB: 0 }
    ],
    [
      { id: 'A', label: 'A', size: 1, scoreFn: m => m.vA },
      { id: 'B', label: 'B', size: 1, scoreFn: m => m.vB }
    ]
  );
  assert.equal(swapPlan.squads[0].members[0].u, 'm2', 'swap pass moves m2 to A');
  assert.equal(swapPlan.squads[1].members[0].u, 'm1', 'swap pass moves m1 to B');
  assert.equal(swapPlan.totalScore, 109, 'swap pass beats naive greedy total');

  // 2e. Exact gap reporting on an undersized box (slots + target score shortfall).
  const gapPlan = store.planDisjointTeams600(
    [{ u: 'a', i: 1, s: 0, l: 50, r: 3 }],
    [
      { id: 'g1', label: '一队', size: 3, targetScore: 100 },
      { id: 'g2', label: '二队', size: 2 }
    ]
  );
  assert.equal(gapPlan.squads[0].missing, 2);
  assert.equal(gapPlan.squads[0].score, 80);
  assert.equal(gapPlan.squads[0].metTarget, false);
  assert.equal(gapPlan.squads[1].missing, 2);
  assert.equal(gapPlan.unassignedCount, 0);
  assert.equal(gapPlan.gaps.length, 2);
  const g1 = gapPlan.gaps.find(g => g.id === 'g1');
  assert.match(g1.reason, /缺 2 只未填满/);
  assert.match(g1.reason, /低于目标分 20/);

  // 2f. Graceful empty inputs + friend mons excluded.
  assert.deepEqual(store.planDisjointTeams600([], []), { squads: [], unassignedCount: 0, totalScore: 0, gaps: [] });
  assert.deepEqual(store.planDisjointTeams600(null, null), { squads: [], unassignedCount: 0, totalScore: 0, gaps: [] });
  const friendPlan = store.planDisjointTeams600(
    [{ u: 'f:friend:1', i: 483, s: 1, l: 100, r: 5 }, { u: 'own', i: 483, s: 0, l: 80, r: 3 }],
    [{ id: 'x', label: 'x', size: 2 }]
  );
  assert.equal(friendPlan.squads[0].members.length, 1, 'borrowed (f:) mons are never owned');
  assert.equal(friendPlan.squads[0].members[0].u, 'own');
  console.log('PASS 2/3 planDisjointTeams600 18-team disjoint, legality, swap improvement, exact gaps');
}

// ---------------------------------------------------------------------------
// 3. endgame-view565 rendering + memoization preserved
// ---------------------------------------------------------------------------
{
  const D = {};
  for (const n of ['species', 'bloc', 'evo', 'moves', 'live', 'taste', 'xp', 'shortlist403', 'whole403', 'boss', 'ug', 'endgame565']) {
    D[n] = require('../chrome/data/' + n + '.json');
  }
  PCC.setData(D);

  const snap = {
    seed: { id: 123, since: 456 },
    program8: { day: '2026-12-26', candy: 'ghost', bloc: { boss: 71 } },
    under: { sent: 0, extra: 0, day: '2026-12-26' },
    items: { 'taste-dry': 40, 'taste-spicy': 10, 'mystery-candy': 5 },
    mons: [
      { u: 'm-yv', i: 717, s: 1, l: 100, r: 5, w: 'box', td: 1, taste: { h: 'atk', up: { def: 9.0377 }, sw: {}, n: 0 } },
      { u: 'm-dialga', i: 483, s: 1, l: 100, r: 5, w: 'box', td: 1, taste: { h: 'atk', up: { spa: 25 }, sw: {}, n: 25 } },
      { u: 'g1', i: 48701, s: 1, l: 100, r: 5, w: 'box', td: 2, taste: { h: 'atk', up: { spa: 25 }, sw: {}, n: 25 } }
    ]
  };

  // summarize memoization (WeakMap) still returns the identical object, fast.
  const opts = { todayCandy: 'ghost', todayBloc: 71 };
  const s1 = PCEndgameView565.summarize(snap, D, PCC, opts);
  const t0 = Date.now();
  for (let k = 0; k < 100; k++) {
    assert.strictEqual(PCEndgameView565.summarize(snap, D, PCC, opts), s1, 'memoized summarize returns identical object');
  }
  assert.ok(Date.now() - t0 < 100, '100x memoized summarize must stay fast');
  assert.equal(s1.todayFocus[0].key, '717:1', 'todayFocus still resolves to Yveltal');

  // Minimal DOM stub sufficient for the read-only render path.
  function makeNode(tag) {
    return {
      tag, style: {}, dataset: {}, children: [], textContent: '', type: '', className: '',
      src: '', alt: '', title: '', loading: '', decoding: '', referrerPolicy: '', open: false,
      setAttribute() {}, remove() {},
      append(...n) { for (const x of n) if (x != null) this.children.push(x); },
      replaceChildren(...n) { this.children = n.filter(x => x != null); },
      querySelectorAll() { return []; },
      get childElementCount() { return this.children.length; }
    };
  }
  function findData(node, key, val) {
    if (!node) return null;
    if (node.dataset && node.dataset[key] === val) return node;
    for (const c of (node.children || [])) { const hit = findData(c, key, val); if (hit) return hit; }
    return null;
  }
  function countData(node, key, val) {
    if (!node) return 0;
    let n = (node.dataset && node.dataset[key] === val) ? 1 : 0;
    for (const c of (node.children || [])) n += countData(c, key, val);
    return n;
  }
  global.document = {
    getElementById: () => null,
    createElement: tag => makeNode(tag),
    head: makeNode('head'),
    documentElement: makeNode('html')
  };

  const box = makeNode('div');
  const api = {
    name: id => (D.species.sp[id] && D.species.sp[id].n) || ('#' + id),
    todayCandy: 'ghost',
    todayBloc: 71,
    jump: () => {},
    modeSummaries: { ug: { runsLeft: 6, salvageLegendEv: 3 }, tower: { winsNeeded: 4, nextTier: 'S' } }
  };
  PCEndgameView565.render(box, snap, D, api);

  const priNode = findData(box, 'pri600', '1');
  assert.ok(priNode, 'collapsible [data-pri600] surface renders');
  assert.equal(priNode.tag, 'details');
  assert.equal(priNode.children.length, 3, 'summary + 2 concrete action lines');
  assert.equal(priNode.children[0].tag, 'summary');
  assert.equal(box.dataset.endgame565, '1');
  // The unified card invariant is untouched: still exactly one roi570/today card.
  assert.equal(countData(box, 'roi570', '1'), 1, 'exactly one unified ROI card');
  assert.equal(countData(box, 'endgameToday565', '1'), 1, 'exactly one today-spotlight card');

  // Render memoization: second render with the same snap short-circuits (no duplicate pri600).
  PCEndgameView565.render(box, snap, D, api);
  assert.equal(countData(box, 'pri600', '1'), 1, 'no duplicate pri600 after memoized re-render');
  assert.equal(box._snap, snap);
  assert.ok(typeof box._rKey578 === 'string');

  // When dailyPriority600 has no items, the surface is omitted (no orphan details).
  const boxEmpty = makeNode('div');
  PCEndgameView565.render(boxEmpty, { ...snap, under: null }, D, { name: api.name, todayCandy: 'ghost', todayBloc: 71, jump: () => {}, modeSummaries: {} });
  assert.equal(findData(boxEmpty, 'pri600', '1'), null, 'empty priority omits the surface');
  console.log('PASS 3/3 endgame-view565 rendering + memoization preserved');
}

console.log('ALL VX600 checks passed');
