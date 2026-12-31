'use strict';
// Only screened trios, synthetic trainers and the public reward table.
const assert=require('node:assert/strict');
global.self=global.window=global;
for(const f of ['core','joint-loans','combat-core569','engine-data570','calc','compute'])require('../chrome/'+f);
const D=Object.fromEntries('species ug rewards story xp live taste evo bloc moves'.split(' ').map(k=>[k,require('../chrome/data/'+k+'.json')]));
PCJ.setData(D);
const group=PCP.inputHash('helper'),priorityGroups=[group],base=['a','b','c'];
const guest={u:'lend440-x',i:248,l:95,r:4,s:0,bonus:6,borrowed:true,group};
const local=new Map([[guest.u,{...guest,u:'f:helper:one'}]]);
const s={client640:true,localUnder689:true,seed:{id:'yield-test',since:12},story:{chapter:100,unlocked:101,badges:['Maître Kalos']},
  travelTo:['kanto','johto','hoenn','sinnoh','unova','kalos'],dexShiny:[],eventTeams:{},ugGoal:'mega',ugGem745:'dragon',ugStart:150,
  under:{day:PCP.ugDate(),sent:7,seq:977,seqKnown252:true,extra:1,used:{},best:392,regionBlocked:[],
    opened4:0,geodes:[0,0,0,0,6],slots:[],next:['ossuary','meteor']},
  mons:[445,149,373].map((i,j)=>({u:base[j],i,l:100,r:5,s:0,w:'box',x:0}))};
const job={k:'ugPicker',bay:0,b:'ossuary',start:150,locked:[],fixed252:true,offset252:0,
  lend440:{auto472:true,joint535:true,rebalance689:[],base,slot:-1,offers:[guest],priorityFriends:{mode:'prefer',groups:priorityGroups}}};
const metric=p=>p.cmp?.after||p.owned689?.after||p.planned689;
const result=PCJ.run(job,s,'gem763');
const probe=PCP.loanTurns689({team:base},result,local,[],'',s,0,1);
const target=PCP.gemTarget745(s,D.rewards.top);
assert.deepEqual(result.gem745,target);
for(const patch of [{eggServer:true},{localUnder689:false},{ugGoal:'legend'},{ugGem745:''},{ugGem745:'poison'}])
  assert.equal(PCJ.run(job,{...s,...patch},'gem763').gem745,undefined);
assert.equal(target.hits[0],7);
assert.deepEqual(probe.choices.map(p=>[metric(p).floor,metric(p).fixed252.loot.geo[4]]),[[190,1],[189,0],[189,0]]);
const solve=(gem745,goal='mega',p=probe)=>PCP.jointDepartures689([p],{},{bases689:[base],priorityGroups,goal,gem745});
const legacy=solve(null);
assert.equal(legacy.borrow,1);
assert.equal(metric(legacy.picks[0]).value,0);
const secured=solve(target);
assert.equal(secured.borrow,0,'keep the 190th floor, which unlocks the seventh opening');
assert.deepEqual(secured.picks[0].team,base);
assert.equal(metric(secured.picks[0]).fixed252.loot.geo[4],1);
for(const g of [{...target,state:'unknown'},{...target,state:'other'},{...target,own:7},{...target,own:5},
  {...target,hits:[]},{...target,hits:[1,3,8]},null]){
  assert.deepEqual(solve(g).picks,legacy.picks);
}
assert.deepEqual(solve(target,'legend'),legacy);
const partial=structuredClone(probe);
delete partial.choices.at(-1).cmp.after.fixed252.loot;
assert.equal(solve(target,'mega',partial).borrow,1,'one missing draw disables the objective for the batch');
console.log('PASS UG763 actual local replay, dragon opening 7, stock 6, owned 190/1 vs priority 189/0; ties and unknown remain unchanged');

