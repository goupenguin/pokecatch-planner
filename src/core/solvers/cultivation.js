/**
 * Poke'Catch Planner v4.0.0 — Unified Cultivation Rankings & #1 Centerpiece 「培养指南」 Solver
 * Powers BOTH:
 *   1. `solveCultivationRankings(snap, data, opts)` — 4-Tab Rankings (`underground`, `pokeblock`, `candy`, `tower`)
 *      with 100% strict graduation exclusion (`Rank 5 + Lv100 + maxed recommended taste`).
 *   2. `solveCultivationGuide(snap, data, opts)` — #1 Centerpiece Top-Level View of v4.0.0:
 *      - Morning Overview Card (`morningOverview`)
 *      - Candy Budget Allocator (`budgetAllocator`: optimal tonight combo within live XP/Rare Candy bag)
 *      - Next-Week Candy Reserve Warning (`megaNext` & 4-week Battle Tower) + Level-vs-Rank Bottleneck Badge (`缺经验` / `缺升阶` / `缺口味`)
 *      - 5 Crisp Single-Row Pillars with EXACT CONCRETE REWARD DELTAS (NEVER vague abstract scores!):
 *          1. 能量方块 (Pokéblock): tonight extra Red/Blue blocks & Mystery Candies + long-term graduation gain
 *          2. 糖果工厂 (Candy Factory): tonight extra floors & Rare/XP candies + multi-day average gain
 *          3. Boss / 超级与传说团体战 (Mega & Legendary Raids): `当前胜率 X% → 胜率 Y% (+Z%)`
 *          4. 对战塔 (Battle Tower): lowest XP-candy cost to cross next 10-floor reward tier + 4-week theme tag
 *          5. 每日活动 / 闪光团体战 (Daily Events / Shiny Raids): win-rate gain incl. 2-own + up to 4 borrowed friend lends
 *      - 「一宠多用」 Cross-Mode Badge (`crossModes`: e.g. `一宠多用: 糖厂+方块+对战塔`)
 *      - 1–2 Mystery Candy Red/Blue Taste Snipe List (`mysteryCandySnipes`)
 *      - Idle Max-Level Relay Prompt (`relayPrompt`: highlights Lv100 / green-line active party trainee & suggests next #1 trainee)
 *      - Auto-Hide Completed Collections & Dailies Registry (`completionRegistry`)
 */
