const assert=require('node:assert/strict'),fs=require('fs'),src=fs.readFileSync(__dirname+'/game.js','utf8');
const f=(a,b)=>src.slice(src.indexOf(a),src.indexOf(b,src.indexOf(a)));
const LEG={};
const view=new Function('LEG','legSimAsk',f('  function legBuff(','  function legCnt(')+f('  function legKey(','  // Count only observed')+f('  function record92(','  // Use the actual opponent')+'const legName=String;'+f('  function catchOdds305(','  function lines(F,S)')+';return legLines')(LEG,()=>0);
function run(id,h,flags={},n=0){
 const b={zone:id,enemies:[{id}],...flags};
 LEG[id+':'+id+(flags.chroma===2?':c2':'')]=h;
 return view({}, {adv:{zone:{id}},legTries:{[id]:n},cxTries:{[id]:{tries:n}}},b).map(x=>x.txt).join(' ');
}
const full={group92:'a',n92:5,w92:5};
assert.match(run(493,full),/50% 约 69 把 · 90% 约 230 把/);
assert.match(run(150,full,{chroma:2},200),/50% 约 69 把 · 90% 约 230 把/);
assert.match(run(150,{...full,w92:4},{chroma:2}),/50% 约 87 把 · 90% 约 287 把/);
assert.match(run(150,full),/平均 85 把/);
assert.doesNotMatch(run(150,{...full,w92:0}),/50% 约/);
assert.doesNotMatch(run(150,full,{elite:4}),/50% 约/);
console.log('PASS capture quantiles, 80% wins, prior failures, world boss, elite, no wins');

const pity=new Function(f('  function pity305(','  function legLines(')+';return pity305')();
const x={adv:{event:{reg:'kanto',date:'2026-12-21'}},raids:{pity:{kanto:{date:'2026-12-21',n:148}}}};
assert.equal(pity(x,150),'最多再投 2 球保底');x.raids.pity.kanto.n++;
assert.equal(pity(x,150),'下一球保底');x.adv.event.date='2026-12-22';
assert.equal(pity(x,150),'最多再投 150 球保底');x.adv.event.date='special';
assert.equal(pity(x,150),'');
