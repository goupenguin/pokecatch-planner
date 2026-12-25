'use strict';
const assert=require('node:assert/strict');
global.PCP={};require('../chrome/push425.js');
let clock=null,frame=null,src=null,t=0,phase=0,reads=0,pixel='normal';
global.requestAnimationFrame=f=>{assert.equal(frame,null,'overlapping clocks');frame=f;return 1};
global.cancelAnimationFrame=()=>{frame=null};
const x=()=>9+254*(1-Math.abs((phase%3200)/1600-1));
function row(){
  reads++;
  if(pixel==='denied')throw Error('unavailable');
  const gl=src.width===380,b=new Uint8ClampedArray(src.width*4);
  if(pixel==='blank')return {data:b};
  const center=Math.round(gl?190+(x()-136)*1.134:28+x()/272*248);
  const color=phase%400>200?[255,90,90,255]:gl?[90,26,32,255]:[255,255,255,255];
  for(let i=-1;i<=1;i++)b.set(color,(center+i)*4);
  if(pixel==='noisy')b.set(color,4);
  return {data:b};
}
global.document={hidden:false,createElement(){return {getContext:()=>({drawImage(){},getImageData:row})}}};
const machine={querySelector:()=>({querySelector:()=>src})};
function begin(gl,origin,mode='normal'){
  src={width:gl?380:304,height:gl?423:338,isConnected:true,classList:{contains:()=>gl}};
  t=0;reads=0;pixel=mode;phase=origin;
  clock=PCP.aimClock427(machine);assert(clock);
}
function render(dt){
  t+=dt;phase+=Math.min(33,dt);
  const cb=frame;frame=null;cb?.(t);
}
// Same single-row fixture as aim427. Advance the target only after a shot
// lands. 81 and 161 are coprime, so every integer X is visited once.
const goals=Array.from({length:161},(_,i)=>56+(81*i)%161);
assert.equal(new Set(goals).size,161);
const rates=[15,20,24,30,60,90,120,144];
let failures=0;
for(const flight of [790,300])for(const gl of [false,true]){
  const errors=[],counts=[],seen=new Set();
  let worst=null,timeouts=0,late=0,longest=0,miss=0;
  for(const hz of rates)for(let i=0;i<28;i++){
    const origin=(103*i+37)%3200;
    begin(gl,origin);
    let n=0,j=0,next=0,ready=0;
    while(n<goals.length){
      render(1000/hz+(++j%67===0?103:0));
      // Per-coin wall-time budget, excluding the preceding flight.
      if(t-ready>6200){timeouts++;break}
      if(t<next)continue;
      const goal=goals[(n+i*17)%goals.length];
      const delay=clock.delay(goal);
      assert(Number.isFinite(delay)&&delay>=0);
      if(delay){next=t+delay;continue}
      const actual=x(),err=Math.abs(actual-goal);
      seen.add(goal);errors.push(err);
      if(!worst||err>worst.err)worst={err,goal,actual,hz,origin,coin:n+1};
      if(err>7)miss++;
      longest=Math.max(longest,t-ready);
      if(t-ready>4500)late++;
      n++;ready=next=t+flight;
    }
    counts.push(reads);clock.cancel();assert.equal(frame,null);
  }
  const sum=a=>a.reduce((s,v)=>s+v,0);
  const round=v=>Number(v.toFixed(3));
  errors.sort((a,b)=>a-b);
  console.log(JSON.stringify({layout:gl?'3D':'2D',flight,runs:counts.length,
    shots:errors.length,targets:seen.size,meanAbs:round(sum(errors)/errors.length),
    p95:round(errors[Math.ceil(errors.length*.95)-1]??NaN),worst,miss,timeouts,
    over4500ms:late,maxWaitMs:Math.ceil(longest),reads:sum(counts),
    meanReads:round(sum(counts)/counts.length),maxReads:Math.max(...counts)}));
  failures+=miss+timeouts+Number(seen.size!==161);
}
assert.equal(failures,0,'misses >7px, timeouts >6.2s or incomplete coverage');