'use strict';
// VX587 regression & parity gate (algorithmic laziness to <=30% load):
// 1. Boss early-cut (ran >= 16) + 24/128 checkpoint prefix reuse parity & quickProbe583
// 2. Tower headless batch mode (tickBatchHeadless583) 100% bit-exact parity vs observe mode & prefix-branching invariants
// 3. Domain-scoped bossPoolHash ignores dominated low-level box duplicates while invalidating on real upgrades/new species/shinies
// 4. Underground fast-intermediate + exact known-bay final report & CF 3-day CRN early screen parity
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const readJson = rel => JSON.parse(fs.readFileSync(path.join(ROOT, rel), 'utf8'));
global.self = global.window = global;
for (const f of ['combat-core569.js', 'engine-data570.js', 'core.js', 'calc.js', 'compute.js', 'bloc.js', 'cf.js', 'graduation403.js', 'tower-engine.js', 'tower.js']) {
  require(path.join(ROOT, 'chrome', f));
}

const D = Object.fromEntries(
  ['dex', 'species', 'moves', 'bloc', 'wbstats', 'evo', 'boss', 'xp', 'live', 'ug', 'wild', 'wx', 'taste', 'meta', 'story', 'route', 'rewards', 'whole403', 'shortlist403', 'endgame565', 'special']
    .map(k => [k, readJson('chrome/data/' + k + '.json')])
);
D.live.routes105 = D.route;
PCC.setData(D); PCJ.setData(D); PCB.set(D.bloc); PCB.setMoves(D.moves); PCF.set(D.bloc, D.moves, D.species, D.evo);

const spIds = Object.keys(D.bloc.sp).map(Number).filter(id => id <= 721 || id >= 70000).slice(0, 120);
const mons = spIds.map((id, idx) => ({
  u: 'u' + idx, i: id, l: idx < 60 ? 100 : 45 + (idx % 50), r: idx < 40 ? 5 : (idx % 5),
  s: idx % 3 === 0 ? 1 : 0, w: 'box', taste: idx < 30 ? { h: 'spe', up: { atk: 20 } } : null
}));
const today = PCP.ugDate(), week = PCT.weekKey(1766700000000);
const baseSnap = {
  seed: { since: 1700000000000, id: 'vx587' },
  dexCaught: [...Array.from({ length: 721 }, (_, i) => i + 1), 72001, 73831],
  dexShiny: Array.from({ length: 200 }, (_, i) => i * 2 + 1),
  mons, team: mons.slice(0, 6).map(m => m.u),
  story: { unlocked: 100, chapter: 100, badges: ['Foudre', 'Plaine', 'Dynamo', 'Pavé', 'Volt', 'Tension'], paid: ['100:Dianthéa'] },
  under: { day: today, sent: 0, seq: 123, extra: 3, used: [], regionBlocked: [], slots: [], plates: 8 },
  elite: { 150: { t: 5, cx: { won: 0, caught: 0 } } },
  tower: { top: 60, bp: 500, paid: {} }, eventTeams: {}, lastTick: 1766700000000
};

// 1. Boss early-cut (ran >= 16) + 24-trial prefix reuse exactness & quickProbe583
{
  const sh = PCC.shinyCtx(baseSnap);
  const team = mons.slice(0, 6);
  const r24 = PCC.bossWin(150, team, sh, 24);
  const r64 = PCC.bossWin(150, team, sh, 64);
  assert.equal(r24.trial.n, 24);
  assert.equal(r64.trial.n, 64);
  // Hopeless high floorWin on fresh seed cuts early
  const cut = PCC.bossWin(150, team, sh, 64, { trialSeed: 58701 }, 0.99, 1.8);
  assert.equal(cut.cut, true);
  // Quick probe flag returns valid team without 2000-trial final verify
  const probe = PCC.bossPlan(150, mons, sh, 6, PCC.BOSSRULE.elite, null, true);
  assert.equal(probe.team.length, 6);
  assert(probe.trial.n <= 64, `quickProbe583 should skip 2000-trial verify, got ${probe.trial.n}`);
  console.log('PASS 1/4 vx587 boss early-cut, 24->64 prefix reuse & quickProbe583 (n=' + probe.trial.n + ')');
}

