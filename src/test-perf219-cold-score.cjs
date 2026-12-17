'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const data=Object.fromEntries(['species','bloc','evo'].map(k=>[k,require('./data/'+k+'.json')]));
function load(dir){const c=vm.createContext({});c.window=c.self=c;for(const f of ['core','calc','giant'])vm.runInContext(fs.readFileSync(path.join(dir,f+'.js'),'utf8'),c);c.PCC.setData(data);return c}
const newer=load(__dirname),older=load(path.resolve(process.argv[2]||__dirname));
const input=n=>Array.from({length:n},(_,i)=>({u:i+1,i:i+1,l:40+i%30,r:2,s:i%3===0,taste:i%5?undefined:{h:'def',up:{atk:7,def:4,spe:3}}}));
const sh={bonus:m=>m.s?.12:0},json=x=>JSON.stringify([...x.scores]);
function consumerGroup(ctx,mons){
  // A fresh board object models a fresh extension process. Four independent
  // UI/runtime consumers share only immutable board/form target work.
  const board={...ctx.PCGIANT_GLOBAL,rows:ctx.PCGIANT_GLOBAL.rows};let last;
  for(let i=0;i<4;i++)last=ctx.PCC.scoreIndex(board)(mons,sh,true);
  return last;
}
for(const n of [100,721]){
  const mons=input(n),a=consumerGroup(older,mons),b=consumerGroup(newer,mons);
  assert.equal(a.computed,b.computed);assert.equal(json(a),json(b));
}
console.log('PASS four cold consumers keep exact score maps and computed counts');
if(!process.argv[2])process.exit(0);
const cpu=()=>{const t=process.cpuUsage();return (t.user+t.system)/1000},median=v=>v.sort((a,b)=>a-b)[Math.floor(v.length/2)];
for(const n of [100,721]){
  const mons=input(n),runs=[()=>consumerGroup(older,mons),()=>consumerGroup(newer,mons)],times=[[],[]],loops=n===100?24:6;
  for(let r=0;r<9;r++)for(const i of r%2?[1,0]:[0,1]){const t=cpu();for(let j=0;j<loops;j++)runs[i]();times[i].push(cpu()-t)}
  const x=median(times[0]),y=median(times[1]);
  console.log(`${n} four-consumer cold start: ${x.toFixed(3)} -> ${y.toFixed(3)} ms, ${((1-y/x)*100).toFixed(1)}%`);
}