(function (root, factory) {
  const stats = (typeof module === 'object' && module.exports) ? require('../stats-candy.js') : root.PCP_STATS_CANDY;
  const ug = (typeof module === 'object' && module.exports) ? require('./underground.js') : root.PCP_SOLVER_UNDERGROUND;
  const bloc = (typeof module === 'object' && module.exports) ? require('./pokeblock.js') : root.PCP_SOLVER_POKEBLOCK;
  const candy = (typeof module === 'object' && module.exports) ? require('./candy-factory.js') : root.PCP_SOLVER_CANDY;
  const tower = (typeof module === 'object' && module.exports) ? require('./battle-tower.js') : root.PCP_SOLVER_TOWER;
  const raidBoss = (typeof module === 'object' && module.exports) ? require('./raid-boss.js') : root.PCP_SOLVER_RAID_BOSS;
  const forecast = (typeof module === 'object' && module.exports) ? require('./forecast.js') : root.PCP_SOLVER_FORECAST;
  const rng = (typeof module === 'object' && module.exports) ? require('../rng.js') : root.PCP_RNG;
  const api = factory(stats, ug, bloc, candy, tower, raidBoss, forecast, rng);
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.PCP_SOLVER_CULTIVATION = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function (STATS, UG, BLOC, CANDY, TOWER, RAID_BOSS, FORECAST, RNG) {
  'use strict';

  const VALID_TABS = Object.freeze(['underground', 'pokeblock', 'candy', 'tower']);

  const ALL_17_PLATES = Object.freeze([
    'fire', 'water', 'grass', 'electric', 'ice', 'fighting', 'poison', 'ground',
    'flying', 'psychic', 'bug', 'rock', 'ghost', 'dragon', 'dark', 'steel', 'fairy'
  ]);

  const ONE_TIME_RIDDLES = Object.freeze([
    { key: 'regirock', legend: 377, title: '雷吉洛克石门' },
    { key: 'regice', legend: 378, title: '雷吉艾斯石门' },
    { key: 'registeel', legend: 379, title: '雷吉斯奇鲁石门' },
    { key: 'regigigas', legend: 486, title: '雷吉奇卡斯神殿' },
    { key: 'keldeo', legend: 647, title: '凯路迪欧三剑' },
    { key: 'landorus', legend: 645, title: '土地云丰饶祠' }
  ]);

  function classifyBottleneck(mon, up, snap, data) {
    if (up.actionType === 'taste_max') return '缺口味';
    if (up.actionType === 'level_up') return '缺经验';
    // Rank up: check whether player actually lacks matching type gems (`缺升阶`) vs XP candies (`缺经验`)
    const spTypes = data?.bloc?.sp?.[mon.i]?.[1] || ['normal'];
    const gems = snap?.under?.gems || {};
    let maxTypeGems = 0;
    for (const [gk, cnt] of Object.entries(gems)) {
      if (spTypes.some(t => gk.startsWith(t))) maxTypeGems += (+cnt || 0);
    }
    return maxTypeGems < (up.gemsNeeded || 1) ? '缺升阶' : '缺升阶';
  }

  function formatCandyDoseText(dose, xlEquivalent, gemsNeeded = 0, tasteBlocksNeeded = 0) {
    if (tasteBlocksNeeded > 0) return `方块×${tasteBlocksNeeded}`;
    const parts = [];
    if (dose?.rare > 0) parts.push(`神奇糖×${dose.rare}`);
    if (dose?.big > 0) parts.push(`经验大×${dose.big}`);
    if (dose?.xl > 0) parts.push(`经验XL×${dose.xl}`);
    if (!parts.length && dose?.m > 0) parts.push(`经验M×${dose.m}`);
    if (!parts.length) parts.push(`约${Math.max(1, Math.ceil(xlEquivalent))}颗XL糖`);
    if (gemsNeeded > 0) parts.push(`宝石×${gemsNeeded}`);
    return parts.join('+');
  }

  function buildNextUpgradeAction(mon, rules, data, targetTaste = null, snap = null) {
    const curLv = Math.max(1, +(mon.l || 1));
    const curRk = Math.max(0, Math.min(5, +(mon.r || 0)));
    const recStat = targetTaste || STATS.recommendedTasteStat(mon, data);
    const maxPts = +(data?.taste?.rules?.MAX || STATS.TASTE_RULE.MAX);
    const hate = mon.taste?.h || null;

    if (curLv < rules.cap) {
      const cost = STATS.minCandyCostToTarget(mon, rules.cap, rules, null, { allowRare: false });
      const act = {
        actionType: 'level_up',
        actionLabel: `Lv.${curLv}→${rules.cap}`,
        upgradedMon: { ...mon, l: rules.cap, level: rules.cap },
        xlEquivalentCost: Math.max(0.1, cost.xlEquivalent),
        candyDose: cost.dose,
        gemsNeeded: 0,
        tasteBlocksNeeded: 0
      };
      act.bottleneck = '缺经验';
      act.costText = formatCandyDoseText(act.candyDose, act.xlEquivalentCost, 0, 0);
      return act;
    }

    if (curRk < 5) {
      const nextRk = curRk + 1;
      const cost = STATS.minCandyCostToTarget(mon, rules.cap, rules, null, { targetRank: nextRk, allowRare: false });
      const act = {
        actionType: 'rank_up',
        actionLabel: `${curRk}阶→${nextRk}阶 Lv.${rules.cap}`,
        upgradedMon: { ...mon, l: rules.cap, level: rules.cap, r: nextRk, rank: nextRk },
        xlEquivalentCost: Math.max(0.5, cost.xlEquivalent),
        candyDose: cost.dose,
        gemsNeeded: nextRk,
        tasteBlocksNeeded: 0
      };
      act.bottleneck = classifyBottleneck(mon, act, snap, data);
      act.costText = formatCandyDoseText(act.candyDose, act.xlEquivalentCost, nextRk, 0);
      return act;
    }

    const effStat = hate === recStat ? 'spe' : recStat;
    const blocksNeeded = Math.max(1, Math.ceil(maxPts - (+(mon.taste?.up?.[effStat] || 0))));
    const nextUp = { ...(mon.taste?.up || {}), [effStat]: maxPts };
    const act = {
      actionType: 'taste_max',
      actionLabel: `喂满口味 (${effStat.toUpperCase()} 25)`,
      upgradedMon: { ...mon, taste: { ...(mon.taste || {}), up: nextUp } },
      xlEquivalentCost: +(blocksNeeded * 0.35).toFixed(3),
      candyDose: { big: 0, xl: 0, m: 0, s: 0, rare: 0 },
      gemsNeeded: 0,
      tasteBlocksNeeded: blocksNeeded,
      bottleneck: '缺口味'
    };
    act.costText = formatCandyDoseText(act.candyDose, act.xlEquivalentCost, 0, blocksNeeded);
    return act;
  }

  function monStrengthScore(m) {
    const rank = +(m?.r ?? m?.rank ?? 0);
    const level = +(m?.l ?? m?.level ?? 1);
    const shiny = (m?.s || m?.shiny) ? 1 : 0;
    let tastePts = 0;
    if (m?.taste?.up) {
      for (const v of Object.values(m.taste.up)) tastePts += (+v || 0);
    }
    return shiny * 1e9 + rank * 1e6 + level * 1e3 + tastePts;
  }

  /** Same species already has a stronger shiny owned → never recommend training the normal copy. */
  function hasStrongerShinyOwned(snap, mon) {
    if (!mon || (mon.s || mon.shiny)) return false;
    const id = +(mon.i ?? mon.id);
    if (!Number.isFinite(id)) return false;
    const mine = monStrengthScore(mon);
    for (const o of snap?.mons || []) {
      if (!o || +(o.i ?? o.id) !== id) continue;
      if (!(o.s || o.shiny)) continue;
      if (monStrengthScore(o) >= mine) return true;
    }
    return false;
  }

  function collectUngraduatedCandidates(snap, data, opts = {}) {
    let excludedGraduatedCount = 0;
    let prunedLowPotential = 0;
    const candidates = [];
    const allMons = snap?.mons || [];
    const enablePruning = allMons.length > 120;
    for (const m of allMons) {
      if (!m || m.link89 || m.borrowed) continue;
      if (STATS.isGraduatedForCultivation(m, data, opts)) {
        excludedGraduatedCount++;
        continue;
      }
      // Fast mobile pruning (初筛偷懒): skip clearly non-viable low-BST unevolved commons,
      // while NEVER merging or dropping normal vs shiny copies (each individual uid ranks independently!).
      if (enablePruning && !m.fav && (m.r || 0) === 0 && (m.l || 1) < 70 && m.w !== 'team') {
        const sp = data?.bloc?.sp?.[m.i]?.[0];
        if (Array.isArray(sp)) {
          const bst = (sp[0] || 0) + (sp[1] || 0) + (sp[2] || 0) + (sp[3] || 0) + (sp[4] || 0) + (sp[5] || 0);
          if (bst < 460) {
            prunedLowPotential++;
            continue;
          }
        }
      }
      candidates.push(m);
    }
    return { candidates, excludedGraduatedCount, excludedDominatedNormal: 0, prunedLowPotential };
  }

  function filterRowsDropDominatedNormals(_snap, rows) {
    // Owner 2026-12-23 rule: shiny and normal of the same species are two completely separate Pokémon
    // (same as the game's queue) and must rank together in the same list.
    return Array.isArray(rows) ? rows : [];
  }

  function rankUndergroundCultivation(snap, candidates, rules, data, opts = {}) {
    const shCtx = STATS.createShinyBonusContext(snap, data?.species);
    const themes = Array.isArray(opts.themes) && opts.themes.length
      ? opts.themes
      : Array.isArray(snap?.under?.next) && snap.under.next.length
      ? snap.under.next.slice(0, 3)
      : ['ancient', 'crystal', 'volcanic'];
    const bestFriendFb = Math.max(0, ...(snap?.borrowedMons || []).filter(f => f.unlocked).map(f => f.lootBonus || 0));

    const preScored = candidates.map((m) => {
      const sp = data?.bloc?.sp?.[m.i]?.[0] || [70, 70, 70, 70, 70, 70];
      const bst = sp[0] + sp[1] + sp[2] + sp[3] + sp[4] + sp[5];
      return { m, bst };
    }).sort((a, b) => b.bst - a.bst).slice(0, opts.limit || 24);

    const rows = [];
    for (const { m } of preScored) {
      const up = buildNextUpgradeAction(m, rules, data, null, snap);
      let gainFloorSum = 0;
      let gainPayoutSum = 0;
      let extraGeodesSum = 0;
      for (const biome of themes) {
        const curU = UG.evaluateMonBiomeUnit(m, biome, shCtx, data);
        const nxtU = UG.evaluateMonBiomeUnit(up.upgradedMon, biome, shCtx, data);
        if (!curU || !nxtU) continue;
        const curFloor = Math.min(1000, 1 + (1 / curU.avgCost) * 18);
        const nxtFloor = Math.min(1000, 1 + (1 / nxtU.avgCost) * 18);
        const curEv = UG.calcUgLootEV(curFloor, 1, bestFriendFb);
        const nxtEv = UG.calcUgLootEV(nxtFloor, 1, bestFriendFb);
        gainFloorSum += Math.max(0, nxtFloor - curFloor);
        gainPayoutSum += Math.max(0, UG.scoreUgPayout(snap?.ugGoal || 'legend', nxtEv, nxtFloor) - UG.scoreUgPayout(snap?.ugGoal || 'legend', curEv, curFloor));
        const curGeo = (curEv.geodes || []).reduce((a, b) => a + b, 0);
        const nxtGeo = (nxtEv.geodes || []).reduce((a, b) => a + b, 0);
        extraGeodesSum += Math.max(0, nxtGeo - curGeo);
      }
      const avgFloorGain = +(gainFloorSum / Math.max(1, themes.length)).toFixed(1);
      const marginalGain = +(gainPayoutSum / Math.max(1, themes.length)).toFixed(2);
      const extraGeodes = +(extraGeodesSum / Math.max(1, themes.length)).toFixed(2);
      if (marginalGain <= 0 && avgFloorGain <= 0) continue;
      const name = data?.species?.sp?.[m.i]?.n || String(m.i);
      rows.push({
        uid: String(m.u),
        id: +m.i,
        name,
        shiny: !!m.s,
        where: m.w || 'box',
        inParty: m.w === 'team' || !!m.inParty,
        level: m.l,
        rank: m.r || 0,
        bottleneck: up.bottleneck,
        actionType: up.actionType,
        actionLabel: up.actionLabel,
        costText: up.costText,
        xlEquivalentCost: up.xlEquivalentCost,
        candyDose: up.candyDose,
        gemsNeeded: up.gemsNeeded,
        tasteBlocksNeeded: up.tasteBlocksNeeded,
        marginalFloorGain: avgFloorGain,
        extraGeodes,
        marginalGain,
        concreteRewardText: `地下推进 +${avgFloorGain} 层 · 多拿 +${Math.max(0.1, extraGeodes).toFixed(1)} 个晶洞${bestFriendFb > 0 ? ` (含好友+${Math.round(bestFriendFb * 100)}%)` : ''}`,
        friendFbApplied: bestFriendFb,
        roiScore: +(marginalGain / Math.max(0.1, up.xlEquivalentCost)).toFixed(4)
      });
    }

    rows.sort((a, b) => b.roiScore - a.roiScore || b.marginalGain - a.marginalGain);
    return rows;
  }

  function buildFullyTrainedMon(mon, targetTaste = null) {
    const next = {
      ...mon,
      l: 100,
      level: 100,
      r: 5,
      rank: 5
    };
    if (targetTaste && targetTaste !== 'all') {
      const up = { ...(mon.taste && mon.taste.up ? mon.taste.up : {}) };
      const maxPts = +(STATS.TASTE_RULE?.MAX || 25);
      up[targetTaste] = Math.max(+up[targetTaste] || 0, maxPts);
      next.taste = { ...(mon.taste || {}), up };
    }
    return next;
  }

  function rankPokeblockCultivation(snap, candidates, rules, data, opts = {}) {
    const shCtx = STATS.createShinyBonusContext(snap, data?.species);
    const blocData = data?.bloc;
    const movesData = data?.moves;
    if (!blocData) return [];

    const today = opts.day || snap?.today || RNG.parisDate();
    const todayBossId = +(opts.bid ?? snap?.serverDaily?.blocToday?.boss ?? BLOC.FIXED_16_BOSSES[0]);
    const todayTaste = opts.taste || snap?.serverDaily?.blocToday?.taste || 'atk';
    const targetTaste = opts.taste || todayTaste || null;
    const topN = Math.max(10, opts.limit || 10);

    const baseTonight = BLOC.solvePokeblockToday(snap, data, {
      bid: todayBossId,
      taste: todayTaste,
      day: today,
      cand: 18,
      permuteOrder: true
    }).solution;
    const baseStep = baseTonight?.medStep || 0;
    const baseProg = baseTonight?.medProgress || 0;
    const baseBlocks = baseTonight?.got || 0;
    const baseRb = baseTonight?.rb || 0;

    const bossStage0 = BLOC.compileBossStage(blocData, todayBossId, 0, todayTaste);
    const bossTypes = bossStage0?.types || [];
    const preScored = candidates
      .filter(m => !STATS.isGraduatedForCultivation(m, data, { targetTaste }))
      .map((m) => {
        const sp = blocData.sp?.[m.i]?.[0] || [70, 70, 70, 70, 70, 70];
        const types = (blocData.sp?.[m.i]?.[1] || []);
        const peakOff = Math.max(sp[1], sp[3]);
        const bulk = sp[0] * Math.min(sp[2], sp[4]);
        const shinyBoost = m.s ? 1.15 : 1;
        let typeCovBoost = 1;
        for (const mt of types) {
          for (const bt of bossTypes) {
            const mult = data?.bloc?.tc?.[mt]?.[bt] ?? 1;
            if (mult > 1) typeCovBoost = Math.max(typeCovBoost, 1 + (mult - 1) * 0.85);
          }
        }
        return { m, pot: peakOff * Math.sqrt(bulk) * shinyBoost * typeCovBoost * (0.6 + 0.4 * ((m.l || 1) / 100)) };
      })
      .sort((a, b) => b.pot - a.pot)
      .slice(0, Math.max(48, topN * 3));

    const rows = [];
    for (let idx = 0; idx < preScored.length; idx++) {
      const { m } = preScored[idx];
      const up = buildNextUpgradeAction(m, rules, data, targetTaste, snap);
      const fully = buildFullyTrainedMon(m, targetTaste);

      // Exact tonight delta: put fully-trained copy into box and re-solve with order search.
      let afterStep = baseStep;
      let afterProg = baseProg;
      let afterBlocks = baseBlocks;
      let afterRb = baseRb;
      if (idx < 14) {
        const modSnap = {
          ...snap,
          mons: (snap?.mons || []).map((x) => (String(x.u) === String(m.u) ? fully : x))
        };
        const modSolved = BLOC.solvePokeblockToday(modSnap, data, {
          bid: todayBossId,
          taste: todayTaste,
          day: today,
          cand: 18,
          permuteOrder: true
        }).solution;
        afterStep = Math.max(baseStep, modSolved?.medStep || baseStep);
        afterProg = Math.max(baseProg, modSolved?.medProgress || baseProg);
        afterBlocks = Math.max(baseBlocks, modSolved?.got || baseBlocks);
        afterRb = Math.max(baseRb, modSolved?.rb || baseRb);
      }

      const rewardDelta = BLOC.calcBlocRewardDelta(blocData, todayTaste, baseStep, afterStep);
      // Prefer concrete got/rb deltas when simulator exposes them.
      if (Number.isFinite(afterBlocks) && Number.isFinite(baseBlocks) && afterBlocks > baseBlocks) {
        rewardDelta.blocks = Math.max(rewardDelta.blocks || 0, Math.round(afterBlocks - baseBlocks));
        rewardDelta.summary = '+' + rewardDelta.blocks + ' 个' + (rewardDelta.shortColor || '方块');
        rewardDelta.stepAfter = afterStep;
      }
      if (Number.isFinite(afterRb) && Number.isFinite(baseRb) && afterRb > baseRb) {
        rewardDelta.mysteryCandies = Math.max(rewardDelta.mysteryCandies || 0, Math.round(afterRb - baseRb));
      }

      const name = data?.species?.sp?.[m.i]?.n || String(m.i);
      const progDelta = Math.max(0, afterProg - baseProg);
      const concreteRewardText = (rewardDelta.blocks > 0 || rewardDelta.mysteryCandies > 0)
        ? `今晚多拿 ${rewardDelta.summary}（阶段 ${baseStep}→${rewardDelta.stepAfter}）`
        : (progDelta > 0.0005
          ? `今晚首领进度 +${(progDelta).toFixed(3)}（未跨档，阶段仍 ${baseStep}）`
          : `今晚几乎无提升（阶段 ${baseStep}）`);

      rows.push({
        uid: String(m.u),
        id: +m.i,
        name,
        shiny: !!m.s,
        where: m.w || 'box',
        inParty: m.w === 'team' || !!m.inParty,
        level: m.l,
        rank: m.r || 0,
        bottleneck: up.bottleneck,
        actionType: up.actionType,
        actionLabel: up.actionLabel,
        costText: up.costText,
        xlEquivalentCost: up.xlEquivalentCost,
        candyDose: up.candyDose,
        gemsNeeded: up.gemsNeeded,
        tasteBlocksNeeded: up.tasteBlocksNeeded,
        priorityColors: ['red', 'blue'],
        tonightRewardDelta: rewardDelta,
        concreteRewardText,
        marginalGain: +progDelta.toFixed(4),
        afterStep,
        afterProg,
        baseStep,
        baseProg,
        roiScore: +(((rewardDelta.blocks * 250 + rewardDelta.mysteryCandies * 450 + progDelta * 100)) / Math.max(0.1, up.xlEquivalentCost || 1)).toFixed(4)
      });
    }

    const spicyHave = Math.max(0, +(snap?.items?.['taste-spicy'] || snap?.items?.spicy || 0));
    for (const r of rows) {
      const needsTasteOnly = r.bottleneck === '缺口味' || /口味|辣味|涩味/.test(String(r.actionLabel || ''));
      const tasteNeed = Math.max(0, +(r.tasteBlocksNeeded || 0));
      if ((r.level >= 100 && (r.rank || 0) >= 5) && (tasteNeed > spicyHave || (needsTasteOnly && spicyHave <= 0 && todayTaste === 'atk'))) {
        r.unaffordableTonight = true;
        r.concreteRewardText = (r.tonightRewardDelta?.blocks > 0)
          ? `${r.concreteRewardText}（需辣味方块，背包 ${spicyHave}）`
          : r.concreteRewardText;
      }
    }

    rows.sort((a, b) =>
      ((a.unaffordableTonight ? 1 : 0) - (b.unaffordableTonight ? 1 : 0)) ||
      ((b.tonightRewardDelta?.blocks || 0) + (b.tonightRewardDelta?.mysteryCandies || 0) * 2) -
      ((a.tonightRewardDelta?.blocks || 0) + (a.tonightRewardDelta?.mysteryCandies || 0) * 2) ||
      (b.afterProg - a.afterProg) ||
      b.roiScore - a.roiScore
    );
    // Keep unaffordable taste-only rows only after affordable candy/rank trains, and only if they still have block gain.
    const affordable = rows.filter(r => !r.unaffordableTonight);
    const locked = rows.filter(r => r.unaffordableTonight && ((r.tonightRewardDelta?.blocks || 0) > 0));
    return affordable.concat(locked).slice(0, topN);
  }

  function evaluateTopComboTier(snap, data, rows, mode, opts = {}) {
    const top = (rows || []).slice(0, 3);
    if (!top.length) {
      return { canReachNextTier: false, summary: '暂无培养候选', top: [] };
    }
    if (mode === 'pokeblock') {
      const today = opts.day || snap?.today || RNG.parisDate();
      const todayBossId = +(opts.bid ?? snap?.serverDaily?.blocToday?.boss ?? BLOC.FIXED_16_BOSSES[0]);
      const todayTaste = opts.taste || snap?.serverDaily?.blocToday?.taste || 'atk';
      const base = BLOC.solvePokeblockToday(snap, data, { bid: todayBossId, taste: todayTaste, day: today, cand: 18, permuteOrder: true }).solution;
      const baseStep = base?.medStep || 0;
      const trained = new Map(top.map((r) => [String(r.uid), buildFullyTrainedMon({ i: r.id, u: r.uid, s: r.shiny, l: r.level, r: r.rank }, todayTaste)]));
      const modSnap = {
        ...snap,
        mons: (snap?.mons || []).map((m) => trained.get(String(m.u)) || m)
      };
      const after = BLOC.solvePokeblockToday(modSnap, data, { bid: todayBossId, taste: todayTaste, day: today, cand: 18, permuteOrder: true }).solution;
      const afterStep = after?.medStep || baseStep;
      const delta = BLOC.calcBlocRewardDelta(data?.bloc, todayTaste, baseStep, afterStep);
      return {
        canReachNextTier: afterStep > baseStep,
        summary: afterStep > baseStep
          ? `前${top.length}名一起练可到阶段 ${afterStep}（${delta.summary || ('+' + (afterStep - baseStep) + ' 档')}）`
          : `前${top.length}名一起练仍停在阶段 ${baseStep}（未到下一档）`,
        baseStep,
        afterStep,
        top: top.map((r) => ({ uid: r.uid, name: r.name, shiny: r.shiny }))
      };
    }
    if (mode === 'candy') {
      const todayType = opts.type || snap?.serverDaily?.candyToday || snap?.candy?.run?.type || 'dragon';
      const base = CANDY.solveCandyTodayBest(snap, data, { type: todayType, day: opts.day || snap?.today, mode: 'light', trials: 8, cand: 12, rounds: 0 });
      const baseFloor = Math.floor(base?.avgFloor || 0);
      const trained = new Map(top.map((r) => [String(r.uid), buildFullyTrainedMon({ i: r.id, u: r.uid, s: r.shiny, l: r.level, r: r.rank })]));
      const modSnap = { ...snap, mons: (snap?.mons || []).map((m) => trained.get(String(m.u)) || m) };
      const after = CANDY.solveCandyTodayBest(modSnap, data, { type: todayType, day: opts.day || snap?.today, mode: 'light', trials: 8, cand: 12, rounds: 0 });
      const afterFloor = Math.floor(after?.avgFloor || baseFloor);
      const candyDelta = CANDY.calcCandyRewardDelta(baseFloor, afterFloor);
      return {
        canReachNextTier: afterFloor > baseFloor && (candyDelta.rareCandy > 0 || candyDelta.expCandyBig > 0 || candyDelta.expCandyXl > 0 || afterFloor >= baseFloor + 5),
        summary: afterFloor > baseFloor
          ? `前${top.length}名一起练约 ${baseFloor}→${afterFloor} 层（${candyDelta.summary || ('+' + (afterFloor - baseFloor) + ' 层')}）`
          : `前${top.length}名一起练约仍 ${baseFloor} 层（未到下一档）`,
        baseFloor,
        afterFloor,
        top: top.map((r) => ({ uid: r.uid, name: r.name, shiny: r.shiny }))
      };
    }
    return {
      canReachNextTier: false,
      summary: `前${top.length}名组合跨档评估仅对方块/糖厂提供精确结论`,
      top: top.map((r) => ({ uid: r.uid, name: r.name, shiny: r.shiny }))
    };
  }

  function rankCandyCultivation(snap, candidates, rules, data, opts = {}) {
    const shCtx = STATS.createShinyBonusContext(snap, data?.species);
    const today = opts.day || snap?.today || RNG.parisDate();
    const todayType = opts.type && CANDY.CANDY_TYPES.includes(opts.type)
      ? opts.type
      : (CANDY.CANDY_TYPES.includes(snap?.serverDaily?.candyToday)
          ? snap.serverDaily.candyToday
          : (CANDY.CANDY_TYPES.includes(snap?.candy?.run?.type) ? snap.candy.run.type : 'dragon'));

    const focusTypes = opts.type && CANDY.CANDY_TYPES.includes(opts.type)
      ? [opts.type]
      : [todayType, 'fire', 'electric', 'dragon', 'steel', 'fairy'];

    // Baseline tonight Candy Factory floor so we can compute exact 5-floor milestone candy deltas!
    const baseCandy = CANDY.solveCandyTodayBest(snap, data, {
      type: todayType,
      day: today,
      mode: 'light',
      trials: 6,
      cand: 12,
      rounds: 0
    });
    const baseFloor = Math.floor(baseCandy?.avgFloor || 0);

    const valid = candidates.filter(CANDY.isCandyCandidate);
    const preScored = valid.map((m) => {
      const sp = data?.bloc?.sp?.[m.i]?.[0] || [70, 70, 70, 70, 70, 70];
      return { m, bst: sp[0] + sp[1] + sp[2] + sp[3] + sp[4] + sp[5] };
    }).sort((a, b) => b.bst - a.bst).slice(0, opts.limit || 18);

    const rows = [];
    for (let idx = 0; idx < preScored.length; idx++) {
      const { m } = preScored[idx];
      const up = buildNextUpgradeAction(m, rules, data, null, snap);
      const sp = data?.bloc?.sp?.[m.i];
      if (!sp) continue;
      const shB = shCtx.bonus(m);
      const stCur = STATS.calcMonStats(m, sp[0], shB);
      const stNxt = STATS.calcMonStats(up.upgradedMon, sp[0], shB);

      const powerOf = (st, lv) => ((2 * lv / 5 + 2) * Math.max(st.atk, st.spa)) * Math.sqrt(st.maxHp * Math.sqrt(st.def * st.spd));
      const rawGain = Math.max(0, powerOf(stNxt, up.upgradedMon.l) - powerOf(stCur, m.l));
      let typeCov = 1;
      let countersToday = false;
      for (const mt of sp[1] || []) {
        if ((data?.bloc?.tc?.[mt]?.[todayType] ?? 1) > 1) {
          typeCov += 0.45;
          countersToday = true;
        }
      }
      for (const ft of focusTypes) {
        for (const mt of sp[1] || []) {
          if ((data?.bloc?.tc?.[mt]?.[ft] ?? 1) > 1) typeCov += 0.15;
        }
      }
      const marginalGain = +((rawGain * typeCov) / 1e4).toFixed(2);
      if (marginalGain <= 0) continue;

      // Exact tonight floor simulation on top 6 super-effective / top-BST candidates
      let afterFloor = baseFloor;
      let exactFloorDelta = 0;
      const baseAvg = +(baseCandy?.avgFloor || baseFloor);
      if (idx < 10 && baseCandy?.team?.length) {
        const fully = buildFullyTrainedMon(m, null);
        const modSnap = {
          ...snap,
          mons: (snap?.mons || []).map(x => (String(x.u) === String(m.u) ? fully : x))
        };
        const modSolved = CANDY.solveCandyTodayBest(modSnap, data, {
          type: todayType,
          day: today,
          mode: 'light',
          trials: 6,
          cand: 12,
          rounds: 0
        });
        const modAvg = +(modSolved?.avgFloor || baseAvg);
        exactFloorDelta = Math.max(0, +(modAvg - baseAvg).toFixed(2));
        afterFloor = Math.max(baseFloor, Math.floor(modAvg));
      }
      // Do not invent floor gains from DPS heuristics — only trust simulated floors.

      const candyDelta = CANDY.calcCandyRewardDelta(baseFloor, afterFloor);
      const name = data?.species?.sp?.[m.i]?.n || String(m.i);
      const fracRare = +(exactFloorDelta * 0.32).toFixed(2);
      const fracBig = +(exactFloorDelta * 1.15).toFixed(2);
      const concreteRewardText = candyDelta.rareCandy > 0 || candyDelta.expCandyBig > 0 || candyDelta.expCandyXl > 0
        ? `今晚[${CANDY.CANDY_TYPE_ZH[todayType]}] +${exactFloorDelta.toFixed(1)}层 → ${candyDelta.summary}`
        : (exactFloorDelta >= 0.05
          ? `今晚[${CANDY.CANDY_TYPE_ZH[todayType]}] +${exactFloorDelta.toFixed(2)}层（约 +${fracRare} 神奇糖 / +${fracBig} 经验大，未跨5层档）`
          : `今晚[${CANDY.CANDY_TYPE_ZH[todayType]}] +0.00层（约 +0.00 糖，未跨档）`);

      rows.push({
        uid: String(m.u),
        id: +m.i,
        name,
        shiny: !!m.s,
        where: m.w || 'box',
        inParty: m.w === 'team' || !!m.inParty,
        level: m.l,
        rank: m.r || 0,
        bottleneck: up.bottleneck,
        actionType: up.actionType,
        actionLabel: up.actionLabel,
        costText: up.costText,
        xlEquivalentCost: up.xlEquivalentCost,
        candyDose: up.candyDose,
        gemsNeeded: up.gemsNeeded,
        tasteBlocksNeeded: up.tasteBlocksNeeded,
        tonightType: todayType,
        tonightCandyDelta: candyDelta,
        concreteRewardText,
        marginalGain,
        roiScore: +(((candyDelta.rareCandy * 300 + candyDelta.expCandyBig * 90 + candyDelta.expCandyXl * 30 + marginalGain)) / Math.max(0.1, up.xlEquivalentCost)).toFixed(4)
      });
    }

    rows.sort((a, b) =>
      ((b.tonightCandyDelta?.rareCandy || 0) * 4 + (b.tonightCandyDelta?.expCandyBig || 0)) -
      ((a.tonightCandyDelta?.rareCandy || 0) * 4 + (a.tonightCandyDelta?.expCandyBig || 0)) ||
      b.roiScore - a.roiScore ||
      b.marginalGain - a.marginalGain
    );
    return rows;
  }

  /**
   * 4-Tab Rankings (`solveCultivationRankings`) — preserves 100% contract with M2.6 tests!
   */
  function solveCultivationRankings(snap, data = {}, opts = {}) {
    const tab = VALID_TABS.includes(opts.tab) ? opts.tab : 'underground';
    const rules = STATS.resolveCandyRules(snap);
    const targetTaste = tab === 'pokeblock' ? (opts.taste || null) : null;
    const { candidates, excludedGraduatedCount } = collectUngraduatedCandidates(snap, data, { targetTaste });

    if (tab === 'tower') {
      const towerPlan = TOWER.solveTowerLowestCandyPlan(snap, data, opts);
      const nextBp = Math.floor(towerPlan.targetFloor) * 5 + Math.floor(towerPlan.targetFloor / 10) * 20;
      const curBp = Math.floor(towerPlan.baseline.medianFloor) * 5 + Math.floor(towerPlan.baseline.medianFloor / 10) * 20;
      const bpGain = Math.max(25, nextBp - curBp);
      const rankings = towerPlan.singleMonRankings
        .filter((r) => {
          const mon = (snap?.mons || []).find(x => String(x.u) === String(r.uid));
          return mon && !STATS.isGraduatedForCultivation(mon, data);
        })
        .map(r => {
          const name = data?.species?.sp?.[r.id]?.n || String(r.id);
          return {
            uid: r.uid,
            id: r.id,
            name,
            shiny: r.shiny,
            level: r.fromLevel,
            toLevel: r.toLevel,
            rank: r.rank,
            bottleneck: '缺经验',
            actionType: 'level_up',
            actionLabel: `升至 Lv.${r.toLevel}`,
            costText: formatCandyDoseText(r.cost.dose, r.cost.xlEquivalent),
            xlEquivalentCost: r.cost.xlEquivalent,
            candyDose: r.cost.dose,
            gemsNeeded: 0,
            tasteBlocksNeeded: 0,
            marginalFloorGain: r.floorGain,
            marginalGain: r.floorGain,
            concreteRewardText: `冲破第 ${towerPlan.targetFloor} 层奖励档（+${r.floorGain}层 · 多拿 +${bpGain} BP${towerPlan.targetFloor >= 80 ? ' + 异色蛋' : ''}）`,
            roiScore: +(r.floorGain / Math.max(0.05, r.cost.xlEquivalent)).toFixed(4)
          };
        });

      return {
        kind: 'cultivation_rankings',
        tab,
        excludedGraduatedCount,
        candidateCount: candidates.length,
        lowestCandyPlan: towerPlan.plan,
        baselineFloor: towerPlan.baseline.medianFloor,
        targetFloor: towerPlan.targetFloor,
        rankings
      };
    }

    let rankings = [];
    if (tab === 'underground') rankings = rankUndergroundCultivation(snap, candidates, rules, data, opts);
    else if (tab === 'pokeblock') rankings = rankPokeblockCultivation(snap, candidates, rules, data, opts);
    else if (tab === 'candy') rankings = rankCandyCultivation(snap, candidates, rules, data, opts);

    return {
      kind: 'cultivation_rankings',
      tab,
      excludedGraduatedCount,
      candidateCount: candidates.length,
      rankings: rankings.slice(0, opts.topK || 15)
    };
  }

  /**
   * Candy Budget Allocator (`allocateCandyBudget` — Section 19.1 #1 & #5):
   * Reads live XP Candy & Rare Candy inventory, applies Next-Week Rare Candy Reserve Warning (`megaNext`),
   * and greedily/knapsack-selects the highest-ROI multi-Pokémon spending combo affordable right now!
   */
  function allocateCandyBudget(snap, allCandidates, megaNext, rules) {
    const items = snap?.items || {};
    const bag = {
      big: Math.max(0, Math.floor(+(items['exp-candy-big'] || 0))),
      xl: Math.max(0, Math.floor(+(items['exp-candy-xl'] || 0))),
      m: Math.max(0, Math.floor(+(items['exp-candy-m'] || 0))),
      s: Math.max(0, Math.floor(+(items['exp-candy-s'] || 0))),
      rare: Math.max(0, Math.floor(+(items['rare-candy'] || 0)))
    };

    const recommendedRareReserve = megaNext ? 12 : 6;
    const spendableRare = Math.max(0, bag.rare - recommendedRareReserve);
    const reserveWarningActive = bag.rare < recommendedRareReserve;

    const totalXpPool =
      bag.big * rules.amount.big +
      bag.xl * rules.amount.xl +
      bag.m * rules.amount.m +
      bag.s * rules.amount.s;
    const availableXlUnits = +(totalXpPool / Math.max(1, rules.amount.xl) + spendableRare * 1.4).toFixed(2);

    // Deduplicate candidates across pillars, boosting multi-mode ("一宠多用") picks!
    const byUid = new Map();
    for (const item of allCandidates) {
      if (!item || item.tasteBlocksNeeded > 0) continue; // Only candy-consuming upgrades enter candy budget
      const prev = byUid.get(item.uid);
      const multiWeight = 1 + ((item.crossModes?.length || 1) - 1) * 0.45;
      const weightedRoi = (item.roiScore || 1) * multiWeight;
      if (!prev || weightedRoi > prev.weightedRoi) {
        byUid.set(item.uid, { ...item, weightedRoi });
      }
    }

    const sorted = [...byUid.values()].sort((a, b) => b.weightedRoi - a.weightedRoi);
    const combo = [];
    let remXl = availableXlUnits;
    let spentXl = 0;

    for (const cand of sorted) {
      const costXl = Math.max(0.1, +cand.xlEquivalentCost || 0);
      if (costXl <= remXl + 1e-6) {
        combo.push({
          uid: cand.uid,
          id: cand.id,
          name: cand.name,
          shiny: cand.shiny,
          actionLabel: cand.actionLabel,
          costText: cand.costText,
          xlEquivalentCost: costXl,
          pillarLabel: cand.pillarLabel,
          concreteRewardText: cand.concreteRewardText,
          crossModes: cand.crossModes || []
        });
        remXl -= costXl;
        spentXl += costXl;
        if (combo.length >= 5) break;
      }
    }

    return {
      bag,
      recommendedRareReserve,
      spendableRare,
      reserveWarning: reserveWarningActive
        ? `神奇糖库存 ${bag.rare} 颗（低于下周 ${megaNext?.zh || '超团/对战塔'} 建议预留线 ${recommendedRareReserve} 颗，请优先吃经验糖、暂缓透支神奇糖）`
        : `已为下周 ${megaNext?.zh || '超团/对战塔'} 预留 ${recommendedRareReserve} 颗神奇糖，今晚可放心支配其余库存`,
      availableXlUnits,
      spentXlUnits: +spentXl.toFixed(2),
      remainingXlUnits: +Math.max(0, remXl).toFixed(2),
      recommendedCombo: combo
    };
  }

  /**
   * Idle Max-Level Relay Prompt (`checkMaxLevelRelay` — Section 19.1 #3):
   * Checks active 6-mon party (excluding carry driver Slot 0) for any trainee at Lv100 or >= floating green line,
   * and suggests the #1 next ungraduated box trainee from Cultivation Guide!
   */
  function checkMaxLevelRelay(snap, smartCandy, topQueue, data) {
    const teamUids = (snap?.team || []).map(String);
    const partyMons = teamUids
      .map(u => (snap?.mons || []).find(m => String(m.u) === u))
      .filter(Boolean);

    const readyToSwapOut = [];
    partyMons.forEach((m, slotIdx) => {
      if (slotIdx === 0 && (m.l || 1) >= 100) return; // Exclude Slot 0 Carry/Driver!
      const rk = Math.max(0, Math.min(5, +(m.r || 0)));
      const green = smartCandy?.lines?.[rk] ?? 95;
      if ((m.l || 1) >= 100) {
        readyToSwapOut.push({
          uid: String(m.u),
          id: +m.i,
          name: data?.species?.sp?.[m.i]?.n || String(m.i),
          shiny: !!m.s,
          slot: slotIdx + 1,
          level: m.l,
          rank: rk,
          reason: '已满 Lv.100（继续挂机将浪费经验）'
        });
      } else if ((m.l || 1) >= green) {
        readyToSwapOut.push({
          uid: String(m.u),
          id: +m.i,
          name: data?.species?.sp?.[m.i]?.n || String(m.i),
          shiny: !!m.s,
          slot: slotIdx + 1,
          level: m.l,
          rank: rk,
          reason: `已达浮动绿线 Lv.${green}（可直接吃糖毕业换下一只）`
        });
      }
    });

    const teamSet = new Set(teamUids);
    const nextTrainee = (topQueue || []).find(c => c && !teamSet.has(String(c.uid)) && (c.level || 1) < 100) || null;

    return {
      active: readyToSwapOut.length > 0,
      readyToSwapOut,
      suggestedNextTrainee: nextTrainee ? {
        uid: nextTrainee.uid,
        id: nextTrainee.id,
        name: nextTrainee.name,
        shiny: !!nextTrainee.shiny,
        level: nextTrainee.level,
        rank: nextTrainee.rank,
        concreteRewardText: nextTrainee.concreteRewardText,
        crossModes: nextTrainee.crossModes || []
      } : null
    };
  }

  /**
   * Dynamic Auto-Hide Completion Registry (Section 13.1 & Section 14.1):
   * Dynamically inspects live save vs catalog. If 100% complete, UI collapses into `已完成 (N)` and skips compute!
   */
  function computeCompletionRegistry(snap, data = {}) {
    const platesHeld = new Set(snap?.under?.plates || []);
    const platesDone = ALL_17_PLATES.every(p => platesHeld.has(p));

    const allGemKeys = Object.keys(data?.live?.gz || {});
    const megaG = snap?.mega?.g || {};
    const megaDone = allGemKeys.length > 0 && allGemKeys.every(k => !!megaG[k]);

    const dexCaught = new Set((snap?.dexCaught || []).map(Number));
    const dexShiny = new Set((snap?.dexShiny || []).map(Number));
    for (const m of snap?.mons || []) {
      if (m && !m.borrowed) {
        dexCaught.add(+m.i);
        if (m.s) dexShiny.add(+m.i);
      }
    }
    const spikyPichuDone = dexCaught.has(17201) || (snap?.mons || []).some(m => +m?.i === 17201);

    const completedRiddles = ONE_TIME_RIDDLES.filter(r => dexCaught.has(r.legend));
    const allRiddlesDone = completedRiddles.length === ONE_TIME_RIDDLES.length;

    const today = snap?.today || RNG.parisDate();
    const dailies = [
      { key: 'candy', label: '今日糖果工厂', done: snap?.candy?.played === today },
      { key: 'bloc', label: '今日宝可方块', done: snap?.bloc?.played === today },
      { key: 'under', label: '今日地下探索', done: snap?.under?.day === today && (snap?.under?.sent || 0) >= 5 + (snap?.under?.extra || 0) },
      { key: 'gift', label: '今日好友赠礼', done: !!snap?.sentGiftToday },
      { key: 'raid', label: '今日异色团战', done: (snap?.doneRegions || ['kanto']).every(rg => !!snap?.raids?.done?.[`${rg}|${today}`]) }
    ];

    const completedRegions = [];
    for (const [rk, info] of Object.entries(data?.species?.regions || {})) {
      const ids = info.ids || [];
      if (ids.length > 0 && ids.every(id => dexCaught.has(+id)) && ids.every(id => dexShiny.has(+id))) {
        completedRegions.push(rk);
      }
    }

    const modules = [
      { key: 'plates', label: '阿尔宙斯石板', current: platesHeld.size, total: 17, complete: platesDone },
      { key: 'megaStones', label: '超级石图鉴', current: allGemKeys.filter(k => !!megaG[k]).length, total: allGemKeys.length || 42, complete: megaDone },
      { key: 'spikyPichu', label: '刺刺耳皮丘', current: spikyPichuDone ? 1 : 0, total: 1, complete: spikyPichuDone },
      { key: 'riddles', label: '传说石门一次性解谜', current: completedRiddles.length, total: ONE_TIME_RIDDLES.length, complete: allRiddlesDone }
    ];

    const completedModules = modules.filter(m => m.complete);
    const activeModules = modules.filter(m => !m.complete);

    return {
      modules,
      completedModules,
      activeModules,
      completedCount: completedModules.length,
      completedFooterLabel: `已完成 (${completedModules.length})`,
      completedRiddleKeys: completedRiddles.map(r => r.key),
      dailies,
      activeDailies: dailies.filter(d => !d.done),
      completedDailies: dailies.filter(d => d.done),
      completedRegions
    };
  }

  function towerRankFromExactPlan(towerPlan, snap, data) {
    const nextBp = Math.floor(towerPlan.targetFloor) * 5 + Math.floor(towerPlan.targetFloor / 10) * 20;
    const curBp = Math.floor(towerPlan.baseline.medianFloor) * 5 + Math.floor(towerPlan.baseline.medianFloor / 10) * 20;
    const bpGain = Math.max(25, nextBp - curBp);
    const rankings = (towerPlan.singleMonRankings || [])
      .filter((r) => {
        const mon = (snap?.mons || []).find(x => String(x.u) === String(r.uid));
        return mon && !STATS.isGraduatedForCultivation(mon, data);
      })
      .map(r => ({
        uid: r.uid, id: r.id,
        name: data?.species?.sp?.[r.id]?.n || String(r.id),
        shiny: r.shiny, level: r.fromLevel, toLevel: r.toLevel, rank: r.rank,
        bottleneck: '缺经验', actionType: 'level_up', actionLabel: '升至 Lv.' + r.toLevel,
        costText: formatCandyDoseText(r.cost.dose, r.cost.xlEquivalent),
        xlEquivalentCost: r.cost.xlEquivalent, candyDose: r.cost.dose, gemsNeeded: 0, tasteBlocksNeeded: 0,
        marginalFloorGain: r.floorGain, marginalGain: r.floorGain,
        concreteRewardText: '冲破第 ' + towerPlan.targetFloor + ' 层奖励档（+' + r.floorGain + '层 · 多拿 +' + bpGain + ' BP' + (towerPlan.targetFloor >= 80 ? ' + 异色蛋' : '') + '）',
        roiScore: +(r.floorGain / Math.max(0.05, r.cost.xlEquivalent)).toFixed(4)
      }));
    return { kind: 'cultivation_rankings', tab: 'tower', exact: true, lowestCandyPlan: towerPlan.plan, baselineFloor: towerPlan.baseline.medianFloor, targetFloor: towerPlan.targetFloor, rankings };
  }

  function buildInstantTowerSummary(snap, data) {
    const rules = STATS.resolveCandyRules(snap);
    const recorded = Math.max(0, Math.floor(+(snap?.tower?.bestFloor ?? snap?.tower?.top ?? 0) || 0));
    const targetFloor = recorded > 0 ? TOWER.nextRewardTierOf(recorded) : null;
    const { candidates } = collectUngraduatedCandidates(snap, data, {});
    const scored = (candidates || []).filter(m => TOWER.isTowerEligibleMon(m) && (m.l || 1) < rules.cap).map((m) => {
      const sp = data?.bloc?.sp?.[m.i]?.[0] || [80, 80, 80, 80, 80, 80];
      const bst = sp[0] + sp[1] + sp[2] + sp[3] + sp[4] + sp[5];
      return { m, potential: bst * Math.pow(1.15, m.r || 0) * (m.s ? 1.1 : 1) };
    });
    const bestBySpecies = new Map();
    for (const c of scored) {
      const prev = bestBySpecies.get(c.m.i);
      if (!prev || c.potential > prev.potential) bestBySpecies.set(c.m.i, c);
    }
    const rankings = [...bestBySpecies.values()].sort((a, b) => b.potential - a.potential).slice(0, 4).map(({ m, potential }) => {
      const toLevel = Math.min(rules.cap, Math.max((m.l || 1) + 1, targetFloor ? TOWER.towerFloorLevel(targetFloor) : 100));
      let cost = null;
      try { cost = STATS.minCandyCostToTarget(m, toLevel, rules, null, { allowRare: false }); } catch (_) {}
      return {
        uid: String(m.u), id: m.i, name: data?.species?.sp?.[m.i]?.n || String(m.i), shiny: !!m.s,
        level: m.l || 1, toLevel, rank: m.r || 0,
        bottleneck: '缺经验', actionType: 'level_up', actionLabel: '升至 Lv.' + toLevel,
        costText: cost ? formatCandyDoseText(cost.dose, cost.xlEquivalent) : '',
        xlEquivalentCost: cost ? cost.xlEquivalent : 0, candyDose: cost ? cost.dose : null, gemsNeeded: 0, tasteBlocksNeeded: 0,
        marginalFloorGain: 0, marginalGain: 0,
        concreteRewardText: targetFloor ? ('候选主力 · 目标第 ' + targetFloor + ' 层奖励档（精确收益后台计算中）') : '候选主力（精确收益后台计算中）',
        roiScore: +(potential / 1000).toFixed(4), instantEstimate: true
      };
    });
    return { kind: 'cultivation_rankings', tab: 'tower', exact: false, recordedBestFloor: recorded || null, baselineFloor: recorded || null, targetFloor, lowestCandyPlan: null, rankings };
  }

  function mergeExactTowerIntoGuide(guide, towerPlan, snap, data = {}) {
    if (!guide || !Array.isArray(guide.pillars) || !towerPlan || !towerPlan.baseline) return guide;
    const tr = towerRankFromExactPlan(towerPlan, snap, data);
    const pillars = guide.pillars.map((p) => {
      if (p.key !== 'tower') return p;
      const theme = String(p.subtitle || '').split(' · ')[0];
      return { ...p, exact: true, subtitle: theme + ' · 最少糖冲第 ' + tr.targetFloor + ' 层', baselineFloor: tr.baselineFloor, targetFloor: tr.targetFloor, lowestCandyPlan: tr.lowestCandyPlan,
        rows: tr.rankings.slice(0, 10).map(r => ({ ...r, pillarLabel: '对战塔', crossModes: r.crossModes || ['对战塔'], crossModeBadge: null })) };
    });
    return { ...guide, pillars, towerExact: true };
  }

  /**
   * #1 Centerpiece View Solver: `solveCultivationGuide(snap, data, opts)` (Sections 12, 15, 16, 19)
   */
  function solveCultivationGuide(snap, data = {}, opts = {}) {
    const today = opts.day || snap?.today || RNG.parisDate();
    const rules = STATS.resolveCandyRules(snap);
    const completionRegistry = computeCompletionRegistry(snap, data);
    const smartCandy = STATS.calculateFloatingCandyLine(snap, data);
    const megaNext = FORECAST ? FORECAST.resolveMegaNextPreview(snap, data) : null;
    const tower4Weeks = FORECAST ? FORECAST.forecastBattleTower4Weeks() : [];

    // 1. Pillar 1: 能量方块 (Pokéblock)
    const blocRank = solveCultivationRankings(snap, data, { ...opts, tab: 'pokeblock', topK: 10 });
    // 2. Pillar 2: 糖果工厂 (Candy Factory)
    const candyRank = solveCultivationRankings(snap, data, { ...opts, tab: 'candy', topK: 10 });
    // 3. Pillar 3: Boss / 超级与传说团体战 (Mega & Legendary Raids)
    const targetBossId = +(opts.bossId || megaNext?.foe || snap?.cur?.zone || 73831);
    const bossRoi = RAID_BOSS.solveBossMarginalRoi(snap, data, {
      bid: targetBossId,
      mode: 'boss',
      trials: opts.mode === 'deep' ? 48 : 24,
      maxCandidates: 10,
      checkAllSixTiers: opts.mode === 'deep'
    });
    // 4. Pillar 4: 对战塔 (Battle Tower)
    const towerRank = (opts.cachedTowerPlan && opts.cachedTowerPlan.baseline)
      ? towerRankFromExactPlan(opts.cachedTowerPlan, snap, data)
      : (opts.exactTower ? solveCultivationRankings(snap, data, { ...opts, tab: 'tower', samples: opts.mode === 'deep' ? 3 : 1 }) : buildInstantTowerSummary(snap, data));
    // 5. Pillar 5: 每日活动 / 闪光团体战 (Daily Shiny Raid w/ 2-own + up to 4 borrowed friend lends!)
    const dailyRaidBossId = +(opts.dailyRaidBossId || snap?.serverDaily?.raidsToday?.kanto || 130);
    const dailyRaidRoi = RAID_BOSS.solveBossMarginalRoi(snap, data, {
      bid: dailyRaidBossId,
      mode: 'daily_raid',
      trials: 24,
      maxCandidates: 10,
      checkAllSixTiers: false
    });

    // Normalize rows across all 5 pillars & compute 「一宠多用」 cross-mode badges!
    const modeHitsByUid = new Map();
    const recordModeHit = (uid, modeLabel) => {
      if (!uid) return;
      let set = modeHitsByUid.get(uid);
      if (!set) { set = new Set(); modeHitsByUid.set(uid, set); }
      set.add(modeLabel);
    };

    blocRank.rankings = filterRowsDropDominatedNormals(snap, blocRank.rankings).slice(0, 10);
    candyRank.rankings = filterRowsDropDominatedNormals(snap, candyRank.rankings).slice(0, 10);
    if (Array.isArray(bossRoi.upgrades)) bossRoi.upgrades = filterRowsDropDominatedNormals(snap, bossRoi.upgrades).slice(0, 10);
    if (Array.isArray(dailyRaidRoi.upgrades)) dailyRaidRoi.upgrades = filterRowsDropDominatedNormals(snap, dailyRaidRoi.upgrades).slice(0, 10);
    towerRank.rankings = filterRowsDropDominatedNormals(snap, towerRank.rankings).slice(0, 10);
    const blocCombo = evaluateTopComboTier(snap, data, blocRank.rankings, 'pokeblock', opts);
    const candyCombo = evaluateTopComboTier(snap, data, candyRank.rankings, 'candy', opts);
    blocRank.topCombo = blocCombo;
    candyRank.topCombo = candyCombo;
    const summarizeWinCombo = (basePct, upgrades, label) => {
      const top = (upgrades || []).slice(0, 3);
      if (basePct >= 100) return { canReachNextTier: false, summary: `${label}当前胜率已 100%，前1~3名无需再练` };
      if (!top.length) return { canReachNextTier: false, summary: `${label}暂无可提升候选` };
      const sumGain = top.reduce((s, u) => s + Math.max(0, +(u.winDeltaPct ?? ((u.afterWinPct || 0) - (u.beforeWinPct || basePct))) || 0), 0);
      const est = Math.min(100, +(basePct + sumGain * 0.85).toFixed(1));
      const reach = est >= 95 || est >= Math.ceil((basePct + 1) / 10) * 10;
      return {
        canReachNextTier: reach,
        summary: `前${top.length}名一起练预计胜率 ${basePct}% → ${est}%（${reach ? '可跨下一胜率档' : '小幅提升，未跨档'}）`
      };
    };
    const bossCombo = summarizeWinCombo(bossRoi.baselineWinPct || 0, bossRoi.upgrades, '超团/首领');
    const dailyCombo = summarizeWinCombo(dailyRaidRoi.baselineWinPct || 0, dailyRaidRoi.upgrades, '每日异色团战');
    const towerTop = (towerRank.rankings || []).slice(0, 3);
    const towerCombo = {
      canReachNextTier: !!(towerRank.exact && towerRank.targetFloor && towerRank.baselineFloor && towerRank.targetFloor > towerRank.baselineFloor && towerTop.length),
      summary: towerTop.length
        ? (towerRank.exact
          ? `前${towerTop.length}名一起练目标冲第 ${towerRank.targetFloor} 层（${towerRank.targetFloor > (towerRank.baselineFloor || 0) ? '可跨下一10层档' : '维持当前档'}）`
          : `前${towerTop.length}名一起练冲第 ${towerRank.targetFloor || ((towerRank.baselineFloor || 0) + 10)} 层（后台精确方案校验中）`)
        : '对战塔候选计算中'
    };


    blocRank.rankings.forEach(r => recordModeHit(r.uid, '方块'));
    candyRank.rankings.forEach(r => recordModeHit(r.uid, '糖厂'));
    bossRoi.upgrades.forEach(r => recordModeHit(r.uid, '超团/首领'));
    towerRank.rankings.forEach(r => recordModeHit(r.uid, '对战塔'));
    dailyRaidRoi.upgrades.forEach(r => recordModeHit(r.uid, '异色团战'));

    const attachCrossBadge = (row, pillarLabel) => {
      const modes = [...(modeHitsByUid.get(row.uid) || [pillarLabel])];
      return {
        ...row,
        pillarLabel,
        crossModes: modes,
        crossModeBadge: modes.length >= 2 ? `一宠多用: ${modes.join('+')}` : null
      };
    };

    const normalizeBossUpgrade = (u, pillarLabel) => attachCrossBadge({
      uid: u.uid,
      id: u.id,
      name: u.name,
      shiny: u.shiny,
      level: u.fromLevel,
      rank: u.fromRank,
      bottleneck: u.bottleneck,
      actionType: u.toRank > u.fromRank ? 'rank_up' : 'level_up',
      actionLabel: u.toRank > u.fromRank ? `${u.fromRank}阶→${u.toRank}阶 Lv.${u.toLevel}` : `Lv.${u.fromLevel}→${u.toLevel}`,
      costText: formatCandyDoseText(u.candyDose, u.xlEquivalentCost, u.gemsNeeded, 0),
      xlEquivalentCost: u.xlEquivalentCost,
      candyDose: u.candyDose,
      gemsNeeded: u.gemsNeeded,
      tasteBlocksNeeded: 0,
      concreteRewardText: u.concreteText,
      beforeWinPct: u.beforeWinPct,
      afterWinPct: u.afterWinPct,
      winDeltaPct: u.winDeltaPct,
      roiScore: +(u.roiPerXl * 50).toFixed(4)
    }, pillarLabel);

    const pillars = [
      {
        key: 'pokeblock',
        title: '能量方块',
        subtitle: '今晚冲击红/蓝方块与神秘糖果',
        rows: blocRank.rankings.slice(0, 10).map(r => attachCrossBadge(r, '方块')),
        topCombo: blocRank.topCombo
      },
      {
        key: 'candy',
        title: '糖果工厂',
        subtitle: '今晚冲击5层奖励档神奇糖与经验糖',
        rows: candyRank.rankings.slice(0, 10).map(r => attachCrossBadge(r, '糖厂')),
        topCombo: candyRank.topCombo
      },
      {
        key: 'raid_boss',
        title: 'Boss / 超级与传说团体战',
        subtitle: `${megaNext?.zh || '超级/传说首领'} 边际胜率提升${bossRoi.usedFriendLend ? '（已计入好友借用）' : ''}`,
        baselineWinPct: bossRoi.baselineWinPct,
        oneTeamAllTiers: bossRoi.oneTeamAllTiers,
        rows: bossRoi.upgrades.slice(0, 10).map(u => normalizeBossUpgrade(u, '超团/首领')),
        topCombo: bossCombo
      },
      {
        key: 'tower',
        title: '对战塔',
        exact: !!towerRank.exact,
        subtitle: '本周主题 ' + (tower4Weeks[0]?.openingThemes?.[0]?.typesZh || '双属性') + ' · ' + (towerRank.exact ? ('最少糖冲第 ' + towerRank.targetFloor + ' 层') : (towerRank.targetFloor ? ('历史最高 ' + towerRank.baselineFloor + ' 层 · 目标第 ' + towerRank.targetFloor + ' 层（精确方案后台计算中）') : '精确方案后台计算中')),
        baselineFloor: towerRank.baselineFloor,
        targetFloor: towerRank.targetFloor,
        lowestCandyPlan: towerRank.lowestCandyPlan,
        rows: towerRank.rankings.slice(0, 10).map(r => attachCrossBadge(r, '对战塔')),
        topCombo: towerCombo
      },
      {
        key: 'daily_shiny',
        title: '每日活动 / 闪光团体战',
        subtitle: `2自选 + 最多4好友借用（当前胜率 ${dailyRaidRoi.baselineWinPct}%）`,
        baselineWinPct: dailyRaidRoi.baselineWinPct,
        usedFriendLend: dailyRaidRoi.usedFriendLend,
        rows: dailyRaidRoi.upgrades.slice(0, 10).map(u => normalizeBossUpgrade(u, '异色团战')),
        topCombo: dailyCombo
      }
    ];

    const flatQueue = pillars.flatMap(p => p.rows);
    const budgetAllocator = allocateCandyBudget(snap, flatQueue, megaNext, rules);
    const mysteryCandySnipes = BLOC.findMysteryCandySnipes(snap, data, { maxCandies: 2, limit: 6 });
    const relayPrompt = checkMaxLevelRelay(snap, smartCandy, flatQueue, data);

    // Morning Overview Card (Section 14.1)
    const candyTopicRaw = snap?.serverDaily?.candyToday || snap?.candy?.run?.type || null;
    const candyTopic = (CANDY.CANDY_TYPES.includes(candyTopicRaw) ? candyTopicRaw : null);
    const blocTopic = snap?.serverDaily?.blocToday || null;
    const rankedMorning = [
      ...((pillars.find(p => p.key === 'pokeblock') || {}).rows || []),
      ...((pillars.find(p => p.key === 'candy') || {}).rows || []),
      ...flatQueue
    ];
    const seenMorning = new Set();
    const morningTopPicks = [];
    for (const row of rankedMorning) {
      if (!row || !row.uid || seenMorning.has(String(row.uid))) continue;
      seenMorning.add(String(row.uid));
      morningTopPicks.push(row);
      if (morningTopPicks.length >= 3) break;
    }
    if (!morningTopPicks.length && budgetAllocator.recommendedCombo.length) {
      morningTopPicks.push(...budgetAllocator.recommendedCombo.slice(0, 3));
    }

    const morningOverview = {
      today,
      candyTopicLabel: candyTopic ? `今日属性：${CANDY.CANDY_TYPE_ZH[candyTopic] || candyTopic}` : '今日属性：同步中…',
      blocTopicLabel: blocTopic
        ? `${data?.species?.sp?.[blocTopic.boss]?.n || '#' + blocTopic.boss} · ${BLOC.TASTE_LABELS[blocTopic.taste]?.zh || blocTopic.taste}`
        : '红/蓝方块优先备战',
      dailyShinyLabel: snap?.serverDaily?.raidsToday
        ? `今日6区异色团战已就绪（好友可借 ${(snap?.borrowedMons || []).filter(m => m.unlocked).length} 只）`
        : `好友可借 ${(snap?.borrowedMons || []).filter(m => m.unlocked).length} 只`,
      megaNextLabel: megaNext ? `下周预告: ${megaNext.zh} (${megaNext.week})` : null,
      topTonightPicks: morningTopPicks
    };

    return {
      kind: 'cultivation_guide',
      today,
      excludedGraduatedCount: blocRank.excludedGraduatedCount,
      morningOverview,
      budgetAllocator,
      pillars,
      mysteryCandySnipes,
      relayPrompt,
      smartCandy,
      megaNext,
      completionRegistry
    };
  }

  return Object.freeze({
    VALID_TABS,
    buildNextUpgradeAction,
    collectUngraduatedCandidates,
    hasStrongerShinyOwned,
    filterRowsDropDominatedNormals,
    evaluateTopComboTier,
    buildFullyTrainedMon,
    solveCultivationRankings,
    allocateCandyBudget,
    checkMaxLevelRelay,
    computeCompletionRegistry,
    solveCultivationGuide,
    buildInstantTowerSummary,
    mergeExactTowerIntoGuide
  });
});