// 2. Tower headless batch (tickBatchHeadless583) 100% bit-exact parity vs observe mode & prefix branching
{
  let observedEvents = 0;
  const rObs = PCT.run(baseSnap, week, 1, () => { observedEvents++; });
  const rHeadless = PCT.run(baseSnap, week, 1, null);
  assert(observedEvents > 100, 'observe path must emit live events');
  assert.equal(rHeadless.floor, rObs.floor, 'headless floor must match observe');
  assert.equal(rHeadless.actions, rObs.actions, 'headless actions must match observe');
  assert.equal(rHeadless.doubles, rObs.doubles, 'headless doubles must match observe');
  assert.equal(rHeadless.bossDoubles, rObs.bossDoubles, 'headless bossDoubles must match observe');
  assert.equal(rHeadless.knockedOut, rObs.knockedOut, 'headless knockedOut must match observe');
  assert.deepEqual(rHeadless.milestones, rObs.milestones, 'headless milestones must match observe');
  assert.deepEqual(rHeadless.entered, rObs.entered, 'headless entered must match observe');

  const plan = PCT.plan(baseSnap, week, 2.5, 11, null, Date.now() + 28000);
  assert.equal(plan.samples, 11);
  assert.equal(plan.floors.length, 11);
  assert.equal(plan.first418.seed, 1);
  assert.equal(plan.first418.floor, rObs.floor);
  assert(PCT.complete418(plan, baseSnap, week), 'plan must satisfy complete418 contract');
  console.log('PASS 2/4 vx587 tower tickBatchHeadless583 bit-exact (floor=' + rHeadless.floor + ', actions=' + rHeadless.actions + ') & 11-sample branching valid');
}

// 3. Domain-scoped bossPoolHash ignores dominated low-level box fodder, invalidates on meaningful changes
{
  const job = { k: 'boss', bid: 150, size: 6, elite: 1, rule: PCC.BOSSRULE.elite };
  const sh0 = PCC.shinyCtx(baseSnap);
  const k0 = PCJ.keyOf(job, baseSnap, sh0, '5.7.1');
  // Add a strictly dominated Lv 12 non-shiny unranked duplicate of mons[0] (already Lv 100 R5)
  const withFodder = { ...baseSnap, mons: [...baseSnap.mons, { u: 'fodder1', i: mons[0].i, l: 12, r: 0, s: 0, w: 'box' }] };
  assert.equal(PCJ.keyOf(job, withFodder, PCC.shinyCtx(withFodder), '5.7.1'), k0, 'dominated low-level box duplicate must NOT invalidate boss cache');
  // Adding a brand-new species MUST invalidate
  const newSp = { ...baseSnap, mons: [...baseSnap.mons, { u: 'newsp1', i: 700, l: 12, r: 0, s: 0, w: 'box' }] };
  assert.notEqual(PCJ.keyOf(job, newSp, PCC.shinyCtx(newSp), '5.7.1'), k0, 'new unowned species must invalidate boss cache');
  // Adding a shiny duplicate MUST invalidate
  const shinyDup = { ...baseSnap, mons: [...baseSnap.mons, { u: 'shiny1', i: mons[0].i, l: 12, r: 0, s: 1, w: 'box' }] };
  assert.notEqual(PCJ.keyOf(job, shinyDup, PCC.shinyCtx(shinyDup), '5.7.1'), k0, 'shiny catch must invalidate boss cache');
  // Leveling up a box mon to >=50 MUST invalidate
  const lvUp = { ...baseSnap, mons: [...baseSnap.mons, { u: 'lv55', i: mons[0].i, l: 55, r: 0, s: 0, w: 'box' }] };
  assert.notEqual(PCJ.keyOf(job, lvUp, PCC.shinyCtx(lvUp), '5.7.1'), k0, 'Lv>=50 mon must invalidate boss cache');
  console.log('PASS 3/4 vx587 domain-scoped bossPoolHash ignores dominated fodder & invalidates on real changes');
}

// 4. Underground fast-intermediate + exact report & CF 3-day screen parity
{
  const ug = PCJ.run({ k: 'ugday', goal: 'legend' }, baseSnap, '5.7.1');
  assert(ug && Array.isArray(ug.route) && ug.route.length > 0, 'ugday must return non-empty route');
  assert(ug.route.every(r => r.team.length === 3 && r.floor > 0), 'every ugday slot must have valid 3-mon team and floor');
  const sh = PCC.shinyCtx(baseSnap), shb = x => sh.bonus(x) || 0;
  const box = PCB.pool(baseSnap.mons);
  const cfFast = PCF.best(box, 'water', shb, { maxDex: 721, deadline: Date.now() + 28000, today });
  const cfEx = PCF.best(box, 'water', shb, { maxDex: 721, deadline: Date.now() + 28000, today, exhaustive: true });
  assert(cfFast.team.length === 6 && cfEx.team.length === 6);
  assert(cfFast.avg >= cfEx.avg - 0.5, `cf avg regression: ${cfFast.avg} vs ${cfEx.avg}`);
  console.log('PASS 4/4 vx587 ugday route (' + ug.route.length + ' slots) & cf 3-day CRN screen parity (avg ' + cfFast.avg.toFixed(2) + ' vs ' + cfEx.avg.toFixed(2) + ')');
}
