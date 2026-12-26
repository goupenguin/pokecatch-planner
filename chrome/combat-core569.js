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

  // VX581: Single-source shared constants & primitives (deduplicated from bloc.js / cf.js / calc.js / core.js).
  const TYPE_ZH = Object.freeze({
    normal: '一般', fire: '火', water: '水', grass: '草', electric: '电', ice: '冰',
    fighting: '格斗', poison: '毒', ground: '地面', flying: '飞行', psychic: '超能力', bug: '虫',
    rock: '岩石', ghost: '幽灵', dragon: '龙', dark: '恶', steel: '钢', fairy: '妖精'
  });

  const TASTE_ITEM = Object.freeze({
    atk: '红色宝可方块', def: '黄色宝可方块', spa: '蓝色宝可方块',
    spd: '绿色宝可方块', spe: '粉红色宝可方块', all: '所有颜色宝可方块', rb: '彩虹宝可方块'
  });

  // Event-team legality (Candy Factory & Pokébloc Boss): 1 Mega, 1 per FORMS.single group, Reshiram/Zekrom/Kyurem pair locks.
  const EV_SB = new Set([386, 479, 487, 492, 493, 641, 642, 645, 646, 648, 649, 720]);
  const EV_MEGA = new Set([70031, 70061, 70062, 70091, 70151, 70181, 70651, 70801, 70941, 71151, 71271, 71301, 71421, 71501, 71502, 71811, 72081, 72121, 72141, 72291, 72481, 72541, 72571, 72601, 72821, 73021, 73031, 73061, 73081, 73101, 73191, 73231, 73341, 73541, 73591, 73621, 73731, 73761, 73801, 73811, 73821, 73831, 73841, 74281, 74451, 74481, 74601, 74751, 75311, 77191]);
  const EV_KBUF = new Int32Array(12);

  function evSingle(id) {
    const b = id >= 1000 ? (id / 100) | 0 : id;
    return EV_SB.has(b) ? b : 0;
  }

  function evKey(m) {
    if (EV_MEGA.has(m.i)) return 'mega';
    const sg = evSingle(m.i);
    return sg ? 'single:' + sg : (m.s ? 'shiny:' : 'mon:') + m.i;
  }

  function evKeyNum(m) {
    const id = m.i;
    if (EV_MEGA.has(id)) return -1;
    const b = id >= 1000 ? (id / 100) | 0 : id;
    if (EV_SB.has(b)) return -10 - b;
    return (id << 1) | (m.s ? 1 : 0);
  }

  function evLegal(team) {
    const n = team.length;
    const ks = n <= 12 ? EV_KBUF : new Int32Array(n);
    for (let i = 0; i < n; i++) {
      const m = team[i], k = evKeyNum(m);
      for (let j = 0; j < i; j++) if (ks[j] === k) return false;
      ks[i] = k;
      const id = m.i;
      if (k === -1) {
        const base = ((id - 70000) / 10) | 0;
        for (let j = 0; j < n; j++) if (team[j].i === base) return false;
      } else if (id === 643) {
        for (let j = 0; j < n; j++) if (team[j].i === 64602) return false;
      } else if (id === 644) {
        for (let j = 0; j < n; j++) if (team[j].i === 64601) return false;
      }
    }
    return true;
  }

  function fnv1a(s) {
    let h = 2166136261;
    for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
    return h >>> 0;
  }

  function pmRng(seed) {
    let r = seed % 2147483647 || 1;
    return () => (r = r * 16807 % 2147483647) / 2147483647;
  }

  // Official TASTES.eff continuous curve (MAX=25, CAP=0.2, LIN=0.4).
  function tasteCurve(n) {
    const o = Math.min(Math.max(+n || 0, 0), 25) / 25;
    return 0.2 * ((1 - 0.4) * (1 - (1 - o) ** 2) + 0.4 * o);
  }

  function tasteMult(ta, k, dis) {
    if (!ta || k === 'hp') return 1;
    const d = dis === undefined ? 0.2 : dis;
    return 1 + tasteCurve((ta.up && ta.up[k]) || 0) - (k === ta.h ? d : 0);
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

  // Integer ranks are common. Elite over-cap scaling can give a fractional rank.
  const rankPowers590 = Float64Array.from({length: 6}, (_, r) => 1.15 ** r);
  function rankScale590(base, rank) {
    return base === 1.15 && rank >= 0 && rank <= 5 && Number.isInteger(rank)
      ? rankPowers590[rank] : base ** rank;
  }

  function chapterIndex590(chapters) {
    const gyms = [], eggs = [];
    chapters.forEach((chapter, i) => {
      for (const step of chapter.steps || []) {
        if (step.kind === 'gym' && step.badge) gyms.push([i, step.badge]);
        for (const [key, item] of Object.entries(step.loot || {}))
          if (item?.eggs && item.badge) eggs.push([key, item.badge]);
      }
    });
    let unlocked, checked = [];
    function ensureBadges(state) {
      const badges = state.badges;
      if (unlocked === state.unlocked && badges.length === checked.length) {
        let i = 0;
        while (i < badges.length && badges[i] === checked[i]) i++;
        if (i === badges.length) return;
      }
      for (const [idx, badge] of gyms) {
        if (idx >= (state.unlocked || 0)) break;
        if (!badges.includes(badge)) badges.push(badge);
      }
      checked = badges.slice();
      unlocked = state.unlocked;
    }
    return {gyms, eggs, ensureBadges};
  }

  // Chapter definitions are static in a worker. Unlocking a region and changing
  // badges (even a same-length replacement) both affect the next gym.
  function levelCap590(story, cfg) {
    const original = story.levelCap;
    const open = [];
    let unlocked, badges, value;
    return function levelCap(adv) {
      const regions = story.REGIONS, list = adv?.badges;
      if (!Array.isArray(list)) return original.call(story, adv);
      if (badges && unlocked === adv.unlocked && open.length === regions.length && badges.length === list.length &&
          open.max === cfg.MAX_LEVEL && open.done === cfg.LEAGUE_DONE_CAP &&
          open.margin === cfg.LEVEL_CAP_MARGIN && open.league === cfg.LEAGUE_CAP_MARGIN) {
        let i = 0, j = 0;
        while (i < list.length && badges[i] === list[i]) i++;
        while (j < open.length && open[j] === regions[j].open) j++;
        if (i === list.length && j === open.length) return value;
      }
      value = original.call(story, adv);
      badges = list.slice();
      unlocked = adv.unlocked;
      open.length = regions.length;
      for (let i = 0; i < open.length; i++) open[i] = regions[i].open;
      open.max = cfg.MAX_LEVEL;
      open.done = cfg.LEAGUE_DONE_CAP;
      open.margin = cfg.LEVEL_CAP_MARGIN;
      open.league = cfg.LEAGUE_CAP_MARGIN;
      return value;
    };
  }

  // Per engine, never per player. Only immutable move metadata goes in this table.
  // learnOf(m, true) returns the DEX array by identity only for unrestricted units.
  // Read the live level, status, HP, battle multiplier and weather on each call.
  function battleMoves590(a, stat, ratioFirst) {
    const game = a.Game, cfg = a.CONFIG, matrix = buildEffMatrix(a.TYPE_CHART);
    const lists = new Map();
    function moves(m) {
      if (m.learn || !Number.isInteger(m.level) || m.level < 0 || m.level > 100) return null;
      const dex = game.DEX[m.id], rows = game.learnOf(m, true);
      if (rows !== dex.learnAll) return null;
      const code = m.id * 128 + m.level;
      let list = lists.get(code);
      if (list && list.rows === rows) return list;
      list = [];
      list.rows = rows;
      for (let i = 0; i < rows.length; i++) {
        const row = rows[i], key = row[1];
        if (row[0] > m.level || cfg.MOVE_BLACKLIST.includes(key)) continue;
        const move = a.MOVES[key], power = move ? game.movePower(key, m) : 0;
        if (power <= 0) continue;
        const {type, cat, name} = move;
        const acc = game.moveAcc(key, m), stab = dex.types.includes(type) ? 1.5 : 1;
        list.push({obj:{key,name,type,cat,power,acc}, phys:cat === 'phys', min:game.minPower(key),
          ti:TYPE_ID[type] ?? -1, stab, accStab:acc / 100 * stab});
      }
      if (lists.size >= 4096) lists.clear();
      lists.set(code, list);
      return list;
    }
    // A null result here requests the original path, including struggle and custom moves.
    function best(m, target, node) {
      if (Array.isArray(target)) return null;
      const list = moves(m);
      if (!list || a.WEATHER?.current?.(node) ||
          (!ratioFirst && (node?.weatherDamage || a.WEATHER?.nightHere?.(node)))) return null;
      const types = game.DEX[target.id].types;
      const d0 = TYPE_ID[types[0]] ?? -1, d1 = TYPE_ID[types[1]] ?? -1;
      const x = game.statsOf(m), y = game.statsOf(target), level = 2 * game.lvl(m) / 5 + 2;
      const atk = x.atk * stat(m,'atk'), spa = x.spa * stat(m,'spa');
      const def = Math.max(1, y.def * stat(target,'def')), spd = Math.max(1, y.spd * stat(target,'spd'));
      const ra = atk / def, rs = spa / spd;
      let score = 0, winner = null;
      for (let i = 0; i < list.length; i++) {
        const v = list[i], p = level * v.obj.power;
        // The giant engine divides after multiplying. Changing the order can break ties.
        const hit = ratioFirst ? p * (v.phys ? ra : rs) : p * (v.phys ? atk : spa) / (v.phys ? def : spd);
        const value = (hit / 50 + 2) * v.accStab * clampEff(effByIds(matrix, v.ti, d0, d1));
        if (value > score) { score = value; winner = v.obj; }
      }
      return winner && {...winner};
    }
    // undefined means unsupported, null means no guaranteed KO. In replay mode
    // keep the ordered thresholds instead of choosing against the current HP.
    function finish(m, target, node, ally, scale, hp, thresholds) {
      const list = moves(m);
      if (!list) return undefined;
      // Sort once per learnset. Stable ties keep the original learn order.
      const order = list.priority ??= list.slice().sort((x, y) =>
        y.obj.acc - x.obj.acc || y.obj.power - x.obj.power);
      const types = game.DEX[target.id].types;
      const d0 = TYPE_ID[types[0]] ?? -1, d1 = TYPE_ID[types[1]] ?? -1;
      const x = game.statsOf(m), y = game.statsOf(target), lv = game.lvl(m), dl = game.lvl(target);
      const level = 2 * lv / 5 + 2, gap = cfg.LEVEL_GAP === 1.06 && Number.isInteger(lv - dl)
        ? levelGap(lv, dl) : cfg.LEVEL_GAP ** (lv - dl);
      const atk = x.atk * stat(m,'atk'), spa = x.spa * stat(m,'spa');
      const def = y.def * stat(target,'def'), spd = y.spd * stat(target,'spd');
      const weather = node?.weatherDamage || a.WEATHER?.nightHere?.(node) || a.WEATHER?.current?.(node);
      let high = -Infinity;
      for (let i = 0; i < order.length; i++) {
        const v = order[i], mv = v.obj;
        const eff = clampEff(effByIds(matrix, v.ti, d0, d1));
        if (eff === 0) continue;
        const stab = weather ? v.stab * (a.WEATHER.damageMult(node, mv.type) ?? 1) : v.stab;
        const base = level * v.min * (v.phys ? atk : spa) / (v.phys ? def : spd) / 50 + 2;
        const raw = Math.max(1, Math.floor(base * stab * eff * gap * .85));
        const min = ally ? raw : Math.max(1, Math.round(raw * scale));
        if (thresholds) {
          // Lower-priority moves with no additional reach cannot be selected.
          if (min > high) { thresholds.push({mv:{...mv}, min}); high = min; }
        } else if (min >= hp) return {att:m, mv:{...mv}};
      }
      return null;
    }
    return {best, finish};
  }

  const api = Object.freeze({
    rankScale590,
    chapterIndex590,
    levelCap590,
    battleMoves590,
    VERSION: '5.5.0-core581',
    TYPES,
    TYPE_ID,
    TYPE_ZH,
    TASTE_ITEM,
    DEFAULT_EFF,
    LEVEL_GAP,
    EV_SB,
    EV_MEGA,
    RULES,
    levelGap,
    buildEffMatrix,
    rawEffMatrix,
    effByIds,
    clampEff,
    doubleSwitchScore,
    stallTiebreak,
    evSingle,
    evKey,
    evKeyNum,
    evLegal,
    fnv1a,
    pmRng,
    tasteCurve,
    tasteMult
  });

  G.PCPCombatCore569 = api;
  if (typeof module === 'object' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : self);
