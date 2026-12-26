'use strict';
// VX582 Dual-browser UI E2E test: verifies unified smart adaptive x1/x5/x10 switching,
// 3-10x speed gain, Alakazite <=65 drop downshift to x1 with zero overshoot, and 320px/390px layout.
const assert = require('node:assert/strict');
const path = require('node:path');
const play = require(process.env.PCP_PLAYWRIGHT || 'playwright');

const ROOT = path.resolve(__dirname, '..');

(async () => {
  for (const engine of ['chromium', 'firefox']) {
    const browser = await play[engine].launch({ headless: true });
    try {
      for (const width of [320, 390, 768]) {
        const page = await browser.newPage({ viewport: { width, height: 860 }, hasTouch: true });
        const errors = [];
        page.on('pageerror', e => errors.push(e.message));
        await page.setContent(`
          <style>*{box-sizing:border-box}body{margin:0}#host{width:min(96vw,600px);padding:8px}</style>
          <main id="host" class="active" data-tab="push">
            <div id="cs-sum"><b>2,000</b> 代币</div>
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
        await page.addScriptTag({ path: path.join(ROOT, 'chrome', 'core.js') });
        await page.addScriptTag({ path: path.join(ROOT, 'chrome', 'push425.js') });

        const res = await page.evaluate(async () => {
          let now = 100000, tid = 0, q = new Map();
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
          const qtyBtn = stage.querySelector('.cs-uqty');
          const costEl = stage.querySelector('.cs-ucost');
          const launch = stage.querySelector('.cs-ulaunch');
          const qtys = [1, 5, 10, 50, 100];
          const liMs = { 1: 260, 5: 200, 10: 140, 50: 70, 100: 35 };
          let curQty = 1, bal = 2000, why = '';
          const firedQtys = [], debitTimes = [];

          const snap = {
            seed: { id: 1, since: 1 },
            story: { unlocked: 99 },
            casino: {
              coins: 2000,
              push: {
                played: 100, paid: 1000, won: 300, mc: 100, gg: 5, k: 0,
                board474: { t: 10, items: [[50, 180, 'it:berry-oran', 0]], dens582: [100, 100, 100, 3, 300] }
              }
            }
          };
          const setBal = n => { bal = n; snap.casino.coins = n; sum.innerHTML = '<b>' + n.toLocaleString('en-US') + '</b> 代币'; };
          qtyBtn.onclick = () => {
            curQty = qtys[(qtys.indexOf(curQty) + 1) % qtys.length];
            qtyBtn.textContent = '×' + curQty;
            costEl.textContent = String(curQty * 10);
          };

          const forecast = PCP.pushForecast426(stage.querySelector('aside'));
          forecast.update(snap, {});
          const ctrl = PCP.push425({ screen: stage, box: stage.querySelector('section'), owner: 'p582', forecast, guard: () => why, snapshot: () => snap.casino, refresh: () => {} });
          ctrl.update(snap, {});

          // Faithful official FIFO emitter: click adds curQty to queue and debits -10 every li[curQty] ms
          launch.onclick = () => {
            const batch = curQty;
            firedQtys.push(batch);
            const interval = liMs[batch];
            for (let k = 0; k < batch; k++) {
              setTimeout(() => {
                if (bal < 10) return;
                snap.casino.push.played++;
                snap.casino.push.paid += 10;
                snap.casino.push.mc++;
                snap.casino.push.gg = (snap.casino.push.gg + 1) % 50;
                debitTimes.push(now);
                setBal(bal - 10);
                // Midway at shot 60: drop a high-value kings-rock near mid-mouth -> must downshift to x1!
                if (debitTimes.length === 60) {
                  snap.casino.push.board474 = { t: 25, items: [[112, 175, 'it:kings-rock', 0]], dens582: [100, 100, 100, 4, 300] };
                  forecast.update(snap, {});
                }
                // At shot 70: kings-rock moves safely into green bin -> shifts to x5 aimed burst!
                if (debitTimes.length === 70) {
                  snap.casino.push.board474 = { t: 35, items: [[64, 180, 'it:kings-rock', 0]], dens582: [100, 100, 100, 4, 300] };
                  forecast.update(snap, {});
                }
                ctrl.update(snap, {});
              }, k * interval);
            }
          };

          const overflow = stage.querySelector('[data-push425]').scrollWidth > stage.querySelector('[data-push425]').clientWidth + 1;
          const tStart = now;
          stage.querySelector('[data-go425]').click();
          await tick(60000);
          const drainSec = (debitTimes.at(-1) - tStart) / 1000;
          const shotsPerSec = debitTimes.length / Math.max(0.1, drainSec);
          const noteAfter = stage.querySelector('[data-note425]').textContent;
          const balEnd = bal;

          // Scenario 2: Near Alakazite (remainToMega = 12) with 1000 coins -> MUST use x1 only and stop on trigger!
          ctrl.destroy();
          const megaFiredQtys = [];
          let megaDrops = 0;
          curQty = 1; qtyBtn.textContent = '×1'; costEl.textContent = '10';
          setBal(1000);
          snap.casino.push.played = 3288; snap.casino.push.paid = 32880; snap.casino.push.won = 11000; snap.casino.push.mc = 3288; snap.casino.push.gg = 10;
          snap.casino.push.board474 = { t: 80, items: [], dens582: [90, 90, 90, 2, 270] };
          const forecast2 = PCP.pushForecast426(stage.querySelector('aside'));
          forecast2.update(snap, {});
          const ctrl2 = PCP.push425({ screen: stage, box: stage.querySelector('section'), owner: 'p582-mega', forecast: forecast2, guard: () => why, snapshot: () => snap.casino, refresh: () => {} });
          ctrl2.update(snap, {});
          launch.onclick = () => {
            megaFiredQtys.push(curQty);
            for (let k = 0; k < curQty; k++) {
              setTimeout(() => {
                megaDrops++;
                snap.casino.push.played++; snap.casino.push.paid += 10; snap.casino.push.mc++;
                setBal(bal - 10);
                if (megaDrops === 12) { snap.casino.push.hasMega = true; why = '胡地进化石在台上，请手动瞄准'; forecast2.update(snap, {}); }
                ctrl2.update(snap, {});
              }, k * liMs[curQty]);
            }
          };
          stage.querySelector('[data-go425]').click();
          await tick(30000);
          const megaNote = stage.querySelector('[data-note425]').textContent;
          ctrl2.destroy();

          return {
            overflow, balEnd, totalDrops: debitTimes.length, shotsPerSec,
            used10: firedQtys.includes(10), used5: firedQtys.includes(5), used1: firedQtys.includes(1),
            noteAfter, megaFiredQtys, megaDrops, megaNote
          };
        });

        assert.deepEqual(errors, [], `${engine} ${width}px pageerrors`);
        assert.equal(res.overflow, false, `${engine} ${width}px overflow`);
        assert.equal(res.balEnd, 0, `${engine} ${width}px drained all 2000 coins`);
        assert.equal(res.totalDrops, 200, `${engine} ${width}px exact 200 drops`);
        assert.equal(res.used10, true, `${engine} ${width}px used x10 fast clear on low-value board`);
        assert.equal(res.used5, true, `${engine} ${width}px used x5 aimed burst on safe high-value item`);
        assert.equal(res.used1, true, `${engine} ${width}px downshifted to x1 on mid-mouth urgent item & tail`);
        assert.ok(res.shotsPerSec >= 3.0, `${engine} ${width}px speed ${res.shotsPerSec.toFixed(2)} shots/s must be >=3.0 (~5.5x legacy)`);
        assert.match(res.noteAfter, /投完了/);
        assert.ok(res.megaFiredQtys.length > 0 && res.megaFiredQtys.every(q => q === 1), `${engine} ${width}px near-Alakazite must strictly use x1, got ${JSON.stringify(res.megaFiredQtys)}`);
        assert.equal(res.megaDrops, 12, `${engine} ${width}px zero overshoot on Alakazite trigger`);
        assert.match(res.megaNote, /胡地/);
        console.log(`PASS vx582-ui ${engine} ${width}px (${res.shotsPerSec.toFixed(2)} shots/s = ${(res.shotsPerSec / 0.54).toFixed(1)}x, x1/x5/x10 adaptive + Alakazite x1 guard)`);
        await page.close();
      }
    } finally {
      await browser.close();
    }
  }
})().catch(e => { console.error(e); process.exitCode = 1; });
