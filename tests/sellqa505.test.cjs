'use strict';
// Synthetic regression for retaining EXP Candy S/M across auto-sell, proceeds/reinvestment,
// unaffected sellable items, farm150 valuation, and manual operation boundaries.
// Portable: resolves chrome/ relative to repo root from either dist/ or tests/.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.resolve(__dirname, '..');
const readChrome = name => fs.readFileSync(path.join(ROOT, 'chrome', name), 'utf8').replace(/\r\n?/g, '\n');
const GAME_SRC = readChrome('game.js');
const CORE_SRC = readChrome('core.js');
const FARM_SRC = readChrome('farm150.js');

function cut(src, start, end) {
  const i = src.indexOf(start);
  assert(i >= 0, `missing slice start: ${start}`);
  const j = src.indexOf(end, i);
  assert(j > i, `missing slice end: ${end} after ${start}`);
  return src.slice(i, j);
}

function loadCoreAndFarm() {
  const store = new Map();
  const ctx = {
    console, Date, Math, JSON, Map, Set, WeakMap, Float64Array, Int32Array, Uint16Array,
    Number, Object, Array, String, Boolean, RegExp, Error, TypeError,
    setTimeout: () => 0, clearTimeout: () => {},
    localStorage: {
      getItem: k => (store.has(k) ? store.get(k) : null),
      setItem: (k, v) => store.set(k, String(v)),
      removeItem: k => store.delete(k)
    }
  };
  ctx.globalThis = ctx;
  ctx.self = ctx;
  vm.createContext(ctx);
  vm.runInContext(CORE_SRC, ctx, { filename: 'chrome/core.js' });
  vm.runInContext(readChrome('calc.js'), ctx, { filename: 'chrome/calc.js' });
  vm.runInContext(readChrome('push425.js'), ctx, { filename: 'chrome/push425.js' });
  vm.runInContext(FARM_SRC, ctx, { filename: 'chrome/farm150.js' });
  return { PCP: ctx.PCP, PCFarm150: ctx.PCFarm150, store };
}

const SELLABLE_BERRIES = [
  'berry-oran', 'berry-pecha', 'berry-sitrus', 'cheri-berry', 'razz-berry',
  'bluk-berry', 'nanab-berry', 'lansat-berry', 'enigma-berry', 'rowap-berry', 'pomeg-berry'
];
const PROTECTED_BERRIES = ['starf-berry', 'belue-berry', 'pinap-berry', 'golden-razz-berry'];
const ALL_CANDIES = ['exp-candy-s', 'exp-candy-m', 'exp-candy-xl', 'exp-candy-big', 'exp-candy-future', 'rare-candy'];
const EXP_CANDIES = ['exp-candy-s', 'exp-candy-m', 'exp-candy-xl', 'exp-candy-big', 'exp-candy-future'];
function makeShopStore(PCP, s, ruleObj) {
  const map = new Map();
  if (ruleObj !== undefined) map.set('pcp-shop760-' + PCP.ugOwner(s), JSON.stringify(ruleObj));
  return {
    map,
    localStorage: {
      getItem: k => (map.has(k) ? map.get(k) : null),
      setItem: (k, v) => map.set(k, String(v)),
      removeItem: k => map.delete(k)
    }
  };
}

function makeRawSave(overrides = {}) {
  const base = {
    trainer: { id: 910505, since: 1700000000 },
    adv: { unlocked: 101, chapter: 83 },
    money: 500000,
    items: { coin: 500 },
    mons: [{ uid: 'm1', id: 150, level: 100, rank: 5 }],
    team: ['m1'],
    travel: { to: ['johto', 'hoenn', 'sinnoh', 'unova', 'kalos'] },
    casino: {
      n: { paid: 0, balls: 0, mys: 0, sq: {}, slot: { spins: 0, spent: 0, won: 0 } },
      shotN: 0,
      got: []
    }
  };
  return {
    ...base,
    ...overrides,
    items: { ...base.items, ...(overrides.items || {}) },
    casino: {
      ...base.casino,
      ...(overrides.casino || {}),
      n: { ...base.casino.n, ...(overrides.casino?.n || {}) }
    }
  };
}

function makeShopDom(bag, prices, onSell, onTabOpen) {
  let onSellTab = false;
  let stopBtn = null;
  const rows = new Map();
  function ensureRow(k) {
    if (rows.has(k)) return rows.get(k);
    const input = {
      value: '0',
      get max() { return String(bag[k] ?? 0); },
      isConnected: true,
      dispatchEvent() {}
    };
    const sell = {
      disabled: false,
      isConnected: true,
      click() {
        const qty = Number(input.value);
        onSell(k, qty, prices[k] || 0);
      }
    };
    const row = {
      querySelector: q => (q === '.sh-qty' ? input : q === 'button.sell' ? sell : null),
      input,
      sell
    };
    rows.set(k, row);
    return row;
  }
  const sellTab = {
    disabled: false,
    classList: { contains: c => c === 'on' && onSellTab },
    click() {
      onSellTab = true;
      onTabOpen?.();
    }
  };
  const shop = {
    prepend(el) { stopBtn = el; },
    querySelector(q) {
      if (q === '[data-sh-mode="sell"]') return sellTab;
      if (q === '[data-shop224]') return stopBtn;
      const m = /^\.sh-sell\[data-id="([^"]+)"\]$/.exec(q);
      if (m && (bag[m[1]] ?? 0) > 0) return ensureRow(m[1]);
      return null;
    },
    get stopBtn() { return stopBtn; },
    set stopBtn(v) { stopBtn = v; },
    get onSellTab() { return onSellTab; },
    rowOf: ensureRow
  };
  return shop;
}

