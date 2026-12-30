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
