'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),vm=require('node:vm');
const worker=fs.readFileSync('chrome/candy-worker.js','utf8');
const engine=fs.readFileSync('chrome/candy-engine.js','utf8');
assert(engine.includes('pcpReplay123.order408(We,oa)'));
assert(engine.includes('We.sort((na,ze)=>ze.spe-na.spe||oa()-.5)'));
assert(worker.includes('order408:sortCandy654')&&worker.includes('Reflect.apply(Array.prototype.sort,queue'),
  'candy uses the same native builtin on cold and warm runs');
const tower=fs.readFileSync('chrome/tower-engine.js','utf8');
assert(tower.includes('PCPOrder408(Re,la)'));
const order=vm.runInNewContext(fs.readFileSync('chrome/turn-order.js','utf8')+'\nPCPOrder408');
function race(spe,rolls,want){
  const q=spe.map((spe,id)=>({spe,id}));let n=0;
  order(q,()=>rolls[n++]);
  assert.deepEqual(q.map(x=>x.id),want);assert.equal(n,rolls.length);
}
race([],[],[]);race([100],[],[0]);
race([110,100,120,40],[],[2,0,1,3]);
race([80,80],[.1],[0,1]);race([80,80],[.9],[1,0]);race([80,80],[.5],[0,1]);
race([50,100,50,100],[.9,.1],[1,3,2,0]);
race([90,90,90,90],[.9,.9,.9,.9,.9,.9],[3,2,1,0]);
race([90,90,90,90],[.1,.1,.1],[0,1,2,3]);
console.log('PASS 408 / turn order, exact tie rolls, no extra draws, native queue fallback');