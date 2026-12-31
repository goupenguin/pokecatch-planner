'use strict';
// Only synthetic snapshots and the real planner. Never read or update game storage.
const assert=require('node:assert/strict');
global.self=global.window=global;
for(const f of ['combat-core569','core','calc','raid417','boss-calc584'])require('../chrome/'+f);
const D=Object.fromEntries('species boss ug rewards xp live taste evo bloc moves guides mega wbstats'.split(' ').map(k=>[k,require('../chrome/data/'+k+'.json')]));
const C=PCC,P=PCP,B=PCBossCalc584;
C.setData(D);
const mons=[248,473,461,464,471,131].map((i,k)=>({u:'own'+k,i,l:100,r:5,s:0,w:'box'}));
const team=mons.map(m=>m.u),day=P.ugDate(),uid='f:fixture:loan',key=P.inputHash(uid);
const card={uid,key:'live:'+key,i:6,l:100,r:5,s:1,sb:18,tier:4,bonus:15};
const guest={...card,u:'lend440-'+key,borrowed:true,statMult:1},loanTeam=mons.slice(0,5).concat(guest);
const ids=team.slice(0,5).concat(uid),fl={day,used:{},counts:{},copies:{[key]:{i:6,l:100,r:5,s:1,sb:18}}};
const world={n:5,stage:'capture',second:true,caught:true,ready:true,types:['fire','water','grass'],captureEnd:Date.now()+864e5};
const base={seed:{id:'synthetic-774',since:1},client640:true,mons,team,world736:world,zoneCopies507:fl,
  under:{day,slots:[],used:{},sent:0},eventTeams:{},story:{chapter:101,unlocked:101,badges:[]},
  dexCaught:[145,386,493],dexShiny:[],elite:{145:{t:4},493:{t:4,ed:5}}};
const orig=JSON.stringify(base),own=mons.map(m=>({uid:m.u,species:m.i,level:m.l,rank:m.r,shiny:!!m.s}));
const slots=own.slice(0,5).concat({...card,uid:card.key,species:card.i,level:100,rank:5,shiny:true,borrowed:true});
const name=id=>D.species.sp[id]?.n||String(id);
const opts=(snap,bid,mode,slots)=>({snap,bid,mode,slots,C,D,samples:64,trialSeed:774,sh:C.shinyCtx(snap),
  entry:B.listBosses(D,C,snap,name).find(e=>e.bid===bid)});
