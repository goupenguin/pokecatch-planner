/* 4.0.3 推币机倒推：候选「等到相位 φ 再投 ×qty」正向模拟 → 最优结果倒退成动作。 */
(function (root, factory) {
  const eng = (typeof require === 'function')
    ? require('./coin-pusher-engine.js')
    : (root.PCP_CoinPusher || (root.a && root.a.CoinPusher));
  const api = factory(eng);
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.PCP_PushSolver = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function (C) {
  'use strict';
  if (!C || !C.create) {
    return { ok: false, error: 'engine missing', plan() { return { ok: false, fallback: true, reason: '引擎未加载' }; } };
  }

  const PERIOD = 3.2;
  const QTYs = [1, 5, 10];
  const INTERVAL_MS = { 1: 260, 5: 200, 10: 140 };
  const LAND_S = 0.76;
  const COIN_COST = C.DEF.COIN || 10;
  const PHASES = [0.15, 0.2, 0.23, 0.25, 0.27, 0.3, 0.35, 0.75];
  const TOTAL_COINS = 10;
  const TAIL_S = 6;

  function makeRng(seed, le0) {
    let le = (le0 != null ? le0 : seed) >>> 0;
    const fn = () => {
      le = (le + 1831565813) >>> 0;
      let ea = le;
      ea = Math.imul(ea ^ (ea >>> 15), ea | 1);
      ea ^= ea + Math.imul(ea ^ (ea >>> 7), ea | 61);
      return ((ea ^ (ea >>> 14)) >>> 0) / 4294967296;
    };
    fn._le = () => le;
    fn._set = (v) => { le = v >>> 0; };
    return fn;
  }

  function aimAt(phase) {
    const X = C.DEF.R + 2;
    const p = ((phase % 1) + 1) % 1;
    return X + (C.DEF.W - 2 * X) * (p < 0.5 ? p * 2 : 2 - p * 2);
  }

  function expectedBestAim() {
    return [
      { x: 136, phase: 0.25, note: '中央' },
      { x: 110, phase: 0.2, note: '偏左' },
      { x: 162, phase: 0.3, note: '偏右' }
    ];
  }

  function bootFromTb(tb, seed, le) {
    const st = C.unpack(tb, {}, seed >>> 0);
    st.rand = makeRng(seed, le != null ? le : seed);
    st.seed = seed >>> 0;
    return st;
  }

  function cloneBoard(st) {
    const n = bootFromTb(C.pack(st), st.seed, st.rand && st.rand._le ? st.rand._le() : st.seed);
    n.t = st.t; n.yp = st.yp; n.need = st.need; n.gauge = st.gauge; n.wallUntil = st.wallUntil;
    return n;
  }

  function scoreOut(all, paid) {
    let won = 0, items = 0, lostItems = 0, lostCoins = 0, mega = 0;
    for (const o of all) {
      if (o.tp) { mega++; continue; }
      if (o.kind === 'hole' || o.lost) { if (o.k === 'c') lostCoins++; else lostItems++; continue; }
      if (o.k === 'c') won += (o.jetons || 0);
      else items++;
    }
    const net = won - paid + items * 80 + mega * 200 - lostItems * 120 - lostCoins * 0.25;
    return { won, paid, net, items, lostItems, lostCoins, mega, ratio: paid ? won / paid : 0 };
  }

  function stepFor(st, all, seconds) {
    const n = Math.max(0, Math.round(seconds / C.DEF.DT));
    for (let i = 0; i < n; i++) {
      C.step(st);
      if (st.out && st.out.length) all.push(...st.out.splice(0));
      st.t += C.DEF.DT;
    }
  }

  function simulate(st0, { phase, qty, totalCoins = TOTAL_COINS }) {
    const st = cloneBoard(st0);
    const interval = (INTERVAL_MS[qty] || 140) / 1000;
    const all = [];
    let paid = 0;
    let coinsLeft = totalCoins;
    let sessionPhase = 0;
    const tStart = st.t;

    while (coinsLeft > 0) {
      let wait = (phase - sessionPhase + 1) % 1;
      if (wait > 0.999) wait = 0;
      stepFor(st, all, wait * PERIOD);
      sessionPhase = phase;

      const burst = Math.min(qty, coinsLeft);
      for (let k = 0; k < burst; k++) {
        if (k > 0) {
          stepFor(st, all, interval);
          sessionPhase = (sessionPhase + interval / PERIOD) % 1;
        }
        const p = C.path(st, aimAt(sessionPhase));
        // 与游戏一致：path 当下抽随机，LAND_S 后再 land；期间推板继续动
        stepFor(st, all, LAND_S);
        sessionPhase = (sessionPhase + LAND_S / PERIOD) % 1;
        C.land(st, p);
        if (p.sky) { try { C.sky(st, { kind: p.sky.kind || 'gem', x: p.sky.x || st.P.W / 2, y: st.P.PMIN }); } catch (_) {} }
        if (p.rain) { try { C.rain(st, p.rain); } catch (_) {} }
        paid += COIN_COST;
        coinsLeft--;
      }
      stepFor(st, all, 0.2);
      sessionPhase = (sessionPhase + 0.2 / PERIOD) % 1;
    }
    stepFor(st, all, TAIL_S);
    const sc = scoreOut(all, paid);
    return { ...sc, phase, qty, aimX: +aimAt(phase).toFixed(2), outN: all.length, boardCoins: st.coins.length, elapsed: +(st.t - tStart).toFixed(2) };
  }

  function plan(opts) {
    const { tb, seed, le } = opts || {};
    if (tb == null) {
      const aims = expectedBestAim();
      return {
        ok: false, fallback: true,
        reason: '台面读不到，无法倒推；改用期望落点',
        action: { waitPhase: aims[0].phase, aimX: aims[0].x, qty: 1, mode: 'expect-green' },
        expectAims: aims
      };
    }
    if (seed == null) {
      const trialSeeds = [1, 42, 99];
      const votes = new Map();
      for (const s of trialSeeds) {
        const r = plan({ tb, seed: s, le: s });
        if (!r.ok) continue;
        const key = r.action.qty + '@' + Number(r.action.waitPhase).toFixed(3);
        const cur = votes.get(key) || { n: 0, action: r.action, net: 0 };
        cur.n++; cur.net += (r.best && r.best.net) || 0; votes.set(key, cur);
      }
      const bestVote = [...votes.values()].sort((a, b) => b.n - a.n || b.net - a.net)[0];
      if (!bestVote) {
        const aims = expectedBestAim();
        return { ok: false, fallback: true, reason: '种子读不到且共识失败；改用期望落点', action: { waitPhase: aims[0].phase, aimX: aims[0].x, qty: 1, mode: 'expect-green' }, expectAims: aims };
      }
      return {
        ok: true, fallback: false, consensus: true,
        reason: '当局种子流未锁定，按多种子共识倒推（未能精确倒推本局随机流）',
        action: { ...bestVote.action, mode: 'reverse-consensus' },
        best: { net: bestVote.net / Math.max(1, bestVote.n) },
        votes: bestVote.n
      };
    }

    const st0 = bootFromTb(tb, +seed, le != null ? le : +seed);

    // 两段式：先只比 ×1 找相位，再在最优相位上比 1/5/10，并保留 ×10 相位扫描作对照
    const phasePass = [];
    for (const phase of PHASES) {
      phasePass.push(simulate(st0, { phase, qty: 1, totalCoins: TOTAL_COINS }));
    }
    phasePass.sort((a, b) => b.net - a.net || b.won - a.won);
    const bestPhase = phasePass[0].phase;

    const candidates = phasePass.slice();
    for (const qty of [5, 10]) {
      candidates.push(simulate(st0, { phase: bestPhase, qty, totalCoins: TOTAL_COINS }));
    }
    // 自带自动 / 固定 ×10：不瞄准（相位 0）与最佳相位的 ×10
    const autoLike = simulate(st0, { phase: 0, qty: 10, totalCoins: TOTAL_COINS });
    const flatBest = simulate(st0, { phase: bestPhase, qty: 10, totalCoins: TOTAL_COINS });
    candidates.push(autoLike, flatBest);

    candidates.sort((a, b) => b.net - a.net || b.items - a.items || b.won - a.won);
    const best = candidates[0];
    return {
      ok: true, fallback: false, reason: null,
      action: { waitPhase: +best.phase.toFixed(4), aimX: best.aimX, qty: best.qty, mode: 'reverse-best' },
      best,
      baselines: { flat10: flatBest, autoLike },
      beatsFlat10: best.net >= flatBest.net - 1e-9,
      beatsAuto: best.net >= autoLike.net - 1e-9,
      top: candidates.slice(0, 8),
      phasePass: phasePass.slice(0, 5),
      totalCoins: TOTAL_COINS
    };
  }

  function compare(tb, seed, le) {
    const r = plan({ tb, seed, le });
    if (!r.ok) return r;
    return {
      ok: true,
      action: r.action,
      reverse: r.best,
      flat10: r.baselines.flat10,
      autoLike: r.baselines.autoLike,
      reverseBetterOrEqual: r.beatsFlat10 && r.beatsAuto
    };
  }

  return {
    ok: true, PERIOD, QTYs, TOTAL_COINS, PHASES,
    makeRng, aimAt, expectedBestAim, bootFromTb, cloneBoard, simulate, plan, compare, scoreOut
  };
});
