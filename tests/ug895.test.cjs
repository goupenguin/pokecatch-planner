'use strict';
// One open, editable bay. Compare against the actual trio, not an old plan.
// Controlled payout functions isolate the decision; real-engine comparisons follow.
const assert=require('node:assert/strict');
global.self=global;
for(const f of ['core','calc','compute'])require('../chrome/'+f+'.js');
const data=Object.fromEntries(['species','ug','rewards','xp','live','taste','evo','bloc','moves'].map(k=>[k,require('../chrome/data/'+k+'.json')]));
PCJ.setData(data);
const saved=['d','a','e'],suggested=['a','b','c'],day=PCP.ugDate();
const snap={seed:{id:19,since:5},story:{unlocked:101,badges:[]},ugGoal:'money',eventTeams:{'under:0':saved},
  under:{day,used:{},sent:1,slots:[],next:['flooded','ancient'],extra:1,regionBlocked:[],best:150},
  mons:[1,4,7,65,130].map((i,j)=>({i,u:'abcde'[j],w:'box',l:20,r:1,s:0}))};
const loan={u:'lend440-x',i:149,l:100,r:5,s:1,bonus:0,borrowed:true};
const selected={...loan,selected:true},held=['a',selected.u,'e'];
function run(current=saved,offers=[loan],opts={}){
 const {base=suggested,locked=[],bay=0,under=snap.under,mons=snap.mons,slot=-1}=opts;
 return PCJ.run({k:'ugPicker',bay,b:'flooded',start:1,locked,
   lend440:{auto472:true,current,base,slot,offers}},
   {...snap,under,mons,eventTeams:{'under:0':current}},'ug895');
}
const original={ugDepth:PCC.ugDepth,ugDepthFast:PCC.ugDepthFast,ugLootEV:PCC.ugLootEV};
let price=()=>10,checks=0;
const check=(name,fn)=>{fn();checks++;console.log('PASS',name)};
const baseline=out=>out.chosen535||out.borrow440?.team||suggested;
try{
  const full=[];
  PCC.ugDepth=PCC.ugDepthFast=(b,team,sh,start,n,seed,samples)=>{
    const key=team.map(m=>m.u).join('/');
    if(n===96)full.push(key);
    const f=price(key);
    for(let i=0;i<n;i++)samples.push(f);
    return f;
  };
  PCC.ugLootEV=money=>({money});
  check('strictly better actual team beats stale plan and mediocre loan',()=>{
    price=key=>key==='d/a/e'?70:key.includes(loan.u)?50:20;
    const out=run();
    assert.deepEqual(baseline(out),saved);
    assert(full.includes('d/a/e'));
    assert.equal(out.compared514.before.value,70);
  });
  check('an equal score does not spend a loan or reorder an owned trio',()=>{
    price=()=>30;
    assert.deepEqual(baseline(run()),saved);
  });
  check('invalid old recommendation cannot discard a verified current team',()=>{
    assert.deepEqual(baseline(run(saved,[loan],{base:['c','c','c']})),saved);
  });
  check('strictly stronger own team can replace a weaker preset',()=>{
    price=key=>key==='d/e/b'?70:20;
    const out=run();
    assert.deepEqual(baseline(out),['d','e','b']);
    assert.equal(out.compared514.before.value,70);
  });
  check('a different order needs a measured gain, not just a matching set',()=>{
    price=key=>key==='d/e/a'?70:20;
    assert.deepEqual(baseline(run()),['d','e','a']);
  });
  check('a stronger guest improves the current team',()=>{
    price=key=>key.includes(loan.u)?80:key==='d/a/e'?70:10;
    const out=run();
    assert(baseline(out).includes(loan.u));
    assert.equal(out.borrow440.before.value,70);
    assert.equal(out.borrow440.after.value,80);
  });
  check('the currently held guest wins a tie without a new loan',()=>{
    price=()=>30;
    assert.deepEqual(baseline(run(held,[selected])),held);
  });
  check('a strictly better own team may release a guest',()=>{
    price=key=>key.includes(loan.u)?10:20;
    const out=run(held,[selected]);
    assert.deepEqual(baseline(out),suggested);
    assert(!out.borrow440);
  });
  check('stale, unknown, duplicate and unsupported slots never receive a replacement',()=>{
    for(const [ids,list,opts] of [[held,[loan]],[[loan.u,'a','a'],[selected]],
      [saved,[loan],{locked:['d']}],[['a','d','gone'],[loan]],[held,[{...selected,i:999999}]]]){
      const row=run(ids,list,opts);
      assert(row.unverified507&&!row.chosen535&&!row.borrow440);
    }
  });
  check('an expedition in progress or a spent day cannot be re-applied',()=>{
    for(const under of [{...snap.under,sent:9},{...snap.under,slots:[{bay:0,mons:saved,theme:'flooded',end:Date.now()+60000}]}]){
      const row=run(saved,[loan],{under});
      assert(row.none&&!row.chosen535&&!row.borrow440);
      assert(!PCP.ugRoster({...snap,under}).canPick('flooded',0));
    }
  });
  check('a partially filled team still uses a legal fallback',()=>{
    price=key=>key.includes(loan.u)?50:10;
    const out=run(['a','b'],[loan]);
    assert(out.borrow440?.team.includes(loan.u));
  });
}finally{Object.assign(PCC,original)}
const real=run();
assert(real.borrow440||real.compared514);
const ids=baseline(real),actors=[...snap.mons,loan],value=team=>{
  const members=team.map(id=>actors.find(m=>m.u===id)),floors=[];
  assert(PCC.teamLegal(members,PCC.BOSSRULE.ug));
  PCC.ugDepth('flooded',members,PCC.shinyCtx(snap),1,96,7,floors);
  assert.equal(floors.length,96);
  return floors.reduce((total,f)=>total+PCP.ugLendPayout440('money',PCC.ugLootEV(f,1),f,0),0)/96;
};
assert(value(ids)>=value(saved));
console.log('PASS',checks,'controlled checks and real replay',value(saved),value(ids));

