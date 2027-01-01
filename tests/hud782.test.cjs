'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const ROOT = require('node:path').resolve(__dirname, '..');
const read = file => fs.readFileSync(require('node:path').join(ROOT, file), 'utf8');

assert.equal(fs.existsSync(require('node:path').join(ROOT, 'chrome', 'away306.js')), false);
assert.equal(fs.existsSync(require('node:path').join(ROOT, 'chrome', 'away309.js')), false);
assert.equal(fs.existsSync(require('node:path').join(ROOT, 'chrome', 'away310.js')), false);

const app = read('chrome/app.js');
const game = read('chrome/game.js');
const forecast = read('src/core/solvers/forecast.js');
const panel = read('src/panel/panel-app.js');
assert.match(app, /plannerHome782/);
assert.match(app, /所有已算队伍的秒数/);
assert.doesNotMatch(app, /data-pilot7="(?:start|resume|auto|night|train162|smart163|rare169)"/);
assert.doesNotMatch(game, /还需 '\+forecast\.first\+' 场/);
assert.match(game, /投球测速中/);
assert.match(game, /data-pcp="boss-eta"/);
assert.doesNotMatch(forecast, /offlineBossReroll|planOfflineBossSnipeReroll|离线首领闪光换位改命/);
assert.doesNotMatch(panel, /offlineBossReroll|离线首领闪光换位改命/);

const clockSource = read('chrome/calc.js').match(/C\.bossClock782=seconds=>\{[\s\S]*?\n\};/)[0];
const clockCtx = { C: {} };
vm.runInNewContext(clockSource, clockCtx);
assert.equal(clockCtx.C.bossClock782(45), '45 秒');
assert.equal(clockCtx.C.bossClock782(75), '2 分钟');
assert.equal(clockCtx.C.bossClock782(3600), '1.0 小时');

const tableSource = app.match(/function bossSpeedTable782\(list\)\{[\s\S]*?\r?\n\}\r?\nfunction winText/)[0].replace(/\r?\nfunction winText[\s\S]*$/, '');
const ctx = {
  C: { bossDuration782: p => p.seconds },
  bossTrial674: p => p?.trial,
  bossNote674: () => '',
  sprImg: id => `<img>${id}</img>`,
  nm: id => `M${id}`,
  esc: s => String(s),
  pct: n => `${Math.round(n * 100)}%`
};
vm.runInNewContext(`${tableSource}\nthis.bossSpeedTable782=bossSpeedTable782;`, ctx);
const html = ctx.bossSpeedTable782([
  { bid: 1, title: '慢首领', cat: '传说首领', plan: { seconds: 130, win: 1, trial: { n: 2000 }, team: [{ i: 25, s: false }] } },
  { bid: 2, title: '快首领', cat: '传说首领', plan: { seconds: 105, win: 1, trial: { n: 2000 }, team: [{ i: 26, s: true }] } }
]);
assert.ok(html.indexOf('快首领') < html.indexOf('慢首领'));
assert.match(html, /约 105 秒/);
assert.match(html, /最快/);

console.log('hud782 OK');
