'use strict';
const assert=require('node:assert/strict');
global.self=global;require('./core');require('./pichu');require('./tower-engine');
const key=require('./data/wild.json').key, engine=createTowerEngine(Math,Date),g=engine.Game;
const dt=14400000,johto=engine.STORY.REGIONS.find(r=>r.key==='johto');
let eggs=0,forms=0;
for(const id of [123,222,456]){
 const state=g.freshState();state.trainer={id,since:456};state.mons=[{uid:10,id:17201,level:5}];
 const p=state.pension={tick:1,egg:dt/4,laid:13,eggs:[],bx:4,mons:[132,26,26,25].map((n,i)=>({mon:{uid:i+1,id:n,level:80,shiny:id!==222||i!==1},candy:0}))};
 const snap=PCP.slim(state,{}),t=PCP.pichu.timeline183(snap,key);
 assert.equal(t.assumed,false);assert.equal(t.stars.length,3);
 assert.equal(t.forms[0].ms,(t.forms[0].count-.25)*dt);
 g.sandbox(state,()=>{
  assert.equal(g.isDup({id:17201,uid:88,shiny:true}),false);
  const found=[],stars=[];johto.open=true;
  while(p.laid<=t.stars[2].k){
   g.pensionTick(p.tick+dt);const e=p.eggs.shift();assert(e);eggs++;
   if(e.id!==17201)continue;
   forms++;const shiny=g.fixedRoll('egg',e.k,0)<g.eggRate(e);
   found.push([e.k,shiny]);if(shiny)stars.push(e.k);
  }
  assert.deepEqual(found.slice(0,3),t.forms.map(r=>[r.k,r.shiny]));
  assert.deepEqual(stars,t.stars.map(r=>r.k));
  johto.open=false;p.laid=t.stars[0].k;g.pensionTick(p.tick+dt);assert.equal(p.eggs.shift().id,25);
 });
 const html=PCP.pichu.eggTable166({...snap,eggs:[{id:17201,k:2,known:true,shiny:false},{id:17201,k:4,known:true,shiny:true}]},key);
 assert.match(html,/刺刺耳皮丘 · 第 3 颗 · 已记录 普通色/);
 assert.match(html,/刺刺耳皮丘 · 第 5 颗 · 已记录 ✨/);
 const next=PCP.pichu.timeline183({...snap,eggLaid:t.stars[0].k+1,belue:0},key);
 assert.equal(next.stars[0].k,t.stars[1].k);
}
console.log('PASS actual pensionTick and eggRate',eggs,forms);
