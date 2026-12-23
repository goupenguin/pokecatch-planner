/**
 * Poke'Catch Planner v4.0.1 — Auto Slot Machine Turbo Controller (`slot-turbo.js`)
 * Implements Sections 7.1, 8.1, 14.1:
 *   1. Cross-`bet × lines` deterministic `fixedRoll("slot", "${bet}x${lines}:${wt}", reelIdx)` lookahead.
 *   2. Quick-Stop (`ds?.()`) Turbo Reel Skip: clicks the spin button during `tt === true` reel spin
 *      to cancel the `650ms / 330ms / 1700ms` per-reel wait timers, cutting runtime to ~20–30%!
 *   3. B-01 Fix: ZERO `wildFresh` false blocks when background adventure battles update save!
 *   4. B-02 Fix: ZERO `window.blur` or `!document.hasFocus()` cancellation!
 *   5. B-03 Fix: Safe `16.3M` compact money parsing via `PCP_RNG.parseCompactNumber`.
 *   6. Tiny non-intrusive `pachi`/`mys` & `pushsky` deterministic PRNG badges on the Casino bar.
 *   7. ZERO legacy 8-hour AFK code!
 */
(function (root) {
  'use strict';

  const RNG = root.PCP_RNG;
  const PLANNER = root.PCP_SLOT_PLANNER;

  let activeRun = null;
  let budgetPct = 100;
  let statusNotice = '';
  let cachedPlan = null;
  let cachedPlanSig = '';

  function readSafeMoney(snap, doc) {
    if (snap && Number.isFinite(+snap.money) && +snap.money >= 0) {
      return +snap.money;
    }
    const moneyEl = doc?.getElementById('money');
    if (moneyEl) {
      const parsed = RNG?.parseCompactNumber ? RNG.parseCompactNumber(moneyEl.textContent) : null;
      if (Number.isFinite(parsed)) return parsed;
    }
    return 0;
  }

  function getPlanForSnap(snap, doc) {
    if (!PLANNER || !snap) return null;
    const money = readSafeMoney(snap, doc);
    const sqSig = JSON.stringify(snap.casino?.sq || {});
    const sig = `${snap.seed?.since}:${snap.seed?.id}|${money}|${budgetPct}|${sqSig}`;
    if (cachedPlan && cachedPlanSig === sig) return cachedPlan;
    cachedPlan = PLANNER.planOptimalCrossBucketSpins(snap, {
      money,
      budgetPct,
      lineChoices: [3],
      horizon: 40,
      maxSpins: 60
    });
    cachedPlanSig = sig;
    return cachedPlan;
  }

  function findCasinoControls(screen) {
    if (!screen) return null;
    const multBtn =
      screen.querySelector('.cs-mult, [data-cs-mult], .cs-slots button.ghost') ||
      [...screen.querySelectorAll('button')].find(b => /^×?\s*(1|5|10|50|100|250)\b/.test((b.textContent || '').trim()));
    const spinBtn =
      screen.querySelector('.cs-spin, .cs-bet, [data-cs-spin], .cs-slots button.gold') ||
      [...screen.querySelectorAll('button')].find(b => /spin|jouer|摇|下注|cs-betv/i.test(b.innerHTML || b.textContent || ''));
    const strips = screen.querySelectorAll('.cs-slots .cs-reels .cs-strip');
    return { multBtn, spinBtn, strips };
  }

  function parseButtonMult(btn) {
    if (!btn) return null;
    const m = /(1|5|10|50|100|250)/.exec(btn.textContent || '');
    return m ? +m[1] : null;
  }

  function stopTurboRun(reason = '') {
    if (activeRun) {
      if (activeRun.timer) clearTimeout(activeRun.timer);
      activeRun = null;
    }
    statusNotice = reason;
    root.PCP_NATIVE_CARDS?.refreshSlot?.('casino');
  }

  /**
   * Executes one deterministic spin + 3 quick-stop (`ds?.()`) taps without racing past `tt` reset!
   */
  function stepTurboLoop() {
    const run = activeRun;
    if (!run) return;
    const doc = root.document;
    const screen = doc?.querySelector('#screen-casino.active') || doc?.querySelector('#screen-casino');
    if (!screen || !doc?.querySelector('#screen-casino.active')) {
      // Keep the switch ON; retry briefly instead of dying after one click when the tab flickers.
      run.misses = (run.misses || 0) + 1;
      if (run.misses > 40) {
        stopTurboRun('已离开游戏城，自动暂停');
        return;
      }
      statusNotice = '连续摇已打开，请停在老虎机页…';
      root.PCP_NATIVE_CARDS?.refreshSlot?.('casino');
      run.timer = setTimeout(stepTurboLoop, 200);
      return;
    }
    run.misses = 0;

    // Advance queue to next non-empty bucket pick
    while (run.queue.length > 0 && run.queue[0].remaining <= 0) {
      run.queue.shift();
    }
    if (!run.queue.length) {
      stopTurboRun(`已完成 ${run.completedSpins} 把极速摇奖（预计收获 +${run.expectedCoins} 币）`);
      return;
    }

    let ctrls = findCasinoControls(screen);
    if (!ctrls?.spinBtn || !ctrls?.multBtn) {
      const slotTab = screen.querySelector('[data-cs-tab="slot"], [data-tab="slot"]');
      if (slotTab && (run.tabRetries || 0) < 6) {
        run.tabRetries = (run.tabRetries || 0) + 1;
        try { slotTab.click(); } catch (_) {}
        statusNotice = '正在切到老虎机子页…';
        root.PCP_NATIVE_CARDS?.refreshSlot?.('casino');
        run.timer = setTimeout(stepTurboLoop, 160);
        return;
      }
      statusNotice = '请切到老虎机子页再启动';
      activeRun = null;
      root.PCP_NATIVE_CARDS?.refreshSlot?.('casino');
      return;
    }
    run.tabRetries = 0;

    // If spin is currently animating (`multBtn.disabled === true`), send quick-stop tap (`ds?.()`) on `spinBtn`!
    if (ctrls.multBtn.disabled) {
      if (run.quickTapsSent < 3) {
        run.quickTapsSent++;
        try { ctrls.spinBtn.click(); } catch (_) {}
        run.timer = setTimeout(stepTurboLoop, 70);
        return;
      }
      // Wait cleanly for animation completion `Ft` (`!multBtn.disabled`)
      run.timer = setTimeout(stepTurboLoop, 55);
      return;
    }

    // Ready for next spin! Cycle multiplier button to target `bet`
    const targetPick = run.queue[0];
    for (let guard = 0; guard < 8 && parseButtonMult(ctrls.multBtn) !== targetPick.bet; guard++) {
      ctrls.multBtn.click();
    }
    if (parseButtonMult(ctrls.multBtn) !== targetPick.bet) {
      run.multRetries = (run.multRetries || 0) + 1;
      if (run.multRetries <= 4) {
        run.timer = setTimeout(stepTurboLoop, 110);
        return;
      }
      // Continue with current available multiplier rather than halting after 1 spin
      run.multRetries = 0;
    } else {
      run.multRetries = 0;
    }

    // Fire spin & schedule first quick-stop tap right after all 3 reels launch (~140ms)
    targetPick.remaining--;
    run.completedSpins++;
    run.quickTapsSent = 0;
    statusNotice = `极速摇奖中：×${targetPick.bet}（已完成 ${run.completedSpins}/${run.totalSpins} 把）`;
    root.PCP_NATIVE_CARDS?.refreshSlot?.('casino');

    try { ctrls.spinBtn.click(); } catch (_) {}
    const firstQuickDelay = targetPick.bet >= 100 ? 45 : targetPick.bet >= 50 ? 60 : 125;
    run.timer = setTimeout(stepTurboLoop, firstQuickDelay);
  }

  function toggleTurboRun() {
    if (activeRun) {
      stopTurboRun('已手动停止');
      return;
    }
    const snap = root.PCP_V4?.syncSnapshot?.() || root.PCP_V4?.getSnapshot?.();
    const plan = getPlanForSnap(snap, root.document);
    if (!plan || !plan.picks.length) {
      statusNotice = '当前预算不足 1 把（需 ≥2,500 金币）';
      root.PCP_NATIVE_CARDS?.refreshSlot?.('casino');
      return;
    }

    // NOTE: Deliberately ZERO `wildFresh()` check and ZERO `window.blur` listener (fixes B-01 & B-02)!
    activeRun = {
      totalSpins: plan.totalSpins,
      completedSpins: 0,
      expectedCoins: plan.totalCoins,
      quickTapsSent: 0,
      queue: plan.picks.map(p => ({ bet: p.bet, lines: p.lines, remaining: p.steps })),
      timer: null
    };
    stepTurboLoop();
  }

  function cycleBudgetPct() {
    const steps = [25, 50, 100];
    budgetPct = steps[(steps.indexOf(budgetPct) + 1) % steps.length];
    cachedPlanSig = '';
    root.PCP_NATIVE_CARDS?.refreshSlot?.('casino');
  }

  function renderCasinoSlotHtml(snap, badges) {
    const plan = getPlanForSnap(snap, root.document);
    const mysNext = badges?.pachiMys?.[0] || PLANNER?.predictNextMysteryPrizes?.(snap, 1)?.[0];
    const pushNext = badges?.pushSky?.[0] || PLANNER?.predictNextPushSkyDrops?.(snap, 1)?.[0];

    const money = readSafeMoney(snap, root.document);
    const spentEst = plan ? Math.round((plan.totalCost || plan.budgetUsed || 0)) : 0;
    const netEst = plan ? Math.round((plan.totalCoins || 0) - spentEst) : 0;
    const planSummary = plan && plan.picks.length
      ? `预算 ${budgetPct}% · 组合 ${plan.picks.slice(0, 3).map(p => `×${p.bet}×${p.steps}`).join('+')} · 预计净收益 <b style="color:var(--pcp-accent-emerald)">${netEst >= 0 ? '+' : ''}${netEst}</b> / 毛收 +${plan.totalCoins}` +
        (plan.totalSevens > 0 ? ` <span class="pcp-badge-warn">777×${plan.totalSevens}</span>` : '') +
        ` <span style="color:var(--pcp-text-muted)">现金 ${Math.round(money)}</span>`
      : '金币不足或等待同步存档';

    const rngBadges =
      (mysNext ? `<span class="pcp-badge-rng" title="弹珠机下一神秘奖">弹珠神秘: ${mysNext.name}</span>` : '') +
      (pushNext ? `<span class="pcp-badge-rng" title="推币机下一天降奖励">推币天降: ${pushNext.name}</span>` : '');

    return (
      `<div class="pcp-slot-bar">` +
      `<div style="display:flex;align-items:center;flex-wrap:wrap;gap:6px;min-width:0">` +
      `<span class="pcp-slot-title">🎰 极速老虎机</span>` +
      `<button type="button" class="pcp-btn-ghost" data-slot-act="budget">预算 ${budgetPct}%</button>` +
      `<span>${statusNotice || planSummary}</span>` +
      rngBadges +
      `</div>` +
      `<button type="button" class="pcp-btn-primary${activeRun ? ' is-running' : ''}" data-slot-act="toggle">` +
      (activeRun ? ('停止连续摇 · 已摇 ' + activeRun.completedSpins + ' 把') : '打开连续摇（一直摇到结束）') +
      `</button>` +
      `</div>`
    );
  }

  function handleSlotClick(ev) {
    const btn = ev.target.closest?.('[data-slot-act]');
    if (!btn) return false;
    ev.preventDefault();
    ev.stopPropagation();
    const act = btn.dataset.slotAct;
    if (act === 'toggle') toggleTurboRun();
    else if (act === 'budget') cycleBudgetPct();
    return true;
  }

  root.PCP_SLOT_TURBO = Object.freeze({
    readSafeMoney,
    getPlanForSnap,
    toggleTurboRun,
    stopTurboRun,
    cycleBudgetPct,
    renderCasinoSlotHtml,
    handleSlotClick,
    isRunning: () => !!activeRun
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
