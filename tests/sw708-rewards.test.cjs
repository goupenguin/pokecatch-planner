'use strict';
// Compare decisions to the full payout reports, including catch-up that
// the game pays on the existing record regardless of the upcoming attempt.
const assert=require('node:assert/strict'),fs=require('node:fs'),cp=require('node:child_process');
const base=process.argv.includes('--baseline');
const read=f=>base?cp.execFileSync('git',['show','b6f042ce:chrome/'+f],{encoding:'utf8',windowsHide:true,maxBuffer:8e6}):fs.readFileSync((process.env.CHROME515||'chrome')+'/'+f,'utf8');
global.self=global;
for(const f of ['core','tower-engine','tower','cf'])require('../chrome/'+f+'.js');
const game=read('game.js');
const gain=new Function(game.slice(game.indexOf('  function gain706'),game.indexOf('  let pending706'))+'return gain706')();
const week='2026-12-28',old='2026-12-21',next='2027-01-04';
const snap=(bestFloor,bestWeek,paid)=>({tower:{bestWeek,bestFloor,paid}});
const rows=(f,n=11)=>Array(n).fill(f);
let themes=0,reports=0,pays=0;
const theme=PCT.themeOf,report=PCT.week477,pay=PCF.predictRewards;
PCT.themeOf=(...x)=>{themes++;return theme(...x)};
PCT.week477=(...x)=>{reports++;return report(...x)};
PCF.predictRewards=(...x)=>{pays++;return pay(...x)};
const s=snap(55,week,{[week]:55});
assert(gain('tower',rows(56),rows(50),s,week));
assert(gain('candy',rows(80,12),rows(70,12)));
console.log(base?'BASE':'CURRENT','11 paired tower + 12 paired candy, reward reports',reports,'theme lookups',themes,'candy payouts',pays);
if(!base){assert.ok(reports<=1&&themes<=3);assert.ok(pays<=2)}
PCT.themeOf=theme;PCT.week477=report;PCF.predictRewards=pay;
for(const paid of [undefined,{}, {[week]:0},{[week]:70}]){
  const saved=snap(100,week,paid);
  assert.ok(report(week,saved.tower,80,70).catchUp.eggs);
  assert.equal(gain('tower',rows(80),rows(70),saved,week),base,'80 vs 70 below existing 100');
  assert.equal(gain('tower',rows(101),rows(70),saved,week),true);
}
console.log('100 already reached, 80 vs 70 with catch-up',base?'miscounted':'no new reward');
if(base)process.exit(0);
// Compare each item after deducting awards due on the saved personal best.
const fields=['bp','eggs','frame','gold','look'];
let checks=0;
for(const record of [0,55,80,99,150,200])for(const ledger of [undefined,{}, {[week]:70},{[week]:100},{[week]:200}]){
  const saved=snap(record,week,ledger);
  const floors=[0,1,49,50,55,56,70,79,80,81,89,90,99,100,101,110,150,151,199,200,201,250];
  const paid=new Map(floors.map(f=>{
    const r=report(week,saved.tower,f);
    return [f,fields.map(k=>Math.max(0,r.total[k]-r.catchUp[k]))];
  }));
  for(const a of floors)for(const b of floors){
    const A=paid.get(a),B=paid.get(b),ok=A.every((x,i)=>x>=B[i])&&A.some((x,i)=>x>B[i]);
    assert.equal(gain('tower',rows(a),rows(b),saved,week),ok);
    checks++;
  }
}
assert(gain('tower',rows(50),rows(20),s,next));
assert(!gain('tower',rows(90),rows(80),s,old));
assert(gain('tower',rows(10),rows(0),snap(0,null,{}),week));
for(const bad of [{},snap(100,week,{[week]:'50'}),snap(1,'bad',{}),snap(1,week,[]),snap(-1,week,{})]){
  assert.equal(gain('tower',rows(100),rows(75),bad,week),false);
}
for(const bad of [null,-1,1.5,NaN,Infinity,1000001,'70']){
  assert.equal(gain('tower',[...rows(80,10),bad],rows(70),s,week),false);
  assert.equal(gain('candy',[...rows(80,11),bad],rows(70,12)),false);
}
assert(!gain('tower',[...rows(80,5),...rows(70,6)],rows(70),s,week));
assert(gain('tower',[...rows(80,6),...rows(70,5)],rows(70),s,week));
assert(!gain('tower',[...rows(80,10),69],rows(70),s,week));
assert(!gain('tower',rows(80,10),rows(70),s,week));
assert(!gain('candy',[...rows(80,11),69],rows(70,12)));
assert(!gain('candy',rows(79,12),rows(75,12)));
console.log('PASS',checks,'tower pairs, missing and invalid ledger, week rollover, majority, last-sample loss');
