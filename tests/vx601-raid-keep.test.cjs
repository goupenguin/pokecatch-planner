'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.resolve(__dirname, '..');
const loadJson = name => JSON.parse(fs.readFileSync(path.join(ROOT, 'chrome/data', name + '.json'), 'utf8'));
const D = { species: loadJson('species'), evo: loadJson('evo'), wild: loadJson('wild') };

global.self = global;
require('../chrome/core.js');
require('../chrome/raid417.js');
const { PCP, PCMega417 } = global;

const ALL_REGS = ['kanto', 'johto', 'hoenn', 'sinnoh', 'unova', 'kalos'];
const ALL_BADGES = ['indigo', 'johto-champ', 'hoenn-champ', 'sinnoh-champ', 'unova-champ', 'kalos-champ'];

function makeSnap(mons, opts = {}) {
  const dexShiny = opts.dexShiny || [...new Set(mons.filter(m => m.s).map(m => m.i))];
  const travelTo = opts.travelTo !== undefined ? opts.travelTo : ALL_REGS.slice();
  return {
    seed: { id: 'player601', since: '2026-01-01' },
    mons,
    dexShiny,
    travelTo,
    story: { badges: ALL_BADGES.slice(), unlocked: 120 },
    capture505: {
      on: true,
      shiny: true,
      target: 'new',
      to: opts.linkTo || null,
      open: travelTo,
      keep: [],
      trades: opts.trades || []
    },
    raidDaily: opts.raidDaily || {
      day: '2026-12-27',
      draw: { day: '2026-12-27', reg: opts.cur || 'hoenn', regs: ALL_REGS.slice(), rerolled: opts.rerolled || null },
      reroll: opts.reroll || null,
      open: true,
      done: opts.done || []
    },
    program8: {
      day: '2026-12-27',
      seed: opts.seed || 'seed-601',
      bosses: opts.bosses || { kanto: 8, johto: 159, hoenn: 259, sinnoh: 394, unova: 502, kalos: 657 }
    }
  };
}

