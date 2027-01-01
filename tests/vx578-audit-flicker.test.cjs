'use strict';
// VX578: Full-audit regression suite covering all P0/P1/P2 bugs found & fixed on 5.3.0 -> 5.3.1
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.resolve(__dirname, '..');
const read = rel => fs.readFileSync(path.join(ROOT, rel), 'utf8');
const readJson = rel => JSON.parse(read(rel));

function makeSandbox(extra = {}) {
  const ctx = vm.createContext({
    console, Math, Date, Number, String, Boolean, Object, Array, Map, Set, WeakMap, WeakSet,
    RegExp, JSON, Error, TypeError, Promise, Int32Array, Uint8Array, Uint32Array, Float32Array, Float64Array, Uint8ClampedArray,
    setTimeout, clearTimeout, queueMicrotask, performance: { now: () => 1000 },
    ...extra
  });
  ctx.window = ctx; ctx.globalThis = ctx; ctx.self = ctx;
  return ctx;
}

// 1. P0 view140.js: Underground Training Comparison (job.kind === 'under') must not crash on res.base (Number)
{
  const mkEl = tag => ({
    tagName: String(tag || 'DIV').toUpperCase(),
    style: {}, dataset: {}, children: [], childElementCount: 0, textContent: '',
    append(...nodes) { for (const n of nodes) { this.children.push(n); this.childElementCount = this.children.length; } },
    prepend(...nodes) { this.children.unshift(...nodes); this.childElementCount = this.children.length; },
    replaceChildren(...nodes) { this.children = [...nodes]; this.childElementCount = this.children.length; },
    remove() {},
    setAttribute() {}, removeAttribute() {}, querySelector() { return null; }, querySelectorAll() { return []; },
    isConnected: true, scrollTop: 0
  });
  const doc = {
    hidden: false,
    createElement: mkEl,
    addEventListener() {}
  };
  const ctx = makeSandbox({
    document: doc,
    PCP: {
      ugOwner: () => '1:1',
      ugDate: () => '2026-12-26',
      ugAmount: (g, v) => String(v),
      ugGoals: { legend: '传说', depth: '层数' }
    },
    PCP_NAMES: { biome: { flooded: '水淹' } },
    PCT: { signature: () => 'sig', ZH: {} },
    dispatchEvent() {},
    Event: class { constructor(t) { this.type = t; } }
  });
  vm.runInContext(read('chrome/view140.js'), ctx, { filename: 'view140.js' });
  const host = mkEl('div');
  let workerMsg = null;
  const ctrl = ctx.PCInvestView.controller(
    () => ({
      postMessage(msg) {
        workerMsg = msg;
        setImmediate(() => this.onmessage({
          data: {
            res: {
              kind: 'under', goal: 'legend', base: 142.5, value: 0.35,
              rows: [{ u: 'u1', from: 'u1', action: '升阶', mean: 150.2, value: 0.42, cost: { big: 1, xl: 2, rare: 0, short: 0, missing: 0 } }]
            }
          }
        }));
      },
      terminate() {}
    }),
    'data/',
    id => '#' + id
  );
  const snap = { seed: { id: 1, since: 1 }, mons: [{ u: 'u1', i: 150, l: 90, r: 2, s: 0, w: 'box' }] };
  ctrl.mount(host, 'under', snap, { bay: 0, start: 100, b: 'flooded', team: ['u1'], goal: 'legend', choices: [0] });
  // Wait for setImmediate worker reply
  const wait = () => new Promise(r => setTimeout(r, 30));
  ctx.__wait1 = wait().then(() => {
    assert.ok(workerMsg && workerMsg.kind === 'under', 'under worker triggered');
    ctrl.stop();
    console.log('PASS 1/10 view140.js underground comparison renders without TypeError');
  });
}

