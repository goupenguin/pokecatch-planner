'use strict';
// Usage: UG_FIXTURE_HOUR=12|23 node src/verify-ug252-official.cjs /local/official-bundle.js
// No game source distributed. VM uses synthetic saves, no real browser, network or storage.
const assert=require('node:assert/strict');
const A=require('./verify-ug252-engine-vm.cjs'),G=A.Game,U=A.Underground;
global.self=global;require('./core');require('./calc');
const D={};for(const k of ['species','bloc','boss','xp','evo','live','moves','taste','ug','farm','story','mega','wild','guides','rewards'])D[k]=require('./data/'+k+'.json');PCC.setData(D);
const night=+process.env.UG_FIXTURE_HOUR>=20||+process.env.UG_FIXTURE_HOUR<8;
const cases=require('./test-ug252-engine-fixtures.json').filter(r=>r.night===night),regions=A.STORY.REGIONS.filter(r=>r.key);
const category=new Map();for(const [i,it] of A.CONFIG.UNDERGROUND.LOOT.ITEMS.entries())if(it.kind==='item')for(const id of it.of||[it.id])category.set(id,i===2?'rare':i<=6?'exp':i<=10?'evo':'berry');
(async()=>{
 let n=0;
 for(const r of cases){
  // Exercise both full-open actual endgame saves and restricted reward pools.
  if(process.env.UG_ANCIENT){
    if(n>=32)break;
    Object.assign(r,{b:'ancient',start:150,seq:n,seed:cases[0].seed,mon:[64602,373,716].map((id,i)=>({id,uid:i+1,level:100,rank:5,shiny:i===1,xp:0}))});
  }
  const opened=n%2?regions.map(x=>x.key):['kanto'];
  for(const x of regions)x.open=opened.includes(x.key);
  const S=G.freshState();G.__fixtureState(S);S.trainer={...r.seed};
  S.adv={unlocked:102,chapter:101,badges:[]};S.travel={to:opened};
  S.mons=structuredClone(r.mon);S.team=S.mons.map(m=>m.uid);
  const snap=PCP.slim({...S,under:{n:r.seq,extra:3}});snap.bossNight=night;
  const sh={...PCC.shinyCtx(snap),ugLimit:721,ugXp123:PCC.candyRules(snap)};
  const model=PCC.ugFixed252(r.b,snap.mons,sh,r.start,r.seed,r.seq,true);
  const real=await U.simulate(S.mons,U.themeOf(r.b),r.start,r.seq);
  if(process.env.UG_ANCIENT)console.log("ancient",n,real.floors+1);
  assert.equal(model.floor,real.floors,'floor '+JSON.stringify([r.b,r.seq,r.start,night]));
  assert(Math.abs(model.seconds-(real.end+1)*2.8)<1e-6,'duration');
  assert.equal(model.trace.length,real.floors-r.start+1);
  for(let i=0;i<model.trace.length;i++){
    const k=r.start+i-1;
    assert.deepEqual(model.trace[i],[real.at[k],...r.mon.map(m=>Math.round(real.hp[m.uid][k]*100))],'checkpoint '+[n,k+1,model.trace[i],real.at[k],...r.mon.map(m=>real.hp[m.uid][k])]);
  }
  const ref=U.lootSum({res:real},real.floors),prediction=PCP.ugPreview(snap,r.start,real.floors);
  assert.deepEqual(prediction.geo,Array.from(ref.geodes),'geodes');
  const totals={rare:0,plate:ref.plates.length,money:ref.money,shards:ref.shards,exp:0,evo:0,berry:0,fossil:ref.fossils.length};
  for(const [id,count] of Object.entries(ref.items))totals[category.get(id)]+=count;
  assert.deepEqual(prediction.totals252,totals,'loot '+JSON.stringify([r.b,r.seq,r.start,night,opened]));
  if(++n%24===0)console.log('official cases',n);
 }
 console.log('PASS official engine, floor, duration, geodes and eight reward categories:',n,'night',night);
})().catch(e=>{console.error(e.message);process.exit(1)});
