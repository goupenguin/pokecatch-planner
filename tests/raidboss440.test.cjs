'use strict';
// Synthetic only. The event worker, background picker and direct six-tier
// comparison must agree even if the saved challenge is on another tier.
global.self=global;
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const src=path.resolve(__dirname,'../chrome');
for(const f of ['core','calc','compute'])require(path.join(src,f));
const data=Object.fromEntries(['species','boss','xp','taste','evo','live','bloc','moves'].map(k=>[k,require(path.join(src,'data',k+'.json'))]));
const id=73831,C=PCC,J=PCJ;
J.setData(data);
const species=[9,25,365,154,389,382,70801,134,423,272,465,186,149,184,130,464,503,254,349,383,382];
const s=PCP.slim({trainer:{id:'fixture440',since:1},adv:{unlocked:101},
  mons:species.map((i,k)=>({uid:'m'+k,id:i,shiny:k%3===0,level:100,rank:k%3+3})),
  team:species.slice(0,6).map((_,k)=>'m'+k)});
const stage=(snap,i)=>({...snap,elite:{[id]:{mcCaught:true,t:0,r:{t:i}}}});
const job={k:'boss',bid:id,size:6,rule:C.BOSSRULE.mega,noUps:1,splitAlt:1};
const ids=t=>t.map(m=>m.u);
const win=C.bossWin;
let calls=0;
C.bossWin=(...args)=>{calls++;return win(...args)};
function prep(snap){
  C.setTiers(snap);
  const sh=C.shinyCtx(snap),pool=C.raidPool417(snap),current=C.zoneTeam164({...snap,mons:pool},C.raidIds417(snap,id),id,1);
  const saved=C.tierKey(),rows=[];
  for(const r of C.trials304(id,snap,sh,current,pool,C.candyRules(snap))){
    assert.equal(C.tierKey(),saved);
    if(r)rows.push(r);
  }
  return rows;
}
const match=(a,b)=>assert.deepEqual(a.map(r=>[ids(r.roster),r.base,r.current,r.list.map(x=>[x.label,x.q])]),
                                     b.map(r=>[ids(r.roster),r.base,r.current,r.list.map(x=>[x.label,x.q])]));
