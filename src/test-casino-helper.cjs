'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const repoRoot = path.resolve(__dirname, '..');
const fixturePath = path.resolve(repoRoot, '../out/fixture.json');
const livePath = '/workspace/queue-next-1640/src-live/app.js';

global.window = global;
require('./core.js');
const PCP = global.PCP;

const rawSave = fs.existsSync(fixturePath)?JSON.parse(fs.readFileSync(fixturePath, 'utf8')):{trainer:{id:11,since:42},money:150000,items:{coin:10},adv:{unlocked:101,badges:[]},casino:{stage:3,gauge:139040,push:{k:12,mc:686,tb:{gg:92,c:[]}}}};
const snap = PCP.slim(rawSave);
assert.ok(snap.casino, 'slim save should include casino');
assert.strictEqual(snap.casino.coins, rawSave.items.coin);
assert.strictEqual(snap.casino.push.k, rawSave.casino.push.k);
assert.strictEqual(snap.casino.push.mc, rawSave.casino.push.mc);
assert.strictEqual(snap.casino.push.gg, rawSave.casino.push.tb.gg);
assert.strictEqual(snap.casino.push.hasMega, false);

const res = PCP.casinoAnalyze(snap);
assert.ok(res && res.slots && res.pachi && res.push, 'casinoAnalyze returned structure');
assert.strictEqual(res.slots.streams.length, 6);
assert.strictEqual(res.pachi.target.id, 556, 'fixture stage 3 is Maractus (#556)');
assert.strictEqual(res.pachi.needCoins, 150000 - 139040);
assert.strictEqual(res.push.megaLeft, 3300 - 686);
assert.strictEqual(res.push.skyLeft,1,'pre-251 gauge already above 50');
assert.strictEqual(PCP.casinoAnalyze({...snap,casino:{...snap.casino,push:{gg:42}}},{tab:'push'}).push.skyLeft,8);

