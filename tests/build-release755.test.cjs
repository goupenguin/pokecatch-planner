#!/usr/bin/env node
'use strict';
/**
 * Classic three-artifact build, release consistency, privacy gate, corrupt-package
 * rejection, and no-v4-fallback verification suite.
 *
 * Replaces the build/artifact checks from retired v4 tests (m0-m2.test.cjs and
 * batch-b-m3-m7.test.cjs, archived in git history at 575cd4e2 / v4.0.1) against
 * real classic chrome/ sources and built packages.
 *
 * Runs end-to-end build + negative tampering tests in an isolated temp workspace
 * so the repository working tree is never mutated. Pass --packaged to also run
 * scripts/verify-release.cjs directly against the repository's committed packages.
 */

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const vm = require('node:vm');
const zlib = require('node:zlib');
const crypto = require('node:crypto');
const cp = require('node:child_process');

const ROOT = path.resolve(__dirname, '..');
const PYTHON = process.env.PYTHON || (process.platform === 'win32' ? 'python' : 'python3');
const privacyGuard = require('../scripts/privacy-guard.cjs');

const TOP_FILES = [
  'version.json',
  'firefox-version.json',
  'updates.json',
  'README.md',
  'AGENTS.md',
  'HANDOVER.md',
  'REQUIREMENTS.md',
  'REQUESTS.md',
  'AFK-GUIDE.md',
  'AFK-REFERENCE.md',
  'news-zh.json',
];

const SAVE_WRITE_RE = /localStorage\s*(?:\.\s*setItem\s*\(\s*['"`]gachamon-save-v1['"`]|\[\s*['"`]gachamon-save-v1['"`]\s*\]\s*=)/;

function sha256File(filePath) {
  return crypto.createHash('sha256').update(fs.readFileSync(filePath)).digest('hex');
}

function walkFiles(dir, base = dir, acc = []) {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, ent.name);
    const rel = path.relative(base, full).replaceAll('\\', '/');
    if (ent.isDirectory()) walkFiles(full, base, acc);
    else if (ent.isFile()) acc.push({ full, rel, name: ent.name });
  }
  acc.sort((a, b) => a.rel.localeCompare(b.rel, 'en'));
  return acc;
}

function runNode(cwd, script, args = []) {
  return cp.spawnSync(process.execPath, [script, ...args], {
    cwd,
    encoding: 'utf8',
    windowsHide: true,
    maxBuffer: 16 << 20,
  });
}

function inspectZip(zipPath) {
  const py = [
    'import sys, json, zipfile',
    'p = sys.argv[1]',
    'with zipfile.ZipFile(p, "r") as z:',
    '    bad = z.testzip()',
    '    names = sorted(z.namelist())',
    '    mf = json.loads(z.read("manifest.json").decode("utf-8"))',
    'print(json.dumps({"bad": bad, "names": names, "manifest": mf}))',
  ].join('\n');
  const out = cp.execFileSync(PYTHON, ['-c', py, zipPath], {
    encoding: 'utf8',
    windowsHide: true,
    maxBuffer: 16 << 20,
  });
  return JSON.parse(out);
}

function rewriteZipWithTamper(srcZip, dstZip, mode) {
  const py = [
    'import sys, zipfile',
    'src, dst, mode = sys.argv[1:4]',
    'with zipfile.ZipFile(src, "r") as zin, zipfile.ZipFile(dst, "w", compression=zipfile.ZIP_DEFLATED) as zout:',
    '    for info in zin.infolist():',
    '        data = zin.read(info.filename)',
    '        if mode == "tamper-app" and info.filename == "app.js":',
    '            data = data + b"\\n// tampered\\n"',
    '        zout.writestr(info, data)',
    '    if mode == "inject-v4":',
    '        zout.writestr("src/engine/engine-core.js", b"// rogue v4\\n")',
  ].join('\n');
  cp.execFileSync(PYTHON, ['-c', py, srcZip, dstZip, mode], {
    encoding: 'utf8',
    windowsHide: true,
  });
}

function collectManifestRefs(mf) {
  const refs = new Set();
  if (mf.background?.service_worker) refs.add(mf.background.service_worker);
  for (const s of mf.background?.scripts || []) refs.add(s);
  for (const cs of mf.content_scripts || []) {
    for (const j of cs.js || []) refs.add(j);
    for (const c of cs.css || []) refs.add(c);
  }
  if (mf.options_ui?.page) refs.add(mf.options_ui.page);
  for (const ic of Object.values(mf.icons || {})) refs.add(ic);
  const actIcons = (mf.action || mf.browser_action)?.default_icon || {};
  if (typeof actIcons === 'string') refs.add(actIcons);
  else for (const ic of Object.values(actIcons)) refs.add(ic);
  return [...refs];
}

