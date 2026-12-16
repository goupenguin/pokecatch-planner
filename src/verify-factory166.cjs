'use strict';
process.env.TZ='Asia/Shanghai';
const fs=require('fs');
global.self=global.window=global;
const read=f=>fs.readFileSync('chrome/'+f+'.js','utf8');
require(process.cwd()+'/chrome/giant.js');
// Local, optional replay of the exact public release audited in QA-1.6.4.
function engine164(){
 const wrapper=read('giant-engine');
 if(process.argv[2]!=="kalos164")throw Error("Use kalos164 and the 0.6.251 client path");
 const official=fs.readFileSync(process.argv[3],'utf8');
 if(require('node:crypto').createHash('sha256').update(official).digest('hex')!=='242da9ca976ca824b11b516c325ac10c03c24214dd2c5acd6d47382d368ee280')
   throw Error('Expected the 0.6.251 reference');
 const end=official.indexOf('a.SPRITE_BOUNDS=');
 if(end<0)throw Error('Missing replay boundary');
 return wrapper.slice(0,wrapper.indexOf('return (function(){')).replace('performance:self.performance','Date,performance:self.performance')+
  'return '+official.slice(0,end)+'null;return a})()})();\n'+wrapper.slice(wrapper.indexOf('const giantNames='));
}
const {CandyRun,Game,Adventure,CONFIG,WEATHER,STORY,n,prepare,setClock}=new Function(engine164()+'\n'+read('giant-worker').split('function simulate(')[0].replace("importScripts('giant-engine.js');","")+';return {...{CandyRun:giantEngine.CandyRun,Game,Adventure,CONFIG,WEATHER,STORY:giantEngine.STORY,n:giantNames,prepare,setClock:t=>clock=t}}')();
for(const reg of STORY.REGIONS)if(reg.key)reg.open=true;
const steps=STORY.CHAPTERS.flatMap(x=>x.steps),badges=steps.map(x=>x.badge).filter(Boolean);
const gifts=Object.fromEntries(steps.flatMap(x=>[x.candy,x.once,x.gift?.key]).filter(Boolean).map(x=>[x,true]));
const ids=Object.keys(Game.DEX).map(Number);
const seed={id:12345,since:1672000000000},team=[1,2,3,4,5,6];
const base=prepare({seed,team,badges,unlocked:101,autoSwitch:false,buffs:{},items:{},wildN:20000,dexCaught:ids,dexShiny:ids,giantContext:{gifts},story:{paid:STORY.CHAPTERS.flatMap((x,j)=>x.steps.map(k=>j+":"+k.leader))},mons:[64602,150,151,249,250,251,].map((i,j)=>({i,l:j?50:100,r:5,x:0,u:j+1}))});
const path=process.cwd()+'/src/';
require(path+'cf.js');PCF.set(...['bloc','moves','species','evo'].map(k=>require(path+'data/'+k+'.json')));
const assert=require('node:assert/strict');
Game.sandbox(base,()=>{
  let pools=0,battles=0;
  for(const dex of [151,251,386,493,649,721])for(const type of PCF.TYPES){
    assert.deepEqual(PCF.pool(type,dex),CandyRun.poolOf(type,dex).map(t=>t.id));pools++;
  }
  for(const day of ['2026-12-16','2026-12-17','2026-12-18'])for(const type of PCF.TYPES)
    for(let f=1;f<=150;f++){
      if(f%CONFIG.CANDY_RUN.STEP===0)continue;
      const expected=CandyRun.floorOf(f,{day,type}).team.map(t=>t[0]);
      assert.deepEqual(PCF.foes(day,f,type,CandyRun.maxDex()),expected);battles++;
    }
  console.log('PASS',pools,'factory pools and',battles,'conditional battles');
});
