'use strict';
const assert=require('node:assert/strict');
global.self=global;
for(const f of ['core','calc','cf','graduation403','grad-view403'])require('../chrome/'+f+'.js');
const {PCP:P,PCC:C,PCF:F,PCGraduate:G,PCGraduateView:V}=global;
const D={};
for(const n of ['species','bloc','evo','moves','live','taste','xp','shortlist403','whole403','boss','ug'])D[n]=require('../chrome/data/'+n+'.json');
C.setData(D);F.set(D.bloc,D.moves,D.species,D.evo);
const mons=[483,716,64601,486,382,471,365,144,638,639,640,647,68,620,534,448,539,214,297,257,286,73821].flatMap(i=>[0,1].map(s=>({u:'unit-'+i+'-'+s,i,s,l:95,r:4,w:'box',taste:{n:3,h:'atk',up:{spa:3},sw:{}}})));
const snap={seed:{id:1,since:2},mons,dexShiny:[],dexCaught:[],autoSwitch:true,story:{chapter:100,unlocked:101,badges:['Maître Hoenn','Maître Kalos']},items:{},under:{gems:{}},eventTeams:{}};
const job={kind:'candy',day:P.ugDate(),arg:'dragon',used:0,left:2,snap};
const base=G.candy(job,D);
const chosen=base.rows.filter(x=>x.can).slice(0,2).map(x=>x.key);
assert.equal(chosen.length,2);
const full=G.candy({...job,picks:chosen},D);
const fast=G.candy({...job,picks:chosen,search440:base.search440},D);
assert(fast.choice440&&fast.simulations<full.simulations);
assert.deepEqual(fast.chosen,full.chosen);
assert.deepEqual({...base,chosen:fast.chosen,simulations:full.simulations},full);
const wrong={...base.search440,team:base.search440.team.map(()=>'-')};
assert.deepEqual(G.candy({...job,picks:chosen,search440:wrong},D),full);
assert.equal(V.lanes440(12,660,true,{level:.25,charging:false},8),1);
assert.equal(V.lanes440(12,660,true,{level:.1,charging:true},8),2);
assert.equal(V.lanes440(12,660,true,null,2),1);
assert.equal(V.lanes440(12,240,true,null,8),1);
assert.equal(V.lanes440(12,660,false,null,8),1);
assert.equal(V.lanes440(32,1280,true,null,8),2);
// Make the final restored control beat the first proposal. Mock only the
// worker's battle, letting the real receipt, checkpoint and ranking code run.
const plan=G.compare405(base,snap),uids=t=>t.map(m=>m.u).join(',');
assert(plan.before.size>1);
const control=[...plan.before].at(-1);
const best=uids(control.team);
const counters={};
let posts=0,trials=0,stopped=0,completed=0;
const store={async get(){return counters},async set(obj){Object.assign(counters,structuredClone(obj))}};
async function replay({n=12,bad=false,onCurrent,abort=new AbortController(),cache=store}={}){
  const makeWorker=async()=>({
    terminate(){stopped++},
    postMessage({experiment:q}){
      const count=q.paired403;
      const trained=q.mons.some(m=>m.r===5),floor=trained?100:uids(q.mons)===best?95:82;
      const floors=Array(count).fill(floor),receipts=floors.map(f=>F.predictRewards(f));
      if(bad)receipts[0]={bad:true};
      posts++;trials+=count-(q.prefix404?.floors?.length||0);
      if(!trained&&n===12&&!bad)assert(posts<=plan.before.size);
      queueMicrotask(()=>{if(!trained)completed++;this.onmessage({data:{floors,receipts}})});
    }
  });
  return V.replay416(job,base,n,{makeWorker,store:cache,progress(){},valid:()=>true,signal:abort.signal,onCurrent});
}
(async()=>{
  assert.equal(plan.current(),null);
  let early,calls=0;
  const out=await replay({onCurrent:r=>{
    assert.equal(completed,plan.before.size);
    assert.equal(r.rows.length,1);assert.equal(uids(r.rows[0].team),best);
    assert.equal(r.rows[0].score,95);assert.equal(r.rows[0].receipts.length,12);
    calls++;early=structuredClone(r);
  }});
  assert.equal(calls,1);
  assert(out.rows.length>1);
  assert.deepEqual(early,{...out,rows:[out.rows[0]]});
  assert.equal(posts,plan.targets.length);
  posts=trials=0;
  assert.deepEqual(await replay({onCurrent(){assert.fail('no intermediate when cached')}}),out);
  assert.equal(posts,0);
  await replay({n:32});
  assert.equal(trials,G.compare405(base,snap,32).targets.length*32-plan.targets.length*12);
  posts=0;
  await assert.rejects(replay({bad:true,cache:null,onCurrent(){assert.fail('invalid reward')}}),/结算/);
  const abort=new AbortController();
  posts=0;
  await assert.rejects(replay({abort,cache:null,onCurrent(){abort.abort()}}),/停止|中断/);
  assert(stopped>=4);
  console.log('PASS UX440 / final control wins, receipts, resume, battery, cancellation, warm combination',full.simulations,fast.simulations);
})().catch(e=>{console.error(e);process.exitCode=1});
