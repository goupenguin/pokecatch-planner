'use strict';
const assert=require('node:assert/strict');
global.self=global;
for(const file of ['core','calc','cf','bloc','tower','training140','view140'])require('./'+file+'.js');
const D=Object.fromEntries(['species','moves','evo','bloc'].map(k=>[k,require('./data/'+k+'.json')]));
PCC.setData(D);PCB.set(D.bloc);PCB.setMoves(D.moves);PCF.set(D.bloc,D.moves,D.species,D.evo);
const I=PCInvest,V=PCInvestView;
const delta=(kind,b,a,o)=>I.compare(kind,I.summarize(kind,b,o),I.summarize(kind,a,o),o);
let r=delta('tower',[129],[130],{record:129,paid:129});
assert.equal(r.score,285);assert.equal(r.delta.bp,25);assert.equal(r.delta.stepBP,260);
assert.match(V.items(r.delta),/285 BP/);
assert.equal(delta('tower',[128],[129],{record:128,paid:128}).score,5);
assert.equal(delta('tower',[129],[130],{record:130,paid:130}).score,0);
assert.equal(delta('tower',[129],[130],{record:129,paid:130}).score,25);
assert.equal(delta('tower',[129],[130],{record:130,paid:129}).score,260);
assert.equal(delta('tower',[149],[150],{record:149,paid:149}).delta.eggs,1);
assert.equal(delta('tower',[128,128],[129,131],{record:129,paid:129}).score,145);
assert.equal(delta('candy',[128],[129],{}).score,0);
r=delta('candy',[129,129],[129,130],{});
assert.equal(r.gate.f,130);assert.equal(r.gate.next,1);
assert.equal(r.delta['rare-candy'],2.5);
assert.equal(r.delta['exp-candy-big'],PCF.rewardAt(130).n/2);
assert.equal(delta('bloc',[7],[8],{taste:'atk'}).delta.rb,3);
for(const taste of ['atk','all']){
 for(let i=1;i<PCB.steps(taste).length;i++){
  const d=delta('bloc',[i-1],[i],{taste}),s=PCB.steps(taste)[i];
  assert.equal(d.delta.got,s.g||0);assert.equal(d.delta.rb,s.rb||0);
 }
}
const day=PCP.ugDate();
const make=()=>({seed:{id:14,since:100},story:{unlocked:101,badges:['Maître Hoenn','Maître Kalos']},
  program8:{day,candy:'rock',bloc:{boss:71,taste:'atk'}},under:{gems:{}},
  mons:[1,4,7,25,94,149,68,9].map((i,u)=>({u:u+1,i,l:96,r:4,w:'box'}))});
const snap=make();
assert.equal(V.request('candy',snap,{}).left,2);
assert.equal(V.request('candy',{...snap,candy:{played:day,runs:1}},{}).left,1);
assert.match(V.request('candy',{...snap,candy:{played:day,runs:2}},{}),/收益为 0/);
// Since 2.1.15 a live tower permits a read-only next-attempt trial.
const liveTower={...snap,tower:{runFloor:1}};
const beforeTower=structuredClone(liveTower),trialTower=V.request('tower',liveTower,{});
assert.equal(trialTower.kind,'tower');
assert.equal(trialTower.goalFirst215,true);
assert.equal(trialTower.invest,true);
assert.deepEqual(liveTower,beforeTower);
const inProgress={...snap,tower:{runFloor:1}},before=structuredClone(inProgress);
const preview=V.request('tower',inProgress,{});
assert.match(preview.runNotice,/进行中/);
assert.match(preview.runNotice,/仅模拟下一轮.*不改变本轮/);
assert.equal(preview.goalFirst215,true);
assert.deepEqual(inProgress,before);
assert.match(V.request('bloc',{...snap,program8:null},{}),/同步/);
const job=V.request('bloc',snap,{}),a=I.calculate(job,Date.now()+20000);
assert.equal(a.base.values.length,2);assert(a.rows.length>0);
for(const row of a.rows){
 assert.equal(row.need,5);assert.equal(row.lack,5);
 for(const ids of row.lineups)assert.equal(new Set(ids).size,ids.length);
}
assert.deepEqual(snap,make());
console.log('PASS reward cliffs, split weekly ledgers, partial crossings, inventory, daily runs and isolated trials');

const steps=I.candySteps164({mean:93,values:[90,96]});
assert.deepEqual(steps.map(x=>x.f),[95,100,105,110]);
assert.deepEqual(steps.map(x=>x.hits),[1,0,0,0]);
assert.deepEqual(steps.map(x=>x.gain['rare-candy']),[0,0,0,5]);
assert.equal(I.candySteps164({mean:129.9,values:[129,130]})[0].gain['rare-candy'],5);
console.log('PASS four reward milestones',steps.map(x=>V.items(x.gain)));
