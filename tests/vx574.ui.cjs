'use strict';
const assert = require('node:assert/strict');
const play = require(process.env.PCP_PLAYWRIGHT || 'playwright');

(async () => {
  for (const engine of ['chromium', 'firefox']) {
    const browser = await play[engine].launch({ headless: true });
    try {
      for (const width of [390, 768, 820, 1280]) {
        const page = await browser.newPage({ viewport: { width, height: 900 }, hasTouch: true });
        const errors = [];
        page.on('pageerror', e => errors.push(e.message));
        await page.setContent(`
          <style>*{box-sizing:border-box}body{margin:0}#host{width:min(96vw,600px);padding:8px}</style>
          <main id="host" class="active" data-tab="push">
            <div id="cs-sum"><b>11,006</b> 代币</div>
            <div class="cs-push">
              <button class="cs-uqty">×1</button>
              <button class="cs-uauto" aria-pressed="false">自动</button>
              <button class="cs-ulaunch"><small class="cs-ucost">10</small></button>
              <div class="cs-ubox"><canvas class="cs-u3d" width="380" height="423"></canvas></div>
            </div>
            <section><aside></aside></section>
          </main>
        `);
        await page.evaluate(() => { window.PCP = {}; });
        await page.addScriptTag({ path: 'chrome/core.js' });
        await page.addScriptTag({ path: 'chrome/push425.js' });

        const res = await page.evaluate(async () => {
          let now = 50000, tid = 0, q = new Map();
          Object.defineProperty(performance, 'now', { value: () => now });
          window.setTimeout = (fn, ms) => { q.set(++tid, { at: now + (ms || 0), fn }); return tid; };
          window.clearTimeout = k => q.delete(k);
          window.requestAnimationFrame = fn => setTimeout(() => fn(now), 16);
          window.cancelAnimationFrame = window.clearTimeout;
          const flush = async () => { await Promise.resolve(); await Promise.resolve(); };
          async function tick(ms) {
            const end = now + ms;
            await flush();
            while (q.size) {
              const [k, task] = [...q].sort((a, b) => a[1].at - b[1].at)[0];
              if (task.at > end) break;
              q.delete(k); now = task.at; task.fn(); await flush();
            }
            now = end; await flush();
          }

          const stage = document.getElementById('host');
          const sum = stage.querySelector('#cs-sum');
          const launch = stage.querySelector('.cs-ulaunch');
          const setBal = n => { bal = n; snap.casino.coins = n; sum.innerHTML = '<b>' + n.toLocaleString('en-US') + '</b> 代币'; };

          // Test 1: 11,006 coins preview card + single button UI (no 10%/25%/50% row)
          let bal = 11006, why = '', fires = 0;
          const snap = {
            seed: { id: 1, since: 1 },
            casino: { coins: 11006, push: { played: 1709, paid: 17090, won: 6180, mc: 1709, gg: 26, k: 0, board474: { t: 1, items: [[82, 160, 'it:gem:water.2', 0]] } } },
          };
          const forecast = PCP.pushForecast426(stage.querySelector('aside'));
          forecast.update(snap, {});
          const ctrl = PCP.push425({ screen: stage, box: stage.querySelector('section'), owner: 'p1', forecast, guard: () => why, snapshot: () => snap.casino, refresh: () => {} });
          ctrl.update(snap, {});

          const hasBudgetRow = !!stage.querySelector('[data-budget474]');
          const goBtn = stage.querySelector('[data-go425]');
          const etaBefore = stage.querySelector('[data-plan-eta574]')?.textContent || '';
          const retBefore = stage.querySelector('[data-plan-ret574]')?.textContent || '';
          const overflow = stage.querySelector('[data-push425]').scrollWidth > stage.querySelector('[data-push425]').clientWidth + 1;

          // Test 2: Full-drain with unreadable blank WebGL canvas (simulates iPad preserveDrawingBuffer/Display-P3 miss)
          // Start with 40 coins; 2nd drop returns +20 coins -> must complete ALL 6 drops (60 spent, 20 returned, 40 net)
          // and NEVER stop with "投币口未对准" or "读不到投币口"!
          setBal(40);
          snap.casino.push.played = 100; snap.casino.push.paid = 1000; snap.casino.push.won = 300;
          ctrl.update(snap, {});
          await tick(20);
          launch.onclick = () => {
            fires++;
            const ret = fires === 2 ? 20 : 0;
            snap.casino.push.played++;
            snap.casino.push.paid += 10;
            snap.casino.push.won += ret;
            setBal(bal - 10 + ret);
            ctrl.update(snap, {});
          };
          goBtn.click();
          await tick(45000);
          const balAfterDrain = bal, drainFires = fires;
          const noteAfter = stage.querySelector('[data-note425]')?.textContent || '';
          const receiptAfter = stage.querySelector('[data-receipt570]')?.textContent || '';
          const stillActive = stage.querySelector('[data-push425]').hasAttribute('data-running425') ||
            getComputedStyle(stage.querySelector('[data-stop425]')).display !== 'none';

          // Test 3: Guard (Alakazite mega stone) still halts immediately mid-drain
          setBal(50); fires = 0;
          ctrl.update(snap, {});
          await tick(20);
          launch.onclick = () => {
            fires++;
            snap.casino.push.played++;
            snap.casino.push.paid += 10;
            setBal(bal - 10);
            if (fires === 2) { why = '胡地进化石在台上，请手动瞄准'; snap.casino.push.hasMega = true; }
            ctrl.update(snap, {});
          };
          goBtn.click();
          await tick(30000);
          const megaFires = fires;
          const megaNote = stage.querySelector('[data-note425]')?.textContent || '';
          ctrl.destroy();

          return {
            hasBudgetRow, goText: goBtn.textContent, etaBefore, retBefore, overflow,
            drainFires, actualBal: balAfterDrain, noteAfter, receiptAfter, stillActive,
            megaFires, megaNote,
          };
        });

        assert.deepEqual(errors, [], `${engine} ${width}px pageerrors`);
        assert.equal(res.hasBudgetRow, false, `${engine} ${width}px must not render legacy percentage budget row`);
        assert.equal(res.goText, '一键投完所有', `${engine} ${width}px primary button text`);
        assert.equal(res.overflow, false, `${engine} ${width}px no horizontal overflow`);
        assert.match(res.etaBefore, /投完 11,006 币约 1,725 投 · 预计 11 分钟 · 约回 6,244 币/, `${engine} ${width}px ETA forecast`);
        assert.match(res.retBefore, /35 次空投.*折现约 32.6万₽.*第 1,623 投触发胡地石.*自动暂停/, `${engine} ${width}px returns + Alakazite forecast`);
        assert.equal(res.drainFires, 6, 'including recycled coins');
        assert.equal(res.stillActive, false, 'stop control is hidden after settlement');
        assert.equal(res.actualBal, 0, `${engine} ${width}px drained all coins including +20 returned coins`);
        assert.match(res.noteAfter, /投完了/, `${engine} ${width}px completed full drain without aim abort`);
        assert.doesNotMatch(res.noteAfter, /未对准|读不到投币口/, `${engine} ${width}px never aborted on aim`);
        assert.match(res.receiptAfter, /投完了.*投 6 枚.*扣 60.*回 20.*净花 40 币/, `${engine} ${width}px receipt matches 6 drops + 20 return`);
        assert.equal(res.megaFires, 2, `${engine} ${width}px halted immediately on Alakazite guard`);
        assert.match(res.megaNote, /胡地/, `${engine} ${width}px shows Alakazite guard reason`);
        console.log(`PASS vx574-ui ${engine} ${width}px`);
        await page.close();
      }
    } finally {
      await browser.close();
    }
  }
})().catch(e => { console.error(e); process.exitCode = 1; });
