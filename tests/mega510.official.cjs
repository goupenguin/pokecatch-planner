'use strict';
// #33 and #77. Exercise the shipped HUD, planner and worker on synthetic saves.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.resolve(__dirname, '..');
const OFFICIAL_PATH = path.join(ROOT,'dist',process.env.PCP_PUBLIC510 || 'public509-app.js');
const plain = x => x && typeof x === 'object' ? JSON.parse(JSON.stringify(x)) : x;
const loadSource = file => fs.readFileSync(path.join(ROOT,file),'utf8').replace(/\r\n/g,'\n');

const coreSrc = loadSource('chrome/core.js');
const saveWorkerSrc = loadSource('chrome/save-worker.js');
const gameSrc = loadSource('chrome/game.js');
const appSrc = loadSource('chrome/app.js');
const calcSrc = loadSource('chrome/calc.js');
const remSrc = loadSource('chrome/reminders.js');
const raid417Src = loadSource('chrome/raid417.js');
const farmWorkerSrc = loadSource('chrome/farm-worker.js');

for (const [name, src] of [
  ['chrome/core.js', coreSrc],
  ['chrome/save-worker.js', saveWorkerSrc],
  ['chrome/game.js', gameSrc],
  ['chrome/app.js', appSrc]
]) {
  new vm.Script(src, { filename: name });
}

// Load patched core/calc/reminders/raid417/save-worker into an isolated VM context
const runtimeCtx = vm.createContext({
  console, Date, Math, JSON, Object, Array, Map, Set, WeakMap, RegExp, Error, Number, String, Boolean, Promise,
  URL, URLSearchParams, TextEncoder, TextDecoder, Uint8Array, Int32Array, Float64Array, structuredClone,
  setTimeout, clearTimeout, queueMicrotask
});
runtimeCtx.self = runtimeCtx;
runtimeCtx.globalThis = runtimeCtx;
for (const [name, src] of [
  ['chrome/core.js', coreSrc],
  ['chrome/calc.js', calcSrc],
  ['chrome/reminders.js', remSrc],
  ['chrome/raid417.js', raid417Src],
  ['chrome/save-worker.js', saveWorkerSrc]
]) {
  vm.runInContext(src, runtimeCtx, { filename: name });
}
const { PCP, PCC, PCR } = runtimeCtx;

const live = JSON.parse(loadSource('chrome/data/live.json'));
const megaJson = JSON.parse(loadSource('chrome/data/mega.json'));
const routeJson = JSON.parse(loadSource('chrome/data/route.json'));
const officialSrc = fs.readFileSync(OFFICIAL_PATH, 'utf8');

const HOUR = 3600000;
const DAY = Date.parse('2026-12-22T12:10:00+08:00');
const TRAINER = { id: 'synth483', since: 1700000000000 };
const ROLL = PCP.mkRoll(live.key, TRAINER.since, TRAINER.id);

function sliceBetween(src, start, end) {
  const i = src.indexOf(start);
  const j = src.indexOf(end, i + 1);
  assert(i >= 0 && j > i, `missing slice: ${start} -> ${end}`);
  return src.slice(i, j);
}