test('chrome/game.js goods224/evo224/sellable224 retain EXP S/M and preserve originally sellable items', () => {
  const env = {};
  vm.runInNewContext(
    cut(GAME_SRC, 'const evo224=', 'let advisor217;') +
    '\nthis.exports={evo224,goods224,sellable224};',
    env,
    { filename: 'chrome/game.js:goods224' }
  );
  const { evo224, goods224, sellable224 } = env.exports;

  // EXP S/M and all other candies must not be in goods224 or sellable224
  for (const k of ALL_CANDIES) {
    assert.equal(goods224.has(k), false, `goods224 must exclude ${k}`);
    assert.equal(sellable224(k, { mons: [{ i: 150 }] }), false, `sellable224 must reject ${k}`);
    assert.equal(sellable224(k, { mons: [] }), false, `sellable224(empty) must reject ${k}`);
  }
  for (const k of PROTECTED_BERRIES) {
    assert.equal(goods224.has(k), false, `goods224 must exclude protected berry ${k}`);
    assert.equal(sellable224(k, { mons: [{ i: 150 }] }), false, `sellable224 must reject ${k}`);
  }

  // Originally sellable berries remain sellable regardless of roster
  assert.equal(goods224.size, SELLABLE_BERRIES.length);
  for (const k of SELLABLE_BERRIES) {
    assert.equal(goods224.has(k), true, `goods224 must keep ${k}`);
    assert.equal(sellable224(k, { mons: [] }), true, `sellable224 must allow ${k}`);
    assert.equal(sellable224(k, { mons: [{ i: 133 }] }), true, `sellable224 must allow ${k} with Eevee`);
  }

  // Evolution items remain sellable only when roster is valid and none can evolve with it
  assert(Object.hasOwn(evo224, 'fire-stone') && Object.hasOwn(evo224, 'prism-scale'));
  assert.equal(sellable224('fire-stone', { mons: [{ i: 150 }] }), true);
  assert.equal(sellable224('prism-scale', { mons: [{ i: 150 }] }), true);
  assert.equal(sellable224('link-cable', { mons: [{ i: 150 }] }), true);
  assert.equal(sellable224('fire-stone', { mons: [{ i: 133 }] }), false, 'Eevee protects fire-stone');
  assert.equal(sellable224('prism-scale', { mons: [{ i: 349 }] }), false, 'Feebas protects prism-scale');
  assert.equal(sellable224('fire-stone', { mons: [] }), false, 'empty roster blocks evo sale');
  assert.equal(sellable224('fire-stone', { mons: [{ i: 0 }] }), false, 'invalid species id blocks evo sale');
  assert.equal(sellable224('fire-stone', { mons: [{ i: '150' }] }), false, 'non-integer species id blocks evo sale');
});

test('chrome/game.js cycle166 auto-sell enforces explicit v2 opt-in, respects keep/stock, and never sells any EXP candy', () => {
  const { PCP } = loadCoreAndFarm();

  function buildCycle({ bag, stock, mons, money = 1000, rules, trainer }) {
    const s = PCP.slim(makeRawSave({ money, items: { ...bag }, mons }));
    s.team = [s.mons[0].u];
    s.cur = null;
    const a = {
      phase: 'sell', owns: false, coins: bag.coin ?? 0, stock: { ...stock },
      pct: 100, spent: 0, cash: s.money, round: 0, balls: 0, sold: 0, next: 0
    };
    const p = { cycle166: a, owner: PCP.ugOwner(s), plan: { leadUid: s.team[0], ci: s.story.chapter }, end: 9000000 };
    const soldLog = [];
    const navLog = [];
    let screen = 'adventure';
    let lastNote = '';
    const prices = {
      'exp-candy-s': 300, 'exp-candy-m': 1800, 'exp-candy-xl': 12000, 'exp-candy-big': 24000,
      'berry-oran': 500, 'berry-sitrus': 1000,
      'fire-stone': 25000, 'prism-scale': 125000, 'starf-berry': 10000
    };
    const shop = makeShopDom(bag, prices, (k, qty, unitPrice) => {
      soldLog.push([k, qty]);
      bag[k] -= qty;
      s.money += qty * unitPrice;
    });
    const yes = () => true;
    const ls = makeShopStore(PCP, s, rules);
    const env = {
      PCP, Event: class { constructor(t) { this.type = t; } },
      localStorage: ls.localStorage,
      pilot7: p, saveSnapshot: s, saveObject: { bag166: bag, trainer: trainer || s.seed },
      panelActive: false, travelling: false,
      pilotNote7: m => { lastNote = m; },
      pilotSave7: () => true,
      pilotReady7: yes, gap83: yes, wildDomGuard207: () => false, wildFresh: yes,
      autoTake: yes, autoFree: () => {},
      document: {
        hidden: false, hasFocus: yes,
        querySelector(q) {
          if (q === '#screen-shop.active') return screen === 'shop' ? shop : null;
          if (q === '#screen-adventure.active') return screen === 'adventure' ? {} : null;
          if (q === '#screen-casino.active') return null;
          if (q.startsWith('#side ')) {
            const dest = q.includes('"shop"') ? 'shop' : q.includes('"adventure"') ? 'adventure' : 'casino';
            return { getAttribute: () => '', click() { screen = dest; navLog.push(dest); } };
          }
          return null;
        }
      }
    };
    env.qs588=q=>env.document.querySelector(q);
    vm.runInNewContext(
      cut(GAME_SRC, 'const evo224=', 'let advisor217;') + '\n' +
      cut(GAME_SRC, 'function cycle166(p,s,now){', 'function slots164('),
      env,
      { filename: 'chrome/game.js:cycle166' }
    );
    return {
      s, p, a, bag, shop, soldLog, navLog, env, store: ls.map,
      get note() { return lastNote; },
      tick: now => env.cycle166(p, s, now)
    };
  }

  // Case A: Default (no opt-in) or legacy/sell-all/zero-keep rules -> never enter shop or sell anything
  {
    const stock = { coin: 0, 'berry-oran': 3, 'prism-scale': 1 };
    const bag = { coin: 0, 'berry-oran': 8, 'prism-scale': 3, 'exp-candy-xl': 4, 'exp-candy-big': 2 };
    const legacyList = [
      undefined,
      { berry: { on: true, keep: 1 } },
      { all: true, items: { 'berry-oran': { on: true, keep: 1 } } },
      { all: false, items: { 'berry-oran': { on: true, keep: 1 }, 'prism-scale': { on: true, keep: 0 } } },
      { version: 2, all: true, items: { 'berry-oran': { on: true, keep: 1, clear: false } } },
      { version: 2, items: { 'berry-oran': { on: true, keep: 0, clear: false }, 'prism-scale': { on: true, keep: 0, clear: true } } },
      { version: 2, items: { 'berry-oran': { on: false, keep: 1, clear: true } } }
    ];
    for (const rules of legacyList) {
      const h = buildCycle({ bag: { ...bag }, stock, mons: [{ uid: 'm1', id: 150, level: 100, rank: 5 }], rules });
      h.tick(1000);
      assert.deepEqual(h.navLog, [], 'unopted/legacy rules must not enter shop: ' + JSON.stringify(rules));
      assert.deepEqual(h.soldLog, [], 'unopted/legacy rules must not sell: ' + JSON.stringify(rules));
    }
    // Wrong trainer owner also blocks auto-sell even with valid v2 rules
    const hOwner = buildCycle({
      bag: { ...bag }, stock, mons: [{ uid: 'm1', id: 150, level: 100, rank: 5 }],
      rules: { version: 2, items: { 'berry-oran': { on: true, keep: 1, clear: true } } },
      trainer: { id: 999999, since: 1 }
    });
    hOwner.tick(1000);
    assert.deepEqual(hOwner.soldLog, [], 'mismatched saveObject.trainer must block cycle166');
  }

  // Case B: Only EXP candies (all sizes), protected berry, and needed fire-stone gained -> never enter shop even if injected into v2 rules
  {
    const stock = { coin: 0, 'exp-candy-s': 5, 'exp-candy-m': 2, 'exp-candy-xl': 1, 'exp-candy-big': 1, 'starf-berry': 1, 'fire-stone': 1, 'berry-oran': 3 };
    const bag = { coin: 0, 'exp-candy-s': 20, 'exp-candy-m': 10, 'exp-candy-xl': 6, 'exp-candy-big': 5, 'starf-berry': 4, 'fire-stone': 3, 'berry-oran': 3 };
    const rules = { version: 2, items: {
      'exp-candy-s': { on: true, keep: 1, clear: true },
      'exp-candy-m': { on: true, keep: 1, clear: true },
      'exp-candy-xl': { on: true, keep: 1, clear: true },
      'exp-candy-big': { on: true, keep: 1, clear: true },
      'starf-berry': { on: true, keep: 1, clear: true },
      'fire-stone': { on: true, keep: 1, clear: true },
      'berry-oran': { on: true, keep: 1, clear: true }
    }};
    const h = buildCycle({ bag, stock, mons: [{ uid: 'e1', id: 133, level: 50, rank: 1 }], rules });
    h.tick(1000);
    assert.deepEqual(h.navLog, [], 'must not navigate to shop when only EXP candies or protected items gained');
    assert.deepEqual(h.soldLog, [], 'must not sell anything');
    assert.equal(h.a.sold, 0);
    for (const k of ['exp-candy-s', 'exp-candy-m', 'exp-candy-xl', 'exp-candy-big']) assert.equal(h.bag[k], bag[k]);
    assert.equal(h.a.off, undefined, 'finishes cleanly without error');
  }

  // Case C: Explicit v2 opt-in -> sells only opted-in eligible gains above Math.max(keep, stock);
  // verifies both keep > stock (berry-oran: stock 3, keep 5, bag 8 -> sells 3, leaves 5) and clear (prism-scale: stock 1, bag 3 -> sells 2, leaves baseline 1)
  {
    const stock = {
      coin: 0, 'exp-candy-s': 5, 'exp-candy-m': 2, 'exp-candy-xl': 1, 'exp-candy-big': 1, 'starf-berry': 1,
      'fire-stone': 1, 'berry-oran': 3, 'berry-sitrus': 1, 'prism-scale': 1
    };
    const bag = {
      coin: 0, 'exp-candy-s': 20, 'exp-candy-m': 10, 'exp-candy-xl': 6, 'exp-candy-big': 5, 'starf-berry': 4,
      'fire-stone': 3, 'berry-oran': 8, 'berry-sitrus': 6, 'prism-scale': 3
    };
    const rules = { version: 2, items: {
      'exp-candy-xl': { on: true, keep: 1, clear: true },
      'exp-candy-big': { on: true, keep: 1, clear: true },
      'berry-oran': { on: true, keep: 5, clear: false },
      'berry-sitrus': { on: false, keep: 1, clear: false },
      'prism-scale': { on: true, keep: 2, clear: true }
    }};
    const h = buildCycle({ bag, stock, mons: [{ uid: 'e1', id: 133, level: 50, rank: 1 }], rules });
    // Tick 1: navigate to shop; Tick 2: click sell tab; Tick 3: sell berry-oran (3 -> leaves 5);
    // Tick 4: confirm receipt & sell prism-scale (2 -> leaves 1); Tick 5: confirm receipt & move to slots
    for (const t of [1000, 3000, 5000, 7000, 9000]) h.tick(t);
    assert.deepEqual(h.soldLog, [['berry-oran', 3], ['prism-scale', 2]]);
    assert.equal(h.a.off, undefined, 'receipt must accept keep > stock: ' + h.note);
    assert.equal(h.a.sold, 5);
    assert.equal(h.bag['berry-oran'], 5, 'respects keep=5 over baseline stock=3');
    assert.equal(h.bag['berry-sitrus'], 6, 'unchecked berry-sitrus untouched');
    assert.equal(h.bag['prism-scale'], 1, 'clear mode still keeps baseline prism-scale stock');
    assert.equal(h.bag['exp-candy-s'], 20, 'EXP Candy S completely untouched');
    assert.equal(h.bag['exp-candy-m'], 10, 'EXP Candy M completely untouched');
    assert.equal(h.bag['exp-candy-xl'], 6, 'EXP Candy XL completely untouched');
    assert.equal(h.bag['exp-candy-big'], 5, 'EXP Candy Big completely untouched');
    assert.equal(h.bag['starf-berry'], 4, 'starf-berry untouched');
    assert.equal(h.bag['fire-stone'], 3, 'fire-stone protected by Eevee');
    assert.equal(h.a.phase, 'slots');
  }
});

