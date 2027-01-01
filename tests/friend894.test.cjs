'use strict';
// Real picker worker and engine, synthetic accounts only. Never put a non-selected
// guest back in the eligible list when measuring an existing six-member team.
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const root=path.resolve('chrome');
global.self=global.window=global;
global.importScripts=(...files)=>files.forEach(f=>require(path.join(root,f)));
global.fetch=async f=>({ok:true,json:async()=>JSON.parse(fs.readFileSync(path.join(root,f),'utf8'))});
require(path.join(root,'worker.js'));
const rule=PCC.BOSSRULE.plain;
const box=[248,473,461,464,471,131].map((i,j)=>({u:'own'+j,i,l:100,r:5,s:0,w:'box'}));
const fast={u:'loan1',i:409,l:100,r:5,s:false,borrowed:true,group:'first'};
const slow={...box[5],u:'loan2',borrowed:true,group:'second'};
const held={...fast,selected:true};
const ids=box.map(m=>m.u),five=ids.slice(0,5),existing=five.concat(held.u);
const only={mode:'only',groups:['second']};
let serial=0;
async function check(name,{mons=box,team=ids,current=ids,offers=[],locked=[],priorityFriends,under,mode575,capture}={},test){
 const snap={client640:true,client641:true,seed:{id:894,since:1},story:{unlocked:101,chapter:101,badges:[]},mons,team:ids.slice(0,mons.length),dexCaught:[],dexShiny:[],elite:{},under:under||{slots:[]},eventTeams:{'zone:145':current}};
 const key=++serial,rows=[];
 global.postMessage=m=>{if(m.reqId582===key&&m.t!=='started709')rows.push(m)};
 await global.onmessage({data:{base:'data/',bid:145,normal:!mode575,mode575,capture,t:'friends472',kind:'boss',
   reqId582:key,budgetMs709:15000,rule,snap,team,current,locked,offers,priorityFriends,tempo647:true}});
 assert.equal(rows.length,1);
 const {result:r,error,reason}=rows[0];
 console.log(name,JSON.stringify({error,reason,team:r?.team,before:r?.currentTrial?.wins,after:r?.trial?.wins,
   oldSteps:r?.currentTrial?.meanWinSteps,steps:r?.trial?.meanWinSteps,retained:r?.retained}));
 if(r){
  assert.equal(r.team.length,6);assert.equal(new Set(r.team).size,6);
  const actual=r.team.map(u=>mons.concat(offers).find(m=>m.u===u));
  assert(actual.every(Boolean)&&PCC.teamLegal(actual,rule));
  assert(actual.filter(m=>m.borrowed).length<=1);
  assert(!r.team.some(u=>locked.includes(u)));
 }
 test(r,error,reason);
}
function keep(want){
 return (r,error)=>{
  assert(!error,error);assert.equal(r.retained,true);
  assert.deepEqual(r.team,want);assert.equal(r.currentTrial.n,4000);
  assert.equal(r.trial.n,4000);assert.deepEqual(r.trial,r.currentTrial);
 };
}
(async()=>{
 await check('six no spare',{offers:[slow]},keep(ids));
 await check('six no offers',{},keep(ids));
 await check('six faster loan',{offers:[fast]},(r,e)=>{
   assert(!e,e);assert(r.team.includes(fast.u));assert.equal(r.currentTrial.wins,4000);
   assert.equal(r.trial.wins,4000);assert(r.trial.meanWinSteps<r.currentTrial.meanWinSteps);
 });
 await check('already borrowed',{mons:box.slice(0,5),current:existing,offers:[held]},keep(existing));
 await check('held outside preference, no sixth',{mons:box.slice(0,5),current:existing,offers:[held],priorityFriends:only},keep(existing));
 await check('held outside preference, weak alternate',{current:existing,offers:[held,slow],priorityFriends:only},keep(existing));
 await check('stale duplicate base',{team:ids.with(1,ids[0]),offers:[slow]},keep(ids));
 await check('weaker owned preset',{current:existing,offers:[held,slow]},keep(existing));
 await check('sixth unavailable',{mons:box.slice(0,5),team:five,current:five},(r,e,reason)=>{
   assert(!r&&e);assert.equal(reason,'short-team');
 });
 await check('away must stay unavailable',{under:{slots:[{mons:[ids[5]]}]},current:five,offers:[]},(r,e)=>{
   assert(!r&&e);
 });
 await check('locked spare',{mons:box.concat({...fast,u:'busy',borrowed:false}),team:five.concat('busy'),locked:['busy'],offers:[slow]},keep(ids));
 console.log('PASS FRIEND894',serial,'worker scenarios');
})().catch(e=>{console.error(e);process.exitCode=1});
