// Offline synthetic completion benchmark for optional planners.
const fs=require('fs'),vm=require('vm'),assert=require('assert/strict');
global.self=global;
global.onmessage=null;
const load=file=>vm.runInThisContext(fs.readFileSync(__dirname+'/'+file,'utf8'),{filename:file});
global.importScripts=(...files)=>files.forEach(load);
global.fetch=async path=>({ok:true,json:async()=>require('./'+path)});
require('./core');
const mons=Array.from({length:721},(_,i)=>({uid:'u'+i,id:i+1,level:100,rank:3+i%3,shiny:true}));
const snap=PCP.slim({trainer:{id:'sim',since:1},adv:{unlocked:101,chapter:83,badges:['Maître Kalos']},team:mons.slice(0,6).map(m=>m.uid),mons,travel:{to:['johto','hoenn','sinnoh','unova','kalos']}});
let result;
global.postMessage=x=>{if(!x.pending&&x.t!=='progress')result=x};
(async()=>{
 if(process.argv.includes('giant')){
  load('giant-worker.js');
  const start=performance.now();
  onmessage({data:{...snap,signature:'test',readTime:Date.now(),unlocked:101,badges:snap.story.badges}});
  console.log('giant',Math.round(performance.now()-start),result?.completed,result?.rows?.length+result?.adjusted?.length,result?.partial);
  assert(result?.completed>0&&performance.now()-start<30000);return
 }
 load('evtworker.js');
 for(const [kind,arg] of [['candy','fire'],['bloc',Object.keys(require('./data/bloc.json').bosses)[0]],['tower','2026-12-14']]){
   const start=performance.now();result=null;
   await onmessage({data:{t:'run',kind,arg,taste:'spe',base:'data/',snap}});
   console.log(kind,Math.round(performance.now()-start),result?.t,result?.err,result?.res?.team?.length,result?.res?.samples);
   if(kind==='bloc'){assert.equal(result?.res?.taste,'spe');assert.equal(result.res.team.length,10)}
   if(kind==='candy'){assert(result?.res?.payout.mean>0);assert.equal(result.res.team.length,6)}
   assert(result?.t==='done'&&performance.now()-start<30000);
 }
})().catch(e=>{console.error(e);process.exitCode=1});
