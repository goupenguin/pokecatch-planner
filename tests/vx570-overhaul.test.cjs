'use strict';
// VX570 Unit & Performance Verification Suite (v4.3.0):
// 1. Shared engine-data570.js fresh-factory isolation (zero shared mutable state)
// 2. Unified coin-pusher monetary economy (official 0.6.332 sell prices & Slots coin EV)
// 3. Underground visible goals cleanup (only Orange & Super/Mega geodes; low-tier geodes removed)
// 4. PCEndgameView565.summarize memoization (>90% speedup) & inventory-aware Top 3 ROI
// 5. Missing-Dex Channel Advisor, Read-Only Trade Listing Advisor, Settings Pref Export/Import
// 6. Real-Device 5-Minute Sampler & Anonymized Diagnostics (zero PII/save leak)
// 7. Chrome MV3 readFriends570 MAIN-world bridge message handler in bg.js

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.resolve(__dirname, '..');
const read = f => fs.readFileSync(path.join(root, 'chrome', f), 'utf8');

global.self = global;
for (const f of ['core.js', 'calc.js', 'push425.js', 'endgame-view565.js', 'diag569.js', 'vx570-ui.js', 'tower-engine.js']) {
  require(path.join(root, 'chrome', f));
}

// 1. Fresh-factory isolation on engine-data570.js
{
  const e1 = global.createTowerEngine(Math, Date);
  const e2 = global.createTowerEngine(Math, Date);
  assert.notEqual(e1.POKEDEX, e2.POKEDEX, 'POKEDEX must be fresh per engine');
  assert.notEqual(e1.MOVES, e2.MOVES, 'MOVES must be fresh per engine');
  assert.notEqual(e1.HABITATS, e2.HABITATS, 'HABITATS must be fresh per engine');
  e1.POKEDEX[0].name = 'MUTATED';
  assert.notEqual(e2.POKEDEX[0].name, 'MUTATED', 'mutating e1 must not pollute e2');
  console.log('PASS 1/7 engine-data570.js fresh-factory isolation');
}

// 2. Unified Coin-Pusher Monetary Economy (0.6.332 exact rates)
{
  const rate = PCP.COIN_MONEY_EV570;
  assert.ok(Math.abs(rate - 2500 / 2.310625) < 1e-9, 'Slots EV rate must equal 2500 / 2.310625');
  const kr = PCP.pushItemEconomy570('it:kings-rock');
  assert.equal(kr.sellMoney, 125000);
  assert.ok(kr.coinEq > 115 && kr.coinEq < 116, 'kings-rock eq ~115.5 coins');
  const stone = PCP.pushItemEconomy570('it:fire-stone');
  assert.equal(stone.sellMoney, 25000);
  assert.ok(stone.coinEq > 23 && stone.coinEq < 23.2, 'fire-stone eq ~23.1 coins');
  const oran = PCP.pushItemEconomy570('it:berry-oran');
  assert.equal(oran.sellMoney, 500);
  assert.ok(oran.coinEq < 0.5, 'berry-oran eq <0.5 coins');
  const orangeGem = PCP.pushItemEconomy570('it:gem:dragon.3');
  const megaGem = PCP.pushItemEconomy570('it:gem:dragon.4');
  const lowGem = PCP.pushItemEconomy570('it:gem:dragon.1');
  assert.equal(orangeGem.mustKeep, true, 'orange gem (tier 3) must be mustKeep');
  assert.equal(megaGem.mustKeep, true, 'mega gem (tier 4) must be mustKeep');
  assert.equal(lowGem.mustKeep, false, 'low gem (tier 1) must not be mustKeep');

  // Unified pushAim474('value'): junk berry only -> center 136 (coin return wins!)
  const junkAim = PCP.pushAim474({ board474: { t: 10, items: [[48, 180, 'it:berry-oran', 0]] } }, null, 50, 50, 'value');
  assert.equal(junkAim.target, 136, 'low-value berry only should aim center 136 for coin return');
  assert.equal(junkAim.unifiedCenter570, true);

  // Unified pushAim474('value'): high-value kings-rock vs oran berry -> chases kings-rock!
  const richAim = PCP.pushAim474({ board474: { t: 11, items: [[48, 180, 'it:berry-oran', 0], [215, 165, 'it:kings-rock', 0]] } }, null, 50, 50, 'value');
  assert.equal(richAim.id, 'it:kings-rock', 'must prioritize 125k kings-rock over 500 berry');
  assert.ok(richAim.target > 136, 'must steer right toward kings-rock');
  assert.ok(!richAim.unifiedCenter570);

  // Unified pushAim474('value'): orange gem beats everything else
  const gemAim = PCP.pushAim474({ board474: { t: 12, items: [[215, 180, 'it:fire-stone', 0], [60, 170, 'it:gem:fire.3', 0]] } }, null, 50, 50, 'value');
  assert.equal(gemAim.id, 'it:gem:fire.3', 'orange gem must beat 25k fire-stone');
  assert.equal(gemAim.mustKeep570, true);
  console.log('PASS 2/7 unified coin-pusher monetary standard (1 coin ≈ ' + rate.toFixed(1) + '₽)');
}

