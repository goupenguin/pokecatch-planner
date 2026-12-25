// Reproducible Boss-capture / full-game PRNG research against the live bundle.
// From chrome/:
//   node ../src/research-boss-capture-rng.cjs /path/to/app.34dfb8a4eb.js [quick|full]
'use strict';

const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const vm = require('node:vm');

process.env.TZ = 'Asia/Shanghai';

const LIVE_SHA = '34dfb8a4eba87dd27d7867a9cc76f1f2ac8f91eb69828ced0bff134444d98919';
const HASH_KEY = [24348, 41597, 15337, 49222];
const livePath = process.argv[2];
const mode = process.argv[3] || 'full';
if (!livePath) {
  console.error('Usage: node ../src/research-boss-capture-rng.cjs /path/to/app.34dfb8a4eb.js [quick|full]');
  process.exit(2);
}

const live = fs.readFileSync(livePath, 'utf8');
assert.equal(crypto.createHash('sha256').update(live).digest('hex'), LIVE_SHA, 'live bundle SHA-256 mismatch');

function mkRoll(K, since, id) {
  const seed = `${since ?? ''}:${id ?? ''}`;
  return (f, n, i = 0) => {
    let y = 1779033703 ^ (K[0] << 16 | K[1]);
    let l = 3144134277 ^ (K[2] << 16 | K[3]);
    const str = `${seed}|${f}|${n}|${i}`;
    for (let j = 0; j < str.length; j++) {
      const c = str.charCodeAt(j);
      y = Math.imul(y ^ c, 2654435761);
      l = Math.imul(l ^ c, 1597334677);
    }
    y = Math.imul(y ^ y >>> 16, 2246822507) ^ Math.imul(l ^ l >>> 13, 3266489909);
    l = Math.imul(l ^ l >>> 16, 2246822507) ^ Math.imul(y ^ y >>> 13, 3266489909);
    return (4294967296 * (2097151 & l) + (y >>> 0)) / 9007199254740992;
  };
}

function awayDiceFrom(roll, seed) {
  const Me = [0, 1, 2, 3].map(j => Math.floor(roll('away', seed, j) * 4294967296) | 0);
  return () => {
    const n = ((Me[0] + Me[1] | 0) + Me[3] | 0);
    Me[3] = Me[3] + 1 | 0;
    Me[0] = Me[1] ^ Me[1] >>> 9;
    Me[1] = Me[2] + (Me[2] << 3) | 0;
    Me[2] = (Me[2] << 21 | Me[2] >>> 11) + n | 0;
    return (n >>> 0) / 4294967296;
  };
}

let clock = 0;

function loadLiveEngine() {
  const orig = fs.readFileSync('giant-engine.js', 'utf8').split('\n');
  orig[2] = orig[2].replace('{document,', '{Date,document,');
  let body = live.slice(0, live.indexOf(',a.SPRITE_BOUNDS=')).trim();
  const reset = 'function ai(c){const w=o.awayDice(Math.round($r??o.S.lastTick??o.time()));';
  const mark = 'pn.type==="victory"&&Qa.battles++';
  assert.equal(body.split(reset).length, 2, 'live awayDice seed marker missing');
  assert.equal(body.split(mark).length, 2, 'live victory marker missing');
  body = body.replace(reset, 'function ai(c){$r=null;const w=o.awayDice(Math.round($r??o.S.lastTick??o.time()));');
  // Live bundle runs inside giant-engine's fake window, so observe via the real global.
  body = body.replace(mark, '(Function("return this")().__rngObserve&&Function("return this")().__rngObserve(pn,xs)),' + mark);
  orig[4] = 'return ' + body + ',null;return a})()})();';
  Object.assign(global, {
    window: global,
    self: global,
    Date,
    importScripts: f => vm.runInThisContext(
      f === 'giant-engine.js' ? orig.slice(0, 5).join('\n') : fs.readFileSync(f, 'utf8'),
      { filename: f, displayErrors: false }
    ),
    onmessage: null
  });
  vm.runInThisContext(fs.readFileSync('giant-worker.js', 'utf8'), { filename: 'giant-worker.js' });
  // giant-worker.js replaces Date.now with its own noon clock. Rebind after load
  // so each replay can set Date.now = lastTick + window, matching away306.js.
  Date.now = () => clock;
  giantEngine.UI = { fmt: String };
}

