'use strict';
const assert=require('node:assert/strict');
// The live reset preview depends on the exact departure time. Compare identical clocks.
Date.now=()=>Date.parse('2026-12-24T12:00:00Z');
global.self=global;
for(const f of ['core','calc','compute'])require('../chrome/'+f+'.js');
const data=Object.fromEntries(['species','bloc','boss','xp','evo','live','moves','taste','ug','farm','story','mega','wild','guides','rewards'].map(k=>[k,require('../chrome/data/'+k+'.json')]));
PCJ.setData(data);PCJ.setLate();
const types=Object.values(data.rewards.arceus).map(([g])=>g.split(':')[0]);
function sample(n=17){
 const raw={
   trainer:{id:1,since:2},
   under:{n:0,extra:0,sent:7,day:PCP.ugDate(),used:{},next:['ancient'],best:150,slots:[],plates:Object.fromEntries(types.slice(0,n).map(k=>[k,1]))},
   adv:{chapter:101,unlocked:101,badges:['Maître Kalos']},
   seen:{493:1},travel:{to:Object.keys(data.rewards.by)},team:[],
   mons:[445,149,373,248,376,289].map(id=>({id,uid:id,level:100,rank:5,shiny:false}))};
 const snap=PCP.slim(raw);
 snap.ugGoal='plate';snap.under.regionBlocked=[];snap.bossNight=false;
 return {raw,snap};
}
const {raw,snap}=sample();
const p={opened:[0,1,2,3,39]};
// Original 0.6.313 settlement uses the count before this opening when stoneDry is missing.
const read=(s=snap,o=p)=>PCP.rewards174(s,o,data.rewards);
const before=JSON.stringify({raw,snap,p});
const first=read();
assert.equal(first.dry,39);
assert.equal(first.chance,.875);
assert.deepEqual(first.stones[0],{at:1,id:0,sh:false});
assert.deepEqual(read({...snap,under:{...snap.under,stoneDry:39}}),first);
assert.equal(read({...snap,under:{...snap.under,stoneDry:0}}).dry,0);
for(const side of ['g','s']){
 const r=read({...snap,mega:{[side]:{[data.rewards.stones[0]]:1}}});
 assert.equal(r.dry,0);
}
const draws=PCP.rewardStats174.draws;
const odds=(s,n=39)=>PCP.ugOdds441(s,n).join(' ');
assert.match(odds(snap),/普通 10%.*罕见 6%.*稀有 3%.*87.5%.*已收齐或待领取/);
assert.match(odds({...snap,under:{...snap.under,stoneDry:0}}),/超级石 10%/);
assert.match(odds({...snap,under:{...snap.under,stoneDry:90}}),/超级石 100%/);
assert.doesNotMatch(odds({...snap,story:{unlocked:10}}),/超级石/);
const all=Object.fromEntries(data.rewards.stones.map(k=>[k,1]));
assert.match(odds({...snap,mega:{g:all,s:all}}),/超级石已收齐/);
assert.match(odds({...snap,mega:{g:all}}),/超级石 10%/);
assert.equal(PCP.ugOdds441(null),null);
assert.equal(PCP.rewardStats174.draws,draws,'reading odds cannot simulate future rolls');
assert.deepEqual(read(),first);
assert.equal(PCP.rewardStats174.draws,draws);
for(let tier=0;tier<5;tier++){
 const opened=p.opened.slice();
 opened[tier]++;
 const advanced=read(snap,{opened});
 for(const row of first.rows){
  const next=advanced.rows.find(x=>x.tier===row.tier);
  if(row.tier===tier)assert.deepEqual(next.gems.slice(0,7),row.gems.slice(1));
  else assert.deepEqual(next.gems,row.gems);
 }
}
assert.equal(PCP.ugPreview(snap,150,259).plateRolls,0);
assert.equal(PCP.ugPreview(sample(16).snap,150,259).plateRolls,1);
assert.equal(PCP.ugGoal(snap),'legend');
assert.equal(PCP.ugGoal(sample(16).snap),'plate');
assert.equal(PCP.ugGoal({ugGoal:'plate'}),'plate');
assert.equal(PCP.ugGoal({...snap,ugGoal:'direct'}),'direct');
const held=sample(16).raw;
held.mons.push({uid:49317,id:49317,level:100});
const withGoal=s=>({...PCP.slim(s),ugGoal:'plate'});
assert.equal(PCP.ugGoal(withGoal(held)),'legend');
for(const modern of [false,true])for(const shiny of [false,true])for(const where of ['box','pension','under','loan']){
 const s=sample(16).raw,m={uid:8,id:49317,level:100,rank:5,shiny};
 if(where==='box')s.mons.push(m);
 if(where==='pension')s.pension={mons:[{mon:m}]};
 if(where==='under'||where==='loan')s.under.slots=[{bay:1,mons:[{...m,lent:where==='loan'}]}];
 const read=()=>PCP.slim(s,{client640:modern});
 const missing=where==='loan'||modern&&shiny;
 const check=read();
 assert.equal(check.under.plateRemaining252,+missing,where+' '+modern+' '+shiny);
 assert.equal(PCP.ugGoal({...check,ugGoal:'plate'}),missing?'plate':'legend');
 s.under.slots.push({bay:2,mons:[],res:{loot:[[{k:'plate',type:types[16],t:2}]]}});
 const pl=read().under.slots.at(-1).loot;
 assert.equal(pl.plateGeodes[2],+!missing);
 assert.equal(pl.plates.length,+missing);
 // Earlier snapshot formats only have the pending plate, without plateGeodes.
 const prior={...check,under:{...check.under,slots:[{trip:true,bay:2,loot:{plates:[[types[16],2]]}}]}};
 const settlement=PCP.ugKnownSettlement252(prior).total;
 assert.equal(settlement.plates.length,+missing);
 assert.equal(settlement.geo[2],+!missing);
}
const pending=sample(16).raw;
pending.under.slots.push({bay:0,mons:[],res:{loot:[[{k:'plate',type:types[16],t:1}]]}});
assert.equal(withGoal(pending).under.plates.length,16);
assert.match(odds(withGoal(pending)),/已收齐或待领取/);
assert.equal(PCP.ugGoal(withGoal(pending)),'legend');
pending.under.slots=[];
assert.equal(withGoal(pending).under.plateAvailable441.length,1);
assert.match(odds(withGoal(pending)),/派遣可掉石板/);
assert.equal(PCP.ugGoal(withGoal(pending)),'plate');
assert.notEqual(PCP.ugRoster(snap).stamp(),PCP.ugRoster(sample(16).snap).stamp());
assert.equal(JSON.stringify({raw,snap,p}),before);

// Ranking must change in the real planner, including its cached path.
for(const fixed252 of [true,false]){
 const job={k:'ugday',routeOnly:true,fixed252};
 const run=s=>PCJ.run(job,s,'rewards441');
 const result=run(snap);
 assert.equal(result.goal,'legend');
 assert.equal(result.route.length,1);
 assert(result.income>0);
 const calls=PCC.ugStats.simulations;
 assert.deepEqual(run(snap),result);
 assert.equal(PCC.ugStats.simulations,calls);
 const explicit=run({...snap,ugGoal:'legend'});
 assert.deepEqual(result.route,explicit.route);
 assert.equal(result.income,explicit.income);
 assert.equal(run(sample(16).snap).goal,'plate');
}
assert.equal(snap.ugGoal,'plate');
console.log('PASS #55/76 independent geodes, legacy pity, owned/pending plates and two ranking paths');
