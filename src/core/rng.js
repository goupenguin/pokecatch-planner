/**
 * Poke'Catch Planner v4.0.0 — Deterministic PRNG, Hashing, Timezone & Compact Number Utilities
 * Pure zero-DOM module usable in Node.js, Web Workers, Service Workers, and Content Scripts.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.PCP_RNG = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const CS_HASH_KEY = Object.freeze([24348, 41597, 15337, 49222]);

  function fnv1a(str) {
    const s = String(str ?? '');
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) {
      h = Math.imul(h ^ s.charCodeAt(i), 16777619);
    }
    return h >>> 0;
  }

  function hash64(str) {
    const s = String(str ?? '');
    let a = 0x811c9dc5;
    let b = 0x9e3779b1;
    for (let i = 0; i < s.length; i++) {
      const c = s.charCodeAt(i);
      a = Math.imul(a ^ c, 16777619);
      b = Math.imul(b ^ c, 2246822519);
    }
    b ^= a >>> 13;
    return (a >>> 0).toString(36) + '.' + (b >>> 0).toString(36);
  }

  function lcg16807(seed) {
    let r = (seed >>> 0) % 2147483647 || 1;
    return function () {
      r = (r * 16807) % 2147483647;
      return r / 2147483647;
    };
  }

  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // Official Poke'Catch fixedRoll exact deterministic hash PRNG
  function mkRoll(K, since, id) {
    if (!Array.isArray(K) || K.length < 4) return null;
    const seed = `${since ?? ''}:${id ?? ''}`;
    const prefixes = new Map();
    const imul = Math.imul;

    const fn = (f, n, i = 0) => {
      let p = prefixes.get(f);
      if (!p) {
        let y = 1779033703 ^ ((K[0] << 16) | K[1]);
        let l = 3144134277 ^ ((K[2] << 16) | K[3]);
        const prefix = `${seed}|${f}|`;
        for (let j = 0; j < prefix.length; j++) {
          const c = prefix.charCodeAt(j);
          y = imul(y ^ c, 2654435761);
          l = imul(l ^ c, 1597334677);
        }
        p = [y, l];
        prefixes.set(f, p);
      }
      let ye = p[0];
      let la = p[1];
      const suffix = `${n}|${i}`;
      for (let j = 0; j < suffix.length; j++) {
        const c = suffix.charCodeAt(j);
        ye = imul(ye ^ c, 2654435761);
        la = imul(la ^ c, 1597334677);
      }
      ye = imul(ye ^ (ye >>> 16), 2246822507) ^ imul(la ^ (la >>> 13), 3266489909);
      la = imul(la ^ (la >>> 16), 2246822507) ^ imul(ye ^ (ye >>> 13), 3266489909);
      return (4294967296 * (2097151 & la) + (ye >>> 0)) / 9007199254740992;
    };
    fn._seedTag = K.join(',') + '|' + seed;
    return fn;
  }

  function ugDice252(seed, seq, kind) {
    if (!seed || seed.id == null || seed.since == null || !Number.isSafeInteger(seq) || seq < 0 || !['plan', 'fight'].includes(kind)) {
      return null;
    }
    const r = mkRoll(CS_HASH_KEY, seed.since, seed.id);
    let [a, b, c, d] = [0, 1, 2, 3].map(j => Math.floor(r('away', 'under|' + seq + '|' + kind, j) * 4294967296) | 0);
    return function () {
      const n = (((a + b) | 0) + d) | 0;
      d = (d + 1) | 0;
      a = b ^ (b >>> 9);
      b = (c + (c << 3)) | 0;
      c = (((c << 21) | (c >>> 11)) + n) | 0;
      return (n >>> 0) / 4294967296;
    };
  }

  let parisFormatter = null;
  function parisDate(time = Date.now()) {
    parisFormatter ||= new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Europe/Paris',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    });
    const parts = Object.fromEntries(parisFormatter.formatToParts(time).map(p => [p.type, p.value]));
    return `${parts.year}-${parts.month}-${parts.day}`;
  }

  function towerWeekKey(time = Date.now()) {
    const d = new Date(time);
    d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
    return d.toISOString().slice(0, 10);
  }

  /**
   * Safely parses v0.6.31 compact display numbers ("16.3M", "250K", "1,25 B", "1 234 567").
   */
  function parseCompactNumber(input) {
    if (typeof input === 'number') return Number.isFinite(input) ? input : null;
    if (typeof input !== 'string') return null;
    const cleaned = input.trim().replace(/[\u00A0\u202F\s]/g, '');
    if (!cleaned) return null;
    const m = /^([+-]?\d+(?:[.,]\d+)?)\s*([kKmMbBtT]|万|亿)?$/.exec(cleaned);
    if (m) {
      let numStr = m[1];
      const suffix = (m[2] || '').toUpperCase();
      if (suffix) {
        numStr = numStr.replace(',', '.');
      } else if (/^\d{1,3}(,\d{3})+$/.test(numStr)) {
        numStr = numStr.replace(/,/g, '');
      } else {
        numStr = numStr.replace(',', '.');
      }
      const val = Number(numStr);
      if (!Number.isFinite(val)) return null;
      const mult = suffix === 'K' ? 1e3
        : suffix === 'M' ? 1e6
        : suffix === 'B' ? 1e9
        : suffix === 'T' ? 1e12
        : suffix === '万' ? 1e4
        : suffix === '亿' ? 1e8
        : 1;
      return val * mult;
    }
    const digitsOnly = cleaned.replace(/,/g, '');
    if (/^[+-]?\d+(\.\d+)?$/.test(digitsOnly)) {
      const val = Number(digitsOnly);
      return Number.isFinite(val) ? val : null;
    }
    return null;
  }

  return Object.freeze({
    CS_HASH_KEY,
    fnv1a,
    hash64,
    lcg16807,
    mulberry32,
    mkRoll,
    ugDice252,
    parisDate,
    towerWeekKey,
    parseCompactNumber
  });
});
