/**
 * Poke'Catch Planner v4.0.0 — Exact Stats, Taste, Duplicate-Catch XP, Graduation Filter,
 * Carry Exclusion & Floating Smart Candy Line Calculator
 * Pure deterministic math aligned 100% to Poke'Catch v0.6.30 / v0.6.31.
 */
(function (root, factory) {
  const slim = (typeof module === 'object' && module.exports) ? require('./save-slim.js') : root.PCP_SAVE_SLIM;
  const api = factory(slim);
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.PCP_STATS_CANDY = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function (SLIM) {
  'use strict';

  const YELLOW_LINES = Object.freeze([98, 91, 85, 79, 73, 67]);
  const RED_LINES = Object.freeze([100, 100, 96, 89, 83, 77]);
  const FLOOR_LINES = Object.freeze([82, 76, 70, 65, 60, 55]);
  const REGION_XP = Object.freeze({ kanto: 1.0, johto: 1.25, hoenn: 1.25, sinnoh: 1.35, unova: 1.35, kalos: 1.35 });
  const CANDY_GROWTH = Math.pow(Math.pow(40, 1 / 13), 1 / 8);
  const CANDY_BASE = Float64Array.from({ length: 101 }, (_, lv) =>
    lv < 1 ? 0 : Math.floor(0.8 * Math.pow(lv, 2.4) + 10) * Math.pow(CANDY_GROWTH, Math.max(0, lv - 10)) * 3
  );

  const CHAPTER_CAPS = Object.freeze([
    20,24,30,38,46,54,62,70,75,83,88,93,95,100,18,24,30,38,46,54,0,62,66,70,75,83,88,93,95,100,100,
    18,22,27,32,37,42,47,52,57,62,67,72,83,88,93,95,100,18,22,27,32,37,42,47,52,57,62,67,72,83,88,93,95,100,100,
    18,22,27,32,38,43,48,55,58,63,70,83,88,93,95,100,100,100,18,22,27,32,37,42,47,52,57,62,67,72,83,88,93,95,100,100
  ]);

  const TASTE_RULE = Object.freeze({ MAX: 25, CAP: 0.2, LIN: 0.4, DISLIKE: 0.2, RAISED: 2 });
  const DUP_XP_CONST = Object.freeze({ MARGIN: 10, GAP_POW: 1.5, BASE_REF: 60, CANDY_LEVEL_SHARE: 3 });

  function tasteGain(points) {
    const o = Math.min(Math.max(+points || 0, 0), TASTE_RULE.MAX) / TASTE_RULE.MAX;
    return TASTE_RULE.CAP * ((1 - TASTE_RULE.LIN) * (1 - Math.pow(1 - o, 2)) + TASTE_RULE.LIN * o);
  }

  function tasteStatMult(taste, statKey) {
    if (!taste || statKey === 'hp') return 1;
    const up = +(taste.up?.[statKey] || 0);
    const dislike = taste.h === statKey ? TASTE_RULE.DISLIKE : 0;
    return 1 + (up > 0 ? tasteGain(up) : 0) - dislike;
  }

  /**
   * Determines the recommended primary offensive/preferred flavor for a species.
   */
  function recommendedTasteStat(mon, data = {}) {
    const id = +(mon?.i ?? mon?.id ?? 0);
    const fromTable = data?.taste?.by?.[id]?.up;
    if (fromTable) return fromTable;
    const baseStats = data?.bloc?.sp?.[id]?.[0] || data?.species?.sp?.[id]?.stats;
    if (Array.isArray(baseStats)) {
      return (baseStats[1] || 0) >= (baseStats[3] || 0) ? 'atk' : 'spa';
    }
    if (baseStats && typeof baseStats === 'object') {
      return (+baseStats.atk || 0) >= (+baseStats.spa || 0) ? 'atk' : 'spa';
    }
    return 'atk';
  }

  function isTasteMaxed(mon, data = {}, explicitStat = null) {
    if (!mon || !mon.taste || !mon.taste.up) return false;
    const maxPts = +(data?.taste?.rules?.MAX || TASTE_RULE.MAX);
    const targetStat = explicitStat || recommendedTasteStat(mon, data);
    if (mon.taste.h === targetStat) {
      // If recommended stat is hated, check if any primary offensive/speed taste is capped at 25
      const raised = Object.entries(mon.taste.up).filter(([, v]) => +v >= maxPts - 1e-6);
      return raised.length >= 1;
    }
    return (+(mon.taste.up[targetStat] || 0)) >= maxPts - 1e-6;
  }

  /**
   * Strictly identifies graduated Pokémon: Rank 5 + Lv100 + maxed recommended taste.
   * Must be excluded from cultivation rankings ("先培养谁").
   */
  function isGraduatedForCultivation(mon, data = {}, opts = {}) {
    if (!mon) return false;
    const rank = +(mon.r ?? mon.rank ?? 0);
    const level = +(mon.l ?? mon.level ?? 1);
    if (rank < 5 || level < 100) return false;
    return isTasteMaxed(mon, data, opts.targetTaste || null);
  }

  /**
   * Regional shiny dex bonus (+2% per 10% regional shiny dex completion, max +20%).
   * Borrowed friend mons use fixed SHINY_STAT_BONUS (+10%) when shiny.
   */
  function createShinyBonusContext(snap, speciesData) {
    const dexShiny = new Set((snap?.dexShiny || []).map(Number));
    for (const m of snap?.mons || []) {
      if (m && m.s && !m.borrowed) dexShiny.add(+m.i);
    }
    // Map collectible form shinies to base species ID for regional dex counter
    const baseHave = new Set();
    for (const id of dexShiny) {
      baseHave.add(id);
      if (SLIM?.baseOfId) baseHave.add(SLIM.baseOfId(id));
    }

    const regions = speciesData?.regions || null;
    const bonusByRegion = {};
    if (regions) {
      for (const [rk, info] of Object.entries(regions)) {
        const ids = info.ids || [];
        let count = 0;
        for (const id of ids) if (baseHave.has(+id)) count++;
        const step = ids.length ? Math.min(10, Math.floor((count * 10) / ids.length)) : 0;
        bonusByRegion[rk] = step * 0.02;
      }
    } else {
      for (const r of SLIM.REGION_RANGES) {
        const total = r.hi - r.lo + 1;
        let count = 0;
        for (let id = r.lo; id <= r.hi; id++) if (baseHave.has(id)) count++;
        const step = Math.min(10, Math.floor((count * 10) / total));
        bonusByRegion[r.key] = step * 0.02;
      }
    }

    function bonus(mon) {
      if (!mon || !(mon.s || mon.shiny)) return 0;
      if (mon.borrowed) return 0.10; // Official Game: non-mine shiny gets SHINY_STAT_BONUS (0.10)
      const reg = SLIM.regionOfDexId(mon.i ?? mon.id);
      return bonusByRegion[reg] ?? 0;
    }

    return { bonusByRegion, bonus, hasShinyId: id => dexShiny.has(+id) };
  }

  /**
   * Computes exact v0.6.31 card/combat stats (including borrowed friend `statMult` across ALL stats + HP).
   */
  function calcMonStats(mon, baseStatsArr, shinyBonus = 0, opts = {}) {
    const lv = Math.max(1, Math.min(100, Math.floor(+(opts.level ?? mon.l ?? mon.level ?? 1))));
    const rk = Math.max(0, Math.min(5, +(opts.fightRank ?? opts.rank ?? mon.r ?? mon.rank ?? 0)));
    const friendStatMult = +(opts.statMult ?? mon.statMult ?? 1) || 1;
    const scale = (1 + shinyBonus) * friendStatMult * Math.pow(1.15, rk);
    const taste = opts.taste !== undefined ? opts.taste : mon.taste;

    const hpBase = Math.floor((Math.floor((2 * baseStatsArr[0] * lv) / 100) + lv + 10) * scale);
    const calc = (idx, key) => Math.floor((Math.floor((2 * baseStatsArr[idx] * lv) / 100) + 5) * scale * tasteStatMult(taste, key));
    const hpLevelScale = Math.min(2.5, 1 + (1.5 * lv) / 100);
    const hpBoost = opts.inZoneNoBoost ? 1 : 1.1;
    const maxHp = Math.floor(hpBase * hpLevelScale * hpBoost * (+(mon.hpMult || 1)));

    return {
      hp: hpBase,
      maxHp,
      atk: calc(1, 'atk'),
      def: calc(2, 'def'),
      spa: calc(3, 'spa'),
      spd: calc(4, 'spd'),
      spe: calc(5, 'spe')
    };
  }

  /**
   * Exact v0.6.30 / v0.6.31 duplicate-catch XP formula (`DUP_XP_GAP_POW = 1.5`).
   */
  function calcDuplicateCatchXp({
    dupId,
    dupLevel,
    receiverLevel,
    caught = true,
    candies = 1,
    familyReceiverCount = 1,
    baseExpTable = {},
    familyIds = [],
    growthStartFn = null
  }) {
    const D = Math.max(1, Math.floor(+dupLevel || 1));
    const R = Math.max(1, Math.floor(+receiverLevel || 1));
    const baseXpAt = (L) => {
      const raw = Math.floor(0.8 * Math.pow(L, 2.4) + 10);
      const gStart = typeof growthStartFn === 'function' ? growthStartFn(L) : 1;
      return raw * gStart;
    };

    let amountBase;
    if (caught && D > R) {
      const dupBe = +(baseExpTable[dupId] || DUP_XP_CONST.BASE_REF);
      let maxFamilyBe = 0;
      for (const fid of familyIds) {
        const v = +(baseExpTable[fid] || 0);
        if (v > maxFamilyBe) maxFamilyBe = v;
      }
      if (!(maxFamilyBe > 0)) maxFamilyBe = Math.max(dupBe, DUP_XP_CONST.BASE_REF);
      const bt = Math.min(1, Math.sqrt(dupBe / maxFamilyBe));
      amountBase = Math.round(
        baseXpAt(R) * (1 + (Math.pow(D / R, DUP_XP_CONST.GAP_POW) - 1) * bt) * DUP_XP_CONST.CANDY_LEVEL_SHARE
      );
    } else {
      const Lprime = D > R ? D : Math.min(R, D + DUP_XP_CONST.MARGIN);
      amountBase = Math.round(baseXpAt(Math.max(1, Lprime)) * DUP_XP_CONST.CANDY_LEVEL_SHARE);
    }

    const nFam = Math.max(1, Math.floor(+familyReceiverCount || 1));
    const perMemberXp = Math.round((amountBase * Math.max(1, +candies || 1)) / nFam);
    return { amountBase, perMemberXp };
  }

  function resolveCandyRules(snap) {
    const travel = new Set(['kanto', ...(snap?.travelTo || [])]);
    let bestMult = 1.0;
    let region = 'kanto';
    for (const r of ['kalos', 'unova', 'sinnoh', 'hoenn', 'johto', 'kanto']) {
      if (travel.has(r) || (snap?.doneRegions || []).includes(r)) {
        region = r;
        bestMult = REGION_XP[r] || 1.0;
        break;
      }
    }
    const unlocked = Math.max(0, +(snap?.story?.unlocked ?? 100));
    const badges = new Set(snap?.story?.badges || []);
    let cap = 100;
    if (unlocked < 13 && !badges.has('Maître') && CHAPTER_CAPS[unlocked]) {
      cap = CHAPTER_CAPS[unlocked];
    }
    const amount = {
      big: Math.round(1e6 * 0.6 * bestMult),
      xl: Math.round(25e4 * 0.6 * bestMult),
      m: Math.round(15e3 * 0.6 * bestMult),
      s: Math.round(1e3 * 0.6 * bestMult)
    };
    return { region, mult: bestMult, cap, amount };
  }

  function levelUpXpCost(level, rank, rules) {
    const lv = Math.max(1, Math.min(99, Math.floor(+level || 1)));
    const rk = Math.max(0, Math.min(5, Math.floor(+rank || 0)));
    return Math.floor(CANDY_BASE[lv] * (rules?.mult || 1.35) * Math.pow(1.5, rk));
  }

  function xpNeededToLevel(mon, targetLevel, rules) {
    const cap = rules?.cap ?? 100;
    const tgt = Math.min(cap, Math.floor(+targetLevel || 100));
    const curLv = Math.max(1, Math.floor(+(mon.l ?? mon.level ?? 1)));
    const curXp = Math.max(0, +(mon.x ?? mon.xp ?? 0));
    const rk = Math.max(0, Math.min(5, Math.floor(+(mon.r ?? mon.rank ?? 0))));
    if (curLv >= tgt) return 0;
    let total = -curXp;
    for (let lv = curLv; lv < tgt; lv++) {
      total += levelUpXpCost(lv, rk, rules);
    }
    return Math.max(0, total);
  }

  /**
   * Computes minimum XP-candy & Rare-candy cost to raise `mon` to `targetLevel` (and optional `targetRank`).
   * Used by Battle Tower lowest-candy cultivation solver and green-line recipes.
   */
  function minCandyCostToTarget(mon, targetLevel, rules, stock = null, opts = {}) {
    const curLv = Math.max(1, Math.floor(+(mon.l ?? mon.level ?? 1)));
    const curXp = Math.max(0, +(mon.x ?? mon.xp ?? 0));
    const curRk = Math.max(0, Math.min(5, Math.floor(+(mon.r ?? mon.rank ?? 0))));
    const tgtRk = Math.max(curRk, Math.min(5, Math.floor(+(opts.targetRank ?? curRk))));
    const tgtLv = Math.max(1, Math.min(rules?.cap || 100, Math.floor(+targetLevel || 100)));

    const dose = { big: 0, xl: 0, m: 0, s: 0, rare: 0 };
    let totalXpEquivalent = 0;
    let gemsNeeded = 0;

    const stages = [];
    if (tgtRk === curRk) {
      if (curLv < tgtLv) stages.push({ fromLv: curLv, fromXp: curXp, toLv: tgtLv, rank: curRk });
    } else {
      if (curLv < 100) stages.push({ fromLv: curLv, fromXp: curXp, toLv: 100, rank: curRk });
      for (let r = curRk + 1; r < tgtRk; r++) {
        gemsNeeded += r;
        stages.push({ fromLv: 5, fromXp: 0, toLv: 100, rank: r });
      }
      gemsNeeded += tgtRk;
      stages.push({ fromLv: 5, fromXp: 0, toLv: tgtLv, rank: tgtRk });
    }

    const avail = stock ? {
      big: Math.max(0, Math.floor(+stock.big || 0)),
      xl: Math.max(0, Math.floor(+stock.xl || 0)),
      m: Math.max(0, Math.floor(+stock.m || 0)),
      s: Math.max(0, Math.floor(+stock.s || 0)),
      rare: opts.allowRare ? Math.max(0, Math.floor(+stock.rare || 0)) : 0
    } : null;

    let shortXp = 0;
    for (const st of stages) {
      let endXpLv = st.toLv;
      if (avail && avail.rare > 0 && st.toLv >= 92) {
        const useRare = Math.min(avail.rare, Math.max(0, st.toLv - Math.max(st.fromLv, 92)));
        avail.rare -= useRare;
        dose.rare += useRare;
        endXpLv -= useRare;
      }
      const needXp = xpNeededToLevel({ l: st.fromLv, x: st.fromXp, r: st.rank }, endXpLv, rules);
      totalXpEquivalent += needXp + (st.toLv - endXpLv) * levelUpXpCost(99, st.rank, rules);
      let rem = needXp;

      for (const k of ['big', 'xl', 'm', 's']) {
        const val = rules.amount[k];
        if (!(val > 0) || rem <= 0) continue;
        let n = k === 's' ? Math.ceil(rem / val) : Math.floor(rem / val);
        if (avail) n = Math.min(n, avail[k]);
        if (n > 0) {
          dose[k] += n;
          if (avail) avail[k] -= n;
          rem -= n * val;
        }
      }
      if (rem > 0) {
        // Use smallest available larger candy to cover remainder without leaving shortfall
        const coverKey = ['s', 'm', 'xl', 'big'].find(k => !avail || avail[k] > 0);
        if (coverKey) {
          dose[coverKey] += 1;
          if (avail) avail[coverKey] -= 1;
          rem = Math.max(0, rem - rules.amount[coverKey]);
        }
      }
      if (rem > 0) shortXp += rem;
    }

    const totalCandyCount = dose.big + dose.xl + dose.m + dose.s + dose.rare;
    // Normalized XL-equivalent candy units for exact minimum-cost comparison
    const xlUnit = rules.amount.xl || 1;
    const xlEquivalent = (
      dose.big * rules.amount.big +
      dose.xl * rules.amount.xl +
      dose.m * rules.amount.m +
      dose.s * rules.amount.s +
      dose.rare * levelUpXpCost(99, tgtRk, rules)
    ) / xlUnit;

    return {
      targetLevel: tgtLv,
      targetRank: tgtRk,
      dose,
      totalCandyCount,
      xlEquivalent: +xlEquivalent.toFixed(3),
      totalXpEquivalent,
      gemsNeeded,
      shortXp,
      affordable: shortXp === 0
    };
  }

  /**
   * Excludes the Carry / Driver Pokémon (车头) from Team page horizontal green-line ETA strip.
   */
  function excludeCarryDriver(partyMons, opts = {}) {
    if (!Array.isArray(partyMons) || !partyMons.length) return [];
    const carryUid = opts.carryUid != null ? String(opts.carryUid) : null;
    return partyMons.filter((m, idx) => {
      if (!m) return false;
      if (carryUid && String(m.u ?? m.uid) === carryUid) return false;
      const lv = +(m.l ?? m.level ?? 1);
      // Slot 0 at Lv100 or explicit one-carry-five lead slot is excluded
      if (idx === 0 && (lv >= 100 || opts.oneCarryFive)) return false;
      return lv < 100;
    });
  }

  /**
   * Floating Smart Candy Line Calculator ("智能浮动糖线")
   * Dynamically floats per-rank start-feeding lines `lines[0..5]` with the user's candy inventory mix,
   * especially 神奇糖果 (`rare-candy`) abundance vs scarcity and XP-candy pool vs active training demand.
   */
  function calculateFloatingCandyLine(snap, data = {}, opts = {}) {
    const rules = opts.rules || resolveCandyRules(snap);
    const items = snap?.items || {};
    const reserveRare = Math.max(0, Math.floor(+(opts.reserveRare ?? 0)));
    const rawRare = Math.max(0, Math.floor(+(items['rare-candy'] || 0)));
    const stock = {
      rare: Math.max(0, rawRare - reserveRare),
      rawRare,
      reserveRare,
      big: Math.max(0, Math.floor(+(items['exp-candy-big'] || 0))),
      xl: Math.max(0, Math.floor(+(items['exp-candy-xl'] || 0))),
      m: Math.max(0, Math.floor(+(items['exp-candy-m'] || 0))),
      s: Math.max(0, Math.floor(+(items['exp-candy-s'] || 0)))
    };

    const xpCandyPool =
      stock.big * rules.amount.big +
      stock.xl * rules.amount.xl +
      stock.m * rules.amount.m +
      stock.s * rules.amount.s;

    const teamSet = new Set((snap?.team || []).map(String));
    const partyMons = (snap?.team || [])
      .map(u => (snap?.mons || []).find(m => String(m.u) === String(u)))
      .filter(Boolean);
    const passengers = excludeCarryDriver(partyMons, opts);

    // Count active high-value training candidates (passengers + high-rank/fav box trainees)
    const trainees = (snap?.mons || []).filter(m => {
      if (!m || m.l >= 100 || m.link89) return false;
      if (teamSet.has(String(m.u))) return true;
      if (m.w === 'box' && (m.fav || (m.r || 0) >= 2)) return true;
      return false;
    });
    const demand = Math.max(1, opts.demand || passengers.length || Math.min(6, trainees.length) || 1);

    // Classify Rare Candy abundance vs scarcity
    const rarePerMon = stock.rare / demand;
    const rareRegime = stock.rare === 0
      ? 'empty'
      : rarePerMon >= 14 || stock.rare >= 60
      ? 'abundant'
      : rarePerMon >= 5 || stock.rare >= 20
      ? 'balanced'
      : 'scarce';

    const lines = YELLOW_LINES.map((yellow, rank) => {
      const red = RED_LINES[rank];
      const floor = FLOOR_LINES[rank];

      if (stock.rare === 0 && xpCandyPool === 0) {
        return red;
      }

      const tailLevels = Math.max(1, 100 - yellow);
      const tailXp = xpNeededToLevel({ l: yellow, x: 0, r: rank }, 100, rules) || 1;
      // Value of available Rare Candies in Rank-adjusted tail XP units + XP candy pool
      const rareXpValue = (stock.rare / demand) * (tailXp / tailLevels) * 1.15;
      const xpPerMon = xpCandyPool / demand;
      const coverageRatio = (rareXpValue + xpPerMon) / tailXp;

      let line;
      if (coverageRatio >= 1.0) {
        // Abundant candies (especially Rare Candy): float line DOWN toward floor so player feeds & finishes earlier
        const extra = Math.min(1, Math.log2(coverageRatio + 1) / 2.2);
        const rareBoost = Math.min(6, Math.floor(rarePerMon / 4));
        line = Math.round(yellow - extra * (yellow - floor) - rareBoost * 0.5);
      } else {
        // Scarce candies: float line UP toward red/100 to conserve Rare Candies for 96->100 tail
        const scarcity = 1 - coverageRatio;
        line = Math.round(yellow + scarcity * (red - yellow));
      }

      // If Rare Candies alone can directly finish from `100 - floor(rarePerMon)`, never require higher than that when XP candies are zero
      if (xpCandyPool === 0 && stock.rare > 0) {
        line = Math.max(floor, 100 - Math.floor(rarePerMon));
      }
      // If Rare Candies are completely 0, line is bounded by what XP candies can cover to 100
      if (stock.rare === 0 && xpCandyPool > 0) {
        let lo = floor, hi = 100;
        while (lo < hi) {
          const mid = (lo + hi) >> 1;
          if (xpNeededToLevel({ l: mid, x: 0, r: rank }, 100, rules) <= xpPerMon) hi = mid;
          else lo = mid + 1;
        }
        line = Math.max(line, lo);
      }

      return Math.max(floor, Math.min(100, line));
    });

    // Build passenger ETA & feeding recipes (strictly excluding carry driver!)
    const xpRateBase = +(data?.xp?.rate_base || 180000);
    const passengerRows = passengers.map((m) => {
      const slotIdx = partyMons.indexOf(m);
      const rk = Math.max(0, Math.min(5, Math.floor(+m.r || 0)));
      const greenLine = lines[rk];
      const xpToGreen = m.l >= greenLine ? 0 : xpNeededToLevel(m, greenLine, rules);
      const isBuddy = snap?.buddy && String(snap.buddy) === String(m.u);
      const hourlyXp = xpRateBase * (rules.mult / 1.35) * (isBuddy ? 1.3 : 1);
      const etaHours = xpToGreen > 0 ? +(xpToGreen / Math.max(1, hourlyXp)).toFixed(3) : 0;
      const startLv = Math.max(m.l, greenLine);
      const recipe = minCandyCostToTarget(
        { l: startLv, x: startLv === m.l ? m.x : 0, r: rk },
        100,
        rules,
        stock,
        { allowRare: true }
      );
      return {
        uid: m.u,
        id: m.i,
        shiny: !!m.s,
        slot: slotIdx,
        level: m.l,
        rank: rk,
        greenLine,
        reachedGreen: m.l >= greenLine,
        xpToGreen,
        etaHours,
        etaMinutes: Math.ceil(etaHours * 60),
        doseFromGreen: recipe.dose
      };
    });

    return {
      lines,
      yellowBaseline: [...YELLOW_LINES],
      redBaseline: [...RED_LINES],
      rareRegime,
      demand,
      stock,
      xpCandyPool,
      rules,
      passengers: passengerRows
    };
  }

  return Object.freeze({
    YELLOW_LINES,
    RED_LINES,
    FLOOR_LINES,
    REGION_XP,
    TASTE_RULE,
    DUP_XP_CONST,
    tasteGain,
    tasteStatMult,
    recommendedTasteStat,
    isTasteMaxed,
    isGraduatedForCultivation,
    createShinyBonusContext,
    calcMonStats,
    calcDuplicateCatchXp,
    resolveCandyRules,
    levelUpXpCost,
    xpNeededToLevel,
    minCandyCostToTarget,
    excludeCarryDriver,
    calculateFloatingCandyLine
  });
});
