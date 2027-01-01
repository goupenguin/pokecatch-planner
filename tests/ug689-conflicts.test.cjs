'use strict';
// The same unassigned owned member can improve two bays. A loan that loses
// the single-bay comparison can still win once we assign that member once.
const assert=require('node:assert/strict');
global.self=global.window=global;
for(const f of ['core','joint-loans','combat-core569','engine-data570','calc','compute'])require('../chrome/'+f+'.js');
const D=Object.fromEntries(['species','ug','rewards','xp','live','taste','evo','bloc','moves','story'].map(k=>[k,require('../chrome/data/'+k+'.json')]));
PCJ.setData(D);
const day=PCP.ugDate(),bases=[['a','b','c'],['d','e','f']],seq=4,guest='lend440-guest';
const roster=[1,4,7,65,130,149,376].map((i,j)=>({i,u:'abcdefg'[j],l:90,r:5,w:'box',b:[],s:0}));
const snap={seed:{id:'synthetic',since:1},mons:roster,dexShiny:[],story:{unlocked:101,badges:['Forêt']},ugGoal:'depth',eventTeams:{},
  under:{day,used:{},sent:0,slots:[],next:['dark','flooded'],extra:1,regionBlocked:[],best:150,seq,seqKnown252:true}};
const offer={u:guest,i:248,l:100,r:5,s:0,bonus:15,borrowed:true,group:'friend'};
const local=new Map([[guest,{...offer,u:'f:friend:one'}]]);
const group=PCP.inputHash('friend');
let draws=0,fights=0,loanDepth=80,second=5;
const value=team=>{
  const k=team.map(m=>m.u===guest?'x':m.u).sort().join('');
  return ({abc:50,abg:90,abx:loanDepth,abh:second,def:50,deg:100})[k]||5;
};
PCC.ugDepth=PCC.ugDepthFast=(b,t,sh,start,n,seed,samples,meta)=>{
  fights+=n;
  const f=value(t);
  for(let i=0;i<n;i++)samples.push(f);
  if(meta)meta.seconds=f*10;
  return f;
};
PCC.ugFixed252=(b,t,sh,start,seed,idx)=>{
  draws++;
  const floor=value(t);
  return {floor,seq:idx,seconds:floor*10};
};
const run=(i,fixed,joint=true,priorityFriends=null,extra={})=>{
  const s={...snap,localUnder689:fixed,...extra};
  const work={k:'ugPicker',bay:i,b:s.under.next[i],start:1,locked:bases[1-i],fixed252:fixed,offset252:i,turns689:2,
    lend440:{auto472:true,joint535:joint,priorityFriends,base:bases[i],slot:-1,offers:[offer],...(joint?{rebalance689:bases[1-i]}:{})}};
  return PCJ.run(work,s,'conflicts689');
};
for(const fixed of [false,true]){
  const state={...snap,localUnder689:fixed};
  const results=bases.map((_,i)=>run(i,fixed));
  const pool=results.map((r,i)=>PCP.loanTurns689({team:bases[i]},r,local,[],null,state,i,2));
  assert.equal(results[0].borrow440,undefined,'the standalone winner is still the owned upgrade');
  assert.equal(results[0].compared514.before.floor,90);
  const before=[fights,draws];
  const joint=(used=0)=>PCP.jointDepartures689(pool,{[group]:used},{bases689:bases});
  const chosen=joint();
  console.log(fixed?'fixed':'statistical','two bays, gain',chosen?.gain,'lineups',chosen?.picks.map(p=>p.team.join(',')));
  assert.equal(chosen.gain,80,'use the loan in one bay to free the best reserve for the other');
  assert.equal(chosen.picks[0].cmp.after.floor,80);
  assert.equal(chosen.picks[0].cmp.planned.floor,50);
  assert(chosen.picks[1].team.includes('g'));
  assert.equal(chosen.borrow,1);
  assert.equal(joint(2).gain,80);
  assert.equal(joint(3).gain,50);
  assert.equal(new Set(chosen.picks.flatMap(row=>row.team)).size,6);
  assert.deepEqual([fights,draws],before,'selection cannot replay fights');
  if(fixed)assert.equal(chosen.checked689,2);
  assert.throws(()=>PCP.loanTurns689({team:bases[0]},results[0],new Map(),[],null,state,0,2),/好友/);
  const stale=structuredClone(results[0]);
  const data=stale.departures689?.[0]||stale;
  data.alternatives535[0].planned={...data.alternatives535[0].planned,floor:500};
  assert.throws(()=>PCP.loanTurns689({team:bases[0]},stale,local,[],null,state,0,2),/好友/);
  const single=run(0,fixed,false);
  assert(!single.borrow440&&!single.alternatives535);
}
loanDepth=40;
assert(!run(0,false).alternatives535,'do not add a loan worse than the original plan');
// A favorite cannot take a standalone seat from a stronger reserve. A useful
// fallback still belongs in the batch when two bays compete for that reserve.
loanDepth=60;
assert.deepEqual(run(0,false,true,{mode:'prefer',groups:['friend']}),run(0,false));
assert.deepEqual(run(0,false,true,{mode:'only',groups:['friend']}),run(0,false));
assert.deepEqual(run(0,false,true,{mode:'only',groups:['other']}),run(0,false));
loanDepth=79;
assert(!run(0,false,true,{mode:'prefer',groups:['friend']}).borrow440);
loanDepth=40;second=77;
for(const fixed of [false,true]){
  const extra={mons:[...roster,{...roster[0],i:445,u:'h'}]},state={...snap,localUnder689:fixed,...extra};
  const pool=bases.map((team,i)=>PCP.loanTurns689({team},run(i,fixed,true,null,extra),local,[],null,state,i,2));
  const actual=PCP.jointDepartures689(pool,{[group]:3},{bases689:bases});
  assert.equal(actual.gain,77,'second owned alternative avoids the shared reserve');
  assert.equal(actual.borrow,0);
  assert(actual.picks[0].team.includes('h')&&actual.picks[1].team.includes('g'));
}
console.log('PASS constrained support, ordinary and fixed routes, exhausted quota, withdrawn or stale card, priority, next-best reserve');

