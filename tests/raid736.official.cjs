'use strict';
// Unmodified public game logic, disposable offline state. The local VM exposes
// the existing planner config function to inspect full precision before sampling.
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),vm=require('node:vm');
const {client}=require('./client673.cjs');
const {loadOfficialBundle,legendaryZoneRules}=require('../scripts/audit-official569.cjs');
const read=name=>fs.readFileSync(path.join(__dirname,'../chrome',name+'.js'),'utf8');
const source=read('calc'),ctx={performance};ctx.window=ctx.self=ctx;
for(const k of ['combat-core569','core'])vm.runInNewContext(read(k),ctx);
vm.runInNewContext(source.replace('function bossModeCfg(', 'C.cfg736=bossModeCfg;function bossModeCfg('),ctx);
const C=ctx.PCC;
const data=Object.fromEntries('species boss ug rewards xp live taste evo bloc moves guides mega'.split(' ').map(k=>[k,require('../chrome/data/'+k+'.json')]));
C.setData(data);
const team=[248,473,461,464,471,131].map((i,j)=>({i,u:'test'+j,l:100,r:5,s:1,w:'box'}));
const snap={client640:true,mons:team,team:team.map(m=>m.u),dexCaught:[],dexShiny:[],elite:{},seed:{since:1,id:'fixture736'}};
const sh=C.shinyCtx(snap);
const cfg=id=>C.cfg736(id,C.bossIdx(id),team,null,sh);
const file=process.argv[2]||path.join(process.env.PCP_DIST633||'dist','public-0640-app.js');
const build=client(file);
assert.equal(build.id,'0640');
const A=loadOfficialBundle(file).win,{Game:G,LegendZones:L,WorldBoss:W}=A;
assert.equal(A.CONFIG.VERSION,build.version);
snap.client641=!!build.rules641;
G.reset();G.S.adv={unlocked:101,chapter:101,badges:[]};
const checks=legendaryZoneRules(A,source);
assert.deepEqual(Object.entries(checks).filter(([,ok])=>!ok),[]);
assert.equal(Object.keys(checks).length,624);
const old={...snap,client640:false};
let n=0,away=0,trios=0;
const zoneMap=new Map();
for(const z of [...L.ZONES,...L.MEGA_ZONES,...L.ROAM_ZONES,L.get(493)])for(const id of [z.id,...z.forms||[]])zoneMap.set(id,z);
C.setTiers(null,undefined,snap);
assert.equal(C.is640(),true);
function verify(id,i,z,chapter){
  const chroma=i===6,tier=Math.min(i,5),roam=!!(z.roam&&!tier),label=id+'/'+i;
  if(!chapter)assert(C.setBattleMode(id,tier,chroma),label);
  const row=cfg(id),knobs=chapter?A.MegaChapters.knobs(z.key):roam?{hp:A.CONFIG.LEGEND_ZONE.ROAM_HP,power:A.CONFIG.LEGEND_ZONE.ROAM_POWER}:
    tier?L.eliteKnobs(z.id,id,tier,chroma):L.knobs(z.id,id);
  assert.deepEqual([row.hpP,row.pwr],[knobs.hp,knobs.power],label+' multipliers');
  const shiny=!!(chroma||chapter&&z.shiny);
  assert.equal(row.bShiny,shiny,label+' shiny');
  G.S.adv.zone=chapter?{mch:z.key,id:9000000+id}:roam?null:{id:z.id,elite:tier};
  if(!roam){
    assert.equal(row.night,A.WEATHER.nightHere(z),label+' time of day');
    assert.equal(row.weather,(chapter?z.when:z.weather)||null,label+' weather');
    if(z.weatherDamage)assert.equal(JSON.stringify(row.wx),JSON.stringify(z.weatherDamage),label+' weather damage');
  }else{
    for(const night of [true,false])assert.equal(C.cfg736(id,C.bossIdx(id),team,null,{...sh,night}).night,night,label+' clock');
  }
  const foe={id,uid:'fixture-foe',foe:true,level:100,rank:tier,shiny,hpMult:(1+A.CONFIG.ENEMY_HP_PER_ALLY*(A.CONFIG.TEAM_SIZE-1))*knobs.hp};
  if(chroma)foe.sb=A.CONFIG.ELITE.CHROMA.STAT*100;
  assert.equal(row.bMaxHp,G.maxHp(foe),label+' hp');
  if(id===716)assert.equal(row.burstKey,'geomancy');
  if(i===0||chroma){
    const pair=C.awayKnobs736(z.id,id,chroma,true);
    if(z.mega||z.wb||chapter||roam)assert.equal(pair,null,label+' disallow replay');
    else{assert.deepEqual(Array.from(pair),[knobs.hp,knobs.power],label+' replay');away++}
  }
  n++;
}
for(const [id,z] of zoneMap)for(let i=0;i<=6;i++){
  if(z.noElite&&i!==0&&!(i===6&&z.chromaOf))continue;
  verify(id,i,z,false);
}
for(const z of A.MegaChapters.RAIDS)verify(z.mega,0,z,true);
assert.equal(n,522);
const trio=W.trio,hp=W.trioHp;
try{
  for(const types of [['fire','water','grass'],['water',null,'ghost'],['ice','fairy','steel']])for(const hpx of [undefined,[2.2,3.4],[2.2,3.4,1.5,1.6]]){
    const world736={types,hpx,second:true,n:6};
    W.trio=()=>trio({second:world736});W.trioHp=()=>hp({second:world736});
    C.setTiers({...snap,world736});
    for(let i=1;i<=6;i++){
      const t=Math.min(i,5),ch=i===6;
      C.setBattleMode(493,t,ch);
      const expected=L.eliteKnobs(493,493,t,ch);
      const p=C.zoneInfo(493);
      assert.deepEqual([p.hp,p.pwr],[expected.hp,expected.power]);
      trios++;
    }
  }
}finally{W.trio=trio;W.trioHp=hp}
const typed={...snap,dexCaught:[493],elite:{49301:{t:4}},world736:{second:true,type:'fire'}};
C.setTiers(typed);
assert.equal(C.zoneInfo(493).tier,5);
assert.equal(C.zoneInfo(493).pwr,L.eliteKnobs(493,49301,5,false).power);
const state={...snap,dexCaught:[493],elite:{493:{t:4,ed:5}},world736:{second:true,types:['ice','psychic','steel'],n:6}};
C.setTiers(state);assert.equal(C.zoneInfo(493).tier,1);
C.setTiers({...state,world736:{...state.world736,n:5}});assert.equal(C.zoneInfo(493).tier,5);
for(const s of [old,snap,old,snap]){
  C.ensureTiers(s);
  assert.equal(C.is640(),s.client640);
  assert.equal(cfg(716).burstKey,s.client640?'geomancy':'moonblast');
  assert.equal(cfg(150).hpP,s.client640?4.607:5.29);
  assert.equal(cfg(493).pwr,s.client640?.48:.8);
  assert.equal(C.awayKnobs736(150,150,false,!s.client640)[0],s.client640?5.29:4.607);
}
console.log('PASS RAID736',JSON.stringify({checks:Object.keys(checks).length,hp:n,away,trios}));
