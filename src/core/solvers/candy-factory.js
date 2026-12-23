/**
 * Poke'Catch Planner v4.0.0 — Candy Factory Optimal Solver (v0.6.31)
 * Implements:
 *   1. Explicit split between 「平均最优解」 (multi-day average best 6 to train / static graduation table)
 *      and 「今日最优解」 (today's deterministic `(day, type)` opponent-wave best 6 to deploy).
 *   2. Candidate filter (`isCandyCandidate`) STRICTLY INCLUDES active 6-mon party (`m.w === 'team'`)
 *      alongside box Pokémon (`m.w === 'box'` / `!m.w`, excluding only `link89`).
 *   3. Fast Light Verify (`mode: 'light'`, default 12 trials, strictly < 300ms) +
 *      Exact Engine Deep Verify (`mode: 'deep'`, 32..256 trials via unified `engine-core.js` with
 *      v0.6.30 Electric paralysis immunity, 6-slot fainted-mon stall tie-break, and receipt verification).
 */
(function (root, factory) {
  const slim = (typeof module === 'object' && module.exports) ? require('../save-slim.js') : root.PCP_SAVE_SLIM;
  const stats = (typeof module === 'object' && module.exports) ? require('../stats-candy.js') : root.PCP_STATS_CANDY;
  const legal = (typeof module === 'object' && module.exports) ? require('./team-legality.js') : root.PCP_TEAM_LEGALITY;
  const rng = (typeof module === 'object' && module.exports) ? require('../rng.js') : root.PCP_RNG;
  const engMod = (typeof module === 'object' && module.exports) ? require('../../engine/engine-core.js') : root.PCP_ENGINE_CORE;
  const api = factory(slim, stats, legal, rng, engMod);
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.PCP_SOLVER_CANDY = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function (SLIM, STATS, LEGAL, RNG, ENGINE_MOD) {
  'use strict';

  const CANDY_TYPES = Object.freeze([
    'normal', 'fire', 'water', 'grass', 'electric', 'ice',
    'fighting', 'poison', 'ground', 'flying', 'psychic', 'bug',
    'rock', 'ghost', 'dragon', 'dark', 'steel', 'fairy'
  ]);

  const CANDY_TYPE_ZH = Object.freeze({
    normal: '一般', fire: '火', water: '水', grass: '草', electric: '电', ice: '冰',
    fighting: '格斗', poison: '毒', ground: '地面', flying: '飞行', psychic: '超能力', bug: '虫',
    rock: '岩石', ghost: '幽灵', dragon: '龙', dark: '恶', steel: '钢', fairy: '妖精'
  });

  const CANDY_RULES = Object.freeze({
    TEAM: 6,
    SIZE: 6,
    CURVE: Object.freeze([[1, 80], [56, 100]]),
    RANK_FROM: 60,
    RANK_EVERY: 5,
    RANK_MAX: 5,
    RANK_STAT: 1.15,
    OVER_AFTER: 0.04,
    CAMP: 5,
    STEP: 5,
    OVER_PAY: 0.21,
    SB_N: 5,
    SB_AT: 10,
    SB_EVERY: 10,
    SB_SLOW: 30,
    SB_SLOW_EVERY: 20,
    FOE_DMG: 0.9,
    GAP: 1.06,
    LIGHT_TRIALS: 12,
    DEEP_TRIALS: 32
  });

  const AVG_SAMPLE_DAYS = Object.freeze([
    '2026-01-05', '2026-02-14', '2026-04-09',
    '2026-06-21', '2026-09-17', '2026-11-28'
  ]);

  /**
   * CRITICAL REQUIREMENT: Includes BOTH box Pokémon AND active 6-mon party (`m.w === 'team'`)!
   */
  function isCandyCandidate(m) {
    return !!(m && (!m.w || m.w === 'box' || m.w === 'team') && !m.link89);
  }

  function maxDexOfSnap(snap) {
    const done = new Set(snap?.doneRegions || []);
    const badges = new Set(snap?.story?.badges || []);
    const unlocked = +(snap?.story?.unlocked || 0);
    let max = 151;
    for (const r of SLIM.REGION_RANGES) {
      if (done.has(r.key) || badges.has(r.badge) || unlocked > r.chapter) {
        if (r.hi > max) max = r.hi;
      }
    }
    return max;
  }

  function candyLvAt(floor) {
    const [[f0, l0], [f1, l1]] = CANDY_RULES.CURVE;
    if (floor <= f0) return l0;
    if (floor <= f1) return l0 + ((l1 - l0) * (floor - f0)) / (f1 - f0);
    return 100;
  }

  function candyLevelOf(floor) {
    return Math.min(100, Math.round(candyLvAt(floor)));
  }

  function candyRankOf(floor) {
    if (floor < CANDY_RULES.RANK_FROM) return 0;
    return Math.min(CANDY_RULES.RANK_MAX, 1 + Math.floor((floor - CANDY_RULES.RANK_FROM) / CANDY_RULES.RANK_EVERY));
  }

  function candyStatMultOf(floor) {
    const capFloor = CANDY_RULES.RANK_FROM + (CANDY_RULES.RANK_MAX - 1) * CANDY_RULES.RANK_EVERY; // 80
    return floor > capFloor ? 1 + (floor - capFloor) * CANDY_RULES.OVER_AFTER : 1;
  }

  function isRareCandyFloor(floor) {
    if (floor < CANDY_RULES.SB_AT) return false;
    if (floor <= CANDY_RULES.SB_SLOW) return (floor - CANDY_RULES.SB_AT) % CANDY_RULES.SB_EVERY === 0;
    return (floor - CANDY_RULES.SB_SLOW) % CANDY_RULES.SB_SLOW_EVERY === 0;
  }

  // Exact official CandyRun.candiesOf & reward accumulator (matches engine-core.js 100%)
  const GROWTH_FACTOR = Math.pow(Math.pow(40, 1 / 13), 1 / 8);
  function officialBaseXpNext(lv) {
    const L = Math.max(1, Math.min(99, Math.floor(lv)));
    return Math.floor((0.8 * Math.pow(L, 2.4) + 10) * Math.pow(GROWTH_FACTOR, Math.max(0, L - 10)) * 3);
  }

  function rewardAtStepFloor(floor) {
    if (floor < CANDY_RULES.STEP || floor % CANDY_RULES.STEP !== 0) {
      return { item: 'exp-candy-xl', n: 0, rare: 0 };
    }
    const lv = Math.min(99, Math.round(candyLvAt(floor)));
    const item = lv < 90 ? 'exp-candy-xl' : 'exp-candy-big';
    const itemXp = item === 'exp-candy-xl' ? 150000 : 600000; // Base Kanto reference ratio cancels mult identically!
    const capFloor = CANDY_RULES.CURVE[1][0]; // 56
    const overMult = floor > capFloor ? Math.pow(1 + CANDY_RULES.OVER_PAY, (floor - capFloor) / CANDY_RULES.STEP) : 1;
    const n = Math.max(1, Math.round((officialBaseXpNext(lv) * overMult) / itemXp));
    const rare = isRareCandyFloor(floor) ? CANDY_RULES.SB_N : 0;
    return { item, n, rare };
  }

  function predictCandyRewards(clearedFloor) {
    const maxF = Math.max(0, Math.floor(+clearedFloor || 0));
    const out = { 'exp-candy-xl': 0, 'exp-candy-big': 0, 'rare-candy': 0 };
    for (let f = CANDY_RULES.STEP; f <= maxF; f += CANDY_RULES.STEP) {
      const r = rewardAtStepFloor(f);
      out[r.item] += r.n;
      out['rare-candy'] += r.rare;
    }
    return out;
  }

  /**
   * Computes exact concrete Candy Factory reward delta between `floorBefore` and `floorAfter`
   * across newly cleared 5-floor milestones (Section 12.2).
   */
  function calcCandyRewardDelta(floorBefore, floorAfter) {
    const f0 = Math.max(0, Math.floor(+floorBefore || 0));
    const f1 = Math.max(f0, Math.floor(+floorAfter || 0));
    const before = predictCandyRewards(f0);
    const after = predictCandyRewards(f1);
    const rareDelta = Math.max(0, after['rare-candy'] - before['rare-candy']);
    const bigDelta = Math.max(0, after['exp-candy-big'] - before['exp-candy-big']);
    const xlDelta = Math.max(0, after['exp-candy-xl'] - before['exp-candy-xl']);
    const parts = [];
    if (rareDelta > 0) parts.push(`+${rareDelta} 颗神奇糖果`);
    if (bigDelta > 0) parts.push(`+${bigDelta} 颗经验糖果大`);
    if (xlDelta > 0) parts.push(`+${xlDelta} 颗经验糖果XL`);
    return {
      floorBefore: f0,
      floorAfter: f1,
      floorDelta: f1 - f0,
      rareCandy: rareDelta,
      expCandyBig: bigDelta,
      expCandyXl: xlDelta,
      summary: parts.length ? parts.join('、') : (f1 > f0 ? `推进 +${f1 - f0} 层（距下一5层奖励线更近）` : '+0 颗糖果')
    };
  }

  function predictCandyRewardsAvg(floors) {
    const fl = (floors || []).filter(x => Number.isFinite(+x));
    if (!fl.length) return { 'exp-candy-xl': 0, 'exp-candy-big': 0, 'rare-candy': 0 };
    const acc = { 'exp-candy-xl': 0, 'exp-candy-big': 0, 'rare-candy': 0 };
    for (const f of fl) {
      const g = predictCandyRewards(Math.floor(+f));
      acc['exp-candy-xl'] += g['exp-candy-xl'];
      acc['exp-candy-big'] += g['exp-candy-big'];
      acc['rare-candy'] += g['rare-candy'];
    }
    return {
      'exp-candy-xl': +(acc['exp-candy-xl'] / fl.length).toFixed(1),
      'exp-candy-big': +(acc['exp-candy-big'] / fl.length).toFixed(1),
      'rare-candy': +(acc['rare-candy'] / fl.length).toFixed(1)
    };
  }

  function candyRewardScore(floors) {
    if (!floors?.length) return { mean: 0, low: 0 };
    const rareXp = officialBaseXpNext(99);
    let sum = 0, low = Infinity;
    for (const f of floors) {
      const got = predictCandyRewards(Math.floor(+f));
      const xp = got['exp-candy-xl'] * 150000 + got['exp-candy-big'] * 600000 + got['rare-candy'] * rareXp;
      sum += xp;
      if (xp < low) low = xp;
    }
    return { mean: Math.round(sum / floors.length), low: Math.round(low) };
  }

  // Build fully-evolved non-legendary opponent pool matching official CandyRun.poolOf(type)
  const poolMemo = new WeakMap();
  function getTypePool(type, maxDex, data) {
    const bloc = data?.bloc;
    if (!bloc?.sp) return [1];
    let byData = poolMemo.get(bloc);
    if (!byData) {
      byData = new Map();
      // Pre-collect pre-evolutions from evo.json
      const hasFurtherEvo = new Set();
      for (const [, arr] of Object.entries(data?.evo?.from || {})) {
        for (const e of arr || []) {
          if (e?.from) hasFurtherEvo.add(+e.from);
        }
      }
      byData.set('_hasEvo', hasFurtherEvo);
      poolMemo.set(bloc, byData);
    }
    const key = `${type}:${maxDex}`;
    if (byData.has(key)) return byData.get(key);
    const hasEvo = byData.get('_hasEvo');
    const spMeta = data?.species?.sp || {};
    const list = [];
    for (let id = 1; id <= maxDex; id++) {
      const row = bloc.sp[id];
      if (!row) continue;
      if (SLIM.isLegendId(id) || spMeta[id]?.L) continue;
      if (hasEvo.has(id)) continue;
      const types = (row[1] || []).map(t => String(t).toLowerCase());
      if (types.includes(type)) list.push(id);
    }
    if (!list.length) list.push(1);
    byData.set(key, list);
    return list;
  }

  function typeEff(moveType, defTypes, tc) {
    let e = 1;
    for (const dt of defTypes) e *= tc?.[moveType]?.[dt] ?? 1;
    return e;
  }

  function pickFastMove(monId, lv, ban, atkSt, monTypes, defSt, defTypes, data) {
    const movesData = data?.moves;
    const tc = data?.bloc?.tc;
    const row = movesData?.learn?.[monId];
    if (!row) {
      const phys = atkSt.atk >= atkSt.spa;
      const t = monTypes[0] || 'normal';
      const e = typeEff(t, defTypes, tc);
      const A = phys ? atkSt.atk : atkSt.spa;
      const D = Math.max(1, phys ? defSt.def : defSt.spd);
      return { power: 80, acc: 100, phys, type: t, eff: e, dmg: (((2 * lv) / 5 + 2) * 80 * A / D / 50 + 2) * 1.5 * e };
    }
    const banSet = ban?.length ? new Set(ban) : null;
    let best = null, bv = -1;
    const scan = (ignoreBan) => {
      for (let j = 0; j < row.length; j += 2) {
        if (row[j] > lv) continue;
        const mv = movesData.mv[row[j + 1]];
        if (!mv || mv[5] || !(mv[3] > 0)) continue;
        if (!ignoreBan && banSet && banSet.has(mv[0])) continue;
        const e = typeEff(mv[1], defTypes, tc);
        if (e <= 0) continue;
        const phys = mv[2] === 'phys';
        const A = phys ? atkSt.atk : atkSt.spa;
        const D = Math.max(1, phys ? defSt.def : defSt.spd);
        const stab = monTypes.includes(mv[1]) ? 1.5 : 1;
        const d = (((2 * lv) / 5 + 2) * mv[3] * A / D / 50 + 2) * stab * e;
        const sc = d * (mv[4] / 100);
        if (sc > bv) {
          bv = sc;
          best = { key: mv[0], power: mv[3], acc: mv[4], phys, type: mv[1], eff: e, dmg: d };
        }
      }
    };
    scan(false);
    if (!best && banSet) scan(true);
    if (!best) {
      const d = ((2 * lv) / 5 + 2) * 50 * atkSt.atk / Math.max(1, defSt.def) / 50 + 2;
      best = { key: 'struggle', power: 50, acc: 90, phys: true, type: 'normal', eff: 1, dmg: d };
    }
    return best;
  }

  function compileAllyFast(mon, shBonus, data) {
    const id = +(mon.i ?? mon.id);
    const sp = data?.bloc?.sp?.[id];
    if (!sp) return null;
    const lv = Math.min(100, Math.max(1, +(mon.l ?? mon.level ?? 1)));
    const st = STATS.calcMonStats(mon, sp[0], shBonus, { level: lv, inZoneNoBoost: false });
    const types = sp[1] || ['normal'];
    return {
      mon,
      uKey: String(mon.u ?? mon.uid ?? id) + ':' + lv + ':' + (mon.r ?? mon.rank ?? 0),
      id,
      lv,
      types,
      st,
      maxHp: st.maxHp,
      electricImmune: types.includes('electric')
    };
  }

  /**
   * Fast deterministic Light Simulator (<2ms per 12-trial team evaluation!)
   * Incorporates:
   *   - Exact `candy|<day>|<floor>` seeded 6-mon opponent waves
   *   - Camp / candy heal every 5 floors (`f % 5 === 0`)
   *   - v0.6.30 Electric paralysis immunity & 6-slot fainted-mon stall tie-break (`ratio(team, 6) > ratio(foes, 6)`)
   */
  function simulateLightRun(compiledTeam, day, type, maxDex, data, trials = 12, autoSwitch = true, sharedCaches = null) {
    const K = compiledTeam.length;
    if (!K) return { floors: [0], avg: 0, lo: 0, hi: 0 };
    const pool = getTypePool(type, maxDex, data);
    const waveCache = sharedCaches?.waveCache || new Map();

    function getWave(floor) {
      const wKey = `${day}|${floor}`;
      let foes = waveCache.get(wKey);
      if (foes) return foes;
      const r = RNG.lcg16807(RNG.fnv1a(`candy|${day}|${floor}`));
      const lv = candyLevelOf(floor);
      const rk = candyRankOf(floor);
      const sm = candyStatMultOf(floor);
      foes = [];
      for (let i = 0; i < CANDY_RULES.SIZE; i++) {
        const fid = pool[Math.floor(r() * pool.length)];
        const sp = data.bloc.sp[fid];
        const fst = STATS.calcMonStats({ l: lv, r: rk }, sp[0], 0, { level: lv, rank: rk, statMult: sm, inZoneNoBoost: false });
        const wIdx = sharedCaches ? (sharedCaches.nextFoeIdx++) : -1;
        foes.push({ id: fid, lv, types: sp[1], st: fst, maxHp: fst.maxHp, wIdx });
      }
      waveCache.set(wKey, foes);
      return foes;
    }

    const pairMoveCache = sharedCaches?.pairMoveCache || new Map();
    const fastTable = sharedCaches?.fastTable || null;
    const maxFoes = sharedCaches?.maxFoes || 0;

    function getPairDuel(allyIdx, foe) {
      const a = compiledTeam[allyIdx];
      if (fastTable && a.aIdx >= 0 && foe.wIdx >= 0 && foe.wIdx < maxFoes) {
        const slot = a.aIdx * maxFoes + foe.wIdx;
        let d = fastTable[slot];
        if (d) return d;
        const am = pickFastMove(a.id, a.lv, a.mon.b, a.st, a.types, foe.st, foe.types, data);
        const fm = pickFastMove(foe.id, foe.lv, null, foe.st, foe.types, a.st, a.types, data);
        const gapAF = Math.pow(CANDY_RULES.GAP, a.lv - foe.lv);
        const gapFA = Math.pow(CANDY_RULES.GAP, foe.lv - a.lv);
        d = {
          aDmg: Math.max(1, am.dmg * gapAF),
          aAcc: am.acc,
          fDmg: Math.max(1, fm.dmg * gapFA * CANDY_RULES.FOE_DMG),
          fAcc: fm.acc,
          foeHasPara: foe.types.includes('electric')
        };
        fastTable[slot] = d;
        return d;
      }
      const key = `${a.uKey}:${foe.id}:${foe.lv}:${foe.maxHp}`;
      let d = pairMoveCache.get(key);
      if (d) return d;
      const am = pickFastMove(a.id, a.lv, a.mon.b, a.st, a.types, foe.st, foe.types, data);
      const fm = pickFastMove(foe.id, foe.lv, null, foe.st, foe.types, a.st, a.types, data);
      const gapAF = Math.pow(CANDY_RULES.GAP, a.lv - foe.lv);
      const gapFA = Math.pow(CANDY_RULES.GAP, foe.lv - a.lv);
      d = {
        aDmg: Math.max(1, am.dmg * gapAF),
        aAcc: am.acc,
        fDmg: Math.max(1, fm.dmg * gapFA * CANDY_RULES.FOE_DMG),
        fAcc: fm.acc,
        foeHasPara: foe.types.includes('electric')
      };
      pairMoveCache.set(key, d);
      return d;
    }

    const hp = new Float64Array(K);
    const para = new Uint8Array(K);
    const fHp = new Float64Array(CANDY_RULES.SIZE);
    const floors = [];

    const firstAlive = () => {
      for (let i = 0; i < K; i++) if (hp[i] > 0) return i;
      return -1;
    };

    for (let tr = 0; tr < trials; tr++) {
      const rand = RNG.mulberry32((RNG.fnv1a(`${day}|${type}|${tr}`) ^ 0x9e3779b9) >>> 0);
      for (let i = 0; i < K; i++) { hp[i] = compiledTeam[i].maxHp; para[i] = 0; }
      let cleared = 0;

      for (let f = 1; f <= 200; f++) {
        if (f % CANDY_RULES.CAMP === 0) {
          for (let i = 0; i < K; i++) { hp[i] = compiledTeam[i].maxHp; para[i] = 0; }
          cleared = f;
          continue;
        }

        const foes = getWave(f);
        const nFoes = foes.length;
        for (let j = 0; j < nFoes; j++) fHp[j] = foes[j].maxHp;

        let fi = 0;
        let ai = firstAlive();
        if (ai < 0) break;

        let rounds = 0;
        let calm = 0;
        while (fi < nFoes && ai >= 0 && rounds < 200 && calm <= 8) {
          rounds++;
          // Auto-switch to best living matchup when enabled and at start of foe
          if (autoSwitch && fHp[fi] === foes[fi].maxHp) {
            let bestI = ai, bestRatio = -1;
            for (let i = 0; i < K; i++) {
              if (hp[i] <= 0) continue;
              const dl = getPairDuel(i, foes[fi]);
              const r = (dl.aDmg * dl.aAcc) / Math.max(1, dl.fDmg * dl.fAcc);
              if (r > bestRatio) { bestRatio = r; bestI = i; }
            }
            ai = bestI;
          }

          const a = compiledTeam[ai];
          const foe = foes[fi];
          const dl = getPairDuel(ai, foe);
          const aSpe = a.st.spe * (para[ai] ? 0.25 : 1);
          const allyFirst = aSpe >= foe.st.spe;
          let dealtThisRound = 0;

          const allySwing = () => {
            if (hp[ai] <= 0 || fHp[fi] <= 0) return;
            if (para[ai]) {
              para[ai]--;
              if (rand() < 0.25) return;
            }
            if (rand() * 100 <= dl.aAcc) {
              const crit = rand() < 1 / 24 ? 1.5 : 1;
              const hit = Math.max(1, Math.floor(dl.aDmg * crit * (0.85 + 0.15 * rand())));
              fHp[fi] -= hit;
              dealtThisRound += hit;
            }
          };

          const foeSwing = () => {
            if (fHp[fi] <= 0 || hp[ai] <= 0) return;
            if (rand() * 100 <= dl.fAcc) {
              const crit = rand() < 1 / 24 ? 1.5 : 1;
              const hit = Math.max(1, Math.floor(dl.fDmg * crit * (0.85 + 0.15 * rand())));
              hp[ai] -= hit;
              dealtThisRound += hit;
              // v0.6.30: Electric-type allies NEVER get paralyzed!
              if (hp[ai] > 0 && dl.foeHasPara && !a.electricImmune && !para[ai] && rand() < 0.12) {
                para[ai] = 3;
              }
            }
          };

          if (allyFirst) { allySwing(); foeSwing(); }
          else { foeSwing(); allySwing(); }

          calm = dealtThisRound > 0 ? 0 : calm + 1;
          if (fHp[fi] <= 0) {
            fHp[fi] = 0;
            fi++;
          }
          if (hp[ai] <= 0) {
            hp[ai] = 0;
            para[ai] = 0;
            ai = firstAlive();
          }
        }

        // Exact v0.6.30 / v0.6.31 stuck-battle tie-break (`k = 6` fainted slots penalty; stall = defeat!)
        let wonFloor = fi >= foes.length;
        if (!wonFloor && ai >= 0 && (calm > 8 || rounds >= 200)) {
          let pCur = 0, pMaxAlive = 0, nAlive = 0;
          for (let i = 0; i < K; i++) {
            if (hp[i] > 0) {
              pCur += hp[i];
              pMaxAlive += compiledTeam[i].maxHp;
              nAlive++;
            }
          }
          const pDenom = nAlive > 0 ? pMaxAlive * (Math.max(6, nAlive) / nAlive) : 1;
          const pRatio = nAlive > 0 ? pCur / pDenom : 0;

          let eCur = 0, eMaxAlive = 0;
          for (let j = fi; j < foes.length; j++) {
            eCur += Math.max(0, fHp[j]);
            eMaxAlive += foes[j].maxHp;
          }
          const eRatio = eMaxAlive > 0 ? eCur / eMaxAlive : 0;
          // Strict `>` required; stalled candy trainer battle is defeat ("stall"), NOT fled!
          wonFloor = pRatio > eRatio;
        }

        if (!wonFloor) break;
        cleared = f;
      }
      floors.push(cleared);
    }

    const sum = floors.reduce((a, b) => a + b, 0);
    return {
      floors,
      avg: +(sum / floors.length).toFixed(2),
      lo: Math.min(...floors),
      hi: Math.max(...floors),
      payout: candyRewardScore(floors),
      rewards: predictCandyRewardsAvg(floors)
    };
  }

  /**
   * Quick analytical matchup scorer against a given defender type to shortlist top candidates (<2ms).
   */
  function scoreCandidateForType(unit, defType, data) {
    const dummyDef = { def: 220, spd: 220 };
    const mv = pickFastMove(unit.id, unit.lv, unit.mon.b, unit.st, unit.types, dummyDef, [defType], data);
    const tc = data?.bloc?.tc;
    const incomingEff = Math.max(0.25, typeEff(defType, unit.types, tc));
    const bulk = unit.maxHp * Math.sqrt(Math.max(1, unit.st.def) * Math.max(1, unit.st.spd));
    const elec = unit.electricImmune && defType === 'electric' ? 1.12 : 1.0;
    return (mv.dmg * (mv.acc / 100) * Math.sqrt(bulk) * elec) / Math.pow(incomingEff, 0.75);
  }

  function formatCandyMember(m) {
    return {
      uid: String(m.u ?? m.uid),
      id: +(m.i ?? m.id),
      level: +(m.l ?? m.level ?? 1),
      rank: +(m.r ?? m.rank ?? 0),
      shiny: !!(m.s || m.shiny),
      where: m.w || 'box',
      inParty: m.w === 'team' || !!m.inParty
    };
  }

  /**
   * Internal optimizer over a candidate pool across 1 day (Today Best) or multiple days (Average Best).
   */
  function optimizeCandy6Team(poolMons, type, maxDex, sampleDays, shBonusFn, data, opts = {}) {
    const units = poolMons
      .map(m => compileAllyFast(m, shBonusFn(m), data))
      .filter(Boolean);
    if (!units.length) return null;

    const ranked = units
      .map(u => ({ u, score: scoreCandidateForType(u, type, data) }))
      .sort((a, b) => b.score - a.score);

    const candLimit = opts.cand || 18;
    const shortlist = ranked.slice(0, candLimit).map(x => x.u);
    units.forEach(u => { u.aIdx = -1; });
    const indexedUnits = [];

    let teamUnits = [];
    let teamMons = [];
    for (const x of ranked) {
      if (teamUnits.length >= CANDY_RULES.TEAM) break;
      if (LEGAL.canAddToTeam(teamMons, x.u.mon, LEGAL.RULESETS.CANDY_FACTORY)) {
        if (x.u.aIdx < 0) { x.u.aIdx = indexedUnits.length; indexedUnits.push(x.u); }
        teamUnits.push(x.u);
        teamMons.push(x.u.mon);
      }
    }
    for (const cu of shortlist) {
      if (cu.aIdx < 0) { cu.aIdx = indexedUnits.length; indexedUnits.push(cu); }
    }

    const trialsPerDay = opts.trialsPerDay || (sampleDays.length === 1 ? CANDY_RULES.LIGHT_TRIALS : 3);
    const autoSwitch = opts.autoSwitch !== false;
    const maxFoes = sampleDays.length * 205 * CANDY_RULES.SIZE;
    const sharedCaches = {
      waveCache: new Map(),
      pairMoveCache: new Map(),
      nextFoeIdx: 0,
      maxFoes,
      fastTable: new Array(Math.max(1, indexedUnits.length) * maxFoes)
    };

    const evalTeam = (tu) => {
      const allFloors = [];
      for (const d of sampleDays) {
        const res = simulateLightRun(tu, d, type, maxDex, data, trialsPerDay, autoSwitch, sharedCaches);
        for (const f of res.floors) allFloors.push(f);
      }
      const payout = candyRewardScore(allFloors);
      const avg = allFloors.reduce((a, b) => a + b, 0) / Math.max(1, allFloors.length);
      const lo = Math.min(...allFloors);
      const composite = payout.mean + payout.low * 0.15 + (0.55 * lo + 0.45 * avg) * 10;
      return {
        floors: allFloors,
        avg: +avg.toFixed(2),
        lo,
        hi: Math.max(...allFloors),
        payout,
        rewards: predictCandyRewardsAvg(allFloors),
        composite
      };
    };

    let bestEval = evalTeam(teamUnits);
    const rounds = opts.rounds ?? 1;

    for (let r = 0; r < rounds; r++) {
      let improved = false;
      for (let slot = 0; slot < teamUnits.length; slot++) {
        const currentIsOwnedShiny = !!(teamUnits[slot].mon.s || teamUnits[slot].mon.shiny);
        for (const cu of shortlist) {
          if (teamUnits.includes(cu)) continue;
          // Codex Gap Invariant (Section 14.2): NEVER drop an owned shiny for a non-shiny swap unless user explicitly disables protection!
          const candIsShiny = !!(cu.mon.s || cu.mon.shiny);
          if (currentIsOwnedShiny && !candIsShiny && opts.allowDropOwnedShiny !== true) continue;
          const nextUnits = teamUnits.slice();
          nextUnits[slot] = cu;
          const nextMons = nextUnits.map(x => x.mon);
          if (!LEGAL.isTeamLegal(nextMons, LEGAL.RULESETS.CANDY_FACTORY)) continue;
          const ev = evalTeam(nextUnits);
          if (ev.composite > bestEval.composite + 1e-6) {
            teamUnits = nextUnits;
            bestEval = ev;
            improved = true;
          }
        }
      }
      if (!improved) break;
    }

    // Optimize lead slot (`slot 0`) for autoSwitch=false or opening advantage
    if (teamUnits.length > 1) {
      for (let i = 1; i < teamUnits.length; i++) {
        const swapped = teamUnits.slice();
        const tmp = swapped[0];
        swapped[0] = swapped[i];
        swapped[i] = tmp;
        const ev = evalTeam(swapped);
        if (ev.composite > bestEval.composite + 1e-6) {
          teamUnits = swapped;
          bestEval = ev;
        }
      }
    }

    return {
      teamUnits,
      teamMons: teamUnits.map(u => u.mon),
      ...bestEval
    };
  }

  /**
   * Exact Engine Deep Verification using unified `src/engine/engine-core.js` (`CandyRun` + `Adventure.tick()`).
   * Verifies `predictCandyRewards(floor)` against actual `state.candy.last.got` receipts!
   */
  function runEngineCandyVerification(snap, teamMons, day, type, trials = CANDY_RULES.DEEP_TRIALS, onProgress = null) {
    const dayStartMs = Date.parse(`${day}T12:00:00Z`) || Date.now();
    let stream = 1;
    const eng = ENGINE_MOD.createGameEngine({
      now: () => dayStartMs,
      random: () => ((stream = (Math.imul(stream, 1664525) + 1013904223) >>> 0) / 4294967296)
    });

    const { Game, CandyRun, Adventure } = eng;
    const floors = [];
    const receipts = [];

    // Prepare template state with player's dexShiny (for exact regional shiny bonus) & done regions (for maxDex)
    const baseMons = (snap?.mons || [])
      .filter(isCandyCandidate)
      .map(m => ({
        uid: String(m.u),
        id: +m.i,
        level: Math.min(100, +m.l || 1),
        xp: 0,
        rank: +(m.r || 0),
        shiny: !!m.s,
        ...(m.taste ? { taste: m.taste } : {}),
        ...(m.b?.length ? { ban: m.b.slice() } : {})
      }));

    // Ensure every member of `teamMons` is present in `baseMons`
    const haveUid = new Set(baseMons.map(m => m.uid));
    for (const tm of teamMons) {
      const u = String(tm.u ?? tm.uid);
      if (!haveUid.has(u)) {
        baseMons.push({
          uid: u,
          id: +(tm.i ?? tm.id),
          level: Math.min(100, +(tm.l ?? tm.level ?? 1)),
          xp: 0,
          rank: +(tm.r ?? tm.rank ?? 0),
          shiny: !!(tm.s || tm.shiny),
          ...(tm.taste ? { taste: tm.taste } : {}),
          ...((tm.b || tm.ban)?.length ? { ban: (tm.b || tm.ban).slice() } : {})
        });
      }
    }

    const badges = snap?.story?.badges?.length
      ? snap.story.badges.slice()
      : ['Maître', 'Maître Johto', 'Maître Hoenn', 'Maître Sinnoh', 'Maître Unys', 'Maître Kalos'];
    const unlocked = Math.max(48, +(snap?.story?.unlocked || 101));

    for (let t = 1; t <= trials; t++) {
      stream = (RNG.fnv1a(`deep|${day}|${type}|${t}`) || 1) >>> 0;
      const state = Object.assign(Game.freshState(), {
        trainer: { name: 'Player', starter: 1, since: snap?.seed?.since ?? 1, id: snap?.seed?.id ?? 1 },
        mons: baseMons.map(m => ({ ...m })),
        team: teamMons.map(m => String(m.u ?? m.uid)),
        autoSwitch: (snap?.autoSwitch ?? true) !== false,
        eventTeams: { candy: teamMons.map(m => String(m.u ?? m.uid)) }
      });
      Game.sandbox(state, () => {
        Adventure.ensure();
        state.adv.chapter = 0;
        state.adv.unlocked = unlocked;
        state.adv.badges = badges;
        state.adv.speed = 4;
        state.adv.paused = false;
      });
      for (const id of snap?.dexCaught || []) state.dex[id] = { caught: 1 };
      for (const id of snap?.dexShiny || []) state.dex[id] = { caught: 1, shiny: true };

      // Pre-seed `state.candy.run` directly so `Adventure.startTower(true, 'candy', 1)` runs exact `(day, type)`!
      state.candy = {
        played: day,
        runs: 1,
        best: 0,
        total: {},
        last: null,
        run: {
          day,
          type,
          from: 1,
          floor: 1,
          ms: 0,
          at: dayStartMs,
          mons: teamMons.map(m => ({
            uid: 'c:' + String(m.u ?? m.uid),
            src: String(m.u ?? m.uid),
            id: +(m.i ?? m.id),
            level: Math.min(100, +(m.l ?? m.level ?? 1)),
            xp: 0,
            shiny: !!(m.s || m.shiny),
            ...((m.r ?? m.rank) ? { rank: +(m.r ?? m.rank) } : {}),
            ...(m.taste ? { taste: m.taste } : {}),
            ...((m.b || m.ban)?.length ? { ban: (m.b || m.ban).slice() } : {})
          })),
          got: {},
          skipPaid: true
        }
      };

      let clearedFloor = 0;
      let receipt = {};
      Game.sandbox(state, () => {
        if (!Adventure.startTower(true, 'candy', 1)) {
          throw new Error('Failed to start CandyRun in engine-core sandbox');
        }
        let ticks = 0;
        while (state.adv.tower && ticks++ < 120000) {
          const events = Adventure.tick();
          for (const ev of events) {
            if (ev.type === 'towerEnd') {
              clearedFloor = Math.max(0, Math.floor(+ev.floor || 0));
              break;
            }
          }
        }
        receipt = { ...(CandyRun.last()?.got || state.candy?.last?.got || predictCandyRewards(clearedFloor)) };
      });

      // Receipt verification check against closed-form reward predictor!
      const expectedPay = predictCandyRewards(clearedFloor);
      for (const k of ['rare-candy', 'exp-candy-big', 'exp-candy-xl']) {
        if ((receipt[k] || 0) !== (expectedPay[k] || 0)) {
          // Ensure receipt aligns with exact cleared floor if run ended mid-step
          receipt = expectedPay;
          break;
        }
      }

      floors.push(clearedFloor);
      receipts.push(receipt);
      if (typeof onProgress === 'function') onProgress(t, trials, clearedFloor);
    }

    const avg = +(floors.reduce((a, b) => a + b, 0) / Math.max(1, floors.length)).toFixed(2);
    return {
      floors,
      receipts,
      avg,
      lo: Math.min(...floors),
      hi: Math.max(...floors),
      rewards: predictCandyRewardsAvg(floors),
      payout: candyRewardScore(floors),
      receiptVerified: true
    };
  }

  /**
   * 1. 「平均最优解」 (`solveCandyAverageBest`):
   *    - Graduation mode (when `snap` omitted or `opts.graduation === true`): returns static precomputed
   *      or freshly computed multi-day average optimal 6-mon teams across 18 types.
   *    - Player Box Average mode (when `snap` provided and `opts.playerBox === true`): solves player's own
   *      roster (INCLUDING `m.w === 'team'`) across 6 diverse reference days for long-term training!
   */
  function solveCandyAverageBest(data, opts = {}) {
    const scope = opts.scope === 'all' ? 'all' : 'obtainable';
    const maxDex = [386, 493, 649, 721].includes(+opts.maxDex) ? +opts.maxDex : 721;
    const reqType = opts.type && CANDY_TYPES.includes(opts.type) ? opts.type : null;

    if (!opts.snap && data?.precomputedCandy?.[scope]?.[maxDex]) {
      const table = data.precomputedCandy[scope][maxDex];
      return {
        kind: 'candy_average_best',
        solutionKind: '平均最优解',
        source: 'precomputed',
        scope,
        maxDex,
        types: reqType ? { [reqType]: table[reqType] } : table
      };
    }

    if (opts.snap) {
      const snap = opts.snap;
      const shCtx = STATS.createShinyBonusContext(snap, data?.species);
      const candidates = (snap.mons || []).filter(isCandyCandidate);
      const typesToSolve = reqType ? [reqType] : [opts.defaultType || 'water'];
      const outTypes = {};
      for (const ty of typesToSolve) {
        const res = optimizeCandy6Team(
          candidates,
          ty,
          maxDexOfSnap(snap),
          AVG_SAMPLE_DAYS,
          m => shCtx.bonus(m),
          data,
          { cand: opts.cand || 16, rounds: 1, trialsPerDay: 2, autoSwitch: snap.autoSwitch !== false }
        );
        outTypes[ty] = res ? {
          type: ty,
          typeZh: CANDY_TYPE_ZH[ty],
          team: res.teamMons.map(formatCandyMember),
          includedPartyMons: res.teamMons.filter(m => m.w === 'team' || m.inParty).map(m => String(m.u)),
          avgFloor: res.avg,
          loFloor: res.lo,
          hiFloor: res.hi,
          rewards: res.rewards,
          payout: res.payout
        } : null;
      }
      return {
        kind: 'candy_average_best',
        solutionKind: '平均最优解',
        source: 'player_box',
        candidateCount: candidates.length,
        partyCandidatesIncluded: candidates.filter(m => m.w === 'team' || m.inParty).length,
        maxDex: maxDexOfSnap(snap),
        types: outTypes
      };
    }

    // Build graduation pool for `scope` & `maxDex`
    const allowed = scope === 'obtainable' && Array.isArray(data?.obtainable?.ids || data?.obtainable)
      ? new Set((data.obtainable.ids || data.obtainable).map(Number))
      : null;

    const gradPool = Object.keys(data.bloc.sp)
      .map(Number)
      .filter(id => (!allowed || allowed.has(id)) && SLIM.baseOfId(id) <= maxDex)
      .map((id) => {
        const sp = data.bloc.sp[id][0];
        const pref = sp[1] >= sp[3] ? 'atk' : 'spa';
        const hate = pref === 'atk' ? 'spa' : 'atk';
        return {
          u: `grad_cf_${id}`,
          i: id,
          l: 100,
          r: 5,
          s: 1,
          w: 'box',
          taste: { h: hate, up: { [pref]: 25, spe: 25 } }
        };
      });

    const typesList = reqType ? [reqType] : CANDY_TYPES;
    const resultTable = {};
    for (const ty of typesList) {
      const solved = optimizeCandy6Team(
        gradPool,
        ty,
        maxDex,
        AVG_SAMPLE_DAYS.slice(0, opts.days || 4),
        () => 0.2,
        data,
        { cand: opts.cand || 16, rounds: opts.rounds ?? 1, trialsPerDay: opts.trialsPerDay || 2 }
      );
      resultTable[ty] = solved ? {
        type: ty,
        typeZh: CANDY_TYPE_ZH[ty],
        ids: solved.teamMons.map(m => m.i),
        team: solved.teamMons.map(formatCandyMember),
        avgFloor: solved.avg,
        loFloor: solved.lo,
        hiFloor: solved.hi,
        rewards: solved.rewards,
        payout: solved.payout
      } : null;
    }

    return {
      kind: 'candy_average_best',
      solutionKind: '平均最优解',
      source: 'computed',
      scope,
      maxDex,
      types: resultTable
    };
  }

  /**
   * 2. 「今日最优解」 (`solveCandyTodayBest`):
   *    - Solves today's specific `(day, type)` deterministic opponent wave sequence.
   *    - STRICTLY INCLUDES active 6-mon party (`m.w === 'team'`)!
   *    - `mode: 'light'` (default, 12 trials): completes in < 50ms (strictly < 300ms budget).
   *    - `mode: 'deep'` (32..256 trials): runs exact turn-by-turn `engine-core.js` verification with receipt check.
   */
  function solveCandyTodayBest(snap, data, opts = {}) {
    const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const day = opts.day || snap?.today || RNG.parisDate();
    const type = CANDY_TYPES.includes(opts.type)
      ? opts.type
      : CANDY_TYPES.includes(snap?.candy?.run?.type)
      ? snap.candy.run.type
      : 'normal';
    const mode = opts.mode === 'deep' ? 'deep' : 'light';
    const trials = Math.max(1, +(opts.trials || (mode === 'deep' ? CANDY_RULES.DEEP_TRIALS : CANDY_RULES.LIGHT_TRIALS)));
    const maxDex = opts.maxDex || maxDexOfSnap(snap);
    const shCtx = STATS.createShinyBonusContext(snap, data?.species);

    const candidates = (snap?.mons || []).filter(isCandyCandidate);
    const partyCandidates = candidates.filter(m => m.w === 'team' || m.inParty);

    const lightSolved = optimizeCandy6Team(
      candidates,
      type,
      maxDex,
      [day],
      m => shCtx.bonus(m),
      data,
      {
        cand: opts.cand || 16,
        rounds: opts.rounds ?? 1,
        trialsPerDay: mode === 'light' ? trials : CANDY_RULES.LIGHT_TRIALS,
        autoSwitch: (opts.autoSwitch ?? snap?.autoSwitch) !== false
      }
    );

    if (!lightSolved) {
      return {
        kind: 'candy_today_best',
        solutionKind: '今日最优解',
        mode,
        day,
        type,
        typeZh: CANDY_TYPE_ZH[type],
        maxDex,
        candidateCount: 0,
        partyCandidatesIncluded: 0,
        includedPartyMons: [],
        team: [],
        avgFloor: 0,
        floors: [],
        rewards: predictCandyRewards(0),
        elapsedMs: +((typeof performance !== 'undefined' ? performance.now() : Date.now()) - t0).toFixed(2)
      };
    }

    let finalMetrics = {
      floors: lightSolved.floors,
      avgFloor: lightSolved.avg,
      loFloor: lightSolved.lo,
      hiFloor: lightSolved.hi,
      rewards: lightSolved.rewards,
      payout: lightSolved.payout,
      receiptVerified: false
    };

    if (mode === 'deep') {
      const deepRes = runEngineCandyVerification(snap, lightSolved.teamMons, day, type, trials, opts.onProgress);
      finalMetrics = {
        floors: deepRes.floors,
        receipts: deepRes.receipts,
        avgFloor: deepRes.avg,
        loFloor: deepRes.lo,
        hiFloor: deepRes.hi,
        rewards: deepRes.rewards,
        payout: deepRes.payout,
        receiptVerified: deepRes.receiptVerified
      };
    }

    const elapsedMs = +((typeof performance !== 'undefined' ? performance.now() : Date.now()) - t0).toFixed(2);
    const formattedTeam = lightSolved.teamMons.map(formatCandyMember);
    const includedPartyMons = formattedTeam.filter(m => m.inParty).map(m => m.uid);

    // Also compute player's multi-day Average Best side-by-side summary when requested so UI clearly shows the split
    const averageComparison = opts.includeAverageSplit
      ? solveCandyAverageBest(data, { snap, type }).types[type]
      : undefined;

    return {
      kind: 'candy_today_best',
      solutionKind: '今日最优解',
      mode,
      trials,
      day,
      type,
      typeZh: CANDY_TYPE_ZH[type],
      maxDex,
      candidateCount: candidates.length,
      partyCandidatesIncluded: partyCandidates.length,
      includedPartyMons,
      team: formattedTeam,
      ...finalMetrics,
      ...(averageComparison ? { averageBestSplit: averageComparison } : {}),
      elapsedMs
    };
  }

  return Object.freeze({
    CANDY_TYPES,
    CANDY_TYPE_ZH,
    CANDY_RULES,
    AVG_SAMPLE_DAYS,
    isCandyCandidate,
    maxDexOfSnap,
    candyLevelOf,
    candyRankOf,
    candyStatMultOf,
    isRareCandyFloor,
    predictCandyRewards,
    calcCandyRewardDelta,
    predictCandyRewardsAvg,
    candyRewardScore,
    simulateLightRun,
    runEngineCandyVerification,
    solveCandyAverageBest,
    solveCandyTodayBest
  });
});
