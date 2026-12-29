'use strict';
/**
 * Generic privacy & secret gate for Poke'Catch Planner builds and releases.
 * Blocks personal emails, hardcoded relay/private-repo endpoints, embedded
 * account enrollment blocks, hostnames, local user paths, and credentials
 * across source files, manifests, scripts, docs, and packaged artifacts.
 * Reports only file path, rule name, and line number — never raw values.
 */
const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');

const ROOT = path.resolve(__dirname, '..');

const RULES = [
  ['personal_email', /@[a-z0-9.-]*?(?:gmail|googlemail|outlook|hotmail|icloud|yahoo|qq|163|126|foxmail)\.[a-z]{2,}/i],
  ['enrollment_obj', /const\s+enrollment\s*=\s*\{/],
  ['hostname', /\b(?:DESKTOP|LAPTOP)-[A-Z0-9]{6,}\b/i],
  ['local_path', /(?:[A-Z]:[/\\]+(?:Users|Documents and Settings)[/\\]+[\w.-]+|\/(?:home|Users)\/[\w.-]+)/i],
  ['credential', /(?:(?:github_pat_|gh[pousr]_|ya29\.|AIza)[A-Za-z0-9_.-]{14,}|-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY|script\.google\.com\/macros\/s\/[A-Za-z0-9_-]{12,}|AKfycb[A-Za-z0-9_-]{12,})/],
  ['private_relay_url', /https?:\/\/(?!(?:raw\.githubusercontent\.com|github\.com|api\.github\.com|pokecatch-online\.app|script\.google\.com|script\.googleusercontent\.com|www\.googleapis\.com|accounts\.google\.com|www\.w3\.org|qglircqqrtgdvxawisoz\.supabase\.co|relay\.invalid|example\.invalid|fixture\.invalid|invalid\.example|localhost|127\.0\.0\.1)\b)[a-z0-9.-]+\/pcp-sync\b/i],
];

function scanText(text, label, opts = {}) {
  const findings = [];
  if (opts.selfFile) return findings;
  for (const [rule, re] of RULES) {
    const g = new RegExp(re.source, re.flags.includes('g') ? re.flags : re.flags + 'g');
    let m;
    while ((m = g.exec(text)) !== null) {
      const hit = m[0];
      if (rule === 'hostname' && hit.toLowerCase() === 'desktop-layout') continue;
      const line = text.slice(0, m.index).split('\n').length;
      findings.push({ file: label, rule, line });
      break;
    }
  }
  return findings;
}

function checkManifestAndSync(root) {
  const findings = [];
  const ffPath = path.join(root, 'manifests', 'firefox-classic.json');
  if (fs.existsSync(ffPath)) {
    const ff = JSON.parse(fs.readFileSync(ffPath, 'utf8'));
    const id = ff?.browser_specific_settings?.gecko?.id || '';
    if (!/^\{[0-9a-f-]{36}\}$/i.test(id)) {
      findings.push({ file: 'manifests/firefox-classic.json', rule: 'gecko_id_must_be_uuid', line: 1 });
    }
  }
  const syncPath = path.join(root, 'chrome', 'sync.js');
  if (fs.existsSync(syncPath)) {
    const src = fs.readFileSync(syncPath, 'utf8');
    const repoMatch = /const\s+REPO\s*=\s*['"]([^'"]+)['"]/.exec(src);
    if (repoMatch && repoMatch[1] !== 'example/private-backup') {
      findings.push({ file: 'chrome/sync.js', rule: 'hardcoded_private_repo', line: 1 });
    }
    const relayMatch = /const\s+RELAY\s*=\s*['"]([^'"]+)['"]/.exec(src);
    if (relayMatch && !relayMatch[1].includes('.invalid/')) {
      findings.push({ file: 'chrome/sync.js', rule: 'hardcoded_private_relay', line: 1 });
    }
  }
  return findings;
}

function scanUserscript(filePath, relLabel) {
  const text = fs.readFileSync(filePath, 'utf8');
  const findings = [];
  const packRe = /['"](H4sI[A-Za-z0-9+/=]{5000,})['"]/;
  const m = packRe.exec(text);
  if (m) {
    const outer = text.slice(0, m.index) + text.slice(m.index + m[0].length);
    findings.push(...scanText(outer, relLabel));
    try {
      const raw = zlib.gunzipSync(Buffer.from(m[1], 'base64')).toString('utf8');
      const pack = JSON.parse(raw);
      for (const [k, v] of Object.entries(pack)) {
        if (typeof v === 'string' && !/\.(?:png|woff2)$/i.test(k)) {
          findings.push(...scanText(v, relLabel + '!pack:' + k));
        }
      }
    } catch (_) {
      findings.push({ file: relLabel, rule: 'userscript_pack_corrupt', line: 1 });
    }
  } else {
    findings.push(...scanText(text, relLabel));
  }
  return findings;
}

function walkFiles(dir, exts, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) {
      if (ent.name === '.git' || ent.name === 'node_modules' || ent.name === 'dist') continue;
      walkFiles(full, exts, out);
    } else if (exts.test(ent.name)) {
      out.push(full);
    }
  }
  return out;
}

