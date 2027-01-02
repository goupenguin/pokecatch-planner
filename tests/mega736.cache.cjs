'use strict';
const assert=require('node:assert/strict');
global.self=global.window=global;
for(const f of ['combat-core569','engine-data570','turn-order','core','calc','compute'])require('../chrome/'+f+'.js');
const data=Object.fromEntries('dex species moves bloc wbstats evo boss xp live ug wild taste meta story route rewards whole403 shortlist403 endgame565 special'
  .split(' ').map(k=>[k,require('../chrome/data/'+k+'.json')]));
data.live.routes105=data.route;
const C=PCC,J=PCJ;
C.setData(data);J.setData(data);
const time=Date.parse('2026-12-29T06:00:00Z'),day=PCP.ugDate(time);
Date.now=()=>time;
const raw={
  trainer:{id:'fixture736',since:1700000000},adv:{unlocked:101,chapter:100,badges:{'Maître Kalos':1}},
  megaRaid:{pick:{w:day,id:73831}},
  mons:[382,383,384,493,49301,380,381,150,151,245,149,376,212,130,9].map((id,j)=>({uid:j+1,id,rank:5,level:100})),
  elite:{73831:{mc:{caught:true,tries:252},r:{t:5},cx:{tries:270}}},
  wb:{fight:{n:48,s2:true,type:'fire',types:['fire','water','dragon'],hpx:[1,2,3,4]}},
  under:{day,sent:1,seq:1,extra:2,used:{},slots:[],next:['flooded','ancient','dark']},
  team:[1,2,3,4,5,6],eventTeams:{'zone:73821':[7,8,9],'zone:73831':[1,2,3]}
};
const fixture=modern=>{
  const s=PCP.slim(raw,{client640:modern});
  s.program8=PCP.day8({v:1,day,mega:{week:day,boss:73821}},day);
  return s;
};
const modern=fixture(true),old=fixture(false);
assert.equal(modern.god736.bonus,.02);
assert.deepEqual(modern.world736.types,['fire','water','dragon']);
assert.equal(PCP.raidPriority105(modern,day).active,true);
assert.deepEqual(PCP.raidGuard106(modern,day).held,['1','2','3']);
assert.deepEqual(PCP.raidGuard106(old,day).held,['7','8','9']);
const noPick={...modern,megaPick640:undefined};
assert.deepEqual(PCP.raidGuard106(noPick,day).held,[]);
assert.deepEqual(PCP.raidGuard106({...modern,megaPick640:{w:'2026-12-22',id:73831}},day).held,[]);
const next='2027-01-05',mid='2026-12-31';
const prog=PCP.day8({v:1,day:mid,mega:{week:day,boss:73821},megaNext:{week:next,boss:71501}},mid);
const preview=PCP.megaEvent417(prog,mid,modern);
assert.deepEqual(preview.ids,[71501,71502]);assert.equal(preview.id,null);
assert.deepEqual(PCP.raidGuard106({...modern,program8:prog},mid).held,[]);
assert.equal(PCP.megaEvent417(prog,day,modern),null);

const out=[];
global.Worker=class{postMessage(m){if(m.t==='run')out.push(structuredClone(m))}terminate(){}};
require('../chrome/cache');
function posted(snap,job){
  out.length=0;
  try{
    const run=PCP_CACHE.schedule(snap,null,{game:{version:'probe'}},'probe736',{jobs:[job],force:true});
    assert.equal(run.need,1);
    const msg=out[0];assert(msg?.snap);
    const {snap:s,ver,jobs}=msg;
    assert.equal(jobs[0].key,J.keyOf(job,s,C.shinyCtx(s),ver),'page and worker keys differ for '+job.k+' '+job.bid);
    assert.equal(!!s.client640,!!snap.client640);
    assert.equal(!!s.client641,!!snap.client641);
    assert.deepEqual(s.god736,snap.god736);
    assert.deepEqual(s.world736,J.usesWorld736(job)?snap.world736:undefined);
    assert.equal(s.mons.find(m=>m.i===493).god736,snap.god736?.bonus);
    if(J.usesUgRoster(job)){
      assert.deepEqual(PCP.raidGuard106(s,day).held,PCP.raidGuard106(snap,day).held);
      assert(!Object.hasOwn(s.eventTeams,'zone:0'));
    }
    return jobs[0].key;
  }finally{PCP_CACHE.stop()}
}
for(const job of [{k:'boss',bid:493,size:6,noUps:1,rule:C.BOSSRULE.legend},
  {k:'boss',bid:73831,size:6,noUps:1,rule:C.BOSSRULE.mega},
  {k:'boss',bid:145,size:6,noUps:1,rule:C.BOSSRULE.legend},{k:'ugday',goal:'legend'}]){
  const a=posted(modern,job),b=posted(old,job);
  if(job.k==='boss'){
    const v41=posted({...modern,client641:true},job);
    assert.notEqual(v41,a,'elite damage rules must invalidate the boss result');
  }
  assert.notEqual(a,b);
  assert.equal(posted(modern,job),a);
  const changed=structuredClone(modern);changed.world736.types[0]='fairy';
  assert.equal(posted(changed,job)===a,job.bid!==493);
  const progress=structuredClone(modern);progress.elite[73831].cx.tries++;
  assert.equal(posted(progress,job),a,'a failed ball must not restart the simulation');
  const boosted=structuredClone(modern);boosted.god736.bonus=.03;
  for(const m of boosted.mons)if(m.god736!=null)m.god736=.03;
  assert.notEqual(posted(boosted,job),a,'mastery bonus changes must invalidate');
  if(job.k==='ugday')assert.notEqual(posted(noPick,job),a);
  console.log('PASS cache',job.k,job.bid||job.goal);
}

