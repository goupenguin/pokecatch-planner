'use strict';
const assert=require('node:assert/strict');
global.self=global;
for(const f of ['core','calc','cf','graduation403','grad-view403'])require('../chrome/'+f+'.js');
const {PCF:F,PCGraduate:G,PCGraduateView:V}=global;
const D={};
for(const n of ['species','bloc','evo','moves','live','taste','xp'])D[n]=require('../chrome/data/'+n+'.json');
PCC.setData(D);
F.set(D.bloc,D.moves,D.species,D.evo);

const mons=[382,716,64601,486,471,365,638,639,73821].map(i=>({i,u:'unit-'+i,s:0,l:95,r:4,w:'box'}));
const base=mons.slice(0,6),[a,b,c]=mons.slice(6),slot=4;
const job={kind:'candy',day:'2026-12-24',arg:'dragon',snap:{mons,seed:{id:1,since:2},items:{},under:{gems:{}}}};
const replace=(m,i)=>base.map((x,j)=>i===j?m:x);
const train=m=>({...m,r:5});
const signature=t=>t.map(m=>m.u+'/'+m.r).join(',');
function proposal(m,team=replace(train(m),0)){
  return {key:G.key(m),keys:[G.key(m)],now:m,can:true,after:{team}};
}
// c conflicts with 382 everywhere except slot zero. The last proposal duplicates a UID.
const input={now:{team:base,score:80},rows:[proposal(a),proposal(b),proposal(c),proposal(b),
  proposal(base[1],replace(train(base[1]),0))],joint:[],route:[]};
const expected=[signature(base)];
for(const m of [a,b,c])for(let i=0;i<base.length;i++){
  if(F.legal(replace(m,i)))expected.push(signature(replace(m,i)),signature(replace(train(m),i)));
}
assert.equal(expected.length,27);
async function run(refine448){
  const seen=[];
  const makeWorker=async()=>({
    terminate(){},
    postMessage({experiment:{mons:team,paired403:n}}){
      assert.equal(n,32);
      assert(F.legal(team));
      seen.push(signature(team));
      const trained=team.find(m=>m.r===5);
      // b wins only in slot five. Its restored control also beats the original baseline.
      const floor=team[slot].u===b.u?(trained?110:85):
        trained?.u===a.u?100:trained?.u===b.u?90:trained?85:signature(team)===signature(base)?80:75;
      const floors=Array(n).fill(floor),receipts=floors.map(f=>F.predictRewards(f));
      queueMicrotask(()=>this.onmessage({data:{floors,receipts}}));
    }
  });
  const {rows}=await V.replay416(job,structuredClone(input),32,{
    refine448,makeWorker,signal:new AbortController().signal,valid:()=>true
  });
  assert.deepEqual(rows.slice(1).map(r=>r.keys.join()).sort(),[a,b,c].map(G.key).sort());
  return {seen,control:rows[0],result:m=>rows.find(r=>r.keys?.[0]===G.key(m))};
}
(async()=>{
  const initial=await run(false);
  assert.equal(initial.seen.length,7);
  assert.deepEqual([a,b,c].map(m=>initial.result(m).score),[100,90,85]);
  const refined=await run(true);
  console.log('initial 100/90/85, refined', [a,b,c].map(m=>refined.result(m).score),
    'ordered teams',refined.seen.length,'of',expected.length);
  const best=refined.result(b);
  assert.equal(best.score,110,'runner-up must be replayed in slot five');
  assert.equal(signature(best.team),signature(replace(train(b),slot)));
  assert.deepEqual(refined.seen.sort(),expected.sort());
  assert.equal(signature(refined.control.team),signature(replace(b,slot)));
  assert.equal(refined.control.score,85);
  assert.equal(best.ownScore,85);
  assert.equal(best.ownGain,25);
  assert.equal(best.gain,25);
  assert(best.improves);
  console.log('PASS all legal single replacements and restored controls exactly once');
})().catch(e=>{console.error(e);process.exitCode=1});
