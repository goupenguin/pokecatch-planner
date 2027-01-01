'use strict';
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const vm = require('node:vm');
const {spawnSync} = require('node:child_process');
const root = path.resolve(__dirname, '..');
process.chdir(root);
const [flag, tier, ...extra] = process.argv.slice(2);
if (flag !== '--tier' || !['smoke', 'core', 'deep'].includes(tier) || extra.length) {
  console.error('Usage: node scripts/qa-tier590.cjs --tier smoke|core|deep');
  process.exit(2);
}

// Some older suites require("playwright") directly even with PCP_PLAYWRIGHT set.
const env = process.env;
const runtime = path.join(os.homedir(), '.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules');
function playwrightEntry() {
  if (env.PCP_PLAYWRIGHT) return require.resolve(env.PCP_PLAYWRIGHT, {paths:[root]});
  try { return require.resolve('playwright'); } catch (e) {
    if (e.code !== 'MODULE_NOT_FOUND') throw e;
  }
  // Windows Python installations ship a Node driver paired with the installed browsers.
  const python = env.LOCALAPPDATA && path.join(env.LOCALAPPDATA,'Programs/Python');
  if (python && fs.existsSync(python)) {
    for (const dir of fs.readdirSync(python).filter(d => /^Python\d+$/.test(d)).reverse()) {
      const pkg = path.join(python,dir,'Lib/site-packages/playwright/driver/package');
      if (!fs.existsSync(path.join(pkg,'index.js'))) continue;
      const pw = require(pkg);
      if ([pw.chromium,pw.firefox].every(b => fs.existsSync(b.executablePath()))) return require.resolve(pkg);
    }
  }
  return require.resolve('playwright', {paths:[runtime]});
}
env.PCP_PLAYWRIGHT = playwrightEntry();
const modules = path.dirname(path.dirname(env.PCP_PLAYWRIGHT));
env.NODE_PATH = [path.basename(modules) === 'node_modules' && modules, env.NODE_PATH, runtime]
  .filter(Boolean).join(path.delimiter);

const started = Date.now();
function run(...args) {
  const quiet = tier === 'smoke';
  const r = spawnSync(process.execPath, args, {
    stdio:quiet ? ['ignore','pipe','inherit'] : 'inherit', encoding:'utf8', windowsHide:true
  });
  if (r.error) throw r.error;
  if (quiet) console.log(r.status === 0 ? r.stdout.trim().split(/\r?\n/).pop() : r.stdout);
  if (r.status !== 0) process.exitCode = 1;
}
function batch(files) {
  if (files.length) run('scripts/qa-parallel.cjs', '--jobs', '4', '--timeout-ms', '120000', ...files);
}
const tests = fs.readdirSync('tests').filter(f => f.endsWith('.test.cjs')).sort();
const unit = name => 'tests/' + name + '.test.cjs';
const scripts = fs.readdirSync('chrome').filter(f => f.endsWith('.js'));
for (const file of scripts) {
  const filename = path.join('chrome', file);
  new vm.Script(fs.readFileSync(filename,'utf8'), {filename});
}
console.log('PASS syntax: ' + scripts.length + ' chrome/*.js');
// Wall-clock benchmarks and the Long Tasks observer need an uncontended browser/CPU.
const timed = ['vx590-loan-filter-perf','vx590-panel-coldstart','vx590-engine-turbo','vx600-soak-cdp'].map(unit);
const suites = new Set(['vx587','vx581-consolidation','vx569','ff-worker567'].map(unit));
for (const file of tests) {
  if (/^vx588[.-]/.test(file) || (tier !== 'smoke' && /^vx590[.-]/.test(file))) suites.add('tests/' + file);
}
if (tier !== 'smoke') {
  run('scripts/qa-core441.cjs');
  // Keep discovery for new suites, but fail if a required release test disappears.
  for (const name of ['vx585-lead503','vx582-push-smart','vx578-audit-flicker','combat432',
    'forecast472','resume498','visible498','loans503','vx590-ui-econ-insights',
    'vx590-repo-hygiene','vx590-auxiliary-hygiene']) suites.add(unit(name));
}
batch([...suites].filter(file => !timed.includes(file)));
if (tier !== 'smoke') for (const file of timed) run(file);

function deep() {
  const {DOMAINS} = require('./qa-domain569.cjs');
  const bundle = 'dist/public-0633-app.js';
  const old = 'dist/public509-app.js';
  const off = f => path.join('dist', env.PCP_OFFICIAL440 || 'official453', f);
  const modern = [bundle,'dist/public-0633-boot.js','dist/public-0633.css'].every(fs.existsSync);
  const fixtures = {
    'tests/wild561.ui.cjs': ['fetch440-boot.js','game440.css','zh440.js']
      .map(f => path.join(env.PCP_OFFICIAL440 || env.PCP_OFFICIAL || 'dist/official453',f))
      .concat(env.PCP_PUBLIC_APP || old),
    'tests/mega510.official.cjs': [env.PCP_PUBLIC_APP || path.join('dist',env.PCP_PUBLIC510 || 'public509-app.js')],
    'tests/npc515.official.cjs': [env.PCP_PUBLIC_APP || old],
    'tests/autoswitch565.ui.cjs': modern
      ? [fs.existsSync('dist/public-0633-zh.js') ? 'dist/public-0633-zh.js' : off('zh440.js')]
      : [old,off('fetch440-boot.js'),off('game440.css'),off('zh440.js')]
  };
  // Keep the offline members of domains whose other tests need unavailable bundles.
  const complete = [], remaining = [];
  for (const {id,cmds} of DOMAINS) {
    const runnable = cmds.filter(([, [file]]) => {
      const missing = (fixtures[file] || []).filter(f => !fs.existsSync(f));
      if (missing.length) console.log('SKIP', file, 'missing', ...missing);
      return !missing.length;
    });
    if (runnable.length === cmds.length) complete.push(id);
    else remaining.push(...runnable.map(([,args]) => args.join(' ')));
  }
  if (!fs.existsSync(bundle)) console.log('SKIP 0633 official comparisons: missing', bundle);
  if (fs.existsSync(env.PCP_PUBLIC_APP || bundle)) run('scripts/audit-official569.cjs','--check');
  else console.log('SKIP audit-official569: missing', env.PCP_PUBLIC_APP || bundle);
  if (complete.length) run('scripts/qa-domain569.cjs','--domain',complete.join(','));
  batch(remaining);
  run('scripts/qa-ui443.cjs');
  batch([unit('skillview496')]);
}
if (tier === 'deep') deep();
console.log(process.exitCode ? 'FAIL' : 'PASS', tier, Date.now()-started + 'ms');
