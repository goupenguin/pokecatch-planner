'use strict';
// node tests/phase475.cjs 48 96 4750
const {Worker,isMainThread,workerData,parentPort}=require('node:worker_threads');
const assert=require('node:assert/strict');
const fs=require('node:fs'),crypto=require('node:crypto');
const stock=require('./push474sim.cjs');
global.PCP={};require('../chrome/push425.js');
const modes=['guided','advance','retreat'];
const P=stock.ref.DEF;
assert.equal(P.PERIOD,2.4);
function adaptive(){
  let prev,at=-1;
  return function guided({coins,paid,t}){
    const time=Math.floor(t/4)*4;
    if(time!==at){
      const items=coins.filter(c=>c.item).map(c=>[c.x,c.y,'it:'+c.item,c.z||0]);
      prev=PCP.pushAim474({board474:{t:time,items}},prev);at=time;
    }
    return prev?.target??stock.pulse({paid});
  };
}
// Keep compare474's per-shot target fixed until launch. If the predicted
// landing misses the requested half-cycle, take the next crossing unconditionally.
function run(seed,total,mode,api=stock.ref){
  let skipped=0,forward=0;
  function gate(fire,target,offset,flight){
    const up=f=>((f+flight)%144)<72;
    if(mode!=='guided'&&up(fire)!==(mode==='advance')){
      skipped++;
      const aligned=f=>Math.abs(stock.aim(offset+f/60)-target)<=254/1.6*.024;
      while(aligned(fire))fire++;
      while(!aligned(fire))fire++;
    }
    forward+=Number(up(fire));
    return fire;
  }
  const marker='>254/1.6*.024)fire++;';
  const src=stock.simulate.toString();
  assert.equal(src.split(marker).length,2);
  const simulate=new Function('ref','aim','assert','gate',
    'const P=ref.DEF,fps=60,flight=Math.ceil(.760*fps),tail=6*fps;return ('+
    src.replace(marker,marker+'fire=gate(fire,target,offset,flight);')+');')(api,stock.aim,assert,gate);
  const r=simulate(seed,adaptive(),total,seed*.153);
  return {...r,strategy:mode,skipped,forward};
}
if(!isMainThread){
  const {start,n,total,id}=workerData;
  for(let i=id;i<n;i+=3){
    const batch=modes.map(m=>run(start+i,total,m));
    for(const r of batch)for(const key of ['sky','paid','rain'])assert.equal(r[key],batch[0][key]);
    parentPort.postMessage(batch);
  }
}else{
  const [n=48,total=96,start=4750]=process.argv.slice(2).map(Number);
  assert(n>1&&Number.isInteger(n));
  const hash=f=>crypto.createHash('sha256').update(fs.readFileSync(require.resolve(f))).digest('hex');
  console.log(JSON.stringify({n,total,start,node:process.version,aimHash:hash('../chrome/push425.js'),physicsHash:hash(require('node:path').resolve(process.env.PCP_OFFICIAL||'dist/official453','game440.js'))}));
  const rows=[];
  for(let id=0;id<3;id++){
    const w=new Worker(__filename,{workerData:{start,n,total,id}});
    w.on('message',batch=>{
      rows.push(batch);
      console.log(JSON.stringify(batch));
      if(rows.length===n)summary(rows.sort((a,b)=>a[0].seed-b[0].seed));
    });
  }
}
function summary(rows){
  const n=rows.length;
  const sum=a=>a.reduce((s,x)=>s+x,0);
  for(const [i,mode] of modes.entries()){
    const totals={};
    for(const k of ['paid','items','lostItems','lostCoins','holes','won','net','sec','forward','skipped','rain','sky'])
      totals[k]=sum(rows.map(b=>b[i][k]));
    totals.recoveredCoins=totals.won/P.COIN;
    totals.itemsPerHour=totals.items*3600/totals.sec;
    const delta={};
    for(const k of ['items','lostItems','won','lostCoins','sec']){
      const d=rows.map(b=>b[i][k]-b[0][k]),mean=sum(d)/n;
      const se=Math.sqrt(sum(d.map(x=>(x-mean)**2))/(n*(n-1)));
      const plus=d.filter(x=>x>0).length,minus=d.filter(x=>x<0).length;
      let p=0,q=2**-(plus+minus);
      for(let j=0;j<=Math.min(plus,minus);j++){p+=q;q*=(plus+minus-j)/(j+1)}
      delta[k]={mean,approx95:[mean-1.96*se,mean+1.96*se],plus,minus,tie:n-plus-minus,signP:Math.min(1,2*p)};
    }
    console.log(JSON.stringify({mode,n,totals,delta}));
  }
}
