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
    if(s.under.plateRemaining252>0&&t>0)assert.equal(x.fixed252.platesLeft689,left);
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
const exhausted=solve(mk(0));
const single=solve(mk(1));
assert.deepEqual(single.calls,exhausted.calls);
