const assert=require('node:assert/strict');
global.self=global;require('./cf');
PCF.set(...['bloc','moves','species','evo'].map(k=>require('./data/'+k+'.json')));
const mons=Array.from({length:721},(_,i)=>({i:i+1,u:String(i),l:100,r:5,s:false}));
let sum=[0,0],count=0;
const cases=[
 ['bug',721,'2026-12-15',mons],['water',493,'2026-12-14',mons.slice(0,20)],
 ['ice',386,'2026-12-12',mons.slice(0,6).map((m,i)=>({...m,i:6+Math.floor(i/2),s:i%2===0,l:80,r:0}))],
 ['fire',721,'2026-12-11',mons.slice(100,180)]
];
if(process.argv.includes('--all'))for(const [i,type] of PCF.TYPES.entries()){
  if(cases.some(c=>c[0]===type))continue;
  cases.push([type,721,todayOf(i),mons.slice(31*i,31*i+32)]);
}
function todayOf(i){return '2026-12-'+String(i+1).padStart(2,'0')}
for(const [type,maxDex,today,box] of cases){
 const result=[true,false].map((exhaustive,i)=>{
   const t=performance.now(),r=PCF.best(box,type,()=>0,{maxDex,today,exhaustive});
   sum[i]+=performance.now()-t;return r;
 });
 const [ref,fast]=result;
 count+=fast.skipped;console.log(type,fast.orders,fast.skipped,fast.floors.join(','));
 assert.deepEqual({...fast,skipped:0},ref);
}
console.log('ms',sum.map(Math.round),'skipped',count);
