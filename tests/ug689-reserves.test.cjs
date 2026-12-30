'use strict';
// A loan frees d from bay 1. Its best position in bay 0 is last, not
// the original position of the member it replaces.
const assert=require('node:assert/strict');
global.self=global.window=global;
for(const f of ['core','joint-loans','combat-core569','engine-data570','calc','compute'])require('../chrome/'+f+'.js');
const D=Object.fromEntries(['species','ug','rewards','xp','live','taste','evo','bloc','moves','story'].map(k=>[k,require('../chrome/data/'+k+'.json')]));
PCJ.setData(D);
const bases=[['a','b','c'],['d','e','f']],guest='lend440-x1';
const mons=[1,4,7,65,130,149].map((i,j)=>({i,u:'abcdef'[j],l:100,r:5,w:'box',b:[],s:0}));
const snap={seed:{id:'synthetic',since:17},mons,localUnder689:true,dexShiny:[],story:{unlocked:101,badges:['Forêt']},ugGoal:'depth',eventTeams:{},
  under:{day:PCP.ugDate(),used:{},sent:0,slots:[],next:['dark','flooded'],extra:1,regionBlocked:[],best:150,seq:4,seqKnown252:true}};
const offer={u:guest,i:248,l:100,r:5,s:0,bonus:15,borrowed:true,group:PCP.inputHash('helper')};
const local=new Map([[guest,{...offer,u:'f:helper:one'}]]);
const scores=t=>({abc:60,def:60,bcd:70,efx:100})[t.map(m=>m.u===guest?'x':m.u).sort().join('')]||5;
const initial=[PCC.ugDepth,PCC.ugDepthFast,PCC.ugFixed252];
PCC.ugDepth=PCC.ugDepthFast=(b,t,sh,start,n,seed,samples,meta)=>{
  const floor=scores(t);
  for(let i=0;i<n;i++)samples.push(floor);
  if(meta)meta.seconds=floor*10;
  return floor;
};
PCC.ugFixed252=(b,t,sh,start,seed,seq)=>{
  const floor=t.map(m=>m.u).join('')==='bcd'?145:scores(t);
  return {floor,seq,seconds:floor*10};
};
const run=(s,used=0)=>{
  const probes=bases.map((team,i)=>{
    const other=bases[1-i];
    const r=PCJ.run({k:'ugPicker',bay:i,b:s.under.next[i],start:1,locked:other,fixed252:true,offset252:i,turns689:2,
      lend440:{auto472:true,joint535:true,base:team,slot:-1,offers:[offer],rebalance689:other}},s,'reserve689');
    return PCP.loanTurns689({team},r,local,[],null,s,i,2);
  });
  return PCP.jointDepartures689(probes,{[offer.group]:used},{bases689:bases});
};
const best=run(snap);
console.log('two bays',best.gain,best.picks.map(p=>p.team),best.order689);
assert.equal(best.gain,125);
assert.deepEqual(best.picks[0].team,['b','c','d']);
assert.deepEqual(best.order689,[1,0]);
assert.equal(best.picks[1].cmp.after.floor,100);
assert.equal(run(snap,3).gain,0);
assert.equal(run({...snap,localUnder689:false}).gain,50);
assert.equal(run({...snap,eggServer:true}).gain,50);
assert.equal(run({...snap,under:{...snap.under,seqKnown252:false}}).gain,50);
[PCC.ugDepth,PCC.ugDepthFast,PCC.ugFixed252]=initial;

// A reuse claim must hold for every floor and the HP of each individual.
// Traces below always run the requested seating, even if its result can be shared.
const sh={ugLimit:721,bonus:m=>m.s ? .12 : 0,ugXp123:{mult:1,cap:100}};
const starts=[1,25,75,100,150];
const lineups=[[64602,384,149],[132,91,214],[149,149,6],[130,65,68],
  [25,129,201],[644,150,149],[64602,384,445],[248,472,473],[382,383,384]]
  .map(team=>team.map((i,j)=>({i,l:100,r:5,s:j%2,u:'t'+j,w:'box',b:[],x:0})));
