'use strict';
// Observe the opening counters and natural losses. No HP or rage edits.
const assert=require('node:assert/strict'),fs=require('node:fs');
const file=process.argv[2];
if(!file){console.log('SKIP PLAN667 optional local game bundle');process.exit(0)}
const official673=require('./client673.cjs').client(file);
console.log('PLAN667 official client',official673.version);
global.self=global.window=global;
for(const f of ['combat-core569','core','calc','boss-calc584'])require('../chrome/'+f+'.js');
const D=Object.fromEntries('species boss ug rewards xp live taste evo bloc moves guides mega'.split(' ').map(k=>[k,require('../chrome/data/'+k+'.json')]));
const C=PCC,BC=PCBossCalc584;C.setData(D);
let state=667;
const random=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);
const A=require('../scripts/audit-official569.cjs').loadOfficialBundle(file,{timeout:f=>setTimeout(f,0),random}).win;
const G=A.Game,regions=A.STORY.REGIONS.filter(r=>r.key&&r.dex&&!r.follows);
assert.equal(A.CONFIG.LEGEND_ZONE.RAGE_TEAM,true);
assert.equal(A.CONFIG.TEAM_SIZE,6);
assert.equal(A.CONFIG.ACTION_MS/A.CONFIG.SPEED_PACE[4],1120);
(async()=>{
  let count=0;
  const survivors=new Set();let bursts=0,observed=0;
  for(const id of [150,...PCP.megaIds417])for(const mode of id===150?[0]:[7,6])for(const size of [4,5,6]){
    state=id*100+mode*10+size;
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
    const snap={...PCP.slim(s),legacyBoss677:!official673.liveRage,client640:official673.id==='0640'},entry=BC.listBosses(D,C,snap,String).find(x=>x.bid===id);
    const slots=s.mons.slice(0,size).map(m=>({uid:String(m.uid),species:m.id,level:m.level,rank:m.rank,shiny:m.shiny}));
    assert.equal(A.Adventure.startZone(id,mode),true,label);
    assert.deepEqual(Array.from(G.activeTeam()),active,label);
    // Ordinary Mewtwo has four approach encounters. Exercise its boss node directly.
    if(id===150)s.adv.node=s.adv.nodes.findIndex(n=>n.type==='static'&&n.id===id);
    let atEntry=null,atCounter=null;
    for(let i=0;i<100;i++){
      const events=A.Adventure.step();
      if(atEntry===null&&s.adv.battle){
        const battle=s.adv.battle,enemy=battle.enemies[0];
        atEntry=battle.allies.length;
        let value=enemy.rage;
        assert(!value,label+' first event precedes counter');
        Object.defineProperty(enemy,'rage',{enumerable:true,configurable:true,get(){return value},set(v){
          if(v>0&&atCounter===null)atCounter=battle.allies.map(u=>G.getMon(u)).filter(m=>m&&G.curHp(m)>0&&G.activeTeam().includes(m.uid)).length;
          value=v;
        }});
      }
      if(s.adv.battle?.enemies[0].rage>0)break;
      if(!events.length)await new Promise(resolve=>setTimeout(resolve,10));
    }
    const b=s.adv.battle;
    assert.equal(b?.kind,'static',label);
    assert.equal(b.enemies[0].id,id,label);
    assert.equal(atEntry,size,label);
    if(official673.liveRage)assert.equal(b.brought,undefined,label);
    else assert.equal(b.brought,size,label);
    assert.equal(b.enemies[0].rageMax,8,label);
    assert(atCounter>=1&&atCounter<=size,label+' active team');
    assert.equal(b.enemies[0].rage,6/(official673.liveRage?atCounter:size),label);
    const trial=BC.simulateTeam({bid:id,entry,mode:mode===6?'chroma':'normal',slots,snap,C,D,samples:64});
    assert.equal(trial.hp,b.enemies[0].maxHp||b.enemies[0].hpMax||G.maxHp(b.enemies[0]),label);
    count++;
    if(id===150&&size===6){
      // A second team has different levels so members faint at different
      // times. Reload the encounter before it starts, never change battle HP.
      state=677;
      const q=G.reset();
      Object.assign(q,{trainer:{...q.trainer,id:1,since:2},
        adv:{...q.adv,unlocked:101,chapter:101,badges:[],nodes:[{type:'wild'}],node:0,gifts:{}},
        travel:{to:regions.map(r=>r.key)},under:{slots:[],n:0},mega:{g:{},s:{}}});
      q.mons=[248,473,461,464,471,131].map((id,i)=>({id,uid:i+1,level:[100,90,80,60,50,40][i],rank:[5,3,2,2,1,1][i],shiny:true,xp:0}));
      q.team=q.mons.map(m=>m.uid);
      q.elite={[id]:{t:0}};q.eventTeams={['zone:'+id]:q.team.slice()};
      assert(A.Adventure.startZone(id,0));
      q.adv.node=q.adv.nodes.findIndex(n=>n.type==='static'&&n.id===id);
      let battle;
      for(let i=0;i<320;i++){
        const events=A.Adventure.step();
        if(!events.length)await new Promise(r=>setTimeout(r,10));
        if(!battle&&q.adv.battle){
          battle=q.adv.battle;
          assert.equal(battle.allies.length,6);
          const boss=battle.enemies[0];
          let previous=boss.rage;
          Object.defineProperty(boss,'rage',{enumerable:true,configurable:true,get(){return previous},set(v){
            const live=battle.allies.map(u=>G.getMon(u)).filter(m=>m&&G.curHp(m)>0&&G.activeTeam().includes(m.uid)).length;
            if(v>0){
              const n=official673.liveRage?Math.max(1,Math.min(6,live)):6;
              assert.equal(v,Math.min(8,previous+6/n),label+' survivors='+live);
              observed++;survivors.add(live);
            }else{assert(previous>=8-1e-9);bursts++}
            previous=v;
          }});
        }
        if(battle&&battle!==q.adv.battle)break;
      }
    }
  }
  assert(observed>=8&&bursts>=1&&survivors.size>=3&&Math.min(...survivors)<=3,'expected multiple natural losses and full rage');
  console.log('PASS PLAN677',official673.version,observed,'counterattacks after natural losses, observed team sizes',Array.from(survivors).join(','),'resets',bursts);
  assert.equal(count,51);
  console.log('PASS PLAN667',count,'official',official673.version,'battles, entry count, HP, first counter and 1120ms per action at 4x');
})().catch(e=>{console.error(e);process.exitCode=1});
