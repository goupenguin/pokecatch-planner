'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
global.self=global;
require('./core.js');
require('./pichu.js');
const src=fs.readFileSync(__dirname+'/app.js','utf8');
const cut=(a,b)=>src.slice(src.indexOf(a),src.indexOf(b,src.indexOf(a)+a.length));
const D={species:require('./data/species.json'),evo:require('./data/evo.json'),xp:require('./data/xp.json')};
const {family,plan}=Function('PCP','D','nm',`
let SNAP;const trims=[];
${cut('function atlasRules(','function patternInfo(')}
${cut('let familyMemo,familyShape;','function familyStatus(')}
${cut('function breedPlan107(','function breed7(')}
return {family:s=>{SNAP=s;return familyIndex()},plan:breedPlan107};`)(PCP,D,id=>D.species.sp[id]?.n||id);
const m=(i,w='box',s=0)=>({i,u:String(i),w,s,l:70,r:0});
const make=(...mons)=>({mons,penSlots107:2,incubators:1});
const check=(s,win=[90,42,14,2])=>plan(s,family(s),win).join(' ');
const d=m(132),x=m(70061,'box',1);
const sample=make(d,x);
const F=family(sample);
assert(!F.seen.has(6)&&F.seen.has(70061));
assert(!F.byId.get(6).held.has(6));
assert.equal(F.byId.get(4).parents[0],x);
assert.match(check(sample),/超级喷火龙X.*小火龙蛋.*14 枚/);
assert.match(check({...sample,belue:2}),/第 2 枚/);
assert.match(check({...sample,team:[70061]}),/暂无空闲/);
assert.match(check(make(d,m(6,'under0'))),/暂无空闲/);
assert.match(check(make(d,m(6,'candy'))),/暂无空闲/);
assert.match(check(make(d,{...x,noEgg:true})),/暂无空闲/);
assert.match(check(make(d,m(73821))),/暂无空闲/);
assert.match(check(make(d,m(490))),/玛纳霏.*霏欧纳/);
assert.match(check(make(x)),/还缺百变怪/);
assert.match(check({...sample,penSlots107:1}),/第二个寄养位/);
assert.match(check({...sample,eggs:[{}]}),/腾出一个孵化位/);
assert.match(check(make(m(132,'pension'),m(6,'pension',1))),/保持配对/);
assert.match(check({...make(m(132,'pension'),m(1,'pension'),x),dexShiny:[1]}),/先腾出 1 个寄养位.*另有 1 只/);
assert.match(check({...sample,dexShiny:[4]}),/暂无空闲/);
const rates=PCP.pensionEstimates(make(m(6,'pension'),x),D);
assert.match(rates[0].note,/2 只分摊/);
assert.equal(PCP.slim({pension:{open:{slots:3}}},{}).penSlots107,3);
assert.equal(PCP.slim({pension:{mons:[{},{}]}},{}).penSlots107,2);
console.log('breed107 OK');
