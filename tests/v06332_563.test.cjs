'use strict';
// Offline synthetic + optional dist/public-0633-app.js 0.6.331/0.6.332 Peripheral Rules Parity Suite (VX563).
// Covers:
// 1. M03 / #77: MegaChapters natural rain/snow activation (slowbronite/glalitite/sharpedonite) + rowap-berry 2h extension across 2,000 slots vs 0.6.332 oracle.
// 2. M03 / #77: houndoominite indoor night drop (Johto ch.22 Sous-sol & Tour Radio) while daytime/other indoor stones remain blocked.
// 3. #65 / #67: WorldTrade SHINY_OFFERS=3 concurrent tracking, 120m (2h) high-demand guarantee, WORLD_SHINY + Kalos recency parity vs 0.6.332 oracle.
// 4. #29 & #56: cleared Elite V replay (zone.again) friend-loan exclusion & live 0.6.332 bundle hash 6c8ff59690 / build e2057e16bb audit.

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.resolve(__dirname, '..');
global.self = global;
require(path.join(ROOT, 'chrome/core.js'));
require(path.join(ROOT, 'chrome/trade428.js'));

const readJson = rel => JSON.parse(fs.readFileSync(path.join(ROOT, rel), 'utf8'));
const live = readJson('chrome/data/live.json');
const mega = readJson('chrome/data/mega.json');
const wild = readJson('chrome/data/wild.json');
const wx = readJson('chrome/data/wx.json');
const route = readJson('chrome/data/route.json');
const species = readJson('chrome/data/species.json');
live.routes105 = route;

let APP = null;
const officialPath = path.join(ROOT, 'dist/public-0633-app.js');
if (fs.existsSync(officialPath)) {
  const src = fs.readFileSync(officialPath, 'utf8');
  const cut = src.indexOf(',t.Sfx=new Proxy');
  const wtStart = src.indexOf(',t.WORLD_SHINY=');
  const wtEnd = src.indexOf(',t.MarketFx=function', wtStart);
  assert.ok(cut > 0 && wtStart > cut && wtEnd > wtStart, 'expected headless & WorldTrade markers in public-0633-app.js');
  const noop = () => {};
  const win = {
    document: { documentElement: {}, addEventListener: noop, querySelector: () => null, querySelectorAll: () => [] },
    location: { hostname: 'localhost', search: '' },
    navigator: { language: 'fr' },
    localStorage: { getItem: () => null, setItem: noop, removeItem: noop },
    LANG_PICK: { pref: 'fr', lang: 'fr', LANGS: ['fr'] },
    fetch: () => new Promise(noop),
    performance: { now: () => Date.now() },
    setTimeout: () => 1, clearTimeout: noop, setInterval: () => 1, clearInterval: noop,
    requestAnimationFrame: () => 1, cancelAnimationFrame: noop,
    addEventListener: noop, removeEventListener: noop, dispatchEvent: noop,
    CustomEvent: function (t, o) { this.type = t; this.detail = o && o.detail; },
    Node: function () {},
    AbortController, crypto, structuredClone, atob, btoa, TextEncoder, TextDecoder, URL, URLSearchParams, Intl,
    console: { log: noop, warn: noop, error: noop, info: noop }
  };
  win.window = win.self = win.globalThis = win;
  vm.runInContext(src.slice(0, cut) + src.slice(wtStart, wtEnd) + ';globalThis.__APP=t})();', vm.createContext(win));
  APP = win.__APP;
}

const H = 3600000;

