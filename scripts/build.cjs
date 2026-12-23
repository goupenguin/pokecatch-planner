#!/usr/bin/env node
// The stable Chrome tree is authoritative. The old v4 shell stays available in history.
if(require('node:fs').existsSync(require('node:path').join(__dirname,'../manifests/firefox-classic.json'))){
  require('./classic-build.cjs')(false);
  return;
}
/**
 * Poke'Catch Planner v4.0.0 — Unified Three-Artifact Build & Structural Gate Pipeline
 * Outputs ALL 3 frozen-scope release artifacts in repo root (Section 20.1):
 *   1. `pcplanner-chrome.zip` (from `dist/chrome`, Chrome MV3 v4.0.0)
 *   2. `pcplanner-firefox-android-nightly.xpi` (from `dist/firefox`, Firefox MV2 v4.0.0, gecko >= 142.0)
 *   3. `pcplanner.user.js` (single-file Tampermonkey / Violentmonkey userscript with auto-update headers)
 *
 * Automated Build Gate (Section 10.1 — Pragmatic, Non-Deadlocking):
 *   - HARD-FAIL ONLY on:
 *       1. JS syntax errors (`vm.Script` compilation check).
 *       2. Missing/corrupt manifest or referenced runtime files.
 *       3. Duplicate legacy battle-engine files (`candy-engine.js`, `giant-engine.js`, `tower-engine.js`, `sim-engine.js`)
 *          or game-save write violations (`gachamon-save-v1`).
 *   - NON-BLOCKING WARNINGS ONLY for soft bundle-size / single-ownership hints.
 */
'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');
const zlib = require('zlib');
const crypto = require('crypto');

const ROOT = path.resolve(__dirname, '..');
const SRC_DIR = path.join(ROOT, 'src');
const MANIFESTS_DIR = path.join(ROOT, 'manifests');
const DIST_DIR = path.join(ROOT, 'dist');
const CHROME_DIST = path.join(DIST_DIR, 'chrome');
const FIREFOX_DIST = path.join(DIST_DIR, 'firefox');

const DUPLICATE_ENGINE_FILES = new Set([
  'candy-engine.js',
  'giant-engine.js',
  'tower-engine.js',
  'sim-engine.js'
]);

const FORBIDDEN_RUNTIME_FILES = new Set([
  ...DUPLICATE_ENGINE_FILES,
  'game.js',
  'hitech319.js',
  'app.js',
  'hud-style.js',
  'hud-health.js',
  'hud-perf.js',
  'away306.js',
  'away309.html',
  'away309.js',
  'away310.html',
  'away310.js',
  'evtworker.js',
  'blocworker.js',
  'candy-worker.js',
  'giant-worker.js',
  'farm-worker.js',
  'worker.js',
  'strategy.js',
  'view140.js',
  'training140.js',
  'glue.js'
]);

const FORBIDDEN_EXTENSIONS = new Set(['.cjs', '.mjs', '.py', '.md', '.csv', '.xpi', '.zip']);
const JS_SIZE_WARN_CEILING = Math.round(2.2 * 1024 * 1024);

function walkFiles(dir, base = dir, acc = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    const rel = path.relative(base, full).replace(/\\/g, '/');
    if (entry.isDirectory()) {
      walkFiles(full, base, acc);
    } else if (entry.isFile()) {
      acc.push({ full, rel, name: entry.name });
    }
  }
  acc.sort((a, b) => a.rel.localeCompare(b.rel, 'en'));
  return acc;
}

function checkJsSyntax(code, filename) {
  try {
    new vm.Script(code, { filename });
    return null;
  } catch (err) {
    return `JS syntax error in ${filename}: ${err.message}`;
  }
}

