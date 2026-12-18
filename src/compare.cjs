'use strict';
const assert=require('node:assert/strict'),fs=require('fs');
global.self=global;require('./core');require('./calc');require('./compute');
const D={};for(const k of ['species','bloc','boss','xp','evo','live','moves','taste','ug','farm','story','mega','wild','guides','rewards'])D[k]=require('./data/'+k+'.json');PCJ.setData(D);PCJ.setLate();
const seed={id:29,since:12345678};
for(const [id,rank] of [[73821,3],[73821,5],[382,5],[130,5],[350,5],[445,5],[484,5]]){
 const s=PCP.slim({trainer:seed,adv:{unlocked:102,chapter:101,badges:[]},mons:[149,376,id].map(i=>({uid:i,id:i,level:100,rank:i===id?rank:5,shiny:false})),under:{n:3,extra:3}});
 let sh={...PCC.shinyCtx(s),ugLimit:721,ugXp123:PCC.candyRules(s)};
 assert.equal(s.mons[2].r,rank);assert(PCC.teamLegal(s.mons,PCC.BOSSRULE.ug));
 console.log(id,rank,Object.keys(D.ug.biomes).map(b=>Array.from({length:100},(_,j)=>PCC.ugFixed252(b,s.mons,sh,150,seed,j).floor).reduce((a,b)=>a+b)/100))
}
