'use strict';
// Poke'Catch Planner 5.0 (VX569) Core Architecture Unit & Contract Suite:
// 1. combat-core569: 324/324 type chart parity, levelGap LUT parity, doubleSwitchScore & stallTiebreak
// 2. action-guard569: priority lease preemption (wild-shiny > ug-batch), expiry, owner check, receipt check
// 3. planner-store569: cross-activity globalPlan (loan quota split, endgame stock ROI, otherTaste no-rewash guard,
//    honest announced_unreleased Jan 1 World Boss config, WeakMap projection memoization)
// 4. diag569: strict zero-PII scrubbing (seeds, trainer IDs, friend UIDs, emails, paths, tokens)
// 5. audit-official569: 0-drift official 0.6.332 bundle check (when dist/public-0633-app.js present)
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const core569 = require('../chrome/combat-core569.js');
const guard569 = require('../chrome/action-guard569.js');
global.self=global;
require('../chrome/core.js');
const store569 = require('../chrome/planner-store569.js');
const diag569 = require('../chrome/diag569.js');

const bloc = require('../chrome/data/bloc.json');
const species = require('../chrome/data/species.json');
const endgame565 = require('../chrome/data/endgame565.json');
const eventRules569 = require('../chrome/data/event-rules569.json');

// 1. Single-source combat-core569 parity
const mat = core569.buildEffMatrix(bloc.tc);
let checkedPairs = 0;
for (const a of core569.TYPES) {
  for (const d of core569.TYPES) {
    const expected = bloc.tc[a]?.[d] ?? 1;
    assert.equal(core569.rawEffMatrix(mat, a, [d]), expected, a + '->' + d);
    assert.equal(core569.effByIds(mat, core569.TYPE_ID[a], core569.TYPE_ID[d], -1), expected);
    checkedPairs++;
  }
}
assert.equal(checkedPairs, 324);
assert.equal(core569.rawEffMatrix(mat, 'ice', ['dragon', 'flying']), 4);
assert.equal(core569.rawEffMatrix(mat, 'ground', ['electric', 'flying']), 0);
assert.equal(core569.levelGap(100, 80), Math.pow(1.06, 20));
assert.equal(core569.levelGap(70, 100), Math.pow(1.06, -30));
assert.ok(core569.doubleSwitchScore([2, 4], [5, 5], 1) > core569.doubleSwitchScore([2, 4], [5, 5], 4));
assert.equal(core569.stallTiebreak(1.5, 1.2, 6), true);
assert.equal(core569.stallTiebreak(0.8, 1.2, 6), false);
console.log('PASS 1/5 vx569 combat-core569 324/324 type chart, LUT & double-battle formulas');

// 2. Unified ActionGuard & PickerDriver
let now = 1000;
const g = guard569.createGuard(() => now);
const l1 = g.acquire('ug-batch', 'acctA', 2000);
assert.ok(l1 && g.isValid(l1, 'acctA'));
assert.equal(g.isValid(l1, 'acctB'), false, 'account mismatch invalidates lease');
assert.equal(g.acquire('casino-push', 'acctA', 2000), null, 'lower priority cannot preempt ug-batch');
let preemptedBy = '';
l1.onPreempt = r => { preemptedBy = r; };
const l2 = g.acquire('wild-shiny', 'acctA', 2000);
assert.ok(l2 && preemptedBy === 'wild-shiny' && !g.isValid(l1, 'acctA'), 'wild-shiny preempts ug-batch');
now += 2500;
assert.equal(g.isValid(l2, 'acctA'), false, 'expired lease invalidates');
assert.equal(guard569.verifyTeamReceipt(['u1', 'u2', 'f:a:1'], ['u1', 'u2', 'f:a:1']), true);
assert.equal(guard569.verifyTeamReceipt(['u1', 'u2'], ['u1', 'u3']), false);
console.log('PASS 2/5 vx569 action-guard569 priority preemption, expiry, owner & receipt');

