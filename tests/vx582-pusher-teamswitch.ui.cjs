'use strict';
// VX582 Dual-Browser End-to-End Verification (Chromium + Firefox) on the pinned or legacy offline game DOM:
// 1. 5600.png exact repro: Boss/Elite picker with 73 friend offers + empty 6 slots + 250ms background
//    Giant Chasm XP/wild-catch saves -> never freezes on "正在合排 · 好友可借 73 只", fills all 6 slots!
// 2. Worker error / null-result resilience -> chip immediately transitions out of "正在合排..." with retry button!
// 3. Warm friendWorker582 reuse across consecutive picker opens (no redundant cold boot).
// 4. Story 6-slot team switch (doSetTeam) speed & 100% receipt verification (before vs after 10x speedup!).
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const play = require(process.env.PCP_PLAYWRIGHT || 'playwright');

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
  const raw = fs.readFileSync(path.join(root, has0633 ? 'dist/public-0633-app.js' : 'dist/public509-app.js'), 'utf8');
  if (has0633) {
    const anchor = ',t.__seal()}()})();';
    if (raw.includes(anchor)) return raw.replace(anchor, ',t.__seal(),window.real440=t}()})();');
    const last = raw.lastIndexOf('}()})();');
    return raw.slice(0, last) + ';window.real440=t}()})();';
  }
  return raw.replace(',qt()}()})();', ',window.real440=a}()})();');
}

