const assert = require('assert');
const fs = require('fs');
global.self = global;
require('./core.js');
const current = JSON.parse(fs.readFileSync('save/save-real.json', 'utf8'));
// Historical uninterrupted route and actual current nodes, including item substitutions.
const save=JSON.parse(fs.readFileSync('save/historical.json'));
const active=current.adv.nodes.filter(n=>n.type==='wild');
const groups=[];
for(const {name} of active){
 if(groups.at(-1)?.nm!==name)groups.push({nm:name,wild:0});
 groups.at(-1).wild++;
}
assert(active.length);
for(let i=0;i<active.length;i++){
 const nm=active[i].name,w=PCP.wildEntryWindow(groups,nm,i+1);
 assert(w&&!w.missed&&w.wait===0&&w.min<=i+1&&w.max>=i+1);
 assert.equal(w.max-w.min+1,active.filter(n=>n.name===nm).length);
}
assert.strictEqual(PCP.wildEntryWindow(groups,'missing',1),null);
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
