'use strict';
const assert=require('node:assert/strict');
global.self=global;
for(const f of ['core','calc','combat-core569','cf','graduation403','grad-view403'])require('../chrome/'+f+'.js');
const D=Object.fromEntries(['species','bloc','moves','evo','live','taste','shortlist403','whole403','endgame565','candy-best'].map(k=>[k,require('../chrome/data/'+k+'.json')]));
const F=PCF,P=PCP,G=PCGraduate,day=P.ugDate(),eg=D.endgame565;
PCC.setData(D);F.set(D.bloc,D.moves,D.species,D.evo);
const mon=([i,s],j)=>({u:'m'+j,i,s,w:'box',l:100,r:5,taste:{up:{[eg.tastes[i]?.[0]||'spa']:25},h:eg.tastes[i]?.[1]||'atk'},b:[]});
const mons=[...eg.candy.rock,[74451,1],[483,0],[652,1],[74481,1],[250,1]].map(mon);
const uids=a=>a.map(x=>x.u);
const nonMegaIdx=eg.candy.rock.map((_,i)=>i).filter(i=>!D.species.sp[eg.candy.rock[i][0]]?.m);
const old=[6,...nonMegaIdx.slice(0,4).reverse(),7].map(i=>mons[i].u),target=uids(mons.slice(0,6));
const snap={seed:{id:654,since:1},mons,story:{unlocked:101,chapter:83,badges:['Maître Hoenn','Maître Kalos']},
  program8:{day,candy:'rock'},items:{},under:{slots:[],gems:{}},eventTeams:{candy:old},candy:{runs:0},dexShiny:[],dexCaught:[]};
