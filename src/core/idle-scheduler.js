/**
 * Poke'Catch Planner v4.0.0 — Two-Tier Idle Background Precomputation Scheduler (`idle-scheduler.js`)
 * Implements Section 18 (`t1425u`):
 *   1. Immediate yield on ANY pointer / touch / key / wheel user activity so foreground gameplay stays 60fps.
 *   2. Tier 1 Brief Idle (15–30s untouched): warms up immediate Morning Overview & Cultivation Guide if cache is cold.
 *   3. Tier 2 Deep AFK Idle (15–30min untouched): runs deep background jobs one-by-one (Pokéblock widened seeded
 *      search, Candy Factory ROI, Underground optimality, Battle Tower 4-week themes, Boss Raid marginal ROI),
 *      automatically pausing if `navigator.getBattery()` reports low battery (`level < 0.25`) while discharging!
 *   4. Persists precomputed bundle in `localStorage` + `PCP_RESULT_CACHE` (`IndexedDB`) keyed by
 *      `(day, rosterHash, friendLendHash)` for **0ms instant open** on return!
 */
(function (root, factory) {
  const rng = (typeof module === 'object' && module.exports) ? require('./rng.js') : root.PCP_RNG;
  const cache = (typeof module === 'object' && module.exports) ? require('./result-cache.js') : root.PCP_RESULT_CACHE;
  const actions = (typeof module === 'object' && module.exports) ? require('../bridge/actions.js') : root.PCP_ACTIONS;
  const api = factory(rng, cache, actions, root);
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.PCP_IDLE_SCHEDULER = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function (RNG, CACHE, ACTIONS, root) {
  'use strict';

  const LS_PRECOMPUTE_PREFIX = 'pcp_v4_precomp:';
  const BRIEF_IDLE_MS = 18_000;        // 18s untouched -> light warm-up
  const DEEP_IDLE_MS = 15 * 60_000;    // 15min untouched -> deep AFK precompute
  const LOW_BATTERY_THRESHOLD = 0.25;

  function buildPrecomputeCompositeKey(snap) {
    if (!snap) return null;
    const day = snap.today || RNG.parisDate();
    const rosterHash = CACHE.combatRosterHash(snap.mons, m => !m.link89);
    const friendLendHash = CACHE.borrowedPoolHash(snap);
    return `${day}|${rosterHash}|${friendLendHash}`;
  }

  const LS_TOWER_PREFIX = 'pcp_v4_tower:';
  const TOWER_KEEP_WEEKS = 3;

  // Exact Battle Tower plan persisted per tower week + roster hash + friend-lend hash,
  // so a new day inside the same week still opens with the exact plan.
  function towerWeekKeyOf(snap) {
    if (!snap) return null;
    let week = null;
    try { week = RNG.towerWeekKey(); } catch (_) {}
    if (!week) week = snap.tower?.bestWeek || snap.today || 'week';
    const rosterHash = CACHE.combatRosterHash(snap.mons, m => !m.link89);
    const friendLendHash = CACHE.borrowedPoolHash(snap);
    return week + '|' + rosterHash + '|' + friendLendHash;
  }

  function readTowerWeekPlan(snap) {
    const k = towerWeekKeyOf(snap);
    if (!k) return null;
    const mem = CACHE.getSync('v4.0.0|towerweek|' + k);
    if (mem && mem.baseline) return mem;
    try {
      const raw = root.localStorage?.getItem(LS_TOWER_PREFIX + k);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.baseline) {
          CACHE.setSync('v4.0.0|towerweek|' + k, parsed);
          return parsed;
        }
      }
    } catch (_) {}
    return null;
  }

  function persistTowerWeekPlan(snap, plan) {
    const k = towerWeekKeyOf(snap);
    if (!k || !plan || !plan.baseline) return false;
    CACHE.setSync('v4.0.0|towerweek|' + k, plan);
    try {
      if (root.localStorage) {
        const week = k.split('|')[0];
        const mine = [];
        for (let i = 0; i < root.localStorage.length; i++) {
          const key = root.localStorage.key(i);
          if (key && key.startsWith(LS_TOWER_PREFIX)) mine.push(key);
        }
        const others = mine.filter(key => key !== LS_TOWER_PREFIX + k && !key.startsWith(LS_TOWER_PREFIX + week + '|'));
        others.sort();
        while (others.length >= TOWER_KEEP_WEEKS) root.localStorage.removeItem(others.shift());
        for (const key of mine) if (key.startsWith(LS_TOWER_PREFIX + week + '|') && key !== LS_TOWER_PREFIX + k) root.localStorage.removeItem(key);
        const text = JSON.stringify(plan);
        if (text.length < 350000) root.localStorage.setItem(LS_TOWER_PREFIX + k, text);
      }
    } catch (_) {}
    return true;
  }

  // Merge a locally persisted exact tower plan into a cultivation guide without touching the worker.
  function hydrateGuideWithTower(guide, snap) {
    if (!guide || !Array.isArray(guide.pillars)) return guide;
    const tp = guide.pillars.find(p => p && p.key === 'tower');
    if (tp && tp.exact) return guide;
    const plan = readTowerWeekPlan(snap);
    if (!plan) return guide;
    const theme = String(tp?.subtitle || '').split(' · ')[0];
    const base = plan.baseline.medianFloor;
    const pillars = guide.pillars.map((p) => {
      if (!p || p.key !== 'tower') return p;
      const rows = (plan.singleMonRankings || []).slice(0, 4).map(r => ({
        uid: r.uid, id: r.id, name: r.name || (root.PCP_MON_ICON?.nameOf ? root.PCP_MON_ICON.nameOf(r.id) : String(r.id)), shiny: !!r.shiny,
        level: r.fromLevel, toLevel: r.toLevel, rank: r.rank,
        bottleneck: '缺经验', actionType: 'level_up', actionLabel: '升至 Lv.' + r.toLevel,
        costText: '', xlEquivalentCost: r.cost ? r.cost.xlEquivalent : 0, candyDose: r.cost ? r.cost.dose : null,
        gemsNeeded: 0, tasteBlocksNeeded: 0,
        marginalFloorGain: r.floorGain, marginalGain: r.floorGain,
        concreteRewardText: '冲破第 ' + plan.targetFloor + ' 层奖励档（+' + r.floorGain + '层）',
        roiScore: +((r.floorGain || 0) / Math.max(0.05, r.cost ? r.cost.xlEquivalent : 1)).toFixed(4),
        pillarLabel: '对战塔', crossModes: ['对战塔'], crossModeBadge: null
      }));
      return { ...p, exact: true, subtitle: theme + ' · 精确模拟 ' + base + ' 层 · 最少糖冲第 ' + plan.targetFloor + ' 层', baselineFloor: base, targetFloor: plan.targetFloor, lowestCandyPlan: plan.plan || null, rows: rows.length ? rows : p.rows };
    });
    return { ...guide, pillars, towerExact: true };
  }

  function readInstantBundle(snap) {
    const compKey = buildPrecomputeCompositeKey(snap);
    if (!compKey) return null;
    const memHit = CACHE.getSync(`v4.0.0|bundle|${compKey}`);
    if (memHit) return { key: compKey, source: 'memory', bundle: memHit };
    try {
      const raw = root.localStorage?.getItem(LS_PRECOMPUTE_PREFIX + compKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        CACHE.setSync(`v4.0.0|bundle|${compKey}`, parsed);
        return { key: compKey, source: 'localStorage', bundle: parsed };
      }
    } catch (_) {}
    return null;
  }

  async function persistInstantBundle(compKey, partial) {
    if (!compKey || !partial) return null;
    const cacheKey = `v4.0.0|bundle|${compKey}`;
    const existing = (await CACHE.get(cacheKey)) || {};
    const merged = { ...existing, ...partial, compositeKey: compKey, updatedAt: Date.now() };
    await CACHE.set(cacheKey, merged);
    try {
      if (root.localStorage) {
        // Prune stale precompute keys first so localStorage never bloats
        for (let i = root.localStorage.length - 1; i >= 0; i--) {
          const k = root.localStorage.key(i);
          if (k && k.startsWith(LS_PRECOMPUTE_PREFIX) && k !== LS_PRECOMPUTE_PREFIX + compKey) {
            root.localStorage.removeItem(k);
          }
        }
        const serialized = JSON.stringify(merged);
        if (serialized.length < 350_000) {
          root.localStorage.setItem(LS_PRECOMPUTE_PREFIX + compKey, serialized);
        }
      }
    } catch (_) {}
    return merged;
  }

  async function isBatterySafeToDeepCompute(nav = root.navigator) {
    if (!nav || typeof nav.getBattery !== 'function') return true;
    try {
      const bat = await nav.getBattery();
      if (!bat) return true;
      if (bat.charging === false && Number.isFinite(bat.level) && bat.level < LOW_BATTERY_THRESHOLD) {
        return false;
      }
      return true;
    } catch (_) {
      return true;
    }
  }

  function createIdleScheduler(options = {}) {
    const getSnapshot = options.getSnapshot || (() => root.PCP_V4?.getSnapshot?.() || null);
    const dispatchCompute = options.dispatchCompute || ((action, payload) => root.PCP_V4?.requestCompute?.(action, payload));
    const briefIdleMs = options.briefIdleMs ?? BRIEF_IDLE_MS;
    const deepIdleMs = options.deepIdleMs ?? DEEP_IDLE_MS;

    let lastActivityAt = Date.now();
    let activeEpoch = 0;
    let runningTier = null;
    let briefTimer = null;
    let deepTimer = null;
    let idleHandle = null;
    let destroyed = false;
    let completedBriefKey = null;
    let completedDeepKey = null;
    let yieldCount = 0;

    function cancelIdleSlice() {
      if (idleHandle != null) {
        if (typeof root.cancelIdleCallback === 'function') root.cancelIdleCallback(idleHandle);
        else clearTimeout(idleHandle);
        idleHandle = null;
      }
    }

    function scheduleIdleSlice(fn) {
      if (typeof root.requestIdleCallback === 'function') {
        idleHandle = root.requestIdleCallback(fn, { timeout: 1500 });
      } else {
        idleHandle = setTimeout(() => fn({ timeRemaining: () => 12, didTimeout: false }), 40);
      }
    }

    function armTimers() {
      if (destroyed) return;
      if (briefTimer) clearTimeout(briefTimer);
      if (deepTimer) clearTimeout(deepTimer);
      briefTimer = setTimeout(() => triggerTier('brief'), briefIdleMs);
      deepTimer = setTimeout(() => triggerTier('deep'), deepIdleMs);
    }

    /**
     * Immediately yields / aborts in-flight background precompute queue on user input!
     */
    function notifyUserActivity() {
      lastActivityAt = Date.now();
      if (runningTier) {
        activeEpoch++;
        runningTier = null;
        yieldCount++;
        cancelIdleSlice();
      }
      armTimers();
    }

    function buildJobsForTier(tier, snap) {
      const A = ACTIONS.ACTIONS;
      if (tier === 'brief') {
        return [
          { field: 'cultivationGuide', action: A.COMPUTE_CULTIVATION_GUIDE, payload: { snap, mode: 'light' } },
          { field: 'smartCandy', action: A.COMPUTE_SMART_CANDY, payload: { snap } },
          { field: 'forecast', action: A.COMPUTE_FORECAST, payload: { snap } },
          { field: 'towerCandy', action: A.COMPUTE_TOWER_CANDY, payload: { snap, samples: 1, maxCandidates: 5, maxComboSize: 2 } }
        ].filter(j => !!j.action);
      }
      // Deep AFK tier: one job at a time across all heavy solvers
      return [
        { field: 'cultivationGuide', action: A.COMPUTE_CULTIVATION_GUIDE, payload: { snap, mode: 'deep' } },
        { field: 'pokeblockToday', action: A.COMPUTE_BLOC_TODAY, payload: { snap, cand: 28, permuteOrder: true } },
        { field: 'candyLight', action: A.COMPUTE_CANDY_LIGHT, payload: { snap, includeAverageSplit: true } },
        { field: 'underground', action: A.COMPUTE_UG_SOLVE, payload: { snap } },
        { field: 'dailyRaid', action: A.COMPUTE_RAID_DAILY, payload: { snap } },
        { field: 'towerCandy', action: A.COMPUTE_TOWER_CANDY, payload: { snap, samples: 5 } },
        { field: 'bossRoi', action: A.COMPUTE_BOSS_ROI, payload: { snap } },
        { field: 'forecast', action: A.COMPUTE_FORECAST, payload: { snap } }
      ].filter(j => !!j.action);
    }

    async function triggerTier(tier) {
      if (destroyed || runningTier) return false;
      const snap = getSnapshot();
      if (!snap) return false;

      const compKey = buildPrecomputeCompositeKey(snap);
      if (!compKey) return false;
      if (tier === 'brief' && (completedBriefKey === compKey || completedDeepKey === compKey)) return false;
      if (tier === 'deep' && completedDeepKey === compKey) return false;

      if (tier === 'deep') {
        const batteryOk = await isBatterySafeToDeepCompute(options.navigator || root.navigator);
        if (!batteryOk) return false;
      }

      // Skip already-cached instant bundle in brief mode
      if (tier === 'brief' && readInstantBundle(snap)?.bundle?.cultivationGuide && (readInstantBundle(snap)?.bundle?.towerCandy || readTowerWeekPlan(snap))) {
        completedBriefKey = compKey;
        return true;
      }

      const myEpoch = ++activeEpoch;
      runningTier = tier;
      const jobs = buildJobsForTier(tier, snap);

      for (const job of jobs) {
        if (destroyed || myEpoch !== activeEpoch) return false;
        await new Promise((resolve) => {
          scheduleIdleSlice(() => resolve());
        });
        if (destroyed || myEpoch !== activeEpoch) return false;

        try {
          const resp = await dispatchCompute(job.action, job.payload);
          if (myEpoch !== activeEpoch) return false;
          if (resp && resp.ok && resp.result !== undefined) {
            await persistInstantBundle(compKey, { [job.field]: resp.result });
            if (job.field === 'towerCandy' && resp.result && resp.result.baseline) {
              persistTowerWeekPlan(snap, resp.result);
              try {
                const g = await dispatchCompute(A.COMPUTE_CULTIVATION_GUIDE, { snap, mode: 'light' });
                if (g && g.ok && g.result) await persistInstantBundle(compKey, { cultivationGuide: hydrateGuideWithTower(g.result, snap) });
              } catch (_) {}
              try { root.dispatchEvent?.(new CustomEvent('pcp-tower-exact', { detail: { plan: resp.result } })); } catch (_) {}
            }
          }
        } catch (_) {
          // Non-fatal in background precompute
        }
      }

      if (myEpoch === activeEpoch) {
        if (tier === 'brief') completedBriefKey = compKey;
        if (tier === 'deep') {
          completedBriefKey = compKey;
          completedDeepKey = compKey;
        }
        runningTier = null;
      }
      return true;
    }

    const events = ['pointerdown', 'touchstart', 'keydown', 'wheel'];
    if (options.attachListeners !== false && typeof root.addEventListener === 'function') {
      for (const ev of events) {
        root.addEventListener(ev, notifyUserActivity, { passive: true, capture: true });
      }
      armTimers();
    }

    function destroy() {
      destroyed = true;
      activeEpoch++;
      runningTier = null;
      cancelIdleSlice();
      if (briefTimer) clearTimeout(briefTimer);
      if (deepTimer) clearTimeout(deepTimer);
      if (options.attachListeners !== false && typeof root.removeEventListener === 'function') {
        for (const ev of events) {
          root.removeEventListener(ev, notifyUserActivity, { capture: true });
        }
      }
    }

    return {
      notifyUserActivity,
      triggerTier,
      readInstantBundle: () => readInstantBundle(getSnapshot()),
      status: () => ({
        runningTier,
        lastActivityAt,
        completedBriefKey,
        completedDeepKey,
        yieldCount
      }),
      destroy
    };
  }

  return Object.freeze({
    BRIEF_IDLE_MS,
    DEEP_IDLE_MS,
    LOW_BATTERY_THRESHOLD,
    buildPrecomputeCompositeKey,
    readInstantBundle,
    persistInstantBundle,
    towerWeekKeyOf,
    readTowerWeekPlan,
    persistTowerWeekPlan,
    hydrateGuideWithTower,
    isBatterySafeToDeepCompute,
    createIdleScheduler
  });
});
