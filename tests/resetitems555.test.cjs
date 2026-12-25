'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');

global.self = global;
require('../chrome/core.js');

// Verify all 0.6.32 chapter-farmable legendary-unlock & one-time items exist in official client and match PCP.itemResetRules555
const pub = fs.readFileSync('dist/public509-app.js', 'utf8');
for (const needle of [
  '"adamant-orb":{p:.05,owns:[480,481,482]}',
  '"lustrous-orb":{p:.05,owns:[480,481,482]}',
  'gracidea:{p:1,owns:[492],team:[492],day:!0',
  '"light-stone":{p:.05,badge:"Maître Unys"}',
  '"dark-stone":{p:.05,badge:"Maître Unys"}',
  '"reveal-glass":{p:.1,owns:[645]}',
  '"egg:490":jl',
  '"egg:636":{p:1,sure:!0,badge:"Maître Unys",skies:["sun"]',
  'questFind:{item:"axew-fang",p:.1,upTo:10,until:"axew-nest"}',
  '"deep-sea-tooth":.1',
  '"prism-scale":.1',
  '"deep-sea-scale":.1',
  '"whipped-dream":.1',
  'sachet:.1',
  'CELLS:{item:"zygarde-cell",rate:.05,need:100,region:"kalos",owns:[716,717]}'
]) {
  assert(pub.includes(needle), 'Missing 0.6.32 needle: ' + needle);
}

// 1. wildGifts preserves all one-time loot flags
const giftSample = {
  'adamant-orb': true, 'lustrous-orb': true, gracidea: true,
  'light-stone': true, 'dark-stone': true, 'reveal-glass': true,
  'egg:490': true, 'egg:636': true, 'axew-nest': true,
  'deep-sea-tooth': true, 'prism-scale': true, 'deep-sea-scale': true,
  'whipped-dream': true, sachet: true
};
const slimGifts = PCP.wildGifts(giftSample);
for (const k of Object.keys(giftSample)) {
  assert.equal(slimGifts[k], true, 'wildGifts must preserve ' + k);
}

// 2. Orbs joint & single farming + node-accurate early reset + immediate stop on drop
const baseMons = [480, 481, 482, 492, 645, 716, 717].map((i, idx) => ({ u: 'u' + idx, i, l: 80, r: 2, s: 0 }));
const baseSnap = {
  seed: { id: 77, since: 100 },
  mons: baseMons,
  team: ['u3'], // Shaymin (492) in active party
  dexCaught: [480, 481, 482, 492, 645, 716, 717],
  dexLost: [],
  dexShiny: [],
  items: { 'axew-fang': 4, 'zygarde-cell': 35 },
  story: { unlocked: 95, badges: ['Maître Sinnoh', 'Maître Unys'] },
  wildGifts: {}
};
const dayNoon = new Date(2026, 5, 15, 12, 0, 0).getTime(); // 12:00 local daytime

const rows = PCP.itemResetRows555(baseSnap, {
  adv: { chapter: 50, unlocked: 95, badges: ['Maître Sinnoh', 'Maître Unys'], gifts: {}, questFrom: { 'egg:490': 0 }, nodes: [] },
  stats: { hatched: 25 },
  team: ['u3'],
  items: { 'axew-fang': 4, 'zygarde-cell': 35 }
}, dayNoon);

const ids = rows.filter(r => !r.preview304).map(r => r.itemKey);
for (const expected of ['orbs', 'gracidea', 'unova-stones', 'reveal-glass', 'egg:490', 'axew-fang', 'zygarde-cell', 'deep-sea-tooth', 'deep-sea-scale', 'whipped-dream', 'sachet']) {
  assert(ids.includes(expected), 'Expected active item target ' + expected + ' in ' + JSON.stringify(ids));
}

// 3. Plan behavior for loot item (orbs in ch 50 Mont Couronné):
// (a) Different chapter -> 'go' to chapter 50
let plan = PCP.itemResetPlan555('orbs', {
  adv: { chapter: 10, unlocked: 95, gifts: {}, node: 0, nodes: [{ type: 'wild', name: 'Route 1' }] }
}, baseSnap, dayNoon, false);
assert.equal(plan.act, 'go');
assert.equal(plan.chapter, 50);

// (b) In chapter 50, map generated NO item node at Mont Couronné -> immediate reset at node 0!
plan = PCP.itemResetPlan555('orbs', {
  adv: {
    chapter: 50, unlocked: 95, gifts: {}, node: 0,
    nodes: [
      { type: 'wild', name: 'Route 207' },
      { type: 'wild', name: 'Mont Couronné' },
      { type: 'heal', name: 'Unionpolis' }
    ]
  }
}, baseSnap, dayNoon, false);
assert.equal(plan.act, 'reset');

// (c) In chapter 50, Mont Couronné item node is at index 2, player is at node 1 -> wait/run until index 2 resolves!
const nodesWithItem = [
  { type: 'wild', name: 'Route 207' },
  { type: 'wild', name: 'Mont Couronné' },
  { type: 'item', name: 'Mont Couronné' },
  { type: 'wild', name: 'Route 208' },
  { type: 'heal', name: 'Unionpolis' }
];
plan = PCP.itemResetPlan555('orbs', {
  adv: { chapter: 50, unlocked: 95, gifts: {}, node: 1, nodes: nodesWithItem }
}, baseSnap, dayNoon, false);
assert.equal(plan.act, 'wait');
assert.equal(plan.stopAt, 2);

// At node 2 (stepping onto item node) -> still wait!
plan = PCP.itemResetPlan555('orbs', {
  adv: { chapter: 50, unlocked: 95, gifts: {}, node: 2, nodes: nodesWithItem }
}, baseSnap, dayNoon, false);
assert.equal(plan.act, 'wait');

