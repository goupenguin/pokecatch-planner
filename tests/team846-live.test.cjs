'use strict';
// Real planner entry points with disposable rosters. Never invoke a game save.
const assert=require('node:assert/strict');
global.self=global;
for(const f of ['combat-core569','core','calc','cf','bloc','graduation403'])require('../chrome/'+f+'.js');
const {PCF:F,PCC:C,PCB:B,PCGraduate:G,PCP:P}=global;
const D=Object.fromEntries('bloc moves evo species ug boss live taste xp shortlist403 whole403 endgame565'.split(' ').map(k=>[k,require('../chrome/data/'+k+'.json')]));
C.setData(D);F.set(D.bloc,D.moves,D.species,D.evo);B.set(D.bloc);B.setMoves(D.moves);
const day='2027-01-01';
const make=(i,s=1)=>G.target({i,s,u:i+'-'+s,w:'box'},...(D.endgame565.tastes[i]||['atk','spa']),null);
const ids=t=>t.map(m=>m.u);
const orig=require('../scripts/endgame-controls846.json').candy[0].electric.map(p=>make(...p));
const snap={seed:{id:846,since:1},client640:true,client641:true,items:{},dexShiny:Object.keys(D.species.sp).map(Number),dexCaught:[],
  mons:[],story:{badges:['Maître Hoenn','Maître Kalos'],chapter:83,unlocked:101},eventTeams:{},candy:{runs:0},bloc:{runs:0}};