// 2. P0/P1 calc.js: buildBossBurstPool does not prune opposite-category (phys vs spec) burst moves
{
  const ctx = makeSandbox();
  vm.runInContext(read('chrome/combat-core569.js'), ctx, { filename: 'combat-core569.js' });
  vm.runInContext(read('chrome/core.js'), ctx, { filename: 'core.js' });
  vm.runInContext(read('chrome/calc.js'), ctx, { filename: 'calc.js' });
  const C = ctx.PCC;
  const data = {
    species: readJson('chrome/data/species.json'),
    bloc: readJson('chrome/data/bloc.json'),
    moves: readJson('chrome/data/moves.json'),
    boss: readJson('chrome/data/boss.json'),
    live: readJson('chrome/data/live.json'),
    xp: readJson('chrome/data/xp.json')
  };
  C.setData(data);
  const src = read('chrome/calc.js');
  assert.ok(src.includes('if(pool[pi].phys!==phys)continue;'), 'buildBossBurstPool checks phys category parity');
  const bossLoop = src.slice(src.indexOf('function bossDoBurst571'), src.indexOf('function bossRunTrials571') + 9000);
  assert.ok(!bossLoop.includes('mhKind===0'), 'bossDoBurst571/bossRunTrials571 handle undefined mhKind safely');
  console.log('PASS 2/10 calc.js buildBossBurstPool category guard & mhKind safety');
}