function makeBase() {
  const ids = [250, 589, 376, 72081, 49316, 31];
  const team = ids.map((i, j) => ({ u: 'p' + j, i, l: 100, r: 5, s: 1, b: [] }));
  const base = prepare({
    mons: team,
    team: team.map(m => m.u),
    seed: { since: 1, id: 'test' },
    wildN: 0,
    autoSwitch: true,
    buffs: {},
    items: { 'razz-berry': 9, 'golden-razz-berry': 9 },
    roam: { at: {}, caught: [] },
    chapter: 83,
    unlocked: 101,
    badges: [],
    dexCaught: ids,
    dexShiny: ids
  });
  base.adv.zone = { id: 716, foe: 716, level: 100, back: 83 };
  base.adv.nodes = [{ type: 'static', name: 'boss', id: 716, level: 100, zone: 716, hp: 6.05, power: .63, legend: true }];
  base.lastTick = 1797130800000;
  return base;
}

function replay(base, opt = {}) {
  const s = JSON.parse(JSON.stringify(base));
  if (opt.lastTick != null) s.lastTick = opt.lastTick;
  if (opt.autoSwitch != null) s.autoSwitch = opt.autoSwitch;
  if (opt.teamOrder === 'reverse') {
    s.team = s.team.slice().reverse();
    s.road = s.team.slice();
  }
  if (opt.leadLevel) s.mons[0].level = opt.leadLevel;
  const ms = opt.ms ?? 300000;
  const start = s.lastTick;
  clock = start + ms;
  let balls = 0, wins = 0, losses = 0, elapsed = null, prob = null;
  const stop = {};
  globalThis.__rngObserve = (e, at) => {
    if (e.type === 'victory') wins++;
    if (e.type === 'defeat' || e.type === 'fled' && e.lost) losses++;
    if (e.type === 'captureSkip') throw new Error('captureSkip');
    if (e.type === 'capture' && +e.enemy.id === 716) {
      balls++;
      prob = e.prob;
      if (e.success) {
        elapsed = at - start;
        throw stop;
      }
    }
    if (e.type === 'zoneDone') throw new Error('zoneDone');
  };
  let summary;
  try {
    Game.sandbox(s, () => {
      Game.healTeam();
      if (opt.berry) {
        const used = Game.useBuffBerry(opt.berry);
        if (!used) throw new Error('berry ' + opt.berry);
      }
      summary = Adventure.simulate(ms);
    });
  } catch (e) {
    if (e !== stop) throw e;
  } finally {
    globalThis.__rngObserve = null;
  }
  if (elapsed == null && !summary?.steps) throw new Error('simulate did not advance');
  return {
    start,
    ms,
    caught: elapsed != null,
    balls,
    wins,
    losses,
    elapsed,
    p: prob,
    steps: summary?.steps ?? null
  };
}

function pct(n, d) { return d ? +(100 * n / d).toFixed(2) : 0; }

function summarize(rows, windowMs) {
  const n = rows.length;
  const caught = rows.filter(r => r.caught);
  const balls = caught.map(r => r.balls).sort((a, b) => a - b);
  const q = p => balls.length ? balls[Math.min(balls.length - 1, Math.floor((balls.length - 1) * p))] : null;
  const within = k => caught.filter(r => r.balls <= k).length;
  return {
    n,
    windowMs,
    catchRate: pct(caught.length, n),
    caught: caught.length,
    firstBall: within(1),
    le3: within(3),
    le5: within(5),
    firstBallRate: pct(within(1), n),
    le3Rate: pct(within(3), n),
    le5Rate: pct(within(5), n),
    medianBallsIfCaught: q(0.5),
    meanBallsIfCaught: balls.length ? +(balls.reduce((a, b) => a + b, 0) / balls.length).toFixed(2) : null,
    meanBallsAll: +(rows.reduce((a, r) => a + r.balls, 0) / n).toFixed(2),
    minBalls: balls[0] ?? null,
    maxBalls: balls[balls.length - 1] ?? null,
    miss: n - caught.length
  };
}

