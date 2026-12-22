// Usage: node src/benchmark-pilot162.cjs chrome previous/chrome [--gate]
'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),vm=require('node:vm'),fs=require('node:fs');
function load(dir){
  const ctx=vm.createContext({});ctx.self=ctx;
  for(const name of ['core','calc'])vm.runInContext(fs.readFileSync(path.resolve(dir,name+'.js'),'utf8'),ctx);
  const {PCP,PCC}=ctx;
  return s=>PCC.pilotPassengers162?PCC.pilotPassengers162(s,lines,legal):PCP.passengers({...s,mons:PCC.storyRoster(s).pool},lines,legal);
}
const lines=[100,100,96,89,83,77],legal=t=>new Set(t.map(x=>x.i)).size===6;
function samples(n){
  const mons=Array.from({length:n},(_,i)=>({u:i+1,i:i+1,l:i===0?100:i<6?50:10+i%90,r:i%6,w:i>6&&i%13===0?'pension':'box',s:i%4===0,reg:i%2?'johto':'kanto'}));
  const base={seed:{id:23,since:17},team:[1,2,3,4,5,6],story:{unlocked:101},mons};
  return Array.from({length:12},(_,i)=>({...base,mons:mons.map((m,j)=>i&&i%3===0&&j===2?{...m,l:100}:m)}));
}
const after=load(process.argv[2]||'chrome'),before=load(process.argv[3]||'original161');
const cpu=()=>{const {user,system}=process.cpuUsage();return user+system};
function measure(fn,rows,count){
  let changes=0;
  const a=cpu();
  for(let t=0;t<count;t++)for(const s of rows)changes+=fn(s)?.changes.length||0;
  return {ms:(cpu()-a)/1000,changes};
}
const median=a=>a.sort((x,y)=>x-y)[Math.floor(a.length/2)];
let pass=true;
for(const n of [100,721]){
  const rows=samples(n);
  for(const s of rows)for(const branch of [{},{link:{side:'to',to:'johto'}},{team:[4,3,5]},{team:[1,2,3,4,5,n+1]}]){
    const input={...s,...branch};
    assert.equal(JSON.stringify(after(input)),JSON.stringify(before(input)));
  }
  const runs=15,a=[],b=[];
  for(const fn of [before,after])measure(fn,rows,5);
  for(let rep=0;rep<7;rep++){
    const [x,y]=rep%2?[after,before]:[before,after],m=measure(x,rows,runs),k=measure(y,rows,runs);
    assert.equal(m.changes,k.changes);
    a.push(rep%2?k.ms:m.ms);b.push(rep%2?m.ms:k.ms);
  }
  const baseline=median(a),candidate=median(b),ratio=candidate/baseline;
  console.log({members:n,checks:rows.length*runs,baseline,candidate,ratio});
  if(ratio>.80)pass=false;
}
if(process.argv.includes('--gate')&&!pass)throw Error('Passenger check CPU above 80% of prior release');
