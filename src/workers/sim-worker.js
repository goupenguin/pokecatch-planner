/**
 * Poke'Catch Planner v4.0.0 — Unified Resident Simulation Worker (`sim-worker.js`)
 * Replaces all 7 legacy fragmented workers (`evtworker`, `blocworker`, `candy-worker`,
 * `giant-worker`, `farm-worker`, `worker`, `save-worker` duplicate sims) with ONE resident,
 * cache-aware compute host powered by `engine-core.js` (v0.6.31) and the M2 optimal solvers.
 *
 * Dual-environment compatible:
 *   - Browser Web Worker / MV3 Offscreen Worker (`importScripts` + `self.onmessage`)
 *   - Node.js test & CLI harness (`require('./src/workers/sim-worker.js')`)
 */
'use strict';

(function (root) {
  const isNode = typeof module === 'object' && !!module.exports && typeof process === 'object';

  if (!isNode && typeof importScripts === 'function' && typeof root.PCP_SOLVERS === 'undefined') {
    importScripts(
      '../bridge/actions.js',
      '../core/rng.js',
      '../core/save-slim.js',
      '../core/result-cache.js',
      '../core/stats-candy.js',
      '../core/trade-advisor.js',
      '../core/casino-slot-planner.js',
      '../engine/engine-core.js',
      '../core/solvers/team-legality.js',
      '../core/solvers/underground.js',
      '../core/solvers/raid-boss.js',
      '../core/solvers/pokeblock.js',
      '../core/solvers/candy-factory.js',
      '../core/solvers/battle-tower.js',
      '../core/solvers/forecast.js',
      '../core/solvers/cultivation.js',
      '../core/solvers/shiny-snipe.js',
      '../core/solvers/index.js'
    );
  }

  const ACTIONS = isNode ? require('../bridge/actions.js') : root.PCP_ACTIONS;
  const SLIM = isNode ? require('../core/save-slim.js') : root.PCP_SAVE_SLIM;
  const CACHE_MOD = isNode ? require('../core/result-cache.js') : root.PCP_RESULT_CACHE;
  const ENGINE_MOD = isNode ? require('../engine/engine-core.js') : root.PCP_ENGINE_CORE;
  const SOLVERS = isNode ? require('../core/solvers/index.js') : root.PCP_SOLVERS;

  const workerCache = CACHE_MOD.createResultCache({
    maxEntries: 256,
    disableIdb: isNode
  });

  let staticDataPromise = null;
  let staticDataSync = null;
  const cancelledIds = new Set();
  let processedRequests = 0;

  function loadDataSyncNode() {
    if (staticDataSync) return staticDataSync;
    const fs = require('fs');
    const path = require('path');
    const dataDir = path.resolve(__dirname, '..', 'data');
    const readOpt = (rel) => {
      const p = path.join(dataDir, rel);
      return fs.existsSync(p) ? JSON.parse(fs.readFileSync(p, 'utf8')) : null;
    };
    staticDataSync = {
      bloc: readOpt('bloc.json'),
      moves: readOpt('moves.json'),
      species: readOpt('species.json'),
      evo: readOpt('evo.json'),
      ug: readOpt('ug.json'),
      taste: readOpt('taste.json'),
      obtainable: readOpt('obtainable.json'),
      xp: readOpt('xp.json'),
      wild: readOpt('wild.json'),
      live: readOpt('live.json'),
      guides: readOpt('guides.json'),
      market221: readOpt('market221.json'),
      precomputedUg: readOpt('precomputed/ug-best.json'),
      precomputedBloc: readOpt('precomputed/bloc-best.json'),
      precomputedCandy: readOpt('precomputed/candy-best.json'),
      precomputedGiant: readOpt('precomputed/giant-carry.json'),
      precomputedMeta: readOpt('precomputed/meta.json')
    };
    return staticDataSync;
  }

  async function ensureStaticData() {
    if (staticDataSync) return staticDataSync;
    if (isNode) return loadDataSyncNode();
    if (staticDataPromise) return staticDataPromise;

    const files = [
      ['bloc', '../data/bloc.json'],
      ['moves', '../data/moves.json'],
      ['species', '../data/species.json'],
      ['evo', '../data/evo.json'],
      ['ug', '../data/ug.json'],
      ['taste', '../data/taste.json'],
      ['obtainable', '../data/obtainable.json'],
      ['xp', '../data/xp.json'],
      ['wild', '../data/wild.json'],
      ['live', '../data/live.json'],
      ['guides', '../data/guides.json'],
      ['market221', '../data/market221.json'],
      ['precomputedUg', '../data/precomputed/ug-best.json'],
      ['precomputedBloc', '../data/precomputed/bloc-best.json'],
      ['precomputedCandy', '../data/precomputed/candy-best.json'],
      ['precomputedGiant', '../data/precomputed/giant-carry.json'],
      ['precomputedMeta', '../data/precomputed/meta.json']
    ];

    staticDataPromise = Promise.all(
      files.map(async ([key, relUrl]) => {
        try {
          const url = typeof root.chrome?.runtime?.getURL === 'function'
            ? root.chrome.runtime.getURL(relUrl.replace(/^\.\.\//, ''))
            : new URL(relUrl, root.location?.href || 'http://localhost/workers/sim-worker.js').href;
          const res = await fetch(url);
          if (!res.ok) return [key, null];
          return [key, await res.json()];
        } catch (_) {
          return [key, null];
        }
      })
    ).then((entries) => {
      staticDataSync = Object.fromEntries(entries);
      return staticDataSync;
    });

    return staticDataPromise;
  }

  function resolveSnap(payload) {
    if (!payload) return null;
    if (payload.snap && typeof payload.snap === 'object') return payload.snap;
    if (payload.snapshot && typeof payload.snapshot === 'object') return payload.snapshot;
    if (payload.rawSave) return SLIM.slimSave(payload.rawSave, payload.meta || {});
    return null;
  }

  /**
   * Giant Chasm Chapter 83 1-carry-5 player box carry evaluator using unified `engine-core.js`.
   */
  function solveGiantChasmCarry(snap, data, opts = {}) {
    if (!snap) {
      return {
        kind: 'giant_carry',
        source: 'precomputed',
        precomputed: data.precomputedGiant || null
      };
    }
    const eng = ENGINE_MOD.getSharedEngine();
    const { Game, CONFIG } = eng;
    const calcStrength = (mon) => {
      const st = Game.cardStats ? Game.cardStats(mon) : Game.statsOf(mon);
      const mv = Game.mainMove(mon);
      const atk = mv.cat === 'phys' ? st.atk : st.spa;
      const types = Game.DEX[mon.id]?.types || [];
      const stab = types.includes(mv.type) ? 1.5 : 1;
      const elec = types.includes('electric') ? 1.04 : 1.0;
      const dmg = ((2 * mon.level / 5 + 2) * mv.power * atk * mv.acc * stab) / 5000;
      const maxHp = st.maxHp || Game.maxHp(mon);
      return Math.sqrt(dmg * maxHp * Math.sqrt(st.def * st.spd)) * elec;
    };
    const ref = calcStrength({ id: 73821, level: 100, rank: 5, shiny: true, taste: { up: { spa: CONFIG.TASTES.MAX } } }) || 1;

    const candidates = (snap.mons || [])
      .filter(m => m && !m.link89 && (!m.w || m.w === 'box' || m.w === 'team') && Game.DEX[m.i])
      .map((m) => {
        const cur = calcStrength({
          id: m.i,
          level: m.l,
          rank: m.r || 0,
          shiny: !!m.s,
          taste: m.taste || null,
          ban: m.b || []
        });
        const full = Math.max(
          ...['atk', 'spa', 'spe', 'def', 'spd'].map(k =>
            calcStrength({ id: m.i, level: 100, rank: 5, shiny: !!m.s, taste: { up: { [k]: CONFIG.TASTES.MAX } } })
          )
        );
        return {
          uid: String(m.u),
          id: m.i,
          name: eng.ZH_NAMES[m.i] || data?.species?.sp?.[m.i]?.n || String(m.i),
          level: m.l,
          rank: m.r || 0,
          shiny: !!m.s,
          inParty: m.w === 'team' || !!m.inParty,
          currentPowerIndex: +(100 * cur / ref).toFixed(2),
          maxPotentialIndex: +(100 * full / ref).toFixed(2),
          readinessPct: full > 0 ? +Math.min(100, (100 * cur) / full).toFixed(1) : 0
        };
      })
      .sort((a, b) => b.currentPowerIndex - a.currentPowerIndex || b.maxPotentialIndex - a.maxPotentialIndex)
      .slice(0, opts.topK || 15);

    return {
      kind: 'giant_carry',
      source: 'player_box',
      chapter: 83,
      candidates,
      graduationReference: data.precomputedGiant?.obtainableTop40?.slice(0, 10) || []
    };
  }

  async function mergeTowerIntoGuideIfNeeded(action, result, snap, data = null, inPlace = false) {
    const A = ACTIONS.ACTIONS;
    if (action !== A.COMPUTE_CULTIVATION_GUIDE || !result || !snap) return result;
    try {
      const towerKey = CACHE_MOD.keyForAction(A.COMPUTE_TOWER_CANDY, { snap });
      const towerPlan = await workerCache.get(towerKey);
      if (towerPlan && towerPlan.baseline && SOLVERS.cultivation.mergeExactTowerIntoGuide) {
        const d = data || (await ensureStaticData());
        const merged = SOLVERS.cultivation.mergeExactTowerIntoGuide(result, towerPlan, snap, d);
        if (inPlace && merged !== result) { Object.keys(result).forEach(k => delete result[k]); Object.assign(result, merged); return result; }
        return merged;
      }
    } catch (_) {}
    return result;
  }

  function executeActionCompute(action, payload, snap, data, emitProgress) {
    const A = ACTIONS.ACTIONS;
    switch (action) {
      case A.COMPUTE_UG_SOLVE:
        if (payload.graduation) {
          return SOLVERS.underground.getUndergroundGraduation(data.precomputedUg, payload.scope);
        }
        return SOLVERS.underground.solveUndergroundOptimal(snap, data, payload);

      case A.COMPUTE_RAID_DAILY:
        return SOLVERS.raidBoss.solveDailyShinyRaid(snap, data, payload);

      case A.COMPUTE_BOSS_SOLVE:
        return SOLVERS.raidBoss.solveBossTeam(snap, data, payload);

      case A.COMPUTE_BLOC_GRAD:
        return SOLVERS.pokeblock.solvePokeblockGraduation(data, payload);

      case A.COMPUTE_BLOC_TODAY:
        return SOLVERS.pokeblock.solvePokeblockToday(snap, data, payload);

      case A.COMPUTE_CANDY_AVG:
        return SOLVERS.candyFactory.solveCandyAverageBest(data, { ...payload, snap: payload.playerBox ? snap : null });

      case A.COMPUTE_CANDY_LIGHT:
        return SOLVERS.candyFactory.solveCandyTodayBest(snap, data, { ...payload, mode: 'light' });

      case A.COMPUTE_CANDY_DEEP:
        return SOLVERS.candyFactory.solveCandyTodayBest(snap, data, {
          ...payload,
          mode: 'deep',
          onProgress: (completed, total, lastFloor) => {
            emitProgress({ completed, total, label: `深度校验 ${completed}/${total} (${lastFloor}层)` });
          }
        });

      case A.COMPUTE_TOWER_SIM:
        return SOLVERS.battleTower.simulateBattleTower(snap, payload);

      case A.COMPUTE_TOWER_CANDY:
        return SOLVERS.battleTower.solveTowerLowestCandyPlan(snap, data, payload);

      case A.COMPUTE_CULTIVATION:
        return SOLVERS.cultivation.solveCultivationRankings(snap, data, payload);

      case A.COMPUTE_CULTIVATION_GUIDE:
        return SOLVERS.cultivation.solveCultivationGuide(snap, data, payload);

      case A.COMPUTE_BOSS_ROI:
        return SOLVERS.raidBoss.solveBossMarginalRoi(snap, data, payload);

      case A.COMPUTE_TASTE_SNIPE:
        return SOLVERS.pokeblock.findMysteryCandySnipes(snap, data, payload);

      case A.COMPUTE_FORECAST:
        return SOLVERS.forecast.solveForecastOverview(snap, data, payload);

      case A.COMPUTE_NPC_TRADES:
        return SOLVERS.forecast.getCachedNpcTradeForecast(snap, data, payload);

      case A.COMPUTE_SLOT_LOOKAHEAD:
        return SOLVERS.slotPlanner.planOptimalCrossBucketSpins(snap, payload);

      case A.COMPUTE_FIXED_ROLL_BADGES:
        return SOLVERS.forecast.predictFixedRollBadges(snap, data);

      case A.SELF_DIAGNOSTIC: {
        const eng = ENGINE_MOD.getSharedEngine();
        return {
          ok: true,
          version: ACTIONS.VERSION,
          engineAligned: ENGINE_MOD.VERSION_ALIGNED,
          electricParalysisImmune: Array.isArray(eng.CONFIG?.STATUS?.IMMUNE?.paralysis) && eng.CONFIG.STATUS.IMMUNE.paralysis.includes('electric'),
          towerAboveRule: eng.CONFIG?.TOWER?.ABOVE === 10,
          dupXpGapPow: eng.CONFIG?.DUP_XP_GAP_POW === 1.5,
          megaPidgeotPower: eng.MegaChapters?.knobs?.('pidgeotite')?.power ?? null,
          friendsLevels: eng.CONFIG?.FRIENDS?.LEVELS || [],
          saveMonCount: snap?.mons?.length || 0,
          friendLentCount: snap?.borrowedMons?.length || 0,
          cacheStats: workerCache.stats(),
          checkedAt: new Date().toISOString()
        };
      }

      case A.COMPUTE_SNIPE_PLAN:
        return SOLVERS.shinySnipe.solveShinySnipePlan(snap, data, payload);

      case A.COMPUTE_SMART_CANDY:
        return SOLVERS.statsCandy.calculateFloatingCandyLine(snap, data, payload);

      case A.COMPUTE_GIANT_CARRY:
        return solveGiantChasmCarry(snap, data, payload);

      default:
        throw Object.assign(new Error(`Unsupported compute action: ${action}`), { code: 'ERR_UNSUPPORTED_ACTION' });
    }
  }

  /**
   * Handles a validated `PCP_ACTIONS` request and returns a structured `PCP_ACTIONS` response.
   */
  async function handleRequest(msg, onProgress = null) {
    const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const check = ACTIONS.validateRequest(msg);
    if (!check.valid) {
      return ACTIONS.createErrorResponse(msg?.id || 'invalid', check.reason, { code: 'ERR_PROTOCOL' });
    }

    const A = ACTIONS.ACTIONS;
    const payload = msg.payload || {};

    if (msg.action === A.WORKER_PING) {
      return ACTIONS.createResponse(msg, {
        pong: true,
        version: ACTIONS.VERSION,
        engineAligned: ENGINE_MOD.VERSION_ALIGNED
      }, { elapsedMs: 0 });
    }

    if (msg.action === A.WORKER_STATUS) {
      return ACTIONS.createResponse(msg, {
        ready: true,
        dataLoaded: !!staticDataSync,
        processedRequests,
        cache: workerCache.stats(),
        engineAligned: ENGINE_MOD.VERSION_ALIGNED
      }, { elapsedMs: 0 });
    }

    if (msg.action === A.WORKER_CANCEL) {
      if (payload.targetId) cancelledIds.add(String(payload.targetId));
      return ACTIONS.createResponse(msg, { cancelled: payload.targetId || null }, { elapsedMs: 0 });
    }

    if (msg.action === A.CACHE_INVALIDATE) {
      await workerCache.clear(payload.domain || null);
      return ACTIONS.createResponse(msg, { cleared: true, stats: workerCache.stats() }, { elapsedMs: 0 });
    }

    if (msg.action === A.CACHE_GET) {
      const snap = resolveSnap(payload);
      const key = payload.key || workerCache.keyForAction(payload.forAction || '', { ...payload, snap });
      const hit = await workerCache.get(key);
      return ACTIONS.createResponse(msg, { hit: hit !== undefined, value: hit ?? null }, {
        cached: hit !== undefined,
        cacheKey: key,
        elapsedMs: 0
      });
    }

    try {
      const data = await ensureStaticData();
      if (cancelledIds.has(msg.id)) {
        cancelledIds.delete(msg.id);
        return ACTIONS.createErrorResponse(msg, 'Request cancelled', { code: 'ERR_CANCELLED' });
      }

      const snap = resolveSnap(payload);
      const normalizedPayload = snap ? { ...payload, snap } : payload;
      const cacheKey = payload.cacheKey || CACHE_MOD.keyForAction(msg.action, normalizedPayload);

      if (!payload.force && cacheKey) {
        const hit = await workerCache.get(cacheKey);
        if (hit !== undefined) {
          processedRequests++;
          const elapsedMs = +((typeof performance !== 'undefined' ? performance.now() : Date.now()) - t0).toFixed(2);
          const mergedHit = await mergeTowerIntoGuideIfNeeded(msg.action, hit, snap);
          return ACTIONS.createResponse(msg, mergedHit, { cached: true, cacheKey, elapsedMs });
        }
      }

      const emitProgress = (prog) => {
        if (typeof onProgress === 'function') {
          onProgress(ACTIONS.createProgressEvent(msg, prog));
        }
      };

      const result = executeActionCompute(msg.action, payload, snap, data, emitProgress);
      await mergeTowerIntoGuideIfNeeded(msg.action, result, snap, data, true);
      if (cacheKey) {
        await workerCache.set(cacheKey, result);
      }
      processedRequests++;
      const elapsedMs = +((typeof performance !== 'undefined' ? performance.now() : Date.now()) - t0).toFixed(2);
      return ACTIONS.createResponse(msg, result, { cached: false, cacheKey, elapsedMs });
    } catch (err) {
      return ACTIONS.createErrorResponse(msg, err);
    }
  }

  // Browser Web Worker listener
  if (!isNode && typeof root.addEventListener === 'function' && typeof root.postMessage === 'function' && typeof root.document === 'undefined') {
    root.onmessage = async (event) => {
      const req = event?.data;
      if (!req || req.protocol !== ACTIONS.PROTOCOL) return;
      const res = await handleRequest(req, (progEvt) => {
        try { root.postMessage(progEvt); } catch (_) {}
      });
      root.postMessage(res);
    };
  }

  const exported = Object.freeze({
    handleRequest,
    ensureStaticData,
    workerCache,
    solveGiantChasmCarry
  });

  if (isNode) module.exports = exported;
  root.PCP_SIM_WORKER = exported;
})(typeof globalThis !== 'undefined' ? globalThis : this);
