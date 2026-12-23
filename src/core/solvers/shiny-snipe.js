/**
 * Poke'Catch Planner v4.0.0 — Shiny Sniping 2-Mode Solver & Distinct-Form Ownership Deduper
 * Implements:
 *   1. Strict Owned-Shiny Exclusion WITH Distinct Collectible Form Preservation (fix B-08):
 *      - NEVER collapses independent collectible forms onto their base species!
 *      - Preserves Rotom (`479`, `47901–47905`), Pumpkaboo/Gourgeist sizes (`710/711`, `71001–71003`, `71101–71103`),
 *        Burmy/Wormadam cloaks (`412/413`, `41201–41202`, `41301–41302`), Unown (`201`, `20101–20127`),
 *        Deerling/Sawsbuck seasons (`585/586`, `58501–58503`, `58601–58603`), Basculin (`550`, `55001`),
 *        Shellos/Gastrodon (`422/423`, `42201/42301`), Vivillon (`666`, `66601–66619`),
 *        Flabébé/Floette/Florges (`669–671`, `66901–67104`), Furfrou (`676`, `67601–67609`),
 *        Spiky-eared Pichu (`17201`), gender forms (`52101`, `59201`, `59301`, `66801`, `67801`).
 *      - Excludes shiny-locked forms (`90225` Illustrator Pikachu).
 *   2. Dual-Mode Priority State Machine:
 *      - `mode === 'auto'` (`全自动模式`): Program selects optimal missing shiny target;
 *        **once target window arrives, Full-Auto OVERRIDES the user's manual reservation**
 *        (suspending manual reservation cleanly so it resumes after window/capture).
 *      - `mode === 'default'` (`默认模式`): **Follows the user's manual reservation** by default.
 *   3. Persistent Pre-Snipe Popup (`preSnipePopup`): activates several minutes / battles before window arrival.
 */