// The planner and the friend picker must quote the same fixed expedition.
{
  const s={seed:{id:'test-value',since:12},story:{chapter:100,unlocked:101,badges:['Maître Kalos']},
   travelTo:['kanto','johto','hoenn','sinnoh','unova','kalos'],dexShiny:[],eventTeams:{},ugGoal:'value',ugStart:150,localUnder689:true,client640:true,client641:true,
   under:{day:PCP.ugDate(),sent:7,seq:123,seqKnown252:true,rules640:true,extra:0,used:{},best:392,slots:[],regionBlocked:[],next:['ossuary']},
   mons:[445,149,373].map((i,j)=>({u:'m'+j,i,l:100,r:5,s:0,w:'box',x:0}))};
  const r=PCJ.run({k:'ugday',fixed252:true,routeOnly:true},s,'test');
  const row=r.route[0],job={k:'ugPicker',bay:0,b:row.b,start:row.start,locked:[],fixed252:true,offset252:0,turns689:1,
   lend440:{auto472:true,joint535:true,base:row.team,slot:-1,offers:[{i:25,u:'lend440-w',l:1,r:0,s:0,bonus:0,borrowed:true}],rebalance689:[]}};
  const p=PCJ.run(job,s,'test');
  const solo=p.compared514.before,drop=row.fixed252.loot;
  assert(!r.over&&!r.budgetLimited&&row.conditional252);
  assert.deepEqual(solo.fixed252.loot,drop);
  assert.equal(solo.floor,row.floor);
  assert.equal(row.value,solo.value,'identical itinerary and loot, same price');
  assert.equal(row.value,drop.totals252.money+drop.itemValue);
  assert.equal(row.conditional252.value,solo.loot.value);
  for(const bonus of [0,3,6,10,15]){
    const adjusted=PCP.ugLendTotals689(PCP.ugPricedLoot(drop),bonus);
    assert.equal(adjusted.value,row.value*(1+bonus/100));
    assert.equal(adjusted.fossil,drop.totals252.fossil);
    assert.equal(adjusted.geodes,drop.geo.reduce((x,y)=>x+y));
  }
  // Decreasing and increasing the endpoint exercise both prefix reuse and extension.
  for(const end of [149,150,174,199,250,319,232,404,199]){
    const view=PCP.ugPreview(s,150,end);
    assert(Number.isInteger(view.itemValue)&&view.itemValue>=0);
    if(end===149)assert.equal(view.itemValue,0);
    if(end===199&&row.floor===199)assert.deepEqual(view,drop);
  }
  console.log('PASS matched fixed value',row.start,row.floor,row.value,'including item sales',drop.itemValue);
}

{
  // Only the final floor, seconds and equivalent order mask are reusable.
  // A fresh snapshot gets a new compiled-actor cache, just like a new worker job.
  const team=[149,445,376].map((i,j)=>({i,u:'g'+j,l:87+j,r:3,s:0,x:10,w:'box'}));
  const seed={id:'growth',since:33};
  const shift={...snap,client640:true,client641:true,mons:team};
  const ctx={...PCC.shinyCtx(shift),ugXp123:{cap:100,mult:1}};
  let cases=0;
  function play(group,extra={},cached=true,sequence=4,start=50){
    const proof={},sh={...ctx,...extra};
    if(cached)sh.ugActors689=new WeakMap();
    const result=PCC.ugFixed252('volcanic',structuredClone(group),sh,start,seed,sequence,false,proof);
    assert(result&&result.seconds>0);
    return [result,proof.mask];
  }
  function compare(group,extra={},sequence=4,start=50){
    const ref=play(group,extra,false,sequence,start);
    PCC.resetUgStats();
    const first=play(group,extra,true,sequence,start);
    const second=play(group,extra,true,sequence,start);
    assert.deepEqual(first,ref);assert.deepEqual(second,ref);
    assert.equal(PCC.ugStats.hits,1,'repeat must reuse only this exact input');
    assert.equal(PCC.ugStats.simulations,1,'a change must invalidate this fight');
    cases++;
  }
  compare(team);
  for(const patch of [{x:11},{x:25000},{r:4},{taste:{up:{def:4},h:'atk'}},{borrowed:true},
      {_o:{taste:1.01}},{_o:{cm:1.02}},{statMult:1.05},{s:1},{b:['surf']}]){
    compare([{...team[0],...patch},...team.slice(1)]);
  }
  compare(team,{ugXp123:{cap:90,mult:1}});
  compare(team,{ugXp123:{cap:100,mult:2}});
  compare(team,{ugCoin252:true});
  compare(team,{},5);compare(team,{},4,75);
  compare([team[2],team[1],team[0]]);
  console.log('PASS',cases,'ordered growth keys versus uncached paths');
}
