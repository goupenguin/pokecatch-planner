'use strict';
// Offline public client, synthetic trainer only. The game chooses the zone side.
const fs=require('node:fs'),assert=require('node:assert/strict');
const file=process.argv[2];
if(!file){console.log('SKIP PLAN670 optional 0.6.351 game bundle');process.exit(0)}
assert.equal(require('node:crypto').createHash('sha256').update(fs.readFileSync(file)).digest('hex'),
  'a01ad7ce1a7f443b350689f72798802ebdee72b76c618d8e12c45731b1923ee4');
global.self=global.window=global;
for(const f of ['combat-core569','core','calc','boss-calc584'])require('../chrome/'+f+'.js');
const D=Object.fromEntries('species boss ug rewards xp live taste evo bloc moves guides mega'.split(' ').map(k=>[k,require('../chrome/data/'+k+'.json')]));
const C=PCC,BC=PCBossCalc584;
C.setData(D);
const A=require('../scripts/audit-official569.cjs').loadOfficialBundle(file,{timeout:f=>setTimeout(f,0)}).win;
const G=A.Game;
const ids=[248,473,461,464,471,131];
const mons=ids.map((id,i)=>({id,uid:'m'+i,level:100,xp:0,rank:5,shiny:true}));
const entries=BC.listBosses(D,C,{mons:[]},String);
assert.equal(entries.length,85);
const regions=['kanto','johto','hoenn','sinnoh','unova','kalos'];
let n=0;
for(const to of [...regions,null])for(const side of to?['to','from']:['from']){
  const s=G.reset();
  s.link=to?{side,to}:null;
  s.eventTeams={};
  const slots=[undefined,'kanto2',to,'kalos','hoenn','unova'];
  s.mons=mons.map((m,i)=>({...m,reg:slots[i]}));
  const snap=PCP.slim(s);
  for(const e of entries){
    const key=C.bossPresetKey646(e.bid),z=+key.slice(5);
    assert.equal(C.bossRegion670(e.bid),A.LegendZones.get(z).region);
    const order=s.mons.map(m=>m.uid);
    s.eventTeams[key]=order.slice();
    const expected=Array.from(G.zoneTeam(z));
    const label=[e.bid,to,side].join('/');
    assert.deepEqual(C.bossRoster670(snap,e.bid).pool.map(m=>m.u),expected,label);
    assert.deepEqual(C.zoneTeam164(snap,order,e.bid,1).map(m=>m.u),expected,label);
    n++;
  }
}
A.location.hostname='localhost'; // built-in offline day selection
for(const id of PCP.megaIds417){
  const s=G.reset();
  for(const r of A.STORY.REGIONS)if(r.key&&r.dex&&!r.follows)r.open=true;
  Object.assign(s,{trainer:{...s.trainer,id:1,since:2},
    adv:{...s.adv,unlocked:101,chapter:101,badges:[],nodes:[{type:'wild'}],node:0,gifts:{}},
    travel:{to:regions},under:{slots:[],n:0},mega:{g:{},s:{}},mons:structuredClone(mons),
    elite:{[id]:{t:0,mc:{caught:false}}}});
  const team=mons.map(m=>m.uid);
  s.team=team.slice();s.eventTeams={candy:team.slice(0,3),['zone:'+id]:team.slice()};
  A.CandyRun.state().ignoreLock=true;
  const run=A.CandyRun.newRun();
  assert.deepEqual(Array.from(run.mons,m=>[m.uid,m.src]),team.slice(0,3).map(u=>['c:'+u,u]));
  const snap=PCP.slim(s);
  assert.equal(snap.mons.filter(m=>m.w==='candy').length,3);
  assert.deepEqual(C.zoneTeam164(snap,null,id,1).map(m=>m.u),team);
  A.MegaRaid.open=k=>id===k;
  A.MegaRaid.gone=k=>k!==id;
  assert.equal(A.Adventure.startZone(id,7),true);
  assert.deepEqual(Array.from(G.activeTeam()),team);
  assert.deepEqual(Array.from(A.CandyRun.run().mons,m=>m.src),team.slice(0,3));
}
console.log('PASS PLAN670',n,'zone rosters, 85 regions, 8 Mega encounters with original members during a candy run');
