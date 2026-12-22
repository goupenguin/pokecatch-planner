#!/usr/bin/env node
/**
 * Poke'Catch Planner v4.0.0 — Unified Dual-Target Build & Packaging Pipeline
 * Builds:
 *   - dist/chrome (Manifest V3, v4.0.0) -> pcplanner-chrome.zip
 *   - dist/firefox (Manifest V2, v4.0.0, gecko >= 142.0) -> pcplanner-firefox-android-nightly.xpi
 * Enforces:
 *   - Zero legacy parallel / duplicated engine or monolith files in src/
 *   - Zero non-runtime test / benchmark / markdown / python pollution in src/
 *   - Strict read-only game save safety (zero writes to gachamon-save-v1)
 */
'use strict';

const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const crypto = require('crypto');

const ROOT = path.resolve(__dirname, '..');
const SRC_DIR = path.join(ROOT, 'src');
const MANIFESTS_DIR = path.join(ROOT, 'manifests');
const DIST_DIR = path.join(ROOT, 'dist');
const CHROME_DIST = path.join(DIST_DIR, 'chrome');
const FIREFOX_DIST = path.join(DIST_DIR, 'firefox');

const FORBIDDEN_RUNTIME_FILES = new Set([
  'candy-engine.js',
  'giant-engine.js',
  'tower-engine.js',
  'sim-engine.js',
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

function auditSourceTree(files) {
  const errors = [];
  for (const f of files) {
    if (FORBIDDEN_RUNTIME_FILES.has(f.name)) {
      errors.push(`Forbidden legacy runtime file in src/: ${f.rel}`);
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
      if (/localStorage\.setItem\s*\(\s*['"`]gachamon-save-v1['"`]/.test(code) ||
          /localStorage\s*\[\s*['"`]gachamon-save-v1['"`]\s*\]\s*=/.test(code)) {
        errors.push(`CRITICAL SAVE SAFETY VIOLATION: write to gachamon-save-v1 detected in ${f.rel}`);
      }
    }
  }
  if (errors.length) {
    throw new Error('Source audit failed:\n  - ' + errors.join('\n  - '));
  }
}

function validateManifest(manifest, targetName, distDir) {
  if (manifest.version !== '4.0.0') {
    throw new Error(`[${targetName}] Expected version 4.0.0, got ${manifest.version}`);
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

// Deterministic CRC32 table for pure-Node PKZIP archive creation (forward-slash paths required by Firefox XPI)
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

  // Fixed DOS timestamp (2026-12-23 00:00:00) for deterministic reproducible builds
  const dosTime = 0;
  const dosDate = ((2026 - 1980) << 9) | (12 << 5) | 23;

  for (const f of files) {
    const nameBuf = Buffer.from(f.rel, 'utf8'); // Always forward-slash POSIX path
    const raw = fs.readFileSync(f.full);
    const crc = crc32(raw);
    const deflated = zlib.deflateRawSync(raw, { level: 9 });
    const useDeflate = deflated.length < raw.length;
    const body = useDeflate ? deflated : raw;
    const method = useDeflate ? 8 : 0;

    const local = Buffer.alloc(30 + nameBuf.length);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(0x0800, 6); // UTF-8 filename flag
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
  auditSourceTree(srcFiles);

  const chromeManifest = JSON.parse(fs.readFileSync(path.join(MANIFESTS_DIR, 'manifest.chrome.json'), 'utf8'));
  const firefoxManifest = JSON.parse(fs.readFileSync(path.join(MANIFESTS_DIR, 'manifest.firefox.json'), 'utf8'));

  if (chromeManifest.manifest_version !== 3) throw new Error('Chrome manifest must be MV3');
  if (firefoxManifest.manifest_version !== 2) throw new Error('Firefox manifest must be MV2');

  const chromeStats = copyDirFiltered(srcFiles, CHROME_DIST);
  fs.writeFileSync(path.join(CHROME_DIST, 'manifest.json'), JSON.stringify(chromeManifest, null, 2) + '\n');
  validateManifest(chromeManifest, 'chrome-mv3', CHROME_DIST);

  // Firefox MV2 runs sim-worker directly in background page, no offscreen document needed
  const firefoxStats = copyDirFiltered(srcFiles, FIREFOX_DIST, f => !f.rel.startsWith('workers/offscreen.'));
  fs.writeFileSync(path.join(FIREFOX_DIST, 'manifest.json'), JSON.stringify(firefoxManifest, null, 2) + '\n');
  validateManifest(firefoxManifest, 'firefox-mv2', FIREFOX_DIST);

  const chromeZipPath = path.join(ROOT, 'pcplanner-chrome.zip');
  const firefoxXpiPath = path.join(ROOT, 'pcplanner-firefox-android-nightly.xpi');

  const chromePkg = opts.skipArchives ? null : writeZipArchive(CHROME_DIST, chromeZipPath);
  const firefoxPkg = opts.skipArchives ? null : writeZipArchive(FIREFOX_DIST, firefoxXpiPath);

  if (chromePkg) {
    fs.writeFileSync(path.join(ROOT, 'version.json'), JSON.stringify({
      version: '4.0.0',
      sha256: chromePkg.sha256,
      firefoxSha256: firefoxPkg.sha256,
      zip: 'https://raw.githubusercontent.com/goupenguin/pokecatch-planner/main/pcplanner-chrome.zip'
    }, null, 2) + '\n');
  }

  return {
    version: '4.0.0',
    srcFileCount: srcFiles.length,
    chrome: { unpackedBytes: chromeStats.totalBytes, unpackedFiles: chromeStats.count + 1, archive: chromePkg },
    firefox: { unpackedBytes: firefoxStats.totalBytes, unpackedFiles: firefoxStats.count + 1, archive: firefoxPkg }
  };
}

if (require.main === module) {
  const report = buildAll();
  console.log('[build.cjs] Built Poke\'Catch Planner v' + report.version);
  console.log('  src runtime files:', report.srcFileCount);
  console.log('  dist/chrome (MV3):', report.chrome.unpackedFiles, 'files,', (report.chrome.unpackedBytes / 1048576).toFixed(2), 'MB unpacked -> zip', (report.chrome.archive.bytes / 1048576).toFixed(2), 'MB');
  console.log('  dist/firefox (MV2):', report.firefox.unpackedFiles, 'files,', (report.firefox.unpackedBytes / 1048576).toFixed(2), 'MB unpacked -> xpi', (report.firefox.archive.bytes / 1048576).toFixed(2), 'MB');
}

module.exports = { buildAll, walkFiles, auditSourceTree };