test('chrome/game.js one-click loop (credit224/qty224/pending224/finish224/shop224/again224) enforces opt-in and excludes all EXP candies', () => {
  const { PCP } = loadCoreAndFarm();

  function buildManualLoop({ bag, prizes, stock, money, reserve, mons, rules }) {
    const s = PCP.slim(makeRawSave({ money, items: { ...bag }, mons }));
    const soldLog = [];
    const navLog = [];
    let endedMsg = null;
    let screen = 'casino';
    const prices = {
      'exp-candy-s': 300, 'exp-candy-m': 1800, 'exp-candy-xl': 12000, 'exp-candy-big': 24000,
      'berry-oran': 500, 'prism-scale': 125000, 'fire-stone': 25000
    };
    const shop = makeShopDom(bag, prices, (k, qty, unitPrice) => {
      soldLog.push([k, qty]);
      bag[k] -= qty;
      s.money += qty * unitPrice;
    });
    const a = {
      loop: true, autoBalls: true, mode217: 'quick', quick: true, policy: 'optimal',
      round: 1, sugar: 0, sold: 0, proceeds: 0, played: 0, lastBalls: 0, lastProceeds: 0,
      totalTurns: 0, totalWon: 0, turns: 0, won: 0, balance: 0, speed: 0.001,
      reserve, stock: { ...stock }, bag: { ...stock }, log: {}, gains: {}, at: 0
    };
    const ls = makeShopStore(PCP, s, rules);
    const env = {
      PCP,
      Event: class { constructor(t) { this.type = t; } },
      localStorage: ls.localStorage,
      Date: { now: () => 5000 },
      saveSnapshot: s,
      saveObject: { bag166: bag, prizes224: prizes, trainer: s.seed },
      manual166: a,
      manualSafe166: () => true,
      mode217: () => 'quick',
      hourly217: () => 0,
      select217: () => null,
      forecast229: () => null,
      spinTime484: () => 3400,
      batches222: () => 1,
      time222: () => '10秒',
      setTimeout: () => 0,
      end166(msg) { endedMsg = msg; env.manual166 = null; },
      document: {
        createElement: () => ({ className: '', dataset: {}, textContent: '', onclick: null }),
        querySelector(q) {
          if (q === '#screen-shop.active') return screen === 'shop' ? shop : null;
          if (q === '[data-shop224]') return shop.stopBtn ? { remove() { shop.stopBtn = null; } } : null;
          if (q.startsWith('#side ')) {
            const dest = q.includes('"shop"') ? 'shop' : 'casino';
            return { getAttribute: () => '', click() { screen = dest; navLog.push(dest); } };
          }
          return null;
        }
      }
    };
    vm.runInNewContext(
      cut(GAME_SRC, 'const evo224=', 'let advisor217;') + '\n' +
      cut(GAME_SRC, '  function credit224(a){', '  function batches222(') + '\n' +
      cut(GAME_SRC, '  function pending224(a){', '  // Preview only.'),
      env,
      { filename: 'chrome/game.js:loop224' }
    );
    return { s, a, bag, prizes, shop, env, soldLog, navLog, get endedMsg() { return endedMsg; } };
  }

  // Case A0: Without explicit v2 opt-in, one-click loop sells 0 and does not visit shop
  {
    const stock = { 'berry-oran': 3, 'prism-scale': 0 };
    const bag = { 'berry-oran': 7, 'prism-scale': 1 };
    const prizes = { 'berry-oran': 4, 'prism-scale': 1 };
    const h = buildManualLoop({ bag, prizes, stock, money: 5000, reserve: 4000, mons: [{ uid: 'm1', id: 150, level: 100, rank: 5 }] });
    h.env.credit224(h.a);
    assert.equal(h.env.qty224(h.a, 'berry-oran', h.s), 0);
    assert.equal(h.env.pending224(h.a), 0);
    h.env.finish224(h.a, h.s);
    assert.deepEqual(h.navLog, [], 'must not visit shop without explicit opt-in');
    assert.deepEqual(h.soldLog, []);
  }

  // Case A: Explicit v2 opt-in -> credit224 ignores all EXP candies, rare-candy, starf-berry;
  // qty224/pending224/shop224 respect keep & clear and reject injected EXP candies of all sizes.
  {
    const stock = { 'exp-candy-s': 2, 'exp-candy-m': 1, 'exp-candy-xl': 1, 'exp-candy-big': 1, 'berry-oran': 3, 'prism-scale': 0, 'starf-berry': 1, 'rare-candy': 0 };
    const bag = { 'exp-candy-s': 14, 'exp-candy-m': 6, 'exp-candy-xl': 5, 'exp-candy-big': 4, 'berry-oran': 7, 'prism-scale': 1, 'starf-berry': 3, 'rare-candy': 2 };
    const prizes = { 'exp-candy-s': 12, 'exp-candy-m': 5, 'exp-candy-xl': 4, 'exp-candy-big': 3, 'berry-oran': 4, 'prism-scale': 1, 'starf-berry': 2, 'rare-candy': 2 };
    const rules = { version: 2, items: {
      'exp-candy-s': { on: true, keep: 1, clear: true },
      'exp-candy-m': { on: true, keep: 1, clear: true },
      'exp-candy-xl': { on: true, keep: 1, clear: true },
      'exp-candy-big': { on: true, keep: 1, clear: true },
      'berry-oran': { on: true, keep: 4, clear: false },
      'prism-scale': { on: true, keep: 1, clear: true }
    }};
    const h = buildManualLoop({ bag, prizes, stock, money: 5000, reserve: 4000, mons: [{ uid: 'm1', id: 150, level: 100, rank: 5 }], rules });
    h.env.credit224(h.a);
    assert.deepEqual(h.a.gains, { 'berry-oran': 4, 'prism-scale': 1 });

    // Inject all EXP candies into a.gains to verify defense-in-depth in qty224 & pending224
    for (const k of EXP_CANDIES) h.a.gains[k] = 10;
    for (const k of EXP_CANDIES) assert.equal(h.env.qty224(h.a, k, h.s), 0);
    assert.equal(h.env.qty224(h.a, 'berry-oran', h.s), 3, 'keep=4 on bag=7 sells 3, not 4');
    assert.equal(h.env.qty224(h.a, 'prism-scale', h.s), 1);
    assert.equal(h.env.pending224(h.a), 3 * 500 + 1 * 125000);

    // Run finish224 + shop224: sells only berry-oran (3) and prism-scale (1)
    h.env.finish224(h.a, h.s);
    assert.deepEqual(h.navLog, ['shop']);
    h.env.shop224(h.a, h.s, 5100); // opens sell tab
    h.env.shop224(h.a, h.s, 5200); // sells berry-oran (3)
    h.env.shop224(h.a, h.s, 5300); // confirms berry-oran receipt & sells prism-scale (1)
    h.env.shop224(h.a, h.s, 5400); // confirms prism-scale receipt & finishes to again224
    assert.deepEqual(h.soldLog, [['berry-oran', 3], ['prism-scale', 1]]);
    assert.equal(h.a.sold, 4);
    assert.equal(h.a.proceeds, 126500);
    assert.equal(h.bag['exp-candy-s'], 14);
    assert.equal(h.bag['exp-candy-m'], 6);
    assert.equal(h.bag['exp-candy-xl'], 5);
    assert.equal(h.bag['exp-candy-big'], 4);
    assert.equal(h.bag['berry-oran'], 4);
    assert.equal(h.bag['prism-scale'], 0);
  }

  // Case B: Only EXP candies gained (even if injected into gains & v2 rules) with cash-reserve < 2500
  // -> must NOT visit shop and must NOT reinvest
  {
    const stock = { 'exp-candy-s': 0, 'exp-candy-m': 0, 'exp-candy-xl': 0, 'exp-candy-big': 0 };
    const bag = { 'exp-candy-s': 20, 'exp-candy-m': 10, 'exp-candy-xl': 5, 'exp-candy-big': 5 };
    const prizes = { 'exp-candy-s': 20, 'exp-candy-m': 10, 'exp-candy-xl': 5, 'exp-candy-big': 5 };
    const rules = { version: 2, items: Object.fromEntries(EXP_CANDIES.map(k => [k, { on: true, keep: 1, clear: true }])) };
    const h = buildManualLoop({ bag, prizes, stock, money: 10000, reserve: 9000, mons: [{ uid: 'm1', id: 150, level: 100, rank: 5 }], rules });
    h.env.credit224(h.a);
    assert.deepEqual(h.a.gains, {});
    for (const k of EXP_CANDIES) h.a.gains[k] = 5;
    h.env.finish224(h.a, h.s);
    assert.deepEqual(h.navLog, [], 'must not enter shop when only EXP candies are present');
    assert.deepEqual(h.soldLog, []);
    assert.equal(h.a.sold, 0);
    assert.equal(h.a.proceeds, 0);
    assert.match(h.endedMsg, /可用余额不足/);
  }
});

