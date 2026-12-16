'use strict';
const fs=require('fs'),assert=require('assert/strict');
require('./tower-engine');
const source=fs.readFileSync(__dirname+'/tower.js','utf8');
const clean=source.replace('    cacheTowerMoves140(Game);','');
assert.notEqual(source,clean);
const run=code=>{Function(code)();return PCT.run};
const base=run(clean),after=run(source);

let ms=[0,0];
for(const size of [6,100,721])for(let i=0;i<2;i++){
 const snap={mons:Array.from({length:size},(_,j)=>({i:j+1,u:j+1,l:90+j%11,r:j%6,s:j%2,w:'box',b:j%2?['tackle']:[]})),lastTick:Date.parse('2026-12-16T09:00Z'),autoSwitch:!!i,towerInput:{chapter:90,unlocked:101}};
 const result=[base,after].map((r,k)=>{const start=performance.now(),v=r(snap,'2026-12-14',i+1);ms[k]+=performance.now()-start;return v});
 assert.deepEqual(result[0],result[1]);console.log(size,i,result[0].floor,ms);
}
