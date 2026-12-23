/**
 * Poke'Catch Planner v4.0.1 — Non-Invasive Sidebar Navigation & Persistent Legacy Launcher (`sidebar-nav.js`)
 * Enforces:
 *   1. Native 「好友」 (`#tabs [data-screen="friends"]`) kept 100% untouched in original DOM position & click behavior!
 *   2. Standalone 「悬浮条」 toggle button mounted immediately above `.nav-grp[data-grp="hitech"]`.
 *   3. Collapsible `.nav-grp[data-grp="hitech"]` matching native Poke'Catch group structure & mobile `.sheet` drawer,
 *      purely event/MutationObserver-driven (ZERO 1600ms polling timers, ZERO pointer-events lockout!).
 *   4. Entries: `培养指南` (#1 Centerpiece) / `最优解` / `闪光狙击` / `未来前瞻` / `设置` / `经典原版`.
 *   5. Persistent 「经典原版」: opens floating non-blocking legacy workbench that NEVER auto-closes when clicking game tabs!
 */
(function (root) {
  'use strict';

  const LS_NAV_OPEN = 'pcp_v4_nav_open';
  const ext = root.browser || root.chrome;

  const NAV_ENTRIES = Object.freeze([
    { id: 'guide', label: '培养指南', iconRef: 'team' },
    { id: 'best', label: '最优解', iconRef: 'raid' },
    { id: 'snipe', label: '闪光狙击', iconRef: 'pokedex' },
    { id: 'forecast', label: '未来前瞻', iconRef: 'map' },
    { id: 'classic', label: '旧功能页', iconRef: 'adventure' },
    { id: 'settings', label: '设置', iconRef: 'shop' },
    { id: 'legacy', label: '经典原版', iconRef: 'pension' }
  ]);

  let currentHiTechTab = 'guide';
  let legacyModalEl = null;

  function isPhoneViewport() {
    const pref = root.PCP_HUD_INSTANCE?.getPrefs?.()?.layout || 'auto';
    try {
      if (root.matchMedia('(max-width: 640px)').matches) return true;
    } catch (_) {
      if ((root.innerWidth || 1280) <= 640) return true;
    }
    if (pref === 'phone') return true;
    if (pref === 'tablet') return false;
    return (root.innerWidth || 1280) <= 640;
  }

  function isHiTechVisuallyExpanded(grp) {
    if (!grp) return false;
    // Only trust the visible class. localStorage alone used to make the first tap look like a no-op.
    if (isPhoneViewport()) return grp.classList.contains('sheet');
    return grp.classList.contains('open');
  }

  function setHiTechExpanded(grp, wantOpen) {
    const doc = root.document;
    if (!grp || !doc) return;
    if (isPhoneViewport()) {
      doc.querySelectorAll('#tabs .nav-grp.sheet').forEach((g) => {
        if (g !== grp) g.classList.remove('sheet');
      });
      grp.classList.toggle('sheet', !!wantOpen);
      if (!wantOpen) grp.classList.remove('open');
    } else {
      writeGroupOpen(!!wantOpen);
      grp.classList.remove('sheet');
      grp.classList.toggle('open', !!wantOpen);
    }
    syncActiveState();
  }

  function readGroupOpen() {
    try {
      return root.localStorage?.getItem(LS_NAV_OPEN) === '1';
    } catch (_) {
      return false;
    }
  }

  function writeGroupOpen(open) {
    try {
      root.localStorage?.setItem(LS_NAV_OPEN, open ? '1' : '0');
    } catch (_) {}
  }

  function cloneNativeIconHtml(refScreen) {
    const doc = root.document;
    const src =
      doc.querySelector(`#tabs [data-screen="${refScreen}"] .ic`) ||
      doc.querySelector('#tabs [data-screen="pokedex"] .ic') ||
      doc.querySelector('#tabs .ic');
    return src ? src.outerHTML : '<span class="ic" aria-hidden="true">✦</span>';
  }

  function ensureHiTechScreen() {
    const doc = root.document;
    let screen = doc.getElementById('screen-hitech');
    if (screen) return screen;
    const host = doc.querySelector('main') || doc.getElementById('app') || doc.querySelector('.screen')?.parentElement;
    if (!host) return null;
    screen = doc.createElement('section');
    screen.id = 'screen-hitech';
    screen.className = 'screen';
    screen.setAttribute('data-pcp-owner', 'hitech-screen');
    host.appendChild(screen);
    return screen;
  }

  function syncHudToggleButton() {
    const doc = root.document;
    const btn = doc?.querySelector('#tabs > [data-pcp-hud="1"]');
    if (!btn) return;
    const visible = !(root.PCP_HUD_INSTANCE?.isHidden?.());
    btn.classList.toggle('active', visible);
    btn.setAttribute('aria-pressed', String(visible));
    btn.setAttribute('title', visible ? '点击隐藏悬浮条' : '点击显示并恢复悬浮条');
  }

  function openPersistentLegacyPanel() {
    const doc = root.document;
    if (!doc) return;
    if (legacyModalEl && legacyModalEl.isConnected) {
      legacyModalEl.style.display = 'flex';
      return;
    }
    const url = ext?.runtime?.getURL ? ext.runtime.getURL('panel/legacy.html') : null;
    legacyModalEl = doc.createElement('section');
    legacyModalEl.className = 'pcp-legacy-modal';
    legacyModalEl.setAttribute('data-pcp-owner', 'legacy-modal');

    if (url) {
      legacyModalEl.innerHTML =
        `<header class="pcp-legacy-head">` +
        `<span>经典原版工作台 v4.0.1（切游戏页签保持常驻）</span>` +
        `<span style="display:inline-flex;gap:6px">` +
        `<button type="button" class="pcp-btn-ghost" data-legacy-act="to-v4">返回新版</button>` +
        `<button type="button" class="pcp-btn-ghost" data-legacy-act="close">关闭 ×</button>` +
        `</span>` +
        `</header>` +
        `<iframe src="${url}" title="经典原版规划器"></iframe>`;
    } else {
      // Userscript single-file mode: mount legacy workbench directly inside floating container
      legacyModalEl.innerHTML =
        `<header class="pcp-legacy-head">` +
        `<span>经典原版工作台 v4.0.1（常驻浮窗）</span>` +
        `<button type="button" class="pcp-btn-ghost" data-legacy-act="close">关闭 ×</button>` +
        `</header>` +
        `<div id="pcp-legacy-inline-host" style="flex:1 1 auto;overflow:auto;padding:10px"></div>`;
    }

    legacyModalEl.addEventListener('click', (ev) => {
      const act = ev.target.closest?.('[data-legacy-act]')?.dataset?.legacyAct;
      if (act === 'close') {
        legacyModalEl.style.display = 'none';
      } else if (act === 'to-v4') {
        legacyModalEl.style.display = 'none';
        openHiTechTab('guide');
      }
    });

    (doc.body || doc.documentElement).appendChild(legacyModalEl);
    if (!url && root.PCP_LEGACY_V4?.mountInline) {
      root.PCP_LEGACY_V4.mountInline(legacyModalEl.querySelector('#pcp-legacy-inline-host'));
    }
  }

  function openHiTechTab(tabId = 'guide') {
    const doc = root.document;
    if (!doc) return;

    const grp = doc.querySelector('#tabs .nav-grp[data-grp="hitech"]');
    // Always close mobile `.sheet` cleanly on selection so no backdrop or pointer block lingers!
    if (grp) grp.classList.remove('sheet');

    if (tabId === 'legacy') {
      // CRITICAL B-12 FIX: Open persistent floating legacy workbench WITHOUT hijacking active game screen,
      // and NEVER close it when the user clicks native game tabs!
      openPersistentLegacyPanel();
      return;
    }

    currentHiTechTab = NAV_ENTRIES.some(e => e.id === tabId) ? tabId : 'guide';
    const screen = ensureHiTechScreen();
    if (!screen) return;

    // Deactivate native screens cleanly and activate `#screen-hitech`
    doc.querySelectorAll('.screen.active').forEach((el) => {
      if (el !== screen) el.classList.remove('active');
    });
    screen.classList.add('active');

    doc.querySelectorAll('#tabs [data-screen].active').forEach(b => b.classList.remove('active'));
    syncActiveState();

    if (root.PCP_PANEL_V4?.mountInto) {
      root.PCP_PANEL_V4.mountInto(screen, currentHiTechTab);
    }
  }

  function syncActiveState() {
    const doc = root.document;
    const grp = doc?.querySelector('#tabs .nav-grp[data-grp="hitech"]');
    if (!grp) return;
    const screenOn = !!doc.getElementById('screen-hitech')?.classList.contains('active');
    const phone = isPhoneViewport();
    const expanded = phone ? grp.classList.contains('sheet') : readGroupOpen();

    if (phone) {
      grp.classList.remove('open');
    } else {
      grp.classList.remove('sheet');
      grp.classList.toggle('open', expanded);
    }

    const head = grp.querySelector('.nav-grp-h');
    const inner = grp.querySelector('.nav-grp-in');
    if (head) {
      head.setAttribute('aria-expanded', String(expanded));
      head.classList.toggle('active', screenOn && (phone || !expanded));
    }
    if (inner) inner.inert = !expanded;

    grp.querySelectorAll('[data-pcp-nav]').forEach((btn) => {
      btn.classList.toggle('active', screenOn && btn.dataset.pcpNav === currentHiTechTab);
    });
    syncHudToggleButton();
  }

  function mountSidebarNav() {
    const doc = root.document;
    const tabs = doc?.getElementById('tabs');
    if (!tabs) return false;

    // INVARIANT: Native 「好友」 (`#tabs [data-screen="friends"]`) MUST NEVER be moved inside `.nav-grp` or hijacked!
    const nativeFriends = tabs.querySelector('[data-screen="friends"]');
    let grp = tabs.querySelector('.nav-grp[data-grp="hitech"]');
    if (nativeFriends && grp && grp.contains(nativeFriends)) {
      grp.before(nativeFriends);
    }

    ensureHiTechScreen();

    if (!grp) {
      grp = doc.createElement('div');
      grp.className = 'nav-grp';
      grp.dataset.grp = 'hitech';
      grp.innerHTML =
        `<button class="nav-grp-h" type="button" aria-expanded="false" aria-controls="nav-grp-hitech">` +
        cloneNativeIconHtml('pokedex') +
        `<span class="l">高科技</span>` +
        `<span class="nav-chev" aria-hidden="true"></span>` +
        `</button>` +
        `<div class="nav-grp-in" id="nav-grp-hitech" inert>` +
        `<div><span class="nav-grp-t">高科技 v4.0</span></div>` +
        `</div>`;

      const anchor =
        tabs.querySelector(':scope > [data-screen="shop"]') ||
        tabs.querySelector(':scope > [data-screen="friends"]') ||
        tabs.lastElementChild;
      if (anchor) anchor.after(grp);
      else tabs.appendChild(grp);
    }

    const listHost = grp.querySelector('.nav-grp-in > div');
    if (listHost) {
      for (const item of NAV_ENTRIES) {
        let btn = listHost.querySelector(`[data-pcp-nav="${item.id}"]`);
        if (!btn) {
          btn = doc.createElement('button');
          btn.type = 'button';
          btn.dataset.pcpNav = item.id;
          btn.innerHTML = `${cloneNativeIconHtml(item.iconRef)}<span class="l">${item.label}</span>`;
          listHost.appendChild(btn);
        }
      }
    }

    // Standalone 「悬浮条」 toggle right above `.nav-grp[data-grp="hitech"]`!
    let hudBtn = tabs.querySelector(':scope > [data-pcp-hud="1"]');
    if (!hudBtn) {
      hudBtn = doc.createElement('button');
      hudBtn.type = 'button';
      hudBtn.dataset.pcpHud = '1';
      hudBtn.innerHTML = `${cloneNativeIconHtml('adventure')}<span class="l">悬浮条</span><span class="pcp-hud-dot" aria-hidden="true"></span>`;
    }
    if (hudBtn.nextElementSibling !== grp) {
      grp.before(hudBtn);
    }

    if (!hudBtn.dataset.bound) {
      hudBtn.dataset.bound = '1';
      hudBtn.addEventListener('click', (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        const currentlyHidden = !!root.PCP_HUD_INSTANCE?.isHidden?.();
        root.PCP_HUD_INSTANCE?.setHidden?.(!currentlyHidden);
        if (currentlyHidden) root.PCP_HUD_INSTANCE?.setMini?.(false);
        syncHudToggleButton();
      });
    }

    const headBtn = grp.querySelector('.nav-grp-h');
    if (headBtn && !headBtn.dataset.bound) {
      headBtn.dataset.bound = '1';
      let lastToggleAt = 0;
      const onHeadActivate = (ev) => {
        const now = (root.performance && performance.now()) || Date.now();
        // Phone fires pointerup then click; without debounce the group opens and instantly closes.
        if (now - lastToggleAt < 320) return;
        lastToggleAt = now;
        ev.preventDefault();
        ev.stopPropagation();
        if (typeof ev.stopImmediatePropagation === 'function') ev.stopImmediatePropagation();
        setHiTechExpanded(grp, !isHiTechVisuallyExpanded(grp));
      };
      headBtn.addEventListener('click', onHeadActivate, true);
      headBtn.addEventListener('pointerup', (ev) => {
        if (ev.button != null && ev.button !== 0) return;
        // Prefer pointerup on touch; click still covered by debounce.
        onHeadActivate(ev);
      }, true);
    }

    if (!grp.dataset.itemsBound) {
      grp.dataset.itemsBound = '1';
      grp.addEventListener('click', (ev) => {
        const navBtn = ev.target.closest?.('[data-pcp-nav]');
        if (!navBtn) return;
        ev.preventDefault();
        ev.stopPropagation();
        openHiTechTab(navBtn.dataset.pcpNav);
      });
    }

    // Listen to native game tab switches to deactivate `#screen-hitech` cleanly (while NEVER closing `legacyModalEl`!)
    if (!tabs.dataset.pcpNativeTabWatch) {
      tabs.dataset.pcpNativeTabWatch = '1';
      tabs.addEventListener('click', (ev) => {
        const nativeScreenBtn = ev.target.closest?.('[data-screen]');
        if (!nativeScreenBtn) return;
        const htScreen = doc.getElementById('screen-hitech');
        if (htScreen?.classList.contains('active')) {
          htScreen.classList.remove('active');
        }
        grp.classList.remove('sheet');
        requestAnimationFrame(syncActiveState);
      });
    }

    syncActiveState();
    return true;
  }

  function initSidebarNav() {
    const doc = root.document;
    if (!doc) return;
    if (!mountSidebarNav()) {
      const obs = new MutationObserver(() => {
        if (mountSidebarNav()) obs.disconnect();
      });
      obs.observe(doc.documentElement, { childList: true, subtree: true });
    }
  }

  root.PCP_SIDEBAR_NAV = Object.freeze({
    NAV_ENTRIES,
    initSidebarNav,
    mountSidebarNav,
    openHiTechTab,
    openPersistentLegacyPanel,
    syncHudToggleButton,
    getCurrentTab: () => currentHiTechTab,
    setHiTechExpanded,
    isHiTechVisuallyExpanded
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
