'use strict';
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const path = require('node:path');

const script = 'tests/qa-parallel.test.cjs';
const cli = path.resolve(__dirname, '../scripts/qa-parallel.cjs');

// The same file serves as the fixture so that these tests need no temporary files.
if (process.argv[2] === 'fixture') {
  const [mode, ...args] = process.argv.slice(3);
  console.log('fixture-pid', process.pid, mode, ...args);
  if (mode === 'reject') {
    console.error('fixture-error');
    process.exitCode = 7;
  } else {
    setTimeout(() => console.log('fixture-done', mode), mode === 'hang' ? 10000 : 200);
  }
} else {
  function run(expected, ...argv) {
    const result = spawnSync(process.execPath, [cli, ...argv], {
      encoding: 'utf8', timeout: 15000, shell: false, windowsHide: true
    });
    assert.ifError(result.error);
    assert.equal(result.status, expected, result.stdout + result.stderr);
    return result;
  }

  const job = name => script + ' fixture ' + name;
  const { stdout } = run(0, '--jobs', '2', '--', job('a 390 cover'), job('b'), job('c'), job('d'));
  const pids = [...stdout.matchAll(/fixture-pid (\d+)/g)].map(m => m[1]);
  assert.equal(new Set(pids).size, 4);
  assert.match(stdout, /fixture-pid \d+ a 390 cover/);
  assert.match(stdout, /TOTAL 4\/4 passed .*ms/);
  let busy = 0, peak = 0;
  for (const [, event] of stdout.matchAll(/^\[(START|PASS)\] /gm)) {
    busy += event === 'START' ? 1 : -1;
    peak = Math.max(peak, busy);
  }
  assert.equal(peak, 2);
  assert.equal(busy, 0);

  const failed = run(1, '--jobs', '1', job('reject'), job('later'));
  assert.match(failed.stderr, /fixture-error/);
  assert.match(failed.stderr, /\[FAIL\].*fixture reject.*exit 7/);
  assert.match(failed.stdout, /fixture-done later/);
  assert.match(failed.stdout, /TOTAL 1\/2 passed/);
  const timed = run(1, '--timeout-ms', '1000', '--jobs', '1', job('hang'), job('after-timeout'));
  assert.match(timed.stderr, /\[FAIL\].*fixture hang.*timeout 1000ms/);
  assert.doesNotMatch(timed.stdout, /fixture-done hang/);
  assert.match(timed.stdout, /fixture-done after-timeout/);
  assert.match(timed.stdout, /TOTAL 1\/2 passed/);

  for (const invalid of [[], ['--jobs', '0', script], ['--timeout-ms', 'NaN', script],
    ['--typo', script], [job('never'), 'tests/missing-test.cjs'], ['tests/*.cjs'],
    ['tests/../scripts/build.cjs'], ['scripts/build.cjs'], ['tests/slot423.test.cjs && exit']]) {
    const bad = run(2, ...invalid);
    assert.doesNotMatch(bad.stdout, /fixture-pid|\[START\]/);
  }
  console.log('PASS bounded parallelism, isolated processes, arguments, errors, timeout, input checks');
}
