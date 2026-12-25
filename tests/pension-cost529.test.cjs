'use strict';
const assert=require('node:assert/strict');
global.self=global;for(const name of ['core','pichu','calc'])require('../chrome/'+name);
const D=Object.fromEntries(['xp','evo','live','species'].map(k=>[k,require('../chrome/data/'+k+'.json')]));
const pens=[74451,72821,73731,70062].map((i,k)=>({u:'p'+k,i,l:100,s:1,r:5,x:0,w:'pension',penCandy:140000}));
const mons=[...Object.keys(D.species.sp).map((id,j)=>({u:'b'+id,i:+id,l:52+j%42,s:j%2,r:j%6,x:0,w:'box'})),...pens];
const base={mons,eggTick:1700000000000,story:{unlocked:101,badges:[]},travelTo:['johto','hoenn','sinnoh','unova','kalos']};
const sequence=Array.from({length:40},(_,j)=>({...base,eggTick:base.eggTick+j*500,
  mons:mons.map(m=>m.w==='pension'?{...m,penCandy:m.penCandy+j*500}:m.i===9?{...m,x:j}:m)}));
const lines=[null,null,80,85,90,95];
const project=(rows,at=base.eggTick)=>JSON.stringify(rows.map(r=>r.family.members.map(x=>[x.mon.u,x.nextXp,...[x.capMs,x.levelMs,x.feedMs].map(ms=>ms==null||ms===0?ms:ms+at)])));
const start=project(PCP.pensionEstimates(base,D,lines));
function measure(optimized){
  let key,answer,runs=0,size=0;
  const t=performance.now();
  for(const x of sequence){
    const next=optimized?PCP.pensionKey528(x,D,x.mons.filter(m=>m.w==='pension')):
      x.mons.map(m=>m.w==='pension'?[m.u,m.i,m.l,m.r,m.x,m.s,m.link89,m.towerRegion,x.eggTick-m.penCandy].join(':'):m.l<100?[m.u,m.w,m.i,m.l,m.r,m.x,m.s,m.link89,m.towerRegion].join(':'):'').join('|');
    size+=next.length;
    if(key!==next){key=next;answer=project(PCP.pensionEstimates(x,D,lines),x.eggTick);runs++}
    assert.equal(answer,start);
  }
  return {runs,size,ms:performance.now()-t};
}
const signature=state=>PCP.pensionKey528(state,D,state.mons.filter(m=>m.w==='pension'));
for(const [i,changes] of [[443,{x:1}],[281,{link89:true}],[4,{l:100}],[74451,{penCandy:14}],[73731,{s:0}],[9,{i:373}]]){
 const after={...base,mons:base.mons.map(m=>m.i===i?{...m,...changes}:m)};
 assert.notEqual(signature(after),signature(base));
}
const results=[[],[]];measure(true);measure(false);
for(let r=0;r<5;r++)for(const n of r%2?[1,0]:[0,1])results[n].push(measure(!!n));
for(const [i,rows] of results.entries()){
 const row=rows.sort((a,b)=>a.ms-b.ms)[2];
 assert.equal(row.runs,i?1:40);
 console.log('PASS family input',i?'filtered':'all',mons.length,JSON.stringify(row));
}
