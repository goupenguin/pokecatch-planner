/**
 * Poke'Catch Planner v4.0.1 — Restored classic pages from 3.0.15 scope (Real Data)
 * 超级石 / 刺刺耳皮丘 / 巨人洞窟一拖五 / 联盟精英 / 主线通关 / 挂机收益 / 游戏城预算
 * Does NOT restore the deleted 8-hour full-auto AFK module.
 */
(function (root) {
  'use strict';

  const PAGES = Object.freeze([
    { id: 'mega', label: '超级石', icon: '💎' },
    { id: 'pichu', label: '刺刺耳皮丘', icon: '⚡' },
    { id: 'giant', label: '巨人洞窟一拖五', icon: '🗻' },
    { id: 'league', label: '联盟精英', icon: '🏟️' },
    { id: 'story', label: '主线通关', icon: '🗺️' },
    { id: 'farm', label: '挂机收益', icon: '📈' },
    { id: 'casino', label: '游戏城预算', icon: '🎰' }
  ]);

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function spName(id, data) {
    const sp = data?.species?.sp || data?.species || root.__PCP_INLINE_SPECIES_MAP__ || {};
    return sp?.[id]?.n || sp?.[String(id)]?.n || root.PCP_MON_ICON?.nameOf?.(id) || ('#' + id);
  }

  function readSnap() {
    try {
      const raw = root.localStorage?.getItem('gachamon-save-v1');
      if (raw && root.PCP_SAVE_SLIM?.slimFromRaw) {
        const daily = root.PCP_DAY_TOPICS?.getServerDaily?.() || null;
        const snap = root.PCP_SAVE_SLIM.slimFromRaw(raw, daily ? { serverDaily: daily } : {});
        root.PCP_DAY_TOPICS?.attachToSnapshot?.(snap);
        return snap;
      }
    } catch (_) {}
    return root.PCP_V4?.getSnapshot?.() || root.PCP_V4?.syncSnapshot?.() || null;
  }

  function renderMega(snap, data) {
    const megaData = data?.mega || root.__PCP_INLINE_DATA__?.mega || null;
    const stones = megaData?.stones || [];
    const got = snap?.mega || {};
    const haveNMap = got.g || got.n || got.normal || {};
    const haveSMap = got.s || got.shiny || {};
    const ownedSet = new Set(Array.isArray(got.have) ? got.have : []);
    let haveNCount = 0;
    let haveSCount = 0;
    const rows = stones.map((st) => {
      const key = st.k || st.key || st.gem;
      const haveN = !!(haveNMap[key] || ownedSet.has(key));
      const haveS = !!(haveSMap[key]);
      if (haveN) haveNCount++;
      if (haveS) haveSCount++;
      const zh = st.zh || st.n || key;
      const where = st.at ? (Array.isArray(st.at) ? st.at.slice(0, 2).join(' / ') : String(st.at)) : (st.spot || st.zone || '');
      const when = st.when ? (' · 时段:' + st.when) : '';
      const status = (haveN ? '普通✓ ' : '普通✗ ') + (haveS ? '异色✓' : '异色✗');
      return (
        '<div class="pcp-kv-box">' +
        '<div class="k">' + esc(zh) + (where ? ' <span style="opacity:.7;font-weight:400">(' + esc(where + when) + ')</span>' : '') + '</div>' +
        '<div class="v" style="color:' + (haveN && haveS ? 'var(--pcp-accent-emerald)' : 'inherit') + '">' + status + '</div>' +
        '</div>'
      );
    }).join('');
    return (
      '<div class="pcp-card"><div class="pcp-card-hd"><span class="pcp-card-title">💎 超级石独立页</span>' +
      '<span class="pcp-badge-em">普通 ' + haveNCount + '/' + stones.length + ' · 异色 ' + haveSCount + '/' + stones.length + '</span></div>' +
      '<div class="pcp-mega-grid">' + (rows || '<div class="pcp-skeleton">正在加载超级石数据…</div>') + '</div></div>'
    );
  }

  function renderPichu(snap, data) {
    const pichu = root.PCP_PICHU;
    const liveKey = data?.live?.key || root.__PCP_INLINE_DATA__?.live?.key || root.PCP_RNG?.CS_HASH_KEY || [24348, 41597, 15337, 49222];
    const pens = snap?.pension?.mons || snap?.pension?.pens || [];
    const eggs = snap?.pension?.eggs || [];
    let detailHtml = '';
    try {
      if (pichu?.owned) {
        const owned = pichu.owned(snap);
        detailHtml += '<div class="pcp-kv-box"><div class="k">刺刺耳皮丘图鉴</div><div class="v">' +
          (owned ? '普通' + (owned.n ? '✓' : '✗') + ' · 异色' + (owned.s ? '✓' : '✗') : '未拥有') + '</div></div>';
      }
      if (pichu?.plan) {
        const pl = pichu.plan(snap, liveKey);
        if (pl) {
          detailHtml += '<div class="pcp-kv-box"><div class="k">下一次刺刺耳窗口</div><div class="v">' +
            esc(pl.count ? ('第 ' + pl.count + ' 颗蛋（蛋序 #' + pl.target + '）') : (pl.note || '常规孵蛋追踪中')) + '</div></div>';
        }
      }
      if (pichu?.futureEggs207 && snap?.seed) {
        const fut = pichu.futureEggs207(snap, liveKey, 12);
        if (Array.isArray(fut) && fut.length) {
          detailHtml += '<div style="display:flex;flex-wrap:wrap;gap:5px;margin-top:6px">' +
            fut.slice(0, 12).map((e, i) =>
              '<span class="pcp-mon-chip">#' + (i + 1) + ' ' +
              (e.spiky ? '<b style="color:var(--pcp-accent-amber)">刺刺耳!</b>' : '普通') +
              (e.shiny ? ' <b style="color:var(--pcp-accent-emerald)">闪!</b>' : '') + '</span>'
            ).join('') + '</div>';
        }
      }
    } catch (e) {
      detailHtml += '<div class="pcp-card-sub">刺刺耳追踪提示：' + esc(e.message || e) + '</div>';
    }
    return (
      '<div class="pcp-card"><div class="pcp-card-hd"><span class="pcp-card-title">⚡ 刺刺耳皮丘与培育屋孵蛋预测</span>' +
      '<span class="pcp-badge-em">在槽蛋 ' + eggs.length + ' · 寄养 ' + pens.length + '</span></div>' +
      '<div class="pcp-stack">' + detailHtml +
      '<div class="pcp-card-sub">产蛋前培育屋只放皮卡丘或雷丘 + 百变怪，期间别领奖励蛋占掉蛋序。</div>' +
      '</div></div>'
    );
  }

  function renderGiant(snap, data) {
    const gc = data?.giantCarry || root.__PCP_INLINE_DATA__?.giantCarry || null;
    const team = (snap?.team || []).map(String);
    const mons = snap?.mons || [];
    const carry = mons.find((m) => String(m.u) === team[0]);
    const trainees = team.slice(1, 6).map((u) => mons.find((m) => String(m.u) === u)).filter(Boolean);
    const smart = root.PCP_STATS_CANDY?.calculateFloatingCandyLine?.(snap, {});
    const lines = trainees.map((m, i) => {
      const name = spName(m.i, data);
      const p = smart?.passengers?.find((x) => String(x.uid) === String(m.u));
      const eta = p
        ? (p.reachedGreen ? ' · 已到绿线 Lv.' + p.greenLine : ' · 距绿线 Lv.' + p.greenLine + ' 约 ' + p.etaMinutes + '分')
        : '';
      return '<div class="pcp-kv-box"><div class="k">乘客' + (i + 1) + (m.s ? ' ✦异色' : ' 普通') + '</div><div class="v">' +
        esc(name) + ' Lv.' + (m.l || 1) + '·' + (m.r || 0) + '阶' + esc(eta) + '</div></div>';
    }).join('');
    const topCarries = (gc?.obtainableTop40 || []).slice(0, 8).map((c, idx) =>
      '<span class="pcp-mon-chip">#' + (idx + 1) + ' ' + esc(spName(c.id || c.i, data)) +
      (c.winPct != null ? ' ' + c.winPct + '%' : (c.ms != null ? ' ' + (c.ms / 1000).toFixed(1) + 's' : '')) + '</span>'
    ).join('');
    return (
      '<div class="pcp-card"><div class="pcp-card-hd"><span class="pcp-card-title">🗻 巨人洞窟一拖五</span>' +
      '<span class="pcp-badge-em">纯手动辅助</span></div>' +
      '<div class="pcp-kv-box"><div class="k">当前1号位车头</div><div class="v">' +
      esc(carry ? spName(carry.i, data) + ' Lv.' + (carry.l || 1) + '·' + (carry.r || 0) + '阶' : '未设置') +
      '</div></div>' + lines +
      (topCarries ? '<div style="margin-top:8px"><div class="pcp-card-sub" style="margin-bottom:4px">推荐高速车头（巨人洞窟 83 关）</div><div class="pcp-lineup-wrap">' + topCarries + '</div></div>' : '') +
      '</div>'
    );
  }

  function renderLeague(snap, data) {
    const guides = data?.guides || root.__PCP_INLINE_DATA__?.guides || null;
    const legendsRaw = guides?.legends; const legends = Array.isArray(legendsRaw) ? legendsRaw : (legendsRaw && typeof legendsRaw === 'object' ? Object.entries(legendsRaw).map(([k, v]) => ({ key: k, ...(v && typeof v === 'object' ? v : { name: String(v) }) })) : []);
    const elite = snap?.elite || {};
    const clearedKeys = Object.keys(elite).filter((k) => elite[k] === true || elite[k]?.done || elite[k]?.cleared);
    const rows = legends.slice(0, 20).map((lg) => {
      const id = lg.id || lg.boss || lg.foe;
      const done = !!(elite[lg.key] || elite[id] || elite[String(id)]);
      return '<div class="pcp-kv-box"><div class="k">' + esc(lg.name || spName(id, data)) + '</div><div class="v">' +
        (done ? '已通关 ✓' : '待挑战') + '</div></div>';
    }).join('');
    return (
      '<div class="pcp-card"><div class="pcp-card-hd"><span class="pcp-card-title">🏟️ 联盟精英与传说挑战</span>' +
      '<span class="pcp-badge-em">已清 ' + clearedKeys.length + ' / ' + (legends.length || Object.keys(elite).length) + '</span></div>' +
      '<div class="pcp-stack">' + (rows || '<div class="pcp-card-sub">联盟进度已同步：已记录 ' + Object.keys(elite).length + ' 项。</div>') + '</div></div>'
    );
  }

  function renderStory(snap, data) {
    const storyData = data?.story || root.__PCP_INLINE_DATA__?.story || null;
    const chapters = storyData?.chapters || [];
    const st = snap?.story || {};
    const unlocked = +(st.unlocked ?? st.chapter ?? snap?.cur?.chapter ?? 0);
    const badges = Array.isArray(st.badges) ? st.badges : [];
    const nextCh = chapters[unlocked] || chapters[Math.max(0, unlocked - 1)] || null;
    return (
      '<div class="pcp-card"><div class="pcp-card-hd"><span class="pcp-card-title">🗺️ 主线通关进度</span>' +
      '<span class="pcp-badge-em">第 ' + unlocked + ' / ' + (chapters.length || 102) + ' 章</span></div>' +
      '<div class="pcp-kv-box"><div class="k">已获徽章</div><div class="v">' + badges.length + ' 枚' + (badges.length ? '（' + esc(badges.slice(0, 8).join(', ')) + '）' : '') + '</div></div>' +
      (nextCh ? '<div class="pcp-kv-box"><div class="k">下一关参考</div><div class="v">' + esc(nextCh.name || nextCh.region || ('第 ' + (unlocked + 1) + ' 章')) + (nextCh.cap ? ' · 等级上限 Lv.' + nextCh.cap : '') + '</div></div>' : '') +
      '<div class="pcp-kv-box"><div class="k">已解锁地区</div><div class="v">' + esc((snap?.travelTo || ['kanto']).join(' / ')) + '</div></div>' +
      '</div>'
    );
  }

  function renderFarm(snap, data) {
    const farm = data?.farm || root.__PCP_INLINE_DATA__?.farm || null;
    const money = snap?.money;
    const moneyList = (farm?.money || []).slice(0, 8).map((r, i) =>
      '<div class="pcp-kv-box"><div class="k">#' + (i + 1) + ' ' + esc(r.name || r.zone || r.label || JSON.stringify(r).slice(0, 30)) + '</div>' +
      '<div class="v">' + esc(r.rate || r.perHour || r.note || (r.money ? r.money + ' ₽/h' : '')) + '</div></div>'
    ).join('');
    const tips = (farm?.tips || []).slice(0, 5).map((t) => '<div class="pcp-card-sub">• ' + esc(typeof t === 'string' ? t : (t.text || t.title || '')) + '</div>').join('');
    return (
      '<div class="pcp-card"><div class="pcp-card-hd"><span class="pcp-card-title">📈 挂机收益与刷钱路线</span>' +
      '<span class="pcp-badge-em">现金 ' + (Number.isFinite(+money) ? Math.round(+money).toLocaleString() : '待同步') + ' ₽</span></div>' +
      '<div class="pcp-stack">' + (moneyList || '<div class="pcp-card-sub">正在加载刷钱路线数据…</div>') + tips + '</div></div>'
    );
  }

  function renderCasino(snap) {
    const plan = root.PCP_SLOT_TURBO?.getPlanForSnap?.(snap, root.document);
    const coins = snap?.casino?.coins;
    const money = snap?.money;
    const pushNext = root.PCP_SLOT_PLANNER?.predictNextPushSkyDrops?.(snap, 3) || [];
    const pickLines = (plan?.picks || []).slice(0, 6).map((p) =>
      '<div class="pcp-kv-box"><div class="k">老虎机 ×' + p.bet + ' (' + p.steps + ' 把)</div><div class="v">预计 +' + Math.round(p.coinsOut || 0) + ' 币</div></div>'
    ).join('');
    return (
      '<div class="pcp-card"><div class="pcp-card-hd"><span class="pcp-card-title">🎰 游戏城预算与收益面板</span>' +
      '<span class="pcp-badge-em">代币 ' + (Number.isFinite(+coins) ? Math.round(+coins) : 0) + '</span></div>' +
      '<div class="pcp-kv-box"><div class="k">现金</div><div class="v">' + (Number.isFinite(+money) ? Math.round(+money).toLocaleString() + ' ₽' : '待同步') + '</div></div>' +
      '<div class="pcp-kv-box"><div class="k">老虎机最优规划</div><div class="v">' +
      (plan ? ('共 ' + plan.totalSpins + ' 把 · 预计 +' + Math.round(plan.totalCoins || 0) + ' 代币') : '预算不足 1 把') + '</div></div>' +
      pickLines +
      (pushNext.length ? '<div class="pcp-kv-box"><div class="k">推币机天降预告</div><div class="v">' + esc(pushNext.map(x => '#' + x.at + ' ' + (x.label || x.item || '')).join(' · ')) + '</div></div>' : '') +
      '</div>'
    );
  }

  function renderPage(pageId, snap, data) {
    switch (pageId) {
      case 'mega': return renderMega(snap, data);
      case 'pichu': return renderPichu(snap, data);
      case 'giant': return renderGiant(snap, data);
      case 'league': return renderLeague(snap, data);
      case 'story': return renderStory(snap, data);
      case 'farm': return renderFarm(snap, data);
      case 'casino': return renderCasino(snap);
      default: return '<div class="pcp-skeleton">未知旧页</div>';
    }
  }

  function renderHub(activeId, snap, data) {
    const tabs = PAGES.map((p) =>
      '<button type="button" class="pcp-btn-ghost' + (p.id === activeId ? ' is-running' : '') +
      '" data-classic-page="' + p.id + '">' + p.icon + ' ' + p.label + '</button>'
    ).join('');
    return (
      '<div class="pcp-stack">' +
      '<div class="pcp-card"><div class="pcp-card-hd"><span class="pcp-card-title">📂 对照旧版接回的页面</span>' +
      '<span class="pcp-badge-warn">纯手动辅助</span></div>' +
      '<div style="display:flex;flex-wrap:wrap;gap:6px">' + tabs + '</div></div>' +
      renderPage(activeId || 'mega', snap, data) +
      '</div>'
    );
  }

  root.PCP_CLASSIC_PAGES = Object.freeze({
    PAGES,
    renderHub,
    renderPage,
    readSnap,
    version: '4.0.1'
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