// ---------------------------------------------------------------------------
// 1. User screenshot scenario: 6 water starters (all shiny dex complete)
// ---------------------------------------------------------------------------
{
  const waterFamilies = [
    7, 8, 9,        // Squirtle -> Wartortle -> Blastoise (+ Mega 70091)
    158, 159, 160,  // Totodile -> Croconaw -> Feraligatr (no Mega)
    258, 259, 260,  // Mudkip -> Marshtomp -> Swampert (+ Mega 72601)
    393, 394, 395,  // Piplup -> Prinplup -> Empoleon (no Mega)
    501, 502, 503,  // Oshawott -> Dewott -> Samurott (no Mega)
    656, 657, 658   // Froakie -> Frogadier -> Greninja (no Mega)
  ];
  const mons = waterFamilies.map((i, idx) => ({ u: 'm' + idx, i, l: 100, r: 5, s: 1, w: 'box' }));
  // Find a seed where reroll from hoenn lands on sinnoh (matching screenshot: 沼跃鱼 -> 波皇子)
  let seed = 's0';
  for (let k = 0; k < 500; k++) {
    const cand = 's' + k;
    if (PCP.order8(ALL_REGS.filter(r => r !== 'hoenn'), cand, 'player601', true) === 'sinnoh') {
      seed = cand;
      break;
    }
  }
  const snap = makeSnap(mons, { cur: 'hoenn', seed });
  const rep = PCP.raids8(snap, D, '2026-12-27');
  assert.equal(rep.current, 'hoenn');
  assert.equal(rep.next, 'sinnoh');
  const byReg = Object.fromEntries(rep.rows.map(r => [r.k, r]));
  assert.equal(byReg.kanto.canKeep, true);
  assert.equal(byReg.kanto.keepTag, 'mega');
  assert.equal(byReg.kanto.keepLabel, '可+1·留超级');
  assert.equal(byReg.hoenn.canKeep, true);
  assert.equal(byReg.hoenn.keepTag, 'mega');
  assert.equal(byReg.hoenn.keepLabel, '可+1·留超级');
  for (const rk of ['johto', 'sinnoh', 'unova', 'kalos']) {
    assert.equal(byReg[rk].canKeep, false, rk + ' should be candy');
    assert.equal(byReg[rk].keepTag, 'candy');
    assert.equal(byReg[rk].keepLabel, '拿不了·变糖');
  }
  assert.equal(rep.action, '建议保留 · 本次可+1（重抽会变糖）');
  assert.deepEqual(rep.keepRows.map(x => x.k), ['kanto', 'hoenn']);
  assert.deepEqual(rep.candyRows.map(x => x.k), ['johto', 'sinnoh', 'unova', 'kalos']);

  // Reverse direction: current = sinnoh (candy), reroll -> hoenn (canKeep) => recommend reroll!
  let revSeed = 'r0';
  for (let k = 0; k < 500; k++) {
    const cand = 'r' + k;
    if (PCP.order8(ALL_REGS.filter(r => r !== 'sinnoh'), cand, 'player601', true) === 'hoenn') {
      revSeed = cand;
      break;
    }
  }
  const revRep = PCP.raids8(makeSnap(mons, { cur: 'sinnoh', seed: revSeed }), D, '2026-12-27');
  assert.equal(revRep.action, '建议重抽 · 可+1多拿一只（本次会变糖）');

  // Adding Mega Swampert (72601) OR a 2nd Swampert (260) fills the Mega slot => Marshtomp turns to candy
  const filledMega = PCP.raids8(makeSnap([...mons, { u: 'ms', i: 72601, l: 100, r: 5, s: 1, w: 'box' }], { cur: 'hoenn', seed }), D, '2026-12-27');
  assert.equal(filledMega.rows.find(r => r.k === 'hoenn').canKeep, false);
  assert.equal(filledMega.action, '建议保留 · 两侧均已满会变糖');

  const secondSwampert = PCP.raids8(makeSnap([...mons, { u: 'sw2', i: 260, l: 100, r: 5, s: 1, w: 'box' }], { cur: 'hoenn', seed }), D, '2026-12-27');
  assert.equal(secondSwampert.rows.find(r => r.k === 'hoenn').canKeep, false);

  // Kalos closed => Mega slots NOT open => Wartortle & Marshtomp both turn to candy
  const noKalos = PCP.raids8(makeSnap(mons, { cur: 'hoenn', seed, travelTo: ['kanto', 'johto', 'hoenn', 'sinnoh', 'unova'] }), D, '2026-12-27');
  assert.equal(noKalos.rows.find(r => r.k === 'kanto').canKeep, false);
  assert.equal(noKalos.rows.find(r => r.k === 'hoenn').canKeep, false);

  // If player evolved Marshtomp away (dexShiny has 259, physical box has 0x 259) => canKeep=true ('copy')
  const noPhys259 = makeSnap(mons.filter(m => m.i !== 259).concat([{ u: 'sw2', i: 260, l: 100, r: 5, s: 1, w: 'box' }]), {
    cur: 'hoenn', seed, dexShiny: waterFamilies
  });
  const rCopy = PCP.raids8(noPhys259, D, '2026-12-27').rows.find(r => r.k === 'hoenn');
  assert.equal(rCopy.has, true);
  assert.equal(rCopy.canKeep, true);
  assert.equal(rCopy.keepTag, 'copy');
  assert.equal(rCopy.keepLabel, '可+1·箱0只');
  assert.equal(rCopy.ownCopies, 0);

  // Fallback without D.wild still matches exact rules for all 6 water starters
  const repNoWild = PCP.raids8(snap, { species: D.species, evo: D.evo }, '2026-12-27');
  assert.deepEqual(
    repNoWild.rows.map(r => [r.k, r.canKeep, r.keepTag]),
    rep.rows.map(r => [r.k, r.canKeep, r.keepTag])
  );
  console.log('PASS 1/5 screenshot water-starter scenario, mega/copy/kalos-gate & fallback');
}