function check(q){
  assert.equal(q.trial.n,4000);
  assert.equal(q.trial.wins/4000,q.win);
  assert.equal(q.streams.length,2);
  assert.equal(Math.round((q.streams[0]+q.streams[1])*2000),q.trial.wins);
}
const rows=prep(s);
assert.equal(rows.length,6);
assert(rows.some(r=>r.list.length));
assert(new Set(rows.map(r=>ids(r.roster).join(','))).size>1,'one saved tier cannot choose every lineup');
for(const r of rows){
  assert.equal(r.roster.length,6);
  assert(C.teamLegal(r.roster,C.BOSSRULE.mega));
  assert(!r.roster.some(m=>m.i===383));
  check(r.current);check(r.base);
  assert(r.base.win>=r.current.win);
  const seen=new Set();
  for(const [k,p] of r.list.entries()){
    check(p.q);
    const signature=JSON.stringify(p.edits.map(({m})=>[m.u,m.r,m.l]));
    assert(!seen.has(signature));seen.add(signature);
    if(k){const a=r.list[k-1];assert((p.q.win-a.q.win||a.gems-p.gems||a.big-p.big)<=0)}
  }
}
const cold=calls;calls=0;
const moved=stage({...s,mons:s.mons.slice().reverse().map(m=>({...m,x:55})),money:777},5);
match(rows,prep(moved));
for(const [i,r] of rows.entries()){
  const snap=stage(s,i),a=J.run(job,snap,'440-test'),b=J.run(job,{...snap,money:999},'440-test');
  assert.deepEqual(a.team,ids(r.roster));assert.equal(a.win,r.base.win);assert.deepEqual(a,b);
  assert.equal(a.bossStage,id+':'+(i===5?'capture':i+1));
  assert.equal(a.trial.n,4000);
}
assert.equal(calls,0,'warm views, XP, unrelated funds, box order and changing saved tier are free');
const last=stage(s,5),chosen=ids(rows[5].roster),saved={...last,eventTeams:{['zone:'+id]:chosen}};
const key=x=>J.keyOf(job,x,C.shinyCtx(x),'440-test');
assert.notEqual(key(last),key(saved));assert.notEqual(key({...saved,seed:{id:'other',since:1}}),key(saved));
assert.notEqual(key({...saved,mons:saved.mons.map(m=>m.u===chosen[0]?{...m,link89:true}:m)}),key(saved));
assert.equal(key({...saved,money:11,mons:saved.mons.map(m=>({...m,x:1234}))}),key(saved));
const applied=J.run(job,saved,'440-test');
assert.deepEqual(applied.team,chosen);
assert.equal(calls,0,'saved team equals the winner');
const busy={...saved,under:{slots:[{mons:[chosen[0]]}]}};
assert.notEqual(key(saved),key(busy));
assert(!C.bossMatches(J.tagOf(job),busy,applied));
assert(C.bossMatches(J.tagOf(job),saved,applied));
assert(!C.bossMatches(J.tagOf(job),{...saved,mons:saved.mons.map(m=>m.u===chosen[0]?{...m,b:['surf']}:m)},applied));
const alt=J.run(job,busy,'440-test');assert(!alt.team.includes(chosen[0]));assert(calls>0);
const filtered={...busy,mons:C.raidPool417(busy)};
assert(C.bossMatches(J.tagOf(job),busy,J.run(job,filtered,'440-test')));
const before=calls;
const fresh=prep(stage({...s,mons:s.mons.slice().reverse()},5));
assert(calls>before);match(rows,fresh);
const ref=rows[5].base.trial.wins;
fresh[5].base.trial.wins=-1;
assert.equal(prep(s)[5].base.trial.wins,ref,'cached trials must be immutable to callers');
for(const [i,r] of rows.entries()){
  C.setTiers(stage(s,i));
  const streams=[7353323,9713291].map(trialSeed=>win(id,r.roster,C.shinyCtx(s),2000,{trialSeed}));
  assert.equal(streams[0].trial.wins+streams[1].trial.wins,r.base.trial.wins);
}
console.log('PASS six tiers, alternate progress, cache isolation, exact two-stream replays, cold calls',cold,'warm calls 0');

// Run the actual worker handlers locally with the extension's data and
// synthetic snapshot. No network, browser or live save is involved.
global.importScripts=(...files)=>files.forEach(f=>require(path.join(src,f)));
global.fetch=async file=>({ok:true,json:async()=>JSON.parse(fs.readFileSync(path.join(src,file),'utf8'))});
async function worker(file,message){
  let reply;
  global.postMessage=m=>{if(m.t!=='prog'&&m.t!=='idle')reply=m};
  const filename=path.join(src,file);
  delete require.cache[require.resolve(filename)];require(filename);
  await global.onmessage({data:{t:'run',base:'data/',snap:last,...message}});
  if(reply?.error||reply?.t==='fail')throw Error(reply.error||reply.err);
  return reply;
}
(async()=>{
  const event=await worker('evtworker.js',{kind:'prep304',bid:id});
  match(rows,event.rows);
  const compare=await worker('worker.js',{t:'compare91',bid:id,current:chosen,plan:chosen});
  assert.equal(compare.result.upgrade,false);
  assert.equal(compare.result.current,compare.result.plan);
  const evaluation=await worker('worker.js',{t:'bossEval',bid:id,uids:chosen,mode:{elite:5,chroma:2}});
  assert.equal(evaluation.res.win,rows[5].base.win);
  console.log('PASS event worker, same-team comparison and active battle evaluation');
})().catch(e=>{console.error(e);process.exitCode=1});
