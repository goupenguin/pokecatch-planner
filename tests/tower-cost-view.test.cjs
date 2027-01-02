'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const source = fs.readFileSync('chrome/view140.js', 'utf8');

assert.match(source, /230 \/ 240 层最低培养成本/);
assert.match(source, /当前单只试算不能替代整队结论/);
assert.match(source, /保持页面静置后会由后台补算/);
assert.match(source, /d\.open=targetIndex===0/);
assert.match(source, /结论：练这 '\+size/);
console.log('PASS tower cost view exposes explicit 230/240 conclusion and waiting state');