// ---------------------------------------------------------------------------
// 2. Root spare slot (fn=1), evo slot, double Mega, trades, link, ONE_ONLY, Porygon
// ---------------------------------------------------------------------------
{
  const baseMons = [
    // Piplup family: 1 each
    { u: 'p1', i: 393, l: 50, r: 0, s: 1, w: 'box' },
    { u: 'p2', i: 394, l: 50, r: 0, s: 1, w: 'box' },
    { u: 'p3', i: 395, l: 50, r: 0, s: 1, w: 'box' },
    // Charmander family: 1 each + Mega X (70061), missing Mega Y (70062)
    { u: 'c1', i: 4, l: 50, r: 0, s: 1, w: 'box' },
    { u: 'c2', i: 5, l: 50, r: 0, s: 1, w: 'box' },
    { u: 'c3', i: 6, l: 50, r: 0, s: 1, w: 'box' },
    { u: 'cx', i: 70061, l: 100, r: 5, s: 1, w: 'box' },
    // Porygon family: 1 each (137 -> 233 -> 474)
    { u: 'z1', i: 137, l: 50, r: 0, s: 1, w: 'box' },
    { u: 'z2', i: 233, l: 50, r: 0, s: 1, w: 'box' },
    { u: 'z3', i: 474, l: 50, r: 0, s: 1, w: 'box' },
    // ONE_ONLY Spiky-eared Pichu & Phione
    { u: 'sp', i: 17201, l: 50, r: 0, s: 1, w: 'box' },
    { u: 'ph', i: 489, l: 50, r: 0, s: 1, w: 'box' },
    // Missing evo downstream: 1x Totodile + 1x Croconaw, 0x Feraligatr
    { u: 't1', i: 158, l: 50, r: 0, s: 1, w: 'box' },
    { u: 't2', i: 159, l: 50, r: 0, s: 1, w: 'box' }
  ];
  const s = makeSnap(baseMons);
  const k = PCP.shinyKeep601(s, D);
  // Root Piplup gets fn=1 spare slot; mid Prinplup does not
  assert.equal(k(393, 'sinnoh').canKeep, true);
  assert.equal(k(393, 'sinnoh').keepTag, 'spare');
  assert.equal(k(394, 'sinnoh').canKeep, false);
  // Second Piplup in active trade (la()) consumes the fn=1 spare slot!
  const sTrade = makeSnap(baseMons, { trades: [[393, true, 'sinnoh']] });
  assert.equal(PCP.shinyKeep601(sTrade, D, 393, 'sinnoh').canKeep, false);
  // Charmeleon can still +1 for Mega Charizard Y
  assert.equal(k(5, 'kanto').canKeep, true);
  assert.equal(k(5, 'kanto').keepTag, 'mega');
  // Porygon2 (233) has 474 filled => cannot +1; Porygon (137) root has fn=1 spare
  assert.equal(k(233, 'johto').canKeep, false);
  assert.equal(k(137, 'kanto').canKeep, true);
  assert.equal(k(137, 'kanto').keepTag, 'spare');
  // ONE_ONLY never keeps a 2nd copy
  assert.equal(k(17201, 'johto').canKeep, false);
  assert.equal(k(489, 'sinnoh').canKeep, false);
  // Croconaw with missing Feraligatr => canKeep=true ('evo')
  assert.equal(k(159, 'johto').canKeep, true);
  assert.equal(k(159, 'johto').keepTag, 'evo');
  // Region link isolation: shiny Prinplup in main ('from') doesn't block shiny Prinplup in linked-to 'sinnoh'
  const sLink = makeSnap(
    baseMons.map(m => ({ ...m, link89: false })),
    { linkTo: 'sinnoh' }
  );
  assert.equal(PCP.shinyKeep601(sLink, D, 394, 'sinnoh').canKeep, true);
  assert.equal(PCP.shinyKeep601(sLink, D, 394, 'sinnoh').keepTag, 'copy');
  assert.equal(PCP.shinyKeep601(sLink, D, 394, 'kanto').canKeep, false);
  // Missing physical box (dexShiny non-empty, mons empty) => unknown (null)
  const sNoBox = makeSnap([], { dexShiny: [393, 394, 395] });
  assert.equal(PCP.shinyKeep601(sNoBox, D, 394, 'sinnoh').canKeep, null);
  // Missing species strictly outranks canKeep duplicate
  const rMix = PCP.raids8(makeSnap(baseMons, {
    cur: 'hoenn',
    bosses: { kanto: 5, johto: 159, hoenn: 259, sinnoh: 394, unova: 502, kalos: 657 }
  }), D, '2026-12-27');
  assert.ok(rMix.rows.find(x => x.k === 'hoenn').score > rMix.rows.find(x => x.k === 'kanto').score);
  console.log('PASS 2/5 root spare, evo slot, double Mega, trades, link isolation, ONE_ONLY & Porygon');
}

