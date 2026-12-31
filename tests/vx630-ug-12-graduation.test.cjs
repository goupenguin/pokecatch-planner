'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {execFileSync}=require('node:child_process');
const root=path.resolve(__dirname,'..');
global.self=global;
for(const k of ['core','calc','bloc','cf','graduation403','compute'])require('../chrome/'+k+'.js');
const {PCJ:J,PCC:C,PCF:F,PCGraduate:G}=global;
const D={},tables=new Map(),files=new Map();
for(const k of ['species','bloc','moves','evo','whole403','boss','live','taste','xp','ug','guides','endgame565','rewards','mega','meta']){
  const f='data/'+k+'.json',raw=fs.readFileSync(path.join(root,'chrome',f),'utf8');
  if(['guides','endgame565'].includes(k))assert(!raw.includes('\r')&&raw.endsWith('\n'));
  tables.set(f,D[k]=JSON.parse(raw));
}
for(const f of ['calc.js','giant-engine.js','candy-engine.js','style.css','fonts.css','hud-style.js','planner.html']){
  files.set(f,fs.readFileSync(path.join(root,'chrome',f),'utf8'));
}
require('../scripts/data445.cjs')(tables,files);
console.log('PASS data445 and LF');
J.setData(D);
F.set(D.bloc,D.moves,D.species,D.evo);
const themes='flooded volcanic crystal dark ancient galleries lush industrial frozen ossuary hideout meteor'.split(' ');
const guides=D.guides.underground,eg=D.endgame565;
for(const obj of [guides,eg.ug,eg.allMega.ug])assert.deepEqual(Object.keys(obj).sort(),themes.slice().sort());
assert(Object.keys(eg.tastes).length>=313);
const ids=Object.keys(D.species.sp).map(Number),sh=J.theoSH();
const legal=tri=>{
  assert.equal(tri.length,3);
  assert.equal(new Set(tri).size,3);
  const team=J.theoMons(tri);
  assert(F.legal(team)&&C.teamLegal(team,C.BOSSRULE.ug),tri.join(','));
  return team;
};
const open=i=>G.open408({i,s:1},D.whole403,false);
for(const b of themes){
  const g=guides[b];
  assert.equal(g.withLegend.length,10);
  assert.equal(g.noLegend.length,6);
  assert.deepEqual(g.noLegend,g.nonLegend);
  assert(g.withLegend.some(r=>r.ids.some(i=>!open(i))));
  for(const rows of [g.withLegend,g.noLegend])for(const [index,row] of rows.entries()){
    const team=legal(row.ids);
    assert(team.every(m=>G.open408(m,D.whole403,true)&&sh.bonus(m)===.2));
    if(rows===g.noLegend)assert(team.every(m=>!D.species.sp[m.i].L&&open(m.i)));
    assert.equal(row.from,1);
    assert(row.floor>0&&(!index||rows[index-1].floor>=row.floor));
    assert.equal(row.floor,C.ugDepth(b,team,sh,1,64,7));
  }
}
for(const tier of [eg,eg.allMega]){
  assert.equal(new Set(Object.values(tier.ug).flat().map(x=>x.join(':'))).size,36);
  for(const rows of Object.values(tier.ug)){
    const team=rows.map(([i,s])=>({i,s,u:i+':'+s}));
    assert.equal(team.length,3);
    assert(F.legal(team)&&C.teamLegal(team,C.BOSSRULE.ug));
  }
}
console.log('PASS 192 legal guide teams, engine floors and 24 endgame teams');
execFileSync(process.execPath,['scripts/precompute-endgame565.cjs','--check','--ug'],{cwd:root,windowsHide:true,timeout:15000});
const job={k:'theo',scope:'ug',ids},snap={mons:[]};
const actual=J.run(job,snap,'630');
for(const b of themes){
  legal(actual.zone[b].ids);
  assert(actual.zone[b].floor>0);
}
console.log('PASS 12 shipped theory zones');
const start=performance.now();
// Empty all old tables as well, so a legacy cand-only filter cannot pass.
const biomes=Object.fromEntries(themes.map(b=>[b,{...D.ug.biomes[b],cand:{}}]));
J.setData({...D,ug:{...D.ug,biomes}});
const result=J.run(job,snap,'630');
assert.equal(Object.keys(result.zone).length,12);
for(const b of themes){
  legal(result.zone[b].ids);
  assert(result.zone[b].floor>0);
}
assert.equal(new Set(Object.values(result.zone).flatMap(z=>z.ids)).size,36);
assert.deepEqual(J.run(job,snap,'630'),result);
const elapsed=Math.round(performance.now()-start);
assert(elapsed<15000,'theo took '+elapsed+'ms');
console.log('PASS precompute --check --ug and 12 empty-cand theory zones in '+elapsed+'ms');
