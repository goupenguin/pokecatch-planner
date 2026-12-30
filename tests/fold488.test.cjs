// Synthetic snapshots. Replay the planner offline, optionally checking the public game file.
const assert = require("node:assert/strict");
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.resolve(__dirname, '..');
const read = f => fs.readFileSync(path.join(root,"chrome",f+".js"),"utf8").replace(/\r\n/g,"\n");
const app=read("app"),core=read("core"),game=read("game");
new vm.Script(app, { filename: "chrome/app.js" });

function part(a, b, s = app) {
  const i = s.indexOf(a), j = s.indexOf(b, i);
  assert(i >= 0 && j > i, 'missing slice: ' + a);
  return s.slice(i, j);
}

// 1. Public bundle six-riddle check (from fold482.test.cjs)
const doors=[['regirock',377],['registeel',379],['regice',378],['regigigas',486],['keldeo',647],['landorus',645]];
if (fs.existsSync(path.join(root,'dist/public478-app.js'))) {
  const official = fs.readFileSync(path.join(root, 'dist/public478-app.js'), 'utf8').replace(/\r\n/g, '\n');
  const defs = part('Xe={regirock:', '},da=ha=>', official).slice(4);
  const actual = [...defs.matchAll(/(\w+):\{place:[^{}]*?legend:(\d+)/g)].map(m => [m[1], +m[2]]);
  assert.deepEqual(actual,doors);
  assert.match(official, /ua\.doors\(\)\[Ke\.key\]=!0/);
  assert.match(official, /l==="pass"\?\(b\.pending=null,Ns\(\),\[\{type:"riddlePass"/);
}

let clockNow = Date.parse('2026-12-24T12:00:00Z');
const FakeDate = class extends Date {
  constructor(...args) {
    super(...(args.length ? args : [clockNow]));
  }
  static now() { return clockNow; }
};

const c = {
  DEXF: 'both',
  dexPriority: false,
  console,
  esc: String,
  esc0: String,
  nm: id => 'P' + id,
  sprImg: () => '',
  wildName: String,
  meter: () => '',
  ugSource301: () => null,
  ugPool301: () => null,
  D: { wild: { ch: [{ i: 2, label: 'Ch2', routes: [] }] }, guides: { legends: {}, megaRaids: [], bloc: { bosses: [] } }, evo: {} },
  BJ: String,
  ugView: () => ({ current: true, runs: 0 }),
  Date: FakeDate,
};
for (const key of ['species', 'mega', 'obtainable']) {
  c.D[key] = JSON.parse(fs.readFileSync(path.join(root,'chrome/data/'+key+'.json'),'utf8'));
}
c.self = c;
c.window = c;
c.parent = c;
c.globalThis = c;
vm.runInNewContext(core, c);
const P = c.PCP;
const day = P.ugDate(clockNow);
const nextDayNow = clockNow + 86400000;

assert.notEqual(P.ugDate(nextDayNow), day);

vm.runInNewContext([
  part('const collectionCache=', 'function goalsCard('),
  part('function dailyDone441(', 'function todoCard('),
  part('let counts163;', 'function homeQuick105('),
  part('let formIndex441', "document.addEventListener('click',e=>{\n  const b=e.target.closest?.('[data-form-how]')"),
  part('const GROUPS=[', "document.addEventListener('click',e=>{"),
  part('function casino2111()', 'function targetIndex218('),
  'this.groups=GROUPS;',
  part('function route106(', 'function guardCard106('),
  part('function homeQuick105(', '// A burst of state'),
  part('function home(){', 'function moreHome300('),
].join('\n'), c);

// Six riddles regression (fold482)
const solved = Object.fromEntries(doors.map(([k]) => [k, 1]));
function renderDoors(zoneDoors) {
  c.SNAP = P.slim({ adv: { chapter: 2 }, mons: [], dexCaught: doors.map(x => x[1]), zoneDoors });
  return c.collectionChecklist();
}
assert.match(renderDoors(solved), /石门解谜 · 6/);
assert.doesNotMatch(renderDoors(solved), /data-door="/);
for (const [key, id] of doors) {
  const partial = { ...solved };
  delete partial[key];
  for (const flags of [partial, { ...partial, [key]: false }, { ...partial, [key]: 'true' }]) {
    const html = renderDoors(flags);
    assert.match(html, /石门解谜 · 还差 1 项/);
    assert.deepEqual([...html.matchAll(/data-door="(\d+)"/g)].map(m => +m[1]), [id]);
  }
  assert.doesNotMatch(renderDoors({ ...partial, [key]: true }), /data-door="/);
}
assert.match(renderDoors({}), /还差 6 项/);
assert.match(renderDoors(undefined), /石门解谜 · 待同步/);
console.log('PASS six public riddles regression');

// 2. Daily completion fold/reopen (under, bloc, candy, raids) — fold482 + new rewards/reroll/account/day
const s = c.SNAP = {
  ...c.SNAP,
  seed: { id: 101, since: 11 },
  story: { chapter: 2, unlocked: 101, badges: ['Maître Hoenn'] },
  under: { day, extra: 0, sent: 8 },
  bloc: { played: day, runs: 2 },
  candy: { played: day, runs: 2 },
  eggs: [{}],
};
const done = (t = clockNow) => c.dailyDone441(t);
const active = (tab, t = clockNow) => P.dailyTiles(c.SNAP, t).some(x => x.tab === tab);

assert.match(done(), /今日 3 项/);
assert.equal(done(nextDayNow), '');
for (const k of ['bloc', 'candy', 'ug']) {
  assert(!active(k));
  assert(active(k, nextDayNow));
  const obj = k === 'ug' ? s.under : s[k], field = k === 'ug' ? 'sent' : 'runs';
  obj[field]--;
  assert(!done().includes('data-t="' + k + '"'));
  assert(active(k));
  obj[field]++;
  if (k !== 'ug') {
    obj.run = {};
    assert(!done().includes('data-t="' + k + '"'));
    assert(active(k));
    delete obj.run;
  }
}
s.under.extra = 1;
assert(active('ug')); assert.doesNotMatch(done(), /地下派遣/);
s.under.extra = 0;
s.candy.last = { day, at: clockNow - 100 };
s.program8 = { day, candyReset: clockNow };
assert(active('candy')); assert.doesNotMatch(done(), /糖果工厂/);
delete s.program8;
s.under.slots = [{ end: clockNow - 1 }];
assert(active('ug')); assert.match(done(), /地下派遣/);
delete s.under.slots;

// Raid regions exhausted -> folded in dailyDone441; reopen on pop / new badge / reroll / day rollover / account switch
s.story.badges.push('Maître');
s.raidDaily = { day, open: true, done: ['kanto', 'hoenn'] };
assert(!active('raids'));
{
  assert.match(done(), /今日 4 项/);
  assert.match(done(), /data-t="raids"/);
  assert.match(done(), /异色团战 · 2 区/);
}

// Reopen on partial done
s.raidDaily.done.pop();
assert(active('raids'));
assert(!done().includes('data-t="raids"'));

// Re-complete then unlock a NEW region badge (新奖励 / 新地区解锁) -> must reopen
s.raidDaily.done.push('hoenn');
assert(done().includes('data-t="raids"'));
s.story.badges.push('Maître Sinnoh');
assert(active('raids'));
assert(!done().includes('data-t="raids"'));
s.story.badges.pop();

// Re-complete then reroll/draw to an undone region -> must reopen
s.raidDaily.reroll = { day, from: 'kanto', to: 'sinnoh' };
assert(!done().includes('data-t="raids"'));
s.raidDaily.reroll = { day, from: 'kanto', to: '' };
assert(done().includes('data-t="raids"'));
delete s.raidDaily.reroll;
s.raidDaily.draw = { day, reg: 'sinnoh', regs: ['kanto', 'hoenn', 'sinnoh'] };
assert(!done().includes('data-t="raids"'));
s.raidDaily.draw = { day, reg: 'hoenn', regs: ['kanto', 'hoenn'] };
assert(done().includes('data-t="raids"'));
s.raidDaily.done=['hoenn'];
assert(!active('raids'), 'only the drawn region is required');
assert.match(done(),/异色团战 · 1 区/);
s.raidDaily.reroll={day,from:'hoenn',to:'kanto'};
assert(active('raids'), 'reroll reopens only the new region');
assert(!done().includes('data-t="raids"'));
s.raidDaily.done=['kanto'];
assert(!active('raids'));
assert.match(done(),/异色团战 · 1 区/);
s.raidDaily.reroll={day,from:'kalos',to:'kanto'};
assert(active('raids'), 'unrelated stale reroll must not override the confirmed draw');
s.raidDaily.done=['hoenn'];
assert(!active('raids'));
delete s.raidDaily.reroll;
s.raidDaily.done=['kanto','hoenn'];
s.raidDaily.draw={day,reg:'unknown'};
assert(active('raids'), 'malformed draw is not proof of completion');
delete s.raidDaily.draw;

// Day rollover -> must reopen
assert.equal(done(nextDayNow), '');
assert(active('raids', nextDayNow));

// IgnoreLock open:true with NO badges -> must NOT falsely fold
const savedBadges = s.story.badges.slice();
s.story.badges = [];
assert(active('raids'));
assert(!done().includes('data-t="raids"'));

// Duplicate/malformed done entries -> must NOT falsely fold
s.story.badges = savedBadges;
s.raidDaily.done = ['kanto', 'kanto', null, 42];
assert(active('raids'));
assert(!done().includes('data-t="raids"'));

// Account switch (换号): Account A all done -> Account B partial -> Account A restored
s.raidDaily.done = ['kanto', 'hoenn'];
assert(done().includes('data-t="raids"'));
const snapB = {
  ...s,
  seed: { id: 202, since: 22 },
  story: { chapter: 2, unlocked: 101, badges: ['Maître', 'Maître Hoenn'] },
  raidDaily: { day, open: true, done: ['kanto'] },
};
c.SNAP = snapB;
assert(active('raids'));
assert(!done().includes('data-t="raids"'));
c.SNAP = s;
assert(done().includes('data-t="raids"'));
s.story.badges.pop();
delete s.raidDaily;
console.log('PASS dailyDone441 raid fold/reopen, new region, reroll, day rollover, account switch');

// 3. Home duplicate jump links check (Checklist 24/67)
const tabs = c.groups.flatMap(g => g[2]);
assert.equal(tabs.length, new Set(tabs).size);
// Casino is reached through search and the home idle card.
assert.match(part('function findTask218(', 'function anchor218('), /'游戏城','casino','老虎机 弹珠机 推币机 复投'/);
assert.match(part('function pcpJumpTo(', 'function finishJump('), /'casino'/);
assert.match(c.casino2111(), /data-game2111/);
assert.match(c.casino2111(), /老虎机/);

const agenda = { wild: {}, guard: { held: [] }, candy: { left: 1 }, actions: [{ kind: 'factory', tab: 'candy' }] };
Object.assign(c, {
  dayAgenda123: () => agenda,
  saveAge435: () => 0,
  staticCards163: () => ({ todo: '', team: '', goals: '' }),
  WQUEUE: null,
  WLOCK: null,
  dashboard7: () => '',
  forecastCard: () => '',
  owner7: () => '101|11',
  plannerNotes: [['4.0.63', 'note1'], ['4.0.62', 'note2']],
});

function homeLinksByTab(html) {
  const map = new Map();
  for (const m of html.matchAll(/<button[^>]+data-(jump|action302|t)="([^"]+)"/g)) {
    const tab = m[2].split(':')[0];
    if (!map.has(tab)) map.set(tab, []);
    map.get(tab).push(m[1] + '=' + m[2]);
  }
  return map;
}

// 3a. Stubbed agenda with candy in top-3 AND bloc having 1 run left
s.candy.runs = 1;
s.bloc.runs = 1;
const quick = c.homeQuick105(clockNow);
assert.equal((quick.match(/data-t="candy"/g) || []).length, 1);
assert.equal((quick.match(/data-t="bloc"/g) || []).length, 1);
const html1 = c.home();
const links1 = homeLinksByTab(html1);
{
  assert.doesNotMatch(html1, /data-order="今日培养"/);
  for (const tab of ['candy', 'bloc', 'ug', 'breed', 'mega', 'wild', 'raids']) {
    const ordinary = (links1.get(tab) || []).filter(x => !x.startsWith('action302='));
    assert(ordinary.length <= 1, tab + ' duplicate ordinary home links: ' + ordinary.join(', '));
  }
  assert.deepEqual(links1.get('candy'), ['t=candy', 'action302=candy:train']);
  assert.deepEqual(links1.get('bloc'), ['action302=bloc:train', 't=bloc']);
}

// 3b. Candy NOT in top-3 actions -> appears once via daily105, plus action302
agenda.actions = [{ kind: 'dex', tab: 'dex' }];
const html2 = c.home();
const links2 = homeLinksByTab(html2);
{
  assert.deepEqual(links2.get('candy'), ['action302=candy:train', 't=candy']);
  assert.deepEqual(links2.get('bloc'), ['action302=bloc:train', 't=bloc']);
}

// 3c. Candy & bloc both exhausted -> 0 ordinary links, training action302 links still intact
s.candy.runs = 2;
s.bloc.runs = 2;
const html3 = c.home();
const links3 = homeLinksByTab(html3);
{
  assert.deepEqual(links3.get('candy'), ['action302=candy:train']);
  assert.deepEqual(links3.get('bloc'), ['action302=bloc:train']);
}

// 3d. Both daily shiny raid AND World Boss Arceus active simultaneously (Fri 2026-12-25 19:00 Paris = 18:00 UTC)
const friNow = Date.parse('2026-12-25T18:30:00Z');
const friDay = P.ugDate(friNow);
const prevClock = clockNow;
clockNow = friNow;
s.story.badges = ['Maître', 'Maître Sinnoh'];
s.raidDaily = { day: friDay, open: true, done: [] };
s.worldLive = true;
const html4 = c.home();
const links4 = homeLinksByTab(html4);
{
  const raidOrdinary = (links4.get('raids') || []).filter(x => !x.startsWith('action302='));
  assert.equal(raidOrdinary.length, 1, 'raid + world must not duplicate data-t="raids": ' + raidOrdinary.join(', '));
  assert.match(html4, /团战\/世界/);
}
clockNow = prevClock;
delete s.worldLive;
delete s.raidDaily;
s.story.badges = ['Maître Hoenn'];
console.log('PASS home duplicate jump links deduplication (candy, bloc, raid+world, action302 preserved)');

// 4. Native casino bridge check (fold482)
const bridge = part("if(e.data.pcp==='open-casino2111'", '// Navigate to the existing controls', game);
for (const mode of ['normal', 'active', 'conflict', 'foreign', 'locked']) {
  let opened = mode === 'active', clicks = 0, collapsed = 0;
  const frame = {}, box = {
    fr: { contentWindow: frame }, PCP_TK: 'fixture', paused: false, wildLock: false,
    e: { source: mode === 'foreign' ? {} : frame, data: { pcp: 'open-casino2111', tk: 'fixture' } },
    conflict103: () => mode === 'conflict',
    panelCmd: x => { assert.equal(x, 'collapse'); collapsed++; },
    document: {
      hidden: false,
      querySelector: q => q === '#screen-casino.active' ? opened :
        q.startsWith('#tabs [data-screen="casino"]') && mode !== 'locked' ? { click() { clicks++; opened = true; } } : null,
    },
  };
  vm.runInNewContext('(function(){' + bridge + '})()', box);
  assert.equal(clicks, Number(mode === 'normal'));
  assert.equal(collapsed, Number(['normal', 'active'].includes(mode)));
}
console.log('PASS unique groups, native casino bridge');
