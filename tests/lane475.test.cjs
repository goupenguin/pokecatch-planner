'use strict';
// Independent scorer from 4.0.53. Exercise all 255 launches, including wall reflections.
const assert=require('node:assert/strict');
global.PCP={};require('../chrome/push425.js');
const counts=[1,8,28,56,70,56,28,8,1];
function reference(items,rank){
  const pressure=new Float64Array(273);
  for(let x=7;x<=265;x++){
    let score=(x>=24&&x<104||x>=168&&x<248?1:0)-.014*Math.max(0,Math.abs(x-136)-44)**2;
    for(const q of items){
      const d=Math.abs(x-q.aim);
      if(d<42)score+=q.weight*(1-d/42);
    }
    pressure[x]=score;
  }
  let target=136,best=-Infinity;
  for(let l=9;l<=263;l++){
    let value=0;
    for(let k=0;k<9;k++){
      const p=l+14*(k-4);
      value+=counts[k]*pressure[p<7?14-p:p>265?530-p:p];
    }
    if(rank)rank[l]=value;
    if(value>best+1e-7||Math.abs(value-best)<=1e-7&&Math.abs(l-136)<Math.abs(target-136)){
      best=value;target=l;
    }
  }
  return target;
}
// All physical item aims are in [104,168]. Even [103,169] is safe.
// At an exterior launch the exit score is strictly lower than the nearest
// boundary. A reflected path ends at <=61 or >=211 and contributes zero.
// The item response decreases monotonically in integer separation. Linear
// interpolation between those values is exact for fractional item positions.
const risk=[];
reference([],risk);
for(let x=9;x<=263;x++){
  if(x<103)assert(risk[x]<risk[103]);
  if(x>169)assert(risk[x]<risk[169]);
}
let prev=Infinity;
for(let d=0;d<=255;d++){
 const v=counts.reduce((s,w,k)=>s+w*Math.max(0,42-Math.abs(d+14*(k-4))),0);
 assert(v<=prev);prev=v;
}
let state=4781;
const rnd=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296);
const cases=Array.from({length:2600},(_,i)=>Array.from({length:1+(i%7||i%33)},()=>({aim:103+66*rnd(),weight:12+500*rnd()})));
for(let i=0;i<67;i++){
  cases.push([{aim:103+i,weight:34}],[{aim:103+i*.5,weight:111},{aim:169-i*.5,weight:111}]);
}
// Prove the smaller interval for any non-negative weighted sum where the
// total reaches the production lower bound, including fractional knots.
const val=d=>counts.reduce((s,w,k)=>s+w*Math.max(0,42-Math.abs(d+14*(k-4)))/42,0);
const gain=Math.max(...risk.slice(103,170))-Math.min(...risk.slice(114,159));
assert(gain<=56+1e-10);
for(let i=0;i<=44;i++){
  assert((val(i)-val(i+1))*40>gain+1e-7);
  assert((val(i)-val(i+2))*24>gain+1e-7);
}
for(let i=114;i<=158;i++)for(const f of [0,.000001,.49,.5,.999999]){
  for(const weight of [23.99999,24,39.99999,40,72]){
    cases.push([{aim:i+f,weight}],[{aim:114,weight:weight/2},{aim:i+f,weight:weight/2}]);
  }
}
assert.equal(PCP.lane474([]),null);
for(const rows of cases)assert.equal(PCP.lane474(rows),reference(rows),JSON.stringify(rows));
function bench(f){
 const start=performance.now();let sum=0;
 for(const rows of cases)sum+=f(rows);
 return {ms:performance.now()-start,sum};
}
const baseline=[],fast=[];
for(let i=0;i<9;i++){
 const b=()=>baseline.push(bench(reference)),a=()=>fast.push(bench(PCP.lane474));
 if(i%2){a();b()}else{b();a()}
 assert.equal(baseline[i].sum,fast[i].sum);
}
const median=rows=>rows.map(r=>r.ms).sort((a,b)=>a-b)[4].toFixed(2);
console.log('PASS',cases.length,'boards, 255 launches, exact pressure maximum, median ms',median(baseline),median(fast));
