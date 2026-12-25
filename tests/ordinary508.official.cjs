'use strict';
// Offline QA against public 0.6.32 dist/public478-app.js for ordinaryPlan506 (#79/90).
// No network, accounts, private saves, or mutations to tracked files.
// Covers candidate targets, ball throwing, candy conversion, forms, time periods, and special evolutions
// without repeating the 2016 Kanto/All matrix already verified in tests/capture505.official.cjs.
const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.resolve(__dirname, '..');
const readDisk = rel => fs.readFileSync(path.join(ROOT, rel), 'utf8');

function loadOfficial0632() {
  const name=process.env.PCP_PUBLIC508||'public478-app.js';
  const hashes={'public478-app.js':'a209244c0ee7265284ae49e44d7bfd1a301a923fc2432ec23890ff89291ccbf5',
    'public509-app.js':'84d26a2ecc717f1928f64b7470f8b66652a7e8346cae6fb7f8c07fb768cbfe40'};
  assert.ok(Object.hasOwn(hashes,name));
  const appSrc=readDisk('dist/'+name);
  assert.equal(
    crypto.createHash('sha256').update(appSrc).digest('hex'),
    hashes[name],name+' 0.6.32 sha256 mismatch'
  );
  const sfxCut = appSrc.indexOf(',a.Sfx=new Proxy');
  assert.ok(sfxCut > 0, 'public478-app.js headless cut marker not found');
  const noop = () => {};
  const win = {
    document: { documentElement: {}, addEventListener: noop, querySelector: () => null, querySelectorAll: () => [] },
    location: { hostname: 'localhost', search: '' },
    navigator: { language: 'fr' },
    localStorage: { getItem: () => null, setItem: noop, removeItem: noop },
    LANG_PICK: { pref: 'fr', lang: 'fr', LANGS: ['fr'] },
    fetch: () => new Promise(noop),
    performance: { now: () => Date.now() },
    setTimeout: () => 1, clearTimeout: noop,
    setInterval: () => 1, clearInterval: noop,
    requestAnimationFrame: () => 1, cancelAnimationFrame: noop,
    addEventListener: noop, removeEventListener: noop, dispatchEvent: noop,
    CustomEvent: function (t, o) { this.type = t; this.detail = o && o.detail; },
    Node: function () {},
    AbortController, crypto, structuredClone, atob, btoa, TextEncoder, TextDecoder, URL, URLSearchParams, Intl,
    console: { log: noop, warn: noop, error: noop, info: noop }
  };
  win.window = win;
  win.self = win;
  win.globalThis = win;
  const ctx = vm.createContext(win);
  const patched = appSrc.slice(0, sfxCut)
    .replace(
      'function Kn(l){return{mon:l,level:l.level}}',
      'globalThis.e4={Ra,wo:'+(name==='public509-app.js'?'vo':'wo')+',$o,H,ee,Ae,ls};function Kn(l){return{mon:l,level:l.level}}'
    )
    .replace(
      '(){const Q=t.now()+V;return Be?Math.max(Q,G):Q<G?(V+=G-Q,G):G=Q}',
      '(){if(globalThis.__SIM_NOW!=null)return globalThis.__SIM_NOW;const Q=t.now()+V;return Be?Math.max(Q,G):Q<G?(V+=G-Q,G):G=Q}'
    );
  assert(patched.includes('globalThis.__SIM_NOW!=null')&&patched.includes('globalThis.e4='),'missing public test hooks');
  vm.runInContext(patched + ';globalThis.__APP=a})();', ctx);
  return {
    APP: win.__APP,
    e4: win.e4,
    g: win.__APP.Game,
    win,
    vmMath: vm.runInContext('Math', ctx),
    setNow(t) {
      win.__SIM_NOW = t;
      win.__APP.Game.setClock(t);
      assert.equal(win.__APP.Game.time(),t,'sandbox clock');
    }
  };
}

const OFF = loadOfficial0632();
const { APP, e4, g, vmMath, setNow } = OFF;

global.self = global;
require(path.join(ROOT, 'chrome/core.js'));
const P = global.PCP;
const W = JSON.parse(readDisk('chrome/data/wild.json'));
const SP = JSON.parse(readDisk('chrome/data/species.json'));
const wx = JSON.parse(readDisk('chrome/data/wx.json'));
const cap = JSON.parse(readDisk('chrome/data/capture.json'));
const ALL_REGIONS = ['kanto', 'johto', 'hoenn', 'sinnoh', 'unova', 'kalos'];

function openRegions(regs) {
  for (const r of APP.STORY.REGIONS) if (r.key) r.open = regs.includes(r.key);
}

