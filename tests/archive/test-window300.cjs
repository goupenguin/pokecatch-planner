const fs=require('fs'),assert=require('assert/strict');
global.self=global;require('./core');
const game=fs.readFileSync('chrome/game.js','utf8'),L=require('./data/live.json');
const [rows,html]=new Function('PCP','esc',game.slice(game.indexOf('  const routes300='),game.indexOf("  let HSIG='',HIN="))+';return [windowRows300,windows300]')(PCP,x=>x);
const s={seed:{id:1,since:1},story:{unlocked:101},wildGifts:{},team:[1],mons:[{u:1,i:323}],mega:{},dexCaught:[479]};
const time=Date.parse('2026-12-20T00:00:00+08:00'),H=3600000;
const seen=new Set();
for(let i=0;i<720;i++){
 const t=time+H*i,items=rows(s,L,t);
 const hit=items.find(x=>x.name==='喷火驼 Mega');
 assert.equal(!!hit,PCP.stoneSky(34,'Route 112',t,s.roam)==='sun');
 if(hit){
  assert(hit.end>t);assert(!rows(s,L,hit.end).some(x=>x.name===hit.name));
  assert(!rows({...s,mega:{g:{cameruptite:1},s:{cameruptite:1}}},L,t).some(x=>x.name===hit.name));
  assert(rows({...s,team:[]},L,t).find(x=>x.name===hit.name).action.includes('先让喷火驼上场'));
  assert(!rows({...s,story:{unlocked:65}},L,t).some(x=>x.name===hit.name));
  assert(html(s,L,t).includes('112号道路'));seen.add(323);
 }
 for(const rule of PCP.rotomRoutes){
  const name=PCP.huntNames.get(rule.id);
  assert.equal(items.some(x=>x.name===name),rule.id!==479&&PCP.eventOpen104(rule,s,t));
  if(items.some(x=>x.name===name)){
   seen.add(rule.id);assert(!rows({...s,dexShiny:[rule.id]},L,t).some(x=>x.name===name));
  }
 }
 if(rows({...s,dexCaught:[]},L,t).some(x=>x.name===PCP.huntNames.get(479)))seen.add(479);
 assert.equal((html(s,L,t).match(/<summary\b/g)||[]).length,items.length?1:0);
}
assert.equal(seen.size,7);assert.deepEqual(rows({...s,lockOnly:true},L,time),[]);
console.log('PASS 720 hours, Camerupt and six Rotom forms',seen);
