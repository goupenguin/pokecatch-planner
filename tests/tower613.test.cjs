'use strict';
const assert=require('node:assert/strict');
global.self=global;
require('../chrome/core.js');
require('../chrome/tower-engine.js');
require('../chrome/tower.js');
const day = '2026-12-26', now = Date.parse(day+'T12:00:00Z');
// Synthetic late-game roster, deliberately spread across all six regions.
function fixture() {
  const mons = Array.from({length:480}, (_,j) => ({
    u:'u'+j, i:1+(j*317)%721, s:+(j%3===0), l:j<90?100:45+j%55, r:j<60?5:j%5, w:'box',
    taste:j<90?{n:3,h:'spe',up:{atk:20},sw:{}}:null
  }));
  return {
    seed:{id:'vx600d',since:1700000000000}, lastTick:now,
    dexCaught:Array.from({length:721},(_,i)=>i+1), dexShiny:mons.filter(m=>m.s).map(m=>m.i),
    mons, team:mons.slice(0,6).map(m=>m.u), autoSwitch:true,
    story:{unlocked:101,chapter:100,badges:['Maître Hoenn','Maître Kalos']},
    under:{day,sent:0,seq:123,extra:3,used:[],regionBlocked:[],slots:[],plates:8,gems:{}},
    elite:{150:{t:5,cx:{won:0,caught:0}}}, tower:{top:60,bp:500,paid:{}}, eventTeams:{}, items:{}
  };
}

const snap=fixture(),week=PCT.weekKey(now);
snap.autoSwitch=false;
const start=performance.now(), report=PCT.plan(snap,week,2.5,11);
const cold=performance.now()-start;
const warmStart=performance.now(), warm=PCT.plan(snap,week,2.5,11);
console.log('ms cold/warm',cold,performance.now()-warmStart,report.floors);
assert.deepEqual(report.floors,warm.floors);
assert.ok(PCT.complete418(report,snap,week));
assert.equal(report.actualAutoSwitch,false);
assert.equal(report.autoSwitch,true);
const expected=Array.from({length:11},(_,i)=>PCT.run({...snap,autoSwitch:true},week,i+1,()=>{}).floor);
assert.deepEqual(report.floors,expected);
assert.equal(snap.autoSwitch,false);
assert.equal(PCT.complete418({...report,autoSwitch:false},snap,week),false);
assert.equal(PCT.complete418({...report,switchAt:50},snap,week),false);
assert.deepEqual(PCT.plan({...snap,autoSwitch:true},week).floors,expected);
const next=PCT.plan(snap,'2026-12-28',2.5,3);
assert.equal(next.week,'2026-12-28');
assert.deepEqual(PCT.plan(snap,week,2.5,3).floors,expected.slice(0,3));
assert.deepEqual(PCT.plan(snap,week).floors,expected);
assert.equal(PCT.complete418({...report,build:'c06-tower566'},snap,week),false);
assert.equal(PCT.plan({...snap,towerSwitchAt:50},week).switchAt,null);
assert.deepEqual(PCT.plan({...snap,towerSwitchAt:50},week).floors,expected);
assert.equal(PCT.complete418(report,snap,'2027-01-04'),false);
console.log('PASS independent full runs, switch, cache and week');