// The weekly world encounter can change without replacing the box. Exercise
// the page key, actual posted worker payload, job memo and shared boss pass.
const guides=require('../chrome/data/guides.json'),world=structuredClone(modern);
Object.assign(world.world736,{n:4,caught:true,second:true,stage:'capture',stale:false,
  types:['fire','water','dragon'],hpx:[1.2,1.6,1.1,1.3]});
world.elite[493]={ed:4,t:3};
const scheduled=(s,tiers)=>J.battleJobs466(s,guides,493,tiers).boss;
const first={...scheduled(world)[0],noUps:1};
assert.equal(J.tagOf(first),'boss|493|6|e');
assert.deepEqual(J.bossJobs(guides,493).map(j=>J.tagOf(j)),['boss|493|6','boss|493|6|e']);
assert.deepEqual(scheduled(old).map(j=>J.tagOf(j)),['boss|493|6']);
assert.equal(scheduled(world,new Set(['493|6|0'])).length,0);
assert.equal(scheduled(world,new Set(['493|6|1'])).length,1);
const changedWorld=fields=>({...world,world736:{...world.world736,...fields}});
const normal=changedWorld({caught:false}),capture=structuredClone(world),done=structuredClone(world);
capture.elite[493].t=5;done.elite[493].cx={ed:4,caught:true};
assert.deepEqual(scheduled(normal).map(j=>J.tagOf(j)),['boss|493|6']);
assert.equal(scheduled(done).length,0);
assert.equal(C.bossStage(J.tagOf(first),capture),'493:capture');
assert.equal(C.bossStage(J.tagOf(first),changedWorld({n:5})),'493:1');
const live=changedWorld({live:['water','dragon','fire']});
const changed=[live,changedWorld({phase:1}),changedWorld({types:['fire','dragon','water']}),
  changedWorld({hpx:[1.9,1.6,1.1,1.3]}),changedWorld({second:false}),changedWorld({n:5}),normal,capture];