function createOfficialWorld(trainer, initialMega) {
  const idxSince = officialSrc.indexOf('y.trainer?.since');
  assert(idxSince > 0, 'official fixedRoll seed binding');
  const voStart = officialSrc.lastIndexOf('function ', idxSince);
  const hashStart = officialSrc.lastIndexOf('const ', voStart);
  const qnEnd = officialSrc.indexOf(';function ', idxSince);
  const hashBlock = officialSrc.slice(hashStart, qnEnd);
  const rollName = officialSrc.slice(idxSince).match(/,([\w$]+)=\([\w$]+,[\w$]+,[\w$]+=0\)=>/)?.[1];
  assert(rollName, 'official fixedRoll function name');

  const cfg = sliceBetween(officialSrc, 'MEGA_CHAPTER:{', '},STALL_ROUNDS:') + '}';
  const wxName = officialSrc.match(/chance:\(([\w$]+),([\w$]+)\)=>([\w$]+)\(\1\+"\|"\+\2\)/)?.[3];
  assert(wxName, 'official weather binding');
  const wxHash = Array.from(
    officialSrc.matchAll(/([\w$]+)=[\w$]+=>\{let [\w$]+=2166136261;[^{}]+?\/4294967296\}/g)
  ).find(m => m[1] === wxName)?.[0];
  assert(wxHash, 'official weather hash function');
  const mcBind = sliceBetween(officialSrc, 'a.MegaChapters=function()', ',a.Sfx=');

  const S = {
    trainer: { ...trainer },
    adv: { unlocked: 200 },
    mega: initialMega !== undefined ? structuredClone(initialMega) : undefined
  };
  let curSlot = 0, curWeather = null;
  const world = {
    saves: 0,
    setSlot(slot, weather = null) { curSlot = slot; curWeather = weather; },
    a: {
      Game: { S, regionDone: () => true, save: () => { world.saves++; }, fixedRoll: null },
      Mega: {
        open: () => true,
        found(key, sh) {
          const bag = (S.mega || {})[sh ? 's' : 'g'] || {};
          const v = bag[key];
          return Array.isArray(v) ? ((+v[0] || 0) + (+v[1] || 0) > 0) : (+v || 0) > 0;
        },
        give(key, sh, n = 1) {
          const m = S.mega || (S.mega = { g: {}, s: {} });
          const bag = sh ? (m.s || (m.s = {})) : (m.g || (m.g = {}));
          const cur = Array.isArray(bag[key]) ? bag[key] : [0, 0];
          bag[key] = [Math.max(0, Math.floor(+cur[0] || 0)) + n, Math.max(0, Math.floor(+cur[1] || 0))];
          world.a.Game.save();
          return true;
        }
      },
      STORY: {
        CHAPTERS: live.raids.map(r => ({
          name: r.chapter, reg: r.reg, steps: r.at.map(nm => ({ kind: 'route', name: nm }))
        }))
      },
      CONFIG: { MAX_LEVEL: 100 }
    }
  };
  vm.runInNewContext(`a.CONFIG={${cfg},MAX_LEVEL:100};`, world, { timeout: 1000 });
  vm.runInNewContext(`const y=a.Game.S;${hashBlock};a.Game.fixedRoll=${rollName};`, world, { timeout: 1000 });
  vm.runInNewContext(
    `const ${wxHash};a.WEATHER={chance:(k,t)=>${wxName}(k+"|"+t),slot:()=>curSlotFn(),current:()=>curWxFn(),endsAt:()=>(curSlotFn()+1)*3600000};${mcBind}`,
    Object.assign(world, { curSlotFn: () => curSlot, curWxFn: () => curWeather }),
    { timeout: 1000 }
  );
  return world;
}

// Build patched helpers from chrome/game.js, chrome/farm-worker.js, chrome/app.js
const gameFx = new Function(
  'PCP', 'PCR', 'LIVE', 'localStorage',
  'let LEG={},legOwner201=null,lastLeg201="";' +
  'const window={__pcpSP:{sp:{}}};const saveSnapshot=null,pureAFK=false,paused=false;' +
  'const sim94={key:()=>null,get:()=>null,put:()=>{}};' +
  sliceBetween(gameSrc, 'function dexMegaRows(', 'function installDexMega(') + '\n' +
  sliceBetween(gameSrc, '  function syncLeg201(', '  function legSimAsk(') + '\n' +
  sliceBetween(gameSrc, '  function catchOdds305(', '  function legLines(') + '\n' +
  sliceBetween(gameSrc, '  function legLines(', '  function lines(') + '\n' +
  sliceBetween(gameSrc, '  function chapterLine441(', '  function clearBoss201(') + '\n' +
  'return {dexMegaRows,legCnt,legKey,settle92,encounter201,legNote,bossWindow445,legLines,chapterLine441,' +
  'getLEG:()=>LEG,resetLEG:()=>{LEG={};legOwner201=null;lastLeg201="";}};'
)(PCP, PCR, live, { getItem: () => null, setItem: () => {} });

function createFarmWorker() {
  const ctx = { self: {}, globalThis: { PCP }, importScripts: () => {}, postMessage: m => { ctx._last = m; } };
  ctx.self = ctx;
  vm.runInNewContext(farmWorkerSrc, ctx, { timeout: 1000 });
  ctx.onmessage({ data: { type: 'init', live } });
  return S => {
    ctx._last = null;
    ctx.onmessage({ data: { type: 'farm', id: 1, save: S } });
    return ctx._last?.result;
  };
}

function createAppRaidHelpers() {
  const mnb = appSrc.indexOf('function megaNextOf(');
  const end = appSrc.indexOf('function megaFarmLine(', mnb);
  assert(mnb > 0 && end > mnb, 'app.js megaRaidBars slice');
  const slice = appSrc.slice(mnb, end).replace(/\bSNAP\b/g, 'SNAP_REF.v');
  const SNAP_REF = { v: { seed: TRAINER, mega: {} } };
  const MCD = new Map();
  const fn = new Function(
    'PCP', 'D', 'SNAP_REF', 'MCD',
    'const MEGA_SPOTS=new Set(),MEGA_TAG={},MEGA_GROUP={};' +
    'const megaRoll=()=>PCP.mkRoll(D.live.key,SNAP_REF.v.seed.since,SNAP_REF.v.seed.id);' +
    'const megaCount=s=>({kind:"raid",n:SNAP_REF.v.mega?.r?.[s.k]||0});' +
    'const esc=s=>String(s),itemUrl=k=>k,place=s=>s,fmtDur=s=>s+"s",window={};' +
    slice + '\nreturn {megaNextOf,megaRaidBars};'
  );
  const api = fn(PCP, { live, mega: { stones: [] } }, SNAP_REF, MCD);
  return {
    setMega(mega, clearCache = true) { SNAP_REF.v = { seed: TRAINER, mega }; if (clearCache) MCD.clear(); },
    megaNextOf: api.megaNextOf,
    megaRaidBars: (rule, mega) => api.megaRaidBars({ k: rule.key, zh: rule.key }, rule, ROLL, mega, live)
  };
}