function makeState({ id = 'ord507', since = 9, wildN = 32000, unlocked = 101, regs = ALL_REGIONS, capture = { on: true, target: 'new', shiny: true }, mons = [], dex = {}, gifts = {}, buffs = {} } = {}) {
  openRegions(regs);
  const st = g.freshState();
  st.trainer = { since, id };
  st.wildN = wildN;
  st.travel = { to: regs.slice() };
  st.mons = mons;
  st.dex = dex;
  st.buffs = buffs;
  st._init = { unlocked, capture, gifts };
  return st;
}

function inSandbox(st, now, fn) {
  let out;
  g.sandbox(st, () => {
    setNow(now);
    APP.Adventure.ensure();
    if (st._init) {
      st.adv.unlocked = st._init.unlocked;
      st.adv.capture = { ...st._init.capture };
      st.adv.gifts = { ...st._init.gifts };
    }
    out = fn();
  });
  return out;
}

test('1. Data, female forms, and special evolutions: wildStages vs official 0.6.32 H()', () => {
  const dexIds = Object.keys(g.DEX).map(Number);
  assert.equal(dexIds.length, 910);
  assert.equal(Object.keys(SP.sp).length, 910);
  for (const id of dexIds) {
    assert.ok(SP.sp[id], `species.sp missing DEX id ${id}`);
    const d = g.DEX[id];
    const offLeg = !!(d.legendary || d.mythical);
    const offRate = offLeg ? APP.CONFIG.LEGENDARY_CAPTURE_RATE : d.captureRate * APP.CONFIG.CAPTURE_BONUS;
    const row = cap[id] || cap[SP.sp[id]?.b];
    const pcpRate = row?.[1] ? 3 : row?.[0] * 0.6;
    assert.ok(Math.abs(offRate - pcpRate) < 1e-9 && offLeg === !!row?.[1], `capture.json mismatch on ${id}`);
  }

  const officialFemales = Object.fromEntries(APP.FORMS.LIST.filter(f => f.female).map(f => [f.base, f.id]));
  assert.deepEqual(W.female, officialFemales);

  // Full 910 species x 6 regions x 11 levels = 60,060 stage-chain parity checks against official H().
  const regRepCh = {};
  APP.STORY.CHAPTERS.forEach((_, i) => {
    const rk = APP.STORY.regionOf(i)?.key;
    if (rk && !(rk in regRepCh)) regRepCh[rk] = i;
  });
  const levels = [1, 10, 16, 20, 25, 30, 36, 40, 50, 70, 100];
  let checked = 0;
  for (const [reg, ch] of Object.entries(regRepCh)) {
    for (const id of dexIds) {
      for (const lv of levels) {
        const offChain = Array.from(e4.H(id, lv, ch));
        const pcpChain = P.wildStages(W, id, lv, reg).map(x => x.id);
        assert.deepEqual(pcpChain, offChain, `wildStages mismatch reg=${reg} id=${id} lv=${lv}`);
        checked++;
      }
    }
  }
  assert.equal(checked, 60060);

  // Confirm special evolutions in official wild ee(): H() ignores TIME/FLIP/party/weather,
  // picks only first branch on branching level evos, and uses Math.random() for stage choice.
  const now = new Date('2026-12-25T14:15:00').getTime();
  const st = makeState({ id: 'spevo507' });
  inSandbox(st, now, () => {
    APP.DAYTIME.force('day');
    APP.WEATHER.force('clear');
    const origRand = vmMath.random;
    try {
      const cases = [
        [705, 55, 94, 706], // weather=rain ignored in wild H()
        [686, 35, 90, 687], // FLIP_EVOLUTIONS ignored in wild H()
        [674, 35, 86, 675], // TIME_EVOLUTIONS=night ignored in wild H()
        [588, 55, 94, 589], // party=616 ignored in wild H()
        [616, 55, 94, 617], // party=588 ignored in wild H()
        [412, 25, 86, 413], // branching 413/414 -> wild H() picks 413 only
        [265, 8, 31, 266],  // branching 266/268 (lv 8 < Beautifly 10) -> wild H() picks 266 only
        [677, 30, 86, 678], // branching 678/67801 -> wild H() picks 678 only
      ];
      for (const [pre, lv, ch, evo] of cases) {
        assert.deepEqual(Array.from(e4.H(pre, lv, ch)), [pre, evo]);
        vmMath.random = () => 0.01;
        assert.equal(e4.ee(pre, lv, ch), pre);
        vmMath.random = () => 0.99;
        assert.equal(e4.ee(pre, lv, ch), evo);
      }
    } finally {
      vmMath.random = origRand;
      APP.DAYTIME.force(null);
      APP.WEATHER.force(null);
    }
  });
  console.log('PASS #1: DEX/capture=910, female=4, wildStages vs H()=60060/60060, special wild ee()=8/8');
});

