'use strict';
// Synthetic save. Fight results use the same public client tables for each supply.
const assert=require('node:assert/strict'),path=require('node:path');
global.self=global;
const root=path.resolve(process.env.PCP_PLATES_BASE||'.','chrome');
for(const f of ['core','joint-loans','combat-core569','engine-data570','calc','compute'])require(path.join(root,f+'.js'));
const D=Object.fromEntries(['species','ug','rewards','xp','live','taste','evo','bloc','moves','story'].map(k=>[k,require(path.join(root,'data/'+k+'.json'))]));
PCJ.setData(D);
const day=PCP.ugDate(),start=150;
const groups=['dark','ancient','crystal','flooded'];
const ids=[64602,373,716,248,381,445,376,483,130,149,382,384];
const mons=ids.map((i,j)=>({i,u:'m'+j,l:100,r:5,w:'box',b:[],s:+(j%3===1)}));
const bases=groups.map((_,i)=>mons.slice(i*3,i*3+3).map(m=>m.u));
const guests=[6,15].map((bonus,j)=>({u:'lend440-g'+j,i:[248,445][j],s:1,l:100,r:5,borrowed:true,bonus,sb:12,group:PCP.inputHash('g'+j)}));
const local=new Map(guests.map((m,i)=>[m.u,{...m,u:'f:g'+i+':slot'}]));
const mk=(left,goal='legend',seq=0)=>({seed:{id:1,since:2},localUnder689:true,story:{unlocked:101,badges:['Forêt']},
  travelTo:['kanto','johto','hoenn','sinnoh','unova','kalos'],dexShiny:[],eventTeams:{},mons,ugGoal:goal,
  under:{day,used:{},sent:0,extra:3,slots:[],regionBlocked:[],next:groups,best:170,seq,seqKnown252:true,plateOpen:true,plateRemaining252:left}});
