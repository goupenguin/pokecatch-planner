'use strict';
// Official 0.6.252 isolated-engine outputs, no player saves. Optional live
// replay uses a caller-provided official bundle, not a redistributed copy.
const assert=require('node:assert/strict'),path=require('node:path');
const dir=path.resolve(process.env.PLANNER||__dirname);
global.self=global;require(dir+'/core.js');require(dir+'/calc.js');
const D={};for(const k of ['species','bloc','boss','xp','evo','live','moves','taste','ug','farm','story','mega','wild','guides','rewards'])D[k]=require(dir+'/data/'+k+'.json');
PCC.setData(D);
const cases=require('./test-ug252-engine-fixtures.json');
let errors=0,exact=0,max=0,timeErrors=0,seconds=0;
for(const r of cases){
 const snap=PCP.slim({trainer:r.seed,adv:{unlocked:102,chapter:101,badges:[]},mons:r.mon,under:{n:r.seq,extra:3}});
 snap.bossNight=r.night;
 const sh={...PCC.shinyCtx(snap),ugLimit:721,ugXp123:PCC.candyRules(snap)};
 const v=PCC.ugFixed252(r.b,snap.mons,sh,r.start,r.seed,r.seq);
 assert(v);const e=Math.abs(v.floor-r.floor);errors+=e;exact+=e===0;max=Math.max(max,e);
 const te=Math.abs(v.seconds-r.seconds);seconds+=te;timeErrors+=te>1e-6;
 if(e)console.log('floor divergence',r.b,r.seq,r.night,r.start,r.mon.map(m=>m.id),v.floor,r.floor);
}
console.log(JSON.stringify({cases:cases.length,exact,mae:errors/cases.length,max,secondsMAE:seconds/cases.length,timeErrors}));
if(!process.env.UG_COMPARE_ONLY)assert.equal(exact,cases.length,'all reference floor results must match');