test('2. Candy conversion & ball gates (non-2016): mixed forms, special evos, fuzz, link/pension/under/trades', () => {
  const now = new Date('2026-12-25T14:15:00').getTime();
  const formGroups = [
    [201, 20101, 20102, 20126, 20127],
    [412, 41201, 41202, 413, 41301, 41302, 414],
    [422, 42201, 423, 42301],
    [420, 421, 42101],
    [550, 55001],
    [585, 58501, 58502, 58503, 586, 58601, 58602, 58603],
    [592, 59201, 593, 59301],
    [519, 520, 521, 52101],
    [667, 668, 66801],
    [677, 678, 67801],
    [664, 665, 666, 66603, 66616, 66612],
    [669, 66901, 670, 67001, 671, 67101],
    [710, 71001, 71002, 71003, 711, 71101, 71102, 71103],
    [479, 47901, 47902, 47903, 47904, 47905],
    [290, 291, 292],
    [265, 266, 267, 268, 269],
    [236, 106, 107, 237],
    [133, 134, 135, 136, 196, 197, 470, 471, 700],
    [280, 281, 282, 475, 72821, 74751],
    [361, 362, 478],
    [674, 675, 686, 687, 696, 697, 698, 699, 704, 705, 706, 588, 589, 616, 617, 458, 226],
    [676, 67601, 67602],
    [172, 17201, 25, 26],
  ].map(ids => ids.filter(i => g.DEX[i]));

  let formChecked = 0;
  const st = makeState({ id: 'fam507' });
  inSandbox(st, now, () => {
    for (const validIds of formGroups) {
      for (const target of ['new', 'missing', 'all']) {
        for (const keepOn of [false, true]) {
          const cfgs = [
            [],
            [validIds[0]],
            [validIds[0], validIds[0]],
            validIds,
            [validIds[0], validIds.at(-1), validIds.at(-1)],
            [{ id: validIds[0], shiny: true }],
          ];
          for (const cfg of cfgs) {
            st.adv.capture = { on: true, target, shiny: true };
            st.mons = cfg.map((x, k) => typeof x === 'number'
              ? { uid: 'm' + k, id: x, shiny: false, reg: 'kanto', level: 25 }
              : { uid: 'm' + k, id: x.id, shiny: !!x.shiny, reg: 'kanto', level: 25 });
            st.keepDup = keepOn ? Object.fromEntries(validIds.map(i => [g.famRoot(i), true])) : {};
            const shot = P.wildCatcher505(P.slim(st), W, SP, cap);
            for (const id of validIds) {
              const m = { id, level: 25, shiny: false };
              const expected = g.isDup(m, null) || g.overRoom(m, null) ? 'candy' : !e4.$o(m) ? 'target' : 'throw';
              const out = shot(id, 17, now, 'kanto', false);
              const got = out.why === 'random' || out.why === 'hit' || out.why === 'escape' ? 'throw' : out.why;
              assert.equal(got, expected, JSON.stringify({ id, target, keepOn, expected, got }));
              formChecked++;
            }
          }
        }
      }
    }
  });

  // Deterministic fuzz across 1..6 open regions, baby roots, megas, branching evos, mixed shiny/normal
  const fuzzFams = [
    [1, 2, 3, 70031], [4, 5, 6, 70061, 70062], [172, 17201, 25, 26], [440, 113, 242],
    [133, 134, 135, 136, 196, 197, 470, 471, 700], [412, 41201, 41202, 413, 41301, 41302, 414],
    [290, 291, 292], [280, 281, 282, 475, 72821, 74751], [132], [489, 490],
    [664, 665, 666, 66603, 66616], [592, 59201, 593, 59301], [710, 71001, 71002, 71003, 711, 71101, 71102, 71103]
  ].map(f => f.filter(i => g.DEX[i]));
  let seed = 12345;
  const rng = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
  let fuzzChecked = 0;
  const stF = makeState({ id: 'fuzz507' });
  inSandbox(stF, now, () => {
    for (let trial = 0; trial < 300; trial++) {
      const regs = ALL_REGIONS.slice(0, 1 + Math.floor(rng() * 6));
      openRegions(regs);
      stF.travel = { to: regs };
      stF.adv.capture = { on: true, target: ['new', 'missing', 'all'][trial % 3], shiny: rng() < 0.7 };
      const fam = fuzzFams[trial % fuzzFams.length];
      stF.keepDup = rng() < 0.5 ? { [g.famRoot(fam[0])]: true } : {};
      const mons = [];
      let uid = 0;
      for (const id of fam) {
        for (let k = Math.floor(rng() * 3); k > 0; k--) {
          mons.push({ uid: 'f' + (uid++), id, shiny: rng() < 0.25, reg: 'kanto', level: 25 });
        }
      }
      stF.mons = mons;
      const shot = P.wildCatcher505(P.slim(stF), W, SP, cap);
      for (const id of fam) {
        const m = { id, level: 25, shiny: false };
        const expected = g.isDup(m, null) || g.overRoom(m, null) ? 'candy' : !e4.$o(m) ? 'target' : 'throw';
        const out = shot(id, 17, now, 'kanto', false);
        const got = out.why === 'random' || out.why === 'hit' || out.why === 'escape' ? 'throw' : out.why;
        assert.equal(got, expected, JSON.stringify({ trial, id, expected, got }));
        fuzzChecked++;
      }
    }
  });

  // S.link two-side + pension + under + tradeOut/worldOuts/mktOut
  let linkChecked = 0;
  const stL = makeState({ id: 'link507' });
  inSandbox(stL, now, () => {
    stL.link = { from: 'kanto', to: 'kalos', side: 'from', stash: { team: [], money: 0, items: {} } };
    stL.mons = [
      { uid: 'k1', id: 10, shiny: false, reg: 'kanto', level: 10 },
      { uid: 'k2', id: 11, shiny: false, reg: 'kanto', level: 12 },
      { uid: 'f1', id: 659, shiny: false, reg: 'kalos', level: 10 },
      { uid: 'f2', id: 660, shiny: false, reg: 'kalos', level: 25 },
      { uid: 'f3', id: 10, shiny: false, reg: 'kalos', level: 10 },
    ];
    stL.pension = { mons: [{ mon: { uid: 'p1', id: 12, shiny: false, reg: 'kanto', level: 15 } }] };
    stL.under = { slots: [{ mons: [{ uid: 'u1', id: 659, shiny: false, reg: 'kalos', level: 15 }] }] };
    stL.tradeOut = { mon: { uid: 't1', id: 16, shiny: false, reg: 'kanto', level: 10 } };
    stL.worldOuts = [{ mon: { uid: 't2', id: 17, shiny: false, reg: 'kanto', level: 20 } }];
    stL.mktOut = [{ mon: { uid: 't3', id: 18, shiny: false, reg: 'kanto', level: 36 } }];
    const shot = P.wildCatcher505(P.slim(stL), W, SP, cap);
    for (const [reg, ch] of [['kanto', 0], ['kalos', 84]]) {
      stL.adv.chapter = ch;
      for (const id of [10, 11, 12, 16, 17, 18, 659, 660]) {
        const m = { id, level: 25, shiny: false };
        const expected = g.isDup(m, null) || g.overRoom(m, null) ? 'candy' : !e4.$o(m) ? 'target' : 'throw';
        const out = shot(id, 17, now, reg, false);
        const got = out.why === 'random' || out.why === 'hit' || out.why === 'escape' ? 'throw' : out.why;
        assert.equal(got, expected, JSON.stringify({ reg, id, expected, got }));
        linkChecked++;
      }
    }
  });
  console.log(`PASS #2: form/special-evo gates=${formChecked}, fuzz=${fuzzChecked}, link+pension+under+trades=${linkChecked} (0 diffs)`);
});