const baselineKey=posted(world,first);
for(const s of changed)assert.notEqual(posted(s,first),baselineKey);
const unchanged={...world,money:10,battles:1,readAt:Date.now()+1000};
assert.equal(posted(unchanged,first),baselineKey);
const unrelated={k:'boss',bid:145,size:6,elite:1,noUps:1,rule:C.BOSSRULE.elite};
assert.equal(posted(world,unrelated),posted(normal,unrelated),'unrelated elite must ignore 493 tier');
const run=(j,s)=>J.run(j,s,'world736');
const r=run(first,world);
assert.equal(r.bossStage,'493:4');assert.equal(C.zoneInfo(493).tier,4);
assert.equal(r.trial.n,2000);assert.equal(r.team.length,6);
assert(C.bossMatches(J.tagOf(first),world,r));
for(const s of changed)assert(!C.bossMatches(J.tagOf(first),s,r));
const before=J.stat.passRun;
const viaAlt=run({...first,k:'bossAlt'},world);
assert.equal(J.stat.passRun,before);assert.equal(viaAlt.win,r.win);
assert.equal(viaAlt.battleStamp736,r.battleStamp736);
const second=run(first,live);
assert(J.stat.passRun>before);
assert.notDeepEqual([second.win,second.dealt],[r.win,r.dealt]);
assert.equal(run(first,world).win,r.win);
for(const j of [{...first,k:'bossUps'},{k:'lv',goal:'boss:493'},
    {k:'bossCur',bid:493,uids:r.team,mode:{elite:4,chroma:0}},
    {...first,k:'theo',scope:'boss',ids:world.mons.map(m=>m.i)}]){
  assert.notEqual(posted(world,j),posted(live,j));
  const summary=run(j,world);
  if(j.k==='theo'){
    assert.equal(summary.ids?.length,6,'world theory requires a real team');
    assert(!summary.ids.some(i=>i===493||i>=49301&&i<=49317));
  }
  assert.equal(summary.battleStamp736,r.battleStamp736,j.k);
  assert(C.bossMatches(J.tagOf(j),world,summary));
  assert(!C.bossMatches(J.tagOf(j),live,summary));
}
const busy=structuredClone(world);busy.mons.find(m=>m.u===r.team[0]).w='under0';
const dual=run(first,busy);
assert(dual.alt?.team?.length,'available backup was not computed');
assert.equal(dual.alt.battleStamp736,dual.battleStamp736);
assert(!dual.alt.team.includes(r.team[0]));
for(const [tier,chroma] of [[0,false],[2,false],[5,true]]){
  const j={...first,mode575:{tier,chroma}};
  assert.notEqual(posted(world,j),baselineKey);
  const result=run(j,world);assert(result.team?.length);
  const active=C.zoneInfo(493);assert.equal(active.tier,tier);assert.equal(active.chroma,chroma);
}
const thrown=structuredClone(world);thrown.elite[73831].cx.tries++;
assert.deepEqual(run(first,world),r);
const oldRun=J.stat.passRun;
assert.deepEqual(run(first,thrown),r);assert.equal(J.stat.passRun,oldRun);
const reserved=structuredClone(raw);
reserved.under.slots=[{mons:[{id:49304,uid:'f:borrowed',shiny:false,lent:true}]}];
const away=PCP.slim(reserved,{client640:true});away.program8=modern.program8;
assert.equal(away.god736.away,1);
assert(away.mons.filter(m=>m.i===493||m.i===49301).every(m=>m.godAway736));
assert.equal(away.mons.length,modern.mons.length);
for(const j of [unrelated,{k:'boss',bid:73831,size:6,noUps:1,splitAlt:1,rule:C.BOSSRULE.mega}]){
  assert.notEqual(posted(away,j),posted(modern,j));
  assert.notEqual(C.battleStamp736(away,j.bid),C.battleStamp736(modern,j.bid));
}
const active={k:'bossCur',bid:145,uids:[4,11,12,13,14,15],mode:{elite:0,chroma:0}};
const original=run(active,modern);assert.equal(original.trial.n,400);
assert(!C.bossMatches(J.tagOf(active),away,original));
assert(run(active,away).none,'the other form of a deployed colour cannot battle');
assert.deepEqual(run(active,modern),original);
reserved.under.slots[0].mons[0].shiny=true;
const otherColour=PCP.slim(reserved,{client640:true});
assert.equal(otherColour.god736.away,2);
assert.equal(run(active,otherColour).trial.n,400,'the opposite colour stays available');
// Keep the box and the active roster identical. Only the borrowed colour
// changes, so this exercises passMemo as well as the public cache key.
const spare={k:'bossAlt',bid:145,size:6,noUps:1,rule:C.BOSSRULE.legend};
const free=run(spare,modern),passes=J.stat.passRun;
const occupied=run(spare,away);
assert.equal(J.stat.passRun,passes+1);
assert.notEqual(occupied.battleStamp736,free.battleStamp736);
assert(!occupied.team.some(uid=>uid===4||uid===5));
assert.deepEqual(run(spare,modern),free);
console.log('PASS world progress, live order, mastery, colour, shared pass, tier override and result checks');

