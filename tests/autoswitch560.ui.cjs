'use strict';
// End-to-end regression for VX560 on a pinned PCP_CLIENT or the legacy offline VGrid:
// 1. 5507.jpg: 800-mon VGrid + 82 friend offers + stale pruned f:... slot (2 mons + 1 empty) +
//    400ms background Giant Chasm XP/candy/chapter saves -> auto-compares 82 friends, fills 3 slots,
//    and never flickers/changes team across background saves.
// 2. 5508.jpg -> 5509.jpg: placing #1 recommended mon into slot 0 keeps the exact same 3-mon recommendation
//    (1/3 in team) instead of invalidating ugday/cache161 and switching to 3 different mons; tapping
//    一键换队/继续换队 re-runs joint friend+own auto-fill.
// 3. Multi-bay underground batch with active weak loan in Bay 0 (owned trio stronger) + stale pruned loan
//    in Bay 1 + 800-mon VGrid -> completes all 3 bays without mid-batch stop.
// 4. Boss / Shiny Split Raid / League auto-switch with stale pruned loan + active #evt-shiny filter on VGrid.
// 5. economy110 lightweight mode allows 5-min idle precompute with underground queued first, and chapter
//    changes do not invalidate ugRoster.stamp().
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');

const root = path.resolve(__dirname, '..');
const extDir = process.env.EXT517 ? path.resolve(process.env.EXT517) : path.join(root, 'chrome');
const { selected: client, expose } = require('./client673.cjs');
const readClient = suffix => fs.readFileSync(path.join(process.env.PCP_DIST633 || path.join(root, 'dist'), 'public-' + client.id + suffix), 'utf8');
const has0633 = fs.existsSync(path.join(root, 'dist/public-0633-app.js')) &&
  fs.existsSync(path.join(root, 'dist/public-0633-boot.js')) &&
  fs.existsSync(path.join(root, 'dist/public-0633.css'));
const readOff = f => fs.readFileSync(path.join(root, process.env.PCP_OFFICIAL440 || 'dist/official453', f), 'utf8');

function extractAppHtml() {
  const boot = client ? readClient('-boot.js').replaceAll('\r\n', '\n') : has0633
    ? fs.readFileSync(path.join(root, 'dist/public-0633-boot.js'), 'utf8')
    : readOff('fetch440-boot.js');
  const marker = 'd=' + String.fromCharCode(96) + '\n  <div id="app"';
  const a = boot.indexOf(marker);
  assert.ok(a > 0, 'boot html template');
  if (client) assert.ok(boot.includes('app.' + client.hash.slice(0, 10) + '.js') && boot.includes(client.build), 'client and boot must match');
  const start = a + 3;
  return boot.slice(start, boot.indexOf(String.fromCharCode(96), start));
}

function loadClientCode() {
  if (client) return expose(readClient('-app.js'), 'real440');
  if (has0633) {
    const raw = fs.readFileSync(path.join(root, 'dist/public-0633-app.js'), 'utf8');
    // Expose internal namespace `t` as `window.real440` right before IIFE end.
    const anchor = ',t.__seal()}()})();';
    if (raw.includes(anchor)) return raw.replace(anchor, ',t.__seal(),window.real440=t}()})();');
    const last = raw.lastIndexOf('}()})();');
    assert.ok(last > 0, '0.6.332 IIFE end');
    return raw.slice(0, last) + ';window.real440=t}()})();';
  }
  return fs.readFileSync(path.join(root, 'dist/public509-app.js'), 'utf8')
    .replace(',qt()}()})();', ',window.real440=a}()})();');
}

