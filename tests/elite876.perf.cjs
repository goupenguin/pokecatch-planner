'use strict';
// Opt-in cold / warm comparison. The counter is the number of actual stage
// replays on the same input, not a claim about whole-device power or CPU.
const assert=require('node:assert/strict');
global.self=global;
for(const f of ['combat-core569','core','calc','elite-earnings'])require('../chrome/'+f);
const D=Object.fromEntries(['species','guides','boss','xp','taste','evo','live','bloc','moves','story'].map(k=>[k,require('../chrome/data/'+k+'.json')]));
const E=PCElite876,C=PCC;C.setData(D);
const ids=[...Array.from({length:721},(_,i)=>i+1),...Object.keys(D.species.sp).map(Number).filter(id=>id>721)].filter(id=>D.species.sp[id]);
const mons=Array.from({length:1500},(_,j)=>({uid:'m'+j,id:ids[j%ids.length],shiny:j>=ids.length,level:50+j%51,rank:j%6,reg:'kanto'}));
const snap=PCP.slim({mons,trainer:{id:'fixture876',since:1},adv:{badges:['Forêt','Maître'],unlocked:102,chapter:101},
  team:mons.slice(0,6).map(m=>m.uid),dex:Object.fromEntries(mons.map(m=>[m.id,{caught:1,shiny:m.shiny}])),items:{}},{client640:true,client641:true});
const list=E.targets(snap,D,C),registry=new Map(),timing=[],start=performance.now();
const trialKey=E.trialKey(snap,D,C);
const probes=list.filter(r=>[144,243,71501,'kanto'].includes(r.id)),selected=probes.map(r=>({...r,tiers:[r.tiers[0]],shiny:[]}));
assert.equal(selected.length,4);
function replay(s){
  const key=E.trialKey(s,D,C),results=registry.get(key)||new Map();
  const pending=E.batch(selected,results,400,false);
  for(const c of pending){
    const gyms=c.reg&&D.story.chapters.filter(x=>x.league&&x.reg===c.reg).flatMap(c=>c.gyms);
    const before=performance.now(),r=C.eliteTrial876(s,c,400,gyms);
    timing.push([c.key,Math.round(performance.now()-before)]);
    assert(E.reportValid(r,c,gyms));
    assert.equal(E.restore(s,C,c,r).length,6);
    results.set(c.key,r);
  }
  registry.set(key,results);
  return pending.length;
}
assert.equal(replay(snap),4);
const cold=performance.now()-start,before=performance.now();
let warm=0;
for(let k=0;k<5;k++){
  const s={...structuredClone(snap),money:10+k,battles:50+k,readAt:Date.now()};s.mons[k].x=10+k;
  warm+=replay(s);
}
assert.equal(warm,0);
const warmMs=performance.now()-before;
const other={...structuredClone(snap),under:{slots:[{mons:['m3']}]}};
assert.notEqual(trialKey,E.trialKey(other,D,C));
const changed=replay(other);assert.equal(changed,4);
console.log(JSON.stringify({mons:snap.mons.length,coldJobs:4,coldMs:Math.round(cold),fiveReopensJobs:warm,fiveReopensMs:Math.round(warmMs),changed,timing}));
