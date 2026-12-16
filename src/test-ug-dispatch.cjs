const assert=require('node:assert/strict');
global.self=global;
require('./core.js');require('./calc.js');require('./compute.js');
PCJ.setData(Object.fromEntries(['species','ug','boss','xp','taste','evo','live'].map(name=>[name,require('./data/'+name+'.json')])));
const snap=PCP.slim(process.argv[2]?require(require('path').resolve(process.argv[2])):{
  trainer:{id:17,since:1},under:{extra:3,sent:0,used:{},next:['flooded','ancient','crystal','dark'],best:350,slots:[]},
  adv:{chapter:101,unlocked:101,badges:['Maître Kalos']},team:[],
  mons:Object.keys(require('./data/species.json').sp).map(Number).filter(id=>id<722).slice(-220).map(id=>({id,uid:id,level:100,rank:5,shiny:true}))
});
for(const sent of [0,7,8,9,10]){
  const input={...snap,under:{...snap.under,day:PCP.ugDate(),sent,used:sent?snap.under.used:{}}};
  const roster=PCP.ugRoster(input);
  console.time('daily');const res=PCJ.run({k:'ugday'},input,'test');console.timeEnd('daily');
  const route=res.route||[];
  console.log(sent,route.map(row=>[row.bay,row.b,row.start,Math.round(row.floor),Math.round(row.value)]));
  assert.equal(route.length,10-sent);assert(roster.matches({tag:'ugday',res},'ugday'));
  if(route.length)assert(roster.itinerary(res,{},mon=>mon.i).includes('第10场'));
  assert.equal(new Set(route.flatMap(row=>row.team)).size,route.length*3);
  for(const row of route){assert(roster.valid(row.team,row.bay));assert(row.value>0&&row.seconds>0);assert(Math.abs(Object.values(row.odds).reduce((sum,weight)=>sum+weight,0)-1)<1e-8)}
  if(route.length)assert.equal(route.reduce((sum,row)=>sum+row.value,0),res.income);
}
for(const extra of [0,1,2,3]){
  const slots=Array.from({length:extra+1},(_,bay)=>({bay,theme:PCC.UG_THEMES[bay],mons:[]}));
  const input={...snap,under:{...snap.under,day:PCP.ugDate(),extra,slots,sent:6,used:{},next:{}}};
  const res=PCJ.run({k:'ugday'},input,'test');
  assert.equal(res.plan.length,0);assert.equal(res.route.length,2+Math.min(extra,2));
  assert(res.route.every(row=>row.wave>0&&row.team.length===3));
  assert(PCP.ugRoster(input).matches({tag:'ugday',res},'ugday'));
}
