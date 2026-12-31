'use strict';
// Compare the planner to unmodified, fingerprinted public clients on synthetic trainers.
const assert=require('node:assert/strict'),path=require('node:path');
const {loadOfficialBundle}=require('../scripts/audit-official569.cjs');
const {client}=require('./client673.cjs');
global.self=global;
require('../chrome/core');
const {combatEngine432}=require('../chrome/tower');
const week='2026-12-28',lastTick=Date.parse(week+'T12:00Z');
const plain=x=>JSON.parse(JSON.stringify(x));
const dice=value=>()=> (value=(Math.imul(value,1664525)+1013904223)>>>0)/4294967296;
const time=class extends Date {constructor(...a){super(...(a.length?a:[lastTick]))}static now(){return lastTick}};
const ids=[493,49301,49302,49303,49304,49305,49306,49307,49308,49309,49310,49311,49312,49313,49314,49315,49316,49317];
const mon=(id,i)=>({uid:'m'+i,id,level:100,rank:5,shiny:false,reg:'kanto',xp:0});
const data=(e,roster,auto=true)=>{
 const s=e.Game.freshState();
 Object.assign(s,{trainer:{id:736,since:1},lastTick,autoSwitch:auto,mons:roster.map(mon)});
 e.Game.reset().mons=s.mons;s.team=s.mons.slice(0,6).map(m=>m.uid);
 e.Game.sandbox(s,()=>{const adv=e.Adventure.ensure();adv.chapter=83;adv.unlocked=100});
 return s;
};
const floorData=x=>plain([x.level,x.theme,x.boss,x.statMult,x.team]);
const builds=(process.env.TOWER736_BUILDS||'0640,06354').split(',');
for(const id of builds){
 const file=path.join(process.env.PCP_DIST633||'dist','public-'+id+'-app.js');
 assert.equal(client(file).id,id);
 const modern=id==='0640';
 let next=dice(1);
 const a=loadOfficialBundle(file,{random:()=>next()}).win;
 a.UI={fmt:String};a.Game.setClock(lastTick);
 const b=combatEngine432(Object.create(Math,{random:{value:()=>next()}}),time,modern);
 const snap={client640:modern,lastTick,mons:[]};
 let levels=0,fights=0,changes=0,turns=0;
 for(const w of [week,'2027-01-04','2027-01-11','2027-01-18'])for(let f=1;f<=300;f++){
   const expected=floorData(a.Tower.floorOf(f,w));
   assert.deepEqual(floorData(b.Tower.floorOf(f,w)),expected,'battle floor '+w+'/'+f);
   assert.deepEqual(floorData(PCT.floorOf(w,f,snap)),expected,'preview floor '+w+'/'+f);
   levels++;
 }
 for(const count of [1,2,17,18]){
   const compare=e=>{
     const s=data(e,ids.slice(0,count));
     s.mons.push({...mon(493,33),shiny:true}, {...mon(49302,34),rank:4});
     s.pension={mons:[{mon:s.mons.splice(0,1)[0]}],eggs:[]};
     e.Game.S.pension=s.pension;return e.Game.sandbox(s,()=>{
       const run=e.Tower.newRun(),m=run.mons[0];
       assert(m.forms?.length>=2);
       const own={...m,id:49301},foe={...own,foe:true,uid:'foe',src:null};
       return plain([m.id,m.forms,e.Game.statsOf(own),e.Game.maxHp(own),e.Game.statsOf(foe),e.Game.statsOf({...own,src:'missing'})]);
     });
   };
   assert.deepEqual(compare(b),compare(a),'distinct mastered plates '+count);
 }
 const play=(e,floor,auto,seed,roster)=>{
   next=dice(seed);e.Game.setClock?.(lastTick);
   const s=data(e,roster,auto),events=[];
   e.Game.S.pension=s.pension;return e.Game.sandbox(s,()=>{
     const run=e.Tower.newRun();run.floor=floor;
     assert(e.Adventure.startTower(true));
     next=dice(seed);e.Game.setDice?.(next);
     try{
       const key=x=>[x.id,x.shiny||false,x.sb||0,x.rank||0,x.statMult||1,e.Game.maxHp(x)];
       for(let j=0;j<250&&s.adv.tower;j++){
         const evs=e.Adventure.tick();
         for(const x of evs){
           if(x.type==='battleStart')events.push(['start',x.enemies.map(key)]);
           if(x.type==='plate')events.push(['form',x.from,x.to]);
           if(x.type==='attack')events.push(['hit',x.side,x.move?.key,x.damage,x.hp,x.cured??null]);
           if(x.type==='towerEnd'||x.type==='towerFloor')return plain(events);
         }
       }
       if(!s.adv.tower)return plain(events);throw Error('no floor end '+floor+' '+roster[0]+' '+auto+' '+events.length);
     }finally{e.Game.setDice?.(null)}
   });
 };
 for(const roster of [ids.concat([150,382,486,716,157,143]),[289,184,660,308,130,94,6,445],[382,486,716,157,143,68,635]]){
   for(const auto of [true,false])for(const f of [1,85,160,200,201,210,211,220,221,250]){
     const expected=play(a,f,auto,31+f,roster),actual=play(b,f,auto,31+f,roster);
     assert.deepEqual(actual,expected,'floor '+f+' auto '+auto+' lead '+roster[0]);
     fights++;changes+=expected.filter(x=>x[0]==='form').length;turns+=expected.filter(x=>x[0]==='hit').length;
   }
 }
 assert(changes>0&&turns>0);
 const runRoster=ids.concat([150,382,486,716,157,143,289,184,660,308,130,94,6,445]);
 for(const auto of [true,false])for(const seed of [3,19]){
   const s=data(a,runRoster,auto);
   const input={...snap,mons:s.mons.map(m=>({u:m.uid,i:m.id,l:m.level,r:m.rank,s:m.shiny,w:'box'})),
     seed:s.trainer,autoSwitch:auto,towerInput:{chapter:83,unlocked:100},dexShiny:[]};
   const expected=a.Game.sandbox(s,()=>{
     assert(a.Adventure.startTower(true));next=dice(seed);a.Game.setDice(next);
     try{for(let j=0;j<10000&&s.adv.tower;j++){
       for(const ev of a.Adventure.tick())if(ev.type==='towerEnd')return [ev.floor,j+1];
     }}finally{a.Game.setDice(null)}
     throw Error('incomplete tower run');
   });
   const traced=PCT.run(input,week,seed,()=>{}),fast=PCT.run(input,week,seed);
   assert.deepEqual([traced.floor,traced.actions],expected,'trace '+id+' '+seed+' '+auto);
   assert.deepEqual([fast.floor,fast.actions],expected,'fast '+id+' '+seed+' '+auto);
   console.log('run',id,seed,auto,expected);
 }
 const old=PCT.signature({...snap,client640:false});
 assert.notEqual(PCT.signature({...snap,client640:true}),old);
 console.log('PASS',id,{levels,fights,changes,turns});
}
