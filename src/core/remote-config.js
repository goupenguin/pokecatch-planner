/**
 * Poke'Catch Planner v4.0.0 — MV3-Safe Lightweight Remote JSON Data/Config/Theme Hot-Update (`remote-config.js`)
 * Strictly fetches JSON data/theme overrides ONLY (`live.json` / `remote-config.json`),
 * validates plain-data schema, caches with TTL, and falls back cleanly to local bundled data.
 *
 * SECURITY & MV3 COMPLIANCE:
 *   - NEVER fetches, evaluates, or injects remote JavaScript (`eval`, `Function`, `<script>`).
 *   - Short timeout (3500ms) so offline or slow networks never stall UI or solvers.
 */
(function (root, factory) {
  const api = factory(root);
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.PCP_REMOTE_CONFIG = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function (root) {
  'use strict';

  const DEFAULT_REMOTE_URL = 'https://raw.githubusercontent.com/goupenguin/pokecatch-planner/main/src/data/live.json';
  const LS_CACHE_KEY = 'pcp_v4_remote_json_cache';
  const TTL_MS = 6 * 3600 * 1000; // 6 hours
  const TIMEOUT_MS = 3500;

  const ALLOWED_THEME_TOKENS = new Set([
    '--pcp-bg-base',
    '--pcp-bg-card',
    '--pcp-bg-elev',
    '--pcp-accent-emerald',
    '--pcp-accent-amber',
    '--pcp-accent-blue'
  ]);

  let currentStatus = {
    enabled: true,
    source: 'local_fallback',
    checkedAt: null,
    remoteVersion: null,
    overridesApplied: 0,
    error: null
  };

  function sanitizeRemoteJson(rawObj) {
    if (!rawObj || typeof rawObj !== 'object' || Array.isArray(rawObj)) {
      throw new Error('Remote config must be a JSON object');
    }
    // Reject any object carrying executable/script fields
    for (const forbidden of ['script', 'js', 'code', 'eval', 'html']) {
      if (forbidden in rawObj) {
        throw new Error(`Forbidden executable key in remote JSON: ${forbidden}`);
      }
    }

    const clean = {
      src: typeof rawObj.src === 'string' ? rawObj.src.slice(0, 120) : null,
      version: typeof rawObj.version === 'string' ? rawObj.version.slice(0, 32) : null,
      raids: Array.isArray(rawObj.raids)
        ? rawObj.raids
            .filter(r => r && Number.isInteger(+r.mega) && Number.isFinite(+r.power) && Number.isFinite(+r.hp))
            .map(r => ({
              key: String(r.key || '').slice(0, 40),
              mega: +r.mega,
              reg: String(r.reg || 'kanto').slice(0, 20),
              power: +r.power,
              hp: +r.hp,
              when: r.when ? String(r.when).slice(0, 20) : null
            }))
        : null,
      megaNext: rawObj.megaNext && typeof rawObj.megaNext === 'object'
        ? {
            week: String(rawObj.megaNext.week || '').slice(0, 16),
            foe: +rawObj.megaNext.foe || 0,
            zh: String(rawObj.megaNext.zh || '').slice(0, 40)
          }
        : null,
      themeTokens: {}
    };

    if (rawObj.themeTokens && typeof rawObj.themeTokens === 'object') {
      for (const [k, v] of Object.entries(rawObj.themeTokens)) {
        if (ALLOWED_THEME_TOKENS.has(k) && typeof v === 'string' && /^#[0-9a-fA-F]{3,8}$|^rgba?\([0-9.,\s%]+\)$/.test(v.trim())) {
          clean.themeTokens[k] = v.trim();
        }
      }
    }

    return clean;
  }

  function readCached() {
    try {
      const raw = root.localStorage?.getItem(LS_CACHE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || !parsed.data || !parsed.fetchedAt) return null;
      return parsed;
    } catch (_) {
      return null;
    }
  }

  function writeCached(data) {
    try {
      root.localStorage?.setItem(LS_CACHE_KEY, JSON.stringify({
        fetchedAt: Date.now(),
        data
      }));
    } catch (_) {}
  }

  async function refreshRemoteConfig(opts = {}) {
    const enabled = opts.enabled !== false;
    if (!enabled) {
      currentStatus = { ...currentStatus, enabled: false, source: 'disabled' };
      return { ok: true, status: currentStatus, data: null };
    }

    const cached = !opts.force ? readCached() : null;
    if (cached && Date.now() - cached.fetchedAt < (opts.ttlMs ?? TTL_MS)) {
      currentStatus = {
        enabled: true,
        source: 'cache',
        checkedAt: cached.fetchedAt,
        remoteVersion: cached.data.version || cached.data.src || 'cached',
        overridesApplied: (cached.data.raids?.length || 0) + Object.keys(cached.data.themeTokens || {}).length,
        error: null
      };
      return { ok: true, status: currentStatus, data: cached.data };
    }

    const fetchFn = opts.fetchFn || (typeof fetch === 'function' ? fetch : null);
    if (!fetchFn) {
      currentStatus = { ...currentStatus, source: 'local_fallback', checkedAt: Date.now(), error: 'fetch_unavailable' };
      return { ok: false, status: currentStatus, data: cached?.data || null };
    }

    const ctrl = typeof AbortController === 'function' ? new AbortController() : null;
    const timer = ctrl ? setTimeout(() => ctrl.abort(), opts.timeoutMs ?? TIMEOUT_MS) : null;

    try {
      const res = await fetchFn(opts.url || DEFAULT_REMOTE_URL, {
        method: 'GET',
        cache: 'no-store',
        ...(ctrl ? { signal: ctrl.signal } : {})
      });
      if (!res || !res.ok) {
        throw new Error(`HTTP ${res?.status || 0}`);
      }
      const json = await res.json();
      const clean = sanitizeRemoteJson(json);
      writeCached(clean);
      currentStatus = {
        enabled: true,
        source: 'remote_json',
        checkedAt: Date.now(),
        remoteVersion: clean.version || clean.src || 'live',
        overridesApplied: (clean.raids?.length || 0) + Object.keys(clean.themeTokens || {}).length,
        error: null
      };
      return { ok: true, status: currentStatus, data: clean };
    } catch (err) {
      currentStatus = {
        enabled: true,
        source: 'local_fallback',
        checkedAt: Date.now(),
        remoteVersion: cached?.data?.version || null,
        overridesApplied: 0,
        error: String(err?.message || err)
      };
      return { ok: false, status: currentStatus, data: cached?.data || null };
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  function applyThemeTokensToDocument(doc, cleanConfig) {
    if (!doc?.documentElement || !cleanConfig?.themeTokens) return 0;
    let count = 0;
    for (const [k, v] of Object.entries(cleanConfig.themeTokens)) {
      if (ALLOWED_THEME_TOKENS.has(k)) {
        doc.documentElement.style.setProperty(k, v);
        count++;
      }
    }
    return count;
  }

  function getStatus() {
    return { ...currentStatus };
  }

  return Object.freeze({
    DEFAULT_REMOTE_URL,
    ALLOWED_THEME_TOKENS,
    sanitizeRemoteJson,
    refreshRemoteConfig,
    applyThemeTokensToDocument,
    getStatus
  });
});