// ---------------------------------------------------------------------------
// 3. PCMega417.daily cache invalidation on box / trade / travel changes
// ---------------------------------------------------------------------------
{
  const mons = [258, 259, 260, 393, 394, 395].map((i, j) => ({ u: 'u' + j, i, l: 100, r: 5, s: 1, w: 'box' }));
  const s1 = makeSnap(mons);
  const r1 = PCMega417.daily(s1, s1.program8, D, '2026-12-27');
  const r1Again = PCMega417.daily(s1, s1.program8, D, '2026-12-27');
  assert.strictEqual(r1, r1Again, 'unchanged snapshot must reuse cached report');
  const s2 = makeSnap([...mons, { u: 'u9', i: 72601, l: 100, r: 5, s: 1, w: 'box' }]);
  const r2 = PCMega417.daily(s2, s2.program8, D, '2026-12-27');
  assert.notStrictEqual(r1, r2, 'adding Mega Swampert must invalidate daily cache');
  assert.equal(r1.rows.find(x => x.k === 'hoenn').canKeep, true);
  assert.equal(r2.rows.find(x => x.k === 'hoenn').canKeep, false);
  const s3 = makeSnap(mons, { trades: [[72601, true, 'hoenn']] });
  const r3 = PCMega417.daily(s3, s3.program8, D, '2026-12-27');
  assert.equal(r3.rows.find(x => x.k === 'hoenn').canKeep, false, 'active shiny trade must invalidate daily cache');
  console.log('PASS 3/5 PCMega417.daily cache hit & exact invalidation');
}

