'use strict';
const assert=require('node:assert/strict');
global.self=global;
for(const file of ['core','pichu'])require('./'+file+'.js');
const key=require('./data/wild.json').key,seed={id:123,since:456},tick=Date.UTC(2026,11,16,8);
function run(ids,extra={}){
 const mons=ids.map((id,i)=>({mon:{uid:i+1,id,level:50,noEgg:i===extra.invalid}}));
 const s=PCP.slim({trainer:seed,pension:{mons,tick,egg:3600000,open:{eggs:4},laid:0,...extra}},{});
 return PCP.pichu.plan(s,key);
}
const a=run([132,25]),n=a.target;
assert.equal(a.duration,(n+1)*14400000-3600000);
const b=run([132,26],{laid:n,eggGoal:14400000});
assert.equal(b.count,1);assert.equal(b.eta,tick+10800000);assert.equal(b.hatch,b.eta+14400000);
assert.equal(run([132,25],{laid:n,egg:14400000}).eta,tick);
assert.equal(run([132,25,26]).warning,'');
assert.match(run([132,25]).hint,/放皮丘不行/);
assert.match(run([132,25]).hint,/奖励蛋/);
assert.match(run([132,25,1]).warning,/混养/);
assert.equal(run([132,25,1]).eta,null);
assert.match(run([132,25],{invalid:1}).warning,/缺可产蛋/);
assert.match(run([25]).warning,/百变怪/);
assert.match(run([132,26],{eggs:[{id:4}],open:{eggs:1}}).warning,/已满/);
assert.match(run([132,25],{wait:[{id:4}]}).warning,/奖励蛋/);
assert.match(run([132,26],{laid:undefined}).warning,/推算/);
assert.equal(run([132,25],{eggs:[{id:17201,hatchAt:tick}]}).hatch,tick);
assert(!run([132,25],{laid:n+1}).target||run([132,25],{laid:n+1}).target>n);
console.log('PASS parent, egg queue, blocked slots, partial progress, first serial, hatch time, missing counter');
const shiny=[132,26,26,26].map((id,i)=>({mon:{uid:i+1,id,shiny:true}}));
const review=(e,mons=[])=>PCP.pichu.plan(PCP.slim({trainer:seed,mons,pension:{mons:shiny,laid:n+1,eggs:e,open:{eggs:4}}},{}),key);
assert.match(review([{k:n,id:172,pa:{id:26}}]).audit,/雷丘亲本.*预测与实际不符/);
assert.match(review([{k:n,id:172}]).audit,/奖励蛋/);
assert.equal(review([{k:n,id:17201}]).serial,n+1);
assert.match(review([],[{id:172,ek:n,uid:7,pa:{id:26}}]).audit,/已孵/);
assert.equal(review([{id:172}]).audit,'');

assert.match(run([132,132,26]).warning,/多只百变怪/);
