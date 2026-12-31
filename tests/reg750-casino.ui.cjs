'use strict';
// REG750 offline regression suite for Coin Pusher & Slot Machine (0.6.401).
// Covers: budget, coin return/recycle, final settlement race, tab switch,
// delayed signals, trade (linkSide='to') and pause (pcp-pause) protection.
// Synthetic local saves only; zero network or real save access.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const play = require(process.env.PCP_PLAYWRIGHT || 'playwright');

const ROOT = path.resolve(__dirname, '..');
const CHROME_DIR = path.resolve(process.env.PCP_CHROME_DIR || path.join(ROOT, 'chrome'));
const DIST_DIR = process.env.PCP_DIST633 ? path.resolve(process.env.PCP_DIST633) : '';
const engine = process.env.ENGINE407 || 'chromium';

async function testPushFinalSettlementAndDrainGuards(browser) {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, offline: true });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  try {
    await page.setContent(
      '<meta charset="utf-8"><main class="active" id="screen-casino" data-tab="push">' +
      '<div id="cs-sum"><b>10</b> 代币</div><section data-game425="push"></section>' +
      '<div class="cs-push"><button class="cs-uauto" aria-pressed="false">自动</button>' +
      '<button class="cs-uqty">×1</button><button class="cs-ulaunch"><b class="cs-ucost">10</b></button></div></main>'
    );
    for (const f of ['core', 'push425']) await page.addScriptTag({ path: path.join(CHROME_DIR, f + '.js') });

    const res = await page.evaluate(async () => {
      let now = 20000, tid = 0;
      const queue = new Map();
      const get = s => document.querySelector(s);
      const screen = get('main'), box = get('section'), sum = get('#cs-sum');
      Object.defineProperty(performance, 'now', { value: () => now });
      window.setTimeout = (fn, ms = 0) => { queue.set(++tid, { at: now + ms, fn }); return tid; };
      window.clearTimeout = k => queue.delete(k);
      window.requestAnimationFrame = fn => setTimeout(() => fn(now), 16);
      window.cancelAnimationFrame = window.clearTimeout;
      async function tick(ms) {
        const end = now + ms;
        let n = 0;
        await Promise.resolve();
        while (queue.size) {
          const [k, { at, fn }] = [...queue].sort((a, b) => a[1].at - b[1].at)[0];
          if (at > end) break;
          if (++n > 2000) throw Error('timer loop');
          queue.delete(k); now = at; fn(); await Promise.resolve();
        }
        now = end; await Promise.resolve();
      }
      const wallet = n => { sum.innerHTML = '<b>' + n + '</b> 代币'; };
      let save, ctrl, why, launches, refreshes;
      function mount(coins) {
        ctrl?.destroy();
        if (queue.size) throw Error('leftover timer');
        box.replaceChildren();
        screen.dataset.tab = 'push';
        screen.classList.add('active');
        get('.cs-uauto').setAttribute('aria-pressed', 'false');
        const aim = document.createElement('select');
        aim.innerHTML = '<option value="direct">直接投币</option>';
        box.append(aim);
        wallet(coins);
        save = { coins, push: { played: 2, paid: 20, won: 5 } };
        why = ''; launches = 0; refreshes = 0;
        ctrl = PCP.push425({
          screen, box, owner: 'reg750',
          forecast: { aim, blocked: () => false, coin() {}, budget510() {} },
          guard: () => why,
          snapshot: () => save,
          refresh() { refreshes++; }
        });
        aim.value = 'direct';
        get('.cs-ulaunch').onclick = () => { launches++; };
      }
      const show = () => ({
        note: get('[data-note425]')?.textContent || '',
        receipt: get('[data-receipt570] span')?.textContent || '',
        launches, refreshes, waits: queue.size,
        go: get('[data-go425]')?.textContent || ''
      });

      // Case 1: Save-before-DOM-debit race (pcp-save-ready arrives while r.wait===true before #cs-sum mutates)
      mount(10);
      get('[data-go425]').click();
      await tick(600); // launch fired, r.wait === true, #cs-sum still 10
      // Save already reflects debit + 0 return and update() fires BEFORE #cs-sum updates:
      save = { coins: 0, push: { played: 3, paid: 30, won: 5 } };
      ctrl.update();
      // Now DOM #cs-sum updates to 0, with NO subsequent update() call:
      wallet(0);
      await tick(5000);
      const raceConfirmed = show();

      // Case 2: Delayed save truly not arrived yet -> must stay unconfirmed during drain, call refresh() once, then confirm on arrival
      mount(10);
      get('[data-go425]').click();
      await tick(600);
      wallet(0);
      await tick(5000);
      const stillPending = show();
      // Wrong paid must not confirm
      save = { coins: 0, push: { played: 3, paid: 20, won: 5 } };
      ctrl.update();
      const wrongPaid = show();
      save = { coins: 0, push: { played: 3, paid: 30, won: 105 } };
      ctrl.update();
      const wrongWon = show();
      // Matching delayed save confirms
      save = { coins: 0, push: { played: 3, paid: 30, won: 5 } };
      ctrl.update();
      const delayedConfirmed = show();

      // Exact totals from a different owner must not confirm the old receipt,
      // whether they arrive while landing or after its timer has expired.
      const mismatches = [];
      for (const delay of [100, 5000]) {
        mount(10);
        get('[data-go425]').click();
        await tick(600);
        wallet(0);
        await tick(delay);
        why = '请核对训练家';
        save = { coins: 0, push: { played: 3, paid: 30, won: 5 } };
        ctrl.update();
        await tick(5000);
        mismatches.push(show());
      }
      // Case 3: Drain-window guards (tab switch, trade lock, wild shiny, Alakazite, pause) halt IMMEDIATELY, never wait 3.2s or report 投完了
      const drainGuards = {};
      for (const [name, trigger] of [
        ['tab', () => { screen.dataset.tab = 'slots'; }],
        ['trade', () => { why = '请核对训练家'; }],
        ['shiny', () => { why = '遇到野生异色，已暂停'; }],
        ['mega', () => { why = '胡地进化石在台上，请手动瞄准'; }],
        ['auto', () => { get('.cs-uauto').setAttribute('aria-pressed', 'true'); }],
        ['pause', () => { window.dispatchEvent(new CustomEvent('pcp-pause', { detail: true })); }]
      ]) {
        mount(10);
        get('[data-go425]').click();
        await tick(600);
        wallet(0);
        await tick(900); // now inside 3.2s drainUntil568 window
        trigger();
        await tick(400); // far shorter than remaining 2.8s drain
        drainGuards[name] = show();
      }

      // Case 4: Delayed coin return during drain respects pause button (no launch while paused, resumes on 继续)
      mount(10);
      get('[data-go425]').click();
      await tick(600);
      wallet(0);
      await tick(900); // inside drainUntil568
      get('[data-go425]').click(); // pause during drain
      wallet(10); // delayed +10 coin return arrives while paused!
      await tick(1500);
      const whilePaused = show();
      get('[data-go425]').click(); // resume -> should launch the returned coin
      await tick(700);
      const afterResume = show();
      wallet(0);
      save = { coins: 0, push: { played: 4, paid: 40, won: 15 } };
      await tick(5000);
      const finalRecycle = show();
      ctrl.destroy();
      return { raceConfirmed, stillPending, mismatches, wrongWon, wrongPaid, delayedConfirmed, drainGuards, whilePaused, afterResume, finalRecycle };
    });

    assert.equal(res.raceConfirmed.launches, 1);
    assert.equal(res.raceConfirmed.waits, 0);
    assert.match(res.raceConfirmed.receipt, /投完了 · 投 1 枚 · 扣 10 · 回 0（回币率 0%）· 净花 10 币/);

    assert.match(res.stillPending.receipt, /回币待核对/);
    assert.equal(res.stillPending.refreshes, 1, 'drain start requests one refresh when unconfirmed');
    assert.match(res.wrongPaid.receipt, /回币待核对/);
    assert.match(res.wrongWon.receipt, /回币待核对/);
    for (const st of res.mismatches) {
      assert.equal(st.launches, 1);
      assert.doesNotMatch(st.receipt, /回币率/);
      assert.equal(st.waits, 0);
    }
    assert.match(res.delayedConfirmed.receipt, /回 0（回币率 0%）· 净花 10 币/);

    for (const [name, st] of Object.entries(res.drainGuards)) {
      assert.equal(st.waits, 0, 'drain guard ' + name + ' must clear timer immediately: ' + JSON.stringify(st));
      assert.equal(st.launches, 1, 'drain guard ' + name + ' must not relaunch');
      assert.doesNotMatch(st.note, /投完了/, 'drain guard ' + name + ' must not falsely report 投完了: ' + st.note);
    }
    assert.match(res.drainGuards.tab.note, /已离开推币机/);
    assert.match(res.drainGuards.trade.note, /请核对训练家/);
    assert.match(res.drainGuards.shiny.note, /遇到野生异色/);
    assert.match(res.drainGuards.mega.note, /胡地进化石/);
    assert.match(res.drainGuards.auto.note, /原生自动已接管/);
    assert.match(res.drainGuards.pause.note, /已停止/);

    assert.equal(res.whilePaused.launches, 1, 'paused drain must not launch returned coin');
    assert.equal(res.whilePaused.go, '继续');
    assert.equal(res.afterResume.launches, 2, 'resuming launches returned coin');
    assert.match(res.finalRecycle.receipt, /投完了 · 投 2 枚 · 扣 20 · 回 10（回币率 50%）· 净花 10 币/);
    assert.deepEqual(errors, []);
    console.log('PASS reg750-push settlement race, drain guards (6), delayed return + pause');
  } finally {
    await page.close();
  }
}