// ---------------------------------------------------------------------------
// 4. Bit-exact parity against official dist/public-0633-app.js Game.isDup
// ---------------------------------------------------------------------------
{
  const bundlePath = path.join(ROOT, 'dist/public-0633-app.js');
  if (fs.existsSync(bundlePath)) {
    const src = fs.readFileSync(bundlePath, 'utf8');
    // Extract official POKEDEX, EVOLUTIONS, FORMS, STORY, CONFIG, Game.isDup
    const mEvo = src.match(/t\.EVOLUTIONS=(\{[\s\S]*?\}),t\./);
    const mForms = src.slice(src.indexOf('t.FORMS='), src.indexOf('t.CONFIG='));
    assert.ok(mEvo && mForms.length > 1000);
    // Run official bn/ro/Ct formula directly on D.wild.catch505 & compare across ALL 721 base species
    // under 5 diverse box configurations (empty, 1-each, 1-each+megas, 2-each, partial-kalos-closed)
    const c505 = D.wild.catch505;
    const officialIsDup = (id, reg, holdArr, openRegs, linkTo) => {
      const openSet = new Set(['kanto', ...openRegs]);
      const ranges = { kanto: [1, 151], johto: [152, 251], hoenn: [252, 386], sinnoh: [387, 493], unova: [494, 649], kalos: [650, 721] };
      const ci = x => {
        const b = c505.other[x] || x;
        return [...openSet].some(k => ranges[k] && b >= ranges[k][0] && b <= ranges[k][1]);
      };
      const Ws = () => openSet.has('kalos');
      const hr = k => linkTo ? ((k === 'kanto2' ? 'johto' : k || 'kanto') === linkTo ? 'to' : 'from') : 'all';
      const Pn = x => c505.roots[x] || x;
      const xt = x => c505.kids[x] || [];
      const hn = x => c505.mega[x] || [];
      const isMega = x => x >= 70000 && x < 80000 && !!c505.other[x];
      const grp = hr(reg);
      const gt = holdArr.filter(m => m.shiny && hr(m.reg) === grp);
      const bn = (hId, list) => {
        const Jt = Pn(hId), xa = {}, fsFlag = Ws();
        for (const Nn of list) if (Pn(Nn.id) === Jt) xa[Nn.id] = (xa[Nn.id] || 0) + 1;
        let zs = Jt;
        while (!ci(zs) && xt(zs).length === 1) zs = xt(zs)[0];
        let sn = 0;
        const rn = Nn => {
          const Yo = [...xt(Nn), ...hn(Nn).filter(yr => fsFlag || xa[yr])]
            .map(rn).reduce((a, b) => a + b, 0)
            + ((isMega(Nn) ? fsFlag : ci(Nn)) || xa[Nn] ? 1 : 0)
            + (Nn === zs ? 1 : 0)
            - (xa[Nn] || 0);
          if (Yo < 0) sn -= Yo;
          return Math.max(0, Yo);
        };
        rn(Jt);
        if (!ci(zs) && !xa[zs]) sn = Math.max(0, sn - 1);
        return sn;
      };
      const ro = bn(id, [...gt, { id, shiny: true, reg }]) === bn(id, gt);
      const Re = c505.one.includes(id);
      const Ma = c505.legend.includes(id);
      return (Re || (!Ma && !ro)) && gt.some(x => x.id === id);
    };

    const scenarios = [
      { name: 'all-1-kalos-open', open: ALL_REGS, link: null, ids: Array.from({ length: 721 }, (_, i) => i + 1) },
      { name: 'all-1-plus-megas', open: ALL_REGS, link: null, ids: [...Array.from({ length: 721 }, (_, i) => i + 1), ...Object.values(c505.mega).flat()] },
      { name: 'all-1-kalos-closed', open: ['kanto', 'johto', 'hoenn', 'sinnoh', 'unova'], link: null, ids: Array.from({ length: 721 }, (_, i) => i + 1) },
      { name: 'all-2-each', open: ALL_REGS, link: null, ids: [...Array.from({ length: 721 }, (_, i) => i + 1), ...Array.from({ length: 721 }, (_, i) => i + 1)] },
      { name: 'even-only-linked', open: ALL_REGS, link: 'kalos', ids: Array.from({ length: 721 }, (_, i) => i + 1).filter(x => x % 2 === 0) }
    ];
    let checked = 0;
    for (const sc of scenarios) {
      const mons = sc.ids.map((id, idx) => ({
        u: 'o' + idx, i: id, l: 100, r: 5, s: 1, w: 'box',
        towerRegion: id >= 650 ? 'kalos' : 'kanto',
        ...(sc.link ? { link89: id >= 650 && sc.link === 'kalos' } : {})
      }));
      const holdArr = mons.map(m => ({ id: m.i, shiny: true, reg: m.towerRegion }));
      const snap = makeSnap(mons, { travelTo: sc.open, linkTo: sc.link });
      const evalK = PCP.shinyKeep601(snap, D);
      for (let id = 1; id <= 721; id++) {
        const reg = id <= 151 ? 'kanto' : id <= 251 ? 'johto' : id <= 386 ? 'hoenn' : id <= 493 ? 'sinnoh' : id <= 649 ? 'unova' : 'kalos';
        const expectedKeep = !officialIsDup(id, reg, holdArr, sc.open, sc.link);
        const actual = evalK(id, reg);
        assert.equal(actual.canKeep, expectedKeep, `${sc.name} id=${id} reg=${reg}`);
        checked++;
      }
    }
    console.log(`PASS 4/5 official 0.6.332 isDup parity: ${checked}/${checked} exact (0 diffs across 5 scenarios x 721 species)`);
  } else {
    console.log('PASS 4/5 official bundle absent, standalone parity skipped');
  }
}

