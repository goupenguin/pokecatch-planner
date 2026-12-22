const assert=require('node:assert/strict');
global.self=global.window=globalThis;
const root='./';require(root+'core.js');require(root+'calc.js');const C=PCC,D={};for(let k of ['bloc','ug','species','moves','taste','boss','evo','rewards'])D[k]=require(root+'data/'+k+'.json');C.setData(D);
const z=require(root+'data/ug-ult.json').obtainable.zone, ids=Object.values(z).flatMap(x=>x.ids),pool=ids.map(i=>({u:'T'+i,i,l:100,r:5,s:true,x:0,_o:{taste:1+C.tasteGain(25)},theo:1})),sh={bonus:()=>.2,ugLimit:721};
require(root+'compute.js');for(const k of ['xp','live','farm','story','mega','wild','guides'])D[k]=require(root+'data/'+k+'.json');PCJ.setData(D);
for(const b in z){
const snap={mons:pool.map(x=>({...x,w:'box'})),story:{unlocked:101},dexShiny:Object.keys(D.species.sp).map(Number),seed:{id:9,since:7},ugGoal:'depth',under:{day:PCP.ugDate(),used:{},regionBlocked:[],slots:[],next:[b]}};
const t=process.cpuUsage(),r=PCJ.run({k:'ugPicker',b,bay:0,start:1},snap,'x'),ms=process.cpuUsage(t).user/1000;
if(!r.team)throw Error(JSON.stringify(r));
const a=[],f=C.ugDepth(b,r.team.map(u=>pool.find(m=>m.u===u)),C.shinyCtx(snap),1,128,137,a);
const sample=[];C.ugDepth(b,r.team.map(u=>pool.find(m=>m.u===u)),C.shinyCtx(snap),1,96,7,sample);assert.equal(r.peak,Math.min(1000,1+Math.max(...sample)));assert.equal(r.trials308,96);assert.equal(r.hits390,sample.filter(x=>x>=389).length);assert.equal(r.value,r.floor);assert(PCP.ugPeak308(r).includes('样本最高到'));assert.equal(new Set(r.team).size,3);assert(!r.budgetLimited);if(b==='crystal'){assert.equal(Math.round(r.floor),369);assert(Math.max(...a)>390)}
console.log(b,r.team,r.floor,r.peak,r.hits390,f,Math.max(...a),ms);
}