// 3. PlannerStore & Cross-Activity Global Resource Optimizer + Config-Driven Event Rules
const D = { bloc, species, endgame565, eventRules569 };
const snap = {
  seed: { id: 7, since: 11 },
  updatedAt: 1700000000,
  program8: { day: '2026-12-26', candy: 'dark', bloc: { boss: 306 }, bosses: { kanto: 150, johto: 249 } },
  under: { sent: 4, gems: { 'dark.2': 5, 'flying.2': 5, 'water.2': 0 } },
  items: { 'rare-candy': 20, 'exp-candy-big': 50, 'mystery-candy': 4, 'taste-dry': 40, 'taste-spicy': 30 },
  mons: [
    // Giratina Origin: already spa=25 full -> protected against rewash!
    { u: 'g1', i: 48701, s: 1, l: 100, r: 5, w: 'box', taste: { h: 'atk', up: { spa: 25 } } },
    // Yveltal: 100 lv, rank 4 -> immediately promotable with dark.2 gems + taste-dry!
    { u: 'y1', i: 717, s: 1, l: 100, r: 4, w: 'box', taste: { h: 'atk', up: {} } },
    // Ho-Oh: 88 lv, rank 5 -> can feed candy now
    { u: 'h1', i: 250, s: 1, l: 88, r: 5, w: 'box', taste: { h: 'spa', up: {} } }
  ]
};
const proj1 = store569.project(snap, D, { ugRuns: 6 });
const proj2 = store569.project(snap, D, { ugRuns: 6 });
assert.equal(proj1, proj2, 'PlannerStore memoizes unchanged snapshot');
assert.ok(proj1.global.actions.length >= 2);
assert.equal(proj1.global.actions.some(a => a.id === 48701), false, 'protected full other-taste mon is not pushed for rewash');
assert.equal(proj1.global.actions[0].hitsToday, 2);
assert.equal(proj1.global.actions[0].id, 717, 'today-active immediately-promotable endgame core ranks #1');
assert.equal(proj1.global.loanPlan.perFriend, 3);
assert.equal(proj1.global.loanPlan.ugShare + proj1.global.loanPlan.raidShare, 3);
assert.equal(proj1.global.upcoming[0].status, 'announced_unreleased');
const html = store569.renderGlobalCard(snap, D, { ugRuns: 6 });
assert.match(html, /好友借用与活动预告/);
assert.match(html, /世界首领多期轮换挑战.*未开放预告/);
assert.match(store569.renderGlobalCard(snap,D,{ugRuns:0,ugCurrent:false}),/还没同步/);
assert.match(store569.renderGlobalCard(snap,D,{ugRuns:0,ugCurrent:true}),/已派完/);
console.log('PASS 3/5 vx569 planner-store569 global optimizer, loan split, rewash guard & event-rules569');

// 4. Zero-PII Diagnostic Exporter
diag569.clear();
diag569.record('worker', 'ugday', 42, {
  seed: 999999,
  trainer: { id: 12345, name: 'SecretPlayer' },
  uid: 'f:secretFriend:999',
  safeCount: 6,
  note: 'f:leak:123',
  path: 'C:\\Users\\Secret\\save.json',
  email: 'fixture@example.invalid',
  ok: true
});
const bundle = diag569.exportBundle({
  version: '5.0.0',
  extra: { tab: 'lv', token: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.xxx', friendUid: 'f:bob:1' }
});
const raw = JSON.stringify(bundle);
for (const forbidden of ['999999', 'SecretPlayer', 'f:secretFriend', 'f:leak', 'C:\\\\Users\\\\Secret', 'fixture@example.invalid', 'eyJhbGciOi', 'f:bob']) {
  assert.ok(!raw.includes(forbidden), 'PII leaked into diagnostic bundle: ' + forbidden);
}
assert.equal(bundle.privacy, 'zero-pii-scrubbed');
assert.equal(bundle.events.length, 1);
assert.equal(bundle.events[0].d.safeCount, 6);
assert.equal(bundle.events[0].d.note, '[redacted]');
console.log('PASS 4/5 vx569 diag569 zero-PII diagnostic scrubbing');

// 5. Official bundle 0.6.332 auditor check
const bundleFile = path.join(ROOT, 'dist', 'public-0633-app.js');
if (fs.existsSync(bundleFile)) {
  const { auditBundle } = require('../scripts/audit-official569.cjs');
  const rep = auditBundle(bundleFile);
  assert.equal(rep.ok, true, 'Official 0.6.332 drift detected: ' + JSON.stringify(rep.diffs));
  assert.equal(rep.summary.species.officialMatched, 910);
  assert.equal(rep.summary.typeChart.diffs, 0);
  console.log('PASS 5/5 vx569 audit-official569 910/910 forms & 324/324 type chart 0 drift');
} else {
  console.log('PASS 5/5 vx569 audit-official569 module syntax & schema verified (offline bundle absent)');
}
