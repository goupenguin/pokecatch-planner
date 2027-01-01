'use strict';
// A loan in bay 0 is useful only if bay 1 can actually take the released member.
const assert=require('node:assert/strict'),path=require('node:path');
global.self=global.window=global;
const src=path.resolve(process.env.PCP_XFER_BASE689||'.','chrome');
for(const f of ['core','joint-loans','combat-core569','engine-data570','calc','compute'])require(path.join(src,f+'.js'));
const D=Object.fromEntries(['species','ug','rewards','xp','live','taste','evo','bloc','moves','story'].map(k=>[k,require(path.join(src,'data',k+'.json'))]));
PCJ.setData(D);
const bases=[['a','b','c'],['d','e','f']],guest='lend440-x1';
const mons=[1,4,7,65,130,149].map((i,j)=>({i,u:'abcdef'[j],l:100,r:5,w:'box',b:[],s:0}));
const snap={seed:{id:'synthetic',since:17},mons,localUnder689:true,dexShiny:[],story:{unlocked:101,badges:['Forêt']},ugGoal:'depth',eventTeams:{},
  under:{day:PCP.ugDate(),used:{},sent:0,slots:[],next:['dark','flooded'],extra:1,regionBlocked:[],best:150,seq:4,seqKnown252:true}};
const offer={u:guest,i:248,l:100,r:5,s:0,bonus:15,borrowed:true,group:PCP.inputHash('helper')};
const local=new Map([[guest,{...offer,u:'f:helper:one'}]]);
let donor=99,recipient=170,draws=0,trials=0;
function value(team){
  const k=team.map(m=>m.u===guest?'x':m.u).sort().join('');
  return ({abc:100,def:100,abx:donor,cef:recipient})[k]||5;
}
PCC.ugDepth=PCC.ugDepthFast=(b,t,sh,start,n,seed,samples,meta)=>{
  const floor=value(t);trials+=n;
  for(let i=0;i<n;i++)samples.push(floor);
  if(meta)meta.seconds=floor*10;
  return floor;
};
PCC.ugFixed252=(b,t,sh,start,seed,seq)=>{
  const floor=value(t);draws++;
  return {floor,seq,seconds:floor*10};
};
function run(s,preferences=null,locked=false){
  const results=bases.map((team,i)=>{
    const other=bases[1-i];
    return PCJ.run({k:'ugPicker',bay:i,b:s.under.next[i],start:1,locked:other,fixed252:true,offset252:i,turns689:2,
      lend440:{auto472:true,joint535:true,priorityFriends:preferences,base:team,slot:-1,offers:[offer],
        rebalance689:locked&&i?other.filter(u=>u!=='c'):other}},s,'transfer689');
  });
  const probes=results.map((r,i)=>PCP.loanTurns689({team:bases[i]},r,local,[],null,s,i,2));
  const best=(used=0)=>PCP.jointDepartures689(probes,{[offer.group]:used},{bases689:bases,priorityGroups:preferences?.groups});
  return {results,probes,best};
}
for(const fixed of [false,true]){
  draws=trials=0;
  const s={...snap,localUnder689:fixed};
  const {results,best}=run(s);
  const counts=[draws,trials],picked=best();
  console.log(fixed?'fixed':'statistical',picked.gain,picked.picks.map(p=>p.team),counts);
  if(process.argv.includes('--baseline'))continue;
  assert(!results[0].borrow440&&!results[0].alternatives535,'a worse offer must never be a standalone loan');
  assert.equal(PCP.loanOptions535({team:bases[0]},results[0],local,[]).length,1);
  assert.deepEqual(counts,[fixed?144:0,2208],'same fights as 6.5.63');
  assert.equal(picked.gain,69);
  assert.equal(picked.picks[0].cmp.transfer689,true);
  assert.equal(picked.picks[0].cmp.better,false);
  const broken=structuredClone(results[0]),first=broken.departures689?.[0]||broken;
  assert(first.transfers689.length>0);
  const attach=()=>PCP.loanTurns689({team:bases[0]},broken,local,[],null,s,0,2);
  assert.throws(()=>PCP.loanTurns689({team:bases[0]},broken,new Map(),[],null,s,0,2),/好友/);
  first.transfers689[0].better=true;
  assert.throws(attach,/好友/);
  first.transfers689[0].better=false;
  first.transfers689[0].planned={...first.transfers689[0].planned,value:1};
  assert.throws(attach,/好友/);
  assert.equal(picked.borrow,1);
  assert.equal(picked.picks[0].cmp.after.floor,99);
  assert.equal(picked.picks[1].owned689.after.floor,170);
  assert.deepEqual(picked.order689,[0,1]);
  assert.equal(new Set(picked.picks.flatMap(p=>p.team)).size,6);
  assert.equal(best(2).gain,69);
  assert.equal(best(3).gain,0);
  assert.deepEqual([draws,trials],counts);
  assert.equal(run(s,null,true).best().gain,0,'an occupied member cannot transfer');
  assert.equal(run(s,{mode:'only',groups:['other']}).best().borrow,1);
  recipient=101;
  // Depth ties can improve secondary loot. Make all three dimensions tie
  // here, including the random-sample and local reward comparisons.
  const totals=PCP.ugLendTotals689;
  try{
    PCP.ugLendTotals689=(...args)=>({...totals(...args),value:1});
    assert.equal(run(s).best().borrow,0,'no loan for an exact tie');
  }finally{PCP.ugLendTotals689=totals}
  assert.equal(run(s).best().borrow,0,'same target depth saves the loan even with more side drops');
  recipient=105;donor=80;
  assert.equal(run(s).best().borrow,0,'a net loss is not a transfer');
  donor=99;
  recipient=100;
  assert.equal(run(s).best().borrow,0);
  recipient=170;
  donor=100;
  assert.equal(run(s).best().gain,70,'a tie in one bay can free the other bay’s best reserve');
  donor=99;
}
