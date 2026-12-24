'use strict';
// Optional offline parity check against the local 0.6.32 snapshot.
// Only synthetic profiles. The browser, server and private saves are never accessed.
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.resolve(__dirname, '..');
const CHROME = path.join(ROOT, 'chrome');
const PUBLIC_APP = process.argv[2] || path.join(ROOT, 'dist', 'public478-app.js');


// ---------------------------------------------------------------------------
// 0. Load official dist/public478-app.js (v0.6.32) in an isolated no-op VM
// ---------------------------------------------------------------------------
function loadOfficialApp() {
  const raw = fs.readFileSync(PUBLIC_APP);
  const sha = crypto.createHash('sha256').update(raw).digest('hex');
  const source = raw.toString('utf8');
  const cut = source.indexOf('}(),a.Tower=function()', source.indexOf('a.WorldBoss=function'));
  assert(cut > 0, 'expected WorldBoss -> Tower module boundary in public478-app.js');
  const noon = new Date(2026, 11, 24, 12).getTime();
  class FixtureDate extends Date {
    constructor(...args) { super(...(args.length ? args : [noon])); }
    static now() { return noon; }
  }
  const noop = () => {};
  const element = {
    style: {}, classList: { add: noop, remove: noop }, dataset: {},
    append: noop, appendChild: noop, addEventListener: noop, setAttribute: noop
  };
  const storage = { getItem: () => null, setItem: noop, removeItem: noop };
  const ctx = {
    Date: FixtureDate, LANG_PICK: { pref: 'fr', lang: 'fr', LANGS: ['fr'] },
    document: {
      addEventListener: noop, removeEventListener: noop,
      querySelector: () => null, querySelectorAll: () => [],
      createElement: () => element, body: element, head: element, documentElement: element
    },
    navigator: { language: 'fr', userAgent: 'offline-fixture', onLine: false },
    location: new URL('https://fixture.invalid/'),
    localStorage: storage, sessionStorage: storage,
    addEventListener: noop, removeEventListener: noop, dispatchEvent: noop,
    setInterval: noop, clearInterval: noop,
    setTimeout: f => setTimeout(f, 0), clearTimeout,
    requestAnimationFrame: noop, cancelAnimationFrame: noop,
    fetch: async () => { throw Error('offline'); },
    AbortController, performance, URL, URLSearchParams, TextEncoder, TextDecoder,
    atob, btoa, crypto: global.crypto, Node: class {}, CustomEvent: class {},
    structuredClone, matchMedia: () => ({ matches: false, addEventListener: noop })
  };
  ctx.window = ctx;
  ctx.self = ctx;
  vm.runInNewContext(source.slice(0, cut + 3) + ';globalThis.fixture=a;})();', ctx, {
    timeout: 10000, filename: 'dist/public478-app.js'
  });
  return { A: ctx.fixture, sha, source };
}

