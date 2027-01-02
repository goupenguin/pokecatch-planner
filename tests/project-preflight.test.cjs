'use strict';

const assert = require('node:assert/strict');
const cp = require('node:child_process');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const output = cp.execFileSync(process.execPath, ['scripts/project-preflight.cjs', '--base', 'HEAD', '--json'], {
  cwd: root,
  encoding: 'utf8',
  windowsHide: true
});
const result = JSON.parse(output);
assert.equal(result.packageRevisionValid, true);
assert.equal(result.diffCheckError, null);
assert.deepEqual(result.docsHygieneFindings, []);
assert.equal(result.knowledgeCheckError, null);
assert.equal(result.projectDbCheckError, null);
assert.deepEqual(result.failures, []);
console.log('PASS project-preflight release manifest and documentation hygiene');
