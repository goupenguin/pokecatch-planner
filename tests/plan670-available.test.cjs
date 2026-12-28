'use strict';
const assert=require('node:assert/strict');
global.self=global.window=global;
for(const f of ['combat-core569','core','calc','boss-calc584'])require('../chrome/'+f+'.js');
const D=Object.fromEntries('species boss ug rewards xp live taste evo bloc moves guides mega'.split(' ').map(k=>[k,require('../chrome/data/'+k+'.json')]));
const C=PCC,BC=PCBossCalc584;
C.setData(D);
const icons=[248,473,461,464,471,131,94,68];
const box=icons.map((i,j)=>({i,u:j===0?1:'a'+j,l:90,r:4,s:0,w:j===1?'candy':'box',link89:true}));
const other=box.map((m,j)=>({...m,w:'box',u:'b'+j,link89:false}));
const mons=[...box,...other,
  {i:143,u:'away',w:'under0',link89:true},{i:25,u:'egg',w:'pension',link89:true},
  {i:37,u:'f:guest',link89:true},{i:42,u:'copy',borrowed:true,link89:true},
  {i:79,u:'c:a1',w:'candy',link89:true},{i:5,u:'dispatch',w:'box',link89:true}];
const snap={seed:{id:'test670',since:1},mons,team:['b0'],dexShiny:[],dexCaught:[],elite:{},
  league89:{link:'johto'},towerInput:{to:'johto'},linkSide:'from',candy:{run:{mons:['a1']}},
  under:{slots:[{mons:['away','dispatch']}]},eventTeams:{'zone:243':[1,'a1','b2','away','egg','a3']}};
const ctx=(s=snap,extra={})=>({SNAP:s,PCP,D,C,SH:C.shinyCtx(s),nm:String,monBy:u=>s.mons.find(m=>m.u===u),...extra});
const selected=()=>BC._state.slots.filter(Boolean).map(m=>m.uid);
const row=(a,i=0)=>a.slice(i,i+6).map(m=>String(m.u));
const options=c=>[...BC.renderPage(c).matchAll(/value="own:([^"]+)"/g)].map(x=>x[1]);
const before=JSON.stringify(snap);
BC._state.samples=400;
BC.openWith(ctx(),243);
assert.deepEqual(selected(),['1','a1','a3'],'saved lineup must match the selected boss region');
assert.deepEqual(options(ctx()),Array(6).fill(box.map(m=>String(m.u))).flat());
const active={...snap,cur:{zone:243,foe:243},zoneRoad:['a7','a6','a5','a4','a3',1]};
BC.openWith(ctx(active),243);
assert.deepEqual(selected(),active.zoneRoad.map(String),'active road takes precedence on entry');
const otherCtx=ctx(snap,{bossPlanFor:()=>({team:box.slice(0,6)})});
BC.openWith(otherCtx,150);
assert.ok(selected().length&&selected().every(x=>x[0]==='b'),'cached team belongs to the other side');
assert.deepEqual(new Set(options(otherCtx)),new Set(other.map(x=>x.u)));
const c=ctx({...snap,eventTeams:{}},{bossPlanFor:()=>({team:box.slice(0,6).map(m=>({...m,l:42}))})});
BC.openWith(c,243);
assert.deepEqual(selected(),row(box));
assert.equal(BC._state.slots[0].level,90,'resolve cached objects against current save');
BC.openWith(c,243,null,box.slice(0,6).map(m=>({...m,r:5})));
assert.equal(BC._state.slots[0].rank,4);
BC.openWith(c,243,null,box.slice(0,6).map(m=>({...m,r:5})),{preview:true});
assert.equal(BC._state.slots[0].rank,5,'keep training guide preview');
BC.openWith(c,243,null,box.slice(0,6));
BC._state.slots[0].level=96;
const busy={...snap,linkSide:'to',under:{slots:[{mons:['a3']}]},mons:mons.map(m=>m.u==='a4'?{...m,w:'pension'}:m)};
BC.refreshSnapshot667(ctx(busy),null);
assert.deepEqual(selected(),['1','a1','a2','a5'],'same owner, changed location, numeric UID and candy originals');
assert.equal(BC._state.slots[0].level,96);
BC.refreshSnapshot667(ctx({...snap,league89:{link:'kalos'},towerInput:{to:'kalos'}}),null);
assert.deepEqual(selected(),[]);
assert.deepEqual(C.raidPool417(snap).map(m=>m.u),other.map(m=>m.u),'other modes unchanged');
assert.equal(JSON.stringify(snap),before);
console.log('PASS PLAN670 calculator roster, active road, cache refresh, explicit preview, occupancy, numeric IDs and daily separation');
