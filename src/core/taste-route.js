/**
 * Poke'Catch Planner v4.0.1 — Rainbow Pokéblock Taste Route Predictor (3.0.15 parity)
 * Verified flavor-to-stat mapping:
 *   atk = 辣味 (taste-spicy · 红方块 · 物攻)
 *   def = 酸味 (taste-sour  · 黄方块 · 防御)
 *   spa = 涩味 (taste-dry   · 蓝方块 · 特攻)
 *   spd = 苦味 (taste-bitter· 绿方块 · 特防)
 *   spe = 甜味 (taste-sweet · 粉方块 · 速度)
 */
(function (root, factory) {
  const rng = (typeof module === 'object' && module.exports) ? require('./rng.js') : root.PCP_RNG;
  const api = factory(rng);
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.PCP_TASTE_ROUTE = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function (RNG) {
  'use strict';

  const STATS = Object.freeze(['atk', 'def', 'spa', 'spd', 'spe']);
  const TG = Object.freeze({ MAX: 25, CAP: 0.2, LIN: 0.4, RAISED: 2 });
  const FLAVORS = Object.freeze({ atk: '辣', def: '酸', spa: '涩', spd: '苦', spe: '甜' });
  const STAT_ZH = Object.freeze({ atk: '物攻', def: '防御', spa: '特攻', spd: '特防', spe: '速度' });
  const ITEM_KEY = Object.freeze({
    atk: 'taste-spicy', def: 'taste-sour', spa: 'taste-dry', spd: 'taste-bitter', spe: 'taste-sweet'
  });

  function tEff(E) {
    const o = Math.min(Math.max(+E || 0, 0), TG.MAX) / TG.MAX;
    return TG.CAP * ((1 - TG.LIN) * (1 - Math.pow(1 - o, 2)) + TG.LIN * o);
  }
  function tInv(E) {
    let lo = 0, hi = TG.MAX;
    for (let k = 0; k < 50; k++) { const m = (lo + hi) / 2; if (tEff(m) < E) lo = m; else hi = m; }
    return (lo + hi) / 2;
  }
  function tUps(E) {
    return STATS.filter(o => (E?.up?.[o] || 0) > 0).sort((a, b) => (E.up[b] || 0) - (E.up[a] || 0));
  }
  function tFeed(E, o) {
    if (!E?.h) return { no: 'none' };
    if (!STATS.includes(o)) return { no: 'bad' };
    if (o === E.h) return { no: 'hate' };
    const Qe = { ...(E.up || {}) }, Se = { ...(E.sw || {}) }, ve = tUps(E);
    if (!(Qe[o] > 0) && ve.length >= TG.RAISED) { const K = ve[ve.length - 1]; Qe[K] = 0; delete Se[K]; }
    const fa = STATS.filter(Q => Q !== o && Qe[Q] > 0).sort((a, b) => Qe[b] - Qe[a])[0];
    if (fa) {
      const Q = Se[fa] || { e0: tEff(Qe[fa]), n: Math.max(1, Math.ceil(Qe[fa] - 1e-9)), i: 0 };
      const We = Q.i + 1;
      if (We >= Q.n) { Qe[fa] = 0; delete Se[fa]; }
      else { Se[fa] = { ...Q, i: We }; Qe[fa] = tInv(Q.e0 * Math.pow(1 - We / Q.n, 2)); }
      const C0 = TG.CAP - STATS.filter(I => I !== o).reduce((s, se) => s + tEff(Qe[se] || 0), 0);
      Qe[o] = Math.min(TG.MAX, (Qe[o] || 0) + 1, tInv(Math.max(0, C0)));
    } else {
      if ((Qe[o] || 0) >= TG.MAX - 1e-9) return { no: 'max' };
      Qe[o] = Math.min(TG.MAX, (Qe[o] || 0) + 1);
    }
    delete Se[o];
    for (const Q of STATS) { if (Qe[Q] > 1e-9) Qe[Q] = Math.round(Qe[Q] * 1e6) / 1e6; else delete Qe[Q]; }
    return { t: { h: E.h, up: Qe, sw: Se, n: (E.n || 0) + 1 } };
  }
  function tasteCandies(mon, stat) {
    if (!stat) return null;
    let t = mon?.taste ? { ...mon.taste, up: { ...(mon.taste.up || {}) }, sw: { ...(mon.taste.sw || {}) } } : { h: '__none__', up: {}, sw: {} };
    const cur = +(t.up[stat] || 0); let n = 0, guard = 0;
    while (guard++ < 80) {
      const r = tFeed(t, stat); if (r.no) break;
      const nx = +(r.t.up[stat] || 0); if (nx <= +(t.up[stat] || 0) + 1e-9) break;
      t = r.t; n++; if (nx >= TG.MAX - 1e-6) break;
    }
    return { n, cur, end: +(t.up[stat] || 0) };
  }
  const rollMemo = new Map();
  function tasteRoll174(seed, key, uid, td, draw) {
    const scope = String(seed?.since ?? '') + ':' + String(seed?.id ?? '') + '|' + String(uid);
    let row = rollMemo.get(scope);
    if (!row || td < row[0] || td > row[0] + row[1].length) {
      row = [td, []]; if (rollMemo.size > 512) rollMemo.clear(); rollMemo.set(scope, row);
    }
    return function append(n, k) {
      const index = td + n - row[0];
      if (index >= 512) { row = [td, row[1].slice(Math.max(0, td - row[0]))]; rollMemo.set(scope, row); return append(n, k); }
      while (index >= row[1].length) { const curIdx = row[0] + row[1].length - td; row[1].push([draw(curIdx, 0), draw(curIdx, 1)]); }
      return row[1][index][k];
    };
  }
  function defaultGoalForMon(mon, data = {}) {
    const id = +(mon?.i ?? mon?.id ?? 0);
    const entry = data?.taste?.by?.[id];
    if (entry && entry.up) return { plus: entry.up, minus: entry.down || (entry.up === 'atk' ? 'spa' : 'atk') };
    const base = data?.bloc?.sp?.[id]?.[0] || data?.species?.sp?.[id]?.stats;
    if (Array.isArray(base)) { const plus = (base[1] || 0) >= (base[3] || 0) ? 'atk' : 'spa'; return { plus, minus: plus === 'atk' ? 'spa' : 'atk' }; }
    return { plus: 'atk', minus: 'spa' };
  }
  function tasteRoute(mon, seed, key, plus, minus, maxSteps = 256) {
    if (!STATS.includes(plus) || !STATS.includes(minus) || plus === minus) return null;
    const result = { preview: [] };
    function visit(t, n) {
      const up = tUps(t)[0], h = t.h;
      if (n === 1) result.next = { up, h };
      if (n >= 1 && n <= 5) result.preview.push({ n, up, h });
      if (h !== minus) return;
      const dose = tasteCandies({ taste: t }, plus);
      const hit = { n, up, fill: dose && dose.end >= TG.MAX - 1e-6 ? dose.n : null };
      if (!result.first) result.first = hit;
      if (up === plus && !result.both) result.both = hit;
    }
    if (mon?.taste) visit(mon.taste, 0);
    const td = Number.isSafeInteger(mon?.td) ? mon.td : 0;
    const k = Array.isArray(key) && key.length === 4 ? key : (RNG?.CS_HASH_KEY || [24348, 41597, 15337, 49222]);
    if (!seed || !mon?.u || td < 0 || !RNG?.mkRoll) return result;
    const roll = RNG.mkRoll(k, seed.since, seed.id);
    const draw = (idx, slot) => roll('taste', mon.u + ':' + (td + idx), slot);
    const value = tasteRoll174(seed, k, mon.u, td, draw);
    let h = mon.taste?.h;
    const initial = Math.round(tInv(0.1) * 1e6) / 1e6;
    for (let n = 1; n <= maxSteps; n++) {
      const pick = (skip, slot) => { const c = STATS.filter(x => x !== skip); return c[Math.floor(value(n - 1, slot) * c.length)]; };
      h = pick(h, 0); const up = pick(h, 1);
      visit({ h, up: { [up]: initial }, sw: {}, n: 0 }, n);
      if (result.both && n >= 5) break;
    }
    return result;
  }
  function careTaste(mon, snap, goal, data = {}) {
    const g = goal || defaultGoalForMon(mon, data);
    const { plus, minus } = g;
    const key = data?.live?.key || RNG?.CS_HASH_KEY || [24348, 41597, 15337, 49222];
    const r = tasteRoute(mon, snap?.seed, key, plus, minus) || { preview: [] };
    const { first, both, next, preview } = r;
    const rainbow = +(snap?.items?.['mystery-candy'] || 0);
    const color = +(snap?.items?.[ITEM_KEY[plus]] || 0);
    const gap = (n, have) => (n > have ? '（缺 ' + (n - have) + '）' : '');
    const dose = (hit) => hit.fill == null ? '暂无法估算' : (hit.fill ? FLAVORS[plus] + '味×' + hit.fill + gap(hit.fill, color) + '喂满' : STAT_ZH[plus] + '已满');
    const route = (hit) => (hit.n ? '彩虹×' + hit.n + gap(hit.n, rainbow) : '保留现有口味') + ' → ' + dose(hit);
    const short = first ? (first.n ? '第 ' + first.n + ' 颗彩虹减' + STAT_ZH[minus] : '已减' + STAT_ZH[minus] + ' · ' + dose(first)) : (next ? '前 256 颗未命中' : '等待口味数据');
    const lines = [
      mon?.taste?.h ? '当前减' + STAT_ZH[mon.taste.h] : '尚未揭晓口味',
      '库存：彩虹 ' + rainbow + ' · ' + FLAVORS[plus] + '味(' + STAT_ZH[plus] + ') ' + color
    ];
    if (first) lines.push('先减' + STAT_ZH[minus] + '：' + route(first));
    if (both && both.n !== first?.n) lines.push('同时升' + STAT_ZH[plus] + '减' + STAT_ZH[minus] + '：' + route(both));
    if (preview && preview.length) {
      lines.push('接下来彩虹：' + preview.map(p => '第' + p.n + '颗:+' + STAT_ZH[p.up] + '(' + FLAVORS[p.up] + ')/-' + STAT_ZH[p.h]).join(' ｜ '));
    }
    return { goal: g, first, both, next, preview: preview || [], rainbow, color, short, lines, tip: first ? route(first) + '（减' + STAT_ZH[minus] + '）' : short };
  }
  return Object.freeze({ STATS, TG, FLAVORS, STAT_ZH, ITEM_KEY, tEff, tInv, tUps, tFeed, tasteCandies, tasteRoll174, defaultGoalForMon, tasteRoute, careTaste });
});
