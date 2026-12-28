'use strict';
// Offline synthetic trips against a caller-supplied, known public game bundle.
const assert=require('node:assert/strict'),fs=require('node:fs');
const file=process.argv[2];
if(!file){console.log('SKIP PLAN665 optional 0.6.351 game bundle');process.exit(0)}
assert.equal(require('node:crypto').createHash('sha256').update(fs.readFileSync(file)).digest('hex'),
  'a01ad7ce1a7f443b350689f72798802ebdee72b76c618d8e12c45731b1923ee4');
global.self=global;
require('../chrome/core');
require('../chrome/calc');
const A=require('../scripts/audit-official569.cjs').loadOfficialBundle(file,{timeout:f=>setTimeout(f,0)}).win;
const G=A.Game,U=A.Underground,cfg=A.CONFIG.UNDERGROUND;
const regions=A.STORY.REGIONS.filter(r=>r.key&&r.dex&&!r.follows);
function setup(chapter,allPlates=false){
  const s=G.reset(),open=regions.filter(r=>A.STORY.firstChapterOf(r.key)<=chapter).map(r=>r.key);
  for(const r of regions)r.open=open.includes(r.key);
  Object.assign(s,{trainer:{...s.trainer,id:1,since:2},adv:{chapter,unlocked:chapter,badges:[cfg.OPEN_BADGE]},travel:{to:open},
    under:{n:0,top:170,geodes:[0,0,0,0,0],slots:[],opened:[0,0,0,0,0]},mega:{g:{},s:{}}});
  s.mons=[64602,373,716].map((id,i)=>({id,uid:i+1,level:100,rank:5,shiny:i===1,xp:0}));
  s.team=s.mons.map(m=>m.uid);
  if(allPlates){
    s.seen[493]=1;
    s.under.plates=Object.fromEntries(Object.keys(cfg.LOOT.PLATES).map(t=>[t,1]));
  }
  return s;
}
(async()=>{
  let tests=0,early=0;
  for(const [ch,completed] of [[81,false],[92,false],[100,false],[101,false],[101,true]]){
    const s=setup(ch,completed),snap=PCP.slim(s);
    assert(U.unlocked());assert(A.Mega.open());assert(U.gemPool()[4].length>0);
    assert.equal(G.regionDone('kalos'),ch>100);
    assert.equal(Boolean(PCP.stoneCheck(null,'',snap).block),ch<=100);
    assert.equal(U.arceusOut(),snap.under.plateOpen);
    if(completed)assert.equal(snap.under.plateRemaining252,0);
    for(const start of Array.from(U.starts())){
      const actual=await U.simulate(s.mons,U.themeOf('ancient'),start,0);
      const r=U.lootSum({res:actual},actual.floors);
      if(ch<=100)early+=r.geodes[4];
      assert(actual.loot.slice(0,start-1).every(a=>!a.length));
      const view=PCP.ugPreview(snap,start,actual.floors);
      assert.deepEqual(view?.geo,Array.from(r.geodes),'geodes before/after league, '+ch+'/'+start);
      assert.equal(view.totals252.money,r.money);
      assert.equal(view.totals252.shards,r.shards);
      assert.equal(view.totals252.plate,r.plates.length);
      tests++;
    }
    assert.equal(PCP.ugGoal({...snap,ugGoal:'mega'}),'mega');
  }
  assert(early>0);
  const s=setup(92);
  for(const m of s.mons){m.level=1;m.rank=0}
  const failed=await U.simulate(s.mons,U.themeOf('ancient'),150,0);
  assert.equal(failed.floors,149);
  assert(failed.end>0&&failed.loot.every(a=>a.length===0));
  console.log('PASS 0.6.351',tests,'official trips,',early,'supreme geodes before clearing Kalos, empty plates and first-floor wipe');
})().catch(e=>{console.error(e);process.exitCode=1});
