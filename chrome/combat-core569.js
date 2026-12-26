/* Poke'Catch Planner 5.0 · Single-Source Combat Kernel (0.6.332 parity + TypedArray fast path)
 * Shared by calc.js, tower-engine.js, candy-engine.js, giant-engine.js, workers and audit tools.
 * Pure, read-only, zero DOM dependencies. */
(function (G) {
  'use strict';

  const TYPES = Object.freeze([
    'normal', 'fire', 'water', 'electric', 'grass', 'ice',
    'fighting', 'poison', 'ground', 'flying', 'psychic', 'bug',
    'rock', 'ghost', 'dragon', 'dark', 'steel', 'fairy'
  ]);

  const TYPE_ID = Object.create(null);
  for (let i = 0; i < TYPES.length; i++) TYPE_ID[TYPES[i]] = i;

  // Canonical 0.6.332 Gen 6+ type chart (row = attacking type, col = defending type).
  const DEFAULT_EFF = (() => {
    const m = new Float32Array(324);
    m.fill(1);
    const set = (a, list, v) => {
      const r = TYPE_ID[a] * 18;
      for (let i = 0; i < list.length; i++) m[r + TYPE_ID[list[i]]] = v;
    };
    set('normal', ['rock', 'steel'], 0.5); set('normal', ['ghost'], 0);
    set('fire', ['fire', 'water', 'rock', 'dragon'], 0.5); set('fire', ['grass', 'ice', 'bug', 'steel'], 2);
    set('water', ['water', 'grass', 'dragon'], 0.5); set('water', ['fire', 'ground', 'rock'], 2);
    set('electric', ['electric', 'grass', 'dragon'], 0.5); set('electric', ['water', 'flying'], 2); set('electric', ['ground'], 0);
    set('grass', ['fire', 'grass', 'poison', 'flying', 'bug', 'dragon', 'steel'], 0.5); set('grass', ['water', 'ground', 'rock'], 2);
    set('ice', ['fire', 'water', 'ice', 'steel'], 0.5); set('ice', ['grass', 'ground', 'flying', 'dragon'], 2);
    set('fighting', ['poison', 'flying', 'psychic', 'bug', 'fairy'], 0.5); set('fighting', ['normal', 'ice', 'rock', 'dark', 'steel'], 2); set('fighting', ['ghost'], 0);
    set('poison', ['poison', 'ground', 'rock', 'ghost'], 0.5); set('poison', ['grass', 'fairy'], 2); set('poison', ['steel'], 0);
    set('ground', ['grass', 'bug'], 0.5); set('ground', ['fire', 'electric', 'poison', 'rock', 'steel'], 2); set('ground', ['flying'], 0);
    set('flying', ['electric', 'rock', 'steel'], 0.5); set('flying', ['grass', 'fighting', 'bug'], 2);
    set('psychic', ['psychic', 'steel'], 0.5); set('psychic', ['fighting', 'poison'], 2); set('psychic', ['dark'], 0);
    set('bug', ['fire', 'fighting', 'poison', 'flying', 'ghost', 'steel', 'fairy'], 0.5); set('bug', ['grass', 'psychic', 'dark'], 2);
    set('rock', ['fighting', 'ground', 'steel'], 0.5); set('rock', ['fire', 'ice', 'flying', 'bug'], 2);
    set('ghost', ['dark'], 0.5); set('ghost', ['psychic', 'ghost'], 2); set('ghost', ['normal'], 0);
    set('dragon', ['steel'], 0.5); set('dragon', ['dragon'], 2); set('dragon', ['fairy'], 0);
    set('dark', ['fighting', 'dark', 'fairy'], 0.5); set('dark', ['psychic', 'ghost'], 2);
    set('steel', ['fire', 'water', 'electric', 'steel'], 0.5); set('steel', ['ice', 'rock', 'fairy'], 2);
    set('fairy', ['fire', 'poison', 'steel'], 0.5); set('fairy', ['fighting', 'dragon', 'dark'], 2);
    return m;
  })();

  // Precomputed 1.06^(aLv - dLv) LUT for delta in [-100, +100].
  const LEVEL_GAP = Float64Array.from({ length: 201 }, (_, i) => Math.pow(1.06, i - 100));

  function levelGap(aLv, dLv) {
    const d = aLv - dLv;
    return d >= -100 && d <= 100 ? LEVEL_GAP[100 + d] : Math.pow(1.06, d);
  }

  function buildEffMatrix(tc) {
    if (!tc) return DEFAULT_EFF;
    const m = new Float32Array(324);
    m.fill(1);
    for (let a = 0; a < 18; a++) {
      const row = tc[TYPES[a]];
      if (!row) continue;
      const base = a * 18;
      for (let d = 0; d < 18; d++) {
        const v = row[TYPES[d]];
        if (v !== undefined) m[base + d] = v;
      }
    }
    return m;
  }

  // Fast 18x18 flat lookup using Float32Array; exact match to nested tc[atk][def].
  function rawEffMatrix(matrix, atkType, defTypes) {
    const ai = TYPE_ID[atkType];
    if (ai === undefined) return 1;
    const base = ai * 18;
    const n = defTypes.length;
    if (n === 1) {
      const d0 = TYPE_ID[defTypes[0]];
      return d0 === undefined ? 1 : matrix[base + d0];
    }
    if (n === 2) {
      const d0 = TYPE_ID[defTypes[0]], d1 = TYPE_ID[defTypes[1]];
      const m0 = d0 === undefined ? 1 : matrix[base + d0];
      const m1 = d1 === undefined ? 1 : matrix[base + d1];
      return m0 * m1;
    }
    let e = 1;
    for (let i = 0; i < n; i++) {
      const di = TYPE_ID[defTypes[i]];
      if (di !== undefined) e *= matrix[base + di];
    }
    return e;
  }

  // Pre-encoded pair lookup (integer type IDs: 0..17, or -1 for single-type second slot).
  function effByIds(matrix, atkId, defId0, defId1) {
    if (atkId < 0) return 1;
    const base = atkId * 18;
    const m0 = defId0 >= 0 ? matrix[base + defId0] : 1;
    return defId1 >= 0 ? m0 * matrix[base + defId1] : m0;
  }

  function clampEff(v) {
    return v > 4 ? 4 : v < 0 ? 0 : v;
  }

  // Official 0.6.332 Battle Tower & Candy Factory double-battle harmonic switch score:
  // score = log2(max(1/out) / sum(1/in)) - weaknessPenalty(maxInWeak: 4x -> 1.5, 2x -> 0.5)
  const DOUBLE_WEAK_PENALTY = Object.freeze({ 4: 1.5, 2: 0.5 });
  function doubleSwitchScore(outTicks, inTicks, maxWeak) {
    let maxOutInv = 0;
    for (let i = 0; i < outTicks.length; i++) {
      const inv = 1 / Math.max(0.001, outTicks[i]);
      if (inv > maxOutInv) maxOutInv = inv;
    }
    let sumInInv = 0;
    for (let i = 0; i < inTicks.length; i++) {
      sumInInv += 1 / Math.max(0.001, inTicks[i]);
    }
    const pen = maxWeak >= 4 ? 1.5 : maxWeak >= 2 ? 0.5 : 0;
    return Math.log2(Math.max(1e-9, maxOutInv) / Math.max(1e-9, sumInInv)) - pen;
  }

  // Official 0.6.332 STALL_ROUNDS / MAX_ROUNDS tiebreaker scaled by TEAM_SIZE.
  function stallTiebreak(allyHpRatioSum, foeHpRatioSum, teamSize) {
    const scale = Math.max(1, teamSize | 0);
    return (allyHpRatioSum / scale) >= (foeHpRatioSum / scale);
  }

  const RULES = Object.freeze({
    gameVersion: '0.6.332',
    auditedBuilds: Object.freeze(['109dfe8b29', 'c66a5bfb29', '6c8ff59690', 'e2057e16bb']),
    darkraiOverride: Object.freeze({ id: 491, add: Object.freeze([28, 'dark-void']), remove: Object.freeze(['hypnosis']) }),
    poisonGasAcc: 75,
    psycheWeather: Object.freeze({ psychic: 1.1 }),
    nightGhostDarkScopes: Object.freeze(['adventure', 'night-legend-zones']),
    legendPityStart: 250,
    legendPityStep: 0.001,
    shinyOffersMax: 3,
    tradeHighDemandMins: 120,
    gemShards: Object.freeze([5, 10, 20, 50]),
    towerAbove: 10,
    cfLeagueChapters: Object.freeze([96, 77, 60, 43, 25]),
    doubleWeakPenalty: DOUBLE_WEAK_PENALTY
  });

  const api = Object.freeze({
    VERSION: '5.0.0-core569',
    TYPES,
    TYPE_ID,
    DEFAULT_EFF,
    LEVEL_GAP,
    RULES,
    levelGap,
    buildEffMatrix,
    rawEffMatrix,
    effByIds,
    clampEff,
    doubleSwitchScore,
    stallTiebreak
  });

  G.PCPCombatCore569 = api;
  if (typeof module === 'object' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : self);
