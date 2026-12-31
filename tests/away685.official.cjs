'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
global.window=global.self=global;
for(const f of ['combat-core569','core','calc'])require('../chrome/'+f+'.js');
const {official,worker,verify}=require('./boss677.official.cjs');
const {A,make,cold,ids,build}=official(),predict=worker();
if(build.id==='0640')PCC.setTiers(null,null,{client640:true});
const src=fs.readFileSync('chrome/game.js','utf8');
const part=(a,b)=>src.slice(src.indexOf(a),src.indexOf(b,src.indexOf(a)));
const guards=vm.runInNewContext('(()=>{'+part('  const owner685=', '  function check685(')+part('  function receipt685(', '  async function resume685(')+';return {target685,match685,receipt685}})()', {PCP,PCC});
let events=0,cases=0,balls=0,hits=0;
function replay(x,minutes){
 const raw=JSON.stringify(x),ref=cold(raw,minutes*60000,true);
 const sim=predict(raw,minutes,false,true,true);
 verify(ref,sim,x.adv.zone.id+' '+x.adv.zone.chroma);
 cases++;events+=ref.events.length;balls+=sim.balls;
 if(ref.elapsed!=null)hits++;
 return ref;
}
assert.equal(ids.length,56);
for(const id of ids){
 const x=make({id,chroma:true,step:0});
 const z=x.adv.zone,cfg=A.LegendZones.eliteKnobs(z.id,z.foe,5,true);
 const pair=PCC.awayChroma685(z.id,z.foe);
 assert(pair&&Math.abs(cfg.hp-pair[0])<1e-7&&Math.abs(cfg.power-pair[1])<1e-7,'coefficients '+id);
 assert(guards.target685(x).shiny);
 replay(x,5);
 const active=make({id,chroma:true,step:2,variant:1});
 active.adv.battle.enemies[0].hp=1;
 replay(active,10);
}
for(const id of [150,492,382,645]){
 replay(make({id,tries:820,step:1}),10);
}
const s=make({id:150,chroma:true,step:2}),job=guards.target685(s);
s.adv.battle.enemies[0].hp=1;
let found=false;
// 0.6.40 keeps the same capture roll across time changes. Start the
// disposable profile at its next successful serial for the first-ball case.
const modern=build.id==='0640';
if(modern){
 const expected=PCP.bossForecast736({...s,client640:true},{mode:'fixed'});
 assert(expected.first>0);
 s.bossN=expected.serial+expected.first-2;
}
for(let i=0;i<(modern?1:1000);i++){
 s.lastTick++;
 if(!predict(JSON.stringify(s),5,true,false,true).elapsed)continue;
 const result=replay(s,5);
 assert(result.elapsed&&result.balls===1);
 const caught=A.Game.S.mons.find(m=>m.id===150&&m.shiny);
 assert(caught,'reference inventory');
 const proof={...job,tick:s.lastTick,old:new Set(s.mons.map(m=>m.uid)),before:0};
 assert(guards.receipt685(A.Game.S,proof));
 for(const m of [{...caught,shiny:false},{...caught,id:151},{...caught,uid:s.mons[0].uid},{...caught,caughtAt:0}]){
  assert(!guards.receipt685({mons:[m]},proof));
 }
 found=true;break;
}
assert(found);
for(const edit of [x=>x.trainer.id++,x=>x.team.reverse(),x=>x.adv.zone.chroma=1,x=>x.adv.zone.foe++,x=>x.adv.event={},x=>x.adv.battle.kind='wild',x=>x.adv.zone.wb=true]){
 const other=structuredClone(s);edit(other);
 assert.throws(()=>guards.match685(job,other));
}
console.log('PASS AWAY685',ids.length,'zones',cases,'cases',events,'events',balls,'balls',hits,'hits');
