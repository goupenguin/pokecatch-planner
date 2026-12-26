// Explicitly selected local snapshot only. Never emit a roster or an identifier.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
global.self=global;
const input=fs.realpathSync(process.argv[2]);
assert(!input.startsWith(fs.realpathSync(path.resolve(__dirname,'..'))+path.sep));
const bytes=fs.readFileSync(input),raw=JSON.parse(bytes);
require('../chrome/combat-core569.js');require('../chrome/core.js');require('../chrome/tower.js');
const s=PCP.slim(raw),week=PCT.weekKey(s.lastTick||Date.now());
const plan=PCT.plan(s,week,2.5,11);
assert.equal(plan.samples,11,'incomplete timed tower plan');
assert(PCT.complete418(plan,s,week));
const mons=new Map(s.mons.map(m=>[m.u,m]));
const first24=plan.roster.slice(0,24);assert.equal(first24.length,24);
assert.equal(new Set(first24.map(uid=>PCT.group184(mons.get(uid).i))).size,24);
const trials=PCT.compare184(s,week,null);
assert.equal(trials.n,11);
const hit=values=>values.filter(x=>x>=200).length;
console.log(JSON.stringify({openingSample:first24.length,roster:plan.roster.length,top:raw.tower?.top,weekBest:plan.observedBest,median:plan.floor,range:plan.range,
  on200:hit(plan.floors),other200:hit(trials.pairedFloors[+trials.auto]),mixed:trials.mixed,simulations:trials.n}));
assert(fs.readFileSync(input).equals(bytes));
