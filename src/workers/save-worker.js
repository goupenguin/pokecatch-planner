/**
 * Poke'Catch Planner v4.0.0 — Dedicated Read-Only Save Parser Worker
 * Offloads JSON parsing, SaveWire fmt:2 unpacking, and domain fingerprinting from the game main thread.
 */
'use strict';

if (typeof importScripts === 'function' && typeof globalThis.PCP_SAVE_SLIM === 'undefined') {
  const base = self.__PCP_BASE || '../';
  importScripts(
    base + 'bridge/actions.js',
    base + 'core/rng.js',
    base + 'core/save-slim.js',
    base + 'core/result-cache.js'
  );
}

(function (root) {
  const ACTIONS = root.PCP_ACTIONS;
  const SLIM = root.PCP_SAVE_SLIM;
  const CACHE = root.PCP_RESULT_CACHE;

  let lastRaw = null;
  let lastSnap = null;
  let lastSigs = null;

  function computeAllDomainSigs(snap) {
    return {
      candy: CACHE.domainFingerprint('candy', snap),
      pokeblock: CACHE.domainFingerprint('pokeblock', snap),
      underground: CACHE.domainFingerprint('underground', snap),
      raid: CACHE.domainFingerprint('raid', snap),
      tower: CACHE.domainFingerprint('tower', snap),
      candyLine: CACHE.domainFingerprint('candyLine', snap),
      snipe: CACHE.domainFingerprint('snipe', snap)
    };
  }

  function handleSaveMessage(msg) {
    if (!msg || typeof msg !== 'object') return null;
    if (msg.action === ACTIONS?.ACTIONS?.SAVE_PARSE || msg.type === 'save') {
      const raw = msg.payload?.raw ?? msg.raw;
      const meta = msg.payload?.meta ?? msg.meta ?? {};
      if (typeof raw === 'string' && raw === lastRaw && lastSnap) {
        return { snapshot: lastSnap, domainSigs: lastSigs, identical: true };
      }
      const snapshot = typeof raw === 'string' ? SLIM.slimFromRaw(raw, meta) : SLIM.slimSave(raw, meta);
      const domainSigs = computeAllDomainSigs(snapshot);
      if (typeof raw === 'string') lastRaw = raw;
      lastSnap = snapshot;
      lastSigs = domainSigs;
      return { snapshot, domainSigs, identical: false };
    }
    return null;
  }

  if (typeof self !== 'undefined' && typeof self.postMessage === 'function' && typeof window === 'undefined') {
    self.onmessage = (e) => {
      const msg = e.data;
      try {
        const res = handleSaveMessage(msg);
        if (msg?.protocol === ACTIONS?.PROTOCOL) {
          self.postMessage(ACTIONS.createResponse(msg, res));
        } else {
          self.postMessage({ type: 'result', id: msg?.id, ...res });
        }
      } catch (err) {
        if (msg?.protocol === ACTIONS?.PROTOCOL) {
          self.postMessage(ACTIONS.createErrorResponse(msg, err));
        } else {
          self.postMessage({ type: 'error', id: msg?.id, message: String(err?.message || err) });
        }
      }
    };
  }

  if (typeof module === 'object' && module.exports) {
    module.exports = { handleSaveMessage, computeAllDomainSigs };
  }
  root.PCP_SAVE_WORKER = { handleSaveMessage, computeAllDomainSigs };
})(typeof globalThis !== 'undefined' ? globalThis : this);
