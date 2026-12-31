'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve('chrome');
global.window=global.self=global;
global.importScripts=(...files)=>files.forEach(f=>require(path.join(root,f)));
global.fetch=async f=>({ok:true,json:async()=>JSON.parse(fs.readFileSync(path.join(root,f),'utf8'))});
require('../chrome/worker.js');
const C=global.PCC;
const mons=[248,473,461,464,471,131].map((i,j)=>({u:'m'+j,i,l:100,r:5,s:1,sb:20,w:'box'}));
const team=mons.map(m=>m.u);
const snap={seed:{id:'fixture',since:1},mons,team,dexCaught:[],dexShiny:[],story:{chapter:101,unlocked:101,badges:[]},under:{slots:[]},elite:{},client640:true};
const offers=[6,9,94].map((i,j)=>({i,u:'lend440-'+j,group:'group'+j,borrowed:true,l:30,r:0,s:0,statMult:1}));
const priorityFriends={mode:'prefer',groups:['group0','group1']};
const friend746={zone:145,eligible:offers.map(({u},i)=>({u,used:[2,0,0][i]}))};
async function run(opt={}){
  let reply;
  global.postMessage=x=>{if(x.result||x.error)reply=x};
  const data={t:'friends472',base:'data/',kind:'boss',snap,normal:true,bid:145,team,current:team,
    offers,priorityFriends,friend746,rule:C.BOSSRULE.legend,tempo647:true,...opt};
  const before=JSON.stringify(data);
  await global.onmessage({data});
  assert.equal(JSON.stringify(data),before);
  assert(!reply?.error,reply?.error);
  return reply.result;
}
(async()=>{
  const initial=await run({priorityFriends:null,friend746:null}),real=await run();
  assert.equal(C.bossZone(145),145);
  assert.deepEqual(real.team,initial.team);
  assert.equal(real.trial.n,4000);
  assert(!JSON.stringify(real).includes('group'));
  assert.equal(real.friend746.borrowed,offers[1].u);
  assert.equal(real.friend746.fiveWins,4000);assert.equal(real.friend746.wins,4000);
  const original=C.bossWin,records=[];
  let score=()=>0;
  C.bossWin=(id,t,sh,n,opt)=>{
    const loan=t.find(x=>x.borrowed)?.u;
    const lost=n===2000?score(t,loan,opt?.trialSeed):0;
    if(n===2000)records.push([t.map(m=>m.u).join(','),opt?.trialSeed]);
    if(lost==='short')return {win:1,trial:{n:100,wins:100}};
    const wins=n-lost;
    return {win:wins/n,dealt:1,samples:n,trial:{n,wins,meanWinSteps:loan?60:40,meanTurns:3}};
  };
  let out=await run();
  assert.deepEqual(out.team,team);
  assert.equal(out.friend746.borrowed,offers[1].u,'prefer less used star, skip stranger');
  assert.equal(out.friend746.fiveWins,4000);assert.equal(out.friend746.wins,4000);
  assert.equal(new Set(records.map(x=>JSON.stringify(x))).size,records.length);
  assert.equal(records.filter(([k])=>k.split(',').length===5).length,2);
  for(const opt of [{friend746:null},{friend746:{...friend746,zone:150}},
      {friend746:{zone:145,eligible:[{u:offers[1].u,used:3}]}},{priorityFriends:null},
      {friend746:{zone:145,eligible:[{u:offers[2].u,used:1}]}},{snap:{...snap,cur:{again:true}}},
      {snap:{...snap,dexCaught:[145]}},{capture:true}]){
    assert.equal((await run(opt)).friend746,undefined);
  }
  score=(t,g)=>t.length===5?1:0;
  out=await run();
  assert.equal(out.friend746.fiveWins,3998);
  score=(t,g,seed)=>t.length===5&&seed===9713291?2:0;
  assert.equal((await run()).friend746,undefined,'one weak stream cannot hide in the total');
  score=t=>t.length===5?'short':0;
  out=await run();assert(!out.friend746);assert.deepEqual(out.team,team);
  score=(t,g)=>g?2:0;
  assert.equal((await run()).friend746,undefined,'six must also pass');
  score=(t,g)=>g===offers[1].u?3:0;
  assert.equal((await run()).friend746.borrowed,offers[0].u);
  score=()=>0;
  out=await run({offers:offers.map((m,i)=>i===1?{...m,i:150}:m)});
  assert.equal(out.friend746.borrowed,offers[0].u);
  out=await run({priorityFriends:{mode:'only',groups:['group0']}});
  assert.equal(out.friend746.borrowed,offers[0].u);
  assert(!C.friendTeam746(493,mons,offers,C.BOSSRULE.legend,friend746,[],assert.fail,()=>true));
  assert(!C.friendTeam746(145,mons,offers,C.BOSSRULE.legend,friend746,[],assert.fail,()=>false));
  C.bossWin=original;
  console.log('PASS FRIEND746 worker: default team, stars, quotas, normal only, distinct full streams, no partial plan');
})().catch(e=>{console.error(e);process.exitCode=1});
