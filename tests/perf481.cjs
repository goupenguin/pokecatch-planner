'use strict';
// node tests/perf481.cjs [pairs]. Compare to the released 4.0.58 engine.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
process.chdir(path.resolve(__dirname,'..'));
global.self=global;
const read=f=>require('node:child_process').execFileSync('git',['show','74f0cc0:chrome/'+f],{encoding:'utf8',maxBuffer:32<<20});
for(const f of ['core.js','cf.js'])vm.runInThisContext(read(f),{filename:f});
const ids=[483,716,64601,486,382,471,365,144,638,639,640,647,68,620,534,448,539,214,297,257,286,73821];
const mons=Array.from({length:44},(_,j)=>({u:'unit-'+j,i:ids[j>>1],s:j%2,l:95,r:4,w:'box',taste:{n:3,h:'atk',up:{spa:3},sw:{}}}));
const snap={seed:{id:1,since:2},mons,dexShiny:[],dexCaught:[],autoSwitch:true,story:{chapter:100,unlocked:101,badges:['Maître Hoenn','Maître Kalos']},items:{}};
const jobs=Array.from({length:17},(_,i)=>PCF.experiment414(snap,[1,3,5,7,9,11+i*2].map(j=>mons[j]),'2026-12-25','dragon',12));
const files=Object.fromEntries(['candy-engine.js','candy-worker.js','turn-order.js'].map(f=>[f,read(f)]));
function engine(src,trace){
 const e=vm.createContext(vm.constants.DONT_CONTEXTIFY);
 const load=f=>vm.runInContext(src[f],e,{filename:f});
 Object.assign(e,{self:e,onmessage:null,performance,console,structuredClone,CustomEvent,postMessage(){},importScripts:(...fs)=>fs.forEach(load),trace});
 vm.runInContext(trace?src['candy-worker.js'].replace('const events=Adventure.step();','const events=Adventure.step();trace(events);'):src['candy-worker.js'],e,{filename:'candy-worker.js'});
 return e;
}
function current(){
 const cur=Object.fromEntries(Object.keys(files).map(f=>[f,fs.readFileSync('chrome/'+f,'utf8')]));
 if(fs.existsSync('chrome/engine-data570.js'))cur['engine-data570.js']=fs.readFileSync('chrome/engine-data570.js','utf8');
 return cur;
}
function verify(src){
 let actions=0,steps=0;
 function make(source){
  const trace=[];
  const e=engine(source,events=>{
   trace.push(JSON.stringify(events.map(x=>[x.type,x.side,x.slot,x.uid,x.target,x.out,x.outKo,x.move?.key,x.damage,x.hp,x.maxHp,x.crit,x.miss,x.inflict,x.mon?.id,x.status,x.what,x.floor,x.drain,x.attHp,x.thaw,x.eff,x.hits])));
   actions+=events.length;steps++;
  });
  return j=>{trace.length=0;return [structuredClone(e.replayTeam(j)),trace]};
 }
 const a=make(files),b=make(src);
 function check(j){
  const [x,l]=a(j),[y,r]=b(j);
  assert.deepEqual(y,x);assert.equal(l.length,r.length);
  const i=l.findIndex((v,i)=>r[i]!==v);assert.equal(i,-1,JSON.stringify([i,l[i],r[i]]));
  assert.equal(x.n,j.paired403);assert.equal(x.receipts.length,x.n);
  return x;
 }
 const rows=jobs.map(check);
 console.log({teams:rows.length,trials:rows.reduce((s,r)=>s+r.n,0),steps:steps/2,events:actions/2});
 for(const [i,type] of PCF.TYPES.entries()){
  const team=mons.slice(0,6).map((m,j)=>({...m,i:i%4===2&&j===5?132:m.i,l:55+10*((i+j)%5),r:(i+j)%6,b:j?[]:['roar-of-time']}));
  check(PCF.experiment414({...snap,autoSwitch:i%4!==1,dexShiny:i%2?[483,716]:[]},team,'2026-12-25',type,12));
 }
 const changed={...jobs[0],dexShiny:Array.from({length:721},(_,i)=>i+1)};
 check(changed);check({...changed,seed:{id:2,since:3}});check(jobs[0]);
 check({...jobs[0],paired403:32,light224:false,prefix404:rows[0]});
 console.log('PASS receipts, floors, doubles, event order, 18 types and resume');
}
function bench(src){
 const n=+(process.argv[2]||6),times=[[],[]],workers=[engine(files),engine(src)];
 function run(k){
  const start=performance.now();
  const rows=jobs.map(j=>workers[k].replayTeam(j));
  const elapsed=performance.now()-start;
  assert.equal(rows.length,17);return Math.round(elapsed*10)/10;
 }
 console.log('cold ms (VM load excluded)',[run(0),run(1)]);
 run(1);run(0);
 for(let i=0;i<n;i++)for(const k of [i%2,1-i%2])times[k].push(run(k));
 const med=times.map(arr=>{const a=arr.slice().sort((a,b)=>a-b);return (a[n>>1]+a[(n-1)>>1])/2});
 console.log({times,med,saving:1-med[1]/med[0]});
}
const src=current();
verify(src);bench(src);