test('chrome/core.js + chrome/game.js proceeds/reinvestment valuation excludes EXP S/M and preserves other items', () => {
  const { PCP } = loadCoreAndFarm();

  // 1. PCP.farmSale160 returns 0 for all candies, preserves prices for sellable berries/stones/evo items
  for (const k of ALL_CANDIES) assert.equal(PCP.farmSale160(k), 0, `farmSale160(${k}) must be 0`);
  assert.equal(PCP.farmSale160('berry-oran'), 500);
  assert.equal(PCP.farmSale160('berry-sitrus'), 1000);
  assert.equal(PCP.farmSale160('pomeg-berry'), 3000);
  assert.equal(PCP.farmSale160('fire-stone'), 25000);
  assert.equal(PCP.farmSale160('prism-scale'), 125000);
  assert.equal(PCP.farmSale160('link-cable'), 125000);

  // 2. csLedger & casinoAnalyze (both optimal csPortfolio and fixed-policy slotBudget210)
  // Use a net-positive cash baseline (2,000,000 ₽ / 1,250 paid coins = 1,600 ₽/coin) so portfolio.net
  // actively selects spins, making net.cost / net.sales / net.net sensitive to any resale leak.
  function snapWithDrops(items, mons = [{ uid: 'm1', id: 150, level: 100, rank: 5 }], sessionCash = 2000000) {
    return PCP.slim(makeRawSave({
      money: 200000,
      items: { coin: 0 },
      mons,
      casino: {
        shotN: 250,
        n: { paid: 1250, balls: 250, mys: 10, sq: {}, slot: { spins: 0, spent: 0, won: 0 } },
        sess: { pachi: { balls: 250, paid: 1250, money: sessionCash, items } }
      }
    }));
  }

  const sBase = snapWithDrops({ 'rare-candy': 2 });
  const sWithSM = snapWithDrops({ 'rare-candy': 2, 'exp-candy-s': 200, 'exp-candy-m': 100, 'exp-candy-xl': 30, 'exp-candy-big': 15 });
  const sWithSell = snapWithDrops({ 'rare-candy': 2, 'exp-candy-s': 200, 'exp-candy-m': 100, 'exp-candy-xl': 30, 'exp-candy-big': 15, 'berry-oran': 10, 'fire-stone': 2 });

  // Coin-pusher valuation must treat every EXP candy size as 0 cash/coinEq and never pull value-mode aim off center.
  for (const k of EXP_CANDIES) {
    assert.deepEqual({ ...PCP.pushItemEconomy570(k) }, { sellMoney: 0, coinEq: 0, mustKeep: false, kind: 'training' }, k);
    assert.deepEqual({ ...PCP.pushItemEconomy570('it:' + k) }, { sellMoney: 0, coinEq: 0, mustKeep: false, kind: 'training' }, 'it:' + k);
    const aim = PCP.pushAim474({ board474: { t: 20, items: [[48, 180, 'it:' + k, 0]] } }, null, 50, 50, 'value');
    assert.equal(aim.target, 136, k + ' must stay center in value mode');
    assert.equal(aim.unifiedCenter570, true, k + ' unifiedCenter570');
  }
  assert.equal(PCP.pushItemEconomy570('rare-candy').sellMoney, 5000);
  assert.equal(PCP.pushItemEconomy570('it:fire-stone').sellMoney, 25000);

  assert.equal(sWithSM.casino.ledger.sales, 0);
  assert.equal(sWithSM.casino.ledger.candy, 347);
  assert.equal(sWithSM.casino.ledger.unpriced, 0);
  assert.equal(sWithSell.casino.ledger.sales, 10 * 500 + 2 * 25000);
  assert.equal(sWithSell.casino.ledger.candy, 347);

  for (const policy of ['optimal', '10']) {
    const rBase = PCP.casinoAnalyze(sBase, { tab: 'slots', policy });
    const rSM = PCP.casinoAnalyze(sWithSM, { tab: 'slots', policy });
    const rSell = PCP.casinoAnalyze(sWithSell, { tab: 'slots', policy });
    assert(rBase.slots.portfolio.net.cost > 0, `${policy}: net plan should take spins`);
    assert.equal(rSM.slots.portfolio.net.sales, 0, `${policy}: S/M must not add sales`);
    assert.deepEqual(
      [rSM.slots.portfolio.net.cost, rSM.slots.portfolio.net.out, rSM.slots.portfolio.net.cash, rSM.slots.portfolio.net.sales, rSM.slots.portfolio.net.net],
      [rBase.slots.portfolio.net.cost, rBase.slots.portfolio.net.out, rBase.slots.portfolio.net.cash, rBase.slots.portfolio.net.sales, rBase.slots.portfolio.net.net],
      `${policy}: adding 200 S + 100 M must not change net reinvestment plan`
    );
    assert(rSell.slots.portfolio.net.sales > 0, `${policy}: berry-oran & fire-stone still add sales`);
    assert(rSell.slots.portfolio.net.net > rSM.slots.portfolio.net.net, `${policy}: sellables still improve net`);
  }

  // 3. game.js eligibleSales486, rate217, select217, forecast229, slotDetails424
  const lsVal = makeShopStore(PCP, sBase, undefined);
  const env = {
    PCP,
    localStorage: lsVal.localStorage,
    saveObject: { trainer: sBase.seed, bag166: {} },
    hourly217: () => 0,
    mode217: () => 'quick',
    preview105: 0,
    budgetPct: 100,
    budgets105: [5000000],
    depth217: b => Math.max(40, Math.min(400, Math.ceil(b / 2500))),
    fmtN: n => Number(n).toLocaleString('en-US'),
    fmtMoney: n => `${n} ₽`
  };
  vm.runInNewContext(
    cut(GAME_SRC, 'const evo224=', 'let advisor217;') + '\n' +
    cut(GAME_SRC, '  function rate217(s){', '  function depth217(') + '\n' +
    cut(GAME_SRC, '  const budgetMemo424=new Map();', '  function wait217(') + '\n' +
    cut(GAME_SRC, '  function batches222(coins){', '  function duration229(') + '\n' +
    cut(GAME_SRC, '  function slotDetails424(target,snap,shown){', '  function draw166('),
    env,
    { filename: 'chrome/game.js:valuation' }
  );

  // Eevee blocks fire-stone; all EXP candies and protected berries excluded; berry-oran/pomeg-berry/prism-scale require explicit opt-in
  const sEevee = snapWithDrops({
    'exp-candy-s': 30, 'exp-candy-m': 15, 'exp-candy-xl': 5, 'exp-candy-big': 3, 'rare-candy': 2,
    'starf-berry': 3, 'belue-berry': 2, 'pinap-berry': 4, 'golden-razz-berry': 2,
    'fire-stone': 1, 'berry-oran': 4, 'pomeg-berry': 2, 'prism-scale': 1
  }, [{ uid: 'e1', id: 133, level: 50, rank: 1 }], 50000);
  const sEeveeMoreSM = snapWithDrops({
    'exp-candy-s': 930, 'exp-candy-m': 515, 'exp-candy-xl': 85, 'exp-candy-big': 43, 'rare-candy': 2,
    'starf-berry': 3, 'belue-berry': 2, 'pinap-berry': 4, 'golden-razz-berry': 2,
    'fire-stone': 1, 'berry-oran': 4, 'pomeg-berry': 2, 'prism-scale': 1
  }, [{ uid: 'e1', id: 133, level: 50, rank: 1 }], 50000);
  const sNoEevee = snapWithDrops({
    'exp-candy-s': 30, 'exp-candy-m': 15, 'exp-candy-xl': 5, 'exp-candy-big': 3, 'rare-candy': 2,
    'fire-stone': 1, 'berry-oran': 4, 'pomeg-berry': 2, 'prism-scale': 1
  }, [{ uid: 'm1', id: 150, level: 100, rank: 5 }], 50000);
  const sOnlySM50k = snapWithDrops({ 'rare-candy': 2, 'exp-candy-s': 200, 'exp-candy-m': 100, 'exp-candy-xl': 20, 'exp-candy-big': 10 }, undefined, 50000);

  // Without opt-in, eligibleSales486 must be 0
  assert.equal(env.eligibleSales486(sEevee, sEevee.casino.ledger), 0);
  assert.equal(env.rate217(sEevee), 50000 / 250);

  // With explicit v2 opt-in (even when bag166 is already sold down to keep/0), historical drops value accurately and all EXP candies stay 0
  const valKey = 'pcp-shop760-' + PCP.ugOwner(sEevee);
  lsVal.localStorage.setItem(valKey, JSON.stringify({
    version: 2,
    items: {
      'berry-oran': { on: true, keep: 2, clear: false },
      'pomeg-berry': { on: true, keep: 1, clear: false },
      'prism-scale': { on: true, keep: 1, clear: true },
      'fire-stone': { on: true, keep: 1, clear: true },
      'exp-candy-s': { on: true, keep: 1, clear: true },
      'exp-candy-m': { on: true, keep: 1, clear: true },
      'exp-candy-xl': { on: true, keep: 1, clear: true },
      'exp-candy-big': { on: true, keep: 1, clear: true }
    }
  }));
  assert.equal(env.eligibleSales486(sEevee, sEevee.casino.ledger), 4 * 500 + 2 * 3000 + 1 * 125000);
  assert.equal(env.eligibleSales486(sEeveeMoreSM, sEeveeMoreSM.casino.ledger), 133000, 'huge EXP candy counts add 0');
  assert.equal(env.eligibleSales486(sNoEevee, sNoEevee.casino.ledger), 133000 + 25000, 'unused fire-stone counted');

  assert.equal(env.rate217(sEevee), (50000 + 133000) / 250);
  assert.equal(env.rate217(sEeveeMoreSM), env.rate217(sEevee));
  assert.equal(env.rate217(sOnlySM50k), 50000 / 250);

  const planSM = env.select217(sWithSM, 200000, 'value', true, true);
  const planBase = env.select217(sBase, 200000, 'value', true, true);
  assert(planSM && planBase);
  const fBase = env.forecast229(sBase, planBase, 200000, false, true, true);
  const fSM = env.forecast229(sWithSM, planSM, 200000, false, true, true);
  assert.deepEqual(
    [fSM.rounds, fSM.tokens, fSM.cash, fSM.count],
    [fBase.rounds, fBase.tokens, fBase.cash, fBase.count],
    'multi-round reinvestment forecast must not change when EXP candy drops increase'
  );

  // slotDetails424 passes eligibleSales486 into casinoAnalyze and displays retained candy count
  const target = { innerHTML: '', replaceChildren() {}, querySelectorAll(){return []} };
  env.slotDetails424(target, sEevee, planSM);
  assert.match(target.innerHTML, /可售道具估值 133,000 ₽/);
  assert.match(target.innerHTML, /留糖 55 颗/);
});