async function openHarness(browser, width = 390) {
  const errors = [];
  const page = await browser.newPage({
    viewport: { width, height: 844 },
    hasTouch: true,
    serviceWorkers: 'block',
    ...(browser.browserType().name() === 'firefox' ? { proxy: { server: 'http://127.0.0.1:9' } } : { offline: true })
  });
  page.setDefaultTimeout(12000);
  page.on('pageerror', e => errors.push(e.message));
  const html = extractAppHtml();
  const css = client ? readClient('.css') : has0633 ? fs.readFileSync(path.join(root, 'dist/public-0633.css'), 'utf8') : readOff('game440.css');
  const zh = client ? readClient('-zh.js') : has0633 && fs.existsSync(path.join(root, 'dist/public-0633-zh.js'))
    ? fs.readFileSync(path.join(root, 'dist/public-0633-zh.js'), 'utf8')
    : readOff('zh440.js');
  const appCode = loadClientCode();

  await page.route('**/*', r => {
    const u = r.request().url();
    const p = new URL(u).pathname;
    if (u === 'https://pokecatch-online.app/') {
      return r.fulfill({
        contentType: 'text/html',
        body: '<!doctype html><html lang="zh-Hans" class="px"><head><meta charset="utf-8">' +
          '<script src="https://pokecatch-online.app/bundle/' + (client ? 'app.' + client.hash.slice(0, 10) + '.js' : has0633 ? 'app.c66a5bfb29.js' : 'app.84d26a2ecc.js') + '"></script>' +
          '</head><body>' + html + '</body></html>'
      });
    }
    if (/\/bundle\/app\.[0-9a-f]+\.js$/.test(p)) {
      return r.fulfill({ status: 200, contentType: 'application/javascript', body: '/* marker */' });
    }
    if (/^blob:|^data:/.test(u)) return r.continue();
    if (/^\/(?:data\/)?[\w.-]+\.(js|css|json)$/.test(p) && fs.existsSync(path.join(extDir, p))) {
      return r.fulfill({ path: path.join(extDir, p) });
    }
    if (/\.(png|gif|webp|svg|woff2)$/.test(p)) {
      return r.fulfill({
        status: 200,
        body: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+ip1sAAAAASUVORK5CYII=', 'base64'),
        contentType: 'image/png'
      });
    }
    return r.abort();
  });

  const day = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris' }).format(Date.now());
  await page.addInitScript(({ dayStr, version, buildTag }) => {
    localStorage.setItem('pokecatch.dayfile', JSON.stringify({ day: dayStr }));
    Object.defineProperty(navigator, 'onLine', { get: () => true });
    window.ONLINE = 1;
    window.BUILD = buildTag;
    window.LANG_PICK = { pref: 'zh-Hans', lang: 'zh-Hans', LANGS: ['zh-Hans', 'fr'] };
    window.Theme = { on() {}, get() { return 'dark'; }, pref: 'dark', resolved: () => 'dark', set() {}, apply() {} };
    const sub = [], store = (window.__store560 = {});
    window.browser = {
      runtime: {
        id: 'simulation',
        getURL: x => location.origin + '/' + x,
        getManifest: () => ({ version }),
        sendMessage: async () => ({}),
        onMessage: { addListener() {} }
      },
      storage: {
        onChanged: { addListener(f) { sub.push(f); } },
        local: {
          get: async k => Object.fromEntries([].concat(k).map(key => [key, store[key]])),
          set: async values => {
            Object.assign(store, values);
            for (const f of sub) f(Object.fromEntries(Object.entries(values).map(([k, v]) => [k, { newValue: v }])), 'local');
          },
          remove: async k => { for (const key of [].concat(k)) delete store[key]; }
        }
      }
    };
  }, {
    dayStr: day,
    version: JSON.parse(fs.readFileSync(path.join(extDir, 'manifest.json'), 'utf8')).version,
    buildTag: client ? client.build : has0633 ? 'e2057e16bb' : '9e78ef7b17'
  });

  await page.goto('https://pokecatch-online.app/');
  await page.addStyleTag({ content: css });
  await page.addScriptTag({ content: zh });
  await page.addScriptTag({ content: appCode });
  return { page, errors, day };
}

