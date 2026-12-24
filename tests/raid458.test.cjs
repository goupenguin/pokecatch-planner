'use strict';
const assert=require('node:assert/strict');
global.self=global;
for(const f of ['core','calc','compute','raid417'])require('../chrome/'+f+'.js');
const data=Object.fromEntries(['species','boss','xp','taste','evo','live','bloc','moves'].map(k=>[k,require('../chrome/data/'+k+'.json')]));
PCJ.setData(data);
const id=73831, ids=[382,70801,365,465,149,389,134,272,186,151,184,130,464,503,254,349,383,721,9,3,150];
const snap=PCP.slim({trainer:{id:'sample458',since:1},adv:{unlocked:101,badges:['Maître Kalos']},
  mons:ids.map((i,k)=>({uid:'m'+k,id:i,level:k<6?100:70,rank:k<6?5:1,shiny:k<6})),
  team:ids.slice(0,6).map((_,j)=>'m'+j)});
snap.story.badges=['Maître Kalos'];snap.under={slots:[{mons:['m10']}]};
snap.candy={run:{mons:['m11']}};snap.mons[12].link89=true;
const C=PCC,P=PCMega417,sh=C.shinyCtx(snap),rules=C.candyRules(snap),pool=C.raidPool417(snap),team=snap.mons.slice(0,6);
assert.equal(rules.cap,100);C.setTiers(snap);
const frozen=JSON.stringify(snap);
const prepare=quick=>[...C.trials304(id,snap,sh,team,pool,rules,quick)];
const preview=prepare(true),rows=prepare(false);
assert.equal(JSON.stringify(snap),frozen);
assert(P.validRows(preview,snap,true));assert(!P.validRows(preview,snap));assert(P.validRows(rows,snap));
assert.deepEqual(rows.map(r=>r.base),preview.map(r=>r.base));
assert(rows[5].ranking.dexCount>600);
for(const r of rows){
  const {base,roster,ranking:z}=r;
  assert.equal(base.damage.length,6);
  const total=base.damage.reduce((a,b)=>a+b,0);
  assert(total>0&&total<=1+1e-10);
  for(const list of [z.box,z.dex]){
    assert.equal(list.length,10);
    assert.equal(new Set(list.map(m=>m.i)).size,10);
    assert(list.every((m,i)=>m.i!==383&&m.i!==id&&(!i||m.hit<=list[i-1].hit)));
  }
  assert.equal(z.boxCount,pool.length-1);
  for(const p of z.singles){
    assert(!['m10','m11','m12'].includes(p.from.u));
    assert(C.teamLegal(roster.with(p.j,p.m),C.BOSSRULE.mega));
    assert.deepEqual(C.expense304(p.from,p.m.r,p.m.l,rules),{big:p.big,gems:p.gems,xp:p.xp});
    assert.equal(p.q.samples,4000);assert.equal(p.before.samples,4000);
  }
  const {best,free}=P.training458(r);
  if(best){
    assert(best.q.streams.every((w,i)=>w>base.streams[i]&&w>best.before.streams[i]&&(!free||w>free.before.streams[i])));
  }
}
const last=rows.at(-1);
assert(last.roster.every(m=>m.r===5&&m.l===100),'maxed test lineup');
assert(last.ranking.singles.length&&last.ranking.singles.every(p=>p.swap),'continue to consider reserves');
const name=m=>data.species.sp[m.i].n;
console.log('Synthetic only',last.base.trial.wins,last.roster.map((m,i)=>[name(m),+(last.base.damage[i]*100).toFixed(2)]),name(last.ranking.dex[0]),name(last.ranking.box[0]));
const xpSnap={...snap,mons:snap.mons.map(m=>({...m,x:100}))};
const priced=P.price(rows,rules,xpSnap);
assert.equal(priced[5].ranking.singles[0].xp,last.ranking.singles[0].xp-100);
for(const corrupt of [r=>delete r.ranking,r=>r.ranking.dex[0].hit=0,r=>r.base.damage[0]=2,r=>r.ranking.singles[0].q.trial.n=64,
  r=>r.ranking.singles[0].j=7,r=>r.ranking.singles[0].from.u='m11']){
  const bad=structuredClone(rows);corrupt(bad[5]);assert(!P.validRows(bad,snap));
}
const q=(x,y=x)=>({win:(x+y)/4000,trial:{wins:x+y},streams:[x/2000,y/2000]});
const base=q(1950),solo=(arr)=>P.training458({base,ranking:{singles:arr}});
assert.equal(P.points(q(1971),q(5,6)),'+98.28 个百分点');
assert.equal(P.points(q(1949,1950),base),'−0.03 个百分点');
assert.equal(solo([{before:base,q:q(1960,1949)}]).best,undefined);
const free={before:q(1990),q:q(1984),swap:true};
assert.equal(solo([free]).free,free);
assert.equal(solo([free,{before:base,q:q(1970)}]).best,undefined);
const cheap={before:base,q:q(1980),gems:0,big:10};
assert.equal(solo([{...cheap,gems:2},cheap]).best,cheap);
console.log('PASS 458 damage, top ten, full roster reserves, costs, cache, upgrades and uncertainty');
