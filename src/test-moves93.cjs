const assert=require('node:assert/strict');
global.self=global;
require('./core');require('./calc');require('./compute');
const data=Object.fromEntries(['species','ug','boss','xp','taste','evo','live','bloc','moves'].map(n=>[n,require('./data/'+n+'.json')]));
PCC.validateCombat(data);PCJ.setData(data);
const bid=73821,team=[644,74601,71,465,598,470].map((i,u)=>({i,u:String(u),l:100,s:true,r:5,bonus:.14,b:[]}));
const spec={team,bid,status93:true,mode:{tier:5,chroma:true}};
const old=JSON.stringify(spec),r=PCC.skillAudit(spec);
assert.equal(JSON.stringify(spec),old);
assert(r.to>r.from+.02);
const t=JSON.parse(JSON.stringify(team));
for(const x of r.changes){assert(['stun-spore','poison-powder'].includes(x.key));t[x.i].b.push(x.key)}
const sh={bonus:m=>m.bonus};
for(const a of [team,t]){
 let wins=0;
 for(let j=0;j<10;j++)wins+=PCC.bossWin(bid,a,sh,2000,{trialSeed:410300+j*83}).trial.wins;
 console.log(wins, wins/200+'%');
}
const changed=team.map(m=>({...m,b:['sleep-powder','power-whip']}));
const audit=PCC.skillAudit({...spec,team:changed});
assert(!audit.changes.some(x=>x.key==='power-whip'));
console.log(r,audit);
