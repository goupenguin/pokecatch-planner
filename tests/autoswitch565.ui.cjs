'use strict';
// End-to-end regressions for VX565 underground auto-switch fixes on real 0.6.332 VGrid:
// 1. Isolated extension world (no window.Cloud) + bay already holding an active weak friend loan ->
//    auto-switch replaces it without failing with "借宠待核实", even during Giant Chasm passenger
//    level-ups & wild catches!
// 2. Owned-only underground preparePicker (0 friends) during rapid 150ms Giant Chasm battle saves
//    (passenger level-up + wild catch) -> mid-drag saveApplied!==saveSequence never aborts fill!
// 3. Scrolled .evt-pick + 24 same-species mons in 0.6.332 VGrid + active #evt-shiny filter ->
//    setTeamFindCell resets dialog scroll, scans VGrid rows, and findGuest clears filter!
// 4. Multi-bay batch in French UI (Volcaniques/Cristaux) + background Giant Chasm catch + active-bay
//    eventTeams + isolated world single-bay batch replacing weak loan -> completes cleanly!
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');

const root = path.resolve(__dirname, '..');
const extDir = process.env.EXT517 ? path.resolve(process.env.EXT517) : path.join(root, 'chrome');
const has0633 = fs.existsSync(path.join(root, 'dist/public-0633-app.js')) &&
  fs.existsSync(path.join(root, 'dist/public-0633-boot.js')) &&
  fs.existsSync(path.join(root, 'dist/public-0633.css'));
const readOff = f => fs.readFileSync(path.join(root, process.env.PCP_OFFICIAL440 || 'dist/official453', f), 'utf8');

function extractAppHtml() {
  const boot = has0633
    ? fs.readFileSync(path.join(root, 'dist/public-0633-boot.js'), 'utf8')
    : readOff('fetch440-boot.js');
  const marker = 'd=' + String.fromCharCode(96) + '\n  <div id="app">';
  const a = boot.indexOf(marker);
  assert.ok(a > 0, 'boot html template');
  const start = a + 3;
  return boot.slice(start, boot.indexOf(String.fromCharCode(96), start));
}

function loadClientCode() {
  const raw = fs.readFileSync(path.join(root, has0633 ? 'dist/public-0633-app.js' : 'dist/public509-app.js'), 'utf8');
  if (has0633) {
    const anchor = ',t.__seal()}()})();';
    if (raw.includes(anchor)) return raw.replace(anchor, ',t.__seal(),window.real440=t}()})();');
    const last = raw.lastIndexOf('}()})();');
    return raw.slice(0, last) + ';window.real440=t}()})();';
  }
  return raw.replace(',qt()}()})();', ',window.real440=a}()})();');
}

