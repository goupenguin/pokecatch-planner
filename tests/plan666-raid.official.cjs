'use strict';
// Verify real encounters and roster size offline. Only the weekly availability gate is stubbed.
const assert=require('node:assert/strict'),fs=require('node:fs');
const file=process.argv[2];
if(!file){console.log('SKIP PLAN666 optional local game bundle');process.exit(0)}
const official673=require('./client673.cjs').client(file);
console.log('PLAN666 official client',official673.version);
global.self=global.window=global;
for(const f of ['combat-core569','core','calc','boss-calc584'])require('../chrome/'+f+'.js');
const D=Object.fromEntries('species boss ug rewards xp live taste evo bloc moves guides mega'.split(' ').map(k=>[k,require('../chrome/data/'+k+'.json')]));
const C=PCC,BC=PCBossCalc584;
C.setData(D);
const A=require('../scripts/audit-official569.cjs').loadOfficialBundle(file,{timeout:f=>setTimeout(f,0)}).win;
const G=A.Game,regions=A.STORY.REGIONS.filter(r=>r.key&&r.dex&&!r.follows);
const ids=[248,473,461,464,471,131];
let count=0;
const failures=[];
assert.equal(PCP.megaIds417.length,8);
(async()=>{
for(const id of PCP.megaIds417)for(const mode of [7,1,2,3,4,5,6])for(const size of [4,5,6,0])for(const shiny of (mode===7?[true,false]:[true])){
  const s=G.reset(),label=id+' mode='+mode+' size='+size;
  for(const r of regions)r.open=true;
  Object.assign(s,{trainer:{...s.trainer,id:1,since:2},
    adv:{...s.adv,unlocked:101,chapter:101,badges:[],nodes:[{type:'wild'}],node:0,gifts:{}},
    travel:{to:regions.map(r=>r.key)},under:{slots:[],n:0},mega:{g:{},s:{}}});
  s.mons=ids.map((id,i)=>({id,uid:i+1,level:100,rank:5,shiny,xp:0}));
  s.team=s.mons.map(m=>m.uid);
  s.elite={[id]:{t:mode===7?0:mode-1,mc:{caught:mode!==7}}};
  A.MegaRaid.open=k=>id===k;
  A.MegaRaid.gone=k=>k!==id;
  const active=s.team.slice(0,size||6);
  s.eventTeams={['zone:'+id]:size?active.slice():[]};
  const snap={...PCP.slim(s),legacyBoss677:!official673.liveRage,client640:official673.id==='0640'},entry=BC.listBosses(D,C,snap,String).find(x=>x.bid===id);
  const slots=s.mons.slice(0,active.length).map(m=>({uid:String(m.uid),species:m.id,level:m.level,rank:m.rank,shiny:m.shiny}));
  const goal=mode===7?'normal':mode===6?'chroma':'elite'+mode;
  assert.equal(entry.defaultMode,goal,label);
  assert.equal(A.Adventure.startZone(id,mode),true,label);
  assert.deepEqual(Array.from(G.activeTeam()),active,label);
  assert.equal(s.adv.zone.elite,mode===7?1:Math.min(mode,5),label);
  assert.equal(!!s.adv.zone.mcap,mode===7,label);
  assert.equal(!!s.adv.zone.chroma,mode===6,label);
  for(let n=0;n<8&&!s.adv.battle;n++){
    A.Adventure.step();
    if(!s.adv.battle)await new Promise(resolve=>setTimeout(resolve,250));
  }
  const b=s.adv.battle;
  assert.equal(b?.kind,'static',label);
  assert.equal(b.enemies[0].id,id,label);
  assert.equal(b.allies.length,active.length,label);
  const r=BC.simulateTeam({slots,bid:id,entry,snap,C,D,mode:goal,samples:64});
  assert.equal(r.ok,true,label);
  assert.equal(r.teamSize,active.length,label);
  if(r.hp!==b.enemies[0].hp)failures.push([label,b.enemies[0].hp,r.hp]);
  count++;
}
assert.equal(count,256);
console.log('PLAN666',count,'official encounters, HP mismatches:',failures.length,failures.slice(0,3));
assert.equal(failures.length,0);
})().catch(e=>{console.error(e);process.exitCode=1});
