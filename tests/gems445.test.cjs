'use strict';
process.env.TZ='Asia/Shanghai';
const assert=require('node:assert/strict'),test=require('node:test');
global.self=global;
require('../chrome/core.js');
const [L,W,wx,rt]=['live','wild','wx','route'].map(k=>require('../chrome/data/'+k+'.json'));
L.routes105=rt;
const night=Date.parse('2026-12-01T22:00:00+08:00'),day=night-12*3600000;
const x='charizardite-x',y='charizardite-y',spot='gengarite';
const base={story:{chapter:1,unlocked:101},readAt:night,team:[1],mons:[{u:1,i:94}]};
const ranks=(s,t=night)=>PCP.stoneRanks105(s,W,L,wx,rt,t);
const close=(a,b)=>assert(Math.abs(a-b)<1e-9,JSON.stringify({a,b}));

test('X/Y share one roll. The remaining gem is never its own bonus',()=>{
  for(const [keep,done] of [[x,y],[y,x]]){
    const m={n:{charizardite:531},nd:{charizardite:120},g:{[done]:[0,1]},s:{[done]:[1,0]}};
    const r=ranks({...base,mega:m});
    assert.deepEqual(r.get(keep).map(row=>row.ci).sort(),[1,3]);
    for(const row of r.get(keep)){
      assert.equal(row.share,1);
      assert.equal(row.chance,.12);
      assert.deepEqual(row.extra,[]);
    }
    assert(!r.combos.some(row=>row.keys.includes(done)));
    const both=ranks({...base,mega:{...m,s:{}}});
    assert(both.get(keep).every(row=>row.share===2));
    assert(!both.joint.some(row=>row.keys.every(k=>k===x||k===y)));
  }
});

test('bare Parc Safari matches both regions alongside the Johto-only entry',()=>{
  const chapters=mega=>PCP.routes7({...base,mega},W,L,wx,day)
    .filter(row=>row.keys.includes('pinsirite')).map(row=>row.ci).sort((a,b)=>a-b);
  assert.deepEqual(chapters({}),[4,17,38]);
  assert.deepEqual(chapters({g:{pinsirite:[0,0]},s:{pinsirite:[0,0]}}),[4,17,38]);
  assert.deepEqual(chapters({s:{pinsirite:[0,1]}}),[]);
  assert.deepEqual(chapters({nd:{pinsirite:100}}),[4,17,38]);
});

test('same group retains pity on transfer, score includes one measured trip',()=>{
  const sample=ms=>({ms,n:6,at:night});
  const stonePace108={maps:{1:sample(9000),3:sample(2100)},moves:{same:sample(2900),cross:sample(6300)}};
  const snap={...base,stonePace108,mega:{nd:{charizardite:120},q:{[spot]:600},qd:{[spot]:200}}};
  const slow=ranks({...base,mega:snap.mega}).get(x);
  const fast=ranks(snap).get(x);
  assert.equal(slow[0].ci,1);
  assert.equal(fast[0].ci,3);
  assert.equal(fast[0].travel,2900);
  assert.equal(fast[1].travel,0);
  close(fast[0].hour,fast[0].eff/2*(3600000-2900)/2100);
  for(const row of fast){
    const moved={...snap,story:{...snap.story,chapter:row.ci}};
    const current=ranks(moved).get(x).find(r=>r.ci===row.ci);
    close(current.chance,.12);
    assert.equal(current.travel,0);
    const zero={...moved,mega:{nd:{charizardite:0}}};
    const normal=ranks(zero).get(x).find(r=>r.ci===row.ci);
    close(current.eff,12*normal.eff);
    close(PCP.stoneBattles175(moved,W,L,wx,row.ci,{gems:[x]},7,night),7*.01/normal.eff);
  }
  const stale=ranks({...snap,readAt:night+1800000}).get(x);
  assert.equal(stale[0].ci,1);
  assert.equal(stale[0].hour,null);
  assert.equal(ranks({...snap,story:{...snap.story,chapter:38}}).get(x)[0].travel,6300);
});

test('spot checks count other maps but never consume wild counters',()=>{
  const mega={n:{[spot]:700},nd:{[spot]:220},q:{[spot]:101},qd:{[spot]:34},qb:{[spot]:70}};
  let survive=1,tail=0;
  for(let dry=34;dry<=231;dry++){
    survive*=1-Math.min(1,.01+(dry-33)*.005);
    tail+=survive;
  }
  for(let i=0;i<=15;i++){
    const s={...base,mega,battles:70+i,story:{...base.story,chapter:i===15?4:83}};
    const check=PCP.stoneCheck(L,spot,s),plan=PCP.spotForecast2111(L,spot,s,check,null,4);
    assert.equal(check.left,15-i);
    assert.equal(plan.dry,34);
    assert.equal(plan.rate,.015);
    close(plan.remaining,15-i+15*tail);
  }
  const pending={...base,mega:{...mega,wait:{[spot]:0}}};
  const check=PCP.stoneCheck(L,spot,pending);
  assert(check.waiting);
  assert.equal(PCP.spotForecast2111(L,spot,pending,check,null,4).battles,0);
  assert.equal(PCP.predictSpot(()=>0,spot,.01,101,pending.mega,.1),null);
  assert.equal(PCP.predictSpot(()=>0,spot,.01,101,{...mega,spot:{key:spot,shiny:true}},.1),null);
});

test('return after exactly 15 battles, stop on team or trainer change',()=>{
  const job={key:spot,home:4,id:1,since:10},s={...base,trainer:{id:1,since:10},
    mega:{qb:{[spot]:70},q:{[spot]:8}},stats:{battles:70},adv:{chapter:4,unlocked:101}};
  const trip=(save=s)=>PCP.spotTrip(L,job,save,{ok:true});
  assert.equal(trip().to,83);
  s.adv.chapter=83;
  s.stats.battles=84;
  assert.equal(trip().to,undefined);
  assert(trip({...s,team:[]}).stop);
  assert(trip({...s,trainer:{id:2,since:10}}).stop);
  s.stats.battles=85;
  assert.equal(trip().to,4);
  s.adv.chapter=4;
  job.returned=8;
  assert(trip().stop);
  s.mega.wait={[spot]:0};
  assert.equal(trip().stay,true);
});
