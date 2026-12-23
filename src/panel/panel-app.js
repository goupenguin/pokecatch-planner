/**
 * Poke'Catch Planner v4.0.0 — Unified Native-Grade Dark Hi-Tech Dashboard (`panel-app.js`)
 * Mounts seamlessly BOTH inside `#screen-hitech` (in-game 0ms view) AND `panel/panel.html` (standalone).
 *
 * 5 Crisp Top-Level Tabs (Single Segmented Bar ONLY — ZERO nested double sub-tabs!):
 *   1. `guide`    — 「培养指南」 (#1 Centerpiece View: Morning Overview + Candy Budget Allocator + 5 Concrete-Reward Pillars + 一宠多用 + 1-2 Mystery Candy Taste Snipes)
 *   2. `best`     — 「最优解」   (Underground w/ FriendLend fb, Pokéblock Red/Blue + 16 bosses + seeded order, Candy Factory Avg vs Today + Deep Verify, Daily Shiny Raid 2+4)
 *   3. `snipe`    — 「闪光狙击」 (Full-Auto vs Default mode + Now/+1h/+2h Weather Comparison Table + Offline Boss 5-10m Reroll)
 *   4. `forecast` — 「未来前瞻」 (Honest Daily Shiny Raids today+history, megaNext preview, 4-Week Battle Tower, 7-Day Weather/Rare Zones)
 *   5. `settings` — 「设置」     (Scale/Layout, Local 3-Snapshot Auto-Backup, 3-line What's New, Remote JSON Hot-Update status, 1-Click Self-Diagnostic Copy)
 */
