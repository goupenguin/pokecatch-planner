'use strict';
// One-command full interactive frontend E2E audit runner (real 0.6.354 client, Chromium + Firefox).
// Usage: node scripts/qa-frontend680.cjs [--quick]
const { spawnSync } = require('node:child_process');
const path = require('node:path');

const quick = process.argv.includes('--quick');
const suites = quick
  ? [
      'tests/frontend-e2e680.ui.cjs',
      'tests/plan680-ui.ui.cjs',
      'tests/feed676.ui.cjs',
      'tests/vx648-team-redline.ui.cjs'
    ]
  : [
      'tests/frontend-e2e680.ui.cjs',
      'tests/plan680-ui.ui.cjs',
      'tests/candy514.ui.cjs',
      'tests/feed676.ui.cjs',
      'tests/feed615.ui.cjs',
      'tests/vx636-safety.ui.cjs',
      'tests/vx649-feed-counts.ui.cjs',
      'tests/vx648-team-redline.ui.cjs',
      'tests/hold460.ui.cjs',
      'tests/vx585-lead503.test.cjs',
      'tests/lite519.ui.cjs',
      'tests/audit679-stress.ui.cjs'
    ];

const root = path.resolve(__dirname, '..');
const results = [];
let failed = 0;

for (const rel of suites) {
  const t0 = Date.now();
  console.log(`\n=== [FRONTEND-QA] ${rel} ===`);
  const res = spawnSync(process.execPath, [path.join(root, rel)], {
    cwd: root,
    stdio: 'inherit',
    windowsHide: true,
    shell: false
  });
  const ms = Date.now() - t0;
  const ok = !res.error && res.status === 0;
  if (!ok) failed++;
  results.push({ rel, ok, status: res.status ?? 1, ms });
}

console.log('\n=== [FRONTEND-QA SUMMARY] ===');
for (const r of results) {
  console.log(`${r.ok ? 'PASS' : 'FAIL'} ${r.rel} (${r.ms}ms, rc=${r.status})`);
}
if (failed > 0) {
  console.error(`FAILED ${failed}/${results.length} frontend suites`);
  process.exit(1);
}
console.log(`ALL ${results.length}/${results.length} FRONTEND SUITES PASSED`);