// The pusher uses the same verified offline setup in push717-native.ui.cjs.
async function testNativeSlots(browser) {
  if (!DIST_DIR || !fs.existsSync(path.join(DIST_DIR, 'public-0640-app.js'))) {
    console.log('SKIP native slots (offline client unavailable)');
    return;
  }
  process.env.PCP_CLIENT = '0640';
  process.env.BOX515 ||= '12';
  process.env.CHROME515 = CHROME_DIR;
  const setup = require('./heat515.ui.cjs');
  await setup(browser, 390, async page => {
      page.setDefaultTimeout(12000);
      const syncSave = async () => {
        await page.evaluate(() => { real440.Game.save(); document.dispatchEvent(new Event('visibilitychange')); });
        await page.waitForTimeout(1150);
      };
      await page.evaluate(() => {
        real440.Game.S.adv.badges.push('Maître Kalos');
        if(!real440.Game.regionDone('kalos'))throw Error('pusher must be unlocked');
        real440.Game.S.money = 25000;
        real440.Game.save();
        visit515('underground'); visit515('casino');
        document.querySelector('[data-cs-tab="slots"]').click();
        window.slotStarts = 0;
        document.addEventListener('click', e => {
          if (e.target.closest('.cs-slots .cs-start') && !document.querySelector('.cs-slots .cs-mult')?.disabled) window.slotStarts++;
        }, true);
      });
      await page.locator('[data-fast166]:enabled').waitFor();
      const autoCheck = page.locator('[data-auto222]');
      if (await autoCheck.isChecked()) await autoCheck.evaluate(b => b.click());

      // Budget % cycle
      const pctBtn = page.locator('[data-pct166]');
      const pcts = [await pctBtn.textContent()];
      for (let i = 0; i < 4; i++) { await pctBtn.click(); pcts.push(await pctBtn.textContent()); }
      assert.deepEqual(pcts, ['预算 100%', '预算 10%', '预算 25%', '预算 50%', '预算 100%']);

      // Trade lock disables slots
      await page.evaluate(() => { real440.Game.S.link = { side: 'to' }; });
      await syncSave();
      assert.equal(await page.locator('[data-fast166]').isDisabled(), true, '0.6.401 linkSide=to disables slots');

      // Real multi-spin final settlement
      await page.evaluate(() => { delete real440.Game.S.link; real440.Game.S.money = 12500; });
      await syncSave();
      await page.locator('[data-fast166]:enabled').waitFor();
      const before = await page.evaluate(() => ({ money: real440.Game.S.money, coins: real440.Game.S.items.coin || 0 }));
      await page.locator('[data-fast166]').click();
      await page.waitForFunction(() => /本批完成|省时收尾/.test(document.querySelector('[data-result166]')?.textContent || ''), null, { timeout: 25000 });
      const after = await page.evaluate(() => ({
        money: real440.Game.S.money, coins: real440.Game.S.items.coin || 0,
        n: real440.Game.S.casino?.n, msg: document.querySelector('[data-result166]')?.textContent || '', starts: window.slotStarts
      }));
      assert.ok(after.starts >= 1 && after.n.spins === after.starts);
      assert.equal(before.money - after.money, after.n.spent);
      assert.equal(after.coins - before.coins, after.n.won);
      assert.ok(after.msg.includes('已确认 ' + after.n.spins + ' 把 / ' + after.n.won + ' 枚'));

      // Tab switch mid-batch interrupts cleanly without extra spins
      await page.evaluate(() => { real440.Game.S.money = 500000; });
      await syncSave();
      await page.locator('[data-fast166]:enabled').waitFor();
      const spinsPreTab = await page.evaluate(() => real440.Game.S.casino.n.spins);
      await page.locator('[data-fast166]').click();
      await page.waitForFunction(n => (real440.Game.S.casino?.n?.spins || 0) > n, spinsPreTab, { timeout: 8000 });
      const startsAtExit = await page.evaluate(() => {
        document.querySelector('[data-cs-tab="push"]').click();
        if (document.getElementById('screen-casino').dataset.tab !== 'push') throw Error('native tab did not change');
        return slotStarts;
      });
      await page.waitForTimeout(1400);
      const spinsPostTab = await page.evaluate(() => real440.Game.S.casino.n.spins);
      await page.waitForTimeout(1800);
      assert.equal(await page.evaluate(() => real440.Game.S.casino.n.spins), spinsPostTab, 'no extra spins after tab switch');

      assert.equal(await page.evaluate(() => slotStarts), startsAtExit, 'no new bet while away');

      // Pause (pcp-pause) interrupts cleanly without extra spins
      const spinsPrePause = await page.evaluate(() => real440.Game.S.casino.n.spins);
      // Re-enter immediately after a debit, before the old strip's budget has
      // caught up. The first enabled action must be based on the new save.
      await page.evaluate(() => {
        const obs = new MutationObserver(() => {
          const button = document.querySelector('[data-fast166]:enabled');
          if (!button) return;
          obs.disconnect();
          button.click();
        });
        obs.observe(document.getElementById('screen-casino'), {
          childList: true, subtree: true, attributes: true, attributeFilter: ['disabled']
        });
        real440.Game.S.money -= 2500;
        real440.Game.save();
        document.querySelector('[data-cs-tab="slots"]').click();
      });
      await page.waitForFunction(n => (real440.Game.S.casino?.n?.spins || 0) > n, spinsPrePause, { timeout: 8000 });
      const startsAtPause = await page.evaluate(() => {
        window.dispatchEvent(new CustomEvent('pcp-pause', { detail: true }));
        return slotStarts;
      });
      await page.waitForTimeout(1400);
      const spinsPostPause = await page.evaluate(() => real440.Game.S.casino.n.spins);
      await page.waitForTimeout(1800);
      assert.equal(await page.evaluate(() => real440.Game.S.casino.n.spins), spinsPostPause, 'no extra spins after pcp-pause');
      assert.equal(await page.evaluate(() => slotStarts), startsAtPause, 'no new bet while paused');
      console.log('PASS native slots', require('./client673.cjs').selected.version, after.msg);
  }, null, null, {offlineCasino: true});
}

(async () => {
  const browser = await play[engine].launch({ headless: true });
  try {
    await testPushFinalSettlementAndDrainGuards(browser);
    await testNativeSlots(browser);
  } finally {
    await browser.close();
  }
})().catch(e => { console.error(e); process.exitCode = 1; });
