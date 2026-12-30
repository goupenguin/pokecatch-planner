'use strict';
const assert=require('node:assert/strict');
global.self=global;
require('../chrome/core.js');
const D={};for(const k of ['species','evo','endgame565','nursery'])D[k]=require('../chrome/data/'+k+'.json');
const m=(u,i,l,r,extra)=>({u,i,l,r,w:'box',...extra});
const candidates=[m('compete',73831,39,5,{s:1}),m('below',647,69,5),m('ditto',132,99,5),m('ready',1,100,5),
  m('early',25,92,1),m('second',26,91,2),m('third',250,70,5),m('last',6,99,0),m('active',11,99,3),m('under',12,99,4,{w:'under0'}),
  m('loan',32,99,5,{lent:true}),m('f:guest:9',34,99,5),m('link',55,99,5,{link89:true})];
const get=(mons,limit)=>PCP.pickPensionLevelers678({mons,penSlots107:4,team:['active']},D,limit).picks.map(x=>x.mon.u);
if(process.argv.includes('--measure')){
  const many=Array.from({length:1600},(_,i)=>m('m'+i,1+i%600,1+i%99,i%6));
  const times=[];
  for(let j=0;j<32;j++){const t=performance.now();get(many);times.push(performance.now()-t)}
  console.log('elapsed ms median',times.slice(2).sort((a,b)=>a-b)[15].toFixed(3));
}else{
  assert.deepEqual(get(candidates),['early','second','third','last']);
  assert.deepEqual(get(candidates.slice().reverse(),2),['early','second']);
  assert.deepEqual(get([m('low',1,49,5),m('low2',2,35,5)]),[]);
  assert.deepEqual(get([m('same',25,90,2),m('same2',26,90,2),m('other',16,90,2)],2).includes('other'),true);
  assert.deepEqual(get([m('p',4,80,4,{w:'pension'}),...candidates]),['early','second','third']);
  console.log('PASS PEN710 ranked, level, family tie, busy, low-only and fallback');
}