// Verify exact parity against live src-live/app.js if available
if (fs.existsSync(livePath)) {
  const src = fs.readFileSync(livePath, 'utf8');
  const storage = new Map();
  storage.set('gachamon-save-v1', JSON.stringify(rawSave));
  const sandbox = {
    console, Math, Date, Number, String, Array, Object, Set, Map, WeakSet, WeakMap,
    JSON, RegExp, Error, TypeError, RangeError, Promise, Symbol, Proxy, Reflect,
    AbortController, URL, URLSearchParams, TextEncoder, TextDecoder, crypto: global.crypto,
    MessageChannel: class { constructor() { this.port1 = {}; this.port2 = { postMessage: () => {} }; } },
    fetch: () => Promise.resolve({ ok: false, json: async () => ({}) }),
    Image: class {}, Event: class { constructor(t) { this.type = t; } }, CustomEvent: class { constructor(t, o) { this.type = t; this.detail = o?.detail; } },
    innerWidth: 1280, innerHeight: 800, devicePixelRatio: 1,
    Node: function () {}, Element: { prototype: {} }, MutationObserver: class { observe() {} disconnect() {} },
    IntersectionObserver: class { observe() {} unobserve() {} disconnect() {} },
    ResizeObserver: class { observe() {} unobserve() {} disconnect() {} },
    Int32Array, Uint32Array, Float32Array, Float64Array, Uint8Array,
    parseInt, parseFloat, isNaN, isFinite, encodeURIComponent, decodeURIComponent,
    setTimeout: () => 0, clearTimeout: () => {}, setInterval: () => 0, clearInterval: () => {},
    requestAnimationFrame: () => 0, cancelAnimationFrame: () => {},
    performance: { now: () => 0 },
    location: { hostname: 'localhost', href: 'http://localhost/', search: '', hash: '' },
    navigator: { userAgent: 'node' },
    matchMedia: () => ({ matches: false, addEventListener: () => {} }),
    localStorage: { getItem: k => storage.get(k) ?? null, setItem: (k, v) => storage.set(k, String(v)), removeItem: k => storage.delete(k) },
    document: {
      documentElement: { lang: 'fr', className: '', classList: { contains: () => false, add: () => {}, remove: () => {}, toggle: () => {} } },
      body: { classList: { contains: () => false, add: () => {}, remove: () => {}, toggle: () => {} }, appendChild: () => {}, append: () => {}, children: [] },
      head: { appendChild: () => {}, append: () => {} },
      getElementById: () => null,
      querySelector: () => null,
      querySelectorAll: () => [],
      createTextNode: s => ({ data: s }),
      createElement: () => ({ style: {}, append: () => {}, appendChild: () => {}, classList: { add: () => {}, remove: () => {}, toggle: () => {} }, getContext: () => ({ fillRect: () => {}, clearRect: () => {}, drawImage: () => {}, getImageData: () => ({ data: new Uint8ClampedArray(16) }), putImageData: () => {}, createImageData: () => ({ data: new Uint8ClampedArray(16), width: 2, height: 2 }), beginPath: () => {}, arc: () => {}, fill: () => {}, stroke: () => {}, save: () => {}, restore: () => {}, scale: () => {}, translate: () => {} }) }),
      addEventListener: () => {},
    },
    dispatchEvent: () => {}, addEventListener: () => {},
    LANG_PICK: { pref: 'fr', lang: 'fr', LANGS: ['fr'] },
  };
  sandbox.window = sandbox;
  sandbox.self = sandbox;
  sandbox.globalThis = sandbox;
  const patched = src.replace(/Ve\(\)\}\(\)\}\)\(\);?\s*$/, 'globalThis.__ENG__=a}()})();');
  vm.runInNewContext(patched, sandbox, { filename: 'src-live/app.js' });
  const Game = sandbox.__ENG__.Game;
  Game.load();

  // 1. Verify fixedRoll matches PCP.mkRoll across 600 calls
  const R = PCP.mkRoll([24348, 41597, 15337, 49222], snap.seed.since, snap.seed.id);
  for (const mult of [1, 5, 10, 50, 100, 250]) {
    const seq0 = snap.casino.sq[mult + 'x3'] || 0;
    for (let k = 0; k < 25; k++) {
      for (let j = 0; j < 3; j++) {
        const a = Game.fixedRoll('slot', `${mult}x3:${seq0 + k}`, j);
        const b = R('slot', `${mult}x3:${seq0 + k}`, j);
        assert.strictEqual(b, a, `slot roll mismatch ${mult}x3:${seq0 + k}:${j}`);
      }
    }
  }
  // 2. Verify shopStones order matches csShopStones
  const liveStones = [...Game.shopStones()];
  assert.deepStrictEqual(liveStones, [
    'fire-stone', 'water-stone', 'thunder-stone', 'leaf-stone', 'moon-stone',
    'sun-stone', 'shiny-stone', 'dusk-stone', 'dawn-stone', 'ice-stone'
  ], 'shopStones order must match game');

  // 3. Verify 50 Mystery Cup rolls & 30 Push Sky rolls match Game.fixedRoll
  for (let i = 0; i < 50; i++) {
    const seq = snap.casino.mys + i;
    assert.strictEqual(R('mys', seq, 0), Game.fixedRoll('mys', seq, 0));
    assert.strictEqual(R('mys', seq, 1), Game.fixedRoll('mys', seq, 1));
  }
  for (let i = 0; i < 30; i++) {
    const k = snap.casino.push.k + i;
    for (let j = 0; j < 4; j++) {
      assert.strictEqual(R('pushsky', k, j), Game.fixedRoll('pushsky', k, j));
    }
  }

  // 4. Verify exact theoretical EV over all 8000 slot stops === 2.310625
  const REELS = [
    'seven berry psy koki pika bar magneti berry psy koki seven pika magneti berry koki psy bar pika magneti berry'.split(' '),
    'bar psy seven koki berry magneti pika koki psy bar berry magneti seven pika koki psy berry magneti pika koki'.split(' '),
    'koki seven psy berry magneti pika bar koki psy berry magneti psy pika koki bar berry magneti psy pika koki'.split(' ')
  ];
  const LINES = [[1, 1, 1], [0, 0, 0], [2, 2, 2], [0, 1, 2], [2, 1, 0]];
  const PAY = { seven: 220, bar: 66, pika: 15, magneti: 12, psy: 10, koki: 8, berry: 6 };
  let sum8000 = 0;
  for (let a = 0; a < 20; a++) for (let b = 0; b < 20; b++) for (let c = 0; c < 20; c++) {
    const grid = [[0, 1, 2].map(r => REELS[0][(a + r) % 20]), [0, 1, 2].map(r => REELS[1][(b + r) % 20]), [0, 1, 2].map(r => REELS[2][(c + r) % 20])];
    for (const rows of LINES) {
      const s0 = grid[0][rows[0]], s1 = grid[1][rows[1]], s2 = grid[2][rows[2]];
      if (s0 === s1 && s1 === s2) sum8000 += PAY[s0] || 0;
      else if (s0 === 'berry' && s1 === 'berry') sum8000 += 2;
      else if (s0 === 'koki' && s1 === 'koki') sum8000 += 1;
    }
  }
  assert.strictEqual(sum8000 / 8000, 2.310625, 'exact 8000-stop base EV must be 2.310625');
}

// 5. Verify hasMega detection when Alakazite is on table
const megaSave = JSON.parse(JSON.stringify(rawSave));
megaSave.casino.push.tb.c.push([1360, 1500, 'it:mega:alakazite']);
const megaRes = PCP.casinoAnalyze(PCP.slim(megaSave));
assert.strictEqual(megaRes.push.hasMega, true, 'should detect Alakazite on pusher table');

console.log('PASS test-casino-helper.cjs', {
  bestPick: res.slots.bestPick,
  pachiNeed: `${res.pachi.target.name} ${res.pachi.needCoins} coins`,
  nextRareCandyCup: res.pachi.mysHighlights.rareCandy?.step,
  nextBelueCup: res.pachi.mysHighlights.belue?.step,
  pushMegaLeft: res.push.megaLeft,
  pushSkyNext3: res.push.skyNext.slice(0, 3).map(x => x.name),
});