// 3. Underground Visible Goals: ONLY Orange & Super/Mega geodes, remove geode0/1/2/direct
{
  const vg = PCP.ugVisibleGoals570;
  assert.ok(vg.legend && vg.mega && vg.value, 'must keep legend, mega, value');
  for (const removed of ['geode0', 'geode1', 'geode2', 'direct', 'berry', 'evo', 'fossil', 'shards']) {
    assert.ok(!Object.hasOwn(vg, removed), 'removed goal must not appear in ugVisibleGoals570: ' + removed);
  }
  console.log('PASS 3/7 underground visible goals cleaned:', Object.keys(vg).join(', '));
}

// 4. PCEndgameView565.summarize memoization & Inventory-Aware Top 3 ROI
{
  const D = Object.fromEntries(
    ['species', 'moves', 'bloc', 'evo', 'live', 'taste', 'whole403', 'endgame565', 'dex', 'boss', 'market221']
      .map(k => [k, JSON.parse(read('data/' + k + '.json'))])
  );
  PCC.setData(D);
  const mons = D.endgame565.cores.slice(0, 90).map(([i, s], idx) => ({
    u: 'm' + idx, i, s,
    l: idx === 2 ? 100 : 80 + (idx % 20),
    r: idx === 2 ? 5 : idx % 5,
    taste: { h: 'def', up: { atk: idx % 25 }, sw: {}, n: 0 }
  }));
  const snap = {
    seed: { id: 12345, since: 999 },
    mons,
    team: ['m0', 'm1'],
    dexCaught: [1, 4, 7],
    dexShiny: [1],
    wildN: 420,
    under: { slots: [], geodes: [10, 5, 2, 3, 1] },
    eggs: [{ id: 17201, at: Date.now() + 600000 }],
    items: { 'taste-spicy': 80, 'taste-dry': 80, 'taste-sour': 80, 'taste-bitter': 80, 'taste-sweet': 80, 'mystery-candy': 20, 'rare-candy': 50 }
  };
  const s1 = PCEndgameView565.summarize(snap, D, PCC, { todayCandy: 'dragon', todayBloc: 71 });
  const t0 = performance.now();
  for (let k = 0; k < 50; k++) {
    const sk = PCEndgameView565.summarize(snap, D, PCC, { todayCandy: 'dragon', todayBloc: 71 });
    assert.strictEqual(sk, s1, 'memoized hit must return identical summary object');
  }
  const dt = performance.now() - t0;
  assert.ok(dt < 2.0, '50x memoized summarize must take <2ms (got ' + dt.toFixed(2) + 'ms)');
  const roi = PCP_UI570.endgameStockRoi(s1, snap);
  assert.equal(roi.length, 3, 'Top 3 ROI must return 3 cores');
  assert.ok(roi[0].roiScore >= roi[1].roiScore && roi[1].roiScore >= roi[2].roiScore);
  console.log('PASS 4/7 PCEndgameView565 memoized x50 in ' + dt.toFixed(3) + 'ms & Stock ROI Top 3');

  // 5. Daily Cockpit, Missing-Dex Channel Badges, Trade Listing Advisor & Pref Export/Import
  const ck = PCP_UI570.dailyCockpit(snap, D, { now: Date.now() });
  assert.ok(ck.includes('data-cockpit570="1"') && ck.includes('今日进度')&&ck.includes('data-fold="daily699"') && ck.includes('地下通道') && ck.includes('今日最优培养'));
  const chWild = PCP_UI570.dexChannel(16, D, snap, 'normal'); // Pidgey wild
  assert.equal(chWild.key, 'wild');
  const chEvo = PCP_UI570.dexChannel(2, D, { ...snap, mons: [{ u: 'x1', i: 1, l: 10, r: 0, s: 0 }] }, 'normal'); // Ivysaur from owned Bulbasaur
  assert.equal(chEvo.key, 'evo');

  const tradeSnap = {
    ...snap,
    mons: [
      ...snap.mons,
      { u: 'sp1', i: 25, l: 10, r: 0, s: 1 },
      { u: 'sp2', i: 25, l: 10, r: 0, s: 1 },
      { u: 'sp3', i: 25, l: 10, r: 0, s: 1 }
    ]
  };
  const adv = PCP_UI570.tradeListingAdvisor(tradeSnap, D);
  assert.ok(adv.includes('data-trade-adv570="1"') && adv.includes('推荐挂单'));

  const memLS = new Map([['pcp-render74', 'lite'], ['pcpHudOp', '0.85'], ['gachamon-save-v1', 'SECRET_SAVE']]);
  global.localStorage = { getItem: k => memLS.has(k) ? memLS.get(k) : null, setItem: (k, v) => memLS.set(k, String(v)) };
  const exported = PCP_UI570.exportPrefs();
  assert.ok(!exported.includes('SECRET_SAVE') && !exported.includes('gachamon-save-v1'), 'exportPrefs must never include save data');
  assert.ok(exported.includes('"pcp-render74": "lite"'));
  memLS.set('pcp-render74', 'full');
  const applied = PCP_UI570.importPrefs(exported);
  assert.equal(applied, 2);
  assert.equal(memLS.get('pcp-render74'), 'lite');
  console.log('PASS 5/7 dailyCockpit, dexChannel, tradeListingAdvisor & privacy-safe pref export/import');
}

