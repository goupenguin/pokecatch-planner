// Compare the same eligible stock and visible tiles, excluding browser layout.
const fs=require('node:fs'),assert=require('node:assert/strict');
const spec=require('./data/species.json'),TD={sp:spec.sp,tiers:spec.market72.tiers};
const ids=Object.keys(TD.tiers).map(Number);
const tile={getClientRects:()=>[1],matches:()=>false,dataset:{}};
const cards=ids.slice(0,320).map((id,i)=>({tile,id,any:i%4===0,want:ids[600-i],key:i}));
function sample(){
 const m={safe:ids.slice(0,600).map((id,i)=>({id,cost:i,uid:i})),missingSet:new Set(ids),eligibleSet:new Set(ids),left:[2,2,1],compare:{}};
 for(const id of ids)m.compare[id]={hard:true,rare:4};return m
}
const load=dir=>{
 const s=fs.readFileSync(dir+'/game.js','utf8');
 const start=s.includes('const stock221=')?'const stock221=':'function matches72(';
 return Function('TD',s.slice(s.indexOf(start),s.indexOf('const sleep72='))+';return matches72')(TD)
};
const f=[load(process.argv[2]||'old'),load(process.argv[3]||'chrome')],m=sample();
const value=r=>r.result.map(x=>[x.key,x.give.uid,x.score]);
for(const change of [0,1,5]){
 const a=sample();a.safe.splice(5,change);assert.deepEqual(value(f[0](a,cards)),value(f[1](a,cards)))
}
for(const mode of ['cold','repeat','change','idle']){
 const reports=Array.from({length:40},()=>({...m})),rows=mode==='idle'?[]:cards;
 function run(i){
  const t=process.cpuUsage(),start=performance.now();
  for(let j=0;j<40;j++)f[i](mode==='cold'?{...m}:mode==='change'?{...reports[j],safe:m.safe.slice(j)}:m,rows);
  const dt=process.cpuUsage(t);return [(dt.user+dt.system)/1000,performance.now()-start];
 }
 const results=[[],[]];
 for(let j=0;j<10;j++)for(const i of [j%2,1-j%2]){const r=run(i);if(j>2)results[i].push(r)}
 console.log(mode,results.map(a=>[0,1].map(j=>a.map(x=>x[j]).sort((a,b)=>a-b)[3].toFixed(3))))
}