async function readSaveWorker(state, lockOnly) {
  let result;
  const run = runtimeCtx.__pcpCreateSaveProcessor({ PCP, PCC, postMessage: r => { result = r; } });
  await run({ data: { type: 'save', id: 1, raw: JSON.stringify(state), lockOnly, active: false } });
  assert.equal(result?.type, 'result', result?.message);
  return result.save;
}

async function testAll9Discrepancies() {
  const slowbro = live.raids.find(r => r.key === 'slowbronite');
  const lucario = live.raids.find(r => r.key === 'lucarionite');
  const tSlow = PCP.nextMegaHour('slowbronite', DAY) + 60000;
  const tLuc = PCP.nextMegaHour('lucarionite', DAY) + 60000;
  const runFarm = createFarmWorker();
  const appRaid = createAppRaidHelpers();

  // DIFF-1: missing state.mega in full mode vs lockOnly & official MegaChapters
  const sNoMega = {
    trainer: TRAINER, lastTick: tSlow, mons: [], team: [], stats: { battles: 1, wins: 0 },
    adv: { chapter: 0, node: 0, nodes: [], zone: { id: 9070801, foe: 70801, mch: 'slowbronite' }, battle: { kind: 'wild', megaRaid: 'slowbronite', enemies: [{ id: 70801, shiny: false }] } }
  };
  const offRateNoMega = createOfficialWorld(TRAINER, undefined).a.MegaChapters.gemChance('slowbronite', false);
  const swFullNoMega = await readSaveWorker(sNoMega, false);
  const swLockNoMega = await readSaveWorker(sNoMega, true);
  assert.equal(PCP.chapterOdds441(slowbro, swFullNoMega.mega, live)?.n?.rate, offRateNoMega);
  assert.equal(PCP.chapterOdds441(slowbro, swLockNoMega.mega, live)?.n?.rate, offRateNoMega);
  assert.equal(PCP.chapterOdds441(slowbro, swFullNoMega.mega, live)?.s?.rate, offRateNoMega);
  assert.equal(PCP.chapterOdds441(slowbro, null, live), null);
  assert.equal(PCP.chapterOdds441(slowbro, 'bad', live), null);
  assert.equal(runFarm(swFullNoMega)?.raidPred?.g, 'slowbronite');

  // DIFF-2: raidChance / predictRaid reject invalid dry & n; megaNextOf cache distinguishes types
  for (const bad of ['29', NaN, -1, 1.2, Infinity]) {
    assert(Number.isNaN(PCP.raidChance(0.03, bad, false, false)), `raidChance must reject ${String(bad)}`);
    assert.equal(PCP.predictRaid(ROLL, 'slowbronite', 10, live.raidGem, live.raidShiny, { g: {}, s: {}, r: { slowbronite: 10 }, dry: { slowbronite: { n: bad, s: 0 } } }, false, false), null);
    assert.equal(PCP.predictRaid(ROLL, 'slowbronite', 10, live.raidGem, live.raidShiny, { g: {}, s: {}, r: { slowbronite: 10 }, dry: { slowbronite: { n: 0, s: bad } } }, false, false), null);
  }
  assert.equal(PCP.predictRaid(ROLL, 'slowbronite', -1, live.raidGem, live.raidShiny, {}, false, false), null);
  assert.equal(PCP.predictRaid(ROLL, 'slowbronite', 10, live.raidGem, live.raidShiny, { dry: { slowbronite: 'bad' } }, false, false), null);
  // Keep cache warm and verify numeric 29 vs string '29' vs NaN never collide in MCD
  appRaid.setMega({ g: {}, s: {}, r: { slowbronite: 10 }, dry: { slowbronite: { n: 29, s: 0 } } }, true);
  const okHit = appRaid.megaNextOf({ k: 'slowbronite' });
  assert(okHit && okHit.left >= 1);
  appRaid.setMega({ g: {}, s: {}, r: { slowbronite: 10 }, dry: { slowbronite: { n: '29', s: 0 } } }, false);
  assert.equal(appRaid.megaNextOf({ k: 'slowbronite' }), null);
  appRaid.setMega({ g: {}, s: {}, r: { slowbronite: 10 }, dry: { slowbronite: { n: NaN, s: 0 } } }, false);
  assert.equal(appRaid.megaNextOf({ k: 'slowbronite' }), null);

  // A corrupt attempt count cannot become a valid zero in one of the three UIs.
  for (const bad of ['10', -2, 0.5, NaN, Number.MAX_SAFE_INTEGER]) {
    const broken={g:{},s:{},r:{slowbronite:bad},dry:{slowbronite:{n:29,s:0}}};
    assert.equal(PCP.chapterOdds441(slowbro,PCP.slim({...sNoMega,mega:broken}).mega,live), null);
    appRaid.setMega(broken,false);
    assert.equal(appRaid.megaNextOf({k:'slowbronite'}),null);
    const snapshot=await readSaveWorker({...sNoMega,mega:broken},true);
    if(Number.isFinite(bad)||typeof bad==='string')assert(!runFarm(snapshot)?.raidPred);
  }
  for(const bad of [-1,2,NaN,Infinity]){
    assert.equal(PCP.chapterOdds441(slowbro,{}, {...live,raidShiny:bad}),null);
    assert.equal(PCP.predictRaid(ROLL,'slowbronite',10,live.raidGem,bad,{},false),null);
  }

  // DIFF-3: PCP.slim preserves invalid dry (no coercion) and preserves omitted subfields (legacy fallback)
  const rawStrDry = { trainer: TRAINER, lastTick: tSlow, mons: [], team: [], mega: { g: {}, s: {}, r: { slowbronite: 10 }, dry: { slowbronite: { n: '29', s: 0 } } } };
  const rawNanDry = { trainer: TRAINER, lastTick: tSlow, mons: [], team: [], mega: { g: {}, s: {}, r: { slowbronite: 10 }, dry: { slowbronite: { n: NaN, s: 0 } } } };
  const rawPartialDry = { trainer: TRAINER, lastTick: tSlow, mons: [], team: [], mega: { g: {}, s: {}, r: { slowbronite: 10 }, dry: { slowbronite: { s: 3, extra: 'dropme' } } } };
  const slimStr = PCP.slim(rawStrDry).mega;
  const slimNan = PCP.slim(rawNanDry).mega;
  const slimPartial = PCP.slim(rawPartialDry).mega;
  assert.equal(PCP.chapterOdds441(slowbro, slimStr, live), null);
  assert.equal(PCP.predictRaid(ROLL, 'slowbronite', 10, live.raidGem, live.raidShiny, slimStr, false, false), null);
  assert.equal(PCP.chapterOdds441(slowbro, slimNan, live), null);
  assert.equal(PCP.chapterOdds441(slowbro, slimPartial, live).n.dry, 10);
  assert.equal(PCP.chapterOdds441(slowbro, slimPartial, live).n.legacy, true);
  assert.equal(PCP.chapterOdds441(slowbro, slimPartial, live).s.dry, 3);
  assert.equal('extra' in slimPartial.dry.slowbronite, false);

  // DIFF-4A: lucarionite stale in bossWindow445 & clean in chapterLine441 once shiny stone owned
  const wLuc = createOfficialWorld(TRAINER, { g: {}, s: { lucarionite: [1, 0] }, r: { lucarionite: 1 }, dry: { lucarionite: { n: 0, s: 0 } } });
  wLuc.setSlot(Math.floor(tLuc / HOUR), null);
  assert.equal(wLuc.a.MegaChapters.active('lucarionite'), false);
  for (const vec of [[1, 0], [0, 1], 1]) {
    const sLucDone = {
      trainer: TRAINER, lastTick: tLuc, mons: [], team: [], stats: { battles: 5, wins: 5 },
      mega: { g: {}, s: { lucarionite: vec }, r: { lucarionite: 1 }, dry: { lucarionite: { n: 0, s: 0 } } },
      adv: { chapter: 50, node: 0, nodes: [], zone: { id: 9074481, foe: 74481, mch: 'lucarionite' }, battle: null }
    };
    for (const lock of [false, true]) {
      const sw = await readSaveWorker(sLucDone, lock);
      assert.equal(Boolean(gameFx.bossWindow445(sw, lucario, tLuc).stale), true, `lucarionite must be stale lock=${lock}`);
      const lucLines = [];
      gameFx.chapterLine441(lucLines, 'lucarionite', sw, null, live, lucario);
      assert.deepEqual(lucLines, ['异色石已有']);
    }
  }
  // Lucarionite with only normal stone owned is still active
  const sLucPending = {
    trainer: TRAINER, lastTick: tLuc, mons: [], team: [], stats: { battles: 5, wins: 5 },
    mega: { g: { lucarionite: [1, 0] }, s: {}, r: {} },
    adv: { chapter: 50, node: 0, nodes: [], zone: { id: 9074481, foe: 74481, mch: 'lucarionite' }, battle: null }
  };
  assert.equal(Boolean(gameFx.bossWindow445(sLucPending, lucario, tLuc).stale), false);
  // Non-shiny boss (slowbronite) remains active even when both stones are owned (matches official Be(f))
  const wSlowBoth = createOfficialWorld(TRAINER, { g: { slowbronite: [1, 0] }, s: { slowbronite: [1, 0] }, r: { slowbronite: 50 } });
  wSlowBoth.setSlot(Math.floor(tSlow / HOUR), 'rain');
  assert.equal(wSlowBoth.a.MegaChapters.active('slowbronite'), true);
  assert.equal(Boolean(gameFx.bossWindow445({ ...sNoMega, mega: wSlowBoth.a.Game.S.mega }, slowbro, tSlow).stale), false);

  // DIFF-4B: bossWindow445 checks enemy ID even when zone.mch is absent
  const sWrongEnemyNoZone = {
    trainer: TRAINER, lastTick: tSlow,
    adv: { zone: null, battle: { kind: 'wild', megaRaid: 'slowbronite', enemies: [{ id: 71301, shiny: false }] } }
  };
  assert.equal(Boolean(gameFx.bossWindow445(sWrongEnemyNoZone, slowbro, tSlow).stale), true);
  const sRightEnemyNoZone = {
    trainer: TRAINER, lastTick: tSlow,
    adv: { zone: null, battle: { kind: 'wild', megaRaid: 'slowbronite', enemies: [{ id: 70801, shiny: false }] } }
  };
  assert.equal(Boolean(gameFx.bossWindow445(sRightEnemyNoZone, slowbro, tSlow).stale), false);

  // DIFF-5: dexMegaRows omits shiny boss drop rate when shiny stone is already owned; rejects invalid dry
  const rowsShinyOwned = gameFx.dexMegaRows(
    slowbro.mega,
    { trainer: TRAINER, mega: { g: {}, s: { slowbronite: [1, 0] }, r: { slowbronite: 15 }, dry: { slowbronite: { n: 12, s: 0 } } } },
    megaJson, live, routeJson, tSlow
  );
  const oddsLineS = rowsShinyOwned[0]?.lines?.[0] || '';
  assert(oddsLineS.includes('普通首领 3%'), oddsLineS);
  assert(!oddsLineS.includes('异色首领'), oddsLineS);
  const rowsBadDry = gameFx.dexMegaRows(
    slowbro.mega,
    { trainer: TRAINER, mega: { g: {}, s: {}, r: { slowbronite: 15 }, dry: { slowbronite: { n: '29', s: 0 } } } },
    megaJson, live, routeJson, tSlow
  );
  assert(rowsBadDry[0]?.lines?.[0]?.includes('团战进度待同步'));
  assert(rowsBadDry[0]?.progress?.includes('团战进度待同步'));

  // DIFF-6: app.js megaRaidBars omits 下一场异色首领 when shiny stone or normal stone already owned
  const megaHasS = { g: {}, s: { slowbronite: 1 }, r: { slowbronite: 10 }, dry: { slowbronite: { n: 8, s: 0 } } };
  appRaid.setMega(megaHasS);
  assert(!appRaid.megaRaidBars(slowbro, megaHasS).includes('下一场异色首领'));
  const megaHasN = { g: { slowbronite: 1 }, s: {}, r: { slowbronite: 10 }, dry: { slowbronite: { n: 0, s: 2 } } };
  appRaid.setMega(megaHasN);
  assert(!appRaid.megaRaidBars(slowbro, megaHasN).includes('下一场异色首领'));
  const megaNeither = { g: {}, s: {}, r: { slowbronite: 10 }, dry: { slowbronite: { n: 8, s: 2 } } };
  appRaid.setMega(megaNeither);
  assert(appRaid.megaRaidBars(slowbro, megaNeither).includes('下一场异色首领'));

  // DIFF-7: lite/full (lockOnly <-> full) transitions preserve eventTeams, group92, n92, w92
  const wId = 73831;
  gameFx.resetLEG();
  const mFull1 = {
    trainer: TRAINER, lastTick: DAY, mons: [], team: ['t1', 't2', 't3', 't4', 't5', 't6'],
    eventTeams: { ['zone:' + wId]: ['e1', 'e2', 'e3', 'e4', 'e5', 'e6'], 'under:0': ['u1', 'u2', 'u3'], candy: ['c1'] },
    stats: { battles: 10, wins: 5 },
    elite: { [wId]: { mc: { tries: 2 } } },
    adv: { chapter: 0, node: 0, nodes: [], zone: { id: wId, foe: wId, elite: 1, mcap: true, tries: 1 }, battle: { zone: wId, elite: 1, enemies: [{ id: wId, uid: 'u1', shiny: false }] } }
  };
  const mFull2 = { ...mFull1, stats: { battles: 10, wins: 6 }, elite: { [wId]: { mc: { tries: 3 } } }, adv: { ...mFull1.adv, battle: null } };
  const mLock3 = { ...mFull1, stats: { battles: 11, wins: 6 }, elite: { [wId]: { mc: { tries: 3 } } }, adv: { ...mFull1.adv, zone: { ...mFull1.adv.zone, tries: 2 }, battle: { zone: wId, elite: 1, enemies: [{ id: wId, uid: 'u2', shiny: false }] } } };
  const mLock4 = { ...mFull1, stats: { battles: 11, wins: 6 }, elite: { [wId]: { mc: { tries: 3 } } }, adv: { ...mFull1.adv, zone: { ...mFull1.adv.zone, tries: 3 }, battle: null } };
  const mFull5 = { ...mFull1, stats: { battles: 12, wins: 6 }, elite: { [wId]: { mc: { tries: 3 } } }, adv: { ...mFull1.adv, zone: { ...mFull1.adv.zone, tries: 3 }, battle: { zone: wId, elite: 1, enemies: [{ id: wId, uid: 'u3', shiny: false }] } } };
  const mFull6 = { ...mFull1, stats: { battles: 12, wins: 7 }, elite: { [wId]: { mc: { tries: 4 } } }, adv: { ...mFull1.adv, zone: { ...mFull1.adv.zone, tries: 3, won: true }, battle: null } };

  gameFx.legNote(await readSaveWorker(mFull1, false));
  gameFx.legNote(await readSaveWorker(mFull2, false));
  const beforeLock = structuredClone(Object.values(gameFx.getLEG())[0]);
  const swLock3 = await readSaveWorker(mLock3, true);
  assert.deepEqual(Object.keys(swLock3.eventTeams), ['zone:' + wId], 'lockOnly must project only active zone eventTeam');
  gameFx.legNote(swLock3);
  const afterLock = structuredClone(Object.values(gameFx.getLEG())[0]);
  assert.equal(afterLock.n92, 1);
  assert.equal(afterLock.w92, 1);
  assert.equal(afterLock.group92, beforeLock.group92);
  // Continue with loss in lockOnly, then win back in full mode
  gameFx.legNote(await readSaveWorker(mLock4, true));
  gameFx.legNote(await readSaveWorker(mFull5, false));
  gameFx.legNote(await readSaveWorker(mFull6, false));
  const afterRoundTrip = Object.values(gameFx.getLEG())[0];
  assert.equal(afterRoundTrip.n92, 3);
  assert.equal(afterRoundTrip.w92, 2);
  assert.equal(afterRoundTrip.rolls, 2);
  assert.equal(afterRoundTrip.group92, beforeLock.group92);

  // Empty eventTeams['zone:'+wId] falls back cleanly to team in both full and lockOnly
  gameFx.resetLEG();
  const emptyEt = { ...mFull1, eventTeams: { ['zone:' + wId]: [] } };
  gameFx.legNote(await readSaveWorker(emptyEt, false));
  const gFullEmpty = Object.values(gameFx.getLEG())[0].group92;
  assert(gFullEmpty && gFullEmpty.includes('"t1"'));
  gameFx.legNote(await readSaveWorker({ ...emptyEt, stats: { battles: 10, wins: 6 }, adv: { ...emptyEt.adv, battle: null } }, true));
  assert.equal(Object.values(gameFx.getLEG())[0].w92, 1);

  // DIFF-8: leave & re-enter across full, lockOnly, and mixed transitions never double-counts rolls
  for (const [m1, m2, m3] of [[false, false, false], [true, true, true], [false, false, true], [true, false, true]]) {
    gameFx.resetLEG();
    const sIn = {
      trainer: TRAINER, lastTick: DAY, mons: [], team: ['t1'],
      stats: { battles: 10, wins: 5 },
      elite: { [wId]: { mc: { tries: 20 } } },
      adv: { chapter: 0, node: 0, nodes: [], zone: { id: wId, foe: wId, elite: 1, mcap: true, tries: 1 }, battle: { zone: wId, elite: 1, enemies: [{ id: wId, uid: 'u1' }] } }
    };
    const sOut = { ...sIn, adv: { chapter: 0, node: 0, nodes: [], zone: null, battle: null } };
    const sRe = { ...sIn, stats: { battles: 11, wins: 5 }, adv: { ...sIn.adv, battle: { zone: wId, elite: 1, enemies: [{ id: wId, uid: 'u2' }] } } };
    const sWinAfterRe = { ...sRe, stats: { battles: 11, wins: 6 }, elite: { [wId]: { mc: { tries: 21, caught: DAY } } }, adv: { ...sRe.adv, battle: null } };

    gameFx.legNote(await readSaveWorker(sIn, m1));
    const swOut = await readSaveWorker(sOut, m2);
    assert(!swOut.mcTries, 'save-worker must still omit mcTries when leaving mcap (weather445 contract)');
    gameFx.legNote(swOut);
    gameFx.legNote(await readSaveWorker(sRe, m3));
    const hRe = Object.values(gameFx.getLEG())[0];
    assert.equal(hRe.rolls, 0, `mcap re-entry must not double-count rolls (${m1},${m2},${m3})`);
    assert.equal(hRe.prev, 20);
    gameFx.legNote(await readSaveWorker(sWinAfterRe, m3));
    assert.equal(hRe.rolls, 1);
    assert.equal(hRe.prev, 21);
    assert.equal(hRe.caught, 1);
  }

  // Leave & re-enter in lockOnly for chroma 2 (cxTries) and normal legend (legTries) must not reset or fake catch
  gameFx.resetLEG();
  const c2In = {
    trainer: TRAINER, lastTick: DAY, mons: [], team: ['t1'],
    stats: { battles: 20, wins: 10 },
    elite: { [wId]: { mcCaught: true, t: 5, cx: { tries: 15, caught: false } } },
    adv: { chapter: 0, node: 0, nodes: [], zone: { id: wId, foe: wId, elite: 5, chroma: 2, tries: 1 }, battle: { zone: wId, elite: 5, chroma: 2, enemies: [{ id: wId, uid: 'c1', shiny: true }] } }
  };
  const c2Out = { ...c2In, adv: { chapter: 0, node: 0, nodes: [], zone: null, battle: null } };
  const c2Re = { ...c2In, stats: { battles: 21, wins: 10 }, adv: { ...c2In.adv, battle: { zone: wId, elite: 5, chroma: 2, enemies: [{ id: wId, uid: 'c2', shiny: true }] } } };
  gameFx.legNote(await readSaveWorker(c2In, true));
  gameFx.legNote(await readSaveWorker(c2Out, true));
  gameFx.legNote(await readSaveWorker(c2Re, true));
  const hC2 = Object.values(gameFx.getLEG())[0];
  assert.equal(hC2.rolls, 0);
  assert.equal(hC2.prev, 15);

  gameFx.resetLEG();
  const legIn = {
    trainer: TRAINER, lastTick: DAY, mons: [], team: ['t1'],
    stats: { battles: 30, wins: 15 },
    legTries: { 150: 12 },
    adv: { chapter: 0, node: 0, nodes: [], zone: { id: 150, foe: 150, tries: 1 }, battle: { zone: 150, enemies: [{ id: 150, uid: 'l1' }] } }
  };
  const legOut = { ...legIn, adv: { chapter: 0, node: 0, nodes: [], zone: null, battle: null } };
  const legRe = { ...legIn, stats: { battles: 31, wins: 15 }, adv: { ...legIn.adv, battle: { zone: 150, enemies: [{ id: 150, uid: 'l2' }] } } };
  const legCaught = { ...legRe, stats: { battles: 31, wins: 16 }, legTries: {}, adv: { ...legRe.adv, battle: null } };
  gameFx.legNote(await readSaveWorker(legIn, true));
  gameFx.legNote(await readSaveWorker(legOut, true));
  const hLegAfterLeave = Object.values(gameFx.getLEG())[0];
  assert.equal(hLegAfterLeave.caught || 0, 0, 'leaving normal legend in lockOnly must not fake a catch');
  assert.equal(hLegAfterLeave.prev, 12);
  gameFx.legNote(await readSaveWorker(legRe, true));
  assert.equal(hLegAfterLeave.rolls, 0);
  gameFx.legNote(await readSaveWorker(legCaught, true));
  assert.equal(hLegAfterLeave.caught, 1);
  assert.equal(hLegAfterLeave.rolls, 1);
  assert.equal(hLegAfterLeave.prev, 0);

  console.log('PASS Part 1: all 9 discrepancies (DIFF-1..8, 4A/4B), lite/full switch, leave/re-enter');
}

