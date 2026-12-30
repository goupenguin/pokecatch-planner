'use strict';
// Use the two real planners with identical dice, box order and sample budget.
const fs=require('node:fs'),cp=require('node:child_process'),assert=require('node:assert/strict');
global.self=global;require('../chrome/core.js');require('../chrome/tower-engine.js');
const week='2026-12-28',next='2027-01-04',third='2027-01-11',days=[week,next,third],ver='test721';
const read=()=>fs.readFileSync('chrome/tower.js','utf8');
const baseline=cp.execFileSync('git',['show',(process.env.BASE721||'f83c3ed3')+':chrome/tower.js'],{encoding:'utf8',windowsHide:true});
function planner(source){
  const meter={runs:0,pool:0};
  for(const [name,counter] of [['trial176','runs'],['pool','pool']]){
    const start=source.indexOf('function '+name+'('),i=source.indexOf('{',start)+1;
    assert(start>0&&i>start);
    source=source.slice(0,i)+'meter.'+counter+'++;'+source.slice(i);
  }
  const root={createTowerEngine:global.createTowerEngine,performance};
  new Function('globalThis','meter',source)(root,meter);
  return {t:root.PCT,meter};
}
const mons=Array.from({length:1544},(_,j)=>({i:1+(317*j)%721,u:'p'+j,l:j<90?100:45+j%55,r:j<60?5:j%5,
  w:'box',s:j%3===0,b:[],taste:j<90?{h:'spe',n:3,up:{atk:20},sw:{}}:null}));
const snap={mons,lastTick:Date.parse('2026-12-30T12:00Z'),seed:{id:'sim721',since:3},autoSwitch:true,
  towerInput:{chapter:83,unlocked:100,to:null},dexShiny:mons.filter(m=>m.s).map(m=>m.i),
  tower:{bestWeek:week,bestFloor:80,paid:{[week]:80}}};
function measure(source,name){
  const {t,meter}=planner(source),reports=[],plans={},elapsed=[];
  const order=[...days,...days,week];
  for(const [i,d] of order.entries()){
    const before=performance.now();
    const s=i<3?snap:{...snap,money:123,battles:22,lastTick:snap.lastTick+5000,mons:mons.map(m=>({...m,x:300}))};
    const r=t.plan(s,d,2.5,11);
    elapsed.push(Math.round(performance.now()-before));
    assert.equal(r.samples,11);assert.equal(r.week,d);
    assert(t.complete418(r,snap,d));
    reports.push(r);
    const key=t.key418(snap,d,ver);
    plans[key]={res:r};plans['last|tower|'+d]={key};
  }
  const start=meter.pool,t0=performance.now(),checks=[];
  for(let i=0;i<40;i++){
    const target=130+i;
    const fresh=t.weeks721?t.weeks721(snap,week,ver,plans,null,target):days.map(d=>{
      const r=t.report418(snap,d,ver,plans);
      return {week:d,report:r,hits:r.floors.filter(f=>f>=target).length,theme:t.themeOf(target,d)};
    });
    checks.push(fresh.map(v=>[v.week,v.report.floor,v.hits,v.theme]));
  }
  const lookups=meter.pool-start;
  console.log(name,JSON.stringify({box:mons.length,ms:elapsed,runs:meter.runs,lookups,readMs:Math.round(performance.now()-t0)}));
  return {t,runs:meter.runs,meter,lookups,checks,plans,reports:reports.map(({msCalc,at,...r})=>r)};
}
const old=measure(baseline,'base'),cur=measure(read(),'candidate');
assert.deepEqual(cur.reports,old.reports);
assert.deepEqual(cur.checks,old.checks);
assert(cur.runs<=old.runs*.8&&cur.lookups<=old.lookups*.8);
assert.equal(cur.runs,33);assert.equal(cur.lookups,40);
const {t,plans}=cur,all=s=>t.weeks721(s,week,ver,plans,null,151).map(x=>x.report?.week);
assert.deepEqual(all({...snap,team:['p8'],money:1}),days);
for(const delta of [{seed:{id:722,since:3}},{autoSwitch:false},{lastTick:snap.lastTick+86400000},
   {towerInput:{...snap.towerInput,to:'johto'}},{mons:mons.slice(1)},{dexShiny:[]},
   ...[{l:50},{r:1},{towerLocked:true},{taste:{h:'atk',up:{spe:10}}},{b:['bite']}].map(x=>({mons:[{...mons[0],...x},...mons.slice(1)]}))]){
  assert.deepEqual(all({...snap,...delta}),[undefined,undefined,undefined]);
}
const damaged=structuredClone(plans);
damaged[t.key418(snap,next,ver)].res.floors=[];
assert.deepEqual(t.weeks721(snap,week,ver,damaged,null,151).map(x=>x.report?.week),[week,undefined,third]);
assert.equal(cur.meter.runs,33,'reading or switching targets must never request a trial');
t.plan({...snap,mons:mons.slice(1)},week,2.5,1);
assert.equal(cur.meter.runs,34);
console.log('PASS all report fields except timestamps, target, isolated week, account, rules, settings and roster');