const offers=(s,target,selected=[],row=card)=>P.lendOffers472(s,target,fl,[row],selected,D.species.sp,day);
const modes=['normal','elite1','elite2','elite3','elite4','elite5','chroma'];
const denied=(snap,id,mode,why)=>{
  const args=opts(snap,id,mode,slots);
  let runs=0;
  const trials=C.bossTrials661;
  C.bossTrials661=(...a)=>{runs++;return trials(...a)};
  try{
    const sim=B.simulateTeam({...args,panel739:true});
    assert.equal(sim.ok,false,id+' '+mode+' must reject the borrowed slot');
    assert.match(sim.err,why);assert.equal(sim.win,undefined);assert.equal(sim.trial,undefined);
    const rank=B.rankLoans({...args,slots:own,offers:[card]});
    assert.deepEqual(rank.ranked,[]);assert.equal(rank.stats.screened,0);assert.equal(rank.stats.verified,0);
    assert.equal(runs,0);
  }finally{C.bossTrials661=trials}
  const tier=mode==='chroma'?5:+mode.slice(5)||0;
  C.setTiers(snap);C.setBattleMode(id,tier,mode==='chroma');
  for(const m of [guest,{...mons[5],lent:true},{...mons[5],u:uid},{...mons[5],u:guest.u}]){
    const r=C.bossWin(id,loanTeam.slice(0,5).concat(m),args.sh,64);
    assert.equal(r.invalid,true);assert.equal(r.trial,undefined);
  }
  const pick=C.friends472(id,mons,[guest],args.sh,tier?C.BOSSRULE.elite:C.BOSSRULE.legend,team);
  assert(!pick||!pick.eligible&&!pick.borrowed&&!pick.team.includes(guest.u));
  const plan=C.bossTeam(id,loanTeam,args.sh,6,[],C.BOSSRULE.legend);
  assert(!plan?.team.some(x=>x.m.borrowed));
};
for(const mode of modes){
  denied(base,493,mode,/世界首领.*借宠/);
  assert.equal(B.simulateTeam(opts(base,493,mode,own)).ok,true,'own '+mode);
}
for(const modern of [true,false]){
  const s={...base,client640:modern},sh=C.shinyCtx(s);
  C.setTiers(s);
  assert.equal(B.listBosses(D,C,s,name).some(e=>e.bid===493),modern);
  assert.equal(B.simulateTeam(opts(s,493,'normal',slots)).ok,false);
  assert.equal(B.simulateTeam(opts(s,493,'normal',own)).ok,modern);
  assert.equal(PCMega417.friends472(s,493,mons.slice(0,2),[guest]),null);
  for(const id of [493,...Array.from({length:17},(_,j)=>49301+j)]){
    const zone='zone:'+id,saved={...s,eventTeams:{[zone]:ids},cur:{zone:String(id),foe:String(id)},zoneRoad:ids};
    assert.deepEqual(offers(s,zone),[]);
    assert.deepEqual(offers(saved,zone,ids,{...card,selected:true}),[]);
    assert.deepEqual(C.zoneTeam164(saved),[]);
    assert.equal(C.bossWin(id,loanTeam,sh,64).invalid,true);
  }
  for(const phase of [{stage:'shield'},{stage:'capture',two:true,type:'fire'}]){
    const pool=[guest,{...mons[0],lent:true,u:'lent'},...mons];
    const result=C.worldShield736({...s,mons:pool,world736:{...world,...phase,left:1}},D.wbstats);
    assert(result.runs.length);
    assert(result.runs.every(r=>r.team.every(x=>team.includes(x.m.u))));
    assert.equal(result.estimate(loanTeam).invalid,true);
  }
  const replay={...s,elite:{145:{r:{t:5},t:1},386:{t:5},71501:{t:5}}};
  denied(replay,145,'elite5',/精英.*借宠/);
  denied(replay,38601,'elite5',/精英.*借宠/);
  const active={...s,cur:{zone:'145',foe:'145',elite:5,again:true},zoneRoad:ids,eventTeams:{'zone:145':ids}};
  assert.deepEqual(offers(active,'zone:145',ids,{...card,selected:true}),[]);
  assert.deepEqual(C.zoneTeam164(active),[]);
  assert.deepEqual(C.zoneTeam164({...replay,eventTeams:active.eventTeams},ids,145,5,false),[]);
  assert.equal(C.zoneTeam164({...replay,eventTeams:active.eventTeams},ids,145,5,true).length,6);
  assert.equal(C.zoneTeam164({...active,cur:{...active.cur,again:false}}).length,6);
  assert.equal(C.zoneTeam164({...active,elite:replay.elite,cur:{...active.cur,again:false,chroma:1}}).length,6);
  assert.equal(offers(s,'zone:145').length,1);
  assert.equal(offers(s,'under:0').length,1);
  assert.equal(offers(s,'league:kanto').length,1);
  assert.equal(offers(s,'raid:kanto')[0].statMult,1.15);
  for(const [snap,id,mode] of [[s,145,'elite5'],[replay,145,'chroma'],[replay,145,'normal'],[replay,145,'elite4'],[replay,71501,'elite5']]){
    const args=opts(snap,id,mode,slots);
    assert.equal(B.simulateTeam(args).ok,true,id+' '+mode+' still permits a loan');
    assert.equal(B.rankLoans({...args,slots:own,offers:[card]}).ranked.length,1);
  }
  for(const i of [493,49301,49317]){
    const others=[{...slots[0],species:i},...slots.slice(1)];
    assert.equal(B.simulateTeam(opts(s,145,'normal',others)).ok,true,'owned form vs different boss');
  }
}
const sh=C.shinyCtx(base);
C.setTiers(base);
const warm={team:loanTeam.map(m=>({m}))};
const plan=C.bossPlan(493,mons.concat(guest),sh,6,C.BOSSRULE.elite,warm,true,loanTeam);
assert(plan?.team.length===6&&!plan.team.concat(plan.cand).some(C.bossGuest774),'pre-selected guest does not survive automatic planning');
for(const stale of [{lent:true},{borrowed:false,uid:uid},{borrowed:false,uid:'live:old'}]){
  const invalid=own.slice(0,5).concat({...own[5],...stale});
  assert.equal(B.simulateTeam(opts(base,493,'normal',invalid)).ok,false);
}
assert.throws(()=>C.skillAudit({bid:493,client640:true,world736:world,team:loanTeam,mode:{tier:5,chroma:true}}),/世界首领.*借宠/);
assert.equal(JSON.stringify(base),orig);
async function worker(){
  global.importScripts=(...files)=>files.forEach(f=>require('../chrome/'+f));
  global.fetch=async file=>({ok:true,json:async()=>require('../chrome/'+file)});
  require('../chrome/worker.js');
  const retained=loanTeam.map(m=>m.u);
  for(const bid of [493,145])for(const current of [team,retained]){
    let reply;
    global.postMessage=r=>{if(r.reqId582===774)reply=r};
    const snap={...base,elite:{145:{t:5},493:{ed:5,t:4}}};
    await global.onmessage({data:{t:'friends472',kind:'boss',reqId582:774,base:'data/',snap,bid,
      rule:C.BOSSRULE.elite,mode575:{tier:5,chroma:false},current,team,offers:[guest],tempo647:true}});
    assert(reply);
    if(current===team){
      assert.equal(reply.result?.eligible,0,reply.error);
      assert.deepEqual(reply.result.team,team);
    }else assert(reply.error||!reply.result?.team?.includes(guest.u),'no legal win rate for a residual loan');
  }
  console.log('PASS ARC774 world phases, 18 target forms, both clients, replay, first clear, chroma, saved loans and worker');
}
worker().catch(e=>{console.error(e);process.exitCode=1});
