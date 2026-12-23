/**
 * Poke'Catch Planner v4.0.0 — Unified Background Service & Compute Broker
 * Supports both Chrome MV3 Service Worker (via `chrome.offscreen`) and Firefox MV2 Background Page.
 */
'use strict';

if (typeof importScripts === 'function' && typeof globalThis.PCP_ACTIONS === 'undefined') {
  importScripts(
    '/core/config.js',
    '/bridge/actions.js',
    '/core/rng.js',
    '/core/save-slim.js',
    '/core/result-cache.js',
    '/storage/vault.js',
    '/storage/drive-auto.js',
    '/storage/sync.js'
  );
}

(function (root) {
  const ext = root.browser || root.chrome;
  const ACTIONS = root.PCP_ACTIONS;
  const IDLE_RELEASE_MS = 90000;

  let directWorker = null;
  let idleTimer = null;
  let offscreenCreating = null;
  const directPending = new Map();

  function resetIdleTimer() {
    if (idleTimer) clearTimeout(idleTimer);
    idleTimer = setTimeout(releaseComputeHost, IDLE_RELEASE_MS);
  }

  async function releaseComputeHost() {
    idleTimer = null;
    if (directPending.size > 0) {
      resetIdleTimer();
      return;
    }
    if (directWorker) {
      try { directWorker.terminate(); } catch (_) {}
      directWorker = null;
    }
    if (ext?.offscreen?.closeDocument) {
      try { await ext.offscreen.closeDocument(); } catch (_) {}
    }
  }

  async function ensureOffscreenHost() {
    if (!ext?.offscreen?.createDocument) return false;
    if (ext.offscreen.hasDocument) {
      const exists = await ext.offscreen.hasDocument();
      if (exists) return true;
    }
    if (!offscreenCreating) {
      offscreenCreating = ext.offscreen.createDocument({
        url: 'workers/offscreen.html',
        reasons: ['WORKERS'],
        justification: 'Run deterministic v0.6.31 battle simulations in a Web Worker'
      }).catch((err) => {
        if (!/Only a single offscreen/i.test(String(err?.message || err))) throw err;
      }).finally(() => {
        offscreenCreating = null;
      });
    }
    await offscreenCreating;
    return true;
  }

  function ensureDirectWorker() {
    if (directWorker) return directWorker;
    if (typeof Worker !== 'function') return null;
    const url = ext?.runtime?.getURL ? ext.runtime.getURL('workers/sim-worker.js') : '../workers/sim-worker.js';
    directWorker = new Worker(url);
    directWorker.onmessage = (e) => {
      const msg = e.data;
      if (!msg || !msg.id) return;
      if (msg.kind === 'progress') return;
      const entry = directPending.get(msg.id);
      if (entry) {
        directPending.delete(msg.id);
        entry.resolve(msg);
      }
    };
    directWorker.onerror = (err) => {
      for (const [, entry] of directPending) {
        entry.resolve(ACTIONS.createErrorResponse(entry.req, err?.message || 'Worker error'));
      }
      directPending.clear();
      try { directWorker.terminate(); } catch (_) {}
      directWorker = null;
    };
    return directWorker;
  }

  async function dispatchToComputeWorker(req) {
    resetIdleTimer();
    const cache = root.PCP_RESULT_CACHE;
    const cacheKey = req.payload?.cacheKey || (cache ? cache.keyForAction(req.action, req.payload) : null);

    if (cache && cacheKey && !req.payload?.force) {
      const hit = await cache.get(cacheKey);
      if (hit !== undefined) {
        return ACTIONS.createResponse(req, hit, { cached: true, cacheKey, elapsedMs: 0 });
      }
    }

    let response;
    const w = ensureDirectWorker();
    if (w) {
      response = await new Promise((resolve) => {
        directPending.set(req.id, { req, resolve });
        w.postMessage(req);
      });
    } else if (await ensureOffscreenHost()) {
      response = await new Promise((resolve) => {
        ext.runtime.sendMessage({ target: 'pcp-offscreen', request: req }, (res) => {
          if (ext.runtime.lastError) {
            resolve(ACTIONS.createErrorResponse(req, ext.runtime.lastError.message));
          } else {
            resolve(res || ACTIONS.createErrorResponse(req, 'Empty offscreen response'));
          }
        });
      });
    } else {
      return ACTIONS.createErrorResponse(req, 'No Web Worker or Offscreen host available');
    }

    if (response?.ok && cache && cacheKey) {
      await cache.set(cacheKey, response.result);
      response.cacheKey = cacheKey;
    }
    resetIdleTimer();
    return response;
  }

  async function handleMessage(msg) {
    const check = ACTIONS.validateRequest(msg);
    if (!check.valid) {
      return ACTIONS.createErrorResponse(msg?.id || 'invalid', check.reason, { code: 'ERR_PROTOCOL' });
    }
    if (msg.action === ACTIONS.WORKER_PING) {
      return ACTIONS.createResponse(msg, { pong: true, version: ACTIONS.VERSION });
    }
    if (msg.action === ACTIONS.CACHE_INVALIDATE) {
      if (root.PCP_RESULT_CACHE) await root.PCP_RESULT_CACHE.clear(msg.payload?.domain);
      return ACTIONS.createResponse(msg, { cleared: true });
    }
    if (msg.action.startsWith('compute:')) {
      return dispatchToComputeWorker(msg);
    }
    return ACTIONS.createErrorResponse(msg, `Unhandled background action: ${msg.action}`, { code: 'ERR_UNHANDLED' });
  }

  if (ext?.runtime?.onMessage) {
    ext.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
      if (!msg || msg.protocol !== ACTIONS?.PROTOCOL || msg.target === 'pcp-offscreen') return false;
      handleMessage(msg).then(sendResponse).catch((err) => {
        sendResponse(ACTIONS.createErrorResponse(msg, err));
      });
      return true;
    });
  }

  root.PCP_BG_SERVICE = { handleMessage, dispatchToComputeWorker, releaseComputeHost };
})(typeof globalThis !== 'undefined' ? globalThis : this);
