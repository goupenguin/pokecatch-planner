const assert=require('node:assert/strict');
global.self=global;require('./core');
const d={taste:require('./data/taste.json'),bloc:require('./data/bloc.json')},snap={seed:{id:'101'}};
const attack=new Set(require('./data/moves.json').mv.map(x=>x[0]));
const spa={h:'atk',up:{spa:25}};
for(const i of Object.keys(PCP.skills98.rows).map(Number)){
 for(const taste of [null,spa,{h:'spa',up:{atk:25}},{h:'atk',up:{spa:12}}]){
  const m={i,l:100,taste,u:'1'},p=PCP.plan98(m);
  if(p.moves.some(x=>attack.has(x.key)))assert(p.moves.some(x=>x.enable&&!x.optional&&attack.has(x.key)),i);
  m.b=p.moves.filter(x=>!x.enable||x.optional).map(x=>x.key);
  assert(PCP.careStatus95(m,snap,d,p).clean,i);
  assert(!PCP.plan98({...m,l:99}).moves.some(x=>x.optional));
  if(PCP.skillBook101.changes[i])assert.deepEqual(p.target,PCP.skillBook101.changes[i]);
 }
}
const m={i:64602,u:'9',l:100,taste:spa,b:['slash']},p=PCP.plan98(m);
assert.equal(p.moves.find(x=>x.key==='slash').optional,'备用');
assert(PCP.careStatus95(m,snap,d,p).clean);
m.b.push('ice-burn');assert.equal(PCP.careStatus95(m,snap,d,p).left,1);
assert.deepEqual(PCP.plan98({...m,i:71}).target,['stun-spore']);
console.log('PASS universal move classifications');
assert.deepEqual(PCP.plan98({...m,i:465}).target,[]);
