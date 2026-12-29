'use strict';
// Fixed, independent synthetic starts. These groups measure opportunity density,
// not phone latency or the probability of 30 live tab switches completing.
const assert=require('node:assert/strict');
const {official,worker,day}=require('./boss677.official.cjs');
const {make,cold}=official(),predict=worker(),goals=['first','five','ten'];
const counts=Object.fromEntries(goals.map(g=>[g,{selected:0,confirmed:0,missed:0,groups:0,balls:0,ms:0}]));
const N=Number(process.argv[2]||10);
assert(Number.isInteger(N)&&N>=1&&N<=1000);
const start=performance.now();let repeat=0,elapsed=0,late=0,positive=0,trials=0,high=0;
const times=[];
for(let group=0;group<N;group++){
  const seen=new Set();
  for(let turn=0;turn<30;turn++){
    const at=day+group*360000+(turn*7789)+(turn*turn%107);
    const row=make({id:150,at,speed:4,rank:5,variant:0});
    const raw=JSON.stringify(row),begin=performance.now();
    const ten=predict(raw,10),ms=performance.now()-begin;
    times.push(ms);elapsed+=ms;high=Math.max(ms,high);
    const five=predict(raw,5),first=predict(raw,10,true),actual=cold(raw,600000);
    const predicted={first:first.elapsed!==null,five:five.elapsed!==null,ten:ten.elapsed!==null};
    const real={first:actual.balls===1&&actual.elapsed!==null,five:actual.elapsed!==null&&actual.elapsed<=300000,ten:actual.elapsed!==null};
    for(const key of goals){
      const counter=counts[key],d=({first,five,ten})[key];
      counter.balls+=d.balls;counter.ms+=d.elapsed||0;
      if(predicted[key]){
        counter.selected++;seen.add(key);
        if(real[key]&&d.balls===actual.balls&&d.elapsed===actual.elapsed)counter.confirmed++;
      }else if(real[key])counter.missed++;
    }
    if(predicted.five){
      positive++;
      const early=cold(raw,300000);
      if(actual.elapsed===early.elapsed&&early.elapsed===five.elapsed&&actual.balls===early.balls)late++;
    }
    if(turn===0){assert.deepEqual(predict(raw,10),ten);repeat++}
    trials++;
  }
  for(const key of seen)counts[key].groups++;
}
times.sort((x,y)=>x-y);
const result={groups:N,trials,counts,late,positive,repeat,meanMs:+(elapsed/times.length).toFixed(2),
  p95Ms:+times[Math.floor(times.length*.95)].toFixed(2),maxMs:+high.toFixed(2),seconds:+((performance.now()-start)/1000).toFixed(2)};
console.log(JSON.stringify(result));
for(const x of Object.values(counts)){
  assert.equal(x.selected,x.confirmed);assert.equal(x.missed,0);
}
assert.equal(late,positive);assert(counts.first.balls<counts.ten.balls);
