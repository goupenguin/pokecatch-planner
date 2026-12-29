// Independent regression for lazy loading the ten-seat solver. This is not
// the 125-task phone release gate. Only local extension assets are accessible.
'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const root=require('node:path').resolve(process.argv[2]||'chrome');
const assets=require('node:module').createRequire(root+'/worker.js');
const receipts=[],loaded=[];
global.self=global;
global.importScripts=(...files)=>files.forEach(file=>{
  loaded.push(file);vm.runInThisContext(fs.readFileSync(root+'/'+file,'utf8'),{filename:file});
});
global.fetch=async name=>({ok:true,json:async()=>assets('./'+name)});
global.postMessage=m=>{if(m.t==='done'||m.t==='fail')receipts.push(m)};
assets('./worker.js');
(async()=>{
 const mons=Array.from({length:721},(_,i)=>({uid:'u'+i,id:i+1,level:100,rank:i%6,shiny:true}));
 const snap=PCP.slim({trainer:{id:1,since:1},adv:{unlocked:101,chapter:83,badges:['Maître Kalos']},
   team:mons.slice(0,6).map(m=>m.uid),mons});
 const ids=Object.keys(assets('./data/bloc.json').bosses).map(Number);
 assert.equal(ids.length,16);
 const start=Date.now();
 for(const [key,bid] of ids.entries()){
   const job={k:'boss',bid,size:10},tag=PCJ.tagOf(job);
   await onmessage({data:{t:'run',profile:'phone',base:'data/',gen:1,jobs:[{key,tag,job}],
    remaining:ids.length-key,deadline:start+29000,snap:key?null:snap,ver:'64'}});
   const reply=receipts[key],r=reply?.res;
   assert.equal(reply?.tag,tag);
   assert.equal(reply.gen,1);assert.equal(reply.key,key);
   assert.equal(r?.kind,'bloc',r?.err||tag);assert.equal(r.bid,bid);
   assert.equal(r.team.length,10);assert.equal(new Set(r.team).size,10);
   assert(r.team.every(u=>mons.some(m=>m.uid===u)));
   assert(r.dmg>0&&r.dur>0&&Number.isFinite(r.got)&&Number.isFinite(r.rb)&&r.step&&!('win' in r)&&!r.budgetLimited);
 }
 assert.equal(receipts.length,16);
 assert.equal(loaded.filter(f=>f.endsWith('bloc.js')).length,1);
 assert(Date.now()-start<30000);
 console.log('PASS isolated 16 ten-seat results and tiers, single import');
})().catch(e=>{console.error(e);process.exitCode=1});
