'use strict';
// Offline synthetic accounts only, using untracked public bundles supplied in
// dist (or the caller's fixture directory). Never load a profile or access the network.
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { execFileSync } = require('node:child_process');

const REPO = path.resolve(__dirname, '..');
const FIX=path.resolve(process.argv[2]||path.join(REPO,'dist'));
const BASE_REV='945151d';
const readText = file => fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
const plain = v => JSON.parse(JSON.stringify(v));
const gitShow = spec => execFileSync('git', ['-C', REPO, 'show', spec], {
  windowsHide: true, encoding: 'utf8', maxBuffer: 16 * 1024 * 1024
}).replace(/\r\n/g, '\n');

// =========================================================================
const current=name=>readText(path.join(REPO,'chrome',name));
const historical=name=>gitShow(BASE_REV+':chrome/'+name);
const baseSaveWorker=historical('save-worker.js');
const baseGame=historical('game.js');
const patchedCore=current('core.js'),patchedSaveWorker=current('save-worker.js');
// Syntax check both patched modules
new vm.Script(patchedCore, { filename: 'chrome/core.js (patched)' });
new vm.Script(patchedSaveWorker, { filename: 'chrome/save-worker.js (patched)' });

// VX487 is checked against the actual 945151d predictions in R1 below.
// Keep the separate VX486 ball-queue guard exact.
function extractSlice(src, startMarker, endMarker) {
  const a = src.indexOf(startMarker);
  const b = src.indexOf(endMarker, a);
  assert(a >= 0 && b > a, 'missing slice markers: ' + startMarker + ' .. ' + endMarker);
  return src.slice(a, b);
}
assert.equal(
  extractSlice(patchedSaveWorker, 'const shots218=D0.casino?.fly,stash486=', 'pageSave.casinoCount='),
  extractSlice(baseSaveWorker, 'const shots218=D0.casino?.fly,stash486=', 'pageSave.casinoCount=')
    .replace('&&shots218.length<=109', ''), // GAME761 includes balls in the tube.
  'VX486 pachi queue and free ball checks must be preserved'
);

// 1. Offline Official Game Loader (Dual Versions: 0.6.313 & 0.6.32)
// =========================================================================
const OFFICIAL_BUNDLES = [
  { label: '0.6.313-440', file: path.join(FIX, 'official', 'game440.js'), sha10: 'ed54d3cde5' },
  { label: '0.6.313-472', file: path.join(FIX, 'public472-app.js'), sha10: 'd2ae51c7ab' },
  { label: '0.6.32-478',  file: path.join(FIX, 'public478-app.js'), sha10: 'a209244c0e' },
  { label: '0.6.32-509', file: path.join(FIX, 'public509-app.js'), sha10: '84d26a2ecc' }
];

function loadOfficialApp(bundle) {
  const raw = fs.readFileSync(bundle.file);
  const sha = crypto.createHash('sha256').update(raw).digest('hex');
  assert.equal(sha.slice(0, 10), bundle.sha10, 'unexpected bundle hash for ' + bundle.label);
  const source = raw.toString('utf8');
  const cut = source.indexOf('}(),a.Tower=function()', source.indexOf('a.WorldBoss=function'));
  assert(cut > 0, 'expected WorldBoss -> Tower module boundary in ' + bundle.label);
  const noon = new Date(2026, 11, 24, 12).getTime();
  class FixtureDate extends Date {
    constructor(...args) { super(...(args.length ? args : [noon])); }
    static now() { return noon; }
  }
  const noop = () => {};
  const element = {
    style: {}, classList: { add: noop, remove: noop }, dataset: {},
    append: noop, appendChild: noop, addEventListener: noop, setAttribute: noop
  };
  const storage = { getItem: () => null, setItem: noop, removeItem: noop };
  const ctx = {
    Date: FixtureDate, LANG_PICK: { pref: 'fr', lang: 'fr', LANGS: ['fr'] },
    document: {
      addEventListener: noop, removeEventListener: noop,
      querySelector: () => null, querySelectorAll: () => [],
      createElement: () => element, body: element, head: element, documentElement: element
    },
    navigator: { language: 'fr', userAgent: 'offline-fixture', onLine: false },
    location: new URL('https://fixture.invalid/'),
    localStorage: storage, sessionStorage: storage,
    addEventListener: noop, removeEventListener: noop, dispatchEvent: noop,
    setInterval: noop, clearInterval: noop,
    setTimeout: f => setTimeout(f, 0), clearTimeout,
    requestAnimationFrame: noop, cancelAnimationFrame: noop,
    fetch: async () => { throw Error('offline'); },
    AbortController, performance, URL, URLSearchParams, TextEncoder, TextDecoder,
    atob, btoa, crypto: global.crypto, Node: class {}, CustomEvent: class {},
    structuredClone, matchMedia: () => ({ matches: false, addEventListener: noop })
  };
  ctx.window = ctx;
  ctx.self = ctx;
  vm.runInNewContext(source.slice(0, cut + 3) + ';globalThis.fixture=a;})();', ctx, {
    timeout: 10000, filename: path.basename(bundle.file)
  });
  return { A: ctx.fixture, sha, label: bundle.label };
}

// =========================================================================
// 2. In-Memory Planner, Save-Worker & Game Harnesses (read-only 945151d data)
// =========================================================================
const BASE_DATA = Object.fromEntries(
  ['species', 'bloc', 'boss', 'xp', 'evo', 'live', 'moves', 'taste', 'ug', 'farm', 'story', 'mega', 'wild', 'guides', 'rewards']
    .map(k => [k, JSON.parse(historical('data/' + k + '.json'))])
);
// The old client has six biomes. Keep its tables intact, adding only the
// missing opponents for themes the current planner can roll on later trips.
const DATA = structuredClone(BASE_DATA);
for (const [key, biome] of Object.entries(JSON.parse(current('data/ug.json')).biomes)) {
  DATA.ug.biomes[key] ??= biome;
}
const REWARDS_DATA = DATA.rewards;
const baseline = { read: historical, data: BASE_DATA, scripts: ['core.js', 'calc.js'] };
const candidate = { read: current, data: DATA, scripts: ['core.js', 'combat-core569.js', 'calc.js'] };

function loadScripts(ctx, build, ...extra) {
  for (const name of [...build.scripts, ...extra]) {
    vm.runInNewContext(build.read(name), ctx, { filename: 'chrome/' + name });
  }
}

function createPlannerRuntime(build = candidate) {
  const fixedNow = Date.parse('2026-12-24T12:00:00Z');
  class FixedDate extends Date {
    constructor(...a) { super(...(a.length ? a : [fixedNow])); }
    static now() { return fixedNow; }
  }
  const ctx = {
    self: null, console, Date: FixedDate, Math, JSON, Array, Object, Number, String,
    Boolean, RegExp, Error, TypeError, RangeError, Map, Set, WeakMap, Promise,
    Int32Array, Uint32Array, Float64Array, Float32Array, Uint8Array, Uint16Array,
    Intl, atob, btoa, setTimeout, clearTimeout
  };
  ctx.self = ctx;
  ctx.window = ctx;
  loadScripts(ctx, build, 'compute.js', 'tower.js');
  ctx.PCC.validateCombat(build.data);
  ctx.PCJ.setData(build.data);
  ctx.PCJ.setLate();
  return ctx;
}

function createSaveWorkerHarness(build = candidate) {
  const ctx = {
    self: null, console, Date, Math, JSON, Array, Object, Number, String,
    Boolean, RegExp, Error, Map, Set, WeakMap, Promise, setTimeout, clearTimeout,
    Intl, fetch: async () => ({ ok: false }),
    postMessage(m) { this.last = m; }
  };
  ctx.self = ctx;
  loadScripts(ctx, build, 'save-worker.js');
  const handler = ctx.__pcpCreateSaveProcessor(ctx);
  let seq = 0;
  async function sendRaw(rawStr, extra = {}) {
    ctx.last = null;
    await handler({
      data: {
        type: 'save', id: ++seq, raw: rawStr,
        rewards174: true, delta174: false, active: false,
        device: 'offline-test', pageHour221: 12, ...extra
      }
    });
    assert(ctx.last && ctx.last.type === 'result', 'save-worker error: ' + JSON.stringify(ctx.last));
    return ctx.last;
  }
  async function processSave(rawObj, extra = {}) {
    return plain(await sendRaw(JSON.stringify(rawObj), extra));
  }
  processSave.sendRawRef = sendRaw;
  return processSave;
}

function createDrops476Harness(coreSrc, gameSrc = baseGame) {
  let now = 100000;
  const db = {}, ss = {};
  const ctx = {
    Date: class extends Date { static now() { return now; } },
    get: async keys => {
      if (Array.isArray(keys)) return Object.fromEntries(keys.map(k => [k, db[k]]));
      if (typeof keys === 'string') return { [keys]: db[keys] };
      return db;
    },
    B: { storage: { local: { set: async x => Object.assign(db, x) } } },
    sessionStorage: {
      getItem: k => (Object.hasOwn(ss, k) ? ss[k] : null),
      setItem: (k, v) => { ss[k] = String(v); }
    },
    names: { ancient: '古代', volcanic: '火山', crystal: '水晶', flooded: '水没' },
    saveObject: null,
    saveSnapshot: null
  };
  ctx.self = ctx;
  vm.runInNewContext(coreSrc, ctx, { filename: 'chrome/core.js' });
  const i = gameSrc.indexOf("  const auditKey='pcp.ug.pending");
  const j = gameSrc.indexOf('  function stopPreview()', i);
  assert(i > 0 && j > i, 'expected auditKey..stopPreview block in chrome/game.js');
  vm.runInNewContext(
    gameSrc.slice(i, j) + ';this.wait=()=>auditQueue;this.show=a=>recent222=a;this.getForecasts=()=>forecasts;this.clearForecasts=()=>{forecasts={};saveForecasts()};',
    ctx
  );
  return {
    ctx, db,
    bumpNow: (d = 1) => (now += d),
    setNow: t => { now = t; },
    draw(owner, log = db.pcpUgAudit) {
      const node = { isConnected: true };
      ctx.show(log);
      ctx.stats222({ querySelector: () => node }, owner);
      return node.textContent;
    }
  };
}