test('3. End-to-end ordinaryPlan506 berry pools & capture odds vs live Adventure.tick()', () => {
  const now = new Date('2026-12-25T14:15:00').getTime();
  const st = makeState({ id: 'berry507' });
  const berrySets = [
    ['none', {}],
    ['golden-razz', { capture: { key: 'golden-razz-berry', until: now + 3600000 } }],
    ['razz+enigma+nanab', {
      capture: { key: 'razz-berry', until: now + 3600000 },
      dex: { key: 'enigma-berry', until: now + 3600000 },
      rare: { key: 'nanab-berry', until: now + 3600000 }
    }],
    ['cheri', { rare: { key: 'cheri-berry', until: now + 3600000 } }],
    ['bluk', { rare: { key: 'bluk-berry', until: now + 3600000 } }],
  ];
  let total = 0;
  inSandbox(st, now, () => {
    const origRand = vmMath.random;
    for (const [label, buffs] of berrySets) {
      st.buffs = structuredClone(buffs);
      st.dex = { 16: { caught: 1, regs: { kanto: 1 }, n: 1 } };
      st.mons = [{ uid: 'lead1', id: 150, level: 100, shiny: false, reg: 'kanto', hp: 400 }];
      st.team = ['lead1'];
      st.wildN = 32000;
      const plan = P.ordinaryPlan506(P.slim(st), W, SP, wx, cap, { items: [] }, { now, mode: 'new', rows: 20 });
      assert.equal(plan.rows.length, 20, `expected 20 rows for berry=${label}`);
      for (const row of plan.rows) {
        const wch = W.ch.find(c => c.i === row.ci);
        // Isolate normal routes from optional weather phenomena and roamers.
        vmMath.random=()=>0.99;
        e4.ls(row.ci);
        vmMath.random=origRand;
        const idx = st.adv.nodes.findIndex((n, ni) =>
          n.type === 'wild' && n.name === row.nm && !n.roamer && !n.phenom &&
          P.wildRouteAt(wch, st.adv.nodes, ni) === wch.routes[row.part - 1]
        );
        assert.ok(idx >= 0, `node not found for ${row.ci} ${row.nm}`);
        const spawned = new Set();
        for (const rv of [0.001, 0.72, 0.999]) {
          st.wildN = row.at;
          st.adv.node = idx;
          st.adv.battle = null;
          vmMath.random = () => rv;
          APP.Adventure.tick();
          const foe = st.adv.battle?.enemies?.[0];
          if (foe) spawned.add(foe.id);
        }
        vmMath.random = origRand;
        assert.ok(spawned.has(row.formId), `berry=${label} ci=${row.ci} ${row.nm} at=${row.at} formId=${row.formId} not in spawned=${[...spawned]}`);
        const offOdds = e4.wo({ mon: { id: row.formId, level: 20, shiny: false }, level: 20 });
        assert.ok(Math.abs(offOdds - row.odds) < 1e-9, `berry=${label} odds mismatch ${row.odds} vs ${offOdds}`);
        total++;
      }
    }
  });
  console.log(`PASS #3: live Adventure.tick() berry matrix=${total}/${total} (species & capture prob match)`);
});

