'use strict';
// Offline picker matrix only. This fixture is not a tower score or a player save.
// Print to stdout, never open an existing account or write to game storage.
const {execFileSync}=require('node:child_process');
const path=require('node:path'),assert=require('node:assert/strict');
const s=JSON.parse(execFileSync(process.execPath,[path.join(__dirname,'fixture-tower552.cjs')]));
for(let id=1;id<=721;id++)for(const shiny of [true,false]){
 s.mons.push({uid:s.nextUid++,id,shiny,level:100,rank:id%6,xp:0,where:'box'});
}
for(const id of [64601,73761])s.mons.push({uid:s.nextUid++,id,shiny:true,level:100,rank:5,xp:0,where:'box'});
// The native Event screen checks Kanto before the individual mode gates.
Object.assign(s.adv,{layout:6,badges:['Maître','Maître Johto','Maître Hoenn','Maître Sinnoh','Maître Unys','Maître Kalos'],
 gifts:{},nodes:[{name:'Route 1',type:'wild'}],node:0});
s.travelTo=['johto','hoenn','sinnoh','unova','kalos'];
s.travel={to:s.travelTo};
// Keep the numeric failure reproducible. The live client assigns base-36 strings.
if(process.argv.includes('--string-uids')){
 for(const m of s.mons)m.uid='m'+m.uid;
 s.team=s.team.map(u=>'m'+u);
}
assert.equal(new Set(s.mons.map(m=>m.uid)).size,s.mons.length);
assert(s.team.every(u=>s.mons.some(m=>m.uid===u)));
process.stdout.write(JSON.stringify(s));