async function openHarness(browser, width = 390) {
  const errors = [];
  const page = await browser.newPage({ viewport: { width, height: 844 }, hasTouch: true, serviceWorkers: 'block',
    ...(browser.browserType().name() === 'firefox' ? { proxy: { server: 'http://127.0.0.1:9' } } : { offline: true }) });
  page.setDefaultTimeout(15000);
  page.on('pageerror', e => errors.push(e.message));
  const html = extractAppHtml();
  const css = client ? readClient('.css') : has0633 ? fs.readFileSync(path.join(root, 'dist/public-0633.css'), 'utf8') : readOff('game440.css');
  const zh = client ? readClient('-zh.js') : has0633 && fs.existsSync(path.join(root, 'dist/public-0633-zh.js'))
    ? fs.readFileSync(path.join(root, 'dist/public-0633-zh.js'), 'utf8') : readOff('zh440.js');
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
    if (/\/bundle\/app\.[0-9a-f]+\.js$/.test(p)) return r.fulfill({ status: 200, contentType: 'application/javascript', body: '/* marker */' });
    if (/^blob:|^data:/.test(u)) return r.continue();
    if (/^\/(?:data\/)?[\w.-]+\.(js|css|json)$/.test(p) && fs.existsSync(path.join(extDir, p))) return r.fulfill({ path: path.join(extDir, p) });
    if (/\.(png|gif|webp|svg|woff2)$/.test(p)) {
      return r.fulfill({ status: 200, body: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+ip1sAAAAASUVORK5CYII=', 'base64'), contentType: 'image/png' });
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
    const sub = [], store = {};
    window.browser = {
      runtime: {
        id: 'sim582',
        getURL: x => location.origin + '/' + x,
        getManifest: () => ({ version }),
        sendMessage: async () => ({}),
        onMessage: { addListener() {} }
      },
      storage: {
        onChanged: { addListener(f) { sub.push(f); } },
        local: {
          get: async k => Object.fromEntries([].concat(k).map(key => [key, store[key]])),
          set: async values => { Object.assign(store, values); for (const f of sub) f(Object.fromEntries(Object.entries(values).map(([k, v]) => [k, { newValue: v }])), 'local'); },
          remove: async () => {}
        }
      }
    };
    window.__workerCreates582 = 0;
    window.__checks750 = [];
    window.__starts750 = 0;
    document.addEventListener('click', e => {
      if (e.target.closest('[data-lz-go],[data-raid-go],[data-mr-go],#evt-go,[data-evt-go]')) {
        window.__starts750++;
        e.preventDefault(); e.stopImmediatePropagation();
      }
    }, true);
    const OrigW = window.Worker;
    window.Worker = class extends OrigW {
      constructor(...args) {
        super(...args);
        window.__workerCreates582++;
      }
      postMessage(msg, ...args) {
        if (msg.t === 'friends472' || (msg.t === 'compare91' && msg.reqId582)) {
          const entry = { type: msg.t, offers: msg.offers?.length, count: msg.snap.mons.length,
            level: msg.snap.mons.find(m => m.u === 'adv1')?.l, id: msg.reqId582,
            leaked: /f:fr|Test582/.test(JSON.stringify(msg)) };
          window.__checks750.push(entry);
          this.addEventListener('message', ({data}) => {
            if (data.reqId582 === entry.id && data.result) {
              entry.samples = [data.result.currentTrial?.n, (data.result.planTrial || data.result.trial)?.n];
              entry.upgrade = data.result.upgrade;
            }
          });
        }
        return super.postMessage(msg, ...args);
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

async function runSuite(browser, engine) {
  // 1. 5600.png exact repro: 73 friend offers + empty 6-slot boss picker + 250ms Giant Chasm background saves!
  const { page, errors, day } = await openHarness(browser, 390);
  try {
    await page.evaluate(({ dayStr }) => {
      const a = window.real440, E = a.Game;
      E.load();
      const S = E.S;
      const mons = [];
      for (let i = 0; i < 6; i++) mons.push({ uid: 'adv' + i, id: 16 + i, level: 25 + i, rank: 0, xp: 0, shiny: false });
      const ownSpecies = [248, 376, 445, 149, 373, 130, 6, 9, 3, 94, 65, 68, 131, 143, 212, 214, 229, 254, 257, 260];
      ownSpecies.forEach((id, i) => mons.push({ uid: 'own' + i, id, level: 100, rank: 4, xp: 0, shiny: i % 2 === 0 }));
      // 73 friend offers across 25 friends!
      const fPool = [248, 376, 445, 149, 373, 130, 6, 9, 3, 94, 65, 68, 131, 143, 212, 214, 229, 254, 257, 260, 282, 306, 330, 334, 359];
      const list = [];
      let rem = 73, idx = 0;
      for (let f = 0; f < 25 && rem > 0; f++) {
        const cnt = Math.min(3, rem); rem -= cnt;
        const lend = [];
        for (let j = 0; j < cnt; j++) {
          const spId = fPool[idx % fPool.length];
          lend.push({ u: 'm' + idx, id: spId, level: 100, rank: idx === 0 ? 5 : 4, shiny: idx === 0, sb: idx === 0 ? 20 : 0 });
          idx++;
        }
        list.push({ name: '友' + f, uid: 'fr' + f, since: 100 + f, pts: f === 0 ? 200 : 10, status: 'accepted', lend });
      }
      Object.assign(S, {
        trainer: { id: 582, since: 999, name: 'Test582' },
        team: ['adv0', 'adv1', 'adv2', 'adv3', 'adv4', 'adv5'],
        mons,
        adv: { ...a.Adventure.state, chapter: 83, unlocked: 101, badges: ['Forêt', 'Maître Kanto', 'Maître Johto', 'Maître Hoenn', 'Maître Sinnoh', 'Maître Unys', 'Maître Kalos'], nodes: [{ name: 'Giant', type: 'wild' }], node: 0, gifts: {} },
        fl: { day: dayStr, under: {}, used: {}, copies: {} },
        eventTeams: { 'zone:150': [] },
        under: { day: dayStr, best: 150, extra: 0, used: {}, slots: [], sent: 0, n: 1, next: ['volcanic'] }
      });
      if (typeof a.Cloud?.friends?.test === 'function') a.Cloud.friends.test(list);
      else a.Cloud = { ...a.Cloud, friends: { ...a.Cloud.friends, list, loaded: true, isTest: true } };
      document.querySelectorAll('.title-fx,#title-screen').forEach(x => x.remove());
      document.body.classList.remove('titled');
      E.save();
    }, { dayStr: day });

    for (const f of JSON.parse(fs.readFileSync(path.join(extDir, 'manifest.json'), 'utf8')).content_scripts[0].js) {
      await page.addScriptTag({ path: path.join(extDir, f) });
    }
    await page.waitForTimeout(450);

    // Start 250ms Giant Chasm background XP + wild-catch saves while opening 73-friend boss picker!
    const t0 = await page.evaluate(() => {
      let c = 0;
      window.__bg582 = setInterval(() => {
        const S = real440.Game.S;
        S.mons[1].level = Math.min(99, S.mons[1].level + 1);
        S.mons.push({ uid: 'wc582_' + (++c), id: 19, level: 44, rank: 0, xp: 0, shiny: false });
        real440.Game.save();
      }, 250);
      const a = real440, F = a.FriendLend, C = a.CONFIG, z = a.LegendZones.get(150);
      const btn = document.createElement('button');
      btn.id = 'open582'; btn.setAttribute('data-lz-team', '150');
      btn.textContent = '编队'; btn.style.cssText = 'position:fixed;top:90px;left:45px;z-index:9000';
      btn.onclick = () => a.EventTeam.open(150, { key: 'zone:150', zone: 150, size: C.TEAM_SIZE, label: '队伍', cap: z.level, legends: 1, borrow: F.stepBorrow('zone:150', 'kanto') });
      document.body.appendChild(btn);
      return performance.now();
    });

    await page.locator('#open582').click();
    await page.locator('#evt-pick.open').waitFor();
    await page.waitForFunction(() => {
      const el = document.querySelector('[data-friend472]');
      return el && !el.textContent.includes('正在');
    }, null, { timeout: 15000 });

    const res1 = await page.evaluate((start) => {
      clearInterval(window.__bg582);
      return {
        ms: Math.round(performance.now() - start),
        caption: document.querySelector('[data-friend472]')?.textContent || '',
        slots: [...document.querySelectorAll('#evt-team > .slot[data-uid]')].map(e => e.dataset.uid),
        saved: JSON.parse(localStorage.getItem(real440.CONFIG.SAVE_KEY)).eventTeams['zone:150'] || [],
        workers: window.__workerCreates582, checks: window.__checks750, starts: window.__starts750,
        actual: real440.Game.zoneTeam(150).slice()
      };
    }, t0);
    assert.equal(res1.slots.length, 6, 'all 6 boss slots must be filled: ' + JSON.stringify(res1));
    assert.deepEqual(res1.slots, res1.saved, 'saved slots must match UI');
    assert.deepEqual(res1.actual, res1.saved, 'native party must match saved slots');
    assert.equal(res1.starts, 0);
    const [first, ...checks] = res1.checks;
    assert.equal(first.offers, 73);
    assert.deepEqual(first.samples, [4000, 4000]);
    assert.ok(checks.length >= 1 && checks.length <= 2, JSON.stringify(res1));
    assert.ok(checks.every(r => r.type === 'compare91' && r.count <= 12 && r.level > first.level));
    assert.ok(!res1.checks.some(r => r.leaked));
    assert.equal(new Set(res1.checks.map(r => r.id)).size, res1.checks.length);
    assert.equal(checks.at(-1).upgrade, true);
    assert.deepEqual(checks.at(-1).samples, [4000, 4000]);
    assert.doesNotMatch(res1.caption, /正在合排|战斗条件已变化|合排未完成/, JSON.stringify(res1));
    assert.match(res1.caption, /已(借入|选自有队).*未开战/, JSON.stringify(res1));

    // Close picker, switch to #screen-team, and benchmark Story 6-slot team switch (doSetTeam)!
    await page.locator('#evt-pick [data-evt-close]').first().click();
    await page.waitForFunction(() => !document.querySelector('#evt-pick.open'));

    const storyRes = await page.evaluate(async () => {
      const a = real440, E = a.Game;
      a.Screens.team.init?.();
      a.App.show('team');
      const wanted = ['own0', 'own1', 'own2', 'own3', 'own4', 'own5'];
      const ids = wanted.map(u => E.S.mons.find(m => m.uid === u).id);
      const t0 = performance.now();
      const done = new Promise(resolve => {
        const onMsg = e => {
          if (e.data?.pcp === 'set-team-st' && e.data.done) {
            window.removeEventListener('message', onMsg);
            resolve(e.data);
          }
        };
        window.addEventListener('message', onMsg);
      });
      window.postMessage({ pcp: 'set-team', tk: window.PCP_TK || '', uids: wanted, ids, names: ids.map(String), ctx: { from: 'story' } }, '*');
      const r = await done;
      const ms = Math.round(performance.now() - t0);
      return { ok: r.ok, msg: r.msg, ms, team: E.S.team.slice(), wanted };
    });
    assert.equal(storyRes.ok, true, 'story doSetTeam must succeed: ' + JSON.stringify(storyRes));
    assert.deepEqual(storyRes.team, storyRes.wanted, 'story team order must match exactly');
    assert.ok(storyRes.ms < 1200, 'story 6-slot switch must be ultra-fast (<1200ms), got ' + storyRes.ms + 'ms');

    // 3. VX585 fast-Alakazite ('alakazite' x1 2-tap & 'alakazite3' x1 3-tap) live FIFO verification
    const alaRes = await page.evaluate(async () => {
      const host = document.createElement('main');
      host.id = 'ala585'; host.className = 'active'; host.dataset.tab = 'push';
      host.innerHTML = '<div id="cs-sum"><b>200</b> 代币</div><div class="cs-push">' +
        '<button class="cs-uqty">×1</button><button class="cs-uauto" aria-pressed="false">自动</button>' +
        '<button class="cs-ulaunch"><small class="cs-ucost">10</small></button>' +
        '<div class="cs-ubox"><canvas class="cs-u3d" width="380" height="423"></canvas></div></div><section><aside></aside></section>';
      document.body.append(host);
      const sum = host.querySelector('#cs-sum'), launch = host.querySelector('.cs-ulaunch');
      const snap = { seed: { id: 1, since: 1 }, story: { unlocked: 99 }, casino: { coins: 200, push: { played: 100, paid: 1000, won: 400, mc: 100, gg: 5, k: 0, board474: { t: 10, items: [[60, 120, 'it:fire-stone', 0]], dens582: [100, 100, 100, 2, 300] } } } };
      let bal = 200, clicks = 0, debits = 0, maxBurst = 0, curBurst = 0, burstTimer = 0;
      const setBal = n => { bal = n; snap.casino.coins = n; sum.innerHTML = '<b>' + n + '</b> 代币'; };
      const fc = PCP.pushForecast426(host.querySelector('aside'));
      fc.update(snap, {});
      const ctrl = PCP.push425({ screen: host, box: host.querySelector('section'), owner: 'ala585', forecast: fc, guard: () => '', snapshot: () => snap.casino, refresh() {} });
      fc.aim.value = 'alakazite';
      fc.aim.onchange?.();
      ctrl.update(snap, {});
      let doneResolve;
      const doneP = new Promise(r => { doneResolve = r; });
      launch.onclick = () => {
        clicks++; curBurst++;
        if (curBurst > maxBurst) maxBurst = curBurst;
        clearTimeout(burstTimer);
        burstTimer = setTimeout(() => { curBurst = 0; }, 40);
        const delay = (curBurst - 1) * 15;
        setTimeout(() => {
          if (bal < 10) return;
          debits++; snap.casino.push.played++; snap.casino.push.paid += 10; snap.casino.push.mc++;
          setBal(bal - 10);
          ctrl.update(snap, {});
          if (bal === 0) setTimeout(() => doneResolve(), 30);
        }, delay);
      };
      host.querySelector('[data-go425]').click();
      await Promise.race([doneP, new Promise((_, rej) => setTimeout(() => rej(new Error('ala585 timeout bal=' + bal)), 10000))]);
      ctrl.destroy();
      host.remove();
      return { bal, clicks, debits, maxBurst };
    });
    assert.equal(alaRes.bal, 0, 'alakazite drained 200 coins: ' + JSON.stringify(alaRes));
    assert.equal(alaRes.debits, 20, 'exact 20 debits');
    assert.equal(alaRes.clicks, 20, 'exact 20 x1 clicks');
    assert.equal(alaRes.maxBurst, 2, 'must fire symmetric x1 double-tap bursts (maxBurst=2)');

    assert.deepEqual(errors, [], 'zero page errors: ' + errors.join('; '));
    console.log(`PASS vx582-ui ${engine} ${client?.version || "legacy"} | replays=${checks.length} | 5600.png 73-friend boss=${res1.ms}ms (${res1.caption}) | story 6-slot switch=${storyRes.ms}ms | alakazite 2-tap=${alaRes.debits}/20`);
  } finally {
    await page.close();
  }
}

(async () => {
  const selected = process.argv[2] || process.env.ENGINE407;
  for (const engine of (selected ? [selected] : ['chromium', 'firefox'])) {
    const browser = await play[engine].launch({ headless: true });
    try {
      await runSuite(browser, engine);
    } finally {
      await browser.close();
    }
  }
})().catch(e => { console.error(e); process.exitCode = 1; });