test('4. Ball throw RNG & receipt: official Ra() uses Math.random() for ordinary wilds and omits mon.wk', () => {
  const now = new Date('2026-12-25T14:15:00').getTime();
  const st = makeState({ id: 'ord507' });
  inSandbox(st, now, () => {
    st.mons = [{ uid: 'lead1', id: 150, level: 100, shiny: false, reg: 'kanto', hp: 400 }];
    st.team = ['lead1'];
    const plan = P.ordinaryPlan506(P.slim(st), W, SP, wx, cap, { items: [] }, { now, mode: 'new', rows: 5 });
    const row = plan.rows[0];
    const booking=P.wildLockQueueAdd({items:[]},row,W,P.slim(st),{now});
    assert(booking.added);
    assert.ok(row, 'expected an ordinary candidate');

    st.wildN = row.at;
    e4.ls(row.ci);
    const idx = st.adv.nodes.findIndex(n => n.type === 'wild' && n.name === row.nm && !n.roamer && !n.phenom);
    st.adv.node = idx;
    st.adv.battle = null;
    APP.Adventure.tick();
    const foe = st.adv.battle.enemies[0];

    const live=P.slim(st),options={now,capture:cap};
    const obs=P.wildLockQueueReconcile(booking.queue,live,W,SP,options);
    assert.equal(obs.rec.status,'encountered');
    assert.equal(obs.active.seenShakes,null);
    assert.ok(obs.active.seenTag508);
    const origRand = vmMath.random;
    vmMath.random = () => 0.99;
    const capHighRand = e4.Ra(foe);
    vmMath.random = () => 0.01;
    const capLowRand = e4.Ra(foe);
    vmMath.random = origRand;

    const caught = st.mons.find(m => m.id === foe.id && m.uid !== 'lead1');
    assert.equal(foe.wk,undefined);assert.equal(caught.wk,undefined);
    assert.equal(foe.uid,caught.uid);
    st.adv.battle=null;
    const saved=P.slim(st),rec=P.ordinaryRecord506(saved,row.at,obs.active);
    const win=P.wildLockQueueReconcile(JSON.parse(JSON.stringify(obs.queue)),saved,W,SP,options);
    assert.equal(win.settled[0].rec.outcome,'caught');
    assert.match(win.notice.msg,/图鉴已收录/);
    const swap={...saved,mons:saved.mons.map(m=>({...m,u:m.u+'-other'}))};
    assert.equal(P.ordinaryRecord506(swap,row.at,obs.active),null);

    // Also prove an ordinal rejected by wildcatch (shakes < 4) still catches when Math.random()=0.01
    const R = P.mkRoll(W.key, 9, 'ord507');
    let failAt = row.at + 1;
    while (P.wildShakes505(R, failAt, 0.6) === 4) failAt++;
    st.wildN = failAt;
    st.mons = [{ uid: 'lead1', id: 150, level: 100, shiny: false, reg: 'kanto', hp: 400 }];
    st.dex = {};
    e4.ls(0);
    st.adv.node = st.adv.nodes.findIndex(n => n.type === 'wild' && n.name === 'Route 1');
    st.adv.battle = null;
    APP.Adventure.tick();
    const foe2 = st.adv.battle.enemies[0];
    vmMath.random = () => 0.01;
    const capFailAt = e4.Ra(foe2);
    vmMath.random = origRand;

    assert.equal(capHighRand.success,false);
    assert.equal(capLowRand.success,true);assert.equal(capFailAt.success,true);
    const eligible=P.wildCatcher505(live,W,SP,cap);
    for(const [id,at] of [[foe.id,row.at],[foe2.id,failAt]]){
      const r=eligible(id,at,now,'kanto',false);
      assert.equal(r.ok,true);assert.equal(r.why,'random');assert.equal(r.shakes,null);
    }
    assert.ok(rec && rec.i === foe.id, `COUNTEREXAMPLE(receipt): official Ra() stores ordinary mon with wk=${caught?.wk}, ordinaryRecord506 returned ${rec}`);
  });
});