// Read each row once when preparing all 24 departure choices. Never share
// this cache with the next solve after a player's quota or priority changes.
const four=Array.from({length:4},(_,i)=>['m'+i,'n'+i,'p'+i]);
function build(kind,track){
  return four.map((team,i)=>({turns689:four.map((_,t)=>Array.from({length:21},(_,j)=>{
    const g=j>4?'G'+(j%5):'';
    const uid=g?'f:'+g+':'+(kind===2?i+':':'')+j:'r'+i+':'+j;
    const gain=kind===2?0:((j+2)*(t+3)+7*i)%19+(kind===1&&t===1&&i===1?j/9:0);
    const r={team:j?[team[0],team[1],uid]:team,group:g,gain,floors:gain,loot:kind===2?0:j%4,seconds:4,retained:!j};
    if(track)Object.defineProperty(r,'group',{get(){track.rows++;return g}});
    return r;
  }))}));
}
const comparable535=x=>{const y=structuredClone(x);for(const k of ['globalGate535','ownedBaseline535','mixedCandidate535'])delete y?.[k];return y};
function check(fn,kind,legacy=false){
  const track={rows:0},probes=build(kind,track),used={G0:2,G1:1},opts={bases689:four,priorityGroups:['G0']};
  const a=fn(probes,used,opts),count=track.rows;
  assert.equal(a.checked689,24);
  if(!legacy)assert.equal(a.priorityCount,undefined);
  used.G0=3;
  const b=fn(probes,used,opts);
  if(!legacy)assert.equal(b.priorityCount,undefined);
  assert(!b.picks.some(p=>p.group==='G0'));
  opts.priorityGroups=['G1'];
  const c=fn(probes,used,opts);
  if(!legacy)assert.deepEqual(c,b);
  return {count,outputs:[a,b,c].map(comparable535)};
}
for(let k=0;k<3;k++)assert.equal(check(PCP.jointDepartures689,k).count,16*21);
console.log('PASS 16 lists, 336 rows, fresh daily limit and priority, integer, mixed and tied bounds');
if(process.argv.includes('--perf')){
  const old={};
  const code=require('node:child_process').execFileSync('git',['show','f6c94dba:chrome/joint-loans.js'],{windowsHide:true,encoding:'utf8'});
  new Function('PCP',code)(old);
  const fns=[old.jointDepartures689,PCP.jointDepartures689];
  for(let k=0;k<4;k++){
    const [a,b]=fns.map((fn,i)=>check(fn,k,!i));
    const probes=build(k),times=[[],[]],opts={bases689:four,priorityGroups:[]},used={G0:2,G1:1};
    const repeat=k===3?60:3;
    const now=fns[1](probes,used,opts),before=fns[0](probes,used,opts);
    assert.equal(now.gain,before.gain);assert(now.borrow<=before.borrow);
    const measure=(i,n)=>{
      const fn=fns[i],t=performance.now();
      for(let j=0;j<n;j++)fn(probes,used,opts);
      return performance.now()-t;
    };
    for(const i of [0,1])measure(i,repeat);
    for(let r=0;r<7;r++)for(const i of r%2?[1,0]:[0,1])times[i].push(measure(i,repeat));
    const m=times.map(a=>a.sort((x,y)=>x-y)[3]);
    console.log('PERF',k,'row preparation',a.count,b.count,repeat,'batches median ms',m.map(x=>+x.toFixed(2)),'ratio',+(m[1]/m[0]).toFixed(3));
  }
}