(function (root) {
  'use strict';

  const LS_SNIPE_MODE = 'pcp_v4_snipe_mode';

  const TABS = Object.freeze([
    { id: 'guide', label: '📈 培养指南' },
    { id: 'best', label: '🏆 最优解' },
    { id: 'snipe', label: '✨ 闪光狙击' },
    { id: 'forecast', label: '🗓️ 未来前瞻' },
    { id: 'classic', label: '📂 旧功能页' },
    { id: 'settings', label: '⚙️ 设置' }
  ]);

  let activeHost = null;
  let activeTab = 'guide';
  let classicPageId = 'mega';
  let snipeMode = loadSnipeMode();
  let state = {
    loading: false,
    deepRunning: false,
    deepLabel: '',
    toast: '',
    guide: null,
    ug: null,
    ugGrad: null,
    blocToday: null,
    blocGrad: null,
    candyToday: null,
    candyDeep: null,
    dailyRaid: null,
    snipePlan: null,
    forecast: null,
    vaultSnapshots: [],
    diagnosticText: '',
    classicData: null,
    syncCfg: null,
    syncState: null
  };

  function loadSnipeMode() {
    try {
      const m = root.localStorage?.getItem(LS_SNIPE_MODE);
      return m === 'auto' ? 'auto' : 'default';
    } catch (_) {
      return 'default';
    }
  }

  function saveSnipeMode(mode) {
    snipeMode = mode === 'auto' ? 'auto' : 'default';
    try {
      root.localStorage?.setItem(LS_SNIPE_MODE, snipeMode);
    } catch (_) {}
  }

  function esc(s) {
    return String(s ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function iconHtml(id, shiny = false, size = 26, name = '') {
    if (root.PCP_MON_ICON) {
      return root.PCP_MON_ICON.renderIconHtml(id, { shiny, size, name });
    }
    return `<span class="pcp-mon-ic" style="width:${size}px;height:${size}px">#${id}</span>`;
  }

  function chipHtml(mon, size = 22) {
    if (root.PCP_MON_ICON) {
      return root.PCP_MON_ICON.renderMonChipHtml(mon, { size });
    }
    return `<span class="pcp-mon-chip">#${mon?.id || mon?.i}</span>`;
  }

  function requestWorker(action, payload = {}) {
    if (root.PCP_V4?.requestCompute) {
      return root.PCP_V4.requestCompute(action, payload);
    }
    const ext = root.browser || root.chrome;
    const A = root.PCP_ACTIONS;
    if (ext?.runtime?.sendMessage && A) {
      const req = A.createRequest(action, payload);
      return new Promise((resolve, reject) => {
        ext.runtime.sendMessage(req, (res) => {
          if (ext.runtime.lastError) return reject(new Error(ext.runtime.lastError.message));
          if (!res?.ok) return reject(new Error(res?.error?.message || 'Worker error'));
          resolve(res);
        });
      });
    }
    return Promise.reject(new Error('Compute bridge unavailable'));
  }

  function readLiveSnap() {
    if (root.PCP_V4?.getSnapshot) return root.PCP_V4.getSnapshot();
    try {
      const raw = root.localStorage?.getItem('gachamon-save-v1');
      if (raw && root.PCP_SAVE_SLIM?.slimFromRaw) return root.PCP_SAVE_SLIM.slimFromRaw(raw);
    } catch (_) {}
    return null;
  }

  async function refreshAllData(force = false) {
    const snap = readLiveSnap();
    const A = root.PCP_ACTIONS?.ACTIONS;
    if (!A) {
      // Still paint shell so 高科技 / 闪光狙击 never open to a blank screen.
      if (!state.guide) {
        state.toast = '计算桥未就绪，先显示本地壳';
      }
      render();
      return;
    }

    // 0ms Instant Open from precomputed bundle or native-cards shared state!
    const shared = root.PCP_NATIVE_CARDS?.getSharedState?.();
    if (!force && shared) {
      if (shared.guide && !state.guide) state.guide = shared.guide;
      if (shared.forecast && !state.forecast) state.forecast = shared.forecast;
      if (shared.candyToday && !state.candyToday) state.candyToday = shared.candyToday;
      if (shared.blocToday && !state.blocToday) state.blocToday = shared.blocToday;
      if (shared.ug && !state.ug) state.ug = shared.ug;
      if (shared.dailyRaid && !state.dailyRaid) state.dailyRaid = shared.dailyRaid;
    }
    const instant = !force && snap ? root.PCP_IDLE_SCHEDULER?.readInstantBundle?.(snap) : null;
    if (instant?.bundle) {
      state.guide ||= (instant.bundle.cultivationGuide ? (root.PCP_IDLE_SCHEDULER?.hydrateGuideWithTower?.(instant.bundle.cultivationGuide, snap) || instant.bundle.cultivationGuide) : null);
      state.forecast ||= instant.bundle.forecast || null;
      state.candyToday ||= instant.bundle.candyLight || null;
      state.blocToday ||= instant.bundle.pokeblockToday || null;
      state.ug ||= instant.bundle.underground || null;
      state.dailyRaid ||= instant.bundle.dailyRaid || null;
    }

    if (root.PCP_LOCAL_VAULT?.listSnapshots) {
      state.vaultSnapshots = await root.PCP_LOCAL_VAULT.listSnapshots().catch(() => []);
    }

    render();

    if (!snap) return;
    state.loading = true;

    try {
      const [guideR, foreR, ugR, ugGradR, blocR, blocGradR, candyR, raidR, snipeR] = await Promise.all([
        requestWorker(A.COMPUTE_CULTIVATION_GUIDE, { snap, force }).catch(() => null),
        requestWorker(A.COMPUTE_FORECAST, { snap, force }).catch(() => null),
        requestWorker(A.COMPUTE_UG_SOLVE, { snap, force }).catch(() => null),
        requestWorker(A.COMPUTE_UG_SOLVE, { graduation: true, scope: 'obtainable' }).catch(() => null),
        requestWorker(A.COMPUTE_BLOC_TODAY, { snap, force }).catch(() => null),
        requestWorker(A.COMPUTE_BLOC_GRAD, { scope: 'obtainable' }).catch(() => null),
        requestWorker(A.COMPUTE_CANDY_LIGHT, { snap, includeAverageSplit: true, force }).catch(() => null),
        requestWorker(A.COMPUTE_RAID_DAILY, { snap, force }).catch(() => null),
        requestWorker(A.COMPUTE_SNIPE_PLAN, { snap, mode: snipeMode, force }).catch(() => null)
      ]);

      if (guideR?.result) state.guide = root.PCP_IDLE_SCHEDULER?.hydrateGuideWithTower?.(guideR.result, snap) || guideR.result;
      if (foreR?.result) state.forecast = foreR.result;
      if (ugR?.result) state.ug = ugR.result;
      if (ugGradR?.result) state.ugGrad = ugGradR.result;
      if (blocR?.result) state.blocToday = blocR.result;
      if (blocGradR?.result) state.blocGrad = blocGradR.result;
      if (candyR?.result) state.candyToday = candyR.result;
      if (raidR?.result) state.dailyRaid = raidR.result;
      if (snipeR?.result) state.snipePlan = snipeR.result;

      // Standalone Userscript fallback: run full real solver with inline data (not a light stub!)
      if (!state.guide && root.PCP_SOLVER_CULTIVATION?.solveCultivationGuide) {
        try {
          const inline = root.__PCP_INLINE_DATA__ || {};
          const spRaw = inline.species || root.__PCP_INLINE_SPECIES__ || null;
          const fullData = {
            species: spRaw,
            mega: inline.mega || state.classicData?.mega || null,
            live: inline.live || state.classicData?.live || null,
            tower: inline.tower || null,
            taste: inline.taste || null,
            bloc: inline.bloc || null,
            moves: inline.moves || null,
            serverDaily: root.PCP_DAY_TOPICS?.getServerDaily?.(snap) || snap.serverDaily || null
          };
          state.guide = root.PCP_SOLVER_CULTIVATION.solveCultivationGuide(snap, fullData);
          if (state.guide && root.PCP_IDLE_SCHEDULER?.hydrateGuideWithTower) {
            state.guide = root.PCP_IDLE_SCHEDULER.hydrateGuideWithTower(state.guide, snap);
          }
        } catch (err) {
          console.warn('[PCP v4] local cultivation solve fallback failed:', err);
        }
      }
      if (!state.guide && root.PCP_STATS_CANDY?.calculateFloatingCandyLine) {
        const smart = root.PCP_STATS_CANDY.calculateFloatingCandyLine(snap, {});
        state.guide = {
          kind: 'cultivation_guide_local',
          excludedGraduatedCount: 0,
          morningOverview: {
            today: snap.today,
            candyTopicLabel: (function () {
              const daily = root.PCP_DAY_TOPICS?.getServerDaily?.(snap) || snap.serverDaily || null;
              const ty = daily?.candyToday || snap.candy?.run?.type || null;
              const zh = root.PCP_SOLVER_CANDY?.CANDY_TYPE_ZH?.[ty] || root.PCP_DAY_TOPICS?.CANDY_TYPE_ZH?.[ty];
              return zh ? ('今日属性：' + zh) : (ty ? ('今日属性：' + ty) : '今日属性：同步中…');
            })(),
            blocTopicLabel: (function () {
              const daily = root.PCP_DAY_TOPICS?.getServerDaily?.(snap) || snap.serverDaily || null;
              const b = daily?.blocToday;
              if (b && b.boss) {
                const name = root.PCP_MON_ICON?.nameOf?.(b.boss) || ('#' + b.boss);
                const taste = b.taste === 'atk' ? '红色攻击' : b.taste === 'spa' ? '蓝色特攻' : (b.taste || '');
                return name + (taste ? (' · ' + taste) : '');
              }
              return '红/蓝方块优先备战';
            })(),
            dailyShinyLabel: '好友可借 ' + (snap.borrowedMons || []).filter(m => m.unlocked).length + ' 只',
            topTonightPicks: []
          },
          budgetAllocator: { bag: smart.stock, reserveWarning: '等待全量培养计算…', recommendedCombo: [] },
          pillars: [],
          mysteryCandySnipes: [],
          relayPrompt: { active: false, readyToSwapOut: [] },
          smartCandy: smart,
          completionRegistry: { completedModules: [], completedDailies: [] }
        };
      }
      // Also load pcpSync config/state from extension storage if available
      const extSt = (root.browser || root.chrome)?.storage?.local;
      if (extSt?.get) {
        try {
          const so = await new Promise((res) => extSt.get(['pcpSync', 'pcpSyncState'], (o) => res(o || {})));
          state.syncCfg = so.pcpSync || null;
          state.syncState = so.pcpSyncState || null;
        } catch (_) {}
      }
    } finally {
      state.loading = false;
      render();
    }
  }

  // =========================================================================
  // TAB 1: 「培养指南」 (#1 CENTERPIECE VIEW)
  // =========================================================================
  function renderGuideTab() {
    const g = state.guide;
    if (!g) {
      return `<div class="pcp-skeleton">正在读取只读存档并生成今日五维培养指南…</div>`;
    }

    const mo = g.morningOverview || {};
    const ba = g.budgetAllocator || {};
    const relay = g.relayPrompt;
    const comp = g.completionRegistry;

    const topTonightHtml = (mo.topTonightPicks || []).map(p =>
      `<div class="pcp-pillar-row">` +
      iconHtml(p.id, p.shiny, 28, p.name) +
      `<div class="pcp-mon-title"><div class="nm">${esc(p.name)} <span class="pcp-badge-em">${esc(p.pillarLabel || '')}</span>` +
      (p.crossModes?.length >= 2 ? `<span class="pcp-tag-multi">多用:${esc(p.crossModes.join('+'))}</span>` : '') +
      `</div><div class="lv">${esc(p.actionLabel)}</div></div>` +
      `<div class="pcp-gain-text">→ ${esc(p.concreteRewardText)}</div>` +
      `<span class="pcp-cost-pill">${esc(p.costText)}</span>` +
      `</div>`
    ).join('');

    const morningCard =
      `<section class="pcp-card is-hero">` +
      `<div class="pcp-card-hd">` +
      `<span class="pcp-card-title">🌅 今日早间总览与今晚冲刺首推 (${esc(mo.today || '')})</span>` +
      `<span class="pcp-badge-em">已自动剔除满配毕业 ${g.excludedGraduatedCount || 0} 只</span>` +
      `</div>` +
      `<div class="pcp-kv-strip" style="margin-bottom:8px">` +
      `<div class="pcp-kv-box"><div class="k">今日糖果工厂</div><div class="v">${esc(mo.candyTopicLabel || '今日属性：同步中…')}</div></div>` +
      `<div class="pcp-kv-box"><div class="k">今日能量方块</div><div class="v">${esc(mo.blocTopicLabel || '红/蓝优先')}</div></div>` +
      `<div class="pcp-kv-box"><div class="k">异色团战与好友</div><div class="v">${esc(mo.dailyShinyLabel || '就绪')}</div></div>` +
      (mo.megaNextLabel ? `<div class="pcp-kv-box"><div class="k">下周超团预告</div><div class="v" style="color:var(--pcp-accent-amber)">${esc(mo.megaNextLabel)}</div></div>` : '') +
      `</div>` +
      (topTonightHtml || `<div class="pcp-card-sub">当前队伍核心培养已完成或等待糖果补充</div>`) +
      `</section>`;

    const relayHtml = relay?.active && relay.readyToSwapOut?.length
      ? `<section class="pcp-card" style="border-color:rgba(251,191,36,0.4)">` +
        `<div class="pcp-card-hd"><span class="pcp-card-title">🔔 挂机满级接力提醒</span><span class="pcp-badge-warn">避免经验空转</span></div>` +
        `<div style="display:flex;align-items:center;flex-wrap:wrap;gap:6px">` +
        `<span>当前主队 <b>${esc(relay.readyToSwapOut[0].name)}</b> ${esc(relay.readyToSwapOut[0].reason)}</span>` +
        (relay.suggestedNextTrainee
          ? `<span>→ 建议立刻换上 #1 接力：${chipHtml(relay.suggestedNextTrainee)} <b style="color:var(--pcp-accent-emerald)">${esc(relay.suggestedNextTrainee.concreteRewardText)}</b></span>`
          : '') +
        `</div></section>`
      : '';

    const comboRows = (ba.recommendedCombo || []).map(c =>
      `<span class="pcp-mon-chip">` +
      iconHtml(c.id, c.shiny, 22, c.name) +
      `<b>${esc(c.name)}</b>` +
      `<span style="color:var(--pcp-accent-emerald)">${esc(c.actionLabel)}</span>` +
      `<span style="color:var(--pcp-accent-amber)">(${esc(c.costText)})</span>` +
      `</span>`
    ).join('');

    const budgetCard =
      `<section class="pcp-card">` +
      `<div class="pcp-card-hd">` +
      `<span class="pcp-card-title">🍬 手头糖果预算最优分配</span>` +
      `<span class="pcp-card-sub">背包: 神奇糖×${ba.bag?.rare || 0} · 经验大×${ba.bag?.big || 0} · XL×${ba.bag?.xl || 0} · M×${ba.bag?.m || 0}</span>` +
      `</div>` +
      `<div style="font-size:11.5px;color:var(--pcp-accent-amber);margin-bottom:6px">⚠️ ${esc(ba.reserveWarning || '')}</div>` +
      (comboRows
        ? `<div class="pcp-lineup-wrap">${comboRows}</div>`
        : `<div class="pcp-card-sub">当前可支配经验糖不足单只跨档，建议今晚先收糖厂与地下日常</div>`) +
      `</section>`;

    const pillarsHtml = (g.pillars || []).map((p) => {
      const rows = (p.rows || []).map((r, idx) => {
        const bottleClass = r.bottleneck === '缺升阶' ? 'pcp-tag-bottle is-rank' : 'pcp-tag-bottle';
        return (
          `<div class="pcp-pillar-row">` +
          `<span style="flex:0 0 auto;padding:2px 6px;border-radius:6px;background:rgba(148,163,184,0.16);font-size:11px;font-weight:700;color:var(--pcp-text-secondary)">#${idx + 1}</span>` +
          iconHtml(r.id, r.shiny, 28, r.name) +
          `<div class="pcp-mon-title">` +
          `<div class="nm">${esc(r.name)} ${r.shiny ? '<span class="pcp-badge-em" style="background:rgba(251,191,36,0.18);color:#fbbf24">✦ 异色</span>' : '<span class="pcp-badge-em" style="opacity:.72">普通</span>'} <span class="${bottleClass}">${esc(r.bottleneck || '缺经验')}</span>` +
          (r.crossModeBadge ? `<span class="pcp-tag-multi">${esc(r.crossModeBadge)}</span>` : '') +
          `</div>` +
          `<div class="lv">Lv.${r.level}·${r.rank}阶 → ${esc(r.actionLabel)}</div>` +
          `</div>` +
          `<div class="pcp-gain-text">${esc(r.concreteRewardText)}</div>` +
          `<span class="pcp-cost-pill">${esc(r.costText)}</span>` +
          `</div>`
        );
      }).join('');

      const sweepNote = p.oneTeamAllTiers
        ? `<div style="margin-top:6px;font-size:11px;color:var(--pcp-accent-blue)">✦ 6档传说/超级团战一队通吃校验：` +
          p.oneTeamAllTiers.tiers.map(t => `${t.label} ${t.winPct}%`).join(' · ') + `</div>`
        : '';
      const comboNote = p.topCombo?.summary
        ? `<div style="margin-top:6px;font-size:11.5px;color:var(--pcp-accent-amber)">🧩 ${esc(p.topCombo.summary)}</div>`
        : '';

      return (
        `<section class="pcp-card">` +
        `<div class="pcp-card-hd">` +
        `<span class="pcp-card-title">${esc(p.title)}</span>` +
        `<span class="pcp-card-sub">${esc(p.subtitle)} · 前10</span>` +
        `</div>` +
        (rows || `<div class="pcp-card-sub">本模式主力均已满配毕业（已自动隐藏）</div>`) +
        comboNote +
        sweepNote +
        `</section>`
      );
    }).join('');

    const snipes = g.mysteryCandySnipes || [];
    let rainbowHtml = '';
    try {
      const snapLive = readLiveSnap();
      if (snapLive && root.PCP_TASTE_ROUTE?.careTaste) {
        const spRaw = root.__PCP_INLINE_DATA__?.species?.sp || root.__PCP_INLINE_SPECIES_MAP__ || root.PCP_MON_ICON?._speciesMap || {};
        const keyUids = [];
        const seenU = new Set();
        for (const p of (g.pillars || [])) {
          for (const r of (p.rows || []).slice(0, 3)) {
            if (r.uid && !seenU.has(String(r.uid))) { seenU.add(String(r.uid)); keyUids.push(String(r.uid)); }
          }
        }
        const monsByUid = new Map((snapLive.mons || []).map(m => [String(m.u), m]));
        const items = [];
        for (const uid of keyUids.slice(0, 6)) {
          const m = monsByUid.get(uid);
          if (!m) continue;
          const sp = spRaw[m.i] || spRaw[String(m.i)] || null;
          const ct = root.PCP_TASTE_ROUTE.careTaste(m, sp, snapLive);
          if (!ct) continue;
          const name = root.PCP_MON_ICON?.nameOf?.(m.i) || ('#' + m.i);
          const steps = (ct.route?.preview || []).map(x => '#' + x.step + ' ' + x.text).join(' → ');
          items.push(
            '<div class="pcp-kv-box">' +
            '<div class="k">' + esc(name) + (m.s ? ' ✦异色' : ' 普通') + ' · 推荐 ' + esc(ct.goalText) + '</div>' +
            '<div class="v">' + esc(ct.rainbowText) + ' · ' + esc(ct.blockText) +
            (steps ? '<div style="font-size:10.5px;opacity:.78;font-weight:400">' + esc(steps) + '</div>' : '') +
            '</div></div>'
          );
        }
        if (items.length) {
          rainbowHtml =
            '<section class="pcp-card">' +
            '<div class="pcp-card-hd"><span class="pcp-card-title">🌈 彩虹能量方块与口味洗练预判</span>' +
            '<span class="pcp-card-sub">精确推演下一批 +升/-降 与所需彩虹糖</span></div>' +
            '<div class="pcp-stack">' + items.join('') + '</div></section>';
        }
      }
    } catch (_) {}
    const snipeCard =
      `<section class="pcp-card">` +
      `<div class="pcp-card-hd">` +
      `<span class="pcp-card-title">🎲 1–2 颗神秘糖果狙击红/蓝口味名单</span>` +
      `<span class="pcp-card-sub">基于 fixedRoll("taste", uid:td) 精确推演</span>` +
      `</div>` +
      (snipes.length
        ? `<div class="pcp-lineup-wrap">` +
          snipes.map(s =>
            `<span class="pcp-mon-chip">` +
            iconHtml(s.id, s.shiny, 22, s.name) +
            `<b>${esc(s.name)}</b>` +
            `<span style="color:${s.targetColor === 'red' ? '#f87171' : '#38bdf8'};font-weight:700">${esc(s.label)}</span>` +
            `</span>`
          ).join('') +
          `</div>`
        : `<div class="pcp-card-sub">当前高种族主力暂无需1-2颗神秘糖洗红/蓝口味的目标</div>`) +
      `</section>`;

    const completedItems = [
      ...(comp?.completedModules || []).map(m => `${m.label}(${m.current}/${m.total})`),
      ...(comp?.completedDailies || []).map(d => d.label)
    ];
    const doneFooter = completedItems.length
      ? `<details class="pcp-done-toggle"><summary>✓ 已完成 (${completedItems.length}) · 点击展开已毕业/已清日常</summary>` +
        `<div style="padding:6px 4px;color:var(--pcp-text-secondary)">${esc(completedItems.join(' · '))}</div></details>`
      : '';

    return (
      `<div class="pcp-stack">` +
      morningCard +
      relayHtml +
      budgetCard +
      `<div class="pcp-grid-2">${pillarsHtml}</div>` +
      rainbowHtml +
      snipeCard +
      doneFooter +
      `</div>`
    );
  }

  // =========================================================================
  // TAB 2: 「最优解」 (Underground, Pokéblock, Candy Factory, Daily Shiny Raid)
  // =========================================================================
  function renderBestTab() {
    const ug = state.ug;
    const blocToday = state.blocToday?.solution;
    const blocGrad = state.blocGrad;
    const candy = state.candyDeep || state.candyToday;
    const avgSplit = state.candyToday?.averageBestSplit;
    const raid = state.dailyRaid;

    // 1. Underground Card (with FriendLend +fb%)
    const ugScheduleHtml = (ug?.schedule || ug?.optimal?.trips || ug?.trips || []).slice(0, 4).map((slot, idx) =>
      `<div style="padding:5px 0;border-bottom:1px solid var(--pcp-line-hair)">` +
      `<div style="display:flex;justify-content:space-between;font-size:11.5px;margin-bottom:3px">` +
      `<b>第 ${idx + 1} 队 · ${esc(slot.biomeZh || slot.biome || '地下')} (预计 ${Math.round(slot.expectedFloor || slot.floor || 0)} 层)</b>` +
      (slot.fb > 0 ? `<span class="pcp-badge-em">好友掉落 +${Math.round(slot.fb * 100)}%</span>` : `<span class="pcp-card-sub">自有阵容</span>`) +
      `</div>` +
      `<div class="pcp-lineup-wrap">${(slot.team || []).map(m => chipHtml(m, 22)).join('')}</div>` +
      `</div>`
    ).join('');

    const ugCard =
      `<section class="pcp-card">` +
      `<div class="pcp-card-hd"><span class="pcp-card-title">⛏️ 地下通道全局最优排队</span><span class="pcp-badge-em">计入好友借出与掉落加成</span></div>` +
      (ugScheduleHtml || `<div class="pcp-skeleton">正在求解地下最优三元组…</div>`) +
      `</section>`;

    // 2. Candy Factory Card (Avg vs Today Split + Active Party Included + Deep Verify)
    const candyCard =
      `<section class="pcp-card">` +
      `<div class="pcp-card-hd">` +
      `<span class="pcp-card-title">🍬 糖果工厂 · 今日最优 vs 平均最优</span>` +
      `<button type="button" class="pcp-btn-ghost" data-panel-act="candy-deep">${state.deepRunning ? esc(state.deepLabel || '校验中…') : '深度校验 (32趟)'}</button>` +
      `</div>` +
      (candy?.team?.length
        ? `<div><div style="font-size:11.5px;font-weight:700;color:var(--pcp-accent-emerald)">今日最优解 [${esc(candy.typeZh)}]：预计 ${candy.avgFloor} 层 → 神奇糖×${candy.rewards?.['rare-candy'] || 0} · 经验大×${candy.rewards?.['exp-candy-big'] || 0} · XL×${candy.rewards?.['exp-candy-xl'] || 0}（已含主队 ${candy.includedPartyMons?.length || 0} 只，绝不丢弃已有闪光）</div>` +
          `<div class="pcp-lineup-wrap">${candy.team.map(m => chipHtml(m, 22)).join('')}</div></div>` +
          (avgSplit?.team?.length
            ? `<div style="margin-top:8px;padding-top:6px;border-top:1px solid var(--pcp-line-hair)">` +
              `<div style="font-size:11.5px;font-weight:700;color:var(--pcp-accent-blue)">长期平均最优解（多日均值 ${avgSplit.avgFloor} 层）：</div>` +
              `<div class="pcp-lineup-wrap">${avgSplit.team.map(m => chipHtml(m, 20)).join('')}</div></div>`
            : '')
        : `<div class="pcp-skeleton">正在计算糖果工厂阵容…</div>`) +
      `</section>`;

    // 3. Pokéblock Card (Red & Blue prioritized + Today seeded order + 16 fixed bosses)
    const boss16Rows = (blocGrad?.bosses || []).slice(0, 16).map(b =>
      `<tr>` +
      `<td>${iconHtml(b.bossId, false, 22)} <b>${esc(root.PCP_MON_ICON?.nameOf(b.bossId) || '#' + b.bossId)}</b></td>` +
      `<td><span style="color:var(--pcp-accent-emerald)">${b.bestTeam?.stepLabel || ''}</span></td>` +
      `<td><div class="pcp-lineup-wrap">${(b.bestTeam?.ids || []).slice(0, 5).map(id => iconHtml(id, true, 20)).join('')}</div></td>` +
      `</tr>`
    ).join('');

    const blocCard =
      `<section class="pcp-card">` +
      `<div class="pcp-card-hd"><span class="pcp-card-title">🟥🟦 能量方块 · 红蓝优先与16首领种子排位</span><span class="pcp-badge-em">cardStats满战力隔离</span></div>` +
      (blocToday?.team?.length
        ? `<div style="margin-bottom:7px"><div style="font-size:11.5px;font-weight:700;color:var(--pcp-accent-amber)">今日种子最优顺位 (${esc(blocToday.stepLabel || '')} · 预计方块+${blocToday.got || 0} 神秘糖+${blocToday.rb || 0})：</div>` +
          `<div class="pcp-lineup-wrap">${blocToday.team.map(m => chipHtml(m, 20)).join('')}</div></div>`
        : '') +
      (blocGrad?.redBest
        ? `<div style="font-size:11.5px;margin-bottom:4px"><b style="color:#f87171">红色方块通用毕业10人</b>：${blocGrad.redBest.ids.map(id => iconHtml(id, true, 20)).join(' ')}</div>` +
          `<div style="font-size:11.5px;margin-bottom:6px"><b style="color:#38bdf8">蓝色方块通用毕业10人</b>：${blocGrad.blueBest.ids.map(id => iconHtml(id, true, 20)).join(' ')}</div>`
        : '') +
      (boss16Rows
        ? `<details class="pcp-done-toggle"><summary>查看全部 16 只固定首领毕业表 ▾</summary>` +
          `<table class="pcp-table" style="margin-top:6px"><thead><tr><th>首领</th><th>可达阶段</th><th>核心前5主力</th></tr></thead><tbody>${boss16Rows}</tbody></table></details>`
        : '') +
      `</section>`;

    // 4. Daily Shiny Raid Card (2 Own + up to 4 Lent Friend Mons + Own-Only Fallback)
    const raidOpt = raid?.optimal;
    const raidOwnFallback = raid?.ownOnlyFallback;
    const raidCard =
      `<section class="pcp-card">` +
      `<div class="pcp-card-hd"><span class="pcp-card-title">🌟 每日异色团体战 (2自选 + 最多4好友借用)</span>` +
      `<span class="pcp-badge-em">${raid?.usedFriendLend ? `已借用好友 ${raidOpt?.counts?.borrowed || 0} 只` : '自有+NPC保底'}</span></div>` +
      (raidOpt?.fullTeam?.length
        ? `<div style="font-size:11.5px;font-weight:700;color:var(--pcp-accent-emerald)">最优阵容胜率 ${Math.round((raidOpt.sim?.winRate || 0) * 100)}%（限1神兽1Mega）：</div>` +
          `<div class="pcp-lineup-wrap">${raidOpt.fullTeam.map(m => chipHtml(m, 22)).join('')}</div>` +
          (raid?.usedFriendLend && raidOwnFallback
            ? `<div style="margin-top:6px;font-size:11px;color:var(--pcp-text-muted)">无好友借用保底对照：胜率 ${Math.round((raidOwnFallback.sim?.winRate || 0) * 100)}%</div>`
            : '')
        : `<div class="pcp-skeleton">正在计算异色团战配队…</div>`) +
      `</section>`;

    return `<div class="pcp-grid-2">${candyCard}${raidCard}${ugCard}${blocCard}</div>`;
  }

  // =========================================================================
  // TAB 3: 「闪光狙击」 (2-Mode Toggle + Now/+1h/+2h Weather Table + Offline Boss Reroll)
  // =========================================================================
  function renderSnipeTab() {
    const sp = state.snipePlan;
    const wxComp = state.forecast?.wildWeatherComparison || [];
    const bossReroll = state.forecast?.offlineBossReroll;

    const modeCard =
      `<section class="pcp-card is-hero">` +
      `<div class="pcp-card-hd">` +
      `<span class="pcp-card-title">🎯 野生闪光狙击模式控制</span>` +
      `<span class="pcp-seg-bar">` +
      `<button type="button" class="pcp-seg-btn${snipeMode === 'default' ? ' active' : ''}" data-panel-act="snipe-mode" data-mode="default">默认模式（遵循手动预约）</button>` +
      `<button type="button" class="pcp-seg-btn${snipeMode === 'auto' ? ' active' : ''}" data-panel-act="snipe-mode" data-mode="auto">全自动模式（到点高于预约）</button>` +
      `</span>` +
      `</div>` +
      `<div style="font-size:12px;color:var(--pcp-accent-emerald);font-weight:600">${esc(sp?.activeDirective?.priorityRule || '已启用独立形态去重（洛托姆/南瓜精/结草儿/未知图腾绝不误判已拥有）')}</div>` +
      (sp?.nextWindow?.optimalTarget
        ? `<div style="margin-top:6px;display:flex;align-items:center;gap:8px;flex-wrap:wrap">` +
          `<span>下一未拥有闪光窗口：第 <b>#${sp.nextWindow.n}</b> 场（还剩 <b>${sp.nextWindow.battlesLeft}</b> 场 · 约 ${Math.ceil(sp.nextWindow.etaSeconds / 60)} 分钟）</span>` +
          chipHtml({ id: sp.nextWindow.optimalTarget.id, shiny: true, name: `${sp.nextWindow.optimalTarget.name} @ ${sp.nextWindow.optimalTarget.route}` }) +
          `</div>`
        : `<div class="pcp-card-sub" style="margin-top:4px">正在扫描后续野生闪光种子窗口…</div>`) +
      `</section>`;

    const wxRows = wxComp.map(w =>
      `<tr>` +
      `<td><b>${esc(w.label)}</b> (${esc(w.phaseZh)})</td>` +
      `<td><span class="pcp-badge-rng">${esc(w.weatherZh)}</span></td>` +
      `<td>${w.topTarget ? `${iconHtml(w.topTarget.id, true, 22, w.topTarget.name)} <b>${esc(w.topTarget.name)}</b> <span style="color:var(--pcp-text-muted)">(${esc(w.topTarget.route)})</span>` : '常规池'}</td>` +
      `<td>${esc(w.specialZones.map(z => `${z.label}:${z.weatherZh}`).join(' · ') || '全图晴朗')}</td>` +
      `</tr>`
    ).join('');

    const wxCard =
      `<section class="pcp-card">` +
      `<div class="pcp-card-hd"><span class="pcp-card-title">🌦️ 现在 / +1小时 / +2小时 天气与锁闪对比表</span></div>` +
      `<table class="pcp-table"><thead><tr><th>时间窗</th><th>主天气</th><th>最优未拥有闪光目标</th><th>特殊天气开放路线</th></tr></thead>` +
      `<tbody>${wxRows || '<tr><td colspan="4">加载中…</td></tr>'}</tbody></table>` +
      `</section>`;

    const rec = bossReroll?.recommended;
    const rerollCard =
      `<section class="pcp-card">` +
      `<div class="pcp-card-hd"><span class="pcp-card-title">⏱️ 离线首领闪光换位改命（5–10分钟甜点窗）</span><span class="pcp-badge-warn">短时离线复核</span></div>` +
      (rec
        ? `<div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px">` +
          `<div>${iconHtml(rec.bossId, true, 26, rec.bossName)} <b>${esc(rec.bossName)}</b> · 方案：<span style="color:var(--pcp-accent-emerald);font-weight:700">${esc(rec.swapAction)}</span></div>` +
          `<span class="pcp-cost-pill">预计 ${rec.etaMinutes} 分钟后出闪 (${rec.loopsNeeded}轮)</span>` +
          `</div>`
        : `<div class="pcp-card-sub">当前首领暂无30分钟内换位闪光窗，建议继续挂常规路线</div>`) +
      `</section>`;

    return `<div class="pcp-stack">${modeCard}${wxCard}${rerollCard}</div>`;
  }

  // =========================================================================
  // TAB 4: 「未来前瞻」 (Honest Daily Raids, megaNext, 4-Week Tower, 7-Day Weather)
  // =========================================================================
  function renderForecastTab() {
    const f = state.forecast;
    if (!f) return `<div class="pcp-skeleton">正在计算确定性多周排期…</div>`;

    const mn = f.megaNext;
    const megaNextCard = mn
      ? `<section class="pcp-card is-hero">` +
        `<div class="pcp-card-hd"><span class="pcp-card-title">🔥 下周超级团体战预告 (megaNext)</span><span class="pcp-badge-warn">${esc(mn.week)}</span></div>` +
        `<div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">` +
        iconHtml(mn.foe, true, 34, mn.zh) +
        `<div><div style="font-weight:700;font-size:13px">${esc(mn.zh)} · ${esc(mn.zone)}</div>` +
        `<div style="color:var(--pcp-accent-emerald);font-size:11.5px">${esc(mn.reserveRareCandyAdvice)}</div></div>` +
        `</div></section>`
      : '';

    const towerRows = (f.battleTower4Weeks || []).map(w =>
      `<tr>` +
      `<td><b>${esc(w.label)}</b> <span style="color:var(--pcp-text-muted)">(${esc(w.weekKey)})</span></td>` +
      `<td>${esc(w.brainName)}</td>` +
      `<td>${esc(w.openingThemes.slice(0, 3).map(b => `${b.floors}:${b.typesZh}`).join(' ｜ '))}</td>` +
      `<td style="color:var(--pcp-accent-emerald)">80层540BP+闪光蛋</td>` +
      `</tr>`
    ).join('');

    const towerCard =
      `<section class="pcp-card">` +
      `<div class="pcp-card-hd"><span class="pcp-card-title">🗼 对战塔未来 4 周主题与头脑排期</span><span class="pcp-badge-em">100% 确定性周种子</span></div>` +
      `<table class="pcp-table"><thead><tr><th>周次</th><th>开拓头脑</th><th>前30层双属性主题</th><th>核心里程碑</th></tr></thead><tbody>${towerRows}</tbody></table>` +
      `</section>`;

    const raidDays = f.dailyShinyRaids?.history || [];
    const raidHistHtml = raidDays.slice(0, 4).map(d =>
      `<div style="padding:4px 0;border-bottom:1px solid var(--pcp-line-hair);display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:6px">` +
      `<b>${esc(d.date)}${d.isToday ? ' (今日)' : ''}</b>` +
      `<div class="pcp-lineup-wrap">${d.regions.map(r => chipHtml({ id: r.bossId, shiny: true, name: `${r.region}:${r.name}` }, 20)).join('')}</div>` +
      `</div>`
    ).join('');

    const honestRaidCard =
      `<section class="pcp-card">` +
      `<div class="pcp-card-hd"><span class="pcp-card-title">🌟 每日异色团体战（今日与历史实录）</span><span class="pcp-card-sub">严格诚实：服务端每日发布，零伪造未来排期</span></div>` +
      (raidHistHtml || `<div class="pcp-card-sub">等待同步今日服务端团战列表</div>`) +
      `<div style="margin-top:6px;font-size:11px;color:var(--pcp-text-muted)">注：${esc(f.friendGiftsPolicy)}</div>` +
      `</section>`;

    const wx7Rows = (f.weather7Days || []).map(d =>
      `<tr><td><b>${esc(d.label)}</b> (${esc(d.date)})</td>` +
      `<td>${esc(d.highlights.map(h => `${h.zone} [${h.weatherZh} ${h.firstWindowUtc}]`).join(' · ') || '常规轮换')}</td></tr>`
    ).join('');

    const wx7Card =
      `<section class="pcp-card">` +
      `<div class="pcp-card-hd"><span class="pcp-card-title">☀️ 未来 7 天稀有路线特殊天气时间窗</span></div>` +
      `<table class="pcp-table"><thead><tr><th>日期</th><th>特殊天气开放节点</th></tr></thead><tbody>${wx7Rows}</tbody></table>` +
      `</section>`;

    return `<div class="pcp-stack">${megaNextCard}${towerCard}<div class="pcp-grid-2">${honestRaidCard}${wx7Card}</div></div>`;
  }

  // =========================================================================
  // TAB 5: 「设置」 (Local 3-Snapshot Backup, Remote JSON Status, What's New, Self-Diagnostic)
  // =========================================================================

  function renderClassicTab() {
    if (!state.classicData && !state._classicLoading) { state._classicLoading = true; ensureClassicMegaData().then(() => { state._classicLoading = false; if (activeTab === 'classic') render(); }); }
    const snap = root.PCP_CLASSIC_PAGES?.readSnap?.() || root.PCP_V4?.getSnapshot?.() || null;
    const inline = root.__PCP_INLINE_DATA__ || {};
    const cd = state.classicData || {};
    const data = {
      species: cd.species || inline.species || root.PCP_MON_ICON?._speciesMap || null,
      mega: cd.mega || state.megaData || inline.mega || null,
      farm: cd.farm || inline.farm || null,
      story: cd.story || inline.story || null,
      guides: cd.guides || inline.guides || null,
      giantCarry: cd.giantCarry || inline.giantCarry || null,
      live: cd.live || inline.live || null
    };
    if (root.PCP_CLASSIC_PAGES?.renderHub) {
      return root.PCP_CLASSIC_PAGES.renderHub(classicPageId, snap, data);
    }
    return '<div class="pcp-skeleton">旧功能页模块未加载</div>';
  }

  async function ensureClassicMegaData() {
    if (state.classicData) return state.classicData;
    const inline = root.__PCP_INLINE_DATA__ || {};
    const ext = root.browser || root.chrome;
    if (!ext?.runtime?.getURL) {
      state.classicData = { ...inline };
      state.megaData = inline.mega || null;
      return state.classicData;
    }
    const files = {
      mega: 'data/mega.json',
      farm: 'data/farm.json',
      story: 'data/story.json',
      guides: 'data/guides.json',
      giantCarry: 'data/precomputed/giant-carry.json',
      live: 'data/live.json'
    };
    const out = { ...inline };
    await Promise.all(Object.entries(files).map(async ([k, path]) => {
      if (out[k]) return;
      try {
        const r = await fetch(ext.runtime.getURL(path));
        if (r.ok) out[k] = await r.json();
      } catch (_) {}
    }));
    state.classicData = out;
    state.megaData = out.mega || null;
    return out;
  }

  function renderSettingsTab() {
    const hudPrefs = root.PCP_HUD_INSTANCE?.getPrefs?.() || { scalePct: 100, layout: 'auto', hidden: false };
    const remoteStatus = root.PCP_REMOTE_CONFIG?.getStatus?.() || { source: 'local_fallback', overridesApplied: 0 };

    const snapsHtml = state.vaultSnapshots.length
      ? state.vaultSnapshots.map(s =>
          `<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:6px 0;border-bottom:1px solid var(--pcp-line-hair)">` +
          `<div><b>槽位 #${s.slot}</b> · ${esc(s.trainerName)} (${new Date(s.capturedAt).toLocaleString()}) ` +
          `<span style="color:var(--pcp-text-secondary)">精灵 ${s.monCount} · 异色 ${s.shinyCount} · SHA256:${esc(String(s.digest).slice(0, 10))}</span></div>` +
          `<button type="button" class="pcp-btn-ghost" data-panel-act="vault-copy" data-slot="${s.slot}">复制校验JSON</button>` +
          `</div>`
        ).join('')
      : `<div class="pcp-card-sub">尚未生成快照，点击右上方「立即本地备份」即可保存</div>`;

    return (
      `<div class="pcp-grid-2">` +
      `<section class="pcp-card">` +
      `<div class="pcp-card-hd"><span class="pcp-card-title">🛡️ 本地 3 槽自动存档备份（纯本地零上传）</span>` +
      `<button type="button" class="pcp-btn-primary" data-panel-act="vault-capture">立即本地备份</button></div>` +
      `<div class="pcp-card-sub" style="margin-bottom:6px">严格只读：仅读取 gachamon-save-v1 存入本机 IndexedDB，绝不改写游戏存档、绝不外传。</div>` +
      snapsHtml +
      `</section>` +

      `<section class="pcp-card">` +
      `<div class="pcp-card-hd"><span class="pcp-card-title">🖥️ 界面显示与悬浮条控制</span><span class="pcp-badge-em">v4.0.0</span></div>` +
      `<div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-bottom:8px">` +
      `<button type="button" class="pcp-btn-ghost" data-panel-act="hud-toggle">${hudPrefs.hidden ? '显示悬浮条' : '隐藏悬浮条'}</button>` +
      `<button type="button" class="pcp-btn-ghost" data-panel-act="scale-down">缩放 −</button>` +
      `<span><b>${hudPrefs.scalePct}%</b></span>` +
      `<button type="button" class="pcp-btn-ghost" data-panel-act="scale-up">缩放 +</button>` +
      `<button type="button" class="pcp-btn-ghost" data-panel-act="layout-cycle">布局: ${esc(hudPrefs.layout)}</button>` +
      `</div>` +
      `<div style="padding-top:6px;border-top:1px solid var(--pcp-line-hair);font-size:11.5px;color:var(--pcp-text-secondary)">` +
      `<div><b>✦ v4.0.0 三行更新摘要：</b></div>` +
      `<div>1. 新增「培养指南」五维具体奖励差值、手头糖果预算分配与满级接力。</div>` +
      `<div>2. 地下与异色团战完整计入好友借出加成，老虎机跨档预测+极速停轮提速75%。</div>` +
      `<div>3. 单一所有权零跳动原生深色卡片，彻底根治活动页跳动与 Firefox 时钟锁死。</div>` +
      `</div>` +
      `</section>` +

      `<section class="pcp-card">` +
      `<div class="pcp-card-hd"><span class="pcp-card-title">🔄 自动同步（pcpSync · 仅白名单私有端）</span>` +
      `<button type="button" class="pcp-btn-primary" data-panel-act="sync-now">立即同步</button></div>` +
      `<div class="pcp-card-sub" style="margin-bottom:6px">每 5~30 分钟及闲置自动增量同步至私有同步端（绝不传训练家名、登录态，绝不进公开仓库）。</div>` +
      `<div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-bottom:6px">` +
      `<label style="font-size:11.5px;display:inline-flex;align-items:center;gap:4px"><input type="checkbox" id="pcp-sync-on" ${state.syncCfg?.on ? 'checked' : ''}> 开启自动同步</label>` +
      `<input id="pcp-sync-relay" type="text" placeholder="配对码 (relay)" value="${esc(state.syncCfg?.relay || '')}" style="flex:1;min-width:130px;padding:4px 8px;border-radius:8px;border:1px solid var(--pcp-line-hair);background:var(--pcp-bg-elevated);color:inherit;font-size:11.5px">` +
      `<button type="button" class="pcp-btn-ghost" data-panel-act="sync-save">保存配置</button>` +
      `</div>` +
      `<div style="font-size:11px;color:var(--pcp-text-secondary)">` +
      (state.syncState?.okAt ? (`最近成功：${new Date(state.syncState.okAt).toLocaleString()} (${esc(state.syncState.last || 'ok')})`) : (state.syncState?.err ? (`上次失败：${esc(state.syncState.err)}`) : '尚未配置或未同步')) +
      `</div></section>` +

      `<section class="pcp-card">` +
      `<div class="pcp-card-hd"><span class="pcp-card-title">🧠 闲置后台重算调度器</span><span class="pcp-badge-em">15分闲置自动算</span></div>` +
      `<div class="pcp-card-sub">不碰屏幕 15~30 分钟自动后台预算能量方块、糖果工厂、地下、对战塔、超团并持久化缓存；一旦触碰屏幕立即让出 CPU。</div>` +
      `</section>` +

      `<section class="pcp-card">` +
      `<div class="pcp-card-hd"><span class="pcp-card-title">☁️ 轻量远程 JSON 数据热更新（MV3 安全合规）</span>` +
      `<button type="button" class="pcp-btn-ghost" data-panel-act="remote-refresh">检查数据配置</button></div>` +
      `<div style="font-size:11.5px">当前数据源：<span class="pcp-badge-rng">${esc(remoteStatus.source)}</span> · 覆盖条目：${remoteStatus.overridesApplied || 0}（绝不加载或执行任何远程 JS）</div>` +
      `</section>` +

      `<section class="pcp-card">` +
      `<div class="pcp-card-hd"><span class="pcp-card-title">🩺 核心引擎与存档兼容性一键自检</span>` +
      `<button type="button" class="pcp-btn-primary" data-panel-act="self-diag">一键自检并复制诊断</button></div>` +
      `<div class="pcp-card-sub">一键校验 engine-core v0.6.31 电系麻痹免疫、对战塔 >+10 后备、重复捕获 1.5 次方经验与好友借出字段。</div>` +
      (state.diagnosticText ? `<pre style="margin-top:6px;padding:6px;background:#10141d;border-radius:6px;font-size:10.5px;overflow:auto">${esc(state.diagnosticText)}</pre>` : '') +
      `</section>` +
      `</div>`
    );
  }

  function render() {
    if (!activeHost) return;
    const navBtns = TABS.map(t =>
      `<button type="button" class="pcp-seg-btn${activeTab === t.id ? ' active' : ''}" data-panel-tab="${t.id}">${t.label}</button>`
    ).join('');

    let bodyHtml = '';
    if (activeTab === 'guide') bodyHtml = renderGuideTab();
    else if (activeTab === 'best') bodyHtml = renderBestTab();
    else if (activeTab === 'snipe') bodyHtml = renderSnipeTab();
    else if (activeTab === 'forecast') bodyHtml = renderForecastTab();
    else if (activeTab === 'classic') bodyHtml = renderClassicTab();
    else bodyHtml = renderSettingsTab();

    activeHost.innerHTML =
      `<div class="pcp-app-shell">` +
      `<header class="pcp-topbar">` +
      `<nav class="pcp-seg-bar" aria-label="高科技主导航">${navBtns}</nav>` +
      `<div style="display:inline-flex;align-items:center;gap:6px">` +
      (state.toast ? `<span class="pcp-badge-em">${esc(state.toast)}</span>` : '') +
      `<button type="button" class="pcp-btn-ghost" data-panel-act="refresh">${state.loading ? '计算中…' : '↻ 刷新'}</button>` +
      `</div>` +
      `</header>` +
      bodyHtml +
      `</div>`;
  }

  async function handlePanelClick(ev) {
    const tabBtn = ev.target.closest?.('[data-panel-tab]');
    if (tabBtn) {
      ev.preventDefault();
      activeTab = tabBtn.dataset.panelTab;
      render();
      return;
    }

    const classicBtn = ev.target.closest?.('[data-classic-page]');
    if (classicBtn) {
      ev.preventDefault();
      classicPageId = classicBtn.dataset.classicPage || 'mega';
      activeTab = 'classic';
      render();
      return;
    }

    const actBtn = ev.target.closest?.('[data-panel-act]');
    if (!actBtn) return;
    ev.preventDefault();
    const act = actBtn.dataset.panelAct;
    const A = root.PCP_ACTIONS?.ACTIONS;

    if (act === 'refresh') {
      state.toast = '';
      await refreshAllData(true);
    } else if (act === 'snipe-mode') {
      saveSnipeMode(actBtn.dataset.mode);
      const snap = readLiveSnap();
      if (snap && A) {
        const r = await requestWorker(A.COMPUTE_SNIPE_PLAN, { snap, mode: snipeMode, force: true }).catch(() => null);
        if (r?.result) state.snipePlan = r.result;
      }
      render();
    } else if (act === 'candy-deep') {
      const snap = readLiveSnap();
      if (!snap || !A || state.deepRunning) return;
      state.deepRunning = true;
      state.deepLabel = '深度校验中…';
      render();
      try {
        const r = await requestWorker(A.COMPUTE_CANDY_DEEP, { snap, trials: 32, force: true });
        if (r?.result) {
          state.candyDeep = r.result;
          state.toast = `深度校验完成：均值 ${r.result.avgFloor} 层`;
        }
      } catch (e) {
        state.toast = '校验失败';
      } finally {
        state.deepRunning = false;
        render();
      }
    } else if (act === 'vault-capture') {
      const raw = root.PCP_V4?.readRawGameSave?.() || root.localStorage?.getItem('gachamon-save-v1');
      if (raw && root.PCP_LOCAL_VAULT) {
        const res = await root.PCP_LOCAL_VAULT.maybeCaptureSnapshot(raw, { force: true }).catch(() => null);
        state.vaultSnapshots = res?.snapshots || (await root.PCP_LOCAL_VAULT.listSnapshots());
        state.toast = res?.captured ? '已保存最新本地快照' : '当前存档与最新快照一致';
        render();
      }
    } else if (act === 'vault-copy') {
      if (root.PCP_LOCAL_VAULT) {
        try {
          const exp = await root.PCP_LOCAL_VAULT.exportVerifiedSnapshot(null, +actBtn.dataset.slot || 1);
          await root.navigator?.clipboard?.writeText?.(exp.raw);
          state.toast = `槽位 #${exp.slot} 校验通过并已复制到剪贴板`;
        } catch (err) {
          state.toast = String(err?.message || err);
        }
        render();
      }
    } else if (act === 'sync-save') {
      const onEl = activeHost?.querySelector('#pcp-sync-on');
      const rlEl = activeHost?.querySelector('#pcp-sync-relay');
      const nextCfg = { ...(state.syncCfg || {}), on: !!onEl?.checked, relay: String(rlEl?.value || '').trim() };
      state.syncCfg = nextCfg;
      const extSt = (root.browser || root.chrome)?.storage?.local;
      if (extSt?.set) {
        extSt.set({ pcpSync: nextCfg }, () => {
          state.toast = nextCfg.on ? '已保存并开启自动同步' : '已保存（自动同步已关闭）';
          render();
        });
      } else {
        try { root.localStorage?.setItem('pcp_sync_cfg_local', JSON.stringify(nextCfg)); } catch (_) {}
        state.toast = '已保存本地同步配置（油猴模式需在扩展端开启后台同步）';
        render();
      }
    } else if (act === 'sync-now') {
      const ext = root.browser || root.chrome;
      const snap = readLiveSnap();
      if (ext?.storage?.local?.set && snap) {
        ext.storage.local.set({ pcpSnap: snap });
      }
      if (ext?.runtime?.sendMessage) {
        ext.runtime.sendMessage({ pcp: 'syncnow' });
        state.toast = '已触发后台立即同步（白名单增量）';
      } else {
        state.toast = '后台同步仅在浏览器扩展中运行';
      }
      render();
    } else if (act === 'remote-refresh') {
      if (root.PCP_REMOTE_CONFIG) {
        const r = await root.PCP_REMOTE_CONFIG.refreshRemoteConfig({ force: true });
        if (r.data && root.document) root.PCP_REMOTE_CONFIG.applyThemeTokensToDocument(root.document, r.data);
        state.toast = `数据源状态: ${r.status.source}`;
        render();
      }
    } else if (act === 'self-diag') {
      const snap = readLiveSnap();
      if (A) {
        const r = await requestWorker(A.SELF_DIAGNOSTIC, { snap }).catch(err => ({ result: { ok: false, error: String(err) } }));
        state.diagnosticText = JSON.stringify(r?.result || {}, null, 2);
        try { await root.navigator?.clipboard?.writeText?.(state.diagnosticText); } catch (_) {}
        state.toast = '自检报告已生成并复制';
        render();
      }
    } else if (act === 'hud-toggle') {
      const cur = !!root.PCP_HUD_INSTANCE?.isHidden?.();
      root.PCP_HUD_INSTANCE?.setHidden?.(!cur);
      render();
    } else if (act === 'scale-down') {
      const p = root.PCP_HUD_INSTANCE?.getPrefs?.()?.scalePct || 100;
      root.PCP_HUD_INSTANCE?.setScale?.(p - 5);
      render();
    } else if (act === 'scale-up') {
      const p = root.PCP_HUD_INSTANCE?.getPrefs?.()?.scalePct || 100;
      root.PCP_HUD_INSTANCE?.setScale?.(p + 5);
      render();
    } else if (act === 'layout-cycle') {
      const cur = root.PCP_HUD_INSTANCE?.getPrefs?.()?.layout || 'auto';
      const order = ['auto', 'tablet', 'phone'];
      root.PCP_HUD_INSTANCE?.setLayout?.(order[(order.indexOf(cur) + 1) % order.length]);
      render();
    }
  }

  function mountInto(hostEl, initialTab = 'guide') {
    if (!hostEl) return;
    activeHost = hostEl;
    if (TABS.some(t => t.id === initialTab)) activeTab = initialTab;
    if (!hostEl.dataset.pcpPanelBound) {
      hostEl.dataset.pcpPanelBound = '1';
      hostEl.addEventListener('click', handlePanelClick);
    }
    // Synchronous first paint so click tests and finger taps see content immediately.
    render();
    refreshAllData(false);
  }

  // Auto-mount when opened directly as standalone `panel/panel.html`
  if (root.document?.getElementById('pcp-panel-root')) {
    mountInto(root.document.getElementById('pcp-panel-root'), 'guide');
  }

  root.PCP_PANEL_V4 = Object.freeze({
    version: '4.0.1',
    TABS,
    mountInto,
    refreshAllData,
    render
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
