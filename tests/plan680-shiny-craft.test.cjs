'use strict';
// PLAN679 unit verification:
// 1. searchHelper679: move reverse-lookup (including status moves in skills98) + full evolution/Mega family lookup.
// 2. livingShiny679: 1-copy / 2-copy (+1 root head spare) bag planning, evolved-away 0-copy gap detection, stage-2 candyTrap detection.
// 3. surplusShinyTrade679: fam1/live1/live2 retention modes, team/pension/UG/fav/rank/taste protection locks, >=2.5x 120-min band3 & 0.8x-2.5x band2 matching, evolution value-up vs devaluation warnings.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.resolve(__dirname, '../chrome');
const ctx = { console, Math, Date, Set, Map, WeakMap, Array, Object, Number, String, RegExp, JSON, Intl, structuredClone };
ctx.window = ctx;
ctx.globalThis = ctx;
vm.createContext(ctx);
for (const f of ['combat-core569.js', 'core.js', 'calc.js']) {
  vm.runInContext(fs.readFileSync(path.join(root, f), 'utf8'), ctx, { filename: f });
}

const loadJson = name => JSON.parse(fs.readFileSync(path.join(root, 'data', name + '.json'), 'utf8'));
const D = {
  species: loadJson('species'),
  evo: loadJson('evo'),
  mega: loadJson('mega'),
  wild: loadJson('wild'),
  moves: loadJson('moves'),
  taste: loadJson('taste')
};

// 1. Move & evolution family search helper
const sh = ctx.PCP.searchHelper679(D);
for(const q of ['3','#003','３']){
  assert.deepEqual([1,2,3,4,130,333].filter(id=>sh.matchMon(id,q).ok),[3],'pure number matches only the exact dex ID');
}
assert.deepEqual({ ...sh.matchMon(491, '暗黑洞') }, { ok: true, kind: 'move', hint: 'Lv.28 暗黑洞' }, 'Darkrai learns status move Dark Void at Lv.28');
assert.match(sh.matchMon(1, '催眠粉')?.hint || '', /催眠粉/, 'Bulbasaur learns status move Sleep Powder');
assert.match(sh.matchMon(479, '伏特替换')?.hint || '', /伏特替换/, 'Rotom learns Volt Switch');
assert.equal(sh.matchMon(4, '小火龙')?.ok, true, 'Direct name match returns ok:true');
assert.equal(sh.matchMon(6, '小火龙')?.kind, 'family', 'Charizard matches Charmander query via family');
assert.equal(sh.matchMon(70061, '小火龙')?.kind, 'family', 'Mega Charizard X matches Charmander query via family');
assert.equal(sh.matchMon(1, '妙蛙花')?.kind, 'family', 'Bulbasaur matches Venusaur query via reverse family');
assert.equal(sh.matchMon(25, '暗黑洞')?.ok, false, 'Non-learner does not match Dark Void');
assert.ok(sh.rootOf(4) === sh.rootOf(5) && sh.famOrder(4) < sh.famOrder(5) && sh.famOrder(5) < sh.famOrder(6), 'Charmander line shares rootOf and ordered famOrder');
console.log('PASS searchHelper679: damaging + status moves + bidirectional evolution/Mega family');

// 2. Living shiny bag planner & anti-candy-trap
const snap = {
  seed: { id: 777, since: 1700000000 },
  story: { unlocked: 101, badges: ['Maître Kalos'] },
  travelTo: ['johto', 'hoenn', 'sinnoh', 'unova', 'kalos'],
  team: ['u_venu'],
  dexShiny: [1, 2, 3, 25, 26, 129, 479],
  dexCaught: [1, 2, 3, 25, 26, 129, 479],
  mega: { 'venusaurite': 1 },
  under: { slots: [{ bay: 0, mons: [{ u: 'u_rotom_ug' }] }] },
  mons: [
    // Bulbasaur family: 2x #1 (Lv10 R0, Lv50 R2), 1x #2, 1x #3 (team, R5) => 4 total in family (slots: #1, #2, #3, Mega #70031 + 1 spare = 5 cap)
    { u: 'u_bulb1', i: 1, l: 10, r: 0, s: true, iv: 0.5, w: 'box' },
    { u: 'u_bulb2', i: 1, l: 50, r: 2, s: true, iv: 0.8, w: 'box' },
    { u: 'u_bulb3', i: 1, l: 12, r: 0, s: true, iv: 0.4, w: 'box' },
    { u: 'u_ivy1', i: 2, l: 20, r: 0, s: true, iv: 0.6, w: 'box' },
    { u: 'u_venu', i: 3, l: 100, r: 5, s: true, iv: 0.9, w: 'team', taste: { h: 'atk', up: { spa: 25 } } },
    // Pikachu evolved to Raichu: dexShiny has 25 & 26, but bag only has Raichu #26!
    { u: 'u_rai1', i: 26, l: 60, r: 0, s: true, iv: 0.5, w: 'box' },
    // Magikarp: 2x shiny Magikarp #129 (1 keeper in live1, 1 surplus!)
    { u: 'u_karp1', i: 129, l: 15, r: 0, s: true, iv: 0.7, w: 'box' },
    { u: 'u_karp2', i: 129, l: 10, r: 0, s: true, iv: 0.5, w: 'box' },
    // Rotom: 1x in UG + 1x fav in box
    { u: 'u_rotom_ug', i: 479, l: 80, r: 0, s: true, iv: 0.6, w: 'under' },
    { u: 'u_rotom_fav', i: 479, l: 36, r: 0, s: true, iv: 0.5, fav: true, w: 'box' }
  ]
};

