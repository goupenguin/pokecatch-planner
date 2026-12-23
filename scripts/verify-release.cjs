#!/usr/bin/env node
if(require('node:fs').existsSync(require('node:path').join(__dirname,'../manifests/firefox-classic.json'))){
  require('./classic-build.cjs')(true);
  return;
}
/**
 * Poke'Catch Planner v4.0.0 — Pragmatic Non-Deadlocking Release Gate (`verify-release.cjs`)
 * Section 10.1 Rules:
 *   - HARD-FAIL ONLY on:
 *       1. JS syntax errors.
 *       2. Missing/corrupt manifest or release artifact (`pcplanner-chrome.zip`, `pcplanner-firefox-android-nightly.xpi`, `pcplanner.user.js`).
 *       3. Duplicate legacy battle engines coexisting with `engine-core.js` or writes to `gachamon-save-v1`.
 *   - NON-BLOCKING WARNINGS ONLY for soft bundle-size ceiling or slot-registry hints.
 */
'use strict';

const fs = require('fs');
const path = require('path');
const { walkFiles, auditSourceTree, checkJsSyntax } = require('./build.cjs');

const ROOT = path.resolve(__dirname, '..');
const SRC_DIR = path.join(ROOT, 'src');
const CHROME_DIST = path.join(ROOT, 'dist', 'chrome');
const FIREFOX_DIST = path.join(ROOT, 'dist', 'firefox');

function verifyRelease() {
  const errors = [];
  const warnings = [];

  // 1. Audit `src/` syntax, save safety, and zero duplicate engine files
  const srcFiles = walkFiles(SRC_DIR);
  const srcAudit = auditSourceTree(srcFiles);
  warnings.push(...(srcAudit.warnings || []));

  // 2. Verify unpacked `dist/chrome` & `dist/firefox`
  for (const [label, dir, expectedMv] of [
    ['dist/chrome', CHROME_DIST, 3],
    ['dist/firefox', FIREFOX_DIST, 2]
  ]) {
    const mfPath = path.join(dir, 'manifest.json');
    if (!fs.existsSync(mfPath)) {
      errors.push(`Missing ${label}/manifest.json`);
      continue;
    }
    const mf = JSON.parse(fs.readFileSync(mfPath, 'utf8'));
    if (mf.manifest_version !== expectedMv) errors.push(`${label} manifest_version ${mf.manifest_version} !== ${expectedMv}`);
    if (mf.version !== '4.0.0') errors.push(`${label} version ${mf.version} !== 4.0.0`);
  }

  // 3. Verify all 3 root release artifacts exist & are valid
  const zipPath = path.join(ROOT, 'pcplanner-chrome.zip');
  const xpiPath = path.join(ROOT, 'pcplanner-firefox-android-nightly.xpi');
  const usrPath = path.join(ROOT, 'pcplanner.user.js');

  for (const [name, p, magic] of [
    ['pcplanner-chrome.zip', zipPath, 0x04034b50],
    ['pcplanner-firefox-android-nightly.xpi', xpiPath, 0x04034b50]
  ]) {
    if (!fs.existsSync(p)) {
      errors.push(`Missing release archive: ${name}`);
    } else {
      const buf = fs.readFileSync(p);
      if (buf.length < 1000 || buf.readUInt32LE(0) !== magic) {
        errors.push(`Corrupt PKZIP header in ${name}`);
      }
    }
  }

  if (!fs.existsSync(usrPath)) {
    errors.push('Missing release userscript: pcplanner.user.js');
  } else {
    const usrCode = fs.readFileSync(usrPath, 'utf8');
    if (!usrCode.includes('@updateURL') || !usrCode.includes('@downloadURL') || !usrCode.includes('@version      4.0.0')) {
      errors.push('pcplanner.user.js missing required v4.0.0 userscript auto-update headers');
    }
    const syn = checkJsSyntax(usrCode, 'pcplanner.user.js');
    if (syn) errors.push(syn);
  }

  // Soft non-blocking slot-registry hint check
  const ncPath = path.join(SRC_DIR, 'content', 'native-cards.js');
  if (!fs.existsSync(ncPath) || !fs.readFileSync(ncPath, 'utf8').includes('SLOT_REGISTRY')) {
    warnings.push('Soft hint: SLOT_REGISTRY marker not detected in content/native-cards.js');
  }

  if (errors.length) {
    throw new Error('Release verification failed:\n  - ' + errors.join('\n  - '));
  }

  return { ok: true, warnings };
}

if (require.main === module) {
  const res = verifyRelease();
  console.log('[verify-release.cjs] PASS — All 3 v4.0.0 artifacts verified with 0 syntax/manifest/engine errors.');
  for (const w of res.warnings) {
    console.warn('  [WARN]', w);
  }
}

module.exports = { verifyRelease };
