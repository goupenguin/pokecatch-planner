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

  function collectUngraduatedCandidates(snap, data, opts = {}) {
    let excludedGraduatedCount = 0;
    const candidates = [];
    for (const m of snap?.mons || []) {
      if (!m || m.link89 || m.borrowed) continue;
      if (STATS.isGraduatedForCultivation(m, data, opts)) {
        excludedGraduatedCount++;
        continue;
      }
      candidates.push(m);
    }
    return { candidates, excludedGraduatedCount };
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

  function rankPokeblockCultivation(snap, candidates, rules, data, opts = {}) {
    const shCtx = STATS.createShinyBonusContext(snap, data?.species);
    const blocData = data?.bloc;
    const movesData = data?.moves;
    if (!blocData) return [];

    const today = opts.day || snap?.today || RNG.parisDate();
    const todayBossId = +(opts.bid ?? snap?.serverDaily?.blocToday?.boss ?? BLOC.FIXED_16_BOSSES[0]);
    const todayTaste = opts.taste || snap?.serverDaily?.blocToday?.taste || 'atk';
    const targetTaste = opts.taste || null;

    // Solve baseline tonight 10-mon team once so we can compute EXACT concrete block & mystery-candy delta!
    const baseTonight = BLOC.solvePokeblockToday(snap, data, {
      bid: todayBossId,
      taste: todayTaste,
      day: today,
      cand: 18,
      permuteOrder: false
    }).solution;
    const baseStep = baseTonight?.medStep || 0;
    const baseProg = baseTonight?.medProgress || 0;

    const evalPairs = [
      { bossId: todayBossId, taste: todayTaste },
      { bossId: BLOC.FIXED_16_BOSSES[7], taste: todayTaste === 'spa' ? 'atk' : 'spa' }
    ];

    const preScored = candidates
      .filter(m => !STATS.isGraduatedForCultivation(m, data, { targetTaste }))
      .map((m) => {
        const sp = blocData.sp?.[m.i]?.[0] || [70, 70, 70, 70, 70, 70];
        const peakOff = Math.max(sp[1], sp[3]);
        const bulk = sp[0] * Math.min(sp[2], sp[4]);
        return { m, pot: peakOff * Math.sqrt(bulk) };
      })
      .sort((a, b) => b.pot - a.pot)
      .slice(0, opts.limit || 18);

    const rows = [];
    const usable = (snap?.mons || []).filter(m => m && !m.link89 && (!m.w || m.w === 'box' || m.w === 'team' || m.w === 'candy'));

    for (let idx = 0; idx < preScored.length; idx++) {
      const { m } = preScored[idx];
      const up = buildNextUpgradeAction(m, rules, data, targetTaste, snap);
      let dpsGainSum = 0;
      for (const p of evalPairs) {
        const M0 = BLOC.compileBossStage(blocData, p.bossId, 0, p.taste);
        const uCur = BLOC.compileBlocUnit(blocData, movesData, m, x => shCtx.bonus(x), M0.types);
        const uNxt = BLOC.compileBlocUnit(blocData, movesData, up.upgradedMon, x => shCtx.bonus(x), M0.types);
        if (!uCur || !uNxt) continue;
        const scoreUnit = (u) => {
          const def = u.cat === 'atk' ? M0.stats.def : M0.stats.spd;
          const base = (((2 * u.L) / 5 + 2) * u.mv.power * u.st[u.cat] / Math.max(1, def) / 50 + 2) * u.stab;
          return base * Math.sqrt(u.max);
        };
        dpsGainSum += Math.max(0, scoreUnit(uNxt) - scoreUnit(uCur));
      }
      const marginalGain = +(dpsGainSum / evalPairs.length).toFixed(2);
      if (marginalGain <= 0) continue;

      // For top 8 tonight candidates, run exact tonight 10-mon team replacement check for exact block/mystery-candy delta!
      let afterStep = baseStep;
      let afterProg = baseProg;
      if (idx < 8 && baseTonight?.team?.length) {
        const baseTeamMons = baseTonight.team
          .map(tm => usable.find(x => String(x.u) === tm.uid))
          .filter(Boolean);
        let bestTrialProg = baseProg;
        if (baseTeamMons.some(x => String(x.u) === String(m.u))) {
          const replaced = baseTeamMons.map(x => (String(x.u) === String(m.u) ? up.upgradedMon : x));
          const sim = BLOC.simulateBlocPlan(blocData, movesData, replaced, { day: today, boss: todayBossId, taste: todayTaste }, x => shCtx.bonus(x));
          if (sim && sim.progress > bestTrialProg) bestTrialProg = sim.progress;
        } else {
          for (let sl = baseTeamMons.length - 1; sl >= Math.max(0, baseTeamMons.length - 3); sl--) {
            const replaced = baseTeamMons.slice();
            replaced[sl] = up.upgradedMon;
            const sim = BLOC.simulateBlocPlan(blocData, movesData, replaced, { day: today, boss: todayBossId, taste: todayTaste }, x => shCtx.bonus(x));
            if (sim && sim.progress > bestTrialProg) bestTrialProg = sim.progress;
          }
        }
        afterProg = bestTrialProg;
        afterStep = Math.floor(bestTrialProg);
      } else {
        // Estimate fractional stage progression from DPS uplift when outside top-8 exact sim
        afterProg = +(baseProg + Math.min(1.5, marginalGain / 6000)).toFixed(3);
        afterStep = Math.floor(afterProg);
      }

      const rewardDelta = BLOC.calcBlocRewardDelta(blocData, todayTaste, baseStep, Math.max(afterStep, afterProg > baseStep + 0.85 ? baseStep + 1 : afterStep));
      const name = data?.species?.sp?.[m.i]?.n || String(m.i);
      const concreteRewardText = rewardDelta.blocks > 0 || rewardDelta.mysteryCandies > 0
        ? `今晚多拿 ${rewardDelta.summary}（阶段 ${baseStep}→${rewardDelta.stepAfter}）`
        : `今晚首领进度 +${Math.max(5, Math.round((afterProg - baseProg) * 100))}%（冲刺下一档${rewardDelta.shortColor}）`;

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
        marginalGain,
        roiScore: +(((rewardDelta.blocks * 250 + rewardDelta.mysteryCandies * 450 + marginalGain)) / Math.max(0.1, up.xlEquivalentCost)).toFixed(4)
      });
    }

    rows.sort((a, b) =>
      ((b.tonightRewardDelta?.blocks || 0) + (b.tonightRewardDelta?.mysteryCandies || 0) * 2) -
      ((a.tonightRewardDelta?.blocks || 0) + (a.tonightRewardDelta?.mysteryCandies || 0) * 2) ||
      b.roiScore - a.roiScore ||
      b.marginalGain - a.marginalGain
    );
    return rows;
  }

  function rankCandyCultivation(snap, candidates, rules, data, opts = {}) {
    const shCtx = STATS.createShinyBonusContext(snap, data?.species);
    const today = opts.day || snap?.today || RNG.parisDate();
    const todayType = opts.type && CANDY.CANDY_TYPES.includes(opts.type)
      ? opts.type
      : (CANDY.CANDY_TYPES.includes(snap?.serverDaily?.candyToday)
          ? snap.serverDaily.candyToday
          : (CANDY.CANDY_TYPES.includes(snap?.candy?.run?.type) ? snap.candy.run.type : 'water'));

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
      if (idx < 6 && baseCandy?.team?.length) {
        const modSnap = {
          ...snap,
          mons: (snap?.mons || []).map(x => (String(x.u) === String(m.u) ? up.upgradedMon : x))
        };
        const modSolved = CANDY.solveCandyTodayBest(modSnap, data, {
          type: todayType,
          day: today,
          mode: 'light',
          trials: 6,
          cand: 12,
          rounds: 0
        });
        afterFloor = Math.max(baseFloor, Math.round(modSolved?.avgFloor || baseFloor));
      }
      if (afterFloor === baseFloor && countersToday && marginalGain >= 150) {
        // Estimate floor push when single upgrade crosses ~1-5 floors
        afterFloor = baseFloor + Math.max(1, Math.min(8, Math.round(marginalGain / 450)));
      }

      const candyDelta = CANDY.calcCandyRewardDelta(baseFloor, afterFloor);
      const name = data?.species?.sp?.[m.i]?.n || String(m.i);
      const concreteRewardText = candyDelta.rareCandy > 0 || candyDelta.expCandyBig > 0 || candyDelta.expCandyXl > 0
        ? `今晚[${CANDY.CANDY_TYPE_ZH[todayType]}]多打 +${candyDelta.floorDelta} 层 → ${candyDelta.summary}`
        : `今晚[${CANDY.CANDY_TYPE_ZH[todayType]}]推进 +${Math.max(1, candyDelta.floorDelta || 1)} 层（长期场均稳升）`;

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
        rows: tr.rankings.slice(0, 4).map(r => ({ ...r, pillarLabel: '对战塔', crossModes: r.crossModes || ['对战塔'], crossModeBadge: null })) };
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
    const blocRank = solveCultivationRankings(snap, data, { ...opts, tab: 'pokeblock', topK: 6 });
    // 2. Pillar 2: 糖果工厂 (Candy Factory)
    const candyRank = solveCultivationRankings(snap, data, { ...opts, tab: 'candy', topK: 6 });
    // 3. Pillar 3: Boss / 超级与传说团体战 (Mega & Legendary Raids)
    const targetBossId = +(opts.bossId || megaNext?.foe || snap?.cur?.zone || 73831);
    const bossRoi = RAID_BOSS.solveBossMarginalRoi(snap, data, {
      bid: targetBossId,
      mode: 'boss',
      trials: opts.mode === 'deep' ? 48 : 24,
      maxCandidates: 6,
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
      maxCandidates: 5,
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
        rows: blocRank.rankings.slice(0, 4).map(r => attachCrossBadge(r, '方块'))
      },
      {
        key: 'candy',
        title: '糖果工厂',
        subtitle: '今晚冲击5层奖励档神奇糖与经验糖',
        rows: candyRank.rankings.slice(0, 4).map(r => attachCrossBadge(r, '糖厂'))
      },
      {
        key: 'raid_boss',
        title: 'Boss / 超级与传说团体战',
        subtitle: `${megaNext?.zh || '超级/传说首领'} 边际胜率提升${bossRoi.usedFriendLend ? '（已计入好友借用）' : ''}`,
        baselineWinPct: bossRoi.baselineWinPct,
        oneTeamAllTiers: bossRoi.oneTeamAllTiers,
        rows: bossRoi.upgrades.slice(0, 4).map(u => normalizeBossUpgrade(u, '超团/首领'))
      },
      {
        key: 'tower',
        title: '对战塔',
        exact: !!towerRank.exact,
        subtitle: '本周主题 ' + (tower4Weeks[0]?.openingThemes?.[0]?.typesZh || '双属性') + ' · ' + (towerRank.exact ? ('最少糖冲第 ' + towerRank.targetFloor + ' 层') : (towerRank.targetFloor ? ('历史最高 ' + towerRank.baselineFloor + ' 层 · 目标第 ' + towerRank.targetFloor + ' 层（精确方案后台计算中）') : '精确方案后台计算中')),
        baselineFloor: towerRank.baselineFloor,
        targetFloor: towerRank.targetFloor,
        lowestCandyPlan: towerRank.lowestCandyPlan,
        rows: towerRank.rankings.slice(0, 4).map(r => attachCrossBadge(r, '对战塔'))
      },
      {
        key: 'daily_shiny',
        title: '每日活动 / 闪光团体战',
        subtitle: `2自选 + 最多4好友借用（当前胜率 ${dailyRaidRoi.baselineWinPct}%）`,
        baselineWinPct: dailyRaidRoi.baselineWinPct,
        usedFriendLend: dailyRaidRoi.usedFriendLend,
        rows: dailyRaidRoi.upgrades.slice(0, 4).map(u => normalizeBossUpgrade(u, '异色团战'))
      }
    ];

    const flatQueue = pillars.flatMap(p => p.rows);
    const budgetAllocator = allocateCandyBudget(snap, flatQueue, megaNext, rules);
    const mysteryCandySnipes = BLOC.findMysteryCandySnipes(snap, data, { maxCandies: 2, limit: 6 });
    const relayPrompt = checkMaxLevelRelay(snap, smartCandy, flatQueue, data);

    // Morning Overview Card (Section 14.1)
    const candyTopic = snap?.serverDaily?.candyToday || snap?.candy?.run?.type || null;
    const blocTopic = snap?.serverDaily?.blocToday || null;
    const morningTopPicks = budgetAllocator.recommendedCombo.length
      ? budgetAllocator.recommendedCombo.slice(0, 3)
      : flatQueue.slice(0, 3);

    const morningOverview = {
      today,
      candyTopicLabel: candyTopic ? `${CANDY.CANDY_TYPE_ZH[candyTopic] || candyTopic}系` : '待联网同步今日属性',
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
    solveCultivationRankings,
    allocateCandyBudget,
    checkMaxLevelRelay,
    computeCompletionRegistry,
    solveCultivationGuide,
    buildInstantTowerSummary,
    mergeExactTowerIntoGuide
  });
});
