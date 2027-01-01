'use strict';
// Synthetic, offline snapshots. Count work at the actual planner / simulator boundary.
const assert=require('node:assert/strict');
global.self=global.window=global;
for(const f of ['combat-core569','engine-data570','turn-order','core','calc','compute','boss-calc584'])require('../chrome/'+f+'.js');
const D=Object.fromEntries('dex species moves bloc wbstats evo boss xp live ug wild wx taste meta story route rewards whole403 shortlist403 endgame565 special'
  .split(' ').map(k=>[k,require('../chrome/data/'+k+'.json')]));
D.live.routes105=D.route;
D.guides={legends:{145:{}},megaRaids:[{foe:73831}]};
const C=PCC,J=PCJ,BC=PCBossCalc584;
J.setData(D);
const time=Date.parse('2026-12-29T06:00:00Z'),day=PCP.ugDate(time);
Date.now=()=>time;
const raw={
  trainer:{id:'fixture739',since:1700000000},adv:{unlocked:101,chapter:100,badges:{'Maître Kalos':1}},
  megaRaid:{pick:{w:day,id:73831}},
  mons:[382,383,384,493,49301,380,381,150,151,245,149,376,212,130,9,94].map((id,j)=>({uid:j+1,id,level:100,rank:5,shiny:id===149})),
  elite:{73831:{mc:{caught:true,tries:252},r:{t:5},cx:{tries:270}}},
  wb:{fight:{n:48,s2:true,type:'fire',types:['fire','water','dragon'],hpx:[1,2,3,4]}},
  under:{day,slots:[],used:{},sent:1,seq:1,extra:2,next:['flooded','ancient','dark']},
  team:[11,12,13,14,15,16],eventTeams:{'zone:73831':[11,12,13,14,15,16]}
};
const s=PCP.slim(raw,{client640:true}),old=PCP.slim(raw,{client640:false});
assert(s.mons[10].s);
const clone=structuredClone,change=(fn,base=s)=>{const v=clone(base);fn(v);return v};
const other=change(v=>v.seed.id='fixture739-other');
const active=change(v=>v.dexShiny=D.species.regions.kanto.ids.slice(0,20));
assert(C.shinyCtx(active).bonus(active.mons[10])>C.shinyCtx(s).bonus(s.mons[10]));
const noisy=[
  change(v=>{v.mons[10].x++;v.money=12345;v.battles=100;v.readAt+=5000;v.bossN=123;v.elite[73831].cx.tries++}),
  change(v=>{v.dexCaught.push(591);v.dexShiny.push(590);v.elite[243]={r:{t:4}}}),
  change(v=>{v.dexCaught.push(600);v.dexShiny=D.species.regions.unova.ids.slice(0,30);v.bossWeather={243:'rain'}})
];
const jobs=[145,493,73831].map(bid=>({k:'boss',bid,size:6,noUps:1,splitAlt:true,rule:bid===73831?C.BOSSRULE.mega:C.BOSSRULE.legend}));
const key=(j,v)=>J.keyOf(j,v,C.shinyCtx(v),'perf739');
const ctr={bossWin:0,bossTrials661:0};
for(const fn of Object.keys(ctr)){
  const f=C[fn];C[fn]=function(...args){ctr[fn]++;return f.apply(this,args)};
}
const run=v=>jobs.map(j=>J.run(j,v,'perf739'));
const measure=fn=>{
  const start=performance.now(),a={...ctr,...J.stat},result=fn();
  return {stats:{ms:+(performance.now()-start).toFixed(2),...Object.fromEntries(Object.entries({...ctr,...J.stat}).map(([k,v])=>[k,v-a[k]]))},result};
};
const cold=measure(()=>run(s));
for(const r of cold.result)assert(r.team?.length===6&&!r.quick&&!r.budgetLimited&&r.trial?.n>=2000);
const hot=measure(()=>noisy.map(run));
for(const results of hot.result)for(const [i,r] of results.entries()){
  assert.deepEqual(r.team,cold.result[i].team);
  assert.equal(r.win,cold.result[i].win);assert.equal(r.trial.n,cold.result[i].trial.n);
  assert(C.bossMatches(J.tagOf(jobs[i]),noisy[hot.result.indexOf(results)],r));
}
const ctx=v=>({SNAP:v,C,D,PCP,SH:C.shinyCtx(v),nm:String});
const open=v=>{BC.openWith(ctx(v),145,'normal',v.team);assert(BC._state.lastResult?.ok);return BC._state.lastResult};
const init=measure(()=>open(s));
const root={isConnected:true,__bc584Ctx:ctx(s),__bc584Bosses:BC.listBosses(D,C,s),querySelector:()=>null};
const refresh=measure(()=>noisy.forEach(v=>BC.refreshSnapshot667(ctx(v),root)));
const reopen=measure(()=>[s,...noisy].map(open));
for(const r of reopen.result){assert.equal(r.wins,init.result.wins);assert.equal(r.samples,init.result.samples)}
const sameKeys=jobs.map(j=>noisy.filter(v=>key(j,v)===key(j,s)).length);
const differentOwners=jobs.map(j=>key(j,other)!==key(j,s));
console.log(JSON.stringify({cold:cold.stats,hot:hot.stats,init:init.stats,refresh:refresh.stats,reopen:reopen.stats,sameKeys,differentOwners,
  trials:cold.result.map(r=>[r.trial.n,r.win]),calculator:[init.result.samples,init.result.wins]}));
