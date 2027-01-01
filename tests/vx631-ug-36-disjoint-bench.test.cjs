'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {execFileSync}=require('node:child_process');
const root=path.resolve(__dirname,'..');
global.self=global;
for(const f of ['combat-core569','core','calc','bloc','cf','graduation403'])require('../chrome/'+f+'.js');
const {PCC:C,PCF:F,PCGraduate:G}=global,D={},tables=new Map(),files=new Map();
for(const k of ['species','bloc','moves','evo','whole403','boss','live','taste','xp','ug','endgame565','rewards','mega','meta']){
  tables.set('data/'+k+'.json',D[k]=require('../chrome/data/'+k+'.json'));
}
for(const f of ['calc.js','giant-engine.js','candy-engine.js','style.css','fonts.css','hud-style.js','planner.html']){
  files.set(f,fs.readFileSync(path.join(root,'chrome',f),'utf8'));
}
require('../scripts/data445.cjs')(tables,files);
console.log('PASS data445');
C.setData(D);
F.set(D.bloc,D.moves,D.species,D.evo);
const client={client640:true,client641:true};
C.setTiers(null,undefined,client);
const eg=D.endgame565,ids=Object.keys(D.species.sp).map(Number);
const mon=([i,s])=>{
  const preset=eg.tastes[i];
  const t=preset||[PCP.careDefault({i,s,l:100,r:5,b:[]},client,D).plus];
  return {i,s,u:i+':'+s,l:100,r:5,w:'box',taste:{up:{[t[0]]:25},h:t[1]||(t[0]==='atk'?'spa':'atk')}};
};
const faces=ids.filter(PCP.isGod736).map(i=>mon([i,1]));
assert.equal(faces.length,18);
const sh=C.shinyCtx({...client,dexShiny:ids,god736:{faces,count:18,mastered:faces.map(m=>m.i),bonus:.2}});
const slot=({i,s})=>(D.species.sp[i].L?D.species.sp[i].b||i:i)+':'+s;
const distinct=rows=>new Set(rows.map(x=>x.join(':'))).size;
const biomes=C.ugBiomes().sort();
assert.equal(biomes.length,12);
for(const all of [false,true]){
  const tier=all?eg.allMega:eg,allowed=m=>G.open408(m,D.whole403,all,client);
  const mons=ids.flatMap(i=>[1,0].map(s=>mon([i,s]))).filter(allowed);
  for(const table of [tier.ug,tier.ugFloors,tier.ugWaves,tier.ugBench]){
    assert.deepEqual(Object.keys(table).sort(),biomes);
  }
  assert.equal(distinct(Object.values(tier.ug).flat()),36);
  for(const b of biomes){
    const lead=tier.ug[b],waves=tier.ugWaves[b],bench=tier.ugBench[b];
    for(const [i,s] of lead)assert(tier.cores.some(x=>x[0]===i&&x[1]===s&&x[6].includes(b)));
    assert.equal(waves.length,3);
    assert(waves[1].floor>=waves[2].floor);
    assert.deepEqual(waves[0],{team:lead,floor:tier.ugFloors[b]});
    assert.equal(distinct(waves.flatMap(w=>w.team)),9);
    for(const {team,floor} of waves){
      const t=team.map(mon);
      assert.equal(t.length,3);
      assert(F.legal(t)&&C.teamLegal(t,C.BOSSRULE.ug),b);
      assert(floor>0);
      assert.equal(tier.ugSamples,64);
      assert.equal(floor,Math.round(C.ugDepth(b,t,sh,1,64,7)*10)/10,b);
    }
    assert.equal(bench.length,15);
    assert.equal(distinct([...lead,...bench]),18);
    const used=new Set(lead.map(p=>slot(mon(p))));
    const ranked=C.ugPool(b,mons,sh,mons.length).filter(m=>{
      if(used.has(slot(m)))return false;
      used.add(slot(m));return true;
    });
    assert.deepEqual(bench,ranked.slice(0,15).map(m=>[m.i,m.s]),b);
    for(const [i,s] of [...bench,...waves.flatMap(w=>w.team)]){
      assert([0,1].includes(s)&&allowed({i,s}));
      const taste=eg.tastes[i];
      assert(taste?.length===2&&taste[0]!==taste[1]&&taste.every(k=>['atk','spa','spe','def','spd'].includes(k)));
    }
  }
  console.log('PASS '+(all?'allMega':'open')+' 36 unique starters, 36 legal teams with verified floors, 12 ranked benches of 15');
}
const total=t=>Object.values(t.ugFloors).reduce((a,b)=>a+b,0);
assert(total(eg.allMega)>=total(eg));
const start=performance.now();
execFileSync(process.execPath,['scripts/precompute-endgame565.cjs','--check','--ug'],{cwd:root,windowsHide:true,timeout:10000});
const elapsed=performance.now()-start;
assert(elapsed<10000);
console.log('PASS deterministic precompute --check --ug '+Math.round(elapsed)+' ms');
