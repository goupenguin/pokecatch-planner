'use strict';
const assert=require('node:assert/strict');
global.self=global;
require('../chrome/core.js');require('../chrome/bloc.js');
const G=require('../chrome/tower.js').combatEngine432().Game,b=require('../chrome/data/bloc.json'),m=require('../chrome/data/moves.json');
const P=PCP,B=PCB;
require('../scripts/combat-table432.cjs')();
B.set(b);B.setMoves(m);
assert.deepEqual(P.plan98({i:42101,l:19}).moves.map(m=>m.key),['tackle','leafage','grass-knot']);
assert.equal(P.plan98({i:49317,l:90}).moves.at(-1).key,'judgment-fairy');
assert.equal(P.plan98({i:66601,l:5}).moves.some(m=>m.key==='stun-spore'),false);
assert.equal(P.plan98({i:66601,l:6}).moves.some(m=>m.key==='stun-spore'),true);
let fights=0,points=0,banned=0;
for(const id of Object.keys(b.sp)){
  const form=G.DEX[id],u={id:+id,uid:'sample-'+id};
  const levels=[...new Set([1,40,100,...form.learnAll.map(([l])=>l).filter(l=>l>0&&l<=100)])].sort((a,b)=>a-b);
  for(const [index,t] of b.tk.entries()){
    const vs=t.split('/'),br=b.best[id][index];
    let row=0;
    for(const level of levels){
      u.level=level;
      const mv=G.bestMoveAgainst(u,vs);
      while(br[row+2]<=level)row+=2;
      const picked=b.moves[br[row+1]];
      assert.equal(picked[0],mv.key);assert.equal(picked[3],mv.power);points++;
      assert.equal(B.pick(id,level,[],vs)?.power,mv.power);
      assert.equal(B.pick(id,level,[],vs)?.key,mv.key);
      if(mv.power&&[1,40,100].includes(level)){
        const ban=[mv.key],blocked=G.bestMoveAgainst({...u,ban},vs);
        const selected=B.pick(id,level,ban,vs);assert.equal(selected?.key,blocked.key);assert.equal(selected.power,blocked.power);banned++;
      }
    }
  }
  if(![42101,49317,52101,66801].includes(+id)&&!(id>66600&&id<=66619)&&!(id>66900&&id<=67104))continue;
  for(const boss of Object.keys(b.bosses))for(const l of levels){
    const team=[{i:+id,l,r:5,u:u.uid}],day={day:'2026-12-24',boss:+boss,taste:'spa'};
    const vanilla=B.plan(team,day,()=>0,147);
    const expected=G.bestMoveAgainst({...u,level:l},b.bosses[boss].t);
    assert.equal(vanilla.moves[0],expected.key);fights++;
  }
}
console.log('PASS 432 combat tables',points,'learn thresholds,',banned,'blocked moves,',fights,'battle calls');
const vm=require('node:vm'),fs=require('node:fs');
for(const mod of ['candy-engine','giant-engine']){
  const e=vm.createContext(vm.constants.DONT_CONTEXTIFY);
  Object.assign(e,{self:e,onmessage:null,postMessage(){},CustomEvent,structuredClone,performance,console});
  vm.runInContext(fs.readFileSync(__dirname+'/../chrome/engine-data570.js','utf8')+'\n'+fs.readFileSync(__dirname+'/../chrome/'+mod+'.js','utf8')+';self.A=giantEngine;',e);
  const game=e.A.Game;
  assert.equal(Object.keys(game.DEX).length,Object.keys(G.DEX).length);
  const rows=g=>g.learnAll.map(([lv,k])=>lv+':'+k).join(',');
  const ids=Object.keys(G.DEX).filter(i=>rows(game.DEX[i])!==rows(G.DEX[i]));
  assert.deepEqual(ids,[],mod+' move list');
  const move=game.sandbox(game.freshState(),()=>game.bestMoveAgainst({id:49317,level:100},['dragon']));
  assert.equal(move.key,'judgment-fairy');
  console.log(mod,Object.keys(game.DEX).length,'forms match');
}