assert.deepEqual(sameKeys,[3,3,3]);
assert.deepEqual(differentOwners,[true,true,true]);
assert.equal(hot.stats.passRun,0);assert.equal(hot.stats.bossWin,0);
assert.equal(refresh.stats.bossTrials661+reopen.stats.bossTrials661,0);
assert.equal(init.stats.bossTrials661,1);
for(const [i,j] of jobs.entries()){
  const a=cold.result[i],tag=J.tagOf(j);
  assert(!C.bossMatches(tag,other,a),'reject stale account even before the new worker replies');
  assert(C.bossMatches(tag,noisy[2],a));
  assert.notEqual(key(j,s),key(j,active),'relevant shiny bonus');
  assert.notEqual(key(j,s),key(j,change(v=>v.mons[10].r--)));
  assert.notEqual(key(j,s),key(j,change(v=>v.mons[10].b=['earthquake'])));
  assert.notEqual(key(j,s),key(j,change(v=>v.mons[10].taste={h:'atk',up:{spa:1}})));
  assert.notEqual(key(j,s),key(j,change(v=>v.bossWeather={[j.bid]:'rain'})));
  for(const aux of [{...j,k:'bossAlt'},{...j,k:'bossUps'},{k:'lv',goal:'boss:'+j.bid},
    {k:'bossCur',bid:j.bid,uids:s.team,mode:{elite:0}},{...j,k:'theo',scope:'boss',ids:s.mons.map(m=>m.i)}]){
    assert.notEqual(key(aux,s),key(aux,other),J.tagOf(aux)+' owner');
    assert.equal(key(aux,s),key(aux,noisy[2]),J.tagOf(aux)+' unrelated region');
  }
}
const otherRun=measure(()=>run(other));
assert.equal(otherRun.stats.passRun,3);
for(const [i,j] of jobs.entries())assert(C.bossMatches(J.tagOf(j),other,otherRun.result[i]));
const lv={k:'lv',goal:'boss:145'},caught=change(v=>v.dexCaught.push(145));
assert.notEqual(key(lv,s),key(lv,caught),'first capture affects training difficulty');
const elite={...jobs[0],elite:1,rule:C.BOSSRULE.elite};
assert.notEqual(key(elite,caught),key(elite,change(v=>v.elite[145]={r:{t:4}},caught)));
const world=change(v=>{Object.assign(v.world736,{n:4,caught:true,second:true,stage:'capture',captureEnd:time+60000,stale:false,
  types:['fire','water','dragon'],hpx:[1.2,1.6,1.1,1.3]});v.elite[493]={ed:4,t:3}});
