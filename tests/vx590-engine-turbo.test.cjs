'use strict';
// Run from a checkout with the v5.8.0 history. No saves, network or generated files.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const root = path.resolve(__dirname, '..');
// Preserve values JSON alone would silently collapse in a frame snapshot.
function capture(key, value) {
  if (value === undefined) return '\u0000undefined';
  if (typeof value === 'number' && (!Number.isFinite(value) || Object.is(value, -0)))
    return '\u0000' + (Object.is(value, -0) ? '-0' : String(value));
  return value;
}
const modes = ['giant', 'candy', 'tower'];
const now = Date.parse('2026-12-26T12:00:00Z');
const sources = new Map();
function source(ref, file) {
  const key = ref + ':chrome/' + file;
  if (!sources.has(key)) sources.set(key, ref
    ? execFileSync('git', ['show', key], { cwd: root, encoding: 'utf8', maxBuffer: 8 << 20 })
    : fs.readFileSync(path.join(root, 'chrome', file), 'utf8'));
  return sources.get(key);
}
function load(ref, mode, standalone = false, firefox = false) {
  const w = vm.createContext(vm.constants.DONT_CONTEXTIFY);
  function read(file) { vm.runInContext(source(ref, file), w, {filename: file}); }
  Object.assign(w, {self:w, console, performance, structuredClone, CustomEvent, module:{exports:{}}});
  if (standalone) {
    read('engine-data570.js');
    if (mode === 'tower') read('turn-order.js');
  } else {
    w.importScripts = (...files) => files.forEach(read);
    if (ref) read('combat-core569.js'); // new worker entry points load this dependency themselves
  }
  w.Date = class extends Date {
    constructor(...a) { super(...(a.length ? a : [now])); }
    static now() { return now; }
  };
  w.Math.random = () => .25;
  // The old 408 dependency always reproduced Firefox's comparison order.
  // On V8 the native game's first tied pair is compared in reverse. Run
  // the baseline with the same host sort, and separately keep the original
  // Firefox comparison below. Do not change the engine being benchmarked.
  if (ref && mode === 'tower' && !firefox) {
    vm.runInContext('globalThis.PCPOrder408=(queue,roll)=>queue.sort((x,y)=>y.spe-x.spe||roll()-.5)',w);
  }
  read(mode + '-engine.js');
  if (!ref && !standalone) assert.equal(typeof w.PCPCombatCore569?.battleMoves590, 'function');
  if (mode === 'tower') { w.module={exports:{}}; read('tower.js'); }
  const E = mode === 'tower' ? w.module.exports.combatEngine432(w.Math, w.Date)
    : vm.runInContext('giantEngine', w);
  if (firefox && !ref) E.nativeOrder736=false;
  const { Game:G, Adventure:A } = E;
  const dex = Object.keys(G.DEX);
  assert.equal(dex.length, 910);
  return function trial(seed, fast, trace, variant = false) {
    const draws = [], frames = [];
    const rng = start => {
      let n = start;
      const next = () => (n = Math.imul(n,1664525)+1013904223 >>> 0) / 4294967296;
      if (!trace) return next;
      return () => { const n = next(); draws.push(start, n); return n; };
    };
    w.Math.random = rng(seed + 30000);
    const s = G.freshState();
    const tower = mode === 'tower', candy = mode === 'candy';
    const ids = tower ? [150,250,382,483,644,717,6,9,3,149,248,376,445,635,706,130,94,65]
      : [717,48701,483,64602,250,383];
    s.trainer = {id:424242,since:1700000000000};
    s.autoSwitch = seed % 2 !== 0;
    s.mons = ids.map((id,i) => ({uid:'m'+i, id:variant && !i ? 132 : id,
      level:tower ? 25 + i%6*14 : 100, rank:tower ? 3 : 5, shiny:!tower || i%2===0,
      ...(variant && i===1 ? {ban:['shadow-ball','dragon-claw'], taste:{up:{atk:20},h:'spd'}} : {})}));
    s.team = s.mons.slice(0,6).map(m=>m.uid);
    s.road = s.team.slice();
    for (const id of dex) s.dex[id] = {caught:1,shiny:true};
    if (mode === 'giant' && variant) {
      G.pcpReplay123 = {objects:new WeakMap(), ids:new Map(), table:[]};
    } else if (candy && fast) {
      G.pcpReplay123 = {objects:new WeakMap(), ids:new Map(), table:[], direct481:[], dex481:{},
        factory415:[], chosen434:[], status434:[], power415:[Object.create(null),Object.create(null)],
        matchup405:new Map(), move405:new Map(), unit405:new WeakMap(), unitNames405:new Map()};
      s.dex481 = G.pcpReplay123.dex481;
    } else delete G.pcpReplay123;
    return G.sandbox(s, () => {
      const adv = A.ensure();
      adv.chapter = tower ? 90 : 83;
      adv.unlocked = E.STORY.CHAPTERS.length;
      adv.badges = ['Maître','Maître Johto','Maître Hoenn','Maître Sinnoh','Maître Unys','Maître Kalos'];
      if (!tower) E.WEATHER.force(variant && mode==='giant' ? 'rain' : 'clear');
      G.setDice(rng(seed));
      if (tower) {
        assert.ok(A.startTower(true));
        if (fast) {
          s.pcpReady574 = adv;
          s.pcpTower574 = {unitNames:new Map(),direct:[],moveMap:new Map(),matchup:new Map(),
            matchupArr:[],status:[],singleMv:[]};
          s.pcpHeadless583 = true;
        }
      } else if (candy) {
        const day='2026-12-26';
        const run = {day,type:'ghost',from:1,floor:1,ms:0,at:now,got:{},skipPaid:true,
          mons:s.mons.map(m=>({...m,uid:'c:'+m.uid,src:m.uid}))};
        s.candy = {total:{},day,run};
        A.startTower(true,'candy',1);
        G.healTeam();
        if (fast) {
          s.pcpReady403 = adv;
          s.pcpStats405 = new WeakMap();
          s.pcpFast415 = {lineup434:[],hp:new WeakMap(),party:new Map(run.mons.map(m=>[m.uid,m]))};
          for (const m of run.mons) if (m.id !== 132) {
            m.limit439=G.maxHp(m); m.shape439=m.id; m.spe439=G.statsOf(m).spe;
          }
        }
      } else assert.ok(A.setChapter(83));
      for (let steps=1;steps<=40000;steps++) {
        const events = tower ? A.tick() : A.step();
        if (mode==='giant') A.addTime(Math.max(E.CONFIG.ACTION_MS,E.CONFIG.STEP_MS));
        if (trace) frames.push(JSON.stringify(events, capture));
        if (tower || candy ? !adv.tower || events.some(e=>e.type==='towerEnd')
          : events.some(e=>e.type==='chapterEnd' || e.type==='defeat')) {
          assert.ok(steps>1);
          G.setDice(null);
          const outcome = [steps, s.candy?.last?.floor, s.tower?.last?.floor, Array.from(events,e=>e.type)];
          if (trace) return {outcome,draws,frames,end:JSON.stringify([s.mons,s.candy,s.tower,s.adv], capture)};
          return outcome;
        }
      }
      throw Error(mode+' timeout');
    });
  };
}
const suite = ref => modes.map(mode=>load(ref,mode));
const base = suite('5a072b3'), current = suite('');
// Cache invalidation: same-size substitutions, rank fractions and late region unlocks.
{
  const K = require('../chrome/combat-core569.js');
  const index = K.chapterIndex590([{steps:[{kind:'gym',badge:'A'}]}]);
  const state = {unlocked:1,badges:['A']};
  index.ensureBadges(state);
  state.badges[0] = 'B';
  index.ensureBadges(state);
  assert.deepEqual(state.badges,['B','A']);
  const story = {REGIONS:[{open:false}],levelCap(adv) { return adv.badges[0]+Number(this.REGIONS[0].open); }};
  const cap = K.levelCap590(story,{});
  assert.equal(cap(state),'B0');
  state.badges[0] = 'C';
  assert.equal(cap(state),'C0');
  story.REGIONS[0].open = true;
  assert.equal(cap(state),'C1');
  for (const rank of [0,1,2,3,4,5,1.5,6]) assert.equal(K.rankScale590(1.15,rank),1.15**rank);
}
for (const [i,mode] of modes.entries()) {
  const bare = load('',mode,true);
  const firefox = mode === 'tower' && [load('5a072b3',mode,false,true),load('',mode,false,true)];
  let steps = 0;
  // Seed 170 reaches a level tie between two over-cap tower reserves.
  const seeds = mode === 'tower' ? [1,2,7,18,43,98,170] : [1,2,7,18,43,98];
  for (const seed of seeds) {
    const args = [seed, seed < 7 || (seed > 40 && seed < 100), true, seed === 43 || seed === 98];
    const expected = base[i](...args);
    assert.deepEqual(current[i](...args), expected, mode+' seed '+seed);
    if (seed===1) assert.deepEqual(bare(...args),expected,mode+' standalone');
    if (firefox) {
      const legacy=firefox[0](...args);
      assert.deepEqual(firefox[1](...args),legacy,'tower Firefox seed '+seed);
      if (seed===2) {
        assert.equal(legacy.frames.length,411);
        assert.equal(expected.frames.length,469);
      }
    }
    steps += expected.frames.length;
  }
  console.log('PASS '+mode+' '+seeds.length+' seeds, '+steps+' steps, full events, RNG, end state & standalone');
}
// Time full simulations, including fresh roster, per-trial caches and battle setup.
// Exclude VM/script loading, trace serialization and assertions comparing the two traces.
function timed(engines, start) {
  const results = [];
  const cpu0 = process.cpuUsage(), t = performance.now();
  for (let seed=start;seed<start+8;seed++) {
    for (const play of engines) results.push(play(seed,seed<start+4,false));
  }
  const wall = performance.now()-t, cpu = process.cpuUsage(cpu0);
  return {wall,cpu:(cpu.user+cpu.system)/1000,results};
}
const rounds = [];
for (let r=0;r<9;r++) {
  const start = 101+r*8;
  const [a,b,c,d] = [base,current,current,base].map(engines=>timed(engines,start));
  for (const trial of [b,c,d]) assert.deepEqual(trial.results,a.results);
  rounds.push([a,b,c,d]);
}
const missed = [];
for (const key of ['wall','cpu']) {
  const median = (i,j) => rounds.map(row=>(row[i][key]+row[j][key])/2).sort((a,b)=>a-b)[4];
  const a=median(0,3), b=median(1,2);
  console.log('ABBA 9 rounds median '+key+': '+a.toFixed(3)+' -> '+b.toFixed(3)+' ms, reduction '+(100-100*b/a).toFixed(2)+'%');
  if (!(a>0 && b<=a*.8)) missed.push(key);
}
assert.deepEqual(missed, [], 'reduction below 20%');