// 1. MegaChapters natural rain/snow + rowap-berry 2h extension
{
  for (const [key, ci, nm, when] of [
    ['slowbronite', 4, 'Route 12-13', 'rain'],
    ['glalitite', 38, 'Sommet du Mont Mémoria', 'snow'],
    ['sharpedonite', 39, 'Route 124', 'rain']
  ]) {
    let natOnlySlot = -1;
    const node = APP ? { ...APP.STORY.CHAPTERS[ci].steps.find(s => s.name === nm), ch: ci } : null;
    for (let slot = 499000; slot < 501000; slot++) {
      const active = PCP.raidHour445(key, slot * H + 1000, null);
      if (APP) {
        const nat = APP.WEATHER.roll(node, slot) === when;
        if (nat) assert.equal(active, true, `${key} must activate on natural ${when} at slot ${slot}`);
        let streak = 0;
        while (streak < 16 && APP.WEATHER.chance('mraid:' + key, slot - streak) < 0.075) streak++;
        const expected = (streak % 2 === 1) || nat;
        assert.equal(active, expected, `${key} 0.6.332 parity mismatch at slot ${slot}`);
        if (nat && streak % 2 === 0 && !PCP.raidHour445(key, (slot + 1) * H + 1000, null) && !PCP.raidHour445(key, (slot + 2) * H + 1000, null) && natOnlySlot < 0) {
          natOnlySlot = slot;
        }
      } else if (active && !PCP.raidHour445(key, (slot + 1) * H + 1000, null) && !PCP.raidHour445(key, (slot + 2) * H + 1000, null) && natOnlySlot < 0) {
        natOnlySlot = slot;
      }
    }
    assert.ok(natOnlySlot > 0, `found natural-weather single-hour window for ${key}`);
    const rowapSnap = { buffs: { roam: { at: natOnlySlot * H + 60000, until: (natOnlySlot + 4) * H } } };
    assert.equal(PCP.raidHour445(key, (natOnlySlot + 1) * H + 1000, null), false);
    assert.equal(PCP.raidHour445(key, (natOnlySlot + 1) * H + 1000, rowapSnap), true, `${key} natural window extends 2h with rowap-berry`);
    assert.equal(PCP.raidEnd445(key, natOnlySlot * H + 1000, rowapSnap), (natOnlySlot + 2) * H);
  }
  console.log('PASS 1/4 v06332 MegaChapters natural rain/snow & rowap-berry 2h parity across 2,000h');
}

// 2. houndoominite indoor night drop vs daytime & other indoor stones
{
  const hDrop = live.drops.find(d => d.gem === 'houndoominite');
  const hMega = mega.stones.find(s => s.k === 'houndoominite');
  assert.equal(hDrop?.inside, true);
  assert.equal(hMega?.inside, true);
  const snap = PCP.slim({
    trainer: { id: 'hound563', since: 1700000000000 },
    adv: { unlocked: 101, chapter: 22, badges: ['Maître Kalos'] },
    mega: { g: {}, s: {}, n: {}, nd: {} },
    mons: [], team: []
  });
  // Pick local night (22:00) and local day (13:00)
  const nightNow = new Date(2026, 11, 26, 22, 15, 0).getTime();
  const dayNow = new Date(2026, 11, 26, 13, 15, 0).getTime();
  const ranksNight = PCP.stoneRanks105(snap, wild, live, wx, route, nightNow);
  const ranksDay = PCP.stoneRanks105(snap, wild, live, wx, route, dayNow);
  const ch22Night = (ranksNight.get('houndoominite') || []).find(r => r.ci === 22);
  const ch22Day = (ranksDay.get('houndoominite') || []).find(r => r.ci === 22);
  assert.ok(ch22Night && ch22Night.expected > 0, 'Johto ch.22 indoor Radio Tower yields houndoominite at night');
  assert.equal(ch22Day, undefined, 'houndoominite must not drop during daytime');
  const r7Night = PCP.routes7(snap, wild, live, wx, nightNow, true).find(r => r.ci === 22);
  assert.ok(r7Night && r7Night.keys.includes('houndoominite'), 'routes7 includes ch.22 houndoominite at night');
  // Other time/weather-gated stones remain excluded indoors
  const charNight = (ranksNight.get('charizardite-x') || []).every(r => ![1, 3].some(ci => r.ci === ci && r.names.includes('Mont Sélénite')));
  assert.equal(charNight, true);
  console.log('PASS 2/4 v06331 houndoominite indoor night drop & daytime/indoor exclusions');
}