// At node 3 (passed item node without dropping both) -> immediate early reset without fighting Route 208!
plan = PCP.itemResetPlan555('orbs', {
  adv: { chapter: 50, unlocked: 95, gifts: { 'adamant-orb': true }, node: 3, nodes: nodesWithItem }
}, baseSnap, dayNoon, false);
assert.equal(plan.act, 'reset');
assert.match(plan.why, /白玉宝玉/);

// Both orbs dropped -> immediate stop (0 lost drops)!
plan = PCP.itemResetPlan555('orbs', {
  adv: { chapter: 50, unlocked: 95, gifts: { 'adamant-orb': true, 'lustrous-orb': true }, node: 3, nodes: nodesWithItem }
}, baseSnap, dayNoon, false);
assert.equal(plan.act, 'stop');
assert.equal(plan.completed, true);

// 4. Shiny wild encounter guard: never reset or travel during a shiny battle!
plan = PCP.itemResetPlan555('orbs', {
  adv: { chapter: 50, unlocked: 95, gifts: {}, node: 3, nodes: nodesWithItem, battle: { kind: 'wild', enemies: [{ id: 41, shiny: true }] } }
}, baseSnap, dayNoon, true);
assert.equal(plan.act, 'wait');
assert.match(plan.why, /异色/);

// 5. Gracidea prerequisite checks (Shaymin in active party & daytime)
const nightTime = new Date(2026, 5, 15, 22, 30, 0).getTime();
plan = PCP.itemResetPlan555('gracidea', {
  adv: { chapter: 49, unlocked: 95, gifts: {}, node: 0, nodes: [{ type: 'item', name: 'Pré de Floraville' }] },
  team: ['u0'] // Shaymin NOT in active party
}, { ...baseSnap, team: ['u0'] }, dayNoon, false);
assert.equal(plan.act, 'stop');
assert.match(plan.why, /谢米/);

plan = PCP.itemResetPlan555('gracidea', {
  adv: { chapter: 49, unlocked: 95, gifts: {}, node: 0, nodes: [{ type: 'item', name: 'Pré de Floraville' }] },
  team: ['u3']
}, baseSnap, nightTime, false);
assert.equal(plan.act, 'wait');
assert.match(plan.why, /白天/);

// 6. Prism Scale low-tide 3h window check
const lowTideAt = 0; // floor(0 / 10800000) % 2 === 0 -> low tide
const highTideAt = 3 * 3600000 + 60000; // odd 3h block -> high tide
plan = PCP.itemResetPlan555('prism-scale', {
  adv: { chapter: 39, unlocked: 95, gifts: {}, node: 0, nodes: [{ type: 'wild', name: 'Route 125' }] }
}, baseSnap, highTideAt, false);
assert.equal(plan.act, 'wait');
assert.match(plan.why, /退潮/);

plan = PCP.itemResetPlan555('prism-scale', {
  adv: { chapter: 39, unlocked: 95, gifts: {}, node: 0, nodes: [{ type: 'item', name: 'Salle de glace' }] }
}, baseSnap, lowTideAt, false);
assert.equal(plan.act, 'wait');
assert.equal(plan.stopAt, 0);

// 7. Axew fang < 10 vs >= 10 -> static 610 transition
plan = PCP.itemResetPlan555('axew-fang', {
  adv: { chapter: 72, unlocked: 95, gifts: {}, node: 0, nodes: [{ type: 'wild', name: 'Grotte Parsemille' }] },
  items: { 'axew-fang': 6 }
}, { ...baseSnap, items: { 'axew-fang': 6 } }, dayNoon, false);
assert.equal(plan.act, 'reset');
assert.match(plan.why, /6\/10/);

plan = PCP.itemResetPlan555('axew-fang', {
  adv: { chapter: 72, unlocked: 95, gifts: {}, node: 1, nodes: [{ type: 'wild', name: 'Grotte Parsemille' }, { type: 'static', name: 'Grotte Parsemille', once: 'axew-nest', id: 610 }] },
  items: { 'axew-fang': 10 }
}, { ...baseSnap, items: { 'axew-fang': 10 } }, dayNoon, false);
assert.equal(plan.act, 'wait');

// 8. Zygarde cells early grass reset & 100/100 completion
const kalosNodes = [
  { type: 'wild', name: 'Route 2' },
  { type: 'wild', name: 'Route 2' },
  { type: 'wild', name: 'Route 2' },
  { type: 'trainer', name: 'Forêt de Neuvartault' },
  { type: 'trainer', name: 'Forêt de Neuvartault' },
  { type: 'gym', name: 'Arène' }
];
plan = PCP.itemResetPlan555('zygarde-cell', {
  adv: { chapter: 84, unlocked: 95, gifts: {}, node: 3, nodes: kalosNodes },
  items: { 'zygarde-cell': 42 }
}, { ...baseSnap, items: { 'zygarde-cell': 42 } }, dayNoon, false);
assert.equal(plan.act, 'reset');

plan = PCP.itemResetPlan555('zygarde-cell', {
  adv: { chapter: 84, unlocked: 95, gifts: {}, node: 1, nodes: kalosNodes },
  items: { 'zygarde-cell': 90 },
  link: { stash: { items: { 'zygarde-cell': 10 } } }
}, { ...baseSnap, items: { 'zygarde-cell': 100 } }, dayNoon, false);
assert.equal(plan.act, 'stop');
assert.equal(plan.completed, true);

console.log('PASS resetitems555 all 13 legendary-unlock & one-time chapter item loops');