function consecutiveIndependence(rows) {
  let sameCatch = 0, sameBall = 0, n = 0;
  for (let i = 1; i < rows.length; i++) {
    if (rows[i].start === rows[i - 1].start + 1) {
      n++;
      if (!!rows[i].caught === !!rows[i - 1].caught) sameCatch++;
      if (rows[i].balls === rows[i - 1].balls && rows[i].caught === rows[i - 1].caught) sameBall++;
    }
  }
  return { pairs: n, sameCatchRate: pct(sameCatch, n), identicalOutcomeRate: pct(sameBall, n) };
}

function retryModel(rows, pred, trials = 30) {
  const p = rows.filter(pred).length / rows.length;
  return {
    p: +p.toFixed(4),
    expectedRetries: p ? +(1 / p).toFixed(2) : null,
    pWithin30: +(100 * (1 - Math.pow(1 - p, trials))).toFixed(2)
  };
}

function independentPrngAudit() {
  const roll = mkRoll(HASH_KEY, 1, 'test');
  const out = { hashMatch: true, samples: {} };
  Game.sandbox(makeBase(), () => {
    for (const [tag, n, i] of [
      ['wild', 0, 0], ['wild', 1, 0], ['egg', 1, 1],
      ['away', 1797130800000, 0], ['wildcatch', 12, 0], ['wildcatch', 12, 1],
      ['mraid:mewtwo', 0, 0], ['slot', '0:0', 0]
    ]) {
      let game;
      try { game = Game.fixedRoll(tag, n, i); } catch (e) { game = 'ERR ' + e.message; }
      const local = roll(tag, n, i);
      out.samples[`${tag}|${n}|${i}`] = { local, game, eq: local === game };
      if (local !== game) out.hashMatch = false;
    }
    const diceA = Game.awayDice(1797130800000);
    const diceB = Game.awayDice(1797130800000);
    const diceC = Game.awayDice(1797130800001);
    const seqA = Array.from({ length: 8 }, diceA);
    const seqB = Array.from({ length: 8 }, diceB);
    const seqC = Array.from({ length: 8 }, diceC);
    const seqL = Array.from({ length: 8 }, awayDiceFrom(roll, 1797130800000));
    out.awayDice = {
      repeatable: seqA.every((v, i) => v === seqB[i]),
      oneMsChanges: seqA.some((v, i) => v !== seqC[i]),
      matchesLocalSfc: seqA.every((v, i) => v === seqL[i]),
      first: seqA[0],
      firstPlus1ms: seqC[0]
    };
    Game.setDice(null);
    const online = [Game.random(), Game.random(), Game.random()];
    Game.setDice(Game.awayDice(42));
    const seeded1 = [Game.random(), Game.random(), Game.random()];
    Game.setDice(Game.awayDice(42));
    const seeded2 = [Game.random(), Game.random(), Game.random()];
    Game.setDice(null);
    const online2 = [Game.random(), Game.random(), Game.random()];
    out.gameRandom = {
      onlineLooksUnseeded: online.join() !== online2.join(),
      setDiceRepeatable: seeded1.join() === seeded2.join(),
      onlineSample: online,
      seededSample: seeded1
    };
    const shakes = [0, 1, 2, 3].map(i => Game.fixedRoll('wildcatch', 12, i));
    out.wildcatch = { shakes, repeatable: true };
    // Theoretical shiny-catch given 4 independent shakes with p^0.25 each.
    const p = 0.9;
    const thresh = Math.pow(p, 0.25);
    out.wildcatchExample = {
      p,
      thresh,
      success: shakes.every(x => x < thresh),
      shakes
    };
  });
  return out;
}

function weatherAudit() {
  const W = giantEngine.WEATHER;
  const t0 = 1797130800000;
  try {
    const a = W.at ? W.at({ name: 'Route 1', ch: 0, bg: 'route' }, t0) : null;
    const b = W.at ? W.at({ name: 'Route 1', ch: 0, bg: 'route' }, t0) : null;
    return { available: !!W, repeatable: JSON.stringify(a) === JSON.stringify(b), sample: a };
  } catch (e) {
    return { available: !!W, error: e.message };
  }
}

function sweep(base, { n, step, ms, extra }) {
  const rows = [];
  for (let i = 0; i < n; i++) rows.push(replay(base, { lastTick: 1797130800000 + i * step, ms, ...extra }));
  return rows;
}

