/**
 * Poke'Catch Planner v4.0.0 — Battle Tower Simulator & Lowest XP-Candy Cultivation Solver (v0.6.31)
 * Implements:
 *   1. Exact `engine-core.js` Battle Tower simulation (`CONFIG.TOWER.ABOVE = 10` over-level reserve rule,
 *      Electric-type paralysis immunity, 6-slot fainted-mon stuck-battle tie-break).
 *   2. Lowest XP-Candy Cost Cultivation Solver (`solveTowerLowestCandyPlan`):
 *      Finds the minimum XP-candy investment (1..5 Pokémon, respecting `> floorLevel + 10` reserve
 *      breakpoints so candies aren't wasted over-leveling or pushing carries into reserve!) to reach
 *      the next 10-floor Battle Tower reward tier.
 */
(function (root, factory) {
  const stats = (typeof module === 'object' && module.exports) ? require('../stats-candy.js') : root.PCP_STATS_CANDY;
  const rng = (typeof module === 'object' && module.exports) ? require('../rng.js') : root.PCP_RNG;
  const engMod = (typeof module === 'object' && module.exports) ? require('../../engine/engine-core.js') : root.PCP_ENGINE_CORE;
  const api = factory(stats, rng, engMod);
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.PCP_SOLVER_TOWER = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function (STATS, RNG, ENGINE_MOD) {
  'use strict';

  function towerFloorLevel(floor) {
    return Math.min(100, Math.floor(50 + (Math.max(1, floor) - 1) * 1.5));
  }

  function nextRewardTierOf(clearedFloor) {
    const f = Math.max(0, Math.floor(+clearedFloor || 0));
    return (Math.floor(f / 10) + 1) * 10;
  }

  function isTowerEligibleMon(m) {
    if (!m || m.link89 || m.towerLocked) return false;
    return !m.w || m.w === 'box' || m.w === 'team' || m.w === 'candy' || /^under\d+$/.test(m.w);
  }

  function summarizeFloors(floors, targetFloor = null) {
    if (!floors.length) return { medianFloor: 0, meanFloor: 0, minFloor: 0, maxFloor: 0, hits: 0 };
    const sorted = floors.slice().sort((a, b) => a - b);
    const n = sorted.length;
    const median = (sorted[(n - 1) >> 1] + sorted[n >> 1]) / 2;
    const mean = sorted.reduce((a, b) => a + b, 0) / n;
    const tgt = targetFloor ?? nextRewardTierOf(median);
    return {
      medianFloor: +median.toFixed(1),
      meanFloor: +mean.toFixed(2),
      minFloor: sorted[0],
      maxFloor: sorted[n - 1],
      hits: sorted.filter(f => f >= tgt).length
    };
  }

  function buildTowerSandboxSession(week) {
    // Align virtual clock to Wednesday afternoon of `week` (`week` is Monday YYYY-MM-DD)
    const baseMs = (Date.parse(`${week}T12:00:00Z`) || Date.now()) + 2 * 86400000;
    let stream = 1;
    const engine = ENGINE_MOD.createGameEngine({
      now: () => baseMs,
      random: () => ((stream = (Math.imul(stream, 1664525) + 1013904223) >>> 0) / 4294967296)
    });
    return {
      engine,
      clock: baseMs,
      setSeed(seed) {
        stream = (seed >>> 0) || 1;
      }
    };
  }

  function buildEngineStateFromSnap(engine, snap, overridesByUid = null) {
    const { Game } = engine;
    const mons = [];
    for (const m of snap?.mons || []) {
      if (!isTowerEligibleMon(m)) continue;
      const uid = String(m.u);
      const ov = overridesByUid?.get(uid);
      mons.push({
        uid,
        id: +m.i,
        level: Math.min(100, Math.max(1, +(ov?.level ?? m.l ?? 1))),
        xp: 0,
        rank: Math.min(5, Math.max(0, +(ov?.rank ?? m.r ?? 0))),
        shiny: !!m.s,
        ...(m.taste ? { taste: m.taste } : {}),
        ...(m.b?.length ? { ban: m.b.slice() } : {})
      });
    }

    const state = Object.assign(Game.freshState(), {
      trainer: { name: 'Player', starter: 1, since: snap?.seed?.since ?? 1, id: snap?.seed?.id ?? 1 },
      mons,
      team: (snap?.team || []).map(String),
      autoSwitch: (snap?.autoSwitch ?? true) !== false
    });

    const badges = snap?.story?.badges?.length
      ? snap.story.badges.slice()
      : ['Maître', 'Maître Johto', 'Maître Hoenn'];
    Game.sandbox(state, () => {
      engine.Adventure.ensure();
      state.adv.unlocked = Math.max(48, +(snap?.story?.unlocked || 65));
      state.adv.badges = badges;
      state.adv.speed = 4;
      state.adv.paused = false;
    });
    for (const id of snap?.dexCaught || []) state.dex[id] = { caught: 1 };
    for (const id of snap?.dexShiny || []) state.dex[id] = { caught: 1, shiny: true };
    return state;
  }

  /**
   * Runs `samples` seeded Battle Tower trials in `engine-core.js`.
   */
  function simulateBattleTower(snap, opts = {}) {
    const week = opts.week || RNG.towerWeekKey();
    const samples = Math.max(1, Math.min(32, +(opts.samples || 5)));
    const maxTicks = opts.maxTicks || 90000;
    const session = opts._session || buildTowerSandboxSession(week);
    const { engine } = session;
    const { Game, Tower, Adventure } = engine;

    const floors = [];
    let initialTeam = [];
    let reserveUids = [];
    const enteredFloorByUid = new Map();
    const koCountByUid = new Map();

    for (let s = 1; s <= samples; s++) {
      const seed = (RNG.fnv1a(`tw|${week}|${s}`) || s) >>> 0;
      session.setSeed(seed);
      const state = buildEngineStateFromSnap(engine, snap, opts._overridesByUid || null);

      const trialRes = Game.sandbox(state, () => {
        if (!Adventure.startTower(true, 'tower', 1)) {
          return { floor: 0, team: [], reserve: [] };
        }
        const runMons = Tower.run()?.mons || [];
        const activeStart = Tower.team().map(u => Tower.runMon(u)?.src).filter(Boolean);
        const activeSet = new Set(activeStart);
        const fl1Lv = Tower.levelOf(1);
        const overReserve = runMons
          .filter(rm => !activeSet.has(rm.src) && rm.level > fl1Lv + engine.CONFIG.TOWER.ABOVE)
          .map(rm => rm.src);

        session.setSeed(seed);
        let cleared = 0;
        let ticks = 0;
        let curF = 1;

        while (state.adv.tower && ticks++ < maxTicks) {
          const events = Adventure.tick();
          for (const ev of events) {
            if (ev.type === 'battleStart') {
              curF = ev.node?.tower || curF;
              for (const u of ev.allies || []) {
                const src = Tower.runMon(u)?.src;
                if (src && !enteredFloorByUid.has(src)) enteredFloorByUid.set(src, curF);
              }
            } else if (ev.type === 'allyKo') {
              const src = Tower.runMon(ev.uid)?.src;
              if (src) koCountByUid.set(src, (koCountByUid.get(src) || 0) + 1);
            } else if (ev.type === 'towerFloor') {
              cleared = Math.max(cleared, +ev.floor || 0);
            } else if (ev.type === 'towerEnd') {
              // event.floor on towerEnd is the last cleared floor in Poke'Catch Tower
              cleared = Math.max(0, Math.floor(+ev.floor || 0));
              break;
            }
          }
        }
        return { floor: cleared, team: activeStart, reserve: overReserve };
      });

      floors.push(trialRes.floor);
      if (s === 1) {
        initialTeam = trialRes.team;
        reserveUids = trialRes.reserve;
      }
    }

    const summary = summarizeFloors(floors, opts.targetFloor || null);
    const nextTier = opts.targetFloor || nextRewardTierOf(summary.medianFloor);
    const bpEarned = Tower.bpOf ? Tower.bpOf(Math.floor(summary.medianFloor)) : Math.floor(summary.medianFloor) * 5;

    return {
      kind: 'tower_simulation',
      week,
      samples,
      ...summary,
      floors,
      nextRewardTier: nextTier,
      bpEarned,
      initialTeam,
      reserveOverLevelUids: reserveUids,
      enteredUids: [...enteredFloorByUid.entries()].map(([uid, firstFloor]) => ({
        uid,
        firstFloor,
        koCount: koCountByUid.get(uid) || 0
      }))
    };
  }

  /**
   * Generates smart level upgrade breakpoints for a Pokémon targeting `targetFloor`:
   *   - `floorLv = Tower.levelOf(targetFloor)` (minimum full-parity level at target floor)
   *   - `bandCap = min(100, floorLv + 10)` (highest level that is STILL within `ABOVE = 10` at `targetFloor`,
   *     so it won't be held in reserve at `targetFloor` AND saves huge tail XP candies below Lv100!)
   *   - `earlyCap = min(100, Tower.levelOf(max(1, baselineFloor)) + 10)` (stays active right from baseline floor!)
   *   - `100` (max level cap if needed for Lv90+ floors)
   */
  function candidateTargetLevels(curLv, baselineFloor, targetFloor, cap = 100) {
    const raw = [
      towerFloorLevel(Math.max(1, baselineFloor)) + 10,
      towerFloorLevel(targetFloor),
      towerFloorLevel(targetFloor) + 10,
      cap
    ];
    const set = new Set();
    for (const lv of raw) {
      const clamped = Math.min(cap, Math.max(curLv + 1, Math.floor(lv)));
      if (clamped > curLv && clamped <= cap) set.add(clamped);
    }
    return [...set].sort((a, b) => a - b);
  }

  /**
   * Solves the **Lowest XP-Candy Cost Cultivation Plan** (`最少经验糖方案`) to reach the next
   * Battle Tower 10-floor reward tier (`targetFloor`).
   */
  function solveTowerLowestCandyPlan(snap, data = {}, opts = {}) {
    const week = opts.week || RNG.towerWeekKey();
    const samples = Math.max(1, Math.min(11, +(opts.samples || 3)));
    const session = buildTowerSandboxSession(week);
    const rules = STATS.resolveCandyRules(snap);

    const baseline = simulateBattleTower(snap, {
      week,
      samples,
      _session: session
    });

    const baseFloor = baseline.medianFloor;
    const targetFloor = opts.targetFloor || nextRewardTierOf(baseFloor);

    // Strictly exclude already-graduated mons (Rank 5 + Lv100 + maxed taste) & mons already at level cap
    const enteredSet = new Set(baseline.enteredUids.map(e => String(e.uid)));
    const eligibleMons = (snap?.mons || []).filter((m) => {
      if (!isTowerEligibleMon(m)) return false;
      if (STATS.isGraduatedForCultivation(m, data)) return false;
      if ((m.l || 1) >= rules.cap) return false;
      return true;
    });

    // Rank candidates by combat potential + whether they actively entered or were just below eligibility margin
    const scoredCands = eligibleMons.map((m) => {
      const sp = data?.bloc?.sp?.[m.i]?.[0] || [80, 80, 80, 80, 80, 80];
      const bst = sp[0] + sp[1] + sp[2] + sp[3] + sp[4] + sp[5];
      const rkMult = Math.pow(1.15, m.r || 0) * (m.s ? 1.1 : 1);
      const enteredBoost = enteredSet.has(String(m.u)) ? 1.25 : 1.0;
      return { m, potential: bst * rkMult * enteredBoost };
    });

    // Keep unique species best representatives (Tower allows 1 per species!)
    const bestBySpecies = new Map();
    for (const c of scoredCands) {
      const prev = bestBySpecies.get(c.m.i);
      if (!prev || c.potential > prev.potential) bestBySpecies.set(c.m.i, c);
    }
    const shortlist = [...bestBySpecies.values()]
      .sort((a, b) => b.potential - a.potential)
      .slice(0, opts.maxCandidates || 10)
      .map(x => x.m);

    // Build single-mon priced actions & evaluate marginal floor gain
    const singleActions = [];
    for (const m of shortlist) {
      const uid = String(m.u);
      const levels = candidateTargetLevels(m.l, baseFloor, targetFloor, rules.cap);
      let prevFloor = baseFloor;
      for (const tgtLv of levels) {
        const cost = STATS.minCandyCostToTarget(m, tgtLv, rules, null, { allowRare: false });
        const ov = new Map([[uid, { level: tgtLv, rank: m.r || 0 }]]);
        const sim = simulateBattleTower(snap, {
          week,
          samples,
          targetFloor,
          _session: session,
          _overridesByUid: ov
        });
        if (sim.medianFloor > prevFloor || sim.medianFloor >= targetFloor) {
          singleActions.push({
            uid,
            id: m.i,
            shiny: !!m.s,
            fromLevel: m.l,
            toLevel: tgtLv,
            rank: m.r || 0,
            cost,
            medianFloor: sim.medianFloor,
            floorGain: +(sim.medianFloor - baseFloor).toFixed(1),
            hits: sim.hits
          });
          prevFloor = sim.medianFloor;
        }
        // Once this single mon already reaches targetFloor at `tgtLv`, higher levels for this mon alone are strictly more expensive!
        if (sim.medianFloor >= targetFloor) break;
      }
    }

    // Track best target-reaching solution (strictly minimizing `xlEquivalent`, tie-breaking by `totalCandyCount` then `medianFloor` desc)
    let bestTargetPlan = null;
    const isCheaperOrBetter = (candPlan, incumbent) => {
      if (!incumbent) return true;
      if (Math.abs(candPlan.totalXlEquivalent - incumbent.totalXlEquivalent) > 1e-6) {
        return candPlan.totalXlEquivalent < incumbent.totalXlEquivalent;
      }
      if (candPlan.totalCandyCount !== incumbent.totalCandyCount) {
        return candPlan.totalCandyCount < incumbent.totalCandyCount;
      }
      return candPlan.achievedFloor > incumbent.achievedFloor;
    };

    const makePlanRecord = (steps, simRes) => {
      const totalDose = { big: 0, xl: 0, m: 0, s: 0, rare: 0 };
      let totalXl = 0;
      let totalCnt = 0;
      let totalXp = 0;
      for (const st of steps) {
        for (const k of Object.keys(totalDose)) totalDose[k] += st.cost.dose[k] || 0;
        totalXl += st.cost.xlEquivalent;
        totalCnt += st.cost.totalCandyCount;
        totalXp += st.cost.totalXpEquivalent;
      }
      return {
        reachedTarget: simRes.medianFloor >= targetFloor,
        baselineFloor: baseFloor,
        targetFloor,
        achievedFloor: simRes.medianFloor,
        floorGain: +(simRes.medianFloor - baseFloor).toFixed(1),
        hits: simRes.hits,
        samples,
        monCount: steps.length,
        totalXlEquivalent: +totalXl.toFixed(3),
        totalCandyCount: totalCnt,
        totalXpEquivalent: totalXp,
        totalDose,
        steps: steps.map(s => ({
          uid: s.uid,
          id: s.id,
          shiny: s.shiny,
          fromLevel: s.fromLevel,
          toLevel: s.toLevel,
          rank: s.rank,
          xlEquivalent: s.cost.xlEquivalent,
          candyCount: s.cost.totalCandyCount,
          dose: s.cost.dose
        }))
      };
    };

    let bestFallbackPlan = makePlanRecord([], baseline);

    for (const act of singleActions) {
      const rec = makePlanRecord([act], { medianFloor: act.medianFloor, hits: act.hits });
      if (rec.reachedTarget) {
        if (isCheaperOrBetter(rec, bestTargetPlan)) bestTargetPlan = rec;
      } else if (rec.achievedFloor > bestFallbackPlan.achievedFloor ||
        (rec.achievedFloor === bestFallbackPlan.achievedFloor && isCheaperOrBetter(rec, bestFallbackPlan))) {
        bestFallbackPlan = rec;
      }
    }

    // Beam search for 2..5-mon combinations with branch-and-bound pruning on `bestTargetPlan.totalXlEquivalent`!
    const maxComboSize = Math.min(5, +(opts.maxComboSize || 4));
    const beamWidth = opts.beamWidth || 8;

    // Sort building blocks by ROI (`floorGain / xlEquivalent`) + low cost so cheapest high-impact combos are explored first
    const blocks = singleActions
      .slice()
      .sort((a, b) =>
        ((b.floorGain + 0.5) / Math.max(0.05, b.cost.xlEquivalent)) -
        ((a.floorGain + 0.5) / Math.max(0.05, a.cost.xlEquivalent))
      )
      .slice(0, 12);

    let beam = blocks
      .filter(b => !bestTargetPlan || b.cost.xlEquivalent < bestTargetPlan.totalXlEquivalent - 1e-6)
      .slice(0, beamWidth)
      .map(b => ({
        steps: [b],
        uids: new Set([b.uid]),
        xlCost: b.cost.xlEquivalent,
        floor: b.medianFloor
      }));

    const seenCombos = new Set();

    for (let depth = 2; depth <= maxComboSize && beam.length > 0; depth++) {
      const nextBeam = [];
      for (const node of beam) {
        for (const blk of blocks) {
          if (node.uids.has(blk.uid)) continue;
          const nextCost = node.xlCost + blk.cost.xlEquivalent;
          // Branch-and-Bound: prune immediately if already >= known target-reaching cost!
          if (bestTargetPlan && nextCost >= bestTargetPlan.totalXlEquivalent - 1e-6) continue;

          const steps = [...node.steps, blk].sort((a, b) => a.uid.localeCompare(b.uid));
          const sig = steps.map(s => `${s.uid}@${s.toLevel}`).join('+');
          if (seenCombos.has(sig)) continue;
          seenCombos.add(sig);

          const ov = new Map(steps.map(s => [s.uid, { level: s.toLevel, rank: s.rank }]));
          const sim = simulateBattleTower(snap, {
            week,
            samples,
            targetFloor,
            _session: session,
            _overridesByUid: ov
          });

          const rec = makePlanRecord(steps, sim);
          if (rec.reachedTarget) {
            if (isCheaperOrBetter(rec, bestTargetPlan)) bestTargetPlan = rec;
          } else {
            if (rec.achievedFloor > bestFallbackPlan.achievedFloor) {
              bestFallbackPlan = rec;
            }
            nextBeam.push({
              steps,
              uids: new Set(steps.map(s => s.uid)),
              xlCost: nextCost,
              floor: sim.medianFloor
            });
          }
        }
      }

      nextBeam.sort((a, b) =>
        (b.floor - a.floor) || (a.xlCost - b.xlCost)
      );
      beam = nextBeam
        .filter(n => !bestTargetPlan || n.xlCost < bestTargetPlan.totalXlEquivalent - 1e-6)
        .slice(0, beamWidth);
    }

    // Redundant-step pruning: if `bestTargetPlan` has >= 2 mons, verify whether dropping any single mon still reaches `targetFloor`!
    if (bestTargetPlan && bestTargetPlan.steps.length >= 2) {
      let improved = true;
      while (improved && bestTargetPlan.steps.length >= 2) {
        improved = false;
        for (let i = 0; i < bestTargetPlan.steps.length; i++) {
          const reduced = bestTargetPlan.steps.filter((_, idx) => idx !== i);
          const ov = new Map(reduced.map(s => [s.uid, { level: s.toLevel, rank: s.rank }]));
          const sim = simulateBattleTower(snap, {
            week,
            samples,
            targetFloor,
            _session: session,
            _overridesByUid: ov
          });
          if (sim.medianFloor >= targetFloor) {
            const origSteps = reduced.map(rs => singleActions.find(a => a.uid === rs.uid && a.toLevel === rs.toLevel)).filter(Boolean);
            if (origSteps.length === reduced.length) {
              bestTargetPlan = makePlanRecord(origSteps, sim);
              improved = true;
              break;
            }
          }
        }
      }
    }

    // Check affordability against player's current candy bag
    const items = snap?.items || {};
    const bagStock = {
      big: +(items['exp-candy-big'] || 0),
      xl: +(items['exp-candy-xl'] || 0),
      m: +(items['exp-candy-m'] || 0),
      s: +(items['exp-candy-s'] || 0),
      rare: +(items['rare-candy'] || 0)
    };
    const bagXlAvailable = (
      bagStock.big * rules.amount.big +
      bagStock.xl * rules.amount.xl +
      bagStock.m * rules.amount.m +
      bagStock.s * rules.amount.s
    ) / Math.max(1, rules.amount.xl);

    const chosen = bestTargetPlan || bestFallbackPlan;
    return {
      kind: 'tower_lowest_candy',
      week,
      baseline,
      targetFloor,
      plan: {
        ...chosen,
        bagXlAvailable: +bagXlAvailable.toFixed(2),
        affordableNow: chosen.totalXlEquivalent <= bagXlAvailable + 1e-6
      },
      singleMonRankings: singleActions
        .slice()
        .sort((a, b) =>
          (b.floorGain / Math.max(0.05, b.cost.xlEquivalent)) -
          (a.floorGain / Math.max(0.05, a.cost.xlEquivalent)) ||
          b.floorGain - a.floorGain
        )
    };
  }

  return Object.freeze({
    towerFloorLevel,
    nextRewardTierOf,
    isTowerEligibleMon,
    simulateBattleTower,
    solveTowerLowestCandyPlan
  });
});
