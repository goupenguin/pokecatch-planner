'use strict';
// Real-browser regression tests for VX632 team-switch fixes:
// 1. Exact 5660.jpg repro: hidden #evt-seg retaining stale data-tab="pc"/"lend" .on + .evt-gone away slot
// 2. Underground Carnet (data-tab="log") switching to pc and restoring log
// 3. Mobile .evt-pick scroll container + >25ms async VGrid render + Mega base dex search (71301 -> 130)
// 4. Main-party #pc-fav.on clearing + document scrollingElement VGrid scan
// 5. planEventOps borrowing-only protection + runEvent legal in-place replacement vs foreign interference
const fs = require('node:fs');
const assert = require('node:assert/strict');
const play = require(process.env.PCP_PLAYWRIGHT || 'playwright');

const game = fs.readFileSync('chrome/game.js', 'utf8');
const core = fs.readFileSync('chrome/core.js', 'utf8');
function section(a, b, src = game) {
  const start = src.indexOf(a), end = src.indexOf(b, start + 1);
  assert(start >= 0 && end > start, 'missing section: ' + a);
  return src.slice(start, end);
}

// Static guard: no unguarded '#evt-seg ' query without :not([hidden]) in runtime JS
const staleSeg = game.split('\n').map((l, i) => [i + 1, l]).filter(([, l]) =>
  /#evt-seg\s+\[data-tab/.test(l)
);
assert.deepEqual(staleSeg, [], 'found unguarded #evt-seg selector: ' + JSON.stringify(staleSeg));

const api = [
  section('function owner179(', 'function eligible179('),
  section('function syncedEventSlots560(', 'function ugLendOffers440(', core),
  section('function friendTab472(', 'function clearPickerFilters560('),
  section('const busyCell620=', 'function friendCard472('),
  section('function friendSlots472(', 'function cloudFriendTier555('),
  section('function slotUid620(', 'let fullSaveRaw566='),
  section('async function setTeamDrag(', 'async function runSetTeam('),
  section('async function doSetEventTeam(', 'async function doSetTeam(')
].join('\n');