test('5. Forms: Vivillon 666 resolves from vivz or local timezone', () => {
  const now = new Date('2026-12-25T14:15:00').getTime();
  const st = makeState({ id: 'viv507' });
  inSandbox(st, now, () => {
    st.vivz = { z: 'cn', at: Date.now() };
    const cnPlan = P.ordinaryPlan506(P.slim(st), W, SP, wx, cap, { items: [] }, { now, mode: 'new', reg: 'kalos', query: '66603', limit: 1000, rows: 3 });
    if (cnPlan.rows[0]) {
      assert.equal(cnPlan.rows[0].formId, APP.FORMS.vivillonHere(666, cnPlan.rows[0].at));
    }

    delete st.vivz;
    const plan = P.ordinaryPlan506(P.slim(st), W, SP, wx, cap, { items: [] }, { now, mode: 'new', reg: 'kalos', query: '666', limit: 1000, rows: 3 });
    assert.ok(plan.rows.length > 0, 'expected Vivillon candidate with vivz unset');
    const row = plan.rows[0];
    const officialId = APP.FORMS.vivillonHere(666, row.at);
    const officialZone = APP.FORMS.vivillonZone();
    if (officialZone !== 'eu') {
      assert.equal(
        row.formId, officialId,
        `COUNTEREXAMPLE(vivillon): with vivz unset (zone=${officialZone}), ordinaryPlan506 returned bare formId=${row.formId} at ci=${row.ci} ${row.nm} at=${row.at}, ` +
        `while official FORMS.vivillonHere(666, ${row.at})=${officialId}`
      );
    }
  });
});

test('6. Forms & daily spots: Sinnoh honey-tree sun pools miss Cherrim Sunshine (42101)', () => {
  const tSun = new Date('2027-01-03T14:15:00').getTime();
  const st = makeState({ id: 'cherrim507' });
  inSandbox(st, tSun, () => {
    const honeySpot = APP.CONFIG.DAILY_SPOTS.find(s => s.honey);
    const missingRoutes = [];
    for (const wch of W.ch) {
      if (wch.reg !== 'sinnoh') continue;
      for (const wr of wch.routes) {
        if (!honeySpot.zones.includes(wr.nm)) continue;
        if (!(wr.pools || []).some(p => p.some(r => r[0] === 42101))) missingRoutes.push(`${wch.i}:${wr.nm}`);
      }
    }
    const ch49 = APP.STORY.CHAPTERS[49];
    const r205 = ch49.steps.find(s => s.name === 'Route 205 (sud)');
    const node205 = { ...r205, ch: 49, type: 'wild', lv: r205.lv || [15, 18] };
    const offHas42101 = e4.Ae(node205, 49).some(x => x.id === 42101);
    const wr205 = W.ch.find(c => c.i === 49).routes.find(r => r.nm === 'Route 205 (sud)');
    const pcpHas42101 = P.wildPoolOf(wr205, P.wildPhaseAt(tSun), 'sun', 'sinnoh', tSun, null, {}, W).some(x => x.id === 42101);
    assert.equal(
      pcpHas42101, offHas42101,
      `COUNTEREXAMPLE(cherrim-42101): 2027-01-03 14:15 sun ci=49 Route 205 (sud) official pool has 42101=${offHas42101}, ` +
      `wild.json/wildPoolOf has 42101=${pcpHas42101} (missing on ${missingRoutes.length}/${honeySpot.zones.length} Sinnoh honey-tree routes)`
    );
  });
});

test('7. Time & weather: Safari des Amis night/day zero-kill (Ko) leaks 72/144 weather pools', () => {
  const tMid = Date.UTC(2026, 11, 25, 12, 0, 0);
  const st = makeState({ id: 'saf507' });
  const safariDiffs = [];
  inSandbox(st, tMid, () => {
    try {
      const wrSaf = W.ch.find(c => c.i === 101).routes.find(r => r.nm === 'Safari des Amis');
      const orSaf = APP.STORY.CHAPTERS[101].steps.find(s => s.name === 'Safari des Amis');
      const nodeSaf = { ...orSaf, ch: 101, type: 'wild', lv: orSaf.lv || [65, 70] };
      st.adv.chapter = 101;
      for (let d = 0; d < 18; d++) {
        const t = Date.UTC(2026, 11, 25 + d, 12, 0, 0);
        setNow(t);
        const typ = APP.Adventure.safariType();
        for (const phase of ['day', 'night']) {
          for (const wForce of ['clear', 'rain', 'storm', 'sun']) {
            APP.DAYTIME.force(phase);
            APP.WEATHER.force(wForce);
            const offSky = APP.WEATHER.current(nodeSaf) || null;
            const offIds = e4.Ae(nodeSaf, 101).map(x => x.id).sort((a, b) => a - b);
            const pcpIds = P.wildPoolOf(wrSaf, phase, offSky, 'kalos', t, null, {}, W).map(x => x.id).sort((a, b) => a - b);
            if (JSON.stringify(offIds) !== JSON.stringify(pcpIds)) {
              safariDiffs.push({ typ, phase, sky: offSky, onlyPcp: pcpIds.filter(x => !offIds.includes(x)) });
            }
          }
        }
      }
    } finally {
      APP.DAYTIME.force(null);
      APP.WEATHER.force(null);
    }
  });
  assert.equal(
    safariDiffs.length, 0,
    `COUNTEREXAMPLE(safari-Ko): ${safariDiffs.length}/144 Safari type×phase×weather combos differ (first=${JSON.stringify(safariDiffs[0])})`
  );
});