const liv = ctx.PCP.livingShiny679(snap, D);
assert.ok(liv && liv.summary.live1Total >= 700, 'livingShiny679 evaluates full shiny dex');
const evPika = liv.evalId(25);
assert.equal(evPika.inDex, true);
assert.equal(evPika.own, 0);
assert.equal(evPika.goneInBag, true, 'Pikachu evolved away is flagged as goneInBag (0 in bag despite shiny dex)');
assert.equal(evPika.needLive1, true);
assert.equal(evPika.canAdd, true);

// Bulbasaur family currently has 5 shinies (3x #1, 1x #2, 1x #3), cap with Venusaurite is 4 forms (#1,#2,#3,#70031) + 1 spare = 5!
const evIvy = liv.evalId(2);
assert.equal(evIvy.canAdd, false, 'Family at 5/5 cap cannot add another shiny');
const snap4 = structuredClone(snap);
snap4.mons = snap4.mons.filter(m => m.u !== 'u_bulb3'); // 4 shinies in Bulbasaur family: 2x #1, 1x #2, 1x #3
const liv4 = ctx.PCP.livingShiny679(snap4, D);
const evIvy4 = liv4.evalId(2);
// Wait: Mega slot #70031 is empty (0 owned), so fitsFamily(2) can still use the empty #70031 slot (4 < 4 slots -> fits!),
// Let's add 1 Mega Venusaur (#70031) instead so all 3 non-head slots (#2, #3, #70031) are occupied and only head (#1) has spare!
const snapCandyTrap = structuredClone(snap4);
snapCandyTrap.mons = [
  { u: 'b1', i: 1, l: 10, r: 0, s: true, w: 'box' },
  { u: 'i1', i: 2, l: 20, r: 0, s: true, w: 'box' },
  { u: 'v1', i: 3, l: 50, r: 0, s: true, w: 'box' },
  { u: 'mv1', i: 70031, l: 100, r: 5, s: true, w: 'box' }
];
const livTrap = ctx.PCP.livingShiny679(snapCandyTrap, D);
assert.equal(livTrap.evalId(1).canAdd, true, 'Root Bulbasaur #1 can still take the +1 head spare slot (5th copy)');
assert.equal(livTrap.evalId(2).canAdd, false, 'Wild stage-2 Ivysaur #2 CANNOT take the +1 head spare slot');
assert.equal(livTrap.evalId(2).candyTrap, true, 'Stage-2 Ivysaur #2 triggers candyTrap warning when only head spare remains');
console.log('PASS livingShiny679: goneInBag detection + root +1 spare vs stage-2 candyTrap');

// 3. Surplus shiny reverse 120-min trade matcher & protection locks
const now = Date.UTC(2026, 11, 29, 10, 0, 0);
const trLive1 = ctx.PCP.surplusShinyTrade679(snap, D, { goalMode: 'live1', protectRank: 1, protectFav: true, protectTaste: true, now });
const surplusUids1 = trLive1.surplusMons.map(x => x.uid);
// In live1:
// - Bulbasaur (#1): 3 owned -> u_bulb2 (R2, highest) kept as #1's live1 keeper; u_bulb1 & u_bulb3 (both R0) are surplus!
// - Venusaur (#3): only 1 owned (and on team + R5 + taste) -> NOT surplus
// - Magikarp (#129): 2 owned -> u_karp1 (higher lv/iv) kept, u_karp2 is surplus!
// - Rotom (#479): 2 owned (1 in UG, 1 fav) -> 1 kept, the other is protected (UG & fav both protected) -> 0 surplus!
assert.ok(surplusUids1.includes('u_bulb1') && surplusUids1.includes('u_bulb3'), 'Unranked extra Bulbasaurs are surplus in live1');
assert.ok(!surplusUids1.includes('u_bulb2'), 'R2 Bulbasaur keeper is protected');
assert.ok(!surplusUids1.includes('u_venu'), 'Team/R5/taste Venusaur is protected');
assert.ok(surplusUids1.includes('u_karp2') && !surplusUids1.includes('u_karp1'), '1 Magikarp kept, 1 Magikarp surplus in live1');
assert.ok(!surplusUids1.includes('u_rotom_ug') && !surplusUids1.includes('u_rotom_fav'), 'UG and favorite Rotoms are protected');

