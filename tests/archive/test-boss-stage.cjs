const assert=require('node:assert/strict');
const fs=require('node:fs');
global.self=global;
require('./core');
require('./calc');
require('./compute');
PCJ.setData(Object.fromEntries(['species','ug','boss','xp','taste','evo','live','bloc','moves'].map(name=>[name,require('./data/'+name+'.json')])));
const source=process.argv[2]?PCP.slim(JSON.parse(fs.readFileSync(process.argv[2],'utf8'))):{mons:[],dexShiny:[]};
const batch={},shiny=PCC.shinyCtx(source);
for(const kind of ['boss','bossAlt','bossUps']){
  const job={k:kind,bid:383,size:6,rule:PCC.BOSSRULE.elite,elite:1};
  const key=PCJ.keyOf(job,source,shiny,'batch',null,batch);
  assert.equal(key,PCJ.keyOf(job,source,shiny,'batch'));
  const changed={...source,mons:[...source.mons,{i:25,u:'fixture',l:5,r:0}]};
  assert.notEqual(key,PCJ.keyOf(job,changed,shiny,'batch',null,{}));
}
for(const bid of [382,383,384,144,71501,38601]){
  const mega=bid===71501,zone=bid===38601?386:bid;
  const state=(best,won=false)=>({...source,dexCaught:[zone],elite:{[zone]:{t:best,cx:{caught:won}}}});
  const job={k:'boss',bid,size:6,elite:mega?0:1,rule:mega?PCC.BOSSRULE.mega:PCC.BOSSRULE.elite,noUps:1,splitAlt:1};
  const tag=PCJ.tagOf(job),first=state(0),capture=state(5,true);
  const key=snap=>PCJ.keyOf(job,snap,PCC.shinyCtx(snap),'stage-test');
  const phases=[0,1,2,3,4,5].map(best=>state(best));
  if(!mega)phases.push(capture);
  assert.equal(new Set(phases.map(key)).size,phases.length);
  for(const snap of phases){
    PCC.setTiers(snap);
    const info=PCC.zoneInfo(bid),best=snap.elite[zone].t;
    assert.equal(info.tier,Math.min(5,best+1));
    assert.equal(info.bShiny,best===5);
  }
  for(const related of [tag,tag.replace('boss|','bossAlt|'),tag.replace('boss|','bossUps|'),'theo|'+tag,'lv|boss:'+bid]){
    const legacy={bossModel:2,bossNight:!!first.bossNight,bossWeather:first.bossWeather?.[bid]||null};
    assert(!PCC.bossMatches(related,capture,legacy));
    const current={...legacy,bossModel:PCC.BOSS_MODEL,bossStage:PCC.bossStage(related,first)};
    if(related.startsWith('boss')){
      for(const bossModel of [2,4])assert(!PCC.bossMatches(related,first,{...current,bossModel}));
      assert(!PCC.bossMatches(related,first,{...current,bossNight:!current.bossNight}));
      assert(!PCC.bossMatches(related,first,{...current,bossWeather:'different'}));
    }
    assert(PCC.bossMatches(related,first,current));
    assert(!PCC.bossMatches(related,capture,current));
  }
  if(!source.mons.length||![382,383,384].includes(bid))continue;
  const early=PCJ.run(job,first,'stage-test'),late=PCJ.run(job,capture,'stage-test');
  assert(!PCC.bossMatches(tag,capture,early));
  assert(PCC.bossMatches(tag,capture,late));
  // The same legal team can win both searches, especially with a small box.
  // Compare both at the new stage over the engine's full 2,000 seeds.
  const available=new Map(source.mons.map(m=>[m.u,m]));
  for(const team of [early.team,late.team]){
    assert.equal(team.length,6);
    assert(team.every(u=>available.has(u)));
    assert(PCC.teamLegal(team.map(u=>available.get(u)),job.rule));
  }
  const score=result=>PCC.bossWin(bid,result.team.map(uid=>source.mons.find(mon=>mon.u===uid)),PCC.shinyCtx(capture),2000).win;
  assert(score(late)>=score(early));
  assert.equal(score(late),late.win);
  if(!process.argv.includes('--allow-ties')){
    assert.notDeepEqual([...early.team].sort(),[...late.team].sort());
    assert(score(late)>score(early));
  }
  console.log(bid,score(early),score(late));
}
console.log('PASS: boss stage invalidation');
