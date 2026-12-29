'use strict';
// VX584 Dual-browser E2E UI Test on real chrome/planner.html (Chromium + Firefox × 320/390/820/1280px)
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const play = require(process.env.PCP_PLAYWRIGHT || 'playwright');

const ROOT = path.resolve(__dirname, '..');
const CHROME = path.join(ROOT, 'chrome');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'application/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.png': 'image/png', '.woff2': 'font/woff2' };

function serveChrome() {
  return new Promise(resolve => {
    const srv = http.createServer((req, res) => {
      const p = path.join(CHROME, decodeURIComponent(req.url.split('?')[0]).replace(/^\/+/, ''));
      if (p.startsWith(CHROME) && fs.existsSync(p) && fs.statSync(p).isFile()) {
        res.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' });
        fs.createReadStream(p).pipe(res);
      } else {
        res.writeHead(404); res.end('Not Found');
      }
    });
    srv.listen(0, '127.0.0.1', () => resolve({ srv, url: 'http://127.0.0.1:' + srv.address().port + '/planner.html' }));
  });
}

const RAW_SAVE = {
  trainer: { id: 88, since: 2000 },
  money: 500000,
  story: { unlocked: 95, chapter: 90, badges: ['Maître Kanto', 'Maître Johto', 'Maître Hoenn', 'Maître Sinnoh', 'Maître Unys', 'Maître Kalos'] },
  dex: { 150: 1, 248: 1, 257: 1, 376: 1, 384: 1, 445: 1, 448: 1, 635: 1 },
  shinyDex: { 248: 1, 445: 1, 448: 1, 635: 1 },
  elite: { 150: { t: 2 } },
  mega: { g: {}, s: {} },
  items: { 'rare-candy': 10 },
  mons: [
    { uid: 'm1', id: 248, level: 82, rank: 2, shiny: false },
    { uid: 'm2', id: 635, level: 80, rank: 2, shiny: true },
    { uid: 'm3', id: 445, level: 85, rank: 3, shiny: true },
    { uid: 'm4', id: 376, level: 84, rank: 2, shiny: false },
    { uid: 'm5', id: 448, level: 82, rank: 2, shiny: true },
    { uid: 'm6', id: 257, level: 78, rank: 1, shiny: false }
  ],
  ugLend440: {
    day: '2026-12-27',
    copies: {
      c1: { i: 635, l: 100, r: 5, s: 1, sb: 18, tier: 4, bonus: 15 },
      c2: { i: 248, l: 100, r: 5, s: 1, sb: 12, tier: 3, bonus: 10 },
      c3: { i: 448, l: 100, r: 5, s: 1, sb: 20, tier: 4, bonus: 15 }
    }
  }
};

