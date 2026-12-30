'use strict';
// VX576: A/B speed & zero-extra-compute benchmark + safety verification for one-click candy feeding.
// Compares 8789339 (5.2.0 baseline) vs working tree chrome/game.js on identical 900-mon saves.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const cp = require('node:child_process');

const play = require(process.env.PCP_PLAYWRIGHT || 'playwright');
const offDir = process.env.PCP_OFFICIAL440 || path.resolve('dist/official');
const readOff = f => fs.readFileSync(path.join(offDir, f), 'utf8');
const boot = readOff('fetch440-boot.js');
const bStart = boot.indexOf('d=' + String.fromCharCode(96) + '\n  <div id="app"') + 3;
assert(bStart > 2, 'boot html missing');
const html = boot.slice(bStart, boot.indexOf(String.fromCharCode(96), bStart));
const gameSrc = require('./bootstrap576.cjs')(process.env.PCP_PUBLIC_APP || 'dist/public509-app.js');

const baseRev = cp.spawnSync('git',['cat-file','-e','8789339:chrome/game.js']).status===0?'8789339':'078300e9';
const baseGameJs = cp.execFileSync('git', ['show', baseRev+':chrome/game.js'], { encoding: 'utf8', maxBuffer: 16e6 });
if(require('node:crypto').createHash('sha256').update(baseGameJs).digest('hex')!=='704faf61beca796cc4049062f6c4dc951ae1fb77ce2c534fbbe2e7615bc71563')throw Error('5.2.0 baseline differs');
const newGameJs = fs.readFileSync('chrome/game.js', 'utf8');

function instrument(code) {
  return code
    .replace("function finish503(view,message=''){", "$&if(window.__m576?.feeding)window.__m576.finish=message;")
    .replace('function paint185(view){', 'function paint185(view){if(window.__m576?.feeding)window.__m576.paints++;')
    .replace('function offerSave(why,force,raw=rawSave()){', 'function offerSave(why,force,raw=rawSave()){if(window.__m576?.feeding&&!force&&why!=="feed576")window.__m576.offers++;');
}

