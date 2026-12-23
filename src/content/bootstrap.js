/**
 * Poke'Catch Planner v4.0.1 — Single-Owner Read-Only Content Bootstrap (`bootstrap.js`)
 * Orchestrates:
 *   1. Strictly read-only game save synchronization (`gachamon-save-v1`) with domain-fingerprint isolation
 *      so volatile battle ticks (`money`, `battles`, `wildN`, intra-level `xp`) trigger ZERO solver recomputes!
 *   2. Global Pokémon sprite & Chinese species dictionary preload (`PCP_MON_ICON`).
 *   3. Fixed-height single-line HUD (`PCP_HUD`), non-invasive Sidebar Navigation (`PCP_SIDEBAR_NAV`),
 *      Single-Ownership Native Cards (`PCP_NATIVE_CARDS`), Two-Tier Idle Precomputation (`PCP_IDLE_SCHEDULER`),
 *      Local 3-Snapshot Auto-Backup (`PCP_LOCAL_VAULT`), and MV3-safe Remote JSON Hot-Update (`PCP_REMOTE_CONFIG`).
 */
(function (root) {
  'use strict';

  if (root.__PCP_V4_BOOTSTRAPPED__) return;
  root.__PCP_V4_BOOTSTRAPPED__ = true;

  const SAVE_KEY = 'gachamon-save-v1';
  const ext = root.browser || root.chrome;
  const ACTIONS = root.PCP_ACTIONS;
  const CACHE = root.PCP_RESULT_CACHE;

  let lastRawSave = null;
  let latestSnapshot = null;
  let lastCombatFingerprint = '';

  function readRawGameSave() {
    try {
      return root.localStorage ? root.localStorage.getItem(SAVE_KEY) : null;
    } catch (_) {
      return null;
    }
  }

  function syncSnapshot() {
    const raw = readRawGameSave();
    if (!raw) return latestSnapshot;
    if (raw === lastRawSave && latestSnapshot) return latestSnapshot;
    lastRawSave = raw;
    if (root.PCP_SAVE_SLIM?.slimFromRaw) {
      try {
        const daily = root.PCP_DAY_TOPICS?.getServerDaily?.() || null;
        latestSnapshot = root.PCP_SAVE_SLIM.slimFromRaw(raw, daily ? { serverDaily: daily } : {});
        root.PCP_DAY_TOPICS?.attachToSnapshot?.(latestSnapshot);
      } catch (_) {}
    }
    return latestSnapshot;
  }

  function computeAggregateCombatSig(snap) {
    if (!snap || !CACHE) return '';
    return [
      snap.today,
      CACHE.combatRosterHash(snap.mons, m => !m.link89),
      CACHE.borrowedPoolHash(snap),
      CACHE.domainFingerprint('candyLine', snap),
      CACHE.domainFingerprint('underground', snap)
    ].join('||');
  }

  function requestCompute(action, payload = {}) {
    const req = ACTIONS.createRequest(action, payload);
    // Support in-page direct worker fallback (e.g. Tampermonkey / Violentmonkey userscript mode!)
    if (!ext?.runtime?.sendMessage && root.PCP_SIM_WORKER?.handleRequest) {
      return root.PCP_SIM_WORKER.handleRequest(req).then((res) => {
        if (!res || !res.ok) throw new Error(res?.error?.message || 'Direct compute failed');
        return res;
      });
    }
    if (!ext?.runtime?.sendMessage) {
      return Promise.reject(new Error('Extension runtime unavailable'));
    }
    return new Promise((resolve, reject) => {
      ext.runtime.sendMessage(req, (res) => {
        if (ext.runtime.lastError) return reject(new Error(ext.runtime.lastError.message));
        if (!res || !res.ok) return reject(new Error(res?.error?.message || 'Compute request failed'));
        resolve(res);
      });
    });
  }

  async function preloadSpeciesNames() {
    if (!root.PCP_MON_ICON) return;
    if (root.__PCP_INLINE_SPECIES_MAP__) {
      root.PCP_MON_ICON.setSpeciesMap(root.__PCP_INLINE_SPECIES_MAP__);
      return;
    }
    try {
      const url = ext?.runtime?.getURL ? ext.runtime.getURL('data/species.json') : null;
      if (!url) return;
      const res = await fetch(url);
      if (res.ok) {
        const json = await res.json();
        if (json?.sp) root.PCP_MON_ICON.setSpeciesMap(json.sp);
      }
    } catch (_) {}
  }

  function checkSaveTick() {
    const raw = readRawGameSave();
    if (!raw || raw === lastRawSave) return;
    const snap = syncSnapshot();
    if (!snap) return;

    // Silent local 3-snapshot auto-backup (throttled internally to >=10 min & distinct digest, 0 network calls!)
    root.PCP_LOCAL_VAULT?.maybeCaptureSnapshot?.(raw).catch(() => {});

    // CRITICAL PERFORMANCE INVARIANT: Compare volatile-isolated combat fingerprint!
    // Normal 1-2.8s battle ticks (`money`, `battles`, `wildN`, intra-level `xp`) produce IDENTICAL `sig`,
    // resulting in ZERO worker calls and ZERO layout jumping!
    const sig = computeAggregateCombatSig(snap);
    if (sig === lastCombatFingerprint) return;
    lastCombatFingerprint = sig;

    root.PCP_NATIVE_CARDS?.hydrateFromWorker?.(snap);
  }

  function bootAll() {
    syncSnapshot();
    preloadSpeciesNames().then(() => {
      root.PCP_NATIVE_CARDS?.scheduleRender?.();
    });

    if (root.PCP_HUD?.createHudController && !root.PCP_HUD_INSTANCE) {
      root.PCP_HUD_INSTANCE = root.PCP_HUD.createHudController();
    }

    root.PCP_DAY_TOPICS?.initDomScanner?.();
    root.PCP_SIDEBAR_NAV?.initSidebarNav?.();
    installPageBridge();
    root.PCP_AUTO_TEAM_FRAMES?.initAutoTeamFrames?.();
    root.PCP_BOSS_HUD?.initBossHud?.();
    root.PCP_DAY_TOPICS?.ensureDayTopics?.(latestSnapshot || syncSnapshot()).then((daily) => {
      if (!daily || !latestSnapshot) return;
      root.PCP_DAY_TOPICS.attachToSnapshot(latestSnapshot);
      root.PCP_NATIVE_CARDS?.hydrateFromWorker?.(latestSnapshot);
      root.PCP_PANEL_V4?.refreshAllData?.(false);
    }).catch(() => {});
    root.PCP_NATIVE_CARDS?.initNativeCards?.();

    if (root.PCP_IDLE_SCHEDULER?.createIdleScheduler && !root.PCP_IDLE_INSTANCE) {
      root.PCP_IDLE_INSTANCE = root.PCP_IDLE_SCHEDULER.createIdleScheduler({
        getSnapshot: () => latestSnapshot || syncSnapshot(),
        dispatchCompute: requestCompute
      });
    }

    if (root.PCP_REMOTE_CONFIG?.refreshRemoteConfig) {
      root.PCP_REMOTE_CONFIG.refreshRemoteConfig().then((r) => {
        if (r?.data && root.document) {
          root.PCP_REMOTE_CONFIG.applyThemeTokensToDocument(root.document, r.data);
        }
      }).catch(() => {});
    }

    if (latestSnapshot) {
      lastCombatFingerprint = computeAggregateCombatSig(latestSnapshot);
      const raw = readRawGameSave();
      if (raw) root.PCP_LOCAL_VAULT?.maybeCaptureSnapshot?.(raw).catch(() => {});
      root.PCP_NATIVE_CARDS?.hydrateFromWorker?.(latestSnapshot);
      root.PCP_AUTO_TEAM_FRAMES?.tick?.(latestSnapshot, null);
    }

    // Lightweight 2.5s read-only check (O(1) string pointer/length equality when save unchanged!)
    setInterval(checkSaveTick, 2500);
  }

  function installPageBridge() {
    const doc = root.document;
    if (!doc || root.__PCP_PAGE_BRIDGE__) return;
    root.__PCP_PAGE_BRIDGE__ = true;
    const payload = {
      version: '4.0.1',
      hasSidebar: !!root.PCP_SIDEBAR_NAV,
      hasPanel: !!root.PCP_PANEL_V4,
      hasClassic: !!root.PCP_CLASSIC_PAGES,
      hasFrames: !!root.PCP_AUTO_TEAM_FRAMES,
      hasSlot: !!root.PCP_SLOT_TURBO,
      hasPush: !!root.PCP_PUSH_TURBO,
      hasBoss: !!root.PCP_BOSS_HUD,
      openHiTechTab: (id) => root.PCP_SIDEBAR_NAV?.openHiTechTab?.(id),
      markFrames: (a, b) => root.PCP_AUTO_TEAM_FRAMES?.markFrames?.(a, b),
      ensureFrameStyles: () => root.PCP_AUTO_TEAM_FRAMES?.ensureFrameStyles?.() || root.PCP_AUTO_TEAM_FRAMES?.markFrames?.([], []),
      slotToggle: () => root.PCP_SLOT_TURBO?.toggleTurboRun?.(),
      pushToggle: () => root.PCP_PUSH_TURBO?.togglePushRun?.(),
      slotRunning: () => !!root.PCP_SLOT_TURBO?.isRunning?.(),
      pushRunning: () => !!root.PCP_PUSH_TURBO?.isRunning?.(),
      getServerDaily: () => root.PCP_DAY_TOPICS?.getServerDaily?.() || null
    };
    // CSP-safe DOM metadata bridge (ZERO inline <script>, 100% MV3 compliant)
    try {
      doc.documentElement.dataset.pcpBridge = JSON.stringify({
        version: payload.version,
        hasSidebar: payload.hasSidebar,
        hasPanel: payload.hasPanel,
        hasClassic: payload.hasClassic,
        hasFrames: payload.hasFrames,
        hasSlot: payload.hasSlot,
        hasPush: payload.hasPush,
        hasBoss: payload.hasBoss
      });
    } catch (_) {}
    // Direct assign works for userscript (same world); for extension isolated world the flags above help QA.
    try {
      root.PCP_PAGE_BRIDGE = Object.freeze({
        ...payload,
        slotToggle: typeof root.PCP_SLOT_TURBO?.toggleTurboRun === 'function',
        pushToggle: typeof root.PCP_PUSH_TURBO?.togglePushRun === 'function'
      });
    } catch (_) {}
  }

  root.PCP_V4 = Object.freeze({
    version: '4.0.1',
    readRawGameSave,
    syncSnapshot,
    getSnapshot: () => latestSnapshot || syncSnapshot(),
    requestCompute,
    checkSaveTick,
    installPageBridge
  });

  if (root.document) {
    if (root.document.readyState === 'loading') {
      root.document.addEventListener('DOMContentLoaded', bootAll, { once: true });
    } else {
      bootAll();
    }
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);
