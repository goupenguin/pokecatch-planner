/**
 * Poke'Catch Planner v4.0.0 — Strictly Local 3-Snapshot Auto-Backup Vault (`local-vault.js`)
 * Silently maintains the last 3 distinct local save snapshots per trainer profile in
 * `IndexedDB` (with `localStorage` metadata index fallback).
 *
 * STRICT SAFETY INVARIANTS:
 *   - 100% READ-ONLY with respect to game state: NEVER writes to `gachamon-save-v1`.
 *   - 100% LOCAL: ZERO network calls, ZERO cloud uploads.
 *   - Provides 1-click JSON copy / download / verified preview for user-initiated recovery.
 */
(function (root, factory) {
  const rng = (typeof module === 'object' && module.exports) ? require('../core/rng.js') : root.PCP_RNG;
  const api = factory(rng, root);
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.PCP_LOCAL_VAULT = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function (RNG, root) {
  'use strict';

  const MAX_SNAPSHOTS = 3;
  const MIN_INTERVAL_MS = 10 * 60 * 1000; // Auto-snapshot every >= 10 min on meaningful progress
  const IDB_NAME = 'pcp_local_vault_v4';
  const IDB_STORE = 'snapshots';
  const LS_INDEX_KEY = 'pcp_v4_vault_index';
  const LS_FALLBACK_PREFIX = 'pcp_v4_vault_slot_';

  const memoryStore = new Map();
  let dbPromise = null;

  function openVaultDb() {
    if (typeof indexedDB === 'undefined') return Promise.resolve(null);
    if (dbPromise) return dbPromise;
    dbPromise = new Promise((resolve) => {
      try {
        const req = indexedDB.open(IDB_NAME, 1);
        req.onupgradeneeded = () => {
          const db = req.result;
          if (!db.objectStoreNames.contains(IDB_STORE)) {
            db.createObjectStore(IDB_STORE, { keyPath: 'profileId' });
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

  async function sha256Hex(raw) {
    if (root?.crypto?.subtle && typeof TextEncoder !== 'undefined') {
      try {
        const buf = await root.crypto.subtle.digest('SHA-256', new TextEncoder().encode(raw));
        return Array.from(new Uint8Array(buf), b => b.toString(16).padStart(2, '0')).join('');
      } catch (_) {}
    }
    return `${RNG.hash64(raw)}_${raw.length.toString(16)}`;
  }

  function inspectRawSave(raw) {
    if (typeof raw !== 'string' || raw.length < 16 || raw.length > 20_000_000) {
      throw new Error('Invalid raw save size');
    }
    const parsed = JSON.parse(raw);
    const trainer = parsed?.trainer || {};
    const mons = parsed?.fmt === 2 ? parsed?.mz?.m : parsed?.mons;
    if (!Array.isArray(mons)) {
      throw new Error('Save missing Pokémon array');
    }
    const profileId = RNG.hash64(`${trainer.since ?? ''}:${trainer.id ?? trainer.name ?? 'local'}`);
    let shinyCount = 0;
    if (parsed?.dex && typeof parsed.dex === 'object') {
      for (const v of Object.values(parsed.dex)) {
        if (Array.isArray(v) ? v[3] : v?.shiny) shinyCount++;
      }
    }
    return {
      profileId,
      trainerName: String(trainer.name || '训练家').slice(0, 32),
      monCount: mons.length,
      shinyCount,
      battles: Math.max(0, Math.floor(+(parsed?.stats?.battles ?? parsed?.battles ?? 0))),
      money: Number.isFinite(+parsed?.money) ? +parsed.money : 0,
      bytes: raw.length
    };
  }

  async function readProfileRecord(profileId) {
    const db = await openVaultDb();
    if (db) {
      const rec = await new Promise((resolve) => {
        try {
          const tx = db.transaction(IDB_STORE, 'readonly');
          const req = tx.objectStore(IDB_STORE).get(profileId);
          req.onsuccess = () => resolve(req.result || null);
          req.onerror = () => resolve(null);
        } catch (_) {
          resolve(null);
        }
      });
      if (rec) return rec;
    }
    if (memoryStore.has(profileId)) return memoryStore.get(profileId);
    try {
      const fallback = root.localStorage?.getItem(LS_FALLBACK_PREFIX + profileId);
      if (fallback) return JSON.parse(fallback);
    } catch (_) {}
    return null;
  }

  async function writeProfileRecord(record) {
    memoryStore.set(record.profileId, record);
    const db = await openVaultDb();
    let persistedIdb = false;
    if (db) {
      persistedIdb = await new Promise((resolve) => {
        try {
          const tx = db.transaction(IDB_STORE, 'readwrite');
          tx.objectStore(IDB_STORE).put(record);
          tx.oncomplete = () => resolve(true);
          tx.onerror = () => resolve(false);
        } catch (_) {
          resolve(false);
        }
      });
    }
    // Lightweight index in localStorage so Settings renders snapshot timestamps immediately
    try {
      if (root.localStorage) {
        const metaIndex = {
          profileId: record.profileId,
          trainerName: record.trainerName,
          updatedAt: record.updatedAt,
          snapshots: record.snapshots.map(({ raw: _omit, ...meta }) => meta)
        };
        root.localStorage.setItem(LS_INDEX_KEY, JSON.stringify(metaIndex));
        if (!persistedIdb && JSON.stringify(record).length < 1_800_000) {
          root.localStorage.setItem(LS_FALLBACK_PREFIX + record.profileId, JSON.stringify(record));
        }
      }
    } catch (_) {}
    return record;
  }

  /**
   * Captures a new local snapshot if `force === true` or >= `MIN_INTERVAL_MS` elapsed with changed digest.
   * Keeps strictly the 3 newest distinct snapshots (`slot 1..3`).
   */
  async function maybeCaptureSnapshot(rawSave, opts = {}) {
    const info = inspectRawSave(rawSave);
    const digest = await sha256Hex(rawSave);
    const now = opts.now || Date.now();
    const existing = (await readProfileRecord(info.profileId)) || {
      profileId: info.profileId,
      trainerName: info.trainerName,
      updatedAt: 0,
      snapshots: []
    };

    const newest = existing.snapshots[0] || null;
    if (newest && newest.digest === digest) {
      return { captured: false, reason: 'identical_digest', profileId: info.profileId, snapshots: listMeta(existing) };
    }
    if (!opts.force && newest && now - newest.capturedAt < (opts.minIntervalMs ?? MIN_INTERVAL_MS)) {
      return { captured: false, reason: 'throttled', profileId: info.profileId, snapshots: listMeta(existing) };
    }

    const entry = {
      id: `snap_${now.toString(36)}_${digest.slice(0, 8)}`,
      capturedAt: now,
      digest,
      trainerName: info.trainerName,
      monCount: info.monCount,
      shinyCount: info.shinyCount,
      battles: info.battles,
      money: info.money,
      bytes: info.bytes,
      raw: rawSave
    };

    const filtered = existing.snapshots.filter(s => s && s.digest !== digest);
    const nextSnapshots = [entry, ...filtered].slice(0, MAX_SNAPSHOTS).map((s, idx) => ({
      ...s,
      slot: idx + 1
    }));

    const updated = {
      profileId: info.profileId,
      trainerName: info.trainerName,
      updatedAt: now,
      snapshots: nextSnapshots
    };

    await writeProfileRecord(updated);
    return { captured: true, reason: 'saved', profileId: info.profileId, snapshots: listMeta(updated) };
  }

  function listMeta(record) {
    if (!record || !Array.isArray(record.snapshots)) return [];
    return record.snapshots.map(({ raw: _raw, ...meta }) => meta);
  }

  async function listSnapshots(profileId = null) {
    let pid = profileId;
    if (!pid) {
      try {
        const idx = JSON.parse(root.localStorage?.getItem(LS_INDEX_KEY) || 'null');
        pid = idx?.profileId || null;
      } catch (_) {}
    }
    if (!pid && memoryStore.size > 0) {
      pid = [...memoryStore.keys()][0];
    }
    if (!pid) return [];
    const rec = await readProfileRecord(pid);
    return listMeta(rec);
  }

  /**
   * Verifies integrity (`sha256Hex(raw) === snapshot.digest`) and returns raw JSON for user clipboard/download restore.
   * NEVER writes directly into `gachamon-save-v1`.
   */
  async function exportVerifiedSnapshot(profileId, slotOrId = 1) {
    let pid = profileId;
    if (!pid && memoryStore.size > 0) pid = [...memoryStore.keys()][0];
    if (!pid) {
      try {
        pid = JSON.parse(root.localStorage?.getItem(LS_INDEX_KEY) || 'null')?.profileId || null;
      } catch (_) {}
    }
    if (!pid) throw new Error('未找到本地备份档案');
    const rec = await readProfileRecord(pid);
    if (!rec?.snapshots?.length) throw new Error('当前尚无本地快照');
    const snap = rec.snapshots.find(s => s.slot === +slotOrId || s.id === slotOrId) || rec.snapshots[0];
    const actualDigest = await sha256Hex(snap.raw);
    if (actualDigest !== snap.digest) {
      throw new Error('本地快照哈希校验不匹配，已拒绝导出');
    }
    inspectRawSave(snap.raw);
    return {
      verified: true,
      slot: snap.slot,
      id: snap.id,
      capturedAt: snap.capturedAt,
      digest: snap.digest,
      trainerName: snap.trainerName,
      monCount: snap.monCount,
      shinyCount: snap.shinyCount,
      bytes: snap.bytes,
      raw: snap.raw
    };
  }

  return Object.freeze({
    MAX_SNAPSHOTS,
    MIN_INTERVAL_MS,
    inspectRawSave,
    maybeCaptureSnapshot,
    listSnapshots,
    exportVerifiedSnapshot
  });
});