function checkRepo(root = ROOT) {
  const findings = [];
  const textExts = /\.(?:js|cjs|mjs|json|html|css|md|py|ps1|bat|gs|txt)$/i;
  const targets = [
    ...walkFiles(path.join(root, 'chrome'), textExts),
    ...walkFiles(path.join(root, 'manifests'), textExts),
    ...walkFiles(path.join(root, 'scripts'), textExts),
  ];
  for (const top of ['version.json', 'firefox-version.json', 'updates.json', 'README.md', 'AGENTS.md', 'HANDOVER.md', 'REQUIREMENTS.md', 'REQUESTS.md', 'AFK-GUIDE.md', 'AFK-REFERENCE.md', 'news-zh.json']) {
    const p = path.join(root, top);
    if (fs.existsSync(p)) targets.push(p);
  }
  for (const full of targets) {
    const rel = path.relative(root, full).replaceAll('\\', '/');
    if (rel === 'scripts/privacy-guard.cjs') continue;
    const text = fs.readFileSync(full, 'utf8');
    findings.push(...scanText(text, rel));
  }
  findings.push(...checkManifestAndSync(root));
  const userScriptPath = path.join(root, 'pcplanner.user.js');
  if (fs.existsSync(userScriptPath)) {
    findings.push(...scanUserscript(userScriptPath, 'pcplanner.user.js'));
  }
  return findings;
}

function selfTest() {
  const canaries = [
    ['personal_email', 'user' + '@' + 'gmail.com'],
    ['enrollment_obj', 'const enroll' + 'ment={"salt":"abc"};'],
    ['hostname', 'host: DESKTOP-' + 'AB12CD3'],
    ['local_path', 'path: C:\\Users\\Alice\\file.json'],
    ['credential', 'tok = "ghp_' + 'A'.repeat(24) + '"'],
    ['credential', 'https://script.google.com/macros/s/' + 'AbCdEf1234567890' + '/exec'],
    ['private_relay_url', 'https://personal.example.net/pcp-sync/v1/'],
  ];
  for (const [expected, sample] of canaries) {
    const got = scanText(sample, 'canary');
    if (!got.some(f => f.rule === expected)) {
      throw new Error('Privacy guard self-test missed rule: ' + expected);
    }
  }
  if (scanText('.desktop-layout { display: flex; }', 'benign').length !== 0) {
    throw new Error('Privacy guard false-positive on desktop-layout');
  }
  return canaries.length;
}

module.exports = { checkRepo, scanText, scanUserscript, selfTest };

if (require.main === module) {
  if (process.argv.includes('--self-test')) {
    const n = selfTest();
    console.log('Privacy guard self-test PASS (' + n + ' canaries + benign check)');
  }
  const findings = checkRepo(ROOT);
  if (findings.length) {
    console.error('Privacy guard FAILED (' + findings.length + ' findings):');
    for (const f of findings.slice(0, 30)) {
      console.error('  [' + f.rule + '] ' + f.file + ':' + f.line);
    }
    process.exit(1);
  }
  console.log('Privacy guard PASS: 0 sensitive findings across source, manifests, scripts, docs, and userscript.');
}
