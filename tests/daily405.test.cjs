'use strict';
const assert=require('node:assert/strict');
global.self=global;
for(const file of ['core','calc','cf','graduation403'])require('../chrome/'+file+'.js');
const {PCGraduate:G,PCF:F}=global;
const mon=(i,s=1)=>({u:'u'+i+'-'+s,i,l:100,r:4,s,w:'box',taste:{h:'atk',up:{spa:8}}});
const team=[483,716,64601,486,74601,382].map(i=>mon(i));
const weak=mon(716,0),first=team[1],change=t=>G.target(t,'spa','atk');
const formation=G.place405(F,team,[change(weak)],[...team,weak],t=>({score:t.findIndex(x=>x.u===weak.u),reward:1}));
assert(F.legal(formation));assert(formation.some(x=>x.u===weak.u&&x.r===5));
const x=G.place405(F,team,[mon(73821)],[...team,mon(289)]);
assert(F.legal(x));assert(!x.some(m=>[74601,382].includes(m.i)));
assert.equal(G.place405(F,team,[mon(49305),mon(49317)],team),null);
const make=(m,k,other)=>({now:m,key:G.key(m),keys:[G.key(m)],cost:{ok:false},
  after:{team:team.map((u,i)=>i===k?change(m):u),score:88},...other});
const one=make(first,1),two=make(weak,3),newcomer={...mon(49317),u:'ref:49317:1'};
const what=make(newcomer,3,{modeled:true,now:null});
const res={now:{team,score:88},matchup:{team},rows:[one,two],forecasts:[what],joint:[one],chosen:two,route:[]};
const plan=G.compare405(res,{mons:[...team,weak]});
assert.equal(plan.before.size,2);assert.equal(plan.groups.size,3);assert.equal(plan.targets.length,5);
assert.equal(plan.finish(),null);
for(const row of plan.targets){
  const trained=row.team.find(m=>m.r===5),hasWeak=row.team.some(m=>m.u===weak.u);
  const floor=trained?.i===49317?90:hasWeak?trained?87:86:88;
  const f=Array(12).fill(floor);if(trained?.u===first.u)f[0]=90;
  Object.assign(row,{floors:f,score:f.reduce((a,b)=>a+b)/12,pay:G.candyPay(F,f),reward:F.rewardScore(f).mean});
}
const out=plan.finish(),get=m=>out.rows.find(x=>x.keys?.[0]===G.key(m));
assert.equal(out.rows[0].score,88);assert.equal(out.gate,90);
assert.equal(get(first).affordable,false);
assert.equal(+get(first).gain.toFixed(2),.17);assert(get(first).delta['rare-candy']>0);
assert(!get(first).stable);
assert.equal(get(weak).gain,-1);assert.equal(get(weak).ownGain,1);assert(!get(weak).improves);
assert(get(newcomer).modeled&&get(newcomer).improves);assert(!out.rows[0].team.some(m=>m.u.startsWith('ref:')));
console.log('PASS 405 fractional, restored controls, duplicate rows, budget, legal lineup, missing species and uncertainty');
