// 0.6.245–251 handoff. Use synthetic saves only.
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
global.self=global;
for(const name of ['core','decisions','calc','compute'])require('./'+name+'.js');
const D={};
for(const f of ['species','bloc','boss','xp','evo','live','moves','taste','ug','farm','story','mega','wild','guides','special'])D[f]=require('./data/'+f+'.json');
PCC.setData(D);PCJ.setData(D);PCJ.setLate();
const johto=D.species.regions.johto, caught=Array.from({length:100},(_,i)=>152+i).filter(i=>i!==201);
assert.equal(PCP.wildRegionDone(johto,new Set(caught)),false);
for(const letter of [20101,20126,20127]){
  for(const snap of [{dexCaught:[...caught,letter]},{dexCaught:caught,dexLost:[letter]}]){
    const registered=PCP.wildRegistered(D.species,snap);
    assert(PCP.wildRegionDone(johto,registered));
    assert(PCP.wildRegionDone(johto,new Set([...caught,letter])));
  }
}
// Verified against Game.shinyDex on app.242da9ca97. The collection
// condition above and the stat counter have different form rules.
assert.equal(PCC.shinyCtx({dexShiny:[20101,20127]}).reg.johto.n,0);
assert.equal(PCC.shinyCtx({dexShiny:[201,20101,20127]}).reg.johto.n,1);
assert.equal(PCP.shinyOwned({dexShiny:[20126]}).has(20127),false);
const s={cur:{foe:73821,zone:'test'},mons:[382,150,25,26,27,28].map((i,j)=>({i,u:j+1,w:'box'})),zoneRoad:[1,2,3,4,5,6],eventTeams:{'zone:test':[2,1,3,4,5,6]}};
assert.deepEqual(PCC.zoneTeam164(s).map(x=>x.u),[1,3,4,5,6]);
assert.deepEqual(PCC.zoneTeam164({...s,zoneRoad:[]}).map(x=>x.u),[2,3,4,5,6]);
assert.equal(PCC.zoneTeam164(s,null,382,0).length,6);
assert.equal(PCC.zoneTeam164(s,null,382,1).length,5);
s.mons[0].w='under';
assert.equal(PCC.zoneTeam164(s)[0].u,2);
for(const id of [698,699,712,713])assert(PCDecisions.speciesSources(D.special).get(id).some(x=>x.kind==='冬日蛋'));
const game=fs.readFileSync(__dirname+'/game.js','utf8');
const blocked=Function('document',game.slice(game.indexOf('function conflict103()'),game.indexOf('const conflictMsg103'))+'return conflict103()');
for(const visible of [true,false])for(const q of ['.cl-modal .cl-saves','.cl-modal.cl-warn','.other']){
  const modal={classList:{contains:key=>visible&&key==='open'},querySelector:key=>key===q};
  assert.equal(blocked({getElementById:id=>id==='modal-root'&&modal}),visible&&q!=='.other');
}
console.log('PASS Johto letters, live raid order / cap, winter eggs and conflict confirmation');
