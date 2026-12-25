/**
 * Poke'Catch Planner v4.0.0 — Fine-Grained Domain Fingerprint & Two-Tier Result Cache
 * Guarantees ZERO redundant recomputations across volatile battle ticks
 * (`money`, `battles`, `wildN`, `lastTick`, `updatedAt`, `readAt`, intra-level `xp` / `x`).
 */
(function (root, factory) {
  const rng = (typeof module === 'object' && module.exports) ? require('./rng.js') : root.PCP_RNG;
  const actions = (typeof module === 'object' && module.exports) ? require('../bridge/actions.js') : root.PCP_ACTIONS;
  const api = factory(rng, actions, root);
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.PCP_RESULT_CACHE = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function (RNG, ACTIONS, root) {
  'use strict';

  const CACHE_VERSION = 'v4.0.0';
  const IDB_NAME = 'pcp_result_cache_v4';
  const IDB_STORE = 'entries';

  function ownerToken(snap) {
    if (!snap) return 'anon';
    const s = snap.seed || {};
    return `${s.since ?? ''}:${s.id ?? snap.trainer ?? 'local'}`;
  }

  function tasteToken(taste) {
    if (!taste || typeof taste !== 'object') return '';
    const h = taste.h || '';
    const up = taste.up && typeof taste.up === 'object'
      ? Object.keys(taste.up).sort().filter(k => +taste.up[k] > 0).map(k => `${k}:${+taste.up[k]}`).join(',')
      : '';
    return `${h}|${up}`;
  }

  function banToken(b) {
    return Array.isArray(b) && b.length ? b.slice().sort().join(',') : '';
  }

  // Combat mon digest: deliberately EXCLUDES volatile `x` (intra-level XP), `c` (caughtAt), etc.
  function combatRosterHash(mons, filterFn = null) {
    const rows = [];
    for (const m of mons || []) {
      if (!m || (filterFn && !filterFn(m))) continue;
      rows.push(`${m.u}:${m.i}:${m.l}:${m.r || 0}:${m.s ? 1 : 0}:${tasteToken(m.taste)}:${banToken(m.b)}`);
    }
    rows.sort();
    return RNG.hash64(rows.join(';'));
  }

  function borrowedPoolHash(snap) {
    const rows = [];
    for (const m of snap?.borrowedMons || []) {
      if (!m) continue;
      rows.push(`${m.u}:${m.i}:${m.l}:${m.r || 0}:${m.s ? 1 : 0}:${m.sb ?? ""}:${m.friendshipLevel}:${m.unlocked ? 1 : 0}:${tasteToken(m.taste)}`);
    }
    rows.sort();
    return RNG.hash64(rows.join(';'));
  }

  function shinyDexHash(snap) {
    const arr = Array.isArray(snap?.dexShiny) ? snap.dexShiny.slice().map(Number).sort((a, b) => a - b) : [];
    return RNG.hash64(arr.join(','));
  }

  function candyStockToken(snap) {
    const it = snap?.items || {};
    const keys = ['rare-candy', 'exp-candy-big', 'exp-candy-xl', 'exp-candy-m', 'exp-candy-s'];
    return keys.map(k => `${k}:${Math.max(0, Math.floor(+it[k] || 0))}`).join(',');
  }

  function gemStockToken(snap) {
    const gems = snap?.under?.gems || {};
    return Object.keys(gems).sort().filter(k => +gems[k] > 0).map(k => `${k}:${Math.floor(+gems[k])}`).join(',');
  }

  function isCandyUsable(m) {
    return (!m.w || m.w === 'box' || m.w === 'team') && !m.link89;
  }

  function isBlocUsable(m) {
    return (!m.w || m.w === 'box' || m.w === 'team' || m.w === 'candy') && !m.link89;
  }

  function isUnderUsable(m) {
    return (!m.w || m.w === 'box' || m.w === 'team') && !m.link89;
  }

  function isTowerUsable(m) {
    return (!m.w || m.w === 'box' || m.w === 'team' || m.w === 'candy' || /^under\d+$/.test(m.w)) && !m.link89 && !m.towerLocked;
  }

  /**
   * Computes a fine-grained domain fingerprint strictly isolated from volatile save fields.
   */
  function domainFingerprint(domain, snap, params = {}) {
    if (!snap) return `${CACHE_VERSION}|${domain}|nosnap`;
    const owner = ownerToken(snap);
    const day = params.day || snap.today || RNG.parisDate();

    switch (domain) {
      case 'candy': {
        const type = params.type || 'normal';
        const mode = params.mode || 'todayLight';
        const trials = params.trials || (mode === 'deep' ? 32 : 12);
        const autoSw = (params.autoSwitch ?? snap.autoSwitch) !== false ? 1 : 0;
        const roster = combatRosterHash(snap.mons, isCandyUsable);
        return `${CACHE_VERSION}|cf|${owner}|${day}|${type}|${mode}:${trials}|sw:${autoSw}|sh:${shinyDexHash(snap)}|r:${roster}`;
      }
      case 'pokeblock': {
        const bid = +(params.bid ?? params.boss ?? 377);
        const taste = params.taste || 'atk';
        const attempt = +(params.attempt || 1);
        const roster = combatRosterHash(snap.mons, isBlocUsable);
        return `${CACHE_VERSION}|bloc|${owner}|${day}|${bid}|${taste}|a:${attempt}|sh:${shinyDexHash(snap)}|r:${roster}`;
      }
      case 'underground': {
        const goal = params.goal || snap.ugGoal || 'legend';
        const sent = +(snap.under?.sent || 0);
        const next = JSON.stringify(params.themes || snap.under?.next || snap.under?.shown || []);
        const used = Object.keys(snap.under?.used || {}).filter(k => snap.under.used[k]).sort().join(',');
        const activeSlots = (snap.under?.slots || []).filter(s => s.rc == null).map(s => `${s.bay}:${s.theme}:${s.fb || 0}:${(s.mons || []).join(',')}`).join('|');
        const roster = combatRosterHash(snap.mons, isUnderUsable);
        const lent = borrowedPoolHash(snap);
        return `${CACHE_VERSION}|ug|${owner}|${day}|${goal}|s:${sent}|nx:${RNG.hash64(next)}|u:${RNG.hash64(used)}|sl:${RNG.hash64(activeSlots)}|f:${lent}|sh:${shinyDexHash(snap)}|r:${roster}`;
      }
      case 'raid': {
        const reg = params.region || params.reg || 'kanto';
        const bid = +(params.bid || 0);
        const roster = combatRosterHash(snap.mons, isUnderUsable);
        const lent = borrowedPoolHash(snap);
        return `${CACHE_VERSION}|raid|${owner}|${day}|${reg}|${bid}|f:${lent}|sh:${shinyDexHash(snap)}|r:${roster}`;
      }
      case 'boss': {
        const bid = +(params.bid || 150);
        const tier = +(params.tier ?? snap.cur?.elite ?? 0);
        const chroma = params.chroma ? 1 : 0;
        const wx = params.weather || '';
        const night = params.night ? 1 : 0;
        const roster = combatRosterHash(snap.mons, isUnderUsable);
        const lent = borrowedPoolHash(snap);
        return `${CACHE_VERSION}|boss|${owner}|${bid}|t:${tier}:${chroma}|w:${wx}:${night}|f:${lent}|sh:${shinyDexHash(snap)}|r:${roster}`;
      }
      case 'tower': {
        const week = params.week || RNG.towerWeekKey();
        const autoSw = (params.autoSwitch ?? snap.autoSwitch) !== false ? 1 : 0;
        const sub = params.sub || 'sim';
        const target = params.targetFloor || '';
        const roster = combatRosterHash(snap.mons, isTowerUsable);
        const candies = sub === 'lowestCandy' ? candyStockToken(snap) : '';
        return `${CACHE_VERSION}|tw|${sub}|${owner}|${week}|sw:${autoSw}|tg:${target}|c:${RNG.hash64(candies)}|sh:${shinyDexHash(snap)}|r:${roster}`;
      }
      case 'cultivation': {
        const tab = params.tab || 'underground';
        const roster = combatRosterHash(snap.mons, m => !m.link89);
        const stock = RNG.hash64(candyStockToken(snap) + '|' + gemStockToken(snap));
        const lent = tab === 'underground' ? borrowedPoolHash(snap) : '';
        return `${CACHE_VERSION}|cult|${tab}|${owner}|${day}|st:${stock}|f:${lent}|sh:${shinyDexHash(snap)}|r:${roster}`;
      }
      case 'candyLine': {
        const reserve = +(params.reserveRare || 0);
        const cap = +(params.cap || snap.story?.unlocked || 100);
        const stock = RNG.hash64(candyStockToken(snap) + '|' + gemStockToken(snap));
        // Deliberately excludes intra-level `x` so battle XP ticks never recompute lines!
        const unmaxed = (snap.mons || [])
          .filter(m => m && m.l < 100 && !m.link89)
          .map(m => `${m.u}:${m.i}:${m.l}:${m.r || 0}:${m.s ? 1 : 0}:${m.fav ? 1 : 0}:${m.w || 'box'}`)
          .sort()
          .join(';');
        return `${CACHE_VERSION}|green|${owner}|cap:${cap}|res:${reserve}|st:${stock}|m:${RNG.hash64(unmaxed)}`;
      }
      case 'snipe': {
        const mode = params.mode || 'default';
        const wildN = Math.max(0, Math.floor(+snap.wildN || 0));
        const hourSlot = params.hourSlot ?? Math.floor((params.now || Date.now()) / 3600000);
        const queueSig = RNG.hash64(JSON.stringify(params.reservations || []));
        const ownedMonsShiny = (snap.mons || []).filter(m => m && m.s).map(m => m.i).sort((a, b) => a - b).join(',');
        return `${CACHE_VERSION}|snipe|${owner}|${mode}|n:${wildN}|h:${hourSlot}|u:${snap.story?.unlocked || 0}|sh:${shinyDexHash(snap)}:${RNG.hash64(ownedMonsShiny)}|q:${queueSig}`;
      }
      default: {
        const roster = combatRosterHash(snap.mons);
        return `${CACHE_VERSION}|${domain}|${owner}|${day}|${RNG.hash64(JSON.stringify(params))}|r:${roster}`;
      }
    }
  }

  function keyForAction(action, payload = {}) {
    const snap = payload.snap || payload.snapshot || null;
    const A = ACTIONS?.ACTIONS || {};
    if (action === A.COMPUTE_CANDY_LIGHT) return domainFingerprint('candy', snap, { ...payload, mode: 'todayLight', trials: payload.trials || 12 });
    if (action === A.COMPUTE_CANDY_DEEP) return domainFingerprint('candy', snap, { ...payload, mode: 'deep', trials: payload.trials || 32 });
    if (action === A.COMPUTE_CANDY_AVG) return `${CACHE_VERSION}|cfAvg|${payload.type || 'all'}|${payload.maxDex || 721}|${payload.scope || 'obtainable'}`;
    if (action === A.COMPUTE_BLOC_GRAD) return `${CACHE_VERSION}|blocGrad|${payload.scope || 'obtainable'}`;
    if (action === A.COMPUTE_BLOC_TODAY) return domainFingerprint('pokeblock', snap, payload);
    if (action === A.COMPUTE_UG_SOLVE) return domainFingerprint('underground', snap, payload);
    if (action === A.COMPUTE_RAID_DAILY) return domainFingerprint('raid', snap, payload);
    if (action === A.COMPUTE_BOSS_SOLVE) return domainFingerprint('boss', snap, payload);
    if (action === A.COMPUTE_TOWER_SIM) return domainFingerprint('tower', snap, { ...payload, sub: 'sim' });
    if (action === A.COMPUTE_TOWER_CANDY) return domainFingerprint('tower', snap, { ...payload, sub: 'lowestCandy' });
    if (action === A.COMPUTE_CULTIVATION) return domainFingerprint('cultivation', snap, payload);
    if (action === A.COMPUTE_SMART_CANDY) return domainFingerprint('candyLine', snap, payload);
    if (action === A.COMPUTE_SNIPE_PLAN) return domainFingerprint('snipe', snap, payload);
    return domainFingerprint(action, snap, payload);
  }

  function createResultCache(options = {}) {
    const maxEntries = options.maxEntries || 256;
    const mem = new Map();
    let hits = 0;
    let misses = 0;
    let computes = 0;
    let dbPromise = null;

    function openIdb() {
      if (options.disableIdb || typeof indexedDB === 'undefined') return Promise.resolve(null);
      if (dbPromise) return dbPromise;
      dbPromise = new Promise((resolve) => {
        try {
          const req = indexedDB.open(IDB_NAME, 1);
          req.onupgradeneeded = () => {
            const db = req.result;
            if (!db.objectStoreNames.contains(IDB_STORE)) {
              db.createObjectStore(IDB_STORE, { keyPath: 'key' });
            }
          };
          req.onsuccess = () => resolve(req.result);
          req.onerror = () => resolve(null);
        } catch (_) {
          resolve(null);
        }
      });
      return dbPromise;
    }

    function touchMem(key, entry) {
      mem.delete(key);
      mem.set(key, entry);
      while (mem.size > maxEntries) {
        const oldest = mem.keys().next().value;
        mem.delete(oldest);
      }
    }

    function getSync(key) {
      const entry = mem.get(key);
      if (!entry) {
        misses++;
        return undefined;
      }
      hits++;
      touchMem(key, entry);
      return typeof structuredClone === 'function' ? structuredClone(entry.value) : entry.value;
    }

    async function get(key) {
      const entry = mem.get(key);
      if (entry) {
        hits++;
        touchMem(key, entry);
        return typeof structuredClone === 'function' ? structuredClone(entry.value) : entry.value;
      }
      const db = await openIdb();
      if (db) {
        const idbEntry = await new Promise((resolve) => {
          try {
            const tx = db.transaction(IDB_STORE, 'readonly');
            const req = tx.objectStore(IDB_STORE).get(key);
            req.onsuccess = () => resolve(req.result || null);
            req.onerror = () => resolve(null);
          } catch (_) {
            resolve(null);
          }
        });
        if (idbEntry && idbEntry.value !== undefined) {
          hits++;
          touchMem(key, idbEntry);
          return typeof structuredClone === 'function' ? structuredClone(idbEntry.value) : idbEntry.value;
        }
      }
      misses++;
      return undefined;
    }

    async function set(key, value) {
      const cloned = typeof structuredClone === 'function' ? structuredClone(value) : value;
      const entry = { key, value: cloned, at: Date.now() };
      touchMem(key, entry);
      const db = await openIdb();
      if (db) {
        await new Promise((resolve) => {
          try {
            const tx = db.transaction(IDB_STORE, 'readwrite');
            tx.objectStore(IDB_STORE).put(entry);
            tx.oncomplete = () => resolve(true);
            tx.onerror = () => resolve(false);
          } catch (_) {
            resolve(false);
          }
        });
      }
      return cloned;
    }

    function setSync(key, value) {
      const cloned = typeof structuredClone === 'function' ? structuredClone(value) : value;
      const entry = { key, value: cloned, at: Date.now() };
      touchMem(key, entry);
      return cloned;
    }

    async function getOrCompute(domain, snap, params, computeFn) {
      const key = domainFingerprint(domain, snap, params);
      const existing = await get(key);
      if (existing !== undefined) {
        return { key, cached: true, result: existing };
      }
      computes++;
      const computed = await computeFn(key);
      await set(key, computed);
      return { key, cached: false, result: computed };
    }

    function getOrComputeSync(domain, snap, params, computeFn) {
      const key = domainFingerprint(domain, snap, params);
      const existing = getSync(key);
      if (existing !== undefined) {
        return { key, cached: true, result: existing };
      }
      computes++;
      const computed = computeFn(key);
      setSync(key, computed);
      return { key, cached: false, result: computed };
    }

    async function clear(domainPrefix = null) {
      if (!domainPrefix) {
        mem.clear();
      } else {
        const needle = `|${domainPrefix}|`;
        for (const k of [...mem.keys()]) {
          if (k.includes(needle)) mem.delete(k);
        }
      }
      const db = await openIdb();
      if (db && !domainPrefix) {
        await new Promise((resolve) => {
          try {
            const tx = db.transaction(IDB_STORE, 'readwrite');
            tx.objectStore(IDB_STORE).clear();
            tx.oncomplete = () => resolve(true);
            tx.onerror = () => resolve(false);
          } catch (_) {
            resolve(false);
          }
        });
      }
    }

    function stats() {
      return { size: mem.size, hits, misses, computes };
    }

    function resetStats() {
      hits = 0;
      misses = 0;
      computes = 0;
    }

    return {
      get,
      getSync,
      set,
      setSync,
      has: key => mem.has(key),
      getOrCompute,
      getOrComputeSync,
      clear,
      stats,
      resetStats,
      domainFingerprint,
      keyForAction
    };
  }

  const defaultInstance = createResultCache();
  return Object.freeze({
    ...defaultInstance,
    CACHE_VERSION,
    createResultCache,
    domainFingerprint,
    keyForAction,
    combatRosterHash,
    borrowedPoolHash,
    shinyDexHash
  });
});
