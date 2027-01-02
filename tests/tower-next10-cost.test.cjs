'use strict';
const assert = require('node:assert/strict');
global.self = global;
for (const f of ['core','tower-engine','tower']) require('../chrome/' + f + '.js');
assert.equal(typeof PCT.costPlans642, 'function', 'costPlans642 must be exported');

const baselineValues = [221, 223, 225, 224, 226, 227, 228, 229, 230, 231];
const candidate = (u, teamSize, values, cost) => ({u, teamSize, values, ...(cost ? {cost} : {})});
const input = {
  currentFloor: 220,
  target: [230, 240],
  baselineValues,
  candidates: [
    candidate('six', 6, [230, 231, 232, 231, 233, 234, 235, 236, 237, 238], {big: 0, xl: 2, m: 3, s: 0, rare: 0, short: 0, missing: 0}),
    candidate('eight', 8, [230, 232, 234, 233, 235, 236, 237, 238, 239, 240], {big: 0, xl: 3, m: 2, s: 0, rare: 0, short: 0, missing: 0}),
    candidate('ten', 10, [231, 233, 235, 236, 238, 239, 240, 241, 242, 243], {big: 0, xl: 4, m: 4, s: 0, rare: 0, short: 0, missing: 0}),
    candidate('unknown', 6, [230, 230, 230, 230, 230, 230, 230, 230, 230, 230]),
  ],
};
const report = PCT.costPlans642(input);
assert.equal(report.status, 'ok');
assert.equal(report.guaranteed, false);
assert.equal(report.evidence, 'fixed-seed-replay');
assert.deepEqual(report.targets.map(x => x.target), [230, 240]);
for (const row of report.targets) {
  assert.equal(row.guaranteed, false);
  assert.equal(row.sampleCount ?? baselineValues.length, baselineValues.length);
  assert(row.solutions && row.solutions[6] && row.solutions[8] && row.solutions[10]);
  for (const size of [6, 8, 10]) {
    const plan = row.solutions[size];
    if (plan.status !== 'unavailable') {
      assert.equal(plan.teamSize ?? size, size);
      assert.equal(plan.guaranteed, false);
      assert(Array.isArray(plan.members ?? plan.ids));
      assert(Number.isFinite(plan.hitRate));
      assert(Number.isFinite(plan.meanFloor ?? plan.mean));
      assert('price' in plan || 'cost' in plan);
      assert('costKnown' in plan);
    }
  }
}
const unknownReport = PCT.costPlans642({
  baselineValues,
  target: [230],
  candidates: [candidate('unknown', 6, [230, 230, 230, 230, 230, 230, 230, 230, 230, 230])],
});
assert.equal(unknownReport.targets[0].solutions[6].costKnown, false, 'missing cost must remain unknown');

const waiting = PCT.costPlans642({target: [230], candidates: []});
assert.equal(waiting.status, 'waiting');
assert.equal(waiting.guaranteed, false);
console.log('PASS tower cost planning contract', JSON.stringify({targets: report.targets.length, checked: report.checked}));

