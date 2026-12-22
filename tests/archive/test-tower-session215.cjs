const fs=require('node:fs'),a=require('node:assert/strict');
require('./tower-engine');
const code=fs.readFileSync(__dirname+'/tower.js','utf8');
const week='2026-12-14',tick=Date.parse('2026-12-16T09:00Z');
const snap={seed:{id:27,since:111},mons:Array.from({length:80},(_,j)=>({i:j+1,u:j+1,l:90+j%11,r:j%6,s:j%2,w:'box',b:[]})),lastTick:tick,autoSwitch:true,towerInput:{chapter:90,unlocked:101}};
function test(shared){
 Function(code)();const T=PCT,start=process.cpuUsage(),session=shared?T.trainingSession(snap,week):undefined,out=[];
 for(let i=0;i<3;i++){
  const v={...snap,mons:snap.mons.map(x=>x.u===i+1?{...x,l:100,r:5}:x)};
  out.push(T.run(v,week,i+1,null,Infinity,session));
 }
 const c=process.cpuUsage(start);return {out,ms:(c.user+c.system)/1000};
}
const samples=[[],[]];
for(let round=0;round<4;round++){
 const order=round%2?[true,false]:[false,true],r={};
 for(const shared of order)r[shared]=test(shared);
 a.deepEqual(r.true.out,r.false.out);samples[0].push(r.false.ms);samples[1].push(r.true.ms);
}
const median=x=>x.sort((a,b)=>a-b).slice(1,3).reduce((x,y)=>x+y)/2;
console.log('PASS identical seeded tower results; CPU ms',JSON.stringify(samples),'median',median(samples[0]),median(samples[1]));