async function exercise() {
  const $ = s => document.querySelector(s);
  const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const expect = (v, msg) => { if (!v) throw Error(msg); };
  const engine = PCTeamSwitch630;

  document.body.innerHTML =
    '<style>' +
    'body{margin:0}' +
    '.evt-pick{max-height:360px;overflow:auto}' +
    '.slot,.pc-cell{display:inline-block;width:44px;height:44px;box-sizing:border-box}' +
    '#evt-pc,#evt-lend{overflow:visible}' +
    '</style>' +
    '<div id="evt-pick" class="open"><div class="evt-pick">' +
      '<div id="evt-pick-head"><span class="evt-legends"><b>传说</b><span>0/1</span></span></div>' +
      '<div id="evt-team"></div>' +
      '<div id="evt-seg" hidden><div class="seg"><button data-tab="pc" class="on">我的电脑</button><button data-tab="lend">好友</button><button data-tab="log">记录</button></div></div>' +
      '<input id="evt-search">' +
      '<button id="evt-shiny"></button>' +
      '<div id="evt-active" hidden></div>' +
      '<div id="evt-pc"></div><div id="evt-lend" hidden></div><div id="evt-log" hidden></div>' +
      '<div id="evt-foot"></div><button data-evt-close></button>' +
    '</div></div>' +
    '<div id="screen-team" class="active"><div id="team-slots"></div><input id="pc-search"><button id="pc-shiny"></button><button id="pc-fav" class="on"></button><div id="pc-active" hidden></div><div id="pc-grid"></div></div>';

  const picker = $('#evt-pick'), dialog = $('.evt-pick'), seg = $('#evt-seg');
  const pc = $('#evt-pc'), lend = $('#evt-lend'), log = $('#evt-log'), input = $('#evt-search');
  const noop = () => {};

  const roster = [
    { uid: 'hoopa', id: 72001, shiny: true, name: '解放胡帕', base: 720 },
    { uid: 'mgyara', id: 71301, shiny: true, name: '超级暴鲤龙', base: 130 },
    { uid: 'wkyurem', id: 64602, shiny: true, name: '焰白酋雷姆', base: 646 },
    { uid: 'skuntank', id: 435, shiny: true, name: '坦克臭鼬', base: 435 },
    { uid: 'krook', id: 553, shiny: true, name: '流氓鳄', base: 553 },
    { uid: 'hydrei', id: 635, shiny: true, name: '三首恶龙', base: 635 },
    { uid: 'awayTtar', id: 72481, shiny: true, name: '超级班基拉斯', base: 248 },
    { uid: 'extraA', id: 25, shiny: false, name: '皮卡丘', base: 25 },
    { uid: 'extraB', id: 131, shiny: false, name: '拉普拉斯', base: 131 }
  ];
  const byUid = new Map(roster.map(m => [m.uid, m]));
  const source = {
    mons: roster.map(m => ({ uid: m.uid, id: m.id, shiny: m.shiny })),
    pension: { mons: [{ mon: { uid: 'awayTtar' } }] },
    eventTeams: {}
  };

  Object.assign(window, {
    conflict103: () => false,
    observe588: (Type, fn) => new Type(fn),
    readFullSaveForTeam: () => source,
    offerSave: noop,
    swallow588: (_, e) => { throw e; },
    rawSave: () => null,
    undergroundSnap106: s => s,
    DATA_RESOLVED566: new Map([['species', { sp: Object.fromEntries(roster.map(m => [m.id, { n: m.name, b: m.base }])) }]]),
    loadDataOnce: async () => ({ sp: Object.fromEntries(roster.map(m => [m.id, { n: m.name, b: m.base }])) }),
    saveSnapshot: { mons: roster.map(m => ({ u: m.uid, w: m.uid === 'awayTtar' ? 'pen' : 'box' })) },
    openEventPicker: async () => picker,
    friendCard472: t => t && { u: t.dataset.uid, tier: 1 },
    sameFriend472: (a, b) => a.u === b?.u,
    PCP: {
      syncedEventSlots560,
      slim: s => s,
      ugRoster: () => ({ canPick: () => true, reason: () => false, valid: () => true }),
      ugResolveSlots: () => ({ active: new Set() }),
      inputHash: u => u,
      ugLendSave440: () => ({ copies: {} })
    },
    PCC: {
      isZoneBoss671: window.PCC.isZoneBoss671, bossRegion670: window.PCC.bossRegion670,
      BOSSRULE: { elite: 'elite', ug: 'ug', plain: 'plain' },
      teamLegal: ms => new Set(ms.map(m => m.u)).size === ms.length
    }
  });

  // Tab click handler matching official EventTeam.F / Tt
  let curTab = 'pc';
  for (const btn of seg.querySelectorAll('[data-tab]')) {
    btn.onclick = () => {
      curTab = btn.dataset.tab;
      for (const b of seg.querySelectorAll('[data-tab]')) b.classList.toggle('on', b === btn);
      pc.hidden = curTab !== 'pc';
      lend.hidden = curTab !== 'lend';
      log.hidden = curTab !== 'log';
    };
  }

  let team = [], size = 6, key = 'zone:386', away = true, active = null, replaceMega = false;
  const renderSlots = () => {
    $('#evt-team').innerHTML = Array.from({ length: size }, (_, i) => {
      if (team[i]) return '<span class="slot filled" data-uid="' + team[i] + '"></span>';
      if (away && i === team.length) return '<span class="slot empty evt-gone" data-slot="' + i + '"></span>';
      return '<span class="slot empty" data-slot="' + i + '">+</span>';
    }).join('');
  };
  const renderPc = () => {
    const q = input.value.trim();
    const list = roster.filter(m => m.uid !== 'awayTtar' && !team.includes(m.uid) &&
      (!q || String(m.base) === q || m.name.includes(q)));
    pc.innerHTML = list.map(m => '<span class="pc-cell" data-uid="' + m.uid + '"></span>').join('');
  };
  input.oninput = () => renderPc();

  document.addEventListener('pointerdown', e => {
    if (e.button || !e.target.matches('.pc-cell,.filled')) return;
    active = { id: e.pointerId, uid: e.target.dataset.uid, x: e.clientX, y: e.clientY, moved: false };
  });
  document.addEventListener('pointermove', e => {
    if (!active || active.id !== e.pointerId) return;
    if (Math.hypot(e.clientX - active.x, e.clientY - active.y) >= 6) active.moved = true;
  });
  function finish(e) {
    if (!active || active.id !== e.pointerId) return;
    const { uid, moved } = active;
    const tap = !moved || Math.hypot(e.clientX - active.x, e.clientY - active.y) < 16;
    active = null;
    const at = team.indexOf(uid);
    if (!tap) {
      // Native EventTeam inserts an existing member and replaces an outgoing one.
      const to = [...$('#evt-team').children].findIndex(el => {
        const r = el.getBoundingClientRect();
        return e.clientX >= r.left && e.clientX < r.right && e.clientY >= r.top && e.clientY < r.bottom;
      });
      if (to < 0) return;
      if (at >= 0) {
        team.splice(at, 1);
        team.splice(to, 0, uid);
      } else if (to < team.length) team[to] = uid;
      else if (team.length < size) team.push(uid);
    } else if (at >= 0) {
      team.splice(at, 1);
    } else if (replaceMega && uid === 'mgyara' && team.includes('extraA')) {
      // Simulate official pe() evicting a conflicting Mega/twin in place
      team[team.indexOf('extraA')] = uid;
    } else if (team.length < size) {
      team.push(uid);
    }
    source.eventTeams[key] = team.slice();
    renderSlots();
    renderPc();
  }
  document.addEventListener('pointerup', finish);
  document.addEventListener('pointercancel', finish);

  // --- Scenario 1A: Exact 5660.jpg repro (hidden #evt-seg with stale data-tab="pc" .on) ---
  const target6 = ['hoopa', 'mgyara', 'wkyurem', 'skuntank', 'krook', 'hydrei'];
  team = ['hoopa'];
  source.eventTeams[key] = team.slice();
  seg.hidden = true;
  seg.querySelector('[data-tab="pc"]').classList.add('on');
  seg.querySelector('[data-tab="lend"]').classList.remove('on');
  pc.hidden = false; lend.hidden = true; log.hidden = true;
  renderSlots(); renderPc();
  const r1a = await doSetEventTeam(key, 6, target6, target6.map(u => byUid.get(u).id), target6.map(u => byUid.get(u).name), noop, { picker, check: noop });
  expect(r1a.ok && eq(team, target6), 'Scenario 1A failed: ' + JSON.stringify({ r1a, team }));

  // --- Scenario 1B: Hidden #evt-seg with stale data-tab="lend" .on ---
  team = ['hoopa'];
  source.eventTeams[key] = team.slice();
  seg.hidden = true;
  seg.querySelector('[data-tab="pc"]').classList.remove('on');
  seg.querySelector('[data-tab="lend"]').classList.add('on');
  pc.hidden = false; lend.hidden = true; log.hidden = true;
  renderSlots(); renderPc();
  const r1b = await doSetEventTeam(key, 6, target6, target6.map(u => byUid.get(u).id), target6.map(u => byUid.get(u).name), noop, { picker, check: noop });
  expect(r1b.ok && eq(team, target6), 'Scenario 1B failed: ' + JSON.stringify({ r1b, team }));

  // --- Scenario 2: Underground Carnet (data-tab="log") active -> switch to pc -> restore log ---
  key = 'under:0'; size = 3; away = false;
  const target3 = ['mgyara', 'wkyurem', 'hydrei'];
  team = ['hoopa'];
  source.eventTeams[key] = team.slice();
  seg.hidden = false;
  seg.querySelector('[data-tab="log"]').click();
  expect(pc.hidden && !log.hidden, 'log tab should start active');
  renderSlots(); renderPc();
  const r2 = await doSetEventTeam(key, 3, target3, target3.map(u => byUid.get(u).id), target3.map(u => byUid.get(u).name), noop, { picker, check: noop });
  expect(r2.ok && eq(team, target3), 'Scenario 2 team failed: ' + JSON.stringify({ r2, team }));
  expect(!log.hidden && pc.hidden && seg.querySelector('[data-tab="log"].on'), 'Scenario 2 did not restore log tab');

  // --- Scenario 3: Mobile .evt-pick scroll container + >25ms async VGrid render + Mega base dex search ---
  seg.querySelector('[data-tab="pc"]').click();
  input.oninput = null;
  let delayedTimer = null;
  pc.innerHTML = '<div style="height:1800px"></div>';
  dialog.scrollTop = 0;
  const onDialogScroll = () => {
    clearTimeout(delayedTimer);
    delayedTimer = setTimeout(() => {
      if (dialog.scrollTop >= 450 && dialog.scrollTop <= 900 && input.value === '130') {
        pc.innerHTML = '<div style="height:500px"></div><span class="pc-cell" data-uid="mgyara"></span><div style="height:1200px"></div>';
      }
    }, 30);
  };
  dialog.addEventListener('scroll', onDialogScroll);
  const foundMobile = await engine.findCell({
    host: picker, grid: pc, input, uid: 'mgyara', id: 71301, name: '超级暴鲤龙',
    base: async () => 130, check: noop
  });
  dialog.removeEventListener('scroll', onDialogScroll);
  expect(foundMobile?.dataset.uid === 'mgyara', 'Scenario 3 mobile .evt-pick VGrid scan failed');

  // --- Scenario 4: Main-party #pc-fav.on clearing + scrollingElement scan ---
  const pcGrid = $('#pc-grid'), favBtn = $('#pc-fav'), pcSearch = $('#pc-search');
  let favOn = true;
  favBtn.onclick = () => { favOn = !favOn; favBtn.classList.toggle('on', favOn); };
  pcGrid.innerHTML = '<div style="height:2200px"></div>';
  const onWinScroll = () => {
    if (!favOn && scrollY >= 300) {
      pcGrid.innerHTML = '<div style="height:350px"></div><span class="pc-cell" data-uid="krook"></span><div style="height:1800px"></div>';
    }
  };
  window.addEventListener('scroll', onWinScroll);
  const foundMain = await engine.findCell({
    host: $('#screen-team'), grid: pcGrid, input: pcSearch, uid: 'krook', id: 553, name: '流氓鳄', check: noop
  });
  window.removeEventListener('scroll', onWinScroll);
  expect(!favOn && foundMain?.dataset.uid === 'krook', 'Scenario 4 #pc-fav + window scroll failed');

  // --- Scenario 5A: Preserve both the loan and out-of-order owned members ---
  const ops = engine.planEventOps(
    ['f:1:a', 'ownB', 'ownA'],
    ['ownA', 'ownB', 'f:1:a'],
    new Map([['f:1:a', { borrowed: true }], ['ownA', {}], ['ownB', {}]]),
    'ug'
  );
  expect(ops.length === 1 && ops[0].type === 'move' && ops[0].expected.includes('f:1:a') && ops[0].expected.includes('ownB'),
    'Scenario 5A should reorder without removing wanted cards: ' + JSON.stringify(ops));

  // --- Scenario 5B: runEvent accepts legal in-place replacement (e.g. Mega cap) and rejects foreign UID ---
  key = 'zone:386'; size = 6; away = false; replaceMega = true;
  input.oninput = () => renderPc();
  input.value = '';
  team = ['hoopa', 'extraA'];
  renderSlots(); renderPc();
  await engine.runEvent({
    picker,
    read: () => [...$('#evt-team').children].map(s => s.dataset.uid || ''),
    slots: () => [...$('#evt-team').children],
    target: ['hoopa', 'mgyara'],
    members: new Map(roster.map(m => [m.uid, { u: m.uid, i: m.id }])),
    check: noop,
    progress: noop,
    locate: async uid => pc.querySelector('.pc-cell[data-uid="' + uid + '"]'),
    drag: async () => false
  });
  expect(eq(team, ['hoopa', 'mgyara']), 'Scenario 5B legal in-place replacement failed: ' + JSON.stringify(team));

  // Foreign interference must still abort!
  replaceMega = false;
  team = ['hoopa'];
  renderSlots(); renderPc();
  let aborted = false;
  try {
    await engine.runEvent({
      picker,
      read: () => [...$('#evt-team').children].map(s => s.dataset.uid || ''),
      slots: () => [...$('#evt-team').children],
      target: ['hoopa', 'mgyara'],
      members: new Map(roster.map(m => [m.uid, { u: m.uid, i: m.id }])),
      check: noop,
      progress: noop,
      locate: async uid => {
        const el = pc.querySelector('.pc-cell[data-uid="' + uid + '"]');
        return el;
      },
      drag: async () => false,
      settle: async () => { team.push('extraB'); renderSlots(); }
    });
  } catch (err) {
    aborted = /变/.test(err.message);
  }
  expect(aborted, 'Scenario 5B foreign interference did not abort');

  return { ok: true };
}

(async () => {
  for (const name of ['chromium', 'firefox']) {
    const browser = await play[name].launch();
    try {
      for (const viewport of [{ width: 390, height: 844 }, { width: 1280, height: 800 }]) {
        const page = await browser.newPage({ viewport });
        const errors = [];
        page.on('pageerror', e => errors.push(String(e)));
        for (const file of ['core', 'calc', 'team-switch630']) await page.addScriptTag({ path: 'chrome/' + file + '.js' });
        await page.addScriptTag({ content: api });
        const res = await page.evaluate(exercise);
        assert.deepEqual(errors, []);
        assert.equal(res.ok, true);
        console.log('PASS VX632', name, viewport.width + 'x' + viewport.height);
        await page.close();
      }
    } finally {
      await browser.close();
    }
  }
})().catch(e => { console.error(e); process.exitCode = 1; });
