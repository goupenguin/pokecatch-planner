const assert = require('assert');
const fs = require('fs');
global.self = global;
require('./core.js');
const current = JSON.parse(fs.readFileSync('save/save-real.json', 'utf8'));
// Single-node modes do not expose a full route. Preserve both checks.
const save=current.adv.nodes.filter(n=>n.type==='wild').length>=4?current:JSON.parse(fs.readFileSync('save/historical.json'));
if(current!==save)assert.strictEqual(PCP.wildEntryWindow(current.adv.nodes.filter(n=>n.type==='wild'), 'missing',1),null);
const wild = JSON.parse(fs.readFileSync('work-042/data/wild.json', 'utf8'));
const chapter = wild.ch.find(c => c.i === save.adv.chapter);
assert(chapter && chapter.routes.length >= 4);
let before = 0;
for (const route of chapter.routes) {
  const actual = save.adv.nodes.filter(n => n.type === 'wild' && n.name === route.nm).length;
  assert.strictEqual(route.wild, actual);
  const start = PCP.wildEntryWindow(chapter.routes, route.nm, before + 1);
  assert.deepStrictEqual(start, {min: before + 1, max: before + actual, wait: 0, missed: false});
  assert.strictEqual(PCP.wildEntryWindow(chapter.routes, route.nm, before + actual + 3).wait, 3);
  if (before) assert.strictEqual(PCP.wildEntryWindow(chapter.routes, route.nm, before).missed, true);
  before += actual;
}
// ????????????????????????
const wildNodes = save.adv.nodes.filter(n => n.type === 'wild');
for (let i = 0; i < wildNodes.length; i++) {
  const w = PCP.wildEntryWindow(chapter.routes, wildNodes[i].name, i + 1);
  assert(w && !w.missed && w.wait === 0 && w.min <= i + 1 && i + 1 <= w.max);
}
for (const route of chapter.routes) {
  const w = PCP.wildEntryWindow(chapter.routes, route.nm, 100);
  assert.strictEqual(w.wait, 100 - w.max);
  assert.strictEqual(PCP.wildEntryWindow(chapter.routes, route.nm, w.max).wait, 0);
  if (w.min > 1) assert(PCP.wildEntryWindow(chapter.routes, route.nm, w.min - 1).missed);
}
assert.strictEqual(PCP.wildEntryWindow(chapter.routes, 'missing', 1), null);
console.log('阶段 2B 真实存档：四段野生数量及切入区间通过');
