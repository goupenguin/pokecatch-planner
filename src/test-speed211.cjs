'use strict';
// Reference digest covers every sample, including alternate teammates, below-cap
// combatants, a Ditto, different starting depths and equal-speed raid participants.
const assert=require('node:assert/strict'),path=require('node:path'),crypto=require('node:crypto');
const dir=process.argv[2]?path.resolve(process.argv[2]):__dirname;
global.self=global;
for(const f of ['core','calc','compute','bloc','cf'])require(dir+'/'+f+'.js');
const data=Object.fromEntries(['species','ug','boss','xp','taste','evo','live','bloc','moves','story','farm'].map(n=>[n,require(dir+'/data/'+n+'.json')]));
PCJ.setData(data);
const ids=[643,644,384,132,145,144,1,7,4,249,250,243];
const s=PCP.slim({trainer:{id:20,since:15},adv:{unlocked:101,badges:['Maître Kalos']},
  mons:ids.map((id,i)=>({id,uid:'m'+i,level:i===4?91:100,rank:i%2+4,shiny:true})),
  under:{best:200,extra:3,day:PCP.ugDate(),sent:9,slots:[],used:{},next:['flooded','volcanic','crystal','dark']}});
const sh=PCC.shinyCtx(s),hash=crypto.createHash('sha256');
let n=0;
for(const b of PCC.ugBiomes())for(const from of [1,109,150])for(const j of [2,3,4,5]){
  const team=[s.mons[0],s.mons[1],s.mons[j]],samples=[],meta={};
  assert(PCC.canEngUg(b,team));
  const depth=PCC.ugDepth(b,team,sh,from,32,from+7,samples,meta);
  assert.equal(samples.length,32);
  hash.update(JSON.stringify([b,from,j,depth,samples,meta]));n+=samples.length;
}
for(const id of [71501,73801,73821,77191])for(const seed of [11,133]){
  const raid=PCC.bossWin(id,s.mons.slice(0,6),sh,320,{trialSeed:seed});
  assert(Number.isFinite(raid.win));
  hash.update(JSON.stringify(raid));
}
const digest=hash.digest('hex');
console.log(n,digest);
// A single-rule replay on 2.1.13 with poison-gas at 55% gives the new reference.
const legacy=/\["poison-gas",2,75,"poison"\]/.test(require('fs').readFileSync(dir+'/calc.js','utf8'));
assert.equal(digest,legacy&&process.argv[2]?'cfa87e74421b2d64b66dbda4eb0dea766c13e2ca9c592b83f9d02e07d9396dbb':'cfccbcf4c7d2f00ebb9dafc1141f250a49111822a8d48f7a8cbd8283d260303d');
// Cash and read time may change without invalidating a day plan.
// Mutating a returned plan cannot poison the stored copy.
let stages=0;
PCC.ugStage=()=>{stages++};
const day=(snapshot,version='211')=>PCJ.run({k:'ugday'},snapshot,version);
const original=day(s),calls=stages,result=structuredClone(original);
assert(calls&&result.plan.length);
original.plan.length=0;
const updated=structuredClone(s);
updated.money=500;updated.readAt=1000;
assert.deepEqual(day(updated),result);
assert.equal(stages,calls);
for(const edit of [x=>x.seed.id++,x=>x.mons[0].l--,x=>x.under.next.reverse(),x=>x.under.sent++]){
 const changed=structuredClone(s);edit(changed);
 const before=stages,r=day(changed);
 assert(stages>before||(r.runs===0&&r.plan.length===0));
 assert.notEqual(r.ugSig,result.ugSig);
}
console.log('PASS daily plan isolation, mutation, owner, level, route and dispatch count');