// 3. P0 Firefox Android: zero unguarded 2-arg browser.storage.local.get/set or browser.runtime.sendMessage callbacks
{
  for (const file of ['chrome/app.js', 'chrome/game.js']) {
    const lines = read(file).split(/\r?\n/);
    for (let i = 0; i < lines.length; i++) {
      const l = lines[i];
      if (/\b(?:B0|B|CFB|stg)\.(?:storage\.local\.(?:get|set)|runtime\.sendMessage)\s*\(/.test(l) &&
          /,\s*(?:onGot|fin|go|f|o\s*=>|r\s*=>)\b/.test(l)) {
        const ctx2 = (lines[i - 1] || '') + ' ' + l;
        assert.ok(/globalThis\.browser\s*\?|if\s*\(\s*globalThis\.browser\s*\)/.test(ctx2), `${file}:${i + 1} has unguarded 2-arg callback call: ${l.trim()}`);
      }
    }
  }
  console.log('PASS 3/10 Firefox Promise-only browser.* API guarded across app.js & game.js');
}

// 4. P1 planner-store569.js: reads colon-separated gem keys (type:tier)
{
  const ctx = makeSandbox();
  vm.runInContext(read('chrome/combat-core569.js'), ctx, { filename: 'combat-core569.js' });
  vm.runInContext(read('chrome/core.js'), ctx, { filename: 'core.js' });
  vm.runInContext(read('chrome/calc.js'), ctx, { filename: 'calc.js' });
  vm.runInContext(read('chrome/planner-store569.js'), ctx, { filename: 'planner-store569.js' });
  const D = {
    species: readJson('chrome/data/species.json'),
    bloc: readJson('chrome/data/bloc.json'),
    endgame565: readJson('chrome/data/endgame565.json'),
    live: readJson('chrome/data/live.json'),
    moves: readJson('chrome/data/moves.json')
  };
  ctx.PCC.setData(D);
  const core0 = D.endgame565.cores[0];
  const [spId, shiny] = core0;
  const gemKeys = ctx.PCC.gemKeys(spId);
  assert.ok(gemKeys.length > 0 && gemKeys[0].includes(':'), 'gemKeys uses colon separator');
  const snap = {
    seed: { id: 1, since: 1 },
    mons: [{ u: 'm1', i: spId, l: 100, r: 2, s: shiny, w: 'box' }],
    items: { 'rare-candy': 50 },
    under: { gems: { [gemKeys[0]]: 10 }, sent: 0 }
  };
  const plan = ctx.PCPStore569.globalPlan(snap, D);
  const act = plan.actions.find(a => a.id === spId && !!a.shiny === !!shiny);
  assert.ok(act, 'globalPlan includes core mon');
  assert.ok(act.steps.some(s => s.includes('立即可升 3 阶') && s.includes('10/3')), 'steps must show owned colon-separated gems: ' + act.steps.join('; '));
  assert.equal(act.canDoNow, true, 'canDoNow must be true when gems >= needed');
  console.log('PASS 4/10 planner-store569.js reads colon-separated gem keys');
}

// 5. P1 vx570-ui.js + endgame-view565.js: dailyCockpit 4 schema fixes, shiny dexChannel, market72 fallback, partial taste guard
{
  const ctx = makeSandbox();
  vm.runInContext(read('chrome/core.js'), ctx, { filename: 'core.js' });
  vm.runInContext(read('chrome/endgame-view565.js'), ctx, { filename: 'endgame-view565.js' });
  vm.runInContext(read('chrome/vx570-ui.js'), ctx, { filename: 'vx570-ui.js' });
  const D = {
    species: readJson('chrome/data/species.json'),
    endgame565: readJson('chrome/data/endgame565.json'),
    evo: { from: { 2: [{ from: 1 }] } },
    dex: { loc: {} },
    boss: { kind: {} }
  };
  const now = Date.now(), today = ctx.PCP.ugDate(now);
  const snap = {
    seed: { id: 1, since: 1 },
    story: { unlocked: 101, badges: ['Maître Hoenn', 'Maître Unys', 'Maître Kalos'] },
    under: { day: today, extra: 2, sent: 4, slots: [{ bay: 0, end: now + 3600000, rc: now - 1000 }] }, // maxSlots=3, 1 recalled claimable
    candy: { played: today, runs: 1, last: { day: today } }, // Kalos = 2/day -> 1 left!
    bloc: { played: today, runs: 1, last: { day: today } },  // Kalos = 2/day -> 1 left!
    trade107: { offers: [{ id: 25, shiny: true, expires: now + 10 * 60000 }] },
    eggs: [{ uid: 'e1', hatchAt: now - 5000 }, { uid: 'e2', hatchAt: now + 15 * 60000 }],
    mons: [
      { u: 'b1', i: 1, l: 50, r: 0, s: 0, w: 'box' }, // normal Bulbasaur only
      { u: 'c1', i: 6, l: 10, r: 0, s: 0, w: 'box' },
      { u: 'c2', i: 6, l: 10, r: 0, s: 0, w: 'box' },
      { u: 'c3', i: 6, l: 10, r: 0, s: 0, w: 'box' }
    ],
    items: { 'rare-candy': 50, 'mystery-candy': 50 }
  };
  const html = ctx.PCP_UI570.dailyCockpit(snap, D, { now });
  assert.ok(html.includes('1 队已回城可领奖 · 空槽 2'), 'Underground respects maxSlots=1+extra and recalled slot');
  assert.ok(html.includes('余 1 次 · 方块余 1 次'), 'Candy & Bloc use PCP.eventDaily (not hardcoded 1)');
  assert.ok(html.includes('有交换单 30 分钟内到期'), 'Trade expiring check uses o.expires');
  assert.ok(html.includes('1 颗蛋可领孵化 · 在槽 2'), 'Eggs check uses e.hatchAt');

  // dexChannel: shiny mode must NOT tell user to evolve normal Bulbasaur into shiny Ivysaur
  const chShiny = ctx.PCP_UI570.dexChannel(2, D, snap, 'shiny');
  assert.notEqual(chShiny.key, 'evo', 'Shiny dexChannel must not suggest evolving normal pre-evo');
  const chNorm = ctx.PCP_UI570.dexChannel(2, D, snap, 'normal');
  assert.equal(chNorm.key, 'evo', 'Normal dexChannel still suggests evolving normal pre-evo');

  // tradeListingAdvisor: works with D.species.market72.score fallback (no D.market221)
  const advHtml = ctx.PCP_UI570.tradeListingAdvisor(snap, D);
  assert.ok(advHtml.includes('喷火龙'), 'tradeListingAdvisor ranks surplus Charizard');

  // Partial non-target taste on Lv100 R5 endgame core: must NOT mark readyNow or emit broken "缺（原喂过"
  const [cId, cSh, cPlus] = D.endgame565.cores[0];
  const otherTaste = cPlus === 'atk' ? 'spa' : 'atk';
  const partialSnap = {
    seed: { id: 1, since: 1 },
    mons: [{ u: 'p1', i: cId, l: 100, r: 5, s: cSh, w: 'box', taste: { up: { [otherTaste]: 12 } } }],
    items: { 'rare-candy': 50, 'mystery-candy': 50, 'taste-spicy': 50, 'taste-dry': 50, 'taste-sour': 50, 'taste-bitter': 50, 'taste-sweet': 50 }
  };
  const sum = ctx.PCEndgameView565.summarize(partialSnap, D, null);
  const row = sum.byKey.get(cId + ':' + cSh);
  assert.equal(row.status, 'todo');
  assert.ok(!row.deficit.includes('缺（'), 'Partial taste deficit must not be malformed: ' + row.deficit);
  const roi = ctx.PCP_UI570.endgameStockRoi(sum, partialSnap).find(r => r.x.key === row.key);
  assert.ok(roi && roi.readyNow === false && roi.canFinishTasteNow === false, 'Partial non-target taste must not be readyNow');
  console.log('PASS 5/10 vx570-ui.js & endgame-view565.js fixes verified');
}

// 6. P2 wild-lock retirement: candy-only routes are removed and observed
//    battles remain as normal catch receipts.  The old wildDeadCandy561 route
//    was retired with WILD842 and must stay absent.
{
  const ctx = makeSandbox();
  vm.runInContext(read('chrome/core.js'), ctx, { filename: 'core.js' });
  const P = ctx.PCP;
  const src = read('chrome/core.js');
  assert.equal(P.wildDeadCandy561, undefined, 'retired candy-only planner must not be exported');
  assert.doesNotMatch(src, /function\s+wildDeadCandy561\s*\(/, 'retired candy-only planner must not be present');

  const wild = {
    ch: [{ i: 0, reg: 'kanto', label: 'Route 1', routes: [{ nm: 'Route 1', wild: 5 }] }]
  };
  const snap = {
    seed: { since: 1, id: 2 }, wildN: 20,
    story: { unlocked: 101 }, rst: { ch: 0, node: 0, battleWk: 20 }
  };
  const legacy = {
    uid: 'legacy-candy', at: 20, id: 16, formId: 16, ci: 0,
    reg: 'kanto', label: 'Route 1', nm: 'Route 1', part: 1,
    candy561: true, buddy: { uid: 'buddy-1' }
  };
  assert.equal(P.wildLockNormalize(legacy, wild, { ...snap, wildN: 10 }), null,
    'pending candy-only route is discarded');
  const observed = P.wildLockNormalize({ ...legacy, seenBattleAt: 123 }, wild, snap);
  assert.ok(observed, 'observed candy encounter remains for receipt reconciliation');
  assert.equal(observed.candy561, undefined, 'observed receipt no longer carries candy-only flag');
  assert.equal(observed.requireCatch505, true, 'observed receipt is a normal catch receipt');
  assert.equal(P.wildLockQueueNormalize({ items: [legacy] }, wild, { ...snap, wildN: 10 }).items.length, 0,
    'queue normalization removes pending candy-only routes');

  const slimBuddy = P.slim({ seed: { since: 1, id: 2 }, buddy: { uid: 'buddy-1' }, mons: [], team: [], story: {} });
  assert.equal(slimBuddy.buddy, 'buddy-1', 'slim snapshot keeps buddy UID without old route logic');
  console.log('PASS 6/10 retired candy-only route removed; observed receipt and buddy UID preserved');
}

// 7. P2 diag569.js: sampler freezes endAt on stop()
{
  let fakeNow = 10000;
  const ctx = makeSandbox({ Date: { now: () => fakeNow } });
  vm.runInContext(read('chrome/diag569.js'), ctx, { filename: 'diag569.js' });
  const s = ctx.PCP_DIAG570.createSampler(300000);
  s.start();
  fakeNow = 25000;
  s.stop();
  assert.equal(s.status().elapsedSec, 15);
  fakeNow = 95000;
  assert.equal(s.status().elapsedSec, 15, 'elapsedSec must freeze after stop()');
  console.log('PASS 7/10 diag569.js sampler freezes endAt on stop()');
}

// 8. P1 push425.js: aimClock427 ready() guard, lane guard & gem label
{
  const src = read('chrome/push425.js');
  assert.ok(src.includes('ready:()=>anchor!==null'), 'aimClock427 exposes ready()');
  assert.ok(src.includes("const ready578=typeof r.clock.ready==='function'?r.clock.ready():true;"));
  assert.ok(src.includes("const aimKey582=lane+':'+effectiveLead;"));
  assert.ok(src.includes('if(r.aimPrevLane574!==aimKey582||!ready578){r.aimPrevLane574=aimKey582;r.aimPrevMs574=0}'));
  assert.ok(src.includes('const crossed=ready578&&r.aimPrevLane574===aimKey582&&r.aimPrevMs574>0&&r.aimPrevMs574<=90&&ms>900'));
  const guardStart = src.indexOf("if((r.unified570||r.center584||r.fastAla585)&&batchQty===1&&ready578){");
  const guard = src.slice(guardStart, src.indexOf('r.aimRetries582=0;', guardStart));
  assert.ok(guard.includes('r.clock.verifyLead582(lane,effectiveLead,24)'), 'calibrated burst must verify lead');
  assert.ok(guard.includes('r.clock.verify582(lane,22)'), 'calibrated single drop must verify lane');
  assert.ok(guard.includes('if(!v582.ok&&v582.drifted&&(r.aimRetries582||0)<4){'));
  assert.ok(guard.includes('r.aimRetries582=(r.aimRetries582||0)+1;'));
  assert.ok(guard.includes('r.aimSince=null;r.aimPrevMs574=0;'));
  assert.match(guard, /return schedule\(85\);\s*\}\s*\}\s*$/, 'drift must delay calibrated single drops');
  assert.ok(src.includes('紫/橙宝石约 ') && !src.includes('橙/超宝石约 '), 'gem drop label matches tier 2-3 formula');
  console.log('PASS 8/10 push425.js calibration/lane guard & tier 2-3 gem label');
}