(function (root, factory) {
  const rng = (typeof module === 'object' && module.exports) ? require('../rng.js') : root.PCP_RNG;
  const slim = (typeof module === 'object' && module.exports) ? require('../save-slim.js') : root.PCP_SAVE_SLIM;
  const actions = (typeof module === 'object' && module.exports) ? require('../../bridge/actions.js') : root.PCP_ACTIONS;
  const api = factory(rng, slim, actions);
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.PCP_SOLVER_SHINY_SNIPE = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function (RNG, SLIM, ACTIONS) {
  'use strict';

  const SHINY_LOCKED_IDS = new Set([90225]); // Illustrator Pikachu cannot be shiny

  // Explicit form-specific evolution pairs (ONLY matching size/cloak/color evolves into matching evo!)
  const FORM_EVO_CHILDREN = Object.freeze({
    412: [413, 414],      // Plant Burmy -> Plant Wormadam / Mothim
    41201: [41301, 414],  // Sandy Burmy -> Sandy Wormadam / Mothim
    41202: [41302, 414],  // Trash Burmy -> Trash Wormadam / Mothim
    422: [423],           // West Shellos -> West Gastrodon
    42201: [42301],       // East Shellos -> East Gastrodon
    585: [586],           // Spring Deerling -> Spring Sawsbuck
    58501: [58601],       // Summer
    58502: [58602],       // Autumn
    58503: [58603],       // Winter
    669: [670, 671],      // Red Flabébé
    66901: [67001, 67101],// Yellow
    66902: [67002, 67102],// Orange
    66903: [67003, 67103],// Blue
    66904: [67004, 67104],// White
    710: [711],           // Average Pumpkaboo -> Average Gourgeist
    71001: [71101],       // Small Pumpkaboo -> Small Gourgeist
    71002: [71102],       // Large Pumpkaboo -> Large Gourgeist
    71003: [71103]        // Super Pumpkaboo -> Super Gourgeist
  });

  // Base species that have independent collectible forms which MUST NEVER be collapsed onto base!
  const DISTINCT_FORM_FAMILIES = Object.freeze({
    172: [172, 17201],
    201: [201, ...Array.from({ length: 27 }, (_, i) => 20101 + i)],
    351: [351, 35101, 35102, 35103],
    386: [386, 38601, 38602, 38603],
    412: [412, 41201, 41202],
    413: [413, 41301, 41302],
    421: [421, 42101],
    422: [422, 42201],
    423: [423, 42301],
    479: [479, 47901, 47902, 47903, 47904, 47905],
    487: [487, 48701],
    521: [521, 52101],
    550: [550, 55001],
    585: [585, 58501, 58502, 58503],
    586: [586, 58601, 58602, 58603],
    592: [592, 59201],
    593: [593, 59301],
    666: [666, ...Array.from({ length: 19 }, (_, i) => 66601 + i)],
    668: [668, 66801],
    669: [669, 66901, 66902, 66903, 66904],
    670: [670, 67001, 67002, 67003, 67004],
    671: [671, 67101, 67102, 67103, 67104],
    676: [676, ...Array.from({ length: 9 }, (_, i) => 67601 + i)],
    678: [678, 67801],
    710: [710, 71001, 71002, 71003],
    711: [711, 71101, 71102, 71103]
  });

  /**
   * Collects exact owned shiny form IDs from `snap.dexShiny` + `snap.mons` (excluding borrowed friend mons).
   * NEVER maps `47901` -> `479`, `71003` -> `710`, or `41201` -> `412`!
   */
  function buildOwnedShinySet(snap) {
    const owned = new Set();
    for (const id of snap?.dexShiny || []) {
      const n = +id;
      if (n > 0) owned.add(n);
    }
    for (const m of snap?.mons || []) {
      if (m && (m.s || m.shiny) && !m.borrowed && +m.i > 0) {
        owned.add(+m.i);
      }
    }
    return owned;
  }

  /**
   * Checks whether `targetFormId` is already owned as shiny (or shiny-locked).
   * Preserves every distinct collectible form independently!
   */
  function isShinyTargetOwned(snap, targetFormId, opts = {}) {
    const id = +targetFormId;
    if (!(id > 0) || SHINY_LOCKED_IDS.has(id)) return true;
    const ownedSet = opts._ownedSet || buildOwnedShinySet(snap);
    return ownedSet.has(id);
  }

  /**
   * Deterministic wild shiny roll detector using `wild.json` seed key `[24348, 41597, 15337, 49222]`.
   * Scans `wildN + 1 .. wildN + horizon` for upcoming deterministic shiny encounters!
   */
  function scanUpcomingShinyWindows(snap, data, opts = {}) {
    const wildN = Math.max(0, Math.floor(+(snap?.wildN || 0)));
    const horizon = Math.max(1, Math.min(20000, +(opts.horizon || 4096)));
    const shinyRate = +(opts.shinyRate || data?.wild?.shinyRate || 1 / 2048);
    const seed = snap?.seed || { since: '', id: '' };
    const roll = RNG.mkRoll(data?.wild?.key || RNG.CS_HASH_KEY, seed.since, seed.id);

    // If caller provides explicit verified/known upcoming windows (e.g. from predictor cache or test fixture), normalize them
    if (Array.isArray(opts.windows)) {
      return opts.windows
        .map(w => ({
          n: +w.n,
          battlesLeft: Math.max(0, +w.n - wildN),
          etaSeconds: Math.max(0, Math.round((+w.n - wildN) * (opts.secPerWild || 4.2))),
          slotRoll: +(w.slotRoll ?? roll('wild', `${+w.n}:0`, 1)),
          candidates: Array.isArray(w.candidates) ? w.candidates : []
        }))
        .filter(w => w.n >= wildN)
        .sort((a, b) => a.n - b.n);
    }

    const hits = [];
    for (let n = wildN + 1; n <= wildN + horizon; n++) {
      // Check shiny roll channel (`wildShiny` / channel 0)
      const rShiny = roll('shiny', n, 0);
      if (rShiny < shinyRate) {
        const slotRoll = roll('slot', n, 1);
        hits.push({
          n,
          battlesLeft: n - wildN,
          etaSeconds: Math.round((n - wildN) * (opts.secPerWild || 4.2)),
          slotRoll,
          candidates: extractRouteCandidatesForRoll(snap, data, slotRoll, opts)
        });
        if (hits.length >= (opts.maxWindows || 8)) break;
      }
    }
    return hits;
  }

  /**
   * Maps a deterministic `slotRoll` `[0, 1)` against unlocked wild routes (and optional active special form spawns)
   * to find which species/forms land on that exact encounter roll!
   */
  function extractRouteCandidatesForRoll(snap, data, slotRoll, opts = {}) {
    const unlocked = Math.max(0, +(snap?.story?.unlocked ?? 100));
    const phase = opts.phase || 'day';
    const weather = opts.weather || 'clear';
    const condKey = `${phase}|${weather}`;
    const out = [];

    for (const ch of data?.wild?.ch || []) {
      if (ch.i > unlocked) continue;
      for (const rt of ch.routes || []) {
        const poolIdx = rt.cb?.[condKey] ?? 0;
        const pool = rt.pools?.[poolIdx];
        if (!Array.isArray(pool) || !pool.length) continue;
        let totalW = 0;
        for (const entry of pool) totalW += entry[1];
        if (!(totalW > 0)) continue;
        const target = slotRoll * totalW;
        let acc = 0;
        let hitId = pool[pool.length - 1][0];
        let hitWeight = pool[pool.length - 1][1];
        for (const entry of pool) {
          acc += entry[1];
          if (target < acc) {
            hitId = entry[0];
            hitWeight = entry[1];
            break;
          }
        }
        out.push({
          id: +hitId,
          chapter: ch.i,
          region: ch.reg,
          route: rt.zh || rt.nm,
          routeKey: `${ch.i}:${rt.nm}`,
          probability: +(hitWeight / totalW).toFixed(4),
          rarityScore: +(1 / Math.max(0.001, hitWeight / totalW)).toFixed(2)
        });
      }
    }

    // Also include explicit special-spawn candidates (e.g., Mansion Rotom appliances 47901..47905, Route 16 Pumpkaboo sizes 71001..71003, Honey Burmy 41201..41202)
    if (Array.isArray(opts.specialCandidates)) {
      for (const sc of opts.specialCandidates) {
        if ((sc.chapter ?? 0) <= unlocked) {
          out.push({
            id: +sc.id,
            chapter: sc.chapter ?? 0,
            region: sc.region || 'sinnoh',
            route: sc.route || '特殊事件点',
            routeKey: sc.routeKey || `special:${sc.id}`,
            probability: +(sc.probability ?? 1),
            rarityScore: +(sc.rarityScore ?? 120)
          });
        }
      }
    }

    return out;
  }

  /**
   * Picks the highest-value **unowned** shiny candidate from a window's candidate list.
   * Strictly excludes ALL owned shinies while preserving distinct forms (`47901..47905`, `71001..71003`, `41201..41202`, etc.)!
   */
  function pickOptimalUnownedCandidate(candidates, ownedSet, data) {
    const missing = [];
    for (const c of candidates || []) {
      const id = +c.id;
      if (!(id > 0) || SHINY_LOCKED_IDS.has(id)) continue;
      if (ownedSet.has(id)) continue; // STRICT OWNED-SHINY EXCLUSION (exact form ID!)
      const isDistinctForm = !SLIM.isMegaId(id) && id >= 10000 && id < 90000;
      const isStarterOrRare = (c.rarityScore || 1) >= 15;
      const priorityScore =
        (isDistinctForm ? 500 : 0) +
        (isStarterOrRare ? 150 : 0) +
        Math.min(300, +(c.rarityScore || 10));
      missing.push({
        ...c,
        id,
        name: data?.species?.sp?.[id]?.n || String(id),
        isDistinctForm,
        priorityScore: +priorityScore.toFixed(2)
      });
    }
    missing.sort((a, b) => b.priorityScore - a.priorityScore || a.chapter - b.chapter);
    return {
      bestMissing: missing[0] || null,
      allMissing: missing
    };
  }

  /**
   * Main 2-Mode Shiny Sniping Solver (`solveShinySnipePlan`):
   *   - `mode === 'auto'` (`全自动模式`):
   *     Automatically selects the optimal missing shiny target;
   *     **once the target window arrives (`battlesLeft <= arrivalMarginBattles` or `etaSeconds <= arrivalMarginSec`),
   *     Full-Auto OVERRIDES the user's manual reservation (`overrodeReservation: true`)**!
   *     Before arrival, if the user has a manual reservation/grind route, keeps user's reservation active until arrival
   *     while displaying the persistent pre-snipe popup (`preSnipePopup.active = true`).
   *   - `mode === 'default'` (`默认模式`):
   *     **Follows the user's manual reservation (`source: 'manual_reservation'`, `overrodeReservation: false`)**
   *     even when an auto window arrives! Only falls back to auto suggestions if no valid manual reservation exists.
   */
  function solveShinySnipePlan(snap, data = {}, opts = {}) {
    const mode = opts.mode === ACTIONS.SNIPE_MODES.FULL_AUTO ? ACTIONS.SNIPE_MODES.FULL_AUTO : ACTIONS.SNIPE_MODES.DEFAULT;
    const ownedSet = buildOwnedShinySet(snap);

    const arrivalMarginBattles = Math.max(0, +(opts.arrivalMarginBattles ?? 5));
    const arrivalMarginSec = Math.max(0, +(opts.arrivalMarginSec ?? 25));
    const prePopupSec = Math.max(60, +(opts.prePopupSec ?? 300)); // Persistent 5-minute pre-snipe popup!
    const prePopupBattles = Math.max(15, +(opts.prePopupBattles ?? 75));

    // Normalize user's manual reservation(s) — filter out reservations only if explicitly marked completed,
    // and flag if user manually reserved an already-owned shiny
    const rawReservations = Array.isArray(opts.reservations)
      ? opts.reservations
      : opts.reservation
      ? [opts.reservation]
      : [];

    const activeReservation = rawReservations.find(r => r && !r.completed && (r.id || r.routeKey)) || null;
    const reservationAlreadyOwned = activeReservation?.id ? ownedSet.has(+activeReservation.id) : false;

    const windows = scanUpcomingShinyWindows(snap, data, opts);
    const enrichedWindows = windows.map((w) => {
      const picked = pickOptimalUnownedCandidate(w.candidates, ownedSet, data);
      const arrived = w.battlesLeft <= arrivalMarginBattles || w.etaSeconds <= arrivalMarginSec || !!w.arrived;
      const inPreWindow = !arrived && (w.etaSeconds <= prePopupSec || w.battlesLeft <= prePopupBattles);
      return {
        ...w,
        arrived,
        inPreWindow,
        optimalTarget: picked.bestMissing,
        missingOptions: picked.allMissing.slice(0, 6)
      };
    });

    const nextMissingWindow = enrichedWindows.find(w => w.optimalTarget != null) || null;
    const arrivedAutoWindow = enrichedWindows.find(w => w.arrived && w.optimalTarget != null) || null;
    const prePopupWindow = enrichedWindows.find(w => (w.inPreWindow || w.arrived) && w.optimalTarget != null) || null;

    let activeDirective = null;
    let overrodeReservation = false;
    let suspendedReservation = null;

    if (mode === ACTIONS.SNIPE_MODES.FULL_AUTO) {
      if (arrivedAutoWindow) {
        // CRITICAL FULL-AUTO RULE: Window has arrived -> Full-Auto HAS HIGHER PRIORITY than user's manual reservation!
        overrodeReservation = !!activeReservation;
        suspendedReservation = activeReservation ? { ...activeReservation } : null;
        activeDirective = {
          source: activeReservation ? 'full_auto_override' : 'full_auto',
          priorityRule: '全自动模式：目标窗口已到达，自动接管并高于手动预约',
          windowN: arrivedAutoWindow.n,
          battlesLeft: arrivedAutoWindow.battlesLeft,
          etaSeconds: arrivedAutoWindow.etaSeconds,
          target: arrivedAutoWindow.optimalTarget
        };
      } else if (activeReservation && !reservationAlreadyOwned) {
        // Window has NOT arrived yet -> follow user's reservation until arrival, while showing pre-snipe popup
        activeDirective = {
          source: 'manual_reservation_until_arrival',
          priorityRule: '全自动模式：等待闪光窗口到达前暂行手动预约，到达后自动覆盖接管',
          target: {
            id: +activeReservation.id || null,
            route: activeReservation.route || activeReservation.routeKey || null,
            routeKey: activeReservation.routeKey || null
          },
          upcomingOverrideAtN: nextMissingWindow?.n ?? null
        };
      } else if (nextMissingWindow) {
        activeDirective = {
          source: 'full_auto_standby',
          priorityRule: '全自动模式：已锁定下一未拥有异色目标',
          windowN: nextMissingWindow.n,
          battlesLeft: nextMissingWindow.battlesLeft,
          etaSeconds: nextMissingWindow.etaSeconds,
          target: nextMissingWindow.optimalTarget
        };
      }
    } else {
      // DEFAULT MODE (`默认模式`): Strictly follows user's manual reservation!
      if (activeReservation) {
        activeDirective = {
          source: 'manual_reservation',
          priorityRule: '默认模式：严格遵循主人的手动预约',
          alreadyOwnedWarning: reservationAlreadyOwned,
          target: {
            id: +activeReservation.id || null,
            route: activeReservation.route || activeReservation.routeKey || null,
            routeKey: activeReservation.routeKey || null
          }
        };
      } else if (nextMissingWindow) {
        activeDirective = {
          source: 'default_auto_suggestion',
          priorityRule: '默认模式：当前无手动预约，提供未拥有异色建议',
          windowN: nextMissingWindow.n,
          battlesLeft: nextMissingWindow.battlesLeft,
          etaSeconds: nextMissingWindow.etaSeconds,
          target: nextMissingWindow.optimalTarget
        };
      }
    }

    const preSnipePopup = prePopupWindow ? {
      active: true,
      persistent: true, // Stays visible for several minutes before arrival so player can inspect/confirm
      windowN: prePopupWindow.n,
      battlesLeft: prePopupWindow.battlesLeft,
      etaSeconds: prePopupWindow.etaSeconds,
      arrived: prePopupWindow.arrived,
      recommendedTarget: prePopupWindow.optimalTarget,
      alternatives: prePopupWindow.missingOptions,
      willOverrideReservation: mode === ACTIONS.SNIPE_MODES.FULL_AUTO && !!activeReservation
    } : {
      active: false,
      persistent: false
    };

    return {
      kind: 'shiny_snipe_plan',
      mode,
      ownedShinyCount: ownedSet.size,
      overrodeReservation,
      suspendedReservation,
      activeDirective,
      preSnipePopup,
      nextWindow: nextMissingWindow,
      windows: enrichedWindows
    };
  }

  return Object.freeze({
    SHINY_LOCKED_IDS,
    FORM_EVO_CHILDREN,
    DISTINCT_FORM_FAMILIES,
    buildOwnedShinySet,
    isShinyTargetOwned,
    scanUpcomingShinyWindows,
    pickOptimalUnownedCandidate,
    solveShinySnipePlan
  });
});
