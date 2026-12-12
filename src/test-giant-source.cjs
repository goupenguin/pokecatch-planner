// Verify the fixed chapter definition; generated wild/trainer battles still require simulation.
const assert = require('assert');
const fs = require('fs');
const vm = require('vm');
const path = require('path');
const source = fs.readFileSync(path.join(__dirname, '../src-live/app.js'), 'utf8');
const start = source.indexOf('{name:"Grotte Cyclop\u00e9enne",reg:"unova",ace:100');
const end = source.indexOf(']},{name:"Badge Col\u00e9opt\u00e8re"', start);
assert(start >= 0 && end > start, 'Giant Chasm chapter definition missing');
const chapter = vm.runInNewContext('(' + source.slice(start, end + 2) + ')');
assert.deepStrictEqual(Array.from(chapter.lv), [90, 99]);
assert.equal(chapter.steps.filter(x => x.kind === 'heal').length, 5);
const routes = chapter.steps.filter(x => x.kind === 'route');
assert.equal(routes.length, 12);
assert.equal(routes.reduce((n, x) => n + x.wild, 0), 15);
assert.equal(routes.reduce((n, x) => n + x.trainers, 0), 12);
const last = chapter.steps.at(-1);
assert.equal(last.leader, 'Goyah');
assert.equal(last.badge, null);
assert.equal(last.power, .99);
assert.deepStrictEqual(Array.from(last.team, x => Array.from(x)), [[617,98],[626,98],[621,98],[584,98],[589,98],[637,100]]);
const app = fs.readFileSync(path.join(__dirname, 'app.js'), 'utf8');
assert(app.includes("cat:'章节超级团体战',size:6,rule:bossRule('plain')"));
const raids = require('./data/live.json').raids;
const species = require('./data/bloc.json').sp;
for (const raid of raids) {
  const m = source.match(new RegExp('\\{base:\\d+,slug:"[^"]+",game:"[^"]+",types:\\[[^\\]]+\\],stats:\\{[^}]+\\},height:[\\d.]+,weight:[\\d.]+,id:' + raid.mega + ',tag:"M",form:"[^"}]+"\\}'));
  assert(m, 'missing source mega form ' + raid.key);
  const form = vm.runInNewContext('(' + m[0] + ')');
  assert.deepStrictEqual(Array.from(species[raid.mega][0]), ['hp','atk','def','spa','spd','spe'].map(k => form.stats[k]));
  assert.deepStrictEqual(Array.from(species[raid.mega][1]), Array.from(form.types));
}
console.log('Verified chapter configuration, Alder team, chapter raid rule and 10 mega forms\' base stats/types.');
