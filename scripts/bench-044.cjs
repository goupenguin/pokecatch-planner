// Compare full team selection to the last published version. Run in the repo root.
const fs=require('node:fs'),assert=require('node:assert/strict'),cp=require('node:child_process');
global.self=global;require('../src/core.js');
const D=Object.fromEntries(['species','ug','boss','xp','taste','evo','live','bloc','moves'].map(k=>[k,require('../src/data/'+k+'.json')]));
const build=old=>{
  const js=old?cp.execFileSync('git',['show','bc97356:src/calc.js'],{encoding:'utf8'}):fs.readFileSync('src/calc.js','utf8');
  const g={PCP};new Function('window','self',js)(g,g);
  const c=g.PCC;c.setData(D);
  const check=c.apart;c.calls=0;c.apart=(a,b)=>{c.calls++;return check(a,b)};
  return c;
};
const old=build(true),next=build(false);
const ids=Object.keys(D.species.sp).map(Number);
const snap=PCP.slim({mons:ids.map((id,i)=>({uid:i+1,id,level:1+i*71%100,rank:i%6,shiny:i%3===0})),dex:{}});
const sh=next.shinyCtx(snap);
let n=0;
for(const id of new Set([...D.boss.bosses.slice(0,32),...D.live.raids.map(r=>r.mega)])){
 for(const rule of [{},{maxMega:0,maxLeg:1,elite:true,legNoShiny:true},{maxMega:1,maxLeg:0}]){
  for(const size of [1,3,6]){
   const args=[id,snap.mons,sh,size,[25,135],rule];
   const expected=old.bossTeam(...args),got=next.bossTeam(...args);
   assert(expected&&expected.team.length===size);assert.deepEqual(got,expected);n++;
  }
 }
}
assert(next.calls<old.calls);console.log({n,monCount:ids.length,oldPairChecks:old.calls,newPairChecks:next.calls});
