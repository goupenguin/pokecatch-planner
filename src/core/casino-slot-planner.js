/**
 * Poke'Catch Planner v4.0.0 — Cross-`bet × lines` Deterministic Slot Lookahead & Quick-Stop Planner
 * Pure zero-DOM mathematical & timing core shared by `src/content/slot-turbo.js` and Node benchmarks.
 *
 * Verified directly from official `v0.6.31` (`@3118292`):
 *   - Bucket key: `ct = "${bet}x${lines}"`, cursor `wt = sq[ct] || 0`, `sq[ct] = wt + 1`
 *   - Reel stops: `[0, 1, 2].map(r => Math.min(19, Math.floor(fixedRoll("slot", "${ct}:${wt}", r) * 20)))`
 *   - Quick-Stop (`ds?.()`): clicking spin while `tt === true` cancels the `650ms / 330ms / 1700ms`
 *     per-reel wait timers (divided by game speed `Y()`), cutting spin wall-clock time to ~20–30%!
 *   - Also computes exact deterministic Pachinko Mystery (`mys`) & Coin Pusher Sky Drop (`pushsky`) badges.
 */
(function (root, factory) {
  const rng = (typeof module === 'object' && module.exports) ? require('./rng.js') : root.PCP_RNG;
  const api = factory(rng);
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.PCP_SLOT_PLANNER = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function (RNG) {
  'use strict';

  const CS_REELS = Object.freeze([
    Object.freeze('seven berry psy koki pika bar magneti berry psy koki seven pika magneti berry koki psy bar pika magneti berry'.split(' ')),
    Object.freeze('bar psy seven koki berry magneti pika koki psy bar berry magneti seven pika koki psy berry magneti pika koki'.split(' ')),
    Object.freeze('koki seven psy berry magneti pika bar koki psy berry magneti psy pika koki bar berry magneti psy pika koki'.split(' '))
  ]);

  // Official 5 paylines across 3x3 window: middle, top, bottom, diag-down, diag-up
  const CS_LINES = Object.freeze([
    Object.freeze([1, 1, 1]),
    Object.freeze([0, 0, 0]),
    Object.freeze([2, 2, 2]),
    Object.freeze([0, 1, 2]),
    Object.freeze([2, 1, 0])
  ]);

  const CS_PAY = Object.freeze({
    seven: 220,
    bar: 66,
    pika: 15,
    magneti: 12,
    psy: 10,
    koki: 8,
    berry: 6
  });

  const CS_BETS = Object.freeze([1, 5, 10, 50, 100, 250]);
  const CS_LINE_OPTIONS = Object.freeze([1, 3, 5]);
  const COIN_PRICE_MONEY = 833.3333333333334; // 2500 money per 3-line x1 spin (~833.33 per bet*line)
  const COST_PER_BET_LINE = 2500 / 3;

  // Naive reel wait durations in official `Hs()` before `ds?.()` quick-stop (ms at 1x speed)
  const NAIVE_REEL_WAIT_MS = Object.freeze([650, 330, 1700]); // Total 2680ms + ~140ms startup = 2820ms
  const QUICK_STOP_TAP_MS = Object.freeze([145, 75, 75]);     // Startup + 3 quick-stop taps + settle (~580ms total -> ~20.5% of naive!)

  const CS_MYS_TABLE = Object.freeze([
    ['exp-candy-s', 19], ['berry-oran', 17], ['berry-pecha', 9], ['cheri-berry', 8.5],
    ['exp-candy-m', 10], ['pinap-berry', 5], ['lansat-berry', 5], ['berry-sitrus', 5],
    ['stone', 4], ['golden-razz-berry', 3], ['nanab-berry', 3], ['enigma-berry', 3], ['rowap-berry', 3],
    ['rare-candy', 1], ['exp-candy-xl', 0.5], ['starf-berry', 1.5], ['belue-berry', 2.5]
  ]);

  const CS_ITEM_ZH = Object.freeze({
    'exp-candy-s': '经验糖S', 'exp-candy-m': '经验糖M', 'exp-candy-xl': '经验糖XL', 'exp-candy-big': '经验糖大',
    'rare-candy': '神奇糖果', 'berry-oran': '橙橙果', 'berry-pecha': '桃桃果', 'cheri-berry': '樱子果',
    'berry-sitrus': '文柚果', 'pinap-berry': '凰梨果', 'lansat-berry': '兰萨果', 'golden-razz-berry': '金蔓莓果',
    'nanab-berry': '蕉香果', 'enigma-berry': '谜芝果', 'rowap-berry': '雾莲果', 'pomeg-berry': '榴石果', 'starf-berry': '星桃果',
    'belue-berry': '靛蓝果', 'fire-stone': '火之石', 'water-stone': '水之石', 'thunder-stone': '雷之石',
    'leaf-stone': '叶之石', 'moon-stone': '月之石', 'sun-stone': '日之石', 'shiny-stone': '光之石',
    'dusk-stone': '暗之石', 'dawn-stone': '觉醒之石', 'ice-stone': '冰之石', 'kings-rock': '王者之证',
    'metal-coat': '金属膜', 'dragon-scale': '龙之鳞片', 'prism-scale': '美丽鳞片',
    'deep-sea-tooth': '深海之牙', 'deep-sea-scale': '深海之鳞'
  });

  const CS_EVO_ITEMS = Object.freeze(['kings-rock', 'metal-coat', 'dragon-scale', 'prism-scale', 'deep-sea-tooth', 'deep-sea-scale']);
  const CS_GEM_TIERS = Object.freeze([0.6, 0.28, 0.1, 0.02]);
  const CS_GEM_TYPES = Object.freeze(['normal','fire','water','grass','electric','ice','fighting','poison','ground','flying','psychic','bug','rock','ghost','dragon','dark','steel','fairy']);
  const CS_TIER_ZH = Object.freeze(['普通', '罕见', '稀有', '传说']);
  const CS_TYPE_ZH = Object.freeze({
    normal:'一般',fire:'火',water:'水',grass:'草',electric:'电',ice:'冰',fighting:'格斗',poison:'毒',
    ground:'地面',flying:'飞行',psychic:'超能力',bug:'虫',rock:'岩石',ghost:'幽灵',dragon:'龙',dark:'恶',steel:'钢',fairy:'妖精'
  });

  function spinCostMoney(bet, lines = 3) {
    // Official slot cost: 2500 for 1x3; scales linearly with bet * (lines / 3) rounded to integer money
    return Math.round(bet * lines * COST_PER_BET_LINE);
  }

  /**
   * Evaluates a single deterministic spin in bucket `${bet}x${lines}` at cursor `wt`.
   */
  function evaluateSlotSpin(rollFn, bet, lines, wt) {
    const bucket = `${bet}x${lines}`;
    const key = `${bucket}:${wt}`;
    const stops = [
      Math.min(19, Math.floor(rollFn('slot', key, 0) * 20)),
      Math.min(19, Math.floor(rollFn('slot', key, 1) * 20)),
      Math.min(19, Math.floor(rollFn('slot', key, 2) * 20))
    ];

    const activeLines = Math.max(1, Math.min(CS_LINES.length, Math.floor(+lines || 3)));
    let multPayout = 0;
    let hasSeven = false;
    let hasBar = false;

    for (let li = 0; li < activeLines; li++) {
      const rows = CS_LINES[li];
      const a = CS_REELS[0][(stops[0] + rows[0]) % 20];
      const b = CS_REELS[1][(stops[1] + rows[1]) % 20];
      const c = CS_REELS[2][(stops[2] + rows[2]) % 20];
      if (a === b && b === c) {
        multPayout += CS_PAY[a] || 0;
        if (a === 'seven') hasSeven = true;
        else if (a === 'bar') hasBar = true;
      } else if (a === 'berry' && b === 'berry') {
        multPayout += 2;
      } else if (a === 'koki' && b === 'koki') {
        multPayout += 1;
      }
    }

    const coinsWon = multPayout * bet;
    const costMoney = spinCostMoney(bet, activeLines);
    return {
      bucket,
      bet,
      lines: activeLines,
      wt,
      stops,
      multPayout,
      coinsWon,
      costMoney,
      hasSeven,
      hasBar
    };
  }

  /**
   * Cross-`bet × lines` deterministic lookahead planner!
   * Because each `ct = "${bet}x${lines}"` bucket has its own independent cursor `sq[ct]`,
   * we cannot skip individual spins inside a bucket, BUT we CAN choose WHICH `(bet, lines)`
   * buckets to advance and how far to advance each prefix (`k = 1..horizon`) to maximize
   * net coins/cost & coins/second under the player's money budget!
   */
  function planOptimalCrossBucketSpins(snap, opts = {}) {
    const seed = snap?.seed || { since: '', id: '' };
    const key = opts.key || RNG.CS_HASH_KEY;
    const rollFn = RNG.mkRoll(key, seed.since, seed.id);

    const rawMoney = opts.money != null
      ? RNG.parseCompactNumber(opts.money)
      : Number.isFinite(+snap?.money)
      ? +snap.money
      : 0;
    const budgetPct = Math.max(1, Math.min(100, +(opts.budgetPct ?? 100)));
    const budgetMoney = Math.max(0, Math.floor((rawMoney || 0) * (budgetPct / 100)));

    const bets = Array.isArray(opts.bets) && opts.bets.length ? opts.bets : CS_BETS;
    const lineChoices = Array.isArray(opts.lineChoices) && opts.lineChoices.length ? opts.lineChoices : [3];
    const horizon = Math.max(4, Math.min(120, +(opts.horizon || 40)));
    const maxSpins = Math.max(1, Math.min(300, +(opts.maxSpins || 80)));
    const sqState = { ...(snap?.casino?.sq || opts.sq || {}) };
    const gameSpeed = Math.max(1, +(opts.gameSpeed || 1));

    // Precompute prefix tables for every (bet, lines) bucket
    const bucketPrefixes = [];
    for (const bet of bets) {
      for (const lines of lineChoices) {
        const bucket = `${bet}x${lines}`;
        const startWt = Math.max(0, Math.floor(+sqState[bucket] || 0));
        const prefixes = [];
        let cumCoins = 0;
        let cumCost = 0;
        let sevenHits = 0;
        let barHits = 0;
        for (let step = 1; step <= horizon; step++) {
          const sp = evaluateSlotSpin(rollFn, bet, lines, startWt + step - 1);
          cumCoins += sp.coinsWon;
          cumCost += sp.costMoney;
          if (sp.hasSeven) sevenHits++;
          if (sp.hasBar) barHits++;
          if (cumCost > budgetMoney) break;
          const coinsPer1kMoney = (cumCoins * 1000) / Math.max(1, cumCost);
          const quickTimeSec = (step * estimateSpinWallMs(true, gameSpeed)) / 1000;
          const coinsPerSec = cumCoins / Math.max(0.05, quickTimeSec);
          // Composite utility prioritizing high ROI (777 / BAR snipes on 50x/100x/250x!) and high throughput
          const utility = coinsPer1kMoney * (1 + Math.log10(Math.max(1, bet)) * 0.22) + (sevenHits > 0 ? 1.8 : 0) + (barHits > 0 ? 0.6 : 0);
          prefixes.push({
            bucket,
            bet,
            lines,
            startWt,
            steps: step,
            endWt: startWt + step,
            coinsOut: cumCoins,
            costMoney: cumCost,
            sevenHits,
            barHits,
            coinsPer1kMoney: +coinsPer1kMoney.toFixed(3),
            coinsPerSec: +coinsPerSec.toFixed(2),
            utility
          });
        }
        if (prefixes.length) {
          bucketPrefixes.push({ bucket, bet, lines, startWt, prefixes });
        }
      }
    }

    // Multiple-choice knapsack / greedy prefix frontier upgrade across independent buckets!
    // In each pass, pick the bucket prefix augmentation `(curK -> nextK)` with the highest marginal utility per cost/spin
    const chosenStepByBucket = new Map();
    let remMoney = budgetMoney;
    let remSpins = maxSpins;

    while (remMoney >= 2500 && remSpins > 0) {
      let bestUpgrade = null;
      let bestMarginalScore = -1;

      for (const bp of bucketPrefixes) {
        const curK = chosenStepByBucket.get(bp.bucket) || 0;
        const curPref = curK > 0 ? bp.prefixes[curK - 1] : { coinsOut: 0, costMoney: 0, sevenHits: 0, barHits: 0 };

        for (let idx = curK; idx < bp.prefixes.length; idx++) {
          const cand = bp.prefixes[idx];
          const dSteps = cand.steps - curK;
          const dCost = cand.costMoney - curPref.costMoney;
          if (dSteps <= 0 || dSteps > remSpins || dCost > remMoney) continue;

          const dCoins = cand.coinsOut - curPref.coinsOut;
          const dSeven = cand.sevenHits - curPref.sevenHits;
          const dBar = cand.barHits - curPref.barHits;

          const marginalYield = (dCoins * 1000) / Math.max(1, dCost);
          const speedWeight = 1 + Math.log10(Math.max(1, bp.bet)) * 0.28;
          const score = marginalYield * speedWeight + (dSeven > 0 ? 2.5 / dSteps : 0) + (dBar > 0 ? 0.8 / dSteps : 0);

          if (score > bestMarginalScore) {
            bestMarginalScore = score;
            bestUpgrade = { bucket: bp.bucket, targetK: cand.steps, dSteps, dCost };
          }
        }
      }

      // Stop advancing low-EV dry prefixes once budget has harvested positive/above-floor buckets, unless 0 spins picked yet
      if (!bestUpgrade) break;
      if (chosenStepByBucket.size > 0 && bestMarginalScore < 0.55) break;

      chosenStepByBucket.set(bestUpgrade.bucket, bestUpgrade.targetK);
      remMoney -= bestUpgrade.dCost;
      remSpins -= bestUpgrade.dSteps;
    }

    const picks = [];
    let totalCoins = 0;
    let totalCost = 0;
    let totalSpins = 0;
    let totalSevens = 0;
    let totalBars = 0;

    for (const bp of bucketPrefixes) {
      const k = chosenStepByBucket.get(bp.bucket) || 0;
      if (k <= 0) continue;
      const pref = bp.prefixes[k - 1];
      picks.push(pref);
      totalCoins += pref.coinsOut;
      totalCost += pref.costMoney;
      totalSpins += pref.steps;
      totalSevens += pref.sevenHits;
      totalBars += pref.barHits;
    }

    // Order execution highest-ROI / big-win snipe first!
    picks.sort((a, b) => b.coinsPer1kMoney - a.coinsPer1kMoney || b.bet - a.bet);

    // Baseline naive comparison: spending the same `totalCost` (or single flat highest affordable bucket) without cross-bucket lookahead
    const naiveBaseline = computeNaiveFlatBaseline(rollFn, sqState, totalCost || budgetMoney, maxSpins, lineChoices[0] || 3);

    const naiveWallMs = totalSpins * estimateSpinWallMs(false, gameSpeed);
    const quickStopWallMs = totalSpins * estimateSpinWallMs(true, gameSpeed);
    const runtimeRatio = naiveWallMs > 0 ? +(quickStopWallMs / naiveWallMs).toFixed(4) : 0.21;

    return {
      budgetMoney,
      rawMoney,
      budgetPct,
      picks,
      totalSpins,
      totalCost,
      totalCoins,
      totalSevens,
      totalBars,
      coinsPer1kMoney: totalCost > 0 ? +((totalCoins * 1000) / totalCost).toFixed(3) : 0,
      naiveBaseline,
      evGainPct: naiveBaseline.coinsPer1kMoney > 0
        ? +((((totalCoins * 1000) / Math.max(1, totalCost)) / naiveBaseline.coinsPer1kMoney - 1) * 100).toFixed(2)
        : 0,
      timing: {
        naiveWallMs,
        quickStopWallMs,
        runtimeRatio,
        speedupPct: +((1 - runtimeRatio) * 100).toFixed(1)
      }
    };
  }

  function computeNaiveFlatBaseline(rollFn, sqState, targetBudget, maxSpins, lines = 3) {
    // Naive policy: single fixed multiplier (e.g. 50x3 or largest bucket fitting at least 10 spins)
    let chosenBet = 1;
    for (const b of CS_BETS) {
      if (spinCostMoney(b, lines) * 5 <= targetBudget) chosenBet = b;
    }
    const bucket = `${chosenBet}x${lines}`;
    const startWt = Math.max(0, Math.floor(+sqState[bucket] || 0));
    const unitCost = spinCostMoney(chosenBet, lines);
    const steps = Math.min(maxSpins, Math.max(0, Math.floor(targetBudget / Math.max(1, unitCost))));
    let coins = 0;
    for (let i = 0; i < steps; i++) {
      coins += evaluateSlotSpin(rollFn, chosenBet, lines, startWt + i).coinsWon;
    }
    const cost = steps * unitCost;
    return {
      bucket,
      bet: chosenBet,
      lines,
      steps,
      costMoney: cost,
      coinsOut: coins,
      coinsPer1kMoney: cost > 0 ? +((coins * 1000) / cost).toFixed(3) : 0
    };
  }

  /**
   * Computes exact per-spin wall-clock ms for Naive waiting vs Quick-Stop (`ds?.()`) turbo tap.
   * Naive: 140ms startup + (650 + 330 + 1700 = 2680ms) / speed = ~2820ms at 1x.
   * Quick-Stop: 145ms after start (all 3 reels launched) + 3 quick-stop clicks cancelling timers + 180ms settle = ~595ms (~21.1% of naive!).
   */
  function estimateSpinWallMs(useQuickStop, gameSpeed = 1) {
    const sp = Math.max(1, +gameSpeed || 1);
    if (!useQuickStop) {
      const waitSum = NAIVE_REEL_WAIT_MS[0] + NAIVE_REEL_WAIT_MS[1] + NAIVE_REEL_WAIT_MS[2];
      return Math.round((140 + waitSum) / sp + 40);
    }
    const tapSum = QUICK_STOP_TAP_MS[0] + QUICK_STOP_TAP_MS[1] + QUICK_STOP_TAP_MS[2];
    return Math.round(tapSum / sp + 300 / Math.sqrt(sp));
  }

  const regions486 = ['kanto', 'johto', 'hoenn', 'sinnoh', 'unova', 'kalos'];
  const gyms486 = [[0,1,2,3,4,5,6,7],[14,15,16,17,18,19,21,23],[31,32,33,34,36,37,39,41],
    [48,49,50,51,52,53,55,58],[66,67,68,70,71,72,73,75],[84,87,88,89,90,91,92,94]];
  const entered486 = (snap, key) => !Array.isArray(snap.travelTo) || snap.travelTo.includes(key);
  function shopStonesForProgress(snap) {
    const u = snap.story.unlocked;
    const out = ['fire-stone', 'water-stone', 'thunder-stone', 'leaf-stone', 'moon-stone'];
    if (u >= 14 && entered486(snap, 'johto')) out.push('sun-stone');
    if (u >= 48 && entered486(snap, 'sinnoh')) out.push('shiny-stone', 'dusk-stone', 'dawn-stone', 'ice-stone');
    return out;
  }

  function predictNextMysteryPrizes(snap, count = 5) {
    if (!snap?.seed?.id || !snap.seed.since || snap.linkSide || snap.lockOnly ||
        !Number.isSafeInteger(snap.story?.unlocked) || snap.story.unlocked < 0) return [];
    const seed = snap.seed;
    const roll = RNG.mkRoll(RNG.CS_HASH_KEY, seed.since, seed.id);
    const startSeq = snap.casino ? snap.casino.mys : 0;
    if (!Number.isSafeInteger(startSeq) || startSeq < 0 || !Number.isSafeInteger(startSeq + count)) return [];
    const stones = shopStonesForProgress(snap);
    const badges = gyms486.findLast((gyms, i) => gyms[0] <= snap.story.unlocked && (!i || entered486(snap, regions486[i])))
      .filter(ch => ch < snap.story.unlocked).length;
    const order = ['exp-candy-s', 'exp-candy-m', 'exp-candy-xl', 'exp-candy-big'];
    const req = [0, 3, 6, 8];

    const out = [];
    for (let i = 0; i < count; i++) {
      const seq = startSeq + i;
      let x = roll('mys', seq, 0) * 100;
      let raw = 'exp-candy-s';
      for (const [k, w] of CS_MYS_TABLE) {
        if ((x -= w) < 0) { raw = k; break; }
      }
      let item = raw;
      if (raw === 'stone') {
        item = stones[Math.floor(roll('mys', seq, 1) * stones.length)] || 'fire-stone';
      } else {
        let idx = order.indexOf(raw);
        while (idx > 0 && badges < req[idx]) idx--;
        if (idx >= 0) item = order[idx];
      }
      out.push({ seq, item, name: CS_ITEM_ZH[item] || item });
    }
    return out;
  }

  function predictNextPushSkyDrops(snap, count = 5) {
    if (!snap?.seed?.id || !snap.seed.since || snap.linkSide || snap.lockOnly ||
        !Number.isSafeInteger(snap.story?.unlocked) || snap.story.unlocked < 0) return [];
    const seed = snap.seed;
    const roll = RNG.mkRoll(RNG.CS_HASH_KEY, seed.since, seed.id);
    const startK = snap.casino?.push?.k;
    if (!Number.isSafeInteger(startK) || startK < 0 || !Number.isSafeInteger(startK + count)) return [];
    const stones = shopStonesForProgress(snap);
    const out = [];

    for (let i = 0; i < count; i++) {
      const k = startK + i;
      const r0 = roll('pushsky', k, 0);
      if (r0 < 0.55) {
        let r1 = roll('pushsky', k, 1);
        let tier = 0;
        for (; tier < CS_GEM_TIERS.length - 1 && (r1 -= CS_GEM_TIERS[tier]) >= 0;) tier++;
        let type = CS_GEM_TYPES[Math.floor(roll('pushsky', k, 2) * CS_GEM_TYPES.length)];
        const hasPoisonArceus = Array.isArray(snap.mons) && snap.mons.some(m => +(m?.i ?? m?.id) === 49307);
        const usable = t => tier < 3 || t !== 'poison' || hasPoisonArceus;
        if (!usable(type)) {
          const pool = CS_GEM_TYPES.filter(usable);
          if (pool.length) type = pool[Math.floor(roll('pushsky', k, 4) * pool.length)];
        }
        out.push({ k, kind: 'gem', tier, type, shards: [5, 10, 20, 50][tier] || 0, name: `${CS_TIER_ZH[tier]}${CS_TYPE_ZH[type]}宝石` });
      } else if (r0 < 0.85 && stones.length) {
        const item = stones[Math.floor(roll('pushsky', k, 3) * stones.length)];
        out.push({ k, kind: 'stone', tier: 1, item, name: CS_ITEM_ZH[item] || item });
      } else {
        const item = CS_EVO_ITEMS[Math.floor(roll('pushsky', k, 3) * CS_EVO_ITEMS.length)];
        out.push({ k, kind: 'evo', tier: 1, item, name: CS_ITEM_ZH[item] || item });
      }
    }
    return out;
  }

  return Object.freeze({
    CS_REELS,
    CS_LINES,
    CS_PAY,
    CS_BETS,
    CS_LINE_OPTIONS,
    CS_ITEM_ZH,
    spinCostMoney,
    evaluateSlotSpin,
    planOptimalCrossBucketSpins,
    computeNaiveFlatBaseline,
    estimateSpinWallMs,
    predictNextMysteryPrizes,
    predictNextPushSkyDrops
  });
});
