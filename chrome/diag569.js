/* Poke'Catch Planner 5.0 · Zero-Privacy One-Click Diagnostic Exporter (diag569)
 * Ring-buffer telemetry + Long Task observer with strict recursive PII scrubbing.
 * Never exports seeds, trainer IDs, raw saves, friend UIDs/names, tokens or local paths. */
(function (G) {
  'use strict';

  const MAX_EVENTS = 80;
  const events = [];
  const perfStats = { longTasks: 0, maxLongTaskMs: 0, workerCalls: 0, maxWorkerMs: 0 };
  let observerStarted = false;

  const SENSITIVE_KEY = /seed|trainer|uid|save|token|secret|password|auth|cookie|bearer|email|friend|nick|owner|chat|private|raw|account/i;
  const SENSITIVE_VAL = /(?:f:[a-z0-9_-]+:[a-z0-9_-]+|gachamon-save|[A-Za-z]:\\Users\\|\/Users\/|\/home\/|@gmail\.com|@outlook\.com|@qq\.com|eyJ[A-Za-z0-9_-]{12,}|[a-f0-9]{40,})/i;

  function sanitizeValue(val, depth = 0) {
    if (depth > 5) return '[depth]';
    if (val === null || val === undefined) return val;
    const t = typeof val;
    if (t === 'number') return Number.isFinite(val) ? Math.round(val * 100) / 100 : null;
    if (t === 'boolean') return val;
    if (t === 'string') {
      const s = val.slice(0, 160);
      return SENSITIVE_VAL.test(s) ? '[redacted]' : s;
    }
    if (Array.isArray(val)) return val.slice(0, 20).map(x => sanitizeValue(x, depth + 1));
    if (t === 'object') {
      const out = {};
      let n = 0;
      for (const [k, v] of Object.entries(val)) {
        if (n++ >= 24) break;
        if (SENSITIVE_KEY.test(k)) continue;
        out[k] = sanitizeValue(v, depth + 1);
      }
      return out;
    }
    return undefined;
  }

  function startObserver() {
    if (observerStarted || typeof G.PerformanceObserver !== 'function') return;
    observerStarted = true;
    try {
      const obs = new G.PerformanceObserver(list => {
        for (const e of list.getEntries()) {
          if (e.duration >= 25) {
            perfStats.longTasks++;
            if (e.duration > perfStats.maxLongTaskMs) perfStats.maxLongTaskMs = Math.round(e.duration);
          }
        }
      });
      obs.observe({ entryTypes: ['longtask'] });
    } catch (_) {}
  }

  function record(mod, code, ms = 0, meta = null) {
    if (events.length >= MAX_EVENTS) events.shift();
    const dur = Number.isFinite(+ms) ? Math.round(+ms) : 0;
    if (mod === 'worker' && dur > 0) {
      perfStats.workerCalls++;
      if (dur > perfStats.maxWorkerMs) perfStats.maxWorkerMs = dur;
    }
    events.push({
      t: Math.floor(Date.now() / 1000),
      m: String(mod || 'app').slice(0, 20),
      c: String(code || '').slice(0, 48),
      ms: dur,
      ...(meta ? { d: sanitizeValue(meta, 0) } : {})
    });
  }

  function exportBundle(info = {}) {
    startObserver();
    const nav = G.navigator || {};
    const ua = String(nav.userAgent || '');
    const env = {
      mobile: /Android|Mobile|iPhone|iPad/i.test(ua),
      firefox: /Firefox|Gecko\//.test(ua),
      chromium: /Chrome|Chromium|Edg/.test(ua),
      viewport: typeof G.innerWidth === 'number' ? G.innerWidth + 'x' + G.innerHeight : 'headless',
      online: nav.onLine !== false
    };
    const bundle = {
      schema: '5.0.0-diag569',
      exportedAt: new Date().toISOString(),
      privacy: 'zero-pii-scrubbed',
      version: String(info.version || G.PCP_VERSION || '5.0.0'),
      modules: {
        combatCore: G.PCPCombatCore569?.VERSION || null,
        actionGuard: G.PCPActionGuard569?.VERSION || null,
        plannerStore: G.PCPStore569?.VERSION || null
      },
      env,
      perf: { ...perfStats },
      audit: info.audit ? sanitizeValue(info.audit, 0) : null,
      extra: info.extra ? sanitizeValue(info.extra, 0) : null,
      events: events.slice(-MAX_EVENTS)
    };
    return bundle;
  }

  function clear() {
    events.length = 0;
    perfStats.longTasks = 0;
    perfStats.maxLongTaskMs = 0;
    perfStats.workerCalls = 0;
    perfStats.maxWorkerMs = 0;
  }

  startObserver();

  const api = Object.freeze({
    VERSION: '5.0.0-diag569',
    record,
    sanitize: sanitizeValue,
    exportBundle,
    clear,
    stats: () => ({ ...perfStats, buffered: events.length })
  });

  G.PCPDiag569 = api;
  if (typeof module === 'object' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : self);
