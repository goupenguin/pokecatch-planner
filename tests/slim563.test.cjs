'use strict';
// VX563 UI & copy slimming regression test:
// 1. Verifies legacy verbose disclaimer walls are removed from native/planner views.
// 2. Verifies 390px mobile responsive rules exist in chrome/style.css.
// 3. Verifies all slimmed chrome/*.js files pass strict syntax parsing.

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.resolve(__dirname, '..');
const read = rel => fs.readFileSync(path.join(ROOT, rel), 'utf8');

const files = [
  'chrome/game.js', 'chrome/core.js', 'chrome/app.js', 'chrome/pichu.js',
  'chrome/pension-view.js', 'chrome/wild-panel.js', 'chrome/outcomes.js',
  'chrome/view140.js', 'chrome/trade428.js'
];
for (const f of files) {
  new vm.Script(read(f), { filename: f });
}

const forbidden = [
  ['chrome/game.js', '手机上大约要几秒，算好会自动标出推荐队伍'],
  ['chrome/game.js', '粉框标出的就是要换进的。手动调整后不会再次替换。'],
  ['chrome/game.js', '（与自有方案同层起，比较入围队伍）'],
  ['chrome/game.js', '同起点 96 次模拟均值，已计入好友加成。'],
  ['chrome/game.js', '按上面顺序预演，假设每颗都收入盒子。'],
  ['chrome/core.js', '待抽按概率估算，揭晓后重排。'],
  ['chrome/pichu.js', '空槽标记表示按当前顺序预计填入的蛋，不代表已经产出。'],
  ['chrome/pichu.js', '从存档进度起算，假设持续有空槽、亲本不变、无插入蛋和加速。'],
  ['chrome/pension-view.js', '按连续在线估算，离线最多结算 8 小时，未计额外战斗或喂糖。每只单独计时，升级后重新分配。'],
  ['chrome/wild-panel.js', '各选法互斥，不会自动用果。'],
  ['chrome/app.js', '仅供参考，不会自动用果。'],
  ['chrome/app.js', '下面没套上的换人，和上面已经换进去的是二选一'],
  ['chrome/app.js', '除了上面这 '],
  ['chrome/trade428.js', '发布后可查 NPC 预计接单时间']
];
for (const [file, phrase] of forbidden) {
  assert.ok(!read(file).includes(phrase), `${file} must not retain bloated boilerplate: ${phrase}`);
}

const css = read('chrome/style.css');
assert.ok(css.includes('/* VX563: 390px mobile card readability'), 'style.css must include VX563 390px mobile block');
assert.ok(css.includes('@media (max-width:480px)'), 'style.css must define max-width:480px mobile compaction');

console.log(`PASS slim563 (${files.length} files parsed, ${forbidden.length} verbose walls removed, 390px CSS verified)`);
