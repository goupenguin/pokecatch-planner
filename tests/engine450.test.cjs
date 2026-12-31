'use strict';
// Use --640 for the new rules. --historical keeps the original 4.x comparison
// available, including its older signature powers and speed tie handling.
const assert = require('node:assert/strict');
const {execFileSync} = require('node:child_process');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const root = path.resolve(__dirname, '..');
global.self = global;
require('../chrome/core.js');
require('../chrome/cf.js');

function engine(ref) {
  const ctx = vm.createContext(vm.constants.DONT_CONTEXTIFY);
  function load(file) {
    let source = ref
      ? execFileSync('git', ['show', ref + ':chrome/' + file],
          {cwd: root, encoding: 'utf8', maxBuffer: 8 << 20, windowsHide: true})
      : fs.readFileSync(path.join(root, 'chrome', file), 'utf8');
    // Game.setDice only accepts the exact function it registered. Observe
    // each value inside that function so it never falls back to Math.random.
    if (file === 'candy-engine.js') {
      const token = '(_a>>>0)/4294967296};return r.add(ha),ha}';
      assert.equal(source.split(token).length, 2);
      source = source.replace(token, 'self.draw450(h,(_a>>>0)/4294967296)};return r.add(ha),ha}');
    }
    vm.runInContext(source, ctx, {filename: file});
  }
  Object.assign(ctx, {self: ctx, onmessage: null, postMessage() {}, CustomEvent,
    structuredClone, performance, console, importScripts: (...files) => files.forEach(load)});
  load('candy-worker.js');
  const {Game, Adventure} = vm.runInContext('giantEngine', ctx);
  const {awayDice, curHp} = Game, {step} = Adventure;
  let rows, offset, row;
  ctx.draw450 = (seed, value) => {
    row.draws.push(seed > 30000, value);
    return value;
  };
  // Preserve native 32-trial batches. Shift both streams equally across batches.
  Game.awayDice = function(seed) {
    const ambient = seed > 30000;
    if (ambient) {
      assert.equal(seed, 30001 + rows.length);
      row = {seed: seed - 30000 + offset, draws: [], events: [], hp: 0, steps: 0};
      rows.push(row);
    } else assert.equal(seed + offset, row.seed);
    return awayDice.call(this, seed + offset);
  };
  Game.curHp = function(mon) {
    row.hp++;
    return curHp.call(this, mon);
  };
  Adventure.step = function() {
    const events = step.call(this);
    row.steps++;
    for (const e of events) {
      row.events.push(row.steps, e.type, e.side, e.uid, e.target, e.hp, e.floor,
        e.move?.id ?? e.move, e.damage, e.status, e.enemies?.map(m => m.id).join(','));
    }
    return events;
  };
  return (input, start) => {
    offset = start;
    rows = [];
    const t = performance.now();
    const result = ctx.replayTeam(structuredClone(input));
    const ms = performance.now() - t;
    assert.equal(rows.length, 32);
    assert.equal(result.floors.length, rows.length);
    assert.equal(result.receipts.length, rows.length);
    for (const [i, r] of rows.entries()) {
      assert(r.hp > 0 && r.draws.length && r.events.includes('battleStart') && r.events.includes('towerEnd'));
      assert(r.draws.includes(false), 'battle RNG was not installed');
      r.floor = result.floors[i];
      r.reward = result.receipts[i];
      r.events = JSON.stringify(r.events);
    }
    return {rows, ms, doubles: result.doubles};
  };
}

const old = engine(process.argv.includes('--historical') ? 'b85c40c' : '41fe10ed'), current = engine();
const scenarios = [
  ['dragon', [483,483,716,132,382,471], true, false],
  ['electric', [483,716,382,471,132,483], true, true],
  ['water', [132,471,716,483,382,485], false, false],
  ['normal', [74481,64601,464,639,48701,485], true, false]
].map(([type, ids, autoSwitch, ban]) => {
  const mons = ids.map((i,j) => ({u:'mock-'+j, i, l:96, r:4, s:j%2, w:'box',
    taste:{up:{spa:j+2}, h:'atk'}, b:ban && !j ? ['roar-of-time'] : []}));
  assert(PCF.legal(mons));
  const snap = {seed:{id:7,since:1}, client640:process.argv.includes('--640'), autoSwitch, story:{chapter:100,unlocked:101,badges:[]}};
  return PCF.experiment414(snap, mons, '2026-12-24', type, 32);
});

const stats = [old,current].map(() => ({hp:0, ms:0}));
let draws = 0, lower = 0, higher = 0;
for (const run of [old,current]) run(scenarios[0], 2000);
for (let batch = 0; batch < 32; batch++) {
  const q = scenarios[batch % scenarios.length], start = batch * 32;
  const pair = [];
  for (const k of ((batch + (batch >> 2)) % 2 ? [1,0] : [0,1])) {
    pair[k] = [old,current][k](q, start);
    stats[k].ms += pair[k].ms;
  }
  const [a,b] = pair;
  assert.equal(b.doubles, a.doubles);
  for (const [i,x] of a.rows.entries()) {
    const y = b.rows[i], label = q.type + ' seed ' + (start+i+1);
    assert.equal(x.seed,start+i+1);
    assert.equal(y.seed,x.seed,label);
    assert.equal(y.draws.length,x.draws.length,label);
    for (let j=0; j<x.draws.length; j++)
      if (!Object.is(y.draws[j],x.draws[j])) assert.fail(label + ' draw ' + (j >> 1));
    assert.equal(y.floor,x.floor,label);
    assert.deepEqual(structuredClone(y.reward),structuredClone(x.reward),label);
    assert.equal(y.steps,x.steps,label);
    if (y.events !== x.events) assert.fail(label + ' event mismatch');
    draws += x.draws.length / 2;
    stats[0].hp += x.hp;
    stats[1].hp += y.hp;
    lower += y.hp < x.hp;
    higher += y.hp > x.hp;
  }
}
console.log({trials:1024, draws, lower, higher, baseline:stats[0], current:stats[1],
  hpRatio:stats[1].hp/stats[0].hp, instrumentedTimeRatio:stats[1].ms/stats[0].ms});
