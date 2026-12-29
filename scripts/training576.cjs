// Compare every result field against independent jobs, without a time budget.
// No resampling, user data, network or game client.
'use strict';
const assert=require('node:assert/strict'),path=require('node:path');
const base=path.resolve(process.argv[2]||'chrome');
const load=name=>require(path.join(base,name));
global.self=global;
for(const f of ['combat-core569','core','calc','compute'])load(f+'.js');
const data={};
for(const k of ['species','bloc','boss','xp','evo','live','moves','taste','ug','farm','story','mega','wild','guides','rewards'])
  data[k]=load('data/'+k+'.json');
const mons=Array.from({length:96},(_,i)=>({uid:'m'+i,id:i+1,level:i%3?100:85,rank:i%6,shiny:i%4===0}));
const snapshot=()=>PCP.slim({trainer:{id:1,since:1},mons,adv:{chapter:83,unlocked:101},team:mons.slice(0,6).map(x=>x.uid),
  under:{day:PCP.ugDate(),best:300,extra:3,slots:[],used:{},sent:0,next:['flooded','volcanic','crystal','dark']}});
const snap=snapshot(),frame={snapshot:snap};
const run=(name,s=snap,cache=frame)=>PCJ.run({k:'lv',goal:'ug:'+name},s,'64',cache);
function init(){PCJ.setData({...data});PCJ.setLate()}
init();
// Map and hour changes alone do not affect underground eligibility.
// A new overnight party must still invalidate the plan and the affected bay.
const roster=PCP.ugRoster(snap),moved=PCP.ugRoster({...snap,bossNight:!snap.bossNight,story:{...snap.story,chapter:12}});
const held=PCP.ugRoster({...snap,nightTeam216:[snap.team[0]]});
assert.equal(roster.stamp(),moved.stamp());
assert.notEqual(roster.stamp(),held.stamp());
assert.notEqual(roster.bayStamp560(0),held.bayStamp560(0));
assert.equal(roster.reason(snap.team[0],0),null);
assert.match(held.reason(snap.team[0],0),/智能挂机留队/);
const bs=PCC.ugBiomes(),prior=bs.map(b=>run(b,snap,null));
init();
const all=run('all');
assert(all.meta.tried>0);
const before=PCC.ugStats.calls;
for(const [i,b] of bs.entries())assert.deepEqual(run(b),prior[i]);
const calls=PCC.ugStats.calls-before;
assert.equal(calls,bs.length,'only one baseline depth per biome, no repeated substitutions');
const next=snapshot();next.mons[1].l=17;
const updated=run(bs[0],next,{snapshot:next});
init();assert.deepEqual(updated,run(bs[0],next,null));
assert.notDeepEqual(updated,prior[0]);
console.log('PASS exact per-zone training results, all loaded biomes, calls',calls,'and invalidation on changed levels');
// A partial first search must not poison the memo even when it returned
// a usable-looking team. Cancel between entering and leaving the solver.
init();
const search=PCC.ugBest;
let cancelled=false,attempts=0;
PCJ.setCancel(()=>cancelled);
PCC.ugBest=(...args)=>{
  attempts++;
  const result=search(...args);
  if(attempts===1)cancelled=true;
  return result;
};
const job={k:'ug',b:bs[0]};
assert.equal(PCJ.run(job,snap,'64',frame).budgetLimited,true);
cancelled=false;
const good=PCJ.run(job,snap,'64',frame);
assert(!good.budgetLimited&&good.team.length===3);
assert.equal(attempts,2);
assert.deepEqual(PCJ.run(job,snap,'64',frame),good);
assert.equal(attempts,2);
console.log('PASS discarded interrupted UG result, retried once and reused the complete result');
