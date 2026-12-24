'use strict';
const assert=require('node:assert/strict');
global.self=global;
for(const f of ['core','calc','bloc','cf','graduation403','grad-view403'])require('../chrome/'+f+'.js');
const {PCP:P,PCC:C,PCB:B,PCF:F,PCGraduate:G,PCGraduateView:V}=global;
const D={};
for(const n of ['species','bloc','evo','moves','live','taste','xp','shortlist403','whole403','boss','ug'])D[n]=require('../chrome/data/'+n+'.json');
C.setData(D);B.set(D.bloc);B.setMoves(D.moves);F.set(D.bloc,D.moves,D.species,D.evo);
const mons=[483,716,64601,486,74601,382,471,365,144,638,639,640,647,68,620,534,448,539,214,297,257,286,73821]
  .flatMap(i=>[0,1].map(s=>({u:'test-'+i+'-'+s,i,s,l:84,r:3,w:'box',taste:{n:3,h:'atk',up:{spa:3},sw:{}}})));
const snap={seed:{id:1,since:2},mons,dexShiny:[],dexCaught:[],autoSwitch:true,story:{chapter:100,unlocked:101,badges:['Maître Hoenn','Maître Kalos']},items:{},under:{gems:{}},eventTeams:{}};
const saved=structuredClone(snap),day='2026-12-24';
const job={kind:'candy',day,arg:'dragon',used:0,left:2,snap};
const candy=G.candy(job,D),choose=V.choose441;
const q=candy.rows.filter(r=>r.can).map(x=>({key:x.key,u:x.now.u,plus:x.plus,minus:x.minus,reuse:x.reuse}));
const snapMon=x=>snap.mons.find(m=>m.u===x.u);
const full=x=>G.target(snapMon(x),x.plus,x.minus);
const row=(team,f,n=12)=>{
  const floors=Array(n).fill(f);
  return {team,floors,pay:G.candyPay(F,floors),reward:F.rewardScore(floors).mean,score:f};
};
const base=row(candy.now.team,65),check={keys:q.slice(0,2).map(x=>x.key),after:3,original:0,prior:0,without:[1,2]};
const checkOne=(without,after,fields={})=>choose(job,{tests:[check],
  targets:[base,row([full(q[1])],without),row([full(q[0])],70),{...row(q.slice(0,2).map(full),after),...fields}]},base,base,q,[]);
assert(!checkOne(75,75),'no second investment when the first alone reaches the same reward');
assert(!checkOne(65,65));
assert(!checkOne(65,75,{team:[full(q[0])]}),'do not recommend someone on the bench');
assert(!checkOne(65,75,{team:[full(q[0]),{...full(q[1]),u:'other'}]}),'same species, wrong UID');
assert(!checkOne(65,75,{pay:{...F.predictRewards(75),'rare-candy':0}}));
assert(checkOne(65,75));
const pending={picked:q.slice(0,2).map(x=>({...x,u:String(x.u)})),team:base.team,last:500};
const names=m=>String(m.i);
const last={day,type:'dragon',at:600,team:base.team.map(m=>m.u).reverse()};
const inspect=opts=>V.audit441({...job,snap:{...snap,eventTeams:{candy:base.team.map(m=>m.u)},candy:{last:{...last,...opts}}}},pending,names);
for(const opts of [{at:499},{type:'steel'},{day:'2026-12-23'},{team:[]}]){
  assert(inspect(opts)[0].includes('已存队伍'));
}
assert(inspect({})[0].includes('实战'));assert(inspect({}).some(x=>x.includes('在第 6 位')));
assert(!V.audit441({...job,kind:'bloc',snap:{...snap,candy:{last}}},pending,names)[0].includes('实战'));
let posts=0,trials=0,searches=0,bad=false;
const local={},store={async get(){return local},async set(o){Object.assign(local,structuredClone(o))}};
const makeWorker=async()=>({
  terminate(){},
  postMessage({experiment:x}){
    posts++;trials+=x.paired403-(x.prefix404?.floors.length||0);
    // Nonlinear rewards: every combination replays the actual ordered team.
    const cnt=x.mons.filter(m=>m.l===100&&m.r===5).length;
    const floors=Array(x.paired403).fill([65,70,80,85,95,100,110][cnt]);
    const receipts=floors.map(f=>F.predictRewards(f));if(bad)receipts[0]={bad:true};
    queueMicrotask(()=>this.onmessage({data:{floors,receipts}}));
  }
});
function run(j,now,rows,n=12,opts={}){
  const ctl=new AbortController(),valid=()=>!ctl.signal.aborted;
  const search=async road441=>{
    searches++;
    assert(road441.queue.every(x=>!road441.done.some(y=>x.u===y.u)));
    const res=G[j.kind]({...j,road441},D);
    if(opts.stop)ctl.abort();
    return res;
  };
  const verify=(trialTeams,count,progress)=>V.replay416(j,null,count,{trialTeams,progress,makeWorker,store:opts.cold?null:store,signal:ctl.signal,valid});
  return V.road441(j,now,rows,n,{search,verify,progress(){},valid});
}
(async()=>{
  const rows=candy.rows.map(x=>({...x,after:{...x.after,screen:false}}));
  assert((await run(job,base,candy.rows)).empty,'no training from preview scores');
  assert((await run(job,base,rows.map(x=>({...x,future:true})))).empty);
  assert.equal(searches,0);
  const plan=await run(job,base,rows);
  assert(plan.steps.length>=2);
  const identities=new Set();
  for(const [i,s] of plan.steps.entries()){
    assert.equal(s.xs.length,2);assert.equal(s.gate,65+15*i+5);
    for(const x of s.xs){assert(!identities.has(x.u));identities.add(x.u)}
    for(const id of identities)assert(s.after.team.some(m=>m.u===id&&m.l===100&&m.r===5));
    for(const [k,n] of Object.entries(s.total))assert.equal(n,s.after.pay[k]-base.pay[k]);
    assert.deepEqual(s.hits,[0,12]);assert(F.legal(s.after.team));
  }
  const first=posts,cold=trials;
  assert.deepEqual(await run(job,base,rows),plan);
  assert.equal(posts,first);
  const extra=await run(job,row(candy.now.team,65,32),rows,32);
  assert.equal(extra.steps.length,plan.steps.length);assert.equal(trials-cold,first*20);
  await assert.rejects(run(job,base,rows,12,{stop:true}),/停止/);
  bad=true;await assert.rejects(run(job,base,rows,12,{cold:true}),/结算/);
  const b={...job,kind:'bloc',arg:217,boss:217,taste:'atk',left:1,used:1};
  const bloc=G.bloc(b,D);
  const br=await run(b,bloc.now,bloc.rows,1);
  for(const s of br.steps){
    const team=s.after.team.map(m=>({...snapMon(m),...m}));
    const sh=C.shinyCtx(snap),r=B.plan(team,{day,boss:217,taste:b.taste,attempt:2},m=>sh.bonus(m)||0);
    assert.equal(s.after.n,1);assert.equal(s.after.got,r.got);assert.equal(s.after.rb,r.rb);
    assert.equal(s.total['红·辣'],r.got-s.initial.got);
    assert(B.legal(team));
  }
  assert.deepEqual(snap,saved);
  console.log('PASS ROAD441: candy rounds',plan.steps.length,'bloc rounds',br.steps.length,'12-run lineups',first,'warm extra runs',0,'32-run additions',first*20);
})().catch(e=>{console.error(e);process.exitCode=1});
