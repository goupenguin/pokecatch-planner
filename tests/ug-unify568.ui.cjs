'use strict';
const fs = require('node:fs');
const { selected: client, expose } = require('./client673.cjs');
const path = require('node:path');
const assert = require('node:assert/strict');

const ROOT = path.resolve(__dirname, '..');
const readClient = suffix => fs.readFileSync(path.join(process.env.PCP_DIST633 || path.join(ROOT, 'dist'), 'public-' + client.id + suffix), 'utf8');
const OFFICIAL_DIR = process.env.PCP_OFFICIAL440 || 'dist/official453';
const readOff = f => fs.readFileSync(path.resolve(ROOT, OFFICIAL_DIR, f), 'utf8');
const has0633 = fs.existsSync(path.join(ROOT, 'dist/public-0633-app.js')) &&
  fs.existsSync(path.join(ROOT, 'dist/public-0633-boot.js')) &&
  fs.existsSync(path.join(ROOT, 'dist/public-0633.css'));

function extractHtml() {
  const boot = client ? readClient('-boot.js').replaceAll('\r\n', '\n') : has0633
    ? fs.readFileSync(path.join(ROOT, 'dist/public-0633-boot.js'), 'utf8')
    : readOff('fetch440-boot.js');
  const marker = 'd=' + String.fromCharCode(96) + '\n  <div id="app"';
  const a = boot.indexOf(marker) + 3;
  assert.ok(a > 3, 'missing public client HTML');
  return boot.slice(a, boot.indexOf(String.fromCharCode(96), a));
}
function loadApp() {
  if (client) return expose(readClient('-app.js'), 'real440');
  const appPath = path.join(ROOT, has0633 ? 'dist/public-0633-app.js' : 'dist/public509-app.js');
  const raw = fs.readFileSync(appPath, 'utf8');
  if (has0633) {
    const anchor = ',t.__seal()}()})();';
    if (raw.includes(anchor)) return raw.replace(anchor, ',t.__seal(),window.real440=t}()})();');
    return raw.slice(0, raw.lastIndexOf('}()})();')) + ';window.real440=t}()})();';
  }
  return raw.replace(',qt()}()})();', ',window.real440=a}()})();');
}