// Check Bulbasaur devaluation warning!
const trBulb = ctx.PCP.surplusShinyTrade679(snap, D, { goalMode: 'live1', selectedUid: 'u_bulb1', now });
assert.equal(trBulb.selected.id, 1);
assert.equal(trBulb.evoAdvice?.kind, 'keep_base', 'Bulbasaur warns against evolving before trading');
assert.ok(trBulb.band3.length > 50, 'High-value Bulbasaur has many estimated high-demand targets');
assert.ok(trBulb.band3.every(t => t.ratio >= 2.5 && t.missingForGoal), 'All band3 targets are >=2.5x and missing');
assert.ok(trBulb.band2.every(t => t.ratio >= 0.8 && t.ratio < 2.5 && t.missingForGoal), 'All band2 targets are 0.8x..2.5x and missing');

const targets = m=>[...m.band3,...m.band2];
assert.equal(trBulb.roomKnown,true);
assert.ok(targets(trBulb).every(t=>t.tier===trBulb.selected.tier&&t.id!==1&&t.id!==132),'same rarity only, no self or Ditto');
const offer=(s,extra={})=>ctx.PCP.surplusShinyTrade679(s,D,{now,...extra});
const early=offer({...snap,capture505:{open:['kanto']}});
assert.ok(targets(early).length&&targets(early).every(t=>t.reg==='kanto'),'region must be open');
const johto=offer(snap,{targetReg:'johto'});
assert.ok(targets(johto).length&&targets(johto).every(t=>t.reg==='johto'),'requested region narrows the open ones');
assert.equal(targets(offer({...snap,capture505:{open:['kanto']}},{targetReg:'johto'})).length,0);
const day=ctx.PCP.tradeState107(snap,D.species,now).day;
const exhausted={...snap,trade107:{day,used:[0,0,1],offers:[]}};
assert.equal(offer(exhausted).selected.id,129,'prefer a spare with quota');
assert.equal(offer(exhausted,{selectedUid:'u_bulb1'}).selected.id,1,'manual preview stays selected');
const noSpare=offer({...snap,mons:snap.mons.map(m=>({...m,fav:true}))});
assert.equal(noSpare.selected,null);
assert.deepEqual(targets(noSpare),[]);
const colors=offer({...snap,mons:[{i:1,u:'s',s:1},{i:1,u:'n',s:0},{i:1,u:'friend',s:1,borrowed:true}]});
assert.equal(colors.selected,null,'an ordinary copy or loan is never a spare shiny');
const occupied={...snap,mons:snap.mons.map(m=>({...m})),capture505:{open:['kanto'],trades:[]}};
const id=targets(offer(occupied)).find(t=>!D.wild.catch505.kids[t.id]?.length)?.id;
assert.ok(id,'pick a final form with an actual candidate');
occupied.capture505.trades=[[id,true,'kanto'],[id,true,'kanto']];
assert.equal(ctx.PCP.tradeRoom688(occupied,D,true,1)(id),false,'in-flight copies fill the slot');
assert.ok(!targets(offer({...occupied})).some(t=>t.id===id),'no full destinations');
assert.equal(offer({...snap,capture505:{to:'johto'}}).roomKnown,false,'no room claim across linked sides');

// Check Magikarp evolution value-up advice!
const trKarp = ctx.PCP.surplusShinyTrade679(snap, D, { goalMode: 'live1', selectedUid: 'u_karp2', now });
assert.equal(trKarp.selected.id, 129);
assert.equal(trKarp.evoAdvice?.kind, 'up', 'Magikarp advises evolving to Gyarados for higher trade tier/score');
assert.match(trKarp.evoAdvice.text, /暴鲤龙/);

// Check live2 retention mode: root #1 keeps 2 copies, so with 3 Bulbasaurs (1 R2 + 2 R0), 2 are kept and only 1 is surplus; Magikarp has 2 copies so 0 surplus!
const trLive2 = ctx.PCP.surplusShinyTrade679(snap, D, { goalMode: 'live2', protectRank: 1, protectFav: true, now });
const bulbSurplus2 = trLive2.surplusMons.filter(x => x.id === 1);
const karpSurplus2 = trLive2.surplusMons.filter(x => x.id === 129);
assert.equal(bulbSurplus2.length, 1, 'In live2, 2 Bulbasaurs are kept (head cap 2) and only the 3rd is surplus');
assert.equal(karpSurplus2.length, 0, 'In live2, both Magikarps are kept (head cap 2) so 0 surplus');
console.log('PASS surplusShinyTrade679: live1/live2 retention, protection locks, >=2.5x reverse match, Bulbasaur vs Magikarp evo advice');
