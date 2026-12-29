'use strict';
// Public roster, independent stage and rule expectations across every entry point.
const assert=require('node:assert/strict');
global.self=global;
const path=require('node:path'),fs=require('node:fs');
const root=path.resolve(process.argv[2]||'.','chrome');
for(const f of ['core','calc','compute'])require(path.join(root,f+'.js'));
const data=Object.fromEntries(['species','boss','xp','taste','evo','live','bloc','moves','guides','ug'].map(n=>[n,require(path.join(root,'data',n+'.json'))]));
PCC.validateCombat(data);PCJ.setData(data);
const owned=[250,6,609,59,136,38].map((i,u)=>({i,u:'a'+u,w:'box',l:100,r:5,s:false,b:[]}));
const extra={...owned[0],i:643,u:'extra'},two=[extra,...owned.slice(0,5)];
const tags=bid=>['boss|'+bid+'|6','bossAlt|'+bid+'|6|e','bossUps|'+bid+'|6|e','theo|boss|'+bid+'|6|e','lv|boss:'+bid];
let checks=0;
for(const bid of [64901,64902,64903,64904]){
  const s={seed:{id:7,since:1},dexCaught:[649],dexShiny:[],elite:{649:{t:5,cx:{caught:true}}},mons:owned.slice()};
  const test=stage=>{
    const target=stage==='capture'?1:stage==='normal'?0:null;
    for(const tag of tags(bid))assert.equal(PCC.bossStage(tag,s),bid+':'+stage,tag);
    for(const only of [bid,null]){
      const jobs=PCJ.battleJobs466(s,data.guides,only).boss.filter(j=>j.bid===bid);
      assert.deepEqual(jobs.map(j=>+!!j.elite),target===null?[]:[target]);
      if(jobs.length)assert.equal(jobs[0].rule,target?PCC.BOSSRULE.elite:PCC.BOSSRULE.legend);
    }
    for(const elite of [0,1]){
      const sub=PCJ.battleJobs466(s,data.guides,bid,new Set([bid+'|6|'+elite])).boss;
      assert.equal(sub.length,+(target===elite),'visible schedule '+stage);
    }
    PCC.ensureTiers(s);
    const z=PCC.zoneInfo(bid);
    assert.equal(z.tier,target?5:0);
    assert.equal(z.chroma,!!target);
    if(target){
      assert(Math.abs(z.hp-5.136)<1e-10);assert.equal(z.pwr,1.79358);
      PCC.ensureTiers({...s,legacyBoss677:true});
      assert.equal(PCC.zoneInfo(bid).pwr,2.16);
      PCC.ensureTiers(s);
      assert(PCC.bossWin(bid,two,{bonus:()=>0},10).invalid);
      const before=PCC.bossWin(bid,owned,{bonus:()=>0},128,{trialSeed:7353323});
      assert.equal(before.trial.n,128);
      PCC.setTiers(null);assert(PCC.setBattleMode(bid,5,true));
      const live=PCC.bossWin(bid,owned,{bonus:()=>0},128,{trialSeed:7353323});
      assert.deepEqual(before,live,'picker and actual chroma battle must agree');
      PCC.ensureTiers(s);
    }else if(stage==='normal')assert.equal(PCC.bossWin(bid,two,{bonus:()=>0},10).trial.n,10);
    checks++;
  };
  test('normal');
  s.dexCaught.push(bid);test('normal');
  const mon={...extra,i:bid,borrowed:true};
  s.mons.push(mon);test('normal');
  delete mon.borrowed;test('capture');
  const tag=tags(bid)[1],res={bossStage:bid+':capture',bossModel:PCC.BOSS_MODEL,bossNight:false,bossWeather:null};
  assert(PCC.bossMatches(tag,s,res));
  mon.i=649;test('normal');
  assert(!PCC.bossMatches(tag,s,res));
  mon.i=bid;mon.w='under0';test('capture');
  const filtered=PCC.availableBoss496(s,owned,bid);
  assert.equal(PCC.bossStage(tag,filtered),bid+':capture','busy drive still owned');
  PCC.setTiers(filtered);assert.equal(PCC.zoneInfo(bid).tier,5);
  assert.equal(s.driveOwned496,undefined);
  assert(PCJ.run({k:'boss',bid,size:6,rule:PCC.BOSSRULE.legend},s,'stale').none);
  s.elite[649].cx.caught=false;test('locked');
  s.elite[649].cx.caught=true;s.elite[bid]={cx:{caught:true}};test('done');
  s.mons.pop();test('normal');
}
console.log('PASS drive496',checks,'states, all schedules, restrictions, battle replay and stale results');
