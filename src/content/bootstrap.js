/**
 * Poke'Catch Planner v4.0.0 — Single-Owner Read-Only Content Bootstrap
 * Strictly reads game localStorage (`gachamon-save-v1`) without writing or mutating game state.
 */
(function (root) {
  'use strict';

  if (root.__PCP_V4_BOOTSTRAPPED__) return;
  root.__PCP_V4_BOOTSTRAPPED__ = true;

  const SAVE_KEY = 'gachamon-save-v1';
  const ext = root.browser || root.chrome;
  const ACTIONS = root.PCP_ACTIONS;

  let lastRawSave = null;
  let latestSnapshot = null;

  function readRawGameSave() {
    try {
      return root.localStorage ? root.localStorage.getItem(SAVE_KEY) : null;
    } catch (_) {
      return null;
    }
  }

  function syncSnapshot() {
    const raw = readRawGameSave();
    if (!raw || raw === lastRawSave) return latestSnapshot;
    lastRawSave = raw;
    if (root.PCP_SAVE_SLIM?.slimFromRaw) {
      latestSnapshot = root.PCP_SAVE_SLIM.slimFromRaw(raw);
    }
    return latestSnapshot;
  }

  function requestCompute(action, payload = {}) {
    const req = ACTIONS.createRequest(action, payload);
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

  root.PCP_V4 = Object.freeze({
    version: '4.0.0',
    readRawGameSave,
    syncSnapshot,
    getSnapshot: () => latestSnapshot || syncSnapshot(),
    requestCompute
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
