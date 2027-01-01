'use strict';
// Poke'Catch Planner 5.0 · 12-Domain Fast Regression Runner (qa-domain569)
// Runs the highest-signal contract, official-parity, perf & UI tests across 12 clean domains in parallel.
// Usage: node scripts/qa-domain569.cjs [--jobs 4] [--domain engine,casino]
const { spawn } = require('node:child_process');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');

const DOMAINS = [
  { id: 'engine', name: '单源战斗内核与官方对拍', cmds: [
    ['node', ['tests/vx569.test.cjs']],
    ['node', ['tests/v06332_563.test.cjs']],
    ['node', ['tests/v0633_559.test.cjs']]
  ] },
  { id: 'solver', name: '地下与首领真引擎 Regret', cmds: [
    ['node', ['tests/regret562.official.cjs']],
    ['node', ['tests/unified560.test.cjs']]
  ] },
  { id: 'tower-cf', name: '对战塔与糖果工厂双打对拍', cmds: [
    ['node', ['tests/towercf566.official.cjs']]
  ] },
  { id: 'underground', name: '地下极速换队与合排', cmds: [
    ['node', ['tests/ug-batch848.test.cjs']],
    ['node', ['tests/ug689-joint.test.cjs']],
    ['node', ['tests/autoswitch565.ui.cjs', 'chromium']],
    ['node', ['tests/joint535.test.cjs']]
  ] },
  { id: 'boss-raid', name: '首领/团战/超级石规则', cmds: [
    ['node', ['tests/league848.test.cjs', '--all']],
    ['node', ['tests/v06332_565.test.cjs']],
    ['node', ['tests/mega510.official.cjs']]
  ] },
  { id: 'candy-bloc', name: '终极毕业与口味不重洗', cmds: [
    ['node', ['tests/endgame565.test.cjs']],
    ['node', ['tests/taste-guard564.ui.cjs']],
    ['node', ['tests/dex446.ui.cjs']]
  ] },
  { id: 'wild', name: '野生异色与死号转糖', cmds: [
    ['node', ['tests/wild561.test.cjs']],
    ['node', ['tests/wild561.ui.cjs', 'chromium']]
  ] },
  { id: 'casino', name: '推币机算回币与游戏城', cmds: [
    ['node', ['tests/vx568.ui.cjs', 'chromium']],
    ['node', ['tests/pushui502.ui.cjs']],
    ['node', ['tests/push552.ui.cjs']]
  ] },
  { id: 'trade-nursery', name: '3槽交换与培育屋', cmds: [
    ['node', ['tests/trade566.test.cjs']],
    ['node', ['tests/npc515.official.cjs']]
  ] },
  { id: 'perf', name: '读档与常驻性能门禁', cmds: [
    ['node', ['tests/worker547.test.cjs']],
    ['node', ['tests/perf557.test.cjs']]
  ] },
  { id: 'mobile-ui', name: '390px/平板界面与5.0诊断', cmds: [
    ['node', ['tests/ui566.ui.cjs', 'chromium']],
    ['node', ['tests/vx569.ui.cjs', 'chromium']],
    ['node', ['tests/slim563.test.cjs']]
  ] },
  { id: 'build-update', name: '更新代理/打包与Firefox线程', cmds: [
    ['node', ['tests/update431.test.cjs']],
    ['node', ['tests/ff-worker567.test.cjs']]
  ] }
];

function runOne(cmd, args) {
  return new Promise(resolve => {
    const t0 = Date.now();
    const child = spawn(cmd, args, { cwd: ROOT, env: process.env, windowsHide:true, stdio: ['ignore', 'pipe', 'pipe'] });
    let out = '';
    child.stdout.on('data', d => { out += d; });
    child.stderr.on('data', d => { out += d; });
    child.on('close', code => resolve({ code, ms: Date.now() - t0, label: args.join(' '), out }));
  });
}

async function main() {
  const argv = process.argv.slice(2);
  const jIdx = argv.indexOf('--jobs');
  const jobs = Math.max(1, Math.min(8, Number(jIdx >= 0 ? argv[jIdx + 1] : 4) || 4));
  const dIdx = argv.indexOf('--domain');
  const filter = dIdx >= 0 ? new Set(argv[dIdx + 1].split(',').map(s => s.trim()).filter(Boolean)) : null;

  const selected = DOMAINS.filter(d => !filter || filter.has(d.id));
  if(!selected.length||filter&&selected.length!==filter.size)throw Error('Unknown or empty QA domain');
  const queue = [];
  for (const d of selected) for (const [cmd, args] of d.cmds) queue.push({ domain: d.id, name: d.name, cmd, args });

  const t0 = Date.now();
  const results = [];
  let cursor = 0;
  async function worker() {
    while (cursor < queue.length) {
      const item = queue[cursor++];
      const res = await runOne(item.cmd, item.args);
      results.push({ ...item, ...res });
      const tag = res.code === 0 ? 'PASS' : 'FAIL';
      console.log('[' + tag + '] [' + item.domain + '] ' + res.label + ' (' + res.ms + 'ms)');
      if (res.code !== 0) console.error(res.out.slice(-1200));
    }
  }
  await Promise.all(Array.from({ length: Math.min(jobs, queue.length) }, worker));
  const failed = results.filter(r => r.code !== 0);
  const totalMs = Date.now() - t0;
  console.log('DOMAIN569 SUMMARY: ' + selected.length + ' domains, ' + (results.length - failed.length) + '/' + results.length + ' passed in ' + (totalMs / 1000).toFixed(1) + 's (jobs=' + jobs + ')');
  if (failed.length) process.exit(1);
}

if (require.main === module) main();
module.exports = { DOMAINS };
