/**
 * Poke'Catch Planner v4.0.1 — Fixed-Height Single-Line Solid `#151a24` HUD (`hud.js`)
 * Fixes:
 *   1. PR #13 1-line vs 2-line HUD height jump: strictly locked to single-line fixed height (`--pcp-hud-h`),
 *      ZERO dynamic `padding-bottom` injected onto game layout!
 *   2. P0 Firefox idle away-clock pill lockout:
 *      - NEVER sets `pointer-events: none` or `opacity: 0.28`!
 *      - Checks ONLY `.open` modals (`#modal-root.open, #evt-pick.open`, NEVER bare `.evt-pick`!).
 *      - MINI mode restores immediately on `click` / `touchend` without `setPointerCapture` `<6px` traps!
 *   3. Top-row Red / Yellow / Blue status lights, `+/-` scale, Tablet/Phone layout toggle,
 *      compact 3-line "What's New v4.0.1" indicator dot, ZERO 30–45s reset cooldown, ZERO 8h AFK loop!
 */
(function (root) {
  'use strict';

  const LS_HUD_STATE = 'pcp_v4_hud_state';
  const LS_WHATS_NEW_SEEN = 'pcp_v4_seen_whatsnew';
  const CURRENT_VERSION = '4.0.0';

  function loadState() {
    try {
      const parsed = JSON.parse(root.localStorage?.getItem(LS_HUD_STATE) || '{}') || {};
      return {
        hidden: !!parsed.hidden,
        mini: !!parsed.mini,
        scalePct: Math.max(80, Math.min(125, +(parsed.scalePct || 100))),
        layout: ['auto', 'tablet', 'phone'].includes(parsed.layout) ? parsed.layout : 'auto'
      };
    } catch (_) {
      return { hidden: false, mini: false, scalePct: 100, layout: 'auto' };
    }
  }

  function saveState(st) {
    try {
      root.localStorage?.setItem(LS_HUD_STATE, JSON.stringify(st));
    } catch (_) {}
  }

  function hasSeenWhatsNew() {
    try {
      return root.localStorage?.getItem(LS_WHATS_NEW_SEEN) === CURRENT_VERSION;
    } catch (_) {
      return false;
    }
  }

  function markWhatsNewSeen() {
    try {
      root.localStorage?.setItem(LS_WHATS_NEW_SEEN, CURRENT_VERSION);
    } catch (_) {}
  }

  function createHudController() {
    const doc = root.document;
    if (!doc) return null;

    const state = loadState();
    let rootEl = null;
    let popEl = null;
    let lastFingerprint = '';
    let latestModel = {
      level: 'blue', // 'red' | 'yellow' | 'blue'
      text: 'v4.0.1 就绪 · 点击打开培养指南',
      clockText: ''
    };

    function applyViewportPrefs() {
      if (!doc.documentElement) return;
      if (state.scalePct !== 100) {
        doc.documentElement.setAttribute('data-pcp-scale', String(state.scalePct));
        doc.documentElement.style.setProperty('--pcp-zoom', (state.scalePct / 100).toFixed(2));
      } else {
        doc.documentElement.removeAttribute('data-pcp-scale');
        doc.documentElement.style.removeProperty('--pcp-zoom');
      }
      doc.documentElement.setAttribute('data-pcp-layout', state.layout);
    }

    function formatClockNow() {
      const d = new Date();
      return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
    }

    function checkOpenModalStrict() {
      // CRITICAL P0 FIX: ONLY match `.open` modals, NEVER bare `.evt-pick`!
      return !!doc.querySelector('#modal-root.open, #evt-pick.open');
    }

    function toggleWhatsNewPopover(forceClose = false) {
      if (popEl || forceClose) {
        popEl?.remove();
        popEl = null;
        markWhatsNewSeen();
        render(true);
        return;
      }
      popEl = doc.createElement('div');
      popEl.className = 'pcp-whatsnew-pop';
      popEl.innerHTML =
        `<div style="font-weight:700;margin-bottom:4px;color:var(--pcp-accent-emerald)">✦ Poke'Catch 规划器 v4.0.1 更新摘要</div>` +
        `<div>1. 全新「培养指南」五维具体收益与手头糖果预算分配</div>` +
        `<div>2. 地下与异色团战完整计入好友借出加成 + 老虎机极速停轮</div>` +
        `<div>3. 单一所有权零跳动深色卡片 + 修复 Firefox 悬浮时钟锁死</div>` +
        `<div style="margin-top:6px;text-align:right"><button type="button" class="pcp-btn-ghost" data-pcp-wn-close="1">知道了</button></div>`;
      popEl.addEventListener('click', () => {
        markWhatsNewSeen();
        popEl?.remove();
        popEl = null;
        render(true);
      });
      doc.body.appendChild(popEl);
    }

    function keepHudAboveMobileNav() {
      if (!rootEl) return;
      try {
        const nav = root.document.getElementById('tabs');
        const vh = root.innerHeight || 0;
        const vw = root.innerWidth || 0;
        let lift = null;
        if (nav && vw <= 768) {
          const r = nav.getBoundingClientRect();
          const cs = root.getComputedStyle(nav);
          const isBottomBar = r.height > 20 && r.width >= vw * 0.6 && r.bottom >= vh - 24 && r.top > vh * 0.5 && cs.display !== 'none' && cs.visibility !== 'hidden';
          if (isBottomBar) lift = Math.round(vh - r.top + 8);
        }
        if (lift != null) rootEl.style.setProperty('bottom', lift + 'px', 'important');
        else rootEl.style.removeProperty('bottom');
      } catch (_) {}
    }

    function ensureMounted() {
      if (rootEl && rootEl.isConnected) return rootEl;
      rootEl = doc.getElementById('pcp-v4-hud');
      if (!rootEl) {
        rootEl = doc.createElement('aside');
        rootEl.id = 'pcp-v4-hud';
        rootEl.className = 'pcp-hud-root';
        rootEl.setAttribute('data-pcp-owner', 'hud');
        (doc.body || doc.documentElement).appendChild(rootEl);
      }

      if (!rootEl.dataset.bound) {
        rootEl.dataset.bound = '1';
        rootEl.addEventListener('click', (ev) => {
          // CRITICAL P0 FIREFOX FIX: When in MINI mode, ANY click anywhere on the pill ALWAYS restores immediately!
          if (state.mini) {
            ev.preventDefault();
            ev.stopPropagation();
            state.mini = false;
            saveState(state);
            render(true);
            return;
          }

          const actEl = ev.target.closest?.('[data-hud-act]');
          if (!actEl) return;
          ev.preventDefault();
          ev.stopPropagation();
          const act = actEl.dataset.hudAct;

          if (act === 'open-guide') {
            root.PCP_SIDEBAR_NAV?.openHiTechTab?.('guide');
          } else if (act === 'open-best') {
            root.PCP_SIDEBAR_NAV?.openHiTechTab?.('best');
          } else if (act === 'open-snipe') {
            root.PCP_SIDEBAR_NAV?.openHiTechTab?.('snipe');
          } else if (act === 'open-forecast') {
            root.PCP_SIDEBAR_NAV?.openHiTechTab?.('forecast');
          } else if (act === 'open-settings') {
            root.PCP_SIDEBAR_NAV?.openHiTechTab?.('settings');
          } else if (act === 'open-legacy') {
            root.PCP_SIDEBAR_NAV?.openHiTechTab?.('legacy');
          } else if (act === 'toggle-hitech') {
            const grp = root.document?.querySelector('#tabs .nav-grp[data-grp="hitech"]');
            if (grp && root.PCP_SIDEBAR_NAV?.setHiTechExpanded) {
              root.PCP_SIDEBAR_NAV.setHiTechExpanded(grp, !root.PCP_SIDEBAR_NAV.isHiTechVisuallyExpanded(grp));
            } else {
              grp?.querySelector('.nav-grp-h')?.click();
            }
          } else if (act === 'whatsnew') {
            toggleWhatsNewPopover(false);
          } else if (act === 'scale-down') {
            state.scalePct = Math.max(80, state.scalePct - 5);
            saveState(state);
            applyViewportPrefs();
            render(true);
          } else if (act === 'scale-up') {
            state.scalePct = Math.min(125, state.scalePct + 5);
            saveState(state);
            applyViewportPrefs();
            render(true);
          } else if (act === 'layout') {
            const order = ['auto', 'tablet', 'phone'];
            state.layout = order[(order.indexOf(state.layout) + 1) % order.length];
            saveState(state);
            applyViewportPrefs();
            render(true);
          } else if (act === 'mini') {
            state.mini = true;
            saveState(state);
            render(true);
          }
        });
      }
      return rootEl;
    }

    function updateModelFromData(snap, guideBundle) {
      const clock = formatClockNow();
      if (!snap) {
        latestModel = { level: 'blue', text: '同步本地只读存档中…', clockText: clock };
        render(false);
        return;
      }

      const relay = guideBundle?.relayPrompt;
      const topPick = guideBundle?.morningOverview?.topTonightPicks?.[0];
      const smart = guideBundle?.smartCandy || (root.PCP_STATS_CANDY?.calculateFloatingCandyLine ? root.PCP_STATS_CANDY.calculateFloatingCandyLine(snap, {}) : null);
      const greenReady = smart?.passengers?.find(p => p.reachedGreen);

      const bossHud = guideBundle?.bossHud || snap?.bossHud || root.PCP_BOSS_HUD?.summarize?.(snap);
      if (bossHud?.active) {
        const left = bossHud.remainingText || (bossHud.remaining != null ? (`还打 ` + bossHud.remaining + ` 次`) : '');
        const prob = bossHud.probText || (bossHud.winRate != null ? (`胜率 ` + (Math.round(+bossHud.winRate * 1000) / 10) + `%`) : '');
        const bits = [bossHud.name || 'BOSS', left, prob, bossHud.extra].filter(Boolean).join(' · ');
        latestModel = { level: bossHud.level || 'red', text: bits, clockText: clock };
      } else if (relay?.active && relay.readyToSwapOut?.[0]) {
        const who = relay.readyToSwapOut[0];
        const nextNm = relay.suggestedNextTrainee ? ` → 换上 ${relay.suggestedNextTrainee.name}` : '';
        latestModel = {
          level: 'red',
          text: `接力提醒: ${who.name} ${who.reason}${nextNm}`,
          clockText: clock
        };
      } else if (greenReady) {
        latestModel = {
          level: 'yellow',
          text: `绿线就绪: #${greenReady.id} Lv.${greenReady.level} 已到吃糖线 · 可喂糖冲100`,
          clockText: clock
        };
      } else if (topPick) {
        latestModel = {
          level: 'blue',
          text: `今晚首推: ${topPick.name} (${topPick.actionLabel}) → ${topPick.concreteRewardText}`,
          clockText: clock
        };
      } else {
        const nearest = smart?.passengers?.filter(p => p.etaMinutes > 0).sort((a, b) => a.etaMinutes - b.etaMinutes)[0];
        const etaStr = nearest ? `最近绿线 ${nearest.etaMinutes}分` : `精灵 ${(snap.mons || []).length} 只`;
        latestModel = {
          level: 'blue',
          text: `${etaStr} · 点此打开培养指南`,
          clockText: clock
        };
      }
      render(false);
    }

    function render(force = false) {
      const el = ensureMounted();
      if (!el) return;

      el.classList.toggle('is-hidden', !!state.hidden);
      if (state.hidden) return;

      const modalBehind = checkOpenModalStrict();
      el.classList.toggle('is-modal-behind', modalBehind);
      el.classList.toggle('is-mini', !!state.mini);
      // Enforce anti-lockout invariants on every render!
      el.style.pointerEvents = 'auto';
      el.style.opacity = '1';
      keepHudAboveMobileNav();

      const showDot = !hasSeenWhatsNew();
      const layoutLabel = state.layout === 'tablet' ? '平板' : state.layout === 'phone' ? '手机' : '自适应';
      const fp = `${state.mini}|${state.scalePct}|${state.layout}|${showDot}|${latestModel.level}|${latestModel.text}|${state.mini ? latestModel.clockText : ''}`;
      if (!force && fp === lastFingerprint) return;
      lastFingerprint = fp;

      const lightsHtml =
        `<span class="pcp-hud-lights" aria-label="状态指示灯">` +
        `<span class="pcp-light red${latestModel.level === 'red' ? ' on' : ''}"></span>` +
        `<span class="pcp-light yellow${latestModel.level === 'yellow' ? ' on' : ''}"></span>` +
        `<span class="pcp-light blue${latestModel.level === 'blue' ? ' on' : ''}"></span>` +
        `</span>`;

      if (state.mini) {
        const clock = latestModel.clockText || formatClockNow();
        el.innerHTML = `${lightsHtml}<span style="font-weight:700">${clock} · 点此展开</span>`;
        return;
      }

            const dock =
        `<nav class="pcp-emoji-dock" aria-label="规划器快捷入口">` +
        `<button type="button" class="pcp-emoji-btn" data-hud-act="open-guide" title="培养指南">📈</button>` +
        `<button type="button" class="pcp-emoji-btn" data-hud-act="open-best" title="最优解">🏆</button>` +
        `<button type="button" class="pcp-emoji-btn" data-hud-act="open-snipe" title="闪光狙击">✨</button>` +
        `<button type="button" class="pcp-emoji-btn" data-hud-act="open-forecast" title="未来前瞻">🗓️</button>` +
        `<button type="button" class="pcp-emoji-btn" data-hud-act="open-settings" title="设置">⚙️</button>` +
        `<button type="button" class="pcp-emoji-btn" data-hud-act="open-legacy" title="经典原版">📜</button>` +
        `<button type="button" class="pcp-emoji-btn" data-hud-act="toggle-hitech" title="展开/收起高科技">🧪</button>` +
        `</nav>`;
      el.innerHTML =
        `<div class="pcp-hud-mainrow">` +
        lightsHtml +
        (showDot ? `<span class="pcp-whatsnew-dot" data-hud-act="whatsnew" title="新功能提示"></span>` : '') +
        `<span class="pcp-hud-summary" data-hud-act="open-guide" title="打开培养指南">${latestModel.text}</span>` +
        `<span class="pcp-hud-ctrls">` +
        `<button type="button" class="pcp-hud-btn hide-xs" data-hud-act="scale-down" title="缩小界面">−</button>` +
        `<span class="hide-xs" style="font-size:10.5px;color:var(--pcp-text-muted);padding:0 2px">${state.scalePct}%</span>` +
        `<button type="button" class="pcp-hud-btn hide-xs" data-hud-act="scale-up" title="放大界面">+</button>` +
        `<button type="button" class="pcp-hud-btn" data-hud-act="layout" title="切换平板/手机布局">${layoutLabel}</button>` +
        `<button type="button" class="pcp-hud-btn" data-hud-act="mini" title="收起为MINI胶囊">MINI</button>` +
        `</span></div>` + dock;
    }

    applyViewportPrefs();
    render(true);
    root.addEventListener?.('resize', () => keepHudAboveMobileNav(), { passive: true });
    root.addEventListener?.('orientationchange', () => setTimeout(keepHudAboveMobileNav, 150), { passive: true });

    // Lightweight 30s clock & strict `.open` modal check
    const clockTimer = setInterval(() => {
      latestModel.clockText = formatClockNow();
      render(false);
    }, 30000);

    return {
      isHidden: () => !!state.hidden,
      setHidden: (flag) => {
        state.hidden = !!flag;
        if (!state.hidden) state.mini = false;
        saveState(state);
        render(true);
        root.PCP_SIDEBAR_NAV?.syncHudToggleButton?.();
      },
      setMini: (flag) => {
        state.mini = !!flag;
        saveState(state);
        render(true);
      },
      getPrefs: () => ({ ...state }),
      setScale: (pct) => {
        state.scalePct = Math.max(80, Math.min(125, +pct || 100));
        saveState(state);
        applyViewportPrefs();
        render(true);
      },
      setLayout: (mode) => {
        if (['auto', 'tablet', 'phone'].includes(mode)) {
          state.layout = mode;
          saveState(state);
          applyViewportPrefs();
          render(true);
        }
      },
      updateModelFromData,
      render,
      destroy: () => clearInterval(clockTimer)
    };
  }

  root.PCP_HUD = { createHudController };
})(typeof globalThis !== 'undefined' ? globalThis : this);