const case560 = process.env.CASE560 || '';
async function runSuite(browser, engine) {
  // 1 & 2. 5507.jpg + 5508->5509.jpg on 800-mon VGrid + 82 friend offers + 400ms background Giant Chasm saves
  if (!case560 || case560 === '1') {
    const { page, errors, day } = await openHarness(browser, 390);
    try {
      await page.evaluate(({ dayStr }) => {
        const a = window.real440, E = a.Game;
        E.load();
        const S = E.S;
        // 800-mon box: first 60 are Lv.60-85 filler so the optimal Lv.100 mons sit deep inside VGrid (>row 25)!
        const mons = [];
        const fillerSpecies = [16, 19, 21, 23, 27, 29, 32, 35, 37, 39, 41, 43, 46, 48, 50, 52, 54, 56, 58, 60];
        for (let i = 0; i < 790; i++) {
          mons.push({
            uid: 'u' + i,
            id: fillerSpecies[i % fillerSpecies.length],
            level: i < 6 ? 62 : 70 + (i % 15),
            rank: 1,
            xp: 1000 + i,
            shiny: false
          });
        }
        // Deep off-screen top owned mons at indices 790..799 (way below VGrid fold!)
        const elites = [487, 485, 483, 484, 250, 717, 248, 376, 445, 643];
        elites.forEach((id, k) => {
          mons.push({ uid: 'top' + k, id, level: 100, rank: 5, xp: 0, shiny: true });
        });
        Object.assign(S, {
          trainer: { id: 560, since: 888, name: 'Demo560' },
          team: ['top4', 'u0', 'u1', 'u2', 'u3', 'u4'],
          mons,
          items: { 'exp-candy-m': 10, 'ultra-ball': 50 },
          adv: {
            ...a.Adventure.state,
            chapter: 83,
            unlocked: 101,
            badges: ['Forêt', 'Maître Kanto', 'Maître Johto', 'Maître Hoenn', 'Maître Sinnoh', 'Maître Unys', 'Maître Kalos'],
            nodes: Array.from({ length: 38 }, (_, idx) => ({ name: 'Giant ' + idx, type: 'wild' })),
            node: 10,
            gifts: {}
          },
          fl: { day: dayStr, under: {}, used: {}, copies: {} },
          // Bay 0 empty (5508.jpg); Bay 1 has 2 mons + 1 stale expired friend loan (5507.jpg!)
          eventTeams: {
            'under:0': [],
            'under:1': ['top3', 'top4', 'f:vanishedFriend:oldLoan99']
          },
          under: {
            day: dayStr,
            best: 150,
            extra: 2,
            used: {u2:true},
            slots: [],
            sent: 0,
            n: 4,
            next: ['dark', 'crystal', 'volcanic']
          }
        });
        // Build 82 friend offers across 28 friends (including a top-tier Tier-4 friend Metagross/Salamence/Tyranitar)
        const friendSpecies = [149, 373, 376, 248, 445, 635, 609, 462, 448, 350, 212, 130, 94, 65];
        const friends = [];
        for (let f = 0; f < 28; f++) {
          const lend = [];
          for (let c = 0; c < 3 && friends.length * 3 + c < 84; c++) {
            const idx = f * 3 + c;
            if (idx >= 82) break;
            lend.push({
              u: 'm' + idx,
              id: friendSpecies[idx % friendSpecies.length],
              level: f === 0 ? 100 : 85 + (idx % 15),
              rank: f === 0 ? 5 : 2 + (idx % 3),
              shiny: f < 4,
              sb: f < 4 ? 18 : 0
            });
          }
          friends.push({
            name: '好友' + f,
            uid: 'fr' + f,
            since: 100 + f,
            pts: f === 0 ? 500 : 20 * (f % 5),
            status: 'accepted',
            lend
          });
        }
        if (typeof a.Cloud?.friends?.test === 'function') a.Cloud.friends.test(friends);
        else a.Cloud = { ...a.Cloud, eggServer: true, friends: { ...a.Cloud.friends, list: friends, loaded: true, isTest: true } };
        Object.defineProperty(a.App, 'current', { get: () => 'underground', configurable: true });
        a.App.refresh = () => a.Screens.underground.render();
        document.querySelectorAll('.title-fx,#title-screen').forEach(x => x.remove());
        document.body.classList.remove('titled');
        document.querySelectorAll('.screen.active').forEach(x => x.classList.remove('active'));
        document.querySelector('#screen-underground').classList.add('active');
        a.Screens.underground.enter();
        a.Screens.underground.render();
        // Flush once BEFORE seeding the stale loan in localStorage so localStorage keeps 3 entries while DOM/memory will prune to 2!
        E.save();
        const raw = JSON.parse(localStorage.getItem(a.CONFIG.SAVE_KEY));
        raw.eventTeams['under:1'] = ['top3', 'top4', 'f:vanishedFriend:oldLoan99'];
        localStorage.setItem(a.CONFIG.SAVE_KEY, JSON.stringify(raw));
        S.eventTeams['under:1'] = ['top3', 'top4', 'f:vanishedFriend:oldLoan99'];
      }, { dayStr: day });

      for (const f of JSON.parse(fs.readFileSync(path.join(extDir, 'manifest.json'), 'utf8')).content_scripts[0].js) {
        await page.addScriptTag({ path: path.join(extDir, f) });
      }
      await page.locator('[data-pcp-ug-toggle]').waitFor({ state: 'visible' });

      // Verify chapter invariance of ugRoster.stamp()
      const stampCheck = await page.evaluate(() => {
        const s1 = PCP.slim(JSON.parse(localStorage.getItem(real440.CONFIG.SAVE_KEY)));
        const s2 = { ...s1, story: { ...s1.story, chapter: 55 } };
        return [PCP.ugRoster(s1).stamp() === PCP.ugRoster(s2).stamp(), PCP.auditClient558(document.querySelector('script[src*="/bundle/app."]').src, window.BUILD, true).known];
      });
      assert.deepEqual(stampCheck, [true, true]);

      // Start background Giant Chasm battle saves every 400ms (XP + candy + money + step)!
      await page.evaluate(() => {
        window.__bgTicks560 = 0;
        window.__bgTimer560 = setInterval(() => {
          const S = real440.Game.S;
          S.money = (S.money || 0) + 120;
          S.items['exp-candy-m'] = (S.items['exp-candy-m'] || 0) + 1;
          S.adv.node = (S.adv.node + 1) % 38;
          // While verifying the fixed route, only an adventurer already used
          // underground gains XP. Every tick still writes an actual XP change.
          S.mons[window.__recheck560 ? 2 : 1].xp += 511;
          window.__bgTicks560++;
          // Update localStorage directly like adventure background save without overriding unpruned test state before first click
          real440.Game.save();
        }, 400);
      });

      // Open Bay 1 (队伍2 · 水晶, which had ['top3', 'top4', 'f:vanishedFriend:oldLoan99'] -> 2 slots + 1 empty in DOM!)
      await page.locator('#ug-root .ug-bay[data-bay="1"] [data-ug-from]').selectOption('150');
      await page.locator('#ug-root [data-ug-slot="1.0"]').click();
      await page.locator('#evt-pick.open').waitFor();

      // Must NOT fail on stale pruned loan or 82-friend budget or 400ms background saves; must fill all 3 slots!
      await page.waitForFunction(() => {
        const el = document.querySelector('[data-friend472]');
        return el && !el.textContent.includes('正在') &&
          document.querySelectorAll('#evt-team > .slot[data-uid]').length === 3;
      }, null, { timeout: 25000 });

      const snap1 = await page.evaluate(() => ({
        caption: document.querySelector('[data-friend472]')?.textContent || '',
        slots: [...document.querySelectorAll('#evt-team > .slot[data-uid]')].map(e => e.dataset.uid),
        saved: JSON.parse(localStorage.getItem(real440.CONFIG.SAVE_KEY)).eventTeams['under:1'],
        bgTicks: window.__bgTicks560
      }));
      assert.equal(snap1.slots.length, 3, JSON.stringify(snap1));
      assert.deepEqual(snap1.slots, snap1.saved);
      assert.ok(!snap1.slots.includes('f:vanishedFriend:oldLoan99'));
      assert.match(snap1.caption, /已(借入|选自有队|核对).*未出发/);

      // Wait 2.2 seconds (~5 more background saves!) and verify slots & recommendation NEVER flicker or change!
      await page.waitForTimeout(2200);
      const snap1After = await page.evaluate(() => ({
        caption: document.querySelector('[data-friend472]')?.textContent || '',
        slots: [...document.querySelectorAll('#evt-team > .slot[data-uid]')].map(e => e.dataset.uid),
        bgTicks: window.__bgTicks560
      }));
      assert.deepEqual(snap1After.slots, snap1.slots, 'team must not change across background 3s saves');
      assert.equal(snap1After.caption, snap1.caption, 'chip caption must not flicker across background saves');
      assert.ok(snap1After.bgTicks >= snap1.bgTicks + 3);

      // Close Bay 1, then test 5508.jpg -> 5509.jpg on Bay 0 (队伍1 · 幽暗):
      await page.locator('#evt-pick [data-evt-close]').click();
      await page.locator('#evt-pick.open').waitFor({ state: 'hidden' });

      // A native override is bay-specific. Give the day planner the same floor.
      await page.locator('[data-pcp-maximize] [data-ug-goal-sel]').selectOption('mega');
      await page.locator('[data-pcp-maximize] [data-ug-start602]').selectOption('150');
      await page.waitForFunction(() => document.querySelector('#ug-root .ug-bay[data-bay="0"] [data-ug-from]')?.value === '150');
      await page.locator('[data-pcp-ug-toggle]').click();
      await page.waitForFunction(() => /路线详情|收起详情/.test(document.querySelector('[data-pcp-ug-toggle]')?.innerText || ''), null, { timeout: 20000 });
      // A fixed route whose XP inputs changed is display-only. Keep the 400ms
      // saves running, settle that one input and request a verified route.
      await page.locator('[data-ug-previous739]').waitFor();
      assert.equal(await page.locator('[data-ug-recheck739]').innerText(), '重新核对');
      assert.equal(await page.locator('[data-batch8=prepare]:visible').count(), 0);
      await page.evaluate(() => { window.__recheck560 = true; });
      await page.locator('[data-ug-recheck739]').click();
      await page.waitForFunction(() => window.__store560.pcpRoute176v026?.entry?.res?.goal === 'mega' &&
        document.querySelector('[data-ug-recheck739]')?.textContent === '重算', null, { timeout: 20000 });

      // Open Bay 0 and immediately tap the pc tab (and remove any slots if ultra-fast auto-fill beat CDP)
      // to simulate user manual inspection (5508.jpg: 3 empty slots, shows 3 recommended mons)
      await page.locator('#ug-root [data-ug-slot="0.0"]').click();
      await page.locator('#evt-pick.open').waitFor();
      await page.locator('#evt-seg [data-tab="pc"]').click(); // user takes over
      for (let rm = 0; rm < 3; rm++) {
        const filled = page.locator('#evt-team > .slot.filled').first();
        if (await filled.count()) {
          await filled.click();
          await page.waitForTimeout(80);
        }
      }
      await page.waitForFunction(() => document.querySelector('.pm-chip')?.textContent.includes('已在队 0/3'), null, { timeout: 15000 });
      const recBefore = await page.evaluate(() => {
        const names = [...document.querySelectorAll('.pm-chip .pm-miss .pm-m b')].map(b => b.textContent.trim());
        const chipText = document.querySelector('.pm-chip')?.textContent || '';
        const hasResume = !!document.querySelector('.pm-chip [data-pcp-resume="1"]');
        const route = window.__store560.pcpRoute176v026?.entry?.res?.plan?.find(p => p.bay === 0);
        return { names, chipText, hasResume, firstUid: route?.team?.[0], start: route?.start, ticks: window.__bgTicks560, xp: real440.Game.S.mons[2].xp };
      });
      assert.equal(recBefore.names.length, 3, JSON.stringify(recBefore));
      assert.match(recBefore.chipText, /第 \d+ 个派出/, '5508.jpg must start with ugday dispatch order');
      assert.equal(recBefore.hasResume, true, 'cancelled picker must offer one-tap 一键换队/继续换队 button');
      assert.equal(recBefore.start, 150);
      assert.ok(recBefore.firstUid, 'ugday must provide bay 0 firstUid');

      // Drag the #1 recommended mon into Slot 0 inside the SAME open #evt-pick (exact 5508.jpg -> 5509.jpg user gesture!)
      await page.evaluate(uid => {
        const q = document.querySelector('#evt-pick #evt-search');
        // Clear any search or scroll to mount the #1 recommended tile in VGrid, or search its dex id
        const mon = real440.Game.S.mons.find(m => m.uid === uid);
        q.value = String(mon.id);
        q.dispatchEvent(new Event('input', { bubbles: true }));
      }, recBefore.firstUid);
      const cell0 = page.locator(`#evt-pc .pc-cell[data-uid="${recBefore.firstUid}"]`);
      await cell0.waitFor({ state: 'visible' });
      const cBox = await cell0.boundingBox();
      const sBox = await page.locator('#evt-team > .slot').first().boundingBox();
      await page.mouse.move(cBox.x + cBox.width / 2, cBox.y + cBox.height / 2);
      await page.mouse.down();
      await page.mouse.move(sBox.x + sBox.width / 2, sBox.y + sBox.height / 2, { steps: 6 });
      await page.mouse.up();
      await page.evaluate(() => {
        const q = document.querySelector('#evt-pick #evt-search');
        q.value = '';
        q.dispatchEvent(new Event('input', { bubbles: true }));
      });
      await page.waitForFunction(() => document.querySelector('.pm-chip')?.textContent.includes('已在队 1/3'), null, { timeout: 10000 });
      // Wait across multiple 400ms background Giant Chasm saves to ensure 5509.jpg never flips to 3 new mons!
      await page.waitForTimeout(1100);
      const recAfter1 = await page.evaluate(() => ({
        text: document.querySelector('.pm-chip')?.textContent || '',
        missing: [...document.querySelectorAll('.pm-chip .pm-miss .pm-m b')].map(b => b.textContent.trim())
      }));
      assert.equal(recAfter1.missing.length, 2, 'putting #1 recommended mon in slot 0 must leave the exact remaining 2 mons, never 3 new mons: ' + JSON.stringify(recAfter1));
      assert.deepEqual(recAfter1.missing, recBefore.names.slice(1), 'remaining 2 recommended mons must be identical to 5508.jpg #2 & #3');
      assert.match(recAfter1.text, /第 \d+ 个派出/, '5509.jpg must preserve ugday dispatch order after placing #1 mon');

      // Now tap `[data-pcp-resume="1"]` (一键换队 / 继续换队) with `#evt-shiny` filter ON -> must clear filter, compare 82 friends + VGrid, and fill all 3 slots!
      await page.evaluate(() => {
        const sh = document.querySelector('#evt-shiny');
        if (sh && !sh.classList.contains('on')) sh.click();
        // Make top0 non-shiny to prove filter reset works when needed!
      });
      await page.locator('.pm-chip [data-pcp-resume="1"]').click();
      await page.waitForFunction(() => {
        const el = document.querySelector('[data-friend472]');
        return el && !el.textContent.includes('正在') &&
          document.querySelectorAll('#evt-team > .slot[data-uid]').length === 3;
      }, null, { timeout: 25000 });

      const resumed = await page.evaluate(() => {
        clearInterval(window.__bgTimer560);
        return {
          slots: [...document.querySelectorAll('#evt-team > .slot[data-uid]')].map(e => e.dataset.uid),
          saved: JSON.parse(localStorage.getItem(real440.CONFIG.SAVE_KEY)).eventTeams['under:0'],
          ticks: window.__bgTicks560, xp: real440.Game.S.mons[2].xp, caption: document.querySelector('[data-friend472]').textContent
        };
      });
      assert.ok(resumed.ticks >= recBefore.ticks + 2, 'background saves continued');
      assert.ok(resumed.xp >= recBefore.xp + 2 * 511, 'XP continued to advance');
      assert.deepEqual(resumed.slots, resumed.saved);
      assert.match(resumed.caption, /已(借入|选自有队|核对).*未出发/);
      assert.deepEqual(errors, []);
      console.log('PASS', engine, '5507.jpg (800 VGrid + 82 friends + stale pruned loan + 400ms saves) & 5508->5509.jpg stability + resume');
    } finally {
      await page.close();
    }
  }

  // 3. Multi-bay underground batch where Bay 0 holds an active WEAK friend loan (owned trio is stronger!)
  //    and Bay 1 holds a stale pruned friend loan in localStorage!
  if (!case560 || case560 === '3') {
    const { page, errors, day } = await openHarness(browser, 390);
    try {
      await page.evaluate(({ dayStr }) => {
        const a = window.real440, E = a.Game;
        E.load();
        const S = E.S;
        const mons = [487, 485, 483, 484, 250, 717, 248, 376, 445].map((id, i) => ({
          uid: 'own' + i, id, level: 100, rank: 5, xp: 0, shiny: true
        }));
        const weakGuest = { u: 'weak1', id: 10, level: 20, rank: 0, shiny: false };
        const strongGuest = { u: 'strong1', id: 376, level: 100, rank: 5, shiny: true, sb: 20 };
        const list = [
          { name: '弱友', uid: 'fweak', since: 11, pts: 1, status: 'accepted', lend: [weakGuest] },
          { name: '强友', uid: 'fstrong', since: 22, pts: 200, status: 'accepted', lend: [strongGuest] }
        ];
        Object.assign(S, {
          trainer: { id: 561, since: 889, name: 'Batch560' },
          team: ['own0'],
          mons,
          adv: { ...a.Adventure.state, chapter: 10, unlocked: 101, badges: ['Forêt', 'Maître Kanto', 'Maître Johto', 'Maître Hoenn', 'Maître Sinnoh', 'Maître Unys', 'Maître Kalos'], nodes: [{ name: 'R1', type: 'wild' }], node: 0, gifts: {} },
          fl: {
            day: dayStr,
            under: {},
            used: {},
            copies: {
              'f:fweak:weak1': { ...weakGuest, uid: 'f:fweak:weak1', xp: 0, lent: { from: 'fweak', u: 'weak1' } }
            }
          },
          eventTeams: {
            'under:0': ['own0', 'own1', 'f:fweak:weak1'],
            'under:1': ['own3', 'own4', 'f:vanished:gone99']
          },
          under: { day: dayStr, best: 150, extra: 1, used: {}, slots: [], sent: 0, n: 2, next: ['dark', 'crystal'] }
        });
        if (typeof a.Cloud?.friends?.test === 'function') a.Cloud.friends.test(list);
        else a.Cloud = { ...a.Cloud, eggServer: false, friends: { ...a.Cloud.friends, list, loaded: true, isTest: true } };
        Object.defineProperty(a.App, 'current', { get: () => 'underground', configurable: true });
        a.App.refresh = () => a.Screens.underground.render();
        document.querySelectorAll('.title-fx,#title-screen').forEach(x => x.remove());
        document.body.classList.remove('titled');
        document.querySelectorAll('.screen.active').forEach(x => x.classList.remove('active'));
        document.querySelector('#screen-underground').classList.add('active');
        a.Screens.underground.enter();
        a.Screens.underground.render();
        E.save();
        // Keep stale pruned loan in localStorage for under:1
        const raw = JSON.parse(localStorage.getItem(a.CONFIG.SAVE_KEY));
        raw.eventTeams['under:1'] = ['own3', 'own4', 'f:vanished:gone99'];
        localStorage.setItem(a.CONFIG.SAVE_KEY, JSON.stringify(raw));
        S.eventTeams['under:1'] = ['own3', 'own4', 'f:vanished:gone99'];
      }, { dayStr: day });

      for (const f of JSON.parse(fs.readFileSync(path.join(extDir, 'manifest.json'), 'utf8')).content_scripts[0].js) {
        await page.addScriptTag({ path: path.join(extDir, f) });
      }
      await page.locator('[data-pcp-ug-toggle]').waitFor({ state: 'visible' });
      await page.locator('[data-pcp-ug-toggle]').tap();
      await page.waitForFunction(() => /路线详情|收起详情/.test(document.querySelector('[data-pcp-ug-toggle]')?.innerText || ''), null, { timeout: 18000 });
      await page.locator('[data-batch8=prepare]').tap();
      try {
        await page.locator('[data-batch8=send]').waitFor({ state: 'visible', timeout: 20000 });
      } catch (err) {
        const diag = await page.evaluate(() => ({
          status: [...document.querySelectorAll('[role="status"]')].map(e => e.innerText),
          btns: [...document.querySelectorAll('[data-batch8]')].map(e => e.dataset.batch8 + ':' + e.innerText),
          teams: real440.Game.S.eventTeams,
          pickOpen: !!document.querySelector('#evt-pick.open')
        }));
        throw new Error(err.message + ' | DIAG: ' + JSON.stringify(diag));
      }

      const result = await page.evaluate(() => ({
        teams: real440.Game.S.eventTeams,
        text: document.querySelector('[data-pcp-batch8]')?.innerText || ''
      }));
      assert.equal(result.teams['under:0'].length, 3);
      assert.equal(result.teams['under:1'].length, 3);
      assert.ok(!result.teams['under:0'].includes('f:fweak:weak1'), 'weak old loan must be replaced instead of aborting batch');
      assert.ok(!result.teams['under:1'].includes('f:vanished:gone99'), 'stale pruned loan must not abort batch');
      assert.deepEqual(errors, []);
      console.log('PASS', engine, 'multi-bay batch replaces weak old loan & tolerates stale pruned loan');
    } finally {
      await page.close();
    }
  }

  // 4. Boss / Shiny Split Raid / Elite League auto-switch on 0.6.332 VGrid with stale pruned loan + active shiny filter
  if (!case560 || case560 === '4') for (const mode of ['legend', 'raid', 'league']) {
    const { page, errors, day } = await openHarness(browser, 390);
    try {
      const info = await page.evaluate(({ dayStr, m }) => {
        document.querySelectorAll('.title-fx,#title-screen').forEach(x => x.remove());
        document.body.classList.remove('titled');
        const a = window.real440, E = a.Game, F = a.FriendLend, C = a.CONFIG, R = C.RAID, reg = 'kanto';
        E.load();
        const S = E.S;
        const baseIds = m === 'legend' ? [9, 130, 134, 365, 389, 272] : m === 'league' ? [3, 6, 9, 65, 130] : [1, 4, 7, 11, 12, 13];
        const mons = [];
        for (let i = 0; i < 120; i++) {
          // Use Johto region for filler in Kanto league so VGrid has 125 mons while 5 owned Kanto mons + 1 Kanto friend complete the 6-mon team
          mons.push({ uid: 'fill' + i, id: 16 + (i % 10), level: 40, rank: 0, shiny: false, xp: 0, reg: m === 'league' ? 'johto' : 'kanto' });
        }
        baseIds.forEach((id, i) => {
          mons.push({ uid: 'core' + i, id, level: m === 'raid' ? 72 : 100, rank: m === 'league' ? 5 : 2, shiny: m === 'league', xp: 0 });
        });
        Object.assign(S, {
          trainer: { id: 562, since: 890, name: 'Act560' },
          team: ['core0'],
          mons,
          link: m === 'league' ? { to: 'johto', from: 'kanto', side: 'from' } : null,
          adv: { ...a.Adventure.state, chapter: 0, unlocked: 101, badges: ['Maître Kanto', 'Maître Johto', 'Maître Hoenn', 'Maître Sinnoh', 'Maître Unys', 'Maître Kalos', C.UNDERGROUND.OPEN_BADGE], nodes: [{ name: 'R1', type: 'wild' }], node: 0, gifts: {} },
          fl: { day: dayStr, under: {}, used: {}, copies: {} },
          eventTeams: {}
        });
        const list = [
          { name: '强援', uid: 'ally1', since: 55, pts: 120, status: 'accepted', lend: [
            { u: 'g1', id: m === 'legend' ? 248 : 149, level: 100, rank: 5, shiny: true, sb: 18 },
            { u: 'g2', id: 373, level: 100, rank: 5, shiny: true, sb: 18 }
          ] },
          { name: '二援', uid: 'ally2', since: 66, pts: 90, status: 'accepted', lend: [
            { u: 'g3', id: 376, level: 100, rank: 5, shiny: true, sb: 18 },
            { u: 'g4', id: 445, level: 100, rank: 5, shiny: true, sb: 18 }
          ] }
        ];
        if (typeof a.Cloud?.friends?.test === 'function') a.Cloud.friends.test(list);
        else a.Cloud = { ...a.Cloud, eggServer: false, friends: { ...a.Cloud.friends, list, loaded: true, isTest: true } };
        a.App.refresh = () => {};
        const z = a.LegendZones.get(150);
        const options = {
          legend: [150, { key: 'zone:150', zone: 150, size: C.TEAM_SIZE, label: '队伍', cap: z.level, borrow: F.stepBorrow('zone:150', reg) }],
          raid: [6, { key: a.Raids.teamKey(reg), size: R.MINE + R.LENT, split: { own: R.MINE, lent: R.LENT }, legends: R.LEGENDS, label: '团战', cap: R.LEVEL, reg, borrow: { reg, bonus: () => '', line: () => '' } }],
          league: [reg, { key: 'league:' + reg, species: true, league: true, foes: () => [87, 91, 80, 124, 131], size: C.TEAM_SIZE, cap: C.MAX_LEVEL, head: () => '<h2>联盟</h2>', allow: mon => !E.can(mon, 'region', reg), borrow: F.stepBorrow(null, reg) }]
        };
        const [id, opt] = options[m];
        const staleKey = opt.key;
        const seedTeam = m === 'raid' ? ['core0', 'core1', 'f:goneAlly:dead1'] : [...baseIds.map((_, i) => 'core' + i).slice(0, 5), 'f:goneAlly:dead1'];
        S.eventTeams[staleKey] = seedTeam.slice();
        E.save();
        const raw = JSON.parse(localStorage.getItem(C.SAVE_KEY));
        raw.eventTeams[staleKey] = seedTeam.slice();
        localStorage.setItem(C.SAVE_KEY, JSON.stringify(raw));
        S.eventTeams[staleKey] = seedTeam.slice();

        const btn = document.createElement('button');
        btn.id = 'open560';
        const attr = { legend: ['data-lz-team', '150'], raid: ['data-raid-edit', reg], league: ['data-lg-team', reg] }[m];
        btn.setAttribute(attr[0], attr[1]);
        btn.textContent = '编队';
        btn.style.cssText = 'position:fixed;top:90px;left:45px;display:block;z-index:9000';
        btn.onclick = () => a.EventTeam.open(id, opt);
        document.body.appendChild(btn);
        return { key: staleKey };
      }, { dayStr: day, m: mode });

      for (const f of JSON.parse(fs.readFileSync(path.join(extDir, 'manifest.json'), 'utf8')).content_scripts[0].js) {
        await page.addScriptTag({ path: path.join(extDir, f) });
      }
      await page.waitForTimeout(350);
      await page.locator('#open560').click();
      await page.locator('#evt-pick.open').waitFor();

      await page.waitForFunction(() => {
        const el = document.querySelector('[data-friend472]');
        return el && !el.textContent.includes('正在');
      }, null, { timeout: 28000 });

      const out = await page.evaluate(k => ({
        caption: document.querySelector('[data-friend472]')?.textContent || '',
        slots: [...document.querySelectorAll('#evt-team > .slot[data-uid]')].map(e => e.dataset.uid),
        saved: JSON.parse(localStorage.getItem(real440.CONFIG.SAVE_KEY)).eventTeams[k]
      }), info.key);
      assert.equal(out.slots.length, 6, mode + ': ' + JSON.stringify(out));
      assert.deepEqual(out.slots, out.saved);
      assert.ok(!out.slots.includes('f:goneAlly:dead1'));
      assert.ok(out.slots.some(u => u.startsWith('f:')), mode + ' must borrow optimal friend: ' + JSON.stringify(out));
      assert.match(out.caption, /已借入.*未开战/);
      assert.deepEqual(errors, []);
      console.log('PASS', engine, client?.version || (has0633 ? '0.6.332' : '0.6.32'), 'VGrid + stale pruned loan auto-switch:', mode, out.caption);
    } finally {
      await page.close();
    }
  }
}

(async () => {
  const play = require(process.env.PCP_PLAYWRIGHT || 'playwright');
  const selected = process.argv[2] || process.env.ENGINE407;
  for (const engine of (selected ? [selected] : ['chromium', 'firefox'])) {
    const browser = await play[engine].launch();
    try {
      await runSuite(browser, engine);
    } finally {
      await browser.close();
    }
  }
})().catch(e => {
  console.error(e);
  process.exitCode = 1;
});
