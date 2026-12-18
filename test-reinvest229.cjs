'use strict';
const assert=require('node:assert/strict'),fs=require('fs');
global.window=global;require('./chrome/core.js');
const s=fs.readFileSync('chrome/game.js','utf8');
const cut=(a,b)=>s.slice(s.indexOf('function '+a),s.indexOf('function '+b));
const factory=Function('PCP','enabled222','loop224','quick225','budgetPct',cut('trim225','end166')+cut('batches222','pending224')+s.slice(s.indexOf('let preview229'),s.indexOf('function balls222'))+';return {forecast229,time222,batch166}');
let calls=0;
const api=factory({...PCP,casinoAnalyze(...args){calls++;return PCP.casinoAnalyze(...args)}},()=>true,()=>true,()=>true,100);
let multi=0,cache=0;
for(let id=1;id<=80;id++){
 const snap={money:1616238,seed:{id,since:1234},casino:{coins:1659,sq:{},mys:0}};
 const before=JSON.stringify(snap);
 for(const quick of [true,false]){
  const p=api.batch166(snap,snap.money,quick,true);
  const calc=(balls,loop)=>api.forecast229(snap,p,snap.money,quick,balls,loop);
  assert.equal(calc(false,false).count,0);
  const one=calc(true,false),f=calc(true,true);
  assert.equal(one.count,Math.floor((1659+p.out)/5));
  assert(f.count>=one.count&&f.spins>=one.spins&&f.batches>=one.batches);
  const n=calls;for(let i=0;i<20;i++)assert.strictEqual(calc(true,true),f);
  assert.equal(calls,n);cache+=20;
  if(f.rounds>1){multi++;assert(f.spins>one.spins);assert(f.overhead>one.overhead)}
  const a={autoBalls:true,loop:true,forecast229:f,turns:0,played:0,lastBalls:0};
  assert.match(api.time222(a),/预计剩余 .*预计再得升级糖.*颗.*复投/);
  if(quick)assert.match(api.time222(null,{...p,turns:one.spins},snap),/预计用时 .*预计升级糖 .*～.*颗/);
  assert.equal(JSON.stringify(snap),before);
 }
}
assert(multi>0);console.log({multi,cache,calls});