const dexMap = (ids, except = []) =>
  Object.fromEntries(ids.filter(i => !except.includes(i)).map(i => [i, { caught: 1 }]));

const makeSlot = ({
  id, bay, theme = 'ancient', from = 1, start = 1000, end = 2000, recalled = null,
  floors = 2, at = [100, 200], loot = [[], []], mons, hp
}) => {
  const team = mons || [
    { id: 445, uid: id + '-a', level: 100, rank: 5 },
    { id: 149, uid: id + '-b', level: 100, rank: 5 },
    { id: 373, uid: id + '-c', level: 100, rank: 5 }
  ];
  const res = { floors, at, loot };
  if (hp) res.hp = hp;
  return { id, bay, theme, from, start, end, recalled, lm: 1.2, mons: team, res };
};

// =========================================================================
// 3. Main Offline Verification Suite
// =========================================================================
(async () => {
  const stats = {
    baseline: BASE_REV,
    versions: [],
    baselineDefectsReproduced: 0,
    multiRecallChecks: 0,
    unknownOffsetChecks: 0,
    continuousFossilChecks: 0,
    continuousGeodeChecks: 0,
    plateSettleChecks: 0,
    traceWorkerChecks: 0,
    towerEggChecks: 0,
    legacyRegressions: [],
    cacheChecks: 0
  };

  // -----------------------------------------------------------------------
  // 3a. Baseline 945151d Defect Reproduction (Proves Necessity of Joint Patch)
  // -----------------------------------------------------------------------
  const baseRt = createPlannerRuntime(baseline);
  {
    const baseWorker = createSaveWorkerHarness(baseline);

    // D1: Recalled slot fossils dropped in baseline save-worker
    const rawRec = {
      trainer: { id: 1, since: 2 }, mons: [], adv: { unlocked: 101, chapter: 101, badges: [] },
      travel: { to: Object.keys(REWARDS_DATA.by) }, dex: {}, fossilN: 901,
      under: {
        n: 4, slots: [
          makeSlot({
            id: 'b-rec', bay: 0, start: 1000, end: 1e7, recalled: 1000 + 150 * 2800,
            floors: 2, at: [100, 200],
            loot: [[{ k: 'fossil', id: 345, reg: 'hoenn', lv: 38 }], [{ k: 'fossil', id: 347, reg: 'hoenn', lv: 38 }]]
          })
        ]
      }
    };
    const outBaseRec = await baseWorker(rawRec);
    assert.deepEqual(outBaseRec.save.reward174.trips, [], 'baseline drops recalled slot fossils');
    stats.baselineDefectsReproduced++;

    // D2: >8 fossils truncated to 8 in baseline save-worker
    const rawMany = {
      trainer: { id: 1, since: 2 }, mons: [], adv: { unlocked: 101, chapter: 101, badges: [] },
      travel: { to: Object.keys(REWARDS_DATA.by) }, dex: {}, fossilN: 893,
      under: {
        n: 4, slots: [
          makeSlot({
            id: 'b-many', bay: 1, floors: 3, at: [100, 200, 300],
            loot: [
              Array.from({ length: 4 }, () => ({ k: 'fossil', id: 138, reg: 'kanto', lv: 30 })),
              Array.from({ length: 4 }, () => ({ k: 'fossil', id: 140, reg: 'kanto', lv: 30 })),
              Array.from({ length: 2 }, () => ({ k: 'fossil', id: 142, reg: 'kanto', lv: 30 }))
            ]
          }),
          makeSlot({ id: 'b-nobay', bay: undefined, floors: 1, at: [100], loot: [[{ k: 'fossil', id: 345, reg: 'hoenn', lv: 38 }]] })
        ]
      }
    };
    const outBaseMany = await baseWorker(rawMany);
    assert.equal(outBaseMany.save.reward174.trips[0][1].length, 8, 'baseline truncates fossils to 8');
    assert.notDeepEqual(
      outBaseMany.save.reward174.trips.map(t => t[0]),
      outBaseMany.snapshot.under.slots.map(x => x.bay),
      'baseline bay mismatch on unassigned slot'
    );
    const predBase = baseRt.PCP.rewards174(outBaseMany.snapshot, outBaseMany.save.reward174, REWARDS_DATA);
    assert.equal(predBase.fossilQueue, undefined, 'baseline has no fossilQueue');
    stats.baselineDefectsReproduced += 3;

    // D3: Baseline ugPreview does NOT fail-closed on seqKnown252=false or unchained offset>0 with plates remaining
    const rawUnk = {
      trainer: { id: 1, since: 2 }, mons: [], adv: { unlocked: 101, chapter: 101, badges: [] },
      travel: { to: Object.keys(REWARDS_DATA.by) }, dex: {}, seen: { 493: 1 },
      under: { slots: [], plates: {} } // missing n -> seqKnown252=false!
    };
    const snapBaseUnk = baseRt.PCP.slim(rawUnk);
    assert.equal(snapBaseUnk.under.seqKnown252, false);
    assert.notEqual(baseRt.PCP.ugPreview(snapBaseUnk, 150, 160, 0), null, 'baseline previews even when seqKnown252=false');
    rawUnk.under.n = 25;
    const snapBaseOpen = baseRt.PCP.slim(rawUnk);
    assert.notEqual(baseRt.PCP.ugPreview(snapBaseOpen, 150, 160, 1), null, 'baseline previews unchained offset=1 with plates open');
    stats.baselineDefectsReproduced += 2;

    // D4: Baseline save-worker emits NO ugTrace488
    const rawTrace = {
      trainer: { id: 7, since: 3 }, mons: [], adv: {}, dex: {},
      under: {
        n: 4, slots: [
          makeSlot({
            id: 'tr0', bay: 0, from: 25, start: 100001, end: 100100, floors: 26,
            at: [...Array(24).fill(0), 100, 200],
            mons: [1, 2, 3].map(uid => ({ uid, id: 100 + uid, level: 100 })),
            hp: Object.fromEntries([1, 2, 3].map(u => [u, [...Array(24).fill(1), 1, 0.75]])),
            loot: []
          })
        ]
      }
    };
    const outBaseTrace = await baseWorker(rawTrace, { rewards174: false });
    assert.equal(outBaseTrace.save.ugTrace488, undefined, 'baseline save-worker has no ugTrace488');
    stats.baselineDefectsReproduced++;
  }

  // -----------------------------------------------------------------------
  // 3b. Dual-Version Official Differential Suite (0.6.313 & 0.6.32)
  // -----------------------------------------------------------------------
  for (const bundle of OFFICIAL_BUNDLES) {
    const { A, label } = loadOfficialApp(bundle);
    const G = A.Game;
    const U = A.Underground;
    const L = A.CONFIG.UNDERGROUND.LOOT;
    const regionList = A.STORY.REGIONS.filter(r => r.key && r.dex && !r.follows);
    const allRegions = regionList.map(r => r.key);
    const plateTypes = Object.keys(L.PLATES);
    const kantoIds = REWARDS_DATA.by.kanto.ids;
    const hoennIds = REWARDS_DATA.by.hoenn.ids;
    const sinnohIds = REWARDS_DATA.by.sinnoh.ids;

    const rt = createPlannerRuntime();
    const PCP = rt.PCP;
    const saveWorker = createSaveWorkerHarness();

    function setup(unlocked = 101, opened = allRegions, trainer = { id: 1, since: 2 }) {
      const s = G.reset();
      Object.assign(s, {
        trainer: { ...s.trainer, ...trainer },
        adv: { ...s.adv, unlocked, chapter: unlocked, badges: [] },
        travel: { to: opened.slice() },
        under: { n: 0, geodes: [1, 1, 1, 1, 1], slots: [], opened: [0, 0, 0, 0, 0] },
        mega: { g: {}, s: {} }
      });
      for (const r of regionList) r.open = opened.includes(r.key);
      return s;
    }

    // ---------------------------------------------------------------------
    // Independently rounded receipt items and bay-specific plate conversions.
    if(label==='0.6.32-509'){
      const plate=t=>({k:'plate',type:'fire',t});
      let checks=0;
      for(const owned of [false,true])for(const order of [[0,1],[1,0]]){
        const s=setup();s.seen[493]=1;s.under.extra=2;s.under.plates=owned?{fire:1}:{};
        s.under.slots=[2,0,1].map(bay=>makeSlot({id:'b'+bay,bay,recalled:bay===2?1001:null,
          loot:[[plate(bay?3:0),{k:'geode',t:bay}],[plate(2)]]}));
        const {snapshot}=await saveWorker(s);
        const original=JSON.stringify(snapshot);
        const known=PCP.ugKnownSettlement252(snapshot,[99,order[0],order[0]]);
        assert.deepEqual(plain(known.order),order);
        assert.deepEqual(plain(PCP.ugKnownSettlement252(snapshot).order),[0,1]);
        assert.equal(known.orderSensitive,!owned);
        assert.deepEqual(plain(known.duplicatePlates),owned?[]:['fire']);
        assert.equal(JSON.stringify(snapshot),original);
        const geo=[0,0,0,0,0];
        for(const row of known.rows){
          const got=U.collect('b'+row.bay).loot;
          assert.deepEqual(plain(row.geo),plain(got.geodes));
          assert.deepEqual(plain(row.plates),plain(got.plates));
          got.geodes.forEach((v,i)=>geo[i]+=v);checks++;
        }
        assert.deepEqual(plain(known.total.geo),geo);
      }
      const item=id=>({k:'item',id});
      for(const fb of [undefined,0,-.01,.501,.1,.5]){
        const s=setup();s.under.extra=1;
        s.under.slots=[0,1].map(bay=>({...makeSlot({id:'i'+bay,bay,from:2,
          loot:[[item('skip')],[item('rare-candy'),item('a'),item('a'),item('b'),{k:'money',n:7},{k:'shards',n:3}],[item('skip')]]}),fb}));
        const snap=(await saveWorker(s)).snapshot;
        const rate=fb>0&&fb<=.5?fb:0;
        assert.equal(snap.under.slots[0].fb,rate);
        const {total,rows}=PCP.ugKnownSettlement252(snap);
        assert.equal(rows.length,2);
        for(const row of rows){
          assert.deepEqual(plain(row.base.items),{'rare-candy':1,a:2,b:1});
          assert.equal(row.candy,row.items['rare-candy']);
          assert.equal(row.money,7*(1+rate));
          assert.equal(row.shards,3*(1+rate));
          assert.equal(row.items.a,2*(1+rate));
        }
        for(const [n,read] of [[7,t=>t.money],[3,t=>t.shards],[1,t=>t.candy],[2,t=>t.items.a],[1,t=>t.items.b]]){
          assert.equal(read(total.min),2*Math.floor(n*(1+rate)));
          assert.equal(read(total.max),2*Math.ceil(n*(1+rate)));
          assert.equal(read(total),2*n*(1+rate));
        }
      }
      const s=setup();s.seen[493]=1;
      const team=[64602,373,716].map((id,i)=>({id,uid:'m'+i,level:100,rank:5,shiny:i===1,xp:0}));
      const res=await U.simulate(team,U.themeOf('ancient'),150,0);
      const fb=Math.max(...A.CONFIG.FRIENDS.LOOT);
      s.under.slots=[{id:'bonus',bay:0,theme:'ancient',from:150,start:1000,end:1e9,lm:1.2,mons:team,res,fb}];
      const row=PCP.ugKnownSettlement252(PCP.slim(s)).rows[0];
      const control=plain(s.under.slots[0]);delete control.fb;
      const got=U.collect('bonus').loot;
      const fresh=setup();fresh.seen[493]=1;fresh.under.slots=[control];
      const raw=U.collect('bonus').loot;
      assert.deepEqual(plain(row.base.items),plain(raw.items));
      assert.deepEqual(plain(row.geo),plain(got.geodes));
      assert.equal(row.fossils,got.fossils.length);
      for(const key of ['money','shards',...Object.keys(raw.items)]){
        const read=t=>t.items[key]??t[key];
        assert.equal(read(row),read(raw)*(1+fb));
        assert([read(row.min),read(row.max)].includes(read(got)));
      }
      console.log('receipt514 OK',{checks,bonusCases:6,fb,itemTypes:Object.keys(raw.items).length});
    }
    // Section A: 多队召回 (Multi-Team Recall + Active Mixed Scenarios)
    // ---------------------------------------------------------------------
    {
      // A1. 4-team simultaneous recall matrix:
      //   bay 0: recalled mid-run (clears floor 1 #138 -> completes Kanto, floor 2 #142 NOT cleared)
      //   bay 1: recalled BEFORE floor 1 -> 0 cleared floors, 0 fossils, omitted from trips
      //   bay undefined (assigned 2): recalled at exact boundary at[0]*2800 -> clears 1 Hoenn #345 (completes Hoenn)
      //   bay 3: recalled from=150 (polluted pre-start floors + real U.simulate) -> exact cleared floors only
      const team150 = [64602, 373, 716].map((id, i) => ({ id, uid: 'mr150-' + i, level: 100, rank: 5, shiny: i === 1, xp: 0 }));
      const sSimTmp = setup();
      const sim150 = await U.simulate(team150, U.themeOf('ancient'), 150, 0);
      const firstFossilIdx = sim150.loot.findIndex((fl, idx) => idx >= 149 && fl.some(x => x.k === 'fossil'));
      assert(firstFossilIdx >= 149, label + ' expected fossil in sim150');

      const buildMultiRecall = () => {
        const s = setup();
        s.seen[493] = 1;
        s.dex = { ...dexMap(kantoIds, [138]), ...dexMap(hoennIds, [345]) };
        s.fossilN = 632; // +2 -> 634 is doubled-only shiny!
        s.mons = [{ id: 49301, uid: 'mr-arc', level: 100, rank: 5 }];
        s.under.extra = 3;
        s.under.slots = [
          makeSlot({
            id: 'mr0', bay: 0, start: 1000, end: 1e8, recalled: 1000 + 150 * 2800,
            floors: 2, at: [100, 200],
            loot: [
              [{ k: 'geode', t: 2 }, { k: 'plate', type: 'fire', t: 2 }, { k: 'fossil', id: 138, reg: 'kanto', lv: 30 }],
              [{ k: 'fossil', id: 142, reg: 'kanto', lv: 30 }]
            ]
          }),
          makeSlot({
            id: 'mr1', bay: 1, start: 2000, end: 1e8, recalled: 2000 + 50 * 2800,
            floors: 2, at: [100, 200],
            loot: [[{ k: 'geode', t: 4 }, { k: 'fossil', id: 140, reg: 'kanto', lv: 30 }], [{ k: 'fossil', id: 142, reg: 'kanto', lv: 30 }]]
          }),
          makeSlot({
            id: 'mr2', bay: undefined, start: 3000, end: 1e8, recalled: 3000 + 100 * 2800,
            floors: 2, at: [100, 200],
            loot: [
              [{ k: 'fossil', id: 345, reg: 'hoenn', lv: 38 }, { k: 'fossil', id: 347, reg: 'hoenn', lv: 38 }],
              [{ k: 'fossil', id: 138, reg: 'kanto', lv: 30 }]
            ]
          }),
          {
            id: 'mr3', bay: 3, theme: 'ancient', from: 150, start: 10000, end: 1e9,
            recalled: 10000 + sim150.at[firstFossilIdx] * 2800, lm: 1.2,
            mons: structuredClone(team150), res: structuredClone(sim150)
          }
        ];
        return s;
      };

      const outMR = await saveWorker(buildMultiRecall());
      // All 4 slots are recalled -> ugTrace488 must be absent, ugKnownSettlement252 must be empty (不含召回)
      assert.equal(outMR.save.ugTrace488, undefined, label + ' recalled slots must NOT emit ugTrace488');
      assert.equal(PCP.ugKnownSettlement252(outMR.snapshot).rows.length, 0, label + ' settlement excludes recalled');
      // Bay assignment parity: mr0->0, mr1->1, mr2->2, mr3->3; mr1 has 0 cleared fossils so trips has [0, 2, 3]
      assert.deepEqual(outMR.snapshot.under.slots.map(x => x.bay), [0, 1, 2, 3]);
      assert.equal(outMR.snapshot.under.slots[1].loot.fossils, 0);
      assert.deepEqual(outMR.snapshot.under.slots[1].loot.geodes, [0, 0, 0, 0, 0]);
      assert.deepEqual(outMR.save.reward174.trips.map(t => t[0]), [0, 2, 3]);

      const predMR = PCP.rewards174(outMR.snapshot, outMR.save.reward174, REWARDS_DATA);
      assert.equal(predMR.fossilQueue.orders.length, 6, '3 fossil-bearing recalled bays => 3! = 6 permutations');
      // Verify ALL 6 permutations against REAL U.collect()!
      for (const ord of predMR.fossilQueue.orders) {
        const sReal = buildMultiRecall();
        const cEmpty = U.collect('mr1');
        assert.equal(cEmpty.floor, 0);
        assert.equal(cEmpty.loot.fossils.length, 0);
        assert.deepEqual(plain(cEmpty.loot.geodes), [0, 0, 0, 0, 0]);

        const actualBays = [];
        for (const bay of ord.order) {
          const from = sReal.fossilN;
          const col = U.collect('mr' + bay);
          actualBays.push({
            bay, from, to: sReal.fossilN,
            items: plain(col.loot.fossils.map(f => [f.mon.id, !!f.mon.shiny])),
            shinies: col.loot.fossils.filter(f => f.mon.shiny).length
          });
        }
        assert.deepEqual(plain(ord.bays), actualBays, label + ' multi-recall perm mismatch: ' + ord.order);
        assert.equal(ord.next, sReal.fossilN);
      }
      stats.multiRecallChecks += 6;

      // A2. Mixed 2 recalled + 2 active slots (including unassigned active bay with hp trace & recalled<start)
      const buildMixedRecall = () => {
        const s = setup();
        s.dex = dexMap(kantoIds, [138]);
        s.fossilN = 633;
        s.under.extra = 3;
        s.under.slots = [
          makeSlot({
            id: 'mx0', bay: 0, start: 5000, end: 1e7, recalled: 4000, // recalled < start -> 0 floors!
            floors: 2, at: [0, 100],
            loot: [[{ k: 'fossil', id: 140, reg: 'kanto', lv: 30 }], []]
          }),
          makeSlot({
            id: 'mx1', bay: 1, start: 1000, end: 1e7, recalled: 1000 + 150 * 2800,
            floors: 2, at: [100, 200],
            loot: [[{ k: 'fossil', id: 138, reg: 'kanto', lv: 30 }], [{ k: 'fossil', id: 142, reg: 'kanto', lv: 30 }]]
          }),
          makeSlot({
            id: 'mx2', bay: undefined, from: 2, start: 2000, end: 3000, floors: 3,
            at: [0, 100, 200],
            mons: [11, 12, 13].map(uid => ({ uid, id: 100 + uid, level: 100 })),
            hp: Object.fromEntries([11, 12, 13].map(u => [u, [1, 0.9, 0.5]])),
            loot: [
              [{ k: 'fossil', id: 345, reg: 'hoenn', lv: 38 }], // pre-start floor 1 ignored!
              [{ k: 'geode', t: 3 }, { k: 'fossil', id: 140, reg: 'kanto', lv: 30 }],
              [{ k: 'geode', t: 2 }],
              [{ k: 'fossil', id: 347, reg: 'hoenn', lv: 38 }]  // trailing floor 4 ignored!
            ]
          })
        ];
        return s;
      };
      const objMx=buildMixedRecall();
      const outMx=await saveWorker(objMx,{trace499:[[PCP.ugOwner(PCP.slim(objMx)),2,1000]]});
      // mx0->0 (0 fossils, recalled), mx1->1 (1 fossil, recalled), mx2->2 (active, unassigned->2, 1 fossil, WITH trace!)
      assert.deepEqual(outMx.snapshot.under.slots.map(x => x.bay), [0, 1, 2]);
      assert.deepEqual(outMx.save.reward174.trips, [[1, [[138, 'kanto']]], [2, [[140, 'kanto']]]]);
      // ugTrace488 must contain ONLY active slot mx2 with normalized bay=2 and rows starting at from=2 (index 1..2)!
      assert.deepEqual(outMx.save.ugTrace488, [{ bay: 2, start: 2000, rows: [[100, 90, 90, 90], [200, 50, 50, 50]] }]);
      const predMx = PCP.rewards174(outMx.snapshot, outMx.save.reward174, REWARDS_DATA);
      assert.equal(predMx.fossilQueue.orderSensitive, true);
      assert.deepEqual(plain(predMx.fossilQueue.best.order), [1, 2]);
      assert.equal(predMx.fossilQueue.best.shinies, 1);

      const sMxReal = buildMixedRecall();
      assert.equal(U.collect('mx0').loot.fossils.length, 0);
      const cmx1 = U.collect('mx1'), cmx2 = U.collect('mx2');
      assert.deepEqual(plain(cmx1.loot.fossils.map(f => [f.mon.id, !!f.mon.shiny])), [[138, false]]);
      assert.deepEqual(plain(cmx2.loot.fossils.map(f => [f.mon.id, !!f.mon.shiny])), [[140, true]]);
      stats.multiRecallChecks += 2;
    }

    // ---------------------------------------------------------------------
    // Section B: 未知偏移 (Unknown Seq / Unknown Offset / Plate Exhaustion)
    // ---------------------------------------------------------------------
    {
      const team0 = [64602, 373, 716].map((id, i) => ({ id, uid: i + 1, level: 100, rank: 5, shiny: i === 1, xp: 0 }));
      const team1 = [445, 149, 248].map((id, i) => ({ id, uid: i + 10, level: 100, rank: 5, shiny: false, xp: 0 }));
      const team2 = [376, 289, 130].map((id, i) => ({ id, uid: i + 20, level: 100, rank: 5, shiny: false, xp: 0 }));
      const seq = 25;

      // B1. seqKnown252 === false (missing/invalid S.under.n) MUST fail closed for offset=0, offset>0, and ugPreviewChain!
      for (const badSeq of [undefined, null, -1, 1.5, NaN, '25']) {
        const sUnk = setup();
        sUnk.under.n = badSeq;
        const snapUnk = PCP.slim(sUnk);
        assert.equal(snapUnk.under.seqKnown252, false, label + ' badSeq=' + String(badSeq));
        assert.equal(PCP.ugPreview(snapUnk, 150, 180, 0), null, label + ' seqKnown252=false offset=0 -> null');
        assert.equal(PCP.ugPreview(snapUnk, 150, 180, 1), null, label + ' seqKnown252=false offset=1 -> null');
        assert.equal(PCP.ugPreviewChain(snapUnk, [{ start: 150, last: 180 }]), null, label + ' chain seqKnown252=false -> null');
        assert.equal(PCP.ugPreviewChain(snapUnk, []), null, label + ' empty chain seqKnown252=false -> null');
        stats.unknownOffsetChecks++;
      }

      // B2. Invalid / non-integer / negative / overflow offsets MUST fail closed!
      const sBase = setup();
      sBase.seen[493] = 1;
      sBase.under.n = seq;
      sBase.under.plates = Object.fromEntries(plateTypes.slice(0, 16).map(k => [k, 1])); // 1 plate remaining
      sBase.mons = [...structuredClone(team0), ...structuredClone(team1), ...structuredClone(team2)];
      const snap1Left = PCP.slim(sBase);

      for (const badOffset of [-1, 1.5, NaN, null, '1', Infinity, Number.MAX_SAFE_INTEGER]) {
        assert.equal(PCP.ugPreview(snap1Left, 150, 180, badOffset), null, label + ' badOffset=' + String(badOffset));
        stats.unknownOffsetChecks++;
      }
      // Invalid explicit plateRemaining or unknown plateRemaining252 when plateOpen=true
      for (const badRem of [-1, 1.5, NaN, null, '0']) {
        assert.equal(PCP.ugPreview(snap1Left, 150, 180, 0, badRem), null, label + ' badRem=' + String(badRem));
        stats.unknownOffsetChecks++;
      }
      assert.equal(
        PCP.ugPreview({ ...snap1Left, under: { ...snap1Left.under, plateRemaining252: null } }, 150, 180, 0),
        null, label + ' unknown plateRemaining252 fails closed'
      );
      assert.equal(
        PCP.ugPreviewChain({ ...snap1Left, under: { ...snap1Left.under, plateRemaining252: null } }, [{ start: 150, last: 180 }]),
        null, label + ' chain unknown plateRemaining252 fails closed'
      );
      assert.equal(PCP.ugPreviewChain(snap1Left, [{ start: 150, last: NaN }]), null);
      assert.deepEqual(plain(PCP.ugPreviewChain(snap1Left, [])), []);
      stats.unknownOffsetChecks += 2;

      // B3. CE-U3: Unchained offset>0 with plateOpen && plateRemaining252>0 fails closed; ugPreviewChain matches official bit-for-bit!
      const res0 = await U.simulate(team0, U.themeOf('ancient'), 150, seq);
      const sum0 = U.lootSum({ res: res0 }, res0.floors);
      assert.equal(sum0.plates.length, 1);
      sBase.under.slots = [{ id: 'u0', bay: 0, theme: 'ancient', from: 150, mons: team0, res: res0 }];
      sBase.under.n = seq + 1;
      const res1 = await U.simulate(team1, U.themeOf('ancient'), 150, seq + 1);
      const sum1 = U.lootSum({ res: res1 }, res1.floors);

      assert.equal(PCP.ugPreview(snap1Left, 150, res1.floors, 1), null, label + ' unchained offset=1 fails closed');
      assert.equal(PCP.ugPreview(snap1Left, 150, res1.floors, 2), null, label + ' unchained offset=2 fails closed');

      const chain2 = PCP.ugPreviewChain(snap1Left, [
        { start: 150, last: res0.floors },
        { start: 150, last: res1.floors }
      ]);
      assert.deepEqual(plain(chain2[0].geo), Array.from(sum0.geodes));
      assert.equal(chain2[0].plateRolls, 1);
      assert.deepEqual(plain(chain2[1].geo), Array.from(sum1.geodes));
      assert.equal(chain2[1].plateRolls, 0);

      // Warm cache verification: re-running ugPreviewChain must simulate 0 extra floors!
      const floorsBefore = PCP.forecastStats100().floors;
      const chain2Warm = PCP.ugPreviewChain(snap1Left, [
        { start: 150, last: res0.floors },
        { start: 150, last: res1.floors }
      ]);
      assert.equal(PCP.forecastStats100().floors, floorsBefore, label + ' warm ugPreviewChain spends 0 floors');
      assert.deepEqual(plain(chain2Warm), plain(chain2));
      stats.cacheChecks++;
      stats.unknownOffsetChecks += 2;

      // B4. 3-wave chain (2 plates left -> 1, 1, 0) matches official U.simulate bit-for-bit
      const s3w = setup();
      s3w.seen[493] = 1;
      s3w.under.n = seq;
      s3w.under.plates = Object.fromEntries(plateTypes.slice(0, 15).map(k => [k, 1]));
      s3w.mons = [...structuredClone(team0), ...structuredClone(team1), ...structuredClone(team2)];
      const snap2Left = PCP.slim(s3w);
      const w0 = await U.simulate(team0, U.themeOf('ancient'), 150, seq);
      s3w.under.slots.push({ id: 'w0', bay: 0, theme: 'ancient', from: 150, mons: team0, res: w0 });
      s3w.under.n = seq + 1;
      const w1 = await U.simulate(team1, U.themeOf('ancient'), 150, seq + 1);
      s3w.under.slots.push({ id: 'w1', bay: 1, theme: 'ancient', from: 150, mons: team1, res: w1 });
      s3w.under.n = seq + 2;
      const w2 = await U.simulate(team2, U.themeOf('ancient'), 150, seq + 2);
      const chain3 = PCP.ugPreviewChain(snap2Left, [
        { start: 150, last: w0.floors },
        { start: 150, last: w1.floors },
        { start: 150, last: w2.floors }
      ]);
      assert.deepEqual(plain(chain3[0].geo), Array.from(U.lootSum({ res: w0 }, w0.floors).geodes));
      assert.deepEqual(plain(chain3[1].geo), Array.from(U.lootSum({ res: w1 }, w1.floors).geodes));
      assert.deepEqual(plain(chain3[2].geo), Array.from(U.lootSum({ res: w2 }, w2.floors).geodes));
      assert.deepEqual(plain(chain3.map(x => x.plateRolls)), [1, 1, 0]);
      stats.unknownOffsetChecks++;

      // B5. Offset>0 allowed when plateOpen=false OR plateRemaining252=0 (including reserved via Arceus form)
      for (const mode of ['closed', 'exhausted', 'arceus-exhausted']) {
        const sn = setup();
        sn.under.n = seq;
        if (mode === 'exhausted') {
          sn.seen[493] = 1;
          sn.under.plates = Object.fromEntries(plateTypes.map(k => [k, 1]));
        } else if (mode === 'arceus-exhausted') {
          sn.seen[493] = 1;
          sn.under.plates = Object.fromEntries(plateTypes.slice(1).map(k => [k, 1]));
          sn.mons = [{ id: 49301, uid: 'arc0', level: 100, rank: 5 }]; // fire Arceus reserves last plate!
        }
        const snapN = PCP.slim(sn);
        const rOff1 = await U.simulate(team1, U.themeOf('ancient'), 150, seq + 1);
        const sOff1 = U.lootSum({ res: rOff1 }, rOff1.floors);
        const pOff1 = PCP.ugPreview(snapN, 150, rOff1.floors, 1);
        assert(pOff1, label + ' offset=1 allowed for mode=' + mode);
        assert.deepEqual(plain(pOff1.geo), Array.from(sOff1.geodes));
        assert.equal(pOff1.plateRolls, 0);
        stats.unknownOffsetChecks++;
      }
    }

    // ---------------------------------------------------------------------
    // Section C: 化石晶洞连续领取 (Continuous Fossil & Geode Claiming #75/#76)
    // ---------------------------------------------------------------------
    {
      // C1. Step-by-step continuous multi-bay claiming (fossils + geodes + plates + recalled + >8 fossils!)
      //     At EVERY claim step, re-run saveWorker + rewards174 and assert exact parity with initial forecast
      //     AND official U.collect() + step-by-step U.openGeode() across all 5 tiers!
      const sCont = setup();
      sCont.seen[493] = 1;
      sCont.dex = dexMap(sinnohIds, [408]);
      sCont.fossilN = 633; // 634 is doubled-only shiny!
      sCont.under.geodes = [0, 0, 0, 0, 0];
      sCont.under.opened = [3, 2, 1, 4, 0];
      sCont.under.stoneDry = 9;
      sCont.under.n = 25;
      sCont.under.extra = 3;
      sCont.mons = [{ id: 49301, uid: 'c-arc-fire', level: 100, rank: 5 }];
      sCont.under.plates = Object.fromEntries(plateTypes.filter(t => t !== 'fire' && t !== 'fairy').map(k => [k, 1]));
      sCont.under.slots = [
        // bay 1: recalled after floor 1 -> revives #408 (completes Sinnoh) + converts fire plate to tier-3 geode + 1 direct tier-3 geode
        makeSlot({
          id: 'c0', bay: 1, start: 1000, end: 1e8, recalled: 1000 + 150 * 2800,
          floors: 2, at: [100, 200],
          loot: [
            [{ k: 'geode', t: 3 }, { k: 'plate', type: 'fire', t: 3 }, { k: 'fossil', id: 408, reg: 'sinnoh', lv: 15 }],
            [{ k: 'fossil', id: 410, reg: 'sinnoh', lv: 15 }]
          ]
        }),
        // unassigned -> bay 0: active with 10 fossils (first is #410 -> shiny at 634!) + 1 fairy plate + direct geodes [1,1,1,0,2]
        // Keep <=4 drops per non-guard floor to match official Ne() per-floor drop validation!
        makeSlot({
          id: 'c1', bay: undefined, floors: 5, at: [100, 200, 300, 400, 500],
          loot: [
            [{ k: 'geode', t: 0 }, { k: 'geode', t: 1 }, { k: 'fossil', id: 410, reg: 'sinnoh', lv: 15 }, { k: 'fossil', id: 410, reg: 'sinnoh', lv: 15 }],
            [{ k: 'geode', t: 2 }, { k: 'geode', t: 4 }, { k: 'plate', type: 'fairy', t: 4 }],
            [{ k: 'geode', t: 4 }, { k: 'fossil', id: 138, reg: 'kanto', lv: 30 }, { k: 'fossil', id: 138, reg: 'kanto', lv: 30 }],
            [{ k: 'fossil', id: 138, reg: 'kanto', lv: 30 }, { k: 'fossil', id: 138, reg: 'kanto', lv: 30 }, { k: 'fossil', id: 140, reg: 'kanto', lv: 30 }],
            [{ k: 'fossil', id: 140, reg: 'kanto', lv: 30 }, { k: 'fossil', id: 140, reg: 'kanto', lv: 30 }, { k: 'fossil', id: 140, reg: 'kanto', lv: 30 }],
            [{ k: 'fossil', id: 142, reg: 'kanto', lv: 30 }] // trailing floor 6 ignored!
          ]
        }),
        // bay 2: active with duplicate fairy plate -> converts to tier-4 geode + direct tier-4 geode!
        makeSlot({
          id: 'c2', bay: 2, floors: 1, at: [100],
          loot: [[{ k: 'geode', t: 4 }, { k: 'plate', type: 'fairy', t: 4 }, { k: 'fossil', id: 345, reg: 'hoenn', lv: 38 }]]
        })
      ];

      // Step 0: Initial prediction before any collection
      const out0 = await saveWorker(sCont);
      assert.deepEqual(out0.snapshot.under.slots.map(x => x.bay), [1, 0, 2]);
      assert.deepEqual(out0.save.reward174.trips.map(t => t[0]), [1, 0, 2]);
      const pred0 = PCP.rewards174(out0.snapshot, out0.save.reward174, REWARDS_DATA);
      assert.equal(pred0.fossilQueue.orderSensitive, true);
      assert.equal(pred0.fossilQueue.orders.length, 6);
      assert.deepEqual(plain(pred0.fossilQueue.best.order.slice(0, 2)), [1, 0]);
      assert.deepEqual(plain(pred0.fossilQueue.best.shinyIds), [410]);
      const known0 = PCP.ugKnownSettlement252(out0.snapshot);
      // Active c1 ([1,1,1,0,2] + fairy plate) + c2 ([0,0,0,0,1] + dup fairy -> +1 t4) = [1,1,1,0,4]
      assert.deepEqual(plain(known0.total.geo), [1, 1, 1, 0, 4]);

      // Warm fossilQueue cache check: 0 extra RNG draws!
      const drawsBefore = PCP.rewardStats174.draws;
      const pred0Warm = PCP.rewards174(out0.snapshot, out0.save.reward174, REWARDS_DATA);
      assert.equal(PCP.rewardStats174.draws, drawsBefore, label + ' warm fossilQueue spends 0 draws');
      assert.deepEqual(plain(pred0Warm.fossilQueue), plain(pred0.fossilQueue));
      stats.cacheChecks++;

      // Step 1: Collect c0 (recalled bay 1) -> Sinnoh completes, fossilN 633 -> 634, geodes += [0,0,0,2,0]
      const col0 = U.collect('c0');
      assert.deepEqual(plain(col0.loot.fossils.map(f => [f.mon.id, !!f.mon.shiny])), plain(pred0.fossilQueue.best.bays[0].items));
      assert.deepEqual(plain(col0.loot.geodes), [0, 0, 0, 2, 0]);
      assert.equal(sCont.fossilN, 634);
      const out1 = await saveWorker(sCont);
      const pred1 = PCP.rewards174(out1.snapshot, out1.save.reward174, REWARDS_DATA);
      assert(pred1.double.includes('sinnoh'), label + ' Sinnoh now in double after step 1');
      assert.deepEqual(plain(pred1.active.find(a => a.bay === 0).first), plain(pred0.fossilQueue.best.bays[1].items));
      assert.equal(pred1.active.find(a => a.bay === 0).first[0][1], true, 'first fossil #410 is shiny at 634');

      // Step 2: Collect c1 (bay 0, 10 fossils) -> fossilN 634 -> 644, fairy plate acquired, geodes += [1,1,1,0,2]
      const col1 = U.collect('c1');
      assert.equal(col1.loot.fossils.length, 10);
      assert.deepEqual(plain(col1.loot.fossils.map(f => [f.mon.id, !!f.mon.shiny])), plain(pred0.fossilQueue.best.bays[1].items));
      assert.deepEqual(plain(col1.loot.plates), ['fairy']);
      assert.equal(sCont.fossilN, 644);
      const out2 = await saveWorker(sCont);
      const pred2 = PCP.rewards174(out2.snapshot, out2.save.reward174, REWARDS_DATA);
      assert.deepEqual(plain(pred2.active[0].first), plain(pred0.fossilQueue.best.bays[2].items));
      const known2 = PCP.ugKnownSettlement252(out2.snapshot);
      // c2 now sees fairy in ownPlates -> plateGeodes=[0,0,0,0,1], direct geodes=[0,0,0,0,1], total=[0,0,0,0,2]
      assert.deepEqual(plain(known2.total.geo), [0, 0, 0, 0, 2]);
      assert.deepEqual(plain(out2.snapshot.under.slots[0].loot.geodes), [0, 0, 0, 0, 1]);
      assert.deepEqual(plain(out2.snapshot.under.slots[0].loot.plateGeodes), [0, 0, 0, 0, 1]);

      // Step 3: Collect c2 (bay 2) -> fossilN 644 -> 645, duplicate fairy converts -> geodes += [0,0,0,0,2]
      const col2 = U.collect('c2');
      assert.deepEqual(plain(col2.loot.fossils.map(f => [f.mon.id, !!f.mon.shiny])), plain(pred0.fossilQueue.best.bays[2].items));
      assert.deepEqual(plain(col2.loot.geodes), [0, 0, 0, 0, 2]);
      assert.equal(sCont.fossilN, pred0.fossilQueue.best.next);
      assert.deepEqual(plain(sCont.under.geodes), [1, 1, 1, 2, 4]);
      stats.continuousFossilChecks += 3;

      // Step 4: Continuous geode opening across ALL 5 tiers (step-by-step re-predicting after EVERY single geode!)
      // Add extra tier-4 geodes so we also traverse at least one real Mega Stone drop & dry reset!
      sCont.under.geodes[4] += 26; // total 30 tier-4 geodes
      let sawStoneDrop = false;
      for (const tier of [0, 1, 2, 3, 4]) {
        while (sCont.under.geodes[tier] > 0) {
          const outG = await saveWorker(sCont);
          const predG = PCP.rewards174(outG.snapshot, outG.save.reward174, REWARDS_DATA);
          const row = predG.rows.find(r => r.tier === tier);
          assert.equal(row.have, sCont.under.geodes[tier]);
          const expectedGem = row.gems[0];
          const expectedStone = tier === 4 && predG.stones[0]?.at === 1 ? predG.stones[0] : null;
          const actual = U.openGeode(tier, true);
          assert.equal(actual.key, expectedGem, label + ' continuous openGeode tier=' + tier);
          if (expectedStone) {
            assert(actual.stone, label + ' expected mega stone drop at dry=' + predG.dry);
            assert.equal(REWARDS_DATA.stones.indexOf(actual.stone.key), expectedStone.id);
            assert.equal(!!actual.stone.shiny, !!expectedStone.sh);
            assert.equal(sCont.under.stoneDry, 0, label + ' stoneDry reset after stone drop');
            sawStoneDrop = true;
          } else if (tier === 4) {
            assert.equal(actual.stone || null, null, label + ' unexpected mega stone drop');
          }
          stats.continuousGeodeChecks++;
        }
      }
      assert(sawStoneDrop, label + ' continuous tier-4 opening must exercise real Mega Stone drop & dry reset');

      // C2. 5-bay (>4 fallback) + 24-fossil single-bay + all 5 fossil regions + promo 90125 + Castform 35101 + invalid fossilN
      {
        const s5 = setup();
        s5.fossilN = 880;
        s5.under.extra = 3;
        s5.under.slots = [4, 2, 0, 3, 1].map(bay => makeSlot({
          id: 'f5-' + bay, bay, floors: 1, at: [100],
          loot: [[{ k: 'fossil', id: 138, reg: 'kanto', lv: 30 }]]
        }));
        const o5 = await saveWorker(s5);
        const p5 = PCP.rewards174(o5.snapshot, o5.save.reward174, REWARDS_DATA);
        assert.equal(p5.fossilQueue.orders.length, 3, '>4 bays uses bounded [input, byBay, rev]');
        assert.equal(p5.fossilQueue.total, 5);
        stats.continuousFossilChecks++;

        const s24 = setup();
        s24.fossilN = 880; // index 21 -> 901 is shiny!
        s24.under.slots = [makeSlot({
          id: 'big24', bay: 0, floors: 6, at: [100, 200, 300, 400, 500, 600],
          loot: Array.from({ length: 6 }, () => Array.from({ length: 4 }, () => ({ k: 'fossil', id: 345, reg: 'hoenn', lv: 38 })))
        })];
        const o24 = await saveWorker(s24);
        const p24 = PCP.rewards174(o24.snapshot, o24.save.reward174, REWARDS_DATA);
        const c24 = U.collect('big24');
        assert.equal(c24.loot.fossils.length, 24);
        assert.deepEqual(plain(p24.active[0].first), plain(c24.loot.fossils.map(f => [f.mon.id, !!f.mon.shiny])));
        assert.equal(p24.active[0].first[21][1], true);
        stats.continuousFossilChecks++;

        for (const [reg, f1, f2, lv] of [
          ['kanto', 138, 140, 30], ['hoenn', 345, 347, 38], ['sinnoh', 408, 410, 15],
          ['unova', 564, 566, 25], ['kalos', 696, 698, 26]
        ]) {
          const mk = () => {
            const s = setup();
            s.dex = dexMap(REWARDS_DATA.by[reg].ids, [f1]);
            s.fossilN = 633;
            s.under.extra = 1;
            s.under.slots = [
              makeSlot({ id: 'rg0', bay: 0, floors: 1, at: [100], loot: [[{ k: 'fossil', id: f1, reg, lv }]] }),
              makeSlot({ id: 'rg1', bay: 1, floors: 1, at: [100], loot: [[{ k: 'fossil', id: f2, reg, lv }]] })
            ];
            return s;
          };
          const or = await saveWorker(mk());
          const pr = PCP.rewards174(or.snapshot, or.save.reward174, REWARDS_DATA);
          assert.deepEqual(plain(pr.fossilQueue.best.order), [0, 1]);
          assert.equal(pr.fossilQueue.best.shinies, 1);
          const sr = mk();
          assert.equal(!!U.collect('rg0').loot.fossils[0].mon.shiny, false);
          assert.equal(!!U.collect('rg1').loot.fossils[0].mon.shiny, true);
          stats.continuousFossilChecks++;
        }

        // Promo 90125 & Castform 35101 & invalid fossilN
        const sPromo = setup();
        sPromo.dex = dexMap(kantoIds, [25]);
        sPromo.dex[90125] = { caught: 1 };
        sPromo.fossilN = 634;
        assert.equal(G.shinyRate('kanto'), 1 / 2048);
        assert.deepEqual(plain(PCP.rewards174(PCP.slim(sPromo), { fossil: 634, trips: [[0, [[138, 'kanto']]]] }, REWARDS_DATA).active[0].first), [[138, false]]);

        const sCast = setup();
        sCast.dex = dexMap(hoennIds, [351]);
        sCast.dex[35101] = { caught: 1 };
        sCast.fossilN = 634;
        assert.equal(G.shinyRate('hoenn'), 1 / 1024);
        assert.deepEqual(plain(PCP.rewards174(PCP.slim(sCast), { fossil: 634, trips: [[0, [[345, 'hoenn']]]] }, REWARDS_DATA).active[0].first), [[345, true]]);

        for (const badN of [NaN, -1, 1.5, Number.MAX_SAFE_INTEGER]) {
          const rBad = PCP.rewards174(PCP.slim(setup()), { fossil: badN, trips: [[0, [[138, 'kanto']]]] }, REWARDS_DATA);
          assert.equal(rBad.fossil, null);
          assert.equal(rBad.fossilQueue, null);
          assert.deepEqual(plain(rBad.active), [{ bay: 0, first: [[138, false]] }]);
        }
        stats.continuousFossilChecks += 3;
      }

      // C3. All 17 Arceus plate forms (box / pension / non-lent slot) vs lent + multi-bay duplicate plates + ugPair direct integrity
      {
        for (let idx = 0; idx < plateTypes.length; idx++) {
          const type = plateTypes[idx], formId = 49301 + idx, where = idx % 3;
          const sa = setup();
          sa.seen[493] = 1;
          const mon = { id: formId, uid: 'arc-' + idx, level: 100, rank: 5 };
          if (where === 0) sa.mons = [mon];
          else if (where === 1) sa.pension = { mons: [{ mon }], eggs: [] };
          else sa.under.slots.push(makeSlot({ id: 'car', bay: 1, floors: 1, at: [100], loot: [[]], mons: [mon, { id: 149, uid: 'c2', level: 100, rank: 5 }, { id: 373, uid: 'c3', level: 100, rank: 5 }] }));
          sa.under.slots.push(makeSlot({ id: 'ps', bay: 0, floors: 1, at: [100], loot: [[{ k: 'geode', t: 1 }, { k: 'plate', type, t: idx % 5 }]] }));
          const sn = PCP.slim(sa);
          const kn = PCP.ugKnownSettlement252(sn);
          const off = U.collect('ps');
          assert.deepEqual(plain(kn.total.geo), plain(off.loot.geodes));
          assert.deepEqual(plain(off.loot.plates), []);
          stats.plateSettleChecks++;
        }
        // Lent Arceus must NOT convert plate
        const sLent = setup();
        sLent.seen[493] = 1;
        sLent.under.slots = [makeSlot({
          id: 'l0', bay: 0, floors: 1, at: [100],
          mons: [{ id: 49301, uid: 'lent-fire', level: 100, rank: 5, lent: true }, { id: 149, uid: 'l2', level: 100, rank: 5 }, { id: 373, uid: 'l3', level: 100, rank: 5 }],
          loot: [[{ k: 'geode', t: 3 }, { k: 'plate', type: 'fire', t: 3 }]]
        })];
        const snLent = PCP.slim(sLent);
        const knLent = PCP.ugKnownSettlement252(snLent);
        const offLent = U.collect('l0');
        assert.deepEqual(plain(offLent.loot.geodes), [0, 0, 0, 1, 0]);
        assert.deepEqual(plain(knLent.total.geo), [0, 0, 0, 1, 0]);
        assert.deepEqual(plain(knLent.rows[0].plates), ['fire']);
        stats.plateSettleChecks++;

        // ugPair direct-geode integrity when plate converts to geode
        const sPair = setup();
        sPair.seen[493] = 1;
        sPair.under.plates = { fire: 1 };
        sPair.under.slots = [makeSlot({ id: 'gp', bay: 0, floors: 1, at: [100], loot: [[{ k: 'geode', t: 3 }, { k: 'plate', type: 'fire', t: 3 }]] })];
        const snapPair = PCP.slim(sPair);
        const sl0 = snapPair.under.slots[0];
        assert.deepEqual(plain(sl0.loot.geodes), [0, 0, 0, 1, 0]);
        assert.equal(sl0.loot.direct, 1);
        assert.deepEqual(plain(sl0.loot.plateGeodes), [0, 0, 0, 1, 0]);
        const team0 = sl0.mons.map(u => snapPair.mons.find(m => String(m.u) === String(u)));
        const paired = PCP.ugPair({
          owner: PCP.ugOwner(snapPair), bay: 0, b: 'ancient', from: 1, at: 900,
          team: PCP.ugTeamKey(team0),
          audit222: { seq: 0, fixed: 2, geo218: [0, 0, 0, 1, 0], unverifiedOrder: false }
        }, sl0, snapPair, 3000);
        assert(paired);
        assert.deepEqual(plain(paired.geoDelta218), [0, 0, 0, 0, 0]);
        stats.plateSettleChecks++;
      }

      // C4. 7-chapter U.openAll() & 64-state Mega Stone regression
      for (const ch of [0, 13, 14, 48, 65, 100, 101]) {
        const sg = setup(ch);
        const pred = PCP.rewards174(PCP.slim(sg), { opened: sg.under.opened.slice() }, REWARDS_DATA);
        sg.under.geodes = [8, 8, 8, 8, 8];
        const allOpen = U.openAll();
        for (const row of pred.rows) {
          assert.deepEqual(plain(allOpen.filter(x => x.from === row.tier).map(x => x.key)), plain(row.gems));
          stats.continuousGeodeChecks += row.gems.length;
        }
      }
      for (let mask = 0; mask < 64; mask++) {
        const ss = setup();
        ss.under.opened[4] = 0;
        ss.under.geodes[4] = 30;
        ss.under.stoneDry = 7;
        for (let k = 0; k < 3; k++) {
          const b = (mask >> (k * 2)) & 3;
          if (b & 1) ss.mega.g[REWARDS_DATA.stones[k]] = [1, 0];
          if (b & 2) ss.mega.s[REWARDS_DATA.stones[k]] = [1, 0];
        }
        const pred = PCP.rewards174(PCP.slim(ss), { opened: ss.under.opened.slice() }, REWARDS_DATA);
        const actual = [];
        for (let at = 1; at <= 30; at++) {
          const st = U.openGeode(4, true).stone;
          if (st) actual.push({ at, id: REWARDS_DATA.stones.indexOf(st.key), sh: st.shiny });
          stats.continuousGeodeChecks++;
        }
        assert.deepEqual(plain(pred.stones.filter(x => x.at <= 30)), plain(actual), label + ' stone mask ' + mask);
      }
    }

    stats.versions.push(label);
  }

  // -----------------------------------------------------------------------
  // 3c. audit488 save-worker ugTrace488 Verification + VX486 Pachi Preservation
  // -----------------------------------------------------------------------
  {
    const saveWorker = createSaveWorkerHarness();

    // T1: CE-I2 with rewards174=false: emits ugTrace488, never leaks raw under, caches via WeakMap on updatedAt refresh
    const rawTrace1 = {
      updatedAt: 1700000001000,
      trainer: { id: 7, since: 3 }, mons: [], adv: {}, dex: {},
      under: {
        n: 4, extra: 2, slots: [
          makeSlot({
            id: 'tr0', bay: 0, from: 25, start: 100001, end: 100100, floors: 26,
            at: [...Array(24).fill(0), 100, 200],
            mons: [1, 2, 3].map(uid => ({ uid, id: 100 + uid, level: 100 })),
            hp: Object.fromEntries([1, 2, 3].map(u => [u, [...Array(24).fill(1), 1, 0.75]])),
            loot: [[{ k: 'fossil', id: 138, reg: 'kanto' }]]
          }),
          // Unassigned bay -> normalized to 1!
          makeSlot({
            id: 'tr1', bay: undefined, from: 1, start: 100002, end: 100120, floors: 2,
            at: [50, 120],
            mons: [4, 5, 6].map(uid => ({ uid, id: 100 + uid, level: 100 })),
            hp: Object.fromEntries([4, 5, 6].map(u => [u, [0.994, 0.5]])),
            loot: []
          }),
          // Recalled slot -> MUST be skipped from ugTrace488!
          makeSlot({
            id: 'trRec', bay: 2, from: 1, start: 100003, end: 100200, recalled: 100150, floors: 2,
            at: [50, 120],
            mons: [7, 8, 9].map(uid => ({ uid, id: 100 + uid, level: 100 })),
            hp: Object.fromEntries([7, 8, 9].map(u => [u, [1, 0.8]])),
            loot: []
          }),
          // Invalid from (0) & 2-mon team -> MUST be skipped!
          makeSlot({
            id: 'trBad', bay: 3, from: 0, start: 100004, end: 100200, floors: 1,
            at: [50], mons: [{ uid: 10, id: 110, level: 100 }], hp: { 10: [1] }, loot: []
          })
        ]
      }
    };
    const off=await saveWorker(rawTrace1,{rewards174:false});
    assert.equal(off.save.ugTrace488,undefined);
    const id=createPlannerRuntime().PCP.ugOwner(off.snapshot);
    const req={rewards174:false,trace499:[[id,0,100000],[id,1,100000],[id,2,100000],[id,3,100000]]};
    for(const trace499 of [[],[['other',0,100000]],[[id,0,100100]],[[id,0,-1000000]]]){
      assert.equal((await saveWorker(rawTrace1,{trace499})).save.ugTrace488,undefined);
    }
    const r1=await saveWorker.sendRawRef(JSON.stringify(rawTrace1),req);
    assert(!r1.save.under, 'raw under must never leak to pageSave');
    assert.deepEqual(plain(r1.save.reward174.trips), [], 'rewards174=false keeps trips empty');
    assert.deepEqual(plain(r1.save.ugTrace488), [
      { bay: 0, start: 100001, rows: [[100, 100, 100, 100], [200, 75, 75, 75]] },
      { bay: 1, start: 100002, rows: [[50, 99, 99, 99], [120, 50, 50, 50]] }
    ]);
    // Same save with only updatedAt changed -> parseSave reuses D0 & slot objects -> traces488 WeakMap returns exact same trace references!
    const rawTrace2 = JSON.stringify({ ...rawTrace1, updatedAt: 1700000002000 });
    const r2 = await saveWorker.sendRawRef(rawTrace2, req);
    assert.strictEqual(r2.save.ugTrace488[0], r1.save.ugTrace488[0], 'traces488 WeakMap cache hit on bay 0');
    assert.strictEqual(r2.save.ugTrace488[1], r1.save.ugTrace488[1], 'traces488 WeakMap cache hit on normalized bay 1');
    stats.cacheChecks++;
    stats.traceWorkerChecks += 3;

    // T2: End-to-end check with audit488 game.js patch + our patched core.js & save-worker.js -> hits firstDiff=26!
    const gameWithAudit=current('game.js');
    const hA = createDrops476Harness(patchedCore, gameWithAudit);
    const cA = hA.ctx, pA = cA.PCP;
    const snapA = {
      seed: { id: 7, since: 3 },
      mons: [1, 2, 3].map(u => ({ u, i: 100 + u, l: 100 })),
      eventTeams: { 'under:0': [1, 2, 3] },
      under: { seq: 3, slots: [] }
    };
    cA.saveObject = plain(r1.save);
    cA.rememberTrip(snapA, 0, 'ancient', 25, pA.ugTeamKey(snapA.mons), {
      fixed252: { seq: 3, floor: 26, loot: { geo: [1, 0, 0, 0, 0] }, trace: [[100, 100, 100, 100], [200, 75, 74, 75]] }
    });
    hA.setNow(100101);
    snapA.under = { seq: 4, slots: [{ bay: 0, start: 100001, end: 100100, from: 25, theme: 'ancient', mons: [1, 2, 3], trip: { reach: 27, passed: 2 }, loot: { geodes: [0, 1, 0, 0, 0], direct: 1 } }] };
    cA.checkTrips(snapA);
    await cA.wait();
    assert.equal(hA.db.pcpUgAudit.items[0].firstDiff, 26);
    assert.match(hA.draw(pA.ugOwner(snapA)), /首差 26 层.*差 -1\/\+1/);
    stats.traceWorkerChecks++;

    // Re-read pending trips by owner. Recall and missing receipts never count as successful runs.
    {
      const h=createDrops476Harness(patchedCore,current('game.js')),c=h.ctx,p=c.PCP,db=h.db;
      const snapshot=id=>({seed:{id,since:3},mons:[1,2,3,4,5,6].map(u=>({u,i:100+u,l:100})),eventTeams:{'under:0':[1,2,3],'under:1':[4,5,6]},under:{seq:3,slots:[]}});
      const A=snapshot(7),B=snapshot(8),a=p.ugOwner(A),b=p.ugOwner(B);
      const remember=(s,bay=0,seq=s.under.seq)=>c.rememberTrip(s,bay,'ancient',25,p.ugTeamKey(s.mons.slice(3*bay,3*bay+3)),{fixed252:{seq,floor:26,loot:{geo:[1,0,0,0,0]},trace:[[100,100,100,100],[200,75,74,75]]}});
      const slot=(bay,start,end)=>({bay,start,end,from:25,theme:'ancient',mons:bay?[4,5,6]:[1,2,3],trip:{reach:27,passed:2},loot:{geodes:[0,1,0,0,0],direct:1}});
      async function check(s,seq,...slots){s.under={seq,slots};c.checkTrips(s);await c.wait()}
      c.saveObject=plain(r1.save);
      remember(A);remember(A,1,4);h.setNow(100101);
      await check(A,5,slot(1,100002,100090),slot(0,100001,100100));
      const log=db.pcpUgAudit;
      assert.equal(log.items.length,2);
      assert(log.items.every(x=>x.fixedDelta===0&&!x.unverifiedOrder));
      assert.equal(log.items[0].firstDiff,26);
      assert.deepEqual([...log.items[0].geoDelta218],[-1,1,0,0,0]);
      assert.match(h.draw(a),/首差 26 层.*差 -1\/\+1/);
      remember(A);await check(A,6,slot(0,100102,100400));
      remember(B);await check(B,4,slot(0,100103,100450));
      assert.equal(db['pcpUgPending0:'+a].owner,a);
      h.setNow(100410);await check(A,6);
      assert.equal(db.pcpUgPending0.owner,b);
      assert.equal(db['pcpUgPending0:'+a],null);
      assert.equal(db.pcpUgAudit.items.length,2);
      assert.equal(db.pcpUgAudit.excluded[0].reason,'missing');
      assert.match(h.draw(a),/结算未核实/);
      await check(A,6);assert.equal(db.pcpUgAudit.excluded.length,1);
      await check(B,4,{...slot(0,100103,100450),rc:100300,trip:null});
      assert.equal(db.pcpUgAudit.owner,b);assert.equal(db.pcpUgAudit.items.length,0);
      assert.equal(db.pcpUgPending0,null);assert.match(h.draw(b),/提前召回/);
      c.saveSnapshot=A;
      const node={isConnected:true};c.stats222({querySelector:()=>node},a);await c.wait();
      assert.match(node.textContent,/最近 2 趟.*结算未核实/);
      remember(A);remember(A,1,7);h.setNow(100600);
      await check(A,8,slot(1,100420,100500),slot(0,100420,100510));
      assert(db.pcpUgAudit.items.slice(0,2).every(x=>x.unverifiedOrder&&x.fixedDelta===null&&!x.geoDelta218));
      assert.equal(db.pcpUgAudit.items.length,4);
    }

    // T3: VX486 pachi save-worker fields (hand486, airborne218, flying166) preserved!
    const rawPachi = {
      trainer: { id: 9, since: 4 }, mons: [], adv: {}, dex: {},
      casino: { balls: 5, free: 0, shotN: 12, fly: [{ n: 10, f: 0 }, { n: 11, f: 0 }, { n: 12, f: 0 }] },
      link: { stash: { balls: { balls: 2, free: 0 } } }
    };
    const outPachi = await saveWorker(rawPachi);
    assert.equal(outPachi.save.airborne218, 3);
    assert.equal(outPachi.save.flying166, true);
    assert.equal(outPachi.save.hand486, 3);
    stats.traceWorkerChecks++;
  }

  // -----------------------------------------------------------------------
  // 3d. Legacy and current regressions with independent 945151d inputs
  // -----------------------------------------------------------------------
  {
    const rt = createPlannerRuntime();
    const { PCP, PCT } = rt;

    // R1: VX487 Tower Egg regression (945151d:tests/hatch487.test.cjs — 1000 weekly queues!)
    {
      const data = REWARDS_DATA;
      const names = Object.keys(data.by);
      const all = names.flatMap(k => data.by[k].eggs);
      const week = '2026-12-28', old = '2026-12-21';
      // Form and dex-history support changed tower174 after VX487. Ordinary
      // legacy queues must still agree on every field, including FIFO and size.
      const draw = (s, p) => PCP.rewards174(s, p, data, week);
      const checkQueue = (s, p) => {
        const expected = baseRt.PCP.rewards174(plain(s), plain(p), BASE_DATA.rewards, week);
        const actual = draw(s, p);
        assert.deepEqual(plain(actual), plain(expected), 'VX487 legacy tower queue');
        return actual;
      };
      const held = id => ({ i: id, s: true, reg: data.home[id] });
      const state = i => ({ seed: { since: 5, id: 1000 + i }, story: { unlocked: 101, chapter: 95 }, travelTo: names, mons: [] });
      const keys = () => [old, week].flatMap(w => data.floors.map(f => ({ w, f })));
      let rows = 0;
      for (let i = 0; i < 1000; i++) {
        const s = state(i), p = { eggs: keys(), paid: { [week]: 200 }, trades: [[4, 'kanto']] };
        s.mons = all.filter((_, j) => (j * 7 + i) % 11 < i % 10).map(held);
        if (i % 4 === 2) s.towerInput = { to: names[i % 6] };
        if (i % 4 === 3) { s.story.unlocked = 47; s.story.chapter = 35; s.travelTo = names.slice(0, 3); }
        const init = JSON.stringify([s, p]), ref = checkQueue(s, p);
        assert.equal(init, JSON.stringify([s, p]));
        for (const x of ref) {
          const head = draw(s, p)[0];
          assert.equal(head.id, x.chainId);
          assert.equal(head.size, x.chainSize);
          assert.equal(head.w, x.w);
          assert.equal(head.f, x.f);
          assert(x.waiting);
          assert.equal(head.catchUp, false);
          s.mons.push(held(head.id));
          p.eggs.shift();
          rows++;
        }
        assert.deepEqual(plain(draw(s, p)), []);
      }
      assert.equal(rows, 6000, 'all 1000 two-week queues must be exercised');
      const s = state(1);
      s.mons = all.filter(id => id !== 233 && id !== 474 && id !== 1).map(held);
      const p = { eggs: keys(), paid: { [week]: 200 } };
      const first = checkQueue(s, p);
      assert.deepEqual(plain(first.map(r => r.chainSize)), [3, first[0].id === 1 ? 2 : 1, 1, 0, 0, 0]);
      for (const row of first.slice(0, 3)) {
        assert.equal(row.chainId, draw(s, p)[0].id);
        p.eggs.shift();
        s.mons.push(held(row.chainId));
      }
      assert.equal(draw(s, p)[1].chainId, null);
      const pending = checkQueue(state(2), {
        eggs: [{ w: old, f: 200 }, { w: week, f: 80 }], paid: { [week]: 80 }, best: { week, floor: 150 }
      });
      assert.deepEqual(plain(pending.map(x => [x.w, x.f, x.waiting, x.catchUp])), [
        [old, 200, true, false], [week, 80, true, false], [week, 150, false, true], [week, 200, false, false]
      ]);
      const weekly = PCT.week477(week, { bestWeek: week, bestFloor: 150 }, 80, 150);
      assert.equal(weekly.catchUp.eggs, 2);
      stats.towerEggChecks = rows;
      stats.legacyRegressions.push('hatch487(' + rows + ' rows)');
    }

    // R2: Run the prior drops suite against the current extension.
    {
      const dropsSrc = gitShow(BASE_REV + ':tests/drops476.test.cjs')
        .replace("const source=name=>read(path.join(__dirname,'../chrome',name));", "const source=name=>files[name];")
        .replace('(async()=>{', 'return (async()=>{');
      const logs = [];
      const origLog = console.log;
      console.log = (...a) => logs.push(a.join(' '));
      try {
        await new Function('files', 'require', dropsSrc)({ 'core.js': patchedCore, 'game.js': current('game.js') }, require);
      } finally {
        console.log = origLog;
      }
      assert(logs.some(l => l.includes('PASS')), 'drops476 did not pass: ' + logs.join('; '));
      stats.legacyRegressions.push('drops476');
    }

    // R3: Current tests and their complete JS dependency trees run in fresh
    // contexts. The historical revision predates combat-core569.
    for (const testFile of ['tests/fossil444.test.cjs', 'tests/rewards441.test.cjs', 'tests/eggs444.test.cjs']) {
      let testSrc = readText(path.join(REPO,testFile));
      const argv = ['node', testFile];
      if (testFile === 'tests/fossil444.test.cjs') {
        const stopIdx = testSrc.indexOf('const file=process.argv[2];');
        assert(stopIdx > 0);
        testSrc = testSrc.slice(0, stopIdx);
      } else if (testFile === 'tests/eggs444.test.cjs') {
        argv.push(path.join(FIX, 'public478-app.js'));
      }
      const logs = [];
      const modules = new Map();
      const ctx = {
        console: { log: (...a) => logs.push(a.join(' ')), warn() {}, error: console.error },
        process: { ...process, argv, exit(code = 0) { if (code) throw new Error('exit ' + code); } },
        Buffer, setTimeout, clearTimeout, URL, URLSearchParams, TextEncoder, TextDecoder,
        crypto: global.crypto, performance, Intl, atob, btoa,
        require: id => {
          const script = /^(?:\.\.\/chrome\/|\.\/)([\w-]+\.js)$/.exec(id);
          if (script) {
            const name = script[1];
            if (!modules.has(name)) {
              const mod = { exports: {} };
              modules.set(name, mod);
              const load = vm.compileFunction(current(name), ['require', 'module', 'exports'], {
                parsingContext: ctx, filename: 'chrome/' + name
              });
              load(ctx.require, mod, mod.exports);
            }
            return modules.get(name).exports;
          }
          if (id.startsWith('../chrome/data/') && id.endsWith('.json')) {
            const name = path.basename(id, '.json');
            const raw = DATA[name] || JSON.parse(historical('data/' + name + '.json'));
            return parseInCtx(JSON.stringify(raw));
          }
          if (id.startsWith('./') || id.startsWith('../')) return require(path.resolve(REPO, 'tests', id));
          return require(id);
        },
        __dirname: path.join(REPO, 'tests'),
        __filename: path.join(REPO, testFile),
        module: { exports: {} }
      };
      ctx.global = ctx;
      ctx.globalThis = ctx;
      ctx.self = ctx;
      ctx.exports = ctx.module.exports;
      vm.createContext(ctx);
      const parseInCtx = vm.runInContext('(s=>JSON.parse(s))', ctx);
      ctx.structuredClone = vm.runInContext('(v=>JSON.parse(JSON.stringify(v)))', ctx);
      vm.runInContext(testSrc, ctx, { filename: testFile, timeout: 15000 });
      assert(logs.some(l => l.includes('PASS')), testFile + ' did not log PASS');
      stats.legacyRegressions.push(path.basename(testFile, '.test.cjs'));
    }

    // R4: Compute ugday regression with plateRemaining=1 & 0
    {
      const types = Object.values(REWARDS_DATA.arceus).map(([g]) => g.split(':')[0]);
      for (const have of [16, 17]) {
        const raw = {
          trainer: { id: 1, since: 2 },
          under: {
            n: 25, extra: 1, sent: 6, day: PCP.ugDate(), used: {}, next: ['ancient', 'volcanic'],
            best: 150, slots: [], plates: Object.fromEntries(types.slice(0, have).map(k => [k, 1]))
          },
          adv: { chapter: 101, unlocked: 101, badges: ['Maître Kalos'] },
          seen: { 493: 1 }, travel: { to: Object.keys(REWARDS_DATA.by) }, team: [],
          mons: [445, 149, 373, 248, 376, 289].map((id, idx) => ({ id, uid: 'u' + idx, level: 100, rank: 5, shiny: false }))
        };
        function replay({ PCP, PCJ }) {
          const snap = PCP.slim(plain(raw));
          snap.ugGoal = 'mega';
          snap.under.regionBlocked = [];
          snap.bossNight = false;
          assert.equal(snap.under.plateRemaining252, 17 - have);
          const res = PCJ.run({ k: 'ugday', routeOnly: true, fixed252: true }, snap, 'fossjoin492');
          assert(res && Array.isArray(res.route) && res.route.length >= 1, 'compute ugday route with have=' + have);
          const batch = res.route.filter(row => !row.wave);
          assert.deepEqual(plain(batch.map(row => row.fixed252.seq)), [25, 26]);
          return { snap, batch };
        }
        const legacy = replay(baseRt);
        const { snap, batch } = replay(rt);
        assert.equal(legacy.batch[1].fixed252.loot == null, have === 16, 'old planner could not chain a remaining plate');
        const steps = batch.map(row => ({ start: row.start, last: row.fixed252.floor }));
        const loot = batch.map(row => row.fixed252.loot);
        assert.deepEqual(plain(loot), plain(PCP.ugPreviewChain(snap, steps)));
        assert.deepEqual(plain(loot.map(row => row.plateRolls)), [17 - have, 0]);
      }
      stats.legacyRegressions.push('compute-ugday(16,17)');
    }
  }

  console.log('PASS underground499 official differential:', JSON.stringify(stats, null, 2));
})().catch(e => {
  console.error(e);
  process.exitCode = 1;
});
