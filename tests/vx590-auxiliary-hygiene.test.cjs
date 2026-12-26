'use strict';
// VX590F: repository-wide elimination of silent catch{} blind spots in the
// auxiliary modules. No extension APIs, real account, remote data or browser
// installation needed. Verifies:
//   1. Zero uninstrumented empty catch{} blocks remain in the 6 files.
//   2. Every static tag funnelled into PCPD.swallow matches diag569's tag regex.
//   3. Syntax + VM-load sanity for all 6 files, plus: PCPD.swallow receives
//      scrubbed (tag + whitelisted name only) records on a real failure, and
//      nothing throws when PCPD is absent (worker falls back to a bounded ring).
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.resolve(__dirname, '..');
const read = name => fs.readFileSync(path.join(ROOT, 'chrome', name + '.js'), 'utf8');

const FILES = ['boss-calc584', 'idle416', 'raid417', 'grad-view403', 'render-mode', 'worker'];
const TAG_RE = /^[a-z][a-z0-9_.:-]{0,47}$/i;
// diag569's swallow() also rejects tags that look like a save/account/token.
const SENSITIVE_VAL = /(?:f:[a-z0-9_-]+:[a-z0-9_-]+|gachamon-save|[A-Za-z]:\\Users\\|\/Users\/|\/home\/|@gmail\.com|@outlook\.com|@qq\.com|eyJ[A-Za-z0-9_-]{12,}|[a-f0-9]{40,})/i;
// An "empty catch" is a catch whose body is only whitespace and/or a comment.
const EMPTY_CATCH = /\bcatch\s*(?:\([^)]*\))?\s*\{\s*(?:\/\*[^*]*\*\/)?\s*\}/g;
// Helper call sites: swallow584('tag',err), swallow416('tag',err), ...
const SWALLOW_CALL = /\bswallow(?:584|416|417|403|Render|Worker)\s*\(\s*(['"])([^'"]+)\1/g;

// ---- 1. Static: zero empty catches + every tag matches diag569's validator ----
const diag = read('diag569');
assert.ok(diag.includes('/^[a-z][a-z0-9_.:-]{0,47}$/i'), 'diag569 tag regex is the source of truth');
const before = {}, after = {}, tags = [];
for (const f of FILES) {
  const src = read(f);
  before[f] = (src.match(EMPTY_CATCH) || []).length;
  assert.equal(before[f], 0, f + ' must have zero uninstrumented empty catch{} blocks (got ' + before[f] + ')');
  after[f] = (src.match(SWALLOW_CALL) || []).length;
  assert.ok(after[f] > 0, f + ' must call its local swallow helper with a static tag');
  let m;
  SWALLOW_CALL.lastIndex = 0;
  while ((m = SWALLOW_CALL.exec(src))) {
    const tag = m[2];
    tags.push({ file: f, tag });
    assert.ok(TAG_RE.test(tag), f + ' tag ' + JSON.stringify(tag) + ' must match ' + TAG_RE);
    assert.ok(!SENSITIVE_VAL.test(tag), f + ' tag ' + JSON.stringify(tag) + ' must not look like a save/account/token');
  }
}
console.log('PASS 1/4 static: 0 empty catches across ' + FILES.join(', ') + '; ' + tags.length + ' tags all regex-clean');

// ---- 2. Syntax check (parse) for all 6 files ----
for (const f of FILES) {
  new vm.Script(read(f), { filename: 'chrome/' + f + '.js' });
}
console.log('PASS 2/4 syntax: all 6 files parse cleanly');

// ---- 3 & 4. VM-load sanity, zero-throw with PCPD absent, scrubbed records ----
function pageContext() {
  const ctx = {
    console, Math, Date, Number, String, Object, Array, Map, Set, JSON, RegExp, Error, TypeError,
    performance: { now: () => 0 },
    navigator: { userAgent: 'Chrome/130' },
    setTimeout: () => 1, clearTimeout: () => {}, clearInterval: () => {},
    PCP: {}
  };
  ctx.globalThis = ctx; ctx.window = ctx; ctx.self = ctx;
  return ctx;
}

async function main() {
  // The 5 page modules load with only globalThis + a PCP object, no PCPD.
  for (const f of ['boss-calc584', 'idle416', 'raid417', 'grad-view403', 'render-mode']) {
    const ctx = pageContext();
    assert.doesNotThrow(() => vm.runInNewContext(read(f), ctx, { filename: 'chrome/' + f + '.js' }), f + ' must load without PCPD');
  }
  // boss-calc584's defaultModeOf swallows a thrown tierScaleOf/bossStage parse and
  // must not throw when PCPD is absent.
  {
    const ctx = pageContext();
    vm.runInNewContext(read('boss-calc584'), ctx, { filename: 'chrome/boss-calc584.js' });
    const entry = { bid: 150, cat: '传说首领' };
    const badC = { tierScaleOf() { throw new TypeError('f:abc:def gachamon-save-v1 private snapshot'); } };
    let out;
    assert.doesNotThrow(() => { out = ctx.PCBossCalc584.defaultModeOf(entry, { mons: [] }, badC); });
    assert.equal(out, 'normal');
  }

  // worker.js loads in a Web Worker without PCPD and falls back to a bounded ring.
  // Trigger the warm566 path: ensure() -> fetch() throws -> swallowWorker('worker.warm', _).
  {
    const ctx = {
      console, Math, Date, Number, String, Object, Array, Map, Set, JSON, RegExp, Error, TypeError, Promise,
      setTimeout: fn => { fn(); return 1; }, clearTimeout: () => {}, clearInterval: () => {},
      postMessage() {}, importScripts() {},
      fetch() { throw new Error('no network in test'); },
      navigator: { userAgent: 'Mozilla/5.0' },
      PCJ: { setCancel() {} },
      PCC: {}
    };
    ctx.globalThis = ctx; ctx.window = ctx; ctx.self = ctx;
    assert.doesNotThrow(() => vm.runInNewContext(read('worker'), ctx, { filename: 'chrome/worker.js' }));
    await ctx.onmessage({ data: { t: 'warm566' } });
    assert.ok(Array.isArray(ctx.__pcpWorkerErrors590), 'worker seeds its bounded ring on first swallow');
    assert.equal(ctx.__pcpWorkerErrors590.length, 1, 'one bounded entry, zero spam');
    assert.equal(ctx.__pcpWorkerErrors590[0].tag, 'worker.warm');
    assert.deepEqual(Object.keys(ctx.__pcpWorkerErrors590[0]).sort(), ['t', 'tag'],
      'worker ring stores only {time, tag} — never messages/stacks/saves');
    const ringJson = JSON.stringify(ctx.__pcpWorkerErrors590);
    assert.ok(!ringJson.includes('no network') && !ringJson.includes('species') && !ringJson.includes('数据加载失败'),
      'worker ring must never leak the error message');
    // A second swallow of the same tag within 30s is throttled (zero spam).
    await ctx.onmessage({ data: { t: 'warm566' } });
    assert.equal(ctx.__pcpWorkerErrors590.length, 1, 'per-tag throttle keeps the ring spam-free');
  }
  console.log('PASS 3/4 VM-load sanity + zero-throw with PCPD absent (page modules + worker bounded ring)');

  // PCPD.swallow receives scrubbed records when a failure occurs.
  {
    const ctx = pageContext();
    vm.runInNewContext(diag, ctx, { filename: 'chrome/diag569.js' });
    vm.runInNewContext(read('boss-calc584'), ctx, { filename: 'chrome/boss-calc584.js' });
    assert.equal(ctx.PCPD, ctx.PCPDiag569);
    const entry = { bid: 150, cat: '传说首领' };
    const badC = { tierScaleOf() { throw new TypeError('f:abc:def gachamon-save-v1 private snapshot'); } };
    ctx.PCBossCalc584.defaultModeOf(entry, { mons: [] }, badC);
    const bundle = ctx.PCPD.exportBundle();
    const rec = bundle.swallowed.find(e => e.tag === 'boss.mode');
    assert.ok(rec, 'boss.mode failure must reach PCPD.swallow');
    assert.equal(rec.name, 'TypeError', 'only the whitelisted error class is recorded');
    const json = JSON.stringify(bundle);
    assert.ok(!json.includes('f:abc:def') && !json.includes('gachamon-save-v1') && !json.includes('private snapshot'),
      'scrubbed records must never leak message/stacks/saves');
    assert.doesNotThrow(() => ctx.PCPD.swallow('aux', { get name() { throw Error('unreadable'); } }),
      'PCPD.swallow must never throw on an unreadable error');
  }
  console.log('PASS 4/4 PCPD.swallow receives scrubbed (tag + error class only) records and never throws');
}

main().catch(e => { console.error(e && e.stack || e); process.exitCode = 1; });
