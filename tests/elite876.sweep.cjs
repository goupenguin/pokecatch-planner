'use strict';
// Slow, opt-in check. Exercise the complete queue, including locked previews,
// with synthetic inputs, then send each boss line to the editable calculator.
const assert=require('node:assert/strict');
global.self=global;
for(const f of ['combat-core569','core','calc','elite-earnings','boss-calc584'])require('../chrome/'+f);
const D=Object.fromEntries(['species','guides','boss','xp','taste','evo','live','bloc','moves','story'].map(k=>[k,require('../chrome/data/'+k+'.json')]));
const C=PCC,E=PCElite876,calc=PCBossCalc584;
C.setData(D);
const ids=[6,9,25,65,68,94,130,143,144,145,149,150,196,212,248,257,260,282,373,376,445,448,461,635,658,700];
const mons=ids.map((id,i)=>({uid:'fixture'+i,id,level:100,rank:5,reg:'kanto'}));
const snap=PCP.slim({mons,trainer:{id:'test',since:1},adv:{badges:['Forêt','Maître'],unlocked:102,chapter:101},
  team:mons.slice(0,6).map(m=>m.uid),dex:Object.fromEntries(ids.map(id=>[id,{caught:1}])),items:{}},{client640:true,client641:true});
const list=E.targets(snap,D,C),results=new Map(),jobs=E.batch(list,results,400,false);
assert.equal(jobs.length,445);
assert.equal(new Set(jobs.map(c=>c.key)).size,jobs.length);
const ctx={D,C,PCP,SNAP:snap,SH:C.shinyCtx(snap),nm:id=>D.species.sp[id].n};
const failed=[],elapsed=[],begin=performance.now();
let bosses=0,leagues=0,forms=0;
for(const cell of jobs){
  const gyms=cell.reg&&D.story.chapters.filter(c=>c.league&&c.reg===cell.reg).flatMap(c=>c.gyms);
  const start=performance.now();
  try{
    const r=C.eliteTrial876(snap,cell,400,gyms);
    assert(E.reportValid(r,cell,gyms));
    const team=E.restore(snap,C,cell,r);
    assert.equal(team.length,6);
    if(cell.bid){
      const mode=cell.t===6?'chroma':'elite'+cell.t;
      calc.openWith(ctx,cell.bid,mode,team,{samples:400});
      const {bid,mode:actual,lastResult}=calc._state;
      assert.deepEqual([bid,actual,lastResult?.wins],[cell.bid,mode,r.wins]);
      if(cell.t===6)forms++;else bosses++;
    }else leagues++;
    results.set(cell.key,r);
  }catch(e){
    failed.push([cell.key,e.message]);if(failed.length<=6)console.error(cell.key,e.stack);
  }
  elapsed.push([cell.key,Math.round(performance.now()-start)]);
  if(elapsed.length%50===0)console.log('checked',elapsed.length,Math.round(performance.now()-begin),'ms');
}
console.log(JSON.stringify({jobs:jobs.length,bosses,forms,leagues,failed:failed.length,totalMs:Math.round(performance.now()-begin),slowest:elapsed.sort((a,b)=>b[1]-a[1]).slice(0,6)}));
assert.deepEqual(failed,[]);
assert.equal(E.batch(list,results,400,false).length,0);