lineups[1][2].b=['pin-missile'];
lineups[2][1].s=0;
Object.assign(lineups[3][1],{borrowed:true,sb:8,statMult:1.1,bonus:10});
lineups[4].forEach((m,j)=>Object.assign(m,{l:j+1,r:0}));
lineups[5][0].taste={up:{atk:25},h:'spe'};
for(const i of [3,6,8])lineups[i].forEach((m,j)=>Object.assign(m,{l:68+3*j,x:100+j}));
const perms=[[0,1,2],[0,2,1],[1,0,2],[1,2,0],[2,0,1],[2,1,0]];
assert.deepEqual(PCC.ugOrders689,perms);
let checked=0,shared=0,different=0,floors=0,probes=0;
for(const [i,b] of Object.keys(D.ug.biomes).entries())for(const [j,lineup] of lineups.entries()){
  const seq=i*23+j,start=starts[(i+j)%starts.length],seed={id:'fixture',since:1};
  const ctx={...sh,ugCoin252:!!(i%2)};
  const actual=perms.map(order=>{
    const team=order.map(k=>lineup[k]),proof={};
    const plain=PCC.ugFixed252(b,team,ctx,start,seed,seq,false,proof);
    const trace=PCC.ugFixed252(b,team,ctx,start,seed,seq,true);
    assert(plain&&trace&&proof.mask>=1&&proof.mask<64);
    const {trace:hp,...metrics}=trace;
    assert.deepEqual(metrics,plain);
    const cached={};
    assert.deepEqual(PCC.ugFixed252(b,team,ctx,start,seed,seq,false,cached),plain);
    assert.deepEqual(cached,proof);
    checked++;
    return {plain,hp,mask:proof.mask};
  });
  for(const [a,r] of actual.entries())for(const [k,perm] of perms.entries()){
    const index=perms.findIndex(v=>v.every((x,t)=>perms[a][perm[t]]===x));
    const other=actual[index];
    probes++;
    if(!(r.mask&(1<<k))){
      if(r.plain.floor!==other.plain.floor||r.plain.seconds!==other.plain.seconds)different++;
      continue;
    }
    if(k===0)continue;
    shared++;
    assert.deepEqual(other.plain,r.plain);
    assert.equal(other.hp.length,r.hp.length);
    for(let at=0;at<r.hp.length;at++){
      const v=r.hp[at];
      assert.deepEqual(other.hp[at],[v[0],v[1+perm[0]],v[1+perm[1]],v[1+perm[2]]]);
      floors++;
    }
  }
}
assert(shared>0&&different>0);
console.log('PASS',checked,'orders',probes,'claims',shared,'shared',floors,'floor receipts',different,'different outcomes kept separate');

// Compare every prepared candidate against replaying seats individually.
// Change real combat attributes, the available friend and the departure stream.
const allSlots=PCC.ugFixed252,depth=PCC.ugDepth;
const noActors=args=>{args[2]={...args[2],ugActors689:null};return args};
function solveRoster(s,card,oneByOne,used){
  PCJ.setData({...D});
  let calls=0;
  if(oneByOne)PCC.ugDepth=(...args)=>depth(...noActors(args));
  PCC.ugFixed252=function(...args){
    calls++;
    return allSlots(...(oneByOne?noActors(args.slice(0,7)):args));
  };
  try{
    const responses=bases.map((team,i)=>PCJ.run({
      k:'ugPicker',bay:i,b:s.under.next[i],start:75,locked:bases[1-i],fixed252:true,offset252:i,turns689:2,
      lend440:{auto472:true,joint535:true,base:team,slot:-1,offers:card?[card]:[],rebalance689:bases[1-i]}
    },s,'reserve-real689'));
    const loans=new Map(card?[[guest,{...card,u:'f:helper:one'}]]:[]);
    const options=responses.map((r,i)=>PCP.loanTurns689({team:bases[i]},r,loans,[],null,s,i,2));
    const choice=PCP.jointDepartures689(options,{[offer.group]:used},{bases689:bases});
    assert.equal(choice?.checked689,2);
    assert(responses.every(r=>r.departures689?.length===2));
    if(!card||used>=3)assert.equal(choice.borrow,0);
    return {calls,result:{responses,options,choice}};
  }finally{PCC.ugFixed252=allSlots;PCC.ugDepth=depth}
}
let oldCount=0,newCount=0;
for(const [j,seq] of [0,1,43,44,44,0].entries()){
  const s={...snap,travelTo:['kanto','johto','hoenn','sinnoh','unova','kalos'],
    ugGoal:['depth','money','shards'][j%3],dexShiny:j===0?[]:[65,149,130],
    mons:[64602,149,130,384,68,445].map((i,k)=>({...mons[k],i,l:85+(k+j)%5,r:k%6,s:k%2,x:10+j*k})),
    under:{...snap.under,seq,plateOpen:true,plateRemaining252:j%3}};
  assert(PCC.candyRules(s).cap>90);
  const card=j===4?null:{...offer,l:93,s:1,sb:j%2?0:12,bonus:j===2?6:15};
  const used=j===3?3:1;
  const a=solveRoster(s,card,true,used),b=solveRoster(s,card,false,used);
  assert.deepEqual(b.result,a.result);
  assert(b.calls>0&&b.calls<=a.calls);
  oldCount+=a.calls;newCount+=b.calls;
}
assert(newCount<oldCount);
console.log('PASS all prepared options, actual tables, growth, friendship, quota and removal',oldCount,newCount);