// Walk every departure and legal row independently. Consume plates in
// departure order and count hits only after the last team has been chosen.
let seed=763,examined=0,changed=0;
const random=n=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)>>>7)%n;
const vector=(picks,g)=>{
  const sum=fn=>picks.reduce((a,p)=>a+fn(p),0),end=g.own+sum(p=>metric(p).fixed252.loot.geo[4]);
  return [g.hits.filter(i=>i>g.own&&i<=end).length,sum(p=>+(p.group===group)),sum(p=>metric(p).value),
    sum(p=>metric(p).floor),sum(p=>metric(p).loot.value),-sum(p=>+!!p.group),-sum(p=>+!p.retained),-sum(p=>p.seconds)];
};
const compare=(a,b)=>a.map((v,i)=>v-b[i]).find(x=>x)||0;
function enumerate(probes,used,g){
  let best;
  const picks=[],order=[],taken=new Set(),counts={...used};
  function visit(left){
    const t=order.length;
    if(t===probes.length){
      examined++;
      const score=vector(picks,g);
      if(!best||compare(score,best.score)>0)best={score,order:order.slice()};
      return;
    }
    for(const [i,p] of probes.entries())if(!order.includes(i)){
      order.push(i);
      for(const r of p.plates689?.[t][left]||p.turns689[t]){
        if(r.team.some(u=>taken.has(u))||r.group&&counts[r.group]>=3)continue;
        picks[i]=r;
        for(const u of r.team)taken.add(u);
        if(r.group)counts[r.group]++;
        visit(left-metric(r).loot.plate);
        if(r.group)counts[r.group]--;
        for(const u of r.team)taken.delete(u);
      }
      order.pop();
    }
  }
  visit(probes[0].supply689||0);
  return best;
}
for(let trial=0;trial<120;trial++){
  const n=2+trial%3,supply=(trial>>2)%3,bases=Array.from({length:n},(_,i)=>['a'+i,'b'+i,'c'+i]);
  const used={[group]:random(4),other:random(4)},g={...target,own:4,hits:[1,4,5+random(3),8,10]};
  const probes=bases.map((team,i)=>{
    function rows(t,left){
      return ['',group,'other'].map((key,j)=>{
        const plate=left?random(2):0,value=random(3),floor=150+random(4),seconds=1+random(3);
        const x={value,floor,seconds,loot:{value:random(4),plate},fixed252:{seq:37+t,loot:{seq:37+t,geo:[0,0,0,0,value]}}};
        return {team:key?[team[0],team[1],'f:'+key+':'+random(3)]:team,group:key,
          gain:value,floors:floor,loot:x.loot.value,seconds,retained:!random(3),...(j?{cmp:{after:x}}:{planned689:x})};
      });
    }
    const turns689=bases.map((_,t)=>rows(t,supply));
    return {turns689,choices:turns689[i],...(supply?{supply689:supply,
      plates689:bases.map((_,t)=>Array.from({length:t?supply:0},(_,left)=>rows(t,left)))}:{})};
  });
  const copy=structuredClone(probes),want=enumerate(probes,used,g),opts={priorityGroups,bases689:bases,goal:'mega'};
  const prior=PCP.jointDepartures689(probes,used,opts);
  const best=PCP.jointDepartures689(probes,used,{...opts,gem745:g});
  assert.deepEqual(vector(best.picks,g),want.score);
  assert.deepEqual(best.dispatch689,want.order);
  assert.equal(best.earned763,want.score[0]);
  assert.deepEqual(probes,copy);
  if(want.score[0]>vector(prior.picks,g)[0])changed++;
  if(supply){
    delete copy[0].plates689[1][0].at(-1).cmp.after.fixed252.loot.geo[4];
    assert.deepEqual(PCP.jointDepartures689(copy,used,{...opts,gem745:g}),PCP.jointDepartures689(copy,used,opts));
  }
}
assert(changed>0);
console.log('PASS UG763 vs independent enumeration, 120 batches, legal tuples',examined,'improved',changed);