test('chrome/farm150.js meter/measure/rank retain EXP S/M as XP and exclude them from sale/reinvest proceeds', () => {
  const { PCP, PCFarm150 } = loadCoreAndFarm();

  // 1. meter + measure
  const startSnap = PCP.slim(makeRawSave({
    money: 100000,
    stats: { coinIn: 1000, coinOut: 100 },
    items: {
      coin: 2000, 'exp-candy-s': 10, 'exp-candy-m': 5, 'exp-candy-xl': 1, 'exp-candy-big': 0, 'rare-candy': 2,
      'berry-oran': 3, 'fire-stone': 1, 'prism-scale': 0
    },
    casino: { n: { sq: {}, paid: 0, balls: 0, mys: 0 } }
  }));
  // Spent 1000 coins (coinOut +1000), won back 200 coins (coinIn +200), coin wallet 2000 -> 1200,
  // cash +5000, gained 15 S, 8 M, 2 XL, 1 Big, 3 Rare, 4 berry-oran (+2000), 1 fire-stone (+25000), 1 prism-scale (+125000)
  const endSnap = PCP.slim(makeRawSave({
    money: 105000,
    stats: { coinIn: 1200, coinOut: 1100 },
    items: {
      coin: 1200, 'exp-candy-s': 25, 'exp-candy-m': 13, 'exp-candy-xl': 3, 'exp-candy-big': 1, 'rare-candy': 5,
      'berry-oran': 7, 'fire-stone': 2, 'prism-scale': 1
    },
    casino: { n: { sq: {}, paid: 0, balls: 0, mys: 0 } }
  }));
  const m0 = PCFarm150.meter(startSnap);
  const m1 = PCFarm150.meter(endSnap);
  assert(m0 && m1);
  assert.equal(Object.hasOwn(m0.stock, 'exp-candy-s'), false, 'meter stock must not track exp-candy-s as sellable');
  assert.equal(Object.hasOwn(m0.stock, 'exp-candy-m'), false, 'meter stock must not track exp-candy-m as sellable');
  const sample = PCFarm150.measure(m0, m1);
  assert.equal(sample.err, undefined, sample.err);
  assert.equal(sample.spent, 1000);
  assert.equal(sample.back, 200);
  assert.equal(sample.s, 15);
  assert.equal(sample.m, 8);
  assert.equal(sample.xl, 2);
  assert.equal(sample.big, 1);
  assert.equal(sample.rare, 3);
  assert.equal(sample.sale, 5000 + 4 * 500 + 1 * 25000 + 1 * 125000, 'measure sale excludes S/M and includes sellables');

  // 2. rank: net ignores S/M, candy XP includes 810*s + 12150*m, sale still reduces net
  const row = { ch: 83, id: 72571, name: 'Test', h: 12, trials: 100, wins: 100, down: 0, xp: 1000000, cash: 500000, sales: 100000, rare: 0, big: 0, xl: 0, sec: 100, map: 'M' };
  const rBase = PCFarm150.rank({ spent: 1000, back: 200, sale: 0, s: 0, m: 0, xl: 0, big: 0, rare: 1 }, [row]);
  const rSM = PCFarm150.rank({ spent: 1000, back: 200, sale: 0, s: 100, m: 50, xl: 0, big: 0, rare: 1 }, [row]);
  const rSale = PCFarm150.rank({ spent: 1000, back: 200, sale: 100000, s: 0, m: 0, xl: 0, big: 0, rare: 1 }, [row]);

  assert.equal(rBase.net, 800);
  assert.equal(rSM.net, 800, 'S/M must not reduce net coin consumption');
  assert.equal(rSM.list[0].cycles, rBase.list[0].cycles, 'S/M must not inflate reinvest cycles');
  assert.equal(rSM.list[0].hourly, rBase.list[0].hourly, 'S/M must not inflate rare-candy/hr');
  const expectedXpDelta = (810 * 100 + 12150 * 50) * rSM.list[0].cycles;
  assert(Math.abs((rSM.list[0].candy - rBase.list[0].candy) - expectedXpDelta) < 1e-6, 'S/M must count toward candy XP');

  // Regression guard: tight net (spent-back=10) with large S/M must remain valid (old 300*s+1800*m made net<=0)
  const rTight = PCFarm150.rank({ spent: 1000, back: 990, sale: 0, s: 100, m: 50, xl: 0, big: 0, rare: 1 }, [row]);
  assert.equal(rTight.err, undefined);
  assert.equal(rTight.net, 10);

  // Other sellable proceeds in `sale` still reduce net as before
  assert(Math.abs(rSale.net - (800 - 100000 * PCFarm150.odds)) < 1e-9);
  assert(rSale.list[0].cycles > rBase.list[0].cycles);
});