function slate(team,reserve,held=[]){
  const mons=team.concat(reserve),by=new Map(mons.map(m=>[m.u,m]));
  const result=F.shortlist314({...snap,mons},{team:ids(team),type:'electric',maxDex:721,top314:ids(team)},null,day,null,held);
  for(const row of result){
    assert.equal(row.length,6);
    assert(F.legal(row.map(u=>by.get(u))));
    assert(row.every(u=>!held.includes(u)&&F.available141(by.get(u))));
  }
  assert.equal(new Set(result.map(t=>JSON.stringify(t))).size,result.length);
  assert.deepEqual(result[0],ids(team));
  return result;
}
const primal=make(73831),extra=make(530),unavailable=make(74451);
const two=orig.with(0,make(73821)),both=orig.with(1,make(383,0));
const checks=[];
function check(label,run){
  try{run();console.log('PASS',label)}catch(e){checks.push([label,e.message]);console.error('FAIL',label,e.message)}
}
check('upgrade absent from quick ten',()=>{
  const rows=slate(orig,[primal]);
  assert(rows.some(t=>t[2]===primal.u),'same-slot upgrade absent');
});
check('replace conflicting Mega and its proposed base together',()=>{
  for(const before of [two,both,two.with(1,make(383,0))]){
    const rows=slate(before,[primal,extra,make(260)]);
    assert(rows.some(t=>t.includes(primal.u)&&!t.includes('383-1')&&!t.includes('383-0')),'compound swap missing');
  }
});
check('held, guest, busy and linked cannot fill a hole',()=>{
  for(const delta of [{w:'under0'},{w:'pension'},{link89:true},{u:'f:ally'}])
    assert.equal(slate(two,[primal,{...extra,...delta}]).length,1);
  assert.equal(slate(two,[primal,extra],[primal.u,extra.u]).length,1);
  assert.equal(slate(orig,[unavailable],[unavailable.u]).length,1);
});
check('a legal no-Mega alternative also reaches verification',()=>{
  const r=slate(orig.with(2,primal),[make(383)]);
  assert(r.some(t=>F.same654(t,ids(orig))),'base alternative missing');
});
check('catalog fallback requires the complete available ordered lineup',()=>{
  const without=orig.with(2,primal),withGod=without.with(3,make(49308));
  const pairs=team=>team.map(m=>[m.i,+!!m.s]);
  const catalog={candy:{electric:pairs(withGod)},proof846:{candy:{electric:{backup:pairs(without),alternative:pairs(orig)}}}};
  const mons=orig.concat(primal);
  const ref=F.graduation654(mons,catalog,'electric',[]);
  assert.equal(ref.team,null);
  assert.deepEqual(ref.checks846,[ids(without),ids(orig)]);
  const proposed=F.shortlist314({...snap,mons},{type:'electric',team:ids(orig),maxDex:721},null,day,ref,[]);
  assert(proposed.some(t=>F.same654(t,ids(without))));
  const held=F.graduation654(mons,catalog,'electric',[primal.u]);
  assert.deepEqual(held.checks846,[ids(orig)]);
  const complete=F.graduation654(mons.concat(withGod[3]),catalog,'electric',[]);
  assert.deepEqual(complete.team,ids(withGod));
});
check('real same-form ordinary + shiny, exclusive forms and fusion',()=>{
  for(const engine of [B,F]){
    assert(engine.legal([make(25),make(25,0)]));assert(!engine.legal([make(25),{...make(25),u:'dup'}]));
    assert(!engine.legal([primal,make(383,0)]));assert(!engine.legal([primal,make(74451)]));
    assert(!engine.legal([make(64601),make(644)]));assert(!engine.legal([make(64602),make(643)]));
    assert(!engine.legal([make(493,0),make(49301)]));
  }
});
check('live rules after legacy calculation and cross-mode cache isolation',()=>{
  F.useClient736({});B.useClient736({});
  const live={...snap,mons:[...orig,primal,extra,make(289),make(184),make(308),make(660)]};
  const current=structuredClone(live);
  const seen=[];
  const score=F.trainingScore;
  F.trainingScore=(m,...args)=>{if(m.i===289)seen.push(F._ally(m,()=>.2).st.atk);return score(m,...args)};
  try{F.shortlist314(live,{team:ids(orig),type:'electric',maxDex:721,top314:[]},{ids:[289]},day,null,[])}
  finally{F.trainingScore=score}
  F.useClient736(live);
  assert.equal(seen[0],F._ally(live.mons.find(m=>m.i===289),()=>.2).st.atk,'shortlist used stale rules');
  const signatures=()=>['candy','bloc'].map(k=>P.eventSignature(current,k,undefined,day));
  const a=signatures();current.candy.runs++;current.bloc.runs++;
  const b=signatures();assert.notEqual(a[0],b[0]);assert.notEqual(a[1],b[1]);
  current.money=100;current.wildN=1000;current.mons[0].x=121;assert.deepEqual(signatures(),b);
  const fresh=structuredClone(current);fresh.mons[0].w='under0';
  assert.notEqual(P.eventSignature(fresh,'candy',undefined,day),b[0]);
  const first=F.replay404(current,orig,day,'electric',12);
  assert.equal(first.name,F.replay404(current,orig,day,'electric',32).name);
  assert.notEqual(first.name,F.replay404(current,orig.slice().reverse(),day,'electric',32).name);
  assert.notEqual(first.name,F.replay404({...current,client640:false},orig,day,'electric',12).name);
});
check('equal-size bloc candidates and tastes invalidate only the reference they change',()=>{
  const boss=217,task={snap,day,kind:'bloc',arg:boss,boss,taste:'atk',left:0,used:0};
  B.useClient736(snap);F.useClient736(snap);
  const original=B.plan;
  let calls=0;
  const evaluate=data=>{
    calls=0;
    const out=G.bloc(task,data);
    return {calls,ref:out.reference};
  };
  B.plan=(...args)=>{if(args[3]!==undefined)calls++;return original(...args)};
  try{
    const cold=evaluate(D),repeat=evaluate(D);
    assert(cold.calls>0);assert.equal(repeat.calls,0);assert.deepEqual(repeat.ref,cold.ref);
    const id=cold.ref.team[0].i;
    const altered={...D,endgame565:{...D.endgame565,tastes:{...D.endgame565.tastes,[id]:['spe','def']}}};
    assert.notDeepEqual(D.endgame565.tastes[id],altered.endgame565.tastes[id]);
    assert(evaluate(altered).calls>0,'different taste reused the old catalog');
    assert.equal(evaluate(altered).calls,0);
    const list=D.shortlist403.bloc[boss],present=new Set(list.map(r=>r[0]));
    const replacement=Object.keys(D.bloc.sp).map(Number).find(i=>!present.has(i)&&D.moves.learn[i]&&
      G.open408({i,s:1},D.whole403,false,snap)&&!D.whole403.mons[i].noShiny);
    assert(replacement);
    const changed=list.map(([i,...rest])=>[i===id?replacement:i,...rest]);
    assert.equal(changed.length,list.length);
    const data={...D,shortlist403:{...D.shortlist403,bloc:{...D.shortlist403.bloc,[boss]:changed}}};
    const after=evaluate(data);
    assert(after.calls>0,'different candidates reused the old catalog');
    assert(!after.ref.team.some(m=>m.i===id));
    assert.deepEqual(evaluate(D),repeat);
  }finally{B.plan=original}
});
if(checks.length)process.exitCode=1;