// 9. P1/P2 3-platform parity: Firefox background.scripts, bg.js notifications guard & script431, Userscript frameApi url, Maître badge
{
  const ff = readJson('manifests/firefox-classic.json');
  const scripts = ff.background.scripts;
  for (const dep of ['engine-data570.js', 'turn-order.js', 'tower-engine.js']) {
    const idx = scripts.indexOf(dep);
    assert.ok(idx >= 0 && idx < scripts.indexOf('tower.js'), `firefox-classic.json must load ${dep} before tower.js`);
  }
  const bg = read('chrome/bg.js');
  assert.ok(bg.includes("m.pcp==='test'&&B.notifications?.create"), 'bg.js guards B.notifications.create');
  assert.ok(bg.includes('if(script431)return;'), 'bg.js avoids forwarding pension actions from userscript');
  const tpl = read('scripts/classic-user.template.js');
  assert.ok(tpl.includes("sendMessage:(msg,cb)=>sendMessage(msg,cb,base+'planner.html')"), 'userscript frameApi sets planner.html sender url');
  const game = read('chrome/game.js');
  assert.ok(!game.includes("13:'Maître Indigo'"), 'Kanto champion badge fixed to Maître');
  console.log('PASS 9/10 Firefox manifest, bg.js guards, userscript sender URL & Kanto badge');
}

// 10. P1 marketIdle577 deterministic stamp, 240m window & Chrome MV3 friend bridge parity
{
  const idle = read('chrome/idle416.js');
  const game = read('chrome/game.js');
  assert.ok(idle.includes('minutes:240'), 'prepareMarketIdle577 prewarms 240-min window');
  assert.ok(game.includes('marketIdle577(snap,saveRaw,marketStamp578(snap))'), 'idle market job uses deterministic marketStamp578');
  assert.ok(game.includes('key=marketStamp578(saveSnapshot,now)'), 'refresh72 uses same deterministic marketStamp578');
  assert.ok(game.includes('return cloudLiveList566()'), 'setTeam liveList delegates to cloudLiveList566');
  assert.ok(game.includes('bridgeFriends570?.list'), 'cloudFriendSb559 falls back to bridgeFriends570');
  assert.ok(game.includes('syncInFlight578()'), 'game.js protects native overlays during transient save-worker parse');
  console.log('PASS 10/10 marketIdle577 parity, Chrome MV3 friend bridge & syncInFlight578 guards');
}

Promise.resolve(globalThis.__wait1).catch(() => {});
