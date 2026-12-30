'use strict';
// An independent small search checks all choice tuples and every departure.
// Releasing an owned member is a separate problem from its departure slot.
const assert=require('node:assert/strict');
global.self=global;
for(const f of ['core','joint-loans','combat-core569','engine-data570','calc','compute'])require('../chrome/'+f);
const permutations=a=>!a.length?[[]]:a.flatMap((v,i)=>permutations(a.filter((_,k)=>i!==k)).map(p=>[v,...p]));
const all=[0,1,2,3,4].map(n=>permutations(Array.from({length:n},(_,i)=>i)));
let nTest=0,cases=0;
const lex=(a,b)=>{for(let i=0;i<a.length;i++)if(Math.abs(a[i]-b[i])>1e-9)return a[i]-b[i];return 0};
function exhaustive(probes,used,bases,priority){
  const n=bases.length;
  let winner=null;
  const owner=new Map(bases.flatMap((team,i)=>team.map(u=>[u,i])));
  for(const order of all[n]){
    const choices=probes.map((p,i)=>p.turns689[order.indexOf(i)]);
    const tuples=choices.reduce((tuples,list)=>tuples.flatMap(prev=>list.map(r=>[...prev,r])),[[]]);
    nTest+=tuples.length;
    for(const t of tuples){
      const cards=t.flatMap(r=>r.team);
      if(new Set(cards).size<3*n)continue;
      if(['A','B'].some(g=>t.filter(r=>r.group===g).length+(used[g]||0)>3))continue;
      const schedulable=all[n].some(visit=>t.every((r,i)=>r.team.every(u=>!owner.has(u)||visit.indexOf(owner.get(u))<=visit.indexOf(i))));
      if(!schedulable)continue;
      const sum=f=>t.reduce((total,r)=>total+f(r),0);
      const v=[sum(r=>+priority.includes(r.group)),sum(r=>r.gain),sum(r=>r.floors),sum(r=>r.loot),
        -sum(r=>+!!r.group),-sum(r=>+!r.retained),-sum(r=>r.seconds)];
      if(!winner||lex(v,winner.v)>0)winner={v,order};
    }
  }
  return winner;
}
let state=21;
const rand=n=>{state=(1664525*state+1013904223)>>>0;return (state>>>6)%n};
const row=(team,gain=0,group='')=>({team,group,gain,floors:0,loot:0,seconds:5,retained:!group});
for(let i=0;i<360;i++){
  const n=i%3+2,bases=Array.from({length:n},(_,j)=>['x'+j,'y'+j,'z'+j]);
  const used={A:rand(4),B:rand(4)},priority=i%5?[]:['A'],unit=i%2?1:.125;
  const probes=bases.map((team,k)=>{
    const turns689=bases.map((_,turn)=>{
      const picks=[row(team,rand(5)*unit)];
      for(let h=0;h<2;h++){
        const g=rand(4)?(rand(2)?'A':'B'):'',who=rand(2)?(k+1)%n:k;
        const uid=g?'f:'+g+':'+rand(3):'reserve'+rand(3);
        const p=row([team[0],bases[who][1],uid],(rand(7)-2)*unit,g);
        Object.assign(p,{floors:rand(4)-2,loot:rand(3),retained:!rand(3),seconds:1+rand(3)});
        picks.push(p);
      }
      return picks;
    });
    return {turns689,choices:turns689[k]};
  });
  const base=JSON.stringify(probes);
  const w=exhaustive(probes,used,bases,priority);
  const r=PCP.jointDepartures689(probes,used,{bases689:bases,priorityGroups:priority,open689:rand(n)});
  assert.equal(r.checked689,all[n].length);
  assert.deepEqual(r.dispatch689,w.order);
  assert.equal(lex([r.priorityCount||0,r.gain,r.floors,r.loot,-r.borrow,-r.changed,-r.seconds],w.v),0);
  assert.equal(JSON.stringify(probes),base);
  cases++;
}
console.log('PASS departure search vs all tuples',cases,nTest);
const bases=[['x','y','z'],['p','q','r']];
const x=row(['x','y','f:L:1'],2,'L'),y=row(['p','q','z'],3);
const a=row(bases[0]),b=row(bases[1]);
const swap=[{turns689:[[a],[a,x]]},{turns689:[[b,y],[b]]}];
const pair=PCP.jointDepartures689(swap,{L:2},{bases689:bases,open689:1});
assert.deepEqual(pair.order689,[0,1]);
assert.deepEqual(pair.dispatch689,[1,0]);
assert.equal(pair.gain,5);
assert.deepEqual(PCP.jointDepartures689(swap,{L:3},{bases689:bases}).dispatch689,[0,1]);
assert.equal(PCP.jointDepartures689([swap[0],{choices:[b]}],{},{}),null);
assert.equal(PCP.jointLoans535([[a,{...a,seconds:1}],[b,{...b,seconds:null}]]).seconds,6);
const goal=(value,t)=>({value,floor:value,seconds:1,loot:{value},fixed252:{seq:3+t,night:false}});
const snap={seed:{id:8,since:55},localUnder689:true,dexShiny:[],story:{unlocked:101,badges:['Forêt']},ugGoal:'depth',eventTeams:{},
  under:{day:PCP.ugDate(),used:{},sent:1,slots:[],next:['dark','crystal'],extra:1,regionBlocked:[],best:150,seq:3,seqKnown252:true},
  mons:[1,4,7,65,130,149,376,445].map((i,j)=>({i,u:'abcdefgh'[j],w:'box',l:j<3?10:100,r:j<3?0:5,s:0,b:[]}))};
