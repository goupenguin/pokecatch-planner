/* Poke'Catch Planner 5.0 · Unified ActionGuard & PickerDriver (action-guard569)
 * Consolidates mutual-exclusion leases, wild-shiny/manual-takeover/account-switch guards,
 * VGrid scroll/filter reset helpers, Xray-safe friend memory reads and receipt verification. */
(function (G) {
  'use strict';

  const PRIORITY = Object.freeze({
    'wild-shiny': 100,
    'manual-takeover': 90,
    'account-switch': 85,
    'page-leave': 80,
    'ug-batch': 40,
    'boss-pick': 40,
    'candy-feed': 35,
    'casino-push': 30,
    'idle-precalc': 10
  });

  function createGuard(clock = () => Date.now()) {
    let active = null;
    let seq = 0;

    function isExpired(lease) {
      return !lease || clock() >= lease.until;
    }

    function acquire(kind, owner, ttlMs = 3000) {
      const now = clock();
      const prio = PRIORITY[kind] ?? 20;
      if (active && !isExpired(active)) {
        if (prio <= active.prio) return null;
        if (typeof active.onPreempt === 'function') {
          try { active.onPreempt(kind); } catch (_) {}
        }
      }
      const token = {
        id: ++seq,
        kind,
        owner: String(owner || ''),
        prio,
        since: now,
        until: now + Math.max(200, ttlMs | 0),
        aborted: false,
        reason: '',
        onPreempt: null
      };
      active = token;
      G.PCPDiag569?.record?.('guard', 'acquire:' + kind, 0);
      return token;
    }

    function renew(token, ttlMs = 3000) {
      if (!token || active !== token || token.aborted || isExpired(token)) return false;
      token.until = clock() + Math.max(200, ttlMs | 0);
      return true;
    }

    function isValid(token, owner) {
      if (!token || active !== token || token.aborted || isExpired(token)) return false;
      if (owner !== undefined && String(owner || '') !== token.owner) return false;
      return true;
    }

    function release(token) {
      if (token && active === token) {
        active = null;
        G.PCPDiag569?.record?.('guard', 'release:' + token.kind, clock() - token.since);
        return true;
      }
      return false;
    }

    function preempt(reason) {
      if (!active) return false;
      const prev = active;
      prev.aborted = true;
      prev.reason = String(reason || 'preempted');
      active = null;
      G.PCPDiag569?.record?.('guard', 'preempt:' + prev.reason, clock() - prev.since);
      if (typeof prev.onPreempt === 'function') {
        try { prev.onPreempt(prev.reason); } catch (_) {}
      }
      return true;
    }

    return Object.freeze({
      acquire,
      renew,
      isValid,
      release,
      preempt,
      current: () => (active && !isExpired(active) ? { kind: active.kind, owner: active.owner, id: active.id } : null)
    });
  }

  // Unified PickerDriver DOM & Xray helpers
  function resetVGridScroll(pk) {
    if (!pk) return false;
    let moved = false;
    for (const sel of ['.evt-pick', '#evt-pc', '#evt-lend']) {
      const el = pk.querySelector?.(sel);
      if (el && el.scrollTop) { el.scrollTop = 0; moved = true; }
    }
    return moved;
  }

  function clearPickerFilters(pk) {
    if (!pk) return false;
    let changed = false;
    const input = pk.querySelector?.('#evt-search,input[type="search"]');
    if (input && input.value) {
      input.value = '';
      input.dispatchEvent?.(new Event('input', { bubbles: true }));
      changed = true;
    }
    for (const sel of pk.querySelectorAll?.('select[data-filter],#evt-type-filter') || []) {
      if (sel.value && sel.value !== 'all') {
        sel.value = '';
        sel.dispatchEvent?.(new Event('change', { bubbles: true }));
        changed = true;
      }
    }
    return changed;
  }

  // Firefox Android Xray-safe read of Cloud.friends.list without mutating page objects.
  function readFriendListSafe(win) {
    try {
      const cloud = win?.wrappedJSObject?.Cloud || win?.Cloud;
      const raw = cloud?.friends?.list;
      if (!raw || typeof raw.length !== 'number') return null;
      return Array.from(raw);
    } catch (_) {
      return null;
    }
  }

  function verifyTeamReceipt(savedSlots, wantedSlots) {
    if (!Array.isArray(savedSlots) || !Array.isArray(wantedSlots)) return false;
    const a = savedSlots.filter(Boolean).map(String);
    const b = wantedSlots.filter(Boolean).map(String);
    if (a.length !== b.length) return false;
    for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
    return true;
  }

  const sharedGuard = createGuard();

  const api = Object.freeze({
    VERSION: '5.0.0-guard569',
    PRIORITY,
    createGuard,
    shared: sharedGuard,
    resetVGridScroll,
    clearPickerFilters,
    readFriendListSafe,
    verifyTeamReceipt
  });

  G.PCPActionGuard569 = api;
  if (typeof module === 'object' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : self);
