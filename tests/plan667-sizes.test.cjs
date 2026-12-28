'use strict';
const assert=require('node:assert/strict');
global.self=global.window=global;
for(const f of ['combat-core569','core','calc','boss-calc584'])require('../chrome/'+f+'.js');
const D=Object.fromEntries('species boss ug rewards xp live taste evo bloc moves guides mega'.split(' ').map(k=>[k,require('../chrome/data/'+k+'.json')]));
const C=PCC,BC=PCBossCalc584;C.setData(D);
const ids=[248,473,461,464,471,131],team=ids.map((i,k)=>({u:'own'+k,i,l:100,r:5,w:'box',s:0}));
const snap={seed:{id:'sim',since:1},mons:team,dexCaught:[],dexShiny:[],elite:{},team:team.map(x=>x.u)};
const sh=C.shinyCtx(snap),ctx={C,D,PCP,SNAP:snap,SH:sh,nm:String,monBy:u=>team.find(m=>m.u===u)};
const slots=team.map(m=>({uid:m.u,species:m.i,level:100,rank:5}));
const entries=BC.listBosses(D,C,snap,String);
const fixture=team.map(m=>({...m,s:1})),original=JSON.stringify(fixture);
const real=C.bossWin;
const full=(n,wins,time,lost)=>
  ({win:wins/n,trial:{wins,n,meanTurns:8,meanWinSteps:wins?time:undefined,lossSteps:lost},dealt:.9});
C.setTiers(snap);
C.setBattleMode(150,0,false);
const seen=new Map();
C.bossWin=(bid,group,sh,n,opt)=>{
  assert.equal(bid,150);
  assert.equal(n,2000);
  assert.equal(opt.lossSteps667,true);
  const second=opt.trialSeed===9713291;
  assert(second||opt.trialSeed===7353323);
  const omit=fixture.map((m,i)=>group.includes(m)?'':i).join('');
  seen.set(omit,(seen.get(omit)||0)+1);
  if(omit==='')return full(n,n,50,0);
  if(omit==='0')return full(n,n,second?51:20,0);
  if(omit==='1')return full(n,n-(second?1:0),15,second?30:0);
  if(omit==='2')return full(n,n,second?44:42,0);
  if(omit==='23')return full(n,n,second?39:41,0);
  if(omit==='3')return full(n,0,0,50000);
  if(omit==='5')return second?full(n,0,0,50000):full(n,1000,20,30000);
  return full(n,1500,40,15000);
};
const progress=[];
const rows=C.bossSizes667(150,fixture,sh,n=>progress.push(n));
assert.equal(seen.size,22);
assert.ok([...seen.values()].every(n=>n===2));
assert.deepEqual(progress,Array.from({length:22},(_,i)=>i+1));
assert.equal(rows.rows.filter(r=>r.omit.length===2).length,15);
assert.equal(rows.rows.filter(r=>r.omit.length===1).length,6);
assert.deepEqual(rows.better.omit,[2,3]);
assert.equal(rows.better.cost,44.8);
const row=omit=>rows.rows.find(r=>r.omit.join('')===omit);
assert.equal(row('0').faster,false);
assert.equal(row('1').wins,3999);
assert.equal(row('1').faster,false);
assert.equal(row('3').cost,null);
assert.equal(row('5').cost,112);
assert.equal(row('5').wins,1000);
assert.equal(row('2').faster,true);
C.bossWin=(b,g,x,n,opt)=>full(n,n,50,0);
assert.equal(C.bossSizes667(150,fixture,sh).better,null);
C.bossWin=(b,g,x,n,opt)=>g.length===6?full(n,n-1,50,10):full(n,n,40,0);
assert.equal(C.bossSizes667(150,fixture,sh).better,null);
C.bossWin=(b,g,x,n,opt)=>opt.trialSeed===7353323?full(n,n,50,0):full(n-1,n-1,40,0);
assert.equal(C.bossSizes667(150,fixture,sh),null);
C.bossWin=(b,g,x,n,opt)=>full(n,n-1,40,0);
assert.equal(C.bossSizes667(150,fixture,sh),null);
C.bossWin=real;
assert.equal(C.bossSizes667(150,fixture.slice(1),sh),null);
assert.equal(C.bossSizes667(150,fixture.map((m,i)=>i?m:fixture[1]),sh),null);
assert.equal(C.bossSizes667(150,fixture.map((m,i)=>i<2?{...m,borrowed:true}:m),sh),null);
assert.equal(C.bossSizes667(150,fixture.map((m,i)=>i?m:{...m,i:150,borrowed:true}),sh),null);
assert.equal(C.bossSizes667(1,fixture,sh),null);
for(const id of [150,71501]){
  C.setTiers(snap);
  if(id===71501)C.setBattleMode(id,5,true);
  const loan=fixture.map((m,i)=>i===4?{...m,borrowed:true,statMult:1.15,sb:18}:m);
  for(const t of [team,fixture,loan]){
    for(const n of [64,400,2000,4000,64]){
      const plain=C.bossTrials661(id,t,sh,n);
      const timed=C.bossTrials661(id,t,sh,n,{lossSteps667:true});
      assert.equal(plain.trial.lossSteps,undefined);
      assert.equal(plain.win,timed.win);
      assert.equal(plain.dealt,timed.dealt);
      assert.equal(plain.trial.meanWinSteps,timed.trial.meanWinSteps);
      assert.deepEqual(plain.stepStreams,timed.stepStreams);
      assert.equal(timed.trial.lossSteps>0,timed.trial.wins<n);
      assert.deepEqual(C.bossTrials661(id,t,sh,n),plain);
      if(n===4000){
        const lost=[7353323,9713291].map(trialSeed=>C.bossWin(id,t,sh,2000,{trialSeed,lossSteps667:true}).trial.lossSteps);
        assert.equal(lost[0]+lost[1],timed.trial.lossSteps);
      }
    }
  }
}
C.setTiers(snap);C.setBattleMode(150,0,false);
const realReport=C.bossSizes667(150,fixture,sh);
assert.equal(realReport.original.wins,4000);
assert.equal(realReport.rows.length,22);
assert.deepEqual(realReport.better.omit,[1,5]);
assert.ok(realReport.better.cost<realReport.original.cost);
assert.equal(JSON.stringify(fixture),original);
console.log('PASS PLAN667 22 teams, both 2000-trial runs, partial/failure/zero, 3999/4000 excluded, cache and loans. Real simulated seconds',realReport.original.cost,realReport.better.cost);