// ---------------------------------------------------------------------------
// 1. Official Casino state-machine runner faithful to dist/public478-app.js
//    (extracted formulas verified by substring assertion against public478-app.js)
// ---------------------------------------------------------------------------
function createOfficialCasinoSim(A, source) {
  const V = A.Game;
  const G = A.CONFIG;
  const STORY = A.STORY;

  // Guard: ensure official source still matches the exact constants/logic we mirror
  const csStart = source.indexOf('const sa=()=>V.S.casino||={bonus:0,balls:0,free:0}');
  assert(csStart > 0, 'expected Casino state initializer in public478-app.js');
  const csSlice = source.slice(csStart, csStart + 110000);
  for (const snippet of [
    'k={1:5,5:25,10:50,50:250,100:500}',
    'R=[{at:25e3,id:137},{at:5e4,id:233},{at:1e5,id:474},{at:15e4,id:556},{at:2e5,id:707}]',
    'const _e=sa(),Ba=_e.shotN=(_e.shotN||0)+1;(_e.fly||=[]).push({n:Ba,...P?{f:1}:{}})',
    'pt<.012?bo(tn.findIndex(vt=>vt.rare)):pt<.182?En(',
    'const _e=ce(),Ba=Math.max(0,Math.floor(+_e.mys||0)),ft=Ta(V.fixedRoll("mys",Ba));_e.mys=Ba+1',
    'V.coinOut(P.price),ce().prizes=(ce().prizes||0)+P.price'
  ]) {
    assert(csSlice.includes(snippet), 'official Casino snippet changed: ' + snippet);
  }

  const PRICES = { 1: 5, 5: 25, 10: 50, 50: 250, 100: 500 };
  const GAUGE_R = [
    { at: 25e3, id: 137 }, { at: 5e4, id: 233 }, { at: 1e5, id: 474 },
    { at: 15e4, id: 556 }, { at: 2e5, id: 707 }
  ];
  const MYS_TIERS = [
    [['exp-candy-s', 19], ['berry-oran', 17], ['berry-pecha', 9], ['cheri-berry', 8.5]],
    [['exp-candy-m', 10], ['pinap-berry', 5], ['lansat-berry', 5], ['berry-sitrus', 5]],
    [['stone', 4], ['golden-razz-berry', 3], ['nanab-berry', 3], ['enigma-berry', 3], ['rowap-berry', 3]],
    [['rare-candy', 1], ['exp-candy-xl', 0.5], ['starf-berry', 1.5], ['belue-berry', 2.5]]
  ];
  const EXP_ORDER = Object.keys(G.EXP_CANDIES);

  const sa = () => (V.S.casino ||= { bonus: 0, balls: 0, free: 0 });
  const isObj = x => !!x && typeof x === 'object' && !Array.isArray(x);
  const ce = () => {
    const p = sa();
    if (!isObj(p.n)) p.n = { spins: 0, spent: 0, won: 0, balls: 0, paid: 0, items: {} };
    if (!isObj(p.n.items)) p.n.items = {};
    return p.n;
  };
  const sessOf = mode => {
    const s = (sa().sess ||= {});
    return (s[mode] ||= mode === 'slots'
      ? { at: Date.now(), spins: 0, spent: 0, won: 0 }
      : { at: Date.now(), balls: 0, paid: 0, money: 0, items: {} });
  };
  const unlockedReg = reg => {
    const first = STORY.firstChapterOf(reg);
    return first >= 0 && (V.S.adv?.unlocked ?? 0) >= first;
  };
  const nStages = p => (p.kFrom != null ? 5 : p.mFrom != null ? 4 : p.zFrom != null ? 3 : 2);
  const ctStages = p => (
    p.kFrom != null || unlockedReg('kalos') ? 5 :
    p.mFrom != null || unlockedReg('unova') ? 4 :
    p.zFrom != null || unlockedReg('sinnoh') ? 3 : 2
  );
  const claimedSet = p => {
    if (!Array.isArray(p.got)) {
      const paid = ce().paid || 0;
      const cuts = [[0, 2], [p.zFrom ?? Infinity, 3], [p.mFrom ?? Infinity, 4], [p.kFrom ?? Infinity, 5]];
      const got = new Set();
      let st = 0, bal = 0;
      cuts.forEach(([lo, cap], i) => {
        const hi = Math.min(paid, cuts[i + 1]?.[0] ?? paid);
        if (hi > lo) {
          for (st %= cap, bal += hi - lo; bal >= GAUGE_R[st].at;) {
            got.add(st);
            bal -= GAUGE_R[st].at;
            st = (st + 1) % cap;
          }
        }
      });
      p.got = [...got].sort((a, b) => a - b);
    }
    return new Set(p.got);
  };
  const remainingStages = (p, cap) => {
    const got = claimedSet(p);
    return [...Array(cap).keys()].filter(k => !got.has(k));
  };
  const pickMysRaw = r => {
    r *= 100;
    for (const tier of MYS_TIERS) {
      for (const [id, w] of tier) if ((r -= w) < 0) return id;
    }
    return 'exp-candy-s';
  };
  const downgradeCandy = id => {
    let i = EXP_ORDER.indexOf(id);
    if (i < 0) return id;
    while (i > 0 && !V.shopUnlocked({ id: EXP_ORDER[i] })) i--;
    return EXP_ORDER[i];
  };
  const addCasinoItem = (item, mode = 'pachi') => {
    V.addItem(item);
    const n = ce();
    n.items[item] = (n.items[item] || 0) + 1;
    const ss = sessOf(mode);
    ss.items[item] = (ss.items[item] || 0) + 1;
  };

  // Official At() view (does NOT buy; initializes got if legacy)
  function viewGauge() {
    const p = sa();
    const cap = ctStages(p);
    const rem = remainingStages(p, cap);
    const done = !rem.length;
    const saved = (p.stage || 0) % cap;
    const idx = done || rem.includes(saved) ? saved : (rem.find(x => x > saved) ?? rem[0]);
    const target = done ? GAUGE_R[cap - 1] : GAUGE_R[idx];
    const gauge = done ? target.at : idx === saved ? Math.min(p.gauge || 0, target.at) : 0;
    return { stageIdx: idx, maxStages: cap, target, complete: done, gauge, needCoins: target.at - gauge };
  }

  // Official v(qty) paid ball purchase
  function buyPaidBalls(qty) {
    const cost = PRICES[qty];
    assert(cost > 0, 'invalid paid batch qty ' + qty);
    assert(V.itemCount('coin') >= cost, 'insufficient coins for paid balls');
    V.coinOut(cost);
    const n = ce();
    if (sa().zFrom == null && unlockedReg('sinnoh')) sa().zFrom = n.paid;
    if (sa().mFrom == null && unlockedReg('unova')) sa().mFrom = n.paid;
    if (sa().kFrom == null && unlockedReg('kalos')) sa().kFrom = n.paid;
    n.balls += qty;
    n.paid += cost;
    const ss = sessOf('pachi');
    ss.balls += qty;
    ss.paid += cost;
    sa().balls = (sa().balls || 0) + qty;
    const ft = sa();
    const awarded = [];
    const cap = nStages(ft);
    const rem = remainingStages(ft, cap);
    const nextStage = () => rem.find(x => x > ft.stage) ?? rem[0];
    ft.stage = (ft.stage || 0) % cap;
    if (rem.length && !rem.includes(ft.stage)) {
      ft.stage = nextStage();
      ft.gauge = 0;
    }
    if (rem.length) {
      for (ft.gauge = (ft.gauge || 0) + cost; rem.length && ft.gauge >= GAUGE_R[ft.stage].at;) {
        awarded.push(GAUGE_R[ft.stage]);
        ft.gauge -= GAUGE_R[ft.stage].at;
        rem.splice(rem.indexOf(ft.stage), 1);
        ft.got = [...ft.got, ft.stage].sort((a, b) => a - b);
        if (rem.length) ft.stage = nextStage();
      }
    }
    if (!rem.length) ft.gauge = 0;
    // Simulate vo() gauge shiny receive synchronously
    for (const prize of awarded) {
      const casino = G.CASINOS[0];
      const mon = V.makeMon(prize.id, Math.max(...casino.prizes.map(x => x.level)), { shiny: true });
      mon.where = casino.name;
      mon.hp = V.maxHp(mon);
      mon.noEgg = true;
      mon.gauge = true;
      V.receive(mon);
      ce().shiny = (ce().shiny || 0) + 1;
    }
    return { cost, awarded: awarded.map(x => x.id) };
  }

  // Official B(free) launch: increments shotN and appends to casino.fly
  function launchBall(free = false) {
    const p = sa();
    const n = (p.shotN = (p.shotN || 0) + 1);
    (p.fly ||= []).push(free ? { n, f: 1 } : { n });
    return { n, free };
  }

  // Official s(ball) consume hand ball + remove from fly
  function consumeBall(ball) {
    const p = sa();
    if (ball.free) p.free = Math.max(0, (p.free || 0) - 1);
    else p.balls = Math.max(0, (p.balls || 0) - 1);
    if (ball.n != null && Array.isArray(p.fly)) {
      p.fly = p.fly.filter(x => x.n !== ball.n);
      if (!p.fly.length) delete p.fly;
    }
  }

  // Official En() mystery cup hit
  function hitMystery() {
    const n = ce();
    const seq = Math.max(0, Math.floor(+n.mys || 0));
    const raw = pickMysRaw(V.fixedRoll('mys', seq));
    n.mys = seq + 1;
    const stones = V.shopStones();
    const item = raw === 'stone'
      ? stones[Math.floor(V.fixedRoll('mys', seq, 1) * stones.length)]
      : downgradeCandy(raw);
    addCasinoItem(item, 'pachi');
    return { seq, raw, item };
  }

  // Official bo() pocket landing (rare / money / miss)
  function landPocket(kind, moneyGain = 2500) {
    if (kind === 'miss') return { kind: 'miss' };
    if (kind === 'money') {
      V.earn(moneyGain);
      const n = ce();
      n.money = (n.money || 0) + moneyGain;
      sessOf('pachi').money += moneyGain;
      return { kind: 'money', money: moneyGain };
    }
    const n = ce();
    n.mid = (n.mid || 0) + 1;
    const ss = sessOf('pachi');
    ss.mid = (ss.mid || 0) + 1;
    addCasinoItem('rare-candy', 'pachi');
    return { kind: 'rare', item: 'rare-candy' };
  }

  // Official Ma() unfinished-ball recovery on reopen
  function recoverFly() {
    const p = sa();
    const fly = Array.isArray(p.fly) ? p.fly.slice() : [];
    delete p.fly;
    const out = [];
    for (const ft of fly) {
      consumeBall({ free: !!ft.f });
      const u = V.fixedRoll('pachi', ft.n);
      if (u < 0.012) {
        landPocket('rare');
        out.push({ n: ft.n, free: !!ft.f, outcome: '升级糖', item: 'rare-candy' });
      } else if (u < 0.182) {
        const m = hitMystery();
        out.push({ n: ft.n, free: !!ft.f, outcome: '神秘奖', mysSeq: m.seq, item: m.item });
      } else if (u < 0.752) {
        landPocket('money', 2500);
        out.push({ n: ft.n, free: !!ft.f, outcome: '奖金' });
      } else {
        landPocket('miss');
        out.push({ n: ft.n, free: !!ft.f, outcome: '落空' });
      }
    }
    return out;
  }

  // Official ll() Casino Shop rare Pokémon exchange
  function exchangeShopPrize(casinoIndex, prizeId) {
    const casino = G.CASINOS[casinoIndex];
    const prize = casino.prizes.find(x => x.id === prizeId);
    assert(prize, `prize ${prizeId} not in casino ${casinoIndex}`);
    assert(V.itemCount('coin') >= prize.price, 'not enough coins for prize');
    V.coinOut(prize.price);
    ce().prizes = (ce().prizes || 0) + prize.price;
    const mon = V.makeMon(prize.id, prize.level, { shiny: false });
    mon.where = casino.name;
    mon.hp = V.maxHp(mon);
    if (prize.noEgg) mon.noEgg = true;
    const rec = V.receive(mon, { home: casino.regions[0] });
    return { price: prize.price, monId: prize.id, noEgg: !!mon.noEgg, dup: !!rec.dup, isNew: !!rec.isNew };
  }

  // Official push item grant Bs(item, 'push')
  function awardPushItem(item) {
    addCasinoItem(item, 'push');
  }

  return {
    PRICES, GAUGE_R, MYS_TIERS,
    sa, ce, sessOf, viewGauge, buyPaidBalls, launchBall, consumeBall,
    hitMystery, landPocket, recoverFly, exchangeShopPrize, awardPushItem
  };
}

