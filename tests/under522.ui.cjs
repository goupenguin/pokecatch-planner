'use strict';
const assert=require('node:assert/strict');
const setup=require('./heat515.ui.cjs'),play=require(process.env.PCP_PLAYWRIGHT||'playwright');
const engine=process.argv[2]||'chromium';
async function probe(page){
 await page.evaluate(()=>visit515('underground'));
 await page.locator('[data-pcp-ug-toggle]').waitFor({state:'attached'});
 await page.waitForTimeout(650);
 const report=await page.evaluate(async()=>{
   const E=real440.Game,doc=document;
   const old=PCP.ugRoster,sel='[data-pcp-ug-route]';
   let rosters=0,signals=0,calc=0,paint=0;
   const first=doc.querySelector(sel),q=doc.querySelectorAll.bind(doc);
   doc.querySelectorAll=(v,...a)=>{if(v==='.ug-bay')paint++;return q(v,...a)};
   const post=Worker.prototype.postMessage;
   Worker.prototype.postMessage=function(m,...rest){
     if(m.jobs?.some(j=>j.tag==='ugday'||j.tag==='ugPicker'))calc++;
     return post.call(this,m,...rest);
   };
   PCP.ugRoster=(...a)=>{rosters++;return old(...a)};
   const save=async fn=>{
     const applied=new Promise((resolve,reject)=>{
       const end=setTimeout(()=>reject(Error('save not applied')),3800);
       window.addEventListener('pcp-save-ready',()=>{signals++;clearTimeout(end);resolve()},{once:true});
     });
     fn(E.S);E.save();await applied;await new Promise(r=>setTimeout(r,80));
   };
   const progress=s=>{s.money++;s.stats.battles++};
   await save(progress);
   await save(progress);
   signals=rosters=calc=paint=0;
   for(let n=0;n<6;n++)await save(progress);
   const idle={signals,rosters,calc,paint,same:first===doc.querySelector(sel)};
   const changed=[];
   for(const edit of [
    s=>s.mons[15].level--,s=>s.mons[7].xp++,s=>s.under.sent++,
    s=>s.under.next[1]='crystal',s=>s.eventTeams={'under:1':[7,5,9]},
    s=>s.under.used['251']=1,s=>s.mons[2].rank--,s=>s.trainer.id++
   ]){
     rosters=paint=0;await save(edit);changed.push({rosters,paint});
   }
   first.remove();
   await save(progress);
   return {idle,changed,restored:!!doc.querySelector(sel)};
 });
 console.log(engine,JSON.stringify(report));
 assert.equal(report.idle.signals,6);assert.equal(report.idle.same,true);
 assert.equal(report.idle.calc,0);assert(report.restored);
 assert(report.changed.every(x=>x.rosters>0&&x.paint>0),'recheck relevant edits');
 assert.equal(report.idle.rosters,0);
 assert.equal(report.idle.paint,0);
 console.log('PASS '+engine+' underground stable saves, 8 invalidations, remount');
}
(async()=>{
 const b=await play[engine].launch({headless:true});
 try{await setup(b,390,probe)}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