function auditSourceTree(files, opts = {}) {
  const errors = [];
  const warnings = [];
  let totalJsBytes = 0;

  for (const f of files) {
    if (FORBIDDEN_RUNTIME_FILES.has(f.name)) {
      errors.push(`Forbidden legacy/duplicate runtime file in src/: ${f.rel}`);
    }
    const ext = path.extname(f.name).toLowerCase();
    if (FORBIDDEN_EXTENSIONS.has(ext)) {
      errors.push(`Non-runtime file extension (${ext}) in src/: ${f.rel}`);
    }
    if (/^(test-|bench-|benchmark-|verify-)/i.test(f.name)) {
      errors.push(`Test/benchmark file left in src/: ${f.rel}`);
    }
    if (ext === '.js') {
      const code = fs.readFileSync(f.full, 'utf8');
      totalJsBytes += Buffer.byteLength(code, 'utf8');

      if (!opts.skipSyntaxCheck) {
        const synErr = checkJsSyntax(code, f.rel);
        if (synErr) errors.push(synErr);
      }

      if (/localStorage\.setItem\s*\(\s*['"`]gachamon-save-v1['"`]/.test(code) ||
          /localStorage\s*\[\s*['"`]gachamon-save-v1['"`]\s*\]\s*=/.test(code)) {
        errors.push(`CRITICAL SAVE SAFETY VIOLATION: write to gachamon-save-v1 detected in ${f.rel}`);
      }
    }
  }

  if (totalJsBytes > JS_SIZE_WARN_CEILING) {
    warnings.push(`Soft warning: unpacked JS size ${(totalJsBytes / 1048576).toFixed(2)} MB exceeds 2.20 MB hint ceiling`);
  }

  if (errors.length) {
    throw new Error('Source audit failed:\n  - ' + errors.join('\n  - '));
  }
  return { totalJsBytes, warnings };
}

function validateDistTree(manifest, targetName, distDir) {
  if (manifest.version !== '4.0.0') {
    throw new Error(`[${targetName}] Expected version 4.0.0, got ${manifest.version}`);
  }
  const distFiles = walkFiles(distDir);
  const hasEngineCore = distFiles.some(f => f.rel === 'engine/engine-core.js');
  if (!hasEngineCore) {
    throw new Error(`[${targetName}] Missing unified engine/engine-core.js in dist`);
  }
  for (const f of distFiles) {
    if (DUPLICATE_ENGINE_FILES.has(f.name)) {
      throw new Error(`[${targetName}] Duplicate legacy battle engine coexisting with engine-core.js: ${f.rel}`);
    }
  }

  const refs = new Set();
  if (manifest.background) {
    if (manifest.background.service_worker) refs.add(manifest.background.service_worker);
    for (const s of manifest.background.scripts || []) refs.add(s);
  }
  for (const cs of manifest.content_scripts || []) {
    for (const j of cs.js || []) refs.add(j);
    for (const c of cs.css || []) refs.add(c);
  }
  if (manifest.options_ui?.page) refs.add(manifest.options_ui.page);
  for (const ic of Object.values(manifest.icons || {})) refs.add(ic);
  const actIcons = (manifest.action || manifest.browser_action)?.default_icon || {};
  for (const ic of Object.values(actIcons)) refs.add(ic);

  for (const ref of refs) {
    const p = path.join(distDir, ref);
    if (!fs.existsSync(p)) {
      throw new Error(`[${targetName}] Manifest references missing file: ${ref}`);
    }
  }
}

// Deterministic CRC32 table for pure-Node PKZIP archive creation
const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
    t[i] = c >>> 0;
  }
  return t;
})();

function crc32(buf) {
  let c = 0xFFFFFFFF;
  for (let i = 0; i < buf.length; i++) {
    c = CRC_TABLE[(c ^ buf[i]) & 0xFF] ^ (c >>> 8);
  }
  return (c ^ 0xFFFFFFFF) >>> 0;
}

function writeZipArchive(sourceDir, outFile) {
  const files = walkFiles(sourceDir);
  const localParts = [];
  const centralParts = [];
  let offset = 0;

  const dosTime = 0;
  const dosDate = ((2026 - 1980) << 9) | (12 << 5) | 23;

  for (const f of files) {
    const nameBuf = Buffer.from(f.rel, 'utf8');
    const raw = fs.readFileSync(f.full);
    const crc = crc32(raw);
    const deflated = zlib.deflateRawSync(raw, { level: 9 });
    const useDeflate = deflated.length < raw.length;
    const body = useDeflate ? deflated : raw;
    const method = useDeflate ? 8 : 0;

    const local = Buffer.alloc(30 + nameBuf.length);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(0x0800, 6);
    local.writeUInt16LE(method, 8);
    local.writeUInt16LE(dosTime, 10);
    local.writeUInt16LE(dosDate, 12);
    local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(body.length, 18);
    local.writeUInt32LE(raw.length, 22);
    local.writeUInt16LE(nameBuf.length, 26);
    local.writeUInt16LE(0, 28);
    nameBuf.copy(local, 30);

    const central = Buffer.alloc(46 + nameBuf.length);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE(20, 4);
    central.writeUInt16LE(20, 6);
    central.writeUInt16LE(0x0800, 8);
    central.writeUInt16LE(method, 10);
    central.writeUInt16LE(dosTime, 12);
    central.writeUInt16LE(dosDate, 14);
    central.writeUInt32LE(crc, 16);
    central.writeUInt32LE(body.length, 20);
    central.writeUInt32LE(raw.length, 24);
    central.writeUInt16LE(nameBuf.length, 28);
    central.writeUInt16LE(0, 30);
    central.writeUInt16LE(0, 32);
    central.writeUInt16LE(0, 34);
    central.writeUInt16LE(0, 36);
    central.writeUInt32LE(0, 38);
    central.writeUInt32LE(offset, 42);
    nameBuf.copy(central, 46);

    localParts.push(local, body);
    centralParts.push(central);
    offset += local.length + body.length;
  }

  const centralSize = centralParts.reduce((s, b) => s + b.length, 0);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(0, 4);
  eocd.writeUInt16LE(0, 6);
  eocd.writeUInt16LE(files.length, 8);
  eocd.writeUInt16LE(files.length, 10);
  eocd.writeUInt32LE(centralSize, 12);
  eocd.writeUInt32LE(offset, 16);
  eocd.writeUInt16LE(0, 20);

  const archiveBuf = Buffer.concat([...localParts, ...centralParts, eocd]);
  fs.writeFileSync(outFile, archiveBuf);
  const sha256 = crypto.createHash('sha256').update(archiveBuf).digest('hex');
  return { bytes: archiveBuf.length, sha256, fileCount: files.length };
}

/**
 * Builds Artifact #3: `pcplanner.user.js` (Tampermonkey / Violentmonkey single-file userscript, Section 20.1)
 */
function buildUserscript(outFile) {
  const cssFiles = [
    'styles/tokens.css',
    'styles/hud-native.css',
    'styles/panel.css'
  ];
  const combinedCss = cssFiles
    .map(rel => fs.readFileSync(path.join(SRC_DIR, rel), 'utf8'))
    .join('\n');

  // Extract compact `{ id: { n: "中文名" } }` dictionary from `species.json` so userscript has 100% Chinese names inline!
  let compactSpecies = {};
  try {
    const spJson = JSON.parse(fs.readFileSync(path.join(SRC_DIR, 'data', 'species.json'), 'utf8'));
    for (const [id, info] of Object.entries(spJson?.sp || {})) {
      if (info?.n) compactSpecies[id] = { n: info.n };
    }
  } catch (_) {}

  const jsModules = [
    'bridge/actions.js',
    'core/rng.js',
    'core/save-slim.js',
    'core/result-cache.js',
    'core/stats-candy.js',
    'core/trade-advisor.js',
    'core/casino-slot-planner.js',
    'core/remote-config.js',
    'core/idle-scheduler.js',
    'storage/local-vault.js',
    'ui/mon-icon.js',
    'content/wake-lock.js',
    'content/update-recovery.js',
    'content/hud.js',
    'content/slot-turbo.js',
    'content/native-cards.js',
    'panel/panel-app.js',
    'panel/legacy-app.js',
    'content/sidebar-nav.js',
    'content/bootstrap.js'
  ];

  const header = [
    '// ==UserScript==',
    '// @name         Poke\'Catch 规划器 v4.0.0',
    '// @namespace    https://pokecatch-online.app/',
    '// @version      4.0.0',
    '// @description  Poke\'Catch v4 整洁架构规划器（适配官方 v0.6.31）：培养指南五维具体收益、好友借出精算、极速老虎机与三槽纯本地备份。',
    '// @author       Poke\'Catch Planner Team',
    '// @match        https://pokecatch-online.app/*',
    '// @updateURL    https://raw.githubusercontent.com/goupenguin/pokecatch-planner/main/pcplanner.user.js',
    '// @downloadURL  https://raw.githubusercontent.com/goupenguin/pokecatch-planner/main/pcplanner.user.js',
    '// @grant        none',
    '// @run-at       document-idle',
    '// ==/UserScript==',
    ''
  ].join('\n');

  const styleInjector = [
    '(function () {',
    '  "use strict";',
    '  if (globalThis.__PCP_USERSCRIPT_V4__) return;',
    '  globalThis.__PCP_USERSCRIPT_V4__ = true;',
    `  globalThis.__PCP_INLINE_SPECIES_MAP__ = ${JSON.stringify(compactSpecies)};`,
    '  const st = document.createElement("style");',
    '  st.setAttribute("data-pcp-v4-styles", "1");',
    `  st.textContent = ${JSON.stringify(combinedCss)};`,
    '  (document.head || document.documentElement).appendChild(st);',
    '})();',
    ''
  ].join('\n');

  const moduleBodies = jsModules
    .map(rel => `/* --- MODULE: ${rel} --- */\n` + fs.readFileSync(path.join(SRC_DIR, rel), 'utf8'))
    .join('\n;\n');

  const fullCode = header + styleInjector + moduleBodies + '\n';
  const synErr = checkJsSyntax(fullCode, 'pcplanner.user.js');
  if (synErr) {
    throw new Error(synErr);
  }

  fs.writeFileSync(outFile, fullCode, 'utf8');
  const buf = Buffer.from(fullCode, 'utf8');
  const sha256 = crypto.createHash('sha256').update(buf).digest('hex');
  return { bytes: buf.length, sha256 };
}

function copyDirFiltered(srcFiles, destDir, filterFn = () => true) {
  fs.rmSync(destDir, { recursive: true, force: true });
  fs.mkdirSync(destDir, { recursive: true });
  let totalBytes = 0;
  let count = 0;
  for (const f of srcFiles) {
    if (!filterFn(f)) continue;
    const out = path.join(destDir, f.rel);
    fs.mkdirSync(path.dirname(out), { recursive: true });
    fs.copyFileSync(f.full, out);
    totalBytes += fs.statSync(out).size;
    count++;
  }
  return { totalBytes, count };
}

function buildAll(opts = {}) {
  const srcFiles = walkFiles(SRC_DIR);
  const audit = auditSourceTree(srcFiles, { skipSyntaxCheck: !!opts.skipArchives });

  const chromeManifest = JSON.parse(fs.readFileSync(path.join(MANIFESTS_DIR, 'manifest.chrome.json'), 'utf8'));
  const firefoxManifest = JSON.parse(fs.readFileSync(path.join(MANIFESTS_DIR, 'manifest.firefox.json'), 'utf8'));

  if (chromeManifest.manifest_version !== 3) throw new Error('Chrome manifest must be MV3');
  if (firefoxManifest.manifest_version !== 2) throw new Error('Firefox manifest must be MV2');

  const chromeStats = copyDirFiltered(srcFiles, CHROME_DIST);
  fs.writeFileSync(path.join(CHROME_DIST, 'manifest.json'), JSON.stringify(chromeManifest, null, 2) + '\n');
  validateDistTree(chromeManifest, 'chrome-mv3', CHROME_DIST);

  const firefoxStats = copyDirFiltered(srcFiles, FIREFOX_DIST, f => !f.rel.startsWith('workers/offscreen.'));
  fs.writeFileSync(path.join(FIREFOX_DIST, 'manifest.json'), JSON.stringify(firefoxManifest, null, 2) + '\n');
  validateDistTree(firefoxManifest, 'firefox-mv2', FIREFOX_DIST);

  const chromeZipPath = path.join(ROOT, 'pcplanner-chrome.zip');
  const firefoxXpiPath = path.join(ROOT, 'pcplanner-firefox-android-nightly.xpi');
  const userscriptPath = path.join(ROOT, 'pcplanner.user.js');

  const chromePkg = opts.skipArchives ? null : writeZipArchive(CHROME_DIST, chromeZipPath);
  const firefoxPkg = opts.skipArchives ? null : writeZipArchive(FIREFOX_DIST, firefoxXpiPath);
  const userscriptPkg = opts.skipArchives ? null : buildUserscript(userscriptPath);

  if (chromePkg && firefoxPkg && userscriptPkg) {
    fs.writeFileSync(path.join(ROOT, 'version.json'), JSON.stringify({
      version: '4.0.0',
      sha256: chromePkg.sha256,
      firefoxSha256: firefoxPkg.sha256,
      userscriptSha256: userscriptPkg.sha256,
      zip: 'https://raw.githubusercontent.com/goupenguin/pokecatch-planner/main/pcplanner-chrome.zip',
      xpi: 'https://raw.githubusercontent.com/goupenguin/pokecatch-planner/main/pcplanner-firefox-android-nightly.xpi',
      userscript: 'https://raw.githubusercontent.com/goupenguin/pokecatch-planner/main/pcplanner.user.js'
    }, null, 2) + '\n');
  }

  return {
    version: '4.0.0',
    srcFileCount: srcFiles.length,
    warnings: audit.warnings,
    chrome: { unpackedBytes: chromeStats.totalBytes, unpackedFiles: chromeStats.count + 1, archive: chromePkg },
    firefox: { unpackedBytes: firefoxStats.totalBytes, unpackedFiles: firefoxStats.count + 1, archive: firefoxPkg },
    userscript: userscriptPkg
  };
}

if (require.main === module) {
  const report = buildAll();
  console.log('[build.cjs] Built Poke\'Catch Planner v' + report.version);
  console.log('  src runtime files:', report.srcFileCount);
  console.log('  dist/chrome (MV3):', report.chrome.unpackedFiles, 'files,', (report.chrome.unpackedBytes / 1048576).toFixed(2), 'MB unpacked -> pcplanner-chrome.zip', (report.chrome.archive.bytes / 1048576).toFixed(2), 'MB');
  console.log('  dist/firefox (MV2):', report.firefox.unpackedFiles, 'files,', (report.firefox.unpackedBytes / 1048576).toFixed(2), 'MB unpacked -> pcplanner-firefox-android-nightly.xpi', (report.firefox.archive.bytes / 1048576).toFixed(2), 'MB');
  console.log('  pcplanner.user.js :', (report.userscript.bytes / 1024).toFixed(1), 'KB');
  for (const w of report.warnings || []) {
    console.warn('  [WARN]', w);
  }
}

module.exports = { buildAll, walkFiles, auditSourceTree, checkJsSyntax };