global.self = global;
require(path.join(CHROME, 'core.js'));

const SRC_SLOT_PLANNER = require(path.join(ROOT, 'src', 'core', 'casino-slot-planner.js'));
(async () => {
  const { A, sha, source } = loadOfficialApp();
  const G = A.Game;
  const STORY = A.STORY;
  const CS = createOfficialCasinoSim(A, source);
  const REG_KEYS = ['kanto', 'johto', 'hoenn', 'sinnoh', 'unova', 'kalos'];

  function setOpenRegions(openKeys) {
    for (const r of STORY.REGIONS) if (r.key) r.open = openKeys.includes(r.key);
  }

  function setupState({ unlocked = 84, openRegions = REG_KEYS, trainer = { id: 1, since: 2 }, coins = 1000000, money = 5000000, casino = undefined } = {}) {
    setOpenRegions(openRegions);
    const s = G.reset();
    s.trainer = { ...s.trainer, ...trainer };
    s.adv = { ...s.adv, unlocked, chapter: Math.min(unlocked, 13), badges: [] };
    s.travel = { to: openRegions.slice() };
    s.money = money;
    s.items = { ...s.items, coin: coins };
    s.under = { n: 0, geodes: [2, 2, 2, 2, 2], slots: [], opened: [0, 0, 0, 0, 0] };
    s.mega = { g: {}, s: {}, n: {}, q: {} };
    if (casino === null) delete s.casino;
    else if (casino !== undefined) s.casino = structuredClone(casino);
    return s;
  }

  let freeChecks = 0;
  let paidChecks = 0;
  let rareExchangeChecks = 0;
  let mysteryChecks = 0;

  // =========================================================================
  // PART 1: 合成弹珠 · 免费球 (Free Balls) & 补结算 (fly / Ma)
  // =========================================================================
  {
    // 1a. Free balls advance shotN (shared with paid), never advance gauge/paid/sess.balls;
    //     only mystery cup hit advances n.mys.
    const s = setupState({ casino: { bonus: 0, balls: 0, free: 5, shotN: 600, stage: 0, gauge: 70, got: [], n: { paid: 70, balls: 14, mys: 6, items: {} } } });
    const snap0 = PCP.slim(s);
    const gauge0 = PCP.casinoAnalyze(snap0, { tab: 'pachi' }).pachi;
    const mys0 = PCP.prizePreview221(snap0, 'pachi');

    // Launch free ball #601 -> land in cash pocket
    const b1 = CS.launchBall(true);
    assert.equal(b1.n, 601);
    CS.consumeBall(b1);
    CS.landPocket('money', 2500);
    const snap1 = PCP.slim(s);
    assert.equal(snap1.casino.shotN, 601);
    assert.equal(snap1.casino.paid, 70, 'free ball must not advance n.paid');
    assert.equal(snap1.casino.gauge, 70, 'free ball must not advance gauge');
    assert.equal(snap1.casino.mys, 6, 'non-cup free ball must not advance mys');
    assert.deepEqual(PCP.casinoAnalyze(snap1, { tab: 'pachi' }).pachi.needBalls, gauge0.needBalls);
    assert.deepEqual(PCP.prizePreview221(snap1, 'pachi'), mys0);

    // Launch free ball #602 -> land in middle lane (rare-candy)
    const b2 = CS.launchBall(true);
    CS.consumeBall(b2);
    CS.landPocket('rare');
    const snap2 = PCP.slim(s);
    assert.equal(snap2.casino.shotN, 602);
    assert.equal(snap2.casino.mid, 1);
    assert.equal(snap2.casino.ledger.rare, 1);
    assert.equal(snap2.casino.ledger.balls, 0, 'free ball does not increment sess.pachi.balls');
    assert.equal(snap2.casino.mys, 6, 'mid-lane rare-candy does not advance mys');

    // Launch free ball #603 -> hit mystery cup
    const b3 = CS.launchBall(true);
    CS.consumeBall(b3);
    const mHit = CS.hitMystery();
    assert.equal(mHit.seq, 6);
    assert.equal(mHit.item, mys0[0].item, 'free-ball mystery hit matches official seq 6');
    const snap3 = PCP.slim(s);
    assert.equal(snap3.casino.mys, 7);
    assert.deepEqual(PCP.prizePreview221(snap3, 'pachi').slice(0, -1), mys0.slice(1));
    freeChecks += 3;

    // 1b. Recovery sequence parity when fly is empty (600 consecutive rolls)
    for (let base = 0; base < 600; base += 12) {
      s.casino.shotN = base;
      delete s.casino.fly;
      const recPred = PCP.pachiRecovery446(PCP.slim(s));
      assert.equal(recPred.length, 12);
      for (const row of recPred) {
        const u = G.fixedRoll('pachi', row.n);
        const expected = u < 0.012 ? '升级糖' : u < 0.182 ? '神秘奖' : u < 0.752 ? '奖金' : '落空';
        assert.equal(row.name, expected, `pachi recovery parity at shotN=${row.n}`);
      }
      freeChecks++;
    }
  }
  // =========================================================================
  // PART 2: 合成弹珠 · 付费球 (Paid Balls, 保底 Gauge, 多档连买与旧档复原)
  // =========================================================================
  {
    // 2a. Continuous paid purchases across all 5 gauge tiers, carryover, region stop, and unlock expansion
    const s = setupState({ unlocked: 47, openRegions: ['kanto', 'johto', 'hoenn'], coins: 1000000, casino: { bonus: 0, balls: 0, free: 0, shotN: 0, stage: 0, gauge: 0, got: [], n: { paid: 0, balls: 0, mys: 0, items: {} } } });

    // Buy 4999 paid balls (24,995 coins) in batches -> 1 ball away from Porygon (#137)
    for (let i = 0; i < 49; i++) CS.buyPaidBalls(100);
    CS.buyPaidBalls(50);
    for (let i = 0; i < 4; i++) CS.buyPaidBalls(10);
    CS.buyPaidBalls(5);
    for (let i = 0; i < 4; i++) CS.buyPaidBalls(1);
    assert.equal(s.casino.n.paid, 24995);
    assert.equal(s.casino.shotN, 0, 'buying paid balls does not advance shotN until launched');
    assert.equal(s.casino.n.mys, 0, 'buying paid balls does not advance mys');

    let offG = CS.viewGauge();
    let planG = PCP.casinoAnalyze(PCP.slim(s), { tab: 'pachi' }).pachi;
    assert.equal(planG.target.id, 137);
    assert.equal(planG.gauge, offG.gauge);
    assert.equal(planG.needCoins, 5);
    assert.equal(planG.needBalls, 1);

    // Buy 100 paid balls (500 coins) across 25,000 boundary -> awards shiny #137 and carries 495 into #233!
    const cross = CS.buyPaidBalls(100);
    assert.deepEqual(cross.awarded, [137]);
    assert.equal(s.casino.gauge, 495);
    assert.equal(s.casino.stage, 1);
    assert.deepEqual(s.casino.got, [0]);
    offG = CS.viewGauge();
    planG = PCP.casinoAnalyze(PCP.slim(s), { tab: 'pachi' }).pachi;
    assert.equal(planG.target.id, 233);
    assert.equal(planG.gauge, 495);
    assert.equal(planG.needCoins, offG.needCoins);
    assert.equal(planG.needBalls, Math.ceil(49505 / 5));

    // Complete stage 1 (#233, 50,000) with excess -> region done (unlocked=47 => maxStages=2), gauge zeroes!
    s.casino.gauge = 49990;
    const finishHoenn = CS.buyPaidBalls(10); // +50 coins => awards #233, zeroes gauge
    assert.deepEqual(finishHoenn.awarded, [233]);
    assert.equal(s.casino.gauge, 0);
    assert.deepEqual(s.casino.got, [0, 1]);
    offG = CS.viewGauge();
    planG = PCP.casinoAnalyze(PCP.slim(s), { tab: 'pachi' }).pachi;
    assert.equal(planG.complete, true);
    assert.equal(offG.complete, true);
    assert.equal(planG.needCoins, 0);
    assert.equal(planG.needBalls, 0);

    // Extra paid purchase while region complete -> coins debited, paid++ but gauge stays 0 & no duplicate prize
    const extra = CS.buyPaidBalls(10);
    assert.deepEqual(extra.awarded, []);
    assert.equal(s.casino.gauge, 0);
    assert.equal(PCP.casinoAnalyze(PCP.slim(s), { tab: 'pachi' }).pachi.complete, true);

    // Unlock Sinnoh (48), Unova (66), Kalos (84) step by step -> opens 474, 556, 707
    for (const [u, expStage, expId, expAt, expMax] of [[48, 2, 474, 100000, 3], [66, 3, 556, 150000, 4], [84, 4, 707, 200000, 5]]) {
      s.adv.unlocked = u;
      offG = CS.viewGauge();
      planG = PCP.casinoAnalyze(PCP.slim(s), { tab: 'pachi' }).pachi;
      assert.equal(planG.maxStages, expMax);
      assert.equal(planG.complete, false);
      assert.equal(planG.target.id, expId);
      assert.equal(planG.gauge, 0);
      assert.equal(planG.needCoins, expAt);
      assert.equal(offG.target.id, expId);
      assert.equal(offG.needCoins, expAt);
      // First buy transitions stale claimed stage -> expStage and starts gauge at 5
      assert.deepEqual(CS.buyPaidBalls(1).awarded, []);
      assert.equal(s.casino.stage, expStage);
      assert.equal(s.casino.gauge, 5);
      // Advance gauge to 50 coins before threshold and claim with x10 paid batch
      s.casino.gauge = expAt - 50;
      const got = CS.buyPaidBalls(10);
      assert.deepEqual(got.awarded, [expId]);
      paidChecks++;
    }
    assert.deepEqual(s.casino.got, [0, 1, 2, 3, 4]);
    assert.equal(PCP.casinoAnalyze(PCP.slim(s), { tab: 'pachi' }).pachi.complete, true);
    assert.equal(s.casino.n.shiny, 5, 'all 5 shiny gauge Pokémon awarded');
    paidChecks += 5;

    // 2b. Legacy saves without `got`: 500 cases including partial/null/equal/multi-cycle unlock cuts
    for (let i = 0; i < 500; i++) {
      const paid = i * 8765;
      const zFrom = i % 7 === 0 ? null : i * 600;
      const mFrom = zFrom == null || i % 5 === 0 ? null : zFrom + (i % 3 === 0 ? 0 : i * 1100);
      const kFrom = mFrom == null || i % 4 === 0 ? null : mFrom + (i % 2 === 0 ? 0 : i * 2300);
      const sLeg = setupState({
        unlocked: 84,
        casino: { stage: i % 5, gauge: (i * 123) % 40000, zFrom, mFrom, kFrom, n: { paid, balls: Math.floor(paid / 5), mys: 0, items: {} } }
      });
      const planLeg = PCP.casinoAnalyze(PCP.slim(sLeg), { tab: 'pachi' }).pachi;
      const offLeg = CS.viewGauge(); // mutates sLeg.casino.got via official Na()
      assert.equal(planLeg.target.id, offLeg.target.id, 'legacy target at i=' + i);
      assert.equal(planLeg.complete, offLeg.complete, 'legacy complete at i=' + i);
      assert.equal(planLeg.gauge, offLeg.gauge, 'legacy gauge at i=' + i);
      assert.equal(planLeg.needCoins, offLeg.needCoins, 'legacy needCoins at i=' + i);
      paidChecks++;
    }
  }
  {
    const sNoAdv = setupState({ unlocked: 0, openRegions: ['kanto'], casino: { stage: 1, gauge: 0, got: [0, 1], n: { paid: 75000, balls: 15000, mys: 0, items: {} } } });
    sNoAdv.adv = undefined;
    const offNoAdv = CS.viewGauge();
    const planNoAdv = PCP.casinoAnalyze(PCP.slim(sNoAdv), { tab: 'pachi' }).pachi;

    assert.equal(planNoAdv.maxStages,offNoAdv.maxStages);
    assert.equal(planNoAdv.complete,offNoAdv.complete);
  }
  {
    // 3a. Exchange rare Pokémon across all 6 regional casinos -> verify coin debit, n.prizes, noEgg, and zero pachi counter drift
    const s = setupState({
      unlocked: 101,
      coins: 50000,
      casino: { bonus: 0, balls: 0, free: 0, shotN: 42, stage: 1, gauge: 12345, got: [0], n: { paid: 37345, balls: 7469, mys: 9, items: {}, sq: { '1x3': 11 } }, push: { k: 4, mc: 800, gg: 12 } }
    });
    const before = {
      shotN: s.casino.shotN, mys: s.casino.n.mys, paid: s.casino.n.paid,
      gauge: s.casino.gauge, stage: s.casino.stage, sq1: s.casino.n.sq['1x3'], pushK: s.casino.push.k
    };
    const exchanges = [
      CS.exchangeShopPrize(0, 137), // Celadon Porygon 600
      CS.exchangeShopPrize(1, 233), // Goldenrod Porygon2 2400
      CS.exchangeShopPrize(2, 374), // Mauville Beldum 2500
      CS.exchangeShopPrize(3, 474), // Veilstone Porygon-Z 3000 (noEgg!)
      CS.exchangeShopPrize(4, 556), // Nimbasa Maractus 1000
      CS.exchangeShopPrize(5, 707)  // Lumiose Klefki 1200
    ];
    const totalSpent = exchanges.reduce((sum, x) => sum + x.price, 0);
    assert.equal(totalSpent, 10700);
    assert.equal(exchanges[3].noEgg, true, 'Veilstone Porygon-Z has noEgg=true');
    assert.equal(s.items.coin, 50000 - totalSpent);
    assert.equal(s.casino.n.prizes, totalSpent);
    assert.deepEqual({
      shotN: s.casino.shotN, mys: s.casino.n.mys, paid: s.casino.n.paid,
      gauge: s.casino.gauge, stage: s.casino.stage, sq1: s.casino.n.sq['1x3'], pushK: s.casino.push.k
    }, before, 'Casino Shop rare exchange must NOT mutate pachi/slot/push counters');
    rareExchangeChecks += exchanges.length;

    assert.equal(PCP.slim(s).casino.prizes,totalSpent);
  }
  // =========================================================================
  // PART 4: 神秘奖励连续局 (Continuous Mystery Streaks & Region Progress)
  // =========================================================================
  {
    // 4a. 500 consecutive En() mystery draws match PCP.prizePreview221 across progressive open states
    const s = setupState({ unlocked: 101, openRegions: REG_KEYS, casino: { bonus: 0, balls: 0, free: 0, shotN: 0, got: [], n: { paid: 0, balls: 0, mys: 0, items: {} } } });
    const seenItems = new Set();
    for (let step = 0; step < 500; step++) {
      if (step % 12 === 0) {
        const preview = PCP.prizePreview221(PCP.slim(s), 'pachi');
        assert.equal(preview.length, 12);
        for (let k = 0; k < 12 && step + k < 500; k++) {
          const got = CS.hitMystery();
          assert.equal(got.seq, preview[k].seq, `mystery seq at ${step + k}`);
          assert.equal(got.item, preview[k].item, `mystery item at ${step + k}`);
          seenItems.add(got.item);
          mysteryChecks++;
        }
      }
    }
    assert(seenItems.has('rare-candy'), '500 consecutive draws should include rare-candy');
    assert(seenItems.has('belue-berry') && seenItems.has('starf-berry'), 'should include rare berries');
    assert(seenItems.has('fire-stone') || seenItems.has('shiny-stone'), 'should include evo stones');

    // 4b. Verify all unlocked chapters 0..101 when regions up to unlocked ARE open in travel.to
    for (let u = 0; u <= 101; u++) {
      const openIdx = u >= 84 ? 6 : u >= 66 ? 5 : u >= 48 ? 4 : u >= 31 ? 3 : u >= 14 ? 2 : 1;
      const su = setupState({ unlocked: u, openRegions: REG_KEYS.slice(0, openIdx), casino: { n: { mys: 0, paid: 0, items: {} }, shotN: 0, got: [] } });
      const pred = PCP.prizePreview221(PCP.slim(su), 'pachi');
      for (let k = 0; k < pred.length; k++) {
        const got = CS.hitMystery();
        assert.equal(got.item, pred[k].item, `open-region mystery mismatch at unlocked=${u} seq=${k}`);
      }
      mysteryChecks++;
    }

    // 4c. Interleaved continuous session: paid buy + free/paid launches + misses + cash + mid rare + mystery hits
    const sMix = setupState({ unlocked: 50, openRegions: ['kanto', 'johto', 'hoenn', 'sinnoh'], coins: 50000, casino: { bonus: 0, balls: 0, free: 10, shotN: 100, stage: 0, gauge: 0, got: [], n: { paid: 0, balls: 0, mys: 20, items: {} } } });
    let expectedMys = 20, expectedShot = 100;
    for (let r = 0; r < 25; r++) {
      const isFree = r % 3 === 0;
      if (!isFree) CS.buyPaidBalls(1);
      const b = CS.launchBall(isFree);
      expectedShot++;
      assert.equal(b.n, expectedShot);
      CS.consumeBall(b);
      if (r % 4 === 0) {
        const prev = PCP.prizePreview221(PCP.slim(sMix), 'pachi')[0];
        const hit = CS.hitMystery();
        assert.equal(hit.seq, expectedMys);
        assert.equal(hit.item, prev.item);
        expectedMys++;
      } else if (r % 4 === 1) {
        CS.landPocket('rare');
      } else if (r % 4 === 2) {
        CS.landPocket('money', 2500);
      } else {
        CS.landPocket('miss');
      }
      assert.equal(sMix.casino.n.mys, expectedMys);
      assert.equal(sMix.casino.shotN, expectedShot);
      mysteryChecks++;
    }
  }

  for (const [i,u] of [14,31,48,66,84].entries()) {
    for (const openRegions of [REG_KEYS.slice(0,i+1),REG_KEYS.slice(0,i+2)]) {
      const save=setupState({unlocked:u,openRegions,casino:{n:{mys:0,balls:0,paid:0,items:{}}}});
      for(let j=0;j<42;j++) {
        const snap=PCP.slim(save),rows=PCP.prizePreview221(snap,'pachi');
        const compare=SRC_SLOT_PLANNER.predictNextMysteryPrizes(snap,12);
        assert.equal(rows.length,12);
        for(const [k,row] of rows.entries()){
          const r=CS.hitMystery();
          assert.equal(row.item,r.item,'at '+[u,openRegions.length,j,k]);
          assert.equal(compare[k].item,r.item);
          assert.equal(row.seq,r.seq);
          mysteryChecks++;
        }
      }
    }
  }
  let flights=0;
  for(let i=0;i<100;i++) {
    const save=setupState({casino:{shotN:12*i,free:6,balls:6,n:{mys:i,paid:30,balls:6,items:{}}}});
    for(let j=0;j<12;j++) {
      const ball=CS.launchBall(j%2===0);
      if(j%5===1)CS.consumeBall(ball);
    }
    const snap=PCP.slim(save),rows=PCP.prizePreview221(snap,'pachi'),shots=PCP.pachiRecovery446(snap);
    const actual=CS.recoverFly();
    assert.equal(shots.length,actual.length);
    for(const [j,ball] of actual.entries()){
      assert.deepEqual(shots[j],{n:ball.n,free:ball.free,inFlight:true,name:ball.outcome});
      if(ball.mysSeq!=null)assert.equal(rows[ball.mysSeq-i].item,ball.item);
      flights++;
    }
    assert.equal(snap.casino.mys,i);
  }
  console.log('PASS 0.6.32 game data and synthetic machine replay',sha.slice(0,12),{freeChecks,paidChecks,rareExchangeChecks,mysteryChecks,flights});
})().catch(err=>{console.error(err);process.exitCode=1});
