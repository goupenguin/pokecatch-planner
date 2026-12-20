'use strict';
// Exercise the actual cache -> slim snapshot -> worker route. Synthetic only.
const assert=require('node:assert/strict');
require('./native-fixture216.cjs')(async(page,errors)=>{
 for(const f of ['compute','cache'])await page.addScriptTag({path:'chrome/'+f+'.js'});
 const n=await page.evaluate(async()=>{
   const data={};
   for(const k of ['species','ug','boss','xp','taste','evo','live','bloc','moves','guides'])
     data[k]=await (await fetch('data/'+k+'.json')).json();
   PCJ.setData(data);PCB.set(data.bloc);PCB.setMoves(data.moves);
   const day=PCP.ugDate(),bid=71;
   const mons=Array.from({length:48},(_,i)=>({uid:'m'+i,id:i+1,level:100,rank:i%6,shiny:i%2===0}));
   const snap=PCP.slim({trainer:{id:216,since:123},adv:{chapter:83,unlocked:101,badges:['Maître Kalos']},mons});
   snap.program8={day,bloc:{boss:bid,taste:'spe'}};
   snap.bloc={played:day,runs:1};
   snap.mons[0].w='ug';snap.mons[1].link89=true;
   const jobs=PCJ.allJobs(snap,data.guides).filter(j=>j.size===10);
   Object.assign(window,{jobs216:jobs,snap216:snap,run216:(s,j)=>PCP_CACHE.schedule(s,data.guides,{},'draft',{jobs:j,force:1})});
   return run216(snap,jobs).need;
 });
 assert.equal(n,16);
 const done=()=>page.waitForFunction(()=>!PCP_CACHE.prog.running&&PCP_CACHE.prog.done===PCP_CACHE.prog.total);
 await done();
 const rows=await page.evaluate(()=>{
   const snap=snap216,sh=PCC.shinyCtx(snap);
   return jobs216.map(job=>{
     const tag=PCJ.tagOf(job),r=PCP_CACHE.getTag(tag)?.res;
     if(!r)throw Error(tag+JSON.stringify(PCP_CACHE.lastErr?.[tag]));
     const team=r.team.map(u=>snap.mons.find(m=>m.u===u));
     const replay=PCB.todayResult(team,job.bid,r.taste,m=>sh.bonus(m)||0,PCP.ugDate(),2);
     return [r.kind,r.attempt,r.taste=== (+job.bid===71?'spe':'atk'),team.length,
       team.every(m=>!m.link89&&m.w!=='ug'),PCB.legal(team),PCC.bossMatches(tag,snap,r),
       !('win' in r),r.dmg>0,Object.keys(replay).every(k=>r[k]===replay[k])];
   });
 });
 assert.equal(rows.length,16);
 for(const r of rows)assert.deepEqual(r,['bloc',2,true,10,true,true,true,true,true,true]);
 const edits=await page.evaluate(()=>{
   const job=jobs216.find(j=>+j.bid===71),tag=PCJ.tagOf(job),r=PCP_CACHE.getTag(tag).res;
   const cached=run216(snap216,jobs216);
   const changes=[{seed:{id:456}},{bloc:{}},{program8:{}},
     {mons:snap216.mons.map(m=>m.u===r.team[0]?{...m,w:'ug'}:m)}];
   const rejection=changes.map(change=>{
     const s={...snap216,...change};
     return !PCC.bossMatches(tag,s,r)&&PCJ.keyOf(job,s)!==PCJ.keyOf(job,snap216);
   });
   const old=PCC.bossMatches(tag,snap216,{bossModel:5,win:0,dealt:0,bossNight:false,bossWeather:null});
   const next={...snap216,...changes[3]};
   const queued=run216(next,[job]);window.next216={next,tag,out:r.team[0]};
   return [cached.need,cached.cached,rejection,old,queued.need];
 });
 assert.deepEqual(edits,[0,16,[true,true,true,true],false,1]);
 await done();
 assert.deepEqual(await page.evaluate(()=>{
   const {tag,next,out}=next216,r=PCP_CACHE.getTag(tag).res;
   PCJ.setDeadline(Date.now()-1);
   const limited=PCJ.run(jobs216[0],next,'draft');
   PCJ.setDeadline(0);
   return [PCC.bossMatches(tag,next,r),r.team.length,r.team.includes(out),limited.budgetLimited];
 }),[true,10,false,true]);
 assert.deepEqual(errors,[]);
 console.log('PASS 16 ten-slot boss jobs, independent ordered replay, taste, second round, cached, stale, timeout');
}).catch(e=>{console.error(e);process.exitCode=1});