// 3. WorldTrade SHINY_OFFERS=3, 120m high-demand guarantee & WORLD_SHINY + Kalos recency parity
{
  const now = Date.now();
  const { shinyScore563, shinyQuote563, chance, climate } = PCP.tradeMath428;
  if (APP) {
    for (const id of [1, 6, 25, 94, 131, 150, 248, 384, 448, 635, 650, 658, 700, 704, 715]) {
      const ours = shinyScore563(id, now);
      const off = APP.WorldTrade.shinyScore(id);
      assert.ok(Math.abs(ours - off) < 1e-9, `shinyScore parity for #${id}: ${ours} vs ${off}`);
    }
    for (const [giveId, wantId, iv] of [[658, 10, 0.9], [25, 25, 0.5], [10, 150, 0.2], [704, 129, 1]]) {
      const mon = { id: giveId, level: 50, shiny: true, ivs: { hp: iv * 31, atk: iv * 31, def: iv * 31, spa: iv * 31, spd: iv * 31, spe: iv * 31 } };
      const q = shinyQuote563(shinyScore563(giveId, now), shinyScore563(wantId, now), iv);
      const offDem = APP.WorldTrade.shinyDemand(mon, wantId);
      const offDelay = APP.WorldTrade.delayMin(mon, wantId);
      assert.equal(q.band, offDem, `shinyDemand parity ${giveId}->${wantId}`);
      if (offDem > 0) assert.ok(Math.abs(q.d - offDelay) < 1e-9, `shinyDelay parity ${giveId}->${wantId}`);
    }
  }
  const c3 = chance(2.5, true, climate(now), 3);
  assert.equal(c3.p, 1);
  assert.equal(c3.by, 120);
  const tPost = Date.parse('2026-12-26T06:00:00+08:00');
  const snap3 = PCP.slim({
    trainer: { id: 'wt563', since: 1700000000000 },
    adv: { unlocked: 101, badges: ['Maître Johto', 'Maître Sinnoh', 'Maître Kalos'] },
    worldReset1912: 1,
    worldDay: { d: PCP.ugDate(tPost), ns: [0, 0, 0] },
    worldOuts: [1, 2, 3].map(i => ({
      id: 'w-' + i, world: true, mon: { id: 25, shiny: true }, want: 133, dem: 3, tt: 120,
      day: PCP.ugDate(tPost), at: tPost, expires: tPost + 180 * 60000
    }))
  });
  const st = PCP.tradeState107(snap3, species, tPost + 60000);
  assert.equal(st.concurrentMax, 3);
  assert.equal(st.concurrentUsed, 3);
  assert.equal(st.concurrentLeft, 0);
  assert.deepEqual(st.left, [2, 2, 1], 'daily caps remain separate from 3 concurrent offers');
  const noteEarly = PCP.tradeNotes221(snap3.trade107.offers, tPost + 45 * 60000)[0];
  assert.equal(noteEarly.late, false, '45m is NOT late under 0.6.332 120m guarantee');
  assert.match(noteEarly.text, /2 小时内成交/);
  const noteLate = PCP.tradeNotes221(snap3.trade107.offers, tPost + 125 * 60000)[0];
  assert.equal(noteLate.late, true, '125m is late under 120m guarantee');
  console.log('PASS 3/4 v06332 WorldTrade SHINY_OFFERS=3, 120m guarantee & WORLD_SHINY parity');
}

// 4. zone.again cleared Elite V replay & 0.6.332 live bundle audit
{
  const aud = PCP.auditClient558('https://pokecatch-online.app/bundle/app.6c8ff59690.js', 'e2057e16bb', true);
  assert.equal(aud.known, true);
  assert.equal(aud.version, '0.6.332');
  assert.equal(aud.rewardsCurrent, true);
  const day = PCP.ugDate();
  const snapReplay = PCP.slim({
    trainer: { id: 'replay563', since: 1700000000000 },
    mons: [{ uid: 'm1', id: 150, level: 100 }],
    team: ['m1'],
    eventTeams: { 'zone:717': ['m1', 'f:pal:9'] },
    adv: { unlocked: 101, chapter: 101, zone: { id: 717, foe: 717, elite: 5, again: true } }
  });
  assert.equal(snapReplay.cur?.again, true);
  assert.deepEqual(snapReplay.zoneTeam218, ['m1'], 'zone.again strips borrowed friend UID from active zoneTeam218');
  const offers = PCP.lendOffers472(
    snapReplay, 'zone:717', { day, used: {}, counts: {}, copies: {} },
    [{ uid: 'f:pal:9', i: 384, l: 100, r: 5, s: 1, bonus: 15, locked: false, selected: false }],
    ['m1'], species.sp, day
  );
  assert.deepEqual(offers, [], 'zone.again replay forbids friend borrowing');
  console.log('PASS 4/4 v06332 zone.again replay loan exclusion & 6c8ff59690/e2057e16bb bundle audit');
}
