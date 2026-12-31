'use strict';
// Offline public client, independent synthetic save for each branch.
const assert=require('node:assert/strict'),path=require('node:path');
const file=process.argv[2]||path.join(process.env.PCP_DIST633||'dist','public-0640-app.js');
const {version}=require('./client673.cjs').client(file);
const {loadOfficialBundle}=require('../scripts/audit-official569.cjs');
global.self=global;
require('../chrome/core.js');
async function replay(move){
  const A=loadOfficialBundle(file).win,G=A.Game,B=A.BlocBoss;
  A.UI={fmt:String};G.load();
  const s=G.S,day=A.Raids.dateKey(),event={day,boss:71,taste:'atk'};
  A.Cloud={...A.Cloud,user:{},touch(){},bloc:{day:async()=>({data:event})}};
  await B.loadDay();
  s.adv={badges:['Maître Kalos'],chapter:83,unlocked:101,nodes:[],node:0,gifts:{}};
  s.bloc={ignoreLock:true,played:null,last:null,best:-1};
  s.pension={pts:44000,lvSeen:8,mons:[],eggs:[],tick:G.time(),laid:0,supIn:1};
  s.items={};s.team=[];
  s.mons=[73831,132,36,383,486,716,250,184,376,248,26,25].map((id,i)=>
    ({id,uid:'m'+i,rank:5,level:100,xp:0,shiny:false,reg:'kanto'}));
  const team=s.mons.slice(0,10).map(m=>m.uid);
  s.eventTeams={bloc:team.slice()};
  const read=()=>JSON.parse(A.localStorage.getItem(A.CONFIG.SAVE_KEY));
  assert.equal(B.perDay(),2,'fixture must have a second attack');
  const start=B.attack(),first=read().bloc.last;
  assert.ok(start.dur>0&&first.at>0&&first.got>0);
  assert.deepEqual(first.team,team);
  const loot=()=>Object.fromEntries(Object.keys(first.items).map(k=>[k,G.itemCount(k)]));
  assert.deepEqual(first.items,loot(),'paid on start');
  if(move){
    const uid=move==='helper'?'m1':move==='other'?'m10':'m0';
    const result=G.toPension(uid,Infinity,move==='helper');
    assert.equal(result.mon?.uid,uid,result.error);
    assert.ok(G.time()-first.at<start.dur*1000,'moved during replay');
  }
  const stored=read(),picked=Array.from(B.picked(),m=>m.uid);
  assert.deepEqual(stored.bloc.last,first);
  assert.deepEqual(loot(),first.items);
  assert.equal(stored.bloc.runs,1);
  const next=B.attack();
  assert.deepEqual(Array.from(next.team,m=>m.uid),picked);
  assert.deepEqual(read().bloc.last.team,picked);
  const receipt=PCP.slim(read()).bloc.last;
  assert.deepEqual(receipt.team,picked,'retain a short starting team');
  assert.equal(receipt.at,read().bloc.last.at);
  const {at,...result}=first;
  return {result,duration:start.dur,stored:stored.eventTeams.bloc.length,picked};
}
(async()=>{
  const control=await replay(null);
  assert.equal(control.picked.length,10);
  for(const move of ['guest','helper','other']){
    const test=await replay(move);
    assert.deepEqual(test.result,control.result,'same input and settlement');
    assert.equal(test.duration,control.duration);
    assert.deepEqual(test.picked,control.picked.filter(u=>u!==({guest:'m0',helper:'m1'})[move]));
    console.log('PASS',version,move,'paid',test.result.items,'last',test.result.team.length,
      'stored',test.stored,'actual/next',test.picked.length);
  }
})().catch(e=>{console.error(e);process.exitCode=1});
