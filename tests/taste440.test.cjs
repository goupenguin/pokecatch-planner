'use strict';
const assert=require('node:assert/strict');
global.self=global;require('../chrome/core');require('../chrome/calc');
const D=Object.fromEntries(['live','taste','species','bloc','moves'].map(k=>[k,require('../chrome/data/'+k+'.json')]));
PCC.setData(D);
const game=require('../chrome/tower').combatEngine432().Game;
const snap={seed:{id:22,since:11},items:{'mystery-candy':2,'taste-spicy':13},readAt:Date.now()};
const goal=m=>PCP.careDefault(m,snap,D);
const plan=(m,s=snap)=>PCP.careTaste(m,s,goal(m),D);
let checked=0;
for(const i of Object.keys(D.moves.learn).map(Number))for(const l of [1,32,100]){
  const f={id:i,level:l};
  for(const b of [[],[game.bestMoveAgainst(f,[]).key]]){
    const picked=game.bestMoveAgainst({...f,ban:b},[]),p=goal({i,l,b});
    if(!picked.power||picked.key==='struggle')assert(p.idle);
    else{
      assert.equal(p.move,picked.key);
      assert.equal(p.plus,picked.cat==='phys'?'atk':'spa');
      assert.equal(p.minus,p.plus==='atk'?'spa':'atk');
    }
    checked++;
  }
}
const m={i:1,u:123,l:1,r:3,td:0},later={...m,l:100};
assert.equal(goal(m).plus,'atk');assert.equal(goal(later).plus,'spa');
const ban=D.moves.mv.filter(x=>x[2]==='spec').map(x=>x[0]);
assert.equal(goal({...later,b:ban}).plus,'atk');
assert.equal(goal({...later,b:D.moves.mv.map(x=>x[0])}).plus,'spa');
const a=plan(m);
assert.equal(a.route.n,4);assert.equal(a.route.fill,25);assert.equal(a.both.n,12);
assert.equal(a.lines.length,1);assert.match(a.tip,/加物攻、减特攻.*彩虹糖 × 4（缺 2）.*辣糖 × 25（缺 12）/);
assert.match(a.detail,/撞击.*第 12 颗.*北京时间/);
const stocked=(n,k)=>plan(m,{...snap,items:{'mystery-candy':n,'taste-spicy':k}});
assert.equal(stocked(12,16).route.n,12);assert.equal(stocked(12,25).route.n,4);
assert.equal(stocked(11,16).route.n,4);
for(const h of ['spe','spd','def','spa']){
  const k=plan({...m,taste:{h,up:{atk:12},n:1}});
  assert(k.keep);assert.equal(k.route.n,0);assert.equal(k.route.fill,13);
  assert.match(k.tip,/保留口味.*物攻.*辣糖 × 13/);assert.doesNotMatch(k.tip,/彩虹/);
  assert.equal(k.preview.length,3);
}
const matched=plan({...m,taste:{h:'spa',up:{def:9.0377}}});
assert(matched.keep);assert.equal(matched.route.fill,25);
assert.equal(plan({...m,taste:{h:'atk',up:{spa:25}}}).keep,false);
assert.match(plan({...m,i:129}).tip,/保留口味/);
assert.match(plan({...m,td:undefined}).tip,/数量待核对/);
let close=0;
for(let u=1;u<=200;u++){
  const p=plan({...m,u});assert.equal(p.near,p.route.n<=2);
  if(p.near){close++;assert.equal(p.preview[p.route.n-1].h,'spa')}
}
assert(close>40);
console.log('PASS taste 440',checked,'neutral selections,',close,'nearby hits, single action, preserve, fill and stock');