test('8. First chapter at 23:15 is still daytime until chapter 1 unlocks', () => {
  const tNight = new Date('2026-12-25T23:15:00').getTime();
  const stCh0 = makeState({ id: 'ch0night', unlocked: 0, regs: ['kanto'] });
  let offPhase, planRows, offPool;
  inSandbox(stCh0, tNight, () => {
    stCh0.adv.chapter = 0;
    offPhase = APP.DAYTIME.phase().key;
    planRows = P.ordinaryPlan506(P.slim(stCh0), W, SP, wx, cap, { items: [] }, { now: tNight, mode: 'new', query: '43', limit: 300, rows: 3 }).rows;
    const r2 = APP.STORY.CHAPTERS[0].steps.find(s => s.name === 'Route 2');
    offPool = e4.Ae({ ...r2, ch: 0, type: 'wild', lv: r2.lv || [3, 5] }, 0).map(x => x.id);
  });
  assert.equal(
    planRows.length, 0,
    `COUNTEREXAMPLE(ch0-daylock): unlocked=0 at 23:15 official DAYTIME.phase()=${offPhase}, Route 2 pool=${JSON.stringify(offPool)}, ` +
    `yet ordinaryPlan506 recommended Oddish(43) at ci=${planRows[0]?.ci} ${planRows[0]?.nm} at=${planRows[0]?.at} phase=${planRows[0]?.phase}`
  );
});

test('9. Weather: respect Kalos progression and indoor maps', () => {
  const tRaid = new Date('2026-12-25T09:15:00').getTime();
  const st = makeState({ id: 'wx507', unlocked: 90 });
  let r120OffSky, r120PcpSky, ecumeOffIndoor, ecumePcpSky;
  inSandbox(st, tRaid, () => {
    const r120 = APP.STORY.CHAPTERS[37].steps.find(s => s.name === 'Route 120');
    const wr120 = W.ch.find(c => c.i === 37).routes.find(r => r.nm === 'Route 120');
    r120OffSky = APP.WEATHER.current({ ...r120, ch: 37, type: 'wild' }) || null;
    r120PcpSky = P.wildSky(37, wr120.nm, wr120.indoor, tRaid, P.slim(st).roam, wx);

    const rE = APP.STORY.CHAPTERS[6].steps.find(s => s.name === 'Îles Écume');
    const wrE = W.ch.find(c => c.i === 6).routes.find(r => r.nm === 'Îles Écume');
    ecumeOffIndoor = APP.DAYTIME.indoorNode({ ...rE, ch: 6, type: 'wild' });
    ecumePcpSky = P.wildSky(6, wrE.nm, wrE.indoor, new Date('2026-12-25T14:15:00').getTime(), null, wx);
  });
  assert.equal(
    r120PcpSky, r120OffSky,
    `COUNTEREXAMPLE(raidSky): 2026-12-25 09:15 ci=37 Route 120 before Kalos league: official sky=${r120OffSky}, wildSky=${r120PcpSky}; ` +
    `also ci=6 Îles Écume official indoorNode=${ecumeOffIndoor} (sky=null), wildSky=${ecumePcpSky}`
  );
  assert.equal(ecumePcpSky, null);
});