const fake=values=>({departures689:values.map((v,i)=>({compared514:{planned:goal(v,i)}}))});
const map=(data,i)=>PCP.loanTurns689({team:bases[i]},data,new Map(),[],'',snap,i,2);
const best=PCP.jointDepartures689([map(fake([1,10]),0),map(fake([4,2]),1)],{}, {bases689:bases});
assert.equal(best.gain,11);
assert.deepEqual(best.dispatch689,[1,0]);
const corrupt=fake([1,10]);corrupt.departures689[1].compared514.planned.fixed252.seq=3;
assert.throws(()=>map(corrupt,0),/出发顺序/);
const data=Object.fromEntries(['species','ug','rewards','xp','live','taste','evo','bloc','moves','story'].map(k=>[k,require('../chrome/data/'+k+'.json')]));
PCJ.setData(data);
const offer={u:'lend440-x',i:248,l:100,r:5,s:1,bonus:15,sb:20,borrowed:true};
const job={k:'ugPicker',bay:0,b:'dark',start:1,locked:['f','g','h'],fixed252:true,offset252:0,
  lend440:{auto472:true,joint535:true,rebalance689:['f','g','h'],base:['a','b','c'],slot:-1,offers:[offer]}};
let calls;
for(const method of ['ugDepth','ugDepthFast','ugFixed252']){
  const run=PCC[method];PCC[method]=function(...args){calls[method]++;return run.apply(this,args)};
}
const reset=()=>{calls={ugDepth:0,ugDepthFast:0,ugFixed252:0}};
const spin=(extra={},s=snap)=>PCJ.run({...job,...extra},s,'turns689');
reset();
const single=Array.from({length:4},(_,offset252)=>spin({offset252}));
const repeats=calls;
reset();
const batch=spin({turns689:4});
const metrics=r=>r.borrow440?.after||r.compared514?.after;
assert.equal(batch.departures689.length,4);
for(const [i,r] of batch.departures689.entries()){
  assert.deepEqual(metrics(r),metrics(single[i]));
  assert.deepEqual(r.borrow440?.team,single[i].borrow440?.team);
  assert.equal(metrics(r).fixed252.seq,snap.under.seq+i);
}
assert(calls.ugDepth<=repeats.ugDepth/4);
assert.equal(calls.ugDepthFast,repeats.ugDepthFast/4);
assert.equal(calls.ugFixed252,repeats.ugFixed252);
console.log('PASS reused screening, all trial counts, individual replays',repeats,calls);
assert.equal(spin({turns689:4,lend440:{...job.lend440,offers:[]}}).departures689.length,4);
for(const patch of [{localUnder689:false},{eggServer:true},{under:{...snap.under,seqKnown252:false}},{under:{...snap.under,seq:Number.MAX_SAFE_INTEGER}}])
  assert.equal(spin({turns689:4},{...snap,...patch}).departures689,undefined);
let ticks=0;
PCJ.setCancel(()=>++ticks>30);
const cancelled=spin({turns689:4});
assert(cancelled.budgetLimited&&!cancelled.departures689);
PCJ.setCancel(null);
assert.equal(spin({turns689:4}).departures689.length,4);
console.log('PASS true total gain, different pickup and dispatch order, no offers, unknown and stale sequence, cancel and restart');