test('chrome/farm150.js results() per-1000-coin summary stays consistent with rank() on retained S/M candy XP', () => {
  const { PCFarm150 } = loadCoreAndFarm();
  // 100*810 + 10*12150 = 202500 XP, identical to 1 XL candy (202500 XP)
  const pOnlySM = { spent: 1000, back: 0, sale: 0, s: 100, m: 10, xl: 0, big: 0, rare: 1, phase: 12 };
  const pOneXL = { spent: 1000, back: 0, sale: 0, s: 0, m: 0, xl: 1, big: 0, rare: 1, phase: 12 };
  const rSM = PCFarm150.rank(pOnlySM);
  const rXL = PCFarm150.rank(pOneXL);
  assert(Math.abs(rSM.list[0].candy - rXL.list[0].candy) < 1e-6, 'rank() treats 100 S + 10 M == 1 XL');

  const htmlXL = PCFarm150.results(pOneXL, 101, true, false);
  const htmlSM = PCFarm150.results(pOnlySM, 101, true, false);
  const grabSummary = h => h.match(/每千初始币复投后约有 [^<]+/)?.[0] || '';
  assert.match(grabSummary(htmlXL), /20\.3 万经验/);
  // Known defect check (chrome/farm150.js:498): results() omits (+p.s||0)*810 + (+p.m||0)*12150
  assert.equal(
    grabSummary(htmlSM),
    grabSummary(htmlXL),
    `chrome/farm150.js:498 results() summary omits S/M XP: got "${grabSummary(htmlSM)}", expected "${grabSummary(htmlXL)}"`
  );
});

