const assert=require('node:assert/strict');global.self=global;require('./core');
const sp=require('./data/species.json').sp;
assert.deepEqual(Object.keys(PCP.skills98.rows),Object.keys(sp));
for(const id of Object.keys(sp)){
 const m={i:+id,u:'1',l:100},p=PCP.plan98(m);
 assert.equal(p.name,sp[id].n);assert.equal(new Set(p.moves.map(x=>x.key)).size,p.moves.length);
 assert(p.moves.every(x=>x.key&&x.name));
 assert(!p.moves.length||p.moves.some(x=>x.enable));
 assert.deepEqual(p.target,p.moves.filter(x=>!x.enable).map(x=>x.key).sort());
}
const m={i:71,l:100,u:'7'},v=PCP.plan98(m);
assert.equal(v.moves.length,21);assert.deepEqual(v.target,['stun-spore']);
assert.equal(PCP.plan98({...m,l:10}).target.length,0);
const saved={id:71,uid:'7',boss:'对手',target:['sleep-powder']};
assert.deepEqual(PCP.plan98(m,saved).target,saved.target);
assert.deepEqual(PCP.plan98({...m,u:9},saved).target,v.target);
console.log('PASS',Object.keys(sp).length,'forms');
