'use strict';
// Offline 721-member equivalence check. Fixtures and full response hashes
// were captured on the pre-change UI216 branch. This is not a CPU gate.
const assert=require('node:assert/strict');
const path=require('node:path');
const {createHash}=require('node:crypto');
process.env.TZ='Asia/Shanghai';
global.self=global;
const dir=path.resolve(process.argv[2]||__dirname);
const req=require('node:module').createRequire(path.join(dir,'calc.js'));
for(const name of ['core','calc','compute'])req('./'+name);
const data={};
for(const name of ['species','ug','boss','xp','taste','evo','live','bloc','moves','farm','story','guides','obtainable','ug-ult']){
  data[name==='ug-ult'?'ugUlt':name]=req('./data/'+name+'.json');
}
PCJ.setData(data);
function input(){
  const now=Date.now;
  try{
    // Pin only the weather and date used to construct the input.
    Date.now=()=>Date.UTC(2026,11,20,3,0);
    const mons=Array.from({length:721},(_,i)=>({uid:'u'+i,id:1+i,level:100,rank:i%6,shiny:true}));
    return PCP.slim({
      trainer:{id:1,since:1},adv:{unlocked:101,chapter:83,badges:['Maître Kalos']},
      team:mons.slice(0,6).map(m=>m.uid),mons,
      under:{best:300,extra:3,day:PCP.ugDate(),sent:0,slots:[],used:{},next:['flooded','volcanic','crystal','dark']}
    });
  }finally{Date.now=now}
}
function replay(label,select,count,expected){
  const snap=input(),jobs=PCJ.allJobs(snap,data.guides).filter(select);
  assert.equal(jobs.length,count);
  const hash=createHash('sha256').update(JSON.stringify([jobs,snap]));
  for(const job of jobs){
    const result=PCJ.run(job,snap,1);
    assert(result&&!result.err&&!result.budgetLimited,PCJ.tagOf(job));
    if(job.k==='boss')assert.equal(result.team.length,6);
    hash.update(JSON.stringify(result));
  }
  assert.equal(hash.digest('hex'),expected,label);
  console.log(label,count,expected);
}
replay('mega',job=>job.k==='boss'&&PCJ.MEGA_RAID_IDS.includes(+job.bid),8,
  'e9f09abb1db8f7340e43e522c850775d085e3ce6408f1ad60d6807d9d63837fe');
// UG218 adds the return policy and joint assignment to the day result.
// Run BOTH algorithms against the current combat engine. The newer
// expectation is from the 2.1.21 package, not the integration candidate.
const underground=job=>job.k==='ug'||job.k==='ugday';
replay('underground UG218',underground,7,
  '680c6c37cf428156321df2c86159ca441a1f2b6799668cc9289afd3527d11579');
const original=require('node:child_process').execFileSync('git',
  ['cat-file','blob','90ac793486a43f0fb20edae6ed3fdec7f796b2d9'],{cwd:__dirname,encoding:'utf8'});
assert.equal(createHash('sha1').update('blob '+Buffer.byteLength(original)+'\0').update(original).digest('hex'),
  '90ac793486a43f0fb20edae6ed3fdec7f796b2d9');
require('node:vm').runInThisContext(original,{filename:'UI216-compute.js'});
PCJ.setData(data);
replay('underground UI216',underground,7,
  '87dd0f3a18eff958589d2a9700192c0334f3e5cf1533fb39a86cc90b52a9f50b');