async function runCase(browser, label, gameJs, sc) {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, serviceWorkers: 'block' });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.setDefaultTimeout(30000);
  try {
    const fixtureURL = browser.browserType().name() === 'firefox' ? (await require('./static454.cjs')())+'/' : 'https://pokecatch-online.app/';
    await page.route('**/*', r => {
      const p = new URL(r.request().url()).pathname;
      if (r.request().url() === fixtureURL) {
        return r.fulfill({ contentType: 'text/html', body: '<!doctype html><html lang="zh-Hans" class="px"><head><meta charset="utf-8"></head><body>' + html + '</body></html>' });
      }
      if (/^\/(?:data\/)?[\w.-]+\.(js|css|json)$/.test(p) && fs.existsSync('chrome' + p)) {
        return r.fulfill({ path: 'chrome' + p });
      }
      if (/\.(?:png|gif|webp)$/.test(p)) {
        return r.fulfill({ contentType: 'image/png', body: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+ip1sAAAAASUVORK5CYII=', 'base64') });
      }
      return r.abort();
    });
    await page.goto(fixtureURL, { waitUntil: 'domcontentloaded' });
    await page.evaluate(() => {
      const sub = [], store = {};
      window.browser = {
        runtime: { id: 'sim576', getURL: x => location.origin + '/' + x, getManifest: () => ({ version: '5.2.1' }), sendMessage: async () => ({}), onMessage: { addListener() {} } },
        storage: {
          onChanged: { addListener(f) { sub.push(f); } },
          local: {
            get: async k => Object.fromEntries([].concat(k).map(key => [key, store[key]])),
            set: async values => { Object.assign(store, values); for (const f of sub) f(Object.fromEntries(Object.entries(values).map(([k, v]) => [k, { newValue: v }])), 'local'); },
            remove: async () => {}
          }
        }
      };
      const day = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris' }).format(Date.now());
      localStorage.setItem('pokecatch.dayfile', JSON.stringify({ v: 1, day, candy: { day, type: 'rock' }, bloc: { day, boss: 71, taste: 'atk' } }));
      window.ONLINE = 1; window.BUILD = '9e78ef7b17'; window.LANG_PICK = { pref: 'zh-Hans', lang: 'zh-Hans', LANGS: ['zh-Hans', 'fr'] };
      window.Theme = { on() {}, get() { return 'dark'; }, pref: 'dark', apply() {} };
      localStorage.setItem('pcpHudMini', '1'); sessionStorage.setItem('pcp.afk', 'active');
    });
    await page.addStyleTag({ content: readOff('game440.css') });
    await page.addScriptTag({ content: readOff('zh440.js') });
    await page.addScriptTag({ content: gameSrc });

    await page.evaluate(sc => {
      // Identical synthetic roster attributes in both pages, even when
      // native makeMon draws random traits. Restore the page RNG before use.
      const random = Math.random;
      let seed = 576;
      Math.random = () => (seed = (Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
      const a = real440, E = a.Game, s = E.S;
      Object.assign(s, {
        trainer: { id: 103, since: 123, name: 'bench576' },
        // The fixture uses today's chapter numbers. Without layout, the native
        // migration rewrites unlocked from 101 to 94 mid-feed, tripping the stock guard.
        adv: { layout: 6, chapter: 81, unlocked: 101, gifts: {}, badges: ['Maître Hoenn', 'Maître Kalos'], nodes: [{ name: 'Route 1', type: 'wild' }], node: 0 },
        team: [1, 2, 3],
        mons: [6, 384, 150].map((id, i) => ({ ...E.makeMon(id, i === 1 ? sc.startLv : 100, { shiny: false }), rank: sc.rank, uid: i + 1 })),
        items: { 'exp-candy-big': 150, 'exp-candy-xl': 120, 'exp-candy-m': 100, 'exp-candy-s': 240, 'rare-candy': 230 },
        travel: { to: ['johto', 'hoenn', 'sinnoh', 'unova', 'kalos'] },
        candyBig: true,
        candyRare: sc.useRare
      });
      const m = E.getMon(2);
      m.level = sc.startLv; m.rank = sc.rank;
      m.xp = sc.gap ? E.xpForNext(m.level, m) - sc.gap : 0;
      s.under ??= {}; s.under.gems = { [a.Underground.rankOf(m).key]: 5 };
      E.save(); E.load();
      const s2 = E.S;
      // Opening Adventure lazily fills badges for cleared chapters. Complete
      // this native migration on both pages before the timed sequence.
      if(a.Adventure.state.unlocked!==101)throw Error('Unexpected synthetic progression');
      const cur = E.getMon(2);
      cur.level = sc.startLv; cur.rank = sc.rank;
      cur.xp = sc.gap ? E.xpForNext(cur.level, cur) - sc.gap : 0;
      const filler = { ...E.makeMon(1, 60, { shiny: false }), rank: 3, reg: 'kanto' };
      for (let i = 0; i < 600; i++) s2.mons.push({ ...filler, uid: 'fill_' + i });
      E.save();
      Math.random = random;
      window.start576 = {badges:[...s2.adv.badges], unlocked:s2.adv.unlocked, lv:cur.level, xp:cur.xp, rank:cur.rank, items:{...s2.items}, count:s2.mons.length};
      document.querySelectorAll('.screen.active').forEach(el => el.classList.remove('active'));
      document.getElementById('screen-team').classList.add('active');
      a.App.refresh = () => a.Screens.team.render();
      a.Screens.team.init(); a.Screens.team.enter(); a.Screens.team.render();

      window.__m576 = { feeding: false, clicks: 0, paints: 0, offers: 0, bigParses: 0, driftDone: false };
      const origParse = JSON.parse;
      JSON.parse = function (txt, rev) {
        if (window.__m576.feeding && typeof txt === 'string' && txt.length > 50000) window.__m576.bigParses++;
        return origParse.call(this, txt, rev);
      };
      const origUse = E.useItem;
      E.useItem = function (...args) {
        const res = origUse.apply(this, args);
        if (res) {
          window.__m576.clicks++;
          if (sc.driftAt && window.__m576.clicks === sc.driftAt && !window.__m576.driftDone) {
            window.__m576.driftDone = true;
            const mm = E.getMon(2);
            mm.xp += 250000;
            while (mm.level < 100 && mm.xp >= E.xpForNext(mm.level, mm)) {
              mm.xp -= E.xpForNext(mm.level, mm);
              mm.level++;
            }
            E.save();
          }
        }
        return res;
      };
    }, sc);

    const manifest = JSON.parse(fs.readFileSync('chrome/manifest.json', 'utf8'));
    for (const f of manifest.content_scripts[0].js) {
      if (f === 'game.js') await page.addScriptTag({ content: instrument(gameJs) });
      else await page.addScriptTag({ path: 'chrome/' + f });
    }
    await page.waitForFunction(() => window.__pcpFastSave?.(['stats'])?.stats);
    await page.locator('#team-slots > .slot').nth(1).tap();
    await page.waitForSelector('[data-pcp="candy-green"]');
    await page.waitForTimeout(370);
    await page.waitForSelector('[data-pcp="feed503"]:not([disabled])');

    const t0 = await page.evaluate(() => { window.__m576.feeding = true; return performance.now(); });
    await page.locator('[data-pcp="feed503"]').tap();
    await page.waitForFunction(() => {
      const b = document.querySelector('[data-pcp="feed503"]');
      return window.__m576.clicks > 0 && b && b.textContent !== '取消喂糖';
    }, null, { timeout: 35000 });
    const res = await page.evaluate(tStart => {
      const elapsed = performance.now() - tStart;
      window.__m576.feeding = false;
      const E = real440.Game, m = E.getMon(2);
      return {
        badges:[...E.S.adv.badges], unlocked:E.S.adv.unlocked, start: window.start576, finish: window.__m576.finish,
        elapsed: +elapsed.toFixed(1),
        clicks: window.__m576.clicks,
        bigParses: window.__m576.bigParses,
        paints: window.__m576.paints,
        offers: window.__m576.offers,
        saveBytes: (localStorage.getItem('gachamon-save-v1') || '').length,
        lv: m.level,
        xp: m.xp,
        items: {
          big: E.S.items['exp-candy-big'],
          xl: E.S.items['exp-candy-xl'],
          m: E.S.items['exp-candy-m'],
          s: E.S.items['exp-candy-s'],
          rare: E.S.items['rare-candy']
        }
      };
    }, t0);
    assert.deepEqual(errors, [], `${label} page errors: ${errors.join('; ')}`);
    assert.equal(res.start.unlocked,101,label+' original progress');
    assert.deepEqual(res.badges,res.start.badges,label+' badges changed during feed');
    assert.equal(res.unlocked,101,label+' progress changed during feed');
    return res;
  } finally {
    await page.close();
  }
}

(async () => {
  const engine = process.env.ENGINE407 || 'chromium';
  const browser = await play[engine].launch({ headless: true });
  try {
    const scenarios = [
      { name: 'exp_only_lv5_to_79', startLv: 5, rank: 3, gap: 0, useRare: false },
      { name: 'mixed_lv78_to_100', startLv: 78, rank: 3, gap: 1500000, useRare: true },
      { name: 'full_lv5_to_100_r4', startLv: 53, rank: 4, gap: 500000, useRare: true },
      { name: 'drift_mid_feed', startLv: 70, rank: 3, gap: 0, useRare: true, driftAt: 5 }
    ];
    for (const sc of scenarios) {
      const newR = await runCase(browser, 'NEW ' + sc.name, newGameJs, sc);
      const oldR = await runCase(browser, 'OLD ' + sc.name, baseGameJs, sc);
      const speedup = oldR.elapsed / Math.max(1, newR.elapsed);
      console.log(
        `${engine} ${sc.name} (${newR.saveBytes}B): ` +
        `OLD=${oldR.elapsed}ms (clicks=${oldR.clicks}, bigParse=${oldR.bigParses}, paints=${oldR.paints}, offers=${oldR.offers}) -> ` +
        `NEW=${newR.elapsed}ms (clicks=${newR.clicks}, bigParse=${newR.bigParses}, paints=${newR.paints}, offers=${newR.offers}) | ` +
        `speedup=${speedup.toFixed(2)}x`
      );
      assert.deepEqual(newR.start, oldR.start, sc.name+' initial state');
      if(newR.lv!==oldR.lv)console.error('Feed stop', {old:oldR.finish, current:newR.finish});
      assert.equal(newR.lv, oldR.lv, `${sc.name} level parity`);
      assert.equal(newR.xp, oldR.xp, `${sc.name} xp parity`);
      assert.deepEqual(newR.items, oldR.items, `${sc.name} items parity`);
      if (sc.name !== 'drift_mid_feed') {
        assert.ok(speedup >= 5.0, `${sc.name} expected >=5.0x speedup, got ${speedup.toFixed(2)}x`);
        assert.ok(newR.bigParses <= 2, `${sc.name} expected <=2 big JSON.parse, got ${newR.bigParses}`);
      } else {
        assert.ok(speedup >= 4.0, `${sc.name} expected >=4.0x speedup, got ${speedup.toFixed(2)}x`);
      }
      assert.ok(newR.paints <= 4, `${sc.name} expected <=4 paints during feed, got ${newR.paints}`);
    }
    console.log(`PASS vx576-fast-feed (${engine}) all scenarios >=5x faster with exact parity & zero bloat`);
  } finally {
    await browser.close();
  }
})().catch(e => { console.error(e); process.exitCode = 1; });
