// Optional offline check. Supply a matching public client file, never a save.
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
global.self=global;
require('./core.js');require('./pichu.js');
const key=require('./data/wild.json').key;
const s=fs.readFileSync(process.argv[2],'utf8');
const hash=require('node:crypto').createHash('sha256').update(s).digest('hex');
assert(['242da9ca976ca824b11b516c325ac10c03c24214dd2c5acd6d47382d368ee280','c76e4027d8cb338bccb1cdd32c827f92c14a15c3e44d2c3799656d0db03f99ac'].includes(hash));
const [_,egg,form,parents,rate]=s.match(/SPIKY_PICHU:\{egg:(\d+),form:(\d+),parents:\[([\d,]+)\],rate:([.\d]+)\}/);
const ke={SPIKY_PICHU:{egg:+egg,form:+form,parents:parents.split(',').map(Number),rate:+rate},HATCH_MIN:+s.match(/HATCH_MIN:(\d+)/)[1]};
assert.deepEqual(ke,{SPIKY_PICHU:{egg:172,form:17201,parents:[25,26],rate:.01},HATCH_MIN:240});
const i=s.lastIndexOf('const ',s.indexOf('=>ke.SHINY_RATE,')),j=s.indexOf('function ',s.indexOf('ca+1)}}',i));
const m=s.lastIndexOf('function ',s.indexOf('const Qt=ke.SPIKY_PICHU')),n=s.indexOf('}}const ',m)+2;
const g={},pen={},ctx={g,ke,Oe:()=>pen,Ke:()=>1,a:{},vr:()=>'',He:{26:{from:25},25:{from:172}},No:()=>true,jo:()=>true};
const r=s.indexOf('function Oo(');
vm.runInNewContext(s.slice(i,j)+s.slice(r,n)+';this.lay='+s.slice(m+9,s.indexOf('(',m)),ctx,{timeout:500});
let total=0,spiky=0;
for(const seed of [{id:123,since:456},{id:'tester',since:768456},{id:'abc',since:1234567890123}]){
 g.trainer=seed;
 for(const ids of [[25],[26],[26,26,26],[26,26,26],[25,26,1],[1]]){
  pen.laid=0;const shiny=total%60000===20000;
  const mons=[132,...ids].map((id,i)=>({mon:{uid:i+1,id,shiny}}));
  const snap=PCP.slim({trainer:seed,pension:{mons,laid:0}},{});
  const next=k=>PCP.pichu.plan({...snap,eggLaid:k},key).target;
  let target=next(0),hits=0;
  // Ditto enables breeding but is excluded from the parent draw.
  const eligible=mons.slice(1);
  for(let k=0;k<10000;k++){
   const e=ctx.lay(eligible,123);
   assert.equal(e.k,k);assert.equal(e.hatchAt,14400123);
   assert.equal(e.id===17201,k===target&&e.pa.id!==1);
   if(k===target)target=next(k+1);
   if(e.id===17201)hits++;
   total++;
  }
  if(shiny){console.log('3 shiny Raichu, 10k:',hits);spiky+=hits}
 }
}
console.log('PASS',hash.slice(0,10),{total,spiky});
