/**
 * Poke'Catch Planner v4.0.0 — Read-Only Save Unpacker, Slimmer & v0.6.31 FriendLend Extractor
 * Single Source of Truth for save normalization across main thread, save-worker, and sim-worker.
 * Strictly read-only: NEVER mutates input objects or writes to game localStorage.
 */
(function (root, factory) {
  const rng = (typeof module === 'object' && module.exports)
    ? require('./rng.js')
    : root.PCP_RNG;
  const api = factory(rng);
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.PCP_SAVE_SLIM = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function (RNG) {
  'use strict';

  const FRIENDS_CONFIG = Object.freeze({
    LEVELS: Object.freeze([1, 15, 40, 80]),
    BONUS: Object.freeze([1.03, 1.06, 1.10, 1.15]),
    LOOT: Object.freeze([0.03, 0.06, 0.10, 0.15]),
    SHINY_EGG: 0.01,
    MAX_LEND: 3,
    GIFT_WEIGHTS: Object.freeze([
      { id: 'exp-candy-s', count: 3, weights: [45, 40, 30, 15, 5] },
      { id: 'exp-candy-m', count: 1, weights: [25, 27, 30, 30, 25] },
      { id: 'razz-or-pinap', count: [1, 2], weights: [25, 23, 20, 18, 15] },
      { id: 'nanab-or-golden-razz', count: 1, weights: [0, 2, 5, 10, 12] },
      { id: 'exp-candy-xl', count: 1, weights: [4, 6, 10, 17, 25] },
      { id: 'rare-candy', count: 1, weights: [1, 2, 5, 10, 18] }
    ])
  });

  const RAID_CONFIG = Object.freeze({
    LEVEL: 100,
    MINE: 2,
    ALLIES: 2,
    LENT: 4,
    LEGENDS: 1,
    MAX_MEGA: 1,
    BOTS: 6,
    BOT_LEVEL: Object.freeze([97, 100]),
    BOT_STATS: 1,
    BOT_RANK: Object.freeze([1, 3]),
    BOT_FIT: 4,
    CATCH: 0.01,
    PITY: 150,
    CATCH_LEVEL: 5
  });

  const REGION_RANGES = Object.freeze([
    { key: 'kanto', lo: 1, hi: 151, badge: 'Maître', chapter: 13 },
    { key: 'johto', lo: 152, hi: 251, badge: 'Maître Johto', chapter: 29 },
    { key: 'hoenn', lo: 252, hi: 386, badge: 'Maître Hoenn', chapter: 47 },
    { key: 'sinnoh', lo: 387, hi: 493, badge: 'Maître Sinnoh', chapter: 64 },
    { key: 'unova', lo: 494, hi: 649, badge: 'Maître Unys', chapter: 82 },
    { key: 'kalos', lo: 650, hi: 721, badge: 'Maître Kalos', chapter: 100 }
  ]);

  const LEGEND_BASES = new Set([
    144, 145, 146, 150, 151,
    243, 244, 245, 249, 250, 251,
    377, 378, 379, 380, 381, 382, 383, 384, 385, 386,
    480, 481, 482, 483, 484, 485, 486, 487, 488, 489, 490, 491, 492, 493, 494,
    638, 639, 640, 641, 642, 643, 644, 645, 646, 647, 648, 649,
    716, 717, 718, 719, 720, 721
  ]);

  const MEGA_IDS = new Set([
    70031, 70061, 70062, 70091, 70151, 70181, 70651, 70801, 70941, 71151,
    71271, 71301, 71421, 71501, 71502, 71811, 72081, 72121, 72141, 72291,
    72481, 72541, 72571, 72601, 72821, 73021, 73031, 73061, 73081, 73101,
    73191, 73231, 73341, 73541, 73591, 73621, 73731, 73761, 73801, 73811,
    73821, 73831, 73841, 74281, 74451, 74481, 74601, 74751, 75311, 77191
  ]);

  function baseOfId(id) {
    const n = +id || 0;
    if (MEGA_IDS.has(n)) return Math.floor((n - 70000) / 10);
    if (n >= 90000) return 25;
    if (n >= 10000) return Math.floor(n / 100);
    return n;
  }

  function isLegendId(id) {
    return LEGEND_BASES.has(baseOfId(id));
  }

  function isMegaId(id) {
    return MEGA_IDS.has(+id || 0);
  }

  function regionOfDexId(id) {
    const b = baseOfId(id);
    for (const r of REGION_RANGES) {
      if (b >= r.lo && b <= r.hi) return r.key;
    }
    return 'kanto';
  }

  function isCopyUid(uid) {
    return typeof uid === 'string' && uid.startsWith('f:');
  }

  function parseCopyUid(uid) {
    if (!isCopyUid(uid)) return null;
    const parts = uid.split(':');
    if (parts.length < 3) return null;
    return {
      friendUid: parts[1],
      origUid: parts.slice(2).join(':')
    };
  }

  function friendshipLevelOfPoints(points) {
    const pts = Math.max(0, +points || 0);
    let lv = 0;
    for (const t of FRIENDS_CONFIG.LEVELS) {
      if (pts >= t) lv++;
    }
    return lv; // 0..4
  }

  function raidStatMultOfLevel(level) {
    const lv = Math.max(0, Math.min(4, Math.floor(+level || 0)));
    return lv >= 1 ? FRIENDS_CONFIG.BONUS[lv - 1] : 1;
  }

  function ugLootBonusOfLevel(level) {
    const lv = Math.max(0, Math.min(4, Math.floor(+level || 0)));
    return lv >= 1 ? FRIENDS_CONFIG.LOOT[lv - 1] : 0;
  }

  function computeFriendshipPoints(friendObj, fl) {
    const fuid = String(friendObj?.uid ?? friendObj?.from ?? '');
    const serverPts = Math.max(0, +(friendObj?.pts ?? 0) || 0);
    const since = friendObj?.since;
    let localOut = 0;
    const fpEntry = fl?.fp?.[fuid];
    if (Array.isArray(fpEntry)) {
      if (since == null || fpEntry[1] == null || fpEntry[1] === since) {
        localOut = Math.max(0, +fpEntry[0] || 0);
      }
    } else if (Number.isFinite(+fpEntry)) {
      localOut = Math.max(0, +fpEntry);
    }
    let fpIn = 0;
    if (Array.isArray(friendObj?.fpIn)) {
      if (since == null || friendObj.fpIn[1] == null || friendObj.fpIn[1] === since) {
        fpIn = Math.max(0, +friendObj.fpIn[0] || 0);
      }
    } else if (Number.isFinite(+friendObj?.fpIn)) {
      fpIn = Math.max(0, +friendObj.fpIn);
    }
    return serverPts + localOut + fpIn;
  }

  function completedRegionsOfSave(S) {
    const badgesList = Array.isArray(S?.adv?.badges)
      ? S.adv.badges
      : Object.keys(S?.adv?.badges || {}).filter(k => S.adv.badges[k]);
    const badgeSet = new Set(badgesList);
    const unlocked = Math.max(0, +(S?.adv?.unlocked ?? S?.story?.unlocked ?? 0) || 0);
    const done = new Set();
    for (const r of REGION_RANGES) {
      if (badgeSet.has(r.badge) || unlocked > r.chapter) {
        done.add(r.key);
      }
    }
    return done;
  }

  // Exact SaveWire fmt:2 unpacker
  function unpackSave(y) {
    if (!y || typeof y !== 'object' || y.fmt !== 2 || !y.mz) return y;
    const k = y.mz;
    const r = Array.isArray(k.r) ? k.r : [];
    const w = Array.isArray(k.w) ? k.w : [];
    const o = { ...y };
    delete o.mz;
    delete o.fmt;
    const b36 = s => (typeof s === 'string' && /^[0-9a-z]{8}/.test(s) ? parseInt(s.slice(0, 8), 36) : NaN);
    o.mons = (k.m || []).map((a) => {
      if (!Array.isArray(a)) return a;
      const p = { shiny: false };
      if (a[0] != null) p.uid = a[0];
      if (a[1] != null) p.id = a[1];
      if (a[2] != null) p.level = a[2];
      if (a[3] != null) p.xp = a[3];
      if (a[4] != null) p.reg = r[a[4]];
      if (a[5] != null) p.where = w[a[5]];
      if (Number.isSafeInteger(a[6]) && Number.isSafeInteger(b36(a[0]))) p.caughtAt = b36(a[0]) + a[6];
      if (a[7] && typeof a[7] === 'object' && !Array.isArray(a[7])) Object.assign(p, a[7]);
      return p;
    });
    if (k.dx === 1 && y.dex && typeof y.dex === 'object') {
      o.dex = {};
      for (const id of Object.keys(y.dex)) {
        const a = y.dex[id];
        if (!Array.isArray(a)) {
          o.dex[id] = a;
          continue;
        }
        const d = {};
        if (Number.isSafeInteger(a[2]) && a[2] >= 0) {
          d.regs = {};
          for (let p = 0; p < r.length; p++) if (a[2] & (1 << p)) d.regs[r[p]] = 1;
        }
        if (a[0] != null) d.caught = a[0];
        if (a[1] != null) d.firstAt = a[1];
        if (a.length > 3 && a[3] !== null) d.shiny = a[3];
        if (a.length > 4 && a[4] !== null) d.n = a[4];
        o.dex[id] = d;
      }
    }
    return o;
  }

  function normalizeFriendLend(S, meta = {}) {
    const today = meta.todayParis || RNG.parisDate(meta.now || Date.now());
    const rawFl = S?.fl && typeof S.fl === 'object' ? S.fl : null;
    const sameDay = rawFl?.day === today;
    const fp = rawFl?.fp && typeof rawFl.fp === 'object' ? { ...rawFl.fp } : {};
    const steps = rawFl?.steps && typeof rawFl.steps === 'object' ? { ...rawFl.steps } : {};
    const rawCopies = rawFl?.copies && typeof rawFl.copies === 'object' ? rawFl.copies : {};
    const used = sameDay && rawFl?.used && typeof rawFl.used === 'object' ? { ...rawFl.used } : {};
    const under = sameDay && rawFl?.under && typeof rawFl.under === 'object' ? { ...rawFl.under } : {};
    const raid = sameDay ? (+rawFl?.raid ? 1 : 0) : 0;

    // Collect friend metadata from save S.friends / meta.friendsList / copies[].lent
    const rawFriendsList = Array.isArray(meta.friendsList)
      ? meta.friendsList
      : Array.isArray(S?.friends?.list)
      ? S.friends.list
      : Array.isArray(S?.friends)
      ? S.friends
      : [];

    const friendsByUid = new Map();
    for (const f of rawFriendsList) {
      if (!f || !f.uid) continue;
      if (f.status && f.status !== 'accepted') continue;
      const fuid = String(f.uid);
      const pts = computeFriendshipPoints(f, { fp });
      const level = friendshipLevelOfPoints(pts);
      friendsByUid.set(fuid, {
        uid: fuid,
        name: f.name || `Friend ${fuid}`,
        pts,
        since: f.since ?? null,
        level,
        statMult: raidStatMultOfLevel(level),
        lootBonus: ugLootBonusOfLevel(level),
        sprite: f.sprite || 'red',
        frame: f.frame || null,
        lend: Array.isArray(f.lend) ? f.lend.slice(0, FRIENDS_CONFIG.MAX_LEND) : []
      });
    }

    // Track copies currently away in Underground expeditions
    const awayUnderUids = new Set();
    for (const sl of S?.under?.slots || []) {
      if (!sl || sl.recalled != null || sl.claimed) continue;
      for (const m of sl.mons || []) {
        const u = typeof m === 'object' ? m?.uid : m;
        if (u) awayUnderUids.add(String(u));
      }
    }

    const doneRegions = completedRegionsOfSave(S);
    const copiesMap = new Map();
    const perFriendCount = new Map();

    function registerCopy(copyUid, monObj) {
      if (!isCopyUid(copyUid) || !monObj || !monObj.id) return;
      const id = +monObj.id;
      if (!(id > 0) || isLegendId(id)) return; // Legends are never lent in v0.6.31
      const parsed = parseCopyUid(copyUid);
      const fuid = String(monObj.lent?.from ?? parsed?.friendUid ?? '');
      if (!fuid) return;
      const currentCount = perFriendCount.get(fuid) || 0;
      if (currentCount >= FRIENDS_CONFIG.MAX_LEND && !copiesMap.has(copyUid)) return;

      let fMeta = friendsByUid.get(fuid);
      if (!fMeta) {
        const pts = computeFriendshipPoints({ uid: fuid, pts: monObj.lent?.pts ?? 0, since: monObj.lent?.since }, { fp });
        const level = Number.isInteger(monObj.lent?.level) && monObj.lent.level >= 0 && monObj.lent.level <= 4
          ? monObj.lent.level
          : friendshipLevelOfPoints(pts);
        fMeta = {
          uid: fuid,
          name: monObj.lent?.name || `Friend ${fuid}`,
          pts,
          since: null,
          level,
          statMult: raidStatMultOfLevel(level),
          lootBonus: ugLootBonusOfLevel(level),
          sprite: 'red',
          frame: null,
          lend: []
        };
        friendsByUid.set(fuid, fMeta);
      }

      const nativeRegion = regionOfDexId(id);
      const usedToday = !!used[copyUid];
      const awayUnder = awayUnderUids.has(copyUid);
      // If save explicitly specifies badges/story progress, check region completion; if minimal test fixture has no story/adv object, default unlocked unless marked
      const hasStoryInfo = !!(S?.adv || S?.story);
      const ownRegionLocked = hasStoryInfo ? !doneRegions.has(nativeRegion) : false;
      const lv = Math.max(1, Math.min(100, Math.floor(+monObj.level || +monObj.l || 1)));
      const rk = Math.max(0, Math.min(5, Math.floor(+(monObj.rank ?? monObj.r) || 0)));

      if (!copiesMap.has(copyUid)) perFriendCount.set(fuid, currentCount + 1);
      copiesMap.set(copyUid, {
        u: copyUid,
        uid: copyUid,
        i: id,
        id,
        l: lv,
        level: lv,
        x: 0,
        r: rk,
        rank: rk,
        s: !!(monObj.shiny || monObj.s) ? 1 : 0,
        shiny: !!(monObj.shiny || monObj.s),
        ...((monObj.shiny || monObj.s) && Number.isFinite(+monObj.sb) && +monObj.sb >= 0
          ? { sb: Math.min(20, Math.floor(+monObj.sb)) }
          : {}),
        taste: monObj.taste || null,
        b: Array.isArray(monObj.ban) ? monObj.ban.slice() : (Array.isArray(monObj.b) ? monObj.b.slice() : null),
        w: awayUnder ? 'under' : 'friend',
        borrowed: true,
        lent: {
          from: fuid,
          name: monObj.lent?.name || fMeta.name,
          u: monObj.lent?.u || parsed?.origUid || ''
        },
        friendUid: fuid,
        friendName: monObj.lent?.name || fMeta.name,
        friendshipPoints: fMeta.pts,
        friendshipLevel: fMeta.level,
        statMult: fMeta.statMult,
        lootBonus: fMeta.lootBonus,
        nativeRegion,
        usedToday,
        awayUnder,
        ownRegionLocked,
        lockReason: ownRegionLocked
          ? 'Région pas encore terminée'
          : usedToday
          ? "Déjà emprunté aujourd'hui"
          : awayUnder
          ? 'En expédition souterraine'
          : null,
        unlocked: !usedToday && !awayUnder && !ownRegionLocked
      });
    }

    for (const [uid, mon] of Object.entries(rawCopies)) {
      registerCopy(uid, mon);
    }
    for (const f of friendsByUid.values()) {
      for (const m of f.lend) {
        if (!m || !m.id) continue;
        const origU = m.uid ?? m.u ?? m.id;
        const copyUid = isCopyUid(String(origU)) ? String(origU) : `f:${f.uid}:${origU}`;
        if (!copiesMap.has(copyUid)) {
          registerCopy(copyUid, { ...m, lent: { from: f.uid, name: f.name, u: String(origU) } });
        }
      }
    }

    const borrowedMons = [...copiesMap.values()];
    const copiesRecord = Object.fromEntries(borrowedMons.map(m => [m.u, m]));

    return {
      today,
      fgDay: typeof S?.fgDay === 'string' ? S.fgDay : null,
      sentGiftToday: S?.fgDay === today,
      giftsGot: Array.isArray(S?.giftsGot) ? S.giftsGot.slice(-200) : [],
      fl: {
        day: today,
        rawDay: rawFl?.day || null,
        fp,
        steps,
        used,
        under,
        raid,
        copies: copiesRecord
      },
      friends: [...friendsByUid.values()],
      borrowedMons,
      doneRegions: [...doneRegions]
    };
  }

  function extractDexLists(S, mons) {
    const dex = Array.isArray(S?.dex) ? Object.fromEntries(S.dex.map((d, i) => [i, d])) : (S?.dex && typeof S.dex === 'object' ? S.dex : {});
    const shinySet = new Set();
    const caughtSet = new Set();
    const dexHere = {};

    for (const [k, d] of Object.entries(dex)) {
      const id = +k;
      if (!(id > 0) || !d) continue;
      if (d.caught || d === 1 || d === true || d.shiny) caughtSet.add(id);
      if (d.shiny) shinySet.add(id);
      if (d.regs && typeof d.regs === 'object') {
        for (const rg of Object.keys(d.regs)) {
          if (d.regs[rg]) (dexHere[rg] ||= []).push(id);
        }
      }
    }
    // Real saves store seen/seenShiny either as arrays OR as object maps ({ "25": true }).
    const idListOf = (v) => {
      if (!v) return [];
      if (Array.isArray(v)) return v;
      if (v instanceof Set || v instanceof Map) return [...v.keys()];
      if (typeof v === 'object') return Object.keys(v).filter(k => v[k]);
      return [];
    };
    for (const id of idListOf(S?.seenShiny)) if (+id > 0) shinySet.add(+id);
    for (const id of idListOf(S?.seen)) {
      if (+id > 0 && S?.dex && S.dex[id] && (S.dex[id].caught || S.dex[id] === 1)) caughtSet.add(+id);
    }
    for (const m of mons) {
      if (m.i > 0 && !m.borrowed) {
        caughtSet.add(m.i);
        if (m.s) shinySet.add(m.i);
      }
    }
    return {
      dexShiny: [...shinySet].sort((a, b) => a - b),
      dexCaught: [...caughtSet].sort((a, b) => a - b),
      dexHere
    };
  }

  function slimSave(rawOrObj, meta = {}) {
    const parsed = typeof rawOrObj === 'string' ? JSON.parse(rawOrObj) : rawOrObj;
    const S = unpackSave(parsed) || {};
    const now = meta.now || Date.now();
    const today = meta.todayParis || RNG.parisDate(now);

    const teamUids = Array.isArray(S.team) ? S.team.map(String) : [];
    const teamSet = new Set(teamUids);
    const candyAway = new Set(
      ((S.candy?.run?.mons) || [])
        .map(m => String(m?.src ?? ''))
        .filter(Boolean)
    );

    const mons = [];
    const seenOwn = new Set();
    function pushOwnMon(m, where) {
      if (!m || m.uid == null || !(m.id > 0)) return;
      const uid = String(m.uid);
      if (isCopyUid(uid) || seenOwn.has(uid)) return;
      seenOwn.add(uid);
      const regNorm = m.reg === 'kanto2' ? 'johto' : (m.reg || 'kanto');
      const link89 = S.link?.to ? regNorm === S.link.to : false;
      mons.push({
        u: m.uid,
        i: +m.id,
        l: Math.max(1, Math.floor(+m.level || 1)),
        x: Math.max(0, +m.xp || 0),
        s: m.shiny ? 1 : 0,
        r: Math.max(0, Math.min(5, Math.floor(+m.rank || 0))),
        c: +m.caughtAt || 0,
        w: where,
        inParty: teamSet.has(uid),
        td: Math.max(0, Math.floor(+m.td || 0)),
        taste: m.taste || null,
        fav: m.fav ? 1 : 0,
        ...(link89 ? { link89: true } : {}),
        ...(m.reg ? { towerRegion: m.reg } : {}),
        ...(m.ot ? { o: 1 } : {}),
        ...(m.shiny && Number.isInteger(+m.wk) ? { wk: +m.wk } : {}),
        ...(Array.isArray(m.ban) && m.ban.length ? { b: m.ban.filter(x => typeof x === 'string') } : {})
      });
    }

    for (const m of S.mons || []) {
      if (!m || m.uid == null) continue;
      const uid = String(m.uid);
      const where = candyAway.has(uid) ? 'candy' : (teamSet.has(uid) ? 'team' : 'box');
      pushOwnMon(m, where);
    }
    for (const x of S.pension?.mons || []) {
      const m = x?.mon || x;
      if (m) pushOwnMon(m, 'pension');
    }
    (S.under?.slots || []).forEach((sl, idx) => {
      for (const m of sl?.mons || []) {
        if (m && !isCopyUid(String(m.uid || ''))) pushOwnMon(m, 'under' + idx);
      }
    });

    const friendCtx = normalizeFriendLend(S, { ...meta, now, todayParis: today });
    const { dexShiny, dexCaught, dexHere } = Array.isArray(S.dexShiny)
      ? {
          dexShiny: [...new Set(S.dexShiny.map(Number))].sort((a, b) => a - b),
          dexCaught: Array.isArray(S.dexCaught) ? [...new Set(S.dexCaught.map(Number))].sort((a, b) => a - b) : [],
          dexHere: S.dexHere || {}
        }
      : extractDexLists(S, mons);

    const items = {};
    for (const [k, v] of Object.entries(S.items || {})) {
      if (Number.isFinite(+v) && +v > 0) items[k] = +v;
    }

    // Preserve all v0.6.31 eventTeams including 'lend' and 'raid:<reg>' (own + 'f:' copies)
    const eventTeams = {};
    if (S.eventTeams && typeof S.eventTeams === 'object') {
      for (const [k, v] of Object.entries(S.eventTeams)) {
        if (!Array.isArray(v)) continue;
        if (k === 'lend') {
          eventTeams[k] = v.filter(u => !isCopyUid(String(u))).slice(0, FRIENDS_CONFIG.MAX_LEND);
        } else if (k.startsWith('raid:')) {
          eventTeams[k] = v.slice(0, RAID_CONFIG.MINE + RAID_CONFIG.LENT);
        } else if (/^(league:[a-z]+|zone:\d+|under:\d+|wb|bloc|candy)$/.test(k)) {
          eventTeams[k] = v.slice(0, k.startsWith('under:') ? 3 : 10);
        }
      }
    }

    // Underground state including v0.6.31 slot.fb loot bonus
    const under = S.under ? {
      day: S.under.day || null,
      sent: +S.under.sent || 0,
      extra: Math.max(0, Math.min(3, +S.under.extra || 0)),
      seq: Number.isSafeInteger(S.under.n) && S.under.n >= 0 ? S.under.n : 0,
      used: S.under.used && typeof S.under.used === 'object' ? { ...S.under.used } : {},
      gems: S.under.gems && typeof S.under.gems === 'object' ? { ...S.under.gems } : {},
      geodes: Array.isArray(S.under.geodes) ? S.under.geodes.map(x => +x || 0) : null,
      opened: Array.isArray(S.under.opened) ? S.under.opened.map(x => +x || 0) : [0, 0, 0, 0, 0],
      stoneDry: Number.isFinite(+S.under.stoneDry) ? +S.under.stoneDry : 0,
      plates: S.under.plates && typeof S.under.plates === 'object'
        ? Object.keys(S.under.plates).filter(k => S.under.plates[k])
        : [],
      next: Array.isArray(S.under.next) ? S.under.next.slice() : null,
      shown: Array.isArray(S.under.shown) ? S.under.shown.slice() : null,
      slots: (S.under.slots || []).map((sl, i) => {
        const rawFb = +(sl?.fb || 0);
        const fb = rawFb > 0 && rawFb <= 0.5 ? rawFb : 0;
        const monUids = (sl?.mons || []).map(m => (typeof m === 'object' ? m?.uid : m)).filter(Boolean);
        return {
          bay: Number.isInteger(sl?.bay) ? sl.bay : i,
          theme: sl?.theme || sl?.key || null,
          mons: monUids,
          fb,
          from: +sl?.from || 1,
          floor: +(sl?.floor || sl?.best || sl?.res?.floors || 0),
          start: sl?.start || null,
          end: sl?.end || null,
          rc: sl?.recalled != null ? (+sl.recalled || 1) : null
        };
      })
    } : null;

    // Raids state including v0.6.31 allies & allyFrom ('f-<friendUid>')
    const raids = {
      day: today,
      allies: Array.isArray(S.raids?.allies) ? S.raids.allies.map(a => ({ ...a })) : [],
      allyFrom: Array.isArray(S.raids?.allyFrom) ? S.raids.allyFrom.map(f => ({ ...f })) : [],
      pity: S.raids?.pity && typeof S.raids.pity === 'object' ? { ...S.raids.pity } : {},
      done: S.raids?.done && typeof S.raids.done === 'object' ? { ...S.raids.done } : {},
      reroll: S.raids?.reroll || null,
      ignoreLock: !!S.raids?.ignoreLock
    };

    const badgesArr = Array.isArray(S.adv?.badges)
      ? S.adv.badges.slice()
      : Array.isArray(S.story?.badges)
      ? S.story.badges.slice()
      : Object.keys(S.adv?.badges || {}).filter(k => S.adv.badges[k]);

    const story = {
      unlocked: Math.max(0, +(S.adv?.unlocked ?? S.story?.unlocked ?? 0) || 0),
      chapter: Math.max(0, +(S.adv?.chapter ?? S.story?.chapter ?? 0) || 0),
      node: Math.max(0, +(S.adv?.node ?? S.story?.node ?? 0) || 0),
      badges: badgesArr,
      paid: Object.keys(S.adv?.paidLeaders || {}).filter(k => S.adv.paidLeaders[k])
    };

    const zone = S.adv?.zone;
    const cur = zone && typeof zone === 'object' ? {
      zone: String(zone.id ?? ''),
      foe: String(zone.foe ?? zone.id ?? ''),
      riddle: zone.riddle || S.adv?.pending?.riddle?.key || null,
      elite: Math.max(0, Math.min(5, Math.floor(+zone.elite || 0))),
      chroma: Math.max(0, Math.min(2, Math.floor(+zone.chroma || 0)))
    } : (S.cur || null);

    // Lightweight read-only extractions for Mega stones, Casino, Pension, Fossils, Puzzles & NPC Trades
    const mega = S.mega && typeof S.mega === 'object' ? {
      g: S.mega.g && typeof S.mega.g === 'object' ? { ...S.mega.g } : {},
      s: S.mega.s && typeof S.mega.s === 'object' ? { ...S.mega.s } : {},
      r: S.mega.r && typeof S.mega.r === 'object' ? { ...S.mega.r } : {},
      nd: S.mega.nd && typeof S.mega.nd === 'object' ? { ...S.mega.nd } : {},
      qd: S.mega.qd && typeof S.mega.qd === 'object' ? { ...S.mega.qd } : {},
      dry: S.mega.dry && typeof S.mega.dry === 'object'
        ? Object.fromEntries(Object.entries(S.mega.dry).map(([k, v]) => [k, { n: +v?.n || 0, s: +v?.s || 0 }]))
        : {},
      spot: S.mega.spot || null
    } : null;

    const sqKeys = ['1x1','5x1','10x1','50x1','100x1','250x1','1x3','5x3','10x3','50x3','100x3','250x3','1x5','5x5','10x5','50x5','100x5','250x5'];
    const rawSq = S.casino?.n?.sq && typeof S.casino.n.sq === 'object' ? S.casino.n.sq : (S.casino?.sq || {});
    const sq = {};
    for (const k of new Set([...sqKeys, ...Object.keys(rawSq || {})])) {
      const v = Math.max(0, Math.floor(+rawSq?.[k] || 0));
      if (v > 0 || k.endsWith('x3')) sq[k] = v;
    }
    const casino = S.casino || items.coin ? {
      coins: Math.max(0, Math.floor(+(items.coin ?? S.casino?.coins ?? 0))),
      sq,
      mys: Math.max(0, Math.floor(+(S.casino?.n?.mys ?? S.casino?.mys ?? 0))),
      paid: Math.max(0, Math.floor(+(S.casino?.n?.paid ?? S.casino?.paid ?? 0))),
      gauge: Math.max(0, Math.floor(+(S.casino?.gauge || 0))),
      stage: Math.max(0, Math.floor(+(S.casino?.stage || 0))),
      push: {
        k: Math.max(0, Math.floor(+(S.casino?.push?.k || 0))),
        mc: Math.max(0, Math.floor(+(S.casino?.push?.mc || 0))),
        gg: Math.max(0, Math.floor(+(S.casino?.push?.tb?.gg || 0)))
      }
    } : null;

    const pension = S.pension && typeof S.pension === 'object' ? {
      tick: +S.pension.tick || null,
      egg: Math.max(0, +S.pension.egg || 0),
      k: Math.max(0, Math.floor(+(S.pension.k ?? S.eggN ?? 0))),
      bx: Math.max(0, Math.floor(+S.pension.bx || 0)),
      mons: (S.pension.mons || []).map(x => {
        const pm = x?.mon || x;
        return pm ? { uid: pm.uid, id: +pm.id, level: +pm.level || 1, xp: +pm.xp || 0, rank: +pm.rank || 0, shiny: !!pm.shiny, candy: +x?.candy || 0 } : null;
      }).filter(Boolean),
      eggs: (S.pension.eggs || []).map(e => ({
        uid: e.uid,
        k: Number.isInteger(e.k) ? e.k : null,
        id: +e.id,
        reg: e.reg || 'kanto',
        sp: e.sp || 0,
        bx: e.bx || 0,
        paId: e.pa?.id || null,
        laidAt: +e.laidAt || 0,
        hatchAt: +e.hatchAt || 0
      }))
    } : null;

    const gifts = S.adv?.gifts && typeof S.adv.gifts === 'object'
      ? Object.keys(S.adv.gifts).filter(k => S.adv.gifts[k])
      : [];

    const dexNormal = [];
    for (const [idStr, d] of Object.entries(S.dex || {})) {
      if (d && (d.n === 1 || (d.caught > 0 && !d.shiny))) dexNormal.push(+idStr);
    }

    return {
      v: 4,
      readAt: now,
      today,
      trainer: S.trainer?.name || S.trainer || null,
      seed: S.seed || (S.trainer && (S.trainer.since != null || S.trainer.id != null)
        ? { since: S.trainer.since ?? '', id: S.trainer.id ?? '' }
        : { since: '', id: '' }),
      money: Number.isFinite(+S.money) ? +S.money : 0,
      battles: Math.max(0, Math.floor(+(S.stats?.battles ?? S.battles ?? 0))),
      wildN: Number.isFinite(+S.wildN) ? Math.max(0, Math.floor(+S.wildN)) : 0,
      fossilN: Number.isFinite(+S.fossilN) ? Math.max(0, Math.floor(+S.fossilN)) : 0,
      eggServer: !!(meta.eggServer ?? S.cloud?.eggServer),
      lastTick: S.lastTick || null,
      autoSwitch: S.autoSwitch !== false,
      linkSide: S.link?.side || S.linkSide || null,
      travelTo: Array.isArray(S.travel?.to) ? S.travel.to.slice() : (Array.isArray(S.travelTo) ? S.travelTo.slice() : ['kanto']),
      team: teamUids,
      buddy: S.buddy?.uid || S.buddy || null,
      mons,
      dexShiny,
      dexCaught,
      dexNormal,
      dexHere,
      items,
      buffs: S.buffs || {},
      wildGifts: S.adv?.gifts || S.wildGifts || {},
      roam: S.roam || null,
      dexLost: Array.isArray(S.dexLost) ? S.dexLost : [],
      story,
      gifts,
      cur,
      elite: S.elite || null,
      mega,
      casino,
      pension,
      under,
      bloc: S.bloc || null,
      candy: S.candy || null,
      tradeWish: Array.isArray(S.tradeWish) ? S.tradeWish.slice(0, 12) : [],
      worldOuts: Array.isArray(S.worldOuts) ? S.worldOuts.length : 0,
      hasDirectTradeOut: !!S.tradeOut,
      serverDaily: meta.serverDaily || S.serverDaily || null,
      tower: S.tower ? {
        paid: S.tower.paid || {},
        top: Math.max(0, Math.floor(+S.tower.top || 0)),
        bestFloor: Math.max(0, Math.floor(+(S.tower.best?.floor ?? S.tower.bestFloor ?? 0))),
        bestWeek: S.tower.best?.week ?? S.tower.bestWeek ?? null,
        runFloor: Math.max(0, Math.floor(+(S.tower.run?.floor ?? S.tower.runFloor ?? 0))),
        bp: Math.max(0, Math.floor(+S.tower.bp || 0))
      } : null,
      eventTeams,
      raids,
      fgDay: friendCtx.fgDay,
      sentGiftToday: friendCtx.sentGiftToday,
      giftsGot: friendCtx.giftsGot,
      fl: friendCtx.fl,
      friends: friendCtx.friends,
      borrowedMons: friendCtx.borrowedMons,
      doneRegions: friendCtx.doneRegions,
      ugGoal: S.ugGoal || 'legend'
    };
  }

  function slimFromRaw(rawJson, meta = {}) {
    return slimSave(JSON.parse(rawJson), meta);
  }

  /**
   * Computes Underground expedition `fb` loot bonus from a team (own + at most 1 borrowed mon).
   * Guard per v0.6.31: applied only when `0 < fb <= 0.5`.
   */
  function calcTeamUndergroundFb(teamMons) {
    let fb = 0;
    for (const m of teamMons || []) {
      if (!m) continue;
      const b = m.borrowed ? (+m.lootBonus || ugLootBonusOfLevel(m.friendshipLevel)) : 0;
      if (b > fb) fb = b;
    }
    return fb > 0 && fb <= 0.5 ? fb : 0;
  }

  /**
   * Applies v0.6.31 Underground stochastic rounding loot bonus `x * (1 + fb)` -> `floor(y) + (rand < frac(y) ? 1 : 0)`.
   */
  function applyUndergroundLootFb(amount, fb, randFn = Math.random) {
    const base = Math.max(0, +amount || 0);
    if (!(fb > 0 && fb <= 0.5) || base === 0) return base;
    const scaled = base * (1 + fb);
    const whole = Math.floor(scaled);
    const frac = scaled - whole;
    return whole + (frac > 0 && randFn() < frac ? 1 : 0);
  }

  return Object.freeze({
    FRIENDS_CONFIG,
    RAID_CONFIG,
    REGION_RANGES,
    baseOfId,
    isLegendId,
    isMegaId,
    regionOfDexId,
    isCopyUid,
    parseCopyUid,
    friendshipLevelOfPoints,
    raidStatMultOfLevel,
    ugLootBonusOfLevel,
    computeFriendshipPoints,
    completedRegionsOfSave,
    unpackSave,
    normalizeFriendLend,
    slimSave,
    slimFromRaw,
    calcTeamUndergroundFb,
    applyUndergroundLootFb
  });
});
