'use strict';
// Public client, synthetic trainers only. Compare all floors and actual rewards,
// using the same two independent battle random streams as the released worker.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const file=process.argv[2]||process.env.PCP_PUBLIC_APP||'dist/public-06351-app.js';
const A=require('../scripts/audit-official569.cjs').loadOfficialBundle(file).win;
const modern=require('./client673.cjs').client(file).id==='0640';
const read=f=>fs.readFileSync('chrome/'+f,'utf8');
global.self=global;
require('../chrome/core.js');require('../chrome/cf.js');
const ctx=vm.createContext(vm.constants.DONT_CONTEXTIFY);
Object.assign(ctx,{self:ctx,onmessage:null,postMessage(){},CustomEvent,structuredClone,performance,console,
  importScripts:(...files)=>files.forEach(f=>vm.runInContext(read(f),ctx,{filename:f}))});
vm.runInContext(read('candy-worker.js'),ctx,{filename:'candy-worker.js'});
const day='2026-12-28',eg=require('../chrome/data/endgame565.json');
const combos=[eg.candy.rock,[[74451,1],[483,1],[647,1],[484,1],[383,1],[483,0]]];
const snap={client640:modern,seed:{id:654,since:1},story:{chapter:83,unlocked:101,badges:['Maître Hoenn','Maître Kalos']},dexShiny:[],dexCaught:[]};
function original(input,trial,owned=[]){
  const {Game,Adventure,CandyRun,WEATHER,CONFIG}=A;
  const state=ctx.prepare(structuredClone(input));
  // Use official data and fresh helpers, copying only the synthetic battle inputs.
  const x=Object.assign(Game.freshState(),{mons:state.mons,team:state.team,road:state.road,trainer:state.trainer,
    adv:state.adv,autoSwitch:state.autoSwitch,dex:state.dex,buddy:state.buddy,roam:state.roam});
  x.adv.unlocked=input.unlocked;x.adv.chapter=input.chapter;
  if(owned.length)x.pension={mons:owned.map((id,j)=>({mon:{uid:'owned'+j,id,rank:5,level:85}})),eggs:[]};
  const random=Math.random;
  try{return Game.sandbox(x,()=>{
    Math.random=Game.awayDice(30000+trial);Game.setDice(Game.awayDice(trial));WEATHER.force('clear');
    const run={day:input.day,type:input.type,from:1,floor:1,ms:0,at:Date.now(),mons:x.mons.map(m=>({...m,uid:'c:'+m.uid,src:m.uid})),got:{},skipPaid:true};
    if(owned.length)assert.equal(Game.godStat(run.mons[0]),input.god736);
    x.candy={total:{},day:input.day,run};Adventure.startTower(true,'candy',1);Game.healTeam();
    let doubles=0;
    for(let i=0;i<20000;i++){
      const events=Adventure.step();Adventure.addTime(Math.max(CONFIG.STEP_MS,CONFIG.ACTION_MS));
      if(events.some(x=>x.type==='battleStart')&&x.adv.battle?.slots===2)doubles++;
      if(events.some(x=>x.type==='towerEnd'))return {floor:x.candy.last.floor,got:{...x.candy.last.got},doubles};
    }
    throw Error('no settlement');
  })}finally{Math.random=random;Game.setDice(null)}
}
function makeQuery(pairs,n=32){
  const team=pairs.map(([i,s],j)=>{
    const [plus,h]=eg.tastes[i]||['atk','spa'];
    return {u:'sim'+j,i,s,l:100,r:5,b:[],taste:{h,up:{[plus]:25},n:25,sw:{}}};
  });
  return PCF.experiment414(snap,team,day,'rock',n);
}
module.exports={original,queries:combos.map(p=>makeQuery(p,12))};
if(require.main===module){
let n=0;
for(const [index,pairs] of combos.entries()){
  const query=makeQuery(pairs),team=query.mons;
  const result=ctx.replayTeam(query),expected=[];
  let doubles=0;
  for(let trial=1;trial<=32;trial++){
    const off=original(query,trial);
    assert.equal(off.floor,result.floors[trial-1],'floor '+index+'/'+trial);
    assert.deepEqual(off.got,{...result.receipts[trial-1]},'rewards '+index+'/'+trial);
    expected.push(off.floor);doubles+=off.doubles;n++;
  }
  assert.equal(doubles,result.doubles);
  const settled=PCF.settle314(team,result,32);
  assert(settled);console.log(index?'challenger':'graduation',settled.avg,settled.lo,settled.hi,settled.rewards,'doubles',doubles);
}
if(modern){
  const ids=[493,184,289,308,660,716],pairs=ids.map((id,i)=>[id,1-i%2]);
  const extra=Array.from({length:17},(_,i)=>49301+i),keys=new Set(),sources=new Set();
  let prefix;
  for(const count of [18,1,7]){
    const bonus=count===18?.2:count*.01;
    const team=makeQuery(pairs).mons;team[0].god736=bonus;
    const next={...snap,god736:{bonus},dexShiny:Array.from({length:250},(_,i)=>i*2+1)};
    const query=PCF.experiment414(next,team,day,'rock',12);
    assert.equal(query.god736,bonus);
    keys.add(PCF.replay404(next,team,day,'rock',12).key);
    if(prefix)query.prefix404=prefix;
    const result=ctx.replayTeam(query);
    sources.add(result.source450);prefix=result;
    let duos=0;
    for(let i=0;i<12;i++){
      const want=original(query,i+1,extra.slice(0,count-1));
      assert.equal(want.floor,result.floors[i],'forms '+count+' seed '+(i+1));
      assert.deepEqual(want.got,{...result.receipts[i]});duos+=want.doubles;n++;
    }
    assert.equal(duos,result.doubles);
  }
  assert.equal(keys.size,3);assert.equal(sources.size,3);
}
console.log('PASS public game and actual worker',n,'paired battles');
}