function copyClassicWorkspace() {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'pcp-build755-'));
  for (const dir of ['chrome', 'manifests', 'scripts']) {
    fs.cpSync(path.join(ROOT, dir), path.join(tmp, dir), { recursive: true });
  }
  for (const f of TOP_FILES) {
    const src = path.join(ROOT, f);
    if (fs.existsSync(src)) fs.copyFileSync(src, path.join(tmp, f));
  }
  return tmp;
}

test('1. Classic chrome/ source hygiene, LF endings, syntax, save-safety & no v4 build fallback', () => {
  const chromeFiles = walkFiles(path.join(ROOT, 'chrome'));
  assert.ok(chromeFiles.length >= 40, `Expected classic chrome/ runtime tree, found ${chromeFiles.length} files`);

  let jsCount = 0;
  for (const f of chromeFiles) {
    if (/\.(?:js|css|html|json)$/.test(f.name)) {
      const text = fs.readFileSync(f.full, 'utf8');
      assert.equal(text.includes('\r\n'), false, `chrome/${f.rel} must use LF line endings`);
      if (f.name.endsWith('.js')) {
        new vm.Script(text, { filename: 'chrome/' + f.rel });
        assert.equal(SAVE_WRITE_RE.test(text), false, `Save write violation in chrome/${f.rel}`);
        jsCount++;
      }
    }
  }
  assert.ok(jsCount >= 30, `Expected >=30 chrome JS files, verified ${jsCount}`);

  const buildSrc = fs.readFileSync(path.join(ROOT, 'scripts/build.cjs'), 'utf8');
  const verifySrc = fs.readFileSync(path.join(ROOT, 'scripts/verify-release.cjs'), 'utf8');
  for (const [name, src] of [['scripts/build.cjs', buildSrc], ['scripts/verify-release.cjs', verifySrc]]) {
    assert.equal(src.includes('\r\n'), false, `${name} must use LF`);
    new vm.Script(src, { filename: name });
    assert.match(src, /require\(['"]\.\/classic-build\.cjs['"]\)/, `${name} must delegate to classic-build.cjs`);
    assert.doesNotMatch(src, /manifest\.chrome\.json|manifest\.firefox\.json|function buildAll|function verifyRelease|dist\/chrome/,
      `${name} must not retain unreachable v4 shell fallback`);
  }
});

test('2. Real build + verify, three-artifact consistency, privacy interception & corrupt-package rejection', () => {
  const tmp = copyClassicWorkspace();
  try {
    // 2a. Build & verify via scripts/build.cjs and scripts/verify-release.cjs
    const buildRes = runNode(tmp, 'scripts/build.cjs');
    assert.equal(buildRes.status, 0, `build.cjs failed:\n${buildRes.stdout}\n${buildRes.stderr}`);
    assert.equal(fs.existsSync(path.join(tmp, 'dist')), false, 'Classic build must never create v4 dist/ directory');

    const verifyRes = runNode(tmp, 'scripts/verify-release.cjs');
    assert.equal(verifyRes.status, 0, `verify-release.cjs failed:\n${verifyRes.stdout}\n${verifyRes.stderr}`);

    // Preserve current require() behavior: invoking via require() executes classic gate and exports {}.
    const reqCheck = runNode(tmp, '-e', [[
      "const assert = require('node:assert/strict');",
      "const b = require('./scripts/build.cjs');",
      "const v = require('./scripts/verify-release.cjs');",
      "assert.deepEqual(b, {});",
      "assert.deepEqual(v, {});",
    ].join(' ')]);
    assert.equal(reqCheck.status, 0, `require() export check failed:\n${reqCheck.stdout}\n${reqCheck.stderr}`);

    // 2b. Three-artifact consistency (Chrome ZIP, Firefox XPI, Userscript, version.json, firefox-version.json, updates.json)
    const chromeZip = path.join(tmp, 'pcplanner-chrome.zip');
    const firefoxXpi = path.join(tmp, 'pcplanner-firefox-android-nightly.xpi');
    const userJs = path.join(tmp, 'pcplanner.user.js');
    const versionJson = JSON.parse(fs.readFileSync(path.join(tmp, 'version.json'), 'utf8'));
    const ffVersionJson = JSON.parse(fs.readFileSync(path.join(tmp, 'firefox-version.json'), 'utf8'));
    const updatesJson = JSON.parse(fs.readFileSync(path.join(tmp, 'updates.json'), 'utf8'));
    const srcChromeMf = JSON.parse(fs.readFileSync(path.join(tmp, 'chrome/manifest.json'), 'utf8'));

    const zipInfo = inspectZip(chromeZip);
    const xpiInfo = inspectZip(firefoxXpi);
    assert.equal(zipInfo.bad, null, 'Chrome ZIP failed CRC32 testzip()');
    assert.equal(xpiInfo.bad, null, 'Firefox XPI failed CRC32 testzip()');
    assert.deepEqual(zipInfo.names, xpiInfo.names, 'Chrome ZIP and Firefox XPI must ship identical file sets');
    assert.equal(zipInfo.names.includes('action-guard569.js'), false, 'Legacy test helper must stay excluded from packages');
    for (const rel of zipInfo.names) {
      assert.equal(rel.startsWith('src/'), false, `v4 src/ file leaked into package: ${rel}`);
      assert.doesNotMatch(rel, /\.(?:cjs|mjs|py|md|csv|zip|xpi)$/i, `Non-runtime file leaked into package: ${rel}`);
      assert.doesNotMatch(path.posix.basename(rel), /^(?:test-|bench-|benchmark-|verify-)/i, `Test file leaked into package: ${rel}`);
    }

    assert.equal(zipInfo.manifest.manifest_version, 3);
    assert.equal(xpiInfo.manifest.manifest_version, 2);
    assert.equal(zipInfo.manifest.version, srcChromeMf.version);
    assert.equal(xpiInfo.manifest.version, srcChromeMf.version);
    assert.deepEqual(zipInfo.manifest.content_scripts, xpiInfo.manifest.content_scripts);
    const geckoId = xpiInfo.manifest.browser_specific_settings?.gecko?.id || '';
    assert.match(geckoId, /^\{[0-9a-f-]{36}\}$/i, 'Firefox gecko id must remain neutral UUID');

    const zipSet = new Set(zipInfo.names);
    const xpiSet = new Set(xpiInfo.names);
    for (const ref of collectManifestRefs(zipInfo.manifest)) {
      assert.ok(zipSet.has(ref), `Chrome ZIP missing manifest ref: ${ref}`);
    }
    for (const ref of collectManifestRefs(xpiInfo.manifest)) {
      assert.ok(xpiSet.has(ref), `Firefox XPI missing manifest ref: ${ref}`);
    }

    const userCode = fs.readFileSync(userJs, 'utf8');
    new vm.Script(userCode, { filename: 'pcplanner.user.js' });
    const header = userCode.split('// ==/UserScript==')[0];
    assert.equal(header.match(/@version\s+(\S+)/)?.[1], srcChromeMf.version);
    assert.match(header, /@updateURL\s+https:\/\/raw\.githubusercontent\.com\/goupenguin\/pokecatch-planner\/main\/pcplanner\.user\.js/);
    assert.match(header, /@downloadURL\s+https:\/\/raw\.githubusercontent\.com\/goupenguin\/pokecatch-planner\/main\/pcplanner\.user\.js/);
    assert.match(header, /@grant\s+none/);
    assert.equal(SAVE_WRITE_RE.test(userCode), false, 'Userscript outer scope must not write game save');
    const packMatch = userCode.match(/const compressed='([^']+)'/);
    assert.ok(packMatch, 'Userscript must embed compressed asset pack');
    const pack = JSON.parse(zlib.gunzipSync(Buffer.from(packMatch[1], 'base64')).toString('utf8'));
    for (const [k, v] of Object.entries(pack)) {
      assert.equal(k.startsWith('src/'), false, `v4 src/ asset leaked into userscript pack: ${k}`);
      if (typeof v === 'string' && /\.(?:js|html)$/i.test(k)) {
        assert.equal(SAVE_WRITE_RE.test(v), false, `Save write violation in userscript pack:${k}`);
      }
    }

    const zipSha = sha256File(chromeZip);
    const xpiSha = sha256File(firefoxXpi);
    const userSha = sha256File(userJs);
    assert.equal(versionJson.version, srcChromeMf.version);
    assert.equal(ffVersionJson.version, srcChromeMf.version);
    assert.equal(versionJson.sha256, zipSha);
    assert.equal(versionJson.firefoxSha256, xpiSha);
    assert.equal(versionJson.userscriptSha256, userSha);
    const primaryUpdate = updatesJson.addons[geckoId].updates.at(-1);
    assert.equal(primaryUpdate.version, srcChromeMf.version);
    assert.equal(primaryUpdate.update_hash, 'sha256:' + xpiSha);

    // Snapshot clean built artifacts in memory for negative tamper tests
    const cleanZip = fs.readFileSync(chromeZip);
    const cleanXpi = fs.readFileSync(firefoxXpi);
    const cleanUser = fs.readFileSync(userJs);
    const cleanVer = fs.readFileSync(path.join(tmp, 'version.json'));
    const cleanUpd = fs.readFileSync(path.join(tmp, 'updates.json'));
    const restoreArtifacts = () => {
      fs.writeFileSync(chromeZip, cleanZip);
      fs.writeFileSync(firefoxXpi, cleanXpi);
      fs.writeFileSync(userJs, cleanUser);
      fs.writeFileSync(path.join(tmp, 'version.json'), cleanVer);
      fs.writeFileSync(path.join(tmp, 'updates.json'), cleanUpd);
    };

    // 2c. Privacy gate self-test + real repo clean + both privacy gate layers on build & verify
    assert.ok(privacyGuard.selfTest() >= 7);
    assert.deepEqual(privacyGuard.checkRepo(ROOT), [], 'Real repository must have 0 privacy findings');

    // Layer 1 + privacy-guard: email canary in content script (chrome/reminders.js)
    const remPath = path.join(tmp, 'chrome/reminders.js');
    const origRem = fs.readFileSync(remPath, 'utf8');
    try {
      const emailCanary = '// leak-' + 'alice' + '@' + 'gmail.com\n';
      fs.writeFileSync(remPath, origRem + emailCanary);
      assert.ok(privacyGuard.checkRepo(tmp).some(f => f.rule === 'personal_email' && f.file === 'chrome/reminders.js'));
      const privVerify = runNode(tmp, 'scripts/verify-release.cjs');
      assert.notEqual(privVerify.status, 0, 'verify-release.cjs must reject email canary');
      const privBuild = runNode(tmp, 'scripts/build.cjs');
      assert.notEqual(privBuild.status, 0, 'build.cjs must reject email canary');
    } finally {
      fs.writeFileSync(remPath, origRem);
      restoreArtifacts();
    }

    // Layer 2 (privacy-guard.cjs): private relay URL canary in chrome/app.js (not caught by outer-scope regex)
    const appPath = path.join(tmp, 'chrome/app.js');
    const origApp = fs.readFileSync(appPath, 'utf8');
    try {
      const relayCanary = '\n// ' + 'https://personal.example.net/' + 'pcp-sync/v1/\n';
      fs.writeFileSync(appPath, origApp + relayCanary);
      const relayBuild = runNode(tmp, 'scripts/build.cjs');
      assert.notEqual(relayBuild.status, 0, 'build.cjs must reject private_relay_url canary via privacy-guard');
      assert.match(relayBuild.stderr + relayBuild.stdout, /privacy-guard failed: private_relay_url@chrome\/app\.js/);
      const relayVerify = runNode(tmp, 'scripts/verify-release.cjs');
      assert.notEqual(relayVerify.status, 0, 'verify-release.cjs must reject private_relay_url canary');
    } finally {
      fs.writeFileSync(appPath, origApp);
      restoreArtifacts();
    }

    const pathCanary = '\n// ' + 'C:\\' + 'Users\\Alice\\secret.json\n';
    fs.writeFileSync(userJs, cleanUser.toString('utf8') + pathCanary);
    assert.ok(privacyGuard.scanUserscript(userJs, 'pcplanner.user.js').some(f => f.rule === 'local_path'));
    assert.notEqual(runNode(tmp, 'scripts/verify-release.cjs').status, 0, 'verify-release.cjs must reject userscript canary');
    restoreArtifacts();

    // 2d. Corrupt & tampered package rejection
    const tamperZip = path.join(tmp, 'tamper.zip');

    // Truncated / corrupt Chrome ZIP
    fs.writeFileSync(chromeZip, cleanZip.subarray(0, 128));
    assert.notEqual(runNode(tmp, 'scripts/verify-release.cjs').status, 0, 'Must reject truncated Chrome ZIP');
    restoreArtifacts();

    // Valid Chrome ZIP with tampered app.js
    rewriteZipWithTamper(chromeZip, tamperZip, 'tamper-app');
    fs.copyFileSync(tamperZip, chromeZip);
    assert.notEqual(runNode(tmp, 'scripts/verify-release.cjs').status, 0, 'Must reject tampered app.js inside Chrome ZIP');
    restoreArtifacts();

    // Trailing garbage appended to Chrome ZIP (caught by whole-file SHA-256)
    fs.writeFileSync(chromeZip, Buffer.concat([cleanZip, Buffer.from('CORRUPT')]));
    assert.notEqual(runNode(tmp, 'scripts/verify-release.cjs').status, 0, 'Must reject trailing bytes on Chrome ZIP');
    restoreArtifacts();

    // Truncated / corrupt Firefox XPI
    fs.writeFileSync(firefoxXpi, Buffer.from('NOT_A_ZIP_FILE'));
    assert.notEqual(runNode(tmp, 'scripts/verify-release.cjs').status, 0, 'Must reject corrupt Firefox XPI');
    restoreArtifacts();

    // Rogue v4 file injected into Firefox XPI
    rewriteZipWithTamper(firefoxXpi, tamperZip, 'inject-v4');
    fs.copyFileSync(tamperZip, firefoxXpi);
    assert.notEqual(runNode(tmp, 'scripts/verify-release.cjs').status, 0, 'Must reject extra/rogue file inside Firefox XPI');
    restoreArtifacts();
    fs.rmSync(tamperZip, { force: true });

    // Tampered userscript
    fs.writeFileSync(userJs, cleanUser.toString('utf8') + '\n// stale\n');
    const staleRes = runNode(tmp, 'scripts/verify-release.cjs');
    assert.notEqual(staleRes.status, 0, 'Must reject tampered userscript');
    assert.match(staleRes.stderr + staleRes.stdout, /stale userscript/);
    restoreArtifacts();

    // Mismatched version.json hash
    fs.writeFileSync(path.join(tmp, 'version.json'), JSON.stringify({ ...versionJson, sha256: '0'.repeat(64) }, null, 2) + '\n');
    assert.notEqual(runNode(tmp, 'scripts/verify-release.cjs').status, 0, 'Must reject mismatched version.json sha256');
    restoreArtifacts();

    // Mismatched updates.json hash
    const badUpd = structuredClone(updatesJson);
    badUpd.addons[geckoId].updates.at(-1).update_hash = 'sha256:' + 'f'.repeat(64);
    fs.writeFileSync(path.join(tmp, 'updates.json'), JSON.stringify(badUpd, null, 2) + '\n');
    assert.notEqual(runNode(tmp, 'scripts/verify-release.cjs').status, 0, 'Must reject mismatched updates.json update_hash');
    restoreArtifacts();

    // 2e. Missing manifests/firefox-classic.json must fail fast and NEVER fall back to v4 shell
    const ffClassic = path.join(tmp, 'manifests/firefox-classic.json');
    const ffBackup = path.join(tmp, 'manifests/firefox-classic.json.bak');
    fs.renameSync(ffClassic, ffBackup);
    try {
      const noFfBuild = runNode(tmp, 'scripts/build.cjs');
      assert.notEqual(noFfBuild.status, 0, 'build.cjs must fail fast when firefox-classic.json is missing');
      assert.match(noFfBuild.stderr + noFfBuild.stdout, /ENOENT|firefox-classic\.json/);
      assert.equal(fs.existsSync(path.join(tmp, 'dist')), false, 'build.cjs must never fall back to v4 dist/');

      const noFfVerify = runNode(tmp, 'scripts/verify-release.cjs');
      assert.notEqual(noFfVerify.status, 0, 'verify-release.cjs must fail fast when firefox-classic.json is missing');
      assert.match(noFfVerify.stderr + noFfVerify.stdout, /ENOENT|firefox-classic\.json/);
    } finally {
      fs.renameSync(ffBackup, ffClassic);
    }

    // Final sanity check after restore
    const finalRes = runNode(tmp, 'scripts/verify-release.cjs');
    assert.equal(finalRes.status, 0, `Final verify-release.cjs failed:\n${finalRes.stdout}\n${finalRes.stderr}`);
  } finally {
    assert.equal(path.dirname(tmp), path.resolve(os.tmpdir()));
    assert.ok(path.basename(tmp).startsWith('pcp-build755-'));
    fs.rmSync(tmp, { recursive: true, force: true, maxRetries: 3 });
  }
});

if (process.argv.includes('--packaged')) {
  test('3. Repository committed release artifacts pass scripts/verify-release.cjs directly', () => {
    const res = runNode(ROOT, 'scripts/verify-release.cjs');
    assert.equal(res.status, 0, `Committed artifacts failed verify-release.cjs:\n${res.stdout}\n${res.stderr}`);
  });
}