async function testDualStonePityAndOfficialReplay() {
  const slowbro = live.raids.find(r => r.key === 'slowbronite');

  // 2A. All 10 chapter mega bosses full consecutive-win replay vs official public478-app.js
  let normalFirst = 0, shinyFirst = 0;
  for (const r of live.raids) {
    const w = createOfficialWorld(TRAINER, { g: {}, s: {} });
    const api = w.a.MegaChapters;
    const rate = r.gem ?? live.raidGem;
    const fixed = r.gem != null;
    const initPred = PCP.predictRaid(ROLL, r.key, 0, rate, live.raidShiny, w.a.Game.S.mega, r.shiny, fixed);
    let hitN = null, hitS = null;
    for (let step = 0; step < 600; step++) {
      const pre = structuredClone(w.a.Game.S.mega);
      const foe = api.foe(r.key);
      const odds = PCP.chapterOdds441(r, pre, live);
      if (odds.n) assert.equal(odds.n.rate, api.gemChance(r.key, false));
      if (odds.s) assert.equal(odds.s.rate, api.gemChance(r.key, true));
      const drop = api.won(r.key, foe.shiny);
      if (drop) {
        if (drop.shiny) hitS = { left: step + 1, at: step };
        else hitN = { left: step + 1, at: step };
      }
      if ((hitN || r.shiny) && hitS) break;
    }
    if (r.shiny) {
      assert.deepEqual(hitS, { left: 1, at: 0 });
      assert.deepEqual(plain(initPred.stone), { left: 1, at: 0, g: r.key, sh: true });
    } else {
      assert.deepEqual(hitN, { left: initPred.nextN.left, at: initPred.nextN.at });
      assert.deepEqual(hitS, { left: initPred.nextS.left, at: initPred.nextS.at });
      if (hitN.at < hitS.at) normalFirst++; else shinyFirst++;
    }
  }
  assert(normalFirst > 0 && shinyFirst > 0);

  // 2B. Dual-stone independent pity guarantees (normal: 29..222 -> 100%; shiny: 9..105 -> 100%)
  const highRoll = (tag, k, slot) => (slot === 0 ? 0.5 : 0.999999); // always normal boss unless normal owned; never lucky drop below 100%
  const megaAtNormalPity = { g: {}, s: {}, r: { slowbronite: 300 }, dry: { slowbronite: { n: 222, s: 104 } } };
  const pNorm = PCP.predictRaid(highRoll, 'slowbronite', 300, 0.03, 0.1, megaAtNormalPity, false, false);
  // k=300: normal boss at dry.n=222 (100% guarantee -> drops normal stone);
  // k=301: normal now owned -> forced shiny boss at dry.s=104 (99% < 0.999999 -> miss, dry.s -> 105);
  // k=302: forced shiny boss at dry.s=105 (100% guarantee -> drops shiny stone)!
  assert.deepEqual(plain(pNorm.nextN), { left: 1, at: 300, g: 'slowbronite', sh: false });
  assert.deepEqual(plain(pNorm.nextS), { left: 3, at: 302, g: 'slowbronite', sh: true });

  // Shiny drops first at dry.s=105 while dry.n=221 -> normal pity preserved and triggers on next normal boss!
  const altRoll = (tag, k, slot) => (slot === 0 ? (k === 300 ? 0.05 : 0.5) : 0.999999);
  const megaShinyFirstPity = { g: {}, s: {}, r: { slowbronite: 300 }, dry: { slowbronite: { n: 221, s: 105 } } };
  const pShFirst = PCP.predictRaid(altRoll, 'slowbronite', 300, 0.03, 0.1, megaShinyFirstPity, false, false);
  // k=300: shiny boss (0.05<0.1) at dry.s=105 -> 100% shiny stone drop;
  // k=301: normal boss at dry.n=221 (99.5% < 0.999999 -> miss, dry.n -> 222);
  // k=302: normal boss at dry.n=222 -> 100% normal stone drop!
  assert.deepEqual(plain(pShFirst.nextS), { left: 1, at: 300, g: 'slowbronite', sh: true });
  assert.deepEqual(plain(pShFirst.nextN), { left: 3, at: 302, g: 'slowbronite', sh: false });

  // Verify official MegaChapters agrees on both pity boundary transitions
  const wPity = createOfficialWorld(TRAINER, { g: {}, s: {}, r: { slowbronite: 300 }, dry: { slowbronite: { n: 221, s: 104 } } });
  const apiPity = wPity.a.MegaChapters;
  assert.equal(PCP.chapterOdds441(slowbro, wPity.a.Game.S.mega, live).n.rate, apiPity.gemChance('slowbronite', false));
  assert.equal(PCP.chapterOdds441(slowbro, wPity.a.Game.S.mega, live).s.rate, apiPity.gemChance('slowbronite', true));
  assert.equal(PCP.raidChance(0.03, 222, false, false), 1);
  assert.equal(PCP.raidChance(0.03, 105, true, false), 1);

  console.log(`PASS Part 2: dual-stone pity boundaries & 10-boss official replay (${normalFirst} normal-first, ${shinyFirst} shiny-first, 1 fixed-shiny)`);
}

