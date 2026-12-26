'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {execFileSync} = require('node:child_process');
const root = path.resolve(__dirname, '..');
const doc = fs.readFileSync(path.join(root,'ARCHITECTURE.md'), 'utf8');
for (const file of ['chrome/','chrome/manifest.json','chrome/app.js','chrome/game.js',
  'manifests/firefox-classic.json','scripts/classic-build.cjs']) {
  assert.ok(doc.includes(file) && fs.existsSync(path.join(root,file)), file);
}
assert.doesNotMatch(doc, /v?4\.0\.0|src\/workers\/sim-worker\.js/);
console.log('PASS architecture production paths');
const files = fs.readdirSync(path.join(root,'chrome')).filter(f => f.endsWith('.js'));
assert.ok(files.length);
const node = args => execFileSync(process.execPath,args,{cwd:root,windowsHide:true,encoding:'utf8'});
for (const file of files) node(['--check','chrome/' + file]);
console.log('PASS node --check ' + files.length + ' chrome/*.js');
const output = node(['scripts/qa-tier590.cjs','--tier','smoke']);
assert.match(output,/^PASS smoke \d+ms$/m);
console.log(output.trim().split(/\r?\n/).pop());
