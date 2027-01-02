#!/usr/bin/env node
'use strict';

// A small, read-only gate for the single release window. It catches the
// recurring integration mistakes before an owner spends time on full UI and
// Android verification.
const fs = require('node:fs');
const path = require('node:path');
const cp = require('node:child_process');

const root = path.resolve(__dirname, '..');
const packages = ['pcplanner-chrome.zip', 'pcplanner-firefox-android-nightly.xpi', 'pcplanner.user.js'];
const sharedFiles = new Set([
  'chrome/app.js', 'chrome/core.js', 'chrome/game.js',
  'HANDOVER.md', 'REQUESTS.md', 'REQUIREMENTS.md', 'docs/memory/index.md'
]);

function run(command, args, options = {}) {
  return cp.execFileSync(command, args, {
    cwd: root,
    encoding: 'utf8',
    windowsHide: true,
    stdio: ['ignore', 'pipe', 'pipe'],
    ...options
  }).trim();
}

function git(...args) {
  return run('git', args);
}

function parseArgs(argv) {
  const out = { base: 'origin/main', json: false };
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i] === '--base') out.base = argv[++i];
    else if (argv[i] === '--json') out.json = true;
    else throw new Error(`未知参数 ${argv[i]}`);
  }
  return out;
}

function changedFiles(base) {
  return git('diff', '--name-only', `${base}...HEAD`).split(/\r?\n/).filter(Boolean);
}

function packageRevision() {
  const manifest = JSON.parse(fs.readFileSync(path.join(root, 'version.json'), 'utf8'));
  const revision = manifest.revision;
  const valid = typeof revision === 'string' && /^[0-9a-f]{40}$/.test(revision);
  const present = valid && packages.every(file => {
    try { git('cat-file', '-e', `${revision}:${file}`); return true; }
    catch { return false; }
  });
  return { version: manifest.version, revision: revision || null, valid, present };
}

function docsHygiene(base) {
  const findings = [];
  const diff = git('diff', '--unified=0', `${base}...HEAD`, '--', 'HANDOVER.md', 'REQUESTS.md', 'REQUIREMENTS.md', 'docs/memory');
  let file = '';
  for (const line of diff.split(/\r?\n/)) {
    if (line.startsWith('+++ b/')) { file = line.slice(6); continue; }
    if (!line.startsWith('+') || line.startsWith('+++')) continue;
    const text = line.slice(1);
    if (/`n(?:\r?\n|$)/.test(text)) findings.push(`${file}: literal backtick-n`);
    if (text.includes('\uFFFD')) findings.push(`${file}: replacement character`);
  }
  return findings;
}

function runKnowledgeCheck() {
  try {
    run(process.platform === 'win32' ? 'python' : 'python3', ['scripts/knowledge.py', '--check']);
    return null;
  } catch (error) {
    return String(error.stderr || error.stdout || error.message).trim().split(/\r?\n/).slice(-3).join('\n');
  }
}

function runProjectDbCheck() {
  try {
    run(process.platform === 'win32' ? 'python' : 'python3', ['scripts/project-db.py', 'audit', '--strict']);
    return null;
  } catch (error) {
    return String(error.stderr || error.stdout || error.message).trim().split(/\r?\n/).slice(-5).join('\n');
  }
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  const files = changedFiles(args.base);
  const status = git('status', '--porcelain=v1').split(/\r?\n/).filter(Boolean);
  const worktrees = git('worktree', 'list').split(/\r?\n/).filter(Boolean).length;
  const drafts = git('log', '--format=%s', `${args.base}..HEAD`).split(/\r?\n/).filter(line => line.includes('[draft]')).length;
  let diffCheck = null;
  try { git('diff', '--check', `${args.base}...HEAD`); }
  catch (error) { diffCheck = String(error.stdout || error.stderr || error.message).trim(); }
  const hygiene = docsHygiene(args.base);
  const knowledgeError = runKnowledgeCheck();
  const projectDbError = runProjectDbCheck();
  const packageInfo = packageRevision();
  const shared = files.filter(file => sharedFiles.has(file));
  const result = {
    base: args.base,
    head: git('rev-parse', 'HEAD'),
    version: packageInfo.version,
    packageRevision: packageInfo.revision,
    packageRevisionValid: packageInfo.valid && packageInfo.present,
    changedFiles: files.length,
    sharedFiles: shared,
    draftCommitsInRange: drafts,
    worktreeCount: worktrees,
    dirtyEntries: status.length,
    diffCheckError: diffCheck,
    docsHygieneFindings: hygiene,
    knowledgeCheckError: knowledgeError,
    projectDbCheckError: projectDbError,
    recommendation: shared.length || drafts || status.length
      ? '先由唯一发布窗口收口，其他窗口只交 ready 分支和证据。'
      : '可以进入完整发布回归。'
  };
  const failures = [];
  if (!packageInfo.valid || !packageInfo.present) failures.push('version.json 没有指向含三端包的 revision');
  if (diffCheck) failures.push('git diff --check 失败');
  if (hygiene.length) failures.push(...hygiene);
  if (knowledgeError) failures.push('knowledge.py --check 失败');
  if (projectDbError) failures.push('project-db.py audit --strict 失败');
  if (args.json) console.log(JSON.stringify({ ...result, failures }, null, 2));
  else {
    console.log(`版本 ${result.version} · revision ${result.packageRevision || '缺失'}`);
    console.log(`改动 ${result.changedFiles} 个文件 · 公共入口 ${shared.join(', ') || '无'} · 草稿 ${drafts} · 工作树 ${worktrees}`);
    if (failures.length) console.error(failures.map(item => `FAIL ${item}`).join('\n'));
    else console.log(result.recommendation);
  }
  return failures.length ? 1 : 0;
}

try { process.exitCode = main(); }
catch (error) { console.error(error.message); process.exitCode = 2; }
