'use strict';
const assert=require('node:assert/strict');
global.self=global.window=global;
for(const f of ['combat-core569','engine-data570','turn-order','core','calc','compute'])require('../chrome/'+f+'.js');
const data=Object.fromEntries('dex species moves bloc wbstats evo boss xp live ug wild wx taste meta story route rewards whole403 shortlist403 endgame565 special'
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
    assert.deepEqual(s.god736,snap.god736);
    assert.deepEqual(s.world736,job.bid===493?snap.world736:undefined);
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
  console.log('PASS save processor full/lock, new/old/new, no mega inventory');
})().catch(e=>{console.error(e);process.exitCode=1});
