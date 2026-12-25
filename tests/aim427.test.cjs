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
let total=0,maxReads=0,lo=1000,hi=0,pulse=0,side=0,worstWait=0,worstMiss=0;
for(const gl of [false,true]){
  for(const hz of [15,20,24,30,60,90,120,144]){
    for(let i=0;i<28;i++)for(const waitFlight of [300,790]){
      begin(gl,(103*i+37)%3200);
      let next=0,n=0,j=0;
      while(n<26&&t<120000){
        render(1000/hz+(++j%67===0?103:0));
        if(t<next)continue;
        const wait=clock.delay();
        if(wait){next=t+wait;continue}
        lo=Math.min(lo,x());hi=Math.max(hi,x());n++;total++;next=t+waitFlight;
        assert.ok(x()>=129&&x()<=143,'outside '+x()+' at '+hz+'Hz');
      }
      assert.equal(n,26);assert.ok(reads<=12,'read count '+reads);
      maxReads=Math.max(maxReads,reads);clock.cancel();assert.equal(frame,null);
    }
  }
  for(const hz of [15,24,30,60,90,120,144])for(let i=0;i<32;i++){
    begin(gl,100*i);
    let next=0,n=0;
    while(n<30&&t<135000){
      render(1000/hz);
      if(t<next)continue;
      const goal=119+17*(n%3),delay=clock.delay(goal);
      if(delay){next=t+delay;continue}
      assert.ok(Math.abs(x()-goal)<=7,'miss '+goal+' at '+x()+' origin '+i+' hz '+hz);
      pulse++;n++;next=t+790;
    }
    assert.equal(n,30);assert(reads<=15);clock.cancel();
  }
  for(const hz of [15,20,24,30,60,90,120,144])for(let i=0;i<28;i++){
    begin(gl,(103*i+37)%3200);
    let next=0,n=0,j=0,ready=0;
    while(n<50&&t<340000){
      render(1000/hz+(++j%67===0?103:0));
      if(t<next)continue;
      const goal=n%2?216-Math.floor(n/2):56+Math.floor(n/2);
      const wait=clock.delay(goal);
      if(wait){next=t+wait;continue}
      const miss=Math.abs(x()-goal),duration=t-ready;
      assert(!clock.failed(),'lost clock at '+hz+'Hz');
      assert(miss<=7,'side '+goal+' miss '+miss+' at '+hz+'Hz');
      assert(duration<6200,'timed out at '+duration+'ms '+hz+'Hz');
      worstMiss=Math.max(worstMiss,miss);worstWait=Math.max(worstWait,duration);
      ready=next=t+790;n++;side++;
    }
    assert.equal(n,50);clock.cancel();assert.equal(frame,null);
  }
  for(const mode of ['blank','noisy','denied']){
    begin(gl,900,mode);for(let i=0;i<60;i++)render(17);
    assert.equal(clock.delay(),0);assert.equal(frame,null);assert.ok(reads<=6);
  }
  begin(gl,1400);render(17);document.hidden=true;render(17);document.hidden=false;assert.equal(frame,null);
  begin(gl,1200);render(17);src.isConnected=false;render(17);assert.equal(frame,null);
}
assert.equal(PCP.aimClock427({querySelector:()=>null}),null);
console.log('PASS side shots',side,'worst wait ms',worstWait.toFixed(1),'worst absolute error',worstMiss.toFixed(2));
console.log('PASS aim 2 layouts, 8 frame rates, 28 phases',pulse,'three-lane,',total,'centre shots, X',lo.toFixed(1),hi.toFixed(1),'max samples per 26',maxReads);