async function setupPage(browser, { isolated = false, bayCount = 4, withdrawAfterPreview = false }) {
  const errors = [];
  const extDir = path.join(ROOT, 'chrome');
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, serviceWorkers: 'block' });
  page.setDefaultTimeout(15000);
  const html = extractHtml();
  page.on('pageerror', e => errors.push(e.message + '\n' + (e.stack || '').slice(0,1600)));
  await page.route('**/*', r => {
    const u = r.request().url();
    const p = new URL(u).pathname;
    if (u === 'https://pokecatch-online.app/') return r.fulfill({ contentType: 'text/html', body: '<!doctype html><html lang="zh-Hans" class="px"><head><meta charset="utf-8"></head><body>' + html + '</body></html>' });
    if (/^blob:|^data:/.test(u)) return r.continue();
    if (/^\/(?:data\/)?[\w.-]+\.(js|css|json)$/.test(p) && fs.existsSync(path.join(extDir, p))) return r.fulfill({ path: path.join(extDir, p) });
    if (/\.(png|gif|webp)$/.test(p)) return r.fulfill({ status: 200, body: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+ip1sAAAAASUVORK5CYII=', 'base64'), contentType: 'image/png' });
    return r.abort();
  });
  const day = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris' }).format(Date.now());
  const ver = JSON.parse(fs.readFileSync(path.join(extDir, 'manifest.json'), 'utf8')).version;
  await page.addInitScript(({ day, version, build }) => {
    localStorage.setItem('pokecatch.dayfile', JSON.stringify({ day }));
    Object.defineProperty(navigator, 'onLine', { get: () => true });
    window.ONLINE = 1; window.BUILD = build;
    window.LANG_PICK = { pref: 'zh-Hans', lang: 'zh-Hans', LANGS: ['zh-Hans', 'fr'] };
    window.Theme = { on() {}, get() { return 'dark'; }, pref: 'dark', resolved: () => 'dark', set() {}, apply() {} };
    const sub = [], store = {};
    window.browser = {
      runtime: { id: 'sim568', getURL: x => location.origin + '/' + x, getManifest: () => ({ version }), sendMessage: async () => ({}), onMessage: { addListener() {} } },
      storage: {
        onChanged: { addListener(f) { sub.push(f); } },
        local: {
          get: async k => Object.fromEntries([].concat(k).map(key => [key, store[key]])),
          set: async v => { Object.assign(store, v); for (const f of sub) f(Object.fromEntries(Object.entries(v).map(([k, val]) => [k, { newValue: val }])), 'local'); },
          remove: async () => {}
        }
      }
    };
  }, { day, version: ver, build: client?.build || '6c8ff59690' });

  await page.goto('https://pokecatch-online.app/');
  await page.addStyleTag({ content: client ? readClient('.css') : has0633 ? fs.readFileSync(path.join(ROOT, 'dist/public-0633.css'), 'utf8') : readOff('game440.css') });
  await page.addScriptTag({ content: client ? readClient('-zh.js') : has0633 ? fs.readFileSync(path.join(ROOT, 'dist/public-0633-zh.js'), 'utf8') : readOff('zh440.js') });
  await page.addScriptTag({ content: loadApp() });

  await page.evaluate(({ day, isolated, bayCount }) => {
    const a = window.real440, E = a.Game;
    E.load();
    const S = E.S;
    const pool = [1, 4, 7, 9, 6, 3, 65, 94, 130, 131, 143, 149, 196, 212, 248, 254, 257, 260, 282, 306, 330, 373, 376, 445, 448, 462, 468, 475, 530, 553, 609, 612, 635, 637, 658, 681];
    const mons = [];
    for (let i = 0; i < 600; i++) {
      const id = pool[i % pool.length];
      mons.push({ uid: 'u' + i, id, level: i < 16 ? 78 : 55 + (i % 20), rank: i < 16 ? 2 : (i % 2), shiny: i % 9 === 0, xp: 0 });
    }
    const zones = ['flooded', 'volcanic', 'crystal', 'dark'].slice(0, bayCount);
    const et = {};
    for (let i = 0; i < bayCount; i++) et['under:' + i] = [];
    Object.assign(S, {
      trainer: { ...(S.trainer || {}), id: 568, since: 651, name: 'Test568' },
      team: [], mons, eventTeams: et,
      under: { day, extra: bayCount === 1 ? 0 : 3, best: 150, used: {}, sent: bayCount === 1 ? 7 : 0, n: 1, next: zones, slots: [] },
      fl: { day, under: {}, used: {}, copies: {} },
      adv: { ...(S.adv || {}), chapter: 0, unlocked: 101, paused: true, badges: ['Forêt', 'Maître Kanto', 'Maître Johto', 'Maître Hoenn', 'Maître Sinnoh', 'Maître Unys', 'Maître Kalos'], nodes: [{ name: 'Route 1', type: 'wild' }], node: 0, gifts: {} }
    });
    const list = [
      { name: '好友甲', uid: 'fA', since: 101, pts: 10000, status: 'accepted', lend: [
        { u: 'a1', id: 149, level: 100, rank: 5, shiny: true, sb: 20 },
        { u: 'a2', id: 376, level: 100, rank: 5, shiny: true, sb: 20 },
        { u: 'a3', id: 445, level: 100, rank: 5, shiny: true, sb: 20 },
        { u: 'a4', id: 248, level: 100, rank: 5, shiny: false }
      ]},
      { name: '好友乙', uid: 'fB', since: 102, pts: 10000, status: 'accepted', lend: [
        { u: 'b1', id: 373, level: 100, rank: 5, shiny: true, sb: 20 },
        { u: 'b2', id: 130, level: 100, rank: 5, shiny: true, sb: 20 },
        { u: 'b3', id: 6, level: 100, rank: 5, shiny: true, sb: 20 },
        { u: 'b4', id: 94, level: 100, rank: 5, shiny: false }
      ]},
      { name: '好友丙', uid: 'fC', since: 103, pts: 10000, status: 'accepted', lend: [
        { u: 'c1', id: 635, level: 100, rank: 5, shiny: true, sb: 20 },
        { u: 'c2', id: 637, level: 100, rank: 5, shiny: true, sb: 20 }
      ]}
    ];
    E.save();
    if (typeof a.Cloud?.friends?.test === 'function') a.Cloud.friends.test(list);
    else a.Cloud = { ...a.Cloud, user: { uid: 'me568' }, friends: { ...a.Cloud.friends, list, loaded: true, isTest: true } };
    if (!isolated) window.Cloud = a.Cloud;
    else { try { delete window.Cloud; } catch (_) {} window.Cloud = undefined; }
    document.body.classList.remove('titled');
    Object.defineProperty(a.App, 'current', { get: () => 'underground' });
    a.App.refresh = () => a.Screens.underground.render();
    document.querySelectorAll('.title-fx,#screen-title').forEach(x => x.remove());
    document.querySelectorAll('.screen.active').forEach(x => x.classList.remove('active'));
    document.querySelector('#screen-underground').classList.add('active');
    a.Screens.underground.enter();
    a.Screens.underground.render();
    E.save();

    window.__t568 = { opens: 0, workers: 0, lendWorkers: 0, soloWorkers: 0, leaked: false, days: [] };
    let wasOpen = false;
    new MutationObserver(() => {
      const isOpen = !!document.getElementById('evt-pick')?.classList.contains('open');
      if (isOpen && !wasOpen) window.__t568.opens++;
      wasOpen = isOpen;
    }).observe(document.body, { attributes: true, subtree: true, childList: true, attributeFilter: ['class'] });
    const origPost = Worker.prototype.postMessage;
    Worker.prototype.postMessage = function(x, ...args) {
      if (x?.jobs?.some(j => j.job?.lend440)) {
        window.__t568.lendWorkers++;
        if (/f:fA:|f:fB:|好友甲/.test(JSON.stringify(x))) window.__t568.leaked = true;
      } else if (x?.jobs?.some(j => j.job?.k === 'ugPicker')) {
        window.__t568.soloWorkers++;
      }
      if (x?.jobs?.some(j => j.job?.k === 'ugday')) {
        this.addEventListener('message', ({ data }) => {
          if (data.t === 'done' && data.res?.route)
            window.__t568.days.push(data.res.route.map(r => [r.bay, r.team]));
        });
      }
      if (x?.jobs?.length) window.__t568.workers++;
      return origPost.call(this, x, ...args);
    };
  }, { day, isolated, bayCount });

  for (const f of JSON.parse(fs.readFileSync(path.join(extDir, 'manifest.json'), 'utf8')).content_scripts[0].js) {
    await page.addScriptTag({ path: path.join(extDir, f) });
  }
  await page.locator('[data-pcp-ug-toggle]').waitFor({ state: 'visible' });
  await page.locator('[data-pcp-ug-toggle]').tap();
  await page.waitForFunction(() => /路线详情|收起详情/.test(document.querySelector('[data-pcp-ug-toggle]')?.innerText), null, { timeout: 20000 });
  await page.locator('[data-batch8=prepare]').first().waitFor({ state: 'visible' });
  return { page, errors };
}

async function openProposedBay(page,bay) {
  const row = page.locator('[data-ug-team][data-ug-bay="' + bay + '"]');
  const from = (await row.innerText()).match(/(\d+) 层起/)[1];
  const selector = page.locator('.ug-bay[data-bay="' + bay + '"] select[data-ug-from]');
  if(await selector.inputValue()!==from)await selector.selectOption(from);
  assert.equal(await selector.inputValue(),from);
  await page.locator('[data-ug-slot="' + bay + '.0"]').tap();
  await page.locator('#evt-pick.open').waitFor({state:'visible'});
}

async function runEngine(browser, engine) {
  // An adopted guest may release a reserve or take a later wave's member.
  // Match the proposed floor. A different floor is tested separately.
  for (const opened of [[0], [1], [2], [3], [3,2,1,0]]) {
    const { page, errors } = await setupPage(browser, { isolated: false, bayCount: 4 });
    await page.waitForFunction(() => /已比较好友支援|已合入好友/.test(document.querySelector('[data-ug-unified568]')?.innerText || ''), null, { timeout: 18000 });
    const pre = await page.evaluate(() => {
      const rows = [...document.querySelectorAll('[data-ug-team]')].map(el => ({
        bay: Number(el.dataset.ugBay),
        uids: (el.dataset.ugUids || '').split(',').filter(Boolean),
        text: el.innerText
      }));
      return {
        rows,
        banner: document.querySelector('[data-ug-unified568]')?.innerText || '',
        opens: window.__t568.opens,
        lendWorkers: window.__t568.lendWorkers,
        leaked: window.__t568.leaked
      };
    });
    assert.equal(pre.opens, 0, engine + ' MEM preview uses 0 picker opens');
    assert.equal(pre.leaked, false, engine + ' MEM preview 0 privacy leak');
    assert.equal(pre.rows.length, 4, engine + ' 4 bays previewed');
    const previewGuests = pre.rows.flatMap(r => r.uids).filter(u => u.startsWith('f:'));
    assert.ok(previewGuests.length >= 3, engine + ' preview includes borrowed friends (' + previewGuests.length + ')');
    assert.ok(pre.rows.some(r => r.text.includes('🤝') || r.text.includes('【借】')), engine + ' UI marks borrowed mons');

    if (opened.length === 4) {
      const toggle = page.locator('[data-pcp-ug-toggle]');
      if (await toggle.innerText() === '路线详情') await toggle.tap();
      const detail = page.locator('[data-ug-itinerary]');
      await detail.waitFor({state:'visible'});
      const current = detail.locator('[data-ug-current535]');
      assert.deepEqual(await current.evaluateAll(a=>a.map(e=>Number(e.dataset.ugCurrent535))),pre.rows.map(r=>r.bay));
      assert.doesNotMatch(await detail.innerText(),/查看另外.*种配队|自有队参考|f:f[A-Z]/);
      for (const row of pre.rows) {
        const label = page.locator('.ug-bay[data-bay="'+row.bay+'"] [data-pcp-ug-plan]');
        const text = await label.innerText();
        assert.equal(text.includes('🤝'),row.uids.some(u=>u.startsWith('f:')));
      }
      await toggle.tap();
      assert.deepEqual(await page.locator('[data-ug-team]').evaluateAll(a=>a.map(e=>e.dataset.ugUids)),pre.rows.map(r=>r.uids.join(',')));
    }

    for (const bay of opened) {
      const row = pre.rows.find(r => r.bay === bay);
      await openProposedBay(page,bay);
      await page.waitForFunction(({bay,want}) => {
        const cur = window.real440.Game.S.eventTeams['under:' + bay] || [];
        return cur.length === 3 && cur.every((u,i) => String(u) === String(want[i]));
      }, {bay,want:row.uids}, {timeout:10000});
      const manual = await page.evaluate(b => ({
        lendWorkers: window.__t568.lendWorkers,
        team: window.real440.Game.S.eventTeams['under:' + b].slice()
      }),bay);
      assert.equal(manual.lendWorkers, pre.lendWorkers, engine + ' manual bay reuses the comparison');
      assert.deepEqual(manual.team, row.uids, engine + ' adopted bay ' + bay);
      await page.locator('[data-evt-close]').tap();
      await page.locator('#evt-pick.open').waitFor({ state: 'hidden' });
    }
    if (opened.length === 1 && opened[0] === 1) {
      // The second trio currently takes a later trip's member. Even once
      // that trip is recalculated, the confirmed first wave must stay put.
      const owned = pre.rows.find(r => r.bay === 1).uids.filter(u => !u.startsWith('f:'));
      const overlap = route => route.some(([bay,team]) => bay !== 1 && team.some(u => owned.includes(u)));
      const initial = await page.evaluate(() => __t568.days[0]);
      if (overlap(initial)) {
        await page.waitForFunction(() => __t568.days.length > 1, null, {timeout:20000});
        const revised = await page.evaluate(() => __t568.days.at(-1));
        assert.equal(revised.length,initial.length,'still compute the entire remaining day');
        assert(!overlap(revised),'new reservations cannot be reused in a different bay');
      }
    }

    const t0 = Date.now();
    await page.locator('[data-batch8=prepare]').first().tap();
    await page.locator('[data-batch8=send]').first().waitFor({ state: 'visible', timeout: 20000 });
    const prepMs = Date.now() - t0;
    const post = await page.evaluate(() => ({
      lendWorkers: window.__t568.lendWorkers,
      teams: Object.fromEntries([0, 1, 2, 3].map(b => [b, (window.real440.Game.S.eventTeams['under:' + b] || []).slice()])),
      leaked: window.__t568.leaked
    }));
    assert.equal(post.leaked, false);
    for (const row of pre.rows) assert.deepEqual(post.teams[row.bay], row.uids, engine + ' bay ' + row.bay + ' after ' + opened);
    assert.equal(post.lendWorkers, pre.lendWorkers, 'adopting a preview must not repeat any loan simulations');
    assert.equal(await page.evaluate(() => window.__t568.opens), 4, 'do not reopen the already saved bay');
    const all12 = Object.values(post.teams).flat();
    assert.equal(all12.length, 12);
    assert.equal(new Set(all12).size, 12);
    await page.locator('[data-batch8=send]').first().tap();
    await page.waitForFunction(() => window.real440.Game.S.under.sent === 4, null, { timeout: 15000 });
    const trips = await page.evaluate(() => real440.Game.S.under.slots.filter(Boolean).map(s => [s.bay,s.from||1,s.mons.map(m=>m.uid)]));
    assert.deepEqual(trips, pre.rows.map(r=>[r.bay,+r.text.match(/(\d+) 层起/)[1],r.uids]), 'native trips contain all twelve members and the four confirmed floors');
    assert.deepEqual(errors, []);
    await page.close();
    console.log('PASS', engine, 'MEM 4-bay adoption', opened.join('/'), prepMs + 'ms');
  }

  // Reusing the old simulation is safe ONLY if the proposals are still intact.
  for (const change of ['withdraw-held','changed-held','points-held','taste-held','withdraw-other','change-points','switch','withdraw-reserve-held']) {
    const bay = change === 'withdraw-reserve-held' ? 1 : 0;
    const { page, errors } = await setupPage(browser, { isolated:false, bayCount:4 });
    await page.waitForFunction(() => /已比较好友支援/.test(document.querySelector('[data-ug-unified568]')?.innerText || ''), null, {timeout:18000});
    const before = await page.evaluate(() => ({
      teams: [...document.querySelectorAll('[data-ug-team]')].sort((a,b)=>a.dataset.ugBay-b.dataset.ugBay).map(r=>r.dataset.ugUids.split(',')),
      workers: __t568.lendWorkers
    }));
    await openProposedBay(page,bay);
    await page.waitForFunction(({bay,want})=>JSON.stringify(real440.Game.S.eventTeams['under:'+bay])===JSON.stringify(want),{bay,want:before.teams[bay]});
    await page.locator('[data-evt-close]').tap();
    await page.locator('#evt-pick.open').waitFor({state:'hidden'});
    assert.equal(await page.evaluate(()=>__t568.soloWorkers),0,'adopt the proposed floor without an override');
    const held = before.teams[bay].find(u=>u.startsWith('f:'));
    // Friendship applies to every card from the same trainer.
    const other = before.teams.filter((_,i)=>i!==bay).flat()
      .find(u=>u.startsWith('f:')&&u.split(':')[1]!==held?.split(':')[1]);
    assert(held&&other);
    await page.evaluate(({change,held,other})=>{
      const a=real440,S=a.Game.S,list=a.Cloud.friends.list;
      const [,who,card]=(change.endsWith('held')?held:other).split(':');
      const f=list.find(f=>f.uid===who);
      if(change.startsWith('withdraw'))f.lend=f.lend.filter(x=>x.u!==card);
      if(change==='changed-held')f.lend.find(x=>x.u===card).level--;
      if(change==='taste-held')f.lend.find(x=>x.u===card).taste={h:'spe',up:{atk:25}};
      if(change==='change-points'||change==='points-held')f.pts=0;
      if(change==='switch'){S.trainer.id++;a.Game.save()}
    },{change,held,other});
    if(change==='switch'){
      await page.waitForFunction(()=>!document.querySelector('[data-ug-unified568]')?.innerText?.includes('已比较好友支援'));
      assert.equal(await page.locator('[data-batch8=send]').count(),0);
    }else{
      await page.locator('[data-batch8=prepare]').first().tap();
      if(change.endsWith('held')){
        await page.waitForFunction(()=>/停止|保留|已变化/.test(document.querySelector('[data-pcp-batch8]')?.innerText||''));
        assert.equal(await page.locator('[data-batch8=send]').count(),0);
        assert.equal(await page.evaluate(()=>__t568.opens),1);
        assert.deepEqual(await page.evaluate(b=>real440.Game.S.eventTeams['under:'+b],bay),before.teams[bay]);
      }else{
        await page.locator('[data-batch8=send]').first().waitFor({state:'visible',timeout:20000});
        assert(await page.evaluate(()=>__t568.lendWorkers)>before.workers,'changed loan inputs must be rescored');
        const now=await page.evaluate(()=>Object.values(real440.Game.S.eventTeams).flat());
        assert.equal(now.length,12);
        assert.equal(new Set(now).size,12);
        if(change==='withdraw-other')assert(!now.includes(other));
      }
    }
    assert.equal(await page.evaluate(()=>real440.Game.S.under.sent),0);
    assert.deepEqual(errors,[]);
    await page.close();
    console.log('PASS',engine,'adoption guard',change);
  }

  // 1b. Clean MEM 4-bay: preview -> direct prepare with ZERO extra lendWorkers (100% memo507 hit!)
  {
    const { page, errors } = await setupPage(browser, { isolated: false, bayCount: 4 });
    await page.waitForFunction(() => /已比较好友支援|已合入好友/.test(document.querySelector('[data-ug-unified568]')?.innerText || ''), null, { timeout: 18000 });
    const pre = await page.evaluate(() => ({
      rows: [...document.querySelectorAll('[data-ug-team]')].map(el => ({
        bay: Number(el.dataset.ugBay),
        uids: (el.dataset.ugUids || '').split(',').filter(Boolean)
      })),
      lendWorkers: window.__t568.lendWorkers
    }));
    const t0 = Date.now();
    await page.locator('[data-batch8=prepare]').first().tap();
    await page.locator('[data-batch8=send]').first().waitFor({ state: 'visible', timeout: 20000 });
    const prepMs = Date.now() - t0;
    const post = await page.evaluate(() => ({
      lendWorkers: window.__t568.lendWorkers,
      teams: Object.fromEntries([0, 1, 2, 3].map(b => [b, (window.real440.Game.S.eventTeams['under:' + b] || []).slice()]))
    }));
    assert.equal(post.lendWorkers, pre.lendWorkers, engine + ' direct prepare gets 100% memo507 hit (0 extra workers)');
    for (const r of pre.rows) {
      assert.deepEqual(post.teams[r.bay], r.uids, engine + ' direct bay ' + r.bay + ' recommended === dispatched');
    }
    assert.deepEqual(errors, []);
    await page.close();
    console.log('PASS', engine, 'MEM 4-bay direct prepare 0-worker memo507 hit', prepMs + 'ms');
  }

  // 2. Single-bay floor override (solve161) does NOT steal mons planned for other idle bays!
  {
    const { page, errors } = await setupPage(browser, { isolated: true, bayCount: 4 });
    const origPlans = await page.evaluate(() =>
      Object.fromEntries([...document.querySelectorAll('[data-ug-team]')].map(el => [Number(el.dataset.ugBay), (el.dataset.ugUids || '').split(',')]))
    );
    const otherMons = new Set([...origPlans[0], ...origPlans[2], ...origPlans[3]]);
    assert.equal(otherMons.size, 9);
    // Change bay 1 starting floor to force solve161 recomputation + friendLane472 auto-fill
    await page.locator('.ug-bay[data-bay="1"] select[data-ug-from]').selectOption('50');
    await page.locator('[data-ug-slot="1.0"]').tap();
    await page.locator('#evt-pick.open').waitFor({ state: 'visible' });
    await page.waitForFunction(() => window.__t568.soloWorkers >= 1 && (window.real440.Game.S.eventTeams['under:1'] || []).length === 3, null, { timeout: 15000 });
    const picked = await page.evaluate(() => ({
      bay1: (window.real440.Game.S.eventTeams['under:1'] || []).slice(),
      soloWorkers: window.__t568.soloWorkers
    }));
    assert.ok(picked.soloWorkers >= 1, engine + ' solve161 ran on floor override');
    assert.equal(picked.bay1.filter(u => otherMons.has(u)).length, 0, engine + ' solve161+friendLane472 never steals mons planned for other idle bays');
    await page.locator('[data-evt-close]').tap();
    await page.locator('#evt-pick.open').waitFor({ state: 'hidden' });
    // Clear bay 1 & restore floor 1 to verify ISO hint -> prepare -> cancel sync cleanly
    await page.evaluate(() => {
      window.real440.Game.S.eventTeams['under:1'] = [];
      window.real440.Game.save();
      window.real440.Screens.underground.render();
    });
    await page.locator('.ug-bay[data-bay="1"] select[data-ug-from]').selectOption('1');
    await page.waitForFunction(() => /好友列表未加载完成/.test(document.querySelector('[data-ug-unified568]')?.innerText || ''), null, { timeout: 12500 });
    await page.locator('[data-batch8=prepare]').first().tap();
    await page.locator('[data-batch8=send]').first().waitFor({ state: 'visible', timeout: 20000 });
    const dispatched = await page.evaluate(() =>
      Object.fromEntries([0, 1, 2, 3].map(b => [b, (window.real440.Game.S.eventTeams['under:' + b] || []).slice()]))
    );
    await page.locator('[data-batch8=cancel]').first().tap();
    await page.locator('[data-ug-saved689]').waitFor({state:'visible',timeout:8000});
    assert.match(await page.locator('[data-ug-saved689]').innerText(), /尚未派出/);
    assert.doesNotMatch(await page.locator('[data-ug-teams]').innerText(), /收益|已比较|图鉴|预计/);
    const syncedIso = await page.evaluate(() =>
      Object.fromEntries([...document.querySelectorAll('[data-ug-team]')].map(el => [Number(el.dataset.ugBay), (el.dataset.ugUids || '').split(',')]))
    );
    for (let b = 0; b < 4; b++) {
      assert.deepEqual(syncedIso[b], dispatched[b], engine + ' ISO bay ' + b + ' synced after batch');
    }
    assert.equal(await page.evaluate(()=>window.real440.Game.S.under.sent),0);
    const dir = path.join(ROOT,'dist','ug689');
    fs.mkdirSync(dir,{recursive:true});
    for (const [width,height] of [[390,844],[820,1180],[1280,800]]) {
      await page.setViewportSize({width,height});
      const list = page.locator('[data-ug-teams]');
      await list.evaluate(el=>el.scrollIntoView({block:'center'}));
      assert.deepEqual(await list.evaluate(el=>[el,...el.querySelectorAll('*')].filter(x=>x.clientWidth&&x.scrollWidth>x.clientWidth+1).map(x=>x.tagName)),[]);
      assert.equal(await list.locator('[data-ug-team]').count(),4);
      await page.screenshot({path:path.join(dir,'cancelled-'+engine+'-'+width+'.png')});
    }
    await page.evaluate(()=>{
      const a=window.real440;
      a.Game.S.eventTeams['under:1']=[];
      a.Game.save(); a.Screens.underground.render();
    });
    await page.locator('[data-ug-saved689]').waitFor({state:'detached'});
    assert.deepEqual(errors, []);
    await page.close();
    console.log('PASS', engine, 'ISO hint + post-batch sync + solve161 floor override');
  }

  // 3. MEM 1-bay unified preview + turbo dispatch (0 extra workers)
  {
    const { page, errors } = await setupPage(browser, { isolated: false, bayCount: 1 });
    await page.waitForFunction(() => /已比较好友支援|已合入好友/.test(document.querySelector('[data-ug-unified568]')?.innerText || ''), null, { timeout: 15000 });
    const pre = await page.evaluate(() => ({
      uids: (document.querySelector('[data-ug-team]')?.dataset.ugUids || '').split(','),
      lendWorkers: window.__t568.lendWorkers,
      opens: window.__t568.opens
    }));
    assert.equal(pre.opens, 0);
    assert.ok(pre.uids.some(u => u.startsWith('f:')), engine + ' 1-bay preview borrows friend');
    const t0 = Date.now();
    await page.locator('[data-batch8=prepare]').first().tap();
    await page.locator('[data-batch8=send]').first().waitFor({ state: 'visible', timeout: 15000 });
    const prepMs = Date.now() - t0;
    const post = await page.evaluate(() => ({
      team: window.real440.Game.S.eventTeams['under:0'] || [],
      lendWorkers: window.__t568.lendWorkers,
      opens: window.__t568.opens
    }));
    assert.deepEqual(post.team, pre.uids, engine + ' 1-bay recommended === dispatched');
    assert.equal(post.lendWorkers, pre.lendWorkers, engine + ' 1-bay 0 extra worker compute');
    assert.equal(post.opens, 1, engine + ' 1-bay opens exactly once');
    assert.deepEqual(errors, []);
    await page.close();
    console.log('PASS', engine, 'MEM 1-bay unified === dispatched (1 open, 0 extra workers)', prepMs + 'ms');
  }

  // 4. Friend withdrawal between preview and prepare: batchTurbo566 recomputes safely without withdrawn friend!
  {
    const { page, errors } = await setupPage(browser, { isolated: false, bayCount: 4 });
    await page.waitForFunction(() => /已比较好友支援|已合入好友/.test(document.querySelector('[data-ug-unified568]')?.innerText || ''), null, { timeout: 18000 });
    await page.evaluate(() => { window.real440.Cloud.friends.list[0].lend = []; });
    await page.locator('[data-batch8=prepare]').first().tap();
    await page.locator('[data-batch8=send]').first().waitFor({ state: 'visible', timeout: 20000 });
    const teams = await page.evaluate(() =>
      Object.values(window.real440.Game.S.eventTeams).flat()
    );
    assert.ok(!teams.some(u => String(u).startsWith('f:fA:')), engine + ' withdrawn friend never dispatched');
    assert.equal(teams.length, 12);
    assert.deepEqual(errors, []);
    await page.close();
    console.log('PASS', engine, 'MEM withdrawal between preview & prepare handled safely');
  }
}

(async () => {
  const pw = require(process.env.PCP_PLAYWRIGHT || 'playwright');
  const selected = process.argv[2] || process.env.ENGINE407;
  const engines = selected ? [selected] : ['chromium', 'firefox'];
  for (const engine of engines) {
    const browser = await pw[engine].launch({ headless: true });
    try { await runEngine(browser, engine); } finally { await browser.close(); }
  }
})().catch(e => { console.error(e); process.exitCode = 1; });