// Reuse a single save processor across version switches, with and without
// roster expansion. A synthetic save may have no "mega" inventory at all.
require('../chrome/save-worker');
(async()=>{
  let result,id=0;
  const run=self.__pcpCreateSaveProcessor({PCP,PCC,postMessage:m=>result=m});
  for(const lockOnly of [false,true])for(const client640 of [true,false,true]){
    const state=structuredClone(raw);
    state.adv.zone={id:73831,foe:73831,chroma:2};
    state.adv.battle={zone:73831,enemies:[{id:73831}]};
    state.stats={battles:1};
    await run({data:{type:'save',id:++id,raw:JSON.stringify(state),client640,active:false,lockOnly}});
    assert.equal(result.type,'result',result.message);
    assert.equal(!!result.snapshot.client640,client640);
    const c=PCP.megaCapture640({...result.save,client640:result.snapshot.client640},73831,true);
    assert.equal(c.rate,client640?.031:.01);
    if(!lockOnly){
      assert.equal(result.snapshot.mons.find(m=>m.i===493).god736,client640?.02:undefined);
      assert.equal(PCP.megaCapture640(result.snapshot,73831,true).rate,c.rate);
    }
  }
  // Keep every byte identical. Only the active build changes, as on refresh.
  const state=structuredClone(raw);
  state.adv.zone={id:493,foe:493};
  state.stats={battles:2};
  state.pension={supIn:1,pts:44000,laid:5,tick:time,eggs:[],mons:[
    {mon:{id:132,uid:'ditto',rank:2,level:50},sup:1,at:time},
    {mon:{id:113,uid:'speed',rank:5,level:80},sup:1,at:time}]};
  const payload=JSON.stringify(state);
  const source=require('node:fs').readFileSync(require.resolve('../chrome/game.js'),'utf8');
  const view=require('node:vm').runInNewContext('('+source.slice(source.indexOf('function friendView507('),source.indexOf('  const friendRosterJson617')).trim()+')');
  for(const lockOnly of [false,true,false])for(const client641 of [false,true,true,false,true]){
    await run({data:{type:'save',id:++id,raw:payload,client640:true,noMegaSupport:true,client641,active:false,lockOnly}});
    assert.equal(result.type,'result',result.message);
    const s=result.snapshot;
    assert.equal(!!s.client641,client641);
    assert.equal(!!result.save.client641,client641);
    assert.equal(C.bossModel677(s),client641?16:15);
    if(lockOnly)continue;
    assert.equal(!!s.pen734.lay,client641);
    assert.equal(s.pen734.aid.length,client641?1:2);
    const ally=view(s,u=>u);
    assert.equal(C.bossModel677(ally),C.bossModel677(s),'friend preview must use the same rules');
  }
  // A transferred shiny Ditto and the supreme geode pool change on
  // different builds. Verify both boundaries without changing the save.
  const ditto=state.pension.mons[0];
  ditto.mon.shiny=true;
  ditto.lay=1;
  const unchanged=JSON.stringify(state),versions=['0.6.41','0.6.42','0.6.421','0.6.421','0.6.41'];
  for(const lockOnly of [false,true,false]){
    const seen=new Map();
    for(const clientVersion of versions){
      await run({data:{type:'save',id:++id,raw:unchanged,clientVersion,client640:true,client641:true,
        noMegaSupport:true,active:false,blocks639:true,lockOnly}});
      assert.equal(result.type,'result',result.message);
      const s=result.snapshot;
      assert.equal(s.clientVersion,clientVersion);
      assert.equal(result.save.clientVersion,clientVersion);
      assert.equal(s.client641,true);
      if(lockOnly){
        assert.equal(s.lockOnly,true);
        assert.equal(s.pen734,undefined);
        assert.equal(s.under,undefined);
        continue;
      }
      const ally=view(s,u=>u),latest=clientVersion==='0.6.421',moved=clientVersion!=='0.6.41';
      assert.equal(ally.clientVersion,clientVersion);
      assert.equal(!!ally.under.allGemTypes,latest);
      assert.equal(!!s.under.allGemTypes,latest);
      assert.equal(s.pen734.dittoMove,moved?'aid':undefined);
      assert.equal(!!s.mons.find(m=>m.u==='ditto').penLay,!moved);
      assert.equal(s.pen734.aid.length,moved?2:1);
      const sig=[result.signature,result.calcSignature];
      for(const value of sig)assert.ok(value);
      if(seen.has(clientVersion))assert.deepEqual(sig,seen.get(clientVersion));
      else for(const other of seen.values())for(let i=0;i<2;i++)assert.notDeepEqual(sig[i],other[i]);
      seen.set(clientVersion,sig);
    }
  }
  console.log('PASS save processor full/lock, no mega inventory, same payload through 0.6.401, 41, 42 and 421');
})().catch(e=>{console.error(e);process.exitCode=1});
