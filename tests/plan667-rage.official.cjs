'use strict';
// 0.6.351 real first rage events. Only weekly availability is supplied in the VM.
const assert=require('node:assert/strict'),fs=require('node:fs');
const file=process.argv[2];
if(!file){console.log('SKIP PLAN667 optional 0.6.351 game bundle');process.exit(0)}
assert.equal(require('node:crypto').createHash('sha256').update(fs.readFileSync(file)).digest('hex'),
  'a01ad7ce1a7f443b350689f72798802ebdee72b76c618d8e12c45731b1923ee4');
global.self=global.window=global;
for(const f of ['combat-core569','core','calc','boss-calc584'])require('../chrome/'+f+'.js');
const D=Object.fromEntries('species boss ug rewards xp live taste evo bloc moves guides mega'.split(' ').map(k=>[k,require('../chrome/data/'+k+'.json')]));
const C=PCC,BC=PCBossCalc584;C.setData(D);
const A=require('../scripts/audit-official569.cjs').loadOfficialBundle(file,{timeout:f=>setTimeout(f,0)}).win;
const G=A.Game,regions=A.STORY.REGIONS.filter(r=>r.key&&r.dex&&!r.follows);
assert.equal(A.CONFIG.LEGEND_ZONE.RAGE_TEAM,true);
assert.equal(A.CONFIG.TEAM_SIZE,6);
assert.equal(A.CONFIG.ACTION_MS/A.CONFIG.SPEED_PACE[4],1120);
(async()=>{
  let count=0;
  for(const id of [150,...PCP.megaIds417])for(const mode of id===150?[0]:[7,6])for(const size of [4,5,6]){
    const s=G.reset(),label=id+' mode='+mode+' size='+size;
    for(const r of regions)r.open=true;
    Object.assign(s,{trainer:{...s.trainer,id:1,since:2},
      adv:{...s.adv,unlocked:101,chapter:101,badges:[],nodes:[{type:'wild'}],node:0,gifts:{}},
      travel:{to:regions.map(r=>r.key)},under:{slots:[],n:0},mega:{g:{},s:{}}});
    s.mons=[248,473,461,464,471,131].map((id,i)=>({id,uid:i+1,level:100,rank:5,shiny:true,xp:0}));
    s.team=s.mons.map(m=>m.uid);
    s.elite={[id]:{t:mode===6?5:0,mc:{caught:mode===6}}};
    A.MegaRaid.open=k=>id===k;
    A.MegaRaid.gone=k=>k!==id;
    const active=s.team.slice(0,size);
    s.eventTeams={['zone:'+id]:active.slice()};
    const snap=PCP.slim(s),entry=BC.listBosses(D,C,snap,String).find(x=>x.bid===id);
    const slots=s.mons.slice(0,size).map(m=>({uid:String(m.uid),species:m.id,level:m.level,rank:m.rank,shiny:m.shiny}));
    assert.equal(A.Adventure.startZone(id,mode),true,label);
    assert.deepEqual(Array.from(G.activeTeam()),active,label);
    // Ordinary Mewtwo has four approach encounters. Exercise its boss node directly.
    if(id===150)s.adv.node=s.adv.nodes.findIndex(n=>n.type==='static'&&n.id===id);
    let atEntry=null;
    for(let i=0;i<50;i++){
      const events=A.Adventure.step();
      if(atEntry===null&&s.adv.battle)atEntry=s.adv.battle.allies.length;
      if(s.adv.battle?.enemies[0].rage>0)break;
      if(!events.length)await new Promise(resolve=>setTimeout(resolve,100));
    }
    const b=s.adv.battle;
    assert.equal(b?.kind,'static',label);
    assert.equal(b.enemies[0].id,id,label);
    assert.equal(atEntry,size,label);
    assert.equal(b.brought,size,label);
    assert.equal(b.enemies[0].rageMax,8,label);
    assert.equal(b.enemies[0].rage,6/size,label);
    const trial=BC.simulateTeam({bid:id,entry,mode:mode===6?'chroma':'normal',slots,snap,C,D,samples:64});
    assert.equal(trial.hp,b.enemies[0].maxHp||b.enemies[0].hpMax||G.maxHp(b.enemies[0]),label);
    count++;
  }
  assert.equal(count,51);
  console.log('PASS PLAN667',count,'official 0.6.351 battles, brought, HP, rage 1.5/1.2/1 and 1120ms per action at 4x');
})().catch(e=>{console.error(e);process.exitCode=1});