const job=(i,extra={})=>{
  const locked=bases.filter((_,j)=>i!==j).flat();
  return {k:'ugPicker',bay:i,b:groups[i],start,locked,fixed252:true,offset252:i,turns689:4,
    lend440:{auto472:true,joint535:true,base:bases[i],slot:-1,offers:guests,rebalance689:locked,...extra}};
};
const evalBay=(s,i,patch)=>PCJ.run(job(i,patch),s,'plates689');
const counted={};
for(const name of ['ugDepth','ugDepthFast','ugFixed252']){
  const call=PCC[name];
  PCC[name]=function(...args){counted[name]=(counted[name]||0)+1;return call.apply(this,args)};
}
const get=x=>x.cmp?.after||x.owned689?.after||x.planned689;
const planned=r=>r.borrow440?.planned||r.compared514?.planned;
function solve(s,used={},prefs){
  for(const k in counted)counted[k]=0;
  const results=bases.map((team,i)=>evalBay(s,i,prefs?{priorityFriends:prefs}:{}));
  const probes=results.map((r,i)=>PCP.loanTurns689({team:bases[i]},r,local,[],null,s,i,4));
  const best=PCP.jointDepartures689(probes,used,{bases689:bases,priorityGroups:prefs?.groups});
  assert.equal(best?.checked689,24);
  const picks=best.dispatch689.map(i=>best.picks[i]);
  const original=results.map((r,i)=>planned(r.departures689[i]));
  const chain=xs=>PCP.ugPreviewChain(s,xs.map(x=>({start,last:x.floor})));
  const actual=chain(picks.map(get)),ref=chain(original);
  let total=0,left=s.under.plateRemaining252;
  const price=(x,loot,bonus)=>{
    const ev=PCC.ugLootEV(x.floor,start,s.under);
    for(const [i,n] of loot.geo.entries())ev['geode'+i]=n;
    return PCP.ugLendPayout440(s.ugGoal,{...ev,...loot.totals252},x.floor,bonus);
  };
  for(const [t,p] of picks.entries()){
    const x=get(p),roll=x.fixed252.loot;
    assert(roll,'missing draw at departure '+(t+1)+' with '+left+' plates left');
    assert.deepEqual(roll,actual[t]);
    if(s.under.plateRemaining252>0)assert.equal(x.fixed252.platesLeft689,left);
    left-=roll.plateRolls;
    const v=price(x,actual[t],p.cmp?.bonus||0);
    assert.equal(x.value,v);
    assert.equal(x.loot.money,actual[t].totals252.money*(1+(p.cmp?.bonus||0)/100));
    assert.equal(x.loot.plate,actual[t].plateRolls);
    total+=v-price(original[t],ref[t],0);
  }
  assert(Math.abs(best.gain-total)<1e-8,'total must be relative to original trip order after depletion');
  console.log('PASS supply',s.under.plateRemaining252,s.ugGoal,'gain',best.gain,'order',best.dispatch689.join(','),'used',actual.map(x=>x.plateRolls).join(','),'calls',JSON.stringify(counted));
  return {probes,results,best,calls:{...counted}};
}
if(process.argv.includes('--measure')){
  let prices=0,totals=0;
  for(const [name,count] of [['ugLendPayout440',()=>prices++],['ugLendTotals689',()=>totals++]]){
    const original=PCP[name];
    if(original)PCP[name]=(...args)=>{count();return original(...args)};
  }
  const report=[];
  for(const left of [1,3,17,0]){
    const s=mk(left,'money');
    const times=[];
    let gain=null;
    for(let j=0;j<9;j++){
      for(const k in counted)counted[k]=0;
      prices=totals=0;
      const start=performance.now();
      const probes=bases.map((team,i)=>PCP.loanTurns689({team},evalBay(s,i),local,[],null,s,i,4));
      const best=PCP.jointDepartures689(probes,{},{bases689:bases});
      times.push(performance.now()-start);
      assert.equal(best.checked689,24);
      if(j)assert.equal(gain,best.gain);
      gain=best.gain;
    }
    report.push({left,prices,totals,first:times[0],ms:times.slice(1).sort((a,b)=>a-b)[4],gain,...counted});
  }
  console.log(JSON.stringify(report));
  return;
}
// The vector path must match each scalar without multiplying plates,
// geodes or fossils. The composite value always protects fossil prices.
for(const bonus of [0,3,6,10,15])for(const f of [149,150,151,230,350,572.75]){
  const ev=PCC.ugLootEV(f,start,mk(1).under),r=PCP.ugLendTotals689(ev,bonus);
  for(const k of ['money','shards','rare','exp','berry','evo','plate','fossil','value'])
    assert.equal(r[k],PCP.ugLendPayout440(k,ev,f,bonus));
  assert.equal(r.legend,ev.geode3);
  assert.equal(r.mega,ev.geode4);
  assert.equal(r.geodes,ev.geode0+ev.geode1+ev.geode2+ev.geode3+ev.geode4);
}
const exhausted=solve(mk(0));
const single=solve(mk(1));
assert.deepEqual(single.calls,exhausted.calls);

