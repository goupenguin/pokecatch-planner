// Offline phone batch. Run node scripts/phone454.cjs [unpacked-extension-dir].
// The phone scheduling profile is exercised on the host CPU.
global.self=global;
const assert=require('node:assert/strict');
let completed=0,errors=[];
const receipts=[],blocReceipts=[];
const root=require('node:path').resolve(process.argv[2]||'chrome');const req=require('module').createRequire(root+'/worker.js');
global.importScripts=(...files)=>files.forEach(f=>require('vm').runInThisContext(req('fs').readFileSync(root+'/'+f,'utf8'),{filename:f}));
global.fetch=async path=>({ok:true,json:async()=>req('./'+path)});
global.postMessage=m=>{if(m.t==='done'){
  if(/^boss\|\d+\|10$/.test(m.tag))blocReceipts.push([m.tag,m.res]);
  completed++;receipts.push([m.gen,m.key,m.tag]);
  if(m.res==null)errors.push([m.tag,'missing result']);
}if(m.t==='fail'||m.res?.err||m.res?.budgetLimited)errors.push([m.tag,m.err||m.res?.err||'limited'])};
req('./worker.js');
(async()=>{
const data=Object.fromEntries(['species','ug','boss','xp','taste','evo','live','bloc','moves','farm','story','guides','obtainable','ug-ult'].map(name=>[name==='ug-ult'?'ugUlt':name,req('./data/'+name+'.json')]));
PCJ.setData(data);
let mons=Array.from({length:721},(_,i)=>({uid:'u'+i,id:1+i,level:100,rank:i%6,shiny:true}));
let snap=PCP.slim({trainer:{id:1,since:1},adv:{unlocked:101,chapter:83,badges:['Maître Kalos']},team:mons.slice(0,6).map(m=>m.uid),mons,under:{best:300,extra:3,day:PCP.ugDate(),sent:0,slots:[],used:{},next:['flooded','volcanic','crystal','dark']}});
let jobs=PCJ.allJobs(snap,data.guides);for(const b of PCC.ugBiomes())jobs.push({k:'lv',goal:'ug:'+b});for(const mode of ['obtainable','all'])jobs.push({k:'ugult',mode,ids:data.guides._theo||[]});
jobs.unshift({k:'story',target:{ch:99,...data.story.chapters[99].gyms.at(-1)}});
const jp={story:0,ugday:2,ug:3,ugult:3,boss:4,lv:5};jobs.sort((a,b)=>jp[a.k]-jp[b.k]);
// Retain all 125 historical tags for the like-for-like diagnostic. The
// release run is the superset and must also finish both jobs for each new cave.
const extra=['lush','industrial','frozen','ossuary','hideout','meteor'];
const oldTasks=jobs.filter(j=>!extra.some(k=>j.k==='ug'&&j.b===k||j.k==='lv'&&j.goal==='ug:'+k));
assert.equal(oldTasks.length,125);
const expanded=!process.argv.includes('--historical-125')&&PCC.ugBiomes().length>6;
if(expanded){
 for(const k of extra){
  assert.equal(jobs.filter(j=>j.k==='ug'&&j.b===k).length,1);
  assert.equal(jobs.filter(j=>j.k==='lv'&&j.goal==='ug:'+k).length,1);
 }
}else jobs=oldTasks;
const expected=jobs.map((job,idx)=>[1,idx,PCJ.tagOf(job)]);
// Record the ordered workload before the first worker can mutate it. Keep
// the wall-clock read stamp separate. Day, weather, seed and roster stay in
// the comparison, and the original snapshot is sent to every measured run.
const {readAt,...input}=snap;
const signature=req('node:crypto').createHash('sha256')
  .update(JSON.stringify({snap:input,jobs,expected})).digest('hex');
console.log('Phone inputs',signature,'readAt',readAt);
const cpuStart=process.cpuUsage(),wallStart=performance.now();
const start=Date.now(),sum={};for(let [idx,job] of jobs.entries()){
let t=Date.now();await onmessage({data:{t:'run',profile:'phone',base:'data/',gen:1,jobs:[{key:idx,tag:PCJ.tagOf(job),job}],remaining:jobs.length-idx,deadline:start+29000,snap:idx?null:snap,ver:'64'}});
let ms=Date.now()-t;sum[job.k]=(sum[job.k]||0)+ms;if(ms>500)console.log(idx,PCJ.tagOf(job),ms);
}
const elapsed=Date.now()-start;
const wall=performance.now()-wallStart,cpu=process.cpuUsage(cpuStart);
console.log(sum,completed,elapsed);
console.log('Phone batch only, wall ms',wall.toFixed(3),'CPU us',cpu.user+cpu.system);
// A six-slot result can carry ten IDs but simulate no battles. Reject
// these false completions even when all tags arrived before the deadline.
const scored=blocReceipts.filter(([tag,r])=>r?.kind==='bloc'&&r.bid===+tag.split('|')[1]&&
  r.team?.length===10&&new Set(r.team).size===10&&r.dmg>0&&r.dur>0&&
  Number.isFinite(r.got)&&Number.isFinite(r.rb)&&r.step&&!('win' in r)&&!r.budgetLimited);
console.log('Bloc tiers',scored.length,'of',blocReceipts.length);
assert.deepEqual(errors,[]);
assert.equal(jobs.length,expanded?137:125);
assert.equal(blocReceipts.length,16);
assert.equal(scored.length,16,'ten-member results lack a real tier');
assert.equal(completed,jobs.length);
assert.deepEqual(receipts,expected,'missing, duplicated, stale or out-of-order job');
assert(wall<30000,'monotonic timer over 30 seconds');
assert(elapsed<30000,'batch over 30 seconds');
})()