const ref=F.graduation654(mons,eg,'rock');
assert.deepEqual(ref.team,target);
for(const type of F.TYPES){
  const team=eg.candy[type].map(mon),ref=F.graduation654(team,eg,type);
  assert.deepEqual(ref.team,uids(team),type+' ordered exact form, shiny and regular');
  assert.equal(F.graduation654(team.slice(0,5),eg,type).team,null);
  assert(!F.graduation654(team,eg,type,[ref.team[2]]).team);
}
const check=(idx,change,reason)=>{
  const t=structuredClone(mons);Object.assign(t[idx],change);
  const x=F.graduation654(t,eg,'rock');assert.equal(x.team,null);
  assert.equal(x.missing[0][2],reason);
};
check(5,{s:eg.candy.rock[5][1]?0:1},'未拥有');check(5,{u:'f:1'},'未拥有');check(0,{i:eg.candy.rock[0][0]===382?73821:382},'未拥有');
check(5,{w:'under2'},'在地下');check(5,{w:'pension'},'在培育屋');check(5,{link89:true},'联区中');
const base={type:'rock',eventSignature:P.eventSignature(snap,'candy'),maxDex:721,team:old,top314:old};
const shortlist=F.shortlist314(snap,base,{},day,ref);
assert(shortlist.some(t=>F.same654(t,target))&&shortlist.some(t=>F.same654(t,old)));
const same=F.shortlist314(snap,{...base,team:target},{},day,ref);
assert.equal(same.filter(t=>F.same654(t,target)).length,1);
const run=(team,f,n=12)=>{
  const floors=Array(n).fill(f),receipts=floors.map(a=>F.predictRewards(a));
  return F.settle314(team,{floors,receipts},n);
};
const choose=(f,g,n=12)=>F.final314(base,[run(old,f,n),run(target,g,n)],ref);
for(const n of [12,32,256]){
  assert.deepEqual(choose(90,90,n).team,target);
  assert.deepEqual(choose(94,91,n).team,old);
  assert.deepEqual(choose(85,90,n).team,target);
  assert.equal(choose(85,90,n).graduation654.floors.length,n);
}
const res=choose(92,92);res.before495=old;res.stamp150=P.candyStamp150(snap,res.team);
const plans={'last|candy|rock':{key:'k'},k:{res,at:Date.now()}};
const decide=s=>F.daily654(s,'rock',plans,null);
assert.deepEqual(decide(snap).team,target);
const saved={...snap,eventTeams:{candy:target}};
assert.deepEqual(decide(saved).team,target);
for(const s of [{...snap,candy:{run:{}}},{...snap,seed:{id:655,since:1}},{...snap,lockOnly:true},
  {...snap,eventTeams:{candy:target.slice().reverse()}},{...snap,mons:mons.map((m,j)=>j?m:{...m,w:'pension'})}]){
  assert(!decide(s));
}
for(const change of [{pending314:true},{failed314:true},{preview314:true},{floors:[]},{team:[...old.slice(1),old[2]]},{eventSignature:'another-day'}]){
  assert(!F.daily654(snap,'rock',{...plans,k:{res:{...res,...change}}},null));
}
const proof=(team,score,n=12)=>{
  const live=team.map(u=>mons.find(m=>m.u===u)),floors=Array(n).fill(score);
  return {kind:'candy',day,arg:'rock',used:0,team,score,n,at:Date.now(),before495:old,
    key414:F.replay404(snap,live,day,'rock',n).key,sig:base.eventSignature,
    floors,receipts:floors.map(f=>F.predictRewards(f)),lo:score,hi:score,
    graduation654:{team:target,floors:Array(n).fill(92)}};
};
const strong=proof(old,95),weak=proof(old,86),deep=proof(target,92,32);
assert.deepEqual(F.daily654(snap,'rock',plans,strong).team,old);
assert.deepEqual(F.display654(snap,'rock',plans,strong).team,old);
assert.deepEqual(F.daily654(snap,'rock',plans,weak).team,target);
assert.deepEqual(F.daily654(snap,'rock',plans,proof(old,92)).team,target);
assert(!F.daily654(snap,'rock',null,{...strong,key414:null}));
assert(!F.daily654(snap,'rock',null,{...strong,receipts:[]}));
assert(!F.daily654(snap,'rock',null,{...deep,key414:null}));
assert(!F.daily654({...snap,program8:{day,candy:'fire'}},'rock',plans,strong));
assert(F.keepProof654(snap,'rock',deep,strong));
assert(F.keepProof654(snap,'rock',strong,weak));
assert(!F.keepProof654(snap,'rock',weak,strong));
// Older measured teams can lack the graduation comparison. It is additional
// context, never a reason to throw away a stronger result at equal depth.
for(const n of [12,32,256]){
  const prior={...proof(old,95,n),graduation654:undefined};
  assert(F.keepProof654(snap,'rock',prior,proof(target,85,n)),'more candy at '+n);
  assert(F.keepProof654(snap,'rock',{...proof(old,99,n),graduation654:null},proof(target,95,n)),'more floors at '+n);
  assert(!F.keepProof654(snap,'rock',prior,proof(target,95,n)),'graduate breaks a tie');
  assert(!F.keepProof654(snap,'rock',prior,proof(old,95,n)),'same result can gain context');
  assert(F.keepProof654(snap,'rock',{...proof(target,95,n),graduation654:null},proof(old,95,n)),'keep graduate in a tie');
  assert(!F.keepProof654(snap,'rock',{...prior,receipts:[]},proof(target,85,n)));
  assert(!F.keepProof654(snap,'rock',{...prior,key414:'stale'},proof(target,85,n)));
  assert(!F.keepProof654(snap,'rock',prior,proof(target,96,n)));
  const steady={...proof(old,35,n),graduation654:null},swing=proof(target,35,n);
  swing.floors[0]=30;swing.floors[1]=40;swing.lo=30;swing.hi=40;
  swing.receipts=swing.floors.map(f=>F.predictRewards(f));
  assert.equal(F.rewardScore(steady.floors).mean,F.rewardScore(swing.floors).mean);
  assert(F.keepProof654(snap,'rock',steady,swing),'better minimum at '+n);
}
const mismatch={...res,rows314:[{team:res.team,floors:[91,...res.floors.slice(1)]}]};
assert(!F.daily654(snap,'rock',{...plans,k:{res:mismatch}},null));
assert.deepEqual(F.daily654(snap,'rock',{...plans,k:{res:mismatch}},weak).team,weak.team);
for(const invalid of [{lo:1},{hi:999},{floors:Array(12),avg:0,lo:0,hi:0}]){
  assert(!F.daily654(snap,'rock',{...plans,k:{res:{...res,...invalid}}},null));
}
for(const receipt of [true,[],42,'ok',{'rare-candy':NaN}]){
  assert(!F.settle314(old,{floors:Array(12).fill(0),receipts:Array(12).fill(receipt)},12));
}
assert(F.settle314(old,{floors:[0],receipts:[{}]},1));
const predict725=F.predictRewards;
F.predictRewards=()=>assert.fail('invalid floors must not walk the reward schedule');
try{assert(!F.settle314(old,{floors:[20001],receipts:[{}]},1))}finally{F.predictRewards=predict725}
assert.deepEqual(F.daily654(saved,'rock',null,deep).team,target);
const challenger=target.slice().reverse();
const deepRes=F.final314(base,[run(old,92,32),run(challenger,90,32),run(target,92,32)],ref);
deepRes.stamp150=P.candyStamp150(snap,deepRes.team);
const deepPlans={...plans,k:{res:deepRes,at:Date.now()}};
assert.deepEqual(F.daily654(snap,'rock',deepPlans,strong).team,target);
assert.deepEqual(F.daily654(snap,'rock',deepPlans,proof(old,96,256)).team,old);
assert(F.shortlist314(snap,deepRes,{},day,ref).some(t=>F.same654(t,challenger)));
assert(F.shortlist314(snap,base,{},day,ref,[],challenger).some(t=>F.same654(t,challenger)));
assert(!F.daily654(snap,'rock',{...plans,k:{res:{...res,avg:99}}},null));
assert(!F.daily654(snap,'rock',{...plans,k:{res:{...res,rows314:[]}}},null));
const tie=[run(old,95),run(challenger,95),run(target,90)];
assert.deepEqual(F.final314(base,tie,ref).team,F.final314(base,tie.slice().reverse(),ref).team);
assert.match(F.reason654(ref,null,null,String)||'',/^$/);
assert.match(F.rewardDelta654({floors:[85]},[90]),/\+/);
const raw=G.candy({snap,day,arg:'rock',kind:'candy',left:1,used:0,held:[]},D);
assert(raw.slate654.some(t=>F.same654(t,target)));assert(raw.slate654.some(t=>F.same654(t,old)));
const paired=G.compare405(raw,snap,12);
for(const t of raw.slate654)assert([...paired.before].some(r=>F.same654(r.team,t)));
for(const r of paired.before)Object.assign(r,{score:91,floors:Array(12).fill(91),reward:1,rewardLow:1,pay:{}});
assert.deepEqual(uids(paired.current().rows[0].team),target);
assert.equal(paired.current().rows[0].graduation654.floors.length,12);
console.log('PASS CF654 18 types, actual forms, both colors, holds, ownership, day, save order, ties, 12/32/256 and training-first shared batch',raw.slate654.length);