(async () => {
  const { srv, url } = await serveChrome();
  try {
    for (const engine of ['chromium', 'firefox']) {
      const browser = await play[engine].launch({ headless: true });
      try {
        for (const width of [320, 390, 820, 1280]) {
          const page = await browser.newPage({ viewport: { width, height: width === 820 ? 1180 : width === 1280 ? 800 : 844 }, hasTouch: width <= 420 });
          const errors = [];
          page.on('pageerror', e => errors.push(e.message));
          await page.route('https://pokecatch-online.app/**', r => r.fulfill({ status: 200, body: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+ip1sAAAAASUVORK5CYII=', 'base64'), contentType: 'image/png' }));
          await page.addInitScript(version => {
            const store = window.settings662 = {};
            window.browser = {
              runtime: {
                id: 'sim584',
                getURL: x => location.origin + '/' + x,
                getManifest: () => ({ version }),
                onMessage: { addListener() {} },
                sendMessage: async m => m?.pcp === 'readFriendsAnyTab584' ? ({
                  ok: !window.offline662, owner:m.owner, nextIn:90*60000, visibleOnly:!!window.visible662,
                  cards: window.loans662||[
                    { key: 'live:0', group:'abc', i: 635, l: 100, r: 5, s: 1, sb: 20, tier: 4, bonus: 15, source: '在线好友' },
                    { key: 'live:1', group:'def', i: 461, l: 100, r: 5, s: 1, sb: 15, tier: 4, bonus: 15, source: '在线好友' }
                  ]
                }) : ({})
              },
              storage: {
                onChanged: { addListener() {} },
                local: {
                  get: async () => ({ ...store }),
                  set: async v => { Object.assign(store, v); },
                  remove: async () => {}
                }
              }
            };
            window.chrome = window.browser;
          }, require('../chrome/manifest.json').version);

          await page.goto(url, { waitUntil: 'domcontentloaded' });
          await page.waitForFunction(() => window.PCP_APP?.data()?.species && window.PCP_APP?.data()?.boss);
          await page.evaluate(raw => { const snap = PCP.slim(raw); snap.ugLend440 = raw.ugLend440; if(raw.legacyBoss677)snap.legacyBoss677=true; PCP_APP.setSnap(snap, 'local'); }, {...RAW_SAVE,legacyBoss677:process.env.PCP_CLIENT==='06353'});
          await page.waitForSelector('#tabs button[data-t="raids"]', { timeout: 15000 });
          await page.click('#tabs button[data-t="raids"]');
          await page.waitForSelector('.hub-nav567 button[data-t="bosscalc"]', { timeout: 10000 });
          await page.click('.hub-nav567 button[data-t="bosscalc"]');
          await page.waitForSelector('#bc584-root .bc584-res b', { timeout: 10000 });

          await page.selectOption('#bc584-boss','71501');
          assert.equal(await page.inputValue('#bc584-mode'),'normal');
          for(const [mode,hp] of [['normal',12487],['chroma',process.env.PCP_CLIENT==='06353'?19224:20088],['elite1',12487]]){
            await page.selectOption('#bc584-mode',mode);
            await page.click('[data-bc584-act="fill-rec"]');
            assert.equal(await page.evaluate(()=>PCBossCalc584._state.lastResult.hp),hp,mode);
            if(process.env.PCP_SHOTS&&mode==='normal')await page.screenshot({path:path.join(process.env.PCP_SHOTS,'plan666-'+engine+'-'+width+'.png')});
          }
          // Check layout zero horizontal overflow
          const ov1 = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
          assert.ok(ov1 <= 1, `${engine} ${width}px overflow: ${ov1}`);

          // Pick Mewtwo 150 and normal mode, set 400 samples for fast deterministic test with non-saturated win-rate jump
          await page.selectOption('#bc584-boss', '150');
          await page.selectOption('#bc584-mode', 'normal');
          await page.selectOption('#bc584-samples', '400');
          const winBefore = await page.locator('#bc584-res-host .bc584-win b').textContent();

          // Adjust slot 0..4 to Lv.100 R5 shiny -> win rate updates and shows diff badge
          for (let si = 0; si < 5; si++) {
            await page.click(`[data-bc584-maxlv="${si}"]`);
            await page.selectOption(`[data-bc584-rk="${si}"]`, '5');
            await page.check(`[data-bc584-sh="${si}"]`);
          }
          const diff0 = await page.locator('[data-bc584-slot="0"] .bc584-diff').textContent();
          assert.match(diff0, /100|5阶|异色/, `${engine} ${width}px slot diff indicator`);

          // Switch slot 5 to friend loan, run auto-rank loans, apply Top 1 loan
          await page.click('[data-bc584-role="5:loan"]');
          await page.click('[data-bc584-act="rank-loans"]');
          await page.waitForSelector('[data-bc584-apply-loan="0"]', { timeout: 10000 });
          await page.click('[data-bc584-apply-loan="0"]');
          const slot5Class = await page.locator('[data-bc584-slot="5"]').getAttribute('class');
          assert.ok(slot5Class.includes('is-loan'), `${engine} ${width}px slot 5 marked as loan`);

          // The ordinary Mewtwo battle uses the lender's shiny bonus only.
          const tier = page.locator('[data-bc584-tier="5"]');
          assert(await tier.isDisabled());
          assert.match(await tier.locator("option:checked").textContent(),/本场不加属性/);
          assert.equal(await page.evaluate(()=>PCBossCalc584.toSimMember(PCBossCalc584._state.slots[5],5).statMult),1);
          const winAfter = await page.locator('#bc584-res-host .bc584-win b').textContent();
          assert.ok(parseFloat(winAfter) > parseFloat(winBefore), `${engine} ${width}px win rate must increase: ${winBefore} -> ${winAfter}`);
          const ov2 = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
          assert.ok(ov2 <= 1, `${engine} ${width}px overflow after rank+edit: ${ov2}`);

          // Actual selection -> real battle engine -> restore, including a borrowed member.
          for (const [i,flavor,stat] of [[0,'dry','spa'],[5,'bitter','spd']]) {
            const control='[data-bc584-ts="'+i+'"]';
            await page.selectOption(control,flavor);
            const val=await page.evaluate(({i,stat})=>{
              const bc=window.PCBossCalc584,s=bc._state;
              return [bc.toSimMember(s.slots[i],i).taste?.up?.[stat],s.lastResult.ok,s.lastResult.samples];
            },{i,stat});
            assert.deepEqual(val,[25,true,400]);
            assert.equal(await page.inputValue(control),flavor);
            assert.ok(await page.locator('[data-bc584-slot="'+i+'"] .bc584-diff').innerText().then(t=>t.includes('模拟喂满')));
            await page.locator(control).scrollIntoViewIfNeeded();
            if(process.env.PCP_SHOTS&&i===0)await page.screenshot({path:path.join(process.env.PCP_SHOTS,'plan660-'+engine+'-'+width+'.png')});
            assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth-window.innerWidth)<=1);
            await page.selectOption(control,'');
            assert.equal(await page.locator('#bc584-res-host .bc584-win b').textContent(),winAfter);
          }

          // Cancel before the first slice when a player edits the team.
          await page.evaluate(()=>{
            document.querySelector('[data-bc584-act="rank-loans"]').click();
            document.querySelector('[data-bc584-act="recalc"]').click();
          });
          await page.evaluate(()=>new Promise(resolve=>setTimeout(resolve,30)));
          assert.equal(await page.locator('#bc584-rank-host').textContent(),'');
          // Ranking, application, and reference resampling all use the selected N.
          for(const n of [2000,4000]){
            await page.selectOption('#bc584-samples',String(n));
            await page.click('[data-bc584-act="set-base"]');
            await page.click('[data-bc584-act="rank-loans"]');
            const pick=page.locator('[data-bc584-apply-loan="0"]');
            await pick.waitFor();
            const row=await page.evaluate(()=>{
              const s=PCBossCalc584._state,x=s.loanRank.ranked[0];
              return [x.samples,x.wins,x.trial.meanWinSteps,s.baseline.samples,x.offer.i,s.loanRank.targetSlot];
            });
            assert.equal(row[0],n);
            assert.equal(row[3],n);
            assert.equal(row[5],5);
            assert.match(await pick.textContent(),new RegExp(row[1]+'/'+n+' 胜'));
            if(row[1]===n)assert.match(await pick.textContent(),/4×约/);
            await page.locator('#bc584-rank-host').scrollIntoViewIfNeeded();
            if(process.env.PCP_SHOTS&&n===4000)await page.screenshot({path:path.join(process.env.PCP_SHOTS,'plan661-'+engine+'-'+width+'.png')});
            assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth-window.innerWidth)<=1);
            await pick.click();
            assert.deepEqual(await page.evaluate(()=>{
              const s=PCBossCalc584._state,r=s.lastResult;
              return [r.samples,r.wins,r.trial.meanWinSteps,s.baseline.samples,s.slots[5].species,5];
            }),row);
            assert.equal(await page.locator('[data-bc584-apply-loan]').count(),0);
            assert.match(await page.locator('.bc584-pace').textContent(),new RegExp(row[1]+'/'+n+' 胜'));
          }
          await page.click('[data-bc584-act="rank-loans"]');
          await page.locator('[data-bc584-apply-loan="0"]').waitFor();
          await page.selectOption('#bc584-samples','400');
          assert.equal(await page.locator('[data-bc584-apply-loan]').count(),0);
          assert.equal(await page.evaluate(()=>PCBossCalc584._state.baseline.samples),400);
          // Verify the visible list, "only", withdrawal between ranking and
          // applying, and offline history on an actual page.
          const reload=page.locator('[data-bc584-act="refresh-friends"]');
          const status=page.locator('#bc584-fstatus');
          const slot5=page.locator('[data-bc584-pick="5"]');
          const original=await page.evaluate(()=>PCBossCalc584._state.slots[5].uid);
          await page.click('[data-bc584-act="rank-loans"]');
          await page.locator('[data-bc584-apply-loan="0"]').waitFor();
          await page.evaluate(()=>{window.loans662=[]});
          await page.click('[data-bc584-apply-loan="0"]');
          await page.waitForFunction(()=>PCBossCalc584._state.friendsStatus==='ready');
          assert.equal(await page.evaluate(()=>PCBossCalc584._state.slots[5].uid),original);
          assert.match(await page.locator('#bc584-rank-host').innerText(),/没有改动/);
          assert.match(await page.locator('[data-bc584-slot="5"]').innerText(),/不在当前列表/);
          assert.equal(await slot5.locator('option[value^="loan:"]').count(),0);
          await page.evaluate(()=>{
            delete window.loans662;window.visible662=true;
            window.settings662.pcpPriorityFriends633={mode:'only',groups:['abc']};
          });
          await reload.click();
          await page.waitForFunction(()=>PCBossCalc584._state.friendsStatus==='ready');
          assert.match(await status.innerText(),/只看锁定好友.*1 只.*选队页.*90 分钟/);
          assert.equal(await slot5.locator('option[value^="loan:"]').count(),1);
          await slot5.selectOption('loan:0');
          await page.click('[data-bc584-act="rank-loans"]');
          await page.waitForFunction(()=>document.querySelector('#bc584-rank-host').innerText.includes('重复'));
          assert.equal(await page.locator('[data-bc584-apply-loan]').count(),0);
          await page.evaluate(()=>{window.settings662.pcpPriorityFriends633.groups=['def']});
          await reload.click();
          await page.waitForFunction(()=>PCBossCalc584._state.friendsStatus==='ready');
          await slot5.selectOption('loan:0');
          await page.click('[data-bc584-act="rank-loans"]');
          await page.locator('[data-bc584-apply-loan="0"]').waitFor();
          assert.match(await page.locator('#bc584-rank-host').innerText(),/锁定好友/);
          await status.scrollIntoViewIfNeeded();
          if(process.env.PCP_SHOTS)await page.screenshot({path:path.join(process.env.PCP_SHOTS,'plan662-'+engine+'-'+width+'.png')});
          assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth-window.innerWidth)<=1);
          await page.evaluate(()=>{window.offline662=true});
          await reload.click();
          await page.waitForFunction(()=>PCBossCalc584._state.friendsStatus==='offline');
          assert.match(await status.innerText(),/历史记录仅供试算/);
          assert.equal(await page.locator('[data-bc584-apply-loan]').count(),0);
          assert.match(await page.locator('[data-bc584-slot="5"]').innerText(),/待核实/);
          // Test move & reset-orig
          await page.click('[data-bc584-move="1:-1"]');
          await page.click('[data-bc584-act="reset-orig"]');
          assert.deepEqual(errors, [], `${engine} ${width}px pageerrors: ${errors.join('; ')}`);
          console.log(`PASS vx584-ui ${engine} ${width}px (Mewtwo normal ${winBefore} -> ${winAfter}, 0 overflow, 0 errors)`);
          await page.close();
        }
      } finally {
        await browser.close();
      }
    }
  } finally {
    srv.close();
  }
})().catch(e => { console.error(e); process.exitCode = 1; });
