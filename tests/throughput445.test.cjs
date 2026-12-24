'use strict';
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const { matrix } = require('../scripts/qa-ui443.cjs');
const cli = require.resolve('../scripts/qa-parallel.cjs');
const fixture = 'tests/throughput445.test.cjs fixture ';
if (process.argv[2] === 'fixture') {
  const [, , , id, ms] = process.argv;
  console.log('started', id, process.pid);
  setTimeout(() => {
    console.log('checked', id);
    if (id === 'fail') process.exitCode = 8;
  }, +ms);
  return;
}
function run(code, ...args) {
  const result = spawnSync(process.execPath, [cli, ...args], {
    encoding:'utf8', windowsHide:true, timeout:15000
  });
  assert.ifError(result.error);
  assert.equal(result.status, code, result.stdout + result.stderr);
  return result;
}

// Exact launch order and elapsed milliseconds from 4.0.43. Replay only, no browser or game data.
const oldNames = ['hunt441-return','line-switch441','owner441','fold441','close441','hunt441',
  'forecast441-390','candy429-390','candy429-820','candy429-1280'];
const old = oldNames.flatMap((name,i)=>['chromium-'+name,'firefox-'+oldNames[(i+4)%10]]);
const elapsed = [7792,4223,7010,5421,11391,11128,6283,3348,2308,3471,3757,3528,9785,10129,1758,8166,1761,12227,1716,7036];
const timing = new Map(old.map((key,i)=>[key,elapsed[i]]));
const current = matrix().map(t=>t.key);
assert.deepEqual([...current].sort(), [...old].sort());
function replay(list, n) {
  const slots = Array(n).fill(0);
  for (const key of list) slots[slots.indexOf(Math.min(...slots))] += timing.get(key);
  return Math.max(...slots);
}
for (let jobs=1;jobs<=6;jobs++) {
  const before = replay(old,jobs), after = replay(current,jobs);
  console.log('Replay 4.0.43',jobs,before,after);
  assert(jobs===1 ? after===before : after<before);
}
const ab = fixture+'a 1';
const dup = './tests\\throughput445.test.cjs    fixture a 1';
const twice = run(0, '--jobs','2',ab,dup);
assert.match(twice.stdout,/TOTAL 2\/2 passed/);
assert.equal(twice.stdout.match(/checked a/g).length,2);
assert.match(twice.stdout,/\[REPEAT\].*#2.*#1/);
const one = run(0, '--dedupe', ab,dup,fixture+'b 1',fixture+'b 2');
assert.match(one.stdout,/\[DUPLICATE\].*#2.*#1/);
assert.match(one.stdout,/TOTAL 3\/3 passed/);
assert.equal(one.stdout.match(/checked a/g).length,1);
assert.equal(one.stdout.match(/checked b/g).length,2);
const fail = run(1, '--dedupe',fixture+'fail 1',fixture+'fail 1',ab);
assert.match(fail.stderr,/\[FAIL\] #1 .*fail.*exit 8/);
assert.match(fail.stdout,/\[DUPLICATE\].*#2.*#1/);
assert.match(fail.stdout,/TOTAL 1\/2 passed/);
assert.match(fail.stdout,/\[PASS\] #3 /);
const bad = run(2, '--dedupe',ab,dup,'tests/../scripts/build.cjs');
assert.doesNotMatch(bad.stdout,/\[START\]/);
console.log('PASS fixed UI coverage, default repeats, explicit coalescing, failure IDs, preflight');
