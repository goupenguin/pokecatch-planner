'use strict';
const assert=require('node:assert/strict');
global.self=global;
for(const f of ['core','tower-engine','tower','cf','view140','training140'])require('../chrome/'+f+'.js');
const week='2026-12-28',lastTick=Date.parse(week+'T12:00:00Z');
const snap={seed:{id:635,since:7},mons:[{i:1,l:45,r:1,u:1}],tower:{bestFloor:12,bestWeek:week,top:218},lastTick,autoSwitch:false};
assert.equal(PCT.nextTarget(snap,week,218.6),22);
assert.equal(PCT.nextTarget({...snap,tower:{bestWeek:'2026-12-21',bestFloor:213,top:240}},week),223);
assert.equal(PCT.nextTarget({...snap,tower:{top:219}},week),229);
assert.equal(PCT.nextTarget({...snap,tower:null},week,218.6),10);
assert.equal(PCT.nextTarget({...snap,tower:{runFloor:14}},week),23);
const job=PCInvestView.request('tower',snap);
const k=PCInvestView.towerKey577(snap,job);
assert.notEqual(k,PCInvestView.towerKey577(snap,{...job,target635:222}));
assert.equal(PCF.experiment414(snap,snap.mons,week,'rock').autoSwitch,true);
assert.equal(snap.autoSwitch,false);
for(const key of ['exp-candy-s','exp-candy-m','exp-candy-xl','exp-candy-big','exp-candy-future']){
  assert.equal(PCP.pushItemEconomy570('it:'+key).sellMoney,0);
  assert.equal(PCP.pushItemEconomy570(key).kind,'training');
  assert.equal(PCP.farmSale160(key),0);
}
assert.equal(PCP.pushItemEconomy570('rare-candy').sellMoney,5000);
assert.equal(PCP.pushItemEconomy570('it:fire-stone').sellMoney,25000);
// Two equally strong candidates can have very different odds of reaching the chosen floor.
const mons=[{u:1,i:1,l:55,r:4},{u:2,i:2,l:50,r:5}];
const seen=[],base=[210,215,220,225,230],single=[[231,231,231,231,231],[228,228,228,228,250]];
Object.assign(PCT,{trainingSession:()=>({}),trainingOrder:()=>mons,group184:i=>i,
  run:(s,w,n)=>{
    assert.equal(s.autoSwitch,true);
    assert.equal(s.towerSwitchAt,null);
    const trained=mons.filter((_,i)=>s.mons[i].l===100);
    seen.push(trained.length);
    const floors=trained.length===2?[240,240,240,240,251]:trained.length?single[trained[0].u-1]:base;
    return {floor:floors[n-1],roster:[1,2],entered:[[1,1],[2,1]],eligible:2,team:[1,2]};
  }});
global.PCB={};global.PCC={shinyCtx:()=>({bonus:()=>0})};
const input={...job,snap:{...snap,mons,towerSwitchAt:50},target635:230};
const first=PCInvest.calculate(input,Infinity);
assert.equal(first.next.f,230);
assert.equal(first.next.before,1);
assert.equal(first.rows[0].u,1);
assert.equal(first.rows[0].hits,5);
assert.equal(seen.length,15);
const changed=PCInvest.calculate({...input,target635:240,reuse635:first.samples635},Infinity);
assert.equal(changed.next.before,0);
assert.equal(changed.rows[0].u,2);
assert.equal(changed.rows[0].hits,1);
assert.equal(changed.path174.at(-1).hits,5);
assert.equal(seen.length,20,'only the new joint route needs battle replays');
assert.deepEqual(first.rows.map(x=>x.hits),[5,1]);
const easy=PCInvest.calculate({...input,target635:199,reuse635:first.samples635},Infinity);
assert.equal(easy.next.before,5);
assert.equal(seen.length,20,'changing a goal reuses all paired runs');
assert.equal(snap.autoSwitch,false);
console.log('PASS VX635 exact goal, cache, route ranking, switch and sale values');