(async () => {
  loadLiveEngine();
  const Game = giantEngine.Game;
  global.Game = Game;
  const base = makeBase();
  const wall0 = process.hrtime.bigint();

  const prng = independentPrngAudit();
  assert.equal(prng.hashMatch, true, 'fixedRoll mismatch vs live Game.fixedRoll');
  assert.equal(prng.awayDice.repeatable, true);
  assert.equal(prng.awayDice.matchesLocalSfc, true);
  assert.equal(prng.gameRandom.setDiceRepeatable, true);

  const weather = weatherAudit();
  const probeT = process.hrtime.bigint();
  const probe = replay(base, { lastTick: 1797130800000, ms: 300000 });
  const probeMs = Number(process.hrtime.bigint() - probeT) / 1e6;

  const nMs = mode === 'quick' ? 48 : 300;
  const nSec = mode === 'quick' ? 24 : 90;
  const nAway = mode === 'quick' ? 24 : 60;
  const nLever = mode === 'quick' ? 16 : 48;

  const msRows = sweep(base, { n: nMs, step: 1, ms: 300000 });
  const tenRows = mode === 'quick' ? null : sweep(base, { n: 120, step: 1, ms: 600000 });
  const hourRows = mode === 'quick' ? null : sweep(base, { n: 40, step: 1, ms: 3600000 });
  const secRows = sweep(base, { n: nSec, step: 1000, ms: 300000 });
  const awayRows = sweep(base, { n: nAway, step: 15000, ms: 300000 });

  const berry = {};
  for (const [name, key] of [['none', null], ['razz', 'razz-berry'], ['golden', 'golden-razz-berry']]) {
    berry[name] = summarize(sweep(base, { n: nLever, step: 15000, ms: 300000, extra: { berry: key } }), 300000);
  }

  const levers = {};
  for (const [name, extra] of [
    ['baseline', {}],
    ['autoSwitchOff', { autoSwitch: false }],
    ['reverseTeam', { teamOrder: 'reverse' }],
    ['lead90', { leadLevel: 90 }]
  ]) {
    levers[name] = summarize(sweep(base, { n: nLever, step: 15000, ms: 300000, extra }), 300000);
  }

  const d1 = replay(base, { lastTick: 1797130800000, ms: 3600000 });
  const d2 = replay(base, { lastTick: 1797130800000, ms: 3600000 });
  const d3 = replay(base, { lastTick: 1797130800001, ms: 3600000 });
  const known = {
    qaTick: replay(base, { lastTick: 1797130800000, ms: 3600000 }),
    qaPlus15s: replay(base, { lastTick: 1797130815000, ms: 120000 }),
    qaMinus1ms: replay(base, { lastTick: 1797130799999, ms: 3600000 })
  };

  const report = {
    liveSha: LIVE_SHA,
    mode,
    probeMs: +probeMs.toFixed(1),
    probe,
    prng,
    weather,
    determinism: {
      sameTickEqual: d1.caught === d2.caught && d1.balls === d2.balls && d1.elapsed === d2.elapsed,
      d1, d2, plus1ms: d3
    },
    knownQaTicks: known,
    consecutiveMs5min: { summary: summarize(msRows, 300000), independence: consecutiveIndependence(msRows), sample: msRows.slice(0, 10) },
    consecutiveMs10min: tenRows && { summary: summarize(tenRows, 600000), independence: consecutiveIndependence(tenRows) },
    consecutiveMs60min: hourRows && { summary: summarize(hourRows, 3600000) },
    spaced1s5min: summarize(secRows, 300000),
    spaced15s5min: summarize(awayRows, 300000),
    berry,
    levers,
    retry: {
      catch5: retryModel(msRows, r => r.caught),
      le3_5: retryModel(msRows, r => r.caught && r.balls <= 3),
      firstBall5: retryModel(msRows, r => r.caught && r.balls === 1),
      catch5_15s: retryModel(awayRows, r => r.caught),
      le3_5_15s: retryModel(awayRows, r => r.caught && r.balls <= 3)
    },
    theory: {
      legendRate: 3 / 255,
      pFirstBall: 3 / 255,
      expectedBalls: 255 / 3,
      pLe3: 1 - Math.pow(1 - 3 / 255, 3),
      pLe5: 1 - Math.pow(1 - 3 / 255, 5),
      chromaRate: 0.01
    },
    elapsedMs: Number(process.hrtime.bigint() - wall0) / 1e6
  };

  console.log(JSON.stringify(report, null, 2));
})().catch(err => {
  console.error(err && err.stack || err);
  process.exit(1);
});