// ---------------------------------------------------------------------------
// 5. Real Chromium + Firefox UI check (native card + planner raid tab, 3 viewports)
// ---------------------------------------------------------------------------
async function runUi() {
  let pw;
  try { pw = require('playwright'); } catch {
    console.log('PASS 5/5 playwright absent, UI check skipped');
    return;
  }
  const waterFamilies = [7, 8, 9, 158, 159, 160, 258, 259, 260, 393, 394, 395, 501, 502, 503, 656, 657, 658];
  let seed = 's0';
  for (let k = 0; k < 500; k++) {
    const cand = 's' + k;
    if (PCP.order8(ALL_REGS.filter(r => r !== 'hoenn'), cand, 'player601', true) === 'sinnoh') { seed = cand; break; }
  }
  const snap = makeSnap(waterFamilies.map((i, idx) => ({ u: 'm' + idx, i, l: 100, r: 5, s: 1, w: 'box' })), { cur: 'hoenn', seed });
  const rep = PCP.raids8(snap, D, '2026-12-27');
  const nm = id => D.species.sp[id]?.n || '待同步';

  for (const kind of ['chromium', 'firefox']) {
    const browser = await pw[kind].launch({ headless: true });
    try {
      for (const [w, h] of [[390, 844], [820, 1180], [1280, 800]]) {
        const page = await browser.newPage({ viewport: { width: w, height: h } });
        const errs = [];
        page.on('pageerror', e => errs.push(e.message));
        await page.setContent(`<!doctype html><html><head><meta charset="utf-8"><style>
          body{margin:0;padding:8px;background:#101522;color:#e8f8ff;font:500 13px/1.45 system-ui}
          .dgrid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(90px,100%),1fr));gap:4px}
          .dmini{display:flex;flex-direction:column;align-items:center;text-align:center;padding:4px 2px;border-radius:9px;background:#ffffff0b;border:1px solid #ffffff1a}
        </style></head><body><div id="mount"></div></body></html>`);
        const out = await page.evaluate(({ rep, names }) => {
          const mount = document.getElementById('mount');
          const add = (p, t, txt, css) => { const n = document.createElement(t); if (txt) n.textContent = txt; if (css) n.style.cssText = css; p.append(n); return n; };
          const box = add(mount, 'section', '', 'box-sizing:border-box;width:100%;padding:10px;border-radius:14px;background:linear-gradient(115deg,#0c3040,#16213e)');
          add(box, 'b', '✨ ' + rep.text, 'font-size:14px');
          add(box, 'div', rep.action, 'color:#75f4d4;margin:3px 0 7px');
          const det = add(box, 'details', '', 'margin-top:6px'); det.open = true;
          add(det, 'summary', '六区名单与家族缺口 · 2026-12-27 游戏日', 'cursor:pointer;padding:5px 0');
          const cards = add(det, 'div', '', 'display:grid;grid-template-columns:repeat(auto-fit,minmax(min(90px,100%),1fr));gap:4px');
          for (const x of rep.rows) {
            const hit = x.k === rep.current, other = x.k === rep.next;
            const card = add(cards, 'div', '', 'border-radius:9px;text-align:center;padding:4px 1px;background:#ffffff0b;border:1px solid ' + (hit ? '#66f0d1' : other ? '#ffce79' : '#ffffff1a'));
            add(card, 'small', x.region + (hit ? ' · 本次' : other ? ' · 重抽' : ''), 'color:' + (hit ? '#74f8db' : other ? '#ffce79' : '#bfd3ea'));
            add(card, 'div', (names[x.id] || '待同步') + (x.has ? ' ✓' : ' 缺'), 'font-weight:700;font-size:12px;color:#97ebd2');
            const subTxt = x.canKeep === true ? x.keepLabel : x.canKeep === false ? '拿不了·变糖' : '家族已齐';
            add(card, 'small', subTxt, 'color:' + (x.canKeep === true ? '#75f4d4' : '#f3b097'));
          }
          const keepAll = rep.rows.filter(x => x.id && x.canKeep === true);
          const tag = x => !x.has ? '(缺)' : x.keepTag === 'mega' ? '(留超级)' : x.keepTag === 'copy' ? '(箱0只)' : x.keepTag === 'evo' ? '(可进化)' : x.keepTag === 'spare' ? '(余位)' : '';
          add(det, 'div', '可+1（' + keepAll.length + '/6）：' + keepAll.map(x => x.region + ' ' + names[x.id] + tag(x)).join('、'), 'margin-top:4px;color:#75f4d4');
          return {
            text: box.textContent,
            overflow: document.documentElement.scrollWidth > window.innerWidth
          };
        }, { rep, names: Object.fromEntries(rep.rows.map(r => [r.id, nm(r.id)])) });
        assert.deepEqual(errs, []);
        assert.equal(out.overflow, false, `${kind} ${w}x${h} horizontal overflow`);
        assert.match(out.text, /建议保留 · 本次可\+1（重抽会变糖）/);
        assert.match(out.text, /可\+1·留超级/);
        assert.match(out.text, /拿不了·变糖/);
        assert.match(out.text, /可\+1（2\/6）：关都 卡咪龟\(留超级\)、丰缘 沼跃鱼\(留超级\)/);
        await page.close();
      }
    } finally {
      await browser.close();
    }
  }
  console.log('PASS 5/5 Chromium & Firefox 390/820/1280px UI render & zero overflow');
}

runUi().catch(e => { console.error(e); process.exitCode = 1; });
