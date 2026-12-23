/**
 * Poke'Catch Planner v4.0.1 — Full-Auto Coin Pusher (推币机)
 * Uses the native casino push controls:
 *   - tab button [data-cs-tab="push"]
 *   - quantity .cs-uqty / .cs-mult
 *   - launch .cs-ulaunch / .cs-start
 *   - native auto .cs-uauto / .cs-auto
 * Keeps launching until tokens run out or the user stops. Not the slot machine.
 */
(function (root) {
  'use strict';

  let activeRun = null;
  let statusNotice = '';
  let budgetPct = 100;

  function readTokens(snap, doc) {
    if (snap && Number.isFinite(+snap.casino?.coins)) return +snap.casino.coins;
    const el = doc?.querySelector?.('.cs-push .cs-jetons, .cs-jwallet .cs-jetons, #screen-casino .cs-jetons');
    if (el) {
      const n = String(el.textContent || '').replace(/[^0-9]/g, '');
      if (n) return +n;
    }
    return 0;
  }

  function findPushScreen(doc) {
    return doc?.querySelector?.('#screen-casino.active') || doc?.querySelector?.('#screen-casino');
  }

  function ensurePushTab(screen) {
    if (!screen) return false;
    if (screen.querySelector('.cs-machine.cs-push:not([hidden])') ||
        screen.dataset.tab === 'push' ||
        screen.querySelector('[data-cs-tab="push"].on')) {
      return !!screen.querySelector('.cs-machine.cs-push');
    }
    const tab = screen.querySelector('[data-cs-tab="push"]');
    if (tab && !tab.disabled && !tab.classList.contains('locked')) {
      try { tab.click(); } catch (_) {}
      return true;
    }
    return false;
  }

  function findPushControls(screen) {
    if (!screen) return null;
    const machine = screen.querySelector('.cs-machine.cs-push') || screen;
    const autoBtn =
      machine.querySelector('.cs-uauto, .cs-auto.cs-uauto, button.cs-auto') ||
      [...machine.querySelectorAll('button')].find((b) => /自动|automat/i.test(b.getAttribute('aria-label') || b.textContent || ''));
    const launchBtn =
      machine.querySelector('.cs-ulaunch, .cs-start.cs-ulaunch, button.cs-start') ||
      [...machine.querySelectorAll('button')].find((b) => /LANCER|投币|发射|开始/i.test(b.textContent || ''));
    const qtyBtn =
      machine.querySelector('.cs-uqty, .cs-mult.cs-uqty, button.cs-mult') ||
      [...machine.querySelectorAll('button')].find((b) => /^×?\s*(1|5|10|50|100)\b/.test((b.textContent || '').trim()));
    return { autoBtn, launchBtn, qtyBtn, machine };
  }

  function parseQty(btn) {
    if (!btn) return null;
    const m = /(1|5|10|50|100)/.exec(btn.textContent || '');
    return m ? +m[1] : null;
  }

  function stopPushRun(reason) {
    if (activeRun) {
      if (activeRun.timer) clearTimeout(activeRun.timer);
      activeRun = null;
    }
    statusNotice = reason || '';
    root.PCP_NATIVE_CARDS?.refreshSlot?.('casino');
  }

  function stepPushLoop() {
    const run = activeRun;
    if (!run) return;
    const doc = root.document;
    const screen = findPushScreen(doc);
    if (!screen || !doc?.querySelector('#screen-casino.active')) {
      run.misses = (run.misses || 0) + 1;
      if (run.misses > 50) {
        stopPushRun('已离开游戏城，推币机自动暂停');
        return;
      }
      statusNotice = '全自动推币已打开，请停在推币机页…';
      root.PCP_NATIVE_CARDS?.refreshSlot?.('casino');
      run.timer = setTimeout(stepPushLoop, 220);
      return;
    }
    run.misses = 0;
    ensurePushTab(screen);
    const ctrls = findPushControls(screen);
    if (!ctrls?.launchBtn) {
      run.misses = (run.misses || 0) + 1;
      if (run.misses > 40) {
        stopPushRun('未找到推币机发射按钮');
        return;
      }
      run.timer = setTimeout(stepPushLoop, 250);
      return;
    }

    const tokens = readTokens(run.snap, doc);
    const minCost = 1;
    if (tokens < minCost) {
      stopPushRun('代币不足，全自动推币已停（已投 ' + run.launches + ' 次）');
      return;
    }
    if (run.tokenBudget > 0 && run.spentTokens >= run.tokenBudget) {
      stopPushRun('已用完本次预算，全自动推币结束（已投 ' + run.launches + ' 次）');
      return;
    }

    // Prefer native auto toggle when present
    if (ctrls.autoBtn && ctrls.autoBtn.getAttribute('aria-pressed') !== 'true') {
      try { ctrls.autoBtn.click(); } catch (_) {}
      statusNotice = '已打开游戏自带推币自动';
      root.PCP_NATIVE_CARDS?.refreshSlot?.('casino');
      run.timer = setTimeout(stepPushLoop, 400);
      return;
    }

    // Cycle qty toward 10 as a stable default when not in native auto
    if (ctrls.qtyBtn && ctrls.autoBtn?.getAttribute('aria-pressed') !== 'true') {
      for (let g = 0; g < 6 && parseQty(ctrls.qtyBtn) !== 10; g++) {
        try { ctrls.qtyBtn.click(); } catch (_) {}
      }
    }

    if (ctrls.launchBtn.disabled) {
      run.timer = setTimeout(stepPushLoop, 120);
      return;
    }

    const qty = parseQty(ctrls.qtyBtn) || 10;
    try { ctrls.launchBtn.click(); } catch (_) {}
    run.launches += 1;
    run.spentTokens += qty;
    statusNotice = '全自动推币中 · 已投 ' + run.launches + ' 次';
    root.PCP_NATIVE_CARDS?.refreshSlot?.('casino');
    run.timer = setTimeout(stepPushLoop, 180);
  }

  function togglePushRun() {
    if (activeRun) {
      // Also try to turn off native auto
      try {
        const screen = findPushScreen(root.document);
        const ctrls = findPushControls(screen);
        if (ctrls?.autoBtn && ctrls.autoBtn.getAttribute('aria-pressed') === 'true') {
          ctrls.autoBtn.click();
        }
      } catch (_) {}
      stopPushRun('已手动停止全自动推币');
      return;
    }
    const snap = root.PCP_V4?.syncSnapshot?.() || root.PCP_V4?.getSnapshot?.() || null;
    const doc = root.document;
    const tokens = readTokens(snap, doc);
    if (tokens < 1) {
      statusNotice = '代币不足，无法启动全自动推币';
      root.PCP_NATIVE_CARDS?.refreshSlot?.('casino');
      return;
    }
    const screen = findPushScreen(doc);
    ensurePushTab(screen);
    activeRun = {
      snap: snap,
      launches: 0,
      spentTokens: 0,
      tokenBudget: Math.max(1, Math.floor(tokens * (budgetPct / 100))),
      timer: null,
      misses: 0
    };
    stepPushLoop();
  }

  function cycleBudgetPct() {
    budgetPct = budgetPct >= 100 ? 25 : budgetPct >= 50 ? 100 : budgetPct >= 25 ? 50 : 100;
    root.PCP_NATIVE_CARDS?.refreshSlot?.('casino');
  }

  function renderPushHtml(snap) {
    const doc = root.document;
    const tokens = readTokens(snap, doc);
    const running = !!activeRun;
    return (
      '<div class="pcp-slot-bar" data-pcp-push="1" style="margin-top:6px">' +
      '<div style="display:flex;align-items:center;flex-wrap:wrap;gap:6px;min-width:0">' +
      '<span class="pcp-slot-title">🪙 全自动推币机</span>' +
      '<button type="button" class="pcp-btn-ghost" data-push-act="budget">预算 ' + budgetPct + '%</button>' +
      '<span>' + (statusNotice || ('代币 ' + Math.round(tokens))) + '</span>' +
      '</div>' +
      '<button type="button" class="pcp-btn-primary' + (running ? ' is-running' : '') + '" data-push-act="toggle">' +
      (running ? ('停止推币 · 已投 ' + activeRun.launches + ' 次') : '打开全自动推币（一直投到预算用完）') +
      '</button></div>'
    );
  }

  function handlePushClick(ev) {
    const btn = ev.target.closest?.('[data-push-act]');
    if (!btn) return false;
    ev.preventDefault();
    ev.stopPropagation();
    const act = btn.dataset.pushAct;
    if (act === 'toggle') togglePushRun();
    else if (act === 'budget') cycleBudgetPct();
    return true;
  }

  root.PCP_PUSH_TURBO = Object.freeze({
    togglePushRun,
    stopPushRun,
    cycleBudgetPct,
    renderPushHtml,
    handlePushClick,
    isRunning: () => !!activeRun,
    version: '4.0.1'
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
