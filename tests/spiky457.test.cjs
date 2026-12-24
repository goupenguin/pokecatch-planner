'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const {test} = require('node:test');

// Synthetic egg numbers are one-based. Only the listed eggs roll the rare form.
const values = new Map([
  [861, .9], [862, .8], [863, .09], [2339, .001], [2400, .003],
  [2500, .001], [2600, .001],
]);
function roll(type, k, slot) {
  assert.equal(type, 'egg');
  if (slot === 2) return values.has(k + 1) ? 0 : .5;
  return slot === 0 ? values.get(k + 1) : (k + 1 === 2400 ? .75 : .25);
}
const PCP = {mkRoll: () => roll};
const source = fs.readFileSync(require.resolve('../chrome/pichu.js'), 'utf8');
vm.runInNewContext(source.replace('PCP.pichu={', 'PCP.pichu={spiky183,'), {PCP});
const parents = shiny => [{w:'pension', i:132}, {w:'pension', i:25, s:shiny}];
const base = {eggLaid:860, seed:{id:1, since:2}, mons:parents(true), belue:0};
const render = patch => PCP.pichu.spiky183({...base, ...patch}, 'synthetic');
const numbers = html => [...html.replace(/<[^>]*>/g, "").matchAll(/#(\d+)/g)].map(m => +m[1]);
const labels = {natural:/自然闪/, active:/已生效.*靛莓果.*才闪/, needed:/产蛋?前.*靛莓果.*可闪/};

function check(patch, expected) {
  const [forms, list] = render(patch).split('接下来能闪的刺刺耳</b>');
  assert.deepEqual(numbers(forms), [861, 862, 863]);
  // Check visible numbers too, so duplicated untagged rows cannot pass.
  assert.deepEqual(numbers(list), expected.map(([n]) => n));
  const rows = [...list.matchAll(/<div\b[^>]*data-spiky457="([^"]+)"[^>]*>(.*?)<br>/gs)];
  assert.deepEqual(rows.map(([, kind, text]) => [numbers(text)[0], kind]), expected);
  for (const [, kind, text] of rows) assert.match(text, labels[kind]);
  assert.doesNotMatch(list, /想提前出闪/);
}

const plain = [[863,'needed'], [2339,'natural'], [2400,'natural']];
test('VX457 #863 precedes #2339 and the first three forms stay intact', () => {
  check({}, plain);
  assert.match(render({}), /#863 · 还差 3 颗 · 普通色，产前用靛莓果可闪/);
});
test('VX457 inclusive last charge, expiry and natural precedence under fruit', () => {
  const active = [[863,'active'], [2339,'natural'], [2400,'natural']];
  check({belue:3}, active);
  check({belue:2}, plain);
  check({belue:1479}, active);
  check({}, plain);
});
test('VX457 re-evaluate cached rolls after changing parents and restoring them', () => {
  check({}, plain);
  check({mons:parents(false)}, [[2339,'natural'], [2400,'needed'], [2500,'natural']]);
  check({}, plain);
});
test('VX457 server resolution suppresses predictions and uncertain serials warn', () => {
  assert.equal(render({eggServer:true}), '');
  for (const patch of [{eggWait165:1}, {eggEstimated165:true}]) {
    assert.match(render(patch), /蛋序待核实.*假设/);
  }
});
test('VX457 mixed parents yield all three categories in egg order exactly once', () => {
  const mons = [...parents(true), {w:'pension', i:26, s:false}];
  check({mons, belue:3}, [[863,'active'], [2339,'natural'], [2400,'needed']]);
});
