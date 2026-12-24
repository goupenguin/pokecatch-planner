'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { spawn, execFile } = require('node:child_process');
const { createInterface } = require('node:readline');
const { performance } = require('node:perf_hooks');

const root = path.resolve(__dirname, '..');
const windows = process.platform === 'win32';
const usage = 'node scripts/qa-parallel.cjs [--jobs N] [--timeout-ms MS] [--dedupe] [--] tests/a.test.cjs "tests/b.ui.cjs 390"';
const elapsed = start => Math.round(performance.now() - start) + 'ms';

function parse(argv) {
  let jobs = 3, timeout = 120000, dedupe = false;
  while (argv[0]?.startsWith('-')) {
    const flag = argv.shift();
    if (flag === '--') break;
    if (flag === '--dedupe') { dedupe = true; continue; }
    if (flag !== '--jobs' && flag !== '--timeout-ms') throw Error('Unknown option ' + flag);
    const raw = argv.shift();
    const max = flag === '--jobs' ? 32 : 2147483647;
    if (!/^[1-9]\d*$/.test(raw) || Number(raw) > max) throw Error(flag + ' requires 1..' + max);
    if (flag === '--jobs') jobs = Number(raw);
    else timeout = Number(raw);
  }
  if (!argv.length) throw Error('No tests specified');
  // Check the whole batch first. A typo must never silently reduce the test set.
  const verified = new Set(), first = new Map(), tasks = [], repeats = [];
  argv.forEach((spec, i) => {
    const [name, ...args] = spec.trim().split(/\s+/);
    const file = name.replaceAll('\\', '/').replace(/^\.\//, '');
    if (!/^tests\/(?:[\w-][\w.-]*\/)*[\w-][\w.-]*\.cjs$/.test(file) ||
        args.some(arg => !/^[\w.=-]+$/.test(arg))) throw Error('Invalid test or arguments at #' + (i + 1));
    if (!verified.has(file)) {
      const full = fs.realpathSync(path.join(root, file));
      const relative = path.relative(root, full).replaceAll('\\', '/');
      if (!relative.startsWith('tests/') || !relative.endsWith('.cjs') || !fs.statSync(full).isFile()) {
        throw Error('Expected a test file inside tests/ at #' + (i + 1));
      }
      verified.add(file);
    }
    // Only merge when explicitly requested. Separate rounds and distinct arguments always run.
    const id = i + 1, key = [file, ...args].join(' ');
    if (first.has(key)) {
      repeats.push((dedupe ? '[DUPLICATE]' : '[REPEAT]') + ' #' + id + ' = #' + first.get(key) + ' ' + key);
      if (dedupe) return;
    } else first.set(key, id);
    tasks.push({ file, args, id, label: '#' + id + ' ' + spec.trim() });
  });
  for (const line of repeats) console.log(line);
  return { jobs, timeout, tasks };
}

// Stop only the timed-out test and its descendants, including browser subprocesses.
function stop(child) {
  if (!child.pid || child.exitCode !== null || child.signalCode !== null) return;
  if (windows) {
    const taskkill = path.join(process.env.SystemRoot, 'System32', 'taskkill.exe');
    // Other tests and their deadlines keep running while Windows cleans up.
    execFile(taskkill, ['/PID', String(child.pid), '/T', '/F'],
      { shell: false, windowsHide: true, timeout: 5000 }, error => {
        if (error && child.exitCode === null && child.signalCode === null) child.kill('SIGKILL');
      });
    return;
  }
  try { process.kill(-child.pid, 'SIGKILL'); } catch { child.kill('SIGKILL'); }
}

async function run({ jobs, timeout, tasks }) {
  const start = performance.now();
  const active = new Set();
  let next = 0, passed = 0, interrupted = false;
  function cancel() {
    interrupted = true;
    for (const child of active) stop(child);
  }
  process.on('SIGINT', cancel);
  process.on('SIGTERM', cancel);

  function execute({ file, args, id, label }) {
    return new Promise(resolve => {
      const began = performance.now();
      console.log('[START]', label);
      const child = spawn(process.execPath, ['--', file, ...args], {
        cwd: root, shell: false, windowsHide: true, detached: !windows, stdio: ['ignore', 'pipe', 'pipe']
      });
      active.add(child);
      for (const stream of ['stdout', 'stderr']) {
        createInterface({ input: child[stream], crlfDelay: Infinity })
          .on('line', line => process[stream].write('[#' + id + '] ' + line + '\n'));
      }
      let failure;
      const timer = setTimeout(() => {
        failure = 'timeout ' + timeout + 'ms';
        stop(child);
      }, timeout);
      child.on('error', error => { failure = error.message; });
      child.once('close', (code, signal) => {
        clearTimeout(timer);
        active.delete(child);
        if (interrupted) failure = 'interrupted';
        if (failure || code !== 0) {
          console.error('[FAIL]', label, elapsed(began), failure || signal || 'exit ' + code);
        } else {
          passed++;
          console.log('[PASS]', label, elapsed(began));
        }
        resolve();
      });
    });
  }
  async function worker() {
    while (!interrupted && next < tasks.length) await execute(tasks[next++]);
  }
  const count = Math.min(jobs, tasks.length);
  await Promise.all(Array.from({ length: count }, worker));
  console.log('TOTAL ' + passed + '/' + tasks.length + ' passed', elapsed(start), 'jobs=' + count);
  if (passed !== tasks.length || interrupted) process.exitCode = 1;
}

if (process.argv.length === 3 && process.argv[2] === '--help') {
  console.log(usage);
} else {
  try {
    run(parse(process.argv.slice(2))).catch(error => { console.error(error); process.exitCode = 1; });
  } catch (error) {
    console.error(error.message + '\n' + usage);
    process.exitCode = 2;
  }
}
