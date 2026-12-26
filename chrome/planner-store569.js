/* Poke'Catch Planner 5.0 · Unified PlannerStore & Cross-Activity Global Resource Optimizer
 * Projects one canonical view-model across Home, Training, Underground & Raids,
 * optimizes immediate stock spend (XP candies, rare candies, elemental gems, pokéblocs,
 * and daily 3-per-friend loan quota) and reads config-driven event rules (event-rules569.json). */
(function (G) {
  'use strict';

  const TASTE_ITEM = Object.freeze({
    atk: { item: 'taste-spicy', zh: '红·辣' },
    spa: { item: 'taste-dry', zh: '蓝·涩' },
    def: { item: 'taste-sour', zh: '黄·酸' },
    spd: { item: 'taste-bitter', zh: '绿·苦' },
    spe: { item: 'taste-sweet', zh: '粉·甜' }
  });

  const memoCache = new WeakMap();

  function escHtml(s) {
    return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  function itemQty(items, key) {
    const v = items?.[key];
    return Number.isFinite(+v) && +v > 0 ? Math.floor(+v) : 0;
  }

  function monTasteVal(m, stat) {
    return Number(m?.taste?.up?.[stat]) || 0;
  }

  function hasProtectedOtherTaste(m, targetStat) {
    const up = m?.taste?.up;
    if (!up) return null;
    for (const k of ['atk', 'spa']) {
      if (k === targetStat) continue;
      const v = Number(up[k]) || 0;
      if (v >= 20) return { stat: k, value: v, full: v >= 24.99 };
    }
    return null;
  }

  function gemTierOf(id, D) {
    if (G.PCC?.gemTier) return G.PCC.gemTier(id);
    const sp = D?.species?.sp?.[id];
    if (!sp) return null;
    if (sp.leg || sp.myth) return 2;
    return 0;
  }

  function gemNeedForNextRank(m, D, gems) {
    const r = m.r || 0;
    if (r >= 5) return { needed: 0, have: 0, tier: null, ready: true };
    const need = r + 1;
    const tier = gemTierOf(m.i, D);
    if (tier == null) return { needed: need, have: 0, tier: null, ready: false };
    const types = D?.bloc?.sp?.[m.i]?.[1] || D?.species?.sp?.[m.i]?.t || [];
    const keys = G.PCC?.gemKeys ? G.PCC.gemKeys(m.i) : [...new Set(types.map(ty => String(ty).toLowerCase() + ':' + tier))];
    let have = 0;
    for (const k of keys) have += itemQty(gems, k);
    return { needed: need, have, tier, ready: have >= need && (m.l || 1) >= 100 };
  }

  // Global cross-activity resource optimizer:
  // Ranks actionable upgrades achievable with current inventory + daily friend loan allocation.
  function globalPlan(snap, D, ctx = {}) {
    if (!snap || !D) return { actions: [], loanPlan: null, upcoming: [], summary: '' };
    const items = snap.items || {};
    const gems = snap.under?.gems || {};
    const endgame = D.endgame565 || null;
    const todayCandy = snap.program8?.candy || null;
    const todayBloc = snap.program8?.bloc?.boss || null;
    const ugRuns = Number(ctx.ugRuns ?? (snap.under ? Math.max(0, 10 - (snap.under.sent || 0)) : 0));
    const raidCount = Object.keys(snap.program8?.bosses || {}).length;

    // 1. Index player's best owned copy per (speciesId, shiny)
    const bestOwned = new Map();
    for (const m of (snap.mons || [])) {
      if (!m || m.u == null || String(m.u).startsWith('f:')) continue;
      const k = m.i + ':' + (m.s ? 1 : 0);
      const prev = bestOwned.get(k);
      if (!prev || (m.r || 0) > (prev.r || 0) || ((m.r || 0) === (prev.r || 0) && (m.l || 0) > (prev.l || 0))) {
        bestOwned.set(k, m);
      }
    }

    // 2. Score immediately actionable endgame core upgrades (respecting otherTaste564 no-rewash guard!)
    const cores = Array.isArray(endgame?.cores) ? endgame.cores : [];
    const tasteMap = endgame?.tastes || endgame?.taste || {};
    const actions = [];
    const rainbowStock = itemQty(items, 'mystery-candy');
    const rareStock = itemQty(items, 'rare-candy');
    const expStock = itemQty(items, 'exp-candy-big') + itemQty(items, 'exp-candy-xl');

    for (const rawC of cores) {
      const isTuple = Array.isArray(rawC);
      const cid = isTuple ? rawC[0] : rawC.i;
      const cShiny = isTuple ? !!rawC[1] : !!rawC.s;
      const cKey = isTuple ? cid + ':' + (cShiny ? 1 : 0) : rawC.key;
      const m = bestOwned.get(cKey);
      if (!m) continue;
      const targetTaste = (isTuple ? rawC[2] : rawC.taste) || tasteMap[cid] || null;
      const cCandy = isTuple ? (rawC[4] || []) : (rawC.candy || []);
      const cBloc = isTuple ? (rawC[5] || []) : (rawC.bloc || []);
      const cUg = isTuple ? (rawC[6] || []) : (rawC.ug || []);
      const curTaste = targetTaste ? monTasteVal(m, targetTaste) : 25;
      const tasteGap = targetTaste ? Math.max(0, Math.ceil(25 - curTaste)) : 0;
      const protectedOther = targetTaste && tasteGap > 0 ? hasProtectedOtherTaste(m, targetTaste) : null;
      const rankGap = Math.max(0, 5 - (m.r || 0));
      const lvGap = Math.max(0, 100 - (m.l || 1));
      if (rankGap === 0 && lvGap === 0 && (tasteGap === 0 || protectedOther)) continue;

      const spName = D.species?.sp?.[cid]?.n || ('#' + cid);
      const hitsToday = (todayCandy && cCandy.includes(todayCandy) ? 1 : 0) +
        (todayBloc && cBloc.includes(todayBloc) ? 1 : 0);
      const coverage = Math.max(1, (!isTuple && Number(rawC.total)) || (cCandy.length + cBloc.length + cUg.length));

      // Check immediate executability with current stock
      const steps = [];
      let canDoNow = false;
      let costScore = 0;

      if (rankGap > 0) {
        const gInfo = gemNeedForNextRank(m, D, gems);
        if (gInfo.ready) {
          steps.push('立即可升 ' + ((m.r || 0) + 1) + ' 阶（宝石够 ' + gInfo.have + '/' + gInfo.needed + '）');
          canDoNow = true;
          costScore += gInfo.needed * 2;
        } else if (lvGap > 0 && (rareStock > 0 || expStock > 0)) {
          steps.push('先练至 100 级（当前 ' + m.l + ' 级）准备升阶');
          canDoNow = true;
          costScore += 3;
        } else {
          steps.push('待攒升阶宝石（' + gInfo.have + '/' + gInfo.needed + '）');
          costScore += 8;
        }
      } else if (lvGap > 0) {
        if (rareStock > 0 || expStock > 0) {
          steps.push('喂糖补满 100 级（差 ' + lvGap + ' 级）');
          canDoNow = true;
          costScore += Math.min(5, Math.ceil(lvGap / 10));
        } else {
          steps.push('挂机练满 100 级（差 ' + lvGap + ' 级）');
          costScore += 4;
        }
      }

      if (tasteGap > 0 && !protectedOther && targetTaste) {
        const tMeta = TASTE_ITEM[targetTaste];
        const tHave = tMeta ? itemQty(items, tMeta.item) : 0;
        const needRainbow = m.taste?.h === targetTaste;
        if (needRainbow) {
          if (rainbowStock > 0) {
            steps.push('先洗负面性格（彩虹库存 ' + rainbowStock + '）再喂' + (tMeta?.zh || targetTaste) + '×' + tasteGap);
            canDoNow = true;
            costScore += 4;
          } else {
            steps.push('缺彩虹方块洗负面后再喂' + (tMeta?.zh || targetTaste) + '×' + tasteGap);
            costScore += 9;
          }
        } else if (tHave >= tasteGap) {
          steps.push('立刻喂满 ' + (tMeta?.zh || targetTaste) + '×' + tasteGap + '（库存 ' + tHave + '）');
          canDoNow = true;
          costScore += 1.5;
        } else if (tHave > 0) {
          steps.push('先喂 ' + (tMeta?.zh || targetTaste) + '×' + tHave + '（共缺 ' + tasteGap + '）');
          canDoNow = true;
          costScore += 3;
        } else {
          steps.push('缺 ' + (tMeta?.zh || targetTaste) + '×' + tasteGap);
          costScore += 6;
        }
      }

      const roi = ((coverage * 1.4 + hitsToday * 4.5 + (canDoNow ? 3 : 0)) / Math.max(1, costScore));
      actions.push({
        key: cKey,
        id: cid,
        shiny: cShiny,
        name: (cShiny ? '✨' : '') + spName,
        coverage,
        hitsToday,
        canDoNow,
        roi: +roi.toFixed(2),
        steps,
        protectedOther: !!protectedOther
      });
    }

    actions.sort((a, b) => (b.canDoNow - a.canDoNow) || (b.hitsToday - a.hitsToday) || (b.roi - a.roi) || (b.coverage - a.coverage));

    // 3. Daily 3-per-friend Loan Quota Allocation (Underground vs Daily Raids / Legends)
    const rules = D.eventRules569 || null;
    const perFriend = rules?.loanQuota?.perFriendPerDay || 3;
    const ugShare = ugRuns > 0 ? Math.min(2, perFriend) : 0;
    const raidShare = Math.max(0, perFriend - ugShare);
    const loanPlan = {
      perFriend,
      ugShare,
      raidShare,
      ugRuns,
      raidCount,
      note: ugRuns > 0 && raidCount > 0
        ? '今日地下剩 ' + ugRuns + ' 趟、团战 ' + raidCount + ' 场：同位高友谊好友建议「地下留 ' + ugShare + ' 次 + 团战/传说留 ' + raidShare + ' 次」，避免先刷地下用爆 3 次名额导致限时团战借不到主力。'
        : ugRuns > 0
          ? '今日地下剩 ' + ugRuns + ' 趟：同位好友 3 次名额可全投入地下四区联合合排。'
          : '今日地下已派完：好友 3 次名额可全留给限时团战、传说首领与联盟精英。'
    };

    const upcoming = Array.isArray(rules?.upcomingEvents) ? rules.upcomingEvents : [];
    const top = actions.slice(0, 5);
    const readyCount = actions.filter(a => a.canDoNow).length;
    const summary = top.length
      ? '当前库存立即可兑现 ' + readyCount + ' 项终极核心升级，首选 ' + top[0].name + '（覆盖 ' + top[0].coverage + ' 场）'
      : '手里已有终极核心均已接近毕业或暂无可立即投入库存';

    return { actions: top, totalPending: actions.length, readyCount, loanPlan, upcoming, summary };
  }

  function project(snap, D, cache) {
    if (!snap) return null;
    const key = [
      snap.seed?.id, snap.seed?.since, snap.updatedAt,
      snap.under?.sent, snap.program8?.day, snap.program8?.candy, snap.program8?.bloc?.boss,
      snap.items?.['rare-candy'], snap.items?.['mystery-candy']
    ].join('|');
    const prev = memoCache.get(snap);
    if (prev && prev.key === key && prev.D === D) return prev.val;
    const val = {
      key,
      global: globalPlan(snap, D, { ugRuns: cache?.ugRuns }),
      events: D?.eventRules569 || null
    };
    memoCache.set(snap, { key, D, val });
    return val;
  }

  function renderGlobalCard(snap, D, cache) {
    const view = project(snap, D, cache);
    if (!view) return '';
    const g = view.global;
    const rows = g.actions.length
      ? g.actions.map((a, idx) =>
        '<div class="gs569-row">' +
          '<div class="gs569-h"><b>' + (idx + 1) + '. ' + escHtml(a.name) + '</b>' +
          '<span class="gs569-tag' + (a.hitsToday ? ' hot' : '') + '">🏆 终极·' + a.coverage + '场' + (a.hitsToday ? ' · 今日生效' : '') + '</span></div>' +
          '<div class="gs569-sub">' + escHtml(a.steps.join(' → ')) + '</div>' +
        '</div>'
      ).join('')
      : '<p class="sub">' + escHtml(g.summary) + '</p>';
    const upcomingHtml = g.upcoming.length
      ? '<div class="gs569-up">' + g.upcoming.map(ev =>
        '<span>📅 <b>' + escHtml(ev.title) + '</b>（' + escHtml(ev.effectiveFrom || '待定') + ' · 未开放预告）：' + escHtml(ev.note) + '</span>'
      ).join('') + '</div>'
      : '';
    return '<section class="card gs569-card" data-global569="1">' +
      '<h3>🧭 全局资源优先级（跨玩法边际收益）</h3>' +
      '<p class="sub">' + escHtml(g.loanPlan.note) + '</p>' +
      '<div class="gs569-list">' + rows + '</div>' +
      upcomingHtml +
      '</section>';
  }

  const api = Object.freeze({
    VERSION: '5.0.0-store569',
    globalPlan,
    project,
    renderGlobalCard
  });

  G.PCPStore569 = api;
  if (typeof module === 'object' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : self);
