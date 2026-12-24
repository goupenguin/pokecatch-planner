'use strict';
// Offline replay against the last pre-change calculator. Pass --bench for timings.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),base='bc8b4241c5209b03e24688922ecf5aba0a17fe33';
const read=file=>fs.readFileSync(path.join(root,'chrome',file+'.js'),'utf8');
const baseline=require('node:child_process').execFileSync('git',['show',base+':chrome/calc.js'],{cwd:root,encoding:'utf8'});
const candidate=read('calc');
const core=read('core'),giant=read('giant');
const data=Object.fromEntries(['species','bloc','evo'].map(k=>[k,require('../chrome/data/'+k+'.json')]));
function load(code){
  const ctx={};
  for(const source of [core,code,giant])
    new Function('window','globalThis','self','PCP',source)(ctx,ctx,ctx,ctx.PCP);
  ctx.PCC.setData(data);
  assert(ctx.PCC.passengerData165());
  return ctx;
}
const engines=[load(baseline),load(candidate)];
const lines=[100,100,96,89,83,77];
function input(n,due){
  return {mons:Array.from({length:n},(_,i)=>({u:i+1,i:i+1,w:'box',s:i%3===0,l:i>=1&&i<=due?100:40+i%30,r:2,reg:'kanto'})),
    team:[1,2,3,4,5,6],seed:{id:13,since:22},story:{unlocked:101},dexShiny:[1,4,7],dexCaught:[],under:{slots:[]}};
}
function check(s,reject=0,contexts=engines,accept=false){
  const results=contexts.map(({PCC:c})=>{
    const seen=[];
    const out=c.pilotPassengers162(s,lines,t=>{
      seen.push(t.map(m=>m.u));
      return seen.length>reject&&(accept||c.teamLegal(t,c.BOSSRULE.plain));
    },true);
    return {seen,out};
  });
  assert.deepEqual(results[1],results[0]);
  return results[1];
}
for(let i=0;i<200;i++){
  const s=input(40+i%4*105,i%5+1);
  if(i%3===0)s.mons.reverse();
  if(i%7===0)s.under.slots=[{mons:[7,12,15]}];
  if(i%11===0)s.link={side:'to',to:'johto'};
  s.mons[13].fav=true;
  if(i%6===0)s.mons[20].w='underground';
  if(i%13===0)s.mons[9].protected=true;
  if(i%9===0)s.mons[15].noEgg=true;
  if(i%8===0)s.candy={run:{mons:[20]}};
  check(s,i%20);
}
assert.equal(check(input(721,0)).seen.length,0);
for(const n of [6,7,30,31,100,721])for(const d of [1,2,5]){
  const s=input(n,d);
  check(s);check(s,8);check(s,9);
  const all=check(s,Infinity);
  assert.equal(all.out,null);
  assert.equal(all.seen.length,n===6?0:1+d*(n-6));
  s.mons[1].protected=true;check(s);
  s.team[1]=s.team[0];check(s);
}
const equal=input(80,5);
for(const m of equal.mons.slice(6))Object.assign(m,{i:25,r:2,l:50,s:false});
assert.deepEqual(check(equal,0,engines,true).out.team.map(m=>m.u),[1,7,8,9,10,11]);
equal.mons.reverse();
assert.deepEqual(check(equal,0,engines,true).out.team.map(m=>m.u),[1,80,79,78,77,76]);
check(equal,10,engines,true);
const invalid=[load(baseline),load(candidate)];
for(const {PCC:c} of invalid){
  const score=c.scoreIndex;
  c.scoreIndex=board=>{
    const index=score(board);
    return (...args)=>{
      const result=index(...args),scores=new Map(result.scores);
      scores.set(25,{base:NaN,training:10});scores.set(44,{base:Infinity,training:4});
      scores.delete(32);
      return {...result,scores};
    };
  };
}
check(input(100,5),10,invalid);
check(input(100,5),Infinity,invalid);
const malformed=input(100,5);
malformed.mons[23].r=NaN;malformed.mons[9].l=NaN;malformed.mons[15].i=-1;
check(malformed);check(malformed,Infinity);
// Count full sorts separately from timings, including the all-rejected fallback.
function sorts(ctx,due,reject=false){
  const s=input(721,due);
  const sort=Array.prototype.sort;
  let count=0;
  Array.prototype.sort=function(...args){
    if(this.length===715&&this[0]?.u>6)count++;
    return sort.apply(this,args);
  };
  try{ctx.PCC.pilotPassengers162(s,lines,()=>!reject,true)}finally{Array.prototype.sort=sort}
  return count;
}
for(const d of [1,2,5]){
  assert.equal(sorts(engines[0],d),d===1?0:1);
  assert.equal(sorts(engines[1],d),0);
}
assert.equal(sorts(engines[1],5,true),1);
assert.equal(sorts(invalid[1],5),1);
console.log('PASS 200 mixed inputs, exact legal calls, ties, boundaries, malformed scores, all rejected. 721 entries multi-seat full sorts 1 -> 0, all rejected 1.');
if(process.argv.includes('--bench')){
  for(const n of [100,721])for(const due of [1,2,5])for(const kind of ['cold','warm','change']){
    const samples=[[],[]],loops=kind==='cold'?100:300;
    const run=engines.map(ctx=>{
      const c=ctx.PCC,s=input(n,due),board=ctx.PCGIANT_GLOBAL;
      const legal=t=>c.teamLegal(t,c.BOSSRULE.plain);
      return i=>{
        // A new board identity clears both the static targets and the scored roster.
        if(kind==='cold')ctx.PCGIANT_GLOBAL={...board};
        if(kind==='change')s.mons[n-1].l=43+i%2;
        return c.pilotPassengers162(s,lines,legal,true);
      };
    });
    for(let i=0;i<10;i++){
      const before=run[0](i),after=run[1](i);
      assert.deepEqual(after,before);
      assert.equal(after.changes.length,due);
    }
    for(let round=0;round<9;round++)for(const index of round%2?[0,1]:[1,0]){
      let changes=0;
      const start=performance.now();
      for(let j=0;j<loops;j++)changes+=run[index](j).changes.length;
      const elapsed=performance.now()-start;
      assert.equal(changes,due*loops);
      if(round>=2)samples[index].push(elapsed);
    }
    const [a,b]=samples.map(s=>s.sort((x,y)=>x-y)[3]);
    console.log(n,due,kind,loops,a.toFixed(2),b.toFixed(2),((1-b/a)*100).toFixed(1)+'%');
  }
}
