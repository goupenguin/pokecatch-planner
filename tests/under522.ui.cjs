'use strict';
const assert=require('node:assert/strict');
const setup=require('./heat515.ui.cjs'),play=require(process.env.PCP_PLAYWRIGHT||'playwright');
const engine=process.argv[2]||'chromium';
async function probe(page){
 await page.evaluate(()=>{
   // Native O() randomizes duplicate bay themes on entry. An accidental
   // 'crystal' draw made the fourth edit a no-op. Seed distinct legal bays.
   real440.Game.S.under.next=['flooded','dark'];
   real440.Game.save();visit515('underground');
 });
 await page.locator('[data-pcp-ug-toggle]').waitFor({state:'attached'});
 // 0.6.351 finishes normalizing story and egg progress several seconds
 // after entering the screen. Those edits are real invalidations, not idle saves.
 await page.waitForTimeout(require('./client673.cjs').selected?12000:650);
 const report=await page.evaluate(async()=>{
   const E=real440.Game,doc=document;
   const old=PCP.ugRoster,sel='[data-pcp-ug-route]';
   let rosters=0,signals=0,calc=0,paint=0,last=null,unrelated=0;
   const first=doc.querySelector(sel),q=doc.querySelectorAll.bind(doc);
   doc.querySelectorAll=(v,...a)=>{if(v==='.ug-bay')paint++;return q(v,...a)};
   const post=Worker.prototype.postMessage;
   Worker.prototype.postMessage=function(m,...rest){
     if(m.jobs?.some(j=>j.tag==='ugday'||j.tag==='ugPicker'))calc++;
     return post.call(this,m,...rest);
   };
   let members=0;
   PCP.ugRoster=(...a)=>{
     rosters++;last=a[0];
     // Observe array access, including direct iteration and eager indexing.
     // Keep the native save and the other planner consumers untouched.
     const mons=new Proxy(last.mons,{get(t,k){
       if(typeof k==='string'&&/^\d+$/.test(k))members++;
       return t[k];
     }});
     return old({...last,mons},...a.slice(1));
   };
   // Save-ready also fires for a clock-only wild refresh. Correlate with
   // this save before counting work or submitting the next independent edit.
   const fingerprint=s=>JSON.stringify([s.seed.id,s.mons[15].l,s.mons[7].x,s.mons[2].r,s.under.sent,
     s.under.next[1],s.eventTeams?.['under:1'],s.under.used?.['251']]);
   const save=async fn=>{
     fn(E.S);
     const serial=E.S.stats.battles=(E.S.stats.battles||0)+1;
     const applied=new Promise((resolve,reject)=>{
       const end=setTimeout(()=>reject(Error('save not applied')),3800);
       const ack=()=>{
         if(window.__pcpFastSave(['stats'])?.stats?.battles!==serial){unrelated++;return}
         window.removeEventListener('pcp-save-ready',ack);
         signals++;clearTimeout(end);resolve();
       };
       window.addEventListener('pcp-save-ready',ack);
     });
     E.save();await applied;await new Promise(r=>setTimeout(r,80));
   };
   const progress=s=>{s.money++};
   await save(progress);
   await save(progress);
   const state=()=>JSON.stringify([E.S.under.day,E.S.under.next,E.S.adv.chapter,
     E.S.adv.unlocked,E.S.adv.badges,E.S.adv.questFrom,E.S.stats.hatched]);
   const settled=state();
   if(E.S.under.day!==PCP.ugDate())throw Error('underground day not initialized');
   signals=rosters=calc=paint=0;
   for(let n=0;n<6;n++){
     await save(progress);
     if(state()!==settled)throw Error('game progress changed during idle saves');
   }
   const idle={signals,rosters,calc,paint,same:first===doc.querySelector(sel)};
   const changed=[];
   for(const edit of [
    s=>s.mons[15].level--,s=>s.mons[7].xp++,s=>s.under.sent++,
    s=>{if(s.under.next[1]!=='dark')throw Error('unexpected initial theme');s.under.next[1]='crystal'},s=>s.eventTeams={'under:1':[7,5,9]},
    s=>s.under.used['251']=1,s=>s.mons[2].rank--,s=>s.trainer.id++
   ]){
     rosters=paint=members=0;last=null;await save(edit);changed.push({rosters,paint,members,matched:!!last&&fingerprint(last)===fingerprint(PCP.slim(E.S))});
   }
   first.remove();
   await save(progress);
   return {idle,changed,unrelated,restored:!!doc.querySelector(sel)};
 });
 console.log(engine,JSON.stringify(report));
 assert.equal(report.idle.signals,6);assert.equal(report.idle.same,true);
 assert.equal(report.idle.calc,0);assert(report.restored);
 assert(report.changed.every(x=>x.rosters>0&&x.paint>0),'recheck relevant edits');
 assert(report.changed.every(x=>x.matched),'roster must reflect each actual edit');
 assert.equal(report.changed[1].members,0,'XP refresh without a plan should not read the entire box');
 assert(report.changed[4].members>0,'check the reservations of a selected team');
 assert.equal(report.idle.rosters,0);
 assert.equal(report.idle.paint,0);
 console.log('PASS '+engine+' underground stable saves, 8 invalidations, remount');
}
(async()=>{
 const b=await play[engine].launch({headless:true});
 try{await setup(b,390,probe)}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