async function testExistingRegressionContracts() {
  const pidgeot = live.raids.find(r => r.key === 'pidgeotite');
  const tPid = PCP.nextMegaHour('pidgeotite', DAY) + 60000;
  // forecast441 lockOnly isolation: other stone's dry is not projected
  const sIso = {
    trainer: TRAINER, lastTick: tPid, mons: [], team: [], stats: { battles: 5 },
    mega: { g: {}, s: {}, r: { pidgeotite: 43, other: 700 }, dry: { pidgeotite: { n: 29, s: 9 }, other: { n: 666, s: 777 } } },
    adv: { chapter: 0, nodes: [], zone: { id: 9070181, mch: 'pidgeotite' }, battle: { megaRaid: 'pidgeotite', enemies: [{ id: 70181 }] } }
  };
  const swLock = await readSaveWorker(sIso, true);
  assert.equal(swLock.mega.dry.other, undefined);
  assert.deepEqual(PCP.chapterOdds441(pidgeot, swLock.mega, live), PCP.chapterOdds441(pidgeot, sIso.mega, live));
  // sky481 pending/stale contract on missing lastTick or missing rule
  assert.equal(gameFx.bossWindow445({ ...sIso, lastTick: undefined }, pidgeot, tPid).pending, true);
  assert.equal(gameFx.bossWindow445(sIso, null, tPid).pending, true);
  console.log('PASS Part 3: existing forecast441/weather445/sky481 contracts preserved');
}

(async () => {
  await testAll9Discrepancies();
  await testDualStonePityAndOfficialReplay();
  await testExistingRegressionContracts();
  console.log('PASS live HUD, planner, lock-only and full projection');
})().catch(err => {
  console.error(err.stack);
  process.exitCode = 1;
});
