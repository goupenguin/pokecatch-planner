/**
 * Poke'Catch Planner v4.0.0 — Strong-Typed Message Protocol & Action Registry
 * Eliminates legacy untyped string mismatches (e.g. dead `deepVerify313`).
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.PCP_ACTIONS = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const PROTOCOL = 'pcp:v4';
  const VERSION = '4.0.0';

  const ACTIONS = Object.freeze({
    // Save bridge & off-main-thread parser
    SAVE_PARSE: 'save:parse',
    SAVE_TIME_TICK: 'save:timeTick',

    // Unified Compute Broker & Sim Worker actions
    COMPUTE_UG_SOLVE: 'compute:underground:solve',
    COMPUTE_RAID_DAILY: 'compute:raid:dailyShiny',
    COMPUTE_BOSS_SOLVE: 'compute:boss:solve',
    COMPUTE_BLOC_GRAD: 'compute:pokeblock:graduation',
    COMPUTE_BLOC_TODAY: 'compute:pokeblock:today',
    COMPUTE_CANDY_AVG: 'compute:candy:averageBest',
    COMPUTE_CANDY_LIGHT: 'compute:candy:todayLight',
    COMPUTE_CANDY_DEEP: 'compute:candy:deepVerify',
    COMPUTE_TOWER_SIM: 'compute:tower:simulate',
    COMPUTE_TOWER_CANDY: 'compute:tower:lowestCandy',
    COMPUTE_CULTIVATION: 'compute:cultivation:rankings',
    COMPUTE_CULTIVATION_GUIDE: 'compute:cultivation:guide',
    COMPUTE_BOSS_ROI: 'compute:boss:marginalRoi',
    COMPUTE_TASTE_SNIPE: 'compute:pokeblock:tasteSnipe',
    COMPUTE_FORECAST: 'compute:forecast:overview',
    COMPUTE_NPC_TRADES: 'compute:trade:npcForecast',
    COMPUTE_SLOT_LOOKAHEAD: 'compute:casino:slotLookahead',
    COMPUTE_FIXED_ROLL_BADGES: 'compute:rng:fixedRollBadges',
    COMPUTE_SNIPE_PLAN: 'compute:snipe:plan',
    COMPUTE_SMART_CANDY: 'compute:candyLine:floating',
    COMPUTE_GIANT_CARRY: 'compute:giant:carry',
    SELF_DIAGNOSTIC: 'compute:system:selfDiagnostic',

    // Cache & Worker lifecycle
    CACHE_GET: 'cache:get',
    CACHE_INVALIDATE: 'cache:invalidate',
    WORKER_PING: 'worker:ping',
    WORKER_STATUS: 'worker:status',
    WORKER_CANCEL: 'worker:cancel',
    OFFSCREEN_FORWARD: 'offscreen:forward',

    // UI Shell & Single-Owner Panel Routing
    UI_OPEN_PANEL: 'ui:panel:open',
    UI_CLOSE_PANEL: 'ui:panel:close',
    UI_OPEN_LEGACY: 'ui:legacy:open',
    UI_CLOSE_LEGACY: 'ui:legacy:close',
    UI_HUD_TOGGLE: 'ui:hud:toggle'
  });

  const ACTION_VALUES = new Set(Object.values(ACTIONS));

  const SNIPE_MODES = Object.freeze({
    FULL_AUTO: 'auto',     // 全自动模式：窗口到达后优先级高于手动预约
    DEFAULT: 'default'     // 默认模式：严格遵循用户手动预约
  });

  const GRADUATION_TABS = Object.freeze(['underground', 'pokeblock', 'candy']);
  const CULTIVATION_TABS = Object.freeze(['underground', 'pokeblock', 'candy', 'tower']);

  let seq = 0;

  function nextRequestId(prefix = 'req') {
    seq = (seq + 1) >>> 0;
    return `${prefix}_${Date.now().toString(36)}_${seq.toString(36)}`;
  }

  function isKnownAction(action) {
    return typeof action === 'string' && ACTION_VALUES.has(action);
  }

  function createRequest(action, payload = {}, meta = {}) {
    if (!isKnownAction(action)) {
      throw new TypeError(`[PCP_ACTIONS] Unknown action: ${String(action)}`);
    }
    return {
      protocol: PROTOCOL,
      version: VERSION,
      kind: 'request',
      id: meta.id || nextRequestId(),
      action,
      payload: payload && typeof payload === 'object' ? payload : {},
      sentAt: meta.sentAt || Date.now()
    };
  }

  function createResponse(requestOrId, result, meta = {}) {
    const id = typeof requestOrId === 'object' && requestOrId ? requestOrId.id : String(requestOrId || '');
    const action = typeof requestOrId === 'object' && requestOrId ? requestOrId.action : (meta.action || null);
    return {
      protocol: PROTOCOL,
      version: VERSION,
      kind: 'response',
      ok: true,
      id,
      action,
      cached: !!meta.cached,
      cacheKey: meta.cacheKey || null,
      elapsedMs: Number.isFinite(meta.elapsedMs) ? meta.elapsedMs : null,
      result
    };
  }

  function createErrorResponse(requestOrId, error, meta = {}) {
    const id = typeof requestOrId === 'object' && requestOrId ? requestOrId.id : String(requestOrId || '');
    const action = typeof requestOrId === 'object' && requestOrId ? requestOrId.action : (meta.action || null);
    const message = error instanceof Error ? error.message : String(error || 'Unknown error');
    return {
      protocol: PROTOCOL,
      version: VERSION,
      kind: 'response',
      ok: false,
      id,
      action,
      error: {
        code: (error && error.code) || meta.code || 'ERR_EXECUTION',
        message
      }
    };
  }

  function createProgressEvent(requestOrId, progress = {}) {
    const id = typeof requestOrId === 'object' && requestOrId ? requestOrId.id : String(requestOrId || '');
    const action = typeof requestOrId === 'object' && requestOrId ? requestOrId.action : (progress.action || null);
    return {
      protocol: PROTOCOL,
      version: VERSION,
      kind: 'progress',
      id,
      action,
      completed: Number.isFinite(progress.completed) ? progress.completed : 0,
      total: Number.isFinite(progress.total) ? progress.total : 0,
      label: progress.label || '',
      partial: progress.partial || null
    };
  }

  function validateRequest(msg) {
    if (!msg || typeof msg !== 'object') {
      return { valid: false, reason: 'Message must be an object' };
    }
    if (msg.protocol !== PROTOCOL) {
      return { valid: false, reason: `Invalid protocol: ${String(msg.protocol)}` };
    }
    if (msg.kind !== 'request') {
      return { valid: false, reason: `Expected kind="request", got ${String(msg.kind)}` };
    }
    if (!msg.id || typeof msg.id !== 'string') {
      return { valid: false, reason: 'Missing string request id' };
    }
    if (!isKnownAction(msg.action)) {
      return { valid: false, reason: `Unknown action: ${String(msg.action)}` };
    }
    if (msg.payload !== undefined && (msg.payload === null || typeof msg.payload !== 'object')) {
      return { valid: false, reason: 'Payload must be an object' };
    }
    return { valid: true, reason: '' };
  }

  return Object.freeze({
    PROTOCOL,
    VERSION,
    ACTIONS,
    SNIPE_MODES,
    GRADUATION_TABS,
    CULTIVATION_TABS,
    nextRequestId,
    isKnownAction,
    createRequest,
    createResponse,
    createErrorResponse,
    createProgressEvent,
    validateRequest
  });
});
