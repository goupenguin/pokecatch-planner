'use strict';
// Two consecutive game clients in a single planner process. All saves are synthetic.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
global.window=global.self=global;
for(const k of ['combat-core569','core','calc','compute','idle416','raid417'])require('../chrome/'+k+'.js');
const D=Object.fromEntries('species boss ug rewards xp live taste evo bloc moves guides mega'.split(' ').map(k=>[k,require('../chrome/data/'+k+'.json')]));
const C=PCC,J=PCJ;C.setData(D);J.setData(D);
const source=fs.readFileSync(require.resolve('../chrome/calc.js'),'utf8');
const table=JSON.parse(source.match(/const LZT=(.+?);/)[1]);
const mons=[248,473,461,464,471,131].map((i,j)=>({u:'p'+j,i,l:100,r:5,s:1,w:'box',x:0}));
const s={mons,team:mons.map(m=>m.u),dexCaught:[],dexShiny:[],seed:{id:'test677',since:1},elite:{},eventTeams:{},story:{unlocked:101,chapter:101,badges:[]},under:{slots:[]}};
const old={...s,legacyBoss677:true},raid=PCP.megaIds417[0],job={k:'boss',bid:150,size:6,noUps:1,splitAlt:true,rule:C.BOSSRULE.plain};
const key=(j,x)=>J.keyOf(j,x,C.shinyCtx(x),'677');
assert.notEqual(C.bossModel677(old),C.bossModel677(s));
for(const j of [job,{...job,k:'bossAlt'},{...job,k:'bossUps'},{k:'bossCur',bid:150,uids:s.team,mode:{elite:0}},{k:'lv',goal:'boss:150'},
 {k:'theo',scope:'boss',bid:150,ids:mons.map(m=>m.i),size:6,rule:C.BOSSRULE.plain}]){
  const tag=J.tagOf(j);
  assert.notEqual(key(j,old),key(j,s),tag+' key');
  for(const x of [s,old]){
    const r=J.run(j,x,'677');
    assert(r&&!r.err&&!r.none,tag+' '+r?.err);
    assert(C.bossMatches(tag,x,r),tag+' current');
    assert(!C.bossMatches(tag,x===s?old:s,r),tag+' wrong version');
    assert(!C.bossMatches(tag,x,{...r,bossModel:12}),tag+' stale');
  }
}
assert.notEqual(PCPIdle416.bossIdleKey579(J.tagOf(job),s,'677'),PCPIdle416.bossIdleKey579(J.tagOf(job),old,'677'));
const mutable={...s},stamp=C.raidStamp440(mutable,raid);
mutable.legacyBoss677=true;
assert.notEqual(C.raidStamp440(mutable,raid),stamp);
const check=(x,mode,expected)=>{
  C.setTiers(x);assert(C.setBattleMode(150,mode,mode===5));
  const team=x.mons.map((m,i)=>({...m,l:100-i*10,r:5-i})),sh=C.shinyCtx(x);
  const raw=C.bossWin(150,team,sh,512);
  const short=C.bossWin(150,team,sh,48);
  if(expected)assert.deepEqual([raw,short],expected);
  return [raw,short];
};
for(const stage of [0,1,5]){
  const earlier=check(old,stage),latest=check(s,stage);
  assert.notDeepEqual(latest,earlier,'identical client outcomes '+stage);
  check(old,stage,earlier);check(s,stage,latest);
}
// Observe the simulator immediately before counters. Recompute survivor counts
// from individual HP, independently of the engine's incremental count.
const trace=source.replace('function bossModeCfg(', 'C.configForTest=bossModeCfg; function bossModeCfg(')
  .replace('bRage+=','const previous677=bRage; bRage+=')
  .replace('if(bRage>8)bRage=8;', 'if(bRage>8)bRage=8; inspect677(aHp,K,previous677,bRage);');
assert.notEqual(trace,source);
const seen=new Set();let legacy,events=0;
const context={PCP,performance,inspect677(hp,k,prev,rage){
  let live=0;
  for(let i=0;i<k;i++)if(hp[i]>0)live++;
  assert.equal(rage,Math.min(8,prev+6/(legacy?k:live)));
  seen.add(live);events++;
}};
vm.runInNewContext(trace,context);
const R=context.PCC;R.setData(D);
for(const x of [s,old]){
  legacy=!!x.legacyBoss677;seen.clear();
  R.setTiers(x);
  const mixed=mons.map((m,i)=>({...m,l:100-i*10,r:5-i}));
  for(const k of [4,5,6])R.bossWin(150,mixed.slice(0,k),R.shinyCtx(x),64);
  assert.deepEqual([...seen].sort(),[1,2,3,4,5,6]);
}
console.log('PASS PLAN677 cache isolation for boss, alt, upgrades, current, training, reference, idle, raid and',events,'counterattacks');
for(const file of process.argv.slice(2)){
  const client=require('./client673.cjs').client(file);
  const A=require('../scripts/audit-official569.cjs').loadOfficialBundle(file).win;
  const x=client.liveRage?s:old; C.setTiers(x);R.setTiers(x);
  let normal=0,elite=0,chapter=0;
  const compare=(target,cfg,what)=>{
    assert(Math.abs(target.hp-cfg.hp)<1e-8,what+' HP');
    assert(Math.abs(target.pwr-cfg.power)<1e-8,what+' power '+target.pwr+' / '+cfg.power);
  };
  for(const [id,v] of Object.entries(table)){
    const bid=Number(id);
    if(v.mc){
      const cfg=R.configForTest(bid,R.bossIdx(bid),mons,null,R.shinyCtx(x));
      compare({hp:cfg.hpP,pwr:cfg.pwr},A.MegaChapters.RAIDS.find(r=>r.mega===bid),id);
      assert.equal(cfg.bYn,cfg.bShiny?1.10:1);
      chapter++;continue;
    }
    const base=A.LegendZones.knobs(v.z,bid);
    assert.deepEqual(v.n,[base.hp,base.power]);normal++;
    if(v.ne||v.wb)continue;
    for(let i=1;i<=6;i++){
      const ch=i===6,tier=ch?5:i;
      assert(C.setBattleMode(bid,tier,ch),id);
      compare(C.zoneInfo(bid),A.LegendZones.eliteKnobs(v.z,bid,tier,ch),id+' '+i);elite++;
    }
  }
  assert.deepEqual([normal,elite,chapter],[76,426,10]);
  assert.equal(A.CONFIG.ELITE.CHROMA.STAT,client.liveRage ? .15 : undefined);
  console.log('PASS PLAN677',client.version,normal,'base',elite,'elite and chroma',chapter,'chapter battles');
}