test('10. Candidate gate: veiled Tour Pokémon ghosts without silph-scope flee without capture', () => {
  const now = new Date('2026-12-25T14:15:00').getTime();
  const stV = makeState({ id: 'veil507', unlocked: 4, regs: ['kanto'], gifts: {} });
  let veilRow, veilFoe, veilEvents;
  inSandbox(stV, now, () => {
    stV.mons = [{ uid: 'lead1', id: 150, level: 100, shiny: false, reg: 'kanto', hp: 400 }];
    stV.team = ['lead1'];
    veilRow = P.ordinaryPlan506(P.slim(stV), W, SP, wx, cap, { items: [] }, { now, mode: 'new', query: '92', limit: 200, rows: 3 }).rows[0];
    {
      const route={ci:4,nm:'Tour Pokémon'};
      assert.equal(P.wildCatcher505(P.slim(stV),W,SP,cap)(92,32013,now,'kanto',true,undefined,route).why,'silph');
      stV.adv.gifts['silph-scope']=true;
      const available=P.ordinaryPlan506(P.slim(stV),W,SP,wx,cap,{items:[]},{now,mode:'new',query:'92',limit:200,rows:3}).rows[0];
      assert.equal(available?.ci,4);
      delete stV.adv.gifts['silph-scope'];
      stV.wildN = available.at;
      e4.ls(4);
      stV.adv.node = stV.adv.nodes.findIndex(n => n.type === 'wild' && n.name === 'Tour Pokémon');
      stV.adv.battle = null;
      APP.Adventure.tick();
      veilFoe = stV.adv.battle?.enemies?.[0];
      veilEvents = [];
      for (let k = 0; k < 20 && stV.adv.battle; k++) veilEvents.push(...APP.Adventure.tick().map(e => e.type));
    }
  });
  assert.equal(veilFoe?.veiled,true);assert.ok(veilEvents.includes('fled'));
  assert.equal(
    veilRow, undefined,
    `COUNTEREXAMPLE(veil): without silph-scope, ordinaryPlan506 recommended ci=4 Tour Pokémon Gastly(92) at=${veilRow?.at}, ` +
    `but official battle spawns veiled=${veilFoe?.veiled} and KO events=${JSON.stringify(veilEvents)} (no capture)`
  );
});

test('11. Candidate gate: shiny-only dex entries can still register a normal catch', () => {
  const now = new Date('2026-12-25T14:15:00').getTime();
  const stS = makeState({ id: 'shonly507', unlocked: 8, regs: ['kanto'] });
  let normalCaught19, newRows19, addRows19;
  inSandbox(stS, now, () => {
    g.registerDex(19, true, 'kanto');
    normalCaught19 = g.normalCaught(19);
    const s = P.slim(stS);
    newRows19 = P.ordinaryPlan506(s, W, SP, wx, cap, { items: [] }, { now, mode: 'new', query: '19', limit: 160 }).rows.length;
    addRows19 = P.ordinaryPlan506(s, W, SP, wx, cap, { items: [] }, { now, mode: 'add', query: '19', limit: 160 }).rows.length;
  });
  assert.equal(normalCaught19, false);assert.equal(addRows19,0);
  assert.ok(
    newRows19 > 0,
    `COUNTEREXAMPLE(shiny-only-dex): after shiny-only catch of 19 (dex[19]={caught:1,shiny:1,n:0}), official normalCaught(19)=${normalCaught19}, ` +
    `yet ordinaryPlan506 mode=new returned ${newRows19} rows (mode=add returned ${addRows19})`
  );
});

test('12. Weather table against native routes before and after Kalos league', () => {
  const start = new Date('2026-12-25T00:15:00').getTime();
  const keys=[[0,'Route 1'],[0,'Route 2'],[4,'Route 12-13'],[20,'Lac Colère'],[33,'Route 110'],
    [35,'Route 114'],[37,'Route 120'],[38,'Sommet du Mont Mémoria'],[39,'Route 124'],[55,'Route 216'],[55,'Route 217']];
  let verified=0;
  for(const unlocked of [90,101]){
    const st=makeState({id:'weather508',unlocked});
    inSandbox(st,start,()=>{
      const {roam}=P.slim(st);
      for(let h=0;h<96;h++){
        const time=start+h*3600000;
        setNow(time);
        for(const [ch,nm] of keys){
          const step=APP.STORY.CHAPTERS[ch].steps.find(r=>r.name===nm&&r.kind==='route');
          const rt=W.ch.find(c=>c.i===ch).routes.find(r=>r.nm===nm);
          assert.ok(step&&rt,'missing '+ch+' '+nm);
          const expected=APP.WEATHER.current({...step,type:'wild',ch})||null;
          assert.equal(P.wildSky(ch,nm,rt.indoor,time,roam,wx),expected,JSON.stringify({unlocked,ch,nm,h,expected}));
          verified++;
        }
      }
    });
  }
  assert.equal(verified,2112);
});

test('13. Compressed dex, base forms and partially collected ordinary entries',()=>{
  const dex={19:[1,0,1,1,0],25:[0,0,1,null,1],421:[1,0,1,1,1]};
  const state={fmt:2,mz:{m:[],dx:1,r:['kanto']},dex,adv:{unlocked:101}};
  assert.deepEqual(P.slim(state).dexNormal,[25,421]);
  assert.deepEqual(P.lockSnapshot(state).dexNormal,[25,421]);
  assert.deepEqual(P.lockSnapshot(state,P.lockSnapshot(state)).dexNormal,[25,421]);
  const now=Date.now(),st=makeState({id:'verify508'});
  inSandbox(st,now,()=>{
    for(const id of [19,25,201,421])g.registerDex(id,id===19,'kanto');
    const snap=P.slim(st);
    for(const id of Object.keys(SP.sp).map(Number))
      assert.equal(!!P.normalCaught508(snap,id,SP),g.normalCaught(id),'normal dex '+id);
  });
});