// Independent DFS. Always consume plates in departure order. Compare all
// legal tuples in the actual screened pools, without any priority bounds.
let examined=0;
function exhaustive({probes,best},used={},priority=[]){
  const owner=new Map(bases.flatMap((team,i)=>team.map(u=>[u,i])));
  const order=[],picks=[],taken=new Set(),quota={...used};
  const left=probes[0].supply689;
  let winner;
  function feasible(){
    const locked=new Set([0,1,2,3]);
    while(locked.size){
      const i=[...locked].find(i=>picks[i].team.every(u=>owner.get(u)===i||!locked.has(owner.get(u))));
      if(i==null)return false;
      locked.delete(i);
    }
    return true;
  }
  function vector(rows){
    const sum=f=>rows.reduce((v,r)=>v+f(r),0);
    return [sum(p=>+priority.includes(p.group)),sum(p=>get(p).value),sum(p=>get(p).floor),sum(p=>get(p).loot.value),
      -sum(p=>+!!p.group),-sum(p=>+!p.retained),-sum(p=>get(p).seconds)];
  }
  const cmp=(a,b)=>a.map((v,i)=>v-b[i]).find(x=>Math.abs(x)>1e-9)||0;
  function visit(left){
    const t=order.length;
    if(t===4){
      examined++;
      if(!feasible())return;
      const v=vector(picks);
      if(!winner||cmp(v,winner.v)>0)winner={v,order:order.slice()};
      return;
    }
    for(let i=0;i<4;i++){
      if(order.includes(i))continue;
      const probe=probes[i],pool=probe.plates689[t][left]||probe.turns689[t];
      order.push(i);
      for(const p of pool){
        const g=p.group;
        if(g&&quota[g]>=3||p.team.some(u=>taken.has(u)))continue;
        picks[i]=p;for(const u of p.team)taken.add(u);
        if(g)quota[g]=(quota[g]||0)+1;
        visit(left-get(p).loot.plate);
        if(g)quota[g]--;
        for(const u of p.team)taken.delete(u);
      }
      order.pop();
    }
  }
  visit(left);
  assert.equal(cmp(vector(best.picks),winner.v),0);
  assert.deepEqual(best.dispatch689,winner.order);
}
exhaustive(single);
const used={[guests[0].group]:2,[guests[1].group]:3},prefs={groups:[guests[0].group],mode:'prefer'};
for(const [left,goal,seq] of [[1,'money',0],[1,'plate',0],[1,'rare',2],[3,'money',0],[2,'shards',4],[17,'legend',0],[2,'legend',1],[1,'depth',0]]){
  const s=mk(left,goal,seq),r=solve(s);
  exhaustive(r);
  const refs=JSON.stringify(r.probes);
  const best=PCP.jointDepartures689(r.probes,used,{bases689:bases,priorityGroups:prefs.groups});
  exhaustive({...r,best},used,prefs.groups);
  assert.equal(JSON.stringify(r.probes),refs,'quota runs may not alter prepared choices');
  if(goal==='money'&&left===1)assert.equal(get(r.best.picks[r.best.dispatch689[0]]).loot.plate,1);
}
exhaustive(solve(mk(1,'money'),used,prefs),used,prefs.groups);
const only={mode:'only',groups:['absent']};
const blocked=solve(mk(2,'money'),{},only);
assert.equal(blocked.best.borrow,0);
assert(blocked.best.picks.every(p=>!p.cmp));
const online={...mk(1),localUnder689:false,eggServer:true};
for(const s of [online,{...mk(1),under:{...mk(1).under,seqKnown252:false}}]){
  const r=evalBay(s,0);
  assert(!r.departures689&&!r.supply689&&!planned(r).fixed252);
  const own=evalBay(s,0,{priorityFriends:only});
  assert(own.compared514?.planned&&!own.borrow440&&!own.alternatives535);
}
const stale=structuredClone(single.results[0]);
const reload=()=>PCP.loanTurns689({team:bases[0]},stale,local,[],null,mk(1),0,4);
stale.supply689=2;
assert.throws(reload,/石板/);
stale.supply689=1;
const turn=stale.departures689.find((r,i)=>i&&r.plates689.length);
turn.plates689=undefined;
assert.throws(reload,/石板/);
const broken=structuredClone(single.results[1]);
planned(broken.departures689[0]).fixed252.loot.plateRolls=2;
assert.throws(()=>PCP.loanTurns689({team:bases[1]},broken,local,[],null,mk(1),1,4),/石板/);
console.log('PASS depletion, priorities, verified turns, no offers, unknown rolls, original baseline, exhaustive tuples',examined);

// Only static reward rates can share a table. No draws, members or
// friendship factors may be carried over to an unrelated comparison.
const ev=PCC.ugLootEV;
let prior;
for(const [left,open,mega,start] of [[1,true,true,150],[0,true,true,150],[0,false,true,150],
  [0,false,false,150],[0,false,false,75],[1,true,false,75],[1,true,true,150]]){
  const opts={plateRemaining252:left,plateOpen:open,megaReady:mega};
  const current=ev(270,start,opts,true);
  assert.notEqual(current,prior);
  prior=current;
  for(const floor of [0,1,74,75,149,150,205,270,370,572,999,1000]){
    const rates=ev(floor,start,opts,true);
    assert(Object.isFrozen(rates));
    assert.equal(rates,ev(floor,start,opts,true));
    const mutable=ev(floor,start,opts);
    assert.deepEqual(rates,mutable);
    mutable.money=-1;
    assert.notEqual(rates.money,mutable.money);
  }
}
console.log('PASS isolated rates across starting floors, plate pool and Mega availability');