const next=change(v=>v.world736.live=['water','fire','dragon'],world);
assert.notEqual(key(jobs[1],world),key(jobs[1],next));
assert.equal(key(jobs[0],world),key(jobs[0],next));
const legacyNoise=change(v=>{v.dexCaught.push(590);v.dexShiny.push(591);v.elite[243]={t:1};v.mons[11].x++},old);
for(const j of [jobs[0],jobs[2]]){
  assert.equal(key(j,old),key(j,legacyNoise));assert.notEqual(key(j,old),key(j,s));
  assert.notEqual(key(j,old),key(j,change(v=>v.seed.id='other',old)));
}
const noShiny=change(v=>v.mons[10].s=0),wish=change(v=>v.dexShiny=active.dexShiny,noShiny);
assert.equal(key(jobs[0],noShiny),key(jobs[0],wish));
assert.notEqual(key({...jobs[0],k:'bossUps'},noShiny),key({...jobs[0],k:'bossUps'},wish),'hypothetical shiny upgrade');
require('../chrome/idle416');
const idle=(bid,elite,v)=>PCPIdle416.bossIdleKey579('boss|'+bid+'|6'+(elite?'|e':''),v,'739');
const game=require('fs').readFileSync(require.resolve('../chrome/game.js'),'utf8');
const sim=eval('(()=>{const localStorage={getItem:()=>null,setItem(){}};'+game.slice(game.indexOf('const sim94='),game.indexOf('const pcpDead=dead;'))+';return sim94})()');
const hud=(bid,elite,v)=>sim.key('zone',v,bid,v.team,{elite,chroma:false});
const night=change(v=>v.bossNight=!v.bossNight);
for(const bid of [145,493,73831,243,244,245,380,381,481,641,642])for(const e of [0,1]){
  const j={...jobs[0],bid,elite:e,rule:e?C.BOSSRULE.elite:C.BOSSRULE.legend};
  const clock=!e&&![145,493,73831].includes(bid);
  assert.equal(key(j,s)!==key(j,night),clock,'planner '+bid);
  for(const id of [idle,hud]){
    assert.equal(id(bid,e,s)!==id(bid,e,night),clock,'clock '+bid);
    assert.equal(id(bid,e,s),id(bid,e,{...noisy[2],bossWeather:s.bossWeather}),'unrelated dex '+bid);
    assert.notEqual(id(bid,e,s),id(bid,e,other),'different owner '+bid);
  }
}
assert.notEqual(hud(493,4,world),hud(493,4,next),'live Arceus order');
const loan={u:'lend440-test',borrowed:true,i:68,l:93,r:4,s:1,sb:10,statMult:1.1};
const loanTeam=guest=>s.mons.slice(10,15).concat(guest);
const loanOpen=guest=>BC.openWith(ctx(s),145,'normal',loanTeam(guest));
const trials=(fn,n=1)=>assert.equal(measure(fn).stats.bossTrials661,n);
trials(()=>open(active));
trials(()=>open(other));
trials(()=>open(old));
trials(()=>open(s));
trials(()=>loanOpen(loan));
trials(()=>loanOpen(clone(loan)),0);
trials(()=>loanOpen({...loan,sb:16}));
trials(()=>loanOpen({...loan,u:'lend440-else'}));
trials(()=>loanOpen({...loan,l:88}));
// The same row is unusable at the capture deadline. Do not reuse or
// start an elite trial until a currently open edition is available.
const expired=change(v=>v.world736.captureEnd=time,world);
assert(C.arcRaid873(expired).issue);
trials(()=>BC.openWith(ctx(expired),493,'elite4',expired.team),0);
assert.equal(BC._state.lastResult.ok,false);
assert.equal(C.arcRaid873(world).issue,'');
trials(()=>BC.openWith(ctx(world),493,'elite4',world.team));
trials(()=>BC.openWith(ctx(next),493,'elite4',next.team));
trials(()=>BC.openWith(ctx(next),493,'elite5',next.team));
const invalid=change(v=>v.world736.types=['fire',null,null],world);
trials(()=>BC.openWith(ctx(invalid),493,'elite4',invalid.team),0);
assert.equal(BC._state.lastResult.ok,false);
open(s);const firstWins=BC._state.lastResult.trial.wins;
BC._state.lastResult.trial.wins=-1;
assert.equal(open(s).trial.wins,firstWins,'callers cannot mutate the cached trial');
const events={};root.addEventListener=(name,fn)=>events[name]=fn;
BC.bindEvents(root,ctx(s));
const act=bc584Act=>events.click({target:{closest:()=>({dataset:{bc584Act}})}});
trials(()=>act('set-base'),0);
trials(()=>act('recalc'));
BC.resetOwner();
trials(()=>open(s));
BC.resetOwner();
{
  const squad=[248,473,461,464,471,131].map(i=>({i,u:'s'+i,s:true,l:100,r:0,w:'box'}));
  const plainSnap=change(v=>{v.dexCaught=[];v.dexShiny=[];v.elite={};v.bossWeather={}});
  C.setTiers(plainSnap);
  const sh0=C.shinyCtx(plainSnap);
  const r600=C.bossWin(249,squad,sh0,600),r1000=C.bossWin(249,squad,sh0,1000);
  assert.equal(r600.trial?.n,600);
  assert.equal(r1000.trial?.n,1000);
  assert.notEqual(PCP.simPct575(r600.win),PCP.simPct575(r1000.win));
  assert.equal(C.bossWin(249,squad.slice().reverse(),sh0,1000).win,r1000.win);
  C.setTiers(s);
}
console.log('PASS PERF739 owner, worker, exact trial counts, boss/raid/HUD, legacy saves, shiny regions, live world order, loans, clock and manual replay');
