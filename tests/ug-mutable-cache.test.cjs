'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');

const game=fs.readFileSync(path.resolve(__dirname,'../chrome/game.js'),'utf8');
const start=game.indexOf('  const friendRosterJson617=new WeakMap(),loanXPKeys689=new WeakMap();');
const end=game.indexOf('  function friendKey507(',start);
assert(start>=0&&end>start,'mutable friend cache helpers must remain in game.js');
const helpers=new Function(`${game.slice(start,end)};return {friendRosterJsonFor617,loanState689};`)();

const mons=[
  {u:'under-a',i:149,l:65,r:0,s:false,w:'under0',x:0},
  {u:'under-b',i:248,l:65,r:0,s:false,w:'box',x:123}
];
const first=helpers.friendRosterJsonFor617(mons);
mons[0].l=100;
mons[0].x=987654;
const second=helpers.friendRosterJsonFor617(mons);
assert.notEqual(second,first,'in-place level/XP updates must invalidate friend roster JSON');
const snap={mons,under:{used:{}}};
const xp1=helpers.loanState689(snap);
mons[1].x++;
const xp2=helpers.loanState689(snap);
assert.notEqual(xp2,xp1,'in-place XP updates must invalidate loan cache state');
mons[0].x++;
assert.equal(helpers.loanState689(snap),xp2,'in-flight member XP must not invalidate fixed friend cache state');
console.log('PASS mutable underground friend-cache invalidation for level and XP changes');