// 6. Real-Device Sampler & Plain-Chinese Diagnostics
{
  const r1 = PCP_DIAG570.explainReason('已手动接管');
  assert.equal(r1.tone, 'warn');
  assert.ok(r1.hint.includes('手动'));
  const r2 = PCP_DIAG570.explainReason('野生异色保护');
  assert.equal(r2.tone, 'info');
  const samp = PCP_DIAG570.createSampler(10000);
  assert.equal(samp.status().active, false);
  samp.start();
  assert.equal(samp.status().active, true);
  samp.stop();
  assert.equal(samp.status().active, false);
  const report = PCP_DIAG570.buildAnonDiagCode({ error: 'failed f:secretUser123:999 loan' });
  assert.ok(report.startsWith('PCP-DIAG-570 '));
  assert.ok(!report.includes('secretUser123'), 'friend UID must be masked in diag code');
  console.log('PASS 6/7 real-device sampler & anonymized diagnostics');
}

// 7. Chrome MV3 readFriends570 MAIN-world bridge in bg.js
{
  const listeners = [];
  const execCalls = [];
  const fakeB = {
    runtime: {
      id: 'ext570',
      getManifest: () => ({ version: '4.3.0' }),
      getURL: x => 'chrome-extension://ext570/' + x,
      onMessage: { addListener: fn => listeners.push(fn) },
      onConnect: { addListener() {} },
      onInstalled: { addListener() {} },
      onStartup: { addListener() {} }
    },
    storage: { local: { get: async () => ({}), set: async () => ({}), remove: async () => ({}) }, onChanged: { addListener() {} } },
    tabs: { query: async () => [], sendMessage: async () => ({}), create: async () => ({}) },
    alarms: { create() {}, clear: async () => {}, getAll: async () => [], onAlarm: { addListener() {} } },
    action: { onClicked: { addListener() {} } },
    notifications: { create: async () => {} },
    scripting: {
      executeScript: async opts => {
        execCalls.push(opts);
        const fakeWin = {
          Game: { S:{ trainer:{id:7,since:4} } },
          ONLINE: 1,
          CONFIG: { FRIENDS: { LEVELS: [1, 15, 40, 80] } },
          Cloud: {
            user: { id: 'me' },
            friends: {
              loaded: true,
              list: [
                { uid: 'u1', status: 'accepted', pts: 50, lend: [{ u: 7, id: 483, level: 100, rank: 5, shiny: true, sb: 18 }] },
                { uid: 'u2', status: 'pending', pts: 0, lend: [{ u: 8, id: 25, level: 50, rank: 0, shiny: false }] }
              ]
            }
          }
        };
        const res = vm.runInNewContext('(' + opts.func.toString() + ')(...args)', { window: fakeWin, args:opts.args, navigator: { onLine: true } });
        return [{ result: res }];
      }
    }
  };
  const ctx = vm.createContext({
    console, setTimeout, clearTimeout, setInterval, clearInterval, URL, Blob, Promise, Math, Date, JSON, Map, Set, Object, Array, Number, String, Boolean, RegExp, Error,
    browser: fakeB, chrome: fakeB, fetch: async () => ({ ok: false }), importScripts() {},
    PCR: { norm: () => ({ on: {} }), events: () => [] },
    PCP: { ugDate: () => '2026-12-26', ugOwner: () => 'o', inputHash: s => s }
  });
  ctx.self = ctx; ctx.globalThis = ctx;
  vm.runInContext(read('core.js'), ctx, { filename: 'core.js' });
  vm.runInContext(read('bg.js'), ctx, { filename: 'bg.js' });
  let reply = null;
  for (const fn of listeners) {
    fn({ pcp: 'readFriends570', owner:ctx.PCP.ugOwner({seed:{id:7,since:4}}) }, { tab: { id: 9 }, url: 'https://pokecatch-online.app/' }, v => { reply = v; });
  }
  setImmediate(() => {
    assert.equal(execCalls.length, 1);
    assert.equal(execCalls[0].world, 'MAIN');
    assert.ok(reply && reply.ok === true);
    assert.equal(reply.list.length, 1, 'only accepted friends with lends returned');
    assert.equal(reply.list[0].uid, 'u1');
    assert.equal(reply.list[0].lend[0].id, 483);
    assert.equal(reply.list[0].lend[0].sb, 18);
    console.log('PASS 7/7 Chrome MV3 readFriends570 MAIN-world read-only bridge');
  });
}