test('manual operation boundaries: protect all EXP candies, human takeover aborts auto-sell, receipt drift stops', () => {
  // SHOP886 protects all XP candy sizes in the native shop. All other rows stay interactive.
  const shSellLines = GAME_SRC.split('\n').filter(l => l.includes('.sh-sell')&&!l.includes('const protectedRows635='));
  assert.match(GAME_SRC,/const protectedRows635='#screen-shop \.sh-sell\[data-id\^="exp-candy-"\]'/);
  assert.equal(shSellLines.length, 2, 'only cycle166 and shop224 query .sh-sell rows');
  for (const line of shSellLines) {
    assert(!/disabled\s*=|hidden\s*=|display\s*=|remove\(|preventDefault/.test(line));
  }

  // 2. pilotHuman7: untrusted auto clicks do not abort; trusted player interaction in #screen-shop aborts cycle166
  {
    const now = 10000;
    let saved = 0, note = '';
    const env = {
      Date: { now: () => now },
      pilot7: { on: true, cycle166: { owns: true, off: false } },
      pilotUntil7: 0,
      pilotLive7: () => true,
      pilotSave7: () => { saved++; },
      pilotNote7: m => { note = m; },
      onWin: () => {}
    };
    vm.runInNewContext(
      cut(GAME_SRC, 'function casinoManualGesture207(e){', 'function watchScreen(') + '\n' +
      cut(GAME_SRC, 'function pilotHuman7(e){', "onWin('pointerdown',pilotHuman7"),
      env,
      { filename: 'chrome/game.js:pilotHuman7' }
    );
    const makeTarget = matches => ({ closest: q => (matches.some(m => q.includes(m)) ? {} : null) });

    // Extension's own untrusted sell.click() in #screen-shop must not trigger takeover
    env.pilotHuman7({ isTrusted: false, type: 'click', target: makeTarget(['#screen-shop', 'button']) });
    assert.equal(env.pilot7.cycle166.off, false);
    assert.equal(saved, 0);

    // Trusted scroll/pointerdown in #screen-casino must not abort cycle166
    env.pilotHuman7({ isTrusted: true, type: 'pointerdown', target: makeTarget(['#screen-casino']) });
    assert.equal(env.pilot7.cycle166.off, false);

    // Trusted tap on AFK HUD toggle is excluded
    env.pilotHuman7({ isTrusted: true, type: 'pointerdown', target: makeTarget(['[data-pcp=afk]']) });
    assert.equal(env.pilot7.cycle166.off, false);

    // Trusted pointerdown in #screen-shop (e.g. player manually selling exp-candy-s) stops cycle166 immediately
    env.pilotHuman7({ isTrusted: true, type: 'pointerdown', target: makeTarget(['#screen-shop', 'button']) });
    assert.equal(env.pilot7.cycle166.off, true);
    assert.equal(env.pilot7.cycle166.owns, false);
    assert.equal(env.pilotUntil7, now + 90000);
    assert.match(note, /已手动接管.*停止出售与复投/);
    assert.equal(saved, 1);

    // Trusted click on casino button also stops cycle166
    env.pilot7.cycle166 = { owns: false, off: false };
    env.pilotHuman7({ isTrusted: true, type: 'click', target: makeTarget(['#screen-casino', 'button']) });
    assert.equal(env.pilot7.cycle166.off, true);
  }

  // 3. casinoManualGesture207 + interrupt166: untrusted clicks/scrolls ignored; trusted shop button/input stops manual166
  {
    const ended = [];
    const env = {
      pending169: null,
      manual166: { phase: 'shop' },
      notice166: '', lastSig: 'x',
      clear169: () => {}, render: () => {},
      end166: msg => { ended.push(msg); env.manual166 = null; },
      onWin: () => {}
    };
    vm.runInNewContext(
      cut(GAME_SRC, 'function casinoManualGesture207(e){', 'function watchScreen(') + '\n' +
      cut(GAME_SRC, '  function interrupt166(e){', "  onWin('click',interrupt166"),
      env,
      { filename: 'chrome/game.js:interrupt166' }
    );
    const targetOf = (...tags) => ({ closest: q => (tags.some(t => q.includes(t)) ? {} : null) });

    // Extension's own untrusted click, scrolling pointerdown, non-interactive div, non-action key do not interrupt
    env.interrupt166({ isTrusted: false, type: 'click', target: targetOf('button') });
    env.interrupt166({ isTrusted: true, type: 'pointerdown', target: targetOf('button') });
    env.interrupt166({ isTrusted: true, type: 'click', target: targetOf('div') });
    env.interrupt166({ isTrusted: true, type: 'keydown', key: 'ArrowDown', target: targetOf('input') });
    assert.deepEqual(ended, []);

    // Trusted click on manual shop sell button stops manual166 cleanly
    env.interrupt166({ isTrusted: true, type: 'click', target: targetOf('button') });
    assert.deepEqual(ended, ['手动接管']);

    // Trusted Enter key on .sh-qty input also stops manual166 cleanly
    env.manual166 = { phase: 'shop' };
    env.interrupt166({ isTrusted: true, type: 'keydown', key: 'Enter', target: targetOf('input') });
    assert.deepEqual(ended, ['手动接管', '手动接管']);
  }

  // 4. shop224 mid-sale manual stop button, inventory drift, unsafe state, and receipt mismatch guards
  {
    const { PCP } = loadCoreAndFarm();
    for (const scenario of ['stopBtn', 'maxDrift', 'unsafe', 'receiptCount', 'receiptCash']) {
      const bag = { 'berry-oran': 8, 'exp-candy-s': 10 };
      const s = PCP.slim(makeRawSave({ money: 50000, items: { ...bag } }));
      let clicks = 0, ended = null, safe = true;
      const shop = makeShopDom(bag, { 'berry-oran': 500 }, (k, qty, price) => {
        clicks++;
        if (scenario === 'receiptCount') {
          // Player manually sold an extra item before receipt settled
          bag[k] -= qty + 1;
          s.money += (qty + 1) * price;
        } else if (scenario === 'receiptCash') {
          bag[k] -= qty;
          // Cash did not increase
        } else {
          bag[k] -= qty;
          s.money += qty * price;
        }
      });
      const a = {
        loop: true, round: 1, sugar: 0, sold: 0, proceeds: 0, reserve: 0,
        stock: { 'berry-oran': 3, 'exp-candy-s': 2 },
        gains: { 'berry-oran': 5, 'exp-candy-s': 8 },
        phase: 'shop', at: 1000
      };
      const ls = makeShopStore(PCP, s, { version: 2, items: { 'berry-oran': { on: true, keep: 1, clear: true } } });
      const env = {
        PCP, Event: class { constructor(t) { this.type = t; } }, Date: { now: () => 2000 },
        localStorage: ls.localStorage,
        saveSnapshot: s, saveObject: { bag166: bag, prizes224: {}, trainer: s.seed },
        manual166: a, manualSafe166: () => safe,
        time222: () => '5秒', setTimeout: () => 0,
        end166: msg => { ended = msg; env.manual166 = null; },
        document: {
          createElement: () => ({ className: '', dataset: {}, textContent: '', onclick: null }),
          querySelector: q => (q === '#screen-shop.active' ? shop : null)
        }
      };
      vm.runInNewContext(
        cut(GAME_SRC, 'const evo224=', 'let advisor217;') + '\n' +
        cut(GAME_SRC, '  function credit224(a){', '  function batches222('),
        env,
        { filename: 'chrome/game.js:shop224-guard' }
      );

      // Step 1: opens sell tab and injects [data-shop224] stop button
      env.shop224(a, s, 1100);
      assert(shop.stopBtn, 'stop button injected');
      if (scenario === 'stopBtn') {
        shop.stopBtn.onclick();
        assert.equal(ended, '已停止复投');
        assert.equal(clicks, 0);
        continue;
      }
      if (scenario === 'maxDrift') {
        Object.defineProperty(shop.rowOf('berry-oran').input, 'max', { get: () => '7' });
        env.shop224(a, s, 1200);
        assert.equal(ended, '出售数量无法核对');
        assert.equal(clicks, 0);
        continue;
      }
      if (scenario === 'unsafe') {
        safe = false;
        env.shop224(a, s, 1200);
        assert.equal(ended, '库存或状态变化');
        assert.equal(clicks, 0);
        continue;
      }
      // receiptCount / receiptCash: clicks once, then next tick detects abnormal receipt and stops without re-clicking
      env.shop224(a, s, 1200);
      assert.equal(clicks, 1);
      env.shop224(a, s, 1300);
      assert.equal(ended, '出售回执异常，未重复卖出');
      assert.equal(clicks, 1);
      assert.equal(bag['exp-candy-s'], 10);
    }
  }

  // 5. cycle166 mid-sale manual inventory change during receipt wait stops cleanly without double-selling
  {
    const { PCP } = loadCoreAndFarm();
    const bag = { coin: 0, 'berry-oran': 8, 'exp-candy-s': 12 };
    const s = PCP.slim(makeRawSave({ money: 1000, items: { ...bag } }));
    s.team = [s.mons[0].u];
    s.cur = null;
    const a = {
      phase: 'sell', owns: true, coins: 0, stock: { coin: 0, 'berry-oran': 3, 'exp-candy-s': 2 },
      pct: 100, spent: 0, cash: s.money, round: 0, balls: 0, sold: 0, next: 0,
      wait: { kind: 'sell', key: 'berry-oran', qty: 5, before: 8, at: 1000 }
    };
    const p = { cycle166: a, owner: PCP.ugOwner(s), plan: { leadUid: s.team[0], ci: s.story.chapter }, end: 9000000 };
    let clicks = 0, note = '';
    const shop = makeShopDom(bag, { 'berry-oran': 500 }, () => { clicks++; });
    const yes = () => true;
    const ls = makeShopStore(PCP, s, { version: 2, items: { 'berry-oran': { on: true, keep: 1, clear: true } } });
    const env = {
      PCP, pilot7: p, saveSnapshot: s, saveObject: { bag166: bag, trainer: s.seed },
      localStorage: ls.localStorage,
      panelActive: false, travelling: false,
      pilotNote7: m => { note = m; }, pilotSave7: () => true,
      pilotReady7: yes, gap83: yes, wildDomGuard207: () => false, wildFresh: yes,
      autoTake: yes, autoFree: () => {},
      document: { hidden: false, hasFocus: yes, querySelector: q => (q === '#screen-shop.active' ? shop : null) }
    };
    env.qs588=q=>env.document.querySelector(q);
    vm.runInNewContext(
      cut(GAME_SRC, 'const evo224=', 'let advisor217;') + '\n' +
      cut(GAME_SRC, 'function cycle166(p,s,now){', 'function slots164('),
      env,
      { filename: 'chrome/game.js:cycle166-guard' }
    );
    // Simulate manual sale changing count from 8 to 2 (expected baseline was 3)
    bag['berry-oran'] = 2;
    env.cycle166(p, s, 2000);
    assert.equal(a.off, true);
    assert.equal(a.owns, false);
    assert.match(note, /库存变化/);
    assert.equal(clicks, 0);
    assert.equal(bag['exp-candy-s'], 12);
  }
});
