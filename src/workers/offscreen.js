/**
 * Poke'Catch Planner v4.0.0 — Chrome MV3 Offscreen Compute Host
 * Hosts the single resident `sim-worker.js` instance safely outside the 30s MV3 SW limit.
 */
(function (root) {
  'use strict';

  const ext = root.browser || root.chrome;
  const ACTIONS = root.PCP_ACTIONS;
  let worker = null;
  const pending = new Map();

  function ensureSimWorker() {
    if (worker) return worker;
    const url = ext?.runtime?.getURL ? ext.runtime.getURL('workers/sim-worker.js') : 'sim-worker.js';
    worker = new Worker(url);
    worker.onmessage = (event) => {
      const msg = event.data;
      if (!msg || !msg.id) return;
      if (msg.kind === 'progress') {
        try { ext?.runtime?.sendMessage?.(msg); } catch (_) {}
        return;
      }
      const entry = pending.get(msg.id);
      if (entry) {
        pending.delete(msg.id);
        entry.resolve(msg);
      }
    };
    worker.onerror = (err) => {
      for (const [, entry] of pending) {
        entry.resolve(ACTIONS.createErrorResponse(entry.req, err?.message || 'SimWorker crash'));
      }
      pending.clear();
      try { worker.terminate(); } catch (_) {}
      worker = null;
    };
    return worker;
  }

  if (ext?.runtime?.onMessage) {
    ext.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
      if (!msg || msg.target !== 'pcp-offscreen' || !msg.request) return false;
      const req = msg.request;
      try {
        const w = ensureSimWorker();
        pending.set(req.id, { req, resolve: sendResponse });
        w.postMessage(req);
        return true;
      } catch (err) {
        sendResponse(ACTIONS.createErrorResponse(req, err));
        return false;
      }
    });
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);