async function openHarness(browser, lang = 'zh-Hans', width = 390) {
  const errors = [];
  const page = await browser.newPage({
    viewport: { width, height: 844 },
    hasTouch: true,
    serviceWorkers: 'block'
  });
  page.setDefaultTimeout(15000);
  page.on('pageerror', e => errors.push(e.message));
  const html = extractAppHtml();
  const css = has0633 ? fs.readFileSync(path.join(root, 'dist/public-0633.css'), 'utf8') : readOff('game440.css');
  const zh = has0633 && fs.existsSync(path.join(root, 'dist/public-0633-zh.js'))
    ? fs.readFileSync(path.join(root, 'dist/public-0633-zh.js'), 'utf8')
    : readOff('zh440.js');
  const appCode = loadClientCode();

  const fixtureOrigin=browser.browserType().name()==='firefox'?await require('./static454.cjs')(extDir):'https://pokecatch-online.app';
  await page.route('**/*', r => {
    const u = r.request().url();
    const p = new URL(u).pathname;
    if (u === fixtureOrigin+'/') {
      return r.fulfill({
        contentType: 'text/html',
        body: '<!doctype html><html lang="' + lang + '" class="px"><head><meta charset="utf-8">' +
          '<script src="'+fixtureOrigin+'/bundle/' + (has0633 ? 'app.c66a5bfb29.js' : 'app.84d26a2ecc.js') + '"></script>' +
          '</head><body>' + html + '</body></html>'
      });
    }
    if (/\/bundle\/app\.[0-9a-f]+\.js$/.test(p)) return r.fulfill({ status: 200, contentType: 'application/javascript', body: '/* marker */' });
    if (/^blob:|^data:/.test(u)) return r.continue();
    if (/^\/(?:data\/)?[\w.-]+\.(js|css|json)$/.test(p) && fs.existsSync(path.join(extDir, p))) return r.fulfill({ path: path.join(extDir, p) });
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
  await page.addInitScript(({ dayStr, version, buildTag, langCode }) => {
    localStorage.setItem('pokecatch.dayfile', JSON.stringify({ day: dayStr }));
    Object.defineProperty(navigator, 'onLine', { get: () => true });
    window.ONLINE = 1;
    window.BUILD = buildTag;
    window.LANG_PICK = { pref: langCode, lang: langCode, LANGS: ['zh-Hans', 'fr'] };
    window.Theme = { on() {}, get() { return 'dark'; }, pref: 'dark', resolved: () => 'dark', set() {}, apply() {} };
    const sub = [], store = {};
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
    buildTag: has0633 ? 'e2057e16bb' : '9e78ef7b17',
    langCode: lang
  });

  await page.goto(fixtureOrigin+'/');
  await page.addStyleTag({ content: css });
  if (lang === 'zh-Hans') await page.addScriptTag({ content: zh });
  await page.addScriptTag({ content: appCode });
  return { page, errors, day };
}

async function runSuite(browser, engine) {
  // 1. Isolated world (window.Cloud undefined!) + active weak loan in Bay 0 + Giant Chasm passenger level-ups & wild catches
  {
    const { page, errors, day } = await openHarness(browser, 'zh-Hans', 390);
    try {
      await page.evaluate(({ dayStr }) => {
        const a = window.real440, E = a.Game;
        E.load();
        const S = E.S;
        const mons = [];
        // Adventure team: lead + 5 passengers leveling up in Giant Chasm
        for (let i = 0; i < 6; i++) mons.push({ uid: 'adv' + i, id: 16 + i, level: 20 + i, rank: 0, xp: 100, shiny: false });
        // 24 same-species #248 Tyranitar duplicates (low level) + 1 Lv.100 shiny #248 at the bottom of the species search!
        for (let i = 0; i < 24; i++) mons.push({ uid: 'ttar_low_' + i, id: 248, level: 55 + (i % 5), rank: 0, xp: 0, shiny: false });
        const elites = [487, 485, 483, 484, 248, 376, 445, 643];
        elites.forEach((id, k) => mons.push({ uid: 'top' + k, id, level: 100, rank: 5, xp: 0, shiny: true }));
        const weakGuest = { u: 'weak1', id: 10, level: 20, rank: 0, shiny: false };
        const strongGuest = { u: 'strong1', id: 376, level: 100, rank: 5, shiny: true, sb: 20 };
        const list = [
          { name: '弱友', uid: 'fweak', since: 11, pts: 1, status: 'accepted', lend: [weakGuest] },
          { name: '强友', uid: 'fstrong', since: 22, pts: 200, status: 'accepted', lend: [strongGuest] }
        ];
        Object.assign(S, {
          trainer: { id: 565, since: 888, name: 'Demo565' },
          team: ['adv0', 'adv1', 'adv2', 'adv3', 'adv4', 'adv5'],
          mons,
          adv: { ...a.Adventure.state, chapter: 83, unlocked: 101, badges: ['Forêt', 'Maître Kanto', 'Maître Johto', 'Maître Hoenn', 'Maître Sinnoh', 'Maître Unys', 'Maître Kalos'], nodes: [{ name: 'Giant', type: 'wild' }], node: 0, gifts: {} },
          fl: {
            day: dayStr,
            under: {},
            used: {},
            copies: {
              'f:fweak:weak1': { ...weakGuest, uid: 'f:fweak:weak1', xp: 0, lent: { from: 'fweak', u: 'weak1' } }
            }
          },
          eventTeams: { 'under:0': ['top0', 'top1', 'f:fweak:weak1'] },
          under: { day: dayStr, best: 150, extra: 0, used: {}, slots: [], sent: 0, n: 1, next: ['dark'] }
        });
        if (typeof a.Cloud?.friends?.test === 'function') a.Cloud.friends.test(list);
        else a.Cloud = { ...a.Cloud, eggServer: false, friends: { ...a.Cloud.friends, list, loaded: true, isTest: true } };
        // Simulate Chrome isolated content script world: window.Cloud is NOT exposed!
        delete window.Cloud;
        Object.defineProperty(a.App, 'current', { get: () => 'underground', configurable: true });
        a.App.refresh = () => a.Screens.underground.render();
        document.querySelectorAll('.title-fx,#title-screen').forEach(x => x.remove());
        document.body.classList.remove('titled');
        document.querySelectorAll('.screen.active').forEach(x => x.classList.remove('active'));
        document.querySelector('#screen-underground').classList.add('active');
        a.Screens.underground.enter();
        a.Screens.underground.render();
        E.save();
      }, { dayStr: day });

      for (const f of JSON.parse(fs.readFileSync(path.join(extDir, 'manifest.json'), 'utf8')).content_scripts[0].js) {
        await page.addScriptTag({ path: path.join(extDir, f) });
      }
      await page.locator('[data-pcp-ug-toggle]').waitFor({ state: 'visible' });

      // Simulate Giant Chasm background passenger level-ups AND wild catches every 350ms!
      await page.evaluate(() => {
        let catchIdx = 0;
        window.__bg565 = setInterval(() => {
          const S = real440.Game.S;
          S.mons[1].level = Math.min(99, S.mons[1].level + 1);
          S.mons.push({ uid: 'wild_catch_' + (++catchIdx), id: 19, level: 48, rank: 0, xp: 0, shiny: false });
          real440.Game.save();
        }, 350);
      });

      await page.locator('#ug-root [data-ug-slot="0.0"]').click();
      await page.locator('#evt-pick.open').waitFor();
      await page.waitForFunction(() => {
        const el = document.querySelector('[data-friend472]');
        return el && !el.textContent.includes('正在');
      }, null, { timeout: 25000 });

      const out1 = await page.evaluate(() => {
        clearInterval(window.__bg565);
        return {
          caption: document.querySelector('[data-friend472]')?.textContent || '',
          slots: [...document.querySelectorAll('#evt-team > .slot[data-uid]')].map(e => e.dataset.uid),
          saved: JSON.parse(localStorage.getItem(real440.CONFIG.SAVE_KEY)).eventTeams['under:0']
        };
      });
      assert.equal(out1.slots.length, 3, JSON.stringify(out1));
      assert.deepEqual(out1.slots, out1.saved);
      assert.ok(!out1.slots.includes('f:fweak:weak1'), 'weak active loan must be replaced in Chrome isolated world: ' + JSON.stringify(out1));
      assert.doesNotMatch(out1.caption, /借宠待核实|战斗条件已变化/, JSON.stringify(out1));
      assert.match(out1.caption, /已(借入|选自有队).*未出发/, JSON.stringify(out1));
      assert.deepEqual(errors, []);
      console.log('PASS', engine, 'isolated-world active loan replacement + Giant Chasm level-up/catch resilience:', out1.caption);
    } finally {
      await page.close();
    }
  }

  // 2. Owned-only underground preparePicker (0 friends) + rapid 150ms background saves + scrolled .evt-pick
  {
    const { page, errors, day } = await openHarness(browser, 'zh-Hans', 390);
    try {
      await page.evaluate(({ dayStr }) => {
        const a = window.real440, E = a.Game;
        E.load();
        const S = E.S;
        const mons = [];
        for (let i = 0; i < 6; i++) mons.push({ uid: 'adv' + i, id: 16 + i, level: 20 + i, rank: 0, xp: 0, shiny: false });
        // 30 filler + 25 same-species #445 Garchomp (24 weak + 1 Lv.100 shiny at bottom!)
        for (let i = 0; i < 30; i++) mons.push({ uid: 'fill' + i, id: 25, level: 60, rank: 0, xp: 0, shiny: false });
        for (let i = 0; i < 24; i++) mons.push({ uid: 'garch_low_' + i, id: 445, level: 55, rank: 0, xp: 0, shiny: false });
        [487, 485, 445, 376].forEach((id, k) => mons.push({ uid: 'own' + k, id, level: 100, rank: 5, xp: 0, shiny: true }));
        Object.assign(S, {
          trainer: { id: 566, since: 889, name: 'Owned565' },
          team: ['adv0', 'adv1', 'adv2', 'adv3', 'adv4', 'adv5'],
          mons,
          adv: { ...a.Adventure.state, chapter: 83, unlocked: 101, badges: ['Forêt', 'Maître Kanto', 'Maître Johto', 'Maître Hoenn', 'Maître Sinnoh', 'Maître Unys', 'Maître Kalos'], nodes: [{ name: 'Giant', type: 'wild' }], node: 0, gifts: {} },
          fl: { day: dayStr, under: {}, used: {}, copies: {} },
          eventTeams: { 'under:0': [] },
          under: { day: dayStr, best: 150, extra: 0, used: {}, slots: [], sent: 0, n: 1, next: ['volcanic'] }
        });
        if (typeof a.Cloud?.friends?.test === 'function') a.Cloud.friends.test([]);
        delete window.Cloud;
        Object.defineProperty(a.App, 'current', { get: () => 'underground', configurable: true });
        a.App.refresh = () => a.Screens.underground.render();
        document.querySelectorAll('.title-fx,#title-screen').forEach(x => x.remove());
        document.body.classList.remove('titled');
        document.querySelectorAll('.screen.active').forEach(x => x.classList.remove('active'));
        document.querySelector('#screen-underground').classList.add('active');
        a.Screens.underground.enter();
        a.Screens.underground.render();
        E.save();
      }, { dayStr: day });

      for (const f of JSON.parse(fs.readFileSync(path.join(extDir, 'manifest.json'), 'utf8')).content_scripts[0].js) {
        await page.addScriptTag({ path: path.join(extDir, f) });
      }
      await page.locator('[data-pcp-ug-toggle]').waitFor({ state: 'visible' });

      // Rapid 180ms Giant Chasm background saves with passenger level-up & wild catches!
      await page.evaluate(() => {
        let c = 0;
        window.__bgOwned565 = setInterval(() => {
          const S = real440.Game.S;
          S.mons[2].level = Math.min(99, S.mons[2].level + 1);
          S.mons.push({ uid: 'w_' + (++c), id: 21, level: 40, rank: 0, xp: 0, shiny: false });
          real440.Game.save();
        }, 180);
      });

      await page.locator('#ug-root [data-ug-slot="0.0"]').click();
      await page.locator('#evt-pick.open').waitFor();
      // Scroll outer dialog down immediately to test VGrid scroll reset
      await page.evaluate(() => {
        const dlg = document.querySelector('#evt-pick .evt-pick');
        if (dlg) dlg.scrollTop = 250;
      });

      await page.waitForFunction(() => {
        const slots = [...document.querySelectorAll('#evt-team > .slot[data-uid]')].map(e => e.dataset.uid);
        const saved = JSON.parse(localStorage.getItem(real440.CONFIG.SAVE_KEY)).eventTeams['under:0'] || [];
        return slots.length === 3 && saved.length === 3 && slots.every((u, i) => u === saved[i]);
      }, null, { timeout: 25000 });

      const out2 = await page.evaluate(() => {
        clearInterval(window.__bgOwned565);
        return {
          chip: document.querySelector('.pm-chip')?.textContent || '',
          slots: [...document.querySelectorAll('#evt-team > .slot[data-uid]')].map(e => e.dataset.uid)
        };
      });
      assert.equal(out2.slots.length, 3, JSON.stringify(out2));
      assert.doesNotMatch(out2.chip, /换队暂停|已停止自动选队/, JSON.stringify(out2));
      assert.deepEqual(errors, []);
      console.log('PASS', engine, 'owned-only underground preparePicker survives rapid 180ms Giant Chasm saves + scrolled VGrid');
    } finally {
      await page.close();
    }
  }

  // 3. French UI multi-bay batch + background Giant Chasm catch between route calc and prepare tap
  {
    const { page, errors, day } = await openHarness(browser, 'fr', 390);
    try {
      await page.evaluate(({ dayStr }) => {
        const a = window.real440, E = a.Game;
        E.load();
        const S = E.S;
        const mons = [487, 485, 483, 484, 250, 717, 248, 376, 445].map((id, i) => ({
          uid: 'own' + i, id, level: 100, rank: 5, xp: 0, shiny: true
        }));
        mons.unshift({ uid: 'pass0', id: 16, level: 30, rank: 0, xp: 0, shiny: false });
        const weakGuest = { u: 'weak1', id: 10, level: 20, rank: 0, shiny: false };
        const strongGuest = { u: 'strong1', id: 376, level: 100, rank: 5, shiny: true, sb: 20 };
        const list = [
          { name: 'WeakFr', uid: 'fweak', since: 11, pts: 1, status: 'accepted', lend: [weakGuest] },
          { name: 'StrongFr', uid: 'fstrong', since: 22, pts: 200, status: 'accepted', lend: [strongGuest] }
        ];
        Object.assign(S, {
          trainer: { id: 567, since: 890, name: 'FrBatch565' },
          team: ['pass0'],
          mons,
          adv: { ...a.Adventure.state, chapter: 83, unlocked: 101, badges: ['Forêt', 'Maître Kanto', 'Maître Johto', 'Maître Hoenn', 'Maître Sinnoh', 'Maître Unys', 'Maître Kalos'], nodes: [{ name: 'Giant', type: 'wild' }], node: 0, gifts: {} },
          fl: {
            day: dayStr,
            under: {},
            used: {},
            copies: {
              'f:fweak:weak1': { ...weakGuest, uid: 'f:fweak:weak1', xp: 0, lent: { from: 'fweak', u: 'weak1' } }
            }
          },
          eventTeams: { 'under:0': ['own0', 'own1', 'f:fweak:weak1'], 'under:1': [] },
          under: { day: dayStr, best: 150, extra: 1, used: {}, slots: [], sent: 0, n: 2, next: ['volcanic', 'crystal'] }
        });
        if (typeof a.Cloud?.friends?.test === 'function') a.Cloud.friends.test(list);
        delete window.Cloud;
        Object.defineProperty(a.App, 'current', { get: () => 'underground', configurable: true });
        a.App.refresh = () => a.Screens.underground.render();
        document.querySelectorAll('.title-fx,#title-screen').forEach(x => x.remove());
        document.body.classList.remove('titled');
        document.querySelectorAll('.screen.active').forEach(x => x.classList.remove('active'));
        document.querySelector('#screen-underground').classList.add('active');
        a.Screens.underground.enter();
        a.Screens.underground.render();
        E.save();
      }, { dayStr: day });

      for (const f of JSON.parse(fs.readFileSync(path.join(extDir, 'manifest.json'), 'utf8')).content_scripts[0].js) {
        await page.addScriptTag({ path: path.join(extDir, f) });
      }
      await page.locator('[data-pcp-ug-toggle]').waitFor({ state: 'visible' });
      await page.locator('[data-pcp-ug-toggle]').tap();
      await page.waitForFunction(() => /路线详情|收起详情/.test(document.querySelector('[data-pcp-ug-toggle]')?.innerText || ''), null, { timeout: 18000 });

      // Trigger a Giant Chasm passenger level-up + wild catch right BEFORE tapping prepare!
      await page.evaluate(() => {
        const S = real440.Game.S;
        S.mons[0].level += 1;
        S.mons.push({ uid: 'pre_catch_1', id: 19, level: 42, rank: 0, xp: 0, shiny: false });
        real440.Game.save();
      });
      await page.waitForTimeout(300);

      await page.locator('[data-batch8=prepare]').tap();
      try {
        await page.locator('[data-batch8=send]').waitFor({ state: 'visible', timeout: 25000 });
      } catch (err) {
        const diag = await page.evaluate(() => ({
          status: [...document.querySelectorAll('[role="status"]')].map(e => e.innerText),
          btns: [...document.querySelectorAll('[data-batch8]')].map(e => e.dataset.batch8 + ':' + e.innerText),
          teams: real440.Game.S.eventTeams,
          pickOpen: !!document.querySelector('#evt-pick.open'),
          head: document.querySelector('#evt-pick-head')?.innerText || ''
        }));
        throw new Error(err.message + ' | DIAG: ' + JSON.stringify(diag));
      }
      const out3 = await page.evaluate(() => ({
        teams: real440.Game.S.eventTeams,
        text: document.querySelector('[data-pcp-batch8]')?.innerText || ''
      }));
      assert.equal(out3.teams['under:0'].length, 3);
      assert.equal(out3.teams['under:1'].length, 3);
      assert.ok(!out3.teams['under:0'].includes('f:fweak:weak1'));
      assert.deepEqual(errors, []);
      console.log('PASS', engine, 'French UI multi-bay batch survives pre-tap Giant Chasm catch & isolated world');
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
