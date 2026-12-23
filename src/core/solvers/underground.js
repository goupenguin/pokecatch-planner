/**
 * Poke'Catch Planner v4.0.0 — Underground Optimal Expedition Solver (v0.6.31)
 * Features:
 *   - Supports normal + shiny of the same species on the same 3-mon team (v0.6.292+).
 *   - Integrates v0.6.31 FriendLend borrowed Pokémon (max 1 per team, daily lock, region lock)
 *     with exact `fb` extra loot bonus (+3% / +6% / +10% / +15%, guard 0 < fb <= 0.5) & stochastic rounding.
 *   - Exact Branch-and-Bound global optimal disjoint multi-trip solver (provably optimal over candidate triples).
 *   - Always provides an `ownOnlyFallback` alongside the friend-assisted `optimal` plan.
 */
(function (root, factory) {
  const slim = (typeof module === 'object' && module.exports) ? require('../save-slim.js') : root.PCP_SAVE_SLIM;
  const stats = (typeof module === 'object' && module.exports) ? require('../stats-candy.js') : root.PCP_STATS_CANDY;
  const legal = (typeof module === 'object' && module.exports) ? require('./team-legality.js') : root.PCP_TEAM_LEGALITY;
  const rng = (typeof module === 'object' && module.exports) ? require('../rng.js') : root.PCP_RNG;
  const api = factory(slim, stats, legal, rng);
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.PCP_SOLVER_UNDERGROUND = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function (SLIM, STATS, LEGAL, RNG) {
  'use strict';

  const BIOMES = Object.freeze(['flooded', 'volcanic', 'crystal', 'dark', 'ancient', 'galleries']);
  const BIOME_ZH = Object.freeze({
    flooded: '水淹',
    volcanic: '火山',
    crystal: '水晶',
    dark: '幽暗',
    ancient: '远古',
    galleries: '坑道'
  });

  const UG_EV_BANDS = [1, 25, 50, 75, 100, 150, 200];
  const UG_EV_TABLE = (() => {
    const money = [150, 300, 450, 600, 800, 1000, 1000];
    const fight = [100, 150, 200, 250, 300, 350, 350];
    const shards = [1, 1, 1, 1, 2, 2, 2];
    const guard = [1, 1, 1, 1, 2, 3, 3];
    const entries = [
      ['money', [800, 765, 730, 709.5, 653, 617, 617], 0],
      ['shards', [20, 20, 20, 20, 20, 20, 20], 0],
      ['rare', [2, 2, 6, 6, 12, 12, 12], 1],
      ['exp', [30, 15, 5, 0, 0, 0, 0], 1],
      ['exp', [0, 15, 15, 10, 5, 0, 0], 1],
      ['exp', [0, 0, 10, 15, 15, 15, 15], 1],
      ['exp', [0, 0, 0, 0, 10, 15, 15], 1],
      ['evo', [3, 3, 1.5, 1.5, 0.5, 0.5, 0.5], 1],
      ['evo', [0, 2, 2, 2, 0.7, 0.7, 0.7], 1],
      ['evo', [0, 0, 0.25, 0.75, 1, 1, 1], 1],
      ['evo', [0, 0.3, 1.4, 2.6, 3, 3, 3], 1],
      ['berry', [8, 8, 8, 4, 4, 2, 2], 1],
      ['berry', [0, 5, 10, 10, 20, 20, 20], 1],
      ['berry', [0, 0, 0, 0.75, 3, 4.5, 4.5], 1],
      ['geode0', [3.2, 2.8, 2, 2, 1, 1, 1], 1],
      ['geode1', [0.6, 2, 2.8, 3.2, 2.8, 2.8, 2.8], 1],
      ['geode2', [0, 0, 1, 1.6, 2.8, 3.4, 3.4], 1],
      ['geode3', [0, 0, 0, 0, 0.9, 2.4, 2.4], 1],
      ['geode4', [0, 0, 0, 0, 0, 0.1, 0.3], 1],
      ['fossil', [0, 0, 0, 2, 3, 4, 4], 1],
      ['plate', [0, 0.15, 0.6, 0.6, 1.2, 1.2, 1.2], 1]
    ];
    const sellPrices = [0, 0, 5000, 300, 1800, 12000, 24000, 25000, 25000, 125000, 125000, 5000 / 3, 3000, 10000, 0, 0, 0, 0, 0, 10000, 0];
    const keys = ['money', 'shards', 'rare', 'exp', 'geode0', 'geode1', 'geode2', 'geode3', 'geode4', 'fossil', 'plate', 'berry', 'evo'];
    const norm = [], grd = [];
    for (let b = 0; b < 7; b++) {
      for (const isG of [false, true]) {
        const vec = {};
        for (const k of keys) vec[k] = 0;
        let pr = 0;
        const pool = entries.filter(e => e[1][b] > 0 && (!isG || e[2]));
        const sum = pool.reduce((a, e) => a + e[1][b], 0);
        for (const e of pool) {
          let v = (2 * e[1][b]) / sum;
          pr += v * (sellPrices[entries.indexOf(e)] || 0);
          if (e[0] === 'money') v *= money[b] * (isG ? 3 : 1);
          if (e[0] === 'shards') v *= shards[b] * (isG ? 3 : 1);
          vec[e[0]] += v;
        }
        vec._priced = pr;
        if (isG) grd.push(vec);
        else norm.push(vec);
      }
    }
    return { fight, guard, norm, grd, keys };
  })();

  /**
   * Closed-form O(1) Underground expected loot vector INCLUDING v0.6.31 `fb` friendship loot multiplier!
   * In v0.6.31, at claim each of money, shards, and every item count x -> x * (1 + fb) with stochastic rounding,
   * whose mathematical expectation E[floor(y) + Bernoulli(frac(y))] = y = x * (1 + fb) for 0 < fb <= 0.5!
   */
  function calcUgLootEV(floorReached, startFloor = 1, fb = 0) {
    const validFb = fb > 0 && fb <= 0.5 ? fb : 0;
    const fbMult = 1 + validFb;
    const { fight, guard, norm, grd, keys } = UG_EV_TABLE;
    const out = {
      money: 0, shards: 0, rare: 0, exp: 0,
      geode0: 0, geode1: 0, geode2: 0, geode3: 0, geode4: 0,
      fossil: 0, plate: 0, berry: 0, evo: 0,
      fb: validFb, fbMult, value: 0
    };
    const ceilF = Math.ceil(floorReached);
    if (ceilF < startFloor) return out;

    let priced = 0;
    const mult = 1.2 * ({ 50: 1.05, 75: 1.1, 100: 1.15, 150: 1.3 }[startFloor] || 1);
    const rollMult = 1 + Math.min(1, Math.max(0, mult - 1));
    const fracF = floorReached - (ceilF - 1);

    for (let b = 0; b < 7; b++) {
      const lo = Math.max(startFloor, UG_EV_BANDS[b]);
      const hi = Math.min(ceilF, b < 6 ? UG_EV_BANDS[b + 1] - 1 : ceilF);
      if (lo > hi) continue;
      const fullEnd = hi === ceilF ? hi - 1 : hi;
      let wNorm = Math.max(0, fullEnd - lo + 1);
      let wGuard = Math.max(0, Math.floor(fullEnd / 10) - Math.floor((lo - 1) / 10));
      if (hi === ceilF) {
        const part = Math.min(1, Math.max(0, fracF));
        wNorm += part;
        if (ceilF % 10 === 0) wGuard += part;
      }
      out.money += wNorm * fight[b] * mult;
      out.shards += wGuard * guard[b] * mult;
      const vn = norm[b], vg = grd[b], sn = wNorm * rollMult, sg = wGuard * rollMult;
      priced += sn * vn._priced + sg * vg._priced;
      for (let i = 0; i < keys.length; i++) {
        const k = keys[i];
        out[k] += sn * vn[k] + sg * vg[k];
      }
    }

    // Apply v0.6.31 friendship loot multiplier `(1 + fb)` to money, shards, and all loot items
    if (validFb > 0) {
      for (const k of keys) out[k] *= fbMult;
      priced *= fbMult;
    }
    out.value = out.money + priced;
    return out;
  }

  function scoreUgPayout(goal, ev, floorReached) {
    if (goal === 'mega') return ev.geode4 * 10000 + ev.geode3 * 200 + ev.rare * 10 + floorReached * 0.01;
    if (goal === 'direct' || goal === 'money') return ev.value + ev.rare * 5000;
    if (goal === 'shards') return ev.shards * 1000 + ev.geode3 * 100 + ev.geode4 * 500;
    // Default 'legend' goal: legend geodes (geode3) + supreme geodes (geode4) + rare candies
    return (ev.geode3 + ev.geode4 * 3.5) * 1000 + ev.plate * 150 + ev.rare * 15 + floorReached * 0.02;
  }

  // Decode base64 cost grid from ug.json lazily per biome+species
  const gridCache = new WeakMap();
  function decodeBiomeGrid(ugData, biome, speciesId) {
    if (!ugData?.biomes?.[biome]?.cand) return null;
    let map = gridCache.get(ugData);
    if (!map) {
      map = new Map();
      gridCache.set(ugData, map);
    }
    const key = `${biome}:${speciesId}`;
    if (map.has(key)) return map.get(key);
    const raw = ugData.biomes[biome].cand[speciesId];
    if (!raw) {
      map.set(key, null);
      return null;
    }
    const buf = typeof Buffer !== 'undefined' ? Buffer.from(raw, 'base64') : Uint8Array.from(atob(raw), c => c.charCodeAt(0));
    const arr = new Float32Array(buf.length);
    for (let i = 0; i < buf.length; i++) arr[i] = (buf[i] - 190) / 20;
    map.set(key, arr);
    return arr;
  }

  /**
   * Computes individual combat strength & expected attrition cost in a given Underground biome.
   * Note: In Underground, borrowed friend mons fight at their own level/rank/taste WITHOUT raid statMult
   * (raid statMult BONUS is for Shiny Raids; Underground grants LOOT fb bonus!).
   */
  function evaluateMonBiomeUnit(mon, biome, shCtx, data) {
    const id = +(mon.i ?? mon.id);
    const spRow = data?.bloc?.sp?.[id];
    if (!spRow) return null;
    const baseStats = spRow[0];
    const types = spRow[1] || [];
    const shinyBonus = shCtx ? shCtx.bonus(mon) : (mon.s ? 0.1 : 0);
    // Underground fights at own level/rank/taste (statMult = 1 in Underground!)
    const st = STATS.calcMonStats(mon, baseStats, shinyBonus, { statMult: 1, inZoneNoBoost: false });
    const lv = Math.max(1, Math.min(100, +(mon.l ?? mon.level ?? 1)));
    const rk = Math.max(0, Math.min(5, +(mon.r ?? mon.rank ?? 0)));
    const off = Math.max(st.atk, st.spa);
    const bulk = st.maxHp * Math.sqrt(Math.max(1, st.def) * Math.max(1, st.spd));
    const rawPower = Math.pow(off * bulk * Math.pow(Math.max(1, st.spe), 0.35), 0.3333);

    const ug = data?.ug;
    const grid = ug ? decodeBiomeGrid(ug, biome, id) : null;
    let avgCost = null;
    if (grid && ug?.Q?.length) {
      const bInfo = ug.biomes[biome];
      const nO = bInfo.wild.length + bInfo.guards.length;
      const lq = ug.Q.map(Math.log);
      const sm = ((Math.floor((2 * 100 * lv) / 100) + 5) / 205) * (1 + shinyBonus) * Math.pow(1.15, rk);
      const recStat = STATS.recommendedTasteStat(mon, data);
      const tm = STATS.tasteStatMult(mon.taste, recStat);
      const cm = tm > 0 ? 1 / tm : 1;
      const x = Math.log(Math.max(1e-4, sm / 1.75));
      let idx = 0;
      const nQ = lq.length;
      if (x <= lq[0]) idx = 0;
      else if (x >= lq[nQ - 1]) idx = nQ - 2;
      else {
        while (idx < nQ - 2 && x > lq[idx + 1]) idx++;
      }
      const t = Math.max(0, Math.min(1, (x - lq[idx]) / Math.max(1e-9, lq[idx + 1] - lq[idx])));
      let sum = 0;
      for (let o = 0; o < nO; o++) {
        const a = grid[idx * nO + o];
        const b = grid[(idx + 1) * nO + o];
        sum += Math.exp(a + (b - a) * t) * cm;
      }
      avgCost = sum / Math.max(1, nO);
    } else {
      // Fallback analytical attrition when species is outside pre-baked grid (e.g. regional/form variant)
      let typeAdv = 1.0;
      const tc = data?.bloc?.tc;
      const guards = ug?.biomes?.[biome]?.guards || [];
      if (tc && guards.length) {
        let advSum = 0;
        for (const gid of guards) {
          const gTypes = data?.bloc?.sp?.[gid]?.[1] || [];
          let bestEff = 1;
          for (const t of types) {
            let e = 1;
            for (const gt of gTypes) e *= tc[t]?.[gt] ?? 1;
            if (e > bestEff) bestEff = e;
          }
          advSum += bestEff;
        }
        typeAdv = Math.max(0.5, advSum / guards.length);
      }
      // Electric paralysis immunity bonus (+3% effective survival consistency in status-heavy caves)
      const elecBonus = types.includes('electric') ? 1.03 : 1.0;
      avgCost = 180 / Math.max(1, rawPower * Math.sqrt(typeAdv) * elecBonus);
    }

    return {
      mon,
      id,
      uid: String(mon.u ?? mon.uid),
      types,
      stats: st,
      rawPower,
      avgCost: Math.max(1e-4, avgCost)
    };
  }

  /**
   * Simulates deterministic Underground expedition floor depth for a 3-mon team across `trials` seeded paths.
   */
  function simulateTeamDepth(biome, units, data, startFloor = 1, trials = 24, seedBase = 71) {
    const ug = data?.ug;
    if (!units.length) return { expectedFloor: startFloor - 1, p10: startFloor - 1, p90: startFloor - 1, floors: [] };

    const bInfo = ug?.biomes?.[biome];
    if (!bInfo || !ug?.Q?.length) {
      // Pure analytical deterministic fallback when full ug.json is not provided
      const teamCap = units.reduce((s, u) => s + 1 / u.avgCost, 0);
      const est = Math.min(1000, Math.max(startFloor, Math.round(startFloor + teamCap * 18)));
      return { expectedFloor: est, p10: Math.max(startFloor, est - 15), p90: Math.min(1000, est + 15), floors: [est] };
    }

    const R = ug.rules;
    const F = R.FOE_RANKS;
    const nw = bInfo.wild.length;
    const ng = bInfo.guards.length;
    const nO = nw + ng;
    const lq = ug.Q.map(Math.log);
    const nQ = lq.length;

    const unitProfiles = units.map((u) => {
      const m = u.mon;
      const g = decodeBiomeGrid(ug, biome, u.id);
      const lv = Math.max(1, Math.min(100, +(m.l ?? m.level ?? 1)));
      const rk = Math.max(0, Math.min(5, +(m.r ?? m.rank ?? 0)));
      const shB = m._shinyBonus ?? 0;
      const sm = ((Math.floor((2 * 100 * lv) / 100) + 5) / 205) * (1 + shB) * Math.pow(1.15, rk);
      const recStat = STATS.recommendedTasteStat(m, data);
      const tm = STATS.tasteStatMult(m.taste, recStat);
      const elecImm = u.types.includes('electric') ? 0.985 : 1.0; // v0.6.30 Electric paralysis immunity
      const cm = (tm > 0 ? 1 / tm : 1) * elecImm;
      return { g, lsm: Math.log(Math.max(1e-4, sm)), cm, fallbackCost: u.avgCost };
    });

    function costAgainst(up, oppIdx, logFoeMult) {
      if (!up.g) return up.fallbackCost * Math.exp(logFoeMult * 0.85);
      const x = up.lsm - logFoeMult;
      let idx = 0;
      if (x <= lq[0]) idx = 0;
      else if (x >= lq[nQ - 1]) idx = nQ - 2;
      else {
        while (idx < nQ - 2 && x > lq[idx + 1]) idx++;
      }
      const t = Math.max(0, Math.min(1, (x - lq[idx]) / Math.max(1e-9, lq[idx + 1] - lq[idx])));
      const a = up.g[idx * nO + oppIdx];
      const b = up.g[(idx + 1) * nO + oppIdx];
      return Math.exp(a + (b - a) * t) * up.cm;
    }

    const K = unitProfiles.length;
    const hp = new Float64Array(K);
    const costs = new Float64Array(K);
    const floors = [];

    for (let run = 0; run < trials; run++) {
      const rand = RNG.mulberry32((seedBase + Math.imul(run + 1, 2654435761)) >>> 0);
      hp.fill(1.0);
      let cleared = startFloor - 1;

      for (let f = startFloor; f <= 1000; f++) {
        const L = Math.min(100, Math.round(R.LV0 + (f - 1) * R.STEP));
        const lkLv = L >= 100 ? 1 : (2 * L + 5) / 205;
        const afterM = 1 + Math.max(0, f - (F.FROM + R.RANK_MAX * F.EVERY)) * F.AFTER;
        let lo = 0, hi = 0, frac = 0;
        if (f >= F.FROM) {
          const x = (f - F.FROM) / F.EVERY;
          if (x >= R.RANK_MAX) { lo = R.RANK_MAX; hi = R.RANK_MAX; frac = 0; }
          else { lo = Math.floor(x); hi = lo + 1; frac = x - lo; }
        }
        const ex = f > R.EXTRA_FIGHTS.FROM ? R.EXTRA_FIGHTS.MAX * Math.min(1, (f - R.EXTRA_FIGHTS.FROM) / (R.EXTRA_FIGHTS.TO - R.EXTRA_FIGHTS.FROM)) : 0;
        const nWild = 1 + Math.floor(ex) + (ex % 1 > 0 && rand() < (ex % 1) ? 1 : 0);

        let alive = true;
        const resolveFight = (oppIdx, rk) => {
          const logMult = Math.log(Math.pow(R.RANK_STAT, rk) * afterM * lkLv);
          for (let i = 0; i < K; i++) costs[i] = costAgainst(unitProfiles[i], oppIdx, logMult);
          let rem = 1.0;
          while (rem > 1e-9) {
            let best = -1, bestC = Infinity;
            for (let i = 0; i < K; i++) {
              if (hp[i] > 0 && costs[i] < bestC) { bestC = costs[i]; best = i; }
            }
            if (best < 0) return false;
            const need = bestC * rem;
            if (hp[best] > need) { hp[best] -= need; rem = 0; break; }
            rem -= hp[best] / bestC;
            hp[best] = 0;
          }
          return rem <= 1e-9;
        };

        for (let w = 0; w < nWild; w++) {
          const opp = Math.floor(rand() * nw);
          const rk = frac > 0 && rand() < frac ? hi : lo;
          if (!resolveFight(opp, rk)) { alive = false; break; }
        }
        if (!alive) break;

        const hasCamp = rand() < R.CAMP;
        if (hasCamp) hp.fill(1.0);
        if (f % R.GUARD_EVERY === 0) {
          hp.fill(1.0); // Official rule: camp heal precedes every 10-floor guard
          const gOpp = nw + Math.floor(rand() * ng);
          if (!resolveFight(gOpp, hi)) { alive = false; break; }
        }
        cleared = f;
      }
      floors.push(cleared);
    }

    floors.sort((a, b) => a - b);
    const mean = floors.reduce((s, v) => s + v, 0) / floors.length;
    return {
      expectedFloor: +mean.toFixed(2),
      p10: floors[Math.floor((floors.length - 1) * 0.1)],
      p90: floors[Math.floor((floors.length - 1) * 0.9)],
      floors
    };
  }

  function formatMemberTag(m) {
    return {
      uid: String(m.u ?? m.uid),
      id: +(m.i ?? m.id),
      level: +(m.l ?? m.level ?? 1),
      rank: +(m.r ?? m.rank ?? 0),
      shiny: !!(m.s || m.shiny),
      borrowed: !!m.borrowed,
      ...(m.borrowed ? {
        friendUid: m.friendUid,
        friendName: m.friendName,
        friendshipLevel: m.friendshipLevel,
        friendshipPoints: m.friendshipPoints,
        fbLootBonus: m.lootBonus,
        tag: `好友借用 · ${m.friendName} (+${Math.round((m.lootBonus || 0) * 100)}%掉落)`
      } : {})
    };
  }

  /**
   * Generates top candidate legal 3-mon triples for a biome and solves exact global maximum payout
   * across `themes` (1..10 trips) using Branch-and-Bound with UID bitmask disjointness.
   */
  function solveDisjointTrips(snap, data, opts = {}) {
    const includeFriends = opts.includeFriends !== false;
    const goal = opts.goal || snap?.ugGoal || 'legend';
    const startFloor = [1, 25, 50, 75, 100, 150].includes(+opts.startFloor) ? +opts.startFloor : 1;
    const trials = opts.trials || 16;
    const shCtx = STATS.createShinyBonusContext(snap, data?.species);

    const usedToday = new Set(
      Object.keys(snap?.under?.used || {}).filter(k => snap.under.used[k]).map(String)
    );
    const activeAway = new Set(
      (snap?.under?.slots || []).filter(s => s.rc == null).flatMap(s => (s.mons || []).map(String))
    );
    const held = new Set((opts.holdUids || []).map(String));

    const ownCandidates = (snap?.mons || []).filter((m) => {
      if (!m || m.link89) return false;
      if (m.w && m.w !== 'box' && m.w !== 'team') return false;
      const u = String(m.u);
      return !usedToday.has(u) && !activeAway.has(u) && !held.has(u);
    });

    const friendCandidates = includeFriends
      ? (snap?.borrowedMons || []).filter((m) => {
          if (!m || !m.unlocked) return false;
          const u = String(m.u);
          return !usedToday.has(u) && !activeAway.has(u);
        })
      : [];

    const allPool = [...ownCandidates, ...friendCandidates];
    for (const m of allPool) m._shinyBonus = shCtx.bonus(m);

    const requestedThemes = Array.isArray(opts.themes) && opts.themes.length
      ? opts.themes.filter(b => BIOMES.includes(b))
      : Array.isArray(snap?.under?.next) && snap.under.next.length
      ? snap.under.next.filter(b => BIOMES.includes(b))
      : [opts.biome && BIOMES.includes(opts.biome) ? opts.biome : 'ancient'];

    const maxTrips = Math.max(1, Math.min(10, opts.maxTrips || requestedThemes.length));
    const themes = requestedThemes.slice(0, maxTrips);

    // Map every candidate UID to a dense integer index for BitInt / bitset disjointness
    const uidToIdx = new Map();
    allPool.forEach((m, i) => uidToIdx.set(String(m.u ?? m.uid), i));

    const perBiomeTopK = opts.exhaustive || allPool.length <= 15 ? Infinity : (opts.topTriplesPerBiome || 48);
    const perBiomePoolCap = opts.exhaustive || allPool.length <= 15 ? allPool.length : (opts.poolCapPerBiome || 16);

    const triplesByBiome = new Map();
    for (const biome of new Set(themes)) {
      const units = allPool
        .map(m => evaluateMonBiomeUnit(m, biome, shCtx, data))
        .filter(Boolean);

      // Keep top own mons + top borrowed mons so high-fb borrowed mons are never prematurely pruned before fb evaluation!
      const ownUnits = units.filter(u => !u.mon.borrowed).sort((a, b) => a.avgCost - b.avgCost);
      const lentUnits = units.filter(u => u.mon.borrowed).sort((a, b) => (a.avgCost / (1 + (a.mon.lootBonus || 0))) - (b.avgCost / (1 + (b.mon.lootBonus || 0))));

      const selectedUnits = opts.exhaustive || allPool.length <= 15
        ? units
        : [
            ...ownUnits.slice(0, perBiomePoolCap),
            ...lentUnits.slice(0, Math.min(8, lentUnits.length))
          ];

      // Pre-score triples rapidly using harmonic survival + (1 + fb) upper bound, then evaluate top triples with exact path simulator
      const rawTriples = [];
      const nU = selectedUnits.length;
      for (let i = 0; i < nU - 2; i++) {
        const u0 = selectedUnits[i];
        const t1 = [u0.mon];
        if (!LEGAL.isTeamLegal(t1, LEGAL.RULESETS.UNDERGROUND)) continue;
        for (let j = i + 1; j < nU - 1; j++) {
          const u1 = selectedUnits[j];
          if (!LEGAL.canAddToTeam(t1, u1.mon, LEGAL.RULESETS.UNDERGROUND)) continue;
          const t2 = [u0.mon, u1.mon];
          for (let k = j + 1; k < nU; k++) {
            const u2 = selectedUnits[k];
            if (!LEGAL.canAddToTeam(t2, u2.mon, LEGAL.RULESETS.UNDERGROUND)) continue;
            const teamMons = [u0.mon, u1.mon, u2.mon];
            const fb = SLIM.calcTeamUndergroundFb(teamMons);
            const quickCap = (1 / u0.avgCost + 1 / u1.avgCost + 1 / u2.avgCost) * (1 + fb);
            rawTriples.push({ units: [u0, u1, u2], teamMons, fb, quickCap });
          }
        }
      }

      rawTriples.sort((a, b) => b.quickCap - a.quickCap);
      const evalSlice = Number.isFinite(perBiomeTopK) ? rawTriples.slice(0, perBiomeTopK * 2) : rawTriples;

      const evaluated = evalSlice.map((tr) => {
        const sim = simulateTeamDepth(biome, tr.units, data, startFloor, trials);
        const ev = calcUgLootEV(sim.expectedFloor, startFloor, tr.fb);
        const payout = scoreUgPayout(goal, ev, sim.expectedFloor);
        let mask = 0n;
        for (const m of tr.teamMons) {
          const bit = uidToIdx.get(String(m.u ?? m.uid));
          mask |= (1n << BigInt(bit));
        }
        return {
          biome,
          biomeZh: BIOME_ZH[biome] || biome,
          startFloor,
          expectedFloor: sim.expectedFloor,
          p10: sim.p10,
          p90: sim.p90,
          fb: tr.fb,
          lootMultiplier: +(1 + tr.fb).toFixed(2),
          hasBorrowed: tr.teamMons.some(m => !!m.borrowed),
          expectedLoot: ev,
          payoutScore: +payout.toFixed(4),
          mask,
          team: tr.teamMons.map(formatMemberTag)
        };
      });

      evaluated.sort((a, b) => b.payoutScore - a.payoutScore || b.expectedFloor - a.expectedFloor);
      triplesByBiome.set(biome, Number.isFinite(perBiomeTopK) ? evaluated.slice(0, perBiomeTopK) : evaluated);
    }

    // Exact Branch-and-Bound over disjoint 3-mon triples across `themes[0..T-1]`
    const T = themes.length;
    const lists = themes.map(b => triplesByBiome.get(b) || []);
    const suffixUpper = new Float64Array(T + 1);
    for (let t = T - 1; t >= 0; t--) {
      suffixUpper[t] = suffixUpper[t + 1] + (lists[t][0]?.payoutScore || 0);
    }

    let bestTotal = -1;
    let bestChoice = [];
    let nodesVisited = 0;
    const curChoice = [];

    function dfs(step, usedMask, accScore) {
      if (accScore + suffixUpper[step] <= bestTotal + 1e-9) return;
      if (step === T) {
        if (accScore > bestTotal) {
          bestTotal = accScore;
          bestChoice = curChoice.slice();
        }
        return;
      }
      nodesVisited++;
      const candidates = lists[step];
      let placedAny = false;
      for (let i = 0; i < candidates.length; i++) {
        const cand = candidates[i];
        if (accScore + cand.payoutScore + suffixUpper[step + 1] <= bestTotal + 1e-9) break; // Sorted descending -> prune entire tail!
        if ((usedMask & cand.mask) !== 0n) continue;
        placedAny = true;
        curChoice.push(cand);
        dfs(step + 1, usedMask | cand.mask, accScore + cand.payoutScore);
        curChoice.pop();
      }
      // Allow partial assignment when player box has fewer than 3*(step+1) Pokémon
      if (!placedAny) {
        dfs(step + 1, usedMask, accScore);
      }
    }

    dfs(0, 0n, 0);

    const cleanTrips = bestChoice.map(({ mask: _mask, ...rest }) => rest);

    return {
      goal,
      themes,
      trips: cleanTrips,
      totalPayoutScore: +(Math.max(0, bestTotal)).toFixed(4),
      usedBorrowedCount: cleanTrips.filter(t => t.hasBorrowed).length,
      nodesVisited
    };
  }

  /**
   * Main entry point: solves BOTH friend-assisted optimal plan AND own-only fallback.
   */
  function solveUndergroundOptimal(snap, data, opts = {}) {
    const ownOnlyFallback = solveDisjointTrips(snap, data, { ...opts, includeFriends: false });
    const hasUnlockedFriends = (snap?.borrowedMons || []).some(m => m && m.unlocked);
    const optimal = hasUnlockedFriends && opts.includeFriends !== false
      ? solveDisjointTrips(snap, data, { ...opts, includeFriends: true })
      : ownOnlyFallback;

    return {
      kind: 'underground',
      optimal,
      ownOnlyFallback,
      friendGainScore: +(optimal.totalPayoutScore - ownOnlyFallback.totalPayoutScore).toFixed(4),
      usedFriendLend: optimal.usedBorrowedCount > 0,
      unlockedFriendMonsCount: (snap?.borrowedMons || []).filter(m => m && m.unlocked).length
    };
  }

  function getUndergroundGraduation(precomputedUg, scope = 'obtainable') {
    const mode = scope === 'all' ? 'all' : 'obtainable';
    return precomputedUg?.[mode] || null;
  }

  return Object.freeze({
    BIOMES,
    BIOME_ZH,
    calcUgLootEV,
    scoreUgPayout,
    evaluateMonBiomeUnit,
    simulateTeamDepth,
    solveUndergroundOptimal,
    getUndergroundGraduation
  });
});